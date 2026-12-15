
/* ==========================================================================
   MATRIZ DE LOS MOTORES COMPILADOS · la de Raids para Bishop, Obi, Borg y
   Padsoniq (12-dic-2026, a petición de Lord Labsubs)
   Los cuatro llevan un motor ajeno compilado a WebAssembly, que no sabe de
   matrices. La matriz va aquí, por encima: los tres LFOs y las ocho ranuras
   de Raids —mismas formas, misma sincronía al tempo, mismo multiplicador
   (`mtxMult*`), mismos nombres de parámetro (`l1s`…, `m1s`…)— y, en cada
   bloque del motor, un valor por destino que cada procesador lleva a lo que
   su motor deja mover: un mando del motor, la inflexión de una voz, su
   ganancia. Los LFOs avanzan por bloques (los del motor: 32, 64 o 128
   muestras), como los de los que leen la matriz por tramos.
   ORÍGENES (índices guardados en el proyecto: los nuevos, al final):
     0-2 los LFOs; 3 la velocidad (−1…1); 4 la nota ((n − 60)/24); 5 un
     aleatorio por nota (0…1); 6 la rueda de modulación, 7 la presión de
     canal y 8 la expresión (0…1); 9-11 la inflexión, el deslizamiento y la
     presión de la nota (MPE); 12 el pedal de sostenido.
   Un destino que es de todo el instrumento (el corte del filtro de Bishop,
   cualquier mando de Obi o de Borg) lee los orígenes de nota en la ÚLTIMA
   nota tocada. Sin ninguna ranura puesta, `hay` es falso y nadie llama a
   nada.
   ========================================================================== */
