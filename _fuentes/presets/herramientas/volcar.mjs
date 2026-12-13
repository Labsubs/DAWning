// Vuelca las fichas de todos los dispositivos y su artículo de la guía.
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs';
const HTML = fs.readFileSync(process.argv[2]); const OUT = process.argv[3]; const PUERTO = +(process.argv[4]||12900);
const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(z => srv.listen(PUERTO, z));
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newContext({ viewport: { width: 1700, height: 1000 }, locale: 'es-ES' }).then(c => c.newPage());
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('http://localhost:' + PUERTO + '/', { waitUntil: 'load', timeout: 180000 });
await pg.waitForTimeout(2500);
const r = await pg.evaluate(() => {
  const arts = {};
  GUIA.forEach(s => s.arts.forEach(a => { arts[a.id] = a; }));
  const txt = h => { const d = document.createElement('div'); d.innerHTML = typeof h === 'function' ? h() : h; return d.innerText; };
  const out = {};
  const fmt = (x, v) => { try { return x.format ? String(x.format(v)) : null; } catch (e) { return 'ERR'; } };
  [['fx', DEVICES], ['inst', INSTS], ['mfx', MIDIFX]].forEach(([reg, tabla]) => {
    Object.keys(tabla).forEach(k => {
      const m = tabla[k];
      const ps = (m.p || []).map(x => {
        const o = { k: x.k, n: x.n };
        ['min', 'max', 'd', 'step', 'log', 'hidden', 'off', 'corto', 'bip', 'unit', 'u', 'sec', 'escalon'].forEach(c => { if (x[c] !== undefined && typeof x[c] !== 'function') o[c] = x[c]; });
        if (x.d && typeof x.d === 'object') o.d = JSON.parse(JSON.stringify(x.d));
        if (x.sw) o.sw = x.sw;
        if (x.opts) o.opts = typeof x.opts === 'function' ? (() => { try { return x.opts(); } catch (e) { return 'fn'; } })() : x.opts;
        if (x.rotulos) o.rotulos = x.rotulos;
        if (x.format && typeof x.min === 'number' && typeof x.max === 'number') {
          const vs = [x.min, x.min + (x.max - x.min) * 0.25, x.min + (x.max - x.min) * 0.5, x.min + (x.max - x.min) * 0.75, x.max];
          o.lect = vs.map(v => [+v.toFixed(4), fmt(x, v)]);
        }
        return o;
      });
      const idg = (reg === 'fx' ? 'fx-' : reg === 'inst' ? 'inst-' : 'mfx-') + k;
      const a = arts[idg] || Object.values(arts).find(z => z.clave === k);
      out[k] = { reg, n: m.n, fam: familiaDev(k), p: ps, guia: a ? txt(a.h) : null };
    });
  });
  return out;
});
fs.writeFileSync(OUT, JSON.stringify(r, null, 1));
console.log(Object.keys(r).length, 'dispositivos');
await b.close(); srv.close(); process.exit(0);
