# SPSDrums · familia E12 (las 16 máquinas de muestras)

Archivos: `maq_e12.js` (E12-BD … E12-BC). Herramientas con mi prefijo: `e12_render.mjs`
(como `render.mjs`, pero carga sólo `maq_e12.js` y rellena `SPS_E12` con las muestras de
la ROM, en memoria), `e12_evaluar.py` (la vara de `evaluar.py`: ENV, ESPa, ESPb, PICO,
NOTA) y `e12_cpu.mjs`. Las salidas de la evaluación van a `/home/claude/e12/out_e12/`
y no a `sps/`, porque nuestros renders llevan dentro las muestras de la ROM.
Renders propios del oráculo: `/home/claude/oracle/extra_e12/`, 185 golpes a **VOL 40**,
por debajo del compresor de salida del oráculo. Los trabajos y registros están en
`_lote_a…f.txt/.log`.

Todo está medido en el oráculo. No he leído ni copiado nada del firmware, del DSP ni
de Gearmulator.

## Las muestras: de dónde salen

Las muestras no van en el código. DAWning las saca de la ROM de 8 MiB que carga el
usuario con `/home/claude/e12/e12_extraer.js` y deja en el worklet un mapa global:

```js
const r = spsE12Extraer(u8);              // { sr: 44100, muestras, extras, avisos }
SPS_E12 = spsE12Extraer.mapaSPS(r);       // { 'E12-BD': { m, x }, … }
```

- `m` es la muestra de la máquina.
- `x` es la segunda muestra, la que funde el 4.º mando. RS usa la misma `x` que SD.

Si falta un id, la máquina no suena (`v.vivo = false`). Lo he probado sin `SPS_E12`,
con un mapa vacío y a 44,1, 48 y 96 kHz, y también redisparando con la voz sonando.

Las muestras son PCM de 12 bits a 44,1 kHz, normalizadas a ±1 (ver
`/home/claude/e12/HALLAZGOS.md`).

## Resultado

| juego | casos | NOTA inicial (muestra a pelo + PTCH + DEC) | NOTA final |
|---|---|---|---|
| `ref_e12` (fábrica y PTCH 0/64/127, VOL 127) | 64 | 19,6 | **8,4** |
| … de ellos, fábrica / PTCH 0 / PTCH 64 | 48 | — | **4,2 / 3,9 / 4,2** |
| … PTCH 127 | 16 | — | 21,5 (ver abajo) |
| `extra_e12` (barridos propios, VOL 40) | 185 | 21,3 | **3,8** |
| todo junto | 249 | — | **6,3** |

NOTA final por máquina, con todo junto:

| BD | SD | HT | LT | CP | RS | CB | CH | OH | RC | CC | BR | TA | TR | SH | BC |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 9,0* | 6,0 | 4,9 | 2,6 | 6,4 | 2,6 | 5,8 | 4,0 | 5,1 | 4,2 | 4,2 | 6,2 | 3,7 | 6,5 | 7,6 | 21,5** |

\* BD sin los dos casos en que la MD enmudece por un fallo suyo (ver BD): **1,9**.

\** En BC casi todo es ESPb de cola, ver más abajo.

**Lo que queda de nota es casi todo ESPb sobre colas a −90 dB.** La muestra de BC dura
73 ms y con PTCH 127 todas duran 4 veces menos, así que la ventana de 80–600 ms de ESPb
cae entera donde la MD ya no suena. Allí la MD deja dos cosas:

- un golpecito de −90 dBFS unos 140 ms después del golpe (cuando apaga la voz);
- su suelo de cuantización de 24 bits.

Nosotros ya estamos callados. Es silencio contra silencio y no lo he modelado.

En `ref_e12` hay además otro efecto: a VOL 127 el compresor de salida del oráculo ensucia
la cola de TR (su suelo sube unos 15 dB entre 80 y 600 ms). A VOL 40 la misma máquina
saca 1,4 de ESPb.

