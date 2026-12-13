# jup-wasm · Jupiter en WebAssembly

Rendimiento B3 (9-dic-2026, `claude/plan-rendimiento.md`). De `jupiter-proc`: el
árbol de los tres cruces (18 biquads), las esperas de las bandas y de la seca, el
motor de SATURN (`Sobre(4)` + `satCurvaY`) y la mezcla, en Rust compilado a
WebAssembly. Va en `dawning.html` (`JUP_WASM_B64`, banner «Jupiter en
WebAssembly», delante de `JupiterProcessor`). RetrAmp, Uranus, MyCrush y los
fundidos siguen en JavaScript.

- **Igual bit a bit**: mismas cuentas y orden; `tanh` y `sin` se importan del
  `Math` del JavaScript.
- **El estado vive en el módulo y los objetos de JS lo ven** (los `z1`/`z2` de
  cada `BQ`, el `b` de cada `WpRetardo`, los `zs`/`zb` de cada `SobreMB` son
  vistas): la huella de dormir, `limpiar` y el camino en JS no cambian.
- Medido en el contenedor (% de un núcleo): de fábrica 12,5 → 7,5; la variante
  más cara 37,4 → 3,9.
