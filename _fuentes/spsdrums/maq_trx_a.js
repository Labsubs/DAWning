/* ============================================================================
   SPSDRUMS · familia TRX (parte A): TRX-BD, TRX-SD, TRX-XT, TRX-XC, TRX-B2,
   TRX-S2, TRX-RS, TRX-CL. Escritas midiendo el oráculo (la MD real emulada)
   y con lo publicado sobre los circuitos 808/909 que imitan. Ver NOTAS_trx_a.md.
   Estado en v.f[0..63]; nada se aloja en bloque(); ruido de v.rnd().
   ========================================================================== */

/* --- constantes ajustadas contra el oráculo (trx_a_opt.py) ----------------
   Niveles internos (escala de la máquina) y el «grano» de cada una: el ruido
   rosa que la MD deja bajo cada tono y que pesa más según el golpe cae.     */
const TRXA_SUELO = 3e-4, TRXA_QB = 3e-5;                       // BD
const TRXA_SUEXC = 3e-4, TRXA_SUEXT = 3e-4, TRXA_SURS = 1e-4, TRXA_SUSD = 3e-4, TRXA_SUB2 = 1e-5;
const TRXA_S2A = 0.56011, TRXA_S2NZ = 0.314365, TRXA_SUS2 = 0.000168823, TRXA_S2GR = 354.135;
const TRXA_B2A = 0.478, TRXA_B2TK = 0.45, TRXA_B2NZ = 0.575;
const TRXA_SDG = 3, TRXA_SDE = 2, TRXA_SDK = 1.15;
const TRXA_SDT1 = 0.53418, TRXA_SDT2 = 0.64225, TRXA_SDNZ = 0.45902, TRXA_SDR = 164.97;
const TRXA_RSDG = 6;
const TRXA_RSA = 0.10994, TRXA_RSP = 0.27123, TRXA_RSTP = 0.00482, TRXA_RSN = 0.1209;
const TRXA_CLK1 = 1, TRXA_CLK2 = 3.5, TRXA_CL2 = 0.9, TRXA_CLD2 = 0;
const TRXA_CLSU = 0.000101875, TRXA_CLG = 0.542188;
const TRXA_CLA = 0.238128, TRXA_CLEN = 0.741656, TRXA_CLCK = 0.0500838, TRXA_CLAT = 0.000371557;

/* --- helpers de la familia (candidatos a subir al núcleo) ----------------- */
/* Factor por muestra para caer `db` decibelios por segundo. */
function trxaKdb(dbs, sr) { return Math.pow(10, -dbs / (20 * sr)); }
/* Al final de cada bloque: lo que ha caído por debajo de 1e-25 pasa a 0.
   Sin esto, una envolvente que cae con k > 0,5 se queda PEGADA en el menor
   subnormal (5e-324 · k redondea a 5e-324) y cada operación con ella cuesta
   decenas de veces más: medido, ×1300 → ×430 en un seno simple. */
function trxaFz(f) {
  for (let k = 0; k < 20; k++) { const x = f[k]; if (x < 1e-25 && x > -1e-25) f[k] = 0; }
}
/* Coeficiente de un polo (paso bajo) para una frecuencia de corte fc. */
function trxaK1p(fc, sr) { return 1 - Math.exp(-2 * Math.PI * fc / sr); }

