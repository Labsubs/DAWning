# Muestras E12 en la ROM de la Machinedrum SPS-1UW (OS 1.63): hallazgos

**Respuesta corta: sí se pueden extraer.** Las 16 muestras E12, y 5 muestras más de capa, están
en la imagen de 8 MiB. Van comprimidas dentro del contenedor del OS, en la sección del DSP A,
como PCM de 12 bits con signo a 44,1 kHz, con dos muestras por palabra de 24 bits.
`e12_extraer.js` las saca en el navegador en unos 120–200 ms, a partir del `.bin` del usuario.

## Dónde están

| capa | detalle |
|---|---|
| imagen 8 MiB | contenedor del OS desde **0x4000**: 5 secciones `[u32 tamaño BE][u32 suma de bytes BE][flujo]`, en 0x4000, 0x2C1F0, 0xBBAC2, 0xC545C (hay 4 bytes de hueco antes) y 0xD761D |
| compresión | LZ77 tipo aPLib de Elektron (sesgo 767, gamma 2 = repetir desplazamiento, +1 si desplazamiento > 3328). **Sin marca de fin**: hay que tolerar el fin de entrada (`allow_trunc = 1`, como hace la herramienta) |
| sección 1 (DSP A) | 587.978 → 750.369 bytes, idéntica byte a byte a `section_1_DSP.bin` de la herramienta |
| formato DSP | palabras de 24 bits little-endian. 4 palabras de cabecera y luego registros `[espacio 0=P/1=X/2=Y][dirección][n][n palabras]`: son 135 registros |
| muestras | 21 registros de memoria **P externa entre 0x103DBA y 0x13516D**. Cada uno va seguido de una **guarda de 153 palabras a cero** en la dirección contigua (así los reconoce el extractor) |
| codificación | cada palabra = `[12 bits altos][12 bits bajos]`, los dos en complemento a 2. Va primero la muestra alta. Se escala con /2048 |
| frecuencia | **44.100 Hz**. Con PTCH = 64 suenan a velocidad 1:1 (el desfase es constante en toda la muestra para CP, CB, SD, RS…) |
| índice | no hay tabla de nombres en los datos. El orden de los bloques (casi alfabético) se identificó contra el oráculo y va fijo en `ORDEN_163`. El extractor avisa si el número o el largo de los bloques no coincide con el OS 1.63 |

Orden de los bloques y largo en muestras (= 2 × palabras):

| # | dir P | muestras | ms | qué es |
|---|---|---|---|---|
| 0 | 0x103DBA | 8398 | 190 | **E12-BR** |
| 1 | 0x104EBA | 7960 | 180 | **E12-CP** |
| 2 | 0x105EDF | 5832 | 132 | **E12-CB** |
| 3 | 0x106ADC | 57286 | 1299 | **E12-CC** |
| 4 | 0x10DB58 | 12208 | 277 | **E12-CH** |
| 5 | 0x10F3C9 | 2482 | 56 | E12-BC con P4 (BC) = 0 |
| 6 | 0x10F93B | 3202 | 73 | **E12-BC** (BC = 127, de fábrica) |
| 7 | 0x110015 | 11000 | 249 | **E12-BD** |
| 8 | 0x11162A | 32498 | 737 | **E12-OH** |
| 9 | 0x11563C | 54300 | 1231 | E12-RC con P4 (BELL) = 127 |
| 10 | 0x11C0E3 | 53042 | 1203 | **E12-RC** |
| 11 | 0x122915 | 4568 | 104 | **E12-RS** |
| 12 | 0x12329A | 32876 | 745 | E12-SD con P4 (RING) = 127; E12-RS con RATL = 127 lo suma |
| 13 | 0x127369 | 2224 | 50 | E12-SH con P4 (SLEW) = 0 |
| 14 | 0x12785A | 4078 | 92 | **E12-SH** (SLEW = 127, de fábrica) |
| 15 | 0x1280EA | 15202 | 345 | **E12-SD** |
| 16 | 0x129F34 | 7884 | 179 | **E12-TA** |
| 17 | 0x12AF33 | 11880 | 269 | **E12-HT** |
| 18 | 0x12C700 | 13994 | 317 | **E12-LT** |
| 19 | 0x12E2EE | 43750 | 992 | **E12-TR** |
| 20 | 0x1338FA | 12518 | 284 | E12-BR con P4 (REAL) = 127 |

Todas están normalizadas a pico ±1 (el código 12 bits llega a ±2047).

## Cómo se comprobó (oráculo, canal L, 44,1 kHz)

1. Primero busqué de forma ciega. Comparé el arranque de cada render `ref_e12/*_ptch_064.wav`
   (2048 puntos) con los 21 bloques decodificados, a varias relaciones de remuestreo.
   Cada una de las 16 máquinas da un único bloque con correlación de 0,79 a 0,99, siempre a
   relación 1:1 y con desfase constante. El segundo candidato queda en 0,29–0,69.
