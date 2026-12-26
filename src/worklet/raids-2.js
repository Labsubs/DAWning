/* atob() no existe en el ámbito de un AudioWorklet, así que el descodificador
   va a mano. Son cuarenta líneas de menos que arrastrar una dependencia.
   Se llamó `rdB64` mientras sólo lo usaban las ondas de Raids; desde que
   PeakDrums descodifica con él el binario de Peaks, el prefijo mentía. */
function b64urlBytes(t) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const T = new Int16Array(256).fill(-1);
  for (let i = 0; i < 64; i++) T[A.charCodeAt(i)] = i;
  const out = new Uint8Array((t.length * 3) >> 2);
  let acc = 0, bits = 0, j = 0;
  for (let i = 0; i < t.length; i++) {
    const v = T[t.charCodeAt(i)];
    if (v < 0) continue;
    acc = (acc << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out[j++] = (acc >> bits) & 255; }
  }
  return out;
}
const RD_WT = (() => {                          // 256 ondas de 129 muestras
  const b = b64urlBytes(RD_WT_B64), T = [];
  for (let w = 0; w < 256; w++) {
    const a = new Float32Array(129);
    for (let i = 0; i < 129; i++) a[i] = (b[w * 129 + i] - 128) / 128;
    T.push(a);
  }
  return T;
})();
/* Las veinte tablas de `wavetable_definitions` (digital_oscillator.cc), tal
   cual. `n` son los pasos que recorre TIMBRE y `w` los índices de onda, con
   uno de más al final para que el último paso tenga con quién mezclarse.
   No son veinte tiras de dieciséis: piano y drone 2 tienen ocho pasos y bell
   cuatro, y hay tablas que repiten onda para quedarse quietas un tramo. */
const RD_WTD = [
  { n: 16, w: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,15] },                              // 01 male
  { n: 16, w: [16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,31] },                    // 02 female
  { n: 16, w: [32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,47] },                    // 03 choir
  { n: 16, w: [48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,63] },                    // 04 space voice
  { n: 16, w: [64,65,66,67,68,68,69,70,71,72,73,73,74,75,75,76,76] },                    // 05 tampura
  { n: 16, w: [77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,92] },                    // 06 shamus
  { n: 16, w: [93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,108] },          // 07 swept string
  { n: 16, w: [109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,124] },   // 08 bowed
  { n: 16, w: [125,126,127,128,129,130,131,132,132,132,132,132,132,132,132,132,132] },   // 09 cello
  { n: 16, w: [133,134,135,136,137,138,139,140,141,142,143,144,144,144,145,145,145] },   // 10 vibes
  { n: 16, w: [146,147,148,149,150,151,151,151,152,152,152,152,153,153,153,153,153] },   // 11 slap
  { n:  8, w: [154,154,154,154,154,154,155,156,156] },                                   // 12 piano
  { n: 16, w: [176,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,171] },   // 13 organ
  { n: 16, w: [172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,187] },   // 14 waves
  { n: 16, w: [176,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,202] },   // 15 digital
  { n: 16, w: [203,205,204,205,212,206,207,208,208,209,210,210,211,211,212,212,212] },   // 16 drone 1
  { n:  8, w: [213,213,213,214,215,216,217,218,219] },                                   // 17 drone 2
  { n: 16, w: [220,221,222,223,224,225,226,227,228,229,230,231,232,233,234,235,235] },   // 18 metallic
  { n: 16, w: [236,237,238,239,240,241,242,243,244,245,246,247,248,249,250,251,251] },   // 19 fantasy
  { n:  4, w: [252,253,254,255,254] },                                                   // 20 bell
];
const RD_VOWELS = [                              // formantes: A, E, I, O, U
  [730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010],
  [570, 840, 2410], [300, 870, 2240]
];

/* --- estado por oscilador dentro de una voz --- */
class RdOsc {
  constructor() {
    this.p = 0; this.p2 = 0; this.p3 = 0; this.sub = 0;
    this.z1 = 0; this.z2 = 0; this.z3 = 0; this.z4 = 0;
    // seis fases independientes para las voces desafinadas de SWARM
    this.sw1 = 0; this.sw2 = 0; this.sw3 = 0; this.sd1 = 0; this.sd2 = 0; this.sd3 = 0;
    this.f1 = 0; this.f2 = 0; this.f3 = 0; this.f4 = 0; this.f5 = 0; this.f6 = 0;
    this.prev = 0; this.hold = 0; this.cnt = 0;
    this.ks = null; this.ki = 0; this.kn = 0; this.kfill = 0;
  }
  reset() {
    this.p = this.p2 = this.p3 = 0; this.sub = 0;
    this.z1 = this.z2 = this.z3 = this.z4 = 0;
    this.f1 = this.f2 = this.f3 = this.f4 = this.f5 = this.f6 = 0;
    this.prev = 0; this.kfill = 0; this.ki = 0;
  }
}

/* Un polo pasa-bajo sencillo, usado dentro de varios modelos */
const rdLp = (z, x, c) => z + (x - z) * c;

/* (8-dic-2026, la basura de la fase 6) rdRender es demasiado grande para que
   V8 lo inserte, y cada número que cruzaba la llamada —la frecuencia, el
   timbre, el color y lo que sale— iba al montón: cuatro por muestra y por
   oscilador (Raids con varias voces, 3–15 MB/s). Como `filAnalog`: el
   envoltorio, pequeño, los pasa por RD_ARG. */
