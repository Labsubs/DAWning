"""Junta los presets nuevos con los de siempre (desde gen/presets_orig) y saca el catalán."""
import json, glob, os, re
G = os.path.dirname(os.path.abspath(__file__)); PRE = os.path.join(G, '..', '_fuentes', 'presets')
html = open(os.path.join(G, 'dawning_orig.html'), encoding='utf-8').read()
CAN = {}
for m in re.finditer(r'^(?:const PRESETS_CA_N = |Object\.assign\(PRESETS_CA_N, )(\{.*?\})\)?;$', html, re.M): CAN.update(json.loads(m.group(1)))
nuevos = {}
for f in glob.glob(os.path.join(G, 'mpeV_*.json')): nuevos.setdefault(os.path.basename(f)[5:-5], []).extend(json.load(open(f)))
for f in glob.glob(os.path.join(G, 'fx_out', '*.json')): nuevos.setdefault(os.path.basename(f)[:-5], []).extend(json.load(open(f)))
CA_N, CA_D, tot, falta = {}, {}, 0, []
for t, l in sorted(nuevos.items()):
    base = json.load(open(os.path.join(G, 'presets_orig', t + '.json'))) if os.path.exists(os.path.join(G, 'presets_orig', t + '.json')) else []
    ya = {x['n'] for x in base}
    out = []
    for x in l:
        assert x['n'] not in ya, (t, x['n'])
        ca = x.pop('_ca')
        if isinstance(ca, dict):   # MPE
            cn = ca['n'] or (CAN.get(ca['base']) and CAN[ca['base']] + ' MPE')
            if not cn: falta.append(ca['base']); cn = ca['base'] + ' MPE'
            cd = ca['d']
        else: cn, cd = ca
        if x['n'] not in CAN: CA_N[x['n']] = cn
        CA_D[x['d']] = cd
        out.append({k: x[k] for k in ('n', 'en', 'cat', 'p', 'd', 'den')})
    json.dump(base + out, open(os.path.join(PRE, t + '.json'), 'w'), ensure_ascii=False, indent=1)
    tot += len(out); print(t, len(base), '+', len(out))
json.dump({'CA_N': CA_N, 'CA_D': CA_D}, open(os.path.join(G, 'out', 'ca_presets.json'), 'w'), ensure_ascii=False, indent=1)
print('nuevos', tot, '· sin catalán de la base:', falta)
