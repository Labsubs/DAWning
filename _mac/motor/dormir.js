/* ============================================================================
   DAWning · DORMIR EN SILENCIO (fase 6a, 2-dic-2026; 6b, 3-dic-2026;
   6i, 5-dic-2026: Stripe, Maxim, TapeLab y Marps)

   Un procesador de WORKLET_SRC que no recibe nada deja de calcular y saca
   ceros, sin cambiar ni una muestra: lo que se oye y lo que se exporta es lo
   mismo que si no durmiera. Sólo en el motor nativo (DAWning para Mac): en
   Chrome los procesadores siguen como siempre (decidido por Lord Labsubs el
   26-nov-2026). Lo pidió «igual bit a bit» (2-dic-2026).

   CUÁNDO DUERME. Un bloque es QUIETO si sus entradas son cero exacto, no le
   ha llegado ningún mensaje y sus parámetros son constantes y los mismos que
   en el bloque anterior. Después de unos cuantos bloques quietos con la
   salida a cero exacto, sin leer el tiempo (`currentFrame`, `currentTime`)
   ni el azar (`Math.random`), se mira su estado al acabar dos bloques
   seguidos (`huella`). Duerme si entre los dos (`reposo`):
     · tiene la misma forma (las mismas claves, los mismos largos);
     · cada número es el mismo, o los dos son despreciables (|x| < 1e-40:
       lo que queda de una cola que se apaga), o los dos son enteros que se
       han movido poco (|Δ| ≤ 65.536: la posición de un búfer circular vacío,
       un contador de bloques);
     · cada búfer es el mismo, o en los dos todo es despreciable;
     · lo que ha mandado a la página es lo mismo en los dos (un medidor que
       baja no duerme hasta que se queda quieto).
   Un estado así no cambia lo que va a salir: con la entrada a cero sigue
   dando ceros, y cuando llega algo, lo que se ha quedado quieto (una
   posición en un búfer vacío, un resto de 1e-40) no mueve ninguna muestra de
   32 bits. Lo comprueba `_pruebas/probar_dormir.mjs`, dispositivo a
   dispositivo, con huecos de silencio: igual muestra a muestra durmiendo y
   sin dormir. Lo que no pasa esa prueba va en NUNCA.

   CUÁNDO DESPIERTA. En cuanto un bloque no es quieto: llega algo por una
   entrada, un mensaje (una nota, un mando) o un parámetro se mueve. Ese
   bloque ya se calcula.

   NO DUERMEN: lo que mira el tiempo o el azar en silencio (los instrumentos
   que esperan notas, los LFO que siguen el compás, los ruidos) salvo Raids y
   HarmOSC, que tienen su REGLA PROPIA (6b, abajo; Compress, Desphas y
   Jupiter en la 6d; Stripe, Maxim, TapeLab y Marps en la 6i), lo que guarda
   su estado en WebAssembly (Pd: no se ve), y lo de NUNCA (grabar, medir,
   las entradas, los clips del disco).

   Cuesta: una comparación de entradas por bloque mientras está quieto, y una
   foto de su estado de vez en cuando (cada vez más espaciadas si no llega a
   dormir: 16, 32, 64… hasta 1024 bloques).
   ========================================================================== */
