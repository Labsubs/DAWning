/* probar_ableton.mjs — ABLETON PARA MAC: node probar_ableton.mjs [html] [puerto]
   Pedido por Lord Labsubs el 11-oct-2026 («vamos con la opción 1»): un
   programa del Mac, propio, que pasa los sets de Ableton Live a DAWning y los
   proyectos de DAWning a Live con DawVert, con los diálogos del Mac, «Mostrar
   en el Finder» y soltar un .als.
   El programa es EL DE VERDAD —sacado del instalador que lleva el HTML— en
   modo simulado (los diálogos contestan lo que diga la prueba, el Finder no se
   abre) y DawVert corre de verdad, con los arreglos del instalador:
     0 · el instalador: el bloque es un comentario, lleva el programa, sus
         ayudantes y los arreglos tal cual están en `_parches/ableton_mac`, sale
         relleno y `bash -n` lo da por bueno;
     1 · conecta y dice qué tiene; /estado; un origen de fuera, fuera;
     2 · exportar: «Nombre Project/Nombre.als» comprimido, con «Ableton
         Project Info» y las muestras en Samples/Imported, apuntadas por la
         ruta absoluta y la relativa, `Type` 2 y `NextPointeeId` bien; la
         segunda vez «Nombre 2»; nada a medias en DawVert ni en el trabajo;
     3 · Mostrar en el Finder: lo que ha hecho, sí; lo demás, no;
     4 · importar con el diálogo: la vuelta del proyecto exportado, con sus
         pistas; un set de Live 12 (con sus muestras por la ruta relativa) y
         su informe, con las escenas en el Lanzador;
     4c · los plugins VST3 y AU con su estado (1.5, 8-dic-2026): el set de
         Lord Labsubs (`plugins/testvst.als`, un Console 1 en cada canal y un
         Model 82 en AU) entra con ellos; un proyecto con un grupo, un VST3,
         un instrumento AU, un CLAP y el máster sale a Live con los suyos en
         su pista y con el grupo entero, y vuelve igual; a un programa
         anterior a la 1.5 no se le mandan;
     5 · soltar el .als en el arreglo: entra; sus muestras, por la ruta
         absoluta, y si no están se dice;
     6 · lo que no: un set de Live 9 lo dice claro; un archivo que no es un
         set; cancelar mientras el diálogo está abierto no toca el proyecto; dos
         a la vez, no;
     7 · el menú, el diálogo en acordeón en los dos idiomas, la guía y los
         créditos;
     8 · sin programa: importar abre el diálogo que lo instala.
   DawVert: `ABLETON_DAWVERT` o ~/.cache/dawning-dawvert/DawVert, con su
   `.venv` (lo prepara `ableton/traer.sh`). Rotos: `_ableton_rotos.py`. */
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os'; import zlib from 'zlib';
import { spawn, execFileSync } from 'child_process';
const AQUI = path.dirname(new URL(import.meta.url).pathname);
const HTML = fs.readFileSync(process.argv[2] || AQUI + '/../dawning.html');
const PUERTO = +(process.argv[3] || 12530);
process.env.DAWNING_PUERTOS = String(PUERTO); // los servidores sólo aceptan el Origin de los puertos de DAWning (auditoría de los ports, punto 4)
const DV = process.env.ABLETON_DAWVERT || path.join(os.homedir(), '.cache/dawning-dawvert/DawVert');
const FUENTES = process.env.ABLETON_FUENTES || AQUI + '/../_parches/ableton_mac';
const FIJ = AQUI + '/ableton';
const PY = DV + '/.venv/bin/python';
if (!fs.existsSync(PY)) { console.log('MAL falta DawVert en ' + DV + ': sh ableton/traer.sh'); process.exit(1); }
const fallos = []; let n = 0;
const ok = (c, t, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + JSON.stringify(x).slice(0, 500))); if (!c) fallos.push(t); };
const esp = ms => new Promise(z => setTimeout(z, ms));

/* ---- 0 · el instalador ---- */
const html = String(HTML);
const blq = (/<script type="text\/plain" id="ablmac">([\s\S]*?)<\/script>/.exec(html) || [, ''])[1];
const inst = blq.slice(blq.indexOf('/*') + 2, blq.lastIndexOf('*/')).replace(/^\n/, '');
const pieza = marca => (new RegExp("<<'" + marca + "'\\n([\\s\\S]*?)\\n" + marca + '\\n').exec(inst) || [, null])[1];
const piezas = { 'servidor.py': 'ABLETON_SERVIDOR_PY', 'l12a11.py': 'ABLETON_L12A11_PY', 'als_muestras.py': 'ABLETON_MUESTRAS_PY', 'als_plugins.py': 'ABLETON_PLUGINS_PY', 'dawvert_parches.diff': 'ABLETON_DIFF' };
ok(blq.trim().startsWith('/*') && blq.trim().endsWith('*/') && /launchctl bootstrap/.test(inst) && /codeload\.github\.com\/SatyrDiamond\/DawVert/.test(inst),
  'el HTML lleva el instalador como comentario de JavaScript, con launchd y DawVert de GitHub', inst.length);
{
  const dist = Object.entries(piezas).filter(([f, m]) => { const p = pieza(m); return p === null || p !== fs.readFileSync(path.join(FUENTES, f), 'utf8').replace(/\n+$/, ''); }).map(([f]) => f);
  ok(!dist.length, 'el programa, sus tres ayudantes y los arreglos de DawVert van dentro tal cual están en _parches/ableton_mac', dist);
}
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ablmac-'));
for (const [f, m] of Object.entries(piezas)) fs.writeFileSync(path.join(DIR, f), (pieza(m) || '') + '\n');
const SALIDA = path.join(DIR, 'salida'), DATOS = path.join(DIR, 'datos');
fs.mkdirSync(SALIDA); fs.mkdirSync(DATOS);

