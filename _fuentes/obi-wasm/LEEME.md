# obi-wasm · el motor de Obi

Obi es el motor de **OB-Xf** (surge-synthesizer/OB-Xf, GPL-3.0-or-later, commit 6c1d73f)
compilado a WebAssembly, sin importaciones, para el worklet `obi-proc` de `dawning.html`.

## Compilar

    sh traer.sh     # simde, sst-basic-blocks y sst-cpputils en sus commits
    sh build.sh     # clang 18 + wasi-sysroot 24 → obi.wasm (sin importaciones)

Después, el base64url de `obi.wasm` va en `OBI_WASM_B64` (`_parches/obi/wasm_b64.txt`)
y `python3 _parches/_obi.py` lo mete en el html.

`-DSIMDE_FAST_ROUND_TIES -DSIMDE_FAST_CONVERSION_RANGE` no son opcionales: sin ellas
`_mm_cvtps_epi32` se hace con `roundf` escalar y el motor gasta casi el doble.
16 voces a 48 kHz ≈ 3,6 % de un núcleo (HQ ≈ 6,3 %); el nativo x86, 2,95 %.

## Lo que cambia respecto a OB-Xf

- `src/engine/MidiMap.h` fuera; `Program.h` reducido; `SynthParam.h` sólo con los ID.
- `Motherboard.h`: el registro (`std::ostringstream`) es `ObiNulo`; `configuration.h`: `OBLOG` vacío.
- `shim/`: lo poco de JUCE que usa el motor (MathConstants, jlimit, Random, String…),
  `FastMathApproximations::sin`, `getPitch` y un MTS-ESP vacío.
- `obi.cc`: cada nota por su canal (1..15) con MPE encendido y rango 48, para que la
  inflexión por nota llegue sólo a esa nota. `allSoundOff` del motor sólo suelta el
  canal 0: `obiSilencio` suelta los 16 (pánico y cambio de HQ). `obi_vivas` mira
  `anySounding` primero (las marcas de voz se quedan viejas en reposo).
- `gen/`: `orden.txt` (los 104 mandos), `meta.json` (de `meta.py`: rangos y valores de
  partida), `def.h` y `tabla.h` (índice → `processXxx`).

## Voces de fábrica (voces/)

    python3 voces/extraer.py "<OB-Xf>/assets/installer/Surge Synth Team/OB-Xf/Patches" gen/orden.txt gen/meta.json patches.json
    node voces/nivelar.mjs            # → niveladas.json (−20 LUFS, pico < −1 dBFS)
    node voces/gen_presets.mjs <rotulos_obi.js> presets_obi.js

Los 621 patches de fábrica son CC0; se quedan 619 (Init/Default fuera, y dos casi mudos).
UnisonVoices de patches anteriores al 13-dic-2025 se migra como hace OB-Xf.

## Tocado a mano después (21-dic-2026)

Siete niveles de `OBI_FAB_I` (Woodblock, Reeder, OBX Jet, Brass Section Chords, Blastine,
Pacer, Early Piano) van ajustados con la app, por `renderRango`, que no da siempre lo mismo que
el motor suelto. Y **Kick Softer** no sonaba: es el filtro oscilando solo, sin ningún
oscilador ni ruido que lo arranque. `nivelar.mjs` lo midió detrás de otro patch, con el filtro
todavía moviéndose; en un Obi recién puesto daba −67 LUFS. Lleva ahora el pulso del oscilador
1 (`q1` = 1, `m1` = 1 en su sitio de `OBI_FAB`), que lo arranca igual en cada golpe. Si se
rehace el banco, hay que volver a ponerlo.
