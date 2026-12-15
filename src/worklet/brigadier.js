/* ============================================================================
   BRIGADIER · el delay BBD, a la manera del Moog MF-104Z
   El MF-104Z (2005) es la reedición del MF-104, el delay analógico que Moog
   sacó en 2000 con la marca Big Briar —de ahí el nombre, y de la «bucket
   brigade», la cadena de cubos—: dos chips de cubos (BBD) que pasan la señal
   de condensador en condensador al ritmo de un reloj, entre dos filtros paso
   bajo y un compansor. Esto no es una línea de retardo con un filtro detrás:
   es el CIRCUITO, simulado por piezas en el orden del diagrama del manual, y
   de ahí sale lo que hace a un delay BBD distinto de uno digital. Cada
   línea de cubos, con sus filtros, su compansor y su lazo, es un `BrgLinea`;
   el procesador lleva una y, en PARTIDO, dos.

   LOS CUBOS. 4096 etapas (`BRG_N`) que avanzan una con cada tic del reloj: el
   retardo es N / reloj, y el TIEMPO no mueve un punto de lectura, mueve el
   RELOJ. Por eso girar el mando con ecos sonando los estira o los comprime
   —el manual: «la altura cambia un momento»—, y por eso el eco largo es
   oscuro: a 500 ms el reloj va a 8,2 kHz y los cubos no llevan nada por
   encima de su mitad. En cada tic se toma la entrada en su instante
   —interpolada entre dos muestras— y se suelta lo que sale por el otro
   extremo, que se queda SOSTENIDO hasta el tic siguiente; al audio llega la
   media de esa escalera en cada muestra. No es un remuestreador limpio: deja
   pasar un poco de las imágenes del reloj, como el aparato.

   LOS FILTROS SIGUEN AL RELOJ: el corte es el 36 % del reloj (`BRG_SEG`), con
   un techo por rango —6 kHz en CORTO y 3,5 en LARGO (`BRG_FMAX`): «en LONG la
   respuesta es más restringida», dice el manual—. Tres polos a la entrada y
   tres a la salida, Butterworth, y un acoplo de 30 Hz delante. Lo que
   retrasan los seis polos y la escalera se le descuenta al reloj (`comp`): el
   eco cae en el TIEMPO que dice el mando y no un cuarto de milisegundo tarde.

   EL COMPANSOR, el de un NE570: antes de los cubos la señal se comprime 2:1
   y después se expande 1:2. Los dos detectores miran lo COMPRIMIDO —el del
   compresor, su propia salida; el del expansor, lo que sale de los cubos—,
   que es lo que hace que uno deshaga al otro. Entre los dos se cuela el
   ruido de los cubos (`BRG_RUIDO`): el expansor lo baja cuando no suena nada
   y lo deja pasar cuando suena, que es el «respirar» de estos delays. Por
   debajo de `BRG_EMIN` el compresor deja de subir, así que la cola, al
   final, se cierra en vez de quedarse en el ruido.

   LA SATURACIÓN VA EN LOS CUBOS, en cada tic: una carga que no cabe en un
   condensador se recorta en el dominio del reloj, no en el del audio. Por
   eso no se sobremuestrea —lo que genera se pliega en el reloj, como en el
   aparato— y por eso la realimentación por encima de 8 hace crecer los ecos
   hasta ahí y no más. Un poco de cuadrado (`BRG_PAR`) le da los armónicos
   pares; la continua que deja la quita el paso alto de la salida.

   EL LAZO. Con INTERNO vuelve la salida de los cubos, como con INT. LOOP. Con
   ANILLO o FILTRO vuelve después de pasar por un modulador en anillo a la
   manera del MF-102 o por una escalera Moog a la manera del MF-101 (la de
   `filAnalog`): el EXT. LOOP del aparato con el pedal metido dentro, y la
   Ganancia de lazo (LOOP GAIN) ajusta lo que vuelve. La realimentación a 8
   es ganancia 1 en los tres.

   LO QUE EL Z NO TIENE, pedido así: el tiempo AL TEMPO —una figura del
   compás; si no cabe en el rango, a la mitad o al doble, que sigue cayendo
   en la rejilla— y el LFO del MF-104M, seis formas, que suma al tiempo
   MILISEGUNDOS, como lo hace la tensión de control del aparato. Con ondas
   cuadradas y aleatorias el tiempo salta y la altura con él: es lo que hace.

   Y PARTIDO, el tercer rango: dos líneas enteras a la vez, como dos MF-104Z
   con el mismo tiempo, uno en cada rango. La de CORTO, con el tiempo del
   mando, sale a la izquierda; la de LARGO, con el DOBLE, a la derecha —el
   doble también AL TEMPO: la figura cabe en CORTO y al otro lado va su
   doble, una corchea y una negra—. Cada una vuelve sobre sí misma y se
   oscurece a su manera; el LFO, el anillo y el corte de la escalera son los
   mismos para las dos, como una sola tensión de control y un solo pedal en
   el lazo (la escalera, con un estado para cada una). La Profundidad las
   abre desde el centro hasta los extremos a potencia constante —√2·cos y
   √2·sen, como el reparto de las tramas—: a 0 las dos van por el centro con
   ganancia 1, como el eco mono de los otros rangos, y a 100 cada una por su
   lado, +3 dB, sin nada en el otro.

   SIN LATENCIA: la seca sale tal cual y la mojada es el eco. Sin entrada y
   con todo callado dos segundos, se duerme. Un NaN se va con el bloque.
   ========================================================================== */