const MW_SRC_N = 13;
class MtxW {
  /* `dL`: los índices de destino de la frecuencia de cada LFO en la lista
     de este instrumento. */
  constructor(dL) {
    const p = this.p = {}, F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
    for (let i = 1; i <= 3; i++) { p['l' + i + 's'] = F[i - 1][0]; p['l' + i + 'r'] = F[i - 1][1]; p['l' + i + 'sy'] = 0; p['l' + i + 'dv'] = F[i - 1][2]; }
    for (let k = 1; k <= RV_RANURAS; k++) { p['m' + k + 's'] = 0; p['m' + k + 'd'] = 0; p['m' + k + 'a'] = 0; p['m' + k + 'x'] = 3; }
    this.dL = dL || [];
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0; this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.c1 = 0; this.c2 = 0; this.c3 = 0;
    this.rueda = 0; this.pres = 0; this.expr = 0; this.ult = null; this.pr = null;
    this.rutas = []; this.hay = false; this.mLfo = false;
    this.compilar();
  }
  /* Un parámetro de la matriz o de sus LFOs; si no lo es, falso. */
  toma(k, v) {
    if (typeof k !== 'string' || k.length < 3 || k.length > 4) return false;
    const c0 = k.charCodeAt(0), c1 = k.charCodeAt(1);
    if (c0 === 108 && c1 >= 49 && c1 <= 51 && (k.length === 3 ? k[2] === 's' || k[2] === 'r' : k.slice(2) === 'sy' || k.slice(2) === 'dv')) { this.p[k] = +v || 0; return true; }
    if (c0 === 109 && c1 >= 49 && c1 <= 48 + RV_RANURAS && k.length === 3 && 'sdax'.includes(k[2])) { this.p[k] = +v || 0; this.compilar(); return true; }
    return false;
  }
  compilar() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hay = hay;
    this.mLfo = this.dL.some(d => r[d] !== undefined);
  }
  /* ¿Hay alguna ranura en este destino? */
  en(dst) { return this.rutas[dst] !== undefined; }
  /* El valor de un destino para una voz (`v`: {vel 0…1, nota, rnd, xbs,
     xss, xps}) o, sin ella, con la última nota. */
  val(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) return 0;
    if (!v) v = this.ult;
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const x = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 6 ? this.rueda : s === 7 ? this.pres : s === 8 ? this.expr : s === 12 ? (this.pr ? this.pr.__susS || 0 : 0)
        : !v ? 0 : s === 3 ? v.vel * 2 - 1 : s === 4 ? (v.nota - 60) / 24 : s === 5 ? v.rnd
        : s === 9 ? v.xbs || 0 : s === 10 ? v.xss || 0 : s === 11 ? v.xps || 0 : 0;
      acc += x * rs[i + 1];
    }
    return acc;
  }
  /* Los LFOs, `m` muestras: el valor de principio de tramo y la fase que
     avanza (lo de `lfos` de FourMS). */
  paso(m, bpm) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
    const b = bpm > 0 ? bpm : 120;
    let r1 = p.l1sy > 0.5 ? (b / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (b / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (b / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.mLfo) {
      const d = this.dL;
      const q1 = this.val(d[0], null), q2 = this.val(d[1], null), q3 = this.val(d[2], null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  reiniciar() { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; }
  /* Una nota nueva: lo que la matriz lee de ella. */
  voz(nota, vel) { const v = { nota, vel: Math.max(0, Math.min(1, vel / 127)), rnd: Math.random(), xb: 0, xs: 0, xp: 0, xbs: 0, xss: 0, xps: 0 }; this.ult = v; return v; }
}
/* ==========================================================================
   BISHOP · EL MOTOR · el de Dexed, compilado
   Copyright 2012 Google Inc. y 2016-2025 Pascal Gauthier — msfa, «music
   synthesizer for android», el motor FM de seis operadores (Apache-2.0):
     Licensed under the Apache License, Version 2.0 (the "License"); you may
     not use this file except in compliance with the License. You may obtain
     a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
     Unless required by applicable law or agreed to in writing, software
     distributed under the License is distributed on an "AS IS" BASIS,
     WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   Copyright 2013-2025 Pascal Gauthier — de Dexed (github.com/asb2m10/dexed,
   commit c314161), los motores MARK I y OPL y el filtro de salida (GPL-3.0
   o posterior).
   Copyright 2026 Labsubs — el envoltorio (GPL-3.0-only). El código fuente
   de todo lo que va en el binario y cómo se compila están en
   `_fuentes/bishop-wasm/`, con su LEEME.
   Qué es: `Dx7Note` (seis operadores, sus envolventes, el escalado por
   tecla, la envolvente de tono), el LFO y los controladores del DX7, sin
   tocar, en WebAssembly. Del procesador de Dexed se copian el reparto de
   voces, el modo MONO y el paso de cada voz a coma flotante. Lo que cambia:
   una voz que calla deja de calcularse, y las notas se sueltan por su
   identidad, no por su tecla.
   LA MATRIZ: tres LFOs y ocho ranuras, las de Raids (MATRIZ DE LOS MOTORES
   COMPILADOS). El motor deja mover, en cada voz y por bloque, su tono, su
   ganancia, el nivel de cada operador (sumado al de su envolvente, sin
   tocarla), la realimentación y las dos profundidades del LFO del DX7; y en
   el instrumento, el corte y la resonancia del filtro de salida.
   CÓMO SUENA AQUÍ:
     · a la frecuencia del contexto, por bloques de 64 (los de msfa); una
       nota, un cambio de rueda o de inflexión entran al principio del bloque
       más cercano (a 0,7 ms a 48 kHz, como en Dexed);
     · el patch son los 156 bytes de una voz del DX7 (VCED); llega entero
       (`patch`) y lo que suena lo toma en el bloque siguiente;
     · mono: la salida del motor va igual a los dos canales;
     · DORMIR: sin voces vivas, sin notas en la cola y un segundo sin oírse
       nada, no llama al motor hasta la nota siguiente.
   ========================================================================== */
let BSH_MODULO = null;
function bshModulo() { return BSH_MODULO || (BSH_MODULO = new WebAssembly.Module(b64urlBytes(BSH_WASM_B64))); }
const BSH_CTL = { bend: 0, mod: 1, at: 2, breath: 3, expr: 4 };
class BishopProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const x = this.x = new WebAssembly.Instance(bshModulo(), {}).exports;
    x.__wasm_call_ctors(); x.bsh_init(sampleRate);
    this.N = x.bsh_n();
    this.vistas();
    this.b = new Float32Array(this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = 1; this.gObj = 1;
    this.sucio = false; this.duerme = false; this.quieto = 0;
    this.corte = false; this.fade = 1;
    /* La presión y el deslizamiento por nota (MPE): el motor del DX7 sólo
       tiene presión y soplo de canal, así que manda la mayor de las notas. */
    this.xp = new Map(); this.xs = new Map();
    /* Las notas llegan con su identidad de la página o del MIDI del motor
       (cadenas); el motor de msfa las quiere enteras. */
    this.ids = new Map(); this.nid = 0;
    /* La matriz: lo que lee de cada nota, por su identidad en el motor. */
    this.mtx = new MtxW([14, 15, 16]); this.mtx.pr = this;
    this.vd = new Map(); this.mtxSucio = false; this.bpm = 120;
    this.fc = 1; this.fr = 0;
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'patch': this.P.set(m.v); this.sucio = true; return;
        case 'ctl': this.x.bsh_ctl(m.k, m.v | 0); if (m.k === 20) this.x.bsh_panico(); return;
        case 'fx': this.fc = +m.c; this.fr = +m.r; this.x.bsh_fx(this.fc, this.fr, 1); this.quieto = 0; return;
        case 'm':
          if (m.k === 'bpm') { if (+m.v > 0) this.bpm = +m.v; return; }
          if (m.k === 'lfoReset') { this.mtx.reiniciar(); return; }
          if (this.mtx.toma(m.k, m.v) && m.k[0] === 'm') this.mtxSucio = true;
          return;
        case 'vol': this.gObj = +m.v; return;
        case 'x': this.mtxCanal(m.k, +m.v); this.canal(m.k, +m.v); return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': case 'cc': case 'xn': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  vistas() {
    const x = this.x, m = this.mem = x.memory.buffer;
    this.P = new Uint8Array(m, x.bsh_patch(), 156);
    this.S = new Float32Array(m, x.bsh_salida(), this.N);
  }
  /* La rueda de tono (−1…1), la de modulación, la presión y la expresión (0…1). */
  canal(k, v) {
    const c = BSH_CTL[k];
    if (c === undefined) return;
    this.x.bsh_ctl(c, c === 0 ? Math.round((Math.max(-1, Math.min(1, v)) + 1) * 8191.5) : Math.round(Math.max(0, Math.min(1, v)) * 127));
  }
  /* La rueda, la presión de canal y la expresión, como orígenes de la matriz. */
  mtxCanal(k, v) {
    const c = Math.max(0, Math.min(1, v || 0));
    if (k === 'mod') this.mtx.rueda = c; else if (k === 'at') this.mtx.pres = c; else if (k === 'expr') this.mtx.expr = c;
  }
  mayor(M) { let a = 0; M.forEach(v => { if (v > a) a = v; }); return a; }
  evento(e) {
    const x = this.x;
    if (e.t === 'on') {
      const n = this.nid = (this.nid + 1) & 0x3fffffff;
      if (this.ids.size > 512) this.ids.delete(this.ids.keys().next().value);
      this.ids.set(e.id, n);
      const vel = Math.max(1, Math.min(127, Math.round(e.v) || 1));
      x.bsh_on(e.p | 0, vel, n);
      this.vd.set(n, this.mtx.voz(e.p | 0, vel));
      if (this.vd.size > 64) this.vd.delete(this.vd.keys().next().value);
      return;
    }
    const n = this.ids.get(e.id);
    if (e.t === 'off') {
      if (n === undefined) return;
      this.ids.delete(e.id);
      x.bsh_off(n);
      if (this.xp.delete(e.id)) this.canal('at', this.mayor(this.xp));
      if (this.xs.delete(e.id)) this.canal('breath', this.mayor(this.xs));
      return;
    }
    if (e.t === 'cc') { this.mtxCanal(e.k, +e.v); this.canal(e.k, +e.v); return; }
    if (e.t === 'xn') {
      if (n === undefined) return;
      const d = this.vd.get(n);
      if (d) { const w = +e.v || 0; if (e.k === 'b') d.xbs = w; else if (e.k === 's') d.xss = w; else if (e.k === 'p') d.xps = w; }
      if (e.k === 'b') x.bsh_expr(n, Math.round(8192 + Math.max(-1, Math.min(1, +e.v || 0)) * 8191), 0);
      else if (e.k === 'p') { this.xp.set(e.id, +e.v || 0); this.canal('at', this.mayor(this.xp)); }
      else if (e.k === 's') { this.xs.set(e.id, +e.v || 0); this.canal('breath', this.mayor(this.xs)); }
    }
  }
  /* La matriz, una vez por bloque y antes de calcularlo. Sin ranuras no hace
     nada; al quitar una, deja cada voz como la dejó su patch. */
  modular() {
    const M = this.mtx, x = this.x, P = this.P;
    if (this.mtxSucio) {
      this.mtxSucio = false;
      for (let k = 0; k < 16; k++) {
        x.bsh_voz_gan(k, 1); x.bsh_voz_tono(k, 0);
        for (let o = 0; o < 6; o++) x.bsh_voz_op(k, o, 0);
        if (x.bsh_voz_id(k) >= 0) x.bsh_voz_fb(k, P[135], P[139], P[140]);
      }
      x.bsh_fx(this.fc, this.fr, 1);
    }
    if (!M.hay) return;
    M.paso(this.N, this.bpm);
    const cl = (v, a, b) => v < a ? a : v > b ? b : v;
    if (M.en(12) || M.en(13)) x.bsh_fx(cl(this.fc + M.val(12, null), 0, 1), cl(this.fr + M.val(13, null), 0, 1), 1);
    const dT = M.en(1), dV = M.en(2), dF = M.en(9), dP = M.en(10), dA = M.en(11);
    let dO = 0; for (let o = 0; o < 6; o++) if (M.en(3 + o)) dO |= 1 << o;
    if (!(dT || dV || dO || dF || dP || dA)) return;
    for (let k = 0; k < 16; k++) {
      const id = x.bsh_voz_id(k);
      if (id < 0) continue;
      const v = this.vd.get(id) || M.ult;
      if (dT) x.bsh_voz_tono(k, M.val(1, v) * 24);
      if (dV) x.bsh_voz_gan(k, Math.max(0, 1 + M.val(2, v)));
      if (dO) for (let o = 0; o < 6; o++) if (dO & (1 << o)) x.bsh_voz_op(k, o, M.val(3 + o, v) * 36);
      if (dF || dP || dA) x.bsh_voz_fb(k,
        dF ? cl(Math.round(P[135] + M.val(9, v) * 7), 0, 7) : P[135],
        dP ? cl(Math.round(P[139] + M.val(10, v) * 99), 0, 99) : P[139],
        dA ? cl(Math.round(P[140] + M.val(11, v) * 99), 0, 99) : P[140]);
    }
  }
  /* Un bloque de msfa: 64 muestras. */
  bloque() {
    const N = this.N, x = this.x, e0 = this.e;
    if (this.corte && this.fade <= 0) {
      x.bsh_panico(); this.xp.clear(); this.xs.clear(); this.ids.clear();
      this.canal('at', 0); this.canal('breath', 0);
      this.corte = false; this.fade = 1;
    }
    /* El patch, antes que las notas: una nota que llega con su voz nueva
       tiene que empezar con ella. */
    if (this.sucio) { x.bsh_aplicar(); this.sucio = false; }
    if (this.q.length && !this.corte) {
      const q = this.q; let w = 0;
      q.sort((a, b) => a.f - b.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        if (ev.f - this.f0 >= e0 + N / 2) { q[w++] = ev; continue; }      // al bloque más cercano
        this.evento(ev);
      }
      q.length = w;
    }
    if (this.duerme) { this.g = this.gObj; this.e += N; this.pos = 0; return; }
    if (this.mtx.hay || this.mtxSucio) this.modular();
    const vivas = x.bsh_bloque();
    if (x.memory.buffer !== this.mem) this.vistas();
    const S = this.S, b = this.b;
    const g0 = this.g, g1 = this.gObj, dg = (g1 - g0) / N;
    let f = this.fade, pico = 0;
    const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
    for (let j = 0; j < N; j++) {
      const s = S[j];
      if (!(s === s)) { x.bsh_panico(); b.fill(0); pico = 0; break; }
      b[j] = s * (g0 + dg * j) * f;
      const a = s < 0 ? -s : s; if (a > pico) pico = a;
      if (kf) f = Math.max(0, f - kf);
    }
    this.g = g1; this.fade = f;
    /* Sin voces, sin nada en la cola y un segundo sin oírse, a dormir. */
    if (vivas === 0 && !this.q.length && !this.corte) {
      if (pico < 1e-7) { if (++this.quieto > sampleRate / N) { this.duerme = true; b.fill(0); } }
      else this.quieto = 0;
    } else this.quieto = 0;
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
      else for (let q = 0; q < n; q++) { const v = b[p + q]; L[j + q] = v; R[j + q] = v; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('bishop-proc', BishopProcessor);
/* El binario de `_fuentes/retrochips-wasm/retrochips.wasm`, en base64 sin relleno. */
