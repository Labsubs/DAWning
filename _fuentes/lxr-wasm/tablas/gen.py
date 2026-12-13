#!/usr/bin/env python3
"""LXRDrums · saca del código del LXR los datos que necesita la interfaz de
DAWning y los escribe en tablas/lxr_tablas.json:
  · el número de cada parámetro (enum ParamEnums de Parameters.h),
  · el kit de fábrica (initKit.c, con el mismo reparto que preset_init),
  · la tabla de destinos de modulación (modTargets de menu/Cc2Text.c)."""
import re, json, subprocess, sys, pathlib, tempfile
L = pathlib.Path(sys.argv[1])  # carpeta del repositorio del LXR
par = (L / 'Core/Inc/Parameters.h').read_text(encoding='latin-1')
cuerpo = par[par.index('enum ParamEnums'):]
cuerpo = cuerpo[cuerpo.index('{') + 1:cuerpo.index('};')]
cuerpo = re.sub(r'/\*.*?\*/', '', cuerpo, flags=re.S)
cuerpo = re.sub(r'//[^\n]*', '', cuerpo)
nombres = [re.split(r'\s*=', n.strip())[0] for n in cuerpo.split(',') if n.strip()]
c = '#include <stdio.h>\n#include "Parameters.h"\nint main(){\n'
c += ''.join(f'printf("%s %d\\n", "{n}", (int){n});\n' for n in nombres) + 'return 0;}\n'
with tempfile.TemporaryDirectory() as d:
    (pathlib.Path(d) / 'p.c').write_text(c)
    (pathlib.Path(d) / 'stm32f7xx_hal.h').write_text('#include <stdint.h>\n')
    subprocess.check_call(['gcc', '-I', d, '-I', str(L / 'Core/Inc'), '-o', d + '/p', d + '/p.c'])
    num = dict(l.split() for l in subprocess.check_output([d + '/p']).decode().split('\n') if l)
num = {k: int(v) for k, v in num.items()}
fin = num['END_OF_SOUND_PARAMETERS']
ik = (L / 'Core/Src/Preset/initKit.c').read_text()
ik = [int(x, 16) for x in re.findall(r'0x([0-9a-fA-F]{2})', ik[ik.index('{'):])]
kit = [0] * fin
for i in range(8, fin):        # preset_init(): para[i-8] = initKit[i]
    kit[i - 8] = ik[i]
cc = (L / 'Core/Src/menu/Cc2Text.c').read_text(encoding='latin-1')
cc = cc[cc.index('modTargets[] ='):]; cc = cc[:cc.index('};')]
cc = re.sub(r'/\*.*?\*/', '', cc, flags=re.S); cc = re.sub(r'//[^\n]*', '', cc)
mt = [[t, num[p]] for t, p in re.findall(r'\{\s*(TEXT_\w+)\s*,\s*(PAR_\w+)\s*\}', cc)]
json.dump({'par': num, 'fin': fin, 'kit': kit, 'modTargets': mt}, open(sys.argv[2], 'w'), indent=0)
print('parametros', fin, 'destinos', len(mt))
