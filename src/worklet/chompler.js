/* ============================================================================
   CHOMPLER · la cadena de efectos de CHOMPI TAPE
   Port del firmware TAPE del CHOMPI (CHOMPI Club, MIT), `DSPEngine::ApplyFx` y
   la salida de `Process`, en su orden: bloqueador de continua → filtro DJ —un
   solo mando: por debajo de la mitad cierra un paso bajo y por encima abre un
   paso alto— → saturación con su compensación de nivel → warble, el lloro de
   una cinta que se mueve a golpes de azar → retardo ping-pong de 16 bits →
   reverb → compresor final. La VARITA —el cuarto mando del aparato— mueve a la
   vez la reverb y la realimentación del retardo; con la opción PARTIDA, la
   mitad izquierda es retardo y la derecha reverb.
   El filtro y la línea de retardo derivan del DSP de Electrosmith (MIT). La
   reverb es la de Rings, sobre el motor de efectos de Plaits, de Émilie Gillet
   (MIT): la topología de Griesinger del artículo de Dattorro, en 16 bits.
   Comprobado contra el código original compilado: `_pruebas/chompler/`.

   Copyright (c) 2026 CHOMPI Club

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE.

   La reverb y el motor de efectos (Rings, Plaits, stmlib):
   Copyright 2014, 2015 Emilie Gillet. Author: Emilie Gillet
   (emilie.o.gillet@gmail.com). Mismo permiso, bajo la licencia MIT de arriba.
   ========================================================================== */
const CH_SR_REF = 48000;
/* Donde el redondeo decide —el azar del warble, los tiempos de las líneas y la
   fase de los LFO de la reverb—, las cuentas van en coma flotante de 32 bits
   como en el aparato: si no, una muestra truncada a 16 bits cae al otro lado
   de vez en cuando y la realimentación lo arrastra. */
const CH_F = Math.fround;
const chSoftLimit = x => x * (27 + x * x) / (27 + 9 * x * x);
const chSoftClip = x => x < -3 ? -1 : x > 3 ? 1 : chSoftLimit(x);
const chF2s16 = x => { x = x <= -1 ? -1 : x > 1 ? 1 : x; return Math.trunc(x * 32767); };
const CH_S162F = 3.0517578125e-05;

/* `BasicMMF`: un filtro de dos polos con realimentación, en paso bajo o alto. */
class ChMmf {
  constructor(alto) { this.alto = alto; this.f = 0.5; this.res = 0.5; this.b0 = 0; this.b1 = 0; this.fb = 0; this.calc(); }
  calc() { this.fb = this.res + this.res / (1 - this.f); }
  frec(f) { this.f = f; this.calc(); }
  reso(r) { this.res = r; this.calc(); }
  paso(x) {
    this.b0 += this.f * (x - this.b0 + this.fb * (this.b0 - this.b1));
    this.b1 += this.f * (this.b0 - this.b1);
    return this.alto ? x - this.b0 : this.b1;
  }
}
/* `DjFilter`: un paso bajo y un paso alto en serie que se abren con UN mando. */
class ChDj {
  constructor() {
    this.ll = new ChMmf(false); this.rl = new ChMmf(false); this.lh = new ChMmf(true); this.rh = new ChMmf(true);
    for (const f of [this.ll, this.rl]) { f.frec(0.99); f.reso(0.6); }
    for (const f of [this.lh, this.rh]) { f.frec(0); f.reso(0.6); }
    this.cut = 0.5; this.res = 0; this.lp = 0; this.lpT = 0; this.hp = 0; this.hpT = 0;
    this.control(0.5); this.lp = this.lpT; this.hp = this.hpT;
  }
  control(c) {
    this.cut = c;
    let l = Math.min(0.99, Math.max(0, 0.01 + c * 2)); this.lpT = l * l * l;
    let h = Math.min(1, Math.max(0, c * 1.9 - 1)); this.hpT = h * h * h;
  }
  /* `reso`, `frec` y `paso` de los cuatro ChMmf van escritos aquí dentro, con
     las mismas cuentas en el mismo orden (29-nov-2026): se llaman en cada
     muestra, V8 no los insertaba en línea y cada número que cruzaba la
     llamada se guardaba en el montón. */
  reso(r) {
    r *= 0.95; this.res = r;
    const a = this.ll, b = this.rl, c = this.lh, d = this.rh;
    a.res = r; a.fb = a.res + a.res / (1 - a.f); b.res = r; b.fb = b.res + b.res / (1 - b.f);
    c.res = r; c.fb = c.res + c.res / (1 - c.f); d.res = r; d.fb = d.res + d.res / (1 - d.f);
  }
  paso(o) {
    this.lp += 0.0002 * (this.lpT - this.lp); this.hp += 0.0002 * (this.hpT - this.hp);
    const a = this.ll, b = this.rl, c = this.lh, d = this.rh, lp = this.lp, hp = this.hp;
    a.f = lp; a.fb = a.res + a.res / (1 - a.f); b.f = lp; b.fb = b.res + b.res / (1 - b.f);
    c.f = hp; c.fb = c.res + c.res / (1 - c.f); d.f = hp; d.fb = d.res + d.res / (1 - d.f);
    /* El aparato sube aquí la resonancia del paso alto cuando pasa de 0,8; no pasa
       nunca —con el mando al tope llega a 0,729— y la rama se queda fuera. */
    let x = o[0];
    a.b0 += a.f * (x - a.b0 + a.fb * (a.b0 - a.b1)); a.b1 += a.f * (a.b0 - a.b1); x = a.alto ? x - a.b0 : a.b1;
    c.b0 += c.f * (x - c.b0 + c.fb * (c.b0 - c.b1)); c.b1 += c.f * (c.b0 - c.b1); o[0] = c.alto ? x - c.b0 : c.b1;
    x = o[1];
    b.b0 += b.f * (x - b.b0 + b.fb * (b.b0 - b.b1)); b.b1 += b.f * (b.b0 - b.b1); x = b.alto ? x - b.b0 : b.b1;
    d.b0 += d.f * (x - d.b0 + d.fb * (d.b0 - d.b1)); d.b1 += d.f * (d.b0 - d.b1); o[1] = d.alto ? x - d.b0 : d.b1;
  }
}
/* `Warble`: cada tanto, con una probabilidad que da el mando, el retardo de una
   línea corta se va a otro sitio entre 100 y 980 muestras, despacio. El azar es
   el generador congruente del aparato, con su semilla de encendido: una
   exportación repite. */
