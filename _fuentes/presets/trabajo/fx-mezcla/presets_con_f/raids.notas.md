# Raids · presets de fábrica: notas

24 presets: Bajos 5, Leads 5, Pads 3, Metales 2, Cuerdas 2, Plucks 2, Campanas 1, Texturas 2, Experimentales 2.
`node herr/validar.mjs herr/presets/raids.json` → **Sin avisos** (todas las pruebas entre −20,3 y −19,9 LUFS, picos entre −5,5 y −19,4 dBFS).

## Lo que hay que saber de Raids para leer estos presets (leído en `orig.html`)

- Modelos por índice (`RAIDS_MODELS`): 0 CSAW, 1 MORPH, 2 SAW/SQR, 3 FOLD, 4 BUZZ, 5 SUB SQR, 6 SUB SAW, 7 SYNC SQR,
  8 SYNC SAW, 9–13 ×3 SAW/SQR/TRI/SINE/RING, 14 SWARM, 15–17 ZLPF/ZBPF/ZHPF, 18 VOWEL, 19 HARM, 20 FM, 21 FB FM,
  22 PLUCK, 23 NOISE, 24 WTBL, 25 VOSIM, 26 GRAIN, 27 TOY, 28 HAT.
- SAW/SQR con Timbre 0 es un diente puro y con Timbre 1 una cuadrada; el ancho es `0,5 − Color·0,48`
  (Color 0,52 → pulso del 25 %). HARM con Timbre 0 es un seno puro: lo uso de suboscilador.
- FM: relación = `0,5 + round(Color·15)·0,5` (Color 0,0667 → 1:1; Color 0,4 → 1:3,5). El índice es `Timbre·2,2`
  **ciclos**, o sea hasta 13,8 rad: con Timbre 0,7 aliasa (medido: «aire» a −22 dB en un C5), así que los presets
  FM trabajan con Timbre ≤ 0,4 y suben el índice con la envolvente de filtro por la matriz.
- WTBL: Color elige tabla con `(Color·20)|0`: choir 0,125 · bowed 0,375 · cello 0,425 · waves 0,675 ·
  fantasy 0,925 · bell 0,975.
- Matriz: orígenes 0 LFO1, 1 LFO2, 2 env. filtro, 3 env. amplitud, 4 velocidad, 5 nota, 6 LFO3. Destinos 1 tono,
  2 tono A, 3 tono B, 4 timbre A, 5 color A, 6 timbre B, 7 color B, 10 corte (×6 octavas), 14 timbre WFX,
  17 caída de filtro (factor ×4^c). El tono se modula a **2 octavas por unidad**: 0,002 ≈ ±5 ct.
- No hay forma de escalar la PROFUNDIDAD de una ruta con otra (no hay VCA de modulación), así que el **vibrato con
  retardo** del CS-80 no se puede hacer: los metales llevan un vibrato fijo muy leve. Tampoco hay ensemble/coro:
  el «ensemble» de las cuerdas sale de SWARM y de dos LFOs de tono.
- El glide en MONO desliza siempre desde la nota anterior, ligada o no: no hay «slide sólo en ligado» de 303, así
  que el ácido va sin glide y el acento lo hace la velocidad.
- Los filtros MOOG/303/MS-20/SEM pierden nivel con la resonancia (el lazo pasa por `tanh`): el ácido llega a
  −20,3 LUFS con el Volumen a +6 dB, el tope.

## Fuentes

- Reese: https://alijamieson.co.uk/2021/08/14/reeses-pieces-how-to-create-kevin-saundersons-legendary-bass-patch/ ·
  https://blog.native-instruments.com/reese-bass/ (±0,3 st o ±0,15 st, paso bajo ~650 Hz, 14 % de resonancia, mono) ·
  https://emastered.com/blog/reese-bass · https://bassgorilla.com/what-is-a-reese-bass/
- Hoover / Alpha Juno «What the»: https://www.gearnews.com/?p=246754 (preset 86, sierra con PWM, envolvente de tono) ·
  https://forum.renoise.com/t/roland-alpha-juno-style-what-the-patch/70579 (sub cuadrada, PWM, caída de tono, mono con glide) ·
  https://musicradar.com/news/tech/blast-from-the-past-roland-alpha-juno-608881 ·
  https://elektronauts.com/t/syntakt-patch-requests-alpha-juno-2-hoover/198696
- 303: https://github.com/thorinside/nt_303 (caída de filtro 30–3000 ms, slide 60 ms, acento = barrido + volumen) ·
  https://articles.roland.com/beyond-acid-pushing-the-tb-303-into-new-sonic-territory/ ·
  https://rolandcloud.com/getmedia/b3e2da28-1951-467e-bd79-7aae34481570/TB-303-Manual-E.pdf
