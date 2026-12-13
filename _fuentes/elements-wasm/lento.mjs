import fs from 'fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[2])), {}).exports;
x.__wasm_call_ctors(); x.elem_init(1); x.elem_semilla(1);
const mem = x.memory.buffer, sem = new Float32Array(mem, x.elem_sem(), 5);
const P = new Float32Array(mem, x.elem_patch(0), 20), G = new Float32Array(mem, x.elem_glob(), 4);
P[9] = sem[4]; P[14] = sem[0]; P[15] = sem[1]; G[0] = 0.5; G[1] = sem[2]; G[2] = sem[3];
const ES = new Float32Array(mem, x.elem_ent_strike(), 16);
const off = +process.argv[3] || 0;
const t = []; let t0 = performance.now();
for (let b = 0; b < 2000 * 20; b++) {
  if (off) for (let i = 0; i < 16; i++) ES[i] = (i & 1) ? off : -off;
  x.elem_nota(0, 48, 0.5, b > 100 && b < 3000 ? 1 : 0, 0);
  x.elem_bloque(16);
  if (b % 2000 === 1999) { const t1 = performance.now(); t.push(Math.round(t1 - t0)); t0 = t1; }
}
console.log(t.join(' '));
