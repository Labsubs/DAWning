/* ============================================================================
   LXRDRUMS · la interfaz
   El LXR-02 de Erica Synths con su motor compilado (ver LXRDRUMS · EL MOTOR,
   en el worklet, y las constantes compartidas). Es una versión modificada de
   su firmware y no es un producto de Erica Synths.
   LOS PARÁMETROS SON LOS DEL APARATO, UNO A UNO: cada mando del panel es un
   parámetro de sonido del LXR con su número, su recorrido de 0 a 127 y su
   valor del kit de fábrica, y viaja al motor tal cual. Por eso viven sueltos
   en la ficha y no dentro de los pads, como en PeakDrums: el aparato tiene
   SEIS VOCES con su sección cada una, y un pad no es una ranura con modelo
   sino una de esas voces —el charles, dos pads de la misma voz—. Lo que sí
   guarda cada pad es su nombre y su secuenciador euclídeo.
   La clave de cada parámetro es su nombre en el LXR en minúsculas, sin el
   `PAR_` —`coarse1`, `velod6_open`, `fx_p1`—: es la que sale en la guía y en
   los carriles, y la que se le pide a un agente.
   EL PANEL ENSEÑA LA VOZ DEL PAD ELEGIDO, por secciones como las páginas de su
   menú —oscilador, amplitud, tono, velocidad, FM o moduladores, transitorio,
   filtro, LFO y mezcla—, y detrás el efecto, el euclídeo del pad y la salida.
   Elegir otro pad repinta el panel (`layout` es una función del estado).
   LOS DESTINOS DE MODULACIÓN —el de la velocidad y el del LFO de cada voz— se
   guardan como en un kit del aparato: el índice en `LXR_MT`. El del LFO puede
   ser de cualquier voz, y su `voice_lfo` se pone solo al elegirlo, como en el
   menú del LXR (`DTYPE_VOICE_LFO`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lxrPadsLista, lxrListaVel, lxrListaLfo, lxrParams, lxrLayout, lxrConstruir, lxrNotasGuia });
Object.defineProperties(globalThis, { LXR_LISTAS: { get: () => LXR_LISTAS, enumerable: true, configurable: true }, LXR_SIN_APAGADO: { get: () => LXR_SIN_APAGADO, enumerable: true, configurable: true }, LXR_DEF: { get: () => LXR_DEF, enumerable: true, configurable: true }, LXR_K2N: { get: () => LXR_K2N, enumerable: true, configurable: true }, LXR_N2D: { get: () => LXR_N2D, enumerable: true, configurable: true }, lxrPad: { get: () => lxrPad, set: v => { lxrPad = v; }, enumerable: true, configurable: true } });
const LXR_VOCES = ['Bombo', 'Tom grave', 'Tom agudo', 'Caja', 'Platillo', 'Charles'];
const LXR_PADS_NOM = ['Bombo', 'Tom grave', 'Tom agudo', 'Caja', 'Platillo', 'Charles cerrado', 'Charles abierto'];
const LXR_SECS = LXR_VOCES.concat(['Efecto', 'Global']);
/* Los rótulos de las posiciones, en el orden del aparato (`menu/MenuText.h`). */
const LXR_LISTAS = {
  onda: ['SENO', 'TRIÁNGULO', 'SIERRA', 'CUADRADA', 'RUIDO', 'PULSO'],
  lfo: ['SENO', 'TRIÁNGULO', 'SIERRA ↑', 'SIERRA ↓', 'CUADRADA', 'AZAR', 'EXP. ↑', 'EXP. ↓'],
  sinc: ['LIBRE', '4/1', '2/1', '1/1', '1/2', '1/3', '1/4', '1/6', '1/8', '1/12', '1/16', '1/32'],
  redisp: ['SIN REDISPARO', '↺ BOMBO', '↺ TOM GRAVE', '↺ TOM AGUDO', '↺ CAJA', '↺ PLATILLO', '↺ CHARLES'],
  filtro: ['PASO BAJO', 'PASO ALTO', 'PASO BANDA', 'BANDA PLANA', 'NOTCH', 'PICO', 'PASO BAJO 2', 'SIN FILTRO'],
  trans: ['Chasquido', 'Desvío', 'Clic', 'Clic 2', 'Tic', 'Bombo', 'Aro', 'Gota', 'Charles', 'Palmas', 'Bombo 2', 'Caja', 'Tom', 'Chasquido 2'],
  salida: ['ESTÉREO 1', 'ESTÉREO 2', 'IZQUIERDA 1', 'DERECHA 1', 'IZQUIERDA 2', 'DERECHA 2', 'AL EFECTO'],
  salFx: ['ESTÉREO 1', 'ESTÉREO 2', 'IZQUIERDA 1', 'DERECHA 1', 'IZQUIERDA 2', 'DERECHA 2'],
  fx: ['SIN EFECTO', 'DISTORSIÓN', 'ANILLO', 'COMPRESOR', 'RETARDO'],
  dist: ['VÁLVULA', 'PLIEGUE', 'RECORTE'],
  rel: ['1:1', '2:1', '3:1', '4:1', '6:1', '8:1'],
  ret: ['NORMAL', 'VAIVÉN'],
  fmmix: ['FM', 'MEZCLA'],
  velvol: ['VOL. FIJO', 'VOL. POR VEL.']
};
/* Las dos posiciones son una elección: ninguna es «apagado». */
const LXR_SIN_APAGADO = { fmmix: 1, ret: 1 };
/* Cada parámetro: [clave, número del LXR, sección (LXR_SECS), nombre, rótulo
   corto del mando, tipo, papel]. El tipo es el del menú del aparato: `u` de 0
   a 127, `b` de −63 a +63 (`DTYPE_PM63`), `c` de 0 a 100, `nota` la
   afinación gruesa —una nota MIDI—, `fino` la fina, `dv`/`dl` un destino de
   modulación, `vl` la voz del LXR a la que apunta el LFO, y si no, la lista
   de LXR_LISTAS. El papel es lo que hace, para la guía. Lo escribe
   `_parches/_lxrdrums.py` desde las tablas del aparato. */
