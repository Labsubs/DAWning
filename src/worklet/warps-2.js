let WP_MODULO;
function wpInstancia() {
  if (WP_MODULO === undefined) {
    WP_MODULO = null;
    try {
      if (typeof WebAssembly !== 'undefined' && !globalThis.DAWNING_WP_JS && WP_FIR.length === 48 && WP_FOLD.length === 2049)
        WP_MODULO = new WebAssembly.Module(b64urlBytes(WP_WASM_B64));
    } catch (e) { WP_MODULO = null; }
  }
  if (!WP_MODULO) return null;
  try {
    const x = new WebAssembly.Instance(WP_MODULO, { m: { sin: Math.sin } }).exports;
    new Float32Array(x.memory.buffer, x.wp_fir(), WP_FIR.length).set(WP_FIR);
    new Float32Array(x.memory.buffer, x.wp_fold(), WP_FOLD.length).set(WP_FOLD);
    return x;
  } catch (e) { return null; }
}

/* --- la línea que acompaña al FIR ---
   Lo que NO pasa por el sobremuestreo pasa por aquí, para salir con el mismo
   retraso que lo que sí pasa. Sin ella hay dos defectos, y los dos estaban:
   una MEZCLA que suma la vía retrasada con la seca a tiempo —un filtro de
   peine— y una latencia que cambia con un mando, que ninguna compensación
   puede seguir sin un salto. */
class WpRetardo {
  constructor(n) { this.b = new Float32Array(Math.max(1, n)); this.i = 0; }
  process(x) {
    const y = this.b[this.i];
    this.b[this.i] = x;
    this.i = this.i + 1 < this.b.length ? this.i + 1 : 0;
    return y;
  }
}

/* --- vocoder de 20 bandas, como el de Warps --- */
const WP_BANDS = 20;
class WpVocoder {
  constructor(sr) {
    this.f = []; this.env = new Float32Array(WP_BANDS);
    for (let i = 0; i < WP_BANDS; i++) {
      const hz = 110 * Math.pow(2, i * 5.2 / WP_BANDS);
      const w = Math.tan(Math.PI * Math.min(0.45, hz / sr));
      const q = 1 / 6;
      const a1 = 1 / (1 + w * (w + q));
      this.f.push({ g: w, k: q, a1, a2: w * a1, a3: w * w * a1, m1: 0, m2: 0, c1: 0, c2: 0 });
    }
    this.atk = 0.02; this.rel = 0.0016;
  }
  bp(b, x, which) {
    const i1 = which ? b.c1 : b.m1, i2 = which ? b.c2 : b.m2;
    const v3 = x - i2, v1 = b.a1 * i1 + b.a2 * v3, v2 = i2 + b.a2 * i1 + b.a3 * v3;
    if (which) { b.c1 = 2 * v1 - i1; b.c2 = 2 * v2 - i2; } else { b.m1 = 2 * v1 - i1; b.m2 = 2 * v2 - i2; }
    return v1;
  }
  process(mod, car) {
    let out = 0;
    for (let i = 0; i < WP_BANDS; i++) {
      const b = this.f[i];
      const m = Math.abs(this.bp(b, mod, 0));
      this.env[i] += (m - this.env[i]) * (m > this.env[i] ? this.atk : this.rel);
      out += this.bp(b, car, 1) * this.env[i];
    }
    return wpSoftClip(out * 3.2);
  }
}
/* ============================================================================
   MARPS · modulación cruzada sobre audio
   Warps solo tiene un par de entradas; aquí la señal de la pista hace de
   modulador y un oscilador interno hace de portadora, que es exactamente el
   comportamiento del módulo cuando solo se le parchea una entrada.
   ========================================================================== */
const MP_DEF = { alg: 0.35, tim: 0.5, lvl1: 0.6, lvl2: 0.6, shape: 0, freq: 220, fine: 0, mix: 1, out: 0, follow: 0 };
/* EL NIVEL DE LO MOJADO (11-oct-2026). Los amplificadores de entrada de Warps
   están pensados para niveles de Eurorack y compensan su propia saturación
   hacia arriba: medido con los niveles de fábrica, una señal a −12 dBFS salía
   del cruce entre 8 y 13 dB más fuerte y con los picos en 0 dBFS, así que
   cualquier cosa detrás —o la propia salida— recortaba. El carácter se queda
   (lo deciden los Niveles); lo mojado baja 11 dB, que deja una entrada a
   −12 dBFS saliendo más o menos a su nivel y los picos por debajo de −4. */
const MP_MOJADO = Math.pow(10, -11 / 20);

class MarpsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, MP_DEF);
    this.ph = 0; this.zc = 0; this.prev = 0; this.det = 220;
    /* Un amplificador saturante POR CANAL. WpAmp mantiene estado —su puerta de
       ruido integra con this.level += err·coef—, así que compartir la instancia
       entre L y R hacía que la envolvente de cada canal se actualizara con la
       señal del otro: avanzaba al doble de velocidad y los canales se
       contaminaban entre sí. */
    this.ampM = [new WpAmp(), new WpAmp()];
    this.ampC = [new WpAmp(), new WpAmp()];
    this.up1 = [new WpUp(), new WpUp()];        // modulador, por canal
    this.up2 = [new WpUp(), new WpUp()];        // portadora
    this.dn = [new WpDown(), new WpDown()];
    /* La vía seca de la Mezcla y la del vocoder no pasan por el FIR y salían
       WP_LAT muestras antes que el cruce: mezclarlas era un peine a 3,4 kHz, y
       con el vocoder a fondo la latencia del efecto bajaba a cero. Las dos
       pasan ahora por su línea, y Marps retrasa siempre WP_LAT (ver PDC). */
    this.dRet = [new WpRetardo(WP_LAT), new WpRetardo(WP_LAT)];
    this.vRet = [new WpRetardo(WP_LAT), new WpRetardo(WP_LAT)];
    this.buf1 = new Float32Array(WP_OS);
    this.buf2 = new Float32Array(WP_OS);
    this.tmp = new Float32Array(WP_OS);
    this.voc = [new WpVocoder(sampleRate), new WpVocoder(sampleRate)];
    this.port.onmessage = e => {
      if (e.data.t === 'p') this.p[e.data.k] = e.data.v;
    };
    this.w = this.wasmNuevo();          // «Warps en WebAssembly»: null, el JavaScript
  }
  /* El estado de Mars en la memoria del módulo: el mismo de arriba, a cero, con
     lo que no es estado (coeficientes del vocoder, nivel de lo mojado). */
  wasmNuevo() {
    const x = wpInstancia(); if (!x) return null;
    try {
      const h = x.marps_nuevo(sampleRate); if (!h) return null;
      x.marps_mojado(h, MP_MOJADO);
      this.voc[0].f.forEach((b, i) => x.marps_banda(h, i, b.a1, b.a2, b.a3));
      const w = { x, h, mem: null };
      this.wasmVistas(w);
      return w;
    } catch (e) { return null; }
  }
  wasmVistas(w) {
    const x = w.x, h = w.h, f32 = (q, n) => new Float32Array(x.memory.buffer, q, n);
    w.mem = x.memory.buffer;
    w.k = new Float64Array(w.mem, x.marps_k(h), 24);
    w.ent = [0, 1, 2, 3].map(c => f32(x.marps_ent(h, c), 4096));
    w.sal = [0, 1].map(c => f32(x.marps_sal(h, c), 4096));
  }
  /* Las constantes del bloque, calculadas por este JavaScript igual que el de
     abajo, en `k` (su orden, en `bloque` de lib.rs). */
  wasmK(voc) {
    const w = this.w, K = w.k, p = this.p;
    const gM = this.ampM[0].gains(p.lvl1), gC = this.ampC[0].gains(p.lvl2);
    const kk = Math.min(Math.max(0, p.alg) * WARPS_PASOS, WARPS_PASOS - 1), ci = kk | 0, t = p.tim * 1.5707963267948966;
    const s = Math.round(p.shape), fino = Math.pow(2, p.fine / 1200);
    K[0] = p.alg; K[1] = p.tim; K[2] = s === 0 || s === 1 || s === 2 ? s : 3; K[3] = p.mix; K[4] = Math.pow(10, p.out / 20);
    K[5] = p.freq * fino; K[6] = fino; K[7] = p.follow > 0.5 ? 1 : 0; K[8] = voc; K[9] = 1 - voc;
    K[10] = gM.pre; K[11] = gM.post; K[12] = gC.pre; K[13] = gC.post; K[14] = ci; K[15] = kk - ci; K[16] = Math.sin(t); K[17] = Math.cos(t);
  }
  /* El bloque entero en el módulo, por trozos de 4096 (lo que caben sus
     canales). Si el módulo cae, false: sigue el JavaScript desde cero (un
     salto, pero sigue sonando). */
  wasmBloque(i, ext, hayExt, o, n, voc) {
    const w = this.w, x = w.x;
    try {
      if (x.memory.buffer !== w.mem) this.wasmVistas(w);
      this.wasmK(voc);
      const nin = i[1] ? 2 : 1, ne = hayExt ? (ext[1] ? 2 : 1) : 0, no = Math.min(2, o.length);
      for (let a = 0; a < n; a += 4096) {
        const m = Math.min(4096, n - a);
        w.ent[0].set(i[0].subarray(a, a + m)); if (nin > 1) w.ent[1].set(i[1].subarray(a, a + m));
        if (ne) { w.ent[2].set(ext[0].subarray(a, a + m)); if (ne > 1) w.ent[3].set(ext[1].subarray(a, a + m)); }
        x.marps_bloque(w.h, m, nin, ne, no);
        for (let c = 0; c < no; c++) o[c].set(w.sal[c].subarray(0, m), a);
      }
      return true;
    } catch (e) { this.w = null; return false; }
  }
  /* Para el motor del Mac (`_mac/motor/dormir.js`, regla de marps-proc): si
     los búferes que no se adelantan están vacíos, y adelantar n muestras
     calladas, como `avanzar` de la regla pero en el módulo. */
  wasmLibre() { try { return !!this.w.x.marps_libre(this.w.h); } catch (e) { return false; } }
  wasmAvanzar(n, hayExt) {
    const p = this.p;
    let voc = (p.alg - (WARPS_PASOS - 1) / WARPS_PASOS) * WARPS_PASOS;
    voc = voc < 0 ? 0 : voc > 1 ? 1 : voc;
    try { this.wasmK(voc); this.w.x.marps_avanzar(this.w.h, n, hayExt ? 1 : 0); } catch (e) { this.w = null; }
  }
  carrier(ph) {
    const s = Math.round(this.p.shape);
    if (s === 0) return Math.sin(ph * 6.283185307179586);
    if (s === 1) return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
    if (s === 2) return 2 * ph - 1;
    return ph < 0.5 ? 1 : -1;
  }
  process(inputs, outputs) {
    const i = inputs[0], o = outputs[0], p = this.p;
    if (!i || !i.length) { o.forEach(c => c.fill(0)); return true; }
    /* Portadora externa: la entrada 1 del nodo. Es el uso principal del Warps
       original —cruzar dos señales de verdad— y aquí no se podía hacer porque
       el nodo tenía una sola entrada. Con nada conectado sigue mandando el
       oscilador interno. */
    const ext = inputs[1];
    const hayExt = !!(ext && ext.length && ext[0] && ext[0].length);
    const n = o[0].length;
    const gOut = Math.pow(10, p.out / 20);
    const base = p.freq * Math.pow(2, p.fine / 1200);

    // El vocoder es la septima etapa: cruza a lo largo del ultimo sexto del
    // mando. Antes entraba de 0 a 1 entre alg 0.675 y 0.725 —un 5% del
    // recorrido— y era practicamente imposible pararse en el comparador.
    let voc = (p.alg - (WARPS_PASOS - 1) / WARPS_PASOS) * WARPS_PASOS;
    voc = voc < 0 ? 0 : voc > 1 ? 1 : voc;
    const limit = 1 - voc;
    // gains() no tiene estado: da las constantes de pre/post ganancia a partir
    // del nivel, así que basta pedírselas a cualquiera de las instancias
    if (this.w && o.length <= 2 && this.wasmBloque(i, ext, hayExt, o, n, voc)) return true;
    const gM = this.ampM[0].gains(p.lvl1), gC = this.ampC[0].gains(p.lvl2);

    for (let k = 0; k < n; k++) {
      const inL = i[0][k] || 0, inR = (i[1] ? i[1][k] : inL) || 0;
      const mono = (inL + inR) * 0.5;

      this.zc++;
      if (this.prev <= 0 && mono > 0) {
        if (this.zc > 8 && this.zc < sampleRate / 25) this.det += (sampleRate / this.zc - this.det) * 0.25;
        this.zc = 0;
      }
      this.prev = mono;
      const f = p.follow > 0.5 ? Math.max(20, Math.min(8000, this.det)) * Math.pow(2, p.fine / 1200) : base;
      this.ph += f / sampleRate; if (this.ph >= 1) this.ph -= 1;
      /* La portadora externa entra con la misma ganancia que la interna, así
         que el mando de nivel se comporta igual con las dos. */
      const carRaw = hayExt
        ? ((ext[0][k] || 0) + (ext[1] ? (ext[1][k] || 0) : (ext[0][k] || 0))) * 0.25
        : this.carrier(this.ph) * 0.5;      // kXmodCarrierGain
      // la portadora es mono: se procesa UNA vez, fuera del bucle de canal.
      // Antes pasaba dos veces por el mismo amplificador con estado y se
      // interpolaba dos veces para calcular exactamente lo mismo.
      const car = this.ampC[0].process(carRaw, p.lvl2, limit, gC);

      for (let c = 0; c < o.length; c++) {
        const dry = c === 0 ? inL : inR;
        const m = this.ampM[c].process(dry, p.lvl1, limit, gM);
        let w;
        if (voc >= 0.999) {
          w = this.vRet[c].process(this.voc[c].process(m, car));
        } else {
          // el cruce se calcula a ×6 y se vuelve a bajar: sin esto, alias
          this.up1[c].process(m, this.buf1, 0);
          this.up2[c].process(car, this.buf2, 0);
          for (let z = 0; z < WP_OS; z++) this.tmp[z] = wpProcess(p.alg, this.buf1[z], this.buf2[z], p.tim);
          w = this.dn[c].process(this.tmp, 0);
          if (voc > 0) {
            const v = this.vRet[c].process(this.voc[c].process(m, car));
            w = w + (v - w) * voc;
          }
        }
        o[c][k] = (this.dRet[c].process(dry) * (1 - p.mix) + w * MP_MOJADO * p.mix) * gOut;
      }
    }
    return true;
  }
}
registerProcessor('marps-proc', MarpsProcessor);