(function (G) {
'use strict';
const EPS = 1e-40;                  // por debajo, un número es lo que queda de una cola
const MAXD = 65536;                 // un entero que se mueve más que esto es un azar, no una posición
const PRUEBA = typeof process !== 'undefined' && process.env ? process.env.DAWNING_SUENO_PRUEBA || '' : '';   // para medir (banco)
const PRIMERA = 16, TOPE = 1024;    // bloques quietos antes de mirar, y el más largo entre miradas
/* Lo más que se mira de un estado (números y muestras de sus búferes), de
   fábrica: mirar cuesta del orden de 1 ns por muestra, y se hace en el hilo
   de audio. Un procesador con más (una reverb con segundos de búfer, un
   sampler con su muestra) no duerme: mirarlo haría tarde un bloque. Quien
   crea el sueño puede dar otro (el grafo: poco en tiempo real, mucho al
   exportar). */
const MAXE = 1 << 18;
/* Los que no duermen nunca: graban, miden, leen el disco o las entradas, o
   sacan una señal de control. (La prueba añade aquí lo que no pase.) */
const NUNCA = new Set(['rec-proc', 'pico-proc', 'lufs-proc', 'warp-proc', 'entradas-proc', 'extinsert-proc', 'cvoltura-proc', 'pd-proc',
  'align-proc']);       // Align: su análisis va por la posición de su anillo (probar_dormir)

/* Lo que lee del tiempo y del azar el procesador en curso. `vigilar` cambia
   UNA VEZ, al cargar, `currentFrame` y `currentTime` del ámbito por unos que
   cuentan y `Math.random` por uno que cuenta. Una vez y para siempre: cambiar
   `Math` o las variables globales a cada bloque hace que V8 tire el código
   optimizado de todo lo que las usa (medido en el Mac: Jupiter un 20 % más
   lento con tangerine schulz). */
const LEE = { t: 0, r: 0 };
let WG = null;                      // el ámbito del worklet (para las reglas propias, abajo)
function vigilar(W) {
  WG = W;
  if (W.__dormirVigila) return;
  W.__dormirVigila = true;
  let cf = +W.currentFrame || 0, ct = +W.currentTime || 0;
  Object.defineProperty(W, 'currentFrame', { get() { LEE.t++; return cf; }, set(v) { cf = v; }, configurable: true, enumerable: true });
  Object.defineProperty(W, 'currentTime', { get() { LEE.t++; return ct; }, set(v) { ct = v; }, configurable: true, enumerable: true });
  const M = W.Math || Math, r0 = M.random;
  M.random = function random() { LEE.r++; return r0.call(M); };
}

/* (6d) ¿Cada canal, constante en todo el bloque? Lo deja en `v` (64 como
   mucho, por orden: salida y canal). La forma, para saber si sigue igual. */
function constantes(l, v) {
  let k = 0;
  for (let o = 0; o < l.length; o++) { const cs = l[o]; for (let c = 0; c < cs.length; c++) {
    if (k >= 64) return false;
    const x = cs[c], a = x[0]; for (let i = 1; i < x.length; i++) if (!Object.is(x[i], a)) return false;
    v[k++] = a; } }
  for (; k < 64; k++) v[k] = 0;
  return true;
}
function ponerForma(f, l) { f[0] = Math.min(16, l.length); for (let o = 0; o < f[0]; o++) f[1 + o] = l[o].length; }
function mismaForma(f, l) { if (!f || l.length !== f[0]) return false; for (let o = 0; o < f[0]; o++) if (l[o].length !== f[1 + o]) return false; return true; }
/* ¿Todo a cero exacto? (`l`: entradas o salidas, listas de canales) */
function ceros(l) {
  for (let k = 0; k < l.length; k++) { const cs = l[k]; for (let c = 0; c < cs.length; c++) { const x = cs[c]; for (let i = 0; i < x.length; i++) if (x[i] !== 0) return false; } }
  return true;
}

/* LA HUELLA del estado: lo que hay en el procesador (sin su puerto ni las
   funciones), bajando hasta 6 niveles por objetos, listas, Map y Set. Cada
   número tal cual; cada búfer, «despreciable» o una suma de sus bits; las
   formas (largos, tamaños), aparte. Se APUNTA una vez y al bloque siguiente
   se COMPARA recorriendo otra vez, parando en la primera diferencia: sin
   textos de ruta ni listas nuevas (en el hilo de audio, nada de basura).
   Sin el puerto; con algo de WebAssembly no duerme (no se ve). */
const FORMA = {}, BUF = {};           // marcas de clave: un largo, un búfer (comparación exacta)
/* La suma de los bits de un búfer, número a número por una vista propia (de
   8 bytes, una sola vez): pedirle `.buffer` a un búfer pequeño del procesador
   lo saca del montón de V8 (y aloja). */
const F64 = new Float64Array(1), F64I = new Int32Array(F64.buffer), F32 = new Float32Array(1), F32I = new Int32Array(F32.buffer);
function sumaBits(a) {
  let h = 0x811c9dc5 | 0;
  const n = a.length;
  if (a instanceof Float32Array) { for (let i = 0; i < n; i++) { F32[0] = a[i]; h = Math.imul(h ^ F32I[0], 16777619); } }
  else if (a instanceof Float64Array) { for (let i = 0; i < n; i++) { F64[0] = a[i]; h = Math.imul(h ^ F64I[0], 16777619); h = Math.imul(h ^ F64I[1], 16777619); } }
  else if (n && typeof a[0] === 'bigint') { for (let i = 0; i < n; i++) h = Math.imul(h ^ Number(BigInt.asIntN(32, a[i])), 16777619); }
  else if (a instanceof Int8Array || a instanceof Uint8Array || a instanceof Uint8ClampedArray || a instanceof Int16Array || a instanceof Uint16Array || a instanceof Int32Array || a instanceof Uint32Array) { for (let i = 0; i < n; i++) h = Math.imul(h ^ (a[i] | 0), 16777619); }
  else { for (let i = 0; i < n; i++) { F64[0] = +a[i]; h = Math.imul(h ^ F64I[0], 16777619); h = Math.imul(h ^ F64I[1], 16777619); } }
  return h;
}
function despreciable(a) {
  if (!(a instanceof Float32Array || a instanceof Float64Array)) { for (let i = 0; i < a.length; i++) if (a[i] !== 0) return false; return true; }
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (x > EPS || x < -EPS || x !== x) return false; }
  return true;
}
/* (6d) LAS TABLAS QUE NO CAMBIAN: campos de clases de WORKLET_SRC que se
   escriben al construir y nunca más (los coeficientes de un filtro). La
   huella no los mira: con ellos llenos, mover un índice a su lado (el anillo
   de al lado) no valía, y nada con sobremuestreo dormía (Compress en FET,
   Desphas, TapeLab…). Cada clase con la firma de su texto: si cambia, sus
   campos vuelven a mirarse. */
const TABLAS = {
  SobreMB: { campos: ['cS', 'cB'], firma: 2795819124 },   // el medio banda del sobremuestreo (Sobre): cS, cB en el constructor
};
const TABLAS_DE = new WeakMap(), TABLAS_AVISOS = [];
function tablasDe(C) {
  if (typeof C !== 'function') return null;           // (un objeto sin prototipo: Object.create(null))
  let t = TABLAS_DE.get(C);
  if (t !== undefined) return t;
  t = null;
  const T = C && Object.prototype.hasOwnProperty.call(TABLAS, C.name) ? TABLAS[C.name] : null;
  if (T) { const f = fnv(Function.prototype.toString.call(C)); if (f === T.firma) t = new Set(T.campos); else TABLAS_AVISOS.push(C.name + ': su código ha cambiado (firma ' + f + '), sus tablas se miran'); }
  TABLAS_DE.set(C, t);
  return t;
}
const ES_WASM = x => typeof WebAssembly !== 'undefined' && (x instanceof WebAssembly.Memory || x instanceof WebAssembly.Instance || x instanceof WebAssembly.Module);
class Huella {
  constructor(max) { this.max = max || MAXE; this.k = []; this.v = []; this.n = 0; this.i = 0; this.comparar = false; this.ok = true; this.wasm = false; this.vistos = new Set();
    this.llenos = 0;           // búferes con algo (no despreciables) vistos hasta ahora, al comparar
    this.elems = 0; this.grande = false;   // lo mirado, y si pasa de MAXE
    this.movido = false;       // un entero de este objeto se ha movido (una posición, un contador)
    this.excluir = null;       // claves de la raíz que no se miran (las que adelanta una regla propia)
    this.exAnid = null;        // (6d) y las de objetos de dentro: Map(objeto → Set(claves))
    this.raizC = ''; this.falla = null;   // (6d) dónde no ha sido igual (la clave de la raíz y la última), para saber por qué
    this.movidoK = null; this.llenoK = null;
    /* (6w) MIRAR EN EL HUECO: con un plazo (`limite`, en ms de
       performance.now()), si no da tiempo a acabar se deja (`tarde`) y se
       vuelve a intentar en otro hueco. */
    this.limite = 0; this.tarde = false;
  }
  /* Apuntar (false) o comparar con lo apuntado (true). Devuelve si está en
     reposo (comparando) o si se pudo apuntar (sin WebAssembly). */
  pasar(p, comparar) {
    this.comparar = comparar; this.ok = true; this.wasm = false; this.i = 0; this.llenos = 0; this.movido = false; this.elems = 0; this.grande = false;
    this.falla = null; this.tarde = false;
    if (!comparar) this.n = 0;
    this.vistos.clear();
    this.obj(p, 0, true);
    this.vistos.clear();
    if (this.wasm || this.grande || this.tarde) return false;
    return comparar ? this.ok && this.i === this.n : true;
  }
  pon(k, v, exacto) {
    if (!this.comparar) { this.k[this.n] = k; this.v[this.n] = v; this.n++; return true; }
    const i = this.i++;
    if (i >= this.n || this.k[i] !== k) { this.falla = k; return (this.ok = false); }
    const a = this.v[i];
    if (a === v) return true;
    if (!exacto && typeof a === 'number' && typeof v === 'number') {
      if (a !== a && v !== v) return true;
      if (a > -EPS && a < EPS && v > -EPS && v < EPS) return true;            // lo que queda de una cola
      if (Number.isInteger(a) && Number.isInteger(v) && Math.abs(a - v) <= MAXD) { this.movido = true; this.movidoK = k; return true; }   // una posición, un contador (ver obj)
    }
    this.falla = k;
    return (this.ok = false);
  }
  uno(k, x, d) {
    if (x === null || x === undefined) return this.pon(k, x === null ? 0 : 1, true);
    const t = typeof x;
    if (t === 'number') { if (++this.elems > this.max) { this.grande = true; return (this.ok = false); }
      if (this.limite && (this.elems & 4095) === 0 && performance.now() > this.limite) { this.tarde = true; return (this.ok = false); }   // (6w)
      return this.pon(k, x, false); }
    if (t === 'boolean' || t === 'string' || t === 'bigint') return this.pon(k, x, true);
    if (t === 'function' || t === 'symbol') return true;
    if (ES_WASM(x)) { this.wasm = true; return (this.ok = false); }
    if (ArrayBuffer.isView(x)) {
      if ((this.elems += x.length) > this.max) { this.grande = true; return (this.ok = false); }
      if (this.limite && x.length > 1024 && performance.now() + x.length * 3e-6 > this.limite) { this.tarde = true; return (this.ok = false); }   // (6w) ~1 ns por muestra, con margen
      if (!this.pon(FORMA, x.length, true)) return false;
      if (this.comparar && this.i < this.n && this.v[this.i] === 0 && this.k[this.i] === BUF) return this.pon(BUF, despreciable(x) ? 0 : 1, true);
      const t = despreciable(x);
      if (!t) { this.llenos++; this.llenoK = k; }
      return this.pon(BUF, t ? 0 : sumaBits(x), true);
    }
    if (x instanceof ArrayBuffer || (typeof SharedArrayBuffer !== 'undefined' && x instanceof SharedArrayBuffer)) return this.uno(k, new Uint8Array(x), d);
    if (d > 6 || this.vistos.has(x)) return true;
    this.vistos.add(x);
    return this.obj(x, d, false);
  }
  /* UN ENTERO QUE SE MUEVE (una posición en un anillo, un contador) sólo vale
     si todos los búferes de su objeto, con lo que cuelga de él, están vacíos:
     una posición en un anillo con algo dentro puede llegar a leerlo (un eco
     que todavía no ha salido). Para los de la raíz, todos los del procesador. */
  obj(x, d, raiz) {
    if (!this.comparar) return this.obj2(x, d, raiz);
    const m0 = this.movido, l0 = this.llenos;
    this.movido = false;
    const ok = this.obj2(x, d, raiz);
    if (ok && this.movido && this.llenos > l0) { this.falla = '(se mueve ' + String(this.movidoK) + ' y hay algo en ' + String(this.llenoK) + ')'; return (this.ok = false); }
    this.movido = m0;            // (lo de dentro ya se ha juzgado con lo suyo)
    return ok;
  }
  obj2(x, d, raiz) {
    if (x instanceof Map) {
      if (!this.pon(FORMA, x.size, true)) return false;
      let i = 0; for (const [a, b] of x) { if (!this.uno(i, a, d + 1) || !this.uno(i, b, d + 1)) return false; i++; }
      return true;
    }
    if (x instanceof Set) {
      if (!this.pon(FORMA, x.size, true)) return false;
      let i = 0; for (const a of x) { if (!this.uno(i++, a, d + 1)) return false; }
      return true;
    }
    if (Array.isArray(x)) {
      if (!this.pon(FORMA, x.length, true)) return false;
      /* Con Reflect.get y no con x[i]: una carga por índice que ve listas de
         enteros y de decimales (los [0, 0] de los biquad que no se han usado
         y los que sí) hace que V8 dé por inestable el mapa de TODAS las listas
         de ese tipo, y desoptimiza el código que contaba con él. */
      for (let i = 0; i < x.length; i++) if (!this.uno(i, Reflect.get(x, i), d + 1)) return false;
      return true;
    }
    const cn = x.constructor && x.constructor.name;
    if (!raiz && (cn === 'PuertoProc' || cn === 'PuertoRemoto' || cn === 'MessagePort')) return true;
    const ex = this.exAnid !== null && !raiz ? this.exAnid.get(x) : undefined;
    const tb = raiz ? null : tablasDe(x.constructor);
    for (const c in x) {
      if (!Object.prototype.hasOwnProperty.call(x, c) || (raiz && (c === 'port' || (this.excluir && this.excluir.has(c)))) || (ex !== undefined && ex.has(c)) || (tb !== null && tb.has(c))) continue;
      if (raiz) this.raizC = c;
      if (!this.uno(c, Reflect.get(x, c), d + 1)) return false;     // (como en las listas: una clave «0» sería una carga por índice)
    }
    return true;
  }
}
/* (Para las pruebas: la huella entera y la comparación, como antes.) */
function huella(p) { const h = new Huella(); if (!h.pasar(p, false)) return null; return { k: h.k.slice(0, h.n), v: h.v.slice(0, h.n), h }; }
function reposo(A, B) {
  if (A.k.length !== B.k.length) return false;
  const h = new Huella(); h.k = A.k; h.v = A.v; h.n = A.k.length; h.comparar = true; h.ok = true;
  for (let i = 0; i < B.k.length; i++) { h.i = i; if (!h.pon(B.k[i], B.v[i], B.k[i] === FORMA || B.k[i] === BUF || typeof B.v[i] !== 'number')) return false; }
  return true;
}
/* Lo que manda a la página, en texto (para ver si se repite). */
function texto(l) { if (!l || !l.length) return ''; try { return JSON.stringify(l); } catch (e) { return '?' + l.length; } }

/* REGLAS PROPIAS (fase 6b, 3-dic-2026). Raids y HarmOSC no se quedan quietos
   nunca: sus tres LFO giran aunque no suene nada, y en cada vuelta del S&H
   sacan un número al azar. Sin notas (ninguna voz, la cola vacía, sin
   fundido de pánico) y sin nada de la matriz en la velocidad de los LFO, lo
   único que cambia de un bloque a otro son sus fases (lp1–3), sus vueltas
   (c1–3), su S&H (sh1–3), lo último que dejó la matriz (mdA) y lo de las
   ranuras de multiplicar (lvs). Entonces pueden dormir: la huella no mira
   eso, y mientras duermen el motor adelanta las fases muestra a muestra, con
   las mismas cuentas que process() —el mismo paso, la misma vuelta y el
   mismo Math.random en el mismo orden— y deja las ranuras y la matriz como
   las dejaría la última muestra. Lo que lee del tiempo y del azar en esos bloques no cuenta: el
   tiempo sólo le sirve para sacar notas de una cola vacía, y el azar es el
   del S&H, que se adelanta igual. Una nota despierta al instrumento (es un
   mensaje).
   Cada regla copia una parte del código del instrumento: si ese código
   cambia, la huella del texto (`firma`) ya no es la misma y la regla no se
   usa (el instrumento no duerme, como antes). Lo comprueba probar_dormir con
   notas después de un silencio largo. */
function fnv(s) { let h = 0x811c9dc5 | 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
const AVISOS = [];
/* Lo que la regla necesita del ámbito y no es global (un `const` del
   WORKLET_SRC): quien carga el código evalúa esto justo después. */
const AYUDA = "globalThis.__ayudaSueno = { RD_DIV: typeof RD_DIV !== 'undefined' ? RD_DIV : null, hoDiv: typeof hoDiv === 'function' ? hoDiv : null, hoLfo: typeof hoLfo === 'function' ? hoLfo : null, mtxMultValores: typeof mtxMultValores === 'function' ? mtxMultValores : null, wpXmod: typeof wpXmod === 'function' ? wpXmod : null, WARPS_PASOS: typeof WARPS_PASOS !== 'undefined' ? WARPS_PASOS : null, PkdSRC: typeof PkdSRC === 'function' ? PkdSRC : null, MDL: typeof MDL_CTRL !== 'undefined' ? { CTRL: MDL_CTRL, N: MDL_N_MOD, LR: MDL_D_LR, LAMT: MDL_D_LAMT } : null };";
/* Las ranuras de multiplicar (un LFO leído a otra velocidad: `lvs`) son una
   función de las fases y las vueltas (`mtxMultValores`): se dejan como las
   deja la última muestra, igual que la matriz. */
const CAMPOS_LFO = new Set(['lp1', 'lp2', 'lp3', 'c1', 'c2', 'c3', 'sh1', 'sh2', 'sh3', 'mdA', 'lvs']);
const AY = () => (WG && WG.__ayudaSueno) || {};
/* `tasas(p, r)` deja en r[0..2] el paso de cada LFO (lo que process() calcula
   en cada muestra: con los parámetros quietos, el mismo en todo el bloque);
   `forma(P, k)`, el valor de un LFO como lo lee la matriz. Sin textos ni
   listas nuevas: esto corre en el hilo de audio. */
const TASAS = new Float64Array(3);
function reglaLfos(metodo, dRate, dFin, tasas, forma, listo) {
  return {
    metodo, campos: CAMPOS_LFO, listo,
    /* ¿Sin nada que sonar, y con los LFO libres? */
    libre(P) {
      if (P.kill || (P.q && P.q.length)) return false;
      const v = P.v; for (let i = 0; i < v.length; i++) if (v[i].on) return false;
      if (P.hayRutas) { const r = P.rutas; if (r[dRate[0]] !== undefined || r[dRate[1]] !== undefined || r[dRate[2]] !== undefined) return false; }
      return true;
    },
    /* n muestras sin sonar, como las haría process(): el mismo paso, la misma
       vuelta y el mismo Math.random, en el mismo orden. */
    avanzar(P, n) {
      const dt = 1 / WG.sampleRate, M = WG.Math || Math;
      tasas(P.p, TASAS);
      const r1 = TASAS[0], r2 = TASAS[1], r3 = TASAS[2];
      for (let i = 0; i < n; i++) {
        P.lp1 += r1 * dt; if (P.lp1 >= 1) { P.lp1 -= 1; P.c1++; P.sh1 = M.random() * 2 - 1; }
        P.lp2 += r2 * dt; if (P.lp2 >= 1) { P.lp2 -= 1; P.c2++; P.sh2 = M.random() * 2 - 1; }
        P.lp3 += r3 * dt; if (P.lp3 >= 1) { P.lp3 -= 1; P.c3++; P.sh3 = M.random() * 2 - 1; }
      }
      /* las ranuras y la matriz, como las deja la última muestra: las ranuras
         después de mover las fases, y la última llamada a la matriz (sin
         voces) es la de la salida, con la primera voz */
      if (P.mult && P.mult.length) AY().mtxMultValores(P, P.p);
      if (P.hayRutas) P.modAt(dFin, forma(P, 1), forma(P, 2), P.v[0], forma(P, 3));
    }
  };
}
const PROPIAS = {
  /* Raids (`trozo`, por procCeldas): el paso con RD_DIV; la última llamada a
     la matriz de cada muestra es la de la salida (destino 12). */
  'raids-proc': reglaLfos('trozo', [26, 27, 28], 12,
    (p, r) => { const D = AY().RD_DIV;
      r[0] = +p.l1sy > 0.5 ? (p.bpm / 60) / D[Math.round(p.l1dv)] : +p.l1r;
      r[1] = +p.l2sy > 0.5 ? (p.bpm / 60) / D[Math.round(p.l2dv)] : +p.l2r;
      r[2] = +p.l3sy > 0.5 ? (p.bpm / 60) / D[Math.round(p.l3dv)] : +p.l3r; },
    (P, k) => { const p = P.p;
      if (k === 1) return Math.round(p.l1s) === 4 ? P.sh1 : P.lfo(P.lp1, p.l1s);
      if (k === 2) return Math.round(p.l2s) === 4 ? P.sh2 : P.lfo(P.lp2, p.l2s);
      return Math.round(p.l3s) === 4 ? P.sh3 : P.lfo(P.lp3, p.l3s); },
    () => !!(AY().RD_DIV && AY().mtxMultValores)),
  /* HarmOSC (`process`): el paso con hoDiv; la última llamada a la matriz es
     la del volumen (HO_D_VOL, 17). */
  'harmosc-proc': reglaLfos('process', [18, 19, 20], 17,
    (p, r) => { const d = AY().hoDiv;
      r[0] = +p.l1sy > 0.5 ? (p.bpm / 60) / d(p.l1dv) : +p.l1r;
      r[1] = +p.l2sy > 0.5 ? (p.bpm / 60) / d(p.l2dv) : +p.l2r;
      r[2] = +p.l3sy > 0.5 ? (p.bpm / 60) / d(p.l3dv) : +p.l3r; },
    (P, k) => { const p = P.p, f = AY().hoLfo;
      if (k === 1) return Math.round(p.l1s) === 4 ? P.sh1 : f(P.lp1, p.l1s);
      if (k === 2) return Math.round(p.l2s) === 4 ? P.sh2 : f(P.lp2, p.l2s);
      return Math.round(p.l3s) === 4 ? P.sh3 : f(P.lp3, p.l3s); },
    () => !!(AY().hoDiv && AY().hoLfo && AY().mtxMultValores)),
  /* (6d) Compress: en reposo sólo se mueve el contador de los mensajes al
     medidor (`cuenta`, cada 8 bloques, en la raíz: con los pesos de sus tres
     modelos en un búfer, la huella no lo dejaba pasar). Dormido, cuenta como
     si calculara (sólo con la entrada conectada: si no, process() vuelve
     antes); el medidor no recibe nada mientras duerme, y en reposo marca 0. */
  'comp-proc': { metodo: 'process', campos: new Set(['cuenta']), listo: () => true, libre: () => true,
    avanzar(P, n, ins) { if (ins && ins[0] && ins[0].length) P.cuenta = (P.cuenta + 1) & 7; } },
  /* (6d) Desphas: la fase de su LFO (`f`), muestra a muestra como process(),
     con la misma velocidad (al compás o libre); sin entrada conectada,
     process() vuelve antes y la fase no se mueve. */
  'desphas-proc': { metodo: 'process', campos: new Set(['f']), listo: () => true, libre: () => true,
    avanzar(P, n, ins) {
      if (!(ins && ins[0] && ins[0][0])) return;
      const p = P.p;
      const hz = p.sync > 0.5 ? (p.bpm / 60) / Math.max(1e-6, DESPHAS_DIV[Math.round(p.div)] || 1) : Math.max(0.01, p.rate);
      const dPh = hz / WG.sampleRate;
      let f = P.f;
      for (let i = 0; i < n; i++) { f += dPh; if (f >= 1) f -= 1; }
      P.f = f;
    } },
};
const DESPHAS_DIV = [4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6];      // (la de process(), tal cual)
/* (6d) Jupiter. En reposo, sus cuatro bandas con la entrada a cero, sin
   fundidos (`quieto`, sin `previo`), le quedan tres cosas que se mueven:
   el contador de los mensajes al visor (`cuenta`) y lo que le manda (`niv`,
   el pico de cada banda en dB), el pico de cada banda que cae (`pk`, a 24 dB
   por segundo hacia lo que sale), las posiciones de sus anillos (vacíos: la
   huella ya las deja) y la retención del motor de MyCrush de una banda
   (`cnt`, la fase de su muestreo, como un LFO). Y una
   cosa que no calla: su motor de Uranus suma 1e-20 en cada muestra (contra los
   desnormales) y saca una continua de ~1e-17, constante (decidido el
   3-dic-2026: no se toca). Con esta regla duerme sacando esa constante, la
   misma que sacaría despierto (`constante`), y adelanta `cuenta`, `niv`, `pk`
   y `cnt` con las cuentas de process(). La
   retención sólo vale si está a cero y lo que le llega también (el anillo de
   su banda vacío) y si se renueva en cada bloque (`pasoD` ≥ 1/128): así lo
   que retendría despierto es cero. */
const CNT = new Set(['cnt']), PK = new Set(['pk']), CUENTA = new Set(['cuenta']);
/* El previo de RetrAmp de una banda (JupPre con SolPre: Clase A, Discreto,
   Consola) cuenta sus muestras para mirar cada 128 si se ha colado un NaN
   (`cuenta`): con bloques de 128 vuelve al mismo número, con otros no (la
   app con un buffer de 64). Se adelanta igual. */
const esSolPre = M => M && typeof M.cuenta === 'number' && M.L && M.R && M.L.e instanceof Float64Array && typeof M.paso === 'function';
const esCrush = E => E && E.cnt instanceof Float64Array && E.hold instanceof Float64Array && typeof E.pasoD === 'number' && E.constructor && E.constructor.name === 'JupCrush';
const vacioAnillo = r => { if (!r || !r.b) return false; const b = r.b; for (let i = 0; i < b.length; i++) if (b[i] > EPS || b[i] < -EPS) return false; return true; };
PROPIAS['jupiter-proc'] = {
  metodo: 'process', campos: new Set(['cuenta', 'niv']), constante: true, listo: () => true,
  textoExtra(P) {
    const B = P.B && P.B[0], E = B && B.e && B.e.find(esCrush), J = B && B.e && B.e.find(x => x && esSolPre(x.M));
    return (E ? textoMetodo(E.constructor, 'canal') : 'sin JupCrush') + (J ? textoMetodo(J.M.constructor, 'paso') : 'sin SolPre');
  },
  anidados(P) { const m = new Map(); for (const B of P.B) { m.set(B, PK); for (const E of B.e) { if (esCrush(E)) m.set(E, CNT); if (E && esSolPre(E.M)) m.set(E.M, CUENTA); } } return m; },
  libre(P, ins) {
    if (!(ins && ins[0] && ins[0].length)) return false;           // sin entrada conectada, process() hace otra cosa
    for (const B of P.B) {
      if (!B.quieto || B.previo > 0) return false;
      const E = B.e[B.cur];
      if (esCrush(E)) {
        if (!(E.pasoD * 128 >= 1)) return false;
        for (let c = 0; c < 2; c++) if (E.hold[c] > EPS || E.hold[c] < -EPS) return false;
        if (!vacioAnillo(B.rL) || !vacioAnillo(B.rR)) return false;
      }
    }
    return true;
  },
  avanzar(P, n) {
    /* como al final de process(): el pico de cada banda, y cada 8 bloques lo que se manda */
    const caida = Math.pow(10, -1.2 * n / P.sr);
    for (const B of P.B) B.pk = Math.max(B.pkB, B.pk * caida);
    if ((P.cuenta = (P.cuenta + 1) & 7) === 0) for (let i = 0; i < P.B.length; i++) P.niv[i] = 20 * Math.log10(Math.max(1e-6, P.B[i].pk));
    for (const B of P.B) {
      const E = B.e[B.cur];
      if (E && esSolPre(E.M)) { E.M.cuenta = (E.M.cuenta + n) % 128; continue; }   // (con los dos canales sanos, como en reposo)
      if (!esCrush(E)) continue;
      const d = E.pasoD;
      for (let c = 0; c < 2; c++) { let k = E.cnt[c]; for (let i = 0; i < n; i++) { k += d; if (k >= 1) k -= 1; } E.cnt[c] = k; }
    }
  }
};
/* (6i) STRIPE, el canal. Con la entrada a cero, sin previo ni fundidos y con
   sus filtros de paso y su EQ ya callados (`bqCero`), lo que se oye es cero; pero
   sus detectores siguen bajando y tardan minutos en llegar a 1e-40 (el lento
   del diseñador de transitorios, `envVS`, cae con 1,2 s: un minuto y medio).
   Con lo que se mueve fuera de la huella y adelantado aquí con las cuentas de
   process() —muestra a muestra, con la señal de disparo a cero exacto—, duerme
   en cuanto el resto se queda quieto:
     · el diseñador de transitorios: `envF`, `envS`, `envVS`;
     · la puerta: `gHold` y `gGain` (con la señal a cero, cerrada);
     · el BUS: su detector (`cEnv`, `cRms`, el paso alto del disparo `scHp1`,
       `scHpY`) y su reducción (`gr`). Sólo si no reduce nada: el detector, 6 dB
       por debajo del codo, y sólo baja; `gr` a menos de 1e-15 dB, que no mueve
       el medidor;
     · los medidores: `mCnt`, y cada 40 ms lo que se manda (a cero), como
       despierto.
   FET y OPTO no se adelantan: duermen si su estado está quieto (la huella).
   Con un previo, fundiendo previos o modelos, o con algo en los filtros de la
   entrada o en la EQ, no está libre: la señal de disparo no es cero. Lo que
   les queda por debajo de EPS (la cola subnormal) se trata como la huella:
   no mueve ninguna muestra de la salida (con paso alto o EQ, las variantes
   no dormían nunca por eso: ±1,8e-321 dando vueltas). */
const CAMPOS_STRIP = new Set(['envF', 'envS', 'envVS', 'gHold', 'gGain', 'cEnv', 'gr', 'cRms', 'scHp1', 'scHpY', 'mCnt']);
/* Un biquad callado: sus dos memorias por debajo de EPS. A cero EXACTO no
   llegan nunca: en float64 la cola baja hasta los subnormales y allí se queda
   dando vueltas (medido en el paso alto de 80 Hz: ±1,8e-321 para siempre). Es
   lo que la Huella ya llama vacío; la salida, que también se mira, sale a
   cero en float32. */
const bqCero = f => { const a = f.z1, b = f.z2;
  return a[0] < EPS && a[0] > -EPS && a[1] < EPS && a[1] > -EPS && b[0] < EPS && b[0] > -EPS && b[1] < EPS && b[1] > -EPS; };
const conEntrada = ins => !!(ins && ins[0] && ins[0].length);
PROPIAS['strip-proc'] = {
  metodo: 'process', campos: CAMPOS_STRIP, listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'co') + Function.prototype.toString.call(P.hpF.constructor); },   // `co` y BQ
  libre(P, ins) {
    if (!conEntrada(ins)) return true;                 // sin entrada, process() vuelve antes: no se mueve nada
    const p = P.p;
    if (P.dirty || P.pAct !== 0 || !P.pQuieto) return false;
    if (!bqCero(P.hpF) || !bqCero(P.hpF2) || !bqCero(P.lpF) || !bqCero(P.lpF2)) return false;
    if (p.eqOn) for (let b = 0; b < P.eq.length; b++) if (!bqCero(P.eq[b])) return false;
    const M = Math.max(0, Math.min(2, p.model | 0)), Mc = p.compOn ? M : 3;
    if (Mc !== P.mAct || P.cPrevio !== 0 || P.cw[Mc] !== 1) return false;
    for (let k = 0; k < 4; k++) if (k !== Mc && P.cw[k] !== 0) return false;
    if (Mc === 2) {
      const lim = 0.5 * Math.pow(10, (p.thr - 3) / 20);
      if (!(P.cEnv < lim) || !(Math.sqrt(P.cRms) < lim) || !(Math.abs(P.scHpY) < lim) || !(P.gr < 1e-15)) return false;
    }
    return true;
  },
  avanzar(P, n, ins) {
    if (!conEntrada(ins)) return;
    const p = P.p, sc = ins[1], scHay = !!(sc && sc.length && sc[0] && sc[0].length);
    const aF = P.co(0.3), rF = P.co(30), aS = P.co(18), rS = P.co(250), aVS = P.co(60), rVS = P.co(1200);
    const gateOn = p.gate > -79, gRel = P.co(120), gAtk = P.co(1);
    const M = Math.max(0, Math.min(2, p.model | 0)), Mc = p.compOn ? M : 3;
    const bus = (Mc !== 3 || P.cw[3] !== 1) && P.cw[2] > 0;
    const cAtk = P.co(p.atk), cRel = P.co(p.rel), rmsA = P.co(10);
    const scW = Math.max(10, p.scHp || 20) * 2 * Math.PI / P.sr, scA = 1 / (1 + scW), scFiltra = (p.scHp || 20) > 21, rms = p.det > 0.5;
    let envF = P.envF, envS = P.envS, envVS = P.envVS, gHold = P.gHold, gGain = P.gGain;
    let cEnv = P.cEnv, gr = P.gr, cRms = P.cRms, h1 = P.scHp1, hY = P.scHpY;
    const peak = 0, target = 0;      // la señal de disparo, a cero; la puerta, cerrada (`close`)
    for (let i = 0; i < n; i++) {
      envF += (peak - envF) * (peak > envF ? (1 - aF) : (1 - rF));
      envS += (peak - envS) * (peak > envS ? (1 - aS) : (1 - rS));
      envVS += (peak - envVS) * (peak > envVS ? (1 - aVS) : (1 - rVS));
      if (gateOn) {
        if (gHold > 0) gHold--;
        gGain += (target - gGain) * (target > gGain ? (1 - gAtk) : (1 - gRel));
      }
      if (bus) {
        let pk = 0;
        if (scFiltra || scHay) {
          let dsum = 0;
          if (scFiltra) { const xh = scA * (hY + dsum - h1); h1 = dsum; hY = xh; dsum = xh; }
          if (rms) { cRms = rmsA * cRms + (1 - rmsA) * dsum * dsum; pk = Math.sqrt(cRms); }
          else pk = Math.abs(dsum);
        } else if (rms) { const m = 0; cRms = rmsA * cRms + (1 - rmsA) * m * m; pk = Math.sqrt(cRms); }
        cEnv += (pk - cEnv) * (pk > cEnv ? (1 - cAtk) : (1 - cRel));
        gr += (0 - gr) * 0.35;                         // sin reducción (libre)
      }
    }
    P.envF = envF; P.envS = envS; P.envVS = envVS; P.gHold = gHold; P.gGain = gGain;
    P.cEnv = cEnv; P.gr = gr; P.cRms = cRms; P.scHp1 = h1; P.scHpY = hY;
    /* los medidores, cada ~40 ms, como despierto (lo que se mide es cero) */
    P.mCnt += n;
    if (P.mCnt >= P.sr * 0.04) { P.port.postMessage({ i: P.mIn, o: P.mOut, g: P.mGr }); P.mIn = 0; P.mOut = 0; P.mGr = 0; P.mCnt = 0; }
  }
};