class ChWarble {
  constructor() {
    this.r = 1; this.lin = [new Float32Array(1024), new Float32Array(1024)]; this.wp = 0;
    this.lend = 0; this.l = 0; this.coef = 0; this.frecC = 0; this.mix = 0; this.mixT = 0;
  }
  azar() { this.r = ((Math.imul(1103515245, this.r) + 12345) >>> 0) & 0x7fffffff; return this.r; }
  freq(v) { this.mixT = CH_F(v); this.frecC = CH_F(CH_F(CH_F(v) * 30) + CH_F(0.1)); }
  paso(o) {
    const DV = 4.656612873077392578125e-10, ONE = CH_F(2.082725e-5);
    if (CH_F(CH_F(this.azar()) * DV) < CH_F(ONE * this.frecC)) {
      this.lend = CH_F(100 + CH_F(CH_F(CH_F(this.azar()) * DV) * 880));
      this.coef = CH_F(CH_F(CH_F(this.azar()) * DV) * 0.0001);
    }
    this.l = CH_F(this.l + CH_F(this.coef * CH_F(this.lend - this.l)));
    const L = this.lin[0], R = this.lin[1], wp = this.wp;
    L[wp] = o[0]; R[wp] = o[1];
    this.wp = (wp + 1023) & 1023;
    let d = Math.trunc(this.l); const fr = CH_F(this.l - d); if (d > 1023) d = 1023;
    const i0 = (this.wp + d) & 1023, i1 = (this.wp + d + 1) & 1023;
    this.mix = CH_F(this.mix + CH_F(CH_F(0.001) * CH_F(this.mixT - this.mix)));
    o[0] = this.mix * ((L[i0] + (L[i1] - L[i0]) * fr) - o[0]) + o[0];
    o[1] = this.mix * ((R[i0] + (R[i1] - R[i0]) * fr) - o[1]) + o[1];
  }
}
/* La reverb de Rings: `FxEngine` de 32768 palabras de 16 bits. */
const CH_RV_LEN = [150, 214, 319, 527, 2182, 2690, 4501, 2525, 2197, 6312];
const CH_RV_BASE = CH_RV_LEN.map((_, k) => CH_RV_LEN.slice(0, k).reduce((a, n) => a + n + 1, 0));
const CH_TWOPI = CH_F(2 * 3.1415927410125732421875);
class ChRev {
  constructor(sr) {
    this.buf = new Int16Array(32768); this.wp = 0;
    this.ph = [0, 0]; this.fq = [CH_F(0.5 / sr), CH_F(0.3 / sr)];
    this.lp = 0.7; this.dif = 0.625; this.amt = 0; this.gain = 0.3; this.time = 0; this.lp1 = 0; this.lp2 = 0;
    this.acc = 0; this.prev = 0;
  }
  // `Read(d TAIL)`, `Write(d, 0)`, `WriteAllPass`, `Interpolate` y `Lp` del contexto
  cola(k, s) { const v = this.buf[(this.wp + CH_RV_BASE[k] + CH_RV_LEN[k] - 1) & 32767] * 0.0000305175; this.prev = v; this.acc += v * s; }
  esc(k, s) {
    let q = Math.trunc(this.acc * 32768); q = q < -32768 ? -32768 : q > 32767 ? 32767 : q;
    this.buf[(this.wp + CH_RV_BASE[k]) & 32767] = q; this.acc *= s;
  }
  pasa(k, s) { this.esc(k, s); this.acc += this.prev; }
  interp(k, off, i, amp, s) {
    let p = CH_F(this.ph[i] + this.fq[i]); this.ph[i] = p >= 1 ? CH_F(p - 1) : p;
    off = CH_F(off + CH_F(amp * CH_F(Math.cos(CH_F(this.ph[i] * CH_TWOPI)))));
    const oi = Math.trunc(off), fr = CH_F(off - oi), b = CH_RV_BASE[k];
    const a = this.buf[(this.wp + oi + b) & 32767] * 0.0000305175, c = this.buf[(this.wp + oi + b + 1) & 32767] * 0.0000305175;
    const x = a + (c - a) * fr; this.prev = x; this.acc += x * s;
  }
  paso(o) {
    if (--this.wp < 0) this.wp += 32768;
    this.acc = 0; this.prev = 0;
    if ((this.wp & 31) === 0) for (let i = 0; i < 2; i++) { const p = CH_F(this.ph[i] + this.fq[i]); this.ph[i] = p >= 1 ? CH_F(p - 1) : p; }
    const kap = this.dif, klp = this.lp, krt = this.time, amount = this.amt;
    this.acc += (o[0] + o[1]) * this.gain;
    this.cola(0, kap); this.pasa(0, -kap);
    this.cola(1, kap); this.pasa(1, -kap);
    this.cola(2, kap); this.pasa(2, -kap);
    this.cola(3, kap); this.pasa(3, -kap);
    const apout = this.acc;
    // el lazo: del2 → lp → dap1a → dap1b → del1, y del1 → lp → dap2a → dap2b → del2
    this.acc = apout;
    this.interp(9, 6261, 1, 50, krt);
    this.lp1 += klp * (this.acc - this.lp1); this.acc = this.lp1;
    this.cola(4, -kap); this.pasa(4, kap);
    this.cola(5, kap); this.pasa(5, -kap);
    this.esc(6, 2);
    let wet = this.acc; this.acc *= 0;
    o[0] += (wet - o[0]) * amount;
    this.acc = apout;
    this.interp(6, 4460, 0, 40, krt);
    this.lp2 += klp * (this.acc - this.lp2); this.acc = this.lp2;
    this.cola(7, kap); this.pasa(7, -kap);
    this.cola(8, -kap); this.pasa(8, kap);
    this.esc(9, 2);
    wet = this.acc; this.acc *= 0;
    o[1] += (wet - o[1]) * amount;
  }
}
/* El compresor del final: el `Limiter` de stmlib, en `ProcessComp`. */
class ChComp {
  /* En el aparato `gain_` no se inicia y el pico arranca en 0,5: aquí, en 1 y
     en 0, como si llevara un rato en silencio. Con el 0,5, la primera nota de
     cada exportación salía apretada unas décimas de segundo. */
  constructor() { this.pk = 0; this.g = 1; }
  paso(x, pre, th, ra, mk) {
    const p = x * pre, a = Math.abs(p);
    this.pk += (a - this.pk > 0 ? 0.05 : 0.0002) * (a - this.pk);
    const g = this.pk <= th ? 1 : 1 / (ra * (1 + (this.pk - th)));
    this.g += (g - this.g > 0 ? 0.001 : 0.005) * (g - this.g);
    return chSoftLimit(p * this.g * mk);
  }
}
const CH_DMAX = 48128 * 2;
class ChFx {
  constructor(sr) {
    this.sr = sr;
    this.dj = new ChDj(); this.wb = new ChWarble(); this.rv = new ChRev(sr);
    this.dcL = [0, 0]; this.dcR = [0, 0];
    this.dL = new Int16Array(CH_DMAX); this.dR = new Int16Array(CH_DMAX); this.dwp = 0; this.dd = 1; this.dfr = 0;
    this.cL = new ChComp(); this.cR = new ChComp();
    this.cut = 0.5; this.cutT = 0.5; this.res = 0; this.resT = 0;
    this.sat = 1; this.satT = 1; this.env = 1; this.envT = 1;
    this.fb = 0; this.fbT = 0; this.dt = 0; this.dtT = 0; this.da = 0; this.daT = 0;
    this.ra = 0; this.raT = 0; this.rt = 0; this.rtT = 0; this.fl = 0; this.flT = 0;
    this.tiempo(0.5); this.dt = this.dtT;
    this.o = [0, 0];
  }
  // los mandos, con las curvas del aparato
  reverb(v) { this.daT = this.raT = CH_F(CH_F(1.3) * CH_F(Math.log(CH_F(CH_F(v) + 1)))); }
  realim(v) { this.fbT = CH_F(CH_F(v) * CH_F(0.9)); }
  tiempo(v) { v = CH_F(v); this.dtT = CH_F(CH_F(CH_F(0.99) * CH_F(Math.pow(v, 3))) * CH_DMAX + 450); this.rtT = CH_F(Math.min(0.97, Math.max(0.05, v))); }
  warble(v) { this.wb.freq(v); }
  filtro(v) { this.cutT = v; }
  resonancia(v) { this.resT = v; }
  saturar(v) { v = Math.log(1.7 * v + 1); this.satT = v * 13 + 1; }
  compFinal(v) { this.flT = v; }
  /* Al montar, los mandos arrancan en su sitio y no deslizándose desde cero. */
  arranca() {
    this.cut = this.cutT; this.res = this.resT; this.sat = this.satT; this.fb = this.fbT; this.dt = this.dtT;
    this.da = this.daT; this.ra = this.raT; this.rt = this.rtT; this.fl = this.flT;
    this.dj.control(this.cut); this.dj.lp = this.dj.lpT; this.dj.hp = this.dj.hpT;
  }
  /* Un bloque, en el orden del aparato: filtro, saturación y warble por muestra;
     luego el retardo; luego la reverb; y la salida. */
  bloque(L, R, n) {
    const o = this.o, dj = this.dj, wb = this.wb;
    for (let i = 0; i < n; i++) {
      this.cut += 0.001 * (this.cutT - this.cut);
      this.res += 0.001 * (this.resT - this.res);
      this.sat += 0.001 * (this.satT - this.sat);
      this.env += 0.001 * (this.envT - this.env);
      let l = L[i] * this.env, r = R[i] * this.env;
      dj.control(this.cut); dj.reso(this.res);
      const yl = l - this.dcL[0] + 0.99 * this.dcL[1]; this.dcL[0] = l; this.dcL[1] = yl;
      const yr = r - this.dcR[0] + 0.99 * this.dcR[1]; this.dcR[0] = r; this.dcR[1] = yr;
      o[0] = yl; o[1] = yr; dj.paso(o);
      const s = this.sat, gc = 1 - chSoftClip(0.4 * (s - 1)) * 0.7;
      o[0] = chSoftClip(s * o[0]) * gc; o[1] = chSoftClip(s * o[1]) * gc;
      wb.paso(o);
      L[i] = o[0]; R[i] = o[1];
    }
    const DL = this.dL, DR = this.dR;
    for (let i = 0; i < n; i++) {
      this.fb = CH_F(this.fb + CH_F(CH_F(0.001) * CH_F(this.fbT - this.fb)));
      this.dt = CH_F(this.dt + CH_F(CH_F(0.001) * CH_F(this.dtT - this.dt)));
      this.da = CH_F(this.da + CH_F(CH_F(0.001) * CH_F(this.daT - this.da)));
      let d = Math.trunc(this.dt); const fr = CH_F(this.dt - d); if (d >= CH_DMAX) d = CH_DMAX - 1;
      const vol = this.fb < 0.2 ? this.fb * 5 : 1;
      const i0 = (this.dwp + d) % CH_DMAX, i1 = (this.dwp + d + 1) % CH_DMAX;
      const sl = Math.trunc(DL[i0] + (DL[i1] - DL[i0]) * fr) * CH_S162F * vol;
      const sr = Math.trunc(DR[i0] + (DR[i1] - DR[i0]) * fr) * CH_S162F * vol;
      const ent = (L[i] + R[i]) * 0.5 + sr * Math.pow(this.fb, 0.7);
      DL[this.dwp] = chF2s16(ent); DR[this.dwp] = chF2s16(sl);
      this.dwp = (this.dwp - 1 + CH_DMAX) % CH_DMAX;
      const wet = this.fb > 0.25 ? 0.5 : 2 * this.fb, dry = this.fb > 0.83 ? 0.5 : 1 - 0.6 * this.fb;
      L[i] = L[i] * dry + sl * wet; R[i] = R[i] * dry + sr * wet;
    }
    const rv = this.rv;
    for (let i = 0; i < n; i++) {
      this.ra = CH_F(this.ra + CH_F(CH_F(0.001) * CH_F(this.raT - this.ra)));
      this.rt = CH_F(this.rt + CH_F(CH_F(0.001) * CH_F(this.rtT - this.rt)));
      rv.amt = CH_F(CH_F(this.ra * this.ra) * CH_F(0.8)); rv.time = this.rt; rv.lp = CH_F(CH_F(this.ra * CH_F(0.6)) + CH_F(0.4)); rv.dif = CH_F(this.ra * CH_F(0.6));
      o[0] = L[i]; o[1] = R[i]; rv.paso(o); L[i] = o[0]; R[i] = o[1];
    }
  }
  /* La salida de auriculares del aparato —×0,2 y el volumen general a 0,8— y el
     compresor final, que trabaja a ese nivel: se deshace al salir para que el
     compresor suene como en el aparato y el nivel lo ponga DAWning. */
  salida(L, R, n) {
    const K = 0.2 * 0.8;
    for (let i = 0; i < n; i++) {
      this.fl += 0.001 * (this.flT - this.fl);
      const c = this.fl, th = 1 / (10 * c + 4), ra = 1 + c * c * 7, mk = 0.9 + c * 0.6, pre = 7 * c + 1;
      L[i] = this.cL.paso(L[i] * K, pre, th, ra, mk);
      R[i] = this.cR.paso(R[i] * K, pre, th, ra, mk);
    }
  }
}

