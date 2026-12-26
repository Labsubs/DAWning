/* ============================================================================
   EQLIBRUM · el diseño del filtro
   Del hilo principal: de los mandos a lo que necesita el worklet, que son los
   espectros de las particiones del filtro de cada canal (ver EQLIBRUM en el
   worklet). Los pasos:
     1 · la curva de cada canal —medio y lados— en una rejilla de G = 2·(K + 1)
         frecuencias, con `eqlBandaX`, la cuenta de `eqlMag`, que es la que
         dibuja el visor;
     2 · su transformada inversa, que con la curva REAL y simétrica da un
         filtro real, simétrico y centrado en cero —fase cero—;
     3 · se toman los K coeficientes de alrededor del centro, se pasan por una
         ventana de Tukey del 25 % —plana en el centro y con los dos extremos
         en coseno— y el centro se corre a (K − 1)/2: eso es la fase LINEAL, y
         la latencia. Sin ventana, el corte en seco deja rizos por todo el
         espectro; con una de Hann entera, la curva se emborrona en graves —una
         campana de +12 dB a 100 Hz con Q 8 se quedaba en +9,3, y un paso de
         48 dB a 80 Hz salía 2,4 dB más suave una octava por debajo—. Con la de
         Tukey, +11,0 y 0,06 dB, y los rizos fuera de la banda igual de bajos
         que con la de Hann (medido con `_parches/eq_filtros/medir_ventana.mjs`);
     4 · se parte en trozos de 128 y a cada uno se le hace la FFT de 256.
   Con todas las bandas neutras no se diseña nada: `plano`, y el worklet sale
   por la línea de retardo. La SALIDA va dentro del filtro (o en `g`).
   Cuesta unos milisegundos con la rejilla de 16384: se hace cuando cambia un
   mando, nunca en el hilo de audio.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { eqlNucleo, erParams, compModelos, loadWorklet, finWorklets, natOpcionesHilos, natDescriptores, alAmbito, natBiquadCoef, natFFT, natRegistrarWasm, abrirContextoNativo, natDirectas, natExpPreparar, OACMotor, exportarConMotor, natAparatos, nuevoWorklet, buildWorkletEstereo });
Object.defineProperties(globalThis, { WORKLET_SRC: { get: () => WORKLET_SRC, enumerable: true, configurable: true }, WORKLET_URL: { get: () => WORKLET_URL, enumerable: true, configurable: true }, WK_NODOS: { get: () => WK_NODOS, enumerable: true, configurable: true }, esFueraDeLinea: { get: () => esFueraDeLinea, enumerable: true, configurable: true }, WK_DUENO: { get: () => WK_DUENO, set: v => { WK_DUENO = v; }, enumerable: true, configurable: true }, engancharPico: { get: () => engancharPico, set: v => { engancharPico = v; }, enumerable: true, configurable: true }, NAT_MAXF: { get: () => NAT_MAXF, enumerable: true, configurable: true }, NAT_DESC: { get: () => NAT_DESC, set: v => { NAT_DESC = v; }, enumerable: true, configurable: true }, NAT_NUCLEOS: { get: () => NAT_NUCLEOS, set: v => { NAT_NUCLEOS = v; }, enumerable: true, configurable: true }, ParamNativo: { get: () => ParamNativo, enumerable: true, configurable: true }, PuertoNativo: { get: () => PuertoNativo, enumerable: true, configurable: true }, NodoNativo: { get: () => NodoNativo, enumerable: true, configurable: true }, FuenteNativa: { get: () => FuenteNativa, enumerable: true, configurable: true }, AnalizadorNativo: { get: () => AnalizadorNativo, enumerable: true, configurable: true }, NAT_WASM: { get: () => NAT_WASM, enumerable: true, configurable: true }, ContextoNativo: { get: () => ContextoNativo, enumerable: true, configurable: true }, NAT_EXP: { get: () => NAT_EXP, enumerable: true, configurable: true }, WK_ESTEREO: { get: () => WK_ESTEREO, enumerable: true, configurable: true } });
function eqlNucleo(p, sr) {
  const K = eqlTaps(sr), D = (K - 1) / 2, B = 128, P = Math.ceil(K / B), W = (B + 1) * 2;
  const g = Math.pow(10, (+p.out || 0) / 20);
  let plano = true;
  for (let i = 1; i <= EQL_N; i++) if (!eqlNeutra(p, i)) { plano = false; break; }
  if (plano) return { plano: true, g };
  /* ¿Hace falta un segundo filtro? Sólo si alguna banda que hace algo está
     en el medio o en los lados: si no, los dos canales son el mismo. */
  let ms = false;
  for (let i = 1; i <= EQL_N; i++) if (!eqlNeutra(p, i) && Math.round(+p['c' + i] || 0) > 0) { ms = true; break; }
  const G = 2 * (K + 1);
  const ven = new Float64Array(K);
  for (let n = 0; n < K; n++) {
    const x = (n + 1) / (K + 1), a = 0.25;
    ven[n] = x < a / 2 ? 0.5 - 0.5 * Math.cos(2 * Math.PI * x / a)
      : x > 1 - a / 2 ? 0.5 - 0.5 * Math.cos(2 * Math.PI * (1 - x) / a) : 1;
  }
  const disena = c => {
    const re = new Float64Array(G), im = new Float64Array(G);
    const bs = [];
    for (let i = 1; i <= EQL_N; i++) if (!eqlNeutra(p, i) && eqlEnCanal(p, i, c))
      bs.push([Math.round(+p['t' + i]) || 0, 1 / Math.max(1, +p['f' + i]), Math.pow(10, (+p['g' + i] || 0) / 40), Math.max(0.05, +p['q' + i] || 0.71)]);
    re.fill(1, 0, G / 2 + 1);
    bs.forEach(([t, i0, A, Q]) => { for (let k = 0; k <= G / 2; k++) re[k] *= eqlBandaX(t, k * sr / G * i0, A, Q); });
    for (let k = 1; k < G / 2; k++) re[G - k] = re[k];
    fft(re, im, true);
    const out = new Float32Array(P * W), r2 = new Float64Array(2 * B), i2 = new Float64Array(2 * B);
    for (let q = 0; q < P; q++) {
      r2.fill(0); i2.fill(0);
      for (let j = 0; j < B; j++) {
        const n = q * B + j; if (n >= K) break;
        r2[j] = re[((n - D) % G + G) % G] * ven[n] * g;
      }
      fft(r2, i2, false);
      for (let k = 0; k <= B; k++) { out[q * W + 2 * k] = r2[k]; out[q * W + 2 * k + 1] = i2[k]; }
    }
    return out;
  };
  const m = disena(0);
  return { plano: false, g, m, s: ms ? disena(1) : m };
}
/* La tabla de parámetros. Aquí y no en la ficha, porque la ficha se construye
   dentro de `DEVICES` y los seis nodos se generan con un bucle. Lo que se lee
   con palabras —la frecuencia, el equilibrio— se pide perezoso: `eqfHz` vive
   en un bloque que se carga después. */
function erParams() {
  const hz = v => eqfHz(v);
  const p = [
    { k: 'umb', n: 'Umbral', min: 0, max: 24, d: 6, u: ' dB' },
    { k: 'nit', n: 'Nitidez', min: 0, max: 10, d: 5 },
    { k: 'modo', n: 'Modo', min: 0, max: 2, d: 1, step: 1, sw: ['SUAVE', 'FIRME', 'DURO'], sinApagado: 1 },
    { k: 'ref', n: 'Referencia', min: 0, max: 1, d: 0, step: 1, sw: ['LOCAL', 'CURVA'], sinApagado: 1 },
    { k: 'fmin', n: 'Desde', min: 20, max: 20000, d: 200, log: 1, format: hz },
    { k: 'fmax', n: 'Hasta', min: 20, max: 20000, d: 16000, log: 1, format: hz },
    { k: 'prof', n: 'Profundidad', min: 0, max: 24, d: 0, u: ' dB', off: 0 },
    { k: 'atk', n: 'Ataque', min: 1, max: 200, d: 15, u: ' ms', log: 1 },
    { k: 'lib', n: 'Liberación', min: 10, max: 1000, d: 150, u: ' ms', log: 1 },
    { k: 'est', n: 'Estéreo', min: 0, max: 1, d: 0, step: 1, sw: ['L/R', 'M/S'], sinApagado: 1 },
    { k: 'enl', n: 'Enlace', min: 0, max: 100, d: 100, u: ' %' },
    { k: 'equ', n: 'Equilibrio', min: -100, max: 100, d: 0, bipolar: 1,
      format: v => (v = Math.round(+v || 0)) === 0 ? '0' : v < 0 ? '◀ ' + -v + ' %' : v + ' % ▶' },
    { k: 'kd', n: 'Profundidad de la clave', corto: 'Clave', min: 0, max: 24, d: 0, u: ' dB', off: 0 },
    { k: 'kr', n: 'Rango de la clave', corto: 'Rango', min: 6, max: 40, d: 24, u: ' dB' },
    { k: 'lat0', n: 'Motor', min: 0, max: 1, d: 0, step: 1, sw: ['ESPECTRAL', 'CERO LATENCIA'], sinApagado: 1,
      hook() { if (typeof renderChain === 'function') setTimeout(renderChain, 0); } },
    { k: 'res', n: 'Resolución', min: 0, max: 2, d: 1, step: 1, sw: ['RÁPIDA', 'MEDIA', 'FINA'], sinApagado: 1 },
    { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, u: ' %' },
    { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' },
    { k: 'delta', n: 'Escuchar', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'LO QUITADO'] }
  ];
  for (let i = 1; i <= ER_NODOS; i++) {
    p.push({ k: 's' + i + 'f', n: 'Nodo ' + i + ' · frecuencia', min: 20, max: 20000, d: ER_NODOS_F[i - 1], log: 1, hidden: 1, noauto: 1, format: hz });
    p.push({ k: 's' + i + 'g', n: 'Nodo ' + i, min: -12, max: 12, d: 0, u: ' dB', hidden: 1, bipolar: 1 });
  }
  p.push({ k: 'solo', n: 'Solo', min: 0, max: ER_NODOS, d: 0, step: 1, hidden: 1, noauto: 1 });
  return p;
}

/* LO COMÚN (14-dic-2026, auditoría, punto 2). Lo que comparten la página y el
   worklet —las latencias, los mapas de pads, los coeficientes de los EQ, la
   rejilla de EQRes…— vive en `src/comun/`, y el montaje pega esas partes DOS
   veces: aquí, en el bloque de la página, y al principio del bloque #wk.
   Antes se copiaba al worklet con una lista hecha a mano de 146 nombres
   (`'const X = ' + JSON.stringify(X)` y `f.toString()`): un nombre nuevo que
   se olvidara en la lista sólo fallaba al cargar el worklet. Ahora no hay
   lista: lo que se ponga en una parte de `src/comun/` está en los dos sitios.
   Una parte de `src/comun/` no puede usar nada de la página (lo vigila
   `probar_comun.mjs`). */
