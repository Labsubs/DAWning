/* probar_loopai.mjs — LOOPAI, EL DISPOSITIVO: node probar_loopai.mjs [html] [puerto]
   Pedido por Lord Labsubs el 9-oct-2026: un dispositivo que se inserta en una
   pista y genera loops por texto con Stable Audio, teniendo en cuenta las BPM
   y la escala del proyecto; en una familia nueva, GENERADORES.
     1 · la familia: ficha, color, icono, navegador, menú de la tira, guía en
         los dos idiomas con «Qué es un generador» delante;
     2 · la petición: el prompt lleva el tempo DEL SITIO —con un mapa de tempo—
         y la escala en inglés; en Cromática no lleva escala; los segundos son
         los compases más uno;
     3 · con el modelo SIMULADO (`LAI.AJ.simulado`, un loop de tempo y tónica
         conocidos): generar NO toca el proyecto —el candidato suena con la
         canción por la pista, fuera del navegador de muestras— y VOLCAR lo
         deja en el arreglo, en el compás del cabezal o en el primero libre
         (10-oct-2026); flux con el tempo MEDIDO; bucle de los compases
         pedidos desde el primer pulso; la ganancia a −1 dBFS de pico; un paso
         de deshacer; ESCUCHAR para y vuelve el arreglo; parar el transporte
         también;
     4 · la tónica: un loop cuatro semitonos alto se transporta −4; TAL CUAL
         lo deja y cambia el último; en Cromática no se transporta; sin altura,
         tampoco;
     5 · sin pulso (un pad): va al tempo pedido y empieza en el principio; un
         modelo que no hace caso del tempo: el flux lo lleva;
     6 · el Lanzador: VOLCAR va a un hueco libre y sigue sonando sin corte;
         generado desde el menú de un hueco vacío, a ese hueco;
     7 · lo que no: en una pista MIDI no genera y lo dice; cancelar no coloca
         nada ni apila deshacer; dos a la vez, no;
     8 · el motor nativo: Automático lo prefiere y lo que devuelve se coloca;
     9 · el modelo DE MENTIRA de verdad (los grafos de `loopai/hacer_falsos.py`
         con las firmas reales, ONNX Runtime en WebAssembly): carga, genera,
         guarda en la caché y la segunda vez no baja nada; una firma rota se
         rechaza diciéndolo;
    10 · el panel: cuatro secciones dentro del techo de Raids, GENERAR mapeable,
         y en inglés.
    12 · Loop Kreaitor para Mac (10-oct-2026; soltar de la memoria, 1.2), con su programa DE VERDAD —sacado del
         instalador que lleva el HTML— en modo simulado: conecta y dice qué
         tiene; Medium va al Mac, baja el modelo si falta y genera; Small con
         Automático prefiere el Mac; cancelar; sin programa, Medium lo dice; el
         instalador sale relleno; el panel MOTOR y el diálogo, en los dos
         idiomas;
    11 · con WebGPU, el codificador de texto y el de la duración van en la CPU
         (medido el 10-oct-2026: en WebGPU el texto sale mal y el modelo no
         hace caso del prompt); la DiT y el decodificador, en la GPU.
   ONNX Runtime 1.22.0 y tokenizers.js 0.2.0 se sirven de `loopai/ort/` (los
   trae `loopai/traer.sh`). Rotos: `_parches/_loopai_dispositivo_rotos.py`. */
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync, spawn } from 'child_process'; import os from 'os';
const AQUI = path.dirname(new URL(import.meta.url).pathname);
const HTML = fs.readFileSync(process.argv[2] || AQUI + '/../dawning.html');
const PUERTO = +(process.argv[3] || 12470);
process.env.DAWNING_PUERTOS = String(PUERTO); // los servidores sólo aceptan el Origin de los puertos de DAWning (auditoría de los ports, punto 4)
const DIR = AQUI + '/loopai', FALSOS = DIR + '/falsos';
if (!fs.existsSync(DIR + '/ort/ort.min.mjs')) { console.log('MAL falta loopai/ort: sh loopai/traer.sh'); process.exit(1); }
if (!fs.existsSync(FALSOS + '/onnx/dit_q4.onnx')) execFileSync('python3', [DIR + '/hacer_falsos.py', FALSOS, 'malo']);
const fallos = []; let n = 0;
const ok = (c, t, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + JSON.stringify(x).slice(0, 400))); if (!c) fallos.push(t); };
let pedidosHF = [], ditMalo = false;
const TIPOS = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const cab = { 'Access-Control-Allow-Origin': '*' };
  if (u.startsWith('/hf/')) {
    pedidosHF.push(u);
    let f = FALSOS + '/' + u.slice(4);
    if (ditMalo && u.endsWith('/dit_q4.onnx')) f = FALSOS + '/onnx_malo/dit_q4.onnx';
    if (!fs.existsSync(f)) { s.writeHead(404, cab); s.end('no'); return; }
    s.writeHead(200, { ...cab, 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); return;
  }
  if (u.startsWith('/ort/') || u.startsWith('/tok/')) {
    const f = DIR + '/ort/' + path.basename(u);
    if (!fs.existsSync(f)) { s.writeHead(404, cab); s.end('no'); return; }
    s.writeHead(200, { ...cab, 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); return;
  }
  s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML);
});
await new Promise(z => srv.listen(PUERTO, z));
const B = 'http://localhost:' + PUERTO;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'es-ES' }).then(c => c.newPage());
/* Lo de aquí es Loop Kreaitor para MAC (12 y 13), también si la prueba corre en
   Linux: fuera del Mac el diálogo es otro (probar_loopai_cpu.py), y los atajos
   se leen con Ctrl (teclas-fuera-del-mac.js). */
await pg.addInitScript(() => { try { localStorage.setItem('dawning.loopaiSO', 'mac'); localStorage.setItem('dawning.teclas', 'mac'); } catch (e) { } });
const err = []; pg.on('pageerror', e => err.push(e.message.slice(0, 220)));
await pg.goto(B + '/', { waitUntil: 'load', timeout: 180000 });
await pg.waitForTimeout(2600);

/* Lo común: una pista de audio con un Loop Kreaitor, el proyecto en Re menor a 120. */
await pg.evaluate(() => {
  window.__t = P.tracks.find(x => x.type === 'audio') || (() => { const t = newTrack('audio', 'Audio', 3); P.tracks.push(t); return t; })();
  window.__d = newDevice('loopai'); __t.chain = [__d];
  P.key = { root: 2, scale: 'Menor natural' };
  P.bpm = 120; if (P.tempo && P.tempo.length) { P.tempo = [{ b: 0, bpm: 120 }]; }
  E.rebuild();
  window.__sim = (o) => { Object.assign(LAI.AJ, { simulado: true, simTempo: 0, simTransp: 0, simPads: 0, simPaso: 10 }, o || {}); laiReiniciar(); };
  window.__abrir = () => { V.selTrack = P.tracks.indexOf(__t); plegarDetalle(false); showDetail('chain'); renderAll(); renderChain(); };
});

/* 1 · la familia */
{
  const r = await pg.evaluate(() => {
    const o = {};
    o.fam = familiaDev('loopai'); o.gen = esGenerador('loopai'); o.noMod = !esModulador('loopai') && !esAnalizador('loopai');
    o.icono = !!ICO_FX.loopai && /ico-gen/.test(iconoDev('loopai'));
    const otros = ['filter', 'raids', 'arpeg', 'lefo', 'oscope', 'drammar'].map(colorFam);
    o.color = colorFam('loopai'); o.distinto = !otros.includes(o.color) && /^#/.test(o.color || '');
    o.tinte = tinteFam('loopai'); o.tinteOk = o.tinte && o.tinte !== tinteFam('filter');
    renderBrowser();
    const grupos = [...document.querySelectorAll('#bBody .bgroup')].map(g => ({ t: g.querySelector('.silk').textContent, items: [...g.querySelectorAll('.bitem')].map(x => x.textContent.trim()) }));
    const gen = grupos.find(g => g.t === 'Generadores'), efe = grupos.find(g => g.t === 'Efectos');
    const im = grupos.findIndex(g => g.t === 'Moduladores');
    o.nav = { gen: gen && gen.items.some(x => /Loop Kreaitor/.test(x)), efe: efe && !efe.items.some(x => /Loop Kreaitor/.test(x)), tras: im >= 0 && grupos.slice(im + 1).map(g => g.t).find(t => t !== 'Cadenas') };   // desde los racks, Cadenas va entre Moduladores y Generadores
    const sec = GUIA.find(s => s.id === 'gen');
    o.guia = sec && { orden: GUIA_ORDEN.indexOf('gen') === GUIA_ORDEN.indexOf('mod') + 1, primero: sec.arts[0].id, arts: sec.arts.map(a => a.id) };
    const art = GUIA.flatMap(s => s.arts).find(a => a.id === 'fx-loopai');
    o.notas = art && DEVICES.loopai.p.every(p => art.notas && art.notas[p.k]) && DEVICES.loopai.p.every(p => GUIA_EN['fx-loopai'].notas[p.k]);
    o.en = !!(GUIA_EN['gen-que-son'] && GUIA_EN['fx-loopai']);
    o.huecos = JSON.stringify(guiaHuecos()).includes('loopai');
    o.colores = /cian los generadores/.test(GUIA.flatMap(s => s.arts).map(a => typeof a.h === 'string' ? a.h : '').join(''));
    o.noauto = DEVICES.loopai.p.every(p => !autoAutomatizable(p));
    return o;
  });
  ok(r.fam === 'gen' && r.gen && r.noMod, 'Loop Kreaitor es de la familia GENERADORES, no modulador ni analizador', r);
  ok(r.icono && r.distinto && r.tinteOk, 'tiene icono, y su color y su tinte son los suyos', [r.color, r.tinte]);
  ok(r.nav.gen && r.nav.efe && r.nav.tras === 'Generadores', 'en el navegador, en Generadores —detrás de Moduladores y Cadenas— y no en Efectos', r.nav);
  ok(r.guia && r.guia.orden && r.guia.primero === 'gen-que-son' && r.guia.arts.includes('fx-loopai'), 'la guía tiene su sección, detrás de Moduladores, abierta por «Qué es un generador»', r.guia);
  ok(r.notas && r.en && !r.huecos && r.colores, 'su artículo tiene nota para cada parámetro en los dos idiomas, sin huecos, y la paleta lo cuenta', [r.notas, r.en, r.huecos, r.colores]);
  ok(r.noauto, 'nada suyo se automatiza');
  /* El menú de la tira: «Añadir generador» con Loop Kreaitor dentro. */
  await pg.evaluate(() => __abrir());
  await pg.waitForTimeout(200);
  const tira = await pg.$('#chBody');
  const bx = await tira.boundingBox();
  await pg.mouse.click(bx.x + bx.width - 20, bx.y + bx.height - 8, { button: 'right' });
  await pg.waitForTimeout(150);
  const menu = await pg.evaluate(() => [...document.querySelectorAll('#ctx div')].map(x => x.textContent.trim()));
  ok(menu.some(x => /Añadir generador/.test(x)), 'el botón derecho de la tira tiene «Añadir generador»', menu);
  await pg.keyboard.press('Escape');
}

