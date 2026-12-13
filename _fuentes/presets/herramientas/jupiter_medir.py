#!/usr/bin/env python3
"""Calibra y mide los presets de Jupiter con el motor de verdad (AYU + renderRango).

    python3 jupiter_medir.py jupiter.json niveles.json informe.json

1. Cada banda con Mezcla > 0, SOLA (`s1`…`s4`), seca (m = 0) contra mojada (m = 1, n = 0): la diferencia
   de sonoridad es la ganancia propia de ese tipo y esos mandos. El Nivel de la banda queda en
   `n = −ganancia + ajuste`, donde el ajuste es el `n` que traía el preset (0 = ganancia unidad).
   Sobre la fuente de la categoría; si la banda casi no tiene energía ahí, sobre ruido rosado.
2. La Salida (`out`) iguala la sonoridad del conjunto a la de la entrada (±0,15 LU).
3. Mide el pico, la componente continua y la respuesta por bandas con otras fuentes.
Deja `niveles.json` ({preset: {n1…n4, out}}) para `jupiter_gen.py`."""
import json, subprocess, sys
import re, os
presets = json.load(open(sys.argv[1]))
SOLO = re.compile(sys.argv[4]) if len(sys.argv) > 4 else None
if SOLO: presets = [x for x in presets if SOLO.search(x['n'])]
FUENTE = {'Voces': 'voz', 'Guitarras': 'guitarra', 'Bajos': 'bajo', 'Sintes': 'sinte', 'Baterías': 'bateria', 'Teclas': 'piano'}
guion = r"""
const L = %s, F = %s, out = [];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const SR = AYU.SR, bpm = 120, cola = 2, mats = {};
const mat = f => mats[f] || (mats[f] = AYU.material(f, bpm));
const pista = (mt, cad) => {
  const t = newTrack('audio', 'prueba', 1);
  t.clips = [{ id: uid('c'), start: 0, len: 8, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: mt.id, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
  t.chain = cad; return t;
};
const montar = tracks => {
  if (E.playing) stop();
  P.returns = []; P.master.chain = []; P.master.vol = 0; P.tracks = tracks;
  P.tracks.forEach(t => { t.sends = []; t.mute = false; t.solo = false; t.vol = 0; t.pan = 0; });
  P.bpm = bpm; P.tempo = [{ b: 0, bpm, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }]; P.sigN = 4; P.sigD = 4;
  P.groove = { m: 'off', amt: 62, fig: 16 };
  if (typeof tempoInvalidar === 'function') tempoInvalidar();
  E.rebuild();
};
const render = async (pr, fu) => {
  const d = AYU.dev('jupiter', pr);
  montar([pista(mat(fu), [d])]);
  const b = await renderRango(SR, 0, 8, cola, null);
  const m = AYU.medir(b, { paso: 0.25 });
  let dc = 0, n = 0;
  for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); let s = 0; for (let i = SR; i < x.length; i++) s += x[i]; dc = Math.max(dc, Math.abs(s / (x.length - SR))); }
  m.dc = dc; return m;
};
const seco = {};
const entrada = async fu => { if (!seco[fu]) { montar([pista(mat(fu), [])]); const b = await renderRango(SR, 0, 8, cola, null); seco[fu] = AYU.medir(b, { paso: 0.25 }); } return seco[fu]; };

for (const pr of L) {
  const fu = F[pr.cat] || 'mezcla';
  const p = Object.assign({}, pr.p), ajuste = {}, cal = {}, fuente = {};
  p.mix = 1; p.out = 0;
  for (let i = 1; i <= 4; i++) { ajuste[i] = p['n' + i] || 0; }
  for (let i = 1; i <= 4; i++) {
    if (!(p['m' + i] > 0.01)) { p['n' + i] = 0; continue; }
    let f2 = fu, D, W;
    for (const intento of [fu, 'ruido']) {
      const q = Object.assign({}, p); for (let k = 1; k <= 4; k++) q['s' + k] = k === i ? 1 : 0;
      q['n' + i] = 0; q['m' + i] = 0; const a = await render(q, intento);
      q['m' + i] = 1; const b = await render(q, intento);
      D = a.lufs; W = b.lufs; f2 = intento;
      if (D > -48) break;
    }
    cal[i] = +(D - W).toFixed(2); fuente[i] = f2;
    p['n' + i] = +clamp(cal[i] + ajuste[i], -24, 12).toFixed(1);
  }
  const ent = await entrada(fu);
  p.mix = pr.p.mix;
  let r = await render(p, fu);
  for (let k = 0; k < 3 && Math.abs(r.lufs - ent.lufs) > 0.15; k++) {
    p.out = +clamp((p.out || 0) - (r.lufs - ent.lufs), -24, 12).toFixed(1);
    r = await render(p, fu);
  }
  const otras = {};
  for (const f of ['mezcla', 'bajo', 'voz', 'bateria']) {
    const e2 = await entrada(f), q = await render(p, f);
    otras[f] = [+(q.lufs - e2.lufs).toFixed(1), q.pico, +q.dc.toFixed(4), q.nan ? 'NaN' : ''];
  }
  const db = {}; for (const k in r.bandas) db[k] = Math.round(r.bandas[k] - ent.bandas[k]);
  /* tres senos a −18 dBFS: lo que sube cada armónico sobre la fundamental */
  const senos = {};
  for (const f0 of [80, 440, 2500]) {
    const N = SR * 2, bf = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR });
    for (let c = 0; c < 2; c++) { const d = bf.getChannelData(c); for (let i = 0; i < N; i++) d[i] = 0.1259 * Math.sin(2 * Math.PI * f0 * i / SR); }
    const id = addBuffer(bf, 'seno' + f0);
    const t = newTrack('audio', 'seno', 1);
    t.clips = [{ id: uid('c'), start: 0, len: 8, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 's', bufId: id, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0 }];
    t.chain = [AYU.dev('jupiter', Object.assign({}, p, { mix: pr.p.mix }))];
    montar([t]);
    const o = await renderRango(SR, 0, 3, 0.1, null);
    const x = o.getChannelData(0), a0 = SR >> 1, M = SR;       // un segundo, entero de periodos no hace falta con Hann
    const amp = k => { let re = 0, im = 0; const w = 2 * Math.PI * f0 * k / SR; for (let i = 0; i < M; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / M); re += x[a0 + i] * h * Math.cos(w * i); im += x[a0 + i] * h * Math.sin(w * i); } return Math.hypot(re, im); };
    const A1 = amp(1), hs = []; let tot = 0;
    for (let k = 2; k <= 8; k++) { if (f0 * k > 20000) break; const a = amp(k); hs.push(+(20 * Math.log10(Math.max(1e-9, a / A1))).toFixed(0)); tot += a * a; }
    senos[f0] = { h: hs, thd: +(10 * Math.log10(Math.max(1e-12, tot) / (A1 * A1))).toFixed(0) };
  }
  out.push({ senos, n: pr.n, cat: pr.cat, fu, nivel: { n1: p.n1, n2: p.n2, n3: p.n3, n4: p.n4, out: p.out }, cal, fuente,
    dl: +(r.lufs - ent.lufs).toFixed(2), pico: r.pico, dc: +r.dc.toFixed(4), nan: !!r.nan, db, otras });
}
return out;
""" % (json.dumps(presets), json.dumps(FUENTE))
open('/tmp/claude-0/jup_guion.js', 'w').write(guion)
res = subprocess.run(['node', 'pagina.mjs', '/home/claude/jp/dawning.html', '/tmp/claude-0/jup_guion.js'],
                     capture_output=True, text=True, timeout=2400)
try:
    inf = json.loads(res.stdout)
except Exception:
    print(res.stdout[-3000:], res.stderr[-2000:]); sys.exit(1)
if isinstance(inf, dict):
    print(json.dumps(inf)[:3000]); sys.exit(1)
ant = json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
ant.update({x['n']: x['nivel'] for x in inf})
json.dump(ant, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
json.dump(inf, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
for x in inf:
    print('%-23s %-9s n=%s out=%5s dl=%5s pico=%6s dc=%s %s | %s' % (x['n'], x['fu'], [x['nivel'][k] for k in ('n1', 'n2', 'n3', 'n4')], x['nivel']['out'],
          x['dl'], x['pico'], x['dc'], ' '.join('%s%+d' % (k[:3], v) for k, v in x['db'].items()),
          ' '.join('%s:%s/%s/%s%s' % (k[:2], v[0], v[1], v[2], v[3]) for k, v in x['otras'].items())))
    print('      senos: ' + '  '.join('%sHz thd%+d [%s]' % (f, v['thd'], ','.join(str(h) for h in v['h'][:4])) for f, v in x['senos'].items()))
