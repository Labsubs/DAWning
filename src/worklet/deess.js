/* ============================================================================
   DEESS · el desesador
   Pedido por Lord Labsubs el 12-dic-2026. Es el Deesser de Calf Studio Gear
   (`src/modules_comp.cpp`, `deesser_audio_module`, de Markus Schmidt, con el
   `gain_reduction_audio_module` —el compresor de Thor Harald Johansen— que
   lleva dentro), con los filtros RBJ de `biquad.h` y la interpolación de
   Hermite de `primitives.h`. LGPL-2.1 o posterior, que entra en la GPL-3.0
   de DAWning:

     Copyright (C) 2001-2010 Krzysztof Foltman, Markus Schmidt, Thor Harald
     Johansen and others. This program is free software; you can
     redistribute it and/or modify it under the terms of the GNU Lesser
     General Public License as published by the Free Software Foundation;
     either version 2 of the License, or (at your option) any later version.

   LA CLAVE es la señal pasada por un paso alto en 0,83 × DIVISIÓN —con su
   GANANCIA—, y por una campana en PICO con su NIVEL y su Q: lo que se oye
   con ESCUCHAR. Su nivel, la MEDIA de los dos canales (`stereo_link` 0 en el
   original: los dos bajan juntos), entra en un detector de pico o de RMS con
   ataque de HOLGURA/4 ms y caída 1,33 veces más lenta, y la ganancia sale de
   la ley de Thor: por encima del UMBRAL, la RATIO, con una rodilla de 2,8
   (±2,2 dB) hecha con un polinomio de Hermite.
     ANCHO    · la ganancia baja la señal entera.
     PARTIDO  · sólo lo que está por encima de DIVISIÓN; lo de debajo pasa
                limpio.
   LO QUE ES DE DAWNING, y se midió: el reparto de PARTIDO. El original suma
   un paso bajo en 1,17 × DIVISIÓN y un paso alto en 0,83 × DIVISIÓN, de
   segundo orden, y esa suma no es plana: sin comprimir nada, deja un hueco
   de 7,3 dB justo en la división (medido con la fórmula a 48 kHz, de 2 a
   18 kHz, con la división en 6 kHz). Aquí son los dos Linkwitz-Riley de cuarto orden
   de la división, que suman plano: sin comprimir, PARTIDO es la señal por un
   pasatodo. Y la red de seguridad de la casa: un estado que no es finito se
   vacía, y el ruido de redondeo, a cero.
   Al visor sube cada 512 muestras la reducción más honda del tramo y el pico
   de la clave, en dB.
   ========================================================================== */
