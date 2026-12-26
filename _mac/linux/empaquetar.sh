#!/bin/bash
# ============================================================================
# DAWning para Linux · el AppImage y el .deb (port a Linux, fase 6, 18-dic-2026)
#
#   bash _mac/linux/empaquetar.sh <carpeta de la app> [salida] [appimage deb]
#
# Toma la carpeta autónoma que deja _mac/linux/hacer.sh (DAWning-linux-<arq>,
# con el ejecutable `dawning`, el lanzador `DAWning` y resources/app) y hace,
# en `salida` (de fábrica, al lado de la carpeta):
#   · DAWning-<versión>-linux-<arq>.AppImage: un solo archivo, sin instalar
#     (chmod +x y doble clic). Un AppImage no puede llevar chrome-sandbox con
#     setuid: como la carpeta suelta, usa el sandbox de espacios de usuario si
#     el sistema lo deja y, si no, va sin sandbox y lo avisa (hacer.sh).
#   · dawning_<versión>_<amd64|arm64>.deb: para Debian y Ubuntu (sudo apt
#     install ./dawning_….deb). Se instala en /opt/DAWning, con /usr/bin/dawning,
#     el menú de aplicaciones, el icono y los tipos .dawning, .dawnpack y .dusking (doble
#     clic abre el proyecto); chrome-sandbox con setuid, así que con sandbox.
# La versión es la de resources/app/package.json (la de _mac/app). Cada
# paquete deja una marca (resources/app/paquete: appimage o deb) para que la
# página sepa cuál bajar cuando avisa de una versión nueva (Archivo ▸ Versión).
# El AppImage pide appimagetool 1.9.0, que se baja de GitHub (AppImage/
# appimagetool) a ~/.cache/dawning la primera vez; el .deb, dpkg-deb.
# ============================================================================
set -euo pipefail
APP="$(cd "${1:?falta la carpeta de la app (la de hacer.sh)}" && pwd)"
SAL="${2:-$(dirname "$APP")}"; mkdir -p "$SAL"; SAL="$(cd "$SAL" && pwd)"
QUE="${3:-appimage deb}"
AQUI="$(cd "$(dirname "$0")" && pwd)"                 # _mac/linux
CARPETA="$(cd "$AQUI/../.." && pwd)"
ICONOS="$CARPETA/_parches/app/linux/iconos"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/dawning"
[ -x "$APP/dawning" ] && [ -f "$APP/resources/app/package.json" ] || { echo "$APP no es la carpeta de hacer.sh"; exit 1; }
VER="$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' "$APP/resources/app/package.json" | head -1)"
[ -n "$VER" ] || { echo "sin versión en package.json"; exit 1; }
case "$(file -b "$APP/dawning")" in
  *x86-64*) ARQ=x64; DEB=amd64; AI=x86_64 ;;
  *aarch64*|*ARM\ aarch64*) ARQ=arm64; DEB=arm64; AI=aarch64 ;;
  *) echo "¿de qué arquitectura es $APP/dawning?"; file "$APP/dawning"; exit 1 ;;
esac
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT

# Lo que comparten los dos: el .desktop, los tipos y los iconos.
escritorio() {   # $1 = Exec
  cat <<DESK
[Desktop Entry]
Type=Application
Name=DAWning
GenericName=Digital Audio Workstation
GenericName[es]=Estación de trabajo de audio
GenericName[ca]=Estació de treball d'àudio
Comment=Make music: a DAW with its own native engine
Comment[es]=Hacer música: un DAW con su propio motor nativo
Comment[ca]=Fer música: un DAW amb el seu propi motor natiu
Exec=$1 %F
Icon=dawning
Terminal=false
Categories=AudioVideo;Audio;Midi;Music;Sequencer;
MimeType=application/x-dawning;application/x-dawnpack;application/x-dusking;
Keywords=DAW;music;audio;MIDI;sequencer;synthesizer;
StartupWMClass=DAWning
DESK
}
tipos() {
  cat <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-dawning">
    <comment>DAWning project</comment><comment xml:lang="es">Proyecto de DAWning</comment><comment xml:lang="ca">Projecte de DAWning</comment>
    <icon name="application-x-dawning"/><glob pattern="*.dawning"/>
  </mime-type>
  <mime-type type="application/x-dawnpack">
    <comment>DAWning package</comment><comment xml:lang="es">Paquete de DAWning</comment><comment xml:lang="ca">Paquet de DAWning</comment>
    <icon name="application-x-dawning"/><glob pattern="*.dawnpack"/>
  </mime-type>
  <mime-type type="application/x-dusking">
    <comment>DUSKing album</comment><comment xml:lang="es">Disco de DUSKing</comment><comment xml:lang="ca">Disc de DUSKing</comment>
    <icon name="application-x-dusking"/><glob pattern="*.dusking"/>
  </mime-type>
</mime-info>
XML
}
iconos() {   # $1 = .../share
  for s in 48 128 256 512; do
    mkdir -p "$1/icons/hicolor/${s}x${s}/apps" "$1/icons/hicolor/${s}x${s}/mimetypes"
    cp "$ICONOS/dawning-$s.png" "$1/icons/hicolor/${s}x${s}/apps/dawning.png"
    cp "$ICONOS/dawning-proyecto-$s.png" "$1/icons/hicolor/${s}x${s}/mimetypes/application-x-dawning.png"
    cp "$ICONOS/dawning-disco-$s.png" "$1/icons/hicolor/${s}x${s}/mimetypes/application-x-dusking.png"
  done
  mkdir -p "$1/mime/packages"; tipos > "$1/mime/packages/dawning.xml"
}

