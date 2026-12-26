/* ============================================================================
   Pd · EL VISOR (6-dic-2026)
   VER, en PdFX, PdSynth, PdDrums y PdMIDI, abre en una ventana aparte el
   parche que suena, dibujado como lo dibuja Pd, y deja tocarlo como en Pd con
   el parche en modo de ejecución: bangs, toggles, sliders, radios, cajas de
   número, mensajes, los mandos de ELSE, abrir un subparche…
   No es un dibujo hecho a partir del .pd: es una INTERFAZ DE PD de mentira.
   Habla con el Pd del dispositivo (el del worklet; en PdMIDI, el de la
   página) la misma conversación que EDITAR tiene con pd-gui (ver PD_GUI),
   pero sin pd-gui: Pd manda órdenes de Tcl/Tk —crear un rectángulo, mover
   una línea, cambiar un texto— y aquí se interpretan sobre un SVG; los clics
   y los arrastres se le devuelven como los mandaría pd-gui («.x… mouse x y 1
   0», «motion», «mouseup»), y es Pd quien decide qué pasa. Así se ve y se
   toca TODO lo que Pd sabe dibujar, también los objetos de ELSE, sin una
   línea de código por objeto; sólo lo que una biblioteca dibuja con un proc
   de Tcl suyo se queda sin dibujar.
   · Funciona también en el navegador: no hace falta Pd instalado.
   · Una interfaz por Pd: el visor y EDITAR no están a la vez; abrir uno
     cierra el otro.
   · Lo que se toca vale mientras suena, como en Pd: no se guarda en el
     proyecto ni sale al exportar (cada render abre su propio Pd). Lo que
     tenga que quedarse va en una macro.
   · Un subparche o una abstracción que se abre con un clic sale en una
     pestaña; cerrarla le dice a Pd que la esconda («vis 0»).
   · Las teclas van a Pd (una caja de número pulsada, [key]); el espacio
     sigue arrancando y parando. La rueda desplaza; con ⌘ (Ctrl), acerca.
   · A cada `pdtk_ping` se le contesta «pd ping»: sin eso Pd deja de mandar
     lo que tiene en cola (los toggles y los sliders se dibujan por ahí).
   · Con el visor, el Pd no guarda solo (`ver`, ver el procesador): el visor
     no edita, y lo tocado no tiene que llegar al proyecto.
   PDV: id del dispositivo → la sesión del visor (ventana, lienzos, consola).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pdvTextos, pdVer, rotBoton, rotPicos, rotBuscar, rotAplicar, rotLectura, bndRandom, bndRejilla, bndRejDibujar, eqlVisor, eqlCapa, eqlDibujar });
Object.defineProperties(globalThis, { PDV: { get: () => PDV, set: v => { PDV = v; }, enumerable: true, configurable: true }, PDV_CLI: { get: () => PDV_CLI, enumerable: true, configurable: true }, ROT_APR_S: { get: () => ROT_APR_S, enumerable: true, configurable: true }, EQL_VIS_W: { get: () => EQL_VIS_W, enumerable: true, configurable: true }, EQL_VIS_H: { get: () => EQL_VIS_H, enumerable: true, configurable: true }, eqlY: { get: () => eqlY, enumerable: true, configurable: true }, eqlDb: { get: () => eqlDb, enumerable: true, configurable: true }, eqlPunto: { get: () => eqlPunto, set: v => { eqlPunto = v; }, enumerable: true, configurable: true }, eqlColor: { get: () => eqlColor, set: v => { eqlColor = v; }, enumerable: true, configurable: true } });
var PDV = new Map();
const PDV_SVG = 'http://www.w3.org/2000/svg';
/* Las medidas de las letras de Pd 0.56 (tamaño, ancho, alto), las que le dice
   pd-gui al saludar; con ellas mide Pd las cajas. */
const PDV_MET = [8, 5, 11, 10, 6, 13, 12, 7, 16, 16, 10, 19, 24, 14, 29, 36, 22, 44];
const PDV_FUENTE = '"DejaVu Sans Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace';
const PDV_ZOOM = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 2.5, 3];
function pdvMet(px) {
  for (let i = 0; i < PDV_MET.length; i += 3) if (PDV_MET[i] === px) return { w: PDV_MET[i + 1], h: PDV_MET[i + 2] };
  return null;
}

/* ---- Tcl: lo justo para leer lo que manda Pd ----
   Palabras entre llaves (literales, con llaves dentro), entre comillas o
   sueltas (con las barras invertidas resueltas); una orden acaba en salto de
   línea o «;» fuera de llaves. No se evalúa nada: los [concat …] y los
   $variable se quedan como texto. */
function pdvSubst(t) {
  if (t.indexOf('\\') < 0) return t;
  return t.replace(/\\(u[0-9a-fA-F]{1,4}|x[0-9a-fA-F]{1,2}|[0-7]{1,3}|\n[ \t]*|[\s\S])/g, (m, c) => {
    const k = c[0];
    if (k === 'n' && c.length === 1) return '\n';
    if (k === 't' && c.length === 1) return '\t';
    if (k === 'r' && c.length === 1) return '\r';
    if ((k === 'u' || k === 'x') && c.length > 1) return String.fromCharCode(parseInt(c.slice(1), 16));
    if (k >= '0' && k <= '7') return String.fromCharCode(parseInt(c, 8));
    if (k === '\n') return ' ';
    return c;
  });
}
/* Una palabra desde `i` (ya sin blancos delante): [palabra, fin] o null si
   está a medias. */
function pdvPalabra(s, i, lista) {
  const n = s.length, c = s[i];
  if (c === '{') {
    let d = 1, j = i + 1;
    while (j < n && d) { const x = s[j]; if (x === '\\') j += 2; else { if (x === '{') d++; else if (x === '}') d--; j++; } }
    return d ? null : [s.slice(i + 1, j - 1), j];
  }
  if (c === '"') {
    let j = i + 1;
    while (j < n && s[j] !== '"') j += s[j] === '\\' ? 2 : 1;
    return j >= n ? null : [pdvSubst(s.slice(i + 1, j)), j + 1];
  }
  let j = i, d = 0;
  for (; j < n; j++) {
    const x = s[j];
    if (x === '\\') { j++; continue; }
    if (x === '[') d++;
    else if (x === ']') { if (d) d--; }
    else if (!d && (x === ' ' || x === '\t' || x === '\n' || x === '\r' || (!lista && x === ';'))) break;
  }
  if (j >= n && !lista) return null;
  return [pdvSubst(s.slice(i, j)), j];
}
/* Las órdenes completas de `s`: [órdenes, lo que queda a medias]. */
function pdvTcl(s) {
  const out = [], n = s.length;
  let i = 0;
  for (;;) {
    while (i < n && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n' || s[i] === '\r' || s[i] === ';')) i++;
    if (i >= n) return [out, ''];
    const ini = i;
    if (s[i] === '#') { const j = s.indexOf('\n', i); if (j < 0) return [out, s.slice(ini)]; i = j + 1; continue; }
    const ws = [];
    let fin = false;
    for (;;) {
      while (i < n && (s[i] === ' ' || s[i] === '\t' || s[i] === '\r')) i++;
      if (i >= n) return [out, s.slice(ini)];
      const c = s[i];
      if (c === '\n' || c === ';') { i++; fin = true; break; }
      if (c === '\\' && s[i + 1] === '\n') { i += 2; continue; }
      const p = pdvPalabra(s, i, false);
      if (!p) return [out, s.slice(ini)];
      ws.push(p[0]); i = p[1];
    }
    if (fin && ws.length) out.push(ws);
  }
}
/* Una lista de Tcl («{a} {b c} d»): sus elementos. */
function pdvLista(s) {
  s = String(s == null ? '' : s);
  const r = [], n = s.length;
  let i = 0;
  for (;;) {
    while (i < n && /\s/.test(s[i])) i++;
    if (i >= n) return r;
    const p = pdvPalabra(s, i, true);
    if (!p) { r.push(s.slice(i)); return r; }
    r.push(p[0]); i = p[1];
  }
}
/* Los números de unas palabras: sueltos o en una sola lista ({x y x y}). */
function pdvNums(ws) {
  const r = [];
  for (const w of ws) for (const t of String(w).trim().split(/\s+/)) if (t !== '') r.push(parseFloat(t));
  return r;
}

/* ---- Los lienzos: un SVG por ventana de Pd (.x…) ----
   Cada elemento de Tk es un objeto { id, tipo, tags, c (coordenadas), o
   (opciones), el (su nodo SVG) }, y el orden en el SVG es el orden de
   dibujo de Tk: raise y lower mueven los nodos. */
function pdvLienzoNuevo(v, nombre, w, h, fondo) {
  const viejo = v.lienzos.get(nombre);
  if (viejo) pdvLienzoQuita(v, viejo);
  const d = v.d, svg = d.createElementNS(PDV_SVG, 'svg');
  svg.setAttribute('class', 'pdvsvg');
  const g = d.createElementNS(PDV_SVG, 'g');
  g.setAttribute('transform', 'translate(.5 .5)');
  svg.appendChild(g);
  const L = { nombre, svg, g, items: new Map(), tags: new Map(), sig: 1, region: [0, 0, w || 450, h || 300], w: w || 450, h: h || 300,
    fondo: fondo && fondo !== '{}' ? fondo : '#ffffff', titulo: '', raiz: !v.lienzos.size, binds: new Map(), sobre: new Set(), cursor: '', sucio: true };
  svg.style.background = L.fondo;
  v.lienzos.set(nombre, L);
  v.cont.appendChild(svg);
  pdvEventos(v, L);
  /* el que se abre con un clic (un subparche) pasa delante; los que abre Pd
     al engancharse, detrás del principal */
  if (L.raiz) v.tRaiz = performance.now();
  if (!v.activo || L.raiz || performance.now() - (v.tRaiz || 0) > 400) pdvActiva(v, L); else svg.style.display = 'none';
  pdvPestanas(v);
  return L;
}
function pdvLienzoQuita(v, L) {
  try { L.svg.remove(); } catch (e) { globalThis.calla?.(e) }
  v.lienzos.delete(L.nombre);
  if (v.activo === L) {
    v.activo = null;
    const r = [...v.lienzos.values()];
    const sig = r.find(x => x.raiz) || r[r.length - 1];
    if (sig) pdvActiva(v, sig);
  }
  pdvPestanas(v);
}
function pdvActiva(v, L) {
  for (const x of v.lienzos.values()) x.svg.style.display = x === L ? '' : 'none';
  v.activo = L;
  if (v.aviso) v.aviso.style.display = 'none';
  v.cont.style.background = L.fondo;
  v.cont.style.cursor = L.cursor || '';
  pdvRegion(v, L);
  pdvPestanas(v);
}
/* Lo que abarca el dibujo, como la región de desplazamiento de pd-gui:
   desde el origen (o lo que quede a la izquierda o arriba de él) hasta lo
   que se ve o hasta el último objeto. */
function pdvRegion(v, L) {
  if (!L || v.activo !== L) { if (L) L.sucio = true; return; }
  L.sucio = false;
  let b = { x: 0, y: 0, width: 0, height: 0 };
  try { b = L.g.getBBox(); } catch (e) { globalThis.calla?.(e) }
  const vw = Math.max(50, (v.cont.clientWidth || L.w) / v.z), vh = Math.max(50, (v.cont.clientHeight || L.h) / v.z);
  const x0 = Math.min(0, Math.floor(b.x) - 2), y0 = Math.min(0, Math.floor(b.y) - 2);
  const x1 = Math.max(x0 + vw, Math.ceil(b.x + b.width) + 4), y1 = Math.max(y0 + vh, Math.ceil(b.y + b.height) + 4);
  L.region = [x0, y0, x1, y1];
  L.svg.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + (x1 - x0) + ' ' + (y1 - y0));
  L.svg.style.width = Math.round((x1 - x0) * v.z) + 'px';
  L.svg.style.height = Math.round((y1 - y0) * v.z) + 'px';
}
function pdvRegionLuego(v, L) {
  if (!L) return;
  L.sucio = true;
  if (v.tReg) return;
  v.tReg = setTimeout(() => { v.tReg = 0; if (v.activo && v.activo.sucio) pdvRegion(v, v.activo); }, 30);
}

