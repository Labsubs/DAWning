/* ============================================================================
   SPSDRUMS · máquinas ROM de la Machinedrum UW (ROM-01 … ROM-32) y GND-- (vacía)
   Todo sale de MEDIR el oráculo (ver NOTAS_rom.md); nada del firmware ni de
   Gearmulator. Las MUESTRAS no están aquí: DAWning las saca de la imagen de
   8 MiB que carga el usuario (spsUwExtraer, _fuentes/spsdrums/e12/uw_extraer.js) y
   el procesador las deja en el mapa SPS_UW con el mensaje
       { t: 'uw', m: { 'ROM-01': { m, sr, ls, le, bucle }, … } }   →  SPS_UW.set(id, m[id])
   m = Float32Array en [−1, 1) (los 16 bits de la ROM / 32768: la MD no las pasa a 12), sr = su
   frecuencia (44 100, 32 000, 22 050, 22 500 u 11 025), ls/le = bucle (le
   incluido), bucle = true/false. Sin la muestra en el mapa, la máquina calla.

   La cadena medida (las 32 iguales; ROM-n toca la muestra n−1 del banco UW):
     lectura a paso = (sr_muestra/sr)·2^(semitonos/12)
        · interpolación: núcleo de 6 puntos (sinc enventanado, corte 0,85 del
          Nyquist de la muestra); con la muestra de 44,1 kHz a PTCH 64 la MD no
          interpola: un FIR fijo de 5 coeficientes (medido)
        · BRR: redondea lo leído a pasos de 1/N
     → envolvente: HOLD (tiempo a nivel pleno) y luego DEC (exponencial pura)
     → nivel −0,370 (la MD saca las muestras UW con la polaridad invertida)
     (→ el paso alto de salida de la MD lo pone el procesador, spsHpSal del núcleo)
   Qué responde en marcha (se lee en cada bloque): PTCH, DEC, HOLD, BRR, RTIM.
   Sólo al disparar: STRT, END y RTRG.
   ========================================================================== */

/* El mapa de muestras: lo llena el procesador (mensaje 'uw'). */
const SPS_UW = new Map();

/* Nivel (escala de SPSDrums: el oráculo dividido por (100/127)²·cos(π/4)), medido
   en las 32 a PTCH 64: 0,365–0,379, media 0,370. Signo menos: polaridad invertida
   (correlación −1,000 con la muestra). */
const SPS_ROM_A = 0.370;

/* PTCH → semitonos, simétrico. Medido en ROM-01 (44,1 kHz) y ROM-05 (32 kHz) con
   23 valores (±0,02 st): 1/3 de semitono por paso hasta ±32 y luego más deprisa
   (0,38–0,43 st por paso) hasta ±24 st en los extremos. Nudos cada 8 pasos. */
const SPS_ROM_ST = [0, 2.66, 5.30, 8.02, 10.66, 13.73, 17.11, 20.59, 24.0];
function spsRomSt(p) {
  const d = p - 64, a = d < 0 ? -d : d, x = (a > 64 ? 64 : a) / 8, i = x | 0;
  const s = i >= 8 ? 24 : SPS_ROM_ST[i] + (SPS_ROM_ST[i + 1] - SPS_ROM_ST[i]) * (x - i);
  return d < 0 ? -s : s;
}

/* DEC → factor por muestra. Caída exponencial en tiempo (medida con HOLD 0 sobre
   ROM-26, igual a PTCH 32, 64 y 96): log2(dB/s) = 13,494 − 0,0902·DEC desde 16
   (213 dB/s a 64, 28,5 a 96, 6,3 a 120); por debajo se aplana (DEC 0: 8100 dB/s,
   8: 5950). DEC 127 no cae. */
function spsRomK(dec, sr) {
  if (dec >= 127) return 1;
  const l = dec >= 16 ? 13.494 - 0.0902 * dec : (dec >= 8 ? 12.538 - 0.0609 * (dec - 8) : 12.985 - 0.0559 * dec);
  return Math.exp(-Math.pow(2, l) * 0.11512925 / sr);   // 0,1151 = ln(10)/20
}

/* HOLD: tiempo a nivel pleno antes de empezar a caer, en pasos FIJOS de tiempo (igual
   a PTCH 32, 64 y 96). ROM-01…24: 14,98 ms por paso (ROM-20 y ROM-22 de 16 a 64; con
   DEC 64 lo mismo en ROM-05, 17 y 20). ROM-25…32: el doble, 29,96 ms por paso (ROM-26
   de 8 a 96, error < 0,2 %; ROM-29 y 32). HOLD 127 NO es infinito: 1,90 s y 3,80 s
   (medido en ROM-20/22 y ROM-26/28); lo que no cae nunca es DEC 127. */
