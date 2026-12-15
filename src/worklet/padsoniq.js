/* ==========================================================================
   PADSONIQ · EL MOTOR
   Copyright 2002-2005 Nasca Octavian Paul — la forma de tocar las tablas de
   PADsynth (PADnote.cpp de ZynAddSubFX, github.com/zynaddsubfx/zynaddsubfx,
   GPL-2.0 o posterior): cada nota lee la tabla más cercana a su frecuencia,
   desde un sitio al azar, con interpolación cúbica, y el canal derecho la
   lee media tabla más allá.
   Copyright 2026 Labsubs — las voces, las envolventes, el filtro y la
   matriz (GPL-3.0-only).
   Qué es: las tablas llegan de la página (PADSONIQ · el sonido, el panel y
   las tablas); aquí sólo se leen. Dieciséis voces, cada una con su
   envolvente de amplitud, un filtro de estado variable (paso bajo, banda o
   alto) con su envolvente, el seguimiento del teclado y la velocidad, el
   portamento y la inflexión.
   LA MATRIZ: tres LFOs y ocho ranuras, las de Raids (MATRIZ DE LOS MOTORES
   COMPILADOS), por voz: el tono, el volumen, el panorama, el corte, la
   resonancia, la envolvente al corte y la frecuencia de cada LFO.
   CÓMO SUENA AQUÍ:
     · por bloques de 128; una nota entra al principio del bloque más
       cercano (1,3 ms a 48 kHz); el filtro y la matriz se rehacen cada 32
       muestras, la amplitud en cada una;
     · unas tablas nuevas (un mando de generación) entran en las voces que
       suenan sin cortarlas, en el mismo sitio de su vuelta;
     · el azar del sitio de partida tiene semilla: exportar dos veces da lo
       mismo;
     · DORMIR: sin voces y sin nada en la cola no hace nada, y sale cero.
   ========================================================================== */
/* PADS_TRIM: lo que baja la salida para que un acorde de cuatro con el
   sonido de partida quede cerca de −20 LUFS (el mismo en la página). */
