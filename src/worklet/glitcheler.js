/* ============================================================================
   GLITCHELER · el búfer roto
   Un búfer que graba sin parar y unos cabezales que lo leen mal a propósito:
   TIEMPO, REPETICIONES, TORCER, ROMPER, CORROMPER, CONGELAR, el modo MACRO y
   el MICRO. El jitter y
   el déjà vu del azar son ideas de Marbles, de Mutable Instruments; tampoco
   hay código suyo aquí. El FILTRO DJ es `ChDj`, el de Chompler (MIT).

   LA RANURA. El tiempo se parte en ranuras de TIEMPO —una figura— y cada
   ranura se parte en REPETICIONES trozos. Si la ranura «glitchea» —lo decide
   PROBABILIDAD—, el primer trozo suena EN DIRECTO mientras se graba y los
   demás leen lo ya grabado: el tartamudeo de siempre, sin un trozo de
   retraso. Con REPETICIONES en 1 y nada más puesto, lo que sale es lo que
   entra, bit a bit: insertarlo no cambia el sonido.

   CUANTIZAR ES UN JITTER, NO UN CONMUTADOR. Las ranuras se numeran desde el
   pulso cero del proyecto, como en BeatFlux; al 100 % empiezan EN la rejilla
   y por debajo cada una se corre al azar, hasta medio TIEMPO a cada lado con
   CUANTIZAR a 0. Ahí ya no hay rejilla que se oiga: la duración de cada
   ranura sale de dónde cayeron sus dos bordes. Como el desplazamiento de la
   ranura r es una función de r, dos ranuras seguidas nunca se cruzan —los
   bordes van de −½ a +½ y la siguiente empieza una ranura más allá—.

   EL AZAR ES UNA FUNCIÓN DE LA POSICIÓN, como en BeatFlux, por la misma razón:
   lo exportado tiene que ser lo que se oye. Todo lo que decide una ranura
   —si glitchea, cuánto se corre, qué hace cada trozo— sale de un número que
   se calcula con el índice de ranura y la SEMILLA. Lo que decide CORROMPER
   sale de la posición en 1/64 de pulso. Y el DÉJÀ VU no guarda nada: la
   ranura r copia el número de la ranura r − LARGO con la probabilidad del
   mando, y ésa el de la suya, hacia atrás; a fondo, la ranura r usa el de
   r mod LARGO y el azar se convierte en un bucle exacto.

   UN TROZO QUE SE TUERCE Y NO TIENE NADA DETRÁS LEE EL ANTERIOR. Al revés o a
   otra velocidad no se puede leer lo que todavía no ha sonado. El primer
   trozo de una ranura, si hay que torcerlo, lee el trozo que acaba de sonar
   antes que él; los demás leen el que les toque de la misma ranura.

   DOS CABEZALES POR CANAL Y UN FUNDIDO. Cada cambio de lo que se lee —un
   trozo, un golpe, un silencio— no salta: el cabezal que se va sigue leyendo
   mientras el que entra sube, durante VENTANA por ciento del trozo. A cero el
   corte es seco y chasca, que es lo que se pide a cero.

   EL BÚFER: GL_SEG segundos por canal a la frecuencia del contexto, en un
   anillo. Se vacía al dar a reproducir, para que una pasada en vivo y una
   exportación desde el mismo sitio lean lo mismo cuando ROMPER salta hacia
   atrás. Parado, Glitcheler sigue: un reloj propio al último tempo conocido.
   `wNz` (8-dic-2026) es dónde escribió lo último que no era cero: con el
   motor de DAWning para Mac, si todo lo que pueden leer sus cabezales está
   detrás, duerme en silencio (`_mac/motor/dormir.js`, GLITCHELER).
   ========================================================================== */
