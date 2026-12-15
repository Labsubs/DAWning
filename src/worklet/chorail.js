/* ==========================================================================
   CHORAIL · EL MOTOR · vocales cantadas por formantes
   Copyright 2026 Labsubs (GPL-3.0-only), sobre el diseño del motor VOICE de
   Felucca, de Leo Kuroshita / Hügelton Instruments (github.com/hugelton/
   Felucca, `firmware/src/eng_formant.c`, GPL-3.0-only), que a su vez sigue a
   klattsch de Tony Gies (github.com/tgies/klattsch, MIT). Escrito de nuevo en
   coma flotante: no se copia el punto fijo del original. Los formantes son
   las medias de Hillenbrand et al., JASA 97 (1995), de hombres, mujeres y
   niños; los anchos de banda, los del original, en el margen de Klatt (1980).
   Qué es, por CANTOR (una voz de una nota; una nota tiene de 1 a 8):
     · la FUENTE, la derivada del flujo de la glotis (KLGLOTT88, Klatt y
       Klatt 1990): 2u − 3u² mientras se abre (u = fase / cociente abierto) y
       0 cerrada; el cierre, un escalón, pasa por un polyBLEP. ZUMBIDO mueve
       el cociente abierto (0,9 → 0,35) y un paso bajo de un polo (oscuro →
       abierto). ALIENTO es ruido que sigue a la glotis abierta y, arriba,
       apaga la voz (susurro);
     · cinco RESONADORES de Klatt en cascada, y = A·x + B·y1 + C·y2 con
       ganancia 1 en continua: F1–F3 de la vocal, F4 y F5 del tipo de voz;
       todos se mueven juntos con el DESPLAZAMIENTO y con la tecla
       (SEGUIMIENTO). Cantado agudo, F1 sigue a la fundamental (como hacen las
       sopranos), con el mismo Q;
     · PRESENCIA, y + k·(y − y1), una repisa de primera diferencia que sigue
       al ZUMBIDO, y la ganancia que baja 1,5 dB por octava hacia el agudo
       (las notas graves son pulsos más espaciados).
   La VOCAL es una posición en U O A E I (el círculo de las vocales: así el
   paso de una a otra no atraviesa nada raro), con VOCAL 2 y HABLA (el tiempo
   en ir de una a otra tras la nota), AZAR (cada nota tira hacia una vocal
   suya) y BOCA (cerrar la boca: el murmullo nasal, para tararear).
   El CORO reparte los cantores de una nota: desafinados, cada uno con su
   vibrato, su deriva (HUMANO), su vocal un poco movida, su entrada un poco
   tarde y su sitio en el estéreo.
   CÓMO SUENA AQUÍ: los coeficientes, el vibrato y la vocal, por bloques de 32
   muestras; una nota entra al principio del bloque más cercano (a 0,3 ms a
   48 kHz). El azar es suyo (xorshift con semilla fija): lo mismo suena igual.
   DORMIR: sin voces, sin notas en la cola y un segundo sin oírse, no calcula
   nada hasta la nota siguiente (regla propia en `_mac/motor/dormir.js`; si
   se toca process() o bloque(), su firma cambia y deja de dormir).
   ========================================================================== */
const CR_N = 32, CR_MAXC = 8, CR_POOL = 20;
/* Los formantes F1–F3 de U O A E I por tipo de base (hombre, mujer, niño),
   Hillenbrand et al. (1995): who'd, hoed, hod, head, heed. */
const CR_VF = [
  [[378, 997, 2343], [497, 910, 2459], [768, 1333, 2522], [580, 1799, 2605], [342, 2322, 3000]],
  [[459, 1105, 2735], [555, 1035, 2828], [936, 1551, 2815], [731, 2058, 2979], [437, 2761, 3372]],
  [[494, 1345, 2988], [597, 1137, 2987], [1002, 1688, 2950], [749, 2267, 3310], [452, 3081, 3702]]];
