# Bassic (`synth`) · notas de los presets de fábrica

Diseñador: bassic-harmosc. 12 presets. Todos pasan `validar.mjs` sin avisos (−20,5 … −19,1 LUFS tras rehacerlos el 10-oct-2026, picos ≤ −6 dBFS).

## Lo que hay que saber del motor antes de leer los presets

- El filtro es un `BiquadFilterNode` paso bajo: **12 dB/oct** y la Resonancia es la `Q` de Web Audio, que en paso bajo va **en dB** de pico (2 = suave, 15 = chillón). No hay 24 dB como un Moog ni 18 dB como un 303.
- La envolvente de filtro sale de `Corte + Env × vel/127` y vuelve **exponencialmente** al Corte en `Ataque + Decay`. Comparte tiempos con la de volumen: no hay decay de filtro independiente.
- La envolvente de volumen es exponencial de −80 dB al pico: un Ataque largo tarda en hacerse oír (a 0,8 s se oye desde los ~0,3 s).
- **El Sustain no se sostenía — ARREGLADO el 10-oct-2026.** `congelarEn` usaba `cancelAndHoldAtTime(t)` y, cuando no hay ningún evento programado después de `t` (la caída ya acabó), Chromium no retiene nada: la rampa de Release arrancaba desde el final del Decay y la nota se iba apagando durante toda su duración (medido: con Sustain 1 y Decay 0,01 s, una nota de 2 s caía 80 dB a lo largo de los 2 s; reproducido a mano en un `OfflineAudioContext`, `t2.js`). Ahora la voz guarda dónde acaba su envolvente y `congelarEn` ancla allí el valor (`probar_sostenido`). Mientras duró, los presets sostenidos (sub, Reese, cuerdas, pad) llevaban **Sustain 1 y Decay 4 s** para no depender del fallo; rehechos el mismo día: sin ese Decay —con Sustain 1 y sin envolvente de filtro no cambia nada— y **Metales de golpe** de −9 a −13 dB (con el Sustain 0,85 sostenido, el acorde de 4 s de la prueba subió a −16,1 LUFS; ahora −20,1). Los demás siguen dentro (−20,5 … −19,1 LUFS). Sierras gemelas y Cuadrada hueca conservan su Decay largo: es el de la envolvente de filtro.

## Fuentes

- Sound On Sound, Synth Secrets — «Synthesizing Brass Instruments»: https://www.soundonsound.com/techniques/synthesizing-brass-instruments
- Sound On Sound, Synth Secrets — «Synthesizing Strings: String Machines»: https://soundonsound.com/techniques/synthesizing-strings-string-machines
- MusicRadar — «How to recreate the classic Thriller synth bass patch on a virtual Minimoog»: https://www.musicradar.com/how-to/recreate-thriller-synth-minimoog
- Roland Articles — «Sound Design: Creating JUNO Basses»: https://articles.roland.com/sound-design-creating-juno-basses/
- Attack Magazine — «Make a house bass with the Juno-60»: https://attackmagazine.com/technique/synth-secrets/make-a-house-bass-with-the-juno-60
- Syntorial — «Roland TB-303 bassline»: https://www.syntorial.com/tutorials/roland-tb-303-bassline/
- MusicRadar — «How to create a bouncing synthpop bass sound» (SH-101): https://musicradar.com/how-to/how-to-create-a-bouncing-synthpop-bass-sound
- MusicRadar — «How to make an acid bassline … (without using a 303)»: https://www.musicradar.com/how-to/make-acid-bassline-fatboy-slim-303

## Por preset (medido con AYU; f0 en C2 = 65,4 Hz para los bajos y C4 = 261,6 Hz para el resto)

- **Bajo a lo Minimoog** — Sierra + cuadrada a la misma octava, desafinadas 6 ct (el Mini V de MusicRadar: sierra y cuadrada a 16', cuadrada más baja), corte bajo (340 Hz) con algo de énfasis y contorno moderado; un pelo de glide. f0 65,4 Hz estable; centroide 105–140 Hz; envolvente plana −19/−20 dB hasta el release.
- **Bajo Juno house** — Sierra + pulso con detune 0 (un DCO tiene las dos formas en fase), sub al 25 %, filtro que muerde (env 2600, decay 0,4 s, sustain 0,35), receta de Attack y Roland. El sub se dejó en 0,25: a 0,45 el detector de f0 leía 32,7 Hz (la octava del sub) en vez de la nota. f0 65,4 Hz.
- **Sub limpio** — Seno + triángulo en fase bajo un corte de 400 Hz: bandas sub/grave −20/−19 dB y medgrave −49, el resto por debajo de −75. Sustain 1 (hasta el arreglo del 10-oct-2026 llevaba Decay 4 s para esquivar el fallo del sostenido).
- **Bajo electro-funk** — Cuadrada + sierra con env 3500 y decay 0,3: el latigazo del SH-101/bajos de electro. Env: −15 → −24 dB en 0,3 s. f0 65,2 Hz.
- **Ácido 303** — Una sierra, Q 15 dB, corte 300 Hz, env 4200, decay 0,3. Medido el acento: a velocidad 127 frente a 70 sube 3,2 LU y la presencia (2,5–6 kHz) +16 dB. Lo que no puede: pendiente de 18 dB, slide sólo en notas ligadas (aquí el glide sería para todas) y acento independiente del volumen.
- **Bajo Reese** — Dos sierras a ±15 ct (det 30): batido de ~1,1 Hz en C2, visible en la envolvente (−19…−24 dB ondulando). Filtro quieto a 480 Hz, sub 0,2. Sustain 1.
- **Sierras gemelas** — Dos sierras ±6 ct, corte 2400 y env 1500 a lo largo de 1,5 s: brillo inicial que se templa. Centroide 720–890 Hz. Mono con glide 0,05 s.
- **Cuadrada hueca** — Dos cuadradas ±3,5 ct (suena a pulso modulado, la base del «clarinete» sintético). Se probó con el osc 2 una octava abajo y el f0 caía a 130 Hz: se dejó en la misma octava. f0 261,6 Hz.
- **Metales de golpe** — SOS: los metales piden ataque algo lento y un «parp» de filtro; aquí el filtro sólo puede empezar abierto y cerrarse, así que es un stab (ataque 50 ms, env 3500 en 0,65 s). Env: −32 dB en los primeros 50 ms y −19 después.
- **Máquina de cuerdas** — SOS «String Machines»: sierras, detune mínimo, filtro a medio cerrar sin envolvente, entrada y salida lentas. Ataque 0,6, release 1,2. Sin chorus (Bassic no tiene): queda dicho en la descripción.
- **Pad cálido** — Sierra + triángulo ±10 ct, corte 900 Hz, ataque 0,8 s y release 2,5 s. Se probó el triángulo una octava abajo y el f0 bajaba a la octava inferior: se dejó en la misma.
- **Pluck resonante** — Sierra + cuadrada una octava arriba, Q 5, env 5000, Sustain 0 y Decay 0,8 s (con la rampa exponencial a −80 dB, 0,18 s era un clic: medido −29 → −88 dB en 0,15 s). Ahora cae ~12 dB cada 100 ms. Centroide 940–1200 Hz.
