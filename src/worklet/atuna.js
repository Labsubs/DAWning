/* ============================ ATUNA ============================
   Corrección de tono de voz, al modo de un Auto-Tune. Pedido por Lord Labsubs
   el 7-oct-2026 («¿podrías hacer un efecto de corrección vocal tipo
   autotune? Me gustaría llamarlo Atuna» —y aTuna el mismo día, con la a minúscula). Eligió: la escala del proyecto o
   una propia; latencia de voz grabada (40 ms, compensada por el PDC); y el
   modo MIDI, en que las notas de una pista dicen a qué notas va la voz.

   DOS PIEZAS, y las dos escritas desde los artículos:
   · EL DETECTOR es YIN (de Cheveigné y Kawahara, 2002) —el de la resíntesis
     de Texcel— sobre la voz DIEZMADA a unos 12 kHz: de 70 a 1000 Hz no hace
     falta más, y a 48 kHz costaría dieciséis veces lo mismo. 256 muestras de
     integración (21 ms) y un salto de 32 (2,7 ms). Lo que sale se AFINA a la
     frecuencia entera mirando la diferencia en ±Q muestras alrededor, con una
     parábola. El instante al que se atribuye es el CENTRO de lo mirado —la
     ventana más el periodo—: atribuirlo al centro de la ventana a secas lo
     adelantaba 6 ms y, con la velocidad a cero, dejaba pasar un tercio del
     vibrato.
   · EL DESPLAZADOR es TD-PSOLA (Moulines y Charpentier, 1990): la voz se
     corta en granos de dos periodos centrados en MARCAS separadas un periodo,
     y los granos se vuelven a pegar con otra separación —el periodo nuevo—.
     Cada grano conserva la envolvente del espectro, así que los formantes se
     quedan donde estaban y no suena a ardilla. Las marcas no se alinean con
     ningún pico: separadas exactamente un periodo, todos los granos tienen la
     misma fase en su centro, que es lo que hace falta. El grano sube en medio
     Hann sobre la distancia a la marca anterior y baja sobre la distancia a la
     siguiente: con la misma separación a la entrada y a la salida, las
     ventanas suman 1 exacto, y SIN CORRECCIÓN LA SALIDA ES LA ENTRADA
     RETRASADA, MUESTRA A MUESTRA. Con corrección los granos se apilan más o
     menos y se divide por lo que suman las ventanas cuando pasan de 1.
     En lo sordo —consonantes, silencio— las marcas van cada 6 ms, la síntesis
     vuelve a caer en ellas y la salida vuelve a ser la entrada retrasada.

   LA LATENCIA, FIJA: 40 ms. Es lo que hace falta para que un grano de la voz
   más grave que se detecta (70 Hz, dos periodos y medio de margen) esté
   entero en la memoria cuando la salida llega a él. Fija y no según la voz,
   porque el PDC la necesita constante.

   LA CORRECCIÓN, cada salto del detector: la nota permitida más cercana —con
   histéresis: la nota elegida se mantiene hasta que la voz se aleja 0,65
   semitonos de ella, para que una voz entre dos notas no salte de una a
   otra—, y la corrección (en semitonos) va hacia ella con la constante de
   tiempo de RAPIDEZ: a cero, de golpe —el efecto robot—; despacio, deja
   pasar el vibrato y las ligaduras. HUMANIZAR alarga esa constante en las
   notas largas —hasta ×5 a partir de 250 ms en la misma nota—, que es donde
   el oído espera vibrato. Al empezar a sonar una nota la corrección arranca
   en cero —más Transponer— y va hacia su sitio: arrancar ya corregida
   «arreglaba» la entrada y luego se pasaba de largo. */
