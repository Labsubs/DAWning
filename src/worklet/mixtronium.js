/* ============================ MIXTRONIUM ============================ */
/* ============================================================================
   MIXTRONIUM · subarmónicos a la manera del Mixtur-Trautonium de Oskar Sala
   Lo pidió Lord Labsubs el 24-sep-2026, con el nombre puesto. El Trautonium
   (Trautwein, 1930) se tocaba sobre un hilo tendido encima de una chapa: la
   posición daba la altura, CONTINUA, y la presión del dedo el volumen. Sala le
   añadió en los cincuenta lo que le da el nombre: DIVISORES de frecuencia que
   sacan del oscilador principal cuatro SUBARMÓNICOS —f/2, f/3… hasta f/24—,
   el espejo por debajo de la serie armónica, y a una combinación de cuatro la
   llamó MIXTURA. Tenía tres por manual, que se cambiaban con el pie, ocho
   filtros de formante con saturación y el SCHLAGWERK, dos generadores A/R que
   golpean el sonido o lo hacen latir solos.

   Lo que se decidió con él: UN manual monofónico —como el Trautonium de 1930,
   no los dos del Mixtur—, las tres mixturas conmutables y cuatro formantes y
   no ocho —caben en una sección—. Nació con una cinta en el panel que se
   tocaba con el puntero; el mismo día pidió quitarla y poner en su sitio
   TRES LFOs y una MATRIZ de ocho ranuras, las de Raids y HarmOSC: mismas
   formas, misma sincronía y misma manera de leerse.

   LOS SUBARMÓNICOS SON DIVISORES DE VERDAD, no osciladores afinados a f/n:
   cada uno cuenta las vueltas del principal y avanza una vuelta suya cada n.
   Su fase es (cuenta + fase del principal) / n, así que van ENGANCHADOS —el
   flanco de un subarmónico cae siempre en un flanco del principal, como en un
   divisor— y no se desafinan nunca entre sí, ni en un portamento. Un oscilador
   por subarmónico, en cambio, derivaría y batiría. Todos son dientes de sierra
   con polyBLEP (`rdBlep`, el de Raids), porque así sonaban los tiratrones de
   Sala: todos los armónicos, pares e impares.

   CAMBIAR UN DIVISOR —la mixtura, o el mando— no reinicia la cuenta: se busca
   la cuenta nueva que deja la fase del subarmónico donde estaba, y lo que
   cambia de golpe es su frecuencia, no su forma de onda. Sin eso cada cambio de
   mixtura era un chasquido.
   ========================================================================== */
/* Los de fábrica viven aquí Y en INSTS.mixtronium, como en HarmOSC: el motor
   y la ficha están en dos <script>. `probar_mixtronium` comprueba que
   coinciden. Las mixturas de fábrica: la I es la tríada menor por debajo
   —2, 3, 4, 5, el espejo exacto de los armónicos 2 a 5—, la II sólo impares,
   más hueca, y la III la más densa, pegada al principal. */
const MX_DEF = {
  oct: 0, fin: 0, psens: 80,
  pmod: 0, port: 0.08, rel: 0.15, vibP: 0, vibF: 5.5,
  mix: 0,
  d11: 2, d12: 3, d13: 4, d14: 5,
  d21: 3, d22: 5, d23: 7, d24: 9,
  d31: 4, d32: 5, d33: 6, d34: 8,
  nP: 80, n1: 60, n2: 45, n3: 35, n4: 25, ruido: 0,
  ff1: 700, fq1: 45, fn1: 100, ff2: 1250, fq2: 45, fn2: 70,
  ff3: 2500, fq3: 40, fn3: 45, ff4: 4000, fq4: 35, fn4: 25,
  dir: 35,
  s1m: 0, s1d: 0, s1a: 0.004, s1r: 0.35, s1f: 4, s1c: 100,
  s2m: 0, s2d: 3, s2a: 0.01, s2r: 0.25, s2f: 2, s2c: 60,
  // los tres LFOs, con los de fábrica de HarmOSC y Texcel
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1,
  vol: -12
};
/* Las ocho ranuras, en bucle: nacen inertes —cantidad 0, sin destino—, con
   los tres LFOs puestos de origen en las tres primeras, como Texcel. */
