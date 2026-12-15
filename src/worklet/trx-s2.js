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
/* ---- SPSDrums · maq_trx_b.js ---- */
/* ============================================================================
   SPSDRUMS · familia TRX (segunda tanda): TRX-CP, TRX-CB, TRX-CH, TRX-OH,
   TRX-CY y TRX-MA. Modeladas MIDIENDO el oráculo (la Machinedrum real
   emulada); las leyes medidas están en NOTAS_trx_b.md.
   Helpers con prefijo trxb (candidatos a subir al núcleo): trxbSaw/trxbSq/
   trxbPulso (osciladores con polyBLEP), trxbSvf (SVF TPT de 2 polos).
   ========================================================================== */

/* polyBLEP: corrige el escalón de una forma con discontinuidad en fase 0.
   t = fase (ciclos), dt = incremento por muestra. */
function trxbBlep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
/* diente de sierra −1..1 con polyBLEP */
function trxbSaw(ph, dt) { return 2 * ph - 1 - trxbBlep(ph, dt); }
/* cuadrada ±1 con polyBLEP */
function trxbSq(ph, dt) {
  let t = ph + 0.5; if (t >= 1) t -= 1;
  return (ph < 0.5 ? 1 : -1) + trxbBlep(ph, dt) - trxbBlep(t, dt);
}
/* pulso de ciclo `d` (0..1), sin continua, con polyBLEP */
function trxbPulso(ph, dt, d) {
  let t = ph + 1 - d; if (t >= 1) t -= 1;
  return trxbSaw(ph, dt) - trxbSaw(t, dt);   // la resta ya no tiene continua
}
/* SVF TPT (Zavalishin) de 2 polos. Estado en v.f[i], v.f[i+1].
   g = tan(π·fc/sr), k = 1/Q. Deja en TRXB_S.lp/.bp/.hp las tres salidas
   (un objeto global reutilizado: nada se aloja en el hilo de audio). */
const TRXB_S = { lp: 0, bp: 0, hp: 0 };
function trxbSvf(f, i, x, g, k) {
  const s1 = f[i], s2 = f[i + 1];
  const hp = (x - (k + g) * s1 - s2) / (1 + g * (g + k));
  const bp = g * hp + s1;
  const lp = g * bp + s2;
  f[i] = g * hp + bp; f[i + 1] = g * bp + lp;
  TRXB_S.lp = lp; TRXB_S.bp = bp; TRXB_S.hp = hp;
  return lp;
}
function trxbG(fc, sr) { return Math.tan(Math.PI * Math.min(fc, sr * 0.49) / sr); }
/* dB → lineal */
function trxbDb(d) { return Math.pow(10, d / 20); }

/* Constantes ajustadas contra el oráculo (las leyes de los mandos están
   escritas en cada máquina; aquí sólo los niveles, Q y cortes finos que se
   afinaron midiendo la NOTA de evaluar.py). Una línea por máquina. */
const TRXB_K = {
  CP: { lp0: 2800.0, lpOct: 1.3, lpk: 0.225, drv0: -14, drvH: 14, sala: 12.6, rk1: 17.95, rk2: 0.3, rf2: 0.95, pre: 1.5, sat: 0.215, b1: -1, b1c: 4, b23c: 3, piso: -12.75, cola: 0.9, tLp: 0.35 },
  CB: { fc: 1066.25, q0: 2.15, qOct: 71.95, qn: 0.34375, gA: -1.75, gB0: 1.06, gBt: -8, hp: 690.625, suelo: -27.75, out: 0.1925, tau0: 0.066562, tauSt: 17.5, tauB: 0.80625, phB: 0.143125, alias: 1, enhDb: 7 },
  CH: { hp: 2950.0, hpk: 2.55, lp0: 3500, lpOct: 81.25, lpk: 0.125, gm: 0.33, gn: 0.35, mtN: 0.8, mtM: 0.5, out: 0.24, piso: -50 },
  CY: { r0: 0.15, rDb: 6, iniT: 0.07, ini: 1.5, s0: 520.0, sOct: 1.2, t0: 5000, tOct: 0.6, thp: 3800.0, pq0: 0.8, pq1: 7.0, lo: 0.3, hi: 1, topDb: 6.0, out: 0.05, piso: -45 },
  MA: { revR: 31.0, dens: 1700.0, hp: 1437.5, hk: 4.79375, lp0: 12250.0, lpSt: 16, rat: 0.08, ratP: 1.05, rt0: 250.0, rtOct: -0.125, tonoDb: 6, out: 0.515 },
  OH: { hp: 2800.0, hpk: 2.75, lp0: 3625.0, lpOct: 83.75, lpk: 0.1475, gm: 0.345, gn: 0.425, mtN: 0.9, mtM: 0.5, out: 0.24, piso: -55 },
};

