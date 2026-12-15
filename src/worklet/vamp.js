/* ============================ VAMP · el ampli ============================
   El ampli de guitarra de Vamp: PUERTA → ×4 → PREVIO (dos a cuatro triodos)
   → TONO (la pila FMV) → VOLUMEN → POTENCIA (push-pull con caída de la
   fuente, PRESENCIA y PROFUNDIDAD) → ×1/4 → transformador de salida. El bafle
   —las IR— va detrás, en el hilo principal, en dos `ConvolverNode`: ver la
   ficha. Todo en MONO: una guitarra lo es, y el estéreo lo pone el bafle si
   la IR es de dos canales. Lo que entra en estéreo se suma a mono.

   DOS SALIDAS, como ExtInsert: la 0 es el ampli, de un canal, y va a los
   convolvers; la 1 es la entrada tal cual, estéreo y retrasada las mismas 36
   muestras, que es la seca de la MEZCLA. Con SÓLO BAFLE la 0 es la entrada
   en mono por una `WpRetardo` de 36: la latencia es fija pase lo que pase
   (`SOBRE4_LAT`, la de `Sobre(4)`), y la ficha la declara.

   DE DÓNDE SALE CADA PIEZA:
   · EL TRIODO es la curva de Yeh, Abel y Smith (DAFx-07) con n = 2 que usa
     la primera válvula de la VÁLVULA de RetrAmp, S(p) = p/√(1 + p²) con su
     sesgo, y con la misma ADAA cerrada: el promedio exacto de la curva sobre
     el tramo que recorrió la señal, (p + p₋₁)/(√(1+p²) + √(1+p₋₁²)), sin
     resta de antiderivadas y por tanto sin el problema de los tramos cortos.
     Normalizada para que la pendiente en reposo sea 1: el sesgo da los
     armónicos pares y el recorte asimétrico, y la etapa no cambia el nivel
     de lo que no satura. Cada etapa invierte la señal, como un cátodo común.
   · ENTRE ETAPAS, lo que pone una etapa de verdad: el acoplo (paso alto de un
     polo), el cátodo sin condensador (un estante que quita graves) y la caída
     de Miller (paso bajo de un polo). Todo TPT de un polo a ×4.
   · LA PILA DE TONO, la FMV de Yeh y Smith (DAFx-06) en forma directa I, a
     ×4 y en coma flotante doble: sus polos caen muy cerca de z = 1. Los
     coeficientes, de `vampPila` (bloque compartido), se rehacen una vez por
     bloque y sólo si los mandos se movieron.
   · LA POTENCIA, la curva de la segunda válvula de RetrAmp, `valS4`, sin
     sesgo —push-pull: impares— y con sus tres caminos de ADAA. Delante,
     PRESENCIA (estante de agudos a 4 kHz) y PROFUNDIDAD (campana a 100 Hz):
     la realimentación negativa resumida en lo que se oye, que es cuánto
     empujan esas zonas a la curva. LA CAÍDA: un seguidor del nivel que entra
     en la potencia —ataque 10 ms, vuelta 100 ms, y un polo a 30 Hz que le
     quita el rizado, todo a ×4— baja el techo de la curva al tocar fuerte,
     como una fuente que cede; cuánto, según el modelo. Y el techo más bajo
     es más empuje: con VOLUMEN, PRESENCIA y AGUDOS a tope, un seno de 7,3
     kHz a −6 dBFS deja productos de aliasing a −52 dB en AMERICANO y
     BRITÁNICO (−67 en MODERNO, que apenas cede), antes del bafle, que se
     los come; con los mandos de fábrica, por debajo de −90.
   · EL TRANSFORMADOR DE SALIDA, `RaTrafo` (el núcleo de los previos de
     RetrAmp), con poco flujo, y un paso alto de 10 Hz que quita la continua.
   · LA PUERTA, la del Strip: pico de la entrada, histéresis de 6 dB, 30 ms de
     espera, ataque 1 ms y vuelta 120 ms; a −80 dB, apagada.

   NIVELES (`VAMP_COMP`): GANANCIA dice cuánto satura el previo y VOLUMEN
   cuánto la potencia, no cuánto suena cada uno. Detrás del previo se iguala
   su nivel —subiendo un poco con la GANANCIA, que se espera—, y al final, el
   de VOLUMEN. De fábrica sale al nivel de lo que entra.

   CAMBIAR DE MODELO sonando no chasquea: el que entra corre 30 ms sin oírse,
   desde cero, y los dos se funden en 20 ms, como los previos de RetrAmp.
   ========================================================================== */
