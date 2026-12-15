/* ============================ TUNING ============================
   El afinador (12-oct-2026). No suena: la señal sale tal cual —o callada con
   SILENCIAR, en un fundido de 5 ms— y lo que hace es OÍR. Hereda de aTuna el
   detector entero —`oir`, que guarda, diezma y mira cada salto, y `detectar`,
   que es YIN sobre lo diezmado afinado después a la tasa completa con una
   parábola— y no corre nada de la PSOLA: sin latencia.
   DOS RANGOS, porque YIN necesita ver más de un periodo y el diezmado decide
   cuánto cuesta mirarlo (`TUN_MODOS`):
     · NORMAL — a 12 kHz, de 52 Hz —un semitono por debajo de La1— a 2 kHz,
       256 muestras de integración y un salto de 64: unos 40 ms de ventana.
     · GRAVE — a 3 kHz, de 26 Hz —por debajo de La0— a 500 Hz, 192 de
       integración y un salto de 32: unos 110 ms, para el Mi de un bajo
       (41 Hz) y el Si de uno de cinco cuerdas (31 Hz).
   La ventana de lo diezmado (`Wd`) es la integración más el periodo más
   largo, con cuatro de margen; `dif` se reserva para el mayor de los dos,
   para que cambiar de rango —en el `onmessage`— no aloje nada.
   Cada 1024 muestras manda la frecuencia —la media, en escala logarítmica,
   de lo que haya detectado en ese rato, o NaN— y el nivel de la entrada en
   dBFS, en un Float64Array que se reutiliza. La nota, los cents y la
   referencia son cosa del visor: no cambian lo que se oye. */
const TUN_MODOS = [
  { fs: 12000, fLo: 52, fHi: 2000, W: 256, hop: 64 },
  { fs: 3000, fLo: 26, fHi: 500, W: 192, hop: 32 }
];
class TuningProcessor extends AtunaProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions && o.processorOptions.p) || {};
    this.p = { modo: +q.modo || 0, mute: +q.mute || 0 };
    this.dif = new Float64Array(1024);
    this.modoAct = -1; this.configurar();
    this.g = this.p.mute > 0.5 ? 0 : 1;
    this.aG = 1 - Math.exp(-1 / (0.005 * sampleRate));
    this.sumF = 0; this.nF = 0; this.sumE = 0; this.nE = 0;
    this.msg = new Float64Array(3);
    const base = this.port.onmessage;
    this.port.onmessage = e => { base(e); this.configurar(); };
  }
  configurar() {
    const m = this.p.modo > 0.5 ? 1 : 0;
    if (m === this.modoAct) return;
    this.modoAct = m;
    const M = TUN_MODOS[m], sr = sampleRate;
    this.Q = Math.max(1, Math.round(sr / M.fs)); this.srd = sr / this.Q;
    const fc = Math.min(0.42 * this.srd, 0.45 * sr) / sr;
    this.lp1 = this.paso_bajo(fc); this.lp2 = this.paso_bajo(fc); this.qn = 0;
    this.fLo = M.fLo; this.fHi = M.fHi; this.W = M.W; this.hopD = M.hop;
    this.Wd = M.W + Math.ceil(this.srd / M.fLo) + 4;
    this.dec.fill(0); this.nd = 0;
  }
  /* Lo que el detector le pasa cada salto: sólo se acumula. */
  control(tc, T) {
    if (T > 0) { this.sumF += Math.log2(sampleRate / T); this.nF++; }
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    if (this.t !== this.t) this.t = currentFrame - 1;
    const tg = this.p.mute > 0.5 ? 0 : 1;
    let e = 0;
    for (let i = 0; i < n; i++) {
      const l = iL ? iL[i] : 0, r = iR ? iR[i] : 0;
      this.oir(l, r);
      e += l * l + r * r;
      if (this.g !== tg) { this.g += (tg - this.g) * this.aG; if (Math.abs(tg - this.g) < 1e-5) this.g = tg; }
      /* Con la ganancia en 1 esto es copiar: l · 1 es l, muestra a muestra. */
      oL[i] = l * this.g; oR[i] = r * this.g;
    }
    this.sumE += e; this.nE += 2 * n;
    if (this.nE >= 2048) {
      const M = this.msg;
      M[0] = this.nF ? Math.pow(2, this.sumF / this.nF) : NaN;
      M[1] = this.nF;
      M[2] = 10 * Math.log10(this.sumE / this.nE + 1e-20);
      this.port.postMessage(M);
      this.sumF = 0; this.nF = 0; this.sumE = 0; this.nE = 0;
    }
    return true;
  }
}
registerProcessor('tuning-proc', TuningProcessor);

