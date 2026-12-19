/* ============================================================================
   EL GRABADOR NATIVO · las tomas, del motor al disco (DAWning para Mac, fase 6g)
   Lord Labsubs, 4-dic-2026: «pues vamos con el grabador nativo». Con el motor
   de DAWning para Mac, una toma ya no pasa por la memoria de la página: el
   nodo `grabador` del motor (`_mac/motor/grafo.js`) la deja en un anillo de
   memoria compartida y el proceso del motor la escribe, mientras suena, en un
   WAV de 32 bits en coma flotante (`_mac/motor/grabador.js`) en
   ~/Música/DAWning/Grabaciones. Lo eligió él: esa carpeta, ese formato, y que
   se borre sola como la zona de trabajo.
   · LA TOMA EMPIEZA EN SU SITIO. La página le dice al nodo desde qué trama
     grabar (`{on:true, f}`): la del arranque más la compensación de esa
     entrada, o la del arranque en una Drum Aux o un grupo. El archivo es la
     toma justa, sin la cabeza que `finishRecCuerpo` quitaba; lo que ya ha
     pasado cuando llega el mensaje sale del anillo del nodo (unos 5 s).
   · AL PARAR, el clip lee el archivo de Grabaciones por trozos, como un clip
     del disco (`ArchivoRemoto`: el archivo por `dawning-archivo://g/…`, que
     la carcasa sirve con Range). Si AUTO lo quiere en memoria (menos de un
     minuto), se carga entero, como una toma de antes.
   · LA TOMA A LA VISTA: el motor manda los picos de lo que va escribiendo
     (`pk`, `pe`, `pd`, uno cada 256 muestras, como `recPicos`).
   · SE BORRA SOLA: cuando la toma queda guardada dentro del proyecto —en su
     carpeta o en su paquete (`clipDiscoRepuntar`), o, la que estaba en
     memoria, al guardarla (`natGrabTrasGuardar`)—; y al cerrar DAWning con
     todo guardado, las de esta sesión que ya no usa ningún proyecto. Con
     cambios sin guardar se quedan todas: la copia automática las apunta por
     su nombre (no las copia en el navegador) y la recuperación las vuelve a
     leer de ahí. Lo que queda de un cierre inesperado lo ofrece un aviso al
     abrir (`natGrabSobrantes`): abrir la carpeta o llevarlo a la papelera.
   · EL LANZADOR, TAMBIÉN (6-dic-2026): grabar en un hueco o las tomas de un
     clip que suena van al disco igual (`lzRecAbrirAudio`, `lzRecNatEmpezar`,
     `lzRecNatCerrar`): el nodo empieza en la trama del principio más la
     compensación y para en la del final (`{on:false, f}`), y el clip lee su
     archivo como una toma del arreglo.
   · LA ONDA, DEL MOTOR (8-dic-2026): el escritor saca la onda fina de lo
     que escribe, igual bit a bit que el lector del disco (`natGrabOnda`), y
     el clip la usa sin volver a leer el archivo entero.
   · MÁS DE 4 GB (8-dic-2026): la cabecera lleva un JUNK de 28 bytes (80 en
     total, `d.cab`) que pasa a `ds64` cuando los datos no caben en 32 bits:
     el archivo es un RF64 (EBU Tech 3306), que `rmpCabecera` lee.
   · Lo demás sigue con `rec-proc`: medir la latencia, y todo con Chrome.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { natGrabDisco, natGrabEntrada, natGrabPreparar, natGrabBorrar, natGrabSoltar, natGrabTrasGuardar, natGrabAlCerrar, natEscribir, natBlobReal, natGrabFuente, natGrabBytes, natGrabSobrantes, cuentaAtras, toggleRec });
Object.defineProperties(globalThis, { NAT_GRAB_DISCO: { get: () => NAT_GRAB_DISCO, set: v => { NAT_GRAB_DISCO = v; }, enumerable: true, configurable: true }, NAT_GRAB: { get: () => NAT_GRAB, enumerable: true, configurable: true }, ArchivoRemoto: { get: () => ArchivoRemoto, enumerable: true, configurable: true }, REC: { get: () => REC, set: v => { REC = v; }, enumerable: true, configurable: true } });
let NAT_GRAB_DISCO = true;                   // las pruebas lo apagan para comparar con `rec-proc`
const NAT_GRAB = {
  ses: new Set(),          // los archivos de esta sesión que siguen en Grabaciones
  mem: new Map(),          // id de audio → archivo, de las tomas cargadas en memoria
  pend: new Set()          // los que se van a borrar en un momento
};
const natGrabApi = () => (typeof window !== 'undefined' && window.dawningNativo && window.dawningNativo.grabaciones) || null;
/* ¿Graba el motor al disco? Con el motor nativo que lo sabe hacer y una
   carcasa que sirve la carpeta. */
