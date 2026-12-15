/* ============================================================================
   BRIGADIER · el visor y la figura
   EL VISOR, en NIVELES: las dos luces del panel del MF-104Z —ENTRADA, el
   INPUT LEVEL, y LAZO, el LOOP LEVEL— y, debajo, el tiempo que de verdad
   tienen los cubos y el reloj que les da ese tiempo —en PARTIDO, los dos
   tiempos y los dos relojes, el de la izquierda delante—. Con AL TEMPO es la figura
   por el tempo y, si no cabía en el rango, la mitad o el doble: por eso lo
   cuenta el worklet (`h.est`, cada 1024 muestras) y no se calcula aquí. Las
   luces caen 3 dB por lectura (`build`), y así no parpadean a cada bloque.
   LOS COLORES SON LOS DEL APARATO: apagada, verde pálido, verde, amarillo
   verdoso, amarillo rojizo y rojo, por el pico tras el Drive —en el lazo, tras
   la Ganancia de lazo—: −40, −24, −12, −6 y −1 dBFS (`BRG_LED_DB`). En
   amarillo la distorsión apenas se oye; en rojo, sí. No dicen familia, dicen
   nivel, así que salen de los tokens de señal (verde, ácido, aviso, rojo), no
   de `colorFam`, y cada luz lleva su filete: su trabajo entero es ser un color.
   LA FIGURA, con AL TEMPO: un desplegable en el sitio del Tiempo, dentro de la
   fila de mandos, con el rótulo debajo como un mando (`brgDivision`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { brgDivision, brgDibujar, brgNotas });
const BRG_LED_DB = [-40, -24, -12, -6, -1];
const brgLed = db => { let i = 0; while (i < BRG_LED_DB.length && db >= BRG_LED_DB[i]) i++; return i; };
function brgDivision(dev, apply) {
  const d = DEVICES.brigadier.p.find(x => x.k === 'div');
  /* La caja de un mando —`.kb`, con su ancho y su rótulo— con el desplegable
     en el sitio del dial: así cae a la altura de los mandos de al lado. */
  const caja = el('div', 'kb brgdiv');
  const sel = selParam(d, dev, apply, BRG_DIVN.map((n, i) => [i, n]),
    { cls: 'num', estilo: 'width:64px;margin:7px 0 4px', titulo: T('División') });
  caja.appendChild(sel);
  caja.appendChild(el('div', 'kl', 'División'));
  return caja;
}
function brgDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, h = manejadorDe(dev), e = h && h.est;
  const lazo = Math.round(+dev.params.lazo) || 0;
  const iE = e ? brgLed(h.ledE) : 0, iL = e && lazo ? brgLed(h.ledL) : 0;
  const t = e ? e[2] : NaN, rel = e ? e[3] : NaN, t2 = e ? e[5] : 0, rel2 = e ? e[6] : 0;
  const firma = [W, H, iE, iL, lazo, Math.round(t * 10), Math.round(rel / 10),
    Math.round(t2 * 10), Math.round(rel2 / 10), IDIOMA,
    TEMA.n0, TEMA.verde, TEMA.red, TEMA.ink].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, W, H);
  const col = [null, TEMA.verde, TEMA.verde, TEMA.acid, TEMA.aviso, TEMA.red];
  const luz = (x, y, i, rot) => {
    g.beginPath(); g.arc(x, y, 16, 0, 2 * Math.PI);
    g.fillStyle = TEMA.n2 || '#222'; g.fill();
    if (i > 0) {
      g.save(); g.globalAlpha = i === 1 ? 0.4 : 1;
      g.beginPath(); g.arc(x, y, 12.5, 0, 2 * Math.PI);
      g.fillStyle = col[i] || TEMA.amber; g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(x, y, 16, 0, 2 * Math.PI);
    g.lineWidth = 2; g.strokeStyle = TEMA.n5 || '#555'; g.stroke();
    g.fillStyle = TEMA.inkDim || TEMA.n7 || '#999';
    g.font = '15px ' + TEMA.mono; g.textAlign = 'center';
    g.fillText(T(rot), x, y + 37);
  };
  luz(W * 0.27, 30, iE, 'ENTRADA');
  luz(W * 0.73, 30, iL, 'LAZO');
  g.textAlign = 'center';
  g.fillStyle = TEMA.ink || TEMA.n9 || '#EEE';
  const doble = Number.isFinite(t) && t2 > 0;
  g.font = (doble ? '600 24px ' : '600 30px ') + TEMA.mono;
  g.fillText(!Number.isFinite(t) ? '—' : doble ? Math.round(t) + ' · ' + Math.round(t2) + ' ms' : Math.round(t) + ' ms', W / 2, H - 52);
  g.fillStyle = TEMA.inkDim || TEMA.n7 || '#999';
  g.font = '16px ' + TEMA.mono;
  if (Number.isFinite(rel) && rel > 0) g.fillText(T('RELOJ') + ' ' + brgCifra(rel / 1000)
    + (doble && rel2 > 0 ? ' · ' + brgCifra(rel2 / 1000) : '') + ' kHz', W / 2, H - 22);
  g.textAlign = 'left';
}
/* Las notas de la guía: lo que hace cada mando, en los dos idiomas. */
function brgNotas(en) {
  return en ? {
    t: 'Delay time, from 50 to 500 ms; on LONG the same control goes from 100 to 1000 ms, and on SPLIT it sets the short line and the long one runs at twice that. Turning it moves the clock of the buckets, so what is sounding stretches or shrinks and changes pitch for a moment. In the automation lane it reads on the SHORT scale.',
    lng: 'SHORT, 50–500 ms; LONG, twice that with the clock at half speed: darker, as on the original; or SPLIT, two lines at once: the SHORT one on the left and the LONG one, at twice the time, on the right.',
    sync: 'FREE sets the time with the Time control; TO TEMPO with a note value of the bar. If the value does not fit in the range, it is taken at half or double. On SPLIT the value fits in SHORT and the long line plays its double.',
    div: 'The note value with TO TEMPO, from a half note to a thirty-second, with dotted and triplet values.',
    fb: 'How much of the delayed signal goes back in. At 8 the echoes sustain; above 8 they grow until the buckets saturate, and the noise builds up with them.',
    mix: 'From 0 to 5 the echo comes up and the direct signal stays full; from 5 to 10 the direct signal goes down. At 0 the signal passes untouched.',
    prof: 'Only on SPLIT: how wide the two lines are. At 0 both sound in the centre; at 100 %, the short one fully left and the long one fully right. At constant power: a line sounds as loud wherever it is.',
    lazo: 'What the feedback goes through. INTERNAL, straight back, as on INT. LOOP. RING and FILTER put a ring modulator or a Moog ladder inside the loop, as with a pedal on EXT. LOOP.',
    rf: 'Frequency of the ring modulator in the loop, from 0.6 Hz —a tremolo that changes at every pass— to 4 kHz.',
    rm: 'How much ring modulation the returning signal gets: at 10, all of it.',
    fc: 'Cutoff of the lowpass ladder in the loop: every pass loses more of what is above it.',
    fq: 'Resonance of the ladder. A ladder loses lows as resonance rises; Loop gain makes up for it. From about 9 it whistles on its own.',
    lg: 'Level of what comes back from the loop processor, as with LOOP GAIN: set it so the LOOP light stays in the yellows. Only with RING or FILTER.',
    l1s: 'The LFO shape: sine, triangle, rising and falling saw, square or a random value at every cycle. With square and random the time jumps, and the pitch with it.',
    l1sy: 'FREE in hertz or SYNC to a division of the bar.',
    l1dv: 'The LFO division with SYNC.',
    l1r: 'LFO rate, from 0.05 to 50 Hz.',
    lam: 'How far the LFO moves the time, in milliseconds as a control voltage would: at 10 %, ±2.5 ms on SHORT —a chorus— and at 100 %, ±250 ms. On LONG, double, and on SPLIT the long line, double too.',
    drv: 'Gain into the buckets. More drive means more compression and saturation in the buckets; the echo comes out at the same level, and the direct signal does not change. Set it with the INPUT light.',
    out: 'Output level, direct and echo together.'
  } : {
    t: 'Tiempo del retardo, de 50 a 500 ms; en LARGO el mismo mando va de 100 a 1000 ms, y en PARTIDO pone el de la línea corta y la larga va al doble. Girarlo mueve el reloj de los cubos, así que lo que suena se estira o se encoge y cambia de altura un momento. En el carril de automatización se lee en la escala de CORTO.',
    lng: 'CORTO, de 50 a 500 ms; LARGO, el doble con el reloj a media velocidad: más oscuro, como en el aparato; o PARTIDO, dos líneas a la vez: la de CORTO a la izquierda y la de LARGO, al doble del tiempo, a la derecha.',
    sync: 'LIBRE pone el tiempo con el mando Tiempo; AL TEMPO, con una figura del compás. Si la figura no cabe en el rango, se toma a la mitad o al doble. En PARTIDO la figura cabe en CORTO y la línea larga va a su doble.',
    div: 'La figura con AL TEMPO, de la blanca a la fusa, con puntillos y tresillos.',
    fb: 'Cuánto de lo retardado vuelve a entrar. A 8 los ecos se sostienen; por encima de 8 crecen hasta que los cubos saturan, y el ruido crece con ellos.',
    mix: 'De 0 a 5 sube el eco y lo directo se queda entero; de 5 a 10 baja lo directo. A 0 la señal pasa intacta.',
    prof: 'Sólo en PARTIDO: lo abiertas que van las dos líneas. A 0, las dos por el centro; al 100 %, la corta del todo a la izquierda y la larga del todo a la derecha. A potencia constante: una línea suena igual de fuerte esté donde esté.',
    lazo: 'Por dónde pasa la realimentación. INTERNO, directa, como con INT. LOOP. ANILLO y FILTRO meten en el lazo un modulador en anillo o una escalera Moog, como un pedal en EXT. LOOP.',
    rf: 'Frecuencia del modulador en anillo del lazo, de 0,6 Hz —un trémolo que cambia en cada vuelta— a 4 kHz.',
    rm: 'Cuánto anillo lleva lo que vuelve: a 10, todo.',
    fc: 'Corte de la escalera paso bajo del lazo: cada vuelta pierde más de lo que queda por encima.',
    fq: 'Resonancia de la escalera. Una escalera pierde graves al subir la resonancia; lo devuelve la Ganancia de lazo. Desde un 9, silba sola.',
    lg: 'Nivel de lo que vuelve del procesador del lazo, como LOOP GAIN: se ajusta para que la luz LAZO se quede en los amarillos. Sólo con ANILLO o FILTRO.',
    l1s: 'La forma del LFO: seno, triángulo, sierra que sube o que baja, cuadrada o un valor al azar en cada vuelta. Con la cuadrada y el azar el tiempo salta, y la altura con él.',
    l1sy: 'LIBRE en hercios o SINC a una división del compás.',
    l1dv: 'La división del LFO con SINC.',
    l1r: 'Frecuencia del LFO, de 0,05 a 50 Hz.',
    lam: 'Cuánto mueve el LFO el tiempo, en milisegundos, como una tensión de control: al 10 %, ±2,5 ms en CORTO —un coro— y al 100 %, ±250 ms. En LARGO, el doble, y en PARTIDO, la línea larga, también el doble.',
    drv: 'Ganancia hacia los cubos. Con más Drive los cubos comprimen y saturan más; el eco sale al mismo nivel y lo directo no cambia. Se ajusta con la luz ENTRADA.',
    out: 'Nivel de salida, lo directo y el eco juntos.'
  };
}
/* Su inglés, sin pisar lo que ya esté en el diccionario. */
Object.entries({
  'Brigadier': 'Brigadier', 'RETARDO': 'DELAY', 'LAZO': 'LOOP', 'CORTO': 'SHORT',
  'INTERNO': 'INTERNAL', 'ANILLO': 'RING', 'Ganancia de lazo': 'Loop gain',
  'NIVELES': 'LEVELS', 'LARGO': 'LONG', 'FILTRO': 'FILTER', 'RELOJ': 'CLOCK',
  'PARTIDO': 'SPLIT', 'Profundidad': 'Depth'
}).forEach(([k, v]) => { if (EN[k] === undefined) EN[k] = v; });

