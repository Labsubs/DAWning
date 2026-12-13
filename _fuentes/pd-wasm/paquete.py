#!/usr/bin/env python3
"""DAWning · PdFX: el paquete que va dentro de dawning.html.
gzip( u32 tamaño del wasm | dwpd.wasm | JSON {ruta: texto} de las abstracciones )
en base64. Las abstracciones: ELSE (Audio, Control, Extra), cyclone y las de
Pd vanilla (extra/), bajo /lib/else, /lib/cyclone y /lib/extra."""
import os, json, gzip, struct, base64, glob
P = os.path.dirname(os.path.abspath(__file__)); os.chdir(P)
lib = {}
for d in ('Audio', 'Control', 'Extra'):
    for f in sorted(glob.glob(f'pd-else/Abstractions/{d}/*.pd')): lib['/lib/else/' + os.path.basename(f)] = open(f, encoding='utf-8', errors='replace').read()
for f in sorted(glob.glob('pd-cyclone/cyclone_objects/abstractions/*.pd')): lib['/lib/cyclone/' + os.path.basename(f)] = open(f, encoding='utf-8', errors='replace').read()
for f in sorted(glob.glob('libpd/pure-data/extra/*.pd')):
    if '-help' not in f: lib['/lib/extra/' + os.path.basename(f)] = open(f, encoding='utf-8', errors='replace').read()
w = open('dwpd.wasm', 'rb').read()
crudo = struct.pack('<I', len(w)) + w + json.dumps(lib, ensure_ascii=False, separators=(',', ':')).encode()
gz = gzip.compress(crudo, 9, mtime=0)
b = base64.b64encode(gz).decode()
open('paquete.b64', 'w').write(b)
print(len(lib), 'abstracciones ·', len(w), 'B wasm ·', len(crudo), 'B crudo ·', len(gz), 'B gzip ·', len(b), 'B base64')