const VAMP_PREVIO = 0.03, VAMP_FUNDIDO = 0.02, VAMP_SUAVE = 0.01;      // s
const VAMP_PRES_HZ = 4000, VAMP_PROF_HZ = 100;
/* LAS COMPENSACIONES, por modelo, en dB y en los once puntos enteros de su
   mando (entre dos, se interpola):
   · `g`, la de GANANCIA, va detrás del previo y delante de la pila: deja lo
     que llega a la potencia en el mismo nivel con cualquier GANANCIA más
     0,4 dB por punto —de 0 a 10, 4 dB—, así que la potencia la empuja
     VOLUMEN y no la GANANCIA, como en un ampli con volumen maestro;
   · `v`, la de VOLUMEN, va al final: deja la salida al nivel de la entrada
     con la GANANCIA a 3.
   MEDIDAS con `_parches/vamp/calibrar.mjs`: una guitarra de mentira a −18
   dBFS RMS, con los mandos de tono de fábrica, y la salida por la IR de
   fábrica con su nivel igualado, en sonoridad (filtro K). */
const VAMP_COMP = [null,
  { g: [29.4, 26.4, 23.4, 20.41, 17.42, 14.45, 11.49, 8.59, 5.78, 3.14, 0.76],
    v: [5.89, 3.3, 0.7, -1.87, -4.39, -6.77, -8.91, -10.68, -12.01, -12.88, -13.29] },
  { g: [11.07, 8.33, 5.64, 3.06, 0.64, -1.53, -3.42, -4.98, -6.21, -7.12, -7.75],
    v: [5.66, 3.16, 0.67, -1.82, -4.27, -6.64, -8.84, -10.75, -12.29, -13.44, -14.2] },
  { g: [-8.18, -9.24, -10.02, -10.55, -10.85, -10.97, -10.95, -10.81, -10.58, -10.31, -10],
    v: [7.9, 5.5, 3.1, 0.7, -1.7, -4.09, -6.47, -8.82, -11.07, -13.11, -14.8] }];
function vampTabla(t, x) {
  x = x > 0 ? (x < 10 ? x : 10) : 0;
  const i = Math.min(9, x | 0), f = x - i;
  return t[i] + (t[i + 1] - t[i]) * f;
}

