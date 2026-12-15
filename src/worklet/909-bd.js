/* ============================================================================
   909 BD · el bombo del kit de TR-909 de BasicBeat (DAWning)
   ----------------------------------------------------------------------------
   La receta de la 909, y son dos cosas nada más:
   · un SENO que barre de golpe hacia abajo —de 230 a 47 Hz en 50 ms en la
     máquina— sobre una caída larga. Ese barrido es todo el golpe: por eso el
     bombo de la 909 pega donde el de la 808 sólo pesa.
   · un CLIC de ruido con paso alto a 3 kHz encima del ataque, de unos diez
     milisegundos. Es lo que hace que se oiga en una mezcla llena.

   Frente al bombo de la 808 (que aquí lo cubre el Bass Drum de Peaks): más
   barrido —×4,9 contra ×2,3—, menos cola y un clic más agudo y marcado.

   Los mandos: Tono es la frecuencia a la que acaba el barrido (30–90 Hz, la
   máquina en 47), Barrido cuánto arranca por encima (×1 a ×12; a ×1 no hay
   barrido y queda un seno pelado), Decay la cola —lineal, el 100 % son 3 s— y
   Clic el ruido del ataque, que sube de nivel y se alarga a la vez, como el
   mando de ataque del aparato. El barrido se queda en los 50 ms de la 909.
   ========================================================================== */
const PKD_BD9_BARRIDO = 0.05;                  // lo que tarda el barrido, como en la máquina
/* Calibrado contra el Bass Drum de Peaks con los mandos de fábrica de los dos:
   mismo pico, para que cambiar de modelo no obligue a recolocar el nivel. */
const PKD_BD9_GAN = 0.82;
class PkdBombo909 {
  constructor() {
    this.fase = 0; this.f = 0; this.t = 0;   // fase del seno, su frecuencia y muestras desde el disparo
    this.e = 0; this.ec = 0;                 // envolventes del cuerpo y del clic
    this.z = new Float64Array(2);            // estado del paso alto del clic
    this.r = 0x2545f491 | 0;
    this.reinicia();
  }
  reinicia() { this.fase = 0; this.f = 0; this.t = 0; this.e = 0; this.ec = 0; this.z.fill(0); }
  dormido() { return this.e === 0 && this.ec === 0; }
  ruido() { let x = this.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r = x; return (x >> 8) * 1.1920929e-7; }
  render(out, n, p, gates) {
    const sr = PKD_SR;
    const f1 = PKDM.bd9Tono(p[0]), rel = PKDM.bd9Barrido(p[1]), cl = pkdClamp(PKDM.bd9Click(p[3]), 0, 1);
    const f0 = f1 * rel;
    const tf = Math.max(1, PKD_BD9_BARRIDO * sr);
    // el barrido es exponencial: un factor por muestra y se acabó
    const kf = Math.pow(f1 / f0, 1 / tf);
    const kE = Math.exp(-9.2103 / (Math.max(0.01, PKDM.bd9Dec(p[2])) * sr));      // −80 dB en el decay
    const kC = Math.exp(-9.2103 / ((0.006 + 0.006 * cl) * sr));              // el clic dura 6–12 ms
    const gC = 0.35 + 0.35 * cl;
    /* Paso alto a 3 kHz con Q 0,7, que es el `ruido(..., 'highpass', 3000)` de
       BasicBeat: el mismo recetario RBJ que usa el navegador. */
    const w = TWO_PI * 3000 / sr, sn = Math.sin(w), cs = Math.cos(w);
    const al = sn / (2 * 0.7), a0 = 1 + al;
    const b0 = (1 + cs) / 2 / a0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
    const z = this.z;
    for (let j = 0; j < n; j++) {
      if (gates[j] & PKD_SUBE) { this.fase = 0; this.t = 0; this.f = f0; this.e = 1; this.ec = gC; }
      let y = 0;
      if (this.e > 1e-6) {
        if (this.t < tf) { this.f *= kf; this.t++; } else this.f = f1;
        this.fase += this.f / sr;
        if (this.fase >= 1) this.fase -= 1;
        y = Math.sin(TWO_PI * this.fase) * this.e;
        this.e *= kE;
      } else { this.e = 0; this.fase = 0; }
      // el clic: ruido por el paso alto, forma directa II traspuesta (b1 = −2·b0, b2 = b0)
      if (this.ec > 1e-6) {
        const x = this.ruido();
        const v = b0 * x + z[0];
        z[0] = -2 * b0 * x - a1 * v + z[1]; z[1] = b0 * x - a2 * v + 1e-20;
        y += v * this.ec;
        this.ec *= kC;
      } else { this.ec = 0; z[0] = 0; z[1] = 0; }
      out[j] = y * PKD_BD9_GAN;
    }
  }
}
/* ============================================================================
   Los tres de BasicBeat que faltaban: el Tom de la 808 y el Rimshot y el Ride
   de la 909. Son las mismas recetas de DAWning, con dos diferencias forzadas
   por el sitio: allí cada golpe se monta con nodos de WebAudio y aquí se
   escribe muestra a muestra —los filtros son el mismo recetario RBJ, así que
   la respuesta es la misma—, y las cuadradas van con PolyBLEP porque el
   `square` del navegador viene limitado en banda y una ingenua no.
   ========================================================================== */
