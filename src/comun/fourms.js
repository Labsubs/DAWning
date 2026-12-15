/* ============================================================================
   FOURMS · las escalas, compartidas entre la interfaz y el worklet
   Las treinta escalas de fábrica del Ensemble Oscillator de 4ms Company y
   Matthias Puech (`quantizer.hh`), en sus tres bancos: DOCE semitonos,
   OCTAVA —armónicos, pitagóricas, justas y temperamentos de N notas— y
   LIBRE —las que no se repiten en la octava—. Cada escala empieza en 0 y su
   último valor es su PERIODO: la escala se repite cada tantos semitonos, que
   en las libres no son doce. Viven aquí, en el hilo principal, y viajan al
   worklet por `WORKLET_SRC`: el visor y el motor leen la misma lista.
   ========================================================================== */
const FMS_ESCALAS = [
  // DOCE
  [0, 12], [0, 7, 12], [0, 4, 7, 12], [0, 3, 7, 12], [0, 3, 5, 7, 12],
  [0, 3, 5, 10, 12], [0, 1, 5, 8, 12], [0, 7], [0, 3, 5, 7], [0, 1],
  // OCTAVA
  [0, 7.0195500086, 12],
  [0, 3.86313714, 7.01955001, 9.68825906, 12],
  [0, 2.03910002, 3.86313714, 5.51317942, 7.01955001, 8.40527662, 9.68825906, 10.88268715, 12],
  [0, 7.0195500086, 15.86313713, 21.68825906, 26.03910001, 29.51317942, 32.40527661, 34.88268714, 36],
  [0, 4.98044999, 7.01955001, 12],
  [0, 2.03910002, 4.98044999, 7.01955001, 9.05865003, 12],
  [0, 4.98044999, 7.01955001, 8.84358713, 12],
  [0, 3.86313714, 4.98044999, 7.01955001, 8.84358713, 9.68825906, 12],
  [0, 2.4, 4.8, 7.2, 9.6, 12],
  [0, 1.71428571, 3.42857143, 5.14285714, 6.85714286, 8.57142857, 10.28571429, 12],
  // LIBRE
  [0, 7.0195500086], [0, 2], [0, 1, 3], [0, 2, 3, 4], [0, 1, 2, 5, 6],
  [0, 1.46304231, 2.92608462, 4.38912693, 5.85216923, 7.31521154, 8.77825385, 10.24129616,
    11.70433847, 13.16738078, 14.63042308, 16.09346539, 17.5565077, 19.01955001],
  [0, 8.77825385, 14.63042308, 19.01955001],
  [0, 5.85216923, 14.63042308, 19.01955001],
  [0, 0.78], [0, 0.638]
];
/* Una altura por la escala: las dos notas de la escala entre las que cae y
   cuánto de una a la otra —`Scale::Process` del original, con su truco de
   ALTERNAR cuál es la primera en cada tramo, para que el fundido de un par de
   osciladores no salte al cruzar una nota—. Escribe en `o` y no devuelve un
   array: se llama dieciséis veces por voz y por bloque. */
function fmsEscala(sc, pitch, o) {
  const n = sc.length, max = sc[n - 1];
  const oct = Math.floor(pitch / max), octs = oct * max, semi = pitch - octs;
  let lo = 0, hi = n - 1;
  while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (semi < sc[mid]) hi = mid; else lo = mid; }
  let p1 = sc[lo] + octs, p2 = sc[lo + 1] + octs, cf = (semi - sc[lo]) / (sc[lo + 1] - sc[lo]);
  if ((lo + oct * (n + 1)) & 1) { const t = p1; p1 = p2; p2 = t; cf = 1 - cf; }
  o[0] = p1; o[1] = p2; o[2] = cf;
  return o;
}
/* TONGEN · constantes compartidas: los compases de un barrido y lo que
   lleva cada ruido a la potencia de un seno de su nivel (medido: un minuto de
   cada uno con la semilla del worklet). */