function natGrabDisco() {
  const N = natGrabApi();
  return NAT_GRAB_DISCO && !!(N && typeof N.url === 'function' && typeof ctx !== 'undefined' && ctx && ctx.__nativo && ctx.motorInfo && ctx.motorInfo.grabador);
}

/* Un archivo que se lee por trozos desde una dirección (Range), con la cara
   de un Blob que usan los clips del disco: `size`, `name`, `lastModified`,
   `slice`, `arrayBuffer`, `text`, `stream`. Viaja al lector (un Worker) como
   objeto plano y allí se rehace (`revivir`). `grab`: el nombre del archivo en
   Grabaciones, si es una toma. Sin `T()`: va también al Worker. */
class ArchivoRemoto {
  constructor(url, o) {
    o = o || {};
    this.__remoto = 1; this.url = url; this.size = Math.max(0, +o.size || 0); this.base = Math.max(0, +o.base || 0);
    this.name = o.name || ''; this.lastModified = +o.lastModified || 0; this.type = o.type || 'audio/wav'; this.grab = o.grab || null;
  }
  static revivir(x) { return x instanceof ArchivoRemoto ? x : (x && x.__remoto ? new ArchivoRemoto(x.url, x) : x); }
  slice(a, b) {
    const n = this.size;
    a = a == null ? 0 : a < 0 ? Math.max(0, n + a) : Math.min(n, a);
    b = b == null ? n : b < 0 ? Math.max(0, n + b) : Math.min(n, b);
    return new ArchivoRemoto(this.url, { size: Math.max(0, b - a), base: this.base + a, name: this.name, lastModified: this.lastModified, type: this.type, grab: this.grab });
  }
  async arrayBuffer() {
    if (!this.size) return new ArrayBuffer(0);
    const a = this.base, b = this.base + this.size - 1;
    let ult = null;
    for (let k = 0; k < 3; k++) {
      try {
        const r = await fetch(this.url, { headers: { Range: 'bytes=' + a + '-' + b }, cache: 'no-store' });
        if (r.status === 206) { const ab = await r.arrayBuffer(); if (ab.byteLength === this.size) return ab; throw new Error('llegan ' + ab.byteLength + ' bytes de ' + this.size); }
        if (r.ok) { const ab = await r.arrayBuffer(); if (ab.byteLength > b) return ab.slice(a, b + 1); throw new Error('el archivo es más corto'); }
        throw new Error('HTTP ' + r.status);
      } catch (e) { ult = e; }
    }
    throw new Error('«' + this.name + '»: ' + (ult && ult.message || ult));
  }
  async text() { return new TextDecoder().decode(await this.arrayBuffer()); }
  stream() {
    const yo = this, PASO = 8 << 20; let o = 0;
    return new ReadableStream({ async pull(c) { if (o >= yo.size) { c.close(); return; } const m = Math.min(PASO, yo.size - o); c.enqueue(new Uint8Array(await yo.slice(o, o + m).arrayBuffer())); o += m; } });
  }
}

/* El nodo del motor (grafo.js, `grabador`): una entrada, sin salidas, y un
   puerto para `{on:true, f}` y `{on:false}`; por él llega lo del escritor. */
class GrabadorNativo extends NodoNativo {
  constructor(c, o) {
    super(c, 'grabador', o, 1, 0, { channelCount: o.nch, channelCountMode: 'explicit', channelInterpretation: 'discrete' });
    this.port = new PuertoNativo(this);
  }
}
/* El nombre del archivo: la pista y cuándo («Bajo 2026-12-04 21.33.10»). El
   motor quita lo que no puede ir en un nombre y numera los repetidos. */
