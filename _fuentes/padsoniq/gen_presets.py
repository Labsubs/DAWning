#!/usr/bin/env python3
"""Escribe _parches/padsoniq/presets_pads.js (o el 2.º argumento) desde niveladas.json (o sonidos.json, sin nivel)."""
import json, os, sys
f = sys.argv[1] if len(sys.argv) > 1 else 'niveladas.json'
L = json.load(open(f))
fab, ca = [], {}
for x in L:
    es, en, c, cat, p = x[:5]
    p = dict(p)
    if len(x) > 5: p['gan'] = x[5]
    fab.append([es, en, cat, p]); ca[es] = c
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
out = '''
/* ============================================================================
   PADSONIQ · los sonidos de fábrica
   %d, hechos para Padsoniq, cada uno con su categoría y el nivel que lo deja
   a −20 LUFS en la frase de prueba de su categoría con el pico por debajo de
   −1 dBFS (`_fuentes/padsoniq/nivelar.mjs`). Cada uno sólo dice lo que
   cambia del sonido de partida (padsDefecto): lo demás, fuera.
   [nombre, nombre en inglés, categoría, parámetros]
   ========================================================================== */
const PADS_FAB = [
%s
];
const PADS_FAB_CA = %s;
function padsFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.padsoniq) return;
  const D = padsDefecto();
  PRESETS_FAB.padsoniq = PADS_FAB.map(([n, en, cat, p0]) => {
    const p = {};
    for (const k in p0) if (D[k] === undefined || +p0[k] !== +D[k]) p[k] = p0[k];
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = PADS_FAB_CA[n] || n;
    return [n, en, cat, p, 'Sonido de Padsoniq', 'Padsoniq sound'];
  });
}
if (typeof PRESETS_CA_D !== 'undefined') Object.assign(PRESETS_CA_D, { 'Sonido de Padsoniq': 'So de Padsoniq' });
try { padsFabRegistrar(); } catch (e) { console.warn('Padsoniq: los sonidos de fábrica', e); }
''' % (len(fab), ',\n'.join('  ' + J(x) for x in fab), J(ca))
open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '_parches', 'padsoniq', 'presets_pads.js'), 'w').write(out)
print(len(fab))