const ATN_TN = 2048, ATN_TAB = new Float64Array(ATN_TN + 2);
for (let i = 0; i <= ATN_TN + 1; i++) { const s = Math.sin(0.5 * Math.PI * Math.min(i, ATN_TN) / ATN_TN); ATN_TAB[i] = s * s; }
class AtunaProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const sr = sampleRate;
    this.D = Math.round(0.040 * sr);
    let R = 1; while (R < sr * 0.25) R <<= 1; this.Rm = R - 1;
    this.xL = new Float32Array(R); this.xR = new Float32Array(R);
    this.aL = new Float64Array(R); this.aR = new Float64Array(R); this.ws = new Float64Array(R);
    this.t = NaN;
    this.Q = Math.max(1, Math.round(sr / 12000)); this.srd = sr / this.Q;
    const fc = Math.min(0.42 * this.srd, 0.45 * sr) / sr;
    this.lp1 = this.paso_bajo(fc); this.lp2 = this.paso_bajo(fc);
    this.qn = 0;
    this.DR = 1024; this.dec = new Float32Array(this.DR); this.nd = 0;
    this.Wd = 448; this.W = 256; this.hopD = 32;
    this.dif = new Float64Array(this.Wd + 1);
    this.CR = 512; this.cT = new Float64Array(this.CR); this.cP = new Float64Array(this.CR);
    this.cC = new Float64Array(this.CR); this.cM = new Float64Array(this.CR); this.cG = new Float64Array(this.CR); this.nc = 0;
    this.MR = 4096; this.mPos = new Float64Array(this.MR); this.mT = new Float64Array(this.MR); this.nm = 0;
    this.ip = 1; this.ns = NaN;
    this.Tuv = Math.round(0.006 * sr);
    this.Tmax = Math.ceil(sr / 70);
    this.p = { vel: 20, hum: 0, tr: 0, rango: 0, modo: 0, mask: 0xFFF, tsp: 0 };
    /* El escalón de la pista de transposición, con su instante, encolado como
       las notas; `tpV`, el que vale ahora. */
    this.tpEv = []; this.tpi = 0; this.tpV = 0; this.tpVis = 0;
    this.c = 0; this.tgt = NaN; this.tgtDesde = 0; this.sonoro = false;
    this.ev = []; this.evi = 0; this.held = new Map(); this.sinMidi = false;
    this.yl = 0; this.yr = 0; this.cuenta = 0;
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p' && m.k in this.p) this.p[m.k] = +m.v || 0;
      else if (m.t === 'n') {
        /* Ordenadas por instante: los apagados llegan con su instante ya
           calculado y pueden caer detrás de encendidos que llegan después. */
        const ev = { f: +m.f, on: !!m.on, p: +m.p };
        let i = this.ev.length;
        while (i > this.evi && this.ev[i - 1].f > ev.f) i--;
        this.ev.splice(i, 0, ev);
      }
      else if (m.t === 'tp') {
        const ev = { f: +m.f, v: +m.v || 0 };
        let i = this.tpEv.length;
        while (i > this.tpi && this.tpEv[i - 1].f > ev.f) i--;
        this.tpEv.splice(i, 0, ev);
      }
      else if (m.t === 'limpia') { this.ev.length = 0; this.evi = 0; this.held.clear(); this.tpEv.length = 0; this.tpi = 0; this.tpV = 0; }
    };
  }
  paso_bajo(f) {
    const w = 2 * Math.PI * f, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.7071), a0 = 1 + al;
    return { b0: (1 - cs) / 2 / a0, b1: (1 - cs) / a0, b2: (1 - cs) / 2 / a0, a1: -2 * cs / a0, a2: (1 - al) / a0, z1: 0, z2: 0 };
  }
  bq(f, x) { const y = f.b0 * x + f.z1; f.z1 = f.b1 * x - f.a1 * y + f.z2; f.z2 = f.b2 * x - f.a2 * y; return y; }
  /* YIN sobre las últimas Wd muestras diezmadas. Devuelve el periodo en
     muestras ENTERAS (afinado), o 0 si no hay voz. */
  detectar() {
    const DRm = this.DR - 1, base = this.nd - this.Wd, W = this.W, d = this.dif, dec = this.dec;
    /* Los de la voz —GRAVE o AGUDA—, salvo que quien hereda el detector diga
       los suyos: Tuning lee de La0 a 2 kHz según su RANGO. */
    const fmin = this.fLo || (this.p.rango > 0.5 ? 110 : 70), fmax = this.fHi || (this.p.rango > 0.5 ? 1000 : 600);
    const tMax = Math.min(this.Wd - W, Math.ceil(this.srd / fmin)), tMin = Math.max(2, Math.floor(this.srd / fmax));
    let e = 0;
    for (let j = 0; j < W; j++) { const v = dec[(base + j) & DRm]; e += v * v; }
    if (e / W < 1e-6) return 0;                               // −60 dBFS: silencio
    d[0] = 1; let run = 0;
    for (let tau = 1; tau <= tMax; tau++) {
      let s = 0;
      for (let j = 0; j < W; j++) { const q = dec[(base + j) & DRm] - dec[(base + j + tau) & DRm]; s += q * q; }
      run += s; d[tau] = run > 0 ? s * tau / run : 1;
    }
    let best = -1, bestV = 1e9;
    for (let tau = tMin; tau <= tMax; tau++) {
      if (d[tau] < 0.15) { while (tau + 1 <= tMax && d[tau + 1] < d[tau]) tau++; best = tau; break; }
      if (d[tau] < bestV) { bestV = d[tau]; best = -tau; }
    }
    if (best < 0) { if (bestV > 0.3) return 0; best = -best; }
    if (best <= tMin || best >= tMax) return 0;
    const a = d[best - 1], b = d[best], c = d[best + 1], den = a - 2 * b + c;
    const tq = best + (den > 1e-12 ? 0.5 * (a - c) / den : 0);
    const Q = this.Q;
    if (Q === 1) return tq;
    const t0 = Math.round(tq * Q), Wf = W * Q, end = this.t - (this.Wd - W - Math.ceil(tq)) * Q;
    const st = end - Wf - t0, xL = this.xL, xR = this.xR, Rm = this.Rm;
    const dd = k => {
      let s = 0;
      for (let j = 0; j < Wf; j += 2) { const i1 = (st + j) & Rm, i2 = (st + j + k) & Rm; const q = (xL[i1] + xR[i1]) - (xL[i2] + xR[i2]); s += q * q; }
      return s;
    };
    let bk = t0, bv = Infinity, vm = 0, vp = 0;
    for (let k = t0 - Q; k <= t0 + Q; k++) { const v = dd(k); if (v < bv) { bv = v; bk = k; } }
    if (bk === t0 - Q || bk === t0 + Q) return bk;
    vm = dd(bk - 1); vp = dd(bk + 1);
    const den2 = vm - 2 * bv + vp;
    return bk + (den2 > 1e-12 ? 0.5 * (vm - vp) / den2 : 0);
  }
  /* Las clases de altura permitidas en el instante tc: la escala, o en modo
     MIDI las de las notas sostenidas en la pista elegida. */
  permitidas(tc) {
    while (this.evi < this.ev.length && this.ev[this.evi].f <= tc) {
      const e = this.ev[this.evi++];
      if (e.on) this.held.set(e.p, (this.held.get(e.p) || 0) + 1);
      else { const k = (this.held.get(e.p) || 0) - 1; if (k > 0) this.held.set(e.p, k); else this.held.delete(e.p); }
    }
    if (this.evi > 256) { this.ev.splice(0, this.evi); this.evi = 0; }
    while (this.tpi < this.tpEv.length && this.tpEv[this.tpi].f <= tc) this.tpV = this.tpEv[this.tpi++].v;
    if (this.tpi > 256) { this.tpEv.splice(0, this.tpi); this.tpi = 0; }
    if (this.p.modo > 0.5) {
      let m = 0; this.held.forEach((_, p) => { m |= 1 << (((p % 12) + 12) % 12); });
      this.sinMidi = !m;
      return m;
    }
    this.sinMidi = false;
    return this.p.mask & 0xFFF;
  }
  /* La nota n movida v semitonos con el ajuste de `transpNota`: si cae fuera
     de la escala, a la siguiente de dentro en el sentido del escalón. Sólo
     en modo ESCALA y con el conmutador puesto; si no, la nota tal cual. */
  transp(n, mask) {
    const v = this.p.tsp > 0.5 && this.p.modo <= 0.5 ? this.tpV : 0;
    if (!v || n !== n) return n;
    let q = n + v;
    const dentro = k => (mask >> (((k % 12) + 12) % 12)) & 1;
    if (!dentro(q)) { const dir = v > 0 ? 1 : -1; for (let d = 1; d <= 6; d++) if (dentro(q + dir * d)) { q += dir * d; break; } }
    return q;
  }
  nota(md, mask) {
    if (!mask) return NaN;
    const cur = this.tgt;
    if (cur === cur && ((mask >> (((cur % 12) + 12) % 12)) & 1) && Math.abs(md - cur) < 0.65) return cur;
    let mejor = NaN, dm = 99;
    for (let k = Math.floor(md) - 6; k <= Math.ceil(md) + 6; k++) {
      if (!((mask >> (((k % 12) + 12) % 12)) & 1)) continue;
      const dd = Math.abs(md - k); if (dd < dm) { dm = dd; mejor = k; }
    }
    return mejor;
  }
  control(tc, T) {
    const i = this.nc & (this.CR - 1);
    this.cT[i] = tc; this.cP[i] = T;
    const hopS = this.hopD * this.Q / sampleRate;
    let md = NaN, tg = NaN;
    const mask = this.permitidas(tc);
    if (T > 0) {
      md = 69 + 12 * Math.log2(sampleRate / T / 440);
      tg = this.nota(md, mask);
      if (tg !== this.tgt) { this.tgt = tg; this.tgtDesde = tc; }
      /* Transpuesta, si sigue la pista; y al empezar a sonar, la corrección
         arranca con el escalón ya puesto: si no, cada nota entraba
         arrastrándose desde la nota sin mover. */
      const tgT = this.transp(tg, mask), paso = tg === tg ? tgT - tg : 0;
      this.tpVis = paso;
      const objetivo = (tg === tg ? tgT - md : 0) + this.p.tr;
      if (!this.sonoro) { this.c = this.p.tr + paso; this.sonoro = true; }
      const held = (tc - this.tgtDesde) / sampleRate;
      const tau = (this.p.vel / 1000) * (1 + 4 * (this.p.hum / 100) * Math.min(1, held / 0.25));
      const a = tau > 0 ? 1 - Math.exp(-hopS / tau) : 1;
      this.c += (objetivo - this.c) * a;
    } else { this.sonoro = false; this.tgt = NaN; }
    this.cC[i] = T > 0 ? this.c : 0; this.cM[i] = md; this.cG[i] = tg === tg ? tg + this.tpVis + this.p.tr : NaN;
    this.nc++;
  }
  ctlEn(tt) {
    const CRm = this.CR - 1;
    let lo = Math.max(0, this.nc - this.CR), hi = this.nc - 1;
    if (hi < 0) return -1;
    if (this.cT[hi & CRm] <= tt) return hi & CRm;
    if (this.cT[lo & CRm] > tt) return lo & CRm;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cT[m & CRm] <= tt) lo = m; else hi = m; }
    return lo & CRm;
  }
  /* LO QUE OYE EL DETECTOR, una muestra: la guarda —la PSOLA corta de ahí sus
     granos y `detectar` afina ahí el periodo—, la diezma y, cada salto, mira
     y le pasa a `control` el periodo con el instante al que se atribuye.
     Devuelve el instante de la muestra. Lo comparten aTuna, Gospelia,
     VariPitch y Tuning; eran tres copias de las mismas diez líneas, y sacarlas
     no cambió una cuenta (12-oct-2026). */
  oir(l, r) {
    const t = ++this.t, Rm = this.Rm;
    this.xL[t & Rm] = l; this.xR[t & Rm] = r;
    const m = this.bq(this.lp2, this.bq(this.lp1, (l + r) * 0.5));
    if (++this.qn >= this.Q) {
      this.qn = 0; this.dec[this.nd & (this.DR - 1)] = m; this.nd++;
      if (this.nd >= this.Wd && (this.nd % this.hopD) === 0) {
        const T = this.detectar();
        const tauD = T > 0 ? T / this.Q : this.W * 0.5;
        this.control(t - Math.round((this.Wd - (this.W + tauD) / 2) * this.Q), T);
      }
    }
    return t;
  }
  paso(l, r) {
    const t = this.oir(l, r), Rm = this.Rm;
    const MRm = this.MR - 1, Tmax = this.Tmax;
    /* La primera marca, en la salida de ahora; lo que sale antes es la
       entrada retrasada tal cual (ver abajo). Hasta la primera detección no
       hay periodo con el que cortar, y a 44,1 kHz esa detección llega más
       tarde que los 40 ms: sin esto se perdía el arranque. */
    if (this.nm === 0 && this.nc > 0) { this.mPos[0] = t - this.D; this.mT[0] = this.Tuv; this.nm = 1; }
    /* En la MISMA muestra en que nace la primera: si las demás esperaran a la
       siguiente, la muestra de justo detrás de la primera marca ya habría
       salido sin grano —un cero—. */
    if (this.nm > 0) {
      for (;;) {
        const k = (this.nm - 1) & MRm, last = this.mPos[k];
        const ci = this.ctlEn(last), T = ci < 0 ? 0 : this.cP[ci];
        const per = T > 0 ? T : this.Tuv;
        if (last + per > t - Tmax) break;
        const j = this.nm & MRm;
        this.mPos[j] = last + per; this.mT[j] = per; this.mT[k] = per; this.nm++;
        if (this.nm === 2) this.ns = this.mPos[j];
      }
    }
    const o = t - this.D;
    if (this.nm > 1) for (let g = 0; g < 8 && this.ns - Tmax <= o + 1; g++) this.grano(o);
    const oi = o & Rm, w = this.ws[oi], nrm = w > 1 ? 1 / w : 1;
    if (this.nm < 2 || o <= this.mPos[0]) { this.yl = this.xL[oi]; this.yr = this.xR[oi]; }
    else { this.yl = this.aL[oi] * nrm; this.yr = this.aR[oi] * nrm; }
    this.aL[oi] = 0; this.aR[oi] = 0; this.ws[oi] = 0;
  }
  grano(o) {
    const ns = this.ns, MRm = this.MR - 1;
    let i = this.ip;
    const lo = Math.max(1, this.nm - this.MR + 2);
    if (i < lo) i = lo;
    while (i + 1 < this.nm - 1 && Math.abs(this.mPos[(i + 1) & MRm] - ns) <= Math.abs(this.mPos[i & MRm] - ns)) i++;
    this.ip = i;
    const ta = this.mPos[i & MRm], L = ta - this.mPos[(i - 1) & MRm], Rr = this.mT[i & MRm];
    const ci = this.ctlEn(ns);
    const voz = ci >= 0 && this.cP[ci] > 0;
    const ratio = voz ? Math.pow(2, this.cC[ci] / 12) : 1;
    const xL = this.xL, xR = this.xR, aL = this.aL, aR = this.aR, ws = this.ws, Rm = this.Rm;
    /* Los largos, de las posiciones YA REDONDEADAS: redondear cada largo por
       su cuenta dejaba una muestra de más o de menos en algunas juntas, y las
       ventanas dejaban de sumar 1 (a 44,1 kHz, el nulo se quedaba en −50 dB). */
    const a0 = Math.round(ta), s0 = Math.round(ns);
    const Li = Math.max(1, a0 - Math.round(ta - L)), Ri = Math.max(1, Math.round(ta + Rr) - a0);
    /* El medio Hann, de tabla: sin² de 0 a π/2 en ATN_TN + 1 puntos, con
       interpolación. Con `Math.sin` por muestra el grano costaba lo mismo
       que el detector entero. */
    const fL = ATN_TN / Li, fR = ATN_TN / Ri, TB = ATN_TAB;
    for (let k = -Li + 1; k < Ri; k++) {
      const pos = s0 + k; if (pos <= o) continue;
      /* El primer grano no tiene a nadie delante con quien sumar 1: su
         mitad izquierda va entera. */
      const u = k <= 0 ? (i === 1 ? ATN_TN : (Li + k) * fL) : ATN_TN - k * fR, iu = u | 0;
      const w = TB[iu] + (TB[iu + 1] - TB[iu]) * (u - iu);
      const si = (a0 + k) & Rm, di = pos & Rm;
      aL[di] += xL[si] * w; aR[di] += xR[si] * w; ws[di] += w;
    }
    this.ns = voz ? ns + Rr / ratio : ta + Rr;
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    if (this.t !== this.t) this.t = currentFrame - 1;
    for (let i = 0; i < n; i++) {
      this.paso(iL ? iL[i] : 0, iR ? iR[i] : 0);
      oL[i] = this.yl; oR[i] = this.yr;
    }
    /* El visor: lo último que se ha oído y a dónde va, unas 45 veces por
       segundo. */
    if ((this.cuenta += n) >= 1024) {
      this.cuenta = 0;
      const k = (this.nc - 1) & (this.CR - 1);
      if (this.nc) this.port.postMessage({ t: 'vis', d: this.cM[k], g: this.cG[k], tp: this.tpVis, sm: this.sinMidi });
    }
    return true;
  }
}
registerProcessor('atuna-proc', AtunaProcessor);

