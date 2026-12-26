/* ============================================================================
   ECO DE DALAI (26-dic-2026, revisión del motor)
   Las repeticiones del Delay, en un solo procesador. Antes eran nodos del
   navegador (`createDelay` con su realimentación) en un ciclo, y un ciclo de
   nodos sólo se puede cortar leyendo el bloque anterior: cada repetición
   llegaba un búfer más tarde que la de antes. Con 250 ms y un búfer de 4.096
   a 48 kHz sonaban a 250, 585 y 921 ms; con 128, a 250, 503 y 755. Y como al
   exportar se calcula siempre con bloques de 128, lo exportado no era lo que
   se había oído. Aquí el lazo se cierra muestra a muestra: cada repetición cae
   en su sitio con cualquier búfer, en el motor y en Chrome.

   Lo demás es lo de antes, cuenta por cuenta: el retardo leído con
   interpolación lineal, el paso bajo de Web Audio (Q de 1 dB) dentro del
   lazo, las ganancias que saltan con el mando y el reparto a potencia
   constante de los rebotes.

   · Normal: cada canal con su línea. entrada + eco·fb → línea → filtro → eco.
   · Ping pong: la entrada, a mono, entra por la línea de la izquierda; el eco
     de la izquierda pasa a la derecha y el de la derecha vuelve a la
     izquierda, cada paso por su filtro y multiplicado por `fb`.
   Los dos caminos conviven: al cambiar de uno a otro se cruza en 20 ms lo que
   ENTRA en cada uno, y el que se deja se vacía solo.

   EN REPOSO. Sin entrada y con lo que queda por debajo de 1e-10 (−200 dB) durante más
   de un retardo, limpia sus líneas y no hace nada (`duerme`): dormir.js lo
   sabe por su regla (`eco-proc`).
   ========================================================================== */
