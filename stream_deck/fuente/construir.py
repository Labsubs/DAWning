# -*- coding: utf-8 -*-
"""Construye el pack de iconos y el perfil de Stream Deck de DAWning.
python3 construir.py  →  out/DAWning.streamDeckProfile, out/com.labsubs.dawning.streamDeckIconPack, out/vista.png"""
import json, os, re, shutil, subprocess, uuid, zipfile
from PIL import Image
from iconos import C, G, K, PAGINA_1, PAGINA_2, EXTRAS

D = os.path.dirname(os.path.abspath(__file__)) + '/'
OUT = D + 'out/'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)

def rgba(h, a):
    h = h.lstrip('#'); return 'rgba(%d,%d,%d,%s)' % (int(h[:2], 16), int(h[2:4], 16), int(h[4:], 16), a)

SIM = re.compile('[⌘⌥⇧←→⌫]')
def tecla_html(rot, glifo, color, pista):
    c = C[color]
    hint = '<div class="hint%s">%s</div>' % (' sym' if SIM.search(pista) else '', pista) if pista else ''
    largo = ' largo' if len(rot) > 10 else ''
    return ('<div id="k" class="k" style="--c:%s;--glow:%s;--tinte:%s"><div class="fil"></div>%s'
            '<svg class="g" viewBox="0 0 24 24">%s</svg><div class="rot%s">%s</div></div>'
            % (c, rgba(c, .5), rgba(c, .16), hint, G[glifo], largo, rot))

iconos = []
for pag in (PAGINA_1, PAGINA_2, EXTRAS):
    for (cl, rot, gl, col, *_r, pista, _n) in pag:
        iconos.append({'id': cl, 'html': tecla_html(rot, gl, col, pista)})
# la carpeta: el disco eclipsado de la barra de menús y el nombre
iconos.append({'id': 'mas-pistas-herramientas', 'html':
    '<div id="k" class="k" style="--c:#E86A33;--glow:rgba(232,106,51,.5);--tinte:rgba(232,106,51,.12)"><div class="fil"></div>'
    '<div class="disco" style="left:50px;top:22px;width:44px;height:44px"></div>'
    '<div class="marca" style="top:80px;font-size:19px">DAW<i>ning</i></div><div class="rot">MÁS ›</div></div>'})
iconos.append({'id': 'volver', 'html': tecla_html('VOLVER', 'atras', 'amber', '')})
iconos.append({'id': 'pack', 'html':
    '<div id="k" class="k pack"><div class="disco" style="left:32px;top:22px;width:80px;height:80px"></div>'
    '<div class="marca" style="top:112px;font-size:22px">DAW<i>ning</i></div></div>'})
json.dump(iconos, open(D + 'iconos.json', 'w'), ensure_ascii=False)
subprocess.run(['node', D + 'render.mjs'], check=True)
PNG = OUT + 'png/'

# ---------------- pack de iconos ----------------
PID = 'com.labsubs.dawning'
pk = OUT + PID + '.sdIconPack/'
os.makedirs(pk + 'icons')
todas = [(cl, n, 'transporte' if col in ('amber', 'red') else col) for pag in (PAGINA_1, PAGINA_2, EXTRAS) for (cl, _r, _g, col, *_x, _p, n) in pag]
todas += [('mas-pistas-herramientas', 'DAWning · más', 'dawning'), ('volver', 'Volver', 'navegacion')]
lista = []
for cl, n, tag in todas:
    shutil.copy(PNG + cl + '.png', pk + 'icons/' + cl + '.png')
    lista.append({'path': cl + '.png', 'name': n, 'tags': ['dawning', tag]})
json.dump(lista, open(pk + 'icons.json', 'w'), ensure_ascii=False, indent=2)
Image.open(PNG + 'pack.png').resize((56, 56), Image.LANCZOS).save(pk + 'icon.png')
json.dump({'Name': 'DAWning', 'Version': '1.2.0', 'Author': 'Labsubs',
           'Description': 'Teclas para los atajos de DAWning, con los colores y el disco eclipsado de la casa.',
           'URL': 'https://labsubs.com', 'Icon': 'icon.png', 'License': 'license.txt'},
          open(pk + 'manifest.json', 'w'), ensure_ascii=False, indent=2)
open(pk + 'license.txt', 'w').write('© Labsubs. Iconos de DAWning para uso propio.\n')
with zipfile.ZipFile(OUT + PID + '.streamDeckIconPack', 'w', zipfile.ZIP_DEFLATED) as z:
    for r, _d, fs in os.walk(pk):
        for f in fs:
            p = os.path.join(r, f); z.write(p, os.path.relpath(p, OUT))

# ---------------- perfil ----------------
def carpeta_id(u):
    """El nombre de carpeta de una página en los perfiles 2.0: el UUID en base 32 y una Z
    (lo mismo que hace streamdeck-profile-generator, sacado de perfiles exportados)."""
    h = u.replace('-', '') + '000'
    a = '0123456789abcdefghijklmnopqrstuv'
    def b32(n):
        s = ''
        for _ in range(4): s = a[n % 32] + s; n //= 32
        return s
    s = ''.join(b32(int(h[i:i + 5], 16)) for i in range(0, len(h), 5))
    return s[:26].upper().replace('V', 'W').replace('U', 'V') + 'Z'

