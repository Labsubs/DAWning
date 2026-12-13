# Surgeon · notas de los presets de fábrica

24 presets. Generados con `herr/trabajo/surgeon/gen.py` (la lista comentada) y medidos con
`herr/trabajo/surgeon/m.mjs`, que renderiza cada sonido una vez y mide el espectro por ventanas de
tiempo (`AYU.medir` con `desde`/`hasta`). `node herr/validar.mjs herr/presets/surgeon.json` da
**Sin avisos**: todos entre −20,1 y −19,6 LUFS en su prueba, con picos entre −15,2 y −5,8 dBFS.

## Cómo traduje los números de los FM clásicos a Surgeon

Lo saqué del código (`class SurgeonProcessor`), no de la guía:

- **Índice.** Cada modulador suma a la fase de su portadora `salida × nivel × 2,2` ciclos, así que
  el nivel 1 vale 2,2 × 2π ≈ 13,8 rad. En el DX7 el nivel de salida 99 da unos 13,1 rad y el índice
  se reduce a la mitad cada 8 pasos (dato de *FM Theory & Applications*, citado en yamahamusicians).
  Equivalencia que usé de partida: **nivel Surgeon ≈ 0,95 · 2^(−(99 − OL)/8)** (OL 99 → 0,95;
  89 → 0,40; 79 → 0,17; 74 → 0,11; 58 → 0,03). Después lo corregí midiendo.
- **Realimentación.** Surgeon suma `muestra anterior × fdbk × 0,6` ciclos sin promediar las dos
  últimas muestras, como sí hace el DX7. Medido en el bajo de TX81Z: con fdbk 0,3 la banda de aire
  (12–20 kHz) queda a −88 dB en el ataque; con 0,5 sube a −39 dB y con 0,65, a −32 dB: el operador
  ya no hace una sierra, hace ruido. Por eso **el «feedback 7» de un DX se queda aquí en 0,30–0,35**,
  y sólo el lead áspero (0,45) y la chatarra pasan de ahí a propósito.
- **Envolventes.** Las del DX/TX son de velocidad y nivel. Pasé las velocidades a tiempos con la
  tabla de msfa/Dexed: una caída a fondo con velocidad 50 tarda ≈ 1,3 s, y el tiempo se duplica cada
  ~6 pasos de velocidad. Surgeon sólo tiene **dos** envolventes de modulación (A para el operador A;
  B para B1 y B2 a la vez, con el mismo nivel) y una sola de amplitud para todas las portadoras.
  Por eso cada patch de seis operadores se queda en sus dos ideas principales.
- **Velocidad → índice** (lo que en el DX es la sensibilidad a la velocidad de cada operador) va
  por la matriz: origen 4 (velocidad) → destino 9 (nivel A) o 10 (nivel B). La cantidad se suma al
  nivel (a velocidad 100 suma ≈ 0,68 × cantidad), y la envolvente lo escala después.
- **Glide, envolvente de tono del DX7 y «sincro».** El tono y los ratios se modulan desde la
  envolvente de filtro (origen 2). Ojo: con `Env → filtro` a 0 esa envolvente **no se calcula**
  (`envFiltroViva`), así que en «Metales FM» y «Lead sincronizado» va a 0,001: el filtro se mueve
  6 milésimas de octava y la envolvente sí corre.
- **Algoritmo 8 (Aditivo)** es el truco de las campanas y las láminas: en la salida X, B1 suena
  como un parcial sinusoidal pesado por `nivel B × envolvente B`, así que es **un parcial con su
  propia caída**, más rápida que la de la amplitud, como el de una lámina real.
- **Algoritmo 7 (Paralelo)** son dos pilas de dos operadores (A→C y B2→B1); con Mix a 0,5 suenan las
  dos. Es lo más parecido al algoritmo 5 del DX7 (tres pares) y lo uso en el piano eléctrico, el
  Reese, los metales sintéticos y los pads.

## Fuentes