const WORKLET_SRC = document.getElementById('wk').textContent;
const WORKLET_URL = URL.createObjectURL(new Blob([WORKLET_SRC], {type:'text/javascript'}));
/* LOS COMPRESORES FET Y ÓPTICO, EN EL HILO PRINCIPAL. El Labstrip dibuja su
   curva de transferencia SIMULANDO el modelo —en un compresor por
   realimentación la curva no es una fórmula que se pueda copiar—, y para que
   no haya dos versiones del modelo se construyen desde el mismo texto que corre
   en el hilo de audio: el tramo que va de `tanhR` a la marca de fin del bloque
   de los compresores. Una vez, la primera vez que se piden. */
let COMP_MODELOS = null;
function compModelos() {
  if (COMP_MODELOS) return COMP_MODELOS;
  const src = document.getElementById('wk').textContent;
  const a = src.indexOf('/* `tanhR` · tangente hiperbólica RÁPIDA'), b = src.indexOf('/* ---- fin de los compresores FET y ÓPTICO ---- */');
  COMP_MODELOS = new Function(src.slice(a, b) + '\nreturn { CompFet, CompOptico };')();
  return COMP_MODELOS;
}
/* En file:// el origen es opaco y Chrome bloquea los módulos blob:. Probamos
   blob primero y caemos a data: URL, que sí se acepta como módulo de worklet. */
async function loadWorklet(ctx){
  const errs = [];
  for (const [tag, url] of [['blob', WORKLET_URL],
      ['data', 'data:text/javascript;charset=utf-8,' + encodeURIComponent(WORKLET_SRC)]]) {
    try { await ctx.audioWorklet.addModule(url); return tag; }
    catch (e) { errs.push(tag + ': ' + (e && e.message || e)); }
  }
  throw new Error('No se pudo cargar el motor de audio.\n' + errs.join('\n'));
}

/* ----------------------------------------------------------------------------
   Puente de mensajes con el hilo de audio
   El hilo de audio drena la cola de un puerto UNA sola vez, justo antes de su
   primer quantum, y no la vuelve a mirar. En un OfflineAudioContext el render
   entero es una sola tarea: si esa tarea se planifica antes de que los
   postMessage hayan cruzado, no llegan NUNCA durante ese render. Medido sobre
   una pista con ocho notas fijas, doce pasadas: Raids salía mudo cinco veces y
   Surgeon las doce, mientras que los instrumentos sin worklet salían idénticos
   siempre. Y no era todo o nada: hubo una pasada que entregó 3 notas de 8.
   Antes de startRendering() el hilo sí atiende mensajes, y MessagePort es FIFO
   por puerto: un ping que vuelve garantiza que todo lo enviado antes por ese
   puerto ya está entregado. Cuesta unos 2 ms por render.
   -------------------------------------------------------------------------- */
const WK_NODOS = new WeakMap();
/* Si un contexto es fuera de línea, por lo que HACE y no por su clase: el de
   `renderRango` nace en un marco aparte —ver MARCO DE RENDER— y su clase es
   la de ese marco, así que `instanceof OfflineAudioContext` le da falso. */
const esFueraDeLinea = ctx => !!ctx && typeof ctx.startRendering === 'function';
/* EL ASA QUE SE ESTÁ CONSTRUYENDO. El motor pone aquí una lista antes de
   montar una pista o la cadena del máster y `nuevoWorklet()` apunta en ella
   cada nodo que crea; al desconectar el asa se le manda `fin` a la lista. Es
   lo que hace que un nodo guardado en una closure —o bajo el nombre que sea:
   `node`, `scIn`, `pico.nodo`— no se escape de la limpieza. */
let WK_DUENO = null;
function finWorklets(lista) {
  (lista || []).forEach(n => {
    try { n.port.postMessage({ t: 'fin' }); } catch (e) { globalThis.calla?.(e) }
    try { n.port.onmessage = null; n.port.close(); } catch (e) { globalThis.calla?.(e) }
    try { n.disconnect(); } catch (e) { globalThis.calla?.(e) }
  });
  if (lista) lista.length = 0;
}
/* Engancha un medidor de pico a un nodo. Devuelve el objeto donde se acumula
   lo que llega del hilo de audio; `meters()` lo lee y lo pone a cero. Si el
   worklet no se pudo crear —contexto sin módulo cargado— devuelve null y el
   medidor cae al analizador de siempre. */
function engancharPico(ctx, fuente) {
  try {
    const n = nuevoWorklet(ctx, 'pico-proc',
      { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
    const est = { l: 0, r: 0, nodo: n, ult: [0, 0], hueco: 0 }, pista = ctx.__nativo ? ctx._pista : null;
    /* CON BLOQUES LARGOS (22-dic-2026) las lecturas llegan a ráfagas: a 4.096 y
       48 kHz, las cinco de un bloque juntas cada 85 ms, y la barra se
       encendía y caía a cero entre una y otra. Se ponen en fila, una cada
       sesentavo de segundo, y `leerPico` las va sacando; si la fila se
       acaba, la última se sostiene hasta `pausa` ms.
       (26-dic-2026) Y CON EL ADELANTO DE MEZCLAR (100 ms o más), también: lo
       de una pista que va por delante se enseña cuando suena, no antes. */
    const blo = ctx.__nativo ? ctx.renderQuantumSize / ctx.sampleRate * 1000 : 0;
    if (blo > 18) { est.fila = []; est.sale = 0; est.pausa = blo * 0.5 + 60; }
    n.port.onmessage = e => {
      const d = e.data; if (!d || d.length < 2) return;
      const ad = pista != null && ctx.adelSeg > 0.06 ? ctx.adelantoDe(pista) * 1000 : 0;
      if (ad && !est.fila) { est.fila = []; est.sale = 0; est.pausa = 80; }
      if (est.fila) {
        const ya = performance.now();
        if (est.fila.length > 60) est.fila.splice(0, 40);          // sin repintar (ventana tapada) no crece
        est.sale = Math.min(Math.max(ya, est.sale + 1000 / 60), ya + 2 * blo);
        est.fila.push([d[0], d[1], est.sale + ad]);
        return;
      }
      if (d[0] > est.l) est.l = d[0];
      if (d[1] > est.r) est.r = d[1];
    };
    fuente.connect(n);
    return est;
  } catch (e) { return null; }
}

/* ==== MOTOR NATIVO · EL CONTEXTO ====
   Fase 3 del motor nativo (claude/electron-motor.md, claude/mac-fase3.md,
   30-nov-2026). `ContextoNativo` tiene la cara de un AudioContext —los
   create…, los AudioParam con su línea de tiempo, connect/disconnect, los
   puertos de los worklets— y no suena: cada llamada es una orden al motor
   (en DAWning para Mac, el motor nativo; en el banco de pruebas, el mismo
   grafo en un Worker). Así los `build()` de los dispositivos, el Engine, la
   PDC y la automatización no cambian: construyen el grafo de siempre sobre
   otro contexto.

   El transporte (`tr`) es { enviar(m, transferir), alRecibir(fn) }. Lo que
   llega del motor: { t:'tiempo', f } (las muestras que lleva), { t:'msg', id,
   d } (el puerto de un worklet), { t:'foto', id, d } (lo último de un
   analizador), { t:'acabado', id } (onended), { t:'error'|'aviso', … }.

   Lo que no se imita aún está en claude/mac-fase3.md («Lo que falta»). */
const NAT_MAXF = 3.4028234663852886e38;
/* Los parámetros de cada procesador: se leen de WORKLET_SRC una vez,
   evaluándolo con un `registerProcessor` que sólo apunta las clases. */
let NAT_DESC = null;
/* Los núcleos de rendimiento del Mac, según el motor (`nucleos` en `abierto`
   y en `aparatos`): Audio ▸ Ajustes de audio… ▸ Hilos de proceso ofrece de 1 a éstos.
   0 mientras no se sabe (se ofrecen hasta 8). */
let NAT_NUCLEOS = 0;
function natOpcionesHilos() { const n = NAT_NUCLEOS || 8, l = [0]; for (let i = 1; i <= n; i++) l.push(i); return l; }
function natDescriptores() {
  if (NAT_DESC) return NAT_DESC;
  NAT_DESC = new Map();
  try {
    const f = new Function('registerProcessor', 'sampleRate', 'currentFrame', 'currentTime', 'AudioWorkletProcessor', WORKLET_SRC);
    f((n, C) => NAT_DESC.set(n, (C.parameterDescriptors || []).map(d => Object.assign({}, d))), 48000, 0, 0, class { constructor() { this.port = { postMessage() { } }; } });
  } catch (e) { console.warn('motor nativo: no se pudieron leer los parámetros de los procesadores', e); }
  return NAT_DESC;
}

/* Un AudioParam del motor. Lleva aquí una copia de su línea de tiempo para
   que `value` diga, como en Chromium, el valor de ahora (no el último
   pedido): hay código que hace `setValueAtTime(p.value, t)` antes de una
   rampa, y con el valor pedido la rampa salía de otro sitio. */
class ParamNativo {
  constructor(nodo, nombre, def, min, max, rate) {
    this._n = nodo; this._k = nombre; this._v = def; this._ev = [];
    this.defaultValue = def; this.minValue = min; this.maxValue = max; this.automationRate = rate || 'a-rate';
  }
  _mandar(ev) { this._n.context._enviar({ o: 'p', id: this._n._id, p: this._k, ev }); return this; }
  _meter(e) { const ev = this._ev; let i = ev.length; while (i > 0 && ev[i - 1].t > e.t) i--; ev.splice(i, 0, e); if (ev.length > 64) this._podar(this._n.context.currentTime); }
  _podar(t) { const ev = this._ev; while (ev.length > 1 && ev[1].t <= t && ev[1].tipo !== 'target' && ev[1].tipo !== 'curva') { this._v = ev[1].v; ev.shift(); } }
  _valorEn(t) {
    const ev = this._ev; let v = this._v, t0 = 0;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.t > t) {
        if (e.tipo === 'lin') return v + (e.v - v) * (t - t0) / (e.t - t0);
        if (e.tipo === 'exp') return (v > 0 && e.v > 0) || (v < 0 && e.v < 0) ? v * Math.pow(e.v / v, (t - t0) / (e.t - t0)) : v;
        return v;
      }
      if (e.tipo === 'target') { if (e.v0 === undefined) e.v0 = v; const sig = ev[i + 1]; const tf = sig && sig.t <= t ? sig.t : t; v = e.v + (e.v0 - e.v) * Math.exp(-(tf - e.t) / e.tc); }
      else if (e.tipo === 'curva') { const c = e.curva, N = c.length; if (e.t + e.dur <= t) v = c[N - 1]; else { const k = (N - 1) * (t - e.t) / e.dur, j = Math.floor(k); v = j >= N - 1 ? c[N - 1] : c[j] + (c[j + 1] - c[j]) * (k - j); } }
      else v = e.v;
      t0 = e.t;
    }
    return v;
  }
  get value() { const t = this._n.context.currentTime; const v = this._ev.length ? this._valorEn(t) : this._v; return Math.fround(v < this.minValue ? this.minValue : v > this.maxValue ? this.maxValue : v); }
  set value(v) { v = +v; if (!Number.isFinite(v)) return; if (this._ev.length) this._meter({ t: this._n.context.currentTime, tipo: 'set', v }); else this._v = v; this._mandar(['valor', v]); }
  setValueAtTime(v, t) { this._meter({ t: +t, tipo: 'set', v: +v }); return this._mandar(['set', +v, +t]); }
  linearRampToValueAtTime(v, t) { this._meter({ t: +t, tipo: 'lin', v: +v }); return this._mandar(['lin', +v, +t]); }
  exponentialRampToValueAtTime(v, t) { this._meter({ t: +t, tipo: 'exp', v: +v }); return this._mandar(['exp', +v, +t]); }
  setTargetAtTime(v, t, tc) { tc = +tc; if (!(tc >= 0)) throw new RangeError('setTargetAtTime: la constante de tiempo no puede ser negativa'); this._meter(tc ? { t: +t, tipo: 'target', v: +v, tc } : { t: +t, tipo: 'set', v: +v }); return this._mandar(['target', +v, +t, tc]); }
  setValueCurveAtTime(c, t, d) { const a = Float32Array.from(c); this._meter({ t: +t, tipo: 'curva', curva: a, dur: +d, v: a[a.length - 1] }); return this._mandar(['curva', a, +t, +d]); }
  cancelScheduledValues(t) { this._ev = this._ev.filter(e => e.t < +t); return this._mandar(['cancelar', +t]); }
  cancelAndHoldAtTime(t) { t = +t; const v = this._valorEn(t), sig = this._ev.find(e => e.t > t); this._ev = this._ev.filter(e => e.t <= t); this._meter({ t, tipo: sig && (sig.tipo === 'lin' || sig.tipo === 'exp') ? sig.tipo : 'set', v }); return this._mandar(['retener', t]); }
}

