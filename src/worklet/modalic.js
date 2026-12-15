/* ==========================================================================
   MODALIC · el resonador de Elements como efecto
   Lo que hace el módulo con sus entradas de audio: lo que entra excita el
   resonador —por GOLPE, directo, o por SOPLO, a través del difusor—, con la
   puerta de ruido de las entradas del módulo, y detrás va su reverb. Los
   excitadores propios callan. Es el mismo motor que Elemental, con una voz y
   la puerta SIEMPRE abierta con el Contorno sostenido: en el módulo, lo que
   entra por SOPLO pasa por la envolvente del excitador y sin puerta no suena.
   LA NOTA: la del mando o, en modo MIDI, la última que suena en la pista
   elegida (`h.nota`, como aTuna); suelta, la cuerda se queda en la última.
   LA LATENCIA, FIJA: `modalicLatencia(sr)` —ida, el bloque de 16 y vuelta—;
   lo mojado sale exactamente ese número de muestras tarde y lo seco va por
   una línea de lo mismo, así que la Mezcla no hace peine. A 32 kHz, cero.
   ========================================================================== */
const MDLC_DEF = { mdl: 0, ent: 0, gin: 0, modo: 0, nota: 48, fino: 0, geo: 20, bri: 50, amo: 25, pos: 30,
  spc: 50, frz: 0, uni: 0, mix: 100, out: 0 };
class ModalicProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = Object.assign({}, MDLC_DEF, (o && o.processorOptions && o.processorOptions.p) || {});
    this.m = new ElmMotor(Math.round(+this.p.uni || 0));
    this.N = this.m.N;
    this.m.x.elem_voces(1);
    this.lat = modalicLatencia(sampleRate);
    this.directo = this.lat === 0;
    // lo seco, por una línea de `lat` muestras
    /* El anillo de lo seco tiene que caber la latencia más el bloque más
       grande (BLOQUE_MAX): con 256 de holgura, un bloque de 1024 se pisaba. */
    this.dN = 1; while (this.dN < this.lat + BLOQUE_MAX) this.dN <<= 1;
    this.dL = new Float32Array(this.dN); this.dR = new Float32Array(this.dN); this.dw = 0;
    if (!this.directo) {
      this.pd = sampleRate / ELM_FS;
      const a = pkdTablaSRC(this.pd), b = pkdTablaSRC(1 / this.pd);
      this.ta = a.t; this.Ta = a.taps; this.ha = a.half;
      this.tb = b.t; this.Tb = b.taps; this.hb = b.half;
      this.RN = 1; while (this.RN < 2 * BLOQUE_MAX) this.RN <<= 1; this.Mk = this.RN - 1;
      this.ri = new Float32Array(this.RN);
      this.rl = new Float32Array(this.RN); this.rr = new Float32Array(this.RN);
      this.wi = 0; this.j = 0; this.rN = -this.lat / this.pd;
    }
    this.blq = new Float32Array(this.N); this.nb = 0;
    // los excitadores propios, callados: sólo suena lo que entra
    this.q = { env: 1, arN: 0, arT: 0.5, soN: 0, soF: 0.5, soT: 0.5, goN: 0, goM: 0.5, goT: 0.5,
      geo: 0.2, bri: 0.5, amo: 0.25, pos: 0.3, spc: 0.5 };
    this.notas = []; this.notaMidi = null; this.cola = [];
    this.modelo = -1;
    this.quieto = 0; this.duerme = false;
    this.gm = this.p.mix / 100; this.go = Math.pow(10, this.p.out / 20); this.gi = Math.pow(10, this.p.gin / 20);
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      if (m.t === 'p') {
        this.p[m.k] = m.v;
        if (m.k === 'uni') this.m.unidad(Math.round(+m.v || 0));
        if (m.k === 'frz' || m.k === 'nota' || m.k === 'mdl') this.duerme = false;
        return;
      }
      if (m.t === 'n') { this.cola.push(m); return; }
      if (m.t === 'limpia') { this.cola.length = 0; this.notas.length = 0; return; }
    };
  }
  /* Las notas de la pista, en su instante: la última que suena manda. */
  notasHasta(f) {
    const c = this.cola;
    if (!c.length) return;
    c.sort((a, b) => a.f - b.f);
    let w = 0;
    for (let k = 0; k < c.length; k++) {
      const e = c[k];
      if (e.f > f) { c[w++] = e; continue; }
      const i = this.notas.indexOf(e.p);
      if (e.on) { if (i >= 0) this.notas.splice(i, 1); this.notas.push(e.p); this.notaMidi = e.p; this.duerme = false; }
      else if (i >= 0) this.notas.splice(i, 1);
      if (this.notas.length) this.notaMidi = this.notas[this.notas.length - 1];
    }
    c.length = w;
  }
  /* Un bloque del motor con lo que hay en `blq`; lo mojado queda en m.A/m.M. */
  motor() {
    const m = this.m, x = m.x, p = this.p, N = this.N;
    const mdl = Math.max(0, Math.min(2, Math.round(+p.mdl) || 0));
    if (mdl !== this.modelo) { x.elem_modelo(mdl); this.modelo = mdl; }
    const blow = Math.round(+p.ent) === 1;
    const E = blow ? m.EB : m.ES, Z = blow ? m.ES : m.EB;
    let hay = false;
    for (let i = 0; i < N; i++) { E[i] = this.blq[i]; Z[i] = 0; if (this.blq[i] !== 0) hay = true; }
    const frz = p.frz > 0.5;
    if (hay || frz) { this.quieto = 0; this.duerme = false; }
    if (this.duerme) { m.M.fill(0); m.A.fill(0); return; }
    const pc = k => (+p[k] || 0) / 100, q = this.q;
    q.geo = pc('geo'); q.bri = pc('bri'); q.amo = pc('amo'); q.pos = pc('pos'); q.spc = pc('spc');
    m.patch(0, q);
    const midi = Math.round(+p.modo) === 1 && this.notaMidi != null;
    const nota = (midi ? this.notaMidi : +p.nota) + (+p.fino || 0) / 100;
    x.elem_nota(0, nota, 0.5, 1, 0);   // la puerta abierta: el SOPLO de fuera pasa por la envolvente
    let sp = pc('spc'); sp = sp < 0 ? 0 : sp > 1 ? 1 : sp;
    m.global(frz ? 2 : sp);
    x.elem_bloque(N);
    if (x.memory.buffer !== m.mem) m.vistas();
    if (!m.sano()) { x.elem_panico(); m.M.fill(0); m.A.fill(0); }
    let pico = 0;
    for (let i = 0; i < N; i++) { const a = Math.abs(m.A[i]) + Math.abs(m.M[i]); if (a > pico) pico = a; }
    if (!hay && !frz) { if (pico < 1e-6) { if (++this.quieto > 2 * ELM_FS / N) this.duerme = true; } else this.quieto = 0; }
  }
  process(inputs, outputs) {
    const ent = inputs[0] || [], out = outputs[0];
    const iL = ent[0], iR = ent[1] || ent[0];
    const oL = out[0], oR = out[1] || out[0], n = oL.length, p = this.p;
    const fT = currentFrame;
    this.notasHasta(fT + n);
    /* (6u) LA MEZCLA, LA SALIDA Y LA ENTRADA, POR CELDA DE 128. Se acercaban a
       su valor un paso por bloque, y con 64 el paso y sus escalones caían en
       otro sitio que con 128 (lo que exporta). Ahora el paso se da al empezar
       cada celda contada desde la trama 0 (con 128, al empezar el bloque, como
       antes), y el resto de la celda sigue con lo mismo. */
    const kk = 1 - Math.exp(-128 / (0.005 * sampleRate));
    const tM = Math.max(0, Math.min(1, p.mix / 100)), tO = Math.pow(10, (+p.out || 0) / 20), tI = Math.pow(10, (+p.gin || 0) / 20);
    let gi = this.gi * 0.5, gm = this.gm, go = this.go;
    const N = this.N, m = this.m;
    // lo seco, a la línea
    const dM = this.dN - 1, w0 = this.dw;
    for (let i = 0; i < n; i++) {
      this.dL[(w0 + i) & dM] = iL ? iL[i] : 0; this.dR[(w0 + i) & dM] = iR ? iR[i] : 0;
    }
    this.dw += n;
    const dL = this.dL, dR = this.dR, lat = this.lat;
    if (this.directo) {
      for (let i0 = 0; i0 < n; i0 += N) {
        if ((fT + i0) % 128 === 0) {
          this.gm += (tM - this.gm) * kk; this.go += (tO - this.go) * kk; this.gi += (tI - this.gi) * kk;
          gi = this.gi * 0.5; gm = this.gm; go = this.go;
        }
        for (let i = 0; i < N; i++) this.blq[i] = iL ? (iL[i0 + i] + iR[i0 + i]) * gi : 0;
        this.motor();
        for (let i = 0; i < N; i++) {
          const r = (w0 + i0 + i - lat) & dM;
          oL[i0 + i] = (dL[r] * (1 - gm) + m.A[i] * gm) * go;
          oR[i0 + i] = (dR[r] * (1 - gm) + m.M[i] * gm) * go;
        }
      }
      return true;
    }
    const Mk = this.Mk, ri = this.ri, rl = this.rl, rr = this.rr, pd = this.pd;
    const ta = this.ta, Ta = this.Ta, ha = this.ha, tb = this.tb, Tb = this.Tb, hb = this.hb;
    const wi0 = this.wi;
    for (let i = 0; i < n; i++) {
      if ((fT + i) % 128 === 0) { this.gi += (tI - this.gi) * kk; gi = this.gi * 0.5; }
      ri[(wi0 + i) & Mk] = iL ? (iL[i] + iR[i]) * gi : 0;
    }
    this.wi += n;
    /* De ida: cada muestra del motor en cuanto el sinc tiene su entrada; de
       16 en 16, un bloque del motor, que deja su salida en los anillos. */
    for (;;) {
      const pp = this.j * pd, i0 = Math.floor(pp);
      if (i0 + ha >= this.wi) break;
      const ph = (pp - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0, b0 = f0 * Ta, b1 = b0 + Ta;
      let s = 0;
      for (let t = 0; t < Ta; t++) s += ri[(i0 - ha + 1 + t) & Mk] * (ta[b0 + t] + (ta[b1 + t] - ta[b0 + t]) * fr);
      this.blq[this.nb++] = s;
      this.j++;
      if (this.nb === N) {
        this.motor();
        const base = this.j - N;
        for (let k = 0; k < N; k++) { const qq = (base + k) & Mk; rl[qq] = m.A[k]; rr[qq] = m.M[k]; }
        this.nb = 0;
      }
    }
    /* De vuelta: cada muestra del proyecto, `lat` muestras atrás. */
    const paso = 1 / pd;
    for (let i = 0; i < n; i++) {
      if ((fT + i) % 128 === 0) { this.gm += (tM - this.gm) * kk; this.go += (tO - this.go) * kk; gm = this.gm; go = this.go; }
      const pp = this.rN, i0 = Math.floor(pp);
      const ph = (pp - i0) * PKD_SRC_FASES, f0 = ph | 0, fr = ph - f0, b0 = f0 * Tb, b1 = b0 + Tb;
      let sl = 0, sr = 0;
      for (let t = 0; t < Tb; t++) {
        const c = tb[b0 + t] + (tb[b1 + t] - tb[b0 + t]) * fr, qq = (i0 - hb + 1 + t) & Mk;
        sl += rl[qq] * c; sr += rr[qq] * c;
      }
      const r = (w0 + i - lat) & dM;
      oL[i] = (dL[r] * (1 - gm) + sl * gm) * go;
      oR[i] = (dR[r] * (1 - gm) + sr * gm) * go;
      this.rN += paso;
    }
    return true;
  }
}
registerProcessor('modalic-proc', ModalicProcessor);
