#!/bin/sh
# LXRDrums → WebAssembly. clang 18 + wasm-ld y el sysroot de wasi-sdk 24 (sólo
# sus cabeceras y la libm de musl: el binario no importa nada).
#   git clone https://github.com/erica-synths/lxr-desktop-app lxr && (cd lxr && git checkout a43cd4fcda23ec3d577dc425261c3eb28bd5abff)
#   curl -LO https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-24/wasi-sysroot-24.0.tar.gz && tar xzf wasi-sysroot-24.0.tar.gz
#   sh build.sh
set -e
SYS=${SYSROOT:-wasi-sysroot-24.0}
E=lxr/Core/Src/Soundengine
python3 extraer.py $E/MIDI/MidiParser.c gen/MidiParser_cc.c
SRCS="lxr.c media.c gen/MidiParser_cc.c lxr/Core/Src/Parameters.c $E/FxBus.c $E/MIDI/ParameterArray.c \
 $E/DSPAudio/1PoleLp.c $E/DSPAudio/BufferTools.c $E/DSPAudio/CymbalVoice.c $E/DSPAudio/Decay.c \
 $E/DSPAudio/DrumVoice.c $E/DSPAudio/HiHat.c $E/DSPAudio/Oscillator.c $E/DSPAudio/ResonantFilter.c \
 $E/DSPAudio/Samples.c $E/DSPAudio/SlopeEg2.c $E/DSPAudio/Snare.c $E/DSPAudio/distortion.c \
 $E/DSPAudio/dither.c $E/DSPAudio/lfo.c $E/DSPAudio/mixer.c $E/DSPAudio/modulationNode.c \
 $E/DSPAudio/snapEg.c $E/DSPAudio/squareRootLut.c $E/DSPAudio/transientGenerator.c \
 $E/DSPAudio/transientTables.c $E/DSPAudio/wavetable.c \
 $E/DSPAudio/FX/Compressor.c $E/DSPAudio/FX/Delay.c $E/DSPAudio/FX/Distortion.c $E/DSPAudio/FX/FxRamBuffer.c \
 $E/DSPAudio/FX/Ringmod.c"
clang --target=wasm32-wasi --sysroot=$SYS -O2 -mnontrapping-fptoint -mbulk-memory -Ishim -Ilxr/Core/Inc \
  -Wno-everything -nostartfiles -nodefaultlibs -Wl,--no-entry -Wl,-z,stack-size=65536 -Wl,--strip-all \
  -o lxr.wasm $SRCS -lc
ls -l lxr.wasm
