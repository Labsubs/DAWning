/* ============================================================================
   Carril de tomas · comping
   Rehecho el 8-dic-2026, pedido por Lord Labsubs: «no quedaba claro cómo
   aparecían las múltiples tomas y la edición para conformar la pista final».
   El modelo es el de Bitwig —las tomas viven DENTRO del clip— y los gestos,
   los de Live y Logic: cada fila enseña su toma con la onda o las notas, lo
   que suena va a todo color y lo demás atenuado, se arrastra sobre una fila
   para elegir ese tramo (un gesto, el Quick Swipe de Logic), se arrastran las
   juntas, ⌥↑/↓ cambia de toma y el altavoz de cada fila la deja escuchar.

   `c.tomas` es la lista de tomas y `c.toma` la que suena; lo que suena sigue
   en los campos de siempre —`bufId`, `offset`, `notes`—, así que el
   planificador, la onda y el guardado no saben que hay tomas. Un GRUPO de
   tomas (`c.grupoTomas`) es el montaje: los trozos del mismo material, cada
   uno con una toma, y todos en el mismo grupo de clips (`c.grupo`).

   EL SITIO, lo que fallaba hasta el 8-dic-2026: el trozo de en medio de un
   compás no suena el principio de su toma sino SU sitio de ella. En el audio
   lo dice la lectura —`offset` menos el de su toma—, que ya mueven partir,
   recortar y el flux; en el MIDI, `c.tomaD`, en pulsos desde el principio de
   la toma. `c.tomasL` es lo que mide una toma (desde ese día se apunta al
   grabar; en los proyectos de antes sale de los trozos). Una toma puede
   cubrir sólo un tramo, `tk.desde`/`tk.hasta` en pulsos de la toma: es lo
   que deja grabar encima de una parte del montaje.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { trozosDeTomas, carrilTomasDe, unirTrozos, tomaEnTramo, ponerToma, moverJunta, tomaSiguiente, tomaEscuchada, tomaEscuchar, cabeceraTomas, tomasAlGrabar, dibujarRejillaArr, renderLanes });
Object.defineProperties(globalThis, { tomaOrigen: { get: () => tomaOrigen, enumerable: true, configurable: true }, ARR_GRID_MIN: { get: () => ARR_GRID_MIN, enumerable: true, configurable: true } });
/* Dónde empieza el trozo dentro de su toma, en pulsos. */
function tomaDesdeTrozo(t, c) {
  if (!clipsDeAudio(t)) return c.tomaD || 0;
  const tk = c.tomas && c.tomas[c.toma || 0];
  const d = (c.offset || 0) - ((tk && tk.offset) || 0);
  if (Math.abs(d) < 1e-9) return 0;
  if (c.warp) return d * (c.clipBpm || P.bpm || 120) / 60;
  return c.start - tempoS2B(tempoB2S(c.start) - d);
}
/* Dónde cae en el arreglo el principio de las tomas. */
const tomaOrigen = (t, c) => c.start - tomaDesdeTrozo(t, c);
/* Segundos de fuente entre `a` y `b`, en pulsos de toma desde el origen `o`. */
function tomaSeg(c, o, a, b) {
  if (c.warp) return (b - a) * 60 / (c.clipBpm || P.bpm || 120);
  return tempoB2S(o + b) - tempoB2S(o + a);
}
/* Los trozos de un montaje. Una copia del clip —duplicar, pegar, ⌥ y
   arrastrar— lleva el mismo `grupoTomas` en otro sitio: es OTRO montaje, y se
   separa por su origen. Con `o`, el del origen más cercano. */
function trozosDeTomas(t, g, o) {
  const xs = (t.clips || []).filter(c => (c.grupoTomas || c.id) === g && c.tomas && c.tomas.length);
  if (xs.length < 2) return xs;
  const os = xs.map(c => tomaOrigen(t, c));
  let k = 0;
  if (o != null) os.forEach((x, i) => { if (Math.abs(x - o) < Math.abs(os[k] - o)) k = i; });
  return xs.filter((c, i) => Math.abs(os[i] - os[k]) < 1e-3);
}
/* Lo que mide una toma, en pulsos. */
function tomasLargo(t, xs) {
  const c = xs[0];
  if (c.tomasL) return c.tomasL;
  const o = tomaOrigen(t, c);
  return Math.max(...xs.map(x => x.start + x.len)) - o;
}
/* El tramo que cubre una toma, en pulsos de toma. */
const tomaTramo = (tk, L) => [Math.max(0, tk.desde || 0), tk.hasta != null ? Math.min(L, tk.hasta) : L];
/* El montaje del carril abierto. `V.tomasO` es su origen, y se pone al día:
   mover el montaje entero lo cambia. */
function clipsDelGrupoTomas(t) {
  if (!V.tomas) return [];
  const xs = trozosDeTomas(t, V.tomas, V.tomasO);
  if (xs.length) V.tomasO = tomaOrigen(t, xs[0]);
  return xs;
}
/* Abre (o cierra, si ya lo está) el carril de tomas del clip `c`. */
function carrilTomasDe(t, c, abrir) {
  const g = c.grupoTomas || c.id;
  if (!abrir && V.tomas === g && Math.abs((V.tomasO || 0) - tomaOrigen(t, c)) < 1e-3) V.tomas = null;
  else { V.tomas = g; V.tomasO = tomaOrigen(t, c); }
  renderAll();
}