Datos de los patches originales:
- ROM1A del DX7 en SysEx (lo decodifiqué yo, con el ajuste fino de la frecuencia):
  https://raw.githubusercontent.com/mmontag/dx7-synth-js/master/roms/ROM1A.SYX —
  E.PIANO 1, BASS 1, TUB BELLS, BRASS 1, MARIMBA, CLAV 1, VIBE 1, E.ORGAN 1, STEEL DRUM.
- Colección de Glenn Scott en JSON (paquete npm `dx7-patches`, sin el ajuste fino):
  https://www.npmjs.org/package/dx7-patches — CELESTE, GLOKENSPL, BELLS, CHIMES, XYLOPHONE, COW BELL, LOG DRUM.
- Lately Bass, datos de un dueño de TX81Z (algoritmo, op3 al doble, op4 realimentado, niveles 99/74/71/79):
  https://forum.ableton.com/viewtopic.php?p=1442596
- Otra versión de la ficha de Lately Bass, que no cuadra con la anterior (algoritmo 3, op2 a 4,00):
  https://forum.ableton.com/viewtopic.php?p=1149751
- Estructura de Lately Bass: pareja 1:1, un modulador del modulador al doble con ataque y caída rápidos
  para el golpe: https://kvraudio.com/forum/viewtopic.php?p=7577102
- Solid Bass y Lately Bass son «casi idénticos» (cambian la sensibilidad a la velocidad y el nivel del op4):
  https://gearspace.com/threads/solid-bass-lately-bass.783463/
- https://en.wikipedia.org/wiki/Yamaha_TX81Z
- Modelo en Csound del TX81Z (Lately Bass con realimentación en el OP4): https://csound.com/icsc2019/proceedings/3.pdf
- Digitone: el algoritmo 5 se parece al 2 de los DX/TX de 4 operadores; preset A036 TX Bass:
  https://www.elektronauts.com/t/digitone-solid-bass-tips/204762
- Bajos de techno en Digitone (ratios simples, envolventes cortas, LFO al ratio, paso bajo):
  https://stage2.elektronauts.com/t/creating-techno-style-bass-sounds/142894
- Sonidos de madera en Digitone (cómo pasar ratios del DX con su desplazamiento):
  https://www.elektronauts.com/t/wood-sounds-tutorial-with-ratio-offsets/99029
- Bajos FM en el Montage/MODX (operador con velocidad para el golpe): https://yamahasynth.com/learn/synth-programming/basics-of-fm-synthesis-lesson-5-new/

Teoría:
- Índice máximo del DX7 (π·2^(33/16) ≈ 13,1 rad) y la regla de los 8 pasos:
  https://yamahamusicians.com/forum/threads/modulation-index-vs-modulator-output-setting.7030/
- Metales de Risset y Chowning: el índice proporcional a la envolvente de amplitud:
  https://ccrma.stanford.edu/~jos/sasp/FM_Brass.html
- Tutorial CLM de CCRMA: tambor 1:1,4 con el índice cayendo rápido; campana tubular de tres pares:
  https://ccrma.stanford.edu/software/clm/compmus/clm-tutorials/fm2.html
- FM de instrumentos reales (metales con realimentación, «wow» del modulador, pianos 1:13:4:1):
  https://csclub.uwaterloo.ca/~pbarfuss/FM_Synthesis_of_Real_Instruments.pdf
- Ejemplos de Georgia Tech (campana 110:210, golpe 80:55): https://dspfirst.gatech.edu/chapters/03spect/demos/fmsynth/index.html
- Sound On Sound, Synth Secrets: campanas (golpe inarmónico breve, nota, cola):
  https://www.soundonsound.com/techniques/synthesizing-bells
- Parciales de una campana (1, 2, 2,4, 3, 4): https://northcoastsynthesis.com/news/totally-tubular

## Preset a preset