const BRG_N = 4096, BRG_M = BRG_N - 1;
const BRG_T = [[50, 500], [100, 1000]];             // CORTO y LARGO, en ms
const BRG_FMAX = [6000, 3500];
const BRG_SEG = 0.36;
/* Las figuras de AL TEMPO, en pulsos; los rótulos, en `BRG_DIVN` (interfaz). */
const BRG_DIV = [2, 1.5, 1, 2 / 3, 0.75, 0.5, 1 / 3, 0.375, 0.25, 1 / 6, 0.125];
const BRG_REF = 0.25;                                // nivel en que el compansor no toca
const BRG_EMIN = 1e-5;
const BRG_RUIDO = 3e-4;                              // eficaz, en los cubos
const BRG_LIM = 0.62, BRG_PAR = 0.04, BRG_TECHO = 1.4;

/* El rango: 0 CORTO, 1 LARGO, 2 PARTIDO. Con los umbrales de antes de que
   hubiera tres, un 0 o un 1 cae donde caía. */
function brgRango(p) { const r = +p.lng; return r > 1.5 ? 2 : r > 0.5 ? 1 : 0; }
/* El tiempo de los cubos, en ms —en PARTIDO, el de la línea de CORTO—. AL
   TEMPO, la figura por el tempo, y si no cabe en el rango, a la mitad o al
   doble. LIBRE, el mando —que va en la escala de CORTO— por dos en LARGO. */
function brgTiempo(p, bpm) {
  const lg = brgRango(p) === 1 ? 1 : 0, R = BRG_T[lg];
  if (+p.sync > 0.5) {
    const i = Math.max(0, Math.min(BRG_DIV.length - 1, Math.round(+p.div) || 0));
    let t = BRG_DIV[i] * 60000 / Math.max(5, +bpm || 120);
    for (let k = 0; k < 16 && t > R[1] * 1.0000001; k++) t /= 2;
    for (let k = 0; k < 16 && t < R[0] * 0.9999999; k++) t *= 2;
    return t;
  }
  return Math.max(BRG_T[0][0], Math.min(BRG_T[0][1], +p.t || 300)) * (lg ? 2 : 1);
}
/* Las seis formas del LFO, entre −1 y 1, en el orden de `BRG_LFO` (el de
   LeFou, sin ESCALERA ni DERIVA): SENO, TRIÁNGULO —en fase con el seno—,
   SIERRA ↑, SIERRA ↓, CUADRADA y ALEATORIO, uno nuevo en cada vuelta. */
