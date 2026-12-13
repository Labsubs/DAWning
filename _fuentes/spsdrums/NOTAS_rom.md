# SPSDrums · familia ROM (ROM-01 … ROM-32, las muestras UW de fábrica)

Archivos:

- `maq_rom.js`: ROM-01 … ROM-32 (un mismo motor) y `GND--`.
- `/home/claude/e12/uw_extraer.js`: el extractor del banco UW.
- Herramientas con mi prefijo:
  - `rom_render.mjs`: como `e12_render.mjs`; rellena `SPS_UW` en memoria.
  - `rom_evaluar.py`: la vara de `evaluar.py`; las salidas van a `/tmp/sps_rom_out/` (llevan dentro las muestras: ni a `sps/` ni a `/home`).
  - `rom_cpu.mjs`: la CPU.
  - `rom_uw.py` y `rom_*.py`: análisis.

Las referencias del oráculo están en `/home/claude/oracle/ref_rom/`. Las genera
`/home/claude/oracle/gen_rom.py` en ocho lotes, `a` … `h`; los registros son
`_lote_X.txt`, `.log` y `.err`. En total son 491 golpes, todos a **VOL 40** (por
debajo del compresor de salida del oráculo). Han costado 1436 s de render más 7
arranques de 20 s: unos 26 min de proceso, 14 min de reloj con dos procesos.

Todo está medido en el oráculo. No he leído ni copiado nada del firmware, del DSP ni
de Gearmulator.

## Las muestras

Las muestras están en la imagen a partir de **0x100000**: `ABCD 0020` y luego 32
entradas, cada una con una cabecera de 24 bytes y los datos en 16 bits con signo,
big-endian. `uw_extraer.js` hace lo siguiente:

- Comprueba la marca, la cabecera de cada entrada (`1A idx 0010`), los límites y la
  bandera de bucle.
- Redondea la frecuencia: 22 676 ns → 44 100.
- Lee los nombres (BD01 … ONE2) del programa del ColdFire. Es la sección 0 del
  contenedor del OS, descomprimida con `spsE12Extraer.descomprimir`. Elegí no
  duplicar el port de aPLib (MIT): DAWning ya carga `e12_extraer.js` para las E12.
  Si no está, los nombres quedan como `ROM-01`… y se añade un aviso.

No lleva ningún dato de la ROM. Tarda unos 70 ms.

- **ROM-n toca la muestra n−1.** Lo confirmé en las 32:
  - con STRT 64, el oráculo cae en la posición esperada de esa muestra, con
    correlación 0,93–1,00 (con la polaridad buena, ver abajo);
  - el golpe de fábrica da NOTA 0,1–2,6.
- **16 bits, no 12.** La tabla de 0x7A0000 (16 → 12 bits) existe, pero la MD **no**
  la aplica al tocar.
  - En la cola de ROM-03 (−45 dB), las muestras truncadas a 12 bits meten un suelo de
    ruido que la MD no tiene: ESPb 6,4 frente a 0,7, y SNR en la cola 35,9 frente a
    37,1 dB.
  - En los barridos de PTCH de ROM-01, los 16 bits ganan 0,6–1,0 de NOTA.
  - El extractor devuelve `x/32768`; `{ bits12: true }` da la versión truncada para
    comparar.

## Resultado

NOTA = ENV + ESPa + ESPb (menos es mejor). La de las E12 fue 8,7.

| juego | casos | NOTA media por caso |
|---|---|---|
| fábrica de las 32 (lote `a`) | 31 (+1 anómalo) | **0,6** |
| barridos desde fábrica de las 7 representativas (lotes `f`, `g`: cada mando a 0/32/64/96/127, HOLD×DEC, STRT×END, RTIM con redoble) | 285 | **4,5** |
| todo `ref_rom` (los 8 lotes) | 487 (+4 anómalos) | **3,8** (media por máquina **1,7**) |

La primera versión ya tenía polaridad, nivel, PTCH, DEC, HOLD infinito, STRT/END
lineal y corte seco en END. Con ella, los lotes `f`+`g` daban **10,1** por caso; ahora
dan 4,5.

NOTA por máquina con todo `ref_rom` (entre paréntesis, el número de casos):

