/* ============================ CLIPS DEL DISCO · la zona de trabajo ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { clipZonaRaiz, clipZonaCerrojo, clipZonaLimpiar, clipZonaSes, clipZonaElegir, clipZonaSoltar, clipDiscoEscribir, clipCopiaBuscar, clipCopiaApuntar, clipCopiaTrasGuardar, clipCopiaDeArchivo, clipCopiaMontada, clipDiscoCambiar, clipDiscoRevisar, clipDiscoVentana });
Object.defineProperties(globalThis, { CLIP_COPIAS_TOPE: { get: () => CLIP_COPIAS_TOPE, set: v => { CLIP_COPIAS_TOPE = v; }, enumerable: true, configurable: true }, CLIP_ZONA_OPFS: { get: () => CLIP_ZONA_OPFS, set: v => { CLIP_ZONA_OPFS = v; }, enumerable: true, configurable: true }, CLIP_REV_AUTO: { get: () => CLIP_REV_AUTO, set: v => { CLIP_REV_AUTO = v; }, enumerable: true, configurable: true }, CLIP_PUENTE_S: { get: () => CLIP_PUENTE_S, set: v => { CLIP_PUENTE_S = v; }, enumerable: true, configurable: true }, CLIP_SES: { get: () => CLIP_SES, enumerable: true, configurable: true }, CLIP_ZONA: { get: () => CLIP_ZONA, enumerable: true, configurable: true }, CLIP_FIRMAS: { get: () => CLIP_FIRMAS, enumerable: true, configurable: true }, clipDiscoProgramar: { get: () => clipDiscoProgramar, set: v => { clipDiscoProgramar = v; }, enumerable: true, configurable: true }, CLIP_VENT: { get: () => CLIP_VENT, enumerable: true, configurable: true } });
/* ============================================================================
   CLIPS DEL DISCO · la zona de trabajo
   Lo largo que NO existe en ningún archivo —una toma, Consolidar, invertir,
   Separar stems, lo volcado a clip— y lo comprimido —MP3, FLAC, OGG, M4A, que
   no se puede leer a trozos— también se lee del disco: al terminar, se
   escribe en un WAV de coma flotante y desde ahí suena (13-oct-2026, la parte 2
   de los clips del disco; diseño en `claude/clips-disco.md`).
   · DÓNDE: en el almacenamiento privado del navegador (OPFS, `DAWning/`) si lo
     hay; abierto como archivo (`file://`, DAWning.app) no lo hay, y entonces
     en una carpeta que se elige UNA vez —«DAWning trabajo» dentro de ella—,
     recordada en IndexedDB como la de presets (lo eligió Lord Labsubs). Sin
     ninguna de las dos, lo largo se queda en memoria y un aviso lo dice.
   · QUÉ HAY DENTRO: `zona/<sesión>/`, lo de esta ventana —se borra cuando
     ninguna ventana la tiene abierta: cada una sujeta su cerrojo
     (`navigator.locks`)— y `copias/`, las COPIAS DE TRABAJO de lo comprimido,
     que se quedan para la próxima vez (una por archivo y frecuencia, LRU
     hasta `CLIP_COPIAS_TOPE`, índice en IndexedDB `copias:lista`).
   · CUÁNDO: `clipDiscoRevisar` mira lo que está en memoria con la regla de
     AUTO (la de abrir: un minuto, o el tope de 1 GB) y lo pasa al disco
     (`clipDiscoADisco`): leyéndolo de su archivo si es un WAV o un AIFF igual
     al de memoria, de su copia si es comprimido, o escribiéndolo en la zona.
     Lo lanza `addBuffer` (`clipDiscoProgramar`), abrir un proyecto y, cada
     cinco segundos, cualquier cosa que haya cambiado la regla.
   · SIN CORTAR: el `warp-proc` deja las voces que suenan en los canales de
     memoria (`puente`), y los eventos de los dos segundos siguientes también.
   · GUARDAR: lo de la zona se copia tal cual —WAV de 32 bits en coma
     flotante— y se lee de la copia; el archivo de la zona se borra. Una copia
     de trabajo guarda su ORIGINAL (el MP3, el FLAC…) y sigue leyendo de la
     copia, que queda apuntada también con la firma del archivo guardado.
   ========================================================================== */
