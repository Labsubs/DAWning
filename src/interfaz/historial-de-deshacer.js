/* ============================================================================
   ==== HISTORIAL DE DESHACER ====
   Las fotos ya existían en H (`u` = estado ANTES de cada cambio, `r` = lo
   deshecho). Aquí se les da nombre y se puede saltar a cualquiera.

   LA LÍNEA. Un solo eje: u ++ [estado vivo] ++ r invertida. La posición actual
   es u.length. Saltar al paso j no «deshace j veces»: reparte esa misma línea
   otra vez —lo que queda a la izquierda de j es `u`, lo de la derecha `r`— y
   repone la foto j. Así rehacer sigue entero: puedes saltar atrás y volver
   adelante, o saltar a un paso «futuro» ya deshecho.

   EL NOMBRE. H.push() se llama ~360 veces ANTES de cambiar y no sabe qué va a
   cambiar, así que el nombre sale de comparar dos fotos vecinas: qué pista,
   dispositivo, parámetro o clip es distinto. Nada de editar los 360 sitios.
   H.push('Texto') puede dar un nombre explícito (se guarda por la foto de
   antes); mcpApilar marca los pasos del agente con un prefijo.
   Cada comparación se guarda (pares antes/después) y el cálculo se reparte en
   tandas de ~12 ms, para que abrir el panel con 100 pasos no congele nada.
   Desde el 19-dic-2026 las fotos van por pista (`H.foto()`): para nombrar un
   paso sólo se leen las pistas que no son el mismo texto.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { fmtPos, fmtHMS, fmtSMPTE, fmtReloj, relojMarca, prRejilla, prSnap, prCasilla, prTope, prDuplicar, resolverSolapes });
Object.defineProperties(globalThis, { HIST: { get: () => HIST, enumerable: true, configurable: true }, FILES: { get: () => FILES, enumerable: true, configurable: true }, PEAKS: { get: () => PEAKS, enumerable: true, configurable: true }, PICOS_VER: { get: () => PICOS_VER, set: v => { PICOS_VER = v; }, enumerable: true, configurable: true }, DIRH: { get: () => DIRH, set: v => { DIRH = v; }, enumerable: true, configurable: true }, PROJH: { get: () => PROJH, set: v => { PROJH = v; }, enumerable: true, configurable: true }, toast: { get: () => toast, set: v => { toast = v; }, enumerable: true, configurable: true }, RELOJ: { get: () => RELOJ, set: v => { RELOJ = v; }, enumerable: true, configurable: true }, SNAP_OFF: { get: () => SNAP_OFF, set: v => { SNAP_OFF = v; }, enumerable: true, configurable: true }, snap: { get: () => snap, set: v => { snap = v; }, enumerable: true, configurable: true }, PR_MIN_LEN: { get: () => PR_MIN_LEN, enumerable: true, configurable: true } });
H.etq = new Map();              // foto de ANTES → { txt } | { pre }
H.saltar = function (j) {
  const linea = this.u.concat([this.foto()], this.r.slice().reverse());
  const pos = this.u.length;
  if (!(j >= 0 && j < linea.length) || j === pos) return false;
  const u = linea.slice(0, j), r = linea.slice(j + 1).reverse();
  this.u.length = 0; u.forEach(s => this.u.push(s));
  this.r.length = 0; r.forEach(s => this.r.push(s));
  this.apply(linea[j]);
  if (typeof marcarModificado === 'function') marcarModificado();
  return true;
};
H.linea = function () {
  return { t: this.u.concat([this.foto()], this.r.slice().reverse()), pos: this.u.length };
};

const HIST = {
  parseados: new Map(),         // foto → objeto
  pares: new Map(),             // antes → Map(después → descriptor)
  abierto: false, el: null, lista: null, tanda: 0, pend: false,
  nombre: d => (DEVICES[d.type] || INSTS[d.type] || MIDIFX[d.type] || {}).n || d.type,
  parse(s) {
    if (H.esFoto(s)) return H.objeto(s);      // una foto entera no se guarda leída: ocuparía lo que ya no ocupa
    let o = this.parseados.get(s);
    if (!o) { try { o = JSON.parse(s); } catch (e) { o = {}; } this.parseados.set(s, o); }
    return o;
  },
  num(v) { return String(Math.round(v * 100) / 100).replace('.', IDIOMA === 'en' ? '.' : ','); },
  db(v) { return String(Math.round(v * 10) / 10).replace('.', IDIOMA === 'en' ? '.' : ','); },
  onoff: v => v ? 'activado' : 'desactivado',
  igual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  /* Qué distingue un dispositivo (o un instrumento) de su versión anterior. */
  dispositivo(d0, d1, x, ds) {
    const n = this.nombre(d1);
    if (!!d0.on !== !!d1.on) { ds.push({ k: '{n} de {x}: {v}', n, x, v: this.onoff(d1.on !== false) }); return; }
    const def = DEVICES[d1.type] || INSTS[d1.type] || MIDIFX[d1.type] || { p: [] };
    const ks = Object.keys(Object.assign({}, d0.params, d1.params)).filter(k => !this.igual((d0.params || {})[k], (d1.params || {})[k]));
    if (!ks.length) return;
    if (ks.length > 1) { ds.push({ k: '{n}: varios parámetros', n }); return; }
    const p = (def.p || []).find(q => q.k === ks[0]);
    const v = (d1.params || {})[ks[0]];
    ds.push({ k: '{p} de {n}: {v}', p: p && p.n ? p.n : ks[0], n,
      v: typeof v === 'number' ? this.num(v) : typeof v === 'boolean' ? this.onoff(v) : typeof v === 'string' ? v : '…' });
  },
  cadena(c0, c1, x, ds) {
    c0 = c0 || []; c1 = c1 || [];
    const i0 = c0.map(d => d.id), i1 = c1.map(d => d.id);
    const nuevos = c1.filter(d => i0.indexOf(d.id) < 0), idos = c0.filter(d => i1.indexOf(d.id) < 0);
    nuevos.forEach(d => ds.push({ k: 'Dispositivo añadido: {n} en {x}', n: this.nombre(d), x }));
    idos.forEach(d => ds.push({ k: 'Dispositivo quitado: {n} de {x}', n: this.nombre(d), x }));
    if (nuevos.length || idos.length) return;
    const m0 = i0.join(), m1 = i1.join();
    if (m0 !== m1) {
      const j = i1.findIndex((id, q) => id !== i0[q]);
      ds.push({ k: 'Dispositivo movido en {x}: {n}', x, n: this.nombre(c1[j]) });
      return;
    }
    c1.forEach((d, q) => { if (!this.igual(c0[q], d)) this.dispositivo(c0[q], d, x, ds); });
  },
  clips(t0, t1, x, ds) {
    const a = t0.clips || [], b = t1.clips || [];
    const ia = new Map(a.map(c => [c.id, c])), ib = new Map(b.map(c => [c.id, c]));
    const mas = b.filter(c => !ia.has(c.id)).length, menos = a.filter(c => !ib.has(c.id)).length;
    if (mas) ds.push({ k: 'Clips añadidos en {x}: {v}', x, v: mas });
    if (menos) ds.push({ k: 'Clips borrados en {x}: {v}', x, v: menos });
    if (mas || menos) return;
    for (const c of b) {
      const o = ia.get(c.id);
      if (!o || this.igual(o, c)) continue;
      if (o.start !== c.start && o.len === c.len && this.igual(o.notes, c.notes)) ds.push({ k: 'Clip movido en {x}', x });
      else if (o.len !== c.len && this.igual(o.notes, c.notes)) ds.push({ k: 'Clip redimensionado en {x}', x });
      else if (!this.igual(o.notes, c.notes)) ds.push({ k: 'Notas editadas en {x}', x });
      else ds.push({ k: 'Clip editado en {x}', x });
      return;
    }
  },
  canal(t0, t1, x, ds, master) {
    if (t0.name !== t1.name) ds.push({ k: 'Pista renombrada: {x} → {y}', x: t0.name, y: t1.name });
    if (t0.vol !== t1.vol) ds.push({ k: 'Volumen de {x}: {v} dB', x, v: this.db(t1.vol || 0) });
    if (t0.pan !== t1.pan) ds.push({ k: 'Panorama de {x}: {v}', x, v: this.num(t1.pan || 0) });
    if (!!t0.mute !== !!t1.mute) ds.push({ k: 'Silencio de {x}: {v}', x, v: this.onoff(t1.mute) });
    if (!!t0.solo !== !!t1.solo) ds.push({ k: 'Solo de {x}: {v}', x, v: this.onoff(t1.solo) });
    if (!!t0.arm !== !!t1.arm) ds.push({ k: 'Armado de {x}: {v}', x, v: this.onoff(t1.arm) });
    if (!this.igual(t0.sends, t1.sends)) {
      const q = (t1.sends || []).findIndex((v, i) => v !== (t0.sends || [])[i]);
      ds.push({ k: 'Envío de {x}: {v} dB', x, v: this.db((t1.sends || [])[q] || 0) });
    }
    this.cadena(t0.chain, t1.chain, x, ds);
    this.cadena(t0.midiChain, t1.midiChain, x, ds);
    if (!this.igual(t0.inst, t1.inst)) {
      if (!t1.inst) ds.push({ k: 'Instrumento de {x} quitado', x });
      else if (!t0.inst || t0.inst.id !== t1.inst.id) ds.push({ k: 'Instrumento de {x}: {n}', x, n: this.nombre(t1.inst) });
      else this.dispositivo(t0.inst, t1.inst, x, ds);
    }
    if (!master) this.clips(t0, t1, x, ds);
    if (!this.igual(t0.auto, t1.auto)) ds.push({ k: 'Automatización de {x}', x });
    if (!this.igual(t0.slots, t1.slots)) ds.push({ k: 'Lanzador: {x}', x });
  },
  /* Descriptor de lo que cambió entre dos fotos. null = no hay diferencia.
     Con dos fotos por pista, las pistas sólo se leen si no son el mismo texto
     (`c`: lo ya leído, texto → objeto, lo comparte la Bitácora). */
  describir(sa, sb, c) {
    const lee = x => { if (!c) return JSON.parse(x); let o = c.get(x); if (o === undefined) { o = JSON.parse(x); c.set(x, o); } return o; };
    const partidas = H.esPartida(sa) && H.esPartida(sb);
    const a = partidas ? lee(sa.a + '[]' + sa.z) : this.parse(sa), b = partidas ? lee(sb.a + '[]' + sb.z) : this.parse(sb), ds = [];
    /* Una lista de pistas: sus ids, cada pista leída cuando hace falta y, en
       una foto partida, su texto para compararla sin leerla. */
    const lista = (f, o, lado) => partidas && lado === 'tracks'
      ? { ids: f.ids, n: f.p.length, obj: i => lee(f.p[i]), txt: i => f.p[i] }
      : { ids: (o[lado] || []).map(t => t.id), n: (o[lado] || []).length, obj: i => o[lado][i], txt: null };
    ['tracks', 'returns'].forEach(lado => {
      const la = lista(sa, a, lado), lb = lista(sb, b, lado);
      const ia = la.ids, ib = lb.ids;
      ib.forEach((id, i) => { if (ia.indexOf(id) < 0) ds.push({ k: 'Pista añadida: {x}', x: lb.obj(i).name }); });
      ia.forEach((id, i) => { if (ib.indexOf(id) < 0) ds.push({ k: 'Pista borrada: {x}', x: la.obj(i).name }); });
      if (ds.length) return;
      if (ia.join() !== ib.join()) { ds.push({ k: 'Pistas reordenadas' }); return; }
      const tocadas = [];
      for (let i = 0; i < lb.n; i++) if (la.txt ? la.txt(i) !== lb.txt(i) : !this.igual(la.obj(i), lb.obj(i))) tocadas.push(i);
      if (tocadas.length > 1) { ds.push({ k: 'Cambios en {v} pistas', v: tocadas.length }); return; }
      tocadas.forEach(i => { const t = lb.obj(i); this.canal(la.obj(ia.indexOf(ib[i])), t, t.name, ds, false); });
    });
    if (!ds.length && !this.igual(a.master, b.master)) this.canal(a.master || {}, b.master || {}, '\u0001M', ds, true);
    if (!ds.length) {
      const dif = k => !this.igual(a[k], b[k]);
      if (dif('bpm') || dif('tempo')) ds.push({ k: 'Tempo: {v}', v: this.num(b.bpm) });
      else if (dif('key')) ds.push({ k: 'Tonalidad del proyecto' });
      else if (dif('name')) ds.push({ k: 'Nombre del proyecto' });
      else if (dif('loop')) ds.push({ k: 'Región de bucle' });
      else if (dif('groove')) ds.push({ k: 'Groove del proyecto' });
      else if (dif('sigN') || dif('sigD') || dif('compases')) ds.push({ k: 'Compás del proyecto' });
      else if (dif('marcas')) ds.push({ k: 'Marcadores editados' });
      else if (!H.igual(sa, sb)) ds.push({ k: 'Cambio en el proyecto' });
    }
    if (!ds.length) return null;
    const d = Object.assign({}, ds[0]);
    if (ds.length > 1) d.mas = ds.length - 1;
    return d;
  },
  texto(d) {
    if (!d) return T('Sin cambios visibles');
    const x = v => v === '\u0001M' ? T('Máster') : v;
    let s = T(d.k).replace(/\{(\w)\}/g, (m, c) => {
      const v = d[c];
      if (v == null) return m;
      return c === 'v' && (v === 'activado' || v === 'desactivado') ? T(v) : c === 'p' ? T(String(v)) : x(String(v));
    });
    if (d.mas) s += ' (+' + d.mas + ')';
    return s;
  },
  /* El nombre de la entrada i (el cambio que llevó de t[i-1] a t[i]). */
  nombreDe(t, i) {
    const antes = t[i - 1], e = H.etq.get(antes);
    if (e && e.txt) return T(e.txt);
    let m = this.pares.get(antes);
    if (!m) { m = new Map(); this.pares.set(antes, m); }
    let d = m.get(t[i]);
    if (d === undefined) { d = this.describir(antes, t[i]); m.set(t[i], d); }
    return (e && e.pre ? T('Agente') + ' · ' : '') + this.texto(d);
  },
  listo(t, i) {
    const antes = t[i - 1], e = H.etq.get(antes);
    if (e && e.txt) return true;
    const m = this.pares.get(antes);
    return !!(m && m.has(t[i]));
  },
  podar(t) {
    const vivas = new Set(t);
    [this.parseados, this.pares, H.etq].forEach(m => [...m.keys()].forEach(k => { if (!vivas.has(k)) m.delete(k); }));
  },

  /* ---- panel ---- */
  programar() {
    if (!this.abierto || this.pend) return;
    this.pend = true;
    setTimeout(() => { this.pend = false; this.pintar(); }, 30);
  },
  pintar() {
    if (!this.abierto || !this.lista) return;
    const { t, pos } = H.linea();
    this.podar(t);
    const mia = ++this.tanda;
    const lista = this.lista;
    const todo = () => {
      if (mia !== this.tanda || !this.abierto) return;
      const t0 = performance.now();
      let i = t.length - 1;
      for (; i >= 1; i--) {
        if (this.listo(t, i)) continue;
        if (performance.now() - t0 > 12) break;
        this.nombreDe(t, i);
      }
      this.dibujar(t, pos, i >= 1);
      if (i >= 1) setTimeout(todo, 0);
    };
    todo();
  },
  dibujar(t, pos, faltan) {
    const lista = this.lista;
    const vistos = lista.scrollTop;
    const filas = [];
    for (let i = t.length - 1; i >= 0; i--) {
      const nom = i === 0 ? T('Estado más antiguo') : (this.listo(t, i) ? this.nombreDe(t, i) : '…');
      filas.push('<button type="button" class="histit' + (i === pos ? ' act' : '') + (i > pos ? ' fut' : '') +
        '" data-j="' + i + '" title="' + esc0(T('Saltar a este paso')) + '"><span class="histn">' + i +
        '</span><span class="histt">' + esc0(nom) + '</span>' + (i === pos ? '<i>' + esc0(T('Estado actual')) + '</i>' : '') + '</button>');
    }
    lista.innerHTML = filas.join('');
    lista.scrollTop = vistos;
    if (!this.alineado) {
      const a = lista.querySelector('.act');
      if (a) a.scrollIntoView({ block: 'nearest' });
      this.alineado = true;
    }
  },
  abrir() {
    if (this.abierto) return;
    const el = document.createElement('div');
    el.className = 'histpanel'; el.id = 'histPanel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Historial de deshacer'));
    el.innerHTML = '<div class="histcab"><b>' + esc0(T('Historial de deshacer')) + '</b>' +
      '<button type="button" class="histx" aria-label="' + esc0(T('Cerrar')) + '" title="' + esc0(T('Cerrar')) + '">×</button></div>' +
      '<p class="histayuda">' + esc0(T('Haz clic en un paso para volver a él. Rehacer sigue disponible.')) + '</p>' +
      '<div class="histlista"></div>';
    document.body.appendChild(el);
    this.el = el; this.lista = el.querySelector('.histlista'); this.abierto = true; this.alineado = false;
    el.querySelector('.histx').onclick = () => this.cerrar();
    el.querySelector('.histcab').addEventListener('pointerdown', e => {
      if (e.target.closest('.histx')) return;
      const r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
      arrastre(e, { onMove: ev => {
        el.style.left = Math.max(0, Math.min(innerWidth - 80, r.left + ev.clientX - x0)) + 'px';
        el.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + ev.clientY - y0)) + 'px';
      } });
    });
    this.lista.addEventListener('click', e => {
      const b = e.target.closest('.histit'); if (!b) return;
      const j = +b.dataset.j;
      if (H.saltar(j)) toast(T('Saltado al paso {x}').replace('{x}', j));
    });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.cerrar(); } });
    H.alCambiar = () => this.programar();
    this.pintar();
  },
  cerrar() {
    if (!this.abierto) return;
    this.abierto = false; this.tanda++;
    H.alCambiar = null;
    if (this.el) this.el.remove();
    this.el = this.lista = null;
    this.parseados.clear(); this.pares.clear();
  },
  conmutar() { this.abierto ? this.cerrar() : this.abrir(); }
};

