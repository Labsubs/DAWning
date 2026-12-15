/* ============================ ROMPLAKT · leer del disco ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpCabecera, rmpLectorMotor, rmpLectorDisco, rmpPuertoPara, rmpAltaDisco, rmpEnDisco, rmpRecordarLib, rmpHayDisco, rmpPendientes, rmpReabrirDisco, rmpPedirLib, rmpLecturaCambio, rmpRecoger, rmpEstadoDisco });
Object.defineProperties(globalThis, { RMP_PAG: { get: () => RMP_PAG, enumerable: true, configurable: true }, RMP_AUTO_BYTES: { get: () => RMP_AUTO_BYTES, set: v => { RMP_AUTO_BYTES = v; }, enumerable: true, configurable: true }, RMP_PREP_PASO: { get: () => RMP_PREP_PASO, enumerable: true, configurable: true }, RMP_PREP_H: { get: () => RMP_PREP_H, enumerable: true, configurable: true }, RMP_EXT_DISCO: { get: () => RMP_EXT_DISCO, enumerable: true, configurable: true }, RMP_DISCO: { get: () => RMP_DISCO, enumerable: true, configurable: true }, RMP_ORIGEN: { get: () => RMP_ORIGEN, enumerable: true, configurable: true }, RMP_LIBDIR: { get: () => RMP_LIBDIR, enumerable: true, configurable: true }, RMP_PEND: { get: () => RMP_PEND, enumerable: true, configurable: true }, RMP_VER: { get: () => RMP_VER, enumerable: true, configurable: true }, RMP_FID: { get: () => RMP_FID, set: v => { RMP_FID = v; }, enumerable: true, configurable: true }, RMP_PREP_N: { get: () => RMP_PREP_N, set: v => { RMP_PREP_N = v; }, enumerable: true, configurable: true }, RMP_TOPE_PRUEBA: { get: () => RMP_TOPE_PRUEBA, set: v => { RMP_TOPE_PRUEBA = v; }, enumerable: true, configurable: true }, rmpPrecargaTramas: { get: () => rmpPrecargaTramas, enumerable: true, configurable: true }, RMP_LEC: { get: () => RMP_LEC, enumerable: true, configurable: true }, RMP_PUERTOS: { get: () => RMP_PUERTOS, enumerable: true, configurable: true }, rmpAutoDisco: { get: () => rmpAutoDisco, enumerable: true, configurable: true }, RMP_TARDE_EXP: { get: () => RMP_TARDE_EXP, set: v => { RMP_TARDE_EXP = v; }, enumerable: true, configurable: true }, rmpPrepararRender: { get: () => rmpPrepararRender, set: v => { rmpPrepararRender = v; }, enumerable: true, configurable: true }, RMP_REABRIENDO: { get: () => RMP_REABRIENDO, set: v => { RMP_REABRIENDO = v; }, enumerable: true, configurable: true } });
/* ============================================================================
   ROMPLAKT · LEER DEL DISCO
   Un piano de varios gigas no cabe en memoria: cada muestra se descodifica a
   coma flotante —un WAV de 24 bits crece un tercio— y van dos copias, la de
   aquí y la del hilo de audio. Así que Romplakt puede dejar las muestras en el
   disco y leerlas mientras toca, como el DFD de Kontakt (12-oct-2026, pedido
   por Lord Labsubs).
   · QUÉ SE LEE DEL DISCO: los WAV, AIFF y NCW sueltos de una librería —los de
     un SFZ, un DecentSampler, un Kontakt que no es monolito o una carpeta de
     audios—. Son los que se pueden leer a trozos: el PCM va seguido y el NCW
     lleva una tabla de bloques. Lo que va DENTRO de una SoundFont o de un
     monolito, y los FLAC, OGG, MP3 y M4A, siguen en memoria.
   · CUÁNDO, lo dice el conmutador LECTURA del panel (`lec`): MEMORIA, DISCO o
     AUTO —la de fábrica—, que lee del disco si lo que se puede leer así pasa de
     `RMP_AUTO_BYTES`.
   · CÓMO: de cada muestra se lee aquí sólo la CABECERA (`rmpCabecera`: dónde
     empieza el audio, cómo va, su bucle y su raíz) y se da de alta en el
     LECTOR, un Worker que guarda el `File` y lee páginas con `File.slice()`
     cuando se las pide el hilo de audio. Aquí no queda audio: `RMP_DISCO`
     guarda el archivo y la cabecera. La precarga y la caché viven en el
     worklet (ver ROMPLAKT en el worklet). El lector habla con cada contexto de
     audio por un MessageChannel propio (`rmpPuertoPara`), sin pasar por este
     hilo; si no se puede crear un Worker, el mismo motor corre aquí.
   · EL PROYECTO APUNTA A LA LIBRERÍA, no la copia: `rmp.dd` lleva el nombre de
     la librería y, por muestra, su ruta dentro de ella y su tamaño —de TODAS
     las que salieron de un archivo de la librería, se lean del disco o no, para
     poder pasar de una lectura a otra—. Las que se leen del disco no están en
     `BUFFERS`, así que `usedBuffers` no las cuenta y ⌘S no las copia. La
     carpeta de la librería se recuerda en IndexedDB (`rmpLib:<nombre>`) y al
     reabrir el proyecto se lee desde ahí (`rmpReabrirDisco`); si el navegador
     pide permiso o la carpeta no está, el panel enseña un botón para darlo o
     para buscarla. «Recoger muestras…» copia las del instrumento a una carpeta
     que se elige, que pasa a ser su librería.
   · EXPORTAR para cada medio segundo y le pide a cada Romplakt que prepare lo
     que va a sonar (`rmpPrepararRender`, desde `renderRango`).
   ========================================================================== */