const RD_ARG = new Float64Array(6);
function rdRender(o, model, freq, sr, tim, col) {
  RD_ARG[0] = freq; RD_ARG[1] = sr; RD_ARG[2] = tim; RD_ARG[3] = col; RD_ARG[5] = model;
  rdRenderN(o);
  return RD_ARG[4];
}
function rdRenderN(o) {
  const freq = RD_ARG[0], sr = RD_ARG[1], tim = RD_ARG[2], col = RD_ARG[3], model = RD_ARG[5];
  const dt = Math.min(0.45, freq / sr);
  o.p += dt; if (o.p >= 1) o.p -= 1;
  let s = 0;

  switch (model) {
    case 0: {                                   // CSAW: diente con muesca y desplazamiento
      const saw = rdSaw(o.p, dt);
      /* La puerta es un salto duro de +1 a −1: sin corregir mete una escalera de
         armónicos que se pliegan enteros. Es exactamente lo que rdSq ya sabe
         hacer con polyBLEP, así que se reutiliza en vez de comparar a pelo. */
      const pw = 0.02 + tim * 0.96;
      const gate = rdSq(o.p, dt, pw);
      s = saw * 0.5 + gate * 0.5 * col;
      s = Math.max(-1, Math.min(1, s * (1 + col)));
      break;
    }
    case 1: {                                   // MORPH: triangular → diente → cuadrada → pulso
      const k = tim * 3;
      const a = rdTri(o.p), b = rdSaw(o.p, dt);
      const c = rdSq(o.p, dt, 0.5), d = rdSq(o.p, dt, 0.5 - col * 0.45);
      s = k < 1 ? a + (b - a) * k : k < 2 ? b + (c - b) * (k - 1) : c + (d - c) * (k - 2);
      break;
    }
    case 2: {                                   // SAW/SQR con ancho de pulso
      const a = rdSaw(o.p, dt), b = rdSq(o.p, dt, 0.5 - col * 0.48);
      s = a + (b - a) * tim;
      break;
    }
    case 3: {                                   // FOLD: plegador de onda
      const x = (rdTri(o.p) * (1 - col) + rdSin(o.p) * col) * (1 + tim * 7);
      s = Math.sin(x * 1.5707963267948966);
      break;
    }
    case 4: {                                   // BUZZ: tren de impulsos limitado en banda
      /* El núcleo de Dirichlet solo está limitado en banda si (2n+1)·f < sr/2.
         Con el timbre al máximo (n = 41) cualquier nota por encima de ~530 Hz
         aliasaba; el Braids original sí acota el número de armónicos por el
         tono. dt es f/sr, así que el tope es 2n+1 ≤ 1/dt. */
      const nMax = Math.max(0, Math.floor((1 / Math.max(dt, 1e-6) - 1) * 0.5));
      const n = Math.min(1 + Math.floor(tim * 40), nMax);
      const den = Math.sin(Math.PI * o.p);
      s = Math.abs(den) < 1e-4 ? 1 : Math.sin(Math.PI * (2 * n + 1) * o.p) / ((2 * n + 1) * den);
      s *= 1 + col * 2;
      break;
    }
    case 5: case 6: {                           // suboscilador una o dos octavas abajo
      o.p2 += dt * 0.5; if (o.p2 >= 1) o.p2 -= 1;
      const main = model === 5 ? rdSq(o.p, dt, 0.5 - col * 0.4) : rdSaw(o.p, dt);
      const sub = rdSq(o.p2, dt * 0.5, 0.5);
      s = main * (1 - tim * 0.5) + sub * tim;
      break;
    }
    case 7: case 8: {                           // sincronía dura
      /* El reinicio del esclavo es una discontinuidad que polyBLEP no ve, porque
         no ocurre en un cruce de fase del propio esclavo: hay que corregirla a
         mano. Se mide el salto de valor que provoca el reinicio y se resta un
         BLEP escalado por él, situado en el instante fraccionario del reinicio.
         Sin esto, cada vuelta del maestro metía un escalón de banda infinita. */
      const r = 1 + tim * 5;
      const d2 = dt * r;
      const pw2 = 0.5 - col * 0.4;
      const cuad = model === 7;
      let pAntes = o.p2 + d2; if (pAntes >= 1) pAntes -= 1;
      let salto = 0, frac = -1;
      if (o.p < dt) {
        // fracción de muestra en la que el maestro cruzó cero
        frac = dt > 1e-12 ? o.p / dt : 0;
        let destino = o.p * r; destino -= Math.floor(destino);
        // salto de valor que provoca el reinicio, sin closures en el bucle
        const vDespues = cuad ? rdSq(destino, d2, pw2) : rdSaw(destino, d2);
        const vSeguir = cuad ? rdSq(pAntes, d2, pw2) : rdSaw(pAntes, d2);
        salto = vDespues - vSeguir;
        o.p2 = destino;
      } else o.p2 = pAntes;
      s = cuad ? rdSq(o.p2, d2, pw2) : rdSaw(o.p2, d2);
      if (frac >= 0 && frac < 1) {
        // medio BLEP situado en el instante del reinicio, escalado por el salto
        const t = frac;
        s -= salto * 0.5 * (t + t - t * t);
      }
      break;
    }
    case 9: case 10: case 11: case 12: case 13: {   // acordes: tres voces afinadas por tabla
      const i2 = rdInterval(tim), i3 = rdInterval(col);
      const f2 = freq * Math.pow(2, i2 / 12), f3 = freq * Math.pow(2, i3 / 12);
      const d2 = Math.min(0.45, f2 / sr), d3 = Math.min(0.45, f3 / sr);
      o.p2 += d2; if (o.p2 >= 1) o.p2 -= 1;
      o.p3 += d3; if (o.p3 >= 1) o.p3 -= 1;
      let a, b, c;
      if (model === 9) { a = rdSaw(o.p, dt); b = rdSaw(o.p2, d2); c = rdSaw(o.p3, d3); }
      else if (model === 10) { a = rdSq(o.p, dt, .5); b = rdSq(o.p2, d2, .5); c = rdSq(o.p3, d3, .5); }
      else if (model === 11) { a = rdTri(o.p); b = rdTri(o.p2); c = rdTri(o.p3); }
      else { a = rdSin(o.p); b = rdSin(o.p2); c = rdSin(o.p3); }
      s = model === 13 ? a * b * c * 1.6 : (a + b + c) * 0.42;
      break;
    }
    case 14: {                                  // SWARM: siete dientes desafinados
      /* Las seis voces desafinadas necesitan SEIS acumuladores de fase. Antes
         las tres iteraciones incrementaban el mismo par z1/z2 con un paso
         distinto cada vuelta, así que en realidad había un solo oscilador
         avanzando ~3·dt por muestra y leído tres veces: no un supersaw, sino un
         diente una octava y una quinta por encima de la fundamental. Encima el
         polyBLEP se calculaba con un salto de fase que no era el real, así que
         la corrección de aliasing también estaba mal. */
      const sp = 0.0007 + tim * 0.02;
      s = rdSaw(o.p, dt) * 0.34;
      const g = 0.17 * (0.4 + col * 0.6);
      // desenrollado a propósito: construir las claves con 'sw'+k sería
      // concatenar cadenas dentro del bucle de audio
      const d1u = dt * (1 + sp), d1d = dt * (1 - sp);
      const d2u = dt * (1 + sp * 2), d2d = dt * (1 - sp * 2);
      const d3u = dt * (1 + sp * 3), d3d = dt * (1 - sp * 3);
      let a1 = o.sw1 + d1u; if (a1 >= 1) a1 -= 1; o.sw1 = a1;
      let a2 = o.sw2 + d2u; if (a2 >= 1) a2 -= 1; o.sw2 = a2;
      let a3 = o.sw3 + d3u; if (a3 >= 1) a3 -= 1; o.sw3 = a3;
      let b1 = o.sd1 + d1d; if (b1 >= 1) b1 -= 1; o.sd1 = b1;
      let b2 = o.sd2 + d2d; if (b2 >= 1) b2 -= 1; o.sd2 = b2;
      let b3 = o.sd3 + d3d; if (b3 >= 1) b3 -= 1; o.sd3 = b3;
      s += (rdSaw(a1, d1u) + rdSaw(b1, d1d) + rdSaw(a2, d2u)
          + rdSaw(b2, d2d) + rdSaw(a3, d3u) + rdSaw(b3, d3d)) * g;
      break;
    }
    case 15: case 16: case 17: {                // filtro digital sobre pulso: ZLPF/ZBPF/ZHPF
      const x = rdSq(o.p, dt, 0.5);
      const fc = Math.min(0.48, (60 + tim * tim * 9000) / sr);
      /* COLOR es la RESONANCIA y sube con el mando, como en el Braids: de
         Q 0,35 a la izquierda —sin pico— a Q 3,35 a la derecha, donde el
         filtro canta. `k` es el amortiguamiento, 1/Q. Medido en ZLPF con el
         corte a 1,4 kHz: el pico sobre la meseta sube de −0,4 dB con Color
         a 0 a 10,5 dB con Color a 1. */
      const g = Math.tan(Math.PI * fc), k = 1 / (0.35 + col * 3);
      const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
      const v3 = x - o.f2, v1 = a1 * o.f1 + a2 * v3, v2 = o.f2 + a2 * o.f1 + a3 * v3;
      o.f1 = 2 * v1 - o.f1; o.f2 = 2 * v2 - o.f2;
      s = model === 15 ? v2 : model === 16 ? v1 * 2 : (x - k * v1 - v2);
      break;
    }
    case 18: {                                  // VOWEL: tres formantes resonantes
      const vi = Math.min(4, Math.floor(col * 4.999));
      const F = RD_VOWELS[vi];
      const src2 = rdSaw(o.p, dt) * 0.4;
      let acc = 0;
      for (let b = 0; b < 3; b++) {
        const fc = Math.min(0.47, F[b] * (0.5 + tim * 1.5) / sr);
        const g = Math.tan(Math.PI * fc), k = 0.12;
        const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
        const i1 = b === 0 ? o.f1 : b === 1 ? o.f3 : o.f5;
        const i2 = b === 0 ? o.f2 : b === 1 ? o.f4 : o.f6;
        const v3 = src2 - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3;
        const n1 = 2 * v1 - i1, n2 = 2 * v2 - i2;
        if (b === 0) { o.f1 = n1; o.f2 = n2; } else if (b === 1) { o.f3 = n1; o.f4 = n2; } else { o.f5 = n1; o.f6 = n2; }
        acc += v1 * (b === 0 ? 1 : b === 1 ? 0.7 : 0.4);
      }
      s = acc * 1.4;
      break;
    }
    case 19: {                                  // HARM: suma aditiva de armónicos
      const nh = 1 + Math.floor(tim * 11);
      const tilt = col * 2 - 1;
      let acc = 0, norm = 0;
      for (let h = 1; h <= nh; h++) {
        if (h * freq > sr * 0.45) break;
        const a = Math.pow(h, tilt < 0 ? -1.6 - tilt * 2 : -0.2 - tilt * 0.2);
        acc += Math.sin(o.p * 6.283185307179586 * h) * a; norm += a;
      }
      s = acc / (norm || 1);
      break;
    }
    case 20: case 21: {                         // FM de dos operadores, con realimentación
      const ratio = 0.5 + Math.round(col * 15) * 0.5;
      o.p2 += dt * ratio; if (o.p2 >= 1) o.p2 -= 1;
      const fb = model === 21 ? o.prev * tim * 0.7 : 0;
      const m = Math.sin((o.p2 + fb) * 6.283185307179586);
      o.prev = m;
      s = Math.sin((o.p + m * tim * 2.2) * 6.283185307179586);
      break;
    }
    case 22: {                                  // PLUCK: cuerda de Karplus-Strong
      const L = Math.max(2, Math.floor(sr / Math.max(20, freq)));
      /* La línea de retardo se reserva UNA vez al tamaño máximo (20 Hz) y L pasa
         a ser solo la longitud de lectura. Antes se reasignaba el Float32Array
         cada vez que L cambiaba —o sea en el bucle de audio, con cualquier LFO
         de tono, glide o vibrato— y además ponía kfill a 0, lo que reexcitaba la
         cuerda con ruido continuamente en vez de dejarla vibrar. */
      if (!o.ks) { o.ks = new Float32Array(Math.ceil(sr / 20) + 4); o.kn = 0; o.ki = 0; o.kfill = 0; }
      if (o.kn !== L) {
        o.kn = L;
        if (o.ki >= L) o.ki = 0;
        if (o.kfill > L) o.kfill = L;   // ya excitada: no se vuelve a puntear
      }
      if (o.kfill < L) {                        // excitación inicial
        const x = (Math.random() * 2 - 1) * (0.3 + tim * 0.7);
        o.ks[o.kfill++] = x; s = x; break;
      }
      const i0 = o.ki, i1 = (o.ki + 1) % L;
      const damp = 0.35 + col * 0.63;
      const y = o.ks[i0] * damp + o.ks[i1] * (1 - damp);
      o.z1 = rdLp(o.z1, y, 0.85);
      o.ks[i0] = o.z1 * 0.998;
      o.ki = i1;
      s = y;
      break;
    }
    case 23: {                                  // NOISE: ruido filtrado con dos picos
      const x = Math.random() * 2 - 1;
      const fc = Math.min(0.47, (40 + tim * tim * 9000) / sr);
      /* COLOR ESTRECHA la banda, como en el Braids: de Q 0,3 a la izquierda
         —casi el ruido entero— a Q 2,8 a la derecha, una banda que silba.
         Medido a 1 kHz: la banda a −3 dB pasa de 3,5 octavas con Color
         a 0 a 0,6 con Color a 1. */
      const g = Math.tan(Math.PI * fc), k = 1 / (0.3 + col * 2.5);
      const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
      const v3 = x - o.f2, v1 = a1 * o.f1 + a2 * v3, v2 = o.f2 + a2 * o.f1 + a3 * v3;
      o.f1 = 2 * v1 - o.f1; o.f2 = 2 * v2 - o.f2;
      s = v1 * 1.6;
      break;
    }
    case 24: {                                  // WTBL: las veinte tablas del Braids
      /* Reparto de mandos del original: COLOR elige la TABLA de las veinte y
         TIMBRE la recorre. La versión anterior hacía otra cosa —ocho tablas
         de la misma forma con más armónicos cada una, y COLOR saturando—, y
         por eso no sonaba a wavetable sino a barrido de brillo: todas las
         ondas eran la misma onda con el filtro más abierto. Lo que hace que
         una tabla suene a tabla es que los pasos sean espectros DISTINTOS. */
      /* Histéresis al elegir tabla, como en el original: sin ella, un LFO
         sobre COLOR —o el propio ruido del mando— hace castañetear el salto
         entre dos tablas vecinas. El umbral es el mismo: 64 de 32767. */
      if (o.wtc === undefined || Math.abs(col - o.wtc) > 0.00195) o.wtc = col;
      const wt = RD_WTD[Math.min(19, (o.wtc * 20) | 0)];
      const wp = tim * wt.n;
      const k = Math.min(wt.n - 1, wp | 0), f = wp - k;
      const A = RD_WT[wt.w[k]], B = RD_WT[wt.w[k + 1]];
      /* Sobremuestreo ×2 y media, que es lo que hace el original: lee dos
         veces por muestra a medio paso de distancia y promedia. o.p ya ha
         avanzado dt entero, así que las dos lecturas son o.p − dt/2 y o.p. */
      let acc = 0;
      for (let n = 0; n < 2; n++) {
        let ph = o.p - (n ? 0 : dt * 0.5);
        if (ph < 0) ph += 1;
        const x = ph * 128, xi = x | 0, xf = x - xi;
        const a = A[xi] + (A[xi + 1] - A[xi]) * xf;
        const b = B[xi] + (B[xi + 1] - B[xi]) * xf;
        acc += a + (b - a) * f;
      }
      s = acc * 0.5;
      break;
    }
    case 25: {                                  // VOSIM: dos senos amortiguados por periodo
      /* El VOSIM del Braids: dos pulsos de seno al cuadrado, con su frecuencia
         de formante y su decaimiento. Es lo que da la vocal sintética barata. */
      const fF = 1 + tim * 24;                  // formante, en múltiplos del tono
      const dec = 0.02 + (1 - col) * 0.6;
      const ph = o.p * fF;
      const k = ph | 0, fr = ph - k;
      const env = Math.exp(-k * dec);
      const sn = Math.sin(Math.PI * fr);
      s = (env > 1e-3 ? sn * sn * env * 2 - 0.35 : -0.35);
      break;
    }
    case 26: {                                  // GRAIN: grano corto disparado por periodo
      const largo = 0.05 + (1 - tim) * 0.9;     // fracción del periodo que dura el grano
      const fG = 1 + col * 20;
      if (o.p < largo) {
        const u = o.p / largo;
        const v = Math.sin(2 * Math.PI * fG * u);
        s = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * u));   // ventana de Hann
      } else s = 0;
      s *= 1.6;
      break;
    }
    case 27: {                                  // TOY: cuadrada diezmada y cuantizada, tipo juguete
      const bits = 1 + Math.round((1 - col) * 6);
      const pasos = Math.pow(2, bits);
      const dec = Math.max(1, Math.round(1 + tim * 12));    // diezmado
      o.tk = (o.tk || 0) + 1;
      if (o.tk >= dec) { o.tk = 0; o.th = rdSq(o.p, dt, 0.5); }
      s = Math.round((o.th || 0) * pasos) / pasos;
      break;
    }
    /* KICK y SNARE estaban aquí y se han ido: eran un seno con barrido y un
       seno más ruido, o sea lo que hace FMDrums mucho mejor y con cuatro
       macros. Un modelo de oscilador que sólo suena bien disparado una vez por
       periodo no es un oscilador, es una percusión mal puesta. HAT se queda
       porque sí sirve como fuente de ruido con carácter dentro de una voz.
       Al irse los dos, HAT baja del 30 al 28. El número del modelo es lo único
       que se guarda del oscilador, así que la renumeración NO es cosmética: va
       con migración —`raidsSinPercusion()`— y el formato sube a 3. */
    case 28: {                                  // HAT: ruido filtrado con decaimiento corto
      if (o.p < dt) o.env = 1;
      o.env = (o.env || 0) * (1 - (0.002 + (1 - col) * 0.02));
      o.nz = ((o.nz || 1) * 1103515245 + 12345) & 0x7fffffff;
      const ruido = (o.nz / 0x40000000) - 1;
      // paso alto de un polo: el mando de timbre lo abre
      o.hp = (o.hp || 0) + (ruido - (o.hp || 0)) * (0.05 + tim * 0.9);
      s = (ruido - o.hp) * o.env * 1.4;
      break;
    }
    default: s = rdSaw(o.p, dt);
  }
  RD_ARG[4] = s;
}

