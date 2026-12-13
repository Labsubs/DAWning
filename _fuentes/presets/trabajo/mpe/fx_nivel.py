"""Junta gen/fx/*.py, mide cada preset nuevo con AYU.fx (la prueba de validar) y corrige
la salida: ±1,5 LU en las categorías de mezcla (objetivo 0), y el pico por debajo de −0,5."""
import json, sys, glob, importlib.util, concurrent.futures as cf
from lib import *
OUT = {'atuna': 'out', 'bandito': 'out', 'brigadier': 'out', 'chompwand': 'vol', 'chorus': 'out', 'cloudverb': 'out',
       'delay': 'out', 'desphas': 'out', 'dublay': 'out', 'eq4': 'out', 'eqdyn': 'out', 'eqlibrum': 'out', 'eqres': 'out',
       'filter': 'out', 'flangelico': 'out', 'fluxova': 'out', 'jupiter': 'out', 'marps': 'out', 'modalic': 'out',
       'mycrush': 'out', 'resonix': 'out', 'retramp': 'sal', 'reverb': 'out', 'ristle': 'nivel', 'sat': 'out',
       'shavr': 'out', 'strip': 'out', 'tapelab': 'outG', 'util': 'gain', 'vamp': 'out', 'ws01': 'out', 'limiter': None}
def outk(t, p):
    if t == 'comp': return {0: 'mk', 1: 'fOut', 2: 'oGan'}[int(p.get('model', 0))]
    return OUT.get(t)
LIBRES = ['Máster', 'Creativos', 'Distorsión', 'Lo-fi', 'Espacio', 'Ecos', 'Ritmo']
FUENTE = {'Voces': 'voz', 'Guitarras': 'guitarra', 'Bajos': 'bajo', 'Sintes': 'sinte', 'Baterías': 'bateria', 'Teclas': 'piano'}
def mide(t, pr):
    r = post('return await AYU.fx(%s, %s, %s, {});' % (json.dumps(t), json.dumps(pr['p']), json.dumps(FUENTE.get(pr['cat'], 'mezcla'))))
    return r
def nivela(t, pr):
    if ficha(t).get('fam') != 'fx': return pr, 'sin medida (%s)' % ficha(t).get('fam')
    f = {x['k']: x for x in ficha(t)['p']}
    for it in range(4):
        r = mide(t, pr)
        if not r or 'ERROR' in r: return pr, 'ERROR %s' % (r and r.get('ERROR'))
        dl, pk = r['difLufs'], r['salida']['pico']
        k = outk(t, pr['p'])
        corr = 0
        if pr['cat'] not in LIBRES and abs(dl) > 1.0: corr = -dl
        if pk + corr > -0.8: corr = min(corr, -0.8 - pk)
        if pr['cat'] in LIBRES and dl > 6: corr = min(corr, 6 - dl)
        if abs(corr) < 0.3 or not k: return pr, 'dl %.1f pico %.1f%s' % (dl, pk, '' if k or abs(corr) < 0.3 else ' SIN SALIDA')
        x = f[k]; v0 = pr['p'].get(k, x['d'])
        pr['p'][k] = round(max(x['min'], min(x['max'], v0 + corr)), 1)
    return pr, 'dl %.1f pico %.1f (4 vueltas)' % (dl, pk)
def carga():
    FX = {}
    for f in sorted(glob.glob(os.path.join(os.path.dirname(__file__), 'fx', '*.py'))):
        s = importlib.util.spec_from_file_location('m', f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
        for t, l in m.FX.items(): FX.setdefault(t, []).extend(l)
    return FX
if __name__ == '__main__':
    FX = carga(); solo = sys.argv[1:]
    os.makedirs('fx_out', exist_ok=True)
    for t, l in FX.items():
        if solo and t not in solo: continue
        prs = [{'n': a[0], 'en': a[1], 'cat': a[2], 'p': dict(a[3]), 'd': a[4], 'den': a[5], '_ca': [a[6], a[7]]} for a in l]
        with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(lambda pr: nivela(t, pr), prs))
        for pr, m in res: print(t, '|', pr['n'], '|', pr['cat'], '|', m, flush=True)
        json.dump([pr for pr, m in res], open('fx_out/%s.json' % t, 'w'), ensure_ascii=False, indent=1)
