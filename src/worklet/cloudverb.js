/* ============================================================================
   CLOUDVERB · las reverbs de Clouds y Beads, de Mutable Instruments
   Port de `clouds/dsp/fx/reverb.h` y `beads/dsp/fx/reverb.h` y de su motor,
   `fx_engine.h` —el de los dos, igual salvo el medidor de pico de Beads—, de
   Émilie Gillet (MIT; el aviso, abajo). Comprobado contra el código original
   compilado: `_pruebas/cloudverb/oraculo.cc`.

   LAS DOS SON LA MISMA TOPOLOGÍA, la de Griesinger del artículo de Dattorro:
   la entrada en MONO (L + R) por cuatro paso-todos de difusión, y un lazo de
   dos ramas —cada una un retardo, un paso bajo, dos paso-todos y otro
   retardo— que se alimentan la una a la otra; cada rama da un lado de la
   salida. Un LFO «emborrona» el primer paso-todo —escribe en él, cien
   muestras más allá, lo que lee modulado— y ondula los retardos largos. Lo
   que las hace sonar distinto son los detalles, y por eso se portan tal cual:
   · LA FRECUENCIA. Clouds corre a 32 kHz y Beads a 48: cada modelo corre a la
     SUYA (`CV_MODELOS[m].sr`), con un conversor de ida y otro de vuelta si el
     proyecto va a otra (`CvVia`). Así Clouds se queda con su banda, que no
     pasa de unos 15 kHz, y sus líneas suenan con su tamaño.
   · LA MEMORIA. Las líneas guardan ENTEROS de 16 bits, como el aparato:
     Clouds en su formato de 12 bits —la muestra por 4096, o sea con margen
     hasta ±8 y grano de 1/4096— y Beads en 16 —por 32768: grano fino y techo
     en ±1—. El truncado hacia cero de cada escritura y el recorte son parte de
     la cola, igual que en el módulo. Por ese techo Beads lleva delante su
     limitador (`limiter.h` de Beads); aquí actúa sólo sobre lo que entra en el
     tanque, no sobre lo seco.
   · LAS LÍNEAS. Las de Beads son las de Clouds ×1,32: una sala más grande.
     En Clouds sólo ondula la rama que va a la izquierda, y mucho (100
     muestras); en Beads, las dos y menos (50 y 40). El emborronado, 60 y 80.
   · LA MEZCLA. Clouds funde lo seco con lo mojado en recta; Beads tiene su
     ley: lo que entra al tanque, lo seco y lo mojado salen de la Mezcla con
     sus curvas, y la ganancia de entrada baja con el Tiempo. Cada modelo lleva
     la suya (`CvVia.leyes`).
   Toda la cuenta del tanque va en coma flotante de 32 bits (`CV_F`), como en
   el módulo: es lo que deja el port a la altura del original muestra a
   muestra (`probar_cloudverb` lo mide).

   LO QUE NO TIENEN LOS MÓDULOS, pedido así: PRE-DELAY (libre, hasta 250 ms, o
   una figura del compás), MODULACIÓN (la profundidad de los dos LFO, en % de
   la del módulo, y su frecuencia; el segundo va siempre al 60 % del primero,
   como en los dos), CONGELAR (se cierra la entrada y el lazo deja de perder:
   la realimentación a 1, el paso bajo abierto y las escrituras redondeadas
   en vez de truncadas —`CvTanque.redondea`—) y ANCHO (de la salida mono a
   las dos ramas enteras). Y los mandos sueltos de lo que en el módulo mueve
   un solo mando: TIEMPO es la realimentación del lazo, AMORTIGUACIÓN el paso
   bajo, DIFUSIÓN los paso-todos.

   CAMBIAR DE MODELO no corta: el que entra empieza vacío y el que sale deja
   de recibir entrada en 20 ms y sigue sonando hasta que su cola se apaga
   (`despierto`), y entonces se vacía y deja de calcular. Lo seco sigue la ley
   del que entra.

   LATENCIA: ninguna en lo seco. La conversión retrasa lo mojado unas 60–70
   muestras de su modelo (dos milisegundos), que se descuentan del PRE-DELAY;
   con el PRE-DELAY a cero quedan ahí, como el tiempo que tarda el módulo en
   pasar por su conversor. Beads a 48 kHz no convierte nada.

   Copyright 2014 Emilie Gillet (Clouds) y 2021 Emilie Gillet (Beads).
   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to
   deal in the Software without restriction, including without limitation the
   rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
   sell copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in
   all copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
   FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
   IN THE SOFTWARE.
   ========================================================================== */