/* Lo que una especificación de Tk señala: un número, «all», una etiqueta o
   una expresión sencilla («cord && !selected»). En orden de dibujo. */
function pdvBusca(L, spec) {
  spec = String(spec);
  let r;
  if (spec === 'all') r = [...L.items.values()];
  else if (/^\d+$/.test(spec)) { const it = L.items.get(+spec); r = it ? [it] : []; }
  else if (/&&|\|\||!/.test(spec)) {
    const t = spec.split(/\s*&&\s*/);
    r = [...L.items.values()].filter(it => t.every(x => x[0] === '!' ? !it.tags.includes(x.slice(1).trim()) : it.tags.includes(x.trim())));
  } else { const s = L.tags.get(spec); r = s ? [...s] : []; }
  if (r.length > 1) r.sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1);
  return r;
}
function pdvTagsPon(L, it, tags) {
  for (const t of it.tags) { const s = L.tags.get(t); if (s) { s.delete(it); if (!s.size) L.tags.delete(t); } }
  it.tags = tags.filter((t, i) => t !== '' && tags.indexOf(t) === i);
  for (const t of it.tags) { let s = L.tags.get(t); if (!s) L.tags.set(t, s = new Set()); s.add(it); }
}
const PDV_NODO = { rectangle: 'rect', oval: 'ellipse', line: 'polyline', polygon: 'polygon', arc: 'path', text: 'text' };
function pdvCrea(v, L, tipo, c, o, tags) {
  const nodo = PDV_NODO[tipo];
  if (!nodo) return null;
  const el = v.d.createElementNS(PDV_SVG, nodo);
  if (tipo === 'rectangle') el.setAttribute('shape-rendering', 'crispEdges');
  const it = { id: L.sig++, tipo, tags: [], c: c.filter(x => x === x), o: o || {}, el };
  el._it = it;
  L.items.set(it.id, it);
  pdvTagsPon(L, it, tags || []);
  L.g.appendChild(el);
  pdvPinta(it);
  pdvRegionLuego(v, L);
  return it;
}
function pdvBorra(v, L, spec) {
  for (const it of pdvBusca(L, spec)) {
    pdvTagsPon(L, it, []);
    L.items.delete(it.id);
    it.el.remove();
  }
  pdvRegionLuego(v, L);
}
/* Opciones «-clave valor» desde la palabra `k`: { clave: valor } y las etiquetas aparte. */
function pdvOpciones(ws, k) {
  const o = {};
  for (; k + 1 < ws.length; k += 2) {
    const key = String(ws[k]).replace(/^-/, '');
    o[key] = ws[k + 1];
  }
  return o;
}
function pdvColor(c, def) {
  if (c == null) return def;
  c = String(c).trim();
  return c === '' ? 'none' : c;
}
/* La letra de Tk ({Familia} -10 bold) en píxeles y peso. */
function pdvLetra(f, px0) {
  const l = pdvLista(f);
  let px = px0 || 12, peso = 'normal';
  if (l.length > 1) { const t = parseFloat(l[1]); if (t === t && t !== 0) px = Math.abs(t); }
  if (l.slice(2).some(x => /bold/.test(x))) peso = 'bold';
  return { px, peso };
}
/* Cómo pinta Tk cada clase de elemento, en SVG. */
function pdvPinta(it) {
  const e = it.el, o = it.o, c = it.c;
  if (o.state === 'hidden') { e.style.display = 'none'; return; }
  e.style.display = '';
  const ancho = o.width != null && it.tipo !== 'text' ? (+o.width || 0) : 1;
  const raya = (col) => {
    e.setAttribute('stroke', ancho > 0 ? col : 'none');
    e.setAttribute('stroke-width', ancho > 0 ? ancho : 0);
    const dash = o.dash != null ? String(o.dash).trim() : '';
    if (dash && dash !== '{}') e.setAttribute('stroke-dasharray', /^[\d\s]+$/.test(dash) ? dash : '4 3'); else e.removeAttribute('stroke-dasharray');
  };
  switch (it.tipo) {
    case 'rectangle': case 'oval': {
      if (c.length < 4) { e.style.display = 'none'; return; }
      const x0 = Math.min(c[0], c[2]), y0 = Math.min(c[1], c[3]), x1 = Math.max(c[0], c[2]), y1 = Math.max(c[1], c[3]);
      if (it.tipo === 'rectangle') {
        e.setAttribute('x', x0); e.setAttribute('y', y0);
        e.setAttribute('width', x1 - x0); e.setAttribute('height', y1 - y0);
      } else {
        e.setAttribute('cx', (x0 + x1) / 2); e.setAttribute('cy', (y0 + y1) / 2);
        e.setAttribute('rx', (x1 - x0) / 2); e.setAttribute('ry', (y1 - y0) / 2);
      }
      e.setAttribute('fill', pdvColor(o.fill, 'none'));
      raya(pdvColor(o.outline, 'black'));
      break;
    }
    case 'line': case 'polygon': {
      if (c.length < 4) { e.style.display = 'none'; return; }
      let p = '';
      for (let i = 0; i + 1 < c.length; i += 2) p += c[i] + ',' + c[i + 1] + ' ';
      e.setAttribute('points', p);
      if (it.tipo === 'line') {
        e.setAttribute('fill', 'none');
        raya(pdvColor(o.fill, 'black'));
        const cap = o.capstyle;
        e.setAttribute('stroke-linecap', cap === 'projecting' ? 'square' : cap === 'round' ? 'round' : 'butt');
        e.setAttribute('stroke-linejoin', o.joinstyle === 'bevel' ? 'bevel' : o.joinstyle === 'miter' ? 'miter' : 'round');
      } else {
        e.setAttribute('fill', pdvColor(o.fill, 'black'));
        raya(pdvColor(o.outline, 'none'));
      }
      break;
    }
    case 'arc': {
      const d = c.length >= 4 ? pdvArco(c, o) : '';
      if (!d) { e.style.display = 'none'; return; }
      e.setAttribute('d', d);
      e.setAttribute('fill', o.style === 'arc' ? 'none' : pdvColor(o.fill, 'none'));
      raya(pdvColor(o.outline, 'black'));
      break;
    }
    case 'text': pdvTexto(it); break;
  }
}
/* Un arco de Tk: grados en sentido contrario a las agujas desde las tres en
   punto, sobre la elipse del rectángulo; en «pieslice» (lo que hay si no se
   dice), con las dos rayas al centro. */
function pdvArco(c, o) {
  const x0 = Math.min(c[0], c[2]), y0 = Math.min(c[1], c[3]), x1 = Math.max(c[0], c[2]), y1 = Math.max(c[1], c[3]);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  const st = o.start != null ? parseFloat(o.start) : 0, ex = o.extent != null ? parseFloat(o.extent) : 90;
  if (!(st === st) || !(ex === ex) || !ex || !rx || !ry) return '';
  const pt = a => { a *= Math.PI / 180; return (cx + rx * Math.cos(a)).toFixed(2) + ' ' + (cy - ry * Math.sin(a)).toFixed(2); };
  const estilo = o.style || 'pieslice';
  if (Math.abs(ex) >= 359.99) {
    const d = 'M' + pt(st) + ' A' + rx + ' ' + ry + ' 0 1 0 ' + pt(st + 180) + ' A' + rx + ' ' + ry + ' 0 1 0 ' + pt(st);
    return d + (estilo === 'arc' ? '' : ' Z');
  }
  const arco = 'A' + rx + ' ' + ry + ' 0 ' + (Math.abs(ex) > 180 ? 1 : 0) + ' ' + (ex > 0 ? 0 : 1) + ' ' + pt(st + ex);
  if (estilo === 'pieslice') return 'M' + cx + ' ' + cy + ' L' + pt(st) + ' ' + arco + ' Z';
  return 'M' + pt(st) + ' ' + arco + (estilo === 'chord' ? ' Z' : '');
}
/* Un texto de Tk: líneas, ancla y letra. Los de las cajas de Pd (los de
   pdtk_text_new) se ajustan al ancho de letra con el que Pd las mide, para
   que la caja y su texto casen con cualquier letra que haya en el ordenador. */
