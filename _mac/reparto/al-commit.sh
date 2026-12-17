#!/bin/bash
# ============================================================================
# DAWning · el gancho post-commit (6-dic-2026, Lord Labsubs: «que cada vez que
# actualizo dawning.html se actualicen DAWning.app y DAWning (Mac) sin que te
# tenga que avisar»)
#
# Lo instala `bash _mac/reparto/al-commit.sh instalar` (.git/hooks/post-commit
# llama a este archivo, así que cambiarlo aquí basta). En cada commit:
#
#  · Si el commit toca dawning.html: la copia de DAWning.app
#    (Contents/Resources/dawning.html, el paracaídas) pasa a la del commit.
#    DAWning.app y DAWning (Mac) de la carpeta ya abren el html de la carpeta:
#    no hay que tocarlas (y a DAWning (Mac) no se le toca por dentro: cambiaría
#    su firma y macOS volvería a pedir el micrófono).
#  · Si toca dawning.html, la carcasa (_mac/app), el motor (_mac/motor/*.js),
#    servidor.py/entradas.py o _mac/reparto: rehace el .dmg con
#    `RAPIDO=1 _mac/repartir.sh`, EN SEGUNDO PLANO (el commit no espera; tarda
#    un minuto), con el dawning.html de ESE commit.
#
# No bloquea ni rompe nada: sale enseguida con 0 pase lo que pase. Uno cada
# vez (un candado en ~/tmp/dawning-reparto/candado): si llegan commits
# mientras monta, deja apuntado que falta otro y lo hace al acabar, con el
# último. No hace commits, así que no se llama a sí mismo. Si el montaje no
# llega a empezar (caja de arena), queda .reparto-pendiente (ver MARCA). Registro:
# ~/Library/Logs/DAWning/reparto.log. DAWNING_SIN_REPARTO=1 lo salta.
# ============================================================================
CARPETA="$(cd "$(dirname "$0")/../.." && pwd)"
OBRA="$HOME/tmp/dawning-reparto"
LOG="$HOME/Library/Logs/DAWning/reparto.log"
CANDADO="$OBRA/candado"
# La marca en la carpeta: «falta montar el .dmg». Se pone en cada commit que
# lo pide y la quita la pasada que lo monta. Si el commit lo hace una sesión
# de Claude con caja de arena, el montaje no puede ni empezar (no puede
# escribir fuera de la carpeta ni montar discos): la marca se queda y lo
# lanza DAWning (Mac) al abrirse o mientras está abierta (ver `reparto` en
# _mac/app/main.js).
MARCA="$CARPETA/.reparto-pendiente"
FALTA="$OBRA/falta-otro"

case "${1:-}" in
instalar)
  G="$(git -C "$CARPETA" rev-parse --git-path hooks)"; case "$G" in /*) ;; *) G="$CARPETA/$G";; esac
  mkdir -p "$G"
  printf '#!/bin/sh\n# DAWning: ver _mac/reparto/al-commit.sh\n[ -f "$(git rev-parse --show-toplevel)/_mac/reparto/al-commit.sh" ] && /bin/bash "$(git rev-parse --show-toplevel)/_mac/reparto/al-commit.sh" </dev/null >/dev/null 2>&1\nexit 0\n' > "$G/post-commit"
  chmod +x "$G/post-commit"; echo "instalado: $G/post-commit"; exit 0;;
montar) ;;   # el trabajo de verdad, ya en segundo plano (abajo)
*)
  # ---- lo que corre dentro del commit: rápido, y siempre 0 ----
  [ -n "${DAWNING_SIN_REPARTO:-}" ] && exit 0
  CAMBIOS="$(git -C "$CARPETA" diff-tree --no-commit-id --name-only -r --root HEAD 2>/dev/null)"
  if printf '%s\n' "$CAMBIOS" | grep -qx 'dawning.html'; then
    D="$CARPETA/DAWning.app/Contents/Resources/dawning.html"
    [ -d "$(dirname "$D")" ] && git -C "$CARPETA" show HEAD:dawning.html > "$D.nuevo" 2>/dev/null && { python3 "$CARPETA/_parches/montaje/montaje.py" sellar "$D.nuevo" >/dev/null 2>&1; mv -f "$D.nuevo" "$D"; }
  fi
  printf '%s\n' "$CAMBIOS" | grep -qE '^(dawning\.html|_mac/app/|_mac/motor/[^/]+\.js|_parches/app/(servidor|entradas)\.py|_mac/reparto/|_mac/repartir\.sh)' || exit 0
  touch "$MARCA" 2>/dev/null
  mkdir -p "$OBRA" "$(dirname "$LOG")" 2>/dev/null || exit 0
  touch "$FALTA" 2>/dev/null || exit 0
  echo "$(date '+%Y-%m-%d %H:%M:%S') · commit $(git -C "$CARPETA" rev-parse --short HEAD): se lanza el montaje" >>"$LOG"
  # En su propia sesión (setsid): si el commit lo hace un programa que al
  # acabar mata a sus hijos (así se perdían los de las sesiones de Claude),
  # el montaje sigue.
  /usr/bin/perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' /bin/bash "$0" montar </dev/null >>"$LOG" 2>&1 &
  exit 0;;
esac

# ---- montar: uno cada vez; mientras haya algo pendiente, otra pasada ----
mkdir "$CANDADO" 2>/dev/null || {
  # ¿Candado de una pasada que murió? (más de 20 minutos)
  if [ -n "$(find "$CANDADO" -maxdepth 0 -mmin +20 2>/dev/null)" ]; then rm -rf "$CANDADO"; mkdir "$CANDADO" 2>/dev/null || exit 0
  else exit 0; fi   # la que está montando verá «falta-otro» al acabar
}
trap 'rm -rf "$CANDADO"' EXIT
while [ -f "$FALTA" ] || [ -f "$MARCA" ]; do
  rm -f "$FALTA" "$MARCA"
  H="$(git -C "$CARPETA" rev-parse --short HEAD 2>/dev/null)"
  echo "==== $(date '+%Y-%m-%d %H:%M:%S') · .dmg para el commit $H"
  git -C "$CARPETA" show HEAD:dawning.html > "$OBRA/dawning-commit.html" || { echo "no se puede sacar dawning.html del commit"; continue; }
  # El montaje (14-dic-2026, claude/montaje.md): dawning.html es la concatenación de las partes de
  # src/orden.txt. Si las del commit no lo pegan, alguien ha commiteado una cosa sin la otra: no se
  # reparte hasta que se arregle (`bash _parches/commit_blobs.sh MSG`, sin rutas, saca las partes del HTML).
  if git -C "$CARPETA" cat-file -e HEAD:src/orden.txt 2>/dev/null && command -v python3 >/dev/null 2>&1; then
    python3 "$CARPETA/_parches/montaje/montaje.py" comprobar HEAD || { echo "==== MAL ($H): las partes de src/ y datos/ no pegan el dawning.html del commit; no se reparte"; continue; }
  fi
  # El sello (Acerca de DAWning, 17-dic-2026): en git va vacío; la copia que se reparte lleva su commit.
  python3 "$CARPETA/_parches/montaje/montaje.py" sellar "$OBRA/dawning-commit.html" || true
  if DAWNING_HTML="$OBRA/dawning-commit.html" RAPIDO=1 /bin/bash "$CARPETA/_mac/repartir.sh"; then echo "==== bien ($H)"
  else echo "==== MAL ($H): mira arriba"; fi
done
exit 0
