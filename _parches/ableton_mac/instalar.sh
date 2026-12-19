#!/bin/bash
# =============================================================================
#  Instalar Ableton para Mac — el puente de DAWning con Ableton Live. Este
#  archivo lo ha fabricado DAWning (Archivo ▸ Ableton Live ▸ Ableton para
#  Mac…). Se abre en Terminal con:
#
#      bash ~/Downloads/instalar-ableton.command
#
#  Qué hace, en este orden, y nada más:
#   1. comprueba que es un Mac con macOS 13 o posterior;
#   2. instala uv (el gestor de Python de Astral) en ~/.local/bin si no está;
#   3. baja DawVert de GitHub (SatyrDiamond/DawVert, GPL-3.0) en un commit fijo
#      y le aplica los arreglos de DAWning, que van dentro de este archivo;
#   4. crea su Python 3.10 y sus librerías en una carpeta propia —entre ellas
#      aalink (GPL-3.0+), que trae Ableton Link para la sincronización—;
#   5. escribe el programa —servidor.py y tres ayudantes—;
#   6. lo deja arrancando con la sesión (launchd) en 127.0.0.1:__PUERTO__,
#      donde sólo DAWning en este ordenador puede hablarle.
#  Todo queda en «~/Library/Application Support/DAWning/Ableton». Para quitarlo:
#      bash "$HOME/Library/Application Support/DAWning/Ableton/desinstalar.command"
#  Licencias: aalink es GPL-3.0+ y Ableton Link, GPL-2.0+. DawVert es GPL-3.0 y va como programa aparte, con su código y
#  los cambios que se le hacen (dawvert_parches.diff) en la misma carpeta.
# =============================================================================
set -euo pipefail

PUERTO=__PUERTO__
COMMIT=__COMMIT__
VERSION=__VERSION__
DIR="$HOME/Library/Application Support/DAWning/Ableton"
ETIQUETA=com.labsubs.dawning.ableton
PLIST="$HOME/Library/LaunchAgents/$ETIQUETA.plist"
PY="$DIR/.venv/bin/python"

if [[ -t 1 ]]; then B=$'\033[1m'; V=$'\033[1;32m'; R=$'\033[1;31m'; C=$'\033[1;36m'; D=$'\033[2m'; N=$'\033[0m'; else B=; V=; R=; C=; D=; N=; fi
paso() { printf '\n%s→ %s%s\n' "$C" "$1" "$N"; }
bien() { printf '  %s✓%s %s\n' "$V" "$N" "$1"; }
fallo() { printf '\n%s✗ %s%s\n\n' "$R" "$1" "$N" >&2; exit 1; }
trap 'printf "\n%s✗ La instalación se ha parado en la línea %s.%s Puedes volver a lanzarla: lo hecho no se repite.\n\n" "$R" "$LINENO" "$N" >&2' ERR

printf '\n%sAbleton para Mac %s%s · el puente de DAWning con Ableton Live\n' "$B" "$VERSION" "$N"
printf '%sCarpeta: %s%s\n' "$D" "$DIR" "$N"

# ---------------------------------------------------------------- 1. el Mac
paso "Comprobando el Mac"
[[ "$(uname -s)" == Darwin ]] || fallo "Ableton para Mac sólo funciona en macOS."
VER="$(sw_vers -productVersion)"; MAY="${VER%%.*}"
(( MAY >= 13 )) || fallo "Hace falta macOS 13 o posterior (este Mac tiene $VER)."
LIBRE=$(( $(df -k "$HOME" | awk 'NR==2 {print $4}') / 1048576 ))
(( LIBRE >= 2 )) || fallo "Hacen falta unos 2 GB libres y hay $LIBRE GB."
bien "macOS $VER, $(uname -m), $LIBRE GB libres"
mkdir -p "$DIR"

# ---------------------------------------------------------------- 2. uv
paso "uv (gestor de Python)"
export PATH="$HOME/.local/bin:$PATH"
if command -v uv >/dev/null 2>&1; then
  bien "ya estaba: $(uv --version)"
