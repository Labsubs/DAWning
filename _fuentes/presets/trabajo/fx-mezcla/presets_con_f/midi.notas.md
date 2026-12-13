# Presets de fábrica de los dispositivos MIDI · notas de «midi»

Archivos: `beatcells.json` (15), `minisq.json` (13), `arpeg.json` (8), `chord.json` (16),
`turing.json` (8), `auralbeats.json` (8), `auralseq.json` (8), `pitch.json` (3).
Los generan los guiones de `herr/trabajo/midi/gen_*.mjs`, así que se pueden rehacer; todos
pasan `validar.mjs` sin avisos.

## Fuentes

Patrones de batería
- Classic house (MusicRadar): https://www.musicradar.com/news/beat-building-how-to-make-classic-house — bombo y charles cerrado a negras, abierto en 3-7-11-15, palmas en 2 y 4, «feel hats» flojos en 8 y 10.
- Disco (MusicRadar): https://www.musicradar.com/how-to/how-to-program-a-typical-disco-drum-beat — negras, caja en 2 y 4, cerrados a dos manos con la derecha más fuerte, abierto en el «y».
- Disco (Wikipedia): https://en.wikipedia.org/wiki/Disco — cuatro por cuatro, charles a corcheas o semicorcheas con el abierto a contratiempo, bajo de «broken octaves».
- Electro (MusicRadar): https://www.musicradar.com/how-to/how-to-program-a-classic-electro-drum-track — caja sólo en el contratiempo, semicorcheas con huecos, abierto en la última semicorchea, palmas que doblan la última caja, cencerro sincopado.
- Electro (Attack): https://www.attackmagazine.com/technique/beat-dissected/how-to-make-an-electro-beat-inspired-by-cybotrons-clear/ — palmas y caja en 2 y 4, recto.
- Amen (Ethan Hein): https://ethanhein.substack.com/p/building-the-amen-break · (MusicRadar): https://musicradar.com/tuition/tech/how-to-program-an-amen-style-break-637374 — bombo doble antes del 4 con el primero más flojo, caja de fin de compás más floja, ride a corcheas sin dinámica.
- Boom bap (Attack): https://www.attackmagazine.com/technique/beat-dissected/90s-boom-bap-hip-hop/ — semicorcheas de charles, swing MPC en bombo y caja.
- Minimal house (Attack): https://www.attackmagazine.com/technique/beat-dissected/minimal-house/ — cuatro por cuatro, charles a contratiempo, swing 55–60 %.
- Techno analógico (Attack): https://www.attackmagazine.com/technique/beat-dissected/grinding-analogue-techno/ — cuatro por cuatro, charles incesantes, rides abiertos.
- Dub techno (Attack): https://www.attackmagazine.com/technique/beat-dissected/basic-channel-style-dub-techno/ — cuatro por cuatro, abierto a contratiempo, acorde menor sincopado.
- Skill `groove-builder` (plantillas de house, boom bap, humanización por género) y skill `tecnicas-de-produccion` §5 (polimetría, phasing de Reich, loops 15/16) y §12 (bulería: ciclo de 12 con acentos en 12-3-6-8-10).

Líneas melódicas
- Acid 303 (MusicTech): https://musictech.com/guides/essential-guide/how-to-create-a-chicago-style-acid-house-bassline — saltos de octava, una octava de recorrido, acortar a 13 o 15 pasos para que se desacople del compás.
- Hi-NRG (Wikipedia): https://en.wikipedia.org/wiki/Hi-NRG — bajo secuenciado de octavas a semicorcheas, 120–140 BPM, palmas y charles cortos.
- Secuenciador analógico (Wikipedia): https://en.wikipedia.org/wiki/Analog_sequencer — Tangerine Dream y Schulze: filas de 8/16 pasos, añadir y quitar notas, dos secuenciadores en fase, transposición en vivo.