const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(z => srv.listen(PUERTO, z));
const B = 'http://localhost:' + PUERTO;
const PM = PUERTO + 41;
let prog = null, progLog = '';
const arrancar = async () => {
  /* Otro programa en el puerto (el de una prueba anterior que se quedó a
     medias) contestaría por éste. */
  try { await fetch('http://127.0.0.1:' + PM + '/estado'); console.log('MAL el puerto ' + PM + ' ya está ocupado'); process.exit(1); } catch (e) { }
  prog = spawn(PY, [path.join(DIR, 'servidor.py'), '--simulado', '--puerto', String(PM), '--dawvert', DV, '--datos', DATOS], { stdio: ['ignore', 'pipe', 'pipe'] });
  prog.stdout.on('data', d => { progLog += d; }); prog.stderr.on('data', d => { progLog += d; });
  for (let i = 0; i < 150; i++) { try { if ((await fetch('http://127.0.0.1:' + PM + '/estado')).ok) return true; } catch (e) { } await esp(100); }
  return false;
};
ok(await arrancar(), 'el programa sacado del instalador arranca en simulado', progLog.slice(-300));

const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'es-ES', acceptDownloads: true }).then(c => c.newPage());
/* Esto es Ableton para MAC, también si la prueba corre en Linux: fuera del Mac
   el diálogo es otro, y los atajos se leen con Ctrl (teclas-fuera-del-mac.js). */
await pg.addInitScript(() => { try { localStorage.setItem('dawning.loopaiSO', 'mac'); localStorage.setItem('dawning.teclas', 'mac'); } catch (e) { } });
const err = []; pg.on('pageerror', e => err.push(e.message.slice(0, 220)));
await pg.goto(B + '/', { waitUntil: 'load', timeout: 180000 });
await pg.waitForTimeout(2600);

/* el instalador relleno (con el puerto de siempre: la prueba lo cambia después) */
{
  const r = await pg.evaluate(() => { const t = ablInstalador(); return { t, resto: (t.match(/__[A-Z0-9_]+__/g) || []).filter(x => x !== '__init__' && x !== '__main__' && x !== '__file__' && x !== '__name__') }; });
  ok(!r.resto.length && /^PUERTO=9913$/m.test(r.t) && /^COMMIT=c6c8be9e0660d9e75a3acecce43a13b0dbe0029c$/m.test(r.t) && /^VERSION=1\.18$/m.test(r.t),
    'el instalador sale relleno: puerto, commit de DawVert y versión', r.resto);
  fs.writeFileSync(path.join(DIR, 'instalar.command'), r.t);
  let bien = true; try { execFileSync('bash', ['-n', path.join(DIR, 'instalar.command')]); } catch (e) { bien = false; }
  ok(bien, 'bash -n da por bueno el instalador');
}
await pg.evaluate(PM => { ABL.PUERTO = PM; try { localStorage.removeItem(ABL_VISTO); } catch (e) { } }, PM);

/* ---- 1 · conecta ---- */
{
  const r = await pg.evaluate(async () => { const c = await ablConectar(2000); return { c, est: ABL.est, visto: ablConocido() }; });
  ok(r.c && r.est.simulado && r.est.version === '1.18' && r.est.dawvert === 'c6c8be9e0660d9e75a3acecce43a13b0dbe0029c' && r.visto,
    'conecta y dice qué tiene: simulado, versión, el commit de DawVert; y queda apuntado que está', r.est);
  const e = await (await fetch('http://127.0.0.1:' + PM + '/estado')).json();
  ok(e.t === 'hola' && e.v === 1, '/estado contesta por HTTP', e);
  const prueba = o => { try { return execFileSync(PY, ['-c', `import websockets.sync.client as c\ntry:\n  w=c.connect('ws://127.0.0.1:${PM}', origin='${o}'); w.send('{"t":"hola"}'); print('dentro', w.recv()[:20]); w.close()\nexcept Exception as e: print('fuera', type(e).__name__)`]).toString().trim(); } catch (e) { return 'error ' + e.message; } };
  const fuera = prueba('https://otra-web.example'), dentro = prueba('http://localhost:1234'), nulo = prueba('null'), archivo = prueba('file://');
  ok(/^fuera/.test(fuera) && /^dentro/.test(dentro), 'una web de fuera no entra; DAWning en este ordenador, sí', [fuera, dentro]);
  ok(/^fuera/.test(nulo) && /^fuera/.test(archivo), 'una página de origen null o file:// no entra (1.7)', [nulo, archivo]);
}

const prueba = (o) => pg.evaluate(o => Promise.race([ablPedir(Object.assign({ t: 'prueba' }, o)), new Promise(z => setTimeout(() => z({}), 5000))]), o);
const hasta = async (fn, ms = 120000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(fn, arg); if (v) return v; await esp(200); } return null; };

/* ---- 2 · importar con el diálogo ---- */
const importar = async () => {
  await pg.evaluate(() => { window.__imp = importarDeAbleton().then(() => 'fin', e => 'excepción ' + e.message); });
  /* con plazo: un importar que no vuelve nunca es un fallo, no una prueba colgada */
  await pg.evaluate(() => Promise.race([window.__imp, new Promise(z => setTimeout(() => z('plazo'), 90000))]));
  return pg.evaluate(() => {
    const m = document.querySelector('#modal'), on = document.querySelector('#veil').classList.contains('on');
    return { tit: on ? (m.querySelector('#modalTit') || {}).textContent : '', txt: on ? m.textContent : '', name: P.name,
      pistas: P.tracks.map(t => ({ n: t.name, ty: t.type, clips: t.clips.length })), lz: P.tracks.reduce((a, t) => a + (t.slots || []).filter(Boolean).length, 0),
      escenas: ((P.lanz || {}).escenas || []).length };
  });
};
{
  await prueba({ als: path.join(FIJ, 'live12.als') });
  const r2 = await importar();
  ok(r2.name === 'live12' && r2.pistas.length >= 4 && r2.lz > 0, 'un set de Live 12 entra, con los clips de la Sesión en el Lanzador', { name: r2.name, pistas: r2.pistas.length, lz: r2.lz, escenas: r2.escenas });
  ok(r2.tit === 'Importado de Ableton Live' && !/no están en este Mac/.test(r2.txt), 'sus muestras se encuentran por la ruta relativa, desde la carpeta del set', r2.txt.slice(0, 300));
  const voz = await pg.evaluate(() => P.tracks.flatMap(t => t.clips).filter(c => c.bufId).length);
  ok(voz > 0, 'el clip de audio llega con su audio', voz);
}

