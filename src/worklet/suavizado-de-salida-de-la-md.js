/* ============================================================================
   Suavizado de salida de la MD (medido por el agente de GND en sus máquinas):
   FIR h = 0,759 / 0,207 / 0,032 / 0,001 a la salida de la MÁQUINA (antes de
   la pista). Se aplica en línea en cada bucle con tres estados x1..x3.
   ========================================================================== */
const TRXA_H0 = 0.75923, TRXA_H1 = 0.20736, TRXA_H2 = 0.03245, TRXA_H3 = 0.00096;

/* ============================================================================
   TRX-XT y TRX-XC · toms/congas tipo 909/808: un seno con barrido de altura
   SUMADO en Hz, caída exponencial, DAMP y recorte.
   Lo medido (las dos igual salvo los números de la tabla):
   - Altura base f = F64·2^((PTCH−64)/64): media octava cada 32 pasos
     (XT 72,5–145–286 Hz; XC 86–172–342 Hz, medidas con RAMP 0).
   - RAMP: la altura empieza KR·RAMP Hz por encima (XT 2,65, XC 2,7 Hz por
     paso; igual en todo PTCH: es suma, no producto) y cae a la base con una
     velocidad (1/τ) LINEAL en RDEC: XT 42,4 − 0,3175·RDEC s⁻¹ (τ 24 ms en 0,
     85 ms en 96, ~0,5 s en 127); XC 71 − 0,575·RDEC (14 ms en 0, 65 ms en
     96, casi fija en 127).
   - DEC: caída de R64·2^(−(DEC−64)/KD) dB/s (XT 78 dB/s y KD 17,4;
     XC 160 dB/s y KD 24).
   - El seno arranca cerca de su máximo (fase 0,35 / 0,41 ciclos): el escalón
     inicial es el «toc» del ataque.
   - DAMP: una parte del nivel se va en ~1,2 ms (en 127, más de la mitad):
     queda el toc del principio y un cuerpo más bajo.
   - DIST: recorte duro DESPUÉS de la envolvente, con umbral que baja con DIST
     (0,62 en 64, 0,27 en 127, sin recorte en 0): cuadrada mientras el golpe
     supera el umbral y seno limpio después.
   Estado: f[0] fase, f[1] env, f[2] rampa (Hz), f[3] env rápida (DAMP),
   f[4..6] suavizado de salida.
   ========================================================================== */