Acordes
- Deep house chords (Attack): https://www.attackmagazine.com/technique/passing-notes/passing-notes-deep-house-chords/ — m7, maj7, 9.ª y 11.ª apiladas sobre la séptima.
- Kerri Chandler chords (Attack): https://www.attackmagazine.com/technique/passing-notes/kerri-chandler-chords/ — stabs sin raíz, séptima en el bajo (tercera inversión), menor 7 (11).
- Techno pads y parallel stabs (Attack): https://attackmagazine.com/technique/tutorials/the-theory-of-techno-pads-part-1 · https://www.attackmagazine.com/technique/tutorials/the-theory-of-techno-parallel-chord-stabs/ — techno en menor, doblar octavas, stab de una semicorchea transportado entero.
- Dub techno chord (Audiotent): https://www.audiotent.com/blogs/production-tips/dub-techno-chord-sound-design — tríada menor con la raíz una octava abajo; skill `tecnicas-de-produccion` §10 (stab de dub: menor con 7.ª, cerrado, registro medio).
- So What chord (Wikipedia): https://en.wikipedia.org/wiki/So_What_chord — tres cuartas justas y una tercera mayor.
- Tone cluster (Wikipedia): https://en.wikipedia.org/wiki/Tone_cluster — tres o más notas vecinas.
- Skill `chord-pro` (voicings: raíz abajo, 9.ª de color, no apilar todo en una octava).

## Decisiones generales

- **Notas de batería en General MIDI** (36 bombo, 37 aro, 38 caja, 39 palmas, 42 cerrado, 46 abierto, 51 ride, 54 pandereta, 56 cencerro, 63/64 congas, 70 maracas, 75 claves). Es lo que usan las notas de fábrica de BeatCells y lo que entiende Drammar entero; BasicBeat y PeakDrums casan en 36, 37, 38, 42 (y BasicBeat en 46). **Con FMDrums no casan** (38 son sus palmas, 42 su tom, 46 no existe): es lo mismo que pasa con el BeatCells de fábrica. Las líneas que un preset no usa vienen cargadas con un sonido útil para ese estilo (ride, cencerro, toms…) y vacías.
- **AuralBeats en AUTO**: las voces conservan el `n` = −1 de fábrica (bombo, charles, palmas, tom por nombre), que funciona con los cuatro kits (comprobado: Drammar 36/42/39, BasicBeat 36/42/40, PeakDrums 36/42/39, FMDrums 36/40/38). Sólo dos presets fijan `n4 = 36` (un segundo bombo), que es bombo en los cuatro.
- **Patrones exactos dentro de AuralBeats/AuralSEQ**: con densidad 1/2 y 1/4 la palabra mecánica da fórmulas exactas, comprobadas en la rejilla: negras = 1/2, B, ÷2, fase 0,5; contratiempo = 1/2, B, ÷2, fase 0; 2 y 4 = 1/2, B, ÷4; el 1 de cada compás = 1/4, B, ÷4, fase 0,75; rodante (tres de cada cuatro semicorcheas) = 1/4, A, ÷1, fase 0,75; tresillo 3-3-2 = 3/8, B, ÷2, fase 0,75. Cada preset ancla el género con esas fórmulas y deja la variación a las irracionales (φ, φ⁴, √2, 1/e, π).
- **Groove**: AL GROOVE sólo en los estilos con swing (house, boom bap, funk, disco con congas). Con el proyecto recto suenan igual.
- **Alturas**: MiniSQ escrito en menor desde Do, con Escala = ESCALA DEL PROYECTO (la de fábrica). Comprobado en Cromática, Do menor natural, Do mayor y Re dórico: en cromática y menor suenan como se escribieron; en mayor, la 3.ª, 6.ª y 7.ª menores caen un grado (el empate de `snapToKey` va hacia abajo), así que para otra tonalidad conviene mover también la Raíz. AuralSEQ y Turing cuentan grados de la escala de la barra: **en el proyecto de fábrica (Cromática) las voces con rango > 1 tocan semitonos seguidos**; están pensados para una escala puesta (medidos en Do menor). Las voces de octava (rango 1) suenan igual en cualquier escala.
- Ningún patrón es la transcripción de un tema: el break «a lo amen» es un compás con su idioma (bombo doble, caja con fantasmas, ride a corcheas), no los cuatro compases del original.