/* (6i) MAXIM, el limitador. Con la entrada a cero no sale nada, pero siguen
   corriendo: los contadores de su medidor (`nk`, `nv`) con lo que hace cada
   100 ms (`bloque`: la sonoridad a corto plazo, `ib`, `lleno`, `st`…) y lo
   que manda cada 1.024 muestras (`vis`, con la reducción más grande, `vgr`);
   y en cada etapa del limitador (una, o las cuatro bandas y la final de
   MULTI) el índice absoluto `k`, la cola de índices del máximo deslizante
   (`q`, que con todo a cero se queda en un elemento: el último índice), y sus
   envolventes de reducción (`S`, `F`, `gr`), que bajan con la liberación;
   el detector (`pos`, sus anillos a cero), el grave (`lp`, `eb`, `et2`, con
   `kg` y la liberación rápida `cf.fr` cada 32 muestras) y en MULTI las colas
   de cada banda (`pq`, `kb`). Todo eso, fuera de la huella y adelantado aquí
   con las cuentas de process(): lo de las colas, de una vez; las envolventes,
   muestra a muestra. Lo que manda, lo manda igual.
   El filtro K del medidor (`kz`, `acc`), si le queda algo, baja como despierto
   (y cuando ya sólo da vueltas en los subnormales, se salta: ver `mxK`).
   Libre: sin cambio de modo a medias, sin el SOFT CLIP (su sobremuestreo), y
   en cada etapa los anillos callados (por debajo de EPS), la suma de la media
   también y la cola en un elemento con el índice de la muestra de antes (y
   en MULTI, los filtros de las bandas callados). Callados y no a cero exacto
   (6i, de madrugada): las bandas de MULTI no llegan nunca a cero —su cola se
   queda en 1,1e-322— y con el cero exacto el modo MULTI no dormía nunca. */
const ET_CAMPOS = new Set(['k', 'q', 'S', 'F', 'gr']), CF_FR = new Set(['fr']), POS = new Set(['pos']), PQ_Q = new Set(['q']);
const ceroLista = a => { for (let i = 0; i < a.length; i++) if (a[i] !== 0) return false; return true; };
/* Callada: todo por debajo de EPS (la cola de un filtro se queda dando
   vueltas en los subnormales; medido en las bandas del modo multibanda:
   1,1e-322 en la cola del máximo para siempre). Para decidir si duerme; para
   seguir la cuenta (el filtro K) se mira el cero exacto. */
