/* MARS Y RAIDS EN WEBASSEMBLY contra su JavaScript (rendimiento B2, 9-dic-2026,
   `claude/plan-rendimiento.md`). Saca de dawning.html el código de Warps, Mars
   y el descodificador base64, y corre `MarpsProcessor` dos veces —con el
   módulo («Warps en WebAssembly») y con `DAWNING_WP_JS`, sólo el JavaScript—
   con las mismas entradas y los mismos mandos: compara muestra a muestra y
   mide. Raids, el resto de Mars y los bloques de otros tamaños los cubre
   `probar_cuanto.mjs … solo=marps,raids antes=<html sin el módulo>`.
   node probar_marps_wasm.mjs <dawning.html> [marps.wasm: comprueba que el html lleva éste] [segundos] */
import fs from 'fs';
const HTML = fs.readFileSync(process.argv[2], 'utf8');
const SEG = +(process.argv[4] || 4), SR = 48000, B = 128, N = Math.round(SEG * SR / B) * B;
if (process.argv[3]) {
  const b64 = fs.readFileSync(process.argv[3]).toString('base64url');
  const m = HTML.match(/const WP_WASM_B64 = '([A-Za-z0-9_-]*)';/);
  if (!m || m[1] !== b64) { console.log('EL HTML NO LLEVA ESTE .wasm: python3 _parches/rendimiento/b2_wasm.py dawning.html ' + process.argv[3]); process.exit(1); }
}
const corte = (a, b) => { const i = HTML.indexOf(a), j = HTML.indexOf(b, i); if (i < 0 || j < 0) throw new Error('no está: ' + a); return HTML.slice(i, j); };
const src = corte('const WP_LAT = ', ';') + ';\n' + corte('function b64urlBytes(', '\nconst RD_WT') + '\n'
  + corte('const WP_OS = 6;', "registerProcessor('marps-proc', MarpsProcessor);");
/* En el ámbito global de verdad, como el motor (un eval indirecto en su hilo):
   en un vm cada lectura de `sampleRate` pasa por un interceptor y el
   JavaScript sale más lento de lo que es. Una función por pasada, para que cada
   una compile (o no) su módulo. */
globalThis.sampleRate = SR;
globalThis.AudioWorkletProcessor = class { constructor() { this.port = { onmessage: null, postMessage() { } }; } };
/* El módulo se compila (o no) con el primer procesador: se crea uno ya. */
const cargar = soloJS => { globalThis.DAWNING_WP_JS = soloJS; const C = (0, eval)('(function () {\n' + src + '\nreturn MarpsProcessor;\n})()'); new C(); globalThis.DAWNING_WP_JS = false; return C; };
const Wasm = cargar(false), JS = cargar(true);
if (!new Wasm().w) { console.log('EL MÓDULO NO SE CARGA: Mars se queda en JavaScript'); process.exit(1); }
if (new JS().w) { console.log('DAWNING_WP_JS no apaga el módulo'); process.exit(1); }
let s = 99; const ruido = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
const ent = [new Float32Array(N), new Float32Array(N)], car = [new Float32Array(N), new Float32Array(N)];
for (let i = 0; i < N; i++) { const a = (i % 12000) < 300 ? 0.8 : 0.12; ent[0][i] = ruido() * a + 0.3 * Math.sin(i * 0.031); ent[1][i] = ruido() * a + 0.3 * Math.sin(i * 0.029); car[0][i] = 0.5 * Math.sin(i * 0.011); car[1][i] = 0.5 * Math.sin(i * 0.013); }
function correr(C, mandos, conExt, mono, blq = B) {
  const P = new C();
  for (const [k, v] of Object.entries(mandos)) P.port.onmessage({ data: { t: 'p', k, v } });
  const out = [new Float32Array(N), new Float32Array(N)]; let ms = 0;
  for (let f0 = 0; f0 < N; f0 += blq) {
    const ins = [mono ? [ent[0].subarray(f0, f0 + blq)] : [ent[0].subarray(f0, f0 + blq), ent[1].subarray(f0, f0 + blq)]];
    if (conExt) ins.push(conExt === 1 ? [car[0].subarray(f0, f0 + blq)] : [car[0].subarray(f0, f0 + blq), car[1].subarray(f0, f0 + blq)]);
    const o = [new Float32Array(blq), new Float32Array(blq)];
    const t = performance.now(); P.process(ins, [o]); ms += performance.now() - t;
    out[0].set(o[0], f0); out[1].set(o[1], f0);
  }
  return { out, pc: ms / (N / SR * 1000) * 100 };
}
const casos = [['fábrica', {}], ['fundido', { alg: 0.02, tim: 0.3 }], ['plegador', { alg: 0.2, tim: 0.7 }], ['anillo analógico', { alg: 2 / 6 }],
  ['XOR', { alg: 4 / 6 + 0.05 }], ['comparador', { alg: 5 / 6 - 0.01, tim: 0.8 }], ['vocoder', { alg: 1 }], ['medio vocoder', { alg: 0.92 }],
  ['triangular a otro tono', { shape: 1, freq: 330, fine: 30 }], ['sierra, sigue el tono', { shape: 2, follow: 1 }], ['cuadrada, mezcla y salida', { shape: 3, mix: 0.4, out: -6, lvl1: 0.9, lvl2: 0.2 }],
  ['portadora externa', {}, 2], ['portadora externa mono', { alg: 0.5 }, 1], ['entrada mono', { alg: 0.6 }, 0, true], ['bloques de 6000', { alg: 0.45 }, 0, false, 6000]];
let malos = 0; const tj = [], tw = [];
for (const [nom, m, ext, mono, blq] of casos) {
  const J = correr(JS, m, ext, mono, blq), W = correr(Wasm, m, ext, mono, blq);
  let d = 0, en = -1, pk = 0; for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) { const x = Math.abs(J.out[c][i] - W.out[c][i]); if (x > d || (x !== x && d === d)) { d = x !== x ? NaN : x; if (en < 0) en = i; } pk = Math.max(pk, Math.abs(J.out[c][i])); }
  if (d !== 0) malos++; tj.push(J.pc); tw.push(W.pc);
  console.log((d === 0 ? 'IGUAL ' : 'DIF   ') + nom.padEnd(28) + ' JS ' + J.pc.toFixed(1).padStart(5) + ' %  wasm ' + W.pc.toFixed(1).padStart(5) + ' %  ×' + (J.pc / W.pc).toFixed(2) + (d !== 0 ? '  dif máx ' + d.toExponential(2) + ' (pico ' + pk.toFixed(2) + ', desde la muestra ' + en + ')' : ''));
}
const sum = a => a.reduce((x, y) => x + y, 0);
console.log('en total: JS ' + sum(tj).toFixed(0) + ' · wasm ' + sum(tw).toFixed(0) + ' · ×' + (sum(tj) / sum(tw)).toFixed(2) + ' · ' + (malos ? malos + ' casos con diferencias' : 'iguales bit a bit en todos'));
process.exit(malos ? 1 : 0);
