// medir.mjs · T30, correlación y llegada de lo mojado de cada preset de CloudVerb, con el procesador a pelo.
// node medir.mjs <dawning.html> <cloudverb.json>
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
import http from 'http'; import fs from 'fs';
const HTML = fs.readFileSync(process.argv[2]); const LISTA = JSON.parse(fs.readFileSync(process.argv[3]));
const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(r => srv.listen(9934, r));
const b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await b.newPage(); await pg.goto('http://localhost:9934/'); await pg.waitForTimeout(2500);
const r = await pg.evaluate(L => {
  class Stub { constructor() { this.port = { postMessage() {}, onmessage: null }; } }
  const SR = 48000, W = new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', WORKLET_SRC + '\n;return { CloudverbProcessor };')(Stub, () => {}, SR);
  const fab = () => { const p = {}; DEVICES.cloudverb.p.forEach(d => { p[d.k] = d.d; }); p.bpm = 120; return p; };
  const N = SR * 12;
  const run = (pp, L0, R0) => { const pr = new W.CloudverbProcessor({ processorOptions: { p: Object.assign(fab(), pp) } });
    const oL = new Float32Array(N), oR = new Float32Array(N);
    for (let j = 0; j + 128 <= N; j += 128) pr.process([[L0.subarray(j, j + 128), R0.subarray(j, j + 128)]], [[oL.subarray(j, j + 128), oR.subarray(j, j + 128)]], {});
    return [oL, oR]; };
  const imp = new Float32Array(N); imp[480] = 0.5; const z = new Float32Array(N);
  return L.map(x => {
    const p = Object.assign({}, x.p, { mix: 1, out: 0 });   // sólo lo mojado
    const [oL, oR] = run(p, imp, z);
    const e = new Float64Array(N + 1); for (let i = N - 1; i >= 0; i--) e[i] = e[i + 1] + oL[i] ** 2 + oR[i] ** 2;
    const db = i => 10 * Math.log10(e[i] / e[0] + 1e-300);
    let i5 = 0, i35 = 0; for (let i = 0; i < N; i++) { if (!i5 && db(i) < -5) i5 = i; if (!i35 && db(i) < -35) { i35 = i; break; } }
    let xy = 0, xx = 0, yy = 0, first = 0; for (let i = 0; i < N; i++) { xy += oL[i] * oR[i]; xx += oL[i] ** 2; yy += oR[i] ** 2; if (!first && Math.abs(oL[i]) + Math.abs(oR[i]) > 1e-4) first = i; }
    return [x.n, i35 ? +(2 * (i35 - i5) / SR).toFixed(2) : '>12', +(xy / Math.sqrt(xx * yy)).toFixed(2), +((first - 480) / SR * 1000).toFixed(1)];
  });
}, LISTA);
r.forEach(x => console.log(x.join(' | '))); await b.close(); srv.close(); process.exit(0);
