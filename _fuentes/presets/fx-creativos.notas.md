# Notas · efectos creativos y de voz (fx-creativos)

Diez dispositivos: Filtr, Resonix, Fluxova, MyCrush, WS01/W, Gristleler, Marps, BeatFlux, aTuna y Gospelia.
Todos los archivos pasan `node herr/validar.mjs` sin avisos. Las medidas salen de `AYU.fx` (y de tres
guiones propios en `herr/trabajo/fx-creativos/`: `evol.mjs` = centroide y nivel en el tiempo,
`picos.mjs` = picos espectrales con nombre de nota, `atuna.mjs` = una voz DESAFINADA a propósito
—+35, −40, +20 con ligadura, −30, +45 y −15 cents, con vibrato— para medir la corrección de verdad).
dL = salida − entrada en LU; el material de prueba entra a −6 dBFS de pico.

## Fuentes

- Autowah: Soundshed, «Auto wah» (ataque ~5 ms, caída ~80 ms, barrido 250 Hz–3 kHz, Q 3–5) — https://guitar.soundshed.com/docs/effects/auto-wah · MXR M82 Bass Envelope Filter (Premier Guitar) — https://www.premierguitar.com/articles/MXR_M82_Bass_Envelope_Filter_Pedal_Review
- French house: Music Production Wiki, «How to recreate the French house sound» (paso bajo resonante sobre el loop, barrido de 8–16 compases, dibujado a mano) — https://musicproductionwiki.com/articles/how-to-recreate-the-french-house-sound
- Banda telefónica 300–3400 Hz: https://en.wikipedia.org/wiki/Voice_frequency
- Resonadores: Len Sasso, «Resonant Frequencies», Sound On Sound 2011 (Resonators de Ableton: voz → acorde +4/+7/+12/−12, batería → acordes, Const, Colour) — https://www.soundonsound.com/techniques/resonant-frequencies · Manual de Mutable Instruments Rings (modal, cuerdas simpáticas tipo sitar, damping de <100 ms a ~10 s) — https://cdn.softube.com/user-manuals/mutable-instruments-rings
- Desplazador de Bode: Sound On Sound, «Shift Yourself» (Frequency Shifter de Live: fase con ~1 Hz, rotatorio con modo Wide 0–6,5 Hz, voces de ciencia ficción desplazando hacia abajo, modo anillo) — https://www.soundonsound.com/techniques/shift-yourself · Synthtopia sobre el 1630 y el barberpole — https://www.synthtopia.com/content/2010/10/01/virtual-bode-frequency-shifter/ · ModularGrid 1630 — https://modulargrid.net/e/behringer-1630-bode-frequency-shifter
- S950 / SP-1200 / 8 bits: Sound On Sound (S950: 12 bits, de 48 a 7 kHz, «digital crud» del hardcore, hip hop y jungle) — https://www.soundonsound.com/node/4921460 · Wikipedia SP-1200 (26,04 kHz, 12 bits, sin filtro de reconstrucción) — https://en.wikipedia.org/wiki/E-mu_SP-1200 · Rossum, educación SP-1200 — https://www.rossum-electro.com/pages/education-sp-1200 · Voxbooster, ajustes de bitcrusher 8 bits (NES 4–5 bits/11 kHz, chiptune 4–6 bits/8–11 kHz) — https://voxbooster.com/blog/8-bit-voice-changer
- Korg 01/W: tablas de wave shaping (Sine, DoubleSine, 2 Cycle, Comb, Super Sqr, Wurly…) — https://indra.com/~cliffcan/01wave.htm · https://en.wikipedia.org/wiki/Korg_01/W
- Gristleizer: Gearnews, «Gristleizer modules» (VCA de JFET para trémolo, filtro de banda para wah, bias, oscilador que llega a audio) — https://gearnews.com/gristleizer-4-modules-emerge-sound-throbbing-gristle · Wikipedia, Chris Carter — https://en.wikipedia.org/wiki/Chris_Carter_(British_musician) · Reverb, «The Gear of Throbbing Gristle» — https://reverb.com/news/the-gear-of-throbbing-gristle
- Warps: manual (siete algoritmos, FOLD, anillo de diodos, XOR, comparador «con sabor a pedal de octava», vocoder de 20 bandas con portadora en sierra) — https://pichenette.readthedocs.io/en/latest/modules/warps/manual/
- Beat repeat: Sound On Sound, «Ableton Beat Repeat» (Interval, Offset, Grid, Gate, Chance, Pitch Decay) — https://www.soundonsound.com/techniques/ableton-beat-repeat-plugin · MusicRadar (cuatro copias con Offset 0/4/8/12 y Chance 50 %) — https://www.musicradar.com/how-to/ableton-beat-repeat-loops-interest
- Auto-Tune: Antares, guía de Retune Speed y Humanize (natural 30–50 ms, pulido 10–30, robot 0–5; Humanize 0 para el robot) — https://help.antarestech.com/hc/en-us/articles/42858099043092 · Rysup Audio (natural 40–70 ms, pop 20–40, trap 0–5) — https://rysupaudio.com/blogs/news/how-to-use-autotune · Sound On Sound, reseña de Auto-Tune («Instant» = efecto Cher) — https://www.soundonsound.com/reviews/antares-auto-tune
- Armonizadores: Bonedo, «Harmonizer richtig einsetzen» (octava la más usada, terceras de la escala, quinta como armonía neutra, formantes para otra garganta, Eventide H910) — https://www.bonedo.de/artikel/workshop-harmonizer-richtig-einsetzen · Splice, el doblaje de micro-afinación (±7 cents, 15/20 ms, abierto a los lados) — https://splice.com/blog/the-classic-vocal-mix-trick-every-producer-should-know
- Skills: `saturacion-y-distorsion` (Redux: rate/bits, «Bits extremos = cuadradas dentadas»; DC/bias asimétrico = pares; compensar siempre a la salida) y `tecnicas-de-produccion` (barrido de filtro como narrativa, 8–16 compases; Haas y mono).

