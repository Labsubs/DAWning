/* ============================ MIDI MONITOR ============================
   El registro vive FUERA de los dispositivos: si colgara del objeto del
   proyecto se guardaría en el archivo, y un buffer de eventos no es parte de
   un proyecto. Se indexa por id de dispositivo y se descarta con él. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { monEstado, monEntrada, monDeClip, monLimpiarPendientes, monPodar, ratDibujar, notaGolpes, rellenoConmutar, notaRatDibujar, notaAzar });
Object.defineProperties(globalThis, { MON_MAX: { get: () => MON_MAX, enumerable: true, configurable: true }, MON_PINTA: { get: () => MON_PINTA, enumerable: true, configurable: true }, RAT_MAX: { get: () => RAT_MAX, enumerable: true, configurable: true }, ratGolpes: { get: () => ratGolpes, set: v => { ratGolpes = v; }, enumerable: true, configurable: true }, RELLENO: { get: () => RELLENO, enumerable: true, configurable: true }, NOTA_RAT_MAX: { get: () => NOTA_RAT_MAX, enumerable: true, configurable: true }, NOTA_RAT_MENU: { get: () => NOTA_RAT_MENU, enumerable: true, configurable: true }, notaRat: { get: () => notaRat, set: v => { notaRat = v; }, enumerable: true, configurable: true }, notaRatDeF: { get: () => notaRatDeF, enumerable: true, configurable: true }, notaRatAF: { get: () => notaRatAF, enumerable: true, configurable: true }, notaVel: { get: () => notaVel, set: v => { notaVel = v; }, enumerable: true, configurable: true }, notaCondicionada: { get: () => notaCondicionada, enumerable: true, configurable: true }, notaSuena: { get: () => notaSuena, set: v => { notaSuena = v; }, enumerable: true, configurable: true } });
const MON_MAX = 300;                       // líneas que se conservan
const MONLOG = new Map();
function monEstado(id) {
  let s = MONLOG.get(id);
  if (!s) { s = { ev: [], pend: [], seq: 0, sucio: false, vistos: new Set() }; MONLOG.set(id, s); }
  return s;
}
let MON_PENDIENTE = false;
function monInvalidar() {
  if (MON_PENDIENTE) return;
  MON_PENDIENTE = true;
  requestAnimationFrame(() => { MON_PENDIENTE = false; MON_PINTA.forEach(f => { try { f(); } catch (e) { globalThis.calla?.(e) } }); });
}
const MON_PINTA = [];                      // paneles abiertos que quieren repintarse

/* Un evento pasa el filtro del dispositivo o no se guarda, como en un monitor
   de hardware: los filtros son de ENTRADA, no de visualización. */
function monPush(dev, e) {
  const q = dev.params;
  if (q.pausa > 0.5) return;
  const canal = Math.round(q.canal || 0);
  if (canal > 0 && e.ch && e.ch !== canal) return;
  const clase = e.k;
  if ((clase === 'on' || clase === 'off') && q.notas < 0.5) return;
  if (clase === 'cc' && q.cc < 0.5) return;
  if ((clase === 'at' || clase === 'pat') && q.at < 0.5) return;
  if (clase === 'bend' && q.bend < 0.5) return;
  if ((clase === 'prog' || clase === 'sys') && q.otros < 0.5) return;
  const s = monEstado(dev.id);
  e.i = ++s.seq;
  if (e.pos == null) e.pos = (E && E.playing) ? fmtPos(E.position()) : '—';
  s.ev.push(e);
  if (s.ev.length > MON_MAX) s.ev.splice(0, s.ev.length - MON_MAX);
  s.sucio = true;
  monInvalidar();
}

/* Mensaje crudo de un puerto MIDI externo. Antes sólo se miraban note on y
   note off: presión, control y rueda de tono se tiraban sin más. */
