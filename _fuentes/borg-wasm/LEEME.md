# Borg · el motor de setBfree en WebAssembly

**Qué es.** El órgano de ruedas fónicas de **setBfree** (Fredrik Kilander,
Robin Gareus, Ken Restivo y Will Panther; github.com/pantherb/setBfree,
commit `39a2106`; GPL-2.0 o posterior) compilado a WebAssembly sin importar
nada: el generador de tonos (91 ruedas con su diafonía, tres manuales, la
percusión), el vibrato y coro de exploración, el previo de válvulas
(`b_overdrive`), la reverb (`b_reverb`) y el altavoz giratorio (`b_whirl`).

- `borg.c` — el envoltorio de DAWning (GPL-3.0-only): monta el órgano, guarda
  las claves de construcción (`borg_cfg`, valen al rehacer con
  `borg_rehacer`, que vuelve a poner los mandos que ya tenía), los mandos de
  tiempo real por la tabla MIDI del propio setBfree (`borg_ctl`, 0–127, en el
  orden de `gen/ctl_claves.h`), las teclas por manual (`borg_on/off`),
  `borg_panico`, `borg_teclas` (cuántas hay apretadas) y `borg_bloque` (128
  muestras; devuelve el pico).
- `gen/cfg_claves.h`, `gen/ctl_claves.h` — las claves de configuración y de
  control que se exponen, por índice (los índices los usa `rotulos_borg.js`
  y la matriz del worklet, `BORG_MDI`: no reordenar, añadir al final).
- `wasi_stub.c` — las llamadas al sistema de wasi-libc, de mentira: el órgano
  no lee ni escribe archivos.
- `whirl.diff` — lo único que cambia DAWning en setBfree: en wasm, `fmodf` y
  `roundf` del altavoz son llamadas a libm; se cambian por cuentas que dan
  lo mismo bit a bit. `traer.sh` lo aplica.
- `voces/` — los registros de fábrica: `registros.py` (los 37 de setBfree,
  de su `pgm/default.pgm`, y 92 de DAWning), `a_json.py` → `registros.json`,
  `nivelar.mjs` → `niveladas.json` (−20 LUFS en la frase de su categoría,
  pico por debajo de −1 dBFS) y `gen_presets.py` → `presets_borg.js`.

**Cómo se rehace.** `sh traer.sh` y `sh build.sh` (clang 18, wasi-sysroot 24
y sus builtins, ver build.sh) dan `borg.wasm` (235 KB, sha1 `fbc199ac…`). Su
base64url va en `_parches/borg/wasm_b64.txt` y `_parches/_borg.py` lo mete en
el html. Los registros: `cd voces && python3 a_json.py && node nivelar.mjs
../borg.wasm ../../../_parches/borg/rotulos_borg.js && python3 gen_presets.py
niveladas.json ../../../_parches/borg/presets_borg.js`.

**A mano.** «Marimba de ruedas» (sólo percusión y notas cortas) lleva el nivel
medido en la app con `_pruebas/probar_borg.mjs` (BORG_TODAS), +23,8 dB:
`nivelar.mjs` la deja en el tope.
