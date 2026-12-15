/* ============================================================================
   SPSDRUMS · máquinas GND de la Machinedrum (GND-SN, GND-NS, GND-IM)
   Todo sale de MEDIR el oráculo (ver NOTAS_gnd.md); nada del firmware.

   Tres cosas del camino de la MD que se oyen y que el oráculo lleva:
   · SPS_GND_H: un suavizado de 4 coeficientes a la SALIDA DE LA MÁQUINA (el
     escalón de GND-IM sube 0,76 / 0,97 / 1,0). Es −2,3 dB a 10,6 kHz y −4,7 dB
     en Nyquist, y es la inclinación del ruido de GND-NS. Va ANTES de la pista:
     con DIST 127 las mesetas recortadas salen planas, sin suavizar. Así que su
     sitio es la máquina; probablemente lo tienen todas las de la MD.
   · Un paso alto de 5.º orden (~6–9 Hz) que va DESPUÉS de la pista (las
     mesetas de DIST se curvan con él): es de la salida de la MD. Antes lo
     llevaban aquí las tres GND; ahora está en el núcleo (spsHpSal) y lo pone
     el procesador detrás de SpsPista, así que las máquinas NO lo aplican.
     Ojo: GND-IM es continua pura y depende de él para no mandar escalones de
     continua; sin el procesador (o con sinHp) sale un pulso de continua.
   · Arriba de unos −25 dBFS el oráculo comprime su salida (más cuanto más
     agudo). NO es de la máquina ni de la pista y no se modela: las
     referencias a nivel pleno pierden hasta 6 dB en la cola con PTCH alto.
   ========================================================================== */

/* El suavizado de salida medido (suma 1). */
const SPS_GND_H0 = 0.75923, SPS_GND_H1 = 0.20736, SPS_GND_H2 = 0.03245, SPS_GND_H3 = 0.00096;

/* Altura de GND-SN: 43,066 Hz (= 44100/1024) por 2^(PTCH/16), media octava cada
   8 pasos, exacta en las octavas (PTCH 64 = 44100/64 = 689,06 Hz). Dentro de
   cada octava la MD se desvía unos céntimos hacia arriba siempre igual (medido
   con los 128 valores): esa corrección va en la tabla. */
const SPS_GND_CENT = [0, 0.27, 0.5, 0.56, 1.06, 1.14, 1.99, 2.16, 2.2, 2.53, 3.05, 3.01, 3.38, 3.94, 4.09, 4.28];
const SPS_GND_HZ = new Float64Array(128);
for (let i = 0; i < 128; i++) SPS_GND_HZ[i] = 43.06640625 * Math.pow(2, i / 16 + SPS_GND_CENT[i & 15] / 1200);

/* Altura con mando fraccionario (automatización): interpola en la tabla. */
function spsGndHz(x) {
  if (x <= 0) return SPS_GND_HZ[0];
  if (x >= 127) return SPS_GND_HZ[127];
  const i = x | 0, fr = x - i;
  return SPS_GND_HZ[i] * Math.pow(SPS_GND_HZ[i + 1] / SPS_GND_HZ[i], fr);
}

/* Caída (DEC de SN y NS; RDEC con otro origen): exponencial pura, y la
   velocidad en dB/s se multiplica por 4,5 cada 16 pasos:
     DEC:  R = 2^(16,792 − 0,13551·v) dB/s   (−60 dB en 0,2 s a 64, 4,4 s a 96,
           80 s a 127; a 0 cae ~2,6 dB por muestra: un chasquido)
     RDEC: R = 2^(11,80 − 0,13551·v) dB/s   (32 veces más lenta que DEC)
   Devuelve el factor por muestra. */
function spsGndK(v, a0, sr) {
  const R = Math.pow(2, a0 - 0.13551 * v);
  return Math.exp(-R * 0.11512925 / sr);   // ln(10)/20 = 0,11513
}

/* Niveles (escala de máquina: el oráculo dividido por K0 = (100/127)²·cos(π/4)). */
const SPS_GND_ASN = 0.2418, SPS_GND_ANS = 0.934, SPS_GND_AIM = 0.941;

