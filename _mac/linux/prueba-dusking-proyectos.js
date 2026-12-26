/* DAWning (Linux) · la ida y vuelta entre DAWning y DUSKing en la aplicación
   (24-dic-2026). Lo mismo que `_pruebas/probar_dusking_3.mjs` mira en Chrome, en
   lo que aquí es distinto: el taller es una ventana escondida con su motor, los
   plugins suenan en la mezcla, y cada programa abre al otro si está cerrado.

   Sola, como las otras dos de DUSKing:

     jackd --no-realtime -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-dusking-proyectos.js DAWning-linux-x64 */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9336;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-dusk3-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8139', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(100); } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) mal.push(m); };
const T = Date.now();
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const paginas = b => b.contexts().flatMap(c => c.pages()).filter(p => p.url().includes('dawning.html'));
const talleres = b => paginas(b).filter(p => p.url().includes('?taller=')).length;

(async () => {
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ], { stdio: 'ignore', env: ENV, detached: true }); let b = null;
  try {
    b = await hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000); if (!b) throw new Error('la app no abre el puerto de depuración');
    const err = [], una = async dusk => {
      const p = await hasta(async () => { const p = paginas(b).find(p => !p.url().includes('?taller') && p.url().includes('?dusking') === dusk); return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && !!E && !!ctx && (!DUSK || !!DK.dom)) ? p : null; }, 60000);
      if (p) { const q = (dusk ? 'DUSKing ' : 'DAWning ') + ((Date.now() - T) / 1000).toFixed(1) + ' '; p.on('pageerror', e => err.push([q, ((Date.now() - T) / 1000).toFixed(1), e.message])); p.on('console', m => { if (m.type() === 'error') err.push([q, ((Date.now() - T) / 1000).toFixed(1), m.text().slice(0, 300)]); }); }
      return p;
    };
    let D = await una(false); await hasta(() => D.evaluate(() => !!E.masterGain)); await espera(1000);      // que acabe de arrancar antes de cambiarle el motor
    await D.evaluate(() => { localStorage.setItem('dawning.idioma', 'es'); });
    const m = await D.evaluate(async () => { AUD.motor = 'nativo'; localStorage.setItem('dawning.audio', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('dawning.audio') || '{}'), { motor: 'nativo' }))); await initAudio(); return { nativo: !!ctx.__nativo, sr: ctx.sampleRate, taller: !!dawningNativo.taller }; });
    ok(m.nativo && m.taller, 'DAWning con el motor nativo', m);
    const pl = await D.evaluate(async () => { const esp = ms => new Promise(r => setTimeout(r, ms)); if (typeof plEscanear !== 'function') return null; try { plEscanear(); } catch (e) { return null; } for (let i = 0; i < 100 && !(PL.lista || []).length; i++) await esp(200); await esp(1500); return (PL.lista || []).filter(x => x.t === 'efecto').length; });
    /* un proyecto en su carpeta: un tono, y un plugin si lo hay */
    const g = await D.evaluate(async () => {
      const raiz = await navigator.storage.getDirectory(), dw = await raiz.getDirectoryHandle('DAWning', { create: true });
      DWC.dir = dw; DWC.estado = 'abierta'; for (const s of DWC_SUBS) await dwcSub(s); await idbGuardar('sesion', 'carpetaDawning', dw);
      P.name = 'Rada'; P.bpm = 120; P.tempo = [{ b: 0, bpm: 120, curva: 0 }]; tempoInvalidar();
      const sr = ctx.sampleRate, N = sr * 6, buf = ctx.createBuffer(2, N, sr); for (let c = 0; c < 2; c++) { const x = buf.getChannelData(c); for (let i = 0; i < N; i++) x[i] = 0.4 * Math.sin(2 * Math.PI * 220 * i / sr); }
      const id = addBuffer(buf, 'Tono.wav'); P.tracks = [newTrack('audio', 'Tono', 0)];
      P.tracks[0].clips = [{ id: uid('c'), name: 'g', bufId: id, start: 0, offset: 0, len: 12, loop: false, loopLen: 12, fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: 120, transpose: 0, wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
      E.rebuild(); const z = (PL.lista || []).filter(x => x.t === 'efecto').find(x => /bitcrush/i.test(x.n) && x.f === 'CLAP');
      if (z) { await dropPayload({ k: 'fx', t: 'plugin', pl: { f: z.f, r: z.r, u: z.u, n: z.n, v: z.v } }, 0, 0); await new Promise(r => setTimeout(r, 2500)); }
      const pr = await dwcSub('Proyectos'); window.showDirectoryPicker = async () => pr; await saveAsFolder('24', true);
      const r = await renderRangoA(sr, false, 0, 12, 1, null);
      const seco = new Float32Array(N).map((v, i) => 0.4 * Math.sin(2 * Math.PI * 220 * i / sr)), y = r.getChannelData(0); let d = 0; for (let i = 0; i < N; i++) d = Math.max(d, Math.abs(y[i] - seco[i]));
      window.__sr = sr; return { guardado: !MOD && PROJDIR && PROJDIR.name, plugin: z ? P.tracks[0].chain.map(d => d.params.pn).join() : '', cambia: d, mitad: Array.from(y.subarray(sr, sr + 4096)) };
    });
    ok(g.guardado === 'Rada Project', 'un proyecto guardado en su carpeta' + (g.plugin ? ', con ' + g.plugin : ''), [g.guardado, pl]);
    if (g.plugin) ok(g.cambia > 0.001, 'y el plugin se oye en su exportación', g.cambia); else console.log('--  sin plugins instalados: esa parte no se prueba');

    await D.evaluate(() => dawningNativo.programa('dusking')); let K = await una(true); if (!K) throw new Error('no aparece DUSKing'); await hasta(() => K.evaluate(() => !!E.masterGain)); await espera(1000);
    await K.evaluate(async () => { AUD.motor = 'nativo'; await initAudio(); }); await hasta(() => K.evaluate(() => ctx.currentTime > 0.2));
    /* añadirlo: el taller, escondido */
    const T0 = Date.now(); let hubo = 0;
    const pon = K.evaluate(async () => { const pr = await dwcSub('Proyectos'), h = await pr.getDirectoryHandle('Rada Project'); await DK.soltar({ dataTransfer: { getData: () => '', files: [], items: [{ kind: 'file', getAsFileSystemHandle: async () => h }] } }, 0); return true; });
    await hasta(() => { hubo = Math.max(hubo, talleres(b)); return hubo; }, 8000);
    const visto = await K.evaluate(() => document.visibilityState + ' ' + document.querySelectorAll('iframe').length);
    await pon; await hasta(() => K.evaluate(() => P.tracks.length === 1 && !DK.trabajos().length), 60000); const seg = (Date.now() - T0) / 1000;
    const e1 = await K.evaluate(async () => { const t = P.tracks[0], q = P.dusking.proys[t.dusk.k], b = BUFFERS.get(t.clips[0].bufId), x = b.disco ? await clipDiscoTrozoReal(b, 0, b.duration) : b; return { n: t.name, arch: t.dusk.arch, dur: t.dusk.dur, avisos: q.avisos, faltan: q.faltan, y: Array.from(x.getChannelData(0).subarray(ctx.sampleRate, ctx.sampleRate + 4096)) }; });
    ok(hubo === 1 && visto === 'visible 0', 'el taller es una ventana aparte, y DUSKing sigue delante', [hubo, visto]);
    ok(e1.n === 'Rada' && e1.dur > 5.9 && !(e1.avisos || []).length && !e1.faltan, 'el proyecto entra, sin avisos (' + seg.toFixed(1) + ' s)', { ...e1, y: 0 });
    /* Guardado a 24 bits, y el plugin redondea a escalones: alguna muestra cae en el de al lado. */
    const otras = e1.y.filter((v, i) => Math.abs(v - g.mitad[i]) > 1e-5).length;
    ok(otras < 12, 'y suena como la exportación de DAWning, plugin incluido', otras);
    ok(!!await hasta(() => talleres(b) === 0, 5000), 'al acabar, el taller se va');
    /* guardar en DAWning, y refrescar mientras DUSKing suena */
    await D.evaluate(async () => { H.push(); P.tracks[0].clips[0].len = 8; await guardarDondeEsta(); });
    const est = (i, e, ms) => hasta(() => K.evaluate(([i, e]) => { const f = document.querySelectorAll('.dkfila:not(.nuevo)')[i]; return f && f.querySelector('.dkest').dataset.e === e; }, [i, e]), ms || 8000);
    ok(!!await est(0, 'cambio'), 'guardar en DAWning: «Ha cambiado»');
    await K.evaluate(() => { DK.ir(0); play(); }); await espera(600);
    const s = await K.evaluate(async () => { const a = E.position(); DK.refrescar([P.tracks[0].dusk.k]); await new Promise(r => setTimeout(r, 1200)); return [E.playing, E.position() - a]; });
    ok(s[0] && s[1] > 0.9, 'refrescar no para lo que suena', s);
    ok(!!await est(0, 'dia', 60000) && Math.abs(await K.evaluate(() => P.tracks[0].dusk.dur) - 4) < 0.7, 'y el tema se pone al día', await K.evaluate(() => P.tracks[0].dusk.dur)); await K.evaluate(() => stop());
    /* DAWning cerrado: Abrir en DAWning lo arranca */
    await D.evaluate(() => { MOD = false; }); await D.close({ runBeforeUnload: false }).catch(() => {}); await hasta(() => paginas(b).length === 1, 8000);
    ok(paginas(b).length === 1 && app.exitCode === null, 'se cierra DAWning y DUSKing sigue', paginas(b).map(p => p.url()));
    await K.evaluate(() => { DK.elegir(P.tracks[0].id); DK.abrirProyecto(P.tracks[0]); }); D = await una(false);
    ok(!!D && !!await hasta(() => D.evaluate(() => PROJDIR && PROJDIR.name === 'Rada Project' && P.tracks[0].clips[0].len === 8), 20000), 'Abrir en DAWning lo arranca con el proyecto puesto', D && await D.evaluate(() => [PROJDIR && PROJDIR.name, P.name]));
    if (g.plugin) ok(await D.evaluate(() => P.tracks[0].chain.length) === 1, 'y con su plugin');
    /* DUSKing cerrado: Enviar lo arranca */
    await K.evaluate(() => { marcarGuardado(); }); await K.close({ runBeforeUnload: false }).catch(() => {}); await hasta(() => paginas(b).length === 1, 8000);
    await D.evaluate(() => { DK.enviar(); }); await hasta(() => D.evaluate(() => !!document.querySelector('#dvM'))); await D.locator('#modal .foot button', { hasText: 'Enviar' }).last().click(); K = await una(true);
    ok(!!K && !!await hasta(() => K.evaluate(() => P.tracks.length > 0 && P.tracks.some(t => t.name === 'Rada')), 30000), 'Enviar a DUSKing lo arranca, y el tema está en la lista', K && await K.evaluate(() => P.tracks.map(t => t.name)));
    /* cerrar DUSKing con una mezcla a medias: el taller se va con él, y la aplicación sale */
    await D.evaluate(() => { MOD = false; }); await D.close({ runBeforeUnload: false }).catch(() => {});
    await K.evaluate(() => { const t = P.tracks.find(t => t.dusk.k); DK.refrescar([t.dusk.k]); }); const habia = await hasta(() => talleres(b), 6000);
    await K.evaluate(() => marcarGuardado()); await K.close({ runBeforeUnload: false }).catch(() => {});
    ok(!!habia && !!await hasta(() => app.exitCode !== null || app.signalCode, 12000), 'cerrar DUSKing a media mezcla se lleva el taller, y la aplicación sale', [habia, paginas(b).map(p => p.url())]);
    ok(!err.length, 'sin errores', err);
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').slice(-20).join('\n')); } catch (x) { } }
  finally { try { b && await Promise.race([b.close(), espera(2000)]); } catch (e) { } try { process.kill(-app.pid); } catch (e) { } await espera(600); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
