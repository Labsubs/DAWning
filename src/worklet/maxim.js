/* ============================================================================
   MAXIM · el maximizador
   Pedido por Lord Labsubs el 9-oct-2026: cuatro modos, CARÁCTER, estilos de
   liberación, ÉNFASIS de transitorios, INDEPENDENCIA estéreo, RECORTE SUAVE,
   ASCENDENTE, pico real y APRENDER. La cadena, en orden:

     UMBRAL (ganancia de entrada) → ÉNFASIS de transitorios → UPWARD
     → SOFT CLIP (×4) → detector (pico real ×4 o de muestra) → limitador del
     MODO → recorte duro al TECHO

   EL LIMITADOR es una etapa con look-ahead de W muestras: lo que necesita
   cada muestra (en dB) pasa por un MÁXIMO deslizante de W+1 —cola monótona,
   O(1)— y luego por una MEDIA de B ≤ W+1: la reducción sube en rampa durante
   B muestras y en el pico ya está entera (la media de valores que contienen
   el pico no puede quedarse por debajo). Detrás, dos envolventes por canal:
   la SOSTENIDA (S), que sube despacio y suelta muy despacio, y la de
   TRANSITORIOS (F), lo que falta encima de S, que sube al instante y suelta
   deprisa. GR = S + F ≥ lo que hace falta. Un golpe suelto es casi todo F y
   suelta sin bombear; un pasaje alto sostenido acaba en S y no hace temblar
   el bajo. ESA misma partición es la de la INDEPENDENCIA: S y F se
   enlazan entre canales cada una con su propio mando, y enlazar sólo puede
   SUMAR reducción, nunca quitarla.

   LOS MODOS
     LL     · W = 1,5 ms. Lo más barato y lo de menos latencia.
     I      · W = 5 ms. La liberación rápida se estira cuando manda el grave
              (la energía por debajo de 150 Hz): soltar deprisa un bajo largo
              le modula la onda dentro de un ciclo, y eso es distorsión.
     II     · Como I, pero la rampa de ataque dura un tercio (empieza más
              cerca del pico y deja el cuerpo de antes) y la sostenida sube
              más despacio, así que los golpes los toma F y se recuperan antes.
     MULTI  · Cuatro bandas Linkwitz-Riley (120, 1000 y 6000 Hz) con los
              pasatodo que dejan la suma plana. En cada banda, su pico en la
              ventana; el reparto es un LLENADO: con λ tal que Σ min(Pᵢ, λ) =
              κ·techo, cada banda baja a λ si pasa de λ. Así baja PRIMERO la
              banda que más aporta al pico, y las otras no se tocan. Cada banda
              con su liberación —el grave tres veces más lenta—, y detrás una
              etapa LL que garantiza el techo con lo que queda (κ = 1,4).

   CARÁCTER escala todos los tiempos, ×¼ a ×4. ESTILO: BOMBEO (sin la
   sostenida: todo suelta con la lenta, y bombea), EQUILIBRADO, NÍTIDO
   (suelta deprisa: antes distorsión que bombeo) y RECORTE (casi recorte).

   LA LATENCIA es fija dentro de cada modo y la misma cuenta que usa el motor
   (`maximLatencia`, en el bloque compartido): 36 del soft clip —lo pase o no:
   sin clip va por una línea igual—, 6 del detector de pico real —se use o
   no—, y la etapa. Cambiar de MODO la mueve; la PDC se desliza y aquí se
   funden los dos motores 20 ms, con 30 ms antes del nuevo sin oírse.

   APRENDER mide la sonoridad a CORTO PLAZO (3 s) de la SALIDA con el filtro K
   de la BS.1770 y mueve el UMBRAL hacia el OBJETIVO cada 100 ms, a 0,3 dB por
   cada LU que falte y como mucho 1 dB cada vez. La medida de 3 s va 1,5 s
   tarde, y un lazo así OSCILA: por eso cada bloque de la ventana se cuenta
   corregido con lo que ha cambiado el umbral desde que se midió, como si ya
   hubiera sonado con el de ahora. La corrección supone 1 dB de sonoridad por
   cada dB de umbral, y limitando sale menos: se queda corta y el lazo llega
   por un solo lado, sin pasarse. Termina solo cuando la medida SIN corregir
   lleva 2 s a menos de 0,5 LU del objetivo; entonces se apaga y lo dice. Lo
   nuevo sube al hilo principal, que lo escribe en el mando. Por debajo de
   −70 LUFS —parado, o un silencio— no se mueve.
   ========================================================================== */
