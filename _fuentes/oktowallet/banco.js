// Banco: el procesador de Oktowallet contra el motor original, muestra a muestra.
const fs = require('fs'), path = require('path');
const REF = process.env.WSV || (__dirname + '/wsv');   // el clon de luginf/Free-Wavelet-Synthesizer-VST
const WS = require(REF + '/web/js/spec.js'), F = require(REF + '/web/js/core.js');
const SR = +(process.env.SR || 48000);
let CARGADO = null;
function cargar() {
  if (CARGADO) return CARGADO;
  const src = fs.readFileSync(__dirname + '/mpe.js', 'utf8') + fs.readFileSync(process.env.MOTOR || (__dirname + '/../../_parches/oktowallet/motor.js'), 'utf8') + ';globalThis.__C = okwNucleo(OKW_SPEC);';
  let K = null;
  globalThis.sampleRate = SR; globalThis.currentFrame = 0;
  globalThis.registerProcessor = (n, C) => { K = C; };
  globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {} }; } };
  (0, eval)(src);
  return (CARGADO = { G: globalThis, K });
}
module.exports = { cargar, WS, F, SR };
if (require.main === module) {
  const { G, K } = cargar();
  const C = F(WS);
  const presets = WS.PRESETS;
  const sel = process.argv[2] ? presets.filter(p => p.name.includes(process.argv[2])) : presets;
  let peor = 0, n = 0;
  for (const pr of sel) {
    // la referencia
    const e = new C.Engine(SR);
    pr.values.forEach((v, i) => e.setParam(i, v));
    e.setTables(C.buildTables(e.p, true));
    // el nuestro
    G.currentFrame = 0;
    const P = new K();
    pr.values.forEach((v, i) => P.port.onmessage({ data: { t: 'p', k: WS.PARAMS[i].key, v } }));
    const B = 128, nb = Math.round(SR * 2.5 / B);
    const ev = [[0, 'on', 60, 100], [Math.round(SR * 0.3), 'on', 64, 90], [Math.round(SR * 0.5), 'on', 67, 110], [Math.round(SR * 1.5), 'off', 60], [Math.round(SR * 1.5), 'off', 64], [Math.round(SR * 1.5), 'off', 67]];
    for (const x of ev) P.port.onmessage({ data: x[1] === 'on' ? { t: 'on', f: x[0], p: x[2], v: x[3], id: 'n' + x[2] } : { t: 'off', f: x[0], id: 'n' + x[2] } });
    const rL = new Float32Array(B), rR = new Float32Array(B), oL = new Float32Array(B), oR = new Float32Array(B);
    let dif = 0, k = 0, rms = 0;
    for (let b = 0; b < nb; b++) {
      const f0 = b * B; let pos = 0;
      while (k < ev.length && ev[k][0] < f0 + B) {
        const o = ev[k][0] - f0;
        if (o > pos) { e.process(rL.subarray(pos, o), rR.subarray(pos, o), o - pos); pos = o; }
        if (ev[k][1] === 'on') e.noteOn(ev[k][2], ev[k][3] / 127); else e.noteOff(ev[k][2]);
        k++;
      }
      if (pos < B) e.process(rL.subarray(pos), rR.subarray(pos), B - pos);
      G.currentFrame = f0;
      P.process([], [[oL, oR]]);
      for (let i = 0; i < B; i++) { dif = Math.max(dif, Math.abs(rL[i] - oL[i]), Math.abs(rR[i] - oR[i])); rms += rL[i] * rL[i]; }
    }
    n++; if (dif > peor) peor = dif;
    if (dif > 0 || sel.length < 5) console.log(pr.name.padEnd(34), 'dif', dif.toExponential(2), 'rms', Math.sqrt(rms / nb / B).toFixed(4));
  }
  console.log(n, 'presets, peor diferencia', peor);
}
