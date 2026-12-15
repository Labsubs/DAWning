#!/bin/bash
# ============================================================================
# DAWning.app · el lanzador
#
# CHROME Y NO EL NAVEGADOR POR DEFECTO, a proposito: guardar el proyecto en una
# carpeta necesita la File System Access API, que hoy solo tienen Chrome y los
# que van sobre Chromium. Abrirlo en Safari daria una aplicacion que arranca,
# suena y no puede guardar, y eso es peor que no abrir: el usuario no tiene por
# que saber por que. Si no hay Chrome, se dice.
#
# EN MODO APP (--app=), o sea sin barra de direcciones ni pestanas: una ventana
# que parece una aplicacion, que es lo que se pidio.
#
# EL HTML SE BUSCA PRIMERO AL LADO DEL .APP. Asi el .app puesto en la carpeta
# del proyecto abre SIEMPRE el ultimo `dawning.html`, recien commiteado, sin
# volver a montar nada. La copia de dentro es el paracaidas: vale para llevarse
# el .app a otro sitio, y NO se actualiza sola — no es un espejo.
#
# SERVIDO DESDE LOCALHOST, NO COMO ARCHIVO (25-oct-2026). Abierto como
# `file://`, Chrome le da a DAWning un origen anonimo y le quita el microfono,
# la eleccion de interfaz y la cache de los modelos de IA (Loop Kreaitor, Kit
# Kreaitor, Separar stems y baterias: sin ella se bajan en cada sesion). El
# lanzador arranca `Resources/servidor.py` con el Python 3 que encuentre, en
# http://localhost:8080, y abre DAWning desde ahi. Si ya hay uno suyo
# sirviendo esta misma carpeta, lo usa; si es suyo pero de otra carpeta, lo
# releva; si el puerto lo tiene otro programa que sirve este mismo
# dawning.html (un `python3 -m http.server` a mano), tambien lo usa.
# Sin Python, con el puerto ocupado por otra cosa o si el servidor no arranca,
# se abre como antes, como archivo, y un dialogo dice que se pierde.
# El servidor sigue vivo al cerrar DAWning (gasta casi nada) y se acaba al
# cerrar la sesion del Mac. Lo que escribe va a ~/Library/Logs/DAWning.
#
# EL PUERTO NO CAMBIA NUNCA: el origen (localhost:8080) es donde Chrome guarda
# las preferencias, Abrir recientes, la carpeta de presets y la cache de los
# modelos. Otro puerto, u otro nombre (127.0.0.1), seria empezar de cero.
#
# Para las pruebas, y solo para ellas: DAWNING_PUERTO, DAWNING_CHROME,
# DAWNING_PYTHON y DAWNING_OSASCRIPT cambian el puerto, el navegador, el Python
# y el programa de los dialogos.
# ============================================================================
set -u

APP="$(cd "$(dirname "$0")/../.." && pwd)"
CARPETA="$(dirname "$APP")"
OSA="${DAWNING_OSASCRIPT:-/usr/bin/osascript}"
CURL=/usr/bin/curl

HTML="$CARPETA/dawning.html"
[ -f "$HTML" ] || HTML="$APP/Contents/Resources/dawning.html"

if [ ! -f "$HTML" ]; then
  "$OSA" -e 'display dialog "No encuentro dawning.html.\n\nPon DAWning.app en la misma carpeta que dawning.html, o vuelve a montar el .app con su copia dentro." with title "DAWning" buttons {"Vale"} default button 1 with icon stop' >/dev/null 2>&1
  exit 1
fi

# --- Chrome ---------------------------------------------------------------
CHROME="${DAWNING_CHROME:-}"
if [ -z "$CHROME" ]; then
  for c in "/Applications/Google Chrome.app" \
           "$HOME/Applications/Google Chrome.app" \
           "/Applications/Chromium.app" \
           "/Applications/Microsoft Edge.app" \
           "/Applications/Brave Browser.app"; do
    [ -d "$c" ] && { CHROME="$c"; break; }
  done
fi

if [ -z "$CHROME" ]; then
  "$OSA" -e 'display dialog "DAWning necesita Chrome.\n\nGuardar el proyecto en una carpeta usa la File System Access API, que Safari no tiene: en Safari DAWning arrancaria y sonaria, pero no podria guardar.\n\nInstala Google Chrome y vuelve a abrir." with title "DAWning" buttons {"Vale"} default button 1 with icon caution' >/dev/null 2>&1
  exit 1