const LXR_DEF = [["coarse1",8,0,"Afinación",null,"nota","coarse"],["fine1",9,0,"Afinación fina","Fina","fino","fine"],["osc_wave_drum1",1,0,"Forma",null,"onda","wave"],["pwm_1",228,0,"Ancho de pulso","Pulso","u","pwm"],["veloa1",49,0,"Ataque",null,"u","atk"],["velod1",50,0,"Caída",null,"u","dec"],["vol_slope1",62,0,"Curva",null,"u","slope"],["mod_eg1",70,0,"Caída del tono","Caída","u","peg"],["pitch_slope1",78,0,"Curva del tono","Curva","u","pslope"],["modamnt1",74,0,"Barrido del tono","Barrido","u","pamt"],["fmamnt1",82,0,"Cantidad FM","Cantidad","u","fmamt"],["fm_freq1",83,0,"Frecuencia FM","Frecuencia","nota","fmfreq"],["mod_wave_drum1",20,0,"Forma FM",null,"onda","fmwave"],["mix_mod_1",134,0,"Modo FM",null,"fmmix","fmmode"],["vel_dest_1",149,0,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_1",143,0,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off1",137,0,"Velocidad al volumen",null,"velvol","vvol"],["trans1_wave",203,0,"Transitorio",null,"trans","twave"],["trans1_vol",197,0,"Nivel del transitorio","Nivel","u","tvol"],["trans1_freq",209,0,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_1",37,0,"Corte",null,"u","ffreq"],["reso_1",43,0,"Resonancia",null,"u","freso"],["filter_type_1",191,0,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_1",128,0,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo1",115,0,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo1",179,0,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo1",121,0,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo1",155,0,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo1",173,0,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo1",185,0,"Fase del LFO","Fase","u","lofs"],["voice_lfo1",161,0,"Voz del LFO",null,"vl","lvoz"],["target_lfo1",167,0,"Destino del LFO","Destino","dl","ldest"],["vol1",88,0,"Volumen",null,"u","vol"],["pan1",94,0,"Panorama",null,"b","pan"],["voice_decimation1",108,0,"Muestreo",null,"u","dec2"],["drive1",102,0,"Saturación",null,"u","drive"],["audio_out1",215,0,"Salida",null,"salida","out"],["coarse2",10,1,"Afinación",null,"nota","coarse"],["fine2",11,1,"Afinación fina","Fina","fino","fine"],["osc_wave_drum2",2,1,"Forma",null,"onda","wave"],["pwm_2",229,1,"Ancho de pulso","Pulso","u","pwm"],["veloa2",51,1,"Ataque",null,"u","atk"],["velod2",52,1,"Caída",null,"u","dec"],["vol_slope2",63,1,"Curva",null,"u","slope"],["mod_eg2",71,1,"Caída del tono","Caída","u","peg"],["pitch_slope2",79,1,"Curva del tono","Curva","u","pslope"],["modamnt2",75,1,"Barrido del tono","Barrido","u","pamt"],["fmamnt2",84,1,"Cantidad FM","Cantidad","u","fmamt"],["fm_freq2",85,1,"Frecuencia FM","Frecuencia","nota","fmfreq"],["mod_wave_drum2",21,1,"Forma FM",null,"onda","fmwave"],["mix_mod_2",135,1,"Modo FM",null,"fmmix","fmmode"],["vel_dest_2",150,1,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_2",144,1,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off2",138,1,"Velocidad al volumen",null,"velvol","vvol"],["trans2_wave",204,1,"Transitorio",null,"trans","twave"],["trans2_vol",198,1,"Nivel del transitorio","Nivel","u","tvol"],["trans2_freq",210,1,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_2",38,1,"Corte",null,"u","ffreq"],["reso_2",44,1,"Resonancia",null,"u","freso"],["filter_type_2",192,1,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_2",129,1,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo2",116,1,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo2",180,1,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo2",122,1,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo2",156,1,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo2",174,1,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo2",186,1,"Fase del LFO","Fase","u","lofs"],["voice_lfo2",162,1,"Voz del LFO",null,"vl","lvoz"],["target_lfo2",168,1,"Destino del LFO","Destino","dl","ldest"],["vol2",89,1,"Volumen",null,"u","vol"],["pan2",95,1,"Panorama",null,"b","pan"],["voice_decimation2",109,1,"Muestreo",null,"u","dec2"],["drive2",103,1,"Saturación",null,"u","drive"],["audio_out2",216,1,"Salida",null,"salida","out"],["coarse3",12,2,"Afinación",null,"nota","coarse"],["fine3",13,2,"Afinación fina","Fina","fino","fine"],["osc_wave_drum3",3,2,"Forma",null,"onda","wave"],["pwm_3",230,2,"Ancho de pulso","Pulso","u","pwm"],["veloa3",53,2,"Ataque",null,"u","atk"],["velod3",54,2,"Caída",null,"u","dec"],["vol_slope3",64,2,"Curva",null,"u","slope"],["mod_eg3",72,2,"Caída del tono","Caída","u","peg"],["pitch_slope3",80,2,"Curva del tono","Curva","u","pslope"],["modamnt3",76,2,"Barrido del tono","Barrido","u","pamt"],["fmamnt3",86,2,"Cantidad FM","Cantidad","u","fmamt"],["fm_freq3",87,2,"Frecuencia FM","Frecuencia","nota","fmfreq"],["mod_wave_drum3",22,2,"Forma FM",null,"onda","fmwave"],["mix_mod_3",136,2,"Modo FM",null,"fmmix","fmmode"],["vel_dest_3",151,2,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_3",145,2,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off3",139,2,"Velocidad al volumen",null,"velvol","vvol"],["trans3_wave",205,2,"Transitorio",null,"trans","twave"],["trans3_vol",199,2,"Nivel del transitorio","Nivel","u","tvol"],["trans3_freq",211,2,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_3",39,2,"Corte",null,"u","ffreq"],["reso_3",45,2,"Resonancia",null,"u","freso"],["filter_type_3",193,2,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_3",130,2,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo3",117,2,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo3",181,2,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo3",123,2,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo3",157,2,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo3",175,2,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo3",187,2,"Fase del LFO","Fase","u","lofs"],["voice_lfo3",163,2,"Voz del LFO",null,"vl","lvoz"],["target_lfo3",169,2,"Destino del LFO","Destino","dl","ldest"],["vol3",90,2,"Volumen",null,"u","vol"],["pan3",96,2,"Panorama",null,"b","pan"],["voice_decimation3",110,2,"Muestreo",null,"u","dec2"],["drive3",104,2,"Saturación",null,"u","drive"],["audio_out3",217,2,"Salida",null,"salida","out"],["coarse4",14,3,"Afinación",null,"nota","coarse"],["fine4",15,3,"Afinación fina","Fina","fino","fine"],["osc_wave_snare",4,3,"Forma",null,"onda","wave"],["pwm_4",231,3,"Ancho de pulso","Pulso","u","pwm"],["noise_freq1",27,3,"Frecuencia del ruido","Ruido","u","noise"],["mix1",28,3,"Mezcla de ruido","Mezcla","u","mixn"],["veloa4",55,3,"Ataque",null,"u","atk"],["velod4",56,3,"Caída",null,"u","dec"],["vol_slope4",65,3,"Curva",null,"u","slope"],["repeat4",68,3,"Repeticiones",null,"u","rep"],["mod_eg4",73,3,"Caída del tono","Caída","u","peg"],["pitch_slope4",81,3,"Curva del tono","Curva","u","pslope"],["modamnt4",77,3,"Barrido del tono","Barrido","u","pamt"],["vel_dest_4",152,3,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_4",146,3,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off4",140,3,"Velocidad al volumen",null,"velvol","vvol"],["trans4_wave",206,3,"Transitorio",null,"trans","twave"],["trans4_vol",200,3,"Nivel del transitorio","Nivel","u","tvol"],["trans4_freq",212,3,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_4",40,3,"Corte",null,"u","ffreq"],["reso_4",46,3,"Resonancia",null,"u","freso"],["filter_type_4",194,3,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_4",131,3,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo4",118,3,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo4",182,3,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo4",124,3,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo4",158,3,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo4",176,3,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo4",188,3,"Fase del LFO","Fase","u","lofs"],["voice_lfo4",164,3,"Voz del LFO",null,"vl","lvoz"],["target_lfo4",170,3,"Destino del LFO","Destino","dl","ldest"],["vol4",91,3,"Volumen",null,"u","vol"],["pan4",99,3,"Panorama",null,"b","pan"],["voice_decimation4",111,3,"Muestreo",null,"u","dec2"],["snare_distortion",105,3,"Saturación",null,"u","drive"],["audio_out4",218,3,"Salida",null,"salida","out"],["coarse5",16,4,"Afinación",null,"nota","coarse"],["fine5",17,4,"Afinación fina","Fina","fino","fine"],["wave1_cym",6,4,"Forma",null,"onda","wave"],["pwm_5",232,4,"Ancho de pulso","Pulso","u","pwm"],["veloa5",57,4,"Ataque",null,"u","atk"],["velod5",58,4,"Caída",null,"u","dec"],["vol_slope5",66,4,"Curva",null,"u","slope"],["repeat5",69,4,"Repeticiones",null,"u","rep"],["mod_osc_f1_cym",29,4,"Frecuencia 2",null,"nota","mf1"],["mod_osc_f2_cym",30,4,"Frecuencia 3",null,"nota","mf2"],["mod_osc_gain1_cym",31,4,"Nivel 2",null,"u","mg1"],["mod_osc_gain2_cym",32,4,"Nivel 3",null,"u","mg2"],["wave2_cym",23,4,"Forma 2",null,"onda","mw2"],["wave3_cym",24,4,"Forma 3",null,"onda","mw3"],["vel_dest_5",153,4,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_5",147,4,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off5",141,4,"Velocidad al volumen",null,"velvol","vvol"],["trans5_wave",207,4,"Transitorio",null,"trans","twave"],["trans5_vol",201,4,"Nivel del transitorio","Nivel","u","tvol"],["trans5_freq",213,4,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_5",41,4,"Corte",null,"u","ffreq"],["reso_5",47,4,"Resonancia",null,"u","freso"],["filter_type_5",195,4,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_5",132,4,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo5",119,4,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo5",183,4,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo5",125,4,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo5",159,4,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo5",177,4,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo5",189,4,"Fase del LFO","Fase","u","lofs"],["voice_lfo5",165,4,"Voz del LFO",null,"vl","lvoz"],["target_lfo5",171,4,"Destino del LFO","Destino","dl","ldest"],["vol5",92,4,"Volumen",null,"u","vol"],["pan5",100,4,"Panorama",null,"b","pan"],["voice_decimation5",112,4,"Muestreo",null,"u","dec2"],["cymbal_distortion",106,4,"Saturación",null,"u","drive"],["audio_out5",219,4,"Salida",null,"salida","out"],["coarse6",18,5,"Afinación",null,"nota","coarse"],["fine6",19,5,"Afinación fina","Fina","fino","fine"],["wave1_hh",7,5,"Forma",null,"onda","wave"],["pwm_6",233,5,"Ancho de pulso","Pulso","u","pwm"],["veloa6",59,5,"Ataque",null,"u","atk"],["velod6_closed",60,5,"Caída cerrado","Caída","u","decC"],["velod6_open",61,5,"Caída abierto","Caída","u","decO"],["vol_slope6",67,5,"Curva",null,"u","slope"],["mod_osc_f1",33,5,"Frecuencia 2",null,"nota","mf1"],["mod_osc_f2",34,5,"Frecuencia 3",null,"nota","mf2"],["mod_osc_gain1",35,5,"Nivel 2",null,"u","mg1"],["mod_osc_gain2",36,5,"Nivel 3",null,"u","mg2"],["wave2_hh",25,5,"Forma 2",null,"onda","mw2"],["wave3_hh",26,5,"Forma 3",null,"onda","mw3"],["vel_dest_6",154,5,"Destino de la velocidad","Destino","dv","vdest"],["velo_mod_amt_6",148,5,"Cantidad de velocidad","Cantidad","u","vamt"],["volume_mod_on_off6",142,5,"Velocidad al volumen",null,"velvol","vvol"],["trans6_wave",208,5,"Transitorio",null,"trans","twave"],["trans6_vol",202,5,"Nivel del transitorio","Nivel","u","tvol"],["trans6_freq",214,5,"Afinación del transitorio","Afinación","u","tfreq"],["filter_freq_6",42,5,"Corte",null,"u","ffreq"],["reso_6",48,5,"Resonancia",null,"u","freso"],["filter_type_6",196,5,"Tipo de filtro",null,"filtro","ftype"],["filter_drive_6",133,5,"Saturación del filtro","Saturación","u","fdrive"],["freq_lfo6",120,5,"Frecuencia del LFO","Frecuencia","u","lfreq"],["sync_lfo6",184,5,"Sincronía del LFO",null,"sinc","lsync"],["amount_lfo6",126,5,"Cantidad del LFO","Cantidad","u","lamt"],["wave_lfo6",160,5,"Forma del LFO",null,"lfo","lwave"],["retrigger_lfo6",178,5,"Redisparo del LFO",null,"redisp","lret"],["offset_lfo6",190,5,"Fase del LFO","Fase","u","lofs"],["voice_lfo6",166,5,"Voz del LFO",null,"vl","lvoz"],["target_lfo6",172,5,"Destino del LFO","Destino","dl","ldest"],["vol6",93,5,"Volumen",null,"u","vol"],["pan6",101,5,"Panorama",null,"b","pan"],["voice_decimation6",113,5,"Muestreo",null,"u","dec2"],["hat_distortion",107,5,"Saturación",null,"u","drive"],["audio_out6",220,5,"Salida",null,"salida","out"],["fx_type",234,6,"Tipo de efecto",null,"fx","fxtype"],["fx_routing",235,6,"Salida del efecto",null,"salFx","fxrut"],["fx_dry_wet",236,6,"Mezcla",null,"c","fxmix"],["fx_dist_type",237,6,"Tipo de distorsión",null,"dist","fxdist"],["fx_p1",238,6,"Mando 1",null,"u","fxp1"],["fx_p2",239,6,"Mando 2",null,"u","fxp2"],["fx_p3",240,6,"Mando 3",null,"u","fxp3"],["fx_p4",241,6,"Mando 4",null,"u","fxp4"],["fx_ratio",242,6,"Relación",null,"rel","fxratio"],["fx_wave",243,6,"Forma del anillo",null,"onda","fxwave"],["fx_delay_type",245,6,"Modo del retardo",null,"ret","fxdel"],["voice_decimation_all",114,7,"Muestreo general","Muestreo","u","decAll"]];
/* Por voz, la clave de cada papel: lo que lee el panel. */
const LXR_VK = [{"coarse":"coarse1","fine":"fine1","wave":"osc_wave_drum1","pwm":"pwm_1","atk":"veloa1","dec":"velod1","slope":"vol_slope1","peg":"mod_eg1","pslope":"pitch_slope1","pamt":"modamnt1","fmamt":"fmamnt1","fmfreq":"fm_freq1","fmwave":"mod_wave_drum1","fmmode":"mix_mod_1","vdest":"vel_dest_1","vamt":"velo_mod_amt_1","vvol":"volume_mod_on_off1","twave":"trans1_wave","tvol":"trans1_vol","tfreq":"trans1_freq","ffreq":"filter_freq_1","freso":"reso_1","ftype":"filter_type_1","fdrive":"filter_drive_1","lfreq":"freq_lfo1","lsync":"sync_lfo1","lamt":"amount_lfo1","lwave":"wave_lfo1","lret":"retrigger_lfo1","lofs":"offset_lfo1","lvoz":"voice_lfo1","ldest":"target_lfo1","vol":"vol1","pan":"pan1","dec2":"voice_decimation1","drive":"drive1","out":"audio_out1"},{"coarse":"coarse2","fine":"fine2","wave":"osc_wave_drum2","pwm":"pwm_2","atk":"veloa2","dec":"velod2","slope":"vol_slope2","peg":"mod_eg2","pslope":"pitch_slope2","pamt":"modamnt2","fmamt":"fmamnt2","fmfreq":"fm_freq2","fmwave":"mod_wave_drum2","fmmode":"mix_mod_2","vdest":"vel_dest_2","vamt":"velo_mod_amt_2","vvol":"volume_mod_on_off2","twave":"trans2_wave","tvol":"trans2_vol","tfreq":"trans2_freq","ffreq":"filter_freq_2","freso":"reso_2","ftype":"filter_type_2","fdrive":"filter_drive_2","lfreq":"freq_lfo2","lsync":"sync_lfo2","lamt":"amount_lfo2","lwave":"wave_lfo2","lret":"retrigger_lfo2","lofs":"offset_lfo2","lvoz":"voice_lfo2","ldest":"target_lfo2","vol":"vol2","pan":"pan2","dec2":"voice_decimation2","drive":"drive2","out":"audio_out2"},{"coarse":"coarse3","fine":"fine3","wave":"osc_wave_drum3","pwm":"pwm_3","atk":"veloa3","dec":"velod3","slope":"vol_slope3","peg":"mod_eg3","pslope":"pitch_slope3","pamt":"modamnt3","fmamt":"fmamnt3","fmfreq":"fm_freq3","fmwave":"mod_wave_drum3","fmmode":"mix_mod_3","vdest":"vel_dest_3","vamt":"velo_mod_amt_3","vvol":"volume_mod_on_off3","twave":"trans3_wave","tvol":"trans3_vol","tfreq":"trans3_freq","ffreq":"filter_freq_3","freso":"reso_3","ftype":"filter_type_3","fdrive":"filter_drive_3","lfreq":"freq_lfo3","lsync":"sync_lfo3","lamt":"amount_lfo3","lwave":"wave_lfo3","lret":"retrigger_lfo3","lofs":"offset_lfo3","lvoz":"voice_lfo3","ldest":"target_lfo3","vol":"vol3","pan":"pan3","dec2":"voice_decimation3","drive":"drive3","out":"audio_out3"},{"coarse":"coarse4","fine":"fine4","wave":"osc_wave_snare","pwm":"pwm_4","noise":"noise_freq1","mixn":"mix1","atk":"veloa4","dec":"velod4","slope":"vol_slope4","rep":"repeat4","peg":"mod_eg4","pslope":"pitch_slope4","pamt":"modamnt4","vdest":"vel_dest_4","vamt":"velo_mod_amt_4","vvol":"volume_mod_on_off4","twave":"trans4_wave","tvol":"trans4_vol","tfreq":"trans4_freq","ffreq":"filter_freq_4","freso":"reso_4","ftype":"filter_type_4","fdrive":"filter_drive_4","lfreq":"freq_lfo4","lsync":"sync_lfo4","lamt":"amount_lfo4","lwave":"wave_lfo4","lret":"retrigger_lfo4","lofs":"offset_lfo4","lvoz":"voice_lfo4","ldest":"target_lfo4","vol":"vol4","pan":"pan4","dec2":"voice_decimation4","drive":"snare_distortion","out":"audio_out4"},{"coarse":"coarse5","fine":"fine5","wave":"wave1_cym","pwm":"pwm_5","atk":"veloa5","dec":"velod5","slope":"vol_slope5","rep":"repeat5","mf1":"mod_osc_f1_cym","mf2":"mod_osc_f2_cym","mg1":"mod_osc_gain1_cym","mg2":"mod_osc_gain2_cym","mw2":"wave2_cym","mw3":"wave3_cym","vdest":"vel_dest_5","vamt":"velo_mod_amt_5","vvol":"volume_mod_on_off5","twave":"trans5_wave","tvol":"trans5_vol","tfreq":"trans5_freq","ffreq":"filter_freq_5","freso":"reso_5","ftype":"filter_type_5","fdrive":"filter_drive_5","lfreq":"freq_lfo5","lsync":"sync_lfo5","lamt":"amount_lfo5","lwave":"wave_lfo5","lret":"retrigger_lfo5","lofs":"offset_lfo5","lvoz":"voice_lfo5","ldest":"target_lfo5","vol":"vol5","pan":"pan5","dec2":"voice_decimation5","drive":"cymbal_distortion","out":"audio_out5"},{"coarse":"coarse6","fine":"fine6","wave":"wave1_hh","pwm":"pwm_6","atk":"veloa6","decC":"velod6_closed","decO":"velod6_open","slope":"vol_slope6","mf1":"mod_osc_f1","mf2":"mod_osc_f2","mg1":"mod_osc_gain1","mg2":"mod_osc_gain2","mw2":"wave2_hh","mw3":"wave3_hh","vdest":"vel_dest_6","vamt":"velo_mod_amt_6","vvol":"volume_mod_on_off6","twave":"trans6_wave","tvol":"trans6_vol","tfreq":"trans6_freq","ffreq":"filter_freq_6","freso":"reso_6","ftype":"filter_type_6","fdrive":"filter_drive_6","lfreq":"freq_lfo6","lsync":"sync_lfo6","lamt":"amount_lfo6","lwave":"wave_lfo6","lret":"retrigger_lfo6","lofs":"offset_lfo6","lvoz":"voice_lfo6","ldest":"target_lfo6","vol":"vol6","pan":"pan6","dec2":"voice_decimation6","drive":"hat_distortion","out":"audio_out6"}];
const LXR_K2N = {}, LXR_N2D = {};
LXR_DEF.forEach(d => { LXR_K2N[d[0]] = d[1]; LXR_N2D[d[1]] = d; });
/* Los rangos de cada voz en LXR_MT (`modTargetVoiceOffsets`). */
const LXR_MT_RANGO = [[2, 39], [40, 77], [78, 115], [116, 152], [153, 190], [191, 228]];
/* Qué escriben los cuatro mandos del efecto según el tipo, como el menú del
   aparato: el mismo parámetro es la saturación de la distorsión y el tiempo
   del retardo. */
