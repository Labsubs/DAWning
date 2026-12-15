/* ============================================================================
   SPSDRUMS · familia EFM: las ocho máquinas FM de la Machinedrum SPS-1 UW
   (EFM-BD, SD, XT, CP, RS, CB, HH, CY). Escritas MIDIENDO el oráculo
   (renders en /home/claude/oracle/ref y extra_efm) y con lo publicado (FM de
   dos operadores con realimentación). Leyes y simplificaciones: NOTAS_efm.md.
   Todo seno es fmdSin (fase en CICLOS). Ruido sólo de v.rnd(). Nada se aloja
   en bloque(). Estado en v.f.
   ========================================================================== */
// Alias en ámbito léxico: en el contexto vm del arnés, cada llamada a una
// función global pasa por el objeto global (lento). Es la MISMA fmdSin.
const efmS = fmdSin;
const EFM_LN2 = 0.6931471805599453;
/* MFRQ: razón moduladora/portadora = MFRQ/16, continua (medido). */
function efmRazon(x) { return (x < 1 ? 1 : x) / 16; }
/* MOD: desviación de frecuencia de la portadora en múltiplos de su propia
   frecuencia, f(t) = fc·(1 + EFM_IDX·MOD·m(t)). Como es FM de verdad (no PM),
   el índice en RADIANES de cada banda es β = EFM_IDX·MOD / razón (medido en
   EFM-BD: β = 0,955 a MOD 64 con razón 4, β ∝ 1/razón con MOD fijo). La fase
   se acumula en ciclos, así que no hace falta convertir: el término entra en
   el incremento de fase, no en el argumento del seno. */
const EFM_IDX = 0.0597;
/* MFB: realimentación de fase de la moduladora sobre sí misma, con un
   muestreo de retardo (la de los FM de Yamaha): m = sin(φ + b·m₋₁), b en
   RADIANES = 0,05·MFB. Se pasa a ciclos para fmdSin. Medido: la realimentación
   le crea a la moduladora una continua negativa que baja la altura media de la
   portadora (−0,07 a MFB 16, −0,21 a 32, −0,33 a 48 en EFM-BD) y por encima
   de ~56 la vuelve caótica (ruido), sin cambiar la frecuencia moduladora. */
const EFM_FB_RAD = 0.05;
const EFM_RAD2CIC = 1 / 6.283185307179586;
/* Las envolventes de la MD son de 24 bits y se truncan en cada muestra: además
   de la caída exponencial pierden ~1 LSB (2⁻²³) por muestra. Medido en EFM-BD:
   la cola acelera y se corta a −70 dB (DEC 64) … −44 dB (DEC 127) por debajo
   del pico, justo ε = LSB·sr·τ. Se imita restando EFM_LSB en cada muestra. */
const EFM_LSB = 1.13e-7;

/* Suavizado de salida de la máquina (medido por el agente de GND, igual en
   todas: FIR de 4 coeficientes antes de la pista, −2,3 dB a 10,6 kHz). Es lo
   que hace que la primera muestra de un golpe salga al ~76 %. Estado en
   v.f[iz..iz+2]. El paso alto de salida (~6–9 Hz) NO va aquí: lo pone el
   procesador detrás de la pista. */
function efmSuave(v, out, a, b, iz) {
  const f = v.f; let x1 = f[iz], x2 = f[iz + 1], x3 = f[iz + 2];
  for (let i = a; i < b; i++) {
    const x = out[i];
    out[i] = 0.759 * x + 0.207 * x1 + 0.032 * x2 + 0.001 * x3;
    x3 = x2; x2 = x1; x1 = x;
  }
  f[iz] = x1; f[iz + 1] = x2; f[iz + 2] = x3;
}

/* Altura común a la familia: todas las EFM leen la MISMA tabla exponencial,
   f = EFM_F0·2^(x/32), con x = x0 + pendiente·PTCH distinto por máquina
   (medido con MOD 0: BD x = PTCH, XT x = 24 + PTCH/2, SD x = 72 + 0,625·PTCH,
   CP x = 72 + 1,375·PTCH, RS x = 104 + PTCH, CB x = 88 + 0,625·PTCH). */
