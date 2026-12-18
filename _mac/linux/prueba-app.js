/* DAWning (Linux) · prueba de arranque de la app con el motor nativo (port a
   Linux, fase 3, 18-dic-2026). Abre la carpeta que monta _mac/linux/hacer.sh,
   espera a la página, le pide el motor nativo (abrirContextoNativo) y mira
   en el registro que el motor abrió JACK con hilos de tiempo real.

     node _mac/linux/prueba-app.js DAWning-linux-x64        (con jackd ya en marcha)

   Pide playwright (para hablar con la página por CDP) y una pantalla (xvfb-run). */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64');
const PUERTO = 9333;
const LOG = path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local', 'state'), 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try { fs.unlinkSync(LOG); } catch (e) { }
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO], { stdio: 'inherit', env: { ...process.env, DAWNING_LOG: '1' } });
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
      : !/motor: JACK \/ PipeWire/.test(log) ? 'el motor no ha abierto JACK'
      : !/tiempo real sí/.test(log) ? 'sin hilo de tiempo real'
      : '';
  } catch (e) { fallo = String(e && e.message || e); }
  app.kill('SIGTERM'); await espera(1500); try { app.kill('SIGKILL'); } catch (e) { }
  console.log(fallo ? 'MAL: ' + fallo : 'BIEN');
  process.exit(fallo ? 1 : 0);
})();