function monCrudo(dev, data, src) {
  const st = data[0] | 0, d1 = data[1] | 0, d2 = data[2] | 0;
  const cmd = st & 0xf0, ch = (st & 0x0f) + 1;
  let e;
  if (st >= 0xf8) {
    const N = { 0xf8: 'RELOJ', 0xfa: 'START', 0xfb: 'CONTINUE', 0xfc: 'STOP', 0xfe: 'ACT. SENSING', 0xff: 'RESET' };
    e = { k: 'sys', ch: 0, txt: N[st] || 'SISTEMA ' + st.toString(16).toUpperCase() };
  }
  else if (cmd === 0x90 && d2 > 0) e = { k: 'on', ch, p: d1, v: d2 };
  else if (cmd === 0x80 || cmd === 0x90) e = { k: 'off', ch, p: d1, v: d2 };
  else if (cmd === 0xa0) e = { k: 'pat', ch, p: d1, v: d2 };
  else if (cmd === 0xb0) e = { k: 'cc', ch, n: d1, v: d2 };
  else if (cmd === 0xc0) e = { k: 'prog', ch, v: d1 };
  else if (cmd === 0xd0) e = { k: 'at', ch, v: d1 };
  else if (cmd === 0xe0) e = { k: 'bend', ch, v: ((d2 << 7) | d1) - 8192 };
  else e = { k: 'sys', ch, txt: 'SISTEMA ' + st.toString(16).toUpperCase() };
  e.src = src || 'ext';
  monPush(dev, e);
}

/* Reparto a los monitores de una pista: lo llama la entrada MIDI externa y el
   teclado en pantalla, que no pasan por la cadena de efectos. */
function monEntrada(t, data, src) {
  if (!t || !t.midiChain) return;
  t.midiChain.forEach(d => { if (d.type === 'monitor' && d.on !== false) monCrudo(d, data, src); });
}

/* Notas que vienen del arreglo. Llegan por adelantado, en la ventana que el
   planificador esté preparando, así que el note off se encola y se emite
   cuando su instante entra en una ventana posterior: si no, la lista enseñaría
   todos los note on primero y los off al final. */
function monDeClip(dev, notes, a, b) {
  if (dev.params.pausa > 0.5) return;
  const s = monEstado(dev.id);
  const cola = [];
  for (let i = s.pend.length - 1; i >= 0; i--) {
    if (s.pend[i].t < b) cola.push(s.pend.splice(i, 1)[0]);
  }
  (notes || []).forEach(n => {
    if (!(n.abs >= a - 1e-9 && n.abs < b - 1e-9)) return;  // el margen de mirada atrás no se repite (y la tolerancia, la de `notaGolpes`)
    cola.push({ t: n.abs, k: 'on', ch: 1, p: n.p, v: n.v, src: 'clip' });
    s.pend.push({ t: n.abs + (n.l || 0.25), k: 'off', ch: 1, p: n.p, v: 0, src: 'clip' });
  });
  if (s.pend.length > MON_MAX) s.pend.splice(0, s.pend.length - MON_MAX);
  cola.sort((x, y) => x.t - y.t);
  cola.forEach(e => { e.pos = fmtPos(e.t); monPush(dev, e); });
}

/* Al parar, las colas de note off pendientes ya no van a llegar nunca */
function monLimpiarPendientes() { MONLOG.forEach(s => { s.pend.length = 0; }); }
/* Un monitor borrado de la cadena dejaría su registro colgando aquí para
   siempre. Se recogen los que ya no existen en el proyecto. */
function monPodar() {
  if (!MONLOG.size) return;
  const vivos = new Set();
  const mira = t => devsDe(t, 'midi').forEach(d => vivos.add(d.id));     // también los de las ramas
  (P.tracks || []).forEach(mira); (P.returns || []).forEach(mira);
  [...MONLOG.keys()].forEach(k => { if (!vivos.has(k)) MONLOG.delete(k); });
}

