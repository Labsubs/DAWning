# Notas · efectos de tiempo, espacio y modulación (fx-espacio)

Dispositivos: Dalai (`delay`), Revolution (`reverb`), Revival (`riiiverb`), Chorus (`chorus`),
Flangelico (`flangelico`), Desphas (`desphas`), AutoPan (`apan`), Dublay (`dublay`),
TapeLab (`tapelab`), Chompwand (`chompwand`). 74 presets en total. Los diez archivos pasan
`validar.mjs` sin avisos.

## Cómo se ha medido

- `AYU.fx` sobre el material de la categoría (`voz`, `bateria`, `guitarra`, `sinte`, `piano`,
  `mezcla`): `difLufs`, pico, correlación estéreo y `difBandas`.
- Para colas y ecos, un guion propio (`herr/trabajo/fx-espacio/lib.js`, función `impulso`):
  un único clic a −6 dBFS seguido de hasta 20 s de silencio, por el motor de verdad
  (`renderRango`). Saca la envolvente cada 5 ms y de ahí los tiempos y niveles de cada eco
  (con L/R cuando el eco cae en un lado), la cola hasta −60 dB y el RT60 por integración
  inversa de Schroeder (de −5 a −35 dB). Antes de fiarme de ella la probé con Dalai a 110 ms:
  daba ecos a 110 y 220 ms y bajaban lo que dice la realimentación.
- Para la modulación, `movimiento` (mismo archivo): centroide y balance L/R por ventanas.
  Comprobado así: el autopan a negras da un periodo de 0,5 s exactos y el de tresillo,
  0,167 s. El phaser de los 70 da un ciclo de unos 2,5 s (0,4 Hz).
- Para la salida de Flangelico, Desphas, TapeLab y Chompwand uso `trim.mjs`: ajusta `out`,
  `outG` o `vol` hasta que `difLufs` cae dentro de ±0,3 LU en el material de validación.

## Fuentes

- Slapback y retardos en general: Yamaha Hub, «Using delay, part 1» (slapback de 50 a 150 ms,
  mezcla por debajo del 30 % en inserción, 100 % húmedo en envío) —
  https://hub.yamaha.com/proaudio/recording/using-delay-part-1 ; Music Guy Mixing, «Slapback
  delay» (de 60 a 200 ms, realimentación 0–15 %, Sun Studio) — https://www.musicguymixing.com/?p=3095
- Corchea con puntillo: Premier Guitar, «Electric Etudes: U2's The Edge» (1/8 con puntillo,
  poca realimentación, eco a nivel parecido al seco) — https://www.premierguitar.com/electric-etudes-u2s-the-edge
- RE-201: MusicRadar, «Producer's guide: Roland Space Echo» (tres cabezales, los 12 modos,
  Intensity a la mitad para dub y autooscilación a fondo, muelle en los modos 5–12) —
  https://musicradar.com/news/producers-guide-roland-space-echo
- Dub (King Tubby, Lee Perry, Black Ark): Ableton, «A Brief History of the Studio as an
  Instrument, part 3» — https://www.ableton.com/en/blog/studio-as-an-instrument-part-3/
- Dub techno: Attack Magazine, «Basic Channel style dub techno» (eco a 1/8 con puntillo sobre el
  stab, reverb y compresor con sidechain del bombo) —
  https://www.attackmagazine.com/technique/beat-dissected/basic-channel-style-dub-techno/ ;
  skill `tecnicas-de-produccion`, §10 (cadena del stab dub techno: retardo con puntillo y
  reverb oscura y larga, que bombea con el bombo) y §6 (pre-delay de 20–40 ms para separar).
- Placa EMT 140: Sound On Sound, reseña de las placas de Abbey Road de Waves (caídas de 1 a 6 s,
  placas amortiguadas a ~1 s para batería) — https://www.soundonsound.com/node/4913977 ;
  Universal Audio, «EMT 140 tips and tricks» (poco pre-delay en batería y más en teclas, por
  envío 100 % húmedo) — https://uaudio.fr/blog/emt-140-tips-and-tricks
- Salas de batería: Valhalla DSP, «ValhallaRoom tips: short drum rooms» (caída de 0,3 a 1 s,
  pre-delay de 15 a 30 ms, techo de 5 a 9 kHz) —
  https://valhalladsp.com/2011/05/23/valhallaroom-tips-and-tricks-short-drum-rooms/