/* Un ampli: el estado de un modelo. `M` es su entrada de VAMP_MODELOS. */
class VampAmp {
  constructor(n, sr) {
    const M = VAMP_MODELOS[n], fsO = 4 * sr;
    this.n = n; this.M = M; this.sr = sr;
    this.sobre = new Sobre(4); this.bf = new Float64Array(4);
    this.trafo = new RaTrafo(sr); this.trafo.set(8, 0.6);
    const lp1 = hz => { const g = Math.tan(Math.PI * Math.min(hz, 0.45 * fsO) / fsO); return g / (1 + g); };
    this.E = M.etapas.map(e => ({
      d: e.d, b: e.b, gHp: lp1(e.hp), gLp: lp1(e.lp),
      gCat: e.cat ? lp1(e.cat[0]) : 0, kCat: e.cat ? 1 - e.cat[1] : 0,
      sb: e.b / Math.sqrt(1 + e.b * e.b), isp: Math.pow(1 + e.b * e.b, 1.5)
    }));
    this.ne = this.E.length;
    this.z = new Float64Array(this.ne * 3);            // acoplo, cátodo y Miller de cada etapa
    this.v = new Float64Array(this.ne);                // ADAA: la p anterior de cada triodo, con su sesgo
    this.r = new Float64Array(this.ne);                // y su √(1 + p²)
    this.pila = new Float64Array(7); this.zp = new Float64Array(6);
    { const g = Math.tan(Math.PI * 10 / sr); this.gDc = g / (1 + g); }
    /* LA CAÍDA, a ×4 y muestra a muestra: el pico de lo que entra en la
       potencia (10 ms de subida, 100 de vuelta) y detrás un polo a 30 Hz que
       le quita el rizado. Una vez por muestra de entrada, el techo iba a
       escalones de cuatro y con el rizado de la señal dentro: con VOLUMEN a
       tope eso eran productos a −53 dB donde no hay armónicos. */
    this.gEnvA = 1 - Math.exp(-1 / (0.01 * fsO)); this.gEnvR = 1 - Math.exp(-1 / (0.1 * fsO));
    this.gEnvL = 1 - Math.exp(-2 * Math.PI * 30 / fsO);
    this.limpiar();
  }
  limpiar() {
    this.sobre.limpiar(); this.trafo.reset();
    this.z.fill(0); this.zp.fill(0);
    for (let k = 0; k < this.ne; k++) { const b = this.E[k].b; this.v[k] = b; this.r[k] = Math.sqrt(1 + b * b); }
    this.pv = 0; this.pF = 0; this.pFok = false;       // ADAA de la potencia
    this.env = 0; this.envL = 0; this.zDc = 0;
    this.pr = [0, 0, 0, 0]; this.pp = [0, 0, 0, 0];     // estados de PRESENCIA y PROFUNDIDAD
  }
  /* Una muestra entra, una sale. `P` es lo que comparten los cuatro: las
     ganancias ya deslizadas y los coeficientes del bloque. */
  paso(x, P) {
    const bf = this.bf, E = this.E, z = this.z, ne = this.ne, pila = this.pila, zp = this.zp;
    const iG = P.iGan, gGan = P.gGan, gPre = P.gPre, gVol = P.gVol, pr = this.pr, pp = this.pp, PR = P.pres, PF = P.prof;
    const caida = this.M.caida, eA = this.gEnvA, eR = this.gEnvR, eL = this.gEnvL;
    this.sobre.sube(x, bf);
    for (let j = 0; j < 4; j++) {
      let u = bf[j];
      for (let k = 0; k < ne; k++) {
        const e = E[k], o = 3 * k;
        // el acoplo de delante
        { const w = (u - z[o]) * e.gHp, l = w + z[o]; z[o] = l + w; u -= l; }
        if (k === iG) u *= gGan;
        // el triodo, con su ADAA cerrada; invierte
        const p = u * e.d + e.b, rp = Math.sqrt(1 + p * p);
        const y = ((p + this.v[k]) / (rp + this.r[k]) - e.sb) * e.isp;
        this.v[k] = p; this.r[k] = rp;
        u = -y;
        // el cátodo sin condensador: quita una parte de los graves
        if (e.kCat > 0) { const w = (u - z[o + 1]) * e.gCat, l = w + z[o + 1]; z[o + 1] = l + w; u -= e.kCat * l; }
        // Miller
        { const w = (u - z[o + 2]) * e.gLp, l = w + z[o + 2]; z[o + 2] = l + w; u = l; }
      }
      /* la pila de tono, con el nivel del previo ya igualado. En forma directa
         I: su estado son las tres entradas y las tres salidas de antes, que
         no cambian de sentido al moverse los coeficientes —en la transpuesta
         sí, y mover AGUDOS daba un chasquido—. */
      u *= gPre;
      const yt = pila[0] * u + pila[1] * zp[0] + pila[2] * zp[1] + pila[3] * zp[2]
        - pila[4] * zp[3] - pila[5] * zp[4] - pila[6] * zp[5];
      zp[2] = zp[1]; zp[1] = zp[0]; zp[0] = u; zp[5] = zp[4]; zp[4] = zp[3]; zp[3] = yt;
      u = yt * gVol;
      // PRESENCIA y PROFUNDIDAD, dos biquads en forma directa I
      { const y2 = PR[0] * u + PR[1] * pr[0] + PR[2] * pr[1] - PR[3] * pr[2] - PR[4] * pr[3];
        pr[1] = pr[0]; pr[0] = u; pr[3] = pr[2]; pr[2] = y2; u = y2; }
      { const y2 = PF[0] * u + PF[1] * pp[0] + PF[2] * pp[1] - PF[3] * pp[2] - PF[4] * pp[3];
        pp[1] = pp[0]; pp[0] = u; pp[3] = pp[2]; pp[2] = y2; u = y2; }
      // la caída: el techo, del nivel que llega a la potencia
      { const a = u < 0 ? -u : u; this.env += (a - this.env) * (a > this.env ? eA : eR); this.envL += (this.env - this.envL) * eL; }
      const X = 1 / (1 + caida * this.envL);
      // la potencia: S4 sin sesgo, con el techo de la caída
      const vv = u / X, d = vv - this.pv;
      let t;
      if (d <= VAL_MEDIO && d >= -VAL_MEDIO) { t = valS4(0.5 * (vv + this.pv)); this.pFok = false; }
      else if (d <= VAL_TRAMO && d >= -VAL_TRAMO) {
        const m = 0.5 * (vv + this.pv), h = VAL_GAUSS * d;
        t = 0.5 * (valS4(m - h) + valS4(m + h)); this.pFok = false;
      } else {
        const Fa = this.pFok ? this.pF : valG4(this.pv), F = valG4(vv);
        t = (F - Fa) / d; this.pF = F; this.pFok = true;
      }
      this.pv = vv;
      bf[j] = t * X;
    }
    let s = this.sobre.baja(bf);
    s = this.trafo.paso(s);
    { const w = (s - this.zDc) * this.gDc, l = w + this.zDc; this.zDc = l + w; s -= l; }
    return s;
  }
  /* La red de seguridad, una vez por bloque. */
  sano() {
    let s = this.pv + this.env + this.envL + this.zDc + this.trafo.phi;
    for (let k = 0; k < 6; k++) s += this.zp[k];
    for (let k = 0; k < this.z.length; k++) s += this.z[k];
    for (let k = 0; k < 4; k++) s += this.pr[k] + this.pp[k];
    if (!Number.isFinite(s)) { this.limpiar(); return; }
    for (let k = 0; k < this.z.length; k++) if (Math.abs(this.z[k]) < 1e-30) this.z[k] = 0;
    for (let k = 0; k < 6; k++) if (Math.abs(this.zp[k]) < 1e-30) this.zp[k] = 0;
    if (Math.abs(this.zDc) < 1e-30) this.zDc = 0;
    if (this.env < 1e-30) this.env = 0;
    if (this.envL < 1e-30) this.envL = 0;
  }
}

