/* ============================ CLIPS DEL DISCO ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { clipDiscoCab, clipDiscoNuevo, clipDiscoEnMemoria, clipDiscoQuiere, clipDiscoUsos, clipDiscoMontar, clipDiscoDeArchivo, clipDiscoPlan, clipDiscoTrozoReal, clipDiscoPreescucha, audioEntero, clipDiscoAMemoria, clipDiscoPicos, clipDiscoOndaPintar, clipDiscoGuardarPicos, clipDiscoAlNodo, clipDiscoTiene, clipDiscoPrep, crc32Blob, zipEntradaAudio, clipDiscoOrden, clipDiscoTrasPaquete, clipDiscoRepuntar });
Object.defineProperties(globalThis, { CLIP_DISCO_SEG: { get: () => CLIP_DISCO_SEG, set: v => { CLIP_DISCO_SEG = v; }, enumerable: true, configurable: true }, CLIP_DISCO_TOPE: { get: () => CLIP_DISCO_TOPE, set: v => { CLIP_DISCO_TOPE = v; }, enumerable: true, configurable: true }, CLIP_EXT_DISCO: { get: () => CLIP_EXT_DISCO, enumerable: true, configurable: true }, CLIP_SOLTAR_MS: { get: () => CLIP_SOLTAR_MS, set: v => { CLIP_SOLTAR_MS = v; }, enumerable: true, configurable: true }, CLIP_TEMP: { get: () => CLIP_TEMP, enumerable: true, configurable: true }, CLIP_A_MEM: { get: () => CLIP_A_MEM, enumerable: true, configurable: true }, AudioDisco: { get: () => AudioDisco, enumerable: true, configurable: true }, clipDiscoFirma: { get: () => clipDiscoFirma, enumerable: true, configurable: true }, clipDiscoCoste: { get: () => clipDiscoCoste, enumerable: true, configurable: true }, clipDiscoModo: { get: () => clipDiscoModo, enumerable: true, configurable: true }, clipDiscoLeer: { get: () => clipDiscoLeer, set: v => { clipDiscoLeer = v; }, enumerable: true, configurable: true }, clipDiscoInst: { get: () => clipDiscoInst, enumerable: true, configurable: true }, CLIP_PICOS: { get: () => CLIP_PICOS, enumerable: true, configurable: true }, clipDiscoClavePicos: { get: () => clipDiscoClavePicos, enumerable: true, configurable: true }, clipDiscoFijas: { get: () => clipDiscoFijas, set: v => { clipDiscoFijas = v; }, enumerable: true, configurable: true }, CLIP_FIJADAS: { get: () => CLIP_FIJADAS, enumerable: true, configurable: true }, clipDiscoVigilar: { get: () => clipDiscoVigilar, set: v => { clipDiscoVigilar = v; }, enumerable: true, configurable: true }, clipDiscoArranques: { get: () => clipDiscoArranques, set: v => { clipDiscoArranques = v; }, enumerable: true, configurable: true }, CLIP_ARR_ULT: { get: () => CLIP_ARR_ULT, set: v => { CLIP_ARR_ULT = v; }, enumerable: true, configurable: true }, CLIP_ARR_T: { get: () => CLIP_ARR_T, set: v => { CLIP_ARR_T = v; }, enumerable: true, configurable: true }, clipDiscoArranqueMovido: { get: () => clipDiscoArranqueMovido, set: v => { clipDiscoArranqueMovido = v; }, enumerable: true, configurable: true }, assetTam: { get: () => assetTam, enumerable: true, configurable: true }, assetBlob: { get: () => assetBlob, enumerable: true, configurable: true } });
/* ============================================================================
   CLIPS DEL DISCO
   Un audio largo no se descodifica: se lee del disco mientras suena, con la
   misma maquinaria de ROMPLAKT · leer del disco —el LECTOR, las páginas de
   16.384 tramas y la caché del worklet, que es una por contexto y comparten
   todos sus procesadores— (13-oct-2026, la fase 2 que pidió Lord Labsubs con
   «Adelante»; diseño en `claude/clips-disco.md`).
   · QUÉ: los WAV, AIFF y AIFC en PCM o coma flotante (`rmpCabecera`) que usan
     los CLIPS. AUTO lee del disco los que duran `CLIP_DISCO_SEG` o más y, si
     aun así lo que queda en memoria pasa de `CLIP_DISCO_TOPE`, los más largos
     de los que quedan. `P.clipsLec` lo fuerza para todo el proyecto (1
     MEMORIA, 2 DISCO) y un clip con `ram` deja su audio en memoria. Lo que usa
     un INSTRUMENTO —Trashpler, un pad, la vuelta de ExtInsert, una IR de
     Vamp— va a memoria: lo lee entero, y lo pide entero (`clipDiscoInst`).
   · CÓMO SE VE: en `BUFFERS` va un `AudioDisco`, que tiene el largo, la
     frecuencia, los canales y la duración de un AudioBuffer, y la fuente en
     `disco`. Quien sólo mide —el largo de un clip, el tempo por compases— no
     se entera. Quien lee las muestras tiene que pedirlas: `audioEntero` (la
     CARGA TEMPORAL: el audio entero un rato, `CLIP_SOLTAR_MS`), `clipDiscoLeer`
     (un tramo), `clipDiscoTrozoReal` (un tramo como AudioBuffer, para
     escucharlo) o `clipDiscoAMemoria` (para siempre). `getChannelData` sin
     haberlo cargado LANZA: un lector que se olvidó de pedirlo falla a la vista
     en vez de leer silencio.
   · A SU FRECUENCIA: no se convierte a la del contexto, lo convierte el motor
     de warp (`conv`), como con las grabaciones. A la misma frecuencia, lo que
     suena del disco es lo de memoria muestra a muestra.
   · AL MOTOR: `pushBuf` manda `{t:'buf', fid, len, sr, nch}` sin canales, con
     las páginas FIJAS de la fuente —la primera de cada punto donde arranca uno
     de sus clips, `clipDiscoFijas`—; `clipDiscoVigilar` las rehace cada
     segundo si un clip se ha movido. Al exportar no se fija nada: el render
     para cada medio segundo y cada `warp-proc` prepara lo que va a sonar
     (`clipDiscoPrep`, desde `rmpPrepararRender`).
   · LA ONDA se calcula leyendo el archivo a trozos (`clipDiscoPicos`), una vez:
     el nivel fino se guarda en IndexedDB por la firma del archivo.
   · GUARDAR: el archivo se copia tal cual —no se descodifica ni se vuelve a
     codificar, sea cual sea la calidad elegida— y después se lee de la copia
     (`clipDiscoRepuntar`), que es la que viaja con el proyecto. Si la copia ES
     el archivo —un proyecto abierto de su carpeta—, no se escribe.
   ========================================================================== */