/* Ganancias medidas EN RÉGIMEN, no en el primer golpe: el slot entra con un
   fundido al lanzarse, así que el golpe inicial sale más bajo que todos los
   demás y calibrar sobre él deja el modelo alto (al Rimshot le costaba 8 dB).
   El Tom y el Rimshot van a pico, como los demás cuerpos de la familia. El Ride
   no: un plato largo y brillante con el pico de un bombo se OYE mucho más alto,
   así que se iguala por SONORIDAD (ponderación K, ITU-R BS.1770) con los dos
   charles, que son sus parientes en la lista. Eso son 15 dB por debajo de lo
   que pedía la aguja —justo lo que había que bajar el fader a mano—. */
const PKD_T8_GAN = 1.08, PKD_R9_GAN = 1.95, PKD_RD9_GAN = 0.149;
/* Tom · el de la 808: un seno que barre y cae largo, más un golpe corto de ruido de banda
   que es la baqueta. El barrido dura 60 ms fijos, como en la máquina. */
class PkdTom808 {
  constructor() {
    this.fase = 0; this.f = 0; this.t = 0; this.e = 0; this.eb = 0;
    this.z = new Float64Array(2); this.co = new Float64Array(5);
    this.r = 0x6d2b79f5 | 0;
    this.reinicia();
  }
  reinicia() { this.fase = 0; this.f = 0; this.t = 0; this.e = 0; this.eb = 0; this.z.fill(0); }
  dormido() { return this.e === 0 && this.eb === 0; }
  ruido() { let x = this.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r = x; return (x >> 8) * 1.1920929e-7; }
  render(out, n, p, gates) {
    const sr = PKD_SR;
    const f1 = PKDM.t8Tono(p[0]), f0 = f1 * PKDM.t8Barrido(p[1]);
    const tf = Math.max(1, PKD_T8_BARRIDO * sr), kf = Math.pow(f1 / f0, 1 / tf);
    const kE = Math.exp(-9.2103 / (Math.max(0.01, PKDM.t8Dec(p[2])) * sr));
    const kB = Math.exp(-9.2103 / (PKD_T8_BAQ * sr));            // la baqueta dura 20 ms fijos
    const gB = pkdClamp(PKDM.t8Golpe(p[3]), 0, 1);
    pkdBqCoef(this.co, 'bp', PKD_T8_BAQ_HZ, 1, sr);                 // ruido de banda a 900 Hz, Q 1
    const co = this.co, z = this.z;
    for (let j = 0; j < n; j++) {
      if (gates[j] & PKD_SUBE) { this.fase = 0; this.t = 0; this.f = f0; this.e = 0.75; this.eb = gB; }
      let y = 0;
      if (this.e > 1e-6) {
        if (this.t < tf) { this.f *= kf; this.t++; } else this.f = f1;
        this.fase += this.f / sr; if (this.fase >= 1) this.fase -= 1;
        y = Math.sin(TWO_PI * this.fase) * this.e;
        this.e *= kE;
      } else { this.e = 0; this.fase = 0; }
      if (this.eb > 1e-6) { y += pkdBqRun(co, z, this.ruido()) * this.eb; this.eb *= kB; }
      else { this.eb = 0; z[0] = 0; z[1] = 0; }
      out[j] = y * PKD_T8_GAN;
    }
  }
}
/* Rimshot · el de la 909: una cuadrada aguda que barre un pelo y muere en 20 ms, con un
   pellizco de ruido de banda estrecha encima. Todo dura menos de una décima. */