else
  # (19-dic-2026, auditoría de los ports, punto 6) versión fija de uv con su
  # huella, en vez de ejecutar el guion de astral.sh tal como llegue: la rueda
  # de PyPI lleva el binario; si la huella no casa, no se usa
  UVV=0.14.0
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) UVW=manylinux2014_x86_64.manylinux_2_17_x86_64; UVH=db600d1278ae358b79cad74f956e1e147a9d234303dbf67c2749bb9f0446bb66;;
    Linux-aarch64) UVW=manylinux2014_aarch64.manylinux_2_17_aarch64.musllinux_1_1_aarch64; UVH=8e0f49f43a6b8dffa1101e53543e751f8ef2b89e2554b820dfd556bc4a4ae3c3;;
    Darwin-arm64) UVW=macosx_11_0_arm64; UVH=facb765f1064d5831935155ff350e181a691aeb57671edac3df03e4fc19c43ee;;
    Darwin-x86_64) UVW=macosx_10_12_x86_64; UVH=278b26679b8213678e50c675d44fe374086ae4451c10503021fba1745af1317f;;
    *) fallo "uv: no hay versión prevista para $(uname -s) $(uname -m)";;
  esac
  UVT=$(mktemp -d)
  curl -LsSf -o "$UVT/uv.whl" "https://files.pythonhosted.org/packages/py3/u/uv/uv-$UVV-py3-none-$UVW.whl" \
    || fallo "No se pudo bajar uv."
  UVS=$( (command -v sha256sum >/dev/null && sha256sum "$UVT/uv.whl" || shasum -a 256 "$UVT/uv.whl") | cut -d' ' -f1)
  [[ "$UVS" == "$UVH" ]] || { rm -rf "$UVT"; fallo "uv bajado no casa con su huella (SHA-256 $UVS): no se usa."; }
  mkdir -p "$HOME/.local/bin"
  if command -v unzip >/dev/null 2>&1; then
    unzip -qjo "$UVT/uv.whl" "uv-$UVV.data/scripts/uv" -d "$HOME/.local/bin"
  else
    python3 -c 'import sys,zipfile; open(sys.argv[3],"wb").write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))' \
      "$UVT/uv.whl" "uv-$UVV.data/scripts/uv" "$HOME/.local/bin/uv"
  fi
  chmod 755 "$HOME/.local/bin/uv"; rm -rf "$UVT"
  command -v uv >/dev/null 2>&1 || fallo "No se pudo instalar uv."
  bien "instalado: $(uv --version)"
fi

# ---------------------------------------------------------------- 3. DawVert
paso "DawVert (SatyrDiamond, GitHub) con los arreglos de DAWning"
cat > "$DIR/dawvert_parches.diff" <<'ABLETON_DIFF'
__DIFF__
ABLETON_DIFF
FIRMA="$COMMIT $(shasum -a 256 "$DIR/dawvert_parches.diff" | cut -c1-16)"
if [[ -f "$DIR/DawVert/.firma" && "$(cat "$DIR/DawVert/.firma")" == "$FIRMA" ]]; then
  bien "ya estaba (${COMMIT:0:7})"
else
  TMP="$(mktemp -d)"
  curl -fL --progress-bar "https://codeload.github.com/SatyrDiamond/DawVert/tar.gz/$COMMIT" -o "$TMP/dv.tgz"
  tar -xzf "$TMP/dv.tgz" -C "$TMP"
  (cd "$TMP/DawVert-$COMMIT" && patch -p1 --forward --silent < "$DIR/dawvert_parches.diff") || fallo "Los arreglos de DAWning no casan con DawVert ${COMMIT:0:7}."
  rm -rf "$DIR/DawVert"
  mv "$TMP/DawVert-$COMMIT" "$DIR/DawVert"
  echo "$COMMIT" > "$DIR/DawVert/.commit"
  echo "$FIRMA" > "$DIR/DawVert/.firma"
  rm -rf "$TMP"
  bien "bajado y arreglado (${COMMIT:0:7})"