const LXR_FX_MANDOS = [[], ['Saturación', 'Color', 'Brillo', 'Volumen'], ['Frecuencia'],
  ['Ataque', 'Liberación', 'Umbral', 'Ganancia'], ['Tiempo', 'Rango', 'Brillo', 'Realimentación']];
const LXR_FX_SUB = [null, 'fx_dist_type', 'fx_wave', 'fx_ratio', 'fx_delay_type'];
function lxrPad(i) { return { nom: LXR_PADS_NOM[i] || LXR_PADS_NOM[0] }; }
/* Los siete pads nacen con el instrumento, como en PeakDrums: el euclídeo y
   el proyecto los ven desde el primer momento. */
function lxrPadsDefecto() {
  const o = {};
  LXR_NOTAS.forEach((n, i) => { o[n] = lxrPad(i); });
  return o;
}
/* Para BeatCells, AuralBeats y la Drum Aux (ver `padsDeInst`). */
function lxrPadsLista(inst) {
  const pads = (inst && inst.params && inst.params.pads) || {};
  return LXR_NOTAS.map((n, i) => {
    const fab = LXR_PADS_NOM[i], nom = (pads[n] && pads[n].nom) || fab;
    return { nota: n, nom, fab: nom === fab };
  });
}
/* La afinación: la gruesa es una nota MIDI —el byte alto de `midiFreq`— y la
   fina, medio semitono a cada lado (`midiParser_calcDetune`). */
