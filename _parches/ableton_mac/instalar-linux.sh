#!/bin/bash
# =============================================================================
#  Instalar Ableton para Linux — el puente de DAWning con Ableton Live y con
#  Ableton Link. Este archivo lo ha fabricado DAWning (Archivo ▸ Conectar ▸
#  Ableton para Linux…). Se abre en un terminal con:
#
#      bash "$(xdg-user-dir DOWNLOAD 2>/dev/null || echo ~/Downloads)/instalar-ableton.sh"
#
#  Live no tiene versión para Linux, pero los sets viajan igual (un .als de
#  quien use Live, a DAWning; un proyecto de DAWning, a Live) y Link sincroniza
#  el tempo con todo lo que lo hable en la red.
#  Qué hace, en este orden, y nada más:
#   1. comprueba que es Linux con sitio en el disco;
#   2. instala uv (el gestor de Python de Astral) en ~/.local/bin si no está;
#   3. baja DawVert de GitHub (SatyrDiamond/DawVert, GPL-3.0) en un commit fijo
#      y le aplica los arreglos de DAWning;
#   4. crea su Python (3.10) con lo que DawVert necesita —y websockets, y
#      aalink (GPL-3.0+), que trae Ableton Link para la sincronización—;
#   5. escribe el programa servidor.py y sus ayudantes;
#   6. lo deja arrancando con la sesión (systemd --user; si no hay, con el
#      arranque automático del escritorio) en 127.0.0.1:__PUERTO__, donde sólo
#      DAWning en este ordenador puede hablarle.
#  Los diálogos para elegir un set o una carpeta son los de zenity o kdialog.
#  Todo queda en «${XDG_DATA_HOME:-~/.local/share}/DAWning/Ableton». Para quitarlo:
#      bash "${XDG_DATA_HOME:-$HOME/.local/share}/DAWning/Ableton/desinstalar.sh"
#  Licencias: aalink es GPL-3.0+ y Ableton Link, GPL-2.0+. DawVert es GPL-3.0 y va como programa aparte, con su código y
#  los cambios que se le hacen (dawvert_parches.diff) en la misma carpeta.
# =============================================================================
set -euo pipefail

PUERTO=__PUERTO__
COMMIT=__COMMIT__
VERSION=__VERSION__
DIR="${XDG_DATA_HOME:-$HOME/.local/share}/DAWning/Ableton"
UNIDAD=dawning-ableton.service
UDIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
AUTO="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/dawning-ableton.desktop"
PY="$DIR/.venv/bin/python"

if [[ -t 1 ]]; then B=$'\033[1m'; V=$'\033[1;32m'; R=$'\033[1;31m'; C=$'\033[1;36m'; D=$'\033[2m'; N=$'\033[0m'; else B=; V=; R=; C=; D=; N=; fi
paso() { printf '\n%s→ %s%s\n' "$C" "$1" "$N"; }
bien() { printf '  %s✓%s %s\n' "$V" "$N" "$1"; }
fallo() { printf '\n%s✗ %s%s\n\n' "$R" "$1" "$N" >&2; exit 1; }
trap 'printf "\n%s✗ La instalación se ha parado en la línea %s.%s Puedes volver a lanzarla: lo hecho no se repite.\n\n" "$R" "$LINENO" "$N" >&2' ERR

printf '\n%sAbleton para Linux %s%s · el puente de DAWning con Ableton Live y Link\n' "$B" "$VERSION" "$N"
printf '%sCarpeta: %s%s\n' "$D" "$DIR" "$N"

# ---------------------------------------------------------------- 1. el ordenador
paso "Comprobando el ordenador"
[[ "$(uname -s)" == Linux ]] || fallo "Este instalador es para Linux."
for c in curl tar patch sha256sum; do command -v $c >/dev/null 2>&1 || fallo "Hace falta $c (por ejemplo: sudo apt install $c)."; done
mkdir -p "$DIR"
LIBRE=$(( $(df -Pk "$DIR" | awk 'NR==2 {print $4}') / 1048576 ))
(( LIBRE >= 2 )) || fallo "Hacen falta unos 2 GB libres y hay $LIBRE GB."
bien "$(. /etc/os-release 2>/dev/null && echo "${PRETTY_NAME:-Linux}" || echo Linux), $(uname -m), $LIBRE GB libres"
if ! command -v zenity >/dev/null 2>&1 && ! command -v kdialog >/dev/null 2>&1; then
  printf '  %sSin zenity ni kdialog no se pueden elegir sets ni carpetas (sí soltar un .als en DAWning): sudo apt install zenity%s\n' "$D" "$N"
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