const TG_CMP_N = [1, 2, 4, 8, 16];
const TG_K = [1.2244, 0.39962, 12.2533, 0.67495, 0.86586];
/* ============================================================================
   JUPITER · lo que comparten la interfaz y el worklet
   La distorsión multibanda de cuatro bandas (banner JUPITER del worklet y de
   la ficha). Viaja al worklet por `WORKLET_SRC`, como las latencias de Maxim:
   cada cuenta es UNA.
   · `satCurvaY(t, k, x)` — la curva de Saturn en un punto. `t` es la curva
     (0 SOFT, 1 TAPE, 2 HARD, 3 FOLD, el orden de `SAT_CURVAS`; lo que no es
     ninguna, TAPE) y `k` el Drive ya pasado a su escala, Drive · 24 + 0,1.
     Con ella llena `curveFor` la tabla del WaveShaper de Saturn, y con ella
     suena una banda de Jupiter que lleve Saturn —allí sin tabla, a ×4—. La
     entrada se sujeta a ±1, que es lo que hace el WaveShaper fuera de su
     tabla.
   · `JUP_TIPOS` — los tipos de distorsión de una banda: [familia, número
     dentro de ella]. Familias: 0 Saturn, 1 RetrAmp, 2 Uranus, 3 MyCrush. EL
     ÍNDICE ES LO QUE GUARDA EL PROYECTO: uno nuevo va AL FINAL. RetrAmp son
     cinco porque su VÁLVULA son dos, MODERNA y CLÁSICA, y MyCrush dos,
     REDONDEO y TRUNCADO. Los nombres son del panel (`JUP_NOMBRES`).
   · `jupMapa(fam, a, b, o)` — de los dos mandos de una banda, de 0 a 100, a lo
     que recibe el motor de su familia, en SUS unidades: el Drive de Saturn de
     0 a 1; la Ganancia de RetrAmp de −12 a +30 dB y el Nivel de su válvula de
     −30 a +20; el Empuje y el Sesgo de Uranus en tanto por ciento; los Bits
     de MyCrush de 1 a 16 y su Muestreo de 500 Hz a 48 kHz en escala
     logarítmica, como su mando. Los ceros de RetrAmp se escriben como
     (a − a0)·paso para que el 0 dB de fábrica sea un cero EXACTO. Escribe en
     `o`: el worklet la llama al recibir un mando y el panel al escribir la
     cifra, y lo que se lee es lo que suena.
   · `jupCortes(c1, c2, c3, sr, o)` — los tres cruces de verdad: ordenados y
     separados un 5 % como mínimo —manda el de abajo—, como los de EQDyn. Los
     usan el motor y el visor, así que la raya se dibuja donde corta.
   ========================================================================== */
