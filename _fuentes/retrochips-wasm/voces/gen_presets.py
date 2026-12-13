# RETROCHIPS · arma rotulos_retrochips.js y presets_retrochips.js
# Uso: python3 gen_presets.py datos.json niveles.json traducciones.json plantilla.js SAL_ROTULOS SAL_PRESETS
import json, sys
dat, niv, trf, pla, sr, sp = sys.argv[1:7]
D = json.load(open(dat)); N = json.load(open(niv)); TR = json.load(open(trf))
PAN = ['MONO', 'MONO', 'MONO', 'FULL', 'LCR', 'LCR', 'FULL', 'FULL', 'FULL']
CORTOS = ['Atari 2600', 'Commodore 64', 'NES', 'PC Engine', 'Genesis', 'Game Boy', 'SNES', 'PlayStation', 'N64']
datos = []
for i, C in enumerate(D):
    datos.append({'n': C['n'], 'full': C['full'], 'chip': C['chip'], 'year': C['year'], 'mono': C['mono'], 'pan': PAN[i],
                  'fx': C['fx'], 'snd': [{'n': S['n'], 'a': S['a'], 'k': S['k']} for S in C['snd']], 'kits': C['kits']})
js = open(pla).read().replace('/*DATOS*/', json.dumps(datos, ensure_ascii=False, separators=(',', ':'))).replace('/*TR*/', json.dumps(TR, ensure_ascii=False, separators=(',', ':')))
open(sr, 'w').write(js)
fil = []; can = {}; cad = {}
for o in N:
    c, s, fx3, vol = o['c'], o['s'], o['fx3'], o['vol']
    C = D[c]; corto = CORTOS[c] if fx3 is None else 'C64 8580'
    p = {'con': c, 'snd': s}
    if s < 16:
        S = C['snd'][s]
        for k in range(4): p['k%d' % (k + 1)] = S['k'][k]['d']
        nom = corto + ' · ' + S['n']
        es, ca = TR['origen'][S['a']]; en = S['a']
    else:
        for k in range(4): p['k%d' % (k + 1)] = 50
        nom = corto + ' · Kit ' + C['kits'][s - 16]['n']
        es, en, ca = 'Kit de once partes', 'Eleven-part kit', "Kit d'onze parts"
    for k in range(4): p['fx%d' % (k + 1)] = C['fx'][k]['d']
    if fx3 is not None:
        p['fx3'] = fx3; es += ', con el chip 8580'; en += ', with the 8580 chip'; ca += ', amb el xip 8580'
    p['vol'] = vol
    cat = CORTOS[c]
    fil.append([nom, nom, cat, p, es, en]); can[nom] = nom; cad[es] = ca
P = ['/* ============================================================================',
     '   RETROCHIPS · los presets de fábrica',
     '   Los dieciséis sonidos y los dos kits de cada una de las nueve consolas, con',
     '   sus mandos de fábrica, y los del Commodore 64 otra vez con el chip 8580:',
     '   %d. Por consola; `vol` los deja a −20 LUFS en la frase de prueba de su' % len(fil),
     '   fila (`_fuentes/retrochips-wasm/voces/nivelar.mjs`).',
     '   ========================================================================== */',
     'PRESETS_FAB.retrochips = ' + json.dumps(fil, ensure_ascii=False, separators=(',', ':')) + ';',
     'Object.assign(PRESETS_CA_N, ' + json.dumps(can, ensure_ascii=False) + ');',
     'Object.assign(PRESETS_CA_D, ' + json.dumps(cad, ensure_ascii=False) + ');',
     '/* Las categorías son las consolas, en su orden. */',
     'PRESET_CATS_PROPIAS.retrochips = RTC_CORTOS.slice();', 'rtcTraducir();',
     '/* Sólo lo que no es de fábrica, como los de los demás: lo que vale lo mismo que en la ficha sobra. */',
     '(() => {',
     '  const D = {}; INSTS.retrochips.p.forEach(x => { D[x.k] = x.d; });',
     '  PRESETS_FAB.retrochips.forEach(f => { const q = f[3]; for (const k in q) if (k in D && q[k] === D[k]) delete q[k]; });',
     '})();', '']
open(sp, 'w').write('\n'.join(P))
print(len(fil), 'presets', len(js), 'B de rótulos')
