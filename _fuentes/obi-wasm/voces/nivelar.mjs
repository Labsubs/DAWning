// Clasifica y nivela los patches de patches.json con el motor compilado: escribe niveladas.json.
// Uso: node nivelar.mjs [obi.wasm] — la categoría sale de la carpeta (y del número en General MIDI);
// el nivel, de la frase de prueba de la categoría: −20 LUFS (BS.1770) con el pico por debajo de −1 dBFS
// (el mayor de tres tomas, con 0,8 dB de margen).
import fs from 'fs';
const WASM = process.argv[2] || new URL('../obi.wasm', import.meta.url).pathname;
const MOD = new WebAssembly.Module(fs.readFileSync(WASM)), sr = 48000;
let x;
// Un motor recién creado, como el de un Obi que se acaba de poner: su azar empieza siempre igual.
const fresco = () => { x = new WebAssembly.Instance(MOD, {}).exports; x.__wasm_call_ctors(); x.obi_init(sr); };
fresco();
const NP = x.obi_np();
const FR = {
  Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]],
  Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
  Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]],
  Stabs: [[60,0,.25],[60,.75,.25],[63,1.5,.25],[60,2.5,.25],[67,3,.5],[60,4,.25]],
  Campanas: [[72,0,1],[79,1,1],[76,2,2]],
  'Percusión': [[48,0,.5],[55,1,.5],[60,2,.5],[43,3,1]],
  acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]],
  Teclas: [[48,0,2],[55,0,2],[64,0,2],[45,2,2],[52,2,2],[60,2,2],[64,2,2]],
  Drones: [[36,0,6],[43,0,6]],
};
const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas'].includes(c) ? FR.acorde : FR.Leads);
const DIR = { Atmospheres: 'Texturas', Basses: 'Bajos', Bells: 'Campanas', Brass: 'Metales', Drums: 'Percusión', FX: 'Experimentales',
  Guitars: 'Plucks', Keys: 'Teclas', Leads: 'Leads', Mallets: 'Campanas', Organs: 'Órganos', Pads: 'Pads', Percussion: 'Percusión',
  Plucks: 'Plucks', Soundscapes: 'Texturas', Strings: 'Cuerdas', Voices: 'Pads', Winds: 'Leads' };