Medidas: centroide (Hz) en ventanas de tiempo con una nota a velocidad 100 (graves en C2, el resto
en C3, campanas en C5) y f0 por autocorrelación. Abajo, «→» es la caída del brillo en el tiempo.

### Bajos
- **Bajo a lo TX81Z** — El algoritmo 2 de los TX/DX de 4 operadores, (op3 + op4) → op2 → op1, es el
  algoritmo 2 de Surgeon: B1 y B2 → A → C. B1 = 2 (el op3 «al doble») y B2 = 1 realimentado (el op4).
  Niveles 74/71/79 → A 0,3 y B 0,3, más altos que la conversión porque con 0,11 sonaba a seno. La
  envolvente B cae en 80 ms (el golpe del modulador del modulador) y la A, en 250 ms. Velocidad →
  nivel A. Medido: f0 65,5 Hz (C2); centroide 621 (0–0,1 s) → 182 (0,1–0,3 s) → 199. Golpe y caída.
- **Bajo DX pulsado** — BASS 1 de la ROM1A: portadora con una 1:1 de cuerpo y moduladores ×5 y ×9
  (op4 y op6) que se cierran en seguida. Aquí algoritmo 4 (A, B1 y B2 → C), B1 = 5, B2 = 9, envolvente
  B de 0,1 s a 0. Medido: f0 65,4; 696 → 125 → 130. El pellizco dura una décima y deja un bajo redondo.
- **Bajo techno barrido** — Pila en serie 1:1:2:1 con el nivel A movido por un LFO triangular
  sincronizado a 2 compases (`l1dv` 1 = 8 pulsos). Medido con 16 corcheas: el centroide va de ~165 Hz
  a ~350 Hz y vuelve en cada ciclo de 4 s; con la primera versión (cantidad 0,15) sólo iba de 121 a
  180 y no se notaba: subí la cantidad a 0,28.
- **Reese FM** — Algoritmo 7 con las dos pilas a 1:1, Mix 0,5 y Detune 0,7: la portadora C no se
  desafina y B1 baja un 0,77 % (≈ 13 cents), que a C2 da un batido de ~0,5 Hz. Harm 0,3 para que
  cada pila sea más sierra, paso bajo a 1,5 kHz. Medido: f0 65,9 (la media de las dos), 121–210 Hz.
- **Bajo ácido FM** — Sierra FM (1:1 con realimentación 0,3) por el paso bajo resonante (Res 6) con
  envolvente propia de 180 ms que cierra 4,5 octavas desde 3 kHz, más glide de 60 ms. Medido:
  320 → 137 → 125 Hz. La resonancia sube la sonoridad, así que va a −14,8 dB.

### Leads
- **Lead FM áspero** — Serie con B2 a fdbk 0,45, por encima del límite limpio a propósito: grano.
  Vibrato de 5,5 Hz (±7 cents) y glide de 40 ms. Medido: f0 261–262 (C4); centroide 1117–1183 → 850.
- **Lead sincronizado** — Dos ranuras de la matriz llevan la envolvente de filtro al ratio de A
  (+1 octava cada una): el modulador arranca a ×4 y baja a ×1 en 350 ms, como un oscilador
  sincronizado que se cierra. Medido: 2335 → 1407 → 693 Hz; f0 261,6 al asentarse.

### Pads
- **Pad de cristal** — Dos pilas suaves: C con A a ×7 (nivel 0,07) y una octava (B1 = 2) con B2 a ×5;
  dos LFOs lentos (0,13 y 0,21 Hz) mueven los dos índices. Ataque de 1,2 s. Medido: 215 (0–0,3 s) →
  418–440 → 345 Hz; la envolvente sube de −58 a −32 dB en 0,6 s.
- **Pad que respira** — Lo contrario de un piano eléctrico: el índice tiene ataque de 2 s (A) y 3 s
  (B), así que el brillo llega después del volumen. Medido: 135 → 149 → 271 → 358 Hz.