/* Las dos primeras, también en el worklet: `probar_romplakt_disco` las compara. */
const RMP_PAG = 16384;                 // tramas por página
const RMP_PRECARGA = 0.35;             // segundos de cada muestra en memoria
let RMP_AUTO_BYTES = 256 * 1048576;    // AUTO lee del disco por encima de esto
const RMP_PREP_PASO = 0.5, RMP_PREP_H = 1;   // al exportar: cada cuánto se para y cuánto prepara
const RMP_EXT_DISCO = /\.(wav|wave|aif|aiff|aifc|ncw)$/i;
const RMP_DISCO = new Map();    // id → { fid, f, ruta, lib, tam, len, sr, mono, cab, d }
const RMP_ORIGEN = new Map();   // id → { f, ruta, lib }: el archivo de una muestra cargada en memoria
const RMP_LIBDIR = new Map();   // librería → carpeta
const RMP_PEND = new Map();     // librería → 'permiso' · 'falta' · 'leyendo'
const RMP_VER = new Map();      // id → versión: sube al pasar de memoria a disco o al revés
let RMP_FID = 0, RMP_PREP_N = 0;
/* Las pruebas: un tope de caché pequeño en cada Romplakt que se monte, para
   probar que echar páginas no rompe nada. */
let RMP_TOPE_PRUEBA = null;

/* La precarga de una muestra, en tramas: páginas enteras, unos 0,35 s. */
const rmpPrecargaTramas = (sr, frames) => Math.min(frames, RMP_PAG * Math.max(1, Math.round(RMP_PRECARGA * sr / RMP_PAG)));

/* LA CABECERA de un WAV, un AIFF o un NCW sin leer su audio: lo que hace falta
   para leerlo a trozos, con las MISMAS reglas que `rmpLeerWav`, `rmpLeerAiff`
   (y `decodificarAIFF`) y `rmpLeerNcw`, para que el largo, el bucle y la raíz
   sean los de la carga entera. Lee los primeros 64 KB y, de los bloques que no
   caben, sólo lo suyo. Devuelve null si no es uno de los tres o si no se puede
   leer a trozos —un AIFC comprimido—: entonces va a memoria como siempre. */
async function rmpCabecera(f) {
  const tam = f.size;
  const leer = async (a, n) => new Uint8Array(await f.slice(a, Math.min(tam, a + n)).arrayBuffer());
  const u0 = await leer(0, 65536);
  const trozo = async (a, n) => a + n <= u0.length ? u0.subarray(a, a + n) : await leer(a, n);
  const dvDe = u => new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (u0.length < 12) return null;
  const fir = rmpAscii(u0, 0, 4);
  /* RF64 (EBU Tech 3306; el grabador nativo pasa a él con más de 4 GB): los
     tamaños de 32 bits van a 0xFFFFFFFF y los de verdad, en `ds64`. */
  if (fir === 'RIFF' || fir === 'RF64') {
    if (rmpAscii(u0, 8, 4) !== 'WAVE') return null;
    let o = 12, fmt = null, data = -1, dLen = 0, raiz = NaN, bucle = null, d64 = -1;
    while (o + 8 <= tam) {
      const h = await trozo(o, 8);
      if (h.length < 8) break;
      const id = rmpAscii(h, 0, 4);
      let len = dvDe(h).getUint32(4, true);
      if (id === 'ds64' && fir === 'RF64' && len >= 16) { const q = dvDe(await trozo(o + 8, 16)); d64 = q.getUint32(8, true) + q.getUint32(12, true) * 4294967296; }
      if (id === 'data' && len === 0xFFFFFFFF && d64 >= 0) len = d64;
      if (id === 'fmt ') fmt = await trozo(o + 8, Math.min(len, 64));
      else if (id === 'data') { data = o + 8; dLen = Math.min(len, tam - data); }
      else if (id === 'smpl' && len >= 36) {
        const c = await trozo(o + 8, Math.min(len, 60)), dv = dvDe(c);
        const un = dv.getUint32(12, true);
        if (un > 0 && un < 128) raiz = un;
        const nl = dv.getUint32(28, true);
        if (nl > 0 && len >= 36 + 24 && c.length >= 60) {
          const a = dv.getUint32(36 + 8, true), b = dv.getUint32(36 + 12, true);
          if (b > a) bucle = { a, b: b + 1, pp: dv.getUint32(36 + 4, true) === 1 };
        }
      }
      o += 8 + len + (len & 1);
      if (len > tam) break;
    }
    if (!fmt || fmt.length < 16 || data < 0) return null;
    const dv = dvDe(fmt);
    let tag = dv.getUint16(0, true);
    const nc = dv.getUint16(2, true), sr = dv.getUint32(4, true), bits = dv.getUint16(14, true);
    if (tag === 0xFFFE) tag = fmt.length >= 26 ? dv.getUint16(24, true) : 0;
    if ((tag !== 1 && tag !== 3) || !nc || !sr) return null;
    const by = bits >> 3;
    if (!by) return null;
    return { k: 'pcm', nc, sr, frames: Math.floor(dLen / (by * nc)), raiz, bucle, by, kk: tag === 3 ? 1 : by === 1 ? 2 : 0, le: true, off: data };
  }
  if (fir === 'FORM') {
    const tipo = rmpAscii(u0, 8, 4);
    if (tipo !== 'AIFF' && tipo !== 'AIFC') return null;
    let o = 12, comm = null, commLen = 0, ssnd = -1, ssndLen = 0, ssndOff = 0, inst = null;
    const marcas = new Map();
    while (o + 8 <= tam) {
      const h = await trozo(o, 8);
      if (h.length < 8) break;
      const id = rmpAscii(h, 0, 4), len = dvDe(h).getUint32(4, false);
      if (id === 'COMM') { comm = await trozo(o + 8, Math.min(len, 64)); commLen = len; }
      else if (id === 'SSND') { ssnd = o + 8; ssndLen = len; const c = await trozo(o + 8, 8); ssndOff = c.length >= 4 ? dvDe(c).getUint32(0, false) : 0; }
      else if (id === 'MARK') {
        const c = await trozo(o + 8, Math.min(len, 65536)), dv = dvDe(c), fin = Math.min(len, c.length);
        if (c.length >= 2) {
          const n = dv.getUint16(0, false);
          let q = 2;
          for (let i = 0; i < n && q + 7 <= fin; i++) {
            marcas.set(dv.getUint16(q, false), dv.getUint32(q + 2, false));
            const sl = c[q + 6]; q += 6 + 1 + sl + ((sl + 1) & 1);
          }
        }
      } else if (id === 'INST') inst = await trozo(o + 8, Math.min(len, 20));
      o += 8 + len + (len & 1);
      if (len > tam) break;
    }
    if (!comm || comm.length < 18 || ssnd < 0) return null;
    const dv = dvDe(comm);
    const nc = dv.getUint16(0, false), frames = dv.getUint32(2, false), bits = dv.getUint16(6, false);
    const sr = Math.round(leerExtendido(dv, 8));
    const comp = (tipo === 'AIFC' && commLen >= 22 && comm.length >= 22) ? rmpAscii(comm, 18, 4) : 'NONE';
    if (!['NONE', 'none', 'twos', 'sowt', 'fl32', 'FL32', 'fl64', 'FL64'].includes(comp)) return null;
    const le = comp === 'sowt', flot = comp === 'fl32' || comp === 'FL32', flot64 = comp === 'fl64' || comp === 'FL64';
    const by = flot64 ? 8 : flot ? 4 : Math.ceil(bits / 8);
    const disp = Math.min(frames, Math.floor((ssndLen - 8 - ssndOff) / (by * nc)));
    if (!(disp > 0) || !(nc > 0) || !(sr > 0)) return null;
    let raiz = NaN, bucle = null;
    if (inst && inst.length >= 14) {
      const di = dvDe(inst);
      raiz = inst[0];
      const modo = di.getInt16(8, false), ma = di.getInt16(10, false), mb = di.getInt16(12, false);
      if (modo && marcas.has(ma) && marcas.has(mb) && marcas.get(mb) > marcas.get(ma))
        bucle = { a: marcas.get(ma), b: marcas.get(mb), pp: modo === 2 };
    }
    return { k: 'pcm', nc, sr, frames: disp, raiz: raiz > 0 && raiz < 128 ? raiz : NaN, bucle, by, kk: flot || flot64 ? 1 : 0, le, off: ssnd + 8 + ssndOff };
  }
  if (u0.length > 4 && u0[0] === 0x01 && u0[1] === 0xA8 && u0[2] === 0x9E && u0[3] === 0xD6) {
    if (u0.length < 120) return null;
    const dv = dvDe(u0);
    const ver = dv.getUint32(4, true);
    if (ver !== 0x130 && ver !== 0x131) return null;
    const nc = dv.getUint16(8, true), bps = dv.getUint16(10, true), sr = dv.getUint32(12, true), frames = dv.getUint32(16, true);
    const tOff = dv.getUint32(20, true), dOff = dv.getUint32(24, true);
    if (!nc || !sr || !(dOff > tOff)) return null;
    const nT = Math.floor((dOff - tOff) / 4);
    const t = await trozo(tOff, nT * 4);
    if (t.length < nT * 4) return null;
    const dt = dvDe(t), offs = new Uint32Array(nT);
    for (let i = 0; i < nT; i++) offs[i] = dt.getUint32(i * 4, true);
    return { k: 'ncw', nc, sr, frames, raiz: NaN, bucle: null, bps, dOff, offs };
  }
  return null;
}