fi

# El ejecutable de un navegador se llama como su bundle sin el `.app` en los
# cuatro que se buscan aqui. `ls | head -1` habria valido hoy y habria elegido
# el primero por orden alfabetico el dia que Chrome meta otro binario al lado.
BIN="$(basename "$CHROME" .app)"
[ -x "$CHROME/Contents/MacOS/$BIN" ] || BIN="$(ls "$CHROME/Contents/MacOS/" | head -1)"

# --- la ruta, a URL -------------------------------------------------------
# Byte a byte y con LC_ALL=C: la carpeta puede llamarse «Dawning Files» —con un
# espacio— o llevar acentos, y un `file://` sin codificar no abre.
urlenc() {
  local LC_ALL=C str="$1" out="" ch
  while [ -n "$str" ]; do
    ch=${str%"${str#?}"}
    str=${str#?}
    case "$ch" in
      [a-zA-Z0-9._~/-]) out="$out$ch" ;;
      *) out="$out$(printf '%%%02X' "'$ch")" ;;
    esac
  done
  printf '%s' "$out"
}

# --- un dialogo con botones; escribe el que se pulso ----------------------
# Los textos van por argumentos y no dentro del AppleScript: asi una comilla o
# un acento no rompen nada. El ultimo boton es el de por defecto.
dialogo() {
  "$OSA" - "$@" <<'AS' 2>/dev/null
on run argv
  set texto to item 1 of argv
  set botones to rest of argv
  set r to display dialog texto with title "DAWning" buttons botones default button (count of botones) with icon caution
  return button returned of r
end run
AS
}

# --- el servidor ----------------------------------------------------------
PUERTO="${DAWNING_PUERTO:-8080}"
SERVIDOR="$APP/Contents/Resources/servidor.py"
# La version la dice el propio servidor.py (14-dic-2026): asi no se quedan
# dos numeros distintos y se releva sin necesidad.
VERSION_SERVIDOR="$(sed -n "s/^VERSION = '\([0-9][0-9]*\)'.*/\1/p" "$SERVIDOR" 2>/dev/null | head -1)"
[ -n "$VERSION_SERVIDOR" ] || VERSION_SERVIDOR=4
LSOF="${DAWNING_LSOF:-/usr/sbin/lsof}"
RAIZ="$(cd "$(dirname "$HTML")" && pwd -P)"
NOMBRE="$(basename "$HTML")"
SOPORTE="$HOME/Library/Application Support/DAWning"
REGISTRO="$HOME/Library/Logs/DAWning"

quien() { "$CURL" -s -m 1 "http://127.0.0.1:$PUERTO/__dawning" 2>/dev/null; }

# ¿El pid que dice /__dawning es de verdad el que escucha en el puerto, es de
# este usuario y es un servidor de DAWning? Cualquiera puede contestar
# «dawning» en /__dawning (14-dic-2026). 0 servidor.py · 1 DAWning (Mac),
# que sirve desde dentro y no se mata · 2 otro.
de_quien() {
  local p="$1" c
  case "$p" in ''|*[!0-9]*) return 2 ;; esac
  "$LSOF" -nP -iTCP:"$PUERTO" -sTCP:LISTEN -t 2>/dev/null | grep -qx "$p" || return 2
  [ "$(/bin/ps -o uid= -p "$p" 2>/dev/null | tr -d ' ')" = "$(id -u)" ] || return 2
  c="$(/bin/ps -o command= -p "$p" 2>/dev/null)"
  case "$c" in
    *servidor.py*) return 0 ;;
    *DAWning*) return 1 ;;
  esac
  return 2
}

# Python 3 con `http.server` de verdad. El /usr/bin/python3 de macOS es un
# señuelo si no estan las herramientas de linea de ordenes de Apple: llamarlo
# abre el instalador. Por eso solo se usa si `xcode-select -p` dice que estan.
buscar_python() {
  local p prueba='import http.server; http.server.ThreadingHTTPServer'
  if [ -n "${DAWNING_PYTHON:-}" ]; then
    [ "$DAWNING_PYTHON" != ninguno ] && "$DAWNING_PYTHON" -c "$prueba" >/dev/null 2>&1 && { echo "$DAWNING_PYTHON"; return 0; }
    return 1
  fi
  for p in /opt/homebrew/bin/python3 /usr/local/bin/python3 \
           /Library/Frameworks/Python.framework/Versions/Current/bin/python3; do
    [ -x "$p" ] && "$p" -c "$prueba" >/dev/null 2>&1 && { echo "$p"; return 0; }
  done
  if /usr/bin/xcode-select -p >/dev/null 2>&1 && [ -x /usr/bin/python3 ]; then
    /usr/bin/python3 -c "$prueba" >/dev/null 2>&1 && { echo /usr/bin/python3; return 0; }
  fi
  return 1
}

