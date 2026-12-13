import json, base64, sys, itertools, numpy as np
sys.path.insert(0, '.')
from lib import post
exec(open('../solid/probar.py').read().split('V = {')[0].split('BASE = ')[0])
BASE = {"algo": 1, "ratFijo": 1, "ratC": 1, "ratA": 1, "ratB1": 2, "ratB2": 1, "dtun": 0.04, "fdbk": 0.6, "harm": 0,
        "aAtk": 0.001, "aDec": 0.45, "aEnd": 0.3, "aLev": 0.4, "bAtk": 0.001, "bDec": 0.15, "bEnd": 0.05, "bLev": 0.4,
        "ampA": 0.001, "ampD": 1.5, "ampS": 0.4, "ampR": 0.1, "vol": -12}
def armonicos(p, nota=36, vel=110):
    js = 'const r = await AYU.inst("surgeon", %s, { notas: [[%d,0,2,%d]], cola: 0.5, wav: true }); return r;' % (json.dumps(p), nota, vel)
    r = post(js); w = r['wav']
    x = np.frombuffer(base64.b64decode(w['b64']), dtype=np.int16).reshape(-1, w['ch']).mean(1) / 32768; sr = w['sr']
    f0 = 440 * 2 ** ((nota - 69) / 12); res = []
    for t in (0.005, 0.1, 0.5):
        seg = x[int(t * sr): int(t * sr) + int(0.06 * sr)]
        X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 16)); f = np.fft.rfftfreq(1 << 16, 1 / sr)
        a = np.array([X[np.argmin(abs(f - k * f0))] for k in range(1, 13)])
        res.append(np.round(20 * np.log10(a / a.max() + 1e-9), 1))
    return res
if __name__ == '__main__':
    for nom, d in [('A', {}), ('B1=1', {'ratB1': 1}), ('fdbk.3', {'fdbk': 0.3}), ('aLev.25', {'aLev': 0.25}), ('aLev.25 bLev.25', {'aLev': 0.25, 'bLev': 0.25}), ('A0.5', {'ratA': 0.5}), ('C0.5A0.5', {'ratC': 0.5, 'ratA': 0.5})]:
        r = armonicos(dict(BASE, **d))
        print(nom); [print('   ', list(x)) for x in r]
