# registros.py → registros.json: los parámetros de cada registro (sólo lo que cambia sobre el de partida).
import json, registros as R
def params(tir, o):
    p = {}
    d = tir.replace(' ', '')
    for i in range(9): p['u%d' % (i + 1)] = int(d[i])
    if 'lower' in o:
        d = o['lower'].replace(' ', '')
        for i in range(9): p['l%d' % (i + 1)] = int(d[i])
    if 'perc' in o:
        h, v, s = o['perc']; p.update(perc=1, ph=1 if h == '3' else 0, pd=1 if v == 'r' else 0, pv=1 if s == 's' else 0)
    if 'vib' in o: p['vib'] = ['V1', 'V2', 'V3', 'C1', 'C2', 'C3'].index(o['vib'])
    for k in ('vu', 'vl', 'les', 'tam', 'man', 'rev', 'dvi', 'dvp', 'byp', 'clk', 'clr', 'xt', 'hsl', 'dsl', 'hfa', 'dfa', 'hac', 'dac', 'mic', 'afi'):
        if k in o: p[k] = o[k]
    if 'od' in o: p.update(od=1, odi=o['od'][0], odc=o['od'][1])
    if 'ped' in o: p.update(p1=o['ped'][0], p3=o['ped'][1])
    return p
out = []
for n, tir, o in R.SBF: out.append(dict(n=n, en=n, ca=n, cat='Órganos', sbf=1, p=params(tir, o)))
for n, en, ca, cat, tir, o in R.PROPIOS: out.append(dict(n=n, en=en, ca=ca, cat=cat, p=params(tir, o)))
json.dump(out, open('registros.json', 'w'), ensure_ascii=False)
print(len(out))
