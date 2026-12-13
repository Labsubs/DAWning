# SPSDrums · familia TRX (segunda tanda): CP, CB, CH, OH, CY, MA

Archivo: `maq_trx_b.js`. Todo medido en el oráculo (`ref/` y 300 renders propios en
`/home/claude/oracle/extra_trx_b/`, con su lote y su registro). Nada de firmware ni de
Gearmulator. Las constantes finas (Q, niveles, cortes) están en la tabla `TRXB_K`, una
línea por máquina, y se afinaron con `trx_b_opt.py` (descenso por coordenadas sobre la
NOTA de `evaluar.py`). Las LEYES de los mandos (tiempos, frecuencias) son las medidas y
están escritas en el código.

## Resultado

| máquina | NOTA inicial (versión ingenua) | NOTA final | ×tiempo real (node, sin vm, 1 voz) |
|---|---|---|---|
| TRX-CP | 81,3 | **12,4** | ×520 |
| TRX-CB | 60,4 | **20,7** | ×650 |
| TRX-CH | 48,5 | **12,3** | ×250 |
| TRX-OH | 64,2 | **8,9** | ×300 |
| TRX-CY | 94,4 | **15,5** | ×330 |
| TRX-MA | 52,2 | **16,0** | ×1100 |
| media | 66,8 | **14,3** | |

`evaluar.py` mide ×41 porque corre dentro de `vm` (las búsquedas de globales en un
contexto vm cuestan ~10×) y escribe WAV; `trx_b_cpu.mjs` mide el cálculo solo.

## TRX-CP · palmas

Qué hace cada mando (lo que se oye):
- **CLPY**: cuánto destacan las primeras palmadas frente a la última. Poco efecto.
- **TONE**: color del chasquido: sube un poco el pico agudo (6,3 → 8 kHz).
- **HARD**: dureza: con 0 la palmada es apagada (pico hacia 3 kHz) y más floja (−11 dB);
  con 127, brillante (pico hacia 7 kHz) y saturada.
- **RICH**: largo de cada palmada: con 0 son golpes secos; con 127 se funden en un
  «shhh» largo.
- **RATE**: separación entre las cuatro palmadas (de pegadas a 62 ms de punta a punta).
- **ROOM**: cantidad de «sala» (cola de ruido de banda estrecha).
- **RSIZ**: largo de la sala (T60 de 0,13 a 0,55 s).
- **RTUN**: afinación de la sala (de ~500 Hz a ~3,6 kHz).

Leyes medidas:
- Siempre 4 ráfagas, en t = [0; 0,33; 0,72; 1]·T, T = 0,473·RATE + 1,5 ms. CLPY no
  mueve los tiempos.
- Caída de cada ráfaga: 4·2^(−RICH/32) dB/ms (RICH 0: 4; 32: 1,9; 64: 0,9; 96: 0,4).
- CLPY (sin solapes, RICH 0): 1.ª ráfaga +5 → +9 dB y 2.ª/3.ª 0 → +5 dB sobre la 4.ª.
- Saturación de salida: los picos se aplastan a ≈0,105 en la escala del oráculo.
- Sala: arranca con el golpe; T60 = 0,132·2^(RSIZ/62) s; nivel ∝ ROOM;
  frecuencia ≈ 504·2^(RTUN/44,8) Hz (0: 504, 16: 692, 40: 1068, 64: 1345, 96: 2397,
  127: 3592). Espectro: sube ~10 dB/oct hasta el pico y cae ~28 dB en la octava de
  encima (modelado como paso banda muy ancho + paso bajo resonante).
- Todos los mandos responden en marcha (se leen en cada bloque).

Simplificado / no conseguido: el ruido tiene graves que en la MD salen de la
saturación de ráfagas solapadas; aquí van como ruido sin filtrar a −13 dB. La ley de
CLPY se rebajó (−1→+3 / 0→+3 dB) porque tras la saturación es lo que mejor cuadra.

## TRX-CB · cencerro

