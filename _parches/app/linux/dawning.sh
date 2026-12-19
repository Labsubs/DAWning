#!/bin/bash
# =============================================================================
#  DAWning para Linux (Chrome) · el lanzador (18-dic-2026, port a Linux)
#
#  Lo mismo que DAWning.app en el Mac: sirve dawning.html desde
#  http://localhost:8080 con servidor.py (Python 3, sin dependencias) y lo
#  abre en Chrome (o Chromium, Edge, Brave) en modo app, en su propia
#  ventana. Servido desde localhost, DAWning puede grabar, elegir la
#  interfaz de audio y guardar los modelos de Loop Kreaitor y compañía.
#
#  Busca dawning.html y servidor.py a su lado (el paquete de Linux) o, en la
#  carpeta de trabajo, donde viven (dawning.html en la raíz, servidor.py en
#  _parches/app). Registro: ~/.local/state/DAWning/servidor.log.
#
#  Mismas reglas que el lanzador del Mac (_parches/app/lanzador.sh): si en el
#  puerto hay un servidor suyo de esta carpeta y versión, lo usa; si es suyo
#  de otra carpeta o versión, lo cambia; si otro programa sirve este mismo
#  dawning.html, lo usa; si no puede servir, abre el archivo y avisa de lo
#  que se pierde.
#  Sólo para pruebas: DAWNING_PUERTO, DAWNING_CHROME, DAWNING_PYTHON
#  (`ninguno` = sin Python), DAWNING_AVISO (`texto` = sin ventanas).
# =============================================================================
set -u
AQUI="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"

HTML="${DAWNING_HTML:-}"
for h in "$AQUI/dawning.html" "$AQUI/../../../dawning.html"; do
  [ -z "$HTML" ] && [ -f "$h" ] && HTML="$(readlink -f "$h")"
done
SERVIDOR=""
for s in "$AQUI/servidor.py" "$AQUI/../servidor.py"; do
  [ -z "$SERVIDOR" ] && [ -f "$s" ] && SERVIDOR="$(readlink -f "$s")"
done

ESTADO_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/DAWning"
SOPORTE="${XDG_CONFIG_HOME:-$HOME/.config}/DAWning"
PUERTO="${DAWNING_PUERTO:-8080}"

# Un aviso: zenity (GNOME), kdialog (KDE) o, sin ninguno, la terminal y una
# notificación. Con un segundo argumento, ofrece ese botón además de «Abrir»
# y escribe «otro» si se elige.
aviso() {
  local texto="$1" otro="${2:-}"
  if [ "${DAWNING_AVISO:-}" != texto ] && command -v zenity >/dev/null 2>&1; then
    if [ -z "$otro" ]; then zenity --warning --title=DAWning --no-wrap --text="$texto" >/dev/null 2>&1
    else zenity --question --title=DAWning --no-wrap --text="$texto" --ok-label=Abrir --cancel-label="$otro" >/dev/null 2>&1 || echo otro; fi
    return
  fi
  if [ "${DAWNING_AVISO:-}" != texto ] && command -v kdialog >/dev/null 2>&1; then
    if [ -z "$otro" ]; then kdialog --title DAWning --sorry "$texto" >/dev/null 2>&1
    else kdialog --title DAWning --yesno "$texto" --yes-label Abrir --no-label "$otro" >/dev/null 2>&1 || echo otro; fi
    return
  fi
  printf 'DAWning: %s\n' "$texto" >&2
  command -v notify-send >/dev/null 2>&1 && notify-send DAWning "${texto%%$'\n'*}" 2>/dev/null
  return 0
}

if [ -z "$HTML" ]; then
  aviso "No encuentro dawning.html.

Pon este lanzador en la misma carpeta que dawning.html."
  exit 1
fi