| 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 5,7 (76) | 0,6 (2) | 0,5 (3) | 0,2 (2) | 4,5 (55) | 0,8 (2) | 0,2 (2) | 0,8 (2) | 0,6 (2) | 0,5 (1) | 10,8 (2) | 0,2 (2) | 1,3 (2) | 0,2 (2) | 1,6 (2) | 0,2 (2) |

| 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3,8 (58) | 0,4 (2) | 0,4 (4) | 3,1 (46) | 0,3 (4) | 0,7 (6) | 0,2 (2) | 0,3 (2) | 0,3 (2) | 3,0 (96) | 0,4 (2) | 0,7 (3) | 2,8 (43) | 1,0 (2) | 0,8 (2) | 6,2 (54) |

Las máquinas con 1–4 casos sólo tienen el golpe de fábrica y STRT 64. Las siete
representativas, sólo con los barridos (`f`+`g`):

| ROM-01 | ROM-05 | ROM-17 | ROM-20 | ROM-26 | ROM-29 | ROM-32 |
|---|---|---|---|---|---|---|
| 7,5 | 5,6 | 3,6 | 3,6 | 3,0 | 3,0 | 6,3 |

**Casi todo lo que queda es ESPb sobre colas a −80…−110 dB.** Pasa en los golpes que
acaban pronto: END bajo, STRT alto, DEC 0, PTCH alto en las muestras cortas, y BD01
(0,14 s). En ESPb (80–600 ms), la MD deja dos cosas:

- un residuo de continua de ±1 LSB de 12 bits, que se suelta 0,1–0,4 s después del
  final y sale como un golpecito por el paso alto de salida, unas veces hacia arriba
  y otras hacia abajo;
- su suelo de 24 bits.

Nosotros ya estamos callados. Es lo mismo que vieron las E12. Por eso ROM-11 da
10,8: su STRT 64 deja 25 ms de charles y luego sólo la cola.

**CPU** (`rom_cpu.mjs`, sin vm, 48 kHz):

- Una voz va de ×620 a ×1430 tiempo real. Lo más caro es PTCH 127 con BRR (4 muestras
  de origen por muestra de salida) y el redoble sin fin a RTIM 16.
- **16 voces solapadas a la vez: ×57 tiempo real** (×64 a 44,1 kHz).

## Las leyes medidas

