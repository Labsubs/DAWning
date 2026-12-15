/* ============================================================================
   SURGEON · sintetizador FM de 4 operadores
   Inspirado en el planteamiento del Digitone: cuatro operadores (C, A, B1, B2),
   ocho algoritmos, dos envolventes de modulación con nivel final sostenido,
   morfología de onda global y realimentación. Los algoritmos son propios, no
   una copia de los del Digitone.
   Va entero en el worklet porque la realimentación exige realimentar muestra a
   muestra, y el grafo nativo de Web Audio no baja de un bloque de 128.
   ========================================================================== */
const SG_T = 2048, SG_M = SG_T - 1;
const SG_ENV = [0, 0, 0];   // salida reutilizada de modEnv: [valor, etapa, t]
/* SG_RATIOS y sgRatioFijo se definen en el hilo principal y se inyectan aquí
   arriba al construir el worklet: una sola implementación, sin copias. */
const SG_OPS = 4;                       // 0 = C (portadora), 1 = A, 2 = B1, 3 = B2
/* LOS OPERADORES, SOBREMUESTREADOS (11-oct-2026). Con índices altos la FM de
   cuatro operadores genera bandas laterales muy por encima de Nyquist, y lo
   que se pliega cae entre los armónicos: medido con los niveles de modulación
   sostenidos, la mitad de la energía de un Do4 era ruido aunque la
   realimentación estuviera a cero. Los cuatro operadores corren a ×SG_OS y
   bajan por el diezmador de la casa (`Sobre`) antes del filtro de la voz. */
const SG_OS = 4;

/* Algoritmos: aristas [modulador, portador] siempre con índice descendente,
   así basta recorrer los operadores de 3 a 0 para respetar el orden. */
/* X e Y son los dos extremos del mando Mix. En los cuatro primeros algoritmos
   ambos apuntaban al MISMO operador, así que sx === sy y el mando no hacía
   absolutamente nada: estaba en el panel y era inerte. Ahora Y añade el último
   modulador de la cadena a la salida, que es el uso natural de un mando X/Y en
   un FM de este tipo. Con Mix a 0 —el valor por defecto— el resultado es
   idéntico al de antes, así que ningún patch existente cambia de sonido. */
const SG_ALGOS = [
  { mods: [[3, 2], [2, 1], [1, 0]], fb: 3, x: [0], y: [0, 1] },
  { mods: [[2, 1], [3, 1], [1, 0]], fb: 3, x: [0], y: [0, 1] },
  { mods: [[3, 2], [2, 1], [1, 0], [2, 0]], fb: 3, x: [0], y: [0, 2] },
  { mods: [[1, 0], [2, 0], [3, 0]], fb: 3, x: [0], y: [0, 1] },
  { mods: [[3, 2], [2, 1], [1, 0]], fb: 3, x: [0], y: [1] },
  { mods: [[2, 1], [1, 0], [3, 0]], fb: 3, x: [0], y: [3] },
  { mods: [[1, 0], [3, 2]], fb: 3, x: [0], y: [2] },
  { mods: [[1, 0]], fb: 1, x: [0, 2], y: [1, 3] }
];

const SG_DEF = {
  algo: 0, ratC: 1, ratA: 1, ratB1: 2, ratB2: 3, ratFijo: 1,
  fA: 0.002, fD: 0.4, fS: 0.2, fR: 0.3, fEnvProp: 1,
  harm: 0, dtun: 0, fdbk: 0, mix: 0,
  aAtk: 0.002, aDec: 0.35, aEnd: 0.15, aLev: 0.6,
  bAtk: 0.002, bDec: 0.6, bEnd: 0.05, bLev: 0.4,
  ampA: 0.003, ampD: 0.3, ampS: 0.7, ampR: 0.35,
  fType: 0, fCut: 14000, fRes: 0.7, fEnv: 0,
  /* Tres LFOs y una matriz de cuatro ranuras, con la misma forma que los de
     Raids: mismos nombres de parámetro, mismos orígenes y la misma manera de
     compilar las rutas. Un patch que no use ninguna ranura no paga nada,
     porque `hayRutas` corta antes de calcular un solo LFO. */
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4,
  l2s: 1, l2r: 0.5, l2sy: 0, l2dv: 6,
  l3s: 0, l3r: 0.1, l3sy: 0, l3dv: 0,
  m1s: 0, m1d: 0, m1a: 0,
  m2s: 0, m2d: 0, m2a: 0,
  m3s: 0, m3d: 0, m3a: 0,
  m4s: 0, m4d: 0, m4a: 0,
  m5s: 0, m5d: 0, m5a: 0,
  m6s: 0, m6d: 0, m6a: 0,
  m7s: 0, m7d: 0, m7a: 0,
  m8s: 0, m8d: 0, m8a: 0,
  m1x: 3, m2x: 3, m3x: 3, m4x: 3, m5x: 3, m6x: 3, m7x: 3, m8x: 3,   // ×1 (RD_MULT_UNO, que va detrás)
  glide: 0, vol: -12, bpm: 120
};