const callada = a => { for (let i = 0; i < a.length; i++) { const x = a[i]; if (!(x < EPS && x > -EPS)) return false; } return true; };
function mxEtapaLibre(e) {
  if (!(e.bs[0] < EPS && e.bs[0] > -EPS && e.bs[1] < EPS && e.bs[1] > -EPS)) return false;
  const M = e.W + 1;
  for (let c = 0; c < 2; c++) {
    if (!callada(e.R[c]) || !callada(e.a[c]) || !callada(e.box[c])) return false;
    if (e.qb[c] !== e.qa[c] + 1 || e.q[c][e.qa[c] % (M + 1)] !== e.k - 1) return false;
  }
  return true;
}
/* Una muestra de una etapa con todo a cero (`MxEtapa.pasoE` con nec = 0 y
   audio 0): la cola, a la cuenta; las envolventes, como process(). */
function mxEtapaPaso(e, ind) {
  const M = e.W + 1, k = e.k, cf = e.cf;
  for (let c = 0; c < 2; c++) e.q[c][e.qa[c] % (M + 1)] = k;
  for (let c = 0; c < 2; c++) {
    let S = e.S[c], F = e.F[c];
    const a = 0;
    if (e.sinS) S = 0;
    else S = a > S ? a + (S - a) * cf.sa : a + (S - a) * cf.sr;
    if (S < 0) S = 0;
    const resto = a - S;
    F = F * cf.fr; if (resto > F) F = resto;
    e.S[c] = S; e.F[c] = F;
  }
  const SL = Math.max(e.S[0], e.S[1]), FL = Math.max(e.F[0], e.F[1]);
  const iT = ind[0], iS = ind[1];
  for (let c = 0; c < 2; c++) e.gr[c] = (SL + (e.S[c] - SL) * iS) + (FL + (e.F[c] - FL) * iT);
  e.k = k + 1;
}
/* Un paso del filtro K del medidor (los dos canales, la entrada a cero),
   como process(); devuelve lo que sumaría a `acc`. */
const KZ = new Float64Array(8);
function mxK(kc, kz) {
  let s = 0;
  for (let c = 0; c < 2; c++) {
    const xk = 0, o = c * 4;
    const y1 = kc[0] * xk + kz[o]; kz[o] = kc[1] * xk - kc[3] * y1 + kz[o + 1]; kz[o + 1] = kc[2] * xk - kc[4] * y1;
    const y2 = kc[5] * y1 + kz[o + 2]; kz[o + 2] = kc[6] * y1 - kc[8] * y2 + kz[o + 3]; kz[o + 3] = kc[7] * y1 - kc[9] * y2;
    s += y2 * y2;
  }
  return s;
}
const mismos = (a, b) => { for (let i = 0; i < b.length; i++) if (!Object.is(a[i], b[i])) return false; return true; };
function mxPqLibre(z, M, kb) { return z.b === z.a + 1 && z.q[z.a % (M + 1)] === kb - 1 && callada(z.v); }
PROPIAS['maxim-proc'] = {
  metodo: 'process', campos: new Set(['nk', 'nv', 'ib', 'lleno', 'st', 'quieto', 'vgr', 'vis', 'bloques', 'bthr', 'kz', 'acc', 'nT']), listo: () => true,
  textoExtra(P) { const m = P.mot; return textoMetodo(P.constructor, 'bloque') + Function.prototype.toString.call(m.constructor) + Function.prototype.toString.call(m.et.constructor) + Function.prototype.toString.call(m.det.constructor); },
  anidados(P) {
    const m = new Map();
    const motor = x => {
      m.set(x, new Set(['kg', 'lp', 'eb', 'et2', 'gr', 'kb']));
      m.set(x.det, POS);
      const etapa = e => { m.set(e, ET_CAMPOS); m.set(e.cf, CF_FR); };
      etapa(x.et);
      if (x.modo === 3) { x.bandas.forEach(etapa); etapa(x.fin); m.set(x.det2, POS); for (const bj of x.pq) for (const z of bj) m.set(z, PQ_Q); }
    };
    motor(P.mot);
    return m;
  },
  libre(P) {
    const p = P.p, x = P.mot;
    if (P.viejo !== null || P.previo !== 0 || P.wc !== 0 || p.clip > 0) return false;
    /* (6t) Aprendiendo, no: `bloque()` podría mover el umbral mientras duerme
       (lo que entra en la ventana de 3 s todavía suena) y aquí no se adelanta
       `gIn`. Antes tampoco dormía aprendiendo (probar_dormir), pero no lo pedía. */
    if (p.apr > 0.5) return false;
    if (!callada(x.det.b[0]) || !callada(x.det.b[1])) return false;
    if (x.modo !== 3) return mxEtapaLibre(x.et);
    for (const e of x.bandas) if (!mxEtapaLibre(e)) return false;
    if (!mxEtapaLibre(x.fin) || !callada(x.det2.b[0]) || !callada(x.det2.b[1])) return false;
    const M = x.et.W + 1;
    for (const bj of x.pq) for (const z of bj) if (!mxPqLibre(z, M, x.kb)) return false;
    for (const xo of x.xo) { for (const k in xo) { const v = xo[k], l = Array.isArray(v) ? v : [v]; for (const b of l) if (!bqCero(b)) return false; } }
    return true;
  },
  avanzar(P, n) {
    const p = P.p, x = P.mot, ind = P.ind, sr = x.sr;
    /* (6t) La cuenta de muestras de la rejilla del umbral (`nT`), y lo que
       esperaba entrar en ella, ya entrado (sin aprender no se mueve). */
    if (P.thrEn >= P.nT && P.thrEn < P.nT + n) P.thrEn = -1;
    P.nT += n;
    const M3 = x.modo === 3 ? x.et.W + 1 : 0;
    /* el filtro K del medidor: con todo a cero no se mueve; si le queda algo, baja como despierto.
       En silencio acaba dando vueltas en los subnormales (medido: ±1,2e-321,
       con periodo 1 o 2) y lo que suma a `acc` es cero (su cuadrado se va a
       cero): si dos pasos lo dejan donde estaba, n muestras son n mod 2 —y
       se ahorra la cuenta con subnormales, que en x86 es lo más caro—. */
    const kc = P.kc, kz = P.kz;
    let kVivo = !ceroLista(kz);
    if (kVivo) {
      KZ.set(kz);
      if (mxK(kc, KZ) === 0 && mxK(kc, KZ) === 0 && mismos(KZ, kz)) { if (n & 1) mxK(kc, kz); kVivo = false; }
    }
    for (let i = 0; i < n; i++) {
      /* EL LIMITADOR (MxMotor.pasoE con todo a cero) */
      x.det.pos = (x.det.pos + 1) & 15;
      if (x.modo !== 3) {
        if (!x.t.sinS) {
          const fr = Math.min(0.95, x.grave((x.det.y[0] + x.det.y[1]) * 0.5));
          if (++x.kg % 32 === 0) x.et.cf.fr = Math.exp(-1 / (Math.max(1e-4, x.t.fr * (1 + 3 * fr)) * sr));
        }
        mxEtapaPaso(x.et, ind);
        x.gr = Math.max(x.et.gr[0], x.et.gr[1]);
      } else {
        const kb = x.kb;
        for (const bj of x.pq) for (const z of bj) z.q[z.a % (M3 + 1)] = kb;
        x.kb = kb + 1;
        let grb = 0;
        for (let j = 0; j < 4; j++) { const e = x.bandas[j]; mxEtapaPaso(e, ind); if (e.gr[0] > grb) grb = e.gr[0]; }
        x.det2.pos = (x.det2.pos + 1) & 15;
        mxEtapaPaso(x.fin, ind);
        x.gr = Math.max(grb, x.fin.gr[0], x.fin.gr[1]);
      }
      /* LOS MEDIDORES, como process() (lo que entra y sale, a cero) */
      const gr = x.gr;
      if (gr > P.vgr) P.vgr = gr;
      if (kVivo) for (let c = 0; c < 2; c++) {
        const xk = 0, o = c * 4;
        const y1 = kc[0] * xk + kz[o]; kz[o] = kc[1] * xk - kc[3] * y1 + kz[o + 1]; kz[o + 1] = kc[2] * xk - kc[4] * y1;
        const y2 = kc[5] * y1 + kz[o + 2]; kz[o + 2] = kc[6] * y1 - kc[8] * y2 + kz[o + 3]; kz[o + 3] = kc[7] * y1 - kc[9] * y2;
        P.acc += y2 * y2;
      }
      if (++P.nk >= P.nb) P.bloque();
      if (++P.nv >= 1024) {
        P.nv = 0;
        const vs = P.vis;
        vs[0] = P.vgr; vs[1] = P.vin; vs[2] = P.vout; vs[3] = P.st; vs[4] = NaN; vs[5] = 0;
        P.port.postMessage(vs);
        P.vgr = 0; P.vin = 0; P.vout = 0;
      }
    }
  }
};

/* (6i) TAPELAB, la cinta. En silencio su estado se queda quieto salvo las
   POSICIONES de sus líneas, que corren una por muestra:
     · `sw` (la línea del seco), `wW` (la del wow), `fW` (la historia del FIR
       de las pérdidas) y `azW` (la del azimut), todas en el objeto raíz;
     · `is` e `ib` de las dos etapas de cada sobremuestreador (`Sobre(4)`:
       la primera sube y baja una vez por muestra, la segunda dos; `sube`
       baja `is` 1 por llamada y `baja` baja `ib` 2, módulo su largo).
   La huella deja moverse un índice sólo con su búfer vacío, y aquí NO lo
   está: la histéresis guarda su REMANENCIA —la cinta queda imantada: medido,
   M = 2⁻⁶¹ en un canal para siempre, y su derivada del campo dando vueltas
   (+h, −h) dentro de la muestra, igual en cada frontera—, así que la bajada
   escribe una constante y su búfer `zb` está lleno de ella; y `b4`, en la
   raíz, también. Con el búfer UNIFORME (todo el mismo número) —o de periodo
   2, ver `periodo2`— la posición no cambia nada de lo que sale: se sacan los
   índices de la huella y se adelantan aquí con la aritmética exacta (módulo),
   y libre exige `zb` así y `zs` callado en cada etapa. Lo demás —la histéresis, el
   bloqueador de continua, los filtros de tono, el head bump— lo mira la
   huella: el bloqueador de 5 Hz tarda ~3,5 s en bajar de 1e-40 desde un
   −10 dBFS, y hasta entonces no duerme.
   La COMPRESIÓN: su detector (`env`, en dB) baja hacia −180 con el release
   y tarda decenas de segundos en quedarse quieto al bit; mientras esté 3 dB
   por debajo del codo la ganancia es 1 exacto, así que sale de la huella y
   se adelanta aquí con la cuenta de process().
   Con wow o flutter, chew o degradación no está libre: sus fases, sus
   contadores y su azar corren. */
const CAMPOS_TPL = new Set(['sw', 'wW', 'fW', 'azW', 'env']), SOBRE_IDX = new Set(['is', 'ib']);
const modulo = (a, L) => { const r = a % L; return r < 0 ? r + L : r + 0; };   // `+ 0`: el −0 de un múltiplo negativo, a +0 (process() nunca deja −0)
/* De periodo 2 (cada número igual al de dos más allá): la bajada escribe
   PARES por llamada y su índice baja de dos en dos, con un largo par (`nb` =
   N + 1, N impar), así que un búfer así se ve igual desde cualquier índice
   que se adelante. Con la compresión puesta la remanencia sale ALTERNA dentro
   de la muestra (+m, −m, +m, −m: medido, ±8,7e-19): un búfer uniforme no
   bastaba. */
const periodo2 = a => { for (let i = 2; i < a.length; i++) if (a[i] !== a[i - 2]) return false; return true; };
PROPIAS['tapelab-proc'] = {
  metodo: 'process', campos: CAMPOS_TPL, listo: () => true,
  textoExtra(P) { const S = P.sobre[0]; return Function.prototype.toString.call(S.constructor) + Function.prototype.toString.call(S.st[0].constructor); },
  anidados(P) { const m = new Map(); for (const S of P.sobre) for (const e of S.st) m.set(e, SOBRE_IDX); return m; },
  libre(P, ins) {
    if (!conEntrada(ins)) return true;                 // sin entrada, process() vuelve antes: no se mueve nada
    const p = P.p;
    if (p.cdep > 0 || p.ddep * p.damt > 0 || p.fdep > 0 || p.wdep > 0) return false;
    /* la compresión, sin reducir: su detector sólo baja hacia −180 dB y la
       ganancia es 1 exacto mientras quede 3 dB por debajo del codo */
    const camt = Math.max(0, Math.min(9, p.camt || 0));
    if (camt > 0 && !(P.env + camt <= -3)) return false;
    for (const S of P.sobre) {
      if (S.ne !== 2) return false;
      for (const e of S.st) if ((e.nb & 1) || !callada(e.zs) || !periodo2(e.zb)) return false;
    }
    for (let c = 0; c < 2; c++) if (!callada(P.seco[c]) || !callada(P.wBuf[c]) || !callada(P.fH[c]) || !callada(P.azBuf[c])) return false;
    return true;
  },
  avanzar(P, n, ins) {
    if (!conEntrada(ins)) return;
    const p = P.p, sr = WG.sampleRate;
    const camt = Math.max(0, Math.min(9, p.camt || 0));
    if (camt > 0) {                                    // el detector, como process() con la entrada a cero
      const cAt = Math.exp(-1 / (Math.max(0.1, p.catk) * 0.001 * sr)), cRe = Math.exp(-1 / (Math.max(1, p.crel) * 0.001 * sr));
      const gIn = Math.pow(10, (p.inG || 0) / 20), x0 = 0 * gIn;
      const pk = Math.max(Math.abs(x0), Math.abs(x0)), lv = 20 * Math.log10(pk + 1e-9);
      let env = P.env;
      for (let i = 0; i < n; i++) env = lv > env ? cAt * env + (1 - cAt) * lv : cRe * env + (1 - cRe) * lv;
      P.env = env;
    }
    P.sw = (P.sw + n) % P.seco[0].length;
    P.wW = (P.wW + n) % P.wN;
    P.fW = (P.fW + n) % (P.fH[0].length >> 1);
    P.azW = (P.azW + n) % P.azN;
    for (const S of P.sobre) for (let s = 0; s < 2; s++) {
      const e = S.st[s], k = (1 << s) * n;            // llamadas en n muestras: 1 y 2 por muestra
      e.is = modulo(e.is - k, e.L);
      e.ib = modulo(e.ib - 2 * k, e.nb);
    }
  }
};

