/* DAWning (Linux) · los efectos y los medidores de DUSKing con el motor nativo
   (24-dic-2026). Lo mismo que `_pruebas/probar_dusking_2.mjs` y
   `probar_dusking_medida.mjs` miran en Chrome, pero con el grafo de Rust: que lo
   de sin efectos va a la vez que lo demás, que la Escucha no toca lo que se
   mide, que los medidores en marcha dicen lo que la medida de antes, que
   la referencia suena, y que los medidores se van a su ventana y vuelven.

   Con la máquina ocupada las lecturas pillan el grafo a medio rehacer y falla:
   hay que correrla sola.

     jackd --no-realtime -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-dusking-efectos.js DAWning-linux-x64 */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9335;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-dusk2-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8138', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(200); } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) mal.push(m); };
const casi = (x, y, m) => x != null && Math.abs(x - y) <= m;
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const paginas = b => b.contexts().flatMap(c => c.pages());

(async () => {
  const app = spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ], { stdio: 'ignore', env: ENV, detached: true }); let b = null;
  try {
    b = await hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000); if (!b) throw new Error('la app no abre el puerto de depuración');
    const una = dusk => hasta(async () => { const p = paginas(b).find(p => p.url().includes('dawning.html') && p.url().includes('?dusking') === dusk); return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && !!E) && p; }, 30000);
    const D = await una(false); await D.evaluate(() => { localStorage.setItem('dawning.idioma', 'es'); dawningNativo.programa('dusking'); });
    const K = await una(true); if (!K) throw new Error('no aparece DUSKing'); await D.close();
    const err = []; K.on('pageerror', e => err.push(e.message)); K.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
    const m = await K.evaluate(async () => { AUD.motor = 'nativo'; await initAudio(); return { nativo: !!ctx.__nativo, sr: ctx.sampleRate }; }); ok(m.nativo, 'con el motor nativo', m);
    await K.evaluate(async () => {
      window.__esp = ms => new Promise(r => setTimeout(r, ms));
      window.__wav = (nombre, dB, seg, f, ruido) => { const sr = 48000, N = seg * sr, b = new DataView(new ArrayBuffer(44 + N * 4)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), k = 32767 * Math.pow(10, dB / 20);
        s(0, 'RIFF'); b.setUint32(4, 36 + N * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, N * 4, true);
        let r = 7; const az = () => (r = r * 16807 % 2147483647) / 2147483647 - 0.5; for (let i = 0; i < N; i++) { const v = k * Math.sin(i * f * 2 * Math.PI / sr); b.setInt16(44 + i * 4, Math.round(v + (ruido || 0) * az()), true); b.setInt16(46 + i * 4, Math.round(v - (ruido || 0) * az()), true); } return new File([b.buffer], nombre, { type: 'audio/wav' }); };
      await DK.anadir([__wav('Uno.wav', -14, 30, 997, 60), __wav('Dos.wav', -20, 12, 500, 4000)], 0);
    });
    await hasta(() => K.evaluate(() => ctx.currentTime > 0.2)); const antes = await hasta(() => K.evaluate(() => P.tracks.every(t => t.dusk.med && t.dusk.med.i != null) && P.tracks.map(t => t.dusk.med.i))); ok(antes && casi(antes[0], -14, 0.05), 'los temas se miden solos', antes);
    const r = await K.evaluate(async () => {
      const o = {}, N = 32768, pk = nodo => { const a = ctx.createAnalyser(); a.fftSize = N; nodo.connect(a); return a; };
      /* El analizador nativo da lo que llegó tras la lectura anterior: se lee dos veces. */
      const lee = async a => { const v = new Float32Array(N); a.getFloatTimeDomainData(v); await __esp(120); a.getFloatTimeDomainData(v); let m = 0, e = 0; v.forEach(x => { m = Math.max(m, Math.abs(x)); e += x * x; }); return { p: m, r: Math.sqrt(e / N) }; }, rel = async (a, b) => { const [x, y] = await Promise.all([lee(a), lee(b)]); return 20 * Math.log10(x.r / y.r); };
      DK.ir(0); play(); await __esp(1200); const x = E.oir, dif = ctx.createGain(), neg = ctx.createGain(); neg.gain.value = -1; x.crudoVol.connect(neg).connect(dif);
      let aD, aM, aS, sal; const alt = async () => { await __esp(150); E.masterGain.connect(dif); aD = pk(dif); aM = pk(E.masterGain); aS = pk(x.dim); sal = pk(E.nodes.get(OIR.escucha().id).out); await __esp(1300); };
      await alt(); o.nada = [(await lee(aD)).p, (await lee(aM)).p, await rel(aS, aM)];
      const m = OIR.med.master; DK.reiniciar(); await __esp(3600); o.med = [m.m, m.s, m.i, 20 * Math.log10(m.tp)];
      const l = newDevice('limiter'); l.params.thr = 0; l.params.ceil = 0; P.tracks[0].chain.push(l); E.rehacerCadenas(); await alt(); o.S = E.pdc.S; o.lim = [(await lee(aD)).p, (await lee(aM)).p];
      const u = newDevice('util'); u.params.gain = 6; P.master.chain.push(u); E.rehacerCadenas(); await alt(); o.con = await rel(aS, aM);
      OIR.cambiar('sinEfectos'); await __esp(1000); o.sin = await rel(aS, aM); OIR.cambiar('atenuar'); await __esp(1000); o.aten = await rel(aS, aM); OIR.cambiar('atenuar'); OIR.cambiar('sinEfectos');
      const e = newDevice('util'); e.params.gain = -12; OIR.escucha().chain.push(e); E.rehacerCadenas(); await alt(); o.esc = await rel(sal, aM); o.i = m.m;
      o.anL = (() => { const v = new Float32Array(x.anL.frequencyBinCount); x.anL.getFloatFrequencyData(v); x.anL.getFloatFrequencyData(v); return Math.max(...v); })();
      stop(); return o; });
    ok(r.nada[0] < 1e-6 && r.nada[1] > 0.1 && casi(r.nada[2], 0, 0.02), 'sin efectos, lo de antes y lo de después son lo mismo', r.nada);
    ok([r.med[0], r.med[1], r.med[2]].every(v => casi(v, antes[0], 0.1)) && casi(r.med[3], -14, 0.2), 'en marcha, los medidores dicen lo medido de antes', [r.med, antes]);
    ok(r.S > 0 && r.lim[0] < r.lim[1] * 5e-3, 'con un efecto que tarda, las dos señales siguen a la vez', [r.S, r.lim]);
    ok(casi(r.con, 0, 0.05) && casi(r.sin, -6, 0.15) && casi(r.aten, -26, 0.2), 'Sin efectos y Atenuar', [r.con, r.sin, r.aten]);
    ok(casi(r.esc, -12, 0.2) && casi(r.i, antes[0] + 6, 0.15), 'la cadena de la Escucha no llega a los medidores', [r.esc, r.i]); ok(r.anL > -40, 'el analizador del panel recibe señal', r.anL);
    const q = await K.evaluate(async () => { const t = P.tracks[0]; DK.sonoridadAlDia(true); await MEDIDA.tema(P, t); DK.sonoridadAlDia(true); return t.dusk.med.i; }); ok(casi(q, antes[0] + 6, 0.05), 'medir con efectos: el render, y sus 6 dB', q);
    /* Con plugins de verdad, si la app lleva el ayudante y hay alguno instalado (`apt install dpf-plugins-clap`). */
    const pl = await K.evaluate(async () => { if (typeof plEscanear !== 'function') return null; try { plEscanear(); } catch (e) { return null; } for (let i = 0; i < 100 && !(PL.lista || []).length; i++) await __esp(200); await __esp(1500); return (PL.lista || []).filter(x => x.t === 'efecto').map(x => x.f + ' ' + x.n); });
    if (pl && pl.length) {
      const u = await K.evaluate(async () => {
        const o = {}, q = (PL.lista || []).filter(x => x.t === 'efecto'), x = q.find(x => /bitcrush/i.test(x.n) && x.f === 'CLAP') || q[0], y = q.find(x => /3 ?band ?eq/i.test(x.n)) || q[0], de = z => ({ k: 'fx', t: 'plugin', pl: { f: z.f, r: z.r, u: z.u, n: z.n, v: z.v } });
        P.tracks[1].chain = []; P.tracks[0].chain = []; P.master.chain = []; OIR.escucha().chain = []; E.rebuild(); await dropPayload(de(x), 1, 0); await dropPayload(de(y), -1, 0); await dropPayload(de(y), -10, 0); o.c = [P.tracks[1].chain, P.master.chain, OIR.escucha().chain].map(c => c.map(d => d.params.pn)); await __esp(2500);
        o.antes = (P.tracks[1].dusk.med || {}).i; await MEDIDA.tema(P, P.tracks[1]); DK.sonoridadAlDia(true); o.medida = P.tracks[1].dusk.med.i;
        DK.ir(DISCO.clip(P.tracks[1]).start + 0.5); play(); await __esp(1500); DK.reiniciar(); await __esp(5000); o.viva = OIR.med.master.i; o.toca = E.playing; stop(); return o; });
      ok(u.c.every(c => c.length === 1), 'plugins en las tres cadenas: ' + u.c.join(' · '), u);
      ok(u.toca && u.medida != null && Math.abs(u.medida - u.antes) > 0.2 && casi(u.medida, u.viva, 0.3), 'medir pasa por los plugins: lo mismo que en marcha', u);
    } else console.log('--  sin plugins instalados: esa parte no se prueba');
    const f = await K.evaluate(async () => { const dt = new DataTransfer(); dt.items.add(__wav('Ref.wav', -10, 8, 800)); document.querySelector('#dkMed').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
      for (let i = 0; i < 60 && !(P.dusking.refs && P.dusking.refs[0] && P.dusking.refs[0].lufs != null); i++) await __esp(100); DK.ir(0); play(); await __esp(1600); const a = ctx.createAnalyser(); a.fftSize = 32768; E.oir.dim.connect(a); await __esp(900); const v = new Float32Array(32768); a.getFloatTimeDomainData(v); await __esp(120); a.getFloatTimeDomainData(v); const r = 10 * Math.log10(v.reduce((s, x) => s + x * x, 0) / v.length) + 3.01; stop(); return [OIR.fuente, r, P.tracks.length]; });
    ok(f[0] === 'ref' && casi(f[1], -10, 0.2) && f[2] === 2, 'la referencia suena y no entra en el disco', f);
    await K.evaluate(() => DK.medidoresEnVentana()); const w = await hasta(async () => { for (const p of paginas(b)) if (p !== K && /Medidores/.test(await p.title())) return p; }, 8000);
    ok(!!w && !await K.evaluate(() => !!document.querySelector('#dkMed')), 'los medidores se van a su ventana');
    if (w) { await K.evaluate(() => { DK.ir(0); play(); }); await espera(1200); await K.evaluate(() => stop()); await K.evaluate(() => DK.medidoresEnVentana()); ok(!!await hasta(() => K.evaluate(() => !!document.querySelector('#dkMed') && !DK.ventanaMedidores()), 5000), 'y vuelven'); }
    await K.evaluate(() => DK.medidoresEnVentana()); await espera(900); await K.evaluate(() => marcarGuardado()); await K.close().catch(() => {});
    ok(!!await hasta(() => app.exitCode !== null || app.signalCode, 10000), 'cerrar DUSKing se lleva la ventana de los medidores, y la app sale', paginas(b).map(p => p.url()));
    ok(!err.length, 'sin errores', err);
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').slice(-20).join('\n')); } catch (x) { } }
  finally { try { b && await b.close(); } catch (e) { } try { process.kill(-app.pid); } catch (e) { } await espera(600); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