function pdvTexto(it) {
  const e = it.el, o = it.o, c = it.c;
  if (c.length < 2) { e.style.display = 'none'; return; }
  const f = pdvLetra(o.font, it.pdTam || 12);
  const m = it.pdTam ? pdvMet(it.pdTam) : pdvMet(f.px);
  const lh = m ? m.h : Math.round(f.px * 1.25);
  const lineas = String(o.text == null ? '' : o.text).split('\n');
  const an = String(o.anchor || 'center');
  const ha = /w$/.test(an) ? 'start' : /e$/.test(an) ? 'end' : 'middle';
  const alto = lineas.length * lh;
  const y0 = /^n/.test(an) ? c[1] : /^s/.test(an) ? c[1] - alto : c[1] - alto / 2;
  const firma = o.text + '|' + o.font + '|' + an + '|' + c[0] + '|' + c[1] + '|' + it.pdTam;
  e.setAttribute('fill', pdvColor(o.fill, 'black'));
  if (it._firma === firma) return;
  it._firma = firma;
  e.setAttribute('font-size', f.px);
  e.setAttribute('font-weight', f.peso);
  e.setAttribute('text-anchor', ha);
  e.textContent = '';
  const ancho = it.pdTam && m ? m.w : 0;
  lineas.forEach((l, i) => {
    const t = it.el.ownerDocument.createElementNS(PDV_SVG, 'tspan');
    t.setAttribute('x', c[0]);
    t.setAttribute('y', y0 + i * lh);
    t.setAttribute('dominant-baseline', 'text-before-edge');
    t.textContent = l;
    const nc = Array.from(l).length;
    if (ancho && nc) { t.setAttribute('textLength', nc * ancho); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    e.appendChild(t);
  });
}
/* Mover a un sitio del orden de dibujo, conservando el orden entre ellos. */
function pdvSube(L, items, sobre) {
  if (!items.length) return;
  if (sobre && sobre.length) {
    const ref = sobre[sobre.length - 1].el;
    let tras = ref.nextSibling;
    for (const it of items) if (it.el !== ref) L.g.insertBefore(it.el, tras);
  } else for (const it of items) L.g.appendChild(it.el);
}
function pdvBaja(L, items, bajo) {
  if (!items.length) return;
  const ref = bajo && bajo.length ? bajo[0].el : L.g.firstChild;
  for (const it of items) if (it.el !== ref) L.g.insertBefore(it.el, ref);
}

/* Una orden a un lienzo de Tk («.x….c create …»). */
function pdvCanvas(v, L, ws) {
  const sub = ws[1];
  if (sub === 'create') {
    const tipo = ws[2];
    let k = 3;
    const nums = [];
    while (k < ws.length && !/^-[a-zA-Z]/.test(ws[k])) { nums.push(ws[k]); k++; }
    const o = pdvOpciones(ws, k), tags = o.tags != null ? pdvLista(o.tags) : [];
    delete o.tags;
    pdvCrea(v, L, tipo, pdvNums(nums), o, tags);
  } else if (sub === 'coords') {
    const it = pdvBusca(L, ws[2])[0];
    if (it && ws.length > 3) { it.c = pdvNums(ws.slice(3)).filter(x => x === x); pdvPinta(it); pdvRegionLuego(v, L); }
  } else if (sub === 'itemconfigure' || sub === 'itemconfig') {
    const o = pdvOpciones(ws, 3), tags = o.tags != null ? pdvLista(o.tags) : null;
    delete o.tags;
    for (const it of pdvBusca(L, ws[2])) { Object.assign(it.o, o); if (tags) pdvTagsPon(L, it, tags); pdvPinta(it); }
  } else if (sub === 'delete') {
    for (let i = 2; i < ws.length; i++) pdvBorra(v, L, ws[i]);
  } else if (sub === 'move') {
    const dx = parseFloat(ws[3]) || 0, dy = parseFloat(ws[4]) || 0;
    for (const it of pdvBusca(L, ws[2])) { it.c = it.c.map((x, i) => x + (i & 1 ? dy : dx)); pdvPinta(it); }
    pdvRegionLuego(v, L);
  } else if (sub === 'moveto') {
    const r = pdvBusca(L, ws[2]);
    if (r.length && r[0].c.length >= 2) {
      const x = parseFloat(ws[3]), y = parseFloat(ws[4]);
      const dx = x === x ? x - r[0].c[0] : 0, dy = y === y ? y - r[0].c[1] : 0;
      for (const it of r) { it.c = it.c.map((q, i) => q + (i & 1 ? dy : dx)); pdvPinta(it); }
    }
  } else if (sub === 'raise') pdvSube(L, pdvBusca(L, ws[2]), ws[3] != null ? pdvBusca(L, ws[3]) : null);
  else if (sub === 'lower') pdvBaja(L, pdvBusca(L, ws[2]), ws[3] != null ? pdvBusca(L, ws[3]) : null);
  else if (sub === 'addtag' && ws[3] === 'withtag') { for (const it of pdvBusca(L, ws[4])) pdvTagsPon(L, it, it.tags.concat([ws[2]])); }
  else if (sub === 'dtag') { const q = ws[3] != null ? ws[3] : ws[2]; for (const it of pdvBusca(L, ws[2])) pdvTagsPon(L, it, it.tags.filter(t => t !== q)); }
  else if (sub === 'bind' && ws.length >= 5) {
    /* los mandos de ELSE enseñan su número al pasar por encima */
    const ev = /Enter/.test(ws[3]) ? 'in' : /Leave/.test(ws[3]) ? 'out' : '';
    if (ev) { const b = L.binds.get(ws[2]) || {}; b[ev] = ws[4]; L.binds.set(ws[2], b); }
  } else if (sub === 'configure') {
    const o = pdvOpciones(ws, 2);
    if (o.background) { L.fondo = o.background; L.svg.style.background = o.background; if (v.activo === L) v.cont.style.background = o.background; }
  }
}
/* El «pdsend [concat … \;]» de una ligadura de Tk, como mensaje para Pd. */
function pdvGuion(s) {
  let m = /^\s*pdsend\s+\[concat\s+([\s\S]*?)\s*\\;\s*\]\s*$/.exec(s);
  if (m) return m[1] + ';';
  m = /^\s*pdsend\s+"([\s\S]*)"\s*$/.exec(s) || /^\s*pdsend\s+\{([\s\S]*)\}\s*$/.exec(s);
  return m ? m[1].replace(/\s*;?\s*$/, ';') : null;
}

/* ---- Lo que manda Pd, orden a orden ---- */
function pdvOrden(v, ws) {
  const c = ws[0];
  let L, r;
  if ((r = /^(\.x[0-9a-f]+)\.c$/.exec(c))) { L = v.lienzos.get(r[1]); if (L) pdvCanvas(v, L, ws); return; }
  const lienzoDe = x => { const q = /^(\.x[0-9a-f]+)(?:\.c)?$/.exec(String(x || '')); return q ? v.lienzos.get(q[1]) : null; };
  switch (c) {
    case 'pdtk_ping': v.manda('pd ping;'); return;
    case 'pdtk_pd_startup': pdvSaluda(v); return;
    case 'pdtk_canvas_new': {
      const L2 = pdvLienzoNuevo(v, ws[1], +ws[2], +ws[3], ws[6]);
      if (L2.raiz && !v.medido) { v.medido = true; pdvTamVentana(v, L2.w, L2.h); }
      v.manda(ws[1] + ' map 1;');
      v.manda(ws[1] + ' editmode 0;');
      return;
    }
    case 'pdtk_canvas_reflecttitle': case '::pdtk_canvas::pdtk_canvas_reflecttitle': {
      L = lienzoDe(ws[1]); if (!L) return;
      if (ws[2] === '/p' && ws[3] === 'main.pd') { for (const x of v.lienzos.values()) x.raiz = x === L; }
      L.titulo = String(ws[3] || '').replace(/\.pd$/, '');
      pdvPestanas(v);
      return;
    }
    case 'pdtk_canvas_raise': L = lienzoDe(ws[1]); if (L) pdvActiva(v, L); return;
    case 'destroy': L = v.lienzos.get(ws[1]); if (L) pdvLienzoQuita(v, L); return;
    case 'pdtk_canvas_getscroll': case '::pdtk_canvas::pdtk_canvas_getscroll': pdvRegionLuego(v, lienzoDe(ws[1])); return;
    case '::pdtk_canvas::pdtk_canvas_setcolors': L = lienzoDe(ws[1]); if (L && ws[2]) { L.fondo = ws[2]; L.svg.style.background = ws[2]; if (v.activo === L) v.cont.style.background = ws[2]; } return;
    case 'pdtk_canvas_create_line': case 'pdtk_canvas_create_patchcord': {
      L = lienzoDe(ws[1]); if (!L) return;
      const tags = c === 'pdtk_canvas_create_patchcord' ? [ws[2], 'cord'] : [ws[2], ws[3]].filter(t => t !== '-');
      const o = { width: ws[5], fill: ws[6], capstyle: 'projecting' };
      if (+ws[4]) o.dash = '-';
      pdvCrea(v, L, 'line', pdvNums(ws.slice(7)), o, tags);
      return;
    }
    case 'pdtk_canvas_create_rect': case 'pdtk_canvas_create_oval': {
      L = lienzoDe(ws[1]); if (!L) return;
      pdvCrea(v, L, c === 'pdtk_canvas_create_rect' ? 'rectangle' : 'oval', pdvNums(ws.slice(7)),
        { width: ws[4], fill: ws[5], outline: ws[6] }, [ws[2], ws[3]].filter(t => t !== '-'));
      return;
    }
    case 'pdtk_canvas_configure_line': L = lienzoDe(ws[1]); if (L) pdvCanvas(v, L, ['', 'itemconfigure', ws[2], '-width', ws[3], '-fill', ws[4]]); return;
    case 'pdtk_canvas_configure_rect': L = lienzoDe(ws[1]); if (L) pdvCanvas(v, L, ['', 'itemconfigure', ws[2], '-width', ws[3], '-fill', ws[4], '-outline', ws[5]]); return;
    case 'pdtk_canvas_delete': L = lienzoDe(ws[1]); if (L) pdvBorra(v, L, ws[2]); return;
    case 'pdtk_canvas_move': L = lienzoDe(ws[1]); if (L) pdvCanvas(v, L, ['', 'move', ws[2], ws[3], ws[4]]); return;
    case 'pdtk_canvas_coords': L = lienzoDe(ws[1]); if (L) pdvCanvas(v, L, ['', 'coords', ws[2]].concat(ws.slice(3))); return;
    case 'pdtk_text_new': {
      L = lienzoDe(ws[1]); if (!L) return;
      const it = pdvCrea(v, L, 'text', pdvNums([ws[3], ws[4]]), { text: pdvSubst(String(ws[5] || '')), fill: ws[7], anchor: 'nw' }, pdvLista(ws[2]));
      if (it) { it.pdTam = Math.abs(+ws[6]) || 12; it._firma = null; pdvPinta(it); }
      return;
    }
    case 'pdtk_text_set': L = lienzoDe(ws[1]); if (L) pdvCanvas(v, L, ['', 'itemconfigure', ws[2], '-text', pdvSubst(String(ws[3] || ''))]); return;
    case '::pdwindow::post': case 'pdtk_post': pdvConsola(v, ws[1], 0); return;
    case '::pdwindow::error': case '::pdwindow::fatal': pdvConsola(v, ws[1], 1); return;
    case '::pdwindow::logpost': { const n = +ws[2]; if (n <= 2) pdvConsola(v, ws[3], n <= 1 ? 1 : 0); return; }
  }
  /* El cursor de una ventana: «.x… configure -cursor $cursor_runmode_clickme» */
  if ((r = /^(\.x[0-9a-f]+)$/.exec(c)) && ws[1] === 'configure') {
    L = v.lienzos.get(r[1]);
    const o = pdvOpciones(ws, 2);
    if (L && o.cursor != null) {
      const q = String(o.cursor);
      L.cursor = /clickme/.test(q) ? 'pointer' : /thicken|v_double/.test(q) ? 'ns-resize' : /addpoint/.test(q) ? 'crosshair' : '';
      if (v.activo === L) v.cont.style.cursor = L.cursor;
    }
  }
}
/* Lo que pd-gui le dice a Pd al conectarse: el directorio y las medidas de
   las letras en los dos zooms. Se guarda (g.saludo) para que un Pd nuevo del
   mismo dispositivo (otro parche, el grafo rehecho) se enganche a esta misma
   ventana sin volver a saludar, como con EDITAR. */
function pdvSaluda(v) {
  pdvLimpia(v);
  const t = 'pd init /p 0 ' + PDV_MET.join(' ') + ' ' + PDV_MET.map(x => 2 * x).join(' ') + ';\n';
  const g = PD_GUI.get(v.id), b = new TextEncoder().encode(t);
  if (g && g.cli === PDV_CLI && g.node) { g.saludo = b; g.node.port.postMessage({ t: 'gui', saludo: b }); }
  v.manda(t);
}
/* Un Pd nuevo (o la primera vez): fuera los lienzos del de antes. */
function pdvLimpia(v) {
  for (const L of [...v.lienzos.values()]) pdvLienzoQuita(v, L);
  v.activo = null; v.buf = ''; v.medido = v.medido || false;
  if (v.aviso) { v.aviso.style.display = ''; v.aviso.textContent = T('Esperando a Pd…'); }
  pdvPestanas(v);
}
/* Bytes de Pd (pueden partir una letra o una orden: se guarda lo que queda). */
function pdvDatos(v, b) {
  if (v.fin || !b) return;
  v.buf += v.dec.decode(b instanceof Uint8Array ? b : new Uint8Array(b), { stream: true });
  const [ords, resto] = pdvTcl(v.buf);
  v.buf = resto;
  for (const ws of ords) { try { pdvOrden(v, ws); } catch (e) { if (!v.errTcl) { v.errTcl = 1; console.warn('Visor de Pd:', e, ws); } } }
}
function pdvReenganche(v) { if (!v.fin) { pdvLimpia(v); v.dec = new TextDecoder('utf-8'); } }

/* ---- La consola: lo que el parche escribe con [print] y los errores ---- */
function pdvConsola(v, t, err) {
  t = String(t == null ? '' : t);
  const con = v.con;
  con.parcial += t;
  let i;
  while ((i = con.parcial.indexOf('\n')) >= 0) {
    const l = con.parcial.slice(0, i); con.parcial = con.parcial.slice(i + 1);
    if (l.trim() || err) con.lineas.push({ t: l, err: err || /^error/.test(l) });
  }
  if (con.lineas.length > 400) con.lineas.splice(0, con.lineas.length - 400);
  if (v.conAbierta) pdvConsolaPinta(v);
}
function pdvConsolaPinta(v) {
  const caja = v.conEl; if (!caja) return;
  const abajo = caja.scrollTop + caja.clientHeight >= caja.scrollHeight - 4;
  caja.textContent = '';
  if (!v.con.lineas.length) {
    const d = v.d.createElement('div'); d.className = 'vacio';
    d.textContent = T('Lo que el parche escriba con [print] sale aquí');
    caja.appendChild(d);
  }
  for (const l of v.con.lineas) {
    const d = v.d.createElement('div');
    if (l.err) d.className = 'err';
    d.textContent = l.t;
    caja.appendChild(d);
  }
  if (abajo) caja.scrollTop = caja.scrollHeight;
}

/* ---- Tocar: el puntero y las teclas, como los manda pd-gui ---- */
function pdvMods(e) { return (e.shiftKey ? 1 : 0) | ((ES_MAC ? e.metaKey : e.ctrlKey) ? 2 : 0) | (e.altKey ? 4 : 0); }
function pdvXY(v, L, e) {
  const r = L.svg.getBoundingClientRect();
  return [Math.round((e.clientX - r.left) / v.z + L.region[0]), Math.round((e.clientY - r.top) / v.z + L.region[1])];
}
function pdvEventos(v, L) {
  const s = L.svg;
  let ult = '', abajo = false;
  s.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { s.setPointerCapture(e.pointerId); } catch (x) { globalThis.calla?.(x) }
    abajo = true;
    const [x, y] = pdvXY(v, L, e);
    v.manda(L.nombre + ' mouse ' + x + ' ' + y + ' 1 ' + pdvMods(e) + ';');
    try { v.w.focus(); } catch (x2) { globalThis.calla?.(x2) }
  });
  s.addEventListener('pointermove', e => {
    const [x, y] = pdvXY(v, L, e), k = x + ' ' + y;
    pdvSobre(v, L, x, y);
    if (k === ult) return;
    ult = k;
    v.manda(L.nombre + ' motion ' + k + ' ' + pdvMods(e) + ';');
  });
  const suelta = e => {
    if (!abajo) return;
    abajo = false;
    const [x, y] = pdvXY(v, L, e);
    v.manda(L.nombre + ' mouseup ' + x + ' ' + y + ' 1 ' + pdvMods(e) + ';');
  };
  s.addEventListener('pointerup', suelta);
  s.addEventListener('pointercancel', suelta);
  s.addEventListener('pointerleave', () => pdvSobre(v, L, NaN, NaN));
  s.addEventListener('contextmenu', e => e.preventDefault());
}
/* Las ligaduras <Enter>/<Leave> (los mandos de ELSE): por la caja de su etiqueta. */
function pdvSobre(v, L, x, y) {
  if (!L.binds.size) return;
  for (const [tag, b] of L.binds) {
    const it = pdvBusca(L, tag)[0];
    let den = false;
    if (it && it.c.length >= 4) {
      const xs = it.c.filter((q, i) => !(i & 1)), ys = it.c.filter((q, i) => i & 1);
      den = x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys);
    }
    if (den === L.sobre.has(tag)) continue;
    if (den) L.sobre.add(tag); else L.sobre.delete(tag);
    const m = pdvGuion(den ? b.in || '' : b.out || '');
    if (m) v.manda(m);
  }
}
function pdvTecla(e) {
  const k = e.key;
  if (k.length === 1) return k.codePointAt(0);
  return { Enter: 10, Backspace: 8, Tab: 9, Escape: 27, Delete: 127, ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' }[k];
}

/* ---- Zoom ---- */
function pdvZoom(v, z, ancla) {
  z = Math.max(0.25, Math.min(4, z));
  const cont = v.cont, L = v.activo;
  let cx = 0, cy = 0, px = 0, py = 0;
  if (L) {
    const r = cont.getBoundingClientRect();
    px = ancla ? ancla[0] - r.left : cont.clientWidth / 2; py = ancla ? ancla[1] - r.top : cont.clientHeight / 2;
    cx = (cont.scrollLeft + px) / v.z + L.region[0]; cy = (cont.scrollTop + py) / v.z + L.region[1];
  }
  v.z = z;
  for (const x of v.lienzos.values()) x.sucio = true;
  if (L) {
    pdvRegion(v, L);
    cont.scrollLeft = (cx - L.region[0]) * z - px;
    cont.scrollTop = (cy - L.region[1]) * z - py;
  }
  pdvTextos(v);
}
function pdvPaso(v, d) {
  const i = PDV_ZOOM.findIndex(z => z >= v.z - 1e-6);
  const j = Math.max(0, Math.min(PDV_ZOOM.length - 1, (i < 0 ? PDV_ZOOM.length - 1 : i) + d + (i >= 0 && PDV_ZOOM[i] > v.z + 1e-6 && d > 0 ? -1 : 0)));
  pdvZoom(v, PDV_ZOOM[j]);
}
function pdvAjusta(v) {
  const L = v.activo; if (!L) return;
  let b; try { b = L.g.getBBox(); } catch (e) { return; }
  if (!b.width || !b.height) return;
  const z = Math.min((v.cont.clientWidth - 24) / (b.width + 8), (v.cont.clientHeight - 24) / (b.height + 8));
  pdvZoom(v, Math.max(0.25, Math.min(3, z)));
  v.cont.scrollLeft = (b.x - 4 - L.region[0]) * v.z; v.cont.scrollTop = (b.y - 4 - L.region[1]) * v.z;
}

/* ---- La ventana ---- */
const PDV_CSS = `
html,body{margin:0;height:100%}
body{display:flex;flex-direction:column;overflow:hidden;background:var(--fondo,var(--n0));color:var(--ink)}
#pdvbar{display:flex;gap:5px;align-items:center;padding:4px 6px;flex:none;background:var(--panel-lo);border-bottom:1px solid var(--line);min-width:0}
#pdvbar .tt{font:600 10.5px/1 var(--rot);letter-spacing:.03em;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34%;flex:none}
#pdvbar button{background:var(--panel);color:var(--ink-dim);border:1px solid var(--line);border-radius:2px;font:8px/1 var(--rot);letter-spacing:.1em;padding:4px 7px;cursor:pointer;white-space:nowrap;flex:none}
#pdvbar button:hover{color:var(--ink);border-color:var(--ink-faint)}
#pdvbar button.on{color:var(--ink);border-color:var(--kc,var(--amber))}
#pdvbar .z{min-width:44px;text-align:center}
#pdvtabs{display:flex;gap:3px;min-width:0;flex:1;overflow:hidden}
#pdvtabs button{font:10px/1 var(--rot);letter-spacing:.02em;max-width:170px;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
#pdvtabs button.on{color:var(--ink);box-shadow:inset 0 -2px 0 var(--kc,var(--amber))}
#pdvtabs .x{margin-left:6px;opacity:.55}
#pdvtabs .x:hover{opacity:1}
#pdvcont{flex:1;min-height:0;overflow:auto;position:relative;background:#fff;touch-action:none}
#pdvcont svg{display:block;user-select:none;-webkit-user-select:none;font-family:${PDV_FUENTE}}
#pdvaviso{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:11px/1.4 var(--sans);color:#666;pointer-events:none}
#pdvcon{flex:none;height:132px;overflow:auto;font:11px/1.4 var(--mono);padding:4px 8px;border-top:1px solid var(--line);background:var(--panel-lo);color:var(--ink-dim);white-space:pre-wrap;display:none}
#pdvcon.on{display:block}
#pdvcon .err{color:var(--rojo,#d9432f)}
#pdvcon .vacio{opacity:.55;font-family:var(--sans)}
`;
function pdvVentana(v, dev) {
  const w = window.open('', 'dawningPd' + v.id, 'popup=yes,width=760,height=560,left=' + (90 + PDV.size * 24) + ',top=' + (90 + PDV.size * 24));
  if (!w) { toast(T('El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.'), 9000); return false; }
  try { if (!w.document.body) { w.document.write('<!doctype html><html><head></head><body></body></html>'); w.document.close(); } } catch (e) { globalThis.calla?.(e) }
  const d = w.document;
  d.head.textContent = ''; d.body.textContent = '';
  const mc = d.createElement('meta'); mc.setAttribute('charset', 'utf-8'); d.head.appendChild(mc);
  [...document.querySelectorAll('style')].forEach(s => d.head.appendChild(s.cloneNode(true)));
  const st = d.createElement('style'); st.textContent = PDV_CSS; d.head.appendChild(st);
  ventanaSincronizarRaiz(w);
  v.w = w; v.d = d; w._pdv = v;
  const bar = d.createElement('div'); bar.id = 'pdvbar';
  try { bar.classList.add('fam-' + familiaDev(dev.type)); } catch (e) { globalThis.calla?.(e) }
  const tt = d.createElement('span'); tt.className = 'tt'; tt.setAttribute('translate', 'no');
  const tabs = d.createElement('div'); tabs.id = 'pdvtabs';
  const bot = (k, f) => { const b = d.createElement('button'); b.dataset.k = k; b.onclick = f; return b; };
  const menos = bot('menos', () => pdvPaso(v, -1)), cien = bot('cien', () => pdvZoom(v, 1)), mas = bot('mas', () => pdvPaso(v, 1));
  cien.className = 'z';
  const ajusta = bot('ajusta', () => pdvAjusta(v)), con = bot('con', () => {
    v.conAbierta = !v.conAbierta; v.conEl.classList.toggle('on', v.conAbierta);
    if (v.conAbierta) { pdvConsolaPinta(v); v.conEl.scrollTop = v.conEl.scrollHeight; }
    pdvTextos(v); pdvRegionLuego(v, v.activo);
  });
  bar.append(tt, tabs, menos, cien, mas, ajusta, con);
  const cont = d.createElement('div'); cont.id = 'pdvcont';
  const aviso = d.createElement('div'); aviso.id = 'pdvaviso';
  cont.appendChild(aviso);
  const conEl = d.createElement('div'); conEl.id = 'pdvcon'; conEl.setAttribute('translate', 'no');
  d.body.append(bar, cont, conEl);
  Object.assign(v, { bar, tt, tabs, cont, aviso, conEl, botones: { menos, cien, mas, ajusta, con } });
  pdvLimpia(v);
  cont.addEventListener('wheel', e => {
    if (!(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    pdvZoom(v, v.z * Math.pow(1.0015, -e.deltaY), [e.clientX, e.clientY]);
  }, { passive: false });
  w.addEventListener('resize', () => pdvRegionLuego(v, v.activo));
  d.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey) {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); pdvPaso(v, 1); }
      else if (e.key === '-') { e.preventDefault(); pdvPaso(v, -1); }
      else if (e.key === '0') { e.preventDefault(); pdvZoom(v, 1); }
      return;
    }
    const enBarra = e.target && e.target.closest && e.target.closest('#pdvbar');
    if (e.key === ' ') { if (enBarra) e.target.blur(); manejarTecla(e); return; }
    if (enBarra && e.key === 'Enter') return;
    const k = pdvTecla(e);
    if (k == null || !v.activo) return;
    e.preventDefault();
    v.manda(v.activo.nombre + ' key 1 ' + k + ' ' + (e.shiftKey ? 1 : 0) + ';');
  });
  d.addEventListener('keyup', e => {
    if (e.metaKey || e.ctrlKey || e.key === ' ') return;
    const k = pdvTecla(e);
    if (k == null || !v.activo) return;
    v.manda(v.activo.nombre + ' key 0 ' + k + ' ' + (e.shiftKey ? 1 : 0) + ';');
  });
  w.addEventListener('pagehide', () => pdvCerrar(v, false));
  pdvTextos(v);
  return true;
}
/* La ventana, a la medida del parche la primera vez (lo que dice su .pd). */
function pdvTamVentana(v, cw, ch) {
  const w = v.w; if (!w) return;
  try {
    const bordeW = Math.max(0, w.outerWidth - w.innerWidth), bordeH = Math.max(0, w.outerHeight - w.innerHeight);
    const barra = v.bar ? v.bar.offsetHeight : 30;
    const W = Math.min(screen.availWidth - 40, Math.max(520, cw + 24) + bordeW);
    const H = Math.min(screen.availHeight - 40, Math.max(320, ch + barra + 24) + bordeH);
    w.resizeTo(Math.round(W), Math.round(H));
  } catch (e) { globalThis.calla?.(e) }
}
function pdvPestanas(v) {
  const t = v.tabs; if (!t) return;
  t.textContent = '';
  const Ls = [...v.lienzos.values()].sort((a, b) => (b.raiz ? 1 : 0) - (a.raiz ? 1 : 0));
  if (Ls.length < 2) return;
  for (const L of Ls) {
    const b = v.d.createElement('button');
    b.setAttribute('translate', 'no');
    b.textContent = L.raiz ? (v.nombre || L.titulo || 'main') : (L.titulo || L.nombre);
    if (v.activo === L) b.classList.add('on');
    b.onclick = () => pdvActiva(v, L);
    if (!L.raiz) {
      const x = v.d.createElement('span'); x.className = 'x'; x.textContent = '×';
      x.title = T('Cerrar');
      x.onclick = e => { e.stopPropagation(); v.manda(L.nombre + ' vis 0;'); };
      b.appendChild(x);
    }
    t.appendChild(b);
  }
}
/* Los textos que se traducen (también al cambiar de idioma con la ventana abierta). */
function pdvTextos(v) {
  if (!v || !v.d) return;
  const B = v.botones;
  v.d.title = v.titulo + ' · ' + T('Visor de Pd');
  v.d.documentElement.lang = IDIOMA;
  v.tt.textContent = v.titulo;
  B.menos.textContent = '−'; B.menos.title = T('Alejar') + ' (⌘−)';
  B.mas.textContent = '+'; B.mas.title = T('Acercar') + ' (⌘+)';
  B.cien.textContent = Math.round(v.z * 100) + ' %'; B.cien.title = T('Tamaño real') + ' (⌘0)';
  B.ajusta.textContent = T('VER TODO'); B.ajusta.title = T('Que quepa entero en la ventana');
  B.con.textContent = T('CONSOLA'); B.con.title = T('Lo que el parche escribe con [print] y los errores de Pd');
  B.con.classList.toggle('on', !!v.conAbierta);
  if (v.aviso && v.aviso.style.display !== 'none') v.aviso.textContent = T('Esperando a Pd…');
}