const SPS_ROM_HOLD_A = 0.01498, SPS_ROM_HOLD_B = 0.02996;

/* BRR → niveles por unidad N: la salida de la lectura (antes del nivel) se redondea a
   pasos de 1/N. Va DESPUÉS de interpolar: con ROM-32 (11 kHz) el ruido de BRR de la MD
   llega hasta 16 kHz, y cuantizando las muestras de origen se quedaba por debajo de
   5 kHz (NOTA de los 42 casos de BRR: 2,1 así, 3,4 antes de leer). N medido en ROM-26:
   3,1 a 127 y 6,25 a 96 (escalones contados en el diagrama oráculo/oráculo), y a 16, 32
   y 64 por la potencia del error (golpe con BRR v menos el mismo con BRR 0, alineados).
   log2 N en BRR 0, 16, 32, 64, 96, 127, interpolado; 0 = sin cuantizar. */
const SPS_ROM_BRRP = [0, 16, 32, 64, 96, 127];
const SPS_ROM_BRRL = [12, 8.73, 6.83, 4.40, 2.64, 1.63];
function spsRomN(v) {
  if (v <= 0) return 0;
  for (let i = 1; i < SPS_ROM_BRRP.length; i++) if (v <= SPS_ROM_BRRP[i]) {
    const u = (v - SPS_ROM_BRRP[i - 1]) / (SPS_ROM_BRRP[i] - SPS_ROM_BRRP[i - 1]);
    return Math.pow(2, SPS_ROM_BRRL[i - 1] + (SPS_ROM_BRRL[i] - SPS_ROM_BRRL[i - 1]) * u);
  }
  return 3.1;
}

/* RTIM → separación entre redisparos en muestras a 44,1 kHz (medido en ROM-01:
   330,6 a 16, 661 a 32, 1333,3 a 64, 2687 a 96, 5292 a 127). Lineal hasta 32
   (20,66 por paso) y luego se dobla cada 31,7 pasos. No va en bloques de 32. */
function spsRomRtim(v) {
  return v <= 32 ? Math.max(1, 20.656 * v) : 661 * Math.pow(2, (v - 32) * 0.03159);
}

/* Núcleo de interpolación: 6 puntos (j−2 … j+3), sinc con corte 0,85 del Nyquist
   de la muestra y ventana de Hann de ±3, tabulado en 512 fases y normalizado a
   ganancia 1 en continua. Es lo que mejor cuadra (SNR 31–45 dB) con los núcleos
   medidos por mínimos cuadrados a paso 0,25 / 0,5 / 0,51 / 0,54 / 0,73 / 0,86:
   K(±0,5) ≈ 0,62–0,70, K(±1) ≈ 0,05–0,15, K(±1,5) ≈ −0,10…−0,13. Senos con fmdSin. */
const SPS_ROM_NF = 512;
const SPS_ROM_KT = (function () {
  const c = 0.85, t = new Float32Array((SPS_ROM_NF + 1) * 6);
  for (let ph = 0; ph <= SPS_ROM_NF; ph++) {
    const f = ph / SPS_ROM_NF;
    let s = 0;
    for (let k = -2; k <= 3; k++) {
      const x = f - k;
      const sc = Math.abs(x) < 1e-9 ? 1 : fmdSin(c * x * 0.5) / (Math.PI * c * x);
      const w = 0.5 + 0.5 * fmdSin(x / 6 + 0.25);   // cos(π·x/3)
      const val = c * sc * w;
      t[ph * 6 + k + 2] = val; s += val;
    }
    for (let k = 0; k < 6; k++) t[ph * 6 + k] /= s;
  }
  return t;
})();

/* Muestra de 44,1 kHz leída a 44,1 kHz (PTCH 64 con el procesador a 44,1 kHz): la MD
   no interpola, pasa la muestra por un FIR fijo (mínimos cuadrados en ROM-01, 11, 12,
   14, 22 y 24; los seis dan lo mismo ±0,003): y[n] = Σ h_k·x[n−k], k = −1 … 3. */
const SPS_ROM_H1 = [-0.0053, 0.2379, 0.1296, -0.0033, 0.0122];

/* El apagado de END: exponencial de 3260 dB/s (−60 dB en 18 ms), medido en ROM-26
   (END 32 y 64), ROM-32 y ROM-17 (END 64): 3246, 3294, 3264 y 2330 dB/s. Por
   frecuencia de muestreo, calculado una vez. */
const SPS_ROM_KF = { sr: 0, k: 1 };
function spsRomKf(sr) { SPS_ROM_KF.k = Math.exp(-3260 * 0.11512925 / sr); SPS_ROM_KF.sr = sr; return SPS_ROM_KF.k; }

