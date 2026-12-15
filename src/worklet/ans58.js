/* ============================ ANS58 ============================ */
/* ============================================================================
   ANS58 · el sintetizador fotoeléctrico de Yevgeny Murzin (1958)
   Lo pidió Lord Labsubs el 24-sep-2026, con el nombre puesto. El ANS —por
   Alexander Nikolayevich Scriabin— no tenía teclado: tenía una PLACA de
   cristal cubierta de masilla negra que no secaba, y el compositor rascaba en
   ella un espectrograma. El eje horizontal es el tiempo; el vertical, la
   altura, en escala logarítmica. Detrás, cinco discos de cristal con 144
   pistas ópticas cada uno daban 720 tonos puros —1/72 de octava, un sexto de
   semitono— a lo largo de diez octavas, y la placa pasaba delante de la luz:
   donde había rascado, sonaba ese tono. Veinte fotocélulas leían la placa por
   franjas, cada una con su amplificador y su filtro.

   Lo que se decidió con él: CADA NOTA LEE LA PLACA —al pulsar, la placa
   empieza a pasar desde el Inicio, transportada a esa nota: Do4 suena como está
   pintada—; los 720 tonos del original; las 20 fotocélulas como veinte
   deslizadores; y el editor en una ventana grande, porque 720 filas no caben
   en un panel. Y la modulación de Raids: tres LFOs y ocho ranuras.

   LA PLACA: 720 filas por 256 columnas, cada celda de 0 a 15 —la masilla,
   rascada del todo o a medias—. Fila r ↔ Do0 · 2^(r/72): Do0 son 16,35 Hz y la
   fila 719 cae un sexto de semitono por debajo de Do10. Viaja entera como un
   Uint8Array (`{t:'placa'}`) cuando se termina un trazo, no en cada punto.

   CÓMO SUENA, SIN 720 OSCILADORES: cada 32 muestras, cada voz lee su columna
   —interpolando entre las dos vecinas, para que el tiempo no vaya a saltos— y
   sólo las filas con algo encienden su seno, leído de una tabla. Una placa
   corriente son líneas y manchas: decenas de tonos, no cientos. Aun así hay un
   TOPE: más de `ANS_TOPE` filas a la vez en una voz y suenan las más fuertes
   —un histograma de los dieciséis niveles da el umbral sin ordenar nada—.
   Y un NIVEL POR ENERGÍA: la suma se divide por √(Σa²) cuando pasa de 1, así
   que un tono solo suena con su nivel y una mancha de cien no satura. Un tono
   flojo no se sube: la división sólo baja.
   ========================================================================== */
const ANS_FILAS = 720, ANS_COLS = 256, ANS_F0 = 16.351597831287414;   // Do0
const ANS_VOCES = 4, ANS_TOPE = 256, ANS_CTRL = 32;
const ANS_TAB_N = 16384;
const ANS_TAB = (() => { const t = new Float32Array(ANS_TAB_N + 1); for (let i = 0; i <= ANS_TAB_N; i++) t[i] = Math.sin(2 * Math.PI * i / ANS_TAB_N); return t; })();
const ANS_BASE = (() => { const f = new Float64Array(ANS_FILAS); for (let r = 0; r < ANS_FILAS; r++) f[r] = ANS_F0 * Math.pow(2, r / 72); return f; })();
/* Lo que dura la placa AL TEMPO, en negras: de un cuarto de compás a dieciséis
   compases de 4/4. */
const ANS_COMPASES = [1, 2, 4, 8, 16, 32, 64];
/* Ganancia de salida, medida: la placa de fábrica a velocidad 100 deja el
   pico en 0,30, donde HarmOSC y Texcel; la placa ENTERA rascada, con cuatro
   voces a la vez, se queda en 0,8 —el nivel por energía la sujeta—. */