## Lo que encontré en los dispositivos (para quien integre)

1. **Filtr, MOOG y 303: el EMPUJE multiplica la realimentación.** El `tanh(u·drive)` está dentro del lazo, así que con señal floja la ganancia del lazo es resonancia × (1 + empuje·11). Con el empuje de fábrica (25 %), el MOOG auto-oscila en cuanto Q pasa de ~5,4: medido, con Q 10 y empuje 10 % sigue sonando un seno de 300 Hz a −23 dB después de que calle la entrada. El 303 aguanta Q 14 con empuje 0 y oscila con Q 6 a empuje 20 %. Los presets están por debajo de ese umbral (comprobado: cola a −200 dB).
2. **Filtr no tiene nivel de salida**, y la escalera de diodos pierde ~8 dB aun abierta (Q mínima, 2 kHz). Por eso «Ácido 303» queda −14 LU sobre el bajo y va en Creativos con el aviso en `d`. En el SEM el empuje es ganancia de ENTRADA (no toca el lazo) y sirve de compensación; así están ajustados los autowah.
3. **Resonix en CUERDA amplifica la continua**: un peine con realimentación positiva deja pasar 0 Hz con ganancia 1/(1−g). Con 4 s de decaimiento son ~38 dB: la guitarra de prueba (Karplus-Strong, con algo de continua) llegó a +4,9 dBFS de pico y centroide de 34 Hz; en TUBO (signo negativo) desaparece. Los presets largos van en TUBO o con decaimiento ≤ 2 s; convendría un bloqueador de continua a la entrada del lazo.
4. **Resonix depende mucho de lo que entra**: el mismo Do menor da +11,5 LU sobre «mezcla» (acordes que coinciden con la afinación) y −4,6 sobre batería. Los niveles están en el medio: ~+4 LU con mezcla y −5 a −7 con batería.
5. **aTuna no tiene nivel de salida**: «Octava arriba» baja ~5 LU (lo dice la guía: lejos de la voz el nivel baja).
6. **Marps** satura dentro (amplificador de Warps): con los niveles de fábrica la salida toca 0,0 dBFS antes de `out`. Los presets bajan `out` y el pico final queda ≤ −7 dBFS; el recorte de diodo es parte del sonido. En FOLD con una portadora lenta, la portadora SE SUMA y sale subsónica (centroide 64 Hz): el «Plegador» va con la portadora a 0.

## Filtr (`filter.json`, 10)

