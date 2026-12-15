/* ============================ ROISE ============================ */
/* ============================================================================
   ROISE · el sexto motor de Modulor, a partir del Noise Plethora de Befaco
   Lo pidió Lord Labsubs el 25-sep-2026, y el nombre es suyo. Los treinta
   programas del módulo —tres bancos de diez: A texturas, B clusters, C
   ásperos y salvajes—, cada uno con su X y su Y, en una ranura de Modulor:
   el Modelo elige el programa, el Timbre es X y el Color es Y.

   ESCRITO DESDE EL MANUAL, NO DESDE EL CÓDIGO. El firmware del Noise Plethora
   es CC BY-NC-SA 3.0 y sus programas CC BY-SA 4.0: dos licencias con
   «compartir igual», que es la misma situación que el GPL y se resuelve igual
   en la casa —convenciones, «De portar DSP de fuera»—: se escribe a partir
   de lo publicado. Cada programa sale de la descripción del manual de
   usuario de Befaco (qué osciladores, qué modulan, qué hacen X e Y); las cifras —relaciones,
   profundidades, velocidades de los caminantes, las reverbs— son de aquí. Así
   que ROISE suena a la FAMILIA de cada programa y no es un port: el mismo
   programa en el módulo y aquí no dan la misma onda.

   LA NOTA AFINA. En el módulo X es casi siempre una frecuencia; en una ranura
   de Modulor la frecuencia la pone la nota, así que X pasa a mover lo que en
   el módulo es la SEGUNDA frecuencia, la relación, la densidad o el tamaño del
   grano —cada programa lo dice—, e Y sigue siendo lo que es en el módulo. En
   los programas de ruido la nota mueve la VELOCIDAD: las puertas de
   Basurilla, el muestreo del S&H, el reloj del LFSR.

   EL FILTRO DEL MÓDULO NO ESTÁ: cada sección del Noise Plethora sale por un
   multimodo analógico, y en Modulor ya está el filtro de la voz, con cinco
   modelos. Tampoco su sección de ruido blanco y «gritty», que no es el banco
   C de programas sino otra salida: el ruido está en RAIDS.

   EL AZAR ES DETERMINISTA: cada estado nace con la misma semilla, así que una
   exportación repite —la regla de BeatFlux—. Los caminantes aleatorios, el
   S&H y el LFSR arrancan igual en cada render.

   El estado se crea la primera vez que suena, sólo en la ranura que lo lleva,
   como el de FOURMS. Las reverbs y los búferes de grano y de flanger, la
   primera vez que un programa los pide.
   ========================================================================== */
const RZ_PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];
const RZ_FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987];
const rzExp = (x, lo, hi) => lo * Math.pow(hi / lo, x);
/* El nivel de cada programa, medido: con X e Y en el centro y un Do4, cada uno
   salía donde salía —más de diez decibelios entre el más fuerte y el más
   flojo: una suma de dieciséis dientes no pesa lo que un anillo de dos
   cuadradas—, y aquí se lleva cada uno al del RAIDS, −14,9 dB en la misma
   medida, que es a lo que se igualan todos los motores. Ajustado midiendo y
   volviendo a medir hasta quedar a una décima: los más fuertes no bajaban en
   línea recta lo que se les quitaba. Con X e Y en otro sitio el nivel se
   mueve, y eso sí es del programa. Ver `probar_roise`. */
const RZ_GAN = [
  0.438, 0.876, 0.293, 0.578, 0.552, 0.249, 0.414, 0.292, 0.538, 0.704,
  0.516, 0.346, 0.525, 0.403, 0.496, 0.604, 0.663, 0.503, 0.452, 0.318,
  0.228, 0.372, 0.273, 0.362, 0.425, 0.262, 0.194, 0.409, 0.296, 0.337
];
/* Una reverb de Schroeder pequeña —cuatro peines con amortiguación y dos
   pasa-todo, las longitudes de la de Freeverb— para los programas que la
   llevan en el módulo: BasuraTotal, el S&H y los caminantes del banco C. */