/* EL LECTOR. Corre en un Worker —o aquí, si no se puede crear uno—, y recibe
   por `toString()` junto con `rmpPcm`, `rmpNcwBloques` y `RmpError`, así que no
   puede tocar nada de fuera: lo que sabe de cada fuente le llega en el alta.
   Agrupa lo que le piden por fuente, junta páginas seguidas en una lectura
   —cada `slice()` cuesta un viaje al proceso del navegador, y leer de ocho en
   ocho páginas pasa de unos 55 a unos 400 MB/s, medido— y lee seis a la vez.
   Cada página vuelve como un Float32Array por canal, transferido. `retardo`
   es para las pruebas: un disco lento fingido. */
function rmpLectorMotor() {
  const PAG = 16384, JUNTAS = 8, A_LA_VEZ = 6;
  const FUENTES = new Map(), COLA = [];
  let activas = 0, retardo = 0;
  const leer = async (port, fid, p0, n) => {
    const d = FUENTES.get(fid);
    try {
      if (!d) throw new Error('sin fuente');
      if (retardo) await new Promise(r => setTimeout(r, retardo));
      const a = p0 * PAG, b = Math.min(d.frames, (p0 + n) * PAG);
      if (!(b > a)) throw new Error('fuera de la muestra');
      const nc = d.nc, chans = [];
      for (let c = 0; c < nc; c++) chans.push(new Float32Array(b - a));
      if (d.k === 'pcm') {
        const bpf = nc * d.by, o0 = d.off + a * bpf, o1 = d.off + b * bpf;
        const u8 = new Uint8Array(await d.f.slice(o0, o1).arrayBuffer());
        if (u8.length < o1 - o0) throw new Error('archivo corto');
        rmpPcm(new DataView(u8.buffer), u8, 0, 0, b - a, nc, d.by, d.kk, d.le, chans, 0);
      } else {
        const b0 = a / 512, b1 = Math.min(d.offs.length - 1, Math.ceil(b / 512));
        const o0 = d.dOff + d.offs[b0], o1 = d.dOff + d.offs[b1];
        const u8 = new Uint8Array(await d.f.slice(o0, o1).arrayBuffer());
        if (u8.length < o1 - o0) throw new Error('archivo corto');
        rmpNcwBloques(u8, new DataView(u8.buffer), k => d.offs[k] - d.offs[b0], b0, b1, nc, d.bps, chans, 0, b - a);
      }
      const L = [], R = nc > 1 ? [] : null, tr = [];
      for (let s = 0; s < b - a; s += PAG) {
        const e = Math.min(b - a, s + PAG);
        const l = chans[0].slice(s, e); L.push(l); tr.push(l.buffer);
        if (R) { const r = chans[1].slice(s, e); R.push(r); tr.push(r.buffer); }
      }
      port.postMessage({ t: 'pag', fid, p0, L, R }, tr);
    } catch (e) {
      port.postMessage({ t: 'mal', fid, p0, n, e: String((e && e.message) || e) });
    }
  };
  /* LA ONDA de una fuente (CLIPS DEL DISCO · la onda, 13-oct-2026): el mínimo
     y el máximo de cada `st` tramas, por canal —los dos primeros—, leyendo de
     `st * 4096` en `st * 4096` tramas. Cada trozo vuelve por `port` en cuanto
     está, para que la onda se vaya dibujando, y `parar` lo corta. Va aquí y no
     en la interfaz porque, con una hora de audio, descodificar y recorrer las
     muestras son segundos de trabajo que dejaban la pantalla parada. Cada
     trozo se lee de la fuente que haya en ese momento: si el archivo pasa a
     ser su copia —al guardar en una carpeta—, sigue con la copia, que es el
     mismo audio; si la fuente se quita, para. */
  /* El mínimo y el máximo de cada `st` tramas de un trozo, en `pk`. Lo de 16 y
     24 bits y lo de coma flotante —casi todo— no se descodifica muestra a
     muestra: se busca el mínimo y el máximo en los valores tal cual vienen y
     sólo se convierten esos dos. Convertir es monótono, así que sale lo mismo
     que descodificando todo, valor a valor; medido, unas tres veces más
     deprisa. Lo demás, por `rmpPcm`. */
  const ES_LE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  /* Y la ENERGÍA (ESTILO DE ONDAS, 20-oct-2026): la media de x² y la de
     (Δx)² de cada cubo, en `ex`. En los enteros se cuenta en enteros y se
     escala al final —por 1/32768², o 1/8388608² en 24 bits—, sin descodificar
     muestra a muestra. `ant` lleva la muestra anterior de cada canal de un
     trozo al siguiente. */
  const picosTrozo = (u8, m, nc, n2, st, d, chans, pk, ex, ant) => {
    const by = d.by;
    let x = null, ent = null, cv = null;
    if (by === 4 && d.kk === 1 && d.le && ES_LE) x = new Float32Array(u8.buffer, 0, m * nc);
    else if (by === 2 && d.kk !== 1) {
      if (d.le && ES_LE) x = new Int16Array(u8.buffer, 0, m * nc);
      else ent = d.le ? p => u8[p] | (u8[p + 1] << 24 >> 16) : p => (u8[p] << 24 >> 16) | u8[p + 1];
      cv = d.kk === 3 ? v => (v > 0 ? v * RMP_ESC32767 : v / 32768) : v => v / 32768;
    } else if (by === 3 && d.kk !== 1) {
      ent = d.le ? p => u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 24 >> 8) : p => (u8[p] << 24 >> 8) | (u8[p + 1] << 8) | u8[p + 2];
      cv = v => v / 8388608;
    }
    if (!x && !ent) rmpPcm(new DataView(u8.buffer), u8, 0, 0, m, nc, by, d.kk, d.le, chans, 0);
    const esc2 = cv ? (by === 3 ? 1 / (8388608 * 8388608) : 1 / (32768 * 32768)) : 1;
    for (let c = 0; c < n2; c++) for (let k = 0, q = 0; q < m; k++, q += st) {
      const e = Math.min(m, q + st);
      let mn = 1, mx = -1, se = 0, sd = 0, p = ant[c];
      if (x && !cv) {
        for (let r = q * nc + c, z = e * nc; r < z; r += nc) {
          const v = x[r]; if (v < mn) mn = v; if (v > mx) mx = v;
          if (p !== p) p = v; const dv = v - p; se += v * v; sd += dv * dv; p = v;
        }
      } else if (x || ent) {
        let a = Infinity, b = -Infinity;
        if (x) for (let r = q * nc + c, z = e * nc; r < z; r += nc) {
          const v = x[r]; if (v < a) a = v; if (v > b) b = v;
          if (p !== p) p = v; const dv = v - p; se += v * v; sd += dv * dv; p = v;
        }
        else for (let r = q * nc + c, z = e * nc; r < z; r += nc) {
          const v = ent(r * by); if (v < a) a = v; if (v > b) b = v;
          if (p !== p) p = v; const dv = v - p; se += v * v; sd += dv * dv; p = v;
        }
        mn = cv(a); mx = cv(b);
      } else {
        const y = chans[c];
        for (let r = q; r < e; r++) {
          const v = y[r]; if (v < mn) mn = v; if (v > mx) mx = v;
          if (p !== p) p = v; const dv = v - p; se += v * v; sd += dv * dv; p = v;
        }
      }
      ant[c] = p;
      pk[(k * n2 + c) * 2] = mn; pk[(k * n2 + c) * 2 + 1] = mx;
      const nb = Math.max(1, e - q);
      ex[(k * n2 + c) * 2] = se * esc2 / nb; ex[(k * n2 + c) * 2 + 1] = sd * esc2 / nb;
    }
  };
  const picos = async (port, fid, st) => {
    let parado = false;
    port.onmessage = e => { if (e.data && e.data.t === 'parar') parado = true; };
    try {
      const d0 = FUENTES.get(fid);
      if (!d0 || d0.k !== 'pcm' || !(st > 0)) throw new Error('sin fuente');
      const nc = d0.nc, n2 = nc > 1 ? 2 : 1, TROZO = st * 4096, chans = [];
      for (let c = 0; c < nc; c++) chans.push(new Float32Array(TROZO));
      /* El trozo siguiente se pide antes de recorrer éste: el disco y la
         cuenta van a la vez. */
      const pedir = a => {
        const d = FUENTES.get(fid);
        if (!d) return null;
        const b = Math.min(d0.frames, a + TROZO), bpf = nc * d.by, o0 = d.off + a * bpf, o1 = d.off + b * bpf;
        const p = d.f.slice(o0, o1).arrayBuffer();
        p.catch(e => { globalThis.calla?.(e) });
        return { d, a, m: b - a, n: o1 - o0, p };
      };
      let sig = null;
      const ant = new Float64Array(n2).fill(NaN);
      for (let a = 0; a < d0.frames; a += TROZO) {
        if (retardo) await new Promise(r => setTimeout(r, retardo));
        const t = sig && sig.a === a ? sig : pedir(a);
        if (parado || !t || !FUENTES.get(fid)) { parado = true; break; }
        const u8 = new Uint8Array(await t.p);
        if (u8.length < t.n) throw new Error('archivo corto');
        if (parado) break;
        sig = a + TROZO < d0.frames ? pedir(a + TROZO) : null;
        const pk = new Float32Array(Math.ceil(t.m / st) * 2 * n2), ex = new Float32Array(pk.length);
        picosTrozo(u8, t.m, nc, n2, st, t.d, chans, pk, ex, ant);
        port.postMessage({ t: 'pk', i0: a / st, pk, ex }, [pk.buffer, ex.buffer]);
      }
      port.postMessage({ t: parado ? 'parado' : 'fin' });
    } catch (e) {
      port.postMessage({ t: 'mal', e: String((e && e.message) || e) });
    }
  };
  const bombear = () => {
    while (activas < A_LA_VEZ && COLA.length) {
      const [port, fid, p0, n] = COLA.shift();
      activas++;
      leer(port, fid, p0, n).then(() => { activas--; bombear(); });
    }
  };
  const encolar = (port, l) => {
    const por = new Map();
    for (let i = 0; i + 1 < l.length; i += 2) {
      let s = por.get(l[i]);
      if (!s) { s = new Set(); por.set(l[i], s); }
      s.add(l[i + 1]);
    }
    for (const [fid, s] of por) {
      const ps = [...s].sort((x, y) => x - y);
      let a = ps[0], n = 1;
      for (let j = 1; j <= ps.length; j++) {
        if (j < ps.length && ps[j] === a + n && n < JUNTAS) { n++; continue; }
        COLA.push([port, fid, a, n]);
        if (j < ps.length) { a = ps[j]; n = 1; }
      }
    }
    bombear();
  };
  return {
    control(m) {
      if (!m) return;
      if (m.t === 'fuente') { const d = m.d; if (d && d.f && d.f.__remoto && typeof ArchivoRemoto !== 'undefined') d.f = ArchivoRemoto.revivir(d.f); FUENTES.set(m.fid, d); }
      else if (m.t === 'quitar') FUENTES.delete(m.fid);
      else if (m.t === 'retardo') retardo = +m.ms || 0;
      else if (m.t === 'puerto') m.port.onmessage = e => { const q = e.data; if (q && q.t === 'leer') encolar(m.port, q.l); };
      else if (m.t === 'picos') picos(m.port, m.fid, m.st | 0);
    }
  };
}
const RMP_LEC = { w: null };
function rmpLectorDisco() {
  if (RMP_LEC.w) return RMP_LEC.w;
  const cuerpo = 'const RMP_ESC32767 = ' + RMP_ESC32767 + ', RMP_ESC127 = ' + RMP_ESC127 + ';\n'
    + [ArchivoRemoto, RmpError, rmpPcm, rmpNcwBloques, rmpLectorMotor].map(f => f.toString()).join('\n')
    + '\nconst MOTOR = rmpLectorMotor();\nonmessage = e => MOTOR.control(e.data);';
  let w = null;
  for (const url of [() => URL.createObjectURL(new Blob([cuerpo], { type: 'text/javascript' })),
    () => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(cuerpo)]) {
    try { w = new Worker(url()); break; } catch (e) { w = null; }
  }
  if (!w) {
    /* Sin Worker: el mismo motor, en este hilo. Lee igual; lo único que se
       pierde es que una interfaz muy ocupada lo retrasa. */
    const M = rmpLectorMotor();
    w = { postMessage: m => M.control(m), enEsteHilo: 1 };
  }
  RMP_LEC.w = w;
  return w;
}
/* Un canal entre el lector y el hilo de audio de cada contexto: el vivo y el
   de cada exportación. Va por el primer Romplakt que se monte en él. */
