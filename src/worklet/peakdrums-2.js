let PKD_MODULO = null;
function pkdModulo() { return PKD_MODULO || (PKD_MODULO = new WebAssembly.Module(b64urlBytes(PKD_WASM_B64))); }

/* La envoltura del módulo. Es la clase `DMC` de BouncingGrooves recortada a lo
   que usa la percusión: sin moduladores no hace falta reiniciar a mitad. */
class PkdDMC {
  constructor(mod) {
    this.x = new WebAssembly.Instance(mod, {}).exports;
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
    try { this.x.dmc_process(i, n & 3 ? Math.min(o.length, (n + 3) & ~3) : n); }
    catch (e) { this.roto[i] = 1; o.fill(0); }
    return o;
  }
}

/* ---------------------------------------------------------------------------
   LOS CINCO PROPIOS, copiados de BouncingGrooves. Los nombres llevan `Pkd`
   delante para no pisar a nadie en el worklet, y hay tres cambios, ninguno
   de los cuales toca una muestra —`probar_peakdrums` lo comprueba—:
     · el Ride reservaba sus seis incrementos en cada bloque y aquí los reserva
       al nacer, que es la regla de la casa de no alojar en el hilo de audio;
     · el Ride vaciaba sus tres filtros EN CADA MUESTRA mientras callaba —ya
       vacíos—, y eso era lo que costaba: ocho Rides callados pedían el 6 % de
       un núcleo, y sin el vaciado repetido, el 0,3 %;
     · cada clase dice `dormido()`: sus envolventes a cero y nada esperando
       turno. Así el procesador se la salta mientras calla.
   ------------------------------------------------------------------------- */
const PKD_CLAP_MAX = 6, PKD_CLAP_RAF = 0.016, PKD_CLAP_Q = 2;
/* Lo que en BasicBeat no es un mando: tiempos, bandas y proporciones fijas. */
const PKD_T8_BARRIDO = 0.06, PKD_T8_BAQ = 0.02, PKD_T8_BAQ_HZ = 900;
/* El ruido del rimshot: en la receta de BasicBeat va a 0,3 contra una cuadrada
   a 0,42, y con una cuadrada de por medio eso no se oye —sus armónicos llenan
   justo la banda donde vive el ruido—. Medido, mover el mando de un extremo al
   otro cambiaba la energía de esa banda 0,0 dB: el mando no hacía nada, y el de
   Filtro tampoco, porque filtraba algo inaudible. Aquí el ruido pesa lo que hay
   que pesar y dura la mitad del cuerpo en vez de un tercio, y el mando es una
   MEZCLA: al subirlo el cuerpo cede sitio. */
const PKD_R9_BARRIDO = 2400 / 1700, PKD_R9_SWEEP = 0.003, PKD_R9_RUIDO = 2.6, PKD_R9_NDEC = 0.55;
const PKD_RD9_FRECS = [263, 400, 421, 474, 587, 845];   // el racimo desafinado de la 909
const PKD_RD9_HP = 3000, PKD_RD9_RUIDO = 0.3, PKD_RD9_CAMP = 0.42, PKD_RD9_CAMPHZ = 1800;
/* Nivel de salida. La 808 pasa ráfagas de 16 ms por un filtro estrecho, que se
   come casi toda la energía: en BasicBeat eso se compensa con un ×2,6 sobre la
   ganancia de las demás voces. Aquí el número sale de medir el pico contra el
   Bass Drum de Peaks, con los mandos de fábrica de los dos, para que cambiar de
   modelo no obligue a recolocar el nivel del canal. */
const PKD_CLAP_GAN = 3.6;
/* El pasa-banda es el de recetario RBJ con pico a 0 dB, que es el que usa
   `BiquadFilterNode` con type 'bandpass', para que suene como en DAWning. */
/* Biquad RBJ en forma directa II traspuesta, con los coeficientes en `co`
   (b0 b1 b2 a1 a2). Es el mismo recetario que usa `BiquadFilterNode` del
   navegador, que es lo que emplea BasicBeat: así lo portado suena igual. */
function pkdBqCoef(co, tipo, f, q, sr) {
  const w = TWO_PI * pkdClamp(f, 20, sr * 0.45) / sr, sn = Math.sin(w), cs = Math.cos(w);
  const al = sn / (2 * Math.max(0.05, q)), a0 = 1 + al;
  if (tipo === 'lp') { co[0] = (1 - cs) / 2 / a0; co[1] = (1 - cs) / a0; co[2] = co[0]; }
  else if (tipo === 'hp') { co[0] = (1 + cs) / 2 / a0; co[1] = -(1 + cs) / a0; co[2] = co[0]; }
  else { co[0] = al / a0; co[1] = 0; co[2] = -co[0]; }
  co[3] = -2 * cs / a0; co[4] = (1 - al) / a0;
}
function pkdBqRun(co, z, x) {
  const y = co[0] * x + z[0];
  z[0] = co[1] * x - co[3] * y + z[1];
  z[1] = co[2] * x - co[4] * y + 1e-25;
  return y;
}
/* Cuadrada sin alias (PolyBLEP). El `square` del navegador está limitado en
   banda; una cuadrada ingenua a 2,4 kHz dobla armónicos por todo el espectro y
   justo detrás hay filtros de banda estrecha que los dejarían al aire. */