let CLIP_DISCO_SEG = 60;                       // AUTO: del disco a partir de un minuto
let CLIP_DISCO_TOPE = 1024 * 1048576;          // …y si lo de memoria pasa de 1 GB, los más largos
const CLIP_EXT_DISCO = /\.(wav|wave|aif|aiff|aifc)$/i;
let CLIP_SOLTAR_MS = 15000;                    // la carga temporal se suelta tras este rato sin usarla
const CLIP_TEMP = new Set();                   // audios con la carga temporal puesta
const CLIP_A_MEM = new Map();                  // id → promesa de pasarlo a memoria

class AudioDisco {
  constructor(d) {
    this.disco = d;
    this.length = d.len; this.sampleRate = d.sr; this.numberOfChannels = d.nc;
    this.duration = d.len / d.sr;
    this._ch = null; this._t = 0; this._carga = null;
  }
  getChannelData(c) {
    if (!this._ch) throw new Error(T('Este audio se lee del disco y no está cargado entero'));
    if (!(c >= 0 && c < this._ch.length)) throw new RangeError('canal ' + c);
    this._t = Date.now();
    return this._ch[c];
  }
  copyFromChannel(dest, c, ini) {
    const x = this.getChannelData(c), a = ini | 0;
    dest.set(x.subarray(a, a + dest.length));
  }
}
const clipDiscoFirma = f => (f && f.name || 'blob') + '|' + (f ? f.size : 0) + '|' + (f && f.lastModified || 0);
/* La cabecera de un WAV o un AIFF que se puede leer a trozos, o null. `wav`
   dice si es un WAV: en memoria lo descodifica el navegador, con su escala
   (ver `rmpPcm`), y el AIFF la casa, con la suya. */
async function clipDiscoCab(f) {
  if (!f) return null;
  let c = null;
  try { c = await rmpCabecera(f); } catch (e) { c = null; }
  if (!(c && c.k === 'pcm' && c.frames > 0 && c.sr > 0)) return null;
  try { c.wav = /^R(IFF|F64)$/.test(await f.slice(0, 4).text()); } catch (e) { c.wav = false; }
  return c;
}
/* Una fuente nueva: el lector la conoce por su `fid` y en `BUFFERS` va esto. */
function clipDiscoNuevo(f, cab, firma) {
  const fid = ++RMP_FID;
  const kk = cab.wav && cab.kk === 0 ? 3 : cab.wav && cab.kk === 2 ? 4 : cab.kk;
  const lec = { k: 'pcm', f, frames: cab.frames, nc: cab.nc, by: cab.by, kk, le: cab.le, off: cab.off };
  rmpLectorDisco().postMessage({ t: 'fuente', fid, d: lec });
  return new AudioDisco({ fid, f, cab, len: cab.frames, sr: cab.sr, nc: cab.nc, firma: firma || clipDiscoFirma(f), lec });
}
/* Lo que ocupa en memoria un audio descodificado: la copia de aquí, con todos
   sus canales, y la del lector de su pista, con dos. */
const clipDiscoCoste = (frames, sr, nc) =>
  frames * (typeof ctx !== 'undefined' && ctx && sr ? ctx.sampleRate / sr : 1) * (nc + Math.min(2, nc)) * 4;
function clipDiscoEnMemoria() {
  let s = 0;
  BUFFERS.forEach(b => { if (b && !b.disco) s += b.length * (b.numberOfChannels + Math.min(2, b.numberOfChannels)) * 4; });
  return s;
}
const clipDiscoModo = () => ((typeof P !== 'undefined' && P && +P.clipsLec) | 0);   // 0 AUTO · 1 MEMORIA · 2 DISCO
/* La regla de AUTO para un audio suelto. `extra`, lo que ya se ha decidido
   cargar y todavía no está en `BUFFERS`. */
