/* DAWning (Linux) · prueba de un paquete ya hecho (port a Linux, fase 6,
   18-dic-2026): lo abre como lo abriría quien lo instala —el AppImage con
   doble clic, el .deb por /usr/bin/dawning— y mira por CDP que la página
   carga, que sabe qué paquete es (dawningNativo.paquete) y que Archivo ▸
   Versión bajaría el archivo suyo de una release, con el texto de cómo
   instalarlo.

     node _mac/linux/prueba-paquete.js <ejecutable> <appimage|deb>

   Pide playwright y una pantalla (xvfb-run). */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const [EXE, PAQ] = process.argv.slice(2);
const PUERTO = 9334;
const espera = ms => new Promise(r => setTimeout(r, ms));
const fallos = []; const ok = (c, t, x) => { console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 300))); if (!c) fallos.push(t); };
const ARQ = process.arch === 'arm64' ? 'arm64' : 'x64';
const RELEASE = { tag_name: 'v99.0', name: 'DAWning 99.0', html_url: 'https://github.com/Labsubs/DAWning/releases/tag/v99.0', body: 'Notas',
  assets: ['DAWning-99.0.dmg', 'DAWning-Chrome-99.0.zip', 'dawning.html', 'DAWning-99.0-linux-x64.AppImage', 'DAWning-99.0-linux-arm64.AppImage',
    'dawning_99.0_amd64.deb', 'dawning_99.0_arm64.deb', 'DAWning-linux-x64.tar.gz', 'DAWning-linux-arm64.tar.gz', 'DAWning-linux-chrome.tar.gz',
    'DAWning-99.0-windows-setup.exe', 'DAWning-windows-chrome.zip']
    .map(n => ({ name: n, browser_download_url: 'https://example.invalid/' + n })) };
const ESPERADA = { appimage: `DAWning-99.0-linux-${ARQ}.AppImage`, deb: `dawning_99.0_${ARQ === 'arm64' ? 'arm64' : 'amd64'}.deb` }[PAQ];
(async () => {
  const args = ['--remote-debugging-port=' + PUERTO];
  const app = spawn(EXE, args, { stdio: 'inherit', env: { ...process.env, APPIMAGE_EXTRACT_AND_RUN: '1', DAWNING_LOG: '1' } });
  try {
    let b;
    for (let i = 0; i < 90 && !b; i++) { try { b = await chromium.connectOverCDP('http://127.0.0.1:' + PUERTO); } catch (e) { await espera(500); } }
    if (!b) throw new Error('la app no abre el puerto de depuración');
    let pg;
    for (let i = 0; i < 60 && !pg; i++) { pg = b.contexts()[0]?.pages().find(p => p.url().includes('dawning.html')); if (!pg) await espera(500); }
    if (!pg) throw new Error('no aparece la página');
    await pg.waitForFunction(() => document.readyState === 'complete' && typeof VIGIA === 'object', null, { timeout: 60000 });
    ok(true, 'la página carga: ' + pg.url().slice(0, 60));
    const r = await pg.evaluate(rel => {
      const n = window.dawningNativo, d = VIGIA.donde(), u = VIGIA.resumir(rel);
      return { so: n.so, arq: n.arq, paquete: n.paquete, donde: d, pieza: VIGIA.pieza(d), bajar: u.piezas[VIGIA.pieza(d)] || '', piezas: u.piezas };
    }, RELEASE);
    ok(r.so === 'linux' && r.paquete === PAQ, 'sabe que es Linux y el paquete ' + PAQ, r);
    ok(r.donde === 'linux-' + PAQ, 'Versión dice que es el ' + PAQ, r.donde);
    ok(r.bajar.endsWith('/' + ESPERADA), 'bajaría ' + ESPERADA, r.bajar);
    ok(r.piezas.mac.endsWith('.dmg') && r.piezas.chrome.endsWith('Chrome-99.0.zip') && r.piezas['chrome-linux'].endsWith('linux-chrome.tar.gz')
      && r.piezas.windows.endsWith('setup.exe') && r.piezas['chrome-windows'].endsWith('windows-chrome.zip'), 'y cada sistema, lo suyo', r.piezas);
    const dlg = await pg.evaluate(rel => { VIGIA.avisar(VIGIA.resumir(rel)); return document.querySelector('#veil')?.textContent || ''; }, RELEASE);
    ok(dlg.includes(PAQ === 'deb' ? 'sudo apt install' : 'AppImage'), 'el aviso dice cómo instalarlo', dlg.replace(/\s+/g, ' ').slice(0, 200));
  } catch (e) { ok(false, String(e && e.message || e)); }
  app.kill('SIGTERM'); await espera(1500); try { app.kill('SIGKILL'); } catch (e) { }
  console.log(fallos.length ? `\n${fallos.length} fallan` : '\ntodo bien');
  process.exit(fallos.length ? 1 : 0);
})();