/* RANURAS DE LA MATRIZ. Eran cuatro y son ocho desde el 16-sep-2026, a
   petición de Lord Labsubs. Vive aquí, en el worklet, y en la interfaz hay un
   literal que tiene que valer lo mismo: `probar_matriz` lo comprueba leyendo
   los dos. Subirlo no cuesta nada mientras las ranuras nuevas estén a cero —
   `compilarMatriz` las descarta antes de tocar el hilo de audio. */
const RV_RANURAS = 8;

/* Destinos de la matriz de Surgeon. Los índices son datos guardados: se añaden
   siempre AL FINAL y no se reordenan.
   No está `harm` a propósito: mover ese mando reconstruye la tabla de onda
   entera, y hacerlo por muestra no es una modulación, es un incendio. */
const SG_D_TONO = 1, SG_D_RC = 2, SG_D_RA = 3, SG_D_RB1 = 4, SG_D_RB2 = 5,
  SG_D_DTUN = 6, SG_D_FDBK = 7, SG_D_MIX = 8, SG_D_ALEV = 9, SG_D_BLEV = 10,
  SG_D_FCUT = 11, SG_D_FRES = 12,
  SG_D_FA = 13, SG_D_FD = 14, SG_D_FS = 15, SG_D_FR = 16,
  SG_D_AA = 17, SG_D_AD = 18, SG_D_AS = 19, SG_D_AR = 20,
  SG_D_ADEC = 21, SG_D_BDEC = 22, SG_D_VOL = 23,
  SG_D_L1R = 24, SG_D_L2R = 25, SG_D_L3R = 26;
/* Divisiones rítmicas del LFO, las mismas que en Raids */
const SG_DIV = [16, 8, 4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];

/* Tablas base, calculadas una sola vez al cargar el worklet.
   La onda de Surgeon es una mezcla lineal entre seno puro y una serie armónica
   que NO depende de la cantidad, solo de su signo: hay exactamente dos series
   posibles. Antes sgBuildWave rehacía los 16 armónicos sobre 2049 muestras
   —unos 33 000 Math.sin— dentro de port.onmessage, es decir en el hilo de
   render, y el mando emite un mensaje por cada pointermove: arrastrar Harm
   disparaba del orden de cien reconstrucciones por segundo. Ahora es una
   interpolación entre tablas ya hechas, con las mismas operaciones en el mismo
   orden, así que el resultado es idéntico bit a bit. */
// arrays normales (float64): la aritmética debe ocurrir en la misma precisión
// que el cálculo original, y solo el guardado final en `w` redondea a float32
const SG_SENO = new Array(SG_T + 1);
const SG_RICO = [new Array(SG_T + 1), new Array(SG_T + 1)];   // [0] todos, [1] impares
for (let odd = 0; odd < 2; odd++) {
  for (let i = 0; i <= SG_T; i++) {
    const x = i / SG_T * 2 * Math.PI;
    let rich = 0, norm = 0;
    for (let k = 1; k <= 16; k++) {
      if (odd && k % 2 === 0) continue;
      const a = 1 / k;
      rich += a * Math.sin(k * x); norm += a;
    }
    SG_RICO[odd][i] = rich / norm;
    if (!odd) SG_SENO[i] = Math.sin(x);
  }
}
function sgBuildWave(harm, destino) {
  // harm > 0 añade toda la serie (brillante); harm < 0 solo impares (hueco)
  const w = destino || new Float32Array(SG_T + 1);
  const rico = SG_RICO[harm < 0 ? 1 : 0], amt = Math.min(1, Math.abs(harm));
  for (let i = 0; i <= SG_T; i++) w[i] = SG_SENO[i] * (1 - amt) + rico[i] * amt;
  return w;
}

