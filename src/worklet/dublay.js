/* ============================================================================
   DUBLAY · eco de cinta, al modo del Roland RE-201 Space Echo
   UNA cinta y TRES TOMAS fijas. Eso es todo el aparato, y de ahi sale todo lo
   que lo hace distinto de un delay:

   LAS TRES TOMAS ESTAN A PROPORCIONES FIJAS Y NO ENTERAS. En la maquina los
   cabezales estan atornillados donde estan y lo que se mueve es la VELOCIDAD
   del motor: por eso el mando de tiempo mueve las tres a la vez y conserva la
   figura. Las proporciones de Dublay son 1 : 1,86 : 2,76, y lo importante no
   son las cifras sino que NO son multiplos enteros: 1, 2 y 3 darian un
   tresillo, y lo que se busca es un patron que suene tocado.

   EL TIEMPO SE MUEVE COMO UN MOTOR, NO COMO UN NUMERO. Subir el mando de un
   delay digital corta la cola y empieza otra; aqui el punto de lectura se
   desliza hacia el nuevo sitio y lo que esta sonando SE DESAFINA por el
   camino, que es lo que hace un capstan acelerando. Se hace con un suavizado
   de un polo sobre el retardo, y por eso el mando es tan tocable.

   LA REALIMENTACION PASA POR LA CINTA, no por un cable. Dentro del lazo van,
   en este orden: la saturacion de la cinta, el paso alto y el paso bajo que
   dan su banda —una cinta de casete no llega ni abajo ni arriba— y el wow y el
   flutter. Por eso la cola no se apaga: se DESHACE, se va ensuciando y
   perdiendo agudos vuelta a vuelta hasta convertirse en barro, que es la razon
   entera por la que a este aparato se le sigue dando uso.

   EL MUELLE. La reverb del RE-201 no es una sala: es un muelle, y un muelle es
   una linea dispersiva —los agudos llegan antes que los graves— con una banda
   muy estrecha. Aqui son cuatro allpass encadenados de largos primos entre si
   dentro de un lazo corto, con paso alto y paso bajo: de ahi salen el «boing»
   y ese color metalico que no se parece a ninguna reverb de convolucion.

   LO QUE NO SE HA COPIADO, DICHO A PROPOSITO: el selector de la maquina tiene
   DOCE posiciones que mezclan cabezales y muelle en combinaciones fijas. Aqui
   los cabezales van por un lado —las siete combinaciones que existen— y el
   muelle por otro, con su propio mando. Es lo mismo y ademas deja
   combinaciones que el original no tiene.
   ========================================================================== */
const DBL_TOMAS = [1, 1.86, 2.76];                  // las tres, en proporcion
/* Las siete combinaciones de tres cabezales, como mascara de bits. */
const DBL_MODOS = [1, 2, 4, 3, 5, 6, 7];
const DBL_TAM = 8 * 48000;                          // ocho segundos de cinta
const DBL_DIV = [4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];

class DublayProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = {
      modo: 5, sync: 0, div: 3, ms: 300, bpm: 120,
      fb: 35, wow: 30, grave: 0, agudo: 0, sat: 30, rev: 25, mix: 30, out: 0
    };
    this.buf = [new Float32Array(DBL_TAM), new Float32Array(DBL_TAM)];
    this.w = 0;
    this.ret = -1;                                  // el retardo que se esta usando
    this.fw = 0; this.ff = 0;                       // las fases del wow y del flutter
    this.hp = [0, 0]; this.hpY = [0, 0]; this.lp = [0, 0];
    this.gr = [0, 0]; this.ag = [0, 0];             // los dos tonos del lazo
    /* La saturación de cinta, a ×8, DENTRO del lazo. Mete `SOBRE8_LAT`
       muestras en lo que se graba, y se descuentan de la lectura de las
       tomas: los ecos caen donde caían. Con la saturación a cero, la línea. */
    this.sobre = [new Sobre(8), new Sobre(8)];
    this.b8 = new Float32Array(8);
    this.sOn = false;
    this.sLin = [new WpRetardo(SOBRE8_LAT), new WpRetardo(SOBRE8_LAT)];
    /* EL MUELLE: cuatro allpass de largos primos entre si. Que sean primos es
       lo que evita que sus ecos coincidan y se conviertan en un eco unico. */
    this.mLar = [149, 211, 293, 401];
    this.mBuf = this.mLar.map(L => [new Float32Array(L), new Float32Array(L)]);
    this.mW = [0, 0, 0, 0];
    this.mDel = [new Float32Array(1237), new Float32Array(1237)];
    this.mDw = 0; this.mLp = [0, 0]; this.mHp = [0, 0]; this.mHpY = [0, 0];
    this.port.onmessage = e => {
      const m = e.data; if (!m) return;
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
  }
  /* Un allpass de Schroeder: `y = -g*x + z + g*y`, con la linea entera. */
  apas(i, c, x, g) {
    const b = this.mBuf[i][c], L = this.mLar[i], w = this.mW[i];
    const z = b[w];
    const y = -g * x + z;
    b[w] = x + g * y;
    return y;
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length;
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    const sr = sampleRate, P = this.p, B = this.buf;
    const in1 = inp[Math.min(1, inp.length - 1)] || inp[0];
    const mix = Math.max(0, Math.min(1, P.mix / 100));
    const og = Math.pow(10, (P.out || 0) / 20);
    const fb = Math.max(0, Math.min(1, P.fb / 100)) * 1.05;   // pasa de 1: se autooscila
    const sat = Math.max(0, Math.min(1, P.sat / 100));
    const rev = Math.max(0, Math.min(1, P.rev / 100));
    const mask = DBL_MODOS[Math.max(0, Math.min(DBL_MODOS.length - 1, Math.round(P.modo) || 0))];
    /* Cuantas tomas suenan, para repartir: con tres abiertas la salida no
       puede valer el triple que con una. */
    let nT = 0;
    for (let k = 0; k < 3; k++) if (mask & (1 << k)) nT++;
    const rep = nT ? 1 / Math.sqrt(nT) : 0;
    /* El tiempo de la PRIMERA toma, en muestras. Sincronizado, la division
       manda; libre, los milisegundos. */
    const spb = 60 / Math.max(5, P.bpm || 120);
    const seg = P.sync > 0.5
      ? DBL_DIV[Math.max(0, Math.min(DBL_DIV.length - 1, Math.round(P.div) || 0))] * spb
      : Math.max(0.005, P.ms / 1000);
    let obj = seg * sr;
    if (obj * DBL_TOMAS[2] > DBL_TAM - 8) obj = (DBL_TAM - 8) / DBL_TOMAS[2];
    if (this.ret < 0) this.ret = obj;
    /* EL MOTOR: el retardo persigue al mando con un polo de ~120 ms. Es lo que
       desafina la cola al mover el tiempo en vez de cortarla. */
    const aMot = Math.exp(-1 / (0.12 * sr));
    /* Wow y flutter: uno lento y grande, otro rapido y pequeno. Los dos en
       TANTO POR UNO del retardo, no en muestras: si fueran muestras, el mismo
       ajuste daria un vibrato enorme en tiempos cortos y nada en los largos. */
    const wow = Math.max(0, Math.min(1, P.wow / 100));
    const dW = 2 * Math.PI * 0.62 / sr, dF = 2 * Math.PI * 7.3 / sr;
    /* Los dos tonos del lazo: estantes de un polo, +-12 dB. */
    const gGr = Math.pow(10, Math.max(-12, Math.min(12, P.grave)) / 20);
    const gAg = Math.pow(10, Math.max(-12, Math.min(12, P.agudo)) / 20);
    const aGr = Math.exp(-2 * Math.PI * 180 / sr);            // corte de graves
    const aAg = Math.exp(-2 * Math.PI * 3200 / sr);           // corte de agudos
    /* La banda de la cinta: no llega abajo ni arriba, y eso es la mitad de su
       sonido. */
    const aHp = 1 / (1 + 2 * Math.PI * 90 / sr);
    const aLp = Math.exp(-2 * Math.PI * 5200 / sr);

    for (let j = 0; j < n; j++) {
      const x0 = inp[0][j] || 0;
      const x1 = nc > 1 ? (in1[j] || 0) : x0;
      this.ret = aMot * this.ret + (1 - aMot) * obj;
      this.fw += dW; if (this.fw > 6.283185307179586) this.fw -= 6.283185307179586;
      this.ff += dF; if (this.ff > 6.283185307179586) this.ff -= 6.283185307179586;
      const mod = 1 + wow * (0.004 * Math.sin(this.fw) + 0.0009 * Math.sin(this.ff));
      let e0 = 0, e1 = 0;
      for (let k = 0; k < 3; k++) {
        if (!(mask & (1 << k))) continue;
        /* Menos lo que tarda la saturación sobremuestreada en llegar a la
           cinta: el eco cae a `ret` exactos de lo que entró. */
        let d = this.ret * DBL_TOMAS[k] * mod - SOBRE8_LAT;
        if (d < 2) d = 2;
        if (d > DBL_TAM - 4) d = DBL_TAM - 4;
        /* INTERPOLACION LINEAL, y aqui SI es lo que toca. En Resonix se
           descarto porque es un filtro de agudos que cambia con la parte
           fraccionaria; en una cinta que se mueve eso es exactamente lo que
           pasa de verdad —la perdida por entrehierro—, y ademas un allpass en
           una linea modulada suelta transitorios al moverse. */
        const pos = this.w - d;
        const ip = Math.floor(pos), fr = pos - ip;
        const a = ((ip % DBL_TAM) + DBL_TAM) % DBL_TAM, b2 = (a + 1) % DBL_TAM;
        e0 += (B[0][a] * (1 - fr) + B[0][b2] * fr) * rep;
        e1 += (B[1][a] * (1 - fr) + B[1][b2] * fr) * rep;
      }
      /* EL LAZO, en el orden de la maquina: lo que se graba es la entrada mas
         lo que vuelve, y lo que vuelve ya ha pasado por cinta. */
      for (let c = 0; c < 2; c++) {
        let v = (c ? e1 : e0) * fb + (c ? x1 : x0);
        /* Saturacion de cinta: compresion blanda. Se compensa a la salida para
           que el mando sea de CARACTER y no un volumen disfrazado. */
        /* A ×8: con la saturación a fondo aliasaba a −20 dB con una nota a
           7,3 kHz, y dentro del lazo cada repetición lo volvía a grabar. */
        const vl = this.sLin[c].process(v);        // la línea sigue al día
        if (sat > 0) {
          if (!this.sOn) { this.sOn = true; this.sobre[0].limpiar(); this.sobre[1].limpiar(); }
          /* GANANCIA 1 EN PEQUEÑA SEÑAL (11-oct-2026). Aquí había
             `(1 + sat·0,8)/dr`: una compensación de nivel pensada para la
             SALIDA pero puesta DENTRO del lazo, así que con la saturación a
             fondo cada vuelta valía ×1,8 y la realimentación se disparaba
             hacia el 55 % del mando en vez de pasado el 95. Ahora la curva
             sólo aplasta lo que pasa de cierto nivel: una señal floja vuelve
             igual que sin saturación y el mando de realimentación dice la
             verdad. */
          const dr = 1 + sat * 6, k8 = 1 / dr, b8 = this.b8;
          this.sobre[c].sube(v, b8);
          for (let z = 0; z < 8; z++) b8[z] = tanhR(b8[z] * dr) * k8;
          v = this.sobre[c].baja(b8);
        } else { if (c === 1) this.sOn = false; v = vl; }
        /* Los dos tonos, como estantes de un polo. */
        this.gr[c] = aGr * this.gr[c] + (1 - aGr) * v;
        v += this.gr[c] * (gGr - 1);
        this.ag[c] = aAg * this.ag[c] + (1 - aAg) * v;
        v += (v - this.ag[c]) * (gAg - 1);
        /* Y la banda de la cinta. */
        const xh = aHp * (this.hpY[c] + v - this.hp[c]);
        this.hp[c] = v; this.hpY[c] = xh;
        this.lp[c] = aLp * this.lp[c] + (1 - aLp) * xh;
        B[c][this.w] = this.lp[c];
      }
      this.w = (this.w + 1) % DBL_TAM;

      /* EL MUELLE, sobre LA ENTRADA Y las tomas. En la maquina la reverb
         cuelga de la entrada y no del eco: por eso hay posiciones de solo
         muelle. Aqui se le da las dos cosas, asi que reverbera lo que entra
         —y se puede usar sin un solo cabezal abierto— y ademas las
         repeticiones, que es lo que llena el hueco entre ellas. */
      let r0 = 0, r1 = 0;
      if (rev > 0.001) {
        const L = this.mDel[0].length;
        for (let c = 0; c < 2; c++) {
          let v = (c ? x1 : x0) + (c ? e1 : e0) + this.mDel[c][this.mDw] * 0.62;
          for (let i2 = 0; i2 < 4; i2++) v = this.apas(i2, c, v, 0.62);
          /* Banda de muelle: ni graves ni agudos, que es lo que lo hace sonar
             a muelle y no a sala. */
          const xh = 0.985 * (this.mHpY[c] + v - this.mHp[c]);
          this.mHp[c] = v; this.mHpY[c] = xh;
          this.mLp[c] = this.mLp[c] + (xh - this.mLp[c]) * 0.30;
          this.mDel[c][this.mDw] = this.mLp[c];
          if (c) r1 = this.mLp[c]; else r0 = this.mLp[c];
        }
        this.mW[0] = (this.mW[0] + 1) % this.mLar[0];
        this.mW[1] = (this.mW[1] + 1) % this.mLar[1];
        this.mW[2] = (this.mW[2] + 1) % this.mLar[2];
        this.mW[3] = (this.mW[3] + 1) % this.mLar[3];
        this.mDw = (this.mDw + 1) % L;
      }
      const y0 = (e0 + r0 * rev * 1.6) * og;
      const y1 = (e1 + r1 * rev * 1.6) * og;
      out[0][j] = x0 + (y0 - x0) * mix;
      if (nc > 1) out[1][j] = x1 + (y1 - x1) * mix;
    }
    return true;
  }
}
registerProcessor('dublay-proc', DublayProcessor);

