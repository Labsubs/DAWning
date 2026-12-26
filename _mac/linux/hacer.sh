#!/bin/bash
# ============================================================================
# DAWning para Linux · monta «DAWning (Linux)» con el motor nativo (port a
# Linux, fase 3, 18-dic-2026)
#
#   bash _mac/linux/hacer.sh [destino]        (de fábrica, ./DAWning-linux-<arq>)
#
# Lo mismo que _mac/hacer.sh en el Mac, para Linux x64 y arm64: baja Electron
# (el mismo, 45.3.2) a ~/.cache/dawning, compila el addon (_mac/addon, con
# JACK/PipeWire y MIDI por ALSA) y deja una carpeta autónoma: el ejecutable
# `dawning` y, en resources/app, la carcasa (_mac/app), el motor (_mac/motor),
# servidor.py y dawning.html, con la marca `autonoma` (main.js no mira fuera).
# Con TAR=1, además DAWning-linux-<arq>.tar.gz al lado; con PAQUETES=carpeta,
# el AppImage y el .deb en esa carpeta (_mac/linux/empaquetar.sh).
#
# Pide cargo (Rust), curl y unzip; para los plugins, además cmake, g++, perl y git. Para sonar: JACK o PipeWire con su capa de
# JACK (pipewire-jack); el motor carga libjack.so.0 y libasound.so.2 al vuelo,
# así que sin ellos la app abre igual y el motor dice que no hay aparato.
# ============================================================================
set -euo pipefail
AQUI="$(cd "$(dirname "$0")/.." && pwd)"          # _mac
CARPETA="$(dirname "$AQUI")"
EV=45.3.2
case "$(uname -m)" in x86_64) ARQ=x64 ;; aarch64|arm64) ARQ=arm64 ;; *) echo "arquitectura no soportada: $(uname -m)"; exit 1 ;; esac
DEST="${1:-$CARPETA/DAWning-linux-$ARQ}"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/dawning"
ZIP="$CACHE/electron-v$EV-linux-$ARQ.zip"

echo "== 1 · Electron $EV ($ARQ)"
mkdir -p "$CACHE"
if [ ! -f "$ZIP" ]; then
  curl -fL --progress-bar -o "$ZIP.part" "https://github.com/electron/electron/releases/download/v$EV/electron-v$EV-linux-$ARQ.zip"
  mv "$ZIP.part" "$ZIP"
fi

echo "== 2 · el addon (JACK / PipeWire, MIDI por ALSA)"
export PATH="$HOME/.cargo/bin:$PATH"
OBJ="${CARGO_TARGET_DIR:-$CACHE/motor1-target}"
CARGO_TARGET_DIR="$OBJ" cargo build --release --quiet --manifest-path "$AQUI/addon/Cargo.toml"
cp "$OBJ/release/libmotor1.so" "$AQUI/motor/motor1.node" && echo "motor1.node compilado"

