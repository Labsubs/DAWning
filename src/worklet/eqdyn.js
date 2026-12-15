/* ============================================================================
   EQDYN · ecualizador dinamico y compresor multibanda
   DOS APARATOS EN UNO, y no por ahorrar sitio: comparten TODO lo que cuesta
   —cuatro bandas con umbral, ratio, ataque y caida propios— y se diferencian
   solo en DONDE se aplica la ganancia que sale de esa cuenta. Tenerlos
   separados habria sido escribir dos veces el mismo detector.

     DINAMICA    · cuatro filtros —campana o estante— cuya GANANCIA se mueve
                   con el nivel de su propia banda. Por debajo del umbral no se
                   monta ningun filtro: la senal no pasa por una campana plana,
                   pasa por NADA, y por eso EQDyn es transparente bit a bit.
     MULTIBANDA  · la senal se PARTE en cuatro con crossovers Linkwitz-Riley
                   de cuarto orden, cada trozo lleva su compresor y se suman.

   LO QUE SIGNIFICA LA FRECUENCIA CAMBIA CON EL MODO, y es lo unico de este
   dispositivo que hay que aprenderse: en DINAMICA es el CENTRO de la banda; en
   MULTIBANDA es donde la banda EMPIEZA. La primera empieza en cero, asi que
   alli su frecuencia no pinta nada y el panel no la ensena.

   LOS ALLPASS NO SON ADORNO. Un arbol de tres cortes deja cada banda con una
   fase distinta —la de abajo ha pasado por un corte y la de arriba por tres—,
   y al sumarlas salen muescas de varios decibelios en los cruces. La banda 1
   pasa ademas por el allpass de los cortes 2 y 3, y la banda 2 por el del
   corte 3: con eso la suma vuelve a ser PLANA EN MAGNITUD. En fase no lo es, y
   no puede serlo: un multibanda retrasa los graves respecto a los agudos, y
   eso es lo que de verdad cuesta usarlo en un master. Y la señal SECA de la
   mezcla pasa por los allpass de los tres cortes, o a media mezcla la seca y
   la mojada se restan en los cruces.
   ========================================================================== */
const EQD_NB = 4;                                   // cuatro bandas, en los dos modos
const EQD_LRQ = Math.SQRT1_2;                       // 0,7071: dos Butterworth = un LR4
const EQD_FDEF = [120, 400, 2000, 6000];
/* Cuantos decibelios tiene que moverse la ganancia para rehacer los
   coeficientes de la campana. Rehacerlos en CADA muestra cuesta un seno, un
   coseno y seis divisiones por banda y por muestra; esperar al siguiente
   bloque deja el ataque en 2,7 ms, que para un de-esser llega tarde. Cinco
   centesimas de decibelio no se oyen y acotan el gasto. */
const EQD_PASO = 0.05;
/* El bloque que se procesa cuando no llega ninguno: vacío, y `|| 0` lo lee
   como silencio. */
const EQD_MUDO = [new Float32Array(0)];

class EqDynProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { modo: 0, out: 0, mix: 1 };
    const bq = n => { const a = []; for (let i = 0; i < n; i++) a.push(new BQ()); return a; };
    this.b = [];
    for (let i = 0; i < EQD_NB; i++) this.b.push({
      on: 1, tipo: 0, f: EQD_FDEF[i], q: 1, g: -6, th: -24, rat: 4, atk: 10, rel: 200,
      eq: new BQ(), det: new BQ(),
      gDb: 0,                       // lo que la banda aplica AHORA, en dB
      gCo: 1e9,                     // con que ganancia se calcularon los coeficientes
      fP: -1, qP: -1,               // memoria del detector
      red: 0                        // para el medidor del panel
    });
    /* Los tres cortes: un LR4 paso bajo y otro paso alto cada uno, y un LR4
       son DOS biquads Butterworth en cascada. */
    this.xo = [];
    for (let k = 0; k < 3; k++) this.xo.push({ lp: bq(2), hp: bq(2), fP: -1 });
    /* Y los tres compensadores de fase. `ap[0]` es el corte 2 sobre la banda 1,
       `ap[1]` el corte 3 sobre la banda 1 y `ap[2]` el corte 3 sobre la banda 2.
       El allpass de un LR4 es su paso bajo MAS su paso alto, y esa suma cabe
       en UN biquad allpass de la misma Q (`BQ.allpass`): uno donde había
       cuatro.
       `seca`, los tres cortes sobre la señal SECA de la mezcla. La suma de las
       cuatro bandas es la entrada pasada por los allpass de los tres cortes;
       la seca, sin pasar por ellos, llegaba con otra fase, y a MEZCLA
       intermedia las dos se restaban en los cruces —medido, −18,8 dB a
       1,5 kHz con MEZCLA 0,5—. Por los mismos tres sale en fase con la mojada
       y la mezcla es plana. Con esto el multibanda hace 18 biquads por canal,
       y antes hacía 24. */
    this.ap = [new BQ(), new BQ(), new BQ()];
    this.seca = [new BQ(), new BQ(), new BQ()];
    this.apF = [-1, -1, -1, -1, -1, -1];          // con que corte se calculo cada uno
    this.quieto = false;
    /* Los cuatro trozos de cada canal, reservados UNA vez. Un array por muestra
       son 96.000 objetos por segundo para el recolector de basura, y el
       recolector de basura en el hilo de audio se oye. */
    this.L = new Float64Array(EQD_NB);
    this.R = new Float64Array(EQD_NB);
    this.cuenta = 0;
    this.port.onmessage = e => {
      const m = e.data; if (!m) return;
      if (m.t !== 'p') return;
      /* Las claves de banda son `f1`, `th3`, `atk2`…: el nombre y el numero.
         Una sola via de mensajes para los cuarenta mandos, en vez de una tabla
         que haya que mantener a la par de la ficha. */
      const k = m.k, ult = k.charCodeAt(k.length - 1) - 49;   // '1' → 0
      if (ult >= 0 && ult < EQD_NB) this.b[ult][k.slice(0, -1)] = +m.v;
      else this.p[k] = +m.v;
    };
  }
  /* Un LR4: dos Butterworth iguales en cascada, paso bajo y paso alto. */
  lr(par, f, sr) {
    if (f === par.fP) return;
    par.fP = f;
    par.lp[0].pass(f, EQD_LRQ, sr, false); par.lp[1].pass(f, EQD_LRQ, sr, false);
    par.hp[0].pass(f, EQD_LRQ, sr, true); par.hp[1].pass(f, EQD_LRQ, sr, true);
  }
  lr4(par, c, x, alto) {
    const a = alto ? par.hp : par.lp;
    return a[1].proc(c, a[0].proc(c, x));
  }
  /* Un allpass de LR4, rehecho solo si cambia su corte. */
  apf(k, bq, f, sr) {
    if (f === this.apF[k]) return;
    this.apF[k] = f; bq.allpass(f, EQD_LRQ, sr);
  }

  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length;
    /* SIN ENTRADA —nada conectado delante, o lo de delante ya no suena— el
       bloque llega VACÍO. Volver sin más dejaba la balística donde estaba: el
       medidor y la curva viva se quedaban en el último movimiento —12 dB
       segundo y medio después— y la cola de los filtros se cortaba en seco.
       Se procesa como SILENCIO hasta que todo ha vuelto a cero —`quieto`, que
       se decide al mandar la lectura— y sólo entonces se ahorra la cuenta. */
    const vacio = !inputs[0] || !inputs[0].length;
    if (!vacio) this.quieto = false;
    else if (this.quieto) { out.forEach(o => o.fill(0)); return true; }
    const inp = vacio ? EQD_MUDO : inputs[0];
    const sr = sampleRate, B = this.b, L = this.L, R = this.R;
    const multi = this.p.modo > 0.5;
    const og = Math.pow(10, (this.p.out || 0) / 20);
    const mix = Math.max(0, Math.min(1, this.p.mix));
    const in1 = inp[Math.min(1, inp.length - 1)] || inp[0];

    /* Los cortes, ORDENADOS. Dos crossovers cruzados —el de arriba por debajo
       del de abajo— no son un ajuste raro sino una banda de ancho negativo, y
       eso es una muesca enorme en mitad del espectro. Se separan un 5 % como
       minimo y manda el de abajo. */
    let ant = 20;
    const c0 = ant = Math.max(21, Math.min(sr * 0.45, B[1].f));
    const c1 = ant = Math.max(ant * 1.05, Math.min(sr * 0.45, B[2].f));
    const c2 = Math.max(ant * 1.05, Math.min(sr * 0.45, B[3].f));
    if (multi) {
      this.lr(this.xo[0], c0, sr); this.lr(this.xo[1], c1, sr); this.lr(this.xo[2], c2, sr);
      const A = this.ap, S = this.seca;
      this.apf(0, A[0], c1, sr); this.apf(1, A[1], c2, sr); this.apf(2, A[2], c2, sr);
      this.apf(3, S[0], c0, sr); this.apf(4, S[1], c1, sr); this.apf(5, S[2], c2, sr);
    }
    /* La balistica, por banda y por bloque: `atk` y `rel` llegan en ms. */
    if (!this.bal) this.bal = [0, 1, 2, 3, 4].map(() => new Float64Array(EQD_NB));   // una vez, no por bloque
    const BL = this.bal, aA = BL[0], aR = BL[1], gLin = BL[2], thB = BL[3], ratB = BL[4];
    for (let i = 0; i < EQD_NB; i++) {
      const b = B[i];
      aA[i] = Math.exp(-1 / (Math.max(0.2, b.atk) * 0.001 * sr));
      aR[i] = Math.exp(-1 / (Math.max(2, b.rel) * 0.001 * sr));
      gLin[i] = Math.pow(10, b.g / 20);
      thB[i] = b.th; ratB[i] = Math.max(1, b.rat);
      if (!multi && (b.f !== b.fP || b.q !== b.qP)) {
        b.fP = b.f; b.qP = b.q;
        b.det.bandpass(b.f, b.q, sr);
        b.gCo = 1e9;                                  // y la campana, tambien
      }
    }
    const red = [0, 0, 0, 0];

    for (let j = 0; j < n; j++) {
      const x0 = inp[0][j] || 0;
      const x1 = nc > 1 ? (in1[j] || 0) : x0;
      let y0, y1, s0 = x0, s1 = x1;                  // la seca de la mezcla

      if (multi) {
        /* EL ARBOL, de arriba abajo, y cada rama que se queda corta pasa por el
           allpass de los cortes que NO ha visto. */
        for (let c = 0; c < 2; c++) {
          const x = c ? x1 : x0, dst = c ? R : L;
          const bajo = this.lr4(this.xo[0], c, x, false);
          const r1 = this.lr4(this.xo[0], c, x, true);
          const b2 = this.lr4(this.xo[1], c, r1, false);
          const r2 = this.lr4(this.xo[1], c, r1, true);
          dst[2] = this.lr4(this.xo[2], c, r2, false);
          dst[3] = this.lr4(this.xo[2], c, r2, true);
          dst[0] = this.ap[1].proc(c, this.ap[0].proc(c, bajo));
          dst[1] = this.ap[2].proc(c, b2);
          const sc = this.seca[2].proc(c, this.seca[1].proc(c, this.seca[0].proc(c, x)));
          if (c) s1 = sc; else s0 = sc;
        }
        y0 = 0; y1 = 0;
        for (let i = 0; i < EQD_NB; i++) {
          const b = B[i];
          let g = 1;
          if (b.on > 0.5) {
            /* El detector oye la SUMA de los dos canales, como el Compress:
               comprimir cada canal por su cuenta desplaza el estereo, que es
               justo lo que no se quiere de un bus. */
            const d = (L[i] + R[i]) * 0.5;
            const dB = 20 * Math.log10(Math.max(d < 0 ? -d : d, 1e-9));
            const sobre = dB - thB[i];
            const obj = sobre > 0 ? -(1 - 1 / ratB[i]) * sobre : 0;
            b.gDb = (obj < b.gDb ? aA[i] : aR[i]) * b.gDb + (1 - (obj < b.gDb ? aA[i] : aR[i])) * obj;
            g = Math.pow(10, b.gDb / 20);
            if (-b.gDb > red[i]) red[i] = -b.gDb;
          } else b.gDb = 0;
          /* Aqui `g` de la ficha es la RECUPERACION: lo que se le devuelve a la
             banda despues de apretarla. */
          y0 += L[i] * g * gLin[i];
          y1 += R[i] * g * gLin[i];
        }
      } else {
        /* DINAMICA. El detector va sobre la suma mono pasada por el paso banda
           de la propia banda: lo que decide si la campana se mueve es lo que
           hay DENTRO de ella, no el nivel general. */
        const mono = (x0 + x1) * 0.5;
        y0 = x0; y1 = x1;
        for (let i = 0; i < EQD_NB; i++) {
          const b = B[i];
          if (b.on <= 0.5 || b.g === 0) { b.gDb = 0; if (b.gCo !== 0) b.gCo = 0; continue; }
          const d = b.det.proc(0, mono);
          const dB = 20 * Math.log10(Math.max(d < 0 ? -d : d, 1e-9));
          const sobre = dB - thB[i];
          /* CUANTO se mueve: lo que pasa del umbral dividido por el ratio, y
             nunca mas que el RANGO. HACIA DONDE: el signo del rango. Negativo,
             la banda corta cuando suena fuerte —un de-esser, un bus que se
             enturbia en los estribillos—; positivo, realza, que es la dinamica
             «hacia arriba» y sirve para devolverle cuerpo a una voz solo
             cuando de verdad canta. */
          let mov = sobre > 0 ? (1 - 1 / ratB[i]) * sobre : 0;
          const tope = b.g < 0 ? -b.g : b.g;
          if (mov > tope) mov = tope;
          const obj = b.g < 0 ? -mov : mov;
          const om = obj < 0 ? -obj : obj, gm = b.gDb < 0 ? -b.gDb : b.gDb;
          const a = om > gm ? aA[i] : aR[i];
          b.gDb = a * b.gDb + (1 - a) * obj;
          const m = b.gDb < 0 ? -b.gDb : b.gDb;
          if (m > red[i]) red[i] = m;
          /* LA TRANSPARENCIA ES ESTO: con la ganancia practicamente en cero no
             se monta filtro ninguno y la muestra sale como entro. Una campana
             de 0 dB no es plana del todo en simple precision, y «casi
             transparente» en un dispositivo que va a estar puesto en un bus
             todo el rato no es transparente. */
          const dif = b.gDb - b.gCo;
          if (dif > EQD_PASO || dif < -EQD_PASO || (m < 1e-4 && b.gCo !== 0)) {
            b.gCo = m < 1e-4 ? 0 : b.gDb;
            if (b.gCo !== 0) {
              const est = b.tipo > 0.5 && (i === 0 || i === EQD_NB - 1);
              if (est) b.eq.shelf(b.f, b.gCo, sr, i === EQD_NB - 1);
              else b.eq.peaking(b.f, b.q, b.gCo, sr);
            }
          }
          if (b.gCo === 0) continue;
          y0 = b.eq.proc(0, y0);
          if (nc > 1) y1 = b.eq.proc(1, y1);
        }
      }
      out[0][j] = s0 + (y0 * og - s0) * mix;
      if (nc > 1) out[1][j] = s1 + (y1 * og - s1) * mix;
    }
    /* La lectura del medidor cae despacio para poder verla, y se manda cada
       ocho bloques y no cada uno, como la del Compress. */
    for (let i = 0; i < EQD_NB; i++) B[i].red = Math.max(red[i], B[i].red * 0.86);
    if ((this.cuenta = (this.cuenta + 1) & 7) === 0) {
      const m = this.mMsg || (this.mMsg = { red: [0, 0, 0, 0] });   // siempre el mismo objeto: postMessage lo clona
      for (let i = 0; i < 4; i++) m.red[i] = B[i].red;
      this.port.postMessage(m);
      /* Quieto: sin entrada y con la lectura que acaba de salir ya en cero —el
         panel la redondea a la décima—. Desde aquí no queda nada que soltar. */
      this.quieto = vacio && B[0].red < 1e-3 && B[1].red < 1e-3 && B[2].red < 1e-3 && B[3].red < 1e-3;
    }
    return true;
  }
}
registerProcessor('eqdyn-proc', EqDynProcessor);

