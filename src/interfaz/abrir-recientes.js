/* ============================================================================
   ABRIR RECIENTES
   Archivo ▸ Abrir recientes: los diez últimos proyectos abiertos o guardados
   —carpetas «… Project», paquetes .dawnpack y archivos .dawning—, el último
   arriba.
   Lo que se recuerda es el ASA que dio el navegador (un FileSystemHandle), no
   una ruta: una página no ve rutas, pero un asa se puede guardar en IndexedDB
   y, otro día, pedirle permiso otra vez. Va en 'sesion', junto a la carpeta de
   presets, que es el mismo mecanismo. De ahí salen sus tres límites: la lista
   es de ESTE navegador en ESTE ordenador, no del proyecto; sin el API de
   archivos (Safari, Firefox) no hay nada que recordar —lo que abre el <input>
   es una copia, no un sitio—; y un sitio que se ha movido o borrado no se
   puede encontrar: se quita de la lista y se dice.
   Abrir desde la lista pasa por los MISMOS cargadores que los tres diálogos
   (`abrirCarpetaProyecto`, `abrirPaquete`, `abrirDawning`): no hay una segunda
   manera de abrir un proyecto. Lo importado —DAWproject, Ableton Live— no se
   apunta al abrirlo, porque es una conversión: entra cuando se guarda.
   El permiso se pide con el clic del menú, que es el gesto que exige el
   navegador, y en modo de LECTURA, como lo da el diálogo de abrir: escribir lo
   pide ⌘S cuando toca, como siempre.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { recMismo, recientesLeer, recientesEscribir, recEnFila, recientesArrancar, recienteQuitar, recientesVaciar, recientesMenu, soltadoProyecto, abrirSoltado, relink });
Object.defineProperties(globalThis, { RECIENTES_MAX: { get: () => RECIENTES_MAX, enumerable: true, configurable: true }, RECIENTES: { get: () => RECIENTES, set: v => { RECIENTES = v; }, enumerable: true, configurable: true }, REC_COLA: { get: () => REC_COLA, set: v => { REC_COLA = v; }, enumerable: true, configurable: true }, recientesHay: { get: () => recientesHay, enumerable: true, configurable: true }, recienteApuntar: { get: () => recienteApuntar, set: v => { recienteApuntar = v; }, enumerable: true, configurable: true }, recLimpio: { get: () => recLimpio, enumerable: true, configurable: true } });
const RECIENTES_MAX = 10;
let RECIENTES = [];                 // [{ h, tipo: 'carpeta' | 'paquete' | 'dawning', ts }], el último primero
let REC_COLA = Promise.resolve();   // de uno en uno: comparar asas (isSameEntry) es asíncrono
const recientesHay = () => typeof window.showOpenFilePicker === 'function' || typeof window.showDirectoryPicker === 'function';
const recValido = r => !!(r && r.h && (r.h.kind === 'file' || r.h.kind === 'directory') && ['carpeta', 'paquete', 'dawning'].includes(r.tipo));
/* El mismo sitio: la misma entrada de la lista (mismo instante y nombre) o, si
   no, la misma asa. Lo primero hace falta para quitar una que ya no existe, con
   la que el navegador puede negarse a comparar. */
async function recMismo(a, b) {
  if (a.ts === b.ts && a.tipo === b.tipo && a.h.name === b.h.name) return true;
  try { return a.h.kind === b.h.kind && await a.h.isSameEntry(b.h); } catch (e) { return false; }
}
async function recientesLeer() {
  let l = null;
  try { l = await idbLeer('sesion', 'recientes'); } catch (e) { globalThis.calla?.(e) }
  return Array.isArray(l) ? l.filter(recValido).slice(0, RECIENTES_MAX) : [];
}
async function recientesEscribir(l) {
  RECIENTES = l;
  try { await idbGuardar('sesion', 'recientes', l); } catch (e) { globalThis.calla?.(e) }
}
/* Todo lo que toca la lista va en fila y lee la GUARDADA, no la de memoria:
   con dos ventanas de DAWning abiertas, la memoria de una no sabe lo que
   apuntó la otra y la pisaría. */
