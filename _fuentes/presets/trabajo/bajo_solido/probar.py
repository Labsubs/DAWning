import json, base64, struct, sys
sys.path.insert(0, '.')
from lib import post
BASE = {"algo": 1, "ratFijo": 1, "ratC": 1, "ratA": 1, "ratB1": 2, "ratB2": 1, "dtun": 0.04, "fdbk": 0.6, "harm": 0,
        "aAtk": 0.001, "aDec": 0.45, "aEnd": 0.3, "aLev": 0.4, "bAtk": 0.001, "bDec": 0.15, "bEnd": 0.05, "bLev": 0.4,
        "ampA": 0.001, "ampD": 1.5, "ampS": 0.4, "ampR": 0.1,
        "m1s": 4, "m1d": 7, "m1a": 0.3, "m2s": 4, "m2d": 9, "m2a": 0.15, "vol": -12}
V = {
 'A': {},
 'B': {"ratB1": 1, "fdbk": 0.75, "aLev": 0.35, "bLev": 0.3, "harm": 0.15},
 'C': {"aLev": 0.5, "aDec": 0.3, "aEnd": 0.2, "bLev": 0.5, "bDec": 0.08, "fdbk": 0.5},
 'viejo': None,
}
VIEJO = {"algo": 1, "ratB2": 1, "dtun": 0.08, "fdbk": 0.35, "aAtk": 0.001, "aDec": 0.25, "aEnd": 0.35, "aLev": 0.3, "bAtk": 0.001, "bDec": 0.08, "bEnd": 0.2, "bLev": 0.3, "ampA": 0.001, "ampD": 1.2, "ampS": 0.55, "ampR": 0.06, "m1s": 4, "m1d": 9, "m1a": 0.12, "vol": -10.3}
# una línea de bajo a 110 BPM en semicorcheas (pulsos de negra), con velocidades
LINEA = [[36,0,0.4,110],[36,0.5,0.25,80],[48,0.75,0.2,95],[36,1,0.4,110],[39,1.5,0.4,90],[41,2,0.9,115],[43,3,0.25,85],[46,3.25,0.25,95],[48,3.5,0.45,110],
         [36,4,0.4,110],[36,4.5,0.25,80],[48,4.75,0.2,95],[36,5,0.4,110],[39,5.5,0.4,90],[34,6,1.5,120]]
def render(p, nombre):
    js = '''const r = await AYU.inst("surgeon", %s, { notas: %s, cola: 1.5, wav: true }); return r;''' % (json.dumps(p), json.dumps(LINEA))
    r = post(js)
    w = r.pop('wav'); pcm = base64.b64decode(w['b64'])
    h = b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, w['ch'], w['sr'], w['sr'] * w['ch'] * 2, w['ch'] * 2, 16) + b'data' + struct.pack('<I', len(pcm))
    open('../solid/%s.wav' % nombre, 'wb').write(h + pcm)
    return r
for k, d in V.items():
    p = VIEJO if d is None else dict(BASE, **d)
    r = render(p, k)
    print(k, {x: r.get(x) for x in ('lufs', 'pico', 'centroide')}, flush=True)
