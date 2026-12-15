/* ============================ PEAKMOD ============================
   Un modulador de la familia de LeFou con los moduladores de BouncingGrooves,
   que son los de Peaks —Mutable Instruments, Émilie Gillet— en la versión
   Dead Man's Catch de su firmware —Tim Churches—. Lo pidió Lord Labsubs el
   25-sep-2026, con la lista de once: Looping Envelope, Bouncing Ball, los dos
   FM LFO, los dos Wave-shape LFO, el PLO, el Mini Sequencer, el Mod
   Sequencer, el Pulse Shaper y los Bytebeats. El mismo día pidió los ocho
   que faltaban para tener los diecinueve de BouncingGrooves: Envelope ADSR,
   Dual Attack, Repeating Attack, Randomised AD, LFO, Tap LFO, Turing Machine
   y Pulse Randomizer.

   NO ESTÁN REESCRITOS. Es el mismo binario de WebAssembly que suena en
   PeakDrums —`PKD_WASM_B64`, el firmware compilado—, sólo que aquí corre en
   el HILO PRINCIPAL y no en un worklet: un modulador de la familia no toca
   la señal, calcula un número cada 5 ms y lo escribe por la vía de la
   automatización (ver LEFO). El texto del binario vive UNA vez, en el
   worklet, y de ahí se lee (`pmxB64`): copiar 120 kB de base64 para tener
   dos iguales es invitar a que un día no lo sean.

   EL MÓDULO VA A 48 kHz, como Peaks y como BouncingGrooves, con la
   frecuencia del contexto que sea: sus tablas —tiempos de envolvente,
   frecuencias de LFO— están calculadas para esa velocidad. En cada tic se le
   piden las muestras que caben en el tiempo transcurrido, en bloques de 4
   como en el módulo, con la PUERTA calculada muestra a muestra desde la
   posición del transporte. Lo que se lee es la última muestra —en el Pulse
   Shaper, el máximo del tramo con una caída de 10 ms, porque un pulso corto
   puede caer entero entre dos lecturas y leyendo la última se perdería—, llevada a ±1 con el
   factor de cada modulador (`norm`) y a 0…1 en los unipolares. Es la cuenta
   de BouncingGrooves, `Canal.render`, salvo esa caída: allí es de 30 ms
   porque su tramo es de 0,67 ms, y aquí el máximo ya se toma sobre los 5 ms
   del tic; con 30 los pulsos de una ráfaga —a 16 ms uno de otro con los
   mandos de fábrica— se fundían en uno.

   DOS INSTANCIAS del módulo, cada una con cuarenta procesadores: una para lo
   que suena (`PMX.vivo`) y otra para exportar (`PMX.off`). La de exportar se
   devuelve a su estado de recién creada antes de cada render —se guarda una
   copia de su memoria al nacer y se vuelca encima—, así que exportar dos
   veces da dos veces lo mismo, también en los moduladores aleatorios: el
   generador de números de Peaks es uno para todo el módulo y vive en esa
   memoria. Lo que suena en vivo es aleatorio de verdad.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pmxVivo, pmxOffline, pmxOfflineReinicio, pmxCorre, pmxPonerTipo, pmxParams });
Object.defineProperties(globalThis, { PMX_SR: { get: () => PMX_SR, enumerable: true, configurable: true }, PMX_HIST: { get: () => PMX_HIST, enumerable: true, configurable: true }, PMX_PUERTA: { get: () => PMX_PUERTA, enumerable: true, configurable: true }, PMX_FN: { get: () => PMX_FN, enumerable: true, configurable: true }, PMX_TIPOS: { get: () => PMX_TIPOS, enumerable: true, configurable: true }, PMX_ORDEN: { get: () => PMX_ORDEN, enumerable: true, configurable: true }, pmxTipo: { get: () => pmxTipo, enumerable: true, configurable: true }, pmxLfoHz: { get: () => pmxLfoHz, enumerable: true, configurable: true }, PMX_FORMAS: { get: () => PMX_FORMAS, enumerable: true, configurable: true }, PMX_FMT: { get: () => PMX_FMT, enumerable: true, configurable: true }, PMX: { get: () => PMX, enumerable: true, configurable: true }, WS_NOM: { get: () => WS_NOM, enumerable: true, configurable: true }, BF_NOM: { get: () => BF_NOM, enumerable: true, configurable: true } });
const PMX_SR = 48000;
const PMX_DEC = 240;                 // una muestra de la historia cada 5 ms
const PMX_HIST = 480;                // 2,4 s de historia para el visor
const PMX_PUERTA = 0.5;              // la puerta, abierta media División
/* Los números de `ProcessorFunction` de peaks/processors.h, los que recibe
   `dmc_function`. Los diecinueve moduladores; los que faltan son los de
   percusión, que están en PeakDrums, y el Number Station, que BouncingGrooves
   tampoco lleva. */
