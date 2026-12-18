/* La interfaz de Pd de escritorio enganchada a un Pd de DAWning, sin la app:
   el Pd de WebAssembly corre aquí (a tiempo real, sin sonar) y pd-gui se
   abre de verdad (_mac/app/pdgui.js). Comprueba: el saludo, la ventana del
   parche, editarla (un objeto nuevo) y que se guarde, rehacer el dispositivo
   (otro Pd en la misma interfaz), y cerrar la ventana, que acaba la edición.
   Se abre una ventana de Pd unos 20 s.
     ELECTRON_RUN_AS_NODE=1 Electron pdgui-prueba.js <carpeta>
   <carpeta>: dwpd.wasm, pd_runtime.js, pd_macros.js, lib.json, plate.pd.
   Con DAWNING_PD=<un pd-gui de mentira> y FALSO=1, sin las preguntas a Tcl. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Sesion, buscarPd } = require('../app/pdgui.js');
const DIR = process.argv[2] || '.';
const FALSO = !!process.env.FALSO;
const ctx = { WebAssembly, performance, Math, console, Map, Set, Uint8Array, Float32Array, DataView, BigInt, Error, String, Number, JSON, Object, Array };
vm.createContext(ctx);
for (const f of ['pd_runtime.js', 'pd_macros.js']) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx);
const LIB = JSON.parse(fs.readFileSync(path.join(DIR, 'lib.json'), 'utf8'));
const lib = new Map(Object.entries(LIB).map(([k, v]) => [k, ctx.pdUtf8(v)]));
const mod = new WebAssembly.Module(fs.readFileSync(path.join(DIR, 'dwpd.wasm')));
const PLATE = fs.readFileSync(path.join(DIR, 'plate.pd'), 'utf8');
let fallos = 0;
const ok = (c, t) => { console.log((c ? 'BIEN  ' : 'MAL   ') + t); if (!c) fallos++; };
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function hasta(f, ms, paso = 50) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await esperar(paso); } return !!f(); }

function nuevoPd(txt, ses) {
  const guardados = [];
  const gui = { ent: [], sal: b => ses.dePd(Buffer.from(b)) };
  const files = new Map([['/p/main.pd', ctx.pdUtf8(txt)]]);
  const pd = ctx.pdCrear(mod, { files, lib, sr: 48000, nin: 2, nout: 2, gui, print: l => { if (process.env.VER) console.log('pd> ' + l); }, onGuardado: (r, b) => guardados.push([r, Buffer.from(b).toString('utf8')]) });
  for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) pd.ruta(r);
  const h = pd.abrir('/p/main.pd');
  return { pd, h, gui, guardados };
}
/* a tiempo real: los bloques que tocan, y un paso de la interfaz detrás de cada uno */
let actual = null, hechos = 0, t0 = 0, pico = 0;
const a = new Float32Array(128), b = new Float32Array(128), e = new Float32Array(128);
function bomba() {
  if (!actual) return;
  const toca = Math.floor((performance.now() - t0) * 48 / 128);
  for (let k = 0; hechos < toca && k < 60; k++, hechos++) {
    for (let i = 0; i < 128; i++) e[i] = (Math.random() - 0.5) * 0.2;
    actual.pd.procesar([e, e], [a, b], 128);
    for (let i = 0; i < 128; i++) pico = Math.max(pico, Math.abs(a[i]));
    actual.pd.guiPaso();
  }
  if (hechos < toca) hechos = toca;
}