const lxrHz = n => 8.1757989156 * Math.pow(2, n / 12);
const lxrFmtHz = f => f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f >= 100 ? Math.round(f) + ' Hz' : f.toFixed(1) + ' Hz';
const lxrCent = v => 1200 * Math.log2(1 + (v / 127 - 0.5) * 0.0594630944);
/* El nombre de un destino de modulación: el del parámetro que hay en esa
   casilla de LXR_MT. */
function lxrMtNombre(idx) {
  idx = Math.round(+idx || 0);
  if (idx <= 0) return '—';
  const d = LXR_N2D[LXR_MT[idx]];
  return d ? d[3] : '—';
}
function lxrMtVoz(idx) {
  for (let v = 0; v < 6; v++) if (idx >= LXR_MT_RANGO[v][0] && idx <= LXR_MT_RANGO[v][1]) return v;
  return -1;
}
/* Un destino que no hace nada no se ofrece: modular otro destino, la voz del
   LFO o la cantidad de la velocidad no mueve ningún sonido. */
const lxrMtUtil = idx => { const d = LXR_N2D[LXR_MT[idx]]; return !!d && d[5] !== 'dv' && d[5] !== 'dl' && d[5] !== 'vl'; };
/* Velocidad: los destinos de su voz, y los cuatro mandos del efecto. */
function lxrListaVel(v) {
  const o = [[0, '—']], [a, b] = LXR_MT_RANGO[v];
  for (let i = a; i <= b; i++) {
    if (!lxrMtUtil(i)) continue;
    const d = LXR_N2D[LXR_MT[i]];
    o.push(d[2] === 6 ? [i, d[3], 'Efecto'] : [i, d[3]]);
  }
  return o;
}
/* LFO: los de cualquier voz, agrupados por voz, y el efecto una vez. */
function lxrListaLfo() {
  const o = [[0, '—']];
  for (let v = 0; v < 6; v++) {
    const [a, b] = LXR_MT_RANGO[v];
    for (let i = a; i <= b; i++) {
      if (!lxrMtUtil(i)) continue;
      const d = LXR_N2D[LXR_MT[i]];
      if (d[2] === 6) { if (!v) o.push([i, d[3], 'Efecto']); continue; }
      o.push([i, d[3], LXR_VOCES[v]]);
    }
  }
  return o;
}
function lxrParams() {
  const L = LXR_LISTAS;
  const rr = () => { if (typeof renderChain === 'function') renderChain(); };
  const o = [{ k: 'pads', n: 'Pads', d: lxrPadsDefecto(), hidden: 1 }];
  LXR_DEF.forEach(([k, nr, s, n, c, t, rol]) => {
    const d = { k, n, sec: LXR_SECS[s], min: 0, max: 127, d: LXR_KIT[nr], step: 1 };
    if (t === 'b') {
      d.bipolar = true;
      d.format = v => { const x = Math.round(v) - 63; return (x > 0 ? '+' : '') + x; };
    } else if (t === 'nota') d.format = v => lxrFmtHz(lxrHz(Math.round(v)));
    else if (t === 'fino') { d.bipolar = true; d.format = v => { const x = Math.round(lxrCent(Math.round(v))); return (x > 0 ? '+' : '') + x + ' ct'; }; }
    else if (t === 'c') { d.max = 100; d.format = v => Math.round(v) + ' %'; }
    else if (t === 'dv' || t === 'dl') {
      d.max = 228; d.noauto = 1; d.format = v => T(lxrMtNombre(v));
      /* La voz del LFO se pone sola: es la del destino elegido. */
      if (t === 'dl') d.hook = (dev, v) => { const z = lxrMtVoz(Math.round(v)); if (z >= 0) dev.params['voice_lfo' + (s + 1)] = z + 1; };
    } else if (t === 'vl') { d.min = 1; d.max = 6; d.hidden = 1; d.noauto = 1; }
    else if (L[t]) {
      d.sw = L[t]; d.max = L[t].length - 1;
      if (LXR_SIN_APAGADO[t]) d.sinApagado = 1;
    }
    /* La forma del oscilador decide si se ve el ancho de pulso, y el tipo de
       efecto qué escriben sus mandos: cambian lo que el panel dibuja. */
    if (rol === 'wave' || rol === 'fxtype') d.hook = rr;
    o.push(d);
  });
  /* Hasta +12, no +6 como los demás: los kits del aparato van de −9 a −31
     LUFS, y el más bajo no llegaba a −20 (ver lxrdrums.notas.md). */
  o.push({ k: 'vol', n: 'Volumen', sec: 'Global', min: -36, max: 12, d: 0, u: ' dB' });
  return o;
}
/* El pad elegido en el panel: una nota de LXR_NOTAS. */
function lxrPadSel() {
  const n = V.lxrPad;
  return LXR_NOTAS.indexOf(n) >= 0 ? n : LXR_NOTAS[0];
}
/* En el panel van en cuatro columnas: arriba la caja, el platillo y los dos
   charles; abajo las voces graves. */