/* ----------------------------------------------------------------------------
   CHOMPLER · la voz
   `FileSampleReader` de TAPE en su camino de memoria —el que lee la muestra que
   el aparato acaba de grabar—, que aquí es el único: DAWning tiene la muestra
   entera en el hilo de audio. Lectura con velocidad variable e interpolación
   lineal; la envolvente es el `Adsr` de DaisySP (Electrosmith, MIT) con
   sostenido 1, así que ATAQUE y CAÍDA son su ataque y su liberación; SOSTÉN
   apagado suelta la puerta en cuanto el ataque llega arriba —un disparo—.
   Entre el INICIO y el FIN la voz da la vuelta si BUCLE está puesto, con un
   fundido de 150 muestras a cada lado del salto; si no, se calla al llegar.
   Volver a disparar una voz que suena funde lo que sonaba y empieza de nuevo.
   -------------------------------------------------------------------------- */
const CH_CLICK = 150;           // kMaxClickSamps: 300 muestras de 16 bits intercaladas, 150 fotogramas
const CH_MINLAZO = 4096;        // kMinLoopLen: lo más corto que puede quedar un tramo, en fotogramas
const CH_IDLE = 0, CH_ATA = 1, CH_DEC = 2, CH_REL = 4;
/* `daisysp::Adsr`, tal cual: exponenciales hacia 1,01 en el ataque y hacia
   −0,01 en la liberación, en coma flotante de 32 bits. */
class ChAdsr {
  constructor(sr) { this.init(sr); }
  init(sr) {
    this.sr = sr; this.aSh = -1; this.aTg = 0; this.aT = -1; this.dT = -1; this.rT = -1;
    this.sus = 0.7; this.x = 0; this.g = false; this.m = CH_IDLE;
    this.aD0 = 1; this.dD0 = 1; this.rD0 = 1;
    this.ataque(0.1, 0); this.dD0 = this.cte(0.1, 'dT'); this.rD0 = this.cte(0.1, 'rT');
  }
  ataque(t, sh) {
    if (t === this.aT && sh === this.aSh) return;
    this.aT = t; this.aSh = sh;
    if (t > 0) {
      const tg = CH_F(CH_F(9 * CH_F(Math.pow(sh, 10))) + CH_F(0.3 * sh) + CH_F(1.01));
      this.aTg = tg;
      this.aD0 = CH_F(1 - CH_F(Math.exp(CH_F(CH_F(Math.log(CH_F(1 - CH_F(1 / tg)))) / CH_F(t * this.sr)))));
    } else this.aD0 = 1;
  }
  cte(t, k) {
    const ant = this[k];
    if (t === ant) return k === 'dT' ? this.dD0 : this.rD0;
    this[k] = t;
    return t > 0 ? CH_F(1 - CH_F(Math.exp(CH_F(CH_F(Math.log(1 / Math.E)) / CH_F(t * this.sr))))) : 1;
  }
  liberacion(t) { this.rD0 = this.cte(t, 'rT'); }
  reengancha() { this.m = CH_ATA; }
  vivo() { return this.m !== CH_IDLE; }
  paso(gate) {
    let out = 0;
    if (gate && !this.g) this.m = CH_ATA;
    else if (!gate && this.g) this.m = CH_REL;
    this.g = gate;
    const D0 = this.m === CH_DEC ? this.dD0 : this.m === CH_REL ? this.rD0 : this.aD0;
    const tg = this.m === CH_DEC ? this.sus : -0.01;
    if (this.m === CH_ATA) {
      this.x = CH_F(this.x + CH_F(D0 * CH_F(this.aTg - this.x))); out = this.x;
      if (out > 1) { this.x = out = 1; this.m = CH_DEC; }
    } else if (this.m === CH_DEC || this.m === CH_REL) {
      this.x = CH_F(this.x + CH_F(D0 * CH_F(tg - this.x))); out = this.x;
      if (out < 0) { this.x = out = 0; this.m = CH_IDLE; }
    }
    return out;
  }
}
/* La muestra de fábrica, `FillDefaultSample`: tres segundos de dos triángulos
   en Do4, el izquierdo un 1 % más alto, que se apagan desde el medio segundo.
   El aparato la escribe a 16 bits y a 48 kHz, y así se hace aquí. */
/* (LAS TABLAS QUE NO CAMBIAN, UNA VEZ POR ÁMBITO) La misma para todos los
   Chompler del ámbito: no depende de nada y nadie la escribe (es la `m` de
   una voz, que sólo se lee). Rehacerla eran unos 65 ms en cada reconstrucción. */
