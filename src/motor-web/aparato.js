/* ============================================================================
   EL APARATO DEL MOTOR EN WEB WORKERS (16-dic-2026): hace de Core Audio para
   el hilo 0, como prueba-addon.js en el banco. El reloj lo da el worklet de
   salida (salida.js): en su llamada c pide el bloque c y suena el c−(K−1),
   que el hilo 0 ha dejado en un anillo de K bloques (`tags`: qué bloque hay
   en cada hueco). Chrome llama al worklet a ráfagas (las del búfer del
   aparato), así que el anillo tiene que cubrir una ráfaga. Los bloques se
   calculan de uno en uno; los que ya no llegarían al anillo, se saltan. Lo
   que entra, del anillo `ent` (el hueco del bloque que se va a calcular).
   ========================================================================== */
module.exports = P => {
  const reloj = new Int32Array(P.reloj), K = P.K, NOUT = P.nout, B = P.B, anillo = new Float32Array(P.sal), tags = new Int32Array(P.tags);
  const NIN = P.nin | 0, entA = NIN ? new Float32Array(P.ent) : null;
  let salR = null, entR = null, visto = 0;
  const traer = g => { if (entA && entR) { const s = (g % K) * NIN * B; entR.set(entA.subarray(s, s + NIN * B)); } return g; };
  return {
    registrar(h, e, s) { salR = s; entR = e; },
    unirse() { return 'Chrome, en un Web Worker (anillo de ' + K + ' bloques)'; },
    async esperarRA() {
      for (;;) {
        const v = Atomics.load(reloj, 0);
        if (v < 0) return -1;
        if (v > visto) { visto = v - visto > K - 1 ? v - (K - 1) + 1 : visto + 1; return traer(visto); }
        const w = Atomics.waitAsync(reloj, 0, v, 1000); if (w.async) await w.value;
      }
    },
    esperarR() { throw new Error('el motor en Web Workers espera con esperarRA'); },
    hechoR(h, gen) { const s = gen % K; anillo.set(salR.subarray(0, NOUT * B), s * NOUT * B); Atomics.store(tags, s, gen); Atomics.store(reloj, 1, gen); },
    salir() { }
  };
};
