/* ============================================================================
   Tono «de bloque» de las cajas TRX (TRX-SD y TRX-S2): el segundo tono de la
   MD sale con bandas laterales a ±1378 Hz (= 44100/32) a −30 dB y a ±2756 Hz a
   −37 dB, que no dependen del nivel ni de la caída. Se imitan con una
   modulación de amplitud por un diente de sierra de 32 muestras (sus
   armónicos caen como 1/k, como las bandas medidas). TRXA_AMB = profundidad.
   ========================================================================== */
const TRXA_AMB = 0.1;

/* ============================================================================
   TRX-SD · caja tipo 909.
   Lo medido:
   - Tono 1 a 339 Hz + 0,043·PTCH (PTCH apenas lo mueve: 339–344 Hz).
   - Tono 2 a 1256 Hz con las bandas de bloque; TONE fija su nivel
     (−10 dB bajo el tono 1 en 64, casi igual en 127, nada en 0).
   - DEC: caída de los tonos 150·2^(−(DEC−64)/32) dB/s.
   - SNAP: ruido (de ~1 a ~6 kHz) proporcional a SNAP; cae despacio 10 ms,
     luego ~520 dB/s, y se corta en seco a los ~92 ms (como la puerta de la 909).
   - BUMP: sube un poco la altura del tono 1 al principio (hasta +6 Hz).
   - CLIP: saturación (aparecen 3.º armónico y productos de intermodulación).
   - BENV y TUNE: en la MD BENV cambia el tono 2 a líneas en 7 kHz (0) o
     9 kHz (127); TUNE no cambia nada medible con los demás de fábrica.
   Estado: f[0] fase1, f[1] fase2, f[2] env tonos, f[3] env ruido, f[4] t,
   f[5..6] filtros ruido, f[7] env bump, f[8..10] suavizado de salida.
   ========================================================================== */
SPS_DSP['TRX-SD'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 0; f[2] = 1; f[3] = 1; f[4] = 0; f[5] = 0; f[6] = 0; f[7] = 1; f[11] = 0; f[12] = 0; f[13] = 0;
    if (!v.vivo) { f[8] = 0; f[9] = 0; f[10] = 0; }
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    const f1 = 339 + 0.043 * p[0], f2 = 1256;
    const kd = trxaKdb(TRXA_SDR * Math.pow(2, -(p[1] - 64) / 32), sr);
    const bump = 6 * p[2] / 127, kb = Math.exp(-1 / (0.02 * sr));
    const a2 = TRXA_SDT2 * Math.pow(p[5] / 127, 1.57);
    const nl = TRXA_SDNZ * p[4] / 64;
    const k1 = Math.exp(-1 / (0.0013 * sr)), kn2 = trxaK1p(5500, sr);
    const kn1 = trxaKdb(180, sr), kn3 = trxaKdb(520, sr), T1 = 0.009 * sr, TG = 0.092 * sr;
    const cg = 1 + TRXA_SDG * Math.pow(p[7] / 127, TRXA_SDE);
    let p1 = f[0], p2 = f[1], e = f[2], en = f[3], t = f[4], h1 = f[5], l1 = f[6], eb = f[7], r0 = f[11], r1 = f[12], r2 = f[13];
    let ge = f[60] ? f[61] : Math.pow(e, 0.54); const kge = Math.pow(kd, 0.54);
    let x1 = f[8], x2 = f[9], x3 = f[10];
    for (let i = a; i < b; i++) {
      const saw = ((t & 31) - 15.5) / 15.5;
      let y = (TRXA_SDT1 * fmdSin(p1) + a2 * fmdSin(p2) * (1 + TRXA_AMB * saw)) * e;
      if (t < TG && nl > 0) {
        const r = v.rnd();
        h1 = k1 * h1 + r; const hp = r - (1 - k1) * h1;   // paso alto suave ~120 Hz
        l1 += kn2 * (hp - l1);
        y += l1 * en * nl;
        en *= t < T1 ? kn1 : kn3;
      }
      if (p[7] > 0) { y *= cg; y = y / (1 + TRXA_SDK * Math.abs(y)); }
      const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
      y += (r0 + r1 + r2 + w * 0.1848) * ge * TRXA_SUSD; ge *= kge;   // grano de la MD
      out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
      x3 = x2; x2 = x1; x1 = y;
      p1 += (f1 + bump * eb) * isr; if (p1 >= 1) p1 -= 1;
      p2 += f2 * isr; if (p2 >= 1) p2 -= 1;
      e *= kd; eb *= kb; t++;
    }
    f[0] = p1; f[1] = p2; f[2] = e; f[3] = en; f[4] = t; f[5] = h1; f[6] = l1; f[7] = eb; f[11] = r0; f[12] = r1; f[13] = r2;
    f[8] = x1; f[9] = x2; f[10] = x3;
    if (mira) trxaFz(f);
    if (e < 3e-6 && t > TG) v.vivo = false;
    if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
  }
};

