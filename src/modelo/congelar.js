/* ============================ CONGELAR ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { congActiva, congClip, sosValor, instSostenido, sosEnClip, latWS, medirLatWS, latConQ, latTopeDev, destinoEnProyecto });
Object.defineProperties(globalThis, { SOS_CLAVE: { get: () => SOS_CLAVE, enumerable: true, configurable: true }, sosLargo: { get: () => sosLargo, set: v => { sosLargo = v; }, enumerable: true, configurable: true }, SAT_OS: { get: () => SAT_OS, enumerable: true, configurable: true }, LAT_Q: { get: () => LAT_Q, set: v => { LAT_Q = v; }, enumerable: true, configurable: true }, latDev: { get: () => latDev, set: v => { latDev = v; }, enumerable: true, configurable: true } });
/* CONGELAR Y APLANAR · el modelo (15-nov-2026). Lord Labsubs: «Hay que
   renderizar fuera de línea la pista entera (instrumento, cadena, retardos,
   colas, automatización) y sustituirla por audio reversible. La exportación
   ya renderiza, pero congelar añade la reversibilidad y los envíos».
   Una pista congelada lleva `t.cong = {bufId, a, len, firma}`: el audio de la
   pista entera tal como sale de su cadena y ANTES del fader —el render CRUDO
   de `renderRangoEn`—, que empieza en el pulso `a` y dura `len` pulsos. Su
   instrumento, sus dispositivos MIDI y su cadena NO se montan: en su lugar un
   `warp-proc` lee ese audio como un clip sin flux (`congClip`). Lo de detrás
   de la cadena —el activador, el paneo, el fader, los VCA, los envíos y la
   salida— es el de siempre, y por eso los envíos siguen vivos: el audio
   congelado es lo que entraba en ellos. Descongelar es borrar `t.cong`; lo
   demás no se ha tocado nunca.
   Si el audio no está —un proyecto abierto sin él, o liberado—, la pista suena
   viva: `congActiva` mira el audio, no sólo la marca. La compensación de
   latencia no cuenta la cadena de una pista congelada (`calcularPDC`), porque
   no suena: su latencia ya está dentro del audio, alineada.
   `firma` es la huella de lo que se congeló (`congFirma`, en la interfaz): si
   cambia, la cabecera lo dice y se vuelve a congelar a mano. */
function congHayBuf(id) { try { return !!id && BUFFERS.has(id); } catch (e) { return false; } }
function congActiva(t) { return !!(t && t.cong && congHayBuf(t.cong.bufId)); }
/* El clip que lee el audio congelado. Siempre el MISMO objeto para la misma
   marca —el planificador apunta lo encolado por `id` y pase—; deshacer trae
   una marca nueva y con ella un clip nuevo, con el mismo id. Sin flux: un
   audio renderizado con el mapa de tempo se lee a su velocidad desde su pulso
   (`segFuente`), que es donde lo colocó el render. */
const CONG_CLIP = new WeakMap();
function congClip(t) {
  if (!congActiva(t)) return null;
  const k = t.cong;
  let c = CONG_CLIP.get(k);
  if (!c || c.bufId !== k.bufId || c.start !== k.a || c.len !== k.len) {
    c = { id: 'cng:' + t.id, name: (t.name || '') + ' ❄', bufId: k.bufId,
      start: k.a, offset: 0, len: k.len, loop: false, loopLen: k.len, loopA: 0,
      fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: 120, transpose: 0, wp: {}, cong: 1 };
    CONG_CLIP.set(k, c);
  }
  return c;
}

