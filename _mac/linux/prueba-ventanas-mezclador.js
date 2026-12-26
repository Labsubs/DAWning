/* DAWning (Linux) · las ventanas de efecto del mezclador con plugins de verdad
   (25-dic-2026). La hermana de `prueba-dusking-ventanas.js`, en DAWning: con el
   mezclador delante, un clic en la ficha abre la ventana del plugin, otro la trae
   delante, el menú la cierra, y la de un efecto o un instrumento de DAWning es
   flotante. Necesita algún plugin con ventana (`apt install dpf-plugins-clap`).

     jackd --no-realtime -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-ventanas-mezclador.js DAWning-linux-x64 [captura.png] */
'use strict';
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9337;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-vmez-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8140', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(200); } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) mal.push(m); };
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];

(async () => {
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ], { stdio: 'ignore', env: ENV, detached: true }); let b = null;
  try {
    b = await hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000); if (!b) throw new Error('la app no abre el puerto de depuración');
    const D = await hasta(async () => {
      const p = b.contexts().flatMap(c => c.pages()).find(p => p.url().includes('dawning.html'));
      return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && typeof dawningNativo !== 'undefined') && p;
    }, 30000); if (!D) throw new Error('no aparece DAWning');
    const err = []; D.on('pageerror', e => err.push(e.message)); D.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
    await D.evaluate(async () => {
      window.__esp = ms => new Promise(r => setTimeout(r, ms)); AUD.motor = 'nativo'; await initAudio();
      P.tracks.push(newTrack('audio', 'Uno', 2), newTrack('midi', 'Dos', 3)); window.__u = P.tracks.length - 2; P.tracks[__u + 1].inst = newDevice('surgeon'); E.rebuild(); aplicarIdioma('es', true); irA('mix'); selectChannel('trk', __u); renderAll();
      plEscanear(); for (let i = 0; i < 100 && !(PL.lista || []).length; i++) await __esp(200); await __esp(1500);
    });
    const pl = await D.evaluate(async () => {
      const q = PL.lista.filter(x => x.t === 'efecto'), x = q.find(x => /3 ?band ?eq/i.test(x.n) && x.f === 'CLAP') || q[0]; if (!x) return null;
      P.tracks[__u].chain.push(plNuevoDev({ f: x.f, r: x.r, u: x.u, n: x.n, v: x.v, t: x.t }), newDevice('eq4')); E.rehacerCadenas(); renderAll(); return x.f + ' ' + x.n;
    });
    ok(!!pl, 'hay un plugin que probar: ' + pl); if (!pl) throw new Error('sin plugins');
    const est = () => D.evaluate(() => { const d = P.tracks[__u].chain[0], v = PL_VIVO.get(d.id) || {}; return { e: v.estado, v: !!v.ventana, f: document.querySelectorAll('.dkvent').length, ab: [...document.querySelectorAll('.strip .dev.abierta')].length }; });
    ok(!!await hasta(async () => (await est()).e === 'listo'), 'cargado', await est());
    /* el cuadro del arranque, si ha salido */
    await D.evaluate(() => $('#veil').classList.remove('on'));
    await D.evaluate(() => { window.__o = []; const h = manejadorDe(P.tracks[__u].chain[0]), s = h.ventana; h.ventana = x => { __o.push(x); s(x); }; });
    const ficha = async (t, i) => { const h = await D.evaluateHandle(([t, i]) => { const tr = P.tracks[__u + t], d = i < 0 ? tr.inst : tr.chain[i]; return [...document.querySelectorAll('.strip .dev')].find(e => e._dev === d) || null; }, [t, i]); const e = h.asElement(); if (!e) throw new Error('no está la ficha ' + t + ',' + i); return e; };
    await (await ficha(0, 0)).click({ timeout: 6000 }); let r = await hasta(async () => { const e = await est(); return e.v && e.ab ? e : null; }, 10000);
    ok(r && !r.f && r.ab === 1, 'un clic en el mezclador abre la ventana del plugin, no la nuestra', [r, await est()]);
    ok(await D.evaluate(() => V.view === 'mix'), 'y sigue delante el mezclador');
    await (await ficha(0, 1)).click(); await espera(300); await (await ficha(1, -1)).click(); await espera(500); r = await est(); ok(r.f === 2 && r.ab === 3 && r.v, 'las de un efecto y un instrumento de DAWning, flotantes', r);
    if (process.argv[3]) { await espera(900); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-video_size', '1920x1080', '-i', process.env.DISPLAY, '-frames:v', '1', process.argv[3]]); }
    await (await ficha(0, 0)).click(); await espera(500); r = await est(); ok(r.v && (await D.evaluate(() => __o.join())) === 'true,true', 'otro clic la deja abierta', r);
    await (await ficha(0, 0)).click({ button: 'right' }); await D.locator('#ctx').getByText('Cerrar su ventana').click(); ok(!!await hasta(async () => { const e = await est(); return !e.v && e.ab === 2; }, 6000), 'y su menú la cierra', await est());
    await D.evaluate(() => { DK.vent.cerrarTodas(); marcarGuardado(); }); ok(!err.length, 'sin errores', err); await D.close().catch(() => {});
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').slice(-20).join('\n')); } catch (x) { } }
  finally { try { b && await b.close(); } catch (e) { } try { process.kill(-app.pid); } catch (e) { } await espera(600); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