/* --- voz completa: dos osciladores, filtro con envolvente y VCA --- */
const RD_DEF = {
  mA: 2, octA: 0, semA: 0, finA: 0, timA: 0.5, colA: 0.5, lvlA: 0,
  mB: 9, octB: 0, semB: 0, finB: 0, timB: 0.5, colB: 0.5, lvlB: -60,
  fType: 0, fCut: 4000, fRes: 1.2, fEnv: 0.4, fKey: 0,
  fA: 0.004, fD: 0.4, fS: 0.3, fR: 0.3,
  aA: 0.004, aD: 0.5, aS: 0.75, aR: 0.35,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1, bpm: 120,
  fxAlg: 0, fxTim: 0.5, fxMix: 0, fxLv1: 0.6, fxLv2: 0.6, fxPos: 2,
  m1s: 0, m1d: 0, m1a: 0, m2s: 0, m2d: 0, m2a: 0,
  m3s: 1, m3d: 0, m3a: 0, m4s: 4, m4d: 0, m4a: 0, m5s: 0, m5d: 0, m5a: 0, m6s: 0, m6d: 0, m6a: 0, m7s: 0, m7d: 0, m7a: 0, m8s: 0, m8d: 0, m8a: 0,
  m1x: 3, m2x: 3, m3x: 3, m4x: 3, m5x: 3, m6x: 3, m7x: 3, m8x: 3,
  glide: 0, mono: 0, fxOn: 0, vol: -12
};
/* ------------------------------------------------------------------------
   EL MULTIPLICADOR DE CADA RANURA (`m<k>x`, 11-oct-2026)
   Una ranura con un LFO de origen puede leerlo a ÷8, ÷4, ÷2, ×1, ×2, ×4 o ×8
   de su frecuencia. No hay un oscilador por ranura: la ranura saca su fase de
   la del LFO, multiplicada, así que ×2 de un LFO a 1/4 cae EXACTO en 1/8 y no
   se separa nunca de él ni del tempo —tampoco si otra ruta le está moviendo
   la frecuencia—. Para dividir hace falta saber en qué vuelta va el LFO: cada
   uno cuenta las suyas (`c1`…`c3`), y la fase de la ranura es
   ((c mod 8) + fase)·m, que vale para las siete posiciones porque 8 es el
   múltiplo común.
   El ALEATORIO (muestrea y mantiene) saca un valor nuevo por cada paso de la
   ranura —dos por vuelta a ×2, uno cada dos vueltas a ÷2— con el hash de la
   casa (`glU`) sobre el número de paso, no con `Math.random()`: un valor por
   paso fijo y repetible.
   ×1 —el índice 3, el de fábrica— no pasa por aquí: la ranura lee el LFO como
   siempre y un proyecto guardado antes suena igual bit a bit. Los índices son
   datos guardados: no se reordenan. */