- Minimoog: https://www.musicradar.com/how-to/minimoog-analogue-bass (sierra 32' + cuadradas 16' a ±10 ct, corte ~120 Hz,
  25 % de énfasis, contorno 60 %, caída 0,2 s) · https://www.musicradar.com/news/master-the-minimoog-model-d-create-classic-bass
- TX81Z: https://gearspace.com/threads/solid-bass-lately-bass.783463/ · https://hollowsun.com/nostalgia/contributors/tx81z/index.html ·
  https://csound.com/icsc2019/proceedings/3.pdf
- Wobble: https://musicradar.com/how-to/lfo-wobble-bass (LFO de triángulo a 1/8T sobre el corte, LP, distorsión) ·
  https://www.musicradar.com/how-to/create-wobble-bass-logic-es2-synth
- Sync: https://www.syntorial.com/preset-recipe/the-cars-lets-go-lead (esclavo +9 st, envolvente de +19 st con caída
  de 3,9 s sobre el tono del esclavo, mono legato) · https://musicradar.com/how-to/6-pro-synth-programming-techniques
- Supersaw: https://www.perfectcircuit.com/signal/super-saw-history (siete dientes, Detune y Mix) ·
  https://producelikeapro.com/blog/supersaw-synth-explained/
- Chip: https://nesdev.org/wiki/APU_basics (pulso de 12,5/25/50/75 %, volumen por software) · https://ddrkirby.com/articles/nes-chiptunes-unlock-everything/nes-chiptunes-unlock-everything.html
- Metales: https://www.soundonsound.com/techniques/synthesizing-brass-instruments (Synth Secrets: el brillo crece con la
  sonoridad, ADSR de filtro con la velocidad, vibrato con retardo a ~5 Hz y muy poco profundo) ·
  https://www.syntorial.com/preset-recipe/vangelis-blade-runner-brass/ (ataque de filtro 650 ms, amplitud 250 ms) ·
  https://musictech.com/tutorials/how-to-emulate-sounds-of-blade-runner/ (dos sierras a pocos cents, filtro con
  ataque ~1 s, deriva aleatoria lenta del segundo oscilador) · https://reverbmachine.com/blog/vangelis-blade-runner-synth-sounds ·
  https://www.syntorial.com/preset-recipe/van-halen-jump-brass/ (sierra con unísono a 9 ct, caída larga)
- Cuerdas: https://musicradar.com/how-to/synth-string-synth-choir (pulso del 5–20 % + otra octava arriba, LP 6 kHz, HP
  200 Hz, coro de tres ramas) · https://store.cherryaudio.com/modules/solaris-ensemble (tres retardos con LFOs a 120°) ·
  https://www.kvraudio.com/forum/viewtopic.php?p=2623291
- Pad de PWM: https://www.attackmagazine.com/?p=133239 (PWM por LFO, coro, paso alto) ·
  https://www.adorama.com/col/productManuals/ROJU06A.pdf
- FM y campana: https://ccrma.stanford.edu/software/clm/compmus/clm-tutorials/fm2.html (campana de Chowning, índice que cae) ·
  https://cim.mcgill.ca/~clark/nordmodularbook/fmtheory.htm
- Braids: https://pichenette.readthedocs.io/en/latest/modules/braids/manual/ · https://www.softube.com/user-manuals/mutable-instruments-braids
- VOSIM: https://csound.com/manual/opcodes/vosim/ · https://puremagnetik.com/products/speektra-vosim-vocal-robot-vst-plugin

## Por preset

Medido con `herr/trabajo/raids/m.mjs` (la prueba de su categoría + una nota sola con env cada 50 ms y f0) y
`ventanas.mjs` (centroide y f0 por ventanas de 100 ms). Los LUFS son los de la prueba de `validar.mjs`.

### Bajos
- **Reese de los 90** — dos SAW/SQR en diente a −12/+12 ct (batido de ~0,9 Hz en C2), MS-20 paso bajo a 700 Hz con
  resonancia 5 (el MOOG a 4 polos dejaba los medios 22 dB por debajo de los graves; el de 2 polos con los
  osciladores a +4/+2 dB ensucia y deja medios); LFO3 deriva el desafinado, LFO2 hace respirar el corte ±0,5 oct.
  Mono con glide de 40 ms. f0 65,3 / 65,3 / 65,2 Hz en C2; −20,1 LUFS, pico −15; env de −18 a −22 dB con el batido.
