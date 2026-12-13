# HarmOSC (`harmosc`) · notas de los presets de fábrica

Diseñador: bassic-harmosc. 18 presets. Todos pasan `validar.mjs` sin avisos (−21,4 … −19,6 LUFS, picos ≤ −5,6 dBFS).

## Lo que hay que saber del motor

- En PUERTA el vactrol se queda en la velocidad mientras la tecla está pulsada (no hay caída con la nota sostenida); en PULSO recibe un golpe de `Golpe × 4` y cae solo.
- El Golpe máximo es 50 ms: **no hay ataques lentos de pad**. Para los pads se usa un truco de la matriz: dos ranuras Velocidad → Golpe a +1 (se suman y multiplican el tiempo por 4^(2·0,66) ≈ 6 a velocidad 100), lo que da una subida de ~0,4–0,5 s medida en la envolvente. Consecuencia: tocado más flojo entra algo más deprisa.
- La percusión de órgano sale de la **Memoria**: es un integrador que se carga con constante de 0,35 s desde cero en cada nota nueva. Memoria → armónico con cantidad negativa (dos ranuras a −0,85) deja el armónico arriba al pulsar y lo apaga en ~0,25 s. Medido en «Registro de jazz» (banda 0,8–2,5 kHz, donde sólo cae el armónico de la percusión): −32 dB a 0,02–0,12 s, −40 a 0,12–0,22 s y −51 a 0,3–0,4 s.
- Con parciales enteros no hay inarmonicidad: las campanas son de cristal/celesta, no de bronce, y lo dicen.
- El balance de ocho armónicos para registros de Hammond: con Octava 0, 8' = 1, 4' = 2, 2 2/3' = 3, 2' = 4, 1 3/5' = 5, 1 1/3' = 6, 1' = 8 (el 7 no existe en un Hammond); con Octava −1, 16' = 1, 8' = 2, 5 1/3' = 3, 4' = 4, 2 2/3' = 6, 2' = 8, y los tres más agudos no caben.

## Fuentes

- Sound On Sound, Synth Secrets — «Synthesizing Tonewheel Organs, part 1» (tabla de registros y armónicos): https://www.soundonsound.com/techniques/synthesizing-tonewheel-organs-part-1
- Sound On Sound — «Synthesizing The Rest Of The Hammond Organ, part 1» (Leslie): https://www.soundonsound.com/techniques/synthesizing-rest-hammond-organ-part-1
- Jazzitalia — registros clásicos de Hammond (888000000, 888888888, 808808008, 006876400…): https://win.jazzitalia.net/lezioni/organo/o_presets_eng.asp
- Wikipedia — «Hammond organ» (percusión de 2.º/3.er armónico, disparo único, vibrato/chorus): https://en.wikipedia.org/wiki/Hammond_organ
- Wikipedia — «Leslie speaker» (coral ~50 rpm = 0,83 Hz, trémolo ~400 rpm = 6,7 Hz): https://en.wikipedia.org/wiki/Leslie_speaker
- Perfect Circuit — «What is a lowpass gate?» (vactrol, modos del 292, golpear el LPG, el «thwak» de bongó): https://www.perfectcircuit.com/signal/what-is-a-lowpass-gate
- Learning Modular — «Buchla bongos»: https://learningmodular.com/glossary/buchla-bongos
- Make Noise — manual del Optomix (strike, damp): https://www.makenoisemusic.com/wp-content/uploads/2024/03/optomixrev2manual.pdf
- Perfect Circuit — Verbos Electronics Harmonic Oscillator (barrido del centro, ancho, inclinación, ocho deslizadores; la demo secuencia el centro del barrido): https://www.perfectcircuit.com/verbos-electronics-harmonic-oscillator.html
- J. Parker y S. D'Angelo, «A Digital Model of the Buchla Lowpass-Gate», DAFx-13 (el modelo del 292 de DAWning, según su banner).

## Por preset (medido con AYU)

