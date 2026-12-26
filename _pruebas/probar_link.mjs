/* Ableton Link: el programa de Ableton para Mac sacado del HTML, en simulado,
   y un participante de Link DE VERDAD en otro proceso (aalink, como el
   programa), al que se le pregunta su pulso y se le cambia el tempo y el
   arranque por su entrada estándar.
   CORRE SOLA: todo se mide en tiempo real contra el reloj de Link.
   Lo que se mide, y contra qué:
   · el reloj: la hora de Link que calcula la página cae entre dos lecturas
     del participante hechas antes y después de preguntarle;
   · el pulso: el que calcula la página para un instante es el del
     participante en ese instante, dentro del compás;
   · el tempo en los dos sentidos, al entrar manda la sesión;
   · arrancar: en fase con el compás de la sesión (lo que SUENA en `E.t0`
     cae en el pulso del compás del cabezal), y Arrancar/Parar en los dos
     sentidos, y apagado no;
   · sonando: el desfase por debajo de 4 ms, una sacudida de un cuarto de
     pulso se corrige, y un bucle de compás y medio no provoca correcciones;
   · solo en la sesión arranca ya; el reloj MIDI esclavo lo apaga; el programa
     se cae y se vuelve a entrar; la guía y el inglés.
   Uso: node probar_link.mjs [html] [puerto] — con ALPRIMERO=1 para en el
   primer fallo (para los rotos); con LINK_PY, el Python que
   tenga aalink y websockets (por omisión, python3). */
import pw from '/home/claude/.npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw; import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
import { spawn } from 'child_process';
const HTML = fs.readFileSync(process.argv[2] || '/home/claude/w/dawning.html');
const PUERTO = +(process.argv[3] || 12730);
process.env.DAWNING_PUERTOS = String(PUERTO); // los servidores sólo aceptan el Origin de los puertos de DAWning (auditoría de los ports, punto 4)
const PY = process.env.LINK_PY || 'python3';
const fallos = []; let n = 0;
const ok = (c, t, x) => {
  n++; console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + JSON.stringify(x).slice(0, 400)));
  if (!c) { fallos.push(t); if (process.env.ALPRIMERO) { try { prog && prog.kill(); par && par.kill(); } catch (e) { } process.exit(1); } }
};
const esp = ms => new Promise(z => setTimeout(z, ms));

/* ---- el programa, sacado del HTML ---- */
const html = String(HTML);
const blq = (/<script type="text\/plain" id="ablmac">([\s\S]*?)<\/script>/.exec(html) || [, ''])[1];
const inst = blq.slice(blq.indexOf('/*') + 2, blq.lastIndexOf('*/'));
const servidor = (/<<'ABLETON_SERVIDOR_PY'\n([\s\S]*?)\nABLETON_SERVIDOR_PY\n/.exec(inst) || [, ''])[1];
ok(/VERSION = '1\.7'/.test(servidor) && /import aalink/.test(servidor) && /"aalink==0\.2\.3"/.test(inst) && /import websockets, av, aalink/.test(inst),
  'el instalador lleva el programa 1.3 con Link y pone aalink');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'link-'));
