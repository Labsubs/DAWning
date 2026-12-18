/* DAWning para Windows · la página en Chrome de Windows (fase 1, 18-dic-2026).
   node _windows/pruebas/probar_pagina.mjs URL CARPETA_CAPTURAS
   Carga DAWning servido por servidor.py, como lo abre el lanzador, y mira:
   que arranca sin excepciones, que la CSP no bloquea nada, que se pone en
   «teclas de PC» (html.teclas-pc) y que no queda ningún ⌘ ⌥ ⇧ a la vista, ni
   en la guía de los atajos ni en un menú, en los tres idiomas. Deja capturas.
   Usa el Chrome instalado (channel: 'chrome'), no baja ninguno. */
import { chromium } from 'playwright';
import fs from 'fs';
const [URL, CAP = 'capturas'] = process.argv.slice(2);
fs.mkdirSync(CAP, { recursive: true });
const fallos = [], avisos = [];
const ok = (c, m) => { (c ? avisos : fallos).push((c ? 'OK  ' : 'MAL ') + m); console.log((c ? 'OK  ' : 'MAL ') + m); };
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } });
const p = await ctx.newPage();
const errores = [], consola = [];
p.on('pageerror', e => errores.push(e.message));
p.on('console', m => { if (m.type() === 'error') consola.push(m.text().slice(0, 300)); });
const t0 = Date.now();
await p.goto(URL, { waitUntil: 'load', timeout: 180000 });
await p.waitForTimeout(8000);
console.log('carga: ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
ok(await p.evaluate(() => navigator.platform) === 'Win32', 'navigator.platform es Win32');
ok(await p.evaluate(() => document.documentElement.classList.contains('teclas-pc')), 'html.teclas-pc');
const aLaVista = () => p.evaluate(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), ej = [];
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const e = t.parentElement;
    if (/[⌘⌥⇧]/.test(t.nodeValue) && !e.closest('[data-solo="mac"],script,style,textarea') && e.getClientRects().length) ej.push(t.nodeValue.trim().slice(0, 60));
  }
  document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e => ['title', 'aria-label', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v && /[⌘⌥⇧]/.test(v) && !e.closest('[data-solo="mac"]')) ej.push(a + ': ' + v.slice(0, 60)); }));
  return ej;
});
let q = await aLaVista();
ok(q.length === 0, 'sin ⌘⌥⇧ al arrancar' + (q.length ? ': ' + q.slice(0, 5).join(' | ') : ''));
await p.screenshot({ path: `${CAP}/arranque.png` });
for (const idi of ['es', 'en', 'ca']) {
  const r = await p.evaluate(i => { try { aplicarIdioma(i, true); guiaAbrir('atajos'); return 'ok'; } catch (e) { return String(e); } }, idi);
  await p.waitForTimeout(1500);
  q = await aLaVista();
  ok(r === 'ok' && q.length === 0, `guía de atajos (${idi}) sin ⌘⌥⇧` + (r !== 'ok' ? ': ' + r : q.length ? ': ' + q.slice(0, 5).join(' | ') : ''));
  const pc = await p.evaluate(() => [...document.querySelectorAll('[data-solo="pc"]')].some(e => e.getClientRects().length));
  ok(pc, `guía (${idi}): se ve la nota de Windows y Linux`);
  await p.screenshot({ path: `${CAP}/guia-atajos-${idi}.png` });
}
await p.keyboard.press('Escape');
await p.evaluate(() => { try { aplicarIdioma('es', true); } catch (e) {} });
const nb = await p.$('#menubar button, .menubar button, header button');
if (nb) { await nb.click().catch(() => {}); await p.waitForTimeout(800); await p.screenshot({ path: `${CAP}/menu.png` }); }
ok(errores.length === 0, 'sin excepciones' + (errores.length ? ': ' + errores.slice(0, 5).join(' | ') : ''));
const csp = consola.filter(c => /Content Security Policy|Refused to/i.test(c));
ok(csp.length === 0, 'la CSP no bloquea nada' + (csp.length ? ': ' + csp.slice(0, 3).join(' | ') : ''));
if (consola.length) console.log('errores de la consola (' + consola.length + '):\n  ' + consola.slice(0, 15).join('\n  '));
await b.close();
console.log(fallos.length ? `${fallos.length} MAL` : 'TODO BIEN');
process.exit(fallos.length ? 1 : 0);
