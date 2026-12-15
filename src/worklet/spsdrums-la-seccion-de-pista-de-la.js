/* ============================================================================
   SPSDRUMS · la sección de pista de la Machinedrum, medida en el oráculo
   (ver NOTAS_gnd.md). Contrato:
     const ps = new SpsPista(sr);
     ps.prep(t)            // t = {amd, amf, eqf, eqg, flf, flw, flq, srr, dst}, 0..127.
                           // Se puede llamar en cada bloque: barato si nada cambió.
     ps.disparar()         // golpe nuevo: reinicia lo que la MD reinicia al disparar
     ps.procesar(buf, a, b)// mono, en el sitio, buf[a..b)
     ps.cola()             // true mientras le quede cola propia (una resonancia)
                           // con la máquina ya callada
   VOL, LEVEL, PAN y velocidad NO van aquí: los pone el procesador al sumar.

   Orden (el del manual, comprobado midiendo): AM → EQ → filtro → SRR → DIST.
   · SRR va DESPUÉS del filtro: con SRR 64 y el paso bajo cerrado, las imágenes
     bajan lo mismo que la portadora (si fuera antes, el filtro se las comería).
   · DIST va después del filtro y del EQ: con el paso bajo cerrado, la
     distorsión vuelve a llenar los agudos; la campana del EQ sale aplastada.
   · AM va antes de DIST: con AMD 127 y DIST 127 la envolvente sale cuadrada.
   Todo es lineal e invariante salvo SRR y DIST (coherencia 1,00 en las medidas,
   también con FLTQ 127 a nivel normal). Nada se suaviza: el oráculo no arrastra
   los mandos (lo que parecía arrastre era su compresor de salida).

   Coste: 1 biquad de EQ + hasta 6 del filtro (2 HP, 2 LP, 2 picos de
   resonancia), todo lo neutro se salta. Coeficientes sólo cuando cambia un mando.
   ========================================================================== */

/* --- leyes medidas -------------------------------------------------------- */

/* Paso bajo: frecuencia de referencia por posición (FLTF+FLTW), medida en 11
   posiciones; entre medias, interpolación logarítmica. Por debajo de 48 sigue
   la misma pendiente que el paso alto (×2,8 cada 16). */
const SPS_PT_LPP = [48, 64, 80, 96, 100, 104, 108, 112, 116, 120, 124];
const SPS_PT_LPF = [101.5, 287.3, 824.3, 2504.3, 3306.4, 4394.8, 5897.4, 8019.7, 11183.1, 17681.4, 33134.0];
function spsPtFcLp(pos) {
  if (pos <= 48) return 101.5 * Math.pow(2.8, (pos - 48) / 16);
  for (let i = 1; i < SPS_PT_LPP.length; i++) {
    if (pos <= SPS_PT_LPP[i]) {
      const p0 = SPS_PT_LPP[i - 1], p1 = SPS_PT_LPP[i], u = (pos - p0) / (p1 - p0);
      return SPS_PT_LPF[i - 1] * Math.pow(SPS_PT_LPF[i] / SPS_PT_LPF[i - 1], u);
    }
  }
  return 33134 * Math.pow(1.87, (pos - 124) / 4);
}
/* Paso alto: exponencial limpia, ×2,8 cada 16 pasos (19 Hz a 16, 400 Hz a 64,
   23,5 kHz a 127: con FLTF 127 no pasa casi nada). */
function spsPtFcHp(pos) { return 400.4 * Math.pow(2, (pos - 64) / 10.79); }

/* Resonancia (FLTQ): un pico en cada esquina, en dB y amortiguamiento (ζ) por
   tabla cada 16 pasos. Pico del HP a 0,805·fc_hp, del LP a 1,021·fc_lp. */
const SPS_PT_QG_H = [0, 3.88, 7.01, 11.08, 15.0, 18.91, 22.43, 26.47, 29.5];
const SPS_PT_QZ_H = [3.0, 1.273, 0.779, 0.498, 0.335, 0.225, 0.153, 0.104, 0.072];
const SPS_PT_QG_L = [0, 4.50, 8.60, 12.32, 16.4, 20.57, 25.04, 29.06, 32.8];
const SPS_PT_QZ_L = [0.5, 0.479, 0.410, 0.292, 0.20, 0.138, 0.093, 0.062, 0.043];
function spsPtTab(tab, q, log) {
  const x = q / 16, i = Math.min(7, x | 0), u = x - i;
  if (log) return tab[i] * Math.pow(tab[i + 1] / tab[i], u);
  return tab[i] + (tab[i + 1] - tab[i]) * u;
}