(() => {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });
  nuevo(EN, {
    'Historial de deshacer': 'Undo history', 'Historial de deshacer…': 'Undo history…',
    'Estado más antiguo': 'Oldest state', 'Estado actual': 'Current state', 'Sin cambios visibles': 'No visible changes',
    'Saltar a este paso': 'Jump to this step', 'Saltado al paso {x}': 'Jumped to step {x}',
    'Haz clic en un paso para volver a él. Rehacer sigue disponible.': 'Click a step to go back to it. Redo stays available.',
    'Agente': 'Agent', 'activado': 'on', 'desactivado': 'off',
    'Pista añadida: {x}': 'Track added: {x}', 'Pista borrada: {x}': 'Track deleted: {x}', 'Pistas reordenadas': 'Tracks reordered',
    'Pista renombrada: {x} → {y}': 'Track renamed: {x} → {y}', 'Cambios en {v} pistas': 'Changes on {v} tracks',
    'Volumen de {x}: {v} dB': 'Volume of {x}: {v} dB', 'Panorama de {x}: {v}': 'Pan of {x}: {v}',
    'Silencio de {x}: {v}': 'Mute of {x}: {v}', 'Solo de {x}: {v}': 'Solo of {x}: {v}', 'Armado de {x}: {v}': 'Arm of {x}: {v}',
    'Envío de {x}: {v} dB': 'Send of {x}: {v} dB',
    'Dispositivo añadido: {n} en {x}': 'Device added: {n} on {x}', 'Dispositivo quitado: {n} de {x}': 'Device removed: {n} from {x}',
    'Dispositivo movido en {x}: {n}': 'Device moved on {x}: {n}', '{n} de {x}: {v}': '{n} on {x}: {v}',
    '{p} de {n}: {v}': '{p} of {n}: {v}', '{n}: varios parámetros': '{n}: several parameters',
    'Instrumento de {x}: {n}': 'Instrument of {x}: {n}', 'Instrumento de {x} quitado': 'Instrument of {x} removed',
    'Clips añadidos en {x}: {v}': 'Clips added on {x}: {v}', 'Clips borrados en {x}: {v}': 'Clips deleted on {x}: {v}',
    'Clip movido en {x}': 'Clip moved on {x}', 'Clip redimensionado en {x}': 'Clip resized on {x}',
    'Notas editadas en {x}': 'Notes edited on {x}', 'Clip editado en {x}': 'Clip edited on {x}',
    'Automatización de {x}': 'Automation of {x}', 'Lanzador: {x}': 'Launcher: {x}',
    'Tempo: {v}': 'Tempo: {v}', 'Tonalidad del proyecto': 'Project key', 'Nombre del proyecto': 'Project name',
    'Región de bucle': 'Loop region', 'Groove del proyecto': 'Project groove', 'Compás del proyecto': 'Project time signature',
    'Marcadores editados': 'Markers edited', 'Cambio en el proyecto': 'Project change'
  });
  nuevo(CATALA, {
    'Historial de deshacer': 'Historial de desfer', 'Historial de deshacer…': 'Historial de desfer…',
    'Estado más antiguo': 'Estat més antic', 'Estado actual': 'Estat actual', 'Sin cambios visibles': 'Sense canvis visibles',
    'Saltar a este paso': 'Salta a aquest pas', 'Saltado al paso {x}': 'Saltat al pas {x}',
    'Haz clic en un paso para volver a él. Rehacer sigue disponible.': 'Fes clic en un pas per tornar-hi. Refer continua disponible.',
    'Agente': 'Agent', 'activado': 'activat', 'desactivado': 'desactivat',
    'Pista añadida: {x}': 'Pista afegida: {x}', 'Pista borrada: {x}': 'Pista esborrada: {x}', 'Pistas reordenadas': 'Pistes reordenades',
    'Pista renombrada: {x} → {y}': 'Pista reanomenada: {x} → {y}', 'Cambios en {v} pistas': 'Canvis a {v} pistes',
    'Volumen de {x}: {v} dB': 'Volum de {x}: {v} dB', 'Panorama de {x}: {v}': 'Panoràmica de {x}: {v}',
    'Silencio de {x}: {v}': 'Silenci de {x}: {v}', 'Solo de {x}: {v}': 'Solo de {x}: {v}', 'Armado de {x}: {v}': 'Armat de {x}: {v}',
    'Envío de {x}: {v} dB': 'Enviament de {x}: {v} dB',
    'Dispositivo añadido: {n} en {x}': 'Dispositiu afegit: {n} a {x}', 'Dispositivo quitado: {n} de {x}': 'Dispositiu tret: {n} de {x}',
    'Dispositivo movido en {x}: {n}': 'Dispositiu mogut a {x}: {n}', '{n} de {x}: {v}': '{n} a {x}: {v}',
    '{p} de {n}: {v}': '{p} de {n}: {v}', '{n}: varios parámetros': '{n}: diversos paràmetres',
    'Instrumento de {x}: {n}': 'Instrument de {x}: {n}', 'Instrumento de {x} quitado': 'Instrument de {x} tret',
    'Clips añadidos en {x}: {v}': 'Clips afegits a {x}: {v}', 'Clips borrados en {x}: {v}': 'Clips esborrats a {x}: {v}',
    'Clip movido en {x}': 'Clip mogut a {x}', 'Clip redimensionado en {x}': 'Clip redimensionat a {x}',
    'Notas editadas en {x}': 'Notes editades a {x}', 'Clip editado en {x}': 'Clip editat a {x}',
    'Automatización de {x}': 'Automatització de {x}', 'Lanzador: {x}': 'Llançador: {x}',
    'Tempo: {v}': 'Tempo: {v}', 'Tonalidad del proyecto': 'Tonalitat del projecte', 'Nombre del proyecto': 'Nom del projecte',
    'Región de bucle': 'Regió de bucle', 'Groove del proyecto': 'Groove del projecte', 'Compás del proyecto': 'Compàs del projecte',
    'Marcadores editados': 'Marcadors editats', 'Cambio en el proyecto': 'Canvi al projecte'
  });
})();

