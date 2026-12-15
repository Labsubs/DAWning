/* ============================ GOSPELIA ============================
   Armonizador de voz: hasta cuatro voces más, sacadas de la que se canta.
   Pedido por Lord Labsubs el 7-oct-2026 («ya que hemos hecho un efecto de
   corrección de tono, ¿te atreves a hacer un armonizador? Llámalo
   Gospelia»). Eligió: las notas de la ESCALA —la del proyecto o una propia—
   o, en modo MIDI, las de una pista; cuatro voces con Intervalo, Nivel,
   Paneo y Desafinar; Humanizar, Formantes y Mezcla; y latencia de voz
   grabada.

   Es aTuna con cuatro salidas: HEREDA de `AtunaProcessor` el detector (YIN
   diezmado), las marcas de análisis y la cola de notas MIDI, y cambia lo que
   se hace con ellas. Cada voz es un TD-PSOLA propio —su puntero de síntesis,
   su memoria de granos y su suma de ventanas— que lee las MISMAS marcas con
   su propia proporción.

   LA VOZ QUE SALE no va a una nota fija: va a un INTERVALO de la nota que se
   canta, así que hereda su vibrato, sus ligaduras y su afinación. La nota de
   referencia es la de la escala más cercana a lo cantado —con la histéresis
   de aTuna—, y el intervalo se cuenta EN GRADOS de la escala: una tercera
   arriba en Do mayor es mayor sobre Do y menor sobre Re, como la cantaría un
   coro. Con la escala Cromática no hay grados, y los intervalos son fijos (la
   tercera, mayor; la quinta, justa). En modo MIDI la voz n canta la n-ésima
   nota sostenida, de grave a agudo, en la octava en que se toca.

   FORMANTES: el grano se lee del mismo trozo de entrada pero se escribe
   comprimido o estirado en el tiempo, y eso sube o baja la envolvente del
   espectro sin tocar la altura —que la dan las marcas—. Lo que se lee de la
   entrada no cambia de largo, así que la latencia tampoco.

   HUMANIZAR: cada voz entra unos milisegundos tarde (hasta 9, 15, 21 y 12) y
   su afinación deriva al azar hasta ±12 cents, despacio. Es lo que separa
   cuatro cantantes de una voz copiada cuatro veces. La deriva sale de un
   generador con semilla fija: el mismo render suena igual dos veces.

   LO SORDO: consonantes y silencios no se armonizan. Cada voz se abre en
   10 ms cuando hay nota y se cierra en 40 cuando no; lo sordo sigue sonando
   por la vía SECA, tal cual. */
const GSP_HUM_MS = [9, 15, 21, 12];
const GSP_DERIVA = 12;
/* Los intervalos fijos de la Cromática: grados de una escala mayor. */
const GSP_MAYOR = [0, 2, 4, 5, 7, 9, 11, 12];
/* Las claves de cada voz, hechas una vez: `p['n' + (v + 1)]` creaba una cadena
   en cada lectura, y la del paneo iba en cada muestra (29-nov-2026). */