const LXR_VISTA = [3, 4, 5, 6, 0, 1, 2];
function lxrPanelPads(dev, apply) {
  const pads = dev.params.pads || (dev.params.pads = lxrPadsDefecto());
  const sel = lxrPadSel();
  const w = el('div', 'dr lxrpads');
  const grid = el('div', 'grid');
  const auxes = dauxDeInst(dev);
  const nomDe = (pd, i) => pd.nom !== LXR_PADS_NOM[i] ? pd.nom : '';
  LXR_VISTA.forEach(i => {
    const n = LXR_NOTAS[i], pd = pads[n] || (pads[n] = lxrPad(i));
    const p = el('div', 'pad' + (n === sel ? ' sel' : ''));
    p.dataset.nota = n;
    /* Arriba lo que suena de fábrica y abajo el nombre, SÓLO si se ha
       renombrado, como en PeakDrums. */
    const pn = el('div', 'pn'), pl = el('div', 'pl');
    pn.textContent = T(LXR_PADS_NOM[i]); pl.textContent = nomDe(pd, i);   // un nombre escrito a mano no se traduce
    p.append(pn, pl);
    /* Por piezas, y la nota a secas al final, como en SPSDrums: «Mi bombo ·
       Bombo · 36». */
    p.title = (nomDe(pd, i) ? nomDe(pd, i) + ' · ' : '') + T(LXR_PADS_NOM[i]) + ' · ' + n;
    dauxMarcarPad(p, auxes.get(lxrVoz(n)));
    p.onclick = () => {
      V.lxrPad = n;
      const inst = instConPads('lxrdrums'); if (inst && inst.preview) inst.preview(n);
      renderChain();
    };
    grid.appendChild(p);
  });
  const i = lxrIndice(sel), pd = pads[sel] || (pads[sel] = lxrPad(i));
  const info = el('div', 'info');
  info.textContent = (nomDe(pd, i) ? nomDe(pd, i) + ' · ' : '') + T(LXR_PADS_NOM[i]) + ' · ' + sel;
  const ren = el('button', 'sw mini', 'Nombre…');
  ren.onclick = async () => {
    const nn = await pedirTexto(T('Nombre del pad') + ' ' + sel + ':', nomDe(pd, i) || T(pd.nom));
    if (nn === null) return;
    H.push(); pd.nom = (nn.trim() || LXR_PADS_NOM[i]).slice(0, 14);
    apply('pads', pads); renderChain();
  };
  w.append(grid, info, ren);
  PANEL_DRAW.push(padLuces('lxrdrums', grid, nota => { const k = lxrIndice(nota); return k < 0 ? null : LXR_NOTAS[k]; }));
  return w;
}
function lxrSeccionFx(dev) {
  const t = clamp(Math.round(+dev.params.fx_type || 0), 0, 4);
  if (!t) return { t: 'EFECTO', sw: ['fx_type'] };
  const ps = LXR_FX_MANDOS[t].map((nom, j) => ['fx_p' + (j + 1), nom]);
  const cols = [['fx_dry_wet']];
  for (let j = 0; j < ps.length; j += 2) cols.push(ps.slice(j, j + 2));
  return { t: 'EFECTO', sw: ['fx_type', 'fx_routing', LXR_FX_SUB[t]], cols };
}
/* El rótulo del mando en el panel: el corto si lo tiene. `makeKnob` rotula
   con el nombre, y el nombre largo es el de la automatización y la guía. */
