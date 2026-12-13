// Un guion de bloques: lo mismo para el oráculo y para el wasm.
import fs from 'fs';
const K = 26 + 32, B = Math.round(32000 * (+process.argv[3] || 6) / 16);
const g = new Float32Array(B * K);
let st = 1; const rnd = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296;
const caso = +process.argv[4] || 0;
let patch = [1, 0, .5, 0, .5, .5, .8, .5, .5, NaN, .2, .5, .25, .3, NaN, NaN, NaN, NaN, .5, 0];
let modelo = 0, egg = 0, nota = 48, gate = 0, fuerza = .8;
for (let b = 0; b < B; b++) {
  const t = b * 16 / 32000;
  if (b % 2000 === 100) { gate = 1; nota = 36 + Math.floor(rnd() * 36); fuerza = .3 + .7 * rnd(); }
  if (b % 2000 === 1400) gate = 0;
  if (b % 3000 === 0 && b) {      // cambia el timbre entero
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13]) patch[i] = rnd();
    patch[18] = rnd() * (caso === 2 ? 2 : 1.2);
    if (caso >= 1) { modelo = Math.floor(rnd() * 3); egg = caso === 3 && rnd() < .4 ? 1 : 0; }
  }
  const r = g.subarray(b * K, b * K + K);
  r[0] = gate; r[1] = nota; r[2] = fuerza; r[3] = Math.sin(t * 3) * (caso ? 0.7 : 0); r[4] = modelo; r[5] = egg;
  for (let i = 0; i < 20; i++) r[6 + i] = patch[i];
  if (caso === 4) for (let i = 0; i < 16; i++) { r[26 + i] = (rnd() * 2 - 1) * (t % 1 < .05 ? .8 : 0); r[42 + i] = 0.1 * Math.sin((b * 16 + i) * 0.03); }
}
fs.writeFileSync(process.argv[2], Buffer.from(g.buffer));