/* ---- La sesión ---- */
const PDV_CLI = {
  enviar: (id, b) => { const v = PDV.get(String(id)); if (v) pdvDatos(v, b); },
  reenganchar: id => { const v = PDV.get(String(id)); if (v) pdvReenganche(v); },
  cerrar: id => { const v = PDV.get(String(id)); if (v) pdvCerrar(v, true); }
};
function pdVerPuede(dev) { return !!(dev && /^(pdbox|pdsynth|pddrums|pdmidi)$/.test(dev.type)); }
/* VER: la ventana se abre en el gesto (si no, el navegador la bloquea); el
   resto puede esperar (el paquete de Pd, en PdMIDI). */
function pdVer(dev) {
  if (!pdVerPuede(dev)) return;
  const id = String(dev.id), v0 = PDV.get(id);
  if (v0 && v0.w && !v0.w.closed) { try { v0.w.focus(); } catch (e) { globalThis.calla?.(e) } return; }
  if (!dev.params.pd) { toast(T('Elige un parche de fábrica o carga uno tuyo')); return; }
  if (dev.type === 'pdmidi' ? !devCanalDe(dev) : !(manejadorDe(dev) || {}).node) { toast(T('Para verlo, el dispositivo tiene que estar en una pista que suene')); return; }
  const v = { id, z: 1, lienzos: new Map(), activo: null, buf: '', dec: new TextDecoder('utf-8'), fin: false,
    con: { lineas: [], parcial: '' }, conAbierta: false, titulo: pdGuiTitulo(dev), nombre: String(dev.params.pdn || ''), medido: false };
  v.manda = t => {
    const g = PD_GUI.get(id);
    if (v.fin || !g || g.cli !== PDV_CLI || !g.node) return;
    g.node.port.postMessage({ t: 'gui', b: new TextEncoder().encode(/\n$/.test(t) ? t : t + '\n') });
  };
  PDV.set(id, v);
  if (!pdvVentana(v, dev)) { PDV.delete(id); return; }
  const g0 = PD_GUI.get(id);
  if (g0) { pdGuiFin(g0, true); toast(T('El visor y EDITAR no caben a la vez: se ha cerrado EDITAR')); }
  pdvEngancha(v, dev);
}
async function pdvEngancha(v, dev) {
  const id = v.id;
  let node = null;
  try {
    if (dev.type === 'pdmidi') {
      await pdPaquete();
      if (PDV.get(id) !== v || v.fin) return;
      const st = PDM.get(dev.id), txt = String(dev.params.pd);
      if (!st || !st.pd || st.txt !== txt || st.pdf !== dev.params.pdf) PDM.set(dev.id, pdmNuevo(dev, txt, st ? st.fin : 0, (P && +P.bpm) || 120));
      if (PDM.get(dev.id).pd) node = pdmGuiNodo(id);
    } else node = (manejadorDe(dev) || {}).node || null;
  } catch (e) { node = null; }
  if (PDV.get(id) !== v || v.fin) return;
  if (!node) { v.aviso.textContent = T('No se ha podido abrir Pd'); return; }
  /* `ver`: el Pd no guarda solo lo que cambia (EDITAR sí): el visor no edita,
     y tocar no tiene que llegar al proyecto */
  const g = { id, node, saludo: null, t1: 0, cli: PDV_CLI, ver: 1 };
  PD_GUI.set(id, g);
  pdRepinta(dev);
  node.port.postMessage({ t: 'gui', abrir: 1, ver: 1 });
}
/* Se acaba: al cerrar su ventana, al quitar el dispositivo o al abrir EDITAR. */
function pdvCerrar(v, cerrarVentana) {
  if (v.fin) return;
  v.fin = true;
  clearTimeout(v.tReg);
  if (PDV.get(v.id) === v) PDV.delete(v.id);
  const g = PD_GUI.get(v.id);
  if (g && g.cli === PDV_CLI) pdGuiFin(g, false);
  if (cerrarVentana && v.w) try { v.w.close(); } catch (e) { globalThis.calla?.(e) }
  pdRepinta(null);
}
/* ---- RotEQ · APRENDER ----
   Con la canción sonando, el worklet captura ROT_APR_S segundos de lo que le
   entra; aquí se prueban, fuera de tiempo real y con la misma cuenta del
   worklet (rotCoefs y la misma cascada), Frecuencia y Q en una rejilla y
   luego alrededor de la mejor. Cada pasada da a la vez el pico de las ocho
   etapas. Gana la que deja el pico más bajo; cada etapa de más tiene que
   ganarse su sitio (0,026 dB). La polaridad no cambia el pico: no se toca.
   Un paso de deshacer; si no baja ni una décima de dB, no toca nada. */