const RMP_PUERTOS = new WeakMap();
function rmpPuertoPara(ctx, node) {
  if (RMP_PUERTOS.has(ctx)) return;
  const ch = new MessageChannel();
  rmpLectorDisco().postMessage({ t: 'puerto', port: ch.port1 }, [ch.port1]);
  alAmbito(node, { t: 'lector', port: ch.port2 }, [ch.port2]);
  RMP_PUERTOS.set(ctx, 1);
}
/* Alta de una muestra que se lee del disco, con el id que diga quien llama
   —uno nuevo al cargar, el suyo al reabrir o al pasar de memoria a disco—. */
function rmpAltaDisco(id, f, c, ruta, lib, nombre) {
  const fid = ++RMP_FID;
  const d = c.k === 'pcm'
    ? { k: 'pcm', f, frames: c.frames, nc: c.nc, by: c.by, kk: c.kk, le: c.le, off: c.off }
    : { k: 'ncw', f, frames: c.frames, nc: c.nc, bps: c.bps, dOff: c.dOff, offs: c.offs };
  rmpLectorDisco().postMessage({ t: 'fuente', fid, d });
  const ant = RMP_DISCO.get(id);
  if (ant) rmpLectorDisco().postMessage({ t: 'quitar', fid: ant.fid });
  RMP_DISCO.set(id, { fid, f, ruta: rmpNormal(ruta), lib: lib || '', tam: f.size, len: c.frames, sr: c.sr, mono: c.nc === 1,
    cab: rmpPrecargaTramas(c.sr, c.frames), d });
  BUFNAMES.set(id, nombre || rmpBase(ruta));
  RMP_SUYOS.add(id);
  RMP_VER.set(id, (RMP_VER.get(id) || 0) + 1);
}
/* Una muestra en memoria, desde su archivo: la carga de siempre, para el id
   que se diga. */