const DSS_RODILLA = 2.8;                     // la de Calf: ±√2,8 en amplitud
const DSS_VIS = 512;
const DSS_DEF = { det: 0, modo: 0, thr: -18, ratio: 3, lax: 15, mk: 0, f1: 6000, g1: 0, f2: 4500, g2: 12, q2: 1, lis: 0 };
/* La interpolación de Hermite de Calf (`hermite_interpolation`). */
function dssHermite(x, x0, x1, p0, p1, m0, m1) {
  const w = x1 - x0, t = (x - x0) / w, t2 = t * t, t3 = t2 * t;
  m0 *= w; m1 *= w;
  return p0 + m0 * t + (-3 * p0 - 2 * m0 + 3 * p1 - m1) * t2 + (2 * p0 + m0 - 2 * p1 + m1) * t3;
}
/* Un biquad RBJ en el orden b0 b1 b2 a1 a2, normalizado. */
function dssPon(c, o, b0, b1, b2, a0, a1, a2) { c[o] = b0 / a0; c[o + 1] = b1 / a0; c[o + 2] = b2 / a0; c[o + 3] = a1 / a0; c[o + 4] = a2 / a0; }
class DeessProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = Object.assign({}, DSS_DEF);
    const ini = o && o.processorOptions && o.processorOptions.p;
    if (ini) for (const k in ini) if (k in this.p) this.p[k] = +ini[k];
    /* Coeficientes: 0 el paso alto de la clave, 5 la campana, 10 y 15 el
       paso bajo y el paso alto de la división (cada LR4, dos veces el mismo). */
    this.co = new Float64Array(20);
    this.firma = '';
    /* Estado: por canal, 2 números por biquad: clave (2), campana (2), dos
       etapas de paso bajo (4) y dos de paso alto (4) = 12. */
    this.z = new Float64Array(24);
    this.env = 0;                       // `linSlope`
    this.cv = { thres: 0, kS: 0, kS2: 0, kE: 0, kES: 0, cKE: 0, ratio: 1 };
    this.gr = 1; this.pk = 0; this.nv = 0; this.vq = false;
    this.vis = new Float64Array(2);
    this.port.onmessage = e => {
      const m = e.data;
      if (!m || m.t !== 'p' || !(m.k in this.p)) return;
      this.p[m.k] = +m.v;
    };
  }
  /* Los filtros, sólo si se ha movido algo de lo que los decide. */
  filtros() {
    const p = this.p, sr = sampleRate;
    const f1 = Math.max(10, Math.min(18000, p.f1)), f2 = Math.max(10, Math.min(18000, p.f2));
    const g1 = Math.pow(10, Math.max(-24, Math.min(24, p.g1)) / 20), g2 = Math.max(-24, Math.min(24, p.g2)), q2 = Math.max(0.1, Math.min(100, p.q2));
    const firma = f1 + '|' + g1 + '|' + f2 + '|' + g2 + '|' + q2;
    if (firma === this.firma) return;
    this.firma = firma;
    const c = this.co;
    {   // `set_hp_rbj(f1·(1 − 0,17), 0,707, sr, ganancia)`
      const w = 2 * Math.PI * Math.min(f1 * 0.83, sr * 0.49) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.707);
      dssPon(c, 0, g1 * (1 + cs) / 2, -g1 * (1 + cs), g1 * (1 + cs) / 2, 1 + al, -2 * cs, 1 - al);
    }
    {   // `set_peakeq_rbj(f2, q2, nivel, sr)`: A = √nivel
      const A = Math.pow(10, g2 / 40), w = 2 * Math.PI * Math.min(f2, sr * 0.49) / sr, al = Math.sin(w) / (2 * q2), cs = Math.cos(w);
      dssPon(c, 5, 1 + al * A, -2 * cs, 1 - al * A, 1 + al / A, -2 * cs, 1 - al / A);
    }
    {   // la división: Butterworth de segundo orden, dos veces cada uno = LR4
      const w = 2 * Math.PI * Math.min(f1, sr * 0.49) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2);
      dssPon(c, 10, (1 - cs) / 2, 1 - cs, (1 - cs) / 2, 1 + al, -2 * cs, 1 - al);
      dssPon(c, 15, (1 + cs) / 2, -(1 + cs), (1 + cs) / 2, 1 + al, -2 * cs, 1 - al);
    }
  }
  /* `update_curve` de Calf: la rodilla, en logaritmos. */
  curva() {
    const p = this.p, cv = this.cv;
    const thr = Math.pow(10, Math.max(-60, Math.min(0, p.thr)) / 20), r = Math.max(1, Math.min(20, p.ratio));
    const ks = Math.sqrt(DSS_RODILLA);
    cv.kS = thr / ks; cv.kS2 = cv.kS * cv.kS;
    cv.thres = Math.log(thr); cv.kE = Math.log(thr * ks); cv.kES = Math.log(cv.kS);
    cv.cKE = (cv.kE - cv.thres) / r + cv.thres; cv.ratio = r;
  }
  sano() {
    const z = this.z;
    let s = this.env;
    for (let i = 0; i < z.length; i++) { const v = z[i]; s += v; if (v < 1e-30 && v > -1e-30) z[i] = 0; }
    if (this.env < 1e-30) this.env = 0;
    if (!Number.isFinite(s)) { z.fill(0); this.env = 0; }
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, inp = inputs[0], p = this.p;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    const oL = out[0], oR = out.length > 1 ? out[1] : null;
    this.sano(); this.filtros(); this.curva();
    const c = this.co, z = this.z, cv = this.cv;
    const rms = p.det < 0.5, partido = p.modo >= 0.5, lis = p.lis >= 0.5;
    const lax = Math.max(1, Math.min(100, p.lax));
    const ca = Math.min(1, 1 / (lax * sampleRate / 4000)), cr = Math.min(1, 1 / (lax * 1.33 * sampleRate / 4000));
    const mk = Math.pow(10, Math.max(0, Math.min(36, p.mk)) / 20);
    const umbral = rms ? cv.kS2 : cv.kS, delta = 1 / cv.ratio;
    let env = this.env, gr = this.gr, pk = this.pk;
    for (let i = 0; i < n; i++) {
      const xl = iL ? iL[i] : 0, xr = iR ? iR[i] : 0;
      /* La clave, canal a canal: paso alto y campana. */
      let v, s;
      v = c[0] * xl + z[0]; z[0] = c[1] * xl - c[3] * v + z[1]; z[1] = c[2] * xl - c[4] * v; s = v;
      v = c[5] * s + z[2]; z[2] = c[6] * s - c[8] * v + z[3]; z[3] = c[7] * s - c[9] * v; const kl = v;
      v = c[0] * xr + z[12]; z[12] = c[1] * xr - c[3] * v + z[13]; z[13] = c[2] * xr - c[4] * v; s = v;
      v = c[5] * s + z[14]; z[14] = c[6] * s - c[8] * v + z[15]; z[15] = c[7] * s - c[9] * v; const kr = v;
      /* El detector: la media de los dos, y la envolvente de un polo. */
      let ab = ((kl < 0 ? -kl : kl) + (kr < 0 ? -kr : kr)) * 0.5;
      if (rms) ab *= ab;
      env += (ab - env) * (ab > env ? ca : cr);
      let g = 1;
      if (env > umbral) {
        let sl = Math.log(env); if (rms) sl *= 0.5;
        let gl = (sl - cv.thres) * delta + cv.thres;
        if (sl < cv.kE) gl = dssHermite(sl, cv.kES, cv.kE, cv.kES, cv.cKE, 1, delta);
        g = Math.exp(gl - sl);
      }
      if (g < gr) gr = g;
      const ak = kl < 0 ? -kl : kl, ak2 = kr < 0 ? -kr : kr;
      if (ak > pk) pk = ak; if (ak2 > pk) pk = ak2;
      let yl, yr;
      if (lis) { yl = kl; yr = kr; }
      else if (!partido) { yl = xl * g * mk; yr = xr * g * mk; }
      else {
        /* PARTIDO: lo de abajo limpio y lo de arriba comprimido, por los dos
           LR4 de la división. */
        let a = xl;
        v = c[10] * a + z[4]; z[4] = c[11] * a - c[13] * v + z[5]; z[5] = c[12] * a - c[14] * v; a = v;
        v = c[10] * a + z[6]; z[6] = c[11] * a - c[13] * v + z[7]; z[7] = c[12] * a - c[14] * v; const bl = v;
        a = xl;
        v = c[15] * a + z[8]; z[8] = c[16] * a - c[18] * v + z[9]; z[9] = c[17] * a - c[19] * v; a = v;
        v = c[15] * a + z[10]; z[10] = c[16] * a - c[18] * v + z[11]; z[11] = c[17] * a - c[19] * v; const al = v;
        a = xr;
        v = c[10] * a + z[16]; z[16] = c[11] * a - c[13] * v + z[17]; z[17] = c[12] * a - c[14] * v; a = v;
        v = c[10] * a + z[18]; z[18] = c[11] * a - c[13] * v + z[19]; z[19] = c[12] * a - c[14] * v; const br = v;
        a = xr;
        v = c[15] * a + z[20]; z[20] = c[16] * a - c[18] * v + z[21]; z[21] = c[17] * a - c[19] * v; a = v;
        v = c[15] * a + z[22]; z[22] = c[16] * a - c[18] * v + z[23]; z[23] = c[17] * a - c[19] * v; const ar = v;
        yl = bl + al * g * mk; yr = br + ar * g * mk;
      }
      oL[i] = yl; if (oR) oR[i] = yr;
    }
    this.env = env;
    /* EL VISOR: la reducción más honda del tramo y el pico de la clave. Mandado
       el reposo (0 dB, sin clave), mientras siga en reposo el contador no
       corre: el estado se queda quieto y el motor lo puede dormir. */
    const quieto = gr === 1 && pk === 0;
    if (quieto && this.vq) { this.gr = gr; this.pk = pk; return true; }
    this.nv += n;
    if (this.nv >= DSS_VIS) {
      const v = this.vis;
      v[0] = gr < 1 ? -20 * Math.log10(Math.max(gr, 1e-6)) : 0;
      v[1] = pk > 1e-10 ? 20 * Math.log10(pk) : -200;
      this.port.postMessage(v);
      gr = 1; pk = 0; this.nv = 0; this.vq = quieto;
    }
    this.gr = gr; this.pk = pk;
    return true;
  }
}
registerProcessor('deess-proc', DeessProcessor);