const FILES = new Map();     // nombre → FileSystemFileHandle | File
const PEAKS = new Map();     // bufId → Float32Array
/* Cuántas pirámides de picos se han hecho: cada una lleva la suya en `v`, y
   la firma del dibujo de un clip en el arreglo la lleva (ver renderLanes). */
let PICOS_VER = 0;
let DIRH = null, PROJH = null;

/* ---------- utilidades ---------- */
function toast(m, ms = 2600) {
  /* Único punto por el que pasan los 197 avisos. Los que llevan un dato pegado
     —«Tempo detectado: 128»— no casan enteros con el diccionario, así que en
     esos el literal va envuelto en `T()` en su sitio de llamada y aquí vuelve
     a pasar sin encontrar nada, que no cuesta nada. */
  const t = $('#toast'); t.textContent = T(m); t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), ms);
}
function fmtPos(b) {
  const r = barraEn(b);
  return `${r.bar + 1}.${Math.floor(r.pulso) + 1}.${Math.floor((b % 1) * 4) + 1}`;
}
/* ---------- EL CONTADOR EN TRES FORMATOS (13-dic-2026) ----------
   Lo pidió Lord Labsubs: el contador de la barra, además de compás.pulso,
   en horas:minutos:segundos y en código SMPTE con los fps elegibles. Clic en
   el contador pasa al siguiente formato; botón derecho, la lista y los fps.
   Sólo cambia `#pos`: `fmtPos` sigue en compases, porque lo usan los avisos,
   las etiquetas y el MCP, que hablan de posiciones del proyecto.
   Los segundos salen de `tempoB2S`, así que siguen la curva de tempo, igual
   que el reloj que se le manda a una superficie Mackie (ver `mcuReloj`).
   SMPTE: [id, fotogramas por segundo reales, nominales, ¿drop frame?]. El
   29,97 DF salta los fotogramas 0 y 1 de cada minuto que no acaba en 0, y su
   separador de fotogramas es «;», como manda la norma. */