let CLIP_COPIAS_TOPE = 4 * 1073741824;     // las copias de trabajo: 4 GB, se va la más vieja
let CLIP_ZONA_OPFS = true;                 // las pruebas lo apagan para probar la carpeta elegida
let CLIP_REV_AUTO = true;                  // y esto, para que nada pase al disco solo
let CLIP_PUENTE_S = 2;                     // lo que se sigue leyendo de memoria tras pasar al disco
const CLIP_SES = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CLIP_ZONA = { opfs: undefined, carpeta: undefined, raiz: null, ses: null, avisado: false, cerrojo: false };
const CLIP_FIRMAS = new Map();             // id → firma del archivo comprimido del que salió
let CLIP_REV = null, CLIP_REV_OTRA = false, CLIP_REV_T = 0;

/* ---- dónde ---- */
async function clipZonaOpfs() {
  if (CLIP_ZONA.opfs !== undefined) return CLIP_ZONA.opfs;
  try {
    const r = await navigator.storage.getDirectory();
    CLIP_ZONA.opfs = await r.getDirectoryHandle('DAWning', { create: true });
    /* Que el navegador no la tire con el disco lleno sin preguntar. */
    try { if (navigator.storage.persist) navigator.storage.persist(); } catch (e) { globalThis.calla?.(e) }
  } catch (e) { CLIP_ZONA.opfs = null; }
  return CLIP_ZONA.opfs;
}
/* La carpeta elegida, con permiso de escritura; con `gesto` (un clic del
   usuario) lo pide si hace falta. */