/* ==== EXPRESIÓN POR NOTA EN LAS VOCES (MPE) ====
   Lo que comparten los instrumentos de matriz para la expresión por nota (ver
   EXPRESIÓN POR NOTA en la interfaz): el mensaje {t:'x', f, id, k, v} pone
   en la voz de la nota `id` su inflexión (k 'b', de −1 a 1), su
   deslizamiento ('s') o su presión ('p', las dos de 0 a 1). Cada voz guarda
   el valor que llega (xb, xs, xp) y el que suena (xbs, xss, xps), alisado:
   la inflexión en 2 ms —es tono, y un escalón de tono se oye— y las otras
   dos en 4 ms. Lo mismo que Modulor, que lo hace en su propio bucle.
   La inflexión mueve el tono de la voz con el Rango MPE (`mpr`, en
   semitonos, 48 de fábrica: un proyecto viejo no lo trae y vale 48). Las
   tres son además orígenes de la matriz, al FINAL de la lista de cada
   instrumento porque el índice se guarda en los proyectos: la inflexión
   bipolar, de −1 a 1, y las otras dos de 0 a 1. */
let MPE_SR = 0, MPE_KB = 0, MPE_KC = 0;
function mpeKs() {
  if (MPE_SR !== sampleRate) {
    MPE_SR = sampleRate;
    MPE_KB = 1 - Math.exp(-1 / (0.002 * sampleRate));
    MPE_KC = 1 - Math.exp(-1 / (0.004 * sampleRate));
  }
}
function mpeVozCero(v) { v.xb = 0; v.xs = 0; v.xp = 0; v.xbs = 0; v.xss = 0; v.xps = 0; }
function mpeVozX(vs, e) {
  const kx = e.k === 'b' ? 'xb' : e.k === 's' ? 'xs' : e.k === 'p' ? 'xp' : null;
  if (kx) for (let i = 0; i < vs.length; i++) if (vs[i].id === e.id) vs[i][kx] = +e.v || 0;
}
/* Una muestra de alisado. Sin expresión, tres comparaciones y nada más. */
function mpeVozPaso(v) {
  if (v.xbs === v.xb && v.xss === v.xs && v.xps === v.xp) return;
  mpeKs();
  v.xbs += (v.xb - v.xbs) * MPE_KB; if (Math.abs(v.xb - v.xbs) < 1e-7) v.xbs = v.xb;
  v.xss += (v.xs - v.xss) * MPE_KC; if (Math.abs(v.xs - v.xss) < 1e-7) v.xss = v.xs;
  v.xps += (v.xp - v.xps) * MPE_KC; if (Math.abs(v.xp - v.xps) < 1e-7) v.xps = v.xp;
}
/* `m` muestras de golpe, para los que calculan la voz por tramos. Devuelve
   si se ha movido la inflexión: el que rehace sus giros sólo cuando cambia
   el tono lo necesita saber. */
function mpeVozTramo(v, m) {
  if (v.xbs === v.xb && v.xss === v.xs && v.xps === v.xp) return false;
  mpeKs();
  const kb = 1 - Math.pow(1 - MPE_KB, m), kc = 1 - Math.pow(1 - MPE_KC, m), b0 = v.xbs;
  v.xbs += (v.xb - v.xbs) * kb; if (Math.abs(v.xb - v.xbs) < 1e-7) v.xbs = v.xb;
  v.xss += (v.xs - v.xss) * kc; if (Math.abs(v.xs - v.xss) < 1e-7) v.xss = v.xs;
  v.xps += (v.xp - v.xps) * kc; if (Math.abs(v.xp - v.xps) < 1e-7) v.xps = v.xp;
  return v.xbs !== b0;
}
/* El origen de matriz: 0 la inflexión, 1 el deslizamiento, 2 la presión. */
function mpeVozFuente(v, k) { return !v ? 0 : k === 0 ? v.xbs || 0 : k === 1 ? v.xss || 0 : k === 2 ? v.xps || 0 : 0; }
/* Y el 3, el PEDAL DE SOSTENIDO (CC 64), de 0 a 1: no es de la voz sino del
   procesador entero —lo deja el envoltorio en `__susS`—, así que vale también
   donde la matriz se lee sin voz (la velocidad de un LFO). */
function mpeFuente(pr, v, k) { return k === 3 ? pr.__susS || 0 : mpeVozFuente(v, k); }
/* El Rango MPE en OCTAVAS por unidad de inflexión. */
function mpeRangoW(p) { return (p.mpr == null ? 48 : +p.mpr) / 12; }
/* Lo que la inflexión multiplica a la frecuencia de la voz. */
function mpeTonoX(v, p) { return v.xbs ? Math.pow(2, v.xbs * mpeRangoW(p)) : 1; }
/* Los samplers no tienen matriz: el deslizamiento y la presión van a destinos
   fijos, cada uno con su Cantidad (`mps` y `mpp`, de 0 a 100). La presión
   BAJA el volumen desde arriba —sin presión, la voz a (1 − Cantidad)—, así
   que de fábrica está a 0: una nota sin curva no tiene presión, y con la
   Cantidad puesta sonaría más floja. El deslizamiento, a 50. */