const RELOJ_FPS = [['23.976', 24000 / 1001, 24, 0], ['24', 24, 24, 0], ['25', 25, 25, 0],
  ['29.97df', 30000 / 1001, 30, 1], ['29.97', 30000 / 1001, 30, 0], ['30', 30, 30, 0]];
const RELOJ_FMT = ['compases', 'tiempo', 'smpte'];
let RELOJ = { fmt: 'compases', fps: '25' };
try {
  const g = JSON.parse(localStorage.getItem('dawning.reloj') || 'null');
  if (g && RELOJ_FMT.includes(g.fmt)) RELOJ.fmt = g.fmt;
  if (g && RELOJ_FPS.some(f => f[0] === g.fps)) RELOJ.fps = g.fps;
} catch (e) { globalThis.calla?.(e) }
const dosC = n => String(n).padStart(2, '0');
function fmtHMS(s) {
  const ms = Math.floor(Math.max(0, s) * 1000 + 1e-6);
  return Math.floor(ms / 3600000) + ':' + dosC(Math.floor(ms / 60000) % 60) + ':' + dosC(Math.floor(ms / 1000) % 60)
    + '.' + String(ms % 1000).padStart(3, '0');
}
function fmtSMPTE(s, id) {
  const f = RELOJ_FPS.find(x => x[0] === id) || RELOJ_FPS[2], nom = f[2];
  let n = Math.floor(Math.max(0, s) * f[1] + 1e-6);
  if (f[3]) {                       // drop frame: 17982 fotogramas cada diez minutos
    const d = Math.floor(n / 17982), m = n % 17982;
    n += 18 * d + (m > 1 ? 2 * Math.floor((m - 2) / 1798) : 0);
  }
  const fr = n % nom, seg = Math.floor(n / nom);
  return dosC(Math.floor(seg / 3600) % 24) + ':' + dosC(Math.floor(seg / 60) % 60) + ':' + dosC(seg % 60)
    + (f[3] ? ';' : ':') + dosC(fr);
}
function fmtReloj(b) {
  if (RELOJ.fmt === 'tiempo') return fmtHMS(tempoB2S(Math.max(0, b)));
  if (RELOJ.fmt === 'smpte') return fmtSMPTE(tempoB2S(Math.max(0, b)), RELOJ.fps);
  return fmtPos(b);
}
/* El nombre de unos fps, con la coma decimal de cada idioma. */
function relojFpsTxt(id) {
  const t = id.replace('df', ' DF').replace(/^29\.97$/, '29.97 ND');
  return IDIOMA === 'en' ? t : t.replace('.', ',');
}
/* La marquita de encima de las cifras: un `data-` que pinta un ::before, para
   que el texto del contador siga siendo sólo la posición (lo leen TouchDAWn y
   las pruebas). */
