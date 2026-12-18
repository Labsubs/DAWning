#!/usr/bin/env python3
"""l12a11.py SET.als SALIDA.als ["ruta=ruta" …] — un set de Live 12 a la forma
de Live 11, que es la que lee DawVert, con las rutas de las muestras resueltas.

  · Live 12 cambió dos nombres (MainTrack, IsSongTempoLeader) y la versión.
  · Una muestra cuya ruta absoluta ya no existe se busca por su ruta relativa
    desde cada carpeta por encima del set: un proyecto movido de sitio o de
    disco sigue encontrando su audio.
  · Un set de Live 9 o 10 DawVert no lo lee: sale con el código 3 y
    «VERSION 9», para que el programa lo diga claro.
Los pares «ruta=ruta» cambian un principio de ruta por otro (pruebas).
Escribe «audio encontrado N sin encontrar M», en archivos."""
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
    faltan.add(p)
    return blk


x = re.sub(r'<FileRef>.*?</FileRef>', fileref, x, flags=re.S)
with gzip.open(dst, 'wb') as f:
    f.write(x.encode('utf-8'))
print('ok', dst, 'audio encontrado', len(hallados), 'sin encontrar', len(faltan - hallados))