/* Un mensaje al ÁMBITO del worklet, por un nodo cualquiera: lo que comparten
   todos los procesadores de un contexto y la página manda una vez por
   contexto —el lector del disco y su caché, las muestras de Romplakt, la ROM
   de SPSDrums, las tablas de Modulor, la librería de Pd—. Con el motor nativo
   en varios hilos, cada hilo tiene su ámbito: `amb` le dice al motor que lo
   lleve a todos (reparto.js, `ambito`). Con Chrome, un postMessage. */
function alAmbito(node, d, tr) {
  const p = node && node.port;
  if (!p) return;
  if (typeof PuertoNativo !== 'undefined' && p instanceof PuertoNativo) p.postMessage(d, tr, true);
  else p.postMessage(d, tr);
}
/* El puerto de un worklet, del lado de la página. */
class PuertoNativo {
  constructor(n) { this._n = n; this.onmessage = null; this._L = []; this.onmessageerror = null; }
  /* Un MessagePort no cruza al motor (fase 3c): se queda aquí y viaja una
     ficha; ver ContextoNativo._puerto. */
  postMessage(d, tr, amb) {
    const c = this._n.context; let pt = false;
    const uno = v => { if (typeof MessagePort !== 'undefined' && v instanceof MessagePort) { pt = true; return { __puertoNativo: c._puerto(v) }; } return v; };
    if (d && typeof d === 'object' && !ArrayBuffer.isView(d) && !(d instanceof ArrayBuffer)) {
      if (typeof MessagePort !== 'undefined' && d instanceof MessagePort) d = uno(d);
      else if (Array.isArray(d)) d = d.map(uno);
      else { const o = {}; for (const k in d) o[k] = uno(d[k]); d = o; }
    }
    const resto = Array.isArray(tr) ? tr.filter(x => !(typeof MessagePort !== 'undefined' && x instanceof MessagePort)) : undefined;
    const m = pt ? { o: 'msg', id: this._n._id, d, pt: 1 } : { o: 'msg', id: this._n._id, d };
    if (amb) m.amb = 1;
    c._enviar(m, resto && resto.length ? resto : undefined);
  }
  addEventListener(t, f) { if (t === 'message') this._L.push(f); }
  removeEventListener(t, f) { this._L = this._L.filter(x => x !== f); }
  start() { } close() { this.onmessage = null; this._L = []; }
  _llega(d) { const e = { data: d, target: this }; if (this.onmessage) this.onmessage(e); for (const f of this._L.slice()) f(e); }
}

class NodoNativo {
  constructor(ctx, tipo, opts, nIn, nOut, defs) {
    this.context = ctx; this._id = ++ctx._ids; this.numberOfInputs = nIn; this.numberOfOutputs = nOut;
    const o = opts || {};
    this._cc = o.channelCount || (defs && defs.channelCount) || 2;
    this._ccm = o.channelCountMode || (defs && defs.channelCountMode) || 'max';
    this._ci = o.channelInterpretation || (defs && defs.channelInterpretation) || 'speakers';
    this._L = {};
    ctx._nodos.set(this._id, new WeakRef(this));
    ctx._libres.register(this, this._id);
    const m = { o: 'nodo', id: this._id, tipo, opts: Object.assign({}, o, { channelCount: this._cc, channelCountMode: this._ccm, channelInterpretation: this._ci }) };
    if (ctx._pista != null) m.p = ctx._pista;      // la pista que se está montando (fase 4)
    ctx._enviar(m);
  }
  get channelCount() { return this._cc; }
  set channelCount(v) { this._cc = v | 0; this._prop('channelCount', this._cc); }
  get channelCountMode() { return this._ccm; }
  set channelCountMode(v) { this._ccm = v; this._prop('channelCountMode', v); }
  get channelInterpretation() { return this._ci; }
  set channelInterpretation(v) { this._ci = v; this._prop('channelInterpretation', v); }
  _prop(k, v) { this.context._enviar({ o: 'prop', id: this._id, k, v }); }
  _param(k, def, min, max, rate) { const p = new ParamNativo(this, k, def, min, max, rate); this[k] = p; return p; }
  connect(d, sal = 0, ent = 0) {
    if (d instanceof ParamNativo) { this.context._enviar({ o: 'conP', de: this._id, sal, a: d._n._id, p: d._k }); return undefined; }
    if (!d || !(d instanceof NodoNativo)) throw new TypeError('connect: el destino no es de este contexto');
    this.context._enviar({ o: 'con', de: this._id, sal, a: d._id, ent });
    return d;
  }
  disconnect(d, sal, ent) {
    const m = { o: 'des', de: this._id };
    if (typeof d === 'number') m.sal = d;
    else if (d instanceof ParamNativo) { m.a = d._n._id; m.p = d._k; if (sal != null) m.sal = sal; }
    else if (d instanceof NodoNativo) { m.a = d._id; if (sal != null) m.sal = sal; if (ent != null) m.ent = ent; }
    this.context._enviar(m);
  }
  addEventListener(t, f) { (this._L[t] || (this._L[t] = [])).push(f); }
  removeEventListener(t, f) { if (this._L[t]) this._L[t] = this._L[t].filter(x => x !== f); }
  _evento(t) { const e = { type: t, target: this }; const h = this['on' + t]; if (h) h.call(this, e); (this._L[t] || []).slice().forEach(f => f.call(this, e)); }
}

class FuenteNativa extends NodoNativo {
  constructor(ctx, tipo, opts) { super(ctx, tipo, opts, 0, 1); this.onended = null; }
  start(when = 0, offset, dur) { this.context._enviar({ o: 'start', id: this._id, when: +when || 0, offset: offset == null ? 0 : +offset, dur: dur == null ? null : +dur }); }
  stop(when = 0) { this.context._enviar({ o: 'stop', id: this._id, when: +when || 0 }); }
}

/* Los coeficientes del Biquad, los mismos que el motor (grafo.js): para
   getFrequencyResponse, que dibuja las curvas de los EQ. */
function natBiquadCoef(tipo, sr, f, q, gdb, det) {
  const ny = sr / 2; let fr = f / ny; if (det) fr *= Math.pow(2, det / 1200);
  fr = Math.max(0, Math.min(1, fr));
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  const w0 = Math.PI * fr, cw = Math.cos(w0);
  const A = Math.pow(10, gdb / 40);
  const sh = () => { const al = 0.5 * Math.sin(w0) * Math.sqrt(2), k2 = 2 * Math.sqrt(A) * al; return [k2, A + 1, A - 1]; };
  switch (tipo) {
    case 'lowpass': if (fr === 1) { } else if (fr > 0) { const al = 0.5 * Math.sin(w0) * Math.pow(10, -0.05 * q); b1 = 1 - cw; b0 = 0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = 0; break;
    case 'highpass': if (fr === 1) b0 = 0; else if (fr > 0) { const al = 0.5 * Math.sin(w0) * Math.pow(10, -0.05 * q); b1 = -1 - cw; b0 = -0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } break;
    case 'bandpass': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = al; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } } else b0 = 0; break;
    case 'lowshelf': if (fr === 1) b0 = A * A; else if (fr > 0) { const [k2, aP, aM] = sh(); b0 = A * (aP - aM * cw + k2); b1 = 2 * A * (aM - aP * cw); b2 = A * (aP - aM * cw - k2); a0 = aP + aM * cw + k2; a1 = -2 * (aM + aP * cw); a2 = aP + aM * cw - k2; } break;
    case 'highshelf': if (fr === 1) { } else if (fr > 0) { const [k2, aP, aM] = sh(); b0 = A * (aP + aM * cw + k2); b1 = -2 * A * (aM + aP * cw); b2 = A * (aP + aM * cw - k2); a0 = aP - aM * cw + k2; a1 = 2 * (aM - aP * cw); a2 = aP - aM * cw - k2; } else b0 = A * A; break;
    case 'peaking': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; } else b0 = A * A; } break;
    case 'notch': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1; b1 = -2 * cw; b2 = 1; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = 0; } break;
    case 'allpass': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 - al; b1 = -2 * cw; b2 = 1 + al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = -1; } break;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/* FFT de raíz 2, en el sitio (para el analizador). */
