#!/bin/bash
# Commit con índice propio de archivos dados como ruta=archivo (contenido ya preparado sobre HEAD),
# sin tocar el índice compartido ni el árbol de trabajo. Uso: commit_blobs.sh MSG ruta=archivo ...
# `ruta` a secas es el archivo de la carpeta; `ruta=` (sin archivo) lo quita del commit.
#
# EL MONTAJE (14-dic-2026, ver claude/montaje.md): dawning.html es la concatenación de las partes de
# src/orden.txt y un commit lleva SIEMPRE las dos cosas a juego. Lo cuadra este guion, en su índice:
#  · si el commit trae partes (src/…, datos/…), dawning.html se monta de ellas;
#  · si trae un dawning.html entero (el camino de antes), el cambio se lleva a la parte que toca.
# Para commitear partes, mejor `_parches/commit_src.sh`, que antes cuadra la carpeta.
set -e
MSG="$1"; shift
T=$(mktemp -d /tmp/x.XXXX); export GIT_INDEX_FILE=$T/idx
P=$(git rev-parse HEAD); git read-tree HEAD
for a in "$@"; do r="${a%%=*}"; f="${a#*=}"
  if [ -z "$f" ]; then git update-index --force-remove "$r"; continue; fi
  h=$(git hash-object -w "$f"); m=$(git ls-files -s -- "$r" | cut -d" " -f1); [ -x "$f" ] && m=100755; git update-index --add --cacheinfo ${m:-100644},$h,"$r"; done   # el modo de HEAD, o 755 si el archivo es ejecutable (el lanzador de DAWning.app)
if [ -f _parches/montaje/montaje.py ] && git cat-file -e :src/orden.txt 2>/dev/null; then
  MONTAJE_TOCADAS=$T/tocadas python3 _parches/montaje/montaje.py cuadrar-indice
fi
C=$(git commit-tree "$(git write-tree)" -p "$P" -F "$MSG")
git update-ref HEAD "$C" "$P"; unset GIT_INDEX_FILE
git log --oneline -1
# Lo que el montaje ha añadido al commit sale del índice compartido, que si no lo daría por deshecho.
[ -s "$T/tocadas" ] && { tr '\n' '\0' < "$T/tocadas" | xargs -0 git reset -q -- 2>/dev/null || true; }
# El gancho post-commit (8-dic-2026): commit-tree no lo lanza, y sin él el
# .dmg y el paracaídas de DAWning.app no se ponían al día (_mac/reparto/al-commit.sh).
G="$(git rev-parse --git-path hooks)/post-commit"; [ -x "$G" ] && "$G" || true
