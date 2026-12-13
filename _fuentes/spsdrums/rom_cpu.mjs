// CPU de la familia ROM (sin vm, como e12_cpu.mjs): una voz de cada caso y luego
// DIECISÉIS voces solapadas sonando a la vez (lo que pide el hilo de audio), con los
// golpes que más cuestan: PTCH 127 (4 muestras de origen por muestra de salida), BRR,
// redisparo sin fin, al revés, con bucle. Las muestras salen de la ROM con el
// extractor y viven sólo en memoria.
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ex = require('/home/claude/e12/uw_extraer.js');
const r = ex(new Uint8Array(fs.readFileSync(process.env.SPS_ROM || '/root/.claude/uploads/f8afec02-f447-5837-8739-9b48801d712f/1410c1a8-elektron_sps1-1uw_os1.63.bin')));
const src = ['fmd_sin.js', 'nucleo.js', 'maq_rom.js'].map(f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n') + '\n;return { SPS_DSP, SpsVoz, SPS_UW };';
const S = new Function(src)();
for (const id in r.muestras) S.SPS_UW.set(id, r.muestras[id]);
const SR = +(process.env.SR || 48000), N = 10 * SR, buf = new Float32Array(128);
const casos = [
  ['ROM-01', [64, 127, 127, 0, 0, 127, 127, 16]],    // 44,1 kHz, redisparo sin fin
  ['ROM-01', [127, 127, 127, 96, 0, 127, 127, 16]],  // PTCH 127 + BRR
  ['ROM-20', [64, 127, 127, 0, 0, 127, 0, 64]],      // bucle
  ['ROM-26', [100, 127, 127, 64, 0, 127, 0, 64]],    // bucle, PTCH alto, BRR
  ['ROM-32', [0, 127, 127, 0, 127, 0, 127, 32]],     // 11 kHz al revés, PTCH 0
  ['ROM-17', [64, 127, 127, 0, 0, 127, 127, 64]],
];
function medir(voces) {
  const vs = voces.map((c, i) => ({ v: new S.SpsVoz(i), M: S.SPS_DSP[c[0]], p: new Float64Array(c[1]) }));
  for (const x of vs) x.M.disparar(x.v, x.p, SR);
  const t0 = process.hrtime.bigint();
  for (let a = 0; a < N; a += 128) for (const x of vs) { if (!x.v.vivo) x.M.disparar(x.v, x.p, SR); x.M.bloque(x.v, x.p, buf, 0, 128, SR); }
  return N / SR / (Number(process.hrtime.bigint() - t0) / 1e9);
}
for (const c of casos) { medir([c]); console.log(c[0].padEnd(7), 'p=' + c[1].join(','), '×' + Math.round(medir([c])), 'tiempo real (una voz)'); }
const dieciseis = []; for (let i = 0; i < 16; i++) dieciseis.push(casos[i % casos.length]);
medir(dieciseis);
const x = medir(dieciseis);
console.log(`16 voces a la vez (${SR} Hz): ×${x.toFixed(1)} tiempo real`);