const ROT_APR_S = 3, ROT_APR_Q = [0.5, 0.7, 1, 1.6];
function rotBoton(dev) {
  const bar = el('div', 'swbar');
  const b = el('button', 'sw', 'APRENDER');
  b.title = T('Busca las etapas, la frecuencia y la Q que más bajan el pico, con la canción sonando');
  const h0 = manejadorDe(dev);
  if (h0 && h0.apr) b.classList.add('on');
  b.onclick = () => { rotAprender(dev); b.classList.toggle('on', !!((manejadorDe(dev) || {}).apr)); };
  bar.appendChild(b);
  return bar;
}
function rotAprender(dev) {
  const h = manejadorDe(dev);
  if (!h || !h.node) { toast(T('RotEQ tiene que estar en una pista que suene')); return; }
  if (h.apr) { rotFin(h, null); return; }
  const a = h.apr = { dev, arranco: false, timer: null, cancel: 0 };
  h.node.port.onmessage = e => {
    const m = e.data;
    if (!m || m.t !== 'cap' || h.apr !== a) return;
    clearTimeout(a.timer);
    if (a.arranco && E.playing) stop();
    a.arranco = false;
    rotBuscar(m.l, m.r, m.sr, a).then(r => { if (h.apr === a) rotFin(h, r, 2); });
  };
  if (!E.playing) { play(); a.arranco = true; }
  h.node.port.postMessage({ t: 'cap', n: Math.round(ROT_APR_S * h.node.context.sampleRate) });
  a.timer = setTimeout(() => rotFin(h, null, 1), (ROT_APR_S + 4) * 1000);
}
function rotFin(h, r, avisa) {
  const a = h.apr; if (!a) return;
  clearTimeout(a.timer); h.apr = null; a.cancel = 1;
  try { h.node.port.postMessage({ t: 'capOff' }); } catch (e) { globalThis.calla?.(e) }
  if (a.arranco && E.playing) stop();
  if (r) rotAplicar(a.dev, r);
  /* Sin nada que oír: o la pista calló los tres segundos —APRENDER escucha
     lo que ENTRA en RotEQ, y una pista sin clips no suena aunque suene la
     canción— o no contestó nadie (`avisa` = 1, el reloj). Se dice cuál, y
     con el nombre de la pista: el aviso genérico hacía pensar en un fallo. */
  else if (avisa === 2) {
    const c = typeof devCanalDe === 'function' ? devCanalDe(a.dev) : null;
    const nom = !c ? '' : c === P.master ? T('Máster') : (c.name || '');
    toast(T('«{x}» no ha sonado mientras escuchaba: APRENDER oye lo que entra en RotEQ, con la canción sonando').replace('{x}', nom));
  }
  else if (avisa) toast(T('No ha oído nada: APRENDER escucha mientras suena la canción'));
  if (typeof renderChain === 'function') renderChain();
}
/* El pico de |L| y |R| a la salida de cada etapa (picos[s], s = 1…ROT_MAX). */
function rotPicos(L, R, sr, f, q, picos, desde) {
  const co = rotCoefs(f, q, sr, [0, 0]), b0 = co[0], b1 = co[1];
  const z = new Float64Array(ROT_MAX * 2);
  picos.fill(0);
  for (const X of (R && R !== L ? [L, R] : [L])) {
    z.fill(0);
    for (let i = 0; i < X.length; i++) {
      let x = X[i];
      for (let s = 0; s < ROT_MAX; s++) {
        const j = s * 2, r = b0 * x + z[j];
        z[j] = b1 * x - b1 * r + z[j + 1];
        z[j + 1] = x - b0 * r;
        x = r;
        if (i >= desde) { const v = r < 0 ? -r : r; if (v > picos[s + 1]) picos[s + 1] = v; }
      }
    }
  }
  return picos;
}
async function rotBuscar(L, R, sr, a) {
  const desde = Math.min(L.length >> 2, Math.round(0.05 * sr));
  let p0 = 0;
  for (const X of [L, R]) for (let i = desde; i < X.length; i++) { const v = Math.abs(X[i]); if (v > p0) p0 = v; }
  if (!(p0 > 1e-4)) return null;
  const pk = new Float64Array(ROT_MAX + 1);
  const m = { et: 0, f: 200, q: 0.7, pico: p0, nota: p0 };
  const prueba = (f, q) => {
    rotPicos(L, R, sr, f, q, pk, desde);
    for (let s = 1; s <= ROT_MAX; s++) {
      const nota = pk[s] * (1 + 0.003 * s);
      if (nota < m.nota) Object.assign(m, { et: s, f, q, pico: pk[s], nota });
    }
  };
  const paso = () => new Promise(r => setTimeout(r, 0));
  for (let k = 0; k < 24; k++) for (const q of ROT_APR_Q) {
    if (a && a.cancel) return null;
    prueba(30 * Math.pow(2000 / 30, k / 23), q); await paso();
  }
  if (m.et) {
    const f0 = m.f, q0 = m.q;
    for (let d = -3; d <= 3; d++) for (const qm of [0.8, 1, 1.25]) {
      if (a && a.cancel) return null;
      if (d === 0 && qm === 1) continue;
      prueba(f0 * Math.pow(2, d / 12), Math.max(0.1, Math.min(4, q0 * qm))); await paso();
    }
  }
  return { et: m.et, f: Math.round(m.f), q: Math.round(m.q * 100) / 100, antes: p0, despues: m.pico };
}
function rotAplicar(dev, r) {
  const dB = 20 * Math.log10(r.antes / r.despues);
  if (!r.et || !(dB >= 0.1)) { toast(T('RotEQ no encuentra cómo bajar el pico: no toca nada')); return; }
  H.push();
  const def = k => DEVICES.roteq.p.find(x => x.k === k);
  const ap = (k, v) => { const h = manejadorDe(dev); if (h) h.set(k, v); };
  ponerParam(dev, def('et'), r.et, ap);
  ponerParam(dev, def('f'), r.f, ap);
  ponerParam(dev, def('q'), r.q, ap);
  toast('RotEQ: ' + r.et + ' ' + T(r.et === 1 ? 'etapa' : 'etapas') + ' · ' + r.f + ' Hz · Q ' + r.q.toFixed(2) + ' · ' + T('pico') + ' −' + dB.toFixed(1) + ' dB');
}
function rotLectura(p, sr) {
  const N = Math.max(0, Math.min(ROT_MAX, Math.round(+p.et) || 0)), f = +p.f, co = rotCoefs(f, +p.q, sr);
  const d = 0.001, a = rotFase1(co, f * (1 - d), sr), b = rotFase1(co, f * (1 + d), sr);
  let dph = b - a; dph = Math.atan2(Math.sin(dph), Math.cos(dph));
  const tg = -N * dph / (2 * Math.PI * f * 2 * d) * 1000;
  return N + ' × 360° · ' + tg.toFixed(tg < 10 ? 2 : 1).replace('.', ',') + ' ms · ' + eqfHz(f);
}