/* Una muestra de origen, en posición «virtual» u (crece siempre: al revés, u cuenta desde
   el final), con los bordes (cero fuera; en bucle, la vuelta). */
function spsRomX(m, u, L, rev, lz, le) {
  let i = rev ? L - 1 - u : u;
  if (lz > 0 && i > le) i -= lz * Math.ceil((i - le) / lz);
  return i < 0 || i >= L ? 0 : m[i];
}

/* ---------------------------------------------------------------------------
   La lectura va por una LÍNEA DE RETARDO de 6 muestras de origen (como un
   interpolador polifásico de verdad): al avanzar la posición se meten las muestras
   nuevas y el núcleo se aplica a lo que haya dentro. Importa en el redisparo: la MD
   salta a STRT pero la línea conserva lo anterior, y el escalón sale suavizado por el
   núcleo (con ROM-32 a RTRG 64 la MD no tiene nada por encima de 7 kHz; leyendo las
   seis muestras nuevas de golpe salía un chasquido de banda ancha a −65 dB).
   Estado en v.f:
    0 posición virtual (muestras de origen; al revés cuenta desde el final)
    1 envolvente · 2 kDEC · 3 DEC visto · 4 redisparos que quedan
    5 muestras hasta el siguiente · 6 posición virtual de arranque · 7 posición virtual de fin
    8 al revés (0/1) · 9 acabada · 10 tiempo desde el golpe (s) · 11 BRR visto · 12 N de BRR
    13 bloques en silencio · 14 bucle activo (0/1) · 15 apagado del final (1 = sonando)
    16..21 línea de retardo (16 la más vieja, 21 la más nueva) · 22 índice virtual de la más nueva
   v.romM: la muestra (objeto del mapa), fijada al disparar.
   --------------------------------------------------------------------------- */