/* La voz pasa de máquina en máquina: si lo último que sonó en ella no fue esta
   misma máquina, su estado (FIR, filtros) es basura de otra y se pone a cero.
   Si sí lo fue, se conserva para que el redisparo encadene sin escalón.
   La marca vive en v.f[63]. */
function spsGndMarca(v, m, a, b) {
  if (v.f[63] !== m) { v.f.fill(0, a, b); v.f[63] = m; }
}

/* Callarse: cuando la fuente ya no da nada y la salida (sólo queda la cola de
   3 muestras del suavizado) ha bajado de −110 dB en 2 bloques seguidos. La
   cola del paso alto de salida la lleva el procesador. Estado: v.f[21]. */
function spsGndCallar(v, fuenteMuerta, pico, mira = true) {
  const f = v.f;
  /* Sólo en `mira` (30-nov-2026, ver API.md): el pico se acumula en v.f[60]
     hasta ahí, y «2 bloques» son 2 celdas de 128 con cualquier tamaño de
     bloque. Contado por tramo, con bloques pequeños callaba antes y el
     redisparo encontraba la voz con el FIR a cero. */
  if (f[60] > pico) pico = f[60];
  if (!mira) { f[60] = pico; return; }
  f[60] = 0;
  if (fuenteMuerta && pico < 3e-6) {
    if (++f[21] > 1) { v.vivo = false; f[63] = 0; }
  } else f[21] = 0;
}

/* ---------------------------------------------------------------- GND-SN
   Seno puro que empieza en fase 0 (sube), con caída exponencial y un barrido
   de altura que se SUMA en Hz: f = f0 + Δ·e(t), Δ = 44100·(RAMP/128)² Hz al
   disparar (RAMP 64 = +11 kHz; por encima de 64 el barrido pasa de Nyquist y
   la MD lo dobla: aquí también, el acumulador de fase da la vuelta igual).
   En marcha: PTCH, DEC y RDEC responden al momento; RAMP sólo al disparar.
   v.f: 0 fase · 1 env · 2 env barrido · 3 Δ Hz · 4 kDEC · 5 kRDEC
        6 P2 visto · 7 P4 visto · 8..10 FIR · 21 silencio */
SPS_DSP['GND-SN'] = {
  disparar(v, p, sr) {
    const f = v.f;
    spsGndMarca(v, 1001.5, 8, 22);
    f[0] = 0; f[1] = 1; f[2] = 1; f[21] = 0;
    const r = p[2] / 128;
    f[3] = 44100 * r * r;
    f[4] = spsGndK(p[1], 16.792, sr); f[6] = p[1];
    f[5] = spsGndK(p[3], 11.80, sr); f[7] = p[3];
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const f = v.f;
    if (p[1] !== f[6]) { f[4] = spsGndK(p[1], 16.792, sr); f[6] = p[1]; }
    if (p[3] !== f[7]) { f[5] = spsGndK(p[3], 11.80, sr); f[7] = p[3]; }
    const f0 = spsGndHz(p[0]), dr = f[3], kd = f[4], kr = f[5], isr = 1 / sr;
    let ph = f[0], env = f[1], re = f[2], pico = 0;
    // el FIR en variables locales (leer/escribir v.f por muestra costaba la
    // mitad del tiempo)
    let q1 = f[8], q2 = f[9], q3 = f[10];
    for (let i = a; i < b; i++) {
      const s0 = fmdSin(ph) * env * SPS_GND_ASN;
      ph += (f0 + dr * re) * isr;
      env *= kd; re *= kr;
      const x = SPS_GND_H0 * s0 + SPS_GND_H1 * q1 + SPS_GND_H2 * q2 + SPS_GND_H3 * q3;
      q3 = q2; q2 = q1; q1 = s0;
      out[i] = x;
      const ax = x < 0 ? -x : x; if (ax > pico) pico = ax;
    }
    f[8] = q1; f[9] = q2; f[10] = q3;
    f[0] = ph - Math.floor(ph); f[1] = env; f[2] = re;
    spsGndCallar(v, env < 1e-5, pico, mira);
  }
};

