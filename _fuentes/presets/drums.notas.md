# BasicBeat · notas de los presets de fábrica

Seis presets. BasicBeat sólo tiene cinco mandos —Kit, Afinación, Caída y Chasquido para el
kit entero, y Volumen—, así que un preset es una elección de kit y un punto de afinación y
de longitud. Afinación mueve TODAS las ranuras a la vez (bombo, caja, toms y metales) y
Caída multiplica todas las duraciones.

## Criterios

- **Volumen**: la prueba de `validar.mjs` toca bombo y caja A LA VEZ en los tiempos impares;
  en BasicBeat esa suma da una cresta de 18–22 dB sobre la sonoridad integrada, y el ruido de
  la caja y los platos sale de `Math.random`, así que el pico cambia ±0,7 dB de una pasada a
  otra. Se eligieron los ajustes con menos cresta (Chasquido bajo, Caída ≥ 0,9) y el volumen
  que deja el pico en −1,6…−3,6 dBFS en cuatro pasadas seguidas; la sonoridad queda en
  −20,2…−22,6 LUFS (el «808 de boom largo», con la cola larga, llega a −20,2).
- **Medido por ranura** (`trabajo/drums/medir.mjs drums … --pads`): f0 del bombo, centroide de
  la caja y de los charles, duración de cada golpe hasta −40 dB.

## Fuentes

- 808: bombo de puente en T a ~49,5 Hz con caída larga (https://arxiv.org/html/2502.07524v1),
  y Synth Secrets (https://csclub.uwaterloo.ca/~pbarfuss/bassdrumsynth.html).
- 909 bajada de tono y larga en el techno, y la 909 del house de Chicago con las colas que
  respiran: https://www.attackmagazine.com/technique/beat-dissected/motor-city-detroit-techno/ ·
  https://www.attackmagazine.com/technique/beat-dissected/21st-century-chicago-house/
- Electro con 808 (caída del bombo y Snappy): https://www.musicradar.com/how-to/how-to-program-a-classic-electro-drum-track
- 808 «boom» largo del hip hop: https://www.attackmagazine.com/technique/synth-secrets/808-style-booms/
- Boom bap / lo-fi (golpes blandos, oscuros): https://create.routenote.com/blog/?p=12433

## Preset a preset

**808 de serie** (Clásicas) — `kit: 1` y nada más: la 808 en su punto. Bombo a 50,0 Hz
medido, 0,48 s; caja con centroide 9,9 kHz (mucho ruido de bordonera); charles 9 kHz.
−22,4 LUFS.

**909 grave** (Techno) — `kit: 2, tune: −1, decay: 1.1, snap: 0.3`. Un semitono abajo: el
bombo acaba en 44,5 Hz (medido) y dura 0,34 s; el Chasquido bajo quita clic y ruido de caja,
que en la prueba es lo que dispara el pico. Para techno de bombo grave y gordo. −22,6 LUFS.

**909 de house** (House) — `kit: 2, decay: 1.3, snap: 0.3`. La 909 con todas las colas un 30 %
más largas: bombo de 47 Hz y 0,4 s, palmas con cola, charles abiertos y ride/crash que
respiran (crash largo 1,7 s). −21,9 LUFS.

**Electro 808** (Electro) — `kit: 1, tune: 1, decay: 0.9`. 808 un semitono arriba (bombo
53 Hz) y un 10 % más corta: más apretada para el electro, con el cencerro y las congas en su
sitio. −22,4 LUFS.

**808 de boom largo** (Hip hop) — `kit: 1, tune: −3, decay: 2.2, snap: 0.2`. El bombo de la 808
tres semitonos abajo (42,1 Hz medido) y con la caída al 220 %: retumba ~1 s a −40 dB y su
LUFS corto es el más alto del kit. Ojo: Caída alarga también los platos (platillo de 2 s).
−20,2 LUFS.

**Boceto lo-fi** (Lo-fi) — `tune: −3, decay: 1.2, snap: 0.2` sobre el kit BASIC (el de
fábrica). Tres semitonos abajo y casi sin chasquido: bombo blando, caja con el centroide en
4,8 kHz (frente a 10–11 kHz en los kits 808/909) y charles más flojos. −21,9 LUFS.

## Lo que no se hizo

- Un «909 de serie» (sólo `kit: 2`): su cresta en la prueba (21,6 dB) obligaba a dejarlo en
  −23,2 LUFS para no pasar de −1 dBFS de pico, fuera del rango. «909 de house» queda muy
  cerca de la 909 de fábrica.
- Un electro «seco y corto» (Caída 0,6, Chasquido 0,8): misma razón, cresta de 22,3 dB.