class RzVerb {
  constructor(sr) {
    const k = sr / 44100;
    this.c = [1116, 1188, 1277, 1356].map(n => ({ b: new Float32Array(Math.round(n * k)), i: 0, z: 0 }));
    this.a = [556, 441].map(n => ({ b: new Float32Array(Math.round(n * k)), i: 0 }));
  }
  paso(x, sala, amort) {
    let s = 0;
    for (let j = 0; j < 4; j++) {
      const c = this.c[j], o = c.b[c.i];
      c.z = o * (1 - amort) + c.z * amort;
      c.b[c.i] = x + c.z * sala;
      if (++c.i >= c.b.length) c.i = 0;
      s += o;
    }
    s *= 0.25;
    for (let j = 0; j < 2; j++) {
      const a = this.a[j], o = a.b[a.i];
      a.b[a.i] = s + o * 0.5;
      if (++a.i >= a.b.length) a.i = 0;
      s = o - s;
    }
    return s;
  }
}
class RzEstado {
  constructor() {
    this.ph = new Float64Array(16);          // fases de los osciladores
    this.pm = new Float64Array(16);          // fases de moduladores y LFOs
    this.y = new Float32Array(16);           // salidas de la muestra anterior
    this.w = new Float32Array(16);           // los caminantes, en octavas
    this.m = new Float32Array(16).fill(1);   // 2^w: lo que multiplica la nota
    this.r = new Float32Array(16).fill(1);   // relaciones de los clusters, por tic
    this.a = new Float32Array(16);           // y cuántos suenan
    this.f = new Float32Array(8);            // cuatro filtros de estado variable
    this.g = new Float32Array(4);            // sus coeficientes
    this.tab = new Float32Array(64);         // la tabla de ArrayOnTheRocks
    for (let i = 0; i < 64; i++) this.tab[i] = Math.sin(2 * Math.PI * i / 64);
    this.s = 0x2545F491;                     // la semilla: siempre la misma
    this.cnt = 0;
    this.buf = null; this.bi = 0; this.rp = 0; this.gc = 0;   // grano y flanger
    this.rv = null;                          // la reverb
    this.sh = 0; this.shp = 0; this.lf = 0x5A5A; this.hold = 0; this.hc = 0;
    this.nz = 0;
  }
  rnd() {
    let x = this.s; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s = x >>> 0;
    return (this.s / 2147483648) - 1;
  }
  /* Una nota nueva en una voz callada arranca limpia —fases, caminantes en
     el centro, filtros y cola de reverb a cero— pero el sorteo sigue donde
     iba: dos notas seguidas no repiten el mismo ruido, y un render entero sí,
     porque empieza siempre desde la semilla. */
  limpiar() {
    this.ph.fill(0); this.pm.fill(0); this.y.fill(0); this.w.fill(0); this.m.fill(1); this.f.fill(0);
    this.cnt = 0; this.hold = 0; this.hc = 0; this.shp = 0; this.gc = 0; this.nz = 0; this.sh = 0;
    if (this.buf) this.buf.fill(0);
    if (this.rv) { this.rv.c.forEach(c => { c.b.fill(0); c.z = 0; }); this.rv.a.forEach(a => a.b.fill(0)); }
  }
}
/* Los caminantes: cada 32 muestras cada uno da un paso al azar y rebota en
   las paredes de la caja, que va de −L/2 a +L/2 octavas alrededor de la nota. */