### Teclas
- **Piano eléctrico DX** — E.PIANO 1 (algoritmo 5, tres pares): op2 a ×14 con nivel 58 y sensibilidad
  a la velocidad 7 sobre op1 (la púa), y pares 1:1 para el cuerpo. Aquí: A = 14 con caída de 350 ms
  a 0,12, velocidad → nivel A, B2 → B1 a 1:1 con caída de 2,5 s, Mix 0,55. Medido a C4: 1161 Hz de
  ataque a velocidad 60 y 1701 a 120 (la velocidad hace la campana); a C3: 867 → 299 → 157 Hz. Con
  Detune 0,25 la púa desafinada engañaba al detector de f0 (280 Hz en lugar de 262 a los 0,1 s); a
  0,12 queda el batido del cuerpo y el f0 sale a 262.
- **Wurli FM** — Onda sólo de impares (Harm −0,35) para la lengüeta, 1:1 sensible a la velocidad y
  trémolo de amplitud (LFO a 5,5 Hz → volumen, ±1,9 dB). Medido: la envolvente oscila ±1,5 dB;
  323 → 307 → 202 Hz.
- **Clavinet FM** — CLAV 1: moduladores ×6 y ×8 encima de portadoras a 0,5 y 2. Aquí, algoritmo 3 con
  B1 = 6 (que modula a A y a C) y B2 = 8, Harm 0,2, paso alto a 180 Hz y release de 40 ms (el
  apagador). Medido: 1617 → 427 → 413 Hz: el ataque más brillante de las teclas.

### Órganos
- **Órgano FM percusivo** — E.ORGAN 1 son seis portadoras (0,5 · 1 · 1,5 · 3…): tiradores. Aquí,
  aditivo: C (8′), B1 = 2 (4′), B2 = 4 (2′) y A = 3 (2⅔′), que además modula un poco a C y se apaga en
  0,5 s, como la percusión del tercer armónico de un Hammond. Vibrato de 6,7 Hz. Medido: 436 → 373 → 320 Hz.

### Metales
- **Metales FM** — Chowning/Risset: 1:1 y el índice sube con el ataque (70 ms) y se asienta (0,75);
  BRASS 1 usa realimentación 7 (aquí 0,35) y un modulador más (B, 0,12). La envolvente de filtro tira
  del tono −48 cents al empezar y lo suelta en 120 ms. Medido: 391 → 650 → 490 Hz: el brillo sube
  después del ataque, que es lo que hace sonar a metal. Con nivel A 0,25 sólo llegaba a 360.
- **Metales sintéticos** — Las dos pilas desafinadas (Detune 0,4), onda rica y un paso bajo que se
  abre en 60 ms y se queda a 2,3 kHz: el stab de metal de sintetizador. Es el que más varía entre
  ventanas (261 → 360 → 191 Hz) por el batido de las dos pilas; en acorde, 504 Hz.

### Plucks
- **Pluck FM** — Pila 1:2 con ×5 encima; el índice cae en 200 ms y el ×5 en 80 ms. Medido: 1220 → 268 Hz.

### Campanas
- **Campanas tubulares** — TUB BELLS: pares 3,5:1 con el índice cayendo muy despacio (velocidad 12) y
  un par aparte a frecuencia fija para el golpe. Aquí: A = 3,5 con caída de 6 s y B1 = 5 aditivo que
  muere en 0,3 s; release de 4 s. Medido: 2586 → 2394 → 2021 → 1448 Hz. El f0 sale a 262 Hz para una
  nota de 523: con 1:3,5 los parciales son 1 · 2,5 · 4,5 · 6… veces la nota, todos múltiplos de la
  mitad, y la autocorrelación encuentra esa mitad. Es la tónica virtual una octava por debajo que
  tiene la campana tubular de verdad.
- **Campana de Chowning** — La del artículo de 1973: 1:1,4 (LIBRE) e índice 10 (nivel 0,72) que cae
  con la amplitud. Medido: 4576 → 4311 → 3778 → 2938 Hz; f0 104,6 = 523 / 5, el divisor común de 1 y 1,4.
