/* ============================================================================
   LAUNCHPAD · el Lanzador en un Novation Launchpad
   Lanzador, fase 3 (9-oct-2026). Lord Labsubs pidió «plena compatibilidad con
   el controlador Novation Launchpad» y eligió los modelos: Launchpad X, Mini
   MK3 y Pro MK3, y los de antes —Pro, MK2 y los de la primera hornada:
   Launchpad, S y Mini MK1/MK2, que hablan igual—.
   QUÉ ES CADA COSA. La rejilla 8×8 es una ventana del Lanzador de ocho pistas
   por ocho escenas —la CAJA, que se ve marcada en la vista—: un pad con clip
   lo lanza, uno vacío para su pista, como en la vista. La columna de la
   derecha lanza escenas. La fila de arriba: ▲ ▼ ◀ ▶ mueven la caja; ■ para
   todo, y mantenido, cada pad que se pulse para su pista; luego Volver al
   arreglo, Grabar y Play/Parar. En los Pro, la fila de abajo para cada pista.
   Las luces: un clip parado, de su color; en cola, parpadeando en verde;
   sonando, latiendo en verde.
   CÓMO HABLA CADA UNO (manuales de programador de Novation):
   · X, Mini MK3, Pro MK3 —cabecera F0 00 20 29 02 0C/0D/0E—: modo
     programador `0E 01` (y `0E 00` para devolverlo); pads 11-88 —abajo a la
     izquierda el 11, +1 a la derecha, +10 hacia arriba—, la derecha x9,
     arriba 91-98 y en el Pro MK3 abajo 101-108 y 1-8. Luz por `03`: fija de
     la paleta, parpadeo entre dos, pulso o RGB 0-127; hasta 81 de una vez.
   · Pro —cabecera 02 10—: puerto Standalone, modo `21 01` y diseño
     programador `2C 03`; mismas direcciones, abajo 1-8. Luz: RGB 0-63 por
     `0B`, parpadeo `23` y pulso `28`, repetibles.
   · MK2 —cabecera 02 18—: diseño Session `22 00`; pads 11-88 y la derecha
     x9, arriba CC 104-111. Luz como el Pro; sin SysEx, la paleta por nota o
     CC en el canal 1, parpadeo en el 2 y pulso en el 3.
   · Launchpad, S, Mini MK1/MK2: rejilla XY —16·fila + columna, la derecha la
     columna 8—, arriba CC 104-111. Luz por velocidad: 16·verde + rojo, cada
     uno 0-3, más 12 fija u 8 parpadeando, con el parpadeo del aparato puesto
     (`B0 00 28`). Sin SysEx.
   Las direcciones se leen por NÚMERO y no por tipo de mensaje: un botón que
   en un modelo manda nota y en otro control llega al mismo sitio.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lpNumColor, lpLeer, lpDetectar, lpEsSuyo, lpMandar, lpSysex, lpConectar, lpSoltar, lpBuscar, lpUsar, lpElegir, lpEntrada });
Object.defineProperties(globalThis, { LP_MODELOS: { get: () => LP_MODELOS, enumerable: true, configurable: true }, LP_ORDEN: { get: () => LP_ORDEN, enumerable: true, configurable: true }, LP_PAL: { get: () => LP_PAL, enumerable: true, configurable: true }, LP_VERDE: { get: () => LP_VERDE, enumerable: true, configurable: true }, LP_AJ: { get: () => LP_AJ, set: v => { LP_AJ = v; }, enumerable: true, configurable: true }, LP: { get: () => LP, enumerable: true, configurable: true }, lpBase: { get: () => lpBase, enumerable: true, configurable: true }, LP_BUSCANDO: { get: () => LP_BUSCANDO, set: v => { LP_BUSCANDO = v; }, enumerable: true, configurable: true }, lpPintar: { get: () => lpPintar, set: v => { lpPintar = v; }, enumerable: true, configurable: true } });
const LP_MODELOS = {
  x: { nom: 'Launchpad X', sx: 0x0C, luz: 'x', dirs: 'prog', prog: [[0x0E, 0x01]], suelta: [[0x0E, 0x00]], puerto: /LPX MIDI|Launchpad X(?!.*DAW)/i },
  mini3: { nom: 'Launchpad Mini MK3', sx: 0x0D, luz: 'x', dirs: 'prog', prog: [[0x0E, 0x01]], suelta: [[0x0E, 0x00]], puerto: /LPMiniMK3 MIDI|Launchpad Mini MK3(?!.*DAW)/i },
  pro3: { nom: 'Launchpad Pro MK3', sx: 0x0E, luz: 'x', dirs: 'prog', abajo: [101, 1], prog: [[0x0E, 0x01]], suelta: [[0x0E, 0x00]], puerto: /LPProMK3 MIDI|Launchpad Pro MK3(?!.*(DAW|DIN))/i },
  pro: { nom: 'Launchpad Pro', sx: 0x10, luz: 'mk2', dirs: 'prog', abajo: [1], prog: [[0x21, 0x01], [0x2C, 0x03]], suelta: [[0x2C, 0x00]], puerto: /Launchpad Pro(?! MK3).*Standalone|MIDI(?:IN|OUT)2 \(Launchpad Pro\)/i },
  mk2: { nom: 'Launchpad MK2', sx: 0x18, luz: 'mk2', dirs: 'mk2', prog: [[0x22, 0x00]], suelta: [], puerto: /Launchpad MK2/i },
  mk1: { nom: 'Launchpad MK1 · S · Mini', luz: 'rg', dirs: 'xy', puerto: /Launchpad(?: S| Mini)?(?: \d+)?\s*$/i }
};
const LP_ORDEN = ['x', 'mini3', 'pro3', 'pro', 'mk2', 'mk1'];
/* La paleta de 128 colores de Novation, los que se usan: para la luz de los
   estados y para acercar un RGB cuando no se puede mandar RGB. */