/* ---- 3 · exportar: el set de Live 12 recién importado, con audio, notas y escenas ---- */
const ANTES = await pg.evaluate(() => {
  P.name = 'Prueba Ableton';
  /* Cuatro compases: lo que se renderiza es el arreglo entero, y con dos
     pruebas a la vez un tema de minutos tarda minutos. */
  P.tracks.forEach(t => { t.clips = t.clips.filter(c => c.start < 16); t.clips.forEach(c => { if (c.start + c.len > 16) c.len = 16 - c.start; }); });
  /* Una pista de notas con instrumento: con «Renderizado» lleva su audio al lado. */
  const t = P.tracks.find(x => x.type === 'midi' && x.clips.length); if (t) { t.inst = newDevice('synth'); E.rebuild(); }
  /* El tempo de dos escenas (8-nov-2026): en Live, `Tempo` con `IsTempoEnabled`. */
  P.lanz.escenas[0].bpm = 140; P.lanz.escenas[1].bpm = 97.5; delete P.lanz.escenas[2].bpm;
  return { pistas: P.tracks.map(t => ({ n: t.name, ty: t.type, clips: t.clips.length, lz: (t.slots || []).filter(Boolean).length })), audio: P.tracks.some(t => t.clips.some(c => c.bufId)) };
});
await prueba({ carpeta: SALIDA, espera: 0 });
let CAMPO = null;
const exportar = async (audio, nombre) => {
  await pg.evaluate(() => exportarAAbletonDialogo());
  await hasta(() => !!document.querySelector('#expLanzar'), 10000);
  if (CAMPO === null) CAMPO = await pg.evaluate(() => (document.querySelector('#xdNombre') || {}).value);
  await pg.evaluate(([a, n]) => { document.querySelector('#xdAudio').value = a ? '1' : '0'; if (n) document.querySelector('#xdNombre').value = n; document.querySelector('#expLanzar').click(); }, [audio, nombre]);
  return hasta(() => { const e = document.querySelector('#expEstado'); const t = e ? e.textContent : ''; return /Exportado|Error|DawVert no|Cancelado|No se han podido/.test(t) && !EXPORTANDO ? t : null; }, 240000);
};
{
  const t = await exportar(false);
  { const b = await pg.evaluate(() => { const b = document.querySelector('#expLanzar'); const txt = b ? b.textContent : ''; const dis = b ? b.disabled : null; if (b) b.click(); return { txt, dis, abierto: document.querySelector('#veil').classList.contains('on') }; });
    ok(b.txt === 'Hecho' && !b.dis && !b.abierto, 'al acabar, Exportar pasa a Hecho y al pulsarlo se cierra la ventana', b); }
  { await pg.evaluate(() => exportarDAWprojectDialogo()); await hasta(() => !!document.querySelector('#expLanzar'), 10000);
    await pg.evaluate(() => { globalThis.exportarDestino = async () => null; document.querySelector('#xdAudio').value = '0'; document.querySelector('#expLanzar').click(); });
    await hasta(() => { const e = document.querySelector('#expEstado'); return e && /Exportado|Error|Cancelado/.test(e.textContent) && !EXPORTANDO; }, 120000);
    const b = await pg.evaluate(() => { const b = document.querySelector('#expLanzar'); const txt = b ? b.textContent : ''; if (b) b.click(); return { txt, abierto: document.querySelector('#veil').classList.contains('on') }; });
    ok(b.txt === 'Hecho' && !b.abierto, 'en DAWproject también: Hecho, que cierra la ventana', b); }
  const proy = path.join(SALIDA, 'Prueba Ableton Project'), als = path.join(proy, 'Prueba Ableton.als');
  ok(/Exportado «Prueba Ableton Project\/Prueba Ableton\.als»/.test(t || ''), 'exportar a Live deja «Prueba Ableton Project/Prueba Ableton.als» y lo dice', t);
  const crudo = fs.existsSync(als) ? fs.readFileSync(als) : Buffer.alloc(0);
  ok(crudo[0] === 0x1f && crudo[1] === 0x8b, 'el .als va comprimido, como lo deja Live');
  const x = crudo.length ? zlib.gunzipSync(crudo).toString() : '';
  ok(fs.existsSync(path.join(proy, 'Ableton Project Info')), 'con «Ableton Project Info»: sin ella Live no ve un proyecto');
  const muestras = fs.existsSync(path.join(proy, 'Samples/Imported')) ? fs.readdirSync(path.join(proy, 'Samples/Imported')) : [];
  const rutas = [...x.matchAll(/<FileRef>[\s\S]*?<\/FileRef>/g)].map(m => m[0]).filter(f => /\.(wav|aif|aiff|flac)"/i.test(f));
  const malas = rutas.filter(f => !f.includes('<Path Value="' + proy + '/Samples/Imported/') || !/<RelativePath Value="Samples\/Imported\//.test(f) || !/<Type Value="2"/.test(f));
  ok(ANTES.audio && (muestras.length > 0 && rutas.length > 0 && !malas.length),
    'las muestras, en Samples/Imported, apuntadas por la ruta absoluta y la relativa, con Type 2', { muestras: muestras.length, refs: rutas.length, malas: malas.length });
  const ids = [...x.matchAll(/\bId="(\d+)"/g)].map(m => +m[1]);
  const npi = +((/<NextPointeeId Value="(\d+)"/.exec(x) || [])[1] || 0);
  ok(npi > Math.max(0, ...ids), 'NextPointeeId por encima del Id más alto', [npi, Math.max(0, ...ids)]);
  const escTempo = [...x.matchAll(/<Scene Id="\d+">([\s\S]*?)<\/Scene>/g)].slice(0, 3).map(m => /<IsTempoEnabled Value="true"/.test(m[1]) ? +(/<Tempo Value="([^"]*)"/.exec(m[1]) || [])[1] : null);
  ok(escTempo[0] === 140 && escTempo[1] === 97.5 && escTempo[2] === null, 'el tempo de cada escena llega a Live: Tempo con IsTempoEnabled; sin tempo, apagado', escTempo);
  ok(CAMPO === 'Prueba Ableton', 'el diálogo de exportar pregunta el nombre del proyecto de Live, con el del proyecto de DAWning de partida', CAMPO);
  const tN = await exportar(false, 'Mi Set de Live');
  ok(/Exportado «Mi Set de Live Project\/Mi Set de Live\.als»/.test(tN || '') && fs.existsSync(path.join(SALIDA, 'Mi Set de Live Project/Mi Set de Live.als')) && (await pg.evaluate(() => P.name)) === 'Prueba Ableton',
    'con otro nombre en el campo, el set se llama así y el proyecto de DAWning no cambia', tN);
  /* (1.17) Bassic sale a Live como Analog, con sus mandos: ya no se renderiza */
  ok(/<MidiTrack [\s\S]*?<UltraAnalog Id=/.test(x) && /Instrumentos de DAWning con su equivalente de Live/.test(t || ''),
    'Bassic sale a Live como Analog (1.17), sin render', (t || '').slice(0, 300));
  /* El render, con un programa de antes de la 1.17 (Bassic no tenía equivalente) */
  await pg.evaluate(() => { ABL.est.version = '1.16'; });
  const t2 = await exportar(true);
  await pg.evaluate(() => { ABL.est.version = '1.17'; });
  const nMuestras = s => +((/clips, (\d+) muestras/.exec(s || '') || [])[1] || 0);
  const als2 = path.join(SALIDA, 'Prueba Ableton 2 Project/Prueba Ableton 2.als');
  const x2 = fs.existsSync(als2) ? zlib.gunzipSync(fs.readFileSync(als2)).toString() : '';
  const nPistas = s => (s.match(/<(AudioTrack|MidiTrack) /g) || []).length;
  /* Un audio SIN warp de DAWning (el render) suena a su velocidad en Live:
     sus marcadores, a la del proyecto. DawVert los ponía como si fuera a 120 y
     en Live sonaba a tempo/120 (lo vio Lord Labsubs el 11-oct-2026 a 138). */
  const bpmLive = +((/<Tempo>[\s\S]*?<Manual Value="([^"]*)"/.exec(x2) || [])[1] || 0);
  const sinWarp = [...x2.matchAll(/<AudioClip [^>]*>[\s\S]*?<\/AudioClip>/g)].map(m => [...m[0].matchAll(/<WarpMarker [^>]*SecTime="([^"]*)" BeatTime="([^"]*)"/g)].map(w => [+w[1], +w[2]]))
    .filter(w => w.length === 2 && w[0][0] === 0 && w[0][1] === 0);
  const malVel = sinWarp.filter(w => Math.abs(w[1][1] / w[1][0] - bpmLive / 60) > 1e-6);
  ok(bpmLive > 0 && bpmLive !== 120 && sinWarp.length > 0 && !malVel.length, 'un audio sin warp llega a Live a su velocidad: sus marcadores, al tempo del proyecto', { bpmLive, sinWarp: sinWarp.length, malVel });
  ok(nMuestras(t2) === nMuestras(t) + 1 && nPistas(x2) === nPistas(x) + 1,
    'con Renderizado, la pista de instrumento lleva su audio en otra pista al lado: una muestra y una pista más en Live', [nMuestras(t), nMuestras(t2), nPistas(x), nPistas(x2)]);
  ok(/Prueba Ableton 2 Project\/Prueba Ableton 2\.als/.test(t2 || '') && fs.existsSync(path.join(SALIDA, 'Prueba Ableton 2 Project/Prueba Ableton 2.als')) && fs.existsSync(als) && crudo.equals(fs.readFileSync(als)),
    'la segunda vez no pisa nada: «Prueba Ableton 2 Project», y el primero sigue igual', t2);
  const resto = fs.readdirSync(DV).filter(d => /^__samples_/.test(d)).flatMap(d => fs.readdirSync(path.join(DV, d)).filter(e => e.startsWith('dv' + prog.pid + '-')));
  const trabajo = fs.existsSync(path.join(DATOS, 'trabajo')) ? fs.readdirSync(path.join(DATOS, 'trabajo')) : [];
  ok(!resto.length && !trabajo.length, 'no queda nada a medias en DawVert ni en la carpeta de trabajo', { resto, trabajo });
  let aj = {}; try { aj = JSON.parse(fs.readFileSync(path.join(DATOS, 'ajustes.json'), 'utf8')); } catch (e) { }
  const e = await pg.evaluate(async () => { ABL.ws.send(JSON.stringify({ t: 'hola' })); await new Promise(z => setTimeout(z, 300)); return ABL.est; });
  ok(aj.carpeta === SALIDA && e.carpeta === SALIDA, 'se acuerda de la última carpeta', [aj, e.carpeta]);
}

/* ---- 4 · Mostrar en el Finder ---- */
{
  await pg.evaluate(() => document.querySelector('[data-ablfinder]').click());
  await esp(600);
  const r = await prueba({});
  const otra = await pg.evaluate(async () => { try { return await Promise.race([ablPedir({ t: 'finder', ruta: '/etc' }).then(() => 'sí'), new Promise(z => setTimeout(() => z('plazo'), 5000))]); } catch (e) { return e.codigo; } });
  ok(r.revelados === 1 && otra === 'finder', 'Mostrar en el Finder enseña lo que ha hecho; una ruta cualquiera, no', [r.revelados, otra]);
}

/* ---- 5 · la vuelta: lo exportado a Live, otra vez en DAWning ---- */
{
  await prueba({ als: path.join(SALIDA, 'Prueba Ableton Project/Prueba Ableton.als') });
  const r = await importar();
  const de = new Map(r.pistas.map(p => [p.n, p]));
  const dist = ANTES.pistas.filter(p => p.clips || p.lz).filter(p => !de.has(p.n) || de.get(p.n).clips !== p.clips).map(p => [p.n, p.clips, de.get(p.n) && de.get(p.n).clips]);
  ok(r.name === 'Prueba Ableton' && !dist.length && r.lz === ANTES.pistas.reduce((a, p) => a + p.lz, 0),
    'la vuelta: el proyecto exportado a Live entra con su nombre, sus pistas, sus clips y su Lanzador', { name: r.name, dist, lz: r.lz, tit: r.tit });
  ok(!/Audios que faltan|no están en este Mac/.test(r.txt), 'y con sus muestras, desde Samples/Imported', r.txt.slice(0, 300));
  const te = await pg.evaluate(() => P.lanz.escenas.slice(0, 3).map(e => e.bpm === undefined ? null : e.bpm));
  ok(te[0] === 140 && te[1] === 97.5 && te[2] === null, 'y las escenas, con su tempo', te);
}

/* ---- 5b · los clips de la Sesión de Live (12-oct-2026) ----
   Un trozo de un set de Lord Labsubs, «push3 live set RYTM Audio 3»: perc002,
   con warp de UN marcador y en bucle (Live guarda su velocidad en un
   marcador de más que DawVert quitaba), y kick 29, sin warp. Antes llegaban
   con el clip de dentro de duración 0 y DAWning no los metía; y un clip de
   clips en bucle sonaba una vez. */
{
  await prueba({ als: path.join(FIJ, 'sesion', 'sesion.als') });
  const r = await importar();
  const s = await pg.evaluate(() => P.tracks.flatMap(t => (t.slots || []).map((c, i) => c && { pista: t.name, esc: i, n: c.name, len: c.len, loop: c.loop, loopLen: c.loopLen, warp: c.warp, bpm: c.clipBpm, tr: c.transpose, gain: c.gain, buf: !!c.bufId })).filter(Boolean));
  const perc = s.find(c => c.n === 'perc002'), kick = s.find(c => c.n === 'kick 29');
  ok(perc && perc.esc === 1 && perc.buf && perc.warp && perc.loop && Math.abs(perc.len - 32) < 1e-6 && Math.abs(perc.loopLen - 32) < 1e-6 && Math.abs(perc.bpm - 130) < 0.01 && perc.tr === -5 && Math.abs(perc.gain + 5) < 0.01,
    'un clip de Live con warp de un marcador y en bucle entra en bucle, a su tempo (130), con su transposición y su ganancia', perc);
  ok(kick && kick.esc === 1 && kick.buf && !kick.warp && !kick.loop && Math.abs(kick.len - 2.5258) < 1e-3,
    'un clip de Live sin warp entra a su velocidad y con su largo', kick);
  ok(!/suenan una vez|Clips vacíos/.test(r.txt), 'sin avisos de clips perdidos ni de bucles que suenan una vez', r.txt.slice(0, 300));
  /* Cada lector de pista guarda copia de lo que recibe: sólo lo suyo
     (12-oct-2026; antes, todo el audio del proyecto en cada pista). */
  const lect = await pg.evaluate(() => P.tracks.filter(t => t.type === 'audio').map(t => { const h = E.nodes.get(t.id); return { n: t.name, suyos: [...E.bufsDePista(t)].length, tiene: h && h.warp && h.warp._bufs ? h.warp._bufs.size : 0 }; }));
  ok(lect.length === 2 && lect.every(x => x.tiene === x.suyos && x.suyos === 1), 'cada pista recibe sólo los audios que toca, no los de todo el proyecto', lect);
}

/* ---- 5c · los plugins VST3 y AU (1.5, 8-dic-2026) ---- */
{
  const ALS = path.join(AQUI, 'plugins', 'testvst.als');
  const xl = zlib.gunzipSync(fs.readFileSync(ALS)).toString();
  const hexDe = (x, tag) => ((new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>').exec(x) || [])[1] || '').replace(/\s/g, '').toUpperCase();
  const PROC = hexDe(xl, 'ProcessorState'), AUBUF = hexDe(xl, 'Buffer');
  const C1U = '2FF966F3A2DA4112BBB38DC29B336457', AUU = '61756D75-746F7276-53665462';
  const LISTA = [{ f: 'VST3', r: '/Library/Audio/Plug-Ins/VST3/Console 1.vst3', u: C1U, n: 'Console 1', v: 'Softube', t: 'efecto' },
    { f: 'AU', r: '', u: AUU, n: 'Model 82 Sequencing Mono Synth', v: 'Softube', t: 'instrumento' }];
  const foto = () => pg.evaluate(() => {
    const hx = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    const d = x => !x ? null : { ty: x.type, n: x.params.pn, f: x.params.f, u: x.params.u, on: x.on !== false,
      comp: x.params.est && x.params.f === 'VST3' ? hx(dwpDwn3(dwpDeB64(x.params.est)).comp) : null,
      est: x.params.est && x.params.f === 'AU' ? hx(dwpDeB64(x.params.est)) : null };
    return { pistas: P.tracks.map(t => ({ n: t.name, ty: t.type, dest: t.dest ? (P.tracks.find(g => g.id === t.dest) || {}).name : null, inst: d(t.inst && t.inst.type === 'plugininst' ? t.inst : null), fx: t.chain.filter(dwpEsPlugin).map(d) })),
      ret: P.returns.map(r => (r.chain || []).filter(dwpEsPlugin).map(d)), master: (P.master.chain || []).filter(dwpEsPlugin).map(d) };
  });
  /* de Live a DAWning: los doce plugins del set, con su estado */
  await pg.evaluate(L => { PL.lista = L; }, LISTA);
  await prueba({ als: ALS });
  const r = await importar();
  const f = await foto();
  const c1 = f.pistas.filter(p => p.ty === 'audio').map(p => p.fx[0]).filter(Boolean);
  const m82 = (f.pistas.find(p => p.ty === 'midi') || {}).inst;
  ok(r.name === 'testvst' && c1.length === 8 && c1.every(x => x.n === 'Console 1' && x.comp && x.comp.length > 2000) && c1[0].comp === PROC,
    'de Live: el Console 1 de cada pista entra con su estado (el ProcessorState de Live, tal cual)', { name: r.name, c1: c1.length, igual: c1[0] && c1[0].comp === PROC });
  ok(m82 && m82.ty === 'plugininst' && m82.f === 'AU' && m82.est === AUBUF && f.ret[0].length === 1 && f.master.length === 1,
    'el Model 82 (AU) entra como instrumento de su pista MIDI, con su .aupreset; el retorno y el máster, con su Console 1', { m82: m82 && [m82.ty, m82.f, m82.est === AUBUF], ret: f.ret, master: f.master.length });
  ok(/Plugins VST3, AU y CLAP, con su estado: 12/.test(r.txt), 'el informe los cuenta', r.txt.slice(0, 300));

  /* de DAWning a Live: un grupo con un VST3 y un instrumento AU dentro, un CLAP y el máster */
  await pg.evaluate(async () => {
    const Voz = P.tracks.find(t => t.type === 'audio'), Bajo = P.tracks.find(t => t.type === 'midi');
    const G = newTrack('group', 'Grupo', 0), Clap = newTrack('audio', 'Clap', 3);
    const vozC1 = Voz.chain.filter(dwpEsPlugin)[0], bajoInst = Bajo.inst, bajoC1 = Bajo.chain.filter(dwpEsPlugin)[0];
    const voz = newTrack('audio', 'Voz', 1), bajo = newTrack('midi', 'Bajo', 2);
    voz.chain = [newDevice('eq4'), vozC1]; voz.dest = G.id;
    bajo.inst = bajoInst; bajo.chain = [bajoC1]; bajo.dest = G.id; bajoC1.on = false;
    bajo.clips.push({ id: uid('c'), start: 0, len: 4, name: 'notas', notes: [{ s: 0, l: 1, p: 36, v: 100 }], cc: {} });
    const diva = plNuevoDev({ f: 'CLAP', r: '/x/Diva.clap', u: 'com.u-he.Diva', n: 'Diva', v: 'u-he', t: 'efecto' }); diva.params.est = dwpB64(new Uint8Array([7])); Clap.chain = [diva];
    P.tracks = [G, voz, bajo, Clap];
    P.name = 'Con plugins';
    E.rebuild(); await new Promise(z => setTimeout(z, 300));
  });
  const dlg = await (async () => { await pg.evaluate(() => exportarAAbletonDialogo()); await hasta(() => !!document.querySelector('#expLanzar'), 10000); const t = await pg.evaluate(() => document.querySelector('#expEstado').textContent); await pg.evaluate(() => closeModal()); return t; })();
  ok(/0 pistas suenan sin clips/.test(dlg) && /Los plugins VST3 y AU van con su estado; los CLAP no/.test(dlg), 'el diálogo: el instrumento de plugin no se renderiza, y lo que pasa con los plugins', dlg.replace(/\s+/g, ' ').slice(0, 300));
  await prueba({ carpeta: SALIDA, espera: 0 });
  const t = await exportar(false);
  const als = path.join(SALIDA, 'Con plugins Project/Con plugins.als');
  const x = fs.existsSync(als) ? zlib.gunzipSync(fs.readFileSync(als)).toString() : '';
  const pistas = [...x.matchAll(/<(AudioTrack|MidiTrack|GroupTrack) Id="(\d+)">([\s\S]*?)<\/\1>/g)].map(m => ({ ty: m[1], id: m[2], n: (/<EffectiveName Value="([^"]*)"/.exec(m[3]) || [])[1] || (/<UserName Value="([^"]*)"/.exec(m[3]) || [])[1], grupo: (/<TrackGroupId Value="(-?\d+)"/.exec(m[3]) || [])[1], x: m[3] }));
  const de = n => pistas.find(p => p.n === n) || { x: '' };
  const G = de('Grupo');
  ok(G.ty === 'GroupTrack' && de('Voz').grupo === G.id && de('Bajo').grupo === G.id && de('Bajo').ty === 'MidiTrack',
    'el grupo llega a Live con sus pistas dentro (antes DawVert perdía los grupos de DAWning con todo lo suyo)', pistas.map(p => [p.ty, p.n, p.grupo]));
  ok(/<PluginDevice Id="\d+">/.test(de('Voz').x) && hexDe(de('Voz').x, 'ProcessorState') === PROC && /<Fields\.0 Value="804873971" \/>/.test(de('Voz').x),
    'el VST3, en su pista de Live, con su ProcessorState y su Uid', hexDe(de('Voz').x, 'ProcessorState').slice(0, 40));
  const bx = de('Bajo').x;
  ok(/<AuPluginDevice Id="\d+">/.test(bx) && hexDe(bx, 'Buffer') === AUBUF && /<ComponentType Value="1635085685" \/>/.test(bx) && bx.indexOf('<AuPluginDevice') < bx.indexOf('<PluginDevice') && /<PluginDevice Id="\d+">[\s\S]*?<On>[\s\S]*?<Manual Value="false" \/>/.test(bx),
    'el AU, de instrumento en su pista MIDI, delante del Console 1, que va apagado como en DAWning', bx.length);
  const mx = (/<MasterTrack>([\s\S]*?)<\/MasterTrack>/.exec(x) || [])[1] || '';
  ok(/<PluginDevice /.test(mx) && !/PluginDevice/.test(de('Clap').x), 'el del máster, en el máster; el CLAP, en ninguna parte (Live no los carga)');
  const ids = [...x.matchAll(/\bId="(\d+)"/g)].map(m => +m[1]);
  const pts = [...x.matchAll(/<(?:AutomationTarget|ModulationTarget|Pointee) Id="(\d+)"/g)].map(m => m[1]);
  const npi = +((/<NextPointeeId Value="(\d+)"/.exec(x) || [])[1] || 0);
  ok(npi > Math.max(...ids) && new Set(pts).size === pts.length, 'NextPointeeId por encima de todo, y ningún Id repetido', [npi, Math.max(...ids), pts.length]);
  ok(/Plugins en Live, con su estado: 5/.test(t || '') && /Plugins que no van a Live: Diva/.test(t || '') && !/Plugins VST3, AU y CLAP, con su estado/.test(t || ''),
    'el informe: los que van a Live —el de Voz, los dos de Bajo, el del retorno y el del máster— y los que no', t);
  /* y de vuelta */
  /* (un set que hace DawVert no lleva EffectiveName, y DawVert lee los
     nombres de ahí: las pistas vuelven por su orden, no por su nombre) */
  await prueba({ als });
  const rv = await importar();
  const v = await foto();
  const vz = v.pistas[1], bj = v.pistas[2];
  ok(vz && vz.ty === 'audio' && vz.dest === v.pistas[0].n && v.pistas[0].ty === 'group' && vz.fx.length === 1 && vz.fx[0].comp === PROC && bj && bj.inst && bj.inst.est === AUBUF && bj.fx.length === 1 && !bj.fx[0].on && v.master.length === 1,
    'y de vuelta en DAWning, iguales: el grupo, el VST3 con su estado, el AU de instrumento, el apagado y el máster', { vz: vz && [vz.dest, vz.fx.length], bj: bj && [!!bj.inst, bj.fx.map(x => x.on)], m: v.master.length, tit: rv.tit, txt: rv.txt.slice(0, 300), pistas: v.pistas.map(p => [p.n, p.ty, p.dest]) });
  /* a un programa anterior a la 1.5 no se le mandan */
  const vs = await pg.evaluate(() => { const v0 = ABL.est.version, o = {}; for (const v of ['1.4', '1.5', '1.12', '2.0']) { ABL.est.version = v; o[v] = ablConPlugins(); } ABL.est.version = v0; return o; });
  ok(!vs['1.4'] && vs['1.5'] && vs['1.12'] && vs['2.0'], 'con el programa de antes de la 1.5, los plugins no se mandan', vs);
  await pg.evaluate(() => closeModal());
}

/* ---- 6 · soltar el .als ---- */
{
  await pg.evaluate(() => { P.name = 'otro'; });
  const datos = [...fs.readFileSync(path.join(FIJ, 'live12.als'))];
  await pg.evaluate(async datos => {
    const f = new File([new Uint8Array(datos)], 'Soltado de Live.als');
    const dt = new DataTransfer(); dt.items.add(f);
    const zona = document.querySelector('#lanes'); const r = zona.getBoundingClientRect();
    zona.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: r.left + 50, clientY: r.top + 40, bubbles: true, cancelable: true }));
  }, datos);
  const t = await hasta(() => { const m = document.querySelector('#modalTit'); return P.name !== 'otro' && m && /Importado/.test(m.textContent) ? document.querySelector('#modal').textContent : null; }, 60000);
  const name = await pg.evaluate(() => P.name);
  ok(name === 'Soltado de Live', 'soltar un .als en el arreglo lo importa, con el nombre del archivo', name);
  ok(/Audios del set que no están en este Mac: 1/.test(t || ''), 'soltado no se sabe su carpeta: la muestra con ruta relativa no aparece, y se dice', (t || '').slice(0, 300));
}

/* ---- 7 · lo que no ---- */
{
  await prueba({ als: path.join(FIJ, 'live9.als') });
  const antes = await pg.evaluate(() => P.name);
  const r = await importar();
  ok(/Live 9/.test(r.txt) && /Live 11 y 12/.test(r.txt) && r.name === antes, 'un set de Live 9 lo dice claro y no toca el proyecto', r.txt.slice(0, 200));
  await prueba({ als: path.join(FIJ, 'roto.als') });
  const r2 = await importar();
  ok(/no es un set de Live/.test(r2.txt) && r2.name === antes, 'un archivo que no es un set, tampoco', r2.txt.slice(0, 200));
  await pg.evaluate(() => closeModal());
  /* cancelar con el diálogo abierto */
  await prueba({ als: path.join(FIJ, 'live12.als'), espera: 4 });
  await pg.evaluate(() => { window.__imp = importarDeAbleton(); });
  await esp(500);
  const t0 = Date.now();
  await pg.evaluate(() => document.querySelector('#ablCancelar').click());
  await pg.evaluate(() => Promise.race([window.__imp, new Promise(z => setTimeout(z, 10000))]));
  const c = await pg.evaluate(() => ({ abierto: document.querySelector('#veil').classList.contains('on'), name: P.name }));
  const e = await (await fetch('http://127.0.0.1:' + PM + '/estado')).json();
  ok(!c.abierto && c.name === antes && !e.ocupado && Date.now() - t0 < 2500, 'cancelar con el diálogo del Mac abierto lo cierra, no toca el proyecto y deja el programa libre', [c, e.ocupado, Date.now() - t0]);
  /* dos a la vez */
  await prueba({ espera: 1 });
  const dos = await pg.evaluate(async () => {
    const plazo = p => Promise.race([p, new Promise(z => setTimeout(() => z('plazo'), 60000))]);
    const a = plazo(ablPedir({ t: 'importar' }).then(() => 'bien', e => e.codigo)), b = plazo(ablPedir({ t: 'importar' }).then(() => 'bien', e => e.codigo + ' · ' + e.message));
    return [await a, await b];
  });
  ok(dos[0] === 'bien' && /^ocupado · Ableton para Mac ya está convirtiendo otro proyecto$/.test(dos[1]), 'dos a la vez, no: el segundo lo dice', dos);
  await prueba({ espera: 0 });
}

/* ---- 8 · el menú, el diálogo, la guía ---- */
{
  const r = await pg.evaluate(async () => {
    const o = {};
    const ar = MENUS.archivo();
    const etiquetas = ar.filter(Array.isArray).map(x => x[0]);
    const exp = ar.find(x => Array.isArray(x) && x[0] === 'Exportar');
    o.menu = etiquetas.includes('Importar de Ableton Live…') && etiquetas.includes('Ableton para Mac…') && exp[3].some(x => Array.isArray(x) && x[0] === 'Exportar a Ableton Live…');
    /* abierto en Instalar con el programa funcionando, salta solo a Estado */
    ablDialogo('instalar'); await new Promise(z => setTimeout(z, 600));
    o.salta = (document.querySelector('#modal .mcpsec.on') || {}).dataset?.sec;
    closeModal();
    ablDialogo('estado'); await new Promise(z => setTimeout(z, 400));
    const caja = () => (document.querySelector('#modal [data-abldlg]') || {}).textContent || '';
    o.estado = caja();
    o.secs = [...document.querySelectorAll('#modal .mcpsec')].map(s => s.dataset.sec + (s.classList.contains('on') ? '*' : ''));
    document.querySelector('#modal .mcpsec[data-sec="quitar"] .mcpcab').click(); await new Promise(z => setTimeout(z, 100));
    o.quitar = caja();
    aplicarIdioma('en'); ablPintar(); await new Promise(z => setTimeout(z, 50));
    o.en = caja(); o.enMenu = T('Importar de Ableton Live…') + ' | ' + T('Exportar a Ableton Live…') + ' | ' + T('Ableton para Mac…');
    o.enFallo = ablTextoFallo({ codigo: 'version', msg: '10' });
    aplicarIdioma('es'); closeModal();
    const art = GUIA.flatMap(s => s.arts).find(a => a.id === 'ableton');
    o.guia = !!art && GUIA.find(s => s.id === 'salida').arts.some(a => a.id === 'ableton') && /Ableton para Mac/.test(art.h) && /Live 11 y 12/.test(art.h) && /Samples\/Imported/.test(art.h);
    o.guiaEn = !!GUIA_EN.ableton && /Ableton for Mac/.test(GUIA_EN.ableton.h) && /Live 11 and 12/.test(GUIA_EN.ableton.h);
    const cr = GUIA.flatMap(s => s.arts).find(a => a.id === 'creditos');
    o.creditos = /SatyrDiamond — DawVert<\/b>, licencia GPL-3\.0/.test(cr.h) && /github\.com\/SatyrDiamond\/DawVert/.test(cr.h) && /SatyrDiamond — DawVert<\/b>, GPL-3\.0 licence/.test(GUIA_EN.creditos.h);
    return o;
  });
  ok(r.menu, 'Archivo lleva Importar de Ableton Live…, Ableton para Mac… y, en Exportar, Exportar a Ableton Live…');
  ok(/✓ Funcionando · versión 1\.6 · simulado/.test(r.estado) && /DawVert c6c8be9/.test(r.estado) && r.estado.includes(SALIDA), 'el diálogo, en Estado: funcionando, DawVert y la carpeta donde guarda', r.estado.slice(0, 300));
  ok(r.salta === 'estado', 'abierto en Instalar con el programa funcionando, el acordeón salta solo a Estado', r.salta);
  ok(r.secs.join() === 'instalar,estado*,quitar' && /desinstalar\.command/.test(r.quitar) && /Application Support\/DAWning\/Ableton/.test(r.quitar), 'en acordeón, con dónde está y cómo quitarlo', [r.secs, r.quitar.slice(0, 200)]);
  ok(/Where it is and how to remove it/.test(r.en) && /Install on this Mac/.test(r.en) && /Running · version 1\.6/.test(r.en) && !/[áéíóúñ]/.test(r.en.replace(/DawVert[^·]*|\/[^ ]*/g, '')),
    'el diálogo en inglés', r.en.slice(0, 400));
  ok(r.enMenu === 'Import from Ableton Live… | Export to Ableton Live… | Ableton for Mac…' && /Live 10 and DawVert reads Live 11 and 12/.test(r.enFallo), 'el menú y los avisos en inglés', [r.enMenu, r.enFallo]);
  ok(r.guia && r.guiaEn, 'la guía: «Ableton Live» en Exportar y archivos, en los dos idiomas');
  ok(r.creditos, 'los créditos: DawVert, GPL-3.0, y su enlace');
}

/* ---- 9 · sin programa ---- */
{
  prog.kill(); await esp(600);
  const r = await pg.evaluate(async () => {
    await new Promise(z => setTimeout(z, 300));
    await importarDeAbleton();
    return { dlg: !!document.querySelector('#modal [data-abldlg]'), sec: (document.querySelector('#modal .mcpsec.on') || {}).dataset?.sec, txt: (document.querySelector('#modal [data-abldlg]') || {}).textContent || '' };
  });
  ok(r.dlg && r.sec === 'instalar' && /bash ~\/Downloads\/instalar-ableton\.command/.test(r.txt), 'sin programa, importar abre el diálogo que lo instala', r);
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }).catch(() => null), pg.evaluate(() => document.querySelector('[data-abldesc]').click())]);
  ok(dl && dl.suggestedFilename() === 'instalar-ableton.command', 'Descargar el instalador baja instalar-ableton.command', dl && dl.suggestedFilename());
}

ok(!err.length, 'sin errores de página', err);
await b.close(); srv.close(); try { prog.kill(); } catch (e) { }
fs.rmSync(DIR, { recursive: true, force: true });
console.log(fallos.length ? `\n${fallos.length} de ${n} MAL` : `\nlas ${n} comprobaciones pasan`);
process.exit(fallos.length ? 1 : 0);
