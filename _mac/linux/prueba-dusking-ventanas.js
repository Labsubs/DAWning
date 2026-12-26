/* DAWning (Linux) · las ventanas de efecto de DUSKing con plugins de verdad
   (25-dic-2026). `_pruebas/probar_dusking_ventanas.mjs` lo mira en Chrome con un
   plugin de mentira; aquí un clic en la ficha tiene que abrir la ventana del plugin
   que lleva el ayudante, otro traerla delante, y el menú cerrarla. Necesita algún
   plugin con ventana (`apt install dpf-plugins-clap`).

     jackd --no-realtime -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-dusking-ventanas.js DAWning-linux-x64 [captura.png] */
'use strict';
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9336;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-dusk3-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8139', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(200); } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) mal.push(m); };
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const paginas = b => b.contexts().flatMap(c => c.pages());

(async () => {
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ], { stdio: 'ignore', env: ENV, detached: true }); let b = null;
  try {
    b = await hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000); if (!b) throw new Error('la app no abre el puerto de depuración');
    const una = dusk => hasta(async () => { const p = paginas(b).find(p => p.url().includes('dawning.html') && p.url().includes('?dusking') === dusk); return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && !!E.nodes) ? p : null; }, 40000);
    const D = await una(false); await D.evaluate(() => { localStorage.setItem('dawning.idioma', 'es'); dawningNativo.programa('dusking'); });
    const K = await una(true); if (!K) throw new Error('no aparece DUSKing'); await D.close();
    const err = []; K.on('pageerror', e => err.push(e.message)); K.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
    await K.evaluate(async () => {
      window.__esp = ms => new Promise(r => setTimeout(r, ms)); AUD.motor = 'nativo'; await initAudio();
      const sr = 48000, N = 6 * sr, v = new DataView(new ArrayBuffer(44 + N * 4)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      s(0, 'RIFF'); v.setUint32(4, 36 + N * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, N * 4, true);
      for (let i = 0; i < N; i++) { const x = 6000 * Math.sin(i * 440 * 2 * Math.PI / sr) | 0; v.setInt16(44 + i * 4, x, true); v.setInt16(46 + i * 4, x, true); }
      await DK.anadir([new File([v.buffer], 'Uno.wav', { type: 'audio/wav' })], 0); DK.elegir(P.tracks[0].id);
      plEscanear(); for (let i = 0; i < 100 && !(PL.lista || []).length; i++) await __esp(200); await __esp(1500);
    });
    const pl = await K.evaluate(async () => {
      const q = PL.lista.filter(x => x.t === 'efecto'), x = q.find(x => /3 ?band ?eq/i.test(x.n) && x.f === 'CLAP') || q[0]; if (!x) return null;
      await dropPayload({ k: 'fx', t: 'plugin', pl: { f: x.f, r: x.r, u: x.u, n: x.n, v: x.v, t: x.t } }, 0, 0); return x.f + ' ' + x.n;
    });
    ok(!!pl, 'hay un plugin que probar: ' + pl); if (!pl) throw new Error('sin plugins');
    const est = () => K.evaluate(() => { const d = P.tracks[0].chain[0], v = PL_VIVO.get(d.id) || {}; return { e: v.estado, v: !!v.ventana, f: document.querySelectorAll('.dkvent').length, ficha: document.querySelector('.dkcad .dev').classList.contains('abierta') }; });
    ok(!!await hasta(async () => (await est()).e === 'listo'), 'cargado', await est());
    const ayuda = () => { const r = spawnSync('bash', ['-c', 'xwininfo -root -tree 2>/dev/null || true']); return String(r.stdout); };
    await K.evaluate(() => { const v = document.querySelector('.dkcad .dev').getBoundingClientRect(); window.__o = []; const h = manejadorDe(P.tracks[0].chain[0]), s = h.ventana; h.ventana = x => { __o.push(x); s(x); }; return v.width; });
    /* el cuadro de elegir disco, si ha salido */
    const velo = await K.evaluate(() => { const v = $('#veil'), t = v.classList.contains('on') ? v.innerText.slice(0, 80) : ''; v.classList.remove('on'); return t; }); if (velo) console.log('--  había un cuadro delante: ' + velo.replace(/\n/g, ' · '));
    const f = K.locator('.dkcad .dev').first(); await f.click({ timeout: 6000 }); let r = await hasta(async () => { const e = await est(); return e.v && e.ficha ? e : null; }, 10000);
    ok(r && !r.f, 'un clic abre la ventana del plugin, no la nuestra', [r, await est()]);
    if (process.argv[3]) { await espera(900); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-video_size', '1920x1080', '-i', process.env.DISPLAY, '-frames:v', '1', process.argv[3]]); console.log(ayuda().split('\n').filter(l => /DUSKing|EQ/i.test(l)).slice(0, 5).join('\n')); }
    await f.click(); await espera(500); r = await est(); ok(r.v && (await K.evaluate(() => __o.join())) === 'true,true', 'otro clic la deja abierta', r);
    await f.click({ button: 'right' }); await K.locator('#ctx').getByText('Cerrar su ventana').click(); ok(!!await hasta(async () => { const e = await est(); return !e.v && !e.ficha; }, 6000), 'y su menú la cierra', await est());
    await K.evaluate(() => { P.tracks[0].chain.push(newDevice('eq4')); E.rehacerCadenas(); renderAll(); }); await espera(500); await K.locator('.dkcad .dev').nth(1).click(); await espera(300); r = await est(); ok(r.f === 1, 'y la de uno de DAWning, flotante', r);
    await K.evaluate(() => { DK.vent.cerrarTodas(); marcarGuardado(); }); ok(!err.length, 'sin errores', err); await K.close().catch(() => {});
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').slice(-20).join('\n')); } catch (x) { } }
  finally { try { b && await b.close(); } catch (e) { } try { process.kill(-app.pid); } catch (e) { } await espera(600); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