function trxaTom(F64, KR0, KR, R64, KD, AMP, PH0, RR0, RR1, FA, SUE, H2, N2, H4, N4) {
  return {
    disparar(v, p, sr) {
      const f = v.f;
      const d0 = p[2] > 0 || KR0 > 0 ? KR0 + KR * p[2] : 0;
      f[0] = PH0; f[1] = 1; f[2] = d0 * (1 - FA); f[3] = 1; f[7] = d0 * FA;
      if (!v.vivo) { f[4] = 0; f[5] = 0; f[6] = 0; }
      f[11] = 0; f[12] = 0; f[13] = 0;
      v.vivo = true;
    },
    bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
      const f = v.f;
      const fb = F64 * Math.pow(2, (p[0] - 64) / 64);
      const kd = trxaKdb(R64 * Math.pow(2, -(p[1] - 64) / KD), sr);
      const kr = Math.exp(-Math.max(0.3, RR0 - RR1 * p[3]) / sr);
      const dm = 0.55 * Math.pow(p[4] / 127, 1.5), kf = Math.exp(-1 / (0.0012 * sr));
      const cth = p[5] > 0 ? 1.43 * Math.pow(2, -p[5] / 52.6) : 1e9, fold = 0.35 * p[6] / 127;
      // armónicos parásitos de la MD (2.º y 4.º), más fuertes en graves (medido)
      const h2 = H2 * Math.pow(F64 / fb, N2), h4 = H4 * Math.pow(F64 / fb, N4);
      let ph = f[0], e = f[1], dr = f[2], ef = f[3], x1 = f[4], x2 = f[5], x3 = f[6], drf = f[7], r0 = f[11], r1 = f[12], r2 = f[13];
      // el grano va con env^0,54: se calcula una vez por bloque y se lleva geométrico
      let ge = f[60] ? f[61] : Math.pow(e, 0.54); const kge = Math.pow(kd, 0.54);
      const krf = Math.exp(-1 / (0.003 * sr));
      for (let i = a; i < b; i++) {
        const s = fmdSin(ph), s2 = s * s;
        let y = (s + h2 * (2 * s2 - 1) + h4 * (8 * s2 * s2 - 8 * s2 + 1)) * AMP * e * (1 - dm + dm * ef);
        // DIST: recorte; DTYP lo convierte en pliegue (lo que pasa del umbral
        // vuelve hacia atrás: los picos de la cuadrada se doblan, medido)
        if (y > cth) { y = cth - fold * (y - cth); if (y < -cth) y = -cth; }
        else if (y < -cth) { y = -cth - fold * (y + cth); if (y > cth) y = cth; }
        // «grano» de la MD: ruido rosa que crece respecto al tono según cae
        // (∝ env^0,54: medido en las colas)
        const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
        y += (r0 + r1 + r2 + w * 0.1848) * ge * SUE; ge *= kge;
        out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
        x3 = x2; x2 = x1; x1 = y;
        ph += (fb + dr + drf) * isr; if (ph >= 1) ph -= 1;
        dr *= kr; drf *= krf; e *= kd; ef *= kf;
      }
      f[0] = ph; f[1] = e; f[2] = dr; f[3] = ef; f[4] = x1; f[5] = x2; f[6] = x3; f[7] = drf; f[11] = r0; f[12] = r1; f[13] = r2;
      if (mira) trxaFz(f);
      if (e < 3e-6) v.vivo = false;
      if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
    }
  };
}
SPS_DSP['TRX-XT'] = trxaTom(145, 0, 2.73, 78, 17.4, 0.72, 0.35, 42.4, 0.3175, 0, TRXA_SUEXT, 0.00092, 0.9, 0.00044, 0.9);
SPS_DSP['TRX-XC'] = trxaTom(172, 21.4491, 2.7652, 160, 24, 1.04773, 0.401068, 48.1021, 0.395524, 0.244452, TRXA_SUEXC, 0.0018, 2.2, 0.0004, 1.1);

/* Interpolación lineal en una tabla de 5 puntos medidos en 0/32/64/96/127. */
function trxaTab5(t, x) {
  if (x <= 0) return t[0];
  if (x >= 127) return t[4];
  const i = Math.min(3, (x / 32) | 0), x0 = i * 32, x1 = i === 3 ? 127 : x0 + 32;
  return t[i] + (t[i + 1] - t[i]) * (x - x0) / (x1 - x0);
}

/* ============================================================================
   TRX-B2 · bombo tipo 808: seno largo con barrido de altura fuerte.
   Lo medido:
   - Altura base (RAMP 0): de 10,5 Hz (PTCH 0) a 107 Hz (127), algo curvada:
     tabla de 9 puntos medidos cada 16 pasos.
   - RAMP: la altura empieza 3,1·RAMP Hz por encima (suma) y cae con τ fija
     de ~45 ms: el «piu» típico; con RAMP 96 arranca a ~290 Hz.
   - HOLD: el nivel se mantiene plano 0,17 s·2^((HOLD−64)/11) (25 ms en 32,
     0,17 s en 64, 0,8 s en 88, casi infinito en 127) y luego cae con DEC.
   - DEC: velocidad de caída tras el HOLD, medida (dB/s) 600/350/120/12,5/1,4
     en 0/32/64/96/127 (log-interpolada).
   - TICK: chasquido de ~0,5 ms al principio (hasta +6 dB sobre el cuerpo).
   - NOIS: ráfaga de ruido (600 Hz–4 kHz) que cae en ~40 ms.
   - DIRT: cuantiza el seno a pocos niveles (2^((127−DIRT)/16) por lado: en
     127 sólo −1/0/+1, escalera muy marcada).
   - DIST: recorte duro con mucha ganancia: ya en 32 es casi cuadrada.
   Estado: f[0] fase, f[1] env, f[2] rampa, f[3] t, f[4] env tick, f[5] env
   ruido, f[6..7] filtro ruido, f[8..10] suavizado de salida.
   ========================================================================== */
