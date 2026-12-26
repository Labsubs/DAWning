/* ============================ ROMPLAKT ============================ */
/* ============================================================================
   ROMPLAKT · el sampler multizona —el lector de librerías—
   Lo que sabe leer —Kontakt, SFZ, SoundFont, DecentSampler— se traduce en el
   hilo principal (banner ROMPLAKT de la interfaz) a UN mapa de zonas, y aquí
   no se sabe de qué formato vino: cada zona es una muestra con su tramo de
   teclas y de velocidades, su raíz, su afinación, su ganancia y su paneo, su
   inicio y su final, su bucle y su envolvente. Las zonas llegan por
   `{t:'mapa'}` y las muestras, una a una, por `{t:'mst', id, L, R, sr}` —a
   `RMP_ALMACEN`, que comparten todos los Romplakt del contexto—.

   LAS POSICIONES de una zona —inicio, final, bucle— están en tramas de la
   muestra ORIGINAL, a su frecuencia (`sr` de la zona). La muestra puede llegar
   a otra: al reabrir un proyecto el navegador la descodifica a la del
   contexto. Por eso cada voz escala con `ps` = frecuencia de lo que llegó /
   frecuencia del original, y el bucle cae donde lo puso quien hizo la
   librería sea cual sea la frecuencia de la tarjeta.

   UNA NOTA puede encender varias zonas a la vez —capas, el canal izquierdo y
   el derecho de una SoundFont, un cuerpo y un ataque—: todas las que casen con
   la tecla, la velocidad, la vuelta del ROUND ROBIN y el sorteo. Al soltarla
   se callan las suyas y se encienden las de LIBERACIÓN, con la velocidad con
   que se tocó y atenuadas por lo que estuvo pulsada si la zona lo pide.

   EL BUCLE: 0 no hay, 1 continuo —hasta que la envolvente se apague—, 2 de
   sostenido —mientras la tecla esté pulsada; al soltarla sigue hasta el
   final de la muestra—. `pp` lo hace de ida y vuelta y `xf` funde sus últimas
   tramas con lo que había antes de su inicio, en potencia constante, que es lo
   mismo que hace Trashpler. Una zona `os` (UNA VEZ) no hace caso de soltar.

   LA POLIFONÍA es el mando de Voces; por debajo hay `RMP_VOCES` voces de
   verdad para que la que se roba se pueda apagar en 5 ms en vez de cortarse:
   con un piano las notas se pisan todo el rato y el corte se oye.
   El sorteo de las zonas aleatorias usa un generador de semilla fija, para que
   lo exportado sea lo que se oye.
   ========================================================================== */
const RMP_VOCES = 96, RMP_CTRL = 16;
/* LAS MUESTRAS VIVEN FUERA DE LOS PROCESADORES, en el ámbito del worklet, que
   es UNO por contexto de audio: cada `E.rebuild()` crea un Romplakt nuevo, y
   si cada uno llevara sus muestras una librería de cientos de megas cruzaría
   el puerto entera en cada reconstrucción. Así cruza una vez por contexto; el
   hilo principal lleva la cuenta de lo que ya mandó (`RMP_ENVIADAS`) y retira
   lo que ningún Romplakt del proyecto usa ya. */
const RMP_ALMACEN = new Map();
/* ---- LEER DEL DISCO ----
   Una muestra puede no estar entera aquí. Las que se leen del disco (ver
   ROMPLAKT · leer del disco, en la interfaz) llegan por `{t:'mst', fid, …}` sin
   audio: sólo su largo, su frecuencia y cuánto es PRECARGA. El audio va por
   PÁGINAS de `RMP_PAG` tramas —la misma cuenta que en la interfaz—, que pide
   este hilo y lee un Worker del hilo principal (el LECTOR) con `File.slice()`.
   Lector y worklet hablan por un MessageChannel propio (`RMP_PUERTO`), uno por
   contexto, sin pasar por la interfaz.
   · La PRECARGA son las primeras páginas de cada muestra, unos 0,35 s: se
     piden al darla de alta y no se echan nunca (`RMP_FIJAS`). Una nota arranca
     siempre desde ahí, sin esperar al disco. Fuera de línea no se fijan: las
     pide la preparación de cada parada, y sólo las que van a sonar.
   · Cada voz pide por delante lo que va a leer en el segundo siguiente
     (`RMP_ADELANTE`), contando la transposición —dos octavas arriba gasta
     cuatro veces más deprisa— y el bucle. Lo que pide se apunta en `RMP_PED`
     para no volver a pedirlo, salvo que tarde más de dos segundos.
   · La CACHÉ es una sola por contexto (`RMP_PAGS`), y la comparten todas las
     voces y todos los Romplakt: una nota repetida no vuelve a leer. Pasado su
     tope se echan las menos usadas, pero nunca lo que una voz ha tocado en los
     dos últimos bloques ni, fuera de línea, lo que pidió la última
     preparación: si eso no cabe en el tope, la caché crece un rato antes que
     cortar una nota.
   · Si una página no ha llegado cuando hace falta, esa voz calla ese trozo y se
     cuenta en `RMP_TARDE`, que el panel enseña. No hay otra cosa honrada que
     hacer: el hilo de audio no puede esperar.
   · FUERA DE LÍNEA el render va más deprisa que el disco y los mensajes sólo
     cruzan con el render parado. Por eso `renderRango` para cada medio segundo
     y le pide a cada Romplakt que PREPARE lo que va a sonar hasta un segundo
     más allá (`prep`): las voces que suenan y las notas que esperan en la cola,
     con todas las zonas que podrían encender. Contesta `prepOk` cuando lo tiene
     todo, y el render sigue. Lo exportado es lo que se oye, sin cortes.
   Lo que se aloja aquí —las páginas, los mensajes de pedir— se aloja en los
   manejadores de mensajes, salvo el `postMessage` de pedir, que sale de
   `process()` como sale el `est` de siempre: un mensaje cuando hay algo nuevo
   que pedir, no uno por muestra. */