function recEnFila(fn) {
  REC_COLA = REC_COLA.then(fn).catch(e => { globalThis.calla?.(e) });
  return REC_COLA;
}
function recientesArrancar() {
  if (!recientesHay()) return REC_COLA;
  /* volver a la ventana la pone al día con lo que haya apuntado otra */
  addEventListener('focus', () => recEnFila(async () => { RECIENTES = await recientesLeer(); }));
  return recEnFila(async () => { RECIENTES = await recientesLeer(); });
}
/* Lo pone el primero, sin repetirlo. Lo llaman los tres cargadores al abrir y
   los tres guardados al escribir. */
function recienteApuntar(h, tipo) {
  if (!h || !recientesHay()) return REC_COLA;
  const nuevo = { h, tipo, ts: Date.now() };
  return recEnFila(async () => {
    const l = await recientesLeer(), queda = [];
    for (const r of l) if (!(r.h.kind === h.kind && await recMismo(r, { h, tipo, ts: -1 }))) queda.push(r);
    await recientesEscribir([nuevo, ...queda].slice(0, RECIENTES_MAX));
  });
}
function recienteQuitar(r) {
  return recEnFila(async () => {
    const l = await recientesLeer(), queda = [];
    for (const x of l) if (!await recMismo(x, r)) queda.push(x);
    await recientesEscribir(queda);
  });
}
function recientesVaciar() {
  toast('Lista de recientes vaciada');
  return recEnFila(() => recientesEscribir([]));
}
const recLimpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* Lo que se enseña: el nombre a la izquierda —el de la carpeta, o el del
   archivo sin su extensión— y a la derecha qué es, en la columna del atajo. */
function recRotulo(r) {
  const nom = String(r.h.name || '');
  if (r.tipo === 'carpeta') return { n: nom, k: T('carpeta') };
  const m = /^(.+)\.([^.]+)$/.exec(nom);
  return m ? { n: m[1], k: m[2].toLowerCase() } : { n: nom, k: r.tipo === 'paquete' ? 'dawnpack' : 'dawning' };
}
/* El submenú. Si dos dicen lo mismo —dos carpetas «Tema Project» en sitios
   distintos, y la ruta no la ve una página—, la última vez que se usó cada
   una las separa. */
function recientesMenu() {
  if (!recientesHay()) return ['Este navegador no recuerda dónde están los archivos'];
  if (!RECIENTES.length) return ['Todavía no hay ninguno'];
  const rs = RECIENTES.map(r => Object.assign({ r }, recRotulo(r)));
  const clave = x => x.n + '\u0000' + x.k, cuenta = new Map();
  rs.forEach(x => cuenta.set(clave(x), (cuenta.get(clave(x)) || 0) + 1));
  const cuando = ts => new Date(ts).toLocaleString(IDIOMA === 'en' ? 'en-GB' : IDIOMA === 'ca' ? 'ca-ES' : 'es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return [
    ...rs.map(x => [recLimpio(x.n), () => recienteAbrir(x.r),
      recLimpio(x.k + (cuenta.get(clave(x)) > 1 ? ' · ' + cuando(x.r.ts) : '')), null, 1]),
    '-',
    ['Vaciar la lista', recientesVaciar]
  ];
}
/* Lectura: lo que da el diálogo de abrir. Un asa recordada vuelve sin permiso
   la mayoría de las veces, y pedirlo exige el gesto: el clic que nos ha
   traído hasta aquí. 'falta' es que el sitio ya no existe. */