/* 2 · la petición */
{
  const r = await pg.evaluate(() => {
    const o = {}, d = __d;
    d.params.desc = '  Deep techno drum loop, punchy kick.  ';
    P.tempo = [{ b: 0, bpm: 120 }, { b: 64, bpm: 126.5 }];
    const p1 = laiPeticion(d, 0), p2 = laiPeticion(d, 80);
    o.p1 = p1.prompt; o.p2 = p2.prompt; o.seg = [p1.segundos, (4 + 1) * 4 * 60 / 120];
    d.params.conT = 0; o.sinT = laiPeticion(d, 0).prompt; d.params.conT = 1;
    d.params.conE = 0; o.sinE = laiPeticion(d, 0).prompt; d.params.conE = 1;
    P.key = { root: 9, scale: 'Frigio' }; o.frigio = laiPeticion(d, 0).prompt;
    P.key = { root: 0, scale: 'Cromática' }; const pc = laiPeticion(d, 0); o.crom = [pc.prompt, pc.cromatica];
    P.key = { root: 2, scale: 'Menor natural' };
    d.params.comp = 0; o.c1 = laiPeticion(d, 0).segundos; d.params.comp = 2;
    d.params.desc = ''; o.vacio = laiPeticion(d, 0).prompt;
    d.params.desc = 'Deep techno drum loop';
    P.tempo = [{ b: 0, bpm: 120 }];
    return o;
  });
  ok(r.p1 === 'Deep techno drum loop, punchy kick, 120 BPM, D minor', 'el prompt: la descripción limpia, el tempo y la escala en inglés', r.p1);
  ok(r.p2 === 'Deep techno drum loop, punchy kick, 126.5 BPM, D minor', 'el tempo es el del SITIO donde cae el clip, con mapa de tempo', r.p2);
  ok(Math.abs(r.seg[0] - r.seg[1]) < 1e-9 && Math.abs(r.c1 - 2 * 4 * 60 / 120) < 1e-9, 'se piden los compases más uno de margen', [r.seg, r.c1]);
  ok(r.sinT === 'Deep techno drum loop, punchy kick, D minor' && r.sinE === 'Deep techno drum loop, punchy kick, 120 BPM', 'SIN TEMPO y SIN ESCALA los quitan', [r.sinT, r.sinE]);
  ok(r.frigio.endsWith('A phrygian') && r.crom[0] === 'Deep techno drum loop, punchy kick, 120 BPM' && r.crom[1], 'Frigio sale «A phrygian»; en Cromática no se pide escala', [r.frigio, r.crom]);
  ok(r.vacio === '', 'sin descripción no hay petición', r.vacio);
}

/* 3 · escuchar y volcar en el arreglo */
{
  const r = await pg.evaluate(async () => {
    const o = {}, d = __d, t = __t, esp = ms => new Promise(z => setTimeout(z, ms));
    __sim();
    V.view = 'arr';
    t.clips = [];
    if (E.playing) stop();
    E.startBeat = 8;
    const u0 = H.u ? H.u.length : 0;
    const c = await laiGenerar(d);
    /* generar no toca el proyecto: el candidato suena con la canción */
    o.gen = { u: (H.u ? H.u.length : 0) - u0, fuera: !!c && !t.clips.includes(c) && !lzClips(t).includes(c),
      oculto: !!c && laiEsCandidato(c.bufId) && !huerfanos().includes(c.bufId) && !usedBuffers().includes(c.bufId) };
    const st = E.lz.get(t.id);
    o.suena = { tocando: E.playing, laiSuena: laiSuena(d.id), rep: !!st && st.reps.some(x => x.previa && x.cl === c && x.slot === -1), calla: !!st && st.enLanz && st.previa === 1 };
    o.c = c && { len: c.len, loop: c.loop, loopLen: c.loopLen, warp: c.warp, bpm: c.clipBpm, gain: c.gain, tr: c.transpose, l: c.loopai, nombre: c.name };
    const buf = c && BUFFERS.get(c.bufId);
    o.buf = buf && { dur: buf.duration, esperado: 16 * 60 / c.clipBpm, ch: buf.numberOfChannels };
    /* el bucle empieza en el primer pulso: el bombo simulado cae a 37 ms del
       principio del archivo; en el clip, en la muestra 0 */
    if (buf) {
      const L = buf.getChannelData(0); let i = 0; while (i < L.length && Math.abs(L[i]) < 0.3) i++;
      o.ataque = i / buf.sampleRate * 1000;
      let pk = 0; for (let ch = 0; ch < 2; ch++) { const x = buf.getChannelData(ch); for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i])); }
      o.pico = 20 * Math.log10(pk) + c.gain;
    }
    o.resSin = laiResumen(LAI.res.get(d.id))[3];
    const enNav = () => { renderBrowser(); return [...document.querySelectorAll('#bBody .bitem')].some(x => x.textContent.includes(c.name)); };
    o.nav = [enNav()];
    /* grabar al arreglo mientras se escucha: la escucha no se graba */
    const g = E.lzGrabar(); o.graba = g.reps.some(x => x.r.previa || x.r.cl === c); E.lzGrab = null;
    /* ESCUCHAR otra vez: para, y la pista vuelve a su arreglo */
    laiEscuchar(d);
    o.para = { laiSuena: laiSuena(d.id), previa: st.previa, enLanz: st.enLanz };
    laiEscuchar(d);
    o.otraVez = laiSuena(d.id) && st.enLanz && st.previa === 1;
    /* parar el transporte acaba la escucha */
    stop();
    o.trasParar = { laiSuena: laiSuena(d.id), enLanz: st.enLanz, previa: st.previa };
    /* VOLCAR: en el compás del cabezal, un paso de deshacer */
    E.startBeat = 8;
    const v = laiVolcar(d);
    o.volc = { igual: v === c, en: t.clips.includes(c), start: c.start, u: (H.u ? H.u.length : 0) - u0, sel: V.selClipId === c.id,
      visible: !laiEsCandidato(c.bufId) && usedBuffers().includes(c.bufId), res: laiResumen(LAI.res.get(d.id))[3], otra: laiVolcar(d) };
    o.nav.push(enNav());
    /* el siguiente, con el cabezal sobre el primero: al primer compás libre */
    E.startBeat = 9;
    const c2 = await laiGenerar(d);
    if (E.playing) stop();
    E.startBeat = 9;
    const v2 = laiVolcar(d);
    o.ocupado = v2 && { start: v2.start, res: laiResumen(LAI.res.get(d.id))[3] };
    /* deshacer el volcado lo deja otra vez como candidato */
    H.undo();
    window.__t = P.tracks.find(x => x.id === t.id); window.__d = __t.chain.find(x => x.type === 'loopai');
    LAI.res.set(__d.id, LAI.res.get(d.id));
    const r2 = LAI.res.get(__d.id);
    o.deshacer = { clips: __t.clips.length, vivo: laiVolcadoVivo(r2), cand: laiEsCandidato(c2.bufId) };
    H.undo();
    window.__t = P.tracks.find(x => x.id === t.id); window.__d = __t.chain.find(x => x.type === 'loopai');
    LAI.res.set(__d.id, r2);
    o.trasDeshacer = __t.clips.length;
    return o;
  });
  ok(r.gen.u === 0 && r.gen.fuera && r.gen.oculto, 'generar no toca el proyecto: ni clip, ni deshacer, y su audio no sale en el navegador ni como muestra sin usar', r.gen);
  ok(r.suena.tocando && r.suena.laiSuena && r.suena.rep && r.suena.calla, 'al acabar suena solo, con la canción, por la pista del Loop Kreaitor y con su arreglo callado', r.suena);
  ok(r.c && r.c.len === 16 && r.c.loop && r.c.loopLen === 16 && r.c.warp, 'cuatro compases en bucle, con flux', r.c);
  ok(Math.abs(r.c.bpm - 120 * 0.9965) < 0.05 && r.c.l.medido === r.c.bpm && r.c.l.pedido === 120, 'el tempo del clip es el MEDIDO (el simulado va un 0,35 % lento), y el pedido queda apuntado', [r.c.bpm, r.c.l]);
  ok(r.buf && Math.abs(r.buf.dur - r.buf.esperado) < 0.002 && r.buf.ch === 2, 'el audio son exactamente los compases pedidos al tempo medido, en estéreo', r.buf);
  ok(r.ataque != null && r.ataque < 8, 'y empieza en el primer golpe: el bombo suena en los primeros milisegundos, no a los 37', r.ataque);
  ok(Math.abs(r.pico - -1) < 0.15 || (r.c.gain === 0 && r.pico < -1), 'la ganancia del clip deja el pico a −1 dBFS', [r.c.gain, r.pico]);
  ok(r.c.l.prompt === 'Deep techno drum loop, 120 BPM, D minor' && typeof r.c.l.semilla === 'number' && /Loop Kreaitor · Deep techno drum loop/.test(r.c.nombre), 'el clip lleva el prompt, la semilla y el nombre de la descripción', [r.c.l, r.c.nombre]);
  ok(/^Sin volcar/.test(r.resSin), 'el resultado dice que está sin volcar', r.resSin);
  ok(r.nav[0] === false && r.nav[1] === true, 'en el navegador de muestras sale al volcarlo, no antes', r.nav);
  ok(r.graba === false, 'grabar el Lanzador al arreglo no se lleva la escucha', r.graba);
  ok(!r.para.laiSuena && r.para.previa === 0 && !r.para.enLanz && r.otraVez, 'ESCUCHAR otra vez para y la pista vuelve a su arreglo; y vuelve a sonar', [r.para, r.otraVez]);
  ok(!r.trasParar.laiSuena && !r.trasParar.enLanz && r.trasParar.previa === 0, 'parar el transporte acaba la escucha y devuelve la pista a su arreglo', r.trasParar);
  ok(r.volc.igual && r.volc.en && r.volc.start === 8 && r.volc.u === 1 && r.volc.sel && r.volc.visible && r.volc.otra === null, 'VOLCAR lo deja en el compás del cabezal, con un paso de deshacer, elegido y ya como audio del proyecto; dos veces, no', r.volc);
  ok(/compás 3$/.test(r.volc.res), 'y el resultado dice dónde', r.volc.res);
  ok(r.ocupado && r.ocupado.start === 24 && /compás 7$/.test(r.ocupado.res), 'con el compás del cabezal ocupado, al primer compás libre donde cabe entero', r.ocupado);
  ok(r.deshacer.clips === 1 && !r.deshacer.vivo && r.deshacer.cand, '⌘Z lo saca y vuelve a ser un candidato que se puede volcar', r.deshacer);
  ok(r.trasDeshacer === 0, 'y otro ⌘Z quita el primero', r.trasDeshacer);
}