function relojMarca() {
  if (RELOJ.fmt === 'tiempo') return 'H:M:S';
  if (RELOJ.fmt === 'smpte') return relojFpsTxt(RELOJ.fps).replace(' ND', '') + (/df$/.test(RELOJ.fps) ? '' : ' FPS');
  return IDIOMA === 'en' ? 'BARS' : 'COMP';
}
function relojPoner(fmt, fps) {
  if (fmt) RELOJ.fmt = fmt;
  if (fps) RELOJ.fps = fps;
  try { localStorage.setItem('dawning.reloj', JSON.stringify(RELOJ)); } catch (e) { globalThis.calla?.(e) }
  setPlayhead();
}
function relojMenu(e) {
  const ok = v => v ? '✓ ' : '   ';
  menu(e, [
    [ok(RELOJ.fmt === 'compases') + T('Compases y pulsos'), () => relojPoner('compases')],
    [ok(RELOJ.fmt === 'tiempo') + T('Horas, minutos y segundos'), () => relojPoner('tiempo')],
    [ok(RELOJ.fmt === 'smpte') + T('Código SMPTE'), () => relojPoner('smpte')],
    '-', T('Fotogramas por segundo'),
    ...RELOJ_FPS.map(f => [ok(RELOJ.fmt === 'smpte' && RELOJ.fps === f[0]) + relojFpsTxt(f[0]),
      () => relojPoner('smpte', f[0]), null, null, true])
  ]);
}
{
  const p = $('#pos');
  if (p) {
    p.onclick = () => relojPoner(RELOJ_FMT[(RELOJ_FMT.indexOf(RELOJ.fmt) + 1) % RELOJ_FMT.length]);
    p.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); relojMenu(e); };
  }
}
/* Saltarse la rejilla sin cambiarla: manteniendo Ctrl —o ⌘— durante el
   arrastre, `snap()` devuelve el valor crudo. Vale para todo lo que cuadra
   —mover, recortar, cortar, dibujar notas, el rango de tiempo— porque todos
   pasan por aquí, y la bandera la pone el propio ayudante de arrastre, que es
   el único sitio por el que pasan todos los gestos. */