fs.writeFileSync(path.join(DIR, 'servidor.py'), servidor + '\n');
fs.writeFileSync(path.join(DIR, 'par.py'), `
import asyncio, aalink, json, sys
async def main():
    L = aalink.Link(100.0); L.quantum = 4; L.start_stop_sync_enabled = True; L.enabled = True
    loop = asyncio.get_running_loop(); r = asyncio.StreamReader()
    await loop.connect_read_pipe(lambda: asyncio.StreamReaderProtocol(r), sys.stdin)
    while True:
        l = (await r.readline()).decode().split()
        if not l: break
        if l[0] == 'tempo': L.tempo = float(l[1])
        elif l[0] == 'jugar': L.playing = l[1] == '1'
        h0 = L.time.total_seconds(); b = L.beat; h1 = L.time.total_seconds()
        print(json.dumps({'h': (h0 + h1) * 5e5, 'b': b, 'bpm': L.tempo, 'playing': bool(L.playing), 'peers': L.num_peers}), flush=True)
asyncio.run(main())
`);
const PM = PUERTO + 41;
let prog = null, progLog = '';
const arrancarProg = async () => {
  prog = spawn(PY, [path.join(DIR, 'servidor.py'), '--simulado', '--puerto', String(PM), '--datos', DIR], { stdio: ['ignore', 'pipe', 'pipe'] });
  prog.stdout.on('data', d => { progLog += d; }); prog.stderr.on('data', d => { progLog += d; });
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + PM + '/estado')).ok) return true; } catch (e) { } await esp(100); }
  return false;
};
let par = null, parCola = [], parBuf = '';
const arrancarPar = () => {
  par = spawn(PY, [path.join(DIR, 'par.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  par.stdout.on('data', d => { parBuf += d; let i; while ((i = parBuf.indexOf('\n')) >= 0) { const l = parBuf.slice(0, i); parBuf = parBuf.slice(i + 1); const f = parCola.shift(); if (f) f(JSON.parse(l)); } });
};
const parOrden = o => new Promise(z => { parCola.push(z); par.stdin.write(o + '\n'); });
arrancarPar();
ok(await arrancarProg(), 'el programa arranca en simulado', progLog.slice(-300));
const est = await (await fetch('http://127.0.0.1:' + PM + '/estado')).json();
ok(est.version === '1.18' && est.link === true, 'dice que lleva Link', est);

const srv = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(HTML); });
await new Promise(z => srv.listen(PUERTO, z));
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const cx = await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'es-ES' });
await cx.addInitScript(PM => { try { localStorage.removeItem('dawning.link'); localStorage.setItem('dawning.abletonMac', '1'); } catch (e) { } window.__PM = PM; }, PM);
const pg = await cx.newPage();
/* Esto es Ableton para MAC, también si la prueba corre en Linux: fuera del Mac
   el diálogo es otro, y los atajos se leen con Ctrl (teclas-fuera-del-mac.js). */
await pg.addInitScript(() => { try { localStorage.setItem('dawning.loopaiSO', 'mac'); localStorage.setItem('dawning.teclas', 'mac'); } catch (e) { } });
const err = []; pg.on('pageerror', e => err.push(e.message.slice(0, 200)));
await pg.goto('http://localhost:' + PUERTO + '/', { waitUntil: 'load' });
await pg.waitForTimeout(2500);
await pg.evaluate(() => { ABL.PUERTO = window.__PM; P.tracks.forEach(t => { t.mute = true; }); if (ctx.state !== 'running') ctx.resume(); });
const menu = () => pg.evaluate(() => MENUS.tiempo().map(it => Array.isArray(it) ? it[0] : it).filter(x => typeof x === 'string'));

/* ---- 1 · encender: al entrar, manda la sesión ---- */
let m0 = await menu();
ok(m0.includes('Ableton Link') && m0.some(x => /Sincronizar con Ableton Link/.test(x)) && m0.some(x => /^● .*Arrancar y parar con la sesión/.test(x)),
  'el menú Tiempo tiene su bloque, con Arrancar/Parar encendido de fábrica', m0.slice(-8));
await pg.evaluate(() => { P.tempo = [{ b: 0, bpm: 138, curva: 0 }]; P.bpm = 138; tempoInvalidar(); return linkUsar(true); });
/* Cuál de las dos líneas de tiempo gana al juntarse lo decide Link —casi
   siempre la del que ya estaba—: lo que se exige es que DAWning y el
   participante acaben con el mismo tempo, el que sea. */
let r = null;
for (let i = 0; i < 50; i++) {
  await esp(100);
  r = await pg.evaluate(() => ({ listo: linkListo(), peers: LINK.est && LINK.est.peers, bpm: P.tempo[0].bpm, campo: $('#bpm').value, guardado: localStorage.getItem('dawning.link') }));
  r.par = (await parOrden('estado')).bpm;
  if (r.listo && r.peers === 1 && Math.abs(r.bpm - r.par) < 0.01 && i > 10) break;
}
ok(r.listo && r.peers === 1 && Math.abs(r.bpm - r.par) < 0.01 && r.campo === r.bpm.toFixed(2), 'entra en la sesión del participante y los dos quedan al mismo tempo', r);
await pg.evaluate(() => midiClockPonerTempo(100));
for (let i = 0; i < 20 && Math.abs((await parOrden('estado')).bpm - 100) > 0.01; i++) await esp(100);
ok(r.guardado === '{"on":true,"ss":true}', 'el ajuste se guarda en este ordenador', r.guardado);
m0 = await menu();
await esp(300); m0 = await menu();
ok(m0.some(x => /^● .*Sincronizar con Ableton Link/.test(x)) && m0.some(x => /1 participante · 100\.00 BPM/.test(x)), 'el menú dice que está dentro, con cuántos y a qué tempo', m0.slice(-4));

