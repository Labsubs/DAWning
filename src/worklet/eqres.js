/* ================================ EQRES ================================
   El supresor de resonancias. Dos motores bajo los mismos mandos:
   · ESPECTRAL (`ErEsp`): una STFT de N muestras —1024, 2048 o 4096 a 44,1 y
     48 kHz; el doble por encima de 64 kHz—, salto N/4 y raíz de Hann
     periódica para analizar y para sintetizar, que suman exacto. Los dos
     canales —L y R, o el medio y los lados— van en UNA FFT compleja, como en
     EQLin. El espectro se lleva a la rejilla de 1/48 de octava de
     `ER_G` puntos y allí se decide todo; la reducción vuelve a los bins
     interpolada. Latencia: N muestras, las que declara la ficha (`erLat`).
   · CERO LATENCIA (`ErBanco`): 32 campanas en cascada por canal, repartidas
     en octavas entre DESDE y HASTA, cada una con su pasabanda que la escucha.
     Viene de `superduper-soothe` (MIT, ver los créditos) con tres cambios: un
     detector por canal en vez de dos iguales, las campanas rehechas cada 32
     muestras y no en cada una, y la misma ley y la misma curva de
     sensibilidad que el motor espectral. El reparto de la clave por la
     cascada (`erBancoEscalas`) es el suyo.
   QUÉ ES UNA RESONANCIA, en los dos: lo que sobresale de su REFERENCIA —la
   media en dB de lo de alrededor sin contar el centro (LOCAL) o una recta de
   ruido rosa a la altura media del rango (CURVA)— más el UMBRAL, menos lo que
   diga la curva de sensibilidad, por el ratio del MODO y hasta la
   PROFUNDIDAD. En el espectral la reducción se ensancha lo que mide la
   resonancia y se suaviza en octavas antes de seguir al ATAQUE y a la
   LIBERACIÓN: un bin suelto con otra ganancia que sus vecinos es de donde sale
   el burbujeo de estos aparatos.
   SIN NADA QUE QUITAR, LA SALIDA ES LA ENTRADA, muestra a muestra: el
   espectral, retrasada N y leída de su anillo; el banco, sin pasar por ningún
   filtro. Con la PROFUNDIDAD a 0 —la de fábrica—, siempre.
   CAMBIAR DE MOTOR, de RESOLUCIÓN o de ESTÉREO prepara el nuevo en la otra
   ranura de su clase, lo corre sin oírse hasta que tiene salida y funde en S
   en 20 ms; lo que se pida mientras, espera y entra lo último.
   Nada se aloja en `process()`.
   ===================================================================== */
const ER_XF = 0.02, ER_DORMIR = 2;
/* Lo que se mide se suaviza en el tiempo ER_MIDE segundos: las tramas se
   solapan tres cuartos, y con menos el ruido sigue pareciendo resonancias. */
const ER_MIDE = 0.06;

/* La reducción de una tira de puntos —la rejilla del espectral, las bandas del
   banco— con lo de cada trama ya calculado en `c`. `L` son los niveles en dB,
   `ref` la referencia, `f` la frecuencia de cada punto y `o` lo que sale. */
/* `erMascara`, `erSens` y `erRed` van COPIADAS aquí dentro, con las mismas
   cuentas en el mismo orden (29-nov-2026): llamadas desde el bucle, V8 no las
   insertaba en línea y cada número que entraba o salía se guardaba en el
   montón, siete por punto cada 32 muestras. Las de fuera siguen siendo las
   que usa la página. Si se da `mk`, ahí queda la máscara de cada punto. */
function erReducir(c, L, ref, f, n, o, LK, mk) {
  const fmin = c.fmin, fmax = c.fmax, sb = c.sb, ns = sb[0], K = ER_RODILLA;
  for (let j = 0; j < n; j++) {
    const fj = f[j];
    let m = 1;
    if (fj < fmin) { const d = Math.log2(fmin / fj) / (1 / 6); m = d >= 1 ? 0 : 1 - d; }
    else if (fj > fmax) { const d = Math.log2(fj / fmax) / (1 / 6); m = d >= 1 ? 0 : 1 - d; }
    if (mk) mk[j] = m;
    if (m > 0 && c.solo && (fj < c.sl[0] || fj >= c.sl[1])) m = 0;
    let r = 0;
    if (m > 0) {
      if (c.prof > 0) {
        let s;
        if (fj <= sb[1]) s = sb[2];
        else if (fj >= sb[1 + (ns - 1) * 3]) s = sb[2 + (ns - 1) * 3];
        else {
          s = sb[2 + (ns - 1) * 3];
          for (let q = 1; q < ns; q++) {
            const f1 = sb[1 + q * 3];
            if (fj <= f1) {
              const f0 = sb[1 + (q - 1) * 3], g0 = sb[2 + (q - 1) * 3], g1 = sb[2 + q * 3];
              const t = f1 > f0 ? Math.log(fj / f0) / Math.log(f1 / f0) : 0;
              s = g0 + (g1 - g0) * t; break;
            }
          }
        }
        const e = L[j] - ref[j] - c.umb + s;
        const ee = e <= -K / 2 ? 0 : e >= K / 2 ? e : (e + K / 2) * (e + K / 2) / (2 * K);
        r = Math.min(c.prof, c.ratio * ee);
      }
      if (LK && c.kd > 0) r += c.kd * Math.max(0, Math.min(1, (LK[j] - ER_CLAVE_SUELO) / c.kr));
      r = Math.min(ER_TECHO, r * m);
    }
    o[j] = r;
  }
}

/* -------------------------------------------------------------------------
   EL MOTOR ESPECTRAL
   ------------------------------------------------------------------------- */
