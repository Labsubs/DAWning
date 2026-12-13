# SPSDrums · familia TRX (parte A) — notas

Máquinas: **TRX-BD, TRX-SD, TRX-XT, TRX-XC, TRX-B2, TRX-S2, TRX-RS, TRX-CL**, en
`maq_trx_a.js`. Todo se ha sacado midiendo el oráculo (`ref/` y 200 renders
propios en `/home/claude/oracle/extra_trx_a/`, varios a VOL 40 para esquivar el
compresor de salida) y de lo publicado sobre los circuitos 808/909.

## Notas (evaluar.py; menos es mejor)

| máquina | inicial (ingenua) | final, `evaluar.py` | final, con el paso alto de salida | CPU (1 voz, node) |
|---|---|---|---|---|
| TRX-BD | 23,4 | 10,4 | **6,8** | ×945 |
| TRX-SD | 45,5 | 12,5 | **11,7** | ×920 |
| TRX-XT | 41,2 | 9,0 | **9,1** | ×1100 |
| TRX-XC | 55,4 | 14,7 | **11,0** | ×1070 |
| TRX-B2 | 64,2 | 7,8 | **7,9** | ×720–1470 |
| TRX-S2 | 105,2 | 27,9 | **27,0** | ×1000 |
| TRX-RS | 54,7 | 14,4 | **15,9** | ×1200 |
| TRX-CL | 52,1 | 15,8 | **15,8** | ×970–1070 |

«Con el paso alto de salida»: `trx_a_eval.py` (mi arnés) aplica después de
la máquina el paso alto de 5.º orden de la salida de la MD que midió el agente
de GND (6,88 Hz Q 0,75 + 8,82 Hz Q 0,46 + 5,75 Hz de un polo). Ese filtro NO
está en las máquinas: lo pone el procesador (aviso del coordinador). Con
`evaluar.py` tal cual (sin él) BD sale peor porque su cola depende del filtro.

## Cosas comunes (para quien integre)

- **Subnormales pegados (importante).** Una envolvente que cae multiplicando
  por k > 0,5 nunca llega a 0: se queda en el menor subnormal (5e-324·k
  redondea a 5e-324) y cada operación con ella cuesta decenas de veces más.
  Medido: un seno simple pasa de ×1300 a ×430. `trxaFz(f)` pone a 0 al final
  de cada bloque lo que esté por debajo de 1e-25 en `v.f[0..19]`. Con esto
  todas pasaron de ×85–260 a ×700–1400. **Conviene al núcleo y revisar las
  demás familias.**
- **Suavizado de salida** h = 0,759/0,207/0,032/0,001 (el que midió GND) a la
  salida de cada máquina (TRXA_H0..H3), menos en BD, que tiene su propio paso
  bajo en el ataque.
- **«Grano» de la MD.** Bajo cada tono hay un ruido rosa a ~−62 dB que pesa
  más según cae el golpe (∝ env^0,54). Sin él, las colas cortas puntúan fatal
  en ESPb. Va con un rosa de Kellet de 3 polos por muestra y su nivel por
  bloque. Es inaudible, pero es lo que da la máquina.
- **Bandas de bloque (SD y S2).** El segundo tono de las cajas trae bandas
  laterales a ±1378 Hz (= 44100/32) a −30 dB y a ±2756 Hz a −37 dB, fijas: se
  imitan con AM por un diente de sierra de 32 muestras (`TRXA_AMB`).
- **2.º armónico parásito** en los senos graves de BD/XT/XC: −60 dB a 61 Hz y
  sube ~17 dB por octava hacia abajo (BD), −55 dB a 172 Hz (XC). Se añade con
  polinomios de Chebyshev (barato).
- Helpers con prefijo, por si se suben: `trxaKdb` (dB/s → factor),
  `trxaK1p`, `trxaFz`, `trxaTab5` (tabla de 5 puntos medidos), `trxaTom`.
- **Mandos que sólo valen al disparar:** RAMP de BD, XT, XC y B2 (el salto de
  altura se fija en el golpe). Todo lo demás se lee en cada bloque y responde
  en marcha.
- El ruido se toma siempre de `v.rnd()`.

## TRX-BD — bombo 909