/* ====================== PEDAL DE SOSTENIDO (CC 64) ======================
   El carril `cc64` de un clip MIDI (`c.cc.cc64`, puntos {b, v} en pulsos del
   CONTENIDO, como los otros continuos) y el pedal de un teclado. Se lee en
   ESCALONES: de 64 arriba, pisado.
   · CÓMO SUENA: una nota que se suelta con el pie abajo sigue sonando hasta que
     se levanta (`sosLargo`, desde `gatherMidi` y `lzNotas`). Se hace alargando
     la nota al planificarla y no en cada instrumento, así que vale para los
     diecinueve a la vez, para lo que se exporta y para lo que pasa por la
     cadena MIDI —un ARPeg sigue arpegiando lo sostenido—. Una nota que vuelve a
     sonar con el pie abajo corta la anterior de su misma altura, como en un
     piano; y lo sostenido se acaba con el clip y con cada vuelta de su bucle.
   · UNA PISTA QUE TOCA UN APARATO (`_midiOut`) no alarga nada: el CC 64 sale
     tal cual por su puerto (`MIDI_CC_DE.sus`) y lo resuelve el aparato.
   · COMO ORIGEN DE MODULACIÓN: el valor, de 0 a 1, va al worklet del
     instrumento con `{t:'sus', v, f}` (`instSostenido`) y lo recoge el
     envoltorio de `registerProcessor` (ver EL PEDAL DE SOSTENIDO allí).
   ======================================================================== */
const SOS_CLAVE = 'cc64';
/* El valor del pedal en un pulso del contenido: el último punto en o antes. */
function sosValor(pts, b) {
  let v = 0, mb = -Infinity;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q.b <= b + 1e-9 && q.b >= mb) { mb = q.b; v = q.v; } }
  return v;
}
/* Lo que dura una nota con el pedal: si al soltarla el pie está abajo, hasta
   el primer punto en que se levanta, hasta la siguiente nota de su altura o
   hasta `cFin` —el final de la vuelta del contenido—, lo que llegue antes. */
function sosLargo(cl, nt, cFin) {
  const pts = cl.cc && cl.cc[SOS_CLAVE];
  if (!pts || !pts.length) return nt.l;
  const e = nt.s + nt.l;
  if (e >= cFin - 1e-9 || sosValor(pts, e) < 64) return nt.l;
  let fin = cFin;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q.v < 64 && q.b > e + 1e-9 && q.b < fin) fin = q.b; }
  const ns = cl.notes || [];
  for (let i = 0; i < ns.length; i++) { const m = ns[i]; if (m !== nt && m.p === nt.p && m.s > nt.s + 1e-9 && m.s < fin) fin = m.s; }
  return Math.max(nt.l, fin - nt.s);
}
/* El pedal al instrumento, como origen de modulación: `v` de 0 a 1 y `t` en
   el reloj del contexto (sin `t`, ya). Un instrumento puede traer su propio
   `sostenido(v, t)`; si no, se le manda a su worklet, que lo entiende siempre
   (el envoltorio) aunque no lo use. */
function instSostenido(inst, ctx, v, t) {
  if (!inst) return;
  if (inst.sostenido) { inst.sostenido(v, t); return; }
  const n = inst.node;
  if (n && n.port) n.port.postMessage({ t: 'sus', v: +v, f: t == null ? null : Math.round(t * ctx.sampleRate) });
}
/* Un clip grabado se lleva el pedal que se pisó: los cambios de estado, sin
   repetir. */
function sosEnClip(c, lista) {
  const pts = (lista || []).filter(q => q.b >= 0 && q.b < c.len).map(q => ({ b: q.b, v: q.v })).sort((a, z) => a.b - z.b);
  const out = [];
  pts.forEach(q => { const u = out[out.length - 1]; if (u && (u.v >= 64) === (q.v >= 64)) return; out.push(q); });
  if (out.length) { c.cc = c.cc || {}; c.cc[SOS_CLAVE] = out; }
  return c;
}

/* ============================ PDC ============================ */
/* COMPENSACIÓN DE LATENCIA DE DISPOSITIVOS (22-sep-2026).
   Web Audio procesa el grafo entero en bloques de 128 muestras a la vez, así
   que encadenar nodos NO retrasa nada: sólo retrasa lo que DECIDE retrasar
   —una línea de look-ahead, un FIR de sobremuestreo—. Cada dispositivo que lo
   hace lo declara en su ficha (`lat`, en muestras enteras, y fijo pase lo que
   pase con sus mandos) y aquí se calcula cuánto hay que retrasar lo demás
   para que todo llegue a la vez. Ver `calcularPDC`. */