const EFM_F0 = 25.6225;
function efmHzX(x) { return EFM_F0 * Math.exp(x * EFM_LN2 / 32); }
/* Leyes de caída medidas en EFM-BD (constante de tiempo τ a 64 y factor cada
   16 pasos): amplitud 64,6 ms ×2,25; índice 115 ms ×2,6; rampa 83 ms ×2,4. */
const EFM_DEC = [0.0646, 2.25], EFM_MDEC = [0.115, 2.6], EFM_RDEC = [0.083, 2.4];
function efmK(x, ley, sr) { return Math.exp(-1 / (ley[0] * Math.pow(ley[1], (x - 64) / 16) * sr)); }

/* Motor de dos operadores (BD, XT): portadora senoidal modulada EN FRECUENCIA
   por una moduladora senoidal a razón MFRQ/16 de la portadora, con
   realimentación de fase en la moduladora; rampa de altura exponencial:
   f(t) = fc·(1 + A·e^(−t/τR)), A = (RAMP − 16)/16 (medido en BD: RAMP 16 no
   mueve la altura, 0 arranca desde 0 Hz y sube, 127 arranca a ×7,9). La
   moduladora sigue a la portadora durante la rampa.
   cfg: x0, xs (altura), índices de parámetro (−1 si no hay), fb fijo (rad) si
   la máquina no tiene mando de realimentación, fase inicial de la portadora. */
function efmMotor2op(cfg) {
  const iDEC = cfg.dec, iRAMP = cfg.ramp, iRDEC = cfg.rdec, iMOD = cfg.mod, iMFRQ = cfg.mfrq,
    iMDEC = cfg.mdec, iFB = cfg.fb, iCLIC = cfg.clic;
  return {
    disparar(v, p, sr) {
      const f = v.f;
      // fase inicial de la portadora (ciclos): fija, o la pone CLIC (0 = seno desde 0, sin clic)
      f[0] = iCLIC >= 0 ? cfg.clic0 * p[iCLIC] / 127 : cfg.fase0;
      f[1] = 0.5; f[2] = 1; f[3] = 1; f[4] = 1; f[5] = 0; f[6] = 0; f[7] = f[8] = 0;
      f[61] = f[62] = f[63] = 0;
    },
    bloque(v, p, out, a, b, sr) {
      const f = v.f;
      const fc = efmHzX(cfg.x0 + cfg.xs * p[0]) / sr;
      const kA = efmK(p[iDEC], EFM_DEC, sr);
      const kR = iRDEC >= 0 ? efmK(p[iRDEC], EFM_RDEC, sr) : 0;
      const kM = efmK(p[iMDEC], EFM_MDEC, sr);
      const A = iRAMP >= 0 ? (p[iRAMP] - 16) / 16 : 0;
      const I = EFM_IDX * (cfg.idx || 1) * p[iMOD];
      const r = efmRazon(p[iMFRQ]);
      const bfb = (iFB >= 0 ? EFM_FB_RAD * p[iFB] : cfg.fbFijo) * EFM_RAD2CIC;
      const g = cfg.gan;
      let fa = f[0], fm = f[1], ea = f[2], er = f[3], em = f[4], mm = f[6];
      for (let i = a; i < b; i++) {
        const fi = fc * (1 + A * er);
        fm += fi * r; fm -= fm | 0;
        const m = efmS(fm + bfb * mm); mm = m;
        fa += fi * (1 + I * em * m); fa -= fa | 0;
        out[i] = g * ea * efmS(fa);
        ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0; er *= kR; em *= kM;
      }
      f[0] = fa; f[1] = fm; f[2] = ea; f[3] = er; f[4] = em; f[6] = mm;
      if (cfg.hp1) efmHP1(v, out, a, b, cfg.hp1, sr, 7);
      efmSuave(v, out, a, b, 61);
      if (ea <= 0) v.vivo = false;
    }
  };
}