class ErEsp {
  constructor(Nmax) {
    const H = (Nmax >> 1) + 1, G = ER_G, F = n => new Float64Array(n);
    this.Nmax = Nmax;
    /* La FFT de la casa mide lo largo que es el array que se le da: uno por
       tamaño, hechos aquí para no alojar nada al cambiar de RESOLUCIÓN. */
    this.reT = {}; this.imT = {};
    for (let N = Nmax >> 2; N <= Nmax; N <<= 1) { this.reT[N] = F(N); this.imT[N] = F(N); }
    this.re = this.reT[Nmax]; this.im = this.imT[Nmax]; this.w = F(Nmax);
    this.ia = F(Nmax); this.ib = F(Nmax); this.dl = F(Nmax); this.dr = F(Nmax); this.ik = F(Nmax);
    this.aa = F(Nmax); this.ab = F(Nmax);
    this.Ar = F(H); this.Ai = F(H); this.Br = F(H); this.Bi = F(H);
    this.PA = F(H); this.PB = F(H); this.PK = F(H); this.GA = F(H); this.GB = F(H); this.bu = F(H);
    this.gk0 = new Int32Array(G); this.gk1 = new Int32Array(G); this.gfr = F(G); this.rmin = new Int32Array(G);
    this.fg = F(G); this.mA = F(G); this.mB = F(G); this.mK = F(G);
    this.LA = F(G); this.LB = F(G); this.LK = F(G); this.S = F(G + 1); this.ref = F(G);
    this.tA = F(G); this.tB = F(G); this.d = F(G); this.sA = F(G); this.sB = F(G);
    this.ker = F(2 * 3 * ER_PO + 3);
    for (let j = 0; j < G; j++) this.fg[j] = ER_F0 * Math.pow(2, j / ER_PO);
    this.vis = new Float32Array(4 + 3 * ER_VIS); this.vu = F(ER_VIS);
    for (let i = 0; i < ER_VIS; i++) this.vu[i] = Math.min(ER_G - 1, ER_PO * Math.log2(1000) * i / (ER_VIS - 1));
    this.N = 0; this.est = 0; this.lat = 0;
  }
  /* El tamaño y el estéreo: rehace la ventana y los dos repartos —de los bins a
     la rejilla y de la rejilla a los bins—. Fuera de `process()`, o al cambiar
     de motor, nunca en cada bloque. */
  config(N, est, sr) {
    const G = ER_G, H = (N >> 1) + 1, df = sr / N;
    this.N = N; this.hop = N >> 2; this.H = H; this.est = est; this.lat = N; this.sr = sr;
    this.re = this.reT[N]; this.im = this.imT[N];
    for (let i = 0; i < N; i++) this.w[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    /* La suma de los cuatro solapes de w·w es 2: se divide a la salida. */
    this.nrm = 0.5;
    this.kP = 8 / (N * N);
    for (let j = 0; j < G; j++) {
      const lo = this.fg[j] * Math.pow(2, -0.5 / ER_PO), hi = this.fg[j] * Math.pow(2, 0.5 / ER_PO);
      const k0 = Math.max(1, Math.ceil(lo / df)), k1 = Math.min(H - 1, Math.floor(hi / df));
      if (k1 >= k0) { this.gk0[j] = k0; this.gk1[j] = k1; this.gfr[j] = -1; }
      else {
        const kf = Math.min(H - 1.000001, this.fg[j] / df);
        this.gk0[j] = Math.floor(kf); this.gk1[j] = this.gk0[j] + 1; this.gfr[j] = kf - this.gk0[j];
      }
    }
    /* Lo que ocupa un seno en la FFT —el lóbulo de la ventana y el alisado: unos
       dos bins y medio a cada lado—, en puntos de la rejilla. En los graves es
       más que la NITIDEZ, y una resonancia tiene que caber en lo que no cuenta
       para su referencia: si no, se la come. */
    for (let j = 0; j < G; j++) this.rmin[j] = Math.ceil(ER_PO * Math.log2(1 + 2.5 * df / this.fg[j]));
    for (let k = 0; k < H; k++) this.bu[k] = k ? Math.max(0, Math.min(G - 1, ER_PO * Math.log2(k * df / ER_F0))) : 0;
    this.reset();
  }
  reset() {
    const N = this.N;
    this.ia.fill(0, 0, N); this.ib.fill(0, 0, N); this.dl.fill(0, 0, N); this.dr.fill(0, 0, N); this.ik.fill(0, 0, N);
    this.aa.fill(0, 0, N); this.ab.fill(0, 0, N);
    this.sA.fill(0); this.sB.fill(0); this.mA.fill(0); this.mB.fill(0); this.mK.fill(0);
    this.ip = 0; this.op = 0; this.cnt = 0; this.ids = 4; this.seco = true; this.sinVis = 0;
    this.redMax = 0;
  }
  /* Una muestra: `l`, `r` y la clave `k` entran; sale `yl`, `yr`. */
  paso(l, r, k, c, port) {
    const N = this.N, ip = this.ip, op = this.op;
    const vl = this.dl[ip], vr = this.dr[ip];
    this.dl[ip] = l; this.dr[ip] = r;
    if (this.est) { this.ia[ip] = (l + r) * 0.5; this.ib[ip] = (l - r) * 0.5; }
    else { this.ia[ip] = l; this.ib[ip] = r; }
    this.ik[ip] = k;
    this.ip = ip + 1 === N ? 0 : ip + 1;
    let ya = this.aa[op] * this.nrm, yb = this.ab[op] * this.nrm;
    this.aa[op] = 0; this.ab[op] = 0;
    this.op = op + 1 === N ? 0 : op + 1;
    if (this.seco) { this.yl = vl; this.yr = vr; }
    else if (this.est) { this.yl = ya + yb; this.yr = ya - yb; }
    else { this.yl = ya; this.yr = yb; }
    if (++this.cnt >= this.hop) { this.cnt = 0; this.trama(c, port); }
  }
  /* Una trama: analizar, decidir y sumar lo que sale. */
  trama(c, port) {
    const N = this.N, H = this.H, G = ER_G, re = this.re, im = this.im, w = this.w, ip = this.ip;
    for (let n = 0, j = ip; n < N; n++) {
      re[n] = this.ia[j] * w[n]; im[n] = this.ib[j] * w[n];
      if (++j === N) j = 0;
    }
    fft(re, im, false);
    const Ar = this.Ar, Ai = this.Ai, Br = this.Br, Bi = this.Bi, PA = this.PA, PB = this.PB;
    for (let k = 0; k < H; k++) {
      const k2 = k ? N - k : 0;
      const zr = re[k], zi = im[k], cr = re[k2], ci = -im[k2];
      Ar[k] = (zr + cr) * 0.5; Ai[k] = (zi + ci) * 0.5;
      Br[k] = (zi - ci) * 0.5; Bi[k] = (cr - zr) * 0.5;
      PA[k] = Ar[k] * Ar[k] + Ai[k] * Ai[k]; PB[k] = Br[k] * Br[k] + Bi[k] * Bi[k];
    }
    this.alisar(PA); this.alisar(PB);
    /* La clave, en su FFT: sólo si hay clave y cuenta. */
    const conK = c.kd > 0 && c.hayK;
    if (conK) {
      for (let n = 0, j = ip; n < N; n++) { re[n] = this.ik[j] * w[n]; im[n] = 0; if (++j === N) j = 0; }
      fft(re, im, false);
      for (let k = 0; k < H; k++) this.PK[k] = re[k] * re[k] + im[k] * im[k];
      this.alisar(this.PK);
    }
    this.rejilla(PA, this.mA, this.LA); this.rejilla(PB, this.mB, this.LB);
    if (conK) this.rejilla(this.PK, this.mK, this.LK);
    /* El ENLACE: la detección de cada canal se acerca a la de los dos juntos. */
    const LA = this.LA, LB = this.LB, enl = c.enl;
    if (enl > 0) for (let j = 0; j < G; j++) {
      const lc = 10 * Math.log10((this.mA[j] + this.mB[j]) * 0.5 + 1e-30);
      LA[j] += (lc - LA[j]) * enl; LB[j] += (lc - LB[j]) * enl;
    }
    this.reducir(c, LA, this.tA, conK); this.reducir(c, LB, this.tB, conK);
    /* El tiempo: ataque y liberación sobre la reducción en dB. */
    const aA = this.aAtk, aR = this.aLib, sA = this.sA, sB = this.sB, tA = this.tA, tB = this.tB;
    let mx = 0;
    for (let j = 0; j < G; j++) {
      let s = sA[j], t = tA[j]; s += (t - s) * (t > s ? aA : aR); if (t === 0 && s < 1e-4) s = 0; sA[j] = s;
      let u = sB[j], v = tB[j]; u += (v - u) * (v > u ? aA : aR); if (v === 0 && u < 1e-4) u = 0; sB[j] = u;
      if (s > mx) mx = s; if (u > mx) mx = u;
    }
    this.redMax = mx;
    /* A los bins, con el EQUILIBRIO, la MEZCLA y ESCUCHAR. */
    const GA = this.GA, GB = this.GB, eA = c.eqA, eB = c.eqB, mix = c.mix, delta = c.delta;
    let todoUno = !delta;
    for (let k = 0; k < H; k++) {
      const u = this.bu[k], j = Math.min(G - 2, Math.floor(u)), fr = u - j;
      const ra = (sA[j] + (sA[j + 1] - sA[j]) * fr) * eA, rb = (sB[j] + (sB[j + 1] - sB[j]) * fr) * eB;
      const ga = ra > 0 ? Math.pow(10, -ra / 20) : 1, gb = rb > 0 ? Math.pow(10, -rb / 20) : 1;
      let xa, xb;
      if (delta) { xa = 1 - ga; xb = 1 - gb; }
      else { xa = 1 - mix + mix * ga; xb = 1 - mix + mix * gb; if (xa !== 1 || xb !== 1) todoUno = false; }
      GA[k] = xa; GB[k] = xb;
    }
    const aa = this.aa, ab = this.ab;
    let p = this.op;
    if (todoUno) {
      /* Nada que cambiar: lo que se suma es la entrada por las dos ventanas, sin
         la FFT de vuelta. Es la misma cuenta salvo el redondeo. */
      for (let n = 0, j = ip; n < N; n++) {
        const ww = w[n] * w[n];
        aa[p] += this.ia[j] * ww; ab[p] += this.ib[j] * ww;
        if (++j === N) j = 0; if (++p === N) p = 0;
      }
      if (this.ids < 4) this.ids++;
    } else {
      for (let k = 0; k < H; k++) {
        const ga = GA[k], gb = GB[k], k2 = k ? N - k : 0;
        const ar = ga * Ar[k], ai = ga * Ai[k], br = gb * Br[k], bi = gb * Bi[k];
        if (k2 !== k) { re[k2] = ar + bi; im[k2] = br - ai; }
        re[k] = ar - bi; im[k] = ai + br;
      }
      fft(re, im, true);
      for (let n = 0; n < N; n++) {
        aa[p] += re[n] * w[n]; ab[p] += im[n] * w[n];
        if (++p === N) p = 0;
      }
      this.ids = 0;
    }
    /* La salida del anillo vale mientras las cuatro tramas que se solapan en lo
       que sale ahora no hayan cambiado nada. */
    this.seco = this.ids >= 4;
    this.sinVis += this.hop;
    if (port && this.sinVis >= 2048) { this.sinVis = 0; this.visor(port); }
  }
  /* Lo que se mide, alisado en frecuencia con sus dos bins vecinos (¼ ½ ¼):
     la potencia de un bin de ruido varía como una exponencial —de una trama a
     otra y de un bin al de al lado—, y un pico de un solo bin no es una
     resonancia: la de un seno ocupa tres con esta ventana. */
  alisar(P) {
    const H = this.H;
    let a = P[0], b = P[1];
    P[0] = (a + b) * 0.5;
    for (let k = 1; k < H - 1; k++) { const c = P[k + 1]; P[k] = 0.25 * a + 0.5 * b + 0.25 * c; a = b; b = c; }
    P[H - 1] = (a + b) * 0.5;
  }
  /* De los bins a la rejilla: la media de los bins de cada punto o, donde un
     punto cae entre dos bins, la recta entre ellos; con un suavizado corto en
     el tiempo, porque un bin de ruido varía ±5 dB de una trama a otra y eso
     no es una resonancia. */
  rejilla(P, m, L) {
    const G = ER_G, ap = this.ap, kP = this.kP, gk0 = this.gk0, gk1 = this.gk1, gfr = this.gfr;
    for (let j = 0; j < G; j++) {
      const k0 = gk0[j], k1 = gk1[j], fr = gfr[j];
      let v;
      if (fr < 0) { v = 0; for (let k = k0; k <= k1; k++) v += P[k]; v /= (k1 - k0 + 1); }
      else v = P[k0] + (P[k1] - P[k0]) * fr;
      m[j] += (v * kP - m[j]) * ap;
      L[j] = 10 * Math.log10(m[j] + 1e-30);
    }
  }
  /* La reducción de un canal en la rejilla: la referencia, la ley, y su forma
     en octavas —ensanchada lo que mide una resonancia y suavizada—. */
  reducir(c, L, o, conK) {
    const G = ER_G, S = this.S, ref = this.ref, rmin = this.rmin;
    if (c.curva) {
      /* Una recta de ruido rosa —tres decibelios menos por octava, en lo que se
         mide por hercio— a la altura media de lo que hay entre DESDE y HASTA. */
      let s = 0, n = 0;
      for (let j = 0; j < G; j++) {
        const f = this.fg[j]; if (f < c.fmin || f > c.fmax) continue;
        s += L[j] + 3 * Math.log2(f / 1000); n++;
      }
      const C = n ? s / n : 0;
      for (let j = 0; j < G; j++) ref[j] = C - 3 * Math.log2(this.fg[j] / 1000);
    } else {
      /* La media de alrededor en POTENCIA y no en dB: la media en dB de algo
         que varía como el ruido sale un par de decibelios por debajo de su
         potencia, y todo el ruido parecería sobresalir de ella. */
      S[0] = 0; for (let j = 0; j < G; j++) S[j + 1] = S[j] + Math.pow(10, L[j] / 10);
      for (let j = 0; j < G; j++) {
        /* La referencia, simétrica: cerca de un extremo de la rejilla se
           encoge lo que haga falta. Con todo el anillo de un lado, la pendiente
           del espectro sola haría sobresalir el centro —los graves del ruido
           rosa parecían resonancias—; y si no queda anillo, no hay referencia
           y no se corta. */
        const rp = Math.max(c.rp, rmin[j]), Rp = Math.min(Math.max(c.Rp, rp * 3), j, G - 1 - j);
        if (Rp <= rp) { ref[j] = 1e9; continue; }
        const a0 = j - Rp, a1 = j + Rp, b0 = j - rp, b1 = j + rp, n = 2 * (Rp - rp);
        ref[j] = 10 * Math.log10(Math.max(1e-30, ((S[a1 + 1] - S[a0]) - (S[b1 + 1] - S[b0])) / n));
      }
    }
    const t = this.d;
    erReducir(c, L, ref, this.fg, G, t, conK ? this.LK : null);
    /* Ensanchar: el máximo de ±rp puntos; y suavizar con una campana de σ = rp/2. */
    for (let j = 0; j < G; j++) {
      let m = 0;
      const rp = Math.max(c.rp, rmin[j]), a = Math.max(0, j - rp), b = Math.min(G - 1, j + rp);
      for (let i = a; i <= b; i++) if (t[i] > m) m = t[i];
      o[j] = m;
    }
    const sg = Math.max(0.75, c.rp / 2), R2 = Math.ceil(3 * sg), ker = this.ker;
    let sk = 0;
    for (let i = -R2; i <= R2; i++) { const v = Math.exp(-i * i / (2 * sg * sg)); ker[i + R2] = v; sk += v; }
    for (let j = 0; j < G; j++) {
      let s = 0, sw = 0;
      for (let i = -R2; i <= R2; i++) { const q = j + i; if (q < 0 || q >= G) continue; s += o[q] * ker[i + R2]; sw += ker[i + R2]; }
      t[j] = s / sw;
    }
    for (let j = 0; j < G; j++) o[j] = t[j] > 1e-9 ? t[j] : 0;
  }
  /* Lo que ve el visor: el espectro de los dos canales juntos y la reducción
     de cada uno, en `ER_VIS` puntos de 20 Hz a 20 kHz. */
  visor(port) {
    const v = this.vis, G = ER_G;
    v[0] = 0; v[1] = this.N; v[2] = 0; v[3] = this.redMax;
    for (let i = 0; i < ER_VIS; i++) {
      const u = this.vu[i], j = Math.min(G - 2, Math.floor(u)), fr = u - j;
      const m = (this.mA[j] + this.mB[j]) * 0.5, m1 = (this.mA[j + 1] + this.mB[j + 1]) * 0.5;
      v[4 + i] = 10 * Math.log10(m + (m1 - m) * fr + 1e-30);
      v[4 + ER_VIS + i] = this.sA[j] + (this.sA[j + 1] - this.sA[j]) * fr;
      v[4 + 2 * ER_VIS + i] = this.sB[j] + (this.sB[j + 1] - this.sB[j]) * fr;
    }
    port.postMessage(v);
  }
}

/* -------------------------------------------------------------------------
   EL BANCO DE CERO LATENCIA
   ------------------------------------------------------------------------- */
/* La magnitud, en dB, de un biquad normalizado en la frecuencia angular `w`. */
function erBqDb(b0, b1, b2, a1, a2, w) {
  const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
  return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di) + 1e-300);
}
class ErBanco {
  constructor() {
    const B = ER_BANDAS, F = n => new Float64Array(n);
    this.fc = F(B); this.bb = F(B); this.ba1 = F(B); this.ba2 = F(B);           // los pasabanda
    this.cw = F(B); this.al = F(B);                                             // las campanas
    this.p0 = F(B * 2); this.p1 = F(B * 2); this.p2 = F(B * 2); this.q1 = F(B * 2); this.q2 = F(B * 2);
    /* Cada pasabanda son dos secciones iguales en cascada: con una sola, un
       seno se oye todavía a −11 dB dos bandas más allá y se mete en la
       referencia de su propia banda; con dos, a −22. */
    this.zA = F(B * 4); this.zB = F(B * 4); this.zK = F(B * 4);
    this.eA = F(B); this.eB = F(B); this.eK = F(B);
    this.s1 = F(B * 2); this.s2 = F(B * 2);                                     // la cascada, A y B
    this.cut = F(B * 2); this.puesto = F(B * 2);
    this.LA = F(B); this.LB = F(B); this.LK = F(B); this.ref = F(B); this.tA = F(B); this.tB = F(B);
    this.ks = F(B); this.mat = F(B * B); this.vec = F(B); this.fila = F(B); this.mk = F(B);
    this.vis = new Float32Array(4 + 3 * ER_VIS);
    this.kOk = false; this.kA = 0; this.kB = 0; this.kC = 0; this.est = 0; this.lat = 0;
  }
  config(est, sr) { this.est = est; this.sr = sr; this.kOk = false; this.reset(); }
  reset() {
    [this.zA, this.zB, this.zK, this.eA, this.eB, this.eK,
      this.s1, this.s2, this.cut, this.puesto].forEach(a => a.fill(0));
    this.puesto.fill(-1);
    this.ctl = 0; this.cero = true; this.sinVis = 0; this.redMax = 0;
  }
  /* Las bandas: DESDE, HASTA y la NITIDEZ. Sólo cuando cambian. */
  bandas(c) {
    /* Lo de antes era una clave de texto, `fmin|fmax|q`, hecha en cada
       llamada: se compara número a número (NaN con NaN cuenta como igual, como
       en el texto). */
    const B = ER_BANDAS, sr = this.sr, a = c.fmin, b = c.fmax, q = c.q;
    if (this.kOk && (a === this.kA || (a !== a && this.kA !== this.kA)) && (b === this.kB || (b !== b && this.kB !== this.kB))
      && (q === this.kC || (q !== q && this.kC !== this.kC))) return;
    this.kOk = true; this.kA = a; this.kB = b; this.kC = q;
    const lo = Math.min(c.fmin, c.fmax * 0.99), hi = Math.min(c.fmax, sr * 0.45);
    /* La Q de cada sección del pasabanda, algo más alta que la de la campana:
       las dos en cascada dejan un seno a −22 dB dos bandas más allá, y uno que
       cae justo entre dos bandas, a −4,5 dB en las dos. */
    const qb = c.q * 1.2;
    for (let b = 0; b < B; b++) {
      const f = Math.min(sr * 0.45, lo * Math.pow(hi / lo, b / (B - 1)));
      this.fc[b] = f;
      const w0 = 2 * Math.PI * f / sr, cs = Math.cos(w0), al = Math.sin(w0) / (2 * qb), a0 = 1 + al;
      this.bb[b] = al / a0; this.ba1[b] = -2 * cs / a0; this.ba2[b] = (1 - al) / a0;
      this.cw[b] = cs; this.al[b] = Math.sin(w0) / (2 * c.q);
    }
    this.puesto.fill(1e9);
    this.escalas(c.q);
  }
  /* El reparto de la clave por la cascada, el de superduper-soothe: con todas
     las bandas cortando D por la clave, las campanas se pisan y en cada centro
     se mediría más de D. Se resuelve leak · s = 1 para que se mida D. */
  escalas(q) {
    const B = ER_BANDAS, sr = this.sr, M = this.mat, v = this.vec;
    for (let b = 0; b < B; b++) {
      const w0 = 2 * Math.PI * this.fc[b] / sr, cs = Math.cos(w0), al = Math.sin(w0) / (2 * q), A = Math.pow(10, -1 / 40), a0 = 1 + al / A;
      const b0 = (1 + al * A) / a0, b1 = -2 * cs / a0, b2 = (1 - al * A) / a0, a1 = -2 * cs / a0, a2 = (1 - al / A) / a0;
      for (let k = 0; k < B; k++) M[k * B + b] = -erBqDb(b0, b1, b2, a1, a2, 2 * Math.PI * this.fc[k] / sr);
    }
    for (let k = 0; k < B; k++) { let s = 0; for (let b = 0; b < B; b++) s += M[k * B + b]; this.fila[k] = Math.max(1, s); v[k] = 1; }
    let bien = true;
    for (let col = 0; col < B && bien; col++) {
      let pv = col;
      for (let i = col + 1; i < B; i++) if (Math.abs(M[i * B + col]) > Math.abs(M[pv * B + col])) pv = i;
      if (Math.abs(M[pv * B + col]) < 1e-9) { bien = false; break; }
      if (pv !== col) { for (let j = 0; j < B; j++) { const t = M[col * B + j]; M[col * B + j] = M[pv * B + j]; M[pv * B + j] = t; } const t = v[col]; v[col] = v[pv]; v[pv] = t; }
      for (let i = col + 1; i < B; i++) {
        const f = M[i * B + col] / M[col * B + col];
        if (f) { for (let j = col; j < B; j++) M[i * B + j] -= f * M[col * B + j]; v[i] -= f * v[col]; }
      }
    }
    if (bien) for (let col = B - 1; col >= 0; col--) {
      let s = v[col]; for (let j = col + 1; j < B; j++) s -= M[col * B + j] * v[j];
      v[col] = s / M[col * B + col];
    }
    for (let b = 0; b < B; b++) this.ks[b] = bien && v[b] > 0 && v[b] === v[b] ? v[b] : 1 / this.fila[b];
  }
  paso(l, r, k, c, port) {
    const B = ER_BANDAS;
    let a = l, b2 = r;
    if (this.est) { a = (l + r) * 0.5; b2 = (l - r) * 0.5; }
    const bb = this.bb, a1 = this.ba1, a2 = this.ba2, eA = this.eA, eB = this.eB, dA = c.dAtk, dR = c.dLib;
    /* Escuchar: un pasabanda de cuarto orden por banda y canal, en TDF-II, y
       su potencia. */
    const zA = this.zA, zB = this.zB;
    for (let i = 0; i < B; i++) {
      const g = bb[i], p1 = a1[i], p2 = a2[i], z = i * 4;
      let y = g * a + zA[z]; zA[z] = -p1 * y + zA[z + 1]; zA[z + 1] = -g * a - p2 * y;
      let x2 = y; y = g * x2 + zA[z + 2]; zA[z + 2] = -p1 * y + zA[z + 3]; zA[z + 3] = -g * x2 - p2 * y;
      let q = y * y; eA[i] += (q - eA[i]) * (q > eA[i] ? dA : dR);
      y = g * b2 + zB[z]; zB[z] = -p1 * y + zB[z + 1]; zB[z + 1] = -g * b2 - p2 * y;
      x2 = y; y = g * x2 + zB[z + 2]; zB[z + 2] = -p1 * y + zB[z + 3]; zB[z + 3] = -g * x2 - p2 * y;
      q = y * y; eB[i] += (q - eB[i]) * (q > eB[i] ? dA : dR);
    }
    if (c.kd > 0 && c.hayK) {
      const zK = this.zK;
      for (let i = 0; i < B; i++) {
        const g = bb[i], p1 = a1[i], p2 = a2[i], z = i * 4;
        let y = g * k + zK[z]; zK[z] = -p1 * y + zK[z + 1]; zK[z + 1] = -g * k - p2 * y;
        const x2 = y; y = g * x2 + zK[z + 2]; zK[z + 2] = -p1 * y + zK[z + 3]; zK[z + 3] = -g * x2 - p2 * y;
        const q = y * y; this.eK[i] += (q - this.eK[i]) * (q > this.eK[i] ? dA : dR);
      }
    }
    if (++this.ctl >= 32) { this.ctl = 0; this.control(c, port); }
    /* Sin nada que cortar, la entrada tal cual, también en M/S. */
    if (this.cero) {
      if (c.delta) { this.yl = 0; this.yr = 0; } else { this.yl = l; this.yr = r; }
      return;
    }
    /* La cascada, sólo de las campanas que cortan. */
    let ya = a, yb = b2;
    {
      const p0 = this.p0, p1 = this.p1, p2 = this.p2, q1 = this.q1, q2 = this.q2, s1 = this.s1, s2 = this.s2, cut = this.cut;
      for (let i = 0; i < B; i++) {
        if (cut[i] > 0) { const y = p0[i] * ya + s1[i]; s1[i] = p1[i] * ya - q1[i] * y + s2[i]; s2[i] = p2[i] * ya - q2[i] * y; ya = y; }
        const j = i + B;
        if (cut[j] > 0) { const y = p0[j] * yb + s1[j]; s1[j] = p1[j] * yb - q1[j] * y + s2[j]; s2[j] = p2[j] * yb - q2[j] * y; yb = y; }
      }
    }
    if (c.delta) { ya = a - ya; yb = b2 - yb; }
    else if (c.mix !== 1) { ya = a + (ya - a) * c.mix; yb = b2 + (yb - b2) * c.mix; }
    if (this.est) { this.yl = ya + yb; this.yr = ya - yb; } else { this.yl = ya; this.yr = yb; }
  }
  /* Cada 32 muestras: niveles, referencia, ley, tiempo y campanas. */
  control(c, port) {
    const B = ER_BANDAS;
    this.bandas(c);
    const LA = this.LA, LB = this.LB, enl = c.enl;
    for (let i = 0; i < B; i++) {
      LA[i] = 10 * Math.log10(this.eA[i] * 2 + 1e-30); LB[i] = 10 * Math.log10(this.eB[i] * 2 + 1e-30);
      if (enl > 0) { const lc = 10 * Math.log10(this.eA[i] + this.eB[i] + 1e-30); LA[i] += (lc - LA[i]) * enl; LB[i] += (lc - LB[i]) * enl; }
    }
    const conK = c.kd > 0 && c.hayK;
    if (conK) for (let i = 0; i < B; i++) this.LK[i] = 10 * Math.log10(this.eK[i] * 2 + 1e-30);
    this.uno(c, LA, this.tA, conK); this.uno(c, LB, this.tB, conK);
    const aA = c.bAtk, aR = c.bLib, cut = this.cut;
    let cero = true, mx = 0;
    for (let h = 0; h < 2; h++) {
      const t = h ? this.tB : this.tA, e = h ? c.eqB : c.eqA;
      for (let i = 0; i < B; i++) {
        const j = i + h * B, tt = t[i] * e;
        let s = cut[j]; s += (tt - s) * (tt > s ? aA : aR); if (tt === 0 && s < 1e-4) s = 0;
        cut[j] = s; if (s > 0) cero = false; if (s > mx) mx = s;
        if (s === 0) { this.s1[j] = 0; this.s2[j] = 0; this.puesto[j] = -1; continue; }
        if (this.puesto[j] >= 0 && Math.abs(s - this.puesto[j]) < 1e-3) continue;
        this.puesto[j] = s;
        const A = Math.pow(10, -s / 40), al = this.al[i], cs = this.cw[i], a0 = 1 + al / A;
        this.p0[j] = (1 + al * A) / a0; this.p1[j] = -2 * cs / a0; this.p2[j] = (1 - al * A) / a0;
        this.q1[j] = -2 * cs / a0; this.q2[j] = (1 - al / A) / a0;
      }
    }
    this.cero = cero; this.redMax = mx;
    this.sinVis += 32;
    if (port && this.sinVis >= 2048) { this.sinVis = 0; this.visor(port); }
  }
  uno(c, L, o, conK) {
    const B = ER_BANDAS, W = c.w, ref = this.ref;
    if (c.curva) {
      let s = 0; for (let i = 0; i < B; i++) s += L[i] + 3 * Math.log2(this.fc[i] / 1000);
      const C = s / B; for (let i = 0; i < B; i++) ref[i] = C - 3 * Math.log2(this.fc[i] / 1000);
    } else for (let i = 0; i < B; i++) {
      /* Los vecinos de al lado no cuentan: un seno entre dos bandas enciende
         las dos, y con ellas en la referencia no sobresaldría de nada. La
         media, en potencia, como en el espectral. */
      let s = 0, n = 0;
      for (let d = 2; d <= W + 1; d++) {
        if (i - d >= 0) { s += Math.pow(10, L[i - d] / 10); n++; }
        if (i + d < B) { s += Math.pow(10, L[i + d] / 10); n++; }
      }
      ref[i] = n ? 10 * Math.log10(s / n + 1e-30) : L[i];
    }
    erReducir(c, L, ref, this.fc, B, o, conK ? this.LK : null, this.mk);
    if (conK && c.kd > 0) for (let i = 0; i < B; i++) {
      /* La parte de la clave, repartida por la cascada. */
      const kk = c.kd * Math.max(0, Math.min(1, (this.LK[i] - ER_CLAVE_SUELO) / c.kr)) * this.mk[i];
      o[i] = Math.min(ER_TECHO, o[i] - kk + kk * this.ks[i]);
    }
  }
  visor(port) {
    const v = this.vis, B = ER_BANDAS, fc = this.fc;
    v[0] = 1; v[1] = 0; v[2] = 0; v[3] = this.redMax;
    for (let i = 0; i < ER_VIS; i++) {
      const f = ER_F0 * Math.pow(1000, i / (ER_VIS - 1));
      if (f < fc[0] || f > fc[B - 1]) { v[4 + i] = NaN; v[4 + ER_VIS + i] = 0; v[4 + 2 * ER_VIS + i] = 0; continue; }
      const u = Math.log(f / fc[0]) / Math.log(fc[B - 1] / fc[0]) * (B - 1), j = Math.min(B - 2, Math.floor(u)), fr = u - j;
      const e = (this.eA[j] + this.eB[j]) + ((this.eA[j + 1] + this.eB[j + 1]) - (this.eA[j] + this.eB[j])) * fr;
      v[4 + i] = 10 * Math.log10(e + 1e-30);
      v[4 + ER_VIS + i] = this.cut[j] + (this.cut[j + 1] - this.cut[j]) * fr;
      v[4 + 2 * ER_VIS + i] = this.cut[B + j] + (this.cut[B + j + 1] - this.cut[B + j]) * fr;
    }
    port.postMessage(v);
  }
}

