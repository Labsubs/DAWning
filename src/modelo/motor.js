/* ============================ MOTOR ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lzNuevo, lzInicioCompas, lzCuantizar, lzPrimera, lzAvance, lzFin, lzSgSanear, lzGrupos, lzSgCuando, lzSgElegir, lzSgDestino, lzSgDurTexto, lzSgDurLeer, lzArrSuena, lzDoblar, lzTipo, lzClips, lzTempoEscena, lzTempoTexto, zipWrite, zipIndice, zipRead, pcmWrite, writeExtended });
Object.defineProperties(globalThis, { LZ_CUANT: { get: () => LZ_CUANT, enumerable: true, configurable: true }, LZ_ESCENAS: { get: () => LZ_ESCENAS, enumerable: true, configurable: true }, LZ_MODOS: { get: () => LZ_MODOS, enumerable: true, configurable: true }, LZ_VELS: { get: () => LZ_VELS, enumerable: true, configurable: true }, lzModo: { get: () => lzModo, enumerable: true, configurable: true }, lzLegato: { get: () => lzLegato, enumerable: true, configurable: true }, lzCuantClip: { get: () => lzCuantClip, enumerable: true, configurable: true }, lzVelClip: { get: () => lzVelClip, enumerable: true, configurable: true }, lzDesde: { get: () => lzDesde, enumerable: true, configurable: true }, LZ_SG: { get: () => LZ_SG, enumerable: true, configurable: true }, LZ_SG_ESC: { get: () => LZ_SG_ESC, enumerable: true, configurable: true }, LZ_SG_SUELTA: { get: () => LZ_SG_SUELTA, enumerable: true, configurable: true }, lzSgClip: { get: () => lzSgClip, enumerable: true, configurable: true }, lzSgEscena: { get: () => lzSgEscena, enumerable: true, configurable: true }, lzSuelta: { get: () => lzSuelta, enumerable: true, configurable: true }, LZ_TEMPO_MIN: { get: () => LZ_TEMPO_MIN, enumerable: true, configurable: true }, LZ_TEMPO_MAX: { get: () => LZ_TEMPO_MAX, enumerable: true, configurable: true }, Engine: { get: () => Engine, enumerable: true, configurable: true }, CRC_T: { get: () => CRC_T, enumerable: true, configurable: true }, crc32: { get: () => crc32, set: v => { crc32 = v; }, enumerable: true, configurable: true } });
/* ============================================================================
   LANZADOR · el modelo y las cuentas del motor
   La tercera vista, entre el Arreglo y el Mezclador, pedida por Lord Labsubs
   el 9-oct-2026: la vista Session de Ableton Live. Una matriz de clips —una
   COLUMNA por pista, una FILA por escena— que se lanzan cuantizados al
   compás, y a la derecha el botón que lanza la fila entera.

   EL PROYECTO guarda dos cosas y nada más:
     · `P.lanz = { escenas: [{id, name}], cuant }` — las filas y la
       cuantización de lanzamiento (`LZ_CUANT`, de fábrica un compás);
     · `t.slots` — los clips del Lanzador de cada pista, uno por escena o
       `null`. Son clips como los del arreglo, con `start` 0 y su bucle en
       `loop`/`loopA`/`loopLen`: el editor de audio y el piano roll los
       abren sin saber de dónde vienen (`selClip` los busca también aquí).
   Lo que SUENA no se guarda: es estado del motor (`Engine.lz`), como el
   cabezal.

   LAS DOS COORDENADAS DEL MOTOR. El arreglo trabaja en pulsos de PROYECTO,
   que dan la vuelta con el bucle; el Lanzador, en pulsos SIN DOBLAR —`u` =
   `startBeat` + el pulso lineal—, que es el reloj que sigue corriendo
   aunque el arreglo vuelva atrás: un clip lanzado no vuelve a empezar porque
   el bucle del arreglo dé la vuelta. Dentro de un segmento de planificación
   las dos se diferencian en una constante (`D`), así que pasar de una a otra
   es sumar. `reanclar()` mueve el origen de `u`, y por eso corre con él todo
   lo que el Lanzador tiene apuntado (`lzCorrer`).

   QUIÉN SUENA EN UNA PISTA. Lanzar un clip en una pista que tiene clips en
   el arreglo la pasa al Lanzador desde el instante del lanzamiento: el
   arreglo de esa pista calla (`bloq`, los tramos de pulsos en que no suena)
   hasta pulsar VOLVER AL ARREGLO, aunque el clip se pare —como en Ableton—.
   ========================================================================== */
/* La cuantización de lanzamiento: lo que espera un clip para entrar. Los
   compases cuentan desde el compás 1 del proyecto, por el mapa de compases;
   las figuras, en la rejilla de su compás —una corchea son d/8 pulsos—. */
const LZ_CUANT = [
  ['no', 'Ninguna'], ['8c', '8 compases'], ['4c', '4 compases'], ['2c', '2 compases'], ['1c', '1 compás'],
  ['1/2', '1/2'], ['1/4', '1/4'], ['1/8', '1/8'], ['1/16', '1/16'], ['1/32', '1/32']
];
const LZ_ESCENAS = 8;                       // las filas de un proyecto nuevo
function lzNuevo() {
  const escenas = [];
  for (let i = 0; i < LZ_ESCENAS; i++) escenas.push({ id: uid('e'), name: String(i + 1) });
  return { escenas, cuant: '1c' };
}
/* El pulso en que empieza el compás `k` (contado desde 0), por el mapa. */
function lzInicioCompas(k) {
  const cs = (P.compases && P.compases.length) ? P.compases : [{ b: 0, n: P.sigN || 4, d: P.sigD || 4 }];
  let bar = 0;
  for (let i = 0; i < cs.length; i++) {
    const sig = cs[i + 1];
    const enEste = sig ? Math.round((sig.b - cs[i].b) / cs[i].n) : Infinity;
    if (k < bar + enEste) return cs[i].b + (k - bar) * cs[i].n;
    bar += enEste;
  }
  return 0;
}
/* El primer punto de la rejilla de lanzamiento en `u` o después. */
function lzCuantizar(u, cod) {
  if (!cod || cod === 'no') return u;
  const eps = 1e-6, x = Math.max(0, u);
  const bc = barraEn(x);
  if (/c$/.test(cod)) {
    const N = parseInt(cod, 10) || 1;
    let k = bc.bar + (bc.pulso > eps ? 1 : 0);
    k = Math.ceil(k / N - 1e-9) * N;
    return lzInicioCompas(k);
  }
  const fig = parseInt(cod.split('/')[1], 10) || 4;
  const paso = bc.d / fig;                       // pulsos de una figura en este compás
  return bc.b0 + Math.ceil((x - bc.b0) / paso - eps) * paso;
}
/* Lo que dura la primera vuelta de un clip del Lanzador —la entrada y el
   bucle— y cada vuelta después. Sin bucle, suena una vez. */
function lzPrimera(c) { return bucPrimero(c); }
/* Por dónde va, de 0 a 1, para el aro del hueco: la parte del contenido que
   suena —desde el inicio, o desde el bucle si se arranca dentro— hasta el
   final del bucle. Con el inicio a 0, lo que daba antes `lzDoblar / F`. */
function lzAvance(c, d) {
  if (!bucEn(c)) return d / Math.max(1e-6, c.len);
  const A = bucA(c), o = Math.min(A, bucIni(c));
  return (bucMap(c, d) - o) / Math.max(1e-6, A + c.loopLen - o);
}
/* El tramo de pulsos sin doblar en que un clip lanzado deja de sonar: cuando
   lo paran o, sin bucle, cuando se acaba. */
function lzFin(r) { return Math.min(r.uS, bucEn(r.cl) ? Infinity : r.u0 + r.cl.len); }
/* LOS MODOS DE LANZAMIENTO (23-nov-2026), como en Ableton Live, por clip en
   `c.lzm` —que falta del todo con lo de fábrica, así que un proyecto de antes
   suena igual—:
   · `modo`: 'disparo' (lo de fábrica: pulsar lanza, soltar no hace nada),
     'puerta' (suena mientras se mantiene: soltar lo para), 'alternar' (pulsar
     con el clip sonando lo para; si ya va a pararse, lo vuelve a lanzar) y 'repetir' (mantenido, se vuelve a lanzar
     en cada punto de su cuantización; soltar lo para). Lo que es soltar lo
     sabe la interfaz (`lzSoltarHueco`); un clic de teclado no suelta, así
     que ahí Puerta y Repetir disparan.
   · `legato`: entra por donde iba el clip que sonaba en la pista —la misma
     distancia desde su lanzamiento—, en vez de por su principio. El
     lanzamiento se apunta como si hubiera empezado antes (`u0`), y `uD` dice
     desde cuándo suena de verdad: lo de antes no se planifica.
   · `q`: su cuantización de lanzamiento, un código de LZ_CUANT; sin ella, la
     del Lanzador. Vale al lanzarlo solo o con su escena.
   · `vel`: cuánto baja el nivel con la velocidad del golpe, de 0 (nada) a 1:
     nivel = 1 − vel·(1 − velocidad). Un clic de ratón es velocidad 1; los
     pads del Launchpad y del Push mandan la suya. En audio va a la ganancia
     del clip; en MIDI, a la velocidad de cada nota. */
const LZ_MODOS = [['disparo', 'Disparo'], ['puerta', 'Puerta'], ['alternar', 'Alternar'], ['repetir', 'Repetir']];
const LZ_VELS = [0, 0.25, 0.5, 0.75, 1];
const lzModo = c => (c && c.lzm && LZ_MODOS.some(m => m[0] === c.lzm.modo)) ? c.lzm.modo : 'disparo';
const lzLegato = c => !!(c && c.lzm && c.lzm.legato);
const lzCuantClip = c => (c && c.lzm && LZ_CUANT.some(x => x[0] === c.lzm.q)) ? c.lzm.q : null;
const lzVelClip = c => (c && c.lzm && +c.lzm.vel > 0) ? Math.min(1, +c.lzm.vel) : 0;
/* Desde cuándo suena un lanzamiento: con legato, después de su `u0`. */
const lzDesde = r => r.uD != null ? r.uD : r.u0;
/* LAS ACCIONES DE SEGUIMIENTO (8-dic-2026). Pedidas por Lord Labsubs: «las
   de Live y las de Bitwig, si fueran distintas». Lo que hace un clip —o una
   escena— cuando lleva un rato sonando: lanzar otro, pararse, volver al
   arreglo… Van las de los dos:
   · de Live, dos acciones A y B con su probabilidad, el tiempo «enlazado» al
     clip (N vueltas) o fijo, Saltar a un hueco, los grupos —clips seguidos
     sin hueco vacío en medio—, las de las escenas y el botón que las apaga
     todas;
   · de Bitwig, Volver al anterior (el clip que sonaba antes), Volver al
     arreglo (sólo esa pista), Siguiente/Anterior que paran en el borde en vez
     de dar la vuelta, el ámbito de toda la pista, Primero/Cualquiera del
     grupo siguiente, del anterior o de otro, y qué hace soltar un clip en
     Puerta o Repetir (`lzm.suelta`: parar, seguir, volver al anterior o la
     acción de seguimiento).
   El clip la lleva en `c.lzm.sg` y la escena en `escena.sg`:
     { on, a, b, pa, pb, ja, jb, t, enl, n, amb, vuelta }
   `a`/`b` son códigos de LZ_SG; `pa`/`pb`, de 0 a 100 —sale A con
   pa/(pa+pb)—; `ja`/`jb`, el hueco o la escena de Saltar a, desde 1. Con
   `enl` salta al acabar `n` vueltas del clip —sin bucle, al acabar—; si no,
   a los `t` pulsos de empezar a sonar. Con legato cuenta desde que entra de
   verdad (`lzDesde`) y no desde su `u0`: si no, una cadena legato saltaría
   otra vez en el mismo instante. `amb`: 'grupo' o 'pista'; `vuelta` false,
   Siguiente y Anterior paran en el borde. La escena sólo usa `t`, como en
   Live (no tiene enlazado), y sus acciones recorren todas las escenas.
   Lo decide `Engine.lzSgTic`, unas décimas por delante (`lzSgReloj`), como
   Repetir; el destino entra en ese punto, o en el de su cuantización si
   tiene una propia. Cada lanzamiento hace su acción UNA vez (`r.sgHecho`). */
const LZ_SG = [
  ['no', 'Ninguna'], ['parar', 'Parar'], ['otra', 'Otra vez'],
  ['sig', 'Siguiente'], ['ant', 'Anterior'], ['pri', 'Primero'], ['ult', 'Último'],
  ['cual', 'Cualquiera'], ['otro', 'Otro'], ['salto', 'Saltar a…'],
  ['volver', 'Volver al anterior'], ['arreglo', 'Volver al arreglo'],
  ['gsig', 'Primero del grupo siguiente'], ['gsigc', 'Cualquiera del grupo siguiente'],
  ['gant', 'Primero del grupo anterior'], ['gantc', 'Cualquiera del grupo anterior'],
  ['gotro', 'Primero de otro grupo'], ['gotroc', 'Cualquiera de otro grupo']
];
const LZ_SG_ESC = ['no', 'parar', 'otra', 'sig', 'ant', 'pri', 'ult', 'cual', 'otro', 'salto'];
const LZ_SG_SUELTA = [['parar', 'Parar'], ['seguir', 'Seguir sonando'], ['volver', 'Volver al anterior'], ['accion', 'Acción de seguimiento']];
function lzSgSanear(o, esc) {
  if (!o || typeof o !== 'object') return null;
  const vale = k => LZ_SG.some(x => x[0] === k) && (!esc || LZ_SG_ESC.includes(k));
  const pct = (v, d) => v != null && v !== '' && isFinite(+v) ? Math.round(Math.min(100, Math.max(0, +v))) : d;
  const x = {
    on: o.on !== false, a: vale(o.a) ? o.a : 'sig', b: vale(o.b) ? o.b : 'no', pa: pct(o.pa, 100), pb: pct(o.pb, 0),
    ja: Math.max(1, Math.round(+o.ja) || 1), jb: Math.max(1, Math.round(+o.jb) || 1),
    t: isFinite(+o.t) && +o.t > 0 ? Math.min(4096, +o.t) : (esc ? 16 : 4)
  };
  if (!esc) {
    x.enl = o.enl !== false; x.n = Math.max(1, Math.min(999, Math.round(+o.n) || 1));
    x.amb = o.amb === 'pista' ? 'pista' : 'grupo'; x.vuelta = o.vuelta !== false;
  }
  return x;
}
const lzSgClip = c => (c && c.lzm && c.lzm.sg && c.lzm.sg.on !== false) ? lzSgSanear(c.lzm.sg) : null;
const lzSgEscena = e => (e && e.sg && e.sg.on !== false) ? lzSgSanear(e.sg, true) : null;
const lzSuelta = c => (c && c.lzm && LZ_SG_SUELTA.some(x => x[0] === c.lzm.suelta)) ? c.lzm.suelta : 'parar';
/* Los GRUPOS de una pista: tramos de huecos seguidos con clip. */
function lzGrupos(t) {
  const out = []; let g = null;
  (t.slots || []).forEach((c, i) => { if (c) { if (!g) out.push(g = []); g.push(i); } else g = null; });
  return out;
}
/* Cuándo salta, en pulsos sin doblar, el seguimiento de un lanzamiento. */
function lzSgCuando(r, sg) {
  const c = r.cl, desde = lzDesde(r);
  if (!sg.enl) return desde + sg.t;
  if (!bucEn(c)) return r.u0 + c.len;
  const L = Math.max(1e-6, c.loopLen);
  let T = r.u0 + bucPrimero(c);
  if (T <= desde + 1e-6) T += Math.ceil((desde + 1e-6 - T) / L) * L;   // con legato: la primera vuelta que acaba después de entrar
  return T + (sg.n - 1) * L;
}
/* A o B, por sus probabilidades; null si sale Ninguna o las dos son 0. */
function lzSgElegir(sg, rnd) {
  const s = sg.pa + sg.pb; if (s <= 0) return null;
  const A = (rnd || Math.random)() * s < sg.pa;
  const acc = A ? sg.a : sg.b;
  return acc === 'no' ? null : { acc, j: A ? sg.ja : sg.jb };
}
/* Adónde va: {o:'lanzar', s, otra} · {o:'parar'} · {o:'arreglo'}, o null.
   `huecos`, los índices con algo —los clips de la pista, o todas las
   escenas—, y `grupos`, sus tramos. */
function lzSgDestino(acc, j, s, huecos, grupos, sg, ant, rnd) {
  rnd = rnd || Math.random;
  const azar = a => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  const L = x => x == null ? { o: 'parar' } : { o: 'lanzar', s: x };
  const gi = grupos.findIndex(g => g.includes(s));
  const zona = sg.amb === 'pista' ? huecos : (grupos[gi] || [s]);
  const k = Math.max(0, zona.indexOf(s)), vuelta = sg.vuelta !== false;
  switch (acc) {
    case 'parar': return { o: 'parar' };
    case 'otra': return { o: 'lanzar', s, otra: 1 };
    case 'sig': return L(k + 1 < zona.length ? zona[k + 1] : (vuelta ? zona[0] : null));
    case 'ant': return L(k > 0 ? zona[k - 1] : (vuelta ? zona[zona.length - 1] : null));
    case 'pri': return L(zona[0]);
    case 'ult': return L(zona[zona.length - 1]);
    case 'cual': return L(azar(zona));
    case 'otro': { const o = zona.filter(i => i !== s); return L(o.length ? azar(o) : s); }
    case 'salto': return L(huecos.includes(j - 1) ? j - 1 : null);
    case 'volver': return L(ant != null && huecos.includes(ant) ? ant : null);
    case 'arreglo': return { o: 'arreglo' };
    case 'gsig': case 'gsigc': { const g = grupos[gi + 1]; return g ? L(acc === 'gsig' ? g[0] : azar(g)) : { o: 'parar' }; }
    case 'gant': case 'gantc': { const g = grupos[gi - 1] || grupos[gi] || [s]; return L(acc === 'gant' ? g[0] : azar(g)); }
    case 'gotro': case 'gotroc': {
      const os = grupos.filter((_, i) => i !== gi), g = os.length ? azar(os) : (grupos[gi] || [s]);
      return L(acc === 'gotro' ? g[0] : azar(g));
    }
  }
  return null;
}
/* La duración de un tiempo fijo, en compases.pulsos.semicorcheas desde 0:
   «1.0.0» es un compás. */
function lzSgDurTexto(b, n) {
  b = Math.max(0, b) + 1e-7;
  const k = Math.floor(b / n), r = b - k * n, p = Math.floor(r), q = Math.floor((r - p) * 4);
  return k + '.' + p + '.' + q;
}
function lzSgDurLeer(x, n) {
  const m = String(x == null ? '' : x).trim().replace(/[,:\s]+/g, '.').match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  if (!m) return null;
  const v = (+m[1]) * n + (+(m[2] || 0)) + (+(m[3] || 0)) * 0.25;
  return v > 0 ? v : null;
}
/* Los tramos LIBRES —en que suena el arreglo— que tocan [uA, uB). Devuelve
   `{lo, hi}` con sus bordes de verdad, no recortados al segmento: un clip de
   audio del arreglo se encola entero y tiene que saber hasta dónde. */
function lzLibres(st, uA, uB) {
  const out = [];
  let lo = -Infinity;
  const bl = st.bloq.slice().sort((x, y) => x[0] - y[0]);
  for (const [a, b] of bl) {
    if (a > lo && a > uA && lo < uB) out.push({ lo, hi: a });
    lo = Math.max(lo, b);
  }
  if (lo < uB) out.push({ lo, hi: Infinity });
  return out.filter(w => w.hi > uA && w.lo < uB && w.hi > w.lo);
}
function lzArrSuena(st, u) { return !st.bloq.some(([a, b]) => u >= a - 1e-9 && u < b - 1e-9); }
/* La posición dentro de un clip del Lanzador, doblada a su primera vuelta:
   lo que el editor de audio y el piano roll enseñan con su cabezal. */
function lzDoblar(c, d) {
  if (!bucEn(c)) return d;
  /* Con el inicio dentro del bucle, lo que va del bucle al inicio no está en
     la primera vuelta: se dobla a la segunda, que sigue cabiendo en el clip. */
  const A = bucA(c), I = bucIni(c), F = bucPrimero(c);
  if (d < F) return d;
  const k = A + ((d - F) % c.loopLen);             // pulso del CONTENIDO
  return k >= I - 1e-9 ? k - I : F + (k - A);
}
/* Las pistas que tienen columna en el Lanzador, y de qué clase son sus clips. */
function lzTipo(t) { return t.type === 'midi' ? 'midi' : clipsDeAudio(t) ? 'audio' : null; }
/* Todos los clips del Lanzador de una pista, sin huecos. */
function lzClips(t) { return (t.slots || []).filter(Boolean); }
/* EL TEMPO DE UNA ESCENA (8-nov-2026): `escena.bpm`, en pulsos por minuto
   como el campo de tempo, o nada —la escena no cambia el tempo—. Lo aplica el
   transporte al lanzarla, en el mismo punto que sus clips (`Engine.lzEscena`),
   y desde ahí manda sobre el mapa hasta VOLVER AL ARREGLO. */
const LZ_TEMPO_MIN = 20, LZ_TEMPO_MAX = 300;   // los del campo de tempo
function lzTempoEscena(e) {
  const v = e && e.bpm != null && e.bpm !== '' ? +e.bpm : NaN;
  return isFinite(v) && v >= LZ_TEMPO_MIN && v <= LZ_TEMPO_MAX ? v : null;
}
function lzTempoTexto(e) {
  const v = lzTempoEscena(e);
  return v == null ? '' : (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));
}
class Engine {
  constructor(ctx, project, opts = {}) {
    this.ctx = ctx; this.P = project; this.offline = !!opts.offline;
    this.nodes = new Map();     // trackId → handles
    this.bufs = new Map();      // bufId → AudioBuffer
    this.playing = false;
    this.t0 = 0; this.startBeat = 0; this.schedLB = 0; this.sAncla = 0;
    this.activeNotes = [];
    this.scheduled = new Set();
    this.pass = 0;   // se incrementa al arrancar y en cada vuelta del bucle
    /* La compensación de latencia: el resultado de `calcularPDC` y los
       retardos que gobierna. `_pdcListo` es falso mientras se reconstruye:
       en ese rato los `set()` de los dispositivos no recalculan nada. */
    this.pdc = null; this._pdcNodos = []; this._pdcListo = false;
    /* El Lanzador: lo que suena de cada pista, las vueltas de audio ya
       encoladas, una versión que sube con cada cambio —la mira la vista para
       repintar sus estados— y el contador de lanzamientos. */
    this.lz = new Map(); this.lzEnc = new Set(); this.lzVer = 0; this.lzGen = 0; this.lzGrab = null;
    this.lzEscSg = null;        // la escena lanzada, para su acción de seguimiento
    /* Los cambios de tempo de las escenas lanzadas (ver `tablaVigente`). */
    this.lzTempos = [];
  }

  bpm() {
    const o = this.lzTempos.length ? this.lzTempoEn(this.lzU()) : null;
    return o != null ? o : tempoEn(this.playing ? this.position() : (this.startBeat || 0));
  }
  /* Los dispositivos que se sincronizan al tempo —los retardos de Dalai y
     Dublay, los LFO de Gristleler, Apan, Desphas y Flangelico— lo reciben con
     `retune()`, que lee el tempo del cabezal. Hasta el 3-oct-2026 sólo se les
     llamaba al cambiar el tempo a mano: con un mapa de tempo, al cruzar un
     escalón o una rampa sonando seguían con el tempo con el que se arrancó, y
     una corchea con puntillo dejaba de serlo. Ahora lo hace el tic del
     planificador —y la exportación, en sus paradas— en cuanto el tempo del
     cabezal se mueve. */
  retempo() {
    /* Cuando entra o se va el tempo de una escena, también los instrumentos. */
    const ov = this.lzTempos.length ? this.lzTempoVivo() : null;
    if (ov !== this._lzTempoUlt) { this._lzTempoUlt = ov; this.pushTempo(); }
    const bpm = this.bpm();
    if (this._bpmRetune != null && Math.abs(bpm - this._bpmRetune) < 1e-3) return;
    this._bpmRetune = bpm;
    (this.masterDevs || []).forEach(d => d.retune && d.retune());
    this.nodes.forEach(h => h.devs.forEach(d => d.retune && d.retune()));
  }
  /* Duración real de un tramo de pulsos, siguiendo el mapa. b2s/s2b siguen
     existiendo para lo local —una envolvente, un release— donde el tempo del
     instante es lo correcto. */
  durEntre(a, b) { return tempoB2S(b) - tempoB2S(a); }
  pushTempo() {
    const o = this.lzTempos.length ? this.lzTempoVivo() : null, v = o != null ? o : this.P.bpm;
    this.nodes.forEach(h => { if (h.inst && h.inst.set) h.inst.set('bpm', v); });
  }

  /* ---------------------------------------------------------------------------
     EL ANCLA DEL TRANSPORTE · lo único que cruza al hilo de audio
     «El pulso de proyecto `b` cae en el instante `t` del contexto, y allí un
     pulso dura `spb` segundos.» Tres números, y con ellos un worklet calcula su
     posición con SU PROPIO reloj de muestras: dentro de un worklet,
     `(currentFrame + i) / sampleRate` es el mismo reloj que `ctx.currentTime`,
     así que la cuenta sale exacta muestra a muestra y no depende de cuándo
     llegó el mensaje. El ancla no marca el ritmo: lo CORRIGE.
     Por eso `b` es el pulso de PROYECTO y no el lineal: es el que da la vuelta
     con el bucle, que es lo que el usuario ve y oye. Cada refresco reajusta lo
     que la vuelta se haya llevado por delante.
     ------------------------------------------------------------------------- */
  anclaTransporte() {
    const lb = Math.max(0, this.linearBeat()), b = this.mapBeat(lb), bs = barraEn(b);
    const sig = ((this.P && this.P.compases) || []).find(c => c.b > b + 1e-9);
    return { b, t: this.ctxTimeOf(lb),
      spb: 60 / Math.max(5, this.bpm()), on: !!this.playing,
      // el groove del proyecto: el retraso del paso impar y el paso, en pulsos
      gd: grooveDesv(this.P), gp: groovePaso(this.P && this.P.groove),
      /* La rejilla de compás: dónde empieza el tramo de compás en que cae el
         pulso y cuántos pulsos mide un compás en él —las rayas son `cb + k·bpb`—,
         y el tramo siguiente, si lo hay: un ancla tomada un pelo antes de un
         cambio de compás tiene que saber que viene. */
      cb: bs.b0, bpb: bs.n,
      cb2: sig ? sig.b : null, bpb2: sig ? sig.n : null };
  }
  /* Se reparte a quien lo pida: un dispositivo lo pide declarando `transporte`
     en lo que devuelve su `build()`, igual que `retune` declara que le interesa
     el tempo. Quien no lo declare no se entera de que esto existe. */
  pushTransporte(a) {
    a = a || this.anclaTransporte();
    /* Cada dispositivo recibe el ancla corrida lo que tarda en llegarle el
       contenido (`_pdcOff`, ver PDC): un dispositivo que va detrás de un Limitor
       procesa el pulso b 5 ms después de que el pulso b empiece, y un repetidor
       que corta por pulsos cortaría 5 ms antes de tiempo. */
    const dar = d => {
      if (!d || !d.transporte) return;
      try { d.transporte(d._pdcOff ? Object.assign({}, a, { t: a.t + d._pdcOff }) : a); } catch (e) { globalThis.calla?.(e) }
    };
    if (this.masterDevs) this.masterDevs.forEach(dar);
    /* Y el instrumento, que va el primero de su pista y no lleva desplazamiento. */
    this.nodes.forEach(h => { dar(h.inst); h.devs.forEach(dar); });
  }
  b2s(b) { return b * 60 / this.bpm(); }
  s2b(s) { return s * this.bpm() / 60; }

  async init() {
    const ctx = this.ctx;
    await loadWorklet(ctx);
    /* Antes del primer grafo: la latencia de Saturn hay que saberla para
       construirlo y para compensarlo. */
    await medirLatWS(ctx.sampleRate);
    /* (26-dic-2026) la entrada del máster, sus efectos y el metrónomo, en una
       unidad suya que el motor nativo calcula por delante (reparto.js, EL
       MÁSTER, POR DELANTE); el paneo, el fader y los medidores, con la
       salida (`#salida`), al momento */
    if (ctx.__nativo) ctx._pista = '#maestro';
    this.masterIn = ctx.createGain();
    if (ctx.__nativo) ctx._pista = '#salida';
    this.bit = nuevoWorklet(ctx, 'bit-proc', { outputChannelCount: [2] });
    this.masterPan = ctx.createStereoPanner();
    this.masterPanLey = ctx.createGain(); this.masterPanLey.gain.value = 1;
    this.masterGain = ctx.createGain();
    this.masterIn.connect(this.masterPan).connect(this.masterPanLey).connect(this.bit).connect(this.masterGain);
    /* DUSKING · LA ESCUCHA: entre el máster y los altavoces, los cuatro
       botones y la cadena que no se publica. */
    if (DUSK && !this.offline) OIR.montar(this);
    this.abrirSalidas();
    if (!this.offline) {
      // el máster tenía el mismo problema: medía la suma mono, no L y R
      this.masterPico = engancharPico(ctx, this.masterGain);
      if (!this.masterPico) {
        this.masterSpl = ctx.createChannelSplitter(2);
        this.masterAnL = ctx.createAnalyser(); this.masterAnR = ctx.createAnalyser();
        this.masterAnL.fftSize = 1024; this.masterAnR.fftSize = 1024;
        this.masterAnL.smoothingTimeConstant = 0; this.masterAnR.smoothingTimeConstant = 0;
        this.masterGain.connect(this.masterSpl);
        this.masterSpl.connect(this.masterAnL, 0); this.masterSpl.connect(this.masterAnR, 1);
      }
      // se conserva el analizador mono para el osciloscopio y el diagnóstico
      this.masterAn = ctx.createAnalyser(); this.masterAn.fftSize = 1024;
      this.masterGain.connect(this.masterAn);
    }
    if (ctx.__nativo) ctx._pista = null;
    this.rebuild();
  }

  /* ==========================================================================
     Salidas independientes
     Espejo exacto de lo que ya hacía la entrada. Allí se abre un MediaStream al
     máximo de canales y un ChannelSplitter reparte cada canal a la pista que lo
     pida; aquí se declara la salida al máximo de canales que ofrezca el
     dispositivo y un ChannelMerger recoge cada bus en el par que le toque.

     La clave es que AudioDestinationNode.maxChannelCount ya dice cuántas salidas
     discretas tiene la interfaz seleccionada, y con channelInterpretation
     'discrete' el navegador NO mezcla ni reparte: lo que entra por el canal 5
     sale por el 5. No hace falta montar nada en paralelo ni un dispositivo
     agregado, igual que no hacía falta para las entradas.

     Al renderizar fuera de línea el contexto es estéreo, así que todo vuelve al
     máster: una exportación tiene que sonar como la mezcla, no perder por el
     camino las pistas con salida directa.
     ======================================================================== */
  abrirSalidas() {
    const ctx = this.ctx, dst = ctx.destination;
    this.maxCanales = dst.maxChannelCount || 0;     // lo que declara el dispositivo
    this.motivoSalidas = null;                      // por qué se ha quedado corto
    this.nOut = Math.max(2, dst.maxChannelCount || 2);
    this.nPares = Math.max(1, this.nOut >> 1);
    if (this.nOut > 2) {
      try {
        if (!this.offline) dst.channelCount = this.nOut;
        dst.channelCountMode = 'explicit';
        dst.channelInterpretation = 'discrete';
      } catch (e) {
        /* Se tragaba el motivo, igual que hacía la entrada: la interfaz caía a
           estéreo sin que nadie pudiera saber si era el dispositivo, el
           navegador o un límite del contexto. */
        this.motivoSalidas = (e && (e.name + ': ' + e.message)) || 'error desconocido';
        this.nOut = 2; this.nPares = 1;
      }
    } else if (this.maxCanales <= 2) {
      this.motivoSalidas = 'el dispositivo de salida del contexto declara '
        + (this.maxCanales || '?') + ' canal(es)';
    }
    if (this.nOut > 2) {
      this.outBus = ctx.createChannelMerger(this.nOut);
      this.outBus.connect(dst);
    } else {
      this.outBus = null;                      // estéreo simple: se va directo
    }
    // bus de escucha previa, alimentado pre-fader por las pistas en cue
    this.cueBus = ctx.createGain();
    this.cueGain = ctx.createGain();
    this.cueBus.connect(this.cueGain);
    /* Bus del metrónomo, con su propio fader. El clic iba directo a
       `ctx.destination`: no se podía nivelar respecto a la mezcla, no aparecía
       en el medidor del máster y se saltaba cualquier proceso. Ahora tiene su
       bus, como el volumen de previsualización de Live, y se enruta con el
       resto en enrutarSalidas(). */
    if (ctx.__nativo) ctx._pista = '#maestro';           // con el máster (ver init)
    this.clickBus = ctx.createGain();
    this.clickGain = ctx.createGain();
    if (ctx.__nativo) ctx._pista = '#salida';
    this.clickBus.connect(this.clickGain);
    this.clickPorMaster = true;
    this.enrutarSalidas();
  }
  /* Conecta un nodo al par de salidas `par` (0 = canales 1/2).
     El ChannelSplitter interpreta sus entradas como 'discrete', así que una
     fuente mono le llegaría solo por el canal izquierdo y el derecho saldría
     mudo. Por eso pasa antes por una ganancia declarada explícitamente estéreo
     en modo 'speakers': lo mono se duplica a los dos lados y lo estéreo pasa
     tal cual. Sin esto, una pista mono en una salida directa solo sonaba por el
     canal impar del par. */
  aPar(node, par) {
    const ctx = this.ctx;
    if (!this.outBus || par == null) { node.connect(ctx.destination); return null; }
    const p = clamp(par | 0, 0, this.nPares - 1);
    const norm = ctx.createGain();
    norm.channelCount = 2; norm.channelCountMode = 'explicit'; norm.channelInterpretation = 'speakers';
    node.connect(norm);
    const sp = ctx.createChannelSplitter(2);
    norm.connect(sp);
    sp.connect(this.outBus, 0, p * 2);
    sp.connect(this.outBus, 1, p * 2 + 1);
    sp._norm = norm;                 // para poder desconectar los dos
    return sp;
  }
  soltarPar(sp) {
    if (!sp) return;
    try { sp.disconnect(); } catch (e) { globalThis.calla?.(e) }
    if (sp._norm) { try { sp._norm.disconnect(); } catch (e) { globalThis.calla?.(e) } }
  }
  /* (Re)conecta máster y cue a sus pares. Se llama al abrir, al cambiar de
     dispositivo de salida y cada vez que el usuario reasigna un par. */
  enrutarSalidas() {
    const O = (this.P && this.P.outs) || { master: 0, cue: 1, cueVol: 0 };
    try { this.masterGain.disconnect(); } catch (e) { globalThis.calla?.(e) }
    try { this.cueGain.disconnect(); } catch (e) { globalThis.calla?.(e) }
    this.soltarPar(this.spMaster);
    this.soltarPar(this.spCue);
    if (this.oir) { this.spMaster = null; OIR.salida(this, O.master || 0); }
    else this.spMaster = this.aPar(this.masterGain, O.master || 0);
    // masterGain.disconnect() de arriba también soltó los analizadores
    if (this.masterAn) this.masterGain.connect(this.masterAn);
    if (this.masterSpl) this.masterGain.connect(this.masterSpl);
    if (this.masterPico) this.masterGain.connect(this.masterPico.nodo);   // y el medidor: cambiar de salida lo dejaba a cero
    // el cue solo se cablea si hay un par distinto al del máster; con una salida
    // estéreo sola, mandarlo a destination lo mezclaría encima de la mezcla
    const parCue = O.cue == null ? 1 : O.cue;
    this.cueGain.gain.value = dbToGain(O.cueVol || 0);
    if (this.outBus && parCue !== (O.master || 0) && parCue < this.nPares) {
      this.spCue = this.aPar(this.cueGain, parCue);
      this.cueActivo = true;
    } else { this.spCue = null; this.cueActivo = false; }

    /* El metrónomo sale por el MÁSTER, que es la salida principal: se nivela
       contra la mezcla y se ve en el medidor. Por la escucha previa —los cascos,
       para que no se cuele en lo que oye la sala— sólo si se elige
       (`clickCue`) y la escucha previa existe. Hasta el 2-oct-2026 se iba sola
       a la escucha previa en cuanto la había; Lord Labsubs lo quiso por el
       máster de fábrica. Lo que no hace es irse por su cuenta a la salida del
       sistema saltándose todo. */
    try { this.clickGain.disconnect(); } catch (e) { globalThis.calla?.(e) }
    this.clickGain.gain.value = dbToGain(O.clickVol == null ? -6 : O.clickVol);
    if (this.cueActivo && O.clickCue === true) { this.clickGain.connect(this.cueBus); this.clickPorMaster = false; }
    else { this.clickGain.connect(this.masterIn); this.clickPorMaster = true; }
  }
  /* Etiquetas para la interfaz: "Salidas 1/2", "3/4"… */
  paresSalida() {
    const l = [];
    for (let i = 0; i < this.nPares; i++) l.push({ i, n: `${i * 2 + 1}/${i * 2 + 2}` });
    return l;
  }

