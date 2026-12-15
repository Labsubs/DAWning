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

