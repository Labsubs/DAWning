#!/bin/bash
# DAWning · montar dawning.html de sus partes (src/orden.txt). Ver claude/montaje.md.
#   bash montar.sh                  cuadra la carpeta: pega las partes y, si alguien ha
#                                   tocado dawning.html, reabsorbe ese cambio en su parte
#   bash montar.sh --comprobar      ¿las partes pegadas son dawning.html? (sin escribir)
#   bash montar.sh --comprobar HEAD lo mismo, en un commit
#   bash montar.sh --donde 123456   línea de dawning.html -> parte:línea
D="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in
  --comprobar) shift; exec python3 "$D/_parches/montaje/montaje.py" comprobar "$@";;
  --donde)     shift; exec python3 "$D/_parches/montaje/montaje.py" donde "$@";;
  "")          exec python3 "$D/_parches/montaje/montaje.py" montar;;
  *)           sed -n '2,8p' "$0"; exit 2;;
esac