let CH_DEFECTO = null;
function chDefecto() { return CH_DEFECTO || (CH_DEFECTO = chDefectoCalc()); }
function chDefectoCalc() {
  const sr = 48000, N = 3 * sr, L = new Float32Array(N), R = new Float32Array(N);
  const TW = CH_F(2 * 3.1415927410125732421875);
  const incR = CH_F(CH_F(0.5 * 523.2511) * CH_F(TW / sr)), incL = CH_F(CH_F(CH_F(0.5 * 523.2511) * CH_F(1.01)) * CH_F(TW / sr));
  let rl = 1, rr = 0;
  for (let i = 0; i < N; i++) {
    const env = i > 24000 ? CH_F(Math.exp(CH_F(-0.00007195578 * (i - 24000)))) : 1;
    const g = i < 2000 ? CH_F(i / 2000) : 1;
    rl = CH_F(rl + incL); if (rl >= TW) rl = CH_F(rl - TW);
    rr = CH_F(rr + incR); if (rr >= TW) rr = CH_F(rr - TW);
    const tl = CH_F(CH_F(2 * Math.abs(CH_F(CH_F(rl / TW) - 0.5))) - 1), tr = CH_F(CH_F(2 * Math.abs(CH_F(CH_F(rr / TW) - 0.5))) - 1);
    L[i] = chF2s16(CH_F(CH_F(CH_F(g * 0.4) * tl) * env)) * CH_S162F;
    R[i] = chF2s16(CH_F(CH_F(CH_F(g * 0.4) * tr) * env)) * CH_S162F;
  }
  return { L, R, sr, n: N };
}
class ChVoz {
  constructor(sr) {
    this.sr = sr; this.env = new ChAdsr(sr); this.env.sus = 1; this.atT = 0.1; this.rlT = 0.1;
    this.pA = 0; this.pZ = 0;
    this.m = null;                       // la muestra: { L, R, sr, n }
    this.key = 0; this.t0 = 0;           // la tecla y cuándo empezó: para robar voces
    this.gate = false; this.trigDif = false; this.saltoDif = false;
    this.vel = 1; this.vari = 1; this.pitch = 1; this.rev = false;
    this.lazo = true; this.sost = true; this.ini = 0; this.fin = 1;
    this.g = 1; this.gT = 1; this.pl = 1; this.plT = 1; this.pr = 1; this.prT = 1;
    this.lee = 0; this.fr = 0; this.aL = 0; this.aR = 0; this.bL = 0; this.bR = 0;
    this.clk = 1; this.clkD = 0.01; this.clkClr = 0;
    this.lz = 1; this.lzD = 0.01; this.revE = 1; this.revD = 0.01; this.revW = 0;
    this.ultL = 0; this.ultR = 0;
    this.P = null; this.x2 = [0, 0]; mpeChCero(this);   // la expresión por nota (ver EXPRESIÓN POR NOTA EN LAS VOCES)
  }
  // los mandos del aparato, con sus curvas: ATAQUE y CAÍDA de 0 a 1
  ataque(v) { v = CH_F(CH_F(Math.pow(v, 3)) + CH_F(0.01)); this.atT = CH_F(CH_F(v * 20) + CH_F(0.001)); this.env.ataque(this.atT, 0); }
  caida(v) { v = CH_F(CH_F(Math.pow(v, 3)) + CH_F(0.01)); this.rlT = CH_F(CH_F(v * 4) + CH_F(0.001)); this.env.liberacion(this.rlT); }
  /* `ResetEnv`: la envolvente, de cero, con sus tiempos. */
  reinicia() { this.env.init(this.sr); this.env.sus = 1; this.env.ataque(this.atT, 0); this.env.liberacion(this.rlT); this.gate = false; }
  ganancia(v) { this.gT = CH_F(CH_F(CH_F(2 * v) * v) + CH_F(0.01)); if (!this.suena()) this.g = this.gT; }
  paneo(v) {
    v = Math.max(0, Math.min(1, v));
    this.prT = Math.min(2 * v, 1); this.plT = Math.min(2 - 2 * v, 1);
    if (!this.suena()) { this.pl = this.plT; this.pr = this.prT; }
  }
  /* INICIO y FIN, en fotogramas pares como en el aparato; si el tramo queda
     por debajo del mínimo se estira el fin, o se recoge el inicio. */
  puntos() {
    const n = this.m ? this.m.n : 0;
    let a = Math.floor(Math.min(this.ini, this.fin) * n), z = Math.floor(Math.max(this.ini, this.fin) * n);
    if (z - a < CH_MINLAZO) { z = Math.min(n, a + CH_MINLAZO); a = Math.max(0, z - CH_MINLAZO); }
    this.pA = a; this.pZ = z;
  }
  suena() { return this.env.vivo() || this.gate; }
  alInicio() { this.lee = this.rev ? this.pZ : this.pA; }
  /* `StartPlaying`, en memoria: si ya sonaba, funde y vuelve a empezar; si no,
     arranca con un fundido corto y salta al inicio en la primera muestra. */
  empieza() {
    this.puntos();
    if (this.env.vivo() && this.clkClr === 0) {
      this.trigDif = true; this.clkD = -2 / (2 * CH_CLICK); this.clkClr = 2 * CH_CLICK;
    } else if (!this.env.vivo()) {
      this.clk = 0; this.clkD = 0.01; this.clkClr = 0; this.revW = 0; this.ultL = this.ultR = 0;
      this.env.reengancha(); this.saltoDif = true; this.gate = true;
    }
    if (this.lzD < 0) this.lzD = -this.lzD;
  }
  suelta() { this.gate = false; this.trigDif = false; }
  fueraDelTramo() { return this.rev ? this.lee <= this.pA : this.lee >= this.pZ; }
  /* Un fotograma. `k` pasa de los fotogramas de la muestra a los del contexto. */
  paso(o, k) {
    const m = this.m;
    const e = this.env.paso(this.gate);
    if (this.xOn) mpeChPaso(this);
    if (this.saltoDif) { this.saltoDif = false; this.alInicio(); }
    if (this.env.m === CH_DEC && !this.sost) this.gate = false;
    this.g = CH_F(this.g + CH_F(0.001 * CH_F(this.gT - this.g)));
    this.pl = CH_F(this.pl + CH_F(0.001 * CH_F(this.plT - this.pl)));
    this.pr = CH_F(this.pr + CH_F(0.001 * CH_F(this.prT - this.pr)));
    if (this.pl < 0.01 && this.plT < 0.01) this.pl = 0;
    if (this.pr < 0.01 && this.prT < 0.01) this.pr = 0;
    let l, r;
    if (e < 0.001 && !this.trigDif) { l = this.ultL * this.revE; r = this.ultR * this.revE; }
    else {
      this.fr += this.vari * this.pitch * k * this.xt;
      if (this.fr >= 1) {
        const salto = Math.floor(this.fr); this.fr -= salto;
        for (let s = 0; s < salto; s++) {
          this.clk += this.clkD;
          if (this.clkD < 0 && (this.clk <= 0 || (e < 0.01 && this.trigDif))) {
            this.clkD = 0.004;
            if (this.trigDif) { this.env.reengancha(); this.gate = true; this.trigDif = false; }
            this.clkClr = 0; this.alInicio();
          }
          this.clk = Math.max(0, Math.min(1, this.clk));
          this.clkClr -= 2; if (this.clkClr <= 0) this.clkClr = 0;
          this.lz += this.lzD;
          if (this.lz < 0) { this.lz = 0; this.lzD = Math.abs(this.lzD); if (this.lazo) this.alInicio(); }
          this.lz = Math.max(0, Math.min(1, this.lz));
          this.revE += this.revD; if (this.revE < 0) this.revD = Math.abs(this.revD);
          this.revE = Math.max(0, Math.min(1, this.revE));
          this.revW = this.revW >= 2 ? 2 : this.revW + 1;
          this.aL = this.bL; this.aR = this.bR;
          // `RamBuffer::StereoRead`: hacia delante hasta el final de la muestra, hacia atrás hasta el principio
          if (!this.rev && this.lee + 1 <= m.n) { this.bL = m.L[this.lee]; this.bR = m.R[this.lee]; this.lee++; }
          else if (this.rev && this.lee >= 1) { this.lee--; this.bL = m.L[this.lee]; this.bR = m.R[this.lee]; }
          else { this.bL = 0; this.bR = 0; }
        }
      }
      if (this.revW === 2) {
        const tl = this.aL + (this.bL - this.aL) * this.fr, tr = this.aR + (this.bR - this.aR) * this.fr;
        const a = e * this.clk * this.lz * this.revE * this.vel * this.g * this.xg;
        l = tl * a * this.pl; r = tr * a * this.pr;
        this.ultL = l; this.ultR = r;
      } else { l = this.ultL * this.revE; r = this.ultR * this.revE; }
    }
    // al final del tramo: sin bucle se calla; con bucle, el fundido de antes del salto
    if (this.fueraDelTramo() && !this.lazo && this.env.vivo()) this.reinicia();
    else if ((this.rev && this.lee <= this.pA + CH_CLICK) || (!this.rev && this.lee >= this.pZ - CH_CLICK)
      || (this.rev ? this.lee === 0 : this.lee >= m.n)) this.lzD = -2 / (2 * CH_CLICK);
    if (this.xsOn) { const x2 = this.x2; x2[0] = l; x2[1] = r; mpeChFiltro(this, x2); l = x2[0]; r = x2[1]; }
    o[0] += l; o[1] += r;
  }
}

/* ----------------------------------------------------------------------------
   CHOMPLER · el looper
   La cinta es `FileSampler` de TAPE sobre su `RamBuffer`, portados tal cual:
   16 bits intercalados, lectura a velocidad variable —el varispeed, que pasa
   por cero para dar la vuelta, con el arrastre de una cinta de verdad— y el
   doblaje escribiendo detrás del cabezal: las muestras que el cabezal deja
   atrás se escalan por la ganancia de doblaje, se les suma lo que entra
   interpolado a su sitio y vuelven a la cinta. Un fundido corto a cada lado de
   la vuelta del bucle.
   Donde el aparato desborda —una suma de más de 16 bits da la vuelta— aquí se
   recorta. El aparato la pasa después por el limitador duro de stmlib, pero ya
   metida en 16 bits nunca pasa de 1 y el limitador no hace nada: no está.
   Queda la ida y vuelta a coma flotante de antes de escribir, que come un bit
   en cada vuelta de doblaje, como en el aparato.
   Lo que no es del aparato es cuándo pasan las cosas: aquí van AL COMPÁS.
   ESTADO se aplica en la raya de compás siguiente —o en la que acaba de pasar,
   si llega hasta 150 ms tarde, con lo que entró desde la raya—; una toma dura
   los compases de LARGO; y el looper vive con el transporte: al darle a
   reproducir empieza vacío, y parado no hace nada.
   -------------------------------------------------------------------------- */
const CH_LZ_MAX = 15847424;          // kMaxRamBuffSize: muestras de 16 bits intercaladas, 165 s a 48 kHz
const CH_LENV = CH_F(0.00464);        // loop_env_dec_val: el fundido de la vuelta, ~5 ms
const chF2s16f = x => { x = CH_F(x); x = x <= -1 ? -1 : x > 1 ? 1 : x; return Math.trunc(CH_F(x * 32767)); };
/* La cinta: `FileSampler` con su `RamBuffer` dentro. Las posiciones cuentan
   muestras de 16 bits intercaladas, como en el aparato. */
