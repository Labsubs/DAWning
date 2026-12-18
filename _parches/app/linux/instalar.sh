#!/bin/bash
# =============================================================================
#  DAWning para Linux (Chrome) · lo pone en el menú de aplicaciones
#  (18-dic-2026, port a Linux). Para el usuario actual, sin sudo:
#   · ~/.local/share/applications/dawning.desktop, que lanza dawning.sh de
#     ESTA carpeta (si la mueves, vuelve a pasarlo);
#   · el icono en ~/.local/share/icons/hicolor;
#   · los tipos .dawning y .dawnpack con su icono (doble clic abre DAWning;
#     como en el Mac con Chrome, el proyecto se abre después desde Archivo).
#  Uso:  bash instalar.sh          bash instalar.sh --quitar
# =============================================================================
set -eu
AQUI="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
DATOS="${XDG_DATA_HOME:-$HOME/.local/share}"
APPS="$DATOS/applications"; ICONOS="$DATOS/icons/hicolor"; MIME="$DATOS/mime"
ESCRITORIO="$APPS/dawning.desktop"; TIPOS="$MIME/packages/dawning.xml"

refrescar() {
  command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q "$APPS" 2>/dev/null || true
  command -v update-mime-database >/dev/null 2>&1 && update-mime-database "$MIME" 2>/dev/null || true
  command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t "$ICONOS" 2>/dev/null || true
}

if [ "${1:-}" = --quitar ]; then
  rm -f "$ESCRITORIO" "$TIPOS"
  for s in 48 128 256 512; do rm -f "$ICONOS/${s}x${s}/apps/dawning.png" "$ICONOS/${s}x${s}/mimetypes/application-x-dawning.png"; done
  refrescar; echo "DAWning quitado del menú (la carpeta $AQUI no se ha tocado)."; exit 0
fi

[ -x "$AQUI/dawning.sh" ] || chmod +x "$AQUI/dawning.sh"
for s in 48 128 256 512; do
  mkdir -p "$ICONOS/${s}x${s}/apps" "$ICONOS/${s}x${s}/mimetypes"
  [ -f "$AQUI/iconos/dawning-$s.png" ] && cp "$AQUI/iconos/dawning-$s.png" "$ICONOS/${s}x${s}/apps/dawning.png"
  [ -f "$AQUI/iconos/dawning-proyecto-$s.png" ] && cp "$AQUI/iconos/dawning-proyecto-$s.png" "$ICONOS/${s}x${s}/mimetypes/application-x-dawning.png"
done
mkdir -p "$APPS" "$MIME/packages"
EXEC="$(printf '%s' "$AQUI/dawning.sh" | sed 's/[\\"`$]/\\&/g')"
cat > "$ESCRITORIO" <<DESK
[Desktop Entry]
Type=Application
Name=DAWning
GenericName=Digital Audio Workstation
GenericName[es]=Estación de trabajo de audio
Comment=DAWning in Chrome, served from localhost
Comment[es]=DAWning en Chrome, servido desde localhost
Exec="$EXEC" %f
Icon=dawning
Terminal=false
Categories=AudioVideo;Audio;Midi;Music;Sequencer;
MimeType=application/x-dawning;application/x-dawnpack;
StartupWMClass=DAWning
DESK
cat > "$TIPOS" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-dawning">
    <comment>DAWning project</comment><comment xml:lang="es">Proyecto de DAWning</comment>
    <icon name="application-x-dawning"/><glob pattern="*.dawning"/>
  </mime-type>
  <mime-type type="application/x-dawnpack">
    <comment>DAWning package</comment><comment xml:lang="es">Paquete de DAWning</comment>
    <icon name="application-x-dawning"/><glob pattern="*.dawnpack"/>
  </mime-type>
</mime-info>
XML
refrescar
echo "DAWning está en el menú de aplicaciones. Lanza: $AQUI/dawning.sh"
