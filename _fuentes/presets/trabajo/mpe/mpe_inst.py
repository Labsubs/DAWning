"""Versiones MPE de los presets de cada instrumento con matriz.
Para cada base: el deslizamiento a un destino de timbre (el primero de la lista que
abra el sonido ×1,3 o más sin mover el nivel más de 3 dB), la presión al volumen
(crecer apretando; sin presión, como la base), y el nivel a −20 LUFS sin expresión."""
import json, sys, math, concurrent.futures as cf
from lib import *
# (slide, presión, destino Volumen, candidatos de timbre [(nombre, índice)])
C = {
 'raids':   (8, 9, 12, [('el corte', 10), ('el timbre', 4), ('el color', 5), ('el timbre de B', 6), ('el color de B', 7), ('el WFX', 14)]),
 'surgeon': (8, 9, 23, [('el índice FM', 9), ('el índice de B', 10), ('el corte', 11), ('la realimentación', 7), ('la mezcla X/Y', 8)]),
 'harmosc': (8, 9, 17, [('el brillo', 13), ('el foco', 3), ('el barrido', 2), ('el morph', 21), ('pares e impares', 4)]),
 'texcel':  (7, 8, 10, [('el barrido', 3), ('los pares', 4), ('los impares', 5), ('el estiramiento', 2)]),
 'fourms':  (8, 9, 11, [('el warp', 7), ('la modulación cruzada', 8), ('la dispersión', 3), ('el twist', 6), ('el corte', 9)]),
 'elemental': (7, 8, None, [('el timbre del arco', 4), ('el soplo', 5), ('el brillo', 12), ('el contorno', 2), ('la geometría', 11)]),
 'ans58':   (8, 9, 7, [('el brillo', 4), ('la velocidad de lectura', 2)]),
}
EN = {'el corte': 'the cutoff', 'el timbre': 'the timbre', 'el color': 'the colour', 'el timbre de B': 'B’s timbre', 'el color de B': 'B’s colour',
      'el WFX': 'the WFX', 'el índice FM': 'the FM index', 'el índice de B': 'B’s index', 'la realimentación': 'the feedback', 'la mezcla X/Y': 'the X/Y mix',
      'el brillo': 'the brightness', 'el foco': 'the focus', 'el barrido': 'the sweep', 'el morph': 'the morph', 'pares e impares': 'odd and even',
      'los pares': 'the even partials', 'los impares': 'the odd partials', 'el estiramiento': 'the stretch', 'el warp': 'the warp',
      'la modulación cruzada': 'the cross-modulation', 'la dispersión': 'the spread', 'el twist': 'the twist', 'el timbre del arco': 'the bow’s timbre',
      'el soplo': 'the breath', 'el contorno': 'the contour', 'la geometría': 'the geometry', 'la velocidad de lectura': 'the reading speed'}
CA = {'el corte': 'el tall', 'el timbre': 'el timbre', 'el color': 'el color', 'el timbre de B': 'el timbre de B', 'el color de B': 'el color de B',
      'el WFX': 'el WFX', 'el índice FM': "l'índex FM", 'el índice de B': "l'índex de B", 'la realimentación': 'la realimentació', 'la mezcla X/Y': 'la mescla X/Y',
      'el brillo': 'la brillantor', 'el foco': 'el focus', 'el barrido': "l'escombratge", 'el morph': 'el morph', 'pares e impares': 'parells i senars',
      'los pares': 'els parells', 'los impares': 'els senars', 'el estiramiento': "l'estirament", 'el warp': 'el warp',
      'la modulación cruzada': 'la modulació creuada', 'la dispersión': 'la dispersió', 'el twist': 'el twist', 'el timbre del arco': "el timbre de l'arc",
      'el soplo': 'el buf', 'el contorno': 'el contorn', 'la geometría': 'la geometria', 'la velocidad de lectura': 'la velocitat de lectura'}
PRU = {'Bajos': [[36,0,1,100],[43,1,1,100],[36,2,2,100]], 'Leads': [[60,0,1,100],[67,1,1,100],[64,2,2,100]]}
ACORDE = [[48,0,4,100],[55,0,4,100],[64,0,4,100]]
def mide(t, p, notas, x):
    return post(INSTX + 'return await instX(%s,%s,%s,%s);' % (json.dumps(t), json.dumps(p), json.dumps(notas), json.dumps(x)))