/* ============================================================================
   TRX-BD · bombo tipo 909.
   Lo medido:
   - El golpe empieza con UN CICLO DE ATAQUE fijo que no depende de PTCH: un
     seno que barre de 839 a 132 Hz (τ 0,34 ms) y se apaga al cerrar el ciclo
     (~5,4 ms); STRT lo convierte en un ciclo de cuadrada (+ hasta 3,4 ms, −
     hasta 6,8 ms). Paso bajo de un polo a 756 Hz.
   - El CUERPO entra a los 6,8 ms en fase 0 y bajando (−seno), con un pequeño
     escalón negativo (−0,2, τ 1,7 ms). Altura f = 61·2^((PTCH−64)/64) Hz
     (30,5 Hz en 0, 120 Hz en 127).
   - DEC: caída exponencial del cuerpo de 163·2^(−(DEC−64)/12) dB/s
     (T60 0,37 s en 64; 2,4 s en 96; ~15 s en 127; casi nada en 0).
   - RAMP/RDEC: barrido de altura del cuerpo, SUMADO en Hz y con caída
     exponencial: Δ = 1,2 + 673·(RAMP/127)³ Hz (no depende de PTCH; el 1,2 Hz
     está aun con RAMP 0), τ = 64 ms·2^((RDEC−64)/14).
   - NOIS: ráfaga de ruido (pasa bajos ~4 kHz) que crece en nivel y duración.
   - HARM: suma una subarmónica (f/2) en dientes suavizados.
   - CLIP: recorte duro del SENO antes de la envolvente (la profundidad no
     cambia mientras cae: medido), ganancia 1,6·2^((CLIP−96)/19), con
     compensación parcial de nivel.
   - El seno de la MD trae 2.º armónico a −60 dB en 61 Hz que sube ~17 dB por
     octava hacia los graves, y un 3.º de nivel absoluto que asoma en la cola.
   - Sin pasa altos propio: el adelanto de fase del cuerpo a 30 Hz y la cola
     que oscila a ~7 Hz con DEC 0 los da el paso alto de salida de la MD.
   Estado: f[0] t (muestras), f[1] fase ataque, f[2] exceso de f del ataque,
   f[3] LP ataque, f[4] fase cuerpo, f[5] env cuerpo, f[6] rampa (Hz),
   f[7] env ruido, f[8..9] filtro ruido, f[11] sub (signo), f[12] sub LP,
   f[15] grano.
   ========================================================================== */