- Gated: Sound On Sound, «Q. How do I set up a gated reverb?» —
  https://www.soundonsound.com/sound-advice/q-how-do-set-gated-reverb ; Wikipedia, «Gated reverb»
  (hold de medio segundo y caída rápida, Padgham, Gabriel/Collins, AMS NonLin) —
  https://en.wikipedia.org/wiki/Gated_reverb
- Hall: Past Paper Hero, «Hall reverb» (pre-delay, difusión alta y amortiguación; por envío) —
  https://www.pastpaperhero.com/resources/edexcel-a-level-music-technology-9mt0-effects-processing-hall-reverb
- Chorus del Juno: GroupDIY, «Juno-60 chorus LFO frequency» (medidas de foro: modo I a
  ~0,4–0,5 Hz, modo II a ~0,7–0,8 Hz, I+II a ~8–10 Hz) —
  https://groupdiy.com/threads/juno-60-chorus-lfo-frequency-too-fast.53861/
- Flanger: Crave Guitars, «1977 Electro-Harmonix Electric Mistress» (Rate, Range, Colour, modo
  Filter Matrix de timbre metálico, como de campana) —
  https://craveguitars.co.uk/home/features/effects/feature-1977-electro-harmonix-electric-mistress ;
  Eventide, «FL 201 Instant Flanger» (flanging de cinta, barrido de 0 a 10 ms, el avión) —
  https://www.eventideaudio.com/blog/aagnello/50th-flashback-5-fl-201-instant-flanger
- Phaser: Guitar World, «MXR Phase 90» (cuatro etapas, velocidad a las 9–10 en punto para los
  solos de los 70) — https://guitarworld.com/features/mxr-phase-90-history-of-a-pedalboard-classic ;
  manual del Moog MF-103 (ajustes «Deep Phaser», «Rotating Speaker», «Phase-Wah» y «RingMod») —
  https://www.fullcompass.com/common/files/86275-MF103SManual.pdf
- Cinta: manual de CHOW Tape (secciones, bias bajo, zona muerta, degradación, chew, azimut) —
  https://ccrma.stanford.edu/~jatin/chowdsp/Products/ChowTapeManual.pdf ; Baby Audio, «Wow and
  flutter» (casete y VHS como lo más inestable) — https://babyaud.io/blog/wow-and-flutter .
  Velocidades: el casete va a 1⅞ ips y la pista lineal de audio del VHS en SP, a unos 1,3 ips;
  esto último lo pongo de memoria, sin fuente a mano.
- Trémolo y autopan a tempo: la búsqueda no trajo nada que valiera más que lo obvio (seno a
  negras o corcheas, cuadrada para el corte duro). Ver «Lo que no salió».

## Por preset

### Dalai (`delay`) — 8
Aviso general: la Mezcla de Dalai es un fundido (seco = 1 − mezcla) y el aparato no tiene nivel de
salida, así que en inserción baja entre 1 y 3,5 LU. Por eso casi todos van en Ecos.
- **Slapback rockabilly**: 110 ms libres, realimentación 0,05, Brillo 3,5 kHz y mezcla 0,25. Con
  el impulso, eco a 110 ms y −16 dB, el segundo a −43, y nada más. Sobre voz, −2,9 LU.
- **Corchea con puntillo**: 1/8. con realimentación 0,25 y mezcla 0,3. Ecos a 375, 750, 1130 y
  1505 ms, cada uno unos 9 dB por debajo del anterior. Sobre guitarra, −3,4 LU.
- **Ping-pong a corcheas**: L a 250 ms, R a 500, L a 750…, 6 dB menos por rebote. Sobre el sinte, la
  correlación baja de 0,81 a 0,76 y el lado sube.
- **Tresillo ping-pong**: ecos a 165, 335 y 500 ms (L, R, L), con amplitud 0,7. Cola de 1 s.
- **Rebote a semicorcheas**: ecos a 125, 250 y 380 ms (−18, −30 y −41 dB). Sobre batería, −1,2 LU
  (Baterías, dentro de ±1,5).
- **Eco de dub techno**: 3/16 (1/8 con puntillo) con realimentación 0,62 y lazo a 1,8 kHz. Una docena
  de ecos, unos 3 dB menos cada uno, y 6 s de cola. Pierde presencia y brillo (−3 dB).
