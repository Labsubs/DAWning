#!/bin/bash
# DAWning para Linux (Chrome) · el paquete para repartir (18-dic-2026).
#   bash _parches/app/linux/empaquetar.sh [salida.tar.gz]
# Mete en DAWning-linux/: dawning.html (de la raíz), servidor.py
# (_parches/app), dawning.sh, instalar.sh, LEEME.md e iconos/. Por defecto
# deja dawning-linux.tar.gz en la raíz de la carpeta.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$(cd "$AQUI/../../.." && pwd)"
SAL="${1:-$RAIZ/dawning-linux.tar.gz}"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
D="$T/DAWning-linux"; mkdir -p "$D/iconos"
cp "$RAIZ/dawning.html" "$AQUI/../servidor.py" "$AQUI/dawning.sh" "$AQUI/instalar.sh" "$AQUI/LEEME.md" "$D/"
cp "$AQUI"/iconos/*.png "$D/iconos/"
chmod 755 "$D/dawning.sh" "$D/instalar.sh"
python3 "$RAIZ/_parches/montaje/montaje.py" sellar "$D/dawning.html" >/dev/null 2>&1 || true
tar -C "$T" -czf "$SAL" DAWning-linux
echo "$SAL ($(du -h "$SAL" | cut -f1))"