Mandos:
- **PTCH**: casi nada (±0,2 % / ±0,5 % de afinación en todo el recorrido; medido así).
- **DEC**: largo (de un «tic» a varios segundos). La caída es redondeada: aguanta y
  luego cae cada vez más deprisa.
- **ENH**: «cuerpo»: el sonido es más fuerte y redondo hacia el centro; en los
  extremos baja 6–8 dB.
- **DAMP**: apaga el segundo tono: con 64 o más queda casi un seno a 1117 Hz.
- **TONE**: equilibrio de los dos tonos: con 0 el batido es profundo (wah-wah a 65 Hz),
  con 127 casi desaparece.
- **BUMP**: sin efecto estable medible; aquí no hace nada.

Leyes medidas:
- A = cuadrada a 1116,9 Hz; B = cuadrada a 350,47 Hz de la que sólo se oyen los
  armónicos 3, 5, 9, 11, 13, 15 (1051,4 Hz bate con A a 65,5 Hz).
- Envolvente gaussiana: la caída en dB crece con t^1,6–2,2; a = exp(−(t/τ)²),
  τ ≈ 0,067·2^((DEC−64)/17,5) s.
- Suelo ancho a −45 dB del pico, de 30 Hz a 16 kHz: se explica con cuadradas
  INGENUAS (plegado de armónicos). Con polyBLEP la NOTA salía ~4 peor.
- Fases deterministas: golpes iguales dan la misma onda.

No conseguido: la estructura fina de ENH/TONE en los armónicos (varía de forma no
monótona y no la he reducido a una ley); DEC 0 (golpe de ~1 ms) y DEC 127 puntúan mal
(53 y 34). DEC 0 sobre todo por el residuo del paso alto de salida (ver «Rarezas»).

## TRX-CH / TRX-OH · charles cerrado y abierto

Mandos (iguales en los dos):
- **GAP**: largo de la cola final (cuanto más, más larga).
- **DEC**: cuánto aguanta antes de caer (meseta).
- **HPF**: inclina un poco el medio; efecto pequeño.
- **LPF**: brillo: mueve el pico agudo de ~3,6 a ~10 kHz.
- **MTAL**: metal contra ruido: con 0 más siseo, con 127 más tintineo.

Leyes medidas:
- Seis osciladores de pulso de frecuencia FIJA (ningún mando los mueve):
  386,85 · 432,35 · 512,85 · 551,2 · 760,35 · 848,1 Hz (los dos graves con armónicos
  pares: ciclo 0,35 y 0,42). Son los mismos en TRX-CY.
- Meseta con RAMPA LINEAL con signo: a = 1 − t/0,55 s. En el OH con DEC ≥ 96 la
  amplitud cruza por cero a 0,55 s y vuelve a subir con la fase invertida (hueco
  audible). Es de la MD, no un error.
- CH: meseta 2,6 + 1,455·DEC ms; cola T60 = 0,113·2^(GAP/62) s.
- OH: meseta 27 + 6·DEC ms; cola T60 = 0,118·2^(GAP/32,5) s.
- Repetido a VOL 40: idénticas formas (el compresor de salida del oráculo no afecta).
- Suelo de ruido ancho a −50/−55 dB bajo el golpe que cae más despacio que él
  (raíz de la envolvente). Bajó la NOTA del CH de 19 a 12.

## TRX-CY · platillo

Mandos:
- **RICH**: riqueza: con 0 domina un tono (386 Hz y sus armónicos) y suena más flojo;
  al subir entran los demás.
- **DEC**: largo (T60 de 1 s a 6,5 s).
- **TOP**: cantidad de banda alta (4–8 kHz).
- **TTUN**: afinación de la banda alta (sube su corte).
- **SIZE**: tamaño: con 0 se oyen los parciales graves (500–760 Hz); con 127 se los come.
- **PEAK**: resonancia de la banda alta.

Leyes medidas:
- Mismo banco de seis osciladores, oído casi entero: por debajo de ~380 Hz no hay nada.
- Caída exponencial: 0,0612 − 0,00041·DEC dB/ms (lineal en el mando). Igual a VOL 40.
- Golpe inicial más rápido (T60 ≈ 70 ms) encima de la cola (ajustado).