- **Tiro dub a negras**: retorno 100 % húmedo, ping-pong con amplitud 0,5 y lazo a 1,5 kHz. Ecos cada
  500 ms, alternando L y R, unos 2 dB menos por vuelta. Presencia a −17 dB y brillo a −33.
- **Blancas ambient**: retorno 100 % húmedo, ecos cada segundo y correlación 0,43 sobre la mezcla:
  muy ancho.

### Revolution (`reverb`) — 6, todos de retorno (Espacio, mezcla 1)
Las inserciones no funcionan en esta reverb. Con mezcla 0,18 la cola quedaba a −40 dB y la salida
bajaba 2,7 LU, así que todos los presets son de retorno (la guía también la pone en un retorno).
- **Ambiente de sala**: Tamaño 0,6 s y Caída 3. RT60 de 0,64 s.
- **Gated de los 80**: Tamaño 0,45 y Caída 0,5. La envolvente (1−t)^0,5 se mantiene casi plana y
  la cola se corta a los 455 ms, que es la forma gated (hold de ~0,5 s y caída rápida). No hay
  puerta de verdad: es la forma de la respuesta.
- **Placa brillante**: 2,2 s, Brillo 0,75 y pre-delay de 60 ms. RT60 de 2,1 s. La cola es ruido
  filtrado, no un modelo de placa, y la `d` lo dice.
- **Hall largo**: 4,5 s y Caída 3. RT60 de 4,7 s. Corta los agudos de la mezcla (brillo −10).
- **Cámara oscura**: 2,8 s, Caída 5 y Brillo 0,12. RT60 de 2,3 s. Con 3 s y Caída 3, el pico sobre
  la mezcla llegaba a +0,8 dBFS.
- **Catedral**: 8 s, Caída 6 y Brillo 0,3. RT60 de 6,0 s. Picos entre −1,5 y −2,6 dBFS según la
  semilla, medidos en cinco instancias.

### Revival (`riiiverb`) — 12
Comprobado que la Caída da los segundos que marca, en los algoritmos y tamaños que uso: 2,0 → 1,97,
4,5 → 4,42 (FDN) y 12 → 11,5.
- **Placa EMT vocal** (retorno): PLATE, 2 s y pre-delay de 70 ms. RT60 de 1,97 s. Sobre la voz,
  +0,6 LU, con correlación −0,14 (estéreo de verdad desde una fuente mono).
- **Hall de concierto** (retorno): HALL al tamaño 1,1, 2,6 s. RT60 de 2,4 s.
- **Sala grande** (retorno): ROOM L al tamaño 1,2, Caída 2,2. RT60 medido de 1,9 s (ver los fallos
  de abajo) y ecos tempranos sueltos entre 30 y 400 ms, alternando de lado.
- **Nave larga** (retorno): HALL al tamaño 1,15, 6 s y modulación 0,6. Primero lo probé a 9 s y
  tamaño 2, pero medía 4 s (fallo de abajo). A 9 s pasaba de 0 dBFS con el sinte.
- **Cola dub** (retorno): FDN 8, 4 s, amortiguación 0,6 y difusión 0,8. RT60 de 4,4 s y graves
  arriba (+3 dB). Con 6 s y amortiguación 0,8 el pico llegaba a 0 dBFS.
- **Placa vocal suave** (Voces): PLATE de 1,8 s con mezcla 0,10, −1,5 LU.
- **Cabina** (Voces): ROOM S de 0,4 s con mezcla 0,10. RT60 de 0,40 s, −1,4 LU.
- **Placa de caja** (Baterías): PLATE al tamaño 0,8, 1,1 s y pre-delay 0. RT60 de 0,61 s, −1,3 LU.
- **Sala de batería** (Baterías): ROOM M de 0,7 s con pre-delay de 15 ms y mezcla 0,13. Reflexiones
  a 25, 60 y 85 ms y RT60 de 0,59 s, −1,4 LU.
- **Pegamento de sala** (Bus): ROOM M al tamaño 0,6, 0,5 s y mezcla 0,08. RT60 de 0,29 s, −0,9 LU.
- **Resonador metálico** (Creativos): FDN al tamaño 0,25, difusión 0 y modulación 0, mezcla 0,35.
  RT60 de 2,8 s, con picos en sub y medios (+3 dB): suena a resonancias.
