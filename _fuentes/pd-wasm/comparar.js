/* El Pd nuevo (con la interfaz) contra el que va en dawning.html: qué objetos
   se crean en cada uno y cómo suenan los parches de fábrica (1 s, con la
   misma entrada y el mismo azar). node comparar.js <wasm viejo> <wasm nuevo> [lib.json] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { WebAssembly, performance, Math: Object.create(Math), console, Map, Set, Uint8Array, Float32Array, DataView, BigInt, Error, String, Number, JSON, Object, Array };
let semilla = 1;
ctx.Math.random = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
vm.createContext(ctx);
for (const f of ['pd_runtime.js', 'pd_macros.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx);
const LIB = JSON.parse(fs.readFileSync(process.argv[4] || 'lib.json', 'utf8'));
const lib = new Map(Object.entries(LIB).map(([k, v]) => [k, ctx.pdUtf8(v)]));
const mods = [process.argv[2], process.argv[3]].map(f => new WebAssembly.Module(fs.readFileSync(f)));
function crear(mod, txt, o = {}) {
  const log = [];
  const files = new Map([['/p/main.pd', ctx.pdUtf8(txt)]]);
  const pd = ctx.pdCrear(mod, Object.assign({ files, lib, sr: 48000, nin: o.nin == null ? 2 : o.nin, nout: 2, print: l => log.push(l) }, o));
  for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) pd.ruta(r);
  const h = pd.abrir('/p/main.pd');
  return { pd, h, log };
}
// 1 · los objetos
const nombres = new Set();
for (const d of ['pd-else/Source/Audio', 'pd-else/Source/Control']) for (const f of fs.readdirSync(path.join(__dirname, d))) if (f.endsWith('.c')) nombres.add(f.slice(0, -2));
for (const f of fs.readdirSync(path.join(__dirname, 'oc/obj'))) { const b = f.slice(0, -2), n = b.split('__').pop(); nombres.add(n + (/^(audio|signal)__/.test(b) && !n.endsWith('~') ? '~' : '')); }
for (const n of (process.env.EXTRA || '').split(',').filter(Boolean)) nombres.add(n);
const lista = [...nombres].sort();
/* de 25 en 25; un grupo que cae, uno a uno (los que caen sin argumentos, aparte) */
const caen = [new Set(), new Set()];
const faltan = mods.map((mod, w) => {
  const f = new Set();
  const prueba = ns => {
    const txt = '#N canvas 0 0 400 400 12;\n' + ns.map((n, i) => `#X obj 10 ${10 + i * 20} ${n};`).join('\n') + '\n';
    const { log } = crear(mod, txt);
    for (let i = 1; i < log.length; i++) if (/couldn't create/.test(log[i])) f.add(log[i - 1].replace(/^verbose\(\d+\):\s*/, '').trim());
  };
  for (let i = 0; i < lista.length; i += 25) {
    const g = lista.slice(i, i + 25);
    try { prueba(g); } catch (e) { for (const n of g) { try { prueba([n]); } catch (e2) { caen[w].add(n); } } }
  }
  return f;
});
console.log('caen al crearse sin argumentos: viejo', [...caen[0]].join(' ') || '—', '· nuevo', [...caen[1]].join(' ') || '—');
console.log('objetos probados', lista.length, '· no se crean: viejo', faltan[0].size, '· nuevo', faltan[1].size);
console.log('  sólo faltan en el nuevo:', [...faltan[1]].filter(x => !faltan[0].has(x)).join(' ') || '—');
console.log('  sólo faltan en el viejo:', [...faltan[0]].filter(x => !faltan[1].has(x)).join(' ') || '—');
// 2 · los parches de fábrica
const P = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'parches', n + '.json'), 'utf8'));
const N = 48000, B = 128;
function sonar(mod, p, inst) {
  semilla = 7;
  const { pd, h, log } = crear(mod, p.pd, { nin: inst ? 0 : 2 });
  const L = new Float32Array(N), R = new Float32Array(N), a = new Float32Array(B), b = new Float32Array(B);
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const eL = new Float32Array(B), eR = new Float32Array(B);
  const notas = inst === 'kit' ? [36, 38, 42, 46, 49] : [60, 64, 67];
  for (let f = 0; f < N; f += B) {
    for (let i = 0; i < B; i++) { const g = (f + i) % 12000 < 400 ? 0.7 : 0.1; eL[i] = r() * g; eR[i] = r() * g; }
    pd.procesar([eL, eR], [a, b], B, inst ? o0 => { if (f + o0 === 0) notas.forEach(n => pd.nota(0, n, 100)); if (f + o0 === 24000) notas.forEach(n => pd.nota(0, n, 0)); } : null);
    L.set(a, f); R.set(b, f);
  }
  let q = 0; for (let i = 0; i < N; i++) q += L[i] * L[i] + R[i] * R[i];
  return { rms: Math.sqrt(q / (2 * N)), L, err: log.filter(l => /couldn't create|^error/.test(l)).length };
}
let distintos = 0, total = 0;
for (const [cual, inst] of [['parches', null], ['sintes', 'sinte'], ['baterias', 'kit']]) {
  for (const p of P(cual)) {
    total++;
    let x, y;
    try { x = sonar(mods[0], p, inst); y = sonar(mods[1], p, inst); } catch (e) { console.log('  ' + cual + ' · ' + p.n + ': CAE ' + e.message); distintos++; continue; }
    let d = 0; for (let i = 0; i < N; i++) d = Math.max(d, Math.abs(x.L[i] - y.L[i]));
    const igual = d < 1e-6;
    if (!igual || x.err !== y.err) { distintos++; console.log('  ' + cual + ' · ' + p.n + ': rms ' + x.rms.toFixed(4) + ' / ' + y.rms.toFixed(4) + ' · diferencia máx ' + d.toExponential(2) + ' · errores ' + x.err + '/' + y.err); }
  }
}
console.log('parches de fábrica: ' + total + ', distintos ' + distintos);
