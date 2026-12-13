#!/bin/sh
set -e
SYS=${SYSROOT:-/tmp/wasi-sysroot-24.0}
E=src/elements; S=src/stmlib
# (6-dic-2026) La cuerda afinada: afinada/ va delante de src/ (su string.h, con
# los miembros nuevos) y su string.cc en lugar del de src/. Ver LEEME.md.
clang++ --target=wasm32-wasi --sysroot=$SYS -O2 -DTEST -fno-exceptions -fno-rtti -mnontrapping-fptoint -mbulk-memory \
  -Iafinada -Isrc -Wno-everything -nostartfiles -nodefaultlibs -Wl,--no-entry -Wl,-z,stack-size=65536 -Wl,--strip-all \
  -Wl,--export=__wasm_call_ctors \
  -o elem.wasm elem.cc $E/dsp/exciter.cc $E/dsp/multistage_envelope.cc $E/dsp/ominous_voice.cc $E/dsp/resonator.cc \
  afinada/elements/dsp/string.cc $E/dsp/tube.cc $E/dsp/voice.cc $E/resources.cc $S/dsp/units.cc $S/utils/random.cc -lc -lm
ls -l elem.wasm
