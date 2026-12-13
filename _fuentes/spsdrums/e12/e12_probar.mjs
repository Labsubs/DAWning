// e12_probar.mjs — corre e12_extraer.js sobre la imagen de la ROM y compara
// cada muestra E12 con el oráculo (Machinedrum emulada) a PTCH = 64.
//
//   node e12_probar.mjs <imagen-8MiB.bin> [carpeta-oráculo] [--wav carpeta]
//
// carpeta-oráculo por defecto: /home/claude/oracle/ref_e12 (usa
// E12-XX_ptch_064.wav). Si existe /home/claude/e12/tmp/ref/E12-XX_neutro*.wav
// (DEC 127, HP 0, sin capas) también lo compara.
// --wav escribe las muestras extraídas como WAV de 16 bits (sólo para
// escucharlas; no las dejes fuera de /home/claude/e12/).
//
// Métricas (todas sobre el canal izquierdo del oráculo, ya que L == R):
//   r_ini : correlación normalizada de los primeros 2048 puntos de la muestra
//           contra el oráculo, en el mejor desfase.
//   r_vent: mediana de la correlación por ventanas de 512 puntos, cada una
//           realineada ±64 (absorbe la envolvente DEC y los barridos de tono
//           que el motor aplica a BD/HT/LT); ponderada por energía.
//   ganancia: oráculo / muestra en la primera ventana (nivel de salida).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const spsE12Extraer = require('./e12_extraer.js');

const args = process.argv.slice(2);
const rom = args[0];
if (!rom) { console.error('uso: node e12_probar.mjs <imagen.bin> [carpeta-oráculo] [--wav carpeta]'); process.exit(2); }
const iw = args.indexOf('--wav');
const wavDir = iw >= 0 ? args[iw + 1] : null;
const refDir = (args[1] && args[1] !== '--wav') ? args[1] : '/home/claude/oracle/ref_e12';
const extraDir = '/home/claude/e12/tmp/ref';

// --- lector mínimo de WAV (PCM 16 bits o float 32) -------------------------
function leerWav(f) {
  const b = fs.readFileSync(f);
  let o = 12, fmt = null, datos = null;
  while (o + 8 <= b.length) {
    const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = { tipo: b.readUInt16LE(o + 8), canales: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) };
    if (id === 'data') datos = b.subarray(o + 8, o + 8 + n);
    o += 8 + n + (n & 1);
  }
  const paso = fmt.canales * fmt.bits / 8, n = Math.floor(datos.length / paso);
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * paso;
    x[i] = fmt.bits === 32 && fmt.tipo === 3 ? datos.readFloatLE(p) : datos.readInt16LE(p) / 32768;
  }
  return { sr: fmt.sr, x };
}

function escribirWav16(f, x, sr) {
  const b = Buffer.alloc(44 + 2 * x.length);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * x.length, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(2 * x.length, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + 2 * i);
  fs.writeFileSync(f, b);
}

// correlación normalizada de a (largo n) contra o desde la posición k
function ncc(a, ai, o, k, n) {
  let sa = 0, so = 0, saa = 0, soo = 0, sao = 0;
  for (let i = 0; i < n; i++) {
    const p = a[ai + i], q = o[k + i] || 0;
    sa += p; so += q; saa += p * p; soo += q * q; sao += p * q;
  }
  const va = saa - sa * sa / n, vo = soo - so * so / n;
  return va > 0 && vo > 0 ? (sao - sa * so / n) / Math.sqrt(va * vo) : 0;
}

function comparar(m, o) {
  // inicio del golpe en el oráculo
  let on = 0; while (on < o.length && Math.abs(o[on]) <= 1e-4) on++;
  const n0 = Math.min(2048, m.length);
  let mejor = -2, k0 = on;
  for (let k = Math.max(0, on - 64); k < on + 64; k++) {
    const r = ncc(m, 0, o, k, n0);
    if (r > mejor) { mejor = r; k0 = k; }
  }
  // ventanas
  const W = 512, rs = [];
  let deriva = 0;
  for (let p = 0; p + W <= m.length; p += W) {
    let e = 0; for (let i = 0; i < W; i++) e += m[p + i] * m[p + i];
    if (e < 1e-3) continue;
    let rb = -2, db = deriva;
    for (let d = deriva - 64; d <= deriva + 64; d++) {
      const k = k0 + p + d; if (k < 0) continue;
      const r = ncc(m, p, o, k, W);
      if (r > rb) { rb = r; db = d; }
    }
    deriva = db; rs.push([rb, e]);
  }
  rs.sort((a, b) => a[0] - b[0]);
  const et = rs.reduce((s, v) => s + v[1], 0);
  let acc = 0, med = 0;
  for (const [r, e] of rs) { acc += e; if (acc >= et / 2) { med = r; break; } }
  let num = 0, den = 0;
  for (let i = 0; i < Math.min(W, m.length); i++) { num += o[k0 + i] * m[i]; den += m[i] * m[i]; }
  return { r_ini: mejor, r_vent: med, ganancia: num / den, desfase: k0 - on };
}

const u8 = new Uint8Array(fs.readFileSync(rom));
const t0 = Date.now();
const res = spsE12Extraer(u8);
console.log(`extraído en ${Date.now() - t0} ms · sr ${res.sr} Hz · ${Object.keys(res.muestras).length} muestras E12 + ${Object.keys(res.extras).length} extra`);
for (const a of res.avisos) console.log('AVISO:', a);

const filas = [];
let peor = 1;
for (const [nombre, x] of Object.entries(res.muestras)) {
  const fila = { maquina: nombre, muestras: x.length, ms: (1000 * x.length / res.sr).toFixed(0) };
  const f1 = path.join(refDir, `${nombre}_ptch_064.wav`);
  if (fs.existsSync(f1)) {
    const c = comparar(x, leerWav(f1).x);
    Object.assign(fila, { ref_r_ini: c.r_ini.toFixed(4), ref_r_vent: c.r_vent.toFixed(4), ganancia: c.ganancia.toFixed(3) });
    peor = Math.min(peor, c.r_vent);
  }
  for (const suf of ['neutro_p4', 'neutro']) {
    const f2 = path.join(extraDir, `${nombre}_${suf}.wav`);
    if (fs.existsSync(f2) && !(suf === 'neutro' && /OH|SH|BC/.test(nombre))) {
      const c = comparar(x, leerWav(f2).x);
      Object.assign(fila, { neutro_r_ini: c.r_ini.toFixed(4), neutro_r_vent: c.r_vent.toFixed(4) });
      break;
    }
  }
  filas.push(fila);
  if (wavDir) { fs.mkdirSync(wavDir, { recursive: true }); escribirWav16(path.join(wavDir, nombre + '.wav'), x, res.sr); }
}
if (wavDir) for (const [n, x] of Object.entries(res.extras)) escribirWav16(path.join(wavDir, n + '.wav'), x, res.sr);
console.table(filas);
console.log(`peor correlación por ventanas contra ref_e12 (PTCH 64): ${peor.toFixed(4)}`);
process.exit(peor > 0.8 ? 0 : 1);