| mando | qué hace |
|---|---|
| PTCH | Altura del cuerpo: media octava cada 32 pasos, 30,5 Hz (0) – 61 Hz (64) – 120 Hz (127). El chasquido del principio no cambia. |
| DEC | Duración del cuerpo: casi nada en 0, 0,37 s en 64, 2,4 s en 96, ~15 s en 127. |
| RAMP | Barrido de altura hacia abajo al empezar; sube con el cubo del mando (+11 Hz en 32, +87 en 64, +670 en 127). |
| RDEC | Lo que dura ese barrido: 3 ms (0), 64 ms (64), 1,5 s (127). |
| STRT | Forma del ciclo de ataque: de seno redondo (0) a cuadrada (127): más pegada. |
| NOIS | Ráfaga de ruido al principio, más fuerte y más larga cuanto más alto. |
| HARM | Añade una subarmónica (una octava abajo), sutil. |
| CLIP | Recorta el cuerpo: en 96 ya hay 3.er armónico fuerte, en 127 es casi cuadrada y baja ~7 dB. |

Leyes: f = 61·2^((PTCH−64)/64); caída 163·2^(−(DEC−64)/12) dB/s; rampa
Δ = 1,2 + 673·(RAMP/127)³ Hz sumada (igual a cualquier PTCH; 1,2 Hz aun con
RAMP 0), τ = 64 ms·2^((RDEC−64)/14); ciclo de ataque 839→132 Hz τ 0,34 ms,
cuerpo desde 6,8 ms. Lo que no está: la muesca del ataque hacia 550 Hz, la
forma exacta de STRT intermedios (es un fundido seno→cuadrada) y la cola de
DEC 0–32 (diferencia en ESPb). El render `ref/TRX-BD_p3_032.wav` es una
anomalía del oráculo: lo repetí dos veces y sale como RAMP 0/48 (cuerpo 2 dB
más bajo y caída normal); ese caso puntúa 9,8 y no tiene arreglo.

## TRX-SD — caja 909

| mando | qué hace |
|---|---|
| PTCH | Casi nada: el tono grave va de 339 a 344 Hz. |
| DEC | Duración de los tonos: 165·2^(−(DEC−64)/32) dB/s. |
| BUMP | Un pequeño subidón de altura del tono grave al golpear. |
| BENV | En la MD cambia el 2.º tono a líneas en 7 kHz (0) o 9 kHz (127). **No hecho**: aquí no hace nada. |
| SNAP | Nivel del ruido (proporcional). El ruido se corta en seco a los ~92 ms. |
| TONE | Nivel del 2.º tono (1256 Hz): nada en 0, −10 dB en 64, casi igual al grave en 127. |
| TUNE | En la MD no cambia nada medible con lo demás de fábrica. Aquí tampoco. |
| CLIP | Saturación: más pegada y algo más de nivel hasta 127. |

## TRX-XT / TRX-XC — toms/congas

| mando | qué hace |
|---|---|
| PTCH | Altura base, media octava cada 32 pasos: XT 72–145–286 Hz, XC 86–172–342 Hz. |
| DEC | Caída: XT 78·2^(−(DEC−64)/17,4) dB/s; XC 160·2^(−(DEC−64)/24). |
| RAMP | Empieza más agudo y baja: +2,73 Hz por paso (XT), 19 + 2,54 Hz por paso (XC; parte rápida de 3 ms). Suma en Hz. |
| RDEC | Velocidad del barrido, LINEAL en el mando: 1/τ = 42,4 − 0,3175·RDEC s⁻¹ (XT), 43 − 0,4·RDEC (XC). |
| DAMP | Apaga parte del cuerpo en ~1 ms: queda el toc y un cuerpo más bajo (−3,5 dB en 127). |
| DIST | Recorte tras la envolvente (umbral 0,62 en 64, 0,27 en 127): cuadrada mientras el golpe es fuerte. |
| DTYP | Con DIST, dobla los picos recortados (pliegue). Sin DIST no hace nada. |

No conseguido: en la MD el «toc» inicial pasa sin recortar con DIST alto; aquí
también se recorta. El pliegue de DTYP es aproximado.

## TRX-B2 — bombo 808

