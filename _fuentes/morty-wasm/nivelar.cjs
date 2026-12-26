/* Los sonidos de fábrica de Morty: lee `sonidos.tsv` (los cien de Matrix-6000),
   toca con cada uno la frase de su categoría, calcula el volumen que lo deja a
   −20 LUFS sin pasar de −1,5 dBFS de pico y escribe `datos/presets/mty-fab.js`.
   Uso: node nivelar.cjs [salida]. Hay que pasarlo otra vez si cambia el motor. */
const fs = require('fs'), path = require('path');
const SR = 48000, GAN = 2;                                    // MTY_GAN, en src/worklet/morty.js
const CATS = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'];
/* La categoría de cada uno, por cómo suena y no por cómo se llama. */
const LETRA = { B: 0, L: 1, P: 2, T: 3, O: 4, M: 5, C: 6, K: 7, S: 8, G: 9, D: 10, X: 11, E: 13 };
const CAT = 'MCBTBLTSGL' + 'BPMPLSBGXG' + 'PTBGBLMLGM' + 'KSLKCXCKLT' + 'LKTGXXPODP' + 'PCXOLGXLXE' + 'KPPPCXDGGK' + 'LPDMXGSBTT' + 'TSDKMCGKCX' + 'MGLKKLDGEX';
const FR = { Bajos: [[36, 0, .75], [36, 1, .5], [43, 1.5, .5], [36, 2, .75], [48, 3, .25], [46, 3.5, .5], [36, 4, 2]], Leads: [[60, 0, .5], [63, .5, .5], [67, 1, 1], [70, 2, .5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, .25], [64, .5, .25], [67, 1, .25], [72, 1.5, .25], [67, 2, .25], [64, 2.5, .25], [60, 3, 1]], Stabs: [[60, 0, .25], [60, .75, .25], [63, 1.5, .25], [60, 2.5, .25], [67, 3, .5], [60, 4, .25]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]], 'Percusión': [[48, 0, .5], [55, 1, .5], [60, 2, .5], [43, 3, 1]], acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Teclas: [[48, 0, 2], [55, 0, 2], [64, 0, 2], [45, 2, 2], [52, 2, 2], [60, 2, 2], [64, 2, 2]] };
const frase = c => FR[c] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(c) ? FR.acorde : FR.Leads);
const bq = (x, b, a) => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], o = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; } return y; };
const lufs = L => {
  const a = bq(bq(L, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]), [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]);
  const z = [], Lq = q => -0.691 + 10 * Math.log10(q), med = l => l.reduce((p, q) => p + q, 0) / l.length;
  for (let s = 0; s + 19200 <= a.length; s += 4800) { let e = 0; for (let i = s; i < s + 19200; i++) e += 2 * a[i] * a[i]; z.push(e / 19200); }
  let g = z.filter(q => Lq(q) > -70); if (!g.length) return -99;
  const rel = Lq(med(g)) - 10; g = g.filter(q => Lq(q) > rel);
  return Lq(med(g));
};
const mod = new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'morty.wasm')));
const son = fs.readFileSync(path.join(__dirname, 'sonidos.tsv'), 'utf8').split('\n').filter(l => /^\d/.test(l)).slice(0, 100).map(l => l.split('\t'));
/* `sonidos.tsv` guarda los campos apretados, bit a bit: las tablas que dicen dónde va cada uno son las del motor. */
const tablas = fs.readFileSync(path.join(__dirname, 'src/os_tables.c'), 'utf8');
const tabla = n => tablas.match(new RegExp(n + '\\[[^\\]]*\\]\\s*=\\s*\\{([^}]*)\\}'))[1].replace(/OS_NOT_STORED/g, '65535').split(',').map(q => q.trim()).filter(Boolean).map(Number);
const BITS = tabla('OS_FIELD_BITS'), SITIO = tabla('OS_FIELD_AT');
function desempaqueta(hex) {
  const r = Buffer.from(hex.trim(), 'hex'), o = []; let k = 0;
  for (const b of BITS) {
    const n = Math.abs(b); let v = 0;
    for (let i = 0; i < n; i++, k++) { const a = SITIO[k]; if (a !== 65535) v |= (r[a >> 3] >> (a & 7) & 1) << i; }
    if (b < 0 && v >> (n - 1)) v -= 1 << n;
    o.push(v);
  }
  for (let i = 96; i < 126; i += 3) if (o[i] && !o[i + 2]) o[i + 2] = 32;      // el destino 32 no cabe en cinco bits
  return o;
}
const filas = [], bytes = [];
son.forEach(([num, nombre, hex], i) => {
  const v = desempaqueta(hex), cat = CATS[LETRA[CAT[i]]], fr = frase(cat), fin = Math.max(...fr.map(([, b, d]) => b + d)) * 0.5 + 2;
  const x = new WebAssembly.Instance(mod, {}).exports; x.mty_init(SR);
  const S = new Float32Array(x.memory.buffer, x.mty_salida(), 64), n = Math.floor(fin * SR / 32), L = new Float32Array(n * 32);
  v.forEach((b, k) => x.mty_poner(k, b));
  const ev = fr.flatMap(([p, b, d], k) => [[b * .5, 1, k + 1, p], [(b + d) * .5, 0, k + 1, p]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let e = 0, pk = 0;
  for (let q = 0; q < n; q++) {
    while (e < ev.length && ev[e][0] * SR < q * 32 + 16) { const [, on, id, p] = ev[e++]; if (on) x.mty_on(id, p, 100); else x.mty_off(id, 64); }
    x.mty_bloque();
    for (let j = 0; j < 32; j++) { const y = S[j] * GAN; L[q * 32 + j] = y; pk = Math.max(pk, Math.abs(y)); }
  }
  const l = lufs(L), pkdb = 20 * Math.log10(pk || 1e-9);
  const vol = Math.max(-24, Math.min(24, Math.round(Math.min(-20 - l, -1.5 - pkdb) * 10) / 10));
  filas.push([LETRA[CAT[i]], Math.round(vol * 10)].join()); bytes.push(...v.map(b => b & 255));
  console.log(num, nombre.padEnd(9), cat.padEnd(15), 'LUFS', l.toFixed(1), 'pico', pkdb.toFixed(1), '→', vol);
});
const b64 = Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
fs.writeFileSync(process.argv[2] || path.join(__dirname, '../../datos/presets/mty-fab.js'),
  `/* Los cien sonidos de Matrix-6000 (Conte Audio Lab, GPL-3.0): categoría y volumen en décimas de dB, nombre y los
   126 bytes de cada uno. Lo escribe \`_fuentes/morty-wasm/nivelar.cjs\`. */\n`
  + `MORTY.fab = {\n  i: '${filas.join(';')}',\n  n: '${son.map(s => s[1].trim()).join(',')}',\n  b: '${b64}'\n};\n`);
