/* DAWning para Windows · prueba de arranque de la app instalada con el motor
   nativo (port a Windows, fase 5, 18-dic-2026; la de Linux es
   _mac/linux/prueba-app.js). Abre DAWning.exe de la carpeta dada (la que deja
   el instalador), espera a la página, le pide el motor nativo
   (abrirContextoNativo) y mira en el registro que el motor abrió la tarjeta
   (la virtual del CI) con hilos de tiempo real.

     node _windows/pruebas/prueba-app.js "%LOCALAPPDATA%\Programs\DAWning"

   Pide playwright (para hablar con la página por CDP). */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'DAWning'));
const PUERTO = 9333;
const LOG = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'DAWning', 'Logs', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(LOG); } catch (e) { }
  const app = spawn(path.join(DIR, 'DAWning.exe'), ['--remote-debugging-port=' + PUERTO], { stdio: 'inherit', env: { ...process.env, DAWNING_LOG: '1' } });
  let fallo = 'sin terminar';
  try {
    let b;
    for (let i = 0; i < 60 && !b; i++) { try { b = await chromium.connectOverCDP('http://127.0.0.1:' + PUERTO); } catch (e) { await espera(500); } }
    if (!b) throw new Error('la app no abre el puerto de depuración');
    let pg;
    for (let i = 0; i < 60 && !pg; i++) { pg = b.contexts()[0]?.pages().find(p => p.url().includes('dawning.html')); if (!pg) await espera(500); }
    if (!pg) throw new Error('no aparece la página');
    await pg.waitForFunction(() => document.readyState === 'complete' && typeof abrirContextoNativo === 'function', null, { timeout: 60000 });
    const r = await pg.evaluate(async () => {
      try { const c = await abrirContextoNativo(); return { sr: c.sampleRate, estado: c.state }; } catch (e) { return { error: String(e) }; }
    });
    console.log('página:', JSON.stringify(r));
    await espera(3000);
    const log = fs.readFileSync(LOG, 'utf8');
    console.log(log.split('\n').filter(l => /DAWning para|motor|página lista/.test(l)).join('\n'));
    fallo = r.error ? 'el motor no abre: ' + r.error
      : !/VB-Audio|Speakers|Altavoces|ASIO/.test(log) ? 'el motor no ha abierto la tarjeta'
      : !/tiempo real sí/.test(log) ? 'sin hilo de tiempo real'
      : '';
  } catch (e) { fallo = String(e && e.message || e); }
  app.kill('SIGTERM'); await espera(1500); try { app.kill('SIGKILL'); } catch (e) { }
  console.log(fallo ? 'MAL: ' + fallo : 'BIEN');
  process.exit(fallo ? 1 : 0);
})();