SPS_DSP['TRX-BD'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 0; f[2] = 839 - 132.5; f[3] = 0;
    f[4] = 0; f[5] = 1;
    f[6] = 1.2 + 673 * Math.pow(p[2] / 127, 3);   // +1,2 Hz aun con RAMP 0 (medido)
    f[7] = 1; f[8] = 0; f[9] = 0; f[11] = 1; f[12] = 0; f[15] = 0;
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    const W = 0.00678 * sr, W2 = 0.0034 * sr;
    const fb = 61 * Math.pow(2, (p[0] - 64) / 64);
    const kdec = trxaKdb(163 * Math.pow(2, -(p[1] - 64) / 12), sr);
    const kr = Math.exp(-1 / (0.064 * Math.pow(2, (p[3] - 64) / 14) * sr));
    const s = p[4] / 127, wq = Math.min(1, Math.sqrt(s) * 1.15);
    const nz = p[5] / 127;
    const nlev = nz > 0 ? 0.32 * Math.pow(nz, 1.6) : 0;
    const knz = trxaKdb(2600 - 1900 * nz, sr);
    const hm = p[6] / 127 * 0.16;
    const h2 = 0.00105 * Math.pow(61 / fb, 2.85), h3 = 0.0001;
    // CLIP: ganancia ante el recorte g = 1,6·2^((CLIP−96)/19) (en 96 el
    // 3.er armónico sale a −15 dB y el 5.º casi desaparece, como en la MD) y
    // compensación parcial de nivel g^0,33 (a fondo pierde ~7 dB de fundamental)
    const cg = 1.6 * Math.pow(2, (p[7] - 96) / 19);
    const cn = (cg > 1 ? Math.pow(cg, 0.33) / cg : 1) * (1 + 0.12 * Math.min(1, p[7] / 64));
    const katt = Math.exp(-1 / (0.00034 * sr)), kla = trxaK1p(756, sr);
    const kn = trxaK1p(4200, sr), ksub = trxaK1p(fb * 0.7, sr);
    let t = f[0], pa = f[1], da = f[2], la = f[3], pb = f[4], e = f[5], dr = f[6];
    let gn = f[15], en = f[7], n1 = f[8], n2 = f[9], sg = f[11], sl = f[12];
    for (let i = a; i < b; i++) {
      let x = 0;
      // --- ciclo de ataque: UN ciclo de seno que barre (895→131 Hz, τ 0,34 ms)
      // o, con STRT, de cuadrada; luego un pequeño escalón negativo al entrar
      // el cuerpo; todo por un paso bajo de un polo a 630 Hz
      if (t < W + 400) {
        let u = 0;
        if (t < W) {
          const sn = pa < 1 ? fmdSin(pa) : 0, sq = t < W2 ? 1 : -1;
          u = 0.95 * (sn + (sq - sn) * wq);
          if (pa < 1) { pa += (132.5 + da) * isr; da *= katt; }
        } else u = -0.2 * Math.exp(-(t - W) / (0.0017 * sr));
        la += kla * (u - la); x += la;
      }
      // --- cuerpo
      if (t >= W) {
        const fr = fb + dr; dr *= kr;
        pb += fr * isr;
        if (pb >= 1) pb -= 1;
        // la senoide de la MD no es pura: 2.º y 3.er armónico a −60/−77 dB a
        // 61 Hz, que suben ~17 dB por octava hacia los graves (medido)
        const sb = -fmdSin(pb);
        let c = sb + h2 * (2 * sb * sb - 1) + h3 * sb * (4 * sb * sb - 3);
        // CLIP: recorte duro ANTES de la envolvente (la profundidad del
        // recorte no cambia mientras el golpe cae: medido)
        if (cg > 1) { const u = cg * c; c = u > 1 ? 1 : u < -1 ? -1 : u; }
        c *= cn;
        c *= e * 0.62;
        // error de nivel ABSOLUTO de la MD (como un cuantizado): 3.er armónico
        // de amplitud fija que pesa cada vez más según cae el golpe
        c += TRXA_QB * sb * (4 * sb * sb - 3) * (e > 0.03 ? 1 : e * 33);
        // subarmónica: cambia de signo en cada valle del cuerpo (fase 0,25)
        if (pb >= 0.25 && pb - fr / sr < 0.25) sg = -sg;
        sl += ksub * (sg * e - sl);
        x += c + hm * sl;
        // «grano» del DSP de la MD: ruido ~85 dB por debajo del cuerpo
        gn += 0.15 * (v.rnd() - gn);
        x += gn * (e * TRXA_SUELO + 1e-5);
        e *= kdec;
      }
      // --- ruido
      if (nlev > 0) {
        n1 += kn * (v.rnd() - n1); n2 += kn * (n1 - n2);
        x += n2 * en * nlev * 2.2; en *= knz;
      }
      // --- salida: sin pasa altos propio. El adelanto de fase del cuerpo en
      // graves y la cola que oscila a ~7 Hz con DEC 0 son del paso alto de
      // salida de la MD (5.º orden, ~6–9 Hz), que pone el procesador.
      out[i] = x;
      t++;
    }
    f[0] = t; f[1] = pa; f[2] = da; f[3] = la; f[4] = pb; f[5] = e; f[6] = dr;
    f[7] = en; f[8] = n1; f[9] = n2; f[11] = sg; f[12] = sl; f[15] = gn;
    if (mira) trxaFz(f);
    /* Sólo en `mira` (30-nov-2026): la última muestra del tramo no decrece
       con el golpe, y mirada en otro sitio el bombo callaba en otra muestra
       según el tamaño de bloque. Lo mismo el limpiado de desnormales. */
    if (mira && t > 0.3 * sr && e < 2e-5 && Math.abs(out[b - 1]) < 1e-6 && en * nlev < 1e-5) v.vivo = false;
  }
};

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