const LP_PAL = { 0: [0, 0, 0], 1: [40, 40, 40], 2: [128, 128, 128], 3: [255, 255, 255], 5: [255, 0, 0], 7: [60, 0, 0],
  9: [255, 84, 0], 11: [60, 20, 0], 13: [255, 255, 0], 17: [136, 255, 0], 21: [0, 255, 0], 23: [0, 60, 0], 29: [0, 255, 135],
  33: [0, 255, 255], 37: [0, 170, 255], 41: [0, 85, 255], 45: [0, 0, 255], 49: [135, 0, 255], 53: [255, 0, 255], 57: [255, 0, 85] };
const LP_VERDE = 21, LP_VERDE_T = 23, LP_ROJO = 5, LP_ROJO_T = 7, LP_NARANJA = 9, LP_GRIS = 2, LP_GRIS_T = 1;
let LP_AJ = { on: true, modelo: 'auto', puerto: '' };
try { LP_AJ = Object.assign(LP_AJ, JSON.parse(localStorage.getItem('dawning.launchpad') || '{}')); } catch (e) { globalThis.calla?.(e) }
function lpGuardar() { try { localStorage.setItem('dawning.launchpad', JSON.stringify(LP_AJ)); } catch (e) { globalThis.calla?.(e) } }
/* El aparato conectado: modelo, puertos, si hay SysEx, la caja y lo que
   lucen sus LED ahora mismo (para mandar sólo lo que cambia). */
const LP = { k: null, m: null, salida: null, entrada: null, sysex: false, c0: 0, s0: 0, luces: new Map(), para: false, paraUso: false, oir: null };