function natGrabNombre(t) {
  const d = new Date(), z = x => String(x).padStart(2, '0');
  return (t.name || 'Toma') + ' ' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + '.' + z(d.getMinutes()) + '.' + z(d.getSeconds());
}
/* Lo que `toggleRec` (y `grabadorInterno`) guarda de cada pista que graba
   al disco. `chunks` se queda vacío: la toma a la vista usa los picos del
   motor (`vivoPk`…), y `recPicos` no tiene nada que añadir. */
function natGrabEntrada(t, tap, key, interno) {
  const node = new GrabadorNativo(ctx, { nch: tap.nch, archivo: natGrabNombre(t) });
  const e = { t, node, tap, chunks: [], nch: tap.nch, done: null, key: key || null, cortado: null, nativo: true, nFrames: 0, vivoPk: [], vivoPe: [], vivoPd: [] };
  if (interno) Object.assign(e, { interno: true, daux: !!t.daux, grupo: t.type === 'group' });
  node.port.onmessage = ev => natGrabLlega(e, ev.data || {});
  return e;
}
function natGrabLlega(e, d) {
  if (d.pk) {
    for (let i = 0; i < d.pk.length; i++) { e.vivoPk.push(d.pk[i]); e.vivoPe.push(d.pe[i]); e.vivoPd.push(d.pd[i]); }
    if (d.o) (e.onda || (e.onda = [])).push(d.o);
    e.nFrames = d.n; return;
  }
  if (d.done) { e.fin = d; if (d.archivo) NAT_GRAB.ses.add(d.archivo); if (e.done) e.done(); return; }
  if (d.archivo) { e.archivo = d.archivo; NAT_GRAB.ses.add(d.archivo); return; }
  if (d.aviso && !e.avisado) { e.avisado = true; toast(e.t.name + ': ' + T('la toma no se puede escribir en Grabaciones') + ' · ' + d.aviso, 9000); }
}
/* Grabar desde la trama del arranque más la compensación de su entrada: lo
   que `finishRecCuerpo` quitaba como cabeza ya no se escribe. Las internas
   (Drum Aux, grupos) ya van por la línea de siempre, `{on:true, f}`. */
function natGrabEmpezar(e, fT) {
  const sr = ctx.sampleRate, comp = latenciaGrabacion(e.key) + (AUD.recComp || 0) / 1000;
  const F = fT + Math.round(comp * sr);
  e.node.port.postMessage({ on: true, f: F });
  e.t0rec = F / sr; e.vivoComp = comp;          // la toma a la vista: la muestra 0 del archivo es la de F
}
/* La onda fina de la toma, como la que sacaría el lector del archivo (un
   cubo cada 64 tramas, `PK_NIVELES[0]`): los trozos que mandó el motor
   mientras grababa (`o`) y el último (`onda` de `{done}`), cada uno en su
   sitio. Null si falta alguno: entonces se lee el archivo, como antes. */
function natGrabOnda(e, d) {
  if (!d || !d.onda) return null;
  const nc = d.nch > 1 ? 2 : 1, n0 = Math.ceil(d.n / PK_NIVELES[0]), w = 2 * nc;
  const pk = new Float32Array(n0 * w), ex = new Float32Array(n0 * w);
  let hasta = 0;
  for (const o of (e.onda || []).concat([d.onda])) {
    if (!o || !o.pk || o.i0 > hasta) return null;
    const k = Math.min(o.pk.length, (n0 - o.i0) * w);
    if (k > 0) { pk.set(o.pk.subarray(0, k), o.i0 * w); ex.set(o.ex.subarray(0, k), o.i0 * w); }
    hasta = Math.max(hasta, o.i0 + o.pk.length / w);
  }
  e.onda = null;
  return hasta >= n0 ? { pk, ex } : null;
}
/* La toma, de su archivo: después de `{done}` y antes de montar los clips.
   Deja en `e.nat` cuánto vale (`total`, recortado si la entrada se perdió) y
   cómo darlo de alta (`registrar`, sin esperas: lo llama el bucle de
   `finishRecCuerpo`). Sin `e.nat`, no hay toma (`e.natPerdida`: dilo). */
