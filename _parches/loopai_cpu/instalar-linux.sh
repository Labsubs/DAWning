#!/bin/bash
# =============================================================================
#  Instalar LoopAI para Linux — el motor nativo de Loop Kreaitor y Kit
#  Kreaitor, los generadores de DAWning. Este archivo lo ha fabricado DAWning
#  (Loop Kreaitor ▸ MOTOR ▸ Instalar en este ordenador…). Se abre en un terminal con:
#
#      bash "$(xdg-user-dir DOWNLOAD 2>/dev/null || echo ~/Downloads)/instalar-loopai.sh"
#
#  Qué hace, en este orden, y nada más:
#   1. comprueba que es Linux en x86-64 o ARM64, con sitio en el disco;
#   2. instala uv (el gestor de Python de Astral) en ~/.local/bin si no está;
#   3. baja el código de Stable Audio 3 para CPU (LiteRT) de GitHub (Stability AI);
#   4. crea su Python y sus librerías en una carpeta propia;
#   5. escribe el programa servidor.py y baja los modelos elegidos de
#      Hugging Face (stabilityai/stable-audio-3-optimized);
#   6. lo deja arrancando con la sesión (systemd --user; si no hay, con el
#      arranque automático del escritorio) en 127.0.0.1:__PUERTO__, donde sólo
#      DAWning en este ordenador puede hablarle.
#  Todo queda en «${XDG_DATA_HOME:-~/.local/share}/DAWning/LoopAI». Para quitarlo:
#      bash "${XDG_DATA_HOME:-$HOME/.local/share}/DAWning/LoopAI/desinstalar.sh"
#  Licencias: el código de Stability es MIT; los modelos, Stability AI
#  Community License (y T5Gemma, Gemma Terms of Use).
# =============================================================================
set -euo pipefail

PUERTO=__PUERTO__
MODELOS="__MODELOS__"
COMMIT=__COMMIT__
VERSION=__VERSION__
DATOS="${XDG_DATA_HOME:-$HOME/.local/share}"
DIR="$DATOS/DAWning/LoopAI"
UNIDAD=dawning-loopai.service
UDIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
AUTO="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/dawning-loopai.desktop"
PY="$DIR/sa3/.venv/bin/python"

if [[ -t 1 ]]; then B=$'\033[1m'; V=$'\033[1;32m'; R=$'\033[1;31m'; C=$'\033[1;36m'; D=$'\033[2m'; N=$'\033[0m'; else B=; V=; R=; C=; D=; N=; fi
paso() { printf '\n%s→ %s%s\n' "$C" "$1" "$N"; }
bien() { printf '  %s✓%s %s\n' "$V" "$N" "$1"; }
fallo() { printf '\n%s✗ %s%s\n\n' "$R" "$1" "$N" >&2; exit 1; }
trap 'printf "\n%s✗ La instalación se ha parado en la línea %s.%s Puedes volver a lanzarla: lo hecho no se repite.\n\n" "$R" "$LINENO" "$N" >&2' ERR

printf '\n%sLoopAI para Linux %s%s · el motor nativo de Loop Kreaitor (DAWning)\n' "$B" "$VERSION" "$N"
printf '%sModelos: %s · carpeta: %s%s\n' "$D" "$MODELOS" "$DIR" "$N"

# ---------------------------------------------------------------- 1. el ordenador
paso "Comprobando el ordenador"
[[ "$(uname -s)" == Linux ]] || fallo "Este instalador es para Linux."
case "$(uname -m)" in
  x86_64|amd64|aarch64|arm64) ;;
  *) fallo "Hace falta un procesador x86-64 o ARM64 (este es $(uname -m)): LiteRT no tiene versión para él." ;;