- **Placa infinita** (Creativos): PLATE al tamaño 2, 12 s y modulación 0,8, mezcla 0,6. RT60 de
  11,4 s, 0 LU. A mezcla 1 pasaba de 0 dBFS con el sinte.

### Chorus (`chorus`) — 5
Chorus no tiene salida y su mezcla suma (seco 1 − 0,4·m, húmedo m), así que el tope de ±1,5 LU
deja la mezcla entre 0,25 y 0,55. Sus retardos base son 14 y 21 ms y los del Juno, de unos
2–5 ms: los presets Juno toman la velocidad y la poca excursión, no el sonido exacto, y las `d`
lo dicen.
- **Juno modo I**: 0,5 Hz, ±2 ms y mezcla 0,38. +1,3 LU, correlación del sinte de 0,81 a 0,73.
- **Juno modo II**: 0,83 Hz, +1,0 LU, correlación 0,69.
- **Juno I+II**: 8 Hz (el tope del mando) y ±0,3 ms. +1,2 LU, correlación 0,45.
- **Coro de guitarra 80s**: 1,2 Hz, ±3 ms y mezcla 0,4. +0,9 LU sobre guitarra.
- **Doblaje de voz**: 0,25 Hz y ±1,5 ms. +0,7 LU, correlación 0,9 (ensancha poco, a propósito).

### Flangelico (`flangelico`) — 6
La suma del peine (seco + húmedo)/2 baja unos 3 dB, y cada preset lo devuelve con Nivel. Todos
quedan a 0,0 LU en su material.
- **Reactor**: Recorrido 0,85 (hasta 10 ms), Color 0,75 y 0,1 Hz (10 s por barrido). Nivel +2,8.
- **Bombardero al compás**: al tempo, un compás por barrido, Recorrido 0,9 y Color 0,8. Nivel +0,8.
- **Mistress de guitarra**: Recorrido 0,3 y Color 0,1, a 0,5 Hz. Nivel +3,2.
- **Peine estéreo**: Ancho de 90° y 0,15 Hz. La correlación del sinte baja de 0,81 a 0,33. Nivel +3.
- **Matriz de campana**: MATRIZ, Recorrido 0,15 (peine arriba) y Color 0,85. Suben los medios
  (+2 dB) y cae una banda grave (−3,4). Nivel +2,5.
- **Matriz nasal**: MATRIZ, Recorrido 0,5 y Color 0,7. Sube medgrave (+3) y caen el sub (−5,7) y los
  graves. Nivel +3,4.

### Desphas (`desphas`) — 6, a 0,0 LU con Nivel
- **Phaser de los 70**: 6 etapas (no hay 4; es lo más cercano), resonancia 0,3 y 0,4 Hz. Periodo
  medido de unos 2,5 s.
- **Barrido profundo**: el «Deep Phaser» del manual del MF-103 (12 etapas, resonancia alta),
  0,12 Hz y Cantidad 0,65.
- **Rotativo**: el «Rotating Speaker» del manual (6 etapas, cantidad baja y LFO rápido), a 6 Hz.
- **Hats a la blanca**: 12 etapas al tempo, en 1/2. Sobre batería, medios −3,7 y brillo +4,7.
  Nivel +3,4.
- **Phase-wah fijo**: el «Phase-Wah» del manual, con Cantidad 0. Las muescas quietas: sub −13 y
  presencia −11.
- **Anillo a 250 Hz**: el «RingMod» del manual, a 250 Hz y Cantidad 0,4. Sube la presencia
  (+6,6) y el centroide pasa de 370 a 1.024 Hz. Nivel +3,6.

### AutoPan (`apan`) — 6
Con la Regla a −3 dB la salida bajaba 1,8 LU. Con la de 0 dB (la de fábrica) todos quedan a
0,0 / −0,1 LU, así que no se toca.
- **Autopan a negras**: PANEO, seno a 1/4 y 70 %. Balance L/R medido de −10 a +10 dB, con un
  periodo de 0,5 s.
- **Vaivén de corcheas**: triángulo a 1/8 y 90 %. No es cuadrada porque la cuadrada del aparato
  salta sin suavizado y chasquearía en sonidos sostenidos.
