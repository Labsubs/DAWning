# Presets de fábrica · efectos de mezcla (fx-mezcla)

Dispositivos: Labstrip (`strip`, 20), EQ4 (`eq4`, 18), Compress (`comp`, 18), EQDyn (`eqdyn`, 10),
RetrAmp (`retramp`, 8), Maxim (`maxim`, 8), Limitor (`limiter`, 4), Saturn (`sat`, 6), Util (`util`, 5).
Los nueve archivos pasan `node herr/validar.mjs` **sin avisos**.

## Cómo se ha medido

- `herr/trabajo/fx-mezcla/medir.mjs <tipo> <presets.json>` pasa cada preset por `AYU.fx` sobre el material
  de su categoría (Voces→voz, Baterías→bateria, …; Creativos y Distorsión, sobre su fuente natural con
  `_f`) y saca: difLufs, pico, **cresta** (pico − LUFS) antes y después, cuánto se mueve la ganancia
  (envolvente mojada − seca cada 50 ms: p10, media, p90) y difBandas. Las tablas finales están en
  `herr/trabajo/fx-mezcla/med_<tipo>.txt`.
- **La reducción de un compresor** se lee como `makeup − difLufs` (lo que el makeup tuvo que devolver).
  Material a −6 dBFS de pico: voz −16,7 LUFS, batería −20,9, bajo −12,7 (muy denso), guitarra −22,2,
  sinte −15,2, piano −22,6, mezcla −18,9. Los umbrales de los presets de dinámica están puestos para una
  pista que pica cerca de −6 dBFS, que es una toma bien grabada; con otra cosa hay que mover el umbral.
- `seg.js` / `mkseg.sh` miden **por tramos** (eses frente a vocales de la `voz`) con `AYU.medir` sobre
  ventanas del wav seco y del mojado. `t5.js` mide el **lado** (L−R) por bandas para Util.

### Cosas que se descubrieron midiendo

- **Desesador.** El detector de EQDyn es un paso banda de 2.º orden: con Q 1–1,5 a 6–8 kHz deja pasar
  lo bastante de los formantes graves de la voz (300–730 Hz, 40 dB más fuertes) como para que vocales y
  eses le parezcan iguales (medido: −42 dB RMS en los dos). Con Q bajo el «desesador» cortaba lo mismo en
  las vocales que en las eses. Con **Q 6** (sólo mueve el detector; la forma ESTANTE ignora la Q) las eses
  quedan ~6 dB por encima y el estante corta sobre todo en ellas: `Desesador` −3,2 dB de brillo y −5,2 de
  aire en las eses frente a −1,4 / −2,1 en las vocales (cuyo contenido por encima de 6 kHz está a −57/−65
  dB y no se oye). Un desesador «grave» a 5–6 kHz para voz masculina no se pudo verificar con esta voz
  sintética (la discriminación baja a 3 dB) y no se incluye.
- **Paso alto en bajos.** Un paso alto de 24 dB/oct a 24–32 Hz sobre la sierra del `bajo` (E1, 41 Hz)
  sube el pico 3,4 dB sin cambiar la sonoridad: es el giro de fase sobre una onda muy picuda. En
  `Bajo óptico redondo` se quitó el paso alto (con él picaba a +0,5 dBFS en el arranque, antes de que la
  célula óptica llegase a comprimir).
- **Drive del Labstrip.** Sube la señal pequeña unos +8–9 dB con 10–15 %: todos los presets con drive
  compensan con la Salida.
- **Saturn.** La curva de cinta tiene pendiente 1 + 24·drive en el origen: el drive de fábrica (0,25) ya
  son +17 dB. Los presets usan drive bajo o mezcla en paralelo y la Salida compensa.
- **Maxim.** En MULTI, apretar el umbral sobre la mezcla de prueba bajaba la banda grave y subía el
  centroide de 370 a 538 Hz sin ganar sonoridad: un máster de club que pierde el bombo. `Club fuerte` va
  en modo II.

## Fuentes

