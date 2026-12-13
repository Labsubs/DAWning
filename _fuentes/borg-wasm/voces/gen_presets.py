#!/usr/bin/env python3
"""Escribe presets_borg.js desde niveladas.json (lo que deja nivelar.mjs).
Uso: python3 gen_presets.py niveladas.json presets_borg.js"""
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
rows, ca = [], {}
for x in d:
    p = dict(x['p']); p['gan'] = x['gan']
    rows.append([x['n'], x['en'], x['cat'], p, 1 if x.get('sbf') else 0])
    if x['ca'] != x['n']: ca[x['n']] = x['ca']
T = "/* ============================================================================\n   BORG · los registros de fábrica\n   129: los 37 que trae setBfree (de sus autores, GPL-2.0 o posterior) y 92\n   más hechos para Borg, cada uno con su categoría y el nivel que lo deja a\n   −20 LUFS en la frase de prueba de su categoría con el pico por debajo de\n   −1 dBFS (`_fuentes/borg-wasm/voces/nivelar.mjs`). Cada registro sólo dice\n   lo que cambia del órgano de partida (BORG_DEF): lo demás, fuera.\n   [nombre, nombre en inglés, categoría, parámetros, 1 si es de setBfree]\n   ========================================================================== */\nconst BORG_FAB = @FAB@;\nconst BORG_FAB_CA = @CA@;\nfunction borgFabRegistrar() {\n  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.borg) return;\n  const D = {}; borgParams().forEach(d => { D[d.k] = d.d; });\n  PRESETS_FAB.borg = BORG_FAB.map(([n, en, cat, p0, sbf]) => {\n    const p = {};\n    for (const k in p0) if (D[k] === undefined || +p0[k] !== +D[k]) p[k] = p0[k];\n    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = BORG_FAB_CA[n] || n;\n    return [n, en, cat, p, sbf ? 'Registro de setBfree' : 'Registro de Borg', sbf ? 'setBfree registration' : 'Borg registration'];\n  });\n}\nif (typeof PRESETS_CA_D !== 'undefined') Object.assign(PRESETS_CA_D, { 'Registro de setBfree': 'Registre de setBfree', 'Registro de Borg': 'Registre de Borg' });\ntry { borgFabRegistrar(); } catch (e) { console.warn('Borg: los registros de fábrica', e); }\n"
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
open(sys.argv[2], 'w', encoding='utf-8').write(T.replace('@FAB@', j(rows)).replace('@CA@', j(ca)))
