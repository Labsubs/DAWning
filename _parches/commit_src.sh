#!/bin/bash
# DAWning · commitear partes de src/ y datos/ (14-dic-2026, ver claude/montaje.md)
#   bash _parches/commit_src.sh MSGFILE src/interfaz/mezclador.js [otra/ruta …] [ruta=archivo …]
#
# 1. Cuadra la carpeta (`montar.sh`): si alguien tocó dawning.html, antes va a su parte.
# 2. Enseña lo que va a entrar de cada ruta respecto a HEAD. Una ruta a secas es el archivo
#    ENTERO de la carpeta: si otro hilo tiene cambios a medias en esa misma parte, entran
#    también. En ese caso prepara aparte HEAD + tu parche y pásalo como ruta=archivo.
# 3. Commitea con índice propio (commit_blobs.sh): dawning.html se monta de las partes del
#    commit, no de la carpeta, así que no arrastra trabajo ajeno.
# 4. Comprueba que el padre del commit es el HEAD del que salió y que el commit cuadra.
set -e
cd "$(dirname "$0")/.."
[ $# -ge 2 ] || { sed -n '2,3p' "$0"; exit 2; }
MSG="$1"; shift
python3 _parches/montaje/montaje.py montar
R=(); for a in "$@"; do R+=("${a%%=*}"); done
for a in "$@"; do case "$a" in *=*) ;; *) git --no-pager diff --stat HEAD -- "$a";; esac; done
P=$(git rev-parse HEAD)
bash _parches/commit_blobs.sh "$MSG" "$@"
[ "$(git rev-parse HEAD~1)" = "$P" ] || { echo "OJO: HEAD~1 no es $P: otro hilo ha commiteado entre medias. Revisa."; exit 1; }
git reset -q -- "${R[@]}" 2>/dev/null || true
python3 _parches/montaje/montaje.py comprobar HEAD
# El sello de la carpeta (Acerca de DAWning) pasa a decir el commit nuevo.
python3 _parches/montaje/montaje.py montar >/dev/null || true