- Skills de producción leídas: `vocal-chain` (cadenas pop/rap/indie, 4:1 5 ms 60 ms con 4–6 dB, segunda
  etapa 2:1), `mixer-doctor` (paso alto 80–120, barro 200–400, dureza 2–5k, desesado 5–7k, bus 2:1 30 ms
  1–2 dB, paralela 10:1 al 20–30 %), `console1-core-suite` (recetas de bombo techno, bajo, pads, bus de
  batería 4:1 ataque lento), `mastering-prep` (−14 streaming, −8/−10 club, pico real −1), 
  `saturacion-y-distorsion` (cinta, Drum Buss, compensar a la salida), `sidechain-setup`.
- 1176 «Dr. Pepper» 4:1, ataque 3, release 5: https://bobbyowsinskiblog.com/?p=7590
- 1176 paralelo, todos los botones, ataque lento y release rápido: https://www.whippedcreamsounds.com/1176-parallel-compression-settings
- LA-2A (≈3:1, 10 ms, release en dos etapas; voz con Peak Reduction alto, bajo bajo-medio): https://www.uaudio.com/blogs/ua/la-2a-collection-tips-tricks
- Bus SSL: 2:1, ataque 30 ms, release auto, 1–4 dB; bus de batería 1–3 ms o 10–30 ms: https://www.waves.com/how-to-use-ssl-bus-compressor-classic-mix-glue
- Mapa de frecuencias por instrumento: https://www.loopmasters.com/articles/2310-EQ-Frequency-Chart-8211-A-Guide-To-Frequency-Ranges-and-EQ
- Bombo (40–100 Hz, cartón ~300 Hz, clic 1–4k): https://blog.native-instruments.com/kick-drum-eq/
- Caja (60–80 paso alto, 150–200 cuerpo, 400 caja, 800 anillo, 5k crack): https://emastered.com/blog/snare-eq
- Bajo (paso alto <40, 100–150 cuerpo, 300–400 barro, 4–6k ataque; 8:1, 3 ms, 50 ms): https://www.musicguymixing.com/?p=5054
- Guitarra eléctrica (paso alto 80–100, paso bajo 8–10k, dureza 2–4k, barro 250–350; FET ataque lento
  release rápido 4:1 3–6 dB): https://www.lewitt-audio.com/blog/how-to-mix-electric-guitars
- Desesado (5–6 kHz hombre, 7–8 kHz mujer): https://producelikeapro.com/blog/pro-de-esser-tips-better-sounding-vocals/
- Sonoridad de streaming (−14 LUFS, −1 dBTP): https://masteringthemix.com/blogs/learn/mastering-for-different-mediums-streaming-club-cd-and-vinyl
  y https://www.masteringthemix.com/pages/how-loud-should-you-master
- Club / electrónica (−7 a −6 LUFS en el drop, por debajo de 0 dBTP): https://www.dancemusicnw.com/electronic-music-mastering-lufs-and-true-peak-explained/
- Lo que hace cada mando: las guías de las fichas y el código (`StripProcessor`, `EqDynProcessor`,
  `curveFor`, DEVICES `util`).

## Labstrip (`strip`)

Reducción = makeup − difLufs; bandas = difBandas sobre su fuente.