**CPU**: con `e12_cpu.mjs` (sin vm) BD va a ×440–510, SD a ×240–790, HT a ×1070, CC a
×620–890 y RS a ×890–960. El mínimo, ×244, es SD con PTCH 40, que lleva el paso bajo
anti-imagen y el fundido de dos muestras.

## La cadena común (medida, igual en las 16)

1. **Reproducción** a velocidad 2^(semitonos/12):
   - **Tono**: semitonos = (PTCH−64)·R/64 + BEND. R vale ±24 en casi todas, ±20 en los
     platos (CC, OH, RC, TR) y ±12 en TA y SH. La ley es lineal en semitonos: en CB, con
     17 valores, el error es menor de 0,05 st.
   - **Interpolación**: es lineal. Cuando la muestra va más lenta que su origen se añade
     un paso bajo anti-imagen de 4.º orden en 0,9·velocidad·22 kHz. A PTCH 0 la MD tiene
     15–30 dB menos por encima de 5 kHz que la interpolación lineal sola.
   - **BD** no interpola: retiene cada muestra y no lleva paso bajo. Así cuadra a PTCH 0
     y 32; con interpolación lineal le faltaban las imágenes agudas que la MD sí tiene.
2. **DEC**: caída exponencial pura, en tiempo (no depende de PTCH: medido a PTCH 32 y 64).
   La velocidad es R = 2^(13,344 − 0,08883·DEC) dB/s, ajustada con 17 valores en CC con un
   error menor del 3 %:

   | DEC | velocidad | −60 dB en |
   |---|---|---|
   | 0 | 10 400 dB/s | 6 ms |
   | 32 | 1 470 dB/s | 41 ms |
   | 64 | 200 dB/s | 0,3 s |
   | 96 | 28 dB/s | 2,1 s |
   | 127 | 4,4 dB/s | casi no cae |

   Cada 8 pasos la caída es ×1,64 más lenta.
3. **Paso alto de 2 polos** (HP, y HPQ donde lo hay; todas menos BD):
   - **Corte**: sigue la tabla `SPS_E12_HPF`, que sube ×2,38 cada 16 pasos: 46 Hz con HP 0
     (nunca se abre del todo), 108 a 16, 266 a 32, 630 a 48, 1483 a 64 y 3,5 kHz a 80. De
     112 a 127 se queda en unos 7,9 kHz efectivos; HP 112 y 127 suenan igual.
   - **El corte sigue al tono a medio paso** (×√velocidad): con HP 0, HT da 23 Hz a PTCH 0,
     33 Hz a PTCH 32 y 65 Hz a PTCH 96. CH (HP 48) a PTCH 0 da 315 Hz en vez de 630.
   - **Q**: 0,5 en graves, ~0,8 arriba, y **HPQ suma 0,11 por paso** (HPQ 64 → Q 7,6;
     127 → 14,5; medido en CC y HT).
   - **Saturación**: el filtro satura a ±2,3 (en unidades de muestra). Es lo que limita la
     resonancia de LT sobre su fundamental.
   - Por encima de HP ≈ 100 la resonancia se va de banda; con HP 112 y HPQ 64 la MD sale
     10 dB más floja.
4. **Suavizado fijo** de 4 coeficientes (0,127 0,552 0,264 0,057): −3 dB a 8 kHz y −7 dB a
   12 kHz. Es más fuerte que el de GND/TRX.
5. **Nivel**: 0,473 en todas, con una dispersión medida de 0,461–0,485; BD da 0,94, 6 dB
   más.
6. **Paso alto de salida de la MD** (5.º orden, 6–9 Hz), el mismo que midió GND. **No va
   en la máquina**: lo pone el procesador detrás de la pista (`spsHpSal` del núcleo), y
   `e12_render.mjs` lo aplica detrás de la máquina igual que `render.mjs`. La máquina se
   calla cuando se acaba su fuente; la cola de este paso alto la lleva el procesador. Hace
   falta para comparar: sin él el BD no cuadra (5,6 dB de SNR sin él, 29,6 con él).

