const TPL_TROZO = 1024;
let TPL_MODULO;
function tplInstancia() {
  if (TPL_MODULO === undefined) {
    TPL_MODULO = null;
    try { if (typeof WebAssembly !== 'undefined' && !globalThis.DAWNING_TPL_JS) TPL_MODULO = new WebAssembly.Module(b64urlBytes(TPL_WASM_B64)); } catch (e) { TPL_MODULO = null; }
  }
  if (!TPL_MODULO) return null;
  try { return new WebAssembly.Instance(TPL_MODULO, { m: { tanh: Math.tanh } }).exports; } catch (e) { return null; }
}
class TapeLabProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, TPL_DEF);
    const sr = sampleRate;
    this.lat = SOBRE4_LAT + TPL_FIRM + Math.round(TPL_WOWC * sr);
    this.sobre = [new Sobre(4), new Sobre(4)];
    this.b4 = new Float32Array(4);
    this.hist = [new TplHist(), new TplHist()];
    this.j = { Ms: 1, a: 1, k: 1, c: 0.5, al: 1e-3 };
    this.jClave = '';
    this.pre = [[new TplPrimer(), new TplPrimer()], [new TplPrimer(), new TplPrimer()]];
    this.post = [[new TplPrimer(), new TplPrimer()], [new TplPrimer(), new TplPrimer()]];
    this.tClave = ''; this.tc = null;
    this.dc = [[0, 0], [0, 0]];                        // bloqueador de continua tras la histéresis
    this.env = -120;                                   // el detector de la compresión, en dB
    this.seco = [new Float32Array(this.lat + 1), new Float32Array(this.lat + 1)]; this.sw = 0;
    // la línea del wow y el flutter: el centro más el doble de margen
    this.wN = Math.ceil(0.011 * sr) + 8;
    this.wBuf = [new Float32Array(this.wN), new Float32Array(this.wN)]; this.wW = 0;
    this.fph = 0; this.wph = 0; this.wAmp = 1; this.wAmpT = 1; this.drift = 0; this.wCnt = 0;
    // pérdidas: el FIR, su historia, el head bump y el azimut
    this.fir = new Float64Array(TPL_FIR); this.fir[TPL_FIRM] = 1;
    this.fH = [new Float64Array(TPL_FIR * 2), new Float64Array(TPL_FIR * 2)]; this.fW = 0;
    this.lClave = ''; this.bump = tplPicoCoefs(80, sr, 0, 1.5);
    this.pico = [new TplPico(), new TplPico()];
    this.azN = Math.ceil(0.012 * sr) + 4;
    this.azBuf = [new Float32Array(this.azN), new Float32Array(this.azN)]; this.azW = 0;
    // degradación
    this.sem = 0x7A9E5;
    this.dLp = [[0, 0], [0, 0]]; this.dG = 1; this.dGT = 1; this.dCnt = 0; this.dEnv = 0; this.hHp = [0, 0];
    // chew
    this.cEst = 0; this.cCuenta = Math.round(sr); this.cMix = 0; this.cLp = [0, 0];
    this.port.onmessage = e => { const m = e.data; if (m && m.t === 'p') this.p[m.k] = +m.v; };
    /* (B3) Lo de en medio por trozos: el módulo (`w`) o, sin él, estos
       búferes. No enumerables: la huella de dormir no los mira (se
       reescriben enteros antes de leerse). */
    const f = () => new Float64Array(TPL_TROZO);
    Object.defineProperty(this, 'tb', { value: { x: [f(), f()], y: [f(), f()], d: [f(), f()] }, writable: true, enumerable: false });
    Object.defineProperty(this, 'w', { value: this.wasmNuevo(), writable: true, enumerable: false });
  }
  /* El estado de los dos Sobre(4) pasa a la memoria del módulo y sus etapas
     se quedan con una vista de él; si algo no casa, null y nada cambia. */
  wasmNuevo() {
    const x = tplInstancia(); if (!x) return null;
    try {
      const e0 = this.sobre[0].st;
      if (e0.length !== 2 || e0[0].L !== 34 || e0[0].K !== 16 || e0[0].m !== 33 || e0[0].nb !== 68 || e0[0].pad !== 0
        || e0[1].L !== 8 || e0[1].K !== 3 || e0[1].m !== 7 || e0[1].nb !== 16 || e0[1].pad !== 1) return null;
      const h = x.tpl_nuevo(); if (!h) return null;
      const M = x.memory.buffer, f64 = (p, n) => new Float64Array(M, p, n);
      const et = f64(x.tpl_etapas(), 46);
      et.set(e0[0].cS, 0); et.set(e0[0].cB, 17); et[34] = e0[0].hc; et[35] = e0[0].hc2;
      et.set(e0[1].cS, 36); et.set(e0[1].cB, 40); et[44] = e0[1].hc; et[45] = e0[1].hc2;
      const pasa = (v, d) => { d.set(v); return d; }, tam = [68, 136, 16, 32];
      this.sobre.forEach((S, c) => S.st.forEach((st, k) => {
        st.zs = pasa(st.zs, f64(x.tpl_sobre(h, c, 2 * k), tam[2 * k]));
        st.zb = pasa(st.zb, f64(x.tpl_sobre(h, c, 2 * k + 1), tam[2 * k + 1]));
      }));
      const w = { x, h, k: f64(x.tpl_k(h), 64), x0: [0, 1].map(c => f64(x.tpl_x(h, c), TPL_TROZO)), y: [0, 1].map(c => f64(x.tpl_y(h, c), TPL_TROZO)) };
      return x.memory.buffer === M ? w : null;
    } catch (e) { return null; }
  }
  /* De `x` a `y`, las muestras 0..m de los dos canales: Sobre(4), histéresis,
     bloqueador de continua y des-énfasis. En el módulo, o aquí. */
  medio(X, Y, m, j, T, tc, sr) {
    const w = this.w;
    if (w) {
      const K = w.k;
      K[0] = j.Ms; K[1] = j.a; K[2] = j.k; K[3] = j.c; K[4] = j.al; K[5] = T; K[6] = (1 - 2 * Math.PI * 5 / sr);
      K[7] = tc[1][3]; K[8] = tc[1][4]; K[9] = tc[1][5]; K[10] = tc[0][3]; K[11] = tc[0][4]; K[12] = tc[0][5];
      for (let c = 0; c < 2; c++) {
        const o = 16 + 16 * c, h = this.hist[c], dc = this.dc[c], pc = this.post[c], st = this.sobre[c].st;
        K[o] = h.M; K[o + 1] = h.H; K[o + 2] = h.Hd; K[o + 3] = dc[0]; K[o + 4] = dc[1];
        K[o + 5] = pc[1].x; K[o + 6] = pc[1].y; K[o + 7] = pc[0].x; K[o + 8] = pc[0].y;
        K[o + 9] = st[0].is; K[o + 10] = st[0].ib; K[o + 11] = st[1].is; K[o + 12] = st[1].ib;
      }
      w.x.tpl_hist(w.h, m);
      for (let c = 0; c < 2; c++) {
        const o = 16 + 16 * c, h = this.hist[c], dc = this.dc[c], pc = this.post[c], st = this.sobre[c].st;
        h.M = K[o]; h.H = K[o + 1]; h.Hd = K[o + 2]; dc[0] = K[o + 3]; dc[1] = K[o + 4];
        pc[1].x = K[o + 5]; pc[1].y = K[o + 6]; pc[0].x = K[o + 7]; pc[0].y = K[o + 8];
        st[0].is = K[o + 9]; st[0].ib = K[o + 10]; st[1].is = K[o + 11]; st[1].ib = K[o + 12];
      }
      return;
    }
    const b4 = this.b4;
    for (let c = 0; c < 2; c++) {
      const h = this.hist[c], S = this.sobre[c], dc = this.dc[c], pc = this.post[c], Xc = X[c], Yc = Y[c];
      for (let i = 0; i < m; i++) {
        // --- histéresis a ×4 ---
        S.sube(Xc[i], b4);
        for (let q = 0; q < 4; q++) b4[q] = h.paso(j, b4[q], T);
        let y = S.baja(b4);
        // bloqueador de continua: un polo a 5 Hz
        const yb = y - dc[0] + (1 - 2 * Math.PI * 5 / sr) * dc[1]; dc[0] = y; dc[1] = yb; y = yb;
        // --- tono: des-énfasis, el inverso exacto ---
        y = pc[1].paso(tc[1][3], tc[1][4], tc[1][5], y);
        y = pc[0].paso(tc[0][3], tc[0][4], tc[0][5], y);
        Yc[i] = y;
      }
    }
  }
  rnd() { this.sem = tplAzar(this.sem); return this.sem / 4294967296; }
  /* Las constantes de Jiles-Atherton a partir de los tres mandos. */
  prepJ(P) {
    const cl = P.drive + '|' + P.sat + '|' + P.bias;
    if (cl === this.jClave) return;
    this.jClave = cl;
    const d = Math.max(0, Math.min(1, P.drive / 100)), s = Math.max(0, Math.min(1, P.sat / 100)), b = Math.max(0, Math.min(1, P.bias / 100));
    const j = this.j;
    j.Ms = 1 - 0.75 * s + 0.375;                       // 1 en el centro; más saturación, techo más bajo
    const g = Math.pow(16, d - 0.5);                   // ganancia de pequeña señal, ×0,25 a ×4
    j.a = j.Ms / (3 * g);
    /* Medido con un seno de 1 kHz a ×4: con el bias arriba el lazo es casi
       reversible y limpio (tercer armónico a −56 dB a −20 dBFS); en el
       centro, una zona muerta que sólo se nota muy abajo (−2,7 dB de
       ganancia a −40 dBFS); abajo del todo, la zona muerta entera: −25 dB a
       −40 dBFS y −17 a −20, el seno hecho escalón. */
    j.c = 0.05 + 0.85 * Math.pow(b, 0.6);              // más bias, más reversible
    j.k = j.a * 0.01 * Math.pow(100, Math.pow(1 - b, 1.5));   // menos bias, lazo más ancho
    j.al = 1e-3 * j.a;
  }
  prepTono(P, sr) {
    const cl = P.bass + '|' + P.treble + '|' + P.tfreq;
    if (cl === this.tClave) return;
    this.tClave = cl;
    const f = Math.max(50, Math.min(8000, P.tfreq || 500));
    this.tc = [tplEstante(f, sr, Math.pow(10, (P.bass || 0) / 20), false),
               tplEstante(f, sr, Math.pow(10, (P.treble || 0) / 20), true)];
  }
  /* El FIR de las pérdidas: la ecuación 12 del artículo muestreada en
     frecuencia, a 256 puntos entre 0 y Nyquist, y llevada a 65 coeficientes
     de fase lineal con una ventana de Hann. */
  prepPerdidas(P, sr) {
    const cl = P.lOn + '|' + P.speed + '|' + P.spacing + '|' + P.thick + '|' + P.gap;
    if (cl === this.lClave) return;
    this.lClave = cl;
    const h = this.fir; h.fill(0);
    if (!(P.lOn > 0.5)) { h[TPL_FIRM] = 1; this.bump = tplPicoCoefs(80, sr, 0, 1.5); return; }
    const v = Math.max(0.5, P.speed) * 0.0254;         // pulgadas por segundo → m/s
    const d = Math.max(0, P.spacing) * 1e-6, dl = Math.max(0, P.thick) * 1e-6, g = Math.max(0.1, P.gap) * 1e-6;
    const NB = 256, Hk = new Float64Array(NB + 1);
    for (let i = 0; i <= NB; i++) {
      const f = i / NB * sr / 2, k = 2 * Math.PI * f / v;
      let H = Math.exp(-k * d);
      const kd = k * dl; H *= kd > 1e-9 ? (1 - Math.exp(-kd)) / kd : 1;
      const kg = k * g / 2; H *= kg > 1e-9 ? Math.sin(kg) / kg : 1;
      Hk[i] = H;
    }
    let sum = 0;
    for (let n = 0; n < TPL_FIR; n++) {
      const t = n - TPL_FIRM;
      let acc = Hk[0];
      for (let i = 1; i < NB; i++) acc += 2 * Hk[i] * Math.cos(Math.PI * i * t / NB);
      acc += Hk[NB] * Math.cos(Math.PI * t);
      h[n] = acc / (2 * NB) * (0.5 + 0.5 * Math.cos(Math.PI * t / (TPL_FIRM + 1)));
      sum += h[n];
    }
    /* Normalizado a la ganancia que la fórmula da en graves —que es 1—: la
       ventana no puede cambiar el nivel. */
    if (sum > 1e-6) for (let n = 0; n < TPL_FIR; n++) h[n] /= sum;
    this.bump = tplPicoCoefs(v / 0.005, sr, 3, 1.5);
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length, sr = sampleRate, P = this.p;
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    const in1 = inp[Math.min(1, inp.length - 1)] || inp[0];
    this.prepJ(P); this.prepTono(P, sr); this.prepPerdidas(P, sr);
    const j = this.j, T = 1 / (4 * sr), tc = this.tc;
    const gIn = Math.pow(10, (P.inG || 0) / 20), gOut = Math.pow(10, (P.outG || 0) / 20);
    const mix = Math.max(0, Math.min(1, P.mix / 100));
    // compresión: umbral en −Cantidad dB, codo de 6 dB, relación 3:1
    const camt = Math.max(0, Math.min(9, P.camt || 0));
    const cAt = Math.exp(-1 / (Math.max(0.1, P.catk) * 0.001 * sr)), cRe = Math.exp(-1 / (Math.max(1, P.crel) * 0.001 * sr));
    // wow y flutter
    const fDep = Math.max(0, Math.min(1, P.fdep / 100)) * 0.0004 * sr;   // hasta ±0,4 ms
    /* Hasta ±2,5 ms el wow —±4 con la variación y la deriva— y ±0,4 el
       flutter: menos que los 5 ms del centro, así que la lectura nunca pasa
       por delante de lo escrito. */
    const wDep = Math.max(0, Math.min(1, P.wdep / 100)) * 0.0025 * sr;
    const fInc = Math.max(0.1, P.frate) / sr, wInc = Math.max(0.01, P.wrate) / sr;
    const wVar = Math.max(0, Math.min(1, P.wvar / 100)), wDr = Math.max(0, Math.min(1, P.wdrift / 100));
    const cen = Math.round(TPL_WOWC * sr), wN = this.wN;
    // degradación
    const dDep = Math.max(0, Math.min(1, P.ddep / 100)), dAmt = Math.max(0, Math.min(1, P.damt / 100));
    const dVar = Math.max(0, Math.min(1, P.dvar / 100)), dEnvK = Math.max(0, Math.min(1, P.denv / 100));
    const dX = dDep * dAmt;
    const dFc = 20000 * Math.pow(0.1, dX);             // de 20 kHz a 2 kHz
    const dA = 1 - Math.exp(-2 * Math.PI * Math.min(0.45 * sr, dFc) / sr);
    const hiss = dX > 0 ? Math.pow(10, (-78 + 36 * dX) / 20) : 0;
    // chew
    const cDep = Math.max(0, Math.min(1, P.cdep / 100)), cFr = Math.max(0, Math.min(1, P.cfreq / 100)), cVar = Math.max(0, Math.min(1, P.cvar / 100));
    const cFc = 16000 * Math.pow(0.08, cDep), cA = 1 - Math.exp(-2 * Math.PI * Math.min(0.45 * sr, cFc) / sr);
    const cRamp = 1 / (0.005 * sr);
    // azimut: W · tan(θ) / v, con W el ancho de la cinta de un cuarto de pulgada
    const vms = Math.max(0.5, P.speed) * 0.0254;
    const azS = P.lOn > 0.5 ? Math.max(-this.azN + 3, Math.min(this.azN - 3, 0.00635 * Math.tan((P.azim || 0) * Math.PI / 180) / vms * sr)) : 0;
    const fir = this.fir, fH = this.fH, bump = this.bump;
    /* (B3, 10-dic-2026) Por trozos de TPL_TROZO, en tres pasadas: lo de antes
       de la histéresis (el seco, la compresión y el pre-énfasis), lo de en
       medio (`medio`: en el módulo si lo hay) y lo de después. Lo de en medio
       no mira nada de después ni de la otra pasada: sale lo mismo bit a bit. */
    const w = this.w, tb = this.tb, X = w ? w.x0 : tb.x, Y = w ? w.y : tb.y, DR = tb.d;
    for (let a0 = 0; a0 < n; a0 += TPL_TROZO) {
    const m = Math.min(TPL_TROZO, n - a0);
    for (let i = 0; i < m; i++) {
      const x0 = inp[0][a0 + i] * gIn, x1 = in1[a0 + i] * gIn;
      // el seco, por su línea de la misma latencia
      const sr0 = this.seco[0], sr1 = this.seco[1], sL = this.seco[0].length;
      const lee = (this.sw + 1) % sL;
      DR[0][i] = sr0[lee]; DR[1][i] = sr1[lee];
      sr0[this.sw] = inp[0][a0 + i]; sr1[this.sw] = in1[a0 + i]; this.sw = lee;
      // --- compresión, con el detector enlazado ---
      let gC = 1;
      if (camt > 0) {
        const pk = Math.max(Math.abs(x0), Math.abs(x1));
        const lv = 20 * Math.log10(pk + 1e-9);
        this.env = lv > this.env ? cAt * this.env + (1 - cAt) * lv : cRe * this.env + (1 - cRe) * lv;
        const over = this.env + camt, W = 6;
        let gr = 0;
        if (over > W / 2) gr = over * (1 - 1 / 3);
        else if (over > -W / 2) gr = (1 - 1 / 3) * (over + W / 2) * (over + W / 2) / (2 * W);
        gC = Math.pow(10, -gr / 20);
      }
      for (let c = 0; c < 2; c++) {
        let x = (c ? x1 : x0);
        // --- tono: pre-énfasis ---
        x = this.pre[c][0].paso(tc[0][0], tc[0][1], tc[0][2], x);
        x = this.pre[c][1].paso(tc[1][0], tc[1][1], tc[1][2], x);
        x *= gC;
        X[c][i] = x;
      }
    }
    this.medio(X, Y, m, j, T, tc, sr);
    for (let i = 0; i < m; i++) {
      const dry0 = DR[0][i], dry1 = DR[1][i];
      const ys = this.ysT || (this.ysT = new Float64Array(2));   // (8-dic-2026) sin una lista nueva por muestra
      ys[0] = Y[0][i]; ys[1] = Y[1][i];
      // --- chew: tramos mordidos, con su propio reloj ---
      if (cDep > 0) {
        if (--this.cCuenta <= 0) {
          this.cEst = this.cEst ? 0 : 1;
          const base = this.cEst ? 0.03 + 0.25 * cDep : 4 * Math.pow(0.05, cFr);   // lo mordido dura poco; lo sano, según la Frecuencia
          const r = 1 + cVar * (this.rnd() * 2 - 1) * 0.9;
          this.cCuenta = Math.max(8, Math.round(base * r * sr));
        }
        const dl = (this.cEst ? 1 : 0) - this.cMix;       // entra y sale en 5 ms: sin clics
        this.cMix += dl > cRamp ? cRamp : dl < -cRamp ? -cRamp : dl;
        for (let c = 0; c < 2; c++) {
          this.cLp[c] += (ys[c] - this.cLp[c]) * cA;
          const g = 1 - 0.5 * cDep * this.cMix;
          ys[c] = (ys[c] + (this.cLp[c] - ys[c]) * this.cMix) * g;
        }
      } else this.cMix = 0;
      // --- degradación: paso bajo, ganancia que tiembla y soplido ---
      if (dX > 0) {
        if (--this.dCnt <= 0) { this.dCnt = Math.round(sr * 0.05); this.dGT = 1 - dVar * dX * 0.5 * this.rnd(); }
        this.dG += (this.dGT - this.dG) * 0.0005;
        const lvl = Math.max(Math.abs(ys[0]), Math.abs(ys[1]));
        this.dEnv = lvl > this.dEnv ? lvl : this.dEnv * 0.9995;
        const hk = hiss * ((1 - dEnvK) + dEnvK * Math.min(1, this.dEnv * 4));
        for (let c = 0; c < 2; c++) {
          const lp = this.dLp[c];
          lp[0] += (ys[c] - lp[0]) * dA; lp[1] += (lp[0] - lp[1]) * dA;
          let w = this.rnd() * 2 - 1;
          const hp = w - this.hHp[c]; this.hHp[c] = w;          // soplido: ruido con un cero en continua
          ys[c] = lp[1] * this.dG * (1 - 0.25 * dX) + hp * hk;
        }
      }
      // --- wow y flutter: una línea con la lectura movida ---
      let rd = cen;
      if (fDep > 0 || wDep > 0) {
        this.fph += fInc; if (this.fph >= 1) this.fph -= 1;
        this.wph += wInc; if (this.wph >= 1) this.wph -= 1;
        if (--this.wCnt <= 0) { this.wCnt = Math.round(sr * 0.1); this.wAmpT = 1 + wVar * (this.rnd() * 2 - 1); }
        this.wAmp += (this.wAmpT - this.wAmp) * 0.0002;
        this.drift += ((this.rnd() * 2 - 1) * wDr - this.drift) * 0.00002;
        const pf = 2 * Math.PI * this.fph;
        const fl = (Math.sin(pf) + 0.5 * Math.sin(2 * pf + 0.6) + 0.25 * Math.sin(3 * pf + 1.9)) / 1.75;
        const wo = Math.sin(2 * Math.PI * this.wph) * this.wAmp + this.drift * 6;
        rd = cen + fl * fDep + Math.max(-1.6, Math.min(1.6, wo)) * wDep;
        rd = Math.max(2, Math.min(wN - 3, rd));
      }
      for (let c = 0; c < 2; c++) this.wBuf[c][this.wW] = ys[c];
      {
        let pos = this.wW - rd; while (pos < 0) pos += wN;
        const i0 = Math.floor(pos), fr = pos - i0;
        for (let c = 0; c < 2; c++) {
          const B = this.wBuf[c];
          const xm = B[(i0 - 1 + wN) % wN], x0 = B[i0], x1 = B[(i0 + 1) % wN], x2 = B[(i0 + 2) % wN];
          // Hermite de cuatro puntos
          const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
          ys[c] = ((c3 * fr + c2) * fr + c1) * fr + x0;
        }
      }
      this.wW = (this.wW + 1) % wN;
      // --- pérdidas: el FIR, el head bump y el azimut ---
      {
        const w = this.fW;
        for (let c = 0; c < 2; c++) { fH[c][w] = ys[c]; fH[c][w + TPL_FIR] = ys[c]; }
        for (let c = 0; c < 2; c++) {
          const Hc = fH[c]; let acc = 0;
          for (let k = 0; k < TPL_FIR; k++) acc += fir[k] * Hc[w + TPL_FIR - k];
          ys[c] = this.pico[c].paso(bump, acc);
        }
        this.fW = (w + 1) % TPL_FIR;
        if (azS !== 0) {
          for (let c = 0; c < 2; c++) this.azBuf[c][this.azW] = ys[c];
          const cc = azS > 0 ? 1 : 0, ds = Math.abs(azS);
          let pos = this.azW - ds; while (pos < 0) pos += this.azN;
          const i0 = Math.floor(pos), fr = pos - i0, B = this.azBuf[cc];
          ys[cc] = B[i0] + (B[(i0 + 1) % this.azN] - B[i0]) * fr;
          this.azW = (this.azW + 1) % this.azN;
        } else { for (let c = 0; c < 2; c++) this.azBuf[c][this.azW] = ys[c]; this.azW = (this.azW + 1) % this.azN; }
      }
      const o0 = ys[0] * gOut, o1 = ys[1] * gOut;
      out[0][a0 + i] = dry0 + (o0 - dry0) * mix;
      if (nc > 1) out[1][a0 + i] = dry1 + (o1 - dry1) * mix;
    }
    }
    return true;
  }
}
registerProcessor('tapelab-proc', TapeLabProcessor);


