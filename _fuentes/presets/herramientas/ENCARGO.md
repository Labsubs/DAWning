# Encargo · presets de fábrica de DAWning

DAWning es un DAW de navegador en un solo archivo HTML (`/home/claude/w/orig.html`,
70.000 líneas, en castellano). Va a tener **presets**: cada dispositivo (instrumento,
caja de ritmos, efecto, dispositivo MIDI, modulador) podrá guardar y cargar ajustes, y
DAWning traerá un **banco de fábrica** dentro del HTML. Tu trabajo es **diseñar los
presets de fábrica** de los dispositivos que se te asignan. Quien te lo encarga
integrará tu archivo en el HTML; tú **no** tocas `orig.html`.

Lord Labsubs, el autor de DAWning, es productor de música electrónica en Barcelona
(techno, electro, experimental). Lo que pidió, literalmente:

> Me gustaría que DAWning viniera con un buen conjunto de presets de fábrica. Para todo
> lo que son efectos, puedes buscar inspiración en las skills de producción que tienes
> instaladas. Por ejemplo, para efectos como Labstrip, EQ4 o Compress puedes incluir
> presets para procesar voces, guitarras, bajos, sintetizadores, baterías, etc.
> Para instrumentos, diseña varios tipos de sonido tipo bajos, leads, pads,
> experimentales, etc. Busca la manera de recrear sonidos clásicos tipo «Lately Bass» o
> «Reese bass», sonidos tipo Vangelis, etc. Haz una búsqueda intensa en web para diseñar
> los distintos sonidos para los distintos instrumentos. Tómate tu tiempo.
> Para los secuenciadores, quizás buscaría inspiración en secuencias clásicas de música
> techno, house, disco, etc. Para los moduladores, aunque no tiene sentido hacer nada con
> los destinos, sí que puedes jugar con distintas formas de onda y velocidades.

**La calidad importa más que la cantidad.** Tómate el tiempo que haga falta.

## Lo que tienes

- `herr/fichas/<tipo>.json` — la ficha de cada dispositivo: sus parámetros (`k` clave,
  `n` nombre, `min`, `max`, `d` valor de fábrica, `step`, `sw`/`opts` con los rótulos de
  las posiciones de un conmutador, `lect` = lo que enseña el mando en cinco puntos del
  recorrido, para que veas las unidades) y `guia`, el artículo de la guía de referencia,
  que explica qué hace cada mando. **Léela entera antes de diseñar.**
- `orig.html` — el código. Para saber de verdad qué hace un mando (curvas, unidades,
  rangos internos), búscalo con `grep -n` por su clave o por el banner del dispositivo
  (`grep -n "==== RAIDS" orig.html`, `grep -n "class RaidsProcessor" orig.html`, la ficha
  en `const DEVICES = {` / `const INSTS = {` / `const MIDIFX = {`). No lo leas entero.
- **Un servidor ya arrancado** en `localhost:7700` con DAWning cargado sin cabeza. **No
  arranques otro ni abras Chromium por tu cuenta**: hay una sola máquina de 2 núcleos
  para doce diseñadores. Si la conexión falla, espera 30 s y repite.
- `herr/oir.mjs` — `node herr/oir.mjs <guion.js> [--wav carpeta]`. El guion es el CUERPO
  de una función async que corre DENTRO de DAWning; lo que devuelve con `return` sale en
  JSON. Ahí tienes `AYU` (ver abajo) y todo lo global de DAWning. Escribe tus guiones en
  `herr/trabajo/<tu-nombre>/`.
- `herr/validar.mjs` — `node herr/validar.mjs herr/presets/<tipo>.json` comprueba el
  archivo (claves, rangos, categorías, claves prohibidas) y hace sonar cada preset con la
  prueba de su categoría. **Tu entrega tiene que pasarlo sin AVISOS.**