const PADS_NV = 16, PADS_SUB = 32, PADS_TRIM = 0.25;
class PadsoniqProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.N = 128; this.b = new Float32Array(2 * this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = PADS_TRIM; this.gObj = PADS_TRIM; this.duerme = true; this.corte = false; this.fade = 1;
    this.T = null;               // {n, f, t}: las tablas
    this.P = { est: 1, trn: 0, afi: 0, por: 0, pbr: 2, aa: 0.3, ad: 1, as: 1, ar: 1.5, av: 0.5, ft: 0, fc: 6000, fq: 0.1, fk: 0.5, fe: 0, fv: 0, fa: 0.5, fd: 2, fs: 0.5, fr: 1.5 };
    this.V = []; for (let i = 0; i < PADS_NV; i++) this.V.push({ on: 0, id: null, rel: 0, n: 0 });
    this.nv = 0; this.ordn = 0; this.ult = -1; this.bend = 0; this.rs = 0x9e3779b9;
    this.mtx = new MtxW([7, 8, 9]); this.mtx.pr = this; this.bpm = 120;
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'tab': this.tablas(m.o); return;
        case 'p': if (m.k in this.P) this.P[m.k] = +m.v; return;
        case 'm':
          if (m.k === 'lfoReset') { this.mtx.reiniciar(); return; }
          if (m.k === 'bpm') { this.bpm = +m.v || 120; return; }
          this.mtx.toma(m.k, m.v); return;
        case 'x': case 'cc': this.canal(m.k, +m.v); return;
        case 'xn': { const v = this.V.find(x => x.on && x.id === m.id), w = +m.v || 0; if (v) { if (m.k === 'b') v.d.xbs = w; else if (m.k === 's') v.d.xss = w; else if (m.k === 'p') v.d.xps = w; } return; }
        case 'gan': this.gObj = +m.v; return;
        case 'on': this.duerme = false; this.q.push(m); return;
        case 'off': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; this.duerme = false; return;
      }
    };
  }
  canal(k, v) {
    if (k === 'bend') this.bend = Math.max(-1, Math.min(1, v));
    else { const c = Math.max(0, Math.min(1, v || 0)); if (k === 'mod') this.mtx.rueda = c; else if (k === 'at') this.mtx.pres = c; else if (k === 'expr') this.mtx.expr = c; }
  }
  /* Unas tablas nuevas: las voces siguen en el mismo sitio de su vuelta. */
  tablas(o) {
    if (!o || !o.t || !o.t.length) return;
    const a = this.T;
    this.T = o; this.duerme = false;
    for (const v of this.V) if (v.on) {
      if (!a) v.p = this.azar() * o.n; else if (a.n !== o.n) v.p *= o.n / a.n;
      v.k = -1;
    }
  }
  azar() { let s = this.rs; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; this.rs = s; return s / 4294967296; }
  evento(e) {
    if (e.t === 'off') {
      for (const v of this.V) if (v.on && v.id === e.id && !v.rel) { v.rel = 1; v.ea = 3; v.ef = 3; }
      return;
    }
    const P = this.P;
    /* Una voz libre; si no, la más vieja de las que se sueltan; si no, la más vieja. */
    let v = this.V.find(x => !x.on);
    if (!v) { let mejor = null; for (const x of this.V) if (!mejor || (x.rel > mejor.rel) || (x.rel === mejor.rel && x.n < mejor.n)) mejor = x; v = mejor; }
    const nota = Math.max(0, Math.min(127, e.p)), vel = Math.max(0, Math.min(1, (e.v | 0) / 127));
    const desde = this.ult >= 0 && P.por > 0.0005 ? (v.on && !v.rel ? v.nt : this.ult) : nota;
    const n0 = this.T ? this.T.n : 1;
    Object.assign(v, {
      on: 1, id: e.id, rel: 0, n: ++this.ordn, nota, vel, nt: desde, k: -1,
      p: this.azar() * n0,
      ea: 0, la: 0, ef: 0, lf: 0,
      s1l: 0, s2l: 0, s1r: 0, s2r: 0,
      d: this.mtx.voz(nota, e.v | 0), gl: 0, gr: 0
    });
    this.ult = nota;
  }
  /* Una envolvente ADSR, `m` muestras: 0 ataque (recto), 1 caída, 2
     sostenido, 3 relajación (las dos, a −80 dB en su tiempo); 4, acabada. */
  env(v, ea, la, a, d, s, r, m) {
    let st = v[ea], l = v[la];
    const sr = sampleRate;
    if (st === 0) { l += m / (Math.max(0.001, a) * sr); if (l >= 1) { l = 1; st = 1; } }
    else if (st === 1) { l = s + (l - s) * Math.exp(-9.21 * m / (Math.max(0.001, d) * sr)); if (l - s < 1e-4) { l = s; st = 2; } }
    else if (st === 2) l = s;
    else if (st === 3) { l *= Math.exp(-9.21 * m / (Math.max(0.005, r) * sr)); if (l < 1e-4) { l = 0; st = 4; } }
    v[ea] = st; v[la] = l;
    return l;
  }
  /* Un tramo de `m` muestras de una voz, sumado en `b` desde `j0`. */
  voz(v, j0, m) {
    const P = this.P, T = this.T, M = this.mtx, b = this.b, N = this.N, d = v.d;
    /* el tono: la nota, el portamento, la inflexión, la afinación y la matriz */
    if (v.nt !== v.nota) {
      const k = Math.exp(-m / (Math.max(0.001, P.por) * sampleRate / 4.6));
      v.nt = v.nota + (v.nt - v.nota) * k; if (Math.abs(v.nt - v.nota) < 0.001) v.nt = v.nota;
    }
    const hay = M.hay;
    let st = v.nt + P.trn + P.afi / 100 + this.bend * P.pbr + (d.xbs || 0) * P.pbr;
    if (hay && M.en(1)) st += M.val(1, d) * 12;
    const fr = 440 * Math.pow(2, (st - 69) / 12);
    /* la tabla más cercana (en octavas) */
    const F = T.f, nT = T.n;
    if (v.k < 0 || v.fk !== fr) {
      let k = 0, mej = 1e9; const lf = Math.log2(fr);
      for (let i = 0; i < F.length; i++) { const dd = Math.abs(lf - Math.log2(F[i])); if (dd < mej) { mej = dd; k = i; } }
      v.k = k; v.fk = fr; v.inc = fr / F[k];
    }
    const tb = T.t[v.k], inc = v.inc;
    /* la amplitud: velocidad, volumen y panorama de la matriz */
    let amp = (1 - P.av + P.av * v.vel);
    if (hay && M.en(2)) amp *= Math.max(0, 1 + M.val(2, d));
    let pan = hay && M.en(3) ? Math.max(-1, Math.min(1, M.val(3, d))) : 0;
    const gl1 = amp * Math.min(1, 1 - pan), gr1 = amp * Math.min(1, 1 + pan);
    /* el filtro: corte con teclado, velocidad, envolvente y matriz */
    const ft = Math.round(P.ft);
    let g = 0, R = 0;
    const lf = this.env(v, 'ef', 'lf', P.fa, P.fd, P.fs, P.fr, m);
    if (ft > 0) {
      let oc = (v.nota - 60) / 12 * P.fk + P.fv * v.vel * 4 + (P.fe + (hay && M.en(6) ? M.val(6, d) : 0)) * 6 * lf;
      if (hay && M.en(4)) oc += M.val(4, d) * 5;
      const fc = Math.max(16, Math.min(sampleRate * 0.45, P.fc * Math.pow(2, oc)));
      let q = P.fq; if (hay && M.en(5)) q += M.val(5, d);
      q = Math.max(0, Math.min(1, q));
      g = Math.tan(Math.PI * fc / sampleRate); R = 2 - 1.96 * q;
    }
    const a1 = 1 / (1 + g * (g + R)), a2 = g * a1;
    /* la amplitud muestra a muestra, recta dentro del tramo */
    const la0 = v.la, la1 = this.env(v, 'ea', 'la', P.aa, P.ad, P.as, P.ar, m), dla = (la1 - la0) / m;
    const g0l = v.gl, g0r = v.gr, dgl = (gl1 - g0l) / m, dgr = (gr1 - g0r) / m;
    let p = v.p, s1l = v.s1l, s2l = v.s2l, s1r = v.s1r, s2r = v.s2r;
    const est = P.est >= 0.5, h = nT >> 1;
    for (let j = 0; j < m; j++) {
      /* cúbica, como PADnote */
      let i = p | 0, x = p - i;
      let y0 = tb[i], y1 = tb[i + 1], y2 = tb[i + 2], y3 = tb[i + 3];
      let sl = y1 + 0.5 * x * (y2 - y0 + x * (2 * y0 - 5 * y1 + 4 * y2 - y3 + x * (3 * (y1 - y2) + y3 - y0)));
      let sr;
      if (est) {
        let ir = i + h; if (ir >= nT) ir -= nT;
        y0 = tb[ir]; y1 = tb[ir + 1]; y2 = tb[ir + 2]; y3 = tb[ir + 3];
        sr = y1 + 0.5 * x * (y2 - y0 + x * (2 * y0 - 5 * y1 + 4 * y2 - y3 + x * (3 * (y1 - y2) + y3 - y0)));
      } else sr = sl;
      p += inc; if (p >= nT) p -= nT;
      if (ft > 0) {
        /* estado variable (TPT): paso bajo, banda o alto */
        let v1 = a1 * s1l + a2 * (sl - s2l), v2 = s2l + g * v1;
        s1l = 2 * v1 - s1l; s2l = 2 * v2 - s2l;
        sl = ft === 1 ? v2 : ft === 2 ? v1 * R : sl - R * v1 - v2;
        v1 = a1 * s1r + a2 * (sr - s2r); v2 = s2r + g * v1;
        s1r = 2 * v1 - s1r; s2r = 2 * v2 - s2r;
        sr = ft === 1 ? v2 : ft === 2 ? v1 * R : sr - R * v1 - v2;
      }
      const a = la0 + dla * j;
      b[j0 + j] += sl * a * (g0l + dgl * j); b[N + j0 + j] += sr * a * (g0r + dgr * j);
    }
    v.p = p; v.s1l = s1l; v.s2l = s2l; v.s1r = s1r; v.s2r = s2r; v.gl = gl1; v.gr = gr1;
    if (v.ea === 4 || !(s2l === s2l) || !(s2r === s2r)) { v.on = 0; v.id = null; }
  }
  bloque() {
    const N = this.N, e0 = this.e, b = this.b;
    if (this.corte && this.fade <= 0) { for (const v of this.V) { v.on = 0; v.id = null; } this.corte = false; this.fade = 1; }
    if (this.q.length && !this.corte) {
      const q = this.q; let w = 0;
      q.sort((a, c) => a.f - c.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        if (ev.f - this.f0 >= e0 + N / 2) { q[w++] = ev; continue; }
        this.evento(ev);
      }
      q.length = w;
    }
    let vivas = 0;
    for (const v of this.V) if (v.on) vivas++;
    if (!vivas || !this.T) {
      if (!vivas) for (const v of this.V) if (v.on) v.on = 0;
      if (!this.q.length && !this.corte) { this.duerme = true; this.g = this.gObj; this.e += N; this.pos = 0; return; }
    }
    this.duerme = false;
    b.fill(0);
    if (this.T) {
      const M = this.mtx;
      for (let j = 0; j < N; j += PADS_SUB) {
        if (M.hay) M.paso(PADS_SUB, this.bpm);
        for (const v of this.V) if (v.on) this.voz(v, j, PADS_SUB);
      }
    }
    const g0 = this.g, g1 = this.gObj, dg = (g1 - g0) / N;
    let f = this.fade;
    const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
    for (let j = 0; j < N; j++) {
      const gg = (g0 + dg * j) * f;
      b[j] *= gg; b[N + j] *= gg;
      if (kf) f = Math.max(0, f - kf);
    }
    this.g = g1; this.fade = f;
    this.e += N; this.pos = 0;
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0], k = L.length, N = this.N;
    if (this.f0 < 0) this.f0 = currentFrame;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const n = Math.min(k - j, N - this.pos), p = this.pos, b = this.b;
      if (this.duerme) { for (let q = 0; q < n; q++) { L[j + q] = 0; R[j + q] = 0; } }
      else for (let q = 0; q < n; q++) { L[j + q] = b[p + q]; R[j + q] = b[N + p + q]; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('padsoniq-proc', PadsoniqProcessor);