async function natGrabPreparar(e) {
  const d = e.fin, N = natGrabApi();
  e.nat = null; e.natPerdida = false;
  if (!d || !N) {
    e.natPerdida = true;
    if (e.archivo) toast(T('La toma de «{p}» no se cerró a tiempo: está en Grabaciones como «{a}»').replace('{p}', e.t.name).replace('{a}', e.archivo), 10000);
    return;
  }
  if (d.error || d.lleno) toast(e.t.name + ': ' + (d.lleno ? T('la toma llegó a 4 GB, lo más que cabe en un WAV: lo de después no se ha grabado') : T('la toma no se ha podido escribir entera') + ' (' + d.error + ')'), 10000);
  else if (d.perdidas) toast(e.t.name + ': ' + T('el disco no dio abasto y faltan {s} s de la toma (van en silencio)').replace('{s}', (d.perdidas / (d.sr || ctx.sampleRate)).toFixed(2)), 9000);
  let total = d.n | 0, cortado = false;
  /* La entrada desapareció a media toma: hasta donde se perdió y, de ahí
     hacia atrás, hasta lo último que suena (por los picos). */
  if (e.cortado != null && e.cortado < total) {
    cortado = true; total = e.cortado;
    let j = Math.min(e.vivoPk.length, Math.ceil(total / REC_PICO)) - 1;
    while (j >= 0 && !(e.vivoPk[j] > 1e-5)) j--;
    total = Math.min(total, (j + 1) * REC_PICO);
  }
  if (!d.archivo || total < 256) {
    e.natPerdida = cortado;
    if (d.archivo) { NAT_GRAB.ses.delete(d.archivo); natGrabBorrar([d.archivo]); }
    return;
  }
  const f = new ArchivoRemoto(N.url(d.archivo), { size: (d.cab || 44) + d.n * d.nch * 4, name: d.archivo, lastModified: d.t || Date.now(), grab: d.archivo });
  let cab = null;
  try { cab = await clipDiscoCab(f); } catch (x) { cab = null; }
  if (!cab || cab.frames !== d.n) {
    e.natPerdida = true;
    toast(T('No se puede leer la toma de «{p}» en Grabaciones: «{a}»').replace('{p}', e.t.name).replace('{a}', d.archivo), 10000);
    return;
  }
  const nombre = `${e.t.name} ${new Date().toLocaleTimeString()}`;
  if (clipDiscoQuiere(cab)) {
    const onda = natGrabOnda(e, d);
    e.nat = { total, cortado, registrar() { const id = uid('b'); clipDiscoMontar(id, nombre, f, cab, null, f, d.archivo, onda); return id; } };
    return;
  }
  let b = null;
  try {
    const ch = await clipDiscoLeer({ f, cab, lec: null, len: cab.frames }, 0, cab.frames);
    b = ctx.createBuffer(cab.nc, cab.frames, cab.sr);
    ch.forEach((x, c) => b.copyToChannel(x, c));
  } catch (x) {
    e.natPerdida = true;
    toast(T('No se puede leer la toma de «{p}» en Grabaciones: «{a}»').replace('{p}', e.t.name).replace('{a}', d.archivo) + ' · ' + (x && x.message || x), 10000);
    return;
  }
  e.nat = { total, cortado, registrar() { const id = addBuffer(b, nombre); NAT_GRAB.mem.set(id, d.archivo); return id; } };
}

/* ---- borrar lo que ya está guardado ---- */
function natGrabBorrar(l, ms, papelera) {
  const N = natGrabApi();
  if (!N || !l || !l.length) return;
  if (!ms) { try { N.borrar(l, !!papelera); } catch (e) { globalThis.calla?.(e) } return; }
  l.forEach(n => NAT_GRAB.pend.add(n));
  setTimeout(() => { const x = l.filter(n => NAT_GRAB.pend.delete(n)); if (x.length) try { N.borrar(x); } catch (e) { globalThis.calla?.(e) } }, ms);
}
/* La toma `nombre` ya está dentro del proyecto: si ningún audio la sigue
   leyendo de Grabaciones, se borra (en un momento, por si queda una lectura
   en camino). La copia automática la apuntaba por su nombre: que la vuelva
   a apuntar, ya del proyecto. */