const lxrM = (clave, rot, ext) => {
  const d = LXR_N2D[LXR_K2N[clave]];
  return [clave, rot || (d && d[4]) || (d && d[3]) || clave, ext || null];
};
function lxrLayout(dev) {
  const nota = lxrPadSel(), pi = lxrIndice(nota), v = Math.min(5, pi), k0 = LXR_VK[v];
  /* Cada clave de la voz, ya con su rótulo corto: `k.coarse` es
     ['coarse1', 'Afinación', null]. */
  const k = {}; Object.keys(k0).forEach(r => { k[r] = lxrM(k0[r]); });
  const L = [{ t: 'PADS', propio: lxrPanelPads }];
  // el ancho de pulso, sólo con la forma PULSO; escondido, guarda su sitio
  const pwm = lxrM(k0.pwm, null, Math.round(+dev.params[k0.wave]) === 5 ? null : { hueco: 1 });
  const sw = r => k0[r];                 // los conmutadores van por su clave a secas
  L.push({ t: 'OSCILADOR', sw: [sw('wave')], cols: v === 3 ? [[k.coarse, k.fine], [k.noise, k.mixn], [pwm]] : [[k.coarse, k.fine], [pwm]] });
  const dec = pi === 6 ? k.decO : pi === 5 ? k.decC : k.dec;
  L.push({ t: 'AMPLITUD', cols: [[k.atk, dec], k.rep ? [k.slope, k.rep] : [k.slope]] });
  if (v < 4) L.push({ t: 'TONO', cols: [[k.peg, k.pslope], [k.pamt]] });
  L.push({ t: 'VELOCIDAD DEL GOLPE', sw: [sw('vvol')], dest: { k: k0.vdest, enBarra: 1, lista: () => lxrListaVel(v) }, cols: [[k.vamt]] });
  if (v < 3) L.push({ t: 'FM', sw: [sw('fmwave'), sw('fmmode')], cols: [[k.fmamt, k.fmfreq]] });
  else if (v > 3) L.push({ t: 'MODULADORES', sw: [sw('mw2'), sw('mw3')], cols: [[k.mf1, k.mg1], [k.mf2, k.mg2]] });
  L.push({ t: 'TRANSITORIO', dest: { k: k0.twave, enBarra: 1, lista: () => LXR_LISTAS.trans.map((x, j) => [j, x]) },
    cols: [[k.tvol, k.tfreq]] });
  L.push({ t: 'FILTRO', sw: [sw('ftype')], cols: [[k.ffreq, k.freso], [k.fdrive]] });
  L.push({ t: 'LFO', sw: [sw('lwave'), sw('lsync'), sw('lret')], dest: { k: k0.ldest, enBarra: 1, lista: lxrListaLfo },
    cols: [[k.lfreq, k.lamt], [k.lofs]] });
  L.push({ t: 'MEZCLA', sw: [sw('out')], cols: [[k.vol, k.pan], [k.dec2, k.drive]] });
  L.push(lxrSeccionFx(dev));
  L.push({ t: 'SALIDA', cols: [[lxrM('voice_decimation_all'), 'vol']] });
  return L;
}
/* El asa. Como la de los instrumentos de pads (`instPadsWorklet`), con una
   salida por VOZ además de la mezcla, y los parámetros por su número. */