/* --------------------------------------------------------------- BANDITO -- */
/* El dado del patrón: cada paso enciende una banda al azar, y una de cada
   cuatro veces, dos. No toca los niveles, la longitud ni la división. */
function bndRandom(dev) {
  for (let i = 1; i <= BND_PASOS; i++) {
    let m = 1 << (1 + Math.floor(Math.random() * 12));
    if (Math.random() < 0.25) m |= 1 << Math.floor(Math.random() * BND_N);
    dev.params['s' + i] = m;
    if (typeof applyDev === 'function') applyDev(dev, 's' + i, m, false);
  }
}
/* LA REJILLA DEL PATRÓN: catorce filas —el paso alto arriba, el paso bajo
   abajo, como en un espectro— por dieciséis pasos. Pulsar una casilla la
   enciende o la apaga, y arrastrar pinta lo mismo que hizo la primera, como
   las casillas de BeatCells. Un trazo, un paso de deshacer. Los pasos no se
   automatizan (son números de catorce bits), así que no pasan por la
   grabación de automatización. */
const BND_CELDA_W = 12, BND_CELDA_H = 9;
function bndRejilla(dev, apply) {
  const caja = el('div', 'bndrej');
  const W = BND_PASOS * BND_CELDA_W, Hh = BND_N * BND_CELDA_H;
  const cv = el('canvas', 'lefovis bndcv');
  cv.width = W * 2; cv.height = Hh * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + Hh + 'px;display:block;'
    + 'border:1px solid var(--bisel);border-radius:2px;cursor:crosshair;touch-action:none';
  cv._dev = dev; cv._dib = 'banditoRej'; cv._hover = null; cv._firma = '';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Patrón de Bandito'));
  const defs = {};
  DEVICES.bandito.p.forEach(d => { defs[d.k] = d; });
  const casilla = ev => {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const c = Math.max(0, Math.min(BND_PASOS - 1, Math.floor((ev.clientX - r.left) / r.width * BND_PASOS)));
    const f = Math.max(0, Math.min(BND_N - 1, Math.floor((ev.clientY - r.top) / r.height * BND_N)));
    return { c, b: BND_N - 1 - f };
  };
  const poner = (c, b, on) => {
    const k = 's' + (c + 1), m0 = Math.round(+dev.params[k] || 0);
    const m = on ? m0 | (1 << b) : m0 & ~(1 << b);
    if (m !== m0) ponerParam(dev, defs[k], m, apply);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const q = casilla(e); if (!q) return;
    e.preventDefault();
    const on = !((Math.round(+dev.params['s' + (q.c + 1)] || 0) >> q.b) & 1);
    H.push();
    poner(q.c, q.b, on);
    arrastre(e, { onMove: ev => { const r = casilla(ev); if (r) { poner(r.c, r.b, on); cv._hover = r; } } });
  };
  cv.onpointermove = ev => {
    const q = casilla(ev);
    cv._hover = q;
    cv.title = q ? T('Paso ') + (q.c + 1) + ' · ' + T(BND_ROT[q.b] === 'PB' ? 'Paso bajo' : BND_ROT[q.b] === 'PA' ? 'Paso alto' : BND_ROT[q.b] + ' Hz') : '';
  };
  cv.onpointerleave = () => { cv._hover = null; };
  caja.appendChild(cv);
  return caja;
}
function bndRejDibujar(g, cv, dev) {
  const p = dev.params, W = cv.width, H = cv.height;
  const n = Math.max(1, Math.min(BND_PASOS, Math.round(+p.pasos) || 1));
  const h = manejadorDe(dev), seq = +p.seq > 0.5;
  const act = seq && h && h.paso >= 0 ? h.paso : -1;
  const hv = cv._hover;
  const ms = []; for (let i = 1; i <= BND_PASOS; i++) ms.push(Math.round(+p['s' + i] || 0));
  const col = colorFam(dev.type) || '#D9432F';
  const firma = ms.join(',') + '|' + n + '|' + act + '|' + seq + '|' + (hv ? hv.c + ':' + hv.b : '') + '|' + W + 'x' + H + '|' + TEMA.n0 + col;
  if (firma === cv._firma) return;
  cv._firma = firma;
  const cw = W / BND_PASOS, rh = H / BND_N;
  g.globalAlpha = 1;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  if (act >= 0 && act < n) { g.fillStyle = tinteFam(dev.type) || 'rgba(217,67,47,.2)'; g.fillRect(act * cw, 0, cw, H); }
  for (let c = 0; c < BND_PASOS; c++) {
    const a = c < n ? (seq ? 1 : 0.6) : 0.25;
    for (let b = 0; b < BND_N; b++) {
      const x = c * cw + 2, y = (BND_N - 1 - b) * rh + 2, w = cw - 4, hh = rh - 4, on = (ms[c] >> b) & 1;
      g.globalAlpha = a;
      g.fillStyle = on ? col : (b === 0 || b === BND_N - 1 ? (TEMA.n3 || '#333') : (TEMA.n2 || '#222'));
      g.fillRect(x, y, w, hh);
    }
  }
  g.globalAlpha = 1;
  if (act >= 0 && act < n) { g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(act * cw + 1, 1, cw - 2, H - 2); }
  if (hv) { g.strokeStyle = TEMA.inkDim || TEMA.n7 || '#AAA'; g.lineWidth = 2; g.strokeRect(hv.c * cw + 1, (BND_N - 1 - hv.b) * rh + 1, cw - 2, rh - 2); }
}