/* MX_W, MX_LL, MX_TP y `maximLatencia` llegan del bloque compartido. */
const MX_KAPPA = 1.4;                        // cuánto de más deja pasar el llenado de MULTI
const MX_CRUCES = [120, 1000, 6000];
const MX_BANDA_T = [3, 1.5, 1, 0.6];         // los tiempos de cada banda, relativos
const MX_FUNDE = 0.020, MX_PREVIO = 0.030;   // cambio de modo
const MX_LN = Math.LN10 / 20;                // de dB a la potencia de e
const mxModo = v => Math.max(0, Math.min(3, Math.round(+v || 0)));
const mxDb = g => g > 1e-12 ? 20 * Math.log10(g) : -240;

/* El pico real: la muestra que sale MX_TP muestras tarde y las L−1 fases
   intermedias entre ella y la siguiente, con el sinc de 12 por fase y Kaiser
   β = 6 de LoudIX. Devuelve |valor| máximo; con `tp` apagado, sólo la muestra.
   Lo que sale de `ret` va alineado con lo que se mide. */
class MxDetector {
  constructor(sr) {
    const L = sr >= 176400 ? 1 : sr >= 88200 ? 2 : 4;
    this.L = L;
    const N = 12 * L + 1, c = 6 * L, i0b = lufsI0(6), h = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      const x = (n - c) / L, s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x), r = 2 * n / (N - 1) - 1;
      h[n] = s * lufsI0(6 * Math.sqrt(Math.max(0, 1 - r * r))) / i0b;
    }
    this.fase = [];
    for (let p = 1; p < L; p++) { const f = new Float64Array(12); for (let k = 0; k < 12; k++) f[k] = h[p + L * k]; this.fase.push(f); }
    this.b = [new Float64Array(16), new Float64Array(16)]; this.pos = 0;
    this.y = new Float64Array(2); this.d = new Float64Array(2);
    this.e = new Float64Array(2);      // la muestra que entra (ver pasoE)
  }
  /* Entra una muestra por canal; deja en `this.y` la muestra de hace MX_TP y
     en `this.d` su pico (de muestra, o real con `tp`). La muestra, en
     `this.e`, donde la deja quien llama: como argumentos, cuando V8 no
     inserta la llamada, cada número se guarda en el montón (5-dic-2026). */
  pasoE(tp) {
    const xL = this.e[0], xR = this.e[1];
    const pos = this.pos = (this.pos + 1) & 15;
    this.b[0][pos] = xL; this.b[1][pos] = xR;
    for (let c = 0; c < 2; c++) {
      const b = this.b[c], y = b[(pos - MX_TP) & 15];
      let d = y < 0 ? -y : y;
      if (tp) {
        /* Las fases cubren de la muestra MX_TP a la MX_TP − 1: se miran las dos
           vecinas, que con el máximo deslizante de detrás da igual. */
        const y2 = b[(pos - MX_TP + 1) & 15], a2 = y2 < 0 ? -y2 : y2;
        if (a2 > d) d = a2;
        for (let p = 0; p < this.fase.length; p++) {
          const f = this.fase[p]; let v = 0;
          for (let q = 0; q < 12; q++) v += f[q] * b[(pos - q) & 15];
          if (v < 0) v = -v; if (v > d) d = v;
        }
      }
      this.y[c] = y; this.d[c] = d;
    }
  }
}

/* Una etapa de limitador con look-ahead, para los dos canales: su máximo
   deslizante, su media, sus dos envolventes y su línea de audio. Ver el
   banner. Los tiempos, en segundos. */