function clipDiscoQuiere(cab, extra) {
  const m = clipDiscoModo();
  if (m === 1) return false;
  if (m === 2) return true;
  if (cab.frames / cab.sr >= CLIP_DISCO_SEG) return true;
  return clipDiscoEnMemoria() + (extra || 0) + clipDiscoCoste(cab.frames, cab.sr, cab.nc) > CLIP_DISCO_TOPE;
}
/* Qué audios usan los clips, cuáles los instrumentos y cuáles piden memoria. */
function clipDiscoUsos() {
  const clips = new Set(), inst = new Set(), ram = new Set();
  if (typeof P === 'undefined' || !P || !P.tracks) return { clips, inst, ram };
  P.tracks.forEach(t => {
    t.clips.concat(lzClips(t), congClips(t)).forEach(c => {
      if (!c) return;
      if (c.bufId) { clips.add(c.bufId); if (c.ram) ram.add(c.bufId); }
      if (c.tomas) c.tomas.forEach(tk => { if (tk && tk.bufId) clips.add(tk.bufId); });
    });
    const d = t.inst;
    if (!d) return;
    if (d.sampleBufId) inst.add(d.sampleBufId);
    const pads = d.params && d.params.pads;
    if (pads) Object.keys(pads).forEach(n => {
      const sc = pads[n] && pads[n].src;
      if (sc && sc.k === 'buf' && sc.id) inst.add(sc.id);
      const cp = pads[n] && pads[n].capas;
      if (cp) cp.forEach(l => { const s = l && l.src; if (s && s.k === 'buf' && s.id) inst.add(s.id); });
    });
  });
  try { extTodos().forEach(({ d }) => { if (d.params && d.params.grab) inst.add(d.params.grab); }); } catch (e) { globalThis.calla?.(e) }
  try { vampTodos().forEach(({ d }) => { if (d.params) ['irb', 'irb2'].forEach(k => { if (d.params[k]) inst.add(d.params[k]); }); }); } catch (e) { globalThis.calla?.(e) }
  try { dxTodos().forEach(({ d }) => dxMuestras(d).forEach(id => inst.add(id))); } catch (e) { globalThis.calla?.(e) }
  return { clips, inst, ram };
}
/* Un audio del proyecto que se lee del disco, con su id. `src` es lo que se
   recuerda en ORIG —el asa del archivo si la hay— y `archivo`, el nombre del
   archivo, que es con el que se vuelve a guardar. */
function clipDiscoMontar(id, nombre, f, cab, firma, src, archivo, onda) {
  const b = clipDiscoNuevo(f, cab, firma);
  BUFFERS.set(id, b); BUFNAMES.set(id, nombre || 'audio');
  ORIG.set(id, { src: src || f, name: archivo || nombre || 'audio', size: f.size });
  if (typeof E !== 'undefined' && E && E.registerBuffer) E.registerBuffer(id, b);
  /* La onda fina ya hecha (EL GRABADOR NATIVO: la saca el motor mientras
     graba, igual que el lector): no se vuelve a leer el archivo. */
  const d = b.disco, nc = d.nc > 1 ? 2 : 1, n0 = Math.ceil(d.len / PK_NIVELES[0]);
  if (onda && onda.pk && onda.pk.length === n0 * 2 * nc && onda.ex && onda.ex.length === n0 * 2 * nc) {
    picosNiveles(id, onda.pk, nc, d.sr, d.len, onda.ex);
    clipDiscoGuardarPicos(clipDiscoClavePicos(d), { n: n0, nc, pk: onda.pk, ex: onda.ex });
  } else buildPeaks(id, b);
  return b;
}
/* Soltar o importar un archivo (`bufDeArchivo`): si es un WAV o un AIFF que
   AUTO quiere en el disco, no se descodifica. */
async function clipDiscoDeArchivo(key, a) {
  if (!CLIP_EXT_DISCO.test(key) || clipDiscoModo() === 1) return null;
  const cab = await clipDiscoCab(a.f);
  if (!cab || !clipDiscoQuiere(cab)) return null;
  const id = uid('b');
  clipDiscoMontar(id, key.split('/').pop(), a.f, cab, null, a.h);
  return { id, reutilizado: false };
}
/* Abrir un proyecto: lo que va a leerse del disco, decidido ANTES de
   descodificar nada. Primero los de un minuto o más; después, si lo que
   quedaría en memoria pasa del tope, los más largos de los que quedan. Sólo
   audios que usan los clips y ningún instrumento. Lo comprimido no se puede
   leer a trozos: cuenta en memoria con una estimación (diez veces su tamaño).
   Cuesta leer la cabecera de cada audio: 64 KB. */