  chainOf(dev, host) {
    const def = DEVICES[dev.type];
    if (!def) throw new Error('Dispositivo desconocido: ' + dev.type);
    // el dispositivo entra como tercer argumento: los que necesitan una semilla
    // estable (la reverb) la derivan de dev.id, que viaja en el proyecto
    const b = def.build(this.ctx, host, dev);
    /* CADENA LATERAL · GANANCIA Y FILTROS: los tres mandos no son del
       procesador sino de los nodos de delante de su entrada 1 (`scFiltro`).
       El asa guarda el valor vivo —la automatización no toca el proyecto— y
       lo pone en los nodos si ya están montados. */
    if (def.sc && b && b.scIn) {
      const ctx = this.ctx, poner0 = b.set;
      b._scV = { scGan: 0, scPA: SC_PA_OFF, scPB: SC_PB_OFF };
      b.set = function (k, v) {
        if (k === 'scGan' || k === 'scPA' || k === 'scPB') { b._scV[k] = +v; scFilPoner(b, ctx, false); return; }
        return poner0.call(this, k, v);
      };
    }
    /* Si un mando mueve la latencia (`latK`: el look-ahead del Limitor, lo
       puesto en el Labstrip, el MODELO de Compress), el asa lleva la VIVA —la
       automatización no toca el proyecto— y, cuando cambia, se recalcula la
       compensación sin reconstruir el grafo y los retardos se deslizan. */
    if (def.lat) {
      const sr = this.ctx.sampleRate, vivos = {};
      b._lat = latConQ(this.ctx, () => latDev(dev, sr));
      if (def.latK) {
        const poner = b.set;
        b.set = (k, v) => {
          poner.call(b, k, v);
          if (def.latK.indexOf(k) < 0) return;
          vivos[k] = v;
          const n = Math.max(0, Math.round(+def.lat(Object.assign({}, dev.params, vivos), sr, dev) || 0));
          if (n === b._lat) return;
          b._lat = n;
          if (this._pdcListo) this.pdcRecalcular();
        };
      }
    }
    Object.keys(dev.params).forEach(k => b.set(k, dev.params[k]));
    b._dev = dev;
    return b;
  }