/* Pone la toma `i` al trozo `c` SIN moverlo de su sitio. */
function tomaEnTrozo(t, c, i) {
  if (!c.tomas || !c.tomas[i]) return false;
  const tk = c.tomas[i];
  if (clipsDeAudio(t)) {
    const tk0 = c.tomas[c.toma || 0], off0 = c.offset || 0, d = off0 - ((tk0 && tk0.offset) || 0);
    aplicarToma(c, i);
    if (tk.bufId != null && !('warp' in tk)) {
      c.offset = (tk.offset || 0) + d;
      if (c.marks) { const dd = c.offset - off0; c.marks = c.marks.map(m => Object.assign({}, m, { s: +(m.s + dd).toFixed(9) })); }
    }
    return true;
  }
  c.toma = i;
  const D = c.tomaD || 0;
  /* Entero y en bucle, como sale de grabar: las notas de la toma tal cual. */
  if (!D && c.loop && !(c.loopA > 1e-9) && !c.ini) { c.notes = JSON.parse(JSON.stringify(tk.notes || [])); return true; }
  const L = c.tomasL || 0, ns = [];
  const k0 = L ? Math.floor(D / L) : 0, k1 = L ? Math.floor((D + c.len - 1e-9) / L) : 0;
  for (let k = k0; k <= k1; k++) (tk.notes || []).forEach(n => {
    const s = n.s + k * L - D;
    if (s < -1e-9 || s >= c.len - 1e-9) return;
    ns.push(Object.assign({}, n, { s: +Math.max(0, s).toFixed(9), l: Math.min(n.l, c.len - s) }));
  });
  c.notes = ns;
  return true;
}
/* Parte un clip por el rango y devuelve el trozo que queda dentro */
function trozoEnRango(t, c, a, b) {
  let medio = c;
  if (a > c.start + 1e-6 && a < c.start + c.len - 1e-6) medio = splitClip(t, c, a) || c;
  if (b > medio.start + 1e-6 && b < medio.start + medio.len - 1e-6) splitClip(t, medio, b);
  return medio;
}
/* Un trozo nuevo del montaje en [a, b), con la toma `i`: para los huecos. */
function trozoNuevo(t, c0, o, i, a, b) {
  const m = JSON.parse(JSON.stringify(c0));
  m.id = uid('c'); m.start = a; m.len = b - a; m.fin = 0; m.fout = 0; m.mute = false;
  delete m.finA; delete m.foutA; delete m.curvaE; delete m.curvaS; delete m.ini; delete m.marks;
  m.loop = false; m.loopA = 0; m.loopLen = m.len; m.toma = i;
  if (clipsDeAudio(t)) {
    const tk = m.tomas[i];
    m.bufId = tk.bufId; m.offset = (tk.offset || 0) + tomaSeg(c0, o, 0, a - o);
  } else { m.tomaD = a - o; tomaEnTrozo(t, m, i); }
  m.name = nombreToma(m, i);
  return m;
}
/* Junta los trozos seguidos de la misma toma: elegir la Pasada 2 a pedazos
   no deja diez clips. */
function unirTrozos(t, g, o) {
  const ys = trozosDeTomas(t, g, o).sort((p, q) => p.start - q.start);
  const audio = clipsDeAudio(t);
  for (let k = 0; k < ys.length - 1; k++) {
    const x = ys[k], y = ys[k + 1];
    if (Math.abs(x.start + x.len - y.start) > 1e-6 || (x.toma || 0) !== (y.toma || 0)) continue;
    if (x.loop || y.loop || !!x.mute !== !!y.mute || (x.gain || 0) !== (y.gain || 0) || !!x.warp !== !!y.warp
      || (x.transpose || 0) !== (y.transpose || 0) || x.marks || y.marks) continue;
    if (Math.abs(tomaDesdeTrozo(t, x) + x.len - tomaDesdeTrozo(t, y)) > 1e-4) continue;
    x.len += y.len; x.fout = y.fout || 0;
    if (y.foutA) x.foutA = 1; else delete x.foutA;
    CRUCES.escribe(x, 'fout', y.curvaS | 0);
    if (!audio) { x.loopLen = x.len; tomaEnTrozo(t, x, x.toma || 0); }
    if (V.sel.has(y.id)) { V.sel.delete(y.id); V.sel.add(x.id); if (V.selClipId === y.id) V.selClipId = x.id; }
    t.clips.splice(t.clips.indexOf(y), 1);
    ys.splice(k + 1, 1); k--;
  }
}
/* LA PIEZA DEL COMPING: la toma `i` en [a, b) del montaje `xs`. Parte por los
   bordes, rellena los huecos que no cubre ningún trozo y junta lo que quede
   seguido. Devuelve cuántos trozos ha tocado (0: la toma no tiene nada ahí). */
function tomaEnTramo(t, xs, i, a, b) {
  const c0 = xs[0], L = tomasLargo(t, xs), o = tomaOrigen(t, c0);
  const g = c0.grupoTomas || c0.id;
  const [ta, tb] = tomaTramo(c0.tomas[i], L);
  a = Math.max(a, o + ta); b = Math.min(b, o + tb);
  if (b - a < 1e-6) return 0;
  let n = 0;
  xs.slice().forEach(c => {
    if (c.start >= b - 1e-6 || c.start + c.len <= a + 1e-6) return;
    const m = trozoEnRango(t, c, Math.max(a, c.start), Math.min(b, c.start + c.len));
    tomaEnTrozo(t, m, i); m.name = nombreToma(m, i); n++;
  });
  const ys = trozosDeTomas(t, g, o).sort((p, q) => p.start - q.start);
  const huecos = [];
  let x = a;
  ys.forEach(c => {
    if (c.start > x + 1e-6 && c.start < b - 1e-6) huecos.push([x, Math.min(c.start, b)]);
    x = Math.max(x, c.start + c.len);
  });
  if (x < b - 1e-6) huecos.push([x, b]);
  huecos.forEach(([ha, hb]) => { t.clips.push(trozoNuevo(t, c0, o, i, ha, hb)); n++; });
  unirTrozos(t, g, o);
  const zs = trozosDeTomas(t, g, o);
  /* Cada trozo se llama como su toma: así se lee el montaje en el arreglo. */
  zs.forEach(c => { c.name = nombreToma(c, c.toma || 0); });
  if (zs.length > 1) { const grp = zs.find(c => c.grupo) ? zs.find(c => c.grupo).grupo : uid('g'); zs.forEach(c => { c.grupo = grp; }); }
  return n;
}
/* Desde el carril o el menú: la toma `i` en [a, b) o, sin tramo, en el rango
   marcado (si toca el montaje) o en el trozo `c` entero. */