const PMX_FN = { ENV: 0, LFO: 1, TAP_LFO: 2, PULSE_SHAPER: 7, PULSE_RANDOM: 8, MINI_SEQ: 9, BYTEBEATS: 11,
  DUAL_ATTACK: 12, REPEAT_ATTACK: 13, LOOPING_ENV: 14, RANDOM_ENV: 15, BOUNCING_BALL: 16,
  TURING: 19, MOD_SEQ: 20, FMLFO: 21, RFMLFO: 22, WSMLFO: 23, RWSMLFO: 24, PLO: 25 };
/* La tabla de BouncingGrooves (`MODULADORES`): los once primeros en el orden
   de la primera petición y los ocho de la segunda DETRÁS, porque lo que se
   guarda es el ÍNDICE —`tipo`— y un proyecto con un Bytebeats tiene que
   seguir abriendo con un Bytebeats. El orden en que se ENSEÑAN es otro, el de
   BouncingGrooves: `PMX_ORDEN`. Cambia el formato del reloj: allí `div` son pulsos y
   aquí es el índice de `LEFO_DIV`, la lista de divisiones de la casa. Y el
   reloj «inicio de la caída» de allí —propio de su juego de pelotas— es aquí
   LIBRE en los LFO, que corren a su frecuencia sin que nada los reinicie.
     fam  → 'pulse' se lee con retención; el resto, la última muestra.
     uni  → salida de 0 a 1: empuja en un solo sentido.
     norm → lo que lleva la salida de Peaks a ±1.
   SIN MANDO DE PUERTA, aunque BouncingGrooves lo lleva: medido con los once,
   el largo de la puerta no cambia NADA —ni las envolventes ni la pelota ni
   los secuenciadores miran cuándo se cierra, sólo cuándo se abre—, y un mando
   que no hace nada no se enseña. La puerta se queda abierta media División
   (`PMX_PUERTA`), que deja un flanco limpio hasta en 1/32.
   LA PROFUNDIDAD de los FM LFO y de los Wave-shape LFO es BIPOLAR, con el
   cero en el centro —medido: a 32768 el LFO va exacto a los hercios de su
   mando, y a los dos lados se aparta—. BouncingGrooves la enseña en tanto
   por ciento desde abajo; aquí se lee ±, que es lo que hace el firmware. Los
   valores de fábrica son los suyos. La del PLO sí va de cero arriba. */