- **Autowah funk** (Guitarras) — SEM paso banda, Q 17 (≈Q 3 real), base 350 Hz, +9000 ct, 3/150 ms. Centroide por rasgueo 1,4–1,7 kHz en el ataque → 0,55 kHz al caer (seco: constante ~1 kHz). dL +0,6.
- **Wah a medio pedal** (Guitarras) — SEM paso banda fijo a 900 Hz; medio +4,7 dB, brillo −14,7. dL +0,5.
- **Sobre de bajo** (Bajos) — SEM paso bajo 180 Hz, Q 16, +7000 ct; presencia −18 dB, grave intacto. dL −0,6.
- **Batería con wah** (Baterías) — SEM paso banda 400 Hz, 2/100 ms; medgrave +6,5, medio +7,4. dL +0,1.
- **Calor Moog** (Sintes) — MOOG a 7 kHz, Q 1, empuje 4: brillo −9,5, aire −26, resto ±1. dL +0,9.
- **Filtro que bombea** (Ritmo) — LIMPIO paso bajo 7 kHz con −9000 ct: tras cada bombo el centroide cae de ~770 a ~150 Hz y vuelve antes del siguiente. dL 0.
- **Teléfono** (Lo-fi) — MS-20 paso banda 1 kHz (dos secciones, 12 dB/oct a cada lado) con empuje 16: sub −43, grave −11, medio +8,7, brillo −22 sobre voz. dL −0,1 (voz).
- **Filtro french house** (Creativos) — MOOG 450 Hz, Q 7, empuje 10 (resonancia × empuje = 0,73, sin auto-oscilar); punto de partida para automatizar. dL −3 (mezcla).
- **Ácido 303** (Creativos) — escalera de diodos Q 13, empuje 0 (el máximo sin silbar solo: Q 14), +6500 ct. −14 LU: dicho en `d`.
- **Paso alto de subida** (Creativos) — MS-20 paso alto 500 Hz, Q 12: sub −23, grave −9. dL −5.

## Resonix (`resonix.json`, 7)

Todos en LIBRE y sobre Do: se transporta con NOTA (ESCALA mueve los mandos al encenderse y no sé si eso corre al cargar un preset).
- **Cuerdas simpáticas** (Guitarras) — quintas y octavas desde C3 (C3 G3 C4 G4 C5 G5), 2 s, mezcla 0,3. dL −0,9 (decaimiento corto a propósito, ver hallazgo 3).
- **Bombo afinado** (Baterías) — banda I en C2 y su octava, 0,5 s, amortiguación 85: pico a 65,9 Hz (C2+13) en la salida. dL −1,3.
- **Batería en Do menor** (Creativos) — C3 G3 C4 D#4 G4 A#4. Picos medidos con la batería entrando: C3, G3, C4 (y el resto del acorde por debajo). dL ~+4 mezcla / −6,8 batería.
- **Marimba de tubos** (Creativos) — TUBO (sólo impares), cuatro bandas en octavas y duodécima, 0,6 s. dL +3,5 mezcla / −1,6 batería.
- **Placa metálica** (Creativos) — 0, 6, 11, 17, 23, 30 st (tritonos y séptimas mayores) sin amortiguar: presencia +5,8, brillo +2,3.
- **Voz en acorde mayor** (Creativos) — la receta de SOS (+4, +7, +12, −12) en TUBO para no inflar la continua de la voz. dL +1 voz / +3 mezcla.
- **Drone de quintas** (Creativos) — TUBO desde C2, 20 s, ancho 5 % (más ancho baja la correlación por debajo de 0). dL +1 mezcla / +3,3 sinte.

## Fluxova (`fluxova.json`, 7)

- **Fase de barbero** (Modulación) — 0,4 Hz arriba al 50 %: el nivel por bandas casi no cambia (≤1 dB) y el centroide oscila en el tiempo. dL −0,4.
- **Rotatorio de Bode** (Modulación) — 3 Hz en ESPEJO al 50 % (receta del rotatorio de SOS): correlación 0,24 sobre mezcla, el nivel mono late ±3 dB a 3 Hz. dL −0,6.
- **Voz de ciencia ficción** (Voces) — −90 Hz: grave +16 dB, medgrave −4; dL −0,3.
- **Espiral que sube** / **que baja** (Ecos) — +30 Hz con 70 % a 120 ms; −25 Hz con 65 % a 250 ms (con 75 % el sub subía 23 dB al plegarse por cero). dL +0,3 / −2,2.
- **Campana inarmónica** (Creativos) — +150 Hz: sub −72 dB (todo sube), medgrave +4,9. dL +1,4.
- **Anillo a 200 Hz** (Creativos) — SENTIDO al centro: las dos bandas, que es un anillo. dL −2.

