/* ============================================================================
   ==== BITÁCORA ====
   Cada paso del proyecto, para siempre y guardado con él: el Historial de
   deshacer guarda cien fotos y se olvida al cerrar; la Bitácora apunta TODOS
   los cambios con su hora, quién los hizo (tú o el agente) y su nombre, y
   deja volver a cualquiera, reproducir cómo se hizo el tema y abrir una RAMA
   desde cualquier paso. Pedido por Lord Labsubs (12-dic-2026); en inglés
   «Log», en catalán «Bitàcola».

   DE DÓNDE SALEN LOS PASOS. `H.push` (antes de cada cambio deshacible) y
   `mcpApilar` (antes de cada orden del agente) llaman a `bitApuntar` con la
   foto de ANTES. Cada foto es el resultado de lo anterior, así que el paso
   que se apunta es el que va de la foto anterior a ésta: su autor y su hora
   son los de la foto anterior. Al guardar se apunta también la de ahora.
   El nombre sale de `HIST.describir`, como en el Historial.

   CÓMO SE GUARDAN. No como fotos: como DIFERENCIAS (`bitDif`), por pista,
   dispositivo y clip, siguiendo sus `id`. `base` es la foto de la que sale
   todo, y cada paso lleva el índice de su padre (`pa`, −1 = la base): eso
   hace de la bitácora un árbol, y cada rama es una cabeza (`ramas[i].c`).
   Los pasos seguidos sobre lo mismo en menos de 2 s se funden en uno.
   Se calculan fuera del gesto, en tandas (`bitProcesar`). Desde el
   19-dic-2026 las fotos son las de `H.foto()`, una por pista: sólo se leen y
   se comparan las pistas que no son el mismo texto (`bitDifFotos`), y un
   cambio en un proyecto de 200 pistas ya no lee el proyecto entero dos veces.
   `base` y `presente` siguen siendo texto, como en el archivo.

   EN EL ARCHIVO. `bitacora` en el sobre del proyecto: `z` (la base y los
   pasos ya comprimidos con gzip, en base64), `mas` (los de después, en
   claro), `ramas`, `rama` y `ses` (las sesiones). Los audios que nombra
   algún paso se siguen guardando (`BIT.bufs` entra en `usedBuffers`):
   «Vaciar la bitácora» los suelta.

   MIRAR UN PASO pone el proyecto como estaba (`H.apply`, sin tocar el
   deshacer). Cambiar algo mientras se mira abre una rama desde ahí. «Volver
   al presente» deja el proyecto como estaba antes de mirar.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { bitDif, bitAplicar, bitApuntar, bitAlDia, bitEstado, bitMirar, bitPresente, bitCambiarRama, bitVaciar, bitComprimirPronto, bitSobre, bitAlAbrir, bitNuevo, bitDur });
Object.defineProperties(globalThis, { BIT: { get: () => BIT, set: v => { BIT = v; }, enumerable: true, configurable: true }, bitCabeza: { get: () => bitCabeza, enumerable: true, configurable: true }, bitEsc: { get: () => bitEsc, enumerable: true, configurable: true }, bitFecha: { get: () => bitFecha, enumerable: true, configurable: true }, bitNombre: { get: () => bitNombre, enumerable: true, configurable: true }, bitCaminoRama: { get: () => bitCaminoRama, enumerable: true, configurable: true }, BITUI: { get: () => BITUI, enumerable: true, configurable: true } });
var BIT = null;              // `var`: `usedBuffers` y `H.push` lo miran antes de que exista
const BIT_FUNDIR_MS = 2000, BIT_SESION_MS = 2 * 3600 * 1000;
const BIT_AJ = (() => { try { return JSON.parse(localStorage.getItem('dawning.bitacora') || '{}'); } catch (e) { return {}; } })();
const bitActiva = () => BIT_AJ.off !== true;
function bitVacia() {
  return { base: null, pasos: [], ramas: [{ n: '', c: -1 }], rama: 0, ses: [], ult: null, antUlt: null, prevA: 'u', prevT: Date.now(),
    cola: [], tm: null, vista: null, presente: null, bufs: new Set(), z: null, zN: 0, zTm: null, cache: new Map(), parado: 0 };
}
/* ---------------------------------------------------------------- las diferencias */
const bitObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const bitConIds = a => Array.isArray(a) && a.length > 0 && a.every(e => bitObj(e) && typeof e.id === 'string') && new Set(a.map(e => e.id)).size === a.length;
function bitDif(a, b) {
  if (a === b) return null;
  if (bitObj(a) && bitObj(b)) {
    const m = {}; let hay = false;
    for (const k in a) if (!(k in b)) { m[k] = { x: 1 }; hay = true; }
    for (const k in b) {
      if (!(k in a)) { m[k] = { v: b[k] }; hay = true; continue; }
      const s = bitDif(a[k], b[k]); if (s) { m[k] = s; hay = true; }
    }
    /* El orden de las claves también cuenta: las fotos se comparan como texto. */
    const ka = Object.keys(a).filter(k => k in b), kb = Object.keys(b);
    const orden = ka.concat(kb.filter(k => !(k in a)));
    const ko = orden.join('\u0001') !== kb.join('\u0001');
    return hay || ko ? Object.assign({ o: m }, ko ? { ko: kb } : {}) : null;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if ((bitConIds(a) || !a.length) && bitConIds(b)) {
      const ia = new Map(a.map(e => [e.id, e])), m = {}; let hay = false;
      b.forEach(e => {
        const o = ia.get(e.id);
        if (!o) { m[e.id] = { v: e }; hay = true; return; }
        const s = bitDif(o, e); if (s) { m[e.id] = s; hay = true; }
      });
      const ord = a.map(e => e.id).join('\u0001') !== b.map(e => e.id).join('\u0001');
      return hay || ord ? Object.assign({ i: m }, ord ? { ord: b.map(e => e.id) } : {}) : null;
    }
    if (a.length === b.length) {
      const m = {}; let hay = false;
      for (let i = 0; i < a.length; i++) { const s = bitDif(a[i], b[i]); if (s) { m[i] = s; hay = true; } }
      return hay ? { l: m } : null;
    }
    return { v: b };
  }
  return { v: b };
}
/* Lo mismo que bitDif(H.objeto(A), H.objeto(B)), pero leyendo sólo las pistas
   que no son el mismo texto. `c`: lo ya leído en este paso (texto → objeto). */
