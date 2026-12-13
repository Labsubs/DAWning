# FMDrums · notas de los kits de fábrica

Doce kits. Cada preset lleva `vol` y el objeto `pads` COMPLETO: los ocho pads (36–43) con
todos sus campos salvo `euc`, y un `nom` que dice qué es cada uno.

## Criterios comunes

- **Mismo reparto de pads en todos los kits**, para que un clip o una línea de BeatCells siga
  teniendo sentido al cambiar de kit: 36 bombo · 37 caja (o el golpe principal del 2 y el 4) ·
  38 palmas o su sustituto · 39 aro/percusión · 40 charles cerrado · 41 charles abierto (o plato) ·
  42 tom/percusión · 43 extra (bajo, acorde, 808 largo, cencerro…). 40 y 41 van en el choke 1.
- **Balance dentro del kit, medido**: un guion (`trabajo/drums/nivelar.mjs` con
  `reglas_fmd.mjs`) hace sonar cada pad suelto, lee su sonoridad corta (LUFS máx. en 400 ms) y
  pone su Nivel para que quede, con el kit a −6 dB: bombo −21,5 · caja y palmas −24,5 ·
  toms −25,5 · percusión −27,5 · aro −30 · charles cerrado −32 · abierto −29 · ride −31 ·
  bajos/808 −23 · acordes −26. Es decir, bombo arriba, caja 3 dB por debajo, charles unos
  10 dB por debajo. Al pasar de un kit a otro no cambia el equilibrio, sólo el sonido.
- **Volumen del kit**: ajustado con la prueba de `validar.mjs` a −20 LUFS. Diez kits quedan
  en −20,0; «Ritmo de órgano» en −20,7 porque su caja y su bombo coinciden en la prueba y el
  pico manda (−1,6 dBFS). Picos de la prueba entre −7,5 y −1,6 dBFS.
- **Qué puede y qué no puede el aparato**: el oscilador es el FM Drum de Peaks, FM de altura
  sobre un seno. El «golpe» del bombo sale de tres sitios: el barrido (Barrido 70–100 % y
  Timbre alto, que lo alarga), el golpe de altura y la saturación de la Pegada, y la
  realimentación (Forma). Medido en los primeros 85 ms, a Pegada 80 la banda de 800–2500 Hz
  queda ~30 dB bajo el sub; a Pegada 25, ~55 dB. Por eso los bombos con «golpe» llevan
  Pegada 60–100. **No hay ruido en el bombo**: el clic de ruido de la 909 no existe aquí.
  **Las palmas no tienen ráfagas**: son la máquina CAJA con casi todo ruido y Contorno alto
  (cola de ruido larga); suenan a palmas de una sola ráfaga, no a las tres o cuatro de la
  808/909. El cencerro es la máquina ACORDE en «5ª + 8ª» a 523 Hz por un paso banda en
  2,64 kHz: aproxima el par 540/800 Hz de la 808 (razón 1,5 en vez de 1,48).
- **Comprobado que la medida ve lo que dice**: el f0 del bombo sigue a la cuenta
  50 Hz · 2^(Tono/12) (Tono −2 → 44,5 calculado, 44,0 medido; +3 → 59,5 / 59,3; +6 → 70,7 / 70,7),
  y el centroide de los charles sube con el Corte del paso alto (3,3 kHz con el de fábrica a
  3,5 kHz → 8 kHz con el corte a 7,5 kHz y Tono +12).

## Fuentes

- Bombo 808 (f0 ≈ 49,5 Hz, barrido de ~1 semitono, caída de varios segundos):
  https://arxiv.org/html/2502.07524v1
- Synth Secrets, bombos analógicos (808 de puente en T sin ruido; 909 con barrido y clic de
  pulso + ruido): https://csclub.uwaterloo.ca/~pbarfuss/bassdrumsynth.html
