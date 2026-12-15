/* ============================================================================
   RAIDS · dos osciladores con emulación de Braids
   Modelos reescritos a partir del comportamiento del original de Mutable
   Instruments (Emilie Gillet, licencia MIT). No es un port del código en C++:
   es una reimplementación en JavaScript con antialiasing polyBLEP.
   La tabla de intervalos de los modos de acorde sí es la del original.
   ========================================================================== */
/* Los NOMBRES de los modelos viven en el panel (RAIDS_MODELS): el hilo de
   audio sólo conoce el índice, que es lo que guardan los proyectos. */
/* Duración en pulsos de cada división rítmica del LFO */
const RD_DIV = [16, 8, 4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];

/* Tabla de intervalos de Braids (macro_oscillator.cc), en semitonos.
   Los valores con decimales son el desafinado fino en torno a unísono,
   quinta y octava; el resto son intervalos cromáticos de -24 a +24. */
const RD_INT = (() => {
  const S = [];
  const push = (...v) => v.forEach(x => S.push(x));
  push(-24, -24, -24 + 4 / 128);
  push(-23, -22, -21, -20, -19, -18);
  push(-17 - 4 / 128, -17);
  push(-16, -15, -14, -13);
  push(-12 - 4 / 128, -12);
  push(-11, -10, -9, -8);
  push(-7 - 4 / 128, -7);
  push(-6, -5, -4, -3, -2, -1);
  push(-24 / 128, -8 / 128, -4 / 128, 0, 4 / 128, 8 / 128, 24 / 128);
  push(1, 2, 3, 4, 5, 6);
  push(7, 7 + 4 / 128);
  push(8, 9, 10, 11);
  push(12, 12 + 4 / 128);
  push(13, 14, 15, 16);
  push(17, 17 + 4 / 128);
  push(18, 19, 20, 21, 22, 23);
  push(24 - 4 / 128, 24, 24);
  return S;
})();
function rdInterval(k) {                       // k en 0..1, igual que el original
  const p = Math.max(0, Math.min(32767, Math.round(k * 32767)));
  const i1 = p >> 9, i2 = ((p >> 8) + 1) >> 1;
  const x = (p & 255) / 256;
  const a = RD_INT[Math.min(64, i1)], b = RD_INT[Math.min(64, i2)];
  return a + (b - a) * x;
}

/* --- primitivas con antialiasing --- */
function rdBlep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
const rdSaw = (p, dt) => 2 * p - 1 - rdBlep(p, dt);
function rdSq(p, dt, pw) {
  let s = p < pw ? 1 : -1;
  s += rdBlep(p, dt);
  s -= rdBlep((p - pw + 1) % 1, dt);
  return s;
}
const rdTri = p => 1 - 4 * Math.abs(((p + 0.75) % 1) - 0.5);
const rdSin = p => Math.sin(p * 6.283185307179586);

/* ============================================================================
   WTBL · las ondas del Braids, no una imitación
   `waves.bin` del repositorio de Mutable Instruments (braids/data/waves.bin,
   licencia MIT, Émilie Gillet): 256 ondas de un ciclo, 128 muestras de 8 bits
   más una de guarda que repite la primera —comprobado: las 256 la repiten—.
   El byte 128 es el cero, así que la muestra es (b − 128) / 128; medido contra
   la otra lectura posible, complemento a dos, que deja 8,3 de continua media
   en vez de 0,05.
   Van incrustadas en base64url —sin «+», «/» ni «=»— porque el worklet también
   se carga por data: URL cuando el origen es opaco, y esos tres caracteres se
   escaparían a tres bytes cada uno.
   ========================================================================== */