/* ---------------------------------------------------------------------------
   TRX-CP · palmas.  Medido:
   - Siempre 4 ráfagas de ruido, en t = [0, 0.33, 0.72, 1]·T con
     T = 0,473·RATE + 1,5 ms (RATE 127 → 61,6 ms; RATE 0 → se funden).
   - Cada ráfaga arranca de golpe y cae en exponencial a 4·2^(−RICH/32) dB/ms
     (RICH 0: 4 dB/ms; 64: 0,9; 127: 0,2). La última deja esa misma cola.
   - CLPY sube las tres primeras ráfagas frente a la última (medido sin
     solapes: +5→+9 dB la 1.ª, 0→+5 dB la 2.ª y 3.ª; aquí, tras saturar,
     −1→+3 y 0→+3 dB, que es lo que mejor cuadra con el golpe entero).
   - El ruido va por un paso bajo muy resonante (pico de ~3 kHz con HARD 0 a
     ~7 kHz con 127; TONE lo mueve ±1/6 de octava) más ruido sin filtrar a
     −13 dB (la MD no corta los graves del clap), y SATURADO: los picos se
     aplastan a ≈0,105 a la salida. HARD también empuja la saturación.
   - ROOM: ruido por un paso banda muy ancho y un paso bajo resonante a
     504·2^(RTUN/44,8) Hz, que arranca con el golpe y cae con
     T60 = 0,132·2^(RSIZ/62) s; nivel ∝ ROOM. Va antes de la saturación.
   v.f: 0 t(muestras) 1 env ráfaga 2 env sala 3 ráfaga siguiente (índice)
        6..7 SVF clap 8..11 SVF sala
   ------------------------------------------------------------------------- */
const TRXB_CP_POS = [0, 0.33, 0.72, 1];
SPS_DSP['TRX-CP'] = {
  disparar(v, p, sr) {
    const f = v.f;
    // el redisparo conserva los filtros (sin escalón) pero rearranca envolventes
    f[0] = 0; f[3] = 0; f[2] = 1;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f, K = TRXB_K.CP;
    const clpy = p[0] / 127, tone = p[1] / 127, hard = p[2] / 127, rich = p[3];
    const T = (0.473 * p[4] + 1.5) * 0.001 * sr;          // ráfagas, en muestras
    const mr = Math.pow(10, -4 * Math.pow(2, -rich / 32) / 20 / (sr * 0.001));
    const room = p[5] / 127;
    const ms = Math.pow(10, -3 / (0.132 * Math.pow(2, p[6] / 62) * sr)); // −60 dB en T60
    const fr = 504 * Math.pow(2, p[7] / 44.8);
    const gL = trxbG(K.lp0 * Math.pow(2, hard * K.lpOct + (tone - 0.5) * K.tLp), sr);
    const gR = trxbG(fr, sr), gR2 = trxbG(fr * K.rf2, sr);
    const drive = trxbDb(K.drv0 + K.drvH * hard);
    const b23 = trxbDb(K.b23c * clpy);
    const salaG = room * K.sala, pre = K.pre, sat = K.sat, piso = trxbDb(K.piso);
    const mrc = Math.pow(mr, K.cola);   // tras la última ráfaga la cola puede caer distinto
    for (let i = a; i < b; i++) {
      const t = f[0]++;
      const k = f[3];
      if (k < 4 && t >= TRXB_CP_POS[k] * T) {
        f[1] = k === 0 ? trxbDb(K.b1 + K.b1c * clpy) : (k === 3 ? 1 : b23);
        f[3] = k + 1;
      }
      // clap: ruido blanco por un paso bajo muy resonante (el pico de 3 a 8 kHz)
      // más un poco de ruido sin filtrar (la MD no corta los graves del clap)
      const n = v.rnd();
      let x = (trxbSvf(f, 6, n, gL, K.lpk) + piso * n) * f[1];
      // sala: paso banda + paso bajo en cascada
      trxbSvf(f, 8, v.rnd(), gR, K.rk1);
      const r = trxbSvf(f, 10, TRXB_S.bp, gR2, K.rk2) * f[2] * salaG;
      out[i] = sat * Math.tanh((x * drive + r) * pre);
      f[1] *= (f[3] >= 4 ? mrc : mr); f[2] *= ms;
    }
    if (f[3] >= 4 && f[1] < 1e-5 && (f[2] * room) < 1e-5) v.vivo = false;
  }
};