def una(t, base):
    ss, sp, dvol, cands = C[t]
    p = dict(base['p']); notas = PRU.get(base['cat'], ACORDE)
    libres = [i for i in range(1, 9) if not p.get('m%dd' % i)]
    if len(libres) < (2 if dvol is not None else 1): return None, 'sin ranuras'
    i1 = libres[0]
    r0 = mide(t, p, notas, {'s': 0, 'p': 0})
    if not r0 or 'ERROR' in r0 or r0.get('nan'): return None, 'error base'
    mejor = None
    for nom, d in cands:
        for a in (0.5, 0.9, -0.5, -0.9):
            q = dict(p); q['m%ds' % i1] = ss; q['m%dd' % i1] = d; q['m%da' % i1] = a
            r1 = mide(t, q, notas, {'s': 1, 'p': 0})
            if not r1 or 'ERROR' in r1 or r1.get('nan'): continue
            rat = r1['centroide'] / max(r0['centroide'], 1); dl = r1['lufs'] - r0['lufs']
            sc = math.log2(rat) if abs(dl) <= 3 and r1['pico'] < -1 else -9
            if mejor is None or sc > mejor[0]: mejor = (sc, nom, d, a, rat, dl)
            if rat >= 1.3 and abs(dl) <= 3 and r1['pico'] < -1: break
        if mejor and mejor[4] >= 1.3 and abs(mejor[5]) <= 3: break
    if not mejor or mejor[4] < 1.15: return None, 'nada abre el sonido (%s)' % (mejor and round(mejor[4], 2))
    sc, nom, d, a, rat, dl = mejor
    q = dict(p); q['m%ds' % i1] = ss; q['m%dd' % i1] = d; q['m%da' % i1] = a
    pres = None
    if dvol is not None:
        i2 = libres[1]; q['m%ds' % i2] = sp; q['m%dd' % i2] = dvol; q['m%da' % i2] = 0.4
        rp = mide(t, q, notas, {'s': 1, 'p': 1})
        if rp['pico'] > -1.5: q['m%da' % i2] = 0.2
        pres = 'vol'
    else:   # Elemental no tiene Volumen en la matriz: la presión, a la fuerza
        i2 = libres[1]; q['m%ds' % i2] = sp; q['m%dd' % i2] = 19; q['m%da' % i2] = 0.5
        pres = 'fuerza'
    return {'q': q, 'dest': nom, 'rat': round(rat, 2), 'dl': round(dl, 1), 'pres': pres}, None
def hacer(t):
    out, malos = [], []
    bases = [b for b in lista(t) if b['cat'] not in ('Percusión',)]
    with cf.ThreadPoolExecutor(2) as ex:
        res = list(ex.map(lambda b: (b, una(t, b)), bases))
    for b, (r, err) in res:
        if not r: malos.append((b['n'], err)); continue
        es_pres = {'vol': 'la presión la hace crecer', 'fuerza': 'la presión la empuja con más fuerza'}[r['pres']]
        en_pres = {'vol': 'pressure makes it swell', 'fuerza': 'pressure drives it harder'}[r['pres']]
        ca_pres = {'vol': 'la pressió la fa créixer', 'fuerza': 'la pressió la empeny amb més força'}[r['pres']]
        out.append({'n': b['n'] + ' MPE', 'en': b['en'] + ' MPE', 'cat': b['cat'], 'p': r['q'],
                    'd': f'«{b["n"]}» para MPE: deslizar el dedo abre {r["dest"]}, {es_pres} y la inflexión dobla la nota',
                    'den': f'“{b["en"]}” for MPE: sliding opens {EN[r["dest"]]}, {en_pres} and pitch bend bends the note',
                    '_ca': {'base': b['n'], 'dest': CA[r['dest']], 'pres': ca_pres}, '_med': [r['rat'], r['dl']]})
    return out, malos
# Modulor: tiene sus propias rutas MPE (mpson/mpsd/mpsa, mppon/mppd/mppa), no ranuras.
MDL_C = [('el corte', 3), ('el timbre', 5), ('el color', 9), ('el empuje del filtro', 52)]
EN.update({'el empuje del filtro': 'the filter drive'}); CA.update({'el empuje del filtro': "l'empenta del filtre"})
def una_mdl(base):
    p = dict(base['p']); notas = PRU.get(base['cat'], ACORDE)
    r0 = mide('modulor', p, notas, {'s': 0, 'p': 0})
    if not r0 or 'ERROR' in r0 or r0.get('nan'): return None, 'error base'
    mejor = None
    for nom, d in MDL_C:
        for a in (50, 90, -50, -90):
            q = dict(p, mpson=1, mpsd=d, mpsa=a)
            r1 = mide('modulor', q, notas, {'s': 1, 'p': 0})
            if not r1 or 'ERROR' in r1 or r1.get('nan'): continue
            rat = r1['centroide'] / max(r0['centroide'], 1); dl = r1['lufs'] - r0['lufs']
            sc = math.log2(rat) if abs(dl) <= 3 and r1['pico'] < -1 else -9
            if mejor is None or sc > mejor[0]: mejor = (sc, nom, d, a, rat, dl)
            if rat >= 1.3 and abs(dl) <= 3 and r1['pico'] < -1: break
        if mejor and mejor[4] >= 1.3 and abs(mejor[5]) <= 3: break
    if not mejor or mejor[4] < 1.15: return None, 'nada abre el sonido (%s)' % (mejor and round(mejor[4], 2))
    sc, nom, d, a, rat, dl = mejor
    q = dict(p, mpson=1, mpsd=d, mpsa=a, mppon=1, mppd=2, mppa=40)
    rp = mide('modulor', q, notas, {'s': 1, 'p': 1})
    if rp['pico'] > -1.5: q['mppa'] = 20
    return {'q': q, 'dest': nom, 'rat': round(rat, 2), 'dl': round(dl, 1), 'pres': 'vol'}, None
_una0 = una
def una(t, base): return una_mdl(base) if t == 'modulor' else _una0(t, base)

if __name__ == '__main__':
    for t in sys.argv[1:]:
        out, malos = hacer(t)
        json.dump(out, open('mpe_%s.json' % t, 'w'), ensure_ascii=False, indent=1)
        print(t, len(out), 'hechos;', len(malos), 'fuera:', malos, flush=True)