/* (6i) MARPS, la modulación cruzada. En silencio el MODULADOR calla, pero
   la PORTADORA interna sigue sonando dentro: su fase (`ph`), su amplificador
   (`ampC[0].level`) y la historia del interpolador ×6 que la sube (`up2`,
   con su búfer lleno de portadora). Lo que sale es cero sólo si el cruce de
   un modulador a cero da cero, y eso depende del algoritmo:
     · los dos ANILLOS (el analógico, con el diodo de Parker, y el digital):
       con x1 = 0 dan cero EXACTO para cualquier portadora —el diodo es impar
       al bit: d(c) + d(−c) = 0—; son los de fábrica (alg 0,35);
     · el fundido, el plegador, el XOR y el comparador dejan pasar la
       portadora: suenan en silencio y no duermen (la salida no es cero);
     · el VOCODER no: sus envolventes bajan en float32 hasta un subnormal y
       se quedan, y lo que sale no llega a cero.
   Con la portadora EXTERNA (la entrada 1 conectada y callada) el cruce de
   cero con cero es cero con cualquier algoritmo, menos el vocoder.
   Dormido se adelanta, muestra a muestra y con las mismas llamadas, sólo la
   cadena de la portadora —la fase, su amplificador y lo que se escribe en el
   búfer de `up2`— y la puerta de ruido de los dos amplificadores del
   modulador (`ampM[c].level`, que baja); de lo demás sólo corren los índices
   de sus búferes vacíos (`up1`, `dn`, `dRet`), y `zc`. Se ahorra lo caro: los
   dos interpoladores de cálculo, los doce cruces y los dos diezmadores.
   `buf2`, lo que sale de `up2`, se reescribe entero antes de leerse: fuera de
   la huella, y calculado sólo en la última muestra (con la llamada de
   process(), para que quede donde lo deja él).
   (Rendimiento B2, 9-dic-2026) CON EL MÓDULO DE WARPS (`P.w`, «Warps en
   WebAssembly» del html): el estado está en la memoria del módulo y lo de
   arriba en JavaScript no se mueve. La huella no mira `w` (no se ve) y lo
   demás está quieto; `libre` mira los mismos búferes en el módulo
   (`wasmLibre`) y `avanzar` hace lo mismo allí (`wasmAvanzar`, las mismas
   cuentas en lib.rs). */
const CAMPOS_MARPS = new Set(['zc', 'ph', 'buf2', 'w']), NIVEL = new Set(['level']), IDX = new Set(['i']), ZI = new Set(['z', 'i']);
const marpsExt = ins => { const e = ins && ins[1]; return !!(e && e.length && e[0] && e[0].length); };
PROPIAS['marps-proc'] = {
  metodo: 'process', campos: CAMPOS_MARPS, listo: () => !!(AY().wpXmod && AY().WARPS_PASOS),
  textoExtra(P) {
    const t = C => Function.prototype.toString.call(C);
    return t(P.carrier) + t(P.ampM[0].constructor) + t(P.up1[0].constructor) + t(P.dn[0].constructor) + t(P.dRet[0].constructor) + t(AY().wpXmod)
      + t(P.wasmK) + t(P.wasmLibre) + t(P.wasmAvanzar);
  },
  anidados(P) {
    const m = new Map();
    m.set(P.ampC[0], NIVEL);
    for (let c = 0; c < 2; c++) { m.set(P.ampM[c], NIVEL); m.set(P.up2[c], ZI); m.set(P.up1[c], IDX); m.set(P.dn[c], IDX); m.set(P.dRet[c], IDX); }
    return m;
  },
  libre(P, ins) {
    if (!conEntrada(ins)) return true;                 // sin entrada, process() vuelve antes: no se mueve nada
    const p = P.p, W = AY().WARPS_PASOS;
    if ((p.alg - (W - 1) / W) * W > 0) return false;   // con algo de vocoder
    if (!marpsExt(ins)) {
      const k = Math.min(Math.max(0, p.alg) * W, W - 1), i = k | 0, f = k - i;
      if (!(i === 2 || (i === 3 && f < 1e-4))) return false;   // sólo los dos anillos
    }
    if (P.w) return P.wasmLibre();                     // (B2) en el módulo
    if (P.prev !== 0) return false;
    for (let c = 0; c < 2; c++) if (!ceroLista(P.up1[c].z) || !ceroLista(P.dn[c].z) || !ceroLista(P.dRet[c].b)) return false;
    return true;
  },
  avanzar(P, n, ins) {
    if (!conEntrada(ins)) return;
    if (P.w) { P.wasmAvanzar(n, marpsExt(ins)); return; }   // (B2) en el módulo
    const p = P.p, W = AY().WARPS_PASOS, sr = WG.sampleRate, hayExt = marpsExt(ins);
    let voc = (p.alg - (W - 1) / W) * W;
    voc = voc < 0 ? 0 : voc > 1 ? 1 : voc;
    const limit = 1 - voc;
    const gM = P.ampM[0].gains(p.lvl1), gC = P.ampC[0].gains(p.lvl2);
    const base = p.freq * Math.pow(2, p.fine / 1200);
    const f = p.follow > 0.5 ? Math.max(20, Math.min(8000, P.det)) * Math.pow(2, p.fine / 1200) : base;
    const aC = P.ampC[0], u0 = P.up2[0], u1 = P.up2[1], z0 = u0.z, z1 = u1.z, L0 = z0.length, L1 = z1.length;
    let ph = P.ph, i0 = u0.i, i1 = u1.i;
    for (let k = 0; k < n; k++) {
      ph += f / sr; if (ph >= 1) ph -= 1;
      const carRaw = hayExt ? (0 + 0) * 0.25 : P.carrier(ph) * 0.5;
      const car = aC.process(carRaw, p.lvl2, limit, gC);
      P.ampM[0].process(0, p.lvl1, limit, gM); P.ampM[1].process(0, p.lvl1, limit, gM);
      if (k < n - 1) { z0[i0] = car; i0 = (i0 + 1) % L0; z1[i1] = car; i1 = (i1 + 1) % L1; }
      else {                                           // la última, entera: `buf2` queda como lo deja process()
        u0.i = i0; u1.i = i1;
        u0.process(car, P.buf2, 0); u1.process(car, P.buf2, 0);
      }
    }
    P.ph = ph;
    P.zc += n;
    const os = P.buf1.length;
    for (let c = 0; c < 2; c++) {
      P.up1[c].i = (P.up1[c].i + n) % P.up1[c].z.length;
      P.dn[c].i = (P.dn[c].i + os * n) % P.dn[c].z.length;
      P.dRet[c].i = (P.dRet[c].i + n) % P.dRet[c].b.length;
    }
  }
};

/* La huella del texto del método de cada uno (`trozo` en Raids, `process`
   en los demás, con el envoltorio de FIN Y PING: `textoMetodo`) con el que se
   escribieron las reglas (dawning.html del 3-dic-2026, ec666ac1). Si alguno
   cambia, su regla no se usa hasta que alguien la revise y ponga aquí la
   nueva (probar_dormir la dice en AVISOS). (6d: hasta la 6d, la de HarmOSC
   era la del envoltorio solo, igual para todos: no vigilaba nada. La de
   Desphas es la de después de poner a cero su residuo, 10f3aeb0; la de
   Jupiter lleva también `canal` de su MyCrush y `paso` de SolPre.) (6i: las
   de Stripe, Maxim, TapeLab y Marps, del dawning.html del 5-dic-2026,
   925bc78c, con las clases de las que copian cuentas: BQ, el motor, la etapa
   y el detector de Maxim, el sobremuestreo y su medio banda, y el
   amplificador, los conversores, el retardo y `wpXmod` de Marps.) (6s: la de
   Maxim, del 5-dic-2026 con `MxDetector.pasoE`: la muestra entra por su `e`,
   las mismas cuentas; la regla no cambia. 6t: el umbral aprendido en la
   rejilla de 128, `nT`; la regla adelanta `nT` y no duerme aprendiendo. Y
   la de Raids, con `trozo(out, n, f0, ini, cn)`: el `Desliza` por celda.
   6u: la de Jupiter, con los cruces deslizándose por celda, `cruces`.
   6-dic-2026: la de HarmOSC, con la cola que ya no se oye (`HO_COLA`: la
   voz suelta se apaga a −100 dBFS); la regla no cambia, y como las voces
   se apagan antes, duerme antes.) */
/* (6w, 6-dic-2026) CLOUDVERB: SU PROPIO REPOSO. Sin entrada, más de 0,1 s
   callado y con las dos vías vacías (`despierto` en falso: cada vía se vacía
   sola medio segundo después de callar), process() sale antes de llegar a
   nada: saca ceros y sólo cuenta `quieto`. Es una regla de ATAJO: libre,
   duerme sin mirar su estado (64.000 números, más de lo que se mira en el
   bloque), y dormido cuenta `quieto` como process(). */
PROPIAS['cloudverb-proc'] = { metodo: 'process', atajo: true, campos: new Set(['quieto']), listo: () => true,
  libre: P => P.ini === true && P.quieto > 0.1 * WG.sampleRate && !!P.V && !P.V[0].despierto && !P.V[1].despierto,
  avanzar(P, n) { P.quieto += n; } };
/* (6w) MYCRUSH: con la entrada a cero sigue moviendo el contador del
   diezmado (`cnt`) y, con dither, el generador de cada canal (`ds`, dos
   pasos de xorshift por muestra), aunque lo que sale sea cero. Libre si lo
   retenido es cero, a más de un bit y, con dither, redondeando y con el ruido
   por debajo de medio escalón (|ruido| < dth·q ≤ 0,5: el redondeo da cero
   siempre). Dormido, los dos con las cuentas de process(). Sin la entrada
   conectada, process() vuelve antes y no mueve nada. */
const myDth = p => { const nb = Math.max(1, Math.min(16, Math.round(p.bits))), q = Math.pow(2, nb - 1); return [nb, q, Math.max(0, Math.min(1, p.dither)) / Math.max(1, q)]; };
PROPIAS['mycrush-proc'] = { metodo: 'process', campos: new Set(['cnt', 'ds']), listo: () => true,
  libre(P, ins) {
    if (!(ins && ins[0] && ins[0][0])) return true;
    if (P.hold[0] !== 0 || P.hold[1] !== 0) return false;
    const [nb, q, dth] = myDth(P.p);
    if (nb < 2) return false;
    return !(dth > 0) || (!(P.p.qmode > 0.5) && dth * q <= 0.5);
  },
  avanzar(P, n, ins) {
    if (!(ins && ins[0] && ins[0][0])) return;
    const p = P.p, paso = Math.min(1, Math.max(p.srate, 20) / WG.sampleRate), dth = myDth(p)[2];
    for (let c = 0; c < 2; c++) {
      let ds = P.ds[c];
      for (let i = 0; i < n; i++) {
        P.cnt[c] += paso;
        if (P.cnt[c] >= 1) { P.cnt[c] -= 1; P.hold[c] = 0; }
        if (dth > 0) { ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0; ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0; }
      }
      P.ds[c] = ds;
    }
  } };
/* (6w) BANDITO: lee `currentFrame` en cada bloque (la resonancia y el Drive
   van por celdas de 128) y, con el transporte parado, adelanta su posición
   suelta (`libre`) aunque no haya secuencia. Libre sin secuencia, con la
   resonancia, las ganancias de las bandas y la de salida ya en su sitio, y
   el Drive apagado o quieto (sin deslizar y sin la VÁLVULA, que pide
   `sano()` en cada celda): entonces la trama no cambia nada. Dormido,
   `libre` con la cuenta de process(). */
PROPIAS['bandito-proc'] = { metodo: 'process', campos: new Set(['libre']), listo: () => true,
  libre(P) {
    const p = P.p;
    if (p.seq > 0.5 || P.paso !== -1) return false;
    if (P.rs !== Math.max(0, Math.min(1, (+p.res || 0) / 100))) return false;
    if (P.ms !== Math.pow(10, (+p.out || 0) / 20)) return false;
    for (let b = 0; b < P.g.length; b++) if (P.g[b] !== P.tg[b]) return false;
    const d = P.dr;
    if (d && d.vivo && (d.gA !== d.gT || d.w[2] > 0 || d.mod === 2)) return false;
    return true;
  },
  avanzar(P, n) { if (!P.tr) { const spbL = 60 / Math.max(20, +P.p.bpm || 120); P.libre += n / (WG.sampleRate * spbL); } } };
/* ¿Un búfer todo despreciable? (para las reglas que lo miran al ir a dormir) */
const vacio = a => { for (let i = 0; i < a.length; i++) { const x = a[i]; if (x > EPS || x < -EPS || x !== x) return false; } return true; };
/* (6-dic-2026) ELEMENTAL: su motor es WebAssembly (la huella no lo ve: no
   dormía nunca), pero tiene su propio reposo: sin puerta, sin congelar, sin
   corte y dos segundos sin oírse (`duerme`), bloque() sólo saca ceros y
   cuenta `e` y `pos`, sin llamar al motor ni leer el azar. Es una regla de
   ATAJO: así, sin notas en la cola, duerme sin mirar su estado. Dormido, las
   cuentas de gen() y bloque() en reposo y, con otra frecuencia que la del
   motor (32 kHz), las del conversor (PkdSRC sin rejilla: `w`, `r`, y los
   ceros que bloque() habría escrito en su anillo). */