const SAT_CURVAS = ['soft', 'tape', 'hard', 'fold'];
function satCurvaY(t, k, x) {
  x = x < -1 ? -1 : x > 1 ? 1 : x;
  if (t === 0) return Math.tanh(x * k);
  if (t === 2) { const y = x * (1 + k); return y < -1 ? -1 : y > 1 ? 1 : y; }
  if (t === 3) return Math.sin(x * (1 + k * 0.6) * Math.PI * 0.5);
  return (1 + k) * x / (1 + k * Math.abs(x));
}
const JUP_TIPOS = (() => {
  const l = [];
  for (let s = 0; s < 4; s++) l.push([0, s]);
  for (let s = 0; s < 5; s++) l.push([1, s]);
  for (let s = 0; s < 12; s++) l.push([2, s]);
  for (let s = 0; s < 2; s++) l.push([3, s]);
  return l;
})();
function jupMapa(f, a, b, o) {
  a = +a; b = +b;
  a = a > 0 ? (a < 100 ? a : 100) : 0;
  b = b > 0 ? (b < 100 ? b : 100) : 0;
  if (f === 0) { o.x = a / 100; o.y = 0; }
  else if (f === 1) { o.x = (a - 200 / 7) * 0.42; o.y = (b - 60) * 0.5; }
  else if (f === 2) { o.x = a; o.y = b; }
  else { o.x = 1 + Math.round(a * 0.15); o.y = 500 * Math.pow(96, b / 100); }
  return o;
}
function jupCortes(c1, c2, c3, sr, o) {
  const tope = sr * 0.45;
  o[0] = Math.max(21, Math.min(tope, +c1 || 120));
  o[1] = Math.max(o[0] * 1.05, Math.min(tope, +c2 || 1000));
  o[2] = Math.max(o[1] * 1.05, Math.min(tope, +c3 || 6000));
  return o;
}
/* ============================================================================
   ALIGN · lo que comparten la interfaz y el worklet
   `ALN_N`: la mitad del interpolador de fracción de muestra —un sinc de
   2·ALN_N coeficientes con ventana de Kaiser—; es también la latencia mínima,
   porque el interpolador necesita ALN_N − 1 muestras por delante.
   `ALN_RANGOS`: lo que puede ADELANTAR cada posición de RANGO, en ms. La
   latencia que se declara es eso más ALN_N, y la misma cuenta dimensiona el
   retardo del worklet: si no casaran, la pista quedaría corrida una muestra.
   ========================================================================== */
const ALN_N = 32, ALN_RANGOS = [0, 5, 20, 100];
function alnLatencia(r, sr) {
  return Math.round(ALN_RANGOS[Math.max(0, Math.min(3, Math.round(+r) || 0))] * (sr || 48000) / 1000) + ALN_N;
}
/* ============================================================================
   EXTINSERT · la latencia, la misma cuenta a los dos lados
   La ida y vuelta medida (`lms`, en ms, con decimales) redondeada a la
   muestra, más el AJUSTE, entre 0 y un segundo. La declara la ficha y con
   ella retrasa el worklet lo seco: si no casaran, la MEZCLA sumaría a
   destiempo.
   ========================================================================== */
function extLatencia(lms, aj, sr) {
  sr = sr || 48000;
  return Math.max(0, Math.min(Math.round(sr), Math.round((+lms || 0) * sr / 1000) + Math.round(+aj || 0)));
}
/* ============================================================================
   VAMP · lo que comparten la interfaz y el worklet
   El ampli de guitarra de Vamp (banner VAMP · el ampli del worklet, y la
   ficha). Viaja al worklet por `WORKLET_SRC`, como lo de Jupiter: el visor
   dibuja la misma pila de tono que suena, y la ficha y el motor leen el mismo
   modelo.
   · `VAMP_MODELOS` — los cuatro del conmutador MODELO; EL ÍNDICE ES LO QUE
     GUARDA EL PROYECTO, uno nuevo va AL FINAL. El 0, SÓLO BAFLE, no tiene
     ampli. Cada uno: sus etapas de previo —`d`, cuánto empuja la etapa a su
     triodo; `b`, el sesgo; `hp`, el acoplo de delante (paso alto de un polo);
     `lp`, la caída de Miller; `cat`, [Hz, ganancia] del estante de graves de
     un cátodo sin condensador—, delante de cuál va GANANCIA (`gan`, la
     posición del potenciómetro en la cadena, y su recorrido en dB), la pila
     de tono (`pila`: C1, C2, C3, R1, R2, R3, R4, como en el artículo de Yeh y
     Smith) y la potencia (`vol`, el recorrido de VOLUMEN en dB: lo que se
     empuja a la potencia, igualado el nivel del previo; `caida`, cuánto cede
     la fuente).
   · `vampPila(M, gra, med, agu, fs, o)` — la pila FMV discretizada por la
     bilineal a `fs`: escribe en `o` [B0, B1, B2, B3, A1, A2, A3], ya
     divididos por A0 y con la ganancia que deja el máximo de la curva, con los
     tres mandos a 5, en 0 dB (`vampPilaRef`). Los mandos van de 0 a 10.
   · `vampPilaMag(M, gra, med, agu, f)` — su magnitud ANALÓGICA en `f`, con
     la misma ganancia: la que dibuja el visor y contra la que se prueba.
   ========================================================================== */