/* DRUMXCHANGER · su inglés. Con guarda: lo que el diccionario `EN` ya tenga
   no se pisa (otra traducción de la misma clave sería inglés correcto pero
   equivocado en el otro sitio). Los nombres de los pads, uno a uno —«Suena
   1»…—, porque el nombre de un parámetro llega a `T()` entero. «POR TURNOS»
   se pedía ya en el panel de Drammar y no tenía clave. */
{
  const nuevas = {
    'DrumValuta': 'DrumValuta', 'DETECCIÓN': 'DETECTION', 'TOQUE': 'FEEL', 'PAD': 'PAD', 'A MIDI': 'TO MIDI',
    'PLATOS': 'CYMBALS', 'TOMS': 'TOMS', 'TAMBOR': 'DRUM', 'UN TAMBOR': 'ONE DRUM', 'SUENA': 'ON',
    'SEPARAR': 'SEPARATE', 'ANALIZAR': 'ANALYSE', 'PASAR A MIDI': 'TO MIDI', 'En vivo': 'Live',
    'Caída del charles': 'Hi-hat decay', 'Muestras de los pads': 'Pad samples',
    'SE OYE': 'AUDIBLE', 'SILENCIADO': 'MUTED', 'Original': 'Original', 'POR TURNOS': 'ROUND ROBIN',
    'Para escuchar {p}, pulsa antes SEPARAR': 'To listen to {p}, press SEPARATE first', '{p}: pulsa SEPARAR': '{p}: press SEPARATE',
    'Para pasar a MIDI, antes DrumValuta separa el clip con DrumSep, como Separar baterías.': 'To go to MIDI, DrumValuta first separates the clip with DrumSep, like Separate drums.',
    'DrumValuta separa el clip con DrumSep, como Separar baterías.': 'DrumValuta separates the clip with DrumSep, like Separate drums.',
    '{n} segmento(s) con {m}: unos {s} s.': '{n} segment(s) with {m}: about {s} s.',
    'La interfaz se queda parada mientras calcula.': 'The interface freezes while it computes.',
    'La primera vez baja el modelo de Hugging Face ({mb} MB); también se puede cargar desde el disco en Separar baterías…': 'The first time it downloads the model from Hugging Face ({mb} MB); it can also be loaded from disk in Separate drums…',
    'Los golpes se guardan con el proyecto; las partes, sólo mientras la página siga abierta.': 'The hits are saved with the project; the parts, only while the page stays open.',
    'Separar la batería': 'Separate the drums', 'Hay otra separación en marcha: espera a que acabe': 'Another separation is running: wait for it to finish',
    'El clip ya está separado': 'The clip is already separated',
    'El clip ha cambiado mientras se separaba: vuelve a pulsar SEPARAR': 'The clip changed while it was being separated: press SEPARATE again',
    'Batería separada en {s} s · {m}': 'Drums separated in {s} s · {m}',
    '{n} golpes en «{c}»': '{n} hits in «{c}»',
    'Ningún pad suena: pon una muestra en alguno': 'No pad plays: put a sample on one',
    'DrumValuta queda APAGADO: ahora suena la pista MIDI': 'DrumValuta is now OFF: the MIDI track plays instead',
    '{a} y {b} con la misma nota: suena {a}': '{a} and {b} have the same note: {a} plays', 'Suenan': 'Playing',
    'Pone en el pad el golpe más fuerte de lo que escucha': 'Puts on the pad the loudest hit of what it listens to',
    'guardados': 'saved',
    'Más de un minuto: pulsa ANALIZAR para escucharlo': 'Over a minute: press ANALYSE to listen to it',
    'Más de un minuto: pulsa SEPARAR para escucharlo': 'Over a minute: press SEPARATE to listen to it',
    'Lee la mezcla del clip y guarda sus golpes': 'Reads the clip’s mix and saves its hits',
    'Separa el clip en bombo, caja, platos y toms con DrumSep y guarda sus golpes': 'Separates the clip into kick, snare, cymbals and toms with DrumSep and saves its hits',
    'APAGADO: no suena en vivo': 'OFF: it does not play live', 'Suena en {n} de {m} clips': 'Plays on {n} of {m} clips',
    'Ningún clip analizado: pulsa ANALIZAR': 'No clip analysed: press ANALYSE',
    'Ningún clip separado: pulsa SEPARAR': 'No clip separated: press SEPARATE',
    'Separando la batería…': 'Separating the drums…', 'Partes separadas': 'Parts separated', 'Sin separar': 'Not separated',
    'Filtros cambiados: pulsa ANALIZAR': 'Filters changed: press ANALYSE',
    'Filtros cambiados: pulsa SEPARAR para aplicarlos': 'Filters changed: press SEPARATE to apply them',
    'Golpes guardados · partes sin cargar': 'Hits saved · parts not loaded',
    'Escribe en el destino un clip MIDI con los golpes y un Drammar con las muestras de los pads': 'Writes on the destination a MIDI clip with the hits and a Drammar with the pads’ samples',
    'Todavía no ha pasado nada a MIDI': 'Nothing sent to MIDI yet',
    'Elige la muestra del pad': 'Chooses the pad’s sample', 'Vuelve a la muestra del kit': 'Goes back to the kit’s sample',
    'Pon antes una muestra en el pad': 'Put a sample on the pad first', 'La nota del pad en el Drammar': 'The pad’s note on the Drammar',
    'DrumValuta lee clips de audio: ponlo en una pista de audio': 'DrumValuta reads audio clips: put it on an audio track',
    'DrumValuta necesita un Drammar': 'DrumValuta needs a Drammar',
    'La pista {p} tiene {i}. Para tocar las muestras, DrumValuta pone en su lugar un Drammar.': 'The track {p} has {i}. To play the samples, DrumValuta puts a Drammar in its place.',
    'No ha salido ningún golpe: baja el Umbral': 'No hits came out: lower the Threshold',
    'Adónde van el Drammar y el clip': 'Where the Drammar and the clip go',
    '{n} golpes en {p}': '{n} hits on {p}', 'Último: {n} golpes en {p}': 'Last: {n} hits on {p}',
    'Del original': 'From the original',
    /* los nombres General MIDI de la 51 a la 81: el desplegable de la nota de
       un pad los enseña todos (y los pads de Drammar fuera del primer banco) */
    'Ride 1': 'Ride 1', 'Platillo chino': 'Chinese cymbal', 'Campana del ride': 'Ride bell', 'Splash': 'Splash',
    'Crash 2': 'Crash 2', 'Vibraslap': 'Vibraslap', 'Ride 2': 'Ride 2', 'Bongo agudo': 'High bongo', 'Bongo grave': 'Low bongo',
    'Conga aguda apagada': 'Muted high conga', 'Conga aguda': 'Open high conga', 'Conga grave': 'Low conga',
    'Timbal agudo': 'High timbale', 'Timbal grave': 'Low timbale', 'Agogo agudo': 'High agogo', 'Agogo grave': 'Low agogo',
    'Cabasa': 'Cabasa', 'Silbato corto': 'Short whistle', 'Silbato largo': 'Long whistle', 'Güiro corto': 'Short guiro',
    'Güiro largo': 'Long guiro', 'Claves': 'Claves', 'Bloque agudo': 'High wood block', 'Bloque grave': 'Low wood block',
    'Cuica apagada': 'Muted cuica', 'Cuica abierta': 'Open cuica', 'Triángulo apagado': 'Muted triangle', 'Triángulo abierto': 'Open triangle'
  };
  for (let i = 1; i <= 6; i++) Object.assign(nuevas, { ['Suena ' + i]: 'Plays ' + i, ['Nota ' + i]: 'Note ' + i, ['Nivel ' + i]: 'Level ' + i,
    ['Tono ' + i]: 'Pitch ' + i, ['Umbral ' + i]: 'Threshold ' + i, ['Separación ' + i]: 'Spacing ' + i });
  Object.keys(nuevas).forEach(k => { if (EN[k] === undefined) EN[k] = nuevas[k]; });
}
})(); // ── fin de los nombres propios