| mando | ley | dónde se midió |
|---|---|---|
| (nivel) | salida = **−0,370** × muestra (polaridad invertida: correlación −1,000); 0,365–0,379 en las 32 | fábrica de las 32 |
| (velocidad de lectura) | paso = (sr_muestra/sr)·2^(st/12): a PTCH 64 cada muestra suena a su frecuencia (±1 centésima) | ROM-01/05/17/29/32 |
| **PTCH** | simétrico: **1/3 de semitono por paso hasta ±32** (±10,66 st) y luego más deprisa (0,38–0,43 st/paso) hasta ±24 st. Nudos: 0, 2,66, 5,30, 8,02, 10,66, 13,73, 17,11, 20,59, 24 st cada 8 pasos | 23 valores en ROM-01 y ROM-05, ±0,02 st |
| **DEC** | caída exponencial en tiempo (igual a PTCH 32/64/96); log2(dB/s) = 13,494 − 0,0902·DEC desde 16 (DEC 64: 213 dB/s, 96: 28,5, 120: 6,3); por debajo se aplana (0: 8100 dB/s, 8: 5950). **DEC 127 no cae** | ROM-26 con HOLD 0, 17 valores |
| **HOLD** | tiempo a nivel pleno antes de que empiece DEC, lineal y fijo en tiempo: **ROM-01…24: 14,98 ms/paso; ROM-25…32: 29,96 ms/paso** (error < 0,2 %). **HOLD 127 no es infinito**: 1,90 s y 3,80 s (con DEC 127 sí suena sin fin) | ROM-26 (8…126), ROM-20/22 (16/32/64), ROM-05/17/29/32 |
| HOLD×DEC | primero HOLD y luego DEC (HOLD 32 + DEC 64: cae a 958 ms a 213 dB/s) | ROM-26, 9 combinaciones |
| **BRR** | lo leído (ya interpolado) se redondea a pasos de 1/N; log2 N = 8,73 (BRR 16), 6,83 (32), 4,40 (64), 2,64 (96), 1,63 (127), interpolado | ROM-26 (9 valores), ROM-32 (ruido hasta 16 kHz: va después de interpolar) |
| **STRT / END** | fracción del largo (de `le+1` si hay bucle). **ROM-01…24: (v/128)²; ROM-25…32: v/128**. END 127 = hasta el final; **END < STRT = al revés**, de STRT a END. Arranca 3 muestras de origen dentro | STRT 64 en las 32; STRT 16…127 en ROM-17/19/20/21/26/29/32; END en ROM-17/26/32 |
| (final) | al llegar a END la MD no corta: **apaga en exponencial a 3260 dB/s** (−60 dB en 18 ms) mientras sigue leyendo. Con STRT = END suena un golpecito de ~15 ms | ROM-26 END 32/64, ROM-32, ROM-17 |
| **RTRG** | número total de golpes: 0 y 1 = uno; 2…126 = ese número; 127 = sin fin. Cada golpe vuelve a STRT; **la envolvente (HOLD y DEC) no se reinicia** | ROM-01 (1/2/4/8/16/127), con DEC 64 y HOLD 2+DEC 48 |
| **RTIM** | separación en muestras a 44,1 kHz: 20,66·RTIM hasta 32 (661) y luego se dobla cada 31,7 pasos (64: 1333,3 = 30,2 ms; 96: 2687; 127: 5292 = 120 ms); igual en las dos generaciones; no va en bloques de 32. RTIM 0 = un golpe | ROM-01, ROM-05, ROM-29 |
| bucle | ROM-20, 22, 26 y 28; periodo `le + 1 − ls` (**le incluido**; con `le − ls` se desfasa 30 muestras en 1,5 s); sigue sonando con HOLD 127 hasta que caduca el HOLD | ROM-20/22/26/28 a 3 y 5 s |
| interpolación | núcleo de 6 puntos en la muestra de origen (sinc con corte 0,85 del Nyquist, ventana de Hann ±3), por una línea de retardo; a 44,1 kHz/PTCH 64 la MD pasa la muestra por un FIR fijo (0,649 · 0,353 · −0,009 · 0,033 y −0,014 adelantado) | mínimos cuadrados: SNR 40–50 dB del núcleo libre; el sinc fijo da 31–45 dB |

**Las dos generaciones** son un hallazgo que no esperaba. ROM-01…24 y ROM-25…32
tienen leyes distintas de STRT/END (cuadrática o lineal) y de HOLD (paso de 15 ms o de
30 ms). No depende de la frecuencia, del largo ni del bucle de la muestra; sólo del
número de máquina. Lo comprobé con STRT 64 en las 32 y con HOLD en tres de cada
grupo.

**Qué responde en marcha** (se lee en cada bloque): PTCH, DEC, HOLD, BRR y RTIM. Sólo
al disparar: STRT, END y RTRG.

## Qué hace cada mando (para la guía de usuario)

Las 32 máquinas comparten los mandos. Lo que cambia es la muestra:

- 01–04 BD01–04
- 05–09 SD01–05
- 10 TOM1
- 11 HH01, 12 OH01
- 13 SYMF, 14 ATAK, 15 SCRM, 16 WHIP, 17 CARS, 18 MOTR
- 19 ABAS, 20 FSYN, 21 DEEP, 22 LEAD, 23 EBAS
- 24–25 CHD1–2, 26 CHOR, 27 STRG, 28 DLP1
- 29 SCRT, 30 HUUH, 31 CMON, 32 ONE2

Los nombres los lee el extractor.

- **PTCH**: la afinación. 64 es la grabación tal cual. Cerca del centro va a tercios
  de semitono (3 pasos = 1 semitono) y en los extremos llega a ±2 octavas.
- **DEC**: lo rápido que se apaga el sonido una vez acabado HOLD. 127 = no se apaga
  nunca; 64 ≈ −60 dB en 0,3 s; 0 = un chasquido.
- **HOLD**: cuánto suena a pleno volumen antes de empezar a apagarse. Cada paso son
  15 ms (30 ms de la ROM-25 a la ROM-32). En 127 son 1,9 s (o 3,8 s). Con DEC 127 el
  sonido no se apaga nunca, y los que tienen bucle suenan sin fin.
- **BRR**: reduce los bits. Con poco ya ensucia el sonido; con 127 quedan unos 7
  escalones de volumen.
