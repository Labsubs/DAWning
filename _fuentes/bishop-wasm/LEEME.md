# Bishop · el motor de Dexed en WebAssembly

**Qué es.** El motor FM de seis operadores de **Dexed** (Pascal Gauthier,
github.com/asb2m10/dexed, commit `c314161a25409519dcb9eb15011273f6f554dde1`),
compilado a WebAssembly sin importar nada. Lo que va dentro:

- `src/msfa/` — msfa («music synthesizer for android», Google, Raph Levien y
  otros; Apache-2.0): `Dx7Note`, los operadores (`fm_op_kernel`, `fm_core`),
  las envolventes, el escalado, el LFO, la envolvente de tono, el portamento.
- `src/engine/` — los motores MARK I y OPL de Dexed (GPL-3.0 o posterior).
- `src/PluginFx.*` — el filtro de salida de Dexed (GPL-3.0 o posterior).
- `bishop.cc` — el envoltorio de DAWning (GPL-3.0-only): el reparto de voces
  y el modo mono copiados del procesador de Dexed, las notas soltadas por su
  identidad, una voz que calla deja de calcularse, y la conversión a coma
  flotante de Dexed con un arreglo: lo que se sale por abajo se recorta a
  −0x8000 (Dexed lo dejaba en +0x8000, un chasquido).
- `matriz.diff` — lo que DAWning cambia en `src/msfa/dx7note.*` para la
  matriz de modulación (marcado «DAWning» en el código): un tono por voz
  (`mtxPb`), un nivel por operador sumado al de su envolvente sin tocarla
  (`mtxNivel`) y `mtxFijar` (la realimentación y las dos profundidades del
  LFO de una voz que suena). `traer.sh` lo aplica.
- `shim/` — cabeceras vacías para lo de JUCE, MTS y el registro que msfa
  pide y aquí no se usa.

**Cómo se rehace.** `sh traer.sh` clona Dexed en ese commit y copia `src/`;
`sh build.sh` compila con clang 18 y el wasi-sysroot 24 (con los builtins de
wasi-sdk 24) a `bishop.wasm` (56 KB, sha1 `a90aebe2…`). Su base64url va en
`_parches/bishop/wasm_b64.txt` y `_parches/_bishop.py` lo mete en el html.

**Las exportaciones.** `bsh_init(sr)`, `bsh_patch()` (156 bytes del VCED),
`bsh_aplicar()`, `bsh_on(nota, vel, id)`, `bsh_off(id)`, `bsh_expr(id, pb,
presión)`, `bsh_ctl(k, v)` (0 inflexión 0–16383, 1 rueda, 2 presión, 3
aliento, 4 pedal, 5/6 rango de inflexión, 7 portamento, 8 glissando, 9–16
rango y destino de rueda, presión, aliento y pedal (a 0: los lleva la matriz), 17 afinación en unidades
de msfa, 18 motor (0 MARK I, 1 OPL, 2 moderno), 19 voces, 20 mono, 22 rango
MPE), `bsh_fx(corte, reso, ganancia)`; para la matriz, por voz k (0–15):
`bsh_voz_id(k)` (la identidad de la nota que suena, −1 si calla),
`bsh_voz_tono(k, semitonos)`, `bsh_voz_gan(k, g)`, `bsh_voz_op(k, op, dB)`
(op 0 = OP1) y `bsh_voz_fb(k, realimentación, prof. de tono, prof. de
amplitud)`; `bsh_bloque()` (64 muestras en
`bsh_salida()`; devuelve las voces vivas), `bsh_panico()`.

**Las voces de fábrica** (`voces/`). Los bancos que trae Dexed (`Dexed_01`
y `SynprezFM_01…32`, en `Resources/Builtin` del repositorio; `DEXED_PGM`
apunta a la carpeta descomprimida): `lista.mjs` quita las repetidas (1.051),
`nivelar.mjs` pone a cada una su categoría —por el nombre y, si no, por
cómo suena una nota— y el volumen que la deja a −20 LUFS en la frase de
prueba de su categoría con el pico bajo −1 dBFS; deja fuera las cuatro que
casi no suenan en su frase (1.047). `gen_presets.mjs` escribe
`_parches/bishop/presets_bishop.js`. `cpu.mjs` mide 16 voces: ~3 % de un
núcleo en el peor caso.

**Comprobado** (`_pruebas/probar_bishop.mjs`): La4 a 440 Hz ±0 ct a 44,1, 48 y
96 kHz, la inflexión, la polifonía, el cero exacto al dormir, la memoria del
DX7 y los .syx ida y vuelta, el nivel de una muestra de cada categoría, el
panel, la guía y los textos. `probar_dormir.mjs solo=bishop`: igual muestra a
muestra con el sueño del motor nativo.
