# Reúne los tonos de fábrica de CZ-Top: CZ-1 (Melodee), CZ-230S (alphacharlie) y los de and-kal.
import os, re, json, glob, sys
H = os.path.expanduser('~/ext/')
KW = [0, 31, 44, 57, 70, 83, 96, 111, 146, 255]
def valid(b):
    if (b[0] & 0xF0) or (b[0] >> 2) > 2 or b[1] > 1 or (b[2] & 3) or b[3] > 47: return False
    for o in (0, 57):
        if (b[16+o] & 15) > 9 or (b[16+o] >> 4) > 14 or b[18+o] > 9: return False
    return not any(b[e] & 8 for e in (54, 37, 20, 111, 94, 77))
def de128(raw, nombre):
    raw = list(raw)
    for o in (0, 57):
        raw[16+o] &= 15; raw[19+o] = KW[min(9, raw[18+o])]
        for x in (20, 37, 54): raw[x+o] |= 240
    n = nombre.upper().encode('ascii', 'replace')[:16]
    return raw + list(n.ljust(16, b' '))
def frames(path):
    d = open(path, 'rb').read(); out = []
    for m in re.findall(rb'\xf0\x44[^\xf7]*\xf7', d, re.S):
        fr = m[1:-1]; cmd = fr[4]; nib = fr[5:] if cmd == 0x30 else fr[6:]
        if len(nib) not in (256, 288) or any(x > 15 for x in nib): continue
        out.append(bytes(nib[2*i] | nib[2*i+1] << 4 for i in range(len(nib)//2)))
    return out
tonos = []   # [banco, n, nombre, 144 bytes]
raw = open(H + 'melodee/assets/cz1-factory/cz1-factory.syx', 'rb').read()
for k in range(64):
    t = [raw[k*296+7+2*i] | raw[k*296+8+2*i] << 4 for i in range(144)]
    tonos.append(['CZ-1', 'ABCDEFGH'[k//8] + '-' + str(k % 8 + 1), bytes(t[128:]).decode().strip(), t])
idx = open(H + 'cz/alphacharlie_CZ-Presets/CZ-230S/CZ230Sindex.txt', encoding='utf-8', errors='replace').read()
nom230 = {}
for m in re.finditer(r'^\d+ - (.+?) \((?:Pre )?(\d+)\)\s*$', idx, re.M): nom230[int(m.group(2))] = m.group(1).strip()
for f in sorted(glob.glob(H + 'cz/alphacharlie_CZ-Presets/CZ-230S/presets/*.syx')):
    k = int(os.path.basename(f)[:2]); fr = frames(f); assert len(fr) == 1 and len(fr[0]) == 128, f
    nm = nom230.get(k, 'CZ-230S %02d' % k)
    tonos.append(['CZ-230S', '%02d' % k, nm, de128(fr[0], nm)])
for f in sorted(glob.glob(H + 'cz/and-kal_Casio_CZ101-SysExes/*.syx')):
    fr = frames(f); assert len(fr) == 1, f
    nm = os.path.basename(f)[:-4].replace('_', ' ').title()
    tonos.append(['and-kal', nm, nm, de128(fr[0], nm)])
malos = [t[2] for t in tonos if not valid(t[3])]
print(len(tonos), 'tonos; no válidos:', malos)
print(sorted(set(k for k in range(100)) - set(nom230)))
json.dump(tonos, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tonos.json'), 'w'))
