/* ============================ 3O3 ============================ */
/* ============================================================================
   3O3 · la TB-303 de Open303
   El motor de Open303, de Robin Schmidt (2009, licencia MIT; la emulación que
   salió del hilo de KVR en el que media comunidad midió 303 con osciloscopio),
   portado a mano desde `rosic_Open303` y las piezas que usa: el oscilador que
   funde la sierra y la cuadrada de la 303 desde tablas con mipmap, el filtro
   TeeBee —la escalera de cuatro polos con el paso alto en la realimentación, en
   su modo TB_303 «a la mystran & kunn»—, la envolvente principal de caída
   exponencial con sus dos RC detrás (la segunda, la del acento), la envolvente
   de amplitud analógica, el limitador de pendiente del tono (el deslizar), los
   dos pasos altos, el pasatodo y la muesca de la salida, y el filtro elíptico
   de doce polos que diezma el oscilador y el filtro, que van a ×4.

   Comprobado contra el original COMPILADO (`_pruebas/tb303/oraculo.cpp`): con
   las mismas notas, los mismos mandos y el mismo orden de cuentas, la
   diferencia queda por debajo de −185 dB (cinco ajustes, a 44,1, 48 y 96 kHz). No es igual bit a bit por una sola
   razón: Open303 rellena sus tablas con una FFT y aquí se hacen con una DFT de
   cosenos, la misma cuenta en otro orden.

   Lo que cambia, y por qué:
   · LAS NOTAS SE SUELTAN POR SU IDENTIDAD, no por su altura. Open303 quita de
     su lista todas las de la misma tecla, así que dos notas iguales solapadas
     —un deslizar hacia la misma nota, que en la 303 es una LIGADURA— se
     cortaban al soltar la primera. Aquí la segunda sigue, que es lo que hace
     el aparato.
   · AL VOLVER A UNA NOTA PULSADA la frecuencia sale con la Afinación puesta:
     Open303 la calculaba con 440 fijo (`pitchToFreq(currentNote)`).
   · DORMIR. Open303 tiene escrito, comentado, el `idle` que deja de calcular
     cuando la envolvente acaba; aquí está puesto: sin nota y con la amplitud
     por debajo de −140 dB no calcula, y la nota siguiente arranca con el
     oscilador y los filtros a cero, que es lo que el original hace con la
     primera nota.
   · El Corte, la Resonancia y la Env. mod se deslizan 15 ms al moverlos
     (`Desliza`), como los cortes de los demás instrumentos.
   · El secuenciador de Open303 no está aquí: lo lleva el motor (TBSTEP, en la
     interfaz), que se lo da al instrumento como notas. Un acento es una nota
     con velocidad 100 o más, y un deslizar, una nota que empieza antes de que
     acabe la anterior: lo mismo que entiende Open303 por MIDI.
   El aviso de la licencia del original, como pide:
     The Open303 source code is released under the terms of the MIT license.
     Copyright (c) 2009 Robin Schmidt (www.rs-met.com)
     Permission is hereby granted, free of charge, to any person obtaining a
     copy of this software and associated documentation files (the
     "Software"), to deal in the Software without restriction, including
     without limitation the rights to use, copy, modify, merge, publish,
     distribute, sublicense, and/or sell copies of the Software, and to permit
     persons to whom the Software is furnished to do so, subject to the
     following conditions: The above copyright notice and this permission
     notice shall be included in all copies or substantial portions of the
     Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
     EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
     MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
     NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
     DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
     OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
     USE OR OTHER DEALINGS IN THE SOFTWARE.
   ========================================================================== */
const TB_N = 2048, TB_NTAB = 12, TB_OS = 4;
const TB_TINY = 1.1754943508222875e-38;      // FLT_MIN, el TINY de rosic
/* dB2amp y amp2dB como los escribe rosic (no con log10): la comparación con el
   original compilado vive en el último bit. */