## MyCrush (`mycrush.json`, 8)

- **Doce bits a 26 kHz** (Baterías) — 26,04 kHz, LIBRE y corte a 20 kHz = sin filtro de reconstrucción, como la SP-1200: aire −2 (contra −23 con el filtro de fábrica), medio +7,4 de lo plegado. dL 0.
- **S950 oscuro** (Baterías) — 15 kHz atado (6 kHz de banda): brillo −13, aire −64. dL −0,1.
- **Breaks de jungla** (Baterías) — 10 bits truncados, 22 kHz, resonancia 0,6. dL 0.
- **Polvo de sampler** (Bus) — S950 a 32 kHz al 50 %: brillo −6, resto ±1. dL −0,2.
- **Ocho bits** / **Chiptune** / **Walkie-talkie** (Lo-fi) — 8 b/22 kHz sin filtro; 4 b/8 kHz sin filtro con +6 dB de empuje (a 4 bits lo que no llega a medio escalón es cero); 8 b truncados a 8 kHz atado (3,2 kHz). Sobre piano (poco agudo propio): brillo +37, +46 y −43 dB respectivamente. Sobre mezcla los dos primeros apenas se ven en bandas (lo tapa la densidad), el ruido sí está.
- **Dos bits en paralelo** (Distorsión) — 2 bits con +12 dB de empuje al 35 %. dL −0,1.

## WS01/W (`ws01.json`, 6)

Con poco empuje casi todas las tablas son una recta con ganancia: medido sobre piano, DOBLE SENO al 40 % sube TODAS las bandas 14 dB por igual (ganancia, no timbre); sólo a fondo el brillo sube 19 dB más que el grave. Por eso los presets van con empuje alto y el nivel bajado.
- **Curva cálida** (Sintes) — CURVA SUAVE al 100 %, −14,5 dB. dL −1,1.
- **Wurly de tabla** (Teclas) — WURLY al 35 %: brillo +23 frente a +1 del cuerpo sobre piano. dL +1,1.
- **Fuzz asimétrico** (Guitarras) — SÚPER CUADRADA, sesgo 70 % (la guía mide el 2.º armónico a 3 dB del 3.º a 72 %). dL −0,3.
- **Bajo con dientes** (Bajos) — la misma, 75 %, sesgo 65 %, al 60 %. dL −0,1.
- **Peine VZ** (Distorsión) — CICLO 10 al 25 %: centroide 592 → 3567 Hz sobre sinte.
- **Doble pliegue** (Creativos) — DOBLE SENO a fondo, −18,5 dB. dL −2,2 mezcla.

## Gristleler (`ristle.json`, 7)

- **Trémolo industrial** (Guitarras) — cuadrada 6 Hz, prof. 0,9, drive 0,3 y bias 0,4. dL 0.
- **Bajo a corcheas** (Bajos) — filtro y VCA a 1/8 en cuadrada, 400 Hz, drive y bias 0,5: medio +5,2. dL 0.
- **Voz de fábrica** (Voces) — filtro de dos picos a 1,2 kHz temblando a 7 Hz: medio +6,4, presencia +6,6. dL 0.
- **Wah respirando** (Modulación) — triángulo 0,5 Hz al filtro desde 700 Hz. dL 0.
- **Sierra a semicorcheas** (Ritmo) — VCA en sierra a 1/16 al tempo (lo que el de 1975 no hacía; dicho en `d`). dL +0,1.
- **Sesgo roto** (Distorsión) — sólo drive 0,8 y bias a tope, −13 dB: sobre piano brillo +8 frente a +0,2 del grave.
- **Anillo al borde** (Creativos) — LFO a 110 Hz: con piano aparecen 306, 240 y 86 Hz = notas ±110 Hz (bandas laterales medidas).

## Marps (`marps.json`, 6)

