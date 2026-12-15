/* ============================ TRASHPLER ============================ */
/* ============================================================================
   TRASHPLER —antes Simply— · el sampler de la casa
   Por dentro sigue siendo `simply-proc` y `sampler`: son nombres de código y
   datos de proyecto. El nombre lo eligió Lord Labsubs el mismo día.
   Nació como un reproductor de una muestra con nodos de Web Audio —raíz,
   ataque, liberación, un corte y el volumen— y el 24-sep-2026 Lord Labsubs lo
   encontró «demasiado simple». Eligió todo lo que se le propuso, y es esto:

   TRES MODOS DE LEER LA MUESTRA
     · CLÁSICO — la muestra transportada por la nota respecto a la Raíz, entre
       el Inicio y el Fin, UNA VEZ, en BUCLE o en VAIVÉN. El bucle va del punto
       de Bucle al Fin y tiene FUNDIDO: los últimos instantes del bucle se
       mezclan en potencia constante con lo que había justo antes del punto de
       Bucle, que es lo que suena después del salto, así que no chasquea.
     · TROZOS — la muestra partida por golpes o en una rejilla, un trozo por
       tecla desde la Raíz. Los puntos de corte NO se calculan aquí: los
       calcula `smpTrozos` en el hilo principal —el panel los dibuja— y llegan
       por `{t:'trozos'}`.
     · TEXTURA — granular: un cabezal recorre la muestra a su propia velocidad
       —o se queda quieto— y cada voz dispara granos alrededor de él. La
       altura la da la nota y no la velocidad del cabezal.

   Todo lo demás es por voz y vale en los tres: REVERSO, envolventes ADSR de
   volumen y de filtro, los cinco filtros de la casa por `filAnalog` —con el
   LIMPIO de dos polos de Modulor—, la ÉPOCA y la modulación de Raids.

   LA POSICIÓN. Una voz lleva `u`, la posición LÓGICA en muestras desde el
   principio de su tramo, y la física sale de `S + u` o de `E − u` según vaya
   al derecho o del revés. Así el reverso, el bucle y el vaivén son UNA sola
   cuenta: el bucle siempre está al final del recorrido lógico.

   LA ÉPOCA —los samplers de los ochenta— es por voz y va ANTES del filtro:
   la muestra se lee con la interpolación del aparato —la más cercana en los
   de ocho bits y en la SP-1200, que transportaban saltándose muestras; lineal
   en la S950; cúbica sin época—, se retiene a la frecuencia de muestreo del
   aparato y se cuantiza a sus bits. La S950 lleva además su filtro
   antialias delante de la retención; las otras dos no, y de ahí su grano.
   ========================================================================== */
const SMP_VOCES = 8, SMP_CTRL = 16, SMP_GRANOS = 24;
/* La interpolación y el antialias de cada época: 0 cúbica, 1 lineal, 2 la más
   cercana. Los bits y los kHz NO van aquí: son mandos, y el conmutador de la
   interfaz los pone al elegir la época. */
const SMP_EPO_INTERP = [0, 2, 2, 1], SMP_EPO_AA = [0, 0, 0, 1];
const SMP_DIVS = [4, 8, 16, 32];
/* Los de fábrica viven aquí Y en INSTS.sampler; `probar_simply` los compara. */
const SMP_DEF = {
  modo: 0, rev: 0, root: 60, ini: 0, fin: 100,
  lazo: 0, lb: 50, xf: 10,
  tModo: 0, tSens: 50, tDiv: 1, tRep: 0,
  gVel: 25, gTam: 80, gDen: 20, gDis: 10, gDes: 0, gEst: 50,
  oct: 0, fino: 0, gl: 0.05, mono: 0,
  fMod: 0, ft: 0, cut: 20000, res: 0, fEnv: 0, fKey: 0, fVel: 0, fDrv: 0,
  a: 0.002, d: 0.3, s: 100, r: 0.08,
  fa: 0.002, fd: 0.3, fs: 0, fr: 0.3,
  vVol: 80, vIni: 0,
  epo: 0, bits: 12, khz: 26.04, sat: 0,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1,
  vol: -6
};
for (let k = 1; k <= RV_RANURAS; k++) {
  SMP_DEF['m' + k + 's'] = k <= 3 ? k - 1 : 0; SMP_DEF['m' + k + 'd'] = 0; SMP_DEF['m' + k + 'a'] = 0; SMP_DEF['m' + k + 'x'] = 3;
}
/* Orígenes: 0-2 los LFOs, 3 la envolvente de filtro, 4 la velocidad, 5 la nota
   y 6 un ALEATORIO que se sortea en cada nota, de 0 a 1 —unipolar, para que
   al Inicio sólo mueva hacia delante—, y se queda quieto mientras suena. Destinos: casan con `SMP_DST` de la interfaz; son datos del
   proyecto, los nuevos al final. */