/* ---- 2 · el reloj y el pulso ---- */
{
  const res = [];
  for (let k = 0; k < 6; k++) {
    const a = await parOrden('estado');
    const p = await pg.evaluate(() => { const h = linkHost(performance.now()); return { h, b: linkPulsoEn(h) }; });
    const z = await parOrden('estado');
    const dentro = p.h >= a.h - 3000 && p.h <= z.h + 3000;
    const bPar = a.b + (p.h - a.h) * a.bpm / 6e7;
    const d = ((p.b - bPar) % 4 + 6) % 4 - 2;
    res.push({ dentro, ms: +(d * 60000 / a.bpm).toFixed(2), rtt: ((z.h - a.h) / 1000).toFixed(1) });
    await esp(150);
  }
  ok(res.every(x => x.dentro), 'la hora de Link de la página cae entre dos lecturas del participante (±3 ms)', res);
  ok(res.every(x => Math.abs(x.ms) < 2), 'el pulso que calcula la página es el del participante, a menos de 2 ms', res.map(x => x.ms));
}

/* ---- 2b · lo que se compara es lo que SUENA: la latencia de salida y la de
   la compensación de latencia van dentro. Un Limitor en el máster retrasa
   todo lo que suena lo que dice su look-ahead. ---- */
{
  const lat = () => pg.evaluate(() => {
    const ms = [], es = [];
    for (let i = 0; i < 9; i++) {
      ms.push((linkPulsoSuena(ctx.currentTime) - linkPulsoEn(linkHost(performance.now()))) * 60 / LINK.est.bpm);
      const o = ctx.getOutputTimestamp();
      es.push((o.performanceTime - performance.now()) / 1000 + (ctx.currentTime - o.contextTime) + E.latenciaSistema());
    }
    ms.sort((x, y) => x - y); es.sort((x, y) => x - y);
    return { ahora: ms[4], S: E.latenciaSistema(), esperado: es[4] };
  });
  const a = await lat();
  await pg.evaluate(() => { P.master.chain.push(newDevice('limiter')); E.rebuild(); });
  await esp(400);
  const z = await lat();
  await pg.evaluate(() => { P.master.chain = P.master.chain.filter(d => d.type !== 'limiter'); E.rebuild(); });
  ok(a.ahora > 0.001 && Math.abs(a.ahora - a.esperado) < 0.001, 'el pulso que suena va por delante del de ahora lo que tardan la salida de audio y la compensación de latencia', a);
  ok(z.S > a.S + 0.002 && Math.abs(z.ahora - z.esperado) < 0.001, 'y con un Limitor en el máster, además, su latencia', { antes: a, despues: z });
}

/* ---- 3 · el tempo en los dos sentidos ---- */
await parOrden('tempo 112');
for (let i = 0; i < 20 && !(await pg.evaluate(() => Math.abs(P.tempo[0].bpm - 112) < 0.01)); i++) await esp(100);
ok(await pg.evaluate(() => Math.abs(P.tempo[0].bpm - 112) < 0.01), 'el participante pone 112 y DAWning lo sigue');
await pg.evaluate(() => midiClockPonerTempo(125));
let pe = null;
for (let i = 0; i < 20; i++) { pe = await parOrden('estado'); if (Math.abs(pe.bpm - 125) < 0.01) break; await esp(100); }
ok(Math.abs(pe.bpm - 125) < 0.01, 'DAWning pone 125 y el participante lo sigue', pe.bpm);
await esp(500);
ok(await pg.evaluate(() => Math.abs(P.tempo[0].bpm - 125) < 0.01), 'y el eco no vuelve a mover el tempo de DAWning');

/* ---- 3b · en 6/8 Link cuenta negras: el compás son tres y el tempo, la mitad ---- */
await pg.evaluate(() => { P.compases = [{ b: 0, n: 6, d: 8 }]; P.sigN = 6; P.sigD = 8; });
for (let i = 0; i < 20; i++) { pe = await parOrden('estado'); if (Math.abs(pe.bpm - 62.5) < 0.01) break; await esp(100); }
r = await pg.evaluate(() => ({ q: LINK.est.q, bpm: P.tempo[0].bpm }));
ok(Math.abs(pe.bpm - 62.5) < 0.01 && r.q === 3 && Math.abs(r.bpm - 125) < 0.01, 'en 6/8 la sesión ve 62,5 negras por minuto y un compás de tres', { sesion: pe.bpm, ...r });
await pg.evaluate(() => { P.compases = [{ b: 0, n: 4, d: 4 }]; P.sigN = 4; P.sigD = 4; });
for (let i = 0; i < 20; i++) { pe = await parOrden('estado'); if (Math.abs(pe.bpm - 125) < 0.01) break; await esp(100); }
ok(Math.abs(pe.bpm - 125) < 0.01 && (await pg.evaluate(() => LINK.est.q)) === 4, 'y de vuelta en 4/4, 125 y cuatro', pe.bpm);