function rzCaminar(st, n, L) {
  const h = L / 2, paso = 0.012;
  for (let k = 0; k < n; k++) {
    let w = st.w[k] + st.rnd() * paso;
    if (w > h) w = 2 * h - w; else if (w < -h) w = -2 * h - w;
    st.w[k] = w > h ? h : w < -h ? -h : w;
    st.m[k] = Math.pow(2, st.w[k]);
  }
}
/* Filtro de estado variable, la salida paso banda. `k` es cuál de los cuatro. */
function rzBanda(st, k, x, g, R) {
  const i1 = st.f[2 * k], i2 = st.f[2 * k + 1];
  const hp = (x - (2 * R + g) * i1 - i2) / (1 + 2 * R * g + g * g);
  const bp = g * hp + i1, lp = g * bp + i2;
  st.f[2 * k] = g * hp + bp; st.f[2 * k + 1] = g * bp + lp;
  return bp;
}
const rzG = (fc, sr) => Math.tan(Math.PI * Math.min(fc, sr * 0.45) / sr);
/* Densidad: con X, cuántos de los dieciséis suenan, con el borde suave. */
const rzDens = (x, k) => { const v = x * 15 + 1 - k; return v <= 0 ? 0 : v >= 1 ? 1 : v; };
const rzPar = (a) => a > 0 ? 1 : -1;

