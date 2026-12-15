/* ============================================================================
   TEXCEL · resintetizador aditivo de 32 armónicos
   ----------------------------------------------------------------------------
   Inspirado en el Technos Acxel (Quebec, 1987): cada voz es una fila de
   CÉLULAS —un seno y su envolvente— y el sonido se dibuja armónico a armónico
   en el Grapher, la rejilla de luces del panel. Aquí son treinta y dos células
   por voz y ocho voces, las 256 del Acxel de serie. Lo que se dibuja son TRES
   páginas por armónico: su NIVEL, su ATAQUE y su CAÍDA; y la resíntesis —que
   es el otro medio del Acxel— rellena las tres analizando una muestra, en el
   hilo principal (`txAnalizar`), no aquí.

   LOS SENOS NO SALEN DE UNA TABLA: cada célula es un fasor que gira —un par
   (c, s) multiplicado por la rotación de su frecuencia en cada muestra—. Son
   cuatro productos y dos sumas, más barato que una tabla con interpolación y
   sin error de tabla. El módulo del fasor deriva por redondeo, así que se
   renormaliza una vez por bloque, con la aproximación de primer orden
   (1,5 − 0,5·|z|²), que es exacta en lo que se desvía en un bloque.
   Cambiar el tono o el estiramiento con la nota sonando sólo cambia la
   rotación: el fasor sigue donde estaba y no hay salto de fase.

   LA ENVOLVENTE DE CADA CÉLULA: sube en línea recta desde donde esté hasta 1
   en su ATAQUE, y cae en exponencial hacia el Sostenido —común a todas— de
   modo que en su CAÍDA ha recorrido 40 dB del camino. Al soltar la tecla,
   todas caen 40 dB en la Liberación. La amplitud de la célula es la
   envolvente por su NIVEL, por la velocidad y por el desvanecido de Nyquist.

   ESTIRAR es la inarmonicidad de una cuerda rígida: el armónico n suena a
   n·f·√(1 + B·n²), que es lo que hace que un piano no sea una sierra. A cero,
   B = 0 y la serie es armónica exacta.

   ANCHURA abre la serie en estéreo: los armónicos IMPARES —1, 3, 5…— van a la
   izquierda y los PARES —2, 4… 32— a la derecha, tanto más cuanto más alto el
   mando; a tope, cada mitad sale sólo por su lado. Como todos los de una
   mitad van al mismo sitio, no hace falta un panorama por célula: cada voz
   suma sus impares y sus pares en dos búferes y el reparto se hace una vez,
   al final del bloque, con la ganancia en rampa de un bloque al siguiente
   para que girar el mando no chasquee. La ley es de POTENCIA CONSTANTE con el
   centro en la unidad —√2·cos y √2·sen—, así que a cero sale exactamente lo
   de antes y abrirla no cambia cuánto suena, sólo dónde.
   ========================================================================== */