- **Giro en tresillo**: seno a 1/8T y 80 %. Periodo de 0,167 s y ±7 dB.
- **Vaivén de compás**: BALANCE (respeta el estéreo de origen), un compás, 50 %.
- **Deriva lenta**: BALANCE libre a 0,07 Hz y 35 %. Correlación 0,98: casi imperceptible, a
  propósito.
- **Contrapunto 180°**: el de negras con la fase a 180°, para emparejar dos pistas.

### Dublay (`dublay`) — 9
Las tomas están medidas con el impulso. A 160 ms caen en 160, 295/300 y 440 ms, la proporción
1 : 1,86 : 2,76 de la guía. Ojo con la saturación de Cinta, que dentro del lazo sube la ganancia en
pequeña señal (ver los fallos). Por eso los tiros dub llevan menos Intensidad de lo que esperaría
quien conozca el aparato.
- **Slapback de cinta**: cabezal 1 a 120 ms e Intensidad 5. Ecos a 120 ms (−19 dB) y 240 (−45).
- **Corcheas de cinta**: cabezal 1 al tempo en 1/8, Intensidad 30 y muelle 15. Ecos a 250, 500 y
  750 ms.
- **Galope de 3 cabezales**: los tres a 160 ms. Ecos a 160, 295 y 440 ms y sus vueltas, que se
  cruzan. Cola de 2,7 s.
- **Tiro dub de cinta**: retorno al 100 %, cabezal 1 en negras, Intensidad 55 y Cinta 40. Ecos cada
  500 ms (−8, −14, −19, −21…) y unos 9 s de cola. Con Intensidad 72 y Cinta 50 no caía.
- **Cabezales 2+3 dub**: retorno, cabezales 2 y 3 a 180 ms (335 y 495 ms) con muelle 35. Es el
  modo 4 del aparato (dos cabezales) más su muelle.
- **Stab de dub techno**: retorno, cabezales 1 y 3 a 375 ms (3/16 a 120 BPM), así que los ecos caen
  en 375 y 1.030 ms. Graves −5 y agudos −6: sub −8,7 y aire −13,5 en la mezcla.
- **Muelle de surf**: muelle 80, cabezal 1 a 20 ms sin realimentación y mezcla 25. Cola de 0,44 s.
  −1,4 LU sobre guitarra (Guitarras).
- **Cinta a la deriva**: Wow 85, Cinta 60, cabezales 1+2 a 420 ms e Intensidad 40. Cola de 5 s.
- **Autooscilación**: Intensidad 97, Cinta 70, los tres cabezales y Nivel −6. Con el impulso la
  energía crece hasta +15 dB sobre el clic y la satura la cinta. Sobre la mezcla, pico −8,2 dBFS.

### TapeLab (`tapelab`) — 10, todos a 0,0 / +0,1 LU con Salida
- **Cinta caliente** (Bus): 15 ips, Entrada +3, Drive 60, bias 60 y wow y flutter mínimos. Con el
  espesor de fábrica (5 µm) el aire caía −6 dB, así que lo bajé a 2 µm (cinta moderna). Queda
  aire −4,6, por la propia saturación.
- **Bobina a 30 ips** (Máster): Drive 40 y bias 70. Bandas entre −1,7 y +0,6.
- **Batería a cinta** (Baterías): Entrada +4, compresión 3:1 desde −6 dB (10/120 ms) y Agudos +3.
  Antes de compensar subía 4,7 LU; Salida −8,7.
- **Bajo en cinta** (Bajos): Graves +4 de énfasis a 300 Hz. Armónicos arriba: brillo +4,4 y aire
  +8,7.
- **Voz en cinta** (Voces): Agudos +4 de énfasis a 3 kHz y compresión 4 dB. El head bump sube el sub.
- **Cinta a 7,5 ips** (Sintes): azimut de 0,35°. La correlación del sinte pasa de 0,81 a 0,60, lo
  mismo sin azimut se queda en 0,81. Brillo −10.
- **Casete gastado** (Lo-fi): 1⅞ ips con separación 0,5, espesor 5 y entrehierro 1,5, wow 35 a
  0,6 Hz, flutter 25 y degradación 35/35 con envolvente. Presencia −9, brillo −20 y aire −35.
  Primero lo probé con separación 2, espesor 10 y entrehierro 3, pero el centroide caía a 128 Hz.
