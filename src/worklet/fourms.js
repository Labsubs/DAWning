/* ============================ FOURMS ============================ */
/* ============================================================================
   FOURMS · el Ensemble Oscillator de 4ms Company y Matthias Puech
   Lo pidió Lord Labsubs el 24-sep-2026, con el nombre puesto, y con lo que
   el módulo no tiene: filtro, envolventes, LFOs y matriz.

   ES UN PORT del firmware (github.com/4ms/enosc, `src/oscillator.hh`,
   `polyptic_oscillator.hh`, `distortion.hh`, `quantizer.hh`,
   `dynamic_data.cc` y el reparto de mandos de `control.hh`), pasado de coma
   fija a coma flotante. Su licencia, que obliga a llevarla con el código:

     Ensemble Oscillator source code is
     Copyright (c) 2020, Matthias Puech and Dan Green

     Redistribution and use in source and binary forms, with or without
     modification, are permitted provided that the following conditions are
     met:
     * Redistributions of source code must retain the above copyright notice,
       this list of conditions and the following disclaimer.
     * Redistributions in binary form must reproduce the above copyright
       notice, this list of conditions and the following disclaimer in the
       documentation and/or other materials provided with the distribution.
     THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
     IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO,
     THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
     PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
     CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
     EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
     PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
     PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
     LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
     NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
     SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

   CÓMO SUENA EL ORIGINAL. Dieciséis PARES de osciladores de seno. La altura
   del oscilador i es la de la Raíz más i veces la Dispersión, pasada por la
   ESCALA: cae entre dos notas de la escala, y el par las toca a las dos con
   un fundido —así la dispersión y la raíz se mueven sin saltos ni glissandos
   desafinados—. Cada oscilador pasa por TWIST —realimentación de fase,
   pulsar o la trituración a nivel de bits— y por WARP —plegado, polinomios de
   Chebyshev o tramos—, y se modulan en fase entre ellos —la CRUZADA: el
   grave a todos, en cadena o el agudo a todos—. El BALANCE inclina el nivel
   de cada uno respecto al anterior, y todo se normaliza por la suma.
   Cada cantidad se ATENÚA con la frecuencia del oscilador —`Antialias`—: un
   oscilador agudo se pliega menos, y así no se dobla.

   LO QUE PONE DAWNING. Cada nota es un ENSAMBLE entero: la nota es el
   `pitch` del original y la Raíz, el desplazamiento dentro de la escala.
   Cuatro voces, o una en MONO con Glide. Detrás, por voz, el filtro de la
   casa, dos ADSR y la matriz de siempre.
   FUERA quedan el Freeze y el aprendizaje de escalas del módulo.
   ========================================================================== */
const FMS_VOCES = 4, FMS_OSC = 16, FMS_BLOQUE = 8;
/* El seno, en tabla: 4096 puntos e interpolación lineal. */
const FMS_SN = 4096;
const FMS_SENO = (() => { const t = new Float32Array(FMS_SN + 1); for (let i = 0; i <= FMS_SN; i++) t[i] = Math.sin(2 * Math.PI * i / FMS_SN); return t; })();
/* El plegador de `dynamic_data.cc`, con sus dos rarezas copiadas tal cual: el
   `fold_size − 3` del divisor y que cada entrada guarde el valor ANTERIOR y la
   diferencia hasta el suyo. Suena a como suena por eso. */