echo "== 2b · el ayudante de plugins (VST3 y CLAP, con ventana X11)"
# rack 0.4.8 parcheado (_mac/ayudante/rack/parche.sh; baja el SDK de VST3 con
# git la primera vez) y el ayudante; pide cmake, g++ y perl. SIN_PLUGINS=1 se lo salta.
if [ -z "${SIN_PLUGINS:-}" ]; then
  cargo fetch -q --manifest-path "$AQUI/ayudante/Cargo.toml"
  ORIG=$(ls -d "${CARGO_HOME:-$HOME/.cargo}"/registry/src/*/rack-0.4.8 | head -1)
  RP="$CACHE/rack-parche"
  bash "$AQUI/ayudante/rack/parche.sh" "$ORIG" "$RP" >/dev/null
  if CARGO_TARGET_DIR="$CACHE/ayudante-target" cargo build --release --quiet --manifest-path "$AQUI/ayudante/Cargo.toml" --config "patch.crates-io.rack.path=\"$RP\""; then
    cp "$CACHE/ayudante-target/release/dawning-plugin" "$AQUI/motor/dawning-plugin" && echo "dawning-plugin compilado"
  else echo "AVISO: el ayudante no compila: DAWning (Linux) saldrá sin plugins"; fi
fi

echo "== 3 · la app en $DEST"
rm -rf "$DEST"; mkdir -p "$DEST"
unzip -q "$ZIP" -d "$DEST"
mv "$DEST/electron" "$DEST/dawning"
# Los fusibles de Electron, como en el .dmg (19-dic-2026, auditoría de los
# ports, punto 2): sin ELECTRON_RUN_AS_NODE, NODE_OPTIONS ni --inspect.
python3 "$CARPETA/_mac/reparto/fusibles.py" "$DEST" --fundir >/dev/null && echo "fusibles apagados" \
  || { echo "MAL: no se han podido apagar los fusibles de Electron"; exit 1; }
rm -f "$DEST/resources/default_app.asar"
A="$DEST/resources/app"; mkdir -p "$A/motor"
cp "$AQUI/app/main.js" "$AQUI/app/preload.js" "$AQUI/app/pdgui.js" "$AQUI/app/plataforma.js" "$AQUI/app/dusking.png" "$AQUI/app/package.json" "$A/"
cp "$CARPETA/_parches/app/servidor.py" "$CARPETA/_parches/app/entradas.py" "$A/"
cp "$AQUI"/motor/*.js "$A/motor/"; rm -f "$A/motor/prueba-addon.js"
cp "$AQUI/motor/motor1.node" "$A/motor/"
[ -f "$AQUI/motor/dawning-plugin" ] && cp "$AQUI/motor/dawning-plugin" "$A/motor/"   # el ayudante de plugins (fase 4)
cp "$CARPETA/dawning.html" "$A/"
touch "$A/autonoma"
cp "$CARPETA/_parches/app/linux/iconos/dawning-256.png" "$DEST/dawning.png" 2>/dev/null || true
# EL SANDBOX DE CHROMIUM (19-dic-2026, auditoría de los ports, punto 1).
# Chromium aísla las páginas de dos maneras: con chrome-sandbox con setuid
# root (lo pone el .deb) o, sin él, con espacios de nombres de usuario, si el
# sistema los deja crear. Antes, sin setuid —el AppImage y la carpeta suelta—
# se arrancaba SIEMPRE con --no-sandbox, aunque el sistema dejara el segundo.
# Ahora se prueba (`unshare -Ur true`, lo mismo que necesita Chromium) y sólo
# si no se puede —Ubuntu 24.04 lo cierra con AppArmor— va sin sandbox, con
# DAWNING_SIN_SANDBOX=1 para que la app lo avise una vez.
cat > "$DEST/DAWning" <<'LANZ'
#!/bin/sh
D="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"   # también desde /usr/bin/dawning (el .deb)
S=""
if [ "$(stat -c %u:%a "$D/chrome-sandbox" 2>/dev/null)" != "0:4755" ]; then
  if command -v unshare >/dev/null 2>&1 && unshare -Ur true >/dev/null 2>&1; then
    S="--disable-setuid-sandbox"            # el de espacios de usuario, sin buscar chrome-sandbox
  else
    S="--no-sandbox"; export DAWNING_SIN_SANDBOX=1
  fi
fi
# Con PipeWire (Ubuntu, Fedora…), su libjack no está en la ruta de las
# bibliotecas: la pone pw-jack. Si PipeWire está en marcha, la suya, para que
# el motor suene sin instalar JACK. DAWNING_SIN_PWJACK=1 lo evita.
if [ -z "${DAWNING_SIN_PWJACK:-}" ] && pgrep -u "$(id -u)" -x pipewire >/dev/null 2>&1; then
  for J in /usr/lib/*/pipewire-0.3/jack /usr/lib64/pipewire-0.3/jack /usr/lib/pipewire-0.3/jack; do
    if [ -e "$J/libjack.so.0" ]; then export LD_LIBRARY_PATH="$J${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"; break; fi
  done
fi
exec "$D/dawning" $S "$@"
LANZ
chmod +x "$DEST/DAWning"
echo "Listo: $DEST/DAWning"
# Con PAQUETES=carpeta, además el AppImage y el .deb (fase 6, empaquetar.sh).
if [ -n "${PAQUETES:-}" ]; then bash "$AQUI/linux/empaquetar.sh" "$DEST" "$PAQUETES"; fi
if [ -n "${TAR:-}" ]; then
  tar czf "$DEST.tar.gz" -C "$(dirname "$DEST")" "$(basename "$DEST")" && echo "y $DEST.tar.gz"
fi