function brgLfo(f, ph, sh) {
  if (f === 0) return Math.sin(6.283185307179586 * ph);
  if (f === 1) return ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4;
  if (f === 2) return 2 * ph - 1;
  if (f === 3) return 1 - 2 * ph;
  if (f === 4) return ph < 0.5 ? 1 : -1;
  return sh;
}

/* UNA LÍNEA DE CUBOS: los cubos, los dos filtros, el compansor, los dos
   pasos altos y la escalera del lazo, cada uno con su estado, y su propio
   ruido —dos líneas no llevan el mismo—. */
class BrgLinea {
  constructor(semilla) {
    this.cub = new Float32Array(BRG_N);
    this.tk = new Float64Array(16);
    this.fic = new Float64Array(4);
    this.semilla = semilla | 0;
    this.limpiar();
  }
  limpiar() {
    this.cub.fill(0); this.fic.fill(0);
    this.ic = 0; this.fase = 0; this.sost = 0;
    this.wAnt = 0; this.gAnt = 1;
    this.a0 = 0;                                     // el acoplo de la entrada
    this.i0 = 0; this.i1 = 0; this.i2 = 0;           // los tres polos de entrada
    this.o0 = 0; this.o1 = 0; this.o2 = 0;           // y los de salida
    this.dc = 0;                                     // el paso alto de la salida
    this.ec = 0; this.ee = 0;                        // los dos detectores
    this.comp = 0; this.reloj = 0; this.pkL = 0;
  }
  azar() { let x = this.semilla; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.semilla = x; return (x >>> 0) / 4294967296; }
  /* Los filtros de entrada y salida para un tiempo T (ms): el corte sigue al
     reloj con su techo, y lo que retrasan se descuenta del reloj. */
  coefs(T, lg, sr) {
    const reloj = BRG_N / Math.max(1e-3, T * 0.001 - this.comp);
    const fcut = Math.min(BRG_FMAX[lg], BRG_SEG * reloj, 0.45 * sr);
    const g = Math.tan(Math.PI * fcut / sr);
    this.G1 = g / (1 + g); this.gS = g; this.kg = 1 + g; this.hh = 1 / (1 + g + g * g);
    /* Un Butterworth de tercer orden retrasa 2/ω en continua; son dos. La
       escalera retrasa medio tic, y la media de cada muestra, media muestra. */
    this.comp = 4 / (6.283185307179586 * fcut) + 0.5 / reloj + 0.5 / sr;
    this.fcut = fcut; this.reloj = reloj;
  }
  finita() {
    return Number.isFinite(this.ee + this.ec + this.o0 + this.o1 + this.o2 + this.i0 + this.i1 + this.i2
      + this.sost + this.wAnt + this.dc + this.a0 + this.fic[0] + this.fic[1] + this.fic[2] + this.fic[3]);
  }
  /* UNA MUESTRA con el tiempo T (ms) del rango `lg`: lo que sale de los cubos,
     lo que vuelve por el lazo y lo que entra. `ent` es la entrada con su
     Drive; `ani`, lo que multiplica el anillo en esta muestra; `rec`, si toca
     recalcular los filtros. Devuelve el eco, antes de la Mezcla. */
  paso(T, lg, ent, g, lazo, ani, lgv, fco, res, rec, sr, GA, GB, aA, aRl) {
    if (rec) this.coefs(T, lg, sr);
    const C = this.cub, TK = this.tk;
    /* EL RELOJ: los tics que caen en esta muestra, como fracciones de ella. */
    const s = BRG_N / Math.max(1e-3, T * 0.001 - this.comp) / sr;
    const f0 = this.fase, f1 = f0 + s;
    let nT = 0;
    for (let k = 1; k <= f1 && nT < 16; k++) TK[nT++] = (k - f0) / s;
    this.fase = f1 - Math.floor(f1);
    /* LO QUE SALE: la escalera de la última etapa, media en la muestra. */
    const base = this.ic;
    let acc = 0, ult = 0, h = this.sost;
    for (let k = 0; k < nT; k++) {
      const tau = TK[k];
      acc += h * (tau - ult);
      h = C[(base + k) & BRG_M]; ult = tau;
    }
    acc += h * (1 - ult); this.sost = h;
    /* El expansor, con su detector sobre lo que sale. */
    const ay = acc < 0 ? -acc : acc;
    this.ee += (ay > this.ee ? aA : aRl) * (ay - this.ee);
    let z = acc * (this.ee / BRG_REF);
    /* Y el techo del expansor: su amplificador no da más de la escala
       completa. Por debajo de −6 dBFS no toca nada (−0,07 dB); es lo que
       deja la realimentación desbocada y la Ganancia de lazo a fondo por
       debajo de 0 dBFS en vez de en +5. */
    { const r = z / BRG_TECHO, r2 = r * r; z /= Math.sqrt(Math.sqrt(1 + r2 * r2)); }
    { // los tres polos de salida
      const v = (z - this.o0) * this.G1, y1 = v + this.o0; this.o0 = y1 + v;
      const hp = (y1 - this.kg * this.o1 - this.o2) * this.hh;
      const bp = this.gS * hp + this.o1, lp = this.gS * bp + this.o2;
      this.o1 = this.gS * hp + bp; this.o2 = this.gS * bp + lp;
      z = lp;
    }
    { const v = (z - this.dc) * GB, lpv = v + this.dc; this.dc = lpv + v; z -= lpv; }
    /* EL LAZO. */
    let vuelta = z;
    if (lazo === 1) vuelta = z * ani * lgv;
    else if (lazo === 2) vuelta = filAnalog(this.fic, z, fco, res, 0, 1, 1, 1) * lgv;
    /* Con INTERNO no hay nada que medir: `pkL` sólo lo escribe el lazo con
       procesador, así que se queda a cero y la luz apagada. */
    if (lazo) { const av = vuelta < 0 ? -vuelta : vuelta; if (av > this.pkL) this.pkL = av; }
    /* LA ENTRADA: el buffer con su Drive, y lo que vuelve. */
    let w = ent + g * vuelta;
    { const v = (w - this.a0) * GA, lpv = v + this.a0; this.a0 = lpv + v; w -= lpv; }
    { // los tres polos de entrada
      const v = (w - this.i0) * this.G1, y1 = v + this.i0; this.i0 = y1 + v;
      const hp = (y1 - this.kg * this.i1 - this.i2) * this.hh;
      const bp = this.gS * hp + this.i1, lp = this.gS * bp + this.i2;
      this.i1 = this.gS * hp + bp; this.i2 = this.gS * bp + lp;
      w = lp;
    }
    /* El compresor, con el detector en SU SALIDA, como el NE570: así los dos
       detectores miran la misma señal —lo comprimido—, uno antes de los
       cubos y otro después, y el expansor deshace exactamente lo que hizo el
       compresor, también en un ataque. Con el detector en la entrada no
       casaban: cada vuelta afilaba el ataque y, con la realimentación a 6,
       los ecos crecían en vez de apagarse. */
    /* La envolvente sale de resolver el lazo en la misma muestra —el
       detector mira c = w·REF/e, y e depende de c—: es una ecuación de
       segundo grado. Resuelta así, un ataque no se pasa de largo ni deja el
       compresor cerrado medio segundo, que es lo que hacía mirarla con la
       muestra de antes. */
    const q = (w < 0 ? -w : w) * BRG_REF, e0 = this.ec;
    let b = (1 - aRl) * e0, e = 0.5 * (b + Math.sqrt(b * b + 4 * aRl * q));
    if (q > e * e0) { b = (1 - aA) * e0; e = 0.5 * (b + Math.sqrt(b * b + 4 * aA * q)); }
    if (e < BRG_EMIN) e = BRG_EMIN;
    this.ec = e;
    const gc = BRG_REF / e;
    /* LO QUE ENTRA, en cada tic: interpolado en su instante, con la carga
       que no cabe y el ruido de los cubos. */
    const wA = this.wAnt, gA0 = this.gAnt;
    for (let k = 0; k < nT; k++) {
      const tau = TK[k];
      let c = (wA + (w - wA) * tau) * (gA0 + (gc - gA0) * tau);
      c += BRG_PAR * c * c;
      const r = c / BRG_LIM, r2 = r * r;
      c /= Math.sqrt(Math.sqrt(1 + r2 * r2));
      C[(base + k) & BRG_M] = c + (this.azar() - 0.5) * (BRG_RUIDO * 3.4641016);
    }
    this.ic = (base + nT) & BRG_M;
    this.wAnt = w; this.gAnt = gc;
    return z;
  }
}

class BrigadierProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = {
      t: 300, lng: 0, sync: 0, div: 4, fb: 3.5, mix: 3, drv: 0, out: 0,
      lazo: 0, lg: 0, rf: 240, rm: 10, fc: 1200, fq: 3,
      l1s: 0, l1r: 0.5, l1sy: 0, l1dv: 4, lam: 0, prof: 100, bpm: 120
    };
    const q = o && o.processorOptions && o.processorOptions.p;
    if (q) for (const k in q) if (k in this.p) this.p[k] = +q[k];
    /* La línea de siempre —la de CORTO en PARTIDO— y la de LARGO de PARTIDO. */
    this.A = new BrgLinea(0x9E3779B9);
    this.B = new BrgLinea(0x6C8E9CF5);
    this.fco = { g: 0, G: 0, H: 1, G2: 0, G4: 0 };
    this.msg = new Float64Array(7);
    this.limpiar();
    this.ini = false;
    this.semL = 0x2545F491 | 0;
    this.port.onmessage = e => {
      const m = e.data; if (!m) return;
      if (m.t === 'p' && m.k in this.p) this.p[m.k] = +m.v;
    };
  }
  limpiar() {
    this.A.limpiar(); this.B.limpiar(); this.conB = false;
    this.Ts = -1; this.cuenta = 0;
    this.lph = 0; this.lfo = 0; this.shv = 0; this.rph = 0; this.fcv = -1;
    this.pkE = 0; this.pkS = 0; this.nInf = 0; this.quieto = 0;
    this.pa = 1; this.pb = 1;
  }
  azarL() { let x = this.semL; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.semL = x; return (x >>> 0) / 2147483648 - 1; }
  informar(n, dormido) {
    this.nInf += n;
    if (this.nInf < 1024) return;
    this.nInf = 0;
    const dB = v => v > 1e-10 ? 20 * Math.log10(v) : -200;
    const M = this.msg, doble = this.conB;
    M[0] = dormido ? -200 : dB(this.pkE);
    M[1] = dormido ? -200 : dB(Math.max(this.A.pkL, this.B.pkL));
    M[2] = this.Ts > 0 ? this.Ts : brgTiempo(this.p, this.p.bpm);
    M[3] = this.A.reloj || 0;
    M[4] = dormido ? 1 : 0;
    /* En PARTIDO, el tiempo y el reloj de la línea de LARGO; si no, ceros. */
    M[5] = doble ? 2 * M[2] : 0;
    M[6] = doble ? this.B.reloj || 0 : 0;
    this.pkE = 0; this.A.pkL = 0; this.B.pkL = 0;
    this.port.postMessage(M);
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length, sr = sampleRate, P = this.p;
    const inp = inputs[0];
    const hay = !!(inp && inp.length && inp[0]);
    const iL = hay ? inp[0] : null, iR = hay ? (inp[1] || inp[0]) : null;
    let suena = false;
    if (hay) for (let j = 0; j < n; j++) if (iL[j] !== 0 || iR[j] !== 0) { suena = true; break; }
    if (suena) this.quieto = 0;
    else if (this.quieto > 2 * sr) {
      out[0].fill(0); if (nc > 1) out[1].fill(0);
      this.informar(n, true);
      return true;
    }

    const rango = brgRango(P), lg = rango === 1 ? 1 : 0, R = BRG_T[lg], doble = rango === 2;
    const Tobj = brgTiempo(P, P.bpm);
    const g = Math.max(0, Math.min(10, +P.fb || 0)) / 8;
    const m = Math.max(0, Math.min(10, +P.mix || 0));
    const secoT = Math.min(1, (10 - m) / 5), mojT = Math.min(1, m / 5);
    const gd = Math.pow(10, Math.max(-24, Math.min(36, +P.drv || 0)) / 20), igd = 1 / gd;
    const ogT = Math.pow(10, Math.max(-60, Math.min(24, +P.out || 0)) / 20);
    const lazo = Math.max(0, Math.min(2, Math.round(+P.lazo) || 0));
    const lgT = lazo ? Math.pow(10, Math.max(-24, Math.min(24, +P.lg || 0)) / 20) : 1;
    const rm = Math.max(0, Math.min(10, +P.rm || 0)) / 10;
    const dR = Math.max(0.1, Math.min(5000, +P.rf || 240)) / sr;
    const fcT = Math.max(20, Math.min(12000, +P.fc || 1200));
    const res = Math.max(0, Math.min(1, (+P.fq || 0) / 10));
    const spb = 60 / Math.max(5, +P.bpm || 120);
    const lfoHz = +P.l1sy > 0.5 ? 1 / (hoDiv(+P.l1dv) * spb) : Math.max(0.01, Math.min(60, +P.l1r || 0));
    const dL = lfoHz / sr;
    const forma = Math.max(0, Math.min(5, Math.round(+P.l1s) || 0));
    const A = Math.pow(Math.max(0, Math.min(100, +P.lam || 0)) / 100, 2) * R[1] / 2;
    const tMin = R[0] * 0.5, tMax = R[1] * 1.25;
    const aT = 1 - Math.exp(-1 / (0.04 * sr)), aS = 1 - Math.exp(-1 / (0.005 * sr));
    const aLf = 1 - Math.exp(-1 / (0.002 * sr));
    const aA = 1 - Math.exp(-1 / (0.004 * sr)), aRl = 1 - Math.exp(-1 / (0.03 * sr));
    /* Los dos pasos altos: el acoplo de la entrada, a 30 Hz, y el de la
       salida de los cubos, a 20. */
    const gA = Math.tan(Math.PI * 30 / sr), GA = gA / (1 + gA);
    const gB = Math.tan(Math.PI * 20 / sr), GB = gB / (1 + gB);
    /* La Profundidad: lo que lleva cada línea a su lado (`paT`) y al otro. */
    const ang = (1 - Math.max(0, Math.min(100, +P.prof || 0)) / 100) * Math.PI / 4;
    const paT = Math.SQRT2 * Math.cos(ang), pbT = Math.SQRT2 * Math.sin(ang);
    const LA = this.A, LB = this.B, primero = !this.ini;
    if (primero) {
      this.ini = true; this.Ts = Tobj; this.seco = secoT; this.moj = mojT; this.og = ogT; this.lgv = lgT;
      this.fcv = fcT; this.lfo = brgLfo(forma, 0, 0); this.pa = paT; this.pb = pbT;
      LA.coefs(Tobj, lg, sr); LA.coefs(Tobj, lg, sr);
      filCoefs(this.fco, Math.tan(Math.PI * Math.min(0.45 * sr, fcT) / sr), 1);
    }
    /* La línea de LARGO entra vacía cada vez que se pasa a PARTIDO. Si se
       pasa sonando, los repartos arrancan en el centro, que es donde estaba
       el eco, y se abren en 5 ms; si nace en PARTIDO, ya abiertos. */
    if (doble && !this.conB) {
      this.conB = true; LB.limpiar(); LB.coefs(2 * this.Ts, 1, sr); LB.coefs(2 * this.Ts, 1, sr);
      if (!primero) { this.pa = 1; this.pb = 1; }
    } else if (!doble) this.conB = false;
    let pkS = 0;
    for (let j = 0; j < n; j++) {
      const xl = hay ? iL[j] : 0, xr = hay ? iR[j] : 0;
      this.Ts += (Tobj - this.Ts) * aT;
      this.seco += (secoT - this.seco) * aS; this.moj += (mojT - this.moj) * aS;
      this.og += (ogT - this.og) * aS; this.lgv += (lgT - this.lgv) * aS;
      /* EL LFO, con su aleatorio nuevo en cada vuelta y 2 ms de suavizado: una
         cuadrada mueve el reloj de golpe y eso ya se oye bastante. */
      this.lph += dL;
      if (this.lph >= 1) { this.lph -= Math.floor(this.lph); this.shv = this.azarL(); }
      this.lfo += (brgLfo(forma, this.lph, this.shv) - this.lfo) * aLf;
      let T = this.Ts + A * this.lfo;
      if (T < tMin) T = tMin; else if (T > tMax) T = tMax;
      const rec = (this.cuenta++ & 15) === 0;
      if (rec && lazo === 2) {
        this.fcv *= Math.pow(fcT / this.fcv, 0.25);
        filCoefs(this.fco, Math.tan(Math.PI * Math.min(0.45 * sr, this.fcv) / sr), 1);
      }
      let ani = 1;
      if (lazo === 1) {
        this.rph += dR; if (this.rph >= 1) this.rph -= 1;
        ani = 1 - rm + rm * Math.sin(6.283185307179586 * this.rph);
      }
      const ent = 0.5 * (xl + xr) * gd;
      { const ae = ent < 0 ? -ent : ent; if (ae > this.pkE) this.pkE = ae; }
      const za = LA.paso(T, lg, ent, g, lazo, ani, this.lgv, this.fco, res, rec, sr, GA, GB, aA, aRl);
      const og = this.og;
      if (doble) {
        /* PARTIDO: la de LARGO, al doble del tiempo —con el LFO dentro, que
           así la mueve el doble, como en LARGO—; cada una, a su lado. */
        const zb = LB.paso(2 * T, 1, ent, g, lazo, ani, this.lgv, this.fco, res, rec, sr, GA, GB, aA, aRl);
        this.pa += (paT - this.pa) * aS; this.pb += (pbT - this.pb) * aS;
        const ea = za * igd * this.moj, eb = zb * igd * this.moj, pa = this.pa, pb = this.pb;
        out[0][j] = (xl * this.seco + ea * pa + eb * pb) * og;
        if (nc > 1) out[1][j] = (xr * this.seco + ea * pb + eb * pa) * og;
        const a1 = ea < 0 ? -ea : ea, a2 = eb < 0 ? -eb : eb;
        if (a1 > pkS) pkS = a1; if (a2 > pkS) pkS = a2;
      } else {
        /* LA SALIDA: la seca y el eco, con el Drive deshecho en el eco. */
        const eco = za * igd * this.moj;
        out[0][j] = (xl * this.seco + eco) * og;
        if (nc > 1) out[1][j] = (xr * this.seco + eco) * og;
        const ao = eco < 0 ? -eco : eco; if (ao > pkS) pkS = ao;
      }
    }
    /* UN NaN NO SE QUEDA: si algún estado deja de ser finito, todo a cero. */
    if (!LA.finita() || !LB.finita()) {
      this.limpiar(); this.ini = false;
      out[0].fill(0); if (nc > 1) out[1].fill(0);
    }
    /* Se duerme sólo con la realimentación hasta 8: por encima, el ruido de
       los cubos crece solo hasta un zumbido —el «AIRSHOW» del manual— y un
       aparato dormido no lo haría. */
    if (!suena && pkS < 1e-5 && g <= 1) this.quieto += n; else this.quieto = 0;
    this.informar(n, false);
    return true;
  }
}
registerProcessor('brigadier-proc', BrigadierProcessor);

