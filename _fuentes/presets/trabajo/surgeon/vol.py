#!/usr/bin/env python3
# vol.py salida_validar.txt → ajusta vol= en gen.py para llevar cada preset a −20 LUFS
import re, sys, subprocess, os
D = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(D, 'gen.py')).read()
for ln in open(sys.argv[1]):
    m = re.match(r'^(.+?) \| (.+?) \| (-?[\d.]+) \| (-?[\d.]+) \|', ln)
    if not m: continue
    n, pico, lufs = m.group(1), float(m.group(3)), float(m.group(4))
    i = src.index("pre('" + n + "'"); j = src.find('\npre(', i + 1); j = j if j > 0 else len(src)
    v = float(re.search(r'vol=(-?[\d.]+)', src[i:j]).group(1))
    d = -20 - lufs
    nv = round(max(-40, min(6, v + d)), 1)
    if abs(d) > 0.4:
        print(f'{n}: lufs {lufs} pico {pico} vol {v} → {nv} (pico ≈ {pico + d:.1f})')
        subprocess.run(['python3', os.path.join(D, 'aj.py'), n, f'vol={nv}'])
        src = open(os.path.join(D, 'gen.py')).read()
