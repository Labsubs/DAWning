# GND y sección de pista · notas

Archivos: `maq_gnd.js` (GND-SN, GND-NS, GND-IM) y `pista.js` (`SpsPista`).
Herramientas: `gnd_evaluar.py` (la vara de `evaluar.py` en `out_gnd/`, sin pisar a
nadie; `--q24` trunca lo nuestro a los pasos de 2 LSB de la salida del oráculo),
`gnd_evaluar_pista.py` (la pista contra el oráculo), `gnd_cpu.mjs` (CPU medida en
ámbito léxico, como en el worklet).
Renders propios: `/home/claude/oracle/extra_gnd/` (`lt/` = el juego de pista
completo repetido a **VOL 40**, limpio del compresor de salida; ver más abajo).

## Notas

| | inicial | final |
|---|---|---|
| GND-SN (`evaluar.py`) | 151,8 (no existía: silencio) | **6,0** (4,6 con `--q24`) |
| GND-NS | 151,3 | **24,5** (20,4) |
| GND-IM | 115,8 | **25,8** (14,1) |
| media GND | 139,7 | **18,8** (13,0) |

(Con el paso alto de salida ya en el procesador. Con él dentro de las máquinas
daba 17,2 / 14,3 con `--q24`: la única diferencia es ESPb de GND-IM, porque antes
la máquina cortaba la cola del paso alto a cero exacto y ahora el procesador la
deja sonar por debajo de 1 LSB. Truncando como la salida de la MD, mejora.)
| pista, contra `lt/` (VOL 40) | 11,42 dB (pasa la señal) | **2,40 dB** |
| pista, contra `ref_track` (VOL 127) | 11,31 dB | **3,70 dB** |

Lo que queda de nota de las máquinas casi todo está por debajo de −70 dB: colas
del paso alto de salida, el suelo de cuantización del oráculo (va a pasos de
2 LSB de 24 bits) y, en GND-NS, el compresor de salida del oráculo que baja las
referencias a nivel pleno (con DEC 96/127 nuestro ruido sale 1–5 dB más fuerte
en la cola, y es lo correcto). GND-NS DEC 0 (50,7) es un caso de −100 dB contra
−115 dB: silencio contra silencio.

En la pista, lo que pesa en la media son tres casos que no se pueden comparar:
AMD con AMF 0 (la AM queda parada en una fase al azar, en la MD y aquí; NS amd 9,0),
FLTW 0–16 con FLTF 0 (todo por debajo de −60 dB, suelo contra suelo) y el seno de
689 Hz con FLTF 112/127 o FLTW ≤ 48 (lo mismo). Sin ellos, todo está en 0,04–1,4 dB.

## Tres cosas del oráculo que valen para todo el equipo

1. **Compresor de salida.** Por encima de unos −25 dBFS el oráculo comprime
   después de VOL, LEVEL y pan. Pesa más los agudos, ataca rápido y suelta en
   segundos. Las pruebas: GND-SN PTCH 120 pierde 6 dB en 1,4 s a VOL 127 y nada
   a VOL 64; el ruido pierde 5 dB en 0,3 s a VOL 127 y queda plano a VOL 32. Es
   lo que hacía parecer que el EQ «perdía nivel» en las subidas de agudos, y lo
   que inflaba un +8 dB en la banda de paso del filtro. **No es de ninguna
   máquina ni de la pista: no se modela.**
2. **No hay arrastre de mandos.** Lo que en `ref_track` parecía un suavizado de
   los mandos (SN_amd_000 tras DIST 112, SN_srr_000 tras el filtro cerrado) era
   ese compresor recuperándose del render anterior. A VOL 40 los cambios ya
   están asentados al disparar. (Esto corrige lo que avisé a mitad de trabajo.)
3. **Camino de salida.** Tiene dos partes, cada una en un sitio distinto:
   - Un suavizado de 4 coeficientes a la **salida de la máquina**, antes de la
     pista: h = 0,759 / 0,207 / 0,032 / 0,001, que da −2,3 dB a 10,6 kHz y
     −4,7 dB en Nyquist. Va antes de la pista porque, con DIST 127, las mesetas
     recortadas salen planas.
   - Un paso alto de unos 6–9 Hz (5.º orden) a la **salida de la MD**, después
     de la pista: esas mismas mesetas se curvan con él.

   El suavizado va en las GND. El paso alto está ya en el núcleo (`spsHpSal`) y
   lo pone el procesador detrás de SpsPista; las GND no lo llevan.

## GND-SN — seno