function ponerToma(t, c, i, a, b) {
  const g = c.grupoTomas || c.id, o = tomaOrigen(t, c), xs = trozosDeTomas(t, g, o);
  if (!xs.length) return;
  if (a == null) {
    const R = V.rango, ini = Math.min(...xs.map(x => x.start)), fin = Math.max(...xs.map(x => x.start + x.len));
    if (R && R.pistas.includes(P.tracks.indexOf(t)) && R.b > ini + 1e-6 && R.a < fin - 1e-6) { a = R.a; b = R.b; }
    else { a = c.start; b = c.start + c.len; }
  }
  H.push();
  const n = tomaEnTramo(t, xs, i, a, b);
  if (!n) toast(T('Esa toma no tiene nada en ese tramo'));
  if (V.autoFade) autoFades(t);
  tomaEscuchaFin(true);
  clipsTocados(trozosDeTomas(t, g, o).map(x => x.id), [t]);
}
/* La junta entre dos trozos seguidos, a `j`. */
function moverJunta(t, L, R, j) {
  const d = j - R.start;
  if (Math.abs(d) < 1e-9) return;
  const audio = clipsDeAudio(t);
  L.len = j - L.start;
  R.start = j; R.len -= d;
  if (audio) correrContenido(R, d, j - d);
  else {
    L.loopLen = L.len; R.loopLen = R.len; R.tomaD = (R.tomaD || 0) + d;
    tomaEnTrozo(t, L, L.toma || 0); tomaEnTrozo(t, R, R.toma || 0);
  }
}
/* ⌥↑/⌥↓: la toma siguiente o la anterior en lo seleccionado —el rango marcado
   o los trozos elegidos—. Como ⌘↑/↓ en Live. */
function tomaSiguiente(dir) {
  const hechos = [];
  const R = V.rango;
  if (R && R.b - R.a > 1e-6) {
    R.pistas.forEach(ti => {
      const t = P.tracks[ti]; if (!t) return;
      const c = (t.clips || []).find(x => x.tomas && x.tomas.length > 1 && x.start < R.b - 1e-6 && x.start + x.len > R.a + 1e-6);
      if (c) hechos.push({ t, c, a: R.a, b: R.b });
    });
  } else selectedClips().forEach(({ c, t }) => { if (c.tomas && c.tomas.length > 1) hechos.push({ t, c, a: c.start, b: c.start + c.len }); });
  if (!hechos.length) { toast(T('Elige un clip con tomas, o marca un tramo encima')); return; }
  H.push();
  const pistas = new Set();
  hechos.forEach(({ t, c, a, b }) => {
    const n = c.tomas.length, g = c.grupoTomas || c.id, o = tomaOrigen(t, c), xs = trozosDeTomas(t, g, o), L = tomasLargo(t, xs);
    let i = c.toma || 0;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      const [ta, tb] = tomaTramo(c.tomas[i], L);
      if (o + tb > a + 1e-6 && o + ta < b - 1e-6) break;
    }
    tomaEnTramo(t, xs, i, a, b);
    toast(nombreToma(c, i));
    if (V.autoFade) autoFades(t);
    pistas.add(t);
  });
  tomaEscuchaFin(true);
  clipsTocados(null, [...pistas]);
}

/* ---- ESCUCHAR UNA TOMA (el altavoz de cada fila; Live lo llama Audition) ----
   Mientras está puesto, el montaje entero suena con esa toma, sin tocar el
   proyecto: el planificador pide cada clip a `tomaEscuchada` y le llega una
   copia con la toma cambiada. Exportar no lo ve (es sólo del motor en vivo),
   y cualquier cambio en el montaje lo quita. */
function tomaEscuchada(t, cl) {
  const z = V.tomaEscucha;
  if (!z || (cl.grupoTomas || cl.id) !== z.g || !cl.tomas || !cl.tomas[z.i] || (cl.toma || 0) === z.i) return cl;
  if (Math.abs(tomaOrigen(t, cl) - z.o) > 1e-3) return cl;
  const L = cl.tomasL || z.L, [ta, tb] = tomaTramo(cl.tomas[z.i], L), D = tomaDesdeTrozo(t, cl);
  const x = Object.assign({}, cl);
  if (D + cl.len <= ta + 1e-6 || D >= tb - 1e-6) { x.mute = true; return x; }
  tomaEnTrozo(t, x, z.i);
  return x;
}
function tomaEscuchar(t, xs, i) {
  const c0 = xs[0], g = c0.grupoTomas || c0.id, o = tomaOrigen(t, c0);
  const z = V.tomaEscucha;
  V.tomaEscucha = z && z.g === g && z.i === i ? null : { g, i, o, L: tomasLargo(t, xs) };
  if (E && E.playing) E.repicarClips(xs.map(x => x.id), [t]);
  renderAll();
}
function tomaEscuchaFin(callado) {
  if (!V.tomaEscucha) return;
  V.tomaEscucha = null;
  if (E && E.playing) E.repicarClips(null, null);
  if (!callado) renderAll();
}

/* ---- EL CARRIL ----
   Una fila por toma, debajo de la pista. Cada fila pinta su toma entera como
   un clip fantasma: atenuada, y a todo color donde suena. Las juntas entre
   trozos atraviesan el carril y se arrastran. */
const TOMA_ONDAS = new Map();      // firma → lienzo con la onda de una toma
function tomaOnda(t, c0, tk, o, L, ta, tb, xa, xb, h) {
  const audio = clipsDeAudio(t);
  const gx0 = (o + ta) * V.ppb, gw = (tb - ta) * V.ppb;
  const x0 = Math.max(0, xa - gx0), ww = Math.min(gw, xb - gx0) - x0;
  if (ww < 1) return null;
  const firma = [audio ? tk.bufId : JSON.stringify(tk.notes || []).length + ':' + (tk.notes || []).length, tk.offset || 0, ta, tb,
    Math.round(gw), Math.round(x0), Math.round(ww), h, audio ? (PEAKS.get(tk.bufId) || {}).v || 0 : 0,
    TEMA_ACTUAL, ONDA_ACTUAL, c0.gain || 0, c0.warp ? 1 : 0, c0.clipBpm || 0, tempoFirma(P.tempo), P.bpm || 0, tk.id].join('|');
  let cv = TOMA_ONDAS.get(firma);
  if (cv) return { cv, x: gx0 + x0, w: ww };
  cv = document.createElement('canvas');
  const gh = Object.assign({}, c0, { start: o + ta, len: tb - ta, loop: false, loopA: 0, fin: 0, fout: 0, mute: false });
  delete gh.ini; delete gh.marks;
  if (audio) { gh.bufId = tk.bufId; gh.offset = (tk.offset || 0) + tomaSeg(c0, o, 0, ta); drawClipWave(cv, gh, gw, h, t, { x0, ww }); }
  else {
    gh.notes = (tk.notes || []).filter(n => n.s >= ta - 1e-9 && n.s < tb).map(n => Object.assign({}, n, { s: n.s - ta }));
    drawMidiClip(cv, gh, gw, h, t, { x0, ww });
  }
  if (TOMA_ONDAS.size > 64) TOMA_ONDAS.clear();
  TOMA_ONDAS.set(firma, cv);
  return { cv, x: gx0 + x0, w: ww };
}
/* Las filas en la cabecera de la pista, como los carriles de toma de Live:
   el nombre de cada toma y su altavoz; en la primera, cerrar el carril. */