function mpeCantS(p) { return Math.max(0, Math.min(1, (p.mps == null ? 50 : +p.mps) / 100)); }
function mpeVozGan(v, p) {
  const a = Math.max(0, Math.min(1, (+p.mpp || 0) / 100));
  return a ? 1 - a + a * v.xps : 1;
}
/* CHOMPLER: la expresión de la voz, muestra a muestra, sólo si su nota la trae
   (`xOn`). Deja en la voz el factor de tono (`xt`), el de volumen (`xg`) y, si
   ha llegado algún deslizamiento (`xsOn`), el coeficiente de su paso bajo:
   cerrado hasta 8 octavas por debajo de 20 kHz con el deslizamiento a 0 y la
   Cantidad al 100 %, abierto del todo con el deslizamiento a 1. Recalcula la
   tangente sólo si el corte se ha movido más de un 0,1 %. */
function mpeChPaso(v) {
  mpeVozPaso(v);
  const P = v.P;
  v.xt = mpeTonoX(v, P);
  v.xg = mpeVozGan(v, P);
  if (v.xsOn) {
    const fc = Math.min(sampleRate * 0.45, 20000 * Math.pow(2, -(1 - v.xss) * 8 * mpeCantS(P)));
    if (Math.abs(fc - v.xfc) > fc * 1e-3) { v.xfc = fc; v.xfg = Math.tan(Math.PI * fc / sampleRate); }
  }
}
/* El paso bajo de dos polos de la voz (SVF de Simper, Q 0,707), en los dos
   canales. Su estado va en `v.xf`: [ic1 L, ic2 L, ic1 R, ic2 R]. */
function mpeChFiltro(v, o2) {
  const g = v.xfg, a1 = 1 / (1 + g * (g + 1.4142135623730951)), a2 = g * a1, a3 = g * a2, f = v.xf;
  for (let c = 0; c < 2; c++) {
    const i = 2 * c, x = o2[c], v3 = x - f[i + 1];
    const v1 = a1 * f[i] + a2 * v3, w = f[i + 1] + a2 * f[i] + a3 * v3;
    f[i] = 2 * v1 - f[i]; f[i + 1] = 2 * w - f[i + 1];
    o2[c] = w;
  }
}
function mpeChCero(v) {
  mpeVozCero(v); v.xOn = false; v.xsOn = false; v.xt = 1; v.xg = 1;
  v.xfc = 0; v.xfg = 1; if (v.xf) v.xf.fill(0); else v.xf = new Float64Array(4);
}

class SgVoice {
  constructor() {
    this.ph = new Float32Array(SG_OPS);
    this.prev = new Float32Array(SG_OPS);
    this.prev2 = new Float32Array(SG_OPS);     // la salida de hace dos muestras: ver la realimentación
    this.so = new Sobre(SG_OS); this.bOs = new Float32Array(SG_OS);
    this.active = false; this.id = null; this.age = 0;
    this.freq = 440; this.tgt = 440; this.vel = 1; mpeVozCero(this);
    this.gN = 0; this.gStep = 1;               // portamento: pasos que faltan y razón por muestra
    this.ea = 0; this.eaS = 0; this.eaT = 0;   // envolvente A: valor, etapa, tiempo
    this.eb = 0; this.ebS = 0; this.ebT = 0;
    this.amp = 0; this.ampS = 0; this.ampT = 0;
    // envolvente propia del filtro, independiente de la de amplitud
    this.fe = 0; this.feS = 0; this.feT = 0;
    this.ic1 = 0; this.ic2 = 0;
    this.note = 60;                            // origen «Nota» de la matriz
    // memoria del corte: se recalcula el tan sólo cuando el exponente cambia
    this.expoPrev = NaN; this.g2Prev = 0;
  }
}

/* ---- Surgeon en WebAssembly (rendimiento B3, 10-dic-2026) ----
   `_fuentes/sg-wasm` (Rust): el núcleo de cada voz —los cuatro operadores a
   ×4 y la bajada del Sobre(4)—, las mismas cuentas en el mismo orden. Una
   instancia por procesador; sin WebAssembly, o con `globalThis.DAWNING_SG_JS`,
   null: el JavaScript. Rehacer el base64: `_fuentes/sg-wasm/hacer.sh poner`. */
