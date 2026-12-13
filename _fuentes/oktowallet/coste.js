const { WS, F, SR, cargar } = require('./banco.js');
const C = process.env.REF ? F(WS) : cargar().G.__C;
const { performance } = require('perf_hooks');
for (const nm of ['A · Warm Pad', 'B · Theatre Organ', 'AB · Glass Choir', 'A · Phase Drift Pad', 'A · Wave Morph Pad']) {
  const pr = WS.PRESETS.find(p => p.name === nm); const p = Float64Array.from(pr.values);
  for (let w = 0; w < 3; w++) C.buildTables(p, true);
  const g = C.buildTablesG ? C.buildTablesG(p) : (function*(){ yield; return C.buildTables(p, true); })(); let mx = 0, n = 0, t0 = performance.now(), r;
  do { const a = performance.now(); r = g.next(); const d = performance.now() - a; if (d > mx) mx = d; n++; } while (!r.done);
  const tot = performance.now() - t0;
  // render 8 voices 2 s
  const e = new C.Engine(SR); pr.values.forEach((v, i) => e.setParam(i, v)); e.setTables(C.buildTables(e.p, true));
  for (let k = 0; k < 8; k++) e.noteOn(48 + k * 3, 0.8);
  const L = new Float32Array(128), R = new Float32Array(128); const nb = Math.round(SR * 2 / 128);
  const t1 = performance.now(); for (let b = 0; b < nb; b++) e.process(L, R, 128); const rt = performance.now() - t1;
  console.log(nm.padEnd(22), 'capas', n, 'total', tot.toFixed(1), 'ms, peor capa', mx.toFixed(2), 'ms · 8 voces 2 s:', rt.toFixed(0), 'ms =', (rt / 2000 * 100).toFixed(1), '% de un núcleo');
}
