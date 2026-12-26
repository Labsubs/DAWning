# PeakDrums · notas de los kits de fábrica

Nueve kits. Cada preset lleva `vol` (salvo «Fábrica FM», que queda en el −6 de fábrica) y
el objeto `pads` COMPLETO: los doce pads (36–47) con todos sus campos salvo `euc`
(`nom, mod, niv, pan, vsens, choke, p0…p3`), y un `nom` que dice qué es cada uno.
Los mandos de los modelos de BasicBeat se escribieron en sus unidades y se pasaron al rango
0–65535 con las MISMAS fórmulas de `pkdMapas()` (generador: `trabajo/drums/gen_pkd.py`).

## Criterios comunes

- **Reparto de pads fijo**, el del kit de fábrica: 36 bombo · 37 aro · 38 caja · 39 palmas ·
  40 plato/ride · 41 tom grave · 42 charles cerrado · 43 charles abierto (los dos en choke 1) ·
  44 segundo bombo (808 largo, sub, bombo corto…) · 45–47 toms, percusión y cajas de reserva.
  Así BeatCells (36, 38, 42, 39) toca bombo, caja, charles y palmas en todos los kits.
- **Balance medido** (`trabajo/drums/nivelar.mjs` con `reglas_pkd.mjs`): cada pad suelto,
  tres golpes, mediana de su LUFS máx. en 400 ms, y el Nivel que lo lleva a (con el kit a
  −6 dB): bombo −21,5 · caja y palmas −24,5 · segundo bombo −23 · toms y percusión −27,5 ·
  aro −30 · ride −31 · charles cerrado −32 · abierto −29. Medido después: todos a ±0,5 dB del
  objetivo salvo los pads con azar (ver «Deriva aleatoria»).
- **Los charles de Peaks son muy flojos y muy cortos**: con el Decay de fábrica (18000) el
  cerrado es un clic de −50 LUFS, y aun a 65535 el abierto se apaga en ~0,36 s (a −40 dB).
  Por eso todos los kits llevan el cerrado en Decay 53000 (≈0,12–0,14 s; el «tic» del
  minimal, 48000) y el abierto en 64000 (≈0,36 s), con Nivel +9…+12. Son el sonido del
  módulo: seis cuadradas por un pasa-banda, no ruido filtrado. Su espectro tiene mucho clic
  de banda ancha, así que el centroide del cerrado queda en 3,5–5,6 kHz y el del abierto en
  7–7,8 kHz (los «oscuros» y «graves», a propósito, en 2,3–3,5 kHz).
- **Volumen del kit** con la prueba de `validar.mjs`: −20 LUFS donde el pico lo permite; en
  los kits de 909 (bombo con clic y aro coincidiendo en la prueba) el pico manda y se quedan
  en −21,1…−21,4 LUFS con el pico en −1,6 dBFS.
- **Lo que mide la medida**: el f0 de los bombos sigue la afinación (909 BD: 50 Hz pedidos →
  50,1 medidos; 46 → 46,3; 54 → 54,4; 808 BD con Frecuencia 26000 → 51,5 Hz al principio y
  49,7 a los 0,2 s, la deriva hacia abajo del puente en T); los toms de 808 caen donde dice su
  Tono (90 → 90,1 Hz; 140 → 140,2; 260 → 260,6).

## Fuentes

Las mismas que FMDrums (ver `fmdrums.notas.md`), y en particular:
- Peaks, generadores de batería (Frecuencia, Punch/Tone, Tone/Snappy, Decay; en el tambor FM,
  Color a la izquierda = distorsión «para bombos a lo 909», a la derecha = ruido «para cajas»):
  https://pichenette.readthedocs.io/en/latest/modules/peaks/manual/
- 808 BD: https://arxiv.org/html/2502.07524v1 · Synth Secrets bombos:
  https://csclub.uwaterloo.ca/~pbarfuss/bassdrumsynth.html
- Palmas (ráfagas a ~10–11 ms, banda en ~1–1,1 kHz): https://www.kvraudio.com/forum/viewtopic.php?p=8606994
- Claves y cencerro: https://www.soundonsound.com/techniques/synthesizing-cowbells-claves
- Detroit / Chicago / electro / boom bap / rumble: los «Beat Dissected» de Attack Magazine,
  MusicRadar, RouteNote y Bonedo citados en `fmdrums.notas.md`.

## Kit a kit

**808 de manual** (Clásicas) — La 808 con sus mandos en el punto de fábrica: bombo 808 de
Peaks a ~50 Hz con Decay 46000 (≈2,5 s hasta −40 dB), rimshot (cuadrada a 1,75 kHz, 28 ms),
caja 808 (Frecuencia alta, ~205 Hz medido), palmas de TRES ráfagas a 10 ms por banda en
1 kHz con cola de 0,22 s (la receta de la 808), platillo, toms en 90 y 140 Hz, conga en
260 Hz, claves (tambor FM de caja a tope, seno puro de ~2 kHz, 60 ms) y un bombo largo de
3,5 s en el 44. −20,1 LUFS.