/* ---------------------------------------------------------------------------
   TRX-CB · cencerro.  Medido:
   - Dos cuadradas: A = 1116,9 Hz y B = 350,47 Hz, de la que sólo se oyen los
     armónicos (el 3.º, 1051,4 Hz, suena junto a A y su batido de 65,5 Hz es el
     «rizo» de la envolvente; la fundamental de 350 Hz no aparece: paso alto de
     4 polos sólo en B). PTCH apenas las mueve (±0,19 % A, ±0,5 % B en todo
     el recorrido): en la MD es casi un ajuste fino.
   - Las cuadradas son INGENUAS (sin polyBLEP): el plegado de sus armónicos es
     el suelo ancho que la MD deja a −45 dB del pico, de 30 Hz a 16 kHz. Con
     polyBLEP la NOTA era ~4 puntos peor.
   - Ambas pasan por un resonador común (paso banda ≈1066 Hz) más un camino
     directo a −28 dB. ENH es la Q del resonador (de ~2 a ~7) y el nivel (máximo
     hacia 70; −8 dB con 0, −5,5 con 127); TONE baja B
     frente a A (con 0 los batidos son profundos, con 127 casi desaparecen).
   - DEC: envolvente de forma gaussiana (la caída en dB crece con t², medido
     con DEC 48..127): a = exp(−(t/τ)²), τ ≈ 0,067·2^((DEC−64)/17,5) s.
     B cae algo antes que A (τB = 0,81·τ).
   - DAMP apaga B (desaparece hacia 64) y el camino directo.
   - Las fases arrancan siempre igual: golpes repetidos dan la misma onda.
   - BUMP: no se le ha medido efecto estable (unos dB en armónicos sueltos que
     cambian de signo de un valor a otro); aquí no hace nada.
   v.f: 0 t  1 fase A  2 fase B  3..4 SVF resonador  5..8 SVF paso alto de B
   ------------------------------------------------------------------------- */
SPS_DSP['TRX-CB'] = {
  disparar(v, p, sr) {
    // las fases arrancan siempre igual (el oráculo repite el golpe exacto)
    const f = v.f, K = TRXB_K.CB; f[0] = 0; f[1] = 0; f[2] = K.phB;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f, K = TRXB_K.CB;
    const dp = (p[0] - 64) / 64;
    const fA = 1116.9 * (1 + 0.0019 * dp), fB = 350.47 * (1 + 0.005 * dp);
    const tau = K.tau0 * Math.pow(2, (p[1] - 64) / K.tauSt) * sr, tauB = tau * K.tauB;
    const enh = p[2], damp = p[3] / 127, tone = p[4] / 127;
    // ENH = Q del resonador común; ganancia de pico ∝ Q^qn
    const q = K.q0 * Math.pow(2, enh / K.qOct), kq = 1 / q;
    // nivel medido contra ENH: máximo hacia 70, −8 dB con 0 y −5,5 dB con 127
    const ge = (enh - 70) / 64, gq = Math.pow(q, K.qn) * kq;
    const gA = trxbDb(K.gA);
    const gB = trxbDb(K.gB0 + K.gBt * (tone - 0.5)) * Math.max(0, 1 - 1.6 * damp);
    const suelo = trxbDb(K.suelo) * (1 - damp);
    const g = trxbG(K.fc, sr), gh = trxbG(K.hp, sr);
    const dA = fA / sr, dB = fB / sr, o = K.out * trxbDb(-K.enhDb * ge * ge), alias = K.alias > 0.5;
    for (let i = a; i < b; i++) {
      const n = f[0]++;
      const t = n / tau, tb = n / tauB;
      let pa = f[1] + dA; if (pa >= 1) pa -= 1; f[1] = pa;
      let pb = f[2] + dB; if (pb >= 1) pb -= 1; f[2] = pb;
      // cuadradas INGENUAS (sin polyBLEP): el plegado de armónicos es el «suelo»
      // ancho que se mide en la MD (−45 dB bajo el pico, de 30 Hz a 16 kHz)
      const sa = alias ? (pa < 0.5 ? 1 : -1) : trxbSq(pa, dA);
      const sb = alias ? (pb < 0.5 ? 1 : -1) : trxbSq(pb, dB);
      // B pierde su fundamental (350 Hz no aparece en la MD): paso alto de 4 polos sólo en B
      trxbSvf(f, 5, sb, gh, 1.4);
      trxbSvf(f, 7, TRXB_S.hp, gh, 1.4);
      const eA = Math.exp(-t * t);
      const x = gA * eA * sa + gB * Math.exp(-tb * tb) * TRXB_S.hp;
      trxbSvf(f, 3, x, g, kq);
      out[i] = o * (TRXB_S.bp * gq + suelo * x);
    }
    if (f[0] > 3 * Math.max(tau, tauB) + sr * 0.1) v.vivo = false;
  }
};

