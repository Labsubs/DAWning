# elements-wasm · el motor de Elemental y Modalic

El código de **Elements** de Mutable Instruments (Émilie Gillet, licencia MIT),
compilado a WebAssembly. Es lo que suena en **Elemental** (el instrumento) y en
**Modalic** (el efecto). El binario va en `dawning.html` en base64 url-safe, sin
relleno, en la constante `ELM_WASM_B64` del banner **ELEMENTAL · EL MOTOR** del
worklet.

## Qué hay aquí

- `elem.cc` — el envoltorio. Es `Part::Process` (`elements/dsp/part.cc`) copiado
  con tres cambios: hasta **cuatro voces**, cada una con su `Patch`, su nota, su
  fuerza y su puerta; **una reverb** para todas, que lee sus mandos de `glob`; y
  las **entradas externas** (GOLPE y SOPLO) sólo a la voz 0, con la puerta de
  ruido de `FillBuffer` (`elements.cc`), para Modalic. Lo demás —`Voice`,
  `OminousVoice`, `Reverb`, las tablas— va sin tocar, salvo la cuerda (abajo).
  Dos añadidos que no cambian lo que suena: `kAntiDen`, ±1e-18 alternado en la
  entrada de GOLPE de cada voz (sin él, x86 y WebAssembly, que no tienen
  *flush-to-zero*, se arrastraban con números subnormales: de ~3 % a más de
  un núcleo entero en las colas), y `elem_panico`, que vacía las voces y la
  reverb si sale un NaN.
- `afinada/elements/dsp/string.cc` y `string.h` — la cuerda afinada (6-dic-2026,
  ver abajo): copias de los de eurorack con sus cambios. `build.sh` pone
  `afinada/` delante de `src/` y compila este `string.cc` en lugar del de `src/`.
- `build.sh` — compila con **clang 18** a `wasm32-wasi` y el **wasi-sysroot 24**
  (`SYSROOT=` si no está en `/tmp/wasi-sysroot-24.0`): `-O2 -DTEST
  -fno-exceptions -fno-rtti -mnontrapping-fptoint -mbulk-memory`, sin entrada y
  sin importaciones. Sale `elem.wasm`, 411.881 bytes (399.674 antes de la
  cuerda afinada).
- `traer.sh` — trae eurorack en `f4cfa7697095a28d292bff758beb51deb49b5a86` y
  stmlib en `d18def816c51d1da0c108236928b2bbd25c17481` a `src/` (sin versionar).
- `elem.wasm` — el binario que lleva el HTML.
- `oraculo.cc`, `guion.mjs`, `correr.mjs`, `comparar.mjs` — la comparación a mano
  con el original: `guion.mjs` escribe un guion de bloques (notas, timbres,
  modelos, OMINOUS, entradas), `oraculo.cc` lo corre con `Part` (para el wasm de
  ahora, compilado con la cuerda de `afinada/`, como hace
  `_pruebas/elemental/traer.sh`) y
  `correr.mjs` con el wasm; `comparar.mjs` cuenta las muestras distintas. La
  prueba de verdad es `_pruebas/probar_elemental.mjs`, que hace lo mismo con el
  wasm sacado del HTML (su oráculo lo monta `_pruebas/elemental/traer.sh`).
- `lento.mjs` — mide cuánto tarda el wasm a pelo.

## Rehacerlo

```sh
sh traer.sh
sh build.sh
sha1sum elem.wasm     # d94e4015e7dcdcedd9eda012991969c9ee3bf8f7
```

Sale **igual bit a bit** (comprobado el 8-nov-2026 desde un clon limpio, y
otra vez el 6-dic-2026 con la cuerda afinada; el de antes era
`5bcb6cb8d2cc412cd496d6937fa57eeb8a071f11`). Para
meterlo en el HTML: `_parches/elemental/wasm_b64.txt` es el base64 url-safe sin
relleno de `elem.wasm`, y `_parches/_elemental.py` lo pone.

## La cuerda afinada (6-dic-2026)

Los modelos CUERDA y CUERDAS (y las cuerdas de Modalic) sonaban altos: de +4 a
+25 centésimas según la nota, más de dos semitonos con la **Geometría** a 50, y
CUERDAS de +16 a +46. La vuelta del bucle de `String` no medía un periodo:

- descontaba el retardo del filtro de amortiguación con `lut_svf_shift`, que es
  la fase del filtro **analógico**, y el del bucle es el de su transformada
  bilineal;
- no descontaba el adelanto del bloqueador de continua que se mezcla con la
  Geometría por debajo de 0,24 (el puente curvo), ni la fase del pasatodo de la
  rigidez (por encima de 0,26);
- y la FM del puente curvo no tiene media cero: acorta la cuerda al tocarla.

`afinada/elements/dsp/string.cc` calcula el retardo para que la fase de todo el
bucle a la frecuencia de la nota sea justo una vuelta (`Afinar`: Newton de 8
pasos fijos, en `double`, acotado, con la fase compleja exacta del pasatodo
fraccionario; se guarda y sólo se rehace si cambian el periodo, el corte o la
dispersión). A la FM del puente se le quita su media (`bridge_mean_`, un paso
bajo de cuatro periodos), y el pasatodo de la rigidez lee con retardo
fraccionario en lugar de entero, para que la nota pueda caer en su sitio. La
tabla vieja sólo se usa por debajo de 11,7 Hz.

Medido: CUERDA a ±0,5 centésimas en toda la Geometría y las notas; CUERDAS a ±2;
MODAL y OMINOUS, iguales bit a bit que antes; el wasm, igual que el oráculo
nativo (en `double`, con iteraciones fijas y el resultado en `float`, no
depende de la libm). Gasta algo más: CUERDA de +2 a +6 %; CUERDAS con un LFO en
el Brillo, de +13 a +19 % (rehace la cuenta en cada bloque).

## OMINOUS y la conversión de float a uint32

`OminousVoice::SineFm` convierte `fm * 2147483648.0f` a `uint32_t`; con valores
negativos o por encima de 2³² eso es comportamiento indefinido en C++. El
procesador ARM del módulo **satura**, y WebAssembly con
`-mnontrapping-fptoint` también, así que el wasm suena como el aparato. En x86
el oráculo sale distinto; por eso `_pruebas/elemental/traer.sh` le cambia esa
línea por la conversión saturada antes de compilarlo. En un Mac con ARM no hace
falta, y no cambia nada.

## Licencias

El código de Elements y stmlib es MIT (su aviso va en el banner del worklet);
`elem.cc`, como DAWning, GPL-3.0-only.