/* ---- 3c · cambios seguidos: el eco del primero llega después de mandar el
   segundo. Desde fuera no se provoca a voluntad, así que se le dan a
   `linkTempoTic` las fotos a mano, con su temporizador parado. ---- */
r = await pg.evaluate(() => {
  clearInterval(LINK.timer); LINK.timer = null;
  const b = linkCabezal(), f = linkF(b), e = Object.assign({}, LINK.est, { bpm: 125 });
  const t = performance.now();
  LINK.tempoVisto = 125; LINK.tdRef = 125; LINK.envios = []; LINK.envT = 0;   // sin el freno de 40 ms de un envío de antes
  midiClockPonerTempo(130); linkTempoTic(b, f, e, t);              // manda 130
  midiClockPonerTempo(131); linkTempoTic(b, f, e, t + 60);         // manda 131
  linkTempoTic(b, f, Object.assign({}, e, { bpm: 130 }), t + 120); // llega el eco de 130
  const tras130 = P.tempo[0].bpm;
  linkTempoTic(b, f, Object.assign({}, e, { bpm: 131 }), t + 180); // y el de 131
  const tras131 = P.tempo[0].bpm;
  /* y un cambio de verdad de la sesión sí se sigue */
  linkTempoTic(b, f, Object.assign({}, e, { bpm: 128 }), t + 240);
  const tras128 = P.tempo[0].bpm;
  midiClockPonerTempo(125); LINK.tdRef = null; LINK.tempoVisto = null;
  LINK.timer = setInterval(linkTic, 50);
  return { tras130, tras131, tras128 };
});
for (let i = 0; i < 20; i++) { pe = await parOrden('estado'); if (Math.abs(pe.bpm - 125) < 0.01) break; await esp(100); }
ok(r.tras130 === 131 && r.tras131 === 131 && r.tras128 === 128, 'el eco de un tempo mandado antes del último no se toma por un cambio de la sesión; un cambio de verdad, sí', r);
ok(Math.abs(pe.bpm - 125) < 0.01, 'y la sesión vuelve a 125', pe.bpm);

/* ---- 4 · arrancar desde DAWning: en fase, y la sesión arranca ---- */
r = await pg.evaluate(async () => {
  E.startBeat = 0; const c = ctx.currentTime; play();
  const espera = E.t0 - c, fase = ((linkPulsoSuena(E.t0) % 4) + 6) % 4 - 2;
  await new Promise(z => setTimeout(z, 900));
  return { espera, fase, sonando: E.playing };
});
ok(r.espera >= 0.075 && r.espera <= 0.08 + 60 / 125 * 4 + 0.05, 'espera, como mucho un compás, a la fase de la sesión', r.espera);
ok(Math.abs(r.fase) < 0.005, 'lo que suena en el primer instante cae en el principio del compás de la sesión', r.fase);
pe = await parOrden('estado');
ok(pe.playing, 'al dar a reproducir en DAWning, la sesión arranca');
await esp(2500);
r = await pg.evaluate(() => ({ err: LINK.err, saltos: LINK.saltos }));
/* Sin deriva no hay nada que corregir; lo que sí aparece en la máquina de
   pruebas son atascos del audio (el contexto parado unas décimas), y esos se
   corrigen: se admiten dos en los 2,5 s. Que el arranque cae en fase lo mide
   la comprobación de arriba, y que se corrige bien, la de abajo. */
ok(r.err != null && Math.abs(r.err) < 0.004 && r.saltos <= 2, 'sonando, el desfase con la sesión se queda por debajo de 4 ms (un atasco del audio de la máquina de pruebas, corregido, se admite)', r);

