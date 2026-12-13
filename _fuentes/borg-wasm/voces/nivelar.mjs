// Nivela los registros de registros.json con el motor compilado: escribe niveladas.json (gan, en dB).
// Uso: node nivelar.mjs [borg.wasm] [rotulos_borg.js] — la frase de su categoría, −20 LUFS (BS.1770)
// con el pico por debajo de −1 dBFS; el órgano no tiene azar, una toma basta.
import fs from 'fs'; import vm from 'vm';
const WASM = process.argv[2] || new URL('../borg.wasm', import.meta.url).pathname;
const ROT = process.argv[3] || 'rotulos_borg.js';
const cx = vm.createContext({ Math, String, Object, Array, Number, isFinite, Set, Map, JSON });
vm.runInContext(fs.readFileSync(ROT, 'utf8') + '\nthis.R = { BORG_P, BORG_IDX, BORG_DEF, borgCtl, BORG_TRIM };', cx);
const { BORG_P, BORG_DEF, borgCtl, BORG_TRIM } = cx.R;
const MOD = new WebAssembly.Module(fs.readFileSync(WASM)), sr = 48000;
const FR = {
  Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]],
  Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
  Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]],
  Campanas: [[72,0,1],[79,1,1],[76,2,2]],
  acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]],
};
const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas','Experimentales'].includes(c) ? FR.acorde : FR.Leads);
function render(p, notas) {
  const x = new WebAssembly.Instance(MOD, {}).exports; x.__wasm_call_ctors(); x.borg_init(sr);
  // la construcción primero (como el worklet: una vez), luego los mandos
  let g = false;
  BORG_P.forEach(([k, cl, i]) => { if (cl !== 'g') return; const v = +p[k]; if (v === BORG_DEF[k]) return; if (k === 'xt') [5, 6, 7].forEach(j => x.borg_cfg(j, v)); else x.borg_cfg(i, v); g = true; });
  if (g) x.borg_rehacer();
  BORG_P.forEach(([k, cl]) => { if (cl === 'g' || cl === 't') return; const r = borgCtl(k, p[k], p); if (r) x.borg_ctl(r[0], r[1]); });
  x.borg_ctl(40, Math.round(Math.max(0, Math.min(1, +p.exp)) * 127));
  const man = n => { let m = Math.round(+p.man || 0); if (m === 0 && +p.dvp > 0 && n < +p.dvp) m = 2; else if (m === 0 && +p.dvi > 0 && n < +p.dvi) m = 1; return m; };
  const spb = 0.5, ev = [];
  notas.forEach(([n, b, d]) => { ev.push([Math.round(b * spb * sr), 1, n]); ev.push([Math.round((b + d) * spb * sr), 0, n]); });
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const fin = Math.max(...ev.map(e => e[0])) + 2 * sr, N = 128, L = new Float32Array(fin), R = new Float32Array(fin); let k = 0;
  for (let f = 0; f < fin; f += N) {
    while (k < ev.length && ev[k][0] < f + N / 2) { const e = ev[k++]; if (e[1]) x.borg_on(e[2], 100, man(e[2])); else x.borg_off(e[2], man(e[2])); }
    x.borg_bloque();
    const S = new Float32Array(x.memory.buffer, x.borg_salida(), 256), m = Math.min(N, fin - f);
    for (let j = 0; j < m; j++) { L[f + j] = S[j] * BORG_TRIM; R[f + j] = S[128 + j] * BORG_TRIM; }
  }
  return [L, R];
}
function bq(x, b, a) { const y = new Float64Array(x.length); let x1=0,x2=0,y1=0,y2=0; for (let i=0;i<x.length;i++){const v=x[i]; const o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2=x1;x1=v;y2=y1;y1=o;y[i]=o;} return y; }
const kw = m => bq(bq(m, [1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585]), [1,-2,1],[1,-1.99004745483398,0.99007225036621]);
function lufs([l, r]) {
  const a = kw(l), b = kw(r), B = 0.4*sr, H = 0.1*sr, z = [];
  for (let s = 0; s + B <= a.length; s += H) { let e = 0; for (let i = s; i < s + B; i++) e += a[i]*a[i] + b[i]*b[i]; z.push(e / B); }
  const Lq = q => -0.691 + 10*Math.log10(q);
  let g = z.filter(q => Lq(q) > -70); if (!g.length) return -99;
  const rel = Lq(g.reduce((a,b)=>a+b,0)/g.length) - 10; g = g.filter(q => Lq(q) > rel);
  return Lq(g.reduce((a,b)=>a+b,0)/g.length);
}
const pico = ([l, r]) => { let p = 0; for (const a of [l, r]) for (const v of a) { const q = v < 0 ? -v : v; if (q > p) p = q; } return p; };
const regs = JSON.parse(fs.readFileSync('registros.json')), res = [], t0 = Date.now();
for (const o of regs) {
  const p = Object.assign({}, BORG_DEF, o.p), out = render(p, frase(o.cat));
  const l = lufs(out), pdb = 20 * Math.log10(pico(out) || 1e-9);
  let g = -20 - l; if (pdb + g > -1.5) g = -1.5 - pdb;
  g = Math.max(-24, Math.min(24, Math.round(g * 10) / 10));
  res.push(Object.assign({}, o, { gan: g, lufs: +l.toFixed(1), pico: +pdb.toFixed(1) }));
}
fs.writeFileSync('niveladas.json', JSON.stringify(res));
console.log((Date.now() - t0) / 1000, 's', res.length);
console.log('al tope:', res.filter(o => Math.abs(o.gan) >= 24).map(o => o.n).join(' | '));
console.log('gan:', Math.min(...res.map(o => o.gan)), '…', Math.max(...res.map(o => o.gan)));
console.log('por debajo (pico limita):', res.filter(o => o.lufs + o.gan < -23).map(o => o.n + ' ' + (o.lufs + o.gan).toFixed(1)).join(' | '));