| mando | qué hace (guía de usuario) |
|---|---|
| **PTCH** | Altura del seno, de 43 Hz a 10,6 kHz; media octava cada 8 pasos, 689 Hz en 64. |
| **DEC** | Caída: de un chasquido (0) a una nota casi infinita (127; −60 dB en 80 s). 64 ≈ 0,2 s, 96 ≈ 4,4 s. |
| **RAMP** | Golpe de altura al empezar: la nota arranca más aguda y cae hasta PTCH. Por encima de 64 el barrido pasa de Nyquist y sale «roto» (aliasing), como en la MD. |
| **RDEC** | Lo que tarda ese golpe en caer: 0 = un clic de 2 ms, 64 = casi un segundo, 127 = el barrido se queda. |

Leyes medidas:
- **Altura.** f = 43,066·2^(PTCH/16) Hz, exacta en las octavas (44100/1024·2^n).
  Dentro de la octava sube de 0 a +4,3 céntimos, siempre igual: tabla
  `SPS_GND_CENT`, sacada de los 128 valores.
- **Caída.** Exponencial pura, R = 2^(16,792 − 0,13551·DEC) dB/s (×4,5 cada 16
  pasos; residuo del ajuste: 2 %).
- **Barrido.** Se suma en Hz: f(t) = f0 + Δ·e(t), con Δ = 44100·(RAMP/128)²
  (RAMP 64 = +11,05 kHz). e(t) cae a R = 2^(11,80 − 0,13551·RDEC) dB/s, 32 veces
  más lento que DEC. Arranca en fase 0, subiendo.
- **Nivel.** Amplitud 0,2418 en escala de máquina.

En marcha: PTCH, DEC y RDEC responden en el momento; RAMP sólo se lee al
disparar. El redisparo reinicia la fase (sin medir: es una elección).

## GND-NS — ruido

| mando | qué hace |
|---|---|
| **DEC** | Caída del ruido blanco; la misma ley que GND-SN. 0 = silencio (sí, silencio), 64 ≈ 0,2 s, 127 = casi infinito. |

- El ruido de la MD es determinista: la misma secuencia en cada golpe, de un
  generador tipo Fibonacci que arranca casi en cero y crece ×1,618 por muestra
  (unas 32 muestras). Por eso DEC 0 no suena.
- Lo imitamos con una rampa igual sobre `v.rnd()`.
- Nivel: rms 0,425 en escala de máquina, A = 0,934 sobre `v.rnd()` uniforme.

## GND-IM — impulso

| mando | qué hace |
|---|---|
| **UP** | Duración del primer tramo: hasta 64 son muestras (1,5 ms en 64); por encima crece al cuadrado, 91 ms en 127. 0 = sin tramo. |
| **UVAL** | Altura del primer tramo, (UVAL/127)². |
| **DOWN** | Duración del segundo tramo, misma ley. |
| **DVAL** | Altura del segundo tramo, (DVAL/127)², también positiva: DOWN **no** invierte. |

- La duración es v muestras si v ≤ 64, y 64 + (v−64)² si no (exacto en 14 valores).
- Lo que se oye es el pulso de continua a través del paso alto de salida: un
  golpe seco y un rebote grave que muere en ~0,3 s.
- Duraciones al disparar; alturas en marcha.

## Sección de pista (SpsPista)

El orden es el del manual, **comprobado**: AM → EQ → filtro → SRR → DIST.
- SRR va después del filtro: con el paso bajo cerrado, las imágenes bajan
  exactamente lo mismo que la portadora.
- DIST va después del filtro y del EQ: rellena los agudos que el paso bajo
  quitó y aplasta la campana del EQ.
- AM va antes de DIST: con DIST 127, la AM 127 sale cuadrada.

Todo es lineal salvo SRR y DIST (coherencia 1,00, incluso con FLTQ 127).

| mando | qué hace |
|---|---|
| **AMD** | Profundidad del trémolo/anillo: 0 nada, 64 la mitad, 127 modulación completa (el volumen pasa por cero). |
| **AMF** | Velocidad: 21,5 Hz por paso (AMF 1 = trémolo grave, AMF 16 = 344 Hz, 127 = 2,7 kHz: ya es modulación en anillo, salen dos tonos nuevos). 0 = parado en una fase cualquiera. |
| **EQF** | Centro de la campana: 20 Hz (0), 630 Hz (64), 18,9 kHz (127). |
| **EQG** | Ganancia de la campana: −15 dB (0), plano (64), +15 dB (127). |
| **FLTF** | Base del filtro = paso alto de 24 dB/oct: 0 nada, 64 ≈ 400 Hz, 127 casi todo fuera. |
| **FLTW** | Anchura: el paso bajo está en FLTF+FLTW (24 dB/oct). FLTF+FLTW ≥ 126 = paso bajo abierto; FLTW 0 = banda estrecha. |
| **FLTQ** | Resonancia: un pico en cada esquina (bajo un poco por debajo del corte del paso alto, otro en el del paso bajo); hasta +30 dB en 127. |
| **SRR** | Baja la frecuencia de muestreo, con aliasing: 14 kHz (16), 4 kHz (64), 1,8 kHz (127). |
| **DIST** | Recorte duro. Hasta ~85 sólo recorta los picos; por encima, la salida queda clavada y sube la ganancia (más sucio, sin subir el nivel). |