/* ============================================================================
   TRX-RS · aro tipo 909: varios resonadores golpeados a la vez.
   Lo medido:
   - Tono principal f = 172,3 + 1,345·PTCH Hz (LINEAL: 172 Hz en 0, 258 en 64,
     343 en 127), que dura según DEC: 100·2^(−(DEC−64)/24) dB/s.
   - Parciales fijos a 478, 950, 1455 y 1884 Hz (−3 a −7 dB) que se apagan en
     unos milisegundos: el «clac» del principio.
   - DIST: recorte que añade armónicos impares del tono (775, 1292 Hz…).
   Estado: f[0..4] fases, f[5] env tono, f[6] env parciales, f[8..10] salida.
   ========================================================================== */
SPS_DSP['TRX-RS'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 0; f[2] = 0; f[3] = 0; f[4] = 0; f[5] = 1; f[6] = 1; f[7] = 0; f[11] = 0; f[12] = 0; f[13] = 0;
    if (!v.vivo) { f[8] = 0; f[9] = 0; f[10] = 0; }
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    const f0 = 172.3 + 1.345 * p[0];
    const kd = trxaKdb(100 * Math.pow(2, -(p[1] - 64) / 24), sr), kp = Math.exp(-1 / (TRXA_RSTP * sr));
    const dg = 1 + TRXA_RSDG * Math.pow(p[2] / 127, 1.5);
    // fundamental de un seno recortado con ganancia g: se compensa para que
    // DIST no cambie el nivel (medido: el pico no se mueve)
    let dn = 1;
    if (dg > 1) { const tc = Math.asin(1 / dg); dn = 1 / ((4 / Math.PI) * (dg * (tc / 2 - Math.sin(2 * tc) / 4) + Math.cos(tc))); }
    let q0 = f[0], q1 = f[1], q2 = f[2], q3 = f[3], q4 = f[4], e = f[5], ep = f[6], nr = f[7], r0 = f[11], r1 = f[12], r2 = f[13];
    let ge = f[60] ? f[61] : Math.pow(e, 0.54); const kge = Math.pow(kd, 0.54);
    let x1 = f[8], x2 = f[9], x3 = f[10];
    for (let i = a; i < b; i++) {
      // DIST recorta el SENO antes de la envolvente (la MD no cambia la caída)
      let c = fmdSin(q0);
      if (dg > 1) { c *= dg; c = (c > 1 ? 1 : c < -1 ? -1 : c) * dn; }
      let y = TRXA_RSA * c * e;
      if (ep > 1e-5) {
        y += ep * TRXA_RSP * (0.7 * fmdSin(q1) + 0.66 * fmdSin(q2) + 0.44 * fmdSin(q3) + 0.48 * fmdSin(q4));
        const r = v.rnd(); y += (r - nr) * ep * TRXA_RSN; nr = r;   // chasquido de ruido (diferenciado: agudo)
      }
      const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
      y += (r0 + r1 + r2 + w * 0.1848) * ge * TRXA_SURS; ge *= kge;   // grano de la MD
      out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
      x3 = x2; x2 = x1; x1 = y;
      q0 += f0 * isr; if (q0 >= 1) q0 -= 1;
      q1 += 478 * isr; if (q1 >= 1) q1 -= 1;
      q2 += 950 * isr; if (q2 >= 1) q2 -= 1;
      q3 += 1455 * isr; if (q3 >= 1) q3 -= 1;
      q4 += 1884 * isr; if (q4 >= 1) q4 -= 1;
      e *= kd; ep *= kp;
    }
    f[0] = q0; f[1] = q1; f[2] = q2; f[3] = q3; f[4] = q4; f[5] = e; f[6] = ep; f[7] = nr; f[11] = r0; f[12] = r1; f[13] = r2;
    f[8] = x1; f[9] = x2; f[10] = x3;
    if (mira) trxaFz(f);
    if (e < 3e-6) v.vivo = false;
    if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
  }
};

