// node probar_conv.js _mac/motor/grafo.js salida.bin — rendimiento B4: convoluciona con IR largas y varios bloques;
// correrlo con DAWNING_CONV_JS=1 y sin él: las dos salidas tienen que tener el mismo md5.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.argv[2], 'utf8').replace('G.Grafo = Grafo;', 'G.Grafo = Grafo; G.__Conv = Convolucion;');
const tmp = path.join(path.dirname(process.argv[2]), '_pconv_tmp.js'); fs.writeFileSync(tmp, src);
const { __Conv } = require(tmp); fs.unlinkSync(tmp);
let s = 7; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
const out = []; let ms = 0;
for (const [L, B] of [[3000, 128], [48000 * 2, 128], [48000, 64], [20000, 512], [100000, 256], [5000, 2048]]) {
  const h = new Float32Array(L); for (let i = 0; i < L; i++) h[i] = r() * Math.exp(-i / (L / 4));
  const C = new __Conv(h, B, 0.3), N = B * Math.ceil(48000 * 3 / B), y = new Float32Array(N);
  const x = new Float32Array(B), yb = new Float32Array(B);
  for (let o = 0; o < N; o += B) { for (let i = 0; i < B; i++) x[i] = (o + i) % 20000 < 9000 ? r() * 0.5 : 0; const t = performance.now(); C.procesar(x, yb); ms += performance.now() - t; y.set(yb, o); }
  out.push(y);
}
fs.writeFileSync(process.argv[3], Buffer.concat(out.map(a => Buffer.from(a.buffer))));
console.log((process.env.DAWNING_CONV_JS === '1' ? 'JS  ' : 'wasm') + ' ' + ms.toFixed(0) + ' ms');