/* El sobremuestreo de Saturn, en un sitio: lo usan el dispositivo y la medida. */
const SAT_OS = '4x';
/* La latencia del WaveShaper sobremuestreado NO es de la casa: es del
   navegador. En Chromium son 192 muestras con '4x' —dos etapas de FIR— a
   cualquier frecuencia; otro motor puede dar otra. Así que se MIDE, una vez
   por frecuencia de muestreo, con un impulso por una curva identidad. */
const LAT_WS = new Map();
function latWS(sr) {
  if (LAT_WS.has(sr)) return LAT_WS.get(sr);
  for (const v of LAT_WS.values()) return v;       // en muestras no depende de sr
  return 0;
}
async function medirLatWS(sr) {
  if (LAT_WS.has(sr)) return LAT_WS.get(sr);
  let n = 0;
  try {
    const N = 2048, P0 = 256;
    const oc = new OfflineAudioContext(1, N, sr);
    const b = oc.createBuffer(1, N, sr);
    b.getChannelData(0)[P0] = 0.01;              // pequeño: la identidad no satura
    const f = oc.createBufferSource(); f.buffer = b;
    const w = oc.createWaveShaper();
    w.curve = new Float32Array([-1, 1]); w.oversample = SAT_OS;
    f.connect(w).connect(oc.destination); f.start(0);
    const y = (await oc.startRendering()).getChannelData(0);
    let pk = 0, ip = P0;
    for (let i = 0; i < y.length; i++) { const a = Math.abs(y[i]); if (a > pk) { pk = a; ip = i; } }
    n = Math.max(0, ip - P0);
  } catch (e) { n = 0; }
  LAT_WS.set(sr, n);
  return n;
}

/* La latencia de UN dispositivo, en muestras enteras, con sus mandos de ahora.
   `latTopeDev` es la mayor que puede llegar a tener girando lo que la mueve:
   con ella se dimensionan los retardos para no recrearlos. */
/* El bloque del contexto para el que se calcula la latencia: lo pone el motor
   (`latConQ`) mientras calcula la PDC o crea un dispositivo, y fuera de eso es
   128, el de exportar. Lo miran EQLin (celdas de 128) y PdFX (celdas de 64,
   desde el 5-dic-2026). */
let LAT_Q = 128;
function latConQ(ctx, fn) {
  const antes = LAT_Q;
  LAT_Q = (ctx && ctx.renderQuantumSize) || 128;
  try { return fn(); } finally { LAT_Q = antes; }
}
function latDev(d, sr) {
  const def = d && (DEVICES[d.type] || INSTS[d.type]);      // también un plugin de instrumento (fase 5c)
  if (!def || !def.lat) return 0;
  return Math.max(0, Math.round(+def.lat(d.params || {}, sr, d) || 0));
}
function latTopeDev(d, sr) {
  const def = d && (DEVICES[d.type] || INSTS[d.type]);
  if (!def || !def.lat) return 0;
  return Math.max(latDev(d, sr), Math.round(def.latTope ? +def.latTope(sr, d) || 0 : 0));
}

/* Destino final de una pista, siguiendo la cadena de grupos y deshaciendo
   ciclos. Un grupo que sale a sí mismo —directamente o dando la vuelta— es
   un lazo de realimentación silencioso: aquí se corta y se avisa. Vive fuera
   del motor porque lo necesita también `calcularPDC`, que no tiene nodos. */
function destinoEnProyecto(P, t) {
  if (!t || t.dest == null) return null;
  const vistos = new Set([t.id]);
  let d = t.dest, saltos = 0;
  while (d != null) {
    if (vistos.has(d)) return { ciclo: true };
    vistos.add(d);
    const g = P.tracks.find(x => x.id === d);
    if (!g || g.type !== 'group') return null;          // destino inexistente → máster
    if (++saltos > 64) return { ciclo: true };
    d = g.dest;
  }
  return { id: t.dest };
}

})(); // ── fin de los nombres propios
