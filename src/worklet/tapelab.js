/* ============================ TAPELAB ============================
   Una máquina de cinta a partir de CHOW Tape, de Jatin Chowdhury. Lo pidió
   Lord Labsubs el 25-sep-2026, con el repositorio AnalogTapeModel.

   ESCRITO DESDE EL ARTÍCULO, NO DESDE EL CÓDIGO. El plugin es GPL-3.0, y
   copiar su C++ aquí dentro obligaría a publicar DAWning entero con esa
   licencia; se decidió como con Revival y RSAlgorithmicVerb: el repositorio
   es el mapa y lo que se implementa es lo PUBLICADO —J. Chowdhury, «Real-time
   Physical Modelling for Analog Tape Machines», DAFx-19—, que a su vez se
   apoya en Jiles y Atherton (histéresis, 1984-86), Holters y Zölzer (su
   discretización, DAFx-16) y Bertram (pérdidas de reproducción). Lo que el
   artículo no cuenta —la compresión, la degradación, el chew, el tono, la
   forma exacta del wow y el flutter— sale del COMPORTAMIENTO que describe el
   manual del plugin, con un diseño propio que se dice donde toca.

   LA CADENA, en el orden del manual: entrada → tono (pre-énfasis) →
   compresión → histéresis a ×4 → tono (des-énfasis) → chew → degradación →
   wow y flutter → pérdidas → salida → mezcla con el seco.

   LA HISTÉRESIS es la ecuación de Jiles-Atherton en función del tiempo
   (ec. 16 del artículo), resuelta con Runge-Kutta de orden 4 (ec. 19), la
   derivada del campo por la regla del trapecio (ec. 18) y los valores de
   medio paso interpolados, como allí. En unidades NORMALIZADAS —saturación 1
   a mandos neutros, no los 3,5e5 A/m de la cinta de óxido—, porque lo que se
   toca son tres mandos y no cinco constantes de un material:
     · Drive — la ganancia de pequeña señal del lazo, de ×0,25 a ×4, que
       sale de la forma de la anhisterética (`a`): más drive, más curva;
     · Saturación — dónde satura (`Ms`), más bajo cuanto más alta;
     · Bias — lo que hace la corriente de bias en una máquina: ESTRECHAR el
       lazo y linealizarlo. Aquí no se suma una portadora de 55 kHz, que
       pediría ×16 como en el artículo, sino que el mando mueve lo que la
       portadora consigue: el ancho del lazo (`k`) y la parte reversible
       (`c`). A poco bias el lazo se abre y sale la ZONA MUERTA en el paso por
       cero, que es lo que el artículo describe al bajar el bias.
   A ×4 con el sobremuestreador de la casa: el trapecio no aguanta la
   frecuencia de Nyquist (lo dice el artículo) y la curva genera armónicos.

   LAS PÉRDIDAS son la ecuación 12 del artículo tal cual —espaciado,
   grosor y entrehierro, las tres con el número de onda k = 2πf/v— hechas FIR
   de fase lineal por muestreo en frecuencia, como allí, y recalculadas sólo
   cuando se mueve un mando. Más dos cosas nuestras, dichas: el «head bump»,
   que el artículo cita sin fórmula, como un realce de +3 dB en v/5 mm; y el
   azimut, un retardo entre los dos canales de W·tan(θ)/v.

   LATENCIA FIJA: el sobremuestreador, medio FIR y los 5 ms de centro de la
   línea del wow. Siempre, aunque la sección esté quieta, para que el PDC no
   cambie al mover un mando; el seco va por una línea igual.
   ========================================================================== */
const TPL_FIR = 65, TPL_FIRM = 32, TPL_WOWC = 0.005;
const TPL_DEF = {
  inG: 0, outG: 0, mix: 100, drive: 50, sat: 50, bias: 50,
  bass: 0, treble: 0, tfreq: 500, camt: 0, catk: 5, crel: 100,
  lOn: 1, speed: 15, spacing: 0.5, thick: 5, gap: 2, azim: 0,
  fdep: 0, frate: 5, wdep: 0, wrate: 0.5, wvar: 0, wdrift: 0,
  ddep: 0, damt: 0, dvar: 0, denv: 0, cdep: 0, cfreq: 50, cvar: 0
};
/* La función de Langevin y su derivada. Cerca de cero, sus series: la resta
   coth(x) − 1/x se come los decimales y el artículo ya avisa. Por encima, la
   exacta; con ×4 y estéreo son millón y medio de tangentes por segundo, y
   medido cabe. */