async function clipZonaCarpeta(gesto) {
  let h = CLIP_ZONA.carpeta;
  if (h === undefined) {
    try { h = await idbLeer('sesion', 'carpetaTrabajo'); } catch (e) { h = null; }
    CLIP_ZONA.carpeta = h || null;
  }
  if (!h) return null;
  try {
    let per = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted';
    if (per !== 'granted' && gesto && h.requestPermission) per = await h.requestPermission({ mode: 'readwrite' });
    if (per !== 'granted') return null;
    return h.name === 'DAWning trabajo' ? h : await h.getDirectoryHandle('DAWning trabajo', { create: true });
  } catch (e) { return null; }
}
async function clipZonaRaiz(gesto) {
  if (CLIP_ZONA.raiz) return CLIP_ZONA.raiz;
  /* CARPETA DE DAWNING: primero Temporales, dentro de la carpeta de DAWning. */
  const r = await dwcZona() || (CLIP_ZONA_OPFS && await clipZonaOpfs()) || await clipZonaCarpeta(gesto);
  if (r) { CLIP_ZONA.raiz = r; clipZonaCerrojo(); }
  return r;
}
/* El cerrojo de esta ventana: mientras exista, nadie borra su zona. */
function clipZonaCerrojo() {
  if (CLIP_ZONA.cerrojo || typeof navigator === 'undefined' || !navigator.locks) return;
  CLIP_ZONA.cerrojo = true;
  navigator.locks.request('dawning-zona-' + CLIP_SES, () => new Promise(() => { })).catch(e => { globalThis.calla?.(e) });
}
/* Las zonas de las ventanas que ya no están. */
async function clipZonaLimpiar(zona) {
  if (typeof navigator === 'undefined' || !navigator.locks || !zona || !zona.entries) return 0;
  const otras = [];
  try { for await (const [n, h] of zona.entries()) if (h.kind === 'directory' && n !== CLIP_SES) otras.push(n); } catch (e) { return 0; }
  let k = 0;
  for (const n of otras) {
    await navigator.locks.request('dawning-zona-' + n, { ifAvailable: true }, async l => {
      if (!l) return;
      try { await zona.removeEntry(n, { recursive: true }); k++; } catch (e) { globalThis.calla?.(e) }
    }).catch(e => { globalThis.calla?.(e) });
  }
  return k;
}
async function clipZonaSes(gesto) {
  if (CLIP_ZONA.ses) return CLIP_ZONA.ses;
  const r = await clipZonaRaiz(gesto);
  if (!r) return null;
  try {
    const z = await r.getDirectoryHandle('zona', { create: true });
    CLIP_ZONA.ses = await z.getDirectoryHandle(CLIP_SES, { create: true });
    clipZonaLimpiar(z);
  } catch (e) { return null; }
  return CLIP_ZONA.ses;
}
/* Elegir la carpeta de trabajo (con el gesto de un clic). */
async function clipZonaElegir() {
  if (!window.showDirectoryPicker) { toast(T('Tu navegador no permite elegir una carpeta de trabajo'), 6000); return 0; }
  let h;
  try { h = await window.showDirectoryPicker({ id: 'dawning-trabajo', mode: 'readwrite', startIn: 'music' }); }
  catch (e) { return 0; }
  CLIP_ZONA.carpeta = h; CLIP_ZONA.raiz = null; CLIP_ZONA.ses = null;
  try { await idbGuardar('sesion', 'carpetaTrabajo', h); } catch (e) { globalThis.calla?.(e) }
  toast(T('Carpeta de trabajo: «{x}»').replace('{x}', h.name), 5000);
  return clipDiscoRevisar();
}
/* Sin zona: una vez por sesión, el aviso con el botón que la da. */
async function clipZonaAvisar() {
  if (CLIP_ZONA.avisado || CLIP_ZONA.raiz || typeof window === 'undefined' || !window.showDirectoryPicker) return;
  CLIP_ZONA.avisado = true;
  if (DWC.estado === 'pedir' && DWC.dir) {
    mcpAviso(T('Hay audio largo en memoria. DAWning puede leerlo del disco, desde su carpeta, y dejar la memoria libre.'),
      [[T('Dar permiso a «{x}»').replace('{x}', DWC.dir.name), async () => { if (await dwcReabrir()) { CLIP_ZONA.raiz = null; await clipDiscoRevisar(); } }],
       [T('Elegir carpeta de trabajo…'), clipZonaElegir]], T('Carpeta de DAWning'));
    return;
  }
  let h = CLIP_ZONA.carpeta;
  if (h === undefined) { try { h = await idbLeer('sesion', 'carpetaTrabajo'); } catch (e) { h = null; } CLIP_ZONA.carpeta = h || null; }
  const txt = T('Hay audio largo en memoria. Con una carpeta de trabajo, DAWning lo lee del disco y la memoria queda libre.');
  mcpAviso(txt, h
    ? [[T('Dar permiso a «{x}»').replace('{x}', h.name), async () => { if (await clipZonaRaiz(true)) await clipDiscoRevisar(); }],
       [T('Elegir otra…'), clipZonaElegir]]
    : [[T('Elegir carpeta de trabajo…'), clipZonaElegir]], T('Carpeta de trabajo'));
}
/* Borrar el archivo de la zona de un audio: ya no hace falta. Con un rato,
   por si quedaba una lectura en camino. */
function clipZonaSoltar(d, ms) {
  const z = d && d.zona;
  if (!z) return;
  d.zona = null;
  setTimeout(() => { z.dir.removeEntry(z.nombre).catch(e => { globalThis.calla?.(e) }); }, ms == null ? 5000 : ms);
}

/* ---- escribir ---- */
/* Un AudioBuffer a un WAV de coma flotante de 32 bits, por trozos. Null si
   pasaría de 4 GB (unas tres horas en estéreo a 48 kHz). */