class ChCinta {
  constructor() {
    this.mem = new Int16Array(0); this.cap = 0; this.len = 0; this.rh = 0; this.wh = 0;
    this.vari = 1; this.scrub = 1; this.rev = false; this.slew = true;
    this.rf = 0; this.orf = 0;
    this.fL = new Int16Array(32); this.fR = new Int16Array(32); this.fh = 0; this.fn = 0;
    this.oil = 0; this.oir = 0; this.al = 0; this.bl = 0; this.ar = 0; this.br = 0;
    this.lenv = 0; this.lenvD = CH_LENV; this.ienv = 0; this.ienvD = CH_F(0.001); this.pushback = true;
    this.dg = 1; this.dgT = 1; this.lastL = 0; this.lastR = 0; this.oldRec = false;
  }
  // `RamBuffer`
  reserva(n) { if (this.mem.length < n) { this.mem = new Int16Array(n); } this.cap = Math.min(CH_LZ_MAX, this.mem.length); }
  vacia() { this.len = this.rh = this.wh = 0; }
  ponRH(p) { if (p <= this.cap && p <= this.len) this.rh = p; }
  ponWH(p) { if (p <= this.cap && p <= this.len) this.wh = p; }
  finLectura() { return this.rh >= this.len || this.rh >= this.cap; }
  vueltaLectura() { return (this.rev && this.rh === 0) || (!this.rev && this.finLectura()); }
  quedaLectura() { return !this.rev && !this.finLectura() ? this.len - this.rh : this.rev ? this.rh : 0; }
  vueltaEscritura() { return (this.rev && this.wh === 0) || (!this.rev && (this.wh >= this.len || this.wh >= this.cap)); }
  lee() {
    const M = this.mem, nr = this.rh + 2;
    if (!this.rev && nr <= this.len && nr <= this.cap) { this.bl = M[this.rh]; this.br = M[this.rh + 1]; this.rh = nr; }
    else if (this.rev && this.rh >= 2) { this.bl = M[this.rh - 2]; this.br = M[this.rh - 1]; this.rh -= 2; }
    else { this.bl = 0; this.br = 0; }
  }
  escribe(l, r, fija) {
    const M = this.mem;
    if (!this.rev) {
      const nw = this.wh + 2;
      if (nw <= this.cap) { M[this.wh] = l; M[this.wh + 1] = r; this.wh = nw; if (fija) this.len = this.wh; }
    } else if (this.wh >= 2) { M[this.wh - 2] = l; M[this.wh - 1] = r; this.wh -= 2; }
  }
  // `FileSampler`
  alInicio() { this.ponRH(this.rev ? this.len : 0); this.ponWH(this.rev ? this.len : 0); }
  ponRev(r) {
    const cambia = r !== this.rev;
    if (cambia) { this.fn = 0; this.pushback = true; this.ponWH(this.rh); this.rev = r; }
    return cambia;
  }
  /* `IncrementDubGain`, por valor: con el looper vacío llega de golpe. */
  doblaje(v, fuerza) { this.dgT = CH_F(Math.max(0, Math.min(1, v))); if (fuerza) this.dg = this.dgT; }
  /* `PushStereoSamps`: la primera toma, a velocidad 1 y fijando el largo. */
  toma(l, r) { this.escribe(l, r, true); }
  /* `PopStereoSamps`: una muestra de cinta. Deja la salida en `o`, en 16 bits. */
  pop(inl, inr, rec, play, o) {
    if (!this.oldRec && rec) { this.ienvD = CH_F(0.001); this.fn = 0; this.pushback = true; this.ponWH(this.rh); }
    else if (!rec) this.ienvD = CH_F(-0.001);
    this.oldRec = rec;
    const target = play ? this.vari : 0;
    this.scrub = CH_F(this.scrub + CH_F(CH_F(this.slew ? 0.0001 : 0.01) * CH_F(target - this.scrub)));
    if (this.scrub < -2) this.scrub = -2; else if (this.scrub > 2) this.scrub = 2;
    if ((this.scrub < 0 && target < 0) || (this.scrub > 0 && target > 0)) {
      if (this.ponRev(this.scrub < 0)) { o[0] = this.lastL; o[1] = this.lastR; return; }
    }
    const as = Math.abs(this.scrub);
    this.orf = this.rf; this.rf = CH_F(this.rf + as);
    if (this.rf >= 1) {
      const st = Math.trunc(this.rf);
      this.rf = CH_F(this.rf - st);
      for (let s = 0; s < st; s++) {
        this.al = this.bl; this.ar = this.br;
        this.lee();
        if (this.vueltaLectura()) this.ponRH(this.rev ? this.len : 0);
        else if (this.quedaLectura() <= 480 && this.lenvD > 0) this.lenvD = -CH_LENV;
        if (!this.pushback && this.fn < 32) { const k = (this.fh + this.fn) & 31; this.fL[k] = this.al; this.fR[k] = this.ar; this.fn++; }
        this.pushback = false;
        this.lenv = CH_F(this.lenv + this.lenvD);
        const ote = (this.rev && this.rh > this.len - 50) || (!this.rev && this.rh < 50);
        if (this.lenv < 0 && ote) { this.lenv = 0; this.lenvD = CH_LENV; }
      }
      const ns = CH_F(this.fn - 1);
      let pos = CH_F(1 - this.orf);
      const delta = CH_F(1 / CH_F(CH_F(ns + this.rf) - this.orf));
      while (this.fn > 1) {
        const pl = this.fL[this.fh], pr = this.fR[this.fh]; this.fh = (this.fh + 1) & 31; this.fn--;
        let wl = Math.trunc(CH_F(pl * this.dg)), wr = Math.trunc(CH_F(pr * this.dg));
        this.ienv = CH_F(this.ienv + this.ienvD); this.ienv = this.ienv < 0 ? 0 : this.ienv > 1 ? 1 : this.ienv;
        if (rec || this.ienv > CH_F(0.01)) {
          this.dg = CH_F(this.dg + CH_F(CH_F(0.0001) * CH_F(this.dgT - this.dg)));
          const lv = CH_F(pos * delta);
          wl = Math.trunc(CH_F(wl + CH_F(CH_F(this.oil + CH_F((inl - this.oil) * lv)) * this.ienv)));
          wr = Math.trunc(CH_F(wr + CH_F(CH_F(this.oir + CH_F((inr - this.oir) * lv)) * this.ienv)));
          wl = wl > 32767 ? 32767 : wl < -32768 ? -32768 : wl;
          wr = wr > 32767 ? 32767 : wr < -32768 ? -32768 : wr;
          wl = chF2s16f(wl * CH_S162F); wr = chF2s16f(wr * CH_S162F);
          pos = CH_F(pos + 1);
          this.escribe(wl, wr, false);
          if (this.vueltaEscritura()) this.ponWH(this.rev ? this.len : 0);
        }
        /* Sin grabar, el aparato adelanta aquí el cabezal de escritura sin
           escribir. No se ve nunca: al volver a grabar, o al dar la vuelta, el
           cabezal de escritura salta al de lectura. */
      }
    }
    this.lenv = this.lenv < 0 ? 0 : this.lenv > 1 ? 1 : this.lenv;
    const tl = CH_F(this.al + CH_F((this.bl - this.al) * this.rf)), tr = CH_F(this.ar + CH_F((this.br - this.ar) * this.rf));
    this.oil = inl; this.oir = inr;
    o[0] = this.lastL = Math.trunc(CH_F(tl * this.lenv));
    o[1] = this.lastR = Math.trunc(CH_F(tr * this.lenv));
  }
}
/* El looper AL COMPÁS alrededor de la cinta: `LooperEngine` de TAPE con los
   botones cambiados por ESTADO, que se atiende en las rayas de compás. */