## BeatCells (15)

Dos niveles de velocidad: Acento (X) para los golpes principales y Velocidad (x) para adornos/fantasmas; Velocidad se baja en los estilos con fantasmas. Rejillas comprobadas en `validar.mjs` (dos compases).
- Detroit 909 · Techno — bombo X a negras, palmas X en 2 y 4, abierto en el «y», cerrados en las semicorcheas impares, aro sincopado en el segundo medio compás.
- Nave berlinesa · Techno — abierto acentuado a contratiempo, cerrados a semicorcheas salvo bajo el abierto, ride a corcheas, palmas flojas; aro de 12 pasos que vuelve a cuadrar cada 3 compases (medido, contando desde 0: 3, 9 y 15 en el primero; 5 y 11 en el segundo). Gate 0,4.
- Chicago a contratiempo · House — la rejilla de MusicRadar: cerrado a negras con el bombo, abierto en 3-7-11-15, feel hats flojos (vel 78) en 8, 10 y 16. Al groove.
- Deep house · House — cerrados a contratiempo que se abren en el último, maracas a semicorcheas flojas, aro en 4 y 11. Al groove.
- Disco de abierto · Disco — caja en 2 y 4, abierto en el «y», cerrados a dos manos con la «derecha» acentuada, pandereta en el contratiempo.
- Disco con congas · Disco — semicorcheas de charles acentuadas en el «y», congas aguda/grave sincopadas, pandereta. Al groove.
- Electro 808 · Electro — bombo en tresillo 3-3-2, semicorcheas con huecos en 4 y 12, abierto en la última, palmas doblando la última caja, cencerro sincopado.
- Electro sincopado · Electro — bombo 1, 4, 8, 11, corcheas con remate, aro y dos toms (50, 45) cerrando el compás.
- Break a lo amen · Breaks — bombo 1, 3, 11, 12 (el primero de la pareja flojo), caja X en 2 y 4 con fantasmas en 8, 10 y 16 a vel 64, ride a corcheas.
- Breakbeat a dos pasos · Breaks — bombo 1 y 11, caja con un fantasma, charles a semicorcheas acentuados en el «y», abierto en el 7.
- Boom bap · Hip hop — bombo 1, 8, 11; caja 2 y 4; corcheas acentuadas en el pulso; abierto al final. Al groove (el swing MPC de la fuente).
- Funk a semicorcheas · Funk — bombo 1, 7, 11, 14, caja con fantasmas en 8 y 10, charles acentuados en el pulso. Al groove.
- Dub techno · Dub — acento a 108 (bombo blando), aro sincopado, cerrados y maracas suaves, una caja en el 4. Gate 0,4.
- Minimal de clics · Minimal — aro de 7 pasos y claves de 10 contra el compás de 16 (polimetría de la skill §5), palmas sólo en el 4. Gate 0,25.
- Bulería sobre cuatro · Experimentales — palmas de 12 pasos con acentos 12-3-6-8-10 y palmas sordas (aro) en los huecos, sobre bombo de 16: realineación cada 48 pasos. Medido en la rejilla.

## MiniSQ (13)