function bitDifFotos(A, B, c) {
  const lee = s => { if (!c) return JSON.parse(s); let o = c.get(s); if (o === undefined) { o = JSON.parse(s); c.set(s, o); } return o; };
  if (!H.esPartida(A) || !H.esPartida(B)) return bitDif(H.objeto(A), H.objeto(B));
  let d = bitDif(lee(A.a + '[]' + A.z), lee(B.a + '[]' + B.z));
  let dt = null;
  if ((A.conIds || !A.p.length) && B.conIds) {
    const pos = new Map(A.ids.map((id, i) => [id, i])), m = {}; let hay = false;
    B.ids.forEach((id, j) => {
      const i = pos.get(id);
      if (i === undefined) { m[id] = { v: lee(B.p[j]) }; hay = true; return; }
      if (A.p[i] === B.p[j]) return;
      const x = bitDif(lee(A.p[i]), lee(B.p[j])); if (x) { m[id] = x; hay = true; }
    });
    const ord = A.ids.join('\u0001') !== B.ids.join('\u0001');
    dt = hay || ord ? Object.assign({ i: m }, ord ? { ord: B.ids.slice() } : {}) : null;
  } else if (A.p.length === B.p.length) {
    const m = {}; let hay = false;
    for (let i = 0; i < A.p.length; i++) {
      if (A.p[i] === B.p[i]) continue;
      const x = bitDif(lee(A.p[i]), lee(B.p[i])); if (x) { m[i] = x; hay = true; }
    }
    dt = hay ? { l: m } : null;
  } else dt = { v: B.p.map(lee) };
  if (dt) { if (!d) d = { o: {} }; d.o.tracks = dt; }
  return d;
}
const bitCopia = v => (v === null || typeof v !== 'object') ? v : JSON.parse(JSON.stringify(v));
function bitAplicar(a, d) {
  if (!d) return a;
  if ('v' in d) return bitCopia(d.v);
  if (d.o) {
    if (!bitObj(a)) a = {};
    for (const k in d.o) { const s = d.o[k]; if (s.x) delete a[k]; else a[k] = bitAplicar(a[k], s); }
    if (d.ko) { const o = {}; d.ko.forEach(k => { o[k] = a[k]; }); return o; }
    return a;
  }
  if (d.i) {
    const arr = Array.isArray(a) ? a : [];
    const ia = new Map(arr.map(e => [e && e.id, e]));
    const ids = d.ord || arr.map(e => e.id);
    return ids.map(id => { const s = d.i[id]; const e = ia.get(id); return s ? bitAplicar(e, s) : e; });
  }
  if (d.l) {
    const arr = Array.isArray(a) ? a : [];
    for (const i in d.l) arr[+i] = bitAplicar(arr[+i], d.l[i]);
    return arr;
  }
  return a;
}
/* ---------------------------------------------------------------- apuntar */
function bitApuntar(foto, autor) {
  if (!BIT || BIT.parado || !bitActiva() || (typeof foto !== 'string' && !H.esFoto(foto))) return;
  if (BIT.base === null) { BIT.base = H.texto(foto); BIT.ult = foto; BIT.prevA = autor || 'u'; BIT.prevT = Date.now(); bitSesion(); return; }
  /* Cambiar algo mientras se mira el pasado abre una rama desde ahí. */
  if (BIT.vista !== null) bitRamaDesde(BIT.vista, true);
  BIT.cola.push({ s: foto, t: Date.now(), a: autor || 'u' });
  try { usedBuffersPropios().forEach(id => BIT.bufs.add(id)); } catch (e) { globalThis.calla?.(e) }
  if (!BIT.tm) BIT.tm = setTimeout(() => { BIT.tm = null; bitProcesar(); }, 60);
}
function bitSesion() {
  const ahora = Date.now(), s = BIT.ses[BIT.ses.length - 1];
  if (!s || ahora - s.t1 > BIT_SESION_MS) BIT.ses.push({ t0: ahora, t1: ahora, n: 0 });
  return BIT.ses.length - 1;
}
const bitCabeza = () => (BIT.ramas[BIT.rama] || BIT.ramas[0]).c;
/* `todo`: sin tandas, ya (al guardar). */
function bitProcesar(todo) {
  if (!BIT) return;
  const t0 = performance.now();
  while (BIT.cola.length) {
    if (!todo && performance.now() - t0 > 14) { if (!BIT.tm) BIT.tm = setTimeout(() => { BIT.tm = null; bitProcesar(); }, 30); break; }
    const x = BIT.cola.shift();
    if (H.igual(x.s, BIT.ult)) { BIT.prevA = x.a; BIT.prevT = x.t; continue; }
    const leido = new Map();
    let d;
    try { d = bitDifFotos(BIT.ult, x.s, leido); } catch (e) { BIT.ult = x.s; continue; }
    if (!d) { BIT.ult = x.s; BIT.prevA = x.a; BIT.prevT = x.t; continue; }
    const e = H.etq && H.etq.get(BIT.ult);
    let n = null;
    if (e && e.txt) n = { k: e.txt };
    else { try { n = HIST.describir(BIT.ult, x.s, leido); } catch (er) { globalThis.calla?.(er) } HIST.parseados.delete(BIT.ult); HIST.parseados.delete(x.s); }
    const si = bitSesion(), cab = bitCabeza(), ul = BIT.pasos[cab];
    /* Fundir: el mismo mando, el mismo autor, en la misma rama y seguido. */
    const mismo = ul && cab === BIT.pasos.length - 1 && cab >= BIT.zN && ul.a === BIT.prevA && BIT.prevT - ul.t < BIT_FUNDIR_MS && n && ul.n
      && JSON.stringify(Object.assign({}, n, { v: 0, mas: 0 })) === JSON.stringify(Object.assign({}, ul.n, { v: 0, mas: 0 })) && BIT.antUlt;
    if (mismo) {
      const d2 = bitDifFotos(BIT.antUlt, x.s, leido);
      if (d2) { ul.d = d2; ul.n = n; ul.t2 = BIT.prevT; }
    } else {
      BIT.pasos.push({ pa: cab, t: BIT.prevT, s: si, a: BIT.prevA, n, d });
      BIT.ramas[BIT.rama].c = BIT.pasos.length - 1;
      BIT.ses[si].n++;
      BIT.antUlt = BIT.ult;
    }
    BIT.ses[si].t1 = Math.max(BIT.ses[si].t1, x.t);
    BIT.ult = x.s; BIT.prevA = x.a; BIT.prevT = x.t;
  }
  if (!BIT.cola.length) { bitComprimirPronto(); if (BITUI.abierto) BITUI.programar(); }
}
/* Lo de ahora mismo, apuntado: al guardar y al abrir el panel. */
function bitAlDia() {
  if (!BIT || BIT.base === null || BIT.vista !== null) return;
  bitApuntar(H.foto(), BIT.prevA);
  bitProcesar(true);
}
/* ---------------------------------------------------------------- reconstruir */
function bitCamino(k) {
  const c = [];
  for (let i = k; i >= 0; i = BIT.pasos[i].pa) c.push(i);
  return c.reverse();
}
/* La foto del paso k (−1 = la base), en texto. */
function bitEstado(k) {
  if (k < 0) return BIT.base;
  if (BIT.cache.has(k)) { const s = BIT.cache.get(k); BIT.cache.delete(k); BIT.cache.set(k, s); return s; }
  const cam = bitCamino(k);
  let j = cam.length - 1;
  while (j >= 0 && !BIT.cache.has(cam[j])) j--;
  let o = JSON.parse(j >= 0 ? BIT.cache.get(cam[j]) : BIT.base);
  for (let q = j + 1; q < cam.length; q++) {
    o = bitAplicar(o, BIT.pasos[cam[q]].d);
    if ((q - j) % 150 === 0 && q < cam.length - 1) bitGuardarCache(cam[q], JSON.stringify(o));
  }
  const s = JSON.stringify(o);
  bitGuardarCache(k, s);
  return s;
}
function bitGuardarCache(k, s) {
  BIT.cache.set(k, s);
  /* Cuarenta estados de un proyecto de 33 MB eran 1,3 GB: también un tope de tamaño. */
  let tam = 0; BIT.cache.forEach(v => { tam += v.length; });
  while (BIT.cache.size > 1 && (BIT.cache.size > 40 || tam > 200e6)) { const k0 = BIT.cache.keys().next().value; tam -= BIT.cache.get(k0).length; BIT.cache.delete(k0); }
}
/* ---------------------------------------------------------------- mirar y ramas */
function bitMirar(k) {
  if (!BIT) return false;
  const cab = bitCabeza();
  if (BIT.vista === null) { bitAlDia(); BIT.presente = H.foto(); }
  if (k === cab && BIT.vista !== null) return bitPresente();
  BIT.parado++;
  try { H.apply(bitEstado(k)); } finally { BIT.parado--; }
  BIT.vista = k;
  if (BITUI.abierto) BITUI.programar();
  return true;
}
function bitPresente() {
  if (!BIT || BIT.vista === null) return false;
  BIT.parado++;
  try { H.apply(BIT.presente || bitEstado(bitCabeza())); } finally { BIT.parado--; }
  BIT.vista = null; BIT.presente = null;
  if (BITUI.abierto) BITUI.programar();
  return true;
}
/* Una rama nueva desde el paso k: el proyecto se queda como en k. */
function bitRamaDesde(k, solo) {
  const n = BIT.ramas.length + 1;
  BIT.ramas.push({ n: T('Rama') + ' ' + n, c: k, t: Date.now() });
  BIT.rama = BIT.ramas.length - 1;
  BIT.vista = null; BIT.presente = null;
  BIT.ult = H.foto(); BIT.antUlt = null;
  if (!solo) toast(T('Rama nueva: {x}').replace('{x}', BIT.ramas[BIT.rama].n));
  if (BITUI.abierto) BITUI.programar();
}
function bitCambiarRama(i) {
  if (!BIT || !BIT.ramas[i] || i === BIT.rama) return;
  bitAlDia();
  if (BIT.vista !== null) bitPresente();
  BIT.rama = i;
  const s = bitEstado(BIT.ramas[i].c);
  BIT.parado++;
  try { H.apply(s); } finally { BIT.parado--; }
  BIT.ult = H.foto(); BIT.antUlt = null;
  marcarModificado();
  if (BITUI.abierto) BITUI.programar();
}
function bitVaciar() {
  if (!BIT) return;
  if (BIT.vista !== null) bitPresente();
  const ses = BIT.ses;
  BIT = bitVacia();
  BIT.ult = H.foto(); BIT.base = H.texto(BIT.ult); BIT.ses = ses.length ? [ses[ses.length - 1]] : []; bitSesion();
  BIT.ses[BIT.ses.length - 1].n = 0;
  marcarModificado();
  if (BITUI.abierto) BITUI.programar();
}
/* ---------------------------------------------------------------- el archivo */
function bitComprimirPronto() {
  if (!BIT || BIT.zTm || BIT.pasos.length - BIT.zN < 40) return;
  BIT.zTm = setTimeout(async () => {
    BIT.zTm = null;
    const N = BIT.pasos.length, yo = BIT;
    try {
      const z = await recComprimir({ base: yo.base, pasos: yo.pasos.slice(0, N) });
      if (BIT === yo) { yo.z = z; yo.zN = N; }
    } catch (e) { console.warn('[bitácora] sin comprimir', e); }
  }, 1500);
}
/* Lo que va en el sobre del proyecto. */
function bitSobre() {
  if (!BIT || BIT.base === null || !bitActiva()) return undefined;
  bitAlDia();
  const o = { v: 1, ramas: BIT.ramas, rama: BIT.rama, ses: BIT.ses, n: BIT.pasos.length };
  if (BIT.z && BIT.zN) { o.z = BIT.z; o.zN = BIT.zN; o.mas = BIT.pasos.slice(BIT.zN); }
  else { o.base = BIT.base; o.mas = BIT.pasos; }
  /* Guardado mientras se mira el pasado: el proyecto del archivo es ese paso,
     y el presente va aparte para poder volver a él. */
  if (BIT.vista !== null && BIT.presente) { o.vista = BIT.vista; o.presente = H.texto(BIT.presente); }
  if (BIT.diario && Object.keys(BIT.diario).length) o.diario = BIT.diario;   // DIARIO DE SESIÓN
  return o;
}
/* Al abrir un proyecto: su bitácora, o una nueva que empieza aquí. */
async function bitAlAbrir(j) {
  const nueva = bitVacia();
  const b = j && j.bitacora;
  nueva.parado = 1; BIT = nueva;
  try {
    if (b && b.v === 1) {
      let base = b.base, pasos = [];
      if (b.z) { const x = await recDescomprimir(b.z); base = x.base; pasos = x.pasos || []; nueva.z = b.z; nueva.zN = pasos.length; }
      pasos = pasos.concat(b.mas || []);
      if (typeof base === 'string') {
        nueva.base = base; nueva.pasos = pasos;
        nueva.ramas = Array.isArray(b.ramas) && b.ramas.length ? b.ramas : [{ n: '', c: pasos.length - 1 }];
        nueva.rama = clamp(+b.rama || 0, 0, nueva.ramas.length - 1);
        nueva.ses = Array.isArray(b.ses) ? b.ses : [];
        nueva.diario = b.diario && typeof b.diario === 'object' ? b.diario : {};   // DIARIO DE SESIÓN
        (j.assets || []).forEach(a => nueva.bufs.add(a.id));
      }
    }
  } catch (e) { console.warn('[bitácora] no se pudo leer; empieza otra', e); nueva.pasos = []; nueva.base = null; nueva.ramas = [{ n: '', c: -1 }]; nueva.rama = 0; }
  const ahora = H.foto();
  if (nueva.base === null) { nueva.base = H.texto(ahora); nueva.ult = ahora; }
  else {
    /* El proyecto que se abre tiene que ser la cabeza de su rama. Al abrir,
       DAWning lo pone al día (huecos del Lanzador, campos nuevos…): eso no es
       un paso de nadie, así que se funde en el último en vez de añadir uno. */
    let cab = '';
    try { cab = bitEstado(bitCabeza()); } catch (e) { globalThis.calla?.(e) }
    if (b && b.vista != null && typeof b.presente === 'string' && nueva.pasos[b.vista]) {
      nueva.vista = b.vista; nueva.presente = b.presente;
    } else if (!H.igual(cab, ahora)) {
      const k = bitCabeza();
      if (k < 0) nueva.base = H.texto(ahora);
      else {
        const q = nueva.pasos[k], pa = bitEstado(q.pa);
        q.d = bitDif(JSON.parse(pa), H.objeto(ahora)) || { o: {} };
        if (k < nueva.zN) { nueva.z = null; nueva.zN = 0; }
      }
      nueva.cache.clear();
    }
    nueva.ult = ahora;
  }
  nueva.parado = 0; nueva.prevT = Date.now();
  nueva.ses.push({ t0: Date.now(), t1: Date.now(), n: 0 });
  if (BITUI.abierto) BITUI.programar();
}
function bitNuevo() { BIT = bitVacia(); BIT.ult = H.foto(); BIT.base = H.texto(BIT.ult); bitSesion(); if (BITUI.abierto) BITUI.programar(); }
/* Los audios de ahora, sin los de la bitácora (para no darle vueltas). */
function usedBuffersPropios() { const b = BIT; BIT = null; try { return usedBuffers(); } finally { BIT = b; } }