fi

# ---------------------------------------------------------------- 4. Python y librerías
paso "Python 3.10 y librerías"
[[ -x "$PY" ]] || uv venv --quiet --python 3.10 "$DIR/.venv"
# Las versiones con las que se probó; `av` sólo en rueda: la última que tenga
# una para este macOS (la 17 pide macOS 14 en los chips de Apple).
uv pip install --quiet --python "$PY" --only-binary av \
  "varint==1.0.2" "numpy==2.2.6" "mido==1.3.3" "lxml==6.1.3" "chardet==7.6.0" "av>=15.1,<18" \
  "beautifulsoup4==4.15.0" "blackboxprotobuf==1.0.1" "protobuf==3.10.0" "pypng==0.20220715.0" "rpp==0.5" \
  "websockets>=13,<16" "aalink==0.2.3"
(cd "$DIR/DawVert" && "$PY" -c 'from objects import core; import websockets, av, aalink; print("DawVert listo · websockets", websockets.__version__, "· av", av.__version__, "· Link")') > "$DIR/.prueba" 2>&1 \
  || { cat "$DIR/.prueba" >&2; fallo "DawVert no arranca con este Python."; }
bien "$(tail -1 "$DIR/.prueba")"
rm -f "$DIR/.prueba"

# ---------------------------------------------------------------- 5. el programa
paso "El programa Ableton para Mac"
cat > "$DIR/servidor.py" <<'ABLETON_SERVIDOR_PY'
__SERVIDOR__
ABLETON_SERVIDOR_PY
cat > "$DIR/l12a11.py" <<'ABLETON_L12A11_PY'
__L12A11__
ABLETON_L12A11_PY
cat > "$DIR/als_muestras.py" <<'ABLETON_MUESTRAS_PY'
__MUESTRAS__
ABLETON_MUESTRAS_PY
cat > "$DIR/als_plugins.py" <<'ABLETON_PLUGINS_PY'
__PLUGINS__
ABLETON_PLUGINS_PY
echo "$VERSION" > "$DIR/version"
bien "servidor.py $VERSION"

# ---------------------------------------------------------------- 6. arranque con la sesión
paso "Arranque con la sesión (launchd)"
cat > "$DIR/desinstalar.command" <<ABLETON_DESINSTALAR
#!/bin/bash
# Quita Ableton para Mac: el programa, DawVert y su Python. Los proyectos de
# Live que haya hecho se quedan donde los guardaste.
launchctl bootout gui/\$(id -u)/$ETIQUETA 2>/dev/null || true
rm -f "$PLIST"
rm -rf "$DIR"
echo "Ableton para Mac quitado."
ABLETON_DESINSTALAR
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<ABLETON_PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$ETIQUETA</string>
  <key>ProgramArguments</key>
  <array>
    <string>$PY</string>
    <string>$DIR/servidor.py</string>
    <string>--puerto</string>
    <string>$PUERTO</string>
  </array>
  <key>WorkingDirectory</key><string>$DIR</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>$DIR/ableton.log</string>
  <key>StandardErrorPath</key><string>$DIR/ableton.log</string>
</dict>
</plist>
ABLETON_PLIST
launchctl bootout "gui/$(id -u)/$ETIQUETA" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
for i in $(seq 1 40); do
  if curl -fs "http://127.0.0.1:$PUERTO/estado" >/dev/null 2>&1; then break; fi
  sleep 0.5
done
curl -fs "http://127.0.0.1:$PUERTO/estado" >/dev/null 2>&1 || fallo "El programa no ha arrancado. Mira $DIR/ableton.log"
bien "funcionando en 127.0.0.1:$PUERTO, y arrancará solo con la sesión"

printf '\n%s✓ Ableton para Mac está listo.%s Vuelve a DAWning: lo detecta solo.\n' "$V" "$N"
printf '%s  Para quitarlo: bash "%s/desinstalar.command"%s\n\n' "$D" "$DIR" "$N"
trap - ERR