const FMS_FOLD_N = 1025;
const [FMS_FOLD_A, FMS_FOLD_D, FMS_FOLD_MAX] = (() => {
  const A = new Float64Array(FMS_FOLD_N), D = new Float64Array(FMS_FOLD_N);
  const seno = x => { let y = x * 2 - 1; y = 4 * (y - y * Math.abs(y)); return 0.225 * (y * Math.abs(y) - y) + y; };
  let prev = 0;
  for (let i = 0; i < FMS_FOLD_N; i++) {
    let x = i / (FMS_FOLD_N - 3);
    x = 6 * (2 * x - 1);
    const g = 1 / (1 + Math.abs(x));
    let p = 16 / (2 * Math.PI) * x * g;
    while (p > 1) p--;
    while (p < 0) p++;
    x = -g * (x + seno(p));
    if (i === 0) { A[i] = x; D[i] = 0; } else { A[i] = prev; D[i] = x - prev; }
    prev = x;
  }
  const M = new Float64Array((FMS_FOLD_N - 1) / 2 + 1), ini = (FMS_FOLD_N - 1) / 2;
  let mx = 0;
  for (let i = 0; i < M.length; i++) { mx = Math.max(mx, Math.abs(A[i + ini])); M[i] = 0.92 / (mx + 0.00001); }
  return [A, D, M];
})();
/* Chebyshev: T1 … T16 en tablas de 513 puntos sobre [−1, 1]. */
const FMS_CHEBY = (() => {
  const n = 513, T = [];
  for (let k = 0; k < 16; k++) T.push(new Float64Array(n));
  for (let i = 0; i < n; i++) T[0][i] = i * 2 / (n - 1) - 1;
  for (let i = 0; i < n; i++) T[1][i] = 2 * T[0][i] * T[0][i] - 1;
  for (let k = 2; k < 16; k++) for (let i = 0; i < n; i++) T[k][i] = 2 * T[0][i] * T[k - 1][i] - T[k - 2][i];
  return T;
})();
/* Los ocho moldeadores de tramos, en doceavos, de `dynamic_data.cc`. */
const FMS_TRI = [
  [-12, -9, -6, -3, 0, 3, 6, 9, 12], [-12, -12, -8, -4, 0, 4, 8, 12, 12],
  [-12, -12, -12, -6, 0, 6, 12, 12, 12], [-12, -12, -12, -12, 0, 12, 12, 12, 12],
  [-12, -6, -12, -6, 0, 6, 12, 6, 12], [-12, -6, 0, -12, 0, 12, 0, 6, 12],
  [-12, -6, 12, -12, 0, 12, -12, 6, 12], [12, -12, 12, -12, 0, 12, -12, 12, -12]
].map(r => r.map(v => v / 12));
/* Cuánto se atenúa la suma según cuántos osciladores suenan: la cola de la
   suma de N ruidos uniformes, calculada por `data.py` y copiada aquí. */
const FMS_NORM = [0, -0.4, 0.001304, 0.000978, 0.003135, 0.007874, 0.018182, 0.031219, 0.047749,
  0.066667, 0.087679, 0.109426, 0.132743, 0.156502, 0.180812, 0.205415, 0.230073];
/* La salida del original está hecha para no recortar con dieciséis
   osciladores retorcidos; con los de fábrica queda baja. Medido: con esto, el
   pico de un Do4 de fábrica queda en 0,27, donde HarmOSC y Texcel. */
const FMS_GAN = 2.5;
const FMS_DEF = {
  esc: 2, raiz: 0, disp: 20, desaf: 10, bal: 0, nosc: 8, cont: 87, est: 0,
  tMod: 0, tw: 0, wMod: 0, wa: 0, xMod: 1, xm: 0,
  oct: 0, fino: 0, gl: 0.05, mono: 0,
  fMod: 0, ft: 0, cut: 20000, res: 0, fKey: 0, fEnv: 0, fVel: 0, fDrv: 0,
  fa: 0.002, fd: 0.3, fs: 0, fr: 0.3,
  a: 0.005, d: 0.3, s: 100, r: 0.3, vVol: 70,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1,
  vol: -12
};
for (let k = 1; k <= RV_RANURAS; k++) {
  FMS_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; FMS_DEF['m' + k + 'd'] = 0; FMS_DEF['m' + k + 'a'] = 0; FMS_DEF['m' + k + 'x'] = 3;
}
/* Orígenes: 0-2 los LFOs, 3 la envolvente de filtro, 4 la velocidad, 5 la
   nota y 6 un aleatorio por nota, de 0 a 1. Destinos: casan con `FMS_DST`
   de la interfaz; son datos del proyecto, los nuevos al final. Los del
   ensamble mueven el MANDO —en recorrido—, y la curva del original se aplica
   después, como si el mando estuviera en otro sitio. */
const FMS_D_TONO = 1, FMS_D_RAIZ = 2, FMS_D_DISP = 3, FMS_D_DESAF = 4, FMS_D_BAL = 5;
const FMS_D_TW = 6, FMS_D_WA = 7, FMS_D_XM = 8, FMS_D_CUT = 9, FMS_D_RES = 10, FMS_D_VOL = 11, FMS_D_PAN = 12;
const FMS_D_L1R = 13, FMS_D_L2R = 14, FMS_D_L3R = 15;
/* Los cuatro tramos de la ENVOLVENTE y de la ENV. FILTRO, al final de la lista
   porque el índice es dato del proyecto. */
const FMS_D_A = 16, FMS_D_D = 17, FMS_D_S = 18, FMS_D_R = 19, FMS_D_FA = 20, FMS_D_FD = 21, FMS_D_FS = 22, FMS_D_FR = 23;

