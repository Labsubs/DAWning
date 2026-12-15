/* ============================================================================
   EL PREVIO DE LA ENTRADA (`pre`)
   Lo primero del canal, como en una consola: 0 LIMPIO —la ganancia sin color
   de siempre— o uno de los cuatro previos de RetrAmp, en el orden de la ficha:
   1 CLASE A (`PreClaseA`), 2 DISCRETO (`PreDiscreto`), 3 VÁLVULA
   (`PreValvula`) y 4 CONSOLA (`PreConsola`). La FASE va delante, sobre lo que
   entra —en el aparato se cruzan las patas de la entrada—: con un previo
   asimétrico no es lo mismo invertir antes que después.
   · El mando de Entrada (`gain`) es la GANANCIA del previo, y su SALIDA se
     queda a 0 dB: el nivel lo devuelve la Salida del canal, como en una
     consola. Así el mando significa lo mismo en los cinco. Medido a 0 VU
     (−18 dBFS RMS): un 1 kHz sube lo que dice el mando, ±0,02 dB, hasta +18 en
     los tres de estado sólido y hasta +6 en la VÁLVULA —con +12, 11,8: ya
     comprime—; y una mezcla con 17 dB de cresta, a menos de 0,2 dB con 0 y
     +6 en los tres, y −0,3 y −0,8 en la VÁLVULA. Pasar de LIMPIO a un previo con el mismo
     ajuste no cambia el nivel, sólo el color. Compensarlo dentro dejaría el
     compresor, la puerta y el drive sin la ganancia que en LIMPIO les llega.
   · La VÁLVULA va con NIVEL 0 y voz MODERNA, sus valores de fábrica. GANANCIA
     empuja las dos válvulas a la vez y ya recorre su color: a 0 VU, 0,06 %
     con 0 dB, 0,29 % con +6 (el 2.º, 7 dB por encima del 3.º), 1,8 % con +12
     (a la par) y 10 % con +18 (impar). NIVEL —la primera válvula sola: con
     +12 y −12, 0,28 % y el 2.º 21 dB arriba— y VOZ serían dos mandos que sólo
     tiene uno de los cinco, y en la columna de tres no caben (con un cuarto
     mando la ENTRADA pide 293 px): son de RetrAmp.
   LA LATENCIA ES LA DE LO QUE ESTÁ PUESTO (`stripLatencia`): SOBRE4_LAT con
   un previo, SOBRE4_LAT con el compresor encendido en FET u OPTO —corren a
   ×4, `CompSobre`— y SOBRE8_LAT con el drive subido; LIMPIO, BUS, el
   compresor apagado y el drive a cero no retrasan nada. Lo pidió Lord
   Labsubs el 3-oct-2026: la PDC tiene que actuar cuando algo retrasa, no
   siempre. Hasta entonces el Labstrip retrasaba 73 muestras siempre, porque
   una latencia que cambia obliga a mover los retardos de las OTRAS pistas, y
   de golpe eso es un chasquido en todas —medido, la segunda diferencia de un
   tono de 200 Hz en la pista de al lado, 170 veces la del régimen—. Ahora la
   PDC se DESLIZA (ver `pdcAplicar`). La clave externa sigue a la entrada: va
   por su línea (`kRet`) sólo con un previo puesto.
   Dentro del canal, cada cambio de lo que retrasa es un FUNDIDO de 20 ms
   (STRIP_XF) entre la vía de antes y la de después —el previo como hasta
   ahora, el compresor con su encendido como un cuarto «modelo», `cw[3]`, y
   el drive con `dW`—: las dos vías van separadas lo que retrasa la etapa, así
   que durante el fundido suena un peine corto, pero no un salto.
   CAMBIAR DE PREVIO EN MARCHA, como el MODELO de Compress (`COMP_PREVIO`,
   `COMP_FUNDIDO`): el previo que entra arranca limpio —recién puesto, sin
   nada de la última vez que sonó—, corre 30 ms sin oírse y se funde con el
   que sale en 20 ms. LIMPIO no tiene estado y entra sin espera. Entre dos
   previos lo que se funde llega alineado y en fase, y no hace hueco ni peine;
   entre LIMPIO y un previo van separados SOBRE4_LAT y suena un peine de
   20 ms, en S (`fundeS`) para que no haya quiebro.
   COSTE: el previo que no suena no corre. Medido el canal entero, por muestra
   estéreo: 165 ns en LIMPIO, lo mismo que sin el previo; con un previo, de
   630 a 830 ns (la VÁLVULA, la más cara), y con el drive al 50 %, 980.
   ========================================================================== */
const STRIP_PREVIOS = 5;

/* ----------------------------------------------------------------------------
   LOS COEFICIENTES DEL EQ DE CUATRO BANDAS, en un solo sitio
   Los usan el Labstrip y EQ4. La tabla de parámetros es la misma —`lowG`,
   `lowF`, `lowBell`, `lmG`… — a propósito: así el visor, que reconstruye estos
   mismos coeficientes en el hilo principal para dibujar la curva, sirve para
   los dos sin una línea de diferencia.
   VINTAGE estrecha la Q conforme sube la ganancia, como los EQ de consola
   clásicos; MODERN la deja donde dice el mando.
   -------------------------------------------------------------------------- */
