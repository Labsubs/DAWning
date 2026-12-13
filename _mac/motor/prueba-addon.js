/* Un addon de mentira para probar el motor sin aparato (banco/multinucleo.js,
   fase 4): el reloj lo da quien prueba, por memoria compartida. `reloj`:
   [0] el bloque pedido (−1 para acabar), [1] el último hecho. Las entradas
   salen de `ent` y la salida queda en `sal`. */
'use strict';
module.exports = P => {
  const reloj = new Int32Array(P.reloj), salC = new Float32Array(P.sal), entC = P.ent ? new Float32Array(P.ent) : null;
  /* (6j) `marcas`: cuándo acabó cada bloque (pares [bloque, ms]), para que el
     banco al ritmo del aparato (RITMO=1) cuente los cortes sin fiarse de sus
     propias esperas. */
  const marcas = P.marcas ? new Float64Array(P.marcas) : null, NM = marcas ? marcas.length >> 1 : 0;
  let salR = null, entR = null, visto = 0;
  return {
    registrar(h, e, s) { entR = e; salR = s; },
    unirse() { return 'prueba (sin aparato)'; },
    esperarR() {
      for (;;) {
        const v = Atomics.load(reloj, 0);
        if (v < 0) return -1;
        if (v > visto) { visto = v; if (entC && entR) entR.set(entC.subarray(0, entR.length)); return v; }
        Atomics.wait(reloj, 0, v, 1000);
      }
    },
    hechoR(h, gen) { salC.set(salR.subarray(0, salC.length)); if (marcas) { const i = gen % NM; marcas[2 * i] = gen; marcas[2 * i + 1] = Number(process.hrtime.bigint()) / 1e6; } Atomics.store(reloj, 1, gen); Atomics.notify(reloj, 1); },
    salir() { }
  };
};