/* Paso alto de un polo (bilineal) en el sitio; estado en v.f[iz], v.f[iz+1]. */
function efmHP1(v, out, a, b, hz, sr, iz) {
  const w = Math.tan(Math.PI * hz / sr), g = 1 / (1 + w), k = (1 - w) * g;
  const f = v.f; let x1 = f[iz], y1 = f[iz + 1];
  for (let i = a; i < b; i++) { const x = out[i]; y1 = g * (x - x1) + k * y1; x1 = x; out[i] = y1; }
  f[iz] = x1; f[iz + 1] = y1;
}

/* EFM-BD · PTCH DEC RAMP RDEC MOD MFRQ MDEC MFB */
SPS_DSP['EFM-BD'] = efmMotor2op({ x0: 0, xs: 1, dec: 1, ramp: 2, rdec: 3, mod: 4, mfrq: 5, mdec: 6, fb: 7,
  clic: -1, fase0: 0.1, gan: 0.62 });
/* EFM-XT · PTCH DEC RAMP RDEC MOD MFRQ MDEC CLIC
   El motor de BD con: altura a media pendiente (x = 24 + PTCH/2: 86 Hz a 64),
   un paso alto fijo de un polo a ~140 Hz (medido: el nivel cae 5 dB de 86 a
   43 Hz y 3 dB de 171 a 86), realimentación fija fuerte en la moduladora (sin
   mando; caótica: el XT de la MD suena con un siseo pegado al tono que la
   moduladora limpia no da; ajustada por NOTA) y CLIC = fase inicial de la
   portadora (0 → arranca en 0, sin clic; 127 → ~¼ de ciclo, golpe seco). */
SPS_DSP['EFM-XT'] = efmMotor2op({ x0: 24, xs: 0.5, dec: 1, ramp: 2, rdec: 3, mod: 4, mfrq: 5, mdec: 6, fb: -1,
  fbFijo: 5.0, clic: 7, clic0: 0.25, gan: 0.5, hp1: 140, idx: 1 });

/* EFM-CB · PTCH DEC SNAP FB MOD MFRQ MDEC
   Dos pares FM en paralelo (como el cencerro del 808: dos tonos), el segundo a
   razón fija 1,4805 del primero (medido en todo el recorrido de PTCH). Cada
   portadora lleva su moduladora a MFRQ/16 de SU frecuencia. FB: realimentación
   de fase de cada PORTADORA sobre sí misma (añade el 2.º armónico: −12 dB a
   FB 32, −8 dB a 64; arriba se va a Nyquist). SNAP: parte del nivel cae en
   ~26 ms y deja el resto: 0 = plano, 64 = −4 dB, 127 = −14 dB tras el golpe. */
/* EFM_CB_FB en rad por paso de FB (medido: 2.º armónico −12 dB a 32 y −8 dB a
   64; hacia 96 la realimentación se va a Nyquist como en la MD). Índice: la
   mitad que BD (EFM_CB_IDX, medido con las bandas de MOD 32/64/127). */