/* -------------------------------------------------------------------------
   EL PROCESADOR
   Dos entradas —la pista y la CLAVE— y una salida. Cuatro motores hechos en
   el constructor: dos espectrales y dos bancos, para tener siempre uno libre
   de cada clase al que cambiar.
   ------------------------------------------------------------------------- */
class EqresProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions && o.processorOptions.p) || {};
    this.p = Object.assign({}, q);
    const Nmax = erNfft(2, sampleRate);
    this.M = [new ErEsp(Nmax), new ErEsp(Nmax), new ErBanco(), new ErBanco()];
    this.c = { sb: new Float64Array(20), sl: new Float64Array(2) };
    this.act = this.montar(-1); this.nuevo = -1; this.pend = false;
    this.gs = Math.pow(10, (+this.p.out || 0) / 20);
    this.aS = 1 - Math.exp(-1 / (0.005 * sampleRate));
    this.dF = 1 / (ER_XF * sampleRate); this.previo = 0; this.fw = 0;
    this.silencio = 0; this.dormido = false;
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') { this.p[m.k] = +m.v; if (m.k === 'lat0' || m.k === 'res' || m.k === 'est') this.pend = true; }
    };
  }
  /* La ranura que toca para lo puesto, configurada y vacía; `menos`, la que
     suena y no se puede tocar. */
  montar(menos) {
    const p = this.p, est = +p.est > 0.5 ? 1 : 0;
    if (+p.lat0 > 0.5) {
      const i = menos === 2 ? 3 : 2;
      this.M[i].config(est, sampleRate); return i;
    }
    const i = menos === 0 ? 1 : 0;
    this.M[i].config(erNfft(p.res === undefined ? 1 : p.res, sampleRate), est, sampleRate);
    return i;
  }
  /* Lo de cada bloque, para no rehacerlo en cada trama ni en cada muestra. */
  preparar(hayK) {
    const p = this.p, c = this.c, sr = sampleRate;
    const nit = erNit(p.nit === undefined ? 5 : p.nit);
    c.prof = Math.max(0, +p.prof || 0); c.umb = p.umb === undefined ? 6 : +p.umb;
    c.ratio = ER_RATIOS[Math.max(0, Math.min(2, Math.round(p.modo === undefined ? 1 : +p.modo)))];
    c.curva = +p.ref > 0.5; c.rp = Math.max(1, Math.round(nit.r * ER_PO)); c.Rp = Math.max(c.rp + 2, Math.round(nit.R * ER_PO));
    c.q = nit.q; c.w = nit.w;
    c.fmin = Math.max(20, Math.min(20000, p.fmin === undefined ? 200 : +p.fmin));
    c.fmax = Math.max(c.fmin, Math.min(20000, p.fmax === undefined ? 16000 : +p.fmax));
    c.enl = Math.max(0, Math.min(1, (p.enl === undefined ? 100 : +p.enl) / 100));
    const eq = Math.max(-1, Math.min(1, (+p.equ || 0) / 100));
    c.eqA = eq > 0 ? 1 - eq : 1; c.eqB = eq < 0 ? 1 + eq : 1;
    c.kd = Math.max(0, +p.kd || 0); c.kr = Math.max(1, p.kr === undefined ? 24 : +p.kr); c.hayK = hayK;
    c.mix = Math.max(0, Math.min(1, (p.mix === undefined ? 100 : +p.mix) / 100)); c.delta = +p.delta > 0.5;
    erPrep(p, c.sb);
    const so = Math.round(+p.solo || 0);
    c.solo = so > 0 && erSoloLim(c.sb, so, c.sl);
    const atk = Math.max(0.1, p.atk === undefined ? 15 : +p.atk) * 1e-3, lib = Math.max(1, p.lib === undefined ? 150 : +p.lib) * 1e-3;
    c.bAtk = 1 - Math.exp(-32 / (atk * sr)); c.bLib = 1 - Math.exp(-32 / (lib * sr));
    c.dAtk = 1 - Math.exp(-1 / (0.001 * sr)); c.dLib = 1 - Math.exp(-1 / (0.02 * sr));
    /* El suavizado de lo que se mide en el espectral (`ER_MIDE`). */
    for (let i = 0; i < 2; i++) {
      const m = this.M[i]; if (!m.N) continue;
      m.ap = 1 - Math.exp(-m.hop / (ER_MIDE * sr));
      m.aAtk = 1 - Math.exp(-m.hop / (atk * sr)); m.aLib = 1 - Math.exp(-m.hop / (lib * sr));
    }
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0], kin = inputs[1];
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const kL = kin && kin[0], kR = kin && (kin[1] || kin[0]);
    const hayK = !!(kL && kL.length);
    /* Dormir: dos segundos sin entrada y sin nada pendiente. */
    let vivo = false;
    if (iL) for (let i = 0; i < n; i++) if (iL[i] !== 0 || iR[i] !== 0) { vivo = true; break; }
    if (vivo) {
      if (this.dormido) { this.dormido = false; this.M[this.act].reset(); }
      this.silencio = 0;
    } else if (!this.dormido && this.nuevo < 0 && !this.pend) {
      this.silencio += n;
      if (this.silencio > ER_DORMIR * sampleRate) {
        this.dormido = true;
        const v = this.M[this.act].vis; v[2] = 1; this.port.postMessage(v);
      }
    }
    if (this.dormido) { oL.fill(0); if (oR !== oL) oR.fill(0); return true; }
    if (this.pend && this.nuevo < 0) {
      this.pend = false;
      const p = this.p, A = this.M[this.act], est = +p.est > 0.5 ? 1 : 0, b = +p.lat0 > 0.5;
      const igual = b ? this.act >= 2 && A.est === est : this.act < 2 && A.est === est && A.N === erNfft(p.res === undefined ? 1 : p.res, sampleRate);
      if (!igual) {
        this.nuevo = this.montar(this.act);
        const M = this.M[this.nuevo];
        this.previo = M.N ? M.N + M.hop : Math.round(0.03 * sampleRate);
        this.fw = 0;
      }
    }
    this.preparar(hayK);
    const c = this.c;
    let A = this.M[this.act], Bm = this.nuevo >= 0 ? this.M[this.nuevo] : null;
    const tg = Math.pow(10, (+this.p.out || 0) / 20), aS = this.aS;
    for (let i = 0; i < n; i++) {
      const l = iL ? iL[i] : 0, r = iR ? iR[i] : 0, k = hayK ? (kL[i] + kR[i]) * 0.5 : 0;
      A.paso(l, r, k, c, Bm ? null : this.port);
      let yl = A.yl, yr = A.yr;
      if (Bm) {
        Bm.paso(l, r, k, c, null);
        if (this.previo > 0) this.previo--;
        else {
          this.fw += this.dF;
          const s = fundeS(Math.min(1, this.fw));
          yl += (Bm.yl - yl) * s; yr += (Bm.yr - yr) * s;
          /* Acabado el fundido, el nuevo es el que suena; lo pedido mientras
             tanto entra en el bloque siguiente. */
          if (this.fw >= 1) { this.act = this.nuevo; this.nuevo = -1; A = Bm; Bm = null; }
        }
      }
      if (this.gs !== tg) { this.gs += (tg - this.gs) * aS; if (Math.abs(tg - this.gs) < 1e-7) this.gs = tg; }
      oL[i] = this.gs === 1 ? yl : yl * this.gs;
      if (oR !== oL) oR[i] = this.gs === 1 ? yr : yr * this.gs;
    }
    /* Un NaN se queda a vivir en una realimentación: todo a cero. */
    if (!(oL[0] === oL[0]) || !(oL[n - 1] === oL[n - 1])) {
      this.M.forEach(m => { if (m.sr) m.reset(); });
      oL.fill(0); if (oR !== oL) oR.fill(0);
    }
    return true;
  }
}
registerProcessor('eqres-proc', EqresProcessor);

