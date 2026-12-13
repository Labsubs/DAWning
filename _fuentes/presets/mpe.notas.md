# Presets MPE, Cadenas y efectos · 22-nov-2026

Pedido: «Añade más presets de sonidos que saquen provecho de las capacidades MPE.
No te olvides de las cadenas de instrumentos! […] Los nuevos presets que tengan
MPE, añade MPE al nombre […] Tampoco te olvides de añadir más presets de efectos y
de cadenas. Me gustaría llegar a los 1500 presets o más». Banco: 1.504
(1.365 de dispositivo + 139 Cadenas de fábrica).

## 172 presets «… MPE» (trabajo/mpe/mpe_inst.py)

Uno por preset de fábrica de cada instrumento con expresión por nota (menos
Percusión), si el deslizamiento abre algo de verdad:

- `calibrar.py` midió qué destino de la matriz mueve el timbre en cada instrumento
  (calib.json): deslizar a 0,5 sobre un acorde, ΔLUFS y centroide.
- `mpe_inst.py`, para cada base: el deslizamiento (Raids/Surgeon/HarmOSC/FourMS/ANS
  fuente 9, Texcel 8, Elemental 7) a una ranura libre de la matriz, probando sus
  destinos en orden (±0,5, ±0,9) hasta que abra el sonido ×1,3 sin mover el nivel
  más de 3 dB; la presión, al Volumen a +0,4 (Elemental no lo tiene: a la Fuerza, a
  +0,5). Modulor: sus propias rutas (`mpson/mpsd/mpsa` al corte, timbre, color o
  empuje; `mppon/mppd/mppa` al VCA). La inflexión, como siempre, a la altura.
- Fuera los que no abren ×1,15 (Modulor: 6; Elemental: 7; etc.).
- `nivelar.mjs` a −20 LUFS sin expresión; `mpe_check.py` con toda la expresión
  (deslizar y apretar a tope): si el pico pasa de −0,5, la presión a la mitad.
- Nombres: «base MPE»; las de más de 22 letras, con un nombre corto (`cortos.py`).
- Con un teclado normal suenan como su base: sin presión y sin deslizar no se
  mueve nada.

## 92 Cadenas de fábrica (racks_inst.py, racks_fx.py → racks_medir.py)

- **50 de instrumentos MPE** (pads, cuerdas, drones, texturas, leads, bajos,
  campanas, teclas, órganos, metales, plucks, stabs, experimentales): capas de
  presets MPE, a veces por zonas de tecla. A −20 LUFS sin expresión; con toda la
  expresión nada pasa de −1,2.
- **42 de efectos**, por instrumento y para jugar. Las de mezcla a ±1 LU.
- **Arreglo de paso**: la Cadena de instrumentos borraba la nota de su mapa al
  programar su final y la expresión por nota (que el motor manda después) no
  llegaba a las ramas. Ahora la nota se queda hasta un segundo después de su fin.

## 240 presets de efectos, MIDI y modulación (trabajo/mpe/fx/*.py → fx_nivel.py)

Por tipo, con la salida corregida para quedar a ±1 LU en las categorías de mezcla.
MIDI (Chord 20, Scaler 9, Arpeg 7, Pitch 3, Velour 3) y LeFO 7, sin medida de nivel.

## De paso, niveles de antes que se habían ido

`validar.mjs` encontró fuera de −23…−17 (a solas, no por orden): Raids Wobble,
Metal roto, Stab belga; Modulor Drone plegado, Stab rave menor, Pad de jungle,
Línea ácida, Neón 2019, Enjambre primo; FourMS Pluck de quintas. Renivelados con
`nivelar.mjs`. Dublay Muelle de surf (Salida 0,3) y Resonix Cuerdas simpáticas
(Nivel −10) a ±1,5 LU.