# Chrome o un Chromium: el de DAWNING_CHROME, uno del PATH o uno de Flatpak.
CHROME=()
if [ -n "${DAWNING_CHROME:-}" ]; then CHROME=("$DAWNING_CHROME")
else
  for c in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge microsoft-edge-stable brave-browser; do
    command -v "$c" >/dev/null 2>&1 && { CHROME=("$(command -v "$c")"); break; }
  done
  if [ ${#CHROME[@]} -eq 0 ] && command -v flatpak >/dev/null 2>&1; then
    for f in com.google.Chrome org.chromium.Chromium com.microsoft.Edge com.brave.Browser; do
      flatpak info "$f" >/dev/null 2>&1 && { CHROME=(flatpak run "$f"); break; }
    done
  fi
fi
if [ ${#CHROME[@]} -eq 0 ]; then
  aviso "DAWning necesita Chrome (o Chromium, Edge o Brave).

Guardar el proyecto en una carpeta usa la File System Access API, que Firefox no tiene: en Firefox DAWning arrancaría y sonaría, pero no podría guardar.

Instala Google Chrome o Chromium y vuelve a abrir."
  exit 1
fi

urlenc() { python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$1" 2>/dev/null || printf '%s' "$1"; }
pedir() { # pedir RUTA [segundos]: el cuerpo de http://127.0.0.1:PUERTO/RUTA
  if command -v curl >/dev/null 2>&1; then curl -s -m "${2:-1}" "http://127.0.0.1:$PUERTO/$1" 2>/dev/null
  else python3 - "$PUERTO" "$1" "${2:-1}" <<'PY' 2>/dev/null
import sys, urllib.request
try: sys.stdout.buffer.write(urllib.request.urlopen('http://127.0.0.1:%s/%s' % (sys.argv[1], sys.argv[2]), timeout=float(sys.argv[3])).read())
except Exception: sys.exit(1)
PY
  fi
}
responde() { pedir "" >/dev/null || [ -n "$(pedir __dawning)" ]; }

VERSION_SERVIDOR="$(sed -n "s/^VERSION = '\([0-9][0-9]*\)'.*/\1/p" "$SERVIDOR" 2>/dev/null | head -1)"
[ -n "$VERSION_SERVIDOR" ] || VERSION_SERVIDOR=4
RAIZ="$(cd "$(dirname "$HTML")" && pwd -P)"
NOMBRE="$(basename "$HTML")"

quien() { pedir __dawning; }
# ¿El pid escucha de verdad en el puerto? (19-dic-2026, auditoría de los
# ports, punto 3) El pid sale de la respuesta de /__dawning, y esa respuesta la
# puede dar cualquiera que haya cogido antes el puerto —otro usuario del mismo
# ordenador—: diría el pid de un servidor.py nuestro (el de LoopAI o Ableton) y
# su página se abriría con el origen de DAWning. Se mira, como plataforma.js,
# que alguno de los sockets en escucha de ese puerto (/proc/net/tcp y tcp6,
# estado 0A) sea un descriptor de ese pid. Los de otro usuario no se ven.
escucha_en() {
  local p="$1" h ino f l
  h="$(printf '%04X' "$PUERTO")"
  for ino in $(awk -v h=":$h" 'FNR > 1 && $4 == "0A" && substr($2, length($2) - 4) == h { print $10 }' /proc/net/tcp /proc/net/tcp6 2>/dev/null); do
    for f in /proc/"$p"/fd/*; do
      l="$(readlink "$f" 2>/dev/null)" || continue
      [ "$l" = "socket:[$ino]" ] && return 0
    done
  done
  return 1
}
# ¿El pid es un servidor.py nuestro (0), otro DAWning nuestro (1) u otra cosa (2)?
de_quien() {
  local p="$1" c
  case "$p" in ''|*[!0-9]*) return 2 ;; esac
  [ -d "/proc/$p" ] || return 2
  [ "$(stat -c %u "/proc/$p" 2>/dev/null)" = "$(id -u)" ] || return 2
  escucha_en "$p" || return 2
  c="$(tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null)"
  case "$c" in *servidor.py*) return 0 ;; *DAWning*) return 1 ;; esac
  return 2
}
buscar_python() {
  local p prueba='import http.server; http.server.ThreadingHTTPServer'
  if [ -n "${DAWNING_PYTHON:-}" ]; then
    [ "$DAWNING_PYTHON" != ninguno ] && "$DAWNING_PYTHON" -c "$prueba" >/dev/null 2>&1 && { echo "$DAWNING_PYTHON"; return 0; }
    return 1
  fi
  for p in python3 /usr/bin/python3 /usr/local/bin/python3; do
    command -v "$p" >/dev/null 2>&1 && "$p" -c "$prueba" >/dev/null 2>&1 && { command -v "$p"; return 0; }
  done
  return 1
}
servir() {
  local q pid carpeta i py
  q="$(quien)"
  if [ "$(printf '%s\n' "$q" | sed -n 1p)" = dawning ]; then
    pid="$(printf '%s\n' "$q" | sed -n 3p)"; carpeta="$(printf '%s\n' "$q" | sed -n 4p)"
    de_quien "$pid"; i=$?
    [ "$i" -eq 2 ] && return 2
    if [ "$carpeta" = "$RAIZ" ] && [ "$(printf '%s\n' "$q" | sed -n 2p)" = "$VERSION_SERVIDOR" ]; then return 0; fi
    [ "$i" -eq 1 ] && return 2
    kill "$pid" 2>/dev/null
    for i in $(seq 20); do responde || break; sleep 0.1; done
  elif responde; then
    pedir "$(urlenc "$NOMBRE")" 5 | cmp -s - "$HTML" && return 0
    return 2
  fi
  [ -n "$SERVIDOR" ] || return 4
  py="$(buscar_python)" || return 3
  mkdir -p "$ESTADO_DIR"
  if command -v setsid >/dev/null 2>&1; then
    setsid -f "$py" "$SERVIDOR" "$RAIZ" "$PUERTO" </dev/null >>"$ESTADO_DIR/servidor.log" 2>&1
  else
    nohup "$py" "$SERVIDOR" "$RAIZ" "$PUERTO" </dev/null >>"$ESTADO_DIR/servidor.log" 2>&1 & disown 2>/dev/null
  fi
  for i in $(seq 30); do sleep 0.1; [ "$(quien | sed -n 1p)" = dawning ] && return 0; done
  return 4
}

QUE_SE_PIERDE="Se abre como archivo: no podrás grabar ni elegir la interfaz de audio, y Loop Kreaitor, Kit Kreaitor, Separar stems y Separar baterías bajarán sus modelos en cada sesión."

servir
ESTADO=$?
if [ "$ESTADO" -eq 0 ]; then
  URL="http://localhost:$PUERTO/$(urlenc "$NOMBRE")"
else
  URL="file://$(urlenc "$HTML")"
  case "$ESTADO" in
    2) aviso "El puerto $PUERTO lo está usando otro programa, así que DAWning no puede servirse desde localhost.

$QUE_SE_PIERDE

Cierra ese programa y vuelve a abrir DAWning." ;;
    3) if [ ! -f "$SOPORTE/sin-python-no-avisar" ]; then
         r="$(aviso "DAWning no encuentra Python 3, que necesita para servirse desde localhost.

$QUE_SE_PIERDE

Instálalo con el gestor de paquetes de tu sistema (por ejemplo: sudo apt install python3) y vuelve a abrir DAWning." "No avisar más")"
         [ "$r" = otro ] && mkdir -p "$SOPORTE" && touch "$SOPORTE/sin-python-no-avisar"
       fi ;;
    *) aviso "El servidor de DAWning no ha arrancado.

$QUE_SE_PIERDE

Lo que haya dicho está en $ESTADO_DIR/servidor.log." ;;
  esac
fi

exec "${CHROME[@]}" --app="$URL" --class=DAWning --window-size=1600,1000 >/dev/null 2>&1
