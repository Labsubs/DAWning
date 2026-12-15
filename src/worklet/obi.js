/* ==========================================================================
   OBI · EL MOTOR · el de OB-Xf, compilado
   Copyright 2013-2025 Vadim Filatov y los autores de OB-Xd y OB-Xf
   (github.com/surge-synthesizer/OB-Xf, commit 6c1d73f), GPL-3.0 o posterior.
   Copyright 2026 Labsubs — el envoltorio (GPL-3.0-only). El código fuente
   de todo lo que va en el binario y cómo se compila están en
   `_fuentes/obi-wasm/`, con su LEEME.
   Qué es: el `SynthEngine` de OB-Xf sin tocar —32 voces de dos osciladores
   con BLEP, el filtro de 2 polos con su modo continuo, el de 4 con los
   quince modos del Xpander, dos LFO, el vibrato, el unísono, la variación
   entre voces— en WebAssembly con SIMD de 128 bits, cuatro voces a la vez.
   Lo que cambia: sin JUCE (lo poco que usaba va en `shim/`), sin MTS-ESP
   (afinación igual) y sin la matriz de modulación (los patches de fábrica
   no la usan).
   LA MATRIZ: tres LFOs y ocho ranuras, las de Raids (MATRIZ DE LOS MOTORES
   COMPILADOS), por encima del motor: en cada bloque mueve los mandos del
   motor desde donde los deja el patch (`base`), la ganancia, y el tono de
   cada nota por la inflexión de su canal.
   CÓMO SUENA AQUÍ:
     · a la frecuencia del contexto, por bloques de 32 (los del motor); una
       nota o un cambio de rueda entran al principio del bloque más cercano
       (0,33 ms a 48 kHz);
     · el patch son 104 valores entre 0 y 1 (los de un .fxp); llegan los que
       cambian y el motor los toma antes de las notas del bloque;
     · cada nota va por su propio canal MPE (1 a 15, rotando), así que la
       inflexión por nota de un clip mueve sólo la suya;
     · DORMIR: sin voces vivas, sin notas en la cola y un segundo sin oírse
       nada, no llama al motor hasta la nota siguiente.
   ========================================================================== */
/* Los destinos de la matriz (OBI_MD de la interfaz): el mando del motor de
   cada uno, o −1, y cuánto lo mueve una cantidad de 1. */