class PkdRim909 {
  constructor() {
    this.fase = 0; this.f = 0; this.t = 0; this.e = 0; this.en = 0;
    this.z = new Float64Array(2); this.co = new Float64Array(5);
    this.r = 0x1f123bb5 | 0;
    this.reinicia();
  }
  reinicia() { this.fase = 0; this.f = 0; this.t = 0; this.e = 0; this.en = 0; this.z.fill(0); }
  dormido() { return this.e === 0 && this.en === 0; }
  ruido() { let x = this.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r = x; return (x >> 8) * 1.1920929e-7; }
  render(out, n, p, gates) {
    const sr = PKD_SR;
    const f1 = PKDM.r9Tono(p[0]), f0 = f1 * PKD_R9_BARRIDO;
    const tf = Math.max(1, PKD_R9_SWEEP * sr), kf = Math.pow(f1 / f0, 1 / tf);
    const dec = Math.max(0.002, PKDM.r9Dec(p[1]));
    const kE = Math.exp(-9.2103 / (dec * sr));
    const kN = Math.exp(-9.2103 / (dec * PKD_R9_NDEC * sr));     // el ruido dura la mitad del cuerpo
    const gN = pkdClamp(PKDM.r9Ruido(p[2]), 0, 1);
    pkdBqCoef(this.co, 'bp', PKDM.r9Filtro(p[3]), 4, sr);
    const co = this.co, z = this.z;
    for (let j = 0; j < n; j++) {
      /* el mando es una MEZCLA: al subir el ruido el cuerpo cede sitio, así que
         de un extremo al otro se va de un golpe de madera a un chasquido */
      if (gates[j] & PKD_SUBE) { this.fase = 0; this.t = 0; this.f = f0; this.e = 0.42 * (1 - 0.4 * gN); this.en = gN * 0.42 * PKD_R9_RUIDO; }
      let y = 0;
      if (this.e > 1e-6) {
        if (this.t < tf) { this.f *= kf; this.t++; } else this.f = f1;
        const inc = this.f / sr;
        y = pkdCuadrada(this.fase, inc) * this.e;
        this.fase += inc; if (this.fase >= 1) this.fase -= 1;
        this.e *= kE;
      } else { this.e = 0; this.fase = 0; }
      if (this.en > 1e-6) { y += pkdBqRun(co, z, this.ruido()) * this.en; this.en *= kN; }
      else { this.en = 0; z[0] = 0; z[1] = 0; }
      out[j] = y * PKD_R9_GAN;
    }
  }
}
/* Ride · el de la 909, el racimo de seis cuadradas desafinadas de la 909 por una ventana
   de paso alto y paso bajo, con ruido mezclado —los platos de aquella máquina
   eran muestras de 6 bits, y ese ruido es lo que las recuerda— y la campana,
   una cuadrada casi fija a 1,8 kHz, por encima. */
class PkdRide909 {
  constructor() {
    this.f6 = new Float64Array(6); this.e = 0; this.ec = 0; this.fc = 0;
    this.zh = new Float64Array(2); this.zl = new Float64Array(2); this.zn = new Float64Array(2);
    this.ch = new Float64Array(5); this.cl = new Float64Array(5); this.cn = new Float64Array(5);
    this.r = 0xb5297a4d | 0;
    this.inc = new Float64Array(6);        // los seis incrementos: se reservan aquí, no en cada bloque
    this.reinicia();
  }
  reinicia() { this.f6.fill(0); this.e = 0; this.ec = 0; this.fc = 0; this.zh.fill(0); this.zl.fill(0); this.zn.fill(0); }
  dormido() { return this.e === 0 && this.ec === 0; }
  ruido() { let x = this.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r = x; return (x >> 8) * 1.1920929e-7; }
  render(out, n, p, gates) {
    const sr = PKD_SR;
    const tn = PKDM.rd9Tono(p[0]);
    const dec = Math.max(0.01, PKDM.rd9Dec(p[1]));
    const kE = Math.exp(-9.2103 / (dec * sr));
    const kC = Math.exp(-9.2103 / (dec * PKD_RD9_CAMP * sr));     // la campana dura menos que el racimo
    const br = pkdClamp(PKDM.rd9Brillo(p[2]), 0, 1);
    const hp = PKD_RD9_HP * Math.pow(2, (br - 0.5) * 2), lp = hp * 3;
    pkdBqCoef(this.ch, 'hp', hp, 1, sr);
    pkdBqCoef(this.cl, 'lp', lp, 1, sr);
    pkdBqCoef(this.cn, 'hp', hp, 0.7, sr);
    const gC = pkdClamp(PKDM.rd9Campana(p[3]), 0, 1);
    const f6 = this.f6, zh = this.zh, zl = this.zl, zn = this.zn;
    const inc = this.inc;
    for (let k = 0; k < 6; k++) inc[k] = PKD_RD9_FRECS[k] * tn / sr;
    const incC = PKD_RD9_CAMPHZ * tn / sr;
    for (let j = 0; j < n; j++) {
      if (gates[j] & PKD_SUBE) { f6.fill(0); this.fc = 0; this.e = 0.3; this.ec = gC * 0.3; }
      let y = 0;
      if (this.e > 1e-6) {
        let s = 0;
        for (let k = 0; k < 6; k++) { s += pkdCuadrada(f6[k], inc[k]); f6[k] += inc[k]; if (f6[k] >= 1) f6[k] -= 1; }
        /* racimo por la ventana, y el ruido por el mismo paso alto: es el
           `mezRuido` de BasicBeat, que es lo que ensucia el plato de la 909 */
        const v = pkdBqRun(this.cl, zl, pkdBqRun(this.ch, zh, s)) + pkdBqRun(this.cn, zn, this.ruido()) * PKD_RD9_RUIDO;
        y = v * this.e;
        this.e *= kE;
      } else if (this.e !== 0) { this.e = 0; zh.fill(0); zl.fill(0); zn.fill(0); }
      if (this.ec > 1e-6) {
        y += pkdCuadrada(this.fc, incC) * this.ec;
        this.fc += incC; if (this.fc >= 1) this.fc -= 1;
        this.ec *= kC;
      } else this.ec = 0;
      out[j] = y * PKD_RD9_GAN;
    }
  }
}