function elmMudo(P, k) {
  const N = P.N;
  for (let j = 0; j < k;) { if (P.pos >= N) { P.e += N; P.pos = 0; } const m = Math.min(k - j, N - P.pos); j += m; P.pos += m; }
}
PROPIAS['elemental-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => !!AY().PkdSRC,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque') + textoMetodo(P.constructor, 'gen') + Function.prototype.toString.call(AY().PkdSRC); },
  libre(P) {
    if (!P.duerme || P.corte || P.q.length || P.f0 < 0 || +P.p.frz > 0.5) return false;
    for (let i = 0; i < P.v.length; i++) if (P.v[i].gate) return false;
    const S = P.src; return !S || !S.celda;
  },
  avanzar(P, n) {
    const S = P.src;
    if (!S) { elmMudo(P, n); return; }
    const hasta = Math.ceil(S.r + n * S.paso) + S.half + 2, M = S.M;
    while (S.w < hasta) {
      const k = Math.min(S.tL.length, (hasta - S.w + 3) & ~3);
      elmMudo(P, k);
      for (let i = 0; i < k; i++) { const q = (S.w + i) & M; S.aL[q] = 0; S.aR[q] = 0; }
      S.w += k;
    }
    for (let j = 0; j < n; j++) S.r += S.paso;
    if (S.w > 1e9) { const k = Math.floor(S.r / S.N) * S.N; S.r -= k; S.w -= k; }
  } };
/* (6-dic-2026) EQLIN: con la entrada a cero sólo se mueven la posición de
   su anillo (`rp`) y la de su historia de espectros (`cab`), y eso la huella
   ya lo deja con todo vacío. Pero lee `currentFrame` en cada bloque (si el
   bloque cae en su celda: el camino de siempre o el de las colas), así que
   no dormía. Con su regla lo que lee no cuenta: la cuenta da lo mismo
   despierto que dormido, y con las colas no lee. Sus núcleos (`A`, `Bn`,
   `pend`: el filtro en espectros, lleno) sólo cambian con un mensaje, y con
   ellos llenos la huella no dejaba moverse a `rp`: no los mira. Con las
   colas (bloques que no son de su celda, la app a 64) adelanta dónde va en
   ellas (`fifo.j`), que dice dónde caen las celdas: lo demás, con todo a
   cero, da igual dónde esté. Libre sin un cambio de núcleo a medias (`fa`:
   con las colas cambia una vez cada dos bloques de 64, y dos miradas
   seguidas podían caer entre medias). */
PROPIAS['eqlibrum-proc'] = { metodo: 'process', campos: new Set(['A', 'Bn', 'pend']), listo: () => true,
  libre(P) {
    if (!(P.fa >= 1) || P.pend) return false;
    if (!P.fifo) return true;
    /* Con las colas, un bloque de 64 sin celda no mueve `rp`, y entonces la
       huella no pide los anillos vacíos: se miran aquí (con las colas no lee
       el tiempo, así que esto sólo corre al ir a dormir). */
    const C = P.colas;
    return vacio(P.rl) && vacio(P.rr) && vacio(P.fm) && vacio(P.fs) && vacio(P.ant[0]) && vacio(P.ant[1]) && vacio(C.eL) && vacio(C.eR) && vacio(C.sL) && vacio(C.sR);
  },
  avanzar(P, n) {
    const B = P.colas.eL.length, F = P.fifo;
    let k;
    if (F) { const j = F.j + n; k = Math.floor(j / B); F.j = j % B; } else k = n / B;
    for (let i = 0; i < k; i++) { P.rp = (P.rp + B) & P.rm; P.cab = (P.cab + 1) % P.P; }
  } };
/* (6-dic-2026) FOURMS: sin voces, sin notas en la cola y sin el fundido del
   pánico, cada celda de 128 decide quedarse callada (`dormida`) y trozo()
   sólo pone ceros (y desliza el corte, si se movía: eso lo ve la huella).
   Pero process() lee `currentFrame` en cada bloque (para las celdas), así
   que no dormía. Con su regla lo que lee no cuenta. No adelanta nada: sus
   LFO no corren mientras calla. */
PROPIAS['fourms-proc'] = { metodo: 'process', campos: new Set(), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'trozo'); },
  libre: P => P.dormida === true && !P.q.length && !P.kill,
  avanzar() { } };
/* (6-dic-2026) MODULOR: sus LFO son globales y corren sin notas (cada
   MDL_CTRL muestras: la fase `lph`, el S&H `lsh` con Math.random, lo que
   mandan `mg` y lo del tramo anterior `mgA`, y la cuenta `cnt`), y lee
   `currentFrame` (procCeldas). Libre sin voces, sin notas en la cola, con
   los mandos del efecto ya en su sitio (lo comprueba la huella) y sin
   fundido de tabla. Dormido, los LFO con las cuentas de trozo(): el mismo
   paso, el mismo azar en el mismo orden, y LFO → LFO con lo del tramo
   anterior. */
PROPIAS['modulor-proc'] = { metodo: 'process', campos: new Set(['lph', 'lsh', 'mg', 'mgA', 'cnt']), listo: () => !!(AY().MDL && AY().RD_DIV),
  textoExtra(P) { return textoMetodo(P.constructor, 'trozo') + textoMetodo(P.constructor, 'forma'); },
  libre(P) {
    if (P.q.length || P.sxa === undefined || P.xtbF > 0) return false;
    for (let i = 0; i < P.v.length; i++) if (P.v[i].on) return false;
    return true;
  },
  avanzar(P, n) {
    const p = P.p, A = AY(), Mo = A.MDL, RD = A.RD_DIV, M = WG.Math || Math;
    const dt = 1 / WG.sampleRate, cdt = Mo.CTRL * dt, bpm = p.bpm > 0 ? p.bpm : 120;
    for (let i = 0; i < n; i++) {
      if (--P.cnt > 0) continue;
      P.cnt = Mo.CTRL;
      P.mgA.set(P.mg); P.mg.fill(0);
      for (let li = 1; li <= Mo.N; li++) {
        if (!(p['l' + li + 'on'] > 0.5)) continue;
        const sync = p['l' + li + 'sy'] > 0.5;
        const mR = P.mgA[Mo.LR + li - 1];
        const base = sync ? bpm / 60 / Math.max(1e-6, RD[Math.round(p['l' + li + 'dv'])] || 1) : p['l' + li + 'r'];
        const hz = mR ? base * Math.pow(2, mR * 4) : base;
        let ph = P.lph[li - 1] + hz * cdt;
        if (ph >= 1) { ph -= Math.floor(ph); P.lsh[li - 1] = M.random() * 2 - 1; }
        P.lph[li - 1] = ph;
        const dst = Math.round(p['l' + li + 'dst']);
        if (!dst) continue;
        const mA = P.mgA[Mo.LAMT + li - 1];
        P.mg[dst] += P.forma(ph, p['l' + li + 'w'], li - 1) * Math.max(-2, Math.min(2, p['l' + li + 'amt'] / 100 + mA));
      }
    }
  } };
/* (6-dic-2026) CHOMPWAND: con la entrada a cero su cadena (ChFx) sigue
   moviendo el WARBLE —su azar (`r`, un LCG, una a tres veces por muestra),
   el retardo hacia el que va (`lend`, `coef`, `l`) y su anillo (`wp`)— y la
   REVERB de Rings —las fases de sus dos LFO (`ph`) y la posición del anillo
   (`wp`), de la que depende cuándo se mueven las fases—. Lo demás se queda
   quieto o cae por debajo de lo despreciable, y eso lo ve la huella; como
   `dwp` (el anillo del retardo, en la raíz) se mueve en cada bloque, la
   huella sólo deja dormir con todos sus búferes vacíos. Dormido, el warble
   y la reverb con las cuentas de ChWarble.paso() y ChRev.paso(). */
const CH_WB = new Set(['r', 'lend', 'coef', 'l', 'wp']), CH_RV = new Set(['ph', 'wp']);
PROPIAS['chompwand-proc'] = { metodo: 'process', campos: new Set(), listo: () => true,
  textoExtra(P) { const F = P.fx; return Function.prototype.toString.call(F.constructor) + Function.prototype.toString.call(F.wb.constructor) + Function.prototype.toString.call(F.rv.constructor); },
  anidados(P) { const m = new Map(); m.set(P.fx.wb, CH_WB); m.set(P.fx.rv, CH_RV); return m; },
  libre: P => P.listo === true,
  avanzar(P, n) {
    const fr = Math.fround, wb = P.fx.wb, rv = P.fx.rv, DV = 4.656612873077392578125e-10, ONE = fr(2.082725e-5);
    const umbral = fr(ONE * wb.frecC);
    for (let i = 0; i < n; i++) {
      if (fr(fr(wb.azar()) * DV) < umbral) {
        wb.lend = fr(100 + fr(fr(fr(wb.azar()) * DV) * 880));
        wb.coef = fr(fr(fr(wb.azar()) * DV) * 0.0001);
      }
      wb.l = fr(wb.l + fr(wb.coef * fr(wb.lend - wb.l)));
      wb.wp = (wb.wp + 1023) & 1023;
    }
    const ph = rv.ph, fq = rv.fq;
    for (let i = 0; i < n; i++) {
      if (--rv.wp < 0) rv.wp += 32768;
      if ((rv.wp & 31) === 0) for (let k = 0; k < 2; k++) { const q = fr(ph[k] + fq[k]); ph[k] = q >= 1 ? fr(q - 1) : q; }
      let q = fr(ph[1] + fq[1]); ph[1] = q >= 1 ? fr(q - 1) : q;
      q = fr(ph[0] + fq[0]); ph[0] = q >= 1 ? fr(q - 1) : q;
    }
  } };
/* (6-dic-2026) VARIPITCH en SOLA (su modo de fábrica): con la entrada a
   cero sus dos SOLA siguen abriendo granos y moviendo sus cabezales (`rp`
   avanza la razón en cada muestra, `edad`, `G`, `vivo`, `prox`, `turno`, y
   el empalme que comparten, `E.empalme`), y eso no es una posición entera:
   no dormía. Libre en SOLA, sin cambio de modo a medias, después de la
   primera vez y con los anillos que lee vacíos (la entrada, la seca y lo
   que vuelve: la huella no lo puede saber, porque la cuenta `vT` no la
   mira; esto se mira sólo al ir a dormir, porque no lee el tiempo). Dormido,
   `vT` y los dos SOLA con las cuentas de VpSola.paso(), sin leer: el grano
   nuevo con su propio `nuevo()` (con la mezcla a cero no busca el empalme). */
const VP_SOLA = new Set(['rp', 'edad', 'G', 'vivo', 'prox', 'turno']), VP_E = new Set(['empalme']);
PROPIAS['varipitch-proc'] = { metodo: 'process', campos: new Set(['vT']), listo: () => true,
  textoExtra(P) { return Function.prototype.toString.call(P.sola[0].constructor); },
  anidados(P) { const m = new Map(); m.set(P.sola[0], VP_SOLA); m.set(P.sola[1], VP_SOLA); m.set(P.E, VP_E); return m; },
  libre: P => P.vozIni === true && P.mA === 1 && P.mB < 0 && vacio(P.E.L) && vacio(P.E.R) && vacio(P.E.M) && vacio(P.sL) && vacio(P.sR) && vacio(P.fbL) && vacio(P.fbR),
  avanzar(P, n) {
    const r0 = P.rv[0], r1 = P.rv[1];
    for (let i = 0; i < n; i++) {
      const t = ++P.vT;
      for (let ch = 0; ch < 2; ch++) {
        const S = P.sola[ch], r = ch ? r1 : r0;
        if (S.prox <= 0) { const G = S.nuevo(S.turno, t, r); S.turno ^= 1; S.prox = G / 2; }
        S.prox--;
        for (let c = 0; c < 2; c++) {
          if (!S.vivo[c]) continue;
          if (S.edad[c] / S.G[c] >= 1) { S.vivo[c] = 0; continue; }
          let p = S.rp[c]; if (p > t - 1) p = t - 1;
          S.rp[c] = p + r; S.edad[c]++;
        }
      }
    }
  } };
/* (8-dic-2026) GLITCHELER: su búfer (60 s por canal, 5,7 M) no se mira ni en
   el hueco, y en silencio su reloj sigue: las ranuras, los trozos, los
   cabezales, el visor. Es una regla de ATAJO: libre cuando lo que sale es
   seguro cero y lo seguirá siendo mientras no entre nada:
     · sin CONGELAR (ni pedido ni puesto) y sin CORROMPER (la cantidad y su
       mando a cero: `corromper` vuelve antes y no mueve nada);
     · todo lo que pueden leer sus cabezales está escrito DESPUÉS de lo
       último que no era cero (`wNz`): los que suenan (el de ahora y el del
       fundido, por canal) leen de su `S` en adelante, y los que vengan leen,
       sin ROMPER, desde el trozo de antes del principio de la ranura (`wS −
       l`) o desde una ranura entera (de dos TIEMPOS, lo más que dura con el
       jitter) antes de lo escrito. Con ROMPER en MACRO saltan a cualquier
       sitio del búfer: entonces todo lo que vale (`lleno`) tiene que ser ya
       silencio (60 s después).
   Dormido, `avanzar` hace lo de process() sin el audio: las celdas de 128,
   el reloj, las ranuras y los trozos (con los mismos métodos), los ceros al
   anillo, los cabezales y el fundido, el panorama que se desliza y el visor,
   que sigue mandando lo mismo que mandaría (por eso `conMensajes`). La
   lectura sólo en la última muestra, para dejar `o2` como process(). */