function spsRomMaq(id, k) {
  // dos generaciones: ROM-01…24 y ROM-25…32 (STRT/END y HOLD distintos, ver arriba)
  const cuad = k <= 24, pasoHold = k <= 24 ? SPS_ROM_HOLD_A : SPS_ROM_HOLD_B;
  return {
    disparar(v, p, sr) {
      const e = SPS_UW.get(id), f = v.f;
      if (!e || !e.m || e.m.length < 8) { v.vivo = false; v.romM = null; return; }
      v.romM = e;
      const L = e.m.length;
      /* STRT y END: fracción del largo; en las que tienen bucle, del fin del bucle (ROM-22).
         ROM-01…24: (v/128)² (medido en 21 de las 24 con STRT 64 y en ROM-17/19/21 con
         16…127, y END en ROM-17); ROM-25…32: v/128 (las 8, y END en ROM-26/32). END < STRT =
         al revés, de STRT hacia END. END 127 = hasta el final (y el bucle, si lo hay). */
      const Lr = e.bucle && e.le > e.ls ? e.le + 1 : L;
      const fs = cuad ? (p[4] / 128) * (p[4] / 128) : p[4] / 128;
      const fe = cuad ? (p[5] / 128) * (p[5] / 128) : p[5] / 128;
      const a = fs * Lr, z = p[5] >= 127 ? L : fe * Lr;
      const rev = z < a ? 1 : 0;
      // la MD arranca 3 muestras de origen dentro (medido en las tres, a todo PTCH)
      f[6] = rev ? L - 1 - (a - 3) : a + 3;
      f[7] = rev ? L - 1 - z : z;
      f[8] = rev;
      f[14] = !rev && e.bucle && p[5] >= 127 && e.le > e.ls ? 1 : 0;
      f[0] = f[6]; f[1] = 1; f[3] = -1; f[9] = 0; f[10] = 0; f[11] = -1; f[13] = 0; f[15] = 1;
      // la línea de retardo, llena con lo que rodea al arranque
      const j = Math.floor(f[6]), lz = f[14] ? e.le + 1 - e.ls : 0;
      for (let q = 0; q < 6; q++) f[16 + q] = spsRomX(e.m, j - 2 + q, L, rev, lz, e.le);
      f[22] = j + 3;
      // RTRG: número total de golpes (0 y 1 = uno; 127 = sin fin)
      const n = p[6] | 0;
      f[4] = n >= 127 ? 1e9 : (n > 1 ? n - 1 : 0);
      f[5] = spsRomRtim(p[7]) * sr / 44100;   // el primero, a la misma distancia (medido: 1333 de 1333)
      v.vivo = true;
    },
    bloque(v, p, out, a, b, sr) {
      const f = v.f, e = v.romM;
      if (!e) { out.fill(0, a, b); v.vivo = false; return; }
      const m = e.m, L = m.length;
      const paso = e.sr / sr * Math.pow(2, spsRomSt(p[0]) / 12);
      if (p[1] !== f[3]) { f[2] = spsRomK(p[1], sr); f[3] = p[1]; }
      if (p[3] !== f[11]) { f[12] = spsRomN(p[3]); f[11] = p[3]; }
      const kd = f[2], N = f[12], rev = f[8], fin = f[7];
      const tHold = p[2] * pasoHold, dts = 1 / sr;
      const lz = f[14] ? e.le + 1 - e.ls : 0, le = e.le;
      const fir = paso === 1;   // muestra de 44,1 kHz a PTCH 64 y el procesador a 44,1 kHz
      const dt = spsRomRtim(p[7]) * sr / 44100;
      const A = SPS_ROM_A, KT = SPS_ROM_KT, NF = SPS_ROM_NF, H = SPS_ROM_H1;
      // al llegar a END la MD no corta: sigue leyendo y apaga en 18 ms (ver SPS_ROM_KF);
      // con STRT = END (o END 0) suena eso: un golpecito de unos 15 ms
      const kf = SPS_ROM_KF.sr === sr ? SPS_ROM_KF.k : spsRomKf(sr);
      let q = f[0], env = f[1], quedan = f[4], hasta = f[5], acabada = f[9], t = f[10], fz = f[15];
      let r0 = f[16], r1 = f[17], r2 = f[18], r3 = f[19], r4 = f[20], r5 = f[21], jn = f[22];
      const ini = f[6];
      let pico = 0;
      for (let i = a; i < b; i++) {
        if (quedan > 0 && --hasta <= 0) {
          // redisparo: la posición vuelve a STRT, la línea de retardo se queda como está
          // y la envolvente sigue (medido: ni la caída ni el HOLD se reinician)
          q = ini; jn = Math.floor(q) + 2; acabada = 0; fz = 1; quedan--; hasta += dt;
        }
        let y = 0;
        if (!acabada) {
          const j = Math.floor(q), need = j + 3;
          while (jn < need) {
            jn++;
            r0 = r1; r1 = r2; r2 = r3; r3 = r4; r4 = r5;
            r5 = spsRomX(m, jn, L, rev, lz, le);
          }
          if (fir) {
            // y[n] = Σ h_k·x[n−k] (la posición de referencia es la penúltima de la línea)
            y = H[0] * r5 + H[1] * r4 + H[2] * r3 + H[3] * r2 + H[4] * r1;
            if (N > 0) y = Math.round(y * N / A) * A / N;
            y = -y;
          } else {
            const o = ((q - j) * NF + 0.5 | 0) * 6;
            y = KT[o] * r0 + KT[o + 1] * r1 + KT[o + 2] * r2 + KT[o + 3] * r3 + KT[o + 4] * r4 + KT[o + 5] * r5;
            if (N > 0) y = Math.round(y * N) / N;
            y *= -A;
          }
          q += paso;
          if (lz > 0) { if (q >= le + 1) { q -= lz; jn -= lz; } }
          else if (fz === 1 && q >= fin) fz = 0.9999;
          if (fz < 1) { fz *= kf; if (fz < 1e-5) { acabada = 1; fz = 0; } }
        }
        const s = y * env * fz;
        if (t >= tHold) env *= kd;
        t += dts;
        out[i] = s;
        const az = s < 0 ? -s : s; if (az > pico) pico = az;
      }
      f[0] = q; f[1] = spsFz(env); f[4] = quedan; f[5] = hasta; f[9] = acabada; f[10] = t; f[15] = fz;
      f[16] = r0; f[17] = r1; f[18] = r2; f[19] = r3; f[20] = r4; f[21] = r5; f[22] = jn;
      // callarse: fuente acabada (o envolvente por debajo de −100 dB pasado el HOLD)
      // y sin redisparos pendientes; la cola del paso alto de salida es del procesador
      if ((acabada || (env < 1e-5 && t >= tHold)) && quedan <= 0 && pico < 3e-6) {
        if (++f[13] > 2) v.vivo = false;
      } else f[13] = 0;
    }
  };
}
for (let k = 1; k <= 32; k++) { const id = 'ROM-' + (k < 10 ? '0' : '') + k; SPS_DSP[id] = spsRomMaq(id, k); }

/* GND--: la máquina vacía del aparato. Dispara y calla. */
SPS_DSP['GND--'] = {
  disparar(v) { v.vivo = false; },
  bloque(v, p, out, a, b) { out.fill(0, a, b); v.vivo = false; }
};
/* ---- SPSDrums · maq_trx_a.js ---- */