/* Polos de un par analógico (fc Hz, ζ) llevados a z por correspondencia
   directa (matched-Z: z = e^{sT}). La MD no tiene los ceros en Nyquist de una
   bilineal: sus paso bajo se aplanan cerca de Nyquist en vez de hundirse, y
   así lo medimos. Escribe a1, a2 en c[o+3], c[o+4]. */
function spsPtPolos(c, o, fc, z, sr) {
  const w0 = 2 * Math.PI * Math.min(fc, sr * 0.49) / sr;
  if (z < 1) {
    const r = Math.exp(-z * w0), th = w0 * Math.sqrt(1 - z * z);
    c[o + 3] = -2 * r * Math.cos(th); c[o + 4] = r * r;
  } else {
    const s = Math.sqrt(z * z - 1), r1 = Math.exp(-w0 * (z - s)), r2 = Math.exp(-w0 * (z + s));
    c[o + 3] = -(r1 + r2); c[o + 4] = r1 * r2;
  }
}
/* Secciones de 2 polos: paso bajo sin ceros, paso alto con el doble cero en
   continua, y campana (ceros matched-Z también). Coeficientes b0 b1 b2 a1 a2. */
function spsPtSecLp(c, o, fc, z, sr) {
  spsPtPolos(c, o, fc, z, sr);
  c[o] = 1 + c[o + 3] + c[o + 4]; c[o + 1] = 0; c[o + 2] = 0;    // ganancia 1 en continua
}
function spsPtSecHp(c, o, fc, z, sr) {
  spsPtPolos(c, o, fc, z, sr);
  const g = (1 - c[o + 3] + c[o + 4]) / 4;                         // ganancia 1 en Nyquist
  c[o] = g; c[o + 1] = -2 * g; c[o + 2] = g;
}
/* Campana: polos con ζp, ceros con ζz, normalizada a 1 en continua, por k. */
function spsPtSecPk(c, o, fc, zp, zz, k, sr) {
  spsPtPolos(c, o, fc, zz, sr);
  const n1 = c[o + 3], n2 = c[o + 4];
  spsPtPolos(c, o, fc, zp, sr);
  const g = k * (1 + c[o + 3] + c[o + 4]) / (1 + n1 + n2);
  c[o] = g; c[o + 1] = g * n1; c[o + 2] = g * n2;
}

class SpsPista {
  constructor(sr) {
    this.sr = sr;
    this.m = new Float64Array(9).fill(-1);   // mandos vistos
    // coeficientes: 7 secciones × 5 (b0 b1 b2 a1 a2): 0 EQ, 1-2 HP, 3-4 LP, 5 pico HP, 6 pico LP
    this.c = new Float64Array(35);
    this.s = new Float64Array(14);           // estado TDF-II: 2 por sección
    this.on = new Uint8Array(7);
    this.amD = 0; this.amInc = 0; this.amFase = 0; this.amPh = NaN; this.amPend = 0; this.sigue = false;
    this.srrInc = 1; this.srrAcc = 0.999999; this.srrVal = 0; this.srrOn = false;
    this.dT = 1e9; this.dM = 1; this.dOn = false;
    this.pico = 0;
  }