| mando | qué hace |
|---|---|
| PTCH | Altura final: 10,5 Hz (0, sólo se oye el barrido) a 107 Hz (127), tabla medida. |
| DEC | Caída después del HOLD: 600/350/120/12,5/1,4 dB/s en 0/32/64/96/127. |
| RAMP | Salto de altura inicial 3,1 Hz por paso que baja con τ 45 ms (el «piu»). |
| HOLD | Tiempo plano antes de caer: 0,17 s·2^((HOLD−64)/11) (25 ms en 32, 0,8 s en 88). |
| TICK | Chasquido de ~0,5 ms al principio. |
| NOIS | Ráfaga de ruido 600 Hz–4 kHz de ~40 ms. |
| DIRT | Cuantiza el seno: en 127 sólo tres niveles (escalera). |
| DIST | Recorte fuerte: desde 32 ya es casi cuadrada. |

## TRX-S2 — caja 808 (rarezas de la MD)

- Al asignarla, el firmware la carga con todo a 0 y **no suena** (DEC 0 =
  silencio). 33 de los 42 casos de `ref/` son silencio (la MD deja un residuo
  de −106 dBFS en momentos al azar) y puntúan ~29 hagas lo que hagas: por eso
  la nota de S2 no baja de 27.
- Con la tabla (64/32/32/96) es un golpe grave corto. El tono es FIJO: 8,7 ms a
  330 Hz y luego 1268 Hz con bandas de bloque. DEC fija su caída: 5600 dB/s
  (32), 280 (64), 13,5 (96), ~2,5 (127).
- **PTCH, POWR, TUNE, NTUN y NTYP no cambian nada medible** (probado con DEC
  96 y NOIS 32/127). NOIS añade ruido muy agudo (16–19 kHz); NDEC 0 baja todo
  2,6 dB. Se reproduce tal cual. Conviene confirmarlo con una MD física.

| mando | qué hace aquí |
|---|---|
| DEC | Longitud del tono (0 = silencio). |
| NOIS | Siseo muy agudo encima del tono. |
| NDEC | 0 baja 2,6 dB; el resto, nada. |
| PTCH, POWR, TUNE, NTUN, NTYP | Nada (como en la MD medida). |

## TRX-RS — aro 909

| mando | qué hace |
|---|---|
| PTCH | Tono principal LINEAL: 172 + 1,345·PTCH Hz (172–258–343 Hz). |
| DEC | Duración del tono: 100·2^(−(DEC−64)/24) dB/s. |
| DIST | Recorta el tono antes de la envolvente: armónicos impares, mismo nivel y caída. |

Clac inicial: parciales fijos a 478/950/1455/1884 Hz (τ 4,8 ms) más ruido
diferenciado. No conseguido: la forma del clac (en la MD no es ruido sino los
parciales con algo de no linealidad) — ESPa se queda en ~9.

## TRX-CL — claves 808

| mando | qué hace |
|---|---|
| PTCH | Tono 1, LINEAL: 942,8 + 17,22·PTCH Hz (943–2045–3130 Hz). |
| DEC | Caída de los dos tonos: 160·2^(−(DEC−64)/24) dB/s (como XC). |
| DUAL | Retraso del 2.º golpe: 0,117 ms por paso (7,5 ms en 64). |
| ENH | Más nivel y brillo (saturación suave). |
| TUNE | Tono 2, misma ley que PTCH. |
| CLIC | Chasquido inicial. |

No conseguido: cuando PTCH ≠ TUNE la MD da productos de intermodulación
(f1 + k·(f2 − f1), hasta 12 kHz) y, con DUAL 127, armónicos impares: hay una
no linealidad sobre la suma que no he sabido reproducir (una saturación simple
empeoraba la nota). Esos casos puntúan ~24.

## Herramientas propias (prefijo trx_a_)

`trx_a_render.mjs` (render sólo con maq_trx_a.js + paso alto de salida),
`trx_a_eval.py` (evaluar.py con carpeta propia `out_trx_a/`), `trx_a_opt.py`
(Nelder-Mead sobre una línea de constantes), `trx_a_mide.py`, `trx_a_ftrack.py`,
`trx_a_rampfit.py`, `trx_a_harm.py`, `trx_a_bandas.py`, `trx_a_sgram.py`,
`trx_a_ajuste.py`, `trx_a_hpsal.py`, `trx_a_cpu.mjs`, `trx_a_fitbd*.py`.