# ---------------------------------------------------------------- 3. DawVert
paso "DawVert (SatyrDiamond, GitHub) con los arreglos de DAWning"
cat > "$DIR/dawvert_parches.diff" <<'ABLETON_DIFF'
__DIFF__
ABLETON_DIFF
FIRMA="$COMMIT $(sha256sum "$DIR/dawvert_parches.diff" | cut -c1-16)"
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
# Las versiones con las que se probó en el Mac; `av` y aalink, sólo en rueda
# (las hay para Linux x86-64 y ARM64).
uv pip install --quiet --python "$PY" --only-binary av \
  "varint==1.0.2" "numpy==2.2.6" "mido==1.3.3" "lxml==6.1.3" "chardet==7.6.0" "av>=15.1,<18" \
  "beautifulsoup4==4.15.0" "blackboxprotobuf==1.0.1" "protobuf==3.10.0" "pypng==0.20220715.0" "rpp==0.5" \
  "websockets>=13,<16" "aalink==0.2.3"
(cd "$DIR/DawVert" && "$PY" -c 'from objects import core; import websockets, av, aalink; print("DawVert listo · websockets", websockets.__version__, "· av", av.__version__, "· Link")') > "$DIR/.prueba" 2>&1 \
  || { cat "$DIR/.prueba" >&2; fallo "DawVert no arranca con este Python."; }
bien "$(tail -1 "$DIR/.prueba")"
rm -f "$DIR/.prueba"

# ---------------------------------------------------------------- 5. el programa
paso "El programa Ableton para Linux"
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
cat > "$DIR/desinstalar.sh" <<ABLETON_DESINSTALAR
#!/bin/bash
# Quita Ableton para Linux: el programa, DawVert y su Python. Los proyectos de
# Live que haya hecho se quedan donde los guardaste.
systemctl --user disable --now $UNIDAD 2>/dev/null || true
rm -f "$UDIR/$UNIDAD" "$AUTO"
systemctl --user daemon-reload 2>/dev/null || true
pkill -f "$DIR/servidor.py" 2>/dev/null || true
rm -rf "$DIR"
echo "Ableton para Linux quitado."
ABLETON_DESINSTALAR

vivo() { curl -fs "http://127.0.0.1:$PUERTO/estado" >/dev/null 2>&1; }
esperar() { for i in $(seq 1 60); do vivo && return 0; sleep 0.5; done; return 1; }
COMO=
if [[ -z "${ABLETON_SIN_SYSTEMD:-}" ]] && systemctl --user show-environment >/dev/null 2>&1; then
  paso "Arranque con la sesión (systemd --user)"
  mkdir -p "$UDIR"
  rm -f "$AUTO"
  # Que los diálogos encuentren el escritorio aunque el servicio arranque antes.
  systemctl --user import-environment DISPLAY WAYLAND_DISPLAY XAUTHORITY XDG_CURRENT_DESKTOP 2>/dev/null || true
  cat > "$UDIR/$UNIDAD" <<ABLETON_UNIDAD
[Unit]
Description=Ableton para Linux (DAWning): DawVert y Link en 127.0.0.1:$PUERTO
After=network.target

[Service]
ExecStart="$PY" "$DIR/servidor.py" --puerto $PUERTO
WorkingDirectory=$DIR
Restart=on-failure
RestartSec=3
StandardOutput=append:$DIR/ableton.log
StandardError=append:$DIR/ableton.log

[Install]
WantedBy=default.target
ABLETON_UNIDAD
  systemctl --user daemon-reload
  systemctl --user enable $UNIDAD >/dev/null 2>&1
  systemctl --user restart $UNIDAD
  esperar && COMO="systemd --user ($UNIDAD)"
fi
if [[ -z "$COMO" ]]; then
  paso "Arranque con la sesión (inicio automático del escritorio)"
  pkill -f "$DIR/servidor.py" 2>/dev/null || true
  mkdir -p "$(dirname "$AUTO")"
  cat > "$AUTO" <<ABLETON_AUTO
[Desktop Entry]
Type=Application
Name=Ableton para Linux (DAWning)
Comment=DawVert y Ableton Link para DAWning, en 127.0.0.1:$PUERTO
Exec=sh -c 'cd "$DIR" && exec "$PY" "$DIR/servidor.py" --puerto $PUERTO >>"$DIR/ableton.log" 2>&1'
NoDisplay=true
X-GNOME-Autostart-enabled=true
ABLETON_AUTO
  (cd "$DIR" && nohup "$PY" "$DIR/servidor.py" --puerto "$PUERTO" >>"$DIR/ableton.log" 2>&1 &)
  esperar && COMO="inicio automático del escritorio"
fi
[[ -n "$COMO" ]] || fallo "El programa no ha arrancado. Mira $DIR/ableton.log"
bien "funcionando en 127.0.0.1:$PUERTO, y arrancará solo con la sesión ($COMO)"

printf '\n%s✓ Ableton para Linux está listo.%s Vuelve a DAWning: lo detecta solo.\n' "$V" "$N"
printf '%s  Para quitarlo: bash "%s/desinstalar.sh"%s\n\n' "$D" "$DIR" "$N"
trap - ERR