function natFFT(re, im) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let L = 2; L <= N; L <<= 1) {
    const a = -2 * Math.PI / L, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < N; i += L) { let cr = 1, ci = 0;
      for (let k = 0; k < L / 2; k++) { const p = i + k, q = p + L / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}

class AnalizadorNativo extends NodoNativo {
  constructor(ctx, o) {
    super(ctx, 'analyser', Object.assign({ fftSize: 2048 }, o), 1, 1);
    this._fft = (o && o.fftSize) || 2048; this.minDecibels = (o && o.minDecibels) ?? -100; this.maxDecibels = (o && o.maxDecibels) ?? -30;
    this.smoothingTimeConstant = (o && o.smoothingTimeConstant) ?? 0.8; this._foto = null; this._pedido = 0; this._suave = null;
  }
  get fftSize() { return this._fft; }
  set fftSize(v) { this._fft = v | 0; this._prop('fftSize', this._fft); this._suave = null; }
  get frequencyBinCount() { return this._fft / 2; }
  /* Lo último que mandó el motor; y se pide otra foto, como mucho cada 15 ms. */
  _datos() {
    const t = performance.now();
    if (t - this._pedido > 15) { this._pedido = t; this.context._enviar({ o: 'ver', id: this._id }); }
    return this._foto;
  }
  getFloatTimeDomainData(a) { const f = this._datos(); const n = Math.min(a.length, this._fft); if (!f) { a.fill(0, 0, n); return; } const o = f.length - n; for (let i = 0; i < n; i++) a[i] = f[o + i] || 0; }
  getByteTimeDomainData(a) { const f = new Float32Array(Math.min(a.length, this._fft)); this.getFloatTimeDomainData(f); for (let i = 0; i < f.length; i++) a[i] = Math.max(0, Math.min(255, Math.floor(128 * (f[i] + 1)))); }
  _espectro() {
    const N = this._fft, f = this._datos(), re = new Float64Array(N), im = new Float64Array(N);
    if (f) for (let i = 0; i < N; i++) { const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N); re[i] = (f[f.length - N + i] || 0) * w; }
    natFFT(re, im);
    if (!this._suave || this._suave.length !== N / 2) this._suave = new Float64Array(N / 2);
    const k = Math.max(0, Math.min(1, this.smoothingTimeConstant)), s = this._suave;
    for (let i = 0; i < N / 2; i++) { const m = Math.hypot(re[i], im[i]) / N; s[i] = k * s[i] + (1 - k) * m; }
    return s;
  }
  getFloatFrequencyData(a) { const s = this._espectro(); const n = Math.min(a.length, s.length); for (let i = 0; i < n; i++) a[i] = s[i] > 0 ? 20 * Math.log10(s[i]) : -Infinity; }
  getByteFrequencyData(a) { const s = this._espectro(), r = this.maxDecibels - this.minDecibels; const n = Math.min(a.length, s.length);
    for (let i = 0; i < n; i++) { const db = s[i] > 0 ? 20 * Math.log10(s[i]) : -Infinity; a[i] = Math.max(0, Math.min(255, Math.floor(255 * (db - this.minDecibels) / r))); } }
}

/* WebAssembly compilado en la página y pasado a un worklet (Pd: `pdPaquete`
   lo compila y se lo da a `pd-proc`). Un WebAssembly.Module no cruza al
   proceso del motor: quien compila guarda aquí sus bytes, y el contexto manda
   los bytes una vez y, en su lugar, una ficha `{__wasmNativo: n}`; el motor
   lo compila fuera del hilo de audio (fase 3c, 1-dic-2026). */