class FmsVoz {
  constructor() {
    const N = 2 * FMS_OSC;
    this.on = false; this.gate = false; this.id = null; this.edad = 0;
    this.nota = 60; this.vel = 0; this.rnd = 0; mpeVozCero(this);
    this.semi = 60; this.semiT = 60; this.semiPaso = 0; this.semiN = 0;
    // por oscilador (dos por par): fase, estado del filtro de la realimentación y lo interpolado
    this.ph = new Float64Array(N); this.lp = new Float64Array(N);
    this.fd = new Float64Array(N); this.tw = new Float64Array(N); this.wa = new Float64Array(N); this.md = new Float64Array(N);
    let sem = 97;
    for (let i = 0; i < N; i++) { sem = (sem * 1664525 + 1013904223) >>> 0; this.ph[i] = sem / 4294967296; }
    this.cf = new Float64Array(FMS_OSC);           // el fundido de cada par, filtrado
    this.mb = new Float64Array((FMS_OSC + 1) * FMS_BLOQUE);   // los bloques de modulación cruzada
    this.oL = new Float64Array(FMS_BLOQUE); this.oR = new Float64Array(FMS_BLOQUE);
    this.tMod = -1; this.wMod = -1; this.xMod = -1;
    this.ae = 0; this.aSt = 0; this.fe = 0; this.fSt = 0;
    this.icL = new Float64Array(6); this.icR = new Float64Array(6);
    this.co = { g: -1, G: 0, H: 1, G2: 0, G4: 0, d1: 1, d2: 1, d3: 1, d4: 1, c1: 0, c2: 0, c3: 0, sens: 0 };
    this.fcPrev = -1; this.fmPrev = -1;
    this.dcxL = 0; this.dcyL = 0; this.dcxR = 0; this.dcyR = 0;
  }
  limpiar() {
    this.lp.fill(0); this.fd.fill(0); this.mb.fill(0); this.cf.fill(0);
    this.icL.fill(0); this.icR.fill(0); this.fcPrev = -1;
    this.dcxL = this.dcyL = this.dcxR = this.dcyR = 0;
    this.tMod = this.wMod = this.xMod = -1;
  }
}

/* ---------------- UN BLOQUE DEL ENSAMBLE, en una voz ----------------
   `Oscillators::Process` del original: los dieciséis pares, cada uno con
   sus dos osciladores, sus modulaciones cruzadas y su salida a un lado.
   Función SUELTA y no método desde el 25-sep-2026: la llaman FourMS y el
   motor FOURMS de Modulor, y así los dos suenan con el mismo código. `v` es
   un `FmsVoz` —o cualquier cosa con sus campos del ensamble—, `pp` el par
   de `fmsEscala` y `cfCo` el filtro del fundido, que depende de la
   frecuencia de muestreo. */