function cabeceraTomas(d, t) {
  const n = filasDeTomas(t); if (!n) return;
  const xs = clipsDelGrupoTomas(t); if (!xs.length) return;
  const c0 = xs[0], z = V.tomaEscucha, g = c0.grupoTomas || c0.id;
  const caja = el('div', 'thtomas');
  caja.style.top = (TH_BASE(t) + (t.autoView ? AUTO_H : 0)) + 'px';
  caja.style.height = n * TOMA_H + 'px';
  for (let f = 0; f < n; f++) {
    const tk = c0.tomas[f];
    const oye = !!(z && z.g === g && z.i === f);
    const fila = el('div', 'thtoma' + (oye ? ' oye' : '') + (xs.some(c => (c.toma || 0) === f) ? ' usa' : ''));
    fila.style.top = f * TOMA_H + 'px'; fila.style.height = (TOMA_H - 1) + 'px';
    const oir = el('button', 'toir' + (oye ? ' on' : ''));
    oir.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 4.2h2.4L6.6 1.5v9L3.4 7.8H1z" fill="currentColor"/><path d="M8.3 3.6a3.3 3.3 0 0 1 0 4.8M9.9 2.2a5.3 5.3 0 0 1 0 7.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>';
    oir.setAttribute('aria-label', T('Escuchar'));
    oir.title = T('Escuchar esta toma en todo el montaje (otra vez, vuelve al montaje)');
    oir.onclick = e => { e.stopPropagation(); tomaEscuchar(t, xs, f); };
    fila.appendChild(oir);
    fila.appendChild(el('span', 'tnom', tk ? nombreToma(c0, f) : ''));
    if (f === 0) {
      const cerrar = el('button', 'tcerrar', '✕');
      cerrar.title = T('Cerrar el carril de tomas');
      cerrar.onclick = e => { e.stopPropagation(); tomaEscuchaFin(true); V.tomas = null; renderAll(); };
      fila.appendChild(cerrar);
    }
    caja.appendChild(fila);
  }
  d.appendChild(caja);
}
function construirCarrilTomas(lanes, t, top, nFilas) {
  const xs = clipsDelGrupoTomas(t);
  if (!xs.length) return;
  const c0 = xs[0], o = tomaOrigen(t, c0), L = tomasLargo(t, xs);
  const orden = xs.slice().sort((p, q) => p.start - q.start);
  const box = el('div', 'tomalane');
  box.style.top = top + 'px';
  box.style.height = nFilas * TOMA_H + 'px';
  lanes.appendChild(box);
  const wrap = $('#lanesWrap'), vx = wrap ? wrap.scrollLeft : 0, vw = (wrap && wrap.clientWidth) || 1200;
  /* Lo que se ve, con un ancho de pantalla a cada lado: `renderLanes` vuelve
     a pasar cuando el desplazamiento recorre medio. */
  const xa = Math.max(o * V.ppb, vx - vw), xb = Math.min((o + L) * V.ppb, vx + 2 * vw);
  const col = colClip(t, c0), z = V.tomaEscucha;
  const bDe = ev => (ev.clientX - lanes.getBoundingClientRect().left) / V.ppb;
  const hF = TOMA_H - 1;
  for (let f = 0; f < nFilas; f++) {
    const tk = c0.tomas[f];
    const oye = !!(z && z.g === (c0.grupoTomas || c0.id) && z.i === f);
    const fila = el('div', 'tfila' + (oye ? ' oye' : ''));
    fila.style.top = f * TOMA_H + 'px';
    fila.style.height = hF + 'px';
    box.appendChild(fila);
    if (tk && xb > xa) {
      const [ta, tb] = tomaTramo(tk, L);
      const cv = el('canvas', 'tcv');
      cv.style.left = xa + 'px'; cv.style.width = (xb - xa) + 'px'; cv.style.height = hF + 'px';
      fila.appendChild(cv);
      const { g } = ajustarCanvas(cv, xb - xa, hF);
      const px = b => b * V.ppb - xa;
      const pa = Math.max(0, px(o + ta)), pb = Math.min(xb - xa, px(o + tb));
      const suyos = xs.filter(c => (c.toma || 0) === f).map(c => [Math.max(pa, px(c.start)), Math.min(pb, px(c.start + c.len))]).filter(r => r[1] > r[0]);
      if (pb > pa) {
        g.fillStyle = col;
        g.globalAlpha = .22; g.fillRect(pa, 1, pb - pa, hF - 2);
        g.globalAlpha = .92; suyos.forEach(([a, b]) => g.fillRect(a, 1, b - a, hF - 2));
        const on = tomaOnda(t, c0, tk, o, L, ta, tb, xa, xb, hF - 2);
        if (on) {
          g.globalAlpha = .4; g.drawImage(on.cv, on.x - xa, 1, on.w, hF - 2);
          g.globalAlpha = 1;
          suyos.forEach(([a, b]) => { g.save(); g.beginPath(); g.rect(a, 0, b - a, hF); g.clip(); g.drawImage(on.cv, on.x - xa, 1, on.w, hF - 2); g.restore(); });
        }
        g.globalAlpha = 1;
      }
    }
    if (!tk) continue;
    fila.title = T('Clic: esta toma en el trozo · arrastrar: esta toma en ese tramo · ⌥↑/↓ cambia de toma');
    fila.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const b0 = bDe(e);
      const marca = el('div', 'tbarr');
      let a1 = b0, z1 = b0;
      arrastre(e, {
        umbral: 4,
        onMove: (ev, movido) => {
          if (!movido) return;
          const b1 = bDe(ev);
          a1 = snap(Math.min(b0, b1)); z1 = snap(Math.max(b0, b1));
          if (z1 - a1 < 1e-6) { a1 = Math.min(b0, b1); z1 = Math.max(b0, b1); }
          if (!marca.isConnected) fila.appendChild(marca);
          marca.style.left = a1 * V.ppb + 'px'; marca.style.width = Math.max(1, (z1 - a1) * V.ppb) + 'px';
        },
        onEnd: (ev, movido) => {
          marca.remove();
          const ys = trozosDeTomas(t, c0.grupoTomas || c0.id, o);
          if (movido && z1 - a1 > 1e-6) { ponerToma(t, c0, f, a1, z1); return; }
          /* Un clic: el trozo de debajo entero (o el rango marcado, si lo hay).
             En un hueco, el hueco entero. */
          const c = ys.find(x => b0 >= x.start - 1e-9 && b0 < x.start + x.len);
          if (c) { ponerToma(t, c, f); return; }
          let ha = o, hb = o + L;
          ys.forEach(x => { if (x.start + x.len <= b0 + 1e-9) ha = Math.max(ha, x.start + x.len); if (x.start > b0) hb = Math.min(hb, x.start); });
          ponerToma(t, c0, f, ha, hb);
        }
      });
    };
  }
  /* Las juntas: entre dos trozos seguidos, de arriba abajo del carril. */
  for (let k = 0; k < orden.length - 1; k++) {
    const Lc = orden[k], Rc = orden[k + 1];
    if (Math.abs(Lc.start + Lc.len - Rc.start) > 1e-6) continue;
    const j = el('div', 'tjunta');
    j.style.left = (Rc.start * V.ppb - 3) + 'px';
    j.title = T('Arrastra para mover la junta entre las dos tomas');
    j.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const tkL = tomaTramo(Lc.tomas[Lc.toma || 0], L), tkR = tomaTramo(Rc.tomas[Rc.toma || 0], L);
      const minL = Math.max(1 / 64, Math.min(V.snap || 0.25, 0.25));
      const jMin = Math.max(Lc.start + minL, o + tkR[0]), jMax = Math.min(Rc.start + Rc.len - minL, o + tkL[1]);
      let hecho = false;
      arrastre(e, {
        umbral: 2,
        onMove: (ev, movido) => {
          if (!movido) return;
          const jj = clamp(snap(bDe(ev)), jMin, jMax);
          if (Math.abs(jj - Rc.start) < 1e-9) return;
          if (!hecho) { H.push(); hecho = true; tomaEscuchaFin(true); }
          moverJunta(t, Lc, Rc, jj);
          if (V.autoFade) autoFades(t);
          invalidar('lanes');
        },
        onEnd: () => {
          if (!hecho) return;
          unirTrozos(t, c0.grupoTomas || c0.id, o);
          if (V.autoFade) autoFades(t);
          clipsTocados(null, [t]);
          toast(fmtPos(Rc.start));
        }
      });
    };
    box.appendChild(j);
  }
}

