#!/bin/bash
# ============================================================================
# DAWning para Mac · monta «DAWning (Mac).app» (fase 2 del motor nativo)
#
#   bash ~/Documents/Dawning\ Files/_mac/hacer.sh
#
# Coge Electron 45.3.2 (el de la fase 0, en ~/tmp/dawning-motor0; si no está,
# lo baja) y compila el addon de Core Audio (_mac/addon → _mac/motor/motor1.node).
#
# EL .APP SÓLO SE MONTA CUANDO HACE FALTA (1-dic-2026): la primera vez, si
# cambia Electron o el arranque (_mac/app/arranque.js), o con FORZAR=1. Dentro
# lleva sólo el arranque, que carga la carcasa viva de la carpeta (_mac/app,
# _mac/motor, _parches/app): cambiar el código ya no toca la app. Así su firma
# (ad hoc) no cambia y macOS no vuelve a pedir el micrófono; mientras ese aviso
# esperaba, coreaudiod dejaba esperando a todo aparato con entradas (lo que
# parecía «la Symphony colgada»). Cada vez que se monta, macOS lo pide UNA vez.
#
# Al montar: Electron como «DAWning (Mac).app» al lado de dawning.html, con el
# arranque, una copia de la carcasa de paracaídas, los iconos, el nombre, los
# tipos de documento (.dawning, .dawnpack y .dusking) y el permiso del micrófono. Firma ad
# hoc (sin Developer ID: la primera vez, clic derecho ▸ Abrir) y la deja como
# la que abre .dawning y .dawnpack con doble clic. DAWning.app (Chrome) no se
# toca: conviven. SIN_PRUEBA=1 se salta la prueba de arranque.
#
# Tarda menos de un minuto (más la descarga de Electron, ~110 MB, si hace
# falta). No necesita npm ni Xcode; para el addon, cargo (Rust).
# ============================================================================
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
CARPETA="$(dirname "$AQUI")"
EV=45.3.2
OBRA="$HOME/tmp/dawning-motor0"
EL="$OBRA/electron-$EV/Electron.app"
DEST="$CARPETA/DAWning (Mac).app"
VERSION="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$AQUI/app/package.json")"
ID=com.labsubs.dawning.mac

echo "== 1 · Electron $EV"
if [ ! -d "$EL" ]; then
  mkdir -p "$OBRA"
  ARQ=arm64; [ "$(uname -m)" = x86_64 ] && ARQ=x64
  curl -fL --progress-bar -o "$OBRA/electron.zip" "https://github.com/electron/electron/releases/download/v$EV/electron-v$EV-darwin-$ARQ.zip"
  mkdir -p "$OBRA/electron-$EV" && ditto -x -k "$OBRA/electron.zip" "$OBRA/electron-$EV" && rm "$OBRA/electron.zip"
fi
"$EL/Contents/MacOS/Electron" --version 2>/dev/null || true

echo "== 2 · el addon de Core Audio"
# motor1: todas las entradas y salidas. Se compila en ~/tmp/dawning-motor1 y
# queda en _mac/motor/motor1.node, que es de donde lo carga la carcasa viva.
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if command -v cargo >/dev/null && CARGO_TARGET_DIR="$HOME/tmp/dawning-motor1/target" cargo build --release --quiet --manifest-path "$AQUI/addon/Cargo.toml"; then
  cp "$HOME/tmp/dawning-motor1/target/release/libmotor1.dylib" "$AQUI/motor/motor1.node" && echo "motor1.node compilado"
else echo "AVISO: no se ha podido compilar el addon (_mac/addon): sin él, el motor nativo no arranca"; fi

echo "== 3 · la app"
CLAVE="electron $EV · arranque $(md5 -q "$AQUI/app/arranque.js") · version $VERSION"
if [ -z "${FORZAR:-}" ] && [ -f "$DEST/Contents/Resources/app/carcasa.txt" ] && [ "$(cat "$DEST/Contents/Resources/app/carcasa.txt")" = "$CLAVE" ]; then
  echo "La app no cambia: su firma tampoco, y macOS no vuelve a pedir el micrófono."
  echo "HECHO: $DEST (el código nuevo se carga de la carpeta al abrirla)"; exit 0
fi
if pgrep -f "DAWning (Mac).app/Contents/MacOS" >/dev/null; then
  echo "DAWning (Mac) está abierta: ciérrala y vuelve a lanzar esto."; exit 1
