/* Editar con la interfaz los parches de fábrica, a lo bruto: cada uno con
   pd-gui de mentira, y (1) clic en cada caja con el parche tocable, (2)
   arrastrar cada caja en edición, (3) seleccionarlo todo, cortarlo (se
   liberan todos los objetos) y deshacer. Lo que cae (una trampa de
   WebAssembly) se apunta con el parche y el paso.
     node fuzz-gui.js <wasm> <lib.json> [filtro] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { WebAssembly, performance, Math, console, Map, Set, Uint8Array, Float32Array, DataView, BigInt, Error, String, Number, JSON, Object, Array };
vm.createContext(ctx);
for (const f of ['pd_runtime.js', 'pd_macros.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx);
const LIB = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const lib = new Map(Object.entries(LIB).map(([k, v]) => [k, ctx.pdUtf8(v)]));
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2]));
const filtro = process.argv[4] ? new RegExp(process.argv[4]) : null;
const MET = [8, 5, 11, 10, 6, 13, 12, 7, 16, 16, 10, 19, 24, 14, 29, 36, 22, 44];
const INIT = 'pd init /x 0 ' + MET.join(' ') + ' ' + MET.map(x => 2 * x).join(' ') + ';\n';
const P = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'parches', n + '.json'), 'utf8'));
let caidas = 0;
function abrir(txt, inst) {
  const sal = [];
  const gui = { ent: [], sal: b => sal.push(Buffer.from(b).toString()) };
  const pd = ctx.pdCrear(mod, { files: new Map([['/p/main.pd', ctx.pdUtf8(txt)]]), lib, sr: 48000, nin: inst ? 0 : 2, nout: 2, gui, print: () => { } });
  for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) pd.ruta(r);
  const h = pd.abrir('/p/main.pd');
  const a = new Float32Array(64), b = new Float32Array(64), e = new Float32Array(64);
  const bl = (k = 1) => { for (let i = 0; i < k; i++) { pd.procesar(inst ? [] : [e, e], [a, b], 64); pd.guiPaso(); } };
  const manda = t => gui.ent.push(ctx.pdUtf8(t));
  pd.guiAbrir(0); bl(2); manda(INIT); bl(4);
  const w = (/pdtk_canvas_new (\.x[0-9a-f]+)/.exec(sal.join('')) || [])[1];
  manda(w + ' map 1;\n'); bl(2);
  return { pd, h, w, bl, manda, sal };
}
function prueba(nombre, txt, inst, paso) {
  let S;
  try { S = abrir(txt, inst); } catch (e) { console.log('CAE al abrir', nombre, e.message); caidas++; return; }
  const { w, bl, manda } = S;
  const cajas = [];
  for (const l of txt.split(/;\r?\n/)) { const m = /^#X (obj|msg|floatatom|symbolatom) (\d+) (\d+)/.exec(l.trim()); if (m) cajas.push([+m[2], +m[3], l.trim().slice(0, 60)]); }
  try {
    if (paso === 'clic') {
      manda(w + ' editmode 0;\n'); bl();
      for (const [x, y, t] of cajas) { S.ult = t; manda(w + ' mouse ' + (x + 3) + ' ' + (y + 3) + ' 1 0;\n' + w + ' motion ' + (x + 3) + ' ' + (y - 10) + ' 0;\n' + w + ' mouseup ' + (x + 3) + ' ' + (y - 10) + ' 1 0;\n'); bl(2); }
    } else if (paso === 'arrastrar') {
      manda(w + ' editmode 1;\n'); bl();
      for (const [x, y, t] of cajas) { S.ult = t; manda(w + ' mouse ' + (x + 3) + ' ' + (y + 3) + ' 1 0;\n' + w + ' motion ' + (x + 13) + ' ' + (y + 13) + ' 0;\n' + w + ' mouseup ' + (x + 13) + ' ' + (y + 13) + ' 1 0;\n' + w + ' mouse 890 595 1 0;\n' + w + ' mouseup 890 595 1 0;\n'); bl(2); }
    } else if (paso === 'cortar') {
      S.ult = 'cortar'; manda(w + ' editmode 1;\n' + w + ' selectall;\n' + w + ' cut;\n'); bl(3);
      S.ult = 'deshacer'; manda(w + ' undo;\n'); bl(3);
      S.ult = 'rehacer'; manda(w + ' redo;\n'); bl(3);
      S.ult = 'deshacer2'; manda(w + ' undo;\n'); bl(3);
    } else if (paso === 'retocar') {
      /* doble clic en cada objeto (editar su texto), un espacio y fuera: se rehace el objeto */
      manda(w + ' editmode 1;\n'); bl();
      for (const [x, y, t] of cajas) {
        if (!/^#X obj/.test(t)) continue;
        S.ult = t;
        manda(w + ' mouse ' + (x + 3) + ' ' + (y + 3) + ' 1 0;\n' + w + ' mouseup ' + (x + 3) + ' ' + (y + 3) + ' 1 0;\n' + w + ' mouse ' + (x + 3) + ' ' + (y + 3) + ' 1 16;\n' + w + ' mouseup ' + (x + 3) + ' ' + (y + 3) + ' 1 0;\n');
        bl();
        manda(w + ' key 1 32 0;\n' + w + ' key 0 32 0;\n' + w + ' key 1 8 0;\n' + w + ' key 0 8 0;\n' + w + ' key 1 32 0;\n' + w + ' key 0 32 0;\n' + w + ' mouse 890 595 1 0;\n' + w + ' mouseup 890 595 1 0;\n');
        bl(2);
      }
    }
    bl(20);
  } catch (e) { caidas++; console.log('CAE', nombre, '·', paso, '·', S.ult, '·', e.message); if (process.env.PILA) console.log(e.stack.split('\n').slice(0, 14).join('\n')); }
}
for (const [cual, inst] of [['parches', 0], ['sintes', 1], ['baterias', 1], ['midi', 1]]) {
  for (const p of P(cual)) {
    if (filtro && !filtro.test(p.n)) continue;
    for (const paso of ['clic', 'arrastrar', 'cortar', 'retocar']) prueba(cual + ' · ' + p.n, p.pd, inst, paso);
  }
}
console.log('caídas:', caidas);