/* ============================================================================
   RATCHET · los golpes de un paso
   Un paso de BeatCells o de MiniSQ puede dar de 1 a 4 golpes: se parte en
   partes iguales y cada una dispara. Es el gesto de BouncingGrooves —Mayús +
   clic recorre 1 → 2 → 3 → 4 → 1— y el tope es cuatro por la misma razón que
   allí: con cuatro, el camino más largo son tres clics.
   Los golpes se colocan en la rejilla RECTA y pasan por `grooveAplicar`, que
   deforma el tiempo de la pareja de pasos entera: así quedan repartidos a
   partes iguales dentro del paso tal como suena con el swing, igual que en
   BouncingGrooves, donde el patrón se lee con el tiempo deformado. Y como un
   clip pasa sus notas por la misma función, lo volcado suena igual.
   Un valor ausente —proyectos de antes— o imposible es un golpe: un patrón sin
   ratchets suena bit a bit como sonaba.
   ========================================================================== */
const RAT_MAX = 4;
function ratGolpes(v) {
  const r = Math.round(+v);
  return r >= 1 && r <= RAT_MAX ? r : 1;
}
/* Los cortes de un paso con varios golpes: `r − 1` rayas dentro de la casilla,
   como en BouncingGrooves. A un golpe no se dibuja nada, así que un patrón sin
   ratchets se ve como siempre. Sólo se rehace si el número cambia: lo llaman
   los repintados de los dos paneles en cada toque. */
function ratDibujar(nodo, r) {
  if (+nodo.dataset.rat === r) return;
  nodo.dataset.rat = r;
  const v = nodo.querySelector('.rat');
  if (v) v.remove();
  if (r > 1) {
    const d = document.createElement('span');
    d.className = 'rat';
    for (let j = 0; j < r; j++) d.appendChild(document.createElement('i'));
    nodo.appendChild(d);
  }
}

/* LOS GOLPES DE UNA NOTA del editor MIDI (20-nov-2026): `nt.r` golpes iguales
   dentro de su duración, cada uno colocado RECTO y pasado por el groove —como
   los de BeatCells—, con la velocidad de la nota y nueve décimas de su trozo,
   para que el mismo tono vuelva a atacar. `recta` es el pulso recto de la nota
   en el proyecto, `L` lo que dura (sin pedal), `[aw, b)` la ventana recta y
   `[a, b)` la que ya lleva el groove. Devuelve los golpes que caen dentro; la
   curva MPE va sólo con el primero. */
/* (6h) La ventana de las notas de un tramo es [a, b) con la MISMA tolerancia a los dos lados: con
   `>= a - 1e-9` y `< b` la nota que caía a una milmillonésima del final entraba en este tramo y en el
   siguiente, y sonaba dos veces (medido en la app: 2 de 161, con el hilo ocupado). */
function notaGolpes(P, nt, recta, L, a, b, aw, x) {
  const r = notaRat(nt), Lr = L / r, o = [];
  const pos = notaGolpesPos(nt, r);            // sin curva, null: la aritmética de siempre
  for (let j = 0; j < r; j++) {
    const rj = pos ? recta + pos[j] * L : recta + j * Lr;
    if (rj < aw - 1e-9 || rj >= b) continue;
    const aj = grooveAplicar(P, rj);
    if (aj < a - 1e-9 || aj >= b - 1e-9) continue;
    o.push({ abs: aj, p: nt.p, v: notaGolpeVel(nt, j, r), l: Math.max(0.02, (pos ? (pos[j + 1] - pos[j]) * L : Lr) * 0.9), x: j ? undefined : x });
  }
  return o;
}

