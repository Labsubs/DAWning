#!/bin/bash
# ============================================================================
# DAWning para Mac · el .dmg para repartir (6-dic-2026)
#
#   bash ~/Documents/Dawning\ Files/_mac/repartir.sh
#
# Monta «DAWning (Mac).app» AUTÓNOMA —lleva dentro dawning.html, la carcasa
# (_mac/app), el motor nativo compilado (motor1.node y dawning-plugin) y
# servidor.py— y la mete en «dawning.dmg» junto a una copia de
# DAWning.app (el lanzador de Chrome) como «DAWning (Chrome).app», con su
# dawning.html y su servidor.py al día. La ventana: fondo, las dos apps, un
# alias a Aplicaciones y Léeme.txt / Readme.txt, que cuentan qué es cada una.
# Todo queda en ~/tmp/dawning-reparto; el .dmg, también en la raíz de la carpeta.
#
# Se llama como la de desarrollo, pero NO LA TOCA (la de la carpeta carga el
# código de la carpeta) ni nada de la carpeta. DAWning.app (Chrome) sigue. Las dos llevan identificadores
# distintos (com.labsubs.dawning.electron y com.labsubs.dawning.mac), pero comparten
# ~/Library/Application Support/DAWning: no se pueden abrir las dos a la vez.
#
# Cómo sabe la carcasa que es la autónoma: Resources/app/autonoma (ver
# `AUTONOMA` en _mac/app/main.js). Entonces no mira fuera del .app.
#
# · El ejecutable y los ayudantes se llaman DAWning (no Electron).
# · Sólo Apple Silicon (arm64): el Electron, el addon y el ayudante de
#   plugins que hay son de arm64. Una universal pide el Electron de x64,
#   compilar el addon y el ayudante (rack, CMake) para x86_64 y unirlo todo
#   con lipo; ver _mac/reparto/LEEME.md.
# · Firma ad hoc (no hay Developer ID): la primera vez, macOS la bloquea y
#   se permite en Ajustes ▸ Privacidad y seguridad (lo cuenta el Léeme).
# · Loop Kreaitor para Mac y Ableton para Mac no van dentro: los instaladores
#   van en dawning.html y se instalan desde DAWning, como siempre.
#
# Antes: `bash _mac/hacer.sh` (motor1.node) y `bash _mac/plugins.sh`
# (dawning-plugin), si han cambiado. SIN_PRUEBA=1 se salta la prueba de
# arranque; SIN_VENTANA=1, colocar los iconos con el Finder.
#
# SOLO (6-dic-2026): lo lanza el gancho de git (_mac/reparto/al-commit.sh) en
# cada commit que toca dawning.html o la carcasa. RAPIDO=1: sin la prueba de
# arranque (abriría una ventana) y sin el Finder: la ventana del .dmg sale de
# la plantilla que guarda cada pasada con Finder (~/tmp/dawning-reparto/
# plantilla.DS_Store). DAWNING_HTML: el dawning.html que se mete (el gancho
# da el del commit, no el de la carpeta, que otra sesión puede estar tocando).
# ============================================================================
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
CARPETA="$(dirname "$AQUI")"
EV=45.3.2
EL="$HOME/tmp/dawning-motor0/electron-$EV/Electron.app"
OBRA="$HOME/tmp/dawning-reparto"
BUN="DAWning (Mac).app"     # como se ve en el .dmg y en Aplicaciones
APP="$OBRA/$BUN"
NOMBRE=DAWning
ID=com.labsubs.dawning.electron   # el de DAWning.app es com.labsubs.dawning; el de desarrollo, .mac
HTML="${DAWNING_HTML:-$CARPETA/dawning.html}"
[ -n "${RAPIDO:-}" ] && SIN_PRUEBA=1
VERSION="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$AQUI/app/package.json")"
DMG="$OBRA/dawning.dmg"     # sin versión ni fecha (Lord Labsubs, 8-dic-2026)
VOL=DAWning
ICONOS="$AQUI/iconos"

echo "== 1 · lo que hace falta"
[ -d "$EL" ] || { echo "FALTA Electron $EV: bash _mac/hacer.sh lo baja"; exit 1; }
for f in "$AQUI/motor/motor1.node" "$AQUI/motor/dawning-plugin"; do
  [ -f "$f" ] || { echo "FALTA $f: bash _mac/hacer.sh y bash _mac/plugins.sh"; exit 1; }
  file "$f" | grep arm64 >/dev/null || { echo "$f no es de arm64"; exit 1; }
done
echo "motor1.node del $(date -r "$AQUI/motor/motor1.node" '+%d-%m %H:%M') · dawning-plugin del $(date -r "$AQUI/motor/dawning-plugin" '+%d-%m %H:%M')"