const PKD_NATIVOS = { clap: PkdPalmas, bd909: PkdBombo909, tom808: PkdTom808, rim909: PkdRim909, ride909: PkdRide909 };

/* ---------------------------------------------------------------------------
   El conversor de frecuencia de BouncingGrooves, copiado: sinc con ventana de
   Blackman en una tabla polifásica de 512 fases, que al bajar de frecuencia
   se estira y baja el corte en la misma proporción —de 48 a 44,1 kHz queda en
   20,3 kHz—. Aquí sólo trabaja cuando el contexto NO va a 48 kHz.
   NO RETRASA: la muestra de salida j es el motor en j·paso exacto, porque el
   sinc está centrado en esa posición. Lo que cuesta es que el motor vaya POR
   DELANTE, medio filtro calculado de más (`hasta`), y eso sólo importa a un
   disparo que llegue tarde, que con la planificación de DAWning no pasa.
   `probar_peakdrums` lo mide: el golpe cae en su muestra a 44,1 y a 96 kHz.
   ------------------------------------------------------------------------- */
const PKD_SRC_BASE = 64, PKD_SRC_FASES = 512;
/* LAS TABLAS QUE NO CAMBIAN, UNA VEZ POR ÁMBITO (fase 6, 5-dic-2026): la
   tabla sólo depende de `esc`, y nadie la escribe (la leen PkdSRC, CvVia y
   Modalic). Rehacerla en cada ejemplar era casi todo lo que costaba construir
   CloudVerb, Modalic, Elemental y LXRDrums en cada reconstrucción (de 13 a
   39 ms cada uno, en el hilo que se lo encuentra). Se guarda por `esc`. */