/* <<OPERADORES_NOTA>> -------------------------------------------------------
   OPERADORES DE NOTA (8-dic-2026, ideas de Bitwig): lo que le faltaba a una
   nota del editor MIDI después de la probabilidad, las condiciones y los
   golpes.
   · MODO RELLENO: la condición «Con relleno» (`nt.c = 'fill'`) suena sólo
     con él encendido —el botón de la barra del Lanzador o ⌥F— y «Sin
     relleno» ('!fill') sólo con él apagado. Es el FILL de las Elektron. Vale
     para toda la sesión, arreglo y Lanzador, y no se guarda con el proyecto.
   · DISPERSIÓN DE VELOCIDAD (`nt.vd`, 0–64): cada vez que suena, la nota
     suma o resta hasta esa cantidad. El azar es el hash de la nota y la
     vuelta (`notaAzar` con la sal 'v'), así que un render es lo que se oye.
   · MÁS GOLPES, Y CON CURVA: `nt.r` llega a 16 en las notas —los pasos de
     BeatCells y MiniSQ siguen en 4, `RAT_MAX`—. `nt.rc` (−100…100) curva los
     huecos: van en progresión geométrica y el último es el primero por
     4^(−rc/100) —en +100, la cuarta parte: acelerando; en −100, cuatro
     veces: frenando—. `nt.rv` (0–200; sin él, 100) es la velocidad del
     último golpe en % de la de la nota, en rampa desde el primero, que lleva
     la suya. Sin `rc` ni `rv` la aritmética es la de siempre: un proyecto de
     antes suena bit a bit igual.
   ---------------------------------------------------------------------------- */
const RELLENO = { on: false, boton: null };
function rellenoConmutar(on, avisar) {
  RELLENO.on = on == null ? !RELLENO.on : !!on;
  const b = RELLENO.boton || (typeof document !== 'undefined' && document.getElementById('lzRelleno'));
  if (b) b.classList.toggle('on', RELLENO.on);
  if (avisar && typeof toast === 'function') toast(T(RELLENO.on ? 'Modo relleno: encendido' : 'Modo relleno: apagado'));
  if (typeof E !== 'undefined' && E && E.playing) E.repicarMidi();
  return RELLENO.on;
}
const NOTA_RAT_MAX = 16;
const NOTA_RAT_MENU = [1, 2, 3, 4, 5, 6, 8, 12, 16];
function notaRat(nt) {
  const r = Math.round(+nt.r);
  return r >= 1 && r <= NOTA_RAT_MAX ? r : 1;
}
/* El carril Ratchet: la mitad de abajo va de 1 a 4 golpes —los de siempre, a
   golpe de ratón— y la de arriba de 5 a 16. */
const notaRatDeF = f => f <= 0.5 ? clamp(Math.ceil(f * 8), 1, 4) : clamp(4 + Math.ceil((f - 0.5) * 24 - 1e-9), 5, NOTA_RAT_MAX);
const notaRatAF = v => v <= 4 ? v / 8 : 0.5 + (v - 4) / 24;
/* Dónde cae cada golpe, en fracciones de la nota: r + 1 valores, del 0 al 1
   (el último es el final del último hueco). Sin curva, null. */
function notaGolpesPos(nt, r) {
  const rc = clamp(Math.round(+nt.rc) || 0, -100, 100);
  if (!rc || r < 2) return null;
  const q = Math.pow(4, -rc / 100 / (r - 1));
  const o = [0]; let s = 0;
  for (let j = 0; j < r; j++) { s += Math.pow(q, j); o.push(s); }
  return o.map(v => v / s);
}
function notaGolpeVel(nt, j, r) {
  if (nt.rv == null || r < 2) return nt.v;
  const f = clamp(+nt.rv, 0, 200) / 100;
  return f === 1 ? nt.v : clamp(Math.round(nt.v * (1 + (f - 1) * j / (r - 1))), 1, 127);
}
function notaVel(cl, nt, vuelta) {
  const d = clamp(Math.round(+nt.vd) || 0, 0, 64);
  return d ? clamp(Math.round(nt.v + (2 * notaAzar(cl, nt, vuelta, 'v') - 1) * d), 1, 127) : nt.v;
}
/* Las rayas de los golpes en la nota del editor, con su curva. */
function notaRatDibujar(nodo, nt) {
  const r = notaRat(nt);
  ratDibujar(nodo, r);
  const v = nodo.querySelector('.rat'); if (!v) return;
  const pos = notaGolpesPos(nt, r);
  [...v.children].forEach((i, j) => { i.style.flex = pos ? String(pos[j + 1] - pos[j]) : ''; });
}
/* <</OPERADORES_NOTA>> */