function natGrabSoltar(nombre, id) {
  if (!nombre) return;
  for (const b of BUFFERS.values()) if (b && b.disco && b.disco.f && b.disco.f.grab === nombre) return;
  for (const v of NAT_GRAB.mem.values()) if (v === nombre) return;
  NAT_GRAB.ses.delete(nombre);
  if (id != null && typeof idbBorrar === 'function') idbBorrar('audios', [id]).catch(e => { globalThis.calla?.(e) });
  natGrabBorrar([nombre], 2000);
}
/* Después de guardar: las tomas que estaban en memoria y han ido al
   proyecto. (Las del disco las suelta `clipDiscoRepuntar`.) */
function natGrabTrasGuardar(assets) {
  for (const a of assets || []) {
    const n = a && NAT_GRAB.mem.get(a.id);
    if (!n) continue;
    NAT_GRAB.mem.delete(a.id);
    natGrabSoltar(n, null);
  }
}
/* Al cerrar (o recargar): lo que iba a borrarse, ya; y, con todo guardado,
   las tomas de esta sesión que no ha guardado ningún proyecto. */
function natGrabAlCerrar() {
  const N = natGrabApi();
  if (!N) return;
  const l = [...NAT_GRAB.pend]; NAT_GRAB.pend.clear();
  if (typeof MOD !== 'undefined' && !MOD) { for (const n of NAT_GRAB.ses) l.push(n); NAT_GRAB.ses.clear(); }
  if (l.length) try { N.borrar(l); } catch (e) { globalThis.calla?.(e) }
}
try { addEventListener('pagehide', natGrabAlCerrar); } catch (e) { globalThis.calla?.(e) }

/* ---- guardar: lo que no es un Blob ---- */
/* Un ArchivoRemoto al archivo de un proyecto, a trozos (guardar en carpeta). */
async function natEscribir(w, b) {
  if (!(b instanceof ArchivoRemoto)) { await w.write(b); return; }
  const PASO = 8 << 20;
  for (let o = 0; o < b.size; o += PASO) await w.write(await b.slice(o, o + PASO).arrayBuffer());
}
/* Un Blob de verdad para un ArchivoRemoto (un paquete, el MCP): un Blob no
   puede apuntar a Grabaciones, así que se copia a trozos a la zona de
   trabajo —sin pasar por memoria— y se borra en un rato; sin zona, a memoria. */
async function natBlobReal(b) {
  if (!(b instanceof ArchivoRemoto)) return b;
  try {
    const z = typeof clipZonaSes === 'function' ? await clipZonaSes() : null;
    if (z) {
      const nombre = 'g-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.wav';
      const fh = await z.getFileHandle(nombre, { create: true }), w = await fh.createWritable();
      try { await natEscribir(w, b); await w.close(); }
      catch (e) { try { await w.abort(); } catch (x) { globalThis.calla?.(x) } throw e; }
      setTimeout(() => { z.removeEntry(nombre).catch(e => { globalThis.calla?.(e) }); }, 180000);
      return await fh.getFile();
    }
  } catch (e) { globalThis.calla?.(e) }
  return new Blob([await b.arrayBuffer()], { type: 'audio/wav' });
}

/* ---- la recuperación ---- */
/* La copia automática apunta una toma del disco por su nombre (`grab`): aquí
   se vuelve a leer de Grabaciones. */
async function natGrabFuente(r) {
  const N = natGrabApi();
  if (!N || !r || !r.grab) return null;
  let i = null;
  try { i = await N.info(r.grab); } catch (e) { i = null; }
  if (!i) return null;
  const f = new ArchivoRemoto(N.url(r.grab), { size: i.size, name: r.grab, lastModified: i.t, grab: r.grab });
  NAT_GRAB.ses.add(r.grab);
  return { f, firma: clipDiscoFirma(f) };
}
async function natGrabBytes(r, id) {
  const x = await natGrabFuente(r);
  if (!x) return null;
  try { const u = new Uint8Array(await x.f.arrayBuffer()); if (id != null) NAT_GRAB.mem.set(id, r.grab); return u; } catch (e) { return null; }
}
/* Al abrir DAWning: las tomas de Grabaciones que no son de nadie —ni de esta
   sesión ni de la copia automática— son de un cierre inesperado. Se avisa
   una vez por toma (lo avisado se recuerda), con la carpeta y la papelera. */
