/* ============================================================================
   LA SALIDA DEL MOTOR EN WEB WORKERS (16-dic-2026): el único AudioWorklet de
   ese contexto. No calcula nada (en el hilo de audio de Chrome no se puede
   esperar: Atomics.wait está prohibido): copia del anillo lo que el hilo 0
   ha dejado y pide el bloque siguiente. Antes de sonar espera a tener el
   anillo lleno. `R`: [0] el bloque pedido (−1 para acabar), [1] el último
   hecho, [2] el que suena, [3] los bloques que no llegaron. Lo que entra (getUserMedia) lo deja en
   otro anillo, `ent`: el de la llamada c en el hueco c % K, para el bloque c.
   ========================================================================== */
class MotorWebSalida extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions;
    this.R = new Int32Array(p.reloj); this.A = new Float32Array(p.sal); this.T = new Int32Array(p.tags);
    this.K = p.K; this.B = p.B; this.NOUT = p.nout; this.NIN = p.nin | 0; this.E = this.NIN ? new Float32Array(p.ent) : null; this.c = 0; this.on = false; this.prellenar = false;
    this.port.onmessage = e => {
      if (e.data === 'go') { this.on = true; this.c = 0; this.prellenar = true; }
      if (e.data === 'fin') { this.on = false; Atomics.store(this.R, 0, -1); Atomics.notify(this.R, 0); }
    };
  }
  process(i, o) {
    if (!this.on) return true;
    if (this.prellenar) {
      if (Atomics.load(this.T, (this.K - 1) % this.K) === this.K - 1) { this.prellenar = false; this.c = this.K - 1; }
      else { Atomics.store(this.R, 0, this.K - 1); Atomics.notify(this.R, 0); return true; }
    }
    const c = ++this.c, oi = c - (this.K - 1), out = o[0], s = oi % this.K, B = this.B, NOUT = this.NOUT;
    if (this.E) {
      const ent = i[0] || [], se = (c % this.K) * this.NIN * B;
      for (let ch = 0; ch < this.NIN; ch++) { const v = this.E.subarray(se + ch * B, se + (ch + 1) * B); if (ent[ch]) v.set(ent[ch]); else v.fill(0); }
    }
    if (Atomics.load(this.T, s) === oi) { for (let ch = 0; ch < out.length && ch < NOUT; ch++) out[ch].set(this.A.subarray((s * NOUT + ch) * B, (s * NOUT + ch + 1) * B)); }
    else Atomics.add(this.R, 3, 1);
    Atomics.store(this.R, 2, oi);
    Atomics.store(this.R, 0, c); Atomics.notify(this.R, 0);
    return true;
  }
}
registerProcessor('motor-web-salida', MotorWebSalida);