const EFM_CB_R2 = 1.4805, EFM_CB_FB = 0.018, EFM_CB_TSNAP = 0.026;
const EFM_CB_IDX = 0.513, EFM_CB_GAN = 0.29;
SPS_DSP['EFM-CB'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0; f[1] = 0.5; f[2] = 0; f[3] = 0.5; f[4] = 1; f[5] = 1; f[6] = 1;
    f[7] = 0; f[8] = 0; f[61] = f[62] = f[63] = 0;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const f1 = efmHzX(88 + 0.625 * p[0]) / sr, f2 = f1 * EFM_CB_R2;
    const kA = efmK(p[1], EFM_DEC, sr), kS = Math.exp(-1 / (EFM_CB_TSNAP * sr));
    const kM = efmK(p[6], EFM_MDEC, sr);
    const s = p[2] / 160;
    const I = EFM_IDX * EFM_CB_IDX * p[4];
    const r = efmRazon(p[5]);
    const bfb = EFM_CB_FB * p[3] * EFM_RAD2CIC;
    const g = EFM_CB_GAN;
    let c1 = f[0], m1 = f[1], c2 = f[2], m2 = f[3], ea = f[4], es = f[5], em = f[6], y1 = f[7], y2 = f[8];
    for (let i = a; i < b; i++) {
      m1 += f1 * r; m1 -= m1 | 0; m2 += f2 * r; m2 -= m2 | 0;
      const im = I * em;
      c1 += f1 * (1 + im * efmS(m1)); c1 -= c1 | 0;
      c2 += f2 * (1 + im * efmS(m2)); c2 -= c2 | 0;
      y1 = efmS(c1 + bfb * y1); y2 = efmS(c2 + bfb * y2);
      out[i] = g * ea * (1 - s + s * es) * (y1 + y2);
      ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0; es *= kS; em *= kM;
    }
    f[0] = c1; f[1] = m1; f[2] = c2; f[3] = m2; f[4] = ea; f[5] = es; f[6] = em; f[7] = y1; f[8] = y2;
    efmSuave(v, out, a, b, 61);
    if (ea <= 0) v.vivo = false;
  }
};

/* Paso alto de 2.º orden (Butterworth, bilineal) con frecuencia variable:
   coeficientes por bloque (cambian con el mando), estado en v.f[iz..iz+3]. */
function efmHP2(v, out, a, b, hz, sr, iz) {
  if (hz <= 0) return;
  const w = Math.tan(Math.PI * Math.min(hz, 0.45 * sr) / sr), w2 = w * w, q = 1.4142135623730951;
  const n = 1 / (1 + q * w + w2), a1 = 2 * (w2 - 1) * n, a2 = (1 - q * w + w2) * n;
  const f = v.f; let x1 = f[iz], x2 = f[iz + 1], y1 = f[iz + 2], y2 = f[iz + 3];
  for (let i = a; i < b; i++) {
    const x = out[i], y = n * (x - 2 * x1 + x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y;
  }
  f[iz] = x1; f[iz + 1] = x2; f[iz + 2] = y1; f[iz + 3] = y2;
}
/* HPF de SD y RS: paso alto de UN polo. Medido en EFM-RS con dos tonos a la
   vez (290 y 976 Hz): la diferencia entre ambos es de ~6 dB/oct en todo el
   recorrido (−11/−17/−21/−24 dB a 290 Hz y −3/−7/−11/−14 a 976 Hz con HPF
   32/64/96/127), lo que da un polo en 975/1950/3300/4900 Hz. En SD, a 290 Hz,
   sale lo mismo. Tabla cada 32 pasos, interpolada en log. */
const EFM_HPF_TAB = [0, 975, 1950, 3300, 4900, 6300];
function efmHpfHz(x) {
  if (x <= 0) return 0;
  if (x < 32) return EFM_HPF_TAB[1] * x / 32;
  const k = x / 32, i = k | 0, fr = k - i;
  return EFM_HPF_TAB[i] * Math.pow(EFM_HPF_TAB[i + 1] / EFM_HPF_TAB[i], fr);
}
/* Caída del ruido (NDEC): τ = 79 ms a 96, ×1,75 cada 16 pasos (medido en SD). */
const EFM_NDEC = [0.079 / Math.pow(1.75, 2), 1.75];

/* EFM-SD · PTCH DEC NOIS NDEC MOD MFRQ MDEC HPF
   Portadora senoidal + moduladora con realimentación interna fuerte (fija,
   sin mando): con ella la moduladora es caótica y la FM sale como un ruido
   pegado a la altura (lo medido: a MFRQ 0 la moduladora va a 1/16 de la
   portadora y el ruido sale a ráfagas periódicas, que es justo el mapa
   y = sin(φ + b·y₋₁) entrando y saliendo del caos). NOIS: ruido blanco con un
   paso alto propio (~2 kHz), caída NDEC. HPF: paso alto de todo. */
const EFM_SD_FB = 6.0, EFM_SD_IDX = 1.0, EFM_SD_GAN = 0.70, EFM_SD_GN = 0.56, EFM_SD_NHP = 1500;
SPS_DSP['EFM-SD'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0.01; f[1] = 0.5; f[2] = 1; f[3] = 1; f[4] = 1; f[6] = 0;
    for (let k = 7; k < 64; k++) f[k] = 0;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const fc = efmHzX(72 + 0.625 * p[0]) / sr;
    const kA = efmK(p[1], EFM_DEC, sr), kN = efmK(p[3], EFM_NDEC, sr), kM = efmK(p[6], EFM_MDEC, sr);
    const I = EFM_IDX * EFM_SD_IDX * p[4], r = efmRazon(p[5]);
    const bfb = EFM_SD_FB * EFM_RAD2CIC, g = EFM_SD_GAN, gn = EFM_SD_GN * p[2] / 127;
    // ruido: paso alto de 2 polos reales a EFM_SD_NHP
    const kh = Math.exp(-6.283185307179586 * EFM_SD_NHP / sr);
    let fa = f[0], fm = f[1], ea = f[2], en = f[3], em = f[4], mm = f[6];
    let h1 = f[7], h2 = f[8], u1 = f[9];
    for (let i = a; i < b; i++) {
      fm += fc * r; fm -= fm | 0;
      const m = efmS(fm + bfb * mm); mm = m;
      fa += fc * (1 + I * em * m); fa -= fa | 0;
      // ruido blanco → dos pasos altos de un polo en cascada
      const w = v.rnd();
      const h0 = h1;
      h1 = kh * (h1 + w - u1); u1 = w;
      h2 = kh * (h2 + h1 - h0);
      out[i] = g * ea * efmS(fa) + gn * en * h2;
      ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0;
      en = en * kN - EFM_LSB; if (en < 0) en = 0;
      em *= kM;
    }
    f[0] = fa; f[1] = fm; f[2] = ea; f[3] = en; f[4] = em; f[6] = mm; f[7] = h1; f[8] = h2; f[9] = u1;
    if (p[7] > 0) efmHP1(v, out, a, b, efmHpfHz(p[7]), sr, 10);
    efmSuave(v, out, a, b, 61);
    if (ea <= 0 && en <= 0) v.vivo = false;
  }
};