- **Glockenspiel** — GLOKENSPL pone moduladores a ×8 y ×16. Aquí, A = 8 que se apaga en 0,3 s (el
  tintineo) y B1 aditivo a ×2,76, el segundo modo de una barra libre. Medido: 1637 → 640 → 553 → 526 Hz.
  f0 517 → 512 Hz porque el 2,76 no es armónico; el oído oye la fundamental.
- **Vibráfono** — VIBE 1 lleva un ×14 de golpe con velocidad; las láminas del vibráfono se afinan
  con el cuarto parcial. Aquí: A = 14 muy corto, B1 = 4 aditivo con caída de 1,5 s y trémolo de motor
  (5,2 Hz → volumen, ±2,9 dB). Medido: f0 523,3; 979 → 571 → 536 Hz; la envolvente oscila entre −20 y −26 dB.

### Percusión
- **Marimba FM** — MARIMBA: moduladores ×3 y ×5 que caen en seguida sobre portadoras graves. Aquí
  A = 4 a 60 ms (el golpe de madera) y B1 = 4 aditivo de 0,25 s (el cuarto parcial). Medido: f0 130,8;
  233 → 132 Hz; dura 0,45 s.
- **Percusión metálica** — Relaciones irracionales para la chapa: C = 3, A = 3 × 1,41, B1 aditivo a
  3 × 2,71 (LIBRE), índice 0,6 que cae, paso alto a 300 Hz. Medido: 1819 → 684 → 669 Hz. Es la que
  sustituye al cencerro (COW BELL usa ×7 y una fija a 524 Hz).

### Drones y Experimentales
- **Drone inarmónico** — Algoritmo 7 en LIBRE (A = 1,5; B1 = 2,01, la octava apenas desafinada; B2 =
  3,3) con tres LFOs entre 0,05 y 0,11 Hz moviendo el ratio de A, el de B2 y el nivel A. Ataque de
  1,5 s. Medido: 93 → 144 → 223 Hz y la envolvente sube de −56 a −30 dB en 0,6 s.
- **Chatarra inarmónica** — Ratios irracionales (1,41 · 2,73 · 3,97) que dos LFOs aleatorios
  sincronizados cambian cada semicorchea (A, ±0,5 octavas) y cada corchea (B1, ±0,4). Medido: 933 → 307 Hz,
  y f0 sin valor o a 32 Hz, que es lo esperable.

## Lo que no salió, y por qué

- **«Solid Bass» aparte.** No es del DX7: es de la familia de 4 operadores (DX21/DX27/DX100) y, según
  quien tiene los dos aparatos, es casi el mismo patch que Lately Bass (cambian la sensibilidad a la
  velocidad y el nivel del op4). Dos presets casi iguales no aportaban nada. En su lugar va el bajo
  de verdad de la ROM del DX7 (BASS 1): «Bajo DX pulsado».
- **Los números exactos de Lately Bass** no los pude contrastar: las dos fichas publicadas no
  coinciden entre sí. Usé la del dueño del TX81Z (estructura, ratios, niveles y realimentación),
  que coincide con la descripción de KVR, y las envolventes las ajusté midiendo el golpe y la caída.
  Las ondas no senoidales del TX81Z no existen en Surgeon; Harm cambia las cuatro a la vez.
- **Frecuencia fija.** TUB BELLS (op5 a 322 Hz), COW BELL y STEEL DRUM usan un operador a frecuencia
  fija. Surgeon no la tiene: el golpe se hace con un parcial aditivo que sigue a la nota.
- **Cuatro presets probados y descartados** para no pasar de 24: Celesta (muy parecida al
  glockenspiel), Cuerdas DX, Realimentación salvaje (el lead áspero ya enseña la realimentación) y
  Tambor de madera (el 80:55 de Chowning, con un índice tan breve que a C3 sólo suena a golpe sordo:
  189 Hz en los primeros 100 ms).
