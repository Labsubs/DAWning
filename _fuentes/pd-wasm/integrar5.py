#!/usr/bin/env python3
"""DAWning · las listas de parches de fábrica de PdFX, PdSynth, PdDrums y PdMIDI, y la familia Experimental.
Sustituye las listas PD_PARCHES, PD_SINTES y PD_BATERIAS por las de parches/*.json
y añade los rótulos nuevos.   python3 integrar4.py dawning.html"""
import sys, os, json, re
D = os.path.dirname(os.path.abspath(__file__))
P = sys.argv[1]; s = open(P, encoding='utf-8').read()
lista = lambda f: json.dumps([{k: v for k, v in p.items() if k != 'objeto'} for p in json.load(open(os.path.join(D, f), encoding='utf-8'))], ensure_ascii=False, separators=(',', ':'))
for k, f in (('PD_PARCHES', 'parches/parches.json'), ('PD_SINTES', 'parches/sintes.json'), ('PD_BATERIAS', 'parches/baterias.json'), ('PD_MIDI', 'parches/midi.json')):
    a = 'const ' + k + ' = '
    assert s.count(a) == 1, k
    i = s.index(a) + len(a); j = s.index(';\n', i)
    s = s[:i] + lista(f) + s[j:]
DIC = {'Centro': ('Center', 'Centre'), 'Orden': ('Order', 'Ordre'), 'Recorrido': ('Range', 'Recorregut'), 'Aire': ('Air', 'Aire'),
       'Realimentación': ('Feedback', 'Realimentació'), 'Profundidad': ('Depth', 'Profunditat'), 'Experimental': ('Experimental', 'Experimental'),
       'Densidad': ('Density', 'Densitat'), 'Alcance': ('Reach', 'Abast'), 'Caos': ('Chaos', 'Caos'), 'Índice 1': ('Index 1', 'Índex 1'),
       'Índice 2': ('Index 2', 'Índex 2'), 'Base': ('Base', 'Base'), 'Granos': ('Grains', 'Grans')}
a = "const PD_CATS = [['gen', 'Generadores'],"
if "['exp', 'Experimental']" not in s and True:
    pass
en_anc = "  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',\n"
ca_anc = '  "Align tiene que estar en una pista que suene": "Align ha d\'estar en una pista que soni",\n'
q = lambda t: t.replace('\\', '\\\\').replace("'", "\\'")
en = ''.join("  '" + q(k) + "': '" + q(e) + "',\n" for k, (e, c) in DIC.items() if ("'" + q(k) + "': '") not in s)
ca = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(c, ensure_ascii=False) + ',\n' for k, (e, c) in DIC.items() if ('"' + k + '": "') not in s)
s = s.replace(en_anc, en_anc + en, 1); s = s.replace(ca_anc, ca_anc + ca, 1)
a = "const PD_CATS = [['gen', 'Generadores'],"
if "['exp', 'Experimental']" not in s:
    assert s.count(a) == 1; s = s.replace(a, a + " ['exp', 'Experimental'],")
for a, b in ((': ocho kits —analógico, boom, electro, lo-fi, trap, minimal, garage e industrial— del mismo motor', ': nueve kits —analógico, boom, electro, lo-fi, trap, minimal, garage, glitch e industrial— del mismo motor'),
             (': eight kits —analog, boom, electro, lo-fi, trap, minimal, garage and industrial— from the same engine', ': nine kits —analog, boom, electro, lo-fi, trap, minimal, garage, glitch and industrial— from the same engine'),
             (': vuit kits —analògic, boom, electro, lo-fi, trap, minimal, garage i industrial— del mateix motor', ': nou kits —analògic, boom, electro, lo-fi, trap, minimal, garage, glitch i industrial— del mateix motor')):
    if b in s: continue
    assert s.count(a) == 1, a[:30]; s = s.replace(a, b)
open(P, 'w', encoding='utf-8').write(s)
print('listas al día ·', en.count('\n'), 'EN ·', ca.count('\n'), 'CA')