function lpNumColor(hex) {
  const h = String(hex || '').replace('#', '');
  return h.length === 6 ? [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255];
}
function lpPaleta(rgb) {
  let mejor = 3, d0 = Infinity;
  Object.entries(LP_PAL).forEach(([k, c]) => {
    if (+k === 0 || +k === 1 || +k === 7 || +k === 11 || +k === 23) return;
    const d = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2;
    if (d < d0) { d0 = d; mejor = +k; }
  });
  return mejor;
}
/* ---------- direcciones ---------- */
function lpLeer(m, d) {
  const st = d[0] & 0xF0, n = d[1], v = d[2] | 0;
  if (st !== 0x90 && st !== 0x80 && st !== 0xB0) return null;
  const on = st !== 0x80 && v > 0;
  let b = null;
  if (m.dirs === 'xy') {
    if (st === 0xB0) { if (n >= 104 && n <= 111) b = { k: 'arriba', i: n - 104 }; }
    else { const x = n & 15, y = n >> 4; if (y < 8 && x <= 8) b = x === 8 ? { k: 'escena', y } : { k: 'pad', x, y }; }
  } else {
    const fila = Math.floor(n / 10), col = n % 10;
    if (fila >= 1 && fila <= 8 && col >= 1 && col <= 8) b = { k: 'pad', x: col - 1, y: 8 - fila };
    else if (fila >= 1 && fila <= 8 && col === 9) b = { k: 'escena', y: 8 - fila };
    else if (m.dirs === 'mk2' && n >= 104 && n <= 111) b = { k: 'arriba', i: n - 104 };
    else if (m.dirs !== 'mk2' && n >= 91 && n <= 98) b = { k: 'arriba', i: n - 91 };
    else if (m.abajo) m.abajo.forEach(a => { if (n >= a && n < a + 8) b = { k: 'abajo', i: n - a }; });
  }
  if (b) { b.on = on; b.v = v; }
  return b;
}
/* El número de un LED y si va por control (para los mensajes de canal). */
function lpDir(m, b) {
  if (m.dirs === 'xy') {
    if (b.k === 'pad') return { cc: false, n: b.y * 16 + b.x };
    if (b.k === 'escena') return { cc: false, n: b.y * 16 + 8 };
    if (b.k === 'arriba') return { cc: true, n: 104 + b.i };
    return null;
  }
  if (b.k === 'pad') return { cc: false, n: (8 - b.y) * 10 + b.x + 1 };
  if (b.k === 'escena') return { cc: m.dirs !== 'mk2', n: (8 - b.y) * 10 + 9 };
  if (b.k === 'arriba') return { cc: true, n: (m.dirs === 'mk2' ? 104 : 91) + b.i };
  if (b.k === 'abajo' && m.abajo) return { cc: true, n: m.abajo[0] + b.i };
  return null;
}
/* ---------- puertos ---------- */
/* El nombre sin lo que distingue la entrada de la salida: «… In»/«… Out» en
   el Mac, «MIDIIN2 (…)»/«MIDIOUT2 (…)» en Windows. */
const lpBase = n => String(n || '').replace(/^MIDI(?:IN|OUT)(\d*)\s*\((.*)\)$/i, '$2#$1').replace(/\s+(In|Out|Input|Output)\s*$/i, '').trim();
function lpDetectar(acc) {
  if (!acc) return null;
  const outs = [...acc.outputs.values()], ins = [...acc.inputs.values()];
  const modelos = LP_AJ.modelo !== 'auto' && LP_MODELOS[LP_AJ.modelo] ? [LP_AJ.modelo] : LP_ORDEN;
  for (const k of modelos) {
    const m = LP_MODELOS[k];
    const o = LP_AJ.puerto ? outs.find(p => p.name === LP_AJ.puerto) : outs.find(p => m.puerto.test(p.name));
    if (!o) continue;
    /* Con el puerto elegido a mano, el modelo lo dice su nombre —o el
       elegido—; si no lo dice nada, se trata como un X. */
    let kk = k;
    if (LP_AJ.puerto && LP_AJ.modelo === 'auto') kk = LP_ORDEN.find(z => LP_MODELOS[z].puerto.test(o.name)) || 'x';
    const i = ins.find(p => p.name === o.name) || ins.find(p => lpBase(p.name) === lpBase(o.name));
    return { k: kk, salida: o, entrada: i || null };
  }
  return null;
}
function lpEsSuyo(i) {
  return !!(LP.m && LP.entrada && i && (i === LP.entrada || i.id === LP.entrada.id || i.name === LP.entrada.name));
}
function lpMandar(bytes) {
  if (!LP.salida) return;
  try { LP.salida.send(bytes); } catch (e) { globalThis.calla?.(e) }
}
function lpSysex(cuerpo) { lpMandar([0xF0, 0x00, 0x20, 0x29, 0x02, LP.m.sx, ...cuerpo, 0xF7]); }
/* Conectar con un aparato: `acc` es el acceso MIDI —con SysEx si se pudo—,
   `d` lo que encontró `lpDetectar`. Lo pone en su modo, apaga la caché de
   luces —así el primer pintado lo manda todo— y escucha su entrada. */
