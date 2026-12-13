/* oir.mjs · manda un guion al servidor y escribe el resultado.
   node oir.mjs <guion.js> [--wav <carpeta>] [--puerto 7700]
   El guion es el CUERPO de una función async que corre dentro de DAWning: puede usar
   AYU (inst, fx, midi, mod, medir, dev) y todo lo global; lo que devuelva sale en JSON.
   Con --wav, cada {b64, sr, ch} del resultado se escribe como .wav en esa carpeta. */
import http from 'http'; import fs from 'fs'; import path from 'path';
const args = process.argv.slice(2);
const G = fs.readFileSync(args[0], 'utf8');
const iw = args.indexOf('--wav'); const WAVDIR = iw >= 0 ? args[iw + 1] : null;
const ip = args.indexOf('--puerto'); const PUERTO = ip >= 0 ? +args[ip + 1] : 7700;
const cuerpo = await new Promise((z, f) => {
  const q = http.request({ host: 'localhost', port: PUERTO, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(d)); });
  q.on('error', f); q.setTimeout(3600000); q.end(G);
});
let r = JSON.parse(cuerpo);
const sacar = (o, ruta) => {
  if (!o || typeof o !== 'object') return o;
  if (typeof o.b64 === 'string' && o.sr && o.ch) {
    if (!WAVDIR) return '(wav omitido)';
    fs.mkdirSync(WAVDIR, { recursive: true });
    const pcm = Buffer.from(o.b64, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20); h.writeUInt16LE(o.ch, 22); h.writeUInt32LE(o.sr, 24); h.writeUInt32LE(o.sr * o.ch * 2, 28); h.writeUInt16LE(o.ch * 2, 32); h.writeUInt16LE(16, 34);
    h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    const f = path.join(WAVDIR, (ruta || 'audio').replace(/[^\w.-]+/g, '_') + '.wav'); fs.writeFileSync(f, Buffer.concat([h, pcm]));
    return f;
  }
  for (const k of Object.keys(o)) o[k] = sacar(o[k], ruta ? ruta + '.' + k : k);
  return o;
};
r = sacar(r, '');
console.log(JSON.stringify(r, null, 1));
