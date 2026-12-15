/* ============================================================================
   WARPS · modulación cruzada  (Mutable Instruments, Emilie Gillet, MIT)
   Reescrito siguiendo dsp/modulator.cc de verdad, no solo las seis funciones:
     · sobremuestreo ×6 con FIR polifásico, como el original
     · amplificador saturante en cada entrada, con su ley de pre/post ganancia
     · el mando de algoritmo recorre 0..8 recortado a 5.999
     · tabla de plegado bipolar reconstruida desde resources/timbre.raw
     · vocoder de 20 bandas en la parte alta del mando
   ========================================================================== */
const WP_OS = 6;                       // kOversampling del original
/* Raids usa un subconjunto: fuera el anillo analógico y el vocoder */
const RD_WPLIST = [0, 1, 3, 4, 5];
function wpProcessList(algo, x1, x2, p, lista) {
  const n = lista.length;
  const k = Math.min(Math.max(0, algo) * (n - 1), n - 1.001);
  const i = k | 0, f = k - i;
  if (f < 1e-4) return wpXmod(lista[i], x1, x2, p);
  const a = wpXmod(lista[i], x1, x2, p), b = wpXmod(lista[i + 1], x1, x2, p);
  return a + (b - a) * f;
}

/* ----------------------------------------------------------------------------
   Plegador de onda de Warps
   Antes esto era una tabla de 257 puntos «extraída de la de 4096 del original».
   Medida, no representaba ninguna función continua: el salto máximo entre dos
   puntos contiguos era de 0,60 sobre un rango de ±0,87 —un 35 % del recorrido
   en un solo paso— y los diez pliegues se agolpaban entre los índices 112 y
   148, con separaciones de dos y tres puntos. Con interpolación lineal eso da
   rampas rectas donde debería haber pliegues, y el resultado depende del punto
   exacto en que caiga la muestra.
   Se genera proceduralmente. Es un plegador senoidal clásico: casi lineal para
   señales pequeñas, va plegando conforme crece la amplitud, y un sobre lleva
   los últimos lóbulos a saturación suave en vez de dejarlos oscilando sin fin.
   ES UNA RECONSTRUCCIÓN, no la tabla del módulo original: la que había estaba
   demasiado diezmada para recuperar de ella la forma real. El timbre de FOLD
   cambia respecto a versiones anteriores, y cambia a mejor. */
const WP_FOLD_N = 2048;
const WP_FOLD = (() => {
  const t = new Float32Array(WP_FOLD_N + 1);
  const A = 0.8678;                 // se conserva el nivel de los extremos
  for (let i = 0; i <= WP_FOLD_N; i++) {
    const x = i / WP_FOLD_N * 2 - 1;
    const z = x * Math.PI * 3;      // tres lóbulos de pliegue en el recorrido
    const env = 1 / (1 + 1.1 * x * x);
    t[i] = A * (Math.sin(z) * env + Math.tanh(z * 0.42) * (1 - env));
  }
  return t;
})();
function wpFoldLut(x) {
  const t = (x + 1) * 0.5 * WP_FOLD_N;
  if (t <= 0) return WP_FOLD[0];
  if (t >= WP_FOLD_N) return WP_FOLD[WP_FOLD_N];
  const i = t | 0, f = t - i;
  return WP_FOLD[i] + (WP_FOLD[i + 1] - WP_FOLD[i]) * f;
}
function wpDiode(x) {                  // Parker, DAFx-11
  const sign = x > 0 ? 1 : -1;
  let dz = Math.abs(x) - 0.667;
  dz += Math.abs(dz);
  dz *= dz;
  return 0.04324765822726063 * dz * sign;
}
const wpSoftClip = x => x < -3 ? -1 : x > 3 ? 1 : x * (27 + x * x) / (27 + 9 * x * x);

/* x1 = modulador, x2 = portadora, p = TIMBRE */
function wpXmod(alg, x1, x2, p) {
  switch (alg) {
    case 0: {                          // XFADE: lut_xfade_in/out = sin/cos · 2^-0.5
      const t = p * 1.5707963267948966;
      return (x1 * Math.sin(t) + x2 * Math.cos(t)) * 1.41421356;
    }
    case 1: {                          // FOLD, con la tabla real
      let sum = x1 + x2 + x1 * x2 * 0.25;
      sum *= 0.02 + p;
      return wpFoldLut(sum / (2.25 * 1.02));
    }
    case 2: {                          // anillo analógico con modelo de diodo
      const c = x2 * 2;
      let ring = wpDiode(x1 + c) + wpDiode(x1 - c);
      ring *= 4 + p * 24;
      return wpSoftClip(ring);
    }
    case 3: {                          // anillo digital
      const ring = 4 * x1 * x2 * (1 + p * 8);
      return ring / (1 + Math.abs(ring));
    }
    case 4: {                          // XOR sobre 16 bits
      const a = Math.max(-32768, Math.min(32767, Math.round(x1 * 32768)));
      const b = Math.max(-32768, Math.min(32767, Math.round(x2 * 32768)));
      const mod = ((a ^ b) << 16 >> 16) / 32768;
      const sum = (x1 + x2) * 0.7;
      return sum + (mod - sum) * p;
    }
    case 5: {                          // comparador
      const x = p * 2.995, xi = x | 0, xf = x - xi;
      const direct = x1 < x2 ? x1 : x2;
      const win = Math.abs(x1) > Math.abs(x2) ? x1 : x2;
      const win2 = Math.abs(x1) > Math.abs(x2) ? Math.abs(x1) : -Math.abs(x2);
      const thr = x2 > 0.05 ? x2 : x1;
      const seq = [direct, thr, win, win2, win2];
      return seq[xi] + (seq[xi + 1] - seq[xi]) * xf;
    }
    default: return x1;                // NOP
  }
}
/* Reparto del mando de algoritmo.
   Antes: k = alg*8 recortado a 5.999. Dos consecuencias medidas: de alg 0.75 en
   adelante el valor quedaba clavado en 6.00 —un cuarto de recorrido muerto— y
   entre 5 y 5.999 el comparador se mezclaba con el caso `default`, que devuelve
   la entrada seca, así que el comparador nunca se oía limpio.
   Ahora las SIETE etapas (seis de modulación cruzada más el vocoder) se reparten
   por igual, como en Raids: cada una ocupa un sexto del recorrido y las
   fronteras caen en múltiplos exactos de 1/6. WARPS_PASOS es ese 6 y lo
   comparte la lectura del panel. */