function lpConectar(acc, d, sysex) {
  lpSoltar(true);
  const m = LP_MODELOS[d.k];
  LP.k = d.k; LP.m = m; LP.salida = d.salida; LP.entrada = d.entrada; LP.sysex = !!sysex;
  LP.luces = new Map(); LP.para = false;
  if (m.luz === 'rg') { lpMandar([0xB0, 0x00, 0x00]); lpMandar([0xB0, 0x00, 0x28]); }
  else if (LP.sysex) (m.prog || []).forEach(c => lpSysex(c));
  if (d.entrada) {
    LP.oir = ev => lpEntrada(ev.data);
    try { d.entrada.addEventListener('midimessage', LP.oir); } catch (e) { globalThis.calla?.(e) }
  }
  invalidar('lanz');
  return m;
}
/* Soltarlo: todo apagado y de vuelta a su modo de siempre. `callado` no
   avisa (al cambiar de aparato o al cerrar la página). */
function lpSoltar(callado) {
  if (!LP.m) return;
  const m = LP.m;
  if (LP.salida) {
    const apagar = [];
    LP.luces.forEach((v, k) => { if (v !== 'off') apagar.push(k); });
    lpLuces(apagar.map(k => [k, { m: 'off' }]));
    if (m.luz === 'rg') lpMandar([0xB0, 0x00, 0x00]);
    else if (LP.sysex) (m.suelta || []).forEach(c => lpSysex(c));
  }
  if (LP.entrada && LP.oir) { try { LP.entrada.removeEventListener('midimessage', LP.oir); } catch (e) { globalThis.calla?.(e) } }
  const nom = m.nom;
  LP.k = null; LP.m = null; LP.salida = null; LP.entrada = null; LP.oir = null; LP.luces = new Map();
  invalidar('lanz');
  if (!callado) toast(T('Launchpad desconectado') + ' · ' + nom);
}
/* Buscarlo entre los puertos de `MIDI_ACC`. Los que necesitan SysEx —todos
   menos los de la primera hornada— piden un acceso con SysEx, que el
   navegador pregunta una vez. */
let LP_BUSCANDO = false;
async function lpBuscar() {
  if (LP_BUSCANDO) return;
  if (!LP_AJ.on || typeof MIDI_ACC === 'undefined' || !MIDI_ACC) { if (LP.m) lpSoltar(); return; }
  const d = lpDetectar(MIDI_ACC);
  if (!d) { if (LP.m) lpSoltar(); return; }
  if (LP.m && LP.k === d.k && LP.salida && LP.salida.name === d.salida.name) return;
  const m = LP_MODELOS[d.k];
  let acc = MIDI_ACC, sysex = false;
  if (m.luz !== 'rg') {
    LP_BUSCANDO = true;
    try { acc = await navigator.requestMIDIAccess({ sysex: true }); sysex = true; } catch (e) { acc = MIDI_ACC; }
    LP_BUSCANDO = false;
  }
  const d2 = (sysex && lpDetectar(acc)) || d;
  if (!sysex && m.luz === 'x') {
    toast(T('El {x} necesita que el navegador permita el control SysEx de MIDI').replace('{x}', m.nom), 7000);
    return;
  }
  lpConectar(acc, d2, sysex);
  toast(T('Launchpad conectado: {x}').replace('{x}', m.nom), 3500);
}
function lpUsar(on) {
  LP_AJ.on = !!on; lpGuardar();
  if (on) lpBuscar(); else lpSoltar();
}
function lpElegir(campo, v) {
  LP_AJ[campo] = v; lpGuardar();
  lpSoltar(true); lpBuscar();
}
addEventListener('beforeunload', () => lpSoltar(true));