esac
command -v curl >/dev/null 2>&1 || fallo "Hace falta curl (por ejemplo: sudo apt install curl)."
command -v tar >/dev/null 2>&1 || fallo "Hace falta tar."
NECESITA=2
for m in $MODELOS; do [[ "$m" == medium ]] && NECESITA=$((NECESITA + 3)); [[ "$m" == small ]] && NECESITA=$((NECESITA + 2)); done
mkdir -p "$DIR"
LIBRE=$(( $(df -Pk "$DIR" | awk 'NR==2 {print $4}') / 1048576 ))
(( LIBRE >= NECESITA )) || fallo "Hacen falta unos $NECESITA GB libres y hay $LIBRE GB."
RAM=$(( $(awk '/^MemTotal:/ {print $2}' /proc/meminfo) / 1048576 ))
CPU="$(awk -F': *' '/^model name/ {print $2; exit}' /proc/cpuinfo)"; CPU="${CPU:-$(uname -m)}"
bien "$(. /etc/os-release 2>/dev/null && echo "${PRETTY_NAME:-Linux}" || echo Linux), $CPU, $(nproc) hilos, $RAM GB de memoria, $LIBRE GB libres"
if [[ " $MODELOS " == *" medium "* ]] && (( RAM < 12 )); then
  printf '  %sCon %s GB, Medium funciona pero va justo: se carga y se suelta en cada loop.%s\n' "$D" "$RAM" "$N"
fi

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

# ---------------------------------------------------------------- 3. Stable Audio 3 (LiteRT)
paso "Código de Stable Audio 3 para CPU (Stability AI, GitHub)"
if [[ -f "$DIR/sa3/.commit" && "$(cat "$DIR/sa3/.commit")" == "$COMMIT" ]]; then
  bien "ya estaba (${COMMIT:0:7})"
else
  TMP="$(mktemp -d)"
  curl -fL --progress-bar "https://codeload.github.com/Stability-AI/stable-audio-3/tar.gz/$COMMIT" -o "$TMP/sa3.tgz"
  tar -xzf "$TMP/sa3.tgz" -C "$TMP" "stable-audio-3-$COMMIT/optimized/tflite"
  NUEVO="$TMP/stable-audio-3-$COMMIT/optimized/tflite"
  # Los modelos ya bajados se conservan (son enlaces a la caché de Hugging
  # Face), y el Python también: uv sólo cambia lo que haga falta.
  if [[ -d "$DIR/sa3/models/tflite" ]]; then
    rm -rf "$NUEVO/models/tflite"
    mv "$DIR/sa3/models/tflite" "$NUEVO/models/tflite"
  fi
  [[ -d "$DIR/sa3/.venv" ]] && mv "$DIR/sa3/.venv" "$NUEVO/.venv"
  rm -rf "$DIR/sa3"
  mv "$NUEVO" "$DIR/sa3"
  echo "$COMMIT" > "$DIR/sa3/.commit"
  rm -rf "$TMP"
  bien "bajado (${COMMIT:0:7})"
fi

# ---------------------------------------------------------------- 4. Python y librerías
paso "Python 3.11 y librerías (LiteRT, websockets)"
[[ -x "$PY" ]] || uv venv --quiet --python 3.11 "$DIR/sa3/.venv"
uv pip install --quiet --python "$PY" -r "$DIR/sa3/requirements.txt" "websockets>=13,<16"
bien "$("$PY" -c 'import importlib.metadata as m, websockets; print("LiteRT", m.version("ai-edge-litert"), "· websockets", websockets.__version__)')"
mkdir -p "$DIR/material" "$DIR/estilos"

# ---------------------------------------------------------------- 5. el programa y los modelos
paso "El programa LoopAI para Linux"
cat > "$DIR/servidor.py" <<'LOOPAI_SERVIDOR_PY'
__SERVIDOR__
LOOPAI_SERVIDOR_PY
echo "$VERSION" > "$DIR/version"
bien "servidor.py $VERSION"

for m in $MODELOS; do
  paso "Modelo $m (Hugging Face; la primera vez tarda, después no se vuelve a bajar)"
  "$PY" "$DIR/servidor.py" --bajar "$m"
  bien "$m listo"
done