/* ---------------------------------------------------------------- textos */
const bitEsc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const bitFecha = (t, conDia) => {
  const d = new Date(t), loc = IDIOMA_LOC();
  try {
    return conDia ? d.toLocaleString(loc, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
};
const bitNombre = p => (p.a === 'm' ? T('Agente') + ' · ' : '') + (p.n ? HIST.texto(p.n) : T('Cambio en el proyecto'));
const bitNomRama = i => (BIT.ramas[i] && BIT.ramas[i].n) || T('Principal');
/* Los pasos de la rama, de la base a su cabeza. */
const bitCaminoRama = () => [-1].concat(bitCamino(bitCabeza()));
function bitDur(ms) {
  const m = Math.round(ms / 60000);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '');
}

/* ---------------------------------------------------------------- el panel */
const BITUI = {
  abierto: false, el: null, pend: false, rep: null, vel: 5,
  programar() { if (!this.abierto || this.pend) return; this.pend = true; setTimeout(() => { this.pend = false; this.pintar(); }, 30); },
  abrir() {
    if (this.abierto) return;
    if (!BIT) bitNuevo();
    bitAlDia();
    const el = document.createElement('div');
    el.className = 'histpanel bitpanel'; el.id = 'bitPanel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Bitácora'));
    el.innerHTML = '<div class="histcab"><b>' + bitEsc(T('Bitácora')) + '</b>'
      + '<button type="button" class="histx" aria-label="' + bitEsc(T('Cerrar')) + '" title="' + bitEsc(T('Cerrar')) + '">×</button></div>'
      + '<div class="bitfila"><select class="num bitrama" title="' + bitEsc(T('Rama')) + '"></select>'
      + '<button type="button" class="pill bitnueva">' + bitEsc(T('Abrir rama aquí')) + '</button>'
      + '<button type="button" class="pill bitmas" title="' + bitEsc(T('Más')) + '">⋯</button></div>'
      + '<div class="bitinfo"></div>'
      + '<input type="range" class="bitbarra" min="0" max="0" step="1" value="0" aria-label="' + bitEsc(T('Paso')) + '">'
      + '<div class="bitses"></div>'
      + '<div class="bitfila"><button type="button" class="pill bitb" data-b="ini" title="' + bitEsc(T('Al principio')) + '">⏮</button>'
      + '<button type="button" class="pill bitb" data-b="atr" title="' + bitEsc(T('Paso anterior')) + '">◀</button>'
      + '<button type="button" class="pill bitb bitrep" data-b="rep" title="' + bitEsc(T('Reproducir la bitácora')) + '">▶▶</button>'
      + '<button type="button" class="pill bitb" data-b="ade" title="' + bitEsc(T('Paso siguiente')) + '">▶</button>'
      + '<button type="button" class="pill bitb" data-b="fin" title="' + bitEsc(T('Al presente')) + '">⏭</button>'
      + '<select class="num bitvel" title="' + bitEsc(T('Pasos por segundo')) + '"><option value="1">1/s</option><option value="5" selected>5/s</option><option value="20">20/s</option></select>'
      + '<label class="bitson"><input type="checkbox"> ' + bitEsc(T('Con sonido')) + '</label></div>'
      + '<button type="button" class="pill bitvolver">' + bitEsc(T('Volver al presente')) + '</button>'
      + '<div class="histlista bitlista"></div>';
    document.body.appendChild(el);
    this.el = el; this.abierto = true;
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
    const barra = el.querySelector('.bitbarra');
    barra.oninput = () => this.ir(+barra.value);
    el.querySelector('.bitrama').onchange = e => { this.parar(); bitCambiarRama(+e.target.value); };
    el.querySelector('.bitnueva').onclick = () => {
      if (BIT.vista === null) { toast(T('Elige antes un paso del pasado')); return; }
      this.parar(); bitRamaDesde(BIT.vista);
    };
    el.querySelector('.bitmas').onclick = e => menuBajoBoton(e.currentTarget, this.items());
    el.querySelector('.bitvolver').onclick = () => { this.parar(); bitPresente(); };
    el.querySelector('.bitvel').onchange = e => { this.vel = +e.target.value; if (this.rep) { this.parar(); this.reproducir(); } };
    el.querySelectorAll('.bitb').forEach(b => b.onclick = () => this.boton(b.dataset.b));
    el.querySelector('.bitlista').addEventListener('click', e => {
      const b = e.target.closest('.histit'); if (!b) return;
      this.parar(); this.ir(+b.dataset.j);
    });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.cerrar(); } });
    this.pintar();
  },
  items() {
    return [
      ['Renombrar la rama…', async () => {
        const v = await pedirTexto(T('Nombre de la rama'), bitNomRama(BIT.rama));
        if (v != null) { BIT.ramas[BIT.rama].n = v.trim(); marcarModificado(); this.pintar(); }
      }],
      '-',
      [bitActiva() ? 'Dejar de apuntar en la bitácora' : 'Volver a apuntar en la bitácora', () => {
        BIT_AJ.off = bitActiva(); try { localStorage.setItem('dawning.bitacora', JSON.stringify(BIT_AJ)); } catch (e) { globalThis.calla?.(e) }
        if (bitActiva() && BIT && BIT.base === null) bitNuevo();
        toast(T(bitActiva() ? 'La bitácora vuelve a apuntar' : 'La bitácora deja de apuntar en este ordenador'));
        this.pintar();
      }],
      ['Vaciar la bitácora…', () => {
        if (!confirm(T('Se borran todos los pasos y las ramas de la bitácora de este proyecto; el proyecto se queda como está. ¿Seguir?'))) return;
        this.parar(); bitVaciar(); toast(T('Bitácora vacía'));
      }]
    ];
  },
  camino: [],
  pos() { const k = BIT.vista === null ? bitCabeza() : BIT.vista; const i = this.camino.indexOf(k); return i < 0 ? this.camino.length - 1 : i; },
  ir(i) {
    const c = this.camino; if (!c.length) return;
    i = clamp(i, 0, c.length - 1);
    if (i === c.length - 1) bitPresente(); else bitMirar(c[i]);
  },
  boton(b) {
    if (b === 'rep') { this.rep ? this.parar() : this.reproducir(); return; }
    this.parar();
    const p = this.pos(), n = this.camino.length;
    this.ir(b === 'ini' ? 0 : b === 'fin' ? n - 1 : b === 'atr' ? p - 1 : p + 1);
  },
  reproducir() {
    if (this.pos() >= this.camino.length - 1) this.ir(0);
    const son = this.el && this.el.querySelector('.bitson input');
    if (son && son.checked && !E.playing) play();
    this.rep = setInterval(() => {
      const p = this.pos();
      if (p >= this.camino.length - 1) { this.parar(); return; }
      this.ir(p + 1);
    }, Math.round(1000 / this.vel));
    this.pintar();
  },
  parar() { if (this.rep) { clearInterval(this.rep); this.rep = null; if (this.el) this.pintar(); } },
  pintar() {
    if (!this.abierto || !this.el || !BIT) return;
    const el = this.el;
    this.camino = bitCaminoRama();
    const c = this.camino, pos = this.pos(), k = c[pos];
    const sel = el.querySelector('.bitrama');
    sel.innerHTML = BIT.ramas.map((r, i) => '<option value="' + i + '"' + (i === BIT.rama ? ' selected' : '') + '>' + bitEsc(bitNomRama(i)) + '</option>').join('');
    const barra = el.querySelector('.bitbarra');
    barra.max = Math.max(0, c.length - 1); barra.value = pos;
    const p = k >= 0 ? BIT.pasos[k] : null;
    el.querySelector('.bitinfo').innerHTML = !bitActiva() ? bitEsc(T('La bitácora no apunta en este ordenador.'))
      : '<b>' + bitEsc(T('Paso {x} de {y}').replace('{x}', pos).replace('{y}', c.length - 1)) + '</b>'
      + (p ? ' · ' + bitEsc(bitFecha(p.t, true)) + '<br>' + bitEsc(bitNombre(p)) : ' · ' + bitEsc(T('El principio')))
      + (BIT.vista !== null ? '<br><i>' + bitEsc(T('Estás mirando el pasado: lo que cambies abre una rama desde aquí.')) + '</i>' : '');
    el.querySelector('.bitvolver').style.display = BIT.vista !== null ? '' : 'none';
    el.querySelector('.bitrep').textContent = this.rep ? '❚❚' : '▶▶';
    /* Las sesiones, como tramos de la barra. */
    const ses = new Map();
    c.forEach(i => { if (i < 0) return; const s = BIT.pasos[i].s; ses.set(s, (ses.get(s) || 0) + 1); });
    el.querySelector('.bitses').innerHTML = [...ses].map(([s, n]) => {
      const x = BIT.ses[s] || {};
      return '<span style="flex:' + n + '" title="' + bitEsc(bitFecha(x.t0 || 0, true) + ' · ' + bitDur((x.t1 || 0) - (x.t0 || 0)) + ' · ' + T('{n} pasos').replace('{n}', n)) + '"></span>';
    }).join('');
    /* La lista: los 200 pasos de alrededor, el último arriba. */
    const desde = Math.max(0, pos - 100), hasta = Math.min(c.length - 1, pos + 100), filas = [];
    for (let i = hasta; i >= desde; i--) {
      const q = c[i] >= 0 ? BIT.pasos[c[i]] : null;
      filas.push('<button type="button" class="histit' + (i === pos ? ' act' : '') + (i > pos ? ' fut' : '') + '" data-j="' + i + '">'
        + '<span class="histn">' + i + '</span><span class="histt">' + bitEsc(q ? bitNombre(q) : T('El principio')) + '</span>'
        + (q ? '<i>' + bitEsc(bitFecha(q.t)) + '</i>' : '') + '</button>');
    }
    const l = el.querySelector('.bitlista'); l.innerHTML = filas.join('');
    const a = l.querySelector('.act'); if (a) a.scrollIntoView({ block: 'nearest' });
  },
  cerrar() {
    if (!this.abierto) return;
    this.parar();
    this.abierto = false;
    if (this.el) this.el.remove();
    this.el = null;
  },
  conmutar() { this.abierto ? this.cerrar() : this.abrir(); }
};