async function clipDiscoPlan(assets, blobAsset) {
  const out = new Map(), modo = clipDiscoModo();
  if (modo === 1 || !blobAsset) return out;
  const { clips, inst, ram } = clipDiscoUsos();
  const cand = [];
  let mem = 0;
  for (const a of assets) {
    const ya = BUFFERS.get(a.id);
    if (ya) { if (!ya.disco) mem += clipDiscoCoste(ya.length, ya.sampleRate, ya.numberOfChannels); continue; }
    let s = null;
    try { s = await blobAsset(a.file); } catch (e) { s = null; }
    const f = s && s.f;
    if (!f) continue;
    /* Por lo que dice el archivo, no por su nombre: la copia de recuperación
       los guarda por su id, sin extensión. */
    const cab = await clipDiscoCab(f);
    if (!cab) {
      /* Comprimido: con copia de trabajo, se lee de ella; sin ella, a memoria
         —una estimación: diez veces su tamaño— y desde ahí a su copia. */
      const firmaO = s.firma || clipDiscoFirma(f);
      CLIP_FIRMAS.set(a.id, firmaO);
      const cop = typeof ctx !== 'undefined' && ctx ? await clipCopiaBuscar(firmaO + '|' + ctx.sampleRate) : null;
      const cabC = cop ? await clipDiscoCab(cop.f) : null;
      if (!cabC) { mem += f.size * 10; continue; }
      const costeC = clipDiscoCoste(cabC.frames, cabC.sr, cabC.nc);
      if (!clips.has(a.id) || inst.has(a.id) || ram.has(a.id)) { mem += costeC; continue; }
      const xc = { f: cop.f, h: null, cab: cabC, coste: costeC, firma: null, copia: cop.archivo, orig: f, origH: s.h || null };
      if (modo === 2 || cabC.frames / cabC.sr >= CLIP_DISCO_SEG) out.set(a.id, xc);
      else { cand.push([a.id, xc]); mem += costeC; }
      continue;
    }
    const coste = clipDiscoCoste(cab.frames, cab.sr, cab.nc);
    if (!clips.has(a.id) || inst.has(a.id) || ram.has(a.id)) { mem += coste; continue; }
    const x = { f, h: s.h || null, cab, coste, firma: s.firma || null };
    if (modo === 2 || cab.frames / cab.sr >= CLIP_DISCO_SEG) out.set(a.id, x);
    else { cand.push([a.id, x]); mem += coste; }
  }
  cand.sort((p, q) => q[1].coste - p[1].coste);
  for (const [id, x] of cand) {
    if (mem <= CLIP_DISCO_TOPE) break;
    out.set(id, x); mem -= x.coste;
  }
  return out;
}

/* ---- leer ---- */
/* Las tramas [a, b) de una fuente, a su frecuencia, todos sus canales. Lee de
   un millón de tramas en un millón: lo que se lee no se queda dos veces. */
async function clipDiscoLeer(d, a, b) {
  const c = d.lec || Object.assign({}, d.cab, { kk: d.cab.wav && d.cab.kk === 0 ? 3 : d.cab.wav && d.cab.kk === 2 ? 4 : d.cab.kk }), bpf = c.nc * c.by;
  a = Math.max(0, Math.floor(a)); b = Math.min(d.len, Math.ceil(b));
  const n = Math.max(0, b - a), chans = [];
  for (let k = 0; k < c.nc; k++) chans.push(new Float32Array(n));
  const PASO = 1 << 20;
  for (let i = a; i < b; i += PASO) {
    const j = Math.min(b, i + PASO), o0 = c.off + i * bpf, o1 = c.off + j * bpf;
    const u8 = new Uint8Array(await d.f.slice(o0, o1).arrayBuffer());
    if (u8.length < o1 - o0) throw new Error(T('No se pudo leer el audio del disco'));
    rmpPcm(new DataView(u8.buffer), u8, 0, 0, j - i, c.nc, c.by, c.kk, c.le, chans, i - a);
  }
  return chans;
}
/* Un tramo como AudioBuffer de verdad, para escucharlo. */
async function clipDiscoTrozoReal(b, desde, seg) {
  const d = b.disco, a = Math.max(0, Math.floor(desde * d.sr)), z = Math.min(d.len, a + Math.ceil(seg * d.sr));
  if (z <= a) return null;
  const ch = await clipDiscoLeer(d, a, z);
  const out = ctx.createBuffer(ch.length, z - a, d.sr);
  ch.forEach((x, k) => out.copyToChannel(x, k));
  return out;
}
/* Los primeros segundos de un archivo largo, para la preescucha del
   navegador: un archivo de una hora no se descodifica entero para oír el
   principio. Null si no es largo o no se lee a trozos. */
async function clipDiscoPreescucha(f, nombre) {
  if (!CLIP_EXT_DISCO.test(nombre || (f && f.name) || '')) return null;
  const cab = await clipDiscoCab(f);
  if (!cab || cab.frames / cab.sr < CLIP_DISCO_SEG) return null;
  return clipDiscoTrozoReal({ disco: { f, cab, len: cab.frames, sr: cab.sr, nc: cab.nc } }, 0, 30);
}
/* LA CARGA TEMPORAL: el audio entero, un rato. Devuelve el mismo objeto, que
   ya contesta a `getChannelData`. Se suelta solo a los `CLIP_SOLTAR_MS` sin
   usarlo; quien tenga ya los canales en la mano los conserva. */
async function audioEntero(b) {
  if (!b || !b.disco) return b;
  b._t = Date.now();
  if (b._ch) return b;
  if (!b._carga) b._carga = clipDiscoLeer(b.disco, 0, b.disco.len)
    .then(ch => { b._ch = ch; b._t = Date.now(); CLIP_TEMP.add(b); return b; })
    .finally(() => { b._carga = null; });
  return b._carga;
}
setInterval(() => {
  const ahora = Date.now();
  for (const b of [...CLIP_TEMP]) if (ahora - b._t > CLIP_SOLTAR_MS) { b._ch = null; CLIP_TEMP.delete(b); }
}, 2000);
/* Un AudioBuffer de verdad con todo el audio, a su frecuencia. */
async function audioReal(b) {
  if (!b || !b.disco) return b;
  const ch = b._ch || await clipDiscoLeer(b.disco, 0, b.disco.len);
  const out = ctx.createBuffer(ch.length, b.disco.len, b.disco.sr);
  ch.forEach((x, k) => out.copyToChannel(x, k));
  return out;
}
/* PARA SIEMPRE A MEMORIA: lo pide un instrumento. A la frecuencia del
   archivo, para que lo que esté sonando siga en su sitio: el `warp-proc` pasa
   sus voces a los canales nuevos sin mover la posición. */