async function rmpAMemoria(id, f, ruta, lib) {
  const r = await rmpDescodificar(new Uint8Array(await f.arrayBuffer()), f.name);
  const buf = rmpBufDe(r);
  const nombre = rmpBase(ruta || f.name);
  const ant = RMP_DISCO.get(id);
  if (ant) { RMP_DISCO.delete(id); rmpLectorDisco().postMessage({ t: 'quitar', fid: ant.fid }); }
  BUFFERS.set(id, buf); BUFNAMES.set(id, nombre);
  if (!/\.ncw$/i.test(nombre)) ORIG.set(id, { src: f, name: nombre, size: f.size });
  RMP_SUYOS.add(id);
  RMP_ORIGEN.set(id, { f, ruta: rmpNormal(ruta || f.name), lib: lib || '' });
  RMP_VER.set(id, (RMP_VER.get(id) || 0) + 1);
  if (typeof E !== 'undefined' && E && E.registerBuffer) E.registerBuffer(id, buf);
  return true;
}
/* Que cada Romplakt montado mande al hilo de audio lo que haya cambiado. */
function rmpRefrescar() {
  if (typeof E === 'undefined' || !E || !E.nodes) return;
  E.nodes.forEach(h => { if (h.inst && h.inst.rmp && h.inst.setBuffers) h.inst.setBuffers(E.bufs); });
}
/* ¿Lee algo del disco este instrumento? Cuántas de sus muestras. */
function rmpEnDisco(rmp) {
  if (!rmp || !rmp.z) return 0;
  let n = 0;
  for (const id of rmpIdsDe(rmp)) if (RMP_DISCO.has(id)) n++;
  return n;
}
function rmpRecordarLib(nom, dir) {
  if (!nom || !dir) return;
  RMP_LIBDIR.set(nom, dir);
  try { idbGuardar('sesion', 'rmpLib:' + nom, dir).catch(e => { globalThis.calla?.(e) }); } catch (e) { globalThis.calla?.(e) }
}
/* La decisión de AUTO: lo que se podría leer del disco, en bytes. */
const rmpAutoDisco = bytes => bytes > RMP_AUTO_BYTES;