MOD = {'s': ('KeyShift', 1), 'c': ('KeyCmd', 8), 'o': ('KeyOption', 4), 'k': ('KeyCtrl', 2)}
def atajo(tecla, mods):
    mac, qt, vk = K[tecla]
    h = {'KeyCmd': False, 'KeyCtrl': False, 'KeyOption': False, 'KeyShift': False, 'KeyModifiers': 0,
         'NativeCode': mac, 'QTKeyCode': qt, 'VKeyCode': vk}
    for m in mods:
        nombre, bit = MOD[m]; h[nombre] = True; h['KeyModifiers'] |= bit
    return {'Coalesce': True, 'Hotkeys': [h]}

def estado(img, titulo):
    return [{'Image': 'Images/' + img + '.png', 'Title': titulo, 'ShowTitle': False, 'FontFamily': '', 'FontSize': 9,
             'FontStyle': '', 'FontUnderline': False, 'OutlineThickness': 2, 'TitleAlignment': 'bottom', 'TitleColor': '#ffffff'}]
def accion(nombre, uuid_accion, ajustes, img, titulo):
    return {'ActionID': str(uuid.uuid4()), 'LinkedTitle': True, 'Name': nombre, 'Settings': ajustes,
            'State': 0, 'States': estado(img, titulo), 'UUID': uuid_accion}
def tecla(t):
    cl, _rot, _g, _c, k, mods, _p, n = t
    return accion('Hotkey', 'com.elgato.streamdeck.system.hotkey', atajo(k, mods), cl, n)

u_main, u_hijo = str(uuid.uuid4()), str(uuid.uuid4())
pos1 = ['%d,%d' % (c, r) for r in range(3) for c in range(5)][:14]
act1 = {p: tecla(t) for p, t in zip(pos1, PAGINA_1)}
act1['4,2'] = accion('Create Folder', 'com.elgato.streamdeck.profile.openchild', {'ProfileUUID': u_hijo}, 'mas-pistas-herramientas', 'Pistas y herramientas')
pos2 = ['%d,%d' % (c, r) for r in range(3) for c in range(5)][1:]
act2 = {p: tecla(t) for p, t in zip(pos2, PAGINA_2)}
act2['0,0'] = accion('Open Folder', 'com.elgato.streamdeck.profile.backtoparent', {}, 'volver', 'Volver')

raiz = OUT + 'perfil/' + u_main + '.sdProfile/'
for u, acts, nombre, imgs in ((u_main, act1, 'DAWning', [t[0] for t in PAGINA_1] + ['mas-pistas-herramientas']),
                              (u_hijo, act2, 'Pistas y herramientas', [t[0] for t in PAGINA_2] + ['volver'])):
    pd = raiz + 'Profiles/' + carpeta_id(u) + '/'
    os.makedirs(pd + 'Images')
    for i in imgs: shutil.copy(PNG + i + '.png', pd + 'Images/' + i + '.png')
    json.dump({'Controllers': [{'Actions': acts, 'Type': 'Keypad'}], 'Icon': '', 'Name': nombre},
              open(pd + 'manifest.json', 'w'), ensure_ascii=False, indent=1)
json.dump({'Name': 'DAWning', 'Pages': {'Current': u_main, 'Pages': [u_main]}, 'Version': '2.0'},
          open(raiz + 'manifest.json', 'w'), ensure_ascii=False, indent=1)
with zipfile.ZipFile(OUT + 'DAWning.streamDeckProfile', 'w', zipfile.ZIP_DEFLATED) as z:
    for r, _d, fs in os.walk(OUT + 'perfil/'):
        for f in fs:
            p = os.path.join(r, f); z.write(p, os.path.relpath(p, OUT + 'perfil/'))

# ---------------- vista previa: las dos páginas como un Stream Deck MK.2 ----------------
def pagina(acts, raiz_pd):
    W, T, M = 144, 22, 40
    im = Image.new('RGB', (M * 2 + 5 * W + 4 * T, M * 2 + 3 * W + 2 * T), (20, 22, 24))
    from PIL import ImageDraw
    dr = ImageDraw.Draw(im)
    for r in range(3):
        for c in range(5):
            x, y = M + c * (W + T), M + r * (W + T)
            a = acts.get('%d,%d' % (c, r))
            if a:
                k = Image.open(raiz_pd + a['States'][0]['Image']).convert('RGB')
                mask = Image.new('L', (W, W), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, W - 1, W - 1), 22, fill=255)
                im.paste(k, (x, y), mask)
            else:
                dr.rounded_rectangle((x, y, x + W - 1, y + W - 1), 22, fill=(8, 9, 10))
    return im
pds = sorted(os.listdir(raiz + 'Profiles'))
p1 = pagina(act1, raiz + 'Profiles/' + carpeta_id(u_main) + '/')
p2 = pagina(act2, raiz + 'Profiles/' + carpeta_id(u_hijo) + '/')
v = Image.new('RGB', (p1.width, p1.height * 2 + 20), (12, 14, 16)); v.paste(p1, (0, 0)); v.paste(p2, (0, p1.height + 20))
v.save(OUT + 'vista.png')
print('listo')