- Synth Secrets, caja (808 con «snappy»; 909 con parciales en 180 y 330 Hz y ruido por paso
  bajo y alto): https://www.soundonsound.com/techniques/practical-snare-drum-synthesis
- Synth Secrets, cencerro y claves (587/845 Hz, paso banda en 2,64 kHz):
  https://www.soundonsound.com/techniques/synthesizing-cowbells-claves
- Palmas de 808/909 (cuatro ráfagas a ~11 ms, banda en ~1,1 kHz):
  https://www.kvraudio.com/forum/viewtopic.php?p=8606994
- Charles de 808, seis cuadradas: https://docs.cherryaudio.com/misfit-audio/transistor-808-hats
- «808 booms» (seno, envolvente de altura, caída larga, saturación):
  https://www.attackmagazine.com/technique/synth-secrets/808-style-booms/
- Techno de Detroit (909 por MPC de 12 bits, caja y aro bajados de tono, dos charles):
  https://www.attackmagazine.com/technique/beat-dissected/motor-city-detroit-techno/
- Rumble del techno (retumbo grave por debajo del bombo):
  https://www.bonedo.de/artikel/bass-drum-rumble-rattle-for-techno
- House de Chicago (bombo de 707 «plástico» bajado un tono, charles de 909 con choke, palmas
  909+707, pandereta en los contratiempos, aro de 707):
  https://www.attackmagazine.com/technique/beat-dissected/21st-century-chicago-house/
- Electro (kit 808, caja con Snappy alto, caída del bombo subida, cencerro):
  https://www.musicradar.com/how-to/how-to-program-a-classic-electro-drum-track ·
  https://www.attackmagazine.com/technique/beat-dissected/how-to-make-an-electro-beat-inspired-by-cybotrons-clear/
- Boom bap (SP-1200 de 12 bits, bombo con pegada, caja crujiente y gruesa):
  https://create.routenote.com/blog/?p=12433
- Peaks, mandos del tambor FM: https://pichenette.readthedocs.io/en/latest/modules/peaks/manual/
- Skill `groove-builder` (tempos y ranuras por género), como conocimiento.

## Kit a kit (lo que lleva, por qué, y lo medido)

**Almacén de Berlín** (Techno) — Bombo BOMBO a Tono −2 (44 Hz medido), Caída 0,8 s, Barrido
100 y Forma 45 para el gruñido, Pegada 70; caja oscura con el ruido en ~2 kHz; palmas de
nave con cola larga (Contorno 80); aro metálico (PERC con todos los modos y Pegada 80);
charles METAL a Tono +12 con paso alto en 7,5 kHz (centroide 8,2 kHz cerrado, 11,1 kHz
abierto); ride de 1,2 s; y en el 43 un «retumbo» TONO a 46 Hz por paso bajo de 160 Hz,
para el rumble del techno de nave. Kit −20,0 LUFS, pico −7,3.

**Máquina de Detroit** (Techno) — Bombo a lo 909: Tono +1 (52,6 Hz), Timbre 66 (barrido más
largo), Pegada 80; caja bajada un tono y con paso bajo en 7 kHz (la caja oscurecida del
techno de Detroit); palmas; aro de 909 a ~990 Hz; charles finos (8,4 kHz); tom; y un acorde
menor 7ª (ACORDE, Do) por paso bajo con envolvente, el «stab» de Detroit. −20,0 LUFS.

**Minimal de clics** (Techno) — Todo corto: bombo de 0,22 s a 56 Hz con barrido rápido
(Timbre 35); clic de caja (ruido en 5 kHz, 0,12 s); palmas cortas; aro; charles «tic» de
30 ms a Tono +19 (centroide 10 kHz); gota TONO que sube (Barrido −30) a 330 Hz; bajo de golpe
de 0,25 s a 65 Hz. −20,0 LUFS, pico −1,8 (bombo y caja coinciden en la prueba).

