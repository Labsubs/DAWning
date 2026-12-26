#!/bin/bash
# ============================================================================
# DAWning para Windows · monta «DAWning» con el motor nativo y su instalador
# (port a Windows, fase 5, 18-dic-2026). Corre en Git Bash (lo usa el CI:
# .github/workflows/windows.yml, rama windows).
#
#   bash _windows/hacer.sh [destino]        (de fábrica, ./DAWning-windows-x64)
#
# Como _mac/linux/hacer.sh: baja Electron (el mismo, 45.3.2), compila el
# motor (motor1.node: WASAPI y ASIO) y el ayudante de plugins (VST3 y CLAP:
# rack parcheado), y deja una carpeta autónoma con DAWning.exe y, en
# resources/app, la carcasa (_mac/app), el motor (_mac/motor), servidor.py y
# dawning.html, con la marca `autonoma`. El icono de DAWning.exe, con rcedit.
# Con INSTALADOR=1, además DAWning-Setup-x64.exe (NSIS: makensis en el PATH).
#
# Pide cargo (Rust, MSVC), curl, unzip o 7z, node; para los plugins, cmake y
# perl (los de Git Bash y Visual Studio valen). SIN_PLUGINS=1 se los salta.
# ============================================================================
set -euo pipefail
AQUI="$(cd "$(dirname "$0")/.." && pwd)/_mac"
CARPETA="$(dirname "$AQUI")"
W="$CARPETA/_windows"
EV=45.3.2
DEST="${1:-$CARPETA/DAWning-windows-x64}"
CACHE="${LOCALAPPDATA:-$HOME/AppData/Local}/dawning-obra"; CACHE="$(cygpath -u "$CACHE" 2>/dev/null || echo "$CACHE")"
ZIP="$CACHE/electron-v$EV-win32-x64.zip"
VERSION=$(node -p "require('$(cygpath -m "$AQUI/app/package.json" 2>/dev/null || echo "$AQUI/app/package.json")').version")

echo "== 1 · Electron $EV (win32-x64)"
mkdir -p "$CACHE"
if [ ! -f "$ZIP" ]; then
  curl -fL --progress-bar -o "$ZIP.part" "https://github.com/electron/electron/releases/download/v$EV/electron-v$EV-win32-x64.zip"
  mv "$ZIP.part" "$ZIP"
fi

echo "== 2 · el motor (WASAPI y ASIO)"
OBJ="$CACHE/motor1-target"
CARGO_TARGET_DIR="$OBJ" cargo build --release --quiet --manifest-path "$AQUI/addon/Cargo.toml"
cp "$OBJ/release/motor1.dll" "$AQUI/motor/motor1.node" && echo "motor1.node compilado"

echo "== 2b · el ayudante de plugins (VST3 y CLAP, ventana de Win32)"
if [ -z "${SIN_PLUGINS:-}" ]; then
  cargo fetch -q --manifest-path "$AQUI/ayudante/Cargo.toml"
  ORIG=$(ls -d "$(cygpath -u "${CARGO_HOME:-$USERPROFILE/.cargo}")"/registry/src/*/rack-0.4.8 | head -1)
  RP="$CACHE/rack-parche"
  bash "$AQUI/ayudante/rack/parche.sh" "$ORIG" "$RP" >/dev/null
  if CARGO_TARGET_DIR="$CACHE/ayudante-target" cargo build --release --quiet --manifest-path "$AQUI/ayudante/Cargo.toml" --config "patch.crates-io.rack.path=\"$(cygpath -m "$RP")\""; then
    cp "$CACHE/ayudante-target/release/dawning-plugin.exe" "$AQUI/motor/dawning-plugin.exe" && echo "dawning-plugin.exe compilado"
  else echo "AVISO: el ayudante no compila: DAWning saldrá sin plugins"; fi
fi

echo "== 3 · la app en $DEST"
rm -rf "$DEST"; mkdir -p "$DEST"
if command -v unzip >/dev/null; then unzip -q "$ZIP" -d "$DEST"; else 7z x -y -o"$(cygpath -w "$DEST")" "$(cygpath -w "$ZIP")" > /dev/null; fi
mv "$DEST/electron.exe" "$DEST/DAWning.exe"
rm -f "$DEST/resources/default_app.asar"
A="$DEST/resources/app"; mkdir -p "$A/motor"
cp "$AQUI/app/main.js" "$AQUI/app/preload.js" "$AQUI/app/pdgui.js" "$AQUI/app/plataforma.js" "$AQUI/app/dusking.png" "$AQUI/app/package.json" "$A/"
cp "$CARPETA/_parches/app/servidor.py" "$CARPETA/_parches/app/entradas.py" "$A/"
cp "$AQUI"/motor/*.js "$A/motor/"; rm -f "$A/motor/prueba-addon.js"
cp "$AQUI/motor/motor1.node" "$A/motor/"
[ -f "$AQUI/motor/dawning-plugin.exe" ] && cp "$AQUI/motor/dawning-plugin.exe" "$A/motor/"
cp "$CARPETA/dawning.html" "$A/"
touch "$A/autonoma"
cp "$W"/iconos/*.ico "$DEST/"
# el icono y los datos del ejecutable (rcedit, de Electron; se baja a la caché)
if [ -z "${SIN_RCEDIT:-}" ]; then
  RC="$CACHE/rcedit-x64.exe"
  [ -f "$RC" ] || curl -fsL -o "$RC" https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe || true
  "$RC" "$(cygpath -w "$DEST/DAWning.exe")" --set-icon "$(cygpath -w "$W/iconos/DAWning.ico")" \
    --set-version-string ProductName DAWning --set-version-string FileDescription DAWning \
    --set-version-string CompanyName Labsubs --set-file-version "$VERSION" --set-product-version "$VERSION" \
    && echo "icono puesto" || echo "AVISO: sin icono (rcedit)"
fi
# Los fusibles de Electron, como en el .dmg (19-dic-2026, auditoría de los
# ports, punto 2): sin ELECTRON_RUN_AS_NODE, NODE_OPTIONS ni --inspect, la app
# no sirve de Node cualquiera. Después de rcedit, que reescribe el ejecutable.
PY=$(command -v python3 || command -v python)
"$PY" "$CARPETA/_mac/reparto/fusibles.py" "$DEST" --fundir >/dev/null && echo "fusibles apagados" \
  || { echo "MAL: no se han podido apagar los fusibles de Electron"; exit 1; }
echo "Listo: $DEST/DAWning.exe"

if [ -n "${INSTALADOR:-}" ]; then
  echo "== 4 · el instalador (NSIS)"
  case "$VERSION" in *.*.*.*) VIV="$VERSION" ;; *) VIV="$VERSION.0" ;; esac
  makensis -V2 -DVERSION="$VERSION" -DVIVERSION="$VIV" -DORIGEN="$(cygpath -w "$DEST")" -DSALIDA="$(cygpath -w "$CARPETA/DAWning-Setup-x64.exe")" "$(cygpath -w "$W/instalador/dawning.nsi")"
  echo "y $CARPETA/DAWning-Setup-x64.exe"
fi
