/* ============================ DUSKING · LA ESCUCHA ============================
   Lo que hay entre el máster y los altavoces, y lo que miden los medidores
   (Lord Labsubs, 23-dic-2026; el diseño, en `claude/dusking.md`).

     tema → ganancia y fundidos → sus efectos → su nivel ─┐
                                                          ├→ máster → MEDIDORES y publicación
                                                          │     └→ gP ┐
     cada tema antes de sus efectos ─→ crudo ────────────→ gC ├→ Mono → Atenuar → la Escucha → altavoces
     la canción de referencia ──────────────────────────→ gR ┘

   LO QUE SE PUBLICA NO PASA POR AQUÍ. Los cuatro botones —Mono, Atenuar, Sin
   efectos, Igualar nivel— y la cadena de la Escucha (la corrección de unos
   monitores o de unos cascos) sólo cambian lo que llega a los altavoces: los
   medidores cuelgan del máster y dicen lo que va a tener el disco. Por eso
   nada de esto existe en un render: `OIR` sólo se monta en el motor en vivo.

   LA ESCUCHA ES UN RETORNO del proyecto, `P.returns[0]`, marcado con
   `escucha`. Así su cadena es una más —se arrastra, se deshace, guarda el
   estado de sus plugins, se cambia sonando— y sólo se aparta en tres cosas: no
   recibe envíos, le entra lo que sale del máster y sale a los altavoces.

   SIN EFECTOS no apaga nada: cruza a la señal de antes de los efectos, con los
   mismos niveles y retrasada lo que tarda la otra (S, la latencia del
   sistema). Los efectos siguen corriendo, así que volver es instantáneo y los
   compresores no arrancan de cero.

   IGUALAR NIVEL quita el engaño de siempre: lo que suena más fuerte parece
   mejor. Mide lo que suena con efectos, sin ellos y la referencia en los
   últimos seis segundos, y BAJA lo que esté más fuerte. Nunca sube nada. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { OIR: { get: () => OIR, enumerable: true, configurable: true } });
const ATENUA = 0.1;                      // 20 dB menos
const CRUCE = 0.012;                     // la constante de los cruces entre una señal y otra, en segundos
const VENTANA = 60;                      // tramos de 100 ms que se comparan al igualar

/* La sonoridad de los últimos seis segundos, sin los silencios. */
class Ventana {
  constructor() { this.v = new Float64Array(VENTANA); this.n = 0; }
  olvida() { this.n = 0; }
  mete(e) { if (e > 1.2e-7) this.v[this.n++ % VENTANA] = e; }               // −70 LUFS
  /* −70 y menos no cuentan, ni lo que quede 10 dB por debajo de la media. */
  get lufs() {
    const k = Math.min(this.n, VENTANA); if (k < 5) return null;
    let s = 0; for (let i = 0; i < k; i++) s += this.v[i];
    const puerta = s / k / 10; let t = 0, m = 0;
    for (let i = 0; i < k; i++) if (this.v[i] >= puerta) { t += this.v[i]; m++; }
    return -0.691 + 10 * Math.log10(t / m);
  }
}