class EcoFiltro {                       // el paso bajo de Web Audio, en doble precisión
  constructor() { this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
  limpiar() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  callado() { return Math.abs(this.x1) < 1e-10 && Math.abs(this.x2) < 1e-10 && Math.abs(this.y1) < 1e-10 && Math.abs(this.y2) < 1e-10; }
}
class EcoProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { t: 0.25, fb: 0.4, tone: 6000, pp: 0, amp: 1 };
    let n = 1; while (n < 4 * sampleRate + 8) n <<= 1;       // cuatro segundos, lo más que se puede pedir
    this.m = n - 1; this.w = 0;
    /* Las líneas, a la primera que hagan falta: el ping pong casi nunca está. */
    this.nL = null; this.nR = null; this.rL = null; this.rR = null;
    this.fnL = new EcoFiltro(); this.fnR = new EcoFiltro(); this.fpL = new EcoFiltro(); this.fpR = new EcoFiltro();
    this.g = 0;                           // cuánto entra en el ping pong: 0 normal, 1 ping pong
    this.nuevo = true;                    // antes del primer bloque no hay nada que cruzar
    this.quietas = 0; this.duerme = true;
    this.c = new Float64Array(5); this.cTono = -1;
    this.port.onmessage = e => { const m = e.data || {}; if (m.t === 'p') this.p[m.k] = +m.v; };
  }
  coeficientes() {
    const f = this.p.tone; this.cTono = f;
    const x = Math.max(0, Math.min(1, f / (sampleRate / 2))), c = this.c;
    if (x >= 1) { c[0] = 1; c[1] = c[2] = c[3] = c[4] = 0; return; }
    const th = Math.PI * x, al = Math.sin(th) / (2 * Math.pow(10, 1 / 20)), co = Math.cos(th), a0 = 1 + al, b = (1 - co) / 2;
    c[0] = b / a0; c[1] = 2 * b / a0; c[2] = b / a0; c[3] = -2 * co / a0; c[4] = (1 - al) / a0;
  }
  /* Un camino, un bloque: `cruz`, si el eco de cada línea alimenta a la otra
     (ping pong) o a sí misma. Devuelve lo más alto que ha entrado en las líneas. */
  camino(A, Bb, FA, FB, iL, iR, L, R, n, cruz, g0, paso, gL, gR) {
    const m = this.m, c = this.c, b0 = c[0], b1 = c[1], b2 = c[2], a1 = c[3], a2 = c[4], fb = this.p.fb;
    const d = Math.max(1, Math.min(m - 2, this.p.t * sampleRate)), di = Math.floor(d), fr = d - di;
    let w = this.w, pico = 0, g = g0;
    let ax1 = FA.x1, ax2 = FA.x2, ay1 = FA.y1, ay2 = FA.y2, bx1 = FB.x1, bx2 = FB.x2, by1 = FB.y1, by2 = FB.y2;
    for (let i = 0; i < n; i++) {
      const p0 = (w - di) & m, p1 = (w - di - 1) & m;
      const a = A[p0] + (A[p1] - A[p0]) * fr, b = Bb[p0] + (Bb[p1] - Bb[p0]) * fr;
      const ya = b0 * a + b1 * ax1 + b2 * ax2 - a1 * ay1 - a2 * ay2; ax2 = ax1; ax1 = a; ay2 = ay1; ay1 = ya;
      const yb = b0 * b + b1 * bx1 + b2 * bx2 - a1 * by1 - a2 * by2; bx2 = bx1; bx1 = b; by2 = by1; by1 = yb;
      if (paso) { g += paso; if (g > 1) g = 1; else if (g < 0) g = 0; }
      let sa, sb;
      if (cruz) {
        sa = 0.5 * (iL[i] + iR[i]) * g + yb * fb; sb = ya * fb;
        L[i] += ya * gL + yb * gR; R[i] += ya * gR + yb * gL;
      } else {
        const e = 1 - g;
        sa = iL[i] * e + ya * fb; sb = iR[i] * e + yb * fb;
        L[i] += ya; R[i] += yb;
      }
      A[w] = sa; Bb[w] = sb;
      const x = Math.abs(sa) + Math.abs(sb); if (x > pico) pico = x;
      w = (w + 1) & m;
    }
    FA.x1 = ax1; FA.x2 = ax2; FA.y1 = ay1; FA.y2 = ay2; FB.x1 = bx1; FB.x2 = bx2; FB.y1 = by1; FB.y2 = by2;
    return pico;
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const L = out[0], R = out[1] || out[0], n = L.length, p = this.p;
    L.fill(0); if (R !== L) R.fill(0);
    const hay = !!(inp && inp[0]), destino = p.pp > 0.5 ? 1 : 0;
    if (this.duerme) {
      let algo = false;
      if (hay) for (let c = 0; c < inp.length && !algo; c++) { const x = inp[c]; for (let i = 0; i < n; i++) if (x[i] !== 0) { algo = true; break; } }
      if (!algo) { this.g = destino; return true; }
      this.duerme = false; this.quietas = 0;
    }
    if (this.nuevo) { this.nuevo = false; this.g = destino; }
    if (p.tone !== this.cTono) this.coeficientes();
    if (!hay && (!this.cero || this.cero.length < n)) this.cero = new Float32Array(n);
    const iL = hay ? inp[0] : this.cero, iR = hay && inp[1] ? inp[1] : iL;
    const g0 = this.g, paso = g0 === destino ? 0 : (destino ? 1 : -1) / (0.02 * sampleRate);
    let pico = 0;
    if (g0 < 1 || destino < 1 || this.nL) {
      if (!this.nL) { this.nL = new Float32Array(this.m + 1); this.nR = new Float32Array(this.m + 1); }
      pico = this.camino(this.nL, this.nR, this.fnL, this.fnR, iL, iR, L, R, n, false, g0, paso, 1, 1);
    }
    if (g0 > 0 || destino > 0 || this.rL) {
      if (!this.rL) { this.rL = new Float32Array(this.m + 1); this.rR = new Float32Array(this.m + 1); }
      const x = (1 - Math.max(-1, Math.min(1, p.amp))) / 2 * Math.PI / 2;      // el eco de la izquierda, en −amp
      pico = Math.max(pico, this.camino(this.rL, this.rR, this.fpL, this.fpR, iL, iR, L, R, n, true, g0, paso, Math.cos(x), Math.sin(x)));
    }
    this.w = (this.w + n) & this.m;
    if (paso) { const g = g0 + paso * n; this.g = destino ? Math.min(1, g) : Math.max(0, g); if (Math.abs(this.g - destino) < 1e-9) this.g = destino; }
    /* ¿Se ha quedado callado? */
    if (pico > 1e-10) this.quietas = 0;
    else if ((this.quietas += n) > p.t * sampleRate + 4 && this.fnL.callado() && this.fnR.callado() && this.fpL.callado() && this.fpR.callado()) {
      for (const x of [this.nL, this.nR, this.rL, this.rR]) if (x) x.fill(0);
      this.fnL.limpiar(); this.fnR.limpiar(); this.fpL.limpiar(); this.fpR.limpiar();
      this.w = 0; this.duerme = true;
    }
    return true;
  }
}
registerProcessor('eco-proc', EcoProcessor);

