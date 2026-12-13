"""Escribe _parches/presets_mpe/{rack.js,rackinst.js,traducciones.py} desde racks_out.json y out/ca_presets.json."""
import json, os
G = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(G, '..', '_parches', 'presets_mpe'); os.makedirs(D, exist_ok=True)
from rot import ROT
J = lambda o: json.dumps(o, ensure_ascii=False)
rs = json.load(open(os.path.join(G, 'racks_out.json')))
def ent(r):
    sp = r['spec']
    ramas = ',\n                '.join(J(rm) for rm in sp['ramas'])
    return ("    [%s, %s, %s, %s,\n      %s,\n      %s,\n      { ramas: [%s],\n        asig: %s, macNom: %s }]" %
            (J(r['n']), J(r['en']), J(r['cat']), J(r['p']), J(r['d']), J(r['den']), ramas, J(sp['asig']), J(sp['macNom'])))
for nom, inst, cab in (('rackinst.js', True, '22-nov-2026: con MPE'), ('rack.js', False, '22-nov-2026: tercera tanda')):
    l = [ent(r) for r in rs if r['inst'] == inst]
    open(os.path.join(D, nom), 'w').write('    /* ---- %s ---- */\n' % cab + ',\n'.join(l) + '\n')
ca = json.load(open(os.path.join(G, 'out', 'ca_presets.json')))
for r in rs:
    ca['CA_N'][r['n']] = r['_ca'][0]; ca['CA_D'][r['d']] = r['_ca'][1]
with open(os.path.join(D, 'traducciones.py'), 'w') as f:
    f.write('# -*- coding: utf-8 -*-\n# El catalán de los presets nuevos (nombres y descripciones) y de las ramas y macros (EN, CA).\n')
    f.write('CA_N = ' + json.dumps(ca['CA_N'], ensure_ascii=False, indent=0) + '\n')
    f.write('CA_D = ' + json.dumps(ca['CA_D'], ensure_ascii=False, indent=0) + '\n')
    f.write('ROT = ' + json.dumps(ROT, ensure_ascii=False, indent=0) + '\n')
print(len(rs), 'cadenas;', len(ca['CA_N']), 'nombres CA;', len(ca['CA_D']), 'descripciones CA')