async function clipDiscoEscribir(dir, nombre, buf) {
  const nc = buf.numberOfChannels, n = buf.length;
  if (n * nc * 4 + 44 > 0xFFFFFFFF) return null;
  const fh = await dir.getFileHandle(nombre, { create: true });
  const w = await fh.createWritable();
  try {
    await w.write(cabeceraWAV(n, nc, 4, buf.sampleRate, 32));
    const ch = [];
    for (let c = 0; c < nc; c++) ch.push(buf.getChannelData(c));
    const PASO = 65536;
    for (let i = 0; i < n; i += PASO) {
      const m = Math.min(PASO, n - i), x = new Float32Array(m * nc);
      for (let c = 0; c < nc; c++) { const s = ch[c]; for (let k = 0, o = c; k < m; k++, o += nc) x[o] = s[i + k]; }
      await w.write(x);
    }
    await w.close();
  } catch (e) { try { await w.abort(); } catch (e2) { globalThis.calla?.(e2) } throw e; }
  return { h: fh, f: await fh.getFile() };
}

/* ---- las copias de trabajo ---- */
const clipHash = s => {
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822507); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
};
let CLIP_COPIAS_COLA = Promise.resolve();
const clipCopiasEnFila = fn => (CLIP_COPIAS_COLA = CLIP_COPIAS_COLA.then(fn, fn));
async function clipCopiasDir(crear) {
  const r = await clipZonaRaiz();
  if (!r) return null;
  try { return await r.getDirectoryHandle('copias', { create: !!crear }); } catch (e) { return null; }
}
/* La copia de un archivo comprimido (`clave`: su firma y la frecuencia). */
function clipCopiaBuscar(clave) {
  return clipCopiasEnFila(async () => {
    let l;
    try { l = (await idbLeer('sesion', 'copias:lista')) || []; } catch (e) { return null; }
    const x = l.find(e => e && e.k === clave);
    if (!x) return null;
    const dir = await clipCopiasDir(false);
    try {
      const h = await dir.getFileHandle(x.a), f = await h.getFile();
      l.forEach(e => { if (e.a === x.a) e.t = Date.now(); });
      try { await idbGuardar('sesion', 'copias:lista', l); } catch (e) { globalThis.calla?.(e) }
      return { f, h, archivo: x.a };
    } catch (e) {
      if (dir) try { await idbGuardar('sesion', 'copias:lista', l.filter(e2 => e2.a !== x.a)); } catch (e2) { globalThis.calla?.(e2) }
      return null;
    }
  });
}
/* Apuntar `clave` → `archivo`, y que no pasen del tope: se van las más viejas
   que no esté leyendo esta ventana. */
function clipCopiaApuntar(clave, archivo, bytes) {
  return clipCopiasEnFila(async () => {
    let l;
    try { l = ((await idbLeer('sesion', 'copias:lista')) || []).filter(e => e && e.k !== clave); } catch (e) { l = []; }
    const ya = l.find(e => e.a === archivo);
    l.push({ k: clave, a: archivo, b: bytes || (ya && ya.b) || 0, t: Date.now() });
    const enUso = new Set();
    BUFFERS.forEach(b => { if (b && b.disco && b.disco.copia) enUso.add(b.disco.copia); });
    const porArchivo = new Map();
    l.forEach(e => { const p = porArchivo.get(e.a) || { b: 0, t: 0 }; p.b = Math.max(p.b, e.b); p.t = Math.max(p.t, e.t); porArchivo.set(e.a, p); });
    let tot = 0; porArchivo.forEach(p => tot += p.b);
    const viejas = [...porArchivo].filter(([a]) => !enUso.has(a) && a !== archivo).sort((p, q) => p[1].t - q[1].t);
    const dir = await clipCopiasDir(false), fuera = new Set();
    while (tot > CLIP_COPIAS_TOPE && viejas.length) {
      const [a, p] = viejas.shift();
      fuera.add(a); tot -= p.b;
      if (dir) try { await dir.removeEntry(a); } catch (e) { globalThis.calla?.(e) }
    }
    try { await idbGuardar('sesion', 'copias:lista', l.filter(e => !fuera.has(e.a))); } catch (e) { globalThis.calla?.(e) }
  });
}
async function clipCopiaGuardar(clave, buf) {
  const dir = await clipCopiasDir(true);
  if (!dir) return null;
  const archivo = 'c' + clipHash(clave) + '.wav';
  const w = await clipDiscoEscribir(dir, archivo, buf);
  if (!w) return null;
  await clipCopiaApuntar(clave, archivo, w.f.size);
  return Object.assign(w, { archivo });
}
/* Guardado el ORIGINAL de una copia: que al volver a abrirlo se encuentre la
   misma copia y, salvo `mantener` (el paquete, que puede guardarse encima de
   sí mismo), que lo que haga falta del original se lea de ahí. */
