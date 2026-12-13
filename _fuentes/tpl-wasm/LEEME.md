# TapeLab en WebAssembly

Rendimiento B3 (10-dic-2026). Lo caro de `TapeLabProcessor` (dawning.html): el
`Sobre(4)`, la histéresis de Jiles-Atherton (RK4 ×4) , el bloqueador de continua
y el des-énfasis, con las mismas cuentas y en el mismo orden: igual bit a bit
(`probar_cuanto … solo=tapelab antes=…`, con y sin el módulo).

- `tanh` viene de JavaScript (`{ m: { tanh: Math.tanh } }`).
- `b4` es Float32Array en JS: aquí se redondea a f32 lo que pasa por él.
- Los `zs`/`zb` de los `SobreMB` son vistas de la memoria del módulo; lo demás
  va y vuelve por `k` (ver `tpl_hist`).
- `globalThis.DAWNING_TPL_JS = true` antes de crear el procesador: el JavaScript.
- Medido (contenedor, % de un núcleo): v0 9,0 → 6,6 · v1 13,7 → 10,8 · v2 23,7 → 15,6.
