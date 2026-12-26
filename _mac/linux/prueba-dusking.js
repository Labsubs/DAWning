/* DAWning (Linux) · prueba de los dos programas en la app (DUSKing, 23-dic-2026).
   Lo que el navegador no puede probar: que Ventana ▸ DUSKing abre su ventana, que
   cada una tiene su motor nativo y suena, que al tocar en una para la otra, que
   un .dusking abierto desde fuera llega a DUSKing con sus audios, que cerrar una
   ventana sólo se lleva su motor, y que arrancar con un .dusking abre sólo DUSKing.

     jackd -d dummy -r 48000 -p 256 &
     xvfb-run -s "-screen 0 1920x1080x24" node _mac/linux/prueba-dusking.js DAWning-linux-x64

   Pide playwright (habla con las páginas por CDP). Usa una carpeta de ajustes suya. */
'use strict';
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'DAWning-linux-x64'), PUERTO = 9334;
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), 'dwn-dusk-'));
const ENV = { ...process.env, DAWNING_LOG: '1', DAWNING_PUERTO: '8137', XDG_STATE_HOME: path.join(CASA, 'state'), XDG_CONFIG_HOME: path.join(CASA, 'config') };
const LOG = path.join(CASA, 'state', 'DAWning', 'mac.log');
const espera = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, ms = 20000) => { const z = Date.now() + ms; for (;;) { let r = null; try { r = await f(); } catch (e) { r = null; } if (r) return r; if (Date.now() > z) return null; await espera(200); } };
const log = () => { try { return fs.readFileSync(LOG, 'utf8'); } catch (e) { return ''; } };
let n = 0; const mal = [];
const ok = (c, m, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + m + (c || x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) mal.push(m); };
const motores = () => (log().match(/motor: JACK/g) || []).length - (log().match(/^.*motor: ha salido/gm) || []).length;

/* De root (un contenedor), Chromium no arranca con su sandbox. */
const RAIZ = process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [];
const arrancar = (...a) => spawn(path.join(DIR, 'DAWning'), ['--remote-debugging-port=' + PUERTO, ...RAIZ, ...a], { stdio: 'ignore', env: ENV, detached: true });
const conectar = () => hasta(() => chromium.connectOverCDP('http://127.0.0.1:' + PUERTO), 30000);
const paginas = b => b.contexts().flatMap(c => c.pages()).filter(p => p.url().includes('dawning.html'));
const una = (b, dusk) => hasta(async () => { const p = paginas(b).find(p => p.url().includes('?dusking') === dusk); return p && await p.evaluate(() => document.readyState === 'complete' && typeof E !== 'undefined' && !!E) ? p : null; }, 60000);
const nativo = p => p.evaluate(async () => { AUD.motor = 'nativo'; await initAudio(); return { nativo: !!ctx.__nativo, sr: ctx.sampleRate }; });