function fmsBloque(v, c, pp, cfCo) {
  const B = FMS_BLOQUE, oL = v.oL, oR = v.oR, mb = v.mb;
  oL.fill(0); oR.fill(0);
  const n = c.n, sc = c.sc, tM = c.tM, wM = c.wM, xM = c.xM, est = c.est;
  if (tM !== v.tMod || wM !== v.wMod || xM !== v.xMod) {
    // al cambiar de modo, las cantidades SALTAN al valor nuevo: la rampa cruzaría escalas distintas
    v.tMod = tM; v.wMod = wM; v.xMod = xM; v.saltar = true;
  }
  let amp = 1, amps = 0, quedan = n;
  let root = c.root, detune = c.detune, dAcc = 0;
  const invSr = 1 / sampleRate;
  for (let i = 0; i < FMS_OSC; i++) {
    // la altura del par, por la escala
    fmsEscala(sc, root < 0 ? 0 : root, pp);
    const f1 = Math.pow(2, (pp[0] + c.pitch + dAcc - 69) / 12) * 440 * invSr;
    const f2 = Math.pow(2, (pp[1] + c.pitch + dAcc - 69) / 12) * 440 * invSr;
    const cfRaw = pp[2];
    root += c.spread; detune *= -1.2; dAcc += detune;
    // el nivel del par: el balance lo inclina respecto al anterior
    const a = quedan > 1 ? amp : quedan > 0 ? amp * quedan : 0;
    amps += a; amp *= c.balance; quedan--;
    if (a === 0) continue;                        // callado: ni suena ni modula a nadie que suene
    /* MONO (11-oct-2026, la cuarta posición, al final de la lista porque el
       índice se guarda): todos al mismo lado y se copia al otro abajo. Con
       uno solo, ALTERNOS lo deja entero en la izquierda. */
    const izq = est === 3 ? true : est === 0 ? !(i & 1) : est === 1 ? i < n / 2 : i === 0;
    const out = izq ? oL : oR;
    // qué bloque de modulación lee y cuál escribe
    let mIn = -1, mOut = -1;
    if (xM === 0) { if (i === 0) mOut = 0; else mIn = 0; }
    else if (xM === 1) { if (i === 0) mOut = 1; else { mIn = i; mOut = i + 1; } }
    else { if (i === n - 1) mOut = 0; else mIn = 0; }
    // el fundido del par, con la forma que lo hace fácil de afinar
    let x = (cfRaw - c.cfFac) / (1 - 2 * c.cfFac);
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    if (!(c.cfFac < 0.5)) x = cfRaw < 0.5 ? 0 : 1;
    const cf = v.cf[i] += (x - v.cf[i]) * cfCo;
    const o0 = 2 * i, o1 = o0 + 1;
    if (cf === 0) v.ph[o1] = v.ph[o0];
    if (cf === 1) v.ph[o0] = v.ph[o1];
    if (mOut >= 0) mb.fill(0, mOut * B, mOut * B + B);
    /* Los tres números van por FMS_ARG y no como argumentos: fmsOscBloque es
       demasiado grande para que V8 lo inserte en línea, y cada número que
       cruza una llamada así se guarda en el montón (29-nov-2026). */
    const E = FMS_ARG;
    E[0] = f1; E[1] = 1 - cf; E[2] = a; fmsOscBloque(v, o0, c, mIn, mOut, out);
    E[0] = f2; E[1] = cf; E[2] = a; fmsOscBloque(v, o1, c, mIn, mOut, out);
  }
  v.saltar = false;
  // la suma, normalizada como en el original
  let atten = 1 / (amps || 1);
  const bal = c.balance <= 1 ? c.balance : 1 / c.balance;
  atten *= 0.5 + (0.5 + FMS_NORM[Math.max(0, Math.min(16, Math.round(n)))]) * bal;
  let a1 = atten, a2 = atten;
  if (est === 2) { a1 = 0.7; a2 = 0.6 * atten; }
  /* En MONO todo está en la izquierda: va a los dos lados a −3 dB, que es la
     misma potencia que repartido. */
  if (est === 3) { const a = atten * Math.SQRT1_2; for (let j = 0; j < B; j++) { const x = oL[j] * a; oL[j] = x; oR[j] = x; } return; }
  for (let j = 0; j < B; j++) { oL[j] *= a1; oR[j] *= a2; }
}
/* Un oscilador, un bloque: `Oscillator::Process` con su antialias. */
const FMS_ARG = new Float64Array(3);             // fr, fade, amp: ver fmsBloque
function fmsOscBloque(v, k, c, mIn, mOut, out) {
  const fr = FMS_ARG[0], fade = FMS_ARG[1], amp = FMS_ARG[2];
  const B = FMS_BLOQUE, mb = v.mb;
  const f = fr > 0.5 ? 0.5 : fr;
  const u2 = Math.max(0, 1 - 2 * f), u2c = u2 * u2;
  const fdT = fade * Math.max(0, 1 - 4 * f * f);
  const mdT = c.xm * u2c;
  const tM = c.tM, wM = c.wM;
  let twT = tM === 0 ? c.tw * u2c : tM === 1 ? (c.tw - 1) * Math.pow(u2, 16) + 1 : c.tw;
  let waT;
  if (wM === 0) { const u8 = Math.max(0, 1 - 8 * f); waT = Math.max(0.004, c.wa * u8 * u8 * u8 * u8); }
  else if (wM === 1) waT = c.wa * Math.max(0, 1 - 6 * f);
  else { const u4 = 1 - 4 * f; waT = Math.max(0, c.wa * u4 * u4 * u4); }
  if (v.saltar) { v.tw[k] = twT; v.wa[k] = waT; v.md[k] = mdT; }
  // un oscilador que no suena ni va a sonar sólo deja su modulación: un seno a cero más uno
  if (fdT === 0 && v.fd[k] === 0) {
    if (mOut >= 0) { const o = mOut * B, m0 = v.md[k], dm = (mdT - m0) / B; for (let j = 0; j < B; j++) mb[o + j] += m0 + dm * (j + 1); }
    v.tw[k] = twT; v.wa[k] = waT; v.md[k] = mdT;
    return;
  }
  const dfd = (fdT - v.fd[k]) / B, dtw = (twT - v.tw[k]) / B, dwa = (waT - v.wa[k]) / B, dmd = (mdT - v.md[k]) / B;
  let fd = v.fd[k], tw = v.tw[k], wa = v.wa[k], md = v.md[k];
  let ph = v.ph[k], lp = v.lp[k];
  const S = FMS_SENO, SN = FMS_SN;
  const oIn = mIn * B, oOut = mOut * B;
  for (let j = 0; j < B; j++) {
    fd += dfd; tw += dtw; wa += dwa; md += dmd;
    ph += fr; if (ph >= 1) ph -= 1;
    let fase = ph;
    if (mIn >= 0) { fase += mb[oIn + j]; fase -= Math.floor(fase); }
    // TWIST
    let x;
    if (tM === 0) {
      const fb = tw;
      let q = fase + lp * fb + fb; q -= Math.floor(q);
      const t = q * SN, i = t | 0; x = S[i] + (S[i + 1] - S[i]) * (t - i);
      lp += (x - lp) * 0.25;
    } else {
      if (tM === 1) { fase *= tw; if (fase >= 1) fase = 0; }
      else {
        const P = (fase * 4294967296) >>> 0, am = Math.floor(tw * 65536) / 65536;
        const A = (((P >>> 16) / 65536) * am * 4294967296) >>> 0, Bq = (0.25 * am * 4294967296) >>> 0;
        fase = ((P ^ A ^ Bq) >>> 0) / 4294967296;
      }
      const t = fase * SN, i = t | 0; x = S[i] + (S[i + 1] - S[i]) * (t - i);
    }
    // WARP
    if (wM === 0) {
      if (wa > 0.005) {
        const s = x * wa, t = (s + 1) * 0.5 * (FMS_FOLD_N - 1);
        let i = t | 0; if (i > FMS_FOLD_N - 1) i = FMS_FOLD_N - 1; if (i < 0) i = 0;
        const r = FMS_FOLD_A[i] + FMS_FOLD_D[i] * (t - i);
        const tm = wa * (FMS_FOLD_MAX.length - 1), im = Math.min(FMS_FOLD_MAX.length - 2, tm | 0);
        x = r * (FMS_FOLD_MAX[im] + (FMS_FOLD_MAX[im + 1] - FMS_FOLD_MAX[im]) * (tm - im));
      }
    } else if (wM === 1) {
      const am = wa * 14, ix = am | 0, fx = am - ix;
      const t = (x + 1) * 0.5 * 512, i = Math.min(511, t | 0), u = t - i;
      const T1 = FMS_CHEBY[ix], T2 = FMS_CHEBY[ix + 1];
      const s1 = T1[i] + (T1[i + 1] - T1[i]) * u, s2 = T2[i] + (T2[i + 1] - T2[i]) * u;
      x = s1 + (s2 - s1) * fx;
    } else {
      const am = wa * 7, ix = Math.min(6, am | 0), fx = am - ix;
      const t = (x + 1) * 0.5 * 8, i = Math.min(7, t | 0), u = t - i;
      const T1 = FMS_TRI[ix], T2 = FMS_TRI[ix + 1];
      const s1 = T1[i] + (T1[i + 1] - T1[i]) * u, s2 = T2[i] + (T2[i + 1] - T2[i]) * u;
      x = s1 + (s2 - s1) * fx;
    }
    x *= fd;
    if (mOut >= 0) mb[oOut + j] += (x + 1) * md;
    out[j] += x * amp;
  }
  v.ph[k] = ph; v.lp[k] = lp; v.fd[k] = fdT; v.tw[k] = twT; v.wa[k] = waT; v.md[k] = mdT;
}

class FourMSProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, FMS_DEF);
    this.p.bpm = 120;
    this.v = []; for (let i = 0; i < FMS_VOCES; i++) this.v.push(new FmsVoz());
    this.q = []; this.n = 0; this.ultSemi = null;
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false;
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.pp = [0, 0, 0];                          // el par de `fmsEscala`
    this.dcCo = 1 - 0.005 * 48000 / sampleRate;   // el bloqueador de continua del original, a 48 kHz
    this.cfCo = 1 - Math.pow(0.9, 48000 / sampleRate);   // el filtro del fundido: 0,1 por bloque a 48 kHz
    this.compilarMatriz();
    this.desl = new Desliza(['cut'], ['res']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v;
        const k = m.k;
        if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
      }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.q.push(m);
      else if (m.t === 'panic') { this.kill = this.killN; this.q.length = 0; }
    };
  }
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    this.mLfo = r[FMS_D_L1R] !== undefined || r[FMS_D_L2R] !== undefined || r[FMS_D_L3R] !== undefined;
    this.mEnv = false;
    for (let dd = FMS_D_A; dd <= FMS_D_FR; dd++) if (r[dd] !== undefined) this.mEnv = true;
  }
  /* Envoltorio pequeño y el cuerpo en `modAtE`, con el valor por `this.mdA`
     (ver el de Surgeon, 30-nov-2026). */
  modAt(dst, v) {
    const a = this.mdA || (this.mdA = new Float64Array(4));
    this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 10 ? this.__susS || 0 : !v ? 0 : s === 3 ? v.fe : s === 4 ? v.vel * 2 - 1 : s === 5 ? (v.nota - 60) / 24
        : s === 6 ? v.rnd : mpeFuente(this, v, s - 7);
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  lfos(m) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    /* Las ranuras con multiplicador, con la misma fase de principio de tramo. */
    if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
    let r1 = p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.hayRutas && this.mLfo) {
      const q1 = this.modAt(FMS_D_L1R, null), q2 = this.modAt(FMS_D_L2R, null), q3 = this.modAt(FMS_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  evento(e) {
    const p = this.p;
    if (e.t === 'x') { mpeVozX(this.v, e); return; }
    if (e.t === 'off') {
      for (const v of this.v) if (v.on && v.id === e.id) v.gate = false;
      return;
    }
    const mono = p.mono > 0.5;
    let v;
    if (mono) {
      v = this.v[0];
      for (let i = 1; i < this.v.length; i++) this.v[i].on = false;
      if (v.on && v.gate) { v.id = e.id; v.nota = e.p; v.vel = e.v / 127; this.deslizar(v, e.p); return; }
    } else {
      v = this.v.find(x => !x.on);
      if (!v) v = this.v.reduce((a, b) => a.edad < b.edad ? a : b);
    }
    const libre = !v.on;
    v.on = true; v.gate = true; v.id = e.id; v.edad = ++this.n;
    v.nota = e.p; v.vel = e.v / 127; v.rnd = Math.random(); mpeVozCero(v);
    if (mono && this.ultSemi !== null && p.gl > 0) { v.semi = this.ultSemi; this.deslizar(v, e.p); }
    else { v.semi = e.p; v.semiT = e.p; v.semiN = 0; }
    this.ultSemi = e.p;
    v.aSt = 0; v.fSt = 0;
    if (libre) { v.ae = 0; v.fe = 0; v.limpiar(); }
  }
  deslizar(v, nota) {
    const n = Math.max(1, Math.round(Math.max(0, this.p.gl) * sampleRate / FMS_BLOQUE));
    v.semiT = nota; v.semiN = n; v.semiPaso = (nota - v.semi) / n;
    this.ultSemi = nota;
  }
  ensamble(v, c) { fmsBloque(v, c, this.pp, this.cfCo); }
  /* POR CELDAS DE 128 (29-nov-2026, fase 1 del motor nativo). Lo que se hacía
     una vez por bloque —deslizar los mandos y callar del todo si no suena
     nada— se hace por celdas de 128 muestras contadas desde la trama 0: el
     bloque se reparte en trozos que no cruzan una celda, y cada uno es lo
     que antes era un bloque. Con bloques de 128 es una sola llamada, la de
     siempre; con otro tamaño, las mismas decisiones en las mismas muestras. */
  process(_, outputs) {
    const out = outputs[0], n = out[0].length, f0 = currentFrame;
    let s = 0;
    while (s < n) { const e = Math.min(n, s + 128 - ((f0 + s) % 128)); this.trozo(out, s, e - s, f0 + s); s = e; }
    return true;
  }
  trozo(out, o, n, f0) {
    const p = this.p;
    if (f0 % 128 === 0) this.desl.paso(this.p, 128);
    for (let c = 0; c < out.length; c++) out[c].fill(0, o, o + n);
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0, vivas = false;
    for (const v of this.v) if (v.on) { vivas = true; break; }
    if (f0 % 128 === 0) {
      const fc = f0 + 128;
      this.dormida = !vivas && !pend.length && !this.q.some(e => e.f < fc) && !this.kill;
    }
    if (this.dormida) return;
    const OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    const sr = sampleRate, dt = 1 / sr, hay = this.hayRutas;
    const esc = FMS_ESCALAS[Math.max(0, Math.min(FMS_ESCALAS.length - 1, Math.round(p.esc) || 0))];
    const nOsc = Math.max(1, Math.min(FMS_OSC, Math.round(p.nosc) || 1));
    const tM = Math.max(0, Math.min(2, Math.round(p.tMod) || 0)), wM = Math.max(0, Math.min(2, Math.round(p.wMod) || 0));
    const xM = Math.max(0, Math.min(2, Math.round(p.xMod) || 0)), est = Math.max(0, Math.min(3, Math.round(p.est) || 0));
    /* El Continuo: cuánto se funden las dos notas de un par. En el original es
       el `crossfade_factor`, de 0,5 —salta de nota en nota— a 0 —desliza—. */
    const cn = Math.max(0, Math.min(1, p.cont / 100)), cfFac = (1 - cn * cn) * 0.5;
    const fMod = Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(p.fMod) || 0));
    const ft = Math.min(Math.round(p.ft) || 0, Math.min(3, FIL_MOD_NT[fMod]) - 1);
    /* El EMPUJE, como en Modulor: de 1 a 12 es lo que entra en el `tanh` del
       modelo. A 0 es el 1 de siempre. El LIMPIO no satura y no lo usa. */
    const fDrv = 1 + Math.max(0, Math.min(1, p.fDrv / 100)) * 11;
    const sinFiltro = fMod === 0 && ft === 0 && p.cut >= 20000 && !(p.res > 0) && !p.fEnv && !p.fVel && !p.fKey
      && !(hay && (this.rutas[FMS_D_CUT] || this.rutas[FMS_D_RES]));
    const res01 = Math.max(0, Math.min(1, p.res / 100));
    const aInc = dt / Math.max(0.0005, p.a), faInc = dt / Math.max(0.0005, p.fa);
    const dCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.d)), rCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.r));
    const fdCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fd)), frCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fr));
    const sus = Math.max(0, Math.min(1, p.s / 100)), fsus = Math.max(0, Math.min(1, p.fs / 100));
    const vVol = Math.max(0, Math.min(1, p.vVol / 100));
    const gOut = Math.pow(10, p.vol / 20) * FMS_GAN;
    const oct = p.oct * 12 + p.fino / 100;
    const cc = { n: nOsc, sc: esc, tM, wM, xM, est, cfFac, root: 0, pitch: 0, spread: 0, detune: 0, balance: 1, tw: 0, wa: 0, xm: 0 };
    const pot = x => x < 0 ? 0 : x > 1 ? 1 : x;
    const dcCo = this.dcCo, dcG = (1 + dcCo) * 0.5;

    for (let i0 = 0; i0 < n; i0 += FMS_BLOQUE) {
      const m = Math.min(FMS_BLOQUE, n - i0);
      while (qi < pend.length && pend[qi].f <= f0 + i0 + m - 1) this.evento(pend[qi++]);
      this.lfos(m);
      for (const v of this.v) {
        if (!v.on) continue;
        mpeVozTramo(v, m);
        // --- la matriz, una vez por bloque ---
        let semiM = 0, raizM = 0, dispM = 0, desafM = 0, balM = 0, twM = 0, waM = 0, xmM = 0, cutM = 0, resM = 0, gM = 1, pan = 0;
        if (hay) {
          semiM = this.modAt(FMS_D_TONO, v) * 24; raizM = this.modAt(FMS_D_RAIZ, v) * 48;
          dispM = this.modAt(FMS_D_DISP, v); desafM = this.modAt(FMS_D_DESAF, v); balM = this.modAt(FMS_D_BAL, v);
          twM = this.modAt(FMS_D_TW, v); waM = this.modAt(FMS_D_WA, v); xmM = this.modAt(FMS_D_XM, v);
          cutM = this.modAt(FMS_D_CUT, v) * 6; resM = this.modAt(FMS_D_RES, v);
          const mg = this.modAt(FMS_D_VOL, v); if (mg) gM = Math.max(0, Math.min(2, 1 + mg));
          pan = Math.max(-1, Math.min(1, this.modAt(FMS_D_PAN, v)));
        }
        // --- los mandos del ensamble, con las curvas de `control.hh` ---
        if (v.semiN > 0) { v.semi += v.semiPaso; if (--v.semiN === 0) v.semi = v.semiT; }
        cc.pitch = v.semi + oct + semiM + (v.xbs ? v.xbs * mpeRangoW(p) * 12 : 0);
        cc.root = Math.max(0, p.raiz + raizM);
        cc.spread = pot(p.disp / 100 + dispM) * (10 / FMS_OSC) * 12;
        let d = pot(p.desaf / 100 + desafM); d = d * d * d * d; cc.detune = d * 10 / FMS_OSC;
        let b = pot((p.bal / 100 + 1) / 2 + balM) * 2 - 1; cc.balance = Math.pow(2, b * b * b * 4);
        let t = pot(p.tw / 100 + twM); t = Math.max(0, (t - 0.01) / 0.99);
        cc.tw = tM === 0 ? t * t * 0.7 : tM === 1 ? Math.pow(2, t * t * 6) : t * t * 0.5;
        let w = pot(p.wa / 100 + waM); w = Math.max(0, (w - 0.01) / 0.99);
        cc.wa = wM === 0 ? w * w * 0.9 + 0.004 : w;
        let xm = pot(p.xm / 100 + xmM); xm = Math.max(0, (xm - 0.01) / 0.99);
        cc.xm = xm * 6 / nOsc * (xM === 0 ? 6 : xM === 1 ? 0.9 : 4);
        // --- el ensamble ---
        this.ensamble(v, cc);
        // --- el filtro: coeficientes por bloque ---
        let res = 0;
        if (!sinFiltro) {
          const expo = (p.fEnv / 100) * v.fe * 5 + (p.fKey / 100) * (v.nota - 60) / 12 + (p.fVel / 100) * (v.vel - 1) * 4 + cutM;
          const fc = Math.max(20, Math.min(sr * 0.45, p.cut * Math.pow(2, expo)));
          if (fc !== v.fcPrev || fMod !== v.fmPrev) { v.fcPrev = fc; v.fmPrev = fMod; filCoefs(v.co, Math.tan(Math.PI * fc / sr), fMod); }
          res = Math.max(0, Math.min(1, res01 + resM));
        }
        const gV = (1 - vVol + vVol * v.vel) * gM;
        const panL = pan > 0 ? 1 - pan : 1, panR = pan < 0 ? 1 + pan : 1;
        const oL = v.oL, oR = v.oR;
        /* Las dos envolventes, si la matriz las mueve: por voz y por bloque,
           como todo lo demás de la matriz. Los TIEMPOS se multiplican —×4 por
           unidad de cantidad, dos octavas, lo mismo que la velocidad de los
           LFOs y que en Surgeon— y los SOSTENIDOS, que son un nivel, se suman. */
        let vaI = aInc, vdC = dCo, vS = sus, vrC = rCo, vfaI = faInc, vfdC = fdCo, vfS = fsus, vfrC = frCo;
        if (hay && this.mEnv) {
          let q = this.modAt(FMS_D_A, v); if (q) vaI = dt / Math.max(0.0005, p.a * Math.pow(4, q));
          q = this.modAt(FMS_D_D, v); if (q) vdC = Math.exp(-dt * 6.9 / Math.max(0.001, p.d * Math.pow(4, q)));
          q = this.modAt(FMS_D_S, v); if (q) vS = pot(sus + q);
          q = this.modAt(FMS_D_R, v); if (q) vrC = Math.exp(-dt * 6.9 / Math.max(0.001, p.r * Math.pow(4, q)));
          q = this.modAt(FMS_D_FA, v); if (q) vfaI = dt / Math.max(0.0005, p.fa * Math.pow(4, q));
          q = this.modAt(FMS_D_FD, v); if (q) vfdC = Math.exp(-dt * 6.9 / Math.max(0.001, p.fd * Math.pow(4, q)));
          q = this.modAt(FMS_D_FS, v); if (q) vfS = pot(fsus + q);
          q = this.modAt(FMS_D_FR, v); if (q) vfrC = Math.exp(-dt * 6.9 / Math.max(0.001, p.fr * Math.pow(4, q)));
        }
        for (let j = 0; j < m; j++) {
          if (v.gate) {
            if (v.aSt === 0) { v.ae += vaI; if (v.ae >= 1) { v.ae = 1; v.aSt = 1; } }
            else v.ae = vS + (v.ae - vS) * vdC;
            if (v.fSt === 0) { v.fe += vfaI; if (v.fe >= 1) { v.fe = 1; v.fSt = 1; } }
            else v.fe = vfS + (v.fe - vfS) * vfdC;
          } else { v.ae *= vrC; v.fe *= vfrC; }
          // el bloqueador de continua del original, por lado
          let xL = oL[j], xR = oR[j];
          let y = dcG * (xL - v.dcxL) + dcCo * v.dcyL; v.dcxL = xL; v.dcyL = y; xL = y;
          y = dcG * (xR - v.dcxR) + dcCo * v.dcyR; v.dcxR = xR; v.dcyR = y; xR = y;
          if (!sinFiltro) {
            if (fMod === 0) {
              const g = v.co.g, kk = Math.max(0.07, 1.4142 - res * 1.35);
              const a1 = 1 / (1 + g * (g + kk)), a2 = g * a1, a3 = g * a2;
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
          const g = v.ae * gV;
          OL[o + i0 + j] += xL * g * panL; OR[o + i0 + j] += xR * g * panR;
        }
        if (!v.gate && v.ae < 1e-4) { v.on = false; v.id = null; }
      }
    }
    for (let i = o; i < o + n; i++) {
      let l = OL[i] * gOut, r = OR === OL ? l : OR[i] * gOut;
      if (this.kill > 0) {
        const k = this.kill / this.killN; l *= k; r *= k;
        if (--this.kill === 0) { for (const v of this.v) { v.on = false; v.id = null; v.ae = 0; } l = 0; r = 0; }
      }
      OL[i] = l; if (OR !== OL) OR[i] = r;
    }
  }
}
registerProcessor('fourms-proc', FourMSProcessor);