/* -------------------------------------------------------------- EQLIBRUM -- */
/* LA CURVA, y lo que se toca en ella (lo que se ve, en `eqlDibujar`).
   CÓMO SE TOCA: pulsar un punto elige su banda —y repinta el panel, para
   enseñar sus mandos— y arrastrarlo mueve la frecuencia y, si la tiene, la
   ganancia; la rueda encima de un punto, su Q. Fuera de los puntos no pasa
   nada. El rectángulo se toma AL EMPEZAR: elegir otra banda repinta la
   cadena y el lienzo de debajo del puntero deja de ser éste. */
/* EL LARGO DEL VISOR es el de EQ4 y el de Strip, que no se fijan con un número sino con la
   fila de mandos de debajo —el visor ocupa el ancho de la sección, y la sección el de su fila—:
   EQ4, 13 mandos de 50 px con 12 entre grupos y 3 dentro (650 + 48 + 24 = 722); Strip, 10 de
   64 con 9 entre ellos (640 + 81 = 721). EQlibrum no tiene esa fila bajo la curva, así que el
   número se escribe aquí y se comprueba contra aquéllos (`probar_eq_colores`). Sólo el largo:
   el alto sigue en lo que cabe en los 234 de Raids. */
const EQL_VIS_W = 722, EQL_VIS_H = 178, EQL_DB = 18;
const eqlY = (db, H) => H / 2 - db / EQL_DB * (H / 2 - 14);
const eqlDb = (y, H) => (H / 2 - y) / (H / 2 - 14) * EQL_DB;
function eqlPunto(p, i, W, H) {
  const T0 = eqlTipo(p['t' + i]), f = +p['f' + i];
  return [eqfX(Math.max(20, Math.min(20000, f)), W), T0.gan ? eqlY(+p['g' + i] || 0, H) : H / 2];
}
function eqlVisor(dev, apply) {
  const caja = el('div', 'eqlcaja');
  const cv = el('canvas', 'lefovis eqlcv');
  cv.width = EQL_VIS_W * 2; cv.height = EQL_VIS_H * 2;
  cv.style.cssText = 'width:' + EQL_VIS_W + 'px;height:' + EQL_VIS_H + 'px;display:block;'
    + 'border:1px solid var(--bisel);border-radius:2px;touch-action:none';
  cv._dev = dev; cv._dib = 'eqlCurva'; cv._hover = 0; cv._firma = '';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Curva de EQLin'));
  const defs = {};
  DEVICES.eqlibrum.p.forEach(d => { defs[d.k] = d; });
  const dests = {};
  for (let i = 1; i <= EQL_N; i++) ['f', 'g', 'q'].forEach(s => { dests[s + i] = typeof mapDestDeMando === 'function' ? mapDestDeMando(s + i) : ''; });
  const enLienzo = (ev, r) => [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height];
  const cual = (ev, r) => {
    if (!r.width) return 0;
    const [x, y] = enLienzo(ev, r);
    let k = 0, mejor = 26;
    for (let i = 1; i <= EQL_N; i++) {
      const [px, py] = eqlPunto(dev.params, i, cv.width, cv.height), d = Math.hypot(px - x, py - y);
      if (d < mejor) { mejor = d; k = i; }
    }
    return k;
  };
  const poner = (k, v) => {
    const d = defs[k]; v = Math.max(d.min, Math.min(d.max, v));
    if (Math.abs((+dev.params[k] || 0) - v) < 1e-9) return;
    arecTocaDest(dests[k], () => ponerParam(dev, d, v, apply));
    if (typeof mapRefrescar === 'function') mapRefrescar(dests[k], v);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const r = cv.getBoundingClientRect(), i = cual(e, r);
    if (!i) return;
    e.preventDefault();
    H.push();
    const elegir = Math.round(+dev.params.banda || 0) !== i - 1;
    const W2 = cv.width, H2 = cv.height, gan = eqlTipo(dev.params['t' + i]).gan;
    arrastre(e, {
      onMove: ev => {
        const [x, y] = enLienzo(ev, r);
        poner('f' + i, Math.round(eqfF(Math.max(0, Math.min(W2, x)), W2)));
        if (gan) poner('g' + i, Math.round(eqlDb(y, H2) * 10) / 10);
      }
    });
    if (elegir) { dev.params.banda = i - 1; if (typeof renderChain === 'function') renderChain(); }
  };
  cv.onpointermove = ev => {
    const i = cual(ev, cv.getBoundingClientRect());
    if (i === cv._hover) return;
    cv._hover = i;
    cv.style.cursor = i ? 'move' : 'default';
    cv.title = i ? T('Banda ') + i + ' · ' + T('arrastra para moverla; la rueda cambia su Q') : '';
  };
  cv.onpointerleave = () => { cv._hover = 0; cv.style.cursor = 'default'; };
  cv.onwheel = ev => {
    const i = cual(ev, cv.getBoundingClientRect()) || (Math.round(+dev.params.banda || 0) + 1);
    if (!eqlTipo(dev.params['t' + i]).q) return;
    ev.preventDefault();
    if (!cv._rueda || performance.now() - cv._rueda > 600) H.push();
    cv._rueda = performance.now();
    const q = +dev.params['q' + i] || 1;
    poner('q' + i, Math.round(q * Math.pow(2, -Math.sign(ev.deltaY) / 6) * 100) / 100);
  };
  caja.appendChild(cv);
  return ESPBANDAS.poner(caja, cv, dev);
}
/* LOS COLORES DE LAS BANDAS: uno por banda, como en los ecualizadores de
   FabFilter, para saber de un vistazo qué curva es de quién. Salen de tokens
   del tema que ya existen —rojo, naranja, amarillo, ácido, verde, cian, azul
   y morado, en el orden del arco iris—, así que cambian con el tema sin
   escribir ningún color: en Atari son grises, y entonces lo que separa las
   bandas es su número. */
