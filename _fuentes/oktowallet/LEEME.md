# Oktowallet · de dónde sale y cómo se rehace

El motor de Oktowallet es el de **Wavelet Synthesizer beta 0.7.1**, de Pierre Arnaud GUYOT
(GPL-3.0 o posterior; DOI 10.5281/zenodo.23431760). El repositorio del firmware Oktowave
para el M-Vave FM-1 ya no existe y las versiones nuevas del autor son cerradas: la fuente
libre es el Wavelet Synthesizer.

- Original: https://github.com/PierreArnaudGUYOT/Free-Wavelet-Synthesizer-VST
- Copia con toda la historia (la que se usó): https://github.com/luginf/Free-Wavelet-Synthesizer-VST
  - `79761c9` beta 0.7.1: `web/js/core.js` (el motor), `tools/spec.js` (150 presets + `LEFT_OUT`)
  - `9694754` beta 0.4: `tools/spec.js` con los 253 presets (de ahí salen los 103 que dejó fuera)
  - `tools/wavelets.json`: los coeficientes, calculados con PyWavelets (MIT) → `ondiculas.js`

## Rehacer el núcleo

    git clone https://github.com/luginf/Free-Wavelet-Synthesizer-VST wsv
    python3 hacer_nucleo.py wsv/web/js/core.js ../../_parches/oktowallet/nucleo.js

`hacer_nucleo.py` hace cambios contados y comprobados (cada `rep` exige una sola coincidencia):
tablas por pasos (generadores, una capa por `yield`), expresión MPE por voz, `processAt`,
cachés del filtro y del motor B, y la matriz de modulación de DAWning (sin ranuras, el sonido
es el original bit a bit). El `motor.js` del worklet es `cabecera.js + ondiculas.js + datos.js
+ nucleo.js + proc.js` (en `_parches/oktowallet/`).

## Comprobar y nivelar (node, en el contenedor)

- `banco.js`: cada preset de la 0.7.1 contra el `core.js` original, muestra a muestra
  (`REF` arriba del archivo: dónde está el clon). Resultado: 150 presets, diferencia 0.
- `coste.js`: lo que cuesta construir tablas y sonar.
- `presets.js` + `nombres.tsv` + `gen_presets.js`: los 253 presets con su categoría de DAWning,
  nombres en castellano y catalán y descripciones → `_parches/oktowallet/presets.js`.
- `nivelar.js` → `niveles.json`: el volumen de cada preset para −20 LUFS en la frase de su
  categoría con el pico por debajo de −1,2 dBFS.
- En el navegador: `_pruebas/probar_oktowallet.mjs`.

Antes de correr los scripts, dentro de esta carpeta:

    (cd wsv && git show 79761c9:tools/spec.js) > spec_79761c9.js
    (cd wsv && git show 9694754:tools/spec.js) > spec_9694754.js
    # mpe.js: de dawning.html, desde `let MPE_SR = 0` hasta antes de `function mpeVozFuente`
