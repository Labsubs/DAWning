/* ============================ VARIPITCH ============================
   El desplazador de tono. Pedido por Lord Labsubs el 19-sep-2026 como
   VariShift y rebautizado VariPitch el 10-oct-2026, cuando preguntó si no
   sería mejor usar el PSOLA de Gospelia. Con una voz sola, sí; con lo demás
   —acordes, baterías, una mezcla— no hay un periodo que detectar. Por eso
   tres MODOS, cada uno con su latencia (`varipitchLatencia`, compartida con la
   ficha; la PDC se desliza al cambiar):
   · VOZ — el TD-PSOLA de aTuna y Gospelia, heredando su clase: el detector, las
     marcas y la latencia (40 ms) son los suyos. Dos corrientes de síntesis, una
     por canal, para que ANCHO desafine izquierda y derecha. FORMANTES escribe
     cada grano comprimido o estirado (`phi`), como Gospelia. Lo sordo —
     consonantes, ruido— pasa sin mover, como en aTuna.
   · GENERAL — dos cabezales que leen la entrada a la velocidad del tono
     (`VpSola`), con ventana en sin² y un EMPALME POR CORRELACIÓN: cada grano
     nuevo empieza donde la onda casa con la del que se va —la idea del SOLA del
     S950—. El grano dura lo que haga falta para que el retardo recorra como
     mucho `VP_SPAN`, centrado en un retardo FIJO: unos 14 ms, sea cual sea el
     tono. El empalme busca ±`VP_BUSCA` (7 ms): la ventana tiene que caber un
     periodo entero, o el relevo cae siempre en el borde y la nota se desvía
     —medido con ±2 ms: −18 cents a 220 Hz, y a 55 Hz ni se movía—; con 14 ms
     cubre hasta unos 70 Hz. Para los bajos busca 11 ms más, sólo hacia más
     retraso (hacia menos no se puede: se leería lo no escrito), y sólo si casa
     claramente mejor: ahí el grano llega hasta 11 ms tarde. Vale para cualquier cosa; con saltos grandes,
     granula.
   · PRECISO — phase vocoder de N = 2048 con salto N/4 (`VpPV`): cada bin se
     lleva a k·r con su frecuencia verdadera y la fase se acumula. Los dos
     canales van en una sola FFT compleja (L + iR). FORMANTES con la envolvente
     por media móvil, como el del motor de flux. 2048 muestras de latencia.
   ALREDEDOR, lo de los tres: TONO y FINO, con ANCHO repartido en sentidos
   opuestos y DESLIZAR —los cambios en recta, en ese tiempo—; REALIMENTACIÓN
   por un RETARDO —la salida vuelve a la entrada y sube o baja otra vez: la
   escalera—, con una tanh en el lazo; MEZCLA con la seca por su línea de la
   misma latencia. Cambiar de modo corre el nuevo un rato sin oírse
   (`VP_PREVIO`: lo que tarda en llenarse) y funde 20 ms en S (`fundeS`).
   Callado no se ahorra nada: el detector de VOZ corre igual.
   =================================================================== */