/* ============================ EQ Y FILTROS ============================
   Los cuatro procesadores de la categoría Ecualización y filtros que llegaron
   el 1-nov-2026: SHAVR (el filtro de DJ), ROTEQ (el rotador de fase),
   BANDITO (el banco de filtros fijos con secuenciador) y EQLIBRUM (el
   ecualizador de fase lineal). Sus cuentas compartidas —coeficientes,
   repartos y curvas— viven en el bloque EQ Y FILTROS · lo que comparten la
   interfaz y el worklet, y llegan aquí por `WORKLET_SRC`.
   Los cuatro: estéreo, todo por mensaje y nada se aloja en `process()`.
   =================================================================== */

/* --- SHAVR ---
   Dos SVF de trapecios por canal: la primera sección sola es el filtro de
   12 dB y las dos en cascada, el de 24. Las dos corren SIEMPRE y la Pendiente
   funde una en otra en 20 ms, para que cambiarla sonando no chasquee. El
   mando se desliza 20 ms (`aS`) y los coeficientes se rehacen cada 16
   muestras: medio milisegundo, bastante más fino que lo que se oye.
   CON EL MANDO EN EL CENTRO LA SALIDA ES LA ENTRADA, muestra a muestra: la
   mezcla es `x + w·(y − x)` y en la zona muerta `w` es CERO, no casi cero; la
   salida se multiplica por una ganancia que, a 0 dB, es exactamente 1. */
class ShavrProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions && o.processorOptions.p) || {};
    const v = (k, d) => (q[k] === undefined ? d : +q[k]);
    this.p = { f: v('f', 0), res: v('res', 25), pend: v('pend', 1), out: v('out', 0) };
    this.x = this.p.f / 100;
    this.pb = this.p.pend > 0.5 ? 1 : 0;
    this.gs = Math.pow(10, this.p.out / 20);
    this.z = [new Float64Array(6), new Float64Array(6)];
    this.aS = 1 - Math.exp(-1 / (0.02 * sampleRate));
    this.e = {}; this.K = [0, 0, 0];
    this.c = new Float64Array(9);     // g y a1 a2 a3 de las tres secciones
    this.cuenta = 0;
    this.port.onmessage = e => { const m = e.data || {}; if (m.t === 'p') this.p[m.k] = +m.v; };
    this.coefs();
  }
  coefs() {
    const e = shvEstado(this.x, sampleRate, this.e), K = shvK(this.p.res / 100, e.r, this.K);
    const g = Math.tan(Math.PI * e.fc / sampleRate), c = this.c;
    for (let s = 0; s < 3; s++) {
      const a1 = 1 / (1 + g * (g + K[s]));
      c[s * 3] = a1; c[s * 3 + 1] = g * a1; c[s * 3 + 2] = g * g * a1;
    }
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const tx = Math.max(-1, Math.min(1, this.p.f / 100)), tpb = this.p.pend > 0.5 ? 1 : 0;
    const tg = Math.pow(10, this.p.out / 20), aS = this.aS, c = this.c, e = this.e;
    for (let ch = 0; ch < 2; ch++) { const z = this.z[ch]; for (let j = 0; j < 6; j++) if (!(z[j] === z[j]) || Math.abs(z[j]) > 1e6) z.fill(0); }
    for (let i = 0; i < n; i++) {
      if (this.x !== tx) { this.x += (tx - this.x) * aS; if (Math.abs(tx - this.x) < 1e-7) this.x = tx; }
      if (this.pb !== tpb) { this.pb += (tpb - this.pb) * aS; if (Math.abs(tpb - this.pb) < 1e-6) this.pb = tpb; }
      if (this.gs !== tg) { this.gs += (tg - this.gs) * aS; if (Math.abs(tg - this.gs) < 1e-7) this.gs = tg; }
      if (++this.cuenta >= 16) { this.cuenta = 0; this.coefs(); }
      const lp = e.lado < 0, k0 = this.K[0], k1 = this.K[1], k2 = this.K[2], w = e.w, pb = this.pb;
      for (let ch = 0; ch < 2; ch++) {
        const x = ch ? (iR ? iR[i] : 0) : (iL ? iL[i] : 0), z = this.z[ch];
        /* La sección de 12 dB. */
        let v3 = x - z[1], v1 = c[0] * z[0] + c[1] * v3, v2 = z[1] + c[1] * z[0] + c[2] * v3;
        z[0] = 2 * v1 - z[0]; z[1] = 2 * v2 - z[1];
        const y12 = lp ? v2 : x - k0 * v1 - v2;
        /* Las dos de 24 dB, en cascada. */
        v3 = x - z[3]; v1 = c[3] * z[2] + c[4] * v3; v2 = z[3] + c[4] * z[2] + c[5] * v3;
        z[2] = 2 * v1 - z[2]; z[3] = 2 * v2 - z[3];
        const ya = lp ? v2 : x - k1 * v1 - v2;
        v3 = ya - z[5]; v1 = c[6] * z[4] + c[7] * v3; v2 = z[5] + c[7] * z[4] + c[8] * v3;
        z[4] = 2 * v1 - z[4]; z[5] = 2 * v2 - z[5];
        const y24 = lp ? v2 : ya - k2 * v1 - v2;
        const y = y12 + (y24 - y12) * pb;
        const s = (x + w * (y - x)) * this.gs;
        if (ch) oR[i] = s; else oL[i] = s;
      }
    }
    return true;
  }
}
registerProcessor('shavr-proc', ShavrProcessor);

/* --- ROTEQ ---
   Las ocho etapas en cascada por canal, en forma directa traspuesta, y la
   salida se toma DESPUÉS DE LA ETAPA N. Cambiar el número de etapas sonando
   no salta: se funde de la toma de antes a la nueva en 20 ms —las dos están
   en la misma cascada, así que no hay que correr nada aparte—, y la etapa
   que entra en juego empieza vacía, debajo del fundido. Sólo se calculan las
   etapas que se oyen. La POLARIDAD también se funde, en 10 ms.
   La Frecuencia se desliza en octavas y la Q en lineal, 20 ms, y los dos
   números de los coeficientes se rehacen cada 32 muestras.
   Con 0 etapas, nada que fundir y la polaridad normal, la salida es la
   entrada, muestra a muestra. */
class RotEQProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions && o.processorOptions.p) || {};
    const v = (k, d) => (q[k] === undefined ? d : +q[k]);
    this.p = { et: v('et', 0), f: v('f', 200), q: v('q', 0.7), pol: v('pol', 0) };
    this.lf = Math.log2(Math.max(10, this.p.f)); this.qq = this.p.q;
    this.co = [0, 0]; rotCoefs(this.p.f, this.p.q, sampleRate, this.co);
    this.z = [new Float64Array(ROT_MAX * 2), new Float64Array(ROT_MAX * 2)];
    this.y = new Float64Array(ROT_MAX + 1);
    this.ta = Math.max(0, Math.min(ROT_MAX, Math.round(this.p.et))); this.tb = this.ta; this.fa = 1;
    this.sg = this.p.pol > 0.5 ? -1 : 1;
    this.aS = 1 - Math.exp(-1 / (0.02 * sampleRate));
    this.dF = 1 / (0.02 * sampleRate); this.dP = 1 / (0.005 * sampleRate);
    this.cuenta = 0;
    this.cL = null;
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
      /* APRENDER: guarda n muestras de la entrada cruda y las manda al hilo principal. */
      else if (m.t === 'cap') { this.cn = Math.max(128, m.n | 0); this.cL = new Float32Array(this.cn); this.cR = new Float32Array(this.cn); this.ci = 0; }
      else if (m.t === 'capOff') this.cL = null;
    };
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    if (this.cL) {
      const k = Math.min(n, this.cn - this.ci), cL = this.cL, cR = this.cR, o = this.ci;
      for (let i = 0; i < k; i++) { cL[o + i] = iL ? iL[i] : 0; cR[o + i] = iR ? iR[i] : 0; }
      this.ci += k;
      if (this.ci >= this.cn) { this.port.postMessage({ t: 'cap', l: cL, r: cR, sr: sampleRate }, [cL.buffer, cR.buffer]); this.cL = this.cR = null; }
    }
    const tet = Math.max(0, Math.min(ROT_MAX, Math.round(this.p.et) || 0));
    const tlf = Math.log2(Math.max(10, Math.min(22000, this.p.f))), tq = Math.max(0.1, this.p.q);
    const tsg = this.p.pol > 0.5 ? -1 : 1, aS = this.aS, y = this.y, co = this.co;
    for (let ch = 0; ch < 2; ch++) { const z = this.z[ch]; for (let j = 0; j < z.length; j++) if (!(z[j] === z[j])) { z.fill(0); break; } }
    for (let i = 0; i < n; i++) {
      /* Una toma nueva sólo empieza a fundirse cuando la anterior ha llegado. */
      if (this.fa >= 1 && tet !== this.ta) {
        this.tb = tet; this.fa = 0;
        const z0 = Math.min(this.ta, this.tb);
        for (let ch = 0; ch < 2; ch++) for (let s = z0; s < ROT_MAX; s++) if (s >= this.ta) { this.z[ch][s * 2] = 0; this.z[ch][s * 2 + 1] = 0; }
      }
      if (this.lf !== tlf) { this.lf += (tlf - this.lf) * aS; if (Math.abs(tlf - this.lf) < 1e-6) this.lf = tlf; }
      if (this.qq !== tq) { this.qq += (tq - this.qq) * aS; if (Math.abs(tq - this.qq) < 1e-6) this.qq = tq; }
      if (++this.cuenta >= 32) { this.cuenta = 0; rotCoefs(Math.pow(2, this.lf), this.qq, sampleRate, co); }
      if (this.sg !== tsg) { this.sg += Math.sign(tsg - this.sg) * this.dP; if (Math.abs(tsg - this.sg) <= this.dP) this.sg = tsg; }
      const nE = this.fa < 1 ? Math.max(this.ta, this.tb) : this.ta;
      const b0 = co[0], b1 = co[1];
      for (let ch = 0; ch < 2; ch++) {
        const z = this.z[ch];
        let x = ch ? (iR ? iR[i] : 0) : (iL ? iL[i] : 0);
        y[0] = x;
        for (let s = 0; s < nE; s++) {
          const j = s * 2, r = b0 * x + z[j];
          z[j] = b1 * x - b1 * r + z[j + 1];
          z[j + 1] = x - b0 * r;
          x = r; y[s + 1] = r;
        }
        const t = this.fa < 1 ? y[this.ta] + (y[this.tb] - y[this.ta]) * this.fa : y[this.ta];
        const sOut = this.sg === 1 ? t : t * this.sg;
        if (ch) oR[i] = sOut; else oL[i] = sOut;
      }
      if (this.fa < 1) { this.fa += this.dF; if (this.fa >= 1) { this.fa = 1; this.ta = this.tb; } }
    }
    return true;
  }
}
registerProcessor('roteq-proc', RotEQProcessor);
