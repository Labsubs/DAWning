"""Construye las cadenas nuevas (racks_inst.py, racks_fx.py), comprueba referencias y claves,
las mide en el servidor y ajusta el volumen de las ramas: −20 LUFS las de instrumentos (sin
expresión) y ±1 LU las de efectos de mezcla. Escribe racks_out.json."""
import json, glob, copy, sys, concurrent.futures as cf
from lib import *
import racks_inst, racks_fx
NOMBRES = {}   # tipo -> set de presets (los de siempre y los nuevos)
for f in glob.glob(os.path.join(PRE, '*.json')):
    NOMBRES[os.path.basename(f)[:-5]] = {x['n'] for x in json.load(open(f))}
for f in glob.glob('mpe_*.json') + glob.glob('fx_out/*.json'):
    t = os.path.basename(f)[:-5].replace('mpe_', '')
    NOMBRES.setdefault(t, set()).update(x['n'] for x in json.load(open(f)))
FI = {}
def fk(t):
    if t not in FI: FI[t] = {x['k']: x for x in ficha(t)['p']}
    return FI[t]
def asig(macros):
    out, nom, ini = [], [], {}
    for i, (n, m0, ds) in enumerate(macros):
        nom.append(n); ini['m%d' % (i + 1)] = m0
        for (ri, di, k, s) in ds:
            de = round(-s * m0 / 100); ha = round(s - s * m0 / 100)
            out.append({'m': i, 'd': [ri, di, k], 'desde': de, 'hasta': ha})
    return out, nom, ini
MIXM = {'cloudverb': 0.3, 'riiiverb': 0.25, 'brigadier': 3, 'delay': 0.25, 'dublay': 25, 'glitch': 0.5}
def construir(e, inst):
    n, en, cat, ramas, macros, d, den, can, cad = e
    ramas = copy.deepcopy(ramas)
    if inst:   # una rama sin instrumento no suena: su cadena pasa a la primera
        sueltas = [i for i, r in enumerate(ramas) if 'inst' not in r]
        for i in sueltas:
            if ramas[i]['name'] in ('Trémolo',): continue
            for x in ramas[i].get('chain', []):
                if x[0] == 'util': continue
                x = [x[0], dict(x[1], mix=MIXM.get(x[0], x[1].get('mix')))] + x[2:]
                if x[1].get('mix') is None: del x[1]['mix']
                ramas[0].setdefault('chain', []).append(x)
        mapa = {}
        nuevas = []
        for i, r in enumerate(ramas):
            if 'inst' in r: mapa[i] = len(nuevas); nuevas.append(r)
        # índices de dispositivo de las sueltas dentro de la rama 0
        base0 = len(ramas[0].get('chain', [])) - sum(len([x for x in ramas[i].get('chain', []) if x[0] != 'util']) for i in sueltas if ramas[i]['name'] != 'Trémolo')
        off = {}; acc = base0
        for i in sueltas:
            if ramas[i]['name'] == 'Trémolo': continue
            off[i] = acc; acc += len([x for x in ramas[i].get('chain', []) if x[0] != 'util'])
        mac2 = []
        for (mn, m0, ds) in macros:
            ds2 = []
            for (ri, di, k, s) in ds:
                if ri in mapa: ds2.append((mapa[ri], di, k, s))
                elif ri in off: ds2.append((0, off[ri] + di, k, s))
            mac2.append((mn, m0, ds2))
        macros = mac2; ramas = nuevas
    a, nom, ini = asig(macros)
    spec = {'ramas': ramas, 'asig': a, 'macNom': nom}
    return {'n': n, 'en': en, 'cat': cat, 'p': ini, 'd': d, 'den': den, 'spec': spec, '_ca': [can, cad], 'inst': inst}
def comprobar(r):
    av = []
    for i, rm in enumerate(r['spec']['ramas']):
        items = ([rm['inst']] if 'inst' in rm else []) + rm.get('chain', [])
        for it in items:
            t, p = it[0], it[1]; pre = it[2] if len(it) > 2 else None
            try: f = fk(t)
            except Exception: av.append('tipo desconocido ' + t); continue
            if pre and pre not in NOMBRES.get(t, ()): av.append('%s: no hay preset «%s»' % (t, pre))
            for k in p:
                if k not in f: av.append('%s: clave %s' % (t, k))
    for a in r['spec']['asig']:
        ri, di, k = a['d']; rm = r['spec']['ramas'][ri]
        dv = rm.get('inst') if di == 'i' else (rm.get('chain') or [None] * 99)[di] if isinstance(di, int) and di < len(rm.get('chain', [])) else None
        if not dv: av.append('asig a nada %s' % a['d']); continue
        if k not in fk(dv[0]): av.append('asig %s: %s no tiene %s' % (a['d'], dv[0], k))
    return av
