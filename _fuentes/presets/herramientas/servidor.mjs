/* servidor.mjs · DAWning sin cabeza, siempre cargado, con una cola de guiones.
   node servidor.mjs <dawning.html> [puerto=7700] [paginas=2]
   POST /  (cuerpo = guion)  → JSON. Los guiones se ejecutan de uno en uno por página. */
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs';
const HTMLF = process.argv[2]; const PUERTO = +(process.argv[3] || 7700); const NPAG = +(process.argv[4] || 2);
const AYU = fs.readFileSync(new URL('./ayu.js', import.meta.url), 'utf8');
const html = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(fs.readFileSync(HTMLF)); });
await new Promise(z => html.listen(0, z));
const hp = html.address().port;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const workers = [];
async function nuevaPagina(w) {
  if (w.pg) try { await w.ctx.close(); } catch (e) { }
  w.ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'es-ES' });
  w.pg = await w.ctx.newPage(); w.errs = []; w.usos = 0;
  w.pg.on('pageerror', e => w.errs.push(e.message.slice(0, 300)));
  await w.pg.goto('http://localhost:' + hp + '/', { waitUntil: 'load', timeout: 180000 });
  await w.pg.waitForTimeout(2200);
  await w.pg.addScriptTag({ content: AYU });
}
for (let i = 0; i < NPAG; i++) { const w = { ocupado: false }; await nuevaPagina(w); workers.push(w); }
const cola = [];
function despachar() {
  for (const w of workers) {
    if (w.ocupado || !cola.length) continue;
    const job = cola.shift(); w.ocupado = true;
    (async () => {
      let r;
      try {
        if (w.usos >= 25) await nuevaPagina(w);
        w.usos++; w.errs = [];
        const p = w.pg.evaluate(async (g) => { const f = new (Object.getPrototypeOf(async function () { }).constructor)(g); return await f(); }, job.g);
        r = await Promise.race([p, new Promise((_, z) => setTimeout(() => z(new Error('tiempo agotado (400 s)')), 400000))]);
        if (w.errs.length) r = { resultado: r, erroresPagina: [...new Set(w.errs)].slice(0, 10) };
      } catch (e) { r = { ERROR: String(e.message || e).slice(0, 3000) }; try { await nuevaPagina(w); } catch (e2) { } }
      job.fin(r); w.ocupado = false; despachar();
    })();
  }
}
http.createServer((q, s) => {
  let g = ''; q.on('data', c => g += c); q.on('end', () => {
    cola.push({ g, fin: r => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(r)); } });
    despachar();
  });
}).listen(PUERTO, () => console.log('listo en', PUERTO));
