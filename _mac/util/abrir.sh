#!/bin/bash
# Abre DAWning (Mac) con el puerto de depuración 9223 y espera a que la página
# tenga su contexto en marcha (hasta 60 s). Para las pruebas de la cola:
#   source _mac/util/abrir.sh   …   cerrar_app
# Se lanza el ejecutable desde aquí (no con `open`): así no depende de los
# avisos de macOS que la app nueva pueda tener pendientes (Documentos,
# micrófono), que esperan a que alguien los conteste.
APP="$PWD/DAWning (Mac).app"; EL="$APP/Contents/MacOS/Electron"; S=_mac/util/sonda.js
cerrar_app() { [ -n "${APP_PID:-}" ] && kill $APP_PID 2>/dev/null; sleep 2; }
unset ELECTRON_RUN_AS_NODE
"$EL" --remote-debugging-port=9223 >/tmp/dawning-app.txt 2>&1 & APP_PID=$!
export ELECTRON_RUN_AS_NODE=1 SONDA_MS=60000
for i in $(seq 1 60); do sleep 1; r=$("$EL" $S 9223 'typeof AUD !== "undefined" && typeof ctx !== "undefined" && ctx && ctx.state === "running" && document.readyState === "complete" ? "si" : "no"' 2>/dev/null); [ "$r" = '"si"' ] && break; done
sleep 2; echo "app lista en ~$i s (pid $APP_PID)"