const NAT_WASM = new WeakMap();
function natRegistrarWasm(mod, bytes) { try { NAT_WASM.set(mod, bytes); } catch (e) { globalThis.calla?.(e) } }
class ContextoNativo {
  /* o: { sampleRate, bloque, salidas, tr } */
  constructor(o) {
    this.__nativo = true;
    this.sampleRate = o.sampleRate; this.renderQuantumSize = o.bloque || 128;
    this.baseLatency = (o.bloque || 128) / o.sampleRate;
    /* La latencia de salida que da Core Audio (la del aparato, su margen, la
       del flujo y el buffer) YA lleva el buffer, que aquí es también el
       bloque: con `baseLatency` encima (E.latenciaSalida suma las dos, como
       con Chrome) se contaba dos veces. Medido con un cable de la Symphony
       (1-dic-2026): las tomas caían un buffer antes, menos 53 muestras. */
    this.outputLatency = Math.max(0, (o.latSalida || 0) - this.baseLatency);
    this._tr = o.tr; this._manual = !!o.manual; this._ids = 0; this._puertos = new Map(); this._npuerto = 0; this._wasm = new Map(); this._nwasm = 0; this._nodos = new Map(); this._bufs = new WeakMap(); this._nbuf = 0;
    this._f = 0; this._ft = performance.now(); this._estado = 'running'; this.onstatechange = null; this._L = [];
    this._rl = []; this._rd = null; this._ctUlt = 0;          // EL RELOJ (fase 6h): ver `_relojAnota`
    this._cola = []; this._colaTr = []; this._vaciando = false; this._pista = null;
    this.adelantadas = new Set(); this.adelSeg = 0; this._directas = null;   // (6f) ver directas()
    this._libres = new FinalizationRegistry(id => { this._nodos.delete(id); this._enviar({ o: 'libre', id }); });
    this._enviar({ o: 'hola', sr: this.sampleRate, B: this.renderQuantumSize });
    this.destination = Object.create(NodoNativo.prototype);
    Object.assign(this.destination, { context: this, _id: 0, numberOfInputs: 1, numberOfOutputs: 0, _cc: 2, _ccm: 'explicit', _ci: 'speakers', _L: {}, maxChannelCount: o.salidas || 2 });
    this.audioWorklet = { addModule: async () => { } };
    this.listener = {};
    o.tr.alRecibir(m => this._llega(m));
  }
  /* Las órdenes de una tarea salen juntas al acabarla (fase 4): el motor
     recibe cada reconstrucción entera y reparte sus nodos entre los hilos
     sabiendo ya cómo se conectan. Lo que espera respuesta sale enseguida. */
  _enviar(m, tr) {
    if (m && (m.o === 'nodo' || m.o === 'msg') && typeof WebAssembly !== 'undefined') m = this._conWasm(m);
    if (m && (m.o === 'aparatos' || m.o === 'cerrar' || m.o === 'plugins' || m.o === 'abrirAparato')) { this._vaciar(); this._tr.enviar(m, tr); return; }
    this._cola.push(m);
    if (tr) for (const x of tr) this._colaTr.push(x);
    if (!this._vaciando) { this._vaciando = true; queueMicrotask(() => this._vaciar()); }
  }
  _vaciar() {
    this._vaciando = false;
    if (!this._cola.length) return;
    const l = this._cola, t = this._colaTr, audio = this._audioCola || 0, grande = this._grandeCola; this._cola = []; this._colaTr = []; this._audioCola = 0; this._grandeCola = false;
    if (grande || audio > ContextoNativo.LOTE) return this._vaciarAudio(l, t);
    this._mandar(l, t);
  }
  /* UN ENVÍO QUE FALLA NO SE LLEVA LOS DEMÁS (20-dic-2026). Si el lote
     entero no sale (un DataCloneError: la página sin memoria para copiarlo),
     sale orden a orden, copiadas, y sólo se pierde la que no cabe. Antes se
     perdía el lote entero y el motor se quedaba con medio cambio hecho. */
  _mandar(l, t) {
    try { this._tr.enviar(l.length === 1 ? l[0] : { o: 'lote', l }, t && t.length ? t : undefined); return; }
    catch (e) { console.warn('motor nativo · un lote de ' + l.length + ' órdenes no ha salido; van una a una:', e); }
    if (l.length < 2) return;
    for (const x of l) {
      try { this._tr.enviar(x); }
      catch (e) { console.warn('motor nativo · una orden no ha llegado al motor (' + (x && x.o) + (x && x.id != null ? ' ' + x.id : '') + '):', e); }
    }
  }
  /* EL AUDIO GRANDE, POR TROZOS (20-dic-2026). Un mensaje no se puede copiar
     de un proceso a otro si pasa de 1–2 GB: al congelar una pista de una
     hora (1,4 GB) la página se quedaba sin memoria al mandarlo y el lote
     entero se perdía (Labsubs, con el proyecto de 200 pistas). Cuando lo
     que va de audio en un lote pasa de LOTE, los `buf` salen delante, de
     LOTE en LOTE, y uno de más de TROZO muestras sale en trozos de un canal
     (`bufTrozo`) que el motor junta (juntar() en lanzar.js; grafo.js, si le
     llegan a él). Adelantarlos no cambia nada: cada `buf` es un número
     nuevo que nada nombra antes. */
  _vaciarAudio(l, t) {
    const resto = [], fuera = new Set();
    let tramo = [], trT = [], bytes = 0;
    const soltar = () => { if (tramo.length) this._mandar(tramo, trT); tramo = []; trT = []; bytes = 0; };
    for (const m of l) {
      if (!m || m.o !== 'buf') { resto.push(m); continue; }
      if (m.__grande) { soltar(); this._trozos(m); continue; }
      const sz = m.c.reduce((s, x) => s + x.byteLength, 0);
      if (bytes && bytes + sz > ContextoNativo.LOTE) soltar();
      tramo.push(m); bytes += sz;
      for (const x of m.c) { trT.push(x.buffer); fuera.add(x.buffer); }
    }
    soltar();
    if (resto.length) this._mandar(resto, t.filter(x => !fuera.has(x)));
  }
  _trozos(m) {
    const b = m.__grande, nc = b.numberOfChannels, n = b.length, sr = b.sampleRate, T = ContextoNativo.TROZO;
    for (let k = 0; k < nc; k++) {
      const ch = b.getChannelData(k);
      for (let de = 0; de < n; de += T) {
        const d = ch.slice(de, Math.min(n, de + T));
        try { this._tr.enviar({ o: 'bufTrozo', id: m.id, k, de, d, n, nc, sr }, [d.buffer]); }
        catch (e) { console.warn('motor nativo · un trozo del audio ' + m.id + ' no ha llegado al motor:', e); return; }
      }
    }
  }
  /* Los WebAssembly.Module de un mensaje (hasta cuatro niveles), por su ficha;
     se copia sólo lo que cambia. */
  _conWasm(m) {
    let hay = false;
    const ver = (v, d) => {
      if (!v || typeof v !== 'object' || d > 4 || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v;
      if (v instanceof WebAssembly.Module) { hay = true; return { __wasmNativo: this._wasmId(v) }; }
      let o = null;
      if (Array.isArray(v)) { v.forEach((x, i) => { const y = ver(x, d + 1); if (y !== x) { o = o || v.slice(); o[i] = y; } }); return o || v; }
      for (const k in v) { const x = v[k], y = ver(x, d + 1); if (y !== x) { o = o || Object.assign({}, v); o[k] = y; } }
      return o || v;
    };
    const r = ver(m, 0);
    if (hay) r.wz = 1;
    return r;
  }
  _wasmId(mod) {
    let id = this._wasm.get(mod);
    if (id) return id;
    id = ++this._nwasm; this._wasm.set(mod, id);
    const b = NAT_WASM.get(mod);
    if (!b) console.warn('motor nativo · un WebAssembly sin sus bytes: el worklet no lo tendrá');
    else { const c = b.slice(); this._tr.enviar({ o: 'wasm', id, bytes: c }, [c.buffer]); }
    return id;
  }
  /* Se queda un MessagePort de la página: lo que llega por él va al motor
     (`pmsg`) y lo que el motor manda por su ficha sale por él. */
  _puerto(p) {
    const id = ++this._npuerto;
    this._puertos.set(id, p);
    p.onmessage = e => this._enviar({ o: 'pmsg', id, d: e.data });
    try { p.start(); } catch (e) { globalThis.calla?.(e) }
    return id;
  }
  _llega(m) {
    switch (m.t) {
      case 'lote': for (const x of m.l) this._llega(x); break;   // (C2) lo del motor, junto (ver aPagina en _mac/motor/motor.js)
      case 'tiempo': if (m.f >= this._f) { this._f = m.f; this._ft = performance.now(); this._relojAnota(m.f, this._ft); } break;
      case 'msg': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n && n.port) n.port._llega(m.d); break; }
      case 'pmsg': { const p = this._puertos && this._puertos.get(m.id); if (p) p.postMessage(m.d); break; }
      case 'pcerrar': { const p = this._puertos && this._puertos.get(m.id); if (p) { this._puertos.delete(m.id); try { p.close(); } catch (e) { globalThis.calla?.(e) } } break; }
      case 'foto': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n) n._foto = m.d; break; }
      case 'acabado': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n) n._evento('ended'); break; }
      case 'error': { console.warn('motor nativo · error en el nodo ' + m.id + ':', m.e); const r = this._nodos.get(m.id), n = r && r.deref(); if (n && n.onprocessorerror) n.onprocessorerror({ message: m.e }); break; }
      case 'aviso': console.info('motor nativo · todavía no se imita:', m.q); break;
      case 'adelantadas': this.adelantadas = new Set(m.l || []); this.adelSeg = +m.s || 0; break;   // (6f)
      case 'mudo': if (!m.on) this.callado = false; break;   // LA SALIDA CALLADA, ya suelta
      /* (6y) LO QUE CUESTA CADA PISTA, medido por el motor (lo más de hace
         poco, en µs por muestra): va con el proyecto y vuelve con el reparto
         al abrirlo, para repartir las pistas entre hilos con lo medido y no
         con una estimación. No marca el proyecto como modificado: se guarda
         con lo siguiente que se guarde. Sólo de las pistas que siguen. */
      case 'costesPistas': {
        if (!P) break;
        const vivas = new Set(); for (const t of (P.tracks || [])) vivas.add(String(t.id)); for (const t of (P.returns || [])) vivas.add(String(t.id)); vivas.add('#maestro');
        /* (20-dic-2026) `v`: cómo lo mide el motor (2, con lo que tardan los
           plugins de la pista). Lo guardado de otra manera se tira. */
        const o = {}, ant = P.costesMotor || {}, v = m.v | 0;
        if ((ant.medida | 0) === v) for (const k in ant) if (vivas.has(k)) o[k] = ant[k];
        for (const [p, us] of (m.l || [])) if (vivas.has(String(p)) && us > 0) o[String(p)] = us;
        if (v) o.medida = v;      // (no `_v`: lo que empieza por _ no se guarda con el proyecto)
        P.costesMotor = o; break;
      }
      /* (6y) lo que el motor toca del teclado (MIDI · LAS NOTAS EN EL MOTOR) */
      case 'midiNativo': if (typeof midiNatLlega === 'function') midiNatLlega(this, m); break;
      /* EL MEDIDOR DE CARGA (ver su banner): cada medio segundo; el pico y los
         bloques tarde se acumulan hasta que el medidor los lee. */
      case 'carga': this.carga = m; this.cargaT = performance.now(); this.cargaPico = Math.max(this.cargaPico || 0, m.p); this.cargaTarde = (this.cargaTarde || 0) + (m.x | 0); this.cargaPl = (this.cargaPl || 0) + (m.pl | 0); break;   // (20-dic-2026) pl: bloques de plugin perdidos
      case 'plugins': case 'pluginsProgreso': if (typeof plRecibir === 'function') plRecibir(m); break;
      case 'aparatos': if (m.nucleos) NAT_NUCLEOS = m.nucleos; if (this._aparatos) { const f = this._aparatos; this._aparatos = null; f(m.l || []); } break;
      /* (6k) las entradas de otro aparato (ver natAbrirAparato) */
      case 'aparatoAbierto': { const x = this._apEsperas && this._apEsperas.get(m.ref); if (x) { this._apEsperas.delete(m.ref); if (m.ok) x.ok(m); else x.ko(new Error(m.e || 'error')); } break; }
      case 'aparatoLat': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n) { n._extra = m.extra; if (n.onlatencia) n.onlatencia(m.extra); } break; }
    }
  }
  /* EL RELOJ (fase 6h, 4-dic-2026; `claude/midi-nativo.md`). El motor dice
     cada 4 bloques por dónde va («tiempo»), y antes la hora era la última
     trama que había llegado más lo pasado desde entonces, con un tope de
     bloque y medio. Dos males, medidos en la app con una sonda de CoreMIDI
     (cola 287):
     · con la interfaz quieta, la hora iba a escalones y hasta 3,6 ms
       atrasada (los «tiempo» llegan cada 4 bloques y el tope es de 1,5);
     · con el hilo principal ocupado, los «tiempo» esperan en la cola, y la
       página creía que era hasta 40 ms antes de lo que era. Todo lo que se
       calculaba con esa hora salía tarde: el reloj MIDI maestro hasta 14 ms,
       las notas hacia un aparato hasta 40, aunque se mandaran con 300 ms de
       margen.
     Ahora la hora sale de la ENVOLVENTE INFERIOR de los «tiempo»: de cada uno,
     cuánto ha tardado en llegar respecto de su trama (`d`, en ms), y de los
     de cada décima de segundo el que menos (`_rl`, cinco décimas con
     mensajes: medio segundo de motor). Un mensaje puede llegar tarde, nunca
     pronto: el mínimo es el camino rápido, y no se mueve con los bloqueos
     (lo que llega tarde sube, el mínimo se queda). Lo que derivan el reloj de
     la tarjeta y el del sistema (−1,6 ppm, medido) lo sigue el mínimo solo.
     Si el motor salta (un bloque perdido), en medio segundo se adopta lo
     nuevo; la hora nunca vuelve atrás (`_ctUlt`). Y si el motor se para, el
     tiempo también: como mucho un bloque y una décima por delante de la última trama
     que llegó. Parado, cerrado o al cambiar de estado, se vuelve a empezar
     (`_relojOlvida`). Sin «tiempo» todavía, como antes. */
  _relojAnota(f, p) {
    const d = p - f * 1000 / this.sampleRate, c = Math.floor(p / 100), l = this._rl, u = l[l.length - 1];
    if (u && u[0] === c) { if (d < u[1]) u[1] = d; }
    else { l.push([c, d]); if (l.length > 5) l.shift(); }
    let m = Infinity; for (const x of l) if (x[1] < m) m = x[1];
    this._rd = m;
  }
  _relojOlvida() { this._rl = []; this._rd = null; this._ctUlt = 0; }
  _ahora(p) {
    if (this._manual || this._estado !== 'running') return this._f / this.sampleRate;
    let t;
    if (this._rd != null) t = Math.min((p - this._rd) / 1000, (this._f + this.renderQuantumSize) / this.sampleRate + 0.1);
    else t = (this._f + Math.max(0, Math.min((p - this._ft) / 1000 * this.sampleRate, 1.5 * this.renderQuantumSize))) / this.sampleRate;
    if (t < this._ctUlt) t = this._ctUlt;
    return (this._ctUlt = t);
  }
  get currentTime() { return this._ahora(performance.now()); }
  /* La pareja de un mismo instante: la hora del contexto y la de `performance.now()`. */
  getOutputTimestamp() { const p = performance.now(); return { contextTime: this._ahora(p), performanceTime: p }; }
  /* Un instante de `performance.now()` (la marca de un mensaje MIDI), en hora
     del contexto: sin el tope ni el «nunca atrás» de `currentTime`, que son
     para el ahora (ver MIDI · LA MARCA DE CADA GOLPE). */
  _ctxDe(ms) { return this._rd != null ? (ms - this._rd) / 1000 : this.currentTime - (performance.now() - ms) / 1000; }
  /* (6f) EL PROCESADO ANTICIPADO (`claude/procesado-anticipado.md`). Con
     Audio ▸ Ajustes de audio… ▸ Adelanto de las pistas, el motor calcula las pistas por
     delante del bloque que suena, en sus hilos de trabajo, salvo las que se
     están tocando: ésas se las dice la página (`directas`, sólo cuando
     cambia la lista: natDirectas) y él contesta con las que van por delante
     (`adelantadas`), que no son simplemente las demás: lo que comparte hilo
     con una pista en directo, o cuelga de ella, va al paso. `adelantoDe` es
     cuánto va por delante una pista, en segundos (0 al paso): a ésas la
     automatización les manda el valor de dentro de su adelanto. */
  directas(l) {
    const k = l.join('\u0001');
    if (k === this._directas) return;
    this._directas = k;
    this._enviar({ o: 'directas', l });
  }
  /* El canal del máster no tiene id: su cadena es `#maestro` (reparto.js). */
  adelantoDe(id) { if (id == null) id = '#maestro'; return this.adelSeg && this.adelantadas.has(id) ? this.adelSeg : 0; }
  /* (19-dic-2026) LA SALIDA CALLADA del motor (hilo.js), para EL PLAY DE
     CALENTAR (reloj-del-planificador.js): con `on`, el aparato en silencio;
     sin él, ya, o con `max` (ms) cuando se apague lo que sale. `callado`,
     hasta que el motor diga que la ha soltado (`mudo` en `_llega`). */
  mudo(on, max) {
    clearTimeout(this._mudoT);
    if (on) this.callado = true;
    else if (max > 0) this._mudoT = setTimeout(() => { this.callado = false; }, max + 2000);   // por si el motor no contesta
    else this.callado = false;
    this._enviar({ o: 'mudo', on: !!on, max: !on && max > 0 ? max : 0 });
  }
  get state() { return this._estado; }
  _cambiar(e) { if (this._estado === e) return; this._estado = e; this._relojOlvida(); const ev = { type: 'statechange', target: this }; if (this.onstatechange) this.onstatechange(ev); this._L.forEach(f => f(ev)); }
  async resume() { if (this._estado === 'closed') return; this._enviar({ o: 'estado', e: 'running' }); this._cambiar('running'); }
  async suspend() { if (this._estado === 'closed') return; this._enviar({ o: 'estado', e: 'suspended' }); this._cambiar('suspended'); }
  async close() { this._enviar({ o: 'cerrar' }); this._cambiar('closed'); }
  addEventListener(t, f) { if (t === 'statechange') this._L.push(f); }
  removeEventListener(t, f) { this._L = this._L.filter(x => x !== f); }

  createGain() { const n = new NodoNativo(this, 'gain', {}, 1, 1); n._param('gain', 1, -NAT_MAXF, NAT_MAXF); return n; }
  createStereoPanner() { const n = new NodoNativo(this, 'panner', {}, 1, 1, { channelCount: 2, channelCountMode: 'clamped-max' }); n._param('pan', 0, -1, 1); return n; }
  createDelay(max = 1) { const n = new NodoNativo(this, 'delay', { maxDelayTime: +max }, 1, 1); n._param('delayTime', 0, 0, +max); return n; }
  createBiquadFilter() {
    const n = new NodoNativo(this, 'biquad', {}, 1, 1); let tipo = 'lowpass';
    Object.defineProperty(n, 'type', { get: () => tipo, set: v => { tipo = v; n._prop('type', v); } });
    n._param('frequency', 350, 0, this.sampleRate / 2); n._param('Q', 1, -NAT_MAXF, NAT_MAXF); n._param('gain', 0, -NAT_MAXF, 1541); n._param('detune', 0, -153600, 153600);
    n.getFrequencyResponse = (fr, mag, fase) => {
      const [b0, b1, b2, a1, a2] = natBiquadCoef(tipo, this.sampleRate, n.frequency.value, n.Q.value, n.gain.value, n.detune.value);
      for (let i = 0; i < fr.length; i++) {
        const w = Math.PI * fr[i] / (this.sampleRate / 2);
        if (!(w >= 0 && w <= Math.PI)) { mag[i] = NaN; fase[i] = NaN; continue; }
        const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
        const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
        const d = dr * dr + di * di, rr = (nr * dr + ni * di) / d, ri = (ni * dr - nr * di) / d;
        mag[i] = Math.hypot(rr, ri); fase[i] = Math.atan2(ri, rr);
      }
    };
    return n;
  }
  createChannelSplitter(k = 6) { return new NodoNativo(this, 'splitter', { numberOfOutputs: k }, 1, k, { channelCount: k, channelCountMode: 'explicit', channelInterpretation: 'discrete' }); }
  createChannelMerger(k = 6) { return new NodoNativo(this, 'merger', { numberOfInputs: k }, k, 1, { channelCount: 1, channelCountMode: 'explicit' }); }
  createWaveShaper() {
    const n = new NodoNativo(this, 'shaper', {}, 1, 1); let curva = null, ov = 'none';
    Object.defineProperty(n, 'curve', { get: () => curva, set: v => { curva = v ? Float32Array.from(v) : null; n._prop('curve', curva); } });
    Object.defineProperty(n, 'oversample', { get: () => ov, set: v => { ov = v; n._prop('oversample', v); } });
    return n;
  }
  createConvolver() {
    const n = new NodoNativo(this, 'convolver', {}, 1, 1, { channelCount: 2, channelCountMode: 'clamped-max' }); let b = null, nz = true;
    /* Como en Web Audio, `normalize` vale lo que valga al poner el búfer. */
    Object.defineProperty(n, 'normalize', { get: () => nz, set: v => { nz = !!v; n._prop('normalize', nz); } });
    Object.defineProperty(n, 'buffer', { get: () => b, set: v => { b = v; n._prop('buffer', v ? this._buf(v) : null); } });
    return n;
  }
  createAnalyser() { return new AnalizadorNativo(this, {}); }
  createConstantSource() { const n = new FuenteNativa(this, 'constant', {}); n._param('offset', 1, -NAT_MAXF, NAT_MAXF); return n; }
  createOscillator() {
    const n = new FuenteNativa(this, 'osc', {}); let tipo = 'sine';
    Object.defineProperty(n, 'type', { get: () => tipo, set: v => { tipo = v; n._prop('type', v); } });
    n._param('frequency', 440, -this.sampleRate / 2, this.sampleRate / 2); n._param('detune', 0, -153600, 153600);
    n.setPeriodicWave = () => { console.info('motor nativo · todavía no se imita: setPeriodicWave'); };
    return n;
  }
  createBufferSource() {
    const n = new FuenteNativa(this, 'bufsrc', {}); let b = null, loop = false, ls = 0, le = 0;
    Object.defineProperty(n, 'buffer', { get: () => b, set: v => { b = v; n._prop('buffer', v ? this._buf(v) : null); } });
    Object.defineProperty(n, 'loop', { get: () => loop, set: v => { loop = !!v; n._prop('loop', loop); } });
    Object.defineProperty(n, 'loopStart', { get: () => ls, set: v => { ls = +v; n._prop('loopStart', ls); } });
    Object.defineProperty(n, 'loopEnd', { get: () => le, set: v => { le = +v; n._prop('loopEnd', le); } });
    n._param('playbackRate', 1, -NAT_MAXF, NAT_MAXF, 'k-rate'); n._param('detune', 0, -NAT_MAXF, NAT_MAXF, 'k-rate');
    return n;
  }
  createMediaStreamSource(stream) { const n = new NodoNativo(this, 'mstream', {}, 0, 1); n.mediaStream = stream; return n; }
  createBuffer(c, l, sr) { return new AudioBuffer({ numberOfChannels: c, length: l, sampleRate: sr }); }
  decodeAudioData(ab, ok, ko) {
    const p = new OfflineAudioContext(1, 1, this.sampleRate).decodeAudioData(ab);
    if (ok || ko) p.then(ok, ko);
    return p;
  }
  /* Un AudioBuffer va al motor una vez (sus canales, copiados) y después se
     nombra por su número. Si la página lo cambia por dentro después de
     ponerlo en un nodo, el motor no se entera: igual que no debería
     hacerse en Web Audio. */
  _buf(b) {
    let id = this._bufs.get(b);
    if (id) return id;
    id = ++this._nbuf; this._bufs.set(b, id);
    const nc = b.numberOfChannels, n = b.length;
    this._audioCola = (this._audioCola || 0) + n * nc * 4;
    /* EL AUDIO GRANDE, POR TROZOS: se copia al salir, trozo a trozo (_trozos). */
    if (n * nc > ContextoNativo.TROZO) { this._grandeCola = true; this._enviar({ o: 'buf', id, __grande: b }); return id; }
    const c = []; for (let k = 0; k < nc; k++) c.push(b.getChannelData(k).slice());
    this._enviar({ o: 'buf', id, c, sr: b.sampleRate }, c.map(x => x.buffer));
    return id;
  }
  /* AUDIO COMPARTIDO (19-dic-2026): el número de un AudioBuffer en el motor,
     para que un lector de audio lo lea de ahí (grafo.js, bufDeRef) en vez de
     recibir sus canales copiados. Cuando la página lo suelta del todo (ya no
     está en BUFFERS ni en ningún nodo), el motor lo olvida (`bufFuera`); los
     lectores que lo tienen siguen con sus vistas. Sólo para los que pasan por
     aquí: un AudioBuffer de usar y tirar de un AudioBufferSourceNode no. */
  _bufRef(b) {
    const id = this._buf(b);
    if (!this._bufsRef) {
      this._bufsRef = new WeakSet();
      this._bufsFin = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry(x => { try { this._enviar({ o: 'bufFuera', id: x }); } catch (e) { globalThis.calla?.(e) } }) : null;
    }
    if (!this._bufsRef.has(b)) { this._bufsRef.add(b); if (this._bufsFin) this._bufsFin.register(b, id); }
    return id;
  }
  /* Los canales de entrada del aparato del motor (fase 3d): ver natAbrirEntrada. */
  __entrada(canales) { return new NodoNativo(this, 'entrada', { canales }, 0, 1); }
  /* La lista de aparatos de Core Audio, por el motor que suena. */
  __aparatos() {
    return new Promise(ok => { this._aparatos = ok; this._enviar({ o: 'aparatos' }); setTimeout(() => { if (this._aparatos === ok) { this._aparatos = null; ok([]); } }, 3000); });
  }
  /* (6k) Las entradas de otro aparato, por el motor (ver natAbrirAparato):
     abrirlo (contesta con sus canales y su frecuencia), el nodo que las saca
     (de ninguna pista, aunque se cree mientras se monta una) y cerrarlo. */
  __abrirAparato(uid) {
    const es = this._apEsperas || (this._apEsperas = new Map()), ref = (this._apSig = (this._apSig || 0) + 1);
    return new Promise((ok, ko) => {
      es.set(ref, { ok, ko });
      this._enviar({ o: 'abrirAparato', uid, ref });
      setTimeout(() => { if (es.delete(ref)) ko(new Error(T('el motor no contesta'))); }, 6000);
    });
  }
  __cerrarAparato(uid) { this._enviar({ o: 'cerrarAparato', uid }); }
  __entradaAparato(uid, canales) {
    const p = this._pista; this._pista = null;
    try { return new NodoNativo(this, 'entradaAparato', { uid, canales, channelCount: canales, channelCountMode: 'explicit' }, 0, 1); }
    finally { this._pista = p; }
  }
  /* El AudioWorkletNode de este contexto (ver `nuevoWorklet`). */
  /* Un plugin (fase 5): su nodo en el motor lanza el ayudante; el puerto
     lleva las órdenes (ventana, estado) y trae lo que cuenta. */
  __plugin(opts) {
    /* Dos entradas: la señal y la cadena lateral (fase 5c). */
    /* (fase 6l) y una salida más por cada bus de más de un instrumento (`aux`) */
    const n = new NodoNativo(this, 'plugin', Object.assign({ channelCount: 2, channelCountMode: 'explicit' }, opts || {}), 2, 1 + (opts && Array.isArray(opts.aux) ? opts.aux.length : 0));
    n.port = new PuertoNativo(n);
    return n;
  }
  __worklet(nombre, opts) {
    const o = Object.assign({ numberOfInputs: 1, numberOfOutputs: 1 }, opts || {}, { nombre });
    const n = new NodoNativo(this, 'worklet', o, o.numberOfInputs, o.numberOfOutputs);
    n.port = new PuertoNativo(n); n.onprocessorerror = null;
    n.parameters = new Map();
    for (const d of natDescriptores().get(nombre) || []) {
      const v = o.parameterData && o.parameterData[d.name] != null ? o.parameterData[d.name] : (d.defaultValue ?? 0);
      n.parameters.set(d.name, new ParamNativo(n, d.name, v, d.minValue ?? -NAT_MAXF, d.maxValue ?? NAT_MAXF, d.automationRate || 'a-rate'));
    }
    return n;
  }
}
/* EL AUDIO GRANDE, POR TROZOS: muestras de un canal por trozo (32 MB) y lo
   que puede llevar de audio un lote (64 MB). Las pruebas los bajan. */
