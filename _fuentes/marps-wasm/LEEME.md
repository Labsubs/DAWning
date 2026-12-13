# marps-wasm · Warps en WebAssembly (Mars y Raids)

Rendimiento B2 (9-dic-2026, `claude/plan-rendimiento.md`). El cruce de Warps
(subida ×6, los seis algoritmos, bajada ×6) y el vocoder de Mars, en Rust
compilado a WebAssembly. Va incrustado en `dawning.html` (`WP_WASM_B64`, banner
«Warps en WebAssembly», detrás de `WpDown`) y lo usan `marps-proc` (el bloque
entero) y `raids-proc` (muestra a muestra, el cruce de cada voz y el de la
mezcla). Sin WebAssembly, o si el módulo falla, se queda el JavaScript.

- **Igual bit a bit** que el JavaScript: mismas cuentas en el mismo orden, `f32`
  donde el JS guarda en `Float32Array`, `Math.round` y `|0` imitados, y lo que
  lleva `pow`, `tan` o `sin` del timbre lo calcula el JS y lo pasa.
- Medido en el contenedor: Mars de 10,1 % a 3,2 % de un núcleo de fábrica
  (×3,2; con mandos al azar hasta ×9); Raids con el cruce puesto, ×1,5 (lo demás
  de Raids sigue en JS).
- Duerme en el motor del Mac como antes: `marps_libre` y `marps_avanzar` hacen
  en el módulo lo que la regla de `marps-proc` de `_mac/motor/dormir.js`.

Archivos: `src/lib.rs`, `marps.wasm` (el que lleva el html), `hacer.sh`,
`probar_marps_wasm.mjs`. El parche del html y de dormir.js: `_parches/rendimiento/b2_wasm.py`
y `b2_dormir.py`.