/* ---- GRABAR ENCIMA SUMA TOMAS ----
   Como en Live, Logic y Bitwig: lo que se graba encima de un montaje —o, en
   audio, encima de un clip corriente, que pasa a ser su Toma 1— entra en él
   como tomas nuevas, y la última suena en su tramo. Hasta el 8-dic-2026 se
   apilaba otro clip y sonaban los dos. Devuelve el primer trozo del montaje, o
   null si lo grabado va suelto, como siempre: debajo hay varias cosas, o un
   clip MIDI corriente (encima de uno así, el MIDI se suma como hasta ahora),
   o un clip con flux o con marcadores. */
function tomasCada(xs, fn) { xs.forEach(c => c.tomas.forEach((tk, i) => fn(tk, i, c))); }
function tomasAlGrabar(t, nv) {
  const audio = clipsDeAudio(t);
  const a = nv.start, b = nv.start + nv.len;
  const bajo = t.clips.filter(c => c !== nv && !c.mute && c.start < b - 1e-6 && c.start + c.len > a + 1e-6);
  if (!bajo.length || (audio && nv.warp)) return null;
  let xs;
  const conT = bajo.find(c => c.tomas && c.tomas.length);
  if (conT) {
    xs = trozosDeTomas(t, conT.grupoTomas || conT.id, tomaOrigen(t, conT));
    if (bajo.some(x => !xs.includes(x))) return null;
    if (audio && xs.some(x => x.warp || x.marks)) return null;
  } else {
    const c = bajo[0];
    if (!audio || bajo.length !== 1 || c.bufId == null || c.loop || c.warp || c.marks || c.grupo) return null;
    c.tomas = [{ id: uid('k'), nom: T('Toma') + ' 1', bufId: c.bufId, offset: c.offset || 0 }];
    c.toma = 0; c.grupoTomas = c.id; c.tomasL = c.len;
    xs = [c];
  }
  const c0 = xs[0];
  let o = tomaOrigen(t, c0), L = tomasLargo(t, xs);
  /* Lo grabado empieza antes del montaje: el origen se adelanta y las tomas
     de antes empiezan más tarde dentro de él. */
  if (a < o - 1e-6) {
    const d = o - a, ds = audio ? tomaSeg(c0, a, 0, d) : 0;
    tomasCada(xs, tk => {
      tk.hasta = (tk.hasta != null ? tk.hasta : L) + d; tk.desde = (tk.desde || 0) + d;
      if (audio) tk.offset = (tk.offset || 0) - ds;
      else tk.notes = (tk.notes || []).map(n => Object.assign({}, n, { s: +(n.s + d).toFixed(9) }));
    });
    if (!audio) xs.forEach(c => { c.tomaD = (c.tomaD || 0) + d; });
    o = a; L += d;
  }
  if (b > o + L + 1e-6) { tomasCada(xs, tk => { if (tk.hasta == null) tk.hasta = L; }); L = b - o; }
  xs.forEach(c => { c.tomasL = L; });
  /* Las tomas nuevas, en pulsos y segundos del montaje. */
  const n0 = c0.tomas.length, desde = a - o, hasta = b - o;
  const nuevas = [];
  const sOA = audio ? tomaSeg(c0, o, 0, desde) : 0;
  const pasadas = nv.tomas && nv.tomas.length ? nv.tomas : [audio ? { bufId: nv.bufId, offset: nv.offset || 0 } : { notes: nv.notes || [] }];
  pasadas.forEach((p, k) => {
    const nom = (nv.tomas && nv.tomas.length ? T('Pasada') : T('Toma')) + ' ' + (n0 + k + 1);
    const tk = { id: uid('k'), nom, desde, hasta, bufId: audio ? p.bufId : null, offset: audio ? (p.offset || 0) - sOA : 0,
      notes: audio ? null : (p.notes || []).map(n => Object.assign({}, n, { s: +(n.s + desde).toFixed(9) })) };
    nuevas.push(tk);
  });
  xs.forEach(c => { nuevas.forEach(tk => c.tomas.push(JSON.parse(JSON.stringify(tk)))); });
  tomaEnTramo(t, trozosDeTomas(t, c0.grupoTomas || c0.id, o), c0.tomas.length - 1, a, b);
  return trozosDeTomas(t, c0.grupoTomas || c0.id, o)[0] || c0;
}

