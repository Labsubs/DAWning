# -*- coding: utf-8 -*-
"""Las teclas de DAWning para un Stream Deck en Linux, con StreamController
(18-dic-2026, port a Linux). El programa de Elgato no existe para Linux;
StreamController (libre, GPL-3.0, en Flathub: com.core447.StreamController)
maneja los mismos aparatos. Mismas teclas y dibujos que el perfil del Mac
(iconos.py), con los atajos de un PC: ⌘ → Ctrl, ⌥ → Alt, ⇧ → Mayús.

python3 streamcontroller.py  →  ../StreamController/: las teclas en PNG,
instalar.sh (escribe las dos páginas, «DAWning» y «DAWning · más», en las de
StreamController) y LEEME.md.

Las páginas usan dos plugins de StreamController: OS (EasyHotkey: el atajo en
texto, «ctrl+shift+z») y Deck (ChangePage y GoToPreviousPage, para la tecla
MÁS y la de VOLVER). ChangePage pide la ruta entera de la otra página: por eso
las páginas las escribe instalar.sh en el ordenador de cada uno, y no van
hechas."""
import json, os, re, shutil, stat, subprocess
from iconos import C, G, PAGINA_1, PAGINA_2

D = os.path.dirname(os.path.abspath(__file__)) + '/'
SAL = os.path.normpath(D + '../StreamController') + '/'
PNG = SAL + 'teclas/'

def rgba(h, a):
    h = h.lstrip('#'); return 'rgba(%d,%d,%d,%s)' % (int(h[:2], 16), int(h[2:4], 16), int(h[4:], 16), a)

# La pista del atajo, como la escribe DAWning fuera del Mac (teclas-fuera-del-mac.js),
# en mayúsculas como las del Mac: ⌥L → ALT+L, ⇧⌘Z → CTRL+MAYÚS+Z.
PC = {'⌘': 'CTRL', '⌥': 'ALT', '⇧': 'MAYÚS'}
def pista_pc(p):
    mods = [c for c in '⌘⌥⇧' if c in p]
    resto = ''.join(c for c in p if c not in '⌘⌥⇧')
    return '+'.join([PC[m] for m in mods] + ([resto] if resto else []))

SIM = re.compile('[←→⌫]')
def tecla_html(rot, glifo, color, pista):
    c = C[color]
    hint = '<div class="hint%s">%s</div>' % (' sym' if SIM.search(pista) else '', pista) if pista else ''
    largo = ' largo' if len(rot) > 10 else ''
    return ('<div id="k" class="k" style="--c:%s;--glow:%s;--tinte:%s"><div class="fil"></div>%s'
            '<svg class="g" viewBox="0 0 24 24">%s</svg><div class="rot%s">%s</div></div>'
            % (c, rgba(c, .5), rgba(c, .16), hint, G[glifo], largo, rot))

# El atajo para EasyHotkey (OSPlugin): teclas en minúscula, unidas con +.
MOD = {'c': 'ctrl', 'o': 'alt', 's': 'shift', 'k': 'ctrl'}
TECLA = {'Space': 'space', 'Home': 'home', 'Left': 'left', 'Right': 'right', 'Tab': 'tab', 'Backspace': 'backspace'}
def atajo(tecla, mods):
    orden = [m for m in 'cos' if m in mods]          # Ctrl, Alt, Mayús: el orden de un PC
    return '+'.join([MOD[m] for m in orden] + [TECLA.get(tecla, tecla.lower())])