Leyes medidas:
- **AM.** y = x·(1 − d + d·cos φ), con d = AMD/128 (exacto) y f = AMF·44100/2048 Hz.
  Coseno puro. **No se reinicia al disparar**: tres golpes iguales dieron tres
  fases distintas.
- **EQ.** Campana analógica llevada a z por matched-Z (sin ceros en Nyquist),
  normalizada a 0 dB en continua. Error medio < 0,1 dB en 45 casos.
  - Centro: f0 = 630,4·2^((EQF−64)/12,86).
  - Ganancia: (EQG−64)·0,2353 dB.
  - Ancho: al subir, ζp = 0,242·g^−0,172 y ζz = ζp·g; al bajar,
    ζz = 0,478·g^0,752 y ζp = ζz/g.
- **Filtro.** No es una bilineal: el paso bajo se aplana cerca de Nyquist.
  - Paso alto: dos pares matched-Z, (0,539·fh, ζ 0,867) y (1,217·fh, ζ 0,880),
    con fh = 400,4·2^((FLTF−64)/10,79). Error 0,45 dB rms.
  - Paso bajo: dos pares, (0,652·fl, ζ 0,937) y (1,992·fl, ζ 1,065), con fl por
    tabla de 11 posiciones (FLTF+FLTW; ~×2,9 cada 16 pasos, acelera arriba).
    Error 0,2–1 dB.
  - Resonancia: un pico matched-Z a 0,805·fh y otro a 1,021·fl, con dB y ζ por
    tabla cada 16 pasos de FLTQ (LP: +4,5 / +16,4 / +32,8 dB a 16/64/127).
    Cerca de Nyquist el pico del paso bajo no pasa de unos 11 kHz y sube la
    mitad de los dB.
  - Error de la resonancia 0,3–1,6 dB en el ruido y 0,4–0,9 dB en el seno.
- **SRR.** Retención pura, con contador fraccionario. Cada muestra dura
  N = 1 + SRR/8 + SRR²/2048 muestras (exacto en los 8 valores). El contador
  arranca con el golpe (la onda casa a −40 dB).
- **DIST.** Recorte duro a ±T, con T = 0,468·2^(−0,0475·(DIST−64)) en escala de
  máquina, y ganancia M = max(1, 0,236/T).
  - Por debajo de ~85 sólo recorta (T = 0,47 a 64; el seno de GND-SN, de pico
    0,24, pasa limpio hasta 80).
  - Por encima, la salida se queda en ±0,236 y sube la ganancia: ×1,44 a 96,
    ×2,4 a 112, ×4,1 a 127. El ruido baja 5 dB a DIST 127.
  - Sin sobremuestreo, como la MD.

`cola()` devuelve true si el EQ o el filtro están activos y la salida sigue por
encima de −100 dB. `disparar()` sólo reinicia el contador de la SRR. `prep()`
recalcula coeficientes sólo si cambia un mando. CPU (`gnd_cpu.mjs`): la pista
neutra ×3750, con EQ y filtro ×880, con todo a la vez ×455; las máquinas
×730–3750 (sin el paso alto). Dentro del `vm` de `render.mjs`, `fmdSin` cuesta 7 veces más y GND-SN
baja a ×114: es cosa del arnés.

## Simplificado o no conseguido

- **FLTQ con FLTW 0 (o casi):** la MD llega a +58 dB sobre la base y nosotros
  nos quedamos ~10 dB cortos en el pico (error 6 dB rms a Q 127). La resonancia
  real no son dos picos independientes; para las demás anchuras la
  aproximación va bien.
- Filtro con FLTF+FLTW = 127 y FLTF > 0: la MD tiene +0,7 dB en el último
  kHz; aquí el paso bajo se quita.
- La saturación del filtro o de la MD a nivel muy alto no se ha medido: todo se
  midió a VOL 40.
- Las colas de GND-IM y de los golpes cortos por debajo de −70 dB no casan del
  todo; no se oye.
- El ruido es `v.rnd()`, no el Fibonacci de la MD: mismo espectro y misma
  rampa de arranque, distinta secuencia.
- La fase de la AM corre sólo mientras se procesa la voz. La de la MD corre
  siempre, pero como es aleatoria al disparar, se oye igual.
- Medido a 44,1 kHz. A otra frecuencia se conservan los Hz y los tiempos (la
  SRR también: N se escala por sr/44100); el suavizado h no se reescala.
