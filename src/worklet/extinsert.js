/* ============================ EXTINSERT ============================
   El inserto de hardware (12-oct-2026). Dos entradas —la pista y la VUELTA,
   lo que vuelve del aparato por una entrada de la interfaz— y dos salidas
   —la de la cadena y el ENVÍO, que el hilo principal cablea a uno o dos
   canales de la interfaz (`extConectar`)—.
   · LO SECO sale retrasado la latencia que se declara (`extLatencia`: la ida
     y vuelta medida más el AJUSTE), así que suma en fase con la vuelta, que
     llega retrasada por el camino. Un cambio de latencia se funde en 20 ms
     en S, como en Align.
   · LA VUELTA se mezcla con lo seco por MEZCLA, con su nivel y su polaridad.
     Sólo cuenta si el hilo principal dice que la ruta está entera (`vivo`);
     si no —y fuera de línea, donde no hay aparato— sale lo seco.
   · GRABADA: en vez de la entrada suena la vuelta grabada, leída por la
     posición en la canción. La posición sale del ancla del transporte
     (`tr`): `off` es lo que hay que sumarle a la muestra del contexto para
     tener la muestra de la canción que representa lo que sale ahora —lo que
     entró `lat` muestras antes—. Se redondea a la muestra y sólo se mueve si
     el ancla nueva se aparta más de tres cuartos: un salto, un bucle, un
     cambio de tempo. El bucle da la vuelta aquí, a la muestra, sin esperar a
     la siguiente ancla; un ancla calculada antes de la vuelta que llega
     después devuelve la posición atrás, y la primera muestra la vuelve a
     llevar a su sitio. Fuera de lo grabado sale lo seco. Si la grabación es de otra
     frecuencia —una exportación a 96 kHz de un proyecto a 48—, se lee con
     un Hermite de cuatro puntos.
   · GRABAR VUELTA: con la misma posición guarda la vuelta tal como llega
     —sin VUELTA, MEZCLA ni POLARIDAD, que se aplican después— en búferes
     reservados al pedirla (en `onmessage`, nunca en `process()`) y los manda
     al acabar. Si el transporte se para antes, la cancela y lo dice.
   · MEDIR: saca por el ENVÍO el barrido que le mandan en vez de la señal y
     guarda lo que vuelve desde la misma muestra. La cuenta, en el hilo
     principal (`extDeconv`).
   · LOS CORTES. Si el hilo de audio va tarde, el navegador se salta bloques
     enteros y `currentFrame` avanza de más; lo que estaba de camino por el
     aparato vuelve corrido un bloque. Medido en Chromium con la máquina
     cargada: 128 o 384 muestras desplazadas y otras tantas en cero. Tanto
     MEDIR como GRABAR VUELTA cuentan los saltos y lo dicen al acabar.
   · APAGADO (`apag`, que pone el motor al apagar el dispositivo): el ENVÍO
     baja a cero en 5 ms y no manda nada. Lo que sale ya es la vía seca de la
     cadena, con la misma latencia.
   Los niveles del ENVÍO y de la VUELTA, lo grabado y si está midiendo, cada
   1024 muestras. */
