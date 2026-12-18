/* EDITAR en la página (Pd · pd-gui): Chromium con la página de verdad y su
   worklet de Pd, la carcasa (`dawningNativo.pdGui`) de mentira por encima de
   _mac/app/pdgui.js de verdad, y un pd-gui (DAWNING_PD: el de mentira o el de
   /Applications). Comprueba EDITAR en el panel, abrir, editar (los mensajes
   de la ventana), el guardado en el proyecto con su paso de deshacer,
   deshacer (el Pd nuevo se reengancha), rehacer el grafo (otro nodo, se
   reengancha), quitar el dispositivo (se cierra); lo mismo en PdMIDI, cuyo
   Pd vive en la página (parado, un salto, otro tempo, deshacer); la guía y
   los errores.
     node prueba-pdgui-pagina.js [dawning.html] */
const { chromium } = require('playwright');
const path = require('path');
const { Sesion } = require('../app/pdgui.js');
const HTML = process.argv[2] || path.join(__dirname, '..', 'carpeta', 'dawning.html');
const SERVIR = p => p.route('http://localhost:8765/**', r => {
  const u = decodeURIComponent(new URL(r.request().url()).pathname);
  r.fulfill({ path: u === '/carpeta/dawning.html' ? HTML : path.join(__dirname, '..', u) });
});
let fallos = 0;
const ok = (c, t) => { console.log((c ? 'BIEN  ' : 'MAL   ') + t); if (!c) fallos++; };
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function hasta(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await esperar(50); } return !!(await f()); }
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const p = await b.newPage();
  const errores = [];
  p.on('pageerror', e => { errores.push(e.message); console.log('[error]', e.stack.slice(0, 400)); });
  /* la carcasa de mentira: lo de la página va a pdgui.js por funciones expuestas */
  const S = new Map(), cuenta = { re: 0, cerrar: 0, abrir: 0 };
  let cola = Promise.resolve();
  const aPagina = x => { cola = cola.then(() => p.evaluate(y => window.__pdLlega(y), x).catch(() => { })); };
  await p.exposeFunction('__pdAbrir', async (id, titulo) => {
    cuenta.abrir++;
    if (S.has(id)) { S.get(id).alFrente(); return { ok: 1, ya: 1 }; }
    const s = new Sesion(id, { titulo });
    S.set(id, s);
    s.on('aPd', b => aPagina({ id, t: 'datos', b: [...b] }));
    s.on('saludo', b => aPagina({ id, t: 'saludo', b: [...b] }));
    s.on('cerrada', m => { S.delete(id); aPagina({ id, t: 'cerrada', m }); });
    s.on('log', l => process.env.VER && console.log('   · ' + l));
    try { await s.abrir(); } catch (e) { return { error: e.message }; }
    return { ok: 1 };
  });
  await p.exposeFunction('__pdEnviar', (id, a) => { const s = S.get(id); if (s) s.dePd(Buffer.from(a)); });
  await p.exposeFunction('__pdRe', id => { cuenta.re++; const s = S.get(id); return s ? s.reenganchar() : null; });
  await p.exposeFunction('__pdCerrar', id => { cuenta.cerrar++; const s = S.get(id); if (s) s.acabar('DAWning'); });
  await p.addInitScript(() => {
    window.confirm = () => true;
    window.dawningNativo = {
      app: 'mac', abrirMotor() { },
      pdGui: {
        abrir: (id, t) => window.__pdAbrir(id, t),
        enviar: (id, b) => { window.__pdEnviar(id, Array.from(b)); },
        reenganchar: id => window.__pdRe(id),
        cerrar: id => { window.__pdCerrar(id); },
        recibir: fn => { window.__pdRecibe = fn; }
      }
    };
    window.__pdLlega = x => { if (window.__pdRecibe) window.__pdRecibe({ id: x.id, t: x.t, m: x.m, b: x.b ? new Uint8Array(x.b) : undefined }); };
  });
  await SERVIR(p); await p.goto('http://localhost:8765/carpeta/dawning.html');
  await p.waitForFunction(() => typeof E !== 'undefined' && E && typeof renderBrowser === 'function', null, { timeout: 60000 });
  await esperar(1500);
  const r0 = await p.evaluate(async () => {
    await pdPaquete();
    if (E.ctx && E.ctx.resume) await E.ctx.resume();
    const ti = P.tracks.findIndex(t => t.type === 'audio');
    const t = P.tracks[ti], x = PD_PARCHES.find(q => q.n === 'Plate Reverb');
    const d = newDevice('pdbox'); d.params.pd = x.pd; d.params.pdn = x.n;
    t.chain.push(d); E.rebuild();
    window.__d = { ti, id: d.id };
    V.selTrack = ti; showDetail && showDetail('ch'); renderChain();
    await new Promise(r => setTimeout(r, 300));
    const panel = [...document.querySelectorAll('.dpanel')].find(e => e.textContent.includes(T('CARGAR')) && e.textContent.includes('Plate'));
    const b = panel ? [...panel.querySelectorAll('button')].filter(e => e.textContent === T('EDITAR')) : [];
    window.__panel = panel ? panel.textContent.replace(/\s+/g, ' ').slice(0, 160) : null;
    const m = newDevice('pdmidi');
    return { ctx: E.ctx.state, editar: b.length, huecos: guiaHuecos(), puede: pdGuiPuede(d), midi: pdGuiPuede(m), titulo: pdGuiTitulo(d) };
  });
  ok(r0.ctx === 'running', 'el contexto de audio suena: ' + r0.ctx);
  ok(r0.editar === 1, 'EDITAR en el panel de PdFX: ' + await p.evaluate(() => window.__panel));
  ok(r0.puede && r0.midi, 'EDITAR en PdFX y en PdMIDI');
  ok(/PdFX · Plate Reverb$/.test(r0.titulo), 'el título: ' + r0.titulo);
  await esperar(800);
  const pasos0 = await p.evaluate(() => H.u.length);
  await p.evaluate(() => pdEditar(devPorId(P.tracks[__d.ti], __d.id)));
  ok(await hasta(() => { const s = S.values().next().value; return s && s.ventanas.size > 0; }, 15000), 'abre la ventana del parche');
  const ses = S.values().next().value, w = [...ses.ventanas][0];
  ok(await p.evaluate(() => PD_GUI.size === 1 && !!PD_GUI.values().next().value.saludo), 'PD_GUI con el saludo');
  await esperar(800);
  /* editar: lo que mandaría la ventana (por la misma vía que pd-gui) */
  const gui = t => aPagina({ id: ses.id, t: 'datos', b: [...Buffer.from(t)] });
  gui(w + ' motion 40 420 0;\n' + w + ' obj 0;\n' + w + ' mouse 40 420 1 0;\n' + w + ' mouseup 40 420 1 0;\n');
  await esperar(150);
  for (const c of 'osc~ 330') gui(w + ' key 1 ' + c.charCodeAt(0) + ' 0;\n' + w + ' key 0 ' + c.charCodeAt(0) + ' 0;\n');
  await esperar(150);
  gui(w + ' mouse 880 590 1 0;\n' + w + ' mouseup 880 590 1 0;\n');
  ok(await hasta(() => p.evaluate(() => /osc~ 330/.test(devPorId(P.tracks[__d.ti], __d.id).params.pd)), 4000), 'lo editado llega al proyecto');
  /* cortarlo todo y deshacer en la ventana (libera los objetos: [else/plate.rev~] y lo de dentro).
     Con el Pd de antes de --fpcast-emu, aquí caía («function signature mismatch») */
  gui(w + ' editmode 1;\n' + w + ' selectall;\n' + w + ' cut;\n'); await esperar(300);
  gui(w + ' undo;\n'); await esperar(300);
  gui(w + ' mouse 880 590 1 0;\n' + w + ' mouseup 880 590 1 0;\n' + w + ' editmode 0;\n' + w + ' mouse 363 63 1 0;\n' + w + ' mouseup 363 63 1 0;\n');
  await esperar(1500);
  const cae = await p.evaluate(() => { const d = devPorId(P.tracks[__d.ti], __d.id); return { err: d._pdLog && d._pdLog.error || null, pd: /plate\.rev~/.test(d.params.pd) }; });
  ok(!cae.err && cae.pd, 'cortar, deshacer y un clic en la abstracción: no cae (' + (cae.err || 'sin errores') + ')');
  ok(ses.ventanas.size > 0, 'y la ventana sigue: ' + [...ses.ventanas].join(' '));
  await esperar(1200);
  const h1 = await p.evaluate(() => ({ n: H.u.length, mod: typeof proyectoModificado !== 'undefined' ? proyectoModificado : null }));
  ok(h1.n === pasos0 + 1 || h1.n === pasos0 + 2, 'una o dos tandas de deshacer (' + pasos0 + ' → ' + h1.n + ')');
  /* deshacer: el parche de antes, en un Pd nuevo que se reengancha */
  await p.evaluate(() => H.undo());
  ok(await hasta(() => cuenta.re === 1, 4000), 'deshacer: el Pd nuevo se reengancha (' + cuenta.re + ')');
  ok(await hasta(() => ses.ventanas.size > 0, 4000), 'con su ventana');
  ok(await p.evaluate(() => !/osc~ 330/.test(devPorId(P.tracks[__d.ti], __d.id).params.pd)), 'el proyecto vuelve al parche de antes');
  await esperar(1200);
  ok(await p.evaluate(n => H.u.length === n, pasos0), 'y no se vuelve a guardar');
  /* rehacer el grafo (otro dispositivo en la pista): otro nodo, se reengancha */
  await p.evaluate(() => { const t = P.tracks[__d.ti]; t.chain.push(newDevice('pdbox')); E.rebuild(); });
  ok(await hasta(() => cuenta.re === 2, 5000), 'el grafo rehecho: el nodo nuevo se reengancha (' + cuenta.re + ')');
  ok(await hasta(() => ses.ventanas.size > 0, 4000), 'con su ventana');
  ok(await p.evaluate(() => { const g = PD_GUI.values().next().value, d = devPorId(P.tracks[__d.ti], __d.id); return !!g && g.node === manejadorDe(d).node; }), 'PD_GUI apunta al nodo nuevo');
  /* EDITAR otra vez: al frente, sin abrir otra */
  await p.evaluate(() => pdEditar(devPorId(P.tracks[__d.ti], __d.id)));
  ok(S.size === 1 && cuenta.abrir === 2, 'EDITAR otra vez no abre otra');
  /* quitar el dispositivo: se cierra */
  await p.evaluate(() => { const t = P.tracks[__d.ti]; t.chain = t.chain.filter(d => d.id !== __d.id); E.rebuild(); });
  ok(await hasta(() => cuenta.cerrar === 1 && S.size === 0, 4000), 'quitar el dispositivo cierra la edición');
  ok(await p.evaluate(() => PD_GUI.size === 0), 'PD_GUI vacío');
  /* PdMIDI: su Pd vive en la página; parado, la ventana responde y guarda */
  const m0 = await p.evaluate(() => {
    const t = P.tracks.find(t => t.type === 'midi') || P.tracks[0];
    t.midiChain = t.midiChain || [];
    const x = PD_MIDI.find(q => q.n === 'Arpeggio');
    const d = newDevice('pdmidi'); d.params.pd = x.pd; d.params.pdn = x.n;
    t.midiChain.push(d); E.rebuild();
    window.__m = { ti: P.tracks.indexOf(t), id: d.id, pd: x.pd };
    return { pasos: H.u.length, puede: pdGuiPuede(d), playing: E.playing, sinPd: !PDM.get(d.id) };
  });
  ok(m0.puede && !m0.playing && m0.sinPd, 'PdMIDI: EDITAR con la canción parada y sin haber sonado');
  const re0 = cuenta.re;
  await p.evaluate(() => pdEditar(devPorId(P.tracks[__m.ti], __m.id)));
  ok(await hasta(() => { const s = S.values().next().value; return s && s.ventanas.size > 0; }, 15000), 'PdMIDI: abre su ventana, parado');
  const sm = S.values().next().value, wm = sm && [...sm.ventanas][0];
  ok(sm && /PdMIDI · Arpeggio$/.test(sm.titulo), 'PdMIDI: el título: ' + (sm && sm.titulo));
  await esperar(800);
  const guiM = t => aPagina({ id: sm.id, t: 'datos', b: [...Buffer.from(t)] });
  guiM(wm + ' motion 40 420 0;\n' + wm + ' obj 0;\n' + wm + ' mouse 40 420 1 0;\n' + wm + ' mouseup 40 420 1 0;\n');
  await esperar(150);
  for (const c of 'f 7') guiM(wm + ' key 1 ' + c.charCodeAt(0) + ' 0;\n' + wm + ' key 0 ' + c.charCodeAt(0) + ' 0;\n');
  await esperar(150);
  guiM(wm + ' mouse 880 590 1 0;\n' + wm + ' mouseup 880 590 1 0;\n');
  ok(await hasta(() => p.evaluate(() => /#X obj \d+ \d+ f 7;/.test(devPorId(P.tracks[__m.ti], __m.id).params.pd)), 4000), 'PdMIDI: lo editado llega al proyecto, parado');
  await esperar(800);
  ok(await p.evaluate(n => H.u.length === n + 1 && /PdMIDI/.test(JSON.stringify([...H.etq.values()].pop() || '')), m0.pasos), 'PdMIDI: un paso de deshacer («PdMIDI: cambios en Pd»)');
  /* sonando: un salto, un bucle y otro tempo siguen con el mismo Pd */
  const m1 = await p.evaluate(() => {
    const d = devPorId(P.tracks[__m.ti], __m.id), st = PDM.get(d.id), pd = st.pd;
    const nota = a => [{ abs: a, p: 60, v: 100, l: 1 }, { abs: a, p: 64, v: 100, l: 1 }];
    const o1 = pdMidiVentana(d, nota(8), 8, 9, P);
    const o2 = pdMidiVentana(d, nota(2), 2, 3, P);
    const o3 = pdMidiVentana(d, nota(3), 3, 4, Object.assign({}, P, { bpm: 97 }));
    const st2 = PDM.get(d.id);
    return { mismo: st2 === st && st2.pd === pd, bpm: st2.bpm, notas: o1.length + o2.length + o3.length };
  });
  ok(m1.mismo && m1.bpm === 97, 'PdMIDI: un salto y otro tempo, el mismo Pd (tempo ' + m1.bpm + ')');
  ok(m1.notas > 0, 'PdMIDI: sigue sacando notas (' + m1.notas + ')');
  /* deshacer, parado: el Pd nuevo se reengancha solo (pdmGuiRevisa) */
  await p.evaluate(() => H.undo());
  ok(await hasta(() => cuenta.re === re0 + 1, 3000), 'PdMIDI: deshacer, parado: el Pd nuevo se reengancha (' + (cuenta.re - re0) + ')');
  ok(await hasta(() => sm.ventanas.size > 0, 3000), 'PdMIDI: con su ventana');
  ok(await p.evaluate(() => { const d = devPorId(P.tracks[__m.ti], __m.id); return d.params.pd === __m.pd && PDM.get(d.id).txt === __m.pd; }), 'PdMIDI: el parche de antes, en el proyecto y en su Pd');
  /* quitar PdMIDI: se cierra */
  const c0 = cuenta.cerrar;
  await p.evaluate(() => { const t = P.tracks[__m.ti]; t.midiChain = t.midiChain.filter(d => d.id !== __m.id); E.rebuild(); });
  ok(await hasta(() => cuenta.cerrar === c0 + 1 && S.size === 0, 4000), 'PdMIDI: quitarlo cierra la edición');
  ok(await p.evaluate(() => PD_GUI.size === 0 && PDM_GUI.size === 0), 'PD_GUI y PDM_GUI vacíos');
  const r1 = await p.evaluate(() => ({ huecos: guiaHuecos(), midi: (GUIA.flatMap(x => x.arts || []).find(a => a.id === 'mfx-pdmidi') || {}).h.includes('EDITAR') && GUIA_EN['mfx-pdmidi'].h.includes('EDIT') && GUIA_CA['mfx-pdmidi'].h.includes('EDITAR'), es: (GUIA.flatMap(x => x.arts || []).find(a => a.id === 'fx-pdbox') || {}).h.includes('EDITAR'), en: GUIA_EN['fx-pdbox'].h.includes('EDIT'), ca: GUIA_CA['fx-pdbox'].h.includes('EDITAR'), t: [T('EDITAR'), T('{x}: cambios en Pd')] }));
  ok(JSON.stringify(r1.huecos) === JSON.stringify(r0.huecos), 'la guía, sin huecos nuevos (' + JSON.stringify(r1.huecos).slice(0, 80) + ')');
  ok(r1.es && r1.en && r1.ca && r1.midi, 'la guía lo cuenta en los tres idiomas, también en PdMIDI');
  ok(!errores.length, 'sin errores en la página (' + errores.length + ')');
  console.log(fallos ? 'FALLA ' + fallos : 'TODO BIEN');
  await b.close();
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('FALLA', e && e.stack || e); process.exit(1); });