const RD_MULT = LEFO_MULT;   // src/comun/compartido.js
const RD_MULT_UNO = 3;
const RD_SH_SEMILLA = 0x52414944;
/* ------------------------------------------------------------------------
   LO MISMO PARA TODAS LAS MATRICES (11-oct-2026)
   Raids fue el primero; Surgeon, HarmOSC, Texcel, Mixtronium, ANS58,
   Trashpler y FourMS llevan las mismas tres piezas, y por eso viven aquí y no
   en cada clase —ocho copias son ocho maneras de equivocarse—. Lo único que
   pone cada instrumento es qué orígenes son LFOs (`lfos`, origen → LFO 1-3,
   0 = no lo es) y DÓNDE se llaman: los que leen los LFOs por muestra (Raids,
   Surgeon, HarmOSC), antes de mover las fases y después; los que los leen por
   tramos (los demás), al principio del tramo, que es cuando leen los suyos.
   Cada uno cuenta las vueltas de sus LFOs en `c1`…`c3` —también varias por
   tramo— y las pone a cero con `lfoReset`.
   - `mtxMultEmpezar(o)`: al principio de `compilarMatriz`.
   - `mtxMultRuta(o, p, k, src, lfos)`: el origen con que se compila la
     ranura k; con un LFO a otra velocidad, 100 + k.
   - `mtxMultValores(o, p)`: el valor de cada ranura multiplicada, en `o.lvs`,
     con la forma de `hoLfo` —la de los ocho—. */
const MTX_LFOS_RAIDS = [1, 2, 0, 0, 0, 0, 3];   // Raids, Surgeon y HarmOSC: el LFO 3 es el origen 6
const MTX_LFOS_123 = [1, 2, 3];                 // Texcel, Mixtronium, ANS58, Trashpler y FourMS
function mtxMultEmpezar(o) {
  if (o.mult) o.mult.length = 0; else o.mult = [];
  if (!o.lvs) o.lvs = new Float64Array(RV_RANURAS + 1);
  if (o.c1 === undefined) { o.c1 = 0; o.c2 = 0; o.c3 = 0; }
}
function mtxMultRuta(o, p, k, src, lfos) {
  const l = lfos[src] || 0;
  if (!l) return src;
  const xi = Math.round(p['m' + k + 'x']);
  if (!(xi >= 0 && xi < RD_MULT.length) || xi === RD_MULT_UNO) return src;
  o.mult.push(k, l, RD_MULT[xi]);
  return 100 + k;
}
/* Las fases y los contadores de los tres LFO llegan en MTX_FASES (lp1, lp2,
   lp3, c1, c2, c3), copiados por quien llama (30-nov-2026): esto lo comparten
   nueve procesadores de clases distintas, y leer `o.lp1` aquí era leer de un
   objeto de forma variable, que V8 copia al montón en cada lectura, dos veces
   por muestra. `mtxMultValores(o, p)` hace la copia ella misma, para quien la
   llame fuera del bucle de muestras. */
const MTX_FASES = new Float64Array(6);
function mtxMultValoresF(mx, lvs, p) {
  const F = MTX_FASES;
  for (let i = 0; i < mx.length; i += 3) {
    const k = mx[i], l = mx[i + 1], m = mx[i + 2];
    const ph = l === 1 ? F[0] : l === 2 ? F[1] : F[2];
    const c = l === 1 ? F[3] : l === 2 ? F[4] : F[5];
    const sh = l === 1 ? p.l1s : l === 2 ? p.l2s : p.l3s;
    if (Math.round(sh) === 4) {
      lvs[k] = glU(RD_SH_SEMILLA, l, Math.floor((c + ph) * m)) * 2 - 1;
    } else {
      const u = (c % 8 + ph) * m;
      lvs[k] = hoLfo(u - Math.floor(u), sh);
    }
  }
}
function mtxMultValores(o, p) {
  const F = MTX_FASES; F[0] = o.lp1; F[1] = o.lp2; F[2] = o.lp3; F[3] = o.c1; F[4] = o.c2; F[5] = o.c3;
  mtxMultValoresF(o.mult, o.lvs, p);
}
/* Destinos de modulación. Los índices son datos guardados en el proyecto, así
   que los nuevos se añaden AL FINAL y ninguno se reordena jamás. */
const RD_D_FA = 16, RD_D_FD = 17, RD_D_FS = 18, RD_D_FR = 19;   // envolvente de filtro
const RD_D_AA = 20, RD_D_AD = 21, RD_D_AS = 22, RD_D_AR = 23;   // envolvente de amplitud
const RD_D_LV1 = 24, RD_D_LV2 = 25;                             // niveles de entrada del WFX
const RD_D_L1R = 26, RD_D_L2R = 27, RD_D_L3R = 28;              // frecuencia de cada LFO