let SNAP_OFF = false;
function snap(b) {
  const g = V.snap;
  return (g > 0 && !SNAP_OFF) ? Math.round(b / g) * g : b;
}

/* ---------- rejilla y cuantización del piano roll ----------
   El piano roll tenía la rejilla del ARREGLO como única referencia: con el
   desplegable en «Off» el botón Cuantizar no hacía absolutamente nada y no
   avisaba, que es el motivo por el que parecía roto. Ahora tiene rejilla
   propia, con «= Arreglo» como valor por defecto para no cambiar la costumbre. */
const PR_MIN_LEN = 0.0625;              // 1/64: la nota más corta que admitimos
function prRejilla() {
  const sel = $('#prGridSel');
  const propia = sel ? +sel.value : 0;
  return propia > 0 ? propia : V.snap;   // 0 = hereda del arreglo
}
/* Ctrl/⌘ durante el arrastre salta también esta rejilla, como en el arreglo:
   la bandera la pone `arrastre()`, por donde pasan todos los gestos del piano
   roll. Hasta el 3-oct-2026 aquí no se miraba y el gesto sólo valía fuera. */
function prSnap(b) { const g = prRejilla(); return (g > 0 && !SNAP_OFF) ? Math.round(b / g) * g : b; }
/* Dónde NACE una nota: en la casilla que contiene el clic, no en la raya más
   cercana. Con `prSnap`, pulsar en la segunda mitad de un paso ponía la nota en
   el paso siguiente, así que había que acertar al principio de la casilla. Mover
   y estirar siguen con `prSnap`: ahí lo que se busca es la raya. */