/* ---- exportar ---- */
function rmpHayDisco(oe) {
  let s = false;
  if (oe && oe.nodes) oe.nodes.forEach(h => {
    if (h.inst && h.inst.tieneDisco && h.inst.tieneDisco()) s = true;
    if (h.warp && typeof clipDiscoTiene === 'function' && clipDiscoTiene(h.warp)) s = true;    // CLIPS DEL DISCO
  });
  return s;
}
let RMP_TARDE_EXP = 0;
async function rmpPrepararRender(oe, hasta) {
  const ps = [];
  oe.nodes.forEach(h => {
    if (h.inst && h.inst.prep && h.inst.tieneDisco()) ps.push(h.inst.prep(Math.round(hasta * oe.ctx.sampleRate)));
    if (h.warp && typeof clipDiscoTiene === 'function' && clipDiscoTiene(h.warp)) ps.push(clipDiscoPrep(h.warp, Math.round(hasta * oe.ctx.sampleRate)));
  });
  const r = await Promise.all(ps);
  r.forEach(x => { if (x && x.tarde > RMP_TARDE_EXP) RMP_TARDE_EXP = x.tarde; });
}

/* ---- reabrir ----
   Lo que falta por leer de cada librería: las muestras de los mapas que
   salieron de ella y no están ni en memoria ni dadas de alta. */
function rmpPendientes() {
  const out = new Map();
  if (typeof P === 'undefined' || !P || !P.tracks) return out;
  for (const t of P.tracks) {
    const d = t.inst;
    if (!d || d.type !== 'romplakt') continue;
    const r = d.params && d.params.rmp;
    if (!r || !r.dd || !r.dd.m || !r.z) continue;
    const usa = rmpIdsDe(r);
    const ids = Object.keys(r.dd.m).filter(id => usa.has(id) && !BUFFERS.has(id) && !RMP_DISCO.has(id));
    if (!ids.length) continue;
    const nom = r.dd.lib || '';
    if (!out.has(nom)) out.set(nom, []);
    out.get(nom).push({ dev: d, rmp: r, ids });
  }
  return out;
}
/* Un archivo de la librería por su ruta: por los nombres de sus carpetas desde
   la raíz, que no obliga a leer la librería entera; si no está ahí —la carpeta
   que se ha elegido es la de encima o la de debajo—, por el índice y las colas
   de la ruta, como `rmpBuscar`. */