const RMP_SH = 14, RMP_MASK = 16383;   // de RMP_PAG = 16384 (src/comun/compartido.js)
let RMP_TOPE = 768;               // páginas en la caché, sin la precarga: 96 MB en estéreo (`{t:'tope'}` lo cambia: las pruebas)
const RMP_ADELANTE = 1;           // segundos que cada voz pide por delante
const RMP_BUCLE = 4 * RMP_PAG;    // un bucle hasta este largo se pide entero
const RMP_PAGS = new Map();       // clave → { L, R, uso, fija, f: la trama en que se tocó }
const RMP_PED = new Map();        // clave → trama en que se pidió
const RMP_MAL = new Set();        // claves que el lector no pudo leer
const RMP_FIJAS = new Set();      // claves de la precarga
const RMP_VIVAS = new Set();      // fuentes dadas de alta en este contexto
const RMP_ESPERAN = new Set();    // procesadores con una preparación pendiente
let RMP_PUERTO = null, RMP_COLA = [], RMP_USO = 0, RMP_TARDE = 0, RMP_LIBRES = 0;
const rmpClave = (fid, p) => fid * 1048576 + p;
const rmpFidDe = k => Math.floor(k / 1048576);
function rmpPedir(k, fid, p) {
  if (RMP_PAGS.has(k) || RMP_MAL.has(k)) return;
  const t = RMP_PED.get(k);
  if (t !== undefined && currentFrame - t < sampleRate * 2) return;
  RMP_PED.set(k, currentFrame);
  RMP_COLA.push(fid, p);
}
/* Una página que hará falta: si está, se marca como usada ahora —así no se
   echa—; si no, se pide. Devuelve su clave. */
function rmpTocar(fid, p) {
  const k = rmpClave(fid, p), g = RMP_PAGS.get(k);
  if (g) { g.uso = ++RMP_USO; g.f = currentFrame; } else rmpPedir(k, fid, p);
  return k;
}
function rmpEnviar() {
  if (!RMP_COLA.length || !RMP_PUERTO) return;
  RMP_PUERTO.postMessage({ t: 'leer', l: RMP_COLA });
  RMP_COLA = [];
}
function rmpPuerto(port) {
  if (!port || port === RMP_PUERTO) return;
  RMP_PUERTO = port;
  port.onmessage = e => rmpLlega(e.data);
  rmpEnviar();
}
function rmpLlega(m) {
  if (!m) return;
  if (m.t === 'pag') {
    for (let i = 0; i < m.L.length; i++) {
      const p = m.p0 + i, k = rmpClave(m.fid, p);
      const pedida = RMP_PED.delete(k);
      if (!RMP_VIVAS.has(m.fid)) continue;        // la muestra ya no está
      const fija = RMP_FIJAS.has(k), ya = RMP_PAGS.get(k);
      if (!pedida && !fija && !ya) continue;      // la pidió otro hilo del motor nativo
      if (!fija && !(ya && !ya.fija)) RMP_LIBRES++;
      RMP_PAGS.set(k, { L: m.L[i], R: m.R ? m.R[i] : m.L[i], uso: ++RMP_USO, fija, f: currentFrame });
    }
    if (RMP_LIBRES > RMP_TOPE + (RMP_TOPE >> 4)) rmpPodar();      // con holgura: no ordenar en cada página
  } else if (m.t === 'mal') {
    for (let i = 0; i < m.n; i++) { const k = rmpClave(m.fid, m.p0 + i); RMP_PED.delete(k); RMP_MAL.add(k); }
  }
  if (RMP_ESPERAN.size) for (const pr of [...RMP_ESPERAN]) pr.revisar();
}
/* Echar las menos usadas hasta volver al tope. No se echa lo que se ha tocado
   en los dos últimos bloques —si lo que hace falta ahora no cabe en el tope,
   la caché crece un rato antes que cortar una nota—. Fuera de línea eso cubre
   también lo que prepara una parada: el render está quieto, así que todo lo que
   la preparación toca y todo lo que llega mientras lleva la trama de la parada. */
function rmpPodar() {
  const c = [];
  for (const [k, g] of RMP_PAGS) if (!g.fija && currentFrame - g.f >= 256) c.push([g.uso, k]);
  c.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < c.length && RMP_LIBRES > RMP_TOPE; i++) { RMP_PAGS.delete(c[i][1]); RMP_LIBRES--; }
}
/* CLIPS DEL DISCO. Las páginas de un tramo de tramas de una fuente, tocadas o
   pedidas; con `out`, sus claves. */
function rmpTramoFid(fid, len, a, b, out) {
  a = Math.max(0, Math.floor(a)); b = Math.min(len - 1, Math.ceil(b));
  if (!(b >= a)) return;
  const q = Math.floor(b / RMP_PAG);
  for (let p = Math.floor(a / RMP_PAG); p <= q; p++) { const k = rmpTocar(fid, p); if (out) out.push(k); }
}
/* Las páginas FIJAS de una fuente de un clip —la primera de cada punto donde
   arranca uno de sus clips—, en lista completa: lo que ya no está se suelta y
   lo nuevo se pide. Como la precarga de Romplakt, no se echan nunca. */
function rmpFijas(fid, l) {
  const base = fid * 1048576, quiero = new Set();
  for (let i = 0; i < l.length; i++) quiero.add(base + l[i]);
  for (const k of [...RMP_FIJAS]) if (rmpFidDe(k) === fid && !quiero.has(k)) {
    RMP_FIJAS.delete(k);
    const g = RMP_PAGS.get(k);
    if (g && g.fija) { g.fija = false; RMP_LIBRES++; }
  }
  for (const k of quiero) if (!RMP_FIJAS.has(k)) {
    RMP_FIJAS.add(k);
    const g = RMP_PAGS.get(k);
    if (g && !g.fija) { g.fija = true; RMP_LIBRES--; }
    rmpPedir(k, fid, k - base);
  }
  if (RMP_LIBRES > RMP_TOPE) rmpPodar();
  rmpEnviar();
}
/* Lo que no se pudo leer de una fuente, otra vez por leer: su archivo se ha
   sustituido por una copia igual (`clipDiscoRepuntar`). */
function rmpSanar(fid) {
  for (const k of [...RMP_MAL]) if (rmpFidDe(k) === fid) RMP_MAL.delete(k);
  for (const k of [...RMP_PED.keys()]) if (rmpFidDe(k) === fid) RMP_PED.delete(k);
}
/* Alta de una muestra que se lee del disco. Si el mismo id tenía otra fuente
   —se ha vuelto a leer, o pasaba de memoria a disco—, la vieja se olvida. */