function prCasilla(b) { const g = prRejilla(); return (g > 0 && !SNAP_OFF) ? Math.floor(b / g + 1e-9) * g : b; }
/* Tope duro: una nota que caiga justo sobre el final del clip (o del bucle) sale
   del filtro del planificador —`nt.s >= rep`— y enmudece sin dejar rastro. */
function prTope(c) { return Math.max(0, bucCont(c) - PR_MIN_LEN); }

/* Duplicar en el piano roll —el botón y ⌘D con notas seleccionadas—. Con
   selección copia ESAS notas justo detrás de su tramo: del principio de la
   primera al final de la última, cuadrado hacia fuera a la rejilla del piano
   roll, para que la copia caiga a tiempo aunque la última nota sea corta. Sin
   selección copia una vuelta del contenido —la del bucle, si lo hay— detrás de
   sí misma. Si la copia no cabe, el clip crece hasta que quepa: es lo que deja
   construir por repetición. Lo copiado manda sobre lo que hubiera debajo y
   queda seleccionado. Hasta el 3-oct-2026 no miraba la selección y doblaba
   siempre el clip entero. */
function prDuplicar(c) {
  c.notes = c.notes || [];
  const A = bucA(c), L = bucLen(c);
  const sel = c.notes.filter(n => NSEL.has(n));
  let copias, hasta;
  if (sel.length) {
    const ini = Math.min(...sel.map(n => n.s)), fin = Math.max(...sel.map(n => n.s + n.l));
    const g = prRejilla();
    const a = g > 0 ? Math.floor(ini / g + 1e-9) * g : ini;
    const b = g > 0 ? Math.ceil(fin / g - 1e-9) * g : fin;
    const d = Math.max(b - a, g > 0 ? g : PR_MIN_LEN);
    copias = sel.map(n => ({ ...n, s: n.s + d }));
    hasta = b + d;
  } else {
    copias = c.notes.filter(n => n.s >= A - 1e-9 && n.s < A + L - 1e-9).map(n => ({ ...n, s: n.s + L }));
    hasta = A + 2 * L;
  }
  if (hasta > A + L + 1e-9) {
    if (bucEn(c)) c.loopLen = hasta - A;   // escribirlo con el bucle apagado hacía crecer el clip sin freno
    c.len = Math.max(c.len, hasta);
  }
  c.notes.push(...copias);
  resolverSolapes(c, copias);
  NSEL.clear(); copias.forEach(n => NSEL.add(n));
  return copias;
}