async function rmpArchivoDeLib(fu, ruta) {
  if (fu.dir && !fu.ix) {
    try {
      const segs = rmpNormal(ruta).split('/').filter(x => x && x !== '.' && x !== '..');
      let d = fu.dir;
      for (let i = 0; i < segs.length - 1; i++) d = await d.getDirectoryHandle(segs[i]);
      return await (await d.getFileHandle(segs[segs.length - 1])).getFile();
    } catch (e) {
      if (fu.sinIndice) return null;
      try { fu.ix = await rmpIndexar(fu.dir); } catch (e2) { fu.sinIndice = 1; return null; }
    }
  }
  if (!fu.ix) return null;
  const ent = rmpBuscar(fu.ix, { ruta }, '');
  return ent ? await rmpArchivo(ent.h) : null;
}
async function rmpLeerDeLib(nom, fu, lista) {
  RMP_PEND.set(nom, 'leyendo');
  let hechas = 0, faltan = 0, ultimo = 0;
  const total = lista.reduce((s, x) => s + x.ids.length, 0);
  for (const { dev, rmp, ids } of lista) {
    const lec = Math.round(+dev.params.lec || 0);
    let disco = lec === 2;
    if (lec === 0) {
      let b = 0;
      for (const id of Object.keys(rmp.dd.m)) { const e = rmp.dd.m[id]; if (RMP_EXT_DISCO.test(e[0])) b += +e[1] || 0; }
      disco = rmpAutoDisco(b);
    }
    for (const id of ids) {
      const [ruta] = rmp.dd.m[id];
      let ok = false;
      try {
        const f = await rmpArchivoDeLib(fu, ruta);
        if (f) {
          const c = disco && RMP_EXT_DISCO.test(ruta) ? await rmpCabecera(f) : null;
          if (c) { rmpAltaDisco(id, f, c, ruta, nom, rmpBase(ruta)); ok = true; }
          else ok = await rmpAMemoria(id, f, ruta, nom);
        }
      } catch (e) { ok = false; }
      if (!ok) faltan++;
      hechas++;
      const ahora = performance.now();
      if (ahora - ultimo > 400) { ultimo = ahora; toast('Romplakt · ' + T('leyendo la librería') + ' ' + hechas + '/' + total, 1500); await new Promise(r => setTimeout(r)); }
    }
  }
  RMP_PEND.delete(nom);
  rmpRefrescar();
  return { hechas, faltan };
}
let RMP_REABRIENDO = null;
function rmpReabrirDisco(pedir) {
  if (RMP_REABRIENDO) return RMP_REABRIENDO;
  RMP_REABRIENDO = rmpReabrir(pedir).catch(e => { globalThis.calla?.(e) }).finally(() => { RMP_REABRIENDO = null; });
  return RMP_REABRIENDO;
}
async function rmpReabrir(pedir) {
  const pend = rmpPendientes();
  if (!pend.size) return;
  const avisos = [];
  let leidas = 0, faltan = 0;
  for (const [nom, lista] of pend) {
    let dir = RMP_LIBDIR.get(nom) || null;
    if (!dir && nom) { try { dir = await idbLeer('sesion', 'rmpLib:' + nom); } catch (e) { dir = null; } }
    if (!dir) { RMP_PEND.set(nom, 'falta'); avisos.push(nom); continue; }
    RMP_LIBDIR.set(nom, dir);
    let per = 'granted';
    try { if (dir.queryPermission) per = await dir.queryPermission({ mode: 'read' }); } catch (e) { per = 'prompt'; }
    /* Pedirlo sólo vale con un gesto reciente del usuario: al abrir un
       proyecto puede que lo haya todavía; si no, lo pide el botón del panel. */
    if (per !== 'granted' && pedir !== false && dir.requestPermission) { try { per = await dir.requestPermission({ mode: 'read' }); } catch (e) { globalThis.calla?.(e) } }
    if (per !== 'granted') { RMP_PEND.set(nom, 'permiso'); avisos.push(nom); continue; }
    const r = await rmpLeerDeLib(nom, { dir }, lista);
    leidas += r.hechas - r.faltan; faltan += r.faltan;
  }
  if (typeof renderChain === 'function') renderChain();
  if (avisos.length) toast(T('Romplakt · para que suene «{x}», pulsa su botón en el panel de Romplakt').replace('{x}', avisos.map(x => x || T('archivos sueltos')).join('», «')), 9000);
  else if (faltan) toast(T('Romplakt · {n} muestras no están en su librería').replace('{n}', faltan), 8000);
}
/* El botón del panel: dar el permiso —con el gesto de pulsarlo— o buscar la
   carpeta de la librería si no se sabe dónde está. */
async function rmpPedirLib(dev) {
  const r = dev.params.rmp;
  if (!r || !r.dd) return;
  const nom = r.dd.lib || '';
  const lista = rmpPendientes().get(nom) || [];
  if (!lista.length) { RMP_PEND.delete(nom); renderChain(); return; }
  if (RMP_PEND.get(nom) === 'permiso' && RMP_LIBDIR.get(nom)) {
    const dir = RMP_LIBDIR.get(nom);
    let per = 'denied';
    try { per = await dir.requestPermission({ mode: 'read' }); } catch (e) { globalThis.calla?.(e) }
    if (per === 'granted') {
      const res = await rmpLeerDeLib(nom, { dir }, lista);
      renderChain();
      if (res.faltan) toast(T('Romplakt · {n} muestras no están en su librería').replace('{n}', res.faltan), 8000);
      return;
    }
  }
  let ix = null, dir = null;
  if (window.showDirectoryPicker) {
    try { dir = await window.showDirectoryPicker({ id: 'romplakt' }); } catch (e) { return; }
    toast(T('Leyendo la librería…'), 1500);
    try { ix = await rmpIndexar(dir); } catch (e) { toast(T('No se pudo leer') + ' ' + dir.name); return; }
  } else {
    ix = await new Promise(res => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true;
      inp.onchange = () => res(inp.files && inp.files.length ? rmpLibDeArchivos(inp.files) : null);
      inp.click();
    });
    if (!ix) return;
  }
  const res = await rmpLeerDeLib(nom, { ix }, lista);
  if (dir && res.hechas > res.faltan) rmpRecordarLib(nom, dir);
  renderChain();
  if (res.faltan) toast(T('Romplakt · {n} muestras no están en su librería').replace('{n}', res.faltan), 8000);
}

/* ---- el conmutador LECTURA ----
   Pasa las muestras del instrumento de memoria a disco o al revés, sin volver
   a leer el instrumento: el mapa no cambia, cambia dónde está el audio. Una
   muestra sin archivo conocido —la de una SoundFont, un monolito, o una que
   llegó con el proyecto desde su carpeta Samples— se queda en memoria. */