for (let k = 1; k <= RV_RANURAS; k++) {
  MX_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; MX_DEF['m' + k + 'd'] = 0; MX_DEF['m' + k + 'a'] = 0; MX_DEF['m' + k + 'x'] = 3;
}
/* Orígenes y destinos de la matriz. Tienen que casar con `MX_SRC` y `MX_DST`
   de la interfaz, que viven en otro <script>: son datos del proyecto, así que
   los nuevos van al final y ninguno se reordena.
   Orígenes: 0-2 los LFOs, 3 la presión, 4 la velocidad, 5 la nota, 6 y 7 los
   dos Schlagwerk —que así, además de golpear su destino, pueden golpear
   cualquier otro—. */
const MX_D_TONO = 1, MX_D_PRI = 2, MX_D_SA = 3, MX_D_SB = 4, MX_D_SC = 5, MX_D_SD = 6, MX_D_RUIDO = 7;
const MX_D_F1 = 8, MX_D_F2 = 9, MX_D_F3 = 10, MX_D_F4 = 11, MX_D_FTODOS = 12, MX_D_DIR = 13;
const MX_D_VIB = 14, MX_D_VOL = 15, MX_D_L1R = 16, MX_D_L2R = 17, MX_D_L3R = 18, MX_D_MIX = 19;
const mxRecorta = (v, a, b) => v < a ? a : v > b ? b : v;
/* Ganancia de salida, medida: con los de fábrica, una nota a velocidad 100
   deja el pico de salida en 0,30, que es donde se quedan HarmOSC y Texcel. */
const MX_GAN = 0.78;
const MX_BLOQUE = 16;               // cada cuántas muestras se recalculan los formantes

class MixtroniumProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, MX_DEF);
    this.q = [];
    this.p.bpm = 120;               // el tempo no es de la ficha: lo empuja el motor
    this.held = [];                 // teclas pulsadas, la última encima
    this.gate = false;
    this.fAct = 0;                  // frecuencia base ahora (Hz, sin octava ni vibrato)
    this.fTgt = 0; this.gN = 0; this.gStep = 1;
    this.pNota = 60;                // la altura que se está tocando, en semitonos MIDI (con decimales)
    this.pres = 0;                  // presión de la nota: la velocidad, 0..1
    this.vel = 0;                   // la velocidad de la última nota, 0..1, para la matriz
    this.at = -1;                   // aftertouch en vivo: manda sobre la velocidad mientras llegue
    this.expr = 1; this.bend = 0; this.mod = 0;   // continuos de los clips (CC11, rueda, CC1)
    this.a = 0;                     // amplitud suavizada
    this.ph = 0;                    // fase del principal, en ciclos
    this.cnt = new Int32Array(4);   // cuenta de cada divisor
    this.div = new Int32Array([2, 3, 4, 5]);
    this.vph = 0;                   // fase del vibrato
    this.ruidoS = 22222;
    // formantes: estado del SVF (TPT) y del paso bajo, y sus coeficientes
    this.ic1 = new Float64Array(4); this.ic2 = new Float64Array(4); this.lp = new Float64Array(4);
    this.ca1 = new Float64Array(4); this.ca2 = new Float64Array(4); this.ca3 = new Float64Array(4);
    this.ck = new Float64Array(4); this.clp = new Float64Array(4);
    // Schlagwerk: valor, tramo (0 quieto, 1 ataque, 2 caída) y reloj del modo LIBRE
    this.se = new Float64Array(2); this.sEt = new Int8Array(2); this.sT = new Float64Array(2);
    this.dcx = 0; this.dcy = 0;
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    // los LFOs: fase, valor retenido del aleatorio y valor en el tramo
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.fm = new Float64Array(4);  // desplazamiento de cada formante, en recorrido de mando
    this.rutas = []; this.hayRutas = false;
    this.mixAct = 0;
    this.compilarMatriz();
    this.divisores(true);
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        this.p[m.k] = m.v;
        const k = m.k;
        if (k === 'mix' || (k.length === 3 && k.charCodeAt(0) === 100)) this.divisores(false);
        /* m1s, m2d… → recompilar. El tope sale de RV_RANURAS, como en HarmOSC. */
        else if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
      }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'cc') this.q.push(m);
      else if (m.t === 'panic') {
        this.kill = this.killN; this.q.length = 0; this.held.length = 0;
        this.gate = false; this.at = -1;
        /* Los continuos, a su sitio. Un clip con carril de CC1 o la rueda de
           un teclado dejaban la modulación puesta al parar, y el vibrato seguía
           sonando con el mando a 0 hasta que algo la volviera a bajar. Lo
           mismo la rueda de tono y la expresión. */
        this.mod = 0; this.bend = 0; this.expr = 1;
      }
    };
  }
  /* Los divisores de la mixtura que suena —la del conmutador, o la que diga la
     matriz si la modula—. Al cambiar, la cuenta nueva es la que deja la fase
     del subarmónico lo más cerca posible de donde estaba. */
  divisores(arranque) {
    if (!this.mMix) this.mixAct = Math.max(0, Math.min(2, Math.round(this.p.mix)));
    const m = this.mixAct + 1;
    for (let i = 0; i < 4; i++) {
      const nNuevo = Math.max(1, Math.min(24, Math.round(this.p['d' + m + (i + 1)])));
      const nViejo = this.div[i];
      if (!arranque && nNuevo !== nViejo) {
        const ps = (this.cnt[i] + this.ph) / nViejo;
        let c = Math.round(ps * nNuevo - this.ph);
        c = ((c % nNuevo) + nNuevo) % nNuevo;
        this.cnt[i] = c;
      } else if (arranque) this.cnt[i] = 0;
      this.div[i] = nNuevo;
    }
  }
  /* Portamento de razón constante —lineal en semitonos—, el de Raids y
     HarmOSC: interpolar en hercios corre distinto en graves que en agudos. */
  glide(f, t) {
    this.fTgt = f;
    if (!(t > 1e-4) || !(this.fAct > 0)) { this.fAct = f; this.gN = 0; return; }
    const N = Math.max(1, Math.round(t * sampleRate));
    this.gN = N; this.gStep = Math.pow(f / this.fAct, 1 / N);
  }
  /* Tocar una altura. `legato` dice si ya había algo sonando —el dedo se
     desliza en vez de levantarse—, y `golpe` si el Schlagwerk se dispara. */
  tocar(p, pres, golpe, tGlide) {
    const f = 440 * Math.pow(2, (p - 69) / 12);
    const legato = this.gate;
    const conGlide = this.p.pmod > 0.5 ? this.fAct > 0 : legato;
    this.glide(f, conGlide ? tGlide : 0);
    this.pNota = p; this.pres = pres; this.gate = true;
    /* DISPARO salta con cada nota, también ligada. LIBRE arranca su reloj con
       la nota que empieza de cero —no con la ligada, que dejaría el latido a
       destiempo—, para que el primer golpe caiga con la nota y no un periodo
       después. Los dos, desde el valor en que estén: sin chasquido. */
    if (golpe) for (let j = 0; j < 2; j++) {
      const mo = Math.round(j ? this.p.s2m : this.p.s1m);
      if (mo === 1 || (mo === 2 && !legato)) { this.sEt[j] = 1; this.sT[j] = 0; }
    }
  }
  evento(e) {
    if (e.t === 'on') {
      this.held.push({ id: e.id, p: e.p, v: e.v });
      this.at = -1; this.vel = e.v / 127;
      this.tocar(e.p, e.v / 127, true, this.p.port);
    } else if (e.t === 'off') {
      const i = this.held.findIndex(h => h.id === e.id);
      if (i < 0) return;
      const arriba = i === this.held.length - 1;
      this.held.splice(i, 1);
      /* Soltar la de arriba con otras pulsadas vuelve a la anterior, deslizando:
         es lo que hace un dedo que se levanta de un hilo con otro apoyado. */
      if (!this.held.length) this.gate = false;
      else if (arriba) { const h = this.held[this.held.length - 1]; this.tocar(h.p, h.v / 127, false, this.p.port); }
    } else if (e.t === 'cc') {
      if (e.k === 'bend') this.bend = Math.max(-1, Math.min(1, e.v));
      else if (e.k === 'expr') this.expr = Math.max(0, Math.min(1, e.v));
      else if (e.k === 'mod') this.mod = Math.max(0, Math.min(1, e.v));
      else if (e.k === 'at') this.at = Math.max(0, Math.min(1, e.v));
    }
  }
  /* Sin concatenar claves: con el Schlagwerk a FORMANTES esto corre cada 16
     muestras, y `p['ff' + n]` son cadenas nuevas cada vez —la lección de la
     matriz de Raids—. */
  formantes(fMul) {
    const p = this.p;
    for (let j = 0; j < 4; j++) {
      const ff = j === 0 ? p.ff1 : j === 1 ? p.ff2 : j === 2 ? p.ff3 : p.ff4;
      const fq = j === 0 ? p.fq1 : j === 1 ? p.fq2 : j === 2 ? p.fq3 : p.fq4;
      /* La matriz mueve el formante en RECORRIDO DE MANDO: el mando va de 80 a
         8000 Hz en escala logarítmica, un factor 100, así que una cantidad de 1
         lo lleva de punta a punta. El Schlagwerk va encima, en octavas. */
      const fm = this.fm[j];
      const ffm = fm ? Math.max(80, Math.min(8000, ff * Math.pow(100, fm))) : ff;
      const fc = Math.max(40, Math.min(sampleRate * 0.45, ffm * fMul));
      const q = 0.6 * Math.pow(50, fq / 100);   // de 0,6 a 30
      const g = Math.tan(Math.PI * fc / sampleRate), k = 1 / q;
      const a1 = 1 / (1 + g * (g + k));
      this.ca1[j] = a1; this.ca2[j] = g * a1; this.ca3[j] = g * g * a1; this.ck[j] = k;
      // el paso bajo de detrás: a tres veces el formante, para limar lo que la saturación añade
      this.clp[j] = 1 - Math.exp(-2 * Math.PI * Math.min(sampleRate * 0.4, fc * 3) / sampleRate);
    }
  }
  /* Las ocho ranuras a rutas[destino] = [origen, cantidad, …], y una bandera
     por familia de destinos: lo que no se modula no se calcula. */
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    const h = d => r[d] !== undefined;
    this.mFor = h(MX_D_F1) || h(MX_D_F2) || h(MX_D_F3) || h(MX_D_F4) || h(MX_D_FTODOS);
    this.mLfo = h(MX_D_L1R) || h(MX_D_L2R) || h(MX_D_L3R);
    const mixAntes = this.mMix;
    this.mMix = h(MX_D_MIX);
    if (!this.mFor) this.fm.fill(0);
    if (mixAntes && !this.mMix && this.div) this.divisores(false);   // vuelve a la del conmutador
  }
  /* Los orígenes: los LFOs y la nota y la velocidad, bipolares; la presión y
     los dos Schlagwerk, unipolares, como las envolventes de Raids. */
  /* Envoltorio pequeño y el cuerpo en `modAtE`, con el valor por `this.mdA`
     (ver el de Surgeon, 30-nov-2026). */
  modAt(dst) {
    const a = this.mdA || (this.mdA = new Float64Array(4));
    this.modAtE(dst); return a[0];
  }
  modAtE(dst) {
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 3 ? (this.at >= 0 ? this.at : this.pres) : s === 4 ? this.vel * 2 - 1
        : s === 5 ? (this.pNota - 60) / 24 : s === 6 ? this.se[0] : s === 7 ? this.se[1] : this.__susS || 0;
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  /* Los tres LFOs, los de Texcel: se leen al principio del tramo y avanzan lo
     que dura. Su velocidad se modula como factor —±1 multiplica o divide por
     cuatro—, como en Raids y HarmOSC. */
  lfos(m) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    /* Las ranuras con multiplicador, con la misma fase de principio de tramo. */
    if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
    let r1 = p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.hayRutas && this.mLfo) {
      const q1 = this.modAt(MX_D_L1R), q2 = this.modAt(MX_D_L2R), q3 = this.modAt(MX_D_L3R);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  process(_, outputs) {
    const out = outputs[0], n = out[0].length, p = this.p, f0 = currentFrame;
    const dt = 1 / sampleRate;
    for (let c = 0; c < out.length; c++) out[c].fill(0);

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

    /* En silencio no se calcula nada: una pista con el Mixtronium parado no
       cuesta. Lo que se congela —la fase, los filtros— no se oye al volver,
       porque vuelve desde amplitud cero. Se decide por celdas de 128 muestras
       contadas desde la trama 0 (29-nov-2026, fase 1 del motor nativo): con
       bloques de 128 es lo de siempre, y con otro tamaño el LFO y el ritmo de
       control despiertan en la misma muestra. */

    const gOut = Math.pow(10, p.vol / 20) * MX_GAN;
    const rat = Math.pow(2, p.oct + p.fin / 1200);
    const psens = p.psens / 100;
    const cSub = 1 - Math.exp(-dt / 0.003);                  // subida: 3 ms, lo que tarda el dedo en apoyarse
    const cPres = 1 - Math.exp(-dt / 0.02);                  // cambios de presión con la nota puesta
    const cRel = 1 - Math.exp(-dt * 6.9 / Math.max(0.005, p.rel));   // `rel`: segundos hasta −60 dB
    const nP = p.nP / 100, lv0 = p.n1 / 100, lv1 = p.n2 / 100, lv2 = p.n3 / 100, lv3 = p.n4 / 100;
    const nR = p.ruido / 100, nDir = p.dir / 100;
    const fn0 = p.fn1 / 100, fn1 = p.fn2 / 100, fn2 = p.fn3 / 100, fn3 = p.fn4 / 100;
    const vibF = p.vibF, vibP = p.vibP;
    // Schlagwerk
    const sm0 = Math.round(p.s1m), sm1 = Math.round(p.s2m);
    const sd0 = Math.round(p.s1d), sd1 = Math.round(p.s2d);
    const sc0 = p.s1c / 100, sc1 = p.s2c / 100;
    const sA0 = dt / Math.max(0.0005, p.s1a), sA1 = dt / Math.max(0.0005, p.s2a);
    const sR0 = Math.exp(-dt * 6.9 / Math.max(0.005, p.s1r)), sR1 = Math.exp(-dt * 6.9 / Math.max(0.005, p.s2r));
    const sP0 = 1 / Math.max(0.05, p.s1f), sP1 = 1 / Math.max(0.05, p.s2f);
    const fModFor = (sm0 && sd0 === 3) || (sm1 && sd1 === 3);
    const hay = this.hayRutas, fBloque = fModFor || (hay && this.mFor);
    if (!fBloque) this.formantes(1);

    const ic1 = this.ic1, ic2 = this.ic2, lp = this.lp, ca1 = this.ca1, ca2 = this.ca2, ca3 = this.ca3, ck = this.ck, clp = this.clp;
    const cnt = this.cnt, div = this.div;
    /* Lo que la matriz mueve, a razón de control —cada 16 muestras—: niveles,
       tono, vibrato y volumen. Sin ninguna ruta se queda en lo de los mandos. */
    let bP = nP, b0 = lv0, b1 = lv1, b2 = lv2, b3 = lv3, bR = nR, bDir = nDir;
    let semiMod = 0, profMod = 0, gMod = 1;

    for (let i = 0; i < n; i++) {
      if ((f0 + i) % 128 === 0) {
        const fc = f0 + i + 128;
        this.dormida = !(qi < pend.length && pend[qi].f < fc) && !this.q.some(e => e.f < fc)
          && !this.gate && this.a < 1e-6 && !this.kill;
      }
      if (this.dormida) { i += 127 - ((f0 + i) % 128); continue; }
      while (qi < pend.length && pend[qi].f <= f0 + i) this.evento(pend[qi++]);

      // --- el Schlagwerk: dos A/R, disparados o libres ---
      for (let j = 0; j < 2; j++) {
        const m = j ? sm1 : sm0;
        if (!m) continue;
        if (m === 2) {                       // LIBRE: se dispara solo, a su frecuencia
          this.sT[j] += dt;
          if (this.sT[j] >= (j ? sP1 : sP0)) { this.sT[j] = 0; this.sEt[j] = 1; }
        }
        const et = this.sEt[j];
        if (et === 1) { this.se[j] += j ? sA1 : sA0; if (this.se[j] >= 1) { this.se[j] = 1; this.sEt[j] = 2; } }
        else if (et === 2) this.se[j] *= j ? sR1 : sR0;
      }
      let gVol = 1, gPri = 1, gSub = 1, fMul = 1;
      if (sm0) {
        const v = 1 - sc0 + sc0 * this.se[0];
        if (sd0 === 0) gVol *= v; else if (sd0 === 1) gPri *= v; else if (sd0 === 2) gSub *= v;
        else fMul *= Math.pow(2, 2 * sc0 * this.se[0]);
      }
      if (sm1) {
        const v = 1 - sc1 + sc1 * this.se[1];
        if (sd1 === 0) gVol *= v; else if (sd1 === 1) gPri *= v; else if (sd1 === 2) gSub *= v;
        else fMul *= Math.pow(2, 2 * sc1 * this.se[1]);
      }
      if (((f0 + i) % MX_BLOQUE) === 0) {
        this.lfos(MX_BLOQUE);
        if (hay) {
          semiMod = this.modAt(MX_D_TONO) * 24;                       // ±1 → ±2 octavas
          bP = mxRecorta(nP + this.modAt(MX_D_PRI), 0, 1);
          b0 = mxRecorta(lv0 + this.modAt(MX_D_SA), 0, 1); b1 = mxRecorta(lv1 + this.modAt(MX_D_SB), 0, 1);
          b2 = mxRecorta(lv2 + this.modAt(MX_D_SC), 0, 1); b3 = mxRecorta(lv3 + this.modAt(MX_D_SD), 0, 1);
          bR = mxRecorta(nR + this.modAt(MX_D_RUIDO), 0, 1);
          bDir = mxRecorta(nDir + this.modAt(MX_D_DIR), 0, 1);
          profMod = this.modAt(MX_D_VIB) * 100;                      // en recorrido: 0 a 100 cents
          gMod = mxRecorta(1 + this.modAt(MX_D_VOL), 0, 2);
          if (this.mFor) {
            const todos = this.modAt(MX_D_FTODOS);
            this.fm[0] = this.modAt(MX_D_F1) + todos; this.fm[1] = this.modAt(MX_D_F2) + todos;
            this.fm[2] = this.modAt(MX_D_F3) + todos; this.fm[3] = this.modAt(MX_D_F4) + todos;
          }
          /* La mixtura, por la matriz: el pedal de Sala movido por un LFO. Una
             cantidad de 1 recorre las tres. */
          if (this.mMix) {
            const me = Math.max(0, Math.min(2, Math.round(p.mix + this.modAt(MX_D_MIX) * 2)));
            if (me !== this.mixAct) { this.mixAct = me; this.divisores(false); }
          }
        }
        if (fBloque) this.formantes(fMul);
      }

      // --- amplitud: la presión, con la sensibilidad y la expresión ---
      const pr = this.at >= 0 ? this.at : this.pres;
      const tgt = this.gate ? (1 - psens + psens * pr * pr) * this.expr : 0;
      if (tgt > this.a) this.a += (tgt - this.a) * cSub;
      else this.a += (tgt - this.a) * (this.gate ? cPres : cRel);

      // --- altura: portamento, octava, rueda y vibrato ---
      if (this.gN > 0) { this.fAct *= this.gStep; if (--this.gN === 0) this.fAct = this.fTgt; }
      let semi = this.bend * 2 + semiMod;
      const prof = vibP + this.mod * 50 + profMod;      // cents: el CC1 añade hasta medio semitono
      if (prof > 0) { this.vph += vibF * dt; if (this.vph >= 1) this.vph -= 1; semi += Math.sin(6.283185307179586 * this.vph) * prof / 100; }
      const f = Math.min(sampleRate * 0.45, this.fAct * rat * (semi ? Math.pow(2, semi / 12) : 1));
      const dph = f * dt;

      // --- el principal y los cuatro divisores ---
      this.ph += dph;
      if (this.ph >= 1) {
        this.ph -= 1;
        if (++cnt[0] >= div[0]) cnt[0] = 0;
        if (++cnt[1] >= div[1]) cnt[1] = 0;
        if (++cnt[2] >= div[2]) cnt[2] = 0;
        if (++cnt[3] >= div[3]) cnt[3] = 0;
      }
      /* Los divisores se leen del array en cada muestra y no de una copia del
         bloque: la matriz puede cambiar de mixtura a mitad de uno. */
      const ph = this.ph, d0 = div[0], d1 = div[1], d2 = div[2], d3 = div[3];
      let x = bP * gPri * (2 * ph - 1 - rdBlep(ph, dph));
      let ps = (cnt[0] + ph) / d0, sub = b0 * (2 * ps - 1 - rdBlep(ps, dph / d0));
      ps = (cnt[1] + ph) / d1; sub += b1 * (2 * ps - 1 - rdBlep(ps, dph / d1));
      ps = (cnt[2] + ph) / d2; sub += b2 * (2 * ps - 1 - rdBlep(ps, dph / d2));
      ps = (cnt[3] + ph) / d3; sub += b3 * (2 * ps - 1 - rdBlep(ps, dph / d3));
      x += sub * gSub;
      if (bR > 0) {
        this.ruidoS = (this.ruidoS * 1664525 + 1013904223) >>> 0;
        x += bR * (this.ruidoS / 2147483648 - 1);
      }

      // --- los cuatro formantes: paso banda, saturación y paso bajo ---
      let y = x * bDir;
      for (let j = 0; j < 4; j++) {
        const L = j === 0 ? fn0 : j === 1 ? fn1 : j === 2 ? fn2 : fn3;
        if (L <= 0) continue;
        const v3 = x - ic2[j];
        const v1 = ca1[j] * ic1[j] + ca2[j] * v3;
        const v2 = ic2[j] + ca2[j] * ic1[j] + ca3[j] * v3;
        ic1[j] = 2 * v1 - ic1[j]; ic2[j] = 2 * v2 - ic2[j];
        // `v1 · k` es el paso banda con ganancia 1 en el centro, sea cual sea la Q
        const s = Math.tanh(L * v1 * ck[j]);
        lp[j] += (s - lp[j]) * clp[j];
        y += lp[j];
      }

      let o = y * this.a * gVol * gMod * gOut;
      /* El pánico: 4 ms de rampa y, al acabar, también el bloqueador de
         continua a cero —si no, su cola seguía saliendo a −73 dB—. */
      if (this.kill > 0) { o *= this.kill / this.killN; if (--this.kill === 0) { this.a = 0; this.dcx = 0; this.dcy = 0; o = 0; } }
      const o2 = o - this.dcx + 0.99929 * this.dcy;
      this.dcx = o; this.dcy = o2;
      out[0][i] = o2; if (out.length > 1) out[1][i] = o2;
    }

    return true;
  }
}
registerProcessor('mixtronium-proc', MixtroniumProcessor);