2. Después rendericé un juego neutro con `md_oracle`, guardado en `tmp/ref/`: PTCH 64,
   DEC 127, HP 0 y P4 0. Para OH, SH y BC usé P4 = 127, porque con 0 el OH se corta a 25 ms
   y SH y BC cambian de muestra. Resultados:
   * **Correlación por ventanas de 512 puntos** (`e12_probar.mjs`, mediana ponderada por
     energía): HT 0,996 · RS 0,995 · LT 0,993 · CB 0,984 · CP 0,979 · BC 0,970 · CC 0,967 ·
     OH 0,965 · RC 0,960 · BD 0,959 · TA 0,948 · SH 0,946 · CH 0,945 · TR 0,942 · SD 0,933 ·
     BR 0,902.
   * **Con un FIR lineal fijo de 97 coeficientes** (muestra → oráculo, mínimos cuadrados),
     la SNR es la siguiente: TA 37,8 dB · CB 36,3 · SH 35,1 · CP 32,2 · TR 27,3 · CC 25,1 ·
     RC 25,1 · BC 24,4 · RS 24,1 · OH 23,0 · SD 21,5 · CH 18,1 · HT 14,8 · BR 14,3 · LT 10,6 ·
     BD 6,4. Lo que falta para llegar a 1,0 es casi todo filtrado del propio motor, no error
     de la muestra. Ese filtrado es parecido en todas: unos −3 dB a 8 kHz, −5 dB a 10 kHz y
     −7 a −8 dB a 12 kHz, con algo de corte en graves.
   * **BD, HT y LT** están aceleradas al principio respecto a la muestra: el oráculo va 30–60
     muestras por delante en los primeros ~1000 puntos. Después la relación es 1:1 con
     r = 0,997–1,000 en régimen. Es un barrido de tono del motor al ataque, no otra
     frecuencia de muestreo. El BD además tiene modulación, y SNAP/SPLN cambian el resultado.
     Por eso su correlación de arranque baja (0,82–0,88).
3. **Capas.** Ajusté `oráculo ≈ g₁·base + g₂·alternativa` con P4 a 0/64/127. SD RING,
   RC BELL, BR REAL, BC y SH SLEW hacen un **fundido lineal** entre las dos muestras: con 64
   salen ≈ 0,5/0,5. RS RATL no hace nada a 64; a 127 suma el bloque 12 a −6 dB. Sólo medí
   esos valores.
4. `e12_probar.mjs` compara contra `ref_e12` y, si existe, contra `tmp/ref`. El peor caso es
   E12-CH con r 0,847 contra `ref_e12`, porque allí tiene HP = 48. En neutro da 0,945.

## Resto de la imagen de 8 MiB (fuera del contenedor)

* **0x000000–0x004000**: cargador de arranque (ColdFire).
* **0x100000–0x1FF578**: un banco de **32 muestras de 16 bits big-endian**, con cabecera `ABCD 0020`.
  Cada entrada lleva 24 bytes: `1A idx | 0010 | periodo en ns | largo | lazo inicio | lazo fin`
  (los valores de 32 bits van como palabra baja + palabra alta) `| 007F/0000 | 8000`. Los
  periodos son 22676 ns = 44,1 kHz, 31250 ns = 32 kHz, 45351 ns = 22,05 kHz, 44444 = 22,5 kHz y
  90703 = 11,025 kHz. **No son las E12**. Comparé los 21 bloques E12, limpios, con estas 32 muestras pasadas
  a 44,1 kHz. Ninguna coincide con el arranque de una E12: los máximos (0,92 BD, 0,88 toms) son
  sonidos graves y tonales parecidos que caen a mitad de otra muestra, no la misma grabación. Casi seguro es el juego de muestras UW de fábrica, el que el OS copia a la memoria
  UW al «PREPARING FLASH». Podría servir para las máquinas ROM.
* **0x200000–0x7A0000**: un byte `7A` al principio de cada sector de 64 KiB y el resto en FF.
  Son las marcas de los sectores UW, vacíos.
* **0x7A0000–0x7C0000**: una tabla de 65.536 entradas u16 que pasa de 16 bits con signo a 12 bits
  en binario desplazado (`2048 + x>>4`). Es la conversión de muestras UW a 12 bits.

## Qué no se pudo o queda abierto

* No hay índice de nombres en la ROM. La asignación bloque → máquina está verificada sólo para el
  OS 1.63. Con otra versión el extractor saca igualmente los bloques y avisa, pero los nombres
  quedan sin verificar.
* El motor añade cosas que no están en la muestra y que SPSDrums tiene que modelar: el barrido de
  tono de BD/HT/LT, el filtrado de salida, DEC, HP/HPQ, STOP y RATL. No desensamblé el DSP para
  sacarlos, sólo los medí.
* La ley de PTCH y el resto de mandos están medidos en la segunda parte: ver
  `/home/claude/sps/NOTAS_e12.md`.

## Archivos

* `e12_extraer.js`: `spsE12Extraer(u8) → { sr: 44100, muestras: {'E12-BD': Float32Array, …},
  extras: {'E12-SD/RING': …}, bloques, avisos }`. JS puro, funciona en navegador y en node.
  `spsE12Extraer.mapaSPS(res)` da el mapa `SPS_E12` que espera `maq_e12.js`
  (`{ 'E12-BD': { m, x }, … }`).
  El descompresor es un port de `ap_depack` de elektron-firmware-tool (MIT, citado). No lleva
  datos de la ROM.
* `e12_probar.mjs`: `node e12_probar.mjs <rom.bin> [ref_e12] [--wav carpeta]`.
* `tmp/`: scripts de análisis en Python (leen la ROM en su sitio) y `tmp/ref/`, con renders del
  oráculo. No se escribió ninguna muestra extraída a disco.
* `out_e12/`: los renders de `e12_evaluar.py`. Están aquí, y no en `sps/`, porque llevan
  dentro las muestras.
