# Morty · el motor

`morty.wasm` es el motor de **Matrix 6000** (Conte Audio Lab, GPL-3.0-only,
github.com/fredconte-code/matrix-6000, commit 6ce6b02) con el envoltorio
`morty.c` (Labsubs, GPL-3.0-only). La voz (`src/mx_cem.c`) viene de
Retromulator (discoDSP, George Reales) por MTRX-1K (GPR Music Project),
GPL-3.0. Según su autor, no lleva la ROM de Oberheim ni la necesita (`LICENSING.md`
de su repositorio).

## Qué hay

- `src/`: los archivos de `app/engine/` del repositorio, con los cambios de
  abajo; cada uno conserva su cabecera.
- `morty.c`: doce voces (dos placas), robo de voces, unísono, expresión por
  nota, estéreo, deriva, afinación. Lo que exporta está comentado en él.
- `sonidos.tsv`: los sonidos del repositorio (`app/presets/presets.tsv`).
  Se usan los cien primeros.
- `build.sh`: compila con clang 18 y wasm-ld, sin libc. Sale sin
  importaciones.
- `nivelar.cjs`: pone categoría y volumen a los cien y escribe
  `datos/presets/mty-fab.js`. Pasarlo otra vez si cambia el sonido del motor.

## Cambios en `src/`

- `mx_synth.h`: la frecuencia de muestreo es una variable (`mx_rate`), no 48 kHz.
- `os_voice.c`: el tono suma la afinación, la inflexión con su rango y la
  expresión de cada nota (`mty_tono`, `mty_afina`, `mty_rueda`, en 1/256 de
  semitono); el LFO puede avanzar al tempo (`mty_paso`), guardando el resto de
  la fase al dar la vuelta.

En `morty.c`, fuera del motor: los disparos externos pasan a ser de cada nota
(aquí no hay entrada de disparo); la envolvente 2 disparada por el LFO 1 pide
siempre la tecla; la nota nueva no espera su turno en la ronda.

## Rehacerlo

    sh build.sh
    node -e "const b=require('fs').readFileSync('morty.wasm').toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');require('fs').writeFileSync('../../datos/binarios/mty-wasm-b64.js','const MTY_WASM_B64 = \''+b+'\';\n')"
    node nivelar.cjs
    (y en la raíz) bash montar.sh