- **Ácido 303** — diente por la escalera de diodos, corte 450 Hz, resonancia 8,5 (bajo la auto-oscilación, que llega
  hacia 10), env 0,55 con caída de 220 ms y sostenido 0. Velocidad → corte (+0,2) y → caída (−0,3): medido, vel 127
  frente a 60 da +5 dB y +7 dB de presencia. Sin glide (ver arriba). f0 65,3–65,4 Hz; −20,3 LUFS a +6 dB de volumen.
- **Bajo Moog** — diente + cuadrada una octava arriba a +8 ct, escalera MOOG a 200 Hz, resonancia 3,5 (~25 %),
  contorno 0,55 con caída 250 ms, sostenido de amplitud lleno, glide 30 ms. f0 64,7 → 65,6 Hz; env plana a −21 dB.
- **Bajo a lo TX81Z** — FM 1:1 con Timbre 0,12 que la env de filtro sube +0,3 en el ataque (≈5,8 rad) y cae en 160 ms,
  más un seno (HARM) a −4 dB. f0 65,4 Hz en las tres ventanas; los medios caen a −92 dB en el sostenido: el «pop»
  sólo está en el ataque, como en el original. Dos operadores, no cuatro, y sin las ondas no senoidales del TX81Z.
- **Wobble** — diente + seno por un MS-20 a 150 Hz, resonancia 7, LFO1 seno a corcheas sincronizadas → corte ±3,3 oct.
  env de una nota: oscila entre −18 y −38 dB cada 0,25 s (corcheas a 120). f0 65,5 / 64,9 Hz (la primera ventana
  cae con el filtro cerrado y no da f0).

### Leads
- **Hoover** — dos CSAW (Color 0,6) con un LFO de triángulo a 3,5 Hz moviendo los anchos en contrafase (PWM), B una
  octava abajo a +15 ct. La env de filtro (fEnv 0) va al TONO: sostenido 1 → +1 oct, compensado con octA −1/octB −2;
  entra subiendo una octava en 60 ms y al soltar cae una octava en 350 ms. Medido en la suelta: 131 → 116 → 100 → 80 →
  68 Hz en 0,3 s. f0 en sostenido ≈130 Hz (la octava de abajo manda, por diseño). Mono, glide 100 ms.
- **Sincronía que barre** — SYNC SAW con Timbre 0,1 y la env de filtro +0,8 al timbre (relación 5,5 → 1,75 con caída
  de 0,9 s), un diente a −12 dB de cuerpo, vibrato de 5,5 Hz ±10 ct. Centroide 1558 → 1322 → 1133 → 797 Hz en 1 s.
- **Supersierra trance** — SWARM (abertura 0,35, lados 0,75) + otro SWARM una octava arriba a +9 ct y −8 dB, LP a
  9 kHz con algo de env, polifónico. Centroide de la prueba 1212 Hz, brillo −37 dB. Los siete dientes de SWARM están
  desafinados en pasos iguales, así que se realinean ~2 veces por segundo en C4 (la env de una nota late de −19 a
  −28 dB); el +9 ct de la segunda capa reparte esos picos.
- **Lead cuadrado** — dos cuadradas (50 % y 38 %) a +6 ct, la segunda a −7 dB para que el batido no hunda más de
  unos dB; escalera MOOG a 2,2 kHz con seguimiento 0,5, vibrato 5,2 Hz ±8 ct, glide 70 ms. f0 261–262 Hz.
- **Chip de 8 bits** — pulso al 25 % (Color 0,52), filtro DIRECTO, caída de 250 ms a sostenido 0,55, vibrato de
  triángulo a 6 Hz ±12 ct. f0 260,8–261,2 Hz; «aire» a −46 dB: los bordes duros sin filtrar.

### Pads
- **Pad de PWM** — cuadrada con el ancho recorrido por un LFO de triángulo a 0,6 Hz (del 45 % al 7 %) + diente a +7 ct,
  SEM a 2,5 kHz que abre en 0,8 s. Ataque 0,6 s: env −52 → −24 dB en 0,6 s; release 1,5 s.
- **Coro de vocales** — VOWEL en A + tabla «choir» recorrida por el LFO3 (0,12 Hz); el LFO2 deriva las formantes.
  Centroide 1065–1081 Hz, el pico de energía en los medios (−22 dB) como una voz. Ataque 0,9 s, release 2 s.
- **Tabla que respira** — tabla «waves» recorrida por un LFO3 a 0,08 Hz (12 s por vuelta) + «fantasy» a +8 ct; el SEM
  abre en 1,5 s. env −60 → −26 dB en 1,2 s, y sigue subiendo lento hasta −24 dB con el filtro.

