# PdFX · Pure Data en WebAssembly

Lo que hay dentro de `dawning.html` bajo el banner PDBOX · PURE DATA DENTRO.

## Rehacerlo

1. Clones (los que se usaron el 29-nov-2026):
   - `libpd` ba0dc632 (con submódulo `pure-data` f009fd8d, Pd 0.56.5)
   - `pd-else` 504e7937 (ELSE 1.0-0 rc test-15)
   - `pd-cyclone` 397dc797
   Junto a estos scripts: `libpd/`, `pd-else/`, `pd-cyclone/`.
2. `pip install ziglang` (0.17.1): compila a wasm32-wasi sin emsdk.
3. `python3 build.py` → `dwpd.wasm` (parchea dos cosas en las fuentes para WASI: `sys_open` con oflag 0 y los hilos de `coll`).
4. `python3 gen_parches.py` → `parches/parches.json` (los parches de fábrica).
5. `python3 paquete.py` → `paquete.b64` (gzip del wasm + las abstracciones).
6. `python3 integrar.py ../../dawning.html` (sólo sobre un archivo sin PdFX). Para actualizar uno que ya lo tiene, sustituir la línea `const PD_PAQ_B64` y `const PD_PARCHES`.

## Piezas

- `compat/`: lo que WASI no tiene (redes, señales, procesos) y los nombres de cyclone que chocan con ELSE (`dup.txt`).
- `dw_pd_tmpl.c`: la cola entre Pd y el worklet; `build.py` le pone las 560 funciones de arranque de ELSE y cyclone y les da también su prefijo (`else/…`, `cyclone/…`).
- `pd_runtime.js`: el WASI mínimo (archivos en memoria) y `pdCrear`; `pd_proc.js`: el procesador; `pd_macros.js`: las macros. Los tres van al HTML tal cual.
- `integ/`: el hilo principal, el panel, la ficha y los textos ES/EN/CA.
- `licencias/`: las de Pd, libpd, cyclone (BSD-3) y ELSE (WTFPL).
- Prueba: `_pruebas/probar_pdbox.mjs`.

`paquete.b64` y `dwpd.wasm` no van al repositorio (`.gitignore`): están dentro del HTML.