async function clipCopiaTrasGuardar(id, f, h, firma, mantener) {
  const b = BUFFERS.get(id);
  if (!b || !b.disco || !b.disco.copia || !f) return;
  const fm = firma || clipDiscoFirma(f);
  if (!mantener) {
    const o = ORIG.get(id);
    ORIG.set(id, { src: h || f, name: (o && o.name) || f.name, size: f.size });
    CLIP_FIRMAS.set(id, fm);
  }
  await clipCopiaApuntar(fm + '|' + b.disco.sr, b.disco.copia, b.disco.f.size);
}
/* Un comprimido soltado o importado que ya tiene copia: se lee de ella, sin
   descodificar, si AUTO lo quiere en el disco. */
async function clipCopiaDeArchivo(key, a) {
  if (CLIP_EXT_DISCO.test(key) || clipDiscoModo() === 1 || typeof ctx === 'undefined' || !ctx) return null;
  const cop = await clipCopiaBuscar(clipDiscoFirma(a.f) + '|' + ctx.sampleRate);
  const cab = cop && await clipDiscoCab(cop.f);
  if (!cab || !clipDiscoQuiere(cab)) return null;
  const id = uid('b'), nombre = key.split('/').pop();
  clipDiscoMontar(id, nombre, cop.f, cab, null, null);
  BUFFERS.get(id).disco.copia = cop.archivo;
  ORIG.set(id, { src: a.h || a.f, name: nombre, size: a.f.size });
  CLIP_FIRMAS.set(id, clipDiscoFirma(a.f));
  return { id, reutilizado: false };
}
/* Abrir un proyecto: un comprimido montado desde su copia recuerda su
   original —el asa, o los bytes si viene de un paquete—. */
async function clipCopiaMontada(id, dd, archivo) {
  const b = BUFFERS.get(id);
  if (!b || !b.disco) return;
  b.disco.copia = dd.copia;
  const nom = archivo || BUFNAMES.get(id) || 'audio';
  if (dd.origH) ORIG.set(id, { src: dd.origH, name: nom, size: dd.orig.size });
  else {
    let by = null;
    try { by = new Uint8Array(await dd.orig.arrayBuffer()); } catch (e) { by = null; }
    if (by) ORIG.set(id, { bytes: by, name: nom, size: by.length });
  }
}

/* ---- de memoria al disco ---- */
/* El audio `id`, que está en memoria, pasa a leerse del disco con el mismo
   id: lo que suena no se corta. */