/* ---------- lo que se pulsa ---------- */
function lpEntrada(d) {
  if (!LP.m) return;
  const b = lpLeer(LP.m, d); if (!b) return;
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  if (b.k === 'arriba' && b.i === 4) {
    if (b.on) { LP.para = true; LP.paraUso = false; }
    else { if (LP.para && !LP.paraUso) lzPararTodo(); LP.para = false; }
    return;
  }
  if (!b.on) { if (b.k === 'pad') lzSoltarHueco(LP.c0 + b.x, LP.s0 + b.y); return; }
  if (b.k === 'pad') {
    const ti = LP.c0 + b.x, s = LP.s0 + b.y, t = P.tracks[ti];
    if (!t || !lzTipo(t)) return;
    if (LP.para) { LP.paraUso = true; lzPararPista(ti); return; }
    if (s >= nE) return;
    if (t.slots && t.slots[s]) lzLanzar(ti, s, { pulsa: 1, vel: b.v / 127 }); else lzPararPista(ti);
  } else if (b.k === 'escena') {
    if (LP.s0 + b.y < nE) lzLanzarEscena(LP.s0 + b.y);
  } else if (b.k === 'abajo') {
    lzPararPista(LP.c0 + b.i);
  } else if (b.k === 'arriba') {
    const maxS = Math.max(0, nE - 8), maxC = Math.max(0, P.tracks.length - 8);
    if (b.i === 0) LP.s0 = Math.max(0, LP.s0 - 1);
    else if (b.i === 1) LP.s0 = Math.min(maxS, LP.s0 + 1);
    else if (b.i === 2) LP.c0 = Math.max(0, LP.c0 - 1);
    else if (b.i === 3) LP.c0 = Math.min(maxC, LP.c0 + 1);
    else if (b.i === 5) lzVolverAlArreglo();
    else if (b.i === 6) toggleRec(true);
    else if (b.i === 7) { if (E && E.playing) stop(); else play(); }
    if (b.i <= 3) invalidar('lanz');
  }
}
/* ---------- las luces ---------- */
/* Lo que debería lucir cada botón ahora: [clave, luz]. Una luz es
   {m: 'off'} | {m: 'rgb', c: [r,g,b]} | {m: 'fijo'|'flash'|'pulso', p}. */