const GSP_KN = ['n1', 'n2', 'n3', 'n4'], GSP_KI = ['i1', 'i2', 'i3', 'i4'], GSP_KD = ['d1', 'd2', 'd3', 'd4'], GSP_KPN = ['pn1', 'pn2', 'pn3', 'pn4'];
class GospeliaProcessor extends AtunaProcessor {
  constructor() {
    super();
    const sr = sampleRate, R = this.Rm + 1, NV = 4;
    this.NV = NV;
    this.p = { hum: 30, fmt: 0, mez: 50, rango: 0, modo: 0, mask: 0xFFF, tsp: 0,
      i1: 2, i2: 4, i3: -2, i4: 7, n1: 0, n2: 0, n3: -40, n4: -40,
      pn1: -50, pn2: 50, pn3: -25, pn4: 25, d1: 4, d2: -4, d3: 7, d4: -7 };
    this.vA = []; this.vW = []; this.hb = [];
    this.HR = 4096; while (this.HR < sr * 0.03) this.HR <<= 1;
    for (let v = 0; v < NV; v++) {
      this.vA.push(new Float64Array(R)); this.vW.push(new Float64Array(R)); this.hb.push(new Float32Array(this.HR));
    }
    this.vNs = new Float64Array(NV).fill(NaN); this.vIp = new Int32Array(NV).fill(1);
    this.cS = new Float64Array(this.CR * NV); this.cA = new Uint8Array(this.CR * NV); this.cN = new Float64Array(this.CR * NV);
    this.hd = new Float64Array(NV); this.env = new Float64Array(NV); this.gan = new Float64Array(NV); this.pnv = new Float64Array(NV);
    this.der = new Float64Array(NV); this.derObj = new Float64Array(NV); this.derT = 0; this.sem = 0x2545F491;
    this.kAt = 1 - Math.exp(-1 / (0.010 * sr)); this.kRel = 1 - Math.exp(-1 / (0.040 * sr));
    this.oc = 0; this.phi = 1; this.seco = 1; this.humedo = 1;
  }
  azar() { let x = this.sem; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.sem = x >>> 0; return this.sem / 4294967296; }
  deriva(dt) {
    const h = this.p.hum / 100;
    if ((this.derT -= dt) <= 0) { this.derT = 0.35; for (let v = 0; v < this.NV; v++) this.derObj[v] = (this.azar() * 2 - 1) * GSP_DERIVA * h; }
    const a = 1 - Math.exp(-dt / 0.25);
    for (let v = 0; v < this.NV; v++) this.der[v] += (this.derObj[v] - this.der[v]) * a;
  }
  /* k grados de la escala por encima (o por debajo) de la nota n. */
  grados(n, k, mask) {
    if (!k) return n;
    if (mask === 0xFFF) {
      const a = Math.abs(k), o = Math.floor(a / 7), r = a % 7;
      return n + Math.sign(k) * (12 * o + GSP_MAYOR[r]);
    }
    const paso = k > 0 ? 1 : -1;
    let m = n, cuenta = Math.abs(k), g = 0;
    while (cuenta > 0 && g++ < 96) { m += paso; if ((mask >> (((m % 12) + 12) % 12)) & 1) cuenta--; }
    return m;
  }
  control(tc, T) {
    const CR = this.CR, i = this.nc & (CR - 1), NV = this.NV;
    this.cT[i] = tc; this.cP[i] = T;
    const hopS = this.hopD * this.Q / sampleRate;
    this.permitidas(tc);
    this.deriva(hopS);
    const midi = this.p.modo > 0.5, mask = this.p.mask & 0xFFF;
    let md = NaN, ref = NaN;
    if (T > 0) {
      md = 69 + 12 * Math.log2(sampleRate / T / 440);
      ref = this.nota(md, midi ? 0xFFF : mask);
      if (ref !== this.tgt) { this.tgt = ref; this.tgtDesde = tc; }
      const notas = midi ? [...this.held.keys()].sort((a, b) => a - b) : null;
      this.sinMidi = midi && !notas.length;
      /* Sin suavizar: cuando la nota de referencia cambia, el intervalo en
         semitonos salta, y TD-PSOLA lo encaja grano a grano sin chasquido. */
      for (let v = 0; v < NV; v++) {
        const k = v * CR + i;
        let obj = NaN;
        if (this.p[GSP_KN[v]] > -40) obj = midi ? (v < notas.length ? notas[v] : NaN) : this.grados(this.transp(ref, mask), Math.round(this.p[GSP_KI[v]]), mask);
        if (obj === obj && ref === ref) {
          this.cS[k] = obj - ref + (this.p[GSP_KD[v]] + this.der[v]) / 100; this.cA[k] = 1; this.cN[k] = obj;
        } else { this.cS[k] = 0; this.cA[k] = 0; this.cN[k] = NaN; }
      }
    } else {
      this.tgt = NaN; this.sinMidi = midi && !this.held.size;
      for (let v = 0; v < NV; v++) { const k = v * CR + i; this.cS[k] = 0; this.cA[k] = 0; this.cN[k] = NaN; }
    }
    this.cM[i] = md; this.cG[i] = ref; this.cC[i] = 0;
    this.nc++;
  }
  paso(l, r) {
    const t = this.oir(l, r), Rm = this.Rm, CR = this.CR, CRm = CR - 1, NV = this.NV;
    /* Las marcas, como en aTuna; la segunda arranca las cuatro voces. */
    const MRm = this.MR - 1, Tmax = this.Tmax;
    if (this.nm === 0 && this.nc > 0) { this.mPos[0] = t - this.D; this.mT[0] = this.Tuv; this.nm = 1; }
    if (this.nm > 0) {
      for (;;) {
        const k = (this.nm - 1) & MRm, last = this.mPos[k];
        const ci = this.ctlEn(last), T = ci < 0 ? 0 : this.cP[ci];
        const per = T > 0 ? T : this.Tuv;
        if (last + per > t - Tmax) break;
        const j = this.nm & MRm;
        this.mPos[j] = last + per; this.mT[j] = per; this.mT[k] = per; this.nm++;
        if (this.nm === 2) this.vNs.fill(this.mPos[j]);
      }
    }
    const o = t - this.D, oi = o & Rm;
    /* El control que vale en la SALIDA, para abrir y cerrar cada voz. */
    if (this.oc < this.nc - CR) this.oc = this.nc - CR;
    while (this.oc + 1 < this.nc && this.cT[(this.oc + 1) & CRm] <= o) this.oc++;
    const ci = this.nc && this.cT[this.oc & CRm] <= o ? this.oc & CRm : -1;
    const sonando = ci >= 0 && this.cP[ci] > 0;
    const HRm = this.HR - 1, hz = this.p.hum / 100 * sampleRate / 1000;
    let sL = 0, sR = 0;
    for (let v = 0; v < NV; v++) {
      if (this.nm > 1) for (let g = 0; g < 8 && this.vNs[v] - Tmax <= o + 1; g++) this.granoV(v, o);
      const A = this.vA[v], W = this.vW[v], w = W[oi];
      const y = A[oi] * (w > 1 ? 1 / w : 1);
      A[oi] = 0; W[oi] = 0;
      const on = sonando && this.cA[v * CR + ci] ? 1 : 0;
      this.env[v] += (on - this.env[v]) * (on ? this.kAt : this.kRel);
      const hb = this.hb[v];
      hb[o & HRm] = y * this.gan[v] * this.env[v];
      const objD = GSP_HUM_MS[v] * hz;
      /* El retardo se desliza mientras la voz suena —un salto sería un
         chasquido—; callada, se pone en su sitio de una vez. */
      if (this.env[v] < 1e-4) this.hd[v] = objD;
      else this.hd[v] += Math.max(-0.05, Math.min(0.05, objD - this.hd[v]));
      const dd = this.hd[v];
      let yy;
      if (dd <= 0) yy = hb[o & HRm];
      else { const di = Math.floor(dd), fr = dd - di; yy = hb[(o - di) & HRm] * (1 - fr) + hb[(o - di - 1) & HRm] * fr; }
      const pn = this.pnv[v];
      sL += yy * Math.min(1, 1 - pn); sR += yy * Math.min(1, 1 + pn);
    }
    this.yl = this.xL[oi] * this.seco + sL * this.humedo;
    this.yr = this.xR[oi] * this.seco + sR * this.humedo;
  }
  granoV(v, o) {
    const MRm = this.MR - 1, ns = this.vNs[v], CR = this.CR;
    let i = this.vIp[v];
    const lo = Math.max(1, this.nm - this.MR + 2);
    if (i < lo) i = lo;
    while (i + 1 < this.nm - 1 && Math.abs(this.mPos[(i + 1) & MRm] - ns) <= Math.abs(this.mPos[i & MRm] - ns)) i++;
    this.vIp[v] = i;
    const ta = this.mPos[i & MRm], L = ta - this.mPos[(i - 1) & MRm], Rr = this.mT[i & MRm];
    const ci = this.ctlEn(ns);
    const voz = ci >= 0 && this.cP[ci] > 0 && this.cA[v * CR + ci] === 1;
    const ratio = voz ? Math.pow(2, this.cS[v * CR + ci] / 12) : 1;
    const phi = voz ? this.phi : 1;
    const xL = this.xL, xR = this.xR, A = this.vA[v], W = this.vW[v], Rm = this.Rm, TB = ATN_TAB;
    const a0 = Math.round(ta), s0 = Math.round(ns);
    const Li = Math.max(1, a0 - Math.round(ta - L)), Ri = Math.max(1, Math.round(ta + Rr) - a0);
    if (phi === 1) {
      const fL = ATN_TN / Li, fR = ATN_TN / Ri;
      for (let k = -Li + 1; k < Ri; k++) {
        const pos = s0 + k; if (pos <= o) continue;
        const u = k <= 0 ? (Li + k) * fL : ATN_TN - k * fR, iu = u | 0;
        const w = TB[iu] + (TB[iu + 1] - TB[iu]) * (u - iu);
        const si = (a0 + k) & Rm, di = pos & Rm;
        A[di] += (xL[si] + xR[si]) * 0.5 * w; W[di] += w;
      }
    } else {
      /* Formantes: el mismo trozo de entrada, escrito en Lo + Ro muestras.
         Con los formantes abajo el grano escrito es más largo y su principio
         puede caer en lo que ya ha salido: se pierde. Se probó a pintarlo
         antes y el nivel y la nota salían idénticos, así que no se hace. */
      const Lo = Math.max(1, Math.round(Li / phi)), Ro = Math.max(1, Math.round(Ri / phi));
      const fL = ATN_TN / Lo, fR = ATN_TN / Ro;
      for (let k = -Lo + 1; k < Ro; k++) {
        const pos = s0 + k; if (pos <= o) continue;
        const u = k <= 0 ? (Lo + k) * fL : ATN_TN - k * fR, iu = u | 0;
        const w = TB[iu] + (TB[iu + 1] - TB[iu]) * (u - iu);
        const x = a0 + k * phi, xi = Math.floor(x), fr = x - xi, s1 = xi & Rm, s2 = (xi + 1) & Rm;
        const src = 0.5 * ((xL[s1] + xR[s1]) * (1 - fr) + (xL[s2] + xR[s2]) * fr);
        const di = pos & Rm;
        A[di] += src * w; W[di] += w;
      }
    }
    this.vNs[v] = voz ? ns + Rr / ratio : ta + Rr;
  }
  process(inputs, outputs) {
    /* Lo que no cambia muestra a muestra, una vez por bloque. */
    const p = this.p, mz = p.mez / 100;
    this.seco = Math.min(1, 2 * (1 - mz)); this.humedo = Math.min(1, 2 * mz);
    this.phi = Math.abs(p.fmt) < 1e-6 ? 1 : Math.pow(2, p.fmt / 12);
    for (let v = 0; v < this.NV; v++) { const n = p[GSP_KN[v]]; this.gan[v] = n > -40 ? Math.pow(10, n / 20) : 0; this.pnv[v] = p[GSP_KPN[v]] / 100; }
    const inp = inputs[0], out = outputs[0];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    if (this.t !== this.t) this.t = currentFrame - 1;
    for (let i = 0; i < n; i++) {
      this.paso(iL ? iL[i] : 0, iR ? iR[i] : 0);
      oL[i] = this.yl; oR[i] = this.yr;
    }
    if ((this.cuenta += n) >= 1024) {
      this.cuenta = 0;
      const k = (this.nc - 1) & (this.CR - 1);
      if (this.nc) {
        const vs = [];
        for (let v = 0; v < this.NV; v++) vs.push(this.cN[v * this.CR + k]);
        this.port.postMessage({ t: 'vis', d: this.cM[k], g: this.cG[k], v: vs, sm: this.sinMidi });
      }
    }
    return true;
  }
}
registerProcessor('gospelia-proc', GospeliaProcessor);