async function rmpLecturaCambio(dev) {
  const r = dev.params.rmp;
  if (!r || !r.z || !r.z.length) return;
  const lec = Math.round(+dev.params.lec || 0);
  const fuente = id => {
    const d = RMP_DISCO.get(id);
    if (d) return { f: d.f, ruta: d.ruta, lib: d.lib };
    return RMP_ORIGEN.get(id) || null;
  };
  const usa = [...rmpIdsDe(r)];
  let quiere = lec === 2;
  if (lec === 0) {
    let b = 0;
    for (const id of usa) { const s = fuente(id); if (s && RMP_EXT_DISCO.test(s.ruta || s.f.name)) b += s.f.size; }
    quiere = rmpAutoDisco(b);
  }
  let movidas = 0, quedan = 0;
  for (const id of usa) {
    const s = fuente(id), enDisco = RMP_DISCO.has(id);
    try {
      if (quiere && !enDisco) {
        const c = s && RMP_EXT_DISCO.test(s.ruta || s.f.name) ? await rmpCabecera(s.f) : null;
        if (!c) { if (BUFFERS.has(id)) quedan++; continue; }
        rmpAltaDisco(id, s.f, c, s.ruta, s.lib, BUFNAMES.get(id));
        BUFFERS.delete(id); ORIG.delete(id);
        if (E && E.unregisterBuffer) E.unregisterBuffer(id);
        movidas++;
      } else if (!quiere && enDisco) {
        await rmpAMemoria(id, s.f, s.ruta, s.lib);
        movidas++;
      }
    } catch (e) { quedan++; }
  }
  rmpRefrescar();
  if (typeof renderChain === 'function') renderChain();
  if (movidas || quedan) toast('Romplakt · ' + (quiere ? T('lee del disco') : T('en memoria')) + (movidas ? ' · ' + movidas + ' ' + T('muestras') : '')
    + (quedan ? ' · ' + T('{n} siguen en memoria: no se sabe de qué archivo salieron').replace('{n}', quedan) : ''), quedan ? 8000 : 3500);
}

/* ---- Recoger muestras… ----
   Copia las muestras del instrumento que salieron de su librería a una carpeta
   nueva dentro de la que se elija, con las mismas rutas, y el instrumento pasa
   a leer de ahí: es lo que se lleva a otro ordenador junto con el proyecto. Se
   copia archivo a archivo con `createWritable().write(File)`, que no lo carga
   entero en memoria. */
async function rmpRecoger(dev) {
  const r = dev.params.rmp;
  if (!r || !r.dd || !r.dd.m) return;
  const ids = Object.keys(r.dd.m).filter(id => rmpIdsDe(r).has(id) && (RMP_DISCO.has(id) || RMP_ORIGEN.has(id)));
  if (!ids.length) { toast(T('Romplakt · no se sabe de qué archivos salieron sus muestras: vuelve a cargarlo desde su librería'), 7000); return; }
  if (!window.showDirectoryPicker) { toast(T('Tu navegador no permite escribir carpetas'), 6000); return; }
  let raiz;
  try { raiz = await window.showDirectoryPicker({ id: 'romplakt-recoger', mode: 'readwrite' }); } catch (e) { return; }
  const nomC = safeName((r.n || 'Romplakt') + ' (muestras)');
  let dir;
  try { dir = await raiz.getDirectoryHandle(nomC, { create: true }); }
  catch (e) { toast(T('No se pudo crear la carpeta:') + ' ' + e.message, 7000); return; }
  const m2 = {};
  let n = 0, bytes = 0, ultimo = 0;
  try {
    for (const id of ids) {
      const d = RMP_DISCO.get(id), o = RMP_ORIGEN.get(id), f = d ? d.f : o.f;
      const ruta = rmpNormal(r.dd.m[id][0]);
      const segs = ruta.split('/').filter(x => x && x !== '.' && x !== '..');
      let cd = dir;
      for (let i = 0; i < segs.length - 1; i++) cd = await cd.getDirectoryHandle(segs[i], { create: true });
      const fh = await cd.getFileHandle(segs[segs.length - 1], { create: true });
      const w = await fh.createWritable(); await w.write(f); await w.close();
      const f2 = await fh.getFile();
      const r2 = segs.join('/');
      if (d) { d.f = f2; d.d.f = f2; d.lib = nomC; d.ruta = r2; rmpLectorDisco().postMessage({ t: 'fuente', fid: d.fid, d: d.d }); }
      if (o) { o.f = f2; o.lib = nomC; o.ruta = r2; }
      m2[id] = [r2, f2.size];
      n++; bytes += f2.size;
      const ahora = performance.now();
      if (ahora - ultimo > 400) { ultimo = ahora; toast('Romplakt · ' + T('recogiendo muestras') + ' ' + n + '/' + ids.length, 1500); }
    }
  } catch (e) { toast(T('Error al guardar:') + ' ' + e.message, 8000); return; }
  H.push();
  r.dd = { lib: nomC, m: Object.assign({}, r.dd.m, m2) };
  rmpRecordarLib(nomC, dir);
  if (typeof marcarModificado === 'function') marcarModificado();
  renderChain();
  toast(T('Romplakt · {n} muestras recogidas en «{x}» ({t})').replace('{n}', n).replace('{x}', nomC).replace('{t}', fmtSize(bytes)), 7000);
}

/* ---- el panel ----
   Lo que se pinta debajo del mapa cuando el instrumento lee del disco: cuánta
   precarga ha llegado, lo que llegó tarde y lo que no se pudo leer. */
function rmpEstadoDisco(rmp, h) {
  if (!rmp || !rmp.z || !rmp.z.length) return '';
  const nom = rmp.dd ? rmp.dd.lib || '' : '';
  const pend = rmp.dd && RMP_PEND.get(nom);
  if (pend && rmpPendientes().get(nom)) {
    return pend === 'leyendo' ? T('leyendo la librería') : pend === 'permiso' ? T('falta el permiso para leer su librería') : T('no se encuentra su librería');
  }
  const n = rmpEnDisco(rmp);
  if (!n) return '';
  let t = T('disco');
  const d = h && h.disco;
  if (d) {
    if (d[2] && d[1] < d[2]) t += ' · ' + T('precarga') + ' ' + Math.floor(100 * d[1] / d[2]) + ' %';
    if (d[3]) t += ' · ' + d[3] + ' ' + T('tarde');
    if (d[4]) t += ' · ' + d[4] + ' ' + T('sin leer');
  }
  return t;
}

})(); // ── fin de los nombres propios
