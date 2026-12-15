/* ============================================================================
   OTTER · compresión hacia arriba y hacia abajo en tres bandas
   Pedido por Lord Labsubs el 12-dic-2026. Es el compresor multibanda de
   Vital, de Matt Tytel —`src/synthesis/effects/compressor.cpp` y el
   `linkwitz_riley_filter.cpp` que usa—, en la versión suelta de vitOTT de
   Yegor Suslin, que le pone los mandos de PROFUNDIDAD, ARRIBA y ABAJO y los
   valores de fábrica. GPL-3.0 o posterior, como DAWning:

     Copyright 2013-2019 Matt Tytel · 2021 Yegor Suslin
     vital is free software: you can redistribute it and/or modify it under
     the terms of the GNU General Public License as published by the Free
     Software Foundation, either version 3 of the License, or (at your
     option) any later version.

   LO QUE HACE, banda a banda y canal a canal (cada canal escucha lo suyo,
   como en el original):
     · DOS ENVOLVENTES DE LA POTENCIA (x²), con el mismo ataque y la misma
       caída: e = (x² + e·N)/(N + 1), con N muestras de ataque si x² sube por
       encima de e y de caída si no. La de ARRIBA no baja nunca del umbral de
       arriba (U²) y la de ABAJO no sube nunca del de abajo (L²).
     · LA GANANCIA es (U²/eₐ)^(rₐ/2) · (L²/e_b)^(r_b/2), recortada a 0…32
       (+30 dB). Por encima de U baja (compresión hacia abajo); por debajo de
       L sube (compresión hacia arriba); entre los dos, nada. Las ratios de
       cada banda son las de vitOTT (`OTR_RU`, `OTR_RL`) por PROFUNDIDAD y por
       ARRIBA o ABAJO, y la de arriba se queda en 0…1 y la de abajo en −1…1.
     · LOS TIEMPOS de cada banda (`OTR_ATK`, `OTR_REL`: los graves los más
       lentos) por e^(8·t − 4) con t de 0 a 1 —ATAQUE y RELEASE, al 50 % ×1—,
       y nunca menos de 5 muestras.
     · LA MEZCLA y la GANANCIA de la banda, en recta dentro del bloque: lo
       que sale es la banda limpia más (comprimida·ganancia − limpia)·mezcla.
   LOS CRUCES, Linkwitz-Riley de cuarto orden: los graves salen del primero y
   pasan por el pasatodo del segundo —el original los mete en el mismo filtro
   y vuelve a sumar sus dos mitades, que es lo mismo—, así que las tres
   bandas suman plano en magnitud y la mezcla seca va en su fase.
   LO QUE ES DE DAWNING: la ganancia en logaritmos —un logaritmo por
   envolvente sólo cuando su umbral manda, y una exponencial—, que da el
   mismo número que las dos potencias del original y cuesta la mitad; los
   cruces se deslizan en escala logarítmica (`OTR_TAU`) y los coeficientes se
   rehacen sólo si se mueven; y la red de seguridad: un estado que no es
   finito se vacía, y lo que ya es ruido de redondeo (< 1e-30) se pone a cero
   —en el motor nativo, un subnormal cuesta cien veces más y no deja dormir—.
   Al visor sube cada 1024 muestras el nivel de cada banda, entrando y
   saliendo, en dB (`OTR_VIS`).
   ========================================================================== */
const OTR_ATK = [2.8, 1.4, 0.7];          // ms: graves, medios, agudos (kLowAttackMs, kBandAttackMs, kHighAttackMs)
const OTR_REL = [40, 28, 15];             // ms (kLowReleaseMs, kBandReleaseMs, kHighReleaseMs)
const OTR_RU = [0.9, 0.857, 1];           // ratio de arriba de vitOTT, por banda
const OTR_RL = [0.8, 0.8, 0.8];           // ratio de abajo
const OTR_GMAX = 32;                      // kMaxExpandMult: +30 dB
const OTR_NMIN = 5;                       // kMinSampleEnvelope
const OTR_TAU = 0.02;                     // s: lo que tarda un cruce en seguir al mando
const OTR_VIS = 1024;                     // muestras entre lecturas del visor
const OTR_SUELO = -200;                   // dB de una banda callada
const OTR_DEF = { prof: 100, arr: 100, aba: 100, atk: 50, rel: 50, ent: 0, out: 0, mix: 100,
  c1: 120, c2: 2500, g1: 16.3, g2: 11.7, g3: 16.3, ua1: -28, ub1: -35, ua2: -25, ub2: -36, ua3: -30, ub3: -35 };