/* ============================================================================
   TRX-S2 · caja tipo 808.
   Lo medido (OS 1.63 tal como lo corre el oráculo):
   - Al asignarla, el firmware la carga con los 8 mandos a 0 y así NO SUENA
     (DEC 0 = silencio). La tabla del firmware dice 64/32/32/96.
   - El tono es FIJO: 8,7 ms a 330 Hz (el «golpe») y luego 1268 Hz con las
     bandas de bloque (±1378 Hz). DEC fija la caída: 5600 dB/s en 32 (sólo
     queda el golpe grave), 280 en 64, 13,5 en 96 y ~2,5 en 127.
   - PTCH, POWR, TUNE, NTUN y NTYP no cambian nada medible (probado con DEC
     96 y NOIS 32/127). NOIS añade ruido muy agudo (16–19 kHz) y NDEC 0 baja
     todo 2,6 dB. Se reproduce tal cual; ver NOTAS.
   Estado: f[0] fase tono, f[1] env tono, f[2] t, f[3] fase golpe, f[4] env
   golpe, f[5] env ruido, f[6] ruido HP, f[8..10] salida, f[11..13] grano.
   ========================================================================== */
const TRXA_S2_DEC = [0, Math.log2(5600), Math.log2(280), Math.log2(13.5), Math.log2(2.5)];
SPS_DSP['TRX-S2'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 1; f[2] = 0; f[5] = 0; f[6] = 1;
    f[11] = 0; f[12] = 0; f[13] = 0;
    if (!v.vivo) { f[8] = 0; f[9] = 0; f[10] = 0; }
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const isr = 1 / sr;
    const f = v.f;
    // DEC 0: silencio (en la MD sólo queda un residuo de −106 dBFS)
    if (p[1] <= 0) { for (let i = a; i < b; i++) out[i] = 0; v.vivo = false; return; }
    const kd = trxaKdb(Math.pow(2, trxaTab5(TRXA_S2_DEC, p[1])), sr);
    const T1 = 0.0087 * sr;
    const g = p[3] > 0 ? 1 : 0.74;
    const nz = TRXA_S2NZ * p[2] / 127;
    let ph = f[0], e = f[1], t = f[2], np = f[5], eg = f[6];
    const kg = trxaKdb(Math.min(TRXA_S2GR, Math.pow(2, trxaTab5(TRXA_S2_DEC, p[1]))), sr);
    let ge = f[60] ? f[61] : Math.pow(eg, 0.54); const kge = Math.pow(kg, 0.54);
    let x1 = f[8], x2 = f[9], x3 = f[10], r0 = f[11], r1 = f[12], r2 = f[13];
    for (let i = a; i < b; i++) {
      const saw = ((t & 31) - 15.5) / 15.5;
      let y = TRXA_S2A * fmdSin(ph) * e * (1 + TRXA_AMB * saw);
      if (nz > 0) { const r = v.rnd(); y += (r - np) * 0.5 * e * nz * (1 + TRXA_AMB * saw); np = r; }
      y *= g;
      const w = v.rnd(); r0 = 0.99765 * r0 + w * 0.099046; r1 = 0.963 * r1 + w * 0.2965164; r2 = 0.57 * r2 + w * 1.0526913;
      y += (r0 + r1 + r2 + w * 0.1848) * ge * TRXA_SUS2; ge *= kge;   // grano de la MD (cae más despacio)
      out[i] = TRXA_H0 * y + TRXA_H1 * x1 + TRXA_H2 * x2 + TRXA_H3 * x3;
      x3 = x2; x2 = x1; x1 = y;
      ph += (t < T1 ? 330 : 1268.5) * isr; if (ph >= 1) ph -= 1;
      e *= kd; eg *= kg; t++;
    }
    f[0] = ph; f[1] = e; f[2] = t; f[5] = np; f[6] = eg;
    f[8] = x1; f[9] = x2; f[10] = x3; f[11] = r0; f[12] = r1; f[13] = r2;
    if (mira) trxaFz(f);
    if (e < 3e-6 && eg < 1e-4) v.vivo = false;
    if (mira) f[60] = 0; else { f[60] = 1; f[61] = ge; }      // ver «mira» en API.md
  }
};