const CH_LZ_PARAR = 0, CH_LZ_TOCAR = 1, CH_LZ_DOBLAR = 2, CH_LZ_GRABAR = 3;
const CH_LZ_COMP = [1, 2, 4, 8];
class ChLooper {
  constructor(sr) {
    this.sr = sr; this.c = new ChCinta();
    this.req = CH_LZ_PARAR;      // lo que pide ESTADO
    this.hecho = null;           // la última petición atendida; null al arrancar el transporte
    this.nuevo = false;          // llegó una petición desde el último bloque
    this.vacio = true; this.tomando = false; this.play = false; this.rec = false;
    this.cuenta = 0; this.nComp = CH_LZ_COMP[1]; this.comp = 1; this.barras = 0; this.vueltaF = 0; this.bpbAct = 0;
    this.tr = null; this.bar = null; this.raya = -1e12;
    /* Lo que entró en los últimos 150 ms: una petición que llega tarde a su
       raya se atiende con lo que sonó desde ella. */
    this.G = Math.round(0.15 * sr); this.pre = new Int16Array(2 * this.G); this.pw = 0;
    this.env = 1; this.envT = 1;     // `fx_env_` del LooperEngine: el cambio de orden de los efectos
    this.parado = 0;                // la salida con la cinta parada se apaga en vez de quedarse en continua
    this.o = [0, 0]; this.port = null; this.dicho = ''; this.durmiendo = false;
    this.gan = 1;                   // el nivel del bucle: lo usa Chomploop
  }
  transporte(m) {
    if (m.on) { if (!this.tr) this.limpia(); this.tr = m; }
    else if (this.tr) { this.tr = null; this.limpia(); }
  }
  /* Al arrancar y al parar el transporte: vacío y sin nada pendiente de antes. */
  limpia() {
    this.vacio = true; this.tomando = false; this.play = false; this.rec = false;
    this.c.vacia(); this.c.doblaje(this.c.dgT, true); this.parado = 0;
    this.hecho = null; this.bar = null; this.raya = -1e12; this.pre.fill(0); this.cuenta = 0;
    this.avisa();
  }
  pide(v) { this.req = Math.max(0, Math.min(3, Math.round(v) || 0)); this.nuevo = true; }
  largo(v) { this.comp = Math.max(0, Math.min(3, Math.round(v) || 0)); }
  velocidad(v) { this.c.vari = CH_F(CH_F(Math.max(0, Math.min(1, v)) * 4) - 2); }
  doblaje(v) { this.c.doblaje(v, this.vacio && !this.tomando); }
  /* `FXEnvelope`: con el looper vacío no hay nada que fundir. */
  fxSale() { if (!(this.vacio && !this.tomando)) this.envT = 0; }
  /* Lo que mide el compás en curso, en muestras: con el tramo de compás en que
     cae el cabezal, que puede ser el siguiente que anunciaba el ancla. */
  barLen() { const t = this.tr; return t ? (this.bpbAct || t.bpb) * t.spb * this.sr : 0; }
  // las transiciones
  empiezaToma(d) {
    const c = this.c, N = CH_LZ_COMP[this.comp];
    c.reserva(Math.min(CH_LZ_MAX, 2 * (Math.ceil(this.barLen() * N * 1.25) + 64)));
    c.vacia(); c.rev = false; c.fn = 0; c.doblaje(c.dgT, true);
    this.tomando = true; this.vacio = false; this.play = false; this.rec = false;
    this.cuenta = 0; this.nComp = N;
    for (let k = d; k > 0; k--) { const j = (this.pw - k + this.G) % this.G; c.toma(this.pre[2 * j], this.pre[2 * j + 1]); }
  }
  /* La toma se reserva para sus compases al tempo de cuando empieza, con un
     cuarto de margen; si el tempo baja más que eso, la cinta crece, hasta el
     tope del aparato. */
  crece() {
    const c = this.c;
    if (c.cap >= CH_LZ_MAX) return false;
    const m = new Int16Array(Math.min(CH_LZ_MAX, c.cap * 2));
    m.set(c.mem.subarray(0, c.wh)); c.mem = m; c.cap = m.length;
    return true;
  }
  cierraToma() {
    this.tomando = false;
    if (!this.c.len) { this.vacio = true; return; }
    if (this.cuenta < this.nComp) this.nComp = Math.max(1, this.cuenta);
    this.c.alInicio();
  }
  arrancaCinta(d, rec) {
    const c = this.c;
    if (this.vacio) return;
    c.ponRev(c.vari < 0); c.fn = 0; c.pushback = true; c.alInicio();
    /* Una muestra leída por delante: la cinta suena con la muestra anterior a
       la que acaba de leer, y así la primera del bucle cae EN la raya. */
    c.lee();
    c.scrub = c.vari; c.rf = 0; c.lenv = 0; c.lenvD = CH_LENV;
    this.play = true; this.rec = rec; this.parado = 1; this.barras = 0; this.vueltaF = this.raya;
    const o = this.o;
    for (let k = d; k > 0; k--) { const j = (this.pw - k + this.G) % this.G; c.pop(this.pre[2 * j], this.pre[2 * j + 1], rec, true, o); }
  }
  /* Después de una toma, lo que diga ESTADO: GRABAR y TOCAR la tocan, DOBLAR
     sigue doblando, PARAR la deja callada. */
  sigue(p) {
    if (p === CH_LZ_DOBLAR) this.arrancaCinta(0, true);
    else if (p !== CH_LZ_PARAR) this.arrancaCinta(0, false);
  }
  cambia(p, d) {
    if (p === CH_LZ_GRABAR || (p === CH_LZ_DOBLAR && this.vacio)) { this.empiezaToma(d); return; }
    if (this.tomando) { this.cierraToma(); this.sigue(p); return; }
    if (p === CH_LZ_PARAR) { this.play = false; this.rec = false; return; }
    if (this.vacio) return;
    if (!this.play) this.arrancaCinta(d, p === CH_LZ_DOBLAR);
    else this.rec = p === CH_LZ_DOBLAR;
  }
  /* Un compás casi nunca mide un número entero de muestras, y el bucle mide
     las que tuvo la toma: a velocidad 1 se iría corriendo una fracción de
     muestra por vuelta. En la raya en que empieza cada vuelta el cabezal se
     vuelve a poner en su principio, donde el fundido de la vuelta deja la
     salida en nada. Sólo si la vuelta ha durado lo que mide el bucle, con dos
     muestras de margen: tras un cambio de compás o de tempo el bucle ya no
     cabe en sus compases y corre a su aire, como una cinta. */
  resincroniza() {
    const c = this.c;
    if (++this.barras % this.nComp) return;
    const dur = this.raya - this.vueltaF;
    this.vueltaF = this.raya;
    if (c.vari !== 1 || Math.abs(c.scrub - 1) > 1e-6 || Math.abs(dur - c.len / 2) > 2) return;
    c.fn = 0; c.pushback = true; c.alInicio(); c.lee(); c.rf = 0;
  }
  enRaya() {
    const p = this.req, nuevo = p !== this.hecho;
    this.hecho = p;
    if (this.play && !this.tomando) this.resincroniza();
    if (this.tomando && ++this.cuenta >= this.nComp) {
      this.cierraToma();
      if (nuevo) this.cambia(p, 0); else this.sigue(p);
    } else if (nuevo) this.cambia(p, 0);
  }
  /* ¿Hay raya de compás en el fotograma `f`? Se mira el PULSO de la última
     raya, no su número: al cambiar de compás el ancla nueva numera desde su
     tramo, y la raya del cambio es la misma para las dos. El ancla trae
     también el tramo siguiente, por si llega un pelo antes del cambio; de
     antes de su tramo no sabe nada —pasa si el cabezal salta atrás— y no dice
     nada hasta que llegue la siguiente. */
  compas(f) {
    const t = this.tr, pos = t.b + (f / this.sr - t.ct) / t.spb;
    if (pos < t.cb - 1e-9) return false;
    // pasado el cambio de compás que el ancla ya anunciaba, su rejilla
    const nue = t.cb2 != null && pos >= t.cb2 - 1e-9, cb = nue ? t.cb2 : t.cb, bpb = nue ? t.bpb2 : t.bpb;
    const rb = cb + Math.floor((pos - cb) / bpb + 1e-9) * bpb;
    this.bpbAct = bpb;
    if (this.bar === null) { this.bar = rb; return (pos - rb) * t.spb * this.sr < 1; }
    if (Math.abs(rb - this.bar) < 1e-6) return false;
    this.bar = rb; return true;
  }
  /* Dormido: sólo se siguen las rayas, para que una petición que despierte al
     instrumento sepa dónde cayó la última. Lo que entra es silencio. */
  vigila(f0, n) {
    if (!this.tr) return;
    for (let i = 0; i < n; i++) if (this.compas(f0 + i)) this.raya = f0 + i;
    if (!this.durmiendo) { this.pre.fill(0); this.durmiendo = true; }
  }
  dormible() { return !this.tr || (!this.tomando && !this.play && !this.rec && !this.nuevo && this.req === this.hecho && this.parado <= 0); }
  /* Graba lo que entra por `L`/`R` y suma el bucle a `AL`/`AR` —que por
     defecto son los mismos: Chompler lo suma a lo que suena, Chomploop puede
     sumarlo a otra parte para quitar el directo—. */
  bloque(L, R, n, f0, AL, AR) {
    if (!this.tr) return;
    AL = AL || L; AR = AR || R;
    this.durmiendo = false;
    const c = this.c, o = this.o, G = this.G, P = this.pre;
    if (this.nuevo) {
      this.nuevo = false;
      const d = f0 - this.raya;
      if (this.req !== this.hecho && this.hecho !== null && d > 0 && d <= Math.min(G, this.barLen() / 4)) { this.hecho = this.req; this.cambia(this.req, d); }
    }
    if (this.env < 0.01) this.envT = 1;
    for (let i = 0; i < n; i++) {
      if (this.compas(f0 + i)) { this.raya = f0 + i; this.enRaya(); }
      this.env = CH_F(this.env + CH_F(CH_F(0.001) * CH_F(this.envT - this.env)));
      const il = chF2s16f(L[i] * this.env), ir = chF2s16f(R[i] * this.env);
      P[2 * this.pw] = il; P[2 * this.pw + 1] = ir; this.pw = (this.pw + 1) % G;
      if (this.tomando) {
        c.toma(il, ir);
        if (c.wh >= c.cap && !this.crece()) { this.cierraToma(); this.sigue(this.req); }
      } else if (!this.vacio && (this.play || this.rec || this.parado > 0)) {
        c.pop(il, ir, this.rec, this.play, o);
        if (!this.play && Math.abs(c.scrub) < 0.05) this.parado = Math.max(0, this.parado - 0.001);
        const g = CH_S162F * this.env * this.parado * this.gan;
        AL[i] += o[0] * g; AR[i] += o[1] * g;
      }
    }
    this.avisa();
  }
  /* Al panel: qué hace y por qué compás va, sólo cuando cambia. */
  avisa() {
    if (!this.port) return;
    const e = this.tomando ? 3 : this.play ? (this.rec ? 2 : 1) : 0;
    let k = 0;
    if (this.tomando) k = this.cuenta + 1;
    else if (this.play && this.c.len) k = Math.min(this.nComp, Math.floor(this.c.rh / this.c.len * this.nComp) + 1);
    const s = e + ',' + k + ',' + this.nComp + ',' + (this.vacio ? 1 : 0) + ',' + (this.tr ? 1 : 0);
    if (s === this.dicho) return;
    this.dicho = s;
    try { this.port.postMessage({ t: 'lz', e, k, n: this.nComp, vacio: this.vacio, tr: !!this.tr }); } catch (err) { }
  }
}