  prep(t) {
    const m = this.m, sr = this.sr, c = this.c, on = this.on;
    const amd = t.amd || 0, amf = t.amf || 0, eqf = t.eqf == null ? 64 : t.eqf, eqg = t.eqg == null ? 64 : t.eqg;
    const flf = t.flf || 0, flw = t.flw == null ? 127 : t.flw, flq = t.flq || 0, srr = t.srr || 0, dst = t.dst || 0;

    /* AM: y = x·(1 − d + d·cos φ), d = AMD/128, f = AMF·44100/2048 Hz
       (21,5 Hz por paso: AMF 127 = 2,7 kHz, ya es modulación en anillo; AMF 0
       = parado en la fase en que estuviera). Coseno puro, sin armónicos. */
    if (amd !== m[0] || amf !== m[1]) {
      m[0] = amd; m[1] = amf;
      this.amD = amd / 128;
      this.amInc = amf * 44100 / 2048 / sr;
    }

    /* EQ: campana analógica llevada a z por matched-Z. Centro 630 Hz a EQF 64,
       ×2,37 cada 16 pasos (20 Hz a 0, 18,9 kHz a 127). Ganancia lineal en dB:
       (EQG−64)·0,235 → ±15 dB. Ancho asimétrico: al subir ζp = 0,242·g^−0,172,
       ζz = ζp·g; al bajar ζz = 0,478·g^0,752, ζp = ζz/g. Normalizada a 0 dB en
       continua. (Las subidas fuertes en agudos parecían bajar el nivel general
       hasta 7 dB: era el compresor de salida del oráculo; con un seno grave, o
       con el ruido a VOL 12, no baja nada.) */
    if (eqf !== m[2] || eqg !== m[3]) {
      m[2] = eqf; m[3] = eqg;
      on[0] = eqg !== 64 ? 1 : 0;
      if (on[0]) {
        const f0 = 630.4 * Math.pow(2, (eqf - 64) / 12.86);
        const g = Math.pow(10, (eqg - 64) * 0.2353 / 20);
        let zp, zz;
        if (g >= 1) { zp = 0.2423 * Math.pow(g, -0.172); zz = zp * g; }
        else { zz = 0.4775 * Math.pow(g, 0.752); zp = zz / g; }
        spsPtSecPk(c, 0, f0, zp, zz, 1, sr);
      }
    }

    /* Filtro: paso alto de 4 polos en FLTF (dos pares: 0,539·fc ζ 0,867 y
       1,217·fc ζ 0,880) y paso bajo de 4 polos en FLTF+FLTW (0,652·fc ζ 0,937
       y 1,992·fc ζ 1,065), 24 dB/oct cada uno. FLTF 0 = sin paso alto;
       FLTF+FLTW ≥ 126 = sin paso bajo. FLTQ añade un pico en cada esquina. */
    if (flf !== m[4] || flw !== m[5] || flq !== m[6]) {
      m[4] = flf; m[5] = flw; m[6] = flq;
      const P = Math.min(127, flf + flw);
      on[1] = on[2] = flf > 0 ? 1 : 0;
      on[3] = on[4] = P < 126 ? 1 : 0;
      on[5] = on[1] && flq > 0 ? 1 : 0;
      on[6] = on[3] && flq > 0 ? 1 : 0;
      const fh = spsPtFcHp(flf), fl = spsPtFcLp(P);
      if (on[1]) { spsPtSecHp(c, 5, fh * 0.5386, 0.8671, sr); spsPtSecHp(c, 10, fh * 1.2171, 0.8798, sr); }
      if (on[3]) { spsPtSecLp(c, 15, fl * 0.6523, 0.9372, sr); spsPtSecLp(c, 20, fl * 1.9922, 1.0648, sr); }
      if (flq > 0) {
        // Cerca de Nyquist el pico de la MD no sube: se queda en ~11 kHz y con
        // menos de la mitad de dB (medido con FLTF 96 FLTW 24).
        if (on[5]) {
          let f = fh * 0.805, gdb = spsPtTab(SPS_PT_QG_H, flq, false);
          const zz0 = spsPtTab(SPS_PT_QZ_H, flq, true);
          if (f > 6000) { gdb *= Math.max(0.5, 1 - 0.5 * (f - 6000) / 12000); f = Math.min(f, 11200); }
          const g = Math.pow(10, gdb / 20);
          spsPtSecPk(c, 25, f, zz0, zz0 * g, 1, sr);
        }
        if (on[6]) {
          let f = fl * 1.021, gdb = spsPtTab(SPS_PT_QG_L, flq, false);
          const zz0 = spsPtTab(SPS_PT_QZ_L, flq, true);
          if (f > 6000) { gdb *= Math.max(0.5, 1 - 0.5 * (f - 6000) / 12000); f = Math.min(f, 11200); }
          const g = Math.pow(10, gdb / 20);
          spsPtSecPk(c, 30, f, zz0, zz0 * g, 1, sr);
        }
      }
    }

    /* SRR: retención de muestra pura, sin filtro (la MD aliasea y aquí
       también). Cada muestra nueva dura N = 1 + SRR/8 + SRR²/2048 muestras
       de 44,1 kHz, con acumulador fraccionario: SRR 16 → 3,125 (14,1 kHz),
       64 → 11 (4 kHz), 127 → 24,75 (1,8 kHz). */
    if (srr !== m[7]) {
      m[7] = srr;
      const N = (1 + srr / 8 + srr * srr / 2048) * sr / 44100;
      this.srrOn = srr > 0;
      this.srrInc = 1 / N;
    }

    /* DIST: recorte duro a ±T con T = 0,468·2^(−0,0475·(DIST−64)) (escala de
       máquina) y ganancia de compensación M = max(1, 0,236/T): hasta DIST ~85
       sólo recorta lo que pasa de T (a 64, ±0,47; a 80, ±0,28; el seno de
       GND-SN, de pico 0,24, sale limpio); por encima la salida queda clavada en
       ±0,236 y lo que sube es la ganancia (×1,44 a 96, ×2,4 a 112, ×4,1 a 127).
       Baja el nivel del ruido 5 dB a DIST 127. Sin sobremuestreo: la MD
       aliasea igual. */
    if (dst !== m[8]) {
      m[8] = dst;
      this.dT = 0.468 * Math.pow(2, -0.0475 * (dst - 64));
      this.dM = Math.max(1, 0.236 / this.dT);
      this.dOn = dst > 0 && this.dT < 4;
    }
  }