function eqCuatroCoefs(p, sr, eq) {
  if (!p.eqOn) { eq.forEach(b => b.bypass()); return; }
  const vin = p.eqChar > 0.5;
  const pq = (q, g) => vin ? q * (1 + Math.abs(g) / 15 * 0.9) : q;
  if (p.lowBell > 0.5) eq[0].peaking(p.lowF, pq(0.9, p.lowG), p.lowG, sr);
  else eq[0].shelf(p.lowF, p.lowG, sr, false);
  eq[1].peaking(p.lmF, pq(p.lmQ, p.lmG), p.lmG, sr);
  eq[2].peaking(p.hmF, pq(p.hmQ, p.hmG), p.hmG, sr);
  if (p.hiBell > 0.5) eq[3].peaking(p.hiF, pq(0.9, p.hiG), p.hiG, sr);
  else eq[3].shelf(p.hiF, p.hiG, sr, true);
}

/* Los dos filtros de paso, también compartidos. Son DOS biquads cada uno —24
   dB por octava— y se puentean en los topes del mando, que es lo que hace que
   dejarlos abiertos no cueste nada. */
function eqPasosCoefs(p, sr, hp1, hp2, lp1, lp2) {
  if (p.hp > 21) { hp1.pass(p.hp, 0.707, sr, true); hp2.pass(p.hp, 0.707, sr, true); }
  else { hp1.bypass(); hp2.bypass(); }
  if (p.lp < 21000) { lp1.pass(p.lp, 0.707, sr, false); lp2.pass(p.lp, 0.707, sr, false); }
  else { lp1.bypass(); lp2.bypass(); }
}

/* ============================ EQ4 ============================
   El ecualizador del Labstrip, suelto. Mismos coeficientes, mismos parámetros
   y mismo visor: lo que cambia es que se puede poner en cualquier punto de
   cualquier cadena en vez de venir atado al canal entero.
   ========================================================================== */
class Eq4Processor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { eqOn: 1, eqChar: 0, hp: 20, lp: 22000,
               lowG: 0, lowF: 100, lowBell: 0,
               lmG: 0, lmF: 500, lmQ: 1, hmG: 0, hmF: 3000, hmQ: 1,
               hiG: 0, hiF: 10000, hiBell: 0, out: 0 };
    this.sr = sampleRate;
    this.hpF = new BQ(); this.hpF2 = new BQ(); this.lpF = new BQ(); this.lpF2 = new BQ();
    this.eq = [new BQ(), new BQ(), new BQ(), new BQ()];
    this.dirty = true;
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') { this.p[m.k] = +m.v; this.dirty = true; }
      else if (m.t === 'all') { Object.assign(this.p, m.v); this.dirty = true; }
    };
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    if (this.dirty) {
      eqPasosCoefs(this.p, this.sr, this.hpF, this.hpF2, this.lpF, this.lpF2);
      eqCuatroCoefs(this.p, this.sr, this.eq);
      this.dirty = false;
    }
    const p = this.p, nc = out.length, n = out[0].length;
    const g = Math.pow(10, Math.max(-24, Math.min(24, p.out)) / 20);
    for (let c = 0; c < nc; c++) {
      const src = inp[c] || inp[0], dst = out[c];
      for (let i = 0; i < n; i++) {
        let x = src[i];
        x = this.hpF.proc(c, x); x = this.hpF2.proc(c, x);
        x = this.lpF.proc(c, x); x = this.lpF2.proc(c, x);
        if (p.eqOn) for (let b = 0; b < 4; b++) x = this.eq[b].proc(c, x);
        dst[i] = x * g;
      }
      /* El estado de un biquad es memoria: un NaN que entre se queda a vivir
         y la pista no vuelve a sonar. Se mira una vez por bloque. */
      if (!Number.isFinite(dst[n - 1])) {
        this.hpF.bypass(); this.hpF2.bypass(); this.lpF.bypass(); this.lpF2.bypass();
        this.eq.forEach(b => b.bypass());
        this.dirty = true; dst.fill(0);
      }
    }
    return true;
  }
}
registerProcessor('eq4-proc', Eq4Processor);

class StripProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, SP_DEF);
    this.sr = sampleRate;
    this.sM = new Float64Array(2);           // la muestra estéreo de trabajo: sin reservar en process()
    this.hpF = new BQ(); this.hpF2 = new BQ(); this.lpF = new BQ(); this.lpF2 = new BQ();
    this.eq = [new BQ(), new BQ(), new BQ(), new BQ()];
    this.envF = 0; this.envS = 0; this.envVS = 0;      // shape
    this.gEnv = 0; this.gGain = 1; this.gHold = 0;     // gate
    this.cEnv = 0; this.gr = 0;                        // compresor
    this.scHp1 = 0; this.scHpY = 0;                   // paso alto de la cadena lateral
    this.cRms = 0;                                   // detector RMS
    this.mIn = 0; this.mOut = 0; this.mGr = 0; this.mCnt = 0;
    /* Sobremuestreo del drive: ×8 con el de la casa (`Sobre`). Se construye
       siempre pero sólo se usa cuando el drive está por encima de cero: es la
       única etapa no lineal fuerte del canal y no tiene sentido pagarla en
       las pistas que no la usan. Hasta el 22-sep-2026 iba a ×6 con el par de
       Warps, cuyo corte cae justo en 24 kHz: lo que el drive generaba entre 24
       y 40 kHz se plegaba casi entero —−50 dB de aliasing audible con una
       nota a 2,5 kHz, −72 ahora— y se comía 4 dB a 20 kHz. */
    this.dSobre = [new Sobre(8), new Sobre(8)];
    this.dOs = new Float32Array(8);
    this.dOn = false;
    /* Con el drive a cero la señal no pasa por el sobremuestreo, que retrasa
       SOBRE8_LAT muestras, y no retrasa nada: la ficha declara la latencia
       con el drive (`stripLatencia`) y encenderlo o apagarlo es un fundido de
       STRIP_XF entre las dos vías (`dW`). */
    this.dW = -1;                             // cuánto suena el drive (0 a 1, en STRIP_XF); −1 hasta el primer bloque
    this.dUlt = 0;                            // el último drive por encima de cero, para fundirlo al quitarlo
    /* Bloqueador de continua a la salida del drive, un polo a 5 Hz. La
       saturación asimétrica —la que da el 2º armónico de válvula— produce
       continua de verdad, y la continua no se oye pero se come el margen del
       limitador y aparece en cualquier medidor honrado. */
    this.dcX = [0, 0]; this.dcY = [0, 0];
    /* FET y OPTO: los modelos de la casa, los mismos de Compress, creados aquí
       y no en `process()`. Sus mandos les llegan en `update()` por estos dos
       objetos, reservados una vez; el paso alto del disparo del canal es su
       `hp`. */
    this.fet = new CompSobre(CompFet, this.sr); this.opto = new CompSobre(CompOptico, this.sr);
    // la vía seca del paralelo de FET y OPTO, con su retraso: llega con ellos
    this.cRet = [new WpRetardo(SOBRE4_LAT), new WpRetardo(SOBRE4_LAT)];
    this.fetP = { fIn: 0, fOut: 0, fAtk: 128, fRel: 235, fRat: 0, hp: 20 };
    this.optP = { oGan: 0, oRed: 45, oLim: 0, hp: 20 };
    /* El peso con que suena cada modelo (0 FET, 1 OPTO, 2 BUS, y 3 el
       compresor APAGADO) y el que manda; −1 hasta el primer bloque. `cPrevio`:
       las muestras que el que entra corre todavía sin oírse (ver
       `cambiaModelo`). */
    this.cw = new Float64Array(4); this.mAct = -1; this.cPrevio = 0;
    this.xfP = 1 / (STRIP_XF * this.sr);
    /* EL PREVIO (ver STRIP_PREVIOS): los cuatro, hechos aquí y no en
       `process()`. `pw` es el peso con que suena cada entrada —0 LIMPIO, 1…4
       los previos—, `pAct` la que manda (−1 hasta el primer bloque) y
       `pPrevio` las muestras que la que entra corre todavía sin oírse. */
    this.pres = [null, new PreClaseA(this.sr), new PreDiscreto(this.sr), new PreValvula(this.sr), new PreConsola(this.sr)];
    this.preP = { gan: 0 };
    this.pw = new Float64Array(STRIP_PREVIOS); this.pAct = -1; this.pPrevio = 0; this.pQuieto = true;
    this.pNPrevio = Math.round(COMP_PREVIO * this.sr); this.pDW = 1 / Math.round(COMP_FUNDIDO * this.sr);
    /* La clave de la cadena lateral, por su línea cuando hay previo: llega
       al compresor a la vez que la señal, que ya ha pasado por él. */
    this.kRet = [new WpRetardo(SOBRE4_LAT), new WpRetardo(SOBRE4_LAT)];
    this.dirty = true;
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') { this.p[m.k] = m.v; this.dirty = true; }
      else if (m.t === 'all') { Object.assign(this.p, m.v); this.dirty = true; }
    };
  }

  update() {
    /* Los coeficientes salen de las mismas dos funciones que usa EQ4: si algún
       día hay que tocar la ley del VINTAGE o el orden de los filtros de paso,
       se toca en un sitio y los dos cambian juntos. */
    eqPasosCoefs(this.p, this.sr, this.hpF, this.hpF2, this.lpF, this.lpF2);
    eqCuatroCoefs(this.p, this.sr, this.eq);
    /* Los mandos de FET y OPTO, a sus modelos. `set` recalcula sólo lo que
       cambia, y el FET los desliza 10 ms con el transporte en marcha. */
    const p = this.p, f = this.fetP, o = this.optP;
    f.fIn = p.fIn; f.fOut = p.fOut; f.fAtk = p.fAtk; f.fRel = p.fRel; f.fRat = p.fRat; f.hp = p.scHp;
    o.oGan = p.oGan; o.oRed = p.oRed; o.oLim = p.oLim; o.hp = p.scHp;
    this.fet.set(f); this.opto.set(o);
    // la GANANCIA de los previos es el mando de Entrada; su SALIDA, 0 dB
    this.preP.gan = +p.gain;
    for (let k = 1; k < STRIP_PREVIOS; k++) this.pres[k].set(this.preP);
    this.dirty = false;
  }

  /* CAMBIAR DE MODELO. El que entra arranca limpio —sin la reducción que le
     quedó de la última vez que sonó, que puede ser de hace minutos—, corre
     COMP_PREVIO sin oírse, como en Compress, y se funde con el que sale en
     STRIP_XF. Sin esa espera entraba sin reducción ninguna y su detector la
     alcanzaba ya sonando: el salto dependía de la fase del tono en el cambio
     (medido, 2,2 a 4,4 veces el régimen en la segunda diferencia); con ella
     queda sólo el codo del fundido lineal al empezar y al acabar, 1 a 1,8
     veces según la fase. Si todavía sonaba —se ha vuelto atrás a mitad
     de un fundido— sigue desde donde iba. En el primer bloque no hay fundido:
     suena el modelo puesto. El OPTO se limpia también ahí, porque desliza su
     GANANCIA 5 ms desde la que tenía, que al construirlo es la de fábrica:
     sin esto subía desde 0 dB al empezar. El FET no lo necesita: hasta que
     suena, sus mandos se aplican de golpe. */
  cambiaModelo(M) {
    const cw = this.cw;
    if (this.mAct < 0) {
      cw[0] = 0; cw[1] = 0; cw[2] = 0; cw[3] = 0; cw[M] = 1;
      this.opto.reset();
    } else if (M === 3) this.cPrevio = 0;   // apagar no tiene estado: se funde ya
    else if (cw[M] === 0) {
      if (M === 0) { this.fet.reset(); this.fet.set(this.fetP); }
      else if (M === 1) this.opto.reset();
      else { this.cEnv = 0; this.gr = 0; this.cRms = 0; this.scHp1 = 0; this.scHpY = 0; }
      this.cPrevio = this.pNPrevio;
    }
    this.mAct = M;
  }

  /* CAMBIAR DE PREVIO (ver STRIP_PREVIOS). El que entra arranca limpio —el
     primer `set` tras `reset` se aplica de golpe— y corre COMP_PREVIO sin
     oírse; LIMPIO, sin espera. Si todavía sonaba —se ha vuelto atrás a mitad
     de un fundido— sigue desde donde iba. En el primer bloque no hay fundido:
     suena el puesto. */
  cambiaPrevio(P) {
    const w = this.pw;
    if (this.pAct < 0) { w.fill(0); w[P] = 1; }
    else if (w[P] === 0) {
      if (P > 0) { const m = this.pres[P]; m.reset(); m.set(this.preP); }
      this.pPrevio = P > 0 ? this.pNPrevio : 0; this.pQuieto = false;
    } else { this.pPrevio = 0; this.pQuieto = false; }
    this.pAct = P;
  }

  /* La ENTRADA con un previo, o con dos fundiéndose; deja en `sM` lo que sigue
     por la cadena. `xL`, `xR`: lo que entra, con la fase; `lL`, `lR`: LIMPIO,
     con su ganancia y sin retraso. El que entra sube mientras los demás bajan
     al mismo paso, y durante el previo no se mueve nadie: la suma de los pesos
     no llega nunca a cero, y la salida se divide por ella. Se oyen en S
     (`fundeS`): LIMPIO va SOBRE4_LAT por delante de los previos. Con uno solo
     sonando su peso es 1 y los demás 0, así que lo que sale es, muestra a
     muestra, ese previo solo. */
  entradaPrevio(P, xL, xR, lL, lR) {
    const w = this.pw, s = this.sM, N = STRIP_PREVIOS;
    if (!this.pQuieto) {
      if (this.pPrevio > 0) this.pPrevio--;
      else {
        const dW = this.pDW; let q = true;
        for (let k = 0; k < N; k++) {
          w[k] = k === P ? Math.min(1, w[k] + dW) : Math.max(0, w[k] - dW);
          if (w[k] !== (k === P ? 1 : 0)) q = false;
        }
        this.pQuieto = q;
      }
    }
    let sw = 0, yL = 0, yR = 0;
    if (w[0] > 0) { const b = fundeS(w[0]); sw += b; yL += b * lL; yR += b * lR; }
    for (let k = 1; k < N; k++) {
      if (w[k] > 0 || k === P) {
        const m = this.pres[k], b = fundeS(w[k]);
        m.paso(xL, xR);
        sw += b; yL += b * m.yL; yR += b * m.yR;
      }
    }
    s[0] = yL / sw; s[1] = yR / sw;
  }

  /* coeficiente de suavizado para un tiempo dado en ms */
  co(ms) { return Math.exp(-1 / (Math.max(0.05, ms) * 0.001 * this.sr)); }

  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0], sc = inputs[1];
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    if (this.dirty) this.update();
    const p = this.p, n = out[0].length, nc = out.length;
    /* Cadena lateral externa: la entrada 1 del nodo. Si no hay nada conectado
       el array viene vacío y el compresor se dispara con su propia señal, que
       es como funcionaba hasta ahora. */
    const scHay = !!(sc && sc.length && sc[0] && sc[0].length);
    // paso alto de un polo SOBRE LA SEÑAL DE DISPARO, no sobre la que se oye
    const scW = Math.max(10, p.scHp || 20) * 2 * Math.PI / this.sr;
    const scA = 1 / (1 + scW);
    const scFiltra = (p.scHp || 20) > 21;

    const ph = p.phase > 0.5 ? -1 : 1, gIn = D2L(p.gain) * ph;
    // el PREVIO que manda (0 LIMPIO), y si hay que empezar a fundir
    const P = Math.max(0, Math.min(STRIP_PREVIOS - 1, p.pre | 0));
    if (P !== this.pAct) this.cambiaPrevio(P);
    const i0 = inp[0], i1 = inp[inp.length > 1 ? 1 : 0];
    const gOut = D2L(p.out), gMk = D2L(p.makeup);
    const par = p.par / 100;

    // shape: tres detectores con ataques DISTINTOS. La diferencia entre el
    // rápido y el medio es el transitorio; entre el lento y el rápido, la cola.
    const aF = this.co(0.3), rF = this.co(30);
    const aS = this.co(18), rS = this.co(250);
    const aVS = this.co(60), rVS = this.co(1200);
    const punch = p.punch / 100, sus = p.sustain / 100;

    // gate
    const gateOn = p.gate > -79;
    const gThr = D2L(p.gate), gRel = this.co(120), gAtk = this.co(1);

    /* COMPRESOR. FET y OPTO son `CompFet` y `CompOptico`, los modelos de
       Compress, con sus mandos; BUS es el compresor de siempre del canal, con
       los suyos. Lo que es de los tres —encendido, paralelo, cadena lateral y
       su paso alto, medidor— lo pone el canal. */
    const M = Math.max(0, Math.min(2, p.model | 0));      // 0 FET, 1 OPTO, 2 BUS
    const Mc = p.compOn ? M : 3;                           // 3: el compresor apagado
    if (Mc !== this.mAct) this.cambiaModelo(Mc);
    const xfP = this.xfP;
    // BUS: rodilla de 6 dB y los tiempos que dicen los mandos
    const knee = 6;
    const cAtk = this.co(p.atk), cRel = this.co(p.rel);
    const slope = 1 - 1 / Math.max(1.01, p.ratio);
    // ventana del detector RMS: 10 ms, corta para seguir la música sin perseguir picos
    const rmsA = this.co(10);
    // FET y OPTO: su makeup, que sube también la vía seca del paralelo
    const gF = D2L(p.fOut), gO = D2L(p.oGan);
    let grMod = 0, aMin = 1, optoCorre = false;          // para el medidor, una vez por bloque

    // drive
    const d = p.drive / 100, dc = p.dchar / 100;
    const dObj = d > 0.001 ? 1 : 0;           // con el drive a cero no hay drive: ver `dW`
    if (this.dW < 0) this.dW = dObj;          // en el primer bloque no hay fundido: suena lo puesto
    /* Bajado a cero, el drive que se funde hacia fuera es el último que
       sonó: con el de cero —ganancia 1, sin compensar— la vía del drive
       cambiaba de nivel de golpe antes de fundirse, un chasquido. */
    if (dObj === 1) this.dUlt = d;
    const dA = dObj === 1 ? d : this.dUlt, dk = 1 + dA * 22;
    const dComp = 1 / (1 + dA * 2.2);

    for (let i = 0; i < n; i++) {
      // --- entrada: el previo, o LIMPIO; y los filtros ---
      const s = this.sM;
      const a0 = i0[i] || 0, a1 = i1[i] || 0;
      // LIMPIO no retrasa: es lo que entra, con su ganancia
      const l0 = a0, l1 = a1;
      if (this.pQuieto && P === 0) { s[0] = l0 * gIn; s[1] = l1 * gIn; }
      else this.entradaPrevio(P, a0 * ph, a1 * ph, l0 * gIn, l1 * gIn);
      /* La clave externa, por la suya si hay previo: llega al compresor a la
         vez que la señal, que ya ha pasado por la entrada. La línea va
         siempre al día, para que al poner un previo no salgan muestras viejas. */
      let kM = 0;
      if (scHay) {
        const s0 = sc[0][i] || 0, r0 = this.kRet[0].process(s0);
        let k0 = P > 0 ? r0 : s0;
        if (sc.length > 1) { const s1 = sc[1][i] || 0, r1 = this.kRet[1].process(s1); k0 = (k0 + (P > 0 ? r1 : s1)) / 2; }
        kM = k0;
      }
      let peak = 0;
      for (let c = 0; c < nc; c++) {
        let x = s[c];
        x = this.hpF.proc(c, x); x = this.hpF2.proc(c, x);
        x = this.lpF.proc(c, x); x = this.lpF2.proc(c, x);
        s[c] = x;
        const a = Math.abs(x); if (a > peak) peak = a;
      }
      this.mIn = Math.max(this.mIn, peak);

      // --- shape: puerta y diseñador de transitorios (detección enlazada) ---
      this.envF += (peak - this.envF) * (peak > this.envF ? (1 - aF) : (1 - rF));
      this.envS += (peak - this.envS) * (peak > this.envS ? (1 - aS) : (1 - rS));
      this.envVS += (peak - this.envVS) * (peak > this.envVS ? (1 - aVS) : (1 - rVS));

      let shapeDb = 0;
      if (punch !== 0) shapeDb += punch * Math.max(0, Math.min(30, L2D(this.envF) - L2D(this.envS))) * 1.2;
      if (sus !== 0) shapeDb += sus * Math.max(0, Math.min(30, L2D(this.envVS) - L2D(this.envF))) * 0.8;
      const shapeG = D2L(Math.max(-24, Math.min(24, shapeDb)));

      let gg = 1;
      if (gateOn) {
        const open = peak > gThr, close = peak < gThr * 0.5;   // histéresis de 6 dB
        if (open) this.gHold = 0.03 * this.sr;
        else if (this.gHold > 0) this.gHold--;
        const target = (open || this.gHold > 0) && !close ? 1 : 0;
        this.gGain += (target - this.gGain) * (target > this.gGain ? (1 - gAtk) : (1 - gRel));
        gg = this.gGain;
      }
      for (let c = 0; c < nc; c++) s[c] *= shapeG * gg;

      // --- EQ ---
      if (p.eqOn) for (let c = 0; c < nc; c++) {
        let x = s[c];
        for (let b = 0; b < 4; b++) x = this.eq[b].proc(c, x);
        s[c] = x;
      }

      // --- compresor ---
      let grDb = 0;
      // la vía seca del paralelo de FET y OPTO, siempre al día
      const xd0 = this.cRet[0].process(s[0]), xd1 = this.cRet[1].process(nc > 1 ? s[1] : s[0]);
      if (Mc !== 3 || this.cw[3] !== 1) {
        /* Los pesos del fundido entre modelos (`cambiaModelo`): el que manda va
           hacia 1 y los otros hacia 0, `xfP` por muestra. Fuera de un cambio
           uno vale 1 y los otros 0, así que lo que sale es, muestra a muestra,
           lo de ese modelo solo. Durante la espera no se mueve ninguno y el que
           entra corre con peso 0: la suma no llega nunca a cero. El cuarto
           peso es el compresor APAGADO, la señal tal cual: encender y apagar
           también se funden, que con FET y OPTO a ×4 son dos vías separadas
           SOBRE4_LAT muestras. */
        const cw = this.cw, funde = cw[Mc] !== 1, oye = this.cPrevio > 0;
        if (oye) this.cPrevio--;
        else if (funde) for (let k = 0; k < 4; k++) {
          const obj = k === Mc ? 1 : 0, d = obj - cw[k];
          cw[k] = d > xfP ? cw[k] + xfP : d < -xfP ? cw[k] - xfP : obj;
        }
        /* Lo que suena de cada uno es su peso en S (`fundeS`): 0 y 1 son 0 y 1,
           y entre medias sale y llega sin quiebro. */
        const e0 = fundeS(cw[0]), e1 = fundeS(cw[1]), e2 = fundeS(cw[2]), e3 = fundeS(cw[3]);
        const x0 = s[0], x1 = nc > 1 ? s[1] : s[0];
        let y0 = 0, y1 = 0;
        if (cw[3] > 0) { y0 += e3 * x0; y1 += e3 * x1; }
        if (cw[2] > 0 || (oye && Mc === 2)) {
          /* BUS. La señal de disparo se arma SIEMPRE igual: primero se suma a
             mono —comprimir cada lado por su cuenta desplazaría el estéreo—,
             luego se filtra, y sólo al final se rectifica. En ese orden:
             filtrar el valor absoluto no es un filtro de disparo, es quitarle
             la continua a la envolvente, que es otra cosa y no la que se
             quiere. */
          let pk = 0;
          if (scFiltra || scHay) {
            let dsum = 0;
            if (scHay) dsum = kM;
            else { for (let c = 0; c < nc; c++) dsum += s[c]; dsum /= nc; }
            if (scFiltra) {
              const xh = scA * (this.scHpY + dsum - this.scHp1);
              this.scHp1 = dsum; this.scHpY = xh; dsum = xh;
            }
            if (p.det > 0.5) { this.cRms = rmsA * this.cRms + (1 - rmsA) * dsum * dsum; pk = Math.sqrt(this.cRms); }
            else pk = Math.abs(dsum);
          } else if (p.det > 0.5) {
            /* RMS: mide energía en vez de picos. En un bus es lo que se parece
               a cómo se percibe el volumen, y es lo que hace que no persiga
               cada transitorio suelto. */
            let m = 0;
            for (let c = 0; c < nc; c++) m += s[c];
            m /= nc;
            this.cRms = rmsA * this.cRms + (1 - rmsA) * m * m;
            pk = Math.sqrt(this.cRms);
          } else {
            // sin fuente, ni filtro, ni RMS: el detector de siempre, pico enlazado
            for (let c = 0; c < nc; c++) { const a = Math.abs(s[c]); if (a > pk) pk = a; }
          }
          this.cEnv += (pk - this.cEnv) * (pk > this.cEnv ? (1 - cAtk) : (1 - cRel));
          const lv = L2D(this.cEnv), over = lv - p.thr;
          let red = 0;
          if (over > knee / 2) red = over * slope;
          else if (over > -knee / 2) { const t = over + knee / 2; red = slope * t * t / (2 * knee); }
          this.gr += (red - this.gr) * 0.35;
          if (Mc === 2) grDb = this.gr;
          const cg = D2L(-this.gr) * gMk, b = e2;
          y0 += b * (x0 * cg * (1 - par) + x0 * gMk * par);
          y1 += b * (x1 * cg * (1 - par) + x1 * gMk * par);
        }
        const c0 = cw[0] > 0 || (oye && Mc === 0), c1 = cw[1] > 0 || (oye && Mc === 1);
        if (c0 || c1) {
          /* FET y OPTO: el modelo entero, muestra a muestra. La clave externa
             les llega sumada a mono y sin filtrar, porque el paso alto del
             disparo es su `hp`. Su SALIDA y su GANANCIA hacen de makeup, y como
             el de BUS suben también la vía seca del paralelo. */
          let clave = 0;
          if (scHay) clave = kM;
          if (c0) {
            const f = this.fet, b = e0;
            f.paso(x0, x1, clave, scHay);
            y0 += b * (f.yL * (1 - par) + xd0 * gF * par);
            y1 += b * (f.yR * (1 - par) + xd1 * gF * par);
            if (Mc === 0 && f.gr > grMod) grMod = f.gr;
          }
          if (c1) {
            const o = this.opto, b = e1;
            o.paso(x0, x1, clave, scHay);
            y0 += b * (o.yL * (1 - par) + xd0 * gO * par);
            y1 += b * (o.yR * (1 - par) + xd1 * gO * par);
            if (Mc === 1 && o.a < aMin) aMin = o.a;
            optoCorre = true;
          }
        }
        if (funde) { const sw = e0 + e1 + e2 + e3; y0 /= sw; y1 /= sw; }
        s[0] = y0; if (nc > 1) s[1] = y1;
      }
      /* Con paralelo al 100 % la vía comprimida no llega a la salida, así que
         la barra marcaba una reducción que no se aplicaba. Lo que se enseña
         ahora es la reducción EFECTIVA de la suma de las dos vías. */
      const grEf = grDb <= 0 ? 0
        : -20 * Math.log10(Math.max(1e-6, (1 - par) * Math.pow(10, -grDb / 20) + par));
      if (grEf > this.mGr) this.mGr = grEf;

      // --- drive ---
      /* Corre a ×8 con el sobremuestreador de la casa (`Sobre`). Antes de
         sobremuestrear iba a la frecuencia base con ganancia hasta ×23 y una
         vía de recorte duro: los armónicos que eso genera llegan mucho más
         allá de Nyquist y se plegaban enteros dentro de la banda. Sólo se
         paga cuando el drive está subido. */
      if (dObj === 1 || this.dW > 0) {
        if (!this.dOn) {                      // al encender, filtros a cero
          this.dOn = true;
          for (let c = 0; c < 2; c++) this.dSobre[c].limpiar();
          this.dcX = [0, 0]; this.dcY = [0, 0];
        }
        // el fundido entre la vía sin drive y la del drive, que va SOBRE8_LAT detrás
        const dd = dObj - this.dW;
        this.dW = dd > xfP ? this.dW + xfP : dd < -xfP ? this.dW - xfP : dObj;
        const dW = this.dW, dS = fundeS(dW);   // lo que se oye del drive, en S
        const k2 = 0.28 * (1 - dc);
        /* El VÉRTICE de la parábola y lo que vale allí. Pasado el vértice el
           argumento volvía a subir y los picos negativos salían positivos
           —con el drive alto, casi un rectificador—. Desde el 22-sep-2026, a
           petición de Lord Labsubs, se sujeta ahí: recorte asimétrico de
           válvula, monótono. Con el carácter a fondo k2 es 0 y no hay vértice. */
        const kV = k2 > 1e-9 ? -1 / (2 * k2) : -Infinity, kSuelo = k2 > 1e-9 ? -1 / (4 * k2) : 0;
        /* EL PUNTO DE TRABAJO de la válvula (23-sep-2026). Una válvula no
           trabaja en el centro de su curva: con el sesgo, el cruce de una
           señal empujada a fondo se desplaza y la onda deja de ser una
           cuadrada al 50 %, que es lo que conserva el 2º armónico con el drive
           alto —medido, entre −21 y −28 dB en todo el recorrido; sin él caía a
           −61—. Restar lo que vale la curva en el sesgo deja el silencio en
           cero. Va con el Carácter, como `k2`: el transistor no tiene sesgo. */
        const kB = 0.6 * (1 - dc);
        const kB2 = kB < kV ? kSuelo : kB + k2 * kB * kB;
        const kB0 = tanhR(kB2);
        for (let c = 0; c < nc; c++) {
          const seco = s[c];
          this.dSobre[c].sube(s[c], this.dOs);
          /* `tanhR` y no `Math.tanh`: a ×8 son dieciséis por muestra y eran
             lo que más costaba. Error 1e-4, −80 dB, y continua (ver tanhR). */
          for (let z = 0; z < 8; z++) {
            const xs = this.dOs[z] * dk;
            /* carácter: de válvula asimétrica (2º armónico) a transistor duro.
               El término era xs²·sign(xs), que ya es IMPAR, así que toda la
               expresión lo era y no generaba ni un armónico par: lo contrario
               de lo que anuncia el nombre. Sin el sign(), xs² es par y aparece
               el 2º armónico que caracteriza a una válvula.
               AQUÍ HABÍA UN «− dcOff» CONSTANTE, y era un fallo: `tanh(xs +
               k2·xs²)` ya mapea 0 a 0, y restarle una constante hacía que con
               la entrada en silencio la salida valiera −dcOff. Medido: con el
               drive al 1 % salía una continua de −23,5 dB, idéntica en los dos
               canales, que no se oye y se ve en cualquier medidor. Lo encontró
               Lord Labsubs. La continua que la asimetría SÍ produce depende de
               la señal, así que no la puede quitar una constante: la quita el
               bloqueador de abajo. */
            const xb = xs + kB;
            const asym = tanhR(xb < kV ? kSuelo : xb + k2 * xb * xb) - kB0;
            const hard = Math.max(-1, Math.min(1, xs * (1 + dc))) * 0.85 + tanhR(xs) * 0.15;
            this.dOs[z] = (asym * (1 - dc) + hard * dc) * dComp;
          }
          /* Bloqueador de continua, un polo a 5 Hz. Va DENTRO de la rama del
             drive: con el drive a cero no hay filtro que pagar ni fase que
             mover, que es lo que se espera de un efecto apagado. */
          const y = this.dSobre[c].baja(this.dOs);
          const z = y - this.dcX[c] + 0.9993 * this.dcY[c];
          this.dcX[c] = y; this.dcY[c] = z;
          s[c] = dW === 1 ? z : seco + (z - seco) * dS;
        }
        if (dW === 0) this.dOn = false;       // ya fundido: la próxima vez arranca limpio
      }

      // --- salida ---
      let opk = 0;
      for (let c = 0; c < nc; c++) { const y = s[c] * gOut; out[c][i] = y; const a = Math.abs(y); if (a > opk) opk = a; }
      if (opk > this.mOut) this.mOut = opk;
    }

    /* El medidor de FET y OPTO: la reducción más grande del bloque, con el
       paralelo contado como en BUS, convertida una vez por bloque y no por
       muestra (la del OPTO es un logaritmo). */
    if (p.compOn && M !== 2) {
      const gc = M === 0 ? D2L(-grMod) : aMin;
      const ef = gc >= 1 ? 0 : -20 * Math.log10(Math.max(1e-6, (1 - par) * gc + par));
      if (ef > this.mGr) this.mGr = ef;
    }
    // la red de seguridad del óptico, una vez por bloque (ver `sano`)
    if (optoCorre) this.opto.sano();
    // y la de los previos que la llevan aparte (la VÁLVULA), si han sonado
    for (let k = 1; k < STRIP_PREVIOS; k++) {
      const m = this.pres[k];
      if (m.sano && (this.pw[k] > 0 || this.pAct === k)) m.sano();
    }

    // medidores cada ~40 ms
    this.mCnt += n;
    if (this.mCnt >= this.sr * 0.04) {
      const m = this.mMsg || (this.mMsg = { i: 0, o: 0, g: 0 });   // siempre el mismo objeto: postMessage lo clona
      m.i = this.mIn; m.o = this.mOut; m.g = this.mGr; this.port.postMessage(m);
      this.mIn = 0; this.mOut = 0; this.mGr = 0; this.mCnt = 0;
    }
    return true;
  }
}
registerProcessor('strip-proc', StripProcessor);

