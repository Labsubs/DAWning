import json, glob, concurrent.futures as cf
from lib import *
from mpe_inst import mide, PRU, ACORDE, C
def chk(t, x):
    notas = PRU.get(x['cat'], ACORDE)
    for it in range(3):
        r0 = mide(t, x['p'], notas, {'s': 0, 'p': 0}); r1 = mide(t, x['p'], notas, {'s': 1, 'p': 1})
        if r0['pico'] > -1: x['p']['vol'] = round(x['p']['vol'] + (-1.2 - r0['pico']), 1); continue
        if r1['pico'] <= -0.5: break
        # baja la presión (o, si ya está a cero, el volumen)
        if t == 'modulor': k = 'mppa'
        else:
            dv = C[t][2] if t != 'elemental' else 19
            k = next((('m%da' % i) for i in range(1, 9) if x['p'].get('m%ds' % i) == C[t][1] and x['p'].get('m%dd' % i) == dv), None)
        if k and abs(x['p'][k]) > 0.05: x['p'][k] = round(x['p'][k] / 2, 2) if t != 'modulor' else round(x['p'][k] / 2)
        else: x['p']['vol'] = round(x['p']['vol'] - 1, 1)
    return x, '%s | %s | base %.1f/%.1f | expr %.1f/%.1f cent ×%.2f' % (t, x['n'], r0['lufs'], r0['pico'], r1['lufs'], r1['pico'], r1['centroide'] / max(1, r0['centroide']))
for f in sorted(glob.glob('mpeN_*.json')):
    t = f[5:-5]; l = json.load(open(f))
    with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(lambda x: chk(t, x), l))
    for x, m in res: print(m, flush=True)
    json.dump([x for x, m in res], open('mpeV_%s.json' % t, 'w'), ensure_ascii=False, indent=1)