class MxEtapa {
  constructor(sr, W, B) {
    this.sr = sr; this.W = W; this.B = Math.max(1, Math.min(W + 1, B));
    this.R = [new Float64Array(W + 1), new Float64Array(W + 1)];      // lo necesario, por índice % (W+1)
    this.q = [new Float64Array(W + 2), new Float64Array(W + 2)];   // índices absolutos: 2⁵³ no se acaba
    this.qa = [0, 0]; this.qb = [0, 0];
    this.box = [new Float64Array(this.B), new Float64Array(this.B)]; this.bs = [0, 0];
    this.k = 0;
    this.S = [0, 0]; this.F = [0, 0]; this.gr = [0, 0];
    this.a = [new Float32Array(W + 1), new Float32Array(W + 1)];      // la línea de audio
    this.cf = { sa: 0, sr: 0, fr: 0 }; this.sinS = false;
    this.y = new Float64Array(2); this.Atmp = new Float64Array(2); this.e = new Float64Array(4);
  }
  tiempos(fr, sa, srl, sinS) {
    const e = t => Math.exp(-1 / (Math.max(1e-4, t) * this.sr));
    this.cf.fr = e(fr); this.cf.sa = e(sa); this.cf.sr = e(srl); this.sinS = !!sinS;
    if (sinS) this.cf.fr = e(srl);
  }
  /* `nec` = dB que necesita la muestra que entra, por canal; `x` su audio.
     Deja en `this.gr` la reducción de la muestra que SALE (la de hace W) y en
     `this.y` esa muestra. `ind` = [transitorio, sostenido] de 0 a 1. */
  /* El envoltorio: pequeño, así que V8 lo inserta en línea donde se llama, y
     los cuatro números entran por `this.e` en vez de cruzar como argumentos
     la llamada a `pasoE`, que es demasiado grande para insertarla: cada
     número que cruza así se guarda en el montón, y esto va en cada muestra
     (29-nov-2026). */
  paso(n0, n1, x0, x1, ind) { const e = this.e; e[0] = n0; e[1] = n1; e[2] = x0; e[3] = x1; this.pasoE(ind); }
  pasoE(ind) {
    const n0 = this.e[0], n1 = this.e[1], x0 = this.e[2], x1 = this.e[3];
    const W = this.W, M = W + 1, k = this.k, i = k % M, B = this.B, bi = k % B;
    const A = this.Atmp;
    for (let c = 0; c < 2; c++) {
      const nec = c ? n1 : n0, R = this.R[c], q = this.q[c];
      R[i] = nec;
      let qa = this.qa[c], qb = this.qb[c];
      while (qb > qa && R[q[(qb - 1) % (M + 1)] % M] <= nec) qb--;
      q[qb % (M + 1)] = k; qb++;
      while (qa < qb && q[qa % (M + 1)] <= k - M) qa++;
      this.qa[c] = qa; this.qb[c] = qb;
      const hold = R[q[qa % (M + 1)] % M];
      const bx = this.box[c];
      this.bs[c] += hold - bx[bi]; bx[bi] = hold;
      A[c] = this.bs[c] / B;
      if (A[c] < 1e-9) A[c] = 0;
      // la línea de audio: sale la de hace W, la que cubre todo lo de arriba
      const ln = this.a[c]; ln[i] = c ? x1 : x0; this.y[c] = ln[(k + 1) % M];
    }
    if (bi === B - 1) for (let c = 0; c < 2; c++) { let s = 0; for (let j = 0; j < B; j++) s += this.box[c][j]; this.bs[c] = s; }
    const cf = this.cf;
    for (let c = 0; c < 2; c++) {
      let S = this.S[c], F = this.F[c];
      const a = A[c];
      if (this.sinS) S = 0;
      else S = a > S ? a + (S - a) * cf.sa : a + (S - a) * cf.sr;
      if (S < 0) S = 0;
      const resto = a - S;
      F = F * cf.fr; if (resto > F) F = resto;
      this.S[c] = S; this.F[c] = F;
    }
    /* La independencia: enlazar es tomar el máximo de los dos canales. */
    const SL = Math.max(this.S[0], this.S[1]), FL = Math.max(this.F[0], this.F[1]);
    const iT = ind[0], iS = ind[1];
    for (let c = 0; c < 2; c++)
      this.gr[c] = (SL + (this.S[c] - SL) * iS) + (FL + (this.F[c] - FL) * iT);
    this.k = k + 1;
  }
}

/* Un motor = un modo entero, con su detector y su latencia. `paso` recibe la
   muestra que sale del soft clip y devuelve la limitada en `this.y`. */