/* 4 · la tónica */
{
  const r = await pg.evaluate(async () => {
    const o = {}, d = __d, t = __t;
    __sim({ simTransp: 4 });
    d.params.tono = 0;
    const c = await laiGenerar(d);
    o.tr = c && c.transpose;
    o.res = laiResumen(LAI.res.get(d.id))[1];
    /* TAL CUAL sobre el último */
    d.params.tono = 1; laiRetono(d); o.talCual = c.transpose;
    d.params.tono = 0; laiRetono(d); o.otraVez = c.transpose;
    P.key = { root: 2, scale: 'Cromática' };
    const c2 = await laiGenerar(d); o.crom = c2 && c2.transpose;
    P.key = { root: 2, scale: 'Menor natural' };
    __sim({ simTransp: 4, simPads: 0 });
    const c3 = await laiGenerar(d); o.otra = c3 && c3.transpose;
    return o;
  });
  ok(r.tr === -4 && /transportado −4 st/.test(r.res), 'un loop cuatro semitonos alto se transporta −4, y lo dice', [r.tr, r.res]);
  ok(r.talCual === 0 && r.otraVez === -4, 'TAL CUAL lo deja como sale, y cambiarlo cambia el último loop', [r.talCual, r.otraVez]);
  ok(r.crom === 0, 'en Cromática no se transporta', r.crom);
}

/* 5 · sin pulso, y un modelo que no hace caso del tempo */
{
  const r = await pg.evaluate(async () => {
    const o = {}, d = __d;
    __sim({ simPads: 1 });
    const c = await laiGenerar(d);
    const a = LAI.res.get(d.id).a;
    o.pads = c && { bpm: c.clipBpm, medido: c.loopai.medido, tr: c.transpose, dist: a.distingue, res: laiResumen(LAI.res.get(d.id))[0] };
    __sim({ simPads: 2 });
    const cp = await laiGenerar(d);
    o.plano = cp && { bpm: cp.clipBpm, medido: cp.loopai.medido };
    __sim({ simTempo: 0.75 });
    const c2 = await laiGenerar(d);
    o.lento = c2 && { bpm: c2.clipBpm, res: laiResumen(LAI.res.get(d.id))[0] };
    __sim({ simTempo: 0.5 });
    const c3 = await laiGenerar(d);
    o.mitad = c3 && c3.clipBpm;
    return o;
  });
  ok(r.pads && !r.pads.dist && r.pads.bpm === 120 && r.pads.medido === null && /Sin pulso claro/.test(r.pads.res), 'un pad sin golpes: va al tempo pedido y lo dice', r.pads);
  ok(r.plano && r.plano.bpm === 120 && r.plano.medido === null, 'un audio plano con un chasquido —menos de cuatro golpes— no tiene pulso: no «sigue» por casualidad', r.plano);
  ok(r.pads && r.pads.tr === 0, 'y un pad de Re y La, que ya está en Re menor, no se transporta', r.pads);
  ok(r.lento && Math.abs(r.lento.bpm - 90) < 0.5 && /el flux lo lleva a 120/.test(r.lento.res), 'un loop a 90 pedido a 120: el clip va a 90 y el flux lo lleva', r.lento);
  ok(Math.abs(r.mitad - 60 * 2) < 0.6, 'un loop a la mitad cuenta en la octava del pedido', r.mitad);
}