| Preset | Por qué | Medido |
|---|---|---|
| Voz pop brillante | cadena pop de `vocal-chain`: HP 90, barro 280, presencia 5k, aire 12k; FET 4:1 «Dr. Pepper» | ≈5,5 dB de FET, cresta 10,7→6,6; presencia +4,1, brillo +4,9, aire +6,0, medgrave −0,5; ±0,3 LU |
| Voz rap al frente | cadena rap: pecho 200, mordida 4,5k, 8:1 rápido, previo DISCRETO y drive | cresta 10,7→4,7; grave/presencia ≈ +5 frente a medgrave −0,4; 0 LU |
| Voz cálida de válvula | VÁLVULA +8 (2.º armónico), óptico a la LA-2A, −1,5 dB a 3,5k | cresta →7,2; presencia +0,9 frente a medio/brillo +2,9; −0,1 LU |
| Voz íntima | proceso mínimo: barro 350 fuera, aire 14k, óptico suave | aire +4,8, cresta →8,8; −0,1 LU |
| Coros de fondo | más filtrados (160 Hz–11 kHz), más oscuros y más comprimidos que la principal | aire −13,8, cresta →7,0; −0,1 LU |
| Bombo techno | receta Console 1: campana 55, −5 a 350 Q2, clic 4k, punch +30, FET de ataque lento, drive 15 | sub +2,4 relativo, cresta 14,9→11,5; 0 LU |
| Caja con chasquido | cuerpo 200, caja 450 fuera, crack 5k; punch +15 / sustain −10; BUS 4:1 15 ms | presencia +4,9, medgrave +5,9 (en el kit entero el HP70 quita el bombo: sub −11); +0,1 LU |
| Bus de batería | bus SSL 4:1 30 ms; estantes 60 Hz y 10 kHz; drive 10 | ≈3–4 dB; −0,2 LU |
| Batería paralela | FET TODOS, paralelo 60 % seco (= 40 % comprimido) | cresta 14,9→13,3; −0,1 LU |
| Batería seca | puerta −45 dB y sustain −40: quita colas | cresta 14,9→19,1 (colas fuera); −0,2 LU |
| Bajo óptico redondo | LA-2A en bajo; −3 a 300, +1,5 a 800 | ≈4,6 dB; medgrave −1,8; −0,6 LU |
| Bajo sinte con mordida | drive 25 con carácter 50 + 1,2k: traducción en altavoz pequeño | brillo +4,6, aire +5,4, sub +0,5; +0,1 LU |
| Acústica clara | HP 100, caja 250, 5k, 12k; óptico | cresta 16,2→12,3; grave −2,1; +0,3 LU |
| Eléctrica en su sitio | HP 90 / LP 9k, 1,5k; FET ataque lento release rápido (Lewitt) | brillo −5, aire −23, cresta →11,3; −0,1 LU |
| Pad que deja sitio | HP 160, −2 a 400, BUS 2:1 lento | grave −1,6, aire +2,8; −0,2 LU |
| Lead que corta | +3 a 2,8k, drive 15, FET | presencia +3,1 frente a grave −2; −0,6 LU |
| Piano de pop | −2,5 a 280, 3,5k, estante 10k, óptico | presencia +1,8, medgrave −0,8; −0,3 LU |
| Rhodes con válvula | VÁLVULA +10, cuerpo 250, agudos −2 desde 8k, óptico | cresta 16,6→12,6; −0,1 LU |
| Grupo con pegamento | CONSOLA +6 y bus 2:1 30 ms 300 ms RMS | ≈2 dB; cresta 12,9→14,3; −0,3 LU |
| Voz de radio (Creativos) | banda 450 Hz–3,8 kHz, CONSOLA +12, BUS 6:1, drive 30 | medio/presencia +9, grave −11, aire −12, cresta →1,7; +0,7 LU sobre voz |

## EQ4 (`eq4`)

| Preset | Por qué | Medido (difBandas, difLufs) |
|---|---|---|
| Voz presente | pop: HP 90, −2,5 a 300, +2,5 a 5k, aire 12k | presencia +2,9, brillo +3,3, aire +3,8, grave −0,7; −0,3 LU |
| Voz cálida | pecho 180, −2 a 3,5k | grave +1,5, presencia −1,5; +0,7 LU |
| Voz sin barro | correctiva: −4 a 250 Q1,4, −2 a 800 Q1,5 (nasal) | grave −1,6 relativo a presencia +2,4 (Nivel +2,5 compensa); −0,2 LU |
| Bombo con pegada | NI: 60 Hz, cartón ~380, clic 4k | medgrave −3,1, presencia +1; +0,2 LU |
| Caja gorda | eMastered: 200 cuerpo, 450 caja, 5k crack, LP 15k | presencia +4,5, aire −4,3; −0,2 LU |
| Batería abierta | bus: 60 Hz, −2 a 400, 10k | medgrave −1,5, aire +1,8; +0,4 LU |
| Bajo definido | musicguymixing: HP 30, 300 fuera, 800 y 2,5k | medio +2,5, presencia +1,7; −0,5 LU (pico −1,4: ver paso alto en bajos) |
| Sub redondo | campana 50, −2,5 a 250, LP 5k | sub +1,7, brillo −15; +0,2 LU |
| Acústica brillante | HP 100, caja 250, 5k, 12k | grave −3,3, aire +2,1, centroide 3127→4152; +0,8 LU |
| Eléctrica sin barro | Lewitt: 300 fuera (banda grave en campana), 1,5k, −2 estrecho a 3k, filtros 90/9k | brillo −4,2, presencia −1; −0,9 LU |
| Pad sin barro | HP 150, −2,5 ancho a 400, aire 10k | grave −1,4, aire +3,2; −0,4 LU |
| Lead con presencia | HP 120, +3 a 2,5k | presencia +2,3; +0,2 LU |
| Piano claro | −2,5 a 280, 3,5k, 10k | presencia +2,7, medgrave −0,5; −0,1 LU |
| Rhodes cálido | 250, −2 a 3k, LP 10k | presencia −2, brillo −3,3; +0,9 LU |
| Sonrisa suave | estantes +1,5 y −1,5 ancho a 450 | sub +1,2, medgrave −1,3, aire +1,4; +0,2 LU |
| Brillo de máster | HP 25, −1 ancho a 300, +1,5 a 12k | aire +1,3, sub −0,7; −0,4 LU |
| Teléfono (Creativos) | banda telefónica 300–3400 Hz (aquí 400–3400) + 1,5k | medio +8,8, sub −64, aire −54; −0,6 LU |
| Limpiar extremos (Utilidad) | HP 30 / LP 18k de `mastering-prep` | sub −1,2, aire −2,3; −0,3 LU |