MiniSQ no tiene acento ni slide por paso: el «slide» se aproxima con LIGADO; se dice en `d` donde importa. Las alturas se guardan como semitonos / (Rango × 12) a cuatro decimales; el redondeo de `msqAltura` devuelve el semitono exacto (comprobado). Los pasos fuera de la longitud repiten el patrón, para que alargar la vuelta encuentre música.
- Octavas disco · Disco — corcheas Do2/Do3 alternas, sube a Sib al final. Paso 1/8.
- Galope hi-NRG · Disco — octavas a semicorcheas sobre i, VI, VII.
- Ácida de dieciséis · Acid — raíz en los pulsos, octavas, 3.ª y 7.ª menores y dos ligaduras.
- Ácida de trece · Acid — 13 pasos (MusicTech) y CROMÁTICA para conservar la 2.ª menor y el tritono.
- Pedal de Berlín · Arpegios — tónica en pedal cada dos pasos y una línea 8.ª-10.ª-12.ª-10.ª-8.ª-7.ª-5.ª-7.ª encima.
- Berlín de doce · Arpegios — arpegio de 12 contra el compás de 16.
- Bajo rodante · Techno — tres semicorcheas por pulso, octava al final.
- Bajo a contratiempo · House — corcheas en el «y».
- Dub de dos notas · Dub — Raíz 24 para que la tónica (Do2) quede a mitad del deslizador y quepa la quinta de abajo; notas ligadas.
- Goteo minimal · Minimal — cuatro notas en 10 pasos, gate 0,2.
- Bajo electro · Electro — sigue al bombo partido, octavas y 7.ª.
- Funk de octavas · Funk — semicorcheas cortas (gate 0,35), al groove.
- Raíces por compás · Ambient — paso de 1 compás: i–VI–III–VII, gate 1.

## ARPeg (8)

Comprobado con el acorde de prueba (Do-Sol-Do-Mi) y, en las de octavas, pensando en una sola nota (pool = nota y su octava).
- Ida y vuelta trance · Trance — ARRIBA-ABAJO, 1/16, 2 oct, gate 0,45, Hold.
- Escalera de Berlín · Arpegios — ARRIBA, 1/16, 3 oct, gate 0,3, Hold.
- Tresillos que caen · Arpegios — ABAJO, 1/16T, 2 oct.
- Octavas disco · Disco — ARRIBA, 1/8, 2 oct: con una nota, bajo de octavas partidas.
- Octavas hi-NRG · Disco — lo mismo a 1/16 y gate 0,35.
- Stab a corcheas · House — ACORDE, 1/8, gate 0,18, Hold.
- Puerta trance · Trance — ACORDE, 1/16, gate 0,5, Hold.
- Lluvia ambient · Ambient — ALEATORIO, 1/8, 3 oct, gate 1,7, vel 70 %, semilla 23.

## Chordie (16)