**Jack de Chicago** (House) — Bombo de 707: Tono +3 (59 Hz), corto (0,36 s) y menos pegada;
caja y palmas grandes (Contorno 85, cola de 0,6 s); aro de 707; charles con choke; pandereta
(METAL agudo con la realimentación a tope, 13,5 kHz) y conga (PERC a 294 Hz). −20,0 LUFS.

**House de madrugada** (House) — Deep house: bombo redondo (56 Hz, 0,5 s, Pegada 30), aro de
madera en el 37 (el golpe del 2 y el 4 del deep house), palmas suaves por paso bajo en 5 kHz,
caja suave, shaker y un acorde menor 9ª (La) por paso bajo de 1,5 kHz. −20,0 LUFS.

**Electro de Detroit** (Electro) — A lo 808: bombo de 1,2 s a 47 Hz con poco barrido (25) y
poca pegada (el 808 casi no barre); caja con bordonera (CAJA a Tono +5, ruido en 5 kHz);
palmas; cencerro (ver arriba: 523/785 Hz por banda en 2,64 kHz, medido centroide 1,27 kHz);
dos toms PERC sin modos altos (165 y 247 Hz). −20,0 LUFS.

**Boom bap noventero** (Hip hop) — Bombo con Pegada 80 (la saturación hace de «crujido» de
sampler), caja gruesa bajada dos semitonos y oscurecida (paso bajo 6 kHz, centroide 780 Hz),
palmas sucias, charles por paso banda en 5,5 kHz (apagados a propósito: 4,5 kHz de centroide),
shaker, y un 808 largo de 2,2 s a 42 Hz en el 43. −20,0 LUFS.

**Acero EBM** (Industrial) — Bombo saturado (Pegada 100, Forma 90), caja de chapa saturada,
«golpe de nave» (palmas largas saturadas), yunque (METAL grave con pocas parciales abiertas y
Pegada 80), charles rotos (realimentación al 100 %: el metal se deshace en ruido), tubo (PERC
con todos los modos) y un bajo EBM corto (TONO por paso bajo con envolvente, 55 Hz) para
tocar la línea de bajo de corcheas desde el propio kit. −20,0 LUFS.

**Ritmo de órgano** (Clásicas) — Las cajas de ritmos de órgano de los 70: bombo blando y
corto (67 Hz, 0,2 s, sin pegada), caja de tic, claves (PERC sin modos a ~1,5 kHz, 60 ms),
bongó, conga, charles metálico, plato y maracas. Sonidos simples y secos, que es lo que eran.
−20,7 LUFS (ver arriba).

**Láseres y acordes** (Experimentales) — El aparato fuera de su sitio: bombo láser (Timbre
100: el barrido dura casi toda la caída), caja que sube (Barrido −60), zap (BOMBO a +24 con
barrido largo), gota inversa (PERC con Barrido −100), metal roto, campana FM (METAL grave y
largo sin paso alto), acorde sus4 y una subida de 1,5 s (TONO con Barrido −100 y Contorno
100). −20,0 LUFS.

**Estudio aproximado** (Acústicas) — Una batería acústica APROXIMADA, y lo dice: bombo de
parche a 71 Hz con Pegada 75 por paso bajo en 3 kHz, caja de madera, golpe de aro (side
stick), tom agudo y tom de suelo (261 y 147 Hz), charles más oscuros y ruidosos que los de
caja de ritmos (Timbre 85) y un ride de 2 s. No hay parche real ni bordonera real: es FM.

**Cinta polvorienta** (Lo-fi) — Todo por filtros que se comen el agudo: caja apagada
(centroide 385 Hz), palmas lejanas, charles por banda en 4,5 kHz (centroide 4 kHz), shaker
apagado y un acorde mayor 7ª por paso bajo de 1,2 kHz. Golpes blandos (Pegada baja).

## Lo que no se hizo

- Ningún kit de 909 «de verdad»: sin ruido en el bombo ni ráfagas en las palmas, el aparato
  no puede; los kits que lo evocan lo dicen en su descripción («a lo 909», «a lo 808»).