const CR_VB = [[60, 80, 150], [70, 80, 150], [90, 100, 160], [70, 100, 170], [50, 120, 200]];
/* Los tipos de voz: BAJO, TENOR, ALTO, SOPRANO, NIÑO · base, escala, F4, F5. */
const CR_TIPOS = [[0, 0.93, 2950, 3450], [0, 1, 3300, 3850], [1, 0.95, 3700, 4300], [1, 1, 4000, 4650], [2, 1, 4300, 5000]];
/* La boca cerrada: el murmullo nasal (F1 bajo y estrecho, el resto ancho). */
const CR_NAS = [[260, 70], [1050, 300], [2250, 350]];
const CR_DEF = { tip: 1, vw: 50, vw2: 50, hab: 0, rnd: 0, shf: 0, seg: 24, q: 50, boc: 0,
  buz: 50, ali: 8, hum: 20, can: 3, dsf: 12, dsv: 15, ret: 15, anc: 60,
  vbr: 5.2, vbp: 25, vbd: 0.35, atk: 0.12, dec: 0.6, sus: 85, rel: 0.5, vel: 50,
  oct: 0, fino: 0, voc: 8, por: 0, mono: 0, pb: 2, mpr: 48, vol: 0 };
/* LOS TRES LFOs Y LA MATRIZ DE OCHO RANURAS, los de Raids (con las piezas
   comunes de LO MISMO PARA TODAS LAS MATRICES): mismas formas, sincronía,
   multiplicador y manera de leerse, para que quien sepa usar una sepa usar
   ésta. Se leen al principio de cada bloque de 32 y casi todo va por nota:
   la Nota, la Velocidad, el Aleatorio, la envolvente y la expresión de cada
   una mueven sólo lo suyo. Los índices de origen y destino son DATOS DEL
   PROYECTO: los nuevos van al final y ninguno se reordena.
   Orígenes: 0-2 los LFOs, 3 la velocidad, 4 la nota, 5 un aleatorio por nota,
   6 la envolvente, 7-9 la inflexión, el deslizamiento y la presión (MPE) y
   10 el pedal. Sin ninguna ranura puesta no se calcula nada de esto
   (`hayRutas`), y el sonido es el mismo, muestra a muestra, que sin matriz:
   el aleatorio y el muestrea-y-mantiene tiran de un azar aparte (`sem2`),
   no del del coro. */
const CR_D_TONO = 1, CR_D_VOC = 2, CR_D_SHF = 3, CR_D_Q = 4, CR_D_BOC = 5, CR_D_BUZ = 6,
  CR_D_ALI = 7, CR_D_HUM = 8, CR_D_DSF = 9, CR_D_VBP = 10, CR_D_VBR = 11, CR_D_VOL = 12,
  CR_D_L1R = 13, CR_D_L2R = 14, CR_D_L3R = 15;