const mxSumaEt = e => e.bs[0] + e.bs[1] + e.S[0] + e.S[1] + e.F[0] + e.F[1];
const mxSumaBq = b => b.z1[0] + b.z1[1] + b.z2[0] + b.z2[1];
const MX_PARES = ['lp2', 'hp2', 'lp1', 'hp1', 'lp3', 'hp3'];
class MxMotor {
  constructor(sr, modo) {
    this.sr = sr; this.modo = modo;
    const ms = x => Math.max(1, Math.round(x * sr / 1000));
    this.det = new MxDetector(sr);
    const W = ms(MX_W[modo]);
    this.et = new MxEtapa(sr, W, modo === 2 ? Math.round(W / 3) : W + 1);
    this.y = new Float64Array(2); this.e = new Float64Array(3); this.gr = 0; this.kg = 0;
    this.lp = 0; this.eb = 0; this.et2 = 0; this.cLp = 1 - Math.exp(-2 * Math.PI * 150 / sr); this.cE = Math.exp(-1 / (0.05 * sr));
    if (modo === 3) {
      /* las cuatro bandas por canal: cada corte, dos biquads paso bajo y dos
         paso alto; y los pasatodo de compensación */
      const bq = () => new BQ();
      this.xo = [0, 1].map(() => ({
        lp2: [bq(), bq()], hp2: [bq(), bq()], lp1: [bq(), bq()], hp1: [bq(), bq()], lp3: [bq(), bq()], hp3: [bq(), bq()],
        ap1: bq(), ap3: bq()
      }));
      const [f1, f2, f3] = MX_CRUCES, Q = Math.SQRT1_2;
      this.xo.forEach(x => {
        x.lp2.forEach(b => b.pass(f2, Q, sr, false)); x.hp2.forEach(b => b.pass(f2, Q, sr, true));
        x.lp1.forEach(b => b.pass(f1, Q, sr, false)); x.hp1.forEach(b => b.pass(f1, Q, sr, true));
        x.lp3.forEach(b => b.pass(f3, Q, sr, false)); x.hp3.forEach(b => b.pass(f3, Q, sr, true));
        x.ap1.allpass(f1, Q, sr); x.ap3.allpass(f3, Q, sr);
      });
      this.bandas = [0, 1, 2, 3].map(() => new MxEtapa(sr, W, W + 1));
      this.fin = new MxEtapa(sr, ms(MX_LL), ms(MX_LL) + 1);
      this.det2 = new MxDetector(sr);
      this.b = [new Float64Array(4), new Float64Array(4)];
      this.P = [new Float64Array(4), new Float64Array(4)];
      this.pq = [0, 1, 2, 3].map(() => [0, 1].map(() => ({ v: new Float64Array(W + 1), q: new Float64Array(W + 2), a: 0, b: 0 })));
      this.kb = 0; this.nb = [new Float64Array(4), new Float64Array(4)]; this.ord = new Float64Array(4);
    }
  }
  tiempos(car, est) {
    const f = Math.pow(2, (car - 5) / 2.5);
    const base = [[0.015, 0.150, 0.25], [0.025, 0.250, 0.40], [0.012, 0.500, 0.40], [0.025, 0.250, 0.40]][this.modo];
    let [fr, sa, srl] = base.map(x => x * f);
    let sinS = false;
    if (est === 0) sinS = true;
    else if (est === 2) { fr *= 0.4; srl *= 0.5; }
    else if (est === 3) { fr = 0.001; sa *= 3; srl *= 0.3; }
    this.t = { fr, sa, srl, sinS };
    if (this.modo === 3) {
      this.bandas.forEach((e, i) => e.tiempos(fr * MX_BANDA_T[i], sa * MX_BANDA_T[i], srl * MX_BANDA_T[i], sinS));
      this.fin.tiempos(0.010 * f, 0.030 * f, 0.20 * f, false);
    } else this.et.tiempos(fr, sa, srl, sinS);
  }
  /* ¿Todo finito? Las sumas de las cajas, las envolventes y los biquads. */
  /* Las mismas sumas en el mismo orden, sin crear cierres ni arrays: va una vez
     por bloque y antes dejaba quince objetos (29-nov-2026). */
  sano() {
    let s = mxSumaEt(this.et) + this.lp + this.eb + this.et2;
    if (this.modo === 3) {
      for (let j = 0; j < this.bandas.length; j++) s += mxSumaEt(this.bandas[j]);
      s += mxSumaEt(this.fin);
      for (let c = 0; c < this.xo.length; c++) {
        const x = this.xo[c];
        for (let k = 0; k < MX_PARES.length; k++) { const par = x[MX_PARES[k]]; for (let q = 0; q < par.length; q++) s += mxSumaBq(par[q]); }
        s += mxSumaBq(x.ap1); s += mxSumaBq(x.ap3);
      }
    }
    return Number.isFinite(s);
  }
  /* La liberación rápida se estira con el grave: I, II y LL. */
  grave(x) {
    this.lp += this.cLp * (x - this.lp);
    this.eb = this.lp * this.lp + (this.eb - this.lp * this.lp) * this.cE;
    this.et2 = x * x + (this.et2 - x * x) * this.cE;
    return this.eb / (this.et2 + 1e-12);
  }
  /* El envoltorio: pequeño, así que V8 lo inserta en línea donde se llama, y
     los cuatro números entran por `this.e` en vez de cruzar como argumentos
     la llamada a `pasoE`, que es demasiado grande para insertarla: cada
     número que cruza así se guarda en el montón, y esto va en cada muestra
     (29-nov-2026). */
  paso(xL, xR, techo, tp, ind) { const e = this.e; e[0] = xL; e[1] = xR; e[2] = techo; this.pasoE(tp, ind); }
  pasoE(tp, ind) {
    const xL = this.e[0], xR = this.e[1], techo = this.e[2];
    const det = this.det;
    const de = det.e; de[0] = xL; de[1] = xR; det.pasoE(tp);
    const tDb = mxDb(techo);
    if (this.modo !== 3) {
      if (!this.t.sinS) {
        const fr = Math.min(0.95, this.grave((det.y[0] + det.y[1]) * 0.5));
        if (++this.kg % 32 === 0) {
          const e = this.et, t = this.t;
          e.cf.fr = Math.exp(-1 / (Math.max(1e-4, t.fr * (1 + 3 * fr)) * this.sr));
        }
      }
      /* La cuenta de `mxDb`, escrita aquí (5-dic-2026, fase 6s del Mac): esta
         rama pasa sólo cuando el pico sube del techo, y si al compilar había
         pasado poco, V8 no insertaba la llamada y cada número que la cruzaba
         iba al montón. Es la misma cuenta: da lo mismo bit a bit. */
      const d0 = det.d[0], d1 = det.d[1];
      const n0 = d0 > techo ? (d0 > 1e-12 ? 20 * Math.log10(d0) : -240) - tDb : 0, n1 = d1 > techo ? (d1 > 1e-12 ? 20 * Math.log10(d1) : -240) - tDb : 0;
      const e = this.et;
      e.paso(n0, n1, det.y[0], det.y[1], ind);
      this.y[0] = e.y[0] * Math.exp(-MX_LN * e.gr[0]);
      this.y[1] = e.y[1] * Math.exp(-MX_LN * e.gr[1]);
      this.gr = Math.max(e.gr[0], e.gr[1]);
      return;
    }
    /* MULTI: las bandas, de la muestra alineada del detector */
    const W = this.et.W, M = W + 1, kb = this.kb, ib = kb % M, Lm = MX_KAPPA * techo;
    for (let c = 0; c < 2; c++) {
      const x = this.xo[c], s = det.y[c], b = this.b[c];
      let lo = x.lp2[1].proc(c, x.lp2[0].proc(c, s)), hi = x.hp2[1].proc(c, x.hp2[0].proc(c, s));
      lo = x.ap3.proc(c, lo); hi = x.ap1.proc(c, hi);
      b[0] = x.lp1[1].proc(c, x.lp1[0].proc(c, lo)); b[1] = x.hp1[1].proc(c, x.hp1[0].proc(c, lo));
      b[2] = x.lp3[1].proc(c, x.lp3[0].proc(c, hi)); b[3] = x.hp3[1].proc(c, x.hp3[0].proc(c, hi));
      /* el pico de cada banda en la ventana: máximo deslizante */
      for (let j = 0; j < 4; j++) {
        const v = b[j] < 0 ? -b[j] : b[j], z = this.pq[j][c];
        z.v[ib] = v;
        while (z.b > z.a && z.v[z.q[(z.b - 1) % (M + 1)] % M] <= v) z.b--;
        z.q[z.b % (M + 1)] = kb; z.b++;
        while (z.a < z.b && z.q[z.a % (M + 1)] <= kb - M) z.a++;
        this.P[c][j] = z.v[z.q[z.a % (M + 1)] % M];
      }
      /* el llenado: λ con Σ min(Pᵢ, λ) = κ·techo */
      const P = this.P[c], nb = this.nb[c];
      let suma = P[0] + P[1] + P[2] + P[3];
      if (suma <= Lm) { nb[0] = nb[1] = nb[2] = nb[3] = 0; }
      else {
        /* los cuatro picos ordenados, sin alojar nada: inserción en su sitio */
        const o = this.ord;
        for (let j = 0; j < 4; j++) { const v = P[j]; let m = j; while (m > 0 && o[m - 1] > v) { o[m] = o[m - 1]; m--; } o[m] = v; }
        let resto = Lm, lam = 0;
        for (let j = 0; j < 4; j++) {
          const quedan = 4 - j;
          if (o[j] * quedan >= resto) { lam = resto / quedan; break; }
          resto -= o[j]; lam = o[j];
        }
        const lDb = lam > 1e-12 ? 20 * Math.log10(lam) : -240;   // mxDb(lam), escrita aquí (ver arriba)
        for (let j = 0; j < 4; j++) { const v = P[j]; nb[j] = v > lam ? (v > 1e-12 ? 20 * Math.log10(v) : -240) - lDb : 0; }
      }
    }
    this.kb = kb + 1;
    let s0 = 0, s1 = 0, grb = 0;
    for (let j = 0; j < 4; j++) {
      const e = this.bandas[j];
      e.paso(this.nb[0][j], this.nb[1][j], this.b[0][j], this.b[1][j], ind);
      s0 += e.y[0] * Math.exp(-MX_LN * e.gr[0]); s1 += e.y[1] * Math.exp(-MX_LN * e.gr[1]);
      if (e.gr[0] > grb) grb = e.gr[0];
    }
    /* y la etapa final, con su propio detector */
    const d2 = this.det2, d2e = d2.e; d2e[0] = s0; d2e[1] = s1; d2.pasoE(tp);
    const f = this.fin;
    /* Directo a `pasoE`: aquí V8 no insertaba el envoltorio. */
    const fe = f.e;
    /* y `mxDb` escrita a mano, que aquí tampoco se insertaba */
    const q0 = d2.d[0], q1 = d2.d[1];
    fe[0] = q0 > techo ? (q0 > 1e-12 ? 20 * Math.log10(q0) : -240) - tDb : 0; fe[1] = q1 > techo ? (q1 > 1e-12 ? 20 * Math.log10(q1) : -240) - tDb : 0;
    fe[2] = d2.y[0]; fe[3] = d2.y[1];
    f.pasoE(ind);
    this.y[0] = f.y[0] * Math.exp(-MX_LN * f.gr[0]);
    this.y[1] = f.y[1] * Math.exp(-MX_LN * f.gr[1]);
    this.gr = Math.max(grb, f.gr[0], f.gr[1]);
  }
}

class MaximProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = this.sr = sampleRate;
    this.p = { thr: 0, ceil: -1, modo: 1, car: 5, est: 1, tp: 1, apr: 0, obj: -14, enf: 0, indT: 0, indS: 0, clip: 0, up: 0 };
    const ini = o && o.processorOptions && o.processorOptions.p;
    if (ini) for (const k in ini) if (k in this.p) this.p[k] = +ini[k];
    this.mot = this.nuevoMotor(mxModo(this.p.modo));
    this.viejo = null; this.xf = 1; this.previo = 0;
    this.gIn = Math.pow(10, -this.p.thr / 20);
    this.cG = 1 - Math.exp(-1 / (0.005 * sr));
    // ÉNFASIS: envolventes rápida y lenta del nivel enlazado
    this.ef = 0; this.es = 0; this.ge = 1;
    this.cfA = Math.exp(-1 / (0.0005 * sr)); this.cfR = Math.exp(-1 / (0.020 * sr));
    this.csA = Math.exp(-1 / (0.015 * sr)); this.csR = Math.exp(-1 / (0.020 * sr));
    this.cGe = Math.exp(-1 / (0.001 * sr));
    // UPWARD
    this.eu = 0; this.gu = 1;
    /* La potencia, con UN polo de 80 ms: con ataque y caída distintos la
       media de un seno sale sesgada hacia sus crestas, y la pendiente deja de
       ser la que se dice. La dinámica la pone el suavizado de la ganancia. */
    this.cU = Math.exp(-1 / (0.080 * sr)); this.cGu = Math.exp(-1 / (0.100 * sr));
    // SOFT CLIP a ×4, y la línea que lo iguala cuando no está
    this.os = [new Sobre(4), new Sobre(4)]; this.osb = new Float64Array(4); this.ys = new Float64Array(2);
    this.ret = [new WpRetardo(SOBRE4_LAT), new WpRetardo(SOBRE4_LAT)];
    this.wc = this.p.clip > 0 ? 1 : 0;           // peso del camino con clip, fundido
    this.cW = 1 / (0.020 * sr);
    // MEDIDOR: filtro K a la salida, bloques de 100 ms, 30 bloques = 3 s
    this.kc = lufsCoefs(sr); this.kz = new Float64Array(8);
    this.nb = Math.max(1, Math.round(sr * 0.1)); this.nk = 0; this.acc = 0;
    this.bloques = new Float64Array(30); this.bthr = new Float64Array(30); this.ib = 0; this.lleno = 0; this.quieto = 0;
    this.ind = new Float64Array(2);
    this.vis = new Float64Array(6); this.nv = 0; this.vgr = 0; this.vin = 0; this.vout = 0; this.st = -Infinity;
    this.nT = 0; this.thrEn = -1; this.thrAnt = 0;   // (6t) el umbral aprendido, en la rejilla de 128 (ver process)
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t !== 'p') return;
      const k = m.k, v = +m.v;
      if (!(k in this.p)) return;
      const antes = this.p[k]; this.p[k] = v;
      if (k === 'thr') this.thrEn = -1;   // (6t) el de la página entra ya
      if (k === 'modo' && mxModo(v) !== mxModo(antes)) this.cambiaModo(mxModo(v));
      if (k === 'car' || k === 'est') { this.mot.tiempos(this.p.car, mxModo(this.p.est)); if (this.viejo) this.viejo.tiempos(this.p.car, mxModo(this.p.est)); }
      if (k === 'clip' && v > 0 && !(antes > 0) && this.wc === 0) { this.os[0].limpiar(); this.os[1].limpiar(); }
    };
  }
  nuevoMotor(m) { const x = new MxMotor(this.sr, m); x.tiempos(this.p.car, mxModo(this.p.est)); return x; }
  cambiaModo(m) {
    this.viejo = this.mot;
    this.mot = this.nuevoMotor(m);
    this.previo = Math.round(MX_PREVIO * this.sr); this.xf = 0;
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const n = out[0].length, p = this.p, sr = this.sr;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length ? (inp[1] || inp[0]) : null;
    /* (6t) EL UMBRAL APRENDIDO, EN LA REJILLA DE 128. APRENDER (`bloque()`,
       cada 100 ms) lo mueve a mitad de un bloque, y antes entraba al empezar
       el process() siguiente: con bloques de 64 entraba antes que con 128
       —lo que exporta— y lo exportado sonaba distinto mientras aprendía.
       Ahora entra en la muestra de la rejilla de 128 contada desde la
       primera (`nT`, `thrEn`): donde empezaría el bloque siguiente con 128.
       Hasta entonces, el de antes (`thrAnt`). Con 128, igual bit a bit. */
    let gObj = Math.pow(10, -(this.thrEn > this.nT ? this.thrAnt : p.thr) / 20);
    const techo = Math.pow(10, p.ceil / 20);
    const enf = Math.max(0, Math.min(100, p.enf)) / 100, up = Math.max(0, Math.min(100, p.up)) / 100;
    const clip = Math.max(0, Math.min(100, p.clip)) / 100, tp = p.tp > 0.5;
    this.ind[0] = Math.max(0, Math.min(100, p.indT)) / 100; this.ind[1] = Math.max(0, Math.min(100, p.indS)) / 100;
    const kneeC = 0.5 * techo, rodC = techo - kneeC;
    const upThr = mxDb(techo) - 12, upMax = 12 * up;
    const kc = this.kc, kz = this.kz;
    const oL = out[0], oR = out[1] || out[0];
    /* LA RED: un estado que no es finito se vacía, una vez por bloque. */
    if (!this.mot.sano()) this.mot = this.nuevoMotor(this.mot.modo);
    if (this.viejo && !this.viejo.sano()) this.viejo = null;
    if (!Number.isFinite(this.ef + this.es + this.ge + this.eu + this.gu + kz[0] + kz[1] + kz[2] + kz[3] + kz[4] + kz[5] + kz[6] + kz[7])) {
      this.ef = this.es = this.eu = 0; this.ge = this.gu = 1; kz.fill(0); this.os[0].limpiar(); this.os[1].limpiar();
    }
    for (let i = 0; i < n; i++) {
      if (this.nT === this.thrEn) { gObj = Math.pow(10, -p.thr / 20); this.thrEn = -1; }
      this.gIn += (gObj - this.gIn) * this.cG;
      let a = (iL ? iL[i] : 0) * this.gIn, b = (iR ? iR[i] : 0) * this.gIn;
      if (!(a === a)) a = 0; if (!(b === b)) b = 0;          // un NaN de fuera no entra en la memoria
      const nivel = Math.max(a < 0 ? -a : a, b < 0 ? -b : b);
      if (nivel > this.vin) this.vin = nivel;
      // ÉNFASIS de transitorios: la rápida contra la lenta
      if (enf > 0 || this.ge !== 1) {
        this.ef = nivel > this.ef ? nivel + (this.ef - nivel) * this.cfA : nivel + (this.ef - nivel) * this.cfR;
        this.es = nivel > this.es ? nivel + (this.es - nivel) * this.csA : nivel + (this.es - nivel) * this.csR;
        let g = 1;
        if (enf > 0 && this.es > 1e-6) { const r = this.ef / this.es; if (r > 1) g = Math.min(2.8, Math.pow(r, 1.5 * enf)); }
        this.ge = g + (this.ge - g) * this.cGe;
        if (enf === 0 && Math.abs(this.ge - 1) < 1e-6) this.ge = 1;
        a *= this.ge; b *= this.ge;
      }
      // UPWARD: lo flojo sube, hasta 12 dB, y nada por debajo de −60 dBFS
      if (up > 0 || this.gu !== 1) {
        const e2 = (a * a + b * b) * 0.5;
        this.eu = e2 + (this.eu - e2) * this.cU;
        let gdb = 0;
        if (up > 0) {
          const L = 10 * Math.log10(this.eu + 1e-20);
          if (L < upThr) gdb = Math.min(upMax, (upThr - L) * 0.5 * up);
          if (L < -60) gdb = 0; else if (L < -50) gdb *= (L + 60) / 10;
        }
        const g = Math.pow(10, gdb / 20);
        this.gu = g + (this.gu - g) * this.cGu;
        if (up === 0 && Math.abs(this.gu - 1) < 1e-6) this.gu = 1;
        a *= this.gu; b *= this.gu;
      }
      // SOFT CLIP: rodilla en la mitad del techo; por encima, tanh hacia el techo
      const dL = this.ret[0].process(a), dR = this.ret[1].process(b);
      const wObj = clip > 0 ? 1 : 0;
      if (this.wc !== wObj) this.wc = wObj > this.wc ? Math.min(1, this.wc + this.cW) : Math.max(0, this.wc - this.cW);
      let sL = dL, sR = dR;
      if (this.wc > 0) {
        const ys = this.ys;                 // antes `[0, 0]`, uno por muestra
        for (let c = 0; c < 2; c++) {
          const o = this.os[c], buf = this.osb;
          o.sube(c ? b : a, buf);
          for (let j = 0; j < 4; j++) {
            const x = buf[j], ax = x < 0 ? -x : x;
            if (ax > kneeC) { const y = kneeC + rodC * tanhR((ax - kneeC) / rodC); buf[j] = x + clip * ((x < 0 ? -y : y) - x); }
          }
          ys[c] = o.baja(buf);
        }
        const w = fundeS(this.wc);
        sL = dL + (ys[0] - dL) * w; sR = dR + (ys[1] - dR) * w;
      }
      // EL LIMITADOR
      const mot = this.mot;
      mot.paso(sL, sR, techo, tp, this.ind);
      let yL = mot.y[0], yR = mot.y[1], gr = mot.gr;
      if (this.viejo) {
        const v = this.viejo; v.paso(sL, sR, techo, tp, this.ind);
        if (this.previo > 0) { this.previo--; yL = v.y[0]; yR = v.y[1]; gr = v.gr; }
        else {
          this.xf = Math.min(1, this.xf + 1 / (MX_FUNDE * sr));
          const w = fundeS(this.xf);
          yL = v.y[0] + (yL - v.y[0]) * w; yR = v.y[1] + (yR - v.y[1]) * w; gr = Math.max(gr, v.gr);
          if (this.xf >= 1) this.viejo = null;
        }
      }
      // EL CONTRATO: nada pasa del techo
      if (yL > techo) yL = techo; else if (yL < -techo) yL = -techo;
      if (yR > techo) yR = techo; else if (yR < -techo) yR = -techo;
      oL[i] = yL; if (oR !== oL) oR[i] = yR;
      if (gr > this.vgr) this.vgr = gr;
      const ao = Math.max(yL < 0 ? -yL : yL, yR < 0 ? -yR : yR); if (ao > this.vout) this.vout = ao;
      // el medidor: filtro K por canal
      for (let c = 0; c < 2; c++) {
        const x = c ? yR : yL, o = c * 4;
        const y1 = kc[0] * x + kz[o]; kz[o] = kc[1] * x - kc[3] * y1 + kz[o + 1]; kz[o + 1] = kc[2] * x - kc[4] * y1;
        const y2 = kc[5] * y1 + kz[o + 2]; kz[o + 2] = kc[6] * y1 - kc[8] * y2 + kz[o + 3]; kz[o + 3] = kc[7] * y1 - kc[9] * y2;
        this.acc += y2 * y2;
      }
      this.nT++;
      if (++this.nk >= this.nb) {
        const t0 = p.thr; this.bloque();
        if (p.thr !== t0) { if (this.thrEn < 0) this.thrAnt = t0; this.thrEn = Math.ceil(this.nT / 128) * 128; }
      }
      if (++this.nv >= 1024) {
        this.nv = 0;
        const vs = this.vis;
        vs[0] = this.vgr; vs[1] = this.vin; vs[2] = this.vout; vs[3] = this.st; vs[4] = NaN; vs[5] = 0;
        this.port.postMessage(vs);
        this.vgr = 0; this.vin = 0; this.vout = 0;
      }
    }
    return true;
  }
  /* Cada 100 ms: la sonoridad a corto plazo, y APRENDER (ver el banner). */
  bloque() {
    const p = this.p;
    this.bloques[this.ib] = this.acc / this.nb; this.bthr[this.ib] = p.thr;
    this.ib = (this.ib + 1) % 30; if (this.lleno < 30) this.lleno++;
    this.acc = 0; this.nk = 0;
    let s = 0, sc = 0;
    for (let j = 0; j < this.lleno; j++) { s += this.bloques[j]; sc += this.bloques[j] * Math.pow(10, (this.bthr[j] - p.thr) / 10); }
    const st = this.st = this.lleno >= 30 ? -0.691 + 10 * Math.log10(s / this.lleno + 1e-20) : -Infinity;
    if (!(p.apr > 0.5)) { this.quieto = 0; return; }
    if (this.lleno < 10) return;
    const stc = -0.691 + 10 * Math.log10(sc / this.lleno + 1e-20);
    if (!(stc > -70)) return;
    let fin = 0;
    const err = p.obj - stc;
    /* Llegado, o sin poder llegar: con el umbral al fondo y aún por debajo
       del objetivo tampoco hay nada más que aprender. */
    const llegado = st > -70 && Math.abs(p.obj - st) < 0.5 && Math.abs(err) < 0.5;
    const tope = p.thr <= -30 && err > 0;
    if (llegado || tope) { if (++this.quieto >= 20) fin = 1; }
    else this.quieto = 0;
    const nuevo = Math.max(-30, Math.min(0, p.thr - Math.max(-1, Math.min(1, 0.3 * err))));
    const mueve = Math.abs(nuevo - p.thr) > 1e-4;
    if (mueve) p.thr = nuevo;
    if (fin) { p.apr = 0; this.quieto = 0; }
    if (mueve || fin) {
      const vs = this.vis; vs[0] = this.vgr; vs[1] = this.vin; vs[2] = this.vout; vs[3] = st; vs[4] = p.thr; vs[5] = fin;
      this.port.postMessage(vs);
    }
  }
}
registerProcessor('maxim-proc', MaximProcessor);