/* 6 · el Lanzador */
{
  const r = await pg.evaluate(async () => {
    const o = {}, d = __d, t = __t, ti = P.tracks.indexOf(t);
    __sim();
    V.view = 'ses';
    if (!P.lanz) P.lanz = { escenas: [{ id: uid('e'), name: '1' }, { id: uid('e'), name: '2' }], cuant: 'c1' };
    P.tracks.forEach(lzAsegurar);
    lzAsegurar(t).fill(null);
    t.clips = [];
    const c = await laiGenerar(d);
    o.antes = c && t.slots.indexOf(c);
    laiVolcar(d);
    const st = E.lz.get(t.id);
    o.lz = c && { slot: t.slots.indexOf(c), start: c.start, arr: t.clips.length, estado: (E.lzEstadoHueco(t, t.slots.indexOf(c)) || {}).e,
      lanzador: st.enLanz && st.previa === 0, laiSuena: laiSuena(d.id) };
    stop();
    o.trasParar = st.enLanz;
    lzVolverAlArreglo();
    /* el hueco del menú: la escena 2 aunque la 1 esté libre */
    lzAsegurar(t).fill(null);
    const c2 = await laiGenerar(d, { ti, s: 1 });
    V.view = 'arr';                 // aunque ya no se mire el Lanzador, va al hueco del menú
    laiVolcar(d);
    o.hueco = c2 && t.slots.indexOf(c2);
    stop(); lzVolverAlArreglo();
    /* el menú de un hueco vacío dice «Generar con Loop Kreaitor» */
    renderLanzador();
    V.view = 'arr';
    return o;
  });
  ok(r.antes === -1 && r.lz && r.lz.slot === 0 && r.lz.start === 0 && r.lz.arr === 0, 'con el Lanzador delante, VOLCAR lo deja en un hueco libre de la pista, no en el arreglo', [r.antes, r.lz]);
  ok(r.lz && /suena|cola/.test(r.lz.estado || '') && r.lz.lanzador && !r.lz.laiSuena && r.trasParar, 'y sigue sonando sin corte, ya como el clip del hueco: la pista se queda en el Lanzador al parar', [r.lz, r.trasParar]);
  ok(r.hueco === 1, 'desde el menú de un hueco, a ESE hueco', r.hueco);
}
{
  /* el menú del hueco vacío, con el gesto de verdad */
  await pg.evaluate(() => { irA ? irA('ses') : (V.view = 'ses'); lzAsegurar(__t).fill(null); renderLanzador(); });
  await pg.waitForTimeout(250);
  const pos = await pg.evaluate(() => {
    const ti = P.tracks.indexOf(__t);
    const c = document.querySelector('#ses .lzs[data-t="' + ti + '"][data-s="0"]');
    if (!c) return null;
    c.scrollIntoView();
    const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  if (pos) {
    await pg.mouse.click(pos.x, pos.y, { button: 'right' });
    await pg.waitForTimeout(150);
  }
  const menu = await pg.evaluate(() => [...document.querySelectorAll('#ctx div')].map(x => x.textContent.trim()));
  ok(!!pos && menu.some(x => /Generar con Loop Kreaitor/.test(x)), 'el botón derecho de un hueco vacío de la pista ofrece «Generar con Loop Kreaitor»', [pos, menu]);
  await pg.keyboard.press('Escape');
  await pg.evaluate(() => { irA ? irA('arr') : (V.view = 'arr'); });
}

/* 7 · lo que no */
{
  const r = await pg.evaluate(async () => {
    const o = {}, esp = ms => new Promise(z => setTimeout(z, ms));
    __sim({ simPaso: 120 });
    const m = P.tracks.find(x => x.type === 'midi');
    const dm = newDevice('loopai'); dm.params.desc = 'Acid bassline';
    m.chain = (m.chain || []).concat([dm]); E.rebuild();
    o.midi = await laiGenerar(dm);
    o.pista = laiPista(dm);
    m.chain = m.chain.filter(x => x !== dm); E.rebuild();
    /* cancelar */
    const d = __d, t = __t; t.clips = [];
    const u0 = H.u ? H.u.length : 0;
    const pr = laiGenerar(d);
    await esp(300);
    o.ocupado = !!LAI.enMarcha;
    o.otra = await laiGenerar(d);        // dos a la vez, no
    laiCancelar();
    o.c = await pr;
    o.est = (LAI.est.get(d.id) || {}).txt;
    o.clips = t.clips.length; o.u = (H.u ? H.u.length : 0) - u0;
    o.libre = !LAI.enMarcha;
    return o;
  });
  ok(r.midi === null && r.pista === null, 'en una pista MIDI no genera: no hay dónde dejar un clip de audio', r);
  ok(r.ocupado && r.otra === null, 'mientras genera, otro Generar no arranca', r);
  ok(r.c === null && r.est === 'Cancelado' && r.clips === 0 && r.u === 0 && r.libre, 'cancelar no coloca nada ni apila deshacer', r);
}
{
  /* cancelar cuando ya no quedan pasos —mientras mide—: tampoco coloca */
  const r = await pg.evaluate(async () => {
    __sim({ simPaso: 1 });
    const d = __d, t = __t; t.clips = [];
    const orig = laiPedir;
    laiPedir = (m, tr) => { if (m.t === 'analizar') laiCancelar(); return orig(m, tr); };
    const c = await laiGenerar(d);
    laiPedir = orig;
    return { c, clips: t.clips.length, est: (LAI.est.get(d.id) || {}).txt };
  });
  ok(r.c === null && r.clips === 0 && r.est === 'Cancelado', 'cancelar después del último paso, mientras mide, tampoco coloca nada', r);
}

/* 8 · el motor nativo */
{
  const r = await pg.evaluate(async () => {
    const o = {}, d = __d, t = __t;
    Object.assign(LAI.AJ, { simulado: false }); laiReiniciar();
    let pedido = null;
    window.dawningNativo = {
      generarLoop: async q => {
        pedido = q;
        const sr = 48000, n = Math.round(q.segundos * sr), L = new Float32Array(n), R = new Float32Array(n);
        const beat = 60 / 121;   // un clic a 121 BPM desde 50 ms
        for (let k = 0; ; k++) { const i0 = Math.round((0.05 + k * beat) * sr); if (i0 >= n) break; for (let j = 0; j < 600 && i0 + j < n; j++) { const v = 0.9 * Math.exp(-j / 80) * Math.sin(j * 0.3); L[i0 + j] = v; R[i0 + j] = v; } }
        q.progreso(0.5);
        return { canales: [L, R], sr };
      }
    };
    try { localStorage.setItem('dawning.loopaiMotor', 'auto'); } catch (e) { }
    __abrir();
    o.opcion = [...document.querySelectorAll('.laimotor select option')].map(x => x.value);
    t.clips = [];
    const c = await laiGenerar(d);
    o.c = c && { motor: c.loopai.motor, bpm: c.clipBpm, sr: BUFFERS.get(c.bufId).sampleRate };
    o.pedido = pedido && { prompt: pedido.prompt, pasos: pedido.pasos, sem: typeof pedido.semilla };
    o.w = !!LAI.w && LAI.motor;
    delete window.dawningNativo;
    return o;
  });
  ok(r.opcion.includes('nativo'), 'con una aplicación que lo ofrece, el desplegable tiene Nativo', r.opcion);
  ok(r.c && r.c.motor === 'nativo' && Math.abs(r.c.bpm - 121) < 0.1 && r.c.sr === 48000, 'Automático prefiere el motor nativo, y lo que devuelve se mide y se coloca', r.c);
  ok(r.pedido && r.pedido.prompt === 'Deep techno drum loop, 120 BPM, D minor' && r.pedido.pasos === 8 && r.pedido.sem === 'number', 'al motor nativo le llega la petición entera', r.pedido);
}

/* 9 · el modelo de mentira, de verdad */
{
  pedidosHF = [];
  const r = await pg.evaluate(async (B) => {
    const o = {}, d = __d, t = __t;
    await caches.delete('dawning-modelos');
    Object.assign(LAI.AJ, { simulado: false, BASE: B + '/hf/', BAJAR: B + '/hf/', ORT: B + '/ort/', TOK: B + '/tok/tokenizers.min.mjs' });
    /* las huellas de los falsos (desde el 15-nov-2026 se comprueba lo que se baja) */
    window.__huellaReal = LAI.AJ.HUELLA;
    { const H = {}; for (const rel of Object.keys(LAI.AJ.HUELLA)) { const q = await fetch(B + '/hf/' + rel); if (q.ok) H[rel] = await huellaDe(await q.arrayBuffer()); } LAI.AJ.HUELLA = H; }
    laiReiniciar();
    try { localStorage.setItem('dawning.loopaiMotor', 'wasm'); } catch (e) { }
    o.antes = await laiModeloGuardado();
    const fases = new Set();
    const mira = setInterval(() => { const s = (LAI.est.get(d.id) || {}).txt || ''; if (/Bajando/.test(s)) fases.add('bajando'); if (/Generando/.test(s)) fases.add('generando'); if (/Preparando el modelo/.test(s)) fases.add('preparando'); }, 5);
    t.clips = [];
    const c = await laiGenerar(d);
    clearInterval(mira);
    o.fases = [...fases];
    o.est = (LAI.est.get(d.id) || {}).txt;
    o.c = c && { motor: c.loopai.motor, bpm: c.clipBpm, tr: c.transpose, len: c.len, medido: c.loopai.medido };
    o.motor = LAI.motor;
    o.despues = await laiModeloGuardado();
    return o;
  }, B);
  ok(r.antes === 'falta' && r.despues === 'cache', 'antes no hay modelo guardado; después, sí', [r.antes, r.despues]);
  ok(r.c && r.c.motor === 'wasm' && r.motor === 'wasm' && r.c.len === 16, 'con el modelo de mentira y la CPU, genera y coloca', [r.c, r.est]);
  ok(r.fases.includes('bajando') && r.fases.includes('generando'), 'el estado cuenta la descarga y los pasos', r.fases);
  ok(r.c && r.c.bpm === 120 && r.c.medido === null && r.c.tr === 0, 'un audio sin golpes ni altura: al tempo pedido, sin tempo medido y sin transportar', r.c);
  const n1 = pedidosHF.length;
  pedidosHF = [];
  const r2 = await pg.evaluate(async () => { laiReiniciar(); const c = await laiGenerar(__d); return !!c; });
  ok(n1 > 10 && r2 && pedidosHF.length === 0, 'la segunda vez, con el Worker nuevo, no baja nada: sale de la caché', [n1, pedidosHF.length]);
  /* una firma rota */
  ditMalo = true;
  const r3 = await pg.evaluate(async (B) => {
    window.__ditBueno = LAI.AJ.HUELLA['onnx/dit_q4.onnx'];
    LAI.AJ.HUELLA['onnx/dit_q4.onnx'] = await huellaDe(await (await fetch(B + '/hf/onnx/dit_q4.onnx')).arrayBuffer());
    await caches.delete('dawning-modelos'); laiReiniciar();
    const c = await laiGenerar(__d);
    LAI.AJ.HUELLA['onnx/dit_q4.onnx'] = __ditBueno;
    return { c, est: (LAI.est.get(__d.id) || {}) };
  }, B);
  ditMalo = false;
  ok(r3.c === null && r3.est.err && /ha cambiado: dit_q4.onnx/.test(r3.est.txt), 'una DiT con otra firma se rechaza diciendo cuál', r3.est);
  /* LO QUE SE DESCARGA (15-nov-2026): un archivo que no es el de su huella no se usa ni se guarda;
     y el código de ONNX Runtime y del tokenizador, igual. */
  const r4 = await pg.evaluate(async () => {
    const o = {};
    await caches.delete('dawning-modelos'); laiReiniciar();
    const bueno = LAI.AJ.HUELLA['onnx/decoder_q4_chunk_0.data'];
    LAI.AJ.HUELLA['onnx/decoder_q4_chunk_0.data'] = '0'.repeat(64);
    o.c = await laiGenerar(__d); o.est = (LAI.est.get(__d.id) || {}).txt;
    LAI.AJ.HUELLA['onnx/decoder_q4_chunk_0.data'] = bueno;
    const c = await caches.open('dawning-modelos');
    o.guardado = !!(await c.match(LAI.AJ.BASE + 'onnx/decoder_q4_chunk_0.data'));
    o.otro = !!(await c.match(LAI.AJ.BASE + 'config.json'));
    for (const [k, v] of [['ort', 'ort.min.mjs'], ['ort', 'ort-wasm-simd-threaded.jsep.wasm'], ['tok', null]]) {
      laiReiniciar();
      const H = k === 'tok' ? LAI.AJ.HUELLA_TOK : LAI.AJ.HUELLA_ORT[v];
      if (k === 'tok') LAI.AJ.HUELLA_TOK = 'f'.repeat(64); else LAI.AJ.HUELLA_ORT[v] = 'f'.repeat(64);
      const cc = await laiGenerar(__d);
      o[v || 'tok'] = [cc === null, (LAI.est.get(__d.id) || {}).txt];
      if (k === 'tok') LAI.AJ.HUELLA_TOK = H; else LAI.AJ.HUELLA_ORT[v] = H;
    }
    laiReiniciar();
    return o;
  });
  ok(r4.c === null && /huella SHA-256 no coincide/.test(r4.est) && /decoder_q4_chunk_0\.data/.test(r4.est), 'un trozo de pesos que no es el de su huella se rechaza diciendo cuál', r4.est);
  ok(!r4.guardado && r4.otro, '…y no se guarda (lo que sí casaba, sí)', [r4.guardado, r4.otro]);
  ok(r4['ort.min.mjs'][0] && /ort\.min\.mjs/.test(r4['ort.min.mjs'][1]) && /huella/.test(r4['ort.min.mjs'][1]), 'ONNX Runtime con otra huella no se carga', r4['ort.min.mjs']);
  ok(r4['ort-wasm-simd-threaded.jsep.wasm'][0] && /jsep\.wasm/.test(r4['ort-wasm-simd-threaded.jsep.wasm'][1]), '…ni su WebAssembly', r4['ort-wasm-simd-threaded.jsep.wasm']);
  ok(r4.tok[0] && /tokenizers\.min\.mjs/.test(r4.tok[1]), '…ni el tokenizador', r4.tok);
}

/* 10 · el panel */
{
  const r = await pg.evaluate(async () => {
    const o = {}, esp = ms => new Promise(z => setTimeout(z, ms));
    __sim();
    __abrir(); await esp(300);
    const pan = document.querySelector('#chBody .dpanel.fam-gen');
    o.pan = !!pan;
    o.altos = pan ? [...pan.querySelectorAll('.sect')].map(s => { const h0 = s.style.height; s.style.height = '0px'; const h = s.scrollHeight; s.style.height = h0; return h; }) : [];
    o.titulos = pan ? [...pan.querySelectorAll('.sect .stit, .sect .tit, .sect h4')].map(x => x.textContent.trim()) : [];
    const gen = pan && pan.querySelector('.laigen');
    o.mapa = gen && gen.dataset.map;
    o.mapNombre = gen && mapDestNombre(mapDestDe(gen.dataset.map));
    /* el botón de verdad: genera y pinta el resultado */
    __t.clips = [];
    const v0 = (LAI.res.get(__d.id) || { v: 0 }).v;
    gen.click();
    for (let i = 0; i < 100 && (LAI.res.get(__d.id) || { v: 0 }).v === v0; i++) await esp(50);
    await esp(200);
    const volc = [...document.querySelectorAll('.laires button')].find(b => b.textContent === 'Volcar');
    o.volcMapa = volc && mapDestNombre(mapDestDe(volc.dataset.map));
    o.antesDeVolcar = __t.clips.length;
    volc && volc.click();
    await esp(150);
    const volc2 = [...document.querySelectorAll('.laires button')].find(b => b.textContent === 'Volcar');
    o.clicGenera = o.antesDeVolcar === 0 && __t.clips.length === 1 && !!volc2 && volc2.disabled;
    o.lineas = (document.querySelector('.lailin') || {}).textContent || '';
    const cv = document.querySelector('.laionda');
    let tinta = 0;
    if (cv) { const dd = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const f = TEMA.n0; for (let i = 0; i < dd.length; i += 4) if (Math.abs(dd[i] - parseInt(colorFam('loopai').slice(1, 3), 16)) < 8 && Math.abs(dd[i + 2] - parseInt(colorFam('loopai').slice(5, 7), 16)) < 8) tinta++; }
    o.tinta = tinta;
    o.pide = (document.querySelector('.laipide') || {}).textContent;
    /* el botón del controlador, como el de la pantalla */
    __t.clips = [];
    const v1 = LAI.res.get(__d.id).v;
    mapPonerBoton(mapDestDe(gen.dataset.map), 1);
    o.mapEnMarcha = !!LAI.enMarcha;
    for (let i = 0; i < 100 && LAI.res.get(__d.id).v === v1; i++) await esp(50);
    await esp(100);
    /* VOLCAR desde el controlador */
    mapPonerBoton(mapDestDe('boton|' + mapRef(__t) + '|loopaiVolcar|' + __d.id), 1);
    o.mapGenera = __t.clips.length === 1;
    if (E.playing) stop();
    /* la descripción: un paso de deshacer al cambiar */
    const tx = document.querySelector('.laidesc');
    const u0 = H.u.length;
    tx.value = 'Bright analog synth arpeggio'; tx.dispatchEvent(new Event('change'));
    o.desc = [__d.params.desc, H.u.length - u0];
    /* los ejemplos */
    const ej = document.querySelector('.laicaja select');
    ej.value = '1'; ej.dispatchEvent(new Event('change'));
    o.ejemplo = __d.params.desc;
    /* en inglés */
    aplicarIdioma('en'); __abrir(); await esp(300);
    const pan2 = document.querySelector('#chBody .dpanel.fam-gen');
    o.en = pan2 ? pan2.textContent : '';
    aplicarIdioma('es'); __abrir();
    return o;
  });
  ok(r.pan && r.altos.length === 4 && r.altos.every(h => h <= 234), 'el panel: cuatro secciones —con ESTILO— dentro del techo de Raids (234 px)', r.altos);
  ok(/boton\|.*\|loopai\|/.test(r.mapa || '') && /Loop Kreaitor · Generar/.test(r.mapNombre || '') && /Loop Kreaitor · Volcar/.test(r.volcMapa || ''), 'GENERAR y VOLCAR se pueden mapear a botones de un controlador', [r.mapa, r.mapNombre, r.volcMapa]);
  ok(r.mapEnMarcha && r.mapGenera, 'y los botones del controlador generan y vuelcan como los de la pantalla', [r.mapEnMarcha, r.mapGenera]);
  ok(r.clicGenera && /Medido a/.test(r.lineas) && r.tinta > 200, 'pulsar GENERAR enseña la onda y lo medido sin colocar nada; pulsar VOLCAR lo coloca y se apaga', [r.clicGenera, r.antesDeVolcar, r.lineas, r.tinta]);
  ok(/Pide 4 × 4 pulsos a 120 BPM · D menor natural → 10\.0 s/.test(r.pide), 'debajo se ve lo que se va a pedir', r.pide);
  ok(r.desc[0] === 'Bright analog synth arpeggio' && r.desc[1] === 1 && /^Acid bassline/.test(r.ejemplo), 'la descripción se guarda con un paso de deshacer; los ejemplos la rellenan', [r.desc, r.ejemplo]);
  ok(/GENERATE/i.test(r.en) && /REQUEST/.test(r.en) && /Asks for/.test(r.en) && !/Pide|Generar|Ejemplos|PETICIÓN|COMPASES|Volcar|Escuchar|Sin volcar/.test(r.en) && /Dump/.test(r.en), 'en inglés, el panel entero', r.en.slice(0, 300));
}

/* 11 · el codificador de texto, siempre en la CPU (10-oct-2026) */
{
  const w = (/<script type="text\/js-worker" id="laiwk">([\s\S]*?)<\/script>/.exec(String(HTML)) || [, ''])[1];
  const a = /const SOLO_CPU[^\n]*\n/.exec(w), f = /function proveedores[^\n]*\n/.exec(w);
  let pv = null; try { pv = new Function((a ? a[0] : '') + (f ? f[0] : '') + 'return proveedores;')(); } catch (e) { }
  const r = pv && ['te', 'nc', 'dit', 'dec'].map(k => pv(k, 'webgpu').join('+') + ' / ' + pv(k, 'wasm').join('+'));
  ok(!!r && r[0] === 'wasm / wasm' && r[1] === 'wasm / wasm' && r[2] === 'webgpu+wasm / wasm' && r[3] === 'webgpu+wasm / wasm'
    && /executionProviders: proveedores\(clave, motor\)/.test(w),
    'con WebGPU, el texto y la duración van en la CPU; la DiT y el decodificador, en la GPU', r);
}

/* 12 · Loop Kreaitor para Mac, con el programa de verdad en modo simulado */
{
  const html = String(HTML);
  const blq = (/<script type="text\/plain" id="laimac">([\s\S]*?)<\/script>/.exec(html) || [, ''])[1];
  const inst = blq.slice(blq.indexOf('/*') + 2, blq.lastIndexOf('*/'));
  const py = (/<<'LOOPAI_SERVIDOR_PY'\n([\s\S]*?)\nLOOPAI_SERVIDOR_PY\n/.exec(inst) || [, ''])[1];
  ok(blq.trim().startsWith('/*') && py.includes('class Servidor') && /launchctl bootstrap/.test(inst), 'el HTML lleva el instalador con el programa dentro, como comentario de JavaScript', [py.length, inst.length]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopaimac-'));
  fs.writeFileSync(path.join(dir, 'servidor.py'), py);
  const PM = PUERTO + 31;
  const prog = spawn('python3', [path.join(dir, 'servidor.py'), '--simulado', '--puerto', String(PM)], { stdio: ['ignore', 'ignore', 'pipe'] });
  let progLog = ''; prog.stderr.on('data', d => { progLog += d; });
  /* Hasta que conteste (con la máquina cargada tarda más de un segundo). */
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + PM + '/estado')).ok) break; } catch (e) { } await new Promise(z => setTimeout(z, 100)); }
  const r = await pg.evaluate(async (PM) => {
    const o = {}, esp = ms => new Promise(z => setTimeout(z, ms)), d = __d, t = __t;
    if (E.playing) stop();
    Object.assign(LAI.AJ, { simulado: false });
    LAI_MAC.PUERTO = PM;
    try { localStorage.setItem('dawning.loopaiMotor', 'auto'); } catch (e) { }
    /* sin haberlo visto nunca en este ordenador, Automático no lo busca: ni un
       WebSocket (cada intento fallido es un error en la consola) */
    try { localStorage.removeItem(LAI_MAC_VISTO); } catch (e) { }
    const WS0 = window.WebSocket; let intentos = 0;
    window.WebSocket = function (...a) { intentos++; return new WS0(...a); };
    o.autoSin = { motor: await laiMotor('auto', 'small'), intentos };
    window.WebSocket = WS0;
    o.con = await laiMacConectar(2000);
    o.conocido = laiMacConocido();
    o.autoCon = await laiMotor('auto', 'small');
    o.est = LAI_MAC.est && { sim: LAI_MAC.est.simulado, small: LAI_MAC.est.modelos.small.bajado, medium: LAI_MAC.est.modelos.medium.bajado, v: LAI_MAC.est.version, cli: LAI_MAC.VERSION };
    /* MEDIUM: al Mac; el modelo falta, se baja con progreso, y genera */
    d.params.mod = 1;
    const fases = new Set();
    const mira = setInterval(() => { const s = (LAI.est.get(d.id) || {}).txt || ''; if (/Bajando Medium al Mac/.test(s)) fases.add('bajando'); if (/Cargando Medium/.test(s)) fases.add('cargando'); if (/Generando Medium en el Mac… paso/.test(s)) fases.add('paso'); }, 3);
    t.clips = [];
    const c = await laiGenerar(d);
    clearInterval(mira);
    o.medium = c && { modelo: c.loopai.modelo, motor: c.loopai.motor, bpm: c.clipBpm, len: c.len, res: laiResumen(LAI.res.get(d.id))[2] };
    o.fases = [...fases];
    o.estDespues = LAI_MAC.est && LAI_MAC.est.modelos.medium.bajado;
    if (E.playing) stop();
    /* SMALL con Automático: también al Mac */
    d.params.mod = 0;
    const c2 = await laiGenerar(d);
    o.small = c2 && { modelo: c2.loopai.modelo, motor: c2.loopai.motor };
    if (E.playing) stop();
    /* cancelar en mitad */
    const pr = laiGenerar(d);
    for (let i = 0; i < 60 && !/paso/.test((LAI.est.get(d.id) || {}).txt || ''); i++) await esp(10);
    laiCancelar();
    o.cancel = { c: await pr, est: (LAI.est.get(d.id) || {}).txt };
    /* el panel MOTOR */
    __abrir(); await esp(400);
    const pan = document.querySelector('#chBody .dpanel.fam-gen');
    const mot = pan && pan.querySelector('.laimotor');
    o.panel = mot && { txt: mot.textContent, alto: (() => { const s = mot.closest('.sect'); const h0 = s.style.height; s.style.height = '0px'; const h = s.scrollHeight; s.style.height = h0; return h; })() };
    d.params.mod = 1; renderChain(); await esp(300);
    const mot2 = document.querySelector('#chBody .dpanel.fam-gen .laimotor');
    o.medSel = mot2 && mot2.querySelector('select').disabled;
    o.medTxt = mot2 && mot2.textContent;
    /* el diálogo y el instalador */
    laiMacDialogo('instalar'); await esp(300);
    o.dlg = (document.querySelector('#modal [data-laimacdlg]') || {}).textContent || '';
    await esp(2300);
    o.dlg2 = (document.querySelector('#modal [data-laimacdlg]') || {}).textContent || '';
    /* dónde está y cómo quitarlo, con el programa funcionando: sin «Olvidar» */
    LAI_MAC.sec = 'quitar'; laiMacPintar(); await esp(50);
    o.dlgQ = { txt: (document.querySelector('#modal [data-laimacdlg]') || {}).textContent || '', olvidar: !!document.querySelector('#modal [data-laiolvidar]') };
    /* soltar de la memoria (programa 1.2): Estado dice lo cargado y lo que
       ocupa; el botón lo suelta en el programa */
    const caja12 = () => (document.querySelector('#modal [data-laimacdlg]') || {}).textContent || '';
    laiMacHola(); await esp(200);
    LAI_MAC.sec = 'estado'; laiMacPintar(); await esp(50);
    const bs = document.querySelector('#modal [data-laisoltar]');
    o.sol = { antes: LAI_MAC.est && LAI_MAC.est.cargado, boton: !!bs, txt: caja12() };
    if (bs) bs.click();
    for (let i = 0; i < 40 && LAI_MAC.est && LAI_MAC.est.cargado; i++) await esp(50);
    await esp(400);
    o.sol.despues = LAI_MAC.est && LAI_MAC.est.cargado; o.sol.txt2 = caja12(); o.sol.boton2 = !!document.querySelector('#modal [data-laisoltar]');
    /* con un programa de antes (protocolo 2) no hay botón: no contestaría */
    const est0 = LAI_MAC.est;
    LAI_MAC.est = Object.assign({}, est0, { v: 2, version: '1.1', cargado: 'medium', memoria: undefined }); laiMacPintar(); await esp(30);
    o.sol.viejo = { boton: !!document.querySelector('#modal [data-laisoltar]'), txt: caja12() };
    LAI_MAC.est = Object.assign({}, est0, { cargado: 'medium', memoria: 5.1e9 });
    aplicarIdioma('en'); laiMacPintar(); await esp(30);
    o.sol.en = caja12();
    aplicarIdioma('es'); LAI_MAC.est = est0; laiMacHola(); await esp(200);
    closeModal();
    const ins = laiMacInstalador(['medium', 'small']);
    o.ins = { modelos: /MODELOS="medium small"/.test(ins), puerto: ins.includes('PUERTO=' + PM), commit: ins.includes('COMMIT=' + LAI_MAC.COMMIT), version: ins.includes('VERSION=' + LAI_MAC.VERSION),
      huecos: (ins.match(/__(PUERTO|MODELOS|COMMIT|VERSION|SERVIDOR)__/g) || []).length, empieza: ins.slice(0, 11) };
    aplicarIdioma('en'); __abrir(); await esp(300);
    o.en = (document.querySelector('#chBody .dpanel.fam-gen .laimotor') || {}).textContent || '';
    aplicarIdioma('es');
    return o;
  }, PM);
  ok(r.autoSin.intentos === 0 && r.autoSin.motor !== 'mac', 'sin haberlo visto nunca en este ordenador, Automático no busca el programa', r.autoSin);
  ok(r.conocido && r.autoCon === 'mac', 'en cuanto se ha visto una vez, Automático lo prefiere', [r.conocido, r.autoCon]);
  ok(r.con && r.est && r.est.sim && r.est.small === true && r.est.medium === false && r.est.v === r.est.cli, 'DAWning encuentra el programa y sabe qué modelos tiene bajados', r.est);
  ok(r.medium && r.medium.modelo === 'medium' && r.medium.motor === 'mac' && Math.abs(r.medium.bpm - 120) < 0.5 && r.medium.len === 16 && /Medium · Mac/.test(r.medium.res), 'con MEDIUM genera en el Mac, y el loop se mide y se prepara como siempre', r.medium);
  ok(r.fases.includes('bajando') && r.fases.includes('paso') && r.estDespues === true, 'si al Mac le falta el modelo lo baja antes, con su progreso, y después lo tiene', [r.fases, r.estDespues]);
  ok(r.small && r.small.modelo === 'small' && r.small.motor === 'mac', 'con SMALL y Automático, también prefiere el Mac', r.small);
  ok(r.cancel.c === null && r.cancel.est === 'Cancelado', 'cancelar en mitad de una generación en el Mac', r.cancel);
  ok(r.panel && /Loop Kreaitor para Mac: funcionando/.test(r.panel.txt) && /SMALL/.test(r.panel.txt) && r.panel.alto <= 234, 'el panel MOTOR dice que el programa funciona, con el conmutador del modelo, dentro del techo', r.panel);
  ok(r.medSel === true && /Medium corre en Loop Kreaitor para Mac/.test(r.medTxt || ''), 'con MEDIUM el motor no se elige: es el Mac', [r.medSel, r.medTxt]);
  ok(/Descargar el instalador/.test(r.dlg) && /bash ~\/Downloads\/instalar-loopai\.command/.test(r.dlg) && /Funcionando/.test(r.dlg2), 'el diálogo enseña cómo instalarlo y, con el programa funcionando, su estado', [r.dlg.slice(0, 120), r.dlg2.slice(0, 160)]);
  ok(r.sol.antes === 'small' && r.sol.boton && /En la memoria: Small · ocupa 1,7 GB/.test(r.sol.txt) && /15 minutos/.test(r.sol.txt), 'Estado dice qué modelo está en la memoria y lo que ocupa, con «Soltar de la memoria»', r.sol.txt.slice(-260));
  ok(r.sol.despues === null && !r.sol.boton2 && /Ningún modelo en la memoria/.test(r.sol.txt2), 'el botón suelta el modelo en el programa, y Estado lo dice', [r.sol.despues, r.sol.txt2.slice(-160)]);
  ok(!r.sol.viejo.boton && /vuelve a pasar el instalador: lo bajado se conserva/.test(r.sol.viejo.txt), 'con un programa de antes no hay botón: dice que se vuelva a pasar el instalador', r.sol.viejo.txt.slice(-260));
  ok(/In memory: Medium · takes 5\.1 GB/.test(r.sol.en) && /Release from memory/.test(r.sol.en) && !/memoria|Soltar|ocupa/.test(r.sol.en), 'soltar, en inglés', r.sol.en.slice(-260));
  ok(r.ins.modelos && r.ins.puerto && r.ins.commit && r.ins.version && r.ins.huecos === 0 && r.ins.empieza === '#!/bin/bash', 'el instalador sale relleno: modelos, puerto, commit de Stability y versión', r.ins);
  ok(/Loop Kreaitor for Mac: running/.test(r.en) && !/funcionando|Navegador/.test(r.en), 'el panel MOTOR, en inglés', r.en.slice(0, 200));
  /* sin programa: Medium lo dice */
  prog.kill(); await new Promise(z => setTimeout(z, 600));
  const r2 = await pg.evaluate(async () => {
    const d = __d; d.params.mod = 1;
    await new Promise(z => setTimeout(z, 300));
    const c = await laiGenerar(d);
    const o = { c, est: (LAI.est.get(d.id) || {}), vivo: laiMacVivo() };
    d.params.mod = 0;
    /* quitado: el diálogo lo ve parado y ofrece olvidarlo; en inglés también */
    const esp = ms => new Promise(z => setTimeout(z, ms));
    const caja = () => document.querySelector('#modal [data-laimacdlg]');
    aplicarIdioma('en'); laiMacDialogo('quitar'); await esp(300);
    o.qEn = (caja() || {}).textContent || '';
    closeModal(); aplicarIdioma('es');
    laiMacDialogo('quitar'); await esp(2600);
    const bt = document.querySelector('#modal [data-laiolvidar]');
    o.q = { txt: (caja() || {}).textContent || '', boton: !!bt, conocido: laiMacConocido() };
    if (bt) bt.click();
    await esp(100);
    o.olvido = { conocido: laiMacConocido(), boton: !!document.querySelector('#modal [data-laiolvidar]') };
    closeModal(); await esp(1200);
    const WS0 = window.WebSocket; let intentos = 0;
    window.WebSocket = function (...a) { intentos++; return new WS0(...a); };
    o.olvido.motor = await laiMotor('auto', 'small');
    await esp(5600);
    window.WebSocket = WS0;
    o.olvido.intentos = intentos;
    return o;
  });
  ok(r2.c === null && !r2.vivo && /Medium corre en Loop Kreaitor para Mac/.test(r2.est.txt || '') && r2.est.err, 'sin el programa, MEDIUM dice que hace falta Loop Kreaitor para Mac', r2);
  ok(/Ahora mismo sigue funcionando/.test(r.dlgQ.txt) && r.dlgQ.txt.includes('~/Library/Application Support/DAWning/LoopAI') && r.dlgQ.txt.includes('models--stabilityai--stable-audio-3-optimized') && /desinstalar\.command/.test(r.dlgQ.txt) && /⌘⇧G/.test(r.dlgQ.txt) && !r.dlgQ.olvidar, 'el diálogo dice dónde está el programa y los modelos y cómo quitarlo; funcionando, no ofrece olvidarlo', r.dlgQ);
  ok(r2.q.boton && r2.q.conocido && /no está funcionando/.test(r2.q.txt), 'quitado el programa, el diálogo lo ve parado y ofrece olvidarlo', r2.q);
  ok(!r2.olvido.conocido && !r2.olvido.boton && r2.olvido.motor !== 'mac' && r2.olvido.intentos === 0, 'olvidado, DAWning deja de buscarlo: Automático no lo intenta y el panel tampoco', r2.olvido);
  ok(/Where it is and how to remove it/.test(r2.qEn) && /Forget Loop Kreaitor for Mac/.test(r2.qEn) && !/Dónde|quitarlo|carpetas|funcionando/.test(r2.qEn), 'dónde está y cómo quitarlo, en inglés', r2.qEn.slice(0, 300));
  ok(!/Traceback/.test(progLog), 'el programa no ha fallado por dentro', progLog.slice(-400));
}