/* ----------------------------------------------------------------------------
   PROBABILIDAD Y CONDICIONES DE UNA NOTA (20-nov-2026), como los trig
   conditions de Elektron. `nt.pr` es el tanto por ciento (sin él, cien) y
   `nt.c` la condición, sobre la VUELTA del clip —la del bucle en el arreglo,
   la del lanzamiento en el Lanzador; la primera es la 0—:
     '1'   sólo en la primera vuelta        '!1'   en todas menos la primera
     'A:B' en la vuelta A de cada B         'pre'  si la anterior sonó
     '!pre' si la anterior NO sonó
   «La anterior» es, como en el aparato, la última nota CONDICIONADA —con
   condición o con probabilidad— antes de ésta, por orden de tiempo en el clip;
   la de la primera es la última de la vuelta de antes, y en la primera vuelta
   no hay (no sonó). Con condición y probabilidad, tienen que pasar las dos.
   El azar es un HASH del clip, la nota y la vuelta, no `Math.random()`: la
   misma vuelta decide siempre lo mismo, así que un render es lo que se oye.
   ---------------------------------------------------------------------------- */
const notaCondicionada = nt => !!(nt.c || (nt.pr != null && nt.pr < 100));
function notaAzar(cl, nt, vuelta, sal) {
  const t = (cl.id || '') + '|' + (+nt.s).toFixed(6) + '|' + nt.p + '|' + vuelta + (sal ? '|' + sal : '');
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/* Una nota sin `pre`: su condición y su probabilidad. */
function notaPasaSola(cl, nt, vuelta) {
  const c = nt.c || '';
  if (c === '1' && vuelta !== 0) return false;
  if (c === '!1' && vuelta === 0) return false;
  if (c === 'fill' && !RELLENO.on) return false;   // Con relleno / Sin relleno (OPERADORES DE NOTA)
  if (c === '!fill' && RELLENO.on) return false;
  const m = /^(\d+):(\d+)$/.exec(c);
  if (m && vuelta % +m[2] !== +m[1] - 1) return false;
  return !(nt.pr != null && nt.pr < 100) || notaAzar(cl, nt, vuelta) * 100 < nt.pr;
}
/* Si suena `nt` en la vuelta `vuelta`. Con `pre`/`!pre` se retrocede —sin
   recursión— hasta la primera nota condicionada que no dependa de otra, o
   hasta el principio, y se vuelve hacia delante. */
function notaSuena(cl, nt, vuelta) {
  if (nt.mu) return false;                     // callada (Mute + paso en el Push, o el menú del editor)
  if (!notaCondicionada(nt)) return true;
  const c0 = nt.c || '';
  if (c0 !== 'pre' && c0 !== '!pre') return notaPasaSola(cl, nt, vuelta);
  const lista = (cl.notes || []).filter(notaCondicionada).sort((a, b) => a.s - b.s || a.p - b.p);
  let k = lista.indexOf(nt), v = vuelta, prev = false;
  const pila = [];
  while (true) {
    const x = lista[k], c = x.c || '';
    if (pila.length && c !== 'pre' && c !== '!pre') { prev = notaPasaSola(cl, x, v); break; }
    pila.push([x, v]);
    if (k > 0) k--;
    else if (v > 0) { v--; k = lista.length - 1; }
    else { prev = false; break; }
  }
  for (let i = pila.length - 1; i >= 0; i--) {
    const [x, vx] = pila[i], c = x.c || '';
    prev = (c === 'pre' ? prev : !prev) && (!(x.pr != null && x.pr < 100) || notaAzar(cl, x, vx) * 100 < x.pr);
  }
  return prev;
}

})(); // ── fin de los nombres propios
