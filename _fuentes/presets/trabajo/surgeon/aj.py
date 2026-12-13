#!/usr/bin/env python3
# aj.py · edita gen.py: python3 aj.py "Nombre" k=v k=v ...  (cambia o añade parámetros en el bloque de ese preset)
import re, sys, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gen.py')
s = open(F).read()
nom = sys.argv[1]
i = s.index("pre('" + nom + "'")
j = s.find('\npre(', i + 1)
k2 = s.find('\nP_VOL', i + 1)
j = min(x for x in (j, k2) if x > 0)
b = s[i:j]
for kv in sys.argv[2:]:
    k, v = kv.split('=')
    if k == 'DEL':
        b = re.sub(r'(?<=[\s,(])' + v + r'=[^,)\n]+,\s*', '', b); continue
    pat = r'(?<=[\s,(])' + k + r'=[^,)\n]+'
    if re.search(pat, b): b = re.sub(pat, k + '=' + v, b)
    else: b = re.sub(r'vol=', k + '=' + v + ', vol=', b, count=1)
s = s[:i] + b + s[j:]
open(F, 'w').write(s)