# ---------------------------------------------------------------- 6. arranque con la sesión
cat > "$DIR/desinstalar.sh" <<LOOPAI_DESINSTALAR
#!/bin/bash
# Quita LoopAI para Linux. Los modelos están en la caché de Hugging Face
# (~/.cache/huggingface/hub/models--stabilityai--stable-audio-3-optimized):
# se borran también si se contesta que sí. El material y los estilos son
# tuyos: si no se borran, se guardan en tu carpeta personal.
systemctl --user disable --now $UNIDAD 2>/dev/null || true
rm -f "$UDIR/$UNIDAD" "$AUTO"
systemctl --user daemon-reload 2>/dev/null || true
pkill -f "$DIR/servidor.py" 2>/dev/null || true
read -r -p "¿Borrar también los modelos bajados (varios GB)? [s/N] " R
if [[ "\$R" == s || "\$R" == S ]]; then rm -rf "\$HOME/.cache/huggingface/hub/models--stabilityai--stable-audio-3-optimized"; fi
if [[ -n "\$(ls -A "$DIR/material" "$DIR/estilos" 2>/dev/null)" ]]; then
  read -r -p "¿Borrar también tu material y tus estilos? Si no, se guardan en tu carpeta personal. [s/N] " R2
  if [[ "\$R2" != s && "\$R2" != S ]]; then
    G="\$(xdg-user-dir DOCUMENTS 2>/dev/null || echo "\$HOME")/LoopAI - material y estilos"
    mkdir -p "\$G"
    for c in material estilos; do [[ -d "$DIR/\$c" ]] && mv "$DIR/\$c" "\$G/\$c"; done
    echo "Guardado en \$G"
  fi
fi
rm -rf "$DIR"
echo "LoopAI para Linux quitado."
LOOPAI_DESINSTALAR

vivo() { curl -fs "http://127.0.0.1:$PUERTO/estado" >/dev/null 2>&1; }
esperar() { for i in $(seq 1 60); do vivo && return 0; sleep 0.5; done; return 1; }
COMO=
if [[ -z "${LOOPAI_SIN_SYSTEMD:-}" ]] && systemctl --user show-environment >/dev/null 2>&1; then
  paso "Arranque con la sesión (systemd --user)"
  mkdir -p "$UDIR"
  rm -f "$AUTO"
  cat > "$UDIR/$UNIDAD" <<LOOPAI_UNIDAD
[Unit]
Description=LoopAI para Linux (DAWning): Stable Audio 3 en 127.0.0.1:$PUERTO
After=network.target

[Service]
ExecStart="$PY" "$DIR/servidor.py" --puerto $PUERTO
WorkingDirectory=$DIR
Restart=on-failure
RestartSec=3
Nice=5
StandardOutput=append:$DIR/loopai.log
StandardError=append:$DIR/loopai.log

[Install]
WantedBy=default.target
LOOPAI_UNIDAD
  systemctl --user daemon-reload
  systemctl --user enable $UNIDAD >/dev/null 2>&1
  systemctl --user restart $UNIDAD
  esperar && COMO="systemd --user ($UNIDAD)"
fi
if [[ -z "$COMO" ]]; then
  # Sin systemd de usuario (WSL, contenedores, algunos escritorios): el
  # arranque automático del escritorio, y ahora se lanza a mano.
  paso "Arranque con la sesión (inicio automático del escritorio)"
  pkill -f "$DIR/servidor.py" 2>/dev/null || true
  mkdir -p "$(dirname "$AUTO")"
  cat > "$AUTO" <<LOOPAI_AUTO
[Desktop Entry]
Type=Application
Name=LoopAI para Linux (DAWning)
Comment=Stable Audio 3 para Loop Kreaitor y Kit Kreaitor, en 127.0.0.1:$PUERTO
Exec=sh -c 'cd "$DIR" && exec "$PY" "$DIR/servidor.py" --puerto $PUERTO >>"$DIR/loopai.log" 2>&1'
NoDisplay=true
X-GNOME-Autostart-enabled=true
LOOPAI_AUTO
  (cd "$DIR" && nohup "$PY" "$DIR/servidor.py" --puerto "$PUERTO" >>"$DIR/loopai.log" 2>&1 &)
  esperar && COMO="inicio automático del escritorio"
fi
[[ -n "$COMO" ]] || fallo "El programa no ha arrancado. Mira $DIR/loopai.log"
bien "funcionando en 127.0.0.1:$PUERTO, y arrancará solo con la sesión ($COMO)"

printf '\n%s✓ LoopAI para Linux está listo.%s Vuelve a DAWning: lo detecta solo.\n' "$V" "$N"
printf '%s  Para quitarlo: bash "%s/desinstalar.sh"%s\n\n' "$D" "$DIR" "$N"
trap - ERR
