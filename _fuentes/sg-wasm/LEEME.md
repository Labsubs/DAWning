# Surgeon en WebAssembly

Rendimiento B3 (10-dic-2026). El núcleo de cada voz de `SurgeonProcessor`
(dawning.html): los cuatro operadores a ×4 (fase, realimentación, lectura de la
tabla, modulación) y la bajada del `Sobre(4)`, con las mismas cuentas y en el
mismo orden: igual bit a bit (`probar_cuanto … solo=surgeon antes=…`, con y sin
el módulo). Envolventes, matriz de modulación, filtro y celdas siguen en JS.

- Sin importaciones: no hay funciones trascendentes en el núcleo.
- `ph`, `prev`, `prev2`, la tabla de onda y los `zb` del Sobre de cada voz son
  vistas de la memoria del módulo; el algoritmo (`cfg`) se escribe una vez por
  trozo, los índices `ib` van y vuelven una vez por trozo, y por voz y muestra
  JS deja en `k` incrementos, niveles, realimentación y mezcla (`sg_paso`).
- `globalThis.DAWNING_SG_JS = true` antes de crear el procesador: el JavaScript.
- Medido (contenedor, % de un núcleo): v0 7,2 → 5,9 · v1 27,6 → 19,8 ·
  v2 18,7 → 12,8 · v3 20,4 → 16,0.