function glPos(P, f, sr) { return P.tr ? P.tr.b + (f / sr - P.tr.ct) / P.tr.spb : P.posI; }
PROPIAS['glitch-proc'] = { metodo: 'process', atajo: true, conMensajes: true, campos: new Set(), listo: () => true,
  textoExtra(P) { const C = P.constructor; return ['celda128', 'nuevaRanura', 'decidir', 'cabezal', 'callar', 'mudar', 'leer', 'avanzar', 'panDe', 'spb', 'cuantizado', 'semilla', 'inicio', 'congelar', 'div', 'U', 'corromper'].map(m => textoMetodo(C, m)).join(''); },
  libre(P) {
    const p = P.p;
    if (P.cong || +p.frz > 0.5 || P.ca !== 0 || Math.max(-1, Math.min(1, (+p.corA || 0) / 100)) !== 0) return false;
    if (typeof P.wNz !== 'number') return false;
    const z = P.wNz + 1;
    for (let c = 0; c < 2; c++) for (const j of [P.cur[c], P.prev[c]]) { const h = P.cab[c][j]; if (!h.vivo && !h.mudo && h.S < z) return false; }
    const macro = !(p.modo > 0.5), brk = Math.max(0, Math.min(1, p.brk / 100));
    if (macro && brk > 0) return z <= P.w - P.lleno;
    const Lmax = 2 * P.div() * P.spb() * WG.sampleRate;
    return z <= P.wS - P.l && z <= P.w - Lmax - 1;
  },
  avanzar(P, n, ins) {
    const sr = WG.sampleRate, f0 = WG.currentFrame, NB = P.NB, B0 = P.buf[0], B1 = P.buf[1];
    const inp = ins && ins[0], e0 = inp && inp.length ? inp[0] : null, e1 = inp && inp.length > 1 ? inp[1] : e0;
    const sps = P.spb() * sr;
    for (let i = 0; i < n; i++) {
      if ((f0 + i) % 128 === 0) P.celda128();
      const x0 = e0 ? e0[i] : 0, x1 = e1 ? e1[i] : x0;
      const pos = glPos(P, f0 + i, sr);
      if (!P.tr) P.posI += 1 / sps;
      if (pos >= P.a1 || pos < P.a0) P.nuevaRanura(pos);
      const d = P.t - P.t0;
      const k = Math.max(0, Math.min(P.N - 1, Math.floor(d / P.l)));
      if (k !== P.k) {
        P.k = k;
        for (let c = 0; c < 2; c++) { P.jH[c] = 0; P.callado[c] = false; P.cabezal(c, P.decidir(k, c), false); }
        P.jP = 0; P.panT = P.panDe(k, 0);
      } else {
        const dk = d - k * P.l;
        for (let c = 0; c < 2; c++) {
          const z = P.pz[c];
          if (P.callado[c]) continue;
          if (z.golpes > 1) {
            const j = Math.floor(dk / (P.l / z.golpes));
            if (j !== P.jH[c] && j < z.golpes) { P.jH[c] = j; P.cabezal(c, z, true); }
          }
          if (z.sil > 0 && dk >= (1 - z.sil) * P.l) { P.callar(c); P.callado[c] = true; }
        }
        const jP = P.pz[0].golpes > 1 ? P.jH[0] : P.jH[1];
        if (jP !== P.jP) { P.jP = jP; P.panT = P.panDe(k, jP); }
      }
      if (!P.cong) {
        const iw = P.w % NB; B0[iw] = x0; B1[iw] = x1; P.w++; if (P.lleno < NB - 4) P.lleno++;
        if (x0 < P.pkMin) P.pkMin = x0; if (x0 > P.pkMax) P.pkMax = x0;
      }
      const ult = i === n - 1;
      for (let c = 0; c < 2; c++) {
        const C = P.cab[c], h = C[P.cur[c]];
        let y = ult ? P.leer(h, c, c ? x1 : x0) : 0;
        if (c === 0) P.rd = h.vivo ? P.w : (h.mudo ? -1 : h.S + (h.rev && h.len > 0 ? h.len - 1 - (h.fase % h.len) : (h.len > 0 ? h.fase % h.len : h.fase)));
        if (P.xf[c] > 0) {
          const hp = C[P.prev[c]];
          if (ult) { const g = P.xf[c] / P.xfN[c]; y = y * (1 - g) + P.leer(hp, c, c ? x1 : x0) * g; }
          P.avanzar(hp); P.xf[c]--;
        }
        P.avanzar(h);
        if (ult) P.o2[c] = y;
      }
      P.t++;
      if (P.pan !== P.panT) { P.pan += (P.panT - P.pan) * P.kPan; if (Math.abs(P.pan - P.panT) < 1e-6) P.pan = P.panT; }
      if (ult && P.pan !== 0) {
        const o = P.o2, M = (o[0] + o[1]) * 0.5, S = (o[0] - o[1]) * 0.5, x = (P.pan + 1) * Math.PI / 4;
        o[0] = M * Math.cos(x) * Math.SQRT2 + S; o[1] = M * Math.sin(x) * Math.SQRT2 - S;
      }
      if (++P.pkH === 512) {
        const v = P.vis, j = P.vN ? 14 : 12;
        v[j] = P.pkMin > P.pkMax ? 0 : P.pkMin; v[j + 1] = P.pkMin > P.pkMax ? 0 : P.pkMax;
        P.pkMin = 1; P.pkMax = -1; P.pkH = 0;
        if (++P.vN === 2) {
          P.vN = 0;
          v[0] = P.w; v[1] = P.rd; v[2] = P.wS; v[3] = P.L; v[4] = P.N; v[5] = P.k;
          v[6] = P.glitch ? 1 : 0; v[7] = P.cong ? 1 : 0; v[8] = P.fz; v[9] = P.Lf; v[10] = P.lleno; v[11] = sr;
          P.port.postMessage(v);
        }
      }
    }
  } };
/* (Rendimiento B2, 9-dic-2026) Raids con el módulo de Warps (`wx`, «Warps
   en WebAssembly» del html): la huella no lo mira (no se ve). Sin voces, que
   es cuando duerme, nadie lo toca: el cruce corre dentro de cada voz y el de
   la mezcla sólo con alguna sonando. */
PROPIAS['raids-proc'].campos = new Set([...CAMPOS_LFO, 'wx']);
/* (12-dic-2026) BISHOP: su motor es WebAssembly (la huella no lo ve), con su
   propio reposo: sin voces vivas, sin notas en la cola y un segundo sin
   oírse (`duerme`), bloque() sólo cuenta `e` y `pos` y no llama al motor. Es
   una regla de ATAJO: dormido, sólo esas cuentas. Un patch a medias
   (`sucio`), una ranura de la matriz quitada sin aplicar (`mtxSucio`), un
   corte o una nota en la cola lo despiertan. La matriz no corre dormido: sus
   LFOs se paran con las voces, y sin voces no mueven nada. */
