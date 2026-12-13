// Arnés propio de la familia E12: como render.mjs, pero carga SÓLO
// fmd_sin.js + nucleo.js + maq_e12.js (un archivo a medio escribir de otro
// agente no rompe mis renders) y rellena el mapa global SPS_E12 con las
// muestras sacadas de la ROM del usuario por /home/claude/e12/e12_extraer.js.
// Las muestras viven sólo en memoria: no se escriben a disco.
//
//   node e12_render.mjs --machine E12-BD --p 64,64,64,64,0,0,64,64 [--vel 127] [--len 2] [--vol 127] --out x.wav
//   node e12_render.mjs --batch jobs.json   // [{machine, p, vel?, len?, vol?, lev?, out}]
//   ROM: --rom ruta o $SPS_ROM (por defecto la del usuario en uploads)
// Detrás de la máquina va el paso alto de salida del núcleo (spsHpSal), como en
// render.mjs. Escala como el oráculo: K = (VOL/127)² · (LEVEL/127)² · cos(π/4) · vel/127
// (VOL 127 y LEVEL 100 si no se dice).
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const SR = 44100;
const ROM_DEF = '/root/.claude/uploads/f8afec02-f447-5837-8739-9b48801d712f/1410c1a8-elektron_sps1-1uw_os1.63.bin';

export function cargar(rom) {
  const spsE12Extraer = require('/home/claude/e12/e12_extraer.js');
  const r = spsE12Extraer(new Uint8Array(fs.readFileSync(rom)));
  // el mapa que DAWning tendrá en el worklet: { m, x } por id
  const mapa = spsE12Extraer.mapaSPS(r);
  const files = ['fmd_sin.js', 'nucleo.js', 'maq_e12.js'];
  let src = files.map(f => `/* ---- ${f} ---- */\n` + fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  src += '\n;globalThis.__SPS = { SPS_DSP, SpsVoz, spsHpSalPrep, spsHpSal };';
  const ctx = { Math, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Number, Array, Object, console, SPS_E12: mapa };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'sps_e12.js' });
  return ctx.__SPS;
}

function wav(file, x, sr) {
  const n = x.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34);
  b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) b.writeFloatLE(x[i], 44 + i * 4);
  fs.writeFileSync(file, b);
}

export function renderUno(S, job) {
  const M = S.SPS_DSP[job.machine];
  if (!M) throw new Error('máquina desconocida: ' + job.machine);
  const len = job.len || 2, vel = job.vel == null ? 127 : job.vel, n = Math.round(len * SR);
  const p = new Float64Array(8); (job.p || []).forEach((x, i) => { p[i] = x; });
  const v = new S.SpsVoz(0), out = new Float32Array(n), buf = new Float32Array(128);
  v.maq = job.machine;
  M.disparar(v, p, SR);
  // el paso alto de salida de la MD, detrás de la máquina, con las funciones del
  // núcleo (como render.mjs y el procesador de DAWning); sigue aunque la máquina calle
  const hpF = new Float64Array(10), hpC = S.spsHpSalPrep(SR);
  for (let a = 0; a < n; a += 128) {
    const b = Math.min(n, a + 128), m = b - a;
    if (v.vivo) M.bloque(v, p, buf, 0, m, SR); else buf.fill(0, 0, m);
    if (!job.sinHp) for (let i = 0; i < m; i++) buf[i] = S.spsHpSal(hpF, 0, hpC, buf[i]);
    for (let i = 0; i < m; i++) out[a + i] = buf[i];
  }
  const vol = job.vol == null ? 127 : job.vol, lev = job.lev == null ? 100 : job.lev;
  const K = Math.pow(vol / 127, 2) * Math.pow(lev / 127, 2) * Math.SQRT1_2 * vel / 127;
  for (let i = 0; i < n; i++) out[i] *= K;
  return out;
}

const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
if (opt.batch || opt.machine) {
  const S = cargar(opt.rom || process.env.SPS_ROM || ROM_DEF);
  const jobs = opt.batch ? JSON.parse(fs.readFileSync(opt.batch, 'utf8'))
    : [{ machine: opt.machine, p: opt.p ? String(opt.p).split(',').map(Number) : [], vel: opt.vel ? +opt.vel : 127,
         len: opt.len ? +opt.len : 2, vol: opt.vol ? +opt.vol : 127, out: opt.out || 'out.wav' }];
  const t0 = Date.now(); let ms = 0;
  for (const j of jobs) { const x = renderUno(S, j); ms += x.length; wav(j.out, x, SR); }
  const s = (Date.now() - t0) / 1000;
  console.error(`${jobs.length} render(s), ${(ms / SR).toFixed(1)} s de audio en ${s.toFixed(2)} s (×${(ms / SR / Math.max(s, 1e-3)).toFixed(0)} tiempo real)`);
}