/* EFM-RS · PTCH DEC MOD HPF SNAR SPTC SDEC SMOD
   Dos voces FM: el aro (portadora a x = 104 + PTCH, 976 Hz a 64) y una caja
   (portadora con la ley de SD, x = 72 + 0,625·SPTC: 290 Hz a 64), cada una con
   su moduladora de razón fija y realimentación interna fuerte (caótica: la FM
   suena a ruido pegado al tono, como en SD). MOD/SMOD son sus índices, DEC/SDEC
   sus caídas (ley de amplitud común), SNAR el nivel de la caja (lineal).
   HPF: el mismo paso alto de un polo que SD, sobre todo (efmHpfHz). */
const EFM_RS_R = 1, EFM_RS_FB = 6, EFM_RS_IDX = 0.4, EFM_RS_GAN = 0.62;
const EFM_RS_SR = 1, EFM_RS_SFB = 6.0, EFM_RS_SIDX = 1, EFM_RS_SGAN = 0.57;
SPS_DSP['EFM-RS'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0.01; f[1] = 0.5; f[2] = 0.01; f[3] = 0.5; f[4] = 1; f[5] = 1; f[6] = 0; f[7] = 0;
    for (let k = 8; k < 64; k++) f[k] = 0;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const f1 = efmHzX(104 + p[0]) / sr, f2 = efmHzX(72 + 0.625 * p[5]) / sr;
    const kA = efmK(p[1], EFM_DEC, sr), kS = efmK(p[6], EFM_DEC, sr);
    const I1 = EFM_IDX * EFM_RS_IDX * p[2], I2 = EFM_IDX * EFM_RS_SIDX * p[7];
    const b1 = EFM_RS_FB * EFM_RAD2CIC, b2 = EFM_RS_SFB * EFM_RAD2CIC;
    const g1 = EFM_RS_GAN, g2 = EFM_RS_SGAN * p[4] / 127;
    let c1 = f[0], m1 = f[1], c2 = f[2], m2 = f[3], e1 = f[4], e2 = f[5], y1 = f[6], y2 = f[7];
    for (let i = a; i < b; i++) {
      m1 += f1 * EFM_RS_R; m1 -= m1 | 0; m2 += f2 * EFM_RS_SR; m2 -= m2 | 0;
      y1 = efmS(m1 + b1 * y1); y2 = efmS(m2 + b2 * y2);
      c1 += f1 * (1 + I1 * y1); c1 -= c1 | 0;
      c2 += f2 * (1 + I2 * y2); c2 -= c2 | 0;
      out[i] = g1 * e1 * efmS(c1) + g2 * e2 * efmS(c2);
      e1 = e1 * kA - EFM_LSB; if (e1 < 0) e1 = 0;
      e2 = e2 * kS - EFM_LSB; if (e2 < 0) e2 = 0;
    }
    f[0] = c1; f[1] = m1; f[2] = c2; f[3] = m2; f[4] = e1; f[5] = e2; f[6] = y1; f[7] = y2;
    if (p[3] > 0) efmHP1(v, out, a, b, efmHpfHz(p[3]), sr, 10);
    efmSuave(v, out, a, b, 61);
    if (e1 <= 0 && (e2 <= 0 || p[4] <= 0)) v.vivo = false;
  }
};

