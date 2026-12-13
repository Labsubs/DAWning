# Notas · CloudVerb (`cloudverb`) — 18 presets

Pedido por Lord Labsubs el 17-oct-2026, con el Ancho hasta el 200 %: «Aprovecha para diseñar un
conjunto de presets para este efecto». Generados por `trabajo/cloudverb/gen.py` (la tabla) con
los `out` de `trabajo/cloudverb/outs.json`, que salen de la medida. Pasan `validar.mjs` sin avisos.

## Cómo se ha medido

- **El nivel**, con `validar.mjs` (`AYU.fx` sobre el material de cada categoría; las de Espacio,
  Ecos y Creativos sobre la mezcla): los dieciocho, con la Salida, a **±0,2 LU de la entrada**,
  también los retornos 100 % húmedos y los de Creativos y Lo-fi, que podrían cambiar de nivel: así
  no salta al ir pasando presets. Los `out` son −difLufs de una primera pasada, y se repasaron.
- **La cola**, con el procesador a pelo (`WORKLET_SRC` en una función, como en
  `probar_cloudverb`), a 48 kHz y SÓLO lo mojado (Mezcla al 100 %, Salida a 0): un impulso a
  −6 dBFS, T30 por Schroeder (de −5 a −35 dB, ×2) con los dos canales; la correlación de lo mojado;
  y cuándo llega lo primero, que dice el pre-delay (con la latencia de la conversión descontada).
  El guion es `trabajo/cloudverb/medir.mjs` (`node medir.mjs dawning.html ../../cloudverb.json`).
- **Un preset dice todo lo del tanque.** Se pone sin pasar por el `hook` del MODELO
  (`cvPonerModelo`), así que cada uno escribe el modelo, el Tiempo, la Amortiguación, la
  Difusión y la Mezcla; si no, con BEADS se quedarían los de fábrica de CLOUDS.
- **Ninguno lleva CONGELAR**: congelado no entra nada, así que un preset congelado sonaría seco.
  El que va pensado para congelar lo dice en su descripción.

## Lo que salió al diseñarlos

**La Profundidad por encima del 100 % rompía el tanque** (arreglado en `_parches/_cloudverb_ancho.py`).
La primera pasada dio «Pad de módulo» a +14,5 LU con +54 dB de sub y «Nube ancha» a +19 LU, los
dos con la Profundidad por encima del 100 %. El emborronado del primer paso-todo lee de 10 a
10 + 60·p (Beads, 80·p) y su escritura está en la 100: pasado el 150 % (Beads, el 113 %) leía lo
recién escrito, un lazo de ganancia 1 que crece; y los retardos largos se salían de su línea
(CLOUDS: 4680 + 100·p con una línea de 4782). Ahora el emborronado no pasa de 98 y los
retardos ganan recorrido hacia abajo. Hasta el 100 %, las mismas muestras que antes.

## Los presets

T30 de lo mojado · correlación de lo mojado · lo primero que llega · lo que se oye (correlación
de la salida, del `validar.mjs`).

### Espacio — retornos, 100 % húmedos
- **Retorno Clouds**: CLOUDS, Tiempo 85 %, Amortiguación 30 %, pre-delay 20 ms. T30 0,80 s ·
  0,25 · 19,6 ms. El tanque de Clouds no da colas mucho más largas: es su sonido, corto y oscuro.
  Salida −1,8 dB.
- **Retorno Beads largo**: BEADS, 93 %, 20 %, pre-delay 30 ms. T30 2,41 s · 0,10 · 30 ms.
  Salida −5,4 dB.
- **Nube ancha**: BEADS, 90 %, 30 %, **Ancho 180 %**, Profundidad 140 % a 0,3 Hz. T30 2,19 s ·
  **−0,39** · 0 ms. El preset que enseña el Ancho: más allá de los altavoces, y en mono suena lo
  mismo que al 100 %. Salida −6,3 dB (lo ancho suena más fuerte en estéreo).
- **Pre-delay a corcheas**: BEADS, 75 %, 35 %, pre-delay **AL TEMPO a 1/8**. A 120 BPM lo
  primero llega a los 250 ms exactos. T30 1,57 s · 0,12. Salida −0,5 dB.

