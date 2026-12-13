// Renderiza golpes de las máquinas de SPSDrums fuera del navegador, con el mismo
// código que irá en el worklet: fmd_sin.js + nucleo.js + maq_*.js (+ pista.js).
// Uso:
//   node render.mjs --machine TRX-BD [--p 64,64,0,0,0,0,0,0] [--vel 127] [--len 2] [--out f.wav]
//   node render.mjs --batch jobs.json      // [{machine, p, vel?, len?, out, pista?}]
// La salida se escala como la del oráculo con la pista neutra: VOL 127, LEVEL 100,
// panorama centrado (−3 dB) y la velocidad lineal: K = (100/127)² · cos(π/4) · vel/127.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SR = 44100;

function cargar() {
  const files = ['fmd_sin.js', 'nucleo.js'];
  for (const f of fs.readdirSync(DIR).sort()) if (/^maq_.*\.js$/.test(f)) files.push(f);
  if (fs.existsSync(path.join(DIR, 'pista.js'))) files.push('pista.js');
  let src = files.map(f => `/* ---- ${f} ---- */\n` + fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  src += '\n;globalThis.__SPS = { SPS_DSP, SpsVoz, SpsPista: typeof SpsPista !== "undefined" ? SpsPista : null, spsHpSalPrep, spsHpSal };';
  const ctx = { Math, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Number, Array, Object, console };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'sps_bundle.js' });
  return ctx.__SPS;
}

function wav(file, chans, sr) {
  const n = chans[0].length, c = chans.length;
  const b = Buffer.alloc(44 + n * c * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 4, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 4, 28); b.writeUInt16LE(c * 4, 32); b.writeUInt16LE(32, 34);
  b.write('data', 36); b.writeUInt32LE(n * c * 4, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { b.writeFloatLE(chans[k][i], o); o += 4; }
  fs.writeFileSync(file, b);
}

export function renderUno(S, job) {
  const M = S.SPS_DSP[job.machine];
  if (!M) throw new Error('máquina desconocida: ' + job.machine);
  const len = job.len || 2, vel = job.vel == null ? 127 : job.vel;
  const n = Math.round(len * SR), pre = job.pre == null ? 0 : job.pre;
  const p = new Float64Array(8);
  (job.p || []).forEach((x, i) => { p[i] = x; });
  const v = new S.SpsVoz(0);
  const out = new Float32Array(n + pre);
  const buf = new Float32Array(128);
  v.maq = job.machine;
  M.disparar(v, p, SR);
  v.vivo = true;
  // el paso alto de salida de la MD, detrás de la pista: lo pone el procesador
  const hpF = new Float64Array(10), hpC = S.spsHpSalPrep ? S.spsHpSalPrep(SR) : null;
  let pista = null;
  if (job.pista && S.SpsPista) { pista = new S.SpsPista(SR); pista.prep(job.pista); pista.disparar && pista.disparar(); }
  for (let a = 0; a < n; a += 128) {
    const b = Math.min(n, a + 128), m = b - a;
    if (v.vivo) M.bloque(v, p, buf, 0, m, SR); else buf.fill(0, 0, m);
    // la pista y el paso alto siguen aunque la máquina calle: llevan cola
    if (pista) pista.procesar(buf, 0, m);
    if (hpC && !job.sinHp) for (let i = 0; i < m; i++) buf[i] = S.spsHpSal(hpF, 0, hpC, buf[i]);
    for (let i = 0; i < m; i++) out[pre + a + i] = buf[i];
  }
  // pista neutra del oráculo: VOL 127, LEVEL 100, centro; o la que diga job.pista
  let K;
  if (job.pista) {
    const vol = job.pista.vol == null ? 127 : job.pista.vol, lev = job.pista.lev == null ? 100 : job.pista.lev;
    K = Math.pow(vol / 127, 2) * Math.pow(lev / 127, 2) * Math.SQRT1_2 * vel / 127;
  } else K = Math.pow(100 / 127, 2) * Math.SQRT1_2 * vel / 127;
  for (let i = 0; i < out.length; i++) out[i] *= K;
  return out;
}

const args = process.argv.slice(2);
const opt = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; }
if (opt.batch || opt.machine) {
  const S = cargar();
  const jobs = opt.batch ? JSON.parse(fs.readFileSync(opt.batch, 'utf8'))
    : [{ machine: opt.machine, p: opt.p ? String(opt.p).split(',').map(Number) : [], vel: opt.vel ? +opt.vel : 127, len: opt.len ? +opt.len : 2, out: opt.out || 'out.wav' }];
  const t0 = Date.now();
  let muestras = 0;
  for (const j of jobs) {
    const x = renderUno(S, j);
    muestras += x.length;
    wav(j.out, [x], SR);
  }
  const s = (Date.now() - t0) / 1000;
  console.error(`${jobs.length} render(s), ${(muestras / SR).toFixed(1)} s de audio en ${s.toFixed(2)} s (×${(muestras / SR / Math.max(s, 1e-3)).toFixed(0)} tiempo real)`);
}