const VP_PREVIO = [0.12, 0.03, 0.065], VP_XF = 0.02;
/* GENERAL: un grano nuevo cada media vida, en dos cabezales. */
class VpSola {
  constructor(sr, E) {
    this.E = E;                                   // el anillo de entrada compartido
    this.SP = Math.round(VP_SPAN * sr);           // lo que recorre el retardo en un grano
    this.S = Math.round(VP_BUSCA * sr);           // ± lo que se busca el empalme
    this.X = Math.round(0.011 * sr);              // y además, sólo hacia atrás, para los bajos
    this.Dc = varipitchLatencia(1, sr);           // el retardo medio, fijo
    this.L = Math.round(0.008 * sr);              // lo que se compara hacia atrás
    this.Gmin = Math.round(0.004 * sr); this.Gmax = Math.round(0.040 * sr);
    this.rp = new Float64Array(2); this.edad = new Float64Array(2); this.G = new Float64Array(2).fill(1);
    this.vivo = new Uint8Array(2);
    this.prox = 0;                                // cuántas muestras faltan para el grano siguiente
    this.turno = 0;
  }
  reset(t) { this.vivo.fill(0); this.prox = 0; this.turno = 0; }
  /* El grano siguiente, en el cabezal `c`, a la velocidad r. */
  nuevo(c, t, r) {
    const E = this.E, Em = E.m, M = E.M;
    const d1 = Math.abs(1 - r);
    const G = Math.max(this.Gmin, Math.min(this.Gmax, d1 > 1e-6 ? this.SP / d1 : this.Gmax));
    const D = G * (1 - r);                        // lo que cambia el retardo en el grano
    const d0 = this.Dc - D / 2;                   // empieza aquí y acaba en Dc + D/2
    let rp = t - d0;
    const o = 1 - c;
    if (this.vivo[o]) {
      /* EL EMPALME: el desplazamiento de ±S que mejor casa, hacia atrás, con lo
         que está leyendo el otro cabezal. Con la misma parte fraccionaria, así
         que alineados quedan alineados. */
      const ro = this.rp[o], roi = Math.floor(ro), fr = ro - roi, base = Math.floor(rp);
      /* los dos canales buscan lo mismo sobre la mezcla mono: si el otro ya lo
         ha buscado en esta muestra, desde el mismo sitio, vale */
      const K = E.empalme || (E.empalme = { t: -1, roi: 0, base: 0, mejor: 0, frac: 0 });
      let mejor = 0, frac = 0;
      if (K.t === t && K.roi === roi && K.base === base) { mejor = K.mejor; frac = K.frac; }
      else {
        const L = this.L, S = this.S, Sx = S + this.X;
        let eo = 0;
        for (let j = 1; j <= L; j += 2) { const v = M[(roi - j) & Em]; eo += v * v; }
        /* cuánto casa el desplazamiento dd, comparando una de cada `pj` */
        const cc = (dd, pj) => {
          if (dd < -Sx || dd > S) return -Infinity;
          const b = base + dd;
          let s = 0, e = 0, e0 = 0;
          for (let j = 1; j <= L; j += pj) { const v = M[(b - j) & Em], w = M[(roi - j) & Em]; s += v * w; e += v * v; e0 += w * w; }
          /* más allá de −S (más retraso), sólo si casa mejor: a igualdad, el de dentro */
          return (e + e0 > 1e-12 ? 2 * s / (e + e0) : -1) - (dd < -S ? 1e-4 : 0);
        };
        if (eo > 1e-12) {
          /* a lo grueso, de 4 en 4; luego ±2 de uno en uno y, con los tres de
             alrededor, la parábola. Sin la fracción cada relevo redondea el
             periodo siempre hacia el mismo lado y la nota se desvía (medido:
             0,5–1,5 cents). Si casa del todo —a 0 semitonos, el mismo sitio—,
             sin fracción: así la identidad es exacta. */
          let mv = -Infinity;
          for (let dd = -Sx; dd <= S; dd += 4) { const v = cc(dd, 4); if (v > mv) { mv = v; mejor = dd; } }
          const g = mejor; mv = -Infinity;
          for (let dd = g - 2; dd <= g + 2; dd++) { const v = cc(dd, 2); if (v > mv) { mv = v; mejor = dd; } }
          const ca = cc(mejor - 1, 2), cb = cc(mejor + 1, 2), den = ca - 2 * mv + cb;
          if (mv < 1 - 1e-9 && isFinite(ca) && isFinite(cb) && den < 0) frac = Math.max(-0.5, Math.min(0.5, 0.5 * (ca - cb) / den));
        }
        K.t = t; K.roi = roi; K.base = base; K.mejor = mejor; K.frac = frac;
      }
      rp = base + mejor + frac + fr;
    }
    this.rp[c] = rp; this.edad[c] = 0; this.G[c] = G; this.vivo[c] = 1;
    return G;
  }
  /* Una muestra del canal `ch` (0 izquierdo, 1 derecho) a la velocidad r. */
  paso(t, r, ch) {
    if (this.prox <= 0) { const G = this.nuevo(this.turno, t, r); this.turno ^= 1; this.prox = G / 2; }
    this.prox--;
    const E = this.E, Em = E.m, X = ch ? E.R : E.L;
    let y = 0, ws = 0;
    for (let c = 0; c < 2; c++) {
      if (!this.vivo[c]) continue;
      const u = this.edad[c] / this.G[c];
      if (u >= 1) { this.vivo[c] = 0; continue; }
      const s = Math.sin(Math.PI * u), w = s * s;
      /* con DESLIZAR la velocidad cambia a mitad de grano y el retardo puede
         salirse de lo previsto: nunca por delante de lo escrito */
      let p = this.rp[c]; if (p > t - 1) p = t - 1;
      const i = Math.floor(p), f = p - i;
      y += (X[i & Em] * (1 - f) + X[(i + 1) & Em] * f) * w; ws += w;
      this.rp[c] = p + r; this.edad[c]++;
    }
    return ws > 0.5 ? y / ws : y * 2 / (1 + ws);
  }
}
/* PRECISO: el phase vocoder, con los dos canales en una FFT.
   Correr cada bin a k·r por su cuenta deja huecos al subir —el lóbulo de un
   parcial se abre— y suma bins al bajar: medido, un seno a +7 salía a −7 dB y
   a −12, a +7. Por eso se mueven REGIONES (Laroche y Dolson, 1999): cada pico
   del espectro se lleva con los bins de su alrededor, enteros, un número
   ENTERO de bins, y la fase del pico avanza con su frecuencia verdadera por r
   —es lo que deja la nota exacta—, y la de los demás conserva su desfase con
   el pico. La fase de un pico sigue a la del pico más cercano de la trama
   anterior; uno nuevo arranca con la suya. Con r = 1 la salida es la entrada
   retrasada N. */