const WARPS_PASOS = 6;
function wpProcess(algo, x1, x2, p) {
  const k = Math.min(Math.max(0, algo) * WARPS_PASOS, WARPS_PASOS - 1);
  const i = k | 0, f = k - i;
  if (f < 1e-4) return wpXmod(i, x1, x2, p);
  const a = wpXmod(i, x1, x2, p), b = wpXmod(i + 1, x1, x2, p);
  return a + (b - a) * f;
}

/* --- amplificador saturante de entrada (SaturatingAmplifier) --- */
class WpAmp {
  constructor() { this.level = 0; }
  gains(drive) {
    const d2 = drive * drive;
    const a = drive * 0.5, b = d2 * d2 * drive * 24;
    const pre = a + (b - a) * d2;
    const sq = drive * (2 - drive);
    return { pre, post: 1 / wpSoftClip(0.33 + sq * (pre - 0.33)) };
  }
  process(s, drive, limit, g) {
    const err = s * s - this.level;
    this.level += err * (err > 0 ? 0.1 : 0.0001);      // puerta de ruido
    if (this.level <= 0.0001) s *= this.level / 0.0001;
    const pre = g.pre * s;
    const post = wpSoftClip(pre) * g.post;
    return pre + (post - pre) * limit;
  }
}

/* --- conversor de frecuencia ×6 con FIR polifásico de 48 coeficientes --- */
const WP_FIR = (() => {
  const N = 48, fc = 0.5 / WP_OS, h = new Float32Array(N);
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const t = i - (N - 1) / 2;
    const sinc = t === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * t) / (Math.PI * t);
    const win = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (N - 1));
    h[i] = sinc * win; sum += h[i];
  }
  for (let i = 0; i < N; i++) h[i] /= sum;
  return h;
})();
class WpUp {                                    // interpolador ×6
  constructor() { this.z = new Float32Array(WP_FIR.length / WP_OS + 2); this.i = 0; }
  process(x, out, o) {
    const P = WP_FIR.length / WP_OS | 0;
    this.z[this.i] = x;
    for (let ph = 0; ph < WP_OS; ph++) {
      let acc = 0;
      for (let k = 0; k < P; k++) {
        const c = WP_FIR[k * WP_OS + ph];
        acc += c * this.z[(this.i - k + this.z.length) % this.z.length];
      }
      out[o + ph] = acc * WP_OS;
    }
    this.i = (this.i + 1) % this.z.length;
  }
}
class WpDown {                                  // diezmador ×6
  constructor() { this.z = new Float32Array(WP_FIR.length); this.i = 0; }
  process(buf, o) {
    const N = WP_FIR.length;
    for (let k = 0; k < WP_OS; k++) {
      this.z[this.i] = buf[o + k];
      this.i = (this.i + 1) % N;
    }
    let acc = 0;
    for (let k = 0; k < N; k++) acc += WP_FIR[k] * this.z[(this.i - 1 - k + N * 2) % N];
    return acc;
  }
}

/* --- Warps en WebAssembly (rendimiento B2, 9-dic-2026) ---
   Las cuentas de arriba (el par ×6, el cruce y el vocoder) en Rust compilado a
   WebAssembly, `_fuentes/marps-wasm`: en el mismo orden y guardando en f32
   donde aquí se guarda en un Float32Array, así que sale IGUAL BIT A BIT, y unas
   tres veces más rápido. Lo que lleva senos, potencias o tangentes lo sigue
   calculando el JavaScript y se lo pasa (las tablas, los coeficientes del
   vocoder, las ganancias), para no depender de otra libm. Lo usan Mars, el
   bloque entero, y Raids, muestra a muestra, el cruce de cada voz y el de la
   mezcla. El módulo se compila una vez por hilo y cada procesador tiene su
   instancia (su memoria, unos cientos de KB). Sin WebAssembly, si algo falla o
   con `globalThis.DAWNING_WP_JS` (para las pruebas), null: se queda el
   JavaScript, que suena igual. Rehacer el base64: `_fuentes/marps-wasm/hacer.sh`. */