function mdlRoise(o, prog, f, x, y, sr) {
  let st = o.rz;
  if (!st) st = o.rz = new RzEstado();
  const p = prog < 0 ? 0 : prog > 29 ? 29 : prog;
  const dt = Math.min(0.45, f / sr);
  const ctrl = st.cnt-- <= 0;
  if (ctrl) st.cnt = 31;
  let out = 0;
  switch (p) {
    /* ---------------- BANCO A · texturas ---------------- */
    case 0: {   // RadioOhNo: cuatro cuadradas cruzadas por parejas y sumadas
      const r2 = rzExp(x, 0.25, 4), m = y * 0.45;
      const fr = [1, r2, 1.498, r2 * 1.502];
      let s = 0;
      for (let k = 0; k < 4; k++) {
        const par = k ^ 1;                    // la pareja: 0↔1, 2↔3
        let d = dt * fr[k];
        let pw = 0.5;
        if (k & 1) pw = 0.5 + m * st.y[par];  // la segunda, el ancho de pulso por la primera
        else d *= 1 + 0.6 * y * st.y[par];    // la primera, la frecuencia por la segunda
        d = Math.min(0.45, Math.abs(d));
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        const v = rdSq(st.ph[k], d, pw);
        st.y[k] = v; s += v;
      }
      out = s * 0.25;
      break;
    }
    case 1: {   // Rwalk_SineFMFlange: cuatro caminantes, pulsos con FM de seno y un flanger
      if (!st.buf) st.buf = new Float32Array(8192);
      if (ctrl) rzCaminar(st, 4, 1);
      const fm = f * rzExp(x, 0.02, 2);
      st.pm[0] += fm / sr; if (st.pm[0] >= 1) st.pm[0] -= 1;
      const mod = mdlSin(st.pm[0]);
      let s = 0;
      for (let k = 0; k < 4; k++) {
        const d = Math.min(0.45, dt * st.m[k] * (1 + 0.5 * mod));
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        s += rdSq(st.ph[k], d, 0.3);
      }
      s *= 0.25;
      st.pm[1] += 0.25 / sr; if (st.pm[1] >= 1) st.pm[1] -= 1;
      /* El retardo del flanger va en periodos de la nota, de 0,3 a 2,5, y
         no en milisegundos: así los dientes del peine suben con la nota, como
         todo lo demás del programa. */
      const ret = Math.min(8000, (0.3 + 2.2 * (0.5 + 0.5 * mdlSin(st.pm[1]))) / dt);
      let rp = st.bi - ret; if (rp < 0) rp += 8192;
      const i0 = rp | 0, fr = rp - i0, i1 = (i0 + 1) & 8191;
      const dl = st.buf[i0] + (st.buf[i1] - st.buf[i0]) * fr;
      st.buf[st.bi] = s + 0.6 * y * dl; st.bi = (st.bi + 1) & 8191;
      out = (s + y * dl) / (1 + y);
      break;
    }
    case 2: case 3: {   // xModRingSqr / xModRingSine: FM cruzada entre dos y el anillo de las dos
      /* El centro de X no es el unísono: dos ondas iguales multiplicadas dan
         casi sólo continua, que es silencio. En el centro la segunda va a
         ×1,26, una tercera mayor; de ×0,3 a ×5,3 en los extremos. */
      const r2 = rzExp(x, 0.3, 5.3), k2 = y * 1.5;
      const d1 = Math.min(0.45, Math.abs(dt * (1 + k2 * st.y[1])));
      const d2 = Math.min(0.45, Math.abs(dt * r2 * (1 + k2 * st.y[0])));
      st.ph[0] += d1; if (st.ph[0] >= 1) st.ph[0] -= 1;
      st.ph[1] += d2; if (st.ph[1] >= 1) st.ph[1] -= 1;
      const a = p === 2 ? rdSq(st.ph[0], d1, 0.5) : mdlSin(st.ph[0]);
      const b = p === 2 ? rdSq(st.ph[1], d2, 0.5) : mdlSin(st.ph[1]);
      st.y[0] = a; st.y[1] = b;
      out = a * b;
      break;
    }
    case 4: {   // CrossModRing: cuatro en cadena, el último vuelve al primero, y se multiplican
      const idx = y * 0.6;
      const q = Math.pow(2, x * 0.75);
      let prod = 1, rk = 1;
      for (let k = 0; k < 4; k++, rk *= q) {
        const d = Math.min(0.45, dt * rk);
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        const v = mdlSin(st.ph[k] + idx * st.y[(k + 3) & 3]);
        st.y[k] = v; prod *= v;
      }
      out = prod * 2;
      break;
    }
    case 5: {   // Resonoise: cuadrada que modula un seno, plegador y paso banda movido por ruido
      st.ph[1] += dt; if (st.ph[1] >= 1) st.ph[1] -= 1;
      const sq = rdSq(st.ph[1], dt, 0.5);
      const d = Math.min(0.45, Math.abs(dt * (1 + x * 3 * sq)));
      st.ph[0] += d; if (st.ph[0] >= 1) st.ph[0] -= 1;
      const pl = mdlPlegar(mdlSin(st.ph[0]) * (1 + y * 6));
      if (ctrl) { st.nz = st.rnd(); st.g[0] = rzG(f * 2 * Math.pow(2, st.nz), sr); }
      out = rzBanda(st, 0, pl, st.g[0] || rzG(f * 2, sr), 0.125) * 1.5;
      break;
    }
    case 6: case 7: case 8: {   // GrainGlitch I, II y III: el oscilador por una celda de grano que le vuelve como FM
      if (!st.buf) st.buf = new Float32Array(8192);
      const d = Math.min(0.45, Math.abs(dt * (1 + y * st.y[1])));
      st.ph[0] += d; if (st.ph[0] >= 1) st.ph[0] -= 1;
      const osc = p === 8 ? rdSaw(st.ph[0], d) : rdSq(st.ph[0], d, 0.5);
      st.buf[st.bi] = osc; st.bi = (st.bi + 1) & 8191;
      /* El grano: cada G muestras la celda vuelve G atrás y lee a media
         velocidad —una octava abajo—; al acabar va 1,5·G por detrás, y con
         G hasta 3500 cabe en el búfer de 8192. G se cuenta en periodos de la
         nota, de medio a dieciséis, para que el troceado suba con ella. */
      if (--st.gc <= 0) { const G = Math.max(16, Math.min(3500, rzExp(x, 0.5, 16) / dt)); st.gc = G; st.rp = st.bi - G; if (st.rp < 0) st.rp += 8192; }
      const cel = st.buf[(st.rp | 0) & 8191];
      st.rp += 0.5; if (st.rp >= 8192) st.rp -= 8192;
      st.y[1] = cel;
      out = p === 6 ? ((osc > 0) !== (cel > 0) ? 0.7 : -0.7) : cel;
      break;
    }
    case 9: {   // Basurilla: tres ruidos blancos por tres puertas de pulso
      const pw = 0.02 + 0.96 * y, r = f * rzExp(x, 1 / 64, 1);
      const rr = [1, 1.37, 0.73];
      let s = 0;
      for (let k = 0; k < 3; k++) {
        st.pm[k] += r * rr[k] / sr; if (st.pm[k] >= 1) st.pm[k] -= 1;
        if (st.pm[k] < pw) s += st.rnd();
      }
      out = s * 0.577;
      break;
    }
    /* ---------------- BANCO B · clusters ---------------- */
    case 10: case 17: case 18: case 19: {   // ClusterSaw, FibonacciCluster, PartialCluster, PhasingCluster
      let lfo = 0;
      if (p === 19) { st.pm[0] += 0.2 / sr; if (st.pm[0] >= 1) st.pm[0] -= 1; lfo = mdlSin(st.pm[0]); }
      if (ctrl) for (let k = 0; k < 16; k++) {
        st.a[k] = rzDens(x, k);
        st.r[k] = p === 10 ? 1 + k * y * y * 0.06
          : p === 17 ? 1 + RZ_FIB[k] / 987 * y * 3
          : p === 18 ? Math.pow(k + 1, y)
          : 1 + k * y * 0.02;
      }
      let s = 0, wt = 0;
      for (let k = 0; k < 16; k++) {
        const a = st.a[k];
        if (a <= 0) break;
        const r = p === 19 ? st.r[k] * (1 + 0.003 * k * lfo) : st.r[k];
        const d = Math.min(0.45, dt * r);
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        s += a * (p === 19 ? rdSq(st.ph[k], d, 0.5) : rdSaw(st.ph[k], d));
        wt += a;
      }
      out = wt > 0 ? s / Math.sqrt(wt) : 0;
      break;
    }
    case 11: case 12: case 13: case 14: {   // PwCluster, CrCluster2, SineFMcluster, TriFMcluster: seis desafinados
      const det = x * 0.03, RAT = [1, 1.5, 2, 0.5, 3, 1.25];
      let s = 0;
      for (let k = 0; k < 6; k++) {
        const fk = 1 + det * (k - 2.5) / 2.5;
        if (p === 11) {
          const d = Math.min(0.45, dt * fk);
          st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
          s += rdSq(st.ph[k], d, 0.5 - 0.45 * y);
        } else if (p === 12) {
          st.pm[k] += 0.3 * (k + 1) * 0.9 / sr; if (st.pm[k] >= 1) st.pm[k] -= 1;
          const d = Math.min(0.45, dt * fk * (1 + y * 0.08 * mdlSin(st.pm[k])));
          st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
          s += mdlSin(st.ph[k]);
        } else {
          const d = Math.min(0.45, dt * fk);
          st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
          const dm = Math.min(0.45, d * RAT[k]);
          st.pm[k] += dm; if (st.pm[k] >= 1) st.pm[k] -= 1;
          const q = st.ph[k] + y * 1.2 * mdlSin(st.pm[k]);
          s += p === 13 ? mdlSin(q) : rdTri(q - Math.floor(q));
        }
      }
      out = s * 0.408;
      break;
    }
    case 15: case 16: {   // Primecluster y PrimeCnoise: dieciséis desafinados por números primos
      let fm;
      if (p === 15) { st.pm[0] += dt * 0.5; if (st.pm[0] >= 1) st.pm[0] -= 1; fm = mdlSin(st.pm[0]) * y * 0.5; }
      else { st.nz += (st.rnd() - st.nz) * 0.3; fm = st.nz * y * 0.8; }
      let s = 0;
      for (let k = 0; k < 16; k++) {
        const d = Math.min(0.45, Math.abs(dt * (1 + RZ_PRIMOS[k] * x * 0.004) * (1 + fm)));
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        s += p === 15 ? rdSaw(st.ph[k], d) : rdTri(st.ph[k]);
      }
      out = s * 0.25;
      break;
    }
    /* ---------------- BANCO C · ásperos y salvajes ---------------- */
    case 20: {   // BasuraTotal: un LFSR torcido que hace FM a un oscilador, con reverb
      if (!st.rv) st.rv = new RzVerb(sr);
      st.pm[0] += f * rzExp(x, 0.25, 8) / sr;
      while (st.pm[0] >= 1) {
        st.pm[0] -= 1;
        const bit = ((st.lf ^ (st.lf >> 1) ^ ((st.lf >> 13) & (st.lf >> 6))) & 1);
        st.lf = ((st.lf >> 1) | (bit << 14)) & 0x7fff;
      }
      const b = (st.lf & 1) ? 1 : -1;
      const d = Math.min(0.45, dt * (1 + 0.8 * b));
      st.ph[0] += d; if (st.ph[0] >= 1) st.ph[0] -= 1;
      const s = rdSq(st.ph[0], d, 0.5) * 0.7;
      out = s * (1 - 0.5 * y) + st.rv.paso(s, 0.84, 0.3) * y * 1.5;
      break;
    }
    case 21: {   // Atari: dos cuadradas; la primera hace PWM a la segunda y la segunda FM a la primera
      const r2 = rzExp(x, 0.25, 4);
      const d1 = Math.min(0.45, Math.abs(dt * (1 + y * 1.5 * st.y[1])));
      const d2 = Math.min(0.45, dt * r2);
      st.ph[0] += d1; if (st.ph[0] >= 1) st.ph[0] -= 1;
      st.ph[1] += d2; if (st.ph[1] >= 1) st.ph[1] -= 1;
      const a = rdSq(st.ph[0], d1, 0.5), b = rdSq(st.ph[1], d2, 0.5 + 0.4 * st.y[0]);
      st.y[0] = a; st.y[1] = b;
      out = (a + b) * 0.5;
      break;
    }
    case 22: {   // WalkingFilomena: dieciséis caminantes en una caja de largo L, pulsos encadenados en FM
      if (ctrl) rzCaminar(st, 16, x * 2);
      let s = 0;
      for (let k = 0; k < 16; k++) {
        const d = Math.min(0.45, Math.abs(dt * st.m[k] * (1 + y * 0.5 * st.y[(k + 15) & 15])));
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        const v = rdSq(st.ph[k], d, 0.5);
        st.y[k] = v; s += v;
      }
      out = s * 0.25;
      break;
    }
    case 23: {   // S&H: ruido por un sample and hold, y una reverb sucia
      if (!st.rv) st.rv = new RzVerb(sr);
      st.pm[0] += f * rzExp(x, 1 / 16, 4) / sr;
      if (st.pm[0] >= 1) { st.pm[0] -= Math.floor(st.pm[0]); st.hold = st.rnd(); }
      const wet = Math.round(st.rv.paso(st.hold * 0.6, 0.86, 0.2) * 24) / 24;
      out = st.hold * (1 - 0.5 * y) + wet * y * 1.5;
      break;
    }
    case 24: {   // ArrayOnTheRocks: FM con portadora de tabla y valores de la tabla sorteados al vuelo
      /* X es cuántas veces por segundo se sortea un valor de la segunda
         mitad de la tabla, de ninguna a unas cincuenta: la onda se va
         deformando sin dejar de ser periódica, y la nota se sigue oyendo. */
      if (ctrl && (st.rnd() + 1) * 0.5 < x * x * 0.035) st.tab[(st.rnd() * 32 + 32) & 63] = st.rnd();
      const dm = Math.min(0.45, dt * rzExp(y, 0.25, 8));
      st.pm[0] += dm; if (st.pm[0] >= 1) st.pm[0] -= 1;
      st.ph[0] += dt; if (st.ph[0] >= 1) st.ph[0] -= 1;
      let q = st.ph[0] + 0.3 * mdlSin(st.pm[0]); q -= Math.floor(q);
      const fi = q * 64, i0 = fi | 0, fr = fi - i0;
      out = st.tab[i0 & 63] + (st.tab[(i0 + 1) & 63] - st.tab[i0 & 63]) * fr;
      break;
    }
    case 25: case 26: {   // ExistenceIsPain y WhoKnows: cuatro paso banda movidos por cuatro triángulos
      let src;
      if (p === 25) {
        st.pm[4] += f * rzExp(x, 0.25, 16) / sr;
        if (st.pm[4] >= 1) { st.pm[4] -= Math.floor(st.pm[4]); st.hold = st.rnd(); }
        src = st.hold;
      } else {
        st.ph[0] += dt; if (st.ph[0] >= 1) st.ph[0] -= 1;
        src = rdSq(st.ph[0], dt, 0.3);
      }
      const RT = [0.13, 0.31, 0.53, 0.87], CF = [1, 2.3, 3.7, 5.9];
      const base = p === 25 ? f : f * rzExp(x, 1, 8);
      let s = 0;
      for (let k = 0; k < 4; k++) {
        st.pm[k] += RT[k] / sr; if (st.pm[k] >= 1) st.pm[k] -= 1;
        if (ctrl) st.g[k] = rzG(base * CF[k] * Math.pow(2, y * 2 * rdTri(st.pm[k])), sr);
        s += rzBanda(st, k, src, st.g[k] || rzG(base * CF[k], sr), 0.06);
      }
      out = s * 0.6;
      break;
    }
    case 27: {   // SatanWorkout: ruido que hace FM a un seno, rebajado de muestreo y distorsionado
      /* El muestreo rebajado va en múltiplos de la nota, de ×64 con Y abajo a
         ×2 arriba: las imágenes que deja suben con la nota. */
      st.hc -= 1;
      if (st.hc <= 0) {
        const per = Math.max(1, 1 / (dt * rzExp(1 - y, 2, 64)));
        st.hc += per;
        const d = Math.min(0.45, Math.abs(dt * (1 + x * 2 * st.rnd())));
        st.ph[0] += d * per; st.ph[0] -= Math.floor(st.ph[0]);
        st.sh = Math.tanh(3 * mdlSin(st.ph[0]));
      }
      out = st.sh * 0.8;
      break;
    }
    case 28: case 29: {   // Rwalk_BitCrushPW y Rwalk_LFree: caminantes, pulsos y reverb
      if (!st.rv) st.rv = new RzVerb(sr);
      const n = p === 28 ? 9 : 4, L = x * 2;
      if (ctrl) rzCaminar(st, n, L);
      let s = 0;
      for (let k = 0; k < n; k++) {
        const d = Math.min(0.45, dt * st.m[k]);
        st.ph[k] += d; if (st.ph[k] >= 1) st.ph[k] -= 1;
        let pw;
        if (p === 28) pw = 0.5 + 0.4 * (L > 0 ? st.w[k] / (L / 2 + 1e-9) : 0);
        else { st.pm[k] += (0.2 + 0.17 * k) / sr; if (st.pm[k] >= 1) st.pm[k] -= 1; pw = 0.5 + 0.4 * mdlSin(st.pm[k]); }
        s += rdSq(st.ph[k], d, pw < 0.05 ? 0.05 : pw > 0.95 ? 0.95 : pw);
      }
      s /= Math.sqrt(n);
      if (p === 28) { const bits = 3 + Math.round(4 * (0.5 + 0.5 * (L > 0 ? st.w[0] / (L / 2 + 1e-9) : 0))), q = 1 << bits; s = Math.round(s * q / 2) * 2 / q; }
      out = s * 0.65 + st.rv.paso(s * 0.5, 0.5 + 0.45 * y, 0.25) * 0.9;
      break;
    }
  }
  return out * RZ_GAN[p];
}