/* ---------------------------------------------------------------------------
   Banco metálico de TRX-CH / TRX-OH / TRX-CY: seis osciladores de pulso de
   frecuencia FIJA (no las mueve ningún mando), medidos en el oráculo:
   386,85 · 432,35 · 512,85 · 551,2 · 760,35 · 848,1 Hz. Los dos graves no
   son simétricos (aparecen armónicos pares): ciclo 0,35 y 0,42.
   Las fases arrancan a cero en cada golpe (el oráculo repite el golpe exacto).
   ------------------------------------------------------------------------- */
const TRXB_MF = [386.85, 432.35, 512.85, 551.2, 760.35, 848.1];
const TRXB_MD = [0.35, 0.42, 0.5, 0.5, 0.5, 0.5];
function trxbMetal(f, i0, sr) {   // fases en f[i0..i0+5]
  // (aquí, a diferencia del cencerro, los pulsos ingenuos con plegado puntuaron
  // peor que con polyBLEP: se quedan con polyBLEP)
  let x = 0;
  for (let k = 0; k < 6; k++) {
    const dt = TRXB_MF[k] / sr;
    let ph = f[i0 + k] + dt; if (ph >= 1) ph -= 1; f[i0 + k] = ph;
    x += TRXB_MD[k] === 0.5 ? trxbSq(ph, dt) : trxbPulso(ph, dt, TRXB_MD[k]);
  }
  return x;
}

/* ---------------------------------------------------------------------------
   TRX-CH / TRX-OH · charles.  Medido:
   - Envolvente de dos tramos. Tramo 1 (meseta) de duración H(DEC): la
     amplitud baja en RAMPA LINEAL con signo, a = 1 − t/0,55 s (con DEC alto
     en el OH cruza por cero a 0,55 s y vuelve a subir con la fase invertida:
     el «hueco» que se oye en el OH con DEC ≥ 96). Tramo 2: caída exponencial.
     CH: H = 2,6 + 1,455·DEC ms;  T60 = 0,113·2^(GAP/62) s.
     OH: H = 27 + 6·DEC ms;       T60 = 0,118·2^(GAP/32,5) s.
   - Espectro: banco metálico + ruido por un paso alto fijo de 4 polos poco
     amortiguado (~2,9 kHz) y un paso bajo muy resonante cuyo pico es el que
     mueve LPF (de ~3,6 kHz con 0 a ~10 kHz con 127); HPF apenas inclina el
     medio (±1/3 de octava en todo el recorrido); MTAL reparte metal contra
     ruido (0 = más ruido, el metal baja 6 dB). Medido a VOL 40: el compresor
     de salida del oráculo no cambia los charles.
   - Suelo de ruido ancho a −50/−55 dB bajo el golpe que cae más despacio que
     él (raíz de la envolvente): lo que la MD deja por debajo de 350 Hz.
   v.f: 0 t  1..6 fases  7..12 SVF  14 env
   ------------------------------------------------------------------------- */