def main():
    shutil.rmtree(SAL, ignore_errors=True); os.makedirs(PNG)
    iconos, teclas = [], {}
    for pag, nombre in ((PAGINA_1, 'DAWning'), (PAGINA_2, 'DAWning · más')):
        for (cl, rot, gl, col, k, mods, pista, n) in pag:
            iconos.append({'id': cl, 'html': tecla_html(rot, gl, col, pista_pc(pista))})
    iconos.append({'id': 'mas-pistas-herramientas', 'html':
        '<div id="k" class="k" style="--c:#E86A33;--glow:rgba(232,106,51,.5);--tinte:rgba(232,106,51,.12)"><div class="fil"></div>'
        '<div class="disco" style="left:50px;top:22px;width:44px;height:44px"></div>'
        '<div class="marca" style="top:80px;font-size:19px">DAW<i>ning</i></div><div class="rot">MÁS ›</div></div>'})
    iconos.append({'id': 'volver', 'html': tecla_html('VOLVER', 'atras', 'amber', '')})
    j = SAL + '.iconos.json'
    json.dump(iconos, open(j, 'w'), ensure_ascii=False)
    subprocess.run(['node', D + 'render.mjs'], check=True, env=dict(os.environ, SD_JSON=j, SD_PNG=PNG))
    os.remove(j)

    # Las páginas: 15 teclas (un Stream Deck MK.2 o el de 15), como el perfil del Mac.
    pos = ['%d,%d' % (c, r) for r in range(3) for c in range(5)]
    paginas = {'DAWning': [], 'DAWning · más': []}
    for p, t in zip(pos[:14], PAGINA_1):
        paginas['DAWning'].append((p, t[0], t[7], {'id': 'com_core447_OSPlugin::EasyHotkey', 'settings': {'hotkey': atajo(t[4], t[5]), 'delay': 0.02}}))
    paginas['DAWning'].append(('4,2', 'mas-pistas-herramientas', 'Pistas y herramientas',
                               {'id': 'com_core447_DeckPlugin::ChangePage', 'settings': {'selected_page': '@DAWning · más', 'return_timeout': 0}}))
    paginas['DAWning · más'].append(('0,0', 'volver', 'Volver', {'id': 'com_core447_DeckPlugin::GoToPreviousPage', 'settings': {}}))
    for p, t in zip(pos[1:], PAGINA_2):
        paginas['DAWning · más'].append((p, t[0], t[7], {'id': 'com_core447_OSPlugin::EasyHotkey', 'settings': {'hotkey': atajo(t[4], t[5]), 'delay': 0.02}}))
    json.dump({n: [{'xy': p, 'png': png, 'nombre': nom, 'accion': a} for p, png, nom, a in l] for n, l in paginas.items()},
              open(SAL + 'paginas.json', 'w'), ensure_ascii=False, indent=1)

    sh = SAL + 'instalar.sh'
    open(sh, 'w').write(INSTALAR)
    os.chmod(sh, os.stat(sh).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    open(SAL + 'LEEME.md', 'w').write(LEEME)
    print('%d teclas, 2 páginas en %s' % (len(iconos), SAL))

INSTALAR = r'''#!/bin/bash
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
'''

LEEME = '''# DAWning en un Stream Deck con Linux

El programa de Elgato no existe para Linux. Estas son las mismas teclas de
DAWning que el perfil del Mac (con los atajos de un PC: Ctrl, Alt, Mayús),
para **StreamController**, que es libre y maneja los mismos aparatos.

1. Instala StreamController desde Flathub (`flatpak install flathub
   com.core447.StreamController`) y ábrelo una vez con el Stream Deck enchufado.
2. En su tienda (Store ▸ Plugins), instala los plugins **OS** y **Deck**.
3. Cierra StreamController y pasa `bash instalar.sh` desde esta carpeta.
4. Ábrelo y elige la página **DAWning** para tu Stream Deck.

Son dos páginas de 15 teclas: la tecla MÁS (abajo a la derecha) lleva a la de
pistas y herramientas, y VOLVER trae de vuelta. Las teclas mandan el atajo a
la ventana que tenga delante, así que DAWning tiene que estar delante. En
Wayland, StreamController pide permiso para escribir teclas la primera vez.

Para quitarlas: `bash instalar.sh --quitar`.
'''

if __name__ == '__main__':
    main()