function clipDiscoAMemoria(id, callado) {
  const b = BUFFERS.get(id);
  if (!b || !b.disco) return Promise.resolve(b || null);
  if (CLIP_A_MEM.has(id)) return CLIP_A_MEM.get(id);
  if (!callado) toast(T('Cargando en memoria «{x}»…').replace('{x}', BUFNAMES.get(id) || 'audio'), 3000);
  const pr = audioReal(b).then(real => {
    if (BUFFERS.get(id) !== b) return BUFFERS.get(id) || null;
    BUFFERS.set(id, real);
    rmpLectorDisco().postMessage({ t: 'quitar', fid: b.disco.fid });
    if (typeof E !== 'undefined' && E) E.registerBuffer(id, real);
    if (!PEAKS.has(id) || PEAKS.get(id).parcial) buildPeaks(id, real);
    if (typeof renderAll === 'function') renderAll();
    return real;
  }).catch(e => { toast(T('No se pudo leer el audio del disco') + ': ' + ((e && e.message) || e), 6000); return null; })
    .finally(() => CLIP_A_MEM.delete(id));
  CLIP_A_MEM.set(id, pr);
  return pr;
}
/* Lo que pone un instrumento delante de leer una muestra: un audio del disco
   no le vale —lo lee entero—, así que se pide a memoria y, mientras llega,
   el instrumento no tiene muestra. Al llegar, `registerBuffer` se la da. */
const clipDiscoInst = (b, id) => b && b.disco ? (clipDiscoAMemoria(id), null) : b;

/* ---- la onda ---- */
/* Los picos de un audio del disco: el nivel fino (`PK_NIVELES[0]`) y los
   demás de ahí, como `buildPeaks`. El nivel fino se guarda en IndexedDB con
   la firma del archivo, y al volver a abrirlo no se relee.
   Si no está, lo calcula EL LECTOR en su Worker (13-oct-2026): antes se leía
   aquí, en el hilo de la interfaz, el archivo entero antes de enseñar nada
   —con un audio de cuarenta minutos, un buen rato con la pantalla a
   tirones—. Ahora la pirámide entra en `PEAKS` vacía y se va llenando con
   cada trozo que llega, y el clip se repinta cuatro veces por segundo: la
   onda se dibuja de izquierda a derecha mientras se lee. Lo que se ve al
   final es lo mismo que antes, valor a valor.
   Mientras tanto la onda es `parcial`: Normalizar espera y no se guarda en
   la caché. Si el audio se va —o pasa a memoria, o es otro—, el lector para
   en el trozo siguiente. */
const CLIP_PICOS = new Map();         // id → la onda que se está leyendo
const clipDiscoClavePicos = d => 'picos:' + d.firma + '|' + d.cab.off + '|' + d.len;
async function clipDiscoPicos(id, b) {
  const d = b.disco, nc = d.nc > 1 ? 2 : 1, st = PK_NIVELES[0], n0 = Math.ceil(d.len / st);
  const ya = CLIP_PICOS.get(id);
  if (ya && ya.d === d) return;                                   // ya se está leyendo
  if (ya) ya.parar();
  const yo = { d, parar() { if (CLIP_PICOS.get(id) === yo) CLIP_PICOS.delete(id); } };
  CLIP_PICOS.set(id, yo);
  const vigente = () => {
    if (CLIP_PICOS.get(id) !== yo) return false;
    const a = BUFFERS.get(id);
    return !!a && (a === b || a.disco === d);                     // ni se fue ni es otro audio
  };
  let pk0 = null, ex0 = null;
  try {
    /* Una onda guardada antes del ESTILO DE ONDAS no lleva la energía (`ex`):
       se vuelve a leer, una vez, y se guarda con ella. */
    const g = await idbLeer('sesion', clipDiscoClavePicos(d));
    if (g && g.n === n0 && g.nc === nc && g.pk && g.pk.length === n0 * 2 * nc && g.ex && g.ex.length === n0 * 2 * nc) {
      pk0 = g.pk instanceof Float32Array ? g.pk : new Float32Array(g.pk);
      ex0 = g.ex instanceof Float32Array ? g.ex : new Float32Array(g.ex);
    }
  } catch (e) { pk0 = null; ex0 = null; }
  if (!vigente()) return;
  if (pk0) {
    CLIP_PICOS.delete(id);
    picosNiveles(id, pk0, nc, d.sr, d.len, ex0);
    if (typeof renderAll === 'function') renderAll();
    return;
  }
  const niveles = picosPiramide(new Float32Array(n0 * 2 * nc), nc);
  const pq = picosEntrada(niveles, nc, d.sr, d.len, true);
  PEAKS.set(id, pq);
  const ch = new MessageChannel(), port = ch.port2;
  let ult = 0;
  const cerrar = () => {
    port.onmessage = null;
    try { port.close(); } catch (e) { globalThis.calla?.(e) }
    if (CLIP_PICOS.get(id) === yo) CLIP_PICOS.delete(id);
  };
  yo.parar = () => {
    try { port.postMessage({ t: 'parar' }); } catch (e) { globalThis.calla?.(e) }
    cerrar();
    if (PEAKS.get(id) === pq) PEAKS.delete(id);
  };
  port.onmessage = e => {
    const m = e.data || {};
    if (!vigente()) { yo.parar(); return; }
    if (m.t === 'pk') {
      const i1 = Math.min(n0, m.i0 + m.pk.length / (2 * nc));
      pq.pk.set(m.pk.subarray(0, (i1 - m.i0) * 2 * nc), m.i0 * 2 * nc);
      if (m.ex) pq.ex.set(m.ex.subarray(0, (i1 - m.i0) * 2 * nc), m.i0 * 2 * nc);
      picosReducir(niveles, nc, m.i0, i1);
      pq.hasta = Math.min(d.len, i1 * st);
      if (PEAKS.get(id) !== pq) PEAKS.set(id, pq);
      const t = performance.now();
      if (t - ult > 250) { ult = t; pq.v = ++PICOS_VER; clipDiscoOndaPintar(); }
    } else if (m.t === 'fin') {
      cerrar();
      pq.parcial = false; pq.hasta = d.len; pq.v = ++PICOS_VER;
      PEAKS.set(id, pq);
      clipDiscoGuardarPicos(clipDiscoClavePicos(d), { n: n0, nc, pk: pq.pk, ex: pq.ex });
      if (typeof renderAll === 'function') renderAll();
    } else {
      /* No se pudo leer, o el lector perdió la fuente: se queda lo leído. */
      cerrar();
      pq.v = ++PICOS_VER; clipDiscoOndaPintar();
    }
  };
  rmpLectorDisco().postMessage({ t: 'picos', fid: d.fid, st, port: ch.port1 }, [ch.port1]);
}
/* Lo que enseña la onda: el arreglo y, si está abierto, el editor. */
function clipDiscoOndaPintar() {
  invalidar('lanes');
  if (typeof V !== 'undefined' && V && V.pane === 'ae') invalidar('detail');
}
/* La caché de picos: hasta 256 MB o 64 archivos, se va el más viejo. */
async function clipDiscoGuardarPicos(clave, v) {
  try {
    const l = ((await idbLeer('sesion', 'picos:lista')) || []).filter(x => x && x.k !== clave);
    l.push({ k: clave, b: v.pk.byteLength + (v.ex ? v.ex.byteLength : 0) });
    let tot = l.reduce((s, x) => s + x.b, 0);
    const fuera = [];
    while (l.length > 1 && (tot > 256 * 1048576 || l.length > 64)) { const x = l.shift(); tot -= x.b; fuera.push(x.k); }
    await idbGuardar('sesion', clave, v);
    await idbGuardar('sesion', 'picos:lista', l);
    if (fuera.length) await idbBorrar('sesion', fuera);
  } catch (e) { globalThis.calla?.(e) }
}

