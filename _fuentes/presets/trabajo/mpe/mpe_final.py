import json, glob, sys
from cortos import CORTOS
from mpe_inst import EN, CA
PRES = {'vol': ('la presión sube el volumen', 'pressure raises the volume', 'la pressió puja el volum'),
        'fuerza': ('la presión da más fuerza', 'pressure adds force', 'la pressió dona més força')}
tot = 0
for f in sorted(glob.glob('mpe_*.json')):
    t = f[4:-5]; l = json.load(open(f)); out = []
    for x in l:
        base = x['_ca']['base']; dest = None
        for k, v in CA.items():
            if v == x['_ca']['dest']: dest = k
        pk = 'fuerza' if 'força' in x['_ca']['pres'] else 'vol'
        es, en, ca = PRES[pk]
        if base in CORTOS:
            c = CORTOS[base]; x['n'] = c[0] + ' MPE'; x['en'] = c[1] + ' MPE'; can = c[2] + ' MPE'
        else: can = None
        d = f'MPE: deslizar el dedo abre {dest}, {es} y la inflexión dobla la nota'
        den = f'MPE: sliding opens {EN[dest]}, {en} and pitch bend bends the note'
        cad = f'MPE: lliscar el dit obre {CA[dest]}, {ca} i la inflexió doblega la nota'
        if len(d) > 100: d = f'MPE: deslizar abre {dest} y {es}'; den = f'MPE: sliding opens {EN[dest]} and {en}'; cad = f'MPE: lliscar obre {CA[dest]} i {ca}'
        assert len(d) <= 100 and len(den) <= 100 and len(x['n']) <= 22, (x['n'], d)
        out.append({'n': x['n'], 'en': x['en'], 'cat': x['cat'], 'p': x['p'], 'd': d, 'den': den, '_ca': {'base': base, 'n': can, 'd': cad}})
    json.dump(out, open('mpeF_%s.json' % t, 'w'), ensure_ascii=False, indent=1); tot += len(out)
print(tot)