/* ---- rejilla del arreglo ----------------------------------------------
   La pidió Lord Labsubs el 14-sep-2026. El arreglo era la única vista con
   tiempo que no la tenía: la regla numera los compases arriba y abajo no había
   nada, así que colocar un clip a ojo entre dos compases no se podía.

   Tres capas —subdivisión, pulso y compás—, la misma escala y los mismos
   umbrales que la rejilla del editor de audio, y por el mismo motivo: una capa
   sólo se dibuja si sus líneas quedan a más de siete píxeles; por debajo es
   una trama, no una rejilla. Al alejar, el compás se agrupa ×2, ×4… en vez de
   desaparecer, que es lo que ya hace la regla con los números.

   Quién manda en el ancho: el selector **Rejilla** de la barra superior, el
   mismo que cuadra los arrastres. Hasta ahora sólo se notaba al soltar un clip;
   ahora además se ve. En «Off» no hay subdivisión —tampoco hay ajuste— pero
   siguen el compás y el pulso, exactamente como en el editor de audio.

   La métrica puede cambiar a lo largo del proyecto, así que no se avanza a paso
   fijo: se recorre compás a compás con `sigEn()`, igual que `renderRuler()`. */
const ARR_GRID_MIN = 7;
const ARR_GRID_ALFA = [0.10, 0.30, 0.52];   // subdivisión · pulso · compás
function dibujarRejillaArr() {
  const wrap = $('#lanesWrap'), lanes = $('#lanes');
  if (!wrap || !lanes) return;
  let cv = lanes._rej;
  if (!cv || !cv.isConnected) {
    cv = document.createElement('canvas'); cv.id = 'rejArr';
    lanes.insertBefore(cv, lanes.firstChild); lanes._rej = cv;
  }
  const sx = wrap.scrollLeft, sy = wrap.scrollTop;
  /* El lienzo no puede sobresalir de `#lanes`: es hijo suyo y está posicionado,
     así que lo que asome por la derecha cuenta como desbordamiento y le crea
     scroll al contenedor. Con un proyecto más corto que la ventana, eso era
     una barra de desplazamiento que no llevaba a ninguna parte. */
  const w = Math.max(0, Math.min(wrap.clientWidth, lanes.clientWidth - sx));
  const h = Math.max(0, Math.min(wrap.clientHeight, lanes.clientHeight - sy));
  const W2 = Math.round(w * devicePixelRatio), H2 = Math.round(h * devicePixelRatio);
  if (cv.width !== W2 || cv.height !== H2) {
    cv.width = W2; cv.height = H2;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
  }
  cv.style.transform = `translate(${sx}px,${sy}px)`;
  if (!w || !h) return;
  const g = cv.getContext('2d');
  g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);

  const ppb = V.ppb, b0 = sx / ppb, b1 = b0 + w / ppb;
  g.strokeStyle = TEMA.n7;
  const linea = (b, alfa) => {
    const x = Math.round(b * ppb - sx) + .5;
    if (x < -1 || x > w + 1) return;
    g.globalAlpha = alfa;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
  };

  const sub = V.snap;
  const verSub = sub > 0 && sub < 1 && sub * ppb >= ARR_GRID_MIN;
  const verPulso = ppb >= ARR_GRID_MIN;

  const r0 = barraEn(b0);
  let bb = r0.b0 + Math.floor((b0 - r0.b0) / r0.n) * r0.n;
  let nBar = r0.bar, salta = 1;
  /* 56 px, el mismo umbral que `renderRuler()` usa para numerar. Deliberado:
     así la raya de compás y el número de compás aparecen y se agrupan a la
     vez —×2, ×4, ×8…—, y no hay rayas gruesas sin número ni números sin raya.
     Si alguna vez cambia uno, tiene que cambiar el otro. */
  { const sg = sigEn(b0); while (sg.n * ppb * salta < 56) salta *= 2; }
  let guard = 0;
  while (bb < b1 && guard++ < 1e6) {
    const sg = sigEn(bb), fin = bb + sg.n;
    if (nBar % salta === 0) linea(bb, ARR_GRID_ALFA[2]);
    if (verPulso) for (let k = 1; k < sg.n; k++) linea(bb + k, ARR_GRID_ALFA[1]);
    if (verSub) for (let t = sub; t < sg.n - 1e-9; t += sub) {
      if (Math.abs(t - Math.round(t)) < 1e-9) continue;   // ése ya lo puso el pulso
      linea(bb + t, ARR_GRID_ALFA[0]);
    }
    const cambio = (P.compases || []).find(c => c.b > bb + 1e-9 && c.b < fin - 1e-9);
    bb = cambio ? cambio.b : fin;
    nBar++;
  }
  g.globalAlpha = 1;
}

