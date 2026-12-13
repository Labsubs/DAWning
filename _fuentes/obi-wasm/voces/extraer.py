# Lee los .fxp de fábrica de OB-Xf (CcnK/FPCh con un XML dentro) y escribe patches.json:
# nombre, carpeta, autor y los 104 valores normalizados en el orden de obi-wasm/gen/orden.txt.
import sys, glob, json, re, os
raiz, orden_txt, meta_json, salida = sys.argv[1:5]
orden = open(orden_txt).read().split()
meta = {m['k']: m for m in json.load(open(meta_json))}
res = []
for f in sorted(glob.glob(os.path.join(raiz, '*', '*.fxp'))):
    b = open(f, 'rb').read()
    i = b.find(b'<OB-Xf')
    s = b[i:].decode('utf-8', 'replace')
    at = dict(re.findall(r' ([A-Za-z0-9_\-]+)="([^"]*)"', s[:s.find('>')]))
    ver = at.get('ob-xf_version', '')
    v = []
    for k in orden:
        x = float(at[k]) if k in at else meta[k]['d']
        if k == 'UnisonVoices' and ver < '2025-12-13':   # la migración de StateManager.cpp
            x = min(7, max(0, round(x * 7))) / 31
        v.append(x)
    nom = at.get('programName') or os.path.basename(f)[:-4]
    nom = nom.replace('&#176;', '°').replace('&amp;', '&').replace('&apos;', "'").replace('&quot;', '"')
    autor = (at.get('author') or '').replace('&#176;', '°').replace('&amp;', '&')
    res.append(dict(n=nom, dir=os.path.basename(os.path.dirname(f)), archivo=os.path.basename(f), autor=autor, lic=at.get('license', ''), ver=ver, v=v))
json.dump(res, open(salida, 'w'))
print(len(res), 'patches')