const VAMP_MODELOS = [
  null,
  /* AMERICANO — a la manera de un Bassman 5F6-A o un Twin: dos triodos con
     mucho margen, la pila de Fender y dos 6L6 con rectificador de válvula. */
  { n: 'AMERICANO',
    etapas: [
      { d: 0.6, b: 0.12, hp: 20, lp: 16000, cat: null },
      { d: 5, b: 0.18, hp: 20, lp: 9000, cat: null }],
    gan: [1, -34, 0],
    pila: [250e-12, 20e-9, 20e-9, 250e3, 1e6, 25e3, 56e3],
    vol: [-10, 16], caida: 0.35 },
  /* BRITÁNICO — a la manera de un JCM800 2203: tres triodos en cascada, el
     segundo sin condensador de cátodo —menos graves, más sesgo, más
     asimétrico—, la pila de Marshall y dos EL34. */
  { n: 'BRITÁNICO',
    etapas: [
      { d: 0.8, b: 0.12, hp: 30, lp: 18000, cat: null },
      { d: 8, b: 0.55, hp: 60, lp: 9000, cat: [400, 0.4] },
      { d: 3.5, b: 0.2, hp: 15, lp: 12000, cat: null }],
    gan: [1, -32, 0],
    pila: [470e-12, 22e-9, 22e-9, 220e3, 1e6, 22e3, 33e3],
    vol: [-10, 15], caida: 0.2 },
  /* MODERNO — alta ganancia: cuatro triodos, con un paso alto entre etapas
     que aprieta los graves antes de saturar, la pila detrás del previo y una
     potencia apretada, con poca caída. */
  { n: 'MODERNO',
    etapas: [
      { d: 2, b: 0.12, hp: 40, lp: 16000, cat: null },
      { d: 8, b: 0.35, hp: 160, lp: 8000, cat: [300, 0.5] },
      { d: 6, b: 0.45, hp: 120, lp: 7000, cat: null },
      { d: 3, b: 0.2, hp: 30, lp: 9000, cat: null }],
    gan: [1, -30, 0],
    pila: [470e-12, 20e-9, 20e-9, 250e3, 1e6, 25e3, 47e3],
    vol: [-12, 12], caida: 0.08 }
];
/* Los coeficientes analógicos de la pila FMV, H(s) = (b1·s + b2·s² + b3·s³) /
   (1 + a1·s + a2·s² + a3·s³), de Yeh y Smith (DAFx-06), con t, m y l de 0 a 1
   y el de graves logarítmico: l = e^{3,4·(L − 1)}. */