function rmpAlta(m) {
  const ant = RMP_ALMACEN.get(m.id);
  if (ant && ant.fid && ant.fid !== m.fid) rmpOlvidar(ant.fid);
  RMP_ALMACEN.set(m.id, { L: null, R: null, len: m.len, sr: m.sr || sampleRate, cab: m.cab, fid: m.fid, mono: !!m.mono });
  RMP_VIVAS.add(m.fid);
  if (m.fijar) for (let p = 0; p * RMP_PAG < m.cab; p++) {
    const k = rmpClave(m.fid, p);
    RMP_FIJAS.add(k);
    const g = RMP_PAGS.get(k);
    if (g && !g.fija) { g.fija = true; RMP_LIBRES--; }
    rmpPedir(k, m.fid, p);
  }
  rmpEnviar();
}
function rmpOlvidar(fid) {
  RMP_VIVAS.delete(fid);
  for (const [k, g] of RMP_PAGS) if (rmpFidDe(k) === fid) { if (!g.fija) RMP_LIBRES--; RMP_PAGS.delete(k); }
  for (const k of [...RMP_FIJAS]) if (rmpFidDe(k) === fid) RMP_FIJAS.delete(k);
  for (const k of [...RMP_PED.keys()]) if (rmpFidDe(k) === fid) RMP_PED.delete(k);
  for (const k of [...RMP_MAL]) if (rmpFidDe(k) === fid) RMP_MAL.delete(k);
}
function rmpBaja(id) {
  const m = RMP_ALMACEN.get(id);
  RMP_ALMACEN.delete(id);
  if (m && m.fid) rmpOlvidar(m.fid);
}
/* Los de fábrica viven aquí Y en INSTS.romplakt; `probar_romplakt` los compara.
   `lec` (LECTURA) no la usa este hilo: decide en la interfaz si las muestras
   se leen del disco. Está para que la ficha y el worklet digan lo mismo. */
