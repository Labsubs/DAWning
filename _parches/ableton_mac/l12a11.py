#!/usr/bin/env python3
"""l12a11.py SET.als SALIDA.als ["ruta=ruta" …] — un set de Live 12 a la forma
de Live 11, que es la que lee DawVert, con las rutas de las muestras resueltas.

  · Live 12 cambió dos nombres (MainTrack, IsSongTempoLeader) y la versión.
  · Una muestra cuya ruta absoluta ya no existe se busca por su ruta relativa
    desde cada carpeta por encima del set: un proyecto movido de sitio o de
    disco sigue encontrando su audio.
  · (1.10) Una muestra de un pack de Live (un Drum Rack o un Simpler de la
    librería) se busca dentro del pack, en la librería de este ordenador.
  · Un set de Live 9 o 10 DawVert no lo lee: sale con el código 3 y
    «VERSION 9», para que el programa lo diga claro.
Los pares «ruta=ruta» cambian un principio de ruta por otro (pruebas).
Escribe «audio encontrado N sin encontrar M», en archivos, y «pistas P xml B»."""
import gzip, html, os, re, sys

src, dst = sys.argv[1], sys.argv[2]
MAPA = [a.split('=', 1) for a in sys.argv[3:] if '=' in a]
crudo = open(src, 'rb').read()
try:
    x = (gzip.decompress(crudo) if crudo[:2] == b'\x1f\x8b' else crudo).decode('utf-8')
except Exception:
    print('No es un set de Live')
    sys.exit(2)
cab = re.search(r'<Ableton\b[^>]*>', x[:2000])
if not cab:
    print('No es un set de Live')
    sys.exit(2)
v = re.search(r'MinorVersion="(\d+)\.', cab.group(0))
if v and int(v.group(1)) < 11:
    print('VERSION', v.group(1))
    sys.exit(3)
x = re.sub(r'MinorVersion="12\.[^"]*"', 'MinorVersion="11.0_433"', x, count=1)
for a, b in [('MainTrack', 'MasterTrack'), ('IsSongTempoLeader', 'IsSongTempoMaster')]:
    x = re.sub(r'(</?)%s\b' % a, r'\g<1>%s' % b, x)
if '<SongMasterValues' not in x:
    x = x.replace('</LiveSet>', '<SongMasterValues><SessionScrollerPos X="0" Y="0" /></SongMasterValues></LiveSet>', 1)

padres = []
d = os.path.dirname(os.path.abspath(src))
while True:
    padres.append(d)
    n = os.path.dirname(d)
    if n == d:
        break
    d = n
hallados, faltan = set(), set()   # por archivo: un set nombra varias veces la misma muestra
# (1.10) Las muestras de los packs de Live —las de un Drum Rack o un Simpler de
# la librería— se guardan con la ruta de la máquina donde se hizo el pack: se
# buscan por su ruta dentro del pack, en la librería de Live de este ordenador.
CASA = os.path.expanduser('~')


RAICES = {}


def raices_pack(pack):
    if pack in RAICES:
        return RAICES[pack]
    import glob
    # ABLETON_PACKS: más carpetas donde buscar (las pruebas)
    r = [x for x in os.environ.get('ABLETON_PACKS', '').split(os.pathsep) if x]
    if pack == 'Core Library':
        r += glob.glob('/Applications/Ableton Live*.app/Contents/App-Resources/Core Library')
        r += glob.glob(os.path.join(os.environ.get('PROGRAMDATA', 'C:\\ProgramData'), 'Ableton', 'Live*', 'Resources', 'Core Library'))
    for base in (os.path.join(CASA, 'Music', 'Ableton'), os.path.join(CASA, 'Documents', 'Ableton')):
        r.append(os.path.join(base, 'Factory Packs', pack))
        r.append(os.path.join(base, 'User Library'))
    RAICES[pack] = [x for x in r if os.path.isdir(x)]
    return RAICES[pack]
AUDIO = ('.wav', '.aif', '.aiff', '.flac', '.mp3', '.ogg')


def fileref(m):
    blk = m.group(0)
    rp = re.search(r'<RelativePath Value="([^"]*)"', blk)
    ap = re.search(r'<Path Value="([^"]*)"', blk)
    if not ap:
        return blk
    p = html.unescape(ap.group(1))
    if not p.lower().endswith(AUDIO):
        return blk
    for mac, vm in MAPA:
        if p.startswith(mac) and os.path.exists(vm + p[len(mac):]):
            hallados.add(p)
            return blk.replace(ap.group(0), '<Path Value="%s"' % html.escape(vm + p[len(mac):], quote=True))
    if os.path.exists(p):
        hallados.add(p)
        return blk
    if rp and rp.group(1):
        r = html.unescape(rp.group(1))
        for d in padres:
            c = os.path.normpath(os.path.join(d, r))
            if os.path.exists(c):
                hallados.add(p)
                return blk.replace(ap.group(0), '<Path Value="%s"' % html.escape(c, quote=True))
        pk = re.search(r'<LivePackName Value="([^"]*)"', blk)
        if pk and pk.group(1):
            for d in raices_pack(html.unescape(pk.group(1))):
                c = os.path.normpath(os.path.join(d, r))
                if os.path.exists(c):
                    hallados.add(p)
                    return blk.replace(ap.group(0), '<Path Value="%s"' % html.escape(c, quote=True))
    faltan.add(p)
    return blk


x = re.sub(r'<FileRef>.*?</FileRef>', fileref, x, flags=re.S)
with gzip.open(dst, 'wb') as f:
    f.write(x.encode('utf-8'))
# (20-dic-2026) cuántas pistas y cuánto XML: con eso el programa estima por dónde va DawVert
pistas = len(re.findall(r'<(?:AudioTrack|MidiTrack|GroupTrack|ReturnTrack)\b', x))
print('ok', dst, 'audio encontrado', len(hallados), 'sin encontrar', len(faltan - hallados), 'pistas', pistas, 'xml', len(x))