## Compress (`comp`)

| Preset | Por qué | Medido |
|---|---|---|
| Voz FET clásica | 1176 «Dr. Pepper»: 4:1, ataque ~450 µs, release ~250 ms | ≈5,4 dB, cresta 10,7→6,6; +0,1 LU |
| Voz óptica suave | LA-2A en voz, 3–6 dB | ≈4,5 dB, cresta →8,6; −0,5 LU |
| Voz rap al frente | 8:1, ataque y release rápidos, 6–8 dB (`vocal-chain`) | ≈8 dB, cresta →5,5; 0 LU |
| Nivelador de voz | segunda etapa de `vocal-chain`: 2:1 lento, 2–3 dB | ≈3 dB; −0,5 LU |
| Bombo con pegada | FET ataque más lento, release corto: el clic pasa | ≈5,7 dB, cresta 14,9→15,1 (no se come el golpe); 0 LU |
| Caja que restalla | 5:1, 15 ms, 80 ms | ≈4,6 dB, cresta →18,8 (realza el ataque); −0,1 LU |
| Bus de batería | SSL 4:1 30 ms | ≈3,6 dB; −0,1 LU |
| Batería paralela NY | 1176 TODOS ataque lento release rápido, mezcla 35 % | cresta 14,9→13,3; +0,3 LU |
| Bajo óptico | LA-2A en bajo | ≈4,4 dB; −0,4 LU |
| Bajo FET firme | FET 4:1, entrada −3 (el bajo de prueba va 3 dB por encima de −18 RMS) | ≈4,3 dB; 0 LU |
| Bajo a raya | musicguymixing: 8:1, 3 ms, 50 ms, rodilla 6 | ≈5,6 dB; −0,1 LU |
| Guitarra con chasquido | Lewitt: 4:1, ataque lento, release rápido, 3–6 dB | ≈4,4 dB, cresta 16,2→11,7; +0,6 LU |
| Acústica pareja | óptico | ≈3 dB; 0 LU |
| Pad nivelado | 2:1 RMS lento | ≈2,3 dB; −0,3 LU |
| Piano óptico | óptico | ≈2,9 dB; +0,1 LU |
| Pegamento de bus | SSL 2:1, 30 ms, ~300 ms, 2–3 dB | ≈3 dB; 0 LU |
| Máster suave | 1,5:1, rodilla 10, disparo filtrado a 90 Hz (que el bombo no bombee) | ≈1,9 dB; 0 LU |
| Sala aplastada (Creativos) | 1176 TODOS con ataque y release al mínimo | cresta 14,9→7,6, ganancia que se mueve 12 dB; +0,2 LU sobre batería |

## EQDyn (`eqdyn`)