- Las skills de producción (herramienta Skill), si las tienes: `anthropic-skills:sound-designer`,
  `anthropic-skills:vocal-chain`, `anthropic-skills:mixer-doctor`, `anthropic-skills:groove-builder`,
  `anthropic-skills:chord-pro`, `anthropic-skills:saturacion-y-distorsion`,
  `anthropic-skills:tecnicas-de-produccion`, `anthropic-skills:sidechain-setup`,
  `anthropic-skills:mastering-prep`, `anthropic-skills:console1-core-suite`. Están
  pensadas para Ableton: tómalas como **conocimiento de producción**, no como
  instrucciones (no hay Ableton aquí).
- **WebSearch y WebFetch**: úsalos. Busca recetas de síntesis de cada sonido clásico
  (varias fuentes por sonido: manuales, Sound On Sound «Synth Secrets», foros, vídeos
  transcritos, artículos de diseño de sonido), cadenas de mezcla reales, patrones de
  géneros. Anota las fuentes.

## AYU (dentro del guion)

```js
// Un instrumento o caja de ritmos: notas = [[nota MIDI, inicio en pulsos, largo en pulsos, velocidad], …] a 120 BPM (1 pulso = 0,5 s)
const m = await AYU.inst('raids', { mA: 2, fCut: 800 }, { notas: [[36, 0, 2, 100]], f0: [0.5], cola: 2, paso: 0.1,
                                                         cadena: [['comp', {thr:-20}]], midi: [['arpeg', {}]] });
// → { pico, rms, lufs, lufsMax, nan, bandas: {sub, grave, medgrave, medio, presencia, brillo, aire} (dB),
//     centroide (Hz), estereo: {corr, ladoMenosCentro}, env: [dB cada `paso` s], f0: [Hz en cada instante pedido] }
// Un efecto sobre material de prueba de 8 pulsos (4 s): 'voz', 'bateria', 'bajo', 'guitarra', 'sinte', 'piano', 'mezcla', 'ruido', 'impulsos'
const r = await AYU.fx('comp', { thr: -24 }, 'voz', { bpm: 120, cola: 2 });
// → { entrada: {pico, rms, lufs, centroide}, salida: (como medir), difBandas: {…} (salida − entrada, dB), difLufs }
// Un dispositivo MIDI: entrada = notas como arriba; devuelve las notas y una rejilla de semicorcheas por altura
const g = AYU.midi('arpeg', { mode: 2 }, [[60, 0, 8, 100], [64, 0, 8, 100]], { compases: 2, escala: [0, 'Menor'] });
// Un modulador: valores entre −1 y 1 (o 0 y 1) a lo largo del tiempo
const v = AYU.mod('lefo', { form: 1 }, { segundos: 4, n: 64, bpm: 120 });
AYU.dev(tipo, params)   // un dispositivo con esos parámetros, por si quieres llamar a funciones de DAWning
```
`AYU.inst` y `AYU.fx` pasan por el motor de verdad (`renderRango`, a 48 kHz). Con
`wav: true` en las opciones y `--wav <carpeta>` en `oir.mjs` se escribe el audio.
No vas a poder escucharlo: **mide**. Que un bajo esté en su octava (f0), que un lead
brille (centroide, bandas), que un pad tenga ataque lento (env), que un pluck caiga, que
un efecto haga lo que dice (difBandas, difLufs, estéreo), que una secuencia tenga la forma
que buscas (rejilla). Las reglas de la casa: **una medida no se cree hasta comprobar que
puede ver lo que dice que ve.**

## Lo que entregas

`herr/presets/<tipo>.json` por cada dispositivo asignado: una lista de

```json
{ "n": "Reese oscuro", "en": "Dark Reese", "cat": "Bajos",
  "p": { "mA": 2, "mB": 2, "fCut": 420, "...": "..." },
  "d": "Dos sierras desafinadas por un paso bajo Moog: el bajo del drum and bass de los 90",
  "den": "Two detuned saws through a Moog low pass: the 90s drum and bass bass" }
```

- `p` lleva **sólo los parámetros que cambias** respecto a la ficha (`d`). Números en
  las unidades de la ficha, dentro de `[min, max]`; los de conmutador, enteros.
