let LXR_MODULO = null;
function lxrModulo() { return LXR_MODULO || (LXR_MODULO = new WebAssembly.Module(b64urlBytes(LXR_WASM_B64))); }
const LXR_SEMILLA = 0x1d2c3b4a;
/* Lo que el kit guarda y el motor no recibe: NONE y el NRPN (la ENTRADA DE DATOS,
   el FINO y el GRUESO). Son restos de la conversación con el panel del aparato; la
   entrada de datos mandada con el kit escribiría su valor en el parámetro al que
   apunte el NRPN de antes —al arrancar, la saturación del filtro de la voz 1—.
   Cargando un kit desde su menú, el aparato los manda en el orden de los números y
   lo que escriben se pisa enseguida: no mandarlos suena igual que eso. */
const LXR_NO_MANDAR = new Uint8Array(LXR_FIN);
[0, 5, 97, 98].forEach(i => { LXR_NO_MANDAR[i] = 1; });

class LxrDrumsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const x = this.x = new WebAssembly.Instance(lxrModulo(), {}).exports;
    this.N = x.lxr_n();                       // 64, OUTPUT_DMA_SIZE
    this.orden = new Uint16Array(LXR_FIN);
    for (let i = 0; i < LXR_FIN; i++) this.orden[i] = x.lxr_orden(i);
    this.val = Uint8Array.from(LXR_KIT);      // el kit que suena
    this.pend = new Uint8Array(LXR_FIN); this.hayPend = false;
    this.bpm = 120;
    this.g = 1;                               // el volumen del instrumento
    this.queue = [];
    const N = this.N;
    this.bL = new Float32Array(N); this.bR = new Float32Array(N);
    this.sL = []; this.sR = [];
    for (let v = 0; v < 6; v++) { this.sL.push(new Float32Array(N)); this.sR.push(new Float32Array(N)); }
    this.pos = N;                             // lo leído del bloque: N = hay que calcular otro
    this.e = 0;                               // muestras del MOTOR calculadas
    this.f0 = -1;                             // `currentFrame` del primer bloque
    this.fade = 1; this.corte = false;        // el fundido del pánico
    // DRUM AUX, como en PeakDrums: con conversión, a su anillo; sin ella, a la salida
    this.ruta = new Uint8Array(6); this.rt = new Uint8Array(6);
    this.dL = new Array(6).fill(null); this.dR = new Array(6).fill(null);
    this.xs = new Array(6).fill(null); this.act = [];
    this.src = sampleRate !== LXR_FS ? new PkdSRC(LXR_FS, sampleRate) : null;
    this.vistas();
    this.arrancar();
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      if (m.t === 'p') { this.pon(m.n | 0, m.v); return; }
      if (m.t === 'on') { this.queue.push(m); return; }
      if (m.t === 'vol') { this.g = Math.pow(10, (+m.v || 0) / 20); return; }
      if (m.t === 'bpm') { const b = +m.v; if (b > 0) { this.bpm = b; this.x.lxr_tempo(b); } return; }
      if (m.t === 'ruta') {
        const i = m.i | 0;
        if (i < 0 || i > 5) return;
        this.ruta[i] = m.on ? 1 : 0;
        this.x.lxr_aparte(i, this.ruta[i]);
        if (m.on && this.src && !this.xs[i]) {
          const NN = this.src.N;
          this.xs[i] = { aL: new Float32Array(NN), aR: new Float32Array(NN),
            tL: new Float32Array(256), tR: new Float32Array(256), oL: null, oR: null };
        }
        return;
      }
      if (m.t === 'panic') { this.queue.length = 0; this.corte = true; }
    };
  }
  /* Las vistas sobre la memoria del módulo. No crece —no hay malloc—, pero
     una vista huérfana escribiría en el vacío sin avisar. */
  vistas() {
    const x = this.x, mem = this.mem = x.memory.buffer, N = this.N;
    this.mez = new Int16Array(mem, x.lxr_mezcla(), N * 2);
    this.sue = [];
    for (let v = 0; v < 6; v++) this.sue.push(new Int16Array(mem, x.lxr_suelta(v), N * 2));
  }
  /* El motor desde cero con el kit que suena, como lo carga el aparato. */
  arrancar() {
    const x = this.x;
    x.lxr_init(LXR_SEMILLA);
    this.pend.fill(1); this.hayPend = true;
    this.aplicar();
    x.lxr_tempo(this.bpm);
    for (let v = 0; v < 6; v++) x.lxr_aparte(v, this.ruta[v]);
  }
  pon(n, v) {
    if (n < 0 || n >= LXR_FIN) return;
    v = Math.round(+v || 0); v = v < 0 ? 0 : v > 255 ? 255 : v;
    if (this.val[n] === v) return;
    this.val[n] = v; this.pend[n] = 1; this.hayPend = true;
  }
  aplicar() {
    const x = this.x, val = this.val, pend = this.pend;
    for (let i = 0; i < 6; i++) {
      const a = LXR_P_VELDEST + i, b = LXR_P_LFODEST + i;
      if (pend[a]) { pend[a] = 0; x.lxr_destino(0, i, LXR_MT[val[a]] || 0); }
      if (pend[b]) { pend[b] = 0; x.lxr_destino(1, i, LXR_MT[val[b]] || 0); }
    }
    for (let j = 0; j < LXR_FIN; j++) {
      const n = this.orden[j];
      if (!pend[n]) continue;
      pend[n] = 0;
      if (LXR_NO_MANDAR[n]) continue;
      x.lxr_param(n, val[n]);
    }
    this.hayPend = false;
  }
  /* Un bloque del motor: 64 muestras a 44 140 Hz. */
  bloque() {
    const x = this.x, N = this.N, e0 = this.e;
    if (this.corte && this.fade <= 0) { this.arrancar(); this.corte = false; this.fade = 1; }
    if (this.hayPend) this.aplicar();
    if (this.queue.length && !this.corte) {
      const q = this.queue; let w = 0;
      for (let k = 0; k < q.length; k++) {
        const m = q[k];
        const t = (m.f - this.f0) * LXR_FS / sampleRate;
        if (t >= e0 + N / 2) { q[w++] = m; continue; }       // al bloque más cercano
        const i = lxrIndice(m.p);
        if (i >= 0) x.lxr_golpe(i, Math.max(1, Math.min(127, Math.round(m.v))), 60);
      }
      q.length = w;
    }
    x.lxr_bloque();
    if (x.memory.buffer !== this.mem) this.vistas();
    const mez = this.mez, bL = this.bL, bR = this.bR;
    let g = this.g / 32768, f = this.fade;
    const kf = this.corte ? 1 / (0.008 * LXR_FS) : 0;
    for (let i = 0; i < N; i++) {
      const gg = g * f;
      bL[i] = mez[2 * i] * gg; bR[i] = mez[2 * i + 1] * gg;
      if (kf) f = Math.max(0, f - kf);
    }
    for (let v = 0; v < 6; v++) {
      if (!this.ruta[v]) continue;
      const s = this.sue[v], L = this.sL[v], R = this.sR[v];
      let ff = this.fade;
      for (let i = 0; i < N; i++) {
        const gg = g * ff;
        L[i] = s[2 * i] * gg; R[i] = s[2 * i + 1] * gg;
        if (kf) ff = Math.max(0, ff - kf);
      }
    }
    this.fade = f;
    this.e += N; this.pos = 0;
  }
  /* `k` muestras del motor: lo que quede del bloque y los que hagan falta. */
  gen(L, R, k) {
    const N = this.N;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const m = Math.min(k - j, N - this.pos), p = this.pos;
      for (let q = 0; q < m; q++) { L[j + q] = this.bL[p + q]; R[j + q] = this.bR[p + q]; }
      for (let v = 0; v < 6; v++) {
        if (!this.rt[v]) continue;
        const DL = this.dL[v], DR = this.dR[v], SL = this.sL[v], SR = this.sR[v];
        for (let q = 0; q < m; q++) { DL[j + q] = SL[p + q]; DR[j + q] = SR[p + q]; }
      }
      j += m; this.pos += m;
    }
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0];
    if (this.f0 < 0) this.f0 = currentFrame;
    const act = this.act; act.length = 0;
    for (let v = 0; v < 6; v++) {
      this.rt[v] = 0;
      const o = this.ruta[v] ? outputs[1 + v] : null;
      if (!o || !o[0]) continue;
      const oL = o[0], oR = o[1] || o[0];
      if (!this.src) { this.dL[v] = oL; this.dR[v] = oR; this.rt[v] = 1; continue; }
      const xx = this.xs[v];
      if (!xx) continue;
      xx.oL = oL; xx.oR = oR; this.dL[v] = xx.tL; this.dR[v] = xx.tR; this.rt[v] = 1;
      act.push(xx);
    }
    if (!this.src) this.gen(L, R, L.length);
    else this.src.saca(L, R, L.length, (l, r, k) => this.gen(l, r, k), act);
    return true;
  }
}
registerProcessor('lxrdrums-proc', LxrDrumsProcessor);
/* El binario de `_fuentes/elements-wasm/elem.wasm`, en base64 sin relleno.
   (6-dic-2026) Con la cuerda afinada (`_fuentes/elements-wasm/afinada`): la
   nota de CUERDA y CUERDAS es la que se toca, también con la GEOMETRÍA en el
   puente curvo y en la rigidez. MODAL y OMINOUS, igual bit a bit. */