const TRXA_B2_HZ = [10.5, 18.5, 28.5, 38.5, 49.6, 63, 76.5, 91, 106.5];
const TRXA_B2_DEC = [Math.log2(600), Math.log2(350), Math.log2(120), Math.log2(12.5), Math.log2(1.4)];
SPS_DSP['TRX-B2'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0.08; f[1] = 1; f[2] = 3.1 * p[2]; f[3] = 0; f[4] = 1; f[5] = 1; f[6] = 0; f[7] = 0; f[11] = 0; f[12] = 0; f[13] = 0;
    if (!v.vivo) { f[8] = 0; f[9] = 0; f[10] = 0; }
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    const k = Math.min(7.999, p[0] / 16), ki = k | 0;
    const fb = TRXA_B2_HZ[ki] + (TRXA_B2_HZ[ki + 1] - TRXA_B2_HZ[ki]) * (k - ki);
    const kr = Math.exp(-1 / (0.045 * sr));
    const hold = 0.17 * Math.pow(2, (p[3] - 64) / 11) * sr;
    const kd = trxaKdb(Math.pow(2, trxaTab5(TRXA_B2_DEC, p[1])), sr);
    const tk = TRXA_B2TK * p[4] / 127, ktk = Math.exp(-1 / (0.0004 * sr));
    const nz = TRXA_B2NZ * p[5] / 127, knz = Math.exp(-1 / (0.0087 * sr));
    const kh = trxaK1p(4000, sr), kl = trxaK1p(600, sr);
    const lv = p[6] > 0 ? Math.pow(2, (127 - p[6]) / 16) : 0;
    const dg = p[7] > 0 ? 1 + 0.25 * p[7] : 0;
    let ph = f[0], e = f[1], dr = f[2], t = f[3], et = f[4], en = f[5], n1 = f[6], n2 = f[7], r0 = f[11], r1 = f[12], r2 = f[13];
    let ge = f[60] ? f[61] : Math.pow(e, 0.54); const kge = Math.pow(kd, 0.54);
    let x1 = f[8], x2 = f[9], x3 = f[10];
    for (let i = a; i < b; i++) {
      let s = fmdSin(ph);
      if (lv > 0) s = Math.round(s * lv) / lv;
      if (dg > 0) { s *= dg; s = s > 1 ? 1 : s < -1 ? -1 : s; }
      let y = s * e * TRXA_B2A + tk * et;
      if (nz > 0) {
        n1 += kh * (v.rnd() - n1); n2 += kl * (n1 - n2);
        y += (n1 - n2) * en * nz; en *= knz;
      }
      const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
      y += (r0 + r1 + r2 + w * 0.1848) * ge * TRXA_SUB2;   // grano de la MD
      out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
      x3 = x2; x2 = x1; x1 = y;
      ph += (fb + dr) * isr; if (ph >= 1) ph -= 1;
      dr *= kr; et *= ktk;
      if (t > hold) { e *= kd; ge *= kge; }
      t++;
    }
    f[0] = ph; f[1] = e; f[2] = dr; f[3] = t; f[4] = et; f[5] = en; f[6] = n1; f[7] = n2; f[11] = r0; f[12] = r1; f[13] = r2;
    f[8] = x1; f[9] = x2; f[10] = x3;
    if (mira) trxaFz(f);
    if (e < 3e-6) v.vivo = false;
    if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
  }
};

