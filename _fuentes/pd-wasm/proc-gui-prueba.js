/* EDITAR de punta a punta sin navegador: el procesador de PdFX (pd_proc.js,
   en un AudioWorkletGlobalScope de mentira) ↔ lo que hace la página ↔ la
   carcasa (_mac/app/pdgui.js) ↔ un pd-gui (el de mentira, o el de verdad en
   el Mac). Comprueba el saludo, la ventana, el guardado solo (un objeto
   nuevo), deshacer (el parche de antes en un Pd nuevo, reenganchado), otro
   procesador para el mismo dispositivo (el grafo rehecho) y cerrar.
     node proc-gui-prueba.js <dwpd.wasm> <lib.json> <plate.pd> <pdgui.js>
   Con DAWNING_PD apuntando al pd-gui (o el de /Applications). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const [WASM, LIBJ, PLATE, PDGUI] = process.argv.slice(2);
const { Sesion, buscarPd } = require(path.resolve(PDGUI));
const mod = new WebAssembly.Module(fs.readFileSync(WASM));
const lib = JSON.parse(fs.readFileSync(LIBJ, 'utf8'));
const plate = fs.readFileSync(PLATE, 'utf8');
let fallos = 0;
const ok = (c, t) => { console.log((c ? 'BIEN  ' : 'MAL   ') + t); if (!c) fallos++; };
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function hasta(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await esperar(20); } return !!f(); }

/* el AudioWorkletGlobalScope de mentira */
const procs = [];
const ctx = { WebAssembly, Math, console, Map, Set, Uint8Array, Float32Array, Float64Array, DataView, BigInt, Error, String, Number, JSON, Object, Array, sampleRate: 48000, currentFrame: 0, BLOQUE_MAX: 8192 };
ctx.AudioWorkletProcessor = class { constructor() { this.port = { onmessage: null, postMessage: (m) => this._sale(m) }; } };
ctx.registerProcessor = (n, C) => { ctx.Clase = C; };
vm.createContext(ctx);
for (const f of ['pd_runtime.js', 'pd_macros.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx);
vm.runInContext('const PD_MACROS = 8;\n' + fs.readFileSync(path.join(__dirname, 'pd_proc.js'), 'utf8'), ctx);

/* lo que hace la página (pdBuild y PD_GUI), en pequeño */
const dev = { id: 7, params: { pd: plate, pdf: '' } };
const pila = [];                       // deshacer: las fotos de dev.params.pd
let g = null;                          // la sesión de PD_GUI de este dispositivo
function nodo() {
  const p = new ctx.Clase({ processorOptions: { pd: dev.params.pd, pdf: dev.params.pdf, x: [], bpm: 120, mod, lib } });
  const n = { p, ins: [[new Float32Array(128), new Float32Array(128)]], outs: [[new Float32Array(128), new Float32Array(128)]], msgs: [] };
  p._sale = m => {
    n.msgs.push(m.t);
    if (!g || g.node !== n) return;
    if (m.t === 'gui') g.ses.dePd(Buffer.from(m.b));
    else if (m.t === 'gui-re') g.re++, g.ses.reenganchar();
    else if (m.t === 'guardado') { if (dev.params[m.k] !== m.v) { pila.push(dev.params[m.k]); dev.params[m.k] = m.v; } }
  };
  procs.push(n);
  return n;
}
const manda = (n, m) => n.p.port.onmessage({ data: m });
let actual = nodo(), t0 = Date.now(), hechos = 0;
const reloj = setInterval(() => {
  const toca = Math.floor((Date.now() - t0) * 48 / 128);
  for (let k = 0; hechos < toca && k < 60; k++, hechos++) {
    for (const x of actual.ins[0]) for (let i = 0; i < 128; i++) x[i] = (Math.random() - 0.5) * 0.2;
    actual.p.process(actual.ins, actual.outs);
    ctx.currentFrame += 128;
  }
  if (hechos < toca) hechos = toca;
}, 4);

(async () => {
  await hasta(() => actual.p.pd, 2000);
  ok(!!actual.p.pd, 'el procesador abre Plate');
  /* EDITAR */
  const ses = new Sesion('7', { pd: buscarPd(), titulo: 'Pista 1 · PdFX · Plate Reverb' });
  g = { ses, node: actual, saludo: null, re: 0 };
  const cerrada = [];
  ses.on('aPd', b => { if (g && g.node) manda(g.node, { t: 'gui', b: new Uint8Array(b) }); });
  ses.on('saludo', b => { g.saludo = new Uint8Array(b); if (g.node) manda(g.node, { t: 'gui', saludo: g.saludo }); });
  ses.on('cerrada', m => { cerrada.push(m); if (g && g.node) manda(g.node, { t: 'gui', soltar: 1 }); g = null; });
  ses.on('log', l => process.env.VER && console.log('   · ' + l));
  await ses.abrir();
  manda(actual, { t: 'gui', abrir: 1 });
  ok(await hasta(() => ses.ventanas.size > 0, 15000), 'la ventana del parche: ' + [...ses.ventanas].join(' '));
  ok(!!g.saludo, 'la página tiene el saludo');
  const w = [...ses.ventanas][0];
  await esperar(800);   // que pd-gui la muestre («map 1»)
  /* editar como en la ventana */
  const tecla = t => manda(actual, { t: 'gui', b: ctx.pdUtf8(t) });
  tecla(w + ' motion 40 420 0;\n' + w + ' obj 0;\n' + w + ' mouse 40 420 1 0;\n' + w + ' mouseup 40 420 1 0;\n');
  await esperar(150);
  for (const c of 'osc~ 330') tecla(w + ' key 1 ' + c.charCodeAt(0) + ' 0;\n' + w + ' key 0 ' + c.charCodeAt(0) + ' 0;\n');
  await esperar(150);
  tecla(w + ' mouse 880 590 1 0;\n' + w + ' mouseup 880 590 1 0;\n');
  ok(await hasta(() => /osc~ 330/.test(dev.params.pd), 2500), 'se guarda solo en el proyecto (medio segundo después)');
  ok(pila.length === 1 && pila[0] === plate, 'un paso de deshacer con el parche de antes');
  /* una macro nueva en el parche: al guardar (⌘S en la ventana) la declara y se le manda su valor */
  pila.length = 0;
  tecla('pd-main.pd text 30 500 dw.p6 Prueba 0 10 - lin 5;\n' + 'pd-main.pd obj 30 530 r dw.p6;\n' + w + ' menusave;\n');
  ok(await hasta(() => /dw\.p6 Prueba/.test(dev.params.pd), 2000) && actual.p.macros[5] && actual.p.macros[5].n === 'Prueba' && !actual.p.macPend.length, 'una macro nueva, al guardar: ' + (actual.p.macros[5] || {}).n);
  dev.params.pd = pila.pop() || dev.params.pd; pila.length = 0;
  manda(actual, { t: 'pd', v: dev.params.pd });
  await hasta(() => g.re === 1, 2000); g.re = 0;
  await esperar(300);
  pila.push(plate);
  const antes = procs.length, pdAntes = actual.p.pd;
  /* lo guardado vuelve al procesador (refrescarParams): no se reabre */
  manda(actual, { t: 'pd', v: dev.params.pd });
  await esperar(100);
  ok(actual.p.pd === pdAntes, 'el mismo parche de vuelta no reabre Pd');
  /* deshacer: el parche de antes, en un Pd nuevo del mismo procesador */
  dev.params.pd = pila.pop();
  manda(actual, { t: 'pd', v: dev.params.pd });
  ok(await hasta(() => actual.p.pd !== pdAntes && g.re === 1, 2000), 'deshacer: Pd nuevo y reenganche');
  ok(await hasta(() => ses.ventanas.size > 0, 3000), 'con su ventana: ' + [...ses.ventanas].join(' '));
  await esperar(700);
  ok(!/osc~ 330/.test(dev.params.pd) && pila.length === 0, 'sin guardar otra vez lo deshecho');
  /* el grafo rehecho: otro procesador para el mismo dispositivo */
  const viejo = actual;
  actual = nodo();
  g.node = actual; manda(viejo, { t: 'gui', soltar: 1 });
  manda(actual, { t: 'gui', abrir: 1, saludo: g.saludo });
  ok(await hasta(() => actual.p.pd && g.re === 2, 3000), 'otro procesador: se engancha sin saludar');
  ok(await hasta(() => ses.ventanas.size > 0, 3000), 'con su ventana');
  ok(procs.length === antes + 1, 'un procesador más');
  /* cerrar la ventana */
  const w2 = [...ses.ventanas][0];
  if (process.env.FALSO) ses.escribir('dw_cerrar ' + w2 + '\n'); else ses.tcl('after 100 {pdsend "' + w2 + ' menuclose 0"}');
  ok(await hasta(() => cerrada.length > 0, 3000), 'cerrar la ventana acaba: ' + cerrada.join(', '));
  ok(!actual.p.guiOn, 'el procesador la suelta');
  let pico = 0; await esperar(200); for (const v of actual.outs[0][0]) pico = Math.max(pico, Math.abs(v));
  ok(pico > 0, 'sigue sonando (' + pico.toFixed(3) + ')');
  clearInterval(reloj);
  console.log(fallos ? 'FALLA ' + fallos : 'TODO BIEN');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('FALLA', e && e.stack || e); process.exit(1); });