- **Pista de VHS** (Lo-fi): 1,3 ips, más oscura que el casete (presencia −13, brillo −30), wow lento
  (0,3 Hz) con deriva y algo de chew.
- **Cinta masticada** (Creativos): chew 60 a frecuencia 60, a 7,5 ips.
- **Bias bajo** (Distorsión): bias 8, Drive 70 y Entrada −6.

### Chompwand (`chompwand`) — 6, a 0,0 LU con Volumen
- **Color CHOMPI**: Lo-fi 0,06. La saturación del CHOMPI pega fuerte: con Entrada +6 y Lo-fi 0,25
  el pico bajaba 9 dB, que es distorsión y no color. Medios +1,8.
- **Cinta tambaleante**: Lo-fi 0,3, warble 0,5 y filtro DJ en paso bajo (0,38). Brillo −9,6 y aire
  −18.
- **Ping-pong de 16 bits**: varita partida a 0,18 (sólo retardo) y tiempo 0,5. Ecos a 255, 515,
  770… alternando L y R, 2–4 dB menos por vuelta. Correlación 0,47.
- **Reverb de Rings**: varita partida a 0,85 (sólo reverb) y tiempo 0,8. RT60 de 3,2 s.
- **Nube de varita**: varita junta a 0,7 y tiempo 0,7. Ecos cada 690 ms dentro de la reverb y RT60
  de 10 s.
- **Pegamento de batería**: compresor final a 0,3 y Volumen −8,1. El compresor lleva un preamplificador
  de 7·c+1, así que a 0,5 subía +8 LU y llegaba a +6,6 dBFS de pico.

## Lo que no salió, y fallos de los dispositivos que he encontrado

1. **Trémolo a tempo: AutoPan no lo puede hacer.** Sólo reparte entre canales (PANEO o BALANCE),
   no tiene modo de amplitud. No hay preset de trémolo.
2. **AutoPan, forma CUADRADA**: salta sin suavizado y chasquea con sonidos sostenidos. Ningún
   preset la usa.
3. **Revival, HALL con Tamaño mayor de ~1,2: la Caída se acorta.** Las líneas se reservan con un
   margen `T = 2,2` y el HALL escala con `tamaño × 1,9`, así que por encima de 1,16 la línea se queda
   corta. Medido con la Caída en 4 s: 3,77 (tamaño 1), 3,76 (1,2), 2,52 (1,4), 1,97 (1,7), 2,51 (2).
   La PLACA y la FDN dan 3,8–4,0 en todo el recorrido. Mis presets de HALL se quedan en 1,1 y 1,15.
4. **Revival, ROOM L: la Caída depende del Tamaño.** Con 4 s en el mando: 2,92 (tamaño 1), 3,21
   (1,2), 3,60 (1,4), 4,29 (1,7) y 5,01 (2). Las otras salas no lo hacen.
5. **Revolution: el nivel de la cola depende del Tamaño y de la Caída.** La energía de la respuesta
   va como tamaño/(2·caída+1) y no se normaliza. Sobre la mezcla, el gated sale a −12 LU y la
   catedral a +3 LU, y además el pico varía ±1 dB con la semilla de cada instancia. No hay mando
   para compensarlo.
6. **Dublay: la Cinta sube la ganancia del lazo.** La compensación `k8 = (1+0,8·sat)/dr` deja una
   ganancia en pequeña señal de 1 + 0,8·sat, así que el lazo vale Intensidad × 1,05 × (1 + 0,8·sat)
   y no Intensidad × 1,05. Con Cinta 50, una Intensidad de 72 ya se autooscila. No sé si es
   intencionado («la cinta empuja»), pero el mando de Intensidad engaña.
7. **Dalai, Revolution, Revival y Chorus no tienen nivel de salida.** Con la mezcla de fundido,
   una inserción pierde nivel (Dalai y Revival, hasta −3,5 LU) o lo gana (Chorus, hasta +2,7). Los presets de
   inserción se han acotado a mezclas que cumplen ±1,5 LU o van en Ecos o Espacio.
8. **Chorus**: sus retardos base (14 y 21 ms) son mucho más largos que los del chorus del Juno
   (unos 2–5 ms). Los presets Juno son aproximaciones, y las `d` lo dicen.