async function recientePermiso(h) {
  let per = 'prompt';
  try { per = h.queryPermission ? await h.queryPermission({ mode: 'read' }) : 'granted'; }
  catch (e) { if (e && e.name === 'NotFoundError') return 'falta'; }
  if (per !== 'granted' && h.requestPermission) {
    try { per = await h.requestPermission({ mode: 'read' }); }
    catch (e) { return e && e.name === 'NotFoundError' ? 'falta' : 'denied'; }
  }
  return per;
}
function recienteDesaparecido(r) {
  toast(T('«{x}» ya no está donde estaba: sale de la lista de recientes').replace('{x}', r.h.name), 6000);
  recienteQuitar(r);
  return false;
}
async function recienteAbrir(r) {
  const per = await recientePermiso(r.h);
  if (per === 'falta') return recienteDesaparecido(r);
  if (per !== 'granted') { toast(T('Sin permiso para abrir «{x}»').replace('{x}', r.h.name), 5000); return false; }
  let file = null;
  try {
    /* ¿sigue ahí? Si no, NotFoundError, y eso no es «no se pudo abrir» */
    if (r.tipo === 'carpeta') await r.h.getFileHandle('proyecto.dawning');
    else file = await r.h.getFile();
  } catch (e) {
    if (e && e.name === 'NotFoundError') return recienteDesaparecido(r);
    toast(T('No se pudo abrir: ') + (e.message || e), 8000); return false;
  }
  if (r.tipo === 'carpeta') return abrirCarpetaProyecto(r.h);
  if (r.tipo === 'paquete') return abrirPaquete(file, r.h);
  let text;
  try { text = await file.text(); } catch (e) { toast(T('No se pudo abrir: ') + (e.message || e), 8000); return false; }
  return abrirDawning(text, r.h);
}
/* ============================================================================
   SOLTAR UN PROYECTO EN EL ARREGLO
   Un .dawning, un .dawnpack o una carpeta «… Project» soltados en el arreglo
   se abren, como un .als (Lord Labsubs, 12-oct-2026), por los mismos
   cargadores que Archivo ▸ Abrir…: no hay otra manera de abrir un proyecto.
   Al navegador se le pide el ASA de lo soltado (`getAsFileSystemHandle`,
   Chrome y Edge): con ella se sabe dónde vive —⌘S vuelve a la carpeta, y lo
   soltado entra en Abrir recientes— y una carpeta se puede leer; sin ella,
   un archivo se abre igual desde su copia y una carpeta no se puede.
   Lo que hay que leer del arrastre se lee DURANTE el evento: pasado el primer
   `await`, `dataTransfer` ya no da nada. Por eso `soltadoProyecto` es
   síncrono y devuelve promesas, y quien suelta copia la lista de archivos
   antes de esperar a nada.
   Una carpeta sin proyecto.dawning no es un proyecto: sigue con lo de
   siempre, que es no hacer nada.
   ========================================================================== */
function soltadoProyecto(dt) {
  const fs = [...((dt && dt.files) || [])];
  return [...((dt && dt.items) || [])].filter(it => it.kind === 'file').map((it, k) => {
    let ent = null, f = null, h = Promise.resolve(null);
    try { ent = it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; } catch (e) { globalThis.calla?.(e) }
    try { f = it.getAsFile ? it.getAsFile() : fs[k]; } catch (e) { f = fs[k]; }
    try { if (it.getAsFileSystemHandle) h = it.getAsFileSystemHandle().catch(() => null); } catch (e) { globalThis.calla?.(e) }
    const nombre = (ent && ent.name) || (f && f.name) || '';
    const tipo = ent && ent.isDirectory ? 'carpeta' : /\.dawnpack$/i.test(nombre) ? 'paquete' : /\.dawning$/i.test(nombre) ? 'dawning' : null;
    return { nombre, tipo, f, h };
  });
}
/* Abre el primero que sea un proyecto. Devuelve si lo era: si no, el arreglo
   sigue con lo suyo (audio, un .als). */
