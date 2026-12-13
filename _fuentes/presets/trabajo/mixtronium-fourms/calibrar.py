# python3 calibrar.py tipo  → corre validar, ajusta vol para -20 LUFS, reescribe el json
import json, subprocess, sys
tipo = sys.argv[1]; F = f'/home/claude/w/herr/presets/{tipo}.json'
ficha = {x['k']: x for x in json.load(open(f'/home/claude/w/herr/fichas/{tipo}.json'))['p']}
L = json.load(open(F))
out = subprocess.run(['node', 'validar.mjs', F], cwd='/home/claude/w/herr', capture_output=True, text=True).stdout
print(out)
for line in out.splitlines():
    c = [x.strip() for x in line.split('|')]
    if len(c) < 4: continue
    for pr in L:
        if pr['n'] == c[0]:
            try: lufs = float(c[3]); pico = float(c[2])
            except: continue
            v = pr['p'].get('vol', ficha['vol']['d'])
            nv = round(max(-36, min(6, v + (-20 - lufs))), 1)
            if abs(nv - v) >= 0.3:
                pr['p']['vol'] = nv
                print(f"{pr['n']}: vol {v} -> {nv}  (lufs {lufs}, pico {pico} -> {pico + nv - v:.1f})")
json.dump(L, open(F, 'w'), ensure_ascii=False, indent=1)
