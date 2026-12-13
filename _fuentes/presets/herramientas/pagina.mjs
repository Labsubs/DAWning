/* pagina.mjs · carga DAWning sin cabeza, inyecta AYU y corre un guion dentro de la página.
   node pagina.mjs <dawning.html> <guion.js> [--wav <carpeta>]
   El guion es el CUERPO de una función async: puede usar AYU y todo lo global de
   DAWning (DEVICES, INSTS, newDevice…) y lo que devuelva con `return` sale en JSON.
   Con --wav, cada {b64, sr, ch} que aparezca en el resultado se escribe como .wav. */
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs'; import path from 'path';
const args = process.argv.slice(2);
const HTML = fs.readFileSync(args[0]); const GUION = fs.readFileSync(args[1], 'utf8');
const iw = args.indexOf('--wav'); const WAVDIR = iw >= 0 ? args[iw + 1] : null;
const AYU = fs.readFileSync(new URL('./ayu.js', import.meta.url), 'utf8');
const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(z => srv.listen(0, z));
const puerto = srv.address().port;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'es-ES' }).then(c => c.newPage());
const errs = []; pg.on('pageerror', e => errs.push(e.message.slice(0, 300)));
pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
await pg.goto('http://localhost:' + puerto + '/', { waitUntil: 'load', timeout: 180000 });
await pg.waitForTimeout(2200);
await pg.addScriptTag({ content: AYU });
let r;
try {
  r = await pg.evaluate(async (g) => { const f = new (Object.getPrototypeOf(async function () { }).constructor)(g); return await f(); }, GUION);
} catch (e) { r = { ERROR: String(e.message || e).slice(0, 2000) }; }
let nw = 0;
const sacar = (o, ruta) => {
  if (!o || typeof o !== 'object') return o;
  if (typeof o.b64 === 'string' && o.sr && o.ch) {
    if (!WAVDIR) return '(wav omitido)';
    fs.mkdirSync(WAVDIR, { recursive: true });
    const pcm = Buffer.from(o.b64, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20); h.writeUInt16LE(o.ch, 22); h.writeUInt32LE(o.sr, 24); h.writeUInt32LE(o.sr * o.ch * 2, 28); h.writeUInt16LE(o.ch * 2, 32); h.writeUInt16LE(16, 34);
    h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    const f = path.join(WAVDIR, (ruta || 'audio').replace(/[^\w.-]+/g, '_') + '.wav'); fs.writeFileSync(f, Buffer.concat([h, pcm])); nw++;
    return f;
  }
  for (const k of Object.keys(o)) o[k] = sacar(o[k], ruta ? ruta + '.' + k : k);
  return o;
};
r = sacar(r, '');
if (errs.length) r = { resultado: r, erroresPagina: [...new Set(errs)].slice(0, 10) };
console.log(JSON.stringify(r, null, 1));
await b.close(); srv.close(); process.exit(0);