- **Vocoder de sierra** (Voces) — VOCODER con portadora en DIENTE fija a 110 Hz. dL −0,5.
- **Anillo que sigue** (Voces) — anillo analógico, portadora siguiendo al tono +700 ct: medio +11, presencia +12. dL −0,2.
- **Octavador** (Bajos) — COMPARADOR, timbre 0,3: en la primera nota (E1, 41 Hz) la octava E2 pasa de −10 dB a ser el pico más fuerte. dL 0.
- **Plegador** (Distorsión) — FOLD, entrada 0,85, portadora 0, timbre 0,7: sobre piano el brillo sube 21 dB más que el grave (con la entrada a 0,6 no plegaba nada). dL −1,5 mezcla / +1,8 piano.
- **Anillo de diodos** (Creativos) — seno fijo de 220 Hz. dL +0,4.
- **XOR de 16 bits** (Creativos) — cuadrada de 110 Hz. dL −0,3.
Los algoritmos van en los valores exactos i/6 para que el desplegable enseñe la etapa que suena.

## BeatFlux (`bflux.json`, 8)

Comprobado con la envolvente cada 1/16 sobre batería que el render sin cabeza repite (el transporte corre).
- **Doble golpe ocasional** (Baterías) — 1/16 × 2, 15 %. dL +0,3.
- **Redoble a semicorcheas** (Ritmo) — 1/16 × 4, 25 %: el primer pulso se convierte en cuatro golpes iguales (−15/−18 dB alternos).
- **Ráfaga de fusas** (Ritmo) — 1/32 × 8, puerta 70 %, 30 %: tres de ocho pulsos zumban a nivel constante.
- **Puerta a corcheas** (Ritmo) — 1/8 × 2, puerta 50 %, 100 %: cada negra = corchea viva + corchea repetida con silencio en su segunda mitad (−200 dB medidos).
- **Contratiempo** (Ritmo) — 1/4 × 4 desplazado 2/16, 60 %, semilla 2 (con la 1 no saltaba en los dos compases de prueba).
- **Tartamudeo que cae** (Creativos) — 1/16 × 8, −2 st por vuelta: centroide 234 → 102 Hz.
- **Fusas que suben** (Creativos) — 1/32 × 8, +1 st, puerta 60 %.
- **Tresillos al revés** (Creativos) — 1/8T × 3 al revés: la envolvente crece dentro de cada ranura en vez de caer.

## aTuna (`atuna.json`, 6) — sólo modo ESCALA

Medido con la voz desafinada (mediana por sílaba, cents frente a la nota más cercana ± dispersión). Seco: +36, −38, −30, +45, −15. En La menor:
- **Afinación invisible** (Voces) — 70 ms, humanizar 50: +7, −5, −5, +9, −2; dispersión igual que la del seco (vibrato intacto).
- **Sólo afinar** (Voces) — escala propia Cromática, 100 ms, humanizar 60: +13, −11, −9, +16, −3. No depende de la tonalidad.
- **Pop pulido** (Voces) — 25 ms, humanizar 30: +2, 0, 0, +1, +1.
- **Trap ceñido** (Voces) — 5 ms, humanizar 10: ±2 cents de dispersión (vibrato aplastado).
- **Efecto robot** (Voces) — 0 ms: ±1 cent, nota clavada.
- **Octava arriba** (Creativos) — 10 ms, +12: A4, B4, D5… afinadas; −5 LU (no hay nivel de salida).
Los cuatro primeros y el robot siguen la escala del proyecto (con la de fábrica, Cromática, corrigen al semitono). Todos dL 0 sobre la voz de prueba.

## Gospelia (`gospelia.json`, 7) — sólo modo ESCALA

Intervalos comprobados con picos sobre la sílaba C4 (escala del proyecto Cromática = intervalos fijos): tercera arriba → E4 331 Hz; quinta → G4 392; tercera abajo → G#3 208; octava abajo → C3 130; cuarta abajo → G3 195. Las voces van por debajo de la principal (−4 a −10 dB), que es como se mezclan los coros y lo que deja el nivel a ±1 LU.
- **Tercera arriba**, **Tercera abajo oscura** (formantes −2), **Quinta y octava**, **Octavas**, **Doblaje ancho** (unísonos a ±9 cents abiertos a 80, humanizar 70 = 9–15 ms de retraso; correlación 0,87), **Coro de cuatro** (3.ª arriba, 5.ª, 3.ª abajo y octava, humanizar 70), **Coro de monjes** (octava y cuarta abajo, formantes −4, mezcla 100 %: sólo las voces). Todas Voces, dL entre −0,1 y +0,9.
