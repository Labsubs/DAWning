# Las ondas combinadas de reSID (src/resid/*.dat) como tabla C (src/sid_comb.h) · python3 hacer_comb.py
import os
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
L = ['/* Generado por hacer_comb.py desde los .dat de src/resid: las ondas combinadas de un 6581 y un 8580 de verdad, tal como',
     ' * las muestreó reSID (Dag Lem, github.com/libsidplayfp/resid, GPL-2.0 o posterior, usadas bajo GPL-3.0).',
     ' * [6581, 8580][TRI+SAW, PULSE+TRI, PULSE+SAW, las tres][acumulador >> 12]: los 8 bits altos de la salida. */',
     'static const uint8_t SID_COMB[2][4][4096] = {']
for m in ('6581', '8580'):
    L.append(' {')
    for n in ('__ST', '_P_T', '_PS_', '_PST'):
        b = open(f'{d}/resid/wave{m}{n}.dat', 'rb').read(); assert len(b) == 4096
        L.append('  {' + ','.join(map(str, b)) + '},')
    L.append(' },')
L.append('};')
open(f'{d}/sid_comb.h', 'w').write('\n'.join(L) + '\n')