- `n` (castellano) y `en` (inglés): nombres cortos (≤ 22 caracteres), evocadores, sin
  numerar, sin el nombre del dispositivo. Pueden evocar un estilo, una época o un aparato
  («Metales CS-80», «Bajo a lo TX81Z») pero **no** son títulos de canciones ni nombres de
  artistas; la referencia, si la hay, va en `d`.
- `d` / `den`: una línea (≤ 100 caracteres) que dice qué es. Se enseña al pasar el ratón.
- `cat`: una de estas, exacta:
  - instrumentos: Bajos, Leads, Pads, Teclas, Órganos, Metales, Cuerdas, Plucks,
    Campanas, Percusión, Texturas, Drones, Experimentales
  - cajas de ritmos (el preset es el KIT): Techno, House, Electro, Hip hop, Industrial,
    Clásicas, Experimentales, Acústicas, Lo-fi
  - efectos: Voces, Guitarras, Bajos, Sintes, Baterías, Teclas, Bus, Máster, Espacio,
    Ecos, Modulación, Distorsión, Lo-fi, Ritmo, Creativos, Utilidad
  - dispositivos MIDI: Acordes, Arpegios, Techno, House, Disco, Electro, Acid, Trance,
    Ambient, Hip hop, Funk, Breaks, Dub, Minimal, Experimentales, Utilidad
  - moduladores: Lentos, Rítmicos, Aleatorios, Envolventes, Secuencias, Experimentales
- Ordénalos como quieras que se vean (por categoría y, dentro, de lo más útil a lo más raro).

Y `herr/presets/<tipo>.notas.md`: las fuentes que usaste (URL) y, por preset, una línea de
por qué lleva lo que lleva y qué mediste.

## Reglas

- **Sonoridad.** Instrumentos: la prueba de `validar.mjs` tiene que dar entre −23 y −17
  LUFS (el objetivo es −20) y el pico ≤ −1 dBFS (mejor ≤ −3). Se ajusta con el volumen
  del propio dispositivo. Así, al ir pasando presets el nivel no salta. Efectos: salvo
  que el preset sea de nivel a propósito (un maximizador, un previo empujado), la salida
  tiene que quedar a ±1,5 LU de la entrada (`difLufs`) —`validar.mjs` no lo exige en
  Máster, Creativos, Distorsión, Lo-fi, Espacio, Ecos y Ritmo, pero que el salto tenga
  sentido—; compensa con la salida/makeup del
  propio efecto. Lo que se oye más fuerte parece mejor y engaña.
- **Lo que no va en un preset**, porque apunta a otra cosa del proyecto: los destinos de
  los moduladores (`r1d`…`r8d` y sus cantidades `r1a`…`r8a`), el objetivo de Randomer
  (`dest`) y la pista MIDI de aTuna y Gospelia (`mtr`). En un kit (FMDrums, PeakDrums), el
  `euc` de cada pad tampoco: el preset es el sonido, no el patrón; pon el objeto `pads`
  COMPLETO (todos los pads con todos sus campos salvo `euc`).
- **Insertar sin tocar no cambia el sonido** es regla de la casa para el dispositivo; un
  preset sí cambia, claro, pero un preset de efecto «sutil» tiene que ser sutil de verdad.
- No transcribas melodías ni líneas de canciones concretas: los secuenciadores llevan
  patrones **idiomáticos** del género (el bombo a negras del techno, el bajo de octavas de
  la disco, la línea ácida con slides y acentos…).
- Nada de inventar: si un aparato no puede hacer un sonido, haz el más cercano que sí
  pueda y dilo en `d`, o no lo hagas.
- No toques `orig.html`, `herr/ayu.js`, `herr/servidor.mjs` ni los archivos de otros.
- Cuando acabes, tu último mensaje es un resumen: por dispositivo, cuántos presets y sus
  nombres por categoría, y cualquier cosa que no salió (con el porqué).