fi
rm -rf "$DEST"
ditto "$EL" "$DEST"
R="$DEST/Contents/Resources"
rm -f "$R/default_app.asar"
mkdir -p "$R/app/motor"
# El arranque (main de la app) y, de paracaídas, una copia de la carcasa.
cp "$AQUI/app/arranque.js" "$AQUI/app/main.js" "$AQUI/app/preload.js" "$AQUI/app/pdgui.js" "$AQUI/app/plataforma.js" "$AQUI/app/dusking.png" "$R/app/"
sed 's/"main": *"main.js"/"main": "arranque.js"/' "$AQUI/app/package.json" > "$R/app/package.json"
cp "$CARPETA/_parches/app/servidor.py" "$CARPETA/_parches/app/entradas.py" "$R/app/"
cp "$AQUI"/motor/*.js "$R/app/motor/"     # motor, hilo, obrero, reparto, lanzar, grafo, escaner…
[ -f "$AQUI/motor/motor1.node" ] && cp "$AQUI/motor/motor1.node" "$R/app/motor/"
[ -f "$AQUI/motor/dawning-plugin" ] && cp "$AQUI/motor/dawning-plugin" "$R/app/motor/"   # el ayudante de plugins (_mac/plugins.sh)
echo "$CLAVE" > "$R/app/carcasa.txt"
cp "$CARPETA/dawning.html" "$R/app/dawning.html"          # el paracaídas, como en DAWning.app
cp "$AQUI/iconos/DAWning.icns" "$R/electron.icns"
cp "$AQUI/iconos/Proyecto.icns" "$AQUI/iconos/Paquete.icns" "$AQUI/iconos/Disco.icns" "$R/"

echo "== 4 · Info.plist"
P="$DEST/Contents/Info.plist"
pl() { plutil -replace "$1" "$2" "$3" "$P"; }
pl CFBundleName -string DAWning
pl CFBundleDisplayName -string "DAWning"
pl CFBundleIdentifier -string "$ID"
pl CFBundleShortVersionString -string "$VERSION"
pl CFBundleVersion -string "$VERSION"
pl CFBundleDevelopmentRegion -string es
pl LSApplicationCategoryType -string public.app-category.music
pl NSHumanReadableCopyright -string "DAWning by Labsubs · GPL-3.0"
pl NSMicrophoneUsageDescription -string "DAWning lee las entradas de tus interfaces y máquinas (Overbridge) para grabarlas."
pl NSCameraUsageDescription -string "DAWning no usa la cámara."
pl CFBundleDocumentTypes -json '[
 {"CFBundleTypeName":"Proyecto de DAWning","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Proyecto","CFBundleTypeExtensions":["dawning"],"LSItemContentTypes":["com.labsubs.dawning.project"]},
 {"CFBundleTypeName":"Paquete de DAWning","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Paquete","CFBundleTypeExtensions":["dawnpack"],"LSItemContentTypes":["com.labsubs.dawning.package"]},
 {"CFBundleTypeName":"Disco de DUSKing","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Disco","CFBundleTypeExtensions":["dusking"],"LSItemContentTypes":["com.labsubs.dusking.disc"]}]'
pl UTImportedTypeDeclarations -json '[
 {"UTTypeIdentifier":"com.labsubs.dawning.project","UTTypeDescription":"Proyecto de DAWning","UTTypeIconFile":"Proyecto","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dawning"]}},
 {"UTTypeIdentifier":"com.labsubs.dawning.package","UTTypeDescription":"Paquete de DAWning","UTTypeIconFile":"Paquete","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dawnpack"]}},
 {"UTTypeIdentifier":"com.labsubs.dusking.disc","UTTypeDescription":"Disco de DUSKing","UTTypeIconFile":"Disco","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dusking"]}}]'
plutil -lint "$P"

echo "== 5 · firma ad hoc"
xattr -cr "$DEST"
codesign --force --deep --sign - "$DEST"
codesign --verify --deep --strict "$DEST" && echo "firma bien"

echo "== 6 · el doble clic"
LSR=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister
"$LSR" -f "$DEST" || true
for t in com.labsubs.dawning.project com.labsubs.dawning.package com.labsubs.dusking.disc; do
  osascript -l JavaScript -e "ObjC.import('CoreServices'); \$.LSSetDefaultRoleHandlerForContentType(\$('$t'), 0xFFFFFFFF, \$('$ID'))" >/dev/null 2>&1 \
    && echo "$t → DAWning (Mac)" || echo "$t: no se ha podido (Abrir con ▸ DAWning (Mac) ▸ Cambiar todo)"
done

# SIN_PRUEBA=1 se la salta: abrir y cerrar la app enseguida (con su AudioContext
# de Chrome a medio abrir) coincidió las dos veces con la Symphony colgada.
if [ -n "${SIN_PRUEBA:-}" ]; then echo "HECHO: $DEST (sin prueba de arranque)"; exit 0; fi
echo "AVISO: la app es nueva para macOS: al abrirla te pedirá el micrófono una vez."
echo "== 7 · prueba de arranque"
# Arranca, mira en el registro que ha servido y cargado, y la cierra.
LOG="$HOME/Library/Logs/DAWning/mac.log"
ANTES=$( [ -f "$LOG" ] && wc -l < "$LOG" || echo 0 )
open -n "$DEST"
for i in $(seq 1 60); do
  sleep 0.5
  tail -n +"$((ANTES + 1))" "$LOG" 2>/dev/null | grep -q "página lista" && break
done
sleep 2
tail -n +"$((ANTES + 1))" "$LOG" 2>/dev/null || true
osascript -e 'tell application id "'"$ID"'" to quit' >/dev/null 2>&1 || true
echo
echo "HECHO: $DEST ($(du -sh "$DEST" | cut -f1))"
