/* ============================ ALIGN ============================
   El alineador (12-oct-2026). Dos cosas:
   · UN RETARDO DE FRACCIÓN DE MUESTRA. Lo que sale es la entrada retrasada
     `alnLatencia(RANGO) + RETARDO + FINO`, más ENTRE CANALES en el canal que
     toque. La parte entera se lee del anillo; la fracción, con un sinc de
     2·ALN_N coeficientes con ventana de Kaiser (β = 8) normalizado a ganancia
     1: plano a ±0,001 dB hasta 22 kHz a 48 kHz incluso a media muestra, que
     es el peor caso. Sin fracción no hay filtro: se lee la muestra, así que un
     retardo entero es exacto, muestra a muestra. Como la latencia declarada
     es la de RANGO, un RETARDO negativo hasta −RANGO ADELANTA la pista
     respecto a las demás: la PDC las retrasa a todas.
     Cada cambio —RETARDO, FINO, RANGO, POLARIDAD, ENTRE CANALES— monta una
     CABEZA nueva y se funde con la que sonaba en 20 ms en S (`fundeS`), sin
     glissando ni chasquido; los que llegan durante un fundido esperan a que
     acabe y entra el último. La polaridad va en la cabeza: invertirla es un
     fundido que pasa por cero, no un salto.
   · APRENDER, por GCC-PHAT. Mientras está encendido compara lo que entra con
     la REFERENCIA —la entrada 1, la cadena lateral, que la PDC trae ya
     alineada con la señal—: tramos de `GN` muestras (unos 340 ms) con ventana
     de Hann cada media ventana; de cada uno, el espectro cruzado X·Ȳ
     normalizado a módulo 1 —la fase y nada más, que es lo que lo hace
     robusto con el sangrado de una batería—, acumulado. La correlación es su
     transformada inversa; su pico, el desfase, buscado en ±101 ms; y su
     signo, la polaridad. La fracción se afina sobre la correlación de banda
     limitada, evaluada desde el espectro acumulado con una sección áurea
     alrededor del pico. Un tramo en el que alguna de las dos esté por debajo
     de unos −80 dBFS no cuenta. Tras cada tramo manda el resultado —desfase,
     valor del pico, confianza (el pico contra el valor eficaz del resto) y la
     curva para el visor—, y el hilo principal decide cuándo basta.
     Los búferes de APRENDER se reservan la primera vez que se enciende, en el
     `onmessage`: nada se aloja en `process()`. */
