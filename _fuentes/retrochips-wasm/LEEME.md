# retrochips-wasm · el motor de Retrochips

El DSP de **CRT-4** (devrvega, https://github.com/devrvega/CRT-4, GPL-3.0-only,
commit 661fc79) con un envoltorio (`rc.c`, GPL-3.0-only) compilado a
WebAssembly sin libc ni importaciones. `src/` es `firmware/src/dsp` de CRT-4 con
su `LICENSE-crt4` y el banco que genera `tools/bank/gen_bank.c`
(`crt4_bank.h`). Los cambios llevan la marca `DAWning`:

- `crt4.c`: `EN_POOL` también con `EN_WASM`; `rc_cents` (fino + inflexión) en
  `tunefac`; `rc_rueda` (vibrato de la rueda) en `fx_vib`.
- `crt4_sid.c`: las ondas combinadas sin ruido salen de `sid_comb.h`, las
  muestras de un 6581 y un 8580 de verdad de **reSID** (Dag Lem,
  https://github.com/libsidplayfp/resid, GPL-2.0 o posterior), tal como las
  empaqueta **Melodee** (Kerem Kilic, https://github.com/keremimo/melodee,
  `assets/resid`): `src/resid/*.dat` → `python3 hacer_comb.py`.

CRT-4 está hecho sobre LCD-4, IND-1 y AMB-1 (Charles Vestal) y Felucca
(Leo Kuroshita, Hügelton Instruments), GPL-3.0.

## Rehacer
1. `sh build.sh` (clang 18 con wasm-ld) → `retrochips.wasm`.
2. `node voces/datos.mjs datos.json` (nombres, mandos y zonas de cada sonido).
3. `node voces/nivelar.mjs retrochips.wasm datos.json niveles.json` (−20 LUFS,
   pico ≤ −1 dBFS, una frase por fila).
4. `python3 voces/gen_presets.py datos.json niveles.json voces/traducciones.json
   voces/rotulos_plantilla.js ../../_parches/retrochips/rotulos_retrochips.js
   ../../_parches/retrochips/presets_retrochips.js`
5. El wasm en base64url sin relleno a `_parches/retrochips/wasm_b64.txt` y
   `python3 _parches/_retrochips.py dawning.html dawning.html` (sobre un html
   sin Retrochips); `_parches/_retrochips_dormir.py` para `_mac/motor/dormir.js`.

Pruebas: `_pruebas/probar_retrochips.mjs` y `probar_dormir.mjs solo=retrochips`.