/* ---------------------------------------------------------------- el MCP */
MCP_ORDENES.push({ o: 'bitacora', g: 'lectura',
  d: 'La bitácora del proyecto: todos los pasos con su hora, quién los hizo (usuario o agente) y qué cambiaron, guardados con el proyecto, y sus ramas. accion leer (por omisión): los pasos, los últimos primero, con filtro por fecha (desde/hasta, ISO o «hoy», «ayer»), por texto (buscar: una pista, un dispositivo) y por autor. ir: pone el proyecto como estaba en un paso (paso:N, el número de leer), sin tocar el deshacer; presente: lo devuelve a como estaba; rama: abre una rama desde el paso que se mira o desde paso:N.',
  en: 'The project log: every step with its time, who made it (user or agent) and what it changed, saved with the project, and its branches. accion leer (default): the steps, newest first, filtered by date (desde/hasta, ISO or «hoy», «ayer»), by text (buscar: a track, a device) and by author. ir: puts the project as it was at a step (paso:N, the number from leer), without touching undo; presente: brings it back; rama: opens a branch from the step being viewed or from paso:N.',
  a: { accion: 'elige:leer,ir,presente,rama?|Qué hacer. Por omisión, leer.', paso: 'num?|El paso (el número que da leer).',
    desde: 'texto?|Desde esta fecha (ISO, «hoy», «ayer»).', hasta: 'texto?|Hasta esta fecha.', buscar: 'texto?|Sólo los pasos cuyo nombre lo contenga.',
    autor: 'elige:usuario,agente?|Sólo los de uno.', limite: 'num?|Cuántos, como mucho (50 por omisión).' },
  fn(a) {
    if (!BIT) bitNuevo();
    bitAlDia();
    const acc = a.accion || 'leer', cam = bitCaminoRama();
    const k = a.paso != null ? cam[Math.round(+a.paso)] : undefined;
    if ((acc === 'ir' || (acc === 'rama' && a.paso != null)) && k === undefined) mcpFallo('fuera_de_rango', 'La rama tiene ' + (cam.length - 1) + ' pasos: el ' + a.paso + ' no existe.');
    if (acc === 'ir') { if (k === bitCabeza()) bitPresente(); else bitMirar(k); return { txt: 'El proyecto está ahora como en el paso ' + a.paso + '. Lo que se cambie abre una rama; presente lo devuelve.' }; }
    if (acc === 'presente') { bitPresente(); return { txt: 'El proyecto vuelve a estar como antes de mirar.' }; }
    if (acc === 'rama') {
      if (k !== undefined && k !== BIT.vista) bitMirar(k);
      if (BIT.vista === null) mcpFallo('no_permitido', 'Para abrir una rama hay que mirar antes un paso del pasado (accion:ir o paso:N).');
      bitRamaDesde(BIT.vista, true);
      return { txt: 'Rama nueva: ' + bitNomRama(BIT.rama) + '.' };
    }
    const dia = s => {
      if (!s) return null;
      const q = mcpPlano(s), h = new Date(); h.setHours(0, 0, 0, 0);
      if (q === 'hoy' || q === 'today' || q === 'avui') return h.getTime();
      if (q === 'ayer' || q === 'yesterday' || q === 'ahir') return h.getTime() - 864e5;
      const t = Date.parse(s); if (isNaN(t)) mcpFallo('fuera_de_rango', '«' + s + '» no es una fecha.'); return t;
    };
    const t0 = dia(a.desde), t1 = a.hasta ? dia(a.hasta) + (/^\d{4}-\d\d-\d\d$/.test(a.hasta) || /^(hoy|ayer|today|yesterday|avui|ahir)$/i.test(a.hasta) ? 864e5 : 0) : null;
    const lim = clamp(Math.round(+a.limite || 50), 1, 500), q = a.buscar ? mcpPlano(a.buscar) : '';
    const out = [];
    for (let i = cam.length - 1; i >= 1 && out.length < lim; i--) {
      const p = BIT.pasos[cam[i]];
      if (t0 != null && p.t < t0) continue;
      if (t1 != null && p.t >= t1) continue;
      if (a.autor && (a.autor === 'agente') !== (p.a === 'm')) continue;
      const nom = bitNombre(p);
      if (q && !mcpPlano(nom).includes(q)) continue;
      out.push(i + ' · ' + new Date(p.t).toISOString().slice(0, 16).replace('T', ' ') + ' · ' + (p.a === 'm' ? 'agente' : 'usuario') + ' · ' + nom);
    }
    return { txt: 'Bitácora · rama «' + bitNomRama(BIT.rama) + '» · ' + (cam.length - 1) + ' pasos · ' + BIT.ramas.length + ' rama(s) · '
      + BIT.ses.length + ' sesión(es)' + (BIT.vista !== null ? ' · mirando el paso ' + cam.indexOf(BIT.vista) : '') + '\n' + (out.join('\n') || '(ningún paso con ese filtro)') };
  } });