const PKD_SRC_TABLAS = new Map();
function pkdTablaSRC(paso) {
  const esc0 = Math.max(1, paso), ya = PKD_SRC_TABLAS.get(esc0);
  if (ya) return ya;
  const r = pkdTablaSRCCalc(paso);
  PKD_SRC_TABLAS.set(esc0, r);
  return r;
}
function pkdTablaSRCCalc(paso) {
  const esc = Math.max(1, paso);
  const taps = Math.ceil(PKD_SRC_BASE * esc / 2) * 2, half = taps >> 1;
  const fc = 0.46 / esc;
  /* Una fila de MÁS: la fila P es la fase 1,0, que es la 0 corrida una muestra.
     Así se puede interpolar entre filas vecinas sin ningún caso especial al dar
     la vuelta, y eso baja los artefactos de agudos de −45 a −90 dB: con la fase
     al escalón, el error crece con la frecuencia y a 19 kHz ya se mide. */
  const t = new Float32Array((PKD_SRC_FASES + 1) * taps);
  for (let p = 0; p <= PKD_SRC_FASES; p++) {
    const frac = p / PKD_SRC_FASES;
    let suma = 0;
    for (let j = 0; j < taps; j++) {
      const x = (j - half + 1) - frac;
      const a = 2 * fc * x;
      const sinc = Math.abs(a) < 1e-9 ? 1 : Math.sin(Math.PI * a) / (Math.PI * a);
      const u = (j + 0.5) / taps;
      const wn = 0.42 - 0.5 * Math.cos(TWO_PI * u) + 0.08 * Math.cos(2 * TWO_PI * u);
      const v = sinc * wn;
      t[p * taps + j] = v; suma += v;
    }
    const inv = 1 / (suma || 1);
    for (let j = 0; j < taps; j++) t[p * taps + j] *= inv;   // ganancia 1 en continua
  }
  return { t, taps, half };
}
class PkdSRC {
  /* `celda` (PeakDrums): LA REJILLA DE 128 (5-dic-2026, fase 6 del Mac). Lo que
     se pide al motor se pide al empezar cada celda de 128 muestras de salida,
     contadas desde la primera, lo que pediría un bloque de 128; dentro de la
     celda sólo se lee. El motor de PeakDrums no da lo mismo con trozos de
     otro largo (su charles), y los trozos salían del tamaño del bloque: con
     64, con 32 o con 256 sonaba otra cosa que con 128 —lo que exporta—. Con
     128, igual bit a bit que antes; con cualquier otro, lo mismo que con 128.
     Elemental y LXRDrums no lo necesitan (sus motores dan lo mismo en
     cualquier trozo) y siguen como estaban. */
  constructor(srIn, srOut, celda) {
    this.paso = srIn / srOut;
    const f = pkdTablaSRC(this.paso);
    this.tab = f.t; this.taps = f.taps; this.half = f.half;
    const N = 8192;                       // anillo del motor, potencia de dos
    this.N = N; this.M = N - 1;
    this.aL = new Float32Array(N); this.aR = new Float32Array(N);
    this.w = 0;                           // muestras escritas, absoluto
    this.r = 0;                           // posición de lectura, fraccionaria
    this.tL = new Float32Array(256); this.tR = new Float32Array(256);
    this.celda = !!celda; this.o = 0;     // la rejilla, y las muestras de salida dadas
  }
  /* `gen(l, r, k)` rellena k muestras a la frecuencia del motor.
     `k` se redondea SIEMPRE a múltiplo de 4: los procesadores de Peaks cuentan
     en bloques de 4 muestras (kBlockSize) y alguno —Bytebeats— se sale de su
     buffer con un bloque suelto. Pedir de más no cuesta nada, porque lo que
     sobra se queda escrito en el anillo y se lee en la llamada siguiente. */
  saca(outL, outR, n, gen, xs) {
    if (!this.celda) {
      this.llenar(Math.ceil(this.r + n * this.paso) + this.half + 2, gen, xs);
      this.leer(outL, outR, 0, n, xs);
    } else for (let a = 0; a < n;) {
      const q = this.o % 128, b = Math.min(n, a + 128 - q);
      if (q === 0) this.llenar(Math.ceil(this.r + 128 * this.paso) + this.half + 2, gen, xs);
      this.leer(outL, outR, a, b - a, xs);
      this.o += b - a; a = b;
    }
    /* Los índices se enmascaran con el anillo, así que restar un múltiplo de N a
       los dos contadores no mueve nada y evita que el flotante de lectura pierda
       precisión tras horas sonando. */
    if (this.w > 1e9) { const k = Math.floor(this.r / this.N) * this.N; this.r -= k; this.w -= k; }
  }
  /* El motor, hasta la muestra `hasta`. */
  llenar(hasta, gen, xs) {
    const M = this.M;
    while (this.w < hasta) {
      const k = Math.min(this.tL.length, (hasta - this.w + 3) & ~3);
      gen(this.tL, this.tR, k);
      for (let i = 0; i < k; i++) { const q = (this.w + i) & M; this.aL[q] = this.tL[i]; this.aR[q] = this.tR[i]; }
      /* Los pads de una Drum Aux, a sus anillos, en las mismas posiciones. */
      if (xs) for (let x = 0; x < xs.length; x++) {
        const X = xs[x];
        for (let i = 0; i < k; i++) { const q = (this.w + i) & M; X.aL[q] = X.tL[i]; X.aR[q] = X.tR[i]; }
      }
      this.w += k;
    }
  }
  /* m muestras de salida, desde `off`. */
  leer(outL, outR, off, m, xs) {
    const paso = this.paso, half = this.half, M = this.M;
    const tab = this.tab, T = this.taps, aL = this.aL, aR = this.aR, r0 = this.r;
    for (let j = 0; j < m; j++) {
      const p = this.r, i0 = Math.floor(p);
      const ph = (p - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0;
      const b0 = f0 * T, b1 = b0 + T;
      let sl = 0, sr = 0;
      for (let t = 0; t < T; t++) {
        const c = tab[b0 + t] + (tab[b1 + t] - tab[b0 + t]) * fr;
        const q = (i0 - half + 1 + t) & M;
        sl += aL[q] * c; sr += aR[q] * c;
      }
      outL[off + j] = sl; outR[off + j] = sr;
      this.r += paso;
    }
    /* Y convertidos con la misma sucesión de posiciones —la misma suma, desde
       el mismo `r0`— que la mezcla, así que la mezcla no cambia en un bit y el
       pad separado cae en la muestra en que habría caído dentro. */
    if (xs) for (let x = 0; x < xs.length; x++) {
      const X = xs[x], bL = X.aL, bR = X.aR, oL = X.oL, oR = X.oR;
      let r = r0;
      for (let j = 0; j < m; j++) {
        const i0 = Math.floor(r);
        const ph = (r - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0;
        const b0 = f0 * T, b1 = b0 + T;
        let sl = 0, sr = 0;
        for (let t = 0; t < T; t++) {
          const c = tab[b0 + t] + (tab[b1 + t] - tab[b0 + t]) * fr;
          const q = (i0 - half + 1 + t) & M;
          sl += bL[q] * c; sr += bR[q] * c;
        }
        oL[off + j] = sl; oR[off + j] = sr;
        r += paso;
      }
    }
  }
}


/* Una voz: el procesador de Peaks del mismo número que el pad o la clase
   propia, la puerta, y lo que se le aplica a la salida. */
class PkdVoz {
  constructor() {
    this.mod = -1; this.nat = null;
    this.alta = 0;                 // muestras de puerta que quedan
    this.prev = 0;                 // cómo acabó la puerta en el bloque anterior
    this.gan = 1;                  // ganancia del golpe que suena: la velocidad
    this.ck = 1; this.kck = 1;     // el silenciado por grupo (choke)
    this.dx = 0; this.dy = 0;      // bloqueador de continua de Peaks
    this.g = new Uint8Array(256);  // la puerta de los modelos propios
    this.pp = [0, 0, 0, 0];        // los cuatro mandos del bloque
    this.gCero = 0;                // cuántas muestras de la puerta de Peaks se sabe que están a cero
  }
}

class PeakDrumsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { vol: -6 };
    this.pads = [];
    for (let i = 0; i < PKD_N; i++) this.pads.push(pkdPad(i));
    this.voces = [];
    for (let i = 0; i < PKD_N; i++) this.voces.push(new PkdVoz());
    this.dmc = new PkdDMC(pkdModulo());
    this.buf = new Float32Array(256);
    this.queue = [];
    this.pend = [];                // los disparos del bloque que se está calculando
    /* DRUM AUX, como en FMDrums. Con conversión de frecuencia el pad no puede
       escribir en su salida: el motor va a 48 kHz y en bloques de otro largo.
       Escribe en su búfer de `xs` y el conversor lo lleva a su anillo y lo
       convierte con las MISMAS posiciones que la mezcla —ver PkdSRC.saca—. */
    this.ruta = new Uint8Array(PKD_N); this.rt = new Uint8Array(PKD_N);
    this.dL = new Array(PKD_N).fill(null); this.dR = new Array(PKD_N).fill(null);
    this.xs = new Array(PKD_N).fill(null); this.act = [];
    /* Con la rejilla de 128 en el conversor (5-dic-2026, fase 6 del Mac: ver
       PkdSRC), y lo que le pide, por una función hecha una vez. */
    this.src = sampleRate !== PKD_SR ? new PkdSRC(PKD_SR, sampleRate, true) : null;
    this.gen = (l, r, k) => this.bloque(l, r, k);
    this.e = 0;                    // muestras del MOTOR calculadas, absoluto
    this.f0 = -1;                  // `currentFrame` del primer bloque: el origen del motor
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      if (m.t === 'p') { this.p[m.k] = m.v; return; }
      if (m.t === 'pads') {
        /* Se MEZCLA sobre los valores de fábrica, como en FMDrums: a un
           proyecto al que le falte un campo no se le queda el hueco. */
        const v = m.v || {};
        for (const nota in v) {
          const i = pkdIndice(+nota);
          if (i >= 0) Object.assign(this.pads[i], v[nota]);
        }
        return;
      }
      if (m.t === 'pp') { const pd = this.pads[m.i]; if (pd) pd[m.k] = m.v; return; }
      if (m.t === 'ruta') {
        const i = m.i | 0;
        if (i < 0 || i >= PKD_N) return;
        this.ruta[i] = m.on ? 1 : 0;
        if (m.on && this.src && !this.xs[i]) {
          const N = this.src.N;
          this.xs[i] = { aL: new Float32Array(N), aR: new Float32Array(N),
            tL: new Float32Array(256), tR: new Float32Array(256), oL: null, oR: null };
        }
        return;
      }
      if (m.t === 'on') { this.queue.push(m); return; }
      if (m.t === 'panic') {
        this.queue.length = 0;
        this.voces.forEach(v => { v.ck = 0; v.kck = 0; });
      }
    };
  }

  /* El motor de la voz sigue al modelo del pad. Se conserva mientras el modelo
     no cambie, para no cortar una cola al mover un mando. */
  motor(i) {
    const v = this.voces[i], pd = this.pads[i];
    const k = pkdClamp(Math.round(pd.mod) || 0, 0, PKD_MODELOS.length - 1);
    if (k === v.mod) return PKD_MODELOS[k];
    const m = PKD_MODELOS[k];
    v.mod = k;
    if (m.fn >= 0) { this.dmc.prepara(i, m.fn, m.idx); v.nat = null; }
    else v.nat = new PKD_NATIVOS[m.nat]();
    v.dx = 0; v.dy = 0;
    return m;
  }

  /* La ganancia del golpe. La velocidad es ganancia, igual que en FMDrums:
     los modelos de Peaks no tienen entrada de velocidad —en el módulo sólo hay
     puerta— y en BouncingGrooves el acento hace exactamente esto, subir el
     golpe entero. */
  ganancia(pd, vel) {
    const vn = pkdClamp(vel / 127, 0, 1), vs = pkdClamp(+pd.vsens || 0, 0, 1);
    return 1 - vs + vs * (0.15 + 0.85 * vn);
  }

  /* `k` muestras del MOTOR, a 48 kHz, sumadas en L/R. Los disparos que caen
     dentro se aplican en su muestra: la puerta sube ahí y la ganancia cambia
     ahí, sin rampa, que es lo que hace el acento de BouncingGrooves —un golpe
     nuevo tiene un ataque mucho más brusco que el escalón—. */
  bloque(L, R, k, off = 0) {
    L.fill(0, off, off + k); R.fill(0, off, off + k);
    for (let i = 0; i < PKD_N; i++) if (this.rt[i]) { this.dL[i].fill(0, off, off + k); this.dR[i].fill(0, off, off + k); }
    const e0 = this.e, pend = this.pend;
    pend.length = 0;
    if (this.queue.length) {
      let w = 0;
      for (let q = 0; q < this.queue.length; q++) {
        const m = this.queue[q];
        const t = this.src ? Math.round((m.f - this.f0) * PKD_SR / sampleRate) : m.f;
        if (t >= e0 + k) { this.queue[w++] = m; continue; }
        const i = pkdIndice(m.p);
        if (i >= 0) pend.push({ j: Math.max(0, t - e0), i, v: m.v });
      }
      this.queue.length = w;
      pend.sort((a, b) => a.j - b.j);
    }
    /* Silenciado por grupo, como el charles cerrado sobre el abierto: no se
       corta en seco —eso chasquea— sino que a la voz se le pone una caída de
       8 ms por encima de la suya, como en FMDrums y Drammar. */
    const kc = Math.exp(-4.6 / (0.008 * PKD_SR));
    const vol = this.p.vol, b = this.buf;
    for (let i = 0; i < PKD_N; i++) {
      const v = this.voces[i], pd = this.pads[i], m = this.motor(i);
      const nat = m.fn < 0, pp = v.pp;
      pp[0] = +pd.p0 || 0; pp[1] = +pd.p1 || 0; pp[2] = +pd.p2 || 0; pp[3] = +pd.p3 || 0;
      if (!nat) for (let q = 0; q < 4; q++) this.dmc.param(i, q, pp[q]);
      let hay = false;
      for (let q = 0; q < pend.length && !hay; q++) if (pend[q].i === i) hay = true;
      /* UNA VOZ PROPIA DORMIDA NO SE CALCULA. `dormido()` dice que sus
         envolventes están a cero y que ninguna ráfaga espera turno: llamarla
         sin disparo no cambiaría NADA de su estado —ni la fase, ni el ruido—,
         así que saltársela es exacto, no una aproximación. Es lo que hace que
         un kit parado no cueste lo que uno sonando. */
      if (nat && !hay && v.nat.dormido()) {
        v.prev = v.alta >= k ? 1 : 0; v.alta = Math.max(0, v.alta - k);
        continue;
      }
      // la puerta del bloque, con sus flancos
      const g = nat ? v.g : this.dmc.gates[i];
      let prev = v.prev, alta = v.alta, pi = 0;
      /* Una puerta que ya está a cero en la memoria de Peaks no se reescribe:
         sin disparos y con la anterior caída, seguiría siendo cero. */
      const quieta = !hay && alta === 0 && prev === 0;
      if (quieta && (nat || v.gCero >= k)) { /* nada que escribir */ }
      else for (let j = 0; j < k; j++) {
        let sube = false;
        for (; pi < pend.length && pend[pi].j === j; pi++) if (pend[pi].i === i) sube = true;
        if (sube) { alta = PKD_PUERTA - 1; g[j] = PKD_ALTA | PKD_SUBE; prev = 1; continue; }
        const hi = alta > 0 ? 1 : 0;
        if (hi) alta--;
        g[j] = hi ? PKD_ALTA : (prev ? PKD_BAJA : 0);
        prev = hi;
      }
      v.prev = prev; v.alta = alta;
      if (!nat) v.gCero = quieta ? Math.max(v.gCero, k) : 0;
      // el modelo
      if (nat) v.nat.render(b, k, pp, g);
      else {
        const o = this.dmc.proceso(i, k);
        let dx = v.dx, dy = v.dy;
        for (let j = 0; j < k; j++) {
          const x = o[j] / 32768 * 0.8;
          const y = x - dx + 0.9993 * dy; dx = x; dy = y;   // Peaks acopla en continua; aquí se bloquea
          b[j] = y;
        }
        v.dx = dx; v.dy = dy;
      }
      // a la mezcla: nivel, paneo de igual potencia, velocidad y choke
      const gTot = Math.pow(10, (vol + (+pd.niv || 0) + (m.gan || 0)) / 20);
      const ang = (pkdClamp(+pd.pan || 0, -1, 1) + 1) * 0.25 * Math.PI;
      const gL = Math.cos(ang) * gTot, gR = Math.sin(ang) * gTot;
      const grupo = Math.round(pd.choke || 0);
      let ck = v.ck, kck = v.kck, gan = v.gan, di = 0;
      const OL = this.rt[i] ? this.dL[i] : L, OR = this.rt[i] ? this.dR[i] : R;
      for (let j = 0; j < k; j++) {
        for (; di < pend.length && pend[di].j === j; di++) {
          const d = pend[di];
          if (d.i === i) { gan = this.ganancia(pd, d.v); ck = 1; kck = 1; }
          else if (grupo > 0 && Math.round(this.pads[d.i].choke || 0) === grupo) kck = kc;
        }
        const y = b[j] * gan * ck;
        OL[off + j] += y * gL; OR[off + j] += y * gR;
        ck *= kck;
      }
      v.ck = ck; v.kck = kck; v.gan = gan;
    }
    this.e += k;
  }

  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0];
    if (this.f0 < 0) { this.f0 = currentFrame; if (!this.src) this.e = currentFrame; }
    const act = this.act; act.length = 0;
    for (let i = 0; i < PKD_N; i++) {
      this.rt[i] = 0;
      const o = this.ruta[i] ? outputs[1 + i] : null;
      if (!o || !o[0]) continue;
      const oL = o[0], oR = o[1] || o[0];
      if (!this.src) { this.dL[i] = oL; this.dR[i] = oR; this.rt[i] = 1; continue; }
      const x = this.xs[i];
      if (!x) continue;
      x.oL = oL; x.oR = oR; this.dL[i] = x.tL; this.dR[i] = x.tR; this.rt[i] = 1;
      act.push(x);
    }
    /* Sin conversor, el motor escribe en la salida en tramos de 32 sobre una
       rejilla contada desde la trama 0 (29-nov-2026, fase 1 del motor nativo):
       la memoria de Peaks tiene sitio para 256 muestras por pad —con un bloque
       de 1024 escribía fuera— y su charles no da lo mismo con un tramo de 96
       que con uno de 32 y otro de 64. Con tramos de 32 sale, medido, lo mismo
       que con bloques de 128 enteros, que es lo que sonaba hasta hoy. */
    if (!this.src) { const n = L.length; let s = 0;
      while (s < n) { const e = Math.min(n, s + 32 - ((currentFrame + s) % 32)); this.bloque(L, R, e - s, s); s = e; } }
    else this.src.saca(L, R, L.length, this.gen, act);
    return true;
  }
}
registerProcessor('peakdrums-proc', PeakDrumsProcessor);

