/* ==========================================================================
   CZ-TOP · EL MOTOR · la distorsión de fase de los Casio CZ
   Copyright (c) Devin Acker — el modelo del chip uPD933 de MAME
   (github.com/mamedev/mame, src/devices/sound/upd933.cpp), licencia
   BSD-3-Clause:
     Redistribution and use in source and binary forms, with or without
     modification, are permitted provided that the following conditions are
     met: (1) Redistributions of source code must retain the above copyright
     notice, this list of conditions and the following disclaimer. (2)
     Redistributions in binary form must reproduce the above copyright
     notice, this list of conditions and the following disclaimer in the
     documentation and/or other materials provided with the distribution.
     (3) Neither the name of the copyright holder nor the names of its
     contributors may be used to endorse or promote products derived from
     this software without specific prior written permission.
     THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
     IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED
     TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A
     PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
     HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
     SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED
     TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
     PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
     LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
     NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
     SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
   Copyright (C) 2026 Kerem Kilic (Ellic Studio) — Melodee, el firmware del
   M-Vave FM-1 (github.com/keremimo/melodee, `firmware/src/cz_native.c` y
   `eng_cz.c`), que adapta ese modelo a coma flotante: sus funciones de fase,
   la ley de ritmos de la envolvente y la amplitud logarítmica (BSD-3-Clause
   lo de MAME, GPL-3.0-only lo suyo).
   Copyright 2026 Labsubs — el procesador (GPL-3.0-only).
   Qué es: un tono del CZ son 128 bytes —los mismos que un .syx del CZ-101,
   CZ-1000, CZ-3000, CZ-5000 y CZ-1— y aquí suena como lo lee el chip: dos
   LÍNEAS, cada una con su oscilador de fase distorsionada (DCO, la forma; DCW,
   cuánto se distorsiona; DCA, el volumen), cada uno con su envolvente de ocho
   tramos con sostenido y final. Lo que cambia frente a Melodee: la frecuencia
   es la del contexto (los ritmos del chip, a 40 kHz, se escalan), las
   envolventes van cada 16 muestras con el volumen en rampa muestra a
   muestra, hay hasta 16 voces y la expresión por nota.
   CÓMO SUENA AQUÍ:
     · el tono (`patch`, 144 bytes: los 128 del sonido y el nombre) se aplica
       ANTES de las notas del bloque: una nota que llega con su tono nuevo
       empieza con él;
     · una nota entra en el bloque de 16 muestras más cercano (0,17 ms a 48 kHz);
     · mono: los dos canales iguales;
     · DORMIR: sin voces vivas y sin nada en la cola, bloque() sólo cuenta y
       saca ceros, sin leer el tiempo ni el azar (el sueño del motor lo ve).
   ========================================================================== */
const CZT_N = 16;                                  // un tramo de control: 16 muestras
/* La amplitud logarítmica del chip: nivel del DCA (0…127) → ganancia, en 1/32768. */
const CZT_AMP = new Float32Array([
  0,4,5,5,5,6,6,7,7,8,8,9,9,10,11,12,12,13,14,15,16,18,19,20,22,23,25,27,29,31,33,36,
  38,41,44,47,51,54,58,63,67,72,77,83,89,96,103,110,118,127,136,146,157,168,180,194,208,223,239,257,275,296,317,340,
  365,392,421,451,484,520,558,598,642,689,739,793,851,914,980,1052,1129,1212,1300,1395,1497,1606,1724,1850,1985,2130,2286,2453,2632,2824,3031,3252,
  3490,3745,4019,4313,4628,4966,5329,5718,6136,6585,7066,7582,8136,8731,9369,10054,10789,11577,12423,13331,14305,15351,16473,17676,18968,20355,21842,23438,25151,26990,28962,31079]);
