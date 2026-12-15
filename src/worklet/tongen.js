/* ============================ TONGEN ============================
   El generador de señales de prueba (10-oct-2026, pedido por Lord Labsubs):
   ruidos de colores, formas de onda, impulsos y barridos, sonando EN VIVO en
   la cadena —sumado a lo que llega o en su lugar— y, desde el panel,
   volcado a un clip de audio (que se renderiza con este mismo procesador).
   TIPOS (`tipo`, índice de proyecto: lo nuevo va AL FINAL): 0 BLANCO,
   1 ROSA (filtro de Paul Kellet), 2 MARRÓN (integrador con fuga, −6 dB/oct
   desde ~150 Hz), 3 AZUL (el rosa derivado, +3 dB/oct), 4 VIOLETA (el blanco
   derivado, +6 dB/oct), 5 POLVO (impulsos sueltos al azar, `den` por
   segundo), 6 SENO, 7 TRIÁNGULO, 8 DIENTE, 9 CUADRADA (con su anchura `pw`;
   diente y cuadrada con polyBLEP, las primitivas de Raids), 10 IMPULSOS (uno
   de una muestra cada 1/`tasa` s) y 11 BARRIDO (un seno de `f1` a `f2`,
   lineal o logarítmico, que se repite: en segundos o en compases atados a la
   rejilla del transporte —el ancla, como BeatFlux—).
   EL NIVEL (`niv`, dBFS): el pico del seno, del barrido y de las formas; los
   cinco ruidos salen con la potencia de un seno de ese nivel —su pico va más
   arriba: de 5 a 14 dB, según el color—; POLVO e IMPULSOS, con su pico. Todo
   se recorta en ±1, que a −24 de fábrica no se toca. Desliza 5 ms.
   La semilla del ruido es fija por instancia: lo volcado se puede repetir.
   ================================================================ */
class TonGenProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = Object.assign({ tipo: 0, f: 1000, pw: 50, den: 20, tasa: 2, f1: 40, f2: 12000, curva: 1, sinc: 1, seg: 4, cmp: 2,
      niv: -24, ent: 0, cuando: 0, est: 0 }, (o && o.processorOptions && o.processorOptions.p) || {});
    this.g = null;
    this.fase = 0; this.t = 0; this.imp = 0;
    this.sem = [22222, 777777];
    this.pk = [new Float64Array(8), new Float64Array(8)];       // rosa (7 polos) y lo anterior, por canal
    this.br = [0, 0]; this.ant = [0, 0];
    this.tr = null;
    this.port.onmessage = ev => {
      const m = ev.data;
      if (m.t === 'p') { this.p[m.k] = +m.v; if (m.k === 'tipo') this.fase = 0; return; }
      if (m.t === 'tr') { this.tr = m; return; }
    };
  }
  rnd(c) {
    let s = this.sem[c];
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    this.sem[c] = s;
    return s / 2147483648 - 1;
  }
  /* Un ruido de color, en el canal c. */
  ruido(tipo, c) {
    const w = this.rnd(c);
    if (tipo === 0) return w * TG_K[0];
    if (tipo === 4) { const v = w - this.ant[c]; this.ant[c] = w; return v * TG_K[4]; }
    if (tipo === 2) { this.br[c] = (this.br[c] + 0.02 * w) / 1.02; return this.br[c] * TG_K[2]; }
    const b = this.pk[c];
    b[0] = 0.99886 * b[0] + w * 0.0555179; b[1] = 0.99332 * b[1] + w * 0.0750759; b[2] = 0.969 * b[2] + w * 0.153852;
    b[3] = 0.8665 * b[3] + w * 0.3104856; b[4] = 0.55 * b[4] + w * 0.5329522; b[5] = -0.7616 * b[5] - w * 0.016898;
    const rosa = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362; b[6] = w * 0.115926;
    if (tipo === 1) return rosa * TG_K[1];
    const v = rosa - b[7]; b[7] = rosa; return v * TG_K[3];
  }
  /* Dónde va el barrido, de 0 a 1, en la muestra i del bloque. */
  avance(i, n) {
    const p = this.p, tr = this.tr;
    if (Math.round(p.sinc) === 1 && tr && tr.on && tr.bpb > 0) {
      const pos = tr.b + ((currentFrame + i) / sampleRate - tr.ct) / tr.spb;
      const N = TG_CMP_N[Math.max(0, Math.min(TG_CMP_N.length - 1, Math.round(p.cmp)))] * tr.bpb;
      const x = pos - (tr.cb || 0);
      return (((x % N) + N) % N) / N;
    }
    const dur = Math.round(p.sinc) === 1
      ? TG_CMP_N[Math.max(0, Math.min(TG_CMP_N.length - 1, Math.round(p.cmp)))] * (tr && tr.bpb > 0 ? tr.bpb : 4) * (tr ? tr.spb : 0.5)
      : Math.max(0.01, p.seg);
    const L = Math.max(1, Math.round(dur * sampleRate));
    return (this.t % L) / L;
  }
  process(inputs, outputs) {
    const out = outputs[0]; if (!out || !out.length) return true;
    const L = out[0], R = out[1] || out[0], n = L.length;
    const inp = inputs[0], iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const p = this.p, tipo = Math.max(0, Math.min(11, Math.round(p.tipo)));
    const suena = Math.round(p.cuando) === 0 || (this.tr && this.tr.on);
    const gT = suena ? Math.pow(10, Math.min(0, Math.max(-90, p.niv)) / 20) : 0;
    if (this.g === null) this.g = gT;
    const a = 1 - Math.exp(-1 / (0.005 * sampleRate));
    const est = Math.round(p.est) === 1, sumar = Math.round(p.ent) === 0;
    const dt = Math.max(0, Math.min(0.49, p.f / sampleRate)), pw = Math.max(0.05, Math.min(0.95, p.pw / 100));
    const f1 = Math.max(1, p.f1), f2 = Math.max(1, p.f2), log = Math.round(p.curva) === 1;
    for (let i = 0; i < n; i++) {
      this.g += (gT - this.g) * a;
      let l, r;
      if (tipo <= 4) { l = this.ruido(tipo, 0); r = est ? this.ruido(tipo, 1) : l; }
      else if (tipo === 5) {
        const q = Math.max(0, p.den) / sampleRate;
        l = this.rnd(0) * 0.5 + 0.5 < q ? (this.rnd(0) < 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(this.rnd(0))) : 0;
        r = est ? (this.rnd(1) * 0.5 + 0.5 < q ? (this.rnd(1) < 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(this.rnd(1))) : 0) : l;
      } else if (tipo === 10) {
        if (this.imp <= 0) { l = 1; this.imp += sampleRate / Math.max(0.01, p.tasa); if (this.imp <= 0) this.imp = 1; } else l = 0;
        this.imp -= 1;
        r = l;
      } else {
        let d = dt;
        if (tipo === 11) {
          const u = this.avance(i, n);
          d = Math.min(0.49, (log ? f1 * Math.pow(f2 / f1, u) : f1 + (f2 - f1) * u) / sampleRate);
        }
        const ph = this.fase;
        /* La CUADRADA con una anchura que no es la mitad lleva continua: se le
           quita, y se escala para que su pico sea el nivel. */
        l = tipo === 7 ? rdTri(ph) : tipo === 8 ? rdSaw(ph, Math.max(d, 1e-9))
          : tipo === 9 ? (rdSq(ph, Math.max(d, 1e-9), pw) - (2 * pw - 1)) / (1 + Math.abs(2 * pw - 1)) : rdSin(ph);
        this.fase += d; if (this.fase >= 1) this.fase -= 1;
        r = l;
      }
      this.t++;
      let sl = l * this.g, sr = r * this.g;
      sl = sl > 1 ? 1 : sl < -1 ? -1 : sl; sr = sr > 1 ? 1 : sr < -1 ? -1 : sr;
      L[i] = sumar && iL ? iL[i] + sl : sl;
      if (R !== L) R[i] = sumar && iR ? iR[i] + sr : sr;
    }
    return true;
  }
}
registerProcessor('tongen-proc', TonGenProcessor);