function clipDiscoCambiar(id, f, cab, firma, extra) {
  const b = clipDiscoNuevo(f, cab, firma);
  Object.assign(b.disco, extra || {});
  BUFFERS.set(id, b);
  if (typeof E !== 'undefined' && E && E.registerBuffer) E.registerBuffer(id, b);
  /* La onda ya está; la de una copia se guarda, que vuelve a abrirse. */
  const pk = PEAKS.get(id), L0 = pk && !pk.parcial && pk.niveles && pk.niveles[0];
  if (L0 && b.disco.copia) clipDiscoGuardarPicos('picos:' + b.disco.firma + '|' + cab.off + '|' + b.disco.len, { n: L0.pk.length / (2 * L0.ch), nc: L0.ch, pk: L0.pk, ex: L0.ex });
  if (!pk || pk.parcial) buildPeaks(id, b);
  return b;
}
/* Lo que ya se miró de cada audio de memoria: no hay archivo del que leerlo
   y hay que escribirlo (y, si salió de un comprimido, con qué firma). */
const CLIP_ESCRIBIR = new WeakMap();
async function clipDiscoADisco(id, b) {
  if (!b || b.disco || BUFFERS.get(id) !== b) return false;
  let x = CLIP_ESCRIBIR.get(b);
  if (!x) {
    const o = ORIG.get(id);
    let fo = null;
    if (o && o.src) { try { fo = o.src.getFile ? await o.src.getFile() : o.src; } catch (e) { fo = null; } }
    if (!(typeof Blob !== 'undefined' && fo instanceof Blob)) fo = null;
    const cabO = fo ? await clipDiscoCab(fo) : null;
    /* El archivo de donde vino, si se lee a trozos y da lo mismo que memoria:
       no se escribe nada. */
    if (cabO && cabO.sr === b.sampleRate && cabO.frames === b.length && cabO.nc === b.numberOfChannels) {
      if (BUFFERS.get(id) !== b) return false;
      clipDiscoCambiar(id, fo, cabO, null, null);
      return true;
    }
    /* Lo comprimido va a su copia de trabajo; lo demás, a la zona. */
    x = { firma: !cabO && (fo || (o && o.bytes)) ? (CLIP_FIRMAS.get(id) || (fo ? clipDiscoFirma(fo) : null)) : null };
    CLIP_ESCRIBIR.set(b, x);
  }
  if (!await clipZonaRaiz()) { clipZonaAvisar(); return false; }
  let r = null;
  try {
    if (x.firma) r = await clipCopiaGuardar(x.firma + '|' + b.sampleRate, b);
    else {
      const z = await clipZonaSes();
      if (z) {
        const nombre = id + '.wav', w = await clipDiscoEscribir(z, nombre, b);
        if (w) r = Object.assign(w, { zona: { dir: z, nombre } });
      }
    }
  } catch (e) { r = null; }
  if (!r) return false;
  if (BUFFERS.get(id) !== b) { clipZonaSoltar(r, 0); return false; }     // cambió mientras se escribía
  const cab = await clipDiscoCab(r.f);
  if (!cab || BUFFERS.get(id) !== b) { clipZonaSoltar(r, 0); return false; }
  clipDiscoCambiar(id, r.f, cab, null, r.zona ? { zona: r.zona } : { copia: r.archivo });
  return true;
}
/* Lo que la regla quiere en el disco y está en memoria: los audios de los
   clips (no los de un instrumento ni los de «Mantener en memoria»), de un
   minuto o más, y, si lo de memoria pasa del tope, los más largos. */
function clipDiscoPendientes() {
  const modo = clipDiscoModo();
  if (modo === 1) return [];
  const { clips, inst, ram } = clipDiscoUsos();
  const van = [], resto = [];
  let mem = clipDiscoEnMemoria();
  BUFFERS.forEach((b, id) => {
    if (!b || b.disco || !clips.has(id) || inst.has(id) || ram.has(id) || CLIP_A_MEM.has(id)) return;
    if (typeof rmpEsSuya === 'function' && rmpEsSuya(id)) return;
    const x = [id, b, clipDiscoCoste(b.length, b.sampleRate, b.numberOfChannels)];
    if (modo === 2 || b.duration >= CLIP_DISCO_SEG) { van.push(x); mem -= x[2]; } else resto.push(x);
  });
  resto.sort((p, q) => q[2] - p[2]);
  for (const x of resto) { if (mem <= CLIP_DISCO_TOPE) break; van.push(x); mem -= x[2]; }
  return van;
}
/* Pasar al disco lo que toque. Una pasada a la vez; si piden otra mientras,
   se hace al acabar. Devuelve cuántos pasaron. */