function lxrConstruir(ctx) {
  const node = nuevoWorklet(ctx, 'lxrdrums-proc', {
    numberOfInputs: 0, numberOfOutputs: 7, outputChannelCount: [2, 2, 2, 2, 2, 2, 2]
  });
  const st = { pads: {} };
  return {
    out: node, node, st,
    set(k, v) {
      st[k] = v;
      if (k === 'pads') return;          // el euclídeo se planifica en el hilo principal
      if (k === 'vol' || k === 'bpm') { node.port.postMessage({ t: k, v: +v }); return; }
      const n = LXR_K2N[k];
      if (n !== undefined) node.port.postMessage({ t: 'p', n, v: +v });
    },
    padFor(nota) {
      const i = lxrIndice(nota);
      if (i < 0) return null;
      return st.pads[LXR_NOTAS[i]] || lxrPad(i);
    },
    preview(nota) { this.noteOn(ctx.currentTime + 0.01, nota, 110); },
    /* La voz a su propia salida, para una Drum Aux: el motor deja de sumarla
       a la mezcla y al efecto, y la escribe en la salida 1 + voz. */
    padSalida(nota) {
      const v = lxrVoz(nota);
      if (v < 0) return null;
      node.port.postMessage({ t: 'ruta', i: v, on: 1 });
      const g = ctx.createGain();
      node.connect(g, 1 + v);
      return g;
    },
    noteOn(t, pitch, vel) {
      node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel });
      padGolpe(this, ctx, pitch, t, vel);
      return 'x';
    },
    noteOff() { },                       // todo golpe es de un tiro
    panic() { node.port.postMessage({ t: 'panic' }); if (this.golpes) this.golpes.length = 0; }
  };
}
/* Las notas de la tabla de parámetros de la guía. Son doscientos mandos que
   se repiten de voz en voz, así que se generan por su papel, como las del
   Mixtronium. */