ContextoNativo.TROZO = 1 << 23;
ContextoNativo.LOTE = 64 << 20;
/* El motor de DAWning para Mac: la carcasa da un MessagePort que llega
   directo al proceso del motor (`window.dawningNativo.abrirMotor`, que lo
   manda a la página con un postMessage). Se abre el aparato —el bloque de
   proceso es su buffer—, se le pasa WORKLET_SRC y se monta el contexto. */
async function abrirContextoNativo() {
  const N = window.dawningNativo;
  if (!N || typeof N.abrirMotor !== 'function') throw new Error(T('el motor nativo sólo existe en DAWning para Mac'));
  /* (3-dic-2026) Con una carcasa de 2026.12.03 o después, los motores de
     exportar llegan marcados (`aparte`): éste no coge uno de ésos. */
  const marca = (N.version || '') >= '2026.12.03';
  const puerto = await new Promise((ok, ko) => {
    const f = e => { if (e.source === window && e.data && e.data.dawningMotor && !(marca && e.data.aparte) && e.ports && e.ports[0]) { removeEventListener('message', f); ok(e.ports[0]); } };
    addEventListener('message', f);
    N.abrirMotor();
    setTimeout(() => { removeEventListener('message', f); ko(new Error(T('el motor no contesta'))); }, 8000);
  });
  let alRec = null; const pend = [];
  puerto.onmessage = e => { if (alRec) alRec(e.data); else pend.push(e.data); };
  puerto.postMessage({ o: 'abrir', buffer: AUD.motorBuffer || 128, sr: AUD.sr, aparato: AUD.motorAparato || '', hilos: AUD.motorHilos || 0, adelantoMs: AUD.motorAdelanto || 0 });
  const ab = await new Promise((ok, ko) => {
    alRec = m => { if (m && m.t === 'abierto') ok(m); else if (m && m.t === 'fallo') ko(new Error(m.e)); };
    setTimeout(() => ko(new Error(T('el motor no abre el aparato'))), 8000);
  });
  alRec = null;
  puerto.postMessage({ o: 'src', src: WORKLET_SRC });
  const tr = { enviar: m => puerto.postMessage(m), alRecibir: f => { alRec = f; pend.splice(0).forEach(f); } };
  const c = new ContextoNativo({ sampleRate: ab.sr, bloque: ab.B, salidas: ab.salidas, latSalida: ab.latSalida, tr });
  c.motorInfo = ab;
  if (ab.nucleos) NAT_NUCLEOS = ab.nucleos;
  const fallo = c._llega.bind(c);
  c._llega = m => {
    if (m && m.t === 'fallo') { toast(T('Motor nativo: ') + m.e, 8000); if (m.caido) reabrirAudio('caido', c); return; }
    if (m && m.t === 'aparatoPerdido') { reabrirAudio(m.por, c, m.aparato); return; }      // (26-dic-2026) ver EL AUDIO, OTRA VEZ
    fallo(m);
  };
  return c;
}
/* (6f) LAS PISTAS EN DIRECTO, para el procesado anticipado: las armadas y
   las que escuchan su entrada y, si no hay ninguna armada, la seleccionada
   (decidido con Lord Labsubs, 3-dic-2026). Lo que se toca en ellas tiene que
   sonar ya, así que el motor no las calcula por delante; ni lo que comparte
   hilo con ellas o cuelga de ellas, que eso lo decide él. Se mira en cada
   fotograma y en cada pulso del reloj, y al motor sólo sale algo si la lista
   cambia (ContextoNativo.directas). Sin adelanto, nada.
   (15-dic-2026, Lord Labsubs: «Sólo mientras le llegue MIDI») La
   seleccionada, sólo MIENTRAS SE TOCA: desde que le llega algo de un teclado,
   el Push, TouchDAWn o una Mackie (`midiAPista` llama a `natDirectas(id)`) hasta
   NAT_TOCADA_MS después del último mensaje. Al paso, una seleccionada con
   una cadena de plugins larga no llegaba a 96 kHz/64 y el motor tenía que
   callarla algún bloque (clics sueltos con 40 Softube, cola 484); escuchando
   o mezclando, va por delante como las demás. La primera nota, mientras
   cambia (la gracia de reparto.js, 300 ms), puede sonar hasta el adelanto
   tarde. Las armadas y las que escuchan su entrada, siempre al paso.
   (16-dic-2026, Lord Labsubs: «tener armadas 5 pistas debería ser un entorno
   de trabajo habitual») ARMADA YA NO ES AL PASO. Con cinco Drum Aux armadas
   (peakproject) iban al paso PeakDrums, las cinco y su grupo, en cadena, y a
   96 kHz/64 salían 911 bloques tarde en dos minutos. Lo que de verdad tiene
   que sonar ya:
   · lo que escucha su entrada (`input.mon`), y lo que lee la entrada del
     aparato, que reparto.js pone al paso él solo (`uEntrada`): grabar una
     batería acústica con la escucha apagada va al paso igual, cada pista en
     su hilo y en paralelo, sin arrastrar a nadie más;
   · la pista MIDI armada que recibe el teclado (la primera, `midiAPista`),
     siempre, para que la primera nota no llegue tarde;
   · la seleccionada mientras se toca, como el 15-dic.
   Una Drum Aux o un grupo armados graban su señal INTERNA, que no se toca:
   van por delante, y el grabador apunta por el reloj de su unidad (grafo.js,
   `Grabador.procesar(f0)`), así que la toma cae en su sitio. */