const ANS_GAN = 0.58;
/* Los de fábrica viven aquí Y en INSTS.ans58, como en HarmOSC. */
const ANS_DEF = {
  sinc: 0, dur: 8, comp: 4, lect: 0, ini: 0,
  oct: 0, fin: 0, bri: 0,
  atk: 0.02, rel: 0.6, vsens: 0.7,
  mC: 0, mF: 0,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1,
  vol: -12
};
for (let b = 1; b <= 20; b++) ANS_DEF['b' + b] = 100;
for (let k = 1; k <= RV_RANURAS; k++) {
  ANS_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; ANS_DEF['m' + k + 'd'] = 0; ANS_DEF['m' + k + 'a'] = 0; ANS_DEF['m' + k + 'x'] = 3;
}
/* Orígenes y destinos: casan con `ANS_SRC` y `ANS_DST` de la interfaz. Son
   datos del proyecto: los nuevos al final y ninguno se reordena.
   Orígenes: 0-2 los LFOs, 3 la envolvente, 4 la velocidad, 5 la nota y 6 la
   POSICIÓN de la lectura en la placa, de 0 a 1 —la placa como envolvente—. */
const ANS_D_TONO = 1, ANS_D_VEL = 2, ANS_D_INI = 3, ANS_D_BRI = 4, ANS_D_ATK = 5, ANS_D_REL = 6;
const ANS_D_VOL = 7, ANS_D_L1R = 8, ANS_D_L2R = 9, ANS_D_L3R = 10;
/* Las fotocélulas de Do y las de Fa#, cada familia a la vez (24-sep-2026, lo
   pidió Lord Labsubs): destinos y macros DESPLAZAN cada banda en recorrido de
   fader —la misma cantidad sumada a todas—, así que una banda a cero también
   se enciende. Las de Do son las impares del panel (C0, C1…), índice par aquí. */
const ANS_D_FC = 11, ANS_D_FF = 12;

class AnsVoz {
  constructor() {
    this.on = false; this.gate = false; this.id = null; this.edad = 0;
    this.nota = 60; this.vel = 0; this.pos = 0; this.dir = 1; this.fin = false;
    this.env = 0; mpeVozCero(this);
    /* La fase de cada tono, en muestras de la tabla, y de arranque REPARTIDA:
       con todas a cero, un acorde de muchos tonos suma sus picos a la vez y
       el factor de cresta se dispara —la lección de HarmOSC—. */
    this.ph = new Float64Array(ANS_FILAS);
    let sem = 12345;
    for (let r = 0; r < ANS_FILAS; r++) { sem = (sem * 1664525 + 1013904223) >>> 0; this.ph[r] = (sem / 4294967296) * ANS_TAB_N; }
    this.a = new Float32Array(ANS_FILAS);     // amplitud que suena ahora
    this.t = new Float32Array(ANS_FILAS);     // amplitud a la que va en este tramo
    this.norm = 1;
  }
}