echo "== 2 · la app"
mkdir -p "$OBRA"
rm -rf "$APP"
ditto "$EL" "$APP"
C="$APP/Contents"; R="$C/Resources"
rm -f "$R/default_app.asar"
# El ejecutable y los ayudantes, con el nombre de DAWning: Electron busca los
# ayudantes por el nombre del ejecutable («<nombre> Helper (GPU).app»…).
mv "$C/MacOS/Electron" "$C/MacOS/$NOMBRE"
for h in "" " (GPU)" " (Plugin)" " (Renderer)"; do
  V="$C/Frameworks/Electron Helper$h.app"; N="$C/Frameworks/$NOMBRE Helper$h.app"
  mv "$V" "$N"
  mv "$N/Contents/MacOS/Electron Helper$h" "$N/Contents/MacOS/$NOMBRE Helper$h"
  sufijo=$(echo "$h" | tr -d ' ()' | tr 'A-Z' 'a-z')
  plutil -replace CFBundleExecutable -string "$NOMBRE Helper$h" "$N/Contents/Info.plist"
  plutil -replace CFBundleName -string "$NOMBRE Helper$h" "$N/Contents/Info.plist"
  plutil -replace CFBundleDisplayName -string "$NOMBRE Helper$h" "$N/Contents/Info.plist" 2>/dev/null || true
  plutil -replace CFBundleIdentifier -string "$ID.helper${sufijo:+.$sufijo}" "$N/Contents/Info.plist"