  /* Al disparar la MD NO reinicia la fase de la AM (tres disparos iguales dieron
     tres fases distintas) ni vacía los filtros; el contador de la SRR sí parece
     arrancar con el golpe (la forma de onda casa a −40 dB tomando la primera
     muestra nada más disparar). */
  disparar() { this.srrAcc = 0.999999; }

  /* `mira` (30-nov-2026, fase 1 del motor nativo): el tramo acaba en la rejilla
     de 128 o en un golpe, que son los finales de tramo con bloques de 128. Sólo
     ahí se recoge la fase de la AM, se limpian los desnormales y empieza otro
     pico; entre medias la fase sigue (`amPh`, `amPend`) y el pico se acumula.
     Así sale lo mismo con cualquier tamaño de bloque, y con 128, como siempre. */
  procesar(buf, a, b, mira = true) {
    const c = this.c, s = this.s, on = this.on, sigue = this.sigue;
    let pico = sigue ? this.pico : 0;
    // AM
    if (this.amD > 0) {
      const d = this.amD, inc = this.amInc;
      let ph = sigue && this.amPh === this.amPh ? this.amPh : this.amFase;
      for (let i = a; i < b; i++) {
        buf[i] *= 1 - d + d * fmdSin(ph + 0.25);
        ph += inc;
      }
      if (mira) { this.amFase = ph - Math.floor(ph); this.amPh = NaN; } else this.amPh = ph;
    } else if (this.amInc > 0) {
      this.amPend = (sigue ? this.amPend : 0) + (b - a);
      if (mira) { this.amFase += this.amInc * this.amPend; this.amFase -= Math.floor(this.amFase); this.amPend = 0; }
    }
    // EQ y filtro: secciones TDF-II en cascada
    for (let k = 0; k < 7; k++) {
      if (!on[k]) continue;
      const o = k * 5, b0 = c[o], b1 = c[o + 1], b2 = c[o + 2], a1 = c[o + 3], a2 = c[o + 4];
      let z1 = s[2 * k], z2 = s[2 * k + 1];
      for (let i = a; i < b; i++) {
        const x = buf[i], y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        buf[i] = y;
      }
      // desnormales fuera
      if (mira) { s[2 * k] = Math.abs(z1) < 1e-20 ? 0 : z1; s[2 * k + 1] = Math.abs(z2) < 1e-20 ? 0 : z2; }
      else { s[2 * k] = z1; s[2 * k + 1] = z2; }
    }
    // SRR
    if (this.srrOn) {
      const inc = this.srrInc;
      let acc = this.srrAcc, v = this.srrVal;
      for (let i = a; i < b; i++) {
        acc += inc;
        if (acc >= 1) { acc -= 1; v = buf[i]; }
        buf[i] = v;
      }
      this.srrAcc = acc; this.srrVal = v;
    }
    // DIST
    if (this.dOn) {
      const T = this.dT, M = this.dM;
      for (let i = a; i < b; i++) {
        let x = buf[i];
        x = x > T ? T : (x < -T ? -T : x);
        buf[i] = x * M;
      }
    }
    for (let i = a; i < b; i++) { const y = buf[i] < 0 ? -buf[i] : buf[i]; if (y > pico) pico = y; }
    this.pico = pico; this.sigue = !mira;
  }