function trxbHat(v, p, out, a, b, sr, H, T60, K) {
  const f = v.f;
  const gH = trxbG(K.hp * Math.pow(2, (p[2] - 64) / 200), sr);
  const gL = trxbG(K.lp0 * Math.pow(2, p[3] / K.lpOct), sr);
  const mt = p[4] / 127;
  const gm = K.gm * (1 - K.mtM + K.mtM * mt), gn = K.gn * (1 - K.mtN * mt);
  const md = Math.pow(10, -3 / (T60 * sr));
  const Hs = H * sr, T0 = 0.55 * sr, o = K.out, piso = trxbDb(K.piso);
  for (let i = a; i < b; i++) {
    const t = f[0]++;
    let e;
    if (t < Hs) { e = 1 - t / T0; f[14] = e; }
    else { e = f[14] * md; f[14] = e; }
    const x = gm * trxbMetal(f, 1, sr) + gn * v.rnd();
    trxbSvf(f, 7, x, gH, K.hpk);
    trxbSvf(f, 9, TRXB_S.hp, gH, K.hpk);
    const y = trxbSvf(f, 11, TRXB_S.hp, gL, K.lpk);
    // suelo ancho que la MD deja bajo el charles (medido: −50 dB en la meseta, cae
    // más despacio que el golpe): ruido blanco con la raíz de la envolvente
    out[i] = o * (e * y + piso * Math.sqrt(Math.abs(e)) * v.rnd());
  }
  if (f[0] > Hs && Math.abs(f[14]) < 2e-5) v.vivo = false;
}
function trxbHatDisp(v) {
  const f = v.f; f[0] = 0; for (let k = 1; k <= 6; k++) f[k] = 0; f[14] = 1;
}
SPS_DSP['TRX-CH'] = {
  disparar(v, p, sr) { trxbHatDisp(v); },
  bloque(v, p, out, a, b, sr) {
    trxbHat(v, p, out, a, b, sr, (2.6 + 1.455 * p[1]) * 0.001, 0.113 * Math.pow(2, p[0] / 62), TRXB_K.CH);
  }
};
SPS_DSP['TRX-OH'] = {
  disparar(v, p, sr) { trxbHatDisp(v); },
  bloque(v, p, out, a, b, sr) {
    trxbHat(v, p, out, a, b, sr, (27 + 6 * p[1]) * 0.001, 0.118 * Math.pow(2, p[0] / 32.5), TRXB_K.OH);
  }
};

/* ---------------------------------------------------------------------------
   TRX-CY · platillo.  Medido:
   - El mismo banco metálico de los charles, pero oído casi entero: los
     parciales graves (432, 513, 551, 760, 848 Hz y armónicos) se ven sueltos
     en el espectro; por debajo de ~380 Hz no hay nada.
   - SIZE: paso alto empinado que se come los parciales graves (de ~420 Hz con
     SIZE 0 a ~1 kHz con 127). TOP: nivel de la banda alta (4–8 kHz). TTUN: corte
     de esa banda alta (de ~5 a ~10 kHz). PEAK: resonancia de la banda alta.
   - RICH: con 0 domina el oscilador de 386,85 Hz (pulso estrecho, armónicos
     pares); al subir entran los otros cinco y el golpe sube ~6 dB.
   - DEC: caída exponencial cuya pendiente en dB/ms baja en línea recta con el
     mando: 0,0612 − 0,00041·DEC (T60 de 1 s a 6,5 s). Medido también a VOL 40
     (el compresor de salida del oráculo no la cambia). Encima, un golpe
     inicial que cae con T60 de 70 ms (ajustado).
   - Bajo el golpe, un suelo de ruido ancho a −45 dB que cae más despacio que
     el sonido (raíz de la envolvente), como en los charles.
   v.f: 0 t  1..6 fases  7..14 SVF  15 env lenta  16 env rápida
   ------------------------------------------------------------------------- */
function trxbMetalCy(f, i0, sr, gr) {   // banco con los cinco de arriba a ganancia gr
  let x = 0;
  for (let k = 0; k < 6; k++) {
    const dt = TRXB_MF[k] / sr;
    let ph = f[i0 + k] + dt; if (ph >= 1) ph -= 1; f[i0 + k] = ph;
    const s = TRXB_MD[k] === 0.5 ? trxbSq(ph, dt) : trxbPulso(ph, dt, TRXB_MD[k]);
    x += k === 0 ? s : gr * s;
  }
  return x;
}
SPS_DSP['TRX-CY'] = {
  disparar(v, p, sr) {
    const f = v.f; f[0] = 0; for (let k = 1; k <= 6; k++) f[k] = 0; f[15] = 1; f[16] = 1;
  },
  bloque(v, p, out, a, b, sr) {
    const f = v.f, K = TRXB_K.CY;
    const rich = p[0] / 127, top = p[2] / 127, peak = p[5] / 127;
    const gr = K.r0 + (1 - K.r0) * rich, gtot = trxbDb(K.rDb * (rich - 1));
    const ml = Math.pow(10, -(0.0612 - 0.00041 * p[1]) / 20 / (0.001 * sr));
    const mf = Math.pow(10, -3 / (K.iniT * sr));
    const gS = trxbG(K.s0 * Math.pow(2, p[4] / 127 * K.sOct), sr);
    const gT = trxbG(K.t0 * Math.pow(2, p[3] / 127 * K.tOct), sr), gT2 = trxbG(K.thp, sr);
    const kT = 1 / (K.pq0 + K.pq1 * peak);
    const gLo = K.lo, gHi = K.hi * trxbDb(K.topDb * (top - 0.5)), ini = K.ini, o = K.out * gtot;
    const piso = trxbDb(K.piso);   // suelo ancho bajo el golpe (como en los charles)
    for (let i = a; i < b; i++) {
      f[0]++;
      const m = trxbMetalCy(f, 1, sr, gr);
      trxbSvf(f, 7, m, gS, 1.3);
      trxbSvf(f, 9, TRXB_S.hp, gS, 0.8);
      const lo = TRXB_S.hp;
      trxbSvf(f, 11, m, gT2, 1.2);
      const hi = trxbSvf(f, 13, TRXB_S.hp, gT, kT);
      const e = f[15] + ini * f[16];
      out[i] = o * (e * (gLo * lo + gHi * hi) + piso * Math.sqrt(e) * v.rnd());
      f[15] *= ml; f[16] *= mf;
    }
    if (f[15] < 1e-5) v.vivo = false;
  }
};