async function abrirSoltado(lista) {
  for (const x of lista.filter(x => x.tipo)) {
    const h = await x.h;
    try {
      if (x.tipo === 'carpeta') {
        if (!h || h.kind !== 'directory') continue;               // sin el API, una carpeta no se lee
        try { await h.getFileHandle('proyecto.dawning'); } catch (e) { continue; }   // no es de proyecto
        await abrirCarpetaProyecto(h); return true;
      }
      const file = h && h.kind === 'file' ? await h.getFile() : x.f;
      if (!file) continue;
      if (x.tipo === 'paquete') await abrirPaquete(file, h && h.kind === 'file' ? h : null);
      else await abrirDawning(await file.text(), h && h.kind === 'file' ? h : null);
      return true;
    } catch (e) { toast(T('No se pudo abrir: ') + (e.message || e), 8000); return true; }
  }
  return false;
}

Object.assign(EN, {
  'Abrir recientes': 'Open recent',
  'Vaciar la lista': 'Clear list',
  'carpeta': 'folder',
  'Todavía no hay ninguno': 'None yet',
  'Este navegador no recuerda dónde están los archivos': 'This browser does not remember where files are',
  'Lista de recientes vaciada': 'Recent list cleared',
  'Sin permiso para abrir «{x}»': 'No permission to open «{x}»',
  '«{x}» ya no está donde estaba: sale de la lista de recientes': '«{x}» is no longer where it was: it leaves the recent list'
});

async function relink() {
  if (!FILES.size) { toast('Abre primero la carpeta con los audios'); return; }
  let n = 0;
  /* Sólo recorría los clips, así que la muestra de un instrumento y los pads
     de Drammar no se revinculaban nunca por mucho que estuvieran en la
     carpeta. usedBuffers() ya sabe de los tres sitios. */
  const porClip = new Map();
  P.tracks.forEach(t => t.clips.forEach(c => { if (c.bufId && c.name) porClip.set(c.bufId, c.name); }));
  const usos = clipDiscoUsos();
  /* Los que FALTAN: `usedBuffers()` sólo da los que están, así que esto no
     revinculaba nunca nada (visto el 13-oct-2026 al probar los clips del
     disco). */
  for (const id of usedBuffers(true)) {
    if (BUFFERS.has(id)) continue;
    const quiero = BUFNAMES.get(id) || porClip.get(id);
    if (!quiero) continue;
    // se acepta el mismo nombre con otra extensión: al guardar en carpeta las
    // copias de trabajo salen en .wav aunque el original fuera .aiff
    const base = String(quiero).replace(/\.[^.]+$/, '');
    const key = [...FILES.keys()].find(k => {
      const f = k.split('/').pop();
      return f === quiero || f.replace(/\.[^.]+$/, '') === base;
    });
    if (!key) continue;
    const a = await firmaArchivo(key); if (!a) continue;
    /* CLIPS DEL DISCO: uno largo de los clips se lee del disco, como al abrir. */
    if (CLIP_EXT_DISCO.test(key) && usos.clips.has(id) && !usos.inst.has(id) && !usos.ram.has(id)) {
      const cab = await clipDiscoCab(a.f);
      if (cab && clipDiscoQuiere(cab)) {
        clipDiscoMontar(id, quiero, a.f, cab, null, a.h, key.split('/').pop());
        FILE_BUF.set(key, { id, firma: a.firma }); n++;
        continue;
      }
    }
    let buf; try { buf = await decodificarAudio(await a.f.arrayBuffer(), key); } catch (e) { continue; }
    BUFFERS.set(id, buf); ORIG.set(id, { src: a.h, name: quiero, size: a.f.size });
    BUFNAMES.set(id, quiero); FILE_BUF.set(key, { id, firma: a.firma });
    E.registerBuffer(id, buf); buildPeaks(id, buf); n++;
  }
  if (n) E.rebuild();          // las muestras de instrumento necesitan reconstruir
  renderAll(); toast(n ? n + ' audios revinculados' : 'No se encontraron coincidencias');
}

})(); // ── fin de los nombres propios