/* ---------------------------------------------------------------- GND-NS
   Ruido blanco con caída exponencial (la misma ley que GND-SN). El ruido de la
   MD sale de un generador tipo Fibonacci que arranca en un valor diminuto y
   crece ×1,618 por muestra (~32 muestras, 0,7 ms, hasta ruido pleno): por eso
   GND-NS con DEC 0 es silencio (−85 dB) y no un chasquido. Lo imitamos con una
   rampa de entrada igual sobre v.rnd(). DEC responde en marcha.
   v.f: 0 env · 1 rampa de arranque · 2 kDEC · 3 P1 visto
        8..10 FIR · 21 silencio */
SPS_DSP['GND-NS'] = {
  disparar(v, p, sr) {
    const f = v.f;
    spsGndMarca(v, 1002.5, 8, 22);
    f[0] = 1; f[1] = 2e-7; f[21] = 0;
    f[2] = spsGndK(p[0], 16.792, sr); f[3] = p[0];
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const f = v.f;
    if (p[0] !== f[3]) { f[2] = spsGndK(p[0], 16.792, sr); f[3] = p[0]; }
    const kd = f[2];
    let env = f[0], g = f[1], pico = 0;
    let q1 = f[8], q2 = f[9], q3 = f[10];
    for (let i = a; i < b; i++) {
      const s0 = v.rnd() * env * g * SPS_GND_ANS;
      env *= kd;
      if (g < 1) { g *= 1.618; if (g > 1) g = 1; }
      const x = SPS_GND_H0 * s0 + SPS_GND_H1 * q1 + SPS_GND_H2 * q2 + SPS_GND_H3 * q3;
      q3 = q2; q2 = q1; q1 = s0;
      out[i] = x;
      const ax = x < 0 ? -x : x; if (ax > pico) pico = ax;
    }
    f[8] = q1; f[9] = q2; f[10] = q3;
    f[0] = env; f[1] = g;
    spsGndCallar(v, env < 1e-5, pico, mira);
  }
};

/* ---------------------------------------------------------------- GND-IM
   Dos tramos de continua seguidos: UVAL durante UP, luego DVAL durante DOWN
   (los dos POSITIVOS; DOWN no invierte), y silencio. Nivel = (VAL/127)².
   Duración (muestras a 44,1 kHz) = v si v ≤ 64; 64 + (v−64)² si no
   (UP 96 = 1088, UP 127 = 4033 = 91 ms). UP 0 y DOWN 0 = nada.
   Lo que se oye es ese pulso a través del paso alto de salida (lo pone el
   procesador): un golpe seco y un rebote grave que tarda ~0,3 s en morir. Duraciones al disparar; niveles
   en marcha.
   v.f: 0 muestra · 1 fin tramo 1 · 2 fin tramo 2 · 8..10 FIR · 21 silencio */
function spsGndLargo(x) { return x <= 64 ? x : 64 + (x - 64) * (x - 64); }
SPS_DSP['GND-IM'] = {
  disparar(v, p, sr) {
    const f = v.f, esc = sr / 44100;
    spsGndMarca(v, 1003.5, 8, 22);
    f[0] = 0; f[21] = 0;
    f[1] = Math.round(spsGndLargo(p[0]) * esc);
    f[2] = f[1] + Math.round(spsGndLargo(p[2]) * esc);
    v.vivo = true;
  },
  bloque(v, p, out, a, b, sr, mira = true) {
    const f = v.f;
    const k1 = p[1] / 127, k2 = p[3] / 127;
    const l1 = k1 * k1 * SPS_GND_AIM, l2 = k2 * k2 * SPS_GND_AIM;
    const e1 = f[1], e2 = f[2];
    let n = f[0], pico = 0;
    let q1 = f[8], q2 = f[9], q3 = f[10];
    for (let i = a; i < b; i++) {
      const s0 = n < e1 ? l1 : (n < e2 ? l2 : 0);
      n++;
      const x = SPS_GND_H0 * s0 + SPS_GND_H1 * q1 + SPS_GND_H2 * q2 + SPS_GND_H3 * q3;
      q3 = q2; q2 = q1; q1 = s0;
      out[i] = x;
      const ax = x < 0 ? -x : x; if (ax > pico) pico = ax;
    }
    f[8] = q1; f[9] = q2; f[10] = q3;
    f[0] = n;
    spsGndCallar(v, n > e2 + 4, pico, mira);
  }
};
/* ---- SPSDrums · maq_rom.js ---- */
