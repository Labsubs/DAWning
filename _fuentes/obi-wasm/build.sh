#!/bin/sh
# OBI-WASM · compila el motor de OB-Xf con su envoltorio (obi.cc), con SIMD de 128 bits.
# clang 18, wasm32-wasi, el sysroot de wasi-sdk 24 (con libc++) y sus builtins:
#   https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-24
#   wasi-sysroot-24.0.tar.gz y libclang_rt.builtins-wasm32-wasi-24.0.tar.gz, en /tmp.
# Antes: sh traer.sh (copia src/engine de OB-Xf y lo adapta; deja libs/ con simde y sst).
# Sale obi.wasm, sin importaciones.
set -e
cd "$(dirname "$0")"
SYS=${SYSROOT:-/tmp/wasi-sysroot-24.0}
RT=${RTLIB:-/tmp/libclang_rt.builtins-wasm32-wasi-24.0}
RD=/tmp/obi-rtdir
L=${LIBS:-libs}
mkdir -p $RD/lib/wasi && cp $RT/libclang_rt.builtins-wasm32.a $RD/lib/wasi/
[ -d $RD/include ] || cp -r "$(clang -print-resource-dir)/include" $RD/
EXPS=""
for e in obi_init obi_valores obi_np obi_aplicar obi_on obi_off obi_sostener obi_bend obi_mod obi_bend_canal obi_mpe_rango obi_tempo obi_panico obi_salida obi_bloque obi_vivas; do EXPS="$EXPS -Wl,--export=$e"; done
clang++ --target=wasm32-wasi --sysroot=$SYS -resource-dir=$RD -O2 -std=c++20 -fno-exceptions -fno-rtti \
  -msimd128 -mnontrapping-fptoint -mbulk-memory -DNDEBUG -DSIMDE_FLOAT16_API=SIMDE_FLOAT16_API_PORTABLE -DSIMDE_FAST_ROUND_TIES -DSIMDE_FAST_CONVERSION_RANGE \
  -Ishim -Isrc -Isrc/core -Isrc/engine -I. -I$L/simde -I$L/sst-basic-blocks/include -I$L/sst-cpputils/include \
  -Wno-everything -nostartfiles -nodefaultlibs \
  -Wl,--no-entry -Wl,-z,stack-size=262144 -Wl,--strip-all -Wl,--gc-sections -Wl,--export=__wasm_call_ctors $EXPS \
  -o obi.wasm obi.cc -L$RD/lib/wasi -lc++ -lc -lm -lclang_rt.builtins-wasm32
ls -l obi.wasm
