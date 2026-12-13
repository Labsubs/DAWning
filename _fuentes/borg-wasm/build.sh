#!/bin/sh
# BORG-WASM · compila setBfree (tonegen, vibrato, preamplificador, reverb y Leslie) con su
# envoltorio (borg.c). clang 18, wasm32-wasi, el sysroot de wasi-sdk 24 y sus builtins, en /tmp:
#   https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-24
# Antes: sh traer.sh (trae setBfree en su commit a sbf/). Sale borg.wasm, sin importaciones.
set -e
cd "$(dirname "$0")"
SYS=${SYSROOT:-/tmp/wasi-sysroot-24.0}
RT=${RTLIB:-/tmp/libclang_rt.builtins-wasm32-wasi-24.0}
RD=/tmp/borg-rtdir
S=${SBF:-sbf}
mkdir -p $RD/lib/wasi && cp $RT/libclang_rt.builtins-wasm32.a $RD/lib/wasi/
[ -d $RD/include ] || cp -r "$(clang -print-resource-dir)/include" $RD/
EXPS=""
for e in borg_init borg_ncfg borg_nctl borg_cfg borg_rehacer borg_ctl borg_on borg_off borg_panico borg_salida borg_bloque borg_teclas; do EXPS="$EXPS -Wl,--export=$e"; done
F="$S/src/midi.c $S/src/cfgParser.c $S/src/program.c $S/src/vibrato.c $S/src/state.c $S/src/tonegen.c $S/src/pgmParser.c $S/src/memstream.c $S/b_whirl/eqcomp.c $S/b_whirl/whirl.c $S/b_overdrive/overdrive.c $S/b_reverb/reverb.c"
clang --target=wasm32-wasi --sysroot=$SYS -resource-dir=$RD -O2 -std=gnu99 -msimd128 -mbulk-memory -mnontrapping-fptoint \
  -DNDEBUG -DLV2SYNTH -D_GNU_SOURCE -DHAVE_MEMSTREAM -I$S/src -I$S/b_overdrive -I$S/b_reverb -I$S/b_whirl -I. -w \
  -nostartfiles -Wl,--no-entry -Wl,-z,stack-size=262144 -Wl,--strip-all -Wl,--gc-sections -Wl,--export=__wasm_call_ctors $EXPS \
  -o ${OUT:-borg.wasm} borg.c wasi_stub.c $F -L$RD/lib/wasi -lc -lm -lclang_rt.builtins-wasm32
ls -l borg.wasm
