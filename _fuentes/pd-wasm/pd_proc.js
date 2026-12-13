/* ---- PdFX, PdSynth y PdDrums · el procesador ----
   Los tres usan éste. Con `inst` (PdSynth, PdDrums) no hay entrada de audio
   y las notas llegan con su muestra (`on`/`off` con `f`): cada una entra a
   [notein] justo antes del tick de 64 muestras que la contiene. Un `off` es
   una nota con velocidad 0, como manda MIDI.
   Un Pd entero (libpd en WebAssembly) por dispositivo. El módulo compilado
   llega del hilo principal (`mod`); la biblioteca de abstracciones de ELSE,
   cyclone y Pd (`lib`) llega una vez por contexto y se queda en PD_LIB, que
   comparten todos los PdFX del mismo contexto. El parche (`pd`) y sus otros
   archivos (`pdf`, un objeto ruta → texto) se abren en un Pd NUEVO cada vez:
   cargar otro parche no arrastra nada del anterior. Las macros llegan en 0..1
   (`m1`…`m8`) y aquí se convierten con lo que el parche declara.
   Sin parche, deja pasar la entrada tal cual.
   EDITAR (DAWning para Mac) y el visor (VER): una interfaz de Pd se engancha
   a este Pd (con el visor, `ver`, no se guarda nada). Sus bytes llegan en `{t:'gui', b}` y los de Pd salen en uno por
   bloque; cada medio segundo, si el parche ha cambiado, se guarda solo y sale
   en `{t:'guardado', k: 'pd' | 'pdf', v}` (el principal y sus abstracciones,
   para el proyecto). Con la interfaz enganchada, un Pd nuevo (otro parche,
   deshacer) se engancha a ella sin volver a saludar (`gui-re`: la página
   cierra las ventanas del de antes) con el «pd init» que se guardó
   (`saludo`). Ver claude/pure-data.md. */
let PD_LIB = null, PD_DIRS = null;
function pdLibDe(o) {
  if (!o) return;
  PD_LIB = new Map(); PD_DIRS = new Set(['/lib']);
  for (const k in o) {
    PD_LIB.set(k, pdUtf8(o[k]));
    for (let i = k.indexOf('/', 1); i > 0; i = k.indexOf('/', i + 1)) PD_DIRS.add(k.slice(0, i));
  }
}

class PdProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions) || {};
    if (q.lib) pdLibDe(q.lib);
    this.mod = q.mod || null;
    this.pdTxt = q.pd || ''; this.pdf = q.pdf || '';
    this.x = new Float64Array(PD_MACROS).fill(-1);
    if (q.x) for (let i = 0; i < PD_MACROS; i++) if (q.x[i] != null) this.x[i] = +q.x[i];
    this.bpm = q.bpm || 120;
    this.pd = null; this.h = 0; this.sucio = true; this.macros = [];
    this.guiOn = false; this.guiSaludo = null; this.guiT = 0; this.guiSal = []; this.macPend = [];
    this.gui = { ent: [], sal: b => this.guiSal.push(b) };
    this.ent = [null, null]; this.sal = [null, null];
    this.g = 1; this.inst = !!q.inst;
    /* PdDrums: el parche saca cada tambor por su canal (3…2+naux); aquí se
       suman a la mezcla, salvo los que se lleva una Drum Aux (`ruta`), que
       van a la salida 1 + i. */
    this.naux = q.naux | 0; this.ruta = new Uint8Array(this.naux);
    this.aux = []; for (let i = 0; i < this.naux; i++) this.aux.push(new Float32Array(BLOQUE_MAX)); this.notas = []; this.vivas = new Map();
    this.antes = o0 => {
      const q = this.notas, lim = currentFrame + o0 + 64;
      let i = 0;
      while (i < q.length && q[i].f < lim) {
        const m = q[i++];
        if (m.t === 'on') { this.vivas.set(m.id, m.p); this.pd.nota(0, m.p, Math.max(1, Math.min(127, Math.round(m.v)))); }
        else { const p = this.vivas.get(m.id); if (p != null) { this.vivas.delete(m.id); this.pd.nota(0, p, 0); } }
      }
      if (i) q.splice(0, i);
    };
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'mod') { if (m.lib) pdLibDe(m.lib); this.mod = m.mod; this.sucio = true; }
      /* el mismo parche que ya suena (lo que acaba de guardar la interfaz,
         de vuelta) no se vuelve a abrir */
      else if (m.t === 'pd') { const v = m.v || ''; if (v !== this.pdTxt || !this.pd) { this.pdTxt = v; this.sucio = true; } }
      else if (m.t === 'pdf') { const v = m.v || ''; if (v !== this.pdf || !this.pd) { this.pdf = v; this.sucio = true; } }
      else if (m.t === 'gui') {
        if (m.saludo) this.guiSaludo = m.saludo;
        if (m.b && this.guiOn) this.gui.ent.push(m.b);
        if (m.abrir) { this.guiOn = true; this.guiVer = !!m.ver; if (this.pd) this.guiEngancha(); }
        if (m.soltar) { if (this.pd && this.guiOn) this.pd.guiSoltar(); this.guiOn = false; this.guiVer = false; this.guiSaludo = null; this.gui.ent.length = 0; this.gui.off = 0; this.guiSal.length = 0; }
      }
      else if (m.t === 'on' || m.t === 'off') {
        const q = this.notas; let i = q.length;
        while (i > 0 && q[i - 1].f > m.f) i--;
        q.splice(i, 0, m);
      }
      else if (m.t === 'ruta') { if (m.i >= 0 && m.i < this.naux) this.ruta[m.i] = m.on ? 1 : 0; }
      else if (m.t === 'panic') {
        this.notas.length = 0;
        if (this.pd) this.vivas.forEach(p => this.pd.nota(0, p, 0));
        this.vivas.clear();
      }
      else if (m.t === 'p') {
        const i = /^m\d+$/.test(m.k) ? +m.k.slice(1) - 1 : -1;
        if (i >= 0 && i < PD_MACROS) { this.x[i] = +m.v; this.manda(i); }
        else if (m.k === 'vol') this.g = Math.pow(10, (+m.v || 0) / 20);
        else if (m.k === 'bpm') { this.bpm = +m.v; if (this.pd) this.pd.float('dw.tempo', this.bpm); }
      }
    };
  }
  /* La interfaz, a este Pd: la primera vez saluda; si ya saludó a otro,
     se reengancha con el «pd init» guardado. */
  guiEngancha() {
    this.gui.ent.length = 0; this.gui.off = 0;
    if (this.guiSaludo) {
      this.port.postMessage({ t: 'gui-re' });
      this.pd.guiAbrir(1);
      this.gui.ent.push(this.guiSaludo);
    } else this.pd.guiAbrir(0);
    /* Recién abierto, el parche es el del proyecto: limpio. Pd da por sucio
       un subparche al crearlo (no sabe si lo estaba) y, sin esto, la
       interfaz guardaba el parche nada más engancharse. */
    this.gui.ent.push(pdUtf8('pd-main.pd dirty 0;\n'));
  }
  /* Lo que Pd ha escrito con la interfaz enganchada (Guardar, o el guardado
     solo): el parche principal o una abstracción suya. */
  guardado(r, b) {
    if (!this.guiOn) return;
    const t = pdDeUtf8(b);
    if (r === '/p/main.pd') {
      if (t === this.pdTxt) return;
      this.pdTxt = t;
      this.port.postMessage({ t: 'guardado', k: 'pd', v: t });
      /* las macros que el parche declara ahora (se le mandan al acabar de
         guardar: aquí Pd está todavía dentro de su «menusave») */
      const M = pdMacros(t);
      for (let i = 0; i < PD_MACROS; i++) {
        const a = this.macros[i], c = M[i];
        if (JSON.stringify(a || null) === JSON.stringify(c || null)) continue;
        this.macros[i] = c;
        if (c && this.x[i] < 0) this.x[i] = pdMacroNorm(c, c.d);
        this.macPend.push(i);
      }
    } else if (r.startsWith('/p/')) {
      let x = {};
      try { x = this.pdf ? JSON.parse(this.pdf) : {}; } catch (e) { }
      const k = r.slice(3);
      if (x[k] === t) return;
      x[k] = t; this.pdf = JSON.stringify(x);
      this.port.postMessage({ t: 'guardado', k: 'pdf', v: this.pdf });
    }
  }
  manda(i) {
    const mc = this.macros[i];
    if (this.pd && mc && this.x[i] >= 0) this.pd.float(mc.r, pdMacroValor(mc, this.x[i]));
  }
  abre() {
    this.sucio = false; this.pd = null; this.vivas.clear();
    if (!this.mod || !this.pdTxt) return;
    const files = new Map();
    files.set('/p/main.pd', pdUtf8(this.pdTxt));
    let extra = {};
    try { extra = this.pdf ? JSON.parse(this.pdf) : {}; } catch (e) { }
    for (const k in extra) if (typeof extra[k] === 'string') files.set('/p/' + k.replace(/^\/+/, ''), pdUtf8(extra[k]));
    const log = [];
    let pd;
    try {
      pd = pdCrear(this.mod, { files, lib: PD_LIB || new Map(), dirs: PD_DIRS, sr: sampleRate, nin: this.inst ? 0 : 2, nout: 2 + this.naux, print: l => { if (log.length < 400) log.push(l); },
        gui: this.gui, onGuardado: (r, b) => this.guardado(r, b) });
      log.length = 0;
      for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) pd.ruta(r);
      this.h = pd.abrir('/p/main.pd');
    } catch (e) {
      this.port.postMessage({ t: 'log', error: String(e && e.message || e) });
      if (this.guiOn && this.guiSaludo) this.port.postMessage({ t: 'gui-re' });
      return;
    }
    this.pd = pd;
    this.macros = pdMacros(this.pdTxt);
    for (let i = 0; i < PD_MACROS; i++) {
      const mc = this.macros[i];
      if (mc && this.x[i] < 0) this.x[i] = pdMacroNorm(mc, mc.d);
      this.manda(i);
    }
    pd.float('dw.tempo', this.bpm);
    /* Lo que no se ha podido crear: Pd escribe el objeto y luego «... couldn't create». */
    const faltan = [];
    for (let i = 1; i < log.length; i++) if (/couldn't create/.test(log[i])) {
      const t = log[i - 1].replace(/^verbose\(\d+\):\s*/, '').trim();
      if (t && !faltan.includes(t)) faltan.push(t);
    }
    this.port.postMessage({ t: 'log', faltan, errores: log.filter(l => /^error:/.test(l)).slice(0, 20) });
    if (this.guiOn) this.guiEngancha();
  }
  process(inputs, outputs) {
    if (this.sucio) this.abre();
    const inp = inputs[0], out = outputs[0], n = out[0].length;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    if (this.inst) { this.ent[0] = this.ent[1] = null; }
    if (!this.pd) {
      if (this.inst) this.notas.length = 0;
      for (let c = 0; c < out.length; c++) { const x = this.inst ? null : c ? iR : iL; if (x) out[c].set(x); else out[c].fill(0); }
      return true;
    }
    this.ent[0] = iL; this.ent[1] = iR; this.sal[0] = out[0]; this.sal[1] = out[1] || null;
    for (let i = 0; i < this.naux; i++) this.sal[2 + i] = this.aux[i];
    try { this.pd.procesar(this.ent, this.sal, n, this.inst ? this.antes : null); }
    catch (e) {
      this.pd = null; this.port.postMessage({ t: 'log', error: String(e && e.message || e) });
      /* con la interfaz enganchada, otra vez con lo último guardado (como mucho, una vez cada 2 s) */
      const t = currentFrame / sampleRate;
      if (this.guiOn && !(t - this.tCaida < 2)) { this.tCaida = t; this.sucio = true; }
    }
    if (this.guiOn && this.pd) {
      try {
        this.pd.guiPaso();
        /* con el visor (guiVer) no se guarda: no edita, y lo tocado no va al proyecto */
        if (!this.guiVer && (this.guiT += n) >= sampleRate / 2) { this.guiT = 0; if (this.pd.sucio(this.h)) this.pd.guardar(this.h); }
        if (this.macPend.length) { for (const i of this.macPend) this.manda(i); this.macPend.length = 0; }
      } catch (e) {
        /* Pd ha caído con la interfaz: se vuelve a abrir con lo último
           guardado y se reengancha (sin eso, la ventana se queda sin Pd
           detrás y no se puede ni cerrar) */
        this.port.postMessage({ t: 'log', error: String(e && e.message || e) });
        this.pd = null; this.sucio = true; this.guiSal.length = 0; this.macPend.length = 0;
        return true;
      }
      const q = this.guiSal;
      if (q.length) {
        let l = 0; for (const x of q) l += x.length;
        const b = new Uint8Array(l); l = 0;
        for (const x of q) { b.set(x, l); l += x.length; }
        q.length = 0;
        this.port.postMessage({ t: 'gui', b }, [b.buffer]);
      }
    }
    for (let k = 0; k < this.naux; k++) {
      const x = this.aux[k];
      if (this.ruta[k]) { const o = outputs[1 + k]; if (o) for (let c = 0; c < o.length; c++) { const y = o[c]; for (let i = 0; i < n; i++) y[i] = x[i] * this.g; } }
      else for (let c = 0; c < out.length; c++) { const y = out[c]; for (let i = 0; i < n; i++) y[i] += x[i]; }
    }
    if (this.g !== 1) for (let c = 0; c < out.length; c++) { const y = out[c]; for (let i = 0; i < n; i++) y[i] *= this.g; }
    return true;
  }
}
registerProcessor('pd-proc', PdProcessor);
