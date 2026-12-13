/* La interfaz de Pd por la cola, con una interfaz de mentira (lo que haría
   pd-gui): el saludo, «pd init», la ventana del parche, editar (un objeto
   nuevo), guardarlo, el ping, soltarla y otro Pd que se engancha a la misma
   interfaz sin volver a saludar. node guisim.js <wasm> <lib.json>
   (lib.json: las abstracciones, la parte JSON de paquete.b64). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { WebAssembly, performance, Math, console, Map, Set, Uint8Array, Float32Array, DataView, BigInt, Error, String, Number, JSON, Object, Array };
vm.createContext(ctx);
for (const f of ['pd_runtime.js', 'pd_macros.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx);
const LIB = JSON.parse(fs.readFileSync(process.argv[3] || 'lib.json', 'utf8'));
const lib = new Map(Object.entries(LIB).map(([k, v]) => [k, ctx.pdUtf8(v)]));
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2] || 'dwpd.wasm'));
const plate = JSON.parse(fs.readFileSync(path.join(__dirname, 'parches/parches.json'), 'utf8')).find(p => /Plate/.test(p.n));
const ok = (c, t) => { console.log((c ? 'BIEN  ' : 'MAL   ') + t); if (!c) process.exitCode = 1; };
const td = b => Buffer.from(b).toString('utf8');
function nuevo(nombre) {
  const salida = [], guardados = [];
  const gui = { ent: [], sal: b => salida.push(b) };
  const files = new Map([['/p/main.pd', ctx.pdUtf8(plate.pd)]]);
  const pd = ctx.pdCrear(mod, { files, lib, sr: 48000, nin: 2, nout: 2, gui, print: l => { if (process.env.VER) console.log('pd> ' + l); }, onGuardado: (r, b) => guardados.push([r, td(b)]) });
  for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) pd.ruta(r);
  const h = pd.abrir('/p/main.pd');
  const a = new Float32Array(128), b = new Float32Array(128), e = new Float32Array(128).fill(0.1);
  const leer = () => { const t = salida.map(td).join(''); salida.length = 0; return t; };
  /* la interfaz contesta al ping, como pd-gui */
  const bloque = (k = 1) => { for (let i = 0; i < k; i++) { pd.procesar([e, e], [a, b], 128); pd.guiPaso(); } };
  const manda = t => gui.ent.push(ctx.pdUtf8(t));
  return { pd, h, gui, leer, bloque, manda, guardados, a };
}
// las medidas de las letras que manda pd-gui (6 tamaños × 2 zooms: tamaño, ancho, alto)
const MET = [8, 5, 11, 10, 6, 13, 12, 7, 16, 16, 10, 19, 24, 14, 29, 36, 22, 44];
const INIT = 'pd init /Users/x 0 ' + MET.join(' ') + ' ' + MET.map(x => x * 2).join(' ') + ';\n';

