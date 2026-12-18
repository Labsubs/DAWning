#!/usr/bin/env python3
"""als_muestras.py SET.als RAIZ_MAC RAIZ_AQUI — después de DawVert: copia las
muestras a «‹proyecto›/Samples/Imported» y apunta el set ahí, con la ruta
absoluta y la relativa al proyecto, como lo deja Live; lo comprime como Live.

  · DawVert deja `Type` a 1 y Live da la muestra por desconectada: va 2.
  · Live exige `NextPointeeId` mayor que el Id más alto (DawVert lo deja a 0).
  · Sin «Ableton Project Info» Live no ve un proyecto ni resuelve las rutas
    relativas.
  · Dos muestras distintas con el mismo nombre no se pisan: «nombre 2.wav».
RAIZ_MAC y RAIZ_AQUI son la misma carpeta en el Mac; distintas, cuando el
script corre en otra máquina que ve el proyecto por otra ruta (pruebas).
Escribe «referencias N muestras M»."""
import gzip, html, os, re, shutil, sys

als, mac_raiz, vm_raiz = sys.argv[1], sys.argv[2], sys.argv[3]
proj = os.path.dirname(als)
os.makedirs(os.path.join(proj, 'Ableton Project Info'), exist_ok=True)
dest = os.path.join(proj, 'Samples', 'Imported')
os.makedirs(dest, exist_ok=True)
raw = open(als, 'rb').read()
x = (gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw).decode('utf-8')
n = 0
copias = {}           # ruta de origen → nombre en Samples/Imported
usados = set()
AUDIO = r'\.(wav|aif|aiff|flac|mp3|ogg)$'


def destino_de(local):
    if local in copias:
        return copias[local]
    base = os.path.basename(local)
    raiz, ext = os.path.splitext(base)
    k = 2
    while base in usados:
        base = '%s %d%s' % (raiz, k, ext)
        k += 1
    usados.add(base)
    shutil.copyfile(local, os.path.join(dest, base))
    copias[local] = base
    return base


def fr(m):
    global n
    blk = m.group(0)
    ap = re.search(r'<Path Value="([^"]*)"', blk)
    if not ap:
        return blk
    p = html.unescape(ap.group(1))
    if not re.search(AUDIO, p, re.I):
        return blk
    local = re.sub(r'^[A-Za-z]:', '', p).replace('\\', '/')
    if not os.path.exists(local):
        return blk
    base = destino_de(local)
    n += 1
    mac = os.path.join(dest, base).replace(vm_raiz, mac_raiz, 1)
    blk = blk.replace(ap.group(0), '<Path Value="%s"' % html.escape(mac, quote=True))
    blk = re.sub(r'<RelativePathType Value="\d+"', '<RelativePathType Value="3"', blk)
    blk = re.sub(r'<Type Value="\d+"', '<Type Value="2"', blk)
    blk = re.sub(r'<OriginalFileSize Value="\d+"', '<OriginalFileSize Value="%d"' % os.path.getsize(local), blk)
    blk = re.sub(r'<RelativePath Value="[^"]*"', '<RelativePath Value="%s"' % html.escape('Samples/Imported/' + base, quote=True), blk)
    return blk


x = re.sub(r'<FileRef>.*?</FileRef>', fr, x, flags=re.S)


def fija(m):
    blk = m.group(0)
    ap = re.search(r'<Path Value="([^"]*)"', blk)
    if not ap:
        return blk
    p = html.unescape(ap.group(1))
    if not p.startswith(mac_raiz):
        return blk
    local = p.replace(mac_raiz, vm_raiz, 1)
    if not os.path.exists(local):
        return blk
    blk = re.sub(r'<Type Value="\d+"', '<Type Value="2"', blk)
    return re.sub(r'<OriginalFileSize Value="\d+"', '<OriginalFileSize Value="%d"' % os.path.getsize(local), blk)


x = re.sub(r'<FileRef>.*?</FileRef>', fija, x, flags=re.S)
x = re.sub(r'(</FileRef>\s*<LastModDate Value=")0(")', lambda m: m.group(1) + '1791720000' + m.group(2), x)
ids = [int(v) for v in re.findall(r'\bId="(\d+)"', x)] + [int(v) for v in re.findall(r'<(?:PointeeId|Pointee Id|AutomationTarget Id)[^>]*?"(\d+)"', x)]
if ids:
    x = re.sub(r'<NextPointeeId Value="\d+"', '<NextPointeeId Value="%d"' % (max(ids) + 1), x, count=1)
with gzip.open(als, 'wb') as f:
    f.write(x.encode('utf-8'))
print('referencias', n, 'muestras', len(copias))