Comprobados sobre una sola nota (Do3) y la diatónica sobre los siete grados de Do menor y Do mayor: da Cm7, Dm7♭5, E♭maj7, Fm7, Gm7, A♭maj7, B♭7 y Cmaj7, Dm7, Em7, Fmaj7, G7, Am7, Bm7♭5. Se escribe 4·7·11 (y no 3·7·10) porque el empate de `snapToKey` va hacia abajo y así cada grado cae en su séptima. Las voces interiores van un poco más flojas para que mande la de arriba (chord-pro).
- Tríada menor · Acordes — 3, 7, −12 (80 %).
- Séptima menor · Acordes — 3, 7, 10.
- Séptimas de la escala · Acordes — 4, 7, 11 con Ajustar.
- Cuartas modales · Acordes — 5, 10, 15, 19 (So What).
- Stab de dub · Dub — 3, 7, 10, 14: menor 9.ª cerrado.
- Stab invertido · House — −2, 3, 7: m7 en tercera inversión (Kerri Chandler).
- Menor once · House — 3, 7, 10, 14, 17.
- Mayor nueve · Disco — 4, 7, 11, 14.
- Quinta y octava · Techno — 7, 12, −12.
- Stab rave · Techno — 3, 7, 12, −12.
- Novena dominante · Funk — 4, 10, 14.
- Menor nueve lo-fi · Hip hop — −12, 3, 10, 14 (sin quinta).
- Lidio abierto · Ambient — −12, 7, 11, 14, 18.
- Racimo cromático · Experimentales — 1, 2, 3.
- Acorde místico · Experimentales — 6, 10, 16, 21, 26 (Do Fa# Sib Mi La Re).
- Octavas · Utilidad — −12, 12.

## Turing Maschina (8)

Semillas elegidas con un barrido de 400 (`t_turing_semillas.js`): puntuación por notas dentro de Do menor respecto a la raíz, primer paso sonando y en la raíz, proporción de raíces y variedad; luego mirada la rejilla de las mejores. Se descartó la 100 de «Bajo en bucle», que puntuaba más pero sólo tocaba la raíz.
- Bajo en bucle · Techno — 8 pasos, mutación 0, Do2 + 1 oct, semilla 65.
- Ácido en deriva · Acid — 16 pasos, mutación 0,06, Vel. azar 0,5 como acento, semilla 191.
- Secuencia de Berlín · Arpegios — densidad 1, gate 0,35, mutación 0,03, semilla 208 (sube de Fa#3 a Do5).
- Goteo minimal · Minimal — densidad 0,3, gate 0,15, Do4 + 1 oct, semilla 145.
- Eco dub · Dub — corcheas, densidad 0,4, gate 0,25, semilla 253.
- Campanas lentas · Ambient — negras, gate 1,8, mutación 0,25, semilla 123.
- Tresillos errantes · Experimentales — 9 pasos de 1/8T, 3 oct, semilla 145.
- Ruido de notas · Experimentales — mutación 1, 4 oct, semilla 356.

## AuralBeats (8)

- Techno áureo · Techno — negras y 2-4 exactos; charles = letra A de φ a semicorcheas (62 %, nunca repite); tom 1/e cada 3.
- House áureo · House — negras, contratiempo y 2-4 exactos; percusión φ⁴. Al groove.
- Electro en tresillo · Electro — bombo 3/8 ÷2 fase 0,75 = 0, 6, 10 (medido); charles = letra A de π (86 %, «semicorcheas con huecos»); tom √2 ÷3.
- Breaks de Fibonacci · Breaks — bombo en el 1 exacto + segundo bombo (n4 = 36) con φ ÷3; nunca toca en 4 ni 12 (barrido de 16 compases en `scan_kick.mjs`).
- Boom bap irracional · Hip hop — bombo en el 1 + réplicas φ ÷2 desplazadas 1 (siempre semicorcheas impares). Al groove.
- Dub en 1/e · Dub — palmas 1/e leídas en cada pulso: caen en uno de cada tres.
- Minimal de π · Minimal — clic de π: ≈ 2 por compás.
- Polimetría áurea · Experimentales — 1/e ÷3, √2 ÷1, φ ÷5, φ⁴ ÷2.

## AuralSEQ (8)

Rejillas medidas en Do menor natural y en cromática.
- Disco áureo · Disco — dos voces de rango 1: Do2 en las negras y Do3 en los contratiempos (bajo de octavas exacto) y melodía φ.
- Galope italo · Disco — Do2 en las semicorcheas pares y Do3 en las impares, arpegio 3/8 por √2.
- Berlín entrelazado · Arpegios — rotación 3/8 (8 grados) y φ (5) en semicorcheas alternas, bajo PASEO ligado una vez por compás.
- Ácido áureo · Acid — PASEO √2 por 8 grados graves sobre la letra A de φ, octavas acentuadas (vel 124) con φ⁴.
- Dub de proporciones · Dub — bajo ligado, rotación 0,5 sobre 8 grados = tónica y quinta en una escala de siete (en cromática sería la 3.ª mayor); notas agudas con π.
- Cuatro capas lentas · Ambient — lecturas ÷8, ÷6, ÷5, ÷3 (las capas desiguales de Eno, skill §5.2).
- Minimal de π · Minimal — dos voces escasas, gate 0,2.
- Techno rodante · Techno — bajo rodante exacto, riff 3/8, octavas φ⁴.

## Pitch (3)

- Octava abajo, Octava arriba, Al sótano (−24 con Plegar) · Utilidad.

## Lo que no salió

- Acentos y slides de 303 en MiniSQ: el aparato no los tiene; las líneas ácidas usan ligaduras y lo dicen.
- Que BeatCells suene bien con FMDrums: sus notas no son GM. No se hizo un juego paralelo de presets para FMDrums.
- AuralSEQ y Turing «bonitos» en el proyecto de fábrica (Cromática): sin escala en la barra los grados son semitonos.
