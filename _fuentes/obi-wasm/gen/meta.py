# Lee ParameterList.h de OB-Xf y saca, en el orden de gen/orden.txt: rango natural, valor por defecto normalizado, tipo y opciones.
import re, json, sys
src = open(sys.argv[1]).read()
sp = open(sys.argv[2]).read()
ids = {m.group(1): m.group(2) for m in re.finditer(r'std::string (\w+)\{"([^"]*)"\}', sp[sp.find('namespace ID'):sp.find('namespace Name')])}
names = {m.group(1): m.group(2) for m in re.finditer(r'std::string (\w+)\{"([^"]*)"\}', sp[sp.find('namespace Name'):])}
orden = open('gen/orden.txt').read().split()
meta = {}
body = src[src.find('ParameterList{'):]
ents = re.split(r'\n(?=\s*\{ID::)', body)
for line in ents:
    line = ' '.join(line.split())
    m = re.match(r'\s*\{ID::(\w+),\s*(.*)', line)
    if not m: continue
    cid, rest = m.groups()
    key = ids[cid]
    lo, hi, tipo = 0.0, 1.0, 'f'
    r = re.search(r'withRange\(([-\d.f]+),\s*([-\w.f]+)\)', rest) or re.search(r'asSemitoneRange\(([-\d.f]+),\s*([-\d.f]+)\)', rest)
    if r:
        f = lambda x: float(x.rstrip('f')) if x not in ('MAX_VOICES', 'MAX_BEND_RANGE', 'NUM_XPANDER_MODES - 1') else {'MAX_VOICES': 32, 'MAX_BEND_RANGE': 48}[x]
        lo = f(r.group(1)); hi = 14.0 if 'NUM_XPANDER' in r.group(2) or 'NUM_XPANDER' in rest and r.group(2).startswith('NUM') else f(r.group(2))
    if 'customPan' in rest or 'customLFOWave' in rest: lo, hi = -1.0, 1.0
    if 'tristateLFOTo' in rest: lo, hi, tipo = 0.0, 2.0, 'i'
    if 'asOnOffBool' in rest or 'asBool' in rest: tipo = 'b'
    if 'asInt' in rest: tipo = 'i'
    d = re.search(r'withDefault\(([-\d.f]+)\)', rest)
    dv = float(d.group(1).rstrip('f')) if d else 0.0
    if not d and key == 'FilterCutoff': dv = 75
    ops = re.findall(r'\{\s*(\d+),\s*"([^"]*)"\s*\}', rest)
    if key == 'FilterXpanderMode': lo, hi = 0.0, 14.0
    meta[key] = dict(lo=lo, hi=hi, t=tipo, d=round((dv - lo) / (hi - lo), 6), ops=[o[1] for o in ops] or None)
falta = [k for k in orden if k not in meta]
print('falta', falta, file=sys.stderr)
json.dump([dict(k=k, **meta[k]) for k in orden], open('gen/meta.json', 'w'), indent=0)