const OIR = {
  mono: false, atenuar: false, sinEfectos: false, igualar: false,
  fuente: 'master',                      // lo que miran los medidores: 'master', 'tema' o 'ref'
  ref: null,                             // la referencia elegida: { id, bufId, lufs }
  /* Lo medido de cada fuente vive aquí y no en el nodo: cambiar de una a otra
     no pierde la integrada del disco. */
  med: { master: null, tema: null, ref: null },
  _v: null, _dB: { p: 0, c: 0, r: 0 }, _tema: null,

  escucha(p) { return ((p || P).returns || []).find(r => r.escucha) || null; },
  /* La referencia suena sólo mientras sus medidores están a la vista. */
  get oyeRef() { return OIR.fuente === 'ref' && !!OIR.ref && BUFFERS.has(OIR.ref.bufId); },

  /* ---- los nodos ---- */
  montar(m) {
    const c = m.ctx, g = v => { const n = c.createGain(); n.gain.value = v == null ? 1 : v; return n; };
    const x = m.oir = { par: 0,
      crudo: g(), crudoVol: g(), crudoRet: null, temas: g(), refIn: g(),
      gP: g(), gC: g(0), gR: g(0), suma: g(), est: g(), mono: g(0), dim: g(), vis: g(), sp: null };
    x.gP.connect(x.suma); x.gC.connect(x.suma); x.gR.connect(x.suma);
    x.crudoVol.connect(x.gC); x.refIn.connect(x.gR);
    /* Mono: un nodo de un solo canal suma los dos a la mitad y los devuelve
       iguales a los dos lados. Lo que ya era igual en los dos no cambia. */
    x.mono.channelCount = 1; x.mono.channelCountMode = 'explicit';
    x.suma.connect(x.est); x.suma.connect(x.mono); x.est.connect(x.dim); x.mono.connect(x.dim);
    x.vis.channelCount = 2; x.vis.channelCountMode = 'explicit';
    x.partido = c.createChannelSplitter(2); x.vis.connect(x.partido);
    x.anL = c.createAnalyser(); x.anR = c.createAnalyser();
    [x.anL, x.anR].forEach((a, i) => { a.fftSize = 16384; a.smoothingTimeConstant = 0; x.partido.connect(a, i); });
    OIR._v = { p: new Ventana(), c: new Ventana(), r: new Ventana() };
    Object.keys(OIR.med).forEach(k => { OIR.med[k] = new LufsMedidor(false); });
    x.lm = OIR.lector(m, (e, tp) => { OIR._v.p.mete(e); OIR.anota('master', m, e, tp, true); });
  },
  /* Parado, el medidor baja hasta el silencio y ahí se queda: la historia de
     los últimos sesenta segundos no corre sola. */
  anota(k, m, e, tp, vale) { const q = OIR.med[k]; if (m.playing || q.m > -70) q.bloque(e, tp, m.playing && vale); },
  /* Un medidor de sonoridad: llama a `fn(energía, pico real)` cada 100 ms. */
  lector(m, fn) {
    const n = nuevoWorklet(m.ctx, 'lufs-proc', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit', processorOptions: { fino: MEDIDA.FINO } });
    n.port.onmessage = e => { const d = e.data; if (d && d.length >= 2) fn(d[0], d[1]); };
    return n;
  },
  /* Tras `masterGain.disconnect()`: lo que cuelga del máster, y a qué par sale. */
  salida(m, par) {
    const x = m.oir; x.par = par;
    m.masterGain.connect(x.gP); m.masterGain.connect(x.lm);
    if (OIR.fuente === 'master') m.masterGain.connect(x.vis);
    const r = OIR.escucha(m.P), h = r && m.nodes.get(r.id);
    if (h) { h.out.disconnect(); OIR.salir(m, h); }
  },
  /* La salida de la Escucha a los altavoces. */
  salir(m, h) { m.soltarPar(h.spOut); h.spOut = m.aPar(h.out, m.oir.par); },
  /* Con el grafo recién montado: la entrada de la Escucha y el retraso de lo
     que va sin efectos son nodos de este grafo. */
  enganchar(m) {
    const x = m.oir, i = m.P.returns.findIndex(r => r.escucha);
    x.dim.disconnect(); m.soltarPar(x.sp); x.sp = null;
    if (i >= 0) x.dim.connect(m.returnBus[i]); else x.sp = m.aPar(x.dim, x.par);
    x.crudo.disconnect();
    if (m.pdc.activoS) x.crudo.connect(m.pdcNodo(p => p.S)).connect(x.crudoVol); else x.crudo.connect(x.crudoVol);
    m.masterIn.connect(x.temas);
    OIR.lectores(m); OIR.poner(m, true);
  },
  /* Sólo se mide lo que hace falta: el disco, siempre; los temas y la
     referencia, si se miran; lo de sin efectos, si hay que igualar. */
  lectores(m) {
    const x = m.oir, pon = (k, si, nodo, fn) => {
      if (!!x[k] === si) return;
      if (si) nodo.connect(x[k] = OIR.lector(m, fn));
      else { try { nodo.disconnect(x[k]); } catch (e) { globalThis.calla?.(e); } finWorklets([x[k]]); x[k] = null; }
    };
    pon('lt', OIR.fuente === 'tema', x.temas, (e, tp) => OIR.anota('tema', m, e, tp, true));
    pon('lr', !!OIR.ref, x.refIn, (e, tp) => { OIR._v.r.mete(e); OIR.anota('ref', m, e, tp, OIR.oyeRef); });
    pon('lc', OIR.igualar, x.crudoVol, e => OIR._v.c.mete(e));
  },

  /* ---- los botones ---- */
  cambiar(k, v) {
    OIR[k] = v == null ? !OIR[k] : v;
    if (k === 'igualar') { OIR._v.p.olvida(); OIR._v.c.olvida(); }     // que las dos cuenten lo mismo
    if (E && E.oir) { OIR.lectores(E); OIR.poner(E); }
  },
  mirar(cual) {
    if (OIR.fuente === cual) return;
    const x = E && E.oir, nodo = k => k === 'master' ? E.masterGain : k === 'tema' ? x.temas : x.refIn;
    if (x) { try { nodo(OIR.fuente).disconnect(x.vis); } catch (e) { globalThis.calla?.(e); } nodo(cual).connect(x.vis); }
    OIR.fuente = cual;
    if (cual === 'tema') OIR.med.tema.reset();
    if (x) { OIR.lectores(E); OIR.refAlDia(E); OIR.poner(E); }
  },
  poner(m, deGolpe) {
    const x = m.oir, t = m.ctx.currentTime, d = OIR._dB;
    const set = (p, v) => { if (deGolpe) { try { p.cancelScheduledValues(0); } catch (e) { globalThis.calla?.(e); } p.value = v; } else p.setTargetAtTime(v, t, CRUCE); };
    const r = OIR.oyeRef, c = !r && OIR.sinEfectos;
    set(x.gR.gain, r ? dbToGain(d.r) : 0);
    set(x.gC.gain, c ? dbToGain(d.c) : 0);
    set(x.gP.gain, r || c ? 0 : dbToGain(d.p));
    set(x.est.gain, OIR.mono ? 0 : 1); set(x.mono.gain, OIR.mono ? 1 : 0);
    set(x.dim.gain, OIR.atenuar ? ATENUA : 1);
  },
  /* Cuánto baja cada una para que suenen igual de fuerte. Lo llama el reloj.
     La referencia se compara por su sonoridad entera con la del tema entero, si
     se han medido: con el último pasaje, un principio flojo la hundiría. */
  nivelar(m) {
    const v = OIR._v, d = OIR._dB; let q = { p: 0, c: 0, r: 0 };
    if (OIR.igualar) {
      const lp = v.p.lufs, lc = v.c.lufs, lr = OIR.ref ? (OIR.ref.lufs != null ? OIR.ref.lufs : v.r.lufs) : null;
      const T = m.P.tracks.find(t => t.id === OIR._tema), li = T && T.dusk && T.dusk.med && T.dusk.med.i;
      const mas = (z, con) => z == null || con == null || !isFinite(z) || !isFinite(con) ? null : clamp(z - con, -24, 24);
      const c = mas(lc, lp), r = mas(lr, li != null ? li : lp);
      if (c == null && r == null) q = d;
      else { const p = -Math.max(0, -Math.min(c || 0, r || 0)); q = { p, c: p - (c || 0), r: p - (r || 0) }; }
    }
    if (Math.abs(q.p - d.p) + Math.abs(q.c - d.c) + Math.abs(q.r - d.r) < 0.1) return;
    OIR._dB = q; OIR.poner(m);
  },

  /* ---- la referencia ----
     Suena con el transporte, desde donde se quedó la última vez, y da vueltas.
     No está en la línea de tiempo ni en el disco. */
  refAlDia(m) {
    const x = m.oir; if (!x) return;
    const b = OIR.oyeRef && m.playing ? BUFFERS.get(OIR.ref.bufId) : null;
    if (x.rs && (x.rs.buf !== b || x.rs.de !== OIR.ref)) OIR.refParar(m);
    if (!b || x.rs) return;
    const n = m.ctx.createBufferSource(), g = m.ctx.createGain(), t = m.ctx.currentTime;
    n.buffer = b; n.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, CRUCE);
    n.connect(g).connect(x.refIn); n.start(t, (OIR.ref.pos || 0) % b.duration);
    x.rs = { n, g, buf: b, t, de: OIR.ref };
  },
  /* Se calla y se acuerda de por dónde iba. */
  refParar(m) {
    const x = m.oir, s = x && x.rs; if (!s) return;
    const t = m.ctx.currentTime;
    s.de.pos = OIR.refSitio(); x.rs = null;
    s.g.gain.setTargetAtTime(0, t, CRUCE);
    s.n.onended = () => { s.g.disconnect(); }; s.n.stop(t + 8 * CRUCE);
  },
  refSitio() {
    const s = E && E.oir && E.oir.rs, r = s ? s.de : OIR.ref, b = s ? s.buf : r && BUFFERS.get(r.bufId); if (!b) return 0;
    return ((r.pos || 0) + (s ? Math.max(0, E.ctx.currentTime - s.t) : 0)) % b.duration;
  },
  refIr(seg) { if (!OIR.ref || !E) return; OIR.refParar(E); OIR.ref.pos = seg; OIR.refAlDia(E); },
  refElegir(r) {
    if (E) OIR.refParar(E);
    OIR.ref = r; if (OIR._v) OIR._v.r.olvida(); if (OIR.med.ref) OIR.med.ref.reset();
    if (E && E.oir) { OIR.lectores(E); OIR.refAlDia(E); OIR.poner(E); }
  },

  /* ---- el reloj ---- */
  /* `tema`, el id del que suena: al pasar a otro, su medida empieza de cero. */
  pulso(m, tema) {
    if (!m.oir) return;
    const on = !!m.playing;
    if (tema != null && tema !== OIR._tema) { OIR._tema = tema; OIR.med.tema.reset(); }
    if (on !== OIR._on) {
      OIR._on = on;
      ['master', 'tema', 'ref'].forEach(k => OIR.med[k].transporte(on));
      OIR.refAlDia(m);
    }
    OIR.nivelar(m);
  },
  reiniciar() { Object.values(OIR.med).forEach(q => q && q.reset()); }
};
})(); // ── fin de los nombres propios