- **Bongós de Buchla** — Cuatro parciales graves en triángulo (Morph 35) por el 292 en FILTRO (el único modo con resonancia), PULSO, Golpe 1,5 ms, Caída 0,3 s; Vactrol → Tono +0,03 para que el golpe empiece ~½ semitono alto y caiga. Env: aguanta 0,1 s y luego cae ~20 dB cada 50 ms; presencia −55 dB en los primeros 0,1 s y −96 después: el «thwak» y luego madera. A velocidad 40 el centroide baja de 311 a 278 Hz.
- **Marimba de vactrol** — Fundamental + 4.º armónico (la lámina de marimba se afina 1:4), VACTROL en AMBOS, PULSO, Caída 0,6. Env: −14 → −48 dB en 0,4 s. A velocidad 40 suena mucho más flojo: el LPG cierra volumen y brillo a la vez.
- **Pluck costa oeste** — Los ocho de fábrica en triángulo por el 292 en AMBOS golpeado, Caída 0,45, Memoria 30. Env: sostiene el golpe 0,2 s y cae a −100 dB en 1 s, como describe el banner del 292. Centroide 412 Hz a vel 100, 369 Hz a vel 40.
- **Pluck espectral** — Ocho parciales descendentes, Foco 70, Barrido 1, Vactrol → Barrido +0,8 y LPG en VCA para que lo que oscurece sea el barrido, no un filtro. Centroide 1199 Hz (0–0,1 s) → 638 (0,2–0,3) → 401 (0,5–0,6).
- **Bajo redondo** — 100/35/12/4 %, PUERTA, VACTROL AMBOS con Brillo 1500, mono y glide 30 ms; Velocidad → Arm. 3 +0,2. f0 65,4 Hz exacto; medio y por encima < −98 dB.
- **Bajo golpeado 292** — La receta de la guía para un diente de verdad (fundamental sola + Morph 50) por el 292 golpeado, Caída 0,9, Memoria 50. f0 65,4 Hz; env plana 0,5 s y luego cae.
- **Registro de jazz** — 888000000 con Octava −1 (16' = h1, 8' = h2, 5 1/3' = h3), percusión de 2 2/3' (h6 = 70 % apagado por la Memoria, ver arriba), vibrato LFO 1 a 6,9 Hz y ±7 ct. Golpe 0,6 ms (clic de tecla), Caída 80 ms, VCA. f0 130,8 Hz para C4 (suena el 16').
- **Órgano a tope** — 888888888 con Octava −1: h1, h2, h3, h4, h6 y h8 al 100 % (faltan 1 3/5', 1 1/3' y 1', que serían h10, h12 y h16). Leslie lento: LFO 2 a 0,83 Hz → Volumen 0,15 y → Tono ±5 ct. Medgrave −24 dB, presencia < −120.
- **Gospel agudo** — 808808008 con Octava 0 (pierde el 16' y conserva el 1', que es lo que lo hace brillante): h1, h3, h8. Leslie rápido: LFO 2 a 6,7 Hz → Volumen 0,18 (trémolo de ±1,5 dB, visible en la envolvente −28/−30) y → Tono. Centroide 1047–1151 Hz.
- **Flauta dulce** — 100/18/8/3 %, Golpe 25 ms (entrada soplada), vibrato 5 Hz ±8 ct, LFO 3 aleatorio a 18 Hz → Arm. 2 +0,08 como temblor de aire (no hay ruido en HarmOSC). f0 524 Hz para C5.
- **Clarinete de impares** — Espectro del registro chalumeau: 1, 3 (70 %), 5 (45 %), 7 (28 %) y pares residuales, Pares/Impares +90. Tocado flojo: centroide 428 → 208 Hz, porque el LPG en AMBOS cierra el brillo con la velocidad. f0 196 Hz para G3.
- **Campana dulce** — 1, 3, 5, 7 y 8 escalonados, PULSO, Caída 3,5 s, Memoria 40, Brillo 10 kHz. Env: −18 → −72 dB en 4,5 s.
- **Caja de música** — Fundamental con 4.º (dos octavas) y 8.º (tres octavas), PULSO, Caída 1,6 s. Env: −16 → −50 dB en 1 s.
- **Coro lejano** — Foco 40 sobre el 3.er armónico (para C4, ~785 Hz: el primer formante de una «a»), LFO 3 a 0,15 Hz → Barrido ±0,12, vibrato 5,5 Hz ±5 ct, el truco Velocidad → Golpe ×2. Env: −80 → −30 dB en 0,45 s, release 1,5 s.
- **Barrido lento** — Ocho parciales al 80 %, Foco 75, Barrido 4,5 y LFO 3 triángulo a 0,07 Hz (14 s) → Barrido ±0,5. Medido sobre una nota de 11 s: centroide 910 → 362 → 1009 → 1769 Hz en las ventanas 0,5–1,5 / 3–4 / 6–7 / 9–10 s.
- **Pares e impares** — Los ocho de fábrica con Morph 35, LFO 2 seno a 0,09 Hz → Pares/Impares ±1 y LFO 3 a 0,05 Hz → Morph ±0,25. El centroide apenas cambia (384–420 Hz): lo que se mueve es la presencia, −53 ↔ −69 dB, que es el paso de metal a madera.
- **Drone de Verbos** — Ocho parciales descendentes, Foco 60, tres LFOs de 0,03–0,11 Hz al Barrido, al Morph y a Pares/Impares, Memoria 100, Caída 4 s. Centroide 561 → 315 Hz y presencia −59 → −135 → −62 dB a lo largo de 10 s.
- **Escáner aleatorio** — El gesto de la demo del Verbos (el centro del barrido cambia a cada paso): LFO 1 aleatorio sincronizado a 1/16 → Barrido ±0,5, Foco 90, ocho parciales al 90 %, golpeado por el 292. El f0 detectado salta entre la fundamental y el parcial enfocado (261,6 / 321 Hz): es lo que se busca.

## Lo que no salió

- Un **órgano de los 50** (006876400) se probó y midió bien (−17 LUFS sin ajustar), pero se quitó para dejar sitio a los experimentales; cabe con h1 50, h2 100, h3 71, h4 50, h5 25.
- **Pads de ataque largo de verdad**: el Golpe acaba en 50 ms; el truco de la velocidad llega a ~0,5 s y no más.