function clipDiscoRevisar() {
  if (CLIP_REV) { CLIP_REV_OTRA = true; return CLIP_REV; }
  CLIP_REV = (async () => {
    let n = 0;
    do {
      CLIP_REV_OTRA = false;
      for (const [id, b] of clipDiscoPendientes()) if (await clipDiscoADisco(id, b)) n++;
    } while (CLIP_REV_OTRA);
    if (n && typeof renderAll === 'function') renderAll();
    return n;
  })().finally(() => { CLIP_REV = null; });
  return CLIP_REV;
}
function clipDiscoProgramar(ms) {
  if (!CLIP_REV_AUTO) return;
  clearTimeout(CLIP_REV_T);
  CLIP_REV_T = setTimeout(() => { clipDiscoRevisar(); }, ms == null ? 1500 : ms);
}
/* Cada cinco segundos, por si algo cambió la regla —un clip nuevo, el tope,
   el conmutador— sin pasar por `addBuffer`. */
setInterval(() => {
  if (!CLIP_REV_AUTO || CLIP_REV || typeof P === 'undefined' || !P) return;
  try { if (clipDiscoPendientes().length) clipDiscoRevisar(); } catch (e) { globalThis.calla?.(e) }
}, 5000);

/* ---- el zoom fino ---- */
/* Las muestras que se ven en el editor, cuando el zoom pasa del nivel fino de
   la onda: se leen del disco un tramo con margen y se guardan (cuatro
   audios). Mientras llegan, null, y el dibujo sigue con la onda. */
const CLIP_VENT = new Map();
function clipDiscoVentana(id, b, a, z) {
  const v = CLIP_VENT.get(id);
  const cubre = x => x && x.b === b && x.L && a >= x.a && z <= x.a + x.L.length;
  if (cubre(v)) return v;
  if (v && v.b === b && v.pend) return null;
  const m = Math.max(4096, z - a), a2 = Math.max(0, Math.floor(a - m)), z2 = Math.min(b.length, Math.ceil(z + m));
  if (!(z2 > a2) || z2 - a2 > 1 << 21) return null;
  const nv = { b, pend: true, a: 0, L: null, R: null };
  CLIP_VENT.delete(id); CLIP_VENT.set(id, nv);
  while (CLIP_VENT.size > 4) CLIP_VENT.delete(CLIP_VENT.keys().next().value);
  clipDiscoLeer(b.disco, a2, z2).then(ch => {
    if (CLIP_VENT.get(id) !== nv) return;
    nv.a = a2; nv.L = ch[0]; nv.R = ch[1] || ch[0]; nv.pend = false;
    requestAnimationFrame(() => { try { renderAE(); } catch (e) { globalThis.calla?.(e) } });
  }, () => { if (CLIP_VENT.get(id) === nv) CLIP_VENT.delete(id); });
  return null;
}

Object.assign(EN, {
  'Tu navegador no permite elegir una carpeta de trabajo': 'Your browser cannot choose a working folder',
  'Carpeta de trabajo: «{x}»': 'Working folder: «{x}»',
  'Hay audio largo en memoria. Con una carpeta de trabajo, DAWning lo lee del disco y la memoria queda libre.': 'There is long audio in memory. With a working folder, DAWning reads it from disk and the memory is freed.',
  'Dar permiso a «{x}»': 'Give access to «{x}»',
  'Elegir otra…': 'Choose another…',
  'Elegir carpeta de trabajo…': 'Choose working folder…',
  'Carpeta de trabajo': 'Working folder'
});

})(); // ── fin de los nombres propios