No conseguido: con RICH 127 la MD baja un poco de nivel frente a 96; aquí sube.

## TRX-MA · maracas

Mandos:
- **ATT**: tiempo de entrada (subida lineal).
- **SUS**: lo que dura la sacudida.
- **REV**: segunda sacudida («vuelta») tras un pequeño hueco.
- **DAMP**: poco: apaga un pelo el agudo.
- **RATL**: cascabeleo: con 0 sólo los granos (todo por encima de 2 kHz); al subir entra
  un fondo de ruido ancho con graves.
- **RTYP**: color del cascabeleo; efecto pequeño (aquí casi nada, ver abajo).
- **TONE**: brillo de los granos.
- **HARD**: dureza del grano: con 0 se apaga el agudo.

Leyes medidas:
- Fin del sonido a 16 + 1,4·(ATT+SUS) ms (ATT y SUS suman igual); corte seco.
- Subida lineal en amplitud durante 1,4·ATT ms.
- REV alarga 1,45·REV ms (fin = 106 + 1,45·REV con ATT=SUS=32).
- Granos: chasquidos de pocos ciclos a ~9 kHz, ~1200–1700/s, iguales con cualquier RATL.

No conseguido: RTYP (sus cambios medidos son pequeños e irregulares; el ajuste lo
dejó casi neutro). |PICO| alto (5,8 dB): los granos de la MD tienen más cresta.

## Rarezas de la MD y del oráculo (para quien integre)

- **Renders erráticos del oráculo**: algunos golpes salen mal y re-renderizados salen
  bien: `ref/TRX-CP_p3_032.wav` (sin ráfagas), mi `CP_rtun032` (sin sala) y
  `MA_rtyp064`. `ref/TRX-CB_default.wav` lleva un impulso de 0,27 ~4 ms ANTES del
  golpe (resto del cambio de máquina): ese caso puntúa peor sin culpa.
  `ref/TRX-CH_p1_000.wav` sale 5 dB más bajo que su repetición a VOL 40 (sospechoso).
- **Residuo del paso alto de salida**: tras un corte seco (MA, CB con DEC 0) la MD deja
  una joroba de −85 dB que es el paso alto de salida. No está en la máquina (lo pondrá
  el procesador), pero `evaluar.py` lo cobra en ESPb en los golpes que acaban antes de
  80 ms (MA ATT/SUS 0: NOTA ~45; CB DEC 0: 53).
- Compresor de salida del oráculo: comprobado a VOL 40 en CH, OH y CY: no cambia las
  caídas de estas máquinas.
- Mandos en marcha: todas las máquinas leen p[] en cada bloque, así que todos los
  mandos responden en marcha (DEC del CB y de los charles incluidos). Nada se aloja.
- Redisparo: CP conserva los filtros; CB, charles y CY reinician fases (clic de
  redisparo como cualquier golpe nuevo).

## Helpers que convendría compartir (prefijo trxb)

`trxbBlep`, `trxbSaw`, `trxbSq`, `trxbPulso` (osciladores con polyBLEP, fase en ciclos),
`trxbSvf` (SVF TPT de 2 polos con salidas en el objeto global `TRXB_S`, sin alojar),
`trxbG` (tan(π·fc/sr) con tope), `trxbDb`. El banco metálico `trxbMetal` y sus
frecuencias `TRXB_MF` sirven a CH/OH/CY.

## Herramientas (prefijo trx_b_)

`trx_b_render.mjs` (sólo carga este archivo; acepta `TRXB_AJUSTE` para probar
constantes), `trx_b_eval.py` (evaluar.py en `out_trx_b/`), `trx_b_opt.py` (ajuste),
`trx_b_cpu.mjs` (CPU sin vm), `trx_b_oraculo.py` (lotes del oráculo, admite `--vol`),
y medidores: `trx_b_ver.py`, `trx_b_onda.py`, `trx_b_picos.py`, `trx_b_parcial.py`,
`trx_b_caida.py`, `trx_b_retencion.py`, `trx_b_rafagas*.py`, `trx_b_corr.py`.