async function natGrabSobrantes(otraVez) {
  const N = natGrabApi();
  if (!N || typeof N.lista !== 'function') return;
  let l = [];
  try { l = (await N.lista()) || []; } catch (e) { return; }
  if (!l.length) return;
  const usadas = new Set(NAT_GRAB.ses);
  try {
    for (const k of (await idbClaves('audios')) || []) { const r = await idbLeer('audios', k); if (r && r.grab) usadas.add(r.grab); }
  } catch (e) { globalThis.calla?.(e) }
  let vistas = [];
  try { vistas = JSON.parse(localStorage.getItem('dawning.grabSobrantes') || '[]'); } catch (e) { vistas = []; }
  const sobran = l.filter(x => !usadas.has(x.nombre));
  const nuevas = sobran.filter(x => otraVez || !vistas.includes(x.nombre));
  if (!nuevas.length) return;
  const recordar = () => { try { localStorage.setItem('dawning.grabSobrantes', JSON.stringify([...new Set(vistas.concat(sobran.map(x => x.nombre)))].slice(-500))); } catch (e) { globalThis.calla?.(e) } };
  recordar();
  const txt = T('Hay {n} toma(s) en Música ▸ DAWning ▸ Grabaciones que no llegaron a guardarse en ningún proyecto: DAWning se cerró antes. Son WAV: se pueden arrastrar a una pista.').replace('{n}', sobran.length)
    + ' (' + fmtSize(sobran.reduce((s, x) => s + x.size, 0)) + ')';
  mcpAviso(txt, [
    [T('Abrir la carpeta'), () => N.abrir()],
    [T('Llevarlas a la papelera'), () => { natGrabBorrar(sobran.map(x => x.nombre), 0, true); toast(T('{n} toma(s) a la papelera').replace('{n}', sobran.length), 5000); }]
  ], T('Grabaciones'));
}
setTimeout(() => { if (natGrabApi()) natGrabSobrantes().catch(e => { globalThis.calla?.(e) }); }, 6000);

[['la toma no se puede escribir en Grabaciones', 'the take cannot be written to Grabaciones', 'la presa no es pot escriure a Grabaciones'],
  ['La toma de «{p}» no se cerró a tiempo: está en Grabaciones como «{a}»', 'The take on “{p}” did not close in time: it is in Grabaciones as “{a}”', 'La presa de «{p}» no s’ha tancat a temps: és a Grabaciones com a «{a}»'],
  ['la toma llegó a 4 GB, lo más que cabe en un WAV: lo de después no se ha grabado', 'the take reached 4 GB, the most a WAV can hold: what came after was not recorded', 'la presa ha arribat a 4 GB, el màxim que hi cap en un WAV: el que ve després no s’ha gravat'],
  ['la toma no se ha podido escribir entera', 'the take could not be written in full', 'la presa no s’ha pogut escriure sencera'],
  ['el disco no dio abasto y faltan {s} s de la toma (van en silencio)', 'the disk could not keep up and {s} s of the take are missing (left as silence)', 'el disc no ha donat l’abast i falten {s} s de la presa (van en silenci)'],
  ['No se puede leer la toma de «{p}» en Grabaciones: «{a}»', 'The take on “{p}” cannot be read in Grabaciones: “{a}”', 'No es pot llegir la presa de «{p}» a Grabaciones: «{a}»'],
  ['Hay {n} toma(s) en Música ▸ DAWning ▸ Grabaciones que no llegaron a guardarse en ningún proyecto: DAWning se cerró antes. Son WAV: se pueden arrastrar a una pista.',
    'There are {n} take(s) in Music ▸ DAWning ▸ Grabaciones that were never saved in a project: DAWning closed first. They are WAV files: you can drag them onto a track.',
    'Hi ha {n} presa(es) a Música ▸ DAWning ▸ Grabaciones que no es van arribar a desar en cap projecte: DAWning es va tancar abans. Són WAV: es poden arrossegar a una pista.'],
  ['Abrir la carpeta', 'Open the folder', 'Obrir la carpeta'],
  ['Llevarlas a la papelera', 'Move them to the Bin', 'Portar-les a la paperera'],
  ['{n} toma(s) a la papelera', '{n} take(s) moved to the Bin', '{n} presa(es) a la paperera'],
  ['Grabaciones', 'Recordings', 'Gravacions']
].forEach(([es, en, ca]) => { if (!EN[es]) EN[es] = en; if (!CATALA[es]) CATALA[es] = ca; });
/* ==== FIN DEL GRABADOR NATIVO ==== */