/* Un coseno de 2048 puntos más el de guarda: la portadora es 1 − cos. */
const CZT_COS = (() => { const t = new Float32Array(2049); for (let i = 0; i <= 2048; i++) t[i] = Math.cos(Math.PI * i / 1024); return t; })();
/* Las posiciones de cada envolvente en el tono: [línea][0 DCO, 1 DCW, 2 DCA]. */
const CZT_EB = [[55, 38, 21], [112, 95, 78]], CZT_EE = [[54, 37, 20], [111, 94, 77]];
/* LA MATRIZ (12-dic-2026, como la de Raids y la de FourMS): tres LFOs y ocho
   ranuras de origen → destino con su cantidad, leídos una vez por tramo de 16
   muestras, que es también cuando se mueven las envolventes. Los orígenes
   son los de FourMS (con «Env. DCW» por la envolvente de filtro: la DCW de la
   línea 1) y los destinos, estos. Los índices se guardan en los proyectos:
   los nuevos, AL FINAL. Sin ninguna ranura puesta no se calcula nada, ni los
   LFOs. */
const CZT_D_TONO = 1, CZT_D_BRI = 2, CZT_D_BRI1 = 3, CZT_D_BRI2 = 4, CZT_D_VOL = 5, CZT_D_VOL1 = 6, CZT_D_VOL2 = 7,
  CZT_D_DET = 8, CZT_D_VIB = 9, CZT_D_RIT = 10, CZT_D_L1R = 11, CZT_D_L2R = 12, CZT_D_L3R = 13;