function lxrNotasGuia(en) {
  const R = en ? LXR_NOTAS_EN : LXR_NOTAS_ES, VOZ = en ? ['the kick', 'the low tom', 'the high tom', 'the snare', 'the cymbal', 'the hi-hat']
    : ['el bombo', 'el tom grave', 'el tom agudo', 'la caja', 'el platillo', 'el charles'];
  const o = {};
  LXR_DEF.forEach(([k, nr, s, n, c, t, rol]) => {
    const f = R[rol];
    if (f) o[k] = f.replace(/\{v\}/g, VOZ[s] || '');
  });
  o.vol = en ? 'Overall volume of the instrument, in decibels.' : 'Volumen general del instrumento, en decibelios.';
  return o;
}
const LXR_NOTAS_ES = {
  coarse: 'Afinación del oscilador de {v}: una nota MIDI, que el mando lee en hercios. Con el golpe a la nota 60, que es como lo da el pad.',
  fine: 'Afinación fina de {v}: medio semitono arriba o abajo, en centésimas.',
  wave: 'Forma del oscilador de {v}: seno, triángulo, sierra, cuadrada, ruido o pulso. Con PULSO aparece su ancho.',
  pwm: 'Ancho de pulso del oscilador de {v}. Sólo hace algo con la forma PULSO.',
  noise: 'Frecuencia del ruido de la caja: a qué ritmo cambia. Abajo, un ruido grave y granulado; a fondo, blanco.',
  mixn: 'Mezcla de la caja entre el oscilador (0) y el ruido (127).',
  atk: 'Ataque de la envolvente de amplitud de {v}.',
  dec: 'Caída de la envolvente de amplitud de {v}.',
  decC: 'Caída del charles cerrado.',
  decO: 'Caída del charles abierto: es la misma voz, con su caída propia.',
  slope: 'Curva de la caída de {v}: de recta a muy exponencial.',
  rep: 'Repeticiones de la envolvente de {v}: las ráfagas de unas palmas, cada una tan larga como el ataque. A cero, un golpe solo.',
  peg: 'Caída de la envolvente de tono de {v}: cuánto tarda la altura en bajar después del golpe.',
  pslope: 'Curva de la envolvente de tono de {v}.',
  pamt: 'Cuánto arranca por encima la altura de {v}: el barrido del golpe. A cero, ninguno.',
  fmamt: 'Cantidad de la modulación de {v}: con el modo FM, el índice; con MEZCLA, el nivel del segundo oscilador.',
  fmfreq: 'Afinación del oscilador modulador de {v}: una nota, como la del principal, que el mando lee en hercios.',
  fmwave: 'Forma del oscilador modulador de {v}.',
  fmmode: 'Qué hace el modulador de {v}: FM modula la frecuencia del principal; MEZCLA lo suma a su lado.',
  mf1: 'Afinación del primer oscilador modulador de {v}, en hercios: lo que da el metal.',
  mf2: 'Afinación del segundo oscilador modulador de {v}, en hercios.',
  mg1: 'Cantidad del primer oscilador modulador de {v}.',
  mg2: 'Cantidad del segundo oscilador modulador de {v}.',
  mw2: 'Forma del primer oscilador modulador de {v}.',
  mw3: 'Forma del segundo oscilador modulador de {v}.',
  vdest: 'Qué parámetro de {v} sube la velocidad del golpe, de los de su voz o del efecto. Con —, ninguno.',
  vamt: 'Cuánto mueve la velocidad el destino elegido de {v}.',
  vvol: 'Si la velocidad sube además el volumen de {v}. Con VOL. FIJO todos los golpes suenan igual de fuertes.',
  twave: 'El transitorio de {v}: un chasquido de envolvente, un desvío o una de las doce muestras cortas del aparato, que suena encima del ataque.',
  tvol: 'Nivel del transitorio de {v}.',
  tfreq: 'Afinación del transitorio de {v}: la velocidad a la que se lee la muestra.',
  ffreq: 'Frecuencia de corte del filtro de {v}.',
  freso: 'Resonancia del filtro de {v}.',
  ftype: 'Tipo de filtro de {v}: paso bajo, paso alto, paso banda, banda plana, notch, pico, paso bajo de dos polos o ninguno.',
  fdrive: 'Saturación a la entrada del filtro de {v}.',
  lfreq: 'Frecuencia del LFO de {v}, cuando va libre.',
  lsync: 'Sincronía del LFO de {v}: libre, o una figura del tempo del proyecto, de cuatro compases a la fusa.',
  lamt: 'Cuánto mueve el LFO de {v} su destino.',
  lwave: 'Forma del LFO de {v}: seno, triángulo, sierras, cuadrada, azar o exponenciales.',
  lret: 'Qué golpe vuelve a poner en fase el LFO de {v}: el de una de las seis voces, o ninguno.',
  lofs: 'Fase en la que arranca el LFO de {v} al redispararse.',
  lvoz: 'La voz del aparato a la que apunta el LFO de {v}. Se pone sola al elegir el destino.',
  ldest: 'Qué parámetro mueve el LFO de {v}: de cualquier voz o del efecto. Con —, ninguno.',
  vol: 'Volumen de {v}.',
  pan: 'Panorama de {v}.',
  dec2: 'Frecuencia de muestreo de {v}: a fondo, la del aparato; al bajarla, se diezma y suena a pocos bits.',
  drive: 'Saturación de {v} a la salida de su voz.',
  out: 'Por dónde sale {v}: las dos salidas estéreo, uno de sus lados o el bus del efecto. ESTÉREO 1 y 2 son las dos salidas del aparato y aquí suenan las dos por la pista.',
  fxtype: 'El efecto del aparato: distorsión, modulador en anillo, compresor o retardo. Lo oyen las voces que salen AL EFECTO.',
  fxrut: 'Por dónde sale el efecto.',
  fxmix: 'Mezcla entre lo que entra al efecto y lo que sale de él.',
  fxdist: 'Tipo de distorsión: válvula, pliegue o recorte.',
  fxp1: 'Primer mando del efecto: la saturación de la distorsión, la frecuencia del anillo, el ataque del compresor o el tiempo del retardo.',
  fxp2: 'Segundo mando del efecto: el color de la distorsión, la liberación del compresor o el rango del retardo.',
  fxp3: 'Tercer mando del efecto: el brillo de la distorsión, el umbral del compresor o el brillo del retardo.',
  fxp4: 'Cuarto mando del efecto: el volumen de la distorsión, la ganancia del compresor o la realimentación del retardo.',
  fxratio: 'Relación del compresor.',
  fxwave: 'Forma de la portadora del modulador en anillo.',
  fxdel: 'Modo del retardo: normal, o en vaivén entre los dos lados.',
  decAll: 'Frecuencia de muestreo de las seis voces a la vez, por encima de la de cada una.'
};
const LXR_NOTAS_EN = {
  coarse: 'Pitch of {v}’s oscillator: a MIDI note, which the control reads in hertz. With the hit at note 60, which is how the pad plays it.',
  fine: 'Fine tuning of {v}: half a semitone up or down, in cents.',
  wave: 'Shape of {v}’s oscillator: sine, triangle, saw, square, noise or pulse. With PULSE its width appears.',
  pwm: 'Pulse width of {v}’s oscillator. It only does something with the PULSE shape.',
  noise: 'Frequency of the snare’s noise: how fast it changes. Low down, a deep grainy noise; at full, white.',
  mixn: 'Snare mix between the oscillator (0) and the noise (127).',
  atk: 'Attack of {v}’s amplitude envelope.',
  dec: 'Decay of {v}’s amplitude envelope.',
  decC: 'Decay of the closed hi-hat.',
  decO: 'Decay of the open hi-hat: it is the same voice, with a decay of its own.',
  slope: 'Curve of {v}’s decay: from straight to very exponential.',
  rep: 'Repeats of {v}’s envelope: the bursts of a clap, each as long as the attack. At zero, a single hit.',
  peg: 'Decay of {v}’s pitch envelope: how long the pitch takes to fall after the hit.',
  pslope: 'Curve of {v}’s pitch envelope.',
  pamt: 'How far above the pitch of {v} starts: the sweep of the hit. At zero, none.',
  fmamt: 'Amount of {v}’s modulation: in FM mode, the index; in MIX, the level of the second oscillator.',
  fmfreq: 'Pitch of {v}’s modulating oscillator: a note, like the main one’s, which the control reads in hertz.',
  fmwave: 'Shape of {v}’s modulating oscillator.',
  fmmode: 'What {v}’s modulator does: FM modulates the main oscillator’s frequency; MIX adds it alongside.',
  mf1: 'Pitch of {v}’s first modulating oscillator, in hertz: what gives the metal.',
  mf2: 'Pitch of {v}’s second modulating oscillator, in hertz.',
  mg1: 'Amount of {v}’s first modulating oscillator.',
  mg2: 'Amount of {v}’s second modulating oscillator.',
  mw2: 'Shape of {v}’s first modulating oscillator.',
  mw3: 'Shape of {v}’s second modulating oscillator.',
  vdest: 'Which parameter of {v} the velocity of the hit raises, among those of its voice or of the effect. With —, none.',
  vamt: 'How much velocity moves {v}’s chosen destination.',
  vvol: 'Whether velocity also raises the volume of {v}. With FIXED VOL. every hit sounds equally loud.',
  twave: 'The transient of {v}: an envelope snap, an offset or one of the box’s twelve short samples, played over the attack.',
  tvol: 'Level of {v}’s transient.',
  tfreq: 'Pitch of {v}’s transient: the speed at which the sample is read.',
  ffreq: 'Cutoff frequency of {v}’s filter.',
  freso: 'Resonance of {v}’s filter.',
  ftype: 'Filter type of {v}: low-pass, high-pass, band-pass, flat band, notch, peak, two-pole low-pass or none.',
  fdrive: 'Saturation at the input of {v}’s filter.',
  lfreq: 'Rate of {v}’s LFO, when running free.',
  lsync: 'Sync of {v}’s LFO: free, or a note value of the project tempo, from four bars to a thirty-second.',
  lamt: 'How much {v}’s LFO moves its destination.',
  lwave: 'Shape of {v}’s LFO: sine, triangle, saws, square, random or exponentials.',
  lret: 'Which hit brings {v}’s LFO back into phase: that of one of the six voices, or none.',
  lofs: 'Phase at which {v}’s LFO starts when retriggered.',
  lvoz: 'The voice of the box that {v}’s LFO points at. It is set by itself when the destination is chosen.',
  ldest: 'Which parameter {v}’s LFO moves: of any voice or of the effect. With —, none.',
  vol: 'Volume of {v}.',
  pan: 'Pan of {v}.',
  dec2: 'Sample rate of {v}: at full, the box’s; turned down, it is decimated and sounds low-bit.',
  drive: 'Saturation of {v} at the output of its voice.',
  out: 'Where {v} goes out: the two stereo outputs, one of their sides or the effect bus. STEREO 1 and 2 are the box’s two outputs, and here both play through the track.',
  fxtype: 'The box’s effect: distortion, ring modulator, compressor or delay. The voices that go TO EFFECT hear it.',
  fxrut: 'Where the effect goes out.',
  fxmix: 'Mix between what goes into the effect and what comes out of it.',
  fxdist: 'Distortion type: valve, fold or clip.',
  fxp1: 'First control of the effect: the distortion’s drive, the ring’s frequency, the compressor’s attack or the delay’s time.',
  fxp2: 'Second control of the effect: the distortion’s colour, the compressor’s release or the delay’s range.',
  fxp3: 'Third control of the effect: the distortion’s brightness, the compressor’s threshold or the delay’s brightness.',
  fxp4: 'Fourth control of the effect: the distortion’s volume, the compressor’s gain or the delay’s feedback.',
  fxratio: 'Ratio of the compressor.',
  fxwave: 'Shape of the ring modulator’s carrier.',
  fxdel: 'Delay mode: normal, or ping-ponging between the two sides.',
  decAll: 'Sample rate of the six voices at once, on top of each one’s own.'
};

})(); // ── fin de los nombres propios
