# lxr-wasm · el motor de LXRDrums

El motor de sonido del firmware del **LXR-02** de Erica Synths, compilado a
WebAssembly para **LXRDrums**. `lxr.wasm` es el binario que va incrustado en
`dawning.html` (`LXR_WASM_B64`, banner `LXRDRUMS · EL MOTOR`); esta carpeta es su
**código fuente correspondiente** en el sentido de la GPL-3.0.

## Licencia

- El código del LXR: Copyright (C) 2012-2026 Erica Synths, **GPL-3.0-only** con
  los permisos y las condiciones adicionales de su `NOTICE.md` (copiado aquí como
  `NOTICE-LXR.md`). El texto de la licencia está en `LICENSE`, en la raíz del
  repositorio.
- El envoltorio (`lxr.c`, `media.c`), los sustitutos de cabeceras (`shim/`) y los
  scripts: Copyright (C) 2026 Labsubs, GPL-3.0-only.
- **Es una versión modificada** del firmware y **no está aprobada por Erica
  Synths**; «Erica Synths», «LXR» y «LXR-02» son marcas suyas.

## De dónde sale

- El código: <https://github.com/erica-synths/lxr-desktop-app>, commit
  `a43cd4fcda23ec3d577dc425261c3eb28bd5abff`. Se usa su `Core/`.
- Las cabeceras de C y la libm: el sysroot de wasi-sdk 24
  (`wasi-sysroot-24.0.tar.gz`). El binario no importa nada.
- El compilador: clang 18 con `--target=wasm32-wasi`.

## Qué se compila y qué cambia

Se compilan, **sin tocarlos**, las voces (`DrumVoice`, `Snare`, `Cymbal`,
`HiHat`), los osciladores, filtros, envolventes, LFO, la modulación, el bus de
efectos con su distorsión, anillo, compresor y retardo, `Parameters.c` y
`ParameterArray.c`. De `MidiParser.c` sólo entra el tramo que traduce un
parámetro a la voz (`midiParser_ccHandler`): `extraer.py` lo copia literal a
`gen/MidiParser_cc.c`. La reverb no entra: el firmware la tiene apagada
(`USE_REVERB 0`).

Lo que cambia, todo en `lxr.c`:

- el mezclador de bloques (`mixer_calcNextSampleBlock`) va copiado en
  `lxr_bloque()`, con dos diferencias: cada voz puede salir aparte
  (`lxr_aparte`) para la Drum Aux de DAWning, y entonces no suena en la mezcla
  ni entra en el efecto;
- el secuenciador, el menú, el panel, la USB, la UART y la tarjeta no están: el
  motor sólo lee de ellos el tempo, que llega por `lxr_tempo()`;
- el generador aleatorio de la máquina es un xorshift32 con semilla, para que
  dos renders del mismo proyecto salgan iguales;
- los faders de volumen del aparato están a fondo.

Los `shim/` sustituyen las cabeceras del microcontrolador (HAL de ST, CMSIS) y
del panel: las instrucciones DSP de ARM que usa el motor (`__QADD16`,
`__PKHBT`, `__SSAT`…) están escritas en C con el mismo resultado.

## Cómo se rehace

```sh
git clone https://github.com/erica-synths/lxr-desktop-app lxr
(cd lxr && git checkout a43cd4fcda23ec3d577dc425261c3eb28bd5abff)
curl -LO https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-24/wasi-sysroot-24.0.tar.gz
tar xzf wasi-sysroot-24.0.tar.gz
sh build.sh                              # → lxr.wasm
python3 tablas/gen.py lxr tablas/lxr_tablas.json
```

`tablas/lxr_tablas.json` lleva lo que la interfaz lee del aparato: el número de
cada parámetro (`Parameters.h`), el kit de fábrica (`initKit.c`) y la tabla de
destinos de modulación (`modTargets` de `menu/Cc2Text.c`). Después,
`_parches/_lxrdrums.py` mete el binario y las tablas en el HTML, y
`_pruebas/probar_lxrdrums.mjs` compara lo que suena en DAWning con este binario
corrido a pelo, muestra a muestra.