- **STRT**: por dónde empieza la muestra. En la ROM-01…24 el recorrido es más fino al
  principio (64 = un cuarto de la muestra); en la ROM-25…32 es parejo (64 = la mitad).
- **END**: dónde acaba, con un desvanecido de 18 ms. Si END queda antes que STRT, la
  muestra suena **al revés**.
- **RTRG**: cuántas veces suena el golpe seguido, en redoble. 127 es sin fin. Cada
  golpe vuelve a empezar en STRT y el volumen sigue cayendo como si nada.
- **RTIM**: la separación entre golpes del redoble: 64 = 30 ms, 127 = 120 ms y 16 =
  7,5 ms (un zumbido).

## Simplificado o no conseguido (dicho claro)

- **El residuo de −80 dB tras el final** (ver arriba) no lo reproduzco. No sé
  predecir cuándo ni hacia dónde salta. Es casi toda la NOTA que queda.
- **El núcleo de interpolación** es un sinc fijo y no el de la MD:
  - Con el núcleo libre, los mínimos cuadrados dan 40–50 dB; el sinc da 31–45 dB.
  - A 1:1 sí uso el FIR medido.
  - Por encima de ×1 (PTCH > 64 en las de 44,1 kHz) el aliasing de la MD no es
    exactamente el nuestro.
  - En ROM-05 (32 kHz) la MD corta a ~12,5 kHz, más bajo que el núcleo. Esto pasa en
    4 de las 11 muestras de 32 kHz y debe de venir de la propia muestra.
- **El redisparo**:
  - Entra por la línea de retardo: el salto sale suavizado, como en la MD, pero
    llega ~3 muestras de origen tarde.
  - Probé un salto inmediato suavizado a la salida y daba peor NOTA (3,6 frente a
    3,3 en los 68 casos de redoble).
- **BRR**:
  - La cuantización real deja escalones de ~1/3 a 127, contados a ojo. La potencia del
    error pide algo más fino (N 3,6 frente a 3,1).
  - La tabla está ajustada a la NOTA en los 42 casos de BRR.
  - No he medido si BRR va antes o después de la envolvente (aquí, antes del nivel y
    de DEC).
- **El arranque**:
  - La MD empieza 3 muestras de origen dentro de la muestra.
  - En BD01 se pierde así el primer chasquido, igual que en la MD.
  - La fase del primer redisparo es fija.
- **Cuatro golpes del oráculo son anómalos** y van aparte en las medias:
  - ROM-10 con DEC 64 (fábrica y STRT 16) se salta los primeros ~2740 puntos de la
    muestra. Con DEC 127 suena entera.
  - ROM-01 a PTCH 48 arranca en el 25 % de la muestra (a 44 y 52 no lo hace).
  - ROM-17 con RTRG 96 da dos golpes en vez de redoblar (con 64 y 127 sí redobla).
  - Parecen fallos de la emulación (¿de la flash UW?) y no los imito. Con ellos, NOTA
    34,5 / 31,0 / 35,0 / 43,9.
- **Sin medir**:
  - END con bucle (aquí, un END < 127 desactiva el bucle).
  - STRT dentro del bucle.
  - BRR antes o después de DEC.
  - El paso alto/EQ de pista combinados con estas máquinas (eso es de `pista.js`).

## Para integrar

- **Hilo principal.** Al cargar el `.bin`, hacer
  `r = spsUwExtraer(u8)` y enviar `port.postMessage({ t: 'uw', m: r.muestras })`.
  Para la interfaz: `r.nombres` (BD01…) y `r.avisos`. Ver la sección `SPS_UW` de
  `API.md`.
- **Procesador.** Al recibir el mensaje: `for (id in m) SPS_UW.set(id, m[id])`.
- **Paso alto de salida.** Va detrás, como en el resto (`spsHpSal`). Las máquinas no
  lo llevan.
- **Comprobación.** `python3 integrar.py /tmp/x.html` pasa: 74 máquinas y ningún
  aviso. Sin ROM, las 32 callan.
- **Helpers que quizá convenga compartir.** El núcleo polifásico `SPS_ROM_KT`, con su
  línea de retardo, valdría para cualquier lector de muestras (también para las E12 y
  las RAM).
