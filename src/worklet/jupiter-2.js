const JUP_TROZO = 1024;                 // lo que caben los búferes del módulo
let JUP_MODULO;
function jupInstancia() {
  if (JUP_MODULO === undefined) {
    JUP_MODULO = null;
    try { if (typeof WebAssembly !== 'undefined' && !globalThis.DAWNING_JUP_JS) JUP_MODULO = new WebAssembly.Module(b64urlBytes(JUP_WASM_B64)); } catch (e) { JUP_MODULO = null; }
  }
  if (!JUP_MODULO) return null;
  try { return new WebAssembly.Instance(JUP_MODULO, { m: { tanh: Math.tanh, sin: Math.sin } }).exports; } catch (e) { return null; }
}

class JupiterProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = sampleRate, NT = JUP_TIPOS.length;
    this.sr = sr;
    this.p = { c1: 120, c2: 1000, c3: 6000, mix: 1, out: 0 };
    this.aS = 1 - Math.exp(-1 / (JUP_SUAVE * sr));
    this.dW = 1 / Math.round(JUP_FUNDIDO * sr);
    this.dR = 1 / Math.round(JUP_RAMPA * sr);
    this.nPrevio = Math.round(JUP_PREVIO * sr);
    /* Los veintitrés motores de cada banda, hechos aquí: en `process()` no se
       reserva nada, y cambiar de tipo sólo enciende uno que ya existe. */
    this.B = [];
    for (let i = 0; i < JUP_NB; i++) {
      const e = JUP_TIPOS.map(([f, s2]) => f === 0 ? new JupSat(s2) : f === 1 ? new JupPre(sr, s2)
        : f === 2 ? new JupUra(s2) : new JupCrush(s2 === 1));
      this.B.push({ t: 0, a: 25, b: 50, n: 0, og: 1, m: 1, s: 0, ver: 0,
        e, w: new Float64Array(NT), cur: 0, previo: 0, quieto: true,
        rL: new WpRetardo(SOBRE4_LAT), rR: new WpRetardo(SOBRE4_LAT),
        mz: 1, sg: 1, sgT: 1, pk: 0, pkB: 0 });
    }
    /* Nace con sus mandos por las opciones del nodo y no por el puerto, como
       RetrAmp: un mensaje que cruza un bloque tarde haría que naciera con los
       tipos de fábrica y se fundiera hacia los suyos. */
    const p0 = o && o.processorOptions ? o.processorOptions.p : null;
    if (p0) for (const k in p0) { const v = +p0[k]; if (p0[k] != null && Number.isFinite(v)) this.poner(k, v, true); }
    for (const B of this.B) {
      B.cur = this.tipoN(B.t); B.w[B.cur] = 1; B.e[B.cur].reset(B); B.mz = B.m;
    }
    this.solo(true);
    /* Los tres cruces —un LR4 paso bajo y otro paso alto cada uno— y sus
       allpass: `ap[0]` el cruce 2 sobre la banda 1, `ap[1]` el 3 sobre la
       banda 1 y `ap[2]` el 3 sobre la banda 2; `seca`, los tres sobre la seca
       de la MEZCLA. Lo mismo que EQDyn en MULTIBANDA. */
    this.xo = [];
    for (let k = 0; k < 3; k++) this.xo.push({ lp: [new BQ(), new BQ()], hp: [new BQ(), new BQ()] });
    this.ap = [new BQ(), new BQ(), new BQ()];
    this.seca = [new BQ(), new BQ(), new BQ()];
    this.cT = jupCortes(this.p.c1, this.p.c2, this.p.c3, sr, new Float64Array(3));
    this.cS = Float64Array.from(this.cT);
    this.cH = new Float64Array(3).fill(-1);
    this.coefs();
    this.sL = new WpRetardo(SOBRE4_LAT); this.sR = new WpRetardo(SOBRE4_LAT);
    this.me = this.hay ? 1 : Math.max(0, Math.min(1, this.p.mix));
    this.og = Math.pow(10, Math.max(-24, Math.min(12, this.p.out)) / 20);
    this.bL = new Float64Array(JUP_NB); this.bR = new Float64Array(JUP_NB);
    this.niv = new Float64Array(JUP_NB); this.cuenta = 0;
    this.vacio = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m && m.t === 'p') this.poner(m.k, +m.v, false);
    };
    /* Los búferes de un trozo sin el módulo (`bufs`) y el módulo («Jupiter en
       WebAssembly»; null, el JavaScript), escondidos a `for…in`: la huella de
       dormir no los mira (se reescriben en cada bloque, y el estado que hay en
       el módulo lo ve por las vistas de cada objeto). */
    Object.defineProperty(this, 'tb', { value: null, writable: true });
    Object.defineProperty(this, 'w', { value: this.wasmNuevo(), writable: true });
  }
  /* Los dieciocho biquads en el orden del módulo. */
  bqs() {
    const X = this.xo, q = [];
    for (let k = 0; k < 3; k++) q.push(X[k].lp[0], X[k].lp[1], X[k].hp[0], X[k].hp[1]);
    return q.concat(this.ap, this.seca);
  }
  /* El estado pasa a la memoria del módulo, con lo que tuviera, y cada objeto
     se queda con una vista de él. Si algo no casa (otra etapa del Sobre, otro
     anillo), null y nada cambia. */
  wasmNuevo() {
    const x = jupInstancia(); if (!x) return null;
    try {
      const sat = [];
      for (let i = 0; i < JUP_NB; i++) for (const E of this.B[i].e) if (E instanceof JupSat) sat.push([i, E]);
      const e0 = sat[0][1].sL.st;
      if (sat.length !== JUP_NB * 4 || e0.length !== 2 || e0[0].L !== 34 || e0[0].K !== 16 || e0[0].m !== 33 || e0[0].nb !== 68 || e0[0].pad !== 0
        || e0[1].L !== 8 || e0[1].K !== 3 || e0[1].m !== 7 || e0[1].nb !== 16 || e0[1].pad !== 1 || this.sL.b.length !== 36 || this.B[0].rL.b.length !== 36) return null;
      const h = x.jup_nuevo(); if (!h) return null;
      const M = x.memory.buffer, f64 = (p, n) => new Float64Array(M, p, n), f32 = (p, n) => new Float32Array(M, p, n);
      const et = f64(x.jup_etapas(), 46);
      et.set(e0[0].cS, 0); et.set(e0[0].cB, 17); et[34] = e0[0].hc; et[35] = e0[0].hc2;
      et.set(e0[1].cS, 36); et.set(e0[1].cB, 40); et[44] = e0[1].hc; et[45] = e0[1].hc2;
      const pasa = (v, d) => { d.set(v); return d; };
      this.bqs().forEach((q, i) => { const z = f64(x.jup_z(h, i), 4); z[0] = q.z1[0]; z[1] = q.z1[1]; z[2] = q.z2[0]; z[3] = q.z2[1]; q.z1 = z.subarray(0, 2); q.z2 = z.subarray(2, 4); });
      this.B.forEach((B, i) => { B.rL.b = pasa(B.rL.b, f32(x.jup_anillo(h, i, 0), 36)); B.rR.b = pasa(B.rR.b, f32(x.jup_anillo(h, i, 1), 36)); });
      this.sL.b = pasa(this.sL.b, f32(x.jup_seca_an(h, 0), 36)); this.sR.b = pasa(this.sR.b, f32(x.jup_seca_an(h, 1), 36));
      const tam = [68, 136, 16, 32];
      for (const [i, E] of sat) [E.sL, E.sR].forEach((S, c) => S.st.forEach((st, k) => {
        st.zs = pasa(st.zs, f64(x.jup_sobre(h, i, E.t, c, 2 * k), tam[2 * k]));
        st.zb = pasa(st.zb, f64(x.jup_sobre(h, i, E.t, c, 2 * k + 1), tam[2 * k + 1]));
      }));
      const v = (fn, cl) => [0, 1, 2, 3].map(i => [0, 1].map(c => f64(fn(h, i, c), JUP_TROZO)));
      const w = { x, h, mem: M, k: f64(x.jup_k(h), 64), coef: f64(x.jup_coef(h), 90),
        ent: [0, 1].map(c => f32(x.jup_ent(h, c), JUP_TROZO)), banda: v(x.jup_banda), xd: v(x.jup_xd), y: v(x.jup_y),
        seca: [0, 1].map(c => f64(x.jup_seca(h, c), JUP_TROZO)), sal: [0, 1].map(c => f32(x.jup_sal(h, c), JUP_TROZO)) };
      return x.memory.buffer === M ? w : null;
    } catch (e) { return null; }
  }
  /* Los búferes de un trozo: los del módulo, o unos de aquí. */
  bufs() {
    if (this.w) return this.w;
    if (!this.tb) {
      const f = () => new Float64Array(JUP_TROZO), b = () => [0, 1, 2, 3].map(() => [f(), f()]);
      this.tb = { banda: b(), xd: b(), y: b(), seca: [f(), f()] };
    }
    return this.tb;
  }
  /* EL ÁRBOL de las muestras a..b del trozo que empieza en a0: las cuatro
     bandas, cada una con su espera de 36, y la seca de la MEZCLA. */
  arbol(iL, iR, a0, a, b, T) {
    const w = this.w;
    if (w) {
      const C = w.coef, Q = this.bqs();
      for (let q = 0; q < 18; q++) { const f = Q[q], o = q * 5; C[o] = f.b0; C[o + 1] = f.b1; C[o + 2] = f.b2; C[o + 3] = f.a1; C[o + 4] = f.a2; }
      const hay = !iL ? 0 : iR === iL ? 1 : 2;
      if (hay) { w.ent[0].set(iL.subarray(a0 + a, a0 + b), a); if (hay === 2) w.ent[1].set(iR.subarray(a0 + a, a0 + b), a); }
      const K = w.k, BB = this.B;
      for (let i = 0; i < JUP_NB; i++) K[i] = BB[i].rL.i;
      K[4] = this.sL.i;
      w.x.jup_arbol(w.h, a, b, hay);
      for (let i = 0; i < JUP_NB; i++) BB[i].rL.i = BB[i].rR.i = K[i];
      this.sL.i = this.sR.i = K[4];
      return;
    }
    const X = this.xo, A = this.ap, S = this.seca, BB = this.B, d = [0, 0, 0, 0];
    for (let j = a; j < b; j++) {
      const x0 = iL ? iL[a0 + j] : 0, x1 = iR ? iR[a0 + j] : 0;
      for (let c = 0; c < 2; c++) {
        const x = c ? x1 : x0;
        const bajo = X[0].lp[1].proc(c, X[0].lp[0].proc(c, x));
        const r1 = X[0].hp[1].proc(c, X[0].hp[0].proc(c, x));
        const b2 = X[1].lp[1].proc(c, X[1].lp[0].proc(c, r1));
        const r2 = X[1].hp[1].proc(c, X[1].hp[0].proc(c, r1));
        d[2] = X[2].lp[1].proc(c, X[2].lp[0].proc(c, r2));
        d[3] = X[2].hp[1].proc(c, X[2].hp[0].proc(c, r2));
        d[0] = A[1].proc(c, A[0].proc(c, bajo));
        d[1] = A[2].proc(c, b2);
        for (let i = 0; i < JUP_NB; i++) T.banda[i][c][j] = d[i];
      }
      T.seca[0][j] = this.sL.process(S[2].proc(0, S[1].proc(0, S[0].proc(0, x0))));
      T.seca[1][j] = this.sR.process(S[2].proc(1, S[1].proc(1, S[0].proc(1, x1))));
      for (let i = 0; i < JUP_NB; i++) { const B = BB[i]; T.xd[i][0][j] = B.rL.process(T.banda[i][0][j]); T.xd[i][1][j] = B.rR.process(T.banda[i][1][j]); }
    }
  }
  /* UNA BANDA, las m muestras del trozo: de `banda`/`xd` a `y`. Con un solo
     tipo sonando, el suyo; si es Saturn y está el módulo, allí. */
  banda(B, i, m, T) {
    const xL = T.banda[i][0], xR = T.banda[i][1], qL = T.xd[i][0], qR = T.xd[i][1], YL = T.y[i][0], YR = T.y[i][1];
    const aS = this.aS, dW = this.dW;
    if (B.quieto) {
      const E = B.e[B.cur];
      if (this.w && E instanceof JupSat) { this.wasmSat(E, i, m); return; }
      for (let j = 0; j < m; j++) { E.paso(xL[j], xR[j], qL[j], qR[j], aS); YL[j] = E.yL; YR[j] = E.yR; }
      return;
    }
    for (let j = 0; j < m; j++) {
      const xdL = qL[j], xdR = qR[j];
      let yL, yR;
      if (B.quieto) {
        const E = B.e[B.cur];
        E.paso(xL[j], xR[j], xdL, xdR, aS); yL = E.yL; yR = E.yR;
      } else {
        const w = B.w, cur = B.cur;
        if (B.previo > 0) B.previo--;
        else {
          let tot = 0;
          for (let k = 0; k < w.length; k++) {
            if (k === cur) w[k] = Math.min(1, w[k] + dW);
            else if (w[k] > 0) w[k] = Math.max(0, w[k] - dW);
            tot += w[k];
          }
          B.quieto = w[cur] === 1 && tot === 1;
        }
        /* Cada tipo que suena —y el que entra, durante su previo— con su
           peso, en S. Con uno solo, la suma es la suya. */
        let s = 0; yL = 0; yR = 0;
        for (let k = 0; k < w.length; k++) {
          const v = w[k];
          if (v === 0 && k !== cur) continue;
          const E = B.e[k], q = v * v * (3 - 2 * v);
          E.paso(xL[j], xR[j], xdL, xdR, aS);
          s += q; yL += q * E.yL; yR += q * E.yR;
        }
        const is = s > 0 ? 1 / s : 0;
        yL *= is; yR *= is;
      }
      YL[j] = yL; YR[j] = yR;
    }
  }
  /* LA MEZCLA en el módulo (la de abajo, en `process`): lo de cada banda y
     los deslizados van y vuelven por `k`. Devuelve la suma de lo que sale. */
  wasmMezcla(m, meT, ogT, O0, O1, a0) {
    const w = this.w, K = w.k, BB = this.B;
    for (let i = 0; i < JUP_NB; i++) { const B = BB[i], o = 24 + 5 * i; K[o] = B.mz; K[o + 1] = B.m; K[o + 2] = B.sg; K[o + 3] = B.sgT; K[o + 4] = B.pkB; }
    K[44] = this.me; K[45] = meT; K[46] = this.og; K[47] = ogT; K[48] = this.aS; K[49] = this.dR;
    w.x.jup_mezcla(w.h, m);
    for (let i = 0; i < JUP_NB; i++) { const B = BB[i], o = 24 + 5 * i; B.mz = K[o]; B.sg = K[o + 2]; B.pkB = K[o + 4]; }
    this.me = K[44]; this.og = K[46];
    O0.set(w.sal[0].subarray(0, m), a0); if (O1) O1.set(w.sal[1].subarray(0, m), a0);
    return K[50];
  }
  /* SATURN en el módulo: los índices de sus dos Sobre y sus deslizados van y
     vuelven por `k`, y deja `yL`/`yR` como los dejaría `paso`. */
  wasmSat(E, i, m) {
    const w = this.w, K = w.k, L = E.sL.st, R = E.sR.st;
    K[8] = L[0].is; K[9] = L[0].ib; K[10] = L[1].is; K[11] = L[1].ib;
    K[12] = R[0].is; K[13] = R[0].ib; K[14] = R[1].is; K[15] = R[1].ib;
    K[16] = E.k; K[17] = E.kT; K[18] = E.og; K[19] = E.ogT; K[20] = this.aS;
    w.x.jup_sat(w.h, i, E.t, 0, m);
    L[0].is = K[8]; L[0].ib = K[9]; L[1].is = K[10]; L[1].ib = K[11];
    R[0].is = K[12]; R[0].ib = K[13]; R[1].is = K[14]; R[1].ib = K[15];
    E.k = K[16]; E.og = K[18];
    E.yL = w.y[i][0][m - 1]; E.yR = w.y[i][1][m - 1];
  }
  tipoN(v) { return Math.max(0, Math.min(JUP_TIPOS.length - 1, Math.round(+v) || 0)); }
  /* Las claves son las de la ficha: `c1`…`c3`, `mix` y `out`, y las de banda,
     una letra y el número —`t2`, `a4`…—. `f1`…`f4` son del panel. */
  poner(k, v, nace) {
    if (!Number.isFinite(v)) return;
    if (k === 'mix' || k === 'out') { this.p[k] = v; return; }
    if (k === 'c1' || k === 'c2' || k === 'c3') {
      this.p[k] = v;
      if (this.cT) jupCortes(this.p.c1, this.p.c2, this.p.c3, this.sr, this.cT);
      return;
    }
    if (k.length !== 2) return;
    const i = k.charCodeAt(1) - 49, q = k[0];
    if (i < 0 || i >= JUP_NB) return;
    const B = this.B[i];
    if (q === 't') { B.t = v; if (!nace) this.tipo(B, v); }
    else if (q === 'a' || q === 'b') B[q] = v;
    else if (q === 'n') { B.n = Math.max(-24, Math.min(12, v)); B.og = Math.pow(10, B.n / 20); }
    else if (q === 'm') B.m = Math.max(0, Math.min(1, v));
    else if (q === 's') { B.s = v; if (!nace) this.solo(false); }
    else return;
    B.ver++;
  }
  /* Un tipo que no suena está parado y su estado es de la última vez: al
     volver arranca de cero, como recién puesto. Uno que todavía suena —un
     cambio a medio fundido— se funde desde donde esté. */
  tipo(B, v) {
    const m = this.tipoN(v);
    if (m === B.cur) return;
    if (B.w[m] === 0) { B.e[m].reset(B); B.previo = this.nPrevio; } else B.previo = 0;
    B.cur = m; B.quieto = false;
  }
  solo(nace) {
    let hay = false;
    for (const B of this.B) if (B.s >= 0.5) hay = true;
    this.hay = hay;
    for (const B of this.B) { B.sgT = hay ? (B.s >= 0.5 ? 1 : 0) : 1; if (nace) B.sg = B.sgT; }
  }
  /* Los coeficientes de los cruces que se han movido, y los allpass que los
     llevan. Un LR4 son dos Butterworth iguales en cascada. */
  coefs() {
    const sr = this.sr, X = this.xo, A = this.ap, S = this.seca, c = this.cS, h = this.cH;
    for (let k = 0; k < 3; k++) {
      if (c[k] === h[k]) continue;
      h[k] = c[k];
      const f = c[k];
      X[k].lp[0].pass(f, JUP_LRQ, sr, false); X[k].lp[1].pass(f, JUP_LRQ, sr, false);
      X[k].hp[0].pass(f, JUP_LRQ, sr, true); X[k].hp[1].pass(f, JUP_LRQ, sr, true);
      S[k].allpass(f, JUP_LRQ, sr);
      if (k === 1) A[0].allpass(f, JUP_LRQ, sr);
      if (k === 2) { A[1].allpass(f, JUP_LRQ, sr); A[2].allpass(f, JUP_LRQ, sr); }
    }
  }
  /* Todo a cero: lo que hace un NaN que entra por donde sea. */
  limpiar() {
    const cero = q => { q.z1[0] = q.z1[1] = q.z2[0] = q.z2[1] = 0; };
    for (const x of this.xo) { x.lp.forEach(cero); x.hp.forEach(cero); }
    this.ap.forEach(cero); this.seca.forEach(cero);
    this.sL.b.fill(0); this.sR.b.fill(0);
    for (const B of this.B) {
      B.rL.b.fill(0); B.rR.b.fill(0);
      B.w.fill(0); B.w[B.cur] = 1; B.previo = 0; B.quieto = true; B.e[B.cur].reset(B);
    }
  }
  /* (6u) Un paso de los cruces que se deslizan, por celda de 128. */
  cruces() {
    const aC = 1 - Math.exp(-128 / (JUP_CORTE_TAU * this.sr));
    let mov = false;
    for (let k = 0; k < 3; k++) {
      const cs = this.cS[k], ct = this.cT[k];
      if (cs === ct) continue;
      const r = Math.log(ct / cs);
      this.cS[k] = Math.abs(r) < 1e-4 ? ct : cs * Math.exp(r * aC);
      mov = true;
    }
    if (mov) this.coefs();
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nc = out.length, sr = this.sr;
    /* Sin entrada, un segundo y se calla. Lo que quede sonando en los filtros
       y en los previos ya ha tenido ese segundo para apagarse. */
    const vacio = !inp || !inp.length;
    if (!vacio) this.vacio = 0;
    else if ((this.vacio += n) > JUP_DORMIR * sr) {
      for (let c = 0; c < nc; c++) out[c].fill(0);
      /* Al dormirse, el visor se entera una vez de que no suena nada: si no,
         se quedaría enseñando el último pico. */
      if (this.vacio - n <= JUP_DORMIR * sr) {
        for (let i = 0; i < JUP_NB; i++) { this.B[i].pk = 0; this.niv[i] = -120; }
        this.port.postMessage(this.niv);
      }
      return true;
    }
    const iL = vacio ? null : inp[0], iR = vacio ? null : (inp.length > 1 ? inp[1] : inp[0]);
    /* Los cruces se deslizan en escala logarítmica. (6u) Un paso al empezar
       cada celda de 128 contada desde la trama 0 (`cruces`): por bloque, con 64
       iban el doble de deprisa que con 128 (lo que exporta). La trama sólo se
       lee mientras se deslizan. */
    const fT = this.cS[0] !== this.cT[0] || this.cS[1] !== this.cT[1] || this.cS[2] !== this.cT[2] ? currentFrame : -1;
    const meT = this.hay ? 1 : Math.max(0, Math.min(1, this.p.mix));
    const ogT = Math.pow(10, Math.max(-24, Math.min(12, this.p.out)) / 20);
    for (const B of this.B) {
      const E = B.e, w = B.w, cur = B.cur;
      for (let k = 0; k < E.length; k++) if (k === cur || w[k] > 0) E[k].bloque(B, k === cur);
      B.pkB = 0;
    }
    const aS = this.aS, dR = this.dR, BB = this.B;
    const O0 = out[0], O1 = nc > 1 ? out[1] : null;
    let suma = 0;
    /* (B3) Por trozos de hasta JUP_TROZO y, dentro, por pasos: el árbol (las
       bandas, sus esperas y la seca), cada banda entera y la mezcla. Sale lo
       mismo que muestra a muestra: el árbol no depende de lo que sale de las
       bandas, ni una banda de otra, y cada estado ve sus muestras en orden. */
    for (let a0 = 0; a0 < n; a0 += JUP_TROZO) {
      const m = Math.min(JUP_TROZO, n - a0), T = this.bufs();
      /* Los cruces se deslizan en escala logarítmica. (6u) Un paso al empezar
         cada celda de 128 contada desde la trama 0 (`cruces`): por bloque,
         con 64 iban el doble de deprisa que con 128 (lo que exporta). La
         trama sólo se lee mientras se deslizan. El árbol se corta ahí. */
      let a = 0;
      if (fT >= 0) for (let j = 0; j < m; j++) if ((fT + a0 + j) % 128 === 0) { if (j > a) this.arbol(iL, iR, a0, a, j, T); this.cruces(); a = j; }
      this.arbol(iL, iR, a0, a, m, T);
      for (let i = 0; i < JUP_NB; i++) this.banda(BB[i], i, m, T);
      if (this.w) { suma += this.wasmMezcla(m, meT, ogT, O0, O1, a0); continue; }
      const SL = T.seca[0], SR = T.seca[1];
      for (let j = 0; j < m; j++) {
        let wL = 0, wR = 0;
        for (let i = 0; i < JUP_NB; i++) {
          const B = BB[i], xdL = T.xd[i][0][j], xdR = T.xd[i][1][j], yL = T.y[i][0][j], yR = T.y[i][1][j];
          const mz = B.mz += (B.m - B.mz) * aS;
          const oL = xdL + (yL - xdL) * mz, oR = xdR + (yR - xdR) * mz;
          const aL = oL < 0 ? -oL : oL, aR = oR < 0 ? -oR : oR;
          if (aL > B.pkB) B.pkB = aL;
          if (aR > B.pkB) B.pkB = aR;
          let sg = B.sg;
          if (sg !== B.sgT) B.sg = sg = sg < B.sgT ? Math.min(B.sgT, sg + dR) : Math.max(B.sgT, sg - dR);
          wL += oL * sg; wR += oR * sg;
        }
        const dL = SL[j], dRs = SR[j];
        const me = this.me += (meT - this.me) * aS, og = this.og += (ogT - this.og) * aS;
        const yL = (dL + (wL - dL) * me) * og, yR = (dRs + (wR - dRs) * me) * og;
        O0[a0 + j] = yL; if (O1) O1[a0 + j] = yR;
        suma += yL + yR;
      }
    }
    /* Un NaN que entra por donde sea se queda a vivir en los filtros: se
       comprueba una vez por bloque, y si ha entrado, todo a cero. */
    if (!Number.isFinite(suma)) {
      this.limpiar();
      for (let c = 0; c < nc; c++) out[c].fill(0);
    }
    /* El pico de cada banda cae a 24 dB por segundo, y se manda cada ocho
       bloques: el visor no necesita más. */
    const caida = Math.pow(10, -1.2 * n / sr);
    for (let i = 0; i < JUP_NB; i++) { const B = BB[i]; B.pk = Math.max(B.pkB, B.pk * caida); }
    if ((this.cuenta = (this.cuenta + 1) & 7) === 0) {
      for (let i = 0; i < JUP_NB; i++) this.niv[i] = 20 * Math.log10(Math.max(1e-6, BB[i].pk));
      this.port.postMessage(this.niv);
    }
    return true;
  }
}
registerProcessor('jupiter-proc', JupiterProcessor);