# 0 servido · 2 el puerto lo tiene otro · 3 sin Python · 4 no arranco
servir() {
  local q pid carpeta i py
  q="$(quien)"
  if [ "$(printf '%s\n' "$q" | sed -n 1p)" = dawning ]; then
    pid="$(printf '%s\n' "$q" | sed -n 3p)"
    carpeta="$(printf '%s\n' "$q" | sed -n 4p)"
    de_quien "$pid"; i=$?
    [ "$i" -eq 2 ] && return 2
    if [ "$carpeta" = "$RAIZ" ] && [ "$(printf '%s\n' "$q" | sed -n 2p)" = "$VERSION_SERVIDOR" ]; then
      return 0
    fi
    # El de DAWning (Mac) de otra carpeta: es la app entera, no se mata.
    [ "$i" -eq 1 ] && return 2
    # Suyo, pero de otra carpeta o de otra version: se releva.
    kill "$pid" 2>/dev/null
    for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
      "$CURL" -s -o /dev/null -m 1 "http://127.0.0.1:$PUERTO/" || break
      sleep 0.1
    done
  elif "$CURL" -s -o /dev/null -m 1 "http://127.0.0.1:$PUERTO/"; then
    # Otro programa en el puerto. Si sirve este mismo dawning.html, vale.
    "$CURL" -s -m 5 "http://127.0.0.1:$PUERTO/$(urlenc "$NOMBRE")" 2>/dev/null | cmp -s - "$HTML" && return 0
    return 2
  fi
  [ -f "$SERVIDOR" ] || return 4
  py="$(buscar_python)" || return 3
  mkdir -p "$REGISTRO"
  nohup "$py" "$SERVIDOR" "$RAIZ" "$PUERTO" </dev/null >>"$REGISTRO/servidor.log" 2>&1 &
  disown 2>/dev/null
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do
    sleep 0.1
    [ "$(quien | sed -n 1p)" = dawning ] && return 0
  done
  return 4
}

QUE_SE_PIERDE="Se abre como archivo, como antes: no podrás grabar ni elegir la interfaz de audio, y Loop Kreaitor, Kit Kreaitor, Separar stems y Separar baterías bajarán sus modelos en cada sesión."

servir
ESTADO=$?
if [ "$ESTADO" -eq 0 ]; then
  URL="http://localhost:$PUERTO/$(urlenc "$NOMBRE")"
else
  URL="file://$(urlenc "$HTML")"
  case "$ESTADO" in
    2)
      dialogo "El puerto $PUERTO lo está usando otro programa, así que DAWning no puede servirse desde localhost.

$QUE_SE_PIERDE

Cierra ese programa y vuelve a abrir DAWning." "Abrir" >/dev/null ;;
    3)
      if [ ! -f "$SOPORTE/sin-python-no-avisar" ]; then
        r="$(dialogo "DAWning no encuentra Python 3, que necesita para servirse desde localhost.

$QUE_SE_PIERDE

Python 3 viene con las herramientas de línea de órdenes de Apple: «Instalar…» abre su instalador. Cuando acabe, vuelve a abrir DAWning." "No avisar más" "Instalar…" "Abrir")"
        case "$r" in
          "Instalar…") /usr/bin/xcode-select --install >/dev/null 2>&1 & ;;
          "No avisar más") mkdir -p "$SOPORTE" && touch "$SOPORTE/sin-python-no-avisar" ;;
        esac
      fi ;;
    *)
      dialogo "El servidor de DAWning no ha arrancado.

$QUE_SE_PIERDE

Lo que haya dicho está en ~/Library/Logs/DAWning/servidor.log." "Abrir" >/dev/null ;;
  esac
fi

exec "$CHROME/Contents/MacOS/$BIN" \
  --app="$URL" \
  --window-size=1600,1000 \
  >/dev/null 2>&1