const PMX_TIPOS = [
  { id: 'lenv', n: 'Looping Envelope', g: 'Envolventes', fn: PMX_FN.LOOPING_ENV, fam: 'env', uni: 1, norm: 1,
    p: ['Ataque', 'Caída', 'Nivel', 'Liberación'], f: ['t', 't', 'pct', 't'], def: [22000, 26000, 34000, 28000], reloj: 1, div: 2 },
  { id: 'ball', n: 'Bouncing Ball', g: 'Envolventes', fn: PMX_FN.BOUNCING_BALL, fam: 'ball', uni: 1, norm: 1,
    p: ['Gravedad', 'Rebote', 'Altura inicial', 'Velocidad inicial'], f: ['pct', 'pct', 'pct', 'bi'], def: [30000, 56000, 65535, 32768], reloj: 1, div: 2 },
  { id: 'fml', n: 'FM LFO · seno', g: 'LFO', fn: PMX_FN.FMLFO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Frecuencia', 'Forma', 'Frecuencia FM', 'Profundidad FM'], f: ['hz', 'preset', 'hz', 'bi'], def: [22000, 0, 12000, 20000], reloj: 0, div: 2 },
  { id: 'rfml', n: 'FM LFO · aleatorio', g: 'LFO', fn: PMX_FN.RFMLFO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Frecuencia', 'Forma', 'Frecuencia FM', 'Profundidad FM'], f: ['hz', 'preset', 'hz', 'bi'], def: [22000, 0, 14000, 24000], reloj: 0, div: 2 },
  { id: 'wsm', n: 'Wave-shape LFO · seno', g: 'LFO', fn: PMX_FN.WSMLFO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Frecuencia', 'Forma', 'Frecuencia WS', 'Profundidad WS'], f: ['hz', 'wsm', 'hz', 'bi'], def: [20000, 0, 10000, 30000], reloj: 0, div: 2 },
  { id: 'rwsm', n: 'Wave-shape LFO · aleatorio', g: 'LFO', fn: PMX_FN.RWSMLFO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Frecuencia', 'Forma', 'Frecuencia WS', 'Profundidad WS'], f: ['hz', 'wsm', 'hz', 'bi'], def: [20000, 0, 12000, 30000], reloj: 0, div: 2 },
  { id: 'plo', n: 'PLO · lazo de fase', g: 'LFO', fn: PMX_FN.PLO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Relación', 'Forma', 'Frecuencia WS', 'Profundidad WS'], f: ['oct', 'wsm', 'hz', 'pct'], def: [32768, 0, 10000, 0], reloj: 1, div: 2 },
  { id: 'mseq', n: 'Mini Sequencer', g: 'Secuenciadores', fn: PMX_FN.MINI_SEQ, fam: 'seq', uni: 0, norm: 1.6,
    p: ['Paso 1', 'Paso 2', 'Paso 3', 'Paso 4'], f: ['step', 'step', 'step', 'step'], def: [52000, 26000, 44000, 14000], reloj: 1, div: 4 },
  { id: 'mods', n: 'Mod Sequencer', g: 'Secuenciadores', fn: PMX_FN.MOD_SEQ, fam: 'seq', uni: 0, norm: 1,
    p: ['Paso 1 / 5', 'Paso 2 / 6', 'Paso 3 / 7', 'Paso 4 / 8'], f: ['step', 'step', 'step', 'step'], def: [60000, 20000, 48000, 38000], reloj: 1, div: 4 },
  { id: 'psh', n: 'Pulse Shaper', g: 'Secuenciadores', fn: PMX_FN.PULSE_SHAPER, fam: 'pulse', uni: 1, norm: 1.6,
    p: ['Retardo inicial', 'Duración', 'Retardo', 'Repeticiones'], f: ['pct', 'pct', 'pct', 'rep'], def: [2000, 12000, 16000, 24000], reloj: 1, div: 2 },
  { id: 'byte', n: 'Bytebeats', g: 'Secuenciadores', fn: PMX_FN.BYTEBEATS, fam: 'byte', uni: 0, norm: 4,
    p: ['Frecuencia', 'P0', 'P1', 'P2'], f: ['pct', 'pct', 'pct', 'pct'], def: [8000, 20000, 30000, 40000], reloj: 1, div: 4 },
  /* ---- los ocho de la segunda petición ---- */
  { id: 'env', n: 'Envelope ADSR', g: 'Envolventes', fn: PMX_FN.ENV, fam: 'env', uni: 1, norm: 1,
    p: ['Ataque', 'Caída', 'Sostenido', 'Liberación'], f: ['t', 't', 'pct', 't'], def: [16000, 36000, 30000, 38000], reloj: 1, div: 2, puerta: 0.5 },
  { id: 'dual', n: 'Dual Attack', g: 'Envolventes', fn: PMX_FN.DUAL_ATTACK, fam: 'env', uni: 1, norm: 1,
    p: ['Ataque', 'Caída', 'Sostenido', 'Liberación'], f: ['t', 't', 'pct', 't'], def: [18000, 34000, 26000, 36000], reloj: 1, div: 2, puerta: 0.5 },
  { id: 'rep', n: 'Repeating Attack', g: 'Envolventes', fn: PMX_FN.REPEAT_ATTACK, fam: 'env', uni: 1, norm: 1,
    p: ['Ataque', 'Caída', 'Sostenido', 'Liberación'], f: ['t', 't', 'pct', 't'], def: [14000, 26000, 30000, 34000], reloj: 1, div: 1, puerta: 0.6 },
  { id: 'renv', n: 'Randomised AD', g: 'Envolventes', fn: PMX_FN.RANDOM_ENV, fam: 'env', uni: 1, norm: 1,
    p: ['Ataque', 'Caída', 'Aleat. nivel', 'Aleat. caída'], f: ['t', 't', 'pct', 'pct'], def: [8000, 34000, 30000, 30000], reloj: 1, div: 4 },
  { id: 'lfo', n: 'LFO', g: 'LFO', fn: PMX_FN.LFO, fam: 'lfo', uni: 0, norm: 1.6,
    p: ['Frecuencia', 'Forma', 'Parámetro', 'Fase de reinicio'], f: ['hz', 'forma', 'bi', 'bi'], def: [20000, 0, 32768, 32768], reloj: 0, div: 2 },
  { id: 'tap', n: 'Tap LFO', g: 'LFO', fn: PMX_FN.TAP_LFO, fam: 'lfo', uni: 0, norm: 1,
    p: ['Nivel', 'Forma', 'Parámetro', 'Fase de reinicio'], f: ['pct', 'forma', 'bi', 'bi'], def: [65535, 0, 32768, 32768], reloj: 1, div: 3 },
  { id: 'tur', n: 'Turing Machine', g: 'Secuenciadores', fn: PMX_FN.TURING, fam: 'turing', uni: 1, norm: 2.04,
    p: ['Probabilidad', 'Rango', 'Longitud', 'Divisor'], f: ['pct', 'pct', 'tlen', 'div'], def: [14000, 65535, 20000, 0], reloj: 1, div: 5 },
  { id: 'prnd', n: 'Pulse Randomizer', g: 'Secuenciadores', fn: PMX_FN.PULSE_RANDOM, fam: 'pulse', uni: 1, norm: 1.6,
    p: ['Aceptación', 'Repetición', 'Retardo medio', 'Aleat. retardo'], f: ['pct', 'pct', 'pct', 'pct'], def: [40000, 20000, 20000, 30000], reloj: 1, div: 5 }
];
/* El orden del desplegable: el de BouncingGrooves, agrupado. */
const PMX_ORDEN = ['env', 'dual', 'rep', 'lenv', 'renv', 'ball', 'lfo', 'tap', 'fml', 'rfml', 'wsm', 'rwsm', 'plo',
  'mseq', 'mods', 'tur', 'psh', 'prnd', 'byte'].map(id => PMX_TIPOS.findIndex(t => t.id === id));
const pmxTipo = p => PMX_TIPOS[clamp(Math.round(+p.tipo || 0), 0, PMX_TIPOS.length - 1)];

/* ---- lo que dicen los mandos, en las unidades del firmware ----
   Las fórmulas de BouncingGrooves, que a su vez son las de los scripts que
   generan las tablas de Peaks: lo que se lee es lo que hace el módulo. */
/* Tiempos de envolvente: `lut_env_increments`, de 0,5 ms a 8 s con una curva
   de exponente 0,175. */
function pmxEnvSeg(p) {
  const ex = 4294967296, maxI = ex / (0.0005 * PMX_SR), minI = ex / (8 * PMX_SR), g = 0.175;
  const a = Math.pow(maxI, -g), b = Math.pow(minI, -g);
  const inc = Math.pow(a + (b - a) * (p / 65535), -1 / g);
  return ex / (inc * PMX_SR);
}
/* Frecuencia de LFO: `lut_lfo_increments`, exponencial de 1/32 Hz a 160 Hz.
   El recorrido ENTERO del módulo, como pidió Lord Labsubs: por encima de unos
   20 Hz la vía de modulación —un tic cada 5 ms— lo escalona, y la guía lo
   dice. */
const pmxLfoHz = p => (1 / 32) * Math.pow(160 * 32, p / 65535);
const pmxSeg = s => s < 1 ? (s * 1000 < 10 ? (s * 1000).toFixed(1) : Math.round(s * 1000)) + ' ms' : s.toFixed(2) + ' s';
const pmxHz = h => h < 1 ? (1 / h).toFixed(h < 0.1 ? 0 : 1) + ' s/c' : (h < 10 ? h.toFixed(2) : h.toFixed(1)) + ' Hz';
const PMX_PRESETS = ['Seno', 'Triángulo', 'Rampa', 'Cuadrada', 'Escalones', 'Ruido suave', 'Ruido duro'];
const PMX_WSM = ['Seno plegado', 'Seno plegado²', 'Seno saturado', 'Triángulo', 'Rampa', 'Cuadrada', 'Ruido'];
/* Las cinco formas del LFO y el Tap LFO, que no son los siete presets de los
   FM LFO: allí la forma se elige y aquí se DEFORMA con el Parámetro —el
   pliegue del seno, la inclinación del triángulo, el ancho del pulso, los
   escalones, lo suave del ruido—. */
const PMX_FORMAS = ['Seno', 'Triángulo', 'Cuadrada', 'Escalones', 'Ruido'];
const PMX_FMT = {
  pct: p => Math.round(p / 655.35) + ' %',
  bi: p => { const v = Math.round((p - 32768) / 327.67); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' %'; },
  t: p => pmxSeg(pmxEnvSeg(p)),
  hz: p => pmxHz(pmxLfoHz(p)),
  preset: p => T(PMX_PRESETS[Math.min(6, (p * 7) >> 16)]),
  wsm: p => T(PMX_WSM[Math.min(6, (p * 7) >> 16)]),
  oct: p => { const m = (((-32767 + p) << 16) >> 16) >> 13; return (m >= 0 ? '×' + (1 << m) : '÷' + (1 << -m)); },
  rep: p => String(p >> 13),
  forma: p => T(PMX_FORMAS[Math.min(4, (p * 5) >> 16)]),
  tlen: p => (p < 9362 ? 8 : p < 18724 ? 12 : p < 28086 ? 16 : p < 37449 ? 20 : p < 46822 ? 24 : p < 56173 ? 28 : 32) + ' bits',
  div: p => '÷' + ((p >> 13) + 1),
  step: p => { const v = Math.round((p - 32768) / 327.67); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); }
};

/* ---- el módulo ---- */
const PMX = { vivo: null, off: null, est: new Map(), offN: 0, listo: null };
/* El base64 del binario, leído del worklet, que es donde está escrito. */
function pmxB64() {
  const wk = document.getElementById('wk');
  const m = wk && wk.textContent.match(/const PKD_WASM_B64 = '([^']+)'/);
  return m ? m[1] : null;
}
function pmxBytes(t) {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
/* La envoltura, la misma que `PkdDMC` del worklet —que es la `DMC` de
   BouncingGrooves— y además `reinicio()`, que devuelve la instancia entera a
   como nació. */
class PmxDMC {
  constructor(inst) {
    this.x = inst.exports;
    if (this.x.__wasm_call_ctors) this.x.__wasm_call_ctors();
    this.n = this.x.dmc_nproc();
    this.gates = []; this.outs = [];
    this.vistas();
    this.cache = [];
    for (let i = 0; i < this.n; i++) this.cache.push({ fn: -2, idx: -1, p: new Int32Array([-1, -1, -1, -1]) });
    this.roto = new Uint8Array(this.n);
    this.pristino = new Uint8Array(this.x.memory.buffer).slice();
  }
  vistas() {
    this.mem = this.x.memory.buffer;
    for (let i = 0; i < this.n; i++) {
      this.gates[i] = new Uint8Array(this.mem, this.x.dmc_gates(i), 256);
      this.outs[i] = new Int16Array(this.mem, this.x.dmc_outs(i), 256);
    }
  }
  reinicio() {
    if (this.x.memory.buffer !== this.mem) this.vistas();
    new Uint8Array(this.mem).set(this.pristino);
    this.cache.forEach(c => { c.fn = -2; c.idx = -1; c.p.fill(-1); });
    this.roto.fill(0);
  }
  prepara(i, fn, idx) {
    const c = this.cache[i];
    if (c.fn === fn && c.idx === idx) return false;
    this.x.dmc_init(i, idx);
    this.x.dmc_function(i, fn);
    this.x.dmc_mode(i, 0);                   // CONTROL_MODE_FULL: los cuatro mandos
    c.fn = fn; c.idx = idx; c.p.fill(-1);
    this.roto[i] = 0;
    return true;
  }
  param(i, k, v) {
    v = v < 0 ? 0 : v > 65535 ? 65535 : v | 0;
    const c = this.cache[i];
    if (c.p[k] === v) return;
    c.p[k] = v;
    this.roto[i] = 0;
    this.x.dmc_param(i, k, v);
  }
  /* Una trampa de WebAssembly apaga ESE procesador hasta que cambien sus
     mandos; los demás siguen. Bytebeats era el único que las tenía y el
     binario ya las esquiva, así que esto es la red. */
  proceso(i, n) {
    if (this.x.memory.buffer !== this.mem) this.vistas();
    const o = this.outs[i];
    if (this.roto[i]) { o.fill(0); return o; }
    try { this.x.dmc_process(i, n); }
    catch (e) { this.roto[i] = 1; o.fill(0); }
    return o;
  }
}
/* Compilar el binario en el hilo principal tiene que ser ASÍNCRONO: Chrome no
   deja compilar ni instanciar de golpe un módulo de más de 4 kB fuera de un
   worklet. Hasta que está, PeakMod da cero. */
function pmxPreparar() {
  if (PMX.listo) return PMX.listo;
  const b64 = pmxB64();
  if (!b64 || typeof WebAssembly === 'undefined') return (PMX.listo = Promise.resolve(false));
  PMX.listo = WebAssembly.compile(pmxBytes(b64))
    .then(mod => Promise.all([WebAssembly.instantiate(mod, {}), WebAssembly.instantiate(mod, {})]))
    .then(([a, b]) => { PMX.vivo = new PmxDMC(a); PMX.off = new PmxDMC(b); return true; })
    .catch(e => { console.warn('PeakMod: no se pudo preparar el módulo de Peaks', e); return false; });
  return PMX.listo;
}

/* El estado de un PeakMod en una instancia: su procesador, la puerta de la
   muestra anterior, el pulso del tic anterior —para repartir la puerta entre
   las muestras— y la historia que pinta el visor. */
function pmxEstado(dmc, i) {
  return { dmc, i, acc: 0, done: 0, gate: 0, beat: NaN, hold: 0, val: 0,
    hacc: 0, hist: new Float32Array(PMX_HIST), hi: 0 };
}
/* EN VIVO, el estado va por IDENTIFICADOR del dispositivo y no por vía: las
   vías se rehacen cada vez que cambia una ruta, y una envolvente o una
   secuencia que volvieran a empezar por tocar un destino serían un fallo. Un
   procesador por PeakMod, cuarenta por instancia; al acabarse se recogen los
   de los PeakMod que ya no están en el proyecto. */
function pmxVivo(id) {
  let s = PMX.est.get(id);
  if (s) return s;
  const d = PMX.vivo;
  if (!d) return null;
  const libre = () => { const usados = new Set([...PMX.est.values()].map(x => x.i));
    for (let i = 0; i < d.n; i++) if (!usados.has(i)) return i; return -1; };
  let i = libre();
  if (i < 0 && typeof E !== 'undefined' && E && E.autoCanales) {
    const hay = new Set();
    E.autoCanales().forEach(c => devsDe(c, 'audio').forEach(x => { if (x.type === 'peakmod') hay.add(x.id); }));
    /* Las vías hijas (`id|m`) caen con su PeakMod. */
    [...PMX.est.keys()].forEach(k => { if (!hay.has(String(k).split('|')[0])) PMX.est.delete(k); });
    i = libre();
  }
  if (i < 0) return null;
  s = pmxEstado(d, i);
  d.cache[i].fn = -2;                        // a estrenar: que `prepara` lo inicie
  PMX.est.set(id, s);
  return s;
}
/* PARA EXPORTAR, un procesador por vía, repartidos en orden desde el
   principio en cada render: `pmxOfflineReinicio` los devuelve todos. */
function pmxOffline() {
  const d = PMX.off;
  if (!d || PMX.offN >= d.n) return null;
  return pmxEstado(d, PMX.offN++);
}
function pmxOfflineReinicio() {
  PMX.offN = 0;
  if (PMX.off) PMX.off.reinicio();
}

/* `n` muestras de un PeakMod, con la puerta desde el pulso `b1`. Devuelve el
   valor crudo, entre −1 y 1 —de 0 a 1 en los unipolares—.
   LA PUERTA se calcula por muestra, repartiendo el pulso entre el del tic
   anterior y éste: una puerta de 1/16 a 120 dura 62 ms y un tic son 5, así
   que tomarla una vez por tic la pondría tarde hasta 5 ms, y el Pulse Shaper
   cuenta sus retardos en muestras. Si el pulso salta —se ha movido el
   cabezal, o ha dado la vuelta un bucle— no se reparte: todas las muestras
   del tramo toman el pulso nuevo. Sólo hay puerta con el transporte en marcha
   y el reloj AL TEMPO, como en BouncingGrooves: parado, lo libre sigue
   corriendo y lo disparado espera. */
function pmxCorre(s, p, b1, n, sonando) {
  const t = pmxTipo(p), d = s.dmc, i = s.i;
  let b0 = s.beat;
  if (!(b1 >= b0) || b1 - b0 > 4) b0 = b1;
  s.beat = b1;
  if (!(n > 0)) return s.val;
  d.prepara(i, t.fn, 0);
  for (let q = 0; q < 4; q++) d.param(i, q, Math.round(+p['m' + (q + 1)] || 0));
  const reloj = sonando && +p.reloj > 0.5;
  const div = LEFO_DIV[clamp(Math.round(+p.div || 0), 0, LEFO_DIV.length - 1)] || 1;
  const pu = pmxPuerta(t, p);
  let hecho = 0;
  while (hecho < n) {
    const m = Math.min(256, n - hecho);
    if (d.x.memory.buffer !== d.mem) d.vistas();
    const g = d.gates[i];
    let prev = s.gate;
    for (let j = 0; j < m; j++) {
      let hi = 0;
      if (reloj) {
        const x = (b0 + (b1 - b0) * (hecho + j + 1) / n) / div;
        hi = x - Math.floor(x) < pu ? 1 : 0;
      }
      // GATE_HIGH 1, GATE_RISING 2, GATE_FALLING 4, los de peaks/gate_processor.h
      g[j] = hi ? (prev ? 1 : 3) : (prev ? 4 : 0);
      prev = hi;
    }
    s.gate = prev;
    const o = d.proceso(i, m);
    if (t.fam === 'pulse') {
      let pk = 0;
      for (let j = 0; j < m; j++) if (o[j] > pk) pk = o[j];
      s.hold = Math.max(pk / 32767 * t.norm, s.hold * Math.exp(-m / (0.01 * PMX_SR)));
      s.val = clamp(s.hold, 0, 1);
    } else {
      let v = clamp(o[m - 1] / 32767 * t.norm, -1, 1);
      if (t.uni) v = clamp(v, 0, 1);
      s.val = v;
    }
    s.hacc += m;
    while (s.hacc >= PMX_DEC) { s.hacc -= PMX_DEC; s.hist[s.hi] = s.val; s.hi = (s.hi + 1) % PMX_HIST; }
    hecho += m;
  }
  return s.val;
}

/* EL LARGO DE LA PUERTA, en la fracción de la División que queda abierta. Sólo
   lo miran los que tienen `puerta` en la tabla —las envolventes que sostienen
   mientras la puerta está alta—: medido con los diecinueve, en los demás no
   cambia ni una muestra, así que no enseñan el mando (ver el `layout`) y al
   elegirlos se deja en `PMX_PUERTA`. */
function pmxPuerta(t, p) {
  const v = +p.puerta;
  return clamp(v > 0 ? v : (t.puerta || PMX_PUERTA), 0.02, 0.98);
}
/* Al elegir otro modulador se cargan SUS mandos de fábrica y su reloj, como
   en BouncingGrooves: los cuatro mandos significan otra cosa en cada uno, y
   heredar un 34 % de Nivel como Relación del PLO no es heredar nada. */
function pmxPonerTipo(dev, v) {
  const t = PMX_TIPOS[clamp(Math.round(+v || 0), 0, PMX_TIPOS.length - 1)];
  t.def.forEach((x, q) => { dev.params['m' + (q + 1)] = x; });
  dev.params.reloj = t.reloj; dev.params.div = t.div; dev.params.puerta = t.puerta || PMX_PUERTA;
  if (typeof renderChain === 'function') renderChain();
}

function pmxParams() {
  const t0 = PMX_TIPOS[0];
  const p = [
    { k: 'tipo', n: 'Modulador', min: 0, max: PMX_TIPOS.length - 1, d: 0, step: 1, sw: PMX_TIPOS.map(x => x.n),
      sec: 'MODULADOR', hook(dev, v) { pmxPonerTipo(dev, v); } }
  ];
  /* Los cuatro mandos de Peaks, en SU rango, 0 a 65535, que es lo que recibe
     el firmware. Cada modulador les pone nombre y unidades en el panel
     —Ataque en milisegundos, Frecuencia en hercios, Relación en ×2 o ÷4—; en
     el carril de automatización, que no sabe qué modulador hay puesto, se
     leen en tanto por ciento. */
  for (let q = 1; q <= 4; q++) p.push({ k: 'm' + q, n: 'Mando ' + q, min: 0, max: 65535, d: t0.def[q - 1], step: 1,
    sec: 'MODULADOR', format: v => Math.round(v / 655.35) + ' %' });
  p.push(
    { k: 'reloj', n: 'Reloj', min: 0, max: 1, d: t0.reloj, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'RELOJ',
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: 'div', n: 'División', min: 0, max: 9, d: t0.div, step: 1, sw: LEFO_DIVN, sec: 'RELOJ' },
    { k: 'puerta', n: 'Puerta', min: 0.02, max: 0.98, d: PMX_PUERTA, sec: 'RELOJ', format: v => Math.round(v * 100) + ' %' },
    { k: 'suave', n: 'Suavizado', min: 0, max: 1, d: 0, sec: 'RELOJ' });
  for (let i = 1; i <= LEFO_RUTAS; i++) {
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'DESTINOS' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 0, hidden: i > 1, sec: 'DESTINOS' });
    p.push(modMultParam(i));
  }
  return p;
}
pmxPreparar();

/* Los nombres de las doce tablas de transferencia, con los del 01/W. Van aquí
   —y no en el worklet, que sólo necesita la CURVA— porque el nombre es del
   panel, y van ANTES de `DEVICES` porque los leen los dos que las usan: la
   ficha de WS01/W, que está ahí abajo, y el panel de Modulor, que está mucho
   más abajo todavía. */
const WS_NOM = ['SENO', 'DOBLE SENO', 'CICLO 2', 'CICLO 10', 'RESONANTE',
  'PARÁBOLA', 'PEINE', 'ENTEROS', 'INVERSOR', 'SÚPER CUADRADA', 'CURVA SUAVE', 'WURLY'];

/* Los rotulos de BF_DIVS, que vive en el worklet. Son DOS listas a proposito:
   el worklet necesita pulsos y el panel necesita figuras, y traducir de una a
   otra en caliente seria inventarse el redondeo. El orden es el mismo y ese es
   el contrato; `probar_bflux` lo comprueba. */
const BF_NOM = ['1/2', '1/4', '1/4T', '1/8', '1/8T', '1/16', '1/16T', '1/32'];

})(); // ── fin de los nombres propios