Con esta cadena la muestra cuadra con el oráculo (VOL 40, mandos neutros) a **24–36 dB de
SNR** en las 16.

**El «barrido de tono del ataque» de BD/HT/LT no existe.** Lo que daba esa impresión era el
desfase de los dos pasos altos (el de 46 Hz y el de salida) sobre los graves: la fase
adelanta unos 35° a 150 Hz y 90° a 50 Hz. Al medirlo como desfase de tiempo parecía que el
ataque iba más deprisa. Con los dos filtros puestos, el tono es exactamente el de la
muestra (±0,05 st, seguido por picos espectrales).

**Mandos comunes** (lo que se oye):

- **PTCH**: la afinación. ±2 octavas en casi todas, ±20 semitonos en los platos y ±1
  octava en pandereta (TA) y maraca (SH). 64 es la grabación tal cual.
- **DEC**: lo que dura. 127 deja sonar la muestra entera; por debajo de 64 la corta en
  pocas décimas; 0 es un chasquido.
- **HP**: filtro paso alto. Quita graves hasta dejar sólo el «tss» de arriba. Con 0 ya
  recorta algo por debajo de 50 Hz, y el corte sube y baja un poco con la afinación.
- **STRT**: dónde empieza la muestra. Va en pasos de 1/512 de su largo, así que con 127 se
  salta el primer cuarto.
- **RTRG**: cuántas veces suena el golpe seguido (redoble). 0 y 1 son un golpe; 127 es sin
  fin. Cada golpe vuelve a empezar en STRT y **la caída de DEC no se reinicia**: el redoble
  se apaga solo.
- **RTIM**: separación entre golpes del redoble. 64 = 30,5 ms (42 bloques de 32 muestras);
  hasta 64 es lineal (0,656 bloques por paso); por encima se dobla cada 32 pasos
  (127 = 120 ms). Con 0 es un bloque, un zumbido de 0,7 ms por golpe. El primer redisparo
  llega 0–31 muestras antes (la MD cuenta en bloques y la nota cae a mitad de uno); aquí
  se toma la media, 16.
- **BEND**: desafina fijo ±1 octava, igual en todas: +11,8 st a 127, −11,65 a 0, 0 a 64.
  Medido en CB, HT y TA. No es un barrido en el tiempo.

## Por máquina (el 3.º y el 4.º mando, y los valores de fábrica)

Fábrica (P1…P8): PTCH 64, STRT 0, RTRG 0, RTIM 64 y BEND 64 en todas. DEC/HP/P4 cambian
con cada una:

| máquina | DEC | P3 | P4 | qué hacen el 3.º y el 4.º mando |
|---|---|---|---|---|
| **E12-BD** bombo | 64 | SNAP 64 | SPLN 64 | **SNAP**: pegada; sube la ganancia ×(1+SNAP/64) antes de un recorte a fondo de escala (con 127 sale casi cuadrado). **SPLN**: cuánto dura esa pegada (τ = 29,5 ms·2^((SPLN−64)/7,4): 2 ms con 32, 30 ms con 64, 0,13 s con 80, todo el golpe desde ~96). SPLN 0 = sin pegada. Sin filtro paso alto. |
| **E12-SD** caja | 80 | HP 0 | RING 0 | **RING**: funde la caja con su segunda grabación (con más «ring»), de forma lineal: 64 = mitad y mitad. |
| **E12-HT** tom agudo | 86 | HP 0 | HPQ 0 | **HPQ**: resonancia del paso alto. |
| **E12-LT** tom grave | 82 | HP 0 | HPQ 0 | ídem |
| **E12-CP** palmas | 127 | HP 0 | HPQ 0 | ídem |
| **E12-RS** aro | 64 | HP 0 | RATL 0 | **RATL**: suma por debajo la caja «ring» (el bordón que vibra). No hace nada hasta ~80: ganancia 0,49·2^((RATL−127)/10,1) sobre el aro, o sea −34 dB a 80, −15 a 112 y −6 a 127. |
| **E12-CB** cencerro | 64 | HP 0 | HPQ 0 | ídem HPQ |
| **E12-CH** charles cerrado | 80 | HP 48 | HPQ 0 | ídem |
| **E12-OH** charles abierto | 127 | HP 32 | STOP 127 | **STOP**: cierra el charles. Corta en seco en la posición 256·STOP de la muestra (5,8 ms por paso a PTCH 64; si se sube PTCH corta antes en el tiempo). 127 deja la muestra entera; 0 deja un clic de 32 muestras. Al cortar, la MD apaga la voz y su filtro: no queda rebote. |
| **E12-RC** ride | 96 | HP 0 | BELL 0 | **BELL**: funde con la campana del ride (lineal). |
| **E12-CC** crash | 96 | HP 0 | HPQ 0 | ídem HPQ |
| **E12-BR** escobilla | 96 | HP 0 | REAL 0 | **REAL**: funde con la segunda grabación de escobilla (lineal). |
| **E12-TA** pandereta | 96 | HP 0 | HPQ 0 | ídem HPQ |
| **E12-TR** triángulo | 76 | HP 0 | HPQ 0 | ídem |
| **E12-SH** maraca | 127 | HP 0 | SLEW 127 | **SLEW**: 127 es la maraca de siempre; al bajar funde con otra más corta y seca (50 ms). |
| **E12-BC** bell/clave | 64 | HP 0 | BC 127 | **BC**: 127 es la de siempre; al bajar funde con otra más corta (56 ms). |

