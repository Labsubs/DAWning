/* ============================================================================
   COMÚN · lo que usan la página y el worklet y no es de un dispositivo solo
   (21-dic-2026, auditoría, punto 2, segunda vuelta). Estaba escrito dos veces
   —o cinco— y sólo una prueba o un comentario decía que las copias tenían que
   casar. Esta parte va DOS veces en el manifiesto, como las demás de
   src/comun/: no puede usar nada que sólo tenga la página. Ver
   claude/montaje.md, «Lo común».
   ========================================================================== */
/* Las diez divisiones rítmicas de los LFOs, en PULSOS por ciclo: LeFou, ModMax,
   PeakMod, Bandito, Raids, Wave, Surgeon, HarmOSC, Mixtronium y Modulor. El
   índice es un dato del proyecto: ninguna se reordena. */
const LEFO_DIV = [16, 8, 4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
/* Los multiplicadores de una ruta o de una ranura, ÷8 … ×8; el índice 3 es ×1. */
const LEFO_MULT = [0.125, 0.25, 0.5, 1, 2, 4, 8];
/* Mezclador entero para los sorteos por paso.
   Sembrar el LCG con una función lineal de k y tomar su primera salida devolvía
   una progresión aritmética mod 1 —una secuencia de Weyl con incremento fijo de
   0,7327—: ni la densidad ni la velocidad eran aleatorias, precesaban. */
function tmHash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* El paso que suena de una secuencia de `n`: ADELANTE, AL REVÉS, ALTERNA y AL
   AZAR. SQStep, Stepper, ModMax y TB-Step en la página; Bandito, en los dos
   lados. Lo que hace cada dirección, en src/modelo/minisq.js. */
function msqIndice(k, n, dir) {
  const m = ((k % n) + n) % n;
  if (n <= 1) return 0;
  if (dir === 1) return n - 1 - m;
  if (dir === 2) {
    const ciclo = 2 * n - 2;
    const j = ((k % ciclo) + ciclo) % ciclo;
    return j < n ? j : ciclo - j;
  }
  if (dir === 3) return Math.min(n - 1, Math.floor(tmHash(k, 20260920) * n));
  return m;
}
/* Romplakt: tramas de una página de lo que se lee del disco. */
const RMP_PAG = 16384;
/* Padsoniq: lo que baja la salida para que un acorde de cuatro con el sonido de
   partida quede cerca de −20 LUFS. */
const PADS_TRIM = 0.25;
/* CVoltura: las notas de los ocho disparos de BEAT, las del General MIDI. */
const CV_BEAT_NOTAS = [36, 38, 39, 42, 46, 45, 50, 49];
/* Elemental y Granulizer: dónde nacen las cuatro esferas de la mesa. */
const GR_INI = [[0.24, 0.24], [0.76, 0.24], [0.24, 0.76], [0.76, 0.76]];
/* La curva de un fundido de clip: `x` va de 0, callado, a 1, a tope, y `k` dice
   cuál es. 0, igual potencia, la de siempre; 1, lineal; 2, en S; 3, la que
   arranca despacio y sube al final (al salir, cae pronto y deja cola). Con la 1
   y la 2, los dos lados de un cruce suman uno: para temas que se parecen. */
function curvaFundido(k, x) {
  if (k === 1) return x;
  if (k === 2) return 0.5 - 0.5 * Math.cos(Math.PI * x);
  if (k === 3) return x * x;
  return Math.sin(Math.PI * 0.5 * x);
}
/* La envoltura del módulo de Peaks (la `DMC` de BouncingGrooves), sobre una
   instancia ya hecha: PeakDrums en el worklet (`PkdDMC`) y PeakMod en la página
   (`PmxDMC`). */
class DmcWasm {
  constructor(inst) {
    this.x = inst.exports;
    if (this.x.__wasm_call_ctors) this.x.__wasm_call_ctors();
    this.n = this.x.dmc_nproc();
    this.gates = []; this.outs = [];
    this.vistas();
    this.cache = [];
    for (let i = 0; i < this.n; i++) this.cache.push({ fn: -2, idx: -1, p: new Int32Array([-1, -1, -1, -1]) });
    this.roto = new Uint8Array(this.n);
  }
  /* Las vistas sobre la memoria se rehacen si ésta crece. Con el tamaño fijo
     del módulo no pasa, pero una vista huérfana escribe en el vacío sin avisar. */
  vistas() {
    this.mem = this.x.memory.buffer;
    for (let i = 0; i < this.n; i++) {
      this.gates[i] = new Uint8Array(this.mem, this.x.dmc_gates(i), 256);
      this.outs[i] = new Int16Array(this.mem, this.x.dmc_outs(i), 256);
    }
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
  /* Una trampa de WebAssembly aborta la llamada sin romper el módulo: se apaga
     ESE procesador hasta que cambien sus mandos, y el resto sigue sonando. Con
     los ocho de percusión no se ha visto ninguna —el fuzz de BouncingGrooves
     las encontró todas en Bytebeats—, pero sin esto una sola dejaría el
     instrumento mudo hasta recargar. */
  proceso(i, n) {
    if (this.x.memory.buffer !== this.mem) this.vistas();
    const o = this.outs[i];
    if (this.roto[i]) { o.fill(0); return o; }
    try { this.x.dmc_process(i, n); }
    catch (e) { this.roto[i] = 1; o.fill(0); }
    return o;
  }
}
