/* ==========================================================================
   MORTY · EL MOTOR · el de Matrix-6000, compilado
   Copyright 2026 Conte Audio Lab — el sistema, la placa y las cien voces de
   Matrix-6000 (github.com/fredconte-code/matrix-6000, commit 6ce6b02),
   GPL-3.0-only. La voz CEM3396 es la de Retromulator (discoDSP, George
   Reales) por MTRX-1K (GPR Music Project), GPL-3.0.
   Copyright 2026 Labsubs — el envoltorio (GPL-3.0-only). El código fuente de
   todo lo que va en el binario, qué se ha cambiado y cómo se compila están en
   `_fuentes/morty-wasm/`, con su LEEME.
   Qué es: una Matrix-1000 entera, no sólo su sonido: un sistema propio que
   hace lo que el de la máquina (sin su ROM) atiende las seis voces por turnos
   —unos dos milisegundos cada una—, pone las tensiones en los condensadores y
   un modelo del chip CEM3396 las lee. Ese paso de la ronda es el de sus
   envolventes y sus LFO.
   CÓMO SUENA AQUÍ:
     · a la frecuencia del contexto, por bloques de 32; una nota o un cambio
       de rueda entran al principio del bloque más cercano;
     · el sonido son los 126 bytes de un .syx de Matrix-6/6R/1000; llegan los
       que cambian y el motor los toma antes de las notas del bloque;
     · la voz que empieza no espera su vez en la ronda; sin voces libres se
       roba la más vieja; doce voces son dos máquinas a la vez;
     · la matriz es la del propio motor (diez conexiones), por voz;
     · DORMIR: sin voces vivas, sin notas en la cola y un segundo sin oírse
       nada, no llama al motor hasta la nota siguiente.
   ========================================================================== */
/* Lo que no es del sonido guardado, en el orden de `mty_extra`. */
const MTY_EXTRA = ['voc', 'pri', 'anc', 'der', 'afi', 'pb', 'vv', 'vo', 'vc', 'vr'];
const MTY_CANAL = { bend: 0, mod: 1, at: 2, expr: 3, slide: 4, sus: 5 };
const MTY_GAN = 2;                        // una nota del motor llega a 0,15: esto la deja a la altura de los demás sintes
let MTY_MODULO = null;
class MortyProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    if (!MTY_MODULO) MTY_MODULO = new WebAssembly.Module(b64urlBytes(MTY_WASM_B64));
    const x = this.x = new WebAssembly.Instance(MTY_MODULO, {}).exports;
    x.mty_init(Math.round(sampleRate));
    this.N = 32;
    this.S = new Float32Array(x.memory.buffer, x.mty_salida(), 2 * this.N);   // la memoria no crece
    this.b = new Float32Array(2 * this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = MTY_GAN; this.gObj = MTY_GAN;
    this.pend = new Map(); this.sucio = false; this.duerme = false; this.quieto = 0;
    this.corte = false; this.fade = 1;
    this.bpm = 120; this.sy = [0, 0]; this.dv = [4, 4]; this.tempoSucio = false; this.mpr = 48;
    this.ids = new Map(); this.sig = 0;      // la identidad de cada nota (cadenas) → el número que lleva en el motor
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'v': { const d = m.d; for (let i = 0; i < d.length; i += 2) this.pend.set(d[i] | 0, d[i + 1] | 0); this.sucio = true; return; }
        case 'o': this.opcion(m.k, +m.v); return;
        case 'x': this.canal(m.k, +m.v); return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': case 'cc': case 'xn': this.q.push(m); return;
        case 'sus': if (m.f == null) this.canal('sus', +m.v); else this.q.push({ t: 'cc', f: m.f, k: 'sus', v: +m.v }); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  opcion(k, v) {
    if (v !== v) return;
    const i = MTY_EXTRA.indexOf(k);
    if (i >= 0) { this.x.mty_extra(i, k === 'der' || k === 'afi' ? v / 100 : k === 'voc' ? (v > 0.5 ? 12 : 6) : v); return; }
    if (k === 'vol') this.gObj = MTY_GAN * Math.pow(10, v / 20);
    else if (k === 'mpr') this.mpr = v;
    else if (k === 'bpm') { if (v > 0) { this.bpm = v; this.tempoSucio = true; } }
    else if (k === 'l1sy' || k === 'l2sy') { this.sy[+k[1] - 1] = Math.round(v); this.tempoSucio = true; }
    else if (k === 'l1dv' || k === 'l2dv') { this.dv[+k[1] - 1] = Math.round(v); this.tempoSucio = true; }
  }
  canal(k, v) {
    const c = MTY_CANAL[k];
    if (c !== undefined && v === v) this.x.mty_canal(c, Math.max(c ? 0 : -1, Math.min(1, v)));
  }
  evento(e) {
    const x = this.x;
    if (e.t === 'on') {
      const n = this.sig = this.sig % 0x3fffffff + 1;
      if (this.ids.size > 512) this.ids.delete(this.ids.keys().next().value);
      this.ids.set(e.id, n);
      x.mty_on(n, Math.max(0, Math.min(127, e.p | 0)), Math.max(1, Math.min(127, Math.round(e.v) || 1)));
      return;
    }
    if (e.t === 'cc') { this.canal(e.k, +e.v); return; }
    const n = this.ids.get(e.id);
    if (n === undefined) return;
    if (e.t === 'off') { this.ids.delete(e.id); x.mty_off(n, 64); return; }
    const w = +e.v || 0;
    if (e.k === 'b') x.mty_expr(n, 0, w * this.mpr);
    else if (e.k === 'p') x.mty_expr(n, 1, Math.max(0, Math.min(1, w)));
    else if (e.k === 's') x.mty_expr(n, 2, Math.max(0, Math.min(1, w)));
  }
  /* Un bloque del motor: 32 muestras. */
  bloque() {
    const N = this.N, x = this.x, e0 = this.e;
    if (this.corte && this.fade <= 0) { x.mty_panico(); this.ids.clear(); this.corte = false; this.fade = 1; }
    /* El sonido, antes que las notas: la que llega con un preset nuevo
       empieza con él. */
    if (this.sucio) { this.pend.forEach((v, i) => x.mty_poner(i, v)); this.pend.clear(); this.sucio = false; }
    if (this.tempoSucio) {
      for (let i = 0; i < 2; i++) x.mty_extra(10 + i, this.sy[i] ? this.bpm / 60 / (HO_DIV[this.dv[i]] || 1) : 0);
      this.tempoSucio = false;
    }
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
    let pico = x.mty_bloque();
    const S = this.S, b = this.b;
    if (!(pico === pico)) { x.mty_panico(); b.fill(0); pico = 0; }
    else {
      const g0 = this.g, g1 = this.gObj, dg = (g1 - g0) / N;
      let f = this.fade;
      const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
      for (let j = 0; j < N; j++) {
        const gg = (g0 + dg * j) * f;
        b[j] = S[j] * gg; b[N + j] = S[N + j] * gg;
        if (kf) f = Math.max(0, f - kf);
      }
      this.g = g1; this.fade = f;
    }
    if (!this.q.length && !this.corte && x.mty_vivas() === 0) {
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
registerProcessor('morty-proc', MortyProcessor);