/* EFM-CP · PTCH DEC CLPS CDEC MOD MFRQ MDEC HPF
   Portadora (x = 72 + 1,375·PTCH: 820 Hz a 64) con moduladora caótica como SD.
   Antes del cuerpo suenan round(CLPS/8) palmadas (medido: 2/4/8/12/16 con CLPS
   16/32/64/96/127), cada una un golpe del mismo tono que cae rápido; CDEC fija
   la separación entre palmadas, T = 6,6 ms·2^((CDEC−64)/23,9) (2,9 ms a 36,
   41 ms a 127), y su caída (τ ≈ T/2,45). Después arranca el cuerpo con DEC.
   HPF: el mismo paso alto de un polo que SD/RS. */
const EFM_CP_FB = 6.0, EFM_CP_IDX = 1.0, EFM_CP_GAN = 0.62, EFM_CP_GCL = 0.8;
SPS_DSP['EFM-CP'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0.01; f[1] = 0.5; f[2] = 1; f[3] = 1; f[4] = 1; f[6] = 0;
    f[5] = Math.round(p[2] / 8);   // palmadas que quedan
    f[7] = 0;                       // muestras dentro de la palmada actual
    for (let k = 8; k < 64; k++) f[k] = 0;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const fc = efmHzX(72 + 1.375 * p[0]) / sr;
    const kA = efmK(p[1], EFM_DEC, sr), kM = efmK(p[6], EFM_MDEC, sr);
    const T = 0.0066 * Math.pow(2, (p[3] - 64) / 23.9), nT = T * sr;
    const kC = Math.exp(-2.45 / nT);
    const I = EFM_IDX * EFM_CP_IDX * p[4], r = efmRazon(p[5]);
    const bfb = EFM_CP_FB * EFM_RAD2CIC, g = EFM_CP_GAN, gc = EFM_CP_GAN * EFM_CP_GCL;
    let fa = f[0], fm = f[1], ea = f[2], ec = f[3], em = f[4], nc = f[5], mm = f[6], t = f[7];
    for (let i = a; i < b; i++) {
      fm += fc * r; fm -= fm | 0;
      const m = efmS(fm + bfb * mm); mm = m;
      fa += fc * (1 + I * em * m); fa -= fa | 0;
      const s = efmS(fa);
      em *= kM;
      if (nc > 0) {                 // fase de palmadas
        out[i] = gc * ec * s;
        ec *= kC;
        if (++t >= nT) { t = 0; nc--; ec = 1; }
      } else {                      // cuerpo
        out[i] = g * ea * s;
        ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0;
      }
    }
    f[0] = fa; f[1] = fm; f[2] = ea; f[3] = ec; f[4] = em; f[5] = nc; f[6] = mm; f[7] = t;
    if (p[7] > 0) efmHP1(v, out, a, b, efmHpfHz(p[7]), sr, 10);
    efmSuave(v, out, a, b, 61);
    if (ea <= 0) v.vivo = false;
  }
};