/* 13 · ESTILOS (LoRA, 10-oct-2026): el programa sabe de estilos y de
   material; el material sale de clips, de una pista y de una carpeta, con la
   descripción como la pide Loop Kreaitor; la sección ESTILO; generar con un estilo;
   el diálogo; Underfit arranca. Con estilos de mentira (cabeceras de
   .safetensors) y un Underfit de mentira que sólo contesta /api/status. */
{
  const html = String(HTML);
  const blq = (/<script type="text\/plain" id="laimac">([\s\S]*?)<\/script>/.exec(html) || [, ''])[1];
  const inst = blq.slice(blq.indexOf('/*') + 2, blq.lastIndexOf('*/'));
  const py = (/<<'LOOPAI_SERVIDOR_PY'\n([\s\S]*?)\nLOOPAI_SERVIDOR_PY\n/.exec(inst) || [, ''])[1];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopaiest-'));
  fs.writeFileSync(path.join(dir, 'servidor.py'), py);
  const st = (rel, meta) => {
    const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true });
    const h = Buffer.from(JSON.stringify({ __metadata__: { lora_config: JSON.stringify(meta) } }));
    const n = Buffer.alloc(8); n.writeBigUInt64LE(BigInt(h.length)); fs.writeFileSync(f, Buffer.concat([n, h]));
  };
  st('estilos/dub.safetensors', { base_model: 'sa3-medium', step: 3000 });
  st('underfit-estado/runs/r1/s1/checkpoints/mi-estilo-step=2000-epoch=3.safetensors', { base_model: 'sa3-medium' });
  st('underfit-estado/runs/r1/s1/checkpoints/mi-estilo-step=4000-epoch=6.safetensors', { base_model: 'sa3-medium' });
  st('underfit-estado/runs/r2/s1/checkpoints/peque-step=1000-epoch=1.safetensors', { base_model: 'sa3-sm-music' });
  const PM = PUERTO + 41, PU = PUERTO + 43;
  fs.mkdirSync(path.join(dir, 'underfit/dashboard'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'underfit/.venv/bin'), { recursive: true });
  fs.symlinkSync(execFileSync('which', ['python3']).toString().trim(), path.join(dir, 'underfit/.venv/bin/python'));
  fs.writeFileSync(path.join(dir, 'underfit/dashboard/server.py'), `import os, http.server
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200 if self.path.startswith('/api/status') else 404); self.end_headers(); self.wfile.write(b'{}')
    def log_message(self, *a): pass
http.server.HTTPServer((os.environ['UNDERFIT_DASHBOARD_HOST'], int(os.environ['UNDERFIT_DASHBOARD_PORT'])), H).serve_forever()
`);
  const prog = spawn('python3', [path.join(dir, 'servidor.py'), '--simulado', '--puerto', String(PM)], { stdio: ['ignore', 'ignore', 'pipe'], env: Object.assign({}, process.env, { LOOPAI_UNDERFIT_PUERTO: String(PU) }) });
  let progLog = ''; prog.stderr.on('data', d => { progLog += d; });
  /* Hasta que conteste (con la máquina cargada tarda más de un segundo). */
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + PM + '/estado')).ok) break; } catch (e) { } await new Promise(z => setTimeout(z, 100)); }
  const r = await pg.evaluate(async (PM) => {
    const o = {}, esp = ms => new Promise(z => setTimeout(z, ms)), d = __d, t = __t;
    if (E.playing) stop();
    LAI_MAC.PUERTO = PM;
    try { localStorage.setItem(LAI_MAC_VISTO, '1'); localStorage.setItem('dawning.loopaiMotor', 'auto'); } catch (e) { }
    o.con = await laiMacConectar(2000);
    o.v2 = laiMacConEstilos();
    o.estilos = laiEstilos().map(x => x.nombre + ':' + x.paso);
    o.todos = (LAI_MAC.est.estilos || []).length;
    /* la descripción del material, con las palabras de la petición */
    d.params.desc = 'dub techno chord stabs'; d.params.conT = 1; d.params.conE = 1;
    const pe = laiPeticion(d);
    o.texto = { pet: pe.prompt, mat: laiTextoMaterial('dub techno chord stabs', pe.bpm, 1, 1), sinT: laiTextoMaterial('x', 120, 0, 1), sinE: laiTextoMaterial('x', 120, 1, 0) };
    /* un clip de audio de verdad: dos segundos de un La */
    const sr = ctx.sampleRate, b = new AudioBuffer({ length: sr * 2, sampleRate: sr, numberOfChannels: 2 });
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = 0.3 * Math.sin(2 * Math.PI * 220 * i / sr); }
    const bid = addBuffer(b, 'la prueba');
    const clip = { id: uid('c'), name: 'Clip La', bufId: bid, start: 64, offset: 0, len: 4, loop: false, loopLen: 4, fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: P.bpm, transpose: 0,
      wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } };
    t.clips.push(clip); E.rebuild();
    setSelection([clip.id], clip.id);
    const antesMute = P.tracks.map(x => x.mute).join(), antesCl = t.clips.length;
    const lc = await laiMaterialClips(selectedClips(), { desc: 'warm sine', conT: 1, conE: 1 });
    o.clips = { n: lc.length, nombre: lc[0] && lc[0].nombre, texto: lc[0] && lc[0].texto, bytes: lc[0] && lc[0].datos.byteLength,
      restaurado: P.tracks.map(x => x.mute).join() === antesMute && t.clips.length === antesCl && t.clips.includes(clip) };
    o.mandados = await laiMaterialMandar('Prueba', lc);
    /* una pista entera, en trozos de compases enteros hacia 30 s: el bucle de
       64 a 184 son dos trozos de quince compases a 120, y el segundo, mudo */
    const otros = t.clips; t.clips = [clip];
    P.loop.a = 64; P.loop.b = 184;
    const lp = await laiMaterialPista(t, { desc: 'sine pad', conT: 1, conE: 0, tramo: 'bucle' });
    o.pista = { n: lp.length, nombres: lp.map(x => x.nombre), textos: lp.map(x => x.texto) };
    t.clips = otros;
    await laiMaterialMandar('Prueba', lp);
    /* una carpeta: el .txt de al lado manda; sin él, la común; lo grande no va */
    const wav = await encodeWAV([new Float32Array(44100).fill(0.1), new Float32Array(44100).fill(0.1)], 44100, 16).arrayBuffer();
    const grande = { name: 'enorme.wav', size: 61 * 1024 * 1024, arrayBuffer: async () => new ArrayBuffer(8) };
    const la = await laiMaterialArchivos([new File([wav], 'uno.wav'), new File(['tribal drums, 100 BPM'], 'uno.txt'), new File([wav], 'dos_loop-final.wav'), new File(['x'], 'notas.pdf'), grande], { desc: '' });
    o.carpeta = { n: la.length, textos: la.map(x => x.nombre + '=' + x.texto), grandes: la.grandes };
    await laiMaterialMandar('Carpeta', la);
    /* el Lanzador: una vuelta de cada clip, con el nombre de la pista delante */
    lzAsegurar(t);
    const nomT = t.name; t.name = 'Slap Bass';
    const cl1 = Object.assign({}, clip, { id: uid('c'), name: 'Groove', start: 0, len: 8, loop: true, loopA: 0, loopLen: 2 });
    const cl2 = Object.assign({}, clip, { id: uid('c'), name: 'Fill', start: 0, len: 4, loop: false });
    t.slots[0] = cl1; t.slots[1] = cl2;
    o.lzOps = laiLanzOpciones();
    const l1 = await laiMaterialLanzador(laiLanzClips(1), { desc: '', conT: 1, conE: 0 });
    const lt = await laiMaterialLanzador(laiLanzClips('todo'), { desc: 'dub techno', conT: 0, conE: 0 });
    o.lz = { fila: l1.map(x => x.nombre + '=' + x.texto), todo: lt.map(x => x.texto), bytes: lt.map(x => x.datos.byteLength),
      intactos: t.slots[0] === cl1 && cl1.start === 0 && cl1.len === 8 && t.clips.includes(clip) };
    t.name = 'Audio 3';
    o.lzFabrica = (await laiMaterialLanzador(laiLanzClips(0), { desc: 'warm', conT: 0, conE: 0 })).map(x => x.texto);
    t.name = nomT; t.slots[0] = null; t.slots[1] = null;
    o.lzVacio = laiLanzOpciones().n;
    laiMacHola(); await esp(300);
    o.material = (LAI_MAC.est.material || []).map(c => c.nombre + ':' + c.archivos);
    /* la sección ESTILO */
    __abrir(); await esp(300);
    d.params.mod = 0; d.params.est = ''; renderChain(); await esp(300);
    let sec = document.querySelector('#chBody .dpanel.fam-gen .laiestilo');
    o.panSmall = sec && { dis: sec.querySelector('select').disabled, txt: sec.textContent };
    d.params.mod = 1; renderChain(); await esp(300);
    sec = document.querySelector('#chBody .dpanel.fam-gen .laiestilo');
    o.panMed = sec && { dis: sec.querySelector('select').disabled, ops: [...sec.querySelectorAll('option')].map(x => x.textContent), grupos: [...sec.querySelectorAll('optgroup')].map(x => x.label) };
    const pan = document.querySelector('#chBody .dpanel.fam-gen');
    o.altos = pan ? [...pan.querySelectorAll('.sect')].map(s => { const h0 = s.style.height; s.style.height = '0px'; const h = s.scrollHeight; s.style.height = h0; return h; }) : [];
    o.ancho = pan ? Math.round(pan.getBoundingClientRect().width) : 0;
    o.desborda = pan ? [...pan.querySelectorAll('.sect')].filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.textContent.slice(0, 12) + ':' + s.scrollWidth + '/' + s.clientWidth) : ['?'];
    /* elegirlo en el desplegable */
    const se = sec && sec.querySelector('select'); if (se) { se.value = 'estilos/dub.safetensors'; se.dispatchEvent(new Event('change')); }
    o.elegido = d.params.est;
    /* generar con estilo, al 50 % */
    d.params.fza = 0.5;
    t.clips = t.clips.filter(c => c !== clip);
    const c1 = await laiGenerar(d);
    o.gen = c1 && { estilo: c1.loopai.estilo, fuerza: c1.loopai.fuerza, modelo: c1.loopai.modelo, res: laiResumen(LAI.res.get(d.id))[2] };
    o.cargado = LAI_MAC.est && LAI_MAC.est.estilo;
    if (E.playing) stop();
    /* con SMALL no se manda */
    d.params.mod = 0;
    const c2 = await laiGenerar(d);
    o.small = c2 && { estilo: c2.loopai.estilo, motor: c2.loopai.motor };
    if (E.playing) stop();
    /* un estilo que ya no está */
    d.params.mod = 1; d.params.est = 'estilos/no-esta.safetensors';
    const c3 = await laiGenerar(d);
    o.noEsta = { c: c3, est: (LAI.est.get(d.id) || {}).txt };
    d.params.est = '';
    /* el diálogo */
    laiEstilosDialogo(d, 'material'); await esp(500);
    const caja = () => document.querySelector('#modal [data-laiestdlg]');
    o.dlgMat = caja().textContent;
    o.dlgSecs = [...caja().querySelectorAll('.mcpcab')].map(x => x.textContent);
    o.dlgUnaAbierta = caja().querySelectorAll('.mcpsec.on').length;
    LAI_EST.sec = 'entrenar'; laiEstPintar(); await esp(100);
    o.dlgEnt = caja().textContent;
    o.ruta = (caja().querySelector('[data-lairuta]') || {}).textContent || '';
    LAI_EST.sec = 'estilos'; laiEstPintar(); await esp(100);
    o.dlgEst = caja().textContent;
    const usar = [...caja().querySelectorAll('[data-laiusar]')].find(b => b.dataset.laiusar.includes('mi-estilo-step=4000'));
    if (usar) usar.click();
    await esp(100);
    o.usado = d.params.est;
    /* Underfit arranca (el de mentira) y dice su dirección */
    try { o.uf = (await laiMacOrden({ t: 'underfit' })).url; } catch (e) { o.uf = 'ERROR ' + e.message; }
    /* borrar un conjunto, por el botón: dos pulsaciones */
    LAI_EST.sec = 'material'; laiEstPintar(); await esp(100);
    const bb = [...caja().querySelectorAll('[data-laiborrar]')].find(b => b.dataset.laiborrar === 'Carpeta');
    if (bb) { bb.click(); o.primera = bb.textContent; bb.click(); }
    await esp(2600);
    o.trasBorrar = (LAI_MAC.est.material || []).map(c => c.nombre);
    o.dlgRefrescado = !!caja() && /Prueba/.test(caja().querySelector('[data-laimat]').textContent) && !/Carpeta/.test(caja().querySelector('[data-laimat]').textContent);
    /* en inglés */
    aplicarIdioma('en'); laiEstPintar(); await esp(100);
    o.dlgEn = caja().textContent;
    __abrir(); await esp(300);
    o.panEn = (document.querySelector('#chBody .dpanel.fam-gen .laiestilo') || {}).textContent || '';
    closeModal(); aplicarIdioma('es');
    d.params.est = ''; d.params.mod = 0;
    return o;
  }, PM);
  ok(r.con && r.v2, 'el programa 1.1 dice que sabe de estilos', [r.con, r.v2]);
  ok(JSON.stringify(r.estilos) === JSON.stringify(['dub:3000', 'mi-estilo:2000', 'mi-estilo:4000']) && r.todos === 4, 'lista los estilos de Underfit y de la carpeta, con su paso; los de otro modelo no se ofrecen', [r.estilos, r.todos]);
  ok(r.texto.pet === r.texto.mat && /BPM/.test(r.texto.mat) && !/BPM/.test(r.texto.sinT) && /BPM$/.test(r.texto.sinE), 'la descripción del material se escribe como la petición de Loop Kreaitor', r.texto);
  ok(r.clips.n === 1 && r.clips.nombre === 'Clip La.wav' && /^warm sine, \d+(\.\d+)? BPM/.test(r.clips.texto) && r.clips.bytes > 44100 * 4 && r.clips.restaurado && r.mandados === 1, 'un clip elegido sale como WAV con su descripción, y el proyecto queda como estaba', r.clips);
  ok(r.pista.n === 1 && /001\.wav$/.test(r.pista.nombres[0]) && /^sine pad, \d/.test(r.pista.textos[0]) && !/minor|major/i.test(r.pista.textos[0]), 'una pista entera sale en trozos, sin los que están en silencio', r.pista);
  ok(r.carpeta.n === 2 && r.carpeta.textos.includes('uno.wav=tribal drums, 100 BPM') && r.carpeta.textos.includes('dos_loop-final.wav=dos loop final') && r.carpeta.grandes.length === 1, 'una carpeta: el .txt de al lado manda; sin él, el nombre; lo de más de 60 MB no va', r.carpeta);
  ok(r.lzOps.n === 2 && /Todo el Lanzador \(2\)/.test(r.lzOps.html) && /Escena 1 \(1\)/.test(r.lzOps.html) && /Escena 2 \(1\)/.test(r.lzOps.html) && r.lzVacio === 0
    && r.lz.fila.length === 1 && /^Slap Bass · 2 · Fill\.wav=Slap Bass, \d+(\.\d+)? BPM$/.test(r.lz.fila[0])
    && r.lz.todo.join('|') === 'Slap Bass, dub techno|Slap Bass, dub techno' && Math.abs(r.lz.bytes[1] / r.lz.bytes[0] - 2) < 0.05 && r.lz.intactos
    && r.lzFabrica.join() === 'Groove, warm', 'el Lanzador: una escena o todo, una vuelta de cada clip, con el nombre de la pista delante (y el del clip si la pista tiene el de fábrica)', [r.lzOps, r.lz, r.lzFabrica, r.lzVacio]);
  ok(r.material.includes('Prueba:2') && r.material.includes('Carpeta:2'), 'el programa cuenta el material por conjunto', r.material);
  const mat = path.join(dir, 'material');
  const archivos = fs.existsSync(mat) ? execFileSync('find', [mat, '-type', 'f']).toString().trim().split('\n').map(f => path.relative(mat, f)).sort() : [];
  const txtClip = fs.existsSync(path.join(mat, 'Prueba/Clip La.txt')) ? fs.readFileSync(path.join(mat, 'Prueba/Clip La.txt'), 'utf8') : '';
  ok(archivos.includes('Prueba/Clip La.wav') && archivos.includes('Prueba/Clip La.txt') && txtClip.startsWith('warm sine') && !archivos.some(f => f.startsWith('Carpeta/')), 'en el Mac: cada audio con su .txt al lado, en la carpeta de su conjunto (y el borrado, borrado)', archivos);
  ok(r.panSmall && r.panSmall.dis && /Los estilos son de MEDIUM/.test(r.panSmall.txt), 'con SMALL la sección ESTILO no se elige y lo dice', r.panSmall);
  ok(r.panMed && !r.panMed.dis && r.panMed.ops[0] === 'Ninguno' && r.panMed.ops.length === 4 && r.panMed.grupos.join() === 'dub,mi-estilo', 'con MEDIUM, Ninguno y los estilos agrupados por nombre', r.panMed);
  ok(r.altos.length === 4 && r.altos.every(h => h <= 234) && !r.desborda.length, 'las cuatro secciones, dentro del techo de Raids, y ninguna se sale de su ancho', [r.altos, r.ancho, r.desborda]);
  ok(r.elegido === 'estilos/dub.safetensors', 'elegirlo en el desplegable lo guarda en el Loop Kreaitor', r.elegido);
  ok(r.gen && r.gen.estilo === 'dub · paso 3000' && r.gen.fuerza === 0.5 && r.gen.modelo === 'medium' && /estilo dub · paso 3000 50 %/.test(r.gen.res) && r.cargado && r.cargado.id === 'estilos/dub.safetensors' && r.cargado.fuerza === 0.5,
    'genera con el estilo y su fuerza: el Mac lo carga, y el clip y el resumen lo dicen', [r.gen, r.cargado]);
  ok(r.small && r.small.estilo === null, 'con SMALL el estilo no se manda', r.small);
  ok(r.noEsta.c === null && /El estilo ya no está en el Mac/.test(r.noEsta.est || ''), 'un estilo que ya no está se dice, y no se genera', r.noEsta);
  ok(/Material para entrenar/.test(r.dlgSecs.join()) && r.dlgSecs.length === 3 && r.dlgUnaAbierta === 1 && /Prueba/.test(r.dlgMat) && /Clips elegidos/.test(r.dlgMat), 'el diálogo: tres secciones en acordeón, una abierta, con el material', [r.dlgSecs, r.dlgUnaAbierta]);
  ok(/Abrir Underfit/.test(r.dlgEnt) && /DoRA-rows/.test(r.dlgEnt) && /material[\/\\](Carpeta|Prueba)$/.test(r.ruta), 'Entrenar en Underfit: el botón, los pasos y la carpeta del conjunto para pegar', [r.ruta]);
  ok(/mi-estilo/.test(r.dlgEst) && /Hay 1 de otro modelo/.test(r.dlgEst) && /mi-estilo-step=4000/.test(r.usado || ''), 'Estilos: la lista, los de otro modelo contados, y «Usar en este Loop Kreaitor»', r.usado);
  ok(r.uf === 'http://127.0.0.1:' + (PUERTO + 43) + '/', 'Underfit arranca y dice su dirección', r.uf);
  ok(/Pulsa otra vez/.test(r.primera || '') && !r.trasBorrar.includes('Carpeta') && r.dlgRefrescado, 'borrar un conjunto pide una segunda pulsación, y la lista se pone al día sola', [r.primera, r.trasBorrar]);
  ok(/Training material/.test(r.dlgEn) && !/Material para entrenar|Conjunto|Descripción/.test(r.dlgEn) && /None|Styles…/.test(r.panEn) && !/Ninguno|Estilos…/.test(r.panEn), 'el diálogo y la sección ESTILO, en inglés', [r.dlgEn.slice(0, 200), r.panEn]);
  ok(/estilo dub\.safetensors al 0\.5/.test(progLog) && !/Traceback/.test(progLog), 'el programa generó con el estilo, y sin fallos por dentro', progLog.slice(-500));
  prog.kill();
  /* El patrón se arma aquí para que no case con la línea de órdenes de quien lance la prueba. */
  /* El proceso es `…/underfit/.venv/bin/python dashboard/server.py`: entre
     `/underfit/` y `dashboard` va el intérprete. Sin el `.*` no casaba y el
     Underfit de mentira se quedaba con el 9983, el puerto que usa después
     probar_aioneshot. El patrón va troceado para no casar con este proceso. */
  try { execFileSync('pkill', ['-f', ['loopaiest-', '.*/underfit/', '.*dashboard/server.py'].join('')]); } catch (e) { }
}

ok(err.length === 0, 'sin errores en la página', err);
await b.close(); srv.close();
console.log(fallos.length ? `\n${fallos.length} de ${n} fallan` : `\nlas ${n} comprobaciones pasan`);
process.exit(fallos.length ? 1 : 0);