RJS = r'''
function rackDevX(tipo, spec, mac) { const d = newDevice(tipo); Object.assign(d.params, mac || {}); rackPresetPoner(d, null, spec, true); return d; }
async function rackInstX(spec, mac, notas, x) {
  if (E.playing) stop();
  P.returns = []; P.master.chain = []; P.master.vol = 0;
  const t = newTrack('midi', 'prueba', 0);
  t.inst = rackDevX('rackinst', spec, mac); t.chain = []; t.midiChain = [];
  const fin = Math.max(...notas.map(n => n[1] + n[2]));
  t.clips = [{ id: uid('c'), start: 0, len: Math.ceil(fin + 1), off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'n',
    notes: notas.map(([p, s, l, v]) => { const n = { id: uid('n'), p, s, l, v: v == null ? 100 : v };
      if (x) { n.x = {}; for (const k of ['b', 's', 'p']) if (x[k] != null) n.x[k] = [0, x[k], l, x[k]]; } return n; }) }];
  P.tracks = [t]; t.sends = []; t.vol = 0; t.pan = 0;
  P.bpm = 120; P.tempo = [{ b: 0, bpm: 120, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }];
  P.groove = { m: 'off', amt: 62, fig: 16 };
  if (typeof tempoInvalidar === 'function') tempoInvalidar();
  E.rebuild();
  const b = await renderRango(AYU.SR, 0, Math.ceil(fin), 3, null);
  return AYU.medir(b, {});
}
async function rackFxX(spec, mac, fuente) {
  const nd0 = newDevice; let una = true;
  newDevice = function (t) { if (una && t === 'rack') { una = false; const d = nd0('rack'); rackPresetPoner(d, null, spec, true); return d; } return nd0.apply(this, arguments); };
  try { return await AYU.fx('rack', mac, fuente, {}); } finally { newDevice = nd0; }
}
'''
PRU = {'Bajos': [[36,0,1,100],[43,1,1,100],[36,2,2,100]], 'Leads': [[60,0,1,100],[67,1,1,100],[64,2,2,100]],
       'Plucks': [[60,0,0.5,100],[64,0.5,0.5,100],[67,1,0.5,100],[72,1.5,1,100]], 'Campanas': [[72,0,1,100],[79,1,1,100],[76,2,2,100]],
       'Teclas': [[48,0,2,100],[55,0,2,100],[64,0,2,100],[67,2,2,100],[72,2,2,100]], 'Stabs': [[60,0,0.5,100],[63,0,0.5,100],[67,0,0.5,100],[60,2,0.5,100],[63,2,0.5,100],[67,2,0.5,100]],
       'Drones': [[36,0,6,100],[43,0,6,100]]}
ACORDE = [[48,0,4,100],[55,0,4,100],[64,0,4,100],[71,0,4,100]]
FUENTE = {'Voces': 'voz', 'Guitarras': 'guitarra', 'Bajos': 'bajo', 'Sintes': 'sinte', 'Baterías': 'bateria', 'Teclas': 'piano'}
LIBRES = ['Máster', 'Creativos', 'Distorsión', 'Lo-fi', 'Espacio', 'Ecos', 'Ritmo']
def mide_i(r, x):
    return post(RJS + 'return await rackInstX(%s,%s,%s,%s);' % (json.dumps(r['spec']), json.dumps(r['p']), json.dumps(PRU.get(r['cat'], ACORDE)), json.dumps(x)))
def mide_f(r):
    return post(RJS + 'return await rackFxX(%s,%s,%s);' % (json.dumps(r['spec']), json.dumps(r['p']), json.dumps(FUENTE.get(r['cat'], 'mezcla'))))
def nivela(r):
    for it in range(4):
        if r['inst']:
            m = mide_i(r, {'s': 0, 'p': 0})
            if not m or 'ERROR' in m: return r, 'ERROR %s' % (m and m.get('ERROR'))
            err = -20 - m['lufs']; pk = m['pico']
            if pk + err > -1.5: err = -1.5 - pk
            txt = 'lufs %.1f pico %.1f' % (m['lufs'], pk)
        else:
            m = mide_f(r)
            if not m or 'ERROR' in m: return r, 'ERROR %s' % (m and m.get('ERROR'))
            dl, pk = m['difLufs'], m['salida']['pico']
            err = -dl if (r['cat'] not in LIBRES and abs(dl) > 1.0) else 0
            if r['cat'] in LIBRES and dl > 4: err = 4 - dl
            if pk + err > -0.8: err = min(err, -0.8 - pk)
            txt = 'dl %.1f pico %.1f' % (dl, pk)
        if abs(err) < 0.4: break
        for rm in r['spec']['ramas']: rm['vol'] = round(max(-60, min(12, rm.get('vol', 0) + err)), 1)
    if r['inst']:
        m1 = mide_i(r, {'s': 1, 'p': 1})
        if m1['pico'] > -1.2:   # con toda la expresión, nada pasa de −1,2
            dd = -1.4 - m1['pico']
            for rm in r['spec']['ramas']: rm['vol'] = round(max(-60, rm.get('vol', 0) + dd), 1)
            m = mide_i(r, {'s': 0, 'p': 0}); m1 = mide_i(r, {'s': 1, 'p': 1})
            txt = 'lufs %.1f pico %.1f (bajada %.1f)' % (m['lufs'], m['pico'], dd)
        txt += ' | expr: lufs %.1f pico %.1f cent ×%.2f' % (m1['lufs'], m1['pico'], m1['centroide'] / max(1, m['centroide']))
        if m1['pico'] > -0.5: txt += ' ¡PICO!'
    return r, txt
if __name__ == '__main__':
    todos = [construir(e, True) for e in racks_inst.RI] + [construir(e, False) for e in racks_fx.RF]
    malos = 0
    for r in todos:
        av = comprobar(r)
        if av: malos += 1; print('✗', r['n'], av)
    print(len(todos), 'cadenas;', malos, 'con avisos', flush=True)
    if malos and '--forzar' not in sys.argv: sys.exit(1)
    with cf.ThreadPoolExecutor(2) as ex: res = list(ex.map(nivela, todos))
    for r, t in res: print(r['n'], '|', r['cat'], '|', t, flush=True)
    json.dump([r for r, t in res], open('racks_out.json', 'w'), ensure_ascii=False, indent=1)