const CV_F = Math.fround;
/* Los dos modelos. `lar`, los diez `Reserve` en su orden —ap1…ap4, dap1a,
   dap1b, del1, dap2a, dap2b, del2—; `esc`, el formato (12 o 16 bits); `emb`,
   lo que se mueve el emborronado; `d2`/`a2`, dónde y cuánto ondula la lectura
   de del2; `d1`/`a1`, lo mismo con del1 (en Clouds del1 se lee por la cola,
   sin modular: `d1` 0); `esc2`, la escala de la escritura en los retardos
   largos —en Clouds el 2 de `Write(del1, 2.0f)` llega también a lo que sale—. */
const CV_MODELOS = [
  { sr: 32000, tam: 16384, esc: 4096, lar: [113, 162, 241, 399, 1653, 2038, 3411, 1913, 1663, 4782],
    emb: 60, d2: 4680, a2: 100, d1: 0, a1: 0, esc2: 2 },
  { sr: 48000, tam: 32768, esc: 32768, lar: [150, 214, 319, 527, 2182, 2690, 4501, 2525, 2197, 6312],
    emb: 80, d2: 6261, a2: 50, d1: 4460, a1: 40, esc2: 1 }
];
/* Las figuras del PRE-DELAY AL TEMPO, en pulsos; los rótulos, en `CV_DIVN`
   (interfaz): mismo orden y mismo largo. Una que no cabe en 250 ms va a la
   mitad, y a la mitad otra vez si hace falta. */
const CV_DIV = [0.5, 1 / 3, 0.375, 0.25, 1 / 6, 0.125, 1 / 12, 0.0625];
const CV_PRE_MAX = 0.25;
const CV_ANCHO_MAX = 2;                              // el Ancho, de 0 (mono) a 2 (el doble de diferencia)
const CV_EMB_TOPE = 88;                              // el emborronado, de 10 a 98: la escritura que lo alimenta está en la 100

/* El `CosineOscillator` de stmlib en su modo APROXIMADO: un oscilador de dos
   polos cuyo coeficiente es una parábola en vez de 2·cos(ω). Va de 0 a 1. El
   motor lo avanza una vez cada 32 muestras, y por eso su frecuencia va ×32.
   `retono` cambia la frecuencia SIN SALTO de fase: el módulo no la cambia
   nunca, y aquí la mueve un mando. */
function cvLfoCoef(f) {
  let s = 16; f = CV_F(f - 0.25);
  if (f < 0) f = -f; else if (f > 0.5) f = CV_F(f - 0.5); else s = -16;
  return CV_F(CV_F(s * f) * CV_F(1 - CV_F(2 * f)));
}
class CvLfo {
  constructor(f) { this.f = f; this.c = cvLfoCoef(f); this.y1 = CV_F(this.c * 0.25); this.y0 = 0.5; }
  retono(f) {
    if (f === this.f) return;
    const c = cvLfoCoef(f);
    const w = Math.acos(Math.max(-1, Math.min(1, this.c / 2))), w2 = Math.acos(Math.max(-1, Math.min(1, c / 2)));
    const sn = Math.sin(w);
    if (sn > 1e-9) {
      const As = (this.y1 * Math.cos(w) - this.y0) / sn;
      this.y0 = CV_F(this.y1 * Math.cos(w2) - As * Math.sin(w2));
    }
    this.f = f; this.c = c;
  }
  next() { const t = this.y0; this.y0 = CV_F(CV_F(this.c * this.y0) - this.y1); this.y1 = t; return CV_F(t + 0.5); }
  valor() { return CV_F(this.y1 + 0.5); }
}

/* EL TANQUE: el `Process` de los dos `reverb.h`, una muestra cada vez, con el
   contexto del motor (`acc`, `prev`) en dos campos. `paso(x, g)` mete `x`
   —L + R— por `g` y deja las dos ramas en `wl` y `wr`, sin mezclar. */