const ALN_KB = 8;
function alnI0(x) { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; } return s; }
const ALN_I0B = alnI0(ALN_KB);
class AlignProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = sampleRate, q = (o && o.processorOptions && o.processorOptions.p) || {};
    this.p = { ret: +q.ret || 0, fino: +q.fino || 0, rango: +q.rango || 0, pol: +q.pol || 0, lr: +q.lr || 0 };
    let R = 1; while (R < 0.25 * sr + 8 * ALN_N) R <<= 1;
    this.Rm = R - 1; this.bL = new Float32Array(R); this.bR = new Float32Array(R); this.w = 0;
    this.A = this.cabeza(); this.B = this.cabeza();
    this.montar(this.A);
    this.XF = Math.round(0.02 * sr); this.k = -1; this.pend = false;
    this.apr = false; this.G = null; this.msg = null; this.porTramo = false; this.fase = 0; this.mp = 0; this.msg_sg = 1;
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p' && m.k in this.p) { this.p[m.k] = +m.v || 0; this.cambio(); }
      else if (m.t === 'apr') { if (m.on) this.empezar(); else this.apr = false; }
    };
  }
  cabeza() { return { dL: 0, dR: 0, sg: 1, iL: 0, iR: 0, hL: new Float64Array(2 * ALN_N), hR: new Float64Array(2 * ALN_N), fL: false, fR: false }; }
  /* Una cabeza con los mandos de ahora. */
  montar(H) {
    const sr = sampleRate, p = this.p;
    const Rs = alnLatencia(p.rango, sr) - ALN_N;
    let d = (p.ret + p.fino) * sr / 1000;
    d = Math.max(-Rs, Math.min(0.1 * sr + 0.5 * sr / 1000, d));
    const lr = Math.max(-1, Math.min(1, p.lr)) * sr / 1000;
    const D = Rs + ALN_N + d;
    H.dL = D + Math.max(0, -lr); H.dR = D + Math.max(0, lr);
    H.sg = p.pol > 0.5 ? -1 : 1;
    H.fL = this.filtro(H.dL, H.hL); H.iL = Math.floor(H.dL + 1e-9);
    H.fR = this.filtro(H.dR, H.hR); H.iR = Math.floor(H.dR + 1e-9);
  }
  /* Los coeficientes de la fracción. Devuelve si hace falta filtro. */
  filtro(D, h) {
    const mu = D - Math.floor(D + 1e-9);
    if (mu < 1e-9) return false;
    const N = ALN_N; let s = 0;
    for (let j = 0; j < 2 * N; j++) {
      const x = mu - (j - (N - 1)), sinc = Math.sin(Math.PI * x) / (Math.PI * x), t = x / N;
      const w = Math.abs(t) <= 1 ? alnI0(ALN_KB * Math.sqrt(1 - t * t)) / ALN_I0B : 0;
      h[j] = sinc * w; s += h[j];
    }
    for (let j = 0; j < 2 * N; j++) h[j] /= s;
    return true;
  }
  cambio() {
    if (this.k >= 0) { this.pend = true; return; }
    this.montar(this.B); this.k = 0;
  }
  leer(b, i, f, h) {
    const Rm = this.Rm, w = this.w;
    if (!f) return b[(w - i) & Rm];
    const N = ALN_N; let y = 0;
    for (let j = 0; j < 2 * N; j++) y += h[j] * b[(w - i - (j - (N - 1))) & Rm];
    return y;
  }
  empezar() {
    if (!this.G) {
      let N = 1; while (N < 0.34 * sampleRate) N <<= 1;
      const win = new Float64Array(N); for (let j = 0; j < N; j++) win[j] = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / N);
      this.G = { N, x: new Float32Array(N), y: new Float32Array(N), i: 0, lleno: 0, cnt: 0, win,
        re: new Float64Array(N), im: new Float64Array(N), aR: new Float64Array(N), aI: new Float64Array(N), K: 0,
        M: Math.min(N / 2 - ALN_N - 2, Math.round(0.101 * sampleRate)) };
      this.msg = new Float32Array(6 + 480);
    }
    const G = this.G;
    G.aR.fill(0); G.aI.fill(0); G.K = 0; G.lleno = 0; G.cnt = 0; G.i = 0;
    this.porTramo = false; this.fase = 0; this.apr = true;
  }
  /* Un tramo: el espectro cruzado, normalizado, acumulado. */
  tramo() {
    const G = this.G, N = G.N, M1 = N - 1, re = G.re, im = G.im, win = G.win;
    let ex = 0, ey = 0;
    for (let j = 0; j < N; j++) {
      const q = (G.i + j) & M1, a = G.x[q] * win[j], b = G.y[q] * win[j];
      re[j] = a; im[j] = b; ex += a * a; ey += b * b;
    }
    if (ex / N < 1e-8 || ey / N < 1e-8) return false;
    fft(re, im, false);
    for (let k = 1; k < N / 2; k++) {
      const zr = re[k], zi = im[k], wr = re[N - k], wi = im[N - k];
      const xr = (zr + wr) / 2, xi = (zi - wi) / 2, yr = (zi + wi) / 2, yi = (wr - zr) / 2;
      const gr = xr * yr + xi * yi, gi = xi * yr - xr * yi, m = Math.sqrt(gr * gr + gi * gi);
      if (m > 1e-20) { G.aR[k] += gr / m; G.aI[k] += gi / m; }
    }
    G.K++;
    return true;
  }
  /* La correlación de banda limitada en un desfase τ cualquiera. */
  rEn(tau) {
    const G = this.G, N = G.N, w = 2 * Math.PI * tau / N, c1 = Math.cos(w), s1 = Math.sin(w);
    let c = c1, s = s1, acc = 0;
    for (let k = 1; k < N / 2; k++) {
      acc += G.aR[k] * c - G.aI[k] * s;
      const nc = c * c1 - s * s1; s = s * c1 + c * s1; c = nc;
    }
    return 2 * acc / (N * G.K);
  }
  /* La correlación: su pico, la confianza y la curva del visor. */
  medir1() {
    const G = this.G, N = G.N, re = G.re, im = G.im, M = G.M;
    re.fill(0); im.fill(0);
    for (let k = 1; k < N / 2; k++) { re[k] = G.aR[k]; im[k] = G.aI[k]; re[N - k] = G.aR[k]; im[N - k] = -G.aI[k]; }
    fft(re, im, true);
    const K = G.K, r = t => re[(t + N) & (N - 1)] / K;
    let p = 0, pv = 0;
    for (let t = -M; t <= M; t++) { const v = Math.abs(r(t)); if (v > pv) { pv = v; p = t; } }
    let e = 0, ne = 0;
    for (let t = -M; t <= M; t++) if (Math.abs(t - p) > 8) { const v = r(t); e += v * v; ne++; }
    const S = this.msg;
    this.mp = p; this.msg_sg = r(p) < 0 ? -1 : 1;
    S[2] = Math.abs(r(p)) / Math.sqrt(e / Math.max(1, ne) + 1e-30); S[3] = K; S[4] = M; S[5] = sampleRate;
    /* La curva para el visor, en el eje del RETARDO QUE ALINEA (−τ), de −M a
       +M en 480 tramos: de cada uno, el valor de más módulo. */
    for (let j = 0; j < 480; j++) {
      const d0 = Math.round(-M + j * 2 * M / 480), d1 = Math.round(-M + (j + 1) * 2 * M / 480);
      let mv = 0; for (let d = d0; d < Math.max(d1, d0 + 1); d++) { const v = r(-d); if (Math.abs(v) > Math.abs(mv)) mv = v; }
      S[6 + j] = mv;
    }
  }
  /* La fracción: sección áurea sobre la correlación de banda limitada,
     alrededor del pico; y se manda. */
  medir2() {
    const p = this.mp, sg = this.msg_sg, S = this.msg;
    let a = p - 1, b = p + 1;
    const g = (Math.sqrt(5) - 1) / 2;
    let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = sg * this.rEn(x1), f2 = sg * this.rEn(x2);
    for (let it = 0; it < 26; it++) {
      if (f1 > f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = sg * this.rEn(x1); }
      else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = sg * this.rEn(x2); }
    }
    const tau = (a + b) / 2;
    S[0] = -tau; S[1] = this.rEn(tau);
    this.port.postMessage(S);
  }
  process(inputs, outputs) {
    const inp = inputs[0], ref = inputs[1], out = outputs[0];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const rL = ref && ref[0], rR = ref && (ref[1] || ref[0]);
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    const bL = this.bL, bR = this.bR, Rm = this.Rm, G = this.apr ? this.G : null;
    for (let i = 0; i < n; i++) {
      const l = iL ? iL[i] : 0, r = iR ? iR[i] : 0;
      bL[this.w] = l; bR[this.w] = r;
      const A = this.A;
      let yL = A.sg * this.leer(bL, A.iL, A.fL, A.hL), yR = A.sg * this.leer(bR, A.iR, A.fR, A.hR);
      if (this.k >= 0) {
        const B = this.B, u = fundeS(Math.min(1, (this.k + 1) / this.XF));
        yL += (B.sg * this.leer(bL, B.iL, B.fL, B.hL) - yL) * u;
        yR += (B.sg * this.leer(bR, B.iR, B.fR, B.hR) - yR) * u;
        if (++this.k >= this.XF) {
          this.A = B; this.B = A; this.k = -1;
          if (this.pend) { this.pend = false; this.montar(this.B); this.k = 0; }
        }
      }
      oL[i] = yL; oR[i] = yR;
      this.w = (this.w + 1) & Rm;
      if (G) {
        G.x[G.i] = (l + r) * 0.5; G.y[G.i] = rL ? (rL[i] + rR[i]) * 0.5 : 0;
        G.i = (G.i + 1) & (G.N - 1);
        if (G.lleno < G.N) G.lleno++;
        if (++G.cnt >= G.N / 2 && G.lleno >= G.N) { G.cnt = 0; this.porTramo = true; }
      }
    }
    /* Lo pesado de APRENDER, en tres bloques seguidos para no pasarse del
       plazo de uno: el tramo, la correlación y la fracción. */
    if (G) {
      if (this.porTramo) { this.porTramo = false; if (this.tramo() && G.K >= 2) this.fase = 1; }
      else if (this.fase === 1) { this.medir1(); this.fase = 2; }
      else if (this.fase === 2) { this.medir2(); this.fase = 0; }
    }
    return true;
  }
}
registerProcessor('align-proc', AlignProcessor);