### Voces
- **Voz en Beads**: BEADS, 55 %, 45 %, Mezcla 14 %, pre-delay 40 ms, Ancho 120 %. T30 1,11 s ·
  −0,04 · 40 ms; la salida, 0,88. Salida +1,1 dB.
- **Voz de Clouds**: CLOUDS, 50 %, 50 %, Mezcla 16 %, pre-delay 25 ms. T30 0,66 s · 0,31 ·
  24,6 ms; la salida, 0,99. Salida +2,2 dB: la ley de Clouds baja lo seco (1 − Mezcla).

### Guitarras
- **Guitarra ambiental**: BEADS, 80 %, 35 %, Mezcla 28 %, pre-delay AL TEMPO a 1/16 (125 ms a
  120), Ancho 140 %. T30 1,73 s · −0,15 · 125 ms; la salida, 0,39. Salida −1 dB.

### Sintes
- **Pad de módulo**: BEADS, 88 %, 20 %, Mezcla 30 %, Ancho 160 %, Profundidad 130 % a 0,35 Hz.
  T30 2,25 s · −0,29; la salida, 0,03. Salida −3,2 dB.
- **Pluck en nube**: CLOUDS, 62 %, 30 %, Difusión 75 %, Mezcla 25 %, pre-delay 10 ms, Ancho
  130 %. T30 0,79 s · 0,11 · 9,5 ms; la salida, 0,71. Salida +3,7 dB.

### Teclas
- **Piano en Beads**: BEADS, 65 %, 35 %, Mezcla 20 %, pre-delay 15 ms, Ancho 110 %. T30 1,35 s ·
  0,04 · 15 ms; la salida, 0,69. Salida +0,4 dB.

### Baterías
- **Sala de 12 bits**: CLOUDS, Tiempo 10 %, Amortiguación 70 %, Difusión 80 %, Mezcla 12 %, Ancho
  80 %. T30 0,90 s · 0,70: con el Tiempo al mínimo Clouds aún deja casi un segundo; a la Mezcla
  del 12 % es aire, no cola. La salida, 1,00. Salida +1,9 dB.
- **Caja en Beads**: BEADS, 42 %, 30 %, Mezcla 14 %, pre-delay 10 ms. T30 1,00 s · 0,15 ·
  10 ms; la salida, 0,90. Salida +0,7 dB.

### Bajos
- **Bajo con cola mono**: BEADS, 35 %, 70 %, Mezcla 10 %, **Ancho 0**. T30 0,80 s · **1,00**: la
  sala va entera al centro. Salida +1,1 dB.

### Bus
- **Pegamento ancho**: BEADS, 35 %, 50 %, Mezcla 8 %, Ancho 150 %. T30 0,85 s · −0,24; la
  salida, 0,90. Salida +0,7 dB.

### Modulación
- **Cola que ondula**: CLOUDS, 85 %, 35 %, Mezcla 32 %, **Profundidad 200 %** a 2,5 Hz. T30
  0,76 s · 0,28; la salida, 0,71. Salida +3,4 dB.

### Lo-fi
- **Cinta de Clouds**: CLOUDS, 75 %, **Amortiguación 75 %**, Mezcla 38 %, Profundidad 180 % a
  0,15 Hz, Ancho 60 %. T30 0,55 s · 0,73; la salida, 0,87. Salida +4,7 dB.

### Creativos
- **A punto de congelar**: BEADS, Tiempo 99 %, Amortiguación 5 %, Difusión 90 %, Mezcla 50 %,
  **Ancho 200 %**, Profundidad 50 %. T30 4,45 s, la cola más larga del tanque · −0,38. Salida
  −10,5 dB. Pensado para pulsar CONGELAR encima.
- **Muelle sin difusión**: CLOUDS, 70 %, 20 %, **Difusión 0**, Mezcla 35 %. Sin los cuatro
  paso-todo de la entrada, lo primero llega a los 140 ms y los ecos del lazo se oyen sueltos;
  T30 2,97 s · 0,00. Salida +4,1 dB.

## Sin oír

Nadie los ha oído: medidos con el material de `validar.mjs` y con impulsos. Lo prueba Lord
Labsubs.
