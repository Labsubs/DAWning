# Presets de fábrica · ecualización y filtros nuevos (eq-filtros)

Dispositivos: Shavr (`shavr`, 8), RotEQ (`roteq`, 9), Bandito (`bandito`, 15), EQlibrum (`eqlibrum`, 12).
Los cuatro archivos pasan `node herr/validar.mjs` **sin avisos**.

## Cómo se ha medido

- `validar.mjs` sobre el material de cada categoría (`AYU.fx`, a −6 dBFS de pico). Los de mezcla
  quedan a ±1,5 LU; los creativos y rítmicos llevan `out` para quedar cerca de la entrada
  (Bandito con una sola banda abierta cae 10–12 LU; con `out` +8 queda a −3…−4).
- **Shavr**: el mando va de −100 a 100 con la zona muerta del ±2 %; el corte se calcula con
  `shvEstado` (PB de 20 kHz a 30 Hz, PA de 20 Hz a 12 kHz, en octavas). Las frecuencias de las
  descripciones salen de ahí: f 22 → PA 74 Hz, 40 → 239, 55 → 636, 75 → 2,3 k; −28 → PB 3,6 k,
  −38 → 1,8 k, −50 → 830, −62 → 373.

## Cosas que se descubrieron midiendo

- **RotEQ no siempre baja el pico.** Con el material de prueba: voz, 2 etapas a 300 Hz → −1,2 dB de
  pico; mezcla, 4 etapas a 100 Hz → −0,8 dB. En el bajo (diente de sierra) **cualquier** ajuste lo
  sube (de −6 a −4,5 / −2,5 dBFS): un pasatodo desordena una sierra que ya tenía el pico mínimo.
  Por eso no hay preset «bajo: bajar picos» y las descripciones dicen «suele» / «puede».
- **EQlibrum M/S** con el material `mezcla` (casi mono, corr 0,98) no mueve nada: «Graves al centro»
  y «Aire en los lados» dan 0 LU. Con `sinte` (corr 0,81) «Pad ancho» abre la imagen (corr 0,75).
  Los presets de lados se juzgan con una mezcla de verdad, no con estos materiales.
- `banda` (la banda que muestra el panel) no va en ningún preset de EQlibrum.
- **Bandito con Drive** (entraron después, con el Drive): «Formantes con válvula» (el Formante A con la
  VÁLVULA a +18 dB) y «Arpegio quemado» (el arpegio de formantes con la CLASE A a +22). El Drive se
  compensa solo, así que su `out` es el de los presets de los que salen; validan sin avisos
  (−1,4 y −2,7 LU). Medido sobre un 200 Hz a −12 dBFS con +24 dB: la VÁLVULA da el 3.º a −11 dB y el 2.º
  a −29; la CLASE A, −31 y −39; el DISCRETO, −42 y −58; la CONSOLA, sólo impares (3.º a −17, 2.º a −90).