/* ---- 5 · una sacudida se corrige ---- */
r = await pg.evaluate(async () => {
  /* El reloj del motor, movido por debajo —como si el audio se hubiera
     retrasado un cuarto de pulso—: lo que tiene que arreglar el corrector. */
  const s0 = LINK.saltos, k0 = LINK.k; E.t0 += 0.25 * 60 / LINK.est.bpm;
  let antes = 0, t = 0;
  for (; t < 1300; t += 20) { await new Promise(z => setTimeout(z, 20)); if (LINK.saltos === s0 && LINK.err != null) antes = Math.max(antes, Math.abs(LINK.err)); }
  /* Y por fuera del cliente: el desfase con la referencia del arranque —sin
     vueltas del bucle en medio, no se mueve—. Si el motor no saltara, el
     cliente se creería corregido y esto no. */
  const fuera = linkEnvolver(linkPulsoSuena(ctx.currentTime) - LINK.f * (E.startBeat + E.linearBeat()) - k0, LINK.q) * 60 / LINK.est.bpm;
  return { antes, despues: LINK.err, fuera, kIgual: LINK.k === k0, saltos: LINK.saltos - s0 };
});
ok(r.antes > 0.1 && r.saltos === 1 && Math.abs(r.despues) < 0.004 && Math.abs(r.fuera) < 0.004 && r.kIgual, 'un cuarto de pulso de desfase se corrige con un salto', r);

/* ---- 6 · el bucle no es desfase ----
   Un bucle de compás y medio, desde su principio, con un cambio de tempo a
   medias (que reancla con el bucle ya dado la vuelta). Si las vueltas se
   contaran como desfase, saldría un salto de medio compás en cada una; lo que
   se exige es que ninguna corrección pase de medio pulso: un tirón del audio
   de la máquina de pruebas —medido, hasta 66 ms justo después de replanificar—
   sí se corrige, y es lo que tiene que hacer. ---- */
r = await pg.evaluate(async () => {
  stop(); await new Promise(z => setTimeout(z, 300));
  P.loop = { on: true, a: 0, b: 6 }; E.startBeat = 0; play();
  const tr = []; const re = E.reanclar.bind(E);
  const traza = [];
  E.reanclar = sl => { traza.push(['R', +ctx.currentTime.toFixed(3), sl ? +sl.toFixed(3) : 0, +E.position().toFixed(3)]); if (sl) tr.push(+sl.toFixed(3)); return re(sl); };
  let vueltas = 0, ant = 0;
  let cambio = false;
  for (let t = 0; t < 12000 && vueltas < 3; t += 50) {
    await new Promise(z => setTimeout(z, 50));
    const p = E.position(); if (p < ant - 1) { vueltas++; traza.push(['V', +ctx.currentTime.toFixed(3)]); } ant = p;
    traza.push([+ctx.currentTime.toFixed(3), LINK.err == null ? null : +(LINK.err * 1000).toFixed(2), +LINK.est.bpm.toFixed(2), LINK.mal]);
    if (vueltas === 1 && !cambio && p > 1) { cambio = true; midiClockPonerTempo(126); }
  }
  E.reanclar = re;
  const x = { vueltas, saltos: tr, err: LINK.err, traza: tr.length ? traza : null };
  P.loop = { on: false, a: 0, b: 0 };
  return x;
});
if (r.traza) fs.writeFileSync('/tmp/claude-0/traza_bucle.json', JSON.stringify(r.traza));
delete r.traza;
ok(r.vueltas >= 3 && r.saltos.every(x => Math.abs(x) < 0.5) && Math.abs(r.err) < 0.004, 'con un bucle de compás y medio que da vueltas y un cambio de tempo, la fase sigue sin saltar medio compás', r);

/* ---- 7 · Arrancar/Parar desde la sesión ---- */
await parOrden('jugar 0');
for (let i = 0; i < 20 && (await pg.evaluate(() => E.playing)); i++) await esp(100);
ok(!(await pg.evaluate(() => E.playing)), 'la sesión para y DAWning para');
await pg.evaluate(() => { E.startBeat = 6; setPlayhead(); });   // a mitad de compás: pulso 2
await parOrden('jugar 1');
for (let i = 0; i < 20 && !(await pg.evaluate(() => E.playing)); i++) await esp(100);
r = await pg.evaluate(() => ({ sonando: E.playing, fase: ((linkPulsoSuena(E.t0) - 2) % 4 + 6) % 4 - 2 }));
ok(r.sonando && Math.abs(r.fase) < 0.005, 'la sesión arranca y DAWning arranca, con el pulso 3 del compás donde el de la sesión', r);
await esp(1500);
pe = await parOrden('estado');
ok(pe.playing, 'y no le devuelve una parada');
await pg.evaluate(() => stop());
for (let i = 0; i < 20; i++) { pe = await parOrden('estado'); if (!pe.playing) break; await esp(100); }
ok(!pe.playing, 'al parar en DAWning, la sesión para');