class VpPV {
  constructor(sr, E) {
    const N = VP_N, H = (N >> 1) + 1;
    this.E = E; this.N = N; this.hop = N >> 2; this.H = H;
    this.w = new Float64Array(N); for (let i = 0; i < N; i++) this.w[i] = 0.5 - 0.5 * Math.cos(TWO_PI * i / N);
    this.re = new Float64Array(N); this.im = new Float64Array(N);
    const A = () => [new Float64Array(H), new Float64Array(H)];
    this.mag = A(); this.ph = A(); this.ult = A(); this.fq = A(); this.env = A(); this.yr = A(); this.yi = A();
    this.pK = [new Int32Array(H), new Int32Array(H)]; this.pF = A(); this.np = new Int32Array(2);   // los picos de la trama anterior
    this.nK = [new Int32Array(H), new Int32Array(H)]; this.nF = A();
    this.acL = new Float64Array(2 * N); this.acR = new Float64Array(2 * N); this.am = 2 * N - 1;
    this.cuenta = 0; this.yl = 0; this.yrr = 0;
  }
  reset() {
    this.ult[0].fill(0); this.ult[1].fill(0); this.np.fill(0);
    this.acL.fill(0); this.acR.fill(0); this.cuenta = 0;
  }
  envolvente(c) { pvEnvolvente(this.mag[c], this.env[c], this.H, 12); }
  canal(c, r, phi, form) {
    const H = this.H, mag = this.mag[c], ph = this.ph[c], fq = this.fq[c], env = this.env[c];
    const yr = this.yr[c], yi = this.yi[c], paso = TWO_PI * this.hop / this.N;
    yr.fill(0); yi.fill(0);
    if (form) this.envolvente(c);
    let mx = 0; for (let k = 0; k < H; k++) if (mag[k] > mx) mx = mag[k];
    /* con los formantes quietos, al subir caben menos armónicos debajo de cada
       formante y el nivel baja con 1/r en potencia (a +7, −2,3 dB): √r */
    const gr = form ? Math.sqrt(r) : 1;
    const suelo = mx * 1e-5;
    /* los picos */
    const nK = this.nK[c], nF = this.nF[c], pK = this.pK[c], pF = this.pF[c], np = this.np[c];
    let n = 0;
    for (let k = 1; k < H - 1; k++)
      if (mag[k] > suelo && mag[k] >= mag[k - 1] && mag[k] > mag[k + 1] && (k < 2 || mag[k] >= mag[k - 2]) && (k > H - 3 || mag[k] > mag[k + 2])) nK[n++] = k;
    let q = 0;
    for (let a = 0; a < n; a++) {
      const kp = nK[a];
      const lo = a === 0 ? 0 : ((nK[a - 1] + kp) >> 1) + 1, hi = a === n - 1 ? H - 1 : (kp + nK[a + 1]) >> 1;
      const D = Math.round((r - 1) * fq[kp]);    // lo que se mueve el pico, en bins enteros
      /* LA ROTACIÓN: lo que la fase de salida va por delante de la de entrada.
         Es del parcial y no del bin: la de salida avanza paso·f·r por trama y
         la de entrada paso·f, así que la rotación avanza paso·f·(r − 1). Se
         hereda del pico más cercano de la trama anterior —a un bin o dos: un
         parcial que se mueve, o el máximo de su lóbulo que baila entre dos
         bins—, y uno nuevo empieza sin rotar. Con r = 1 no rota nunca: la
         salida es la entrada. Heredar la FASE en vez de la rotación rompía eso
         en cuanto el máximo cambiaba de bin (medido con una sierra). */
      while (q + 1 < np && Math.abs(pK[q + 1] - kp) <= Math.abs(pK[q] - kp)) q++;
      const rot = np && Math.abs(pK[q] - kp) <= 2 ? pF[q] + paso * (r - 1) * fq[kp] : 0;
      nF[a] = wrapPi(rot);
      for (let k = lo; k <= hi; k++) {
        const k2 = k + D; if (k2 < 0 || k2 >= H) continue;
        let g = 1;
        if (form) {
          const x = k2 / phi, xi = Math.floor(x), fr = x - xi;
          const eT = xi + 1 < H ? env[xi] * (1 - fr) + env[xi + 1] * fr : env[H - 1];
          g = env[k] > 1e-20 ? eT / env[k] : 0;
        }
        const m = mag[k] * g * gr, a2 = ph[k] + rot;
        yr[k2] += m * Math.cos(a2); yi[k2] += m * Math.sin(a2);
      }
    }
    /* los picos de ahora, para la trama siguiente */
    for (let a = 0; a < n; a++) { pK[a] = nK[a]; pF[a] = nF[a]; }
    this.np[c] = n;
  }
  trama(t, rL, rR, phi, form) {
    const N = this.N, H = this.H, hop = this.hop, E = this.E, Em = E.m, w = this.w, re = this.re, im = this.im;
    for (let i = 0; i < N; i++) { const k = (t - N + 1 + i) & Em; re[i] = E.L[k] * w[i]; im[i] = E.R[k] * w[i]; }
    fft(re, im, false);
    const paso = TWO_PI * hop / N;
    for (let k = 0; k < H; k++) {
      const j = (N - k) & (N - 1);
      /* separar los dos canales: L = (Z[k] + Z*[N−k]) / 2, R = (Z[k] − Z*[N−k]) / 2i */
      const lr = 0.5 * (re[k] + re[j]), li = 0.5 * (im[k] - im[j]);
      const rr = 0.5 * (im[k] + im[j]), ri = -0.5 * (re[k] - re[j]);
      for (let c = 0; c < 2; c++) {
        const a = c ? rr : lr, b = c ? ri : li;
        const ph = Math.atan2(b, a);
        this.mag[c][k] = Math.sqrt(a * a + b * b); this.ph[c][k] = ph;
        this.fq[c][k] = k + wrapPi(ph - this.ult[c][k] - k * paso) / paso;
        this.ult[c][k] = ph;
      }
    }
    this.canal(0, rL, phi, form); this.canal(1, rR, phi, form);
    /* los dos canales otra vez en una sola FFT inversa: Y = YL + i·YR */
    const aL = this.yr[0], bL = this.yi[0], cR = this.yr[1], dR = this.yi[1];
    re.fill(0); im.fill(0);
    for (let k = 0; k < H; k++) {
      const a = aL[k], b = (k === 0 || k === N >> 1) ? 0 : bL[k], c = cR[k], d = (k === 0 || k === N >> 1) ? 0 : dR[k];
      re[k] = a - d; im[k] = b + c;
      if (k > 0 && k < N >> 1) { re[N - k] = a + d; im[N - k] = c - b; }
    }
    fft(re, im, true);
    /* la trama de [t − N + 1, t] sale en [t + 1, t + N]: latencia N */
    const am = this.am, s = 2 / 3;
    for (let i = 0; i < N; i++) { const q = (t + 1 + i) & am; this.acL[q] += re[i] * w[i] * s; this.acR[q] += im[i] * w[i] * s; }
  }
  paso(t, rL, rR, phi, form) {
    if (++this.cuenta >= this.hop) { this.cuenta = 0; this.trama(t, rL, rR, phi, form); }
    const q = t & this.am;
    this.yl = this.acL[q]; this.yrr = this.acR[q];
    this.acL[q] = 0; this.acR[q] = 0;
  }
}
class VariPitchProcessor extends AtunaProcessor {
  constructor(o) {
    super();
    const sr = sampleRate;
    this.p = { modo: 1, st: 0, fino: 0, fmt: 0, rango: 0, ancho: 0, fb: 0, ret: 250, gl: 0, mez: 100 };
    const p0 = o && o.processorOptions && o.processorOptions.p;
    if (p0) for (const k in p0) if (k in this.p && +p0[k] === +p0[k]) this.p[k] = +p0[k];
    /* los anillos: lo que entra a los motores (con la realimentación), la seca
       sin ella y lo que vuelve */
    let R = 1; while (R < Math.max(16384, 3 * VP_N)) R <<= 1;
    this.E = { L: new Float32Array(R), R: new Float32Array(R), M: new Float32Array(R), m: R - 1 };
    this.sL = new Float32Array(R); this.sR = new Float32Array(R);
    let F = 1; while (F < 1.2 * sr) F <<= 1;
    this.fbL = new Float32Array(F); this.fbR = new Float32Array(F); this.fm = F - 1;
    this.ret = Math.max(1, Math.min(1000, this.p.ret)) * sr / 1000; this.k5 = 1 - Math.exp(-1 / (0.05 * sr));
    this.vT = 0;                                            // el contador propio
    this.sola = [new VpSola(sr, this.E), new VpSola(sr, this.E)];
    this.pv = new VpPV(sr, this.E);
    /* VOZ: dos corrientes de síntesis sobre las marcas de aTuna */
    const RR = this.Rm + 1;
    this.vA = [new Float64Array(RR), new Float64Array(RR)]; this.vW = [new Float64Array(RR), new Float64Array(RR)];
    this.vNs = new Float64Array(2).fill(NaN); this.vIp = new Int32Array(2).fill(1);
    this.rv = new Float64Array(2).fill(1); this.phi = 1;
    /* el tono que suena, por canal, en semitonos, y su pendiente */
    this.cur = new Float64Array(2); this.obj = new Float64Array(2); this.pend = new Float64Array(2);
    const o0 = this.objetivos(); this.cur.set(o0); this.obj.set(o0);
    /* los modos: el que suena, el que entra y por dónde va el cambio */
    this.mA = Math.round(this.p.modo); this.mB = -1; this.cuentaB = 0;
    this.wL = [0, 0, 0]; this.wR = [0, 0, 0];
    this.vozIni = false;
  }
  objetivos() {
    const p = this.p, c = p.st + p.fino / 100, a = p.ancho / 200;
    return [c - a, c + a];
  }
  /* El control de aTuna sin corregir nada: aquí sólo hace falta el periodo. */
  control(tc, T) {
    const i = this.nc & (this.CR - 1);
    this.cT[i] = tc; this.cP[i] = T; this.cM[i] = T > 0 ? 69 + 12 * Math.log2(sampleRate / T / 440) : NaN;
    this.nc++;
  }
  /* Vuelve a poner en marcha el PSOLA desde cero, en el instante t. */
  vozReset(t) {
    this.t = t; this.nm = 0; this.nc = 0; this.nd = 0; this.qn = 0; this.ip = 1; this.ns = NaN;
    this.xL.fill(0); this.xR.fill(0); this.dec.fill(0);
    this.lp1.z1 = this.lp1.z2 = this.lp2.z1 = this.lp2.z2 = 0;
    for (let s = 0; s < 2; s++) { this.vA[s].fill(0); this.vW[s].fill(0); }
    this.vNs.fill(NaN); this.vIp.fill(1);
  }
  vozPaso(l, r) {
    const t = this.oir(l, r), Rm = this.Rm;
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
    for (let s = 0; s < 2; s++) {
      if (this.nm > 1) for (let g = 0; g < 8 && this.vNs[s] - Tmax <= o + 1; g++) this.granoV(s, o);
      /* Sin dividir por lo que suman las ventanas, al revés que aTuna: con
         saltos grandes, dividir bajaba el nivel (a +7, −3,8 dB). Lo que sí se
         compensa, en `granoV`, es lo que se separan los granos al bajar. */
      const A = this.vA[s], W = this.vW[s], y = A[oi];
      A[oi] = 0; W[oi] = 0;
      if (this.nm < 2 || o <= this.mPos[0]) { if (s) this.wR[0] = this.xR[oi]; else this.wL[0] = this.xL[oi]; }
      else if (s) this.wR[0] = y; else this.wL[0] = y;
    }
  }
  /* Un grano de la corriente s (0, el canal izquierdo; 1, el derecho): como
     el de Gospelia, pero de su canal y no de la mezcla. */
  granoV(s, o) {
    const MRm = this.MR - 1, ns = this.vNs[s];
    let i = this.vIp[s];
    const lo = Math.max(1, this.nm - this.MR + 2);
    if (i < lo) i = lo;
    while (i + 1 < this.nm - 1 && Math.abs(this.mPos[(i + 1) & MRm] - ns) <= Math.abs(this.mPos[i & MRm] - ns)) i++;
    this.vIp[s] = i;
    const ta = this.mPos[i & MRm], L = ta - this.mPos[(i - 1) & MRm], Rr = this.mT[i & MRm];
    const ci = this.ctlEn(ns);
    const voz = ci >= 0 && this.cP[ci] > 0;
    const ratio = voz ? this.rv[s] : 1, phi = voz ? this.phi : 1;
    const X = s ? this.xR : this.xL, A = this.vA[s], W = this.vW[s], Rm = this.Rm, TB = ATN_TAB;
    /* al bajar, los granos se separan y el nivel cae con la razón (a −12,
       −5,6 dB): se les devuelve */
    const gv = voz && ratio < 1 ? 1 / ratio : 1;
    const a0 = Math.round(ta), s0 = Math.round(ns);
    const Li = Math.max(1, a0 - Math.round(ta - L)), Ri = Math.max(1, Math.round(ta + Rr) - a0);
    const Lo = phi === 1 ? Li : Math.max(1, Math.round(Li / phi)), Ro = phi === 1 ? Ri : Math.max(1, Math.round(Ri / phi));
    const fL = ATN_TN / Lo, fR = ATN_TN / Ro;
    for (let k = -Lo + 1; k < Ro; k++) {
      const pos = s0 + k; if (pos <= o) continue;
      const u = k <= 0 ? (i === 1 ? ATN_TN : (Lo + k) * fL) : ATN_TN - k * fR, iu = u | 0;
      const w = TB[iu] + (TB[iu + 1] - TB[iu]) * (u - iu);
      let v;
      if (phi === 1) v = X[(a0 + k) & Rm];
      else { const x = a0 + k * phi, xi = Math.floor(x), fr = x - xi; v = X[xi & Rm] * (1 - fr) + X[(xi + 1) & Rm] * fr; }
      const di = pos & Rm;
      A[di] += v * w * gv; W[di] += w;
    }
    this.vNs[s] = voz ? ns + Rr / ratio : ta + Rr;
  }
  /* Una muestra del motor m; deja lo suyo en wL[m], wR[m]. */
  motor(m, l, r) {
    const t = this.vT;
    if (m === 0) this.vozPaso(l, r);
    else if (m === 1) { this.wL[1] = this.sola[0].paso(t, this.rv[0], 0); this.wR[1] = this.sola[1].paso(t, this.rv[1], 1); }
    else { this.pv.paso(t, this.rv[0], this.rv[1], this.phi, true); this.wL[2] = this.pv.yl; this.wR[2] = this.pv.yrr; }
  }
  arrancar(m) {
    if (m === 0) this.vozReset(this.vT);
    else if (m === 1) { this.sola[0].reset(this.vT); this.sola[1].reset(this.vT); }
    else this.pv.reset();
  }
  process(inputs, outputs) {
    const p = this.p, sr = sampleRate;
    const inp = inputs[0], out = outputs[0];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    if (!this.vozIni) { this.vozIni = true; this.vT = currentFrame - 1; this.t = this.vT; if (this.mA === 0) this.vozReset(this.vT); }
    /* lo que cambia por bloque */
    const mz = Math.max(0, Math.min(1, p.mez / 100)), seco = Math.min(1, 2 * (1 - mz)), humedo = Math.min(1, 2 * mz);
    this.phi = Math.abs(p.fmt) < 1e-6 ? 1 : Math.pow(2, p.fmt / 12);
    const fb = Math.max(0, Math.min(0.95, p.fb / 100));
    const objs = this.objetivos(), larga = Math.max(0.005, p.gl) * sr;
    for (let c = 0; c < 2; c++) if (objs[c] !== this.obj[c]) { this.obj[c] = objs[c]; this.pend[c] = (objs[c] - this.cur[c]) / larga; }
    const mNuevo = Math.max(0, Math.min(2, Math.round(p.modo)));
    if (this.mB < 0 && mNuevo !== this.mA) { this.mB = mNuevo; this.cuentaB = 0; this.arrancar(mNuevo); }
    const Em = this.E.m, fm = this.fm, PRE = Math.round((this.mB >= 0 ? VP_PREVIO[this.mB] : 0) * sr), XF = Math.round(VP_XF * sr);
    const retObj = Math.max(1, Math.min(1000, p.ret)) * sr / 1000;
    for (let i = 0; i < n; i++) {
      const t = ++this.vT;
      for (let c = 0; c < 2; c++) {
        let v = this.cur[c] + this.pend[c];
        if ((this.pend[c] > 0 && v > this.obj[c]) || (this.pend[c] < 0 && v < this.obj[c])) { v = this.obj[c]; this.pend[c] = 0; }
        this.cur[c] = v; this.rv[c] = Math.pow(2, v / 12);
      }
      const l0 = iL ? iL[i] : 0, r0 = iR ? iR[i] : 0;
      /* lo que vuelve, por el retardo, con una tanh en el lazo */
      this.ret += (retObj - this.ret) * this.k5;
      let l = l0, r = r0;
      if (fb > 0) {
        const d = this.ret, di = Math.floor(d), fr = d - di, a = (t - di) & fm, b = (t - di - 1) & fm;
        l += fb * (this.fbL[a] * (1 - fr) + this.fbL[b] * fr); r += fb * (this.fbR[a] * (1 - fr) + this.fbR[b] * fr);
      }
      const ei = t & Em;
      this.E.L[ei] = l; this.E.R[ei] = r; this.E.M[ei] = 0.5 * (l + r);
      this.sL[ei] = l0; this.sR[ei] = r0;
      this.motor(this.mA, l, r);
      const DA = varipitchLatencia(this.mA, sr);
      let wl = this.wL[this.mA], wr = this.wR[this.mA];
      let dl = this.sL[(t - DA) & Em], dr = this.sR[(t - DA) & Em];
      if (this.mB >= 0) {
        this.motor(this.mB, l, r);
        const k = ++this.cuentaB - PRE;
        if (k > 0) {
          const g = fundeS(Math.min(1, k / XF)), DB = varipitchLatencia(this.mB, sr);
          wl = wl * (1 - g) + this.wL[this.mB] * g; wr = wr * (1 - g) + this.wR[this.mB] * g;
          dl = dl * (1 - g) + this.sL[(t - DB) & Em] * g; dr = dr * (1 - g) + this.sR[(t - DB) & Em] * g;
          if (k >= XF) { this.mA = this.mB; this.mB = -1; }
        }
      }
      this.fbL[t & fm] = tanhR(wl); this.fbR[t & fm] = tanhR(wr);
      oL[i] = dl * seco + wl * humedo; oR[i] = dr * seco + wr * humedo;
    }
    return true;
  }
}
registerProcessor('varipitch-proc', VariPitchProcessor);