function renderLanes() {
  const wrap = $('#lanesWrap'), lanes = $('#lanes');
  if (typeof pintarRango === 'function') setTimeout(pintarRango, 0);
  /* El ancho es el del proyecto O el de la ventana, el que sea mayor. Sin el
     máximo, un proyecto más corto que la pantalla dejaba los carriles —y la
     rejilla, y el sitio donde soltar un clip— cortados en el compás 16,
     mientras la regla seguía numerando por encima del vacío. El alto ya tenía
     esta misma cuenta desde el principio; al ancho se le había olvidado. */
  const W = Math.max(totalBeats() * V.ppb, wrap.clientWidth), H = trackY(P.tracks.length) + vcaArrAlto();
  lanes.style.width = W + 'px'; lanes.style.height = Math.max(H, wrap.clientHeight) + 'px';
  /* El zoom deja apuntado dónde tiene que quedar el desplazamiento (ver «EL
     ZOOM, UNA VEZ POR FOTOGRAMA»): se pone aquí, con el ancho nuevo ya puesto y
     antes de mirar qué clips se ven. `_sx` es el desplazamiento con el que se
     decidió; el onscroll de #lanesWrap vuelve a pintar al alejarse medio ancho
     de él. */
  zoomAnclar(wrap); lanes._sx = wrap.scrollLeft;

  /* Antes esto eliminaba y recreaba cada carril, cada clip y cada canvas, y
     redibujaba la forma de onda de todos ellos, sin descartar lo que queda fuera
     de la vista. Con 30 pistas y 200 clips eran 200 nodos y 200 canvas
     recalculados en cada fotograma de un arrastre.
     Ahora los nodos se reutilizan por c.id: los que siguen valiendo se mueven,
     los que ya no hacen falta se retiran, y la onda sólo se redibuja cuando
     cambia algo que la afecta —tamaño, contenido o algoritmo de warp—. */
  const vis0 = wrap.scrollLeft / V.ppb, vis1 = (wrap.scrollLeft + wrap.clientWidth) / V.ppb;
  const MARGEN = (wrap.clientWidth || 800) / V.ppb;   // un ancho de pantalla a cada lado
  const b0 = vis0 - MARGEN, b1 = vis1 + MARGEN;
  /* (19-dic-2026) Y en vertical, lo mismo. Con 200 pistas, cambiar la altura
     (zoomV) redibujaba el lienzo de todos los clips del ancho que se ve, de las
     200 pistas, para enseñar ocho: ~70 ms de los ~100 del pintado. Ahora los
     clips de las pistas a más de una pantalla de lo que se ve no se pintan;
     el carril sí, que es barato y pintarSeleccion() cuenta con él. `_sy` es el
     desplazamiento con el que se decidió: el onscroll de #lanesWrap vuelve a
     pintar al alejarse media pantalla de él. */
  const sy = wrap.scrollTop, alto = wrap.clientHeight || 800;
  const y0V = sy - alto, y1V = sy + 2 * alto;
  lanes._sy = sy;

  if (!lanes._cache) lanes._cache = new Map();
  const cache = lanes._cache, vivos = new Set();

  [...lanes.querySelectorAll('.lane,.autolane,.tomalane,.tplane')].forEach(n => n.remove());
  if (P.transp) transpCarril(lanes, W, b0, b1);

  P.tracks.forEach((t, i) => {
    const th = TH_BASE(t);
    const lane = el('div', 'lane' + (t.type === 'midi' ? ' midi' : ''));
    lane.style.top = trackY(i) + 'px'; lane.style.height = th + 'px';
    lane.dataset.i = i; lane._t = t;   // (19-dic-2026) para pintarSeleccion(): de qué pista es
    lanes.appendChild(lane);
    /* Congelada: una raya bajo el carril donde suena su audio, cola incluida. */
    { const kc = congClip(t);
      if (kc) { lane.classList.add('cng'); const bd = el('div', 'cngbanda'); bd.style.left = kc.start * V.ppb + 'px'; bd.style.width = Math.max(2, kc.len * V.ppb) + 'px'; lane.appendChild(bd); } }
    if (t.autoView) lanes.appendChild(construirCarrilAuto(t, i, trackY(i) + th, W));
    const nT = filasDeTomas(t);
    if (nT) construirCarrilTomas(lanes, t, trackY(i) + th + (t.autoView ? AUTO_H : 0), nT);
    const fueraV = trackY(i) + th < y0V || trackY(i) > y1V;   // la pista, fuera de la vista
    /* FUNDIDOS CRUZADOS: qué cruces toca cada clip de los que se ven. */
    const crz = new Map();
    if (!fueraV) CRUCES.lista(t, b0, b1).forEach(q => [q.a, q.b].forEach(c => { const l = crz.get(c.id); if (l) l.push(q); else crz.set(c.id, [q]); }));
    t.clips.forEach(c => {
      if (fueraV || c.start + c.len < b0 || c.start > b1) return;      // fuera de la vista
      vivos.add(c.id);
      const looped = !!c.loop;
      const cw = Math.max(6, c.len * V.ppb), chh = th - 5 - 13;
      const tag = clipsDeAudio(t) && c.warp ? { gr: 'GRAN', pv: 'PV', pv2: 'PV DUO', pc: 'PERC', vn: 'VINILO', s950: 'S950' }[c.algo] : '';
      let d = cache.get(c.id);
      if (!d || !d.isConnected) {
        d = el('div', 'clip');
        d.innerHTML = `<div class="cn"></div><canvas></canvas><div class="wf"></div>
          <div class="hd l"></div><div class="hd r"></div><div class="hd rl" title="Alargar repitiendo el contenido"></div>
          <div class="fd fi"></div><div class="fd fo"></div><i class="fdv"></i>`;
        lanes.appendChild(d);
        cache.set(c.id, d);
        d._firma = null;
      }
      d.className = 'clip' + (V.sel.has(c.id) ? ' sel' : '') + (looped ? ' looped' : '')
        + (c.mute ? ' muted' : '') + (c.grupo ? ' grp' : '') + (congActiva(t) ? ' cng' : '')
        + (clipsDeAudio(t) && cw >= 24 ? ' aud' : '')
        + (E && E.lz.has(t.id) && E.lz.get(t.id).enLanz ? ' lzmanda' : '');
      if (clipsDeAudio(t)) clipTiradores(d, c, cw);
      d.style.left = c.start * V.ppb + 'px';
      d.style.width = cw + 'px';
      d.style.top = trackY(i) + 2 + 'px'; d.style.height = th - 5 + 'px';
      d.style.background = colClip(t, c); d.style.opacity = .92;
      const cn = d.firstElementChild;
      if (cn.textContent !== c.name) cn.textContent = c.name;
      /* CARRIL DE TOMAS: el clip con tomas lo dice, y el distintivo abre su carril. */
      /* Sólo en el primer trozo de un montaje: en todos tapaba los nombres. */
      { const primero = !c.grupoTomas || !t.clips.some(x => x !== c && x.grupoTomas === c.grupoTomas && Math.abs(x.start + x.len - c.start) < 1e-6);
        const nTk = c.tomas && c.tomas.length > 1 && cw >= 40 && primero ? c.tomas.length : 0;
        let tb = d.querySelector('.ctomas');
        if (nTk && !tb) {
          tb = el('b', 'ctomas'); d.appendChild(tb);
          tb.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (tb._c) carrilTomasDe(tb._t, tb._c); };
        }
        if (tb) {
          tb.style.display = nTk ? '' : 'none'; tb._t = t; tb._c = c;
          const tx = '≡ ' + nTk; if (tb.textContent !== tx) tb.textContent = tx;
          tb.title = nTk + ' ' + T('tomas') + ' · ' + T('clic: el carril de tomas (T)');
          tb.classList.toggle('on', !!V.tomas && V.tomas === (c.grupoTomas || c.id));
        } }
      const wf = d.querySelector('.wf');
      wf.textContent = T(tag); wf.style.display = tag ? '' : 'none';
      // firma de lo que afecta al dibujo: si no cambia, no se redibuja
      /* EL BUCLE VA EN LA FIRMA. Sin él, cambiar el corchete en el editor de
         audio o en el piano roll no repintaba el clip: el lienzo se quedaba
         con el reparto anterior mientras el motor ya tocaba el nuevo, y lo
         que se veía durante la reproducción contradecía lo que se oía.
         Van los tres campos y no sólo `loopLen`, porque los tres cambian el
         reparto: encender el bucle, dónde empieza y cuánto dura. */
      /* LA ONDA TAMBIÉN (13-oct-2026). Un audio largo del disco llega sin
         ella y la lee después; al llegar no cambiaba nada de la firma, así
         que el clip seguía vacío hasta que cambiara otra cosa —redimensionar
         la pista, que es lo que vio Lord Labsubs—. Cada pirámide lleva su
         versión, y mientras se lee del disco sube cuatro veces por segundo. */
      /* LA PARTE QUE SE PINTA (14-oct-2026): un clip más ancho que el tope
         de un lienzo se pinta sólo en lo que se ve (`clipVentana`), y la
         ventana va en la firma; uno que cabe, entero, como siempre. */
      const vent = clipVentana(d._vent, c.start * V.ppb, cw, chh);
      d._vent = vent;
      /* Y EL OTRO CLIP DE UN CRUCE: cada uno pinta la zona entera, con las dos
         ondas (`pintaCruce`), así que lo que cambia en uno repinta a los dos. */
      const suya = c => [c.bufId || '', (PEAKS.get(c.bufId) || {}).v || 0,
        c.offset || 0, c.warp ? 1 : 0, c.algo || '', c.transpose || 0, c.clipBpm || 0,
        c.gain || 0, c.fin || 0, c.fout || 0, c.curvaE || 0, c.curvaS || 0, colClip(t, c), marcasFirma(c),
        c.loop ? 1 : 0, c.loopLen || 0, c.loopA || 0, c.ini || 0,
        c.warp ? '' : c.start + '@' + tempoFirma(P.tempo) + '@' + (P.bpm || 0)].join('|');
      const cruces = crz.get(c.id) || null;
      const firma = [Math.round(cw), Math.round(chh), suya(c), c.notes ? c.notes.length : 0, TEMA_ACTUAL, ONDA_ACTUAL,
        vent ? vent.x0 + '+' + vent.ww : 'todo', acFirma(c), t.autoView || '',
        cruces ? cruces.map(q => { const o = q.a === c ? q.b : q.a; return o.id + '@' + (o.start - c.start) + '+' + o.len + '|' + suya(o) + (P.tempo.length > 1 ? tempoFirma(P.tempo) + c.start : P.bpm) + IDIOMA; }).join('¦') : ''].join('|');
      if (d._firma !== firma) {
        d._firma = firma;
        const cv = d.querySelector('canvas');
        cv.style.left = vent ? vent.x0 + 'px' : '';
        cv.style.width = vent ? vent.ww + 'px' : '';
        if (clipsDeAudio(t)) drawClipWave(cv, c, cw, chh, t, vent, cruces);
        else drawMidiClip(cv, c, cw, chh, t, vent);
        acPintarClip(d, t, c);             // su automatización, tenue (AUTOMATIZACIÓN DENTRO DE LOS CLIPS)
        [...d.querySelectorAll('.lp')].forEach(n => n.remove());
        /* Una raya por JUNTA, y las juntas son los finales de pase menos el
           último, que es el final del clip y ya lo dibuja su borde. */
        if (looped) {
          bucPases(c).slice(0, -1).forEach(pz => {
            const m = el('div', 'lp'); m.style.left = (pz.b1 / c.len * cw) + 'px'; d.appendChild(m);
          });
        }
      }
      attachClip(d, t, c, i);
    });
  });
  (P.vcas || []).forEach((v, k) => vcaCarril(lanes, v, k, W));
  // los que ya no se ven o han desaparecido del proyecto
  cache.forEach((d, id) => { if (!vivos.has(id)) { d.remove(); cache.delete(id); } });

  $('#play').style.height = Math.max(H, wrap.clientHeight) + 'px';
  renderRuler();
  dibujarRejillaArr();
}

})(); // ── fin de los nombres propios