const A = nuevo('a');
ok(A.h, 'el parche abre');
ok(A.pd.guiAbrir(0) === 0, 'guiAbrir(0) devuelve 0');
A.bloque(2);
let t = A.leer();
ok(/pdtk_pd_startup 0 56 5/.test(t), 'saluda: pdtk_pd_startup 0 56 5 (' + t.length + ' bytes)');
ok(!/pdtk_canvas_new/.test(t), 'sin ventana antes de «pd init»');
ok(/proc editor_open/.test(t) && t.indexOf('proc editor_open') > t.indexOf('pdtk_pd_startup'), 'detrás del saludo, el Tcl de las bibliotecas (' + (t.match(/\nproc /g) || []).length + ' proc)');
A.manda(INIT);
let pings = 0, todo = '';
for (let i = 0; i < 40; i++) { A.bloque(1); const x = A.leer(); todo += x; const n = (x.match(/pdtk_ping/g) || []).length; for (let k = 0; k < n; k++) { A.manda('pd ping;\n'); pings++; } }
const ventana = (/pdtk_canvas_new (\.x[0-9a-f]+)/.exec(todo) || [])[1];
ok(!!ventana, 'después de «pd init», la ventana del parche: ' + ventana);
ok(A.pd.guiListo() === 1, 'guiListo');
ok(/pdtk_text_new|create text|pdtk_canvas_reflecttitle/.test(todo), 'dibuja los objetos (' + todo.length + ' bytes, ' + pings + ' pings)');
// la ventana se muestra («map 1», como manda pd-gui) y dibuja los objetos
A.manda(ventana + ' map 1;\n'); A.bloque(2); t = A.leer();
ok(/create (text|line|rectangle)|pdtk_text_new/.test(t), 'con «map 1», dibuja (' + t.length + ' bytes)');
// editar como en la ventana: Cmd+1, escribir «osc~ 220», clic fuera
ok(A.pd.sucio(A.h) === 0, 'limpio antes de editar');
A.manda(ventana + ' motion 30 400 0;\n' + ventana + ' obj 0;\n' + ventana + ' mouse 30 400 1 0;\n' + ventana + ' mouseup 30 400 1 0;\n');
A.bloque(2);
for (const c of 'osc~ 220') A.manda(ventana + ' key 1 ' + c.charCodeAt(0) + ' 0;\n' + ventana + ' key 0 ' + c.charCodeAt(0) + ' 0;\n');
A.bloque(2);
A.manda(ventana + ' mouse 880 590 1 0;\n' + ventana + ' mouseup 880 590 1 0;\n');
A.bloque(3);
t = A.leer();
ok(A.pd.sucio(A.h) === 1, 'sucio después de poner [osc~ 220] (la ventana lo dibuja: ' + /osc~ 220/.test(t) + ')');
A.pd.guardar(A.h); A.bloque(2); t = A.leer();
ok(A.guardados.length === 1 && A.guardados[0][0] === '/p/main.pd' && /osc~ 220/.test(A.guardados[0][1]), 'guardar: /p/main.pd con el objeto nuevo (' + (A.guardados[0] || [''])[0] + ')');
ok(A.pd.sucio(A.h) === 0, 'limpio después de guardar');
// sigue sonando
let pico = 0; A.bloque(10); for (const v of A.a) pico = Math.max(pico, Math.abs(v));
ok(pico > 0, 'sigue sonando (pico ' + pico.toFixed(3) + ')');
// cuánto cuesta un paso sin nada
let t0 = process.hrtime.bigint(); for (let i = 0; i < 1000; i++) A.pd.guiPaso(); const us = Number(process.hrtime.bigint() - t0) / 1000 / 1000;
ok(us < 20, 'un paso de la interfaz sin nada: ' + us.toFixed(2) + ' µs');
// soltarla: ya no le manda nada
A.pd.guiSoltar(); A.bloque(3); A.manda('pd-main.pd obj 30 450 noise~;\n'); A.bloque(3);
t = A.leer();
ok(t.length === 0, 'suelta: no manda nada más (' + t.length + ' bytes)');
// el mismo Pd, otra interfaz (EDITAR otra vez después de cerrar): saluda y abre su ventana
ok(A.pd.guiAbrir(0) === 0, 'el mismo Pd, otra vez: guiAbrir(0)');
A.bloque(2); t = A.leer();
ok(/pdtk_pd_startup/.test(t), 'otra vez: saluda');
A.manda(INIT); todo = '';
for (let i = 0; i < 20; i++) { A.bloque(1); todo += A.leer(); }
ok(/pdtk_canvas_new/.test(todo), 'otra vez: su ventana');
A.pd.guiSoltar(); A.bloque(1); A.leer();
// otro Pd que se engancha a la misma interfaz, sin saludar
const B = nuevo('b');
ok(B.pd.guiAbrir(1) === 0, 'guiAbrir(1)');
B.bloque(2); t = B.leer();
ok(!/pdtk_pd_startup/.test(t) && !/proc editor_open/.test(t), 'reenganche: sin saludo ni el Tcl de las bibliotecas (' + t.length + ' bytes)');
B.manda(INIT); todo = '';
for (let i = 0; i < 40; i++) { B.bloque(1); const x = B.leer(); todo += x; const n = (x.match(/pdtk_ping/g) || []).length; for (let k = 0; k < n; k++) B.manda('pd ping;\n'); }
ok(/pdtk_canvas_new/.test(todo), 'reenganche: con el «pd init» repetido, su ventana');
// cerrarla del todo (como al cerrar el editor desde DAWning)
B.pd.guiCerrar(); B.bloque(1); t = B.leer();
ok(/exit/.test(t), 'cerrar: le manda «exit»');