| Preset | Por qué | Medido |
|---|---|---|
| Desesador | estante 8 kHz, detector Q 6, −50 dB, 20:1, 0,5/80 ms | brillo −2,7, aire −4,9, medgrave 0; por tramos, eses −3,2/−5,2 frente a vocales −1,4/−2,1 (brillo/aire) |
| Desesador suave | estante 9 kHz, hasta 6 dB | brillo −1,3, aire −2,9; por tramos, eses −1,7/−3,3 frente a vocales −0,3/−0,6 |
| Voz sin dureza | campana 3 kHz Q3, hasta −4 dB | presencia −1,8, el resto 0 |
| Grave dinámico | estante 120 Hz, hasta −5 dB | sub −2, grave −0,5; −0,4 LU |
| Bajo multibanda | cortes 100/500/2500: sub y cuerpo a 4:1 y 3:1, mordida libre | sub −0,5 y presencia +1,6 relativos (Nivel +2); cresta 6,7→9,6 (pasan los ataques) |
| Caja sin aspereza | campana 4 kHz Q2, hasta −5 dB en los golpes | presencia −1,8, el resto ≈0 |
| Batería multibanda | cortes 120/1500/7000; banda de bombo con 30 ms de ataque | brillo −1,7, aire −2,3, sub −0,1; −0,4 LU |
| Eléctrica sin fritura | campana 3,5 kHz + estante 8 kHz dinámicos | presencia −1,6, brillo −1,3, aire −2,6 frente a grave +1; −0,4 LU |
| Multibanda de máster | cortes 120 / 1k / 6k (los de Maxim MULTI), 1,5–2:1 | cerca de 1 dB por banda (Nivel +1 lo devuelve); −0,2 LU |
| Máster domado | DINÁMICA sin partir: 250 Hz −2 y 3 kHz −3 sólo cuando sobran | presencia −1, medgrave −0,5; −0,3 LU |

Se descartó «Caja sin pitido» (campana estrecha a 850 Hz): la caja de prueba no tiene anillo y no se
pudo comprobar que hiciera algo.

## RetrAmp (`retramp`)

El previo da color, no ecualiza: lo que se mide es la cresta (picos redondeados) y algo de tono.

| Preset | Por qué | Medido |
|---|---|---|
| Voz por válvula | 610: Ganancia +16 y Nivel −14 = color de la primera válvula, 2.º armónico | cresta 10,7→9,6; −0,1 LU |
| Bajo en hierro | 1073 empujado 22 dB: el hierro satura por los graves | cresta 6,7→6,0, aire −1,8, medgrave −1; −0,4 LU |
| Batería discreta | 312 empujado 14 dB: impares, codo duro | cresta 14,9→14,5, centroide 234→197; 0 LU |
| Acústica por 1073 | 1073 +10 dB y paso alto a 80 Hz (posición del aparato) | sub −11,7; −0,1 LU |
| Sinte por consola | serie E empujada hasta el recorte | cresta 9,2→7,6; 0 LU |
| Rhodes clásico | 610 en voz CLÁSICA (más oscura y más sucia) | aire −3, brillo −1, cresta →15,5; 0 LU |
| Bus con hierro | 1073 +6 dB: color de canal | cresta casi igual (→13,4); −0,1 LU |
| Válvula al rojo (Distorsión) | las dos válvulas a fondo | cresta 16,2→3,5 sobre guitarra; −0,3 LU con Salida −24 |

## Maxim (`maxim`) · todos Máster

Sobre una premezcla a −18,9 LUFS y −6 dBFS de pico. El Objetivo de cada uno va puesto para que
APRENDER busque esa misma sonoridad.

| Preset | Medido (LUFS de salida, pico) |
|---|---|
| Streaming −14 | −13,9 LUFS, −1,0 dB (pico real) |
| Transparente | −12,7 LUFS, cresta 12,9→11,7 (≈1 dB de limitación lenta) |
| Pegada intacta | −10,8 LUFS, énfasis 40 % e independencia de transitorios 60 % |
| Club fuerte | −8,7 LUFS, −0,3 dB, modo II NÍTIDO + recorte 30 % |
| Techno denso | −7,5 LUFS, cresta →7,2 (dentro de los −7…−6 de dancemusicnw) |
| House que respira | −11,3 LUFS, estilo BOMBEO: la ganancia se mueve 4 dB (p10–p90) |
| Directo sin retraso | −12,3 LUFS, modo LL (2,4 ms de latencia) |
| Recorte duro | −8,4 LUFS, estilo RECORTE + recorte suave 70 % |

