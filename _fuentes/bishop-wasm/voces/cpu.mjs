import fs from 'fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(new URL('../bishop.wasm', import.meta.url))), {}).exports;
x.__wasm_call_ctors(); x.bsh_init(48000); const N = x.bsh_n();
const r = JSON.parse(fs.readFileSync('niveladas.json'));
let peor = 0;
for (const o of r.filter((_, i) => i % 50 === 0)) {
  x.bsh_panico(); new Uint8Array(x.memory.buffer, x.bsh_patch(), 156).set(o.v); x.bsh_aplicar();
  for (let k = 0; k < 16; k++) x.bsh_on(40 + k * 3, 100, k + 1);
  const t0 = performance.now(); for (let b = 0; b < 48000 * 5 / N; b++) x.bsh_bloque(); const ms = performance.now() - t0;
  peor = Math.max(peor, ms / 5000 * 100);
}
console.log('16 voces, peor caso: ' + peor.toFixed(2) + ' % de un núcleo');