/* ----------------------------------------------------------------------------
   CHOMPLER · el procesador
   Siete voces con el robo del aparato (`StartPlayback`): la tecla que ya suena
   se reaprovecha; si no, una voz que nunca tocó; si no, una callada; si no, la
   más vieja. En JAMMI todas leen la misma muestra y la nota la transporta —el
   Do4 suena a su altura—; en CUBBI las quince teclas blancas de Do3 a Do5 son
   quince ranuras, cada una con su muestra y sus mandos. La suma pasa por el
   recorte suave, la cadena de efectos, el looper —detrás de los efectos o
   delante, según ORDEN— y la salida del aparato.
   -------------------------------------------------------------------------- */
const CH_VOCES = 7;
const CH_RANURAS = 15;
const CH_BLANCAS = [0, 2, 4, 5, 7, 9, 11];
/* Nota MIDI → ranura de CUBBI: Do3 es la 1, Do5 la 15, las negras nada. */
const CH_RANURA_DE = (() => {
  const m = new Int8Array(128).fill(0); let s = 1;
  for (let n = 48; n <= 72; n++) if (CH_BLANCAS.indexOf(n % 12) >= 0) m[n] = s++;
  return m;
})();
/* Los mandos de la cadena, de los de la ficha a `ChFx`. La VARITA mueve la
   reverb y la realimentación a la vez; PARTIDA, a la izquierda del centro sólo
   el retardo y a la derecha sólo la reverb. La comparten Chompler y Chompwand. */
function chAplicarFx(fx, p) {
  const w = Math.max(0, Math.min(1, +p.var));
  if (+p.part > 0.5) { if (w < 0.5) { fx.reverb(0); fx.realim((0.5 - w) * 2); } else { fx.reverb((w - 0.5) * 2); fx.realim(0); } }
  else { fx.reverb(w); fx.realim(w); }
  fx.tiempo(Math.max(0, Math.min(1, +p.vtie)));
  fx.saturar(Math.max(0, Math.min(1, +p.lofi)));
  fx.warble(Math.max(0, Math.min(1, +p.warb)));
  fx.filtro(Math.max(0, Math.min(1, +p.fil)));
  fx.resonancia(Math.max(0, Math.min(1, +p.res)));
  fx.compFinal(Math.max(0, Math.min(1, +p.comp)));
}
const CH_VOZ_K = ['tono', 'ini', 'fin', 'ata', 'cai', 'bucle', 'sost', 'gan', 'pan'];
const CH_VOZ_DEF = { tono: 0.83, ini: 0, fin: 1, ata: 0, cai: 0, bucle: 1, sost: 1, gan: 0.704, pan: 0.5 };
/* TONO, `SetGlobalPitchFree`: el mando va de −2× a 2× con el centro parado, en
   tres tramos —de 0,01 a 0,5, de 0,5 a 1 y de 1 a 2— a cada lado; la mitad
   izquierda lee al revés. */
function chTono(v) {
  v = v < 0.5 ? (0.5 - v) * -2 : (v - 0.5) * 2;
  const inv = v < 0 ? -1 : 1, a = Math.abs(v);
  const p = a < 0.33 ? v * 1.484848 + 0.01 * inv : a < 0.66 ? (v - 0.33 * inv) * 1.515151 + 0.5 * inv : (v - 0.66 * inv) * 2.941176 + inv;
  return p;
}
class ChomplerProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { modo: 0, var: 0, vtie: 0.5, part: 0, lofi: 0, warb: 0, fil: 0.5, res: 0, comp: 0, vol: 0,
      lz: 0, lcomp: 1, lvel: 0.75, ldub: 1, lpre: 0 };
    Object.assign(this.p, CH_VOZ_DEF);
    for (let s = 1; s <= CH_RANURAS; s++) for (const k of CH_VOZ_K) this.p['c' + s + k] = CH_VOZ_DEF[k];
    this.def = chDefecto();
    this.jam = null; this.cub = new Array(CH_RANURAS + 1).fill(null);
    this.v = []; for (let i = 0; i < CH_VOCES; i++) { const v = new ChVoz(sampleRate); v.key = -1; v.slot = 0; v.P = this.p; this.v.push(v); }
    this.cuenta = 0;
    this.fx = new ChFx(sampleRate); this.listo = false;
    /* El looper, y dónde van los efectos: antes —lo de fábrica del aparato— o
       después de él. */
    this.lp = new ChLooper(sampleRate); this.lp.port = this.port; this.lp.velocidad(0.75);
    this.fxPre = true; this.fxQuiere = true;
    this.q = []; this.ids = new Map();
    this.L = new Float64Array(BLOQUE_MAX); this.R = new Float64Array(BLOQUE_MAX); this.o = [0, 0];
    this.quieto = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') this.poner(m.k, m.v);
      else if (m.t === 'muestra') this.jam = m.L ? { L: m.L, R: m.R || m.L, sr: m.sr || sampleRate, n: m.L.length } : null;
      else if (m.t === 'ranura') { if (m.s >= 1 && m.s <= CH_RANURAS) this.cub[m.s] = m.L ? { L: m.L, R: m.R || m.L, sr: m.sr || sampleRate, n: m.L.length } : null; }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'xn') this.q.push(m);
      else if (m.t === 'tr') this.lp.transporte(m);
      else if (m.t === 'panic') { this.q.length = 0; for (const v of this.v) v.reinicia(); }
    };
    this.aplicarFx();
  }
  /* Los mandos de una voz, desde las claves de JAMMI o de una ranura de CUBBI. */
  ajustar(v, pre) {
    const p = this.p, t = chTono(+p[pre + 'tono']);
    v.pitch = Math.abs(t); v.rev = t < 0;
    v.ini = Math.max(0, Math.min(1, +p[pre + 'ini'])); v.fin = Math.max(0, Math.min(1, +p[pre + 'fin']));
    v.ataque(Math.max(0, Math.min(1, +p[pre + 'ata']))); v.caida(Math.max(0, Math.min(1, +p[pre + 'cai'])));
    v.lazo = +p[pre + 'bucle'] > 0.5; v.sost = +p[pre + 'sost'] > 0.5;
    v.ganancia(Math.max(0, Math.min(1, +p[pre + 'gan']))); v.paneo(+p[pre + 'pan']);
    if (v.m) v.puntos();
  }
  poner(k, x) {
    this.p[k] = x;
    /* Una petición despierta al instrumento dormido por sí sola: con algo
       pendiente, el looper no se deja dormir. */
    if (k === 'lz') { this.lp.pide(x); return; }
    if (k === 'lcomp') { this.lp.largo(x); return; }
    if (k === 'lvel') { this.lp.velocidad(+x); return; }
    if (k === 'ldub') { this.lp.doblaje(+x); return; }
    /* `SetFxPreLooper`: los efectos se funden a cero, cambian de sitio y vuelven. */
    if (k === 'lpre') { this.fxQuiere = +x < 0.5; if (this.fxQuiere !== this.fxPre) { this.fx.envT = 0; this.lp.fxSale(); } return; }
    if (CH_VOZ_K.indexOf(k) >= 0) { if (Math.round(this.p.modo) === 0) for (const v of this.v) this.ajustar(v, ''); return; }
    const mc = /^c(\d+)(\w+)$/.exec(k);
    if (mc && CH_VOZ_K.indexOf(mc[2]) >= 0) {
      if (Math.round(this.p.modo) === 1) for (const v of this.v) if (v.slot === +mc[1]) this.ajustar(v, 'c' + mc[1]);
      return;
    }
    if (k === 'modo') { for (const v of this.v) { v.reinicia(); v.key = -1; } return; }
    this.aplicarFx();
  }
  aplicarFx() { chAplicarFx(this.fx, this.p); }
  /* `StartPlayback`: dónde cae la nota, y con qué muestra y qué mandos. */
  nota(n, vel, id) {
    const cubbi = Math.round(this.p.modo) === 1;
    let slot = 0, m;
    if (cubbi) {
      slot = CH_RANURA_DE[n & 127]; if (!slot) return;
      // una ranura vacía no suena; la 15, como en el aparato, lleva la muestra de fábrica
      m = this.cub[slot] || (slot === CH_RANURAS ? this.def : null);
      if (!m) return;
    } else m = this.jam || this.def;
    const V = this.v;
    let i = V.findIndex(v => v.key === n);
    if (i < 0) i = V.findIndex(v => !v.suena() && v.key < 0);
    if (i < 0) i = V.findIndex(v => !v.suena());
    if (i < 0) { i = 0; for (let k = 1; k < CH_VOCES; k++) if (V[k].t0 <= V[i].t0) i = k; }
    const v = V[i];
    v.t0 = ++this.cuenta; v.key = n; v.slot = slot;
    if (v.m !== m) { v.m = m; }
    this.ajustar(v, cubbi ? 'c' + slot : '');
    v.vel = Math.min(128, Math.max(1, vel + 1)) * 0.00787401;
    v.vari = cubbi ? 1 : Math.pow(2, (n - 60) / 12);
    mpeChCero(v);           // la nota nueva trae su expresión desde cero
    v.empieza();
    if (id != null) this.ids.set(id, n);
  }
  suelta(id) {
    const n = this.ids.get(id); if (n === undefined) return;
    this.ids.delete(id);
    for (const v of this.v) if (v.key === n) v.suelta();
  }
  evento(e) {
    if (e.t === 'xn') { this.expr(e); return; }
    if (e.t === 'on') this.nota(e.p, e.v, e.id); else this.suelta(e.id);
  }
  /* La expresión de una nota: sus voces son las de su tecla. */
  expr(e) {
    const n = this.ids.get(e.id); if (n === undefined) return;
    const kx = e.k === 'b' ? 'xb' : e.k === 's' ? 'xs' : e.k === 'p' ? 'xp' : null; if (!kx) return;
    for (const v of this.v) if (v.key === n) { v[kx] = +e.v || 0; v.xOn = true; if (kx === 'xs') v.xsOn = true; }
  }
  /* Un tramo sin eventos: las voces, el recorte, los efectos y la salida. */
  tramo(OL, OR, a, n) {
    const L = this.L, R = this.R, o = this.o, sr = sampleRate;
    for (let i = 0; i < n; i++) {
      o[0] = 0; o[1] = 0;
      /* Sólo las voces que suenan, como en el aparato: una callada repite su
         última muestra y sumaría una continua. */
      for (let k = 0; k < CH_VOCES; k++) { const v = this.v[k]; if (v.m && (v.suena() || v.trigDif)) v.paso(o, v.m.sr / sr); }
      L[i] = chSoftClip(o[0]); R[i] = chSoftClip(o[1]);
    }
    const fx = this.fx;
    if (this.fxPre) fx.bloque(L, R, n);
    this.lp.bloque(L, R, n, currentFrame + a);
    if (!this.fxPre) fx.bloque(L, R, n);
    fx.salida(L, R, n);
    /* La salida de auriculares y el compresor trabajan al nivel del aparato; aquí
       se deshace el ×0,16 y el nivel lo pone el VOLUMEN. */
    const g = Math.pow(10, +this.p.vol / 20) / (0.2 * 0.8);
    let pico = 0;
    for (let i = 0; i < n; i++) {
      const l = L[i] * g, r = R[i] * g; OL[a + i] = l; OR[a + i] = r;
      const x = Math.abs(l) + Math.abs(r); if (x > pico) pico = x;
    }
    return pico;
  }
  /* LA REJILLA DE 128 (29-nov-2026, fase 1 del motor nativo). Lo que se
     decidía una vez por bloque —dormirse con dos segundos de silencio, contar
     ese silencio, cambiar el ORDEN de los efectos cuando el fundido llega
     abajo— se decide ahora en celdas de 128 muestras contadas desde la trama
     0, sea cual sea el bloque: con bloques de 128 (Web Audio) cada bloque es
     una celda y suena igual bit a bit; con 32 o con 1024, las decisiones caen
     en las mismas muestras. `dormida` y `picoC` viven entre llamadas porque
     una celda puede repartirse entre varias. */
  process(_, outputs) {
    const out = outputs[0], n = out[0].length, f0 = currentFrame;
    const OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    if (!this.listo) { this.fx.arranca(); this.listo = true; }
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let k = 0, s = 0;
    while (s < n) {
      const fa = f0 + s, r = fa % 128, e = Math.min(n, s + 128 - r);
      /* Dormido: sin eventos en la celda, con dos segundos de silencio a la
         salida —la cola de la reverb incluida— y el looper sin nada que hacer,
         no se calcula nada; el looper sigue las rayas de compás, que es lo
         único que le hace falta para atender una petición que despierte al
         instrumento. Se decide al empezar la celda. */
      if (r === 0) {
        const fc = fa + 128;
        const hay = (k < pend.length && pend[k].f < fc) || this.q.some(x => x.f < fc);
        this.dormida = !hay && this.quieto > 2 * sampleRate && this.lp.dormible();
        this.picoC = 0;
      }
      if (this.dormida) {
        this.lp.vigila(fa, e - s);
        for (let j = s; j < e; j++) { OL[j] = 0; OR[j] = 0; }
        s = e; continue;
      }
      let i = s, pico = 0;
      while (k < pend.length && pend[k].f < f0 + e) {
        const ev = pend[k++];
        const f = Math.max(s, Math.min(e, ev.f - f0));
        if (f > i) { pico = Math.max(pico, this.tramo(OL, OR, i, f - i)); i = f; }
        this.evento(ev);
      }
      if (i < e) pico = Math.max(pico, this.tramo(OL, OR, i, e - i));
      this.picoC = Math.max(this.picoC || 0, pico);
      if ((f0 + e) % 128 === 0) {
        if (this.fx.env < 0.01) {
          this.fxPre = !this.fxPre; this.fx.envT = 1;
          if (this.fxQuiere !== this.fxPre) { this.fx.envT = 0; this.lp.fxSale(); }
        }
        const vivas = this.v.some(v => v.suena() || v.trigDif);
        this.quieto = !vivas && this.picoC < 1e-6 ? this.quieto + 128 : 0;
      }
      s = e;
    }
    return true;
  }
}
registerProcessor('chompler-proc', ChomplerProcessor);

