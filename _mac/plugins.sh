#!/bin/bash
# ============================================================================
# DAWning para Mac · fase 5: monta el ayudante de plugins y el addon
#
#   bash ~/Documents/Dawning\ Files/_mac/plugins.sh
#
# 1. El addon (_mac/addon → _mac/motor/motor1.node), que ahora lanza los
#    ayudantes y les pasa el audio (plugins.rs).
# 2. El ayudante (_mac/ayudante → _mac/motor/dawning-plugin), con rack 0.4.8
#    parcheado (_mac/ayudante/rack/parche.sh, sobre los parches de la fase 0
#    en _motor/c) y clack-host. Compila en ~/tmp/dawning-mac.
# Los dos se ponen en su sitio con `mv` (un archivo nuevo): un motor que esté
# sonando sigue con el que tenía cargado, sin caerse. El código nuevo entra
# al volver a abrir DAWning (Mac).
# Necesita cargo (Rust) y CMake (el del sistema o el que bajó fase0_c.sh).
# PROBAR=1 (4-dic-2026): sólo el ayudante, y sin ponerlo en su sitio: queda en
# ~/tmp/dawning-mac/target/release/dawning-plugin, para probarlo en el banco
# (DAWNING_AYUDANTE o la variable EXE de cada prueba) antes de que lo use DAWning.
# ARA 2 (fase A1, `claude/ara2.md`): el ayudante lleva un anfitrión de ARA
# (_mac/ayudante/ara) con el ARA SDK 2.3.0 de Celemony (Apache 2.0), que se
# baja una vez a ~/tmp/dawning-ara/ARA_SDK (el mismo de _mac/ara/hacer.sh).
# Sin él, el ayudante sale igual, sin ARA.
# ============================================================================
set -o pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"; CARPETA="$(dirname "$AQUI")"; OBRA="$HOME/tmp/dawning-mac"
mkdir -p "$OBRA"
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
poner() { cp "$1" "$2.nuevo" && mv -f "$2.nuevo" "$2"; }

echo "== 1 · el addon (motor1.node)"
if [ -n "${PROBAR:-}" ]; then echo "(PROBAR: el addon no se toca)"
elif CARGO_TARGET_DIR="$HOME/tmp/dawning-motor1/target" cargo build --release --manifest-path "$AQUI/addon/Cargo.toml" 2>&1 | grep -vE "^\s+(Compiling|Downloaded|Downloading|Locking|Adding|Checking)" | tail -30; then
  [ -f "$HOME/tmp/dawning-motor1/target/release/libmotor1.dylib" ] && poner "$HOME/tmp/dawning-motor1/target/release/libmotor1.dylib" "$AQUI/motor/motor1.node" && echo "motor1.node al día"
fi

echo "== 2 · el ayudante de plugins (dawning-plugin)"
if ! command -v cmake >/dev/null; then
  CD=$(ls -d "$HOME"/tmp/dawning-motor0/cmake-*-macos-universal 2>/dev/null | head -1)
  [ -n "$CD" ] && export PATH="$CD/CMake.app/Contents/bin:$PATH"
fi
command -v cmake >/dev/null || { echo "FALTA cmake: bash _motor/fase0_c.sh lo baja"; exit 1; }
RP="$OBRA/rack-parche"
MARCA=$(cat "$AQUI/ayudante/rack/"* "$CARPETA/_motor/c/parche_rack.pl" "$CARPETA/_motor/c/parche_rack_buffers.pl" | md5)
if [ "$(cat "$RP/.parcheado" 2>/dev/null)" != "$MARCA" ]; then
  ORIG=$(ls -d "$HOME"/.cargo/registry/src/*/rack-0.4.8 2>/dev/null | head -1)
  [ -n "$ORIG" ] || { cargo fetch --manifest-path "$AQUI/ayudante/Cargo.toml" >/dev/null 2>&1; ORIG=$(ls -d "$HOME"/.cargo/registry/src/*/rack-0.4.8 | head -1); }
  [ -n "$ORIG" ] || { echo "FALTA rack 0.4.8 (cargo fetch)"; exit 1; }
  # el SDK de VST3 que bajó la fase 0, para no bajarlo otra vez
  if [ ! -d "$RP/rack-sys/external/vst3sdk" ]; then
    SDK=$(ls -d "$HOME"/tmp/dawning-motor0/rack-parche/rack-sys/external/vst3sdk "$HOME"/tmp/dawning-motor0/target-c/release/build/rack-*/out/vst3sdk 2>/dev/null | head -1)
    [ -n "$SDK" ] && mkdir -p "$RP/rack-sys/external" && cp -R "$SDK" "$RP/rack-sys/external/vst3sdk" && echo "SDK de VST3 de la fase 0"
  fi
  bash "$AQUI/ayudante/rack/parche.sh" "$ORIG" "$RP" || { echo "FALLA el parche de rack"; exit 1; }
  rm -rf "$OBRA"/target/release/build/rack-* "$OBRA"/target/release/.fingerprint/rack-*   # que recompile su C++
  echo "$MARCA" > "$RP/.parcheado"
fi
ARA_SDK="$HOME/tmp/dawning-ara/ARA_SDK"
if [ ! -f "$ARA_SDK/ARA_Library/Dispatch/ARAHostDispatch.cpp" ]; then
  mkdir -p "$(dirname "$ARA_SDK")" && rm -rf "$ARA_SDK"
  git clone -q --depth 1 --branch releases/2.3.0 --recursive --shallow-submodules https://github.com/Celemony/ARA_SDK.git "$ARA_SDK" \
    || echo "AVISO: no se ha podido bajar el ARA SDK: el ayudante sale sin ARA"
fi
export DAWNING_ARA_SDK="$ARA_SDK"
CARGO_TARGET_DIR="$OBRA/target" cargo build --release --manifest-path "$AQUI/ayudante/Cargo.toml" --config "patch.crates-io.rack.path=\"$RP\"" > "$OBRA/ayudante.log" 2>&1
CR=$?
grep -vE "^\s+(Compiling|Downloaded|Downloading|Locking|Adding)" "$OBRA/ayudante.log" | tail -60
B="$OBRA/target/release/dawning-plugin"
# (si cargo falla, el binario de antes sigue ahí y es más nuevo que main.rs: se mira su salida)
[ $CR -eq 0 ] && [ -x "$B" ] || { echo "FALLA la compilación del ayudante (cargo $CR)"; exit 1; }
if [ -n "${PROBAR:-}" ]; then echo "PROBAR: $B ($(stat -f%z "$B") bytes), sin ponerlo en _mac/motor"; exit 0; fi
poner "$B" "$AQUI/motor/dawning-plugin" && chmod +x "$AQUI/motor/dawning-plugin"
echo "HECHO: _mac/motor/dawning-plugin ($(stat -f%z "$AQUI/motor/dawning-plugin") bytes) y _mac/motor/motor1.node"