const OBI_MDI = [-1, -1, -1, 41, 42, 43, 45, 20, 28, 13, 14, 31, 32, 34, 30, -1, -1, -1, 52, 53, 66, 67, 6, 8], OBI_MDS = [0, 0, 0, 0.6, 1, 1, 1, 1, 1, 1, 0.5, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1];
let OBI_MODULO = null;
function obiModulo() { return OBI_MODULO || (OBI_MODULO = new WebAssembly.Module(b64urlBytes(OBI_WASM_B64))); }
class ObiProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const x = this.x = new WebAssembly.Instance(obiModulo(), {}).exports;
    x.__wasm_call_ctors(); x.obi_init(sampleRate);
    this.NP = x.obi_np(); this.N = 32;
    this.vistas();
    this.b = new Float32Array(2 * this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = 1; this.gObj = 1;
    this.pend = new Map(); this.sucio = false; this.duerme = false; this.quieto = 0;
    this.corte = false; this.fade = 1;
    this.bpm = 120; this.tempoSucio = true;
    /* Las notas llegan con su identidad (cadenas); el motor las quiere por
       tecla y canal. */
    this.ids = new Map(); this.canalSig = 0;
    /* La matriz: lo que lee de cada nota (por su identidad) y el patch sin
       modular, que es desde donde mueve. */
    this.mtx = new MtxW([15, 16, 17]); this.mtx.pr = this;
    this.vd = new Map(); this.mtxSucio = false; this.mpr = 48; this.mg = 1;
    this.base = new Float32Array(this.NP); this.base.set(this.V);
    this.mI = OBI_MDI;
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'v': { const d = m.d; for (let i = 0; i < d.length; i += 2) this.pend.set(d[i] | 0, +d[i + 1]); this.sucio = true; return; }
        case 'm':
          if (m.k === 'lfoReset') { this.mtx.reiniciar(); return; }
          if (this.mtx.toma(m.k, m.v) && m.k[0] === 'm') this.mtxSucio = true;
          return;
        case 'gan': this.gObj = +m.v; return;
        case 'bpm': if (+m.v > 0) { this.bpm = +m.v; this.tempoSucio = true; } return;
        case 'mpr': this.mpr = Math.max(0, Math.min(96, Math.round(+m.v))); this.x.obi_mpe_rango(this.mpr); return;
        case 'x': this.mtxCanal(m.k, +m.v); this.canal(m.k, +m.v); return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': case 'cc': case 'xn': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  vistas() {
    const x = this.x, m = this.mem = x.memory.buffer;
    this.V = new Float32Array(m, x.obi_valores(), this.NP);
    this.S = new Float32Array(m, x.obi_salida(), 256);
  }
  /* La rueda, la presión de canal y la expresión, como orígenes de la matriz. */
  mtxCanal(k, v) {
    const c = Math.max(0, Math.min(1, v || 0));
    if (k === 'mod') this.mtx.rueda = c; else if (k === 'at') this.mtx.pres = c; else if (k === 'expr') this.mtx.expr = c;
  }
  /* La rueda de tono (−1…1) y la de modulación (0…1). */
  canal(k, v) {
    if (k === 'bend') this.x.obi_bend(Math.max(-1, Math.min(1, v)));
    else if (k === 'mod') this.x.obi_mod(Math.max(0, Math.min(1, v)));
  }
  evento(e) {
    const x = this.x;
    if (e.t === 'on') {
      const c = 1 + (this.canalSig = (this.canalSig + 1) % 15), p = Math.max(0, Math.min(127, e.p | 0));
      if (this.ids.size > 512) this.ids.delete(this.ids.keys().next().value);
      this.ids.set(e.id, p * 16 + c);
      const vel = Math.max(1, Math.min(127, Math.round(e.v) || 1));
      const d = this.mtx.voz(p, vel); d.c = c; this.vd.set(e.id, d);
      if (this.vd.size > 64) this.vd.delete(this.vd.keys().next().value);
      x.obi_bend_canal(c, 0);
      x.obi_on(p, vel / 127, c);
      return;
    }
    if (e.t === 'cc') { this.mtxCanal(e.k, +e.v); this.canal(e.k, +e.v); return; }
    const pc = this.ids.get(e.id);
    if (pc === undefined) return;
    if (e.t === 'off') { this.ids.delete(e.id); this.vd.delete(e.id); x.obi_off(pc >> 4, pc & 15); return; }
    if (e.t === 'xn') {
      const d = this.vd.get(e.id), w = +e.v || 0;
      if (d) { if (e.k === 'b') d.xbs = w; else if (e.k === 's') d.xss = w; else if (e.k === 'p') d.xps = w; }
      if (e.k === 'b' && !(this.mtx.hay && this.mtx.en(1))) x.obi_bend_canal(pc & 15, Math.max(-1, Math.min(1, w)));
    }
  }
  /* La matriz, una vez por bloque y antes de calcularlo: los mandos del motor
     desde el patch, la ganancia y el tono de cada nota. Sin ranuras no hace
     nada; al quitar una, deja el motor como lo dejó el patch. */
  modular() {
    const M = this.mtx, x = this.x, V = this.V, B = this.base, I = this.mI;
    if (this.mtxSucio) {
      this.mtxSucio = false;
      for (let d = 3; d < I.length; d++) { const i = I[d]; if (i >= 0 && V[i] !== B[i]) { V[i] = B[i]; x.obi_aplicar(i, i + 1); } }
      this.mg = 1;
      this.vd.forEach(d => x.obi_bend_canal(d.c, Math.max(-1, Math.min(1, d.xbs || 0))));
    }
    if (!M.hay) return;
    M.paso(this.N, this.bpm);
    for (let d = 3; d < I.length; d++) {
      const i = I[d];
      if (i < 0 || !M.en(d)) continue;
      const v = Math.max(0, Math.min(1, B[i] + M.val(d, null) * OBI_MDS[d]));
      if (v !== V[i]) { V[i] = v; x.obi_aplicar(i, i + 1); }
    }
    this.mg = M.en(2) ? Math.max(0, 1 + M.val(2, null)) : 1;
    if (M.en(1)) {
      const k = this.mpr > 0 ? 24 / this.mpr : 0;
      this.vd.forEach(d => x.obi_bend_canal(d.c, Math.max(-1, Math.min(1, (d.xbs || 0) + M.val(1, d) * k))));
    }
  }
  /* Un bloque del motor: 32 muestras. */
  bloque() {
    const N = this.N, x = this.x, e0 = this.e;
    if (this.corte && this.fade <= 0) { x.obi_panico(); this.ids.clear(); this.corte = false; this.fade = 1; }
    /* El patch, antes que las notas: la nota que llega con un preset nuevo
       empieza con él. */
    if (this.sucio) {
      const V = this.V;
      this.pend.forEach((v, i) => { if (i >= 0 && i < this.NP) { V[i] = v; this.base[i] = v; x.obi_aplicar(i, i + 1); } });
      this.pend.clear(); this.sucio = false;
    }
    if (this.tempoSucio) { x.obi_tempo(this.bpm, 0, 1); this.tempoSucio = false; }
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
    let pico = x.obi_bloque(N);
    if (x.memory.buffer !== this.mem) this.vistas();
    const S = this.S, b = this.b;
    if (!(pico === pico)) { x.obi_panico(); b.fill(0); pico = 0; }
    else {
      const g0 = this.g, g1 = this.gObj * this.mg, dg = (g1 - g0) / N;
      let f = this.fade;
      const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
      for (let j = 0; j < N; j++) {
        const gg = (g0 + dg * j) * f;
        b[j] = S[j] * gg; b[N + j] = S[128 + j] * gg;
        if (kf) f = Math.max(0, f - kf);
      }
      this.g = g1; this.fade = f;
    }
    /* Sin voces, sin nada en la cola y un segundo sin oírse, a dormir. */
    if (!this.q.length && !this.corte && x.obi_vivas() === 0) {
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
      else for (let q = 0; q < n; q++) { L[j + q] = b[p + q]; R[j + q] = b[N + p + q]; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('obi-proc', ObiProcessor);
/* El binario de `_fuentes/borg-wasm/borg.wasm`, en base64 sin relleno. */
