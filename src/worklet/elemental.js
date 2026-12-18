
/* ==========================================================================
   ELEMENTAL · EL MOTOR · Elements de Mutable Instruments, compilado
   Copyright 2014 Emilie Gillet — el código de Elements y de stmlib, de
   github.com/pichenettes/eurorack (commit f4cfa76) y
   github.com/pichenettes/stmlib (commit d18def8), con licencia MIT:
     Permission is hereby granted, free of charge, to any person obtaining a
     copy of this software and associated documentation files (the
     "Software"), to deal in the Software without restriction, including
     without limitation the rights to use, copy, modify, merge, publish,
     distribute, sublicense, and/or sell copies of the Software, and to
     permit persons to whom the Software is furnished to do so, subject to
     the following conditions: The above copyright notice and this permission
     notice shall be included in all copies or substantial portions of the
     Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
   Copyright 2026 Labsubs — su envoltorio para DAWning (GPL-3.0-only). El
   código fuente del envoltorio y cómo se compila están en
   `_fuentes/elements-wasm/`, con su LEEME.
   Qué es: `Voice` (los tres excitadores —ARCO, SOPLO y GOLPE— con su
   envolvente, el tubo y el difusor, y los tres resonadores —el MODAL de 52
   modos, la CUERDA y las CUERDAS—), `OminousVoice` (el sintetizador escondido
   del módulo) y la `Reverb`, sin tocar, en WebAssembly. Lo único reescrito
   es `Part::Process`, copiado en `elem_bloque` con hasta CUATRO voces, cada
   una con su Patch, su nota, su fuerza y su puerta, y una sola reverb.
   Con una voz sale lo mismo que el módulo, muestra a muestra (lo comprueba
   `probar_elemental` contra `Part` compilado a pelo).
   CÓMO SUENA AQUÍ:
     · el motor va SIEMPRE a 32 kHz y por bloques de 16, como el módulo; la
       salida se convierte a la del contexto con `PkdSRC`, que no retrasa;
     · una nota entra al principio del bloque más cercano (a 0,25 ms);
     · la puerta del módulo sólo se lee por bloque: una nota que pisa a otra
       en la misma voz baja la puerta un bloque, que es lo que hace falta
       para que el excitador vuelva a arrancar;
     · la salida izquierda es la AUX del módulo y la derecha la MAIN.
   ========================================================================== */
let ELM_MODULO = null;
function elmModulo() { return ELM_MODULO || (ELM_MODULO = new WebAssembly.Module(b64urlBytes(ELM_WASM_B64))); }
const ELM_SEMILLA_RNG = 0x5eed1e5;
/* Lo que el módulo lee de su número de serie (`Part::Seed`): de cada
   Unidad sale su modulación del resonador, la difusión y el paso bajo de la
   reverb y la firma del excitador. */
function elmSemilla(u) { return (0x9e3779b9 * ((u | 0) + 1)) >>> 0; }