/* ---- 8 · sin Arrancar/Parar ---- */
await pg.evaluate(() => linkSS(false));
await esp(300);
await parOrden('jugar 1'); await esp(1200);
ok(!(await pg.evaluate(() => E.playing)), 'con Arrancar y parar con la sesión apagado, la sesión no arranca a DAWning');
await parOrden('jugar 0'); await esp(300);
await pg.evaluate(() => { E.startBeat = 0; play(); }); await esp(900);
pe = await parOrden('estado');
ok(!pe.playing && (await pg.evaluate(() => E.playing)), 'ni DAWning a la sesión, pero sigue en fase', pe.playing);
await esp(1500);
r = await pg.evaluate(() => ({ err: LINK.err }));
ok(r.err != null && Math.abs(r.err) < 0.004, 'el desfase, por debajo de 4 ms', r);
await pg.evaluate(() => { stop(); linkSS(true); });

/* ---- 9 · solo en la sesión ---- */
par.kill(); par = null;
for (let i = 0; i < 80 && (await pg.evaluate(() => LINK.est && LINK.est.peers)); i++) await esp(100);
r = await pg.evaluate(async () => {
  const peers = LINK.est.peers;
  E.startBeat = 2; const c = ctx.currentTime; play();
  const espera = E.t0 - c, s0 = LINK.saltos;
  let max = 0;
  for (let t = 0; t < 1500; t += 20) { await new Promise(z => setTimeout(z, 20)); if (LINK.err != null) max = Math.max(max, Math.abs(LINK.err)); }
  const x = { peers, espera, err: LINK.err, max, saltos: LINK.saltos - s0 };
  stop(); return x;
});
ok(r.peers === 0 && r.espera < 0.1, 'solo en la sesión arranca ya, sin esperar al compás', r);
ok(r.err != null && r.max < 0.004 && r.saltos === 0, 'y es la sesión la que se pone en su compás: no hay nada que corregir', r);

/* ---- 10 · el programa se cae y vuelve ---- */
prog.kill(); await esp(600);
m0 = await menu();
ok(m0.some(x => /esperando a Ableton para Mac/.test(x)), 'sin el programa, el menú dice que lo espera', m0.slice(-2));
ok(await arrancarProg(), 'el programa vuelve');
for (let i = 0; i < 80 && !(await pg.evaluate(() => linkListo())); i++) await esp(100);
ok(await pg.evaluate(() => linkListo()), 'y DAWning vuelve a entrar en la sesión solo');

/* ---- 11 · el reloj MIDI esclavo lo apaga ---- */
r = await pg.evaluate(() => { midiClockPoner('slave', 'x'); const x = { quiere: LINK.quiere, on: LINK.on }; midiClockPoner('off'); return x; });
ok(!r.quiere && !r.on, 'ponerse esclavo de un reloj MIDI apaga Link', r);
await esp(400);
const e2 = await (await fetch('http://127.0.0.1:' + PM + '/estado')).json();
ok(/Link: fuera de la sesión/.test(progLog), 'y el programa sale de la sesión', progLog.slice(-160));

/* ---- 12 · la guía y el inglés ---- */
r = await pg.evaluate(() => {
  const arts = GUIA.flatMap(s => s.arts);
  const a = arts.find(x => x.id === 'link'), en = GUIA_EN.link;
  const h = x => typeof x.h === 'function' ? x.h() : x.h;
  return { es: !!a && /Arrancar y parar con la sesión/.test(h(a)) && /Ableton para Mac/.test(h(a)),
    en: !!en && /Start and stop with the session/.test(h(en)),
    ableton: /Ableton Link/.test(h(arts.find(x => x.id === 'ableton'))) && /Ableton Link/.test(h(GUIA_EN.ableton)),
    claves: ['Sincronizar con Ableton Link', 'Arrancar y parar con la sesión', 'participantes', 'esperando a Ableton para Mac…'].every(k => EN[k]) };
});
ok(r.es && r.en && r.ableton && r.claves, 'la guía lo cuenta en los dos idiomas, y el inglés de los rótulos está', r);
ok(!err.length, 'sin errores en la página', err);

console.log(`\n${n - fallos.length}/${n}`);
try { prog.kill(); } catch (e) { } try { par && par.kill(); } catch (e) { }
await b.close(); srv.close();
process.exit(fallos.length ? 1 : 0);
