/* DAWning (Linux) · publicar desde DUSKing con el motor nativo (24-dic-2026).
   Lo de `_pruebas/probar_dusking_4.mjs`, en lo que cambia dentro de la app: los
   archivos de verdad en una carpeta de verdad, los plugins —que se tocan en el
   proceso de al lado y tienen que llevar los mandos que se ven—, la portada por
   la ruta de los proyectos y volver a publicar encima.

   Con la máquina ocupada falla: hay que correrla sola. Con ffprobe en la ruta
   comprueba además lo que leen otros programas.

     jackd --no-realtime -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-dusking-publicar.js DAWning-linux-x64 */
'use strict';
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9337;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-dusk4-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8138', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(200); } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x).slice(0, 900))); if (!c) mal.push(m); };
const casi = (x, y, m) => x != null && Math.abs(x - y) <= m;
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const paginas = b => b.contexts().flatMap(c => c.pages());
const sonda = f => { const r = spawnSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', f], { encoding: 'utf8' }); if (r.error) return null; const j = JSON.parse(r.stdout), a = j.streams.find(s => s.codec_type === 'audio'); return { sr: +a.sample_rate, codec: a.codec_name, t: Object.fromEntries(Object.entries({ ...a.tags, ...j.format.tags }).map(([k, v]) => [k.toLowerCase(), v])), img: j.streams.filter(s => s.codec_type === 'video').length }; };

(async () => {
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ], { stdio: 'ignore', env: ENV, detached: true }); let b = null;
  try {
    b = await hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000); if (!b) throw new Error('la app no abre el puerto de depuración');
    const una = dusk => hasta(async () => { const p = paginas(b).find(p => p.url().includes('dawning.html') && p.url().includes('?dusking') === dusk); return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && !!E) && p; }, 30000);
    const D = await una(false); await D.evaluate(() => { localStorage.setItem('dawning.idioma', 'es'); dawningNativo.programa('dusking'); });
    const K = await una(true); if (!K) throw new Error('no aparece DUSKing'); await D.close();
    const err = []; K.on('pageerror', e => err.push(e.message)); K.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
    const m = await K.evaluate(async () => { AUD.motor = 'nativo'; await initAudio(); return { nativo: !!ctx.__nativo, sr: ctx.sampleRate }; }); ok(m.nativo, 'con el motor nativo', m);
    /* El disco: dos temas, uno a otra frecuencia, en una carpeta que da la app. */
    const r = await K.evaluate(async () => {
      window.__esp = ms => new Promise(r => setTimeout(r, ms));
      window.__wav = (nombre, amp, seg, f, sr) => { const N = seg * sr, u = new Uint8Array(44 + N * 6), v = new DataView(u.buffer); u.set(cabeceraWAV(N, 2, 3, sr, 24)); let o = 44, s = 7; const az = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x3fffffff - 1; };
        for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) { const q = Math.round(8388607 * amp * (0.9 * Math.sin(2 * Math.PI * f * i / sr) + 0.05 * az())); v.setUint16(o, q & 0xFFFF, true); v.setInt8(o + 2, q >> 16); o += 3; } return new File([u], nombre, { type: 'audio/wav' }); };
      window.__raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('disco', { create: true }); window.showDirectoryPicker = async () => __raiz;
      await DK.anadir([__wav('Uno.wav', 0.3, 8, 440, 48000), __wav('Dos.wav', 0.3, 6, 660, 44100)], 0); Object.assign(P.dusking, { titulo: 'Prueba', artista: 'Pina' }); P.tracks[0].dusk.isrc = 'ESA1B2600001';
      window.__pub = async op => { const d = await __raiz.getDirectoryHandle('Publicado', { create: true }), o = { temas: Object.assign({ si: true, fmt: 'wav', bits: 24, kbps: 320, sr: 0, como: 'seguidos', nivel: 'igual', nombre: 'n' }, op.temas), disco: Object.assign({ si: false, fmt: 'wav', bits: 24, sr: 0 }, op.disco), informe: { si: true }, dither: 0 }; const t0 = performance.now(), R = await DK.publicar(o, d, () => {}, () => false); window.__R = R; return { ms: performance.now() - t0, t: R.temas.map(f => [f.nombre, f.muestras, f.sr, f.med.i, f.med.tp]), av: R.avisos.map(a => a.x), sob: R.sobran.map(x => x.nombre) }; };
      window.__baja = async (c, x) => { const d = await (await __raiz.getDirectoryHandle('Publicado')).getDirectoryHandle(c), u = new Uint8Array(await (await (await d.getFileHandle(x)).getFile()).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 30000) t += String.fromCharCode(...u.subarray(i, i + 30000)); return btoa(t); };
      return P.tracks.length;
    }); ok(r === 2, 'un disco de dos temas');
    const s0 = await K.evaluate(() => __pub({ disco: { si: true, bits: 16, sr: 44100 } }));
    ok(s0.t[0][1] === 480000 && casi(s0.t[1][1], 288000, 200) && s0.t.every(t => t[2] === 48000 && casi(t[4], 20 * Math.log10(0.3 * 0.95), 0.6)), 'publica los temas y el disco', s0);
    const saca = async (c, x) => { const f = path.join(CASA, x); fs.writeFileSync(f, Buffer.from(await K.evaluate(([c, x]) => __baja(c, x), [c, x]), 'base64')); return f; };
    const f0 = sonda(await saca('Temas WAV 24 bits 48 kHz', '01 Uno.wav')); if (f0) ok(f0.t.tsrc === 'ESA1B2600001' && f0.t.title === 'Uno' && f0.t.album === 'Prueba', 'con sus datos dentro', f0);
    /* Los plugins: los mandos que se ven son los que suenan en lo publicado. */
    const pl = await K.evaluate(async () => { if (typeof plEscanear !== 'function') return null; try { plEscanear(); } catch (e) { return null; } for (let i = 0; i < 100 && !(PL.lista || []).length; i++) await __esp(200); await __esp(1500); return (PL.lista || []).filter(x => x.t === 'efecto').map(x => x.f + ' ' + x.n); });
    if (pl && pl.length) {
      const u = await K.evaluate(async () => {
        const o = {}, q = PL.lista.filter(x => x.t === 'efecto'), x = q.find(x => /3 ?band ?eq/i.test(x.n) && x.f === 'CLAP') || q[0], de = z => ({ k: 'fx', t: 'plugin', pl: { f: z.f, r: z.r, u: z.u, n: z.n, v: z.v } });
        await dropPayload(de(x), -1, 0); await __esp(2500); const d = P.master.chain[0]; o.n = d.params.pn; o.a = (await __pub({})).t.map(t => t[3]);
        /* Su volumen, abajo 12 dB sin pasar por la página, y a publicar en el acto. */
        const h = manejadorDe(d); if (/3 Band EQ/.test(o.n)) { h.node.port.postMessage({ t: 'p', id: 3, v: 0.25 }); await __esp(60); o.b = (await __pub({})).t.map(t => t[3]); }
        return o; });
      ok(u.a && u.a.every((x, i) => casi(x, s0.t[i][3], 0.6)), 'con un plugin en el máster (' + u.n + ')', [u, s0.t]);
      if (u.b) ok(u.b.every((x, i) => casi(x, u.a[i] - 12, 0.3)), 'lo último que se le tocó va en lo publicado', u);
    } else console.log('--  sin plugins instalados: esa parte no se prueba');
    const c = await K.evaluate(async () => { P.tracks[1].name = 'Otro'; const q = await __pub({}); for (const x of __R.sobran) await x.quitar(); return q; }); ok(c.sob.join() === '02 Dos.wav', 'al publicar encima, dice lo que sobra', c);
    const d = await K.evaluate(async () => { const m = newDevice('limiter'); P.master.chain = [m]; E.rehacerCadenas(); P.dusking.objetivo = -16; return __pub({ temas: { fmt: 'mp3', como: 'solos', nivel: 'tema' } }); }); ok(d.t.every(t => casi(t[3], -16, 0.3) || casi(t[4], -1, 0.3)) && casi(d.t[1][1], 288000, 200), 'por su cuenta, en MP3 y al objetivo', d);
    await K.evaluate(() => { DK.verInforme(__R); }); await espera(400); ok(await K.evaluate(() => /Prueba/.test(document.querySelector('.dkinf iframe').contentDocument.body.textContent)), 'el informe se ve'); await K.evaluate(() => closeModal());
    /* Que tras publicar todo siga sonando. */
    const e = await K.evaluate(async () => { DK.ir(0); play(); await __esp(1200); const a = ctx.createAnalyser(); a.fftSize = 32768; E.masterGain.connect(a); await __esp(800); const v = new Float32Array(32768); a.getFloatTimeDomainData(v); await __esp(120); a.getFloatTimeDomainData(v); stop(); return Math.max(...v); }); ok(e > 0.2, 'y después se sigue oyendo', e);
    await K.evaluate(() => marcarGuardado()); await K.close().catch(() => {}); ok(!!await hasta(() => app.exitCode !== null || app.signalCode, 10000), 'y la app sale'); ok(!err.length, 'sin errores', err);
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').slice(-20).join('\n')); } catch (x) { } }
  finally { try { b && await b.close(); } catch (e) { } try { process.kill(-app.pid); } catch (e) { } await espera(600); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