function lpEstado() {
  const out = [], m = LP.m, nE = P.lanz ? P.lanz.escenas.length : 0;
  LP.s0 = Math.max(0, Math.min(LP.s0, Math.max(0, nE - 8)));
  LP.c0 = Math.max(0, Math.min(LP.c0, Math.max(0, P.tracks.length - 8)));
  const vivo = !!(E && E.playing);
  for (let y = 0; y < 8; y++) {
    const s = LP.s0 + y;
    const fila = s < nE && P.tracks.some(tt => lzTipo(tt) && tt.slots && tt.slots[s]);
    for (let x = 0; x < 8; x++) {
      const t = P.tracks[LP.c0 + x], c = t && s < nE && lzTipo(t) && t.slots ? t.slots[s] : null;
      let luz = { m: 'off' };
      if (c) {
        const st = vivo ? E.lzEstadoHueco(t, s) : null;
        luz = st && st.e === 'suena' ? { m: 'pulso', p: LP_VERDE } : st && st.e === 'cola' ? { m: 'flash', p: LP_VERDE }
          : { m: 'rgb', c: lpNumColor(c.color || t.color) };
      }
      out.push(['pad' + x + ',' + y, luz]);
    }
    out.push(['escena' + y, fila ? { m: 'fijo', p: LP_GRIS_T } : { m: 'off' }]);
  }
  const suena = vivo && P.tracks.some(t => E.lzSuena(t));
  const arriba = [
    LP.s0 > 0 ? { m: 'fijo', p: LP_GRIS } : { m: 'off' },
    LP.s0 < Math.max(0, nE - 8) ? { m: 'fijo', p: LP_GRIS } : { m: 'off' },
    LP.c0 > 0 ? { m: 'fijo', p: LP_GRIS } : { m: 'off' },
    LP.c0 < Math.max(0, P.tracks.length - 8) ? { m: 'fijo', p: LP_GRIS } : { m: 'off' },
    { m: 'fijo', p: suena ? LP_ROJO : LP_ROJO_T },
    lzHayLanzador() ? { m: 'fijo', p: LP_NARANJA } : { m: 'off' },
    { m: 'fijo', p: V.rec ? LP_ROJO : LP_ROJO_T },
    { m: 'fijo', p: vivo ? LP_VERDE : LP_VERDE_T }
  ];
  arriba.forEach((l, i) => out.push(['arriba' + i, l]));
  if (m.abajo) for (let i = 0; i < 8; i++) {
    const t = P.tracks[LP.c0 + i];
    out.push(['abajo' + i, t && lzTipo(t) ? { m: 'fijo', p: vivo && E.lzSuena(t) ? LP_ROJO : LP_ROJO_T } : { m: 'off' }]);
  }
  return out;
}
const lpClaveLuz = l => l.m === 'off' ? 'off' : l.m === 'rgb' ? 'rgb' + l.c.join(',') : l.m + l.p;
function lpBoton(k) {
  const mm = k.match(/^(pad|escena|arriba|abajo)(\d)(?:,(\d))?$/);
  if (!mm) return null;
  return mm[1] === 'pad' ? { k: 'pad', x: +mm[2], y: +mm[3] } : mm[1] === 'escena' ? { k: 'escena', y: +mm[2] } : { k: mm[1], i: +mm[2] };
}
/* Mandar unas luces, cada modelo a su manera. */
function lpLuces(lista) {
  const m = LP.m; if (!m || !lista.length) return;
  const dirs = lista.map(([k, l]) => [lpDir(m, lpBoton(k)), l]).filter(x => x[0]);
  if (m.luz === 'x') {
    const specs = dirs.map(([d, l]) => l.m === 'off' ? [0, d.n, 0]
      : l.m === 'rgb' ? [3, d.n, l.c[0] >> 1, l.c[1] >> 1, l.c[2] >> 1]
        : l.m === 'flash' ? [1, d.n, 0, l.p]
          : l.m === 'pulso' ? [2, d.n, l.p] : [0, d.n, l.p]);
    // hasta 81 por mensaje
    for (let i = 0; i < specs.length; i += 81) lpSysex([0x03].concat(...specs.slice(i, i + 81)));
    return;
  }
  if (m.luz === 'mk2') {
    if (LP.sysex) {
      const rgb = [0x0B], resto = [];
      dirs.forEach(([d, l]) => {
        if (l.m === 'off') rgb.push(d.n, 0, 0, 0);
        else if (l.m === 'rgb') rgb.push(d.n, l.c[0] >> 2, l.c[1] >> 2, l.c[2] >> 2);
        else if (l.m === 'fijo') { const c = LP_PAL[l.p] || [255, 255, 255]; rgb.push(d.n, c[0] >> 2, c[1] >> 2, c[2] >> 2); }
        else resto.push([d, l]);
      });
      if (rgb.length > 1) lpSysex(rgb);
      resto.forEach(([d, l]) => lpSysex([l.m === 'flash' ? 0x23 : 0x28, 0x00, d.n, l.p]));
      return;
    }
    dirs.forEach(([d, l]) => {
      const p = l.m === 'off' ? 0 : l.m === 'rgb' ? lpPaleta(l.c) : l.p;
      const canal = l.m === 'flash' ? 1 : l.m === 'pulso' ? 2 : 0;
      if (l.m === 'flash' || l.m === 'pulso') lpMandar([(d.cc ? 0xB0 : 0x90), d.n, 0]);
      lpMandar([(d.cc ? 0xB0 : 0x90) | canal, d.n, p]);
    });
    return;
  }
  // la primera hornada: rojo y verde, de 0 a 3
  const RG = { [LP_VERDE]: [0, 3], [LP_VERDE_T]: [0, 1], [LP_ROJO]: [3, 0], [LP_ROJO_T]: [1, 0], [LP_NARANJA]: [3, 2], [LP_GRIS]: [1, 1], [LP_GRIS_T]: [1, 1] };
  dirs.forEach(([d, l]) => {
    let r = 0, g = 0;
    if (l.m === 'rgb') {
      r = Math.round(l.c[0] / 85); g = Math.round(l.c[1] / 85);
      if (!r && !g) { r = 1; g = 1; }
    } else if (l.m !== 'off') [r, g] = RG[l.p] || [3, 3];
    const vel = 16 * g + r + (l.m === 'flash' ? 8 : 12);
    lpMandar([d.cc ? 0xB0 : 0x90, d.n, vel]);
  });
}
/* En cada fotograma: lo que ha cambiado, y sólo eso. */
function lpPintar() {
  if (!LP.m || !LP.salida) return;
  const cambios = [];
  lpEstado().forEach(([k, l]) => {
    const c = lpClaveLuz(l);
    if (LP.luces.get(k) !== c) { LP.luces.set(k, c); cambios.push([k, l]); }
  });
  if (cambios.length) lpLuces(cambios);
}

})(); // ── fin de los nombres propios