/* ---------------------------------------------------------------------------
   TRX-MA · maracas.  Medido:
   - Granos: chasquidos muy cortos (unos pocos ciclos a ~9 kHz) a ~1200 por
     segundo, de amplitud al azar. La serie de granos es la misma con
     cualquier RATL: RATL sólo añade un fondo de ruido ancho («el cascabeleo»),
     que es lo que trae los graves (con RATL 0 no hay nada por debajo de 2 kHz).
   - Envolvente: subida LINEAL en amplitud durante 1,4·ATT ms, meseta y corte
     seco; el sonido acaba a 16 + 1,4·(ATT+SUS) ms. REV añade una segunda
     sacudida de 1,45·REV ms tras un pequeño hueco.
   - RTYP: color del cascabeleo; TONE: brillo de los granos (agudos por encima
     de 8 kHz); HARD: dureza del grano (con 0 se apaga el agudo); DAMP: poco.
   v.f: 0 t  1..2 y 8..9 SVF granos HP  3..4 SVF granos LP  5..6 SVF fondo
   ------------------------------------------------------------------------- */
SPS_DSP['TRX-MA'] = {
  disparar(v, p, sr) { v.f[0] = 0; },
  bloque(v, p, out, a, b, sr) {
    const f = v.f, K = TRXB_K.MA;
    const ms = 0.001 * sr;
    const ta = 1.4 * p[0] * ms, t1 = (16 + 1.4 * (p[0] + p[1])) * ms;
    const lr = 1.45 * p[2] * ms, t2 = t1 + lr, tr = K.revR * ms;
    const umbral = 1 - K.dens / sr;
    const gH = trxbG(K.hp, sr);
    const gL = trxbG(Math.min(K.lp0 * Math.pow(2, p[7] / K.lpSt), 18000) * (1 - 0.3 * p[3] / 127), sr);
    const ratl = K.rat * Math.pow(p[4] / 127, K.ratP);
    const gR = trxbG(K.rt0 * Math.pow(2, p[5] / 127 * K.rtOct), sr);
    const tono = trxbDb(K.tonoDb * (p[6] / 127 - 0.5));
    const o = K.out;
    for (let i = a; i < b; i++) {
      const t = f[0]++;
      let e;
      if (t < ta) e = t / ta;
      else if (t < t1) e = 1;
      else if (t < t2) e = Math.min(1, (t - t1) / tr);
      else e = 0;
      // grano: impulso de amplitud al azar, que hace sonar el paso alto
      let imp = 0;
      if (v.rnd() * 0.5 + 0.5 > umbral) imp = v.rnd();
      trxbSvf(f, 1, imp, gH, K.hk);
      trxbSvf(f, 8, TRXB_S.hp, gH, 1.4);     // 4 polos: con RATL 0 no queda nada por debajo de 2 kHz
      const g = trxbSvf(f, 3, TRXB_S.hp, gL, 1.2);
      const gr = g + tono * (TRXB_S.hp - g) * 0.5;
      trxbSvf(f, 5, v.rnd(), gR, 1.0);
      out[i] = o * e * (gr + ratl * TRXB_S.bp);
    }
    if (f[0] > t2 + ms) { v.vivo = false; }
  }
};
/* ---- SPSDrums · pista.js ---- */