/* ---- el motor ---- */
/* Las páginas que se fijan de una fuente en el contexto vivo: alrededor de
   cada punto donde arranca uno de sus clips —su principio y el del bucle—,
   un poco por detrás (lo que retrocede el arranque de una voz) y una página
   por delante. Un clip que empieza ahí no espera al disco.
   LA PRIMERA PÁGINA DEL DISCO AL DARLE A PLAY (fase 6, 5-dic-2026): y donde
   empezará a sonar con Play (`clipDiscoArranques`: el cabezal y el principio
   del bucle del arreglo), en los clips del arreglo que pasan por ahí, con dos
   páginas por delante. Con el motor nativo, una página que pide el hilo de
   audio da la vuelta por el hilo principal de la página —el lector está
   aquí—, y al arrancar la página está ocupada: lo que no estaba fijado
   llegaba tarde y el clip entraba unos 100 ms después que lo demás. Si hay
   que recortar a 64, éstas van primero. */
function clipDiscoFijas(id, d) {
  const ps = new Set(), pri = new Set();
  const pon = (s, delante, en) => {
    if (!(s >= 0)) return;
    const x = s * d.sr;
    for (let p = Math.max(0, Math.floor((x - 8192) / RMP_PAG)), q = Math.floor(Math.min(d.len - 1, x + (delante || 1) * RMP_PAG) / RMP_PAG); p <= q; p++) (en || ps).add(p);
  };
  const arr = clipDiscoArranques();
  if (typeof P !== 'undefined' && P && P.tracks) P.tracks.forEach(t => {
    t.clips.concat(lzClips(t), congClips(t)).forEach(c => {
      if (!c || c.bufId !== id) return;
      try {
        const speed = c.warp ? P.bpm / (c.clipBpm || P.bpm) : 1, LC = bucCont(c);
        pon(warpSrcEn(c, 0, LC, speed));
        if (bucEn(c) && bucA(c) > 1e-9) pon(warpSrcEn(c, bucA(c), LC, speed));
        if (bucIni(c) > 1e-9) pon(warpSrcEn(c, bucIni(c), LC, speed));
      } catch (e) { pon(c.offset || 0); }
    });
    /* los clips del arreglo (y el congelado) por donde pasa un arranque */
    if (arr.length) t.clips.concat(congClips(t)).forEach(c => {
      if (!c || c.bufId !== id) return;
      for (const b of arr) {
        const dd = b - (+c.start || 0);
        if (!(dd >= 0 && dd < (+c.len || 0))) continue;
        try {
          const speed = c.warp ? P.bpm / (c.clipBpm || P.bpm) : 1;
          pon(warpSrcEn(c, bucMap(c, dd), bucCont(c), speed), 2, pri);
        } catch (e) { globalThis.calla?.(e) }
      }
    });
  });
  const o = [...pri].sort((a, b) => a - b).slice(0, 64);
  for (const p of [...ps].sort((a, b) => a - b)) { if (o.length >= 64) break; if (!pri.has(p)) o.push(p); }
  return o.sort((a, b) => a - b);
}
/* Un `warp-proc` que tiene fuentes del disco escucha: la preparación del
   render (`prepOk`) y lo que ha llegado tarde (`tarde`). Con un oyente y no con
   `onmessage`, que `sincronizarWorklets` cambia y repone. */