function vampPilaPoli(M, gra, med, agu) {
  const [C1, C2, C3, R1, R2, R3, R4] = M.pila;
  const cl = v => { v = +v / 10; return v > 0 ? (v < 1 ? v : 1) : 0; };
  const t = cl(agu), m = cl(med), l = Math.exp((cl(gra) - 1) * 3.4);
  const b1 = t * C1 * R1 + m * C3 * R3 + l * (C1 * R2 + C2 * R2) + (C1 * R3 + C2 * R3);
  const b2 = t * (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4) - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + m * (C1 * C3 * R1 * R3 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * (C1 * C2 * R1 * R2 + C1 * C2 * R2 * R4 + C1 * C3 * R2 * R4)
    + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3)
    + (C1 * C2 * R1 * R3 + C1 * C2 * R3 * R4 + C1 * C3 * R3 * R4);
  const C = C1 * C2 * C3;
  const b3 = l * m * C * (R1 * R2 * R3 + R2 * R3 * R4) - m * m * C * (R1 * R3 * R3 + R3 * R3 * R4)
    + m * C * (R1 * R3 * R3 + R3 * R3 * R4) + t * C * R1 * R3 * R4 - t * m * C * R1 * R3 * R4
    + t * l * C * R1 * R2 * R4;
  const a1 = (C1 * R1 + C1 * R3 + C2 * R3 + C2 * R4 + C3 * R4) + m * C3 * R3 + l * (C1 * R2 + C2 * R2);
  const a2 = m * (C1 * C3 * R1 * R3 - C2 * C3 * R3 * R4 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3) - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3)
    + l * (C1 * C2 * R2 * R4 + C1 * C2 * R1 * R2 + C1 * C3 * R2 * R4 + C2 * C3 * R2 * R4)
    + (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4 + C1 * C2 * R3 * R4 + C1 * C2 * R1 * R3 + C1 * C3 * R3 * R4 + C2 * C3 * R3 * R4);
  const a3 = l * m * C * (R1 * R2 * R3 + R2 * R3 * R4) - m * m * C * (R1 * R3 * R3 + R3 * R3 * R4)
    + m * C * (R3 * R3 * R4 + R1 * R3 * R3 - R1 * R3 * R4) + l * C * R1 * R2 * R4 + C * R1 * R3 * R4;
  return [b1, b2, b3, a1, a2, a3];
}
/* La magnitud analógica sin ganancia de compensación, y la compensación: el
   máximo de 20 Hz a 20 kHz con los tres mandos a 5, en 1/6 de octava. Se
   calcula la primera vez y se guarda en el modelo. */
function vampPilaMag0(M, gra, med, agu, f) {
  const [b1, b2, b3, a1, a2, a3] = vampPilaPoli(M, gra, med, agu);
  const w = 2 * Math.PI * f, w2 = w * w, w3 = w2 * w;
  const nr = -b2 * w2, ni = b1 * w - b3 * w3, dr = 1 - a2 * w2, di = a1 * w - a3 * w3;
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
function vampPilaRef(M) {
  if (M.ref) return M.ref;
  let mx = 0;
  for (let k = 0; k <= 60; k++) mx = Math.max(mx, vampPilaMag0(M, 5, 5, 5, 20 * Math.pow(2, k / 6)));
  M.ref = 1 / mx;
  return M.ref;
}
function vampPilaMag(M, gra, med, agu, f) { return vampPilaRef(M) * vampPilaMag0(M, gra, med, agu, f); }
/* La bilineal, s = c·(1 − z⁻¹)/(1 + z⁻¹) con c = 2·fs, sin prewarping: las
   frecuencias que importan quedan muy por debajo de fs, que en el worklet es
   la de ×4. */
function vampPila(M, gra, med, agu, fs, o) {
  const [b1, b2, b3, a1, a2, a3] = vampPilaPoli(M, gra, med, agu);
  const c = 2 * fs, c2 = c * c, c3 = c2 * c, g = vampPilaRef(M);
  const B0 = b1 * c + b2 * c2 + b3 * c3, B1 = b1 * c - b2 * c2 - 3 * b3 * c3;
  const B2 = -b1 * c - b2 * c2 + 3 * b3 * c3, B3 = -b1 * c + b2 * c2 - b3 * c3;
  const A0 = 1 + a1 * c + a2 * c2 + a3 * c3, A1 = 3 + a1 * c - a2 * c2 - 3 * a3 * c3;
  const A2 = 3 - a1 * c - a2 * c2 + 3 * a3 * c3, A3 = 1 - a1 * c + a2 * c2 - a3 * c3;
  const i = g / A0;
  o[0] = B0 * i; o[1] = B1 * i; o[2] = B2 * i; o[3] = B3 * i;
  o[4] = A1 / A0; o[5] = A2 / A0; o[6] = A3 / A0;
  return o;
}