/* EFM-HH · PTCH DEC TREM TFRQ MOD MFRQ MDEC FB
   Portadora alta (x = 96 + 1,375·PTCH: 1379 Hz a 64, 3574 Hz a 96) con
   realimentación de fase propia (FB: a 127 y sin MOD sale una serie armónica
   limpia, diente de sierra) y moduladora caótica a MFRQ/16 de la portadora.
   Medido: incluso con MOD 0 y FB 0 el tono sale ruidoso (FM por ruido con un
   índice de base); se imita con un índice mínimo EFM_HH_I0. TREM/TFRQ:
   trémolo coseno que arranca arriba (TFRQ 64 ≈ 8 Hz). */
/* Constantes ajustadas por la NOTA de evaluar.py (no medidas una a una):
   FB en rad/paso, MFB fija de la moduladora (caótica), índice de base I0,
   ruido de fase de la portadora (ciclos) y un paso alto fijo de un polo a
   2 kHz (el HH de la MD sube ~8 dB/oct por debajo de ~3 kHz). */
const EFM_HH_FB = 0.032, EFM_HH_MFB = 6.0, EFM_HH_IDX = 1.0, EFM_HH_I0 = 0.5, EFM_HH_GAN = 0.63;
const EFM_HH_RUIDO = 0.25, EFM_HH_HP = 2000;
SPS_DSP['EFM-HH'] = {
  disparar(v, p, sr) {
    const f = v.f;
    f[0] = 0.01; f[1] = 0.5; f[2] = 1; f[3] = 0; f[4] = 1; f[6] = 0; f[7] = 0;
    for (let k = 8; k < 64; k++) f[k] = 0;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const fc = efmHzX(96 + 1.375 * p[0]) / sr;
    const kA = efmK(p[1], EFM_DEC, sr), kM = efmK(p[6], EFM_MDEC, sr);
    const I = EFM_IDX * EFM_HH_IDX * p[4], I0 = EFM_HH_I0, r = efmRazon(p[5]);
    const bm = EFM_HH_MFB * EFM_RAD2CIC, bc = EFM_HH_FB * p[7] * EFM_RAD2CIC, g = EFM_HH_GAN;
    const dT = p[2] / 127, fT = Math.pow(2, p[3] / 21.3) / sr;
    let fa = f[0], fm = f[1], ea = f[2], ft = f[3], em = f[4], mm = f[6], y = f[7];
    for (let i = a; i < b; i++) {
      fm += fc * r; fm -= fm | 0;
      const m = efmS(fm + bm * mm); mm = m;
      fa += fc * (1 + (I0 + I * em) * m); fa -= fa | 0;
      y = efmS(fa + bc * y + EFM_HH_RUIDO * v.rnd());
      ft += fT; ft -= ft | 0;
      const tr = 1 - dT * 0.5 * (1 - efmS(ft + 0.25));
      out[i] = g * ea * tr * y;
      ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0; em *= kM;
    }
    f[0] = fa; f[1] = fm; f[2] = ea; f[3] = ft; f[4] = em; f[6] = mm; f[7] = y;
    efmHP1(v, out, a, b, EFM_HH_HP, sr, 10);
    efmSuave(v, out, a, b, 61);
    if (ea <= 0) v.vivo = false;
  }
};