function clipDiscoOir(node) {
  if (node._esperas) return;
  node._esperas = new Map(); node._tarde = 0;
  node.port.addEventListener('message', e => {
    const m = e.data;
    if (!m) return;
    if (m.t === 'prepOk') { const f = node._esperas.get(m.id); if (f) { node._esperas.delete(m.id); f(m); } }
    else if (m.t === 'tarde') node._tarde = m.n;
  });
  node.port.start();
}
const CLIP_FIJADAS = new WeakMap();    // contexto → Map(fid → páginas fijas ya mandadas)
function clipDiscoAlNodo(c2, node, id, b) {
  const d = b.disco;
  clipDiscoOir(node);
  rmpPuertoPara(c2, node);
  let fijas = null;
  if (!esFueraDeLinea(c2)) {
    fijas = clipDiscoFijas(id, d);
    let env = CLIP_FIJADAS.get(c2);
    if (!env) CLIP_FIJADAS.set(c2, env = new Map());
    env.set(d.fid, fijas.join(','));
  }
  /* Las pruebas: un tope de caché pequeño, como en Romplakt. */
  if (typeof RMP_TOPE_PRUEBA === 'number') alAmbito(node, { t: 'tope', n: RMP_TOPE_PRUEBA });
  node.port.postMessage({ t: 'buf', id, fid: d.fid, len: d.len, sr: d.sr, nch: Math.min(2, d.nc), fijas, puente: typeof CLIP_PUENTE_S === 'number' ? CLIP_PUENTE_S : 2 });
}
/* Cada segundo, y en cuanto se mueve el cabezal con el transporte parado
   (`clipDiscoArranqueMovido`): si un clip se ha movido o recortado, o ha
   cambiado dónde empezará a sonar, sus páginas fijas. (Fase 6, 5-dic-2026) A
   los `warp-proc` que leen esa fuente, cada uno en su hilo: con el motor
   nativo cada hilo tiene su caché, y mandarlas a todos (`alAmbito`) las
   guardaba en todos. */
function clipDiscoVigilar() {
  if (typeof E === 'undefined' || !E || !E.nodes || !E.ctx) return;
  const nodos = [];
  E.nodes.forEach(h => { if (h.warp && h.warp._esperas) nodos.push(h.warp); });
  if (!nodos.length) return;
  let env = CLIP_FIJADAS.get(E.ctx);
  if (!env) CLIP_FIJADAS.set(E.ctx, env = new Map());
  BUFFERS.forEach((b, id) => {
    if (!b || !b.disco) return;
    const l = clipDiscoFijas(id, b.disco), f = l.join(',');
    if (env.get(b.disco.fid) === f) return;
    env.set(b.disco.fid, f);
    const m = { t: 'fijas', fid: b.disco.fid, l };
    const suyos = nodos.filter(n => n._bufs && n._bufs.has(id));
    if (suyos.length) suyos.forEach(n => n.port.postMessage(m));
    else alAmbito(nodos[0], m);
  });
}
setInterval(clipDiscoVigilar, 1000);
/* LA PRIMERA PÁGINA DEL DISCO AL DARLE A PLAY (fase 6): los pulsos donde
   empezará a sonar —el cabezal (`E.startBeat`) y, con el bucle del arreglo
   puesto, su principio, adonde vuelve en cada vuelta—. */
function clipDiscoArranques() {
  const l = [];
  if (typeof E !== 'undefined' && E) l.push(Math.max(0, +E.startBeat || 0));
  if (typeof P !== 'undefined' && P && P.loop && P.loop.on && P.loop.b > P.loop.a) l.push(Math.max(0, +P.loop.a || 0));
  return l;
}
/* El cabezal se ha movido con el transporte parado (`setPlayhead`): sus
   páginas, ya, sin esperar al segundo; como mucho una vez cada 30 ms. */
let CLIP_ARR_ULT = '', CLIP_ARR_T = 0;
function clipDiscoArranqueMovido() {
  const k = clipDiscoArranques().join(',');
  if (k === CLIP_ARR_ULT) return;
  CLIP_ARR_ULT = k;
  if (!CLIP_ARR_T) CLIP_ARR_T = setTimeout(() => { CLIP_ARR_T = 0; try { clipDiscoVigilar(); } catch (e) { globalThis.calla?.(e) } }, 30);
}
/* Un mensaje al ámbito del worklet del contexto vivo, por cualquier
   `warp-proc` que ya tenga fuentes del disco. */
function clipDiscoAlWorklet(m) {
  if (typeof E === 'undefined' || !E || !E.nodes) return;
  let nodo = null;
  E.nodes.forEach(h => { if (!nodo && h.warp && h.warp._esperas) nodo = h.warp; });
  if (nodo) alAmbito(nodo, m);
}
/* ¿Lee algo del disco este `warp-proc`? */
function clipDiscoTiene(node) {
  if (!node || !node._bufs) return false;
  for (const id of node._bufs) { const b = BUFFERS.get(id); if (b && b.disco) return true; }
  return false;
}
/* Exportar: que prepare lo que va a sonar hasta la trama `hasta`. */
function clipDiscoPrep(node, hasta) {
  clipDiscoOir(node);
  const id = ++RMP_PREP_N;
  return new Promise(res => {
    const to = setTimeout(() => { node._esperas.delete(id); res(null); }, 60000);
    node._esperas.set(id, m => { clearTimeout(to); res(m); });
    node.port.postMessage({ t: 'prep', id, hasta });
  });
}