const VAMP_Q = new Float64Array(7);   // (6u) los siete mandos, para `vampQuieto` sin alojar
class VampProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = sampleRate;
    this.sr = sr;
    this.p = { amp: 2, gan: 3, pue: -80, gra: 5, med: 5, agu: 5, vol: 4, pre: 5, pro: 3 };
    const p0 = o && o.processorOptions ? o.processorOptions.p : null;
    if (p0) for (const k in this.p) { const v = +p0[k]; if (p0[k] != null && Number.isFinite(v)) this.p[k] = v; }
    this.amps = [null, new VampAmp(1, sr), new VampAmp(2, sr), new VampAmp(3, sr)];
    this.ret = new WpRetardo(SOBRE4_LAT);                       // SÓLO BAFLE
    this.retL = new WpRetardo(SOBRE4_LAT); this.retR = new WpRetardo(SOBRE4_LAT);   // la seca
    this.mod = Math.max(0, Math.min(3, Math.round(this.p.amp) || 0));
    this.w = new Float64Array(4); this.w[this.mod] = 1;
    this.previo = 0; this.nPrevio = Math.round(VAMP_PREVIO * sr); this.dW = 1 / Math.round(VAMP_FUNDIDO * sr);
    this.aT = 1 - Math.exp(-128 / (VAMP_SUAVE * sr));             // los mandos, por bloque de 128
    /* Lo de cada modelo: sus siete mandos deslizados (GANANCIA, VOLUMEN y los
       cinco de tono), las ganancias que salen de ellos —con su paso por
       muestra dentro del bloque— y los coeficientes. */
    this.P = [null, 1, 2, 3].map(n => n && { iGan: VAMP_MODELOS[n].gan[0], gGan: 1, gPre: 1, gVol: 1, gComp: 1,
      dGan: 0, dPre: 0, dVol: 0, dComp: 0, frio: true,
      pres: new Float64Array(5), prof: new Float64Array(5), m: new Float64Array(7).fill(NaN) });
    this.mandos(128);
    // la puerta
    this.gG = 1; this.gHold = 0;
    this.gAtk = 1 - Math.exp(-1 / (0.001 * sr)); this.gRel = 1 - Math.exp(-1 / (0.12 * sr));
    this.port.onmessage = e => {
      const m = e.data;
      if (!m || m.t !== 'p' || !(m.k in this.p)) return;
      const v = +m.v;
      if (!Number.isFinite(v)) return;
      this.p[m.k] = v;
      if (m.k === 'amp') this.modelo(v);
    };
  }
  modelo(v) {
    const m = Math.max(0, Math.min(3, Math.round(v) || 0));
    if (m === this.mod) return;
    if (this.w[m] === 0) { if (m) { this.amps[m].limpiar(); this.P[m].frio = true; this.P[m].m.fill(NaN); } this.previo = this.nPrevio; }
    else this.previo = 0;
    this.mod = m;
  }
  /* Una vez por bloque, en cada modelo que suena. LOS MANDOS SE DESLIZAN
     ELLOS, no sus ganancias: GANANCIA sube el potenciómetro y baja a la vez la
     compensación de detrás del previo, y dos ganancias que se deslizan cada
     una por su lado no se cruzan en el mismo sitio —de 0 a 10 de golpe, su
     producto subía 20 dB un instante—. Así que el mando va hacia su valor con
     una constante de 10 ms, de bloque en bloque; con él se calcula dónde
     tiene que estar cada ganancia al final del bloque, y dentro del bloque
     se va en línea recta. Lo mismo VOLUMEN, y los cinco de tono rehacen sus
     coeficientes en cada bloque en que se mueven. Recién puesto o recién
     elegido el modelo, todo de golpe. */
  mandos(nb) {
    const q = this.p, fsO = 4 * this.sr, a = this.aT;
    const Q = [q.gan, q.vol, q.gra, q.med, q.agu, q.pre, q.pro];
    for (let n = 1; n < 4; n++) {
      if (this.w[n] === 0 && n !== this.mod) continue;
      const P = this.P[n], A = this.amps[n], M = VAMP_MODELOS[n], C = VAMP_COMP[n], T = P.m;
      let tono = false;
      for (let k = 0; k < 7; k++) {
        const o = Math.max(0, Math.min(10, +Q[k] || 0));
        if (T[k] === o) continue;
        T[k] = P.frio || Math.abs(o - T[k]) < 0.005 ? o : T[k] + (o - T[k]) * a;
        if (k > 1) tono = true;
      }
      const g = T[0], v = T[1];
      const tGan = Math.pow(10, (M.gan[1] + (M.gan[2] - M.gan[1]) * g / 10) / 20);
      const tPre = Math.pow(10, vampTabla(C.g, g) / 20);
      const tVol = Math.pow(10, (M.vol[0] + (M.vol[1] - M.vol[0]) * v / 10) / 20);
      const tComp = Math.pow(10, vampTabla(C.v, v) / 20);
      if (P.frio) { P.gGan = tGan; P.gPre = tPre; P.gVol = tVol; P.gComp = tComp; P.frio = false; }
      P.dGan = (tGan - P.gGan) / nb; P.dPre = (tPre - P.gPre) / nb;
      P.dVol = (tVol - P.gVol) / nb; P.dComp = (tComp - P.gComp) / nb;
      if (tono) {
        vampPila(M, T[2], T[3], T[4], fsO, A.pila);
        vampBiquad(P.pres, 'alto', VAMP_PRES_HZ, 0.7, 0.9 * T[5], fsO);
        vampBiquad(P.prof, 'campana', VAMP_PROF_HZ, 0.9, 0.9 * T[6], fsO);
      }
    }
  }
  /* (6u) ¿Nada que deslizar? En cada modelo que suena: cada mando ya en su
     valor, sus ganancias sin paso pendiente y no recién puesto. Entonces
     `mandos` no cambiaría nada. */
  vampQuieto() {
    const q = this.p, Q = VAMP_Q;
    Q[0] = q.gan; Q[1] = q.vol; Q[2] = q.gra; Q[3] = q.med; Q[4] = q.agu; Q[5] = q.pre; Q[6] = q.pro;
    for (let n = 1; n < 4; n++) {
      if (this.w[n] === 0 && n !== this.mod) continue;
      const P = this.P[n], T = P.m;
      if (P.frio || P.dGan !== 0 || P.dPre !== 0 || P.dVol !== 0 || P.dComp !== 0) return false;
      for (let k = 0; k < 7; k++) if (T[k] !== Math.max(0, Math.min(10, +Q[k] || 0))) return false;
    }
    return true;
  }
  process(inputs, outputs) {
    const o0 = outputs[0], o1 = outputs[1];
    if (!o0 || !o0.length) return true;
    const inp = inputs[0], n = o0[0].length;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    /* (6u) LOS MANDOS, AL EMPEZAR CADA CELDA DE 128. `mandos` desliza «por
       bloque de 128», pero se llamaba en cada process(): con bloques de 64 iba
       el doble de deprisa que con 128 (lo que exporta). Ahora en la rejilla de
       128 contada desde la trama 0, y sólo si algo se mueve: quieto, `mandos`
       no haría nada y no se lee la trama (lo que la lee no duerme). */
    const fT = this.vampQuieto() ? -1 : currentFrame;
    const mod = this.mod, w = this.w, PS = this.P;
    const gateOn = this.p.pue > -79.5, gThr = Math.pow(10, this.p.pue / 20), hold = Math.round(0.03 * this.sr);
    const yA = o0[0], yAR = o0.length > 1 ? o0[1] : null;
    const dL = o1 && o1.length ? o1[0] : null, dR = o1 && o1.length > 1 ? o1[1] : null;
    for (let i = 0; i < n; i++) {
      if (fT >= 0 && (fT + i) % 128 === 0) this.mandos(128);
      const xL = iL ? iL[i] : 0, xR = iR ? iR[i] : 0;
      if (dL) dL[i] = this.retL.process(xL);
      if (dR) dR[i] = this.retR.process(xR);
      let x = 0.5 * (xL + xR);
      if (gateOn) {
        const pk = x < 0 ? -x : x, abre = pk > gThr, cierra = pk < gThr * 0.5;
        if (abre) this.gHold = hold; else if (this.gHold > 0) this.gHold--;
        const t = (abre || this.gHold > 0) && !cierra ? 1 : 0;
        this.gG += (t - this.gG) * (t > this.gG ? this.gAtk : this.gRel);
        x *= this.gG;
      }
      let y;
      if (this.previo > 0) this.previo--;
      else if (w[mod] !== 1 || w[0] + w[1] + w[2] + w[3] !== 1)
        for (let k = 0; k < 4; k++) w[k] = k === mod ? Math.min(1, w[k] + this.dW) : Math.max(0, w[k] - this.dW);
      const yb = this.ret.process(x);
      if (w[mod] === 1 && this.previo === 0 && w[0] + w[1] + w[2] + w[3] === 1) {
        if (mod) {
          const P = PS[mod];
          P.gGan += P.dGan; P.gPre += P.dPre; P.gVol += P.dVol; P.gComp += P.dComp;
          y = this.amps[mod].paso(x, P) * P.gComp;
        } else y = yb;
      } else {
        /* Cada modelo que suena —y el que entra, durante su previo— con su
           peso; la suma nunca es cero (ver VAMP_PREVIO). */
        let s = 0; y = 0;
        for (let k = 0; k < 4; k++) {
          if (w[k] === 0 && k !== mod) continue;
          let yk = yb;
          if (k) {
            const P = PS[k];
            P.gGan += P.dGan; P.gPre += P.dPre; P.gVol += P.dVol; P.gComp += P.dComp;
            yk = this.amps[k].paso(x, P) * P.gComp;
          }
          s += w[k]; y += w[k] * yk;
        }
        y = s > 0 ? y / s : 0;
      }
      yA[i] = y;
      if (yAR) yAR[i] = y;
    }
    for (let k = 1; k < 4; k++) if (w[k] > 0 || k === mod) this.amps[k].sano();
    if (!Number.isFinite(this.gG)) this.gG = 1;
    return true;
  }
}
/* Un biquad de Robert Bristow-Johnson (Audio EQ Cookbook) en `o`: [b0, b1,
   b2, a1, a2] divididos por a0. `alto` es el estante de agudos; `campana`, la
   de pico. */
function vampBiquad(o, tipo, f, q, dB, fs) {
  const A = Math.pow(10, dB / 40), w = 2 * Math.PI * f / fs, cw = Math.cos(w), sw = Math.sin(w);
  let b0, b1, b2, a0, a1, a2;
  if (tipo === 'campana') {
    const al = sw / (2 * q);
    b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A;
  } else {
    const al = sw / (2 * q), r = 2 * Math.sqrt(A) * al;
    b0 = A * ((A + 1) + (A - 1) * cw + r); b1 = -2 * A * ((A - 1) + (A + 1) * cw); b2 = A * ((A + 1) + (A - 1) * cw - r);
    a0 = (A + 1) - (A - 1) * cw + r; a1 = 2 * ((A - 1) - (A + 1) * cw); a2 = (A + 1) - (A - 1) * cw - r;
  }
  o[0] = b0 / a0; o[1] = b1 / a0; o[2] = b2 / a0; o[3] = a1 / a0; o[4] = a2 / a0;
  return o;
}
registerProcessor('vamp-proc', VampProcessor);