const GL_DIVS = [16, 8, 4, 2, 1, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6, 0.125, 0.0625];   // en pulsos
const GL_SEG = 60;
const GL_MAXN = 64;            // trozos por ranura como mucho, con lo que añade ROMPER
const GL_CELDA = 64;           // CORROMPER decide en 1/64 de pulso
/* El hash de la casa —el de BeatFlux— con dos entradas más. */
function glHash(a, b, c) {
  let x = (a | 0) ^ Math.imul(b | 0, 0x9E3779B1) ^ Math.imul((c | 0) + 0x632BE5AB, 0x85EBCA77);
  x = Math.imul(x ^ (x >>> 16), 0x85EBCA6B);
  x = Math.imul(x ^ (x >>> 13), 0xC2B2AE35);
  return (x ^ (x >>> 16)) >>> 0;
}
function glU(a, b, c) { return glHash(a, b, c) / 4294967296; }
/* Un cabezal: de dónde lee (`S`, en índices del búfer, y `len` si da la
   vuelta), por dónde va (`fase`), a qué velocidad (`rate`, que puede ir
   cambiando `dr` por muestra hasta parar) y en qué sentido. `vivo` lee la
   entrada y `mudo` no lee nada. Se reutilizan: ni uno nuevo en `process()`. */
class GlCabezal {
  constructor() { this.limpia(); }
  limpia() { this.vivo = true; this.mudo = false; this.nat = true; this.S = 0; this.len = 0; this.fase = 0; this.rate = 1; this.dr = 0; this.rev = false; return this; }
  copia(o) { this.vivo = o.vivo; this.mudo = o.mudo; this.nat = o.nat; this.S = o.S; this.len = o.len; this.fase = o.fase; this.rate = o.rate; this.dr = o.dr; this.rev = o.rev; return this; }
}
class GlitchelerProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'a-rate' }];
  }
  constructor(op) {
    super();
    const pp = (op && op.processorOptions && op.processorOptions.p) || {};
    this.p = Object.assign({ div: 4, cuant: 100, rep: 1, win: 2, frz: 0, prob: 100, sem: 1, dv: 0, dvl: 8,
      modo: 0, bend: 0, brk: 0, rat: 1, tono: 0, vari: 0, trav: 0, sil: 0, rev: 0,
      cor: 0, corA: 0, disp: 0, anch: 100, estm: 0, bpm: 120 }, pp);
    this.NB = Math.ceil(GL_SEG * sampleRate) + 4;
    this.buf = [new Float32Array(this.NB), new Float32Array(this.NB)];
    this.w = 0;                 // muestras escritas en el búfer, desde siempre
    this.wNz = -1;              // dónde se escribió la última que no era cero (para dormir en silencio, DAWning para Mac)
    this.lleno = 0;             // cuántas de las últimas valen
    this.t = 0;                 // el reloj: muestras desde siempre, se grabe o no
    this.tr = null;             // el ancla del transporte
    this.posI = 0;              // el pulso del reloj propio, sin transporte
    this.spbLibre = 60 / (this.p.bpm || 120);
    this.a0 = 1; this.a1 = 0;   // la ranura en curso, en pulsos (vacía: la primera muestra busca)
    this.r = 0; this.semR = 0; this.glitch = false; this.N = 1; this.l = 1; this.L = 1;
    this.t0 = 0;                // en el reloj `t`, dónde empezó la ranura
    this.wS = 0;                // en el búfer, dónde empezó
    this.k = -1; this.jH = [0, 0]; this.callado = [false, false];
    this.pz = [this.trozoVacio(), this.trozoVacio()];   // lo decidido para el trozo en curso, por canal
    this.cong = false; this.fz = 0; this.Lf = 0;        // CONGELAR
    this.cab = [[new GlCabezal(), new GlCabezal(), new GlCabezal()], [new GlCabezal(), new GlCabezal(), new GlCabezal()]];
    this.cur = [0, 0]; this.prev = [1, 1]; this.xf = [0, 0]; this.xfN = [0, 0];
    // CORROMPER
    this.ca = Math.max(-1, Math.min(1, (+this.p.corA || 0) / 100));   // la cantidad, suavizada; nace con la suya
    this.dCnt = 0; this.dHold = [0, 0];
    this.celda = -1e9; this.gate = 1; this.gateT = 1;
    this.sCelda = 0; this.popAt = -1; this.popA = 0; this.popE = 0;
    this.dj = new ChDj(); this.dj.reso(0.5); this.djC = -1;
    this.wb = new ChWarble(); this.lpZ = [0, 0]; this.hpZ = [0, 0]; this.hsZ = 0;
    this.o2 = [0, 0];
    // DISPERSIÓN: el sitio del trozo en el panorama, el que se persigue y el golpe en curso
    this.pan = 0; this.panT = 0; this.jP = 0; this.kPan = 0;
    // el visor
    this.vis = new Float64Array(16); this.vN = 0; this.pkMin = 1; this.pkMax = -1; this.pkH = 0;
    this.rd = 0;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t === 'p') {
        this.p[m.k] = +m.v;
        if (m.k === 'bpm' && +m.v > 0) this.spbLibre = 60 / +m.v;
        /* Lo que cambia la REJILLA vuelve a buscar la ranura en la muestra
           siguiente: con otro TIEMPO, la ranura en curso ya no existe. */
        if (m.k === 'div' || m.k === 'cuant' || m.k === 'sem' || m.k === 'dv' || m.k === 'dvl') { this.a0 = 1; this.a1 = 0; }
        return;
      }
      if (m.t === 'tr') {
        if (m.on) {
          if (!this.tr) this.arranque();
          this.tr = m;
        } else if (this.tr) {
          /* Al parar sigue con su reloj desde donde iba, al último tempo. */
          this.posI = this.tr.b + ((currentFrame) / sampleRate - this.tr.ct) / this.tr.spb;
          this.spbLibre = this.tr.spb;
          this.tr = null; this.a0 = 1; this.a1 = 0;
        }
      }
    };
  }
  trozoVacio() { return { fuente: 0, S: 0, len: 0, rate: 1, dr: 0, rev: false, golpes: 1, sil: 0 }; }
  /* Al dar a reproducir: el búfer vacío, la ranura por buscar y lo que tenga
     memoria de CORROMPER, de cero. Es lo que deja que la pasada en vivo y la
     exportación desde el mismo pulso den lo mismo. */
  arranque() {
    this.lleno = 0; this.a0 = 1; this.a1 = 0; this.k = -1; this.cong = false;
    for (let c = 0; c < 2; c++) { this.cab[c].forEach(h => h.limpia()); this.cur[c] = 0; this.prev[c] = 1; this.xf[c] = 0; }
    this.dCnt = 0; this.dHold = [0, 0]; this.celda = -1e9; this.gate = 1; this.gateT = 1; this.popE = 0; this.popAt = -1;
    this.dj = new ChDj(); this.dj.reso(0.5); this.djC = -1;
    this.wb = new ChWarble(); this.lpZ = [0, 0]; this.hpZ = [0, 0]; this.hsZ = 0;
    this.pan = 0; this.panT = 0; this.jP = 0;
  }
  /* El número de una ranura, con el DÉJÀ VU dentro. */
  semilla(r) {
    const s = Math.round(this.p.sem) | 0, dv = Math.max(0, Math.min(1, this.p.dv / 100));
    const L = Math.max(1, Math.min(16, Math.round(this.p.dvl) || 1));
    let m = r;
    if (dv >= 0.999) m = ((r % L) + L) % L;
    else if (dv > 0) for (let i = 0; i < 256 && glU(m, s, 77) < dv; i++) m -= L;
    return glHash(m, s, 4321);
  }
  div() { return GL_DIVS[Math.max(0, Math.min(GL_DIVS.length - 1, Math.round(this.p.div) || 0))]; }
  /* Dónde empieza la ranura r, en pulsos: en la rejilla y corrida por el
     jitter. Con CUANTIZAR al 100 % la cuenta es exacta: (r + 0)·div. */
  inicio(r, div) {
    const q = Math.max(0, Math.min(1, this.p.cuant / 100));
    if (q >= 1) return r * div;
    return (r + (1 - q) * (glU(this.semilla(r), 5, 0) - 0.5)) * div;
  }
  spb() { return this.tr ? this.tr.spb : this.spbLibre; }
  cuantizado() { return this.tr && this.p.cuant > 0; }

  nuevaRanura(pos) {
    const div = this.div();
    let r = Math.floor(pos / div), s0 = this.inicio(r, div), s1 = this.inicio(r + 1, div);
    for (let i = 0; i < 4 && s0 > pos; i++) { r--; s1 = s0; s0 = this.inicio(r, div); }
    for (let i = 0; i < 4 && s1 <= pos; i++) { r++; s0 = s1; s1 = this.inicio(r + 1, div); }
    const sps = this.spb() * sampleRate;
    this.r = r; this.a0 = s0; this.a1 = s1;
    this.L = Math.max(1, (s1 - s0) * sps);
    /* Si se entra a media ranura —al arrancar, o con un salto del cabezal—,
       la ranura empezó antes: lo que no se grabó se lee como silencio. */
    this.t0 = this.t - Math.round((pos - s0) * sps);
    /* CONGELAR cambia en el borde de una ranura si hay rejilla, y en el acto
       si no la hay (en `process`). Para congelar hace falta haber grabado
       una ranura entera. */
    if (this.cuantizado()) this.congelar();
    this.wS = this.cong ? this.fz - this.Lf : this.w - (this.t - this.t0);
    const sR = this.semR = this.semilla(r);
    const prob = Math.max(0, Math.min(1, this.p.prob / 100));
    this.glitch = prob >= 1 || glU(sR, 1, 0) < prob;
    let N = Math.max(1, Math.min(16, Math.round(this.p.rep) || 1));
    /* ROMPER, en MACRO, sube de vez en cuando las repeticiones por encima de
       las puestas: ×2 o ×4. */
    const macro = !(this.p.modo > 0.5), b = Math.max(0, Math.min(1, this.p.brk / 100));
    if (this.glitch && macro && b > 0 && glU(sR, 3, 0) < b * 0.5) N = Math.min(GL_MAXN, N * (glU(sR, 3, 1) < 0.5 ? 2 : 4));
    this.N = N; this.l = this.L / N; this.k = -1;
  }
  congelar() {
    const quiere = this.p.frz > 0.5;
    if (quiere && !this.cong) {
      const Lf = Math.round(Math.min(this.L, this.lleno));
      if (Lf >= 64) { this.cong = true; this.fz = this.w; this.Lf = Lf; }
    } else if (!quiere && this.cong) this.cong = false;
  }

  U(sR, k, key, c) { return glU(sR, 16 + k * 32 + key, c); }
  /* DISPERSIÓN: dónde cae en el panorama el trozo k, y su golpe j. Sólo se
     mueve lo que sale del BÚFER: un trozo natural —en directo o congelado—
     se queda en el centro, que es lo que hace que se oiga el glitch irse y
     volver. Sale de la ranura, como todo: con DÉJÀ VU se repite con lo
     demás, y lo exportado es lo que se oye. */
  panDe(k, j) {
    const d = Math.max(0, Math.min(1, (this.p.disp || 0) / 100));
    if (d <= 0 || !this.glitch || !(this.pz[0].fuente || this.pz[1].fuente)) return 0;
    return d * (2 * this.U(this.semR, k, 20, j) - 1);
  }
  /* Lo que hace cada canal en el trozo k. `fuente` 0 es lo natural —la
     entrada o, congelado, el bucle—; 1 lee el búfer: un trozo ya sonado de
     esta ranura (`src`) o, hacia atrás, el de antes o uno más lejano. */
  decidir(k, c) {
    const z = this.pz[c], sR = this.semR, l = this.l;
    z.fuente = 0; z.rate = 1; z.dr = 0; z.rev = false; z.golpes = 1; z.sil = 0; z.len = l;
    if (!this.glitch) return z;
    const macro = !(this.p.modo > 0.5);
    const u = this.p.estm > 0.5 && c === 1 ? 1 : 0;
    const rat = Math.max(1, Math.min(4, Math.round(this.p.rat) || 1));
    const tono = Math.max(-12, Math.min(12, this.p.tono || 0));
    let modo = 0, src = 0, atras = 0, torcer = false;
    if (k >= 1) modo = 1;
    if (macro) {
      const b = Math.max(0, Math.min(1, this.p.brk / 100)), n = Math.max(0, Math.min(1, this.p.bend / 100));
      if (b > 0 && this.U(sR, k, 1, u) < b * 0.35) {
        /* El salto: a otro trozo ya sonado de la ranura o, con más ROMPER,
           a cualquier sitio de lo que queda en el búfer. */
        if (k >= 1 && this.U(sR, k, 2, u) < 0.5) { modo = 1; src = Math.floor(this.U(sR, k, 3, u) * k); }
        else { modo = 2; atras = this.U(sR, k, 4, u) * b; }
      }
      if (b > 0 && this.U(sR, k, 5, u) < b * 0.4) z.sil = this.U(sR, k, 6, u) * 0.9 * b;
      if (rat > 1 && b > 0 && this.U(sR, k, 7, u) < b) z.golpes = 2 + Math.floor(this.U(sR, k, 8, u) * (rat - 1));
      if (n > 0) {
        if (this.U(sR, k, 9, u) < n * 0.5) { z.rev = true; torcer = true; }
        if (this.U(sR, k, 10, u) < (n - 0.2) / 0.8) { z.rate = Math.pow(2, (this.U(sR, k, 11, u) * 2 - 1) * 2 * n); torcer = true; }
        if (this.U(sR, k, 12, u) < n * n * 0.5) { z.dr = this.U(sR, k, 13, u) < 0.5 ? -1 : 1; torcer = true; }
      }
    } else {
      const trav = Math.max(0, Math.min(1, this.p.trav / 100));
      if (k >= 1) src = Math.min(k - 1, Math.floor(trav * k));
      z.rev = this.p.rev > 0.5;
      const vari = Math.max(-36, Math.min(36, this.p.vari || 0));
      if (vari) z.rate = Math.pow(2, vari / 12);
      torcer = z.rev || !!vari;
      z.sil = Math.max(0, Math.min(0.9, this.p.sil / 100));
      if (k >= 1) z.golpes = rat;
    }
    if (modo === 0 && torcer) modo = 2;
    if (modo === 0) { z.golpes = 1; return z; }
    if (k >= 1 && tono) z.rate *= Math.pow(2, tono * k / 12);
    if (modo === 1) z.S = this.cong ? this.fz - this.Lf + ((src * l) % this.Lf) : this.wS + src * l;
    else {
      /* Hacia atrás desde el principio de este trozo: el de antes, o más
         lejos con ROMPER. Sin un trozo entero grabado, se queda natural. */
      const fin = this.cong ? this.fz : this.wS + k * l;
      const hay = this.cong ? this.lleno : this.lleno - (this.w - fin);
      if (hay < l) { z.golpes = 1; z.rate = 1; z.rev = false; z.dr = 0; return z; }
      z.S = fin - l - atras * Math.max(0, hay - l);
    }
    z.fuente = 1; z.S = Math.round(z.S);
    if (z.dr) {
      // el frenazo de cinta y el arranque: la velocidad va a 0, o sale de 0, en lo que dura el trozo
      if (z.dr < 0) z.dr = -z.rate / l; else { z.dr = z.rate / l; z.rate = 0; }
    }
    return z;
  }
  /* Pone en marcha lo que diga `z` en el canal c, con el fundido. */
  cabezal(c, z, golpe) {
    const C = this.cab[c];
    const cur = C[this.cur[c]];
    const natural = z.fuente === 0;
    if (natural && cur.nat && !cur.mudo && !golpe && cur.vivo === !this.cong) return;     // sigue lo que ya sonaba
    let libre = 0; while (libre === this.cur[c] || libre === this.prev[c]) libre++;
    const h = C[libre];
    h.limpia();
    if (natural) {
      if (this.cong) { h.vivo = false; h.S = this.fz - this.Lf; h.len = this.Lf; h.fase = ((this.t - this.t0) % this.Lf); }
    } else {
      h.vivo = false; h.nat = false; h.S = z.S; h.len = z.len; h.fase = 0; h.rate = z.rate; h.dr = z.dr; h.rev = z.rev;
    }
    this.mudar(c, libre, golpe ? this.l / Math.max(1, z.golpes) : this.l);
  }
  callar(c) {
    const C = this.cab[c];
    let libre = 0; while (libre === this.cur[c] || libre === this.prev[c]) libre++;
    C[libre].limpia(); C[libre].mudo = true; C[libre].nat = false;
    this.mudar(c, libre, this.l);
  }
  mudar(c, nuevo, largo) {
    this.prev[c] = this.cur[c]; this.cur[c] = nuevo;
    const X = Math.round(Math.max(0, Math.min(50, this.p.win)) / 100 * largo);
    this.xfN[c] = X; this.xf[c] = X;
  }
  leer(h, c, x) {
    if (h.mudo) return 0;
    if (h.vivo) return x;
    let p = h.fase;
    if (h.len > 0) { p %= h.len; if (p < 0) p += h.len; }
    let idx = h.rev && h.len > 0 ? h.S + h.len - 1 - p : h.S + p;
    if (idx > this.w - 1) idx = this.w - 1;
    if (idx < this.w - this.lleno || idx < 0) return 0;
    const i0 = Math.floor(idx), fr = idx - i0, B = this.buf[c], NB = this.NB;
    const a = B[i0 % NB];
    if (fr === 0 || i0 + 1 > this.w - 1) return a;
    return a + (B[(i0 + 1) % NB] - a) * fr;
  }
  avanzar(h) {
    if (h.vivo || h.mudo) return;
    h.fase += h.rate;
    if (h.dr) { h.rate += h.dr; if (h.rate <= 0) { h.rate = 0; h.dr = 0; } }
  }

  /* CORROMPER, en las dos salidas a la vez. `a` va de −1 a 1 y a cero no
     toca nada: cada tipo se MEZCLA con lo seco en la proporción del mando,
     así que el cero es exacto y salir de él no da un escalón. */
  corromper(o, pos, sps) {
    const a = this.ca, m = Math.min(1, Math.abs(a) * 20), tipo = Math.round(this.p.cor) | 0;
    if (m <= 0) return;
    const x0 = o[0], x1 = o[1], aa = Math.abs(a);
    let y0 = x0, y1 = x1;
    if (tipo === 0) {
      if (a < 0) { const q = Math.pow(2, 16 - 13 * aa - 1); y0 = Math.round(x0 * q) / q; y1 = Math.round(x1 * q) / q; }
      else {
        const H = 1 + aa * aa * 47;
        this.dCnt += 1; if (this.dCnt >= H) { this.dCnt -= H; this.dHold[0] = x0; this.dHold[1] = x1; }
        y0 = this.dHold[0]; y1 = this.dHold[1];
      }
    } else if (tipo === 1 || tipo === 4) {
      const cel = Math.floor(pos * GL_CELDA), cs = sps / GL_CELDA, s = Math.round(this.p.sem) | 0;
      if (cel !== this.celda) {
        this.celda = cel; this.sCelda = 0;
        if (tipo === 1) {
          /* CORTES: ¿cae esta celda dentro de algún corte que empezó antes?
             Se mira hacia atrás y no se guarda nada: así un salto del cabezal
             decide lo mismo que llegar tocando. */
          const lam = a < 0 ? 0.3 + 3 * aa : 3 + 37 * aa;
          const ms = a < 0 ? 450 - 350 * aa : 80 - 70 * aa;
          const pIni = Math.min(1, lam * cs / sampleRate), largo = Math.max(1, ms / 1000 * sampleRate / cs);
          const J = Math.min(400, Math.ceil(largo * 1.5) + 1);
          let dentro = false;
          for (let j = 0; j <= J && !dentro; j++) {
            if (glU(cel - j, s, 901) < pIni && Math.ceil(largo * (0.5 + glU(cel - j, s, 902))) > j) dentro = true;
          }
          this.gateT = dentro ? 0 : 1;
        } else {
          const dens = a < 0 ? 5 + 75 * aa : 1 + 14 * aa;
          if (glU(cel, s, 911) < Math.min(1, dens * cs / sampleRate)) {
            this.popAt = Math.floor(glU(cel, s, 912) * cs);
            this.popA = (0.05 + 0.45 * glU(cel, s, 913)) * aa * (glU(cel, s, 914) < 0.5 ? -1 : 1);
          } else this.popAt = -1;
        }
      }
      if (tipo === 1) {
        this.gate += (this.gateT - this.gate) * this.kGate;
        y0 = x0 * this.gate; y1 = x1 * this.gate;
      } else {
        if (this.sCelda === this.popAt) this.popE += this.popA;
        let r0 = x0, r1 = x1;
        if (a > 0) {
          // gastado: se cierra por arriba y por abajo, sisea y la cinta del plato se mueve
          const kl = this.kl, kh = this.kh;
          const ru = glU(cel, this.sCelda, 333) - 0.5;
          this.hsZ += (ru - this.hsZ) * 0.5;
          const sis = this.hsZ * 0.04 * aa;
          this.lpZ[0] += (r0 - this.lpZ[0]) * kl; this.lpZ[1] += (r1 - this.lpZ[1]) * kl;
          this.hpZ[0] += (this.lpZ[0] - this.hpZ[0]) * kh; this.hpZ[1] += (this.lpZ[1] - this.hpZ[1]) * kh;
          r0 = this.lpZ[0] - this.hpZ[0] + sis; r1 = this.lpZ[1] - this.hpZ[1] + sis;
          this.o2[0] = r0; this.o2[1] = r1; this.wb.freq(aa * 0.6); this.wb.paso(this.o2); r0 = this.o2[0]; r1 = this.o2[1];
        }
        y0 = r0 + this.popE; y1 = r1 + this.popE;
        this.popE *= 0.9;
        if (Math.abs(this.popE) < 1e-6) this.popE = 0;
      }
      this.sCelda++;
    } else if (tipo === 2) {
      if (a < 0) { const g = 1 + 24 * aa, n = Math.pow(g, 0.6); y0 = Math.tanh(g * x0) / n; y1 = Math.tanh(g * x1) / n; }
      else {
        const g = 1 + 40 * aa, n = Math.pow(g, 0.6);
        y0 = Math.max(-1, Math.min(1, g * x0)) / n; y1 = Math.max(-1, Math.min(1, g * x1)) / n;
      }
    } else if (tipo === 3) {
      /* Con el mando a fondo el paso bajo queda hacia 120 Hz y el paso alto
         hacia 2,3 kHz: más allá, el de Chompler se cierra del todo y calla. */
      const cc = 0.5 + 0.38 * a;
      if (cc !== this.djC) { this.djC = cc; this.dj.control(cc); }
      this.o2[0] = x0; this.o2[1] = x1; this.dj.paso(this.o2); y0 = this.o2[0]; y1 = this.o2[1];
    }
    o[0] = x0 + (y0 - x0) * m; o[1] = x1 + (y1 - x1) * m;
  }

  /* LA REJILLA DE 128 (29-nov-2026, fase 1 del motor nativo). Lo que se hacía
     una vez por bloque —deslizar la cantidad de CORROMPER 10 ms, congelar
     cuando no va cuantizado y rehacer los coeficientes que dependen de ella—
     se hace al empezar cada celda de 128 muestras contadas desde la trama 0:
     con bloques de 128 es lo mismo de siempre, bit a bit, y con cualquier
     otro tamaño cae en las mismas muestras. */
  celda128() {
    // la cantidad de CORROMPER y la anchura se deslizan, 10 ms
    const caT = Math.max(-1, Math.min(1, (this.p.corA || 0) / 100));
    const kS = 1 - Math.exp(-128 / (0.01 * sampleRate));
    this.ca += (caT - this.ca) * kS; if (Math.abs(this.ca - caT) < 1e-5) this.ca = caT;
    if (!this.cuantizado() && (this.p.frz > 0.5) !== this.cong) { this.congelar(); this.a0 = 1; this.a1 = 0; }
    { const aa = Math.abs(this.ca);
      this.kGate = 1 - Math.exp(-1 / (0.0015 * sampleRate));
      this.kl = 1 - Math.exp(-2 * Math.PI * 18000 * (1 - 0.85 * aa) / sampleRate);
      this.kh = 1 - Math.exp(-2 * Math.PI * (30 + 170 * aa) / sampleRate); }
    this.kPan = 1 - Math.exp(-1 / (0.003 * sampleRate));
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nCh = out.length;
    const e0 = inp && inp.length ? inp[0] : null, e1 = inp && inp.length > 1 ? inp[1] : e0;
    const mP = params.mix, mN = mP.length > 1;
    const B0 = this.buf[0], B1 = this.buf[1], NB = this.NB, o = this.o2;
    const anch = Math.max(0, Math.min(2, (this.p.anch == null ? 100 : this.p.anch) / 100));
    const sps = this.spb() * sampleRate, f0 = currentFrame;
    for (let i = 0; i < n; i++) {
      if ((f0 + i) % 128 === 0) this.celda128();
      const x0 = e0 ? e0[i] : 0, x1 = e1 ? e1[i] : x0;
      const pos = this.tr ? this.tr.b + ((currentFrame + i) / sampleRate - this.tr.ct) / this.tr.spb : this.posI;
      if (!this.tr) this.posI += 1 / sps;
      if (pos >= this.a1 || pos < this.a0) this.nuevaRanura(pos);
      // el trozo, los golpes y el silencio
      const d = this.t - this.t0;
      const k = Math.max(0, Math.min(this.N - 1, Math.floor(d / this.l)));
      if (k !== this.k) {
        this.k = k;
        for (let c = 0; c < 2; c++) { this.jH[c] = 0; this.callado[c] = false; this.cabezal(c, this.decidir(k, c), false); }
        this.jP = 0; this.panT = this.panDe(k, 0);
      } else {
        const dk = d - k * this.l;
        for (let c = 0; c < 2; c++) {
          const z = this.pz[c];
          if (this.callado[c]) continue;
          if (z.golpes > 1) {
            const j = Math.floor(dk / (this.l / z.golpes));
            if (j !== this.jH[c] && j < z.golpes) { this.jH[c] = j; this.cabezal(c, z, true); }
          }
          if (z.sil > 0 && dk >= (1 - z.sil) * this.l) { this.callar(c); this.callado[c] = true; }
        }
        // cada golpe, a su sitio: manda el canal izquierdo, o el derecho si sólo él tiene golpes
        const jP = this.pz[0].golpes > 1 ? this.jH[0] : this.jH[1];
        if (jP !== this.jP) { this.jP = jP; this.panT = this.panDe(k, jP); }
      }
      // grabar
      if (!this.cong) {
        const iw = this.w % NB; B0[iw] = x0; B1[iw] = x1; if (x0 !== 0 || x1 !== 0) this.wNz = this.w; this.w++; if (this.lleno < NB - 4) this.lleno++;
        if (x0 < this.pkMin) this.pkMin = x0; if (x0 > this.pkMax) this.pkMax = x0;
      }
      // leer, con el fundido
      for (let c = 0; c < 2; c++) {
        const C = this.cab[c], h = C[this.cur[c]], x = c ? x1 : x0;
        let y = this.leer(h, c, x);
        if (c === 0) this.rd = h.vivo ? this.w : (h.mudo ? -1 : h.S + (h.rev && h.len > 0 ? h.len - 1 - (h.fase % h.len) : (h.len > 0 ? h.fase % h.len : h.fase)));
        if (this.xf[c] > 0) {
          const hp = C[this.prev[c]], g = this.xf[c] / this.xfN[c];
          y = y * (1 - g) + this.leer(hp, c, x) * g;
          this.avanzar(hp); this.xf[c]--;
        }
        this.avanzar(h);
        o[c] = y;
      }
      this.t++;
      /* DISPERSIÓN, antes de CORROMPER, que estropea el sitio y no lo mueve.
         El centro (M) va a potencia constante —un trozo mono suena igual de
         fuerte en un lado que en medio— y la diferencia (S) se queda. Llega
         a su sitio en unos 3 ms, para que el cambio no chasque; en cero no
         toca ni una muestra. */
      if (this.pan !== this.panT) { this.pan += (this.panT - this.pan) * this.kPan; if (Math.abs(this.pan - this.panT) < 1e-6) this.pan = this.panT; }
      if (this.pan !== 0) {
        const M = (o[0] + o[1]) * 0.5, S = (o[0] - o[1]) * 0.5, x = (this.pan + 1) * Math.PI / 4;
        o[0] = M * Math.cos(x) * Math.SQRT2 + S; o[1] = M * Math.sin(x) * Math.SQRT2 - S;
      }
      this.corromper(o, pos, sps);
      let w0 = o[0], w1 = o[1];
      if (anch !== 1) { const M = (w0 + w1) * 0.5, S = (w0 - w1) * 0.5 * anch; w0 = M + S; w1 = M - S; }
      const mix = mN ? mP[i] : mP[0];
      /* A uno y a cero, exacto: `x + (w − x)·1` no siempre es `w`. */
      out[0][i] = mix === 1 ? w0 : mix === 0 ? x0 : x0 + (w0 - x0) * mix;
      if (nCh > 1) out[1][i] = mix === 1 ? w1 : mix === 0 ? x1 : x1 + (w1 - x1) * mix;
      // el visor: dos picos y el estado cada 1024 muestras
      if (++this.pkH === 512) {
        const v = this.vis, j = this.vN ? 14 : 12;
        v[j] = this.pkMin > this.pkMax ? 0 : this.pkMin; v[j + 1] = this.pkMin > this.pkMax ? 0 : this.pkMax;
        this.pkMin = 1; this.pkMax = -1; this.pkH = 0;
        if (++this.vN === 2) {
          this.vN = 0;
          v[0] = this.w; v[1] = this.rd; v[2] = this.wS; v[3] = this.L; v[4] = this.N; v[5] = this.k;
          v[6] = this.glitch ? 1 : 0; v[7] = this.cong ? 1 : 0; v[8] = this.fz; v[9] = this.Lf; v[10] = this.lleno; v[11] = sampleRate;
          this.port.postMessage(v);
        }
      }
    }
    return true;
  }
}
registerProcessor('glitch-proc', GlitchelerProcessor);