const TX_GAN = 0.3;        // con la sierra de fábrica y una voz, el pico queda en 0,56
/* ----------------------------------------------------------------------------
   TEXCEL · BARRIDOS, PARES E IMPARES, GLIDE Y MODULACIÓN

   EL BARRIDO ES UN FOCO QUE SE DESPLAZA. Una campana sobre la serie, medida
   en escala logarítmica —de la fundamental (0) al armónico 32 (1)—, que en el
   centro del mando no existe y que al girarlo aparece y viaja: a la derecha
   se centra en los armónicos altos y a la izquierda en los bajos, tanto más
   fuerte cuanto más lejos del centro. En logaritmo porque así cada octava de
   la serie pesa lo mismo: en lineal, media campana se la comerían los
   armónicos del 16 al 32, que están todos juntos en una octava.
   Hay tres barridos con LA MISMA campana: el de NIVEL sube hasta +12 dB lo
   que cae dentro; el de ATAQUE y el de CAÍDA llevan esos tiempos HACIA EL
   TOPE DE SU PÁGINA —2 s el ataque, 20 s la caída—, en escala logarítmica
   (`txAlarga`): en el centro del foco, a tope, llegan al tope. Nacieron
   multiplicando por ocho, y con la sierra de fábrica eso era un ataque de
   4 ms que pasaba a 32: no se oía. Los tres, a cero, no tocan nada —txFoco
   devuelve 0 exacto—.

   PARES E IMPARES son dos ganancias en dB, de −24 a +24, sobre lo dibujado.
   Simétricas a propósito: el mando es bipolar y en reposo apunta arriba. Y
   COMPENSADAS: cambian el color, no el volumen. Subir +24 dB los pares de una
   sierra la subía unos 20 dB entera; ahora el resultado se reescala para que
   la potencia PONDERADA —con el filtro K de la BS.1770, el de LoudIX—
   quede donde estaba sin tocarlos. Ponderada y no a secas porque el oído
   pesa más los agudos: a potencia pelada, medido con LoudIX, el órgano
   de fábrica cambiaba hasta 1,2 LU; ponderada, 0,00. Se calcula sobre los niveles,
   no sobre la señal: es exacta con las envolventes iguales y se desvía
   algo cuando los armónicos caen a tiempos muy distintos.
   Impares son 1, 3, 5…, con la fundamental dentro, igual que en la Anchura:
   bajarlos del todo deja una octava arriba, como un tubo abierto.

   EL GLIDE es polifónico, como el de HarmOSC: cada nota nueva sale de la
   frecuencia de la última que se tocó y llega a la suya en rampa geométrica
   —recta en semitonos—.

   LA MODULACIÓN va POR TRAMOS DE 32 MUESTRAS, que es la resolución de las
   envolventes: al principio de cada tramo se leen los LFOs, se aplica la
   matriz y, si algo mueve la frecuencia —el tono, el estirar o un glide—, se
   rehacen las rotaciones de los fasores. El fasor NO salta: sigue donde
   estaba y sólo cambia lo que gira por muestra, así que un vibrato es una
   escalera de frecuencia con 1500 peldaños por segundo y sin un solo salto
   de fase. Lo que no se modula no se recalcula: sin ranuras la matriz se
   salta entera con `hayRutas`, y cada familia de destinos tiene su bandera.
   Los índices de destino y de origen son datos del proyecto: los nuevos van
   al final y ninguno se reordena.
   -------------------------------------------------------------------------- */
const TX_D_TONO = 1, TX_D_EST = 2, TX_D_BAR = 3, TX_D_PAR = 4, TX_D_IMP = 5;
const TX_D_BATK = 6, TX_D_BCAI = 7, TX_D_SUS = 8, TX_D_ANCH = 9, TX_D_VOL = 10;
const TX_D_L1R = 11, TX_D_L2R = 12, TX_D_L3R = 13;   // frecuencia de cada LFO
const TX_BAR_DB = 12;          // lo que sube el centro del foco con el barrido a tope
const TX_BAR_W = 0.18;         // ancho de la campana, en la escala de 0 a 1
const TX_LU = new Float64Array(TX_N);
for (let n = 0; n < TX_N; n++) TX_LU[n] = Math.log2(n + 1) / Math.log2(TX_N);
/* Cuánto cae el armónico n dentro del foco de un barrido x (−1..1): de 0 a 1.
   El centro va de la mitad de la serie (x = 0) a un extremo (x = ±1). */
function txFoco(n, x) {
  if (!x) return 0;
  const d = (TX_LU[n] - 0.5 - 0.5 * x) / TX_BAR_W;
  return Math.abs(x) * Math.exp(-d * d);
}
const txRecorta = (v, a, b) => v < a ? a : v > b ? b : v;
/* Un tiempo `t` llevado hacia `tope` una fracción `f` del camino, en escala
   logarítmica: a 0 se queda, a 1 llega. Es lo que hacen los barridos de
   ataque y de caída con lo que cae dentro de su foco. */
function txAlarga(t, tope, f) { return f > 0 && t < tope ? t * Math.pow(tope / t, f) : t; }
/* Los parámetros que obligan a rehacer las voces que suenan. */
const TX_SUCIAS = { oct: 1, fin: 1, est: 1, vbri: 1, vsens: 1, par: 1, imp: 1, bar: 1, bcai: 1 };
/* Los de fábrica viven aquí Y en INSTS.texcel, como en HarmOSC: el motor
   empuja todos al construir, y esta copia sólo cubre el instante anterior. */
const TX_DEF = {
  est: 0, oct: 0, fin: 0, gl: 0, par: 0, imp: 0, bar: 0, batk: 0, bcai: 0,
  sus: 40, rel: 0.1, vsens: 0.7, vbri: 40, anch: 0, vol: -12,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1, bpm: 120
};
for (let k = 1; k <= RV_RANURAS; k++) { TX_DEF['m' + k + 's'] = 0; TX_DEF['m' + k + 'd'] = 0; TX_DEF['m' + k + 'a'] = 0; TX_DEF['m' + k + 'x'] = 3; }

