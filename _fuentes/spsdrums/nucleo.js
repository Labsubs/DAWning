/* ============================================================================
   SPSDRUMS · núcleo compartido por las máquinas (se pega TAL CUAL en el worklet
   de DAWning, detrás de FMDrums: `fmdSin` ya existe allí).
   Contrato de una máquina (ver API.md):
     SPS_DSP['TRX-BD'] = {
       disparar(v, p, sr)            // golpe nuevo: v = SpsVoz, p = Float64Array(8) en 0..127
       bloque(v, p, out, a, b, sr)   // ESCRIBE out[a..b) (=, no +=); v.vivo = false al callar
     }
   La salida está en la escala de la MÁQUINA: antes de velocidad, VOL, LEVEL y
   panorama, que pone la sección de pista.
   ========================================================================== */
const SPS_DSP = {};

class SpsVoz {
  constructor(i) {
    this.vivo = false;
    this.maq = '';
    // estado de uso libre para las máquinas: 64 dobles, ya reservados
    this.f = new Float64Array(64);
    // una semilla por voz, como FMDrums
    this.seed = (0x9E3779B1 ^ ((i + 1) * 2654435761)) >>> 0;
  }
  /* ruido blanco determinista, de −1 a 1 */
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
}

/* Coeficiente de un polo para que algo caiga a 1/1000 (−60 dB) en `t` segundos. */
function spsK60(t, sr) { return Math.exp(-6.907755 / (Math.max(1e-5, t) * sr)); }
/* Coeficiente de suavizado de un polo con constante de tiempo `tau` segundos. */
function spsKtau(tau, sr) { return 1 - Math.exp(-1 / (Math.max(1e-6, tau) * sr)); }

/* EL PASO ALTO DE SALIDA de la Machinedrum, medido por la familia GND sobre
   tres pulsos de GND-IM y confirmado por las E12 (sin él, la fase de los
   graves del BD no cuadra): dos biquads (6,88 Hz Q 0,753 y 8,82 Hz Q 0,458,
   bilineal con prewarp) y un polo de 5,75 Hz. Va DESPUÉS de la pista, en el
   procesador, por voz; no en las máquinas. Los coeficientes son de todos y se
   calculan una vez por frecuencia de muestreo; el estado —diez dobles— es de
   cada voz. */
const SPS_HP_SAL = { sr: 0, c: new Float64Array(8) };
function spsHpSalSec(c, o, fc, q, sr) {
  const w = Math.tan(Math.PI * fc / sr), k = w * w, r = w / q, a0 = 1 + r + k;
  c[o] = 1 / a0; c[o + 1] = 2 * (k - 1) / a0; c[o + 2] = (1 - r + k) / a0;
}
function spsHpSalPrep(sr) {
  const c = SPS_HP_SAL.c;
  if (SPS_HP_SAL.sr !== sr) {
    spsHpSalSec(c, 0, 6.8798, 0.7526, sr);
    spsHpSalSec(c, 3, 8.8195, 0.4584, sr);
    const e = Math.exp(-2 * Math.PI * 5.7517 / sr);
    c[6] = (1 + e) / 2; c[7] = e;
    SPS_HP_SAL.sr = sr;
  }
  return c;
}
/* Una muestra por el paso alto; estado en f[k..k+9]. */
function spsHpSal(f, k, c, x) {
  const y = c[0] * (x - 2 * f[k] + f[k + 1]) - c[1] * f[k + 2] - c[2] * f[k + 3];
  f[k + 1] = f[k]; f[k] = x; f[k + 3] = f[k + 2]; f[k + 2] = y;
  const w = c[3] * (y - 2 * f[k + 4] + f[k + 5]) - c[4] * f[k + 6] - c[5] * f[k + 7];
  f[k + 5] = f[k + 4]; f[k + 4] = y; f[k + 7] = f[k + 6]; f[k + 6] = w;
  const z = c[6] * (w - f[k + 8]) + c[7] * f[k + 9];
  f[k + 8] = w; f[k + 9] = z;
  return z;
}
/* Una envolvente que cae multiplicando por k se queda pegada en el menor
   subnormal y no llega nunca a cero, y en x86 cada operación con subnormales
   cuesta decenas de veces más (medido por TRX-A: de ×1300 a ×430 tiempo real
   en un seno solo). Lo que baje de 1e-25 se pone a cero, una vez por bloque. */
function spsFz(x) { return (x < 1e-25 && x > -1e-25) ? 0 : x; }