const NAT_TOCADA_MS = 10000;
let NAT_TOCADA = { id: null, hasta: 0 };
function natDirectas(tocada) {
  if (tocada != null) {
    const nueva = NAT_TOCADA.id !== tocada || performance.now() > NAT_TOCADA.hasta;
    NAT_TOCADA = { id: tocada, hasta: performance.now() + NAT_TOCADA_MS };
    if (!nueva) return;
  }
  if (!ctx || !ctx.__nativo || !ctx.motorInfo || !ctx.motorInfo.adelanto) return;
  const l = [];
  for (const t of P.tracks) if (t.input && t.input.mon) l.push(t.id);
  const teclado = P.tracks.find(x => x.arm && x.type === 'midi');          // a la que va el teclado (midiAPista)
  if (teclado && !l.includes(teclado.id)) l.push(teclado.id);
  if (!teclado) { const s = P.tracks[V.selTrack]; if (s && !l.includes(s.id) && NAT_TOCADA.id === s.id && performance.now() <= NAT_TOCADA.hasta) l.push(s.id); }
  ctx.directas(l);
}
/* EL MOTOR DE EXPORTAR, YA ABIERTO (5-dic-2026, fase 6s del Mac). Abrir un
   motor de exportar cuesta unos 0,2 s: el proceso, sus hilos y WORKLET_SRC
   cargado en cada uno (6q). Para no pagarlos en cada stem o en cada pista que
   se congela, Exportar prepara uno al abrirse y, mientras se exporte, siempre
   hay otro esperando: se pide en cuanto `OACMotor` se lleva el que había. Si
   en NAT_EXP_VIVO_MS nadie exporta, se cierra. Cada motor sirve para UN
   render y se cierra al acabar, como antes: el de reserva es uno nuevo, así
   que lo exportado es lo mismo, bit a bit, con reserva o sin ella.
   Los motores aparte que manda la carcasa se reparten EN ORDEN
   (`natExpPuerto`): dos peticiones a la vez no se quedan con el mismo puerto.
   Con una carcasa de antes de 2026.12.03 (sin la marca `aparte`), nada de
   esto: cada `OACMotor` abre el suyo, como entonces. */
const NAT_EXP_VIVO_MS = 30000;
const NAT_EXP = { res: null, reloj: 0, cola: [], oyendo: false };
function natExpPuede() {
  const N = window.dawningNativo;
  return !!(N && typeof N.abrirMotor === 'function' && (N.version || '') >= '2026.12.03');
}
function natExpPuerto() {
  const N = window.dawningNativo;
  if (!NAT_EXP.oyendo) {
    NAT_EXP.oyendo = true;
    addEventListener('message', e => {
      if (e.source !== window || !e.data || !e.data.dawningMotor || !e.data.aparte || !e.ports || !e.ports[0]) return;
      const w = NAT_EXP.cola.shift();
      if (w) w(e.ports[0]); else { try { e.ports[0].postMessage({ o: 'cerrar' }); } catch (x) { globalThis.calla?.(x) } }
    });
  }
  return new Promise((ok, ko) => {
    let hecho = false;
    NAT_EXP.cola.push(p => {
      if (hecho) { try { p.postMessage({ o: 'cerrar' }); } catch (x) { globalThis.calla?.(x) } return; }   // llegó tarde: no lo quiere nadie
      hecho = true; ok(p);
    });
    N.abrirMotor({ aparte: true });
    setTimeout(() => { if (!hecho) { hecho = true; ko(new Error(T('el motor no contesta'))); } }, 8000);
  });
}
/* Un motor de exportar abierto a `sr`, con los hilos de Audio ▸ Ajustes y el
   WORKLET_SRC: la promesa de su puerto (null si no se ha podido). */
function natExpAbrir(sr, hilos) {
  return natExpPuerto().then(p => {
    p.postMessage({ o: 'offline', sr, B: 128, hilos });
    p.postMessage({ o: 'src', src: WORKLET_SRC });
    return p;
  });
}
function natExpVivo() {
  clearTimeout(NAT_EXP.reloj);
  NAT_EXP.reloj = setTimeout(natExpSoltar, NAT_EXP_VIVO_MS);
}
function natExpPreparar(sr) {
  if (!exportarConMotor() || !natExpPuede() || !(sr > 0)) return;
  const hilos = AUD.motorHilos || 0, r = NAT_EXP.res;
  if (r && r.sr === sr && r.hilos === hilos) { natExpVivo(); return; }
  natExpSoltar();
  const res = { sr, hilos, listo: null };
  res.listo = natExpAbrir(sr, hilos).then(p => {
    if (NAT_EXP.res !== res && !res.tomado) { try { p.postMessage({ o: 'cerrar' }); } catch (x) { globalThis.calla?.(x) } return null; }
    return p;
  }).catch(e => { console.warn('motor nativo · el de exportar de reserva:', e); if (NAT_EXP.res === res) NAT_EXP.res = null; return null; });
  NAT_EXP.res = res;
  natExpVivo();
}
function natExpSoltar() {
  clearTimeout(NAT_EXP.reloj); NAT_EXP.reloj = 0;
  const r = NAT_EXP.res; NAT_EXP.res = null;
  if (r) r.listo.then(p => { if (p) try { p.postMessage({ o: 'cerrar' }); } catch (x) { globalThis.calla?.(x) } });
}
/* Lo que se lleva `OACMotor`: la reserva, si es de esta frecuencia y de estos
   hilos, o null. El render pide otra en cuanto ha cargado lo suyo. */