function gm(n) { // familias de General MIDI, por número de programa
  if (n <= 8) return 'Teclas'; if (n <= 15) return 'Campanas'; if (n === 16) return 'Plucks';
  if (n <= 24) return 'Órganos'; if (n <= 32) return 'Plucks'; if (n <= 40) return 'Bajos';
  if (n === 46 || n === 47) return 'Plucks'; if (n === 48) return 'Percusión'; if (n <= 52) return 'Cuerdas';
  if (n <= 55) return 'Pads'; if (n === 56) return 'Stabs'; if (n <= 64) return 'Metales'; if (n <= 88) return 'Leads';
  if (n <= 96) return 'Pads'; if (n <= 104) return 'Texturas'; if (n === 110 || n === 112) return 'Leads'; if (n === 111) return 'Cuerdas';
  if (n <= 112) return 'Plucks'; if (n === 113) return 'Campanas'; if (n <= 120) return 'Percusión'; return 'Experimentales';
}
function render(v, notas) {
  x.obi_panico();
  const V = new Float32Array(x.memory.buffer, x.obi_valores(), NP); V.set(v); x.obi_aplicar(0, NP);
  x.obi_tempo(120, 0, 1);
  const spb = 0.5, ev = [];
  notas.forEach(([p, b, d], i) => { ev.push([Math.round(b * spb * sr), 1, p, 1 + i % 15]); ev.push([Math.round((b + d) * spb * sr), 0, p, 1 + i % 15]); });
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const fin = Math.max(...ev.map(e => e[0])) + 2 * sr, N = 32;
  const L = new Float32Array(fin), R = new Float32Array(fin); let k = 0;
  for (let f = 0; f < fin; f += N) {
    while (k < ev.length && ev[k][0] < f + N / 2) { const e = ev[k++]; if (e[1]) x.obi_on(e[2], 100 / 127, e[3]); else x.obi_off(e[2], e[3]); }
    x.obi_bloque(N);
    const S = new Float32Array(x.memory.buffer, x.obi_salida(), 256), m = Math.min(N, fin - f);
    L.set(S.subarray(0, m), f); R.set(S.subarray(128, 128 + m), f);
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
  const rel = Lq(g.reduce((a,b)=>a+b,0)/g.length) - 10;
  g = g.filter(q => Lq(q) > rel);
  return Lq(g.reduce((a,b)=>a+b,0)/g.length);
}
const pico = ([l, r]) => { let p = 0; for (const a of [l, r]) for (const v of a) { const q = v < 0 ? -v : v; if (q > p) p = q; } return p; };
const ps = JSON.parse(fs.readFileSync('patches.json'));
const SOLO_FRESCO = process.env.SOLO_FRESCO;
const res = SOLO_FRESCO ? JSON.parse(fs.readFileSync('niveladas.json')) : [], cuenta = {}, t0 = Date.now();
for (const o of SOLO_FRESCO ? [] : ps) {
  let cat = DIR[o.dir], n = o.n;
  if (o.dir === 'General MIDI') { const num = parseInt(o.archivo, 10); cat = gm(num); n = o.archivo.replace(/^\d+\s*/, '').replace(/\.fxp$/, '') + ' (GM)'; }
  if (n === 'Init' || n === 'Default') continue;
  // Tres tomas: la fase y la deriva de cada nota van al azar, y el pico con ellas.
  const tomas = [0, 1, 2].map(() => render(o.v, frase(cat)));
  const l = tomas.map(lufs).reduce((a, b) => a + b) / 3, p = Math.max(...tomas.map(pico));
  if (l < -40) { console.log('fuera:', n, o.dir, l.toFixed(1)); continue; }
  let g = -20 - l; const pdb = 20 * Math.log10(p || 1e-9);
  if (pdb + g > -1.8) g = -1.8 - pdb;
  g = Math.max(-24, Math.min(24, Math.round(g * 10) / 10));
  cuenta[cat] = (cuenta[cat] || 0) + 1;
  res.push({ n, cat, dir: o.dir, autor: o.autor, gan: g, lufs: +l.toFixed(1), pico: +pdb.toFixed(1), v: o.v });
}
// Segunda pasada: los que el pico limita o rozan el tope, con diez tomas; el pico, el
// noveno de diez (uno al azar puede ser una rareza), con 1,5 dB de margen.
for (const o of SOLO_FRESCO ? [] : res) {
  if (o.lufs + o.gan > -22 && o.pico + o.gan < -3) continue;
  const tomas = Array.from({ length: 10 }, () => render(o.v, frase(o.cat)));
  const l = tomas.map(lufs).reduce((a, b) => a + b) / 10, ps = tomas.map(t => 20 * Math.log10(pico(t) || 1e-9)).sort((a, b) => a - b);
  let g = Math.min(-20 - l, -1.5 - ps[8]);
  o.gan = Math.max(-24, Math.min(24, Math.round(g * 10) / 10)); o.lufs = +l.toFixed(1); o.pico = +ps[8].toFixed(1); o.dos = 1;
}
// Tercera pasada: la toma de un motor recién creado, que es la que da la primera frase en la app.
for (const o of res) {
  fresco(); const t = render(o.v, frase(o.cat)); const p = 20 * Math.log10(pico(t) || 1e-9);
  if (p + o.gan > -1.5) { o.gan = Math.round((-1.5 - p) * 10) / 10; o.fresco = 1; }
}
fresco();
fs.writeFileSync('niveladas.json', JSON.stringify(res));
console.log((Date.now() - t0) / 1000, 's', res.length, cuenta);
console.log('al tope:', res.filter(o => Math.abs(o.gan) >= 24).map(o => o.n + ' ' + o.lufs).join(' | '));
console.log('por debajo (pico limita):', res.filter(o => o.lufs + o.gan < -23).map(o => o.n + ' ' + (o.lufs + o.gan).toFixed(1)).join(' | '));
