// El wasm con el mismo guion, a pelo, como lo llamará el worklet (una voz).
import fs from 'fs';
const [, , wasmP, guionP, salP, serie, al] = process.argv;
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(wasmP)), {}).exports;
x.__wasm_call_ctors();
x.elem_init(+al); x.elem_semilla(+serie); if (process.env.SINRUIDO) x.elem_puerta_ruido(0);
const mem = () => x.memory.buffer;
const sem = new Float32Array(mem(), x.elem_sem(), 5);
const P = new Float32Array(mem(), x.elem_patch(0), 20), G = new Float32Array(mem(), x.elem_glob(), 4);
const fija = [[14, 0], [15, 1], [16, 2], [17, 3], [9, 4]];
const base = new Float32Array(20);
for (let i = 0; i < 20; i++) base[i] = P[i];
for (const [i, s] of fija) base[i] = sem[s];
const g = new Float32Array(fs.readFileSync(guionP).buffer.slice(0));
const K = 58, nb = g.length / K, o = new Float32Array(nb * 32);
const M = new Float32Array(mem(), x.elem_main(), 16), A = new Float32Array(mem(), x.elem_aux(), 16);
const EB = new Float32Array(mem(), x.elem_ent_blow(), 16), ES = new Float32Array(mem(), x.elem_ent_strike(), 16);
for (let b = 0; b < nb; b++) {
  const r = g.subarray(b * K, b * K + K);
  x.elem_modelo(r[5] > .5 ? 3 : r[4]);
  for (let i = 0; i < 20; i++) { const v = r[6 + i]; if (v === v) base[i] = v; P[i] = base[i]; }
  G[0] = base[18]; G[1] = base[16]; G[2] = base[17];
  for (let i = 0; i < 16; i++) { ES[i] = r[26 + i]; EB[i] = r[42 + i]; }
  x.elem_nota(0, r[1], r[2], r[0] > .5 ? 1 : 0, r[3]);
  x.elem_bloque(16);
  for (let i = 0; i < 16; i++) { o[b * 32 + 2 * i] = A[i]; o[b * 32 + 2 * i + 1] = M[i]; }
}
fs.writeFileSync(salP, Buffer.from(o.buffer));