function eqlColor(i) {
  const c = [TEMA.famFx, TEMA.amber, TEMA.famMidi, TEMA.acid, TEMA.verde, TEMA.cyan, TEMA.famAna, TEMA.morado][(i - 1) & 7];
  return c || TEMA.ink || '#EEEEEE';
}
/* LA CURVA, en dos capas. Debajo, cada fotograma, el fondo y el ESPECTRO
   (`drawSpectrum`, el del EQ4 y el Labstrip: las dos ventanas y la retención
   de picos); encima, la CAPA de las curvas, que sólo se rehace cuando cambia
   algo que se ve en ella (`cv._firmaCapa`) y se pega con `drawImage`. Sin
   espectro, ni el fondo se repinta mientras nada cambie.
   La capa: la rejilla; cada banda que hace algo con su propia curva, rellena
   desde 0 dB en su color y con su trazo; la suma del medio —o del estéreo— en
   la tinta, gruesa, y la de los lados en la tinta media y a rayas; y los ocho
   puntos en el color de su banda, con su número, el elegido más grande y los
   apagados huecos. Una banda en el MEDIO o en los LADOS lleva al lado del
   punto la inicial de su canal. */
function eqlCapa(g, W, H, dev, sel, hv) {
  const p = dev.params;
  g.clearRect(0, 0, W, H);
  eqfRejilla(g, W, H, 0, H);
  [-12, -6, 6, 12].forEach(db => { g.fillStyle = TEMA.n2 || '#222'; g.fillRect(0, Math.round(eqlY(db, H)), W, 2); });
  g.fillStyle = TEMA.n3 || '#333'; g.fillRect(0, Math.round(eqlY(0, H)), W, 2);
  /* La leyenda de frecuencias, la misma que la de Strip y EQ4 (el lienzo va al doble: 15 px = 7,5 px). */
  g.font = '600 15px ' + TEMA.mono; g.textBaseline = 'top'; g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
  [[20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k']]
    .forEach(([f, t]) => g.fillText(t, Math.round(eqfX(f, W)) + 6, 6));
  g.textBaseline = 'alphabetic';
  const y0 = eqlY(0, H), yDe = db => Math.max(2, Math.min(H - 2, eqlY(db, H)));
  for (let i = 1; i <= EQL_N; i++) {
    if (eqlNeutra(p, i)) continue;
    const t = p['t' + i], f0 = +p['f' + i], gn = +p['g' + i], q = +p['q' + i], c = eqlColor(i);
    g.beginPath(); g.moveTo(0, y0);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, yDe(20 * Math.log10(Math.max(1e-6, eqlBanda(t, f0, gn, q, eqfF(x, W))))));
    g.lineTo(W, y0); g.closePath();
    g.globalAlpha = 0.16; g.fillStyle = c; g.fill();
    g.beginPath();
    for (let x = 0; x <= W; x += 4) {
      const y = yDe(20 * Math.log10(Math.max(1e-6, eqlBanda(t, f0, gn, q, eqfF(x, W)))));
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.globalAlpha = 0.75; g.strokeStyle = c; g.lineWidth = 2; g.stroke();
    g.globalAlpha = 1;
  }
  let hayMS = false;
  for (let i = 1; i <= EQL_N; i++) if (!eqlNeutra(p, i) && Math.round(+p['c' + i] || 0) > 0) hayMS = true;
  const tinta = TEMA.ink || TEMA.n9 || '#EEE', media = TEMA.inkMed || TEMA.n8 || '#BBB';
  const curva = (c, color, ancho, raya) => {
    g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya || []); g.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const y = yDe(20 * Math.log10(Math.max(1e-6, eqlMag(p, eqfF(x, W), c))));
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
    g.setLineDash([]);
  };
  if (hayMS) curva(1, media, 2.4, [12, 8]);
  curva(0, tinta, 3.2);
  g.font = 'bold 15px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= EQL_N; i++) {
    const [x, y] = eqlPunto(p, i, W, H), on = +p['on' + i] > 0.5, r = i === sel ? 13 : 10, c = eqlColor(i);
    g.beginPath(); g.arc(x, y, r, 0, 6.2832);
    g.fillStyle = on ? c : (TEMA.n0 || '#0C0E10');
    g.fill();
    g.lineWidth = i === sel || i === hv ? 3 : 2;
    g.strokeStyle = on ? tinta : c;
    if (i === sel || i === hv || !on) g.stroke();
    g.fillStyle = on ? (TEMA.n0 || '#000') : c;
    g.fillText(String(i), x, y + 1);
    const ca = Math.round(+p['c' + i] || 0);
    if (on && ca > 0) {
      g.font = 'bold 13px ' + TEMA.mono; g.fillStyle = c;
      g.fillText(T(EQL_CANALES[ca]).charAt(0), x + r + 8, y - r);
      g.font = 'bold 15px ' + TEMA.mono;
    }
  }
  g.textAlign = 'left'; g.textBaseline = 'top'; g.font = '16px ' + TEMA.mono; g.fillStyle = TEMA.inkDim || TEMA.n7 || '#999';
  g.fillText('±' + EQL_DB + ' dB', 8, 6);
  if (hayMS) {
    /* La leyenda, con la muestra de cada trazo delante de su nombre. */
    g.textAlign = 'right';
    const lados = T('LADOS'), medio = T('MEDIO'), wl = g.measureText(lados).width, wm = g.measureText(medio).width;
    let x = W - 10;
    g.fillStyle = media; g.fillText(lados, x, 6); x -= wl + 8;
    g.strokeStyle = media; g.lineWidth = 2.4; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(x - 24, 14); g.lineTo(x, 14); g.stroke(); g.setLineDash([]);
    x -= 24 + 18;
    g.fillStyle = tinta; g.fillText(medio, x, 6); x -= wm + 8;
    g.strokeStyle = tinta; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x - 24, 14); g.lineTo(x, 14); g.stroke();
  }
}
function eqlDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params;
  const sel = Math.round(+p.banda || 0) + 1, hv = cv._hover || 0;
  const espec = Math.round(+p.spec || 0) > 0;
  const claves = []; for (let i = 1; i <= EQL_N; i++) ['on', 't', 'f', 'g', 'q', 'c'].forEach(s => claves.push(+p[s + i]));
  const colores = []; for (let i = 1; i <= EQL_N; i++) colores.push(eqlColor(i));
  const firma = [W, H, sel, hv, claves.join(','), TEMA.n0, TEMA.ink, TEMA.inkMed, colores.join(','), typeof IDIOMA !== 'undefined' ? IDIOMA : 'es'].join('|');
  if (!espec && firma === cv._firma) return;
  let capa = cv._capa;
  if (!capa || capa.width !== W || capa.height !== H) {
    capa = cv._capa = document.createElement('canvas'); capa.width = W; capa.height = H; cv._firmaCapa = '';
  }
  if (cv._firmaCapa !== firma) { eqlCapa(capa.getContext('2d'), W, H, dev, sel, hv); cv._firmaCapa = firma; }
  cv._firma = espec ? '' : firma;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  cv._espectro = espec ? drawSpectrum(g, dev, W, H) : false;
  g.drawImage(capa, 0, 0);
}

/* Los rótulos que no tenían inglés. Los que dependen de un número se declaran
   uno a uno, como «Destino 1»: el nombre de un parámetro llega entero a `T()`. */
(function () {
  const en = {
    'Realce': 'Boost', 'Secuencia': 'Sequence', 'PATRÓN': 'PATTERN', 'ROTACIÓN': 'ROTATION', 'CURVA': 'CURVE',
    'Previo': 'Preamp',
    'MEDIO': 'MID', 'LADOS': 'SIDES', 'ABIERTO': 'OPEN', 'SIN ROTACIÓN': 'NO ROTATION',
    'Mando de Shavr': 'Shavr knob', 'Patrón de Bandito': 'Bandito pattern', 'Curva de EQLin': 'EQLin curve',
    'arrastra para moverla; la rueda cambia su Q': 'drag to move it; the wheel changes its Q',
    'Sortea el patrón de los dieciséis pasos. No toca los niveles, la longitud ni la división.':
      'Rolls the pattern of the sixteen steps. Leaves the levels, the length and the division alone.',
    'Banda ': 'Band ', '12 dB': '12 dB', '24 dB': '24 dB'
  };
  for (let i = 1; i <= EQL_N; i++) {
    en['BANDA ' + i] = 'BAND ' + i; en['Banda ' + i] = 'Band ' + i; en['Tipo ' + i] = 'Type ' + i;
    en['Frecuencia ' + i] = 'Frequency ' + i; en['Ganancia ' + i] = 'Gain ' + i; en['Q ' + i] = 'Q ' + i; en['Canal ' + i] = 'Channel ' + i;
  }
  /* Los rótulos cortos de los deslizadores —1K, 1K4…— y los cuatro nombres,
     con entrada idéntica: no se traducen, pero el guardián de idioma los
     contaría como huecos. */
  BND_ROT.forEach(r => { if (r !== 'PB' && r !== 'PA') { en['Banda de ' + r + ' Hz'] = r + ' Hz band'; en[r + ' Hz'] = r + ' Hz'; en[r] = r; } });
  ['Bandito', 'EQLin', 'RotEQ', 'Shavr'].forEach(x => { en[x] = x; });
  /* Los tipos de EQlibrum ya están en inglés: entrada idéntica, por lo mismo. */
  EQL_TIPOS.forEach(x => { en[x] = x; });
  Object.keys(en).forEach(k => { if (EN[k] === undefined) EN[k] = en[k]; });
})();

})(); // ── fin de los nombres propios
