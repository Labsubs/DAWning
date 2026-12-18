let SG_MODULO;
function sgInstancia() {
  if (SG_MODULO === undefined) {
    SG_MODULO = null;
    try { if (typeof WebAssembly !== 'undefined' && !globalThis.DAWNING_SG_JS) SG_MODULO = new WebAssembly.Module(b64urlBytes(SG_WASM_B64)); } catch (e) { SG_MODULO = null; }
  }
  if (!SG_MODULO) return null;
  try { return new WebAssembly.Instance(SG_MODULO, {}).exports; } catch (e) { return null; }
}
class SurgeonProcessor extends AudioWorkletProcessor {
  /* Forma de onda del LFO. Idéntica a la de Raids: seno, triángulo, diente,
     cuadrada y —forma 4— aleatorio retenido, que se sortea al dar la vuelta. */
  lfo(ph, shape) {
    const s = Math.round(shape);
    if (s === 0) return Math.sin(ph * 6.283185307179586);
    if (s === 1) return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
    if (s === 2) return 2 * ph - 1;
    if (s === 3) return ph < 0.5 ? 1 : -1;
    return 0;
  }
  /* Las cuatro ranuras se compilan a rutas[destino] = [origen, cantidad, …]
     cuando llega un cambio, no se recorren por muestra. Las ranuras con
     cantidad 0 se descartan: aportan 0 por definición. */
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_RAIDS), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
    /* Qué LFOs hace falta calcular: sólo los que alguna ranura usa como
       origen. Con una ranura enchufada al LFO 1, calcular además el 2 y el 3
       por muestra es un seno y medio tirado en cada una. */
    const usa = [false, false, false];
    for (let k = 1; k <= RV_RANURAS; k++) {
      if (!p['m' + k + 'a'] || !Math.round(p['m' + k + 'd'])) continue;
      const src = Math.round(p['m' + k + 's']);
      if (src === 0) usa[0] = true; else if (src === 1) usa[1] = true; else if (src === 6) usa[2] = true;
    }
    this.usaL = usa;
  }
  /* Suma de todas las rutas que apuntan a un destino. Mismos orígenes que en
     Raids y en el mismo orden, con el LFO 3 al final por la misma razón: los
     índices viajan en el proyecto. */
  /* `modAt` es un envoltorio pequeño, que V8 inserta en línea, y el cuerpo va en
     `modAtE`: los tres LFO entran y el valor sale por `this.mdA` en vez de cruzar
     la llamada como números sueltos, que V8 guardaba en el montón, varias veces
     por voz y por muestra (30-nov-2026). */
  modAt(dst, l1, l2, v, l3) {
    if (!this.hayRutas) return 0;
    const a = this.mdA || (this.mdA = new Float64Array(4));
    a[1] = l1; a[2] = l2; a[3] = l3; this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const l1 = this.mdA[1], l2 = this.mdA[2], l3 = this.mdA[3];
    if (!this.hayRutas) { this.mdA[0] = 0; return; }
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const src = rs[i];
      const val = src >= 100 ? this.lvs[src - 100] : src === 0 ? l1 : src === 1 ? l2 : src === 2 ? v.fe
        : src === 3 ? v.amp : src === 4 ? v.vel * 2 - 1 : src === 5 ? (v.note - 60) / 24
        : src === 6 ? l3 : +mpeFuente(this, v, src - 7);   // (8-dic) `+`: sin él, todo `val` iba al montón
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }

  constructor() {
    super();
    // fundido de apagado: 4 ms, lo justo para que no chasquee al parar
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.p = Object.assign({}, SG_DEF);
    this.wave = sgBuildWave(0);
    this.voices = []; for (let i = 0; i < 10; i++) this.voices.push(new SgVoice());
    /* (B3) El núcleo de las voces en el módulo (`w`, no enumerable: la huella
       de dormir no lo mira; lo que ve son vistas de su memoria). */
    Object.defineProperty(this, 'w', { value: this.wasmNuevo(), writable: true, enumerable: false });
    this.ultFreq = 0;    // tono de la última nota, punto de partida del glide
    this.opDst = new Int8Array(SG_OPS * 4); this.opCnt = new Int8Array(SG_OPS);
    this.algoPrev = null; this.salX = new Int8Array([0]); this.salY = new Int8Array([0]);
    this.xPlano = true; this.yPlano = true;
    this.gX = 1; this.gY = 1;
    this.modIn = new Float32Array(SG_OPS);   // reservados una vez, no por bloque
    this.lev = [0, 0, 0, 0];   // array normal, no Float32Array: mantiene la
                              // precisión de 64 bits que tenía el literal original
    this.queue = [];
    this.counter = 0;
    // fase de cada LFO y valor retenido del aleatorio (forma 4)
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0;
    this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    this.rutas = []; this.hayRutas = false;
    this.compilarMatriz();
    this.updFilter();
    this.desl = new Desliza(['fCut'], ['fRes']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = m.v;
        // reescribe la tabla que ya existe: cero asignaciones en el hilo de audio
        if (m.k === 'harm') sgBuildWave(m.v, this.wave);
        if (m.k === 'fCut' || m.k === 'fRes') this.updFilter();
        // m1s/m1d/m1a… : tres letras y empieza por «m»
        if (m.k.length === 3 && m.k.charCodeAt(0) === 109) this.compilarMatriz();
      } else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.queue.push(m);
      /* Ponía la amplitud a cero EN UNA MUESTRA. Medido sobre una nota grave
         sostenida: salto en el corte 19,7 veces el de la propia onda y +50,8 dB
         de energía de alta frecuencia — un clic de manual. Raids ya se apagaba
         con un fundido de 4 ms y por eso el problema no aparecía al medir por
         el máster con otros instrumentos. Ahora Surgeon hace lo mismo: se marca
         el fundido y lo aplica el bucle de audio. */
      else if (m.t === 'panic') { this.kill = this.killN; this.queue.length = 0; }
    };
  }

  /* La tabla de onda, la fase y la salida de cada operador y la historia de
     la bajada de cada voz pasan a la memoria del módulo, y los objetos se
     quedan con vistas; si algo no casa, null y nada cambia. */
  wasmNuevo() {
    const x = sgInstancia(); if (!x) return null;
    try {
      const e0 = this.voices[0].so.st;
      if (this.voices.length !== 10 || SG_OPS !== 4 || SG_OS !== 4 || SG_T !== 2048 || e0.length !== 2
        || e0[0].L !== 34 || e0[0].m !== 33 || e0[0].nb !== 68 || e0[0].pad !== 0
        || e0[1].L !== 8 || e0[1].m !== 7 || e0[1].nb !== 16 || e0[1].pad !== 1) return null;
      const h = x.sg_nuevo(); if (!h) return null;
      const M = x.memory.buffer, f64 = (q, n) => new Float64Array(M, q, n), f32 = (q, n) => new Float32Array(M, q, n);
      const et = f64(x.sg_etapas(), 46);
      et.set(e0[0].cS, 0); et.set(e0[0].cB, 17); et[34] = e0[0].hc; et[35] = e0[0].hc2;
      et.set(e0[1].cS, 36); et.set(e0[1].cB, 40); et[44] = e0[1].hc; et[45] = e0[1].hc2;
      const pasa = (v, d) => { d.set(v); return d; };
      this.wave = pasa(this.wave, f32(x.sg_wave(h), SG_T + 1));
      this.voices.forEach((v, i) => {
        v.so.st[0].zb = pasa(v.so.st[0].zb, f64(x.sg_voz(h, i, 0), 136));
        v.so.st[1].zb = pasa(v.so.st[1].zb, f64(x.sg_voz(h, i, 1), 32));
        v.ph = pasa(v.ph, f32(x.sg_voz(h, i, 3), 4));
        v.prev = pasa(v.prev, f32(x.sg_voz(h, i, 4), 4));
        v.prev2 = pasa(v.prev2, f32(x.sg_voz(h, i, 5), 4));
      });
      const w = { x, h, k: f64(x.sg_k(h), 16), cfg: f64(x.sg_cfg(h), 40), ib: this.voices.map((v, i) => f64(x.sg_voz(h, i, 2), 2)) };
      return x.memory.buffer === M ? w : null;
    } catch (e) { return null; }
  }
  updFilter() {
    const g = Math.tan(Math.PI * Math.min(this.p.fCut, sampleRate * 0.45) / sampleRate);
    const k = 1 / Math.max(0.35, this.p.fRes);
    this.fa1 = 1 / (1 + g * (g + k)); this.fa2 = g * this.fa1; this.fa3 = g * this.fa2;
  }

  alloc(id) {
    let v = this.voices.find(x => !x.active);
    if (!v) { v = this.voices.reduce((a, b) => a.age < b.age ? a : b); }
    v.active = true; v.id = id; v.age = ++this.counter;
    return v;
  }
  // ver el comentario largo del mismo método en Raids
  arrancarGlide(v, f, gl) {
    v.tgt = f;
    if (!(gl > 1e-4) || !(v.freq > 0) || Math.abs(v.freq - f) < 1e-9) {
      v.freq = f; v.gN = 0; return;
    }
    const N = Math.max(1, Math.round(gl * sampleRate));
    v.gN = N;
    v.gStep = Math.pow(f / v.freq, 1 / N);
  }

  trigger(v, midi, vel) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    /* Si la voz todavía está sonando es que se la ha robado porque se agotó la
       polifonía. Poner las fases a cero y las envolventes de modulación a cero
       corta la onda a media oscilación: ése es el clic que se oye cuando entran
       más notas de las que caben. Se arranca desde donde estaba. */
    const sonando = v.amp > 1e-4;
    v.note = midi;          // origen «Nota» de la matriz
    mpeVozCero(v);          // la nota nueva trae su expresión desde cero
    /* Mismo portamento que Raids, y con las mismas dos correcciones: arranca en
       el tono que se estaba OYENDO —no en el que tuviera esta voz, que con el
       repartidor puede ser el de hace tres notas o una frecuencia a media
       rampa— y el mando es el tiempo en LLEGAR, con la rampa lineal en
       semitonos. Sin nota anterior, salta. */
    const gl = this.p.glide;
    if (gl > 1e-4) v.freq = this.ultFreq || f;
    this.arrancarGlide(v, f, gl);
    this.ultFreq = f;
    v.vel = 0.25 + (vel / 127) * 0.75;
    if (!sonando) {
      v.ea = 0; v.eb = 0;
      for (let i = 0; i < SG_OPS; i++) { v.ph[i] = 0; v.prev[i] = 0; v.prev2[i] = 0; }
      v.so.limpiar();
      v.ic1 = 0; v.ic2 = 0;
    }
    v.eaS = 1; v.eaT = 0;
    v.ebS = 1; v.ebT = 0;
    v.ampS = 1; v.ampT = 0;
    v.feS = 1; v.feT = 0;
  }

  /* envolvente de modulación: ataque → caída → nivel final sostenido */
  modEnv(val, stage, t, atk, dec, end, dt) {
    /* Escribe en SG_ENV en vez de devolver un array nuevo. Se la llama dos veces
       por voz y por muestra: con ocho voces eran ~768 000 arrays por segundo
       creados y tirados en el hilo de tiempo real. El array es de módulo y se
       consume inmediatamente en el llamador, así que reutilizarlo es seguro. */
    if (stage === 1) {
      t += dt;
      if (t >= atk) { SG_ENV[0] = 1; SG_ENV[1] = 2; SG_ENV[2] = 0; return SG_ENV; }
      SG_ENV[0] = t / atk; SG_ENV[1] = 1; SG_ENV[2] = t; return SG_ENV;
    }
    if (stage === 2) {
      t += dt;
      if (t >= dec) { SG_ENV[0] = end; SG_ENV[1] = 3; SG_ENV[2] = 0; return SG_ENV; }
      const k = t / dec;
      SG_ENV[0] = 1 + (end - 1) * (1 - Math.pow(1 - k, 2)); SG_ENV[1] = 2; SG_ENV[2] = t; return SG_ENV;
    }
    SG_ENV[0] = val; SG_ENV[1] = stage; SG_ENV[2] = t; return SG_ENV;
  }

  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    if (ini !== false && this.desl.paso(this.p, cn || n)) this.updFilter();   // (6t) por celda: ver procCeldas
    /* EL CORTE DE UNA NOTA QUE YA SUENA (16-nov-2026). Cada voz memoriza su
       corte y sólo lo rehacía si cambiaba la envolvente o la matriz: con la
       Cantidad a cero, mover el mando de Corte no hacía nada hasta la nota
       siguiente. Se vio al medir el deslizamiento. Como en Raids. */
    if (this.p.fCut !== this.fCutPrev) {
      this.fCutPrev = this.p.fCut;
      for (let i = 0; i < this.voices.length; i++) this.voices[i].expoPrev = NaN;
    }
    const p = this.p, w = this.wave;
    const alg = SG_ALGOS[Math.round(p.algo) % SG_ALGOS.length];
    const dt = 1 / sampleRate;
    const gOut = Math.pow(10, p.vol / 20);
    /* Relaciones de frecuencia. Los cuatro mandos eran continuos y
       logarítmicos, así que acertar una relación armónica —×2, ×3, ×1,5— era
       cuestión de suerte, y en FM la diferencia entre 2,00 y 2,03 es la que hay
       entre una campana y un ruido batiendo. Con RATIO FIJO puesto, cada mando
       se ajusta a la relación de la lista más cercana; apagado, sigue siendo
       continuo para quien quiera desafinar a propósito. */
    /* Ajustar a la lista cuesta 22 logaritmos por operador. Los mandos no se
       mueven a 375 bloques por segundo, así que se recuerda el resultado y sólo
       se rehace cuando de verdad cambia alguno. */
    const fijo = p.ratFijo > 0.5;
    /* (18-dic-2026) Comparados uno a uno: la clave en texto hacía una cadena
       nueva en cada bloque. */
    const rk = this.ratK || (this.ratK = [null, NaN, NaN, NaN, NaN]);
    if (rk[0] !== fijo || rk[1] !== p.ratC || rk[2] !== p.ratA || rk[3] !== p.ratB1 || rk[4] !== p.ratB2) {
      rk[0] = fijo; rk[1] = p.ratC; rk[2] = p.ratA; rk[3] = p.ratB1; rk[4] = p.ratB2;
      this.ratCache = [p.ratC, p.ratA, p.ratB1, p.ratB2].map(r => fijo ? sgRatioFijo(r) : r);
    }
    const ratios = this.ratCache;
    const det = this.detB || (this.detB = new Float64Array(4));     // (18-dic) el mismo cada bloque
    det[0] = 0; det[1] = p.dtun * 0.007; det[2] = -p.dtun * 0.011; det[3] = p.dtun * 0.017;
    /* Con «Env → filtro» a cero el corte no depende de la envolvente, así que
       calcularla por voz y por muestra es trabajo tirado —y es el ajuste que
       trae de fábrica—. Se congela mientras no haga falta. */
    const envFiltroViva = p.fEnv !== 0;

    for (let c = 0; c < out.length; c++) out[c].fill(0);
    let kill = this.kill;          // fundido de apagado, ver 'panic'

    // eventos programados por muestra
    let qi = 0;
    /* NADA SE ALOJA EN `process()` SI NO HAY NADA QUE REPARTIR. Estos dos
       `filter` fabricaban dos arrays por bloque y por instancia también con la
       cola vacía, que es como está la inmensa mayoría de los bloques. No se
       mide más rápido —cronometrado, las dos nubes se solapan—: es la regla de
       la casa de no alojar en el hilo de audio, donde no hay dónde recoger la
       basura sin que se oiga. */
    let pend = SIN_EVENTOS;
    /* (18-dic-2026) Y tampoco con la cola llena de notas que aún no tocan (las
       de un clip llegan por delante): sólo si alguna cae en este bloque. */
    let hayYa = false;
    for (let k = 0; k < this.queue.length; k++) if (this.queue[k].f < f0 + n) { hayYa = true; break; }
    if (hayYa) {
      pend = this.queue.filter(e => e.f < f0 + n);
      this.queue = this.queue.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }

    /* Rutas del algoritmo precompiladas. El bucle interno hacía
       `for (k < nm) if (mods[k][0] === o)` por OPERADOR, VOZ y MUESTRA: recorría
       la tabla entera cuatro veces por muestra y por voz, con doble
       indirección de array de arrays, cuando el algoritmo solo cambia al mover
       el mando. Se recompila a un array plano cuando cambia, y de paso salen las
       ganancias de normalización de salida. */
    if (this.algoPrev !== alg) {
      this.algoPrev = alg;
      this.opCnt.fill(0);
      for (let k = 0; k < alg.mods.length; k++) {
        const src = alg.mods[k][0], dst = alg.mods[k][1];
        this.opDst[src * 4 + this.opCnt[src]++] = dst;
      }
      this.salX = Int8Array.from(alg.x); this.salY = Int8Array.from(alg.y);
      // con una sola salida y siendo la portadora, el peso es 1 y no hay que dividir
      this.xPlano = alg.x.length === 1 && alg.x[0] === 0;
      this.yPlano = alg.y.length === 1 && alg.y[0] === 0;
    }
    const opDst = this.opDst, opCnt = this.opCnt;
    const salX = this.salX, salY = this.salY, xPlano = this.xPlano, yPlano = this.yPlano;
    const W = this.w;
    if (W) {
      const C = W.cfg;
      C[0] = alg.fb; C[1] = xPlano ? 1 : 0; C[2] = yPlano ? 1 : 0; C[3] = Math.min(4, salX.length); C[4] = Math.min(4, salY.length);
      for (let q = 0; q < 4; q++) { C[5 + q] = salX[q] || 0; C[9 + q] = salY[q] || 0; C[13 + q] = opCnt[q]; }
      for (let q = 0; q < 16; q++) C[17 + q] = opDst[q];
      for (let i = 0; i < this.voices.length; i++) { const st = this.voices[i].so.st, I = W.ib[i]; I[0] = st[0].ib; I[1] = st[1].ib; }
    }
    const modIn = this.modIn, levels = this.lev;

    const mod = this.hayRutas;
    /* Un `Math.pow` cuesta lo mismo con exponente 0 que con cualquier otro, y
       aquí se llamarían cuatro por voz y por muestra sólo para los ratios. Se
       mira UNA vez por bloque qué destinos tienen ruta, y cada sitio se salta
       si el suyo no la tiene. Medido: con la matriz encendida, el render pasó
       de ×2,8 a ×1,2 el tiempo del patch sin modular. */
    const R = this.rutas;
    const uTono = mod && R[SG_D_TONO] !== undefined;
    const uRat = mod && (R[SG_D_RC] !== undefined || R[SG_D_RA] !== undefined
      || R[SG_D_RB1] !== undefined || R[SG_D_RB2] !== undefined);
    const uDtun = mod && R[SG_D_DTUN] !== undefined;
    const uFdbk = mod && R[SG_D_FDBK] !== undefined;
    const uMix = mod && R[SG_D_MIX] !== undefined;
    const uALev = mod && R[SG_D_ALEV] !== undefined;
    const uBLev = mod && R[SG_D_BLEV] !== undefined;
    const uFCut = mod && R[SG_D_FCUT] !== undefined;
    const uFRes = mod && R[SG_D_FRES] !== undefined;
    const uFEnv = mod && (R[SG_D_FA] !== undefined || R[SG_D_FD] !== undefined
      || R[SG_D_FS] !== undefined || R[SG_D_FR] !== undefined);
    const uAEnv = mod && (R[SG_D_AA] !== undefined || R[SG_D_AD] !== undefined
      || R[SG_D_AS] !== undefined || R[SG_D_AR] !== undefined);
    const uMEnv = mod && (R[SG_D_ADEC] !== undefined || R[SG_D_BDEC] !== undefined);
    const uVol = mod && R[SG_D_VOL] !== undefined;
    const modRates = mod && (R[SG_D_L1R] !== undefined || R[SG_D_L2R] !== undefined
      || R[SG_D_L3R] !== undefined);
    const usaL = this.usaL || [true, true, true];
    for (let i = 0; i < n; i++) {
      while (qi < pend.length && pend[qi].f <= f0 + i) {
        const e = pend[qi++];
        if (e.t === 'x') mpeVozX(this.voices, e);
        else if (e.t === 'on') this.trigger(this.alloc(e.id), e.p, e.v);
        else {
          const v = this.voices.find(x => x.active && x.id === e.id);
          if (v) { v.ampS = 4; v.ampT = 0; v.feS = 4; v.feT = 0; }     // release
        }
      }
      /* Los tres LFOs. Todo esto se salta entero si no hay ni una ranura con
         cantidad: un patch de los de siempre no paga ni un seno. */
      let l1 = 0, l2 = 0, l3 = 0;
      if (mod) {
        let r1 = +p.l1sy > 0.5 ? (p.bpm / 60) / SG_DIV[Math.round(p.l1dv)] : +p.l1r;
        let r2 = +p.l2sy > 0.5 ? (p.bpm / 60) / SG_DIV[Math.round(p.l2dv)] : +p.l2r;
        let r3 = +p.l3sy > 0.5 ? (p.bpm / 60) / SG_DIV[Math.round(p.l3dv)] : +p.l3r;
        /* Un LFO puede acelerar a otro, o a sí mismo. Eso obliga a evaluar los
           tres ANTES de avanzarlos, o sea a calcular seis formas de onda por
           muestra en vez de tres. Como modular la velocidad de un LFO es lo
           excepcional, el bloque entero se salta si ninguna ranura apunta ahí:
           medido, era la mitad del coste de tener la matriz encendida. */
        if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
        if (modRates) {
          const vr = this.voices.find(x => x.active) || this.voices[0];
          const p1 = Math.round(p.l1s) === 4 ? this.sh1 : this.lfo(this.lp1, p.l1s);
          const p2 = Math.round(p.l2s) === 4 ? this.sh2 : this.lfo(this.lp2, p.l2s);
          const p3 = Math.round(p.l3s) === 4 ? this.sh3 : this.lfo(this.lp3, p.l3s);
          const mr1 = this.modAt(SG_D_L1R, p1, p2, vr, p3);
          const mr2 = this.modAt(SG_D_L2R, p1, p2, vr, p3);
          const mr3 = this.modAt(SG_D_L3R, p1, p2, vr, p3);
          if (mr1) r1 *= Math.pow(4, mr1);
          if (mr2) r2 *= Math.pow(4, mr2);
          if (mr3) r3 *= Math.pow(4, mr3);
        }
        /* La fase avanza siempre —si no, encender una ranura a mitad de nota
           daría un salto— pero la forma sólo se evalúa para los LFOs que
           alguien está usando. */
        this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.lp1 -= 1; this.c1++; this.sh1 = Math.random() * 2 - 1; }
        this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.lp2 -= 1; this.c2++; this.sh2 = Math.random() * 2 - 1; }
        this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.lp3 -= 1; this.c3++; this.sh3 = Math.random() * 2 - 1; }
        if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
        if (usaL[0]) l1 = Math.round(p.l1s) === 4 ? this.sh1 : this.lfo(this.lp1, p.l1s);
        if (usaL[1]) l2 = Math.round(p.l2s) === 4 ? this.sh2 : this.lfo(this.lp2, p.l2s);
        if (usaL[2]) l3 = Math.round(p.l3s) === 4 ? this.sh3 : this.lfo(this.lp3, p.l3s);
      }
      let L = 0;
      for (let vi = 0; vi < this.voices.length; vi++) {
        const v = this.voices[vi];
        if (!v.active) continue;

        // portamento: rampa de razón constante, el último paso pone el exacto
        if (v.gN > 0) { v.freq *= v.gStep; if (--v.gN === 0) v.freq = v.tgt; }
        else v.freq = v.tgt;

        /* Envolventes de modulación, en línea. Eran dos llamadas de siete
           argumentos por voz y por muestra —768 000 por segundo con ocho
           voces— y cada una hacía Math.pow(1−k, 2) para elevar al cuadrado,
           que es entre diez y veinte veces más caro que multiplicar. */
        /* Los TIEMPOS se modulan como factor y no como suma: ±1 multiplica o
           divide por cuatro. Sumar segundos a un ataque de 2 ms no significaría
           nada y el mando sólo serviría en un extremo de su recorrido. */
let aDec2 = +p.aDec, bDec2 = +p.bDec;
        if (uMEnv) {
          const ma = this.modAt(SG_D_ADEC, l1, l2, v, l3); if (ma) aDec2 *= Math.pow(4, ma);
          const mb = this.modAt(SG_D_BDEC, l1, l2, v, l3); if (mb) bDec2 *= Math.pow(4, mb);
        }
        if (v.eaS === 1) {
          v.eaT += dt;
          if (v.eaT >= p.aAtk) { v.ea = 1; v.eaS = 2; v.eaT = 0; } else v.ea = v.eaT / p.aAtk;
        } else if (v.eaS === 2) {
          v.eaT += dt;
          if (v.eaT >= aDec2) { v.ea = p.aEnd; v.eaS = 3; v.eaT = 0; }
          else { const q = 1 - v.eaT / aDec2; v.ea = 1 + (p.aEnd - 1) * (1 - q * q); }
        }
        if (v.ebS === 1) {
          v.ebT += dt;
          if (v.ebT >= p.bAtk) { v.eb = 1; v.ebS = 2; v.ebT = 0; } else v.eb = v.ebT / p.bAtk;
        } else if (v.ebS === 2) {
          v.ebT += dt;
          if (v.ebT >= bDec2) { v.eb = p.bEnd; v.ebS = 3; v.ebT = 0; }
          else { const q = 1 - v.ebT / bDec2; v.eb = 1 + (p.bEnd - 1) * (1 - q * q); }
        }

        // envolvente de amplitud
/* `+p.x` y no `p.x` (30-nov-2026): `p` es un objeto diccionario, y si una rama
           cambia el valor por uno calculado, V8 trataba la variable como un valor
           cualquiera y guardaba el calculado en el montón, por voz y por muestra.
           Con `+` es un número; para un número da lo mismo, -0 y NaN incluidos. */
        let aA = +p.ampA, aD = +p.ampD, aS = +p.ampS, aR = +p.ampR;
        if (uAEnv) {
          const q1 = this.modAt(SG_D_AA, l1, l2, v, l3); if (q1) aA *= Math.pow(4, q1);
          const q2 = this.modAt(SG_D_AD, l1, l2, v, l3); if (q2) aD *= Math.pow(4, q2);
          // el sostenido es un NIVEL, no un tiempo: ése sí se suma
          const q3 = this.modAt(SG_D_AS, l1, l2, v, l3); if (q3) aS = Math.min(1, Math.max(0, aS + q3));
          const q4 = this.modAt(SG_D_AR, l1, l2, v, l3); if (q4) aR *= Math.pow(4, q4);
        }
        if (v.ampS === 1) { v.ampT += dt; v.amp = v.ampT / Math.max(1e-4, aA); if (v.ampT >= aA) { v.amp = 1; v.ampS = 2; v.ampT = 0; } }
        else if (v.ampS === 2) { v.ampT += dt; const k = Math.min(1, v.ampT / Math.max(1e-4, aD)); v.amp = 1 + (aS - 1) * k; if (k >= 1) v.ampS = 3; }
        else if (v.ampS === 4) { v.ampT += dt; v.amp -= dt / Math.max(1e-4, aR); if (v.amp <= 0) { v.amp = 0; v.active = false; continue; } }
        // mismo caso que en Raids: sostenido a 0 dejaba la voz ocupada y muda
        if (v.amp < 1e-4 && v.ampS !== 1) { v.amp = 0; v.active = false; continue; }

        // mismo motivo: era un array literal por voz y por muestra
const laA = uALev ? Math.max(0, p.aLev + this.modAt(SG_D_ALEV, l1, l2, v, l3)) : +p.aLev;
        const laB = uBLev ? Math.max(0, p.bLev + this.modAt(SG_D_BLEV, l1, l2, v, l3)) : +p.bLev;
        levels[0] = 1; levels[1] = laA * v.ea; levels[2] = laB * v.eb; levels[3] = levels[2];
        /* Tono y ratios. El tono va en octavas —±1 son dos octavas, como en
           Raids— y cada ratio en octavas sobre el suyo. Con la matriz apagada
           no se toca ninguna de las cuatro multiplicaciones. */
mpeVozPaso(v);
let fBase = v.freq * mpeTonoX(v, this.p);
        if (uTono) { const mt = this.modAt(SG_D_TONO, l1, l2, v, l3); if (mt) fBase *= Math.pow(2, mt * 2); }
        const dtM = uDtun ? 1 + this.modAt(SG_D_DTUN, l1, l2, v, l3) : 1;
        const fdbk2 = uFdbk ? Math.max(0, p.fdbk + this.modAt(SG_D_FDBK, l1, l2, v, l3)) : +p.fdbk;
        const mix2 = uMix ? Math.min(1, Math.max(0, p.mix + this.modAt(SG_D_MIX, l1, l2, v, l3))) : +p.mix;
        // el avance de cada operador por paso de la tasa alta, calculado una vez
        const fo = this.fo || (this.fo = new Float64Array(SG_OPS));
        for (let o = 0; o < SG_OPS; o++) {
let rMod = 1;
          if (uRat) { const mr = this.modAt(SG_D_RC + o, l1, l2, v, l3); if (mr) rMod = Math.pow(2, mr); }
          fo[o] = fBase * ratios[o] * rMod * (1 + det[o] * dtM) * dt / SG_OS;
        }
        let s;
        if (W) {
          const K = W.k;
          K[0] = fo[0]; K[1] = fo[1]; K[2] = fo[2]; K[3] = fo[3];
          K[4] = levels[0]; K[5] = levels[1]; K[6] = levels[2]; K[7] = levels[3]; K[8] = fdbk2; K[9] = mix2;
          s = W.x.sg_paso(W.h, vi) * v.amp * v.vel;
        } else {
        const bOs = v.bOs;
        for (let z = 0; z < SG_OS; z++) {
        modIn.fill(0);
        // los operadores se recorren de 3 a 0: los moduladores antes que su portadora
        for (let o = SG_OPS - 1; o >= 0; o--) {
          v.ph[o] += fo[o];
          if (v.ph[o] >= 1) v.ph[o] -= Math.floor(v.ph[o]);
          let ph = v.ph[o] + modIn[o];
          /* LA MEDIA DE LAS DOS ÚLTIMAS SALIDAS (11-oct-2026), como el DX7. Con
             una sola muestra de retardo el lazo se pone a oscilar a la mitad de
             la frecuencia de muestreo en cuanto la realimentación pasa de un
             tercio, y lo que sale es ruido; con la media, que tiene un cero
             justo ahí, sube hacia un diente de sierra y ahí se queda. Y el tope
             baja de 0,6 a 0,45 ciclos: medido con un operador solo, la media
             aguanta un tono limpio hasta medio ciclo; con los otros tres
             modulándolo, hasta 0,45. Con el mando a fondo sale la sierra. */
          if (o === alg.fb) ph += (v.prev[o] + v.prev2[o]) * 0.5 * fdbk2 * 0.45;
          ph -= Math.floor(ph);
          const x = ph * SG_T, ix = x | 0, fr = x - ix;
          const s = w[ix & SG_M] * (1 - fr) + w[(ix + 1) & SG_M] * fr;
          v.prev2[o] = v.prev[o]; v.prev[o] = s;
          const lv = levels[o];
          const nd = opCnt[o], base = o * 4;
          for (let k = 0; k < nd; k++) modIn[opDst[base + k]] += s * lv * 2.2;
        }
        /* Cada lado es la MEDIA PONDERADA de sus salidas, no la suma. Sumando,
           un algoritmo con dos portadoras sale más fuerte que uno con una y
           cambiar de algoritmo da un salto de nivel. Dividir por el número de
           salidas tampoco vale, porque las portadoras no pesan igual: la
           secundaria va multiplicada por el nivel de su operador, que se mueve
           con su envolvente. Se divide por la suma de los pesos realmente
           aplicados, que es exacto y se adapta solo. Con una sola salida el
           divisor es 1, así que los algoritmos de una portadora no cambian. */
        let sx, sy;
        if (xPlano) sx = v.prev[0];
        else {
          sx = 0; let wx = 0;
          for (let k = 0; k < salX.length; k++) { const q = salX[k], wq = q === 0 ? 1 : levels[q]; sx += v.prev[q] * wq; wx += wq; }
          if (wx > 1e-6) sx /= wx;
        }
        if (yPlano) sy = v.prev[0];
        else {
          sy = 0; let wy = 0;
          for (let k = 0; k < salY.length; k++) { const q = salY[k], wq = q === 0 ? 1 : levels[q]; sy += v.prev[q] * wq; wy += wq; }
          if (wy > 1e-6) sy /= wy;
        }
        bOs[z] = sx * (1 - mix2) + sy * mix2;
        }
        s = (SG_OS > 1 ? v.so.baja(bOs) : bOs[0]) * v.amp * v.vel;
        }

        // filtro por voz, con seguimiento de envolvente
        // El corte solo se mueve mientras corre la envolvente; en sostenido es
        // constante. Se memoriza sobre su entrada y se salta el Math.tan, que
        // era lo más caro del bucle: uno por voz y por muestra.
        /* Envolvente de filtro PROPIA. Antes reutilizaba `v.amp`, así que el
           filtro no podía abrirse y cerrarse de otra manera que el VCA: un
           barrido corto sobre una nota larga era imposible. `fEnvProp` conserva
           el comportamiento viejo para los proyectos que lo esperan. */
let fA2 = +p.fA, fD2 = +p.fD, fS2 = +p.fS, fR2 = +p.fR;
        if (uFEnv) {
          const w1 = this.modAt(SG_D_FA, l1, l2, v, l3); if (w1) fA2 *= Math.pow(4, w1);
          const w2 = this.modAt(SG_D_FD, l1, l2, v, l3); if (w2) fD2 *= Math.pow(4, w2);
          const w3 = this.modAt(SG_D_FS, l1, l2, v, l3); if (w3) fS2 = Math.min(1, Math.max(0, fS2 + w3));
          const w4 = this.modAt(SG_D_FR, l1, l2, v, l3); if (w4) fR2 *= Math.pow(4, w4);
        }
        if (!envFiltroViva && !uFCut) { /* el corte no la lee: no se calcula */ }
        else if (p.fEnvProp > 0.5) {
          if (v.feS === 1) { v.feT += dt; v.fe = v.feT / Math.max(1e-4, fA2); if (v.feT >= fA2) { v.fe = 1; v.feS = 2; v.feT = 0; } }
          else if (v.feS === 2) { v.feT += dt; const kf = Math.min(1, v.feT / Math.max(1e-4, fD2)); v.fe = 1 + (fS2 - 1) * kf; if (kf >= 1) v.feS = 3; }
          else if (v.feS === 4) { v.fe -= dt / Math.max(1e-4, fR2); if (v.fe < 0) v.fe = 0; }
        } else v.fe = v.amp;
        /* Cuánto abre la envolvente el filtro.
           Antes era `fCut · (1 + fEnv·fe·3)`: multiplicativo hacia ARRIBA y con
           un tope de ×4, o sea dos octavas escasas. Con el corte de fábrica en
           14 kHz eso no se oía, porque ×4 desde 14 kHz se sale de la banda y se
           recorta contra Nyquist — medido, subir la cantidad de la mitad al
           máximo daba **exactamente el mismo recorrido**, 1,91 dB, porque los
           dos topaban en el mismo sitio.
           Ahora el mando de corte es el TECHO y la envolvente abre hasta él:
             fEnv > 0  →  arranca en fCut/2^(6·fEnv) y sube hasta fCut
             fEnv < 0  →  arranca en fCut y baja 6·|fEnv| octavas
           Así hay recorrido con cualquier corte, incluido el de fábrica, y el
           sonido nunca sale más brillante de lo que dice el mando. Con la
           cantidad a cero el corte es fCut exacto, así que un proyecto que no
           usara la envolvente de filtro suena idéntico. */
        // la matriz mueve el corte en octavas, igual que en Raids
const expo = (p.fEnv >= 0 ? 6 * p.fEnv * (v.fe - 1) : 6 * p.fEnv * v.fe)
          + (uFCut ? this.modAt(SG_D_FCUT, l1, l2, v, l3) * 6 : 0);
        if (expo !== v.expoPrev) {
          v.expoPrev = expo;
          const fcut = Math.min(Math.max(20, p.fCut * Math.pow(2, expo)), sampleRate * 0.45);
          v.g2Prev = Math.tan(Math.PI * fcut / sampleRate);
        }
        const g2 = v.g2Prev;
const res2 = uFRes ? p.fRes * (1 + this.modAt(SG_D_FRES, l1, l2, v, l3)) : +p.fRes;
        const kk = 1 / Math.max(0.35, res2);
        const a1 = 1 / (1 + g2 * (g2 + kk)), a2 = g2 * a1, a3 = g2 * a2;
        const v3 = s - v.ic2;
        const v1 = a1 * v.ic1 + a2 * v3;
        const v2 = v.ic2 + a2 * v.ic1 + a3 * v3;
        v.ic1 = 2 * v1 - v.ic1; v.ic2 = 2 * v2 - v.ic2;
        const lp = v2, hp = v3 - kk * v1 - v2 + 0, bp = v1;
        s = p.fType < 0.5 ? lp : p.fType < 1.5 ? (s - lp - kk * v1) : bp;

        L += s;
      }
      /* El volumen es del instrumento entero, así que su modulación se lee de
         la primera voz viva: no tiene sentido un volumen por voz. */
let gv = gOut;
      if (uVol) {
        const vr2 = this.voices.find(x => x.active);
        if (vr2) { const mv = this.modAt(SG_D_VOL, l1, l2, vr2, l3); if (mv) gv *= Math.pow(10, mv * 24 / 20); }
      }
      let y = Math.tanh(L * gv * 0.6);
      if (kill > 0) {
        y *= kill / this.killN;            // el fundido que la variable ya anunciaba
        if (--kill === 0) this.voices.forEach(v => { v.active = false; v.amp = 0; });
      }
      for (let c = 0; c < out.length; c++) out[c][i] = y;
    }
    this.kill = kill;
    if (W) for (let i = 0; i < this.voices.length; i++) { const st = this.voices[i].so.st, I = W.ib[i]; st[0].ib = I[0]; st[1].ib = I[1]; }
    return true;
  }
}
registerProcessor('surgeon-proc', SurgeonProcessor);