(() => {
  const F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) {
    CR_DEF['l' + i + 's'] = F[i - 1][0]; CR_DEF['l' + i + 'sy'] = 0;
    CR_DEF['l' + i + 'r'] = F[i - 1][1]; CR_DEF['l' + i + 'dv'] = F[i - 1][2];
  }
  for (let k = 1; k <= RV_RANURAS; k++) {
    CR_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; CR_DEF['m' + k + 'd'] = 0;
    CR_DEF['m' + k + 'a'] = 0; CR_DEF['m' + k + 'x'] = 3;
  }
})();
/* Un resonador de Klatt: A, B y C en K[i..i+2], ganancia 1 en continua. */
function crCoef(K, i, f, bw, SR) {
  const fm = SR * 0.45;
  if (f > fm) f = fm; if (f < 60) f = 60; if (bw < 20) bw = 20; if (bw > 1500) bw = 1500;
  const r = Math.exp(-3.141592653589793 * bw / SR), C = -r * r, B = 2 * r * Math.cos(6.283185307179586 * f / SR);
  K[i] = 1 - B - C; K[i + 1] = B; K[i + 2] = C;
}
/* Las vocales que dice el mando (0–100 → 0–4). */
function crPos(v) { const x = +v; return (x === x ? Math.max(0, Math.min(100, x)) : 50) * 0.04; }
class CrVoz {
  constructor() {
    this.on = false; this.gate = false; this.sos = false; this.robada = false; this.id = null; this.edad = 0;
    this.nota = 60; this.obj = 60; this.cur = 60; this.vel = 1; this.env = 0; this.fase = 0; this.t = 0; this.rv = 2;
    this.nc = 0;
    const A = n => new Float64Array(CR_MAXC * n);
    this.ph = A(1); this.lp = A(1); this.pv = A(1); this.y = A(10); this.ps = A(1); this.det = A(1); this.vo = A(1);
    this.vph = A(1); this.vrt = A(1); this.jit = A(1); this.sh = A(1); this.del = A(1); this.gl = A(1); this.gr = A(1);
    this.nz = new Int32Array(CR_MAXC);
    this.rnd = 0;                          // el Aleatorio de la matriz, uno por nota
    mpeVozCero(this);
  }
}
class ChorailProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.N = CR_N;
    this.p = Object.assign({}, CR_DEF);
    this.v = []; for (let i = 0; i < CR_POOL; i++) this.v.push(new CrVoz());
    this.pila = [];                       // MONO: las teclas pulsadas, la última encima
    this.bL = new Float32Array(CR_N); this.bR = new Float32Array(CR_N); this.eB = new Float64Array(CR_N); this.K = new Float64Array(15);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = CR_N; this.n = 0;
    this.g = 1; this.gObj = 1;
    this.duerme = false; this.quieto = 0; this.corte = false; this.fade = 1;
    this.sem = 0x2545F491;                 // el azar del coro (xorshift, semilla fija)
    this.cb = 0; this.cm = 0; this.cx = 1; this.ca = 0;   // inflexión, rueda, expresión y presión del canal
    this.p.bpm = 120;                      // el tempo no es de la ficha: lo empuja el motor
    this.sem2 = 0x43484F49;                // el azar de la matriz, aparte del del coro
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false; this.mdA = new Float64Array(1);
    this.compilarMatriz();
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'p': {
          const k = m.k;
          if (k === 'vol') { this.gObj = Math.pow(10, (+m.v || 0) / 20); return; }
          if (k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
          this.p[k] = +m.v;
          if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
              && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
          return;
        }
        case 'c': this.canal(m.k, +m.v); return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': case 'cc': case 'x': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  canal(k, v) {
    if (k === 'bend') this.cb = Math.max(-1, Math.min(1, v || 0));
    else if (k === 'mod') this.cm = Math.max(0, Math.min(1, v || 0));
    else if (k === 'expr') this.cx = Math.max(0, Math.min(1, v === v ? v : 1));
    else if (k === 'at') this.ca = Math.max(0, Math.min(1, v || 0));
  }
  azar2() { let x = this.sem2; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.sem2 = x; return (x >>> 0) / 4294967296; }
  /* Las ocho ranuras a rutas[destino] = [origen, cantidad, …]. */
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = +p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!(dst > 0 && dst <= CR_D_L3R)) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_123), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    this.mLfo = r[CR_D_L1R] !== undefined || r[CR_D_L2R] !== undefined || r[CR_D_L3R] !== undefined;
  }
  /* Lo que suman las ranuras de un destino para la nota `v` (sin nota, sólo
     los LFOs y el pedal). */
  modAt(dst, v) { this.modAtE(dst, v); return this.mdA[0]; }
  modAtE(dst, v) {
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const s = rs[i];
      const val = s >= 100 ? this.lvs[s - 100] : s === 0 ? this.l1 : s === 1 ? this.l2 : s === 2 ? this.l3
        : s === 10 ? this.__susS || 0 : !v ? 0 : s === 3 ? v.vel * 2 - 1 : s === 4 ? (v.nota - 60) / 24
        : s === 5 ? v.rnd : s === 6 ? v.env : mpeFuente(this, v, s - 7);
      acc += val * rs[i + 1];
    }
    this.mdA[0] = acc;
  }
  /* Los tres LFOs: se leen al principio del bloque y avanzan lo que dura. */
  lfos(dt) {
    const p = this.p;
    this.l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
    this.l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
    this.l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
    if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
    let r1 = p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
    let r2 = p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
    let r3 = p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
    if (this.mLfo) {
      const q1 = this.modAt(CR_D_L1R, null), q2 = this.modAt(CR_D_L2R, null), q3 = this.modAt(CR_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = this.azar2() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = this.azar2() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = this.azar2() * 2 - 1; }
  }
  azar() { let x = this.sem; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.sem = x; return (x >>> 0) / 4294967296; }
  /* Una voz libre, o la que se roba: la más callada de las que se sueltan, o
     la más vieja. La robada se apaga en 6 ms en vez de cortarse. */
  libreVoz() {
    const p = this.p, max = Math.max(1, Math.min(16, Math.round(p.voc) || 1));
    let vivas = 0, libre = null;
    for (const v of this.v) { if (v.on && !v.robada) vivas++; else if (!v.on && !libre) libre = v; }
    if (vivas >= max) {
      let peor = null;
      for (const v of this.v) if (v.on && !v.robada && (!peor || (!v.gate && (peor.gate || v.env < peor.env)) || (v.gate === peor.gate && v.gate && v.edad < peor.edad))) peor = v;
      if (peor) { peor.robada = true; peor.gate = false; }
    }
    if (!libre) { let q = null; for (const v of this.v) if (!q || v.env < q.env) q = v; libre = q; libre.on = false; }
    return libre;
  }
  arrancar(v, e) {
    const p = this.p, nc = Math.max(1, Math.min(CR_MAXC, Math.round(p.can) || 1));
    v.on = true; v.gate = true; v.sos = false; v.robada = false; v.id = e.id; v.edad = ++this.n;
    v.nota = e.p; v.obj = e.p; v.vel = Math.max(0, Math.min(127, +e.v || 0)) / 127;
    v.env = 0; v.fase = 0; v.t = 0; v.nc = nc; v.rv = this.azar() * 4; v.rnd = this.azar2();
    v.cur = (+p.por > 0 && this.ultima != null) ? this.ultima : e.p;
    mpeVozCero(v);
    const ds = (+p.dsf || 0), dv = (+p.dsv || 0) / 100, ret = (+p.ret || 0) / 1000 * sampleRate, an = (+p.anc || 0) / 100;
    for (let c = 0; c < nc; c++) {
      const x = nc === 1 ? 0 : (2 * c / (nc - 1) - 1);
      v.ph[c] = this.azar(); v.lp[c] = 0; v.pv[c] = 0; for (let j = 0; j < 10; j++) v.y[c * 10 + j] = 0;
      v.det[c] = nc === 1 ? 0 : (x + (this.azar() - 0.5) * 0.5) * ds;
      v.vo[c] = nc === 1 ? 0 : (this.azar() * 2 - 1) * dv;
      v.vph[c] = this.azar() * 6.283185307179586; v.vrt[c] = 1 + (nc === 1 ? 0 : (this.azar() - 0.5) * 0.16);
      v.jit[c] = 0; v.sh[c] = 0; v.del[c] = c === 0 ? 0 : Math.floor(this.azar() * ret);
      v.ps[c] = -1;
      const th = (x * an + 1) * 0.7853981633974483;
      v.gl[c] = Math.cos(th) * 1.4142135623730951; v.gr[c] = Math.sin(th) * 1.4142135623730951;
      v.nz[c] = (this.azar() * 2147483647) | 1;
    }
    this.ultima = e.p;
  }
  soltar(v) { if (this.__sus > 0.5) v.sos = true; else v.gate = false; }
  evento(e) {
    const p = this.p, mono = +p.mono > 0.5;
    if (e.t === 'on') {
      if (mono) {
        this.pila = this.pila.filter(x => x.id !== e.id); this.pila.push(e);
        let v = null; for (const w of this.v) if (w.on && !w.robada && (w.gate || w.sos)) { v = w; break; }
        if (v) { v.obj = e.p; v.id = e.id; v.gate = true; v.sos = false; v.vel = Math.max(0, Math.min(127, +e.v || 0)) / 127; this.ultima = e.p; if (!(+p.por > 0)) v.cur = e.p; return; }
        for (const w of this.v) if (w.on && !w.robada) { w.robada = true; w.gate = false; }
      }
      this.arrancar(this.libreVoz(), e);
      return;
    }
    if (e.t === 'off') {
      if (mono) {
        const i = this.pila.findIndex(x => x.id === e.id);
        if (i >= 0) this.pila.splice(i, 1);
        for (const w of this.v) if (w.on && !w.robada && w.id === e.id) {
          const atras = this.pila[this.pila.length - 1];
          if (atras) { w.obj = atras.p; w.id = atras.id; this.ultima = atras.p; if (!(+p.por > 0)) w.cur = atras.p; }
          else this.soltar(w);
        }
        return;
      }
      for (const w of this.v) if (w.on && w.id === e.id && w.gate) this.soltar(w);
      return;
    }
    if (e.t === 'cc') { this.canal(e.k, +e.v); return; }
    if (e.t === 'x') mpeVozX(this.v, e);
  }
  /* Un bloque de 32 muestras. */
  bloque() {
    const N = this.N, e0 = this.e;
    if (this.corte && this.fade <= 0) {
      for (const v of this.v) { v.on = false; v.gate = false; v.sos = false; v.env = 0; }
      this.pila.length = 0; this.cb = 0; this.cm = 0; this.cx = 1; this.ca = 0;
      this.corte = false; this.fade = 1;
    }
    if (this.q.length && !this.corte) {
      const q = this.q; let w = 0;
      q.sort((a, b) => a.f - b.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        if (ev.f - this.f0 >= e0 + N / 2) { q[w++] = ev; continue; }      // al bloque más cercano
        this.evento(ev);
      }
      q.length = w;
    }
    if (this.duerme) { this.g = this.gObj; this.e += N; this.pos = 0; return; }
    const bL = this.bL, bR = this.bR;
    bL.fill(0); bR.fill(0);
    this.lfos(N / sampleRate);
    let vivas = 0;
    if (!(this.__sus > 0.5)) for (const v of this.v) if (v.sos) { v.sos = false; v.gate = false; }
    for (const v of this.v) if (v.on) { this.voz(v, N); if (v.on) vivas++; }
    const g0 = this.g, g1 = this.gObj, dg = (g1 - g0) / N;
    let f = this.fade, pico = 0;
    const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
    for (let j = 0; j < N; j++) {
      const gj = (g0 + dg * j) * f;
      let l = bL[j] * gj, r = bR[j] * gj;
      if (!(l === l) || !(r === r)) { for (const v of this.v) v.on = false; bL.fill(0); bR.fill(0); pico = 0; break; }
      const al = l < 0 ? -l : l, ar = r < 0 ? -r : r;
      if (al > 0.85) l = (l < 0 ? -1 : 1) * (0.85 + 0.15 * (al - 0.85) / (al - 0.85 + 0.15));
      if (ar > 0.85) r = (r < 0 ? -1 : 1) * (0.85 + 0.15 * (ar - 0.85) / (ar - 0.85 + 0.15));
      bL[j] = l; bR[j] = r;
      if (al > pico) pico = al; if (ar > pico) pico = ar;
      if (kf) f = Math.max(0, f - kf);
    }
    this.g = g1; this.fade = f;
    /* Sin voces, sin nada en la cola y un segundo sin oírse, a dormir. */
    if (vivas === 0 && !this.q.length && !this.corte) {
      if (pico < 1e-7) { if (++this.quieto > sampleRate / N) { this.duerme = true; bL.fill(0); bR.fill(0); } }
      else this.quieto = 0;
    } else this.quieto = 0;
    this.e += N; this.pos = 0;
  }
  /* Una nota: su envolvente y sus cantores, sumados en bL/bR. */
  voz(v, n) {
    const p = this.p, SR = sampleRate, eB = this.eB;
    /* LA ENVOLVENTE (ataque lineal, caída y suelta exponenciales). */
    {
      const sus = Math.max(0, Math.min(1, (+p.sus || 0) / 100));
      const ka = 1 / (Math.max(0.001, +p.atk || 0) * SR);
      const kd = 1 - Math.exp(-4 / (Math.max(0.005, +p.dec || 0) * SR));
      const kr = 1 - Math.exp(-4 / ((v.robada ? 0.006 : Math.max(0.005, +p.rel || 0)) * SR));
      let e = v.env, fs = v.fase;
      for (let i = 0; i < n; i++) {
        if (v.gate) {
          if (fs === 0) { e += ka; if (e >= 1) { e = 1; fs = 1; } }
          else e += (sus - e) * kd;
        } else { e -= e * kr; }
        eB[i] = e;
      }
      v.env = e; v.fase = fs;
      if (!v.gate && e < 1e-4) { v.on = false; v.robada = false; return; }
    }
    mpeVozTramo(v, n);
    /* LA MATRIZ, por nota: sin ranuras, todo a cero y nada que calcular. */
    const hay = this.hayRutas, mm = d => hay ? this.modAt(d, v) : 0;
    /* EL TONO de la nota: portamento, octava, fino, inflexión del canal y MPE. */
    if (v.cur !== v.obj) {
      const pt = +p.por || 0;
      if (pt > 0) { v.cur += (v.obj - v.cur) * (1 - Math.exp(-n / (pt * SR / 4))); if (Math.abs(v.obj - v.cur) < 1e-4) v.cur = v.obj; }
      else v.cur = v.obj;
    }
    const nota = v.cur + 12 * (Math.round(+p.oct) || 0) + (+p.fino || 0) / 100 + this.cb * (+p.pb || 0) + (v.xbs || 0) * (p.mpr == null ? 48 : +p.mpr) + mm(CR_D_TONO) * 24;
    const tS = v.t / SR; v.t += n;
    /* LA VOCAL de la nota: VOCAL → VOCAL 2 con HABLA, y AZAR hacia la suya. */
    let pos = crPos(p.vw);
    const hab = +p.hab || 0;
    if (hab > 0) { const g = Math.min(1, tS / hab); const k = 1 - (1 - g) * (1 - g); pos += (crPos(p.vw2) - pos) * k; }
    const rnd = Math.max(0, Math.min(1, (+p.rnd || 0) / 100));
    pos += (v.rv - pos) * rnd + (v.xss || 0) * 2 + mm(CR_D_VOC) * 4;
    const T = CR_TIPOS[Math.max(0, Math.min(4, Math.round(+p.tip) || 0))], VF = CR_VF[T[0]];
    const boc = Math.max(0, Math.min(1, (+p.boc || 0) / 100 + mm(CR_D_BOC)));
    const seg = (+p.seg || 0) / 100;
    const rat = T[1] * Math.pow(2, ((+p.shf || 0) + mm(CR_D_SHF) * 12 + seg * (nota - 60)) / 12);
    const qq = Math.max(0, Math.min(100, (+p.q || 0) + mm(CR_D_Q) * 100));
    const bws = Math.pow(2, (50 - qq) / 50 * 1.3219);
    /* LA GARGANTA: zumbido (con la velocidad y la presión), aliento. */
    const pres = Math.max(this.ca, v.xps || 0);
    const vs = (+p.vel || 0) / 100;
    let buz = (+p.buz || 0) / 100 + (v.vel - 0.75) * 0.35 * vs + pres * 0.35 + mm(CR_D_BUZ);
    buz = buz < 0 ? 0 : buz > 1 ? 1 : buz;
    const oq = 0.9 - 0.55 * buz, ioq = 1 / oq;
    const kt = 1 - Math.exp(-6.283185307179586 * (700 + buz * buz * 11000) * (1 - 0.6 * boc) / SR);
    const kp = (0.6 + 3.4 * buz) * SR / 48000;
    const ali = Math.max(0, Math.min(1, (+p.ali || 0) / 100 + mm(CR_D_ALI)));
    const gv = 1 - 0.985 * ali * ali, gn = ali * 0.6;
    /* LA GANANCIA: velocidad, expresión, presión, 1,5 dB por octava y el coro. */
    const vg = (1 - vs) + vs * Math.pow(v.vel, 1.4);
    const mv = mm(CR_D_VOL), gm = mv ? Math.max(0, 1 + mv) : 1;
    const amp = gm * 0.088 * vg * this.cx * (1 + 0.3 * pres) * Math.pow(2, (60 - nota) / 12 * 0.25) / Math.sqrt(v.nc) * (1 + 0.6 * boc);
    /* EL VIBRATO, con su retardo y su entrada, y la rueda encima. */
    const vbd = Math.max(0, +p.vbd || 0);
    const vEnt = tS < vbd ? 0 : Math.min(1, (tS - vbd) / (0.25 + vbd * 0.6));
    const vbp = (Math.max(0, (+p.vbp || 0) + mm(CR_D_VBP) * 100) * vEnt + this.cm * 60) / 100;
    const mr = mm(CR_D_VBR);
    const wv = 6.283185307179586 * Math.max(0, +p.vbr || 0) * (mr ? Math.pow(4, mr) : 1) * n / SR;
    const hum = Math.max(0, Math.min(1, (+p.hum || 0) / 100 + mm(CR_D_HUM)));
    const md = mm(CR_D_DSF), kds = md ? Math.max(0, 1 + md) : 1;
    const ks = 1 - Math.exp(-n / (0.02 * SR));
    const bL = this.bL, bR = this.bR, Y = v.y, K = this.K;
    for (let c = 0; c < v.nc; c++) {
      /* la deriva (HUMANO): un paseo al azar del tono y del nivel */
      v.jit[c] = v.jit[c] * 0.985 + (this.azar() - 0.5) * hum * 1.6;
      v.sh[c] = v.sh[c] * 0.97 + (this.azar() - 0.5) * hum * 0.03;
      v.vph[c] += wv * v.vrt[c]; if (v.vph[c] > 6.283185307179586) v.vph[c] -= 6.283185307179586;
      const semi = nota + (v.det[c] * kds + v.jit[c]) / 100 + vbp * Math.sin(v.vph[c]);
      const f0 = 440 * Math.pow(2, (semi - 69) / 12), inc = f0 / SR;
      /* la vocal de este cantor, alisada (la primera vez, ya en su sitio) */
      let tp = pos + v.vo[c]; tp = tp < 0 ? 0 : tp > 4 ? 4 : tp;
      const ps = v.ps[c] < 0 ? tp : v.ps[c] + (tp - v.ps[c]) * ks;
      v.ps[c] = ps;
      let iv = Math.floor(ps); if (iv > 3) iv = 3; const fr = ps - iv;
      const a0 = VF[iv], a1 = VF[iv + 1], b0 = CR_VB[iv], b1 = CR_VB[iv + 1];
      /* los cinco resonadores (coeficientes en `K`, tres por formante) */
      {
        let f1 = (a0[0] + (a1[0] - a0[0]) * fr) * rat, w1 = (b0[0] + (b1[0] - b0[0]) * fr) * rat * bws;
        let f2 = (a0[1] + (a1[1] - a0[1]) * fr) * rat, w2 = (b0[1] + (b1[1] - b0[1]) * fr) * rat * bws;
        let f3 = (a0[2] + (a1[2] - a0[2]) * fr) * rat, w3 = (b0[2] + (b1[2] - b0[2]) * fr) * rat * bws;
        if (boc > 0) {
          f1 += (CR_NAS[0][0] * T[1] - f1) * boc; w1 += (CR_NAS[0][1] - w1) * boc;
          f2 += (CR_NAS[1][0] * T[1] - f2) * boc; w2 += (CR_NAS[1][1] - w2) * boc;
          f3 += (CR_NAS[2][0] * T[1] - f3) * boc; w3 += (CR_NAS[2][1] - w3) * boc;
        }
        const f1m = f0 * 1.06;
        if (f1 < f1m) { w1 *= f1m / f1; f1 = f1m; }
        crCoef(K, 0, f1, w1, SR); crCoef(K, 3, f2, w2, SR); crCoef(K, 6, f3, w3, SR);
        crCoef(K, 9, T[2] * rat / T[1], 250 * rat * bws, SR); crCoef(K, 12, T[3] * rat / T[1], 300 * rat * bws, SR);
      }
      const A1 = K[0], B1 = K[1], C1 = K[2], A2 = K[3], B2 = K[4], C2 = K[5], A3 = K[6], B3 = K[7], C3 = K[8],
        A4 = K[9], B4 = K[10], C4 = K[11], A5 = K[12], B5 = K[13], C5 = K[14];
      const o = c * 10;
      let y1 = Y[o], y2 = Y[o + 1], y3 = Y[o + 2], y4 = Y[o + 3], y5 = Y[o + 4], y6 = Y[o + 5], y7 = Y[o + 6], y8 = Y[o + 7], y9 = Y[o + 8], y10 = Y[o + 9];
      let ph = v.ph[c], lp = v.lp[c], pv = v.pv[c], nz = v.nz[c], d = v.del[c];
      const ga = amp * (1 + v.sh[c]), gL = v.gl[c] * ga, gR = v.gr[c] * ga;
      for (let i = 0; i < n; i++) {
        if (d > 0) { d--; continue; }
        ph += inc; if (ph >= 1) ph -= 1;
        let s = 0;
        if (ph < oq) { const u = ph * ioq; s = 2 * u - 3 * u * u; }
        /* el cierre (de −1 a 0), con su polyBLEP */
        const tc = ph - oq;
        if (tc >= 0 && tc < inc) { const x = tc / inc; s += 0.5 * (2 * x - x * x - 1); }
        else if (tc < 0 && tc > -inc) { const x = tc / inc; s += 0.5 * (x * x + 2 * x + 1); }
        lp += (s - lp) * kt;
        let x = lp * gv;
        if (gn) { nz ^= nz << 13; nz ^= nz >>> 17; nz ^= nz << 5; const w = nz * 4.656612873077393e-10 * gn; x += ph < oq ? w : w * 0.5; }
        let a = A1 * x + B1 * y1 + C1 * y2; y2 = y1; y1 = a;
        a = A2 * a + B2 * y3 + C2 * y4; y4 = y3; y3 = a;
        a = A3 * a + B3 * y5 + C3 * y6; y6 = y5; y5 = a;
        a = A4 * a + B4 * y7 + C4 * y8; y8 = y7; y7 = a;
        a = A5 * a + B5 * y9 + C5 * y10; y10 = y9; y9 = a;
        const out = (a + kp * (a - pv)) * eB[i];
        pv = a;
        bL[i] += out * gL; bR[i] += out * gR;
      }
      Y[o] = y1; Y[o + 1] = y2; Y[o + 2] = y3; Y[o + 3] = y4; Y[o + 4] = y5; Y[o + 5] = y6; Y[o + 6] = y7; Y[o + 7] = y8; Y[o + 8] = y9; Y[o + 9] = y10;
      v.ph[c] = ph; v.lp[c] = lp; v.pv[c] = pv; v.nz[c] = nz; v.del[c] = d;
    }
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0], k = L.length, N = this.N;
    /* Lee el tiempo en cada bloque a propósito: así el sueño de huella (el de
       todos) no lo duerme nunca —no vería que `e` lleva la cuenta de las
       notas— y sólo duerme con su regla (`_mac/motor/dormir.js`). */
    const cf = currentFrame;
    if (this.f0 < 0) this.f0 = cf;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const n = Math.min(k - j, N - this.pos), p = this.pos, bL = this.bL, bR = this.bR;
      if (this.duerme) { for (let q = 0; q < n; q++) { L[j + q] = 0; R[j + q] = 0; } }
      else for (let q = 0; q < n; q++) { L[j + q] = bL[p + q]; R[j + q] = bR[p + q]; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('choirucca-proc', ChorailProcessor);
/* El binario de `_fuentes/obi-wasm/obi.wasm`, en base64 sin relleno. */