function natExpTomar(sr) {
  const r = NAT_EXP.res;
  if (!r || r.sr !== sr || r.hilos !== (AUD.motorHilos || 0)) return null;
  r.tomado = true; NAT_EXP.res = null;
  return r.listo;
}
try { addEventListener('pagehide', () => natExpSoltar()); } catch (e) { globalThis.calla?.(e) }
/* EXPORTAR CON EL MOTOR (fase 4d). Un OfflineAudioContext hecho con un motor
   nativo aparte: `{o:'offline'}` en vez de `{o:'abrir'}` (sin aparato ni
   reloj), y el render por tramos —`{o:'render', bloques}`, que el motor
   calcula con todos sus hilos lo más deprisa que puede—, con las paradas de
   `suspend` que usa renderRangoEn para la automatización y el progreso. Las
   órdenes esperan en `cola` a que llegue el puerto. `close()` cierra ese
   motor. Es el OACNativo del banco, con el motor de verdad. */
function OACMotor(n, length, sr) {
  if (n && typeof n === 'object') { length = n.length; sr = n.sampleRate; n = n.numberOfChannels; }
  const N = window.dawningNativo;
  let puerto = null, alRec = null, espera = null, fallo = null;
  const cola = [];
  /* Sin lista de transferencia: el puerto va a otro proceso, que no puede
     quedarse con la memoria de la página (se copia; un ArrayBuffer en la
     lista hacía fallar el lote entero). Igual que el transporte del motor
     que suena (`abrirContextoNativo`). */
  const tr = {
    enviar: m => { if (puerto) puerto.postMessage(m); else cola.push(m); },
    alRecibir: f => { alRec = f; }
  };
  /* EL MOTOR QUE SUENA NO SE CIERRA (3-dic-2026). La carcasa sólo tenía un
     motor a la vez, y el de exportar cerraba el que suena: al acabar,
     DAWning no sonaba (Lord Labsubs). Ahora éste se pide APARTE; con una
     carcasa de antes de 2026.12.03 la marca no llega y se coge como antes. */
  const marca = (N.version || '') >= '2026.12.03';
  /* (6s) El de reserva, ya abierto y con el WORKLET_SRC, si lo hay (ver EL
     MOTOR DE EXPORTAR, YA ABIERTO); si no, uno nuevo. */
  const hilos = AUD.motorHilos || 0;
  const reserva = marca ? natExpTomar(sr) : null;
  let abierto = false;
  const nuevo = () => marca ? natExpAbrir(sr, hilos).then(p => { abierto = true; return p; }) : new Promise((ok, ko) => {
    const f = e => { if (e.source === window && e.data && e.data.dawningMotor && (!marca || e.data.aparte) && e.ports && e.ports[0]) { removeEventListener('message', f); ok(e.ports[0]); } };
    addEventListener('message', f);
    N.abrirMotor({ aparte: true });
    setTimeout(() => { removeEventListener('message', f); ko(new Error(T('el motor no contesta'))); }, 8000);
  });
  const listo = (reserva ? reserva.then(p => p ? (abierto = true, p) : nuevo()) : nuevo()).then(p => {
    p.onmessage = e => {
      const m = e.data;
      if (m && m.t === 'render') { const r = espera; espera = null; if (r) r.ok(m); return; }
      if (m && m.t === 'fallo') { fallo = new Error(m.e); if (espera) { const r = espera; espera = null; r.ko(fallo); } return; }
      if (m && m.t === 'abierto') return;
      if (alRec) alRec(m);
    };
    if (!abierto) { p.postMessage({ o: 'offline', sr, B: 128, hilos }); p.postMessage({ o: 'src', src: WORKLET_SRC }); }
    puerto = p;
    /* (6s) El de reserva para el render siguiente (el próximo stem), cuando
       éste ya ha cargado lo suyo: los dos a la vez se quitarían núcleos. */
    if (marca) setTimeout(() => natExpPreparar(sr), 250);
    for (const m of cola.splice(0)) p.postMessage(m);
  });
  const ctx = new ContextoNativo({ sampleRate: sr, bloque: 128, manual: true, tr });
  ctx.length = length;
  ctx._render = bloques => new Promise((ok, ko) => { if (fallo) return ko(fallo); espera = { ok, ko }; ctx._vaciar(); tr.enviar({ o: 'render', bloques }); });
  const paradas = new Map();
  let reanudar = null;
  ctx.suspend = t => {
    const f = Math.round(t * sr / 128) * 128;
    return new Promise((res, rej) => { if (paradas.has(f)) rej(new Error('ya hay una parada en ese instante')); else paradas.set(f, res); });
  };
  ctx.resume = () => { if (reanudar) { const r = reanudar; reanudar = null; r(); } return Promise.resolve(); };
  const cerrar = ctx.close.bind(ctx);
  let cerrado = false;
  ctx.close = async () => { if (cerrado) return; cerrado = true; try { await cerrar(); } catch (e) { globalThis.calla?.(e) } };
  ctx.startRendering = async () => {
    await listo;
    const outs = []; for (let c = 0; c < n; c++) outs.push(new Float32Array(length));
    let f = 0;
    while (f < length) {
      if (paradas.has(f)) { const res = paradas.get(f); paradas.delete(f); await new Promise(r => { reanudar = r; res(); }); }
      const prox = [...paradas.keys()].filter(x => x > f).sort((a, b) => a - b)[0];
      const hasta = Math.min(length, prox != null ? prox : length);
      const bloques = Math.max(1, Math.ceil((hasta - f) / 128));
      const o = await ctx._render(bloques);
      for (let c = 0; c < n; c++) { const s = o.c[c] || o.c[0]; if (s) outs[c].set(s.subarray(0, Math.min(s.length, length - f)), f); }
      f += bloques * 128;
    }
    await ctx.close();
    const b = new AudioBuffer({ numberOfChannels: n, length, sampleRate: sr });
    outs.forEach((d, c) => b.copyToChannel(d, c));
    return b;
  };
  return ctx;
}
/* ¿Se exporta con el motor? Con Motor = Nativo, en DAWning para Mac. */
function exportarConMotor() {
  return AUD.motor === 'nativo' && !!window.dawningNativo && typeof window.dawningNativo.abrirMotor === 'function';
}
/* Los aparatos de Core Audio para el diálogo de Audio: los del motor que
   suena o, con el de Chrome, los de un motor que se abre sólo para leerlos. */
async function natAparatos() {
  if (ctx && ctx.__nativo) return ctx.__aparatos();
  const N = window.dawningNativo;
  if (!N || !N.abrirMotor) return [];
  return new Promise(ok => {
    const f = e => {
      if (e.source !== window || !e.data || !e.data.dawningMotor || e.data.aparte || !e.ports || !e.ports[0]) return;   // (6s) uno aparte es de exportar
      removeEventListener('message', f);
      const p = e.ports[0];
      p.onmessage = ev => { if (ev.data && ev.data.t === 'aparatos') { if (ev.data.nucleos) NAT_NUCLEOS = ev.data.nucleos; ok(ev.data.l || []); p.postMessage({ o: 'cerrar' }); } };
      p.postMessage({ o: 'aparatos' });
    };
    addEventListener('message', f);
    N.abrirMotor();
    setTimeout(() => { removeEventListener('message', f); ok([]); }, 5000);
  });
}
/* ==== FIN DEL MOTOR NATIVO · EL CONTEXTO ==== */

function nuevoWorklet(ctx, nombre, opts) {
  /* En el contexto del motor nativo, su propio nodo (ver MOTOR NATIVO · EL CONTEXTO). */
  const n = ctx.__nativo ? ctx.__worklet(nombre, opts) : new AudioWorkletNode(ctx, nombre, opts);
  if (WK_DUENO) WK_DUENO.push(n);        // ver WK_DUENO: para poder matarlo después
  // sólo se registran los contextos offline: el contexto en vivo reconstruye
  // nodos continuamente y la lista crecería sin fin
  if (esFueraDeLinea(ctx)) {
    let l = WK_NODOS.get(ctx);
    if (!l) WK_NODOS.set(ctx, l = []);
    l.push(n);
  }
  return n;
}
/* ----------------------------------------------------------------------------
   UN EFECTO DE WORKLET, ESTÉREO Y DE UN SOLO NODO
   El grafo que repiten casi todos los efectos: un nodo con una entrada, una
   salida y dos canales EXPLÍCITOS, y un `set()` que manda el parámetro por el
   puerto. `host` lo pasan los que se sincronizan al tempo y trae el `retune()`
   puesto —y llamado—, que es lo que hace que un LFO sincronizado sepa a qué
   tempo va desde el primer bloque.

   `WK_ESTEREO` va suelto para los seis que necesitan el nodo EN LA MANO —EQ4
   y Filtr le cuelgan un analizador o un segundo nodo, WS01/W y BeatFlux leen
   sus AudioParams, EQDyn y Limitor se quedan con un medidor—: no caben en el
   molde, pero las opciones son las mismas y escribirlas catorce veces son
   catorce sitios donde perder un `channelCountMode` y quedarse en mono sin
   que nadie lo note. No da error, no falla ninguna prueba y el efecto suma
   los dos canales.
   -------------------------------------------------------------------------- */
const WK_ESTEREO = Object.freeze({
  numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
  channelCount: 2, channelCountMode: 'explicit'
});
/* `nace`, si viene, son las `processorOptions`: lo que el procesador tiene que
   saber ANTES de su primer bloque, porque un mensaje puede cruzar un bloque
   tarde. RetrAmp manda ahí su modelo y sus mandos. */
function buildWorkletEstereo(ctx, nombre, host, nace) {
  const nodo = nuevoWorklet(ctx, nombre, nace ? Object.assign({ processorOptions: nace }, WK_ESTEREO) : WK_ESTEREO);
  const h = {
    in: nodo, out: nodo, node: nodo,
    set(k, v) { nodo.port.postMessage({ t: 'p', k, v: +v }); }
  };
  if (host) {
    h.retune = () => nodo.port.postMessage(
      { t: 'p', k: 'bpm', v: host.bpm ? host.bpm() : 120 });
    h.retune();
  }
  return h;
}
})(); // ── fin de los nombres propios
