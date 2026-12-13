#!/bin/sh
# BISHOP-WASM · compila el motor de Dexed con su envoltorio (bishop.cc).
# clang 18, wasm32-wasi, el sysroot de wasi-sdk 24 (con libc++) y sus builtins:
#   https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-24
#   wasi-sysroot-24.0.tar.gz y libclang_rt.builtins-wasm32-wasi-24.0.tar.gz, en /tmp.
# Antes: sh traer.sh. Sale bishop.wasm, sin importaciones.
set -e
cd "$(dirname "$0")"
SYS=${SYSROOT:-/tmp/wasi-sysroot-24.0}
RT=${RTLIB:-/tmp/libclang_rt.builtins-wasm32-wasi-24.0}
RD=/tmp/bishop-rtdir
mkdir -p $RD/lib/wasi && cp $RT/libclang_rt.builtins-wasm32.a $RD/lib/wasi/
[ -d $RD/include ] || cp -r "$(clang -print-resource-dir)/include" $RD/
M=src/msfa
clang++ --target=wasm32-wasi --sysroot=$SYS -resource-dir=$RD -O2 -std=c++17 -fno-exceptions -fno-rtti \
  -mnontrapping-fptoint -mbulk-memory -Ishim/inc -Isrc -Wno-everything -nostartfiles -nodefaultlibs \
  -Wl,--no-entry -Wl,-z,stack-size=65536 -Wl,--strip-all -Wl,--gc-sections \
  -Wl,--export=__wasm_call_ctors -Wl,--export=bsh_patch -Wl,--export=bsh_salida -Wl,--export=bsh_aplicar -Wl,--export=bsh_bloque -Wl,--export=bsh_ctl -Wl,--export=bsh_expr -Wl,--export=bsh_fx -Wl,--export=bsh_init -Wl,--export=bsh_n -Wl,--export=bsh_off -Wl,--export=bsh_on -Wl,--export=bsh_panico -Wl,--export=bsh_sostener -Wl,--export=bsh_vivas -Wl,--export=bsh_voz_id -Wl,--export=bsh_voz_op -Wl,--export=bsh_voz_fb -Wl,--export=bsh_voz_gan -Wl,--export=bsh_voz_tono  \
  -o bishop.wasm bishop.cc $M/dx7note.cc $M/env.cc $M/exp2.cc $M/fm_core.cc $M/fm_op_kernel.cc $M/freqlut.cc \
  $M/lfo.cc $M/pitchenv.cc $M/porta.cpp $M/sin.cc src/engine/EngineMkI.cpp src/engine/EngineOpl.cpp src/PluginFx.cpp \
  -L$RD/lib/wasi -lc++ -lc -lm -lclang_rt.builtins-wasm32
ls -l bishop.wasm
