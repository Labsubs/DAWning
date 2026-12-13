#!/usr/bin/env python3
"""DAWning · más parches de fábrica para PdFX, PdSynth y PdDrums (29-nov-2026).
Sustituye las listas PD_PARCHES, PD_SINTES y PD_BATERIAS por las de parches/*.json
y añade los rótulos nuevos.   python3 integrar4.py dawning.html"""
import sys, os, json, re
D = os.path.dirname(os.path.abspath(__file__))
P = sys.argv[1]; s = open(P, encoding='utf-8').read()
lista = lambda f: json.dumps([{k: v for k, v in p.items() if k != 'objeto'} for p in json.load(open(os.path.join(D, f), encoding='utf-8'))], ensure_ascii=False, separators=(',', ':'))
for k, f in (('PD_PARCHES', 'parches/parches.json'), ('PD_SINTES', 'parches/sintes.json'), ('PD_BATERIAS', 'parches/baterias.json')):
    a = 'const ' + k + ' = '
    assert s.count(a) == 1, k
    i = s.index(a) + len(a); j = s.index(';\n', i)
    s = s[:i] + lista(f) + s[j:]
DIC = {'Centro': ('Center', 'Centre'), 'Orden': ('Order', 'Ordre'), 'Recorrido': ('Range', 'Recorregut'), 'Aire': ('Air', 'Aire'),
       'Realimentación': ('Feedback', 'Realimentació'), 'Profundidad': ('Depth', 'Profunditat')}
en_anc = "  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',\n"
ca_anc = '  "Align tiene que estar en una pista que suene": "Align ha d\'estar en una pista que soni",\n'
q = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
en = ''.join("  '" + q(k) + "': '" + q(e) + "',\n" for k, (e, c) in DIC.items() if ("'" + q(k) + "': '") not in s)
ca = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(c, ensure_ascii=False) + ',\n' for k, (e, c) in DIC.items() if ('"' + k + '": "') not in s)
s = s.replace(en_anc, en_anc + en, 1); s = s.replace(ca_anc, ca_anc + ca, 1)
for a, b in ((': cinco kits —analógico, boom, electro, lo-fi e industrial— del mismo motor', ': ocho kits —analógico, boom, electro, lo-fi, trap, minimal, garage e industrial— del mismo motor'),
             (': five kits —analog, boom, electro, lo-fi and industrial— from the same engine', ': eight kits —analog, boom, electro, lo-fi, trap, minimal, garage and industrial— from the same engine'),
             (': cinc kits —analògic, boom, electro, lo-fi i industrial— del mateix motor', ': vuit kits —analògic, boom, electro, lo-fi, trap, minimal, garage i industrial— del mateix motor')):
    assert s.count(a) == 1, a[:30]; s = s.replace(a, b)
open(P, 'w', encoding='utf-8').write(s)
print('listas al día ·', en.count('\n'), 'EN ·', ca.count('\n'), 'CA')