  /* Reconstruye por completo el grafo a partir del modelo */
  rebuild() {
    const ctx = this.ctx;
    /* CADENAS EN CALIENTE: lo que salía en rampa se va con todo lo demás. */
    if (this._cadTimer) { clearTimeout(this._cadTimer); this._cadTimer = 0; }
    /* PISTAS EN CALIENTE: las pistas y los instrumentos que salían en rampa, también. */
    if (this._pistasTimer) { clearTimeout(this._pistasTimer); this._pistasTimer = 0; }
    this.pistasSoltar(true);
    this._firmaResto = null; this._firmaP = null;
    /* motor nativo: se reparten otra vez las pistas (fase 4), con lo que costó
       cada una la última vez, guardado con el proyecto (fase 6y, ver
       `costesPistas` en ContextoNativo._llega) */
    if (ctx.__nativo) ctx._enviar(P && P.costesMotor ? { o: 'reparto', costes: P.costesMotor } : { o: 'reparto' });
    if (this.ctx && this.ctx.__nativo) this.ctx.__plVivos = new Set();   // los plugins que se monten (fase 5)
    /* Los retardos de compensación son del grafo que se va. */
    this._pdcListo = false;
    this._pdcNodos.forEach(x => { try { x.n.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    this._pdcNodos = [];
    this.nodes.forEach(h => {
      try {
        h.out && h.out.disconnect(); h.in && h.in.disconnect();
        // el fader ya no es `h.out`: sus conexiones —envíos POST, bus— se
        // sueltan aparte o quedarían vivas tras un rebuild
        if (h.gain && h.gain !== h.out) { try { h.gain.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        (h.vcaG || []).forEach(g => { try { g.disconnect(); } catch (e) { globalThis.calla?.(e) } });
        if (h.warp) { h.warp.port.postMessage({ t: 'clear' }); h.warp.disconnect(); }
        if (h.inst) { h.inst.panic(); h.inst.out.disconnect(); }
        if (h.spOut) this.soltarPar(h.spOut);
        if (h.cueTap) { try { h.cueTap.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        if (h.crudo) { try { h.crudo.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        if (h.preTap) { try { h.preTap.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        h.devs.forEach(d => { try { d.out.disconnect(); d.in.disconnect(); d._in && d._in.disconnect(); d._out && d._out.disconnect(); } catch (e) { globalThis.calla?.(e) } });
      } catch (e) { globalThis.calla?.(e) }
      /* Desconectar no mata un worklet: hay que decírselo. Ver WK_DUENO. */
      finWorklets(h._wk);
    });
    this.nodes.clear();
    (this.masterDevs || []).forEach(d => { try { d.out.disconnect(); d.in.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    /* LA CUENTA VA ANTES DE CABLEAR: cada arista decide si lleva retardo con
       lo que sale de aquí. Con los mandos del proyecto, que son los que va a
       tener cada dispositivo al nacer. */
    this.pdc = latConQ(ctx, () => calcularPDC(this.P, ctx.sampleRate, { directos: this.pdcDirectos() }));
    /* Con qué se dimensionan los retardos de este grafo (ver pdcRecalcular). */
    this._pdcDim = { tope: this.pdc.tope + this.pdcHolgura(), topeBase: this.pdc.tope, activo: this.pdc.activo, activoS: this.pdc.activoS };   // con holgura: PDC_HOLGURA_S
    this.vcaMontar();
    // buses de retorno primero
    this.returnBus = this.P.returns.map(() => ctx.createGain());
    this.P.returns.forEach((r, i) => this.wireTrack(r, this.returnBus[i], true));
    this.P.tracks.forEach(t => this.wireTrack(t, null, false));
    /* La salida de cada pista se conecta en una SEGUNDA pasada, cuando ya
       existen todos los nodos. Sin esto una pista no podría salir a un grupo
       declarado más abajo en la lista, que es la mitad de los casos. También
       es donde se resuelven las cadenas laterales, por el mismo motivo. */
    this.conectarSalidas();
    this.conectarDrumAux();
    this.wireMaster();
    if (this.oir) OIR.enganchar(this);
    this.conectarCadenasLaterales();
    this.pdcAplicar();
    this._pdcListo = true;
    /* Los ayudantes de los plugins que ya no están en el proyecto se cierran (fase 5). */
    if (this.ctx && this.ctx.__nativo && this.ctx.__plVivos) this.ctx._enviar({ o: 'pluginsVivos', l: [...this.ctx.__plVivos] });
    if (this.pdc.sinAlinear.length && typeof toast === 'function' && !this.offline)
      toast(T('La cadena lateral no se puede alinear en ') + [...new Set(this.pdc.sinAlinear.map(x => x.canal))].join(', ')
        + T(': el canal se dispara con algo que él mismo alimenta'), 7000);
    this.applyMix();
    this.autoOlvidarVias();     // los nodos son otros: las vías guardadas ya no valen
    if (this.onRebuild) this.onRebuild();
    this._firmaResto = firmaResto(this.P);      // lo montado, menos las cadenas (rehacerCadenas)
    this._firmaP = firmaPistas(this.P);         // y pista a pista (rehacerPistas)
    this._preMontado = this.P.returns.map(r => !!r.pre);   // PRE/POST SIN CORTE
    this.retomar();
  }
  /* PRE/POST SIN CORTE (13-dic-2026). Cambiar un retorno de PRE a POST o al
     revés reconstruía el grafo entero, y sonando eso es un corte (Lord
     Labsubs). Ahora, en cada pista, el selector de la toma que se deja baja
     a 0 en ENV_PRE_FUNDE mientras el de la otra, recién nacido, sube a 1:
     las dos llevan la misma señal salvo el fader, el paneo y los VCA, y el
     cruce lineal pasa de un nivel al otro sin hueco. Cuando la rampa ha
     sonado se suelta el selector viejo, y su retardo de compensación si ya
     no lo usa nadie. Vale para todo retorno cuyo modo no sea el montado: el
     botón PRE/POST y deshacer/rehacer (H.apply, que antes no lo cambiaba en
     el grafo). En el motor nativo es lo mismo: los nodos nuevos, a la unidad
     de su pista, y la rampa empieza pasado el adelanto. Devuelve false si
     no hay grafo en el que hacerlo (y entonces, rebuild()). */
  envioPreAlDia() {
    const ctx = this.ctx, R = (this.P && this.P.returns) || [], M = this._preMontado;
    if (!ctx || this.offline || !this.returnBus || !M || M.length !== R.length || this.returnBus.length !== R.length) return false;
    const cambia = R.map((r, i) => !!r.pre !== M[i]);
    if (!cambia.some(x => x)) return true;
    /* ¿Estaba el grafo al día, salvo el modo? Entonces las firmas pasan al
       modo nuevo y las cadenas en caliente siguen sin reconstruir. */
    const ahora = R.map(r => r.pre);
    R.forEach((r, i) => { r.pre = M[i]; });
    const alDia = this._firmaResto != null && firmaResto(this.P) === this._firmaResto;
    R.forEach((r, i) => { r.pre = ahora[i]; });
    const sr = ctx.sampleRate, t0 = ctx.currentTime + (ctx.__nativo ? (ctx.adelSeg || 0) + 0.04 : 0.005), t1 = t0 + ENV_PRE_FUNDE;
    const nivel = (s, t) => t <= s.ini ? s.de : t >= s.fin ? s.a : s.de + (s.a - s.de) * (t - s.ini) / (s.fin - s.ini);
    const rampa = (s, a) => {
      const v = nivel(s, t0), p = s.sel.gain;
      p.cancelScheduledValues(t0); p.setValueAtTime(v, t0); p.linearRampToValueAtTime(a, t1);
      Object.assign(s, { ini: t0, fin: t1, de: v, a });
    };
    const viejos = [], pistaAntes = ctx._pista, pdcFuera = this._pdcDueno;
    for (const [id, h] of this.nodes) {
      if (h.esRetorno || !h.envSel || !h.toma) continue;
      if (ctx.__nativo) ctx._pista = id;           // sus nodos, a la unidad de la pista
      this._pdcDueno = h._pdcN;                    // y su retardo, de la pista (PISTAS EN CALIENTE)
      try {
        R.forEach((r, i) => {
          const s = h.envSel[i], g = h.sends[i];
          if (!cambia[i] || !s || !g || s.pre === !!r.pre) return;
          const pre = !!r.pre, desde = pre ? h.preTap : h.post;
          if (!desde) return;
          const n0 = this._pdcNodos.length;
          const sel = ctx.createGain(); sel.gain.value = 0;
          h.toma(desde).connect(sel).connect(g);
          /* un retardo de compensación nuevo, ya en su sitio: nace sin sonar */
          for (let k = n0; k < this._pdcNodos.length; k++) {
            const x = this._pdcNodos[k];
            x.n.delayTime.value = Math.min(Math.max(0, +x.valor(this.pdc) || 0) / sr, x.n.delayTime.maxValue);
          }
          const nuevo = { sel, pre, desde, ini: 0, fin: 0, de: 0, a: 0 };
          rampa(s, 0); rampa(nuevo, 1);
          h.envSel[i] = nuevo; viejos.push([id, h, s]);
        });
      } finally { if (ctx.__nativo) ctx._pista = pistaAntes; this._pdcDueno = pdcFuera; }
    }
    this._preMontado = R.map(r => !!r.pre);
    if (alDia) { this._firmaResto = firmaResto(this.P); this._firmaP = firmaPistas(this.P); }
    if (viejos.length) setTimeout(() => viejos.forEach(([id, h, s]) => {
      const src = (h.tomas && h.tomas.get(s.desde)) || s.desde;
      try { src.disconnect(s.sel); } catch (e) { globalThis.calla?.(e) }
      try { s.sel.disconnect(); } catch (e) { globalThis.calla?.(e) }
      if (this.nodes.get(id) !== h) return;        // ya se ha reconstruido: lo suelta rebuild()
      if (h.envSel.some(x => x.desde === s.desde)) return;
      const n = h.tomas && h.tomas.get(s.desde);
      if (!n || n === s.desde) return;
      h.tomas.delete(s.desde);
      try { s.desde.disconnect(n); } catch (e) { globalThis.calla?.(e) }
      try { n.disconnect(); } catch (e) { globalThis.calla?.(e) }
      const fuera = l => { const k = l ? l.findIndex(x => x.n === n) : -1; if (k >= 0) l.splice(k, 1); };
      fuera(this._pdcNodos); fuera(h._pdcN);
    }), Math.ceil((t1 - ctx.currentTime) * 1000) + 60);
    return true;
  }
  /* SONANDO, el grafo nuevo no tiene nada encolado: lo que se mandó —los
     clips enteros a los `warp-proc`, las notas a los instrumentos, la
     automatización a los parámetros— se fue con los nodos viejos. Sin esto,
     insertar un efecto sonando dejaba la pista callada hasta el clip
     siguiente (Lord Labsubs, 7-oct-2026). Se olvida lo mandado y se
     planifica otra vez desde el cabezal, que no se mueve. Las notas que ya
     sonaban se pierden, como al parar: el instrumento es otro. El ancla del
     transporte no hace falta darla: `pulso()` la da a todos en cada tic.
     Parado no hace nada: `schedule()` no planifica sin transporte, y
     `play()` vuelve a poner a cero lo que se borra aquí. */
  retomar() {
    this.scheduled.clear();
    this.lzEnc.clear();
    this.schedLB = 0;
    this.schedule(this.ventanaMotor());
  }

  wireTrack(t, inputNode, isReturn) {
    const ctx = this.ctx;
    const h = { devs: [], sends: [], _wk: [], _pdcN: [] };
    WK_DUENO = h._wk;                    // todo worklet que nazca aquí es del asa
    /* PISTAS EN CALIENTE: y todo retardo de compensación, para soltarla sola. */
    const pdcFuera = this._pdcDueno; this._pdcDueno = h._pdcN;
    /* Motor nativo (fase 4): los nodos que nacen aquí son de esta pista, y
       el motor los pone juntos en el mismo hilo. */
    const pistaAntes = ctx._pista; if (ctx.__nativo) ctx._pista = t.id;
    try { this.wireTrackCuerpo(t, inputNode, isReturn, h); }
    finally { WK_DUENO = null; this._pdcDueno = pdcFuera; if (ctx.__nativo) ctx._pista = pistaAntes; }
  }
  wireTrackCuerpo(t, inputNode, isReturn, h) {
    const ctx = this.ctx;
    h.in = inputNode || ctx.createGain();

    if (!isReturn) {
      if (congActiva(t)) {
        /* CONGELADA (ver CONGELAR): un lector con su audio, que ya lleva
           dentro el instrumento y la cadena. Ni instrumento ni dispositivos
           MIDI ni efectos: lo de detrás —fader, paneo, envíos— sí. */
        h.cong = true;
        h.warp = nuevoWorklet(ctx, 'warp-proc', { numberOfInputs: 0, outputChannelCount: [2] });
        h.warp.connect(h.in);
        this.bufsDePista(t).forEach(id => this.asegurarBuf(h.warp, id));
      } else if (t.type === 'audio') {
        h.warp = nuevoWorklet(ctx, 'warp-proc', { numberOfInputs: 0, outputChannelCount: [2] });
        if (t.daux) {
          /* DRUM AUX: dos entradas y una llave. `padTap` recibe el pad de la
             caja —lo conecta `conectarDrumAux()`, cuando ya existe la pista de
             la caja— y de él cuelga el grabador; `padIn` y `clipIn` son la
             escucha: el pad en vivo o los clips grabados, nunca los dos. */
          h.padTap = ctx.createGain();
          h.padIn = ctx.createGain(); h.clipIn = ctx.createGain();
          const esc = escuchaEntrada(t);
          h.padIn.gain.value = esc ? 1 : 0; h.clipIn.gain.value = esc ? 0 : 1;
          h.padTap.connect(h.padIn).connect(h.in);
          this.clipsTarde(t, h);
          h.clipIn.connect(h.in);
        } else h.warp.connect(h.in);
        this.bufsDePista(t).forEach(id => this.asegurarBuf(h.warp, id));
      } else if (t.type === 'group') {
        /* GRUPO, desde el 25-sep-2026 con clips. Lo que le mandan sus pistas
           llega a `h.in` —ahí lo conecta `conectarSalidas`, como siempre— y de
           ahí cuelga el grabador (`padTap`, el mismo nombre que en la Drum
           Aux). La cadena empieza detrás de la llave de la escucha, en
           `h.cab`: `padIn` deja pasar lo que llega, `clipIn` los clips. */
        h.padTap = h.in;
        h.cab = ctx.createGain();
        h.padIn = ctx.createGain(); h.clipIn = ctx.createGain();
        const esc = escuchaEntrada(t);
        h.padIn.gain.value = esc ? 1 : 0; h.clipIn.gain.value = esc ? 0 : 1;
        h.in.connect(h.padIn).connect(h.cab);
        h.clipIn.connect(h.cab);
        if (t.clips.some(c => c.bufId)) this.warpDe(t, h);
      } else if (t.type === 'midi') {
        /* El instrumento, en montarInst: PISTAS EN CALIENTE lo cambia sin
           rehacer la pista. */
        if (this.montarInst(t, h)) h.inst.out.connect(h.in);
      }
    }
    // cadena de efectos: cada dispositivo va SIEMPRE conectado, con una vía
    // seca en paralelo. Encender/apagar es cruzar dos ganancias, no recablear.
    let last = h.cab || h.in;
    /* El retardo PREVIO a la cadena: lo que hay que esperar a que llegue un
       disparo de cadena lateral más lento que la propia señal. Sólo en los
       canales que tienen un dispositivo con disparo externo. */
    if (!h.cong && this.pdc.activo && devsDe({ chain: t.chain }, 'audio').some(d => DEVICES[d.type] && DEVICES[d.type].sc && d.sc != null)) {   // también dentro de una Cadena
      const id = t.id;
      last = last.connect(this.pdcNodo(p => { const c = p.canal.get(id); return c ? c.pre : 0; }));
      h.cadPre = true;
    }
    h.cadIni = last;          // CADENAS EN CALIENTE: de aquí cuelga la cadena (rehacerCadenas)
    if (this.oir && !isReturn) { h.crudo = ctx.createGain(); h.crudo.gain.value = 0; last.connect(h.crudo).connect(this.oir.crudo); }   // DUSKING · LA ESCUCHA
    // un dispositivo que esta versión no conoce se salta: sigue en el modelo y
    // se vuelve a guardar tal cual, pero no se intenta construir
    if (!h.cong) t.chain.forEach(d => { if (!DEVICES[d.type]) return; last = this.insertDevice(d, last, h.devs); });
    /* Activador de pista, antes del tap de envíos. Existe por dos motivos:
       el silencio y el solo dejan de compartir AudioParam con el fader —que
       ahora puede llevar automatización propia y no puede ser pisado— y el
       corte se aplica con rampa en vez de con un salto a cero en una muestra. */
    h.mute = ctx.createGain(); h.mute.gain.value = 1;
    last = last.connect(h.mute);
    const preTap = last;          // post-activador y post-efectos, PRE paneo y fader
    h.pan = ctx.createStereoPanner();
    /* La compensación de la regla de panorama va en su propio nodo, entre el
       paneo y el fader: así los envíos POST —que salen después del fader— la
       heredan, y el fader se queda libre para su automatización. */
    h.panLey = ctx.createGain(); h.panLey.gain.value = 1;
    h.gain = ctx.createGain();
    last.connect(h.pan).connect(h.panLey).connect(h.gain);
    /* LOS VCA, detrás del fader y DELANTE de todo lo que sale de él: los envíos
       POST, la salida al bus y el medidor. Así un envío POST baja con el VCA
       —que es su razón de ser— y el PRE no se entera. Un nodo por VCA, en
       serie: dos VCA suman en dB sin hacer cuentas. Sin VCA, `h.post` ES el
       fader y el grafo es el de siempre. */
    h.post = this.vcaColgar(t, h.gain, h);
    if (!isReturn && this.returnBus) {
      /* Todos los envíos de un canal llegan al retorno a la vez que el más
         lento, así que llevan el MISMO retardo: uno por toma —PRE y POST, que
         salen con el mismo retraso porque el fader no tiene latencia— y los
         envíos cuelgan de él. Uno por envío costaba el doble con dos retornos,
         y cronometrado se nota (ver PDC). */
      const tomas = new Map(), id = t.id;
      const toma = nodo => {
        if (!this.pdc.activo) return nodo;
        if (!tomas.has(nodo))
          tomas.set(nodo, nodo.connect(this.pdcNodo(p => { const c = p.canal.get(id); return c ? c.envio : 0; })));
        return tomas.get(nodo);
      };
      /* PRE/POST SIN CORTE (13-dic-2026): entre la toma y el nivel del envío
         (`g`, el que mueven el mando y la automatización) va un selector, una
         ganancia a 1. Cambiar el modo del retorno ya no reconstruye: nace el
         selector de la otra toma a 0 y los dos se cruzan en rampa
         (`envioPreAlDia`). `h.toma` y `h.tomas`, para la toma que falte. */
      h.toma = toma; h.tomas = tomas; h.envSel = [];
      this.P.returns.forEach((r, i) => {
        if (r.escucha) return;                       // DUSKING: a la Escucha no se envía, le llega el máster
        const g = ctx.createGain(); g.gain.value = 0;
        const sel = ctx.createGain(); sel.gain.value = 1;
        // el modo lo decide el retorno: afecta a todos los envíos que recibe
        const desde = r.pre ? preTap : h.post;
        toma(desde).connect(sel).connect(g).connect(this.returnBus[i]);
        h.sends.push(g); h.envSel.push({ sel, pre: !!r.pre, desde, ini: 0, fin: 0, de: 1, a: 1 });
      });
    }
    /* Salida al bus, en nodo propio. Hasta aquí `h.out` ERA el fader. Existe
       por el solo de los retornos: poner en solo una reverberación tiene que
       dejar oír las colas de TODAS las pistas, y el único sitio donde se podía
       callar una pista —`h.mute`— está delante del tap de envíos y se llevaba
       los envíos por delante. Cortando aquí, después del fader y después de
       donde salen los envíos POST, la pista deja de sumar al bus pero sigue
       alimentando el retorno.
       El medidor cuelga de `h.gain`, o sea que una pista cortada por el solo
       de un retorno SIGUE marcando nivel. Es correcto: está sonando, sólo que
       a través del retorno. */
    h.busOut = ctx.createGain();
    h.post.connect(h.busOut);
    h.out = h.busOut;
    h.preTap = preTap;            // fuente de disparo de las cadenas laterales
    h.esRetorno = !!isReturn;
    /* La conexión de salida se hace fuera, en conectarSalidas(): aquí todavía
       no existen los nodos de los grupos que están más abajo en la lista. */
    /* Escucha previa: se toma PRE fader, para poder preparar una pista con el
       fader abajo, que es justo el uso del cue. */
    this.montarCue(t, h);
    if (!this.offline) {
      /* Un AnalyserNode mezcla su entrada a mono ANTES de analizarla: el medidor
         no medía el canal, medía la suma L+R. Una señal panoramizada a tope
         marcaba −6 dB, y una con L = −R marcaba SILENCIO con los dos canales a
         fondo de escala. Con un ChannelSplitter y un analizador por lado se mide
         lo que hay en cada canal. Es lo que ya hacía el medidor del Labstrip. */
      h.pico = engancharPico(ctx, h.post);
      if (!h.pico) {                      // repuesto: el analizador de siempre
        h.spl = ctx.createChannelSplitter(2);
        h.anL = ctx.createAnalyser(); h.anR = ctx.createAnalyser();
        h.anL.fftSize = 512; h.anR.fftSize = 512;
        h.anL.smoothingTimeConstant = 0; h.anR.smoothingTimeConstant = 0;
        h.post.connect(h.spl);
        h.spl.connect(h.anL, 0); h.spl.connect(h.anR, 1);
        h.bufL = new Float32Array(h.anL.fftSize); h.bufR = new Float32Array(h.anR.fftSize);
      }
    }
    this.nodes.set(t.id, h);
  }
  /* La toma de la escucha previa, si la pista la lleva (UN CAMBIO, SU PISTA
     la pone y la quita sin rehacer la pista). `h.cuePdc`: su retardo. */
  montarCue(t, h) {
    h.cueTap = null; h.cuePdc = null;
    if (!(this.outBus && this.cueBus && t.cue) || !h.preTap) return;
    const preTap = h.preTap;
    h.cueTap = this.ctx.createGain();
    /* Alineada con lo que sale por el máster, que lleva además la cadena del
       máster: sin esto el cue iba por delante de la mezcla lo que tarda el
       Limitor —5 ms—, y más con latencia en las pistas. */
    if (this.pdc.activoS) {
      const id = t.id, tap = preTap.connect(h.cueTap), n = this.pdcNodo(p => { const c = p.canal.get(id); return c ? c.cue : 0; });
      h.cuePdc = this._pdcNodos[this._pdcNodos.length - 1];
      tap.connect(n).connect(this.cueBus);
    } else preTap.connect(h.cueTap).connect(this.cueBus);
  }
  /* El instrumento de una pista MIDI, sin enganchar. Sus worklets van con los
     de la pista y también aparte (`h._wkInst`), para poder soltar sólo el
     instrumento (PISTAS EN CALIENTE). */
  montarInst(t, h) {
    const ctx = this.ctx, fuera = WK_DUENO, wk = [];
    h.inst = null; WK_DUENO = wk;
    try {
      if (t.inst && INSTS[t.inst.type]) {
        const def = INSTS[t.inst.type];
        /* Una Cadena de instrumentos necesita el motor y su dispositivo para
           montar sus ramas (RACKS · LA CADENA DE INSTRUMENTOS). */
        h.inst = def.esRack || def.conDev ? def.build(ctx, this, t.inst) : def.build(ctx);   // `conDev`: un plugin de instrumento
        h.inst._dev = t.inst;          // para localizarlo desde la automatización
        if (padsDeInst(t.inst)) padCallarEnvolver(h.inst);   // el mute y el solo de sus pads
        Object.keys(t.inst.params).forEach(k => h.inst.set(k, t.inst.params[k]));
        if (t.inst.sampleBufId && this.bufs.has(t.inst.sampleBufId)) h.inst.buf = clipDiscoInst(this.bufs.get(t.inst.sampleBufId), t.inst.sampleBufId);
        if (h.inst.setBuffers) h.inst.setBuffers(this.bufs);
        if (h.inst.set) h.inst.set('bpm', this.P.bpm);
      } else if (!t.inst && t.midiOut && t.midiOut.port && !this.offline) {
        /* Sin instrumento y con salida MIDI: el instrumento MUDO. En el render
           offline no hay —un aparato externo no se puede volcar a archivo—, y
           la pista sale en silencio, que es lo que es. */
        h.inst = midiOutInst(ctx, t);
      }
    } finally { WK_DUENO = fuera; if (fuera) wk.forEach(n => fuera.push(n)); }
    h._wkInst = wk;
    return h.inst;
  }

  /* VCA · el motor. Una fuente por VCA —un `ConstantSourceNode` cuyo `offset`
     es su ganancia lineal— y, por cada canal que lo sigue, un `GainNode` con
     la ganancia a cero y esa fuente conectada a su `gain`: una señal que entra
     en un AudioParam se SUMA a su valor, así que 0 + offset = offset. La
     automatización del VCA es entonces UN AudioParam y llega sola a todos sus
     canales: ni `autoDestino` reparte nada ni el planificador programa una
     rampa por canal. */
  vcaMontar() {
    (this.vcaNodos || new Map()).forEach(x => { try { x.src.stop(); } catch (e) { globalThis.calla?.(e) } try { x.src.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    this.vcaNodos = new Map();
    (this.P.vcas || []).forEach(v => {
      const src = this.ctx.createConstantSource();
      src.offset.value = dbToGain(v.vol || 0);
      src.start();
      this.vcaNodos.set(v.id, { src, v });
    });
  }
  /* Los VCA de un canal, detrás de `nodo` (su fader). Devuelve lo último de la
     serie, que es de donde salen los envíos POST, el bus y el medidor.
     CON COMPENSACIÓN DE LATENCIA, el control llega a cada canal con el retardo
     de su fader (`c.out`, lo mismo que se le suma a la automatización de su
     volumen): un DelayNode retrasa una señal de control igual que una de
     audio, así que un fundido del VCA cae a la vez en un canal con un Limitor
     delante y en otro sin nada. */
  vcaColgar(t, nodo, h) {
    h.vcaG = []; h.vcaIds = [];         // `vcaIds`: los montados (UN CAMBIO, SU PISTA)
    h.vcaCtl = [];                      // [fuente del VCA, lo que conecta, ganancia]: para soltarla sola
    const vs = vcasDe(this.P, t);
    if (!vs.length || !this.vcaNodos) return nodo;
    let post = nodo;
    const id = t.id;
    vs.forEach(v => {
      const x = this.vcaNodos.get(v.id); if (!x) return;
      const g = this.ctx.createGain(); g.gain.value = 0;
      let ctl = x.src;
      if (this.pdc && this.pdc.activo) ctl = x.src.connect(this.pdcNodo(p => { const c = p.canal.get(id); return c ? c.out : 0; }));
      ctl.connect(g.gain);
      post.connect(g); post = g;
      h.vcaG.push(g); h.vcaIds.push(v.id); h.vcaCtl.push([x.src, ctl, g]);
    });
    return post;
  }

  /* Destino final de una pista, siguiendo la cadena de grupos y deshaciendo
     ciclos. Un grupo que sale a sí mismo —directamente o dando la vuelta— es
     un lazo de realimentación silencioso: aquí se corta y se avisa. */
  destinoDe(t) { return destinoEnProyecto(this.P, t); }

  /* El par físico por el que sale una pista, o null si suma al bus. Una sola
     regla para dos usos: cablear la salida y decirle a `calcularPDC` qué
     pistas no pasan por el máster. */
  salidaDirecta(t) {
    if (!this.outBus || !t || t.out == null || this.P.returns.indexOf(t) >= 0) return null;
    return t.out < this.nPares ? t.out : null;
  }
  pdcDirectos() {
    return new Set(this.P.tracks.filter(t => this.salidaDirecta(t) != null).map(t => t.id));
  }

  /* `solo`: sólo esas pistas (PISTAS EN CALIENTE, las nuevas). */
  conectarSalidas(solo) {
    if (!solo || !this.ciclos) this.ciclos = [];
    const ciclos0 = this.ciclos.length;
    const todas = solo || this.P.tracks.concat(this.P.returns);
    todas.forEach(t => {
      const h = this.nodes.get(t.id); if (!h) return;
      if (t.escucha) { if (this.oir) OIR.salir(this, h); return; }        // DUSKING: a los altavoces y a ninguna parte más
      /* Salida directa a un par físico: saca la pista del bus, como en
         cualquier consola. Fuera de línea no existe, para que la exportación
         no pierda pistas. */
      /* AL EXPORTAR NO HAY SALIDAS DIRECTAS, y conviene que esté escrito y no
         sólo implícito. El contexto de render es estéreo —OfflineAudioContext(2,
         …)—, así que `outBus` es null y toda pista suma al máster aunque tenga
         `out` puesto. Es lo correcto: una salida directa es una decisión de
         MONITORIZACIÓN —mandar la batería al canal 3/4 de la interfaz para
         escucharla aparte— y un archivo estéreo no tiene dónde mandar ese par.
         Lo contrario sería peor: una pista que desaparece del archivo sin decir
         nada. Si algún día se renderiza a más de dos canales, esta línea empieza
         a comportarse distinto sola; que quien lo haga lo decida a propósito. */
      const parDir = this.salidaDirecta(t);
      /* El retardo del bus: lo que le falta a este canal para llegar a su
         destino a la vez que el más lento de los que llegan allí. Con salida
         directa, a la vez que lo que sale por el máster (S). */
      if (parDir != null ? this.pdc.activoS : this.pdc.activo) {
        const id = t.id, pf = this._pdcDueno; this._pdcDueno = h._pdcN || null;
        try { h.out = h.busOut.connect(this.pdcNodo(p => { const c = p.canal.get(id); return c ? c.bus : 0; })); }
        finally { this._pdcDueno = pf; }
      }
      if (parDir != null) { h.spOut = this.aPar(h.out, parDir); return; }
      if (h.esRetorno) { h.out.connect(this.masterIn); return; }
      const dst = this.destinoDe(t);
      if (dst && dst.ciclo) {
        this.ciclos.push(t.name || t.id);
        h.out.connect(this.masterIn);
        return;
      }
      const hg = dst ? this.nodes.get(dst.id) : null;
      if (hg && hg.in) { h.out.connect(hg.in); h.destino = dst.id; }
      else h.out.connect(this.masterIn);
    });
    if (this.ciclos.length > ciclos0 && typeof toast === 'function' && !this.offline)
      toast(T('Enrutado circular en ') + this.ciclos.join(', ') + ': esas pistas van al máster', 6000);
  }

  /* DRUM AUX · el pad de una caja a la entrada de su pista. En la segunda
     pasada por lo mismo que las salidas: la pista de la caja puede estar más
     abajo en la lista. `padSalida()` saca el pad de la mezcla de la caja, así
     que desde aquí deja de sonar en su canal. Dos Drum Aux sobre el mismo pad
     —duplicando a mano— no se lo reparten: se lo queda la primera. */
  conectarDrumAux() {
    const tomados = new Set();
    this.P.tracks.forEach(t => {
      if (!t.daux) return;
      const h = this.nodes.get(t.id);
      if (!h || !h.padTap) return;
      h.padOk = false;
      const f = dauxFuente(t, this.P);
      if (!f) return;
      const hf = this.nodes.get(f.t.id);
      if (!hf || !hf.inst || !hf.inst.padSalida) return;
      const clave = f.t.id + '|' + f.clave;
      if (tomados.has(clave)) return;
      const sal = hf.inst.padSalida(f.nota);
      if (!sal) return;
      tomados.add(clave);
      sal.connect(h.padTap);
      h.padOk = true;
    });
    /* A media toma: el grabador colgaba del `padTap` que se acaba de tirar. */
    if (!this.offline && typeof REC !== 'undefined' && REC && REC.audio)
      REC.audio.forEach(e => {
        if (!e.daux) return;
        const h = this.nodes.get(e.t.id);
        if (h && h.padTap) h.padTap.connect(e.tap.node);
      });
  }
  /* EL LECTOR DE CLIPS DE UN GRUPO nace cuando hace falta: al montar un grupo
     que ya tiene clips de audio, o cuando el planificador va a tocar el
     primero. No en todos los grupos por si acaso, porque cada lector guarda su
     propia copia de todas las muestras del proyecto —ver `pushBuf`—, y un
     grupo sin clips no tiene nada que leer. */
  warpDe(t, h) {
    if (h.warp) return h.warp;
    if (!h.clipIn || t.type !== 'group') return null;
    /* De la pista, como lo que nace en wireTrack: el worklet, su retardo y el
       hilo del motor nativo. */
    const ctx = this.ctx, antes = WK_DUENO, pdcAntes = this._pdcDueno, pistaAntes = ctx._pista;
    WK_DUENO = h._wk; this._pdcDueno = h._pdcN; if (ctx.__nativo) ctx._pista = t.id;
    try {
      h.warp = nuevoWorklet(ctx, 'warp-proc', { numberOfInputs: 0, outputChannelCount: [2] });
      this.clipsTarde(t, h);
    } finally { WK_DUENO = antes; this._pdcDueno = pdcAntes; if (ctx.__nativo) ctx._pista = pistaAntes; }
    this.bufsDePista(t).forEach(id => this.asegurarBuf(h.warp, id));
    return h.warp;
  }
  /* LOS CLIPS DE UN GRUPO O DE UNA DRUM AUX, A LA HORA DE LO QUE LES LLEGA
     (22-dic-2026, Labsubs: «en la pista de grupo, la señal [va] algo
     retrasada»). Lo que mandan las pistas llega al grupo con la latencia de la
     que más tiene (`in`: con un EQLin dentro, 4.095 muestras), y todo lo de
     detrás cuenta con ella. Los clips salían del lector sin ese retardo: lo
     grabado, que lo llevaba dentro, sonaba en su sitio pero se veía tarde en
     la rejilla, y un clip traído de otra pista sonaba antes de tiempo. Ahora
     se graba compensado (`E.tardeInterno`) y el lector espera lo mismo que lo
     que llega. En una Drum Aux es la latencia del plugin de donde sale. */
  clipsTarde(t, h) {
    if (!(this._pdcDim || this.pdc).activo) { h.warp.connect(h.clipIn); return; }
    const n = this.pdcNodo(p => this.tardeInterno(t, p));
    n.delayTime.value = Math.min(this.tardeInterno(t, this.pdc) / this.ctx.sampleRate, n.delayTime.maxValue);
    h.warp.connect(n).connect(h.clipIn);
  }
  /* Con cuánto retardo, en muestras, llega a un grupo o a una Drum Aux lo que graba. */
  tardeInterno(t, p) {
    p = p || this.pdc;
    if (!p) return 0;
    if (t.daux) { const d = dauxLatDe(t, this.P); return d ? p.lat.get(d.id) || 0 : 0; }
    const c = t.type === 'group' && p.canal.get(t.id);
    return c ? c.in : 0;
  }
  /* La escucha de una Drum Aux o de un grupo sin reconstruir: cruzar las dos
     llaves. Tras una toma (`tras`) el transporte sigue y el clip acaba de
     lanzarse: tarda en oírse lo que el motor lleva calculado por delante y lo
     que retrasa `clipsTarde`, y hasta entonces sigue lo que llega. */
  escuchaDrumAux(t, tras) {
    const h = this.nodes.get(t.id);
    if (!h || !h.padIn) return;
    const esc = escuchaEntrada(t), c = this.ctx,
      now = c.currentTime + (tras ? this.tardeInterno(t) / c.sampleRate + ((c.__nativo && c.adelSeg) || 0) + 0.04 : 0);
    h.padIn.gain.setTargetAtTime(esc ? 1 : 0, now, 0.005);
    h.clipIn.gain.setTargetAtTime(esc ? 0 : 1, now, 0.005);
  }

  /* Cadena lateral: la fuente es el preTap de otra pista —post efectos y post
     activador, PRE fader— así que bajar el fader del bombo no deja de disparar
     el ducking, que es lo que se espera de un sidechain. */
  conectarCadenasLaterales(nuevas) {
    /* RACKS · LA CADENA LATERAL DE DENTRO (fase 7, 16-nov-2026): también las
       asas de dentro de una Cadena —de efectos o de instrumentos—, a
       cualquier profundidad. La fuente se busca igual y una pista sigue sin
       dispararse a sí misma, aunque lo que dispara viva en una rama. */
    const conectar = (lista, canal) => {
      asasRecorrer(lista || [], b => {
        const d = b._dev;
        if (!b.scIn || !d || !d.sc) return;
        if (nuevas && !nuevas.has(b)) return;          // CADENAS EN CALIENTE: sólo las asas recién montadas
        const f = this.P.tracks.find(x => x.id === d.sc) || this.P.returns.find(x => x.id === d.sc);
        const hf = f && !f.escucha && this.nodes.get(f.id);
        if (!hf || !hf.preTap) return;
        if (canal && f === canal) return;               // una pista no se dispara a sí misma
        // entrada 1 del nodo: la 0 es la señal que se comprime
        try {
          /* El disparo llega a la vez que la señal que dispara (ver PDC): si
             no, un compresor detrás de un Limitor agacharía 5 ms antes del golpe. */
          /* Y pasa por la ganancia y los dos filtros de la cadena lateral
             (`scFiltro`), si el asa los tiene. */
          const ent = this.scFiltro(b), conectaA = (o, x) => ent ? o.connect(ent) : o.connect(b.scIn, 0, 1);
          if (this.pdc.activoS) {
            const n = this.pdcNodo(p => p.sc.get(d.id) || 0);
            hf.preTap.connect(n); conectaA(n);
            b._scCon = [hf.preTap, n, this._pdcNodos[this._pdcNodos.length - 1]];   // para soltarla sin reconstruir (soltarAsa)
          } else { conectaA(hf.preTap); b._scCon = [hf.preTap, ent || b.scIn, null]; }
          b.scFuente = f.id;
        } catch (e) { globalThis.calla?.(e) }
      });
    };
    this.P.tracks.concat(this.P.returns).forEach(t => {
      const h = this.nodes.get(t.id); if (h) conectar(asasCanal(h), t);
    });
    conectar(this.masterDevs, null);
  }

  /* CADENA LATERAL · GANANCIA Y FILTROS: los tres nodos de delante de la
     entrada 1 de un asa, montados la primera vez que le llega una fuente y
     conectados a `scIn` sólo entonces (una entrada 1 conectada a algo mudo no
     es lo mismo que una suelta para quien mira si tiene disparo). Devuelve
     dónde se enchufa la fuente, o null si el asa no lleva los mandos. */
  scFiltro(b) {
    if (!b._scV) return null;
    if (b._scF) return b._scF.g;
    const ctx = this.ctx;
    const g = ctx.createGain(), pa = ctx.createBiquadFilter(), pb = ctx.createBiquadFilter();
    pa.type = 'highpass'; pb.type = 'lowpass';
    pa.Q.value = SC_Q; pb.Q.value = SC_Q;
    g.connect(pa); pa.connect(pb); pb.connect(b.scIn, 0, 1);
    b._scF = { g, pa, pb };
    scFilPoner(b, ctx, true);
    return g;
  }

  wireMaster() {
    // reconecta la cadena del máster
    try { this.masterIn.disconnect(); } catch (e) { globalThis.calla?.(e) }
    (this.masterDevs || []).forEach(d => { try { d.out.disconnect(); d.in.disconnect(); d._in && d._in.disconnect(); d._out && d._out.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    finWorklets(this._wkMaster);         // el Limitor anterior seguía vivo: ver WK_DUENO
    let last = this.masterIn;
    const pistaAntes = this.ctx._pista;
    this.masterDevs = [];
    WK_DUENO = this._wkMaster = []; if (this.ctx.__nativo) this.ctx._pista = '#maestro';
    try {
      this.P.master.chain.forEach(d => { if (!DEVICES[d.type]) return; last = this.insertDevice(d, last, this.masterDevs); });
    } finally { WK_DUENO = null; if (this.ctx.__nativo) this.ctx._pista = pistaAntes; }
    last.connect(this.masterPan);
  }

  /* Inserta un dispositivo con vías húmeda y seca en paralelo */
  insertDevice(d, last, list) {
    const b = this.montarDevice(d);
    list.push(b);
    last.connect(b._in);
    return b._out;
  }
  /* El asa de un dispositivo, con sus dos vías, SIN ENGANCHAR a nada: así la
     monta también rehacerCadenas (CADENAS EN CALIENTE), que la cablea
     después. Lo que nace dentro —sus worklets, sus retardos de compensación,
     a cualquier profundidad— queda apuntado en el asa (`_wk`, `_pdcN`; el de
     su vía seca, `_pdcSeco`) para poder soltarlo sólo a él, y también en las
     listas de fuera, como siempre. `_firma` y `_on`: con qué se montó y cómo
     tiene que estar encendida; `puenteado`, que nazca con la vía seca abierta
     aunque esté encendido (entra en rampa después). Un valor por ganancia: dos
     seguidos en el mismo instante, el motor nativo los aplica uno en la
     primera muestra y otro en la segunda (medido: una muestra de -3 dB al
     poner un Util en el máster). */
  montarDevice(d, puenteado) {
    const ctx = this.ctx;
    const wkFuera = WK_DUENO, wk = [], pdcFuera = this._pdcDueno, pdcs = [];
    WK_DUENO = wk; this._pdcDueno = pdcs;
    let b;
    try {
      b = this.chainOf(d, this);
      this.montarVias(b, d, pdcs, puenteado);
    } finally {
      WK_DUENO = wkFuera; this._pdcDueno = pdcFuera;
      if (wkFuera) wk.forEach(n => wkFuera.push(n));
      if (pdcFuera) pdcs.forEach(x => pdcFuera.push(x));
    }
    b._wk = wk; b._pdcN = pdcs; b._firma = firmaDev(d); b._on = !!d.on;
    if (b._ramas) b._forma = firmaForma(d);      // una Cadena de efectos (DENTRO DE UNA CADENA)
    return b;
  }
  montarVias(b, d, pdcs, puenteado) {
    const ctx = this.ctx;
    const din = ctx.createGain(), dout = ctx.createGain();
    const wet = ctx.createGain(), dry = ctx.createGain();
    din.connect(b.in); b.out.connect(wet); wet.connect(dout);
    /* APAGAR UN DISPOSITIVO NO LE QUITA LA LATENCIA. La vía seca lleva la
       misma: si no, puentear un Limitor adelantaba la pista 5 ms —con un salto
       en mitad de la escucha— y la compensación tendría que recolocar la
       mezcla entera cada vez que alguien pulsa el botón. Es lo que hace
       cualquier DAW, por lo mismo. */
    if (latTopeDev(d, ctx.sampleRate) > 0) {
      const id = d.id;
      din.connect(this.pdcNodo(p => p.lat.get(id) || 0)).connect(dry);
      b._pdcSeco = pdcs[pdcs.length - 1];
    } else din.connect(dry);
    dry.connect(dout);
    const on = !puenteado && !!d.on;
    wet.gain.value = on ? 1 : 0;
    dry.gain.value = on ? 0 : 1;
    b._wet = wet; b._dry = dry; b._in = din; b._out = dout;
  }

  /* Encendido/apagado inmediato con rampa de 6 ms para que no chasquee */
  setDeviceOn(dev, on) {
    dev.on = on;
    /* MODULADORES · TRES ARREGLOS (22-nov-2026): un modulador —o una Cadena con
       macros— apagado deja de escribir en sus destinos y los devuelve a su
       reposo; encendido, vuelve. Las vías se compilan una vez y no miraban el
       puente hasta recompilar por otra cosa: Stepper seguía moviendo el filtro
       puenteado. */
    if ((esModulador(dev.type) || esRack(dev.type)) && this.modOlvidar) this.modOlvidar();
    const t = this.ctx.currentTime;
    /* (CADENAS EN CALIENTE) Lo encolado desde ahora —la entrada en rampa de un
       dispositivo recién puesto— se quita: manda lo último que se pulsa. */
    const ramp = (p, v, t2) => { if (p.cancelScheduledValues) p.cancelScheduledValues(t); if (p.setTargetAtTime) p.setTargetAtTime(v, t2, 0.006); else p.value = v; };
    const tryList = list => {
      const b = asaDe(list, dev);
      if (!b || !b._wet) return false;
      const t2 = t + (on && !b._on ? plRelleno(b, this.ctx.sampleRate) : 0);     // un plugin que estaba apagado: cuando se haya llenado
      ramp(b._wet.gain, on ? 1 : 0, t2); ramp(b._dry.gain, on ? 0 : 1, t2);
      b._on = !!on;
      /* El que tiene algo que hacer al apagarse lo declara: ExtInsert deja de
         mandar al aparato. */
      if (b.alEncender) b.alEncender(on);
      return true;
    };
    /* (un Console 1 unido: al apagarlo, el nivel vuelve a DAWning; ver
       «CONSOLE 1, EL PLUGIN, UNIDO AL MEZCLADOR») */
    if (tryList(this.masterDevs)) return c1pEncendido(this, dev), true;
    for (const h of this.nodes.values()) if (tryList(asasCanal(h))) return c1pEncendido(this, dev), true;
    return false;
  }

  /* Reordenar sí exige recablear, pero sólo esa cadena (CADENAS EN CALIENTE) */
  moveDevice(chain, from, to) {
    if (to < 0 || to >= chain.length || from === to) return false;
    const [d] = chain.splice(from, 1); chain.splice(to, 0, d);
    this.rehacerCadenas(); return true;
  }

  /* ======================================================================
     CADENAS EN CALIENTE (3-dic-2026)
     Poner, quitar, mover o cambiar un efecto sonando ya no reconstruye el
     grafo entero. rebuild() lo rehace todo: corta las colas de las reverbs y
     los ecos de todas las pistas, deja a cero los compresores, suelta las
     notas que sonaban y vuelve a planificar desde el cabezal (`retomar`).
     Aquí se rehacen sólo las cadenas de audio que han cambiado, canal a
     canal (pistas, retornos y máster):
       · lo que sigue —el mismo dispositivo, por su firma: su id y lo que
         lleva dentro— se queda con su asa, con su estado. Si cambia de sitio,
         sonando, sale en rampa, cambia de sitio puenteado y vuelve a entrar
         en rampa (`_mueve`);
       · lo nuevo nace puenteado y entra en una rampa de 6 ms. Si tiene
         latencia, entra cuando su vía seca ya la lleva: su retardo se
         desliza desde cero con la compensación de las demás pistas;
       · lo que se va, sonando, sale en una rampa de 6 ms y se queda puenteado
         en su sitio hasta que la rampa ha sonado (y su retardo se ha
         deslizado a cero); luego se suelta (`_cadTimer`). Lo que en la misma
         pasada se vuelve a montar en otro sitio —un plugin que cambia de
         canal— se suelta ya: dos asas del mismo plugin no pueden sonar a la vez;
       · lo demás —instrumentos, clips, envíos, retornos— ni se toca.
     En el motor nativo todo sale en un lote, con nodos de pista que caen en
     su unidad (el reparto no se repite), y el motor lo aplica en todos los
     hilos en el mismo bloque (6f, `{o:'desde'}`). Las rampas empiezan
     después de ese bloque: el adelanto y 40 ms de margen.
     Vuelve a rebuild() cuando cambia algo que no es una cadena de audio
     (`firmaResto`), cuando la compensación ya no cabe en los retardos
     montados (`pdcCaben`), o cuando cambia el retardo previo de la cadena
     lateral. En Chrome, apagado (`CADENA_CALIENTE`).
     ====================================================================== */
  /* (PISTAS EN CALIENTE) Sin `soloCadenas`, también si lo que cambia son
     pistas que se rehacen solas (deshacer «crear una pista», H.apply). */
  cadenasCaben(p, soloCadenas) {
    if (!(this.ctx && !this.offline && this._firmaResto && cadenaCaliente(this.ctx))) return false;
    if (firmaResto(p || this.P) === this._firmaResto) return true;
    return !soloCadenas && !this.pistasPlan(p).no;
  }
  /* UN CAMBIO, SU PISTA: ¿el asa `b` que seguiría para `d` se dispara desde
     otra pista que la que pide el modelo? Mira también dentro de una Cadena
     (por id de dispositivo). La fuente que vale es la de
     conectarCadenasLaterales: una pista montada con su toma, que no sea la
     propia. */
  scOtra(d, b, canalId) {
    if (!b) return false;
    const quiere = sc => {
      if (sc == null) return null;
      const f = this.P.tracks.find(x => x.id === sc) || this.P.returns.find(x => x.id === sc);
      const hf = f && this.nodes.get(f.id);
      return (!hf || !hf.preTap || f.id === canalId) ? null : f.id;
    };
    const sc = new Map(); devsRecorrer({ chain: [d] }, x => { if (x && x.id != null) sc.set(x.id, x.sc); });
    let otra = false;
    asasRecorrer([b], y => {
      if (otra || !y.scIn || !y._dev) return;
      if (!sc.has(y._dev.id)) return;
      if ((quiere(sc.get(y._dev.id)) || null) !== (y.scFuente || null)) otra = true;
    });
    return otra;
  }

  /* Devuelve 'todo' si ha reconstruido. `soloSalen`: la llamada del reloj de
     lo que sale o cambia de sitio en rampa, que nunca reconstruye. */
  rehacerCadenas(soloSalen) {
    /* `_cadMotivo`: por qué ha reconstruido la última vez (para las pruebas). */
    const todo = m => { this._cadMotivo = m; if (soloSalen) return false; this.rebuild(); return 'todo'; };
    /* UN CAMBIO, SU PISTA: lo que se pide montar otra vez (`rehacer`). */
    const fz = soloSalen ? null : this._forzar, fzDev = fz && fz.devs;
    if ((fz && (fz.pistas || fz.inst)) || !this.cadenasCaben(null, true)) {
      /* PISTAS EN CALIENTE: el instrumento de una pista, o pistas que llegan
         o se van, sin rehacer las demás. Luego, las cadenas, como siempre. */
      const m = !cadenaCaliente(this.ctx) ? 'apagado' : this.offline ? 'fuera de línea' : soloSalen ? 'cambia algo más que una cadena' : this.rehacerPistas();
      if (m) return todo(m);
    }
    const ctx = this.ctx, sr = ctx.sampleRate, ahora = performance.now(), TAU = 0.006;
    /* Las cadenas montadas: la de cada retorno y cada pista (una congelada no
       la tiene) y la del máster. */
    const canales = [];
    for (const t of this.P.returns.concat(this.P.tracks)) {
      const h = this.nodes.get(t.id);
      if (!h) return todo('una pista sin montar');
      if (h.cong) continue;
      if (!h.cadIni) return todo('una pista sin cabeza');
      /* El retardo previo de la cadena lateral va delante de la cadena: si
         ahora hace falta y no está, todo. */
      const pre = !!(this._pdcDim && this._pdcDim.activo && devsDe({ chain: t.chain }, 'audio').some(d => DEVICES[d.type] && DEVICES[d.type].sc && d.sc != null));
      /* SÓLO LO QUE CAMBIA (20-dic-2026): la primera cadena lateral de una pista
         pide un retardo delante de su cadena, y eso lo reconstruía todo (con
         200 pistas, un segundo cortado). Ahora se rehace esa pista entera
         (`rehacer({pistas})`, que la monta con su retardo); si ni así lo tiene,
         todo, como antes. */
      if (pre && !h.cadPre) {
        const ya = fz && fz.pistas;
        if (soloSalen || (ya && ya.has(t.id)) || this.offline) return todo('el retardo previo de la cadena lateral');   // el que sobra se queda, a cero
        const o = this._forzar || {}, ps = new Set(o.pistas || []);
        for (const x of this.P.tracks.concat(this.P.returns)) {
          const hx = this.nodes.get(x.id);
          if (hx && !hx.cong && !hx.cadPre && devsDe({ chain: x.chain }, 'audio').some(d => DEVICES[d.type] && DEVICES[d.type].sc && d.sc != null)) ps.add(x.id);
        }
        this._forzar = { pistas: ps, inst: o.inst || null, devs: o.devs || null };
        try { return this.rehacerCadenas(); } finally { this._forzar = o.pistas || o.inst || o.devs ? o : null; }
      }
      canales.push({ modelo: t.chain, lista: h.devs, ini: h.cadIni, fin: h.mute, wk: h._wk, pista: t.id });
    }
    if (!this.masterIn || !this.masterPan) return todo('el máster sin montar');
    canales.push({ modelo: this.P.master.chain, lista: this.masterDevs || (this.masterDevs = []), ini: this.masterIn, fin: this.masterPan, wk: this._wkMaster || (this._wkMaster = []), pista: '#maestro' });

    /* 1 · EL PLAN, sin tocar el grafo: qué asa sigue, qué es nuevo, qué se va. */
    const planes = [], idsNuevos = new Set();
    for (const c of canales) {
      const modelo = (c.modelo || []).filter(d => d && DEVICES[d.type]);
      const porFirma = new Map(), porForma = new Map(), usadas = new Set();
      c.lista.forEach(b => { if (b && !b._sale && b._firma != null) porFirma.set(b._firma, b); });
      /* DENTRO DE UNA CADENA (11-dic-2026): una Cadena de efectos montada en
         este canal, por su firma sin lo de dentro de las ramas. */
      if (CADENA_CALIENTE.rack) c.lista.forEach(b => { if (b && !b._sale && b._ramas && b._forma != null && !porForma.has(b._forma)) porForma.set(b._forma, b); });
      const orden = [], nuevos = [], siguen = [];
      for (const d of modelo) {
        /* Y la que dispara su cadena lateral desde otra pista (deshacer
           «cambiar la cadena lateral»: la firma no lleva `sc`). */
        const f = firmaDev(d), otra = !!(fzDev && fzDev.has(d.id)) || this.scOtra(d, porFirma.get(f), c.pista);
        let b = otra ? null : porFirma.get(f);
        if (!b || usadas.has(b)) {
          /* Una Cadena que sólo cambia por dentro sigue con su asa, con lo
             que suena en sus ramas. Con los mismos retardos de compensación
             por rama: si antes no los llevaba y ahora hacen falta, se monta
             otra. */
          b = esRack(d.type) && !otra ? porForma.get(firmaForma(d)) : null;
          if (b && (usadas.has(b) || b._conRetardo !== (!!this.pdcNodo && latTopeDev(d, sr) > 0))) b = null;
        }
        if (b) {
          porFirma.delete(b._firma); usadas.add(b); orden.push(b); siguen.push([b, d]);
          if (b._fant) { b._fant = null; b._vuelve = true; }      // (LATENCIA QUE SE QUEDA) vuelve: deshacer
          /* Cada rama de una Cadena que sigue se rehace como una cadena más:
             se añade a `canales`, que este bucle recorre también. Aunque no
             cambie nada, por lo que aún sale en rampa o cambia de sitio. */
          if (CADENA_CALIENTE.rack && b._ramas) {
            const padres = (c.padres || []).concat([b]);
            devRamas(d).forEach(rm => {
              const ra = b._ramas.find(r => r.id === rm.id);
              if (ra) canales.push({ modelo: rm.chain, lista: ra.lista, ini: ra.ini, fin: ra.fin, wk: c.wk, pista: c.pista, padres });
            });
          }
          continue;
        }
        const x = { _nuevo: d }; orden.push(x); nuevos.push(x); devsRecorrer({ chain: [d] }, y => { idsNuevos.add(y.id); });
      }
      planes.push({ c, orden, nuevos, siguen, fuera: c.lista.filter(b => orden.indexOf(b) < 0), quitar: [] });
    }
    /* 2 · LO QUE SE VA Y LO QUE CAMBIA DE SITIO, sonando: en dos tiempos.
       Primero sale en rampa (puenteado) y se queda donde estaba; cuando la
       rampa ha sonado (el reloj), se va, o cambia de sitio y vuelve a entrar
       en rampa (`_sale`, `_mueve`). Cambiar el orden de golpe es un salto: la
       señal pasa de f(g(x)) a g(f(x)) de una muestra a la siguiente. Lo que
       ha cambiado de sitio es lo que queda fuera de la subsecuencia creciente
       más larga de los sitios de antes; lo que ya se estaba moviendo, también. */
    const t0 = ctx.currentTime + (ctx.__nativo ? (ctx.adelSeg || 0) + 0.04 : 0.01);
    const desliza = n => n > 0 ? Math.min(PDC_RAMPA_MAX, Math.max(PDC_RAMPA_MIN, n / sr / PDC_DESLIZA)) : 0;
    const msRampa = (t0 - ctx.currentTime + 5 * TAU + 0.05) * 1000;
    let pendiente = 0, hay = false;
    for (const pl of planes) {
      const L = pl.c.lista, quietos = new Set();
      pl.rampas = [];
      for (const b of pl.fuera) {
        let choca = false;
        asasRecorrer([b], y => { if (y._dev && idsNuevos.has(y._dev.id)) { choca = true; return true; } });
        /* LATENCIA QUE SE QUEDA (12-dic-2026): ver `fantasmas()`. */
        if (!choca && b._fant) { quietos.add(b); continue; }
        if (!choca && !b._sale && b._pdcSeco && b._dev && this.playing && !(pl.c.padres && pl.c.padres.length)) {   // (no dentro de una Cadena: su rama compensa sola)
          b._fant = b._dev; quietos.add(b);
          if (b._on && b._wet) pl.rampas.push([b, false, true]);
          b._on = false;
          /* un plugin: su ventana, cerrada, y apagado cuando la rampa ha sonado
             (su ayudante ya no se despierta) */
          if (b.alEncender) setTimeout(() => { if (b._fant && !b._suelta) { try { b.alEncender(false); } catch (e) { globalThis.calla?.(e) } } }, msRampa);
          if (b.ventana) { try { b.ventana(false); } catch (e) { globalThis.calla?.(e) } }
          continue;
        }
        if (!choca && b._sale) {
          if (ahora < b._sale) { quietos.add(b); pendiente = Math.max(pendiente, b._sale - ahora); continue; }
        } else if (!choca && b._on && b._wet) {
          const T = b._pdcSeco && this.pdc && this.pdc.lat ? desliza(this.pdc.lat.get(b._dev.id) || 0) : 0;
          const ms = msRampa + T * 1000;
          b._sale = ahora + ms; quietos.add(b); pendiente = Math.max(pendiente, ms);
          if (!b._mueve) pl.rampas.push([b, false, true]);
          continue;
        }
        pl.quitar.push(b);
      }
      for (const [b, d] of pl.siguen) if (b._vuelve) {
        b._vuelve = false; b._on = !!d.on;
        if (b._on && b._wet) pl.rampas.push([b, true, false, plRelleno(b, sr)]);
        if (b.alEncender) { try { b.alEncender(b._on); } catch (e) { globalThis.calla?.(e) } }
      }
      const libres = pl.siguen.filter(([b]) => !b._mueve), fijos = new Set(cadCreciente(libres.map(([b]) => L.indexOf(b))).map(k => libres[k][0]));
      for (const [b] of pl.siguen) {
        if (fijos.has(b)) continue;
        if (!b._mueve) {
          if (!b._on || !b._wet) continue;                        // apagado: cambia de sitio ya
          b._mueve = ahora + msRampa; pl.rampas.push([b, false, false]);
        }
        if (ahora < b._mueve) { quietos.add(b); pendiente = Math.max(pendiente, b._mueve - ahora); continue; }
        b._mueve = 0; pl.rampas.push([b, b._on, false]);         // ya ha sonado la rampa: a su sitio, y entra
      }
      /* Lo que espera sigue en su sitio: detrás del que tenía delante. */
      if (quietos.size) {
        pl.orden = pl.orden.filter(b => !quietos.has(b));
        for (let i = 0; i < L.length; i++) {
          if (!quietos.has(L[i])) continue;
          let j = -1;
          for (let k = i - 1; k >= 0 && j < 0; k--) j = pl.orden.indexOf(L[k]);
          pl.orden.splice(j + 1, 0, L[i]);
        }
      }
      pl.recablea = pl.nuevos.length > 0 || pl.quitar.length > 0 || pl.orden.length !== L.length || pl.orden.some((b, i) => b !== L[i]);
      if (pl.recablea || pl.rampas.length) hay = true;
    }
    this._cadMotivo = '';
    if (!hay) { if (this.cadenasEncendido() && this.modOlvidar) this.modOlvidar(); return true; }
    /* 3 · LA COMPENSACIÓN con lo que va a quedar (lo nuevo, con su latencia
       declarada): si no cabe en los retardos montados, todo. */
    const pN = this.pdcCuenta(), dim = this._pdcDim;
    if (!this.pdcCaben(pN)) return todo('la compensación no cabe (' + [pN.tope, dim.tope, pN.activo, dim.activo, pN.activoS, dim.activoS].join(' ') + ')');
    /* Y lo que se desliza, suave: lo nuevo con latencia también entra con su
       vía seca deslizándose desde cero. Si no, todo, como antes. Lo de lo que
       se va no cuenta, salvo la vía seca de lo que sale en rampa, que suena. */
    const ignora = new Set();
    for (const pl of planes) for (const b of pl.fuera) asasRecorrer([b], y => {
      (y._pdcN || []).forEach(x => { if (!(y === b && b._sale && x === b._pdcSeco)) ignora.add(x); });
      if (y._scCon && y._scCon[2]) ignora.add(y._scCon[2]);
    });
    let salto = this.pdcSalto(pN, ignora);
    for (const pl of planes) for (const x of pl.nuevos) if (latTopeDev(x._nuevo, sr) > 0) salto = Math.max(salto, pN.lat.get(x._nuevo.id) || 0);
    if (salto > this.pdcSuave()) return todo('la compensación se mueve ' + Math.round(salto) + ' muestras de golpe');
    if (pN.tope > dim.topeBase) dim.topeBase = pN.tope;

    /* 4 · MONTAR Y CABLEAR. */
    const nuevas = new Set(), sueltas = [], toca = { ext: false, mod: false, sc: false };
    const tipos = (b, f) => asasRecorrer([b], y => { const tp = y._dev && y._dev.type; if (tp) f(tp, y); });
    const pistaAntes = ctx._pista;
    try {
      for (const pl of planes) {
        const c = pl.c, L = c.lista;
        pl.siguen.forEach(([b, d]) => { b._dev = d; if (b._ramas) { b._firma = firmaDev(d); b._forma = firmaForma(d); } });
        const padres = c.padres || [];
        if (pl.nuevos.length) {
          WK_DUENO = c.wk;
          if (ctx.__nativo) ctx._pista = c.pista;      // sus nodos, a la unidad de la pista
          for (const x of pl.nuevos) {
            const d = x._nuevo, b = this.montarDevice(d, true);    // nace puenteado
            /* Entra 50 ms después del cambio, como poco: lo que tiene una línea de
               retardo corta (un chorus) ya la ha llenado, y lo retrasado no
               entra de golpe dentro de la rampa. */
            if (d.on) {
              if (ctx.__nativo && d.type === 'plugin') this.cadEsperaListo(b);
              else cadRampa(b, true, t0 + 0.05 + (b._pdcSeco ? desliza(pN.lat.get(d.id) || 0) : 0));
            }
            pl.orden[pl.orden.indexOf(x)] = b;
            for (const P of padres) { (b._wk || []).forEach(n => P._wk.push(n)); (b._pdcN || []).forEach(n => P._pdcN.push(n)); }
            asasRecorrer([b], y => { nuevas.add(y); if (y.scIn && y._dev && y._dev.sc != null) toca.sc = true; });
            tipos(b, tp => { if (tp === 'extinsert') toca.ext = true; if (esModulador(tp) || esRack(tp)) toca.mod = true; });
          }
          WK_DUENO = null; if (ctx.__nativo) ctx._pista = pistaAntes;
        }
        if (pl.recablea) {
          /* Se sueltan SÓLO las aristas de la serie de antes: lo demás que
             cuelga de la cabeza (el grabador, la escucha) sigue donde está. */
          try { c.ini.disconnect(L.length ? L[0]._in : c.fin); } catch (e) { globalThis.calla?.(e) }
          L.forEach((b, i) => { try { b._out.disconnect(i + 1 < L.length ? L[i + 1]._in : c.fin); } catch (e) { globalThis.calla?.(e) } });
          for (const b of pl.quitar) {
            tipos(b, tp => { if (tp === 'extinsert') toca.ext = true; if (esModulador(tp) || esRack(tp)) toca.mod = true; });
            if (padres.length) {
              const wkB = new Set(b._wk || []), pdB = new Set(b._pdcN || []);
              for (const P of padres) { P._wk = (P._wk || []).filter(n => !wkB.has(n)); P._pdcN = (P._pdcN || []).filter(n => !pdB.has(n)); }
            }
            this.soltarAsa(b, c.wk); sueltas.push(b);
          }
          if (padres.length) toca.mod = true;           // las macros de la Cadena: sus destinos han cambiado de asa
          let last = c.ini;
          for (const b of pl.orden) { last.connect(b._in); last = b._out; }
          last.connect(c.fin);
          L.length = 0; pl.orden.forEach(b => L.push(b));
        }
        for (const [b, on, sale, mas] of pl.rampas) {
          cadRampa(b, on, t0 + (mas || 0));
          if (sale) tipos(b, tp => { if (esModulador(tp) || esRack(tp)) toca.mod = true; });   // lo que movía, a su sitio
        }
      }
    } finally { WK_DUENO = null; if (ctx.__nativo) ctx._pista = pistaAntes; }
    /* 5 · LO DE ALREDEDOR: la compensación nueva (lo que ha nacido, de cero a
       lo suyo, deslizado), la cadena lateral de lo nuevo, los plugins que ya
       no están, lo que movían los moduladores que se van, las vías de la
       automatización, los ExtInsert y las ventanas de Pd. */
    this.pdc = pN;
    if (toca.sc) this.conectarCadenasLaterales(nuevas);
    this.pdcAplicar(true);
    if (ctx.__nativo && ctx.__plVivos && sueltas.length) {
      const montados = new Set(), mira = b => { if (b && b._dev) montados.add(b._dev.id); };
      this.nodes.forEach(h => { asasRecorrer(asasCanal(h), mira); mira(h.inst); });
      asasRecorrer(this.masterDevs, mira);
      let menos = false;
      sueltas.forEach(b => asasRecorrer([b], y => { const id = y._dev && y._dev.id; if (id != null && !montados.has(id) && ctx.__plVivos.delete(id)) menos = true; }));
      if (menos) ctx._enviar({ o: 'pluginsVivos', l: [...ctx.__plVivos] });
    }
    if ((this.cadenasEncendido() || toca.mod) && this.modOlvidar) this.modOlvidar();
    this.autoOlvidarVias();
    if (this.playing) this.pushTransporte();
    if (toca.ext && typeof extConectar === 'function') extConectar();
    if (typeof pdGuiRevisar === 'function') pdGuiRevisar();
    if (this._cadTimer) { clearTimeout(this._cadTimer); this._cadTimer = 0; }
    if (pendiente > 0) this._cadTimer = setTimeout(() => { this._cadTimer = 0; try { this.rehacerCadenas(true); } catch (e) { console.error(e); } }, Math.ceil(pendiente) + 10);
    return true;
  }
  /* ======================================================================
     PISTAS EN CALIENTE (6-dic-2026)
     Poner o cambiar el instrumento de una pista, y crear, duplicar o quitar
     pistas, reconstruían el grafo entero (rebuild): sonando, cortaba las colas
     de las reverbs y los ecos de TODAS las pistas, dejaba a cero los
     compresores, soltaba las notas de las demás y volvía a planificar desde
     el cabezal. Era el corte de «crear dispositivos con el audio en marcha»
     que quedaba desde las CADENAS EN CALIENTE (que ya hacían los efectos).
     Aquí se rehace sólo lo que cambia, con las firmas de cada pista
     (`firmaPistas`, apuntadas en rebuild y aquí):
       · una pista NUEVA se monta como en rebuild (wireTrack y su salida), con
         sus retardos de compensación ya en su sitio, su cadena lateral, y lo
         suyo planificado desde el cabezal (`planificarPista`). En el motor
         nativo nace sin repartir otra vez: el motor la pone en un hilo;
       · una pista que SE VA sale en una rampa de 6 ms (la salida al bus, los
         envíos y la escucha previa) y se suelta cuando ha sonado
         (`pistasSoltar`, `soltarPista`), con la cadena lateral que salía de
         ella;
       · el INSTRUMENTO que cambia: el de antes suelta sus notas y sale en una
         rampa por una ganancia suya; el nuevo entra en su sitio y la pista se
         planifica otra vez desde el cabezal. La cadena, el fader, los envíos y
         las demás pistas siguen como estaban.
     Vuelve a rebuild() si cambia otra cosa de una pista (la salida, el VCA,
     congelarla…), un retorno o un VCA, el orden de las que siguen, si una
     pista que se va recibe a otra, con las Drum Aux (su pad sale de la mezcla
     de la caja), al cambiar a o desde una Cadena de instrumentos, o si la
     compensación no cabe o se mueve de golpe (como en rehacerCadenas).
     ====================================================================== */
  /* ======================================================================
     UN CAMBIO, SU PISTA (19-dic-2026)
     Con un proyecto grande, reconstruir el grafo entero es lo que corta: con
     200 pistas son unos 7.000 nodos y 8.300 conexiones nuevas, más de medio
     segundo de la página parada (el planificador también), y en el motor
     todo nace en frío. Y lo reconstruían cosas de UNA pista: cambiar su
     salida, meterla en un grupo nuevo, darle un VCA, la escucha previa,
     congelarla, la muestra de su instrumento, el preset de un plugin, su
     aparato MIDI… o enchufar un controlador MIDI. Ahora, con lo de PISTAS EN
     CALIENTE, se rehace sólo lo que cambia, y lo demás ni se toca:
       · ADÓNDE SALE (la salida física o el grupo): una salida al bus nueva,
         con su retardo, al destino de ahora; entra en un fundido de 6 ms
         mientras la de antes sale en el mismo fundido (`baja`/`sube`, desde
         pasado el adelanto, como las cadenas) y se suelta cuando ha sonado;
       · LA ESCUCHA PREVIA: su toma nace o se va, en el mismo fundido;
       · LO DEMÁS de una pista (sus VCA, congelarla o descongelarla, o lo que
         se pida con `rehacer({pistas})`): la pista se monta otra vez entera.
         Lo de antes sigue sonando hasta el fundido y sale por sus salidas
         (el bus, los envíos y la escucha) mientras lo nuevo entra por las
         suyas, con lo mismo planificado desde el cabezal: el cambio de una
         a otra suma 1. Lo que recibía de ella —las pistas de un grupo que se
         rehace, la cadena lateral que se disparaba con ella— pasa a lo nuevo.
         Con un plugin o un ExtInsert dentro, lo de antes se suelta en el
         acto (dos asas de un plugin no pueden sonar a la vez);
       · un VCA que llega o se va: su fuente nace o se para (cuando han
         salido las pistas que lo seguían);
       · el orden de las pistas ya no lo rehace todo (salvo con una Drum Aux,
         que se queda el pad la primera).
     Sigue rehaciéndolo todo: un retorno que cambia (salvo su cadena y su
     PRE/POST), una Drum Aux o la caja de la que sale, grabar en una pista que
     se rehace, y la compensación que no cabe o salta (como antes).
     `E.rehacer(o)` es la puerta: rehace lo que haya cambiado y además lo que
     se le pide (`o.pistas`, `o.inst`, `o.devs`: lo que cambia por dentro sin
     que se vea en las firmas, como la muestra de un instrumento), y si no se
     puede, rebuild(). `E.rehacerDev(dev)` busca dónde está un dispositivo.
     ====================================================================== */
  rehacer(o) {
    const set = x => x == null ? null : new Set(x instanceof Set ? [...x] : [].concat(x));
    this._forzar = o ? { pistas: set(o.pistas), inst: set(o.inst), devs: set(o.devs) } : null;
    try { return this.rehacerCadenas(); } finally { this._forzar = null; }
  }
  /* Un dispositivo que hay que montar otra vez (su muestra, su preset): el
     instrumento de su pista, o él en su cadena. En una cadena MIDI no hay
     nada en el grafo: como antes. */
  rehacerDev(dev) {
    if (!dev || !this.P) return this.rebuild();
    const P = this.P;
    for (const c of P.tracks.concat(P.returns, [P.master])) {
      let donde = null;
      devsRecorrer({ midiChain: c.midiChain }, y => { if (y === dev) { donde = 'midi'; return true; } });
      if (!donde && c.inst) devsRecorrer({ inst: c.inst }, y => { if (y === dev) { donde = 'inst'; return true; } });
      if (!donde) devsRecorrer({ chain: c.chain }, y => { if (y === dev) { donde = 'cadena'; return true; } });
      if (!donde) continue;
      if (donde === 'inst' && c !== P.master) return this.rehacer({ inst: [c.id] });
      if (donde === 'cadena') return this.rehacer({ devs: [dev.id] });
      break;
    }
    return this.rebuild();
  }
  /* El nivel de la salida al bus de una pista: el corte del solo de retorno
     (la misma cuenta que applyMix). */
  nivelBus(t) {
    const Pp = this.P, sol = x => soloEfectivo(x, Pp);
    return t.soloDisparo ? 0 : (!Pp.returns.some(sol) || sol(t)) ? 1 : 0;
  }
  /* Lo que ha cambiado desde lo montado, o `{no: motivo}`. Sin tocar nada. */
  pistasPlan(p) {
    p = p || this.P;
    const ctx = this.ctx, F = this._firmaP, fz = this._forzar || {};
    if (!ctx || this.offline || !F || !F.pistas || !cadenaCaliente(ctx)) return { no: 'apagado' };
    if (firmaRet(p) !== F.ret) return { no: 'cambia un retorno' };
    const vN = (p.vcas || []).map(v => v.id), vA = F.vcas || [];
    const vcasNuevos = vN.filter(id => !vA.includes(id)), vcasFuera = vA.filter(id => !vN.includes(id));
    const ids = (p.tracks || []).map(t => t.id), estan = new Set(ids);
    if ((p.tracks || []).some(t => t.daux) || [...F.pistas.values()].some(f => f[2])) {
      const quedan = ids.filter(id => F.pistas.has(id)), antes = [...F.pistas.keys()].filter(id => estan.has(id));
      if (quedan.some((id, i) => id !== antes[i])) return { no: 'cambia el orden de las pistas (con una Drum Aux)' };
    }
    const nuevas = p.tracks.filter(t => !F.pistas.has(t.id)), fuera = [...F.pistas.keys()].filter(id => !estan.has(id));
    const inst = [], ruta = [], cue = [], rehechas = [];
    const rack = d => !!(d && INSTS[d.type] && INSTS[d.type].esRack);
    for (const t of p.tracks) {
      const f = F.pistas.get(t.id);
      if (!f) continue;
      const h = this.nodes.get(t.id);
      if (!h) return { no: 'una pista sin montar' };
      const a = f[3], b = firmaPartes(t);
      const vcas = vcasDe(p, t).map(v => v.id).join(',');
      if (!a || a.resto !== b.resto || (fz.pistas && fz.pistas.has(t.id)) || vcas !== (h.vcaIds || []).join(',')) { rehechas.push(t); continue; }
      if (a.inst !== b.inst || (fz.inst && fz.inst.has(t.id))) {
        /* Una Cadena de instrumentos (la de antes o la nueva): la pista entera. */
        if (!h.cong && (rack(t.inst) || rack(h.inst && h.inst._dev))) { rehechas.push(t); continue; }
        inst.push(t);
      }
      if (a.ruta !== b.ruta) ruta.push(t);
      if (a.cue !== b.cue) cue.push(t);
    }
    /* Las Drum Aux: una nueva, una que se va o se rehace, o la caja de una que
       cambia de instrumento, se rehace o se va. */
    const rh = new Set(rehechas.map(t => t.id));
    if (nuevas.some(t => t.daux) || rehechas.some(t => t.daux || F.pistas.get(t.id)[2]) || fuera.some(id => F.pistas.get(id)[2])) return { no: 'una Drum Aux' };
    for (const t of p.tracks) {
      if (!t.daux) continue;
      const f = typeof dauxFuente === 'function' ? dauxFuente(t, p) : null, h = this.nodes.get(t.id);
      if ((f && (inst.some(x => x.id === f.t.id) || rh.has(f.t.id))) || (!f && h && h.padOk)) return { no: 'una Drum Aux' };
    }
    /* Grabando en una pista que se rehace (su toma cuelga de lo de antes). */
    if (rh.size && typeof REC !== 'undefined' && REC && REC.audio && REC.audio.some(e => e && e.t && rh.has(e.t.id))) return { no: 'grabando en una pista que se rehace' };
    /* Lo que salía a una pista que se va o se rehace: a otro sitio (su salida
       cambia), o al grupo nuevo (`reengancha`). */
    const sale = new Set(fuera), enRuta = new Set(ruta.map(t => t.id)), reengancha = [];
    for (const [id, h] of this.nodes) {
      if (sale.has(id) || rh.has(id) || enRuta.has(id) || h.destino == null) continue;
      if (rh.has(h.destino)) { reengancha.push(id); continue; }
      if (sale.has(h.destino)) {
        const t = p.tracks.find(x => x.id === id);
        if (!t) return { no: 'una pista sale a otra que se va' };
        ruta.push(t); enRuta.add(id);
      }
    }
    return { nuevas, fuera, inst, ruta, cue, rehechas, reengancha, vcasNuevos, vcasFuera };
  }
  /* Rehace lo que dice pistasPlan. '' si lo ha hecho; si no, por qué no (y
     no ha tocado nada). */
  rehacerPistas() {
    const pl = this.pistasPlan();
    if (pl.no) return pl.no;
    const ctx = this.ctx, sr = ctx.sampleRate, TAU = 0.006, ahora = performance.now();
    /* LA COMPENSACIÓN con las pistas de ahora, como en rehacerCadenas. Lo de
       las que se van no cuenta: ni sus retardos ni los de la cadena lateral
       que sale de ellas. Tampoco lo de antes de las que se rehacen, ni el
       retardo del bus de una salida que se deja o el de una escucha previa
       que se quita (UN CAMBIO, SU PISTA). */
    const pN = this.pdcCuenta(), dim = this._pdcDim;
    if (!this.pdcCaben(pN)) return 'la compensación no cabe';
    const sale = new Set(pl.fuera.concat(pl.rehechas.map(t => t.id))), ignora = new Set();
    for (const [id, h] of this.nodes) {
      if (sale.has(id)) (h._pdcN || []).forEach(x => ignora.add(x));
      asasRecorrer(asasCanal(h), b => { if (b._scCon && b._scCon[2] && (sale.has(id) || sale.has(b.scFuente))) ignora.add(b._scCon[2]); });
    }
    asasRecorrer(this.masterDevs || [], b => { if (b._scCon && b._scCon[2] && sale.has(b.scFuente)) ignora.add(b._scCon[2]); });
    const pdcDe = (h, n) => (n && (h._pdcN || []).find(x => x.n === n)) || null;
    for (const t of pl.ruta) { const h = this.nodes.get(t.id), x = h && h.out !== h.busOut ? pdcDe(h, h.out) : null; if (x) ignora.add(x); }
    for (const t of pl.cue) { const h = this.nodes.get(t.id); if (h && h.cuePdc) ignora.add(h.cuePdc); }
    const salto = this.pdcSalto(pN, ignora);
    if (salto > this.pdcSuave()) return 'la compensación se mueve ' + Math.round(salto) + ' muestras de golpe';
    if (dim && pN.tope > dim.topeBase) dim.topeBase = pN.tope;
    this.pdc = pN;
    /* Lo que sale en rampa se suelta cuando ha sonado: el adelanto, 40 ms de
       margen y la rampa (como en rehacerCadenas). Los fundidos empiezan
       pasado el adelanto (`T0`): lo de antes suena entero hasta entonces. */
    const hasta = ahora + ((ctx.__nativo ? (ctx.adelSeg || 0) + 0.04 : 0.01) + 5 * TAU + 0.05) * 1000;
    const T0 = ctx.currentTime + (ctx.__nativo ? (ctx.adelSeg || 0) + 0.04 : 0.005);
    const sal = this._pistasSalen || (this._pistasSalen = []), now = ctx.currentTime, pistaAntes = ctx._pista;
    const rampa = g => { if (g && g.gain) { try { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, TAU); } catch (e) { globalThis.calla?.(e) } } };
    const baja = g => { if (g && g.gain) { try { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, T0, TAU); } catch (e) { globalThis.calla?.(e) } } };
    const sube = (g, v) => { if (g && g.gain) { try { g.gain.cancelScheduledValues(0); g.gain.value = 0; g.gain.setTargetAtTime(v, T0, TAU); } catch (e) { globalThis.calla?.(e) } } };
    const entra = [];
    const esPlug = d => !!d && (d.type === 'plugin' || d.type === 'plugininst' || d.type === 'extinsert');
    const conPlug = h => { let s = esPlug(h.inst && h.inst._dev); if (!s) asasRecorrer(asasCanal(h), b => { if (esPlug(b._dev)) { s = true; return true; } }); return s; };
    /* 0 · LOS VCA QUE LLEGAN, antes que las pistas que los siguen (vcaMontar) */
    for (const id of pl.vcasNuevos) {
      const v = (this.P.vcas || []).find(x => x.id === id); if (!v) continue;
      const src = ctx.createConstantSource(); src.offset.value = dbToGain(v.vol || 0); src.start();
      (this.vcaNodos || (this.vcaNodos = new Map())).set(id, { src, v });
    }
    /* 1 · LAS QUE SE VAN */
    for (const id of pl.fuera) {
      const h = this.nodes.get(id); if (!h) continue;
      this.nodes.delete(id);
      [h.busOut, h.cueTap].concat(h.sends || []).forEach(rampa);
      if (h.inst && h.inst.panic) { try { h.inst.panic(); } catch (e) { globalThis.calla?.(e) } }
      sal.push({ h, id, hasta });
    }
    /* 1b · LAS QUE SE REHACEN: lo de antes, fuera de la lista, sigue sonando
       hasta el fundido (el aparato MIDI de una pista sin instrumento, no: el
       nuevo le toca lo mismo). */
    const viejas = new Map();
    for (const t of pl.rehechas) {
      const h = this.nodes.get(t.id); if (!h) continue;
      this.nodes.delete(t.id); viejas.set(t.id, h);
      [h.busOut, h.cueTap].concat((h.envSel || []).map(s => s.sel)).forEach(baja);
      if (h.inst && h.inst._midiOut && h.inst.panic) { try { h.inst.panic(); } catch (e) { globalThis.calla?.(e) } }
    }
    /* Sus retardos (y los de la cadena lateral que sale de ellas) se quedan
       como están mientras salen: ya no se deslizan con los demás. */
    if (ignora.size) this._pdcNodos = this._pdcNodos.filter(x => !ignora.has(x));
    /* 2 · EL INSTRUMENTO QUE CAMBIA */
    for (const t of pl.inst) {
      const h = this.nodes.get(t.id);
      if (!h || h.cong) continue;                 // congelada: no monta instrumento
      const viejo = h.inst;
      if (ctx.__nativo) ctx._pista = t.id;        // sus nodos, a la unidad de la pista
      const wkFuera = WK_DUENO; WK_DUENO = h._wk;
      try {
        if (viejo) {
          const g = ctx.createGain();
          try { viejo.out.disconnect(h.in); } catch (e) { try { viejo.out.disconnect(); } catch (e2) { globalThis.calla?.(e2) } }
          viejo.out.connect(g); g.connect(h.in);
          rampa(g);
          if (viejo.panic) { try { viejo.panic(); } catch (e) { globalThis.calla?.(e) } }
          sal.push({ h, inst: viejo, g, wk: h._wkInst || [], hasta });
        }
        if (this.montarInst(t, h)) h.inst.out.connect(h.in);
        h._sosIni = true;
      } finally { WK_DUENO = wkFuera; if (ctx.__nativo) ctx._pista = pistaAntes; }
    }
    /* 3 · LAS NUEVAS Y LAS QUE SE REHACEN, como en rebuild: todas montadas
       antes de conectar salidas (una puede salir a un grupo nuevo). Sus
       retardos nacen ya en su valor: no hay nada sonando por ahí todavía. */
    const montar = pl.nuevas.concat(pl.rehechas);
    const nuevasIds = new Set(montar.map(t => t.id)), asas = new Set(), pdcN = [];
    /* La cadena lateral que se disparaba con lo de antes de una que se
       rehace se suelta aquí y se conecta abajo a lo nuevo, con la de las
       nuevas. */
    const preViejos = new Set([...viejas.values()].map(h => h.preTap).filter(Boolean));
    if (preViejos.size) {
      const suelta = b => {
        if (!b._scCon || !preViejos.has(b._scCon[0])) return;
        const [f, a, x] = b._scCon; b._scCon = null; b.scFuente = null;
        try { f.disconnect(a); } catch (e) { globalThis.calla?.(e) }
        scFilSoltar(b);
        if (x) { try { x.n.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      };
      for (const [, h] of this.nodes) asasRecorrer(asasCanal(h), suelta);
      asasRecorrer(this.masterDevs || [], suelta);
    }
    montar.forEach(t => this.wireTrack(t, null, false));
    if (montar.length) this.conectarSalidas(montar);
    for (const t of montar) {
      const h = this.nodes.get(t.id); if (!h) continue;
      (h._pdcN || []).forEach(x => pdcN.push(x));
      asasRecorrer(asasCanal(h), b => { asas.add(b); });
    }
    /* La cadena lateral: la de las nuevas, y la de las demás que se dispara
       con una nueva (deshacer «eliminar pista») o con una que se rehace. */
    const mira = b => { if (b.scIn && b._dev && nuevasIds.has(b._dev.sc) && !b._scCon) asas.add(b); };
    for (const [id, h] of this.nodes) if (!nuevasIds.has(id)) asasRecorrer(asasCanal(h), mira);
    asasRecorrer(this.masterDevs || [], mira);
    /* 3b · LAS PISTAS DE UN GRUPO QUE SE REHACE: también al grupo nuevo, sin
       fundido suyo (el del grupo hace el cambio); del de antes se sueltan
       cuando ha salido. */
    for (const id of pl.reengancha) {
      const h = this.nodes.get(id), hv = h && viejas.get(h.destino), hn = h && this.nodes.get(h.destino);
      if (!h || !hv || !hn || !hn.in || !h.out) continue;
      h.out.connect(hn.in);
      sal.push({ desengancha: [h.out, hv.in], hasta });
    }
    /* 3c · ADÓNDE SALE: una salida al bus nueva, con su retardo, al destino
       de ahora; la de antes sale en el fundido. */
    const nP0 = this._pdcNodos.length;
    for (const t of pl.ruta) {
      const h = this.nodes.get(t.id); if (!h || !h.post || !h.busOut) continue;
      const v = { busOut: h.busOut, out: h.out, spOut: h.spOut, pdc: h.out !== h.busOut ? pdcDe(h, h.out) : null };
      baja(v.busOut);
      if (v.pdc) h._pdcN = h._pdcN.filter(x => x !== v.pdc);
      /* La salida al bus, de la pista (como en wireTrack); su retardo y lo
         demás de conectarSalidas, de nadie (como en rebuild). */
      if (ctx.__nativo) ctx._pista = t.id;
      let bo;
      try { bo = ctx.createGain(); bo.gain.value = 0; h.post.connect(bo); }
      finally { if (ctx.__nativo) ctx._pista = pistaAntes; }
      h.busOut = h.out = bo; h.spOut = null; delete h.destino;
      this.conectarSalidas([t]);
      entra.push([bo, this.nivelBus(t), h]);
      sal.push({ h, ruta: v, hasta });
    }
    /* 3d · LA ESCUCHA PREVIA que llega o se va */
    for (const t of pl.cue) {
      const h = this.nodes.get(t.id); if (!h) continue;
      if (h.cueTap) {
        baja(h.cueTap);
        if (h.cuePdc) h._pdcN = h._pdcN.filter(x => x !== h.cuePdc);
        sal.push({ h, cue: { tap: h.cueTap, pdc: h.cuePdc, pre: h.preTap }, hasta });
        h.cueTap = null; h.cuePdc = null;
      }
      if (!t.cue) continue;
      const pf = this._pdcDueno; this._pdcDueno = h._pdcN;
      if (ctx.__nativo) ctx._pista = t.id;
      try { this.montarCue(t, h); } finally { this._pdcDueno = pf; if (ctx.__nativo) ctx._pista = pistaAntes; }
      if (h.cueTap) entra.push([h.cueTap, 1]);
    }
    for (let k = nP0; k < this._pdcNodos.length; k++) pdcN.push(this._pdcNodos[k]);
    if (asas.size) {
      const pf = this._pdcDueno; this._pdcDueno = pdcN;
      try { this.conectarCadenasLaterales(asas); } finally { this._pdcDueno = pf; }
    }
    pdcN.forEach(x => { try { x.n.delayTime.value = Math.min(Math.max(0, +x.valor(pN) || 0) / sr, x.n.delayTime.maxValue); } catch (e) { globalThis.calla?.(e) } });
    this.pdcAplicar(true);
    /* 4 · LO DE ALREDEDOR. La mezcla de lo nuevo, y después los fundidos de
       entrada (applyMix pone la salida al bus en el acto). */
    if (montar.length) this.applyMix(new Set(montar.map(t => t.id)));   // SÓLO LO QUE CAMBIA
    for (const t of pl.rehechas) {
      const h = this.nodes.get(t.id); if (!h) continue;
      entra.push([h.busOut, this.nivelBus(t), h]);
      if (h.cueTap) entra.push([h.cueTap, 1]);
      (h.envSel || []).forEach(s => { entra.push([s.sel, 1]); Object.assign(s, { ini: T0, fin: T0 + 5 * TAU, de: 0, a: 1 }); });
    }
    /* Lo de antes de las que se rehacen: con un plugin o un ExtInsert, fuera
       ya (en el mismo lote que lo nuevo); si no, cuando ha sonado el fundido.
       Y los VCA que se van, cuando han salido las pistas que los seguían. */
    let plug = false;
    for (const [id, h] of viejas) {
      if (conPlug(h)) { plug = true; this.soltarPista(h, id); }
      else sal.push({ h, id, hasta });
    }
    for (const id of pl.vcasFuera) {
      const x = this.vcaNodos && this.vcaNodos.get(id); if (!x) continue;
      this.vcaNodos.delete(id); sal.push({ vca: x, hasta });
    }
    if (this.modOlvidar) this.modOlvidar();
    this.autoOlvidarVias();
    if (this.playing) { this.pushTransporte(); pl.inst.concat(montar).forEach(t => this.planificarPista(t)); }
    if (this.onRebuild) this.onRebuild();
    /* Los fundidos de entrada, lo último: applyMix (también el de
       modOlvidar) pone la salida al bus desde ahora. `_fundeBus`: desde
       dónde la sigue poniendo applyMix mientras entra. */
    entra.forEach(([g, v, h]) => { sube(g, v); if (h) h._fundeBus = T0; });
    if (plug) this.plVivosRevisar();
    this._firmaResto = firmaResto(this.P); this._firmaP = firmaPistas(this.P);
    this.pistasProgramar();
    return '';
  }
  /* Lo planificado de una pista, otra vez desde el cabezal hasta donde llega
     el planificador (como schedule, con el bucle, sólo esa pista y sin la
     automatización, que va por vías). */
  planificarPista(t) {
    if (!this.playing) return;
    /* UN CAMBIO, SU PISTA: una pista que se monta otra vez estrena lector, y
       vacío: lo de sus clips de audio (que el planificador apunta por clip y
       pase, y por vuelta en el Lanzador) se le manda otra vez. */
    const h = this.nodes.get(t.id);
    if (h && h.warp) {
      const pre = (t.clips || []).concat(congClips(t)).map(c => c.id + '#' + this.pass);
      [...this.scheduled].forEach(k => { if (pre.some(x => k.startsWith(x))) this.scheduled.delete(k); });
      this.lzOlvidar(null, new Set([t]));
    }
    const L = this.P.loop, fin = this.schedLB, lb0 = this.linearBeat();
    /* Los tramos de ahora a lo ya planificado, partidos en la vuelta del
       bucle como en schedule(). Si schedule() ya ha dado la vuelta (el
       pase ya es el siguiente), lo de antes de ella es del pase anterior:
       con el pase de ahora, lo de después de la vuelta salía repetido y no
       se mandaba (la pista rehecha justo antes de la vuelta se quedaba muda
       hasta la siguiente). */
    const tramos = [];
    let lb = lb0, guard = 0;
    while (lb < fin - 1e-9 && guard++ < 64) {
      const pb = this.mapBeat(lb);
      let seg = fin - lb, vuelta = false;
      if (L.on && L.b > L.a && pb < L.b && L.b - pb <= seg) { seg = L.b - pb; vuelta = true; }
      tramos.push([pb, seg, lb, vuelta]);
      lb += Math.max(seg, 1e-9);
    }
    const pase = this.pass;
    this.pass = pase - tramos.filter(x => x[3]).length;
    try {
      for (const [pb, seg, l, vuelta] of tramos) {
        if (seg > 1e-9) this.scheduleSegment(pb, pb + seg, l, { pista: t });
        if (vuelta) this.pass++;
      }
    } finally { this.pass = pase; }
  }
  pistasProgramar() {
    if (this._pistasTimer) { clearTimeout(this._pistasTimer); this._pistasTimer = 0; }
    const l = this._pistasSalen; if (!l || !l.length) return;
    const ms = Math.max(0, Math.min(...l.map(x => x.hasta)) - performance.now());
    this._pistasTimer = setTimeout(() => { this._pistasTimer = 0; try { this.pistasSoltar(false); } catch (e) { console.error(e); } }, Math.ceil(ms) + 10);
  }
  /* Suelta lo que ya ha salido en rampa; con `todo`, todo (rebuild). */
  pistasSoltar(todo) {
    const l = this._pistasSalen; if (!l || !l.length) return;
    const ahora = performance.now(), quedan = [];
    let solto = false;
    for (const x of l) {
      if (!todo && x.hasta > ahora) { quedan.push(x); continue; }
      solto = true;
      /* UN CAMBIO, SU PISTA: un VCA que se va, lo que salía al grupo de antes,
         la salida al bus que se deja y la escucha previa que se quita. */
      if (x.vca) { try { x.vca.src.stop(); } catch (e) { globalThis.calla?.(e) } try { x.vca.src.disconnect(); } catch (e) { globalThis.calla?.(e) } continue; }
      if (x.desengancha) { try { x.desengancha[0].disconnect(x.desengancha[1]); } catch (e) { globalThis.calla?.(e) } continue; }
      if (x.ruta) {
        const v = x.ruta;
        try { x.h.post.disconnect(v.busOut); } catch (e) { globalThis.calla?.(e) }
        try { v.busOut.disconnect(); } catch (e) { globalThis.calla?.(e) }
        if (v.out && v.out !== v.busOut) { try { v.out.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        if (v.spOut) this.soltarPar(v.spOut);
        continue;
      }
      if (x.cue) {
        const c = x.cue;
        try { c.pre.disconnect(c.tap); } catch (e) { globalThis.calla?.(e) }
        try { c.tap.disconnect(); } catch (e) { globalThis.calla?.(e) }
        if (c.pdc) { try { c.pdc.n.disconnect(); } catch (e) { globalThis.calla?.(e) } }
        continue;
      }
      if (x.inst) {
        try { x.inst.out.disconnect(); } catch (e) { globalThis.calla?.(e) }
        try { x.g.disconnect(); } catch (e) { globalThis.calla?.(e) }
        const mios = new Set(x.wk), W = x.h._wk || [];
        for (let i = W.length - 1; i >= 0; i--) if (mios.has(W[i])) W.splice(i, 1);
        finWorklets(x.wk);
      } else this.soltarPista(x.h, x.id);
    }
    this._pistasSalen = quedan;
    if (todo) return;
    if (solto) this.plVivosRevisar();
    this.pistasProgramar();
  }
  /* Lo que hace rebuild() con cada pista al tirar el grafo, para una sola;
     y la cadena lateral que salía de ella. */
  soltarPista(h, id) {
    try {
      h.out && h.out.disconnect(); h.in && h.in.disconnect();
      if (h.busOut) { try { h.busOut.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      if (h.gain && h.gain !== h.out) { try { h.gain.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      (h.vcaG || []).forEach(g => { try { g.disconnect(); } catch (e) { globalThis.calla?.(e) } });
      /* La fuente del VCA sigue (es de todas sus pistas): se suelta lo que
         sale de ella hacia esta, o seguiría alimentando lo de la pista vieja. */
      (h.vcaCtl || []).forEach(([s, c, g]) => { try { if (c !== s) s.disconnect(c); else s.disconnect(g.gain); } catch (e) { globalThis.calla?.(e) } });
      (h.sends || []).forEach(g => { try { g.disconnect(); } catch (e) { globalThis.calla?.(e) } });
      if (h.warp) { h.warp.port.postMessage({ t: 'clear' }); h.warp.disconnect(); }
      if (h.inst) { if (h.inst.panic) h.inst.panic(); h.inst.out.disconnect(); }
      if (h.spOut) this.soltarPar(h.spOut);
      if (h.cueTap) { try { h.cueTap.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      if (h.crudo) { try { h.crudo.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      if (h.preTap) { try { h.preTap.disconnect(); } catch (e) { globalThis.calla?.(e) } }
      asasCanal(h).forEach(b => this.soltarAsa(b, null));     // con las de dentro de una Cadena de instrumentos
    } catch (e) { globalThis.calla?.(e) }
    const quita = new Set(h._pdcN || []);
    /* Por su toma y no por el id: una pista que se rehace (UN CAMBIO, SU
       PISTA) tiene el mismo id, y lo que ya se dispara con lo nuevo se queda. */
    const mira = b => {
      if (!b._scCon || !h.preTap || b._scCon[0] !== h.preTap) return;
      const [f, a, x] = b._scCon; b._scCon = null; b.scFuente = null;
      try { f.disconnect(a); } catch (e) { globalThis.calla?.(e) }
      scFilSoltar(b);
      if (x) quita.add(x);
    };
    this.nodes.forEach(o => asasRecorrer(asasCanal(o), mira));
    asasRecorrer(this.masterDevs || [], mira);
    quita.forEach(x => { try { x.n.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    if (quita.size) this._pdcNodos = this._pdcNodos.filter(x => !quita.has(x));
    finWorklets(h._wk);
  }
  /* Los plugins que ya no están montados (ni saliendo en rampa): sus
     ayudantes se cierran (fase 5). */
  plVivosRevisar() {
    const ctx = this.ctx;
    if (!ctx || !ctx.__nativo || !ctx.__plVivos) return;
    const montados = new Set(), mira = b => { if (b && b._dev) montados.add(b._dev.id); };
    this.nodes.forEach(h => { asasRecorrer(asasCanal(h), mira); mira(h.inst); });
    asasRecorrer(this.masterDevs || [], mira);
    (this._pistasSalen || []).forEach(x => { if (x.inst) mira(x.inst); else { asasRecorrer(asasCanal(x.h), mira); mira(x.h.inst); } });
    let menos = false;
    [...ctx.__plVivos].forEach(id => { if (!montados.has(id)) { ctx.__plVivos.delete(id); menos = true; } });
    if (menos) ctx._enviar({ o: 'pluginsVivos', l: [...ctx.__plVivos] });
  }
  /* UN PLUGIN RECIÉN PUESTO (motor nativo): mientras carga, el motor lo deja
     pasar, y al estar listo pasa a procesar de una muestra a la siguiente:
     un chasquido. Se queda puenteado hasta que su ayudante dice que está
     listo (o enganchado, o que ha fallado: plLlega llama a `_alListo`), y
     entonces entra en rampa, cuando su latencia ya se ha deslizado. Si en
     15 s no dice nada, entra igual. */
  cadEsperaListo(b) {
    let hecho = false, to = 0;
    const entra = () => {
      if (hecho) return; hecho = true; b._alListo = null; clearTimeout(to);
      const ctx = this.ctx;
      if (!ctx || b._suelta || b._sale || b._fant || b._mueve || !b._on || !b._wet) return;
      const n = b._lat || 0, T = n > 0 ? Math.min(PDC_RAMPA_MAX, Math.max(PDC_RAMPA_MIN, n / ctx.sampleRate / PDC_DESLIZA)) : 0;
      cadRampa(b, true, ctx.currentTime + ((ctx.__nativo && ctx.adelSeg) || 0) + 0.04 + T);
    };
    to = setTimeout(entra, 15000);
    b._alListo = entra;
  }
  /* El encendido de cada asa montada, como diga su dispositivo: deshacer trae
     el modelo de antes sin pasar por setDeviceOn. Dice si ha cambiado un
     modulador o una Cadena (lo que movían vuelve a su sitio: modOlvidar). */
  cadenasEncendido() {
    const t = this.ctx.currentTime + ((this.ctx.__nativo && this.ctx.adelSeg) || 0);
    let mod = false;
    const ver = b => {
      if (!b || !b._wet || !b._dev || b._sale || b._fant || b._mueve || b._alListo || b._on == null) return;
      const on = !!b._dev.on;
      if (on === b._on) return;
      b._on = on; cadRampa(b, on, t + (on ? plRelleno(b, this.ctx.sampleRate) : 0));
      if (b.alEncender) { try { b.alEncender(on); } catch (e) { globalThis.calla?.(e) } }
      if (esModulador(b._dev.type) || esRack(b._dev.type)) mod = true;
    };
    this.nodes.forEach(h => asasRecorrer(asasCanal(h), ver));
    asasRecorrer(this.masterDevs, ver);
    return mod;
  }
  /* Soltar un asa que sale de su cadena sin reconstruir: sus conexiones, su
     cadena lateral, sus retardos de compensación y sus worklets (que salen
     también de la lista del canal, `wk`). Los nodos se los lleva el
     recolector (y en el motor nativo, `libre`), como al reconstruir. */
  soltarAsa(b, wk) {
    [b.out, b.in, b._in, b._out].forEach(n => { try { if (n) n.disconnect(); } catch (e) { globalThis.calla?.(e) } });
    const pdcs = new Set(b._pdcN || []);
    asasRecorrer([b], y => {
      if (!y._scCon) return;
      const [f, a, x] = y._scCon; y._scCon = null;
      try { f.disconnect(a); } catch (e) { globalThis.calla?.(e) }
      scFilSoltar(y);
      if (x) pdcs.add(x);
    });
    if (pdcs.size) {
      pdcs.forEach(x => { try { x.n.disconnect(); } catch (e) { globalThis.calla?.(e) } });
      this._pdcNodos = this._pdcNodos.filter(x => !pdcs.has(x));
    }
    if (wk && b._wk && b._wk.length) { const mios = new Set(b._wk); for (let i = wk.length - 1; i >= 0; i--) if (mios.has(wk[i])) wk.splice(i, 1); }
    finWorklets(b._wk);
    b._suelta = true;
  }

  applyMix(solo) {
    const t0 = this.ctx.currentTime, TAU = 0.006;
    // rampa corta en vez de asignación directa: el salto a cero en una muestra
    // era un clic garantizado sobre material sostenido
    /* Fuera de línea el tiempo arranca en 0 y setTargetAtTime es exponencial:
       nunca llega a cero, así que una rampa de 6 ms deja pasar los primeros
       milisegundos de lo que debería estar mudo. En un stem eso es un fantasma
       de toda la mezcla al principio del archivo. Offline se fija de golpe: no
       hay nadie escuchando el clic. */
    const set = this.offline
      ? (param, v) => { try { param.cancelScheduledValues(0); } catch (e) { globalThis.calla?.(e) } param.value = v; }
      : (param, v) => { try { param.setTargetAtTime(v, t0, TAU); } catch (e) { param.value = v; } };
    /* DOS solos distintos, y conviene no mezclarlos. El de PISTA calla a las
       demás pistas enteras, envíos incluidos. El de RETORNO no calla ninguna
       pista: corta el camino directo de todas al bus y deja que sigan
       alimentando los retornos, que es lo que se quiere oír. */
    /* Con VCA, el solo y el mute de un canal son los suyos MÁS los de cada
       VCA que sigue (`soloEfectivo`, `muteEfectivo`). */
    const Pp = this.P, sol = t => soloEfectivo(t, Pp), mud = t => muteEfectivo(t, Pp);
    const soloTrk = this.P.tracks.some(sol);
    const soloRet = this.P.returns.some(sol);
    /* SÓLO LO QUE CAMBIA (20-dic-2026): `solo`, los ids de los canales a los
       que mandar la mezcla. Con 200 pistas, la mezcla entera son 1.800
       órdenes al motor, y cambiar la salida de una pista o deshacer las
       mandaba todas (el hilo 0 del motor las aplica dentro de su bloque: el
       parón). Con algún solo, ahora o la vez anterior, todos: un solo cambia
       lo que suena en las demás. Sin `solo`, como siempre. */
    const haySolo = soloTrk || soloRet;
    if (solo && (haySolo || this._haySolo)) solo = null;
    this._haySolo = haySolo;
    /* Un grupo suena si está en solo O si lo está alguna de las pistas que
       pasan por él. Sin esto, poner en solo la caja la dejaba muda: su grupo
       no estaba en solo y cortaba justo por donde tenía que pasar. */
    const conSolo = new Set();
    if (soloTrk) this.P.tracks.forEach(t => {
      if (!sol(t)) return;
      let d = t.dest, saltos = 0;
      while (d != null && saltos++ < 64) {
        if (conSolo.has(d)) break;
        conSolo.add(d);
        const g = this.P.tracks.find(x => x.id === d);
        d = g ? g.dest : null;
      }
    });
    /* Y al revés: una pista suena si está en solo algún grupo por el que
       pasa. El solo de un grupo es el solo de lo que suena en él, y lo que
       suena en un grupo son las pistas que le llegan: callarlas —como pasaba
       hasta el 25-sep-2026— era dejar el grupo en solo y mudo. Se sube por la
       cadena de destinos, con grupos dentro de grupos. */
    const bajoSolo = new Set();
    if (soloTrk) this.P.tracks.forEach(t => {
      let d = t.dest, saltos = 0;
      while (d != null && saltos++ < 64) {
        const g = this.P.tracks.find(x => x.id === d);
        if (!g) break;
        if (sol(g)) { bajoSolo.add(t.id); break; }
        d = g.dest;
      }
    });
    this.P.tracks.forEach(t => {
      if (solo && !solo.has(t.id)) return;
      const h = this.nodes.get(t.id); if (!h) return;
      const audible = !mud(t) && (!soloTrk || sol(t) || conSolo.has(t.id) || bajoSolo.has(t.id));
      // el activador va en su propio nodo, antes del tap de envíos: así el solo
      // también silencia lo que la pista manda a los retornos en modo PRE
      if (h.mute) set(h.mute.gain, audible ? 1 : 0);
      if (h.crudo && !this.autoActivo(t, 'vol')) set(h.crudo.gain, audible ? dbToGain(t.vol) : 0);
      // el corte del solo de retorno, después del fader: la pista deja de sumar
      // al bus pero sus envíos siguen llegando al retorno que está en solo
      /* `soloDisparo`: la fuente de una cadena lateral en un render CRUDO
         (congelar): tiene que sonar para disparar, pero no sale. */
      /* UN CAMBIO, SU PISTA: una salida al bus que está entrando en su
         fundido (rehacerPistas) va a su nivel desde donde empieza el fundido. */
      if (h.busOut) {
        const vB = t.soloDisparo ? 0 : (!soloRet || sol(t)) ? 1 : 0;
        if (!this.offline && h._fundeBus > t0) { try { h.busOut.gain.setTargetAtTime(vB, h._fundeBus, TAU); } catch (e) { set(h.busOut.gain, vB); } }
        else set(h.busOut.gain, vB);
      }
      // los parámetros con carril los lleva la automatización; pisarlos aquí
      // borraría las rampas ya programadas
      /* CONSOLE 1 UNIDO: el nivel y el paneo los pone su plugin; los de aquí,
         neutros (ver «CONSOLE 1, EL PLUGIN, UNIDO AL MEZCLADOR»). */
      const c1 = c1pAplicar(this, t, h.gain.gain, h.pan.pan, h.panLey && h.panLey.gain, set);
      if (!c1 && !this.autoActivo(t, 'vol')) set(h.gain.gain, dbToGain(t.vol));
      if (!c1 && !this.autoActivo(t, 'pan')) {
        set(h.pan.pan, t.pan);
        if (h.panLey) set(h.panLey.gain, this.panLey(t.pan));
      }
      h.sends.forEach((g, i) => {
        if (this.autoActivo(t, 'send' + i)) return;
        set(g.gain, (t.sends[i] > 0.001 ? dbToGain(-60 + (t.sends[i] || 0) * 60) : 0));
      });
    });
    this.P.returns.forEach(r => {
      if (solo && !solo.has(r.id)) return;
      const h = this.nodes.get(r.id); if (!h) return;
      // un solo de PISTA no calla los retornos: lo que la pista en solo mande
      // a la reverberación tiene que oírse. Sólo los calla otro retorno en solo
      if (h.mute) set(h.mute.gain, (!mud(r) && (!soloRet || sol(r))) ? 1 : 0);
      /* Un retorno que dispara la cadena lateral de una pista que se congela:
         suena, pero no sale (ver `congFuentes`). */
      if (h.busOut) set(h.busOut.gain, r.soloDisparo ? 0 : 1);
      const c1 = c1pAplicar(this, r, h.gain.gain, h.pan.pan, h.panLey && h.panLey.gain, set);   // CONSOLE 1 UNIDO
      if (!c1 && !this.autoActivo(r, 'vol')) set(h.gain.gain, dbToGain(r.vol));
      if (!c1 && !this.autoActivo(r, 'pan')) {
        set(h.pan.pan, r.pan);
        if (h.panLey) set(h.panLey.gain, this.panLey(r.pan));
      }
    });
    if (solo && !solo.has('master')) return;
    const c1m = c1pAplicar(this, this.P.master, this.masterGain.gain, this.masterPan && this.masterPan.pan, this.masterPanLey && this.masterPanLey.gain, set);   // CONSOLE 1 UNIDO
    if (!c1m && !this.autoActivo(this.P.master, 'vol')) set(this.masterGain.gain, dbToGain(this.P.master.vol));
    if (this.oir && !this.autoActivo(this.P.master, 'vol')) set(this.oir.crudoVol.gain, dbToGain(this.P.master.vol));
    /* Los VCA, por su id en el proyecto de AHORA: deshacer trae objetos nuevos. */
    (this.P.vcas || []).forEach(v => { const x = this.vcaNodos && this.vcaNodos.get(v.id); if (x && !this.autoActivo(v, 'vol')) set(x.src.offset, dbToGain(v.vol)); });
    if (!c1m && this.masterPan && !this.autoActivo(this.P.master, 'pan')) {
      set(this.masterPan.pan, this.P.master.pan || 0);
      if (this.masterPanLey) set(this.masterPanLey.gain, this.panLey(this.P.master.pan || 0));
    }
  }

  /* La regla se lee del proyecto DE ESTE motor, no del global: un render
     offline trabaja sobre una copia y tiene que salir con la suya. */
  panLey(pan) {
    return panLeyFactor(pan, PAN_LEYES[Math.round((this.P && this.P.panLaw) || 0)] || 0);
  }

  /* En DUSKing, siempre en coma flotante: cuantizar corta en 0 dBFS, y sus
     medidores tienen que ver lo que pasa de ahí, que es lo que se publicaría. */
  setBitDepth(b) { this.bit.port.postMessage({ bits: b >= 32 || DUSK ? 0 : b }); }

  pushBuf(node, id, buf) {
    /* Las muestras de Romplakt no las lee ningún clip: copiarlas a cada pista
       de audio sería duplicar una librería entera por pista. */
    if (typeof rmpEsSuya === 'function' && rmpEsSuya(id)) return;
    /* Un audio del disco viaja sin canales (CLIPS DEL DISCO). */
    if (buf && buf.disco) { clipDiscoAlNodo(this.ctx, node, id, buf); (node._bufs || (node._bufs = new Set())).add(id); return; }
    /* AUDIO COMPARTIDO (19-dic-2026, proyecto grande): con el motor nativo
       (o el de Chrome en hilos) que lo sabe hacer, el audio va al motor una
       vez y el lector recibe su número: antes, una copia por pista (82 pistas
       con los mismos 8 audios, 252 MB). Ver bufDeRef en grafo.js. */
    const c = this.ctx;
    if (c && c.__nativo && c.motorInfo && c.motorInfo.bufRef && typeof c._bufRef === 'function' && buf && buf.getChannelData) {
      node.port.postMessage({ t: 'buf', id, ref: c._bufRef(buf), len: buf.length, sr: buf.sampleRate });
      (node._bufs || (node._bufs = new Set())).add(id);
      return;
    }
    const ch = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(new Float32Array(buf.getChannelData(c)));
    node.port.postMessage({ t: 'buf', id, ch: ch.map(x => x.buffer), len: buf.length, sr: buf.sampleRate }, ch.map(x => x.buffer));
    (node._bufs || (node._bufs = new Set())).add(id);
  }
  /* CADA LECTOR, CON SUS AUDIOS (12-oct-2026). Un `warp-proc` guarda copia
     propia de cada muestra que recibe; antes recibía todas las del proyecto y
     la memoria era pistas × audio. Ahora, al montarse, las de sus clips del
     arreglo y del Lanzador (`bufsDePista`), y cualquier otra justo antes del
     primer evento que la lee (`asegurarBuf`, delante del `evs` del
     planificador). Una que ya tiene no se vuelve a copiar. */
  bufsDePista(t) {
    const s = new Set();
    if (t.cong && t.cong.bufId) s.add(t.cong.bufId);      // CONGELAR
    (t.clips || []).forEach(c => { if (c && c.bufId) s.add(c.bufId); });
    (t.slots || []).forEach(c => { if (c && c.bufId) s.add(c.bufId); });
    return s;
  }
  asegurarBuf(node, id) {
    if (!node || !id || (node._bufs && node._bufs.has(id))) return;
    const buf = this.bufs.get(id);
    if (buf) this.pushBuf(node, id, buf);
  }
  registerBuffer(id, buf) {
    this.bufs.set(id, buf);
    this.nodes.forEach((h, tid) => {
      /* A los lectores, sólo si su pista lo usa; si no, llegará cuando haga
         falta. Si ya lo tenían —el mismo id con otro audio—, se renueva. */
      if (h.warp) {
        const t = this.P && [...(this.P.tracks || [])].find(x => x.id === tid);
        if ((h.warp._bufs && h.warp._bufs.has(id)) || (t && this.bufsDePista(t).has(id))) this.pushBuf(h.warp, id, buf);
      }
      if (h.inst && h.inst.setBuffers) h.inst.setBuffers(this.bufs);
      /* Trashpler recibe su muestra al montarse la pista, si el motor ya la
         tiene. Al EXPORTAR no la tiene: `renderRango` monta el motor y
         registra las muestras después, así que salía mudo en la
         mezcla exportada —desde siempre—. Ahora la recibe cuando llega. */
      if (h.inst && h.inst._dev && h.inst._dev.sampleBufId === id && 'buf' in h.inst) h.inst.buf = clipDiscoInst(buf, id);
    });
  }
  /* Contrapartida de registerBuffer: sin esto una muestra que ya no usa nadie
     seguía viva en el motor y, peor, duplicada dentro de cada nodo de warp. */
  unregisterBuffer(id) {
    /* Uno del disco suelta además sus páginas, en cualquier nodo. */
    const ib = this.bufs.get(id), fid = ib && ib.disco ? ib.disco.fid : 0;
    this.bufs.delete(id);
    this.nodes.forEach(h => {
      if (h.warp) { try { h.warp.port.postMessage({ t: 'bufDel', id, fid }); } catch (e) { globalThis.calla?.(e) } if (h.warp._bufs) h.warp._bufs.delete(id); }
      if (h.inst && h.inst.setBuffers) h.inst.setBuffers(this.bufs);
    });
  }

  /* ---- transporte ---- */
  play(fromBeat, t0) {
    /* EL PLAY DE CALENTAR (reloj-del-planificador.js): uno de verdad lo corta y la salida vuelve ya. */
    if ((this.calentando || (this.ctx && this.ctx.callado)) && typeof calentarFin === 'function') calentarFin('play');
    if (this.playing) this.stop();
    this.limpiarAutomatizacion();
    this.startBeat = fromBeat != null ? fromBeat : (this.P.loop.on ? this.P.loop.a : 0);
    /* `t0`, cuándo empieza a sonar: lo da Ableton Link para caer en fase con
       la sesión (`linkT0`), hasta un compás después. Sin él, ya. */
    /* (6f) Con el motor nativo calculando pistas por delante, lo que se
       programe tiene que llegarles antes de que lo calculen: el arranque, con
       su adelanto y 10 ms de margen como poco. */
    const adel = (this.ctx && this.ctx.adelSeg) || 0;
    this.t0 = t0 != null ? Math.max(t0, this.ctx.currentTime + Math.max(0.02, adel + 0.01)) : this.ctx.currentTime + Math.max(0.08, adel + 0.03);
    /* Con mapa de tempo la relación pulso↔segundo ya no es una recta, así que
       en vez de anclar un tempo se ancla el SEGUNDO de proyecto que corresponde
       a startBeat. Ir de tiempo a pulso pasa a ser tempoS2B(sAncla + Δt), y
       volver es su inversa exacta: se conserva ctxTimeOf(linearBeat()) === now,
       que es de lo que dependen el planificador, el metrónomo y la
       automatización. */
    /* El motor SE QUEDA con la tabla de tempo con la que arranca. Mientras
       suena, cambiar `P.tempo` no le mueve el reloj hasta que `reanclar()` lo
       vuelva a anclar — ver allí por qué. */
    this.tab = this.tablaVigente();
    this.sAncla = tempoB2S(this.startBeat, this.tab);
    this.bpmAncla = tempoEn(this.startBeat);
    this.schedLB = 0; this.scheduled.clear(); this.pass++;
    this.lzArrancar();
    this._bpmRetune = null;           // el primer tic les da el tempo de donde se arranca
    this._clkUltimo = Math.ceil(this.startBeat * 24 - 1e-9) - 1;   // el reloj cuenta desde aquí
    this._clkOff = null;
    /* El ancla, antes del primer bloque: un efecto que capture en la rejilla
       tiene que saber dónde está ANTES de que llegue la primera muestra, o su
       primera captura cae donde le pille. */
    this.pushTransporte();
    // los LFOs sincronizados arrancan en fase con el compás
    this.nodes.forEach(h => { if (h.inst && h.inst.set) h.inst.set('lfoReset', 1); });
    this.nodes.forEach(h => { h._sosIni = true; });   // ver PEDAL DE SOSTENIDO
    this.playing = true;
  }
  stop() {
    if (this.calentando && typeof calentarFin === 'function') calentarFin('para');   // EL PLAY DE CALENTAR, también (la salida vuelve cuando se apague)
    const uP = this.playing ? this.lzU() : null;   // dónde estaba, para el tempo del Lanzador
    this.playing = false;
    /* LATENCIA QUE SE QUEDA: parado, los fantasmas se van y la compensación
       se rehace (después: quien para para reconstruir ya lo hace él). */
    if (this.fantasmas().length) setTimeout(() => { if (!this.playing && this.fantasmas().length) this.rebuild(); }, 0);
    this.lzTempoParada(uP);
    this.lzParada();                  // parar el transporte para los clips del Lanzador
    /* El ancla con `on: false` ANTES de nada: quien esté capturando en la
       rejilla tiene que enterarse de que se paró, o sigue contando compases
       que ya no suenan. */
    this.pushTransporte();
    this.limpiarAutomatizacion();
    this.applyMix();          // vuelve a los valores estáticos del mezclador
    this.nodes.forEach(h => {
      if (h.warp) this.callarWarp(h.warp);
      if (h.inst) h.inst.panic();
      /* Un aparato externo con el pedal de un clip pisado se quedaría sosteniendo. */
      if (h._sosToco && h.inst && h.inst._midiOut) { h._sosToco = false; try { h.inst.set('sus', 0); } catch (e) { globalThis.calla?.(e) } }
    });
    this.activeNotes.length = 0;
    monLimpiarPendientes();   // los note off encolados ya no van a llegar
  }
  /* Lo que suena y lo que está encolado de una pista de audio, fuera. En seco;
     en DUSKing, donde lo que suena es una mezcla entera y saltar por ella es lo
     normal, con una caída de 256 tramas: en seco es un chasquido. */
  callarWarp(n) { n.port.postMessage(typeof DUSK !== 'undefined' && DUSK ? { t: 'quitar', cid: null, f: 256 } : { t: 'clear' }); }
  /* Re-ancla el reloj al cambiar el tempo en marcha.
     linearBeat() es (currentTime − t0)·bpm/60, así que cambiar bpm sin tocar t0
     reescala TODA la historia: pasar de 120 a 121 hacía saltar el cabezal por el
     factor 121/120. Y como el planificador encola el clip entero de golpe, los
     eventos ya enviados al worklet llevaban la velocidad de warp del tempo viejo
     y no se rehacían hasta la siguiente vuelta del bucle.
     Aquí se congela la posición actual en pulsos, se vuelve a poner el origen de
     tiempo en «ahora» y se tira todo lo planificado para rehacerlo con el tempo
     nuevo. Lo mismo vale para cualquier cambio que invalide lo ya encolado. */
  /* `salto`, en pulsos: además, correr la música hacia delante o hacia atrás
     —lo usa Ableton Link para volver a la fase de la sesión—. */
  reanclar(salto) {
    if (!this.playing) { tempoInvalidar(); this.bpmAncla = tempoEn(this.startBeat || 0); return; }
    // La posición hay que calcularla con el tempo con el que se venía contando,
    // no con el nuevo: cuando llega esta llamada P.bpm YA vale lo nuevo, y usarlo
    // devolvería justo el valor descuadrado que queremos evitar.
    /* ...y ESO es lo que estaba fallando. `tempoTabla()` se reconstruye sola
       en cuanto la firma de `P.tempo` cambia, así que en el momento en que
       esto se llamaba la tabla ya era la NUEVA y `position()` devolvía la
       posición reescalada: el cabezal saltaba posición·(tempoNuevo/viejo − 1).
       Medido el 17-sep-2026: +0,33 pulsos a los 3 pulsos de arranque, +1,3 a
       los 9. Estaba así desde que entró el mapa de tempo y no se notaba
       porque nadie cambia el tempo sonando a los cinco minutos de canción;
       el reloj esclavo lo hace cada pulso, y ahí se vio. La cura: el motor se
       queda con SU tabla —`this.tab`— y `position()` se calcula con ella, que
       es la vieja de verdad; después se toma la nueva. */
    let pb = this.position();
    const uViejo = this.startBeat + this.linearBeat();     // el reloj sin doblar del Lanzador
    if (salto) {
      pb = Math.max(0, pb + salto);
      const L = this.P.loop;
      if (L.on && L.b > L.a && this.startBeat < L.b && pb >= L.b) pb = L.a + ((pb - L.a) % (L.b - L.a));
    }
    /* Lo que el reloj sin doblar se mueve sin que pase tiempo —una vuelta del
       bucle, no el salto— no es desfase para Link. */
    if (typeof linkReanclado === 'function')
      linkReanclado(pb - (this.startBeat + Math.max(0, this.linearBeat())) - (salto || 0));
    this.startBeat = pb;
    this.t0 = this.ctx.currentTime;
    this.lzCorrer(pb - uViejo); this.lzEnc.clear();
    tempoInvalidar();                    // el mapa nuevo entra en vigor aquí
    this.lzTempoPodar();                 // lo del Lanzador que ya sonó, en su sitio
    this.tab = this.tablaVigente();
    this.sAncla = tempoB2S(this.startBeat, this.tab);
    this.bpmAncla = tempoEn(this.startBeat);
    this.schedLB = 0;
    this.scheduled.clear();
    this.pass++;
    // los eventos de audio ya encolados llevan tiempos y velocidades del tempo
    // anterior: se descartan y se vuelven a planificar desde la posición nueva
    this.nodes.forEach(h => { if (h.warp) this.callarWarp(h.warp); });
    this.devsSoltarFuturo();
    /* Y lo mismo con lo que ya estaba en la cola de los puertos MIDI —notas y
       ticks con marca en el futuro—: sin esto se mandaría dos veces. */
    this.nodes.forEach(h => { if (h.inst && h.inst._midiOut && h.inst.soltar) h.inst.soltar(); });
    /* SIN CLEAR. Chrome no tiene `MIDIOutput.clear()` (Firefox sí): los ticks
       ya mandados con marca en el futuro se quedan en la cola del puerto. Con
       la cuenta reiniciada se volvían a mandar —unos 0,35 s de ticks de golpe—
       y el aparato esclavo se adelantaba medio pulso. Pasaba en cada
       corrección de fase de Link, cada pocos segundos: Lord Labsubs lo oyó el
       1-nov-2026 como un «caballito» en el bombo de su Rytm, esclava de
       DAWning por USB. Sin `clear`, la cuenta SIGUE: lo encolado se queda y el
       siguiente tick es el que viene detrás, en la cuenta nueva (la posición
       se ha movido `pb − uViejo`: el salto de Link, unas centésimas de tick, y
       la vuelta del bucle si la hay). */
    const clkPs = typeof MIDI_CLK !== 'undefined' && MIDI_CLK.modo === 'master' ? midiClockPuertos() : [];
    if (clkPs.length && !clkPs.every(p => p.clear)) this._clkUltimo += Math.round((pb - uViejo) * 24);
    else {
      clkPs.forEach(p => { try { p.clear(); } catch (e) { globalThis.calla?.(e) } });
      this._clkUltimo = Math.ceil(this.startBeat * 24 - 1e-9) - 1;
    }
    this.activeNotes.length = 0;
    this.limpiarAutomatizacion();
    this.schedule(this.ventanaMotor());
  }

  /* Vuelve a empujar al grafo los parámetros del modelo, sin reconstruirlo.
     Los nodos guardan su propio estado —los worklets, dentro de otro hilo—, así
     que reponer P no basta: hay que decírselo. Es lo que permite que deshacer
     sea un cambio de datos y no una reconstrucción. */
  refrescarParams(cambian) {
    /* DESHACER TRAE OBJETOS NUEVOS: el modelo sale de un JSON, y cada asa
       seguía apuntando (`_dev`) al dispositivo de ANTES de deshacer. Volcaba
       sus mandos —los de después del cambio: deshacer no se oía— y
       `manejadorDe()` dejaba de encontrar el asa del dispositivo que enseña
       el panel, así que tocarlo después tampoco sonaba hasta reconstruir. Lo
       destapó ExtInsert, cuya ruta se busca por el asa (12-oct-2026). Cada
       asa se re-apunta a su dispositivo, por id, antes de volcar. */
    const porId = new Map();
    devCanales(this.P).forEach(c => devsRecorrer(c, d => { if (d.id) porId.set(d.id, d); }));
    /* SÓLO LO QUE CAMBIA (20-dic-2026): con `cambian` (los ids de las pistas
       que deshacer cambia, H.apply), los mandos sólo se mandan a ésas: con 200
       pistas, volcarlos todos eran 21.000 mensajes al motor por deshacer una
       salida. Re-apuntar las asas, a todas (no manda nada). */
    const vuelca = (b, manda) => {
      if (!b || !b._dev) return;
      if (porId.has(b._dev.id)) b._dev = porId.get(b._dev.id);
      if (!manda) return;
      if (b.mezcla) b.mezcla();            // una Cadena: volumen, paneo, M y S de sus ramas
      if (!b.set) return;
      const pr = b._dev.params || {};
      Object.keys(pr).forEach(k => { try { b.set(k, pr[k]); } catch (e) { globalThis.calla?.(e) } });
    };
    asasRecorrer(this.masterDevs, b => vuelca(b, !cambian));
    const porCanal = new Map();
    this.P.tracks.concat(this.P.returns).forEach(c => porCanal.set(c.id, c));
    this.nodes.forEach((h, id) => {
      const manda = !cambian || cambian.has(id);
      asasRecorrer(asasCanal(h), b => vuelca(b, manda));
      const canal = porCanal.get(id);
      if (h.inst && h.inst._dev && canal && canal.inst && h.inst._dev.id === canal.inst.id) h.inst._dev = canal.inst;
      if (manda && h.inst && canal && canal.inst && h.inst.set) {
        const pr = canal.inst.params || {};
        Object.keys(pr).forEach(k => { try { h.inst.set(k, pr[k]); } catch (e) { globalThis.calla?.(e) } });
      }
    });
    this.applyMix(cambian || undefined);
  }

  /* Retardo de la salida del navegador, en segundos: lo que tarda una muestra
     ya procesada en llegar al altavoz. Lo declara el propio contexto y no hacía
     falta teclearlo a mano en ningún sitio. */
  latenciaSalida() {
    const c = this.ctx;
    return (c.outputLatency || 0) + (c.baseLatency || 0);
  }

  /* ----------------------------------------------------------------------
     PDC en el motor. Un retardo de compensación nace apuntado con la cuenta
     que lo gobierna —una función del resultado de `calcularPDC`— y
     `pdcAplicar()` los pone todos: al construir y cada vez que cambia una
     latencia sin cambiar el grafo. Un solo sitio que escribe `delayTime`.
     Se dimensionan con el TOPE del proyecto, que no se pasa girando mandos.
     ---------------------------------------------------------------------- */
  pdcNodo(valor) {
    const sr = this.ctx.sampleRate;
    /* Con el tope con que se montó el grafo (`_pdcDim`, el mismo que tiene
       `pdc` al montar): uno que nace sin reconstruir (CADENAS EN CALIENTE)
       tiene que dar para lo mismo que los demás. */
    const tope = this._pdcDim ? this._pdcDim.tope : this.pdc.tope;
    const n = this.ctx.createDelay(Math.max(0.01, (tope * 2 + 256) / sr));
    const x = { n, valor };
    this._pdcNodos.push(x);
    if (this._pdcDueno) this._pdcDueno.push(x);      // el dispositivo que se está montando (montarDevice)
    return n;
  }
  /* `desliza`: cuando una latencia cambia con el grafo ya montado —el
     look-ahead del Limitor, el previo o el drive del Labstrip, Compress pasando
     a FET—, los retardos de las demás pistas no saltan: llegan a su sitio en
     una rampa lineal, tan larga como haga falta para que la velocidad de
     lectura no se aparte más de un PDC_DESLIZA del 1 —medio por ciento, unos
     ocho cents—, entre PDC_RAMPA_MIN y PDC_RAMPA_MAX. Un `delayTime` que salta
     es un chasquido en cada pista que lo lleva —medido, la segunda diferencia
     de un tono de 200 Hz en la pista de al lado, 170 veces la del régimen—, y
     por eso hasta el 3-oct-2026 el Labstrip retrasaba siempre lo mismo,
     estuviera puesto lo que estuviera. Al construir el grafo va de golpe: no
     hay nada sonando por ahí todavía. */
  pdcAplicar(desliza) {
    /* (6f) Con las pistas por delante, una rampa que empieza «ahora» llega
       empezada al hilo que calcula por delante, y salta lo que lleva: en el
       motor nativo empieza en el bloque que ya calcula ese hilo. */
    const sr = this.ctx.sampleRate, p = this.pdc, ahora = this.ctx.currentTime + ((this.ctx.__nativo && this.ctx.adelSeg) || 0);
    this._pdcNodos.forEach(x => {
      const m = Math.max(0, +x.valor(p) || 0);
      const dt = x.n.delayTime, v = Math.min(m / sr, dt.maxValue);
      if (!desliza) { dt.value = v; return; }
      const v0 = dt.value, d = Math.abs(v - v0);
      if (d < 0.1 / sr) return;
      const T = Math.min(PDC_RAMPA_MAX, Math.max(PDC_RAMPA_MIN, d / PDC_DESLIZA));
      /* Anclar el valor de ahora y rampa desde ahí. `cancelAndHoldAtTime` no
         sirve: sin eventos previos no ancla nada y la rampa sale desde el
         instante 0 —medido, un salto de 290 veces el régimen—. */
      dt.cancelScheduledValues(ahora); dt.setValueAtTime(v0, ahora);
      dt.linearRampToValueAtTime(v, ahora + T);
    });
    const marca = b => { if (b && b._dev) b._pdcOff = (p.off.get(b._dev.id) || 0) / sr; };
    this.nodes.forEach(h => asasRecorrer(asasCanal(h), marca));
    asasRecorrer(this.masterDevs, marca);
  }
  /* Una latencia ha cambiado sin cambiar el grafo —el look-ahead del Limitor—:
     se rehace la cuenta con las latencias VIVAS y se reponen los retardos.
     Nada se desconecta. */
  pdcRecalcular() {
    this.pdc = this.pdcCuenta();
    /* (10-dic-2026) EXPORTANDO, NUNCA RECONSTRUIR. Un plugin dice su latencia
       al cargar en el motor de exportar; si era más de la prevista, esto
       reconstruía el grafo a mitad del render y lo ya programado (los clips)
       se perdía: desde ahí, silencio (Lord Labsubs, Weiss DS1-MK3 a 48 kHz).
       Ahora se ponen los retardos de golpe y se marca: renderRangoEn repite
       el render una vez, ya con la latencia de verdad. */
    /* (14-dic-2026) Y si los retardos montados dan para la cuenta nueva, se
       DESLIZAN como en vivo: una latencia que cambia a mitad de la canción —el
       drive del Stripe o su previo automatizados— saltaba de golpe en la
       exportación y cada pista de al lado daba un chasquido (`probar_latencia_viva`,
       `probar_strip_previo`). Lo que llega en cuanto arranca el render —la
       latencia que dice un procesador o un plugin al cargar— sigue yendo de
       golpe: todavía no ha sonado nada, y deslizarlo dejaría mal los primeros
       150 ms (`probar_congelar_sc`). El render se repite igual. */
    if (this.offline) {
      this._pdcCambioFuera = true;
      this.pdcAplicar(this.ctx.currentTime > PDC_OFFLINE_ARRANQUE && this.pdcCaben(this.pdc));
      return;
    }
    /* Los retardos se dimensionaron al montar el grafo, con el tope de
       entonces, y sólo donde hacían falta. Un plugin recién puesto dice su
       latencia cuando carga, con el grafo ya montado: si ahora hace falta
       más de lo que dan (se quedaban cortos: «cierto flanging», 2-dic-2026)
       o retardos donde no los hay, se rehace el grafo, que ya la sabe. */
    const dim = this._pdcDim;
    if (!this.pdcCaben(this.pdc) || (dim && this.pdc.tope > dim.topeBase && this.pdcSalto(this.pdc) > this.pdcSuave())) {
      if (!this._pdcRehacer) this._pdcRehacer = setTimeout(() => { this._pdcRehacer = 0; this.rebuild(); }, 0);
      return;
    }
    if (dim && this.pdc.tope > dim.topeBase) dim.topeBase = this.pdc.tope;    // ya está montado: de aquí abajo, como siempre
    this.pdcAplicar(true);
    this.autoOlvidarVias();              // la automatización lleva los desplazamientos
    if (this.playing) this.pushTransporte();
  }
  /* Lo que se dimensiona de más (ver PDC_HOLGURA_S): sólo en vivo y con las
     cadenas en caliente. */
  pdcHolgura() { return this.offline || !cadenaCaliente(this.ctx) ? 0 : Math.round(PDC_HOLGURA_S * this.ctx.sampleRate); }
  /* La cuenta de la PDC con las latencias VIVAS de las asas montadas; lo que
     no tiene asa todavía, con la suya declarada. */
  pdcCuenta() {
    const sr = this.ctx.sampleRate, vivas = new Map();
    const mira = b => { if (b && b._dev && b._lat != null) vivas.set(b._dev.id, b._lat); };
    this.nodes.forEach(h => { asasRecorrer(asasCanal(h), mira); if (h.inst && !Array.isArray(h.inst.hijos)) mira(h.inst); });
    asasRecorrer(this.masterDevs, mira);
    return latConQ(this.ctx, () => calcularPDC(this.conFantasmas(this.P), sr, {
      directos: this.pdcDirectos(),
      latDe: d => vivas.has(d.id) ? vivas.get(d.id) : latDev(d, sr)
    }));
  }
  /* LATENCIA QUE SE QUEDA (12-dic-2026). Quitar sonando un efecto con
     latencia (un plugin: Weiss Compressor Limiter, 13.524 muestras a 96 kHz)
     movía la compensación de todas las demás pistas de golpe, más de lo que
     se desliza sin oírse (`pdcSuave`): se reconstruía el grafo entero, con su
     corte, al quitarlo y otra vez al deshacer. Ahora, sonando, lo que se va
     con latencia se queda en su sitio como FANTASMA: puenteado (sale en
     rampa), con su vía seca, que lleva su latencia, y la cuenta de la PDC lo
     sigue contando (`conFantasmas`): nada se mueve. Si vuelve (deshacer,
     rehacer: la misma firma), es el asa de antes, que entra en rampa; el
     plugin no se ha ido de su ayudante. Al parar, los fantasmas se sueltan
     y la compensación se rehace (`stop`): parado no se oye. Como en Live,
     que no cambia la latencia del proyecto hasta que se para. */
  fantasmas() {
    const l = [];
    const mira = (L, canal) => (L || []).forEach((b, i) => { if (b && b._fant) l.push({ b, L, i, canal }); });
    this.nodes.forEach((h, id) => mira(h.devs, id));
    mira(this.masterDevs, null);
    return l;
  }
  /* El modelo para la cuenta de la PDC con los fantasmas en su sitio (detrás
     del que tenían delante en la lista montada). Sin fantasmas, el mismo. */
  conFantasmas(P) {
    const fs = this.fantasmas();
    if (!fs.length || !P) return P;
    const porCanal = new Map();
    fs.forEach(f => { if (!porCanal.has(f.canal)) porCanal.set(f.canal, []); porCanal.get(f.canal).push(f); });
    const cadena = (chain, fl) => {
      const c = (chain || []).slice();
      for (const f of fl) {
        if (c.some(d => d && d.id === f.b._fant.id)) continue;
        let k = 0;
        for (let j = f.i - 1; j >= 0; j--) {
          const a = f.L[j], id = a && (a._fant ? a._fant.id : a._dev && a._dev.id);
          const x = c.findIndex(d => d && d.id === id);
          if (x >= 0) { k = x + 1; break; }
        }
        c.splice(k, 0, f.b._fant);
      }
      return c;
    };
    const canal = t => porCanal.has(t.id) ? Object.assign({}, t, { chain: cadena(t.chain, porCanal.get(t.id)) }) : t;
    return Object.assign({}, P, {
      tracks: (P.tracks || []).map(canal), returns: (P.returns || []).map(canal),
      master: porCanal.has(null) ? Object.assign({}, P.master, { chain: cadena(P.master && P.master.chain, porCanal.get(null)) }) : P.master,
    });
  }
  /* Lo más que se mueve un retardo de compensación de los montados para
     pasar a la cuenta `p`, en muestras. */
  pdcSalto(p, ignora) {
    const sr = this.ctx.sampleRate; let m = 0;
    this._pdcNodos.forEach(x => { if (ignora && ignora.has(x)) return; const d = Math.abs(Math.max(0, +x.valor(p) || 0) - (+x.n.delayTime.value || 0) * sr); if (d > m) m = d; });
    return m;
  }
  /* Lo que se desliza sin que se note: PDC_DESLIZA durante PDC_RAMPA_MAX
     (2,5 ms). Más que eso, la rampa se acorta y todas las pistas desafinan. */
  pdcSuave() { return PDC_RAMPA_MAX * PDC_DESLIZA * this.ctx.sampleRate; }
  /* Si los retardos montados dan para esa cuenta: los del tope de cuando se
     montó el grafo, y sólo donde hacían falta (`_pdcDim`). */
  pdcCaben(p) {
    const dim = this._pdcDim;
    return !dim || !!this.offline || !(p.tope > dim.tope || (p.activo && !dim.activo) || (p.activoS && !dim.activoS));
  }
  /* LA LATENCIA DEL SISTEMA, en segundos: lo que tarda el instante t del
     proyecto en salir del máster. Sustituye a `latenciaMaster()`, que sólo
     sumaba la cadena del máster. La usan la grabación, la exportación, la
     salida MIDI y el metrónomo que no pasa por el máster. */
  latenciaSistema() { return this.pdc ? this.pdc.S / this.ctx.sampleRate : 0; }
  /* Cuándo le llega el instante 0 a la entrada de un dispositivo, en segundos. */
  pdcOffSeg(devId) { return this.pdc ? (this.pdc.off.get(devId) || 0) / this.ctx.sampleRate : 0; }
  /* Los aTuna en modo MIDI, por la pista que escuchan: id → asas. Se mira en
     cada tramo y no se guarda, porque el modo y la pista se cambian sin
     reconstruir nada. */
  /* El escalón de la pista de transposición para aTuna y Gospelia: al
     principio del tramo y cada cambio dentro de él, con su instante. Con la
     pista muda, cero. Va a TODOS, estén en la pista que estén —la pista de
     transposición es del proyecto— y sigan o no: el conmutador se mira en el
     worklet, que es quien tiene que dejar de seguir en cuanto se quita. */
  atnTransp(pbA, pbB, lbA) {
    const hs = [];
    const mirar = l => asasRecorrer(l, h => {
      const d = h && h._dev;
      if (d && ATN_TIPOS.has(d.type) && h.transp) hs.push(h);
    });
    if (this.nodes) this.nodes.forEach(h => mirar(asasCanal(h)));
    mirar(this.masterDevs);
    if (!hs.length) return;
    const X = this.P.transp, vale = X && !X.mute;
    const ev = [[pbA, vale ? transpEn(X, pbA) : 0]];
    if (vale) (X.pasos || []).forEach(p => { if (p.b > pbA && p.b < pbB) ev.push([p.b, p.v]); });
    ev.forEach(([b, v]) => { const t = this.ctxTimeOf(lbA + (b - pbA)); hs.forEach(h => h.transp(t, v)); });
  }
  atnOyentes() {
    const m = new Map();
    const mirar = l => asasRecorrer(l, h => {
      const d = h && h._dev;
      if (!d || !ATN_TIPOS.has(d.type) || !(+d.params.modo > 0.5) || !d.params.mtr || !h.nota) return;
      if (!m.has(d.params.mtr)) m.set(d.params.mtr, []);
      m.get(d.params.mtr).push(h);
    });
    if (this.nodes) this.nodes.forEach(h => mirar(asasCanal(h)));
    mirar(this.masterDevs);
    return m;
  }
  /* El metrónomo entra en el máster —y tiene que llegar a la vez que la
     música, que llega a su entrada `inM` tarde— o va por la escucha previa, que
     se alinea con lo que sale del máster, `S`. */
  retardoClic() {
    if (!this.pdc) return 0;
    return (this.clickPorMaster ? this.pdc.inM : this.pdc.S) / this.ctx.sampleRate;
  }
  /* Cuánto hay que desplazar la automatización de un carril: lo que tarda en
     llegar el contenido al sitio donde actúa. Un mando de un dispositivo, a su
     entrada; el fader y el paneo, a la salida del canal; un ENVÍO, a la
     entrada del retorno, porque su ganancia va detrás del retardo de la toma;
     los del máster, después de su cadena. El instrumento está en el origen. */
  pdcRetardoDe(canal, lane) {
    const p = this.pdc; if (!p) return 0;
    const sr = this.ctx.sampleRate;
    if (canal === this.P.master) return p.S / sr;
    const c = p.canal.get(canal.id); if (!c) return 0;
    const pr = autoPartes(lane);
    if (pr) return (p.off.get(pr.devId) || 0) / sr;
    if (lane.startsWith('send')) return (c.out + c.envio) / sr;
    return c.out / sr;
  }

  /* Reprograma los clips que se acaban de editar, sin parar ni tocar el resto.
     El planificador marca cada clip en `scheduled` y envía TODAS sus
     repeticiones de una vez; nada las cancelaba, así que borrar, mover,
     silenciar o recortar un clip mientras sonaba no tenía ningún efecto audible
     hasta la vuelta del bucle o hasta pulsar Parar.
     `ids` son los clips afectados; `pistas` las pistas afectadas —hace falta
     cuando un clip ya no existe y su id no lleva a ninguna parte—. El audio se
     retira por id, con fundido; el MIDI se recoge por ventana, así que basta
     con soltar las notas ya encoladas de esa pista.
     No toca t0 ni el ancla: el cabezal no se mueve ni un frame. */
  repicarClips(ids, pistas) {
    if (!this.playing) return;
    const setIds = ids ? new Set(ids) : null;
    const tocadas = new Set(pistas || []);
    if (setIds) this.P.tracks.forEach(t => {
      if ((t.clips || []).some(c => setIds.has(c.id)) || lzClips(t).some(c => setIds.has(c.id))) tocadas.add(t);
    });
    // sin ids ni pistas significa «no sé qué ha cambiado»: se rehace todo
    if (!setIds && !tocadas.size) this.P.tracks.forEach(t => tocadas.add(t));
    if (!tocadas.size) return;
    tocadas.forEach(t => {
      const h = this.nodes.get(t.id); if (!h) return;
      if (h.warp) {
        if (setIds) setIds.forEach(id => h.warp.port.postMessage({ t: 'quitar', cid: id, f: 256 }));
        else h.warp.port.postMessage({ t: 'quitar', cid: null, f: 256 });
        // que el planificador vuelva a considerarlos en esta misma pasada
        /* Por PREFIJO: con el Lanzador, la clave de un clip del arreglo
           lleva detrás el tramo en que suena (`@`). */
        const borra = id => [...this.scheduled].forEach(k => { if (k.startsWith(id + '#' + this.pass)) this.scheduled.delete(k); });
        (t.clips || []).concat(congClips(t)).forEach(c => { if (!setIds || setIds.has(c.id)) borra(c.id); });
        if (setIds) setIds.forEach(borra);
      }
      if (h.inst) h.inst.panic();
      (h.devs || []).forEach(d => { if (d.soltarFuturo) d.soltarFuturo(this.ctx.currentTime); });
    });
    this.activeNotes.length = 0;
    this.lzOlvidar(setIds, tocadas);
    this.schedLB = 0;          // rebobina sólo el reloj de planificación
    this.schedule(this.ventanaMotor());
  }

  /* Re-planifica sólo el MIDI tras editar notas en marcha.
     El MIDI se recoge por ventana sin la deduplicación que sí tiene el audio, así
     que mover una nota hacia adelante desde un pulso ya planificado a uno todavía
     sin planificar la hacía sonar dos veces. Un `reanclar()` a secas lo empeora:
     re-planifica sin soltar las notas ya encoladas y las dobla. Aquí se sueltan
     primero. No toca t0 ni bpmAncla: el cabezal no se mueve. */
  /* Lo que los dispositivos de la cadena tienen planificado y aún no suena,
     fuera (`soltarFuturo`, el de DrumValuta): el motor va a volver a
     planificar desde ahora, y sonaría dos veces. */
  devsSoltarFuturo() {
    const t = this.ctx.currentTime;
    this.nodes.forEach(h => (h.devs || []).forEach(d => { if (d.soltarFuturo) d.soltarFuturo(t); }));
  }
  repicarMidi() {
    if (!this.playing) return;
    this.nodes.forEach(h => { if (h.inst) h.inst.panic(); h._sosIni = true; });
    this.devsSoltarFuturo();
    this.activeNotes.length = 0;
    // Sólo se rebobina el reloj de planificación. NO se tocan `scheduled` ni
    // `pass`: los clips de audio ya encolados siguen marcados y se saltan, así
    // que el audio no se re-envía ni se corta. Sólo el MIDI, que se recoge por
    // ventana sin caché, se vuelve a leer del modelo ya editado.
    this.schedLB = 0;
    this.schedule(this.ventanaMotor());
  }

  /* Envía los continuos de los clips de una pista dentro de un segmento.
     El destino de cada CC es un parámetro del instrumento; los que un
     instrumento no tenga, simplemente no se aplican. */
  /* `lista`: otros clips que los de la pista —los del Lanzador—; `suena(b)`:
     si un pulso del segmento es de ellos —el arreglo calla mientras la pista
     es del Lanzador—. */
  scheduleCC(t, h, pbA, pbB, lbA, lista, suena) {
    if (!h.inst || !h.inst.set) return;
    /* El estado del pedal al arrancar o al replanificar: el `panic` lo levantó. */
    const sosIni = h._sosIni; h._sosIni = false;
    const DEST = { 1: 'mod', 11: 'expr', 7: 'vol', 10: 'pan', 74: 'fCut' };
    (lista || t.clips || []).forEach(cl => {
      if (cl.mute || !cl.cc) return;
      const cA = cl.start, cB = cl.start + cl.len;
      if (cB <= pbA || cA >= pbB) return;
      for (const k in cl.cc) {
        const pts = cl.cc[k]; if (!pts || !pts.length) continue;
        if (k === SOS_CLAVE) { this.sosCC(h, cl, pts, pbA, pbB, lbA, suena, sosIni); continue; }
        const num = k === 'pb' ? -1 : CC_DEF[k];
        const dst = k === 'pb' ? 'bend' : DEST[num];
        if (!dst) continue;
        const max = k === 'pb' ? 16383 : 127;
        // un punto por subdivisión de 1/16 dentro del segmento: suficiente
        // para una rampa suave sin inundar el puerto del worklet
        const paso = 0.25;
        for (let b = Math.ceil(Math.max(pbA, cA) / paso) * paso; b < Math.min(pbB, cB); b += paso) {
          if (suena && !suena(b)) continue;
          const local = bucMap(cl, Math.max(0, b - cA));
          let v = pts[0].v, i = 0;
          while (i < pts.length && pts[i].b <= local) { v = pts[i].v; i++; }
          if (i > 0 && i < pts.length) {
            const a = pts[i - 1], z = pts[i];
            const f = (local - a.b) / Math.max(1e-9, z.b - a.b);
            v = a.v + (z.v - a.v) * f;
          }
          const tt = this.ctxTimeOf(lbA + (b - pbA));
          try { h.inst.set(dst, k === 'pb' ? (v / max) * 2 - 1 : v / max, tt); } catch (e) { globalThis.calla?.(e) }
        }
      }
    });
  }

  /* El pedal de un clip en un segmento (ver PEDAL DE SOSTENIDO): en sus
     puntos exactos —es un escalón, no se muestrea—, el estado con que arranca
     cada vuelta y, al acabar el clip, el pie arriba. Al instrumento, como
     origen de modulación; a un aparato externo, como CC 64. */
  sosCC(h, cl, pts, pbA, pbB, lbA, suena, ini) {
    const cA = cl.start, cB = cl.start + cl.len, a = Math.max(pbA, cA), z = Math.min(pbB, cB);
    const ev = [];
    if (ini && a === pbA && a > cA) ev.push([a, sosValor(pts, bucMap(cl, a - cA))]);
    bucPases(cl).forEach(pz => {
      const base = cA + pz.b0, anc = pz.b1 - pz.b0;
      if (base >= a - 1e-9 && base < z) ev.push([base, sosValor(pts, pz.c0)]);
      pts.forEach(q => {
        if (q.b < pz.c0 - 1e-9 || q.b >= pz.c0 + anc - 1e-9) return;
        const b = base + (q.b - pz.c0);
        if (b > base + 1e-9 && b >= a && b < z) ev.push([b, q.v]);
      });
    });
    const fin = cB - 1e-4;                     // antes que lo que empiece justo ahí
    if (fin >= pbA && fin < pbB) ev.push([fin, 0]);
    ev.sort((x, y) => x[0] - y[0]);
    ev.forEach(([b, v]) => {
      if (suena && !suena(b)) return;
      const tt = this.ctxTimeOf(lbA + (b - pbA));
      if (h.inst._midiOut) { h._sosToco = true; try { h.inst.set('sus', v / 127, tt); } catch (e) { globalThis.calla?.(e) } }
      else instSostenido(h.inst, this.ctx, v / 127, tt);
    });
  }

  /* posición lineal (sin bucle) en pulsos desde el inicio */
  /* El reloj cuenta con el tempo vigente DESDE t0, no con el de ahora mismo:
     si no, cambiar el bpm reescala toda la historia y el cabezal salta por el
     cociente de tempos. Cada tramo de tiempo usa el tempo que estaba en vigor. */
  linearBeat() {
    if (!this.playing) return 0;
    return tempoS2B(this.sAncla + (this.ctx.currentTime - this.t0), this.tab) - this.startBeat;
  }
  /* mapea posición lineal → posición de proyecto teniendo en cuenta el bucle */
  mapBeat(lb) {
    let b = this.startBeat + lb;
    const L = this.P.loop;
    /* El bucle sólo captura si la reproducción empezó ANTES de su final. Sin
       esta condición, colocar el cabezal más allá del bucle y pulsar Play
       saltaba dentro de él por el módulo —cabezal en el pulso 20 con bucle
       0–8 sonaba desde el 4—, que es otra manera de ignorar al usuario. */
    if (L.on && L.b > L.a && this.startBeat < L.b && b >= L.b) b = L.a + ((b - L.a) % (L.b - L.a));
    return b;
  }
  position() { return this.playing ? this.mapBeat(Math.max(0, this.linearBeat())) : this.startBeat; }
  /* Los ticks del reloj maestro de un segmento, en pulsos LINEALES —sin dar
     la vuelta con el bucle— y con la marca de `ctxTimeOf`, la misma que las
     notas. `_clkUltimo` evita repetir un tick cuando dos segmentos se tocan. */
  midiClockSegmento(lbA, lbB) {
    if (this.offline || this.calentando || typeof MIDI_CLK === 'undefined' || MIDI_CLK.modo !== 'master') return;   // ni con EL PLAY DE CALENTAR
    const bA = this.startBeat + lbA, bB = this.startBeat + lbB;
    /* El desfase contexto→performance se toma UNA vez por segmento y todos los
       ticks del segmento salen de él. Tomándolo por tick, cada llamada a
       `getOutputTimestamp()` devolvía un par ligeramente distinto y los ticks
       bailaban ±0,2 ms entre sí —medido—; con un solo par, la separación es
       la del mapa de tempo y nada más. */
    const tRef = this.ctxTimeOf(lbA), msRef = midiMarca(this.ctx, tRef);
    /* Y el desfase se SUAVIZA entre segmentos: cada par que devuelve
       `getOutputTimestamp()` es una estimación y de un segmento al siguiente
       se movía ±0,2 ms, que es lo que se veía entre el tick más corto y el
       más largo. Una media móvil lo aplana y sigue igual la deriva lenta entre
       el reloj de la tarjeta y el del sistema, que es la única real. */
    const off = msRef - tRef * 1000;
    this._clkOff = this._clkOff == null ? off : this._clkOff + (off - this._clkOff) * 0.08;
    const puertos = midiClockPuertos();
    let k = Math.ceil(bA * 24 - 1e-9);
    for (; k / 24 < bB - 1e-12; k++) {
      if (k <= this._clkUltimo) continue;
      this._clkUltimo = k;
      const ms = Math.max(0, this._clkOff + this.ctxTimeOf(k / 24 - this.startBeat) * 1000);
      puertos.forEach(p => { try { p.send([0xF8], Math.max(0, ms - midiAdelanto(p))); } catch (e) { globalThis.calla?.(e) } });
    }
  }
  ctxTimeOf(lb) { return this.t0 + (tempoB2S(this.startBeat + lb, this.tab) - this.sAncla); }

  /* LA VENTANA DEL PLANIFICADOR CON BÚFERES GRANDES (22-dic-2026). Los 350 ms
     de siempre se cuentan desde lo que suena, pero el motor nativo calcula las
     pistas por delante: su adelanto más el bloque en curso. Con 128 muestras
     son 40 ms; con 4.096 a 48 kHz, 256, y de los 350 no quedaba margen para
     un repintado largo (Labsubs, el proyecto de 200 pistas a 4.096: cortes sin
     un solo bloque lento del motor). Lo que el motor se come de más se suma. */
  ventanaMotor() {
    const c = this.ctx;
    return 0.35 + (c && c.__nativo ? Math.max(0, (c.adelSeg || 0) + c.renderQuantumSize / c.sampleRate - 0.06) : 0);
  }
  /* Planifica una ventana de tiempo, partiéndola en los saltos del bucle */
  schedule(aheadSec) {
    if (!this.playing) return;
    const lbNow = this.linearBeat();
    const target = lbNow + this.s2b(aheadSec);
    let lb = Math.max(this.schedLB, lbNow - 0.001);
    let guard = 0;
    while (lb < target && guard++ < 64) {
      const pb = this.mapBeat(lb);
      const L = this.P.loop;
      let segLen = target - lb, wrap = false;
      if (L.on && L.b > L.a && pb < L.b) {
        const toEnd = L.b - pb;
        if (toEnd <= segLen) { segLen = toEnd; wrap = true; }
      }
      if (segLen > 1e-9) { this.scheduleSegment(pb, pb + segLen, lb); this.midiClockSegmento(lb, lb + segLen); }
      lb += Math.max(segLen, 1e-9);
      if (wrap) { this.pass++; this.scheduled.clear(); }
    }
    this.schedLB = lb;
  }

  /* ==========================================================================
     Automatización
     Cada canal puede llevar carriles de puntos de ruptura en pulsos. Se
     planifican dentro de la misma ventana y los mismos segmentos que el audio,
     así que el bucle sale gratis: cuando el transporte da la vuelta, el
     troceado de schedule() ya parte el segmento en el punto de retorno.
     El valor entre puntos es una rampa lineal; fuera del primero y del último,
     el valor se mantiene plano.
     ======================================================================== */
  autoCanales() {
    const out = [];
    this.P.tracks.forEach(t => out.push(t));
    this.P.returns.forEach(r => out.push(r));
    (this.P.vcas || []).forEach(v => out.push(v));
    if (this.P.master) out.push(this.P.master);
    return out;
  }
  /* El destino de un carril con su desplazamiento de compensación (`lat`, en
     segundos). Todo el que programa automatización pasa por aquí, así que
     nadie puede olvidarse de sumarlo. */
  autoDestino(canal, lane) {
    const d = this.autoDestinoNodo(canal, lane);
    if (d) d.lat = this.pdcRetardoDe(canal, lane);
    return d;
  }
  /* AudioParam y conversión de valor de modelo → valor de nodo, por carril */
  autoDestinoNodo(canal, lane) {
    const h = this.nodes.get(canal.id) || (canal === this.P.master ? null : null);
    /* CONSOLE 1 UNIDO: su volumen y su paneo, al plugin (ver «CONSOLE 1, EL
       PLUGIN, UNIDO AL MEZCLADOR») */
    if (lane === 'vol' || lane === 'pan') { const c1 = c1pDestino(this, canal, lane); if (c1) return c1; }
    if (canal === this.P.master) {
      if (lane === 'vol') return { p: this.masterGain.gain, f: dbToGain, extra: this.oir ? { p: this.oir.crudoVol.gain, f: dbToGain } : null };   // DUSKING · LA ESCUCHA: lo de sin efectos lleva los mismos niveles
      if (lane === 'pan' && this.masterPan) return this.destinoPan(this.masterPan, this.masterPanLey);
      return null;
    }
    /* Un VCA: su volumen es el `offset` de su fuente, y llega a todos sus
       canales a la vez. Su desplazamiento de compensación es cero: cada canal
       lleva el suyo en el retardo del control (`vcaColgar`). */
    const xv = this.vcaNodos && this.vcaNodos.get(canal.id);
    if (xv) return lane === 'vol' ? { p: xv.src.offset, f: dbToGain } : null;
    if (!h) return null;
    if (lane === 'vol') return { p: h.gain.gain, f: dbToGain, extra: h.crudo ? { p: h.crudo.gain, f: dbToGain } : null };
    if (lane === 'pan') return this.destinoPan(h.pan, h.panLey);
    if (lane.startsWith('send')) {
      const i = +lane.slice(4);
      const g = h.sends && h.sends[i];
      return g ? { p: g.gain, f: v => v > 0.001 ? dbToGain(-60 + v * 60) : 0 } : null;
    }
    const pr = autoPartes(lane);
    if (pr) return this.autoDestinoDev(canal, pr);
    return null;
  }
  /* El paneo mueve DOS parámetros: la posición y la compensación de la regla.
     Si sólo se programara la posición, automatizar el paneo dejaría la regla
     fuera y el carril sonaría distinto que el mismo movimiento hecho a mano.
     Con la regla en 0 dB la compensación es constante y basta con los puntos de
     ruptura; con −3 o −6 la curva es exponencial sobre |pan| y hay que
     subdividir, así que `lin` deja de valer. */
  destinoPan(nodo, ley) {
    const k = PAN_LEYES[Math.round((this.P && this.P.panLaw) || 0)] || 0;
    return {
      p: nodo.pan, f: v => v, lin: !k,
      extra: (k && ley) ? { p: ley.gain, f: v => this.panLey(v) } : null
    };
  }

  /* Un parámetro de dispositivo no es un AudioParam: casi todos se aplican
     llamando al `set()` del dispositivo, que en los worklets es un mensaje al
     hilo de audio. Así que hay dos caminos, y el destino dice cuál:
       · `p`   — hay un AudioParam de verdad detrás (los nodos nativos lo
                 exponen con `param(k)`): se programa con rampas, exacto.
       · `set` — todo lo demás: se aplica desde el planificador al ritmo del
                 reloj, que es lo que se puede hacer sin inventar un protocolo
                 nuevo en los seis worklets. */
  autoDestinoDev(canal, pr) {
    const h = this.nodes.get(canal.id);
    let b = null;
    if (h) {
      if (h.inst && h.inst._dev && h.inst._dev.id === pr.devId) b = h.inst;
      else b = asaDe(asasCanal(h), pr.devId);
    }
    if (!b) b = asaDe(this.masterDevs, pr.devId);
    if (!b || !b._dev) return null;
    const dev = b._dev;
    /* El bypass: se aplica con `setDeviceOn`, que ESCRIBE `dev.on` —el modelo—.
       Aquí no puede quedar escrito: la automatización no toca el proyecto, y
       al parar `quieto` devuelve el dispositivo a lo que dice el panel. Por
       eso se restaura `dev.on` en cuanto se ha aplicado. Un escalón cada vez,
       sin reconstruir el grafo: es el mismo cruce de 6 ms del conmutador. */
    if (pr.p === '_on') {
      if (!b._wet) return null;
      return {
        set: v => { const o = dev.on; try { this.setDeviceOn(dev, v >= 0.5); } catch (e) { globalThis.calla?.(e) } dev.on = o; },
        quieto: () => { try { this.setDeviceOn(dev, dev.on); } catch (e) { globalThis.calla?.(e) } },
        escalon: true
      };
    }
    /* `_meta`: un asa que no es de ninguna tabla trae su ficha —MIDIBay, el
       hueco del instrumento de una pista que toca un aparato externo—. */
    const meta = DEVICES[dev.type] || INSTS[dev.type] || b._meta;
    /* Un parámetro de pad viaja con la nota delante —«36/tim»— y NO está en la
       tabla del dispositivo: vive dentro del objeto `pads`. Su definición sale
       de AUTO_PADS y se aplica con `setPad`, que escribe en la copia viva del
       instrumento y no en el proyecto: parar tiene que devolver el mando a lo
       que dice el panel, igual que con cualquier otro parámetro. */
    const pad = autoPadPartes(pr.p);
    if (pad) {
      const def = AUTO_PADS[dev.type];
      if (!def || !b.setPad) return null;
      const pp = (def.params() || []).find(x => x.k === pad.k);
      if (!pp) return null;
      const cv = (pp.step || pp.sw) ? (v => Math.round(v)) : (v => v);
      return {
        set: v => { try { b.setPad(pad.nota, pad.k, cv(v)); } catch (e) { globalThis.calla?.(e) } },
        quieto: () => {
          try {
            const pd = (dev.params.pads || {})[pad.nota];
            if (pd) b.setPad(pad.nota, pad.k, pd[pad.k]);
          } catch (e) { globalThis.calla?.(e) }
        },
        escalon: !!(pp.step || pp.sw)
      };
    }
    const p = meta && (meta.p || []).find(x => x.k === pr.p);
    if (!p) return null;
    const conv = p.opts
      ? (v => p.opts[clamp(Math.round(v), 0, p.opts.length - 1)])
      : (p.step || p.sw ? (v => Math.round(v)) : (v => v));
    const ap = (!p.opts && !p.sw && b.param) ? b.param(pr.p) : null;
    if (ap && ap.p) return { p: ap.p, f: ap.f || (v => v), lin: ap.f ? false : ap.lin !== false, extra: ap.extra || null };
    /* Escalonado: un tipo de filtro o un conmutador no se interpola, se
       mantiene hasta el punto siguiente. `escalon` se lo dice al planificador
       para que no dibuje una rampa entre dos valores que no existen. */
    return {
      set: v => { try { b.set(pr.p, conv(v)); } catch (e) { globalThis.calla?.(e) } },
      quieto: () => { try { b.set(pr.p, dev.params[pr.p]); } catch (e) { globalThis.calla?.(e) } },
      escalon: !!(p.step || p.sw || p.opts)
    };
  }
  /* AUTOMATIZACIÓN DENTRO DE LOS CLIPS: un carril que algún clip de la
     pista lleva. El valor de cada pulso lo da `acValorTotal` —el clip que
     manda, o la pista—, y el segmento se parte donde cambia quién manda
     (`acCortes`): en cada corte el valor SALTA, y dentro de cada tramo se
     trocea como el carril de la pista, para seguir la curva que se ve. */
  acProgramar(canal, lane, dst, pbA, pbB, lbA, uA, PASO, ahora) {
    const val = b => acValorTotal(this, canal, lane, b, uA + (b - pbA), false);
    const emitir = (b, v, primero) => {
      const t2 = Math.max(this.ctxTimeOf(lbA + (b - pbA)) + (dst.lat || 0), ahora);
      const poner = (par, f) => { const x = f(v); if (primero) par.setValueAtTime(x, t2); else par.linearRampToValueAtTime(x, t2); };
      poner(dst.p, dst.f);
      if (dst.extra) poner(dst.extra.p, dst.extra.f);
    };
    const cs = [pbA].concat(acCortes(this, canal, lane, pbA, pbB, uA), [pbB]);
    for (let i = 0; i + 1 < cs.length; i++) {
      const a = cs[i], z = cs[i + 1];
      emitir(a, val(a), true);
      const dur = this.b2s(z - a);
      if (dur <= 1e-6) continue;
      const n = Math.max(1, Math.min(512, Math.ceil(dur / PASO)));
      for (let j = 1; j <= n; j++) {
        const b = j === n ? z : a + (z - a) * j / n;
        emitir(b, val(j === n ? z - 1e-6 : b), false);
      }
    }
  }
  scheduleAutomation(pbA, pbB, lbA) {
    const canales = this.autoCanales();
    const ahora = this.ctx.currentTime;
    // Paso de subdivisión: los carriles de volumen y envío se dibujan en dB (o
    // en la curva del fader) pero el AudioParam rampa en ganancia LINEAL. Una
    // recta de −40 a 0 dB interpolada en ganancia ya está en −19 dB al 10 % del
    // recorrido: no es lo que muestra la línea. Se trocea la rampa y se convierte
    // en cada paso, así que lo que suena sigue la curva dibujada.
    const PASO_SEG = 0.015;
    const uA = this.startBeat + lbA;                 // el reloj del Lanzador (AUTOMATIZACIÓN DENTRO DE LOS CLIPS)
    for (let ci = 0; ci < canales.length; ci++) {
      const canal = canales[ci];
      const auto = canal.auto || {};
      const cla = acClaves(canal);                    // los carriles de sus clips
      if (!canal.auto && !cla) continue;
      for (const lane of acCarrilesDe(auto, cla)) {
        const pts = auto[lane] || [];
        if (arecEscribe(canal, lane)) continue;      // se está grabando: manda el mando
        const dst = this.autoDestino(canal, lane);
        if (!dst) continue;
        // los que se aplican con `set()` no se programan aquí: van por
        // aplicarAutoDirecta(), al ritmo del reloj del planificador
        if (!dst.p) continue;
        if (cla && cla.has(lane)) { this.acProgramar(canal, lane, dst, pbA, pbB, lbA, uA, PASO_SEG, ahora); continue; }
        if (!pts.length) continue;
        const tA = this.ctxTimeOf(lbA);
        const emitir = (b, t, primero) => {
          const t2 = Math.max(t + (dst.lat || 0), ahora);
          const bruto = autoValorEn(pts, b);
          const poner = (par, f) => {
            const val = f(bruto);
            if (primero) par.setValueAtTime(val, t2);
            else par.linearRampToValueAtTime(val, t2);
          };
          poner(dst.p, dst.f);
          if (dst.extra) poner(dst.extra.p, dst.extra.f);
        };
        // ancla al inicio del segmento: corta cualquier rampa que viniera de
        // antes, incluido el salto de bucle
        emitir(pbA, tA, true);
        const dur = this.b2s(pbB - pbA);
        if (dur <= 1e-6) continue;
        if (dst.lin) {
          // conversión lineal (paneo): basta con los puntos de ruptura reales
          /* (19-dic-2026) desde el primero que pasa de pbA, buscado a saltos
             (están ordenados: autoValorEn también lo da por hecho). */
          let i0 = 0;
          { let hi = pts.length; while (i0 < hi) { const m = (i0 + hi) >> 1; if (pts[m].b <= pbA) i0 = m + 1; else hi = m; } }
          for (let i = i0; i < pts.length && pts[i].b < pbB; i++) {
            const b = pts[i].b;
            if (b > pbA && b < pbB) emitir(b, this.ctxTimeOf(lbA + (b - pbA)), false);
          }
          emitir(pbB, this.ctxTimeOf(lbA + (pbB - pbA)), false);
        } else {
          const n = Math.max(1, Math.min(512, Math.ceil(dur / PASO_SEG)));
          for (let k = 1; k <= n; k++) {
            const f = k / n, b = pbA + (pbB - pbA) * f;
            emitir(b, this.ctxTimeOf(lbA + (pbB - pbA) * f), false);
          }
        }
      }
    }
  }
  /* Parámetros de dispositivo: los que no tienen AudioParam se aplican aquí,
     con el valor que les toca en la posición REAL del cabezal —no en la
     ventana de anticipación, que va 350 ms por delante—. Se llama desde el
     mismo pulso del reloj que planifica el audio. Sólo se escribe cuando el
     valor cambia: un carril plano no manda un mensaje al hilo de audio cada
     25 ms para decir lo mismo. */
  aplicarAutoDirecta() {
    if (!this.playing) return;
    /* La lista de vías se resuelve UNA vez y se guarda: buscar el dispositivo
       por su id dentro de la cadena, y el parámetro dentro de su tabla, en
       cada carril y doscientas veces por segundo, sería trabajo repetido para
       obtener siempre lo mismo. Se tira al reconstruir el grafo, que es lo
       único que puede cambiar la respuesta. */
    if (!this._autoVias) {
      const vias = [];
      this.autoCanales().forEach(canal => {
        const cla = acClaves(canal);                  // los carriles de sus clips (AUTOMATIZACIÓN DENTRO DE LOS CLIPS)
        if (!canal.auto && !cla) return;
        const auto = canal.auto || {};
        for (const lane of acCarrilesDe(auto, cla)) {
          const pts = auto[lane] || [];
          if (this.modManda(canal, lane)) continue;   // en este carril manda el Lefo
          if (arecEscribe(canal, lane)) continue;     // y en éste, el mando que se está grabando
          const dst = this.autoDestino(canal, lane);
          if (dst && dst.set) vias.push({ pts, dst, ult: NaN, id: canal.id, canal, lane, ac: !!(cla && cla.has(lane)) });
        }
      });
      /* Un carril de clip que ya no está —borrado, o su clip se fue— deja el
         parámetro en lo que diga la pista: si no, se quedaría en el último
         valor del clip hasta parar. */
      const hay = new Set(vias.map(v => v.id + '|' + v.lane));
      (this._acVias || []).forEach(v => { if (!hay.has(v.id + '|' + v.lane) && v.dst.quieto) { try { v.dst.quieto(); } catch (e) { globalThis.calla?.(e) } } });
      this._acVias = vias.filter(v => v.ac);
      this._autoVias = vias;
    }
    const vias = this._autoVias;
    if (!vias.length) return;
    const b0 = this.position(), lb = this.linearBeat();
    const nat = this.ctx && this.ctx.adelSeg ? this.ctx : null;   // (6f) el motor nativo, con pistas por delante
    for (let i = 0; i < vias.length; i++) {
      const v = vias[i];
      /* El dispositivo está procesando lo que sonó hace `lat`: se le escribe
         el valor de ENTONCES. (6f) Y en una pista que el motor nativo calcula
         por delante, el de lo que sonará dentro de su adelanto: así la
         automatización cae en su sitio. */
      const d = (v.dst.lat || 0) - (nat ? nat.adelantoDe(v.id) : 0);
      const lbX = d ? Math.max(0, lb - this.s2b(d)) : lb;
      const b = d ? this.mapBeat(lbX) : b0;
      const val = v.ac ? acValorTotal(this, v.canal, v.lane, b, this.startBeat + lbX, v.dst.escalon) : autoValorLane(v.pts, b, v.dst.escalon);
      if (val === v.ult) continue;      // carril plano: no se manda nada
      v.ult = val;
      v.dst.set(val);
    }
  }
  autoOlvidarVias() { this._autoVias = null; this._modVias = null; this._modMando = null; }
  /* Automatización de parámetros de dispositivo en un render OFFLINE.
     Un OfflineAudioContext renderiza de una tacada: no hay reloj que vaya
     escribiendo valores mientras suena, así que la vía de `set()` se quedaría
     entera fuera del archivo —lo que se oye y lo que se exporta dejarían de
     ser lo mismo, que es el peor fallo posible en un DAW—. La solución no
     necesita nada nuevo: `suspend(t)/resume()` para el render en un instante
     exacto, y es el mismo mecanismo que ya se usa para el progreso. Aquí se
     devuelve la lista de instantes y qué escribir en cada uno.
     Los escalonados —un tipo de filtro, un conmutador— sólo necesitan sus
     puntos de ruptura: entre dos puntos no hay nada que interpolar. */
  /* ============ MODULADORES ============
     Un modulador mueve parametros de otros dispositivos, y el unico mecanismo del
     archivo que cruza esa frontera es la automatizacion. Asi que se reutiliza
     entera: `autoDestino` resuelve la clave a un AudioParam o a un `set()`, y
     aqui solo se decide QUE valor escribir.

     Se SUMA sobre lo que ya hay, no se sustituye: si el mando dice −6 dB, el
     Lefo se mueve alrededor de −6 dB, y si ademas hay un carril de
     automatizacion escrito, alrededor de lo que diga el carril en ese punto.
     Un LFO que se llevara por delante el valor del panel obligaria a ajustar
     dos cosas para oir una, y dejaria el mando mintiendo. */
  compilarMods() {
    const vias = [], mando = new Set();
    this.autoCanales().forEach(canal => {
      const cad = devsDe(canal, 'audio');
      if (canal.inst && esRack(canal.inst.type)) cad.unshift(canal.inst);   // sus macros también
      let lanes = null;
      cad.forEach(d => {
        /* Cualquier dispositivo de la familia MODULADORES, no solo LeFou. Lo
           que sigue —rutas, destino, offset, escritor— es comun a todos. */
        /* CADENAS: una vía por macro con destinos (banner RACKS · LAS MACROS).
           La ruta lleva su asignación (`a`): el rango se lee en vivo. */
        if (esRack(d.type)) {
          const as = rackAsig(d);
          if (d.on === false || !as.length) return;
          if (!lanes) lanes = new Map(autoLanes(canal).map(l => [l.k, l]));
          for (let m = 0; m < RACK_MACROS; m++) {
            const rutas = [];
            as.forEach(a => {
              if (a.m !== m || !a.d) return;
              const car = lanes.get(a.d); if (!car) return;      // destino que ya no está
              const dst = this.autoDestino(canal, a.d); if (!dst) return;
              rutas.push({ i: 0, lane: a.d, amt: 1, a, dst, car, ult: NaN });
              mando.add((canal.id || 'master') + '|' + a.d);
            });
            if (rutas.length) vias.push({ canal, dev: d, mac: m, rutas, s: 0, ph: 0, suav: 0, lat: this.pdcOffSeg(d.id), apl: rackAplicar });
          }
          return;
        }
        if (!esModulador(d.type) || d.on === false || DEVICES[d.type].sinVia) return;
        if (!lanes) lanes = new Map(autoLanes(canal).map(l => [l.k, l]));
        const rutas = [];
        for (let i = 1, nr = modRutasN(d.type); i <= nr; i++) {
          const lane = d.params['r' + i + 'd'], amt = +d.params['r' + i + 'a'] || 0;
          if (!lane || !amt) continue;
          const car = lanes.get(lane);
          if (!car) continue;                       // destino fantasma: se ignora
          const dst = this.autoDestino(canal, lane);
          if (!dst) continue;
          /* Se guarda el CARRIL entero y no su min y su max: lo que hace falta
             es su normalizacion —`aY`/`deY`—, que es la misma que usa el mando. */
          /* `i`: el multiplicador de la ruta se lee del dispositivo en cada
             tic —cambiarlo no recompila nada ni devuelve el destino a su
             reposo—, y para leerlo hace falta saber qué ruta es. */
          rutas.push({ i, lane, amt, dst, car, ult: NaN });
          mando.add((canal.id || 'master') + '|' + lane);
        }
        /* SIEMPRE, tenga rutas o no. Un modulador sin destinos no escribe en
           nadie, pero tiene que seguir CORRIENDO: es lo que mueve el cabezal de
           ModMax y el visor de LeFou mientras se ajusta. Antes solo entraba si
           tenia una ruta con cantidad, y el aparato parecia muerto hasta que le
           asignabas un destino — lo encontro Lord Labsubs. */
        /* `lat`: lo que tarda el contenido en llegar al MODULADOR. Su fase va
           con lo que está procesando, como la de cualquier otro mando. */
        /* `apl`: cómo se suma a la base. KnobiOne llega hasta el extremo
           (`koAplicar`); los demás, medio recorrido a cada lado. */
        vias.push({ canal, dev: d, rutas, s: lefoSemilla(d.id), ph: 0, suav: 0, lat: this.pdcOffSeg(d.id),
          apl: d.type === 'knobione' ? koAplicar : lefoAplicar });
      });
    });
    this._modMando = mando;
    return vias;
  }
  /* Quien manda en un carril que tiene Lefo Y automatizacion: el Lefo. La
     automatizacion sigue dibujando la forma —se lee como valor base— pero deja
     de programar rampas, o las dos estarian escribiendo el mismo AudioParam y
     ganaria la ultima. */
  modManda(canal, lane) {
    if (!this._modVias) this._modVias = this.compilarMods();
    return !!(this._modMando && this._modMando.has((canal.id || 'master') + '|' + lane));
  }
  /* Al soltar las vias hay que devolver cada destino a su valor de reposo: si
     no, apagar un Lefo dejaria el filtro donde lo pillo el ultimo tic. */
  modOlvidar() {
    const vias = this._modVias;
    this._modVias = null; this._modMando = null;
    /* SÓLO LO QUE CAMBIA (20-dic-2026): sin vías no hay nada que devolver, y la
       mezcla, sólo la de los canales que tenían alguna (rehacerPistas llama
       aquí en cada cambio: con 200 pistas eran 1.800 órdenes por nada). */
    if (!vias || !vias.length) return;
    const canales = new Set(vias.map(v => (v.canal && v.canal !== this.P.master && v.canal.id) || 'master'));
    vias.forEach(v => v.rutas.forEach(r => {
      const x = this.modBase(v.canal, r.lane);
      try {
        if (r.dst.set) r.dst.set(r.dst.escalon ? Math.round(x) : x);
        else if (r.dst.p) r.dst.p.setTargetAtTime((r.dst.f || (q => q))(x), this.ctx.currentTime, 0.004);
      } catch (e) { globalThis.calla?.(e) }
    }));
    this.applyMix(canales);
  }
  /* `pulso`: el del paso, cuando se planifica fuera de línea (CONGELAR,
     APLANAR, EXPORTAR). Sin él, el de ahora: en un render, `position()` es el
     principio del tramo, y la base se quedaba en lo que dijera el carril ahí
     —la automatización de un mando que también mueve un modulador no salía en
     el archivo— (29-nov-2026). */
  modBase(canal, lane, pulso) {
    /* El clip que manda es la base (AUTOMATIZACIÓN DENTRO DE LOS CLIPS). */
    if ((pulso != null || this.playing) && acTiene(canal, lane) && !arecEscribe(canal, lane)) {
      const x = acValor(this, canal, lane, pulso != null ? pulso : this.position(), pulso != null ? null : this.lzU(), acEscalon(canal, lane));
      if (x != null) return x;
    }
    if (canal.auto && canal.auto[lane] && canal.auto[lane].length && (pulso != null || this.playing) && !arecEscribe(canal, lane)) {
      const car = autoLaneDe(canal, lane);
      return autoValorLane(canal.auto[lane], pulso != null ? pulso : this.position(), !!(car && car.escalon));
    }
    if (lane === 'vol') return +canal.vol || 0;
    if (lane === 'pan') return +canal.pan || 0;
    if (lane.slice(0, 4) === 'send') return +(canal.sends || [])[+lane.slice(4)] || 0;
    const pr = autoPartes(lane);
    if (!pr) return 0;
    const d = autoBuscaDev(canal, pr);
    if (!d) return 0;
    if (pr.p === '_on') return d.dev.on ? 1 : 0;
    const pad = autoPadPartes(pr.p);
    if (pad) {
      const pd = (d.dev.params.pads || {})[pad.nota];
      return pd ? +pd[pad.k] || 0 : 0;
    }
    return +d.dev.params[pr.p] || 0;
  }
  /* La fase de un Lefo, para que el visor ensene lo que esta pasando de verdad
     y no una animacion parecida. */
  modFase(id) {
    const vias = this._modVias;
    const v = vias && vias.find(x => x.dev.id === id);
    return v ? { ph: v.phUlt || 0, ciclo: v.cicloUlt || 0, paso: v.pasoUlt == null ? -1 : v.pasoUlt } : null;
  }
  /* LA VÍA HIJA de un multiplicador: la misma vía corriendo m veces más
     deprisa, con su propio suavizado y —en PeakMod— su propio procesador. Se
     crea la primera vez que una ruta la pide y se calcula UNA vez por tic
     aunque la pidan varias rutas (`tic`). Cuelga de su vía, así que al
     recompilar se rehace; lo que no puede volver a empezar —el estado de
     PeakMod— va por identificador (`pmxVivo`). */
  modHija(v, m) {
    if (!v.hijas) v.hijas = new Map();
    let h = v.hijas.get(m);
    if (!h) {
      h = { madre: v, mul: m, dev: v.dev, canal: v.canal, s: v.s, ph: 0, suav: NaN, pmx: null, tic: -1, val: 0, lat: v.lat };
      v.hijas.set(m, h);
    }
    return h;
  }
  /* El suavizado de una hija: el mismo polo que el de su madre (ver
     `aplicarMods`), con su propio estado. Arranca en el primer valor, no en
     cero: una ruta que se multiplica a media canción no tiene que barrer
     desde el centro. */
  modHijaSuave(h, val, su, dt) {
    if (!(h.suav === h.suav)) h.suav = val;
    if (su > 0) {
      const a = dt > 0 ? 1 - Math.exp(-dt / (0.002 + su * su * 0.35)) : 0;
      h.suav += (val - h.suav) * a; return h.suav;
    }
    h.suav = val; return val;
  }
  aplicarMods() {
    if (!this._modVias) this._modVias = this.compilarMods();
    const vias = this._modVias;
    /* Lo último escrito en cada destino vale lo que valen las vías que lo
       escribieron: unas vías nuevas (las compile quien las compile, también
       `modManda`) empiezan de cero, o un destino devuelto a su reposo no se
       volvería a mover hasta que cambiara el valor. */
    if (this._modUltDe !== vias) { this._modUlt = new Map(); this._modUltDe = vias; }
    if (!vias.length) return;
    const suma = new Map();   // destino → lo que va sumando cada ruta (ver abajo)
    const t = this.ctx.currentTime;
    /* El delta se saca del reloj de audio y se acota: una pestana en segundo
       plano o un render largo pueden dejar un hueco de segundos, y un LFO que
       salta medio minuto de golpe no es un LFO. */
    const dt = this._modT ? clamp(t - this._modT, 0, 0.25) : 0;
    this._modT = t;
    const bpm = this.bpm();
    /* El pulso del cabezal, SONANDO O NO. `position()` devuelve la posicion
       cuando suena y la del cabezal cuando esta parado, asi que lo que va al
       tempo se para con el transporte y ademas sigue al cabezal por el arreglo.
       Lo libre no lo usa: corre con el tiempo. */
    const pos0 = this.position(), lb = this.linearBeat();
    const nat = this.ctx && this.ctx.adelSeg ? this.ctx : null;   // (6f)
    const compas = Math.max(1, +P.sigN || 4);
    const tic = this._modTic = (this._modTic || 0) + 1;
    for (let i = 0; i < vias.length; i++) {
      const v = vias[i], p = v.dev.params;
      /* (6f) En una pista que el motor nativo calcula por delante, el valor de
         dentro de su adelanto: el de la pista del modulador, que es lo que
         suele modular. */
      const dl = (v.lat || 0) - (nat && this.playing ? nat.adelantoDe(v.canal && v.canal.id) : 0);
      const pos = dl && this.playing ? this.mapBeat(Math.max(0, lb - this.s2b(dl))) : pos0;
      /* El valor crudo lo pone cada TIPO; todo lo que viene despues es comun.
         `modCrudo` deja ademas en la via lo que su visor necesite pintar. */
      let val = modCrudo(v, p, pos, bpm, compas, dt);
      /* SUAVIZADO: un polo. Va DESPUES de lo que haga cada tipo a proposito —en
         LeFou, despues del glitch; en ModMax es el Glide—: es lo que deja tener
         escalones redondeados en vez de obligar a elegir entre roto y liso. */
      const su = clamp(+(p.suave != null ? p.suave : p.glide) || 0, 0, 1);
      if (su > 0) {
        /* Con dt = 0 el coeficiente es CERO —no ha pasado tiempo, no te
           muevas— y no uno. Estaba al reves, y no era un caso raro: este bucle
           corre 200 veces por segundo y `ctx.currentTime` no se refresca en el
           hilo principal a esa velocidad, asi que muchas llamadas seguidas ven
           el mismo instante. En cada una de ellas el valor saltaba al destino y
           deshacia lo que habian suavizado las otras: el mando no hacia nada. */
        const a = dt > 0 ? 1 - Math.exp(-dt / (0.002 + su * su * 0.35)) : 0;
        v.suav += (val - v.suav) * a; val = v.suav;
      } else v.suav = val;
      /* Sin cantidad general: la de cada ruta es la unica. Un mando que
         multiplicara las ocho no anadia ninguna decision que no se pudiera
         tomar en la propia ruta, y obligaba a ajustar dos cosas para oir una. */
      for (let j = 0; j < v.rutas.length; j++) {
        const r = v.rutas[j];
        /* MODULADORES · TRES ARREGLOS (22-nov-2026): VARIAS RUTAS AL MISMO
           DESTINO SE SUMAN. Antes cada ruta partía del valor del mando y lo
           escribía, así que sonaba sólo la última (un Stepper y un LeFou al
           mismo corte: sólo uno). Ahora la segunda parte de lo que dejó la
           primera —en recorrido de mando, como siempre— y el destino se
           escribe UNA vez por tic, con el total, al final. */
        const k = (v.canal.id || 'master') + '|' + r.lane;
        const prev = suma.get(k);
        const base = prev ? prev.x : this.modBase(v.canal, r.lane);
        /* Una ruta multiplicada lee su vía hija; la de ×1, el valor de siempre. */
        const mu = modMultDe(p, r.i);
        let vr = val;
        /* DATAMOD: la ruta lee el canal que diga su fuente (`r<i>f`). */
        if (v.canales && p['r' + r.i + 'f'] != null) vr = v.canales[clamp(Math.round(+p['r' + r.i + 'f']), 0, v.canales.length - 1)] || 0;
        if (mu !== 1) {
          const h = this.modHija(v, mu);
          if (h.tic !== tic) { h.tic = tic; h.val = this.modHijaSuave(h, modCrudo(h, p, pos, bpm, compas, dt), su, dt); }
          vr = h.val;
        }
        const x = (v.apl || lefoAplicar)(r.car, base, vr * r.amt, r);
        if (prev) { prev.x = x; prev.rutas.push(r); }
        else suma.set(k, { x, dst: r.dst, rutas: [r] });
      }
    }
    /* La escritura, una por destino. `r.ult` es lo que suena (con todas las
       rutas sumadas): lo leen las macros que se ven (RACKS · LAS MACROS SE VEN). */
    suma.forEach((w, k) => {
      let x = w.x;
      if (w.dst.escalon) x = Math.round(x);
      w.rutas.forEach(r => { r.ult = x; r.tic = tic; });   // el tic: quién escribió el último
      if (x === this._modUlt.get(k)) return;               // no ha cambiado: no se manda nada
      this._modUlt.set(k, x);
      try {
        if (w.dst.set) w.dst.set(x);
        else if (w.dst.p) {
          w.dst.p.setTargetAtTime((w.dst.f || (q => q))(x), t, 0.004);
          if (w.dst.extra) w.dst.extra.p.setTargetAtTime(w.dst.extra.f(x), t, 0.004);
        }
      } catch (e) { globalThis.calla?.(e) }
    });
  }
  /* Los Lefos en un render OFFLINE. Sin esto, lo que se oye y lo que se exporta
     dejarian de ser lo mismo, que es el peor fallo posible en un DAW — la misma
     razon por la que existe `planAutoOffline`. Se devuelve una lista de
     instantes igual que alli, y se resuelve con el mismo `suspend/resume`. */
  planModOffline(a, b, maxPasos) {
    const vias = this.compilarMods();
    if (!vias.length) return [];
    const dur = Math.max(1e-6, this.durEntre(a, b));
    const tope = Math.max(64, maxPasos || 20000);
    const compas = Math.max(1, +P.sigN || 4);
    let paso = 0.005, plan = [];
    for (let intento = 0; intento < 8; intento++) {
      plan = [];
      /* PeakMod exporta con su propia instancia del módulo, devuelta a como
         nació en cada intento: dos exportaciones dan lo mismo. */
      if (typeof pmxOfflineReinicio === 'function') pmxOfflineReinicio();
      vias.forEach(v => { v.ph = 0; v.suav = 0; v.pmx = null; v.hijas = null; v.dmSu = null; v.dmTr = null; v.rutas.forEach(r => { r.ult = NaN; r.ultSuma = NaN; }); });
      let tic = 0;
      for (let t = 0; t < dur - 1e-9; t += paso) {
        tic++;
        const beat = tempoS2B(this.sAncla + t);
        let cambia = null;
        const suma = new Map();   // como en vivo: varias rutas a un destino se suman
        vias.forEach(v => {
          const p = v.dev.params;
          /* El mismo despacho que en vivo, y a proposito: lo que se exporta y
             lo que se oye tienen que salir de la MISMA cuenta. La diferencia es
             que aqui el pulso lo da `beat` y no el transporte. */
          let val = modCrudoOffline(v, p, beat, t, compas);
          const su = clamp(+(p.suave != null ? p.suave : p.glide) || 0, 0, 1);
          if (su > 0) {
            const aa = 1 - Math.exp(-paso / (0.002 + su * su * 0.35));
            v.suav += (val - v.suav) * aa; val = v.suav;
          } else v.suav = val;
          v.rutas.forEach(r => {
            const k = (v.canal.id || 'master') + '|' + r.lane, prev = suma.get(k);
            const base = prev ? prev.x : this.modBase(v.canal, r.lane, beat);
            const mu = modMultDe(p, r.i);
            let vr = val;
            if (v.canales && p['r' + r.i + 'f'] != null) vr = v.canales[clamp(Math.round(+p['r' + r.i + 'f']), 0, v.canales.length - 1)] || 0;
            if (mu !== 1) {
              const h = this.modHija(v, mu);
              if (h.tic !== tic) { h.tic = tic; h.val = this.modHijaSuave(h, modCrudoOffline(h, p, beat, t, compas), su, paso); }
              vr = h.val;
            }
            const x = (v.apl || lefoAplicar)(r.car, base, vr * r.amt, r);
            /* El desplazamiento del último que suma: cada destino se escribe una
               vez, cuando le llega el contenido al último modulador. */
            if (prev) { prev.x = x; prev.lat = v.lat || 0; prev.r = r; }
            else suma.set(k, { x, dst: r.dst, lat: v.lat || 0, r });
          });
        });
        suma.forEach(w => {
          let x = w.x;
          if (w.dst.escalon) x = Math.round(x);
          if (x === w.r.ultSuma) return;
          w.r.ultSuma = x;
          /* Agrupado por desplazamiento: cada modulador escribe cuando le
             llega el contenido, no todos a la vez. */
          if (!cambia) cambia = new Map();
          if (!cambia.has(w.lat)) cambia.set(w.lat, []);
          cambia.get(w.lat).push([w.dst, x]);
        });
        if (cambia) cambia.forEach((lista, lat) => plan.push({
          t: +(t + lat).toFixed(6),
          escribir: () => lista.forEach(([d, x]) => {
            try { if (d.set) d.set(x); else if (d.p) d.p.setValueAtTime((d.f || (q => q))(x), 0); } catch (e) { globalThis.calla?.(e) }
          })
        }));
      }
      if (plan.length <= tope) break;
      paso *= 2;
    }
    return plan;
  }
  planAutoOffline(a, b, maxPasos) {
    const vias = [];
    this.autoCanales().forEach(canal => {
      const cla = acClaves(canal);                    // AUTOMATIZACIÓN DENTRO DE LOS CLIPS
      if (!canal.auto && !cla) return;
      const auto = canal.auto || {};
      for (const lane of acCarrilesDe(auto, cla)) {
        const pts = auto[lane] || [];
        if (this.modManda(canal, lane)) continue;   // en este carril manda el Lefo
        const dst = this.autoDestino(canal, lane);
        if (dst && dst.set) vias.push({ pts, dst, canal, lane, ac: !!(cla && cla.has(lane)) });
      }
    });
    if (!vias.length) return [];
    const dur = Math.max(1e-6, this.durEntre(a, b));
    const tope = Math.max(64, maxPasos || 20000);
    /* Paso fino y FIJO —5 ms— y no «la duración partida entre un tope»: con esa
       segunda regla una exportación de tres minutos habría salido con pasos de
       90 ms, o sea mucho menos fiel que la misma automatización en un render
       corto. Lo que evita que se dispare el coste es lo de después: de todos
       los instantes candidatos sólo se para en aquellos donde ALGÚN carril
       cambia de valor. Un carril plano durante dos minutos no cuesta ni una
       parada; un barrido de cuatro segundos las tiene todas. */
    let paso = 0.005;
    let plan = [];
    for (let intento = 0; intento < 8; intento++) {
      const marcas = new Set([0]);
      for (let t = paso; t < dur - 1e-9; t += paso) marcas.add(+t.toFixed(6));
      // y los puntos de ruptura exactos, para que un escalón caiga donde se dibujó
      vias.forEach(v => v.pts.forEach(pt => {
        if (pt.b >= a && pt.b <= b) marcas.add(+Math.max(0, this.durEntre(a, pt.b)).toFixed(6));
      }));
      // y los de los clips: sus bordes, sus vueltas y sus puntos
      vias.forEach(v => { if (v.ac) acMarcas(v.canal, v.lane).forEach(x => { if (x >= a && x <= b) marcas.add(+Math.max(0, this.durEntre(a, x)).toFixed(6)); }); });
      const orden = [...marcas].sort((x, y) => x - y);
      const ultimo = new Array(vias.length).fill(NaN);
      plan = [];
      for (const t of orden) {
        const beat = tempoS2B(this.sAncla + t);
        let cambia = null;
        for (let i = 0; i < vias.length; i++) {
          const vi = vias[i];
          const val = vi.ac ? acValorTotal(this, vi.canal, vi.lane, beat, null, vi.dst.escalon) : autoValorLane(vi.pts, beat, vi.dst.escalon);
          if (val === ultimo[i]) continue;
          ultimo[i] = val;
          /* Cada carril, cuando el contenido llega a SU dispositivo (ver PDC). */
          const lat = vias[i].dst.lat || 0;
          if (!cambia) cambia = new Map();
          if (!cambia.has(lat)) cambia.set(lat, []);
          cambia.get(lat).push([vias[i].dst, val]);
        }
        if (cambia) cambia.forEach((lista, lat) =>
          plan.push({ t: +(t + lat).toFixed(6), escribir: () => lista.forEach(([d, v]) => d.set(v)) }));
      }
      if (plan.length <= tope) break;
      paso *= 2;                       // demasiado: se ensancha y se repite
    }
    return plan;
  }
  /* Al parar o saltar hay que soltar lo programado y volver al valor estático */
  limpiarAutomatizacion() {
    const ahora = this.ctx.currentTime;
    this.autoCanales().forEach(canal => {
      const cla = acClaves(canal);                    // y los de sus clips
      if (!canal.auto && !cla) return;
      for (const lane of acCarrilesDe(canal.auto || {}, cla).concat(Object.keys(canal.auto || {}).filter(k => !(canal.auto[k] && canal.auto[k].length)))) {
        const dst = this.autoDestino(canal, lane);
        if (!dst) continue;
        if (dst.p) {
          try { dst.p.cancelScheduledValues(ahora); } catch (e) { globalThis.calla?.(e) }
          if (dst.extra) { try { dst.extra.p.cancelScheduledValues(ahora); } catch (e) { globalThis.calla?.(e) } }
        }
        // y el dispositivo vuelve a lo que dice el proyecto, que es lo que
        // enseña su panel: si no, parar dejaba el mando mintiendo
        else if (dst.quieto) dst.quieto();
      }
    });
    this.autoOlvidarVias();
  }
  /* ¿este parámetro lo lleva la automatización? applyMix no debe pisarlo */
  autoActivo(canal, lane) {
    /* Un Lefo cuenta como carril a estos efectos: si `applyMix` volviera a
       escribir el volumen en cada reconstruccion, el Lefo y el mezclador se
       pisarian a cada cambio de cualquier otra cosa. */
    if (this.modManda(canal, lane)) return true;
    if (arecEscribe(canal, lane)) return false;    // se está grabando: lo pone el mando
    return !!(this.playing && ((canal.auto && canal.auto[lane] && canal.auto[lane].length) || acTiene(canal, lane)));
  }

  /* Un dispositivo MIDI no tiene nodo que mover: es una función pura de la posición
     que se resuelve al planificar. Automatizarlo, por tanto, no es programar
     nada en el hilo de audio sino pasarle una COPIA con los parámetros que le
     tocan en ese pulso. Devuelve el dispositivo tal cual si no tiene ni un
     carril escrito, que es el caso normal y no debe costar nada. */
  /* `u`: el reloj del Lanzador en `beat` (AUTOMATIZACIÓN DENTRO DE LOS
     CLIPS); sin él, sólo cuentan los clips del arreglo. */
  devMidiAuto(t, d, beat, u) {
    const cla = acClaves(t);
    if (!t.auto && !cla) return d;
    const auto = t.auto || {};
    const meta = MIDIFX[d.type];
    let ps = null, enc = null;
    for (const lane of acCarrilesDe(auto, cla)) {
      const pts = auto[lane] || [];
      if (arecEscribe(t, lane)) continue;
      const pr = autoPartes(lane);
      if (!pr || pr.devId !== d.id) continue;
      const ac = !!(cla && cla.has(lane));
      const vl = esc => ac ? acValorTotal(this, t, lane, beat, u, esc) : autoValorLane(pts, beat, esc);
      /* el bypass del dispositivo MIDI: la copia sale encendida o apagada, y
         quien la recibe se salta el apagado (ver `dd.on === false`) */
      if (pr.p === '_on') { enc = vl(true) >= 0.5; continue; }
      const p = (meta.p || []).find(x => x.k === pr.p);
      if (!p) continue;
      let v = vl(!!(p.step || p.sw || p.opts));
      if (p.opts) v = p.opts[clamp(Math.round(v), 0, p.opts.length - 1)];
      if (!ps) ps = Object.assign({}, d.params);
      ps[pr.p] = v;
    }
    if (!ps && enc === null) return d;
    const cp = Object.assign({}, d);
    if (ps) cp.params = ps;
    if (enc !== null) cp.on = enc;
    return cp;
  }
  /* ¿tiene este dispositivo MIDI un carril de bypass escrito? Si lo tiene, aunque
     ahora esté apagado puede encenderse en el pulso siguiente, y no se puede
     sacar de la lista antes de preguntar. */
  midiOnAutomatizado(t, d) {
    const p = t && t.auto && t.auto[AUTO_PRE + d.id + ':_on'];
    return !!(p && p.length) || acTiene(t, AUTO_PRE + d.id + ':_on');
  }

  /* Notas de los clips de una pista en [a,b), ya en posición absoluta y con
     las repeticiones de bucle resueltas. */
  /* Recoge las notas de los clips de una pista que caen en [a, b).
     El GROOVE se aplica aquí, que es el único sitio por el que pasan todas:
     el arreglo, el bucle y la exportación usan este mismo camino, así que lo
     que se oye y lo que se exporta no pueden separarse.
     La ventana de BÚSQUEDA se amplía hacia atrás lo que el groove pueda
     retrasar: una nota recta que cae justo antes de `a` entra en la ventana
     al retrasarse, y sin ese margen se perdería para siempre —no la recoge
     este segmento porque aún no ha llegado, ni el anterior porque ya pasó—.
     Por el otro lado no hace falta margen: la que se va más allá de `b` la
     descarta este segmento y la recoge el siguiente, que mira ese mismo
     trozo con su propio margen. */
  gatherMidi(t, a, b) {
    const out = [];
    const hh = this.nodes.get(t.id), sos = !(hh && hh.inst && hh.inst._midiOut);   // ver PEDAL DE SOSTENIDO
    const mg = grooveMax(this.P);
    const aw = a - mg;
    const cls = this.offline || typeof V === 'undefined' || !V.tomaEscucha ? t.clips : t.clips.map(x => tomaEscuchada(t, x));   // ESCUCHAR UNA TOMA
    cls.forEach(cl => {
      if (cl.mute) return;
      const cA = cl.start, cB = cl.start + cl.len;
      if (cB <= aw || cA >= b) return;
      bucPases(cl).forEach((pz, vuelta) => {
        const base = cA + pz.b0, anc = pz.b1 - pz.b0;
        if (base >= cB) return;
        /* SÓLO LO DE ESTE TRAMO (19-dic-2026): un pase que acaba antes de la
           ventana (con su margen del groove) o empieza después no tiene nada
           que dar: sus notas, y los golpes de sus notas, caen dentro de él.
           Un clip de un compás en bucle a lo largo de cien recorría las cien
           vueltas, nota a nota, en cada llamada. */
        if (cA + pz.b1 < aw - 1e-6 || base >= b) return;
        (cl.notes || []).forEach(nt => {
          /* La nota entra en este pase si cae dentro de SU ventana de
             contenido: en el primero, la entrada más la primera vuelta; en
             los demás, sólo la vuelta. */
          if (nt.s < pz.c0 - 1e-9 || nt.s >= pz.c0 + anc - 1e-9) return;
          const recta = base + (nt.s - pz.c0);
          /* La ventana antes que la condición (que no cambia nada: mira la
             nota y la vuelta), que con «pre» ordena las notas del clip. */
          const rat = notaRat(nt) > 1;
          if (recta >= b || (!rat && recta < aw - 1e-9)) return;
          if (!notaSuena(cl, nt, vuelta)) return;      // probabilidad y condición
          /* Con golpes (`nt.r`), cada uno con su ventana (`notaGolpes`). */
          if (rat) {
            out.push(...notaGolpes(this.P, nt.vd ? Object.assign({}, nt, { v: notaVel(cl, nt, vuelta) }) : nt, recta, Math.min(nt.l, cB - recta, base + anc - recta), a, b, aw, nt.x));
            return;
          }
          if (recta < aw - 1e-9 || recta >= b) return;
          const abs = grooveAplicar(this.P, recta);
          if (abs < a - 1e-9 || abs >= b - 1e-9) return;     // ver «(6h) La ventana» en `notaGolpes`
          /* La duración se recorta contra la posición RECTA: la nota se
             retrasa entera, no se acorta por el camino. Un paso impar al
             final de una vuelta se sale de ella, que es lo que hace el
             aparato: la nota swingueada suena tarde, no se recorta. */
          out.push({ abs, p: nt.p, v: nt.vd ? notaVel(cl, nt, vuelta) : nt.v, l: Math.max(0.02, Math.min(sos ? sosLargo(cl, nt, pz.c0 + anc) : nt.l, cB - recta, base + anc - recta)), x: nt.x });
        });
      });
    });
    return out;
  }

  /* ==========================================================================
     LANZADOR · lo que suena (ver el banner LANZADOR del modelo)
     `this.lz`, por pista: `reps` —los lanzamientos, `{cl, slot, u0, uS,
     gen}` en pulsos sin doblar: empieza en `u0` y se para en `uS`—, `bloq`
     —los tramos en que el arreglo de la pista calla— y `enLanz` —si la pista
     es ahora del Lanzador—. Todo decide en el FUTURO, en el punto de la
     rejilla de lanzamiento (`lzQ`), y por eso cada decisión hace tres cosas:
     apuntarlo, cortar en ese punto lo que el lector de audio ya tenga
     encolado (`quitar` con `en`) y, si el punto cae dentro de lo ya
     planificado, planificar ese trozo para esa pista (`lzAlDia`).
     ======================================================================== */
  lzU() { return this.playing ? this.startBeat + this.linearBeat() : (this.startBeat || 0); }
  lzSt(t) {
    let s = this.lz.get(t.id);
    if (!s) this.lz.set(t.id, s = { reps: [], bloq: [], enLanz: false });
    return s;
  }
  /* El punto de lanzamiento: el de la rejilla en o después de ahora. Con el
     transporte recién arrancado —aún no ha llegado su primera muestra— es el
     principio. */
  lzQ(codClip) {
    const lb = this.playing ? this.linearBeat() : 0;
    if (lb < 0.02) return this.startBeat;
    const cod = codClip || (this.P.lanz && this.P.lanz.cuant) || '1c';
    /* Un poco por delante de ahora: lo que se lanza «ya» necesita tiempo
       para llegar al hilo de audio. */
    return lzCuantizar(this.startBeat + lb + (cod === 'no' ? this.s2b(0.03) : 0), cod);
  }
  lzTrama(u) { return Math.round(this.ctxTimeOf(u - this.startBeat) * this.ctx.sampleRate); }
  /* Lo que suena de esa pista se acaba en Q: los lanzamientos y lo ya
     encolado en su lector de audio, arreglo incluido. */
  lzCortar(t, st, Q) {
    st.reps.forEach(r => { if (r.uS > Q) r.uS = Math.max(lzDesde(r), Q); });
    const h = this.nodes.get(t.id);
    if (h && h.warp && this.playing) h.warp.port.postMessage({ t: 'quitar', cid: null, en: this.lzTrama(Q), f: 256 });
  }
  lzLanzar(t, slot, Q, o) {
    if (congActiva(t)) return;      // congelada: suena su audio (ver CONGELAR)
    const cl = t.slots && t.slots[slot];
    if (!cl || !lzTipo(t)) return this.lzParar(t, Q);
    if (Q == null) Q = this.lzQ(lzCuantClip(cl));
    const st = this.lzSt(t);
    st.previa = 0;            // un lanzamiento de verdad: la pista ya es del Lanzador
    /* LEGATO: por donde iba lo que suena en Q (ver LOS MODOS DE LANZAMIENTO). */
    let u0 = Q;
    if (lzLegato(cl) && !(o && o.sinLegato)) {
      const ant = st.reps.filter(r => !r.previa && lzDesde(r) <= Q + 1e-9 && lzFin(r) > Q + 1e-9).pop();
      if (ant) u0 = ant.u0;          // la misma distancia desde su lanzamiento
    }
    /* El que sonaba en Q, para Volver al anterior (ACCIONES DE SEGUIMIENTO):
       relanzar el mismo clip hereda el anterior de antes. */
    const prev = st.reps.filter(r => !r.previa && r.slot >= 0 && lzDesde(r) <= Q + 1e-9 && lzFin(r) > Q - 1e-9).pop();
    this.lzCortar(t, st, Q);
    if (!st.enLanz) { st.enLanz = true; st.bloq.push([Q, Infinity]); }
    const rep = { cl, slot, u0, uS: Infinity, gen: ++this.lzGen };
    if (prev) { const a = prev.slot !== slot ? prev.slot : prev.ant; if (a != null) rep.ant = a; }
    if (u0 < Q - 1e-9) rep.uD = Q;
    const amt = lzVelClip(cl), vel = o && o.vel != null ? clamp(+o.vel, 0, 1) : 1;
    if (amt && vel < 1) rep.g = Math.max(1e-3, 1 - amt * (1 - vel));
    st.reps.push(rep);
    if (this.lzGrab) this.lzGrab.reps.push({ t, r: rep });   // grabando al arreglo
    this.lzVer++;
    this.lzAlDia(t, Q);
    return Q;
  }
  /* LA ESCUCHA DE LOOPAI (10-oct-2026): un clip que NO está en el proyecto
     suena en su pista como uno lanzado —en el siguiente punto de la rejilla,
     por su cadena, al tempo y en el tono del proyecto— y no se graba al
     arreglo. Si la pista no estaba en el Lanzador, al acabar la escucha
     vuelve a su arreglo (`st.previa`), y también al parar el transporte.
     Lanzar otra escucha encima la sustituye en el mismo punto, sin hueco. */
  lzPrevia(t, cl, Q) {
    if (Q == null) Q = this.lzQ();
    const st = this.lzSt(t);
    this.lzCortar(t, st, Q);
    if (!st.enLanz) { st.enLanz = true; st.bloq.push([Q, Infinity]); st.previa = 1; }
    st.reps.push({ cl, slot: -1, previa: 1, u0: Q, uS: Infinity, gen: ++this.lzGen });
    this.lzVer++;
    this.lzAlDia(t, Q);
    return Q;
  }
  lzPreviaFin(t, Q) {
    const st = this.lz.get(t.id);
    if (!st) return null;
    if (Q == null) Q = this.lzQ();
    this.lzCortar(t, st, Q);
    if (st.previa) {
      st.bloq.forEach(b => { if (b[1] === Infinity) b[1] = Math.max(b[0], Q); });
      st.enLanz = false; st.previa = 0;
      this.lzAlDia(t, Q, true);
    }
    this.lzVer++;
    return Q;
  }
  /* Lo que se escuchaba se ha volcado a un hueco: sigue sonando, ahora como
     el clip de ese hueco, y la pista se queda en el Lanzador. */
  lzPreviaVolcada(t, cl, slot) {
    const st = this.lz.get(t.id); if (!st) return false;
    const r = st.reps.find(x => x.previa && x.cl === cl && lzFin(x) > this.lzU());
    if (!r) return false;
    r.previa = 0; r.slot = slot; st.previa = 0;
    if (this.lzGrab) this.lzGrab.reps.push({ t, r });
    this.lzVer++;
    return true;
  }
  lzParar(t, Q) {
    const st = this.lz.get(t.id);
    if (!st) return null;
    if (Q == null) Q = this.lzQ();
    this.lzCortar(t, st, Q);
    this.lzVer++;
    return Q;
  }
  /* GRABAR EN UN HUECO: la pista pasa al Lanzador en Q —su arreglo calla y
     lo que sonaba de él se para—, sin lanzar nada (ver `lzGrabarHueco`). */
  lzReservar(t, Q) {
    if (Q == null) Q = this.lzQ();
    const st = this.lzSt(t);
    st.previa = 0;
    this.lzCortar(t, st, Q);
    if (!st.enLanz) { st.enLanz = true; st.bloq.push([Q, Infinity]); }
    this.lzVer++;
    this.lzAlDia(t, Q);
    return Q;
  }
  lzPararTodo(Q) {
    if (Q == null) Q = this.lzQ();
    this.lzEscSg = null;          // y la acción de seguimiento de la escena
    this.P.tracks.forEach(t => { if (this.lz.has(t.id)) this.lzParar(t, Q); });
    return Q;
  }
  /* VOLVER AL ARREGLO: cada pista que estaba en el Lanzador vuelve a sonar
     su arreglo desde Q. Los clips de audio que se cortaron se vuelven a
     encolar desde ahí: su clave lleva el borde del tramo libre. */
  lzVolver(Q) {
    if (Q == null) Q = this.lzQ();
    this.lzEscSg = null;
    this.P.tracks.forEach(t => {
      const st = this.lz.get(t.id);
      if (!st || !st.enLanz) return;
      this.lzCortar(t, st, Q);
      st.bloq.forEach(b => { if (b[1] === Infinity) b[1] = Math.max(b[0], Q); });
      st.enLanz = false; st.previa = 0;
      this.lzAlDia(t, Q, true);
    });
    // y el tempo del mapa vuelve en el mismo punto que las pistas
    if (this.lzTempoEn(Q) != null) this.lzTempoPoner(null, Q);
    this.lzVer++;
    return Q;
  }
  lzEscena(i, Q) {
    /* Un clip con cuantización propia entra en su punto; los demás y el
       tempo, en el de la escena. Con Q dado, todo en Q. */
    const propia = Q == null;
    if (Q == null) Q = this.lzQ();
    this.P.tracks.forEach(t => {
      if (!lzTipo(t)) return;
      const qc = propia && t.slots && lzCuantClip(t.slots[i]);
      if (t.slots && t.slots[i]) this.lzLanzar(t, i, qc ? this.lzQ(qc) : Q);
      else if (this.lzSuena(t)) this.lzParar(t, Q);
    });
    /* El tempo de la escena entra en el mismo punto que sus clips. Una
       escena sin tempo no lo cambia. */
    const bpm = lzTempoEscena(this.P.lanz && this.P.lanz.escenas[i]);
    if (bpm != null) this.lzTempoPoner(bpm, Q);
    /* Su acción de seguimiento cuenta desde aquí (ver `lzSgTic`). */
    const e0 = this.P.lanz && this.P.lanz.escenas[i];
    this.lzEscSg = e0 ? { i, id: e0.id, u: Q } : null;
    return Q;
  }
  /* ¿Suena —o va a sonar— algo del Lanzador en la pista? */
  lzSuena(t) {
    const st = this.lz.get(t.id); if (!st) return false;
    const u = this.lzU();
    return st.reps.some(r => lzFin(r) > u);
  }
  /* VOLVER AL ARREGLO de una sola pista: la acción de seguimiento. */
  lzVolverPista(t, Q) {
    const st = this.lz.get(t.id);
    if (!st || !st.enLanz) return null;
    this.lzCortar(t, st, Q);
    st.bloq.forEach(b => { if (b[1] === Infinity) b[1] = Math.max(b[0], Q); });
    st.enLanz = false; st.previa = 0;
    this.lzAlDia(t, Q, true);
    this.lzVer++;
    return Q;
  }
  /* LAS ACCIONES DE SEGUIMIENTO (ver su banner en el modelo): lo que salta
     de aquí a `antes` pulsos se decide ya y se apunta en su punto. Primero la
     escena, que manda: lo que lanza pasa a ser lo último de cada pista y el
     seguimiento de los clips de antes ya no corre. Lo que se ha pasado de
     largo más de un pulso —el botón global estaba apagado, la ventana
     dormía— se da por perdido. Devuelve cuántas ha hecho. */
  lzSgTic(antes, rnd) {
    if (!this.playing || !this.P.lanz || this.P.lanz.sgOff) return 0;
    const u = this.lzU(), lim = u + antes, tarde = u - Math.max(antes, 1);
    let n = 0;
    const es = this.lzEscSg, esc = this.P.lanz.escenas;
    if (es) {
      const e = esc[es.i], sg = e && e.id === es.id ? lzSgEscena(e) : null;
      if (sg && es.u + sg.t <= lim) {
        const T = es.u + sg.t;
        this.lzEscSg = null;
        if (T >= tarde) {
          const el = lzSgElegir(sg, rnd), todas = esc.map((_, i) => i);
          const d = el && lzSgDestino(el.acc, el.j, es.i, todas, [todas], sg, null, rnd);
          const Qx = Math.max(T, u + this.s2b(0.03));
          if (d && d.o === 'parar') { this.lzPararTodo(Qx); n++; }
          else if (d && d.o === 'lanzar') { this.lzEscena(d.s, Qx); n++; }
        }
      }
    }
    this.P.tracks.forEach(t => {
      const st = this.lz.get(t.id); if (!st || !t.slots) return;
      const r = st.reps.filter(x => !x.previa && x.slot >= 0).pop();
      if (!r || r.sgHecho || t.slots[r.slot] !== r.cl) return;
      const sg = lzSgClip(r.cl); if (!sg) return;
      const T = lzSgCuando(r, sg);
      if (T > lim || lzFin(r) < T - 1e-6) return;
      r.sgHecho = 1;
      if (T >= tarde && this.lzSgHacer(t, r, sg, T, rnd)) n++;
    });
    return n;
  }
  /* Hacer la acción de un lanzamiento en T. Falso si no hace nada. */
  lzSgHacer(t, r, sg, T, rnd) {
    const el = lzSgElegir(sg, rnd); if (!el) return false;
    const huecos = (t.slots || []).map((c, i) => c ? i : -1).filter(i => i >= 0);
    const d = lzSgDestino(el.acc, el.j, r.slot, huecos, lzGrupos(t), sg, r.ant, rnd);
    if (!d) return false;
    const Qx = Math.max(T, this.lzU() + this.s2b(0.03));
    if (d.o === 'parar') this.lzParar(t, Qx);
    else if (d.o === 'arreglo') this.lzVolverPista(t, Qx);
    else {
      /* La cuantización propia del destino manda; la del Lanzador, no. */
      const q = lzCuantClip(t.slots[d.s]);
      this.lzLanzar(t, d.s, q ? lzCuantizar(Qx - 1e-6, q) : Qx, { sinLegato: d.otra });
    }
    return true;
  }
  /* Si Q cae dentro de lo ya planificado, ese trozo se planifica otra vez
     para esta pista: sólo lo del Lanzador, o con `arr` también el arreglo,
     al volver a él. */
  lzAlDia(t, Q, arr) {
    if (!this.playing) return;
    const lbQ = Q - this.startBeat;
    if (lbQ >= this.schedLB - 1e-9) return;
    const desde = Math.max(lbQ, this.linearBeat());
    const pb = this.mapBeat(desde);
    this.scheduleSegment(pb, pb + (this.schedLB - desde), desde, { pista: t, soloLz: !arr });
  }
  /* Al arrancar: nada suena del Lanzador, pero las pistas que eran suyas
     siguen siéndolo —con el arreglo callado— hasta VOLVER AL ARREGLO. */
  lzArrancar() {
    this.lzEnc.clear(); this.lzGrab = null; this.lzEscSg = null;
    this.lz.forEach(st => { if (st.previa) { st.enLanz = false; st.previa = 0; } st.reps = []; st.bloq = st.enLanz ? [[-Infinity, Infinity]] : []; });
    this.lzVer++;
  }
  lzParada() {
    this.lzGrab = null; this.lzEscSg = null;
    this.lz.forEach(st => { if (st.previa) { st.enLanz = false; st.previa = 0; } st.reps = []; st.bloq = st.enLanz ? [[-Infinity, Infinity]] : []; });
    this.lzEnc.clear();
    this.lzVer++;
  }
  /* ---- EL TEMPO DE LAS ESCENAS (8-nov-2026) ----
     `lzTempos`: los cambios de tempo que ha pedido el Lanzador, en orden y en
     pulsos sin doblar —`{u, bpm}`, y `bpm` null es volver al mapa—. El
     primero puede ir en −∞: lo que ya sonaba antes de reanclar o de parar.
     El último que ha sonado manda hasta VOLVER AL ARREGLO, aunque se paren
     los clips o el transporte, como el arreglo callado de una pista del
     Lanzador. El reloj, `this.tab`, sale de aquí. */
  tablaVigente() {
    const mapa = tempoTabla();
    let tab = mapa;
    for (const c of this.lzTempos) tab = tempoEmpalmar(tab, c.bpm == null ? mapa : tempoTablaFija(c.bpm), c.u);
    return tab;
  }
  lzTempoEn(u) {
    let r = null;
    for (const c of this.lzTempos) if (c.u <= u + 1e-9) r = c.bpm;
    return r;
  }
  /* El tempo de escena que suena ahora, o null si suena el mapa. */
  lzTempoVivo() { return this.lzTempos.length ? this.lzTempoEn(this.lzU()) : null; }
  /* Desde `Q` —o desde ya—, este tempo; con `null`, el del mapa. Lo que
     viniera detrás de Q se cae: el último en pedirse manda. Parado, vale
     desde siempre. */
  lzTempoPoner(bpm, Q) {
    const u = !this.playing ? -Infinity : (Q == null ? this.lzU() : Q);
    this.lzTempos = this.lzTempos.filter(c => c.u < u - 1e-9);
    if (this.lzTempoEn(u) === bpm) return false;
    if (bpm != null || this.lzTempos.length) this.lzTempos.push({ u, bpm });
    this.lzTempoAlDia(u);
    return true;
  }
  /* Si el cambio cae más allá de lo planificado basta con la tabla nueva,
     que antes del corte dice lo mismo que la vieja: ni salto ni nada que
     rehacer. Si cae dentro, se reancla, como al mover el campo de tempo. */
  lzTempoAlDia(u) {
    if (!this.playing) return;
    this.lzVer++;
    if (u >= this.startBeat + this.schedLB - 1e-9) this.tab = this.tablaVigente();
    else this.reanclar();
  }
  /* Al reanclar: lo que ya ha sonado se queda en lo último que manda. */
  lzTempoPodar() {
    const u = this.startBeat; let k = -1;
    this.lzTempos.forEach((c, i) => { if (c.u <= u + 1e-9) k = i; });
    if (k < 0) return;
    const c = this.lzTempos[k];
    this.lzTempos = (c.bpm == null ? [] : [{ u: -Infinity, bpm: c.bpm }]).concat(this.lzTempos.slice(k + 1));
  }
  /* Al parar: lo que sonaba se queda; lo que esperaba su punto, no llega. */
  lzTempoParada(u) {
    if (u == null) return;
    const b = this.lzTempoEn(u);
    this.lzTempos = b == null ? [] : [{ u: -Infinity, bpm: b }];
  }
  /* Los pulsos del ARREGLO de un segmento en que cambia el tempo una escena:
     un clip con flux que los cruce se parte ahí (`tramosPorTempo`). */
  lzTempoCortes(pbA, lbA) {
    if (!this.lzTempos.length) return null;
    const d = pbA - lbA - this.startBeat;
    return this.lzTempos.filter(c => isFinite(c.u)).map(c => c.u + d);
  }
  /* `reanclar()` mueve el origen de los pulsos sin doblar: lo apuntado se
     corre con él. */
  lzCorrer(d) {
    if (!d) return;
    this.lzTempos.forEach(c => { if (isFinite(c.u)) c.u += d; });
    if (this.lzEscSg) this.lzEscSg.u += d;
    const hechos = new Set();
    this.lz.forEach(st => {
      st.reps.forEach(r => { hechos.add(r); r.u0 += d; if (r.uS !== Infinity) r.uS += d; });
      st.bloq.forEach(b => { if (b[0] !== -Infinity) b[0] += d; if (b[1] !== Infinity) b[1] += d; });
    });
    if (typeof lzRecCorrer === 'function') lzRecCorrer(d);   // y lo que se graba en un hueco
    // lo que se está grabando, también: los lanzamientos ya podados y el mapa
    const g = this.lzGrab;
    if (g) {
      g.u0 += d;
      g.reps.forEach(({ r }) => { if (!hechos.has(r)) { r.u0 += d; if (r.uS !== Infinity) r.uS += d; } });
      g.mapa.forEach(m => { m.u += d; });
    }
  }
  /* GRABAR AL ARREGLO (9-oct-2026): mientras `lzGrab` exista, cada
     lanzamiento se apunta también aquí —`reps`, que `lzRepsEn` no poda— y
     el planificador anota en `mapa` cómo pasar del reloj sin doblar del
     Lanzador al pulso de proyecto: un punto {u, p} cada vez que cambia la
     diferencia, que es en cada vuelta del bucle del arreglo y en cada
     `reanclar`. Lo que se escribe en el arreglo lo decide `lzGrabCerrar()`,
     en la interfaz, al dejar de grabar. */
  lzGrabar() {
    const u = this.startBeat + Math.max(0, this.playing ? this.linearBeat() : 0);
    const g = { u0: u, reps: [], mapa: [{ u, p: this.position() }] };
    this.lz.forEach((st, tid) => {
      const t = this.P.tracks.find(x => x.id === tid);
      if (t) st.reps.forEach(r => { if (lzFin(r) > u && !r.previa) g.reps.push({ t, r }); });
    });
    this.lzGrab = g;
    return g;
  }
  /* Lo planificado manda: un segmento que empieza en `u` deja sin valor lo
     que se hubiera anotado de ahí en adelante. */
  lzGrabMapa(u, p) {
    const m = this.lzGrab.mapa;
    while (m.length && m[m.length - 1].u >= u - 1e-9) m.pop();
    const l = m[m.length - 1];
    if (!l || Math.abs((l.p - l.u) - (p - u)) > 1e-9) m.push({ u, p });
  }
  /* Los lanzamientos que tocan [uA, uB), sin los que ya se acabaron. */
  lzRepsEn(st, uA, uB) {
    st.reps = st.reps.filter(r => lzFin(r) > uA - 64 && lzFin(r) > r.u0);
    return st.reps.filter(r => r.u0 < uB && lzFin(r) > uA && !r.cl.mute);
  }
  /* Los clips de audio de un segmento: los del arreglo, recortados a los
     tramos en que el arreglo suena, y las vueltas del Lanzador que tocan el
     segmento —una VUELTA es un clip: el clip entero con `start` en el
     lanzamiento, que el planificador recorre hasta esa vuelta, y que se
     encola una vez (`lzEnc`)—. */
  lzAudioLista(t, st, pbA, pbB, uA, D, o) {
    /* Una pista congelada suena su audio y nada más: ni sus clips ni el
       Lanzador (ver CONGELAR). */
    const kc = congClip(t);
    if (kc) return (o && o.soloLz) ? [] : [{ cl: kc }];
    const out = [];
    if (!(o && o.soloLz)) {
      /* ESCUCHAR UNA TOMA (CARRIL DE TOMAS): sólo el motor en vivo. */
      const cls = this.offline || typeof V === 'undefined' || !V.tomaEscucha ? t.clips : t.clips.map(x => tomaEscuchada(t, x));
      /* SÓLO LO DE ESTE TRAMO (19-dic-2026, proyecto grande): lo que no
         cae en [pbA, pbB) lo descarta scheduleSegment con la misma cuenta;
         aquí se descarta antes de crear nada. Con 200 pistas y una hora,
         12.400 objetos por llamada, 40 llamadas por segundo. */
      const fuera = cl => cl.start + cl.len <= pbA || cl.start >= pbB;
      if (!st) { for (const cl of cls) if (!fuera(cl)) out.push({ cl }); }
      else {
        const libres = lzLibres(st, uA, uA + (pbB - pbA));
        cls.forEach(cl => !fuera(cl) && libres.forEach(w => out.push({
          cl, lo: w.lo === -Infinity ? -Infinity : w.lo + D, hi: w.hi === Infinity ? Infinity : w.hi + D,
          key: w.lo === -Infinity ? null : cl.id + '#' + this.pass + '@' + w.lo.toFixed(6)
        })));
      }
    }
    if (!st) return out;
    const uB = uA + (pbB - pbA);
    this.lzRepsEn(st, uA, uB).forEach(r => {
      const cl = r.cl, F = lzPrimera(cl), Lv = bucEn(cl) ? cl.loopLen : Infinity, fin = lzFin(r);
      let k = uA < r.u0 + F ? 0 : 1 + Math.floor((uA - r.u0 - F) / Lv);
      for (; k < 100000; k++) {
        const a = k === 0 ? r.u0 : r.u0 + F + (k - 1) * Lv, b = Math.min(fin, k === 0 ? r.u0 + F : a + Lv);
        if (a >= uB || a >= fin) break;
        if (b <= uA || b <= lzDesde(r) + 1e-9) continue;
        const ga = r.g ? { gain: (cl.gain || 0) + 20 * Math.log10(r.g) } : null;
        out.push({
          lz: true, key: t.id + '|' + r.gen + '|' + k, lo: Math.max(a, lzDesde(r)) + D, hi: b + D,
          cl: Object.assign({}, cl, { start: r.u0 + D, len: b - r.u0, fout: 0, fin: k === 0 && a >= lzDesde(r) - 1e-9 ? cl.fin : 0 }, ga)
        });
      }
    });
    return out;
  }
  /* Las notas del Lanzador en [a, b) —pulsos de proyecto del segmento—,
     con el groove como las del arreglo y cortadas donde para el clip. */
  lzNotas(t, st, a, b, D) {
    const out = [];
    const hh = this.nodes.get(t.id), sos = !(hh && hh.inst && hh.inst._midiOut);   // ver PEDAL DE SOSTENIDO
    const mg = grooveMax(this.P);
    const uA = a - D - mg, uB = b - D;
    this.lzRepsEn(st, uA, uB).forEach(r => {
      const cl = r.cl, F = lzPrimera(cl), Lv = bucEn(cl) ? cl.loopLen : Infinity, A = bucA(cl), fin = lzFin(r);
      let k = uA < r.u0 + F ? 0 : 1 + Math.floor((uA - r.u0 - F) / Lv);
      for (; k < 100000; k++) {
        const p0 = k === 0 ? r.u0 : r.u0 + F + (k - 1) * Lv, p1 = Math.min(fin, k === 0 ? r.u0 + F : p0 + Lv);
        if (!(p0 < uB && p0 < fin)) break;      // NaN también: un clip sin bucle tiene una sola vuelta
        const c0 = k === 0 ? bucIni(cl) : A, ancho = (k === 0 ? F : Lv);
        (cl.notes || []).forEach(nt => {
          if (nt.s < c0 - 1e-9 || nt.s >= c0 + ancho - 1e-9) return;
          if (!notaSuena(cl, nt, k)) return;           // probabilidad y condición, por vuelta del lanzamiento
          const ru = p0 + (nt.s - c0), v0 = nt.vd ? notaVel(cl, nt, k) : nt.v;
          if (notaRat(nt) > 1) {
            if (ru >= p1 - 1e-9 || ru >= uB || ru < lzDesde(r) - 1e-9) return;
            out.push(...notaGolpes(this.P, r.g || nt.vd ? Object.assign({}, nt, { v: r.g ? Math.max(1, Math.round(v0 * r.g)) : v0 }) : nt, ru + D, Math.min(nt.l, p1 - ru), a, b, uA + D, nt.x));
            return;
          }
          if (ru >= p1 - 1e-9 || ru < uA - 1e-9 || ru >= uB) return;
          if (ru < lzDesde(r) - 1e-9) return;          // legato: lo de antes de entrar no suena
          const recta = ru + D, abs = grooveAplicar(this.P, recta);
          if (abs < a - 1e-9 || abs >= b - 1e-9) return;     // ver «(6h) La ventana» en `notaGolpes`
          out.push({ abs, p: nt.p, v: r.g ? Math.max(1, Math.round(v0 * r.g)) : v0, l: Math.max(0.02, Math.min(sos ? sosLargo(cl, nt, c0 + ancho) : nt.l, p1 - ru)), x: nt.x });
        });
      }
    });
    return out;
  }
  /* Los continuos: el clip con su `start` en el lanzamiento. `bucMap` ya
     sabe dar la vuelta, así que basta con decirle hasta dónde suena. */
  lzClipsCC(st, uA, uB, D) {
    return this.lzRepsEn(st, uA, uB).map(r => Object.assign({}, r.cl, { start: r.u0 + D, len: Math.min(lzFin(r), uB + 1) - r.u0 }));
  }
  /* Editar un clip del Lanzador sonando: `repicarClips` ya retira sus
     eventos por id; aquí se olvida que sus vueltas estaban encoladas. */
  lzOlvidar(ids, pistas) {
    this.lz.forEach((st, tid) => st.reps.forEach(r => {
      if ((ids && ids.has(r.cl.id)) || (!ids && [...pistas].some(t => t.id === tid))) {
        [...this.lzEnc].forEach(k => { if (k.startsWith(tid + '|' + r.gen + '|')) this.lzEnc.delete(k); });
      }
    }));
  }
  /* Dónde va un clip del Lanzador ahora mismo, en pulsos de clip doblados a
     su primera vuelta, o −1 si no suena. Lo usan los cabezales de los editores. */
  lzDentro(t, c) {
    const st = this.lz.get(t.id); if (!st || !this.playing) return -1;
    const u = this.lzU();
    const r = st.reps.find(x => x.cl === c && lzDesde(x) <= u && lzFin(x) > u);
    return r ? lzDoblar(c, u - r.u0) : -1;
  }
  /* El estado de un hueco para pintarlo: 'suena', 'cola' (lanzado, aún no
     ha entrado) o null; y si suena, por dónde va de 0 a 1. */
  lzEstadoHueco(t, slot) {
    const st = this.lz.get(t.id); if (!st) return null;
    const u = this.lzU();
    for (const r of st.reps) {
      if (r.slot !== slot || r.cl !== (t.slots && t.slots[slot])) continue;
      if (lzFin(r) <= u) continue;
      if (lzDesde(r) > u + 1e-6) return { e: 'cola' };
      return { e: 'suena', f: Math.min(1, Math.max(0, lzAvance(r.cl, u - r.u0))), para: r.uS !== Infinity };
    }
    return null;
  }

  /* `o`: `pista`, sólo esa; `soloLz`, sólo lo del Lanzador —lo usa
     `lzAlDia` para planificar otra vez un trozo ya planificado—. */
  /* Los eventos de un pase de un clip en PERCUSIVO (FLUX · PERCUSIVO). Cada
     trozo suena a la velocidad de su fuente (`conv`) por la transposición:
     consume `r` tramas de fuente por trama de salida. Si en su sitio de la
     salida le falta fuente, se le pone la COLA (`pt`, con `lb` y `lx` en
     tramas de la fuente); si le sobra, se corta. Un trozo que cabe EXACTO y
     sigue al de antes sin salto se junta con él en un evento: a la velocidad
     original del clip, el Percusivo suena como el archivo, muestra a muestra. */
  pcEventos(cl, tramos, pz, rs, lbA, pbA, x, lote) {
    const { k, re, stopBeat, cA, cB, cfi, cfo, sr, bsr, conv, pitch, minF, minJ, p, cs, ce } = x;
    /* Cada trozo empieza PC_PRE antes del ataque afinado: lo que entra en sus
       ocho muestras de rampa es lo de antes del golpe, no el golpe. */
    const g0 = pcGolpes(cl), pre = PC_PRE / bsr;
    const trozos = pcTrozos(tramos, g0 ? g0.map(x => x - pre) : null);
    const r = conv * pitch, xf = Math.max(1, (p.pcxf == null ? 10 : p.pcxf) / 1000 * bsr);
    const fiG = 8;                                           // la entrada de un golpe
    const g = dbToGain(cl.gain || 0), sinAnti = cl.anticlic === false;
    let abierto = null;                                     // el evento al que puede juntarse el siguiente
    for (let j = 0; j < trozos.length; j++) {
      const tz = trozos[j];
      const bIni = rs + (tz.b0 - pz.c0), bFin = rs + (tz.b1 - pz.c0);
      const tS = this.ctxTimeOf(lbA + (bIni - pbA)), tE = this.ctxTimeOf(lbA + (bFin - pbA));
      const s0 = Math.round(tS * sr), e0 = Math.round(tE * sr), dur = e0 - s0;
      if (dur <= 0) continue;
      const tlF = Math.round(tz.tl * bsr), pide = dur * r;
      const exacto = Math.abs(pide - tlF) <= 1.5, falta = pide > tlF + 1.5;
      const corta = f2 => Math.max(1, Math.min(f2, dur >> 1));
      const primero = k === 0 && j === 0, ultimo = j === trozos.length - 1 && re >= stopBeat - 1e-6;
      const enPrincipio = primero && Math.abs(bIni - cA) < 1e-6, enFinal = ultimo && Math.abs(bFin - cB) < 1e-6;
      /* El de antes acabó EXACTO justo aquí y en la fuente sigue donde
         empieza éste: la señal no salta. Si éste también cabe exacto, se
         juntan; si no, éste entra sin rampa. */
      const pegadoAnt = !!abierto && tz.sigue && abierto.e === s0 && Math.abs(abierto.o + abierto.tl - Math.round(tz.s0 * bsr)) <= 1;
      if (pegadoAnt && exacto) {
        abierto.e = e0; abierto.tl += tlF;
        abierto.fo = ultimo ? (enFinal && cfo > 0 ? 1 : corta(minF)) : 1;
        continue;
      }
      const fi = pegadoAnt ? 0 : primero && enPrincipio && cfi > 0 ? 1
        : primero ? (sinAnti ? 0 : corta(minF))
          : tz.golpe ? Math.min(fiG, dur >> 1) : corta(tz.sigue ? minJ : minF);
      const fo = ultimo ? (enFinal && cfo > 0 ? 1 : corta(minF)) : exacto ? 1 : corta(minJ);
      const lb = Math.max(4, Math.min(tlF >> 1, Math.round(0.12 * bsr)));
      const ev = {
        s: s0, e: e0, b: cl.bufId, o: Math.round(tz.s0 * bsr), sp: r, pi: r,
        g, a: 'pc', p, fi, fo, cs, ce, cfi, cfo, cei: cl.curvaE | 0, ces: cl.curvaS | 0, cid: cl.id,
        tl: tlF, pt: falta ? 1 : 0, lb, lx: Math.max(1, Math.min(Math.round(xf), lb >> 1))
      };
      lote.push(ev);
      abierto = exacto ? ev : null;
    }
  }

  scheduleSegment(pbA, pbB, lbA, o) {
    const sr = this.ctx.sampleRate;
    const L = this.P.loop;
    const minF = Math.round(0.004 * sr);          // anti-clic mínimo
    /* El fundido de una JUNTA entre dos tramos del mismo clip no resuelve el
       mismo problema que el de un clip que arranca desde el silencio, y hasta
       ahora se le aplicaba el mismo: 4 ms de entrada y 4 de salida.
       `warpTramos` devuelve los tramos contiguos EN LA FUENTE —el `s1` de uno
       es exactamente el `s0` del siguiente—, así que en una junta interna la
       señal no salta de valor: lo único que cambia es la velocidad de lectura
       y el estado interno del algoritmo, que reinicia su grano. Con 1 ms se
       tapa eso de sobra.
       Importa porque los tramos NO se solapan: cada junta es un hueco de
       fi+fo, y cada marcador es una junta. Medido antes de tocarlo, con un
       seno continuo y marcadores repartidos: −0,17 dB con tramos de 105 ms,
       −1,5 con 13,5 ms, −3,9 con 6,8 y −9 con 3,4.
       La otra mitad del arreglo es el RECORTE a la mitad del tramo, que los
       extremos ya hacían y las juntas no: con tramos por debajo de 8 ms los
       dos fundidos sumaban más que el tramo entero.
       Cuidado con una junta que NO es interna: la que hay entre dos vueltas de
       un clip en bucle vuelve al principio de la fuente, ahí sí hay salto de
       valor, y ésa se queda con los 4 ms. */
    const minJ = Math.max(8, Math.round(0.002 * sr));
    const soloLz = !!(o && o.soloLz);
    if (!o) this.scheduleAutomation(pbA, pbB, lbA);
    const atnOy = this.atnOyentes();
    if (!o) this.atnTransp(pbA, pbB, lbA);
    /* El reloj sin doblar del Lanzador en este segmento, y lo que le separa
       del de proyecto: dentro de un segmento, una constante. */
    const uA = this.startBeat + lbA, D = pbA - uA;
    if (this.lzGrab && !o) this.lzGrabMapa(uA, pbA);   // grabando el Lanzador: de qué pulso es cada momento
    this.P.tracks.forEach(t => {
      if (o && o.pista && t !== o.pista) return;
      const h = this.nodes.get(t.id); if (!h) return;
      const st = this.lz.size ? this.lz.get(t.id) || null : null;
      this.lzAudioLista(t, st, pbA, pbB, uA, D, o).forEach(it => {
        const cl = it.cl;
        if (cl.mute) return;
        const cA = cl.start, cB = cl.start + cl.len;
        if (cB <= pbA || cA >= pbB) return;
        let beg = Math.max(cA, pbA);
        /* Una vuelta del Lanzador no la corta el bucle del ARREGLO: corre en
           su propio reloj. Lo del arreglo, recortado al tramo en que suena. */
        let stopBeat = it.lz ? cB : (L.on && L.b > L.a) ? Math.min(cB, L.b) : cB;
        if (it.lo != null) { beg = Math.max(beg, it.lo); stopBeat = Math.min(stopBeat, it.hi); }
        if (stopBeat <= beg) return;

        // el contenido que se llega a usar: la entrada más una vuelta, o el
        // clip entero si no está en bucle. Es el dominio del mapa de warp.
        const LC = bucCont(cl);

        if ((clipsDeAudio(t) || h.cong) && cl.bufId && (h.warp || this.warpDe(t, h))) {
          const key = it.key || (cl.id + '#' + this.pass);
          const hechos = it.lz ? this.lzEnc : this.scheduled;
          if (hechos.has(key)) return;
          hechos.add(key);

          const speed = cl.warp ? this.P.bpm / (cl.clipBpm || this.P.bpm) : 1;
          const pitch = Math.pow(2, (cl.transpose || 0) / 12);
          // Conversión de frecuencia de muestreo en tiempo real: si el buffer
          // se decodificó a otra frecuencia que la del motor actual, el lector
          // interpolado del worklet debe avanzar en esa proporción. Sin esto,
          // pasar de 48 a 96 kHz reproducía el proyecto al doble de velocidad.
          const abuf = this.bufs.get(cl.bufId);
          const bsr = abuf ? abuf.sampleRate : sr;
          const conv = bsr / sr;
          const alg = cl.warp ? (cl.algo || 'gr') : 'gr';
          /* plock y ptrans por defecto a 0, y es una decisión medida, no un
             descuido: el bloqueo de fase corrige de verdad el phasiness en
             material tonal sostenido (a ×4, nueve veces menos incoherencia
             dentro de cada parcial) pero ablanda los ataques de la percusión
             (22 → 59 ms a ×4), y la prueba de tonalidad de más abajo NO sabe
             separar las dos cosas —una voz puntúa 44,7 y un golpe 44,5—, así
             que no puede decidir sola. Lo decide quien conoce el material:
             para todo el proyecto (Audio ▸ Bloqueo de fase en el fluxing) o
             clip a clip. formant a 0 porque sí es una decisión creativa y
             cambia el timbre. */
          const p = Object.assign({ grain: 2048, cycle: 1024, xcorr: false, bits: 0, decStep: 1, a1: 1, a2: 0, a3: 0, plock: 0, ptrans: 0, formant: 0 }, cl.wp || {});
          // plock del clip: 1 lo fija, −1 lo quita, 0 sigue al proyecto
          p.plock = p.plock === 1 ? 1 : p.plock === -1 ? 0 : (this.P && this.P.plock ? 1 : 0);
          if (alg === 's950') {
            p.decStep = clamp((p.s950sr || 26040) / sr, 0.05, 1);
            const fc = clamp(p.s950cut || 12000, 100, sr * 0.45);
            const g = Math.tan(Math.PI * fc / sr), k = 1 / clamp(p.s950res || 0.9, 0.35, 8);
            p.a1 = 1 / (1 + g * (g + k)); p.a2 = g * p.a1; p.a3 = g * p.a2;
            p.bits = 12;
          } else { p.bits = 0; p.decStep = 1; p.a1 = 1; p.a2 = 0; p.a3 = 0; }

          /* Los fundidos del CLIP, en tramas absolutas: dónde empieza y acaba
             el clip en este pase y cuánto dura cada fundido, medido en la
             línea de tiempo —con mapa de tempo un pulso no dura siempre lo
             mismo—. El worklet los aplica a todos los eventos del clip por
             igual, empiecen donde empiecen. */
          const tCS = this.ctxTimeOf(lbA + (cA - pbA)), tCE = this.ctxTimeOf(lbA + (cB - pbA));
          const cs = Math.round(tCS * sr), ce = Math.round(tCE * sr);
          const finB = Math.min(cl.fin || 0, cl.len), foutB = Math.min(cl.fout || 0, cl.len);
          const cfi = finB > 0 ? Math.round((this.ctxTimeOf(lbA + (cA + finB - pbA)) - tCS) * sr) : 0;
          const cfo = foutB > 0 ? Math.round((tCE - this.ctxTimeOf(lbA + (cB - foutB - pbA))) * sr) : 0;
          const lote = [];   // todos los eventos del clip en un solo mensaje
          /* Los PASES en vez de N repeticiones iguales: el primero lleva la
             entrada —lo que va delante de `loopA` y suena una vez— y los
             demás son una vuelta. Con `loopA` a 0 sale la lista de siempre. */
          const pases = bucPases(cl, stopBeat - cA);
          for (let k = 0; k < pases.length; k++) {
            const pz = pases[k];
            const rs = cA + pz.b0, re = Math.min(cA + pz.b1, stopBeat);
            if (re <= beg) continue;
            const s0 = Math.max(rs, beg);
            /* Con marcadores de warp el mapeo pulso→fuente es lineal A TROZOS,
               así que una repetición ya no es un evento: se parte por cada
               marcador que caiga dentro y cada tramo va con su propia velocidad.
               Sin marcadores sale un tramo único y el resultado es idéntico al
               de antes. */
            /* El mapa pulso→fuente vive en pulsos del CONTENIDO, y un pase
               que no sea el primero empieza en `loopA`: se pide el tramo en
               esa coordenada y se vuelve restando `pz.c0`. */
            const tramos0 = warpTramos(cl, s0 - rs + pz.c0, re - rs + pz.c0, LC, speed);
            const tramos = cl.warp || warpMarcas(cl) ? tramosPorTempo(tramos0, rs, pz.c0, this.lzTempoCortes(pbA, lbA), alg === 'vn' ? 1 / 32 : 1) : tramos0;
            /* PERCUSIVO: los trozos, uno por golpe (FLUX · PERCUSIVO). */
            if (alg === 'pc') {
              this.pcEventos(cl, tramos, pz, rs, lbA, pbA, { k, re, stopBeat, cA, cB, cfi, cfo, sr, bsr, conv, pitch, minF, minJ, p, cs, ce }, lote);
              continue;
            }
            for (let j = 0; j < tramos.length; j++) {
              const tr = tramos[j];
              const bIni = rs + (tr.b0 - pz.c0), bFin = rs + (tr.b1 - pz.c0);
              const tS = this.ctxTimeOf(lbA + (bIni - pbA));
              const tE = this.ctxTimeOf(lbA + (bFin - pbA));
              const dur = Math.round((tE - tS) * sr);
              if (dur <= 0) continue;
              /* Segundos de salida: lo que dura el tramo en el mapa de tempo,
                 que es lo que ya dicen `tS` y `tE`. Salía del tempo del
                 cabezal, y arrancado en otra zona del mapa la velocidad de
                 lectura salía multiplicada por la razón de los dos tempos. */
              const segOut = tE - tS;
              const segSrc = tr.s1 - tr.s0;                // segundos de fuente
              // velocidad propia del tramo: lo que consume de fuente por segundo
              const spTramo = segOut > 1e-9 ? (segSrc / segOut) * conv : speed * conv;
              // el fundido largo solo en los extremos reales del clip; entre
              // tramos y entre repeticiones, el mínimo anti-clic
              const primero = k === 0 && j === 0;
              const ultimo = j === tramos.length - 1 && re >= stopBeat - 1e-6;
              // una junta es interna si el tramo de al lado es del mismo
              // pase por la fuente; entre vueltas del bucle, no lo es
              /* Una junta es interna si los dos tramos son CONTIGUOS en la
                 salida. Si no lo son —hay hueco o solape—, manda el fundido
                 largo: el corto está calculado para una junta donde la señal
                 no salta. */
              const contiguo = j > 0 && Math.abs(tramos[j - 1].b1 - tr.b0) < 1e-9;
              const entraInterna = j > 0 && contiguo;
              const saleInterna = j < tramos.length - 1
                && Math.abs(tr.b1 - tramos[j + 1].b0) < 1e-9;
              const corta = (f2) => Math.max(1, Math.min(f2, dur >> 1));
              /* El anticlic del EVENTO. En el principio de verdad del clip, y
                 en su final de verdad, lo pone el fundido del clip si lo
                 tiene; si no, el mínimo. Si el evento empieza a mitad del clip
                 —se ha arrancado ahí— o acaba antes de su final —lo corta el
                 bucle del arreglo—, el mínimo: ahí el audio entra o sale de
                 golpe, y el fundido del clip no tiene nada que decir. */
              const enPrincipio = primero && Math.abs(bIni - cA) < 1e-6;
              const enFinal = ultimo && Math.abs(bFin - cB) < 1e-6;
              /* ANTICLIC DEL CLIP (`cl.anticlic`, de fábrica puesto). Quitado,
                 el audio ENTRA sin rampa donde empieza a sonar —el principio del
                 clip, cada vuelta de su bucle, o el punto desde el que se
                 arranca—: los 4 ms del mínimo se oían como un fundido en el
                 primer golpe de una batería. Las juntas internas del warp
                 siguen con el suyo: ahí la señal no empieza, continúa. */
              const sinAnti = cl.anticlic === false;
              /* Un disco de DUSKing dice borde a borde si hay rampa
                 (`anticlicIni`, `anticlicFin`): sin ella, el archivo entra y
                 sale tal cual, y arrancado a la mitad sigue llevándola. */
              const fi = entraInterna ? corta(minJ)
                : primero && enPrincipio && cfi > 0 ? 1
                  : sinAnti || (enPrincipio && primero && cl.anticlicIni === false) ? 0 : corta(minF);
              let fo = ultimo ? (enFinal && (cfo > 0 || cl.anticlicFin === false) ? 1 : corta(minF))
                : corta(saleInterna ? minJ : minF);
              /* VINILO lee la fuente seguida a través de sus juntas —la
                 posición no salta y no hay ventana que reiniciar—: una junta
                 interna no lleva fundido (0 a la entrada, 1 a la salida es
                 «sin rampa»). Con fundidos, sus cortes de treintaidosavo en
                 una rampa de tempo serían un temblor de nivel. */
              let fiV = fi;
              if (alg === 'vn') { if (entraInterna) fiV = 0; if (saleInterna) fo = 1; }
              /* PHASE VOCODER DUO: los golpes que leerá este evento, en tramas
                 de la fuente, para dejar cada uno en su sitio (ver la voz). */
              let trD = null;
              if (alg === 'pv2') {
                const gs = pcGolpes(cl);
                if (gs) {
                  const a0 = Math.min(tr.s0, tr.s1) - 0.1, a1 = Math.max(tr.s0, tr.s1) + 0.1;
                  trD = []; for (let q = 0; q < gs.length; q++) if (gs[q] >= a0 && gs[q] <= a1) trD.push(Math.round(gs[q] * bsr));
                }
              }
              lote.push({
                s: Math.round(tS * sr), e: Math.round(tE * sr),
                // `conv` va en los DOS factores: `sp` es el consumo de fuente
                // por trama de salida y `pi` el paso del lector interpolado.
                b: cl.bufId, o: tr.s0 * bsr, sp: spTramo, pi: pitch * conv,
                g: dbToGain(cl.gain || 0), a: alg, p, fi: fiV, fo, tr: trD,
                cs, ce, cfi, cfo,   // los fundidos del CLIP, comunes a todos sus eventos
                cei: cl.curvaE | 0, ces: cl.curvaS | 0, ul: cl.anticlicFin === false ? 1 : 0,
                cid: cl.id          // para poder retirar sólo este clip al editarlo
              });
            }
          }
          if (lote.length) {
            for (const ev of lote) this.asegurarBuf(h.warp, ev.b);
            h.warp.port.postMessage({ t: 'evs', e: lote });
          }
        }
      });

      /* --- lo que toca un dispositivo de la cadena ---
         Un dispositivo que toca algo con el transporte —DrumValuta, desde el
         18-oct-2026: los golpes de los clips de su pista con las muestras de
         sus pads— lo declara con `segmento` en lo que devuelve su build(),
         como `transporte`, y lo pide aquí, tramo a tramo y con lo mismo que
         ve el audio (el Lanzador incluido). Fuera de línea es el mismo
         camino: el render planifica su rango de una vez. */
      (h.devs || []).forEach(d => { if (d.segmento) d.segmento({ E: this, t, h, st, pbA, pbB, lbA, uA, D, o }); });

      /* --- notas MIDI, pasando por la cadena de efectos ---
         También para los aTuna que escuchan esta pista en modo MIDI, que la
         reciben DESPUÉS de sus dispositivos MIDI y de la transposición: lo
         que oyen es lo que tocaría el instrumento. La pista no necesita
         instrumento para eso. */
      const atn = t.type === 'midi' ? atnOy.get(t.id) : null;
      if (t.type === 'midi' && (h.inst || atn)) {
        const fx = (t.midiChain || []).filter(d => (d.on !== false || this.midiOnAutomatizado(t, d)) && MIDIFX[d.type]);
        const tbv = tbsVirtual(t); if (tbv) fx.unshift(tbv);
        /* Las ramas con cadena MIDI propia (RACKS · LA CADENA MIDI DE CADA RAMA). */
        const rr = h.inst && h.inst.noteOnRama ? rackMidiRamas(t, d => this.midiOnAutomatizado(t, d)) : null;
        let notes, pre = null;
        /* Las del arreglo, menos las de los tramos en que la pista es del
           Lanzador, y las del Lanzador. */
        const recoge = (a, b) => {
          let n = soloLz ? [] : this.gatherMidi(t, a, b);
          if (st) n = n.filter(x => lzArrSuena(st, x.abs - D)).concat(this.lzNotas(t, st, a, b, D));
          return n;
        };
        if (fx.length || rr) {
          // margen hacia atrás para que el arpegiador vea lo que ya suena (y con
          // Hold, el último acorde, que puede estar mucho más lejos)
          const look = arpMirada(t, fx, pbA);
          const lookR = rr ? rackMidiMirada(t, rr, pbA) : 0;   // y lo que miran las ramas con cadena MIDI
          notes = recoge(pbA - look - lookR, pbB);
          fx.forEach(d => {
            const dd = this.devMidiAuto(t, d, pbA, uA);
            if (dd.on === false) return;          // puenteado en este pulso: las notas pasan tal cual
            notes = MIDIFX[d.type].fn(dd, notes, pbA, pbB, this.P) || [];
          });
          if (rr) pre = notes;
          notes = notes.filter(n => n.abs >= pbA - 1e-9 && n.abs < pbB - 1e-9);   // ver «(6h) La ventana» en `notaGolpes`
        } else {
          notes = recoge(pbA, pbB);
        }
        notes.forEach(nt => {
          const on = this.ctxTimeOf(lbA + (nt.abs - pbA));
          const p = transpNota(this.P, t, nt.p, nt.abs), off = Math.max(on + 0.02, on + this.b2s(nt.l));
          if (h.inst && !rr) {
            const key = h.inst.noteOn(on, p, nt.v, nt.abs);
            if (key != null) h.inst.noteOff(off, key);
            /* La expresión por nota (ver EXPRESIÓN POR NOTA), si la nota la
               trae y el instrumento la entiende. */
            if (key != null && nt.x && h.inst.expr) mpeMandar(h.inst, key, on, nt.x, bb => this.b2s(bb), off - on);
          }
          if (atn) atn.forEach(a => a.nota(on, off, p));
        });
        /* Con ramas con cadena MIDI, cada rama recibe lo de su zona y su
           transpuesto, y lo pasa por su cadena antes de su instrumento. */
        if (rr) {
          const tr = pre.map(n => Object.assign({}, n, { p: transpNota(this.P, t, n.p, n.abs) }));
          rackMidiReparto(rr, tr, pbA, pbB, d => this.devMidiAuto(t, d, pbA, uA), this.P).forEach((ns, i) => ns.forEach(nt => {
            const on = this.ctxTimeOf(lbA + (nt.abs - pbA)), off = Math.max(on + 0.02, on + this.b2s(nt.l));
            const key = h.inst.noteOnRama(i, on, nt.p, nt.v);
            if (key == null) return;
            h.inst.noteOff(off, key);
            if (nt.x && h.inst.expr) mpeMandar(h.inst, key, on, nt.x, bb => this.b2s(bb), off - on);
          }));
        }
        /* Continuos del clip (mod, expresión, brillo, pan, volumen y bend).
           Se envían al instrumento como cambios de parámetro programados en el
           mismo segmento que las notas, así que el bucle y el render offline los
           trocean igual sin código nuevo. */
        if (h.inst) {
          if (!soloLz) this.scheduleCC(t, h, pbA, pbB, lbA, null, st ? (b => lzArrSuena(st, b - D)) : null);
          if (st) this.scheduleCC(t, h, pbA, pbB, lbA, this.lzClipsCC(st, uA, uA + (pbB - pbA), D));
        }
      }

    });
  }
}

/* ---------- Contenedor ZIP (método STORE) ----------
   Un .dawnpack es un ZIP real: puedes renombrarlo a .zip y sacar tus audios
   con cualquier descompresor. Sin compresión, porque el audio PCM no se
   comprime bien con deflate y así el guardado es instantáneo. */
const CRC_T = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
  return t;
})();
function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipWrite(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  const d = new Date();
  const dDate = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const dTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  let off = 0;
  files.forEach(f => {
    /* Un audio del disco va como ARCHIVO (`blob`, con su `crc` ya calculado):
       el Blob del paquete lo lee al escribirse, sin pasar por memoria. Y
       queda apuntado dónde empiezan sus datos (`dataOff`), para leerlo
       después de dentro del paquete. Sin ZIP64: un paquete no pasa de 4 GB. */
    const name = enc.encode(f.name), data = f.blob || f.data, tam = f.blob ? f.blob.size : data.length;
    const crc = f.blob ? f.crc : crc32(data);
    if (off + 30 + name.length + tam > 0xFFFFFFFF) throw new Error(T('El paquete pasaría de 4 GB: guárdalo en una carpeta'));
    f.dataOff = off + 30 + name.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true);
    lh.setUint16(10, dTime, true); lh.setUint16(12, dDate, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, tam, true);
    lh.setUint32(22, tam, true); lh.setUint16(26, name.length, true);
    parts.push(lh.buffer, name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint16(12, dTime, true); ch.setUint16(14, dDate, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, tam, true);
    ch.setUint32(24, tam, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, off, true);
    central.push(ch.buffer, name);
    off += 30 + name.length + tam;
  });
  let csize = 0; central.forEach(p2 => csize += p2.byteLength);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true);
  eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true);
  eo.setUint32(12, csize, true); eo.setUint32(16, off, true);
  return new Blob([...parts, ...central, eo.buffer], { type: 'application/zip' });
}
/* El índice de un ZIP sin leerlo entero: el directorio central del final y,
   de cada entrada, su cabecera local, que es lo que dice dónde empiezan sus
   datos. Nombre → { o: desplazamiento de los datos, n: tamaño }. Null si no
   hay un directorio central que se entienda (sin ZIP64). */
async function zipIndice(file) {
  const tam = file.size;
  if (tam < 22) return null;
  const cola = Math.min(tam, 65557);
  const u = new Uint8Array(await file.slice(tam - cola).arrayBuffer());
  let p = -1;
  for (let i = u.length - 22; i >= 0; i--) if (u[i] === 0x50 && u[i + 1] === 0x4b && u[i + 2] === 5 && u[i + 3] === 6) { p = i; break; }
  if (p < 0) return null;
  const dv = new DataView(u.buffer);
  const n = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 12, true), coff = dv.getUint32(p + 16, true);
  if (coff + csize > tam) return null;
  const cd = new Uint8Array(await file.slice(coff, coff + csize).arrayBuffer()), cv = new DataView(cd.buffer), dec = new TextDecoder();
  const out = new Map();
  let q = 0;
  for (let i = 0; i < n; i++) {
    if (q + 46 > cd.length || cv.getUint32(q, true) !== 0x02014b50) return null;
    const metodo = cv.getUint16(q + 10, true), csz = cv.getUint32(q + 20, true);
    const nl = cv.getUint16(q + 28, true), xl = cv.getUint16(q + 30, true), cl = cv.getUint16(q + 32, true), lho = cv.getUint32(q + 42, true);
    const nombre = dec.decode(cd.subarray(q + 46, q + 46 + nl));
    q += 46 + nl + xl + cl;
    if (metodo !== 0) throw new Error('El paquete contiene entradas comprimidas y este lector solo admite STORE');
    const lh = new DataView(await file.slice(lho, lho + 30).arrayBuffer());
    if (lh.byteLength < 30 || lh.getUint32(0, true) !== 0x04034b50) return null;
    const o = lho + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    if (o + csz > tam) return null;
    if (out.has(nombre)) throw new Error('El paquete tiene dos entradas con el mismo nombre: «' + nombre + '»');
    out.set(nombre, { o, n: csz });
  }
  return out.size ? out : null;
}
/* LECTURA ENTERA, CON LÍMITES (15-dic-2026, de una auditoría de fuera). Sólo
   STORE y cada entrada es una vista del propio archivo (`subarray`, sin
   copias), así que no hay bomba de descompresión; pero una entrada que dijera
   medir más de lo que queda se cortaba sin avisar, dos con el mismo nombre se
   pisaban y nadie miraba el CRC. Ahora un paquete cortado, repetido o dañado
   no abre a medias: dice qué le pasa. */
const ZIP_MAX_ENTRADAS = 65535;
function zipRead(ab) {
  const dv = new DataView(ab), u8 = new Uint8Array(ab), out = new Map(), dec = new TextDecoder();
  let p = 0;
  while (p + 30 <= ab.byteLength && dv.getUint32(p, true) === 0x04034b50) {
    const flags = dv.getUint16(p + 6, true);
    const method = dv.getUint16(p + 8, true);
    const crc = dv.getUint32(p + 14, true);
    const size = dv.getUint32(p + 18, true);
    const nl = dv.getUint16(p + 26, true), el = dv.getUint16(p + 28, true);
    if (p + 30 + nl + el > ab.byteLength) throw new Error('El paquete está cortado');
    const name = dec.decode(u8.subarray(p + 30, p + 30 + nl));
    const start = p + 30 + nl + el;
    if (method !== 0) throw new Error('El paquete contiene entradas comprimidas y este lector solo admite STORE');
    if (flags & 8) throw new Error('El paquete no dice el tamaño de sus entradas y este lector no lo admite');
    if (start + size > ab.byteLength) throw new Error('El paquete está cortado: «' + name + '» no está entero');
    if (out.has(name)) throw new Error('El paquete tiene dos entradas con el mismo nombre: «' + name + '»');
    if (out.size >= ZIP_MAX_ENTRADAS) throw new Error('El paquete tiene demasiadas entradas');
    const datos = u8.subarray(start, start + size);
    if (crc32(datos) !== crc) throw new Error('El paquete está dañado: «' + name + '» no coincide con su CRC');
    out.set(name, datos);
    p = start + size;
  }
  if (!out.size) throw new Error('El archivo no parece un paquete DAWning');
  return out;
}

/* ---------- Codificadores de audio ----------
   WAV (little-endian) y AIFF (big-endian). Para coma flotante de 32 bits el
   formato correcto es AIFC con compresión 'fl32', no AIFF a secas. */
function pcmWrite(view, off, s, bits, be, dither) {
  /* La coma flotante NO se recorta: un float32 existe justamente para conservar
     los picos por encima de fondo de escala. El clamp iba antes de bifurcar, así
     que la rama de 32 bits recibía una muestra ya destruida. */
  if (bits === 32) { view.setFloat32(off, s, !be); return 4; }
  const esc = bits === 16 ? 32767 : 8388607;
  /* Dither TPDF de 1 LSB, el mismo que aplica BitProcessor en el máster. Los
     Ajustes lo prometían «en el máster y en la exportación», pero el máster va en
     modo float durante el render —para no cuantizar dos veces— y aquí se hacía
     Math.round() a secas: truncado sin dither. */
  if (dither) s += (Math.random() + Math.random() - 1) / esc;
  s = clamp(s, -1, 1);
  if (bits === 16) { view.setInt16(off, Math.round(s * esc), !be); return 2; }
  const q = Math.round(s * esc);
  if (be) { view.setUint8(off, (q >> 16) & 255); view.setUint8(off + 1, (q >> 8) & 255); view.setUint8(off + 2, q & 255); }
  else { view.setUint8(off, q & 255); view.setUint8(off + 1, (q >> 8) & 255); view.setUint8(off + 2, (q >> 16) & 255); }
  return 3;
}
/* Frecuencia de muestreo en coma flotante extendida de 80 bits, como pide AIFF.
   La cabecera AIFF la escribe `cabeceraAIFF`, más abajo: la exportación va por
   trozos y el codificador de una pieza que había aquí se retiró por no usarse. */
function writeExtended(dv, off, value) {
  if (value === 0) { for (let i = 0; i < 10; i++) dv.setUint8(off + i, 0); return; }
  const exponent = Math.floor(Math.log(value) / Math.LN2);
  const mantissa = (value / Math.pow(2, exponent)) * Math.pow(2, 31);
  dv.setUint16(off, exponent + 16383, false);
  dv.setUint32(off + 2, Math.floor(mantissa) >>> 0, false);
  dv.setUint32(off + 6, 0, false);
}

/* ---------- Codificador WAV ---------- */
})(); // ── fin de los nombres propios