class CvTanque {
  constructor(m) {
    const M = CV_MODELOS[m];
    this.M = M; this.buf = new Int16Array(M.tam); this.msk = M.tam - 1; this.esc = M.esc;
    this.L = M.lar; this.B = M.lar.map((_, k) => M.lar.slice(0, k).reduce((a, n) => a + n + 1, 0));
    this.kap = 0.625; this.klp = 0.7; this.krt = 0.5; this.prof = 1; this.fq = 0.5;
    /* Congelado, las escrituras REDONDEAN en vez de truncar: el truncado hacia
       cero del módulo quita medio escalón de media en cada una, y con el lazo
       sin pérdidas eso solo se come la cola en unos segundos. Redondeando, lo
       que se pierde y lo que se gana se compensan. */
    this.redondea = false;
    this.wl = 0; this.wr = 0;
    this.limpiar();
  }
  limpiar() {
    this.buf.fill(0); this.wp = 0; this.lp1 = 0; this.lp2 = 0; this.acc = 0; this.prev = 0;
    const sr = this.M.sr;
    this.l1 = new CvLfo(CV_F(CV_F(CV_F(this.fq) / sr) * 32));
    this.l2 = new CvLfo(CV_F(CV_F(CV_F(this.fq * 0.6) / sr) * 32));
    this.v1 = 0; this.v2 = 0;
  }
  /* La frecuencia de los LFO, en Hz; el segundo, al 60 %. */
  frec(hz) {
    if (hz === this.fq) return;
    this.fq = hz; const sr = this.M.sr;
    this.l1.retono(CV_F(CV_F(CV_F(hz) / sr) * 32));
    this.l2.retono(CV_F(CV_F(CV_F(hz * 0.6) / sr) * 32));
  }
  rd(o) { return this.buf[(this.wp + o) & this.msk] / this.esc; }
  wr16(o) {
    const v = CV_F(this.acc * this.esc);
    const q = this.redondea ? (v < 0 ? -Math.round(-v) : Math.round(v)) : Math.trunc(v);
    this.buf[(this.wp + o) & this.msk] = q < -32768 ? -32768 : q > 32767 ? 32767 : q;
  }
  // `Read(d TAIL, s)`
  cola(k, s) { const v = this.rd(this.B[k] + this.L[k] - 1); this.prev = v; this.acc = CV_F(this.acc + CV_F(v * s)); }
  // `WriteAllPass(d, s)`: `Write(d, 0, s)` y lo último leído
  pasa(k, s) { this.wr16(this.B[k]); this.acc = CV_F(CV_F(this.acc * s) + this.prev); }
  // `Interpolate(d, off, lfo, amp, s)`
  /* Las lecturas moduladas, por la Profundidad. Hasta 1, las del módulo tal cual.
     Por encima, el emborronado no pasa de 10 + 88 —la escritura que lo alimenta está
     en la 100 y la lectura toma esa muestra y la siguiente— y los retardos largos
     ganan recorrido por abajo, con el techo del módulo: si no, a 1,5 el emborronado
     leía lo recién escrito y el lazo crecía sin fin, y los retardos se salían de su
     línea. Se rehace sólo cuando la Profundidad cambia. */
  profundidad(pr) {
    const M = this.M, ex = Math.max(0, pr - 1);
    this.prA = pr;
    this.amE = CV_F(Math.min(M.emb * pr, CV_EMB_TOPE));
    this.amD2 = CV_F(M.a2 * pr); this.bD2 = M.d2 - M.a2 * ex;
    this.amD1 = CV_F(M.a1 * pr); this.bD1 = M.d1 - M.a1 * ex;
  }
  interp(k, off, lfo, amp, s) {
    off = CV_F(off + CV_F(amp * lfo));
    const oi = Math.trunc(off), fr = CV_F(off - oi), b = this.B[k];
    const a = this.rd(oi + b), c = this.rd(oi + b + 1);
    const x = CV_F(a + CV_F(CV_F(c - a) * fr));
    this.prev = x; this.acc = CV_F(this.acc + CV_F(x * s));
  }
  /* (8-dic-2026) Uno por rama y con su campo por nombre: con `this[z]` el
     número iba al montón, dos por muestra y por vía. */
  lp1p() { const s = CV_F(this.lp1 + CV_F(this.klp * CV_F(this.acc - this.lp1))); this.lp1 = s; this.acc = s; }
  lp2p() { const s = CV_F(this.lp2 + CV_F(this.klp * CV_F(this.acc - this.lp2))); this.lp2 = s; this.acc = s; }
  paso(x, g) {
    const M = this.M, kap = this.kap, krt = this.krt, pr = this.prof;
    if (pr !== this.prA) this.profundidad(pr);
    // `engine_.Start`: el puntero baja, y los LFO avanzan una vez cada 32
    if (--this.wp < 0) this.wp += M.tam;
    this.acc = 0; this.prev = 0;
    if ((this.wp & 31) === 0) { this.v1 = this.l1.next(); this.v2 = this.l2.next(); }
    else { this.v1 = this.l1.valor(); this.v2 = this.l2.valor(); }
    // el emborronado del primer paso-todo, dentro de su propio lazo
    this.interp(0, 10, this.v1, this.amE, 1);
    this.wr16(this.B[0] + 100); this.acc = CV_F(this.acc * 0);
    this.acc = CV_F(this.acc + CV_F(CV_F(x) * g));
    for (let k = 0; k < 4; k++) { this.cola(k, kap); this.pasa(k, -kap); }
    const apout = this.acc;
    // la rama de la izquierda: del2 → paso bajo → dap1a → dap1b → del1
    this.acc = apout;
    this.interp(9, this.bD2, this.v2, this.amD2, krt);
    this.lp1p();
    this.cola(4, -kap); this.pasa(4, kap);
    this.cola(5, kap); this.pasa(5, -kap);
    this.wr16(this.B[6]); this.acc = CV_F(this.acc * M.esc2);
    this.wl = this.acc;
    // la de la derecha: del1 → paso bajo → dap2a → dap2b → del2
    this.acc = apout;
    if (M.d1) this.interp(6, this.bD1, this.v1, this.amD1, krt);
    else this.cola(6, krt);
    this.lp2p();
    this.cola(7, kap); this.pasa(7, -kap);
    this.cola(8, -kap); this.pasa(8, kap);
    this.wr16(this.B[9]); this.acc = CV_F(this.acc * M.esc2);
    this.wr = this.acc;
  }
}

