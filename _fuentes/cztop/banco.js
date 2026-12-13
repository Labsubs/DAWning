// Banco: corre cztop-proc en node. uso: require('./banco.js').render(tono144, notas, seg, sr, ajustes)
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', '_parches', 'cztop', 'motor.js'), 'utf8');
function cargar(sr) {
  const G = { sampleRate: sr, currentFrame: 0, procs: {} };
  /* Lo que el worklet de DAWning tiene de las matrices: aquí, sin matriz. */
  const SHIM = 'const RV_RANURAS = 8, MTX_LFOS_123 = [1, 2, 3];'
    + 'function mtxMultEmpezar(o) { o.mult = []; o.lvs = new Float64Array(9); o.c1 = o.c2 = o.c3 = 0; }'
    + 'function mtxMultRuta(o, p, k, s) { return s; } function mtxMultValores() {}'
    + 'function hoLfo(ph) { return Math.sin(2 * Math.PI * ph); } function hoDiv() { return 1; }\n';
  const f = new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'currentFrame', SHIM + SRC + '\nreturn CztopProcessor;');
  class AWP { constructor() { this.port = { onmessage: null, postMessage() {} }; } }
  return f(AWP, () => {}, sr, 0);
}
function render(tono, notas, seg, sr = 48000, aj = {}) {
  const C = cargar(sr), p = new C();
  const env = m => p.port.onmessage({ data: m });
  env({ t: 'patch', v: Uint8Array.from(tono) });
  for (const k in aj) env({ t: 'set', k, v: aj[k] });
  if (aj.vol !== undefined) env({ t: 'vol', v: Math.pow(10, aj.vol / 20) });
  let n = 0;
  for (const [t, nota, vel, d] of notas) { const id = 'n' + (++n); env({ t: 'on', f: Math.round(t * sr), p: nota, v: vel, id }); env({ t: 'off', f: Math.round((t + d) * sr), id }); }
  const N = Math.round(seg * sr), L = new Float32Array(N), B = 128;
  const oL = new Float32Array(B), oR = new Float32Array(B);
  for (let i = 0; i < N; i += B) { p.process([], [[oL, oR]]); L.set(oL.subarray(0, Math.min(B, N - i)), i); }
  return L;
}
module.exports = { render };