class Ans58Processor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, ANS_DEF);
    this.p.bpm = 120;                          // el tempo no es de la ficha: lo empuja el motor
    this.placa = new Uint8Array(ANS_FILAS * ANS_COLS);
    this.v = []; for (let i = 0; i < ANS_VOCES; i++) this.v.push(new AnsVoz());
    this.q = []; this.n = 0;
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false;
    this.banda = new Float64Array(20);
    this.bandaEf = new Float64Array(20);      // las de una voz, con macros y matriz
    this.hist = new Int32Array(16);
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.dcx = 0; this.dcy = 0;
    this.estN = 0; this.estVivo = false;
    this.bandas(); this.compilarMatriz();
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        this.p[m.k] = m.v;
        const k = m.k;
        const c1 = k.charCodeAt(1);
        if (k.charCodeAt(0) === 98 && c1 >= 48 && c1 <= 57) this.bandas();           // b1…b20
        else if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
      }
      else if (m.t === 'placa') { if (m.v && m.v.length === this.placa.length) this.placa.set(m.v); }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.q.push(m);
      else if (m.t === 'panic') {
        this.kill = this.killN; this.q.length = 0;
      }
    };
  }
  bandas() { for (let b = 0; b < 20; b++) this.banda[b] = Math.max(0, this.p['b' + (b + 1)] / 100); }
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
    this.mLfo = r[ANS_D_L1R] !== undefined || r[ANS_D_L2R] !== undefined || r[ANS_D_L3R] !== undefined;
  }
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
        : s === 10 ? this.__susS || 0 : !v ? 0 : s === 3 ? v.env : s === 4 ? v.vel * 2 - 1 : s === 5 ? (v.nota - 60) / 24
        : s === 6 ? v.pos / (ANS_COLS - 1) : mpeFuente(this, v, s - 7);
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  /* Los tres LFOs, los de Texcel. */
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
      const q1 = this.modAt(ANS_D_L1R, null), q2 = this.modAt(ANS_D_L2R, null), q3 = this.modAt(ANS_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  /* Lo que dura la placa entera, en segundos: libre o atada al tempo. */
  duracion() {
    const p = this.p;
    if (p.sinc > 0.5) {
      const i = Math.max(0, Math.min(ANS_COMPASES.length - 1, Math.round(p.comp)));
      return ANS_COMPASES[i] * 60 / Math.max(1, p.bpm);
    }
    return Math.max(0.05, +p.dur);
  }
  evento(e) {
    if (e.t === 'x') { mpeVozX(this.v, e); return; }
    if (e.t === 'on') {
      let v = this.v.find(x => !x.on);
      if (!v) v = this.v.reduce((a, b) => a.edad < b.edad ? a : b);
      const libre = !v.on;
      v.on = true; v.gate = true; v.id = e.id; v.edad = ++this.n; v.fin = false;
      v.nota = e.p; v.vel = e.v / 127; v.dir = 1; mpeVozCero(v);
      const ini = Math.max(0, Math.min(1, this.p.ini / 100 + this.modAt(ANS_D_INI, v)));
      v.pos = ini * (ANS_COLS - 1);
      /* Una voz robada NO se calla de golpe: su envolvente sigue donde estaba y
         sus tonos se funden al nuevo sitio de la placa en el primer tramo. */
      if (libre) { v.env = 0; v.a.fill(0); v.norm = 1; }
    } else if (e.t === 'off') {
      for (const v of this.v) if (v.on && v.id === e.id) v.gate = false;
    }
  }
  /* Un tramo de control de una voz: dónde está en la placa, qué filas suenan y
     a qué nivel —leídas de la columna, por las fotocélulas y el brillo—. */
  leer(v, ratio, briDb) {
    const P = this.placa, t = v.t, hist = this.hist;
    /* Las bandas de ESTA voz: las de los deslizadores, más los macros y lo que
       mande la matriz a cada familia. Sin nada de eso, las de siempre. */
    let offC = this.p.mC / 100, offF = this.p.mF / 100;
    if (this.hayRutas) { offC += this.modAt(ANS_D_FC, v); offF += this.modAt(ANS_D_FF, v); }
    let banda = this.banda;
    if (offC || offF) {
      banda = this.bandaEf;
      for (let b = 0; b < 20; b++) { const x = this.banda[b] + (b & 1 ? offF : offC); banda[b] = x < 0 ? 0 : x > 1 ? 1 : x; }
    }
    const c = Math.max(0, Math.min(ANS_COLS - 1, v.pos));
    const c0 = Math.floor(c), c1 = Math.min(ANS_COLS - 1, c0 + 1), fr = c - c0;
    const o0 = c0 * ANS_FILAS, o1 = c1 * ANS_FILAS;
    // la posición de cada fila entre las 20 fotocélulas (medias octavas) es lineal en la fila
    const L = Math.log2(ratio);
    const nyq = 0.45 * sampleRate;
    // el brillo: dB por octava alrededor de 1 kHz, también lineal en la fila → producto incremental
    const kB = briDb / 20 * Math.LN10;                  // ln de la ganancia por octava
    let gB = Math.exp(kB * (L - Math.log2(1000 / ANS_F0)));
    const pasoB = Math.exp(kB / 72);
    hist.fill(0);
    let e = 0, cuenta = 0;
    for (let r = 0; r < ANS_FILAS; r++, gB *= pasoB) {
      const a0 = P[o0 + r], a1 = P[o1 + r];
      if (a0 === 0 && a1 === 0) { t[r] = 0; continue; }
      const f = ANS_BASE[r] * ratio;
      if (f >= nyq || f < 8) { t[r] = 0; continue; }
      const x = (r / 72 + L) * 2 - 0.5;                 // en medias octavas, centro de la primera en 0
      let gb;
      if (x <= 0) gb = banda[0];
      else if (x >= 19) gb = banda[19];
      else { const i = x | 0, u = x - i; gb = banda[i] + (banda[i + 1] - banda[i]) * u; }
      const a = ((a0 + (a1 - a0) * fr) / 15) * gb * gB;
      t[r] = a;
      if (a > 0) { cuenta++; e += a * a; hist[Math.min(15, Math.round(a * 15))]++; }
    }
    /* El tope: si pasan de ANS_TOPE, fuera las más flojas, nivel a nivel. Y si
       sólo el nivel más alto ya pasa —una mancha rascada del todo—, de ese
       nivel suena una fila de cada `salto`, repartidas por toda la mancha: la
       energía se recalcula, así que el nivel apenas cambia. */
    if (cuenta > ANS_TOPE) {
      let suma = 0, umbral = 16;
      while (umbral > 0 && suma + hist[umbral - 1] <= ANS_TOPE) { umbral--; suma += hist[umbral]; }
      let salto = 1;
      if (umbral === 16) { umbral = 15; salto = Math.ceil(hist[15] / ANS_TOPE); }
      const corte = (umbral - 0.5) / 15;
      e = 0;
      let k = 0;
      for (let r = 0; r < ANS_FILAS; r++) {
        const a = t[r];
        if (a === 0) continue;
        if (a < corte || (salto > 1 && (k++ % salto) !== 0)) t[r] = 0; else e += a * a;
      }
    }
    return e;
  }
  /* POR CELDAS DE 128 (29-nov-2026, fase 1 del motor nativo), como FourMS:
     callar del todo si no suena nada se decide por celdas de 128 muestras
     contadas desde la trama 0, y el bloque se reparte en trozos que no
     cruzan una celda. Con bloques de 128 es la llamada de siempre. */
  process(_, outputs) {
    const out = outputs[0], n = out[0].length, f0 = currentFrame;
    let s = 0;
    while (s < n) { const e = Math.min(n, s + 128 - ((f0 + s) % 128)); this.trozo(out, s, e - s, f0 + s); s = e; }
    return true;
  }
  trozo(out, of, n, f0) {
    const p = this.p;
    for (let c = 0; c < out.length; c++) out[c].fill(0, of, of + n);
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0;
    let vivas = false;
    for (const v of this.v) if (v.on) { vivas = true; break; }
    if (f0 % 128 === 0) {
      const fc = f0 + 128;
      this.dormida = !vivas && !pend.length && !this.q.some(e => e.f < fc) && !this.kill;
    }
    if (this.dormida) {
      if (this.estVivo) { this.estVivo = false; this.port.postMessage({ t: 'est', pos: [] }); }
      return;
    }

    const dt = 1 / sampleRate;
    const gOut = Math.pow(10, p.vol / 20) * ANS_GAN;
    const ratio0 = Math.pow(2, p.oct + p.fin / 1200);
    const vsens = p.vsens;
    const hay = this.hayRutas;
    const O = out[0], TAB = ANS_TAB, TN = ANS_TAB_N;
    const escala = TN / sampleRate;

    for (let i0 = 0; i0 < n; i0 += ANS_CTRL) {
      const m = Math.min(ANS_CTRL, n - i0);
      while (qi < pend.length && pend[qi].f <= f0 + i0 + m - 1) this.evento(pend[qi++]);
      this.lfos(m);
      const durP = this.duracion();
      for (const v of this.v) {
        if (!v.on) continue;
        mpeVozTramo(v, m);
        // --- lo que la matriz mueve en esta voz ---
        let semi = 0, velL = 1, briD = p.bri, atk = p.atk, rel = p.rel, gM = 1;
        if (hay) {
          semi = this.modAt(ANS_D_TONO, v) * 24;
          const mv = this.modAt(ANS_D_VEL, v); if (mv) velL = Math.pow(4, mv);
          briD = Math.max(-12, Math.min(12, briD + this.modAt(ANS_D_BRI, v) * 24));
          const ma = this.modAt(ANS_D_ATK, v); if (ma) atk *= Math.pow(4, ma);
          const mr = this.modAt(ANS_D_REL, v); if (mr) rel *= Math.pow(4, mr);
          const mg = this.modAt(ANS_D_VOL, v); if (mg) gM = Math.max(0, Math.min(2, 1 + mg));
        }
        // --- la envolvente: sube con la puerta, cae al soltar o al acabarse la placa ---
        const abierta = v.gate && !v.fin;
        const tEnv = m * dt;
        if (abierta) v.env = Math.min(1, v.env + tEnv / Math.max(0.001, atk));
        else v.env *= Math.exp(-tEnv * 6.9 / Math.max(0.01, rel));
        if (!abierta && v.env < 1e-4) { v.on = false; v.id = null; v.a.fill(0); continue; }
        // --- la lectura de la placa ---
        const ratio = ratio0 * Math.pow(2, (v.nota - 60 + semi) / 12) * mpeTonoX(v, p);
        const e = this.leer(v, ratio, briD);
        const norm = e > 1 ? 1 / Math.sqrt(e) : 1;
        const nIni = v.norm; v.norm = norm;
        const gV = (1 - vsens + vsens * v.vel) * v.env * gM;
        // --- los tonos: cada uno hace una rampa de su nivel de antes al de ahora ---
        const t = v.t, a = v.a, ph = v.ph;
        const inv = 1 / m;
        for (let r = 0; r < ANS_FILAS; r++) {
          const aT = t[r] * norm * gV, aI = a[r];
          if (aT === 0 && aI === 0) continue;
          const inc = ANS_BASE[r] * ratio * escala;
          if (inc >= TN * 0.45) { a[r] = 0; continue; }
          let fase = ph[r], g = aI;
          const dg = (aT - aI) * inv;
          for (let j = 0; j < m; j++) {
            g += dg;
            const k = fase | 0;
            O[of + i0 + j] += g * TAB[k];
            fase += inc; if (fase >= TN) fase -= TN;
          }
          ph[r] = fase; a[r] = aT < 1e-6 ? 0 : aT;
        }
        // --- y la placa avanza ---
        const paso = (ANS_COLS - 1) / durP * velL * m * dt * v.dir;
        v.pos += paso;
        const modo = Math.round(p.lect), ini = Math.max(0, Math.min(1, p.ini / 100)) * (ANS_COLS - 1);
        if (v.pos >= ANS_COLS - 1) {
          if (modo === 1) v.pos = ini + (v.pos - (ANS_COLS - 1));                 // BUCLE: vuelve al Inicio
          else if (modo === 2) { v.pos = 2 * (ANS_COLS - 1) - v.pos; v.dir = -1; } // VAIVÉN: da la vuelta
          else { v.pos = ANS_COLS - 1; v.fin = true; }                              // UNA VEZ: se acaba
        } else if (v.pos <= ini && v.dir < 0) { v.pos = 2 * ini - v.pos; v.dir = 1; }
      }
    }
    // salida, bloqueador de continua y pánico
    for (let i = of; i < of + n; i++) {
      let o = O[i] * gOut;
      if (this.kill > 0) {
        o *= this.kill / this.killN;
        if (--this.kill === 0) { for (const v of this.v) { v.on = false; v.a.fill(0); v.env = 0; } this.dcx = 0; this.dcy = 0; o = 0; }
      }
      const o2 = o - this.dcx + 0.99929 * this.dcy;
      this.dcx = o; this.dcy = o2;
      O[i] = o2; if (out.length > 1) out[1][i] = o2;
    }
    /* Dónde va la lectura de cada voz, para la miniatura y el editor. */
    this.estN += n;
    if (this.estN >= 2048) {
      this.estN = 0;
      const pos = [];
      for (const v of this.v) if (v.on) pos.push(v.pos / (ANS_COLS - 1));
      if (pos.length || this.estVivo) { this.port.postMessage({ t: 'est', pos }); this.estVivo = pos.length > 0; }
    }
  }
}
registerProcessor('ans58-proc', Ans58Processor);