/* ---- guardar ---- */
/* El CRC de un archivo, leyéndolo a trozos. */
async function crc32Blob(bl) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bl.size; i += 8388608) {
    const u8 = new Uint8Array(await bl.slice(i, i + 8388608).arrayBuffer());
    for (let k = 0; k < u8.length; k++) c = CRC_T[(c ^ u8[k]) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}
/* Una entrada del ZIP para un audio recogido: los bytes, o el archivo y su CRC. */
async function zipEntradaAudio(nombre, a) {
  /* Una toma de Grabaciones no es un Blob: se copia a uno (EL GRABADOR NATIVO). */
  const bl = a.blob ? await natBlobReal(a.blob) : null;
  return bl ? { name: nombre, blob: bl, size: bl.size, crc: await crc32Blob(bl), id: a.id } : { name: nombre, data: a.bytes, id: a.id, copia: a.copia };
}
const assetTam = a => a.blob ? a.blob.size : a.bytes.length;
const assetBlob = a => a.blob || new Blob([a.bytes]);
/* El orden en que se recogen los audios: primero los del disco que ya están
   en la carpeta de destino, para que conserven su nombre y nadie escriba
   encima del archivo del que se están leyendo; después los demás del disco;
   y al final los de memoria. */
async function clipDiscoOrden(ids, sdir) {
  const dentro = [], disco = [], resto = [];
  for (const id of ids) {
    const b = BUFFERS.get(id);
    if (!b || !b.disco) { resto.push(id); continue; }
    const o = ORIG.get(id), h = o && o.src && o.src.kind === 'file' ? o.src : null;
    let es = false;
    try { es = !!(sdir && h && sdir.resolve && await sdir.resolve(h)); } catch (e) { es = false; }
    (es ? dentro : disco).push(id);
  }
  return dentro.concat(disco, resto);
}
/* Después de guardar un paquete por su asa: lo del disco se lee de DENTRO del
   paquete nuevo. Si se ha guardado encima del que se estaba leyendo, el viejo
   ya no existe, y lo que sonara de él callaría. */
async function clipDiscoTrasPaquete(h, files) {
  let f = null;
  try { f = await h.getFile(); } catch (e) { return; }
  const firma = clipDiscoFirma(f);
  for (const e of files) if (e.blob && e.id && e.dataOff != null)
    clipDiscoRepuntar(e.id, f.slice(e.dataOff, e.dataOff + e.size), null, firma + '@' + e.dataOff);
  /* Las copias de trabajo: que el paquete, al volver a abrirse, las encuentre. */
  for (const e of files) if (e.copia && e.id && e.dataOff != null)
    await clipCopiaTrasGuardar(e.id, f.slice(e.dataOff, e.dataOff + e.data.length), null, firma + '@' + e.dataOff, true);
}
/* El audio se lee ahora de `f` —la copia que se acaba de guardar, que es la
   misma—. Mismo `fid`: lo que ya está en la caché sigue valiendo, y lo que no
   se pudo leer mientras el archivo se sustituía se vuelve a pedir. */
function clipDiscoRepuntar(id, f, h, firma) {
  const b = BUFFERS.get(id);
  if (!b || !b.disco || !f || f.size < b.disco.cab.off) return;
  const d = b.disco, viejo = d.f;
  d.f = f; d.lec = Object.assign({}, d.lec, { f }); d.firma = firma || clipDiscoFirma(f);
  if (typeof clipZonaSoltar === 'function') clipZonaSoltar(d);     // lo de la zona ya está en su sitio
  if (viejo && viejo.grab && viejo !== f && typeof natGrabSoltar === 'function') natGrabSoltar(viejo.grab, id);   // y la toma de Grabaciones (EL GRABADOR NATIVO)
  rmpLectorDisco().postMessage({ t: 'fuente', fid: d.fid, d: d.lec });
  clipDiscoAlWorklet({ t: 'sanar', fid: d.fid });
  const o = ORIG.get(id);
  if (o) { o.src = h || f; o.size = f.size; }
  else ORIG.set(id, { src: h || f, name: (f && f.name) || BUFNAMES.get(id) || 'audio', size: f.size });
  /* La onda ya está: que la copia no tenga que volver a leerla. A medias no:
     la termina el lector, y la guarda con la firma de la copia. */
  const pk = PEAKS.get(id), L0 = pk && !pk.parcial && pk.niveles && pk.niveles[0];
  if (L0) clipDiscoGuardarPicos('picos:' + d.firma + '|' + d.cab.off + '|' + d.len, { n: L0.pk.length / (2 * L0.ch), nc: L0.ch, pk: L0.pk, ex: L0.ex });
}

Object.assign(EN, {
  'Este audio se lee del disco y no está cargado entero': 'This audio is read from disk and is not fully loaded',
  'No se pudo leer el audio del disco': 'Could not read the audio from disk',
  'Cargando en memoria «{x}»…': 'Loading «{x}» into memory…',
  'Leyendo el audio del disco…': 'Reading the audio from disk…',
  'La onda de este audio aún se está leyendo del disco': 'The waveform of this audio is still being read from disk',
  'El paquete pasaría de 4 GB: guárdalo en una carpeta': 'The package would exceed 4 GB: save it to a folder'
});

})(); // ── fin de los nombres propios