/* Los coeficientes de un Butterworth de segundo orden (Q = √½), los de
   `LinkwitzRileyFilter::computeCoefficients`, en el orden b0 b1 b2 a1 a2 de
   `otrBiquad`; y el pasatodo, que es la suma de los dos LR4 del mismo corte. */
function otrCoefs(f, sr, c, o) {
  const w = 1 / Math.tan(Math.PI * Math.min(f, sr * 0.49) / sr), w2 = w * w, m = 1 / (1 + Math.SQRT2 * w + w2);
  const a1 = 2 * (1 - w2) * m, a2 = (1 - Math.SQRT2 * w + w2) * m;
  c[o] = m; c[o + 1] = 2 * m; c[o + 2] = m; c[o + 3] = a1; c[o + 4] = a2;                // paso bajo
  c[o + 5] = w2 * m; c[o + 6] = -2 * w2 * m; c[o + 7] = w2 * m; c[o + 8] = a1; c[o + 9] = a2;   // paso alto
  c[o + 10] = a2; c[o + 11] = a1; c[o + 12] = 1; c[o + 13] = a1; c[o + 14] = a2;          // pasatodo
}
class OtterProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = Object.assign({}, OTR_DEF);
    const ini = o && o.processorOptions && o.processorOptions.p;
    if (ini) for (const k in ini) if (k in this.p) this.p[k] = +ini[k];
    /* Los coeficientes: 15 por cruce (paso bajo, paso alto, pasatodo). */
    this.co = new Float64Array(30);
    this.fc = new Float64Array(2);          // los cruces que suenan, deslizándose
    this.fco = new Float64Array(2);         // con cuáles se hicieron los coeficientes
    /* El estado de los filtros, dos números por biquad y canal: por canal,
       0 y 1 el paso bajo de c1 (dos etapas), 2 y 3 su paso alto, 4 y 5 el
       paso bajo de c2, 6 y 7 su paso alto y 8 el pasatodo de c2 en los
       graves: 18 números. */
    this.z = new Float64Array(36);
    /* Las envolventes, por banda y canal (índice banda·2 + canal). */
    this.eA = new Float64Array(6); this.eB = new Float64Array(6);
    /* Lo que se desliza dentro del bloque: la ganancia lineal de cada banda y
       la mezcla, desde donde acabó el bloque anterior. */
    this.gB = new Float64Array(3); this.mixA = this.p.mix / 100;
    for (let b = 0; b < 3; b++) this.gB[b] = Math.pow(10, Math.max(-30, Math.min(30, this.p['g' + (b + 1)])) / 20);
    this.gIn = Math.pow(10, this.p.ent / 20); this.gOut = Math.pow(10, this.p.out / 20);
    /* Las cuentas de cada bloque, por banda: muestras de ataque y caída con su
       escala, umbrales al cuadrado y en logaritmo, y las ratios. */
    this.K = new Float64Array(3 * 10);
    this.medIn = new Float64Array(3); this.medOut = new Float64Array(3); this.nv = 0;
    this.vis = new Float64Array(6).fill(OTR_SUELO); this.vq = false;
    this.cortes(true);
    this.port.onmessage = e => {
      const m = e.data;
      if (!m || m.t !== 'p' || !(m.k in this.p)) return;
      this.p[m.k] = +m.v;
    };
  }
  /* Los cruces que pide el mando, el primero por debajo del segundo. */
  objetivo(k) {
    const c1 = Math.max(20, Math.min(18000, +this.p.c1 || 120)), c2 = Math.max(20, Math.min(18000, +this.p.c2 || 2500));
    return k === 0 ? Math.min(c1, c2) : Math.max(c1, c2);
  }
  /* Desliza los cruces un bloque y rehace los coeficientes que se mueven. */
  cortes(deGolpe, n) {
    const a = deGolpe ? 1 : 1 - Math.exp(-n / (OTR_TAU * sampleRate));
    for (let k = 0; k < 2; k++) {
      const obj = this.objetivo(k), f = this.fc[k];
      let nf = deGolpe || !(f > 0) ? obj : Math.exp(Math.log(f) + (Math.log(obj) - Math.log(f)) * a);
      if (Math.abs(nf / obj - 1) < 1e-4) nf = obj;
      this.fc[k] = nf;
      if (nf !== this.fco[k]) { this.fco[k] = nf; otrCoefs(nf, sampleRate, this.co, 15 * k); }
    }
  }
  /* Lo que vale para todo el bloque, por banda. */
  preparar() {
    const p = this.p, K = this.K, spm = sampleRate / 1000;
    const prof = Math.max(0, Math.min(100, p.prof)) / 100;
    const arr = Math.max(0, Math.min(200, p.arr)) / 100, aba = Math.max(0, Math.min(200, p.aba)) / 100;
    const ea = Math.exp(Math.max(0, Math.min(1, p.atk / 100)) * 8 - 4), er = Math.exp(Math.max(0, Math.min(1, p.rel / 100)) * 8 - 4);
    for (let b = 0; b < 3; b++) {
      const o = b * 10, B = b + 1;
      const Na = Math.max(OTR_NMIN, ea * OTR_ATK[b] * spm), Nr = Math.max(OTR_NMIN, er * OTR_REL[b] * spm);
      const uA = Math.pow(10, Math.max(-100, Math.min(12, p['ua' + B])) / 10);    // (10^(dB/20))²
      const uB = Math.pow(10, Math.max(-100, Math.min(12, p['ub' + B])) / 10);
      K[o] = Na; K[o + 1] = 1 / (Na + 1); K[o + 2] = Nr; K[o + 3] = 1 / (Nr + 1);
      K[o + 4] = uA; K[o + 5] = Math.log(uA); K[o + 6] = uB; K[o + 7] = Math.log(uB);
      K[o + 8] = Math.max(0, Math.min(1, OTR_RU[b] * prof * aba)) * 0.5;
      K[o + 9] = Math.max(-1, Math.min(1, OTR_RL[b] * prof * arr)) * 0.5;
    }
  }
  /* LA RED: un estado que no es finito se vacía; el ruido de redondeo, a cero. */
  sano() {
    const z = this.z;
    let s = 0;
    for (let i = 0; i < z.length; i++) { const v = z[i]; s += v; if (v < 1e-30 && v > -1e-30) z[i] = 0; }
    for (let i = 0; i < 6; i++) { s += this.eA[i] + this.eB[i]; if (this.eB[i] < 1e-20) this.eB[i] = 0; }
    if (!Number.isFinite(s)) { z.fill(0); this.eA.fill(0); this.eB.fill(0); }
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, inp = inputs[0], p = this.p;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    const oL = out[0], oR = out.length > 1 ? out[1] : null;
    this.sano();
    this.cortes(false, n);
    this.preparar();
    const co = this.co, z = this.z, K = this.K, eA = this.eA, eB = this.eB;
    /* La entrada, la salida, la mezcla y las ganancias de banda: en recta
       desde el bloque anterior. */
    const gIn0 = this.gIn, gIn1 = Math.pow(10, Math.max(-24, Math.min(24, p.ent)) / 20);
    const gOut0 = this.gOut, gOut1 = Math.pow(10, Math.max(-24, Math.min(24, p.out)) / 20);
    const mix0 = this.mixA, mix1 = Math.max(0, Math.min(100, p.mix)) / 100;
    const g0 = this.gB, g1a = Math.pow(10, Math.max(-30, Math.min(30, p.g1)) / 20),
      g1b = Math.pow(10, Math.max(-30, Math.min(30, p.g2)) / 20), g1c = Math.pow(10, Math.max(-30, Math.min(30, p.g3)) / 20);
    const dIn = (gIn1 - gIn0) / n, dOut = (gOut1 - gOut0) / n, dMix = (mix1 - mix0) / n;
    const dGa = (g1a - g0[0]) / n, dGb = (g1b - g0[1]) / n, dGc = (g1c - g0[2]) / n;
    const mi = this.medIn, mo = this.medOut;
    for (let c = 0; c < 2; c++) {
      const x0 = c ? iR : iL, y = c ? oR : oL;
      if (!y) continue;
      const zo = c * 18;
      let gin = gIn0, gout = gOut0, mx = mix0, ga = g0[0], gb = g0[1], gc = g0[2];
      for (let i = 0; i < n; i++) {
        gin += dIn; gout += dOut; mx += dMix; ga += dGa; gb += dGb; gc += dGc;
        const x = x0 ? x0[i] * gin : 0;
        /* LOS CRUCES. Un biquad en forma directa II traspuesta: dos números
           de estado. Primer corte: paso bajo y paso alto, dos etapas cada uno. */
        let s, v;
        v = co[0] * x + z[zo]; z[zo] = co[1] * x - co[3] * v + z[zo + 1]; z[zo + 1] = co[2] * x - co[4] * v; s = v;
        v = co[0] * s + z[zo + 2]; z[zo + 2] = co[1] * s - co[3] * v + z[zo + 3]; z[zo + 3] = co[2] * s - co[4] * v; let lo = v;
        v = co[5] * x + z[zo + 4]; z[zo + 4] = co[6] * x - co[8] * v + z[zo + 5]; z[zo + 5] = co[7] * x - co[9] * v; s = v;
        v = co[5] * s + z[zo + 6]; z[zo + 6] = co[6] * s - co[8] * v + z[zo + 7]; z[zo + 7] = co[7] * s - co[9] * v; const re = v;
        // segundo corte, sobre lo de arriba del primero
        v = co[15] * re + z[zo + 8]; z[zo + 8] = co[16] * re - co[18] * v + z[zo + 9]; z[zo + 9] = co[17] * re - co[19] * v; s = v;
        v = co[15] * s + z[zo + 10]; z[zo + 10] = co[16] * s - co[18] * v + z[zo + 11]; z[zo + 11] = co[17] * s - co[19] * v; const mid = v;
        v = co[20] * re + z[zo + 12]; z[zo + 12] = co[21] * re - co[23] * v + z[zo + 13]; z[zo + 13] = co[22] * re - co[24] * v; s = v;
        v = co[20] * s + z[zo + 14]; z[zo + 14] = co[21] * s - co[23] * v + z[zo + 15]; z[zo + 15] = co[22] * s - co[24] * v; const hi = v;
        // los graves, por el pasatodo del segundo corte
        v = co[25] * lo + z[zo + 16]; z[zo + 16] = co[26] * lo - co[28] * v + z[zo + 17]; z[zo + 17] = co[27] * lo - co[29] * v; lo = v;
        let suma = 0;
        for (let b = 0; b < 3; b++) {
          const xb = b === 0 ? lo : b === 1 ? mid : hi, k = b * 10, e = b * 2 + c;
          const s2 = xb * xb;
          let a = eA[e];
          a = s2 > a ? (s2 + a * K[k]) * K[k + 1] : (s2 + a * K[k + 2]) * K[k + 3];
          if (a < K[k + 4]) a = K[k + 4];
          eA[e] = a;
          let bb = eB[e];
          bb = s2 > bb ? (s2 + bb * K[k]) * K[k + 1] : (s2 + bb * K[k + 2]) * K[k + 3];
          if (bb > K[k + 6]) bb = K[k + 6];
          eB[e] = bb;
          /* La ganancia, en logaritmos: (U²/eₐ)^rₐ · (L²/e_b)^r_b. Una
             envolvente pegada a su umbral no aporta nada, y no se calcula. */
          let lg = 0;
          const ru = K[k + 8], rl = K[k + 9];
          if (ru !== 0 && a > K[k + 4]) lg = ru * (K[k + 5] - Math.log(a));
          if (rl !== 0 && bb < K[k + 6]) lg += bb > 0 ? rl * (K[k + 7] - Math.log(bb)) : (rl > 0 ? Infinity : -Infinity);
          let g = lg === 0 ? 1 : Math.exp(lg);
          if (g > OTR_GMAX) g = OTR_GMAX;
          const gban = b === 0 ? ga : b === 1 ? gb : gc;
          const yb = xb + (g * xb * gban - xb) * mx;
          suma += yb;
          mi[b] += s2; mo[b] += yb * yb;
        }
        y[i] = suma * gout;
      }
    }
    this.gIn = gIn1; this.gOut = gOut1; this.mixA = mix1; g0[0] = g1a; g0[1] = g1b; g0[2] = g1c;
    /* EL VISOR: el nivel medio de cada banda, entrando y saliendo, de los dos
       canales juntos. Callada, `OTR_SUELO`, siempre el mismo número; y una
       vez mandado el suelo, mientras siga callada el contador no corre: así
       el estado se queda quieto y el motor la puede dormir. */
    let quieta = true;
    for (let b = 0; b < 3; b++) if (mi[b] !== 0 || mo[b] !== 0) quieta = false;
    if (quieta && this.vq) return true;
    this.nv += n;
    if (this.nv >= OTR_VIS) {
      const v = this.vis, q = 1 / (2 * this.nv);
      for (let b = 0; b < 3; b++) {
        const a = mi[b] * q, s = mo[b] * q;
        v[b] = a > 1e-20 ? 10 * Math.log10(a) : OTR_SUELO;
        v[3 + b] = s > 1e-20 ? 10 * Math.log10(s) : OTR_SUELO;
        mi[b] = 0; mo[b] = 0;
      }
      this.nv = 0; this.vq = quieta;
      this.port.postMessage(v);
    }
    return true;
  }
}
registerProcessor('otter-proc', OtterProcessor);