/* UNA VÍA: el tanque de un modelo a su frecuencia, con lo que hace falta para
   llegar a él desde la del proyecto y volver. La conversión es la de
   PeakDrums (`pkdTablaSRC`: sinc con ventana de Blackman, 512 fases
   interpoladas): de ida, la entrada mono a la frecuencia del modelo; de
   vuelta, las dos ramas a la del proyecto, `D` muestras del modelo por
   detrás, que es lo que tarda en estar todo lo que la vuelta necesita.
   Con la misma frecuencia a los dos lados, el tanque va muestra a muestra. */
class CvVia {
  constructor(m, sr) {
    this.m = m; this.T = new CvTanque(m); const ns = CV_MODELOS[m].sr;
    this.directo = Math.abs(ns - sr) < 0.5;
    if (!this.directo) {
      this.pd = sr / ns;
      const a = pkdTablaSRC(this.pd), b = pkdTablaSRC(1 / this.pd);
      this.ta = a.t; this.Ta = a.taps; this.ha = a.half;
      this.tb = b.t; this.Tb = b.taps; this.hb = b.half;
      this.N = 8192; this.Mk = 8191;
      this.ri = new Float32Array(this.N);
      this.rl = new Float32Array(this.N); this.rr = new Float32Array(this.N);
      this.D = Math.ceil(this.hb + this.ha / this.pd) + 3;
    }
    this.lat = this.directo ? 0 : this.D * this.pd;      // en muestras del proyecto
    this.limpiar();
    this.g = 0; this.gw = 0;                             // envío y ganancia de lo mojado, deslizados
    this.despierto = false; this.calla = 0;
    /* (6w) Las rampas de la celda de 128 en curso (ver CloudverbProcessor):
       el envío, de `gc0` a `gc1`, y lo mojado, con lo acumulado (`gcur`,
       `wcur`) y su paso; `wc`, lo escrito al empezar la celda; `pc`, el pico
       de la celda. `cel` en falso: sin celda empezada (dormida, o despierta a
       mitad de una). */
    this.cel = false; this.gc0 = 0; this.gc1 = 0; this.gcur = 0; this.gd = 0; this.wcur = 0; this.wd = 0; this.wc = 0; this.pc = 0;
  }
  limpiar() {
    this.T.limpiar();
    if (!this.directo) {
      this.ri.fill(0); this.rl.fill(0); this.rr.fill(0);
      this.wi = 0; this.j = 0; this.rN = -this.D;
    }
  }
  /* Lo que el modelo hace con la Mezcla y el Tiempo: el envío al tanque, lo
     seco y lo mojado. Clouds: `in_out += (wet - in_out) * amount`, con la
     entrada por 0,2. Beads: su `Process`, con la Mezcla en la curva doble
     del envío y la ganancia de entrada según el tiempo. */
  leyes(mix, krt) {
    if (this.m === 0) return [0.2, 1 - mix, mix];
    const ig = 0.2 * (1 - 0.333 * krt), s = mix * (2 - mix);
    return [s * (2 - s) * ig, (1 - mix) * (1 + mix), 0.4 / ig];
  }
  /* `x`: n muestras mono a la frecuencia del proyecto (ya con el pre-delay),
     desde `o`; el envío en recta en la celda de 128 (`gc0 → gc1`, por
     `gcur`/`gd`; con un bloque de 128, en el bloque, como antes). Deja lo
     mojado en `oL`/`oR` desde `o`, sin la ganancia de salida. */
  bloque(x, o, n, oL, oR) {
    const T = this.T;
    if (this.directo) {
      let g = this.gcur; const dg = this.gd;
      for (let i = o; i < o + n; i++) { g += dg; T.paso(x[i], CV_F(g)); oL[i] = T.wl; oR[i] = T.wr; }
      this.gcur = g;
      return;
    }
    const Mk = this.Mk, ri = this.ri, rl = this.rl, rr = this.rr, pd = this.pd;
    const ta = this.ta, Ta = this.Ta, ha = this.ha, tb = this.tb, Tb = this.Tb, hb = this.hb;
    const w0 = this.wc, g0 = this.gc0, g1 = this.gc1;
    for (let i = 0; i < n; i++) ri[(this.wi + i) & Mk] = x[o + i];
    this.wi += n;
    /* De ida: cada muestra del modelo, en cuanto el sinc tiene su entrada. El
       envío se interpola por dónde cae en el bloque. */
    for (;;) {
      const p = this.j * pd, i0 = Math.floor(p);
      if (i0 + ha >= this.wi) break;
      const ph = (p - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0, b0 = f0 * Ta, b1 = b0 + Ta;
      let s = 0;
      for (let t = 0; t < Ta; t++) s += ri[(i0 - ha + 1 + t) & Mk] * (ta[b0 + t] + (ta[b1 + t] - ta[b0 + t]) * fr);
      const u = Math.max(0, Math.min(1, (p - w0) / 128));
      T.paso(s, CV_F(g0 + (g1 - g0) * u));
      const q = this.j & Mk; rl[q] = T.wl; rr[q] = T.wr;
      this.j++;
    }
    /* De vuelta: cada muestra del proyecto, `D` muestras del modelo atrás. */
    const paso = 1 / pd;
    for (let i = o; i < o + n; i++) {
      const p = this.rN, i0 = Math.floor(p);
      const ph = (p - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0, b0 = f0 * Tb, b1 = b0 + Tb;
      let sl = 0, sr = 0;
      for (let t = 0; t < Tb; t++) {
        const c = tb[b0 + t] + (tb[b1 + t] - tb[b0 + t]) * fr, q = (i0 - hb + 1 + t) & Mk;
        sl += rl[q] * c; sr += rr[q] * c;
      }
      oL[i] = sl; oR[i] = sr;
      this.rN += paso;
    }
  }
}

class CloudverbProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = {
      mod: 0, t: 0.65, amo: 0.4, dif: 0.7, mix: 0.26, pre: 0, psy: 0, pdv: 3,
      mpr: 1, mfr: 0.5, anc: 1, frz: 0, out: 0, bpm: 120
    };
    const q = o && o.processorOptions && o.processorOptions.p;
    if (q) for (const k in q) if (k in this.p) this.p[k] = +q[k];
    const sr = sampleRate;
    this.V = [new CvVia(0, sr), new CvVia(1, sr)];
    let N = 1; while (N < CV_PRE_MAX * sr + 8) N <<= 1;
    this.PN = N; this.PM = N - 1;
    this.pre = [new Float32Array(N), new Float32Array(N)];
    this.pw = 0;
    this.x = [new Float32Array(128), new Float32Array(128)];
    this.wL = new Float32Array(128); this.wR = new Float32Array(128);
    this.aL = new Float64Array(128); this.aR = new Float64Array(128);
    /* El limitador de Beads, con sus tiempos de 48 kHz llevados a esta. */
    this.pk = 0.5; this.pkl = 0.5;
    this.kA = 1 - Math.pow(0.9, 48000 / sr); this.kB = 1 - Math.pow(0.5, 48000 / sr);
    this.kD = 1 - Math.pow(1 - 1 / (48000 * 4), 48000 / sr);
    this.ini = false; this.quieto = 0;
    this.port.onmessage = e => {
      const m = e.data; if (!m) return;
      if (m.t === 'p' && m.k in this.p) this.p[m.k] = +m.v;
    };
  }
  /* El pre-delay que se pide, en segundos. AL TEMPO, la figura por el tempo,
     a la mitad mientras no quepa. */
  preSeg() {
    const P = this.p;
    if (+P.psy > 0.5) {
      const i = Math.max(0, Math.min(CV_DIV.length - 1, Math.round(+P.pdv) || 0));
      let t = CV_DIV[i] * 60 / Math.max(5, +P.bpm || 120);
      while (t > CV_PRE_MAX) t /= 2;
      return t;
    }
    return Math.max(0, Math.min(CV_PRE_MAX, +P.pre || 0));
  }
  limpiar() {
    this.V.forEach(v => { v.limpiar(); v.despierto = false; v.calla = 0; });
    this.pre[0].fill(0); this.pre[1].fill(0); this.pk = 0.5; this.pkl = 0.5;
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length, sr = sampleRate, P = this.p;
    const inp = inputs[0], hay = !!(inp && inp.length && inp[0]);
    const iL = hay ? inp[0] : null, iR = hay ? (inp[1] || inp[0]) : null;
    if (this.x[0].length < n) {
      this.x = [new Float32Array(n), new Float32Array(n)];
      this.wL = new Float32Array(n); this.wR = new Float32Array(n);
      this.aL = new Float64Array(n); this.aR = new Float64Array(n);
    }
    const act = Math.round(+P.mod) ? 1 : 0, frz = +P.frz > 0.5;
    const mix = Math.max(0, Math.min(1, +P.mix)), krtK = Math.max(0, Math.min(0.99, +P.t));
    const klpK = 1 - Math.max(0, Math.min(0.95, +P.amo)), kap = Math.max(0, Math.min(0.9, +P.dif));
    /* Sin entrada y sin cola, nada que calcular. */
    let suena = false;
    if (hay) for (let j = 0; j < n; j++) if (iL[j] !== 0 || iR[j] !== 0) { suena = true; break; }
    if (suena) this.quieto = 0; else this.quieto += n;
    if (!suena && this.quieto > 0.1 * sr && !this.V[0].despierto && !this.V[1].despierto) {
      for (let c = 0; c < nc; c++) out[c].fill(0);
      return true;
    }
    /* Al despertar, el envío y el mojado ya en su sitio: dormido, el bloque
       sale antes de llegar a las vías y nadie los ha seguido. */
    if (suena && !this.V[act].despierto) {
      const V = this.V[act], ly = V.leyes(mix, krtK);
      V.despierto = true; V.g = frz ? 0 : ly[0]; V.gw = ly[2];
      V.T.krt = CV_F(frz ? 1 : krtK); V.T.klp = CV_F(frz ? 1 : klpK); V.T.kap = CV_F(kap);
    }
    /* (6w) LAS RAMPAS, POR CELDA DE 128. Lo seco, la salida, el ancho, el
       envío y lo mojado de cada vía se acercan a su valor con 20 ms, en recta
       dentro de cada celda contada desde la trama 0, y el tanque cambia sus
       coeficientes al empezarla: con 128, como antes por bloque; con 64 (la
       app), lo mismo que exportado. El primer bloque, de golpe. Lo que se
       decide por el pico de una vía (vaciarla callada), al acabar la celda. */
    const fT = currentFrame, a = 1 - Math.exp(-128 / (0.02 * sr));
    const lyA = this.V[act].leyes(mix, krtK);
    const tDry = lyA[1], tOg = Math.pow(10, (+P.out || 0) / 20), tAn = Math.max(0, Math.min(CV_ANCHO_MAX, +P.anc));
    // la entrada: L + R al pre-delay, y para Beads, por su limitador
    const pd = this.preSeg() * sr, PM = this.PM, pc = this.pre[0], pb = this.pre[1];
    if (!this.ini) this.pds = this.V.map(v => Math.max(0, pd - v.lat));
    const kP = 1 - Math.exp(-1 / (0.05 * sr));
    for (let j = 0; j < n; j++) {
      const l = hay ? iL[j] : 0, r = hay ? iR[j] : 0;
      const pkx = Math.min(40, Math.max(Math.abs(l), Math.abs(r)));
      let e = pkx - this.pk; this.pk += (e > 0 ? this.kA : this.kD) * e;
      e = this.pk - this.pkl; this.pkl += (e > 0 ? this.kB : this.kD) * e;
      const gl = this.pkl <= 0.9 ? 1 : 0.9 / this.pkl;
      const w = (this.pw + j) & PM;
      pc[w] = l + r; pb[w] = (l + r) * gl;
      for (let v = 0; v < 2; v++) {
        const obj = Math.max(0, pd - this.V[v].lat);
        this.pds[v] += (obj - this.pds[v]) * kP;
        const d = this.pds[v], di = Math.floor(d), fr = d - di, buf = v ? pb : pc;
        const x0 = buf[(this.pw + j - di) & PM], x1 = buf[(this.pw + j - di - 1) & PM];
        this.x[v][j] = x0 + (x1 - x0) * fr;
      }
    }
    this.pw = (this.pw + n) & PM;
    const aL = this.aL, aR = this.aR, oL = out[0], oR = nc > 1 ? out[1] : null;
    let malo = false;
    for (let s0 = 0, s1; s0 < n; s0 = s1) {
      const ph = (fT + s0) % 128, nuevaC = ph === 0 || !this.ini;
      s1 = Math.min(n, s0 + 128 - ph);
      const m = s1 - s0, finC = (fT + s1) % 128 === 0, cid = Math.floor((fT + s0) / 128);
      if (!nuevaC && cid !== this.cid) {
        /* a mitad de una celda que no se empezó (los bloques de antes salieron
           callados, sin llegar aquí): lo de ahora, quieto hasta acabarla */
        this.cdr = this.dry; this.cog = this.og; this.can = this.an; this.ddr = 0; this.dog = 0; this.dan = 0; this.csu = false;
      }
      this.cid = cid;
      if (nuevaC) {
        const k = this.ini ? a : 1;
        const d0 = this.ini ? this.dry : tDry, o0 = this.ini ? this.og : tOg, n0 = this.ini ? this.an : tAn;
        this.dry = d0 + (tDry - d0) * k; this.og = o0 + (tOg - o0) * k; this.an = n0 + (tAn - n0) * k;
        this.cdr = d0; this.cog = o0; this.can = n0;
        this.ddr = (this.dry - d0) / 128; this.dog = (this.og - o0) / 128; this.dan = (this.an - n0) / 128;
        this.csu = false;
      }
      if (!this.csu && hay) for (let j = s0; j < s1; j++) if (iL[j] !== 0 || iR[j] !== 0) { this.csu = true; break; }
      for (let j = s0; j < s1; j++) { aL[j] = 0; aR[j] = 0; }
      // las dos vías
      for (let v = 0; v < 2; v++) {
        const V = this.V[v];
        const suyo = v === act, fz = suyo && frz;
        const ly = V.leyes(mix, krtK);
        const gObj = suyo && !fz ? ly[0] : 0, wObj = ly[2];
        /* Dormida, su envío, su mojado y su tanque siguen al mando: al
           despertar con un golpe, el golpe entra entero y con la cola puesta,
           no en una rampa desde lo de antes. */
        if (!V.despierto) { V.g = gObj; V.gw = wObj; V.T.krt = CV_F(krtK); V.T.klp = CV_F(klpK); V.T.kap = CV_F(kap); V.cel = false; continue; }
        const T = V.T;
        if (nuevaC || !V.cel) {
          /* al empezar la celda (o al despertar a mitad de una: lo de ahora, quieto hasta acabarla) */
          const enC = nuevaC, k = this.ini ? a : 1;
          const g0 = this.ini ? V.g : gObj, g1 = enC ? g0 + (gObj - g0) * k : g0;
          const w0 = this.ini ? V.gw : wObj, w1 = enC ? w0 + (wObj - w0) * k : w0;
          V.gc0 = g0; V.gc1 = g1; V.gcur = g0; V.gd = (g1 - g0) / 128; V.wc = V.wi;
          V.wcur = w0; V.wd = (w1 - w0) / 128; V.g = g1; V.gw = w1;
          if (enC) {
            const kr = fz ? 1 : krtK, kl = fz ? 1 : klpK;
            T.krt = CV_F(this.ini ? T.krt + (kr - T.krt) * a : kr);
            T.klp = CV_F(this.ini ? T.klp + (kl - T.klp) * a : kl);
            /* Congelado, a 1 de verdad: el deslizamiento sólo se acerca. */
            if (fz && T.krt > 0.999) T.krt = 1;
            if (fz && T.klp > 0.999) T.klp = 1;
            T.kap = CV_F(this.ini ? T.kap + (kap - T.kap) * a : kap);
          }
          V.pc = 0; V.cel = true;
        }
        T.redondea = fz;
        T.prof = CV_F(Math.max(0, Math.min(2, +P.mpr)));
        T.frec(Math.max(0.05, Math.min(5, +P.mfr || 0.5)));
        V.bloque(this.x[v], s0, m, this.wL, this.wR);
        let pico = V.pc, w = V.wcur;
        const dw = V.wd;
        for (let j = s0; j < s1; j++) {
          w += dw;
          const l = this.wL[j], r = this.wR[j];
          aL[j] += l * w; aR[j] += r * w;
          const mm = Math.abs(l) + Math.abs(r); if (mm > pico) pico = mm;
        }
        V.wcur = w; V.pc = pico;
        /* Despierto mientras se oiga —o mientras sea el que suena y entre
           algo, o esté congelado—. Una vez callado medio segundo, se vacía. */
        if (finC) {
          if (pico > 1e-6 || fz || (suyo && this.csu)) V.calla = 0;
          else if ((V.calla += 128) > 0.5 * sr) { V.limpiar(); V.despierto = false; V.g = 0; V.calla = 0; V.cel = false; }
          V.pc = 0;
        }
      }
      /* La mezcla: lo seco, lo mojado con su ancho, la salida. El Ancho escala sólo
         la DIFERENCIA (S) y deja la suma (M) quieta: de 0 —mono— a 2, el doble de
         diferencia. Así lo que suena en mono es el mismo a cualquier Ancho, y por
         encima de 1 lo que crece es el estéreo (con colas casi descorreladas, unos
         4 dB a 2, y la correlación negativa). No se compensa: bajaría el mono. */
      let dr = this.cdr, og = this.cog, an = this.can;
      const dd = this.ddr, dO = this.dog, dA = this.dan;
      for (let j = s0; j < s1; j++) {
        dr += dd; og += dO; an += dA;
        const l = hay ? iL[j] : 0, r = hay ? iR[j] : 0;
        const M = 0.5 * (aL[j] + aR[j]), S = 0.5 * (aL[j] - aR[j]) * an;
        const yl = (l * dr + M + S) * og, yr = (r * dr + M - S) * og;
        if (yl !== yl || yr !== yr) malo = true;
        oL[j] = yl; if (oR) oR[j] = yr;
      }
      this.cdr = dr; this.cog = og; this.can = an;
      this.ini = true;
    }
    for (let c = 2; c < nc; c++) out[c].set(oL);
    if (malo) { this.limpiar(); for (let c = 0; c < nc; c++) out[c].fill(0); }
    return true;
  }
}
registerProcessor('cloudverb-proc', CloudverbProcessor);



