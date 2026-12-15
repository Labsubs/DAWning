/* ==========================================================================
   RETROCHIPS · EL MOTOR · el de CRT-4, compilado
   Copyright 2026 devrvega — CRT-4 (github.com/devrvega/CRT-4, commit
   661fc79, GPL-3.0-only): las nueve consolas, sus motores, sus sonidos y
   kits, el conductor de cuadros, los efectos y la salida de cada una, y el
   banco de muestras que su programa sintetiza. Sobre LCD-4, IND-1 y AMB-1
   (Charles Vestal, github.com/charlesvestal/fm1-amb) y Felucca (Leo
   Kuroshita, Hügelton Instruments, github.com/hugelton/Felucca), GPL-3.0-only.
   Las ondas combinadas del SID son las que muestreó reSID de un 6581 y un
   8580 de verdad (Dag Lem, github.com/libsidplayfp/resid, GPL-2.0 o
   posterior, usadas bajo GPL-3.0), tal como las empaqueta Melodee (Kerem
   Kilic, github.com/keremimo/melodee).
   Copyright 2026 Labsubs — el envoltorio (GPL-3.0-only). El código fuente de
   todo lo que va en el binario y cómo se compila están en
   `_fuentes/retrochips-wasm/`, con su LEEME.
   CÓMO SUENA AQUÍ:
     · el motor corre a 44,1 kHz, la suya, en trozos de 32 muestras, y se
       lleva a la del contexto con un sinc enventanado; una nota o un cambio
       de rueda entran al principio del bloque de 64 más cercano;
     · la consola, el sonido y los mandos llegan juntos (`est`), y se aplican
       ANTES que las notas del bloque: una nota que llega con su sonido nuevo
       empieza con él;
     · DORMIR: sin voces vivas, sin ecos en cola, sin notas en la cola y un
       segundo sin oírse nada, no llama al motor hasta la nota siguiente.
   ========================================================================== */
/* LA MATRIZ (12-dic-2026): tres LFO y ocho ranuras, por bloques de 64,
   como Elemental. Los orígenes de nota son los de la última nota tocada (las
   voces viven dentro del motor) y los destinos se llevan al motor en su
   escala, 0…100, sólo cuando cambian; el tono y el volumen, en continuo.
   Dormido, los LFO se paran: no hay nada que oír, y despierto sigue donde
   estaba. Los índices son datos guardados: lo nuevo, AL FINAL. */
const RTC_D_TONO = 1, RTC_D_K1 = 2, RTC_D_FX1 = 6, RTC_D_PAN = 10, RTC_D_ENV = 11, RTC_D_VOL = 12,
  RTC_D_L1R = 13, RTC_D_L2R = 14, RTC_D_L3R = 15;