function cztMatrizDef() {
  const o = { bpm: 120, l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2, l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1 };
  for (let k = 1; k <= RV_RANURAS; k++) { o['m' + k + 's'] = k <= 3 ? k - 1 : 0; o['m' + k + 'd'] = 0; o['m' + k + 'a'] = 0; o['m' + k + 'x'] = 3; }
  return o;
}
function cztVoz() {
  const env = () => ({ st: 0, lv: 0, gate: 1 });
  return { on: false, id: null, nota: 60, vel: 100, gate: 0, edad: 0,
    eg: [[env(), env(), env()], [env(), env(), env()]],
    ph: [0, 0], tg: [0, 0], dc: [0, 0, 0], amp: [0, 0], noise: 0x6D2B79F5,
    vibT: 0, vibP: 0, xb: 0, xp: 0, xs: 0, porta: 0, rnd: 0, mg: [1, 1] };
}
class CztopProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const sr = sampleRate;
    this.sr = sr;
    this.tono = new Uint8Array(144); this.sucio = false;
    this.def = [0, 1].map(() => [0, 1, 2].map(() => ({ end: 0, sus: 255, r: new Float32Array(8), l: new Float32Array(8) })));
    this.V = []; for (let i = 0; i < 16; i++) this.V.push(cztVoz());
    this.voc = 8; this.mono = false; this.por = 0; this.ultima = -1;
    this.pb = 2; this.mpr = 48; this.fino = 0; this.bend = 0; this.rueda = 0; this.pres = 0;
    this.kRueda = 0; this.kPres = 0; this.brillo = 0;
    this.g = 1; this.gObj = 1; this.edad = 0;
    this.b = new Float32Array(CZT_N); this.pos = CZT_N;
    this.q = []; this.f0 = -1; this.e = 0;
    this.vivas = 0; this.corte = false;
    this.kDC = 1 / (1024 * sr / 44100);
    /* Los ritmos del chip van a 40 kHz; aquí, un paso por tramo de 16 muestras. */
    this.kR = CZT_N * 40000 / sr;
    this.L0 = new Float32Array(CZT_N); this.L1 = new Float32Array(CZT_N);
    this.F0 = new Float32Array(CZT_N); this.F1 = new Float32Array(CZT_N);   // el anillo: la forma de cada línea, sin su continua…
    this.C0 = new Float32Array(CZT_N); this.C1 = new Float32Array(CZT_N);   // … y la continua
    this.pd = [0, 1].map(() => ({ w0: 0, w1: 0, win: 0, dcw: 0, pv: 1024, k0: 1, k1: 1 }));
    this.p = cztMatrizDef();
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false; this.mdA = new Float64Array(4);
    this.compilarMatriz();
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'patch': this.tono.set(m.v.subarray ? m.v.subarray(0, 144) : m.v.slice(0, 144)); this.sucio = true; return;
        case 'set': this.ajuste(m.k, +m.v); return;
        case 'vol': this.gObj = +m.v; return;
        case 'm': this.matriz(m.k, +m.v); return;
        case 'x': this.canal(m.k, +m.v); return;
        case 'on': case 'off': case 'cc': case 'xn': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  ajuste(k, v) {
    if (k === 'voc') this.voc = Math.max(1, Math.min(16, Math.round(v) || 1));
    else if (k === 'mono') this.mono = v > 0.5;
    else if (k === 'por') this.por = Math.max(0, v);
    else if (k === 'pb') this.pb = v;
    else if (k === 'mpr') this.mpr = v;
    else if (k === 'fino') this.fino = v;
    else if (k === 'kRueda') this.kRueda = v;
    else if (k === 'kPres') this.kPres = v;
    else if (k === 'brillo') this.brillo = v;
  }
  matriz(k, v) {
    if (k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
    if (!(k in this.p)) return;
    this.p[k] = v;
    if (k.length === 3 && k.charCodeAt(0) === 109) this.compilarMatriz();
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
    this.mLfo = r[CZT_D_L1R] !== undefined || r[CZT_D_L2R] !== undefined || r[CZT_D_L3R] !== undefined;
  }
  /* Lo que suman las ranuras de un destino (con la voz, o sin ella para la
     velocidad de un LFO). Los orígenes: 0-2 los LFOs, 3 la DCW de la línea 1,
     4 la velocidad, 5 la nota, 6 el azar de la nota, 7-9 la expresión de la
     nota (inflexión, deslizamiento, presión) y 10 el pedal. */
  modAt(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) return 0;
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 10 ? this.__susS || 0 : !v ? 0 : s === 3 ? Math.min(1, v.eg[0][1].lv / 792) : s === 4 ? v.vel / 63.5 - 1
        : s === 5 ? (v.nota - 60) / 24 : s === 6 ? v.rnd : s === 7 ? v.xb : s === 8 ? v.xs : s === 9 ? v.xp : 0;
      acc += val * rs[i + 1];
    }
    return acc;
  }
  lfos(dt) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    if (this.mult.length) mtxMultValores(this, p);
    let r1 = p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.mLfo) {
      const q1 = this.modAt(CZT_D_L1R, null), q2 = this.modAt(CZT_D_L2R, null), q3 = this.modAt(CZT_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  canal(k, v) {
    if (k === 'bend') this.bend = Math.max(-1, Math.min(1, v));
    else if (k === 'mod') this.rueda = Math.max(0, Math.min(1, v));
    else if (k === 'at') this.pres = Math.max(0, Math.min(1, v));
  }
  /* El tono → las seis envolventes de cada línea (cz_native_block de Melodee). */
  aplicar() {
    const b = this.tono;
    for (let l = 0; l < 2; l++) for (let e = 0; e < 3; e++) {
      const d = this.def[l][e], base = CZT_EB[l][e];
      d.end = b[CZT_EE[l][e]] & 7; d.sus = 255;
      for (let k = 0; k < 8; k++) {
        const raw = b[base + 2 * k] & 127, lev = b[base + 2 * k + 1];
        const chip = (8 | (raw & 7)) * Math.pow(2, raw >> 3);
        const sc = e === 0 ? 1 / (8 * 131072) : e === 1 ? 1 / (4 * 16384) : 1 / (2 * 131072);
        d.r[k] = chip * this.kR * sc;
        const t = lev & 127;
        d.l[k] = e === 0 ? (t & 63) * (t & 64 ? 2 : 0.0625) : e === 1 ? t * 8 : t;
        if ((lev & 128) && d.sus === 255 && k < d.end) d.sus = k;
      }
    }
  }
  /* Un paso de una envolvente (cz_native_env_scaled): avanza por sus tramos
     con lo que sobra del paso, se para en el sostenido mientras la tecla
     sigue y, al soltar, salta detrás de él. */
  env(s, d, gate, esc) {
    let left = 1;
    if (s.gate && !gate && d.sus <= d.end && s.st <= d.sus) s.st = d.sus + 1;
    s.gate = gate;
    for (let k = 0; k < 8 && s.st <= d.end; k++) {
      const st = s.st, rate = d.r[st] * esc, target = st === d.end ? 0 : d.l[st];
      const delta = target - s.lv, dist = delta < 0 ? -delta : delta, step = rate * left;
      if (dist > step) { s.lv += delta < 0 ? -step : step; break; }
      s.lv = target; if (gate && st === d.sus) break; s.st++;
      if (dist > 0 && rate > 0) left = Math.max(0, left - dist / rate);
      if (left <= 0) break;
    }
    return s.lv;
  }
  ampDe(level, atten, sense, vel) {
    const x = level < 0 ? 0 : level > 127 ? 127 : level, i = x | 0;
    let a = CZT_AMP[i]; if (i < 127) a += (CZT_AMP[i + 1] - a) * (x - i);
    return a / 32768 * (15 - atten) / 15 * (1 - (127 - vel) * sense / (127 * 15));
  }
  /* El vibrato del tono, por voz (cz_native_vibrato): su retardo, su forma y
     su profundidad, en semitonos. La rueda suma profundidad. */
  vibrato(v, b, mx) {
    const delay = b[6] | b[7] << 8, inc = b[9] | b[10] << 8;
    let depth = b[12] | b[13] << 8;
    v.vibT++;
    if (v.vibT < delay * this.sr / (200 * CZT_N)) return 0;
    v.vibP = (v.vibP + inc * (CZT_N * 200 * 65536 / this.sr)) % 4294967296;
    const x = Math.floor(v.vibP / 65536);
    let w;
    if (b[4] & 32) w = 32767 - x; else if (b[4] & 8) w = x < 32768 ? x * 2 - 32768 : 98303 - x * 2;
    else if (b[4] & 4) w = x - 32768; else w = x < 32768 ? -32768 : 32767;
    let extra = this.kRueda * this.rueda * 768 + mx * 768;
    if (depth <= 1) depth = 0;
    if (depth + extra < 0) extra = -depth;
    return w * (depth + extra) / 8388608;
  }
  libre(p) {
    const V = this.V, n = this.voc;
    let mejor = -1, me = Infinity;
    for (let i = 0; i < n; i++) if (!V[i].on) return i;
    /* Sin libres: la que ya se soltó y suena menos, y si no, la más vieja. */
    for (let i = 0; i < n; i++) { const v = V[i]; if (!v.gate) { const a = v.amp[0] + v.amp[1]; if (a < me) { me = a; mejor = i; } } }
    if (mejor >= 0) return mejor;
    for (let i = 0; i < n; i++) if (V[i].edad < me) { me = V[i].edad; mejor = i; }
    return mejor < 0 ? 0 : mejor;
  }
  evento(m) {
    const V = this.V;
    if (m.t === 'on') {
      const p = m.p | 0, vel = Math.max(1, Math.min(127, Math.round(m.v) || 1));
      let i, v, de = -1;
      if (this.mono) { i = 0; v = V[0]; if (v.on) de = v.nota + v.porta; }
      else { i = this.libre(p); v = V[i]; }
      const dc0 = v.dc[0], dc1 = v.dc[1], dc2 = v.dc[2], era = v.on;
      const nv = cztVoz(); Object.assign(v, nv);
      if (era) { v.dc[0] = dc0; v.dc[1] = dc1; v.dc[2] = dc2; }
      v.on = true; v.id = m.id; v.nota = p; v.vel = vel; v.gate = 1; v.edad = ++this.edad; v.rnd = Math.random();
      v.noise = (0x6D2B79F5 ^ Math.imul(i, 0x9E3779B9)) >>> 0;
      const de2 = de >= 0 ? de : this.por > 0 && this.ultima >= 0 ? this.ultima : -1;
      v.porta = de2 >= 0 && this.por > 0 ? de2 - p : 0;
      this.ultima = p;
      return;
    }
    if (m.t === 'off') { for (const v of V) if (v.on && v.id === m.id) v.gate = 0; return; }
    if (m.t === 'cc') { this.canal(m.k, +m.v); return; }
    if (m.t === 'xn') {
      for (const v of V) if (v.on && v.id === m.id) {
        if (m.k === 'b') v.xb = Math.max(-1, Math.min(1, +m.v || 0));
        else if (m.k === 'p') v.xp = Math.max(0, Math.min(1, +m.v || 0));
        else if (m.k === 's') v.xs = Math.max(0, Math.min(1, +m.v || 0));
      }
    }
  }
  /* Una voz, un tramo de 16 muestras, sumado en `out` (cz_native_render). */
  voz(v, out) {
    const b = this.tono, N = CZT_N, D = this.def;
    const ls = b[0] & 3, first = ls === 1 ? 1 : 0, last = ls >= 2 ? 1 : first;
    const M = this.hayRutas;
    const mT = M ? this.modAt(CZT_D_TONO, v) * 24 : 0, mB = M ? this.modAt(CZT_D_BRI, v) * 1023 : 0;
    const mV = M ? this.modAt(CZT_D_VOL, v) : 0, mE = M ? Math.pow(4, this.modAt(CZT_D_RIT, v)) : 1;
    const vib = this.vibrato(v, b, M ? this.modAt(CZT_D_VIB, v) : 0), oct = (b[0] >> 2) === 1 ? 12 : (b[0] >> 2) === 2 ? -12 : 0;
    if (v.porta) { const tau = 0.003 + Math.pow(this.por / 99, 2) * 1.5; v.porta *= Math.exp(-N / (this.sr * tau)); if (Math.abs(v.porta) < 1e-3) v.porta = 0; }
    const base = v.nota + v.porta + this.bend * this.pb + v.xb * this.mpr + this.fino / 100 + mT;
    const vel = v.vel, kfn = v.nota > 36 ? v.nota - 36 : 0;
    /* La modulación, bit a bit como la lee el chip: anillo, ruido en el tono
       de la 2 y callar la 1 (de fábrica sólo lo lleva SYNTH.STRINGS). */
    const m15 = b[15], anillo = m15 & 32, ruido = (m15 & 24) === 24, calla1 = m15 & 4;
    let a00 = 0, a01 = 0, a10 = 0, a11 = 0, i0 = 0, i1 = 0;
    const pd = this.pd;
    const pres = Math.max(this.pres, v.xp);
    for (let l = 0; l < 2; l++) {
      const src = ls === 2 ? 0 : l, off = src * 57;
      const av = 15 - (b[20 + off] >> 4), al = b[16 + off] >> 4;
      const heard = l >= first && l <= last;
      const eg = v.eg[l], d = D[src];
      const a0 = heard ? this.ampDe(eg[2].lv, al, av, vel) * v.mg[l] : 0;
      let pitch = this.env(eg[0], d[0], v.gate, mE);
      let depth = this.env(eg[1], d[1], v.gate, mE);
      this.env(eg[2], d[2], v.gate, (1 + (b[16 + off] & 15) * kfn / 96) * mE);
      if (!heard) continue;
      let gm = 1;
      if (M) { const q = 1 + mV, ql = 1 + this.modAt(l ? CZT_D_VOL2 : CZT_D_VOL1, v); gm = (q < 0 ? 0 : q > 2 ? 2 : q) * (ql < 0 ? 0 : ql > 2 ? 2 : ql); }
      const a1 = this.ampDe(eg[2].lv, al, av, vel) * gm;
      v.mg[l] = gm;
      const pv = 15 - (b[54 + off] >> 4), wv = 15 - (b[37 + off] >> 4);
      pitch *= 1 - (127 - vel) * pv / (127 * 15);
      depth *= 1 - (127 - vel) * wv / (127 * 15);
      const kf = b[18 + off];
      if (kf && kfn) depth *= 96 / (96 + kf * kfn);
      const det = l ? (b[3] + (b[2] >> 2) / 64) * (b[1] ? -1 : 1) + (M ? this.modAt(CZT_D_DET, v) * 12 : 0) : 0;
      let nt = base + oct + vib + pitch + det;
      if (nt < 0) nt = 0; else if (nt > 127.9375) nt = 127.9375;
      const inc = Math.min(0.5, 440 * Math.pow(2, (nt - 69) / 12) / this.sr);
      const word = b[14 + off] << 8 | b[15 + off];
      const P = pd[l];
      P.w0 = (word >> 13) & 7; P.w1 = word & 512 ? (word >> 10) & 7 : P.w0; P.win = (word >> 6) & 7;
      let dcw = depth + (this.brillo + this.kPres * pres) * 10.23 + (M ? mB + this.modAt(l ? CZT_D_BRI2 : CZT_D_BRI1, v) * 1023 : 0);
      P.dcw = dcw < 0 ? 0 : dcw > 1023 ? 1023 : dcw;
      P.pv = 1024 - P.dcw; P.k0 = 1024 / P.pv; P.k1 = 1024 / (2048 - P.pv);
      if (l) { a10 = a0; a11 = a1; i1 = inc; } else { a00 = a0; a01 = a1; i0 = inc; }
    }
    v.amp[0] = first === 0 ? a01 : 0; v.amp[1] = last === 1 ? a11 : 0;
    const L0 = this.L0, L1 = this.L1, kDC = this.kDC;
    for (let l = first; l <= last; l++) {
      const P = pd[l], Lb = l ? L1 : L0, F = l ? this.F1 : this.F0, C = l ? this.C1 : this.C0;
      let ph = v.ph[l], tg = v.tg[l], dc = v.dc[l];
      const inc = l ? i1 : i0, a0 = l ? a10 : a00, da = ((l ? a11 : a01) - a0) / N;
      for (let i = 0; i < N; i++) {
        let adv = inc;
        if (l && ruido) {
          let x = v.noise; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; v.noise = x;
          if (x & 1) adv = Math.min(adv * (1625 / 256), 0.5);
        }
        const raw = this.onda(P, ph, tg);
        ph += adv; if (ph >= 1) { ph -= 1; tg ^= 1; }
        dc += (raw - dc) * kDC;
        Lb[i] = (raw - dc) * 0.5 * (a0 + da * i);
        if (anillo) { F[i] = raw - dc; C[i] = dc; }
      }
      v.ph[l] = ph; v.tg[l] = tg; v.dc[l] = dc;
    }
    if (first === last) { const Lb = first ? L1 : L0; for (let i = 0; i < N; i++) out[i] += Lb[i]; }
    /* EL ANILLO ocupa el sitio de la línea 2 —su muestra por la de la 1, entre
       4096, con las líneas a 4095 de pico— y la 1 sigue sonando, si no se
       calla. El chip multiplica las formas centradas en su mitad, con su
       continua dentro, y por eso en el producto se oyen también las dos
       líneas; aquí se quitan sólo la continua por la continua y la que salga
       del producto, antes de las envolventes, para que no den golpes. */
    else if (anillo) {
      const f0 = this.F0, c0 = this.C0, f1 = this.F1, c1 = this.C1, k1 = calla1 ? 0 : 0.5, d0 = (a01 - a00) / N, d1 = (a11 - a10) / N;
      let dc = v.dc[2];
      for (let i = 0; i < N; i++) {
        const p = f0[i] * f1[i] + c0[i] * f1[i] + c1[i] * f0[i];
        dc += (p - dc) * kDC;
        out[i] += L0[i] * k1 + (p - dc) * 0.25 * (a00 + d0 * i) * (a10 + d1 * i);
      }
      v.dc[2] = dc;
    }
    else if (calla1) for (let i = 0; i < N; i++) out[i] += L1[i] * 0.5;
    else for (let i = 0; i < N; i++) out[i] += (L0[i] + L1[i]) * 0.5;
    /* Acabada: el DCA de las líneas que suenan, más allá de su final. */
    const ea = v.eg[first][2], ez = v.eg[last][2];
    if (ea.st > D[first][2].end && ez.st > D[ls === 2 ? 0 : last][2].end) v.on = false;
  }
  /* La forma: las funciones de fase del chip, evaluadas sin recortar
     (cz_native_wave), con la ventana de las ondas resonantes. */
  onda(P, ph, tg) {
    const pos = ph * 2048, half = pos >= 1024 ? pos - 1024 : pos, pv = P.pv, k0 = P.k0, k1 = P.k1;
    let phase = 0, win = 0;
    switch (tg ? P.w1 : P.w0) {
      case 0: phase = pos < pv ? pos * k0 : 1024 + (pos - pv) * k1; break;
      case 1: phase = (half < pv ? half * k0 : 1024) + (pos >= 1024 ? 1024 : 0); break;
      case 2: phase = pos < pv * 2 ? pos * k0 : 2048; break;
      case 3: return 0;
      case 4: phase = pos < pv ? pos * k0 * 2 : (pos - pv) * k1 * 2; break;
      case 5: phase = pos < 1024 ? pos : pos < pv + 1024 ? 1024 + half * k0 : 2048; break;
      case 6: phase = pos * (1 + P.dcw / 64); break;
      default: phase = half < pv ? half * k0 : 2048; break;
    }
    if (phase >= 2048) phase -= Math.floor(phase / 2048) * 2048;
    switch (P.win) {
      case 0: break;
      case 1: win = pos; break;
      case 2: win = pos < 1024 ? 2048 - half * 2 : half * 2; break;
      case 3: if (pos >= 1024) win = half * 2; break;
      case 4: win = pos < 1024 ? pos * 2 : 2048; break;
      default: win = (1024 - half) * 2; break;
    }
    const x = phase, i = x | 0, f = x - i;
    const c = CZT_COS[i] + (CZT_COS[i + 1] - CZT_COS[i]) * f;
    return (1 - c) * (1 - win / 2048) - 1;
  }
  bloque() {
    const N = CZT_N, e0 = this.e, b = this.b, V = this.V;
    if (this.corte) { for (const v of V) v.on = false; this.corte = false; this.bend = 0; this.rueda = 0; this.pres = 0; }
    if (this.sucio) { this.aplicar(); this.sucio = false; }
    if (this.q.length) {
      const q = this.q; let w = 0;
      q.sort((a, c) => a.f - c.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        if (ev.f - this.f0 >= e0 + N / 2) { q[w++] = ev; continue; }   // al tramo más cercano
        this.evento(ev);
      }
      q.length = w;
    }
    if (this.hayRutas) this.lfos(N / this.sr);
    let vivas = 0;
    for (let i = 0; i < 16; i++) if (V[i].on) { if (!vivas) b.fill(0); vivas++; this.voz(V[i], b); }
    if (!vivas) { if (this.vivas) b.fill(0); this.vivas = 0; this.g = this.gObj; this.e += N; this.pos = 0; return; }
    this.vivas = vivas;
    const g0 = this.g, g1 = this.gObj, dg = (g1 - g0) / N;
    for (let j = 0; j < N; j++) { const s = b[j]; b[j] = s === s ? s * (g0 + dg * j) : 0; }
    this.g = g1; this.e += N; this.pos = 0;
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0], k = L.length, N = CZT_N;
    if (this.f0 < 0) this.f0 = currentFrame;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const n = Math.min(k - j, N - this.pos), p = this.pos, b = this.b;
      for (let q = 0; q < n; q++) { const v = b[p + q]; L[j + q] = v; R[j + q] = v; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('cztop-proc', CztopProcessor);