function extHerm(B, n, x) {
  const j = Math.floor(x), t = x - j;
  const a = j > 0 ? B[j - 1] : 0, b = B[j], c = j + 1 < n ? B[j + 1] : 0, d = j + 2 < n ? B[j + 2] : 0;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
class ExtInsertProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = sampleRate, q = (o && o.processorOptions && o.processorOptions.p) || {};
    this.p = { env: 0, vue: 0, mez: 100, fase: 0, aj: 0, modo: 0, lms: 0, salSt: 0, apag: 0 };
    for (const k in this.p) if (q[k] != null && isFinite(+q[k])) this.p[k] = +q[k];
    let R = 1; while (R < sr + 2048) R <<= 1;
    this.Rm = R - 1; this.bL = new Float32Array(R); this.bR = new Float32Array(R); this.w = 0;
    this.lat = extLatencia(this.p.lms, this.p.aj, sr);
    this.dA = this.lat; this.dB = this.lat; this.k = -1; this.pend = false; this.XF = Math.round(0.02 * sr);
    this.aS = 1 - Math.exp(-1 / (0.005 * sr));
    this.objetivos();
    this.cE = this.tE; this.cV = this.tV; this.cM = this.tM; this.cS = this.tS; this.cG = 0;
    this.vivo = false; this.on = false; this.off = 0; this.offOk = false; this.lp = null; this.salto = false; this.saltoHasta = 0;
    this.rec = null; this.recS0 = 0; this.gr = null; this.med = null;
    this.pkE = 0; this.pkV = 0; this.nM = 0;
    this.port.onmessage = e => this.mensaje(e.data || {});
  }
  objetivos() {
    const p = this.p;
    this.tE = p.apag > 0.5 ? 0 : Math.pow(10, p.env / 20); this.tV = Math.pow(10, p.vue / 20);
    this.tM = Math.max(0, Math.min(1, p.mez / 100)); this.tS = p.fase > 0.5 ? -1 : 1;
  }
  mensaje(m) {
    const sr = sampleRate;
    if (m.t === 'p' && m.k in this.p) {
      this.p[m.k] = +m.v || 0; this.objetivos();
      if (m.k === 'lms' || m.k === 'aj') {
        const n = extLatencia(this.p.lms, this.p.aj, sr);
        if (n !== this.lat) { this.off -= n - this.lat; this.lat = n; this.retardo(); }
      }
    } else if (m.t === 'vivo') this.vivo = !!m.v;
    else if (m.t === 'tr') {
      const eraOn = this.on;
      this.on = !!m.on;
      this.lp = m.la != null && m.lb > m.la ? { a: Math.round(m.la * sr), b: Math.round(m.lb * sr) } : null;
      let o = (m.s - m.ct) * sr - this.lat, salta = false;
      if (!this.offOk || Math.abs(o - this.off) > 0.75) { this.off = Math.round(o); this.offOk = true; salta = true; }
      /* Al arrancar o al saltar, la llave de la vuelta no se desliza hasta
         que sale lo que entró en el arranque: lo de antes es el relleno de la
         latencia —lo que una exportación recorta—, y deslizarla ahí mezclaba
         seco en los primeros milisegundos de lo grabado. */
      if (this.on && (!eraOn || salta)) { this.salto = true; this.saltoHasta = Math.round(m.s * sr); }
      if (m.s0 != null) { this.recS0 = m.s0; if (this.rec) this.rec.f0 = Math.round(m.s0 * this.rec.sr); }
      /* Parar a medias la cancela. La primera ancla de un arranque llega
         todavía con `on` apagado —el motor la da antes de ponerse a sonar—:
         sólo cuenta si ya había sonado desde que se pidió. */
      if (this.gr) {
        if (this.on) this.gr.visto = true;
        else if (this.gr.visto) { this.gr = null; this.port.postMessage({ t: 'grab', cancel: 1 }); }
      }
    } else if (m.t === 'rec') {
      if (!m.L) { this.rec = null; return; }
      const srR = +m.sr || sr;
      if (m.s0 != null) this.recS0 = m.s0;
      this.rec = { L: m.L, R: m.R || m.L, n: m.L.length, sr: srR, rr: srR / sr, f0: Math.round(this.recS0 * srR) };
    } else if (m.t === 'grab') {
      if (m.on) {
        const n = Math.max(1, m.n | 0);
        this.gr = { L: new Float32Array(n), R: new Float32Array(n), f0: Math.round(m.s0 * sr), n, max: -1, hecho: false, visto: this.on, ult: null, cortes: 0 };
      } else this.gr = null;
    } else if (m.t === 'med') {
      /* `st`: los dos canales de la vuelta, cada uno el suyo (CAPTURAR IR con
         dos micros); si no, su media, como siempre. Sin barrido, se para. */
      const nn = Math.max(1, m.n | 0);
      this.med = m.x ? { x: m.x, r: new Float32Array(nn), r2: m.st ? new Float32Array(nn) : null, i: 0, ult: null, cortes: 0 } : null;
    }
  }
  retardo() {
    if (this.k >= 0) { this.pend = true; return; }
    this.dB = this.lat; if (this.dB !== this.dA) this.k = 0;
  }
  process(inputs, outputs) {
    const inp = inputs[0], ret = inputs[1], o0 = outputs[0], o1 = outputs[1];
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    const rL = ret && ret[0], rR = ret && (ret[1] || ret[0]);
    const oL = o0[0], oR = o0[1] || o0[0];
    const sL = o1 && o1[0], sR = o1 && o1[1];
    const n = oL.length, bL = this.bL, bR = this.bR, Rm = this.Rm, aS = this.aS, p = this.p;
    const grabada = p.modo > 0.5, mono = p.salSt < 0.5, rec = grabada && this.on ? this.rec : null;
    const gr = this.on ? this.gr : null, med = this.med, f0 = currentFrame;
    /* Un bloque que el navegador no ha llegado a calcular —el hilo de audio
       iba tarde— se salta: `currentFrame` avanza de más. Lo que viajaba por
       el aparato en ese momento vuelve corrido un bloque, y la grabación
       queda con un hueco: se cuenta para decirlo. */
    if (gr && gr.ult != null && f0 !== gr.ult + n && gr.max >= 0) gr.cortes++;
    if (gr) gr.ult = f0;
    if (med && med.ult != null && f0 !== med.ult + n) med.cortes++;
    if (med) med.ult = f0;
    let pkE = this.pkE, pkV = this.pkV;
    for (let i = 0; i < n; i++) {
      const l = iL ? iL[i] : 0, r = iR ? iR[i] : 0;
      bL[this.w] = l; bR[this.w] = r;
      let dL = bL[(this.w - this.dA) & Rm], dR = bR[(this.w - this.dA) & Rm];
      if (this.k >= 0) {
        const u = fundeS(Math.min(1, (this.k + 1) / this.XF));
        dL += (bL[(this.w - this.dB) & Rm] - dL) * u; dR += (bR[(this.w - this.dB) & Rm] - dR) * u;
        if (++this.k >= this.XF) {
          this.dA = this.dB; this.k = -1;
          if (this.pend) { this.pend = false; this.dB = this.lat; if (this.dB !== this.dA) this.k = 0; }
        }
      }
      this.w = (this.w + 1) & Rm;
      /* Los mandos se deslizan en 5 ms y llegan: una exponencial no llega
         nunca, y una MEZCLA al 100 % dejaría pasar una millonésima de seco. */
      if (this.cE !== this.tE) { this.cE += (this.tE - this.cE) * aS; if (Math.abs(this.tE - this.cE) < 1e-7) this.cE = this.tE; }
      if (this.cV !== this.tV) { this.cV += (this.tV - this.cV) * aS; if (Math.abs(this.tV - this.cV) < 1e-7) this.cV = this.tV; }
      if (this.cM !== this.tM) { this.cM += (this.tM - this.cM) * aS; if (Math.abs(this.tM - this.cM) < 1e-7) this.cM = this.tM; }
      if (this.cS !== this.tS) { this.cS += (this.tS - this.cS) * aS; if (Math.abs(this.tS - this.cS) < 1e-7) this.cS = this.tS; }
      /* La muestra de la canción que representa lo que sale ahora. */
      let pos = 0;
      if (this.on) {
        pos = f0 + i + this.off;
        if (this.lp && pos >= this.lp.b) { const L = this.lp.b - this.lp.a; this.off -= L; pos -= L; }
      }
      const midiendo = med && med.i < med.r.length;
      /* La vuelta: la que llega, la grabada o ninguna. */
      let wL = 0, wR = 0, abre = 0;
      if (midiendo) abre = 0;
      else if (grabada) {
        if (rec) {
          if (rec.rr === 1) {
            const x = pos - rec.f0;
            if (x >= 0 && x < rec.n) { wL = rec.L[x]; wR = rec.R[x]; abre = 1; }
          } else {
            const x = pos * rec.rr - rec.f0;
            if (x >= 0 && x < rec.n - 1) { wL = extHerm(rec.L, rec.n, x); wR = extHerm(rec.R, rec.n, x); abre = 1; }
          }
        }
      } else if (this.vivo) { wL = rL ? rL[i] : 0; wR = rR ? rR[i] : 0; abre = 1; }
      if (abre) { const a = Math.max(Math.abs(wL), Math.abs(wR)); if (a > pkV) pkV = a; }
      if (this.salto && this.on) { this.cG = abre; if (pos >= this.saltoHasta) this.salto = false; }
      else if (this.cG !== abre) { this.cG += (abre - this.cG) * aS; if (Math.abs(abre - this.cG) < 1e-7) this.cG = abre; }
      const m = this.cM * this.cG, gv = this.cV * this.cS;
      oL[i] = dL + (wL * gv - dL) * m; oR[i] = dR + (wR * gv - dR) * m;
      /* El envío: la señal, el barrido o nada. */
      let eL = 0, eR = 0;
      if (midiendo) {
        const x = med.i < med.x.length ? med.x[med.i] : 0;
        eL = x; eR = mono ? 0 : x;
        if (med.r2) { med.r[med.i] = rL ? rL[i] : 0; med.r2[med.i] = rR ? rR[i] : med.r[med.i]; }
        else med.r[med.i] = rL ? 0.5 * (rL[i] + (rR ? rR[i] : rL[i])) : 0;
        med.i++;
      } else if (!grabada) {
        eL = l * this.cE; eR = r * this.cE;
        if (mono) { eL = 0.5 * (eL + eR); eR = 0; }
      }
      if (sL) sL[i] = eL;
      if (sR) sR[i] = eR;
      { const a = Math.max(Math.abs(eL), Math.abs(eR)); if (a > pkE) pkE = a; }
      /* Lo que vuelve, a la grabación, tal cual. */
      if (gr && !gr.hecho) {
        const k = pos - gr.f0;
        if (k >= 0 && k < gr.n) { gr.L[k] = rL ? rL[i] : 0; gr.R[k] = rR ? rR[i] : 0; if (k > gr.max) gr.max = k; }
        else if (k >= gr.n) gr.hecho = true;
      }
    }
    if (med && med.i >= med.r.length) { this.med = null; this.port.postMessage({ t: 'med', r: med.r, r2: med.r2, cortes: med.cortes }, med.r2 ? [med.r.buffer, med.r2.buffer] : [med.r.buffer]); }
    if (gr && gr.hecho) { this.gr = null; this.port.postMessage({ t: 'grab', L: gr.L, R: gr.R, cortes: gr.cortes }, [gr.L.buffer, gr.R.buffer]); }
    this.nM += n;
    if (this.nM >= 1024) {
      this.nM = 0;
      const g = this.gr;
      this.port.postMessage(Float64Array.of(pkE, pkV, g ? (g.max + 1) / g.n : -1, this.med ? 1 : 0));
      pkE = 0; pkV = 0;
    }
    this.pkE = pkE; this.pkV = pkV;
    return true;
  }
}
registerProcessor('extinsert-proc', ExtInsertProcessor);