const RTC_MOD_DEF = {};
(() => {
  const F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) {
    RTC_MOD_DEF['l' + i + 's'] = F[i - 1][0]; RTC_MOD_DEF['l' + i + 'sy'] = 0;
    RTC_MOD_DEF['l' + i + 'r'] = F[i - 1][1]; RTC_MOD_DEF['l' + i + 'dv'] = F[i - 1][2];
  }
  for (let k = 1; k <= RV_RANURAS; k++) {
    RTC_MOD_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; RTC_MOD_DEF['m' + k + 'd'] = 0;
    RTC_MOD_DEF['m' + k + 'a'] = 0; RTC_MOD_DEF['m' + k + 'x'] = 3;
  }
})();
let RTC_MODULO = null;
function rtcModulo() { return RTC_MODULO || (RTC_MODULO = new WebAssembly.Module(b64urlBytes(RTC_WASM_B64))); }
class RetrochipsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const x = this.x = new WebAssembly.Instance(rtcModulo(), {}).exports;
    x.rc_init(sampleRate);
    this.N = 64;
    this.vistas();
    this.bl = new Float32Array(this.N); this.br = new Float32Array(this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = 1; this.gObj = 1;
    this.est = null; this.con = -1; this.snd = -1; this.sucio = false;
    this.duerme = false; this.quieto = 0;
    this.corte = false; this.fade = 1;
    this.fino = 0; this.pb = 2; this.bend = 0;
    /* La matriz: los LFO, lo que manda cada destino y lo último que se le dio
       al motor (`ya`, −1 = nada aún), la base de cada uno (`base`). */
    this.p = Object.assign({}, RTC_MOD_DEF); this.p.bpm = 120;
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false;
    this.base = new Float64Array(12); this.ya = new Int16Array(12).fill(-1);
    this.mt = 0; this.mg = 1; this.m0 = 1;
    this.vel = 0.8; this.nota = 60; this.rnd = 0; this.rueda = 0;
    this.compilarMatriz();
    /* Las notas llegan con su identidad de la página o del MIDI del motor
       (cadenas); el motor las quiere enteras. */
    this.ids = new Map(); this.nid = 0;
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'est': this.est = m.v; this.sucio = true; this.duerme = false; this.quieto = 0; return;
        case 'bpm': if (+m.v > 0) { this.x.rc_tempo(Math.round(+m.v)); this.p.bpm = +m.v; } return;
        case 'vol': this.gObj = +m.v; return;
        case 'x': this.canal(m.k, +m.v); return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': case 'cc': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  vistas() {
    const x = this.x, m = this.mem = x.memory.buffer;
    this.L = new Float32Array(m, x.rc_sal_l(), 1024);
    this.R = new Float32Array(m, x.rc_sal_r(), 1024);
  }
  /* La inflexión (−1…1, por su rango en semitonos) y la rueda de modulación
     (0…1, el vibrato del conductor). */
  canal(k, v) {
    if (k === 'bend') { this.bend = Math.max(-1, Math.min(1, v)) || 0; this.afinar(); }
    else if (k === 'mod') { this.rueda = Math.max(0, Math.min(1, v)) || 0; this.x.rc_rueda_ex(this.rueda); }
  }
  afinar() { this.x.rc_afinar(this.fino + this.bend * this.pb * 100 + this.mt); }
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = +p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!(dst > 0 && dst <= RTC_D_L3R)) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    this.mLfo = r[RTC_D_L1R] !== undefined || r[RTC_D_L2R] !== undefined || r[RTC_D_L3R] !== undefined;
  }
  modAt(dst) {
    const rs = this.rutas[dst];
    if (rs === undefined) return 0;
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const v = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 3 ? this.vel * 2 - 1 : s === 4 ? (this.nota - 60) / 24 : s === 5 ? this.rnd : s === 6 ? this.rueda : 0;
      acc += v * rs[i + 1];
    }
    return acc;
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
      const q1 = this.modAt(RTC_D_L1R), q2 = this.modAt(RTC_D_L2R), q3 = this.modAt(RTC_D_L3R);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  /* Los destinos al motor: los mandos, los efectos, el panorama y el envío en
     su escala entera (sólo si cambian), el tono en centésimas y el volumen
     como ganancia (±24 dB a tope). */
  modular() {
    const x = this.x, b = this.base, ya = this.ya, R = this.rutas;
    for (let d = RTC_D_K1; d <= RTC_D_ENV; d++) {
      const i = d - RTC_D_K1;
      const v = Math.max(0, Math.min(100, Math.round(b[i] + (R[d] !== undefined ? this.modAt(d) * 100 : 0))));
      if (v === ya[i]) continue;
      ya[i] = v;
      if (i < 4) x.rc_mando(i, v); else if (i < 8) x.rc_efecto(i - 4, v); else x.rc_pista(i === 8 ? 2 : 3, v);
    }
    const mt = R[RTC_D_TONO] !== undefined ? this.modAt(RTC_D_TONO) * 2400 : 0;
    if (mt !== this.mt) { this.mt = mt; this.afinar(); }
    this.mg = R[RTC_D_VOL] !== undefined ? Math.pow(10, Math.max(-1, Math.min(1, this.modAt(RTC_D_VOL))) * 1.2) : 1;
  }
  aplicar() {
    const x = this.x, s = this.est;
    this.sucio = false;
    if (!s) return;
    const con = s.con | 0, snd = s.snd | 0;
    if (con !== this.con) { x.rc_consola(con); this.con = con; this.snd = -1; this.ids.clear(); }
    if (snd !== this.snd) { x.rc_sonido(snd); this.snd = snd; this.ids.clear(); }
    const b = this.base, ya = this.ya;
    for (let k = 0; k < 4; k++) {
      b[k] = +s.k[k] || 0; b[4 + k] = +s.fx[k] || 0;
      x.rc_mando(k, ya[k] = Math.round(b[k]) | 0); x.rc_efecto(k, ya[4 + k] = Math.round(b[4 + k]) | 0);
    }
    b[8] = +s.pan || 0; b[9] = +s.env || 0;
    x.rc_pista(3, ya[9] = Math.round(b[9]) | 0); x.rc_pista(2, ya[8] = Math.round(b[8]) | 0); x.rc_pista(4, Math.round(+s.gli) | 0);
    x.rc_sensib((+s.sens || 0) / 100);
    this.fino = +s.fino || 0; this.pb = +s.pb || 0;
    if (s.m) { Object.assign(this.p, s.m); this.compilarMatriz(); }
    if (!this.hayRutas) { this.mt = 0; this.mg = 1; }
    this.afinar();
  }
  evento(e) {
    const x = this.x;
    if (e.t === 'on') {
      const n = this.nid = (this.nid % 0x3fffffff) + 1;
      if (this.ids.size > 512) this.ids.delete(this.ids.keys().next().value);
      this.ids.set(e.id, n);
      this.nota = e.p | 0; this.vel = Math.max(0, Math.min(1, e.v / 127)); this.rnd = Math.random();
      if (this.hayRutas) this.modular();
      x.rc_on(e.p | 0, Math.max(1, Math.min(127, Math.round(e.v) || 1)), n);
      return;
    }
    if (e.t === 'off') {
      const n = this.ids.get(e.id);
      if (n === undefined) return;
      this.ids.delete(e.id);
      x.rc_off(n);
      return;
    }
    if (e.t === 'cc') this.canal(e.k, +e.v);
  }
  /* Un bloque: 64 muestras. */
  bloque() {
    const N = this.N, x = this.x, e0 = this.e;
    if (this.corte && this.fade <= 0) {
      x.rc_panico(); this.ids.clear();
      this.corte = false; this.fade = 1;
    }
    /* El sonido, antes que las notas: una nota que llega con su sonido nuevo
       tiene que empezar con él. */
    if (this.sucio) this.aplicar();
    /* La matriz, antes que las notas: una nota empieza con lo que manda. */
    if (!this.duerme) { this.lfos(N / sampleRate); if (this.hayRutas) this.modular(); else this.mg = 1; }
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
    if (this.duerme) { this.g = this.gObj; this.m0 = this.mg; this.e += N; this.pos = 0; return; }
    x.rc_bloque(N);
    if (x.memory.buffer !== this.mem) this.vistas();
    const L = this.L, R = this.R, bl = this.bl, br = this.br;
    const g0 = this.g * this.m0, g1 = this.gObj * this.mg, dg = (g1 - g0) / N;
    let f = this.fade, pico = 0;
    const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
    for (let j = 0; j < N; j++) {
      const l = L[j], r = R[j];
      if (!(l === l) || !(r === r)) { x.rc_panico(); bl.fill(0); br.fill(0); pico = 0; break; }
      const g = (g0 + dg * j) * f;
      bl[j] = l * g; br[j] = r * g;
      const a = l < 0 ? -l : l, b = r < 0 ? -r : r;
      if (a > pico) pico = a; if (b > pico) pico = b;
      if (kf) f = Math.max(0, f - kf);
    }
    this.g = this.gObj; this.m0 = this.mg; this.fade = f;
    /* Sin voces, sin nada en la cola y un segundo sin oírse, a dormir. */
    if (x.rc_vivas() === 0 && !this.q.length && !this.corte) {
      if (pico < 1e-7) { if (++this.quieto > sampleRate / N) { this.duerme = true; bl.fill(0); br.fill(0); } }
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
      const n = Math.min(k - j, N - this.pos), p = this.pos, bl = this.bl, br = this.br;
      if (this.duerme) { for (let q = 0; q < n; q++) { L[j + q] = 0; R[j + q] = 0; } }
      else for (let q = 0; q < n; q++) { L[j + q] = bl[p + q]; R[j + q] = br[p + q]; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('retrochips-proc', RetrochipsProcessor);