class RdVoice {
  constructor() {
    this.a = new RdOsc(); this.b = new RdOsc();
    this.on = false; this.id = null; this.age = 0;
    this.freq = 440; this.tgt = 440; this.vel = 1; this.note = 60; mpeVozCero(this);
    this.gN = 0; this.gStep = 1;                // portamento: pasos que faltan y razón por muestra
    this.ea = 0; this.es = 0; this.et = 0;      // envolvente de amplitud
    this.fe = 0; this.fs = 0; this.ft = 0;      // envolvente de filtro
    /* SEIS estados y no dos: un SVF necesita dos, una escalera cuatro y el
       paso banda del MS-20 seis. En doble precisión, que es lo que aguanta un
       lazo sin retardo cerca de la auto-oscilación. No se reinician al robar
       una voz —eso chasquea— así que viven todo lo que vive el instrumento. */
    this.ic = new Float64Array(6);
    /* Los coeficientes del modelo y con qué modelo se hicieron. Se rehacen en
       el MISMO sitio donde ya se rehacía el `tan`: cuando el corte se mueve.
       LO QUE ESO AHORRA SON LOS COEFICIENTES, NO LA ESCALERA. Aquí se dijo que
       con el corte quieto la de diodos costaba lo mismo que el SVF de siempre, y
       se dijo sin medirlo: medido en Filtr, que corre este mismo código, la
       comparación vale un 35 % de lo que cuesta el modelo limpio y un 10 % de lo
       que cuesta el 303, y la escalera sigue costando unas CUATRO VECES un
       filtro de dos polos se mueva el corte o no. */
    this.fco = filCoefsNuevo();
    /* Estado propio de la sección Warps, para cuando el cruce va DENTRO de la
       voz (pre VCF o pre VCA). La cadena de Warps tiene memoria —el saturador
       lleva su puerta de ruido y los conversores ×6 sus líneas de retardo—, así
       que compartirla entre voces la corrompe: cada voz necesita la suya. Se
       crea la primera vez que hace falta, no en el constructor: un patch que no
       use el cruce dentro de la voz no paga ni memoria ni inicialización. */
    this.fx = null;
  }
}
function rdFxVoz(v, x) {
  return v.fx || (v.fx = {
    ampA: new WpAmp(), ampB: new WpAmp(),
    up1: new WpUp(), up2: new WpUp(), dn: new WpDown(),
    b1: new Float32Array(WP_OS), b2: new Float32Array(WP_OS), t: new Float32Array(WP_OS),
    h: x ? x.rdwp_nuevo() : 0          // su estado en el módulo de Warps (0: sin él)
  });
}

class RaidsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.p = Object.assign({}, RD_DEF);
    this.v = []; for (let i = 0; i < 8; i++) this.v.push(new RdVoice());
    this.q = []; this.n = 0; this.held = [];   // pila de notas para el modo mono
    /* Matriz de modulación precompilada. Antes modAt() construía las claves con
       concatenación de cadenas —p['m'+k+'d'] y dos más— cuatro veces por
       llamada, y se la llama quince veces por voz y por muestra: del orden de
       130 concatenaciones y 12 Math.round por voz y muestra, o sea decenas de
       millones por segundo con ocho voces. La matriz solo cambia cuando llega un
       mensaje de parámetro, así que se compila ahí: rutas[dst] es un array plano
       de fuentes y cantidades, y los destinos sin ruta salen en una comparación. */
    this.rutas = []; this.hayRutas = false;
    /* Las ranuras con multiplicador: [ranura, LFO (1-3), factor] seguidos, y
       el valor que lee cada una en esta muestra (`lvs[ranura]`). */
    this.mult = []; this.lvs = new Float64Array(RV_RANURAS + 1);
    this.compilarMatriz();
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.c1 = 0; this.c2 = 0; this.c3 = 0;   // vueltas de cada LFO, para dividir
    this.ultFreq = 0;    // tono de la última nota, punto de partida del glide
    this.ampA = new WpAmp(); this.ampB = new WpAmp();
    this.fxUp1 = new WpUp(); this.fxUp2 = new WpUp(); this.fxDn = new WpDown();
    this.fxB1 = new Float32Array(WP_OS); this.fxB2 = new Float32Array(WP_OS); this.fxT = new Float32Array(WP_OS);
    /* El cruce en WebAssembly («Warps en WebAssembly»): la instancia se pide la
       primera vez que hace falta, como el estado de cada voz. */
    this.wx = undefined; this.fxH = 0;
    this.desl = new Desliza(['fCut'], ['fRes']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        /* Cambiar entre mono y polifónico con notas sonando dejaba voces
           colgadas: en mono los note-off entran por una rama que busca el id en
           la pila `held`, no lo encuentran y sueltan siempre la voz 0, así que
           las otras siete seguían sonando hasta un panic. Y al revés, la pila
           conservaba notas cuyo note-off ya se había consumido por la rama
           polifónica. Al conmutar se sueltan todas las voces y se vacía la pila:
           es un cambio de modo, no de matiz. */
        if (m.k === 'mono' && (m.v > 0.5) !== (this.p.mono > 0.5)) {
          this.v.forEach(x => { if (x.on) { x.es = 4; x.fs = 4; } });
          this.held.length = 0;
        }
        if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v;
        // recompilar solo si el parámetro es de la matriz (m1d, m2s, m3a…)
        if (m.k.length === 3 && m.k.charCodeAt(0) === 109) this.compilarMatriz();
      }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.q.push(m);
      // mismo motivo que en Surgeon: fundido de 4 ms en vez de corte en seco
      else if (m.t === 'panic') { this.kill = this.killN; this.q.length = 0; this.held.length = 0; }
    };
  }
  alloc(id) {
    let v = this.v.find(x => !x.on);
    if (!v) v = this.v.reduce((a, b) => a.age < b.age ? a : b);
    v.on = true; v.id = id; v.age = ++this.n;
    return v;
  }
  /* ------------------------------------------------------------------------
     Portamento.
     Dos cosas medidas que estaban mal en la versión de un polo.
     1) NO LLEGABA. `freq += (tgt-freq)·exp(-dt/glide)` es una exponencial cuya
        CONSTANTE de tiempo es el mando: tras `glide` segundos sólo se ha hecho
        el 63 % del camino, y con notas de medio segundo la altura no alcanzaba
        nunca el objetivo — medido, un C4 con glide 0,35 se quedaba en 224 Hz
        de los 261,6 que tocaban, y una línea entera sonaba desafinada.
     2) INTERPOLABA EN HERCIOS. Perceptualmente el tono es logarítmico: en Hz
        lineales el mismo mando corre distinto en graves que en agudos.
     Ahora el mando es lo que dice ser: el TIEMPO EN LLEGAR. La rampa es lineal
     en semitonos, o sea una razón constante por muestra, y se cierra poniendo
     el valor exacto en el último paso. Cuesta un `pow` por nota y una
     multiplicación por muestra: menos que la resta, multiplicación y suma que
     hacía el polo. */
  arrancarGlide(v, f, gl) {
    v.tgt = f;
    if (!(gl > 1e-4) || !(v.freq > 0) || Math.abs(v.freq - f) < 1e-9) {
      v.freq = f; v.gN = 0; return;
    }
    const N = Math.max(1, Math.round(gl * sampleRate));
    v.gN = N;
    v.gStep = Math.pow(f / v.freq, 1 / N);
  }
  lfo(ph, shape) {
    const s = Math.round(shape);
    if (s === 0) return Math.sin(ph * 6.283185307179586);
    if (s === 1) return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
    if (s === 2) return 2 * ph - 1;
    if (s === 3) return ph < 0.5 ? 1 : -1;
    return 0;
  }
  /* Compila las cuatro ranuras a rutas[dst] = [src, cantidad, src, cantidad…].
     Las rutas con cantidad 0 se descartan: aportan 0 por definición. */
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      /* Un LFO leído a otra velocidad deja de ser el origen 0, 1 o 6: pasa a
         ser el «origen» 100 + ranura (`mtxMultRuta`). Un índice fuera de la
         lista —o ausente— cuenta como ×1. */
      const src = mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_RAIDS);
      (r[dst] || (r[dst] = [])).push(src, amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
  }
  /* El valor de cada ranura con multiplicador, con la fase de AHORA de su
     LFO. Se llama donde se leen los LFOs: antes de mover las fases (para las
     rutas que modulan la frecuencia de un LFO) y después. */
  lfoRanuras() { mtxMultValores(this, this.p); }
  /* suma de todas las rutas de modulación que apuntan a un destino */
  /* `modAt` es un envoltorio pequeño, que V8 inserta en línea, y el cuerpo va en
     `modAtE`: los tres LFO entran y el valor sale por `this.mdA` en vez de cruzar
     la llamada como números sueltos, que V8 guardaba en el montón, varias veces
     por voz y por muestra (30-nov-2026). */
  modAt(dst, l1, l2, v, l3) {
    if (!this.hayRutas) return 0;
    const a = this.mdA || (this.mdA = new Float64Array(4));
    a[1] = l1; a[2] = l2; a[3] = l3; this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const l1 = this.mdA[1], l2 = this.mdA[2], l3 = this.mdA[3];
    if (!this.hayRutas) { this.mdA[0] = 0; return; }
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const src = rs[i];
      // El LFO 3 va en el índice 6 (al final) para no desplazar los orígenes
      // que ya tengan guardados los proyectos anteriores.
      const val = src >= 100 ? this.lvs[src - 100] : src === 0 ? l1 : src === 1 ? l2 : src === 2 ? v.fe
        : src === 3 ? v.ea : src === 4 ? v.vel * 2 - 1 : src === 5 ? (v.note - 60) / 24
        : src === 6 ? l3 : +mpeFuente(this, v, src - 7);   // (8-dic) `+`: sin él, todo `val` iba al montón
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    const p = this.p;
    if (ini !== false) this.desl.paso(this.p, cn || n);   // (6t) por celda: ver procCeldas
    const dt = 1 / sampleRate;
    for (let c = 0; c < out.length; c++) out[c].fill(0);
    let kill = this.kill;          // fundido de apagado, ver 'panic'

    /* NADA SE ALOJA EN `process()` SI NO HAY NADA QUE REPARTIR. Estos dos
       `filter` fabricaban dos arrays por bloque y por instancia también con la
       cola vacía, que es como está la inmensa mayoría de los bloques. No se
       mide más rápido —cronometrado, las dos nubes se solapan—: es la regla de
       la casa de no alojar en el hilo de audio, donde no hay dónde recoger la
       basura sin que se oiga. */
    let pend = SIN_EVENTOS;
    /* (18-dic-2026) Y tampoco con la cola llena de notas que aún no tocan (las
       de un clip llegan por delante): sólo si alguna cae en este bloque. */
    let hayYa = false;
    for (let k = 0; k < this.q.length; k++) if (this.q[k].f < f0 + n) { hayYa = true; break; }
    if (hayYa) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0;

    const gOut = Math.pow(10, p.vol / 20);
    const gA = p.lvlA <= -59 ? 0 : Math.pow(10, p.lvlA / 20);
    const gB = p.lvlB <= -59 ? 0 : Math.pow(10, p.lvlB / 20);
    // parte fija del intervalo de cada oscilador: constante dentro del bloque
    const ratA = Math.pow(2, p.octA + (p.semA + p.finA / 100) / 12);
    const ratB = Math.pow(2, p.octB + (p.semB + p.finB / 100) / 12);
    /* Si el mando de corte se ha movido, el corte memorizado por voz ya no
       vale; y desde el 18-sep-2026, tampoco si se ha cambiado de MODELO, porque
       lo que se memoriza son ya los coeficientes del modelo y no sólo el `tan`. */
    const fMod = Math.max(0, Math.min(RD_FMOD_OK.length - 1, Math.round(p.fMod) || 0));
    if (p.fCut !== this.fCutPrev || fMod !== this.fModPrev) {
      this.fCutPrev = p.fCut; this.fModPrev = fMod;
      for (let i = 0; i < this.v.length; i++) this.v[i].expoPrev = NaN;
    }
    const glide = p.glide > 1e-4 ? p.glide : 0;
    for (let i = 0; i < n; i++) {
      while (qi < pend.length && pend[qi].f <= f0 + i) {
        const e = pend[qi++];
        const mono = p.mono > 0.5;
        if (e.t === 'x') mpeVozX(this.v, e);
        else if (e.t === 'on') {
          // En mono siempre suena la misma voz: es lo que permite que el
          // portamento deslice desde la nota anterior en lugar de saltar.
          const v = mono ? this.v[0] : this.alloc(e.id);
          const fNota = 440 * Math.pow(2, (e.p - 69) / 12);
          if (mono) {
            this.held.push({ id: e.id, p: e.p, v: e.v });
            const sonando = v.on && v.ea > 1e-4;
            v.on = true; v.id = e.id; v.age = ++this.n;
            // ligado de verdad: desliza desde lo que está sonando ahora mismo
            if (!sonando) v.freq = glide ? (this.ultFreq || fNota) : fNota;
            this.arrancarGlide(v, fNota, glide);
            v.note = e.p; v.vel = 0.2 + e.v / 127 * 0.8; mpeVozCero(v);
            if (!sonando) { v.a.reset(); v.b.reset(); }
            v.es = 1; v.et = 0; v.fs = 1; v.ft = 0;
          } else {
            // La rama mono ya no reiniciaba los osciladores de una voz que
            // sonaba; ésta sí, y por eso robar una voz chasqueaba.
            const sonando = v.ea > 1e-4;
            /* Glide polifónico: arranca en el tono QUE SE ESTABA OYENDO, no en
               el que tuviera esta voz.
               El modelo anterior era «por voz» —cada voz desliza desde lo que
               ella misma tocó—, y con dos notas sueltas parecía correcto. Con
               una línea de verdad no lo es: el repartidor da una voz distinta a
               cada nota, así que la tercera desliza desde lo que sonó hace tres
               notas, y una voz robada a media rampa deja una frecuencia que no
               es ninguna nota. Medido sobre una línea de diez notas alternando
               C3 y C4 con release largo, 5 de 9 notas arrancaban en un tono que
               no se había tocado: 86,8 Hz y 69,5 Hz entre ellos, por debajo del
               C3. Eso es el barrido aleatorio que se oía.
               Con el tono anterior como origen, una melodía desliza igual
               toque la voz que toque, que es lo único predecible. */
            /* Sin nota anterior no hay desde dónde deslizar y hay que SALTAR.
               Poniendo aquí fNota, arrancarGlide ve origen y destino iguales y
               no arranca rampa. Sin esta rama, la primerísima nota del
               instrumento deslizaba desde el 440 con el que nace el objeto voz
               —medido: un C3 entrando por 413 Hz—. */
            if (glide) v.freq = this.ultFreq || fNota;
            this.arrancarGlide(v, fNota, glide);
            v.note = e.p; v.vel = 0.2 + e.v / 127 * 0.8; mpeVozCero(v);
            v.es = 1; v.et = 0; v.fs = 1; v.ft = 0;
            if (!sonando) { v.a.reset(); v.b.reset(); }
          }
          this.ultFreq = fNota;
        } else {
          if (mono) {
            const k2 = this.held.findIndex(x => x.id === e.id);
            if (k2 >= 0) this.held.splice(k2, 1);
            const v = this.v[0];
            if (this.held.length) {                 // vuelve a la nota anterior
              const u = this.held[this.held.length - 1];
              v.id = u.id; v.note = u.p;
              // al soltar se vuelve deslizando a la nota que sigue pulsada
              this.arrancarGlide(v, 440 * Math.pow(2, (u.p - 69) / 12), glide);
            } else if (v.on) { v.es = 4; v.fs = 4; }
          } else {
            const v = this.v.find(x => x.on && x.id === e.id);
            if (v) { v.es = 4; v.fs = 4; }
          }
        }
      }
      // frecuencia libre en Hz, o derivada del tempo si la sincronía está puesta
      let r1 = +p.l1sy > 0.5 ? (p.bpm / 60) / RD_DIV[Math.round(p.l1dv)] : +p.l1r;
      let r2 = +p.l2sy > 0.5 ? (p.bpm / 60) / RD_DIV[Math.round(p.l2dv)] : +p.l2r;
      let r3 = +p.l3sy > 0.5 ? (p.bpm / 60) / RD_DIV[Math.round(p.l3dv)] : +p.l3r;
      /* Un LFO puede modular la frecuencia de otro —o la suya—. La modulación
         es un factor, no una suma: ±1 multiplica o divide por cuatro, que es lo
         que hace útil el mando en todo su recorrido. Los orígenes por voz se
         leen de la primera voz viva, porque la frecuencia del LFO es una sola
         para todo el instrumento. */
      if (this.hayRutas) {
        const vr = this.v.find(x => x.on) || this.v[0];
        if (this.mult.length) this.lfoRanuras();
        const l1p = Math.round(p.l1s) === 4 ? this.sh1 : this.lfo(this.lp1, p.l1s);
        const l2p = Math.round(p.l2s) === 4 ? this.sh2 : this.lfo(this.lp2, p.l2s);
        const l3p = Math.round(p.l3s) === 4 ? this.sh3 : this.lfo(this.lp3, p.l3s);
        const mr1 = this.modAt(RD_D_L1R, l1p, l2p, vr, l3p);
        const mr2 = this.modAt(RD_D_L2R, l1p, l2p, vr, l3p);
        const mr3 = this.modAt(RD_D_L3R, l1p, l2p, vr, l3p);
        if (mr1) r1 *= Math.pow(4, mr1);
        if (mr2) r2 *= Math.pow(4, mr2);
        if (mr3) r3 *= Math.pow(4, mr3);
      }
      this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.lp1 -= 1; this.c1++; this.sh1 = Math.random() * 2 - 1; }
      this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.lp2 -= 1; this.c2++; this.sh2 = Math.random() * 2 - 1; }
      this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.lp3 -= 1; this.c3++; this.sh3 = Math.random() * 2 - 1; }
      const l1 = Math.round(p.l1s) === 4 ? this.sh1 : this.lfo(this.lp1, p.l1s);
      const l2 = Math.round(p.l2s) === 4 ? this.sh2 : this.lfo(this.lp2, p.l2s);
      const l3 = Math.round(p.l3s) === 4 ? this.sh3 : this.lfo(this.lp3, p.l3s);
      if (this.mult.length) this.lfoRanuras();

      /* Posición del cruce: 0 pre VCF, 1 pre VCA, 2 post VCA (lo de siempre).
         Las dos primeras se calculan dentro de la voz; la tercera, fuera. */
      const fxPre = Math.round(p.fxPos);
      const fxDentro = p.fxOn > 0.5 && fxPre < 2;
      let L = 0, LA = 0, LB = 0, ref = null;
      for (let k = 0; k < this.v.length; k++) {
        const v = this.v[k];
        if (!v.on) continue;
        if (!ref) ref = v;
        // rampa de razón constante; el último paso pone el valor exacto
        if (v.gN > 0) { v.freq *= v.gStep; if (--v.gN === 0) v.freq = v.tgt; }
        else v.freq = v.tgt;
        // la inflexión MPE de la nota, con el Rango MPE (ver EXPRESIÓN POR NOTA EN LAS VOCES)
        mpeVozPaso(v);
        const fv = v.xbs ? v.freq * mpeTonoX(v, p) : v.freq;

        /* Las cuatro etapas de cada envolvente se pueden modular. Los tiempos,
           como factor —±1 multiplica o divide por cuatro—, porque sumar
           segundos a un ataque de 4 ms no significa nada; el sostenido, que es
           un nivel, se suma y se recorta a [0,1]. */
        const mA = this.modAt(RD_D_AA, l1, l2, v, l3), mD = this.modAt(RD_D_AD, l1, l2, v, l3);
        const mS = this.modAt(RD_D_AS, l1, l2, v, l3), mR = this.modAt(RD_D_AR, l1, l2, v, l3);
        const aA = mA ? p.aA * Math.pow(4, mA) : +p.aA;
        const aD = mD ? p.aD * Math.pow(4, mD) : +p.aD;
        const aS = mS ? clampu(p.aS + mS) : +p.aS;
        const aR = mR ? p.aR * Math.pow(4, mR) : +p.aR;
        // envolvente de amplitud
        if (v.es === 1) { v.et += dt; v.ea = v.et / Math.max(1e-4, aA); if (v.et >= aA) { v.ea = 1; v.es = 2; v.et = 0; } }
        else if (v.es === 2) { v.et += dt; const q = Math.min(1, v.et / Math.max(1e-4, aD)); v.ea = 1 + (aS - 1) * q; if (q >= 1) v.es = 3; }
        else if (v.es === 3) { v.ea = aS; }
        else if (v.es === 4) { v.ea -= dt / Math.max(1e-4, aR); if (v.ea <= 0) { v.ea = 0; v.on = false; continue; } }
        /* Con el sostenido a 0 la envolvente llega a cero en la etapa 2 y la voz
           se quedaba en la 3 con on = true para siempre, hasta que llegara el
           note-off. En un patch percusivo eso ocupa las ocho voces con voces
           mudas, y a partir de ahí cada nota roba una que sí suena. Se libera en
           cuanto la amplitud es inaudible, esté en la etapa que esté. */
        if (v.ea < 1e-4 && v.es !== 1) { v.ea = 0; v.on = false; continue; }
        // envolvente de filtro
        const mfA = this.modAt(RD_D_FA, l1, l2, v, l3), mfD = this.modAt(RD_D_FD, l1, l2, v, l3);
        const mfS = this.modAt(RD_D_FS, l1, l2, v, l3), mfR = this.modAt(RD_D_FR, l1, l2, v, l3);
        const fA = mfA ? p.fA * Math.pow(4, mfA) : +p.fA;
        const fD = mfD ? p.fD * Math.pow(4, mfD) : +p.fD;
        const fS = mfS ? clampu(p.fS + mfS) : +p.fS;
        const fR = mfR ? p.fR * Math.pow(4, mfR) : +p.fR;
        if (v.fs === 1) { v.ft += dt; v.fe = v.ft / Math.max(1e-4, fA); if (v.ft >= fA) { v.fe = 1; v.fs = 2; v.ft = 0; } }
        else if (v.fs === 2) { v.ft += dt; const q = Math.min(1, v.ft / Math.max(1e-4, fD)); v.fe = 1 + (fS - 1) * q; if (q >= 1) v.fs = 3; }
        else if (v.fs === 3) { v.fe = fS; }
        else if (v.fs === 4) { v.fe -= dt / Math.max(1e-4, fR); if (v.fe < 0) v.fe = 0; }

        // ratA/ratB llevan la parte fija del intervalo (octava, semitonos, fino),
        // que no cambia dentro del bloque: se calculan una vez arriba. El Math.pow
        // solo queda si de verdad hay modulación de tono, que es lo excepcional.
        const mp = this.modAt(1, l1, l2, v, l3);
        const mA2 = mp + this.modAt(2, l1, l2, v, l3);
        const mB2 = mp + this.modAt(3, l1, l2, v, l3);
        let fA2 = mA2 === 0 ? fv * ratA : fv * ratA * Math.pow(2, mA2 * 2);
        let fB2 = mB2 === 0 ? fv * ratB : fv * ratB * Math.pow(2, mB2 * 2);
        const tA = clampu(p.timA + this.modAt(4, l1, l2, v, l3));
        const cA = clampu(p.colA + this.modAt(5, l1, l2, v, l3));
        const tB = clampu(p.timB + this.modAt(6, l1, l2, v, l3));
        const cB = clampu(p.colB + this.modAt(7, l1, l2, v, l3));

        const la = gA * (1 + this.modAt(8, l1, l2, v, l3));
        const lb = gB * (1 + this.modAt(9, l1, l2, v, l3));
        const sa = la > 1e-4 ? rdRender(v.a, Math.round(p.mA), fA2, sampleRate, tA, cA) * la : 0;
        const sb = lb > 1e-4 ? rdRender(v.b, Math.round(p.mB), fB2, sampleRate, tB, cB) * lb : 0;
        let s = sa + sb;

        /* --- cruce Warps DENTRO de la voz: pre VCF y pre VCA ---
           En POST VCA —como estaba— el cruce se hace una sola vez por muestra
           sobre la suma de las voces, después del filtro y del VCA. Eso vale
           para un efecto de mezcla, pero no para usar el cruce como parte del
           timbre: si el resultado no entra en el filtro, la envolvente de
           filtro no lo toca. Aquí el cruce va por voz, con su propio estado, y
           se inserta antes del filtro o entre el filtro y el VCA. */
        let wv = 0, mixV = 0;
        if (fxDentro) {
          mixV = clampu(p.fxMix + this.modAt(15, l1, l2, v, l3));
          if (mixV > 1e-4) {
            const st = rdFxVoz(v, this.wpx());
            const algV = clampu(p.fxAlg + this.modAt(13, l1, l2, v, l3));
            const timV = clampu(p.fxTim + this.modAt(14, l1, l2, v, l3));
            const lv1 = clampu(p.fxLv1 + this.modAt(RD_D_LV1, l1, l2, v, l3));
            const lv2 = clampu(p.fxLv2 + this.modAt(RD_D_LV2, l1, l2, v, l3));
            const g1 = st.ampA.gains(lv1), g2 = st.ampB.gains(lv2);
            const a1 = st.ampA.process(sa, lv1, 1, g1), a2 = st.ampB.process(sb, lv2, 1, g2);
            if (st.h && this.wx) wv = this.wpPaso(st.h, a1, a2, algV, timV);
            if (!(st.h && this.wx)) {
              st.up1.process(a1, st.b1, 0);
              st.up2.process(a2, st.b2, 0);
              for (let z = 0; z < WP_OS; z++) st.t[z] = wpProcessList(algV, st.b1[z], st.b2[z], timV, RD_WPLIST);
              wv = st.dn.process(st.t, 0);
            }
          }
        } else {
          LA += sa * v.ea * v.vel;
          LB += sb * v.ea * v.vel;
        }
        if (fxPre === 0 && mixV > 1e-4) s = s + (wv - s) * mixV;   // pre VCF: pasa por el filtro

        // filtro resonante por voz
        // El corte solo se mueve mientras la envolvente de filtro corre o si hay
        // modulación; en sostenido es constante. Se memoriza el exponente y se
        // salta el par pow+tan —lo más caro del bucle— mientras no cambie.
        const key = p.fKey * (v.note - 60) / 12;
        const expo = p.fEnv * v.fe * 6 + key + this.modAt(10, l1, l2, v, l3) * 6;
        if (expo !== v.expoPrev) {
          v.expoPrev = expo;
          const cut = p.fCut * Math.pow(2, expo);
          filCoefs(v.fco, Math.tan(Math.PI * Math.min(0.47, Math.max(20, cut) / sampleRate)), fMod);
        }
        const g = v.fco.g;
        const res = Math.max(0.35, p.fRes * (1 + this.modAt(11, l1, l2, v, l3)));
        /* DIRECTO no pasa por ningún filtro, y lo tienen los cinco modelos: no
           es una respuesta, es no filtrar. Si el modelo no tiene la respuesta
           elegida —el 303 sólo da paso bajo— cae al paso bajo, que es la que
           tienen todos, igual que hace Modulor. */
        let ft = Math.round(p.fType);
        if (!RD_FMOD_OK[fMod][ft]) ft = 0;
        if (ft === 3) { /* DIRECTO: la señal sigue como está */ }
        else if (fMod === 0) {
          const kk = 1 / res;
          const a1 = 1 / (1 + g * (g + kk)), a2 = g * a1, a3 = g * a2;
          const v3 = s - v.ic[1], v1 = a1 * v.ic[0] + a2 * v3, v2 = v.ic[1] + a2 * v.ic[0] + a3 * v3;
          v.ic[0] = 2 * v1 - v.ic[0]; v.ic[1] = 2 * v2 - v.ic[1];
          s = ft === 0 ? v2 : ft === 1 ? (s - kk * v1 - v2) : v1 * 2;
        } else {
          /* La resonancia de Raids es una Q de 0,35 a 14 y los modelos la
             quieren de 0 a 1: se reparte el recorrido del mando tal cual, que es
             lineal, así que el mando sigue significando lo mismo —poca abajo y
             mucha arriba— y al fondo las escaleras se disparan.
             SIN EMPUJE, que es lo que se pidió: `drive` a 1 deja la saturación
             propia de cada modelo y nada más encima. */
          const r01 = Math.max(0, Math.min(1, (res - 0.35) / 13.65));
          // el orden de Raids es bajo, alto, banda; el de la casa, bajo, banda, alto
          s = filAnalog(v.ic, s, v.fco, r01, ft === 1 ? 2 : ft === 2 ? 1 : 0, 1, fMod, true);
        }

        if (fxPre === 1 && mixV > 1e-4) s = s + (wv - s) * mixV;   // pre VCA: filtrado ya, sin envolvente todavía
        L += s * v.ea * v.vel;
      }
      // --- sección Warps, después del filtro y sobre la mezcla ---
      if (ref && !fxDentro) {
        const mix = p.fxOn > 0.5 ? clampu(p.fxMix + this.modAt(15, l1, l2, ref, l3)) : 0;
        if (mix > 1e-4) {
          const alg = clampu(p.fxAlg + this.modAt(13, l1, l2, ref, l3));
          const tim = clampu(p.fxTim + this.modAt(14, l1, l2, ref, l3));
          const gA2 = this.ampA.gains(p.fxLv1), gB2 = this.ampB.gains(p.fxLv2);
          const ma = this.ampA.process(LA, p.fxLv1, 1, gA2);
          const mb = this.ampB.process(LB, p.fxLv2, 1, gB2);
          let w = 0;
          if (this.wpx() && this.fxH) w = this.wpPaso(this.fxH, ma, mb, alg, tim);
          if (!(this.fxH && this.wx)) {
            this.fxUp1.process(ma, this.fxB1, 0);
            this.fxUp2.process(mb, this.fxB2, 0);
            for (let z = 0; z < WP_OS; z++) this.fxT[z] = wpProcessList(alg, this.fxB1[z], this.fxB2[z], tim, RD_WPLIST);
            w = this.fxDn.process(this.fxT, 0);
          }
          L = L + (w - L) * mix;
        }
      }
      let y = Math.tanh(L * gOut * 0.55 * (1 + this.modAt(12, l1, l2, ref || this.v[0], l3)));
      if (kill > 0) {
        y *= kill / this.killN;
        if (--kill === 0) { this.v.forEach(x => { x.on = false; x.ea = 0; }); }
      }
      for (let c = 0; c < out.length; c++) out[c][i] = y;
    }
    this.kill = kill;
    return true;
  }
}
function clampu(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
/* El módulo de Warps de este Raids (null: el JavaScript). */
RaidsProcessor.prototype.wpx = function () {
  if (this.wx === undefined) { this.wx = wpInstancia(); this.fxH = this.wx ? this.wx.rdwp_nuevo() : 0; }
  return this.wx;
};
/* Subida ×6, `wpProcessList` con RD_WPLIST ×6 y bajada, en el módulo. El
   fundido (algoritmo 0) lleva el seno y el coseno del timbre: se calculan
   aquí, sólo si el mando cae en su tramo. Si el módulo cae, NaN y se apaga:
   quien llama sigue por el JavaScript. */
RaidsProcessor.prototype.wpPaso = function (h, a, b, alg, tim) {
  let xs = 0, xc = 0;
  if (alg * 4 < 1) { const t = tim * 1.5707963267948966; xs = Math.sin(t); xc = Math.cos(t); }
  try { return this.wx.rdwp_paso(h, a, b, alg, tim, xs, xc); } catch (e) { this.wx = null; return NaN; }
};
registerProcessor('raids-proc', RaidsProcessor);

