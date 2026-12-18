#!/bin/bash
# =============================================================================
#  Las teclas de DAWning en StreamController (Stream Deck en Linux)
#  Uso:  bash instalar.sh            bash instalar.sh --quitar
#  Escribe las páginas «DAWning» y «DAWning · más» (y sus teclas) en las de
#  StreamController. Con StreamController abierto, ciérralo y vuelve a
#  abrirlo para que las vea. Lo hace generar stream_deck/fuente/streamcontroller.py.
# =============================================================================
set -eu
AQUI="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
python3 - "$AQUI" "${1:-}" <<'PY'
import json, os, shutil, sys
aqui, orden = sys.argv[1], sys.argv[2]
var = os.path.expanduser('~/.var/app/com.core447.StreamController')
datos = os.path.join(var, 'data')
try:   # la carpeta de datos que se haya elegido en StreamController
    datos = json.load(open(os.path.join(var, 'static', 'settings.json'))).get('data-path') or datos
except (OSError, ValueError):
    pass
pags, teclas = os.path.join(datos, 'pages'), os.path.join(datos, 'DAWning')
P = json.load(open(os.path.join(aqui, 'paginas.json'), encoding='utf-8'))
if orden == '--quitar':
    for n in P:
        try: os.remove(os.path.join(pags, n + '.json'))
        except FileNotFoundError: pass
    shutil.rmtree(teclas, ignore_errors=True)
    print('Las páginas de DAWning, quitadas de StreamController.'); sys.exit(0)
if not os.path.isdir(var) and not os.path.isdir(datos):
    print('No encuentro StreamController. Instálalo desde Flathub (com.core447.StreamController),'
          ' ábrelo una vez y vuelve a pasar esto.'); sys.exit(1)
os.makedirs(pags, exist_ok=True)
shutil.rmtree(teclas, ignore_errors=True)
shutil.copytree(os.path.join(aqui, 'teclas'), teclas)
for n, lista in P.items():
    keys = {}
    for t in lista:
        x, y = t['xy'].split(',')
        a = json.loads(json.dumps(t['accion']))
        s = a['settings']
        if str(s.get('selected_page', '')).startswith('@'):
            s['selected_page'] = os.path.join(pags, s['selected_page'][1:] + '.json')
        keys[x + 'x' + y] = {'states': {'0': {
            'media': {'path': os.path.join(teclas, t['png'] + '.png'), 'size': 1.0, 'valign': 0.0, 'halign': 0.0},
            'labels': {}, 'actions': [a]}}}
    json.dump({'keys': keys}, open(os.path.join(pags, n + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=4)
print('Hecho: las páginas «%s» en %s.' % ('» y «'.join(P), pags))
print('Hacen falta los plugins OS y Deck de StreamController (Store ▸ Plugins), y DAWning delante.')
print('Si StreamController estaba abierto, ciérralo y vuelve a abrirlo; luego elige la página DAWning.')
PY