done
# La carcasa entera, sin arranque: package.json apunta a main.js.
A="$R/app"; mkdir -p "$A/motor"
cp "$AQUI/app/main.js" "$AQUI/app/preload.js" "$AQUI/app/pdgui.js" "$AQUI/app/plataforma.js" "$AQUI/app/dusking.png" "$A/"
cp "$AQUI/app/package.json" "$A/package.json"
cp "$CARPETA/_parches/app/servidor.py" "$CARPETA/_parches/app/entradas.py" "$A/"
cp "$AQUI"/motor/*.js "$A/motor/"
rm -f "$A/motor/prueba-addon.js"
cp "$AQUI/motor/motor1.node" "$AQUI/motor/dawning-plugin" "$A/motor/"
cp "$HTML" "$A/dawning.html"
echo "DAWning $VERSION · autónoma · $(cd "$CARPETA" && git rev-parse --short HEAD 2>/dev/null || echo '?') · $(date '+%Y-%m-%d %H:%M')" > "$A/autonoma"
cp "$ICONOS/DAWning.icns" "$R/electron.icns"
cp "$ICONOS/Proyecto.icns" "$ICONOS/Paquete.icns" "$ICONOS/Disco.icns" "$R/"
# Lo que el motor carga al vuelo (hilo.js lo pide si está; obrero/grafo, no).
grep -q "prueba-addon" "$A/motor/hilo.js" && cp "$AQUI/motor/prueba-addon.js" "$A/motor/"

echo "== 3 · Info.plist"
P="$C/Info.plist"
pl() { plutil -replace "$1" "$2" "$3" "$P"; }
pl CFBundleExecutable -string "$NOMBRE"
pl CFBundleName -string DAWning
pl CFBundleDisplayName -string DAWning
pl CFBundleIdentifier -string "$ID"
pl CFBundleShortVersionString -string "$VERSION"
pl CFBundleVersion -string "$VERSION"
pl CFBundleDevelopmentRegion -string es
pl LSApplicationCategoryType -string public.app-category.music
pl LSArchitecturePriority -json '["arm64"]'
pl NSHumanReadableCopyright -string "DAWning by Labsubs · GPL-3.0"
pl NSMicrophoneUsageDescription -string "DAWning lee las entradas de tus interfaces y máquinas (Overbridge) para grabarlas."
pl NSCameraUsageDescription -string "DAWning no usa la cámara."
pl CFBundleDocumentTypes -json '[
 {"CFBundleTypeName":"Proyecto de DAWning","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Proyecto","CFBundleTypeExtensions":["dawning"],"LSItemContentTypes":["com.labsubs.dawning.project"]},
 {"CFBundleTypeName":"Paquete de DAWning","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Paquete","CFBundleTypeExtensions":["dawnpack"],"LSItemContentTypes":["com.labsubs.dawning.package"]},
 {"CFBundleTypeName":"Disco de DUSKing","CFBundleTypeRole":"Editor","LSHandlerRank":"Owner","CFBundleTypeIconFile":"Disco","CFBundleTypeExtensions":["dusking"],"LSItemContentTypes":["com.labsubs.dusking.disc"]}]'
# Aquí sí se EXPORTAN los tipos: en el Mac de quien la prueba es la única que los declara.
pl UTExportedTypeDeclarations -json '[
 {"UTTypeIdentifier":"com.labsubs.dawning.project","UTTypeDescription":"Proyecto de DAWning","UTTypeIconFile":"Proyecto","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dawning"]}},
 {"UTTypeIdentifier":"com.labsubs.dawning.package","UTTypeDescription":"Paquete de DAWning","UTTypeIconFile":"Paquete","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dawnpack"]}},
 {"UTTypeIdentifier":"com.labsubs.dusking.disc","UTTypeDescription":"Disco de DUSKing","UTTypeIconFile":"Disco","UTTypeConformsTo":["public.data","public.content"],"UTTypeTagSpecification":{"public.filename-extension":["dusking"]}}]'
plutil -lint "$P"

echo "== 3b · fusibles de Electron (14-dic-2026)"
# Antes de firmar: sin ELECTRON_RUN_AS_NODE, NODE_OPTIONS ni --inspect, nadie
# puede usar la app como un Node con sus permisos. Ver reparto/fusibles.py.
python3 "$AQUI/reparto/fusibles.py" "$APP" --fundir

echo "== 4 · firma ad hoc, con el entorno endurecido"
# De dentro afuera: lo nativo del motor (Resources no lo firma --deep), los
# marcos y ayudantes, y la app, que sella todo lo demás. La app y sus
# ayudantes, endurecidos (--options runtime) con los permisos de
# reparto/app.entitlements (14-dic-2026); dawning-plugin, no: carga plugins
# de cualquiera, que con el endurecido podrían no cargar.
xattr -cr "$APP"
codesign --force --sign - "$A/motor/motor1.node" "$A/motor/dawning-plugin"
codesign --force --deep --sign - --options runtime --entitlements "$AQUI/reparto/app.entitlements" "$APP"
codesign --verify --deep --strict "$APP" && echo "firma bien"
# La salida, primero en una variable: con pipefail, «| grep -q» corta la
# tubería, codesign recibe SIGPIPE y la comprobación falla aunque esté bien.
F="$(codesign -dv "$APP" 2>&1 || true)"
echo "$F" | grep 'flags=.*runtime' >/dev/null && echo "endurecida" || { echo "MAL: la app no ha quedado endurecida"; exit 1; }
F="$(codesign -d --entitlements :- "$APP" 2>/dev/null || true)"
echo "$F" | grep allow-jit >/dev/null && echo "con sus permisos" || { echo "MAL: la app no lleva los permisos"; exit 1; }
du -sh "$APP"

if [ -z "${SIN_PRUEBA:-}" ]; then
  echo "== 5 · prueba: copiada fuera de la carpeta, arranca y sirve desde dentro"
  # pgrep lee una expresión regular: los paréntesis de «(Mac)» van escapados.
  if pgrep -f "DAWning \\(Mac\\)\\.app/Contents/MacOS" >/dev/null; then
    echo "AVISO: hay un DAWning abierto (comparten la carpeta de ajustes): ciérralo para probar. Se salta la prueba."
  else
    P2="$OBRA/prueba"; rm -rf "$P2"; mkdir -p "$P2"; ditto "$APP" "$P2/$BUN"
    LOG="$HOME/Library/Logs/DAWning/mac.log"
    ANTES=$( [ -f "$LOG" ] && wc -l < "$LOG" || echo 0 )
    open -n "$P2/$BUN"
    for i in $(seq 1 80); do
      sleep 0.5
      tail -n +"$((ANTES + 1))" "$LOG" 2>/dev/null | grep "página lista" >/dev/null && break
    done
    sleep 2
    NUEVO="$(tail -n +"$((ANTES + 1))" "$LOG" 2>/dev/null || true)"
    head -20 <<<"$NUEVO"
    osascript -e 'tell application id "'"$ID"'" to quit' >/dev/null 2>&1 || true
    sleep 2
    echo "$NUEVO" | grep "(autónoma)" >/dev/null && echo "$NUEVO" | grep "página lista" >/dev/null \
      && echo "$NUEVO" | grep -F "carpeta $P2/$BUN/Contents/Resources/app" >/dev/null \
      && echo "PRUEBA BIEN: arranca autónoma desde $P2" || { echo "PRUEBA MAL: mira el registro"; exit 1; }
    rm -rf "$P2"
  fi
fi

echo "== 6 · el .dmg"
ST="$OBRA/dmg"; rm -rf "$ST"; mkdir -p "$ST/.fondo"
ditto "$APP" "$ST/$BUN"
# DAWning.app (Chrome), copiada: la de la carpeta no se toca. Dentro, el
# dawning.html y el servidor de hoy (su copia de dentro es un paracaídas que
# no se actualiza solo). Para los .dawning manda la de Mac: ésta, Alternate.
CH="$ST/DAWning (Chrome).app"
ditto "$CARPETA/DAWning.app" "$CH"
rm -rf "$CH/Contents/Resources/__pycache__"
cp "$HTML" "$CH/Contents/Resources/dawning.html"
cp "$CARPETA/_parches/app/servidor.py" "$CARPETA/_parches/app/entradas.py" "$CH/Contents/Resources/"
chmod 644 "$CH/Contents/Resources/dawning.html"
for i in 0 1; do plutil -replace "CFBundleDocumentTypes.$i.LSHandlerRank" -string Alternate "$CH/Contents/Info.plist"; done
xattr -cr "$CH"; codesign --force --deep --sign - "$CH"
ln -s /Applications "$ST/Aplicaciones"
cp "$AQUI/reparto/Léeme.txt" "$AQUI/reparto/Readme.txt" "$ST/"
swift "$AQUI/reparto/fondo.swift" "$OBRA/fondo1.png" 1
swift "$AQUI/reparto/fondo.swift" "$OBRA/fondo2.png" 2
tiffutil -cathidpicheck "$OBRA/fondo1.png" "$OBRA/fondo2.png" -out "$ST/.fondo/fondo.tiff" >/dev/null
# Si quedó montado de una pasada anterior, fuera.
[ -d "/Volumes/$VOL" ] && hdiutil detach "/Volumes/$VOL" -force >/dev/null 2>&1 || true
RW="$OBRA/rw.dmg"; rm -f "$RW" "$DMG"
hdiutil create -quiet -srcfolder "$ST" -volname "$VOL" -fs HFS+ -format UDRW -size 1g "$RW"
DEV=$(hdiutil attach -readwrite -noverify -noautoopen "$RW" | grep -E '^/dev/' | head -1 | awk '{print $1}')
MNT="/Volumes/$VOL"
PLANTILLA="$OBRA/plantilla.DS_Store"
if [ -n "${RAPIDO:-}" ] && [ -f "$PLANTILLA" ]; then
  # La ventana ya colocada otra vez: su .DS_Store (las posiciones, el fondo
  # por su ruta en el disco «DAWning»), sin abrir el Finder.
  cp "$PLANTILLA" "$MNT/.DS_Store"
  echo "ventana: de la plantilla"
elif [ -z "${SIN_VENTANA:-}" ]; then
  # La ventana: el Finder la coloca y lo guarda en el .DS_Store del disco.
  osascript <<APPLE || echo "AVISO: el Finder no ha colocado la ventana (¿permiso de automatización?): el .dmg va sin fondo ni posiciones"
tell application "Finder"
  tell disk "$VOL"
    open
    set current view of container window to icon view
    set toolbar visible of container window to false
    set statusbar visible of container window to false
    set the bounds of container window to {200, 120, 840, 562}
    set o to the icon view options of container window
    set arrangement of o to not arranged
    set icon size of o to 96
    set text size of o to 12
    set background picture of o to file ".fondo:fondo.tiff"
    set position of item "$BUN" of container window to {110, 165}
    set position of item "DAWning (Chrome).app" of container window to {250, 165}
    set position of item "Aplicaciones" of container window to {520, 165}
    set position of item "Léeme.txt" of container window to {250, 305}
    set position of item "Readme.txt" of container window to {390, 305}
    update without registering applications
    delay 2
    close
  end tell
end tell
APPLE
  sleep 1; [ -f "$MNT/.DS_Store" ] && cp "$MNT/.DS_Store" "$PLANTILLA"
fi
# El icono del disco, DESPUÉS del Finder: colocando la ventana borra el que hubiera.
cp "$ICONOS/DAWning.icns" "$MNT/.VolumeIcon.icns"
SetFile -a C "$MNT" 2>/dev/null || true
SetFile -a V "$MNT/.fondo" 2>/dev/null || chflags hidden "$MNT/.fondo"
[ -f "$MNT/.VolumeIcon.icns" ] || echo "AVISO: el disco va sin icono propio"
sync
hdiutil detach "$DEV" -quiet || { sleep 3; hdiutil detach "$DEV" -force -quiet; }
hdiutil convert -quiet "$RW" -format UDZO -imagekey zlib-level=9 -o "$DMG"
rm -f "$RW"
hdiutil verify -quiet "$DMG" && echo "dmg bien"
# Una copia en la raíz de la carpeta (6-dic-2026, Lord Labsubs); la de antes, fuera.
rm -f "$CARPETA"/DAWning-*.dmg "$CARPETA/dawning.dmg"
cp "$DMG" "$CARPETA/"
echo
echo "HECHO: $DMG ($(du -h "$DMG" | cut -f1))"
echo "       y una copia en la carpeta: $(basename "$DMG")"