# --------------------------------------------------------------- AppImage
if [[ " $QUE " == *" appimage "* ]]; then
  echo "== AppImage ($ARQ)"
  HERR="$CACHE/appimagetool-1.9.0-$AI.AppImage"
  mkdir -p "$CACHE"
  if [ ! -x "$HERR" ]; then
    curl -fL --progress-bar -o "$HERR.part" "https://github.com/AppImage/appimagetool/releases/download/1.9.0/appimagetool-$AI.AppImage"
    chmod +x "$HERR.part"; mv "$HERR.part" "$HERR"
  fi
  AD="$T/DAWning.AppDir"; mkdir -p "$AD/opt" "$AD/usr/share/applications"
  cp -a "$APP" "$AD/opt/DAWning"
  echo appimage > "$AD/opt/DAWning/resources/app/paquete"
  cat > "$AD/AppRun" <<'RUN'
#!/bin/sh
# DAWning (Linux) en AppImage: sin chrome-sandbox con setuid. El lanzador usa
# el sandbox de espacios de usuario si el sistema lo deja y, si no, va con
# --no-sandbox y la app lo avisa (ver hacer.sh).
HERE="$(dirname "$(readlink -f "$0")")"
exec "$HERE/opt/DAWning/DAWning" "$@"
RUN
  chmod 755 "$AD/AppRun"
  escritorio DAWning > "$AD/dawning.desktop"
  cp "$AD/dawning.desktop" "$AD/usr/share/applications/"
  iconos "$AD/usr/share"
  cp "$ICONOS/dawning-256.png" "$AD/dawning.png"; ln -s dawning.png "$AD/.DirIcon"
  OUT="$SAL/DAWning-$VER-linux-$ARQ.AppImage"
  # Sin FUSE (contenedores, CI): APPIMAGE_EXTRACT_AND_RUN.
  ARCH="$AI" APPIMAGE_EXTRACT_AND_RUN=1 "$HERR" --no-appstream "$AD" "$OUT" >"$T/appimagetool.log" 2>&1 \
    || { cat "$T/appimagetool.log"; echo "appimagetool ha fallado"; exit 1; }
  echo "$OUT ($(du -h "$OUT" | cut -f1))"
fi

# --------------------------------------------------------------- .deb
if [[ " $QUE " == *" deb "* ]]; then
  echo "== .deb ($DEB)"
  R="$T/deb"; mkdir -p "$R/DEBIAN" "$R/opt" "$R/usr/bin" "$R/usr/share/applications" "$R/usr/share/doc/dawning"
  cp -a "$APP" "$R/opt/DAWning"
  echo deb > "$R/opt/DAWning/resources/app/paquete"
  ln -s /opt/DAWning/DAWning "$R/usr/bin/dawning"
  escritorio /usr/bin/dawning > "$R/usr/share/applications/dawning.desktop"
  iconos "$R/usr/share"
  cp "$CARPETA/LICENSE" "$R/usr/share/doc/dawning/copyright" 2>/dev/null || true
  KB=$(du -sk --exclude=DEBIAN "$R" | cut -f1)
  cat > "$R/DEBIAN/control" <<CTRL
Package: dawning
Version: $VER
Architecture: $DEB
Maintainer: Labsubs <297480535+Labsubs@users.noreply.github.com>
Installed-Size: $KB
Section: sound
Priority: optional
Homepage: https://github.com/Labsubs/DAWning
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libxss1, libxtst6, libatspi2.0-0t64 | libatspi2.0-0, libgbm1, libasound2t64 | libasound2, libdrm2, libxkbcommon0, libxrandr2, libxdamage1, libxcomposite1, libcups2t64 | libcups2, xdg-utils
Recommends: pipewire-jack | jackd2, zenity | kdialog, python3, puredata-gui
Description: DAWning, a digital audio workstation
 DAWning (Linux): the DAWning DAW with its native audio engine (JACK or
 PipeWire, MIDI through ALSA) and VST3 and CLAP plugins with their own
 windows. Opens .dawning projects and .dawnpack packages.
CTRL
  # chrome-sandbox con setuid (si no, el lanzador iría con --no-sandbox) y
  # los cachés del menú, los iconos y los tipos.
  cat > "$R/DEBIAN/postinst" <<'POST'
#!/bin/sh
set -e
chown root:root /opt/DAWning/chrome-sandbox 2>/dev/null || true
chmod 4755 /opt/DAWning/chrome-sandbox 2>/dev/null || true
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v update-mime-database >/dev/null 2>&1 && update-mime-database /usr/share/mime || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t /usr/share/icons/hicolor || true
exit 0
POST
  cat > "$R/DEBIAN/postrm" <<'POST'
#!/bin/sh
set -e
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v update-mime-database >/dev/null 2>&1 && update-mime-database /usr/share/mime || true
exit 0
POST
  chmod 755 "$R/DEBIAN/postinst" "$R/DEBIAN/postrm"
  OUT="$SAL/dawning_${VER}_$DEB.deb"
  dpkg-deb --root-owner-group -Zxz --build "$R" "$OUT" >/dev/null
  echo "$OUT ($(du -h "$OUT" | cut -f1))"
fi