(async () => {
  const exe = buscarPd();
  ok(!!exe, 'Pd de escritorio: ' + exe);
  if (!exe) process.exit(1);
  const ses = new Sesion('pdfx-1', { pd: exe, titulo: 'PdFX 1 · Plate' });
  const dw = [], cerrada = [];
  ses.on('log', l => console.log('   · ' + l));
  const errores = [];
  ses.on('dw', m => { dw.push(m); if (/^error /.test(m)) errores.push(m); console.log('   · tcl: ' + m.slice(0, 300)); });
  ses.on('cerrada', m => cerrada.push(m));
  if (process.env.TRAZA) {
    const tr = fs.openSync(process.env.TRAZA, 'w');
    const g = ses.deGui.bind(ses), q = ses.escribir.bind(ses);
    ses.deGui = d => { fs.writeSync(tr, '<<< ' + String(d)); return g(d); };
    ses.escribir = t => { fs.writeSync(tr, '>>> ' + t); return q(t); };
  }
  const A = nuevoPd(PLATE, ses);
  ok(!!A.h, 'el parche abre');
  ses.on('aPd', x => actual && actual.gui.ent.push(new Uint8Array(x)));
  const reloj = setInterval(bomba, 4);
  t0 = performance.now(); actual = A;
  await ses.abrir();
  /* los errores de pd-gui (lo que iría a la ventana de Pd en rojo), aquí */
  if (!FALSO) {
    ses.tcl('proc ::dw_limpio {t} {return [string map [list \\n " " ";" ","] $t]}');
    ses.tcl('proc ::dw_resp {que script} {if {[catch {uplevel #0 $script} r]} {set r "ERROR $r"}; pdsend "__dw $que [::dw_limpio $r]"}');
    ses.tcl('proc ::dw_textos {w} {set t {}; foreach i [$w.c find all] {if {[$w.c type $i] eq "text"} {append t [$w.c itemcget $i -text] |}}; return $t}');
    ses.tcl('catch {rename ::pdwindow::error ::dw_error; proc ::pdwindow::error {args} {catch {pdsend "__dw error [::dw_limpio [join $args]]"}; ::dw_error {*}$args}}');
    ses.tcl('catch {rename ::pdwindow::fatal ::dw_fatal; proc ::pdwindow::fatal {args} {catch {pdsend "__dw error [::dw_limpio [string range [join $args] 0 600]]"}; ::dw_fatal {*}$args}}');
  }
  if (!FALSO) ses.tcl('::dw_resp hola {list Tk [info patchlevel] · [info commands ::pdtk_pd_startup] · [namespace exists ::pdwindow]}');
  ok(A.pd.guiAbrir(0) === 0, 'guiAbrir(0)');
  ok(await hasta(() => ses.saludo, 20000), 'saludo de pd-gui: ' + (ses.saludo || '').slice(0, 60) + '… (' + ((ses.saludo || '').trim().split(' ').length - 3) + ' números)');
  ok(await hasta(() => ses.ventanas.size > 0, 8000), 'la ventana del parche: ' + [...ses.ventanas].join(' '));
  const w = [...ses.ventanas][0];
  if (!w) { ses.acabar('prueba'); await esperar(2000); console.log('FALLA sin ventana'); process.exit(1); }
  await esperar(1200);
  const pregunta = (que, t) => { dw.length = 0; ses.tcl('after 300 [list ::dw_resp ' + que + ' {' + t + '}]'); };
  const respuesta = async que => { await hasta(() => dw.some(m => m.startsWith(que + ' ')), 4000); const m = dw.find(m => m.startsWith(que + ' ')); return m ? m.slice(que.length + 1) : null; };
  if (!FALSO) {
    pregunta('ventana', 'list [winfo exists ' + w + '] [winfo ismapped ' + w + '] [wm title ' + w + '] · [wm title .pdwindow] · Tk [info patchlevel] · pd-gui $::PD_MAJOR_VERSION.$::PD_MINOR_VERSION.$::PD_BUGFIX_VERSION');
    const r = await respuesta('ventana');
    ok(r && /^1 1 /.test(r), 'pd-gui la muestra: ' + r);
    pregunta('textos', '::dw_textos ' + w);
    const t = await respuesta('textos');
    ok(t && t.split('|').filter(Boolean).length > 3, 'con sus objetos dibujados: ' + (t || '').slice(0, 160));
  }
  /* editar como en la ventana: ⌘1, escribir «osc~ 220», clic fuera (los
     mensajes que mandaría pd-gui, metidos en el Pd) */
  ok(A.pd.sucio(A.h) === 0, 'limpio antes de editar');
  const manda = t => A.gui.ent.push(ctx.pdUtf8(t));
  manda(w + ' motion 40 420 0;\n' + w + ' obj 0;\n' + w + ' mouse 40 420 1 0;\n' + w + ' mouseup 40 420 1 0;\n');
  await esperar(200);
  for (const c of 'osc~ 220') manda(w + ' key 1 ' + c.charCodeAt(0) + ' 0;\n' + w + ' key 0 ' + c.charCodeAt(0) + ' 0;\n');
  await esperar(200);
  manda(w + ' mouse 880 590 1 0;\n' + w + ' mouseup 880 590 1 0;\n');
  await esperar(400);
  ok(A.pd.sucio(A.h) === 1, 'sucio después de poner [osc~ 220]');
  if (!FALSO) {
    pregunta('textos', '::dw_textos ' + w);
    const t = await respuesta('textos');
    ok(t && /osc~ 220/.test(t), 'pd-gui dibuja [osc~ 220]');
  }
  A.pd.guardar(A.h); await esperar(200);
  const g = A.guardados[A.guardados.length - 1];
  ok(g && g[0] === '/p/main.pd' && /osc~ 220/.test(g[1]), 'guardado: /p/main.pd con [osc~ 220]');
  ok(pico > 0, 'suena (pico ' + pico.toFixed(3) + ')');
  /* un clic en la abstracción ([else/plate.rev~]) abre su ventana; se cierra; y
     cortarlo todo y deshacer (con el Pd de antes, aquí caía) */
  manda(w + ' editmode 0;\n' + w + ' mouse 363 63 1 0;\n' + w + ' mouseup 363 63 1 0;\n');
  ok(await hasta(() => ses.ventanas.size === 2, 4000), 'clic en [else/plate.rev~]: su ventana (' + [...ses.ventanas].join(' ') + ')');
  const wa = [...ses.ventanas].find(x => x !== w);
  await esperar(800);
  if (wa) { if (FALSO) ses.escribir('dw_cerrar ' + wa + '\n'); else ses.tcl('after 100 {pdsend "' + wa + ' menuclose 0"}'); }
  ok(await hasta(() => ses.ventanas.size === 1, 3000) && !cerrada.length, 'cerrarla no acaba la edición');
  manda(w + ' editmode 1;\n' + w + ' selectall;\n' + w + ' cut;\n'); await esperar(400);
  manda(w + ' undo;\n'); await esperar(600);
  ok(!!A.pd && A.pd.sucio(A.h) !== undefined && /plate\.rev~/.test((A.guardados[A.guardados.length - 1] || ['', ''])[1] || PLATE), 'cortar y deshacer: no cae');
  manda(w + ' mouse 880 590 1 0;\n' + w + ' mouseup 880 590 1 0;\n'); await esperar(900);
  /* rehacer el dispositivo: otro Pd con lo guardado, en la misma interfaz */
  const viejas = [...ses.ventanas];
  const B = nuevoPd(g ? g[1] : PLATE, ses);
  const sal = ses.reenganchar();
  ok(!!sal, 'reenganchar devuelve el saludo');
  ok(B.pd.guiAbrir(1) === 0, 'el Pd nuevo: guiAbrir(1)');
  B.gui.ent.push(ctx.pdUtf8(sal));
  actual = B;
  ok(await hasta(() => ses.ventanas.size > 0, 5000), 'el Pd nuevo abre su ventana: ' + [...ses.ventanas].join(' ') + ' (antes ' + viejas.join(' ') + ')');
  await esperar(1000);
  if (!FALSO) {
    const w2 = [...ses.ventanas][0];
    pregunta('ventanas', 'list [llength [lsearch -all -glob [winfo children .] .x*]] [winfo ismapped ' + w2 + '] [wm title ' + w2 + ']');
    const r = await respuesta('ventanas');
    ok(r && /^1 1 /.test(r), 'una sola ventana de parche, la nueva: ' + r);
    pregunta('textos', '::dw_textos ' + w2);
    const t = await respuesta('textos');
    ok(t && /osc~ 220/.test(t), 'con [osc~ 220]');
  }
  ses.alFrente();
  await esperar(500);
  /* cerrar la ventana (como el botón rojo): pd-gui manda «menuclose» */
  const w3 = [...ses.ventanas][0];
  const proc = ses.proc;
  if (!FALSO) ses.tcl('after 100 {pdsend "' + w3 + ' menuclose 0"}');
  else ses.escribir('dw_cerrar ' + w3 + '\n');
  ok(await hasta(() => cerrada.length > 0, 4000), 'cerrar la ventana acaba la edición: ' + cerrada.join(', '));
  ok(await hasta(() => !proc || proc.exitCode != null || proc.signalCode != null, 4000), 'pd-gui se va (' + (proc && (proc.exitCode != null ? proc.exitCode : proc.signalCode)) + ')');
  ok(!errores.length, 'sin errores en pd-gui' + (errores.length ? ': ' + errores.join(' / ').slice(0, 400) : ''));
  clearInterval(reloj);
  console.log(fallos ? 'FALLA ' + fallos : 'TODO BIEN');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('FALLA', e && e.stack || e); process.exit(1); });
