// Nivela los 253 presets: el volumen (vol, dB) que deja cada uno a −20 LUFS en la frase de su categoría, pico ≤ −1,2 dBFS.
const { cargar, WS } = require('./banco.js');
const { lista } = require('./presets.js');
const { G, K } = cargar();
const sr = 48000;
const FR = {
  Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]],
  Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
  Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]],
  Stabs: [[60,0,.25],[60,.75,.25],[63,1.5,.25],[60,2.5,.25],[67,3,.5],[60,4,.25]],
  Campanas: [[72,0,1],[79,1,1],[76,2,2]],
  'Percusión': [[48,0,.5],[55,1,.5],[60,2,.5],[43,3,1]],
  acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]],
  Teclas: [[48,0,2],[55,0,2],[64,0,2],[45,2,2],[52,2,2],[60,2,2],[64,2,2]],
};
const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas','Drones'].includes(c) ? FR.acorde : FR.Leads);
function render(o, notas) {
  G.currentFrame = 0;
  const P = new K();
  for (const p of WS.PARAMS) P.port.onmessage({ data: { t: 'p', k: p.key, v: o.v[p.key] !== undefined ? o.v[p.key] : p.def } });
  const spb = 0.5, ev = [];
  notas.forEach(([p, b, d], i) => { ev.push({ t: 'on', f: Math.round(b * spb * sr), p, v: 100, id: 'n' + i }); ev.push({ t: 'off', f: Math.round((b + d) * spb * sr), id: 'n' + i }); });
  ev.forEach(m => P.port.onmessage({ data: m }));
  const fin = Math.max(...ev.map(e => e.f)) + 3 * sr, B = 128;
  const L = new Float32Array(fin + B), R = new Float32Array(fin + B);
  for (let f = 0; f < fin; f += B) { G.currentFrame = f; P.process([], [[L.subarray(f, f + B), R.subarray(f, f + B)]]); }
  return [L.subarray(0, fin), R.subarray(0, fin)];
}
function bq(x, b, a) { const y = new Float64Array(x.length); let x1=0,x2=0,y1=0,y2=0; for (let i=0;i<x.length;i++){const v=x[i]; const o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2=x1;x1=v;y2=y1;y1=o;y[i]=o;} return y; }
const kw = m => bq(bq(m, [1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585]), [1,-2,1],[1,-1.99004745483398,0.99007225036621]);
function lufs([l, r]) {
  const a = kw(l), b = kw(r), B = 0.4*sr, H = 0.1*sr, z = [];
  for (let s = 0; s + B <= a.length; s += H) { let e = 0; for (let i = s; i < s + B; i++) e += a[i]*a[i] + b[i]*b[i]; z.push(e / B); }
  const Lq = q => -0.691 + 10*Math.log10(q);
  let g = z.filter(q => Lq(q) > -70); if (!g.length) return -99;
  const rel = Lq(g.reduce((x,y)=>x+y,0)/g.length) - 10;
  g = g.filter(q => Lq(q) > rel);
  return Lq(g.reduce((x,y)=>x+y,0)/g.length);
}
const pico = ([l, r]) => { let p = 0; for (let i = 0; i < l.length; i++) { const q = Math.max(Math.abs(l[i]), Math.abs(r[i])); if (q > p) p = q; } return p; };
const res = []; const t0 = Date.now();
for (const o of lista) {
  const out = render(o, frase(o.c));
  const l = lufs(out), pdb = 20 * Math.log10(pico(out) || 1e-9);
  let g = -20 - l; if (pdb + g > -1.2) g = -1.2 - pdb;
  g = Math.max(-24, Math.min(24, Math.round(g * 10) / 10));
  res.push({ n: o.n, c: o.c, vol: g, lufs: +l.toFixed(1), pico: +pdb.toFixed(1) });
}
require('fs').writeFileSync('niveles.json', JSON.stringify(res, null, 0));
console.log((Date.now() - t0) / 1000, 's');
console.log('fuera de rango:', res.filter(o => Math.abs(o.vol) >= 24 || o.lufs < -60).map(o => o.n + ' ' + o.lufs).join(' | '));
console.log('por debajo:', res.filter(o => o.lufs + o.vol < -23).map(o => o.n + ' ' + (o.lufs + o.vol).toFixed(1)).join(' | '));