Todos los fundidos son lineales, medidos a 0/32/64/96/127 en SD y a 0/64/127 en RC, BR, BC
y SH.

## Simplificado o no conseguido (dicho claro)

- **Dos golpes del BD en los que la MD enmudece**: SNAP 127 con SPLN 16, y SNAP 127 con
  SPLN 80 a velocidad 32. Los vecinos (SPLN 4/8/24/32, SNAP 0/64 con SPLN 16) suenan
  normales. Parece un desbordamiento suyo y no lo imito; en la tabla son NOTA 97 y 144.
- **El paso alto por encima de HP ≈ 90 no es un biquad**: la MD realza 2–5 dB a 11–14 kHz.
  La tabla lleva un corte «efectivo» y el error es de 1–3 de NOTA. Con HPQ a HP ≥ 96 hay
  un pico de ruido a ~16 kHz que no reproduzco (+25…+39 dB sobre una muestra que allí no
  tiene nada). La caída de nivel con HP 112 + HPQ es un ajuste de un solo punto.
- **PTCH alto** (por encima de ×2): el aliasing de la MD no es el de la interpolación
  lineal. Se nota poco (ESPa 1–4).
- **La fase del primer redisparo** es al azar en la MD (0–31 muestras); aquí es fija. En
  los casos de redoble eso da 4–8 de ESPa (filtro peine distinto en los 80 primeros ms).
- **La pegada del BD** se ha ajustado como exponencial; con SPLN alto no se distingue de
  una rampa, porque el bombo dura 0,25 s. No he medido si un redisparo la reinicia (aquí
  no lo hace).
- **RTRG y STRT** se leen sólo al disparar; el resto, en marcha.
- **SPS_E12_A** es uno para las 15 (0,473) aunque la medida va de 0,461 a 0,485 (±0,2 dB).

## Para integrar

- Rellenar `SPS_E12` en el worklet con `spsE12Extraer.mapaSPS(spsE12Extraer(u8))` cuando
  el usuario cargue su `.bin`. Sin ROM, las 16 máquinas no suenan.
- El paso alto de salida ya está en el núcleo y en el procesador. Al quitarlo de la
  máquina, la NOTA con `--set todo` pasó de 6,2 a 6,3. Sólo cambian cuatro casos de cola a
  −90 dB (BD y HT a PTCH 127 y BC de fábrica/PTCH 64): ahora nuestra cola baja de forma
  continua en vez de quedarse en cero.
- Helpers que quizá convenga compartir: `spsE12HpCoef` y `spsE12LpCoef` (biquads RBJ con
  `fmdSin`).