const tbDb2a = db => Math.exp(db * 0.11512925464970228420089957273422);
const tbA2db = a => 8.6858896380650365530225783783321 * Math.log(a);
/* El exponente de un doble, el EXPOFDBL de rosic: elige la tabla de mipmap. */
const TB_EXF = new Float64Array(1), TB_EXU = new Uint32Array(TB_EXF.buffer);
function tbExpo(x) { TB_EXF[0] = x; return ((TB_EXU[1] >>> 20) & 0x7FF) - 1023; }
/* Las dos ondas de la 303 con sus doce tablas de mipmap, una vez por ámbito.
   La tabla 0 es el prototipo tal cual; la t, sus armónicos por debajo de
   N/2^(t+1), sin continua: la cuenta de `generateMipMap`. */
let TB_ONDAS = null;
function tbOndas() {
  if (TB_ONDAS) return TB_ONDAS;
  const N = TB_N, H = N / 2;
  const cs = new Float64Array(N), sn = new Float64Array(N);
  for (let i = 0; i < N; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); }
  /* fillWithSaw303 y fillWithSquare303 */
  const N1 = Math.min(N - 1, Math.max(1, Math.round(0.5 * (N - 1)))), N2 = N - N1;
  const s1 = 1 / (N1 - 1), s2 = 1 / N2;
  const saw = new Float64Array(N);
  for (let n = 0; n < N; n++) saw[n] = n < N1 ? s1 * n : -1 + s2 * (n - N1);
  const sq0 = new Float64Array(N), fac = tbDb2a(36.9), off = 4.37;
  for (let n = 0; n < N; n++) sq0[n] = -Math.tanh(fac * saw[n] + off);
  const sq = new Float64Array(N), sh = Math.round(N * 180 / 360);
  for (let n = 0; n < N; n++) sq[(n + sh) % N] = sq0[n];
  const mip = proto => {
    const re = new Float64Array(H), im = new Float64Array(H);
    for (let k = 1; k < H; k++) {
      let a = 0, b = 0;
      for (let n = 0, j = 0; n < N; n++, j = (j + k) & (N - 1)) { a += proto[n] * cs[j]; b += proto[n] * sn[j]; }
      re[k] = 2 * a / N; im[k] = 2 * b / N;
    }
    const T = [];
    for (let t = 0; t < TB_NTAB; t++) T.push(new Float64Array(N + 4));
    T[0].set(proto);
    /* De la más pobre a la más rica: cada tabla es la de encima más los
       armónicos que le tocan. */
    const acc = new Float64Array(N);
    let kHasta = 1;
    for (let t = TB_NTAB - 1; t >= 1; t--) {
      const kTope = Math.floor(N / Math.pow(2, t + 1));
      for (let k = kHasta; k < kTope; k++)
        for (let n = 0, j = 0; n < N; n++, j = (j + k) & (N - 1)) acc[n] += re[k] * cs[j] + im[k] * sn[j];
      kHasta = Math.max(kHasta, kTope);
      T[t].set(acc);
    }
    for (let t = 0; t < TB_NTAB; t++) for (let i = 0; i < 4; i++) T[t][N + i] = T[t][i];
    return T;
  };
  TB_ONDAS = { saw: mip(saw), sq: mip(sq) };
  return TB_ONDAS;
}
/* OnePoleFilter, en los tres modos que usa la 303. */
class TbUnPolo {
  constructor(modo, fs, fc) { this.modo = modo; this.fs = fs; this.x1 = 0; this.y1 = 0; this.corte(fc); }
  corte(fc) {
    this.fc = (fc > 0 && fc <= 20000) ? fc : 20000;
    const x = Math.exp(-2 * Math.PI * this.fc / this.fs);
    if (this.modo === 'hp') { this.b0 = 0.5 * (1 + x); this.b1 = -0.5 * (1 + x); this.a1 = x; }
    else if (this.modo === 'ap') {
      const t = Math.tan(Math.PI * this.fc / this.fs), y = (t - 1) / (t + 1);
      this.b0 = y; this.b1 = 1; this.a1 = -y;
    } else { this.b0 = 1 - x; this.b1 = 0; this.a1 = x; }
  }
  paso(x) { this.y1 = this.b0 * x + this.b1 * this.x1 + this.a1 * this.y1 + TB_TINY; this.x1 = x; return this.y1; }
  reset() { this.x1 = 0; this.y1 = 0; }
}
/* BiquadFilter: el paso bajo de 12 dB del antichasquido y la muesca. */
class TbBiquad {
  constructor(modo, fs, f, gananciaDb, ancho) {
    const w = 2 * Math.PI * f / fs, s = Math.sin(w), c = Math.cos(w);
    if (modo === 'lp') {
      const q = tbDb2a(gananciaDb), al = s / (2 * q), sc = 1 / (1 + al);
      this.a1 = 2 * c * sc; this.a2 = (al - 1) * sc; this.b1 = (1 - c) * sc; this.b0 = 0.5 * this.b1; this.b2 = this.b0;
    } else {
      const al = s * Math.sinh(0.5 * Math.log(2) * ancho * w / s), sc = 1 / (1 + al);
      this.a1 = 2 * c * sc; this.a2 = (al - 1) * sc; this.b0 = sc; this.b1 = -2 * c * sc; this.b2 = sc;
    }
    this.reset();
  }
  paso(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 + this.a1 * this.y1 + this.a2 * this.y2 + TB_TINY;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y;
  }
  reset() { this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
}
/* LeakyIntegrator: el deslizar del tono y las dos RC de la envolvente. */
class TbFuga {
  constructor(fs, tau) { this.fs = fs; this.tau = -1; this.y1 = 0; this.tiempo(tau); }
  tiempo(tau) {
    if (!(tau >= 0) || tau === this.tau) return;
    this.tau = tau;
    this.k = tau > 0 ? Math.exp(-1 / (this.fs * 0.001 * tau)) : 0;
  }
  paso(x) { return this.y1 = x + this.k * (this.y1 - x); }
}
/* EllipticQuarterBandFilter: el diezmador de ×4, doce polos en forma directa II. */
const TB_EA = [-9.1891604652189471, 40.177553696870497, -110.11636661771178, 210.18506612078195,
  -293.84744771903240, 308.16345558359234, -244.06786780384243, 144.81877911392738,
  -62.770692151724198, 18.867762095902137, -3.5327094230551848, 0.31183189275203149];
const TB_EB = [0.00013671732099945628, -0.00055538501265606384, 0.0013681887636296387,
  -0.0022158566490711852, 0.0028320091007278322, -0.0029776933151090413, 0.0030283628243514991,
  -0.0029776933151090413, 0.0028320091007278331, -0.0022158566490711861, 0.0013681887636296393,
  -0.00055538501265606384, 0.00013671732099945636];
class TbEliptico {
  constructor() { this.w = new Float64Array(12); }
  paso(x) {
    const w = this.w, A = TB_EA, B = TB_EB;
    /* Las sumas con los mismos paréntesis que el original: el orden decide
       el redondeo, y es lo que deja la comparación en el último bit. */
    const t = (x + TB_TINY)
      - ((A[0] * w[0] + A[1] * w[1]) + (A[2] * w[2] + A[3] * w[3]))
      - ((A[4] * w[4] + A[5] * w[5]) + (A[6] * w[6] + A[7] * w[7]))
      - ((A[8] * w[8] + A[9] * w[9]) + (A[10] * w[10] + A[11] * w[11]));
    const y = B[0] * t
      + ((B[1] * w[0] + B[2] * w[1]) + (B[3] * w[2] + B[4] * w[3]))
      + ((B[5] * w[4] + B[6] * w[5]) + (B[7] * w[6] + B[8] * w[7]))
      + ((B[9] * w[8] + B[10] * w[9]) + (B[11] * w[10] + B[12] * w[11]));
    w.copyWithin(1, 0, 11); w[0] = t;
    return y;
  }
  reset() { this.w.fill(0); }
}
/* TeeBeeFilter. `modo`: 15 TB_303, 3 LP_18, 4 LP_24 (los números de rosic). */
class TbFiltro {
  constructor(fs) {
    this.cutoff = 1000; this.rRaw = 0; this.rSk = 0; this.g = 1; this.drive = 1;
    this.y1 = 0; this.y2 = 0; this.y3 = 0; this.y4 = 0;
    this.fs = 44100; this.w2 = 2 * Math.PI / 44100;
    this.fb = new TbUnPolo('hp', 44100, 150);
    this.modo = 15; this.c = [0, 0, 0, 0, 0];
    this.ponerModo(15);
    this.exacto();
    this.ponerFs(fs);
  }
  ponerFs(fs) { this.fs = fs; this.w2 = 2 * Math.PI / fs; this.fb = new TbUnPolo('hp', fs, this.fb.fc); this.exacto(); }
  ponerModo(m) {
    this.modo = m;
    this.c = m === 3 ? [0, 0, 0, 1, 0] : m === 4 ? [0, 0, 0, 0, 1] : [1, 0, 0, 0, 0];
    this.aprox4();
  }
  ponerCorte(c) {
    if (c === this.cutoff) return;
    this.cutoff = c < 200 ? 200 : c > 20000 ? 20000 : c;
    this.aprox4();
  }
  ponerRes(r) {
    this.rRaw = 0.01 * r;
    this.rSk = (1 - Math.exp(-3 * this.rRaw)) / (1 - Math.exp(-3));
    this.aprox4();
  }
  exacto() {
    const wc = this.w2 * this.cutoff, s = Math.sin(wc), c = Math.cos(wc);
    const t = Math.tan(0.25 * (wc - Math.PI)), r = this.rSk;
    const a1F = t / (s - c * t), a1N = -Math.exp(-wc);
    this.a1 = r * a1F + (1 - r) * a1N;
    this.b0 = 1 + this.a1;
    const gsq = this.b0 * this.b0 / (1 + this.a1 * this.a1 + 2 * this.a1 * c);
    this.k = r / (gsq * gsq);
    if (this.modo === 15) this.k *= 17 / 4;
  }
  aprox4() {
    const wc = this.w2 * this.cutoff, wc2 = wc * wc, r = this.rSk;
    let t = wc2 * -1.341281325101042e-02 + 8.168739417977708e-02 * wc + -2.365036766021623e-01;
    t = wc2 * t + 4.439739664918068e-01 * wc + -6.297350825423579e-01;
    t = wc2 * t + 7.529691648678890e-01 * wc + -8.249882473764324e-01;
    t = wc2 * t + 8.736418933533319e-01 * wc + -9.164580250284832e-01;
    t = wc2 * t + 9.583192455599817e-01 * wc + -9.999994950291231e-01;
    this.a1 = wc2 * t + 9.999999927726119e-01 * wc + -9.999999999857464e-01;
    this.b0 = 1 + this.a1;
    t = wc2 * -4.554677015609929e-05 + -2.022131730719448e-05 * wc + 2.784706718370008e-03;
    t = wc2 * t + 2.079921151733780e-03 * wc + -8.333236384240325e-02;
    t = wc2 * t + -1.666668203490468e-01 * wc + 1.000000012124230e+00;
    t = wc2 * t + 3.999999999650040e+00 * wc + 4.000000000000113e+00;
    this.k = r * t;
    this.g = 1;
    if (this.modo === 15) {
      const fx = wc * Math.SQRT1_2 / (2 * Math.PI);
      this.b0 = (0.00045522346 + 6.1922189 * fx) / (1.0 + 12.358354 * fx + 4.4156345 * (fx * fx));
      let k = fx * (fx * (fx * (fx * (fx * (fx + 7198.6997) - 5837.7917) - 476.47308) + 614.95611) + 213.87126) + 16.998792;
      let g = k * 0.058823529411764705882352941176471;
      g = (g - 1.0) * r + 1.0;
      g = (g * (1.0 + r));
      this.g = g; this.k = k * r;
    }
  }
  paso(x) {
    if (this.modo === 15) {
      const y0 = x - this.fb.paso(this.k * this.y4), b0 = this.b0;
      this.y1 += 2 * b0 * (y0 - this.y1 + this.y2);
      this.y2 += b0 * (this.y1 - 2 * this.y2 + this.y3);
      this.y3 += b0 * (this.y2 - 2 * this.y3 + this.y4);
      this.y4 += b0 * (this.y3 - 2 * this.y4);
      return 2 * this.g * this.y4;
    }
    const a1 = this.a1, c = this.c;
    const y0 = 0.125 * this.drive * x - this.fb.paso(this.k * this.y4);
    this.y1 = y0 + a1 * (y0 - this.y1);
    this.y2 = this.y1 + a1 * (this.y1 - this.y2);
    this.y3 = this.y2 + a1 * (this.y2 - this.y3);
    this.y4 = this.y3 + a1 * (this.y3 - this.y4);
    return 8.0 * (c[0] * y0 + c[1] * this.y1 + c[2] * this.y2 + c[3] * this.y3 + c[4] * this.y4);
  }
  reset() { this.fb.reset(); this.y1 = 0; this.y2 = 0; this.y3 = 0; this.y4 = 0; }
}
/* La voz: Open303 entero menos el secuenciador. Los nombres de los campos son
   los del original, para que se pueda leer al lado. */
class TbVoz {
  constructor(fs) {
    const O = tbOndas();
    this.w1 = O.saw; this.w2 = O.sq;
    this.fs = fs;
    this.tuning = 440; this.ampScaler = 1; this.oscFreq = 440;
    this.accent = 0; this.cutoff = 1000; this.envMod = 25;
    this.normalDecay = 1000; this.accentDecay = 200;
    this.normalAmpRelease = 1; this.accentAmpRelease = 50;
    this.accentGain = 0; this.pitchWheel = 1;
    this.idle = true;
    this.duerme = true;                 // las pruebas contra el original lo apagan
    this.lista = [];                    // las notas pulsadas, la última delante: { id, p }
    /* el oscilador */
    this.ph = 0; this.inc = 0; this.freq = 440; this.blend = 0;
    /* la envolvente principal (DecayEnvelope, sin normalizar la suma) */
    this.mc = 1; this.my = 1; this.myIni = 1; this.mtau = 200; this.mainDecay(200);
    /* la de amplitud (AnalogEnvelope: ataque 0, caída 1230 ms, sostenido 0) */
    this.aInc = 1000 / fs; this.aTime = 0; this.aPrev = 0; this.aOn = false;
    this.aAtt = 0; this.aAttC = 1; this.aDec = 0; this.aDecC = 1; this.aRel = 0; this.aRelC = 1;
    this.ampAtaque(0); this.ampCaida(1230); this.ampSoltar(0.5);
    this.slew = new TbFuga(fs, 60);
    this.rc1 = new TbFuga(fs, 0); this.rc2 = new TbFuga(fs, 15);
    this.declic = new TbBiquad('lp', fs, 200, tbA2db(Math.sqrt(0.5)));
    this.hp1 = new TbUnPolo('hp', TB_OS * fs, 44.486);
    this.hp2 = new TbUnPolo('hp', fs, 24.167);
    this.ap = new TbUnPolo('ap', fs, 14.008);
    this.notch = new TbBiquad('br', fs, 7.5164, 0, 4.7);
    this.aa = new TbEliptico();
    this.filtro = new TbFiltro(TB_OS * fs);
    this.ponerEnvMod(25);
  }
  /* --- los mandos --- */
  ponerCorte(c) { this.cutoff = c; this.escalaEnv(); }
  ponerEnvMod(e) { this.envMod = e; this.escalaEnv(); }
  /* calculateEnvModScalerAndOffset, con el reparto MEDIDO del original */
  escalaEnv() {
    const c0 = 3.138152786059267e+002, c1 = 2.394411986817546e+003;
    const e = this.envMod / 100;
    const c = Math.log(this.cutoff / c0) / Math.log(c1 / c0);
    const sLo = 3.773996325111173 * e + 0.736965594166206;
    const sHi = 4.194548788411135 * e + 0.864344900642434;
    this.envScaler = (1 - c) * sLo + c * sHi;
    this.envOffset = 0.048292930943553 * c + 0.294391201442418;
  }
  ponerVolumen(db) { this.ampScaler = tbDb2a(db); }
  ponerDeslizar(ms) { this.slew.tiempo(ms); }
  /* --- las envolventes --- */
  mainDecay(tau) {
    if (!(tau > 0.001)) return;
    this.mtau = tau;
    this.mc = Math.exp(-1 / (0.001 * tau * this.fs));
    this.myIni = 1 / this.mc;
  }
  ampAtaque(ms) {
    if (ms > 0) { this.aAtt = ms; this.aAttC = 1 - Math.exp(-1 / (this.fs * 0.001 * ms)); }
    else { this.aAtt = 0; this.aAttC = 1; }
  }
  ampCaida(ms) {
    if (ms > 0) { this.aDec = ms; this.aDecC = 1 - Math.exp(-1 / (this.fs * 0.001 * ms)); }
    else { this.aDec = 0; this.aDecC = 1; }
  }
  ampSoltar(ms) {
    if (ms > 0) { this.aRel = ms; this.aRelC = 1 - Math.exp(-1 / (this.fs * 0.001 * ms)); }
    else { this.aRel = 0; this.aRelC = 1; }
  }
  ampPaso() {
    let out;
    if (this.aTime <= this.aAtt) { out = this.aPrev + this.aAttC * (1 - this.aPrev); this.aTime += this.aInc; }
    else if (this.aTime <= this.aAtt + this.aDec) { out = this.aPrev + this.aDecC * (0 - this.aPrev); this.aTime += this.aInc; }
    else if (this.aOn) out = this.aPrev + this.aDecC * (0 - this.aPrev);
    else { out = this.aPrev + this.aRelC * (0 - this.aPrev); this.aTime += this.aInc; }
    return this.aPrev = out;
  }
  ampOff() { this.aOn = false; this.aTime = this.aAtt + this.aDec + this.aInc; }
  frec(p) { return this.tuning * Math.pow(2, (p - 69) / 12); }
  acentuar(acento) {
    if (acento) { this.accentGain = this.accent; this.mainDecay(this.accentDecay); this.ampSoltar(this.accentAmpRelease); }
    else { this.accentGain = 0; this.mainDecay(this.normalDecay); this.ampSoltar(this.normalAmpRelease); }
  }
  /* --- triggerNote, slideToNote, releaseNote --- */
  disparar(p, acento) {
    if (this.idle) {
      this.ph = 0; this.filtro.reset(); this.hp1.reset(); this.hp2.reset(); this.ap.reset();
      this.notch.reset(); this.aa.reset(); this.declic.reset();
    }
    this.acentuar(acento);
    this.oscFreq = this.frec(p);
    this.slew.y1 = this.oscFreq;
    this.my = this.myIni;
    this.aTime = 0; this.aOn = true;                 // noteOn(true): desde donde esté
    this.idle = false;
  }
  deslizar(p, acento) { this.oscFreq = this.frec(p); this.acentuar(acento); this.idle = false; }
  /* noteOn de Open303 sin secuenciador. Velocidad 100 o más: acento. */
  on(id, p, v) {
    if (!this.lista.length) this.disparar(p, v >= 100);
    else this.deslizar(p, v >= 100);
    this.lista.unshift({ id, p });
    this.idle = false;
  }
  off(id) {
    const i = this.lista.findIndex(x => x.id === id);
    if (i < 0) return;
    this.lista.splice(i, 1);
    if (!this.lista.length) this.ampOff();
    else this.oscFreq = this.frec(this.lista[0].p);
  }
  todoOff() { this.lista.length = 0; this.ampOff(); }
  /* --- getSample --- */
  muestra() {
    const instFreq = this.slew.paso(this.oscFreq), f = instFreq * this.pitchWheel;
    if (f > 0 && f < 20000) this.freq = f;
    this.inc = TB_N * this.freq / (TB_OS * this.fs);
    const mainOut = (this.my *= this.mc);
    let t1 = this.rc1.paso(mainOut);
    let t2 = this.rc2.paso(this.accentGain > 0 ? mainOut : 0);
    t1 = this.envScaler * (t1 - this.envOffset);
    t2 = this.accentGain * t2;
    this.filtro.ponerCorte(this.cutoff * Math.pow(2, t1 + t2));
    let amp = this.ampPaso();
    if (this.aOn) amp += 0.45 * mainOut + this.accentGain * 4.0 * mainOut;
    amp = this.declic.paso(amp);
    let tn = tbExpo(this.inc) + 2;
    tn = tn <= 0 ? 0 : tn > 11 ? 11 : tn;
    const A = this.w1[tn], B = this.w2[tn], bl = this.blend, inc = this.inc;
    let x = 0;
    for (let i = 0; i < TB_OS; i++) {
      while (this.ph >= TB_N) this.ph -= TB_N;
      const j = Math.floor(this.ph), fr = this.ph - j;
      const o1 = (1 - bl) * ((1 - fr) * A[j] + fr * A[j + 1]);
      let o2 = bl * ((1 - fr) * B[j] + fr * B[j + 1]);
      o2 *= 0.5;
      this.ph += inc;
      x = -(o1 + o2);
      x = this.hp1.paso(x);
      x = this.filtro.paso(x);
      x = this.aa.paso(x);
    }
    x = this.ap.paso(x);
    x = this.hp2.paso(x);
    x = this.notch.paso(x);
    return x * amp * this.ampScaler;
  }
  /* ¿Se puede dormir? Sin nota y con la amplitud ya en nada. */
  callada() { return this.duerme && !this.aOn && Math.abs(this.declic.y1) < 1e-7 && Math.abs(this.aPrev) < 1e-7; }
}
/* Los mandos de la ficha que entiende el procesador; lo demás —los del
   secuenciador— se guarda y no se usa. */
const TB_DEF = { wav: 0, tun: 440, cut: 500, res: 50, env: 25, dec: 400, acc: 50, sld: 60, flt: 0, vol: -6 };
const TB_FLT = [15, 3, 4];
/* Open303 saca 1,25 de pico con sus valores de fábrica y 2,4 con todo a tope.
   Con 0,5 su línea de fábrica sale a unos −20 LUFS con el Volumen en −6 dB, la
   sonoridad de los presets de los demás instrumentos, y la escala del Volumen
   sigue siendo la del original (−60 a 0 dB). Era 0,25 el día que nació: los
   presets no llegaban a −20 LUFS ni con el Volumen a tope. */
const TB_GAN = 0.5;
class Tb303Processor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, TB_DEF);
    this.v = new TbVoz(sampleRate);
    this.q = [];
    this.sucio = true;
    this.desl = new Desliza(['cut'], ['res', 'env']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') { if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v; this.sucio = true; }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'cc') this.q.push(m);
      else if (m.t === 'panic') { this.q.length = 0; this.v.todoOff(); this.v.pitchWheel = 1; }
    };
  }
  /* Lo que cambia con un mando, sólo cuando cambia. */
  aplicar() {
    const p = this.p, v = this.v;
    v.blend = Math.max(0, Math.min(1, p.wav / 100));
    v.tuning = Math.max(400, Math.min(480, +p.tun || 440));
    v.cutoff = Math.max(20, +p.cut || 500); v.envMod = Math.max(0, Math.min(100, +p.env));
    v.escalaEnv();
    v.filtro.ponerRes(Math.max(0, Math.min(100, +p.res)));
    v.normalDecay = Math.max(30, +p.dec || 400);
    v.accent = Math.max(0, Math.min(1, p.acc / 100));
    v.ponerDeslizar(Math.max(0, +p.sld));
    const m = TB_FLT[Math.max(0, Math.min(2, Math.round(+p.flt) || 0))];
    if (m !== v.filtro.modo) v.filtro.ponerModo(m);
    v.ponerVolumen(+p.vol);
  }
  evento(e) {
    const v = this.v;
    if (e.t === 'on') v.on(e.id, e.p, e.v);
    else if (e.t === 'off') v.off(e.id);
    else if (e.t === 'cc' && e.k === 'bend') v.pitchWheel = Math.pow(2, 2 * Math.max(-1, Math.min(1, +e.v)) / 12);
  }
  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    if (ini !== false && this.desl.paso(this.p, cn || n)) this.sucio = true;   // (6t) por celda: ver procCeldas
    if (this.sucio) { this.aplicar(); this.sucio = false; }
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    const L = out[0], R = out[1];
    const v = this.v;
    if (!pend.length && v.idle) { L.fill(0); if (R) R.fill(0); return true; }
    let qi = 0;
    for (let i = 0; i < n; i++) {
      while (qi < pend.length && pend[qi].f <= f0 + i) this.evento(pend[qi++]);
      if (v.idle) { L[i] = 0; continue; }
      let x = v.muestra() * TB_GAN;
      if (!(x === x) || Math.abs(x) > 1e6) { x = 0; v.filtro.reset(); v.idle = true; }
      L[i] = x;
      if (v.callada()) v.idle = true;
    }
    if (R) R.set(L);
    return true;
  }
}
registerProcessor('tb303-proc', Tb303Processor);