**909 de Chicago** (House) — Bombo 909 nativo: acaba en 50 Hz, barrido ×6, 0,45 s y Clic 55 %;
rimshot de 909; caja de Peaks con Snappy alto; palmas de CUATRO ráfagas a 8 ms en 1,25 kHz y
0,3 s de cola (la de la 909); ride con campana; charles con choke; toms y conga; bombo corto
de 55 Hz en el 44 y una caja a la deriva de reserva. −21,1 LUFS.

**Túnel de techno** (Techno) — Bombo 909 grave (46 Hz, 0,6 s), sub 808 de 3,5 s a 43 Hz en el
44, caja oscura (Frecuencia y Color bajos: centroide 1,5 kHz), palmas de sala (cuatro ráfagas
a 15 ms, 0,6 s), ride más oscuro, «retumbo» (tambor FM grave con el Color a la izquierda:
distorsión que crece mientras cae, el rumble), tom FM, metal FM (Cantidad FM y ruido altos) y
una caja a la deriva. −21,1 LUFS.

**Minimal de madera** (Techno) — Bombo 909 corto (54 Hz, 0,22 s, barrido ×3), aro brillante
(2,4 kHz, 18 ms), caja seca, palmas de dos ráfagas a 5 ms y 80 ms de cola, bloque de madera
(tambor FM de caja sin FM a 690 Hz), conga, charles «tic» con algo de azar en altura y caída,
un bombo vivo (Randomised BD: cada golpe varía), una gota FM, un clic de caja y claves.
−21,1 LUFS.

**Electro de robot** (Electro) — Bombo 808 con más Punch (arranca en 62 Hz y cae a 57),
caja con bordonera (Snappy 60000), palmas de cuatro a 11 ms, platillo, TRES toms (100, 150 y
220 Hz: los rellenos del electro), bombo largo en el 44 y un zap (tambor FM de caja con la
Cantidad FM a tope). −20,0 LUFS.

**Boom bap de sótano** (Hip hop) — Bombo 808 corto con Punch alto (arranque a 64 Hz: más
pegada que boom), golpe de aro grave, caja gruesa (Frecuencia y Color bajos, centroide
1,7 kHz), palmas abiertas, charles oscuros (Frecuencia del filtro baja), 808 largo de 3,5 s a
41 Hz en el 44, un bombo vivo, caja fantasma (para las notas flojas) y una caja con mucho
Snappy que hace de palmas. −20,0 LUFS.

**Fábrica FM** (Industrial) — Bombo de fábrica: tambor FM grave con el Color a cero
(distorsión máxima): el golpe CRECE mientras cae (la envolvente medida sube de −23 a −18 dB
en 0,3 s y corta), ancho de banda de 30 Hz a 6 kHz. Caja de chapa (FM de caja con ruido),
nave de palmas (seis ráfagas a 30 ms y 0,9 s de cola), chapa (ride ÷1,5 con mucha campana),
tubo, charles rotos (filtro alto y mucho azar), bombo de martillo (909 con Clic 100 % y
barrido ×10), pistón y chatarra (Randomised con mucho azar), yunque FM. −21,4 LUFS.

**Deriva aleatoria** (Experimentales) — Los modelos aleatorios de Dead Man's Catch con el azar
alto: bombo y caja que derivan de afinación golpe a golpe, charles con la altura y la caída
muy aleatorias (un golpe medido duró 0,36 s y el siguiente 0,14 s: es lo que se busca), nube
de palmas (seis ráfagas a 28 ms en 2 kHz, 1 s), plato oscuro con campana, gruñido FM
distorsionado, dos zaps, metal FM y un bombo FM sucio. −20,0 LUFS.

**808 polvorienta** (Lo-fi) — La 808 con todo cerrado: el Color del bombo casi a cero, la caja
con Color 12000 (centroide 940 Hz), charles con el filtro abajo del todo (centroide 2,3 kHz
cerrado, 3,5 kHz abierto), palmas blandas en 700 Hz, plato lejano sin brillo, 808 largo, bombo
vivo, caja vieja y conga. −20,0 LUFS.

## Los charles, 7 dB menos (21-dic-2026)

Estos kits se nivelaron el 9-oct-2026, con el motor sin compensar: a los charles de Peaks,
que salen muy flojos, les hacía falta un `niv` de +4 a +12. Dos días después (`d7960fd`) el
motor ganó `gan: 7` en esos dos modelos (7 y 8) y nadie tocó los kits: sonaban compensados
dos veces, con el pico del charles cerrado en +4 y +5 dBFS. Ahora su `niv` lleva 7 dB menos en
los nueve kits, que vuelven a su pico de diseño (−1,4 a −3,7 dBFS) y a −17,7…−21,4 LUFS. Si se
rehacen con `trabajo/drums/gen_pkd.py`, hay que restar esos 7 dB a los pads de `mod` 7 y 8.

## Lo que no se hizo

- Kit «Acústicas»: con estos trece modelos (dos tercios de caja de ritmos analógica) una
  batería acústica sería un disfraz; no se hizo. Sí está en FMDrums, aproximada y dicha.
- No hay cencerro: ninguno de los trece modelos hace las dos cuadradas de la 808, y el
  tambor FM no da un timbre de cencerro creíble.