/* EFM-CY · PTCH DEC FB HPF MOD MFRQ MDEC
   Platillo metálico: cuatro pares FM en paralelo. Portadoras a razones fijas
   inarmónicas del tono (medido con MOD 0: 1, 2/3, 0,5224 y 0,3705; el tono más
   alto sigue x = 150 + 0,625·PTCH: 1567 Hz a 64), cada una con su moduladora
   a razón MFRQ/16 + 0,5 de SU portadora (medido: MFRQ 0 da bandas a 0,5×,
   MFRQ 16 a 2,5×, MFRQ 32 a 1,5× y 3,5×). La FM no se apaga con MOD 0: hay un
   índice de base (bandas a −11 dB). FB: realimentación de fase de cada
   portadora. HPF: aquí de 2.º orden (Butterworth) con la misma tabla de
   frecuencias que SD/RS/CP (medido: −10 dB a 800 Hz con HPF 64, −20 dB con
   127; el de un polo dejaba demasiado medio). */
const EFM_CY_R = [1, 0.6667, 0.5224, 0.3705];
const EFM_CY_FB = 0.02, EFM_CY_M0 = 20, EFM_CY_IDX = 1, EFM_CY_GAN = 0.185, EFM_CY_HPFK = 1;
SPS_DSP['EFM-CY'] = {
  disparar(v, p, sr) {
    const f = v.f;
    for (let k = 0; k < 64; k++) f[k] = 0;
    f[2] = 1; f[4] = 1;
    f[28] = f[29] = f[30] = f[31] = 0.5;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f;
    const fc = efmHzX(150 + 0.625 * p[0]) / sr;
    const f1 = fc, f2 = fc * EFM_CY_R[1], f3 = fc * EFM_CY_R[2], f4 = fc * EFM_CY_R[3];
    const kA = efmK(p[1], EFM_DEC, sr), kM = efmK(p[6], EFM_MDEC, sr);
    const I = EFM_IDX * EFM_CY_IDX * p[4], I0 = EFM_IDX * EFM_CY_M0, r = p[5] / 16 + 0.5;
    const bc = EFM_CY_FB * p[2] * EFM_RAD2CIC, g = EFM_CY_GAN;
    let ea = f[2], em = f[4];
    let c1 = f[20], c2 = f[21], c3 = f[22], c4 = f[23], y1 = f[24], y2 = f[25], y3 = f[26], y4 = f[27];
    let m1 = f[28], m2 = f[29], m3 = f[30], m4 = f[31];
    for (let i = a; i < b; i++) {
      const ix = I0 + I * em;
      m1 += f1 * r; m1 -= m1 | 0; m2 += f2 * r; m2 -= m2 | 0;
      m3 += f3 * r; m3 -= m3 | 0; m4 += f4 * r; m4 -= m4 | 0;
      c1 += f1 * (1 + ix * efmS(m1)); c1 -= c1 | 0;
      c2 += f2 * (1 + ix * efmS(m2)); c2 -= c2 | 0;
      c3 += f3 * (1 + ix * efmS(m3)); c3 -= c3 | 0;
      c4 += f4 * (1 + ix * efmS(m4)); c4 -= c4 | 0;
      y1 = efmS(c1 + bc * y1); y2 = efmS(c2 + bc * y2); y3 = efmS(c3 + bc * y3); y4 = efmS(c4 + bc * y4);
      out[i] = g * ea * (y1 + y2 + y3 + y4);
      ea = ea * kA - EFM_LSB; if (ea < 0) ea = 0; em *= kM;
    }
    f[2] = ea; f[4] = em;
    f[20] = c1; f[21] = c2; f[22] = c3; f[23] = c4; f[24] = y1; f[25] = y2; f[26] = y3; f[27] = y4;
    f[28] = m1; f[29] = m2; f[30] = m3; f[31] = m4;
    if (p[3] > 0) efmHP2(v, out, a, b, Math.min(EFM_CY_HPFK * efmHpfHz(p[3]), 0.45 * sr), sr, 10);
    efmSuave(v, out, a, b, 61);
    if (ea <= 0) v.vivo = false;
  }
};
/* ---- SPSDrums · maq_gnd.js ---- */
