#!/bin/sh
# BISHOP-WASM · trae el motor de Dexed (msfa, los motores MARK I y OPL y el
# filtro de salida) en el commit del wasm que lleva dawning.html, en ./src
# (sin versionar). Después: sh build.sh
set -e
cd "$(dirname "$0")"
if [ ! -d src/msfa ]; then
  rm -rf src dexed
  git clone -q https://github.com/asb2m10/dexed dexed
  git -C dexed checkout -q c314161a25409519dcb9eb15011273f6f554dde1
  mkdir -p src/engine
  cp dexed/source/msfa/*.cc dexed/source/msfa/*.cpp dexed/source/msfa/*.h src/ 2>/dev/null || true
  mkdir -p src/msfa && mv src/*.cc src/*.cpp src/*.h src/msfa/
  rm -f src/msfa/tuning.cc
  cp dexed/source/engine/EngineMkI.* dexed/source/engine/EngineOpl.* src/engine/
  cp dexed/source/PluginFx.cpp dexed/source/PluginFx.h src/
  cp dexed/LICENSE src/LICENSE-dexed
  rm -rf dexed
  patch -p0 < matriz.diff   # lo que cambia DAWning para la matriz (LEEME)
fi
echo "listo: src/msfa, src/engine y src/PluginFx"