function bshMudo(P, k) {
  const N = P.N;
  for (let j = 0; j < k;) { if (P.pos >= N) { P.e += N; P.pos = 0; } const m = Math.min(k - j, N - P.pos); j += m; P.pos += m; }
}
PROPIAS['bishop-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.mtxSucio && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { bshMudo(P, n); } };
/* (12-dic-2026) OBI: su motor es WebAssembly (la huella no lo ve), con su
   propio reposo: sin voces vivas, sin notas en la cola y un segundo sin
   oírse (`duerme`), bloque() sólo cuenta `e` y `pos` y no llama al motor. Es
   una regla de ATAJO: dormido, sólo esas cuentas. Un cambio del patch a
   medias (`sucio`), un tempo por poner, una ranura de la matriz quitada sin
   aplicar (`mtxSucio`), un corte o una nota en la cola lo despiertan. */
PROPIAS['obi-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.tempoSucio && !P.mtxSucio && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { bshMudo(P, n); } };
/* (23-dic-2026) MORTY: WebAssembly con su propio reposo, como el de Obi: sin
   voces vivas, sin notas en la cola y un segundo sin oírse (`duerme`),
   bloque() sólo cuenta `e` y `pos`. Regla de ATAJO: dormido, sólo esas
   cuentas. Un sonido a medias (`sucio`), un tempo por poner, un corte o una
   nota en la cola lo despiertan. */
PROPIAS['morty-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.tempoSucio && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { bshMudo(P, n); } };
/* (12-dic-2026) CHORAIL: su propio reposo, como el de Bishop: sin voces
   vivas, sin notas en la cola y un segundo sin oírse (`duerme`), bloque() sólo
   cuenta `e` y `pos`, sin leer el azar (el suyo, xorshift) ni el tiempo. Es una
   regla de ATAJO: dormido, sólo esas cuentas. Un corte o una nota en la cola
   lo despiertan. */
function crMudo(P, k) {
  const N = P.N;
  for (let j = 0; j < k;) { if (P.pos >= N) { P.e += N; P.pos = 0; } const m = Math.min(k - j, N - P.pos); j += m; P.pos += m; }
}
PROPIAS['choirucca-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { crMudo(P, n); } };
/* (12-dic-2026) RETROCHIPS: su motor es WebAssembly (la huella no lo ve), con
   su propio reposo: sin voces vivas, sin ecos en cola, sin notas en la cola y
   un segundo sin oírse (`duerme`), bloque() sólo cuenta `e` y `pos` y no llama
   al motor. Es una regla de ATAJO, como la de Bishop. Un estado a medias
   (`sucio`), un corte o una nota en la cola lo despiertan. Dormido, sus LFO
   se paran (12-dic-2026, la matriz): bloque() no los mueve. */
function rtcMudo(P, k) {
  const N = P.N;
  for (let j = 0; j < k;) { if (P.pos >= N) { P.e += N; P.pos = 0; } const m = Math.min(k - j, N - P.pos); j += m; P.pos += m; }
}
PROPIAS['retrochips-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.q.length && P.f0 >= 0 && P.g === P.gObj && P.m0 === P.mg; },
  avanzar(P, n) { rtcMudo(P, n); } };
/* (12-dic-2026) CZ-TOP: en JavaScript, pero su reloj de notas (`e`) avanza
   en cada bloque y la huella no lo deja quieto. Su reposo: sin voces vivas
   (el último bloque ya salió a cero), sin notas en la cola, sin tono a
   medias (`sucio`) ni corte, sin ranuras en la matriz (sus LFO siguen
   corriendo y con el azar) y con la ganancia ya en su sitio: bloque() sólo
   cuenta `e` y `pos` (de tramos de `b.length`, 16 muestras). Es una regla
   de ATAJO. */
function cztMudo(P, k) {
  const N = P.b.length;
  for (let j = 0; j < k;) { if (P.pos >= N) { P.e += N; P.pos = 0; } const m = Math.min(k - j, N - P.pos); j += m; P.pos += m; }
}
PROPIAS['cztop-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return !P.vivas && !P.hayRutas && !P.corte && !P.sucio && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { cztMudo(P, n); } };
/* (12-dic-2026) OKTOWALLET: su propio reposo. Sin voces, sin nada en la cola,
   sin tablas por hacer y un segundo sin oírse (`duerme`), process() sólo
   pone ceros y no toca nada: ni el motor, ni sus LFO, ni un contador. Es una
   regla de ATAJO sin campos: dormido, no hay nada que adelantar. Una nota,
   un mando que rehace tablas, un corte o una rampa de volumen lo despiertan. */
PROPIAS['oktowallet-proc'] = { metodo: 'process', atajo: true, campos: new Set(), listo: () => true,
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.trab && !P.q.length && P.vol0 === P.vol; },
  avanzar() { } };
/* (12-dic-2026) BORG: su motor es WebAssembly (la huella no lo ve), con su
   propio reposo: sin teclas, sin notas en la cola y un segundo sin oírse
   (`duerme`), bloque() sólo cuenta `e` y `pos` y no llama al motor. Es una
   regla de ATAJO: dormido, sólo esas cuentas. Un mando por poner (`sucio`),
   una clave de construcción por poner, una ranura de la matriz por rehacer, un corte o una nota en la cola lo
   despiertan. */
PROPIAS['borg-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.sucio && !P.mtxSucio && !P.cfgNueva.size && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { bshMudo(P, n); } };
/* (12-dic-2026) PADSONIQ: sus tablas son más de lo que mira la huella (MAXE),
   así que lleva su propio reposo: sin voces y sin nada en la cola
   (`duerme`), bloque() sólo cuenta `e` y `pos` y sale cero. Es una regla de
   ATAJO: dormido, sólo esas cuentas. Una nota o unas tablas nuevas lo
   despiertan, y un corte o un nivel que se mueve no lo dejan dormir. */
PROPIAS['padsoniq-proc'] = { metodo: 'process', atajo: true, campos: new Set(['e', 'pos']), listo: () => true,
  textoExtra(P) { return textoMetodo(P.constructor, 'bloque'); },
  libre(P) { return P.duerme && !P.corte && !P.q.length && P.f0 >= 0 && P.g === P.gObj; },
  avanzar(P, n) { bshMudo(P, n); } };
/* (26-dic-2026) EL ECO DE DALAI: sus líneas (4 s) son más de lo que mira la
   huella, así que lleva su propio reposo (`duerme`): sin entrada y con las
   líneas ya limpias, process() no toca nada salvo poner `g` en su sitio. Un
   mando es un mensaje, y despierta. */
PROPIAS['eco-proc'] = { metodo: 'process', atajo: true, campos: new Set(), listo: () => true,
  libre(P) { return P.duerme && P.g === (P.p.pp > 0.5 ? 1 : 0); },
  avanzar() { } };
const FIRMAS = { 'raids-proc': 1662207852, 'harmosc-proc': 3089328026, 'comp-proc': 3470615622, 'desphas-proc': 2380594626, 'jupiter-proc': 2017740441,
  'strip-proc': 3820914880, 'maxim-proc': 3156322774, 'tapelab-proc': 966656666, 'marps-proc': 2664788830,
  'cloudverb-proc': 1621294531, 'mycrush-proc': 912479465, 'bandito-proc': 3803805737,
  'elemental-proc': 316434153, 'eqlibrum-proc': 61989008, 'fourms-proc': 292315053, 'modulor-proc': 2649092459, 'chompwand-proc': 2388170024,
  'varipitch-proc': 3298243120, 'glitch-proc': 954348015, 'bishop-proc': 628462914, 'obi-proc': 2062191074, 'choirucca-proc': 3481355353, 'retrochips-proc': 2048370495, 'cztop-proc': 511611422, 'oktowallet-proc': 731482756, 'borg-proc': 224492137, 'padsoniq-proc': 1337759821, 'morty-proc': 2871154090, 'eco-proc': 2400255157 };
const COMPROBADAS = new WeakMap();
/* El texto de un método por toda la cadena de prototipos: WORKLET_SRC
   registra cada procesador envuelto (`ConFin`, banner FIN Y PING), y su
   `process` es el del envoltorio, igual para todos; el del procesador está
   debajo. La firma lleva los dos: si cambia cualquiera, la regla no vale. */
function textoMetodo(C, m) {
  let t = '';
  for (let pr = C.prototype; pr && pr !== Object.prototype; pr = Object.getPrototypeOf(pr))
    if (Object.prototype.hasOwnProperty.call(pr, m) && typeof pr[m] === 'function') t += pr[m].toString() + '\n';
  return t;
}
function reglaPara(nombre, P) {
  const R = PROPIAS[nombre];
  if (!R || !WG) return null;
  const C = P && P.constructor;
  if (!C || !C.prototype || typeof C.prototype[R.metodo] !== 'function') return null;
  let ok = COMPROBADAS.get(C);
  if (ok === undefined) {
    /* (6i) `textoExtra` mira piezas del procesador (`P.hpF`, `P.sobre`…): con
       un código de otra época puede no tenerlas y fallar. Eso es que el código
       ha cambiado: firma distinta, sin regla, sin tirar la construcción. */
    let extra = '';
    try { extra = R.textoExtra ? R.textoExtra(P) : ''; } catch (e) { extra = '\u0000 textoExtra falla'; }
    const f = fnv(textoMetodo(C, R.metodo) + extra);
    ok = f === FIRMAS[nombre] && R.listo();
    if (!ok) AVISOS.push(nombre + ': ' + (f !== FIRMAS[nombre] ? 'su código ha cambiado (firma ' + f + '), no duerme' : 'falta la ayuda del ámbito'));
    COMPROBADAS.set(C, ok);
  }
  return ok ? R : null;
}

/* EL SUEÑO de un procesador. Quien lo llama (el nodo Worklet del grafo, o la
   prueba) hace en cada bloque:
       const q = S.quieto(ins, parametrosQuietos, hayMensaje);
       if (S.saltar(q, n)) → salidas a cero, sin llamar a process();
       si no: S.antes(q) (pone a cero LEE y dice si apuntar lo que mande),
              process(), S.tras(q, outs, mandados). */
class Sueno {
  constructor(p, nombre, maxe) {
    this.p = p; this.nombre = nombre;
    this.no = NUNCA.has(nombre);
    this.dormido = false; this.q = 0; this.espera = PRIMERA; this.fallos = 0; this.apuntada = false; this.mA = '';
    this.H = new Huella(maxe);
    this.mira = false;          // ¿este bloque se mira? (apuntar lo que mande)
    this.n = 0; this.nd = 0;    // bloques, y de ellos dormidos
    this.veces = 0;             // cuántas veces se ha dormido
    this.pausa = 0;             // bloques sin mirarlo (el que lee el tiempo o el azar descansa)
    this.pasadas = 0; this.msPasadas = 0;   // huellas hechas y lo que han costado (para medir)
    this.ins = null;
    this.R = this.no ? null : reglaPara(nombre, p);   // (fase 6b) su regla propia, si la tiene
    if (this.R) { this.H.excluir = this.R.campos; if (this.R.anidados) this.H.exAnid = this.R.anidados(p); }
    /* (6d) Con una regla `constante`: duerme también con la salida constante
       (no cero) y la misma en los dos bloques mirados; dormido, la saca. */
    this.salida = null; this.cteA = null; this.cteB = null; this.forma = null;
    this.motivo = '';               // (6d) por qué no se ha dormido la última vez (para medir: no aloja si no falla)
    this.cambiosMsg = 0;            // (6d) intentos seguidos que sólo han fallado por los mensajes
    /* (6w) MIRAR EN EL HUECO. En tiempo real, un estado de más de `maxe`
       (las reverbs, Varipitch, EQRes) no se mira en el bloque: si quien crea
       el sueño da una cola (`cola`, el grafo), la mirada se apunta ahí al
       acabar el bloque y la hace el hilo en el hueco que le queda antes del
       siguiente (`hueco()`), donde el estado no se mueve. Si el hueco no
       llega antes del bloque siguiente de este procesador, la mirada se
       pierde (`pend` a 0 en `saltar`) y se vuelve a empezar. */
    this.cola = null; this.maxHueco = 1 << 22; this.dif = false; this.pend = 0; this.mP = ''; this.nodo = null; this.tardes = 0; this.enCola = false;
  }
  /* ¿Es un bloque quieto? Entradas a cero, sin mensaje y los parámetros
     constantes y los del bloque anterior (`pq`: lo mira quien llama, en la
     misma vuelta en que prepara los parámetros: recorrerlos aquí otra vez,
     en cada bloque de cada procesador, sobraba). */
  quieto(ins, pq, mensaje, mudos) {
    this.ins = ins;                 // (6d) las entradas de este bloque, para la regla propia (¿conectadas?)
    return !this.no && pq && !mensaje && (mudos || ceros(ins));   // (6c) `mudos`: el grafo ya sabe que las entradas callan
  }
  /* Dormido y quieto: este bloque no se calcula. */
  saltar(q, n, outs) {
    this.n++;
    if (this.pend) { this.pend = 0; this.apuntada = false; }    // (6w) la mirada del hueco no llegó a tiempo
    if (!this.dormido) return false;
    if (q && (this.salida === null || mismaForma(this.forma, outs))) { this.nd++; if (this.R) this.R.avanzar(this.p, n || 128, this.ins); return true; }
    this.dormido = false; this.q = 0; this.apuntada = false; this.salida = null;
    return false;
  }
  /* (6d) Dormido con la salida constante: la pone (después de saltar). */
  rellenar(outs) {
    const v = this.salida; let k = 0;
    for (let o = 0; o < outs.length; o++) { const cs = outs[o]; for (let c = 0; c < cs.length; c++) { const x = v[k++]; if (x !== 0) cs[c].fill(x); } }
  }
  antes(q) {
    LEE.t = 0; LEE.r = 0;
    if (this.pausa > 0) { this.pausa--; this.mira = false; return false; }
    this.mira = q && this.q + 1 >= this.espera;
    return this.mira;
  }
  soltar() { }
  /* Después de calcular el bloque. La espera entre miradas crece con cada
     vez que no llega a dormir (16, 32… 1.024 bloques quietos) y no se olvida
     al despertar: lo que no duerme nunca (un LFO que corre) casi no se mira. */
  tras(q, outs, mandados) {
    if (this.pausa > 0) { this.q = 0; this.apuntada = false; return; }
    /* (fase 6b) con su regla, sin nada que sonar, lo que lee no cuenta */
    const lee = (LEE.t || LEE.r) && !(q && this.R && this.R.libre(this.p, this.ins));
    const cero = ceros(outs);
    /* (6d) salida constante (no cero), sólo con una regla que lo diga */
    let cte = false;
    if (!cero && q && !lee && this.R && this.R.constante) {
      if (this.cteB === null) { this.cteA = new Float64Array(64); this.cteB = new Float64Array(64); this.forma = new Int32Array(17); }
      cte = constantes(outs, this.cteB);
    }
    if (!q || lee || !(cero || cte)) {
      if (q) this.motivo = lee ? 'lee' : 'sale';
      if (q && lee && !this.R) { this.fallos = 7; this.espera = TOPE; this.pausa = 4096; }   // mira el tiempo o el azar: descansa ~10 s
      /* (con su regla no descansa: lee porque aún suena, y al callar queda libre) */
      this.q = 0; this.apuntada = false;
      return;
    }
    this.q++;
    if (!this.mira) return;
    /* (6w) UNA REGLA DE ATAJO (`atajo`): el procesador tiene su propio
       reposo (CloudVerb sin entrada ni cola sale antes de calcular nada), y
       la regla sabe que en él process() sólo saca ceros y mueve lo que
       adelanta `avanzar`. Libre, duerme sin mirar su estado. */
    if (this.R && this.R.atajo) {
      this.pasadas++;
      if (mandados && mandados.length && !this.R.conMensajes) { this.motivo = 'mensajes'; this.q = 0; return; }   // (8-dic) Glitcheler: su visor manda igual dormido
      if (!this.R.libre(this.p, this.ins)) { this.motivo = 'no libre'; this.q = 0; return; }
      this.dormido = true; this.veces++; this.fallos = 0; this.espera = PRIMERA; this.salida = null;
      return;
    }
    const m = texto(mandados);
    /* (6w) Un estado grande, en el hueco (con la salida a cero: la constante, no). */
    if (this.dif) {
      if (!cero) { this.motivo = 'sale'; this.q = 0; this.apuntada = false; return; }
      this.pend = this.apuntada ? 2 : 1; this.mP = m; if (!this.enCola) { this.enCola = true; this.cola.push(this); }
      return;
    }
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.pasadas++;
    if (!this.apuntada) {
      const ok = this.H.pasar(this.p, false);
      if (t0) this.msPasadas += performance.now() - t0;
      if (!ok && this.H.grande && !this.H.wasm && this.cola && cero) {     // (6w) demasiado grande para el bloque: al hueco
        this.dif = true; this.H.max = this.maxHueco; this.pend = 1; this.mP = m; if (!this.enCola) { this.enCola = true; this.cola.push(this); }
        return;
      }
      if (!ok) { this.no = true; return; }          // WebAssembly (no se ve) o demasiado grande (MAXE)
      this.apuntada = true; this.mA = m;
      if (this.cteA !== null) { if (cte) this.cteA.set(this.cteB); else this.cteA.fill(0); }   // (6d) lo que salía (cero o constante)
      return;
    }
    this.apuntada = false;
    let igual = m === this.mA && this.H.pasar(this.p, true);
    if (igual && this.cteA !== null) { if (!cte) this.cteB.fill(0); for (let i = 0; i < 64; i++) if (!Object.is(this.cteA[i], this.cteB[i])) { igual = false; break; } }
    if (t0) this.msPasadas += performance.now() - t0;
    this.decidir(igual, m, cte, outs);
  }
  /* Lo que sigue a comparar las dos miradas (en el bloque o en el hueco). */
  decidir(igual, m, cte, outs) {
    if (igual && PRUEBA === 'h') { this.q = 0; this.espera = PRIMERA; return; }   // (para medir: se mira pero no se duerme)
    if (!igual) this.motivo = m !== this.mA ? 'mensajes' : this.H.falla === null ? 'salida' : 'estado ' + this.H.raizC + ' · ' + String(this.H.falla);
    /* (6d) Si sólo han cambiado los mensajes (uno de los dos bloques mandó
       algo y el otro no: un medidor que manda cada 8 bloques), no cuenta como
       un intento fallido: se vuelve a mirar en el bloque siguiente. */
    if (!igual && m !== this.mA && this.cambiosMsg < 8) { this.cambiosMsg++; return; }
    this.cambiosMsg = 0;
    if (igual && this.R && !this.R.libre(this.p, this.ins)) { this.motivo = 'no libre'; this.q = 0; return; }       // (con regla: sólo libre)
    if (igual) {
      this.dormido = true; this.veces++; this.fallos = 0; this.espera = PRIMERA;
      this.salida = null;
      if (cte) { this.salida = this.cteB.slice(0); ponerForma(this.forma, outs); }   // (6d) dormirá sacando la constante
      return;
    }
    if (this.H.grande || this.H.wasm) { this.no = true; return; }
    this.q = 0; this.fallos = Math.min(this.fallos + 1, 7); this.espera = Math.min(TOPE, PRIMERA << this.fallos);
  }
  /* (6w) La mirada apuntada en `tras`, en el hueco después del bloque y
     antes del siguiente (el estado es el que dejó el bloque): `limite`, el
     plazo (0, sin plazo); `msg`, si le ha llegado un mensaje desde entonces
     (el bloque siguiente no será quieto: no se mira). Si no da tiempo, se
     deja y se vuelve a empezar (no cuenta como intento fallido). */
  hueco(limite, msg) {
    const st = this.pend; this.pend = 0; this.enCola = false;
    if (!st || this.no || this.dormido) return;
    if (msg) { this.apuntada = false; this.q = 0; return; }
    const H = this.H, t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    H.limite = limite || 0; this.pasadas++;
    if (st === 1) {
      const ok = H.pasar(this.p, false);
      H.limite = 0; if (t0) this.msPasadas += performance.now() - t0;
      if (!ok) { if (H.tarde) { this.tardes++; this.q = 0; this.apuntada = false; return; } this.no = true; return; }
      this.apuntada = true; this.mA = this.mP;
      return;
    }
    this.apuntada = false;
    const igual = this.mP === this.mA && H.pasar(this.p, true);
    H.limite = 0; if (t0) this.msPasadas += performance.now() - t0;
    if (H.tarde) { this.tardes++; this.q = 0; return; }
    this.decidir(igual, this.mP, false, null);
  }
}

G.Sueno = Sueno;
G.vigilarSueno = vigilar;
G.SUENO_LEE = LEE;
G.SUENO_NUNCA = NUNCA;
G.huellaSueno = huella;
G.reposoSueno = reposo;
G.HuellaSueno = Huella;
G.AYUDA_SUENO = AYUDA;
G.SUENO_AVISOS = AVISOS;
G.reglaSueno = reglaPara;
G.firmaSueno = fnv;
G.TABLAS_AVISOS = TABLAS_AVISOS;
G.textoMetodoSueno = textoMetodo;
})(typeof module !== 'undefined' && module.exports ? module.exports : self);