### Metales
- **Metales CS-80** — dos dientes a +7 ct por el SEM (12 dB, como el CS-80) a 450 Hz, seguimiento 0,5, env de filtro
  con ataque 0,45 s, caída 1,8 s y sostenido 0,45; amplitud con ataque 0,12 s. Velocidad → corte (+0,12) para el
  brillo con la fuerza que pide Synth Secrets; vibrato fijo de 5 Hz ±5 ct y deriva lenta del oscilador B con el LFO3.
  Medido en C3: centroide 153 → 255 → 335 → 362 Hz en 1,2 s y vuelta a 151 Hz a los 2,8 s. Sin vibrato con retardo.
- **Metales OB** — dos dientes a −9 ct por la escalera MOOG a 800 Hz, env rápida (ataque 30 ms, caída 350 ms). env
  de C3: −23 dB al golpe y −30 en el sostenido; el batido de 9 ct lo hace subir y bajar unos 5 dB cada 1,5 s.

### Cuerdas
- **Máquina de cuerdas** — SWARM cerrado (0,08) + pulso del 14 % una octava arriba a −5 dB, LP limpio a 5,5 kHz,
  dos vibratos (6 Hz ±3 ct al A y 0,6 Hz ±5 ct al B) en vez del ensemble que Raids no tiene; ataque 0,35 s, release
  1,2 s. Las frecuencias de los dos LFOs son mías, no de un esquema: no encontré una fuente fiable de las del aparato.
- **Cuerdas frotadas** — tablas «bowed» y «cello» del Braids a +7 ct; la env de filtro (fEnv 0) recorre el timbre de la
  primera en 0,6 s como un arco que aprieta, vibrato 5,5 Hz ±5 ct. Centroide de la prueba 839 Hz; f0 131 Hz estable.

### Plucks
- **Cuerda pulsada** — PLUCK (Karplus-Strong) con púa 0,8 y Color 0,7; caída de amplitud 1,5 s a 0. env: −18 → −31 dB
  en 0,25 s y luego −1 dB cada 50 ms. f0 262,3 Hz (lo que da el lazo de longitud entera a 48 kHz: +5 ct).
- **Pluck de filtro** — diente + cuadrada una octava arriba a −8 dB, escalera MOOG a 400 Hz con env 0,6 y caída 250 ms,
  amplitud a 0 en 0,7 s. Medios −26,6 → −37 → −65 dB a 0, 0,1 y 0,2 s: el golpe se cierra rápido.

### Campanas
- **Campana FM** — FM 1:3,5 con índice 0,08 + 0,22 de la env (caída 1,2 s) sobre la tabla «bell» a −6 dB, filtro
  DIRECTO, caída de amplitud 3 s. Centroide 3,4–3,7 kHz, «aire» −45 dB (sin aliasing a la vista). Ojo: con 1:3,5 los
  parciales salen en múltiplos de f/2 (1; 2,5; 4,5; 6…), y el f0 mide una octava abajo (261,6 Hz para un C5).

### Texturas
- **Viento afinado** — ruido (NOISE, banda ancha centrada en ~400 Hz) por el paso banda limpio con Q 14 y seguimiento
  1 desde 261,6 Hz: cada nota silba en su altura. Medido: f0 134 / 267 / 398 Hz para C3, C4 y G4 (algo alto, el f0
  sobre ruido no es fino). LFO3 a 0,07 Hz mueve el ruido. Ataque 1,5 s, release 2,5 s.
- **Nube granular** — dos GRAIN (B una octava arriba a +7 ct); LFO3 y LFO2 mueven lo que suena dentro de cada grano y
  su largo; WFX en FOLD al 40 % después del VCA. Centroide 3,75 kHz, bandas casi planas de medios a aire.

### Experimentales
- **Voz de robot** — VOSIM con la formante saltando por el LFO1 aleatorio a 8 Hz. f0 261,6 Hz estable; la energía en
  medgrave–presencia (−27 a −30 dB) y poco por encima de 6 kHz (brillo −46 dB).
- **Metal roto** — FOLD contra FM (B una octava y una quinta arriba) cruzados en XOR antes del filtro (WFX pre VCF al
  70 %), MS-20 a 3 kHz con resonancia 6; el LFO2 mueve el timbre del cruce. f0 inarmónico (271 Hz para un C4),
  brillo −31 dB.

## Lo que no se pudo y por qué
- Vibrato con retardo (metales): la matriz suma rutas pero no multiplica una por otra.
- Slide de 303 sólo en notas ligadas: el glide de Raids en MONO desliza siempre.
- Coro/ensemble real (Hoover, Solina, Juno): Raids no lleva coro; se aproxima con desafinado y LFOs de tono, y el
  coro de verdad va en la cadena de efectos.
- Arpegio de chiptune: Raids no tiene secuenciador de pasos; para el trino de octavas hace falta un arpegiador MIDI.