/* ----------------------------------------------------------------------------
   CHOMPWAND y CHOMPLOOP · la cadena y el looper de Chompler, sueltos
   Los mismos `ChFx` y `ChLooper` que Chompler lleva detrás de sus voces, como
   efectos de audio. Chompwand pasa la pista por la cadena de TAPE entera
   —continua, filtro DJ, saturación, warble, retardo ping-pong de 16 bits,
   reverb de Rings y compresor final— con su VARITA, y una ENTRADA delante para
   decidir cuánto se le empuja: la saturación recorta suave aun con LO-FI a 0,
   como en el aparato. Chomploop es el looper al compás, con el nivel del bucle
   y la opción de quitar el directo. Basados en el firmware abierto del CHOMPI
   (CHOMPI Club, MIT; ver el banner CHOMPLER); no son productos de CHOMPI Club.
   -------------------------------------------------------------------------- */
class ChompwandProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { ent: 0, var: 0, vtie: 0.5, part: 0, lofi: 0, warb: 0, fil: 0.5, res: 0, comp: 0, vol: 0 };
    this.fx = new ChFx(sampleRate); this.listo = false;
    this.L = new Float64Array(BLOQUE_MAX); this.R = new Float64Array(BLOQUE_MAX);
    this.port.onmessage = e => { const m = e.data; if (m && m.t === 'p') { this.p[m.k] = +m.v; chAplicarFx(this.fx, this.p); } };
    chAplicarFx(this.fx, this.p);
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    if (!this.listo) { this.fx.arranca(); this.listo = true; }
    const L = this.L, R = this.R, ge = Math.pow(10, this.p.ent / 20);
    for (let i = 0; i < n; i++) { L[i] = iL ? iL[i] * ge : 0; R[i] = iR ? iR[i] * ge : 0; }
    this.fx.bloque(L, R, n); this.fx.salida(L, R, n);
    // como en Chompler: el compresor trabaja al nivel del aparato y aquí se deshace
    const g = Math.pow(10, this.p.vol / 20) / (0.2 * 0.8);
    const OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    for (let i = 0; i < n; i++) { OL[i] = L[i] * g; OR[i] = R[i] * g; }
    return true;
  }
}
registerProcessor('chompwand-proc', ChompwandProcessor);

class ChomploopProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { lz: 0, lcomp: 1, lvel: 0.75, ldub: 1, lniv: 0, paso: 0 };
    this.lp = new ChLooper(sampleRate); this.lp.port = this.port; this.lp.velocidad(0.75);
    this.L = new Float64Array(BLOQUE_MAX); this.R = new Float64Array(BLOQUE_MAX);
    this.port.onmessage = e => {
      const m = e.data;
      if (m && m.t === 'p') this.poner(m.k, +m.v);
      else if (m && m.t === 'tr') this.lp.transporte(m);
    };
  }
  poner(k, x) {
    this.p[k] = x;
    if (k === 'lz') this.lp.pide(x);
    else if (k === 'lcomp') this.lp.largo(x);
    else if (k === 'lvel') this.lp.velocidad(x);
    else if (k === 'ldub') this.lp.doblaje(x);
    else if (k === 'lniv') this.lp.gan = Math.pow(10, x / 20);
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    const L = this.L, R = this.R, OL = out[0], OR = out.length > 1 ? out[1] : out[0];
    /* SÓLO BUCLE quita el directo de la salida, pero el looper sigue oyendo lo
       que entra: se puede grabar sin que suene. */
    const dir = this.p.paso > 0.5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      L[i] = iL ? iL[i] : 0; R[i] = iR ? iR[i] : 0;
      OL[i] = L[i] * dir; if (OR !== OL) OR[i] = R[i] * dir;
    }
    this.lp.bloque(L, R, n, currentFrame, OL, OR);
    return true;
  }
}
registerProcessor('chomploop-proc', ChomploopProcessor);