/* Una instancia del motor, con sus vistas sobre la memoria. */
class ElmMotor {
  constructor(unidad) {
    const x = this.x = new WebAssembly.Instance(elmModulo(), {}).exports;
    x.__wasm_call_ctors();
    this.N = x.elem_n();
    this.iniciar(unidad);
  }
  iniciar(unidad) {
    const x = this.x;
    x.elem_init(ELM_SEMILLA_RNG);
    this.unidad(unidad);
    this.vistas();
  }
  unidad(u) {
    this.u = u | 0;
    this.x.elem_semilla(elmSemilla(this.u));
    if (this.mem !== this.x.memory.buffer) this.vistas();
    const s = new Float32Array(this.x.memory.buffer, this.x.elem_sem(), 5);
    this.sem = Float32Array.from(s);
  }
  vistas() {
    const x = this.x, mem = this.mem = x.memory.buffer, N = this.N;
    this.P = []; for (let v = 0; v < 4; v++) this.P.push(new Float32Array(mem, x.elem_patch(v), 20));
    this.G = new Float32Array(mem, x.elem_glob(), 4);
    this.M = new Float32Array(mem, x.elem_main(), N);
    this.A = new Float32Array(mem, x.elem_aux(), N);
    this.EB = new Float32Array(mem, x.elem_ent_blow(), N);
    this.ES = new Float32Array(mem, x.elem_ent_strike(), N);
  }
  /* La Patch de una voz desde los mandos (de 0 a 1, ya modulados): las
     cotas son las de `CvScaler::Read`. */
  patch(v, q) {
    const P = this.P[v], s = this.sem, c = (x, hi) => x < 0 ? 0 : x > hi ? hi : x;
    P[0] = c(q.env, 1); P[1] = c(q.arN, 1); P[2] = c(q.arT, 0.9995);
    P[3] = c(q.soN, 1); P[4] = c(q.soF, 0.9995); P[5] = c(q.soT, 0.9995);
    P[6] = c(q.goN, 1); P[7] = c(q.goM, 0.9995); P[8] = c(q.goT, 0.995);
    P[9] = s[4];
    P[10] = c(q.geo, 0.9995); P[11] = c(q.bri, 0.9995); P[12] = c(q.amo, 0.9995); P[13] = c(q.pos, 0.9995);
    P[14] = s[0]; P[15] = s[1]; P[16] = s[2]; P[17] = s[3]; P[18] = q.spc; P[19] = 0;
  }
  global(space) { const G = this.G; G[0] = space; G[1] = this.sem[2]; G[2] = this.sem[3]; }
  sano() {
    const M = this.M, A = this.A;
    for (let i = 0; i < M.length; i++) if (!(M[i] === M[i]) || !(A[i] === A[i])) return false;
    return true;
  }
}

/* Los destinos y los orígenes de la matriz de Elemental. Los índices son
   datos guardados en el proyecto: lo nuevo va AL FINAL. */
const ELM_D_TONO = 1, ELM_D_ENV = 2, ELM_D_ARN = 3, ELM_D_ART = 4, ELM_D_SON = 5, ELM_D_SOF = 6,
  ELM_D_SOT = 7, ELM_D_GON = 8, ELM_D_GOM = 9, ELM_D_GOT = 10, ELM_D_GEO = 11, ELM_D_BRI = 12,
  ELM_D_AMO = 13, ELM_D_POS = 14, ELM_D_SPC = 15, ELM_D_L1R = 16, ELM_D_L2R = 17, ELM_D_L3R = 18,
  ELM_D_FUE = 19;
const ELM_DEF = { env: 100, arN: 0, arT: 50, soN: 0, soF: 50, soT: 50, goN: 80, goM: 50, goT: 50,
  mdl: 0, geo: 20, bri: 50, amo: 25, pos: 30, oct: 0, fino: 0, voc: 1, vel: 50, mpr: 48,
  spc: 50, frz: 0, uni: 0, vol: -6 };
(() => {
  const F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) {
    ELM_DEF['l' + i + 's'] = F[i - 1][0]; ELM_DEF['l' + i + 'sy'] = 0;
    ELM_DEF['l' + i + 'r'] = F[i - 1][1]; ELM_DEF['l' + i + 'dv'] = F[i - 1][2];
  }
  for (let k = 1; k <= RV_RANURAS; k++) {
    ELM_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; ELM_DEF['m' + k + 'd'] = 0;
    ELM_DEF['m' + k + 'a'] = 0; ELM_DEF['m' + k + 'x'] = 3;
  }
})();

class ElmVoz {
  constructor() {
    this.on = false; this.gate = false; this.id = null; this.edad = 0; this.suelta = 0;
    this.nota = 60; this.vel = 0.8; this.rnd = 0; this.retrig = 0;
    mpeVozCero(this);
  }
}

class ElementalProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, ELM_DEF); this.p.bpm = 120;
    this.m = new ElmMotor(0);
    this.N = this.m.N;
    this.v = []; for (let i = 0; i < 4; i++) this.v.push(new ElmVoz());
    this.n = 0; this.q = [];
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false;
    this.bL = new Float32Array(this.N); this.bR = new Float32Array(this.N);
    this.pos = this.N; this.e = 0; this.f0 = -1;
    this.fade = 1; this.corte = false;
    this.quieto = 0; this.duerme = false;
    this.q01 = {};
    this.src = sampleRate !== ELM_FS ? new PkdSRC(ELM_FS, sampleRate) : null;
    this.modelo = -1; this.voces = -1;
    this.compilarMatriz();
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        this.p[m.k] = m.v;
        const k = m.k;
        if (k === 'uni') this.m.unidad(Math.round(+m.v || 0));
        if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
        if (k === 'frz' && +m.v > 0.5) this.duerme = false;
        return;
      }
      if (m.t === 'on' || m.t === 'off' || m.t === 'x') { this.q.push(m); if (m.t === 'on') this.duerme = false; return; }
      if (m.t === 'panic') { this.q.length = 0; this.corte = true; }
    };
  }
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = +p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    this.mLfo = r[ELM_D_L1R] !== undefined || r[ELM_D_L2R] !== undefined || r[ELM_D_L3R] !== undefined;
  }
  /* Envoltorio pequeño y el cuerpo en `modAtE`, con el valor por `this.mdA`
     (ver el de Surgeon, 30-nov-2026). */
  modAt(dst, v) {
    const a = this.mdA || (this.mdA = new Float64Array(4));
    this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 9 ? this.__susS || 0 : !v ? 0 : s === 3 ? v.vel * 2 - 1 : s === 4 ? (v.nota - 60) / 24 : s === 5 ? v.rnd : mpeFuente(this, v, s - 6);
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  lfos(dt) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
    let r1 = p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.hayRutas && this.mLfo) {
      const q1 = this.modAt(ELM_D_L1R, null), q2 = this.modAt(ELM_D_L2R, null), q3 = this.modAt(ELM_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  /* El reparto de notas: con una voz, la última manda (y si pisa a otra, la
     puerta baja un bloque); con varias, la que lleva más tiempo suelta y, si
     no hay ninguna, la más vieja. */
  evento(e) {
    if (e.t === 'x') { mpeVozX(this.v, e); return; }
    const nv = this.nVoces();
    if (e.t === 'off') {
      for (let i = 0; i < 4; i++) { const v = this.v[i]; if (v.gate && v.id === e.id) { v.gate = false; v.suelta = ++this.n; } }
      return;
    }
    let v = null;
    if (nv === 1) v = this.v[0];
    else {
      for (let i = 0; i < nv; i++) { const x = this.v[i]; if (!x.gate && (!v || x.suelta < v.suelta)) v = x; }
      if (!v) { for (let i = 0; i < nv; i++) { const x = this.v[i]; if (!v || x.edad < v.edad) v = x; } }
    }
    if (v.gate) v.retrig = 1;
    v.on = true; v.gate = true; v.id = e.id; v.edad = ++this.n;
    v.nota = e.p; v.vel = Math.max(0, Math.min(1, e.v / 127)); v.rnd = Math.random(); mpeVozCero(v);
  }
  nVoces() { return Math.max(1, Math.min(4, Math.round(+this.p.voc) || 1)); }
  /* Un bloque del motor: 16 muestras a 32 kHz. */
  bloque() {
    const m = this.m, x = m.x, N = this.N, e0 = this.e, p = this.p;
    if (this.corte && this.fade <= 0) {
      m.iniciar(Math.round(+p.uni || 0));
      for (const v of this.v) { v.gate = false; v.on = false; v.id = null; v.retrig = 0; }
      this.corte = false; this.fade = 1; this.modelo = -1; this.voces = -1;
    }
    if (this.q.length && !this.corte) {
      const q = this.q; let w = 0;
      /* (18-dic-2026) Ordenar sólo si hace falta: sort deja basura en cada
         bloque, y casi siempre ya están en orden (o hay una sola). */
      let enOrden = true; for (let k = 1; k < q.length; k++) if (q[k - 1].f > q[k].f) { enOrden = false; break; }
      if (!enOrden) q.sort((a, b) => a.f - b.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        const t = (ev.f - this.f0) * ELM_FS / sampleRate;
        if (t >= e0 + N / 2) { q[w++] = ev; continue; }      // al bloque más cercano
        this.evento(ev);
      }
      q.length = w;
    }
    const nv = this.nVoces();
    let algo = this.corte || p.frz > 0.5;
    for (let i = 0; i < nv; i++) if (this.v[i].gate) algo = true;
    if (algo) { this.quieto = 0; this.duerme = false; }
    if (this.duerme) { this.bL.fill(0); this.bR.fill(0); this.e += N; this.pos = 0; return; }
    const mdl = Math.max(0, Math.min(3, Math.round(+p.mdl) || 0));
    if (mdl !== this.modelo) { x.elem_modelo(mdl); this.modelo = mdl; }
    if (nv !== this.voces) {
      x.elem_voces(nv); this.voces = nv;
      for (let i = nv; i < 4; i++) { const v = this.v[i]; v.gate = false; v.on = false; v.id = null; }
    }
    const dt = N / ELM_FS, hay = this.hayRutas;
    this.lfos(dt);
    const pc = k => (+p[k] || 0) / 100;
    const q = this.q01, sens = pc('vel');
    const oct = (Math.round(+p.oct) || 0) * 12 + (+p.fino || 0) / 100, rw = mpeRangoW(p) * 12;
    const mq = N * sampleRate / ELM_FS;
    for (let i = 0; i < nv; i++) {
      const v = this.v[i];
      mpeVozTramo(v, mq);
      const mm = d => hay ? this.modAt(d, v) : 0;
      q.env = pc('env') + mm(ELM_D_ENV);
      q.arN = pc('arN') + mm(ELM_D_ARN); q.arT = pc('arT') + mm(ELM_D_ART);
      q.soN = pc('soN') + mm(ELM_D_SON); q.soF = pc('soF') + mm(ELM_D_SOF); q.soT = pc('soT') + mm(ELM_D_SOT);
      q.goN = pc('goN') + mm(ELM_D_GON); q.goM = pc('goM') + mm(ELM_D_GOM); q.goT = pc('goT') + mm(ELM_D_GOT);
      q.geo = pc('geo') + mm(ELM_D_GEO); q.bri = pc('bri') + mm(ELM_D_BRI);
      q.amo = pc('amo') + mm(ELM_D_AMO); q.pos = pc('pos') + mm(ELM_D_POS);
      q.spc = pc('spc');
      m.patch(i, q);
      let f = 0.5 + sens * (v.vel - 0.5) + mm(ELM_D_FUE);
      f = f < 0 ? 0 : f > 1 ? 1 : f;
      const nota = v.nota + oct + mm(ELM_D_TONO) * 24 + (v.xbs ? v.xbs * rw : 0);
      const g = v.gate && !v.retrig ? 1 : 0;
      x.elem_nota(i, nota, f, g, 0);
      if (v.retrig) v.retrig = 0;
    }
    let sp = pc('spc') + (hay ? this.modAt(ELM_D_SPC, null) : 0);
    sp = sp < 0 ? 0 : sp > 1 ? 1 : sp;
    m.global(p.frz > 0.5 ? 2 : sp);
    x.elem_bloque(N);
    if (x.memory.buffer !== m.mem) m.vistas();
    if (!m.sano()) { x.elem_panico(); m.M.fill(0); m.A.fill(0); }
    const M = m.M, A = m.A, bL = this.bL, bR = this.bR;
    const g = Math.pow(10, (+p.vol || 0) / 20);
    let f = this.fade, pico = 0;
    const kf = this.corte ? 1 / (0.008 * ELM_FS) : 0;
    for (let j = 0; j < N; j++) {
      const gg = g * f;
      bL[j] = A[j] * gg; bR[j] = M[j] * gg;
      const a = Math.abs(A[j]) + Math.abs(M[j]); if (a > pico) pico = a;
      if (kf) f = Math.max(0, f - kf);
    }
    this.fade = f;
    /* Sin puerta, sin congelar y sin nada que se oiga durante dos segundos, se
       duerme: no calcula hasta la nota siguiente. */
    if (!algo) { if (pico < 1e-6) { if (++this.quieto > 2 * ELM_FS / N) this.duerme = true; } else this.quieto = 0; }
    this.e += N; this.pos = 0;
  }
  gen(L, R, k) {
    const N = this.N;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const n = Math.min(k - j, N - this.pos), p = this.pos;
      for (let q = 0; q < n; q++) { L[j + q] = this.bL[p + q]; R[j + q] = this.bR[p + q]; }
      j += n; this.pos += n;
    }
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0];
    if (this.f0 < 0) this.f0 = currentFrame;
    if (!this.src) this.gen(L, R, L.length);
    else this.src.saca(L, R, L.length, this.genF || (this.genF = (l, r, k) => this.gen(l, r, k)));   // (18-dic) la función, una vez
    return true;
  }
}
registerProcessor('elemental-proc', ElementalProcessor);