const RMP_DEF = {
  tr: 0, fino: 0, pb: 2, vib: 0, vibR: 5.5,
  aA: 0, aD: 0, aS: 0, aR: 0, vVel: 100,
  fMod: 0, ft: 0, cut: 20000, res: 0, fKey: 0, fVel: 0, fEnv: 0, fDrv: 0,
  fa: 0.002, fd: 0.3, fs: 0, fr: 0.3,
  poly: 32, rel: 100, vol: 0, lec: 0
};
/* Lo que vale una zona si el mapa no lo dice. */
function rmpPrep(z) {
  const n = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
  const e = Array.isArray(z.e) ? z.e : [];
  return {
    b: z.b, lk: n(z.lk, 0), hk: n(z.hk, 127), lv: n(z.lv, 0), hv: n(z.hv, 127),
    r: n(z.r, 60), t: n(z.t, 0), gl: Math.pow(10, n(z.v, 0) / 20), p: Math.max(-1, Math.min(1, n(z.p, 0))),
    s0: Math.max(0, n(z.s0, 0)), s1: Math.max(0, n(z.s1, 0)),
    lm: n(z.lm, 0) | 0, la: n(z.la, 0), lb: n(z.lb, 0), xf: Math.max(0, n(z.xf, 0)), pp: n(z.pp, 0) ? 1 : 0,
    os: n(z.os, 0) ? 1 : 0, sr: n(z.sr, 0),
    kx: Array.isArray(z.kx) && z.kx.length === 4 ? z.kx : null,
    vx: Array.isArray(z.vx) && z.vx.length === 4 ? z.vx : null,
    rt: n(z.rt, 0) ? 1 : 0, rr: n(z.rr, 0) | 0, ri: n(z.ri, 1) | 0, rl: n(z.rl, 0), rh: n(z.rh, 1),
    xg: n(z.xg, 0) | 0, xb: n(z.xb, 0) | 0, xm: n(z.xm, 0) | 0, kt: n(z.kt, 1),
    f: z.f && typeof z.f === 'object' ? {
      m: n(z.f.m, 0) | 0, c: Math.max(20, n(z.f.c, 20000)), q: Math.max(0, Math.min(1, n(z.f.q, 0))),
      kt: n(z.f.kt, 0), vt: n(z.f.vt, 0), kc: n(z.f.kc, 60)
    } : null,
    rd: Math.max(0, n(z.rd, 0)), vt: n(z.vt, NaN), ks: n(z.ks, -1) | 0,
    ea: Math.max(0, n(e[0], 0.001)), eh: Math.max(0, n(e[1], 0)), ed: Math.max(0, n(e[2], 0)),
    es: Math.max(0, Math.min(1, n(e[3], 1))), er: Math.max(0, n(e[4], 0.01)),
    g: n(z.g, 0) | 0, i: 0
  };
}
class RmpVoz {
  constructor() {
    this.on = false; this.gate = false; this.id = null; this.edad = 0; this.kill = 0;
    this.z = null; this.m = null; this.key = 60; this.vel = 0;
    this.u = 0; this.dir = 1; this.S = 0; this.E = 0; this.LA = 0; this.LB = 0; this.XF = 0;
    this.lm = 0; this.inc0 = 1; this.semi = 0; this.g = 0; this.gL = 1; this.gR = 1; this.os = 0;
    this.st = 0; this.ae = 0; this.aInc = 1; this.hN = 0; this.hC = 0; this.dCo = 0; this.sus = 1; this.rCo = 0;
    this.fe = 0; this.fSt = 0;
    this.icL = new Float64Array(6); this.icR = new Float64Array(6);
    this.co = { g: -1, G: 0, H: 1, G2: 0, G4: 0, d1: 1, d2: 1, d3: 1, d4: 1, c1: 0, c2: 0, c3: 0, sens: 0 };
    this.fcPrev = -1; this.fmPrev = -1;
    /* El filtro de la propia zona —el que trae la librería—: un LIMPIO de dos
       polos, quieto mientras suena la nota. */
    this.zf = 0; this.zg = 0; this.zk = 1.4142; this.zL = new Float64Array(2); this.zR = new Float64Array(2);
    /* Del disco: la página que lee ahora (`pp`, con sus canales) y si alguna
       no ha llegado a tiempo en este bloque. `incU`, cuánto avanza por muestra:
       lo que se pide por delante. */
    this.dfd = false; this.pp = -1; this.pL = null; this.pR = null; this.tarde = false; this.incU = 1;
    mpeVozCero(this);       // la expresión por nota (ver EXPRESIÓN POR NOTA EN LAS VOCES)
  }
}
class RomplaktProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, RMP_DEF);
    this.Z = []; this.porTecla = []; this.relTecla = [];
    for (let k = 0; k < 128; k++) { this.porTecla.push([]); this.relTecla.push([]); }
    this.vt = 1; this.rrk = 0; this.ks = null; this.ksAct = -1;
    this.rrC = new Int32Array(129);
    this.v = []; for (let i = 0; i < RMP_VOCES; i++) this.v.push(new RmpVoz());
    this.notas = new Map();
    this.q = []; this.n = 0;
    this.semilla = 0x2545F491;
    this.bend = 0; this.mod = 0; this.expr = 1; this.vibPh = 0;
    this.killN = Math.max(1, Math.round(sampleRate * 0.005)); this.kill = 0;
    this.estN = 0; this.estVivo = false;
    this.ids = []; this.espera = null; this.discoN = 0; this.discoFirma = ''; this.tardeN = 0;
    this.desl = new Desliza(['cut'], ['res']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') { if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v; }
      else if (m.t === 'mapa') this.mapa(m);
      else if (m.t === 'mst') {
        if (m.fid) { rmpAlta(m); return; }
        const L = m.L || null;
        if (!L) { rmpBaja(m.id); return; }
        const ant = RMP_ALMACEN.get(m.id);
        if (ant && ant.fid) rmpOlvidar(ant.fid);
        RMP_ALMACEN.set(m.id, { L, R: m.R || L, len: L.length, sr: m.sr || sampleRate });
      }
      else if (m.t === 'mstDel') rmpBaja(m.id);
      else if (m.t === 'lector') rmpPuerto(m.port);
      else if (m.t === 'prep') this.prep(m);
      else if (m.t === 'tope') { RMP_TOPE = Math.max(1, m.n | 0); if (RMP_LIBRES > RMP_TOPE) rmpPodar(); }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'cc' || m.t === 'xn') this.q.push(m);
      else if (m.t === 'x') this.expresion(m.k, m.v);
      else if (m.t === 'panic') { this.kill = this.killN; this.q.length = 0; this.notas.clear(); }
    };
  }
  azar() {
    let x = this.semilla;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.semilla = x >>> 0;
    return this.semilla / 4294967296;
  }
  /* Un mapa nuevo: las voces que sonaban se callan, porque sus zonas ya no
     son las mismas. Las muestras se quedan: las manda el hilo principal y él
     sabe cuáles siguen haciendo falta. */
  mapa(m) {
    const Z = (m.z || []).map(rmpPrep);
    Z.forEach((z, i) => z.i = i);
    this.Z = Z;
    this.ids = [...new Set(Z.map(z => z.b))];
    this.discoFirma = ''; this.tardeN = 0;
    this.vt = typeof m.vt === 'number' ? m.vt : 1;
    this.rrk = m.rrk ? 1 : 0;
    this.ks = m.ks && typeof m.ks.lo === 'number' ? m.ks : null;
    this.ksAct = this.ks ? (typeof this.ks.def === 'number' ? this.ks.def : -1) : -1;
    for (let k = 0; k < 128; k++) { this.porTecla[k] = []; this.relTecla[k] = []; }
    for (const z of Z) {
      const a = Math.max(0, Math.min(127, Math.round(z.lk))), b = Math.max(0, Math.min(127, Math.round(z.hk)));
      for (let k = a; k <= b; k++) (z.rt ? this.relTecla : this.porTecla)[k].push(z);
    }
    this.rrC.fill(0);
    for (const v of this.v) if (v.on) v.kill = v.kill || this.killN;
  }
  expresion(k, v) {
    if (k === 'bend') this.bend = Math.max(-1, Math.min(1, +v || 0));
    else if (k === 'mod') this.mod = Math.max(0, Math.min(1, +v || 0));
    else if (k === 'expr') this.expr = Math.max(0, Math.min(1, +v));
  }
  /* Las zonas que suenan con esta tecla y esta velocidad, en ataque o en
     liberación. El ROUND ROBIN cuenta una vuelta por nota —por tecla, si la
     librería lo pide así (`rrk`)— y cada zona suena en la suya. */
  elegir(lista, key, vel) {
    const r = this.azar();
    const ci = this.rrk ? key : 128, c = this.rrC[ci];
    let hayRR = false;
    const out = [];
    for (const z of lista) {
      if (vel < z.lv || vel > z.hv) continue;
      if (z.ks >= 0 && z.ks !== this.ksAct) continue;
      if (r < z.rl || r >= z.rh) continue;
      if (z.rr > 1) { hayRR = true; if ((c % z.rr) !== ((z.ri - 1) % z.rr + z.rr) % z.rr) continue; }
      out.push(z);
    }
    if (hayRR) this.rrC[ci] = c + 1;
    return out;
  }
  /* Una voz libre. Si ya suenan tantas como dice Voces, se apaga en 5 ms la
     más vieja —antes las que ya están en liberación—. Si no queda ninguna
     voz de verdad libre, se toma la que esté más cerca de callarse. */
  voz() {
    const poly = Math.max(1, Math.min(RMP_VOCES - 8, Math.round(this.p.poly) || 32));
    let vivas = 0, viejaL = null, vieja = null;
    for (const v of this.v) {
      if (!v.on || v.kill) continue;
      vivas++;
      if (!v.gate && (!viejaL || v.edad < viejaL.edad)) viejaL = v;
      if (!vieja || v.edad < vieja.edad) vieja = v;
    }
    if (vivas >= poly) { const w = viejaL || vieja; if (w) w.kill = this.killN; }
    let libre = null;
    for (const v of this.v) if (!v.on) { libre = v; break; }
    if (!libre) {
      for (const v of this.v) if (v.kill && (!libre || v.kill < libre.kill)) libre = v;
      if (!libre) libre = this.v.reduce((a, b) => a.edad < b.edad ? a : b);
    }
    return libre;
  }
  arrancar(z, key, vel, id, extra) {
    const m = RMP_ALMACEN.get(z.b);
    if (!m || !m.len) return;
    const p = this.p, sr = sampleRate;
    /* Lo que corta este grupo exclusivo, antes de sonar. */
    if (z.xg) for (const w of this.v) {
      if (!w.on || w.kill || !w.z || w.z.xb !== z.xg || w.id === id) continue;
      if (w.z.xm) w.gate = false, w.st = 4; else w.kill = this.killN;
    }
    const v = this.voz();
    const ps = z.sr > 0 ? m.sr / z.sr : 1;
    let S = Math.min(m.len - 1, Math.floor(z.s0 * ps));
    let E = z.s1 > 0 ? Math.min(m.len, Math.floor(z.s1 * ps)) : m.len;
    if (E - S < 2) { S = 0; E = m.len; }
    let lm = z.lm, LA = z.la * ps, LB = z.lb * ps;
    if (lm) {
      LA = Math.max(S, LA); LB = Math.min(E, LB);
      if (!(LB - LA >= 2)) lm = 0;
    }
    v.on = true; v.gate = true; v.kill = 0; v.id = id; v.edad = ++this.n;
    mpeVozCero(v);
    v.z = z; v.m = m; v.key = key; v.vel = vel;
    v.dfd = !!m.fid; v.pp = -1; v.pL = null; v.pR = null; v.tarde = false;
    v.S = S; v.E = E; v.LA = LA; v.LB = LB; v.lm = lm; v.os = z.os || z.rt;
    v.XF = lm && !z.pp ? Math.min(z.xf * ps, LA - S, LB - LA) : 0;
    v.u = S; v.dir = 1;
    v.inc0 = m.sr / sr;
    v.semi = (key - z.r) * z.kt + z.t;
    /* El nivel: la zona, la velocidad —con la ley de 40·log10 de SFZ y de la
       SoundFont, escalada por lo que diga la librería y por el mando— y los
       fundidos de tecla y de velocidad. */
    const vt = (isNaN(z.vt) ? this.vt : z.vt) * Math.max(0, p.vVel) / 100;
    const v01 = Math.max(1, vel) / 127;
    let g = z.gl * (vt ? Math.pow(v01, 2 * vt) : 1);
    const fx = (x, k) => {
      if (!k) return 1;
      if (x < k[0] || x > k[3]) return 0;
      let f = 1;
      if (x < k[1]) f = (x - k[0]) / Math.max(1e-9, k[1] - k[0]);
      else if (x > k[2]) f = (k[3] - x) / Math.max(1e-9, k[3] - k[2]);
      return Math.sqrt(Math.max(0, Math.min(1, f)));
    };
    g *= fx(key, z.kx) * fx(vel, z.vx);
    if (extra) g *= extra;
    v.g = g;
    v.gL = z.p > 0 ? 1 - z.p : 1; v.gR = z.p < 0 ? 1 + z.p : 1;
    /* La envolvente de la zona, con los cuatro mandos de AMPLITUD encima:
       los tiempos multiplican (×1/8 a ×8), el sostenido suma. */
    const mul = x => Math.pow(8, Math.max(-1, Math.min(1, x / 100)));
    const a = z.ea * mul(p.aA), hT = z.eh * mul(p.aD), d = z.ed * mul(p.aD), r = z.er * mul(p.aR);
    v.aInc = 1 / Math.max(1, a * sr);
    v.hN = Math.round(hT * sr); v.hC = v.hN;
    v.sus = Math.max(0, Math.min(1, z.es + p.aS / 100));
    v.dCo = Math.exp(-6.9 / Math.max(1, d * sr));
    v.rCo = Math.exp(-6.9 / Math.max(1, Math.max(0.003, r) * sr));
    v.st = 0; v.ae = 0; v.fe = 0; v.fSt = 0;
    v.icL.fill(0); v.icR.fill(0); v.fcPrev = -1;
    /* El filtro de la zona: el corte con su seguimiento de teclado y de
       velocidad, calculado una vez. */
    v.zf = 0;
    if (z.f) {
      const f = z.f;
      const c = f.c * Math.pow(2, (f.kt * (key - f.kc) + f.vt * v01) / 1200);
      const fc = Math.max(20, Math.min(sr * 0.45, c));
      if (fc < sr * 0.449 || f.m) {
        v.zf = f.m + 1; v.zg = Math.tan(Math.PI * fc / sr); v.zk = Math.max(0.07, 1.4142 - f.q * 1.35);
        v.zL.fill(0); v.zR.fill(0);
      }
    }
    /* Del disco: lo que va a leer en el segundo siguiente, pedido ya —la
       precarga cubre los primeros 0,35 s—. */
    v.incU = v.inc0 * Math.pow(2, (v.semi + p.tr + p.fino / 100 + this.bend * Math.max(0, p.pb)) / 12);
    if (v.dfd) { this.adelantar(v, RMP_ADELANTE * sr, null); rmpEnviar(); }
  }
  /* ---- del disco ----
     La página `p` de la muestra de la voz, en `v.pL`/`v.pR`. Falso si no ha
     llegado: la voz calla esa muestra y se cuenta. */
  pagina(v, p) {
    if (p === v.pp) return true;
    const g = RMP_PAGS.get(rmpClave(v.m.fid, p));
    if (!g) { v.tarde = true; return false; }
    v.pp = p; v.pL = g.L; v.pR = g.R; g.uso = ++RMP_USO; g.f = currentFrame;
    return true;
  }
  una(v, j) {
    const p = j >> RMP_SH;
    if (!this.pagina(v, p)) return false;
    const o = j - (p << RMP_SH);
    this.uL = v.pL[o]; this.uR = v.pR[o];
    return true;
  }
  /* La misma cúbica de `leer`, con los mismos bordes, de los dos canales a la
     vez y desde las páginas: lo leído del disco es, muestra a muestra, lo que
     sonaría con la muestra entera en memoria. Deja el resultado en `yL`/`yR`. */
  leerD(v, x) {
    const len = v.m.len;
    this.yL = 0; this.yR = 0;
    if (x < 0 || x > len - 1) return;
    const i = x | 0, f = x - i;
    const i2 = i + 1 < len ? i + 1 : i, i0 = i > 0 ? i - 1 : i, i3 = i + 2 < len ? i + 2 : i2;
    let a0, a1, a2, a3, b0, b1, b2, b3;
    const p = i0 >> RMP_SH;
    if (p === (i3 >> RMP_SH)) {
      if (!this.pagina(v, p)) return;
      const L = v.pL, R = v.pR, o = p << RMP_SH;
      a0 = L[i0 - o]; a1 = L[i - o]; a2 = L[i2 - o]; a3 = L[i3 - o];
      b0 = R[i0 - o]; b1 = R[i - o]; b2 = R[i2 - o]; b3 = R[i3 - o];
    } else {
      /* En la frontera entre dos páginas, muestra a muestra. */
      if (!this.una(v, i0)) return; a0 = this.uL; b0 = this.uR;
      if (!this.una(v, i)) return; a1 = this.uL; b1 = this.uR;
      if (!this.una(v, i2)) return; a2 = this.uL; b2 = this.uR;
      if (!this.una(v, i3)) return; a3 = this.uL; b3 = this.uR;
    }
    let c1 = 0.5 * (a2 - a0), c2 = a0 - 2.5 * a1 + 2 * a2 - 0.5 * a3, c3 = 0.5 * (a3 - a0) + 1.5 * (a1 - a2);
    this.yL = ((c3 * f + c2) * f + c1) * f + a1;
    c1 = 0.5 * (b2 - b0); c2 = b0 - 2.5 * b1 + 2 * b2 - 0.5 * b3; c3 = 0.5 * (b3 - b0) + 1.5 * (b1 - b2);
    this.yR = ((c3 * f + c2) * f + c1) * f + b1;
  }
  /* Las páginas de un tramo de la muestra: se tocan o se piden. Con `out`,
     además se apuntan sus claves (lo que una preparación espera). */
  tramo(m, a, b, out) {
    if (a < 0) a = 0;
    if (b > m.len - 1) b = m.len - 1;
    if (b < a) return;
    for (let p = a >> RMP_SH, q = b >> RMP_SH; p <= q; p++) { const k = rmpTocar(m.fid, p); if (out) out.push(k); }
  }
  /* Lo que una voz que suena va a leer en las `tramas` siguientes de salida:
     hacia delante a su velocidad —con margen—, y si está en bucle, el bucle;
     uno de sostenido, también lo que sigue a su final, que es por donde sale
     al soltar la tecla. */
  adelantar(v, tramas, out) {
    const m = v.m, p = this.p;
    const incMax = v.inc0 * Math.pow(2, (v.semi + p.tr + p.fino / 100 + Math.max(0, p.pb) + Math.max(0, p.vib) / 100 + Math.abs(v.xb || 0) * 12 * mpeRangoW(p)) / 12);
    const inc = Math.max(Math.abs(v.incU), out ? incMax : 0) * 1.25 + 0.01;
    const n = Math.ceil(inc * tramas) + 4, u = v.u | 0;
    if (v.dir < 0) this.tramo(m, u - n, u + 3, out);
    else this.tramo(m, u - 2, Math.min(v.E, u + n) + 3, out);
    if (v.lm) {
      const LA = v.LA | 0, LB = Math.ceil(v.LB), XF = Math.ceil(v.XF);
      if (LB - LA + XF <= RMP_BUCLE) this.tramo(m, LA - XF - 3, LB + 3, out);
      else if (u + n > LB) this.tramo(m, LA - XF - 3, LA + (u + n - LB) + 3, out);
      if (v.lm === 2) this.tramo(m, LB - 3, Math.min(v.E, LB + n) + 3, out);
    }
  }
  /* Lo mismo para una zona que todavía no suena: la cuenta de `arrancar`, con
     la transposición más alta que podría tener —la rueda a tope—. */
  zonaHacia(z, key, tramas, out) {
    const m = RMP_ALMACEN.get(z.b);
    if (!m || !m.fid || tramas <= 0) return;
    const p = this.p, ps = z.sr > 0 ? m.sr / z.sr : 1;
    let S = Math.min(m.len - 1, Math.floor(z.s0 * ps));
    let E = z.s1 > 0 ? Math.min(m.len, Math.floor(z.s1 * ps)) : m.len;
    if (E - S < 2) { S = 0; E = m.len; }
    const semi = (key - z.r) * z.kt + z.t + p.tr + p.fino / 100 + Math.max(0, p.pb) + Math.max(0, p.vib) / 100;
    const inc = (m.sr / sampleRate) * Math.pow(2, semi / 12) * 1.25 + 0.01;
    const n = Math.ceil(inc * tramas) + 4;
    this.tramo(m, S - 2, Math.min(E, S + n) + 3, out);
    if (z.lm) {
      const LA = Math.floor(z.la * ps), LB = Math.ceil(z.lb * ps), XF = Math.ceil(z.xf * ps);
      if (S + n >= LA - XF) this.tramo(m, LA - XF - 3, Math.min(LB, LA + n) + 3, out);
      if (z.lm === 2) this.tramo(m, LB - 3, Math.min(E, LB + n) + 3, out);
    }
  }
  /* PREPARAR (fuera de línea): todo lo que puede sonar hasta la trama `hasta`
     —las voces que suenan y las notas y liberaciones que esperan en la cola,
     con todas las zonas que podrían encender—. Contesta cuando está. */
  prep(m) {
    const out = [], ahora = currentFrame, hasta = m.hasta, p = this.p;
    for (const v of this.v) if (v.on && v.dfd) this.adelantar(v, Math.max(0, hasta - ahora), out);
    const teclas = new Map();
    for (const e of this.q) if (e.t === 'on') teclas.set(e.id, e);
    for (const e of this.q) {
      if (e.f >= hasta) continue;
      if (e.t === 'on') {
        const key = Math.max(0, Math.min(127, e.p | 0)), vel = Math.max(1, Math.min(127, e.v | 0));
        for (const z of this.porTecla[key]) if (vel >= z.lv && vel <= z.hv) this.zonaHacia(z, key, hasta - e.f, out);
      } else if (e.t === 'off' && Math.max(0, p.rel) > 0) {
        const nt = this.notas.get(e.id), on = teclas.get(e.id);
        const key = nt ? nt.key : on ? Math.max(0, Math.min(127, on.p | 0)) : -1;
        const vel = nt ? nt.vel : on ? Math.max(1, Math.min(127, on.v | 0)) : 0;
        if (key < 0) continue;
        for (const z of this.relTecla[key]) if (vel >= z.lv && vel <= z.hv) this.zonaHacia(z, key, hasta - e.f, out);
      }
    }
    this.espera = { id: m.id, claves: out, i: 0 };
    RMP_ESPERAN.add(this);
    rmpEnviar();
    this.revisar();
  }
  revisar() {
    const e = this.espera;
    if (!e) return;
    while (e.i < e.claves.length && (RMP_PAGS.has(e.claves[e.i]) || RMP_MAL.has(e.claves[e.i]))) e.i++;
    if (e.i < e.claves.length) return;
    this.espera = null; RMP_ESPERAN.delete(this);
    this.port.postMessage({ t: 'prepOk', id: e.id, tarde: RMP_TARDE });
  }
  /* Lo que el panel enseña de las muestras del disco: cuántas hay, cuánta
     precarga ha llegado, lo que llegó tarde a ESTE instrumento desde que se
     cargó su mapa y lo que no se pudo leer. Sólo se manda si cambia. */
  discoEstado(n) {
    this.discoN += n;
    if (this.discoN < 4096) return;
    this.discoN = 0;
    let dfd = 0, listas = 0, total = 0;
    for (const id of this.ids) {
      const m = RMP_ALMACEN.get(id);
      if (!m || !m.fid) continue;
      dfd++;
      for (let p = 0; p * RMP_PAG < m.cab; p++) { total++; if (RMP_PAGS.has(rmpClave(m.fid, p))) listas++; }
    }
    const firma = dfd + '|' + listas + '|' + total + '|' + this.tardeN + '|' + RMP_MAL.size;
    if (firma === this.discoFirma) return;
    this.discoFirma = firma;
    this.port.postMessage({ t: 'disco', d: [dfd, listas, total, this.tardeN, RMP_MAL.size] });
  }
  evento(e) {
    if (e.t === 'cc') { this.expresion(e.k, e.v); return; }
    if (e.t === 'xn') { mpeVozX(this.v, e); return; }   // la expresión por nota: 'x' es la de canal
    if (e.t === 'off') {
      const nt = this.notas.get(e.id);
      this.notas.delete(e.id);
      for (const v of this.v) {
        if (!v.on || v.id !== e.id || v.os) continue;
        v.gate = false; v.st = 4;
      }
      if (!nt) return;
      const lista = this.relTecla[nt.key];
      if (!lista.length) return;
      const nivel = Math.max(0, this.p.rel) / 100;
      if (!nivel) return;
      const pulsada = Math.max(0, (e.f - nt.f) / sampleRate);
      for (const z of this.elegir(lista, nt.key, nt.vel)) {
        const at = z.rd ? Math.pow(10, -z.rd * pulsada / 20) : 1;
        this.arrancar(z, nt.key, nt.vel, null, at * nivel);
      }
      return;
    }
    const key = Math.max(0, Math.min(127, e.p | 0)), vel = Math.max(1, Math.min(127, e.v | 0));
    /* Las teclas de cambio (keyswitch): eligen la articulación y no suenan. */
    if (this.ks && key >= this.ks.lo && key <= this.ks.hi) {
      this.ksAct = key;
      if (!this.porTecla[key].length) return;
    }
    this.notas.set(e.id, { key, vel, f: e.f });
    for (const z of this.elegir(this.porTecla[key], key, vel)) this.arrancar(z, key, vel, e.id, 0);
  }
  /* Una muestra en una posición física, cúbica de Hermite. */
  leer(A, len, x) {
    if (x < 0 || x > len - 1) return 0;
    const i = x | 0, f = x - i;
    const a1 = A[i], a2 = i + 1 < len ? A[i + 1] : a1;
    const a0 = i > 0 ? A[i - 1] : a1, a3 = i + 2 < len ? A[i + 2] : a2;
    const c1 = 0.5 * (a2 - a0), c2 = a0 - 2.5 * a1 + 2 * a2 - 0.5 * a3, c3 = 0.5 * (a3 - a0) + 1.5 * (a1 - a2);
    return ((c3 * f + c2) * f + c1) * f + a1;
  }
  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    const p = this.p;
    if (ini !== false) this.desl.paso(this.p, cn || n);   // (6t) por celda: ver procCeldas
    for (let c = 0; c < out.length; c++) out[c].fill(0);
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      if (pend.length) {
        this.q = this.q.filter(e => e.f >= f0 + n);
        pend.sort((a, b) => a.f - b.f);
      }
    }
    let qi = 0, vivas = false;
    for (const v of this.v) if (v.on) { vivas = true; break; }
    /* (6t) La celda entera o nada, como Trashpler (su vibrato va por tramos). */
    if (ini !== false) { let nq = false; for (let i = 0; i < this.q.length; i++) if (this.q[i].f < f0 + (cn || n)) { nq = true; break; } this.cViva = vivas || pend.length > 0 || !!this.kill || nq; }
    if (!vivas && !pend.length && !this.kill && !this.cViva) {
      if (this.estVivo) { this.estVivo = false; this.port.postMessage({ t: 'est', z: [] }); }
      this.discoEstado(n);
      return true;
    }
    const OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    const sr = sampleRate, dt = 1 / sr;
    const fMod = Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(p.fMod) || 0));
    const ft = Math.min(Math.round(p.ft) || 0, Math.min(3, FIL_MOD_NT[fMod]) - 1);
    const fDrv = 1 + Math.max(0, Math.min(1, p.fDrv / 100)) * 11;
    /* El filtro global se SALTA si no puede hacer nada, como en Trashpler: así
       un instrumento recién cargado suena como lo hizo quien lo hizo. */
    const sinFiltro = fMod === 0 && ft === 0 && p.cut >= 20000 && !(p.res > 0) && !p.fEnv && !p.fVel && !p.fKey;
    const res01 = Math.max(0, Math.min(1, p.res / 100));
    const faInc = dt / Math.max(0.0005, p.fa);
    const fdCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fd)), frCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fr));
    const fsus = Math.max(0, Math.min(1, p.fs / 100));
    const gOut = Math.pow(10, p.vol / 20);
    const global = p.tr + p.fino / 100;

    for (let i0 = 0; i0 < n; i0 += RMP_CTRL) {
      const m = Math.min(RMP_CTRL, n - i0);
      while (qi < pend.length && pend[qi].f <= f0 + i0 + m - 1) this.evento(pend[qi++]);
      /* El vibrato de la rueda de modulación y la rueda de tono, por tramo. */
      let vib = 0;
      if (p.vib > 0 && this.mod > 0) {
        this.vibPh += Math.max(0.05, p.vibR) * m * dt; if (this.vibPh >= 1) this.vibPh -= Math.floor(this.vibPh);
        vib = Math.sin(6.283185307179586 * this.vibPh) * this.mod * p.vib / 100;
      }
      const vivo = global + this.bend * Math.max(0, p.pb) + vib;
      const gEx = this.expr;
      for (const v of this.v) {
        if (!v.on) continue;
        const sm = v.m, L = sm.L, R = sm.R, len = sm.len, dfd = v.dfd, mono = dfd ? sm.mono : R === L;
        mpeVozTramo(v, m);
        const inc = v.inc0 * Math.pow(2, (v.semi + vivo) / 12) * mpeTonoX(v, p);
        v.incU = inc;
        let usarFiltro = !sinFiltro;
        let res = 0;
        if (usarFiltro) {
          const expo = (p.fEnv / 100) * v.fe * 5 + (p.fKey / 100) * (v.key - 60) / 12 + (p.fVel / 100) * (v.vel / 127 - 1) * 4
            + (v.xss ? mpeCantS(p) * v.xss * 5 : 0);   // el deslizamiento abre el corte, hasta 5 octavas
          const fc = Math.max(20, Math.min(sr * 0.45, p.cut * Math.pow(2, expo)));
          if (fc !== v.fcPrev || fMod !== v.fmPrev) {
            v.fcPrev = fc; v.fmPrev = fMod;
            filCoefs(v.co, Math.tan(Math.PI * fc / sr), fMod);
          }
          res = res01;
        }
        const g0 = v.g * gEx * mpeVozGan(v, p);
        for (let j = 0; j < m; j++) {
          // la envolvente de la zona
          if (v.st === 0) { v.ae += v.aInc; if (v.ae >= 1) { v.ae = 1; v.st = v.hN > 0 ? 1 : 2; v.hC = v.hN; } }
          else if (v.st === 1) { if (--v.hC <= 0) v.st = 2; }
          else if (v.st === 2) v.ae = v.sus + (v.ae - v.sus) * v.dCo;
          else v.ae *= v.rCo;
          if (usarFiltro) {
            if (v.gate) {
              if (v.fSt === 0) { v.fe += faInc; if (v.fe >= 1) { v.fe = 1; v.fSt = 1; } }
              else v.fe = fsus + (v.fe - fsus) * fdCo;
            } else v.fe *= frCo;
          }
          const u = v.u;
          let xL, xR;
          if (dfd) { this.leerD(v, u); xL = this.yL; xR = mono ? xL : this.yR; }
          else { xL = this.leer(L, len, u); xR = mono ? xL : this.leer(R, len, u); }
          const enBucle = v.lm === 1 || (v.lm === 2 && v.gate);
          if (enBucle && v.XF > 1 && v.dir > 0 && u > v.LB - v.XF && u < v.LB) {
            const w = (u - (v.LB - v.XF)) / v.XF, a = Math.cos(w * 1.5707963267948966), b = Math.sin(w * 1.5707963267948966);
            const x2 = u - (v.LB - v.LA);
            let yL, yR = 0;
            if (dfd) { this.leerD(v, x2); yL = this.yL; yR = this.yR; }
            else { yL = this.leer(L, len, x2); if (!mono) yR = this.leer(R, len, x2); }
            xL = xL * a + yL * b;
            xR = mono ? xL : xR * a + yR * b;
          }
          let un = u + inc * v.dir, fin = false;
          if (enBucle) {
            if (!v.z.pp) { if (un >= v.LB) un -= (v.LB - v.LA) * Math.ceil((un - v.LB + 1e-9) / (v.LB - v.LA)); }
            else if (v.dir > 0 && un >= v.LB - 1) { un = 2 * (v.LB - 1) - un; v.dir = -1; }
            else if (v.dir < 0 && un <= v.LA) { un = 2 * v.LA - un; v.dir = 1; }
          } else {
            if (v.dir < 0) { v.dir = 1; un = u + inc; }
            if (un >= v.E - 1) fin = true;
          }
          v.u = un;
          if (v.zf) {
            const gz = v.zg, kk = v.zk, a1 = 1 / (1 + gz * (gz + kk)), a2 = gz * a1, a3 = gz * a2;
            let ic = v.zL, v3 = xL - ic[1], v1 = a1 * ic[0] + a2 * v3, v2 = ic[1] + a2 * ic[0] + a3 * v3;
            ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
            xL = v.zf === 1 ? v2 : v.zf === 2 ? v1 : xL - kk * v1 - v2;
            if (mono && !usarFiltro) xR = xL;
            else {
              ic = v.zR; v3 = xR - ic[1]; v1 = a1 * ic[0] + a2 * v3; v2 = ic[1] + a2 * ic[0] + a3 * v3;
              ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
              xR = v.zf === 1 ? v2 : v.zf === 2 ? v1 : xR - kk * v1 - v2;
            }
          }
          if (usarFiltro) {
            if (fMod === 0) {
              const gg = v.co.g, kk = Math.max(0.07, 1.4142 - res * 1.35);
              const a1 = 1 / (1 + gg * (gg + kk)), a2 = gg * a1, a3 = gg * a2;
              let ic = v.icL, v3 = xL - ic[1], v1 = a1 * ic[0] + a2 * v3, v2 = ic[1] + a2 * ic[0] + a3 * v3;
              ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
              xL = ft === 0 ? v2 : ft === 1 ? v1 : xL - kk * v1 - v2;
              ic = v.icR; v3 = xR - ic[1]; v1 = a1 * ic[0] + a2 * v3; v2 = ic[1] + a2 * ic[0] + a3 * v3;
              ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
              xR = ft === 0 ? v2 : ft === 1 ? v1 : xR - kk * v1 - v2;
            } else {
              xL = filAnalog(v.icL, xL, v.co, res, ft, fDrv, fMod, true);
              xR = filAnalog(v.icR, xR, v.co, res, ft, fDrv, fMod, true);
            }
          }
          let g = v.ae * g0;
          /* Sin bucle, el final de la muestra se funde en 5 ms: una muestra
             recortada a media onda chasquearía. */
          if (!enBucle) {
            const queda = (v.E - 1 - v.u) / inc;
            if (queda < this.killN) g *= Math.max(0, queda) / this.killN;
          }
          if (v.kill) { g *= v.kill / this.killN; if (--v.kill === 0) fin = true; }
          OL[i0 + j] += xL * g * v.gL;
          OR[i0 + j] += xR * g * v.gR;
          if (fin) { v.on = false; v.id = null; v.kill = 0; break; }
        }
        if (v.on && ((v.st === 4 && v.ae < 1e-4) || (v.st === 2 && v.sus === 0 && v.ae < 1e-4))) { v.on = false; v.id = null; v.kill = 0; }
        /* La red de seguridad de todo estado recursivo: un NaN se quedaría a
           vivir en el filtro. Una vez por tramo y por voz. */
        if (v.on && !(isFinite(v.icL[0]) && isFinite(v.icR[0]) && isFinite(v.zL[0]) && isFinite(v.zR[0]))) {
          v.icL.fill(0); v.icR.fill(0); v.zL.fill(0); v.zR.fill(0);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      let l = OL[i] * gOut, r = OR === OL ? l : OR[i] * gOut;
      if (this.kill > 0) {
        const k = this.kill / this.killN; l *= k; r *= k;
        if (--this.kill === 0) { for (const v of this.v) { v.on = false; v.id = null; v.kill = 0; v.ae = 0; } l = 0; r = 0; }
      }
      OL[i] = l; if (OR !== OL) OR[i] = r;
    }
    /* Del disco: cada voz pide lo del segundo siguiente, y lo que llegó tarde
       en este bloque se cuenta una vez por voz. */
    for (const v of this.v) {
      if (v.tarde) { RMP_TARDE++; this.tardeN++; v.tarde = false; }
      if (v.on && v.dfd) this.adelantar(v, RMP_ADELANTE * sr, null);
    }
    rmpEnviar();
    // qué zonas suenan, para el visor
    this.estN += n;
    if (this.estN >= 2048) {
      this.estN = 0;
      const z = [];
      for (const v of this.v) if (v.on && !v.kill && v.z) z.push(v.z.i);
      if (z.length || this.estVivo) { this.port.postMessage({ t: 'est', z }); this.estVivo = z.length > 0; }
    }
    this.discoEstado(n);
    return true;
  }
}
registerProcessor('romplakt-proc', RomplaktProcessor);