const SMP_D_TONO = 1, SMP_D_INI = 2, SMP_D_CUT = 3, SMP_D_RES = 4, SMP_D_VOL = 5, SMP_D_PAN = 6;
const SMP_D_GTAM = 7, SMP_D_GDEN = 8, SMP_D_BITS = 9, SMP_D_KHZ = 10;
const SMP_D_L1R = 11, SMP_D_L2R = 12, SMP_D_L3R = 13;

/* Dos secciones de dos polos en cascada, Q de Butterworth de cuarto orden
   (0,5412 y 1,3066). `z` son los cuatro estados. */
function smpAA(z, x, g) {
  let k = 1 / 0.5412, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
  let v3 = x - z[1], v1 = a1 * z[0] + a2 * v3, v2 = z[1] + a2 * z[0] + a3 * v3;
  z[0] = 2 * v1 - z[0]; z[1] = 2 * v2 - z[1];
  k = 1 / 1.3066; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
  v3 = v2 - z[3]; v1 = a1 * z[2] + a2 * v3; const y = z[3] + a2 * z[2] + a3 * v3;
  z[2] = 2 * v1 - z[2]; z[3] = 2 * y - z[3];
  return y;
}
class SmpVoz {
  constructor() {
    this.on = false; this.gate = false; this.id = null; this.edad = 0;
    this.nota = 60; this.vel = 0; this.rnd = 0; mpeVozCero(this);
    this.S = 0; this.E = 0; this.rev = false; this.u = 0; this.dir = 1;
    this.suelta = false;                      // TROZOS en UNA VEZ: la nota no la para
    this.ae = 0; this.aSt = 0; this.fe = 0; this.fSt = 0;
    this.semi = 0; this.semiT = 0; this.semiPaso = 0; this.semiN = 0;
    this.icL = new Float64Array(6); this.icR = new Float64Array(6);
    this.co = { g: -1, G: 0, H: 1, G2: 0, G4: 0, d1: 1, d2: 1, d3: 1, d4: 1, c1: 0, c2: 0, c3: 0, sens: 0 };
    this.fcPrev = -1; this.fmPrev = -1;
    this.shPh = 1; this.shL = 0; this.shR = 0;
    this.aaL = new Float64Array(4); this.aaR = new Float64Array(4);
    // granos
    this.h = 0; this.tGr = 0;
    this.gOn = new Uint8Array(SMP_GRANOS); this.gPos = new Float64Array(SMP_GRANOS);
    this.gInc = new Float64Array(SMP_GRANOS); this.gEdad = new Float64Array(SMP_GRANOS);
    this.gLen = new Float64Array(SMP_GRANOS); this.gL = new Float64Array(SMP_GRANOS); this.gR = new Float64Array(SMP_GRANOS);
  }
  limpiar() {
    this.icL.fill(0); this.icR.fill(0); this.aaL.fill(0); this.aaR.fill(0);
    this.shPh = 1; this.shL = 0; this.shR = 0; this.fcPrev = -1; this.gOn.fill(0);
  }
}

class SimplyProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, SMP_DEF);
    this.p.bpm = 120;
    this.L = null; this.R = null; this.len = 0; this.srB = sampleRate;
    this.tz = new Float64Array(0); this.tzFin = 0;
    this.v = []; for (let i = 0; i < SMP_VOCES; i++) this.v.push(new SmpVoz());
    this.q = []; this.n = 0; this.ultSemi = null;
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.l1 = 0; this.l2 = 0; this.l3 = 0;
    this.rutas = []; this.hayRutas = false; this.mLfo = false;
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.estN = 0; this.estVivo = false;
    this.compilarMatriz();
    this.desl = new Desliza(['cut'], ['res']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v;
        const k = m.k;
        if (k.length === 3 && k.charCodeAt(0) === 109 && k.charCodeAt(1) >= 49
            && k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
      }
      else if (m.t === 'muestra') {
        /* La muestra llega entera. Una voz que estuviera sonando la de antes se
           calla: sus posiciones no significan nada en la nueva. */
        this.L = m.L || null; this.R = m.R || m.L || null;
        this.len = this.L ? this.L.length : 0; this.srB = m.sr || sampleRate;
        for (const v of this.v) { v.on = false; v.id = null; }
      }
      else if (m.t === 'trozos') { this.tz = m.v || new Float64Array(0); this.tzFin = m.fin || this.len; }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.q.push(m);
      else if (m.t === 'panic') { this.kill = this.killN; this.q.length = 0; }
    };
  }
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
    this.mLfo = r[SMP_D_L1R] !== undefined || r[SMP_D_L2R] !== undefined || r[SMP_D_L3R] !== undefined;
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
        : s === 10 ? this.__susS || 0 : !v ? 0 : s === 3 ? v.fe : s === 4 ? v.vel * 2 - 1 : s === 5 ? (v.nota - 60) / 24
        : s === 6 ? v.rnd : mpeFuente(this, v, s - 7);
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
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
      const q1 = this.modAt(SMP_D_L1R, null), q2 = this.modAt(SMP_D_L2R, null), q3 = this.modAt(SMP_D_L3R, null);
      if (q1) r1 *= Math.pow(4, q1);
      if (q2) r2 *= Math.pow(4, q2);
      if (q3) r3 *= Math.pow(4, q3);
    }
    const dt = m / sampleRate;
    this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.c1 += Math.floor(this.lp1); this.lp1 -= Math.floor(this.lp1); this.sh1 = Math.random() * 2 - 1; }
    this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.c2 += Math.floor(this.lp2); this.lp2 -= Math.floor(this.lp2); this.sh2 = Math.random() * 2 - 1; }
    this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.c3 += Math.floor(this.lp3); this.lp3 -= Math.floor(this.lp3); this.sh3 = Math.random() * 2 - 1; }
  }
  /* El tramo de la muestra en muestras: [S, E), nunca más corto de 16. */
  tramo() {
    const len = this.len, p = this.p;
    let a = Math.max(0, Math.min(1, p.ini / 100)), b = Math.max(0, Math.min(1, p.fin / 100));
    if (b < a) { const t = a; a = b; b = t; }
    let S = Math.floor(a * len), E = Math.floor(b * len);
    if (E - S < 16) E = Math.min(len, S + 16);
    if (E - S < 16) S = Math.max(0, E - 16);
    return [S, E];
  }
  evento(e) {
    const p = this.p;
    if (e.t === 'x') { mpeVozX(this.v, e); return; }
    if (e.t === 'off') {
      for (const v of this.v) {
        if (!v.on || v.id !== e.id) continue;
        if (v.suelta) v.id = null;             // TROZOS en UNA VEZ: sigue hasta el final del trozo
        else v.gate = false;
      }
      return;
    }
    if (!this.len) return;
    const modo = Math.round(p.modo), mono = p.mono > 0.5;
    let S, E;
    if (modo === 1) {
      /* TROZOS: la tecla elige el trozo; fuera de la lista no suena nada. */
      const k = e.p - Math.round(p.root);
      if (k < 0 || k >= this.tz.length) return;
      S = Math.floor(this.tz[k]); E = Math.floor(k + 1 < this.tz.length ? this.tz[k + 1] : (this.tzFin || this.len));
      if (E - S < 16) E = Math.min(this.len, S + 16);
    } else [S, E] = this.tramo();
    let v;
    const semiNota = modo === 1 ? 0 : e.p - p.root;
    if (mono) {
      v = this.v[0];
      for (let i = 1; i < this.v.length; i++) this.v[i].on = false;
      /* LEGATO: con la voz todavía pulsada, la nota nueva desliza desde la de
         antes y la muestra sigue donde iba. Suelta, empieza de nuevo. */
      if (v.on && v.gate && modo !== 1) {
        v.id = e.id; v.nota = e.p; v.vel = e.v / 127;
        this.deslizar(v, semiNota);
        return;
      }
    } else {
      v = this.v.find(x => !x.on);
      if (modo === 1) {                        // el mismo trozo otra vez: se roba a sí mismo
        const mismo = this.v.find(x => x.on && x.nota === e.p);
        if (mismo) v = mismo;
      }
      if (!v) v = this.v.reduce((a, b) => a.edad < b.edad ? a : b);
    }
    const libre = !v.on;
    v.on = true; v.gate = true; v.id = e.id; v.edad = ++this.n;
    v.nota = e.p; v.vel = e.v / 127; v.rnd = Math.random(); mpeVozCero(v);
    v.S = S; v.E = E; v.rev = p.rev > 0.5; v.dir = 1;
    v.suelta = modo === 1 && Math.round(p.tRep) === 0;
    const Lr = E - S;
    /* Dónde empieza: el Inicio del tramo, más lo que diga la velocidad —una
       nota floja empieza más tarde, pasado el golpe— y la matriz. */
    let u0 = (p.vIni / 100) * (1 - v.vel) * Lr * 0.5;
    if (this.hayRutas) u0 += this.modAt(SMP_D_INI, v) * Lr;
    v.u = Math.max(0, Math.min(Lr - 1, u0));
    v.h = v.u; v.tGr = 0;
    if (mono && this.ultSemi !== null && p.gl > 0) { v.semi = this.ultSemi; this.deslizar(v, semiNota); }
    else { v.semi = semiNota; v.semiT = semiNota; v.semiN = 0; }
    this.ultSemi = semiNota;
    v.aSt = 0; v.fSt = 0;
    if (libre) { v.ae = 0; v.fe = 0; v.limpiar(); }
  }
  deslizar(v, semiNota) {
    const n = Math.max(1, Math.round(Math.max(0, this.p.gl) * sampleRate));
    v.semiT = semiNota; v.semiN = n; v.semiPaso = (semiNota - v.semi) / n;
    this.ultSemi = semiNota;
  }
  /* Una muestra de un canal en la posición física x, con la interpolación que
     toque. Fuera de la muestra, silencio. */
  leer(A, x, modo) {
    const len = this.len;
    if (x < 0 || x > len - 1) return 0;
    const i = x | 0, f = x - i;
    if (modo === 2) return A[i];
    const a1 = A[i], a2 = i + 1 < len ? A[i + 1] : a1;
    if (modo === 1) return a1 + (a2 - a1) * f;
    const a0 = i > 0 ? A[i - 1] : a1, a3 = i + 2 < len ? A[i + 2] : a2;
    const c1 = 0.5 * (a2 - a0), c2 = a0 - 2.5 * a1 + 2 * a2 - 0.5 * a3, c3 = 0.5 * (a3 - a0) + 1.5 * (a1 - a2);
    return ((c3 * f + c2) * f + c1) * f + a1;
  }
  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    const p = this.p;
    if (ini !== false) this.desl.paso(this.p, cn || n);   // (6t) por celda: ver procCeldas
    for (let c = 0; c < out.length; c++) out[c].fill(0);
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0, vivas = false;
    for (const v of this.v) if (v.on) { vivas = true; break; }
    /* (6t) LA CELDA ENTERA O NADA. Sin voces ni notas el tramo se salta, y con
       él lo que avanza por tramos (los LFO): con bloques de 128 eso se decidía
       por celda. Ahora también con otros: al empezarla, con las notas que caen
       en toda ella (`cViva`); lo que queda de la celda hace lo mismo. */
    if (ini !== false) { let nq = false; for (let i = 0; i < this.q.length; i++) if (this.q[i].f < f0 + (cn || n)) { nq = true; break; } this.cViva = vivas || pend.length > 0 || !!this.kill || nq; }
    if (!vivas && !pend.length && !this.kill && !this.cViva) {
      if (this.estVivo) { this.estVivo = false; this.port.postMessage({ t: 'est', pos: [] }); }
      return true;
    }
    const OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    const sr = sampleRate, dt = 1 / sr;
    const modo = Math.round(p.modo), lazo = Math.round(p.lazo);
    const rB = this.srB / sr;
    const oct = p.oct * 12 + p.fino / 100;
    const epo = Math.max(0, Math.min(3, Math.round(p.epo) || 0));
    const interp = SMP_EPO_INTERP[epo], aa = SMP_EPO_AA[epo];
    const fMod = Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(p.fMod) || 0));
    const ft = Math.min(Math.round(p.ft) || 0, Math.min(3, FIL_MOD_NT[fMod]) - 1);
    /* El EMPUJE, como en FourMS y en Modulor: de 1 a 12 es lo que entra en el
       `tanh` del modelo. A 0 es el 1 de siempre. El LIMPIO no lo usa. */
    const fDrv = 1 + Math.max(0, Math.min(1, p.fDrv / 100)) * 11;
    const hay = this.hayRutas;
    /* El filtro se SALTA si no puede hacer nada: LIMPIO, paso bajo, abierto del
       todo, sin resonancia y sin nada que lo mueva. Es lo que deja a un
       proyecto viejo sonando exactamente como sonaba. */
    const sinFiltro = fMod === 0 && ft === 0 && p.cut >= 20000 && !(p.res > 0) && !p.fEnv && !p.fVel && !p.fKey
      && !(hay && (this.rutas[SMP_D_CUT] || this.rutas[SMP_D_RES]));
    const res01 = Math.max(0, Math.min(1, p.res / 100));
    // envolventes: ataque lineal, caída y liberación exponenciales
    const aInc = dt / Math.max(0.0005, p.a), faInc = dt / Math.max(0.0005, p.fa);
    const dCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.d)), rCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.r));
    const fdCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fd)), frCo = Math.exp(-dt * 6.9 / Math.max(0.001, p.fr));
    const sus = Math.max(0, Math.min(1, p.s / 100)), fsus = Math.max(0, Math.min(1, p.fs / 100));
    const vVol = Math.max(0, Math.min(1, p.vVol / 100));
    const gOut = Math.pow(10, p.vol / 20);
    const L = this.L, R = this.R;
    const lb = Math.max(0.001, Math.min(1, p.lb / 100)), xf = Math.max(0, Math.min(0.5, p.xf / 100));
    /* La Saturación es de la ÉPOCA y va con ella, por voz y ANTES del
       filtro: la señal es muestra → época → filtro, y lo que ensucia la
       saturación lo puede limar el filtro, como en un sampler de verdad. Sube
       un poco el nivel —hasta 6 dB con poca señal—: es un empuje, no un
       limitador. */
    const sat = Math.max(0, Math.min(1, p.sat / 100));
    const gS = 1 + 3 * sat, nS = 1 / Math.sqrt(gS);

    for (let i0 = 0; i0 < n; i0 += SMP_CTRL) {
      const m = Math.min(SMP_CTRL, n - i0);
      while (qi < pend.length && pend[qi].f <= f0 + i0 + m - 1) this.evento(pend[qi++]);
      this.lfos(m);
      for (const v of this.v) {
        if (!v.on || !L) continue;
        // --- lo que la matriz mueve en esta voz, una vez por tramo ---
        let semiM = 0, cutM = 0, resM = 0, gM = 1, pan = 0, tamM = 1, denM = 1, bitsM = 0, khzM = 1, iniM = 0;
        if (hay) {
          semiM = this.modAt(SMP_D_TONO, v) * 24;
          cutM = this.modAt(SMP_D_CUT, v) * 6;
          resM = this.modAt(SMP_D_RES, v);
          const mg = this.modAt(SMP_D_VOL, v); if (mg) gM = Math.max(0, Math.min(2, 1 + mg));
          pan = Math.max(-1, Math.min(1, this.modAt(SMP_D_PAN, v)));
          const mt = this.modAt(SMP_D_GTAM, v); if (mt) tamM = Math.pow(4, mt);
          const md = this.modAt(SMP_D_GDEN, v); if (md) denM = Math.pow(4, md);
          bitsM = this.modAt(SMP_D_BITS, v) * 8;
          const mk = this.modAt(SMP_D_KHZ, v); if (mk) khzM = Math.pow(4, mk);
          if (modo === 2) iniM = this.modAt(SMP_D_INI, v);
        }
        const S = v.S, E = v.E, Lr = E - S, rev = v.rev;
        // --- el filtro: coeficientes por tramo ---
        let res = 0, usarFiltro = !sinFiltro;
        if (usarFiltro) {
          const expo = (p.fEnv / 100) * v.fe * 5 + (p.fKey / 100) * (v.nota - 60) / 12
            + (p.fVel / 100) * (v.vel - 1) * 4 + cutM;
          const fc = Math.max(20, Math.min(sr * 0.45, p.cut * Math.pow(2, expo)));
          if (fc !== v.fcPrev || fMod !== v.fmPrev) {
            v.fcPrev = fc; v.fmPrev = fMod;
            filCoefs(v.co, Math.tan(Math.PI * fc / sr), fMod);
          }
          res = Math.max(0, Math.min(1, res01 + resM));
        }
        // --- la época: bits y retención ---
        let q = 0, shInc = 0, aaG = 0;
        if (epo) {
          const bits = Math.max(2, Math.min(16, p.bits + bitsM));
          q = Math.pow(2, bits - 1);
          const khz = Math.max(1, Math.min(sr / 1000, p.khz * khzM));
          shInc = khz * 1000 / sr;
          if (aa) aaG = Math.tan(Math.PI * Math.min(0.45 * khz * 1000, 0.45 * sr) / sr);
        }
        // --- la altura: la nota, el tono, la octava y lo que deslice ---
        const inc0 = rB;
        // --- el nivel: la velocidad y el volumen de la matriz ---
        const gV = (1 - vVol + vVol * v.vel) * gM;
        const panL = pan > 0 ? 1 - pan : 1, panR = pan < 0 ? 1 + pan : 1;

        /* TEXTURA: los granos de este tramo */
        let tam = 0, den = 0, nGr = 1, gDes = 0, gEst = 0, gDis = 0, hInc = 0;
        if (modo === 2) {
          tam = Math.max(0.005, Math.min(1, (p.gTam / 1000) * tamM)) * sr;
          den = Math.max(0.5, Math.min(200, p.gDen * denM));
          /* Granos de Hann a destiempo se suman en POTENCIA: con k solapados la
             potencia es k · 0,375 la de la muestra, y eso es lo que se divide. */
          nGr = 1 / Math.sqrt(Math.max(1, den * tam / sr * 0.375));
          gDes = p.gDes / 1200; gEst = Math.max(0, Math.min(1, p.gEst / 100)); gDis = Math.max(0, Math.min(1, p.gDis / 100));
          hInc = (p.gVel / 100) * rB;
        }

        for (let j = 0; j < m; j++) {
          // envolventes
          if (v.gate) {
            if (v.aSt === 0) { v.ae += aInc; if (v.ae >= 1) { v.ae = 1; v.aSt = 1; } }
            else v.ae = sus + (v.ae - sus) * dCo;
            if (v.fSt === 0) { v.fe += faInc; if (v.fe >= 1) { v.fe = 1; v.fSt = 1; } }
            else v.fe = fsus + (v.fe - fsus) * fdCo;
          } else { v.ae *= rCo; v.fe *= frCo; }
          if (v.semiN > 0) { v.semi += v.semiPaso; if (--v.semiN === 0) v.semi = v.semiT; }
          mpeVozPaso(v);
          const semi = v.semi + oct + semiM + (v.xbs ? v.xbs * mpeRangoW(p) * 12 : 0);
          const inc = inc0 * (semi ? Math.pow(2, semi / 12) : 1);
          let xL = 0, xR = 0, vivo = true;

          if (modo === 2) {
            // --- TEXTURA ---
            v.tGr -= 1;
            if (v.tGr <= 0) {
              v.tGr += sr / den * (0.75 + Math.random() * 0.5);
              let g = -1;
              for (let k = 0; k < SMP_GRANOS; k++) if (!v.gOn[k]) { g = k; break; }
              if (g >= 0) {
                const c = v.h + iniM * Lr + (Math.random() * 2 - 1) * gDis * 0.5 * Lr;
                v.gOn[g] = 1; v.gPos[g] = ((c % Lr) + Lr) % Lr; v.gEdad[g] = 0; v.gLen[g] = tam;
                v.gInc[g] = inc * (gDes ? Math.pow(2, (Math.random() * 2 - 1) * gDes) : 1);
                const pp = (Math.random() * 2 - 1) * gEst;
                v.gL[g] = Math.cos((pp + 1) * Math.PI / 4) * Math.SQRT2; v.gR[g] = Math.sin((pp + 1) * Math.PI / 4) * Math.SQRT2;
              }
            }
            for (let k = 0; k < SMP_GRANOS; k++) {
              if (!v.gOn[k]) continue;
              const ph = v.gEdad[k] / v.gLen[k];
              if (ph >= 1) { v.gOn[k] = 0; continue; }
              const w = 0.5 - 0.5 * Math.cos(6.283185307179586 * ph);
              let pu = v.gPos[k];
              const x = rev ? E - 1 - pu : S + pu;
              xL += this.leer(L, x, interp) * w * v.gL[k];
              xR += this.leer(R, x, interp) * w * v.gR[k];
              pu += v.gInc[k]; if (pu >= Lr) pu -= Lr;
              v.gPos[k] = pu; v.gEdad[k] += 1;
            }
            xL *= nGr; xR *= nGr;
            v.h += hInc; if (v.h >= Lr) v.h -= Lr; else if (v.h < 0) v.h += Lr;
          } else {
            // --- CLÁSICO y TROZOS ---
            const u = v.u;
            const x = rev ? E - 1 - u : S + u;
            xL = this.leer(L, x, interp); xR = R === L ? xL : this.leer(R, x, interp);
            const bucle = modo === 0 && lazo > 0;
            const LS = Lr * (1 - lb), lLen = Lr - LS;
            if (modo === 0 && lazo === 1 && xf > 0) {
              /* El fundido del bucle: lo último del bucle se mezcla con lo que
                 había antes del punto de Bucle, que es lo que va a sonar
                 después del salto. En potencia constante. */
              const xfL = Math.min(xf * lLen, LS);
              if (xfL > 1 && u > Lr - xfL) {
                const w = (u - (Lr - xfL)) / xfL, a = Math.cos(w * 1.5707963267948966), b = Math.sin(w * 1.5707963267948966);
                const u2 = u - lLen, x2 = rev ? E - 1 - u2 : S + u2;
                xL = xL * a + this.leer(L, x2, interp) * b;
                xR = xR * a + (R === L ? this.leer(L, x2, interp) : this.leer(R, x2, interp)) * b;
              }
            }
            let un = u + inc * v.dir;
            if (un >= Lr - 1) {
              if (bucle && lazo === 1) un -= lLen;
              else if (bucle && lazo === 2) { un = 2 * (Lr - 1) - un; v.dir = -1; }
              else vivo = false;
            } else if (v.dir < 0 && un <= LS) { un = 2 * LS - un; v.dir = 1; }
            v.u = un;
          }
          // la época, antes del filtro
          if (epo) {
            if (aa) {
              /* El antialias: cuatro polos —dos secciones de Butterworth—
                 al 45 % de la frecuencia de muestreo de la época. */
              xL = smpAA(v.aaL, xL, aaG); xR = smpAA(v.aaR, xR, aaG);
            }
            v.shPh += shInc;
            if (v.shPh >= 1) {
              v.shPh -= Math.floor(v.shPh);
              v.shL = Math.round(xL * q) / q; v.shR = Math.round(xR * q) / q;
            }
            xL = v.shL; xR = v.shR;
          }
          if (sat > 0) { xL = Math.tanh(xL * gS) * nS; xR = Math.tanh(xR * gS) * nS; }
          // el filtro
          if (usarFiltro) {
            if (fMod === 0) {
              const g = v.co.g, kk = Math.max(0.07, 1.4142 - res * 1.35);
              const a1 = 1 / (1 + g * (g + kk)), a2 = g * a1, a3 = g * a2;
              let ic = v.icL, v3 = xL - ic[1], v1 = a1 * ic[0] + a2 * v3, v2 = ic[1] + a2 * ic[0] + a3 * v3;
              ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
              xL = ft === 0 ? v2 : ft === 1 ? v1 : xL - kk * v1 - v2;
              ic = v.icR; v3 = xR - ic[1]; v1 = a1 * ic[0] + a2 * v3; v2 = ic[1] + a2 * ic[0] + a3 * v3;
              ic[0] = 2 * v1 - ic[0]; ic[1] = 2 * v2 - ic[1];
              xR = ft === 0 ? v2 : ft === 1 ? v1 : xR - kk * v1 - v2;
            } else {
              xL = filAnalog(v.icL, xL, v.co, res, ft, fDrv, fMod, true);
              xR = filAnalog(v.icR, xR, v.co, res, ft, fDrv, fMod, true);
            }
          }
          let g = v.ae * gV;
          /* Sin bucle, el final del tramo se funde en 4 ms: un trozo que acaba
             a media onda —que es lo normal— chasquearía. */
          if (modo !== 2 && !(modo === 0 && lazo > 0)) {
            const queda = (Lr - 1 - v.u) / inc;
            if (queda < this.killN) g *= Math.max(0, queda) / this.killN;
          }
          OL[i0 + j] += xL * g * panL;
          OR[i0 + j] += xR * g * panR;
          if (!vivo) { v.on = false; v.id = null; break; }
        }
        if (v.on && !v.gate && v.ae < 1e-4) { v.on = false; v.id = null; }
      }
    }
    // volumen y pánico
    for (let i = 0; i < n; i++) {
      let l = OL[i], r = OR === OL ? l : OR[i];
      l *= gOut; r *= gOut;
      if (this.kill > 0) {
        const k = this.kill / this.killN; l *= k; r *= k;
        if (--this.kill === 0) { for (const v of this.v) { v.on = false; v.id = null; v.ae = 0; } l = 0; r = 0; }
      }
      OL[i] = l; if (OR !== OL) OR[i] = r;
    }
    // dónde va cada voz, para el visor
    this.estN += n;
    if (this.estN >= 2048) {
      this.estN = 0;
      const pos = [];
      if (this.len) for (const v of this.v) if (v.on) {
        const u = modo === 2 ? v.h : v.u;
        pos.push((v.rev ? v.E - 1 - u : v.S + u) / this.len);
      }
      if (pos.length || this.estVivo) { this.port.postMessage({ t: 'est', pos }); this.estVivo = pos.length > 0; }
    }
    return true;
  }
}
registerProcessor('simply-proc', SimplyProcessor);