/* ----------------------------------------------------------------------------
   Dos notas del mismo tono no pueden sonar a la vez
   El editor no recortaba un solape en ningún punto —ni al dibujar, ni al
   mover, ni al redimensionar—, y la única defensa del lápiz era rechazar el
   mismo inicio EXACTO. Con longitud 1/1 y rejilla 1/16, arrastrar un pulso
   creaba cuatro notas superpuestas; con la rejilla en «Off», decenas. El
   instrumento dispara entonces dos voces sobre la misma altura, que se comen
   la polifonía y suenan el doble de fuerte.
   Criterio, el mismo que en cualquier secuenciador: manda la nota que acabas
   de tocar. Las que estorban se recortan, se corren o desaparecen. */
function resolverSolapes(c, ganadoras) {
  const win = ganadoras instanceof Set ? [...ganadoras] : [].concat(ganadoras);
  if (!win.length || !c.notes) return 0;
  const esGanadora = new Set(win);
  const fuera = new Set();
  win.forEach(n => {
    const a = n.s, b = n.s + n.l;
    c.notes.forEach(o => {
      if (o === n || fuera.has(o) || o.p !== n.p || esGanadora.has(o)) return;
      const oa = o.s, ob = o.s + o.l;
      if (ob <= a + 1e-9 || oa >= b - 1e-9) return;          // no se tocan
      if (oa >= a - 1e-9 && ob <= b + 1e-9) { fuera.add(o); return; }   // tapada
      if (oa < a) {                                          // empieza antes
        o.l = a - oa;
        if (o.l < PR_MIN_LEN) fuera.add(o);
        return;
      }
      const resto = ob - b;                                  // empieza dentro
      if (resto < PR_MIN_LEN) { fuera.add(o); return; }
      o.s = b; o.l = resto;
    });
  });
  // entre las propias ganadoras: la que empieza antes cede el final
  win.sort((x, y) => x.s - y.s);
  for (let i = 0; i < win.length - 1; i++) {
    for (let j = i + 1; j < win.length; j++) {
      if (win[i].p !== win[j].p || fuera.has(win[i]) || fuera.has(win[j])) continue;
      if (win[i].s + win[i].l > win[j].s + 1e-9) {
        win[i].l = win[j].s - win[i].s;
        if (win[i].l < PR_MIN_LEN) fuera.add(win[i]);
      }
    }
  }
  if (fuera.size) { c.notes = c.notes.filter(x => !fuera.has(x)); fuera.forEach(x => NSEL.delete(x)); }
  return fuera.size;
}
})(); // ── fin de los nombres propios