  /* Cola propia: algún filtro o el EQ activo y todavía sonando por encima de
     −100 dB (una resonancia de FLTQ alto suena unos ms tras callar la máquina). */
  cola() {
    const on = this.on;
    return this.pico > 1e-5 && (on[0] || on[1] || on[3]) ? true : false;
  }
}
/* <</SPS_DSP>> */
/* ¿Está el bloque de las máquinas? Sin él —un archivo recién parcheado al que
   todavía no se le ha pasado `integrar.py`— el procesador existe y calla, en
   vez de reventar al construirse. */
const SPS_LISTO = typeof SpsVoz === 'function' && typeof SpsPista === 'function' && typeof SPS_DSP === 'object';
/* EL PASO ALTO DE SALIDA de la Machinedrum, ~6–9 Hz, detrás de la sección de
   pista: medido sobre los impulsos de GND-IM y confirmado con las E12, vive en
   el núcleo del bloque como `spsHpSalPrep(sr)` —los coeficientes, una vez por
   frecuencia— y `spsHpSal(f, k, c, x)` —una muestra, con su estado en
   f[k..k+9]—. Es de la SALIDA del aparato, no de una máquina: va por voz
   detrás de la pista, que es donde lo pone el aparato (las mesetas de DIST se
   curvan con él). Si el bloque no trae las dos funciones, no hay paso alto. */
const SPS_HP = typeof spsHpSalPrep === 'function' && typeof spsHpSal === 'function';
/* Un mando de la Machinedrum, entero o no, metido en 0..127. Un NaN cae a 0. */
const spsC = x => x > 127 ? 127 : x > 0 ? x : 0;

class SpsDrumsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    /* `modo` es el conmutador EMULADO (0) / ORIGINAL (1). Llega como cualquier
       otro parámetro y aquí sólo se apunta: el sonido ORIGINAL no sale de este
       hilo sino del puente nativo (`spsNativo()`, del lado de la interfaz), y
       donde no lo hay suena el motor emulado en los dos. */
    this.p = { vol: -6, modo: 0 };
    this.pads = [];
    for (let i = 0; i < SPS_N; i++) this.pads.push(spsPad(i));
    this.listo = SPS_LISTO;
    /* Por pad: su voz, su sección de pista, los ocho mandos de la máquina en el
       Float64Array que pide el contrato y los nueve de la pista en el objeto que
       pide `SpsPista.prep()`. Todo reservado aquí: el hilo de audio sólo los
       rellena. */
    this.voces = []; this.pistas = []; this.pv = []; this.tp = [];
    if (this.listo) for (let i = 0; i < SPS_N; i++) {
      this.voces.push(new SpsVoz(i));
      this.pistas.push(new SpsPista(sampleRate));
      this.pv.push(new Float64Array(8));
      this.tp.push(Object.assign({}, SPS_PISTA_FAB));
    }
    /* El paso alto de salida, por voz: los coeficientes son de todos y el
       estado —diez dobles— de cada pad. */
    this.hp = SPS_LISTO && SPS_HP;
    this.hpC = this.hp ? spsHpSalPrep(sampleRate) : null;
    this.hpF = [];
    if (this.hp) for (let i = 0; i < SPS_N; i++) this.hpF.push(new Float64Array(10));
    this.act = new Uint8Array(SPS_N);          // el pad suena —máquina, cola de la pista o del paso alto—
    this.gv = new Float64Array(SPS_N);         // la ganancia de la velocidad del golpe
    this.cut = new Float64Array(SPS_N).fill(1); this.kcut = new Float64Array(SPS_N).fill(1);
    this.picoA = new Float64Array(SPS_N);      // el pico desde la última vez que se miró si callar (ver render)
    this.vivoM = new Uint8Array(SPS_N);        // la máquina, viva en ese punto (ver render)
    /* El búfer mono donde escribe la máquina y trabaja la pista: UNO, porque
       las voces se calculan de una en una y cada una lo suma a su salida antes
       de pasar a la siguiente. */
    this.buf = new Float32Array(128);
    this.queue = [];
    /* DRUM AUX, como en FMDrums: `ruta` son los pads pedidos a su propia
       salida —la 1 + i— y `rt` los que salen de verdad en este bloque. */
    this.ruta = new Uint8Array(SPS_N); this.rt = new Uint8Array(SPS_N);
    this.dL = new Array(SPS_N).fill(null); this.dR = new Array(SPS_N).fill(null);
    this.port.onmessage = e => {
      const m = e.data;
      if (!m) return;
      if (m.t === 'p') { this.p[m.k] = m.v; return; }
      if (m.t === 'pads') {
        /* Se MEZCLA sobre lo de fábrica, como en FMDrums: a un proyecto al
           que le falte un campo no se le queda el hueco en undefined. */
        const v = m.v || {};
        for (const nota in v) {
          const i = spsIndice(+nota);
          if (i < 0) continue;
          Object.assign(this.pads[i], v[nota]);
        }
        return;
      }
      if (m.t === 'pp') { const pd = this.pads[m.i]; if (pd) pd[m.k] = m.v; return; }
      if (m.t === 'ruta') { const i = m.i | 0; if (i >= 0 && i < SPS_N) this.ruta[i] = m.on ? 1 : 0; return; }
      if (m.t === 'on') { this.queue.push(m); return; }
      if (m.t === 'e12') {
        const mm = m.m || {};
        for (const id in mm) {
          const e = mm[id];
          if (e && e.m && e.m.length) SPS_E12.set(id, { m: e.m, x: e.x && e.x.length ? e.x : null, sr: m.sr || 44100 });
        }
        return;
      }
      /* Las muestras UW de fábrica de las ROM-01…32, una vez por contexto:
         `{ m: { 'ROM-01': { m, sr, ls, le, bucle }, … } }` (ver API.md de
         `_fuentes/spsdrums`). `SPS_UW` lo declara la familia ROM en el bloque
         de las máquinas; sin él, no hay dónde dejarlas y las ROM callan. */
      if (m.t === 'uw') {
        if (typeof SPS_UW === 'undefined') return;
        const mm = m.m || {};
        for (const id in mm) { const e = mm[id]; if (e && e.m && e.m.length) SPS_UW.set(id, e); }
        return;
      }
      if (m.t === 'panic') {
        this.queue.length = 0;
        this.act.fill(0);
        for (const v of this.voces) v.vivo = false;
      }
    };
  }

  /* Los mandos del pad, a donde los leen la máquina y la pista. Se rellena en
     cada segmento —la automatización los mueve entre bloque y bloque— y son
     ocho y nueve asignaciones: no hay nada que ahorrar llevando la cuenta. */
  leerPad(k) {
    const pd = this.pads[k], q = this.pv[k], t = this.tp[k];
    q[0] = spsC(+pd.p1); q[1] = spsC(+pd.p2); q[2] = spsC(+pd.p3); q[3] = spsC(+pd.p4);
    q[4] = spsC(+pd.p5); q[5] = spsC(+pd.p6); q[6] = spsC(+pd.p7); q[7] = spsC(+pd.p8);
    t.amd = spsC(+pd.amd); t.amf = spsC(+pd.amf); t.eqf = spsC(+pd.eqf); t.eqg = spsC(+pd.eqg);
    t.flf = spsC(+pd.flf); t.flw = spsC(+pd.flw); t.flq = spsC(+pd.flq); t.srr = spsC(+pd.srr); t.dst = spsC(+pd.dst);
  }

  disparar(nota, vel) {
    const i = spsIndice(nota);
    if (i < 0) return;
    const pd = this.pads[i], v = this.voces[i], ps = this.pistas[i], sr = sampleRate;
    /* La máquina se lee al disparar: automatizarla cambia de motor en el golpe
       siguiente, y el que suena acaba con la suya. */
    const mi = Math.max(0, Math.min(SPS_MAQUINAS.length - 1, Math.round(+pd.maq || 0)));
    const id = SPS_MAQUINAS[mi].id, dsp = SPS_DSP[id];
    this.leerPad(i);
    const vs = pd.vsens >= 1 ? 1 : pd.vsens > 0 ? +pd.vsens : 0;
    const vn = vel >= 127 ? 1 : vel > 0 ? vel / 127 : 0;
    this.gv[i] = 1 - vs + vs * vn;
    this.cut[i] = 1; this.kcut[i] = 1;
    v.maq = id;
    v.vivo = false;
    /* Una máquina que revienta no se lleva el procesador por delante: calla
       ella sola. Es código que se pega desde fuera y se afina por separado. */
    if (dsp) { v.vivo = true; try { dsp.disparar(v, this.pv[i], sr); } catch (e) { v.vivo = false; } }
    ps.prep(this.tp[i]);
    ps.disparar();
    this.act[i] = 1; this.vivoM[i] = v.vivo ? 1 : 0;
    /* Silenciado por grupo, como en FMDrums: un fundido de 8 ms encima de los
       pads del mismo grupo que suenan, nunca un corte en seco. */
    const g = Math.round(pd.choke || 0);
    if (g > 0) {
      const kc = Math.exp(-4.6 / (0.008 * sr));
      for (let k = 0; k < SPS_N; k++) {
        if (k === i || !this.act[k] || Math.round(this.pads[k].choke || 0) !== g) continue;
        this.kcut[k] = kc;
      }
    }
  }

  /* Una voz entre las muestras [a, b): la máquina escribe en el búfer, la
     pista lo trabaja en el sitio y se suma a L/R con lo de la salida. */
  render(k, a, b, L, R, mira) {
    const v = this.voces[k], ps = this.pistas[k], pd = this.pads[k], buf = this.buf, sr = sampleRate;
    this.leerPad(k);
    /* La máquina suena si estaba viva en el último punto `mira` (ver abajo), no
       si lo está ahora: con bloques de 128 una máquina que se apaga a mitad de
       tramo sigue llamándose hasta el final del tramo, y su paso alto y su
       suavizado sueltan ahí la cola (30-nov-2026). */
    const dsp = this.vivoM[k] ? SPS_DSP[v.maq] : null;
    if (dsp) {
      try { dsp.bloque(v, this.pv[k], buf, a, b, sr, mira); }
      catch (e) { v.vivo = false; buf.fill(0, a, b); }
    } else buf.fill(0, a, b);
    ps.prep(this.tp[k]);
    ps.procesar(buf, a, b, mira);
    /* La red de seguridad de todo lo recursivo, una vez por bloque: un NaN que
       se quedara a vivir en el estado de la máquina o de la pista callaría el
       pad para siempre. Se calla el golpe y la pista se cambia por una nueva:
       es lo único que se aloja aquí, y sólo pasa si algo ya ha ido mal. */
    if (!Number.isFinite(buf[b - 1])) {
      v.vivo = false; this.act[k] = 0; this.pistas[k] = new SpsPista(sr);
      if (this.hp) this.hpF[k].fill(0);
      return;
    }
    if (this.hp) {
      const f = this.hpF[k], c = this.hpC;
      for (let i = a; i < b; i++) buf[i] = spsHpSal(f, 0, c, buf[i]);
      if (!Number.isFinite(f[9])) f.fill(0);
    }
    const vol = spsC(+pd.vol) / 127, lev = (pd.lev == null ? 100 : spsC(+pd.lev)) / 127;
    const g = this.gv[k] * vol * vol * lev * lev * Math.pow(10, (+this.p.vol || 0) / 20);
    // 64 es el centro exacto: a la izquierda hay 64 pasos y a la derecha 63
    const pan = pd.pan == null ? 64 : spsC(+pd.pan);
    const x = pan <= 64 ? (pan - 64) / 64 : (pan - 64) / 63;
    const ang = (x + 1) * 0.25 * Math.PI;
    const gL = Math.cos(ang) * g, gR = Math.sin(ang) * g;
    let c = this.cut[k], pico = this.picoA[k];
    const kc = this.kcut[k];
    if (kc === 1) {
      for (let i = a; i < b; i++) { const s = buf[i]; L[i] += s * gL; R[i] += s * gR; if (s > pico) pico = s; else if (-s > pico) pico = -s; }
    } else {
      for (let i = a; i < b; i++) { const s = buf[i] * c; c *= kc; L[i] += s * gL; R[i] += s * gR; if (s > pico) pico = s; else if (-s > pico) pico = -s; }
      this.cut[k] = c;
    }
    /* Se calla cuando ya no queda nada: la máquina, la cola de la pista y la
       del paso alto, que sigue un rato después de las otras dos —por debajo
       de −110 dB se da por acabada—. Al callar, el estado del paso alto se
       pone a cero: lo que quedaba ya no se oía.
       SÓLO SE MIRA EN LA REJILLA DE 128 o donde cae un golpe (`mira`, 30-nov-2026,
       fase 1 del motor nativo): son justo los finales de tramo con bloques de
       128, y el pico se acumula hasta ahí en `picoA`. Mirado al final de cada
       tramo, con otro tamaño de bloque el pad se callaba en otra muestra. */
    if (!mira) { this.picoA[k] = pico; return; }
    this.picoA[k] = 0; this.vivoM[k] = v.vivo ? 1 : 0;
    if (c < 2e-5 || (!v.vivo && !ps.cola() && (!this.hp || pico < 3e-6))) {
      if (c < 2e-5) v.vivo = false;
      this.act[k] = 0;
      if (this.hp) this.hpF[k].fill(0);
    }
  }

  process(_, outputs) {
    const out = outputs[0], n = out[0].length;
    const L = out[0], R = out[1] || out[0];
    L.fill(0); if (out[1]) R.fill(0);
    for (let k = 0; k < SPS_N; k++) {
      const o = this.ruta[k] ? outputs[1 + k] : null;
      if (!o || !o[0]) { this.rt[k] = 0; continue; }
      this.rt[k] = 1; this.dL[k] = o[0]; this.dR[k] = o[1] || o[0];
      o[0].fill(0); if (o[1]) o[1].fill(0);
    }
    if (!this.listo) { this.queue.length = 0; return true; }
    // sólo si el navegador cambiara el tamaño del cuanto: hoy son 128 siempre
    if (this.buf.length < n) this.buf = new Float32Array(n);
    const f0 = currentFrame, q = this.queue;
    /* Los disparos caen en su muestra: el bloque se parte en segmentos y el
       golpe se da en la frontera. En cada frontera se busca el más temprano de
       la cola —a igualdad, el que llegó antes— y se quita corriendo los demás
       un puesto: la cola son unos pocos golpes, y así no se fabrica ningún
       array por bloque. */
    let seg = 0;
    while (seg < n) {
      /* el tramo acaba, como muy tarde, en la siguiente frontera de 128 */
      let hasta = Math.min(n, seg + 128 - (f0 + seg) % 128);
      while (q.length) {
        let j = 0;
        for (let z = 1; z < q.length; z++) if (q[z].f < q[j].f) j = z;
        const d = q[j].f - f0;
        if (d > seg) { if (d < hasta) hasta = d; break; }
        const e = q[j];
        for (let z = j; z < q.length - 1; z++) q[z] = q[z + 1];
        q.length--;
        this.disparar(e.p, e.v);
      }
      /* ¿Se mira si callar al final de este tramo? Donde cae un golpe o donde
         acaba una celda de 128 (ver render). */
      let mira = (f0 + hasta) % 128 === 0;
      if (!mira) for (let z = 0; z < q.length; z++) if (q[z].f === f0 + hasta) { mira = true; break; }
      for (let k = 0; k < SPS_N; k++) {
        if (!this.act[k]) continue;
        if (this.rt[k]) this.render(k, seg, hasta, this.dL[k], this.dR[k], mira);
        else this.render(k, seg, hasta, L, R, mira);
      }
      seg = hasta;
    }
    return true;
  }
}
registerProcessor('spsdrums-proc', SpsDrumsProcessor);