/* ============================================================================
   TRX-CL · claves tipo 808: dos tonos agudos.
   Lo medido:
   - Tono 1 por PTCH y tono 2 por TUNE con la MISMA ley LINEAL
     f = 942,8 + 17,22·x Hz (943 Hz en 0, 2045 en 64, 3130 en 127).
   - DUAL: el tono 2 entra con retraso de 0,117 ms por paso (7,5 ms en 64):
     el doble golpe de las claves.
   - DEC: 160·2^(−(DEC−64)/24) dB/s (la misma ley que TRX-XC).
   - ENH: más nivel y más brillo (hasta +6 dB de pico): saturación suave.
   - CLIC: chasquido al principio.
   Estado: f[0] fase1, f[1] fase2, f[2] env1, f[3] env2, f[4] t, f[5] env clic,
   f[8..10] suavizado de salida.
   ========================================================================== */
SPS_DSP['TRX-CL'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 0; f[2] = 1; f[3] = 1; f[4] = 0; f[5] = 1; f[6] = 1; f[7] = 1; f[11] = 0; f[12] = 0; f[13] = 0;
    if (!v.vivo) { f[8] = 0; f[9] = 0; f[10] = 0; }
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    const fa = 942.8 + 17.22 * p[0], fc = 942.8 + 17.22 * p[4];
    const rd = 160 * Math.pow(2, -(p[1] - 64) / 24);
    const kd = trxaKdb(rd, sr), kd2 = trxaKdb(rd * Math.pow(fc / 2045, TRXA_CLD2), sr);
    // el nivel de cada tono sube con su altura; el 2.º cae más deprisa si es agudo
    const a1 = TRXA_CLA * Math.pow(fa / 2045, TRXA_CLK1), a2 = TRXA_CLA * TRXA_CL2 * Math.pow(fc / 2045, TRXA_CLK2);
    const dl = 0.000117 * p[2] * sr;
    const g = 1 + TRXA_CLEN * p[3] / 127;
    const ck = TRXA_CLCK * p[5] / 127, kc = Math.exp(-1 / (0.0003 * sr));
    let q1 = f[0], q2 = f[1], e1 = f[2], e2 = f[3], t = f[4], ec = f[5], ea1 = f[6], ea2 = f[7];
    const kat = Math.exp(-1 / (TRXA_CLAT * sr));
    let r0 = f[11], r1 = f[12], r2 = f[13];
    let ge = f[60] ? f[61] : Math.pow(f[2] + (f[4] >= 0.000117 * p[2] * sr ? f[3] : 0), TRXA_CLG); const kge = Math.pow(kd, TRXA_CLG);
    let x1 = f[8], x2 = f[9], x3 = f[10];
    for (let i = a; i < b; i++) {
      // cada golpe entra con un ataque corto (sin él sale un chasquido grave
      // que la MD no tiene)
      let y = a1 * fmdSin(q1) * e1 * (1 - ea1) + ck * ec;
      q1 += fa * isr; if (q1 >= 1) q1 -= 1; e1 *= kd; ec *= kc; ea1 *= kat;
      if (t >= dl) { y += a2 * fmdSin(q2) * e2 * (1 - ea2); q2 += fc * isr; if (q2 >= 1) q2 -= 1; e2 *= kd2; ea2 *= kat; }
      if (g > 1) { y *= g; y = y / (1 + 2 * Math.abs(y)) * (1 + 0.2 * (g - 1)); }
      // «grano» de la MD: ruido rosa ~62 dB por debajo del tono (medido)
      const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
      y += (r0 + r1 + r2 + w * 0.1848) * ge * TRXA_CLSU; ge *= kge;
      out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
      x3 = x2; x2 = x1; x1 = y; t++;
    }
    f[0] = q1; f[1] = q2; f[2] = e1; f[3] = e2; f[4] = t; f[5] = ec; f[6] = ea1; f[7] = ea2; f[11] = r0; f[12] = r1; f[13] = r2;
    f[8] = x1; f[9] = x2; f[10] = x3;
    if (mira) trxaFz(f);
    if (e2 < 3e-6 && e1 < 3e-6) v.vivo = false;
    if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
  }
};