class TxVoz {
  constructor() {
    this.on = false; this.id = null; this.age = 0; this.gate = 0;
    this.note = 60; this.vel = 1; mpeVozCero(this);
    this.fn = 440; this.tgt = 440; this.gN = 0; this.gStep = 1;   // la nota y su glide, sin octava ni fino
    this.fr = 0;                          // la frecuencia con que se hicieron las rotaciones
    this.c = new Float64Array(TX_N); this.s = new Float64Array(TX_N);     // el fasor de cada célula
    this.cw = new Float64Array(TX_N); this.sw = new Float64Array(TX_N);   // su rotación por muestra
    this.fh = new Float64Array(TX_N);     // la frecuencia de cada armónico, para Nyquist
    this.kw = new Float64Array(TX_N);     // cuánto pesa en sonoridad cada armónico: |K|² a su frecuencia
    this.e = new Float64Array(TX_N);      // envolvente, 0..1
    this.et = new Uint8Array(TX_N);       // etapa: 0 ataque, 1 caída, 2 liberación
    this.inc = new Float64Array(TX_N);    // subida por muestra en el ataque
    this.kd = new Float64Array(TX_N);     // la caída de cada armónico en esta voz
    this.w = new Float64Array(TX_N);      // nivel × velocidad × Nyquist × pares/impares × barrido
    this.act = new Int8Array(TX_N); this.nAct = 0;   // las células con nivel, las únicas que se calculan
    this.nImp = 0;                        // las primeras nImp de `act` son los armónicos impares
    this.env = 0;                         // la envolvente de la voz entera: origen de la matriz
    this.sus = 0.4;                       // el sostenido de esta voz, después de la matriz
    this.gA = -1; this.gB = 0;            // ganancia del tramo anterior y del de ahora: se va en rampa
    this.sucio = true;                    // hay que rehacer rotaciones, pesos y caídas
    for (let n = 0; n < TX_N; n++) this.c[n] = 1;
  }
}
class TexcelProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, TX_DEF);
    /* Los dos búferes de la Anchura —impares y pares— y las cuatro ganancias
       con que salió el bloque anterior, de donde arranca la rampa. */
    this.bI = new Float32Array(128); this.bP = new Float32Array(128);
    this.gAnt = null;
    this.anCel = new Float64Array(Math.ceil(BLOQUE_MAX / 128) + 2);   // con la matriz, la Anchura de cada celda del bloque
    const g = txGrafDefecto();
    this.niv = Float64Array.from(g.niv); this.atk = Float64Array.from(g.atk); this.cai = Float64Array.from(g.cai);
    this.de = new Float64Array(TX_N);     // lo que sube o baja cada envolvente por muestra en el tramo
    this.v = []; for (let i = 0; i < TX_VOCES; i++) this.v.push(new TxVoz());
    this.q = []; this.n = 0;
    this.ultFreq = 0; this.rat = 1;
    this.kc = lufsCoefs(sampleRate);    // el filtro K, para la compensación de pares e impares
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false;
    this.compilarMatriz();
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        this.p[m.k] = m.v;
        const k = m.k;
        /* m1s, m2d… → recompilar. El tope sale de RV_RANURAS, por lo mismo
           que en HarmOSC. */
        if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
        else if (TX_SUCIAS[k]) this.ensuciar();
        return;
      }
      if (m.t === 'graf') {
        /* El Grapher viaja entero —tres filas de 32— porque un trazo con el
           puntero cambia muchas columnas a la vez. Lo que falte se queda como
           estaba: un proyecto viejo sin una página no deja huecos. */
        const v = m.v || {};
        for (let n = 0; n < TX_N; n++) {
          if (v.niv && v.niv[n] != null) this.niv[n] = Math.max(0, +v.niv[n] || 0);
          if (v.atk && v.atk[n] != null) this.atk[n] = +v.atk[n] || TX_ATK[0];
          if (v.cai && v.cai[n] != null) this.cai[n] = +v.cai[n] || TX_CAI[0];
        }
        this.ensuciar();
        return;
      }
      if (m.t === 'on' || m.t === 'off' || m.t === 'x') { this.q.push(m); return; }
      if (m.t === 'panic') {
        this.q.length = 0;
        this.v.forEach(x => { x.on = false; x.gate = 0; x.e.fill(0); });
      }
    };
  }
  ensuciar() { for (const v of this.v) v.sucio = true; }
  /* Las ocho ranuras a rutas[destino] = [origen, cantidad, …], y una bandera
     por familia de destinos: es lo que deja saltarse lo que no se modula. */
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
    this.mFrec = h(TX_D_TONO) || h(TX_D_EST);
    this.mPeso = h(TX_D_BAR) || h(TX_D_PAR) || h(TX_D_IMP);
    this.mAtk = h(TX_D_BATK); this.mCai = h(TX_D_BCAI); this.mSus = h(TX_D_SUS);
    this.mAnch = h(TX_D_ANCH); this.mVol = h(TX_D_VOL);
    this.mLfo = h(TX_D_L1R) || h(TX_D_L2R) || h(TX_D_L3R);
    /* Quitar una ruta deja las voces con lo último modulado: se rehacen. */
    this.ensuciar();
  }
  /* Orígenes: los tres LFOs, la envolvente de la voz (unipolar), la
     velocidad y la nota (bipolares, como en HarmOSC). */
  /* Envoltorio pequeño y el cuerpo en `modAtE`, con el valor por `this.mdA`
     (ver el de Surgeon, 30-nov-2026). */
  modAt(dst, v) {
    const a = this.mdA || (this.mdA = new Float64Array(4));
    this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 3 ? v.env : s === 4 ? v.vel * 2 - 1 : s === 5 ? (v.note - 60) / 24 : mpeFuente(this, v, s - 6);
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  /* Los tres LFOs, uno para todo el instrumento. Se leen al principio del
     tramo y avanzan lo que dura. La velocidad de un LFO se modula como
     factor —±1 multiplica o divide por cuatro—, como en Raids y HarmOSC. */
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
      let vr = this.v[0];
      for (let i = 0; i < this.v.length; i++) if (this.v[i].on) { vr = this.v[i]; break; }
      const q1 = this.modAt(TX_D_L1R, vr), q2 = this.modAt(TX_D_L2R, vr), q3 = this.modAt(TX_D_L3R, vr);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  /* Rotaciones de una voz: dependen de la frecuencia y del estirar. */
  girar(v, fr, est) {
    const sr = sampleRate, B = txB(est), k = this.kc;
    v.fr = fr;
    for (let n = 0; n < TX_N; n++) {
      const h = n + 1, fn = h * fr * Math.sqrt(1 + B * h * h);
      const w = 2 * Math.PI * fn / sr;
      v.fh[n] = fn; v.cw[n] = Math.cos(w); v.sw[n] = Math.sin(w);
      /* El peso de sonoridad del armónico: |K(f)|², el filtro de la BS.1770
         evaluado en su frecuencia. Va aquí porque sólo cambia con ella. */
      v.kw[n] = this.kPeso(v.cw[n], v.sw[n]);
    }
  }
  /* |K|² en la frecuencia cuyo coseno y seno por muestra son (c, sn): los dos
     biquads de lufsCoefs evaluados en e^(jω), sin alojar nada. */
  kPeso(c, sn) {
    const k = this.kc, c2 = 2 * c * c - 1, s2 = 2 * sn * c;
    let br = k[0] + k[1] * c + k[2] * c2, bi = k[1] * sn + k[2] * s2;
    let ar = 1 + k[3] * c + k[4] * c2, ai = k[3] * sn + k[4] * s2;
    const h1 = (br * br + bi * bi) / (ar * ar + ai * ai);
    br = k[5] + k[6] * c + k[7] * c2; bi = k[6] * sn + k[7] * s2;
    ar = 1 + k[8] * c + k[9] * c2; ai = k[8] * sn + k[9] * s2;
    return h1 * (br * br + bi * bi) / (ar * ar + ai * ai);
  }
  /* Pesos de una voz y la lista de células que se calculan. */
  pesar(v, xb, gP, gI) {
    const p = this.p, nyq = sampleRate * 0.5;
    const vs = Math.max(0, Math.min(1, +p.vsens || 0)), vb = Math.max(0, Math.min(100, +p.vbri || 0)) / 100;
    const gv = 1 - vs + vs * v.vel;
    const kb = TX_BAR_DB / 20 * Math.LN10;
    let p0 = 0, p1 = 0;                   // potencia ponderada sin y con pares e impares
    for (let n = 0; n < TX_N; n++) {
      const fn = v.fh[n];
      let g = this.niv[n];
      /* Nada por encima de Nyquist, y con desvanecido en el último 8 % de la
         banda en vez de corte: lo mismo que HarmOSC, por lo mismo. */
      if (fn >= nyq) g = 0;
      else { const m = (nyq - fn) / (nyq * 0.08); if (m < 1) g *= m; }
      if (g > 0) {
        /* Velocidad y brillo: la velocidad baja el golpe entero y, con Vel.
           brillo, además los armónicos altos, más cuanto más altos. */
        if (vb > 0 && n > 0) g *= Math.pow(v.vel, vb * 2 * n / (TX_N - 1));
        const kp = v.kw[n] * g * g;
        const gpi = (n & 1) ? gP : gI;     // la célula 0 es el armónico 1: impar
        p0 += kp; p1 += kp * gpi * gpi;
        g *= gpi;
        if (xb) g *= Math.exp(kb * txFoco(n, xb));
      }
      v.w[n] = g * gv;
    }
    /* La compensación: lo que se reescala es TODO el espectro, para que la
       potencia ponderada con pares e impares sea la de sin ellos. Con los dos
       a cero no se toca nada —ni un bit—. */
    if (p1 > 0 && (gP !== 1 || gI !== 1)) {
      const c = Math.sqrt(p0 / p1);
      for (let n = 0; n < TX_N; n++) v.w[n] *= c;
    }
    /* Primero los impares —índice par: el armónico 1 es la célula 0— y detrás
       los pares, para que el bucle de muestra los sume en dos cuentas sin
       preguntar a cada célula de qué lado cae. */
    v.nAct = 0;
    for (let par = 0; par < 2; par++) {
      for (let n = par; n < TX_N; n += 2) if (v.w[n] > 0 || v.e[n] > 1e-5) v.act[v.nAct++] = n;
      if (par === 0) v.nImp = v.nAct;
    }
  }
  /* La constante de la caída de cada armónico en una voz: 40 dB en su
     tiempo, alargado por el barrido de caída. */
  caidasVoz(v, x) {
    const k = -4.605170186 / sampleRate;
    for (let n = 0; n < TX_N; n++) {
      let t = Math.min(TX_CAI[1], Math.max(TX_CAI[0], this.cai[n]));
      if (x) t = txAlarga(t, TX_CAI[1], txFoco(n, x));
      v.kd[n] = Math.exp(k / t);
    }
  }
  /* Lo que se decide al principio de cada tramo, voz a voz: el glide, la
     matriz y lo que haya que rehacer. */
  modular(v, m, g0, sus0) {
    const p = this.p, hay = this.hayRutas;
    let giro = v.sucio;
    // la inflexión MPE mueve el tono: rehacer los giros, como el glide
    if (mpeVozTramo(v, m)) giro = true;
    if (v.gN > 0) {
      if (v.gN <= m) { v.fn = v.tgt; v.gN = 0; } else { v.fn *= Math.pow(v.gStep, m); v.gN -= m; }
      giro = true;
    }
    let fr = v.fn * this.rat * mpeTonoX(v, p), est = +p.est || 0;
    if (hay && this.mFrec) {
      const mt = this.modAt(TX_D_TONO, v); if (mt) fr *= Math.pow(2, mt * 2);
      const me = this.modAt(TX_D_EST, v); if (me) est = txRecorta(est + me * 100, 0, 100);
      giro = true;
    }
    if (giro) this.girar(v, fr, est);
    if (giro || (hay && this.mPeso)) {
      let xb = (+p.bar || 0) / 100, dP = +p.par || 0, dI = +p.imp || 0;
      if (hay && this.mPeso) {
        xb = txRecorta(xb + this.modAt(TX_D_BAR, v), -1, 1);
        dP = txRecorta(dP + this.modAt(TX_D_PAR, v) * 24, -24, 24);
        dI = txRecorta(dI + this.modAt(TX_D_IMP, v) * 24, -24, 24);
      }
      this.pesar(v, xb, Math.pow(10, dP / 20), Math.pow(10, dI / 20));
    }
    if (v.sucio || (hay && this.mCai)) {
      let xc = (+p.bcai || 0) / 100;
      if (hay && this.mCai) xc = txRecorta(xc + this.modAt(TX_D_BCAI, v), -1, 1);
      this.caidasVoz(v, xc);
    }
    v.sucio = false;
    v.sus = hay && this.mSus ? txRecorta(sus0 + this.modAt(TX_D_SUS, v), 0, 1) : sus0;
    let gv = g0;
    if (hay && this.mVol) { const mv = this.modAt(TX_D_VOL, v); if (mv) gv *= txRecorta(1 + mv, 0, 2); }
    if (v.gA < 0) v.gA = gv;
    v.gB = gv;
  }
  alloc() {
    let v = this.v.find(x => !x.on);
    if (!v) v = this.v.reduce((a, b) => a.age < b.age ? a : b);
    return v;
  }
  /* Mismo portamento que HarmOSC: razón constante —recta en semitonos— y el
     último paso pone el valor exacto. */
  arrancarGlide(v, f, gl) {
    v.tgt = f;
    if (!(gl > 1e-4) || !(v.fn > 0) || Math.abs(v.fn - f) < 1e-9) { v.fn = f; v.gN = 0; return; }
    const N = Math.max(1, Math.round(gl * sampleRate));
    v.gN = N; v.gStep = Math.pow(f / v.fn, 1 / N);
  }
  disparar(e) {
    const v = this.alloc();
    const nueva = !v.on;
    v.on = true; v.id = e.id; v.age = ++this.n; v.gate = 1;
    v.note = e.p; v.vel = Math.max(0, Math.min(1, e.v / 127)); mpeVozCero(v);
    /* Una voz robada NO pone sus fasores a cero —eso es un clic a mitad de
       oscilación—: el ataque arranca desde donde esté cada envolvente. */
    if (nueva) { v.c.fill(1); v.s.fill(0); v.e.fill(0); v.env = 0; v.gA = -1; }
    /* El glide sale de la última nota tocada, sea de la voz que sea. */
    const fNota = 440 * Math.pow(2, (e.p - 69) / 12);
    const gl = Math.max(0, +this.p.gl || 0);
    if (gl > 1e-4) v.fn = this.ultFreq || fNota;
    this.arrancarGlide(v, fNota, gl);
    this.ultFreq = fNota;
    /* El barrido de ataque se lee al disparar: el ataque ya está en marcha. */
    let xa = (+this.p.batk || 0) / 100;
    if (this.hayRutas && this.mAtk) xa = txRecorta(xa + this.modAt(TX_D_BATK, v), -1, 1);
    const sr = sampleRate;
    for (let n = 0; n < TX_N; n++) {
      let t = Math.min(TX_ATK[1], Math.max(TX_ATK[0], this.atk[n]));
      if (xa) t = txAlarga(t, TX_ATK[1], txFoco(n, xa));
      v.et[n] = 0; v.inc[n] = Math.max(1e-9, (1 - v.e[n]) / (t * sr));
    }
    v.sucio = true;
  }
  soltar(e) {
    for (const v of this.v) if (v.on && v.gate && v.id === e.id) {
      v.gate = 0;
      for (let n = 0; n < TX_N; n++) v.et[n] = 2;
    }
  }
  /* Una voz entre las muestras [a, b), en tramos de hasta 32 muestras. La
     envolvente de cada célula se calcula EXACTA en los bordes del tramo —con
     la potencia de su constante— y dentro se recorre en recta: el bucle de
     muestra queda en el giro del fasor, una suma y un producto, sin preguntar
     en qué etapa está cada célula. En 32 muestras una caída de 40 dB en 20 ms
     —la más rápida— se desvía de la recta 0,03 dB. La ganancia va en rampa
     de la del tramo anterior a la de éste, para que la matriz no escalone
     el volumen. */
  render(v, a, b, BI, BP, sus, kr) {
    const act = v.act, na = v.nAct, ni = v.nImp, c = v.c, s = v.s, cw = v.cw, sw = v.sw;
    const e = v.e, et = v.et, inc = v.inc, w = v.w, kd = v.kd, de = this.de;
    let gi = v.gA;
    const dg = (v.gB - v.gA) / Math.max(1, b - a);
    for (let i0 = a; i0 < b; i0 += 32) {
      const m = Math.min(32, b - i0);
      let num = 0, den = 0;
      for (let k = 0; k < na; k++) {
        const n = act[k], e0 = e[n];
        let e1;
        const st = et[n];
        if (st === 0) {
          e1 = e0 + inc[n] * m;
          if (e1 >= 1) {
            /* el ataque acaba dentro del tramo: la parte que sobra ya cae */
            const r = Math.min(m, Math.max(0, Math.round((e1 - 1) / inc[n])));
            e1 = sus + (1 - sus) * Math.pow(kd[n], r); et[n] = 1;
          }
        } else if (st === 1) e1 = sus + (e0 - sus) * Math.pow(kd[n], m);
        else e1 = e0 * Math.pow(kr, m);
        de[n] = (e1 - e0) / m;
        num += w[n] * e1; den += w[n];
      }
      /* La envolvente de la voz: la media de las de sus armónicos, pesada
         por lo que suena cada uno. Es el origen «Envolvente» de la matriz. */
      v.env = den > 0 ? num / den : 0;
      for (let i = i0; i < i0 + m; i++) {
        let yi = 0, yp = 0;
        for (let k = 0; k < ni; k++) {
          const n = act[k];
          const c0 = c[n], s0 = s[n];
          const s1 = c0 * sw[n] + s0 * cw[n];
          c[n] = c0 * cw[n] - s0 * sw[n]; s[n] = s1;
          const en = e[n] + de[n]; e[n] = en;
          yi += w[n] * en * s1;
        }
        for (let k = ni; k < na; k++) {
          const n = act[k];
          const c0 = c[n], s0 = s[n];
          const s1 = c0 * sw[n] + s0 * cw[n];
          c[n] = c0 * cw[n] - s0 * sw[n]; s[n] = s1;
          const en = e[n] + de[n]; e[n] = en;
          yp += w[n] * en * s1;
        }
        gi += dg;
        BI[i] += yi * gi; BP[i] += yp * gi;
      }
    }
    v.gA = v.gB;
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0], N = L.length, f0 = currentFrame;
    if (this.bI.length < N) { this.bI = new Float32Array(N); this.bP = new Float32Array(N); }
    const BI = this.bI, BP = this.bP;
    BI.fill(0, 0, N); BP.fill(0, 0, N);
    const p = this.p;
    const g = Math.pow(10, (+p.vol || 0) / 20) * TX_GAN;
    const sus = Math.max(0, Math.min(100, +p.sus || 0)) / 100;
    const kr = Math.exp(-4.605170186 / (Math.max(0.005, +p.rel || 0.005) * sampleRate));
    this.rat = Math.pow(2, Math.round(p.oct || 0) + (+p.fin || 0) / 1200);
    /* (6t) LA REJILLA DE 128. Renormalizar los fasores y apagar la voz que
       calla se hacía una vez por bloque: con 64 caía en otro sitio que con
       128 (lo que exporta). Ahora, al empezar y al acabar cada celda de 128
       contada desde la trama 0 (la de 32 de abajo pasa siempre por ahí). */
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + N);
      this.q = this.q.filter(e => e.f >= f0 + N);
      pend.sort((a, b) => a.f - b.f);
    }
    /* El bloque se parte en los eventos y en la rejilla de 32 muestras: cada
       trozo empieza con los LFOs leídos y la matriz aplicada. */
    let qi = 0, seg = 0;
    /* (6-dic-2026) LA ANCHURA CON LA MATRIZ, POR CELDA: su destino, al empezar
       cada celda de 128 (y al empezar si no hay rampa en curso), con la
       modulación de ese momento: ver `anchura`. */
    const an0 = Math.max(0, Math.min(100, +p.anch || 0)) / 100;
    const mA = !!(this.hayRutas && this.mAnch);
    let nCel = 0;
    while (seg < N) {
      if ((f0 + seg) % 128 === 0) this.renormalizar();
      while (qi < pend.length && pend[qi].f - f0 <= seg) {
        const e = pend[qi++];
        if (e.t === 'x') mpeVozX(this.v, e); else if (e.t === 'on') this.disparar(e); else this.soltar(e);
      }
      if (mA && ((f0 + seg) % 128 === 0 || (seg === 0 && !this.anC))) {
        let a = an0;
        for (const v of this.v) if (v.on) { a = txRecorta(an0 + this.modAt(TX_D_ANCH, v), 0, 1); break; }
        this.anCel[nCel++] = a;
      }
      let hasta = Math.min(N, (seg | 31) + 1);
      if (qi < pend.length) { const h = pend[qi].f - f0; if (h < hasta) hasta = h; }
      this.lfos(hasta - seg);
      for (const v of this.v) if (v.on) {
        this.modular(v, hasta - seg, g, sus);
        this.render(v, seg, hasta, BI, BP, v.sus, kr);
      }
      if (hasta < N && (f0 + hasta) % 128 === 0) this.apagarCalladas();
      seg = hasta;
    }
    /* El reparto de la Anchura: x = −a para los impares y +a para los pares,
       θ = (1 + x)·π/4, izquierda √2·cos θ y derecha √2·sen θ. En rampa desde
       las ganancias de la celda anterior. Modulada, con la primera voz viva.
       (6u) Sin la matriz, la rampa por celda de 128: de las ganancias de la
       celda anterior a las de ésta, contada desde la trama 0 (por bloque, con
       64 la rampa era otra que con 128, lo que exporta). (6-dic-2026) Con la
       matriz, igual: el destino de cada celda sale de la modulación al
       empezarla (`anCel`, arriba). Antes salía de la del final del bloque:
       con bloques de 128, ahora va una celda (2,7 ms a 48 kHz) más tarde. */
    this.anchura(f0, N, an0, BI, BP, L, R, mA ? this.anCel : null);
    return this.finTexcel(f0, N);
  }
  finTexcel(f0, N) {
    if ((f0 + N) % 128 === 0) this.apagarCalladas();   // la celda acaba con el bloque: después de la Anchura, como antes
    return true;
  }
  /* (6u) La Anchura por celdas de 128: al empezar cada una, adónde va
     (`gAnt`, el destino) y el paso de su rampa (`anC`); dentro, la rampa
     sigue por la posición en la celda. Con 128, la cuenta de siempre.
     `cel`: con la matriz, la Anchura de cada celda, en orden (process). */
  anchura(f0, N, an0, BI, BP, L, R, cel) {
    let kc = 0;
    for (let ia = 0; ia < N;) {
      const qa = (f0 + ia) % 128, ib = Math.min(N, ia + 128 - qa);
      if (qa === 0 || !this.anC) {
        const an = cel ? cel[kc++] : an0;
        const th = x => (1 + x) * Math.PI / 4;
        const gN = [Math.SQRT2 * Math.cos(th(-an)), Math.SQRT2 * Math.sin(th(-an)),
                    Math.SQRT2 * Math.cos(th(an)), Math.SQRT2 * Math.sin(th(an))];
        const g0 = this.gAnt || gN;
        this.anC = { g0, d: gN.map((x, j) => (x - g0[j]) / 128), cero: an === 0 && g0[0] === gN[0] };
        this.gAnt = gN;
      }
      const AC = this.anC, g0 = AC.g0, d = AC.d;
      if (AC.cero) {
        for (let i = ia; i < ib; i++) { const y = BI[i] + BP[i]; L[i] = y; R[i] = y; }
      } else {
        for (let i = ia; i < ib; i++) {
          const k = qa + (i - ia) + 1, yi = BI[i], yp = BP[i];
          const l = yi * (g0[0] + d[0] * k) + yp * (g0[2] + d[2] * k);
          const r = yi * (g0[1] + d[1] * k) + yp * (g0[3] + d[3] * k);
          if (R === L) L[i] = 0.5 * (l + r); else { L[i] = l; R[i] = r; }
        }
      }
      ia = ib;
    }
  }
  /* Los fasores se renormalizan al empezar cada celda, sólo en lo que suena. */
  renormalizar() {
    for (const v of this.v) {
      if (!v.on) continue;
      for (let k = 0; k < v.nAct; k++) {
        const n = v.act[k], q = 1.5 - 0.5 * (v.c[n] * v.c[n] + v.s[n] * v.s[n]);
        v.c[n] *= q; v.s[n] *= q;
      }
    }
  }
  /* Una voz suelta cuyas células han caído por debajo de −100 dB se apaga, al
     acabar cada celda. */
  apagarCalladas() {
    for (const v of this.v) {
      if (!v.on || v.gate) continue;
      let m = 0;
      for (let k = 0; k < v.nAct; k++) { const en = v.e[v.act[k]]; if (en > m) m = en; }
      if (m < 1e-5) { v.on = false; v.e.fill(0); }
    }
  }
}
registerProcessor('texcel-proc', TexcelProcessor);