function tplL(x) {
  const ax = x < 0 ? -x : x;
  if (ax < 0.5) { const x2 = x * x; return x * (1 / 3 - x2 * (1 / 45 - x2 * (2 / 945))); }
  if (ax > 20) return (x > 0 ? 1 : -1) - 1 / x;
  return 1 / Math.tanh(x) - 1 / x;
}
function tplLd(x) {
  const ax = x < 0 ? -x : x;
  if (ax < 0.5) { const x2 = x * x; return 1 / 3 - x2 * (1 / 15 - x2 * (2 / 189)); }
  if (ax > 20) return 1 / (x * x);
  const ct = 1 / Math.tanh(x);
  return 1 / (x * x) - ct * ct + 1;
}
/* dM/dt de Jiles-Atherton (ec. 16 del artículo). `j` lleva las constantes. */
function tplDm(j, M, H, Hd) {
  const Q = (H + j.al * M) / j.a;
  const Man = j.Ms * tplL(Q), Lp = tplLd(Q);
  const dM = Man - M;
  const dS = Hd >= 0 ? 1 : -1;
  const dMm = (dS > 0 ? dM > 0 : dM < 0) ? 1 : 0;
  let den1 = (1 - j.c) * dS * j.k - j.al * dM;
  if (den1 > -1e-9 && den1 < 1e-9) den1 = den1 < 0 ? -1e-9 : 1e-9;
  const num = (1 - j.c) * dMm * dM / den1 * Hd + j.c * (j.Ms / j.a) * Hd * Lp;
  return num / (1 - j.c * j.al * (j.Ms / j.a) * Lp);
}
/* Un canal de histéresis: M, el campo y su derivada de la muestra anterior. */
class TplHist {
  constructor() { this.M = 0; this.H = 0; this.Hd = 0; }
  limpiar() { this.M = 0; this.H = 0; this.Hd = 0; }
  paso(j, H, T) {
    const H0 = this.H, Hd0 = this.Hd;
    const Hd = 2 * (H - H0) / T - Hd0;                 // el trapecio (ec. 18)
    const Hm = 0.5 * (H0 + H), Hdm = 0.5 * (Hd0 + Hd);  // medio paso, interpolado
    const M0 = this.M;
    const k1 = T * tplDm(j, M0, H0, Hd0);
    const k2 = T * tplDm(j, M0 + k1 / 2, Hm, Hdm);
    const k3 = T * tplDm(j, M0 + k2 / 2, Hm, Hdm);
    const k4 = T * tplDm(j, M0 + k3, H, Hd);
    let M = M0 + k1 / 6 + k2 / 3 + k3 / 3 + k4 / 6;
    /* La red: una trampa numérica no puede dejar la cinta muda para siempre. */
    if (!(M === M) || M > 4 * j.Ms || M < -4 * j.Ms) { M = 0; this.Hd = 0; } else this.Hd = Hd;
    this.M = M; this.H = H;
    return M;
  }
}
/* Una etapa de primer orden, por la transformada bilineal con el corte
   prewarpeado. Los estantes se guardan como (b0, b1, a1) y el INVERSO es el
   mismo par con ceros y polos cambiados: así el des-énfasis deshace el
   pre-énfasis exacto, que es lo que pide un par de filtros de énfasis. */
function tplEstante(fc, sr, g, alto) {
  const K = Math.tan(Math.PI * Math.min(0.45, fc / sr));
  /* bajo: H(s) = (s + wc·g)/(s + wc) · alto: H(s) = (s·g + wc)/(s + wc),
     con s = (1 − z⁻¹)/(1 + z⁻¹)·(1/K)·wc normalizado a wc = 1 */
  let nb0, nb1, na0, na1;
  if (!alto) { nb0 = 1 + K * g; nb1 = -1 + K * g; }
  else { nb0 = g + K; nb1 = -g + K; }
  na0 = 1 + K; na1 = -1 + K;
  return [nb0 / na0, nb1 / na0, na1 / na0, na0 / nb0, na1 / nb0, nb1 / nb0];
}
class TplPrimer {
  constructor() { this.x = 0; this.y = 0; }
  limpiar() { this.x = 0; this.y = 0; }
  paso(b0, b1, a1, x) { const y = b0 * x + b1 * this.x - a1 * this.y; this.x = x; this.y = y; return y; }
}
/* Un pico de segundo orden (RBJ), para el head bump. */
class TplPico {
  constructor() { this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
  limpiar() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  paso(c, x) {
    const y = c[0] * x + c[1] * this.x1 + c[2] * this.x2 - c[3] * this.y1 - c[4] * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y;
  }
}
function tplPicoCoefs(f, sr, db, q) {
  const A = Math.pow(10, db / 40), w = 2 * Math.PI * Math.min(0.45, f / sr), al = Math.sin(w) / (2 * q);
  const a0 = 1 + al / A;
  return [(1 + al * A) / a0, -2 * Math.cos(w) / a0, (1 - al * A) / a0, -2 * Math.cos(w) / a0, (1 - al / A) / a0];
}
/* Un generador de números con semilla: el chew y la degradación sortean
   igual en cada pasada y en cada exportación. */
function tplAzar(s) { s = (s * 1664525 + 1013904223) >>> 0; return s; }

/* ---- TapeLab en WebAssembly (rendimiento B3, 10-dic-2026) ----
   `_fuentes/tpl-wasm` (Rust): el Sobre(4), la histéresis y el des-énfasis,
   las mismas cuentas en el mismo orden (`tanh` el de Math). Una instancia
   por procesador; sin WebAssembly, o con `globalThis.DAWNING_TPL_JS`, null:
   el JavaScript. Rehacer el base64: `_fuentes/tpl-wasm/hacer.sh poner`. */