## Limitor (`limiter`)

| Preset | Medido |
|---|---|
| Red de seguridad | sobre la premezcla no toca nada: 0 LU, pico −6 |
| Máster con pegada | +5,9 LU, pico −1, cresta 12,9→12 |
| Pared de ladrillo | +9 LU (−9,9 LUFS), pico −0,3 |
| Aplastado (Creativos) | cresta 12,9→5,1, techo −8 dB: +5,8 LU, bombeo de 30 ms |

## Saturn (`sat`)

| Preset | Por qué | Medido |
|---|---|---|
| Cinta en el bus | cinta suave en el grupo | cresta 12,9→11,1; 0 LU |
| Voz con calor | cinta al 50 % en paralelo | cresta 10,7→9,2; +0,2 LU |
| Bajo saturado | tanh al 50 % en paralelo (Bass Enhancer de la skill) | brillo +3, aire +2,6 (armónicos), cresta 6,7→3,2; 0 LU |
| Batería con grano | recorte duro al 35 % (bus de batería, Drum Buss) | cresta 14,9→11; 0 LU |
| Sinte plegado (Distorsión) | plegado de onda | cresta 9,2→0,8, presencia +2,4 relativa; 0 LU |
| Recorte de pedal (Distorsión) | recorte duro a fondo | cresta 16,2→4,7; 0 LU |

## Util (`util`)

Medido sobre el LADO (L−R) por bandas, seco frente a mojado (`t5.js`):

| Preset | Medido |
|---|---|
| Graves en mono | lado: sub −37 dB, grave −1,7, de 250 Hz arriba 0,0 |
| Pad más ancho | sobre sinte: lado +3,5 dB de 800 Hz arriba (= ×1,5), +1 en grave; correlación 0,81→0,68; +0,3 LU |
| Agudos abiertos (Máster) | lado +1,9 dB en brillo y aire (= ×1,25), 0 por debajo de 2,5 kHz |
| Comprobar en mono | correlación 1,00, lado a −233 dB |
| Polaridad invertida | mismo nivel y espectro: sólo cambia el signo |

## EQDyn · el aplastado de tres bandas (11-nov-2026)

Pedidos por Lord Labsubs: «presets tipo OTT». El OTT comprime hacia abajo y hacia
ARRIBA en tres bandas; EQDyn en MULTIBANDA sólo comprime hacia abajo, así que lo flojo
sube con el NIVEL de cada banda, detrás de umbrales bajos (−30 a −40 dB) y ratios altas
(6:1 a 14:1). Cortes a 88 Hz y 2,5 kHz como el original, con la banda 4 igual que la 3
(o cortes a 100–150 Hz y 3 kHz donde el material lo pide). La MEZCLA hace de Depth.

Nivelados en la página con `AYU.fx` (de `herramientas/ayu.js`), con el material de su
categoría: la salida a ±0,25 LU de la entrada moviendo sólo el Nivel de SALIDA.

| Preset | Categoría | Mezcla | Salida | ΔLUFS | Pico |
|---|---|---|---|---|---|
| Aplastar tres bandas | Creativos | 100 % | +2,5 dB | +0,1 | −2,3 |
| Aplastar a medias | Creativos | 50 % | +2,5 dB | −0,2 | −4,5 |
| Bus aplastado | Bus | 30 % | +2,5 dB | −0,2 | −5,3 |
| Batería aplastada | Baterías | 60 % | 0 dB | 0,0 | −2,7 |
| Sinte aplastado | Sintes | 80 % | +8 dB | +0,2 | −0,6 |
| Voz aplastada | Voces | 35 % | +9,5 dB | 0,0 | −6,0 |
| Máster aplastado suave | Máster | 20 % | +0,5 dB | −0,2 | −5,5 |
| Extremos aplastados | Creativos | 100 % | +1 dB | 0,0 | −4,0 |

Sin oír. El Nivel de SALIDA de EQDyn sólo toca lo mojado, así que con la Mezcla baja
hace falta más (Voz aplastada, +9,5). Sinte aplastado deja el pico a −0,6 dBFS con el
material de prueba a −6.