(async () => {
  let app = arrancar(), b = null;
  try {
    b = await conectar(); if (!b) throw new Error('la app no abre el puerto de depuración');
    const D = await una(b, false); if (!D) throw new Error('no aparece DAWning');
    ok(paginas(b).length === 1, 'arranca sólo con DAWning', paginas(b).map(p => p.url()));
    await D.evaluate(() => { try { localStorage.setItem('dawning.idioma', 'es'); } catch (e) { } dawningNativo.programa('dusking'); });
    const K = await una(b, true); if (!K) throw new Error('no aparece DUSKing');
    ok(true, 'Ventana ▸ DUSKing abre su ventana');
    ok(await K.evaluate(() => DUSK && document.title.includes('DUSKing')), 'y es DUSKing', await K.title());
    await D.evaluate(() => dawningNativo.programa('dusking')); await espera(800);
    ok(paginas(b).length === 2, 'pedirla otra vez no abre otra', paginas(b).length);

    const m1 = await nativo(D), m2 = await nativo(K);
    ok(m1.nativo && m2.nativo, 'los dos con el motor nativo', [m1, m2]);
    await espera(1200);
    ok(motores() === 2, 'y cada uno el suyo: hay dos en marcha', log().split('\n').filter(l => /motor/.test(l)).slice(-8));

    const PROY = path.join(CASA, 'De antes.dawning');
    fs.writeFileSync(PROY, await D.evaluate(() => { P.name = 'De antes'; return JSON.stringify({ dawning: 2, assets: [], project: JSON.parse(JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v)) }); }));

    /* un disco de verdad, hecho en la página y escrito en el disco duro */
    await K.evaluate(async () => {
      const sr = 48000, wav = (seg, f) => { const N = seg * sr, b = new DataView(new ArrayBuffer(44 + N * 4)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
        s(0, 'RIFF'); b.setUint32(4, 36 + N * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, N * 4, true);
        for (let i = 0; i < N; i++) { const v = Math.round(9000 * Math.sin(i * f * 2 * Math.PI / sr)); b.setInt16(44 + i * 4, v, true); b.setInt16(46 + i * 4, v, true); } return b.buffer; };
      await DK.anadir([new File([wav(8, 220)], '01 Uno.wav'), new File([wav(6, 330)], '02 Dos.wav')], 0);
      P.dusking.titulo = 'De fuera'; P.tracks[1].dusk.pausa = -1; DK.asentar();
    });
    /* Al arrancar, el motor calienta sus procesadores y su reloj no anda hasta que acaba. */
    const nivel = async p => { await hasta(() => p.evaluate(() => ctx.currentTime > 0.2)); return p.evaluate(async () => { play(); await new Promise(r => setTimeout(r, 1500)); return { toca: E.playing, pos: E.position() }; }); };
    const a = await nivel(K);
    ok(a.toca && a.pos > 0.8 && a.pos < 3, 'DUSKing toca con su motor', a);
    const c = await nivel(D); await espera(300);
    ok(c.toca && !await K.evaluate(() => E.playing), 'al tocar en DAWning, DUSKing para', c);
    await K.evaluate(() => play()); await espera(700);
    ok(await K.evaluate(() => E.playing) && !await D.evaluate(() => E.playing), 'y al revés');
    await K.evaluate(() => stop());

    const disco = await K.evaluate(async () => {
      const raiz = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => raiz;
      /* con su portada, como la pone Datos del disco */
      { DK.datosDialogo(); const k = document.createElement('canvas'); k.width = k.height = 300; k.getContext('2d').fillRect(0, 0, 300, 300); const dt = new DataTransfer(); dt.items.add(new File([await new Promise(r => k.toBlob(r, 'image/png'))], 'tapa.png', { type: 'image/png' })); document.querySelector('.dkimg').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 500)); [...document.querySelectorAll('.foot .pill')].find(x => x.textContent === 'Aceptar').click(); }
      DK.guardar(); await new Promise(r => setTimeout(r, 500)); [...document.querySelectorAll('#modal button, .modal button, #veil button')].find(x => /Elegir ubicación/.test(x.textContent)).click();
      for (let i = 0; i < 60 && !DK.dir; i++) await new Promise(r => setTimeout(r, 100));
      const a64 = async h => { const u = new Uint8Array(await (await h.getFile()).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
      const out = []; for await (const [k, h] of DK.dir.entries()) { if (h.kind === 'file') out.push([k, await a64(h)]); else for await (const [q, g] of h.entries()) out.push([k + '/' + q, await a64(g)]); }
      return out;
    });
    const carpeta = path.join(CASA, 'De fuera'); fs.mkdirSync(path.join(carpeta, 'Mezclas'), { recursive: true });
    disco.forEach(([k, s]) => fs.writeFileSync(path.join(carpeta, k), Buffer.from(s, 'base64')));
    const RUTA = path.join(carpeta, 'De fuera.dusking');
    ok(fs.existsSync(RUTA) && disco.length === 4 && fs.existsSync(path.join(carpeta, 'Portada.png')), 'el disco se guarda: el .dusking, dos mezclas y la portada', disco.map(x => x[0]));

    /* doble clic con la app abierta: es otra instancia, que se lo pasa a ésta */
    await K.evaluate(async () => { const raiz = await navigator.storage.getDirectory(); for await (const k of raiz.keys()) await raiz.removeEntry(k, { recursive: true }); marcarGuardado(); await DK.nuevo(); });
    spawn(path.join(DIR, 'DAWning'), [...RAIZ, RUTA], { stdio: 'ignore', env: ENV });
    const llega = await hasta(() => K.evaluate(() => P.dusking.titulo === 'De fuera' && P.tracks.length === 2 && P.tracks.every(t => BUFFERS.has(t.clips[0].bufId)) && { n: P.tracks.map(t => t.name), cruce: DISCO.cruce(P, 1), portada: !!DK.portada() }), 15000);
    ok(llega && Math.abs(llega.cruce - 1) < 1e-3 && llega.portada, 'un .dusking abierto desde fuera entra en DUSKing con sus audios y su portada', llega);
    ok(await D.evaluate(() => !P.dusking), 'y DAWning ni se entera');
    ok((await D.evaluate(async () => { const r = await fetch('dawning-archivo://m/1/' + encodeURIComponent('../De fuera.dusking')).catch(() => ({ status: 0 })); return r.status; })) !== 200, 'por la dirección de las mezclas no sale otra cosa que las mezclas');

    await K.close().catch(() => {}); await hasta(() => motores() === 1, 8000);
    ok(motores() === 1, 'cerrar DUSKing cierra sólo su motor', motores());
    const d = await nivel(D); ok(d.toca && d.pos > 0.8, 'y DAWning sigue tocando', d); await D.evaluate(() => stop());
    await D.evaluate(() => dawningNativo.programa('dusking'));
    const K2 = await una(b, true); ok(!!K2, 'DUSKing se vuelve a abrir');
    await D.close().catch(() => {}); await espera(1500);
    ok(app.exitCode === null && paginas(b).length === 1, 'cerrar DAWning deja abierto DUSKing', [app.exitCode, paginas(b).length]);
    await K2.evaluate(() => dawningNativo.programa('dawning'));
    ok(!!await una(b, false), 'y desde DUSKing se vuelve a abrir DAWning');
    for (const p of paginas(b)) await p.close().catch(() => {});
    ok(!!await hasta(() => app.exitCode !== null || app.signalCode, 10000), 'cerradas las dos, la app sale', app.exitCode);
    await b.close().catch(() => {});

    /* arrancar con un .dusking: sólo DUSKing */
    app = arrancar(RUTA); b = await conectar(); if (!b) throw new Error('la app no vuelve a abrir');
    const K3 = await una(b, true), dentro = K3 && await hasta(() => K3.evaluate(() => P.dusking.titulo === 'De fuera' && P.tracks.every(t => BUFFERS.has(t.clips[0].bufId)) && P.tracks.length), 20000);
    ok(dentro === 2 && paginas(b).length === 1, 'arrancar con un .dusking abre sólo DUSKing, con el disco', [dentro, paginas(b).map(p => p.url())]);
    for (const p of paginas(b)) await p.close().catch(() => {});
    await hasta(() => app.exitCode !== null || app.signalCode, 10000); await b.close().catch(() => {});

    /* y con un .dawning, sólo DAWning */
    app = arrancar(PROY); b = await conectar(); if (!b) throw new Error('la app no abre con un .dawning');
    const D4 = await una(b, false), nom = D4 && await hasta(() => D4.evaluate(() => P.name === 'De antes' && P.name), 15000);
    ok(nom === 'De antes' && paginas(b).length === 1, 'arrancar con un .dawning abre sólo DAWning, con el proyecto', [nom, paginas(b).map(p => p.url())]);
  } catch (e) { ok(false, 'la prueba llega al final', String(e && e.stack || e).slice(0, 600)); console.log(log().split('\n').slice(-25).join('\n')); }
  finally { try { b && await b.close(); } catch (e) { } try { process.kill(-app.pid); } catch (e) { }
    /* Matada así no se lleva su servidor, que se queda con el puerto de depuración y la siguiente no puede abrirlo. */
    try { require('child_process').execFileSync('pkill', ['-f', 'servidor.py .* 8137$']); } catch (e) { } await espera(800); try { fs.rmSync(CASA, { recursive: true, force: true }); } catch (e) { } }
  console.log('\n' + (n - mal.length) + ' de ' + n + ' bien'); process.exit(mal.length ? 1 : 0);
})();