/* ============================================================================
   ENTRADAS DE DAWNING.APP · el colchón de un aparato
   Un aparato de Core Audio leído por el servidor de DAWning.app con todos sus
   canales (Chrome no da más de dos: ver ENTRADAS DE DAWNING.APP en la
   interfaz). Sus bloques llegan por un MessagePort desde el Worker que tiene
   el WebSocket —no desde el hilo principal, que se para cuando la interfaz se
   atasca: medido, 1,4 s de una vez con cinco aparatos abiertos— y aquí se
   guardan en un anillo entrelazado.
   El aparato lleva su propio reloj y su propia frecuencia: se lee con una
   cúbica de Hermite a `ritmo / sampleRate` tramas suyas por muestra de
   salida. `ritmo` es lo que de verdad entrega el aparato medido con el reloj
   del contexto, y sale de la pendiente (mínimos cuadrados recortando por abajo,
   sobre los últimos noventa segundos) de la ENVOLVENTE de las llegadas: un bloque puede llegar tarde
   —la red va a ráfagas, la página se para— pero nunca antes de que el
   aparato lo haya dado, así que de cada segundo vale el bloque más puntual
   (el mayor «tramas recibidas − sri·instante»). Con todas las llegadas en una
   recta de mínimos cuadrados, un parón de un segundo y su ráfaga la torcían
   1400 ppm;
   un regulador sobre el llenado del anillo, lo primero que se probó,
   oscilaba con un periodo de medio minuto y llegaba a ±4000 ppm con una
   deriva de 200. Encima, una corrección pequeña (proporcional, 0,1 % por
   cada vez el objetivo) devuelve el llenado al objetivo en un minuto, y todo
   junto se acota a ±0,5 %.
   Arranca cuando hay `obj` tramas; si se vacía, calla, sube `obj` 1024 tramas
   (hasta 8192) y vuelve a esperar; si se desborda, salta a `obj` atrás.
   Manda {t:'est'} cada segundo: llenado, objetivo, corrección y las cuentas.
   ========================================================================== */
class EntradasProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions || {};
    this.n = Math.max(1, p.canales | 0);
    this.sri = +p.sr || sampleRate;
    this.obj = p.objetivo || 2048;
    this.N = 1 << 17;                          // 2,7 s a 48 kHz
    this.mask = this.N - 1;
    this.buf = new Float32Array(this.N * this.n);
    this.w = 0; this.r = 0;                    // posiciones absolutas, en tramas del aparato
    this.listo = false;
    this.lleno = this.obj; this.corr = 1;
    this.ritmo = this.sri;                     // tramas del aparato por segundo del contexto
    this.t0 = -1;
    this.base = this.sri / sampleRate;
    this.vacios = 0; this.desbordes = 0; this.bloques = 0;
    this.t = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m && m.t === 'puerto') { this.ent = m.p; this.ent.onmessage = ev => this.llega(ev.data); }
    };
  }
  llega(ab) {
    if (!(ab instanceof ArrayBuffer) || ab.byteLength < 16) return;
    const f = new Float32Array(ab, 16), n = this.n, k = (f.length / n) | 0, b = this.buf, M = this.mask;
    let w = this.w;
    for (let i = 0; i < k; i++) {
      const o = ((w + i) & M) * n, s = i * n;
      for (let c = 0; c < n; c++) b[o + c] = f[s + c];
    }
    this.w = w + k; this.bloques++;
    /* La recta de llegadas: x = segundos del contexto, y = tramas recibidas,
       las dos desde la primera llegada (para que las sumas no pierdan
       precisión). Olvido de un minuto, por bloque. */
    const x = currentFrame / sampleRate;
    if (this.t0 < 0) { this.t0 = x; this.w0 = this.w; this.pts = []; this.vale = new Uint8Array(100); this.res = new Float64Array(100); this.abs = new Float64Array(100); this.cub = -1; }
    const X = x - this.t0, res = (this.w - this.w0) - this.sri * X, cu = Math.floor(X);
    if (cu !== this.cub) {
      if (this.cub >= 0) {                       // se cierra el segundo: su punto más puntual
        const P = this.pts; P.push(this.cx, this.cmax);
        while (P.length > 180) P.splice(0, 2);   // los últimos noventa segundos
        /* La pendiente: mínimos cuadrados sobre los últimos noventa segundos,
           rehechos cada vez desde cero, quitando los puntos que quedan muy por
           DEBAJO de la recta (un segundo en que todo llegó tarde: un parón y su
           ráfaga) y volviendo a ajustar. Por encima no se quita nada: antes de
           tiempo no llega nada. Con una recta que se iba arrastrando, el primer
           parón la torcía a +9000 ppm y luego rechazaba todos los puntos buenos;
           con Theil-Sen, la mediana se iba 1000 ppm con dos parones. */
        const n = P.length / 2;
        if (n >= 10 && P[P.length - 2] - P[0] >= 10) {
          const ok = this.vale; ok.fill(1, 0, n);
          let m = NaN;
          for (let it = 0; it < 4; it++) {
            let s0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
            for (let a = 0; a < n; a++) if (ok[a]) {
              const x = P[2 * a] - P[0], y = P[2 * a + 1];
              s0++; sx += x; sy += y; sxx += x * x; sxy += x * y;
            }
            const d = s0 * sxx - sx * sx; if (s0 < 8 || d <= 0) break;
            const b = (s0 * sxy - sx * sy) / d, c = (sy - b * sx) / s0;
            m = b;
            const r = this.res, ab = this.abs; let k = 0;
            for (let a = 0; a < n; a++) {
              r[a] = P[2 * a + 1] - c - b * (P[2 * a] - P[0]);
              if (ok[a]) ab[k++] = Math.abs(r[a]);
            }
            // la escala, por la mediana: con la media, los propios parones la inflaban
            const med = ab.subarray(0, k).sort()[k >> 1];
            const lim = -Math.max(6 * med, 0.002 * this.sri);    // 2 ms como poco
            let quita = 0;
            for (let a = 0; a < n; a++) if (ok[a] && r[a] < lim) { ok[a] = 0; quita++; }
            if (!quita) break;
          }
          m += this.sri;
          if (m > this.sri * 0.98 && m < this.sri * 1.02) this.ritmo = m;
        }
      }
      this.cub = cu; this.cmax = res; this.cx = X;
    } else if (res > this.cmax) { this.cmax = res; this.cx = X; }
    if (this.w - this.r > this.N - 4096) { this.r = this.w - this.obj; this.desbordes++; }
  }
  process(_, outs) {
    const o = outs[0], L = o[0].length, n = this.n, b = this.buf, M = this.mask;
    if (++this.t % 375 === 0)
      this.port.postMessage({ t: 'est', lleno: this.lleno, obj: this.obj, corr: this.corr, ritmo: this.ritmo, vacios: this.vacios, desbordes: this.desbordes, bloques: this.bloques });
    let disp = this.w - this.r;
    if (!this.listo) {
      if (disp >= this.obj) { this.listo = true; this.r = this.w - this.obj; this.lleno = this.obj; disp = this.obj; }
      else { for (let c = 0; c < o.length; c++) o[c].fill(0); return true; }
    }
    // El llenado, con un polo lento; la corrección, proporcional más integral.
    this.lleno += (disp - this.lleno) * 0.005;
    /* Después de un vacío llega la ráfaga de lo que faltaba, y el anillo se
       queda lleno de más: sin esto la entrada iría todo el rato con ese
       retraso de propina (la corrección pequeña tardaría minutos). Se salta
       al objetivo, perdiendo lo que sobra. */
    if (this.lleno > 2 * this.obj + 2048) { this.r = this.w - this.obj; this.lleno = this.obj; this.desbordes++; disp = this.obj; }
    const err = (this.lleno - this.obj) / this.obj;
    this.corr = Math.max(0.995, Math.min(1.005, (this.ritmo / this.sri) * (1 + 0.001 * Math.max(-1, Math.min(1, err)))));
    const paso = this.base * this.corr;
    if (disp < L * paso + 3) {
      this.listo = false; this.vacios++;
      this.obj = Math.min(8192, this.obj + 1024);
      for (let c = 0; c < o.length; c++) o[c].fill(0);
      return true;
    }
    let r = this.r;
    const nc = Math.min(n, o.length);
    for (let j = 0; j < L; j++) {
      const i = Math.floor(r), x = r - i;
      const i0 = ((i - 1) & M) * n, i1 = (i & M) * n, i2 = ((i + 1) & M) * n, i3 = ((i + 2) & M) * n;
      for (let c = 0; c < nc; c++) {
        const y0 = b[i0 + c], y1 = b[i1 + c], y2 = b[i2 + c], y3 = b[i3 + c];
        // Hermite de cuatro puntos (Catmull-Rom)
        const c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
        o[c][j] = ((c3 * x + c2) * x + c1) * x + y1;
      }
      r += paso;
    }
    this.r = r;
    return true;
  }
}
registerProcessor('entradas-proc', EntradasProcessor);