function pkdBlep(x, dt) {
  if (x < dt) { const u = x / dt; return u + u - u * u - 1; }
  if (x > 1 - dt) { const u = (x - 1) / dt; return u * u + u + u + 1; }
  return 0;
}
function pkdCuadrada(fase, inc) {
  let v = fase < 0.5 ? 1 : -1;
  v += pkdBlep(fase, inc);
  let f2 = fase + 0.5; if (f2 >= 1) f2 -= 1;
  return v - pkdBlep(f2, inc);
}

function pkdClapBP(co, f, q, sr) {
  const w = TWO_PI * pkdClamp(f, 20, sr * 0.45) / sr, sn = Math.sin(w), cs = Math.cos(w);
  const al = sn / (2 * Math.max(0.05, q)), a0 = 1 + al;
  co[0] = al / a0; co[1] = -2 * cs / a0; co[2] = (1 - al) / a0;   // b0 (b2 = −b0), a1, a2
}
class PkdPalmas {
  constructor() {
    this.e = new Float64Array(PKD_CLAP_MAX);      // envolvente viva de cada ráfaga
    this.q = new Int32Array(PKD_CLAP_MAX);        // muestras que faltan para que arranque (−1: ya no)
    this.g = new Float64Array(PKD_CLAP_MAX);      // nivel con el que arranca
    this.cola = 0; this.qc = -1; this.gc = 0;
    this.z = new Float64Array(2); this.zc = new Float64Array(2);
    this.co = new Float64Array(3); this.cc = new Float64Array(3);
    this.r1 = 0x9e3779b9 | 0; this.r2 = 0x85ebca6b | 0;
    this.reinicia();
  }
  reinicia() { this.e.fill(0); this.q.fill(-1); this.cola = 0; this.qc = -1; this.z.fill(0); this.zc.fill(0); }
  dormido() {
    if (this.cola !== 0 || this.qc >= 0) return false;
    for (let i = 0; i < PKD_CLAP_MAX; i++) if (this.e[i] !== 0 || this.q[i] >= 0) return false;
    return true;
  }
  /* xorshift32: dos ruidos blancos independientes, deterministas y baratos. */
  n1() { let x = this.r1; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r1 = x; return (x >> 8) * 1.1920929e-7; }
  n2() { let x = this.r2; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r2 = x; return (x >> 8) * 1.1920929e-7; }
  /* Un disparo programa las ráfagas y la cola. Volver a disparar antes de que
     acabe empieza de cero, como los demás modelos: Peaks también es monofónico. */
  disparo(p, sr) {
    const n = PKDM.clapManos(p[1]), sep = Math.round(PKDM.clapSep(p[2]) * sr);
    for (let i = 0; i < PKD_CLAP_MAX; i++) {
      if (i < n) { this.q[i] = i * sep; this.g[i] = i === n - 1 ? 1 : 0.75; this.e[i] = 0; }
      else { this.q[i] = -1; this.e[i] = 0; }
    }
    this.qc = (n - 1) * sep; this.gc = 0.5; this.cola = 0;
  }
  render(out, n, p, gates) {
    const sr = PKD_SR;
    pkdClapBP(this.co, PKDM.clapHz(p[0]), PKD_CLAP_Q, sr);
    pkdClapBP(this.cc, PKDM.clapHz(p[0]), PKD_CLAP_Q * 0.6, sr);
    const cR = Math.exp(-9.2103 / (PKD_CLAP_RAF * sr));                  // −80 dB en 16 ms
    const cC = Math.exp(-9.2103 / (Math.max(0.005, PKDM.clapDec(p[3])) * sr));
    const b0 = this.co[0], a1 = this.co[1], a2 = this.co[2];
    const d0 = this.cc[0], e1 = this.cc[1], e2 = this.cc[2];
    const e = this.e, q = this.q, gg = this.g, z = this.z, zc = this.zc;
    for (let j = 0; j < n; j++) {
      if (gates[j] & PKD_SUBE) this.disparo(p, sr);
      // envolventes: las que llegan a su hora arrancan, las vivas caen
      let env = 0;
      for (let i = 0; i < PKD_CLAP_MAX; i++) {
        if (q[i] === 0) { e[i] = gg[i]; q[i] = -1; }
        else if (q[i] > 0) q[i]--;
        else if (e[i] > 1e-6) e[i] *= cR; else e[i] = 0;
        env += e[i];
      }
      if (this.qc === 0) { this.cola = this.gc; this.qc = -1; }
      else if (this.qc > 0) this.qc--;
      else if (this.cola > 1e-6) this.cola *= cC; else this.cola = 0;
      // ruido → pasa-banda → envolvente, como en BasicBeat, y las dos capas se suman
      let y = 0;
      /* Forma directa II traspuesta, con b1 = 0 y b2 = −b0, que es lo que vale
         un pasa-banda de pico unidad. */
      if (env > 0) {
        const x = this.n1();
        const w = b0 * x + z[0];
        z[0] = -a1 * w + z[1]; z[1] = -b0 * x - a2 * w + 1e-20;
        y += w * env;
      } else { z[0] = 0; z[1] = 0; }
      if (this.cola > 0) {
        const x = this.n2();
        const w = d0 * x + zc[0];
        zc[0] = -e1 * w + zc[1]; zc[1] = -d0 * x - e2 * w + 1e-20;
        y += w * this.cola;
      } else { zc[0] = 0; zc[1] = 0; }
      out[j] = y * PKD_CLAP_GAN;
    }
  }
}