/* ---------- grabación multipista ---------- */
let REC = null;   // { audio:[{t,node,tap,chunks,nch}], midi:[track], start }

/* Cuenta de entrada: N pulsos de metrónomo antes de arrancar. Se hace con el
   metrónomo que ya existe, en tiempo real y con el tempo del punto donde va a
   empezar la grabación, para que cuadre con lo que viene después. */
async function cuentaAtras(pulsos) {
  const bpm = tempoVigente(E.startBeat || 0);
  const seg = 60 / Math.max(20, bpm);
  const compas = P.sigN || 4;
  const t0 = ctx.currentTime + 0.08;
  // clickEn decide grave/agudo por el número de pulso: el 0 es el del compás
  for (let i = 0; i < pulsos; i++) clickEn(t0 + i * seg, i % compas === 0 ? 0 : 1);
  for (let i = 0; i < pulsos; i++) {
    toast(T('Cuenta de entrada · ') + (pulsos - i), 900);
    await new Promise(r => setTimeout(r, seg * 1000));
    if (!V.rec) return;                        // Parar durante la cuenta
  }
}

async function toggleRec(lz) {
  /* Grabando sólo el Lanzador, volver a pulsar deja de grabar sin parar. */
  if (V.rec) { if (!REC && E.lzGrab) { lzGrabarFin(); return; } stop(); return; }
  const armedA = P.tracks.filter(t => t.arm && clipsDeAudio(t));
  const armedM = P.tracks.filter(t => t.arm && t.type === 'midi');
  if (!armedA.length && !armedM.length) {
    /* Sin pistas armadas, con el Lanzador delante o sonando: se graba lo que
       se lanza, al arreglo. Ver lzGrabarEmpezar. */
    /* `lz` es el botón de grabar del Launchpad: graba el Lanzador desde
       cualquier vista (no un evento: `#bRec` llama con el del clic). */
    if (lz === true || lzDelante() || lzHayLanzador()) { await lzGrabarEmpezar(); return; }
    toast('Arma al menos una pista (botón ● en su cabecera)'); return;
  }

  /* Grabar en bucle es grabar POR PASADAS, no grabar una tira larga.
     `bucle` guarda el tramo tal y como estaba al empezar: cada vuelta será una
     toma, y el clip que salga ocupará exactamente ese tramo en vez de
     extenderse por encima de lo que venga después. */
  const L = P.loop;
  const enBucle = !!(L && L.on && L.b > L.a + 0.01);
  const pinchazo = pinchazoActivo() ? Object.assign({}, P.punch) : null;
  if (pinchazo && pinchazo.sal && !enBucle && (E.startBeat || 0) >= pinchazo.b) {
    toast('El cabezal está después del pinchazo de salida: no hay nada que grabar', 5000);
    return;
  }
  REC = {
    audio: [], midi: armedM, start: E.startBeat || 0,
    bucle: enBucle ? { a: L.a, b: L.b, largo: L.b - L.a } : null,
    punch: pinchazo,
    pass0: null
  };

  for (const t of armedA) {
    /* Una Drum Aux graba su pad, no una interfaz: ver dauxGrabador(). */
    if (t.daux) {
      const e = dauxGrabador(t);
      if (e) REC.audio.push(e);
      else toast(t.name + ': ' + T('esta Drum Aux no tiene pad que grabar'), 5000);
      continue;
    }
    /* Un grupo graba lo que le llega de sus pistas: ver grabadorInterno(). */
    if (t.type === 'group') {
      const e = grupoConPistas(t) ? grabadorInterno(t) : null;
      if (e) REC.audio.push(e);
      else toast(t.name + ': ' + T('no le llega ninguna pista que grabar'), 5000);
      continue;
    }
    const key = (t.input && t.input.dev) || 'default';
    let inp;
    try { inp = await openInput(t.input ? t.input.dev : ''); }
    catch (e) {
      toast(`${t.name}: ${e.message}`, 6000);
      continue;
    }
    if (!t.input) t.input = { dev: '', ch: 0, stereo: false, mon: false };
    if (t.input.ch >= inp.chCount) t.input.ch = 0;
    const tap = tapInput(inp, t.input.ch | 0, !!t.input.stereo);
    /* Con el motor de DAWning para Mac, al disco (EL GRABADOR NATIVO). */
    if (natGrabDisco()) { const e = natGrabEntrada(t, tap, key); tap.node.connect(e.node); REC.audio.push(e); continue; }
    const node = nuevoWorklet(ctx, 'rec-proc', {
      numberOfOutputs: 0, channelCount: tap.nch,
      channelCountMode: 'explicit', channelInterpretation: 'discrete',
      processorOptions: { nch: tap.nch }
    });
    // `key` para poder identificarla si esa interfaz desaparece a media toma
    const entry = { t, node, tap, chunks: [], nch: tap.nch, done: null, key, cortado: null };
    node.port.onmessage = e => {
      if (e.data.f0 != null) { entry.f0 = e.data.f0; return; }   // la trama en que empezó a grabar
      if (e.data.done) { entry.done && entry.done(); return; }
      entry.chunks.push(e.data.ch.map(x => new Float32Array(x)));
    };
    tap.node.connect(node);
    REC.audio.push(entry);
  }
  if (!REC.audio.length && !armedM.length) { REC = null; return; }
  /* Lo que se graba se oye: una Drum Aux o un grupo en CLIPS pasa a ENTRADA. */
  REC.audio.forEach(e => { if (e.interno && conEscucha(e.t) && !escuchaEntrada(e.t)) ponerEscucha(e.t, true); });

  armedM.forEach(t => { t._midiRec = []; t._sosRec = []; });
  V.rec = true; $('#bRec').classList.add('on');
  /* Cuenta de entrada: los compases de metrónomo que faltaban para poder entrar
     a tiempo. No se graba durante la cuenta —los grabadores arrancan después—,
     así que lo que se toque antes de tiempo no se cuela en la toma. */
  const cuenta = Math.max(0, Math.round(P.cuenta || 0));
  if (cuenta > 0) {
    const compas = P.sigN || 4;
    await cuentaAtras(cuenta * compas);
    if (!V.rec) { REC = null; return; }        // se canceló durante la cuenta
  }
  /* Fuera de casa el mezclador sigue siendo el mezclador: si no se repinta,
     añadir un efecto o renombrar una pista no se vería en la otra ventana. */
  if (V.view === 'mix' || mezcladorFuera()) renderMixer(); else invalidar('mixer');
  REC.audio.forEach(e => { if (!e.interno && !e.nativo) { e.node.port.postMessage({ on: true, avisa: true }); e.t0rec = ctx.currentTime; } });
  const chs = REC.audio.map(e => e.daux ? `${e.t.name}←${dauxNombreFuente(e.t)}` : e.grupo ? `${e.t.name}←${T('lo que le llega')}` : `${e.t.name}←${e.nch === 2 ? 'canales ' + ((e.t.input.ch | 0) + 1) + '/' + ((e.t.input.ch | 0) + 2) : 'canal ' + ((e.t.input.ch | 0) + 1)}`);
  if (chs.length) toast(T('Grabando: ') + chs.join(' · '), 4000);
  play();
  REC.t0 = E.t0;            // cuándo arranca el transporte: la toma empieza AHÍ (ver finishRecCuerpo)
  E.lzGrabar();             // y lo que se lance en el Lanzador, al arreglo
  /* Una Drum Aux o un grupo arrancan en la muestra del primer pulso: su señal
     es interna y no hay ida y vuelta que compensar, así que el clip cae en
     `r.start` y el golpe grabado, en la muestra en que sonó. */
  const f0 = Math.round(E.t0 * ctx.sampleRate);
  /* (fase 6l) la de una Drum Aux que sale de un plugin de instrumento, lo que tarda el plugin después: su golpe llega así de tarde */
  REC.audio.forEach(e => {
    if (!e.interno) return;
    const d = e.daux ? latDev(dauxLatDe(e.t), ctx.sampleRate) : 0;
    e.node.port.postMessage({ on: true, f: f0 + d }); e.t0rec = (f0 + d) / ctx.sampleRate; e.vivoComp = d / ctx.sampleRate;
  });
  /* Las del disco (EL GRABADOR NATIVO): desde el arranque más la compensación de su entrada. */
  REC.audio.forEach(e => { if (e.nativo && !e.interno) natGrabEmpezar(e, f0); });
}

})(); // ── fin de los nombres propios