/* BITÁCORA: sus textos (el módulo va antes que los diccionarios). */
(() => {
  const t = {
    'Bitácora': ['Log', 'Bitàcola'],
    'Bitácora…': ['Log…', 'Bitàcola…'],
    'Rama': ['Branch', 'Branca'],
    'Principal': ['Main', 'Principal'],
    'Abrir rama aquí': ['Branch here', 'Obrir branca aquí'],
    'Más': ['More', 'Més'],
    'Paso': ['Step', 'Pas'],
    'Al principio': ['To the start', 'Al principi'],
    'Paso anterior': ['Previous step', 'Pas anterior'],
    'Paso siguiente': ['Next step', 'Pas següent'],
    'Al presente': ['To the present', 'Al present'],
    'Reproducir la bitácora': ['Replay the log', 'Reproduir la bitàcola'],
    'Pasos por segundo': ['Steps per second', 'Passos per segon'],
    'Con sonido': ['With sound', 'Amb so'],
    'Volver al presente': ['Back to the present', 'Tornar al present'],
    'Rama nueva: {x}': ['New branch: {x}', 'Branca nova: {x}'],
    'Elige antes un paso del pasado': ['Pick a past step first', 'Tria abans un pas del passat'],
    'Renombrar la rama…': ['Rename branch…', 'Reanomenar la branca…'],
    'Nombre de la rama': ['Branch name', 'Nom de la branca'],
    'Dejar de apuntar en la bitácora': ['Stop logging', 'Deixar d’apuntar a la bitàcola'],
    'Volver a apuntar en la bitácora': ['Resume logging', 'Tornar a apuntar a la bitàcola'],
    'La bitácora vuelve a apuntar': ['The log is recording again', 'La bitàcola torna a apuntar'],
    'La bitácora deja de apuntar en este ordenador': ['The log stops recording on this computer', 'La bitàcola deixa d’apuntar en aquest ordinador'],
    'La bitácora no apunta en este ordenador.': ['The log is not recording on this computer.', 'La bitàcola no apunta en aquest ordinador.'],
    'Vaciar la bitácora…': ['Clear the log…', 'Buidar la bitàcola…'],
    'Se borran todos los pasos y las ramas de la bitácora de este proyecto; el proyecto se queda como está. ¿Seguir?':
      ['Every step and branch in this project’s log will be deleted; the project stays as it is. Continue?',
        'S’esborren tots els passos i les branques de la bitàcola d’aquest projecte; el projecte es queda com està. Continuar?'],
    'Bitácora vacía': ['Log cleared', 'Bitàcola buida'],
    'Paso {x} de {y}': ['Step {x} of {y}', 'Pas {x} de {y}'],
    'El principio': ['The beginning', 'El principi'],
    'Estás mirando el pasado: lo que cambies abre una rama desde aquí.': ['You are looking at the past: anything you change opens a branch from here.', 'Estàs mirant el passat: el que canviïs obre una branca des d’aquí.'],
    '{n} pasos': ['{n} steps', '{n} passos'],
    'Agente': ['Agent', 'Agent'],
    'Cambio en el proyecto': ['Change to the project', 'Canvi al projecte']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
  Object.assign(MCP_ORDENES_CA, {
    bitacora: "La bitàcola del projecte: tots els passos amb la seva hora, qui els va fer (usuari o agent) i què van canviar, desats amb el projecte, i les seves branques. accion leer (per omissió): els passos, els últims primer, amb filtre per data (desde/hasta, ISO o «hoy», «ayer»), per text (buscar: una pista, un dispositiu) i per autor. ir: posa el projecte com era en un pas (paso:N, el número de leer), sense tocar el desfer; presente: el torna a com era; rama: obre una branca des del pas que es mira o des de paso:N."
  });
})();
})(); // ── fin de los nombres propios
