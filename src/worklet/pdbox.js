/* ============================================================================
   PDBOX · PURE DATA EN EL WORKLET (ver PDBOX · PURE DATA DENTRO)
   ========================================================================== */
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
   EDITAR (DAWning para Mac): la interfaz de Pd de escritorio se engancha a
   este Pd. Sus bytes llegan en `{t:'gui', b}` y los de Pd salen en uno por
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
    /* BLOQUES QUE NO SON MÚLTIPLO DE 64 (5-dic-2026, fase 6 del Mac). Pd calcula
       de 64 en 64 (su «tick») y `procesar` sólo sabe de eso: con bloques de
       32 o de 96 —el motor nativo abre el aparato con 16, 32…— leía entrada
       que no existía, el tiempo de Pd corría a otro paso y un efecto sacaba
       NaN. Ahora, con esos bloques, los ticks van por CELDAS de 64 contadas
       desde la trama 0, cada una en su búfer (`cS`):
       · un instrumento calcula la celda entera en cuanto el bloque entra en
         ella, con las notas hasta su final, y saca lo que toca: lo mismo,
         muestra a muestra, que con bloques de 128, sin retardo;
       · un efecto no tiene la entrada de la celda hasta que acaba, así que
         va una celda por detrás (64 muestras, `cuanto`), como EQLin.
       Con bloques múltiplo de 64, lo de siempre. */
    this.fBase = 0; this.celdaF = -1; this.cuanto = this.inst ? 0 : 64;
    this.cE = [new Float32Array(64), new Float32Array(64)];
    this.cS = []; for (let i = 0; i < 2 + this.naux; i++) this.cS.push(new Float32Array(64));
    this.antes = o0 => {
      const q = this.notas, lim = this.fBase + o0 + 64;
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
  /* Un bloque que no es múltiplo de 64, por celdas (ver el constructor). */
  porCeldas(n) {
    const f = currentFrame, S = this.cS, E = this.cE, sal = this.sal, ent = this.ent, ns = 2 + this.naux;
    for (let a = 0; a < n;) {
      const q = (f + a) % 64, b = Math.min(n, a + 64 - q), c0 = f + a - q;
      if (this.inst) {
        if (this.celdaF !== c0) { this.celdaF = c0; this.fBase = c0; this.pd.procesar(E, S, 64, this.antes); }
        for (let c = 0; c < ns; c++) { const y = sal[c]; if (y) for (let i = a; i < b; i++) y[i] = S[c][q + i - a]; }
      } else {
        for (let c = 0; c < 2; c++) {
          const y = sal[c], x = ent[c], e = E[c], s = S[c];
          if (y) for (let i = a; i < b; i++) y[i] = s[q + i - a];
          for (let i = a; i < b; i++) e[q + i - a] = x ? x[i] : 0;
        }
        if (q + b - a === 64) { this.fBase = c0; this.pd.procesar(E, S, 64, null); }
      }
      a = b;
    }
  }
  process(inputs, outputs) {
    if (this.sucio) { this.abre(); this.celdaF = -1; for (const x of this.cS) x.fill(0); }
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
    try {
      if (n % 64) this.porCeldas(n);
      else { this.fBase = currentFrame; this.pd.procesar(this.ent, this.sal, n, this.inst ? this.antes : null); }
    }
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

/* --- BANDITO · el DRIVE ---
   Uno de los cuatro previos de RetrAmp (banner PREVIOS DE RETRAMP) detrás
   del banco: las mismas clases, no unas parecidas —`PreClaseA`,
   `PreDiscreto`, `PreValvula` (voz MODERNA) y `PreConsola`—, y el MODELO en
   el mismo orden que el de RetrAmp. Va DETRÁS del banco y delante de la
   Mezcla, así que lo que empuja cada previo es lo que sale de las bandas: con
   la secuencia, las bandas que suben el Realce lo aprietan más que las que
   baja el Foco, y el carácter se mueve con el patrón.
   · DRIVE es la GANANCIA del previo, en dB, y su SALIDA la devuelve:
     −DRIVE·BND_DRV_COMP. Con material de mezcla a −18 dBFS RMS —el 0 VU de
     los previos— un previo a 0 dB está en su punto de trabajo; a +12 empieza a
     notarse y a +24 ya es distorsión.
   · LATENCIA FIJA, `SOBRE4_LAT`: los previos corren a ×4 con `Sobre(4)`. Lo
     que no pasa por el previo —la entrada para la Mezcla y la salida del banco
     con el Drive en OFF— va por una línea de las mismas 36 muestras, así que
     la Mezcla suma vías alineadas y la latencia no cambia con el mando.
   · EN OFF NO SE CALCULA: la salida es la del banco retrasada, MUESTRA A
     MUESTRA. Al salir de OFF el previo arranca de cero, corre
     `BND_DRV_PREVIO` sin oírse —se llena su sobremuestreador y se asientan
     sus acoplos— y entra fundido en `BND_DRV_RAMPA`; al volver a OFF sale con
     el mismo fundido y deja de calcular. Sin el previo, las primeras 36
     muestras del que entra salen a cero y el fundido se oye como un hueco.
   · CAMBIAR DE MODELO SONANDO: lo de RetrAmp. El que entra arranca de cero,
     corre `BND_DRV_PREVIO` sin oírse y se funde en `BND_DRV_FUNDIDO`, con la
     salida dividida por la suma de los pesos.
   · EL MANDO SE DESLIZA EN dB, a lo sumo `BND_DRV_PASO` por bloque (12 dB
     en unos 110 ms a 48 kHz, los 30 en 270), y en cada paso la GANANCIA y
     la SALIDA del previo se mueven juntas. Dárselas de golpe no vale aunque
     los previos las deslicen: cada una por su lado en 10 ms, el producto se
     infla por el camino. Y deprisa tampoco: el previo tarda en asentarse
     —sus acoplos rectifican y el punto de trabajo se corre con el nivel—.
     Medido con un 220 Hz a −12 dBFS, bajando de +12 a casi nada: de golpe,
     una loma de 4,2 dB; a 1,5 dB por bloque, de 2,1; a 0,5, de 0,5; a 0,3,
     de 0,25. Sin el previo, encender el Drive o cambiar de modelo deja un
     escalón: la segunda diferencia de la salida sube 18 veces. */
const BND_DRV_PREVIO = 0.03, BND_DRV_FUNDIDO = 0.02, BND_DRV_RAMPA = 0.01;   // s
const BND_DRV_PASO = 0.3;      // dB por bloque, lo más que se mueve el Drive: ver EL MANDO
class BndDrive {
  constructor(sr, drv, mod) {
    this.m = [new PreClaseA(sr), new PreDiscreto(sr), new PreValvula(sr), new PreConsola(sr)];
    this.w = new Float64Array(4);
    this.mod = BndDrive.modelo(mod); this.w[this.mod] = 1;
    this.nPrevio = Math.round(BND_DRV_PREVIO * sr); this.previo = 0;
    this.dW = 1 / Math.round(BND_DRV_FUNDIDO * sr); this.dA = 1 / Math.round(BND_DRV_RAMPA * sr);
    // las cuatro líneas de SOBRE4_LAT —entrada y banco, L y R— en un anillo de 64
    this.r = new Float64Array(4 * 64); this.rp = 0;
    this.q = { gan: 0, sal: 0 };
    this.gT = 0; this.gA = 0;          // el Drive al que va y el que tienen puesto los previos, dB
    this.a = 0; this.aT = 0; this.vivo = false;
    this.xL = 0; this.xR = 0; this.yL = 0; this.yR = 0;
    this.ganancia(drv, true);
  }
  static modelo(v) { return Math.max(0, Math.min(3, Math.round(+v) || 0)); }
  aplicar() {
    const q = this.q; q.gan = this.gA; q.sal = -this.gA * BND_DRV_COMP;
    for (let k = 0; k < 4; k++) this.m[k].set(q);
  }
  /* Al nacer ya encendido entra de golpe: el previo empieza a la vez que la
     señal, y no hay nada que fundir. Desde parado, el previo que entra toma
     el Drive de golpe —todavía no se oye—; sonando, se desliza en `bloque()`. */
  ganancia(v, deGolpe) {
    v = Math.max(0, Math.min(BND_DRV_MAX, +v || 0));
    const on = v > BND_DRV_OFF;
    this.gT = v; this.aT = on ? 1 : 0;
    if (on && !this.vivo) {
      this.gA = v; this.aplicar();
      const M = this.m[this.mod]; M.reset(); M.set(this.q);
      this.w.fill(0); this.w[this.mod] = 1; this.vivo = true;
      if (deGolpe) { this.a = 1; this.previo = 0; } else this.previo = this.nPrevio;
    } else if (deGolpe) { this.gA = v; this.aplicar(); }
  }
  cambiarModelo(v) {
    const m = BndDrive.modelo(v);
    if (m === this.mod) return;
    if (!this.vivo) { this.w.fill(0); this.w[m] = 1; this.mod = m; return; }
    if (this.w[m] === 0) { this.m[m].reset(); this.m[m].set(this.q); this.previo = this.nPrevio; }
    else this.previo = 0;
    this.mod = m;
  }
  /* Una muestra estéreo: `x` es la entrada y `y` la salida del banco. Deja la
     entrada retrasada en `xL`/`xR` y lo que sale del Drive en `yL`/`yR`. */
  paso(xl, xr, yl, yr) {
    const r = this.r, p = this.rp, j = p * 4, k = ((p - SOBRE4_LAT) & 63) * 4;
    r[j] = xl; r[j + 1] = xr; r[j + 2] = yl; r[j + 3] = yr;
    this.xL = r[k]; this.xR = r[k + 1];
    const dL = r[k + 2], dR = r[k + 3];
    this.rp = (p + 1) & 63;
    if (!this.vivo) { this.yL = dL; this.yR = dR; return; }
    const m = this.m, w = this.w, mod = this.mod;
    if (this.previo > 0) this.previo--;
    else {
      if (w[mod] !== 1 || w[0] + w[1] + w[2] + w[3] !== 1)
        for (let n = 0; n < 4; n++) w[n] = n === mod ? Math.min(1, w[n] + this.dW) : Math.max(0, w[n] - this.dW);
      if (this.a !== this.aT) this.a = this.a < this.aT ? Math.min(1, this.a + this.dA) : Math.max(0, this.a - this.dA);
    }
    /* Cada modelo que suena con su peso, y el que entra durante su previo.
       La suma nunca es cero: al cambiar, el de antes sigue pesando. */
    let s = 0, pl = 0, pr = 0;
    for (let n = 0; n < 4; n++) {
      if (w[n] === 0 && n !== mod) continue;
      const M = m[n]; M.paso(yl, yr);
      s += w[n]; pl += w[n] * M.yL; pr += w[n] * M.yR;
    }
    pl /= s; pr /= s;
    const a = this.a;
    if (a === 1) { this.yL = pl; this.yR = pr; }
    else { this.yL = dL + (pl - dL) * a; this.yR = dR + (pr - dR) * a; }
    if (a === 0 && this.aT === 0 && this.previo === 0) this.vivo = false;
  }
  /* Una vez por bloque: el Drive, deslizado, y la red de la VÁLVULA, que pide
     `sano()` una vez por bloque (sus NOTAS). */
  bloque() {
    if (!this.vivo) return;
    if (this.gA !== this.gT) {
      const d = this.gT - this.gA;
      this.gA = Math.abs(d) <= BND_DRV_PASO ? this.gT : this.gA + Math.sign(d) * BND_DRV_PASO;
      this.aplicar();
    }
    if (this.w[2] > 0 || this.mod === 2) this.m[2].sano();
  }
}

/* --- BANDITO ---
   Las catorce bandas en paralelo, cada una sus dos biquads en forma directa
   traspuesta, y cada una con su ganancia, que se DESLIZA: 5 ms al mover un
   deslizador y, con la secuencia, lo que diga el Glide. La suma, con la
   polaridad de cada banda y BND_COMP.
   LA SECUENCIA: un paso del patrón por División. Cada paso es un número de
   catorce bits, uno por banda: las encendidas en ese paso suben el Realce y
   las demás bajan lo que diga el Foco —al 100 %, callan—. El paso sale de la
   posición del transporte, como en BeatFlux: con el proyecto sonando, el
   mismo pulso cae siempre en el mismo paso, en vivo y al exportar, y saltar
   el cabezal no descoloca nada. Con el transporte PARADO corre suelto al
   tempo del proyecto, para que se oiga mientras se ajusta.
   Cuando cambia el paso se lo dice a la interfaz (`{t:'paso'}`), que enciende
   la columna en la rejilla. La RESONANCIA rehace los coeficientes, deslizada
   en bloques de 64 muestras.
   EL DRIVE va detrás de la suma y delante de la Mezcla (`BndDrive`, arriba),
   y con él las dos vías de la Mezcla llegan retrasadas `SOBRE4_LAT`. */
class BanditoProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const q = (o && o.processorOptions && o.processorOptions.p) || {};
    this.p = Object.assign({ res: 0, mix: 1, out: 0, seq: 0, pasos: 8, divb: 0.25, dir: 0, realce: 6, foco: 80, glide: 30, bpm: 120, drv: 0, dmod: 0 }, q);
    for (let i = 1; i <= BND_N; i++) if (this.p['l' + i] === undefined) this.p['l' + i] = 0;
    for (let i = 1; i <= BND_PASOS; i++) if (this.p['s' + i] === undefined) this.p['s' + i] = BND_PATRON[i - 1];
    this.rs = +this.p.res / 100;
    this.co = bndCoefs(this.rs, sampleRate);
    this.z = [new Float64Array(BND_N * 4), new Float64Array(BND_N * 4)];
    this.g = new Float64Array(BND_N); this.tg = new Float64Array(BND_N);
    this.paso = -1; this.libre = 0; this.tr = null;
    this.ms = Math.pow(10, (+this.p.out || 0) / 20);
    this.dr = new BndDrive(sampleRate, +this.p.drv || 0, this.p.dmod);
    this.objetivos();
    this.g.set(this.tg);
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') {
        this.p[m.k] = +m.v;
        if (m.k === 'drv') this.dr.ganancia(+m.v, false);
        else if (m.k === 'dmod') this.dr.cambiarModelo(+m.v);
        return;
      }
      if (m.t === 'tr') this.tr = m.on ? m : null;
    };
  }
  /* Las ganancias a las que van las bandas, con el paso que suena. */
  objetivos() {
    const p = this.p, seq = p.seq > 0.5;
    const mask = seq && this.paso >= 0 ? (+p['s' + (this.paso + 1)] | 0) : 0;
    const re = Math.pow(10, (+p.realce || 0) / 20), fo = 1 - Math.max(0, Math.min(100, +p.foco || 0)) / 100;
    for (let i = 0; i < BND_N; i++) {
      let gi = bndGan(p['l' + (i + 1)]);
      if (seq) gi *= (mask >> i) & 1 ? re : fo;
      this.tg[i] = gi;
    }
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0], p = this.p;
    const oL = out[0], oR = out[1] || out[0], n = oL.length;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    /* La resonancia, deslizada: un salto de coeficientes en un filtro de
       banda estrecha suena. (6t) Un paso al empezar cada celda de 128 contada
       desde la trama 0, y el Drive (`dr.bloque()`) al acabarla: por bloque, con
       64 se deslizaban el doble de deprisa que con 128 (lo que exporta). */
    const trs = Math.max(0, Math.min(1, (+p.res || 0) / 100)), f0 = currentFrame;
    for (let ch = 0; ch < 2; ch++) { const z = this.z[ch]; for (let j = 0; j < z.length; j++) if (!(z[j] === z[j])) { z.fill(0); break; } }
    const seq = p.seq > 0.5, div = Math.max(1 / 64, +p.divb || 0.25);
    const nP = Math.max(1, Math.min(BND_PASOS, Math.round(+p.pasos) || 1)), dir = Math.max(0, Math.min(3, Math.round(+p.dir) || 0));
    const spbL = 60 / Math.max(20, +p.bpm || 120);
    const glide = seq ? Math.max(0.005, (+p.glide || 0) / 1000) : 0.005;
    const aG = 1 - Math.exp(-1 / (glide * sampleRate));
    const mix = Math.max(0, Math.min(1, +p.mix)), tms = Math.pow(10, (+p.out || 0) / 20);
    const co = this.co, g = this.g, tg = this.tg, tr = this.tr, dr = this.dr;
    this.objetivos();
    for (let i = 0; i < n; i++) {
      if ((f0 + i) % 128 === 0 && this.rs !== trs) {
        this.rs += (trs - this.rs) * 0.3; if (Math.abs(trs - this.rs) < 1e-4) this.rs = trs;
        bndCoefs(this.rs, sampleRate, this.co);
      }
      let xl = 0, xr = 0, yl = 0, yr = 0;
      if (seq) {
        const pos = tr ? tr.b + ((currentFrame + i) / sampleRate - tr.ct) / tr.spb : this.libre + i / (sampleRate * spbL);
        const k = bndPaso(pos, div, nP, dir);
        if (k !== this.paso) { this.paso = k; this.objetivos(); this.port.postMessage({ t: 'paso', i: k }); }
      } else if (this.paso !== -1) { this.paso = -1; this.objetivos(); this.port.postMessage({ t: 'paso', i: -1 }); }
      for (let b = 0; b < BND_N; b++) if (g[b] !== tg[b]) { g[b] += (tg[b] - g[b]) * aG; if (Math.abs(tg[b] - g[b]) < 1e-7) g[b] = tg[b]; }
      if (this.ms !== tms) { this.ms += (tms - this.ms) * 0.002; if (Math.abs(tms - this.ms) < 1e-7) this.ms = tms; }
      for (let ch = 0; ch < 2; ch++) {
        const x = ch ? (iR ? iR[i] : 0) : (iL ? iL[i] : 0), z = this.z[ch];
        let suma = 0;
        for (let b = 0; b < BND_N; b++) {
          const j = b * 10, s = b * 4;
          const y1 = co[j] * x + z[s];
          z[s] = co[j + 1] * x - co[j + 3] * y1 + z[s + 1];
          z[s + 1] = co[j + 2] * x - co[j + 4] * y1;
          const y2 = co[j + 5] * y1 + z[s + 2];
          z[s + 2] = co[j + 6] * y1 - co[j + 8] * y2 + z[s + 3];
          z[s + 3] = co[j + 7] * y1 - co[j + 9] * y2;
          if (g[b]) suma += g[b] * BND_POL[b] * y2;
        }
        const y = suma * BND_COMP;
        if (ch) { xr = x; yr = y; } else { xl = x; yl = y; }
      }
      /* El Drive, y la Mezcla con las dos vías alineadas: la entrada sale de
         `dr` retrasada lo mismo que el previo. */
      dr.paso(xl, xr, yl, yr);
      const ms = this.ms;
      oL[i] = (dr.xL + (dr.yL - dr.xL) * mix) * ms;
      oR[i] = (dr.xR + (dr.yR - dr.xR) * mix) * ms;
      if ((f0 + i + 1) % 128 === 0) dr.bloque();
    }
    if (!tr) this.libre += n / (sampleRate * spbL);
    return true;
  }
}
registerProcessor('bandito-proc', BanditoProcessor);

/* --- EQLIBRUM ---
   La convolución con el filtro de fase lineal, por PARTICIONES UNIFORMES en
   el dominio de la frecuencia: el filtro, de 8191 coeficientes, se corta en
   trozos de 128 —el bloque de un `process()`— y cada bloque de entrada se
   multiplica por todos ellos contra la historia de bloques, con FFT de 256.
   Como el trozo mide lo mismo que el bloque, la convolución NO AÑADE
   LATENCIA: la única es la del filtro, la mitad de su largo (`eqlLat`), y es
   la que declara la ficha.
   · EL MEDIO Y LOS LADOS VAN EN UNA SOLA FFT: m + j·s es una señal compleja,
     y su espectro se separa en el de m y el de s por la simetría de los
     reales. Igual a la vuelta: Ym + j·Ys da m en la parte real y s en la
     imaginaria. Una FFT de ida y otra de vuelta por bloque para los dos.
   · Los espectros de las particiones llegan HECHOS del hilo principal
     (`eqlNucleo`): aquí no se diseña nada, y cambiar una banda no le cuesta al
     hilo de audio más que fundir.
   · CAMBIAR LA CURVA FUNDE: el filtro nuevo entra en una ranura aparte y las
     dos salidas se cruzan en 16 bloques (unos 43 ms). Lo que llegue mientras,
     espera a que acabe y entra el último.
   · CON LA CURVA PLANA —ninguna banda que haga nada— no hay convolución: la
     salida es la entrada retrasada, MUESTRA A MUESTRA. La historia de bloques
     se sigue llevando, para que la curva siguiente entre limpia. */
const EQL_B = 128;
class EqlibrumProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const po = (o && o.processorOptions) || {};
    const K = eqlTaps(sampleRate), D = (K - 1) / 2, B = EQL_B, N2 = 2 * B;
    this.K = K; this.D = D; this.P = Math.ceil(K / B);
    this.re = new Float64Array(N2); this.im = new Float64Array(N2);
    this.ant = [new Float64Array(B), new Float64Array(B)];      // el bloque anterior de m y s
    this.fm = new Float32Array(this.P * (B + 1) * 2);           // historia de espectros, medio
    this.fs = new Float32Array(this.P * (B + 1) * 2);           // y lados
    this.cab = 0;                                               // dónde va el último
    this.ym = new Float64Array((B + 1) * 2); this.ys = new Float64Array((B + 1) * 2);
    this.sal = [new Float64Array(B * 2), new Float64Array(B * 2)];   // L/R de cada ranura
    const L2 = 1 << Math.ceil(Math.log2(D + B + 2));
    this.rl = new Float32Array(L2); this.rr = new Float32Array(L2); this.rm = L2 - 1; this.rp = 0;
    this.A = po.nuc || null; this.Bn = null; this.pend = null;
    this.fa = 1; this.dF = 1 / 16;
    // las dos colas de una celda, para los bloques que no son múltiplo de ella (ver process)
    this.fifo = null;
    this.colas = { eL: new Float32Array(B), eR: new Float32Array(B), sL: new Float32Array(B), sR: new Float32Array(B),
      tL: new Float32Array(B), tR: new Float32Array(B), j: 0 };
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'nuc') { if (this.fa < 1) this.pend = m.nuc; else { this.Bn = m.nuc; this.fa = 0; } }
    };
  }
  /* La salida de una ranura para el bloque, en `o` (L de 0 a B, R de B a 2B). */
  ranura(nuc, o, iL, iR) {
    const B = EQL_B;
    if (!nuc || nuc.plano) {
      const g = nuc ? nuc.g : 1, rl = this.rl, rr = this.rr, m = this.rm;
      for (let i = 0; i < B; i++) {
        const j = (this.rp - B + i - this.D) & m;
        o[i] = g === 1 ? rl[j] : rl[j] * g; o[B + i] = g === 1 ? rr[j] : rr[j] * g;
      }
      return;
    }
    const P = this.P, W = (B + 1) * 2, ym = this.ym, ys = this.ys, hm = nuc.m, hs = nuc.s, fm = this.fm, fs = this.fs;
    ym.fill(0); ys.fill(0);
    for (let q = 0; q < P; q++) {
      const h = ((this.cab - q) % P + P) % P * W, k = q * W;
      for (let b = 0; b < W; b += 2) {
        const xr = fm[h + b], xi = fm[h + b + 1], ar = hm[k + b], ai = hm[k + b + 1];
        ym[b] += xr * ar - xi * ai; ym[b + 1] += xr * ai + xi * ar;
        const sr2 = fs[h + b], si = fs[h + b + 1], br = hs[k + b], bi = hs[k + b + 1];
        ys[b] += sr2 * br - si * bi; ys[b + 1] += sr2 * bi + si * br;
      }
    }
    /* Z = Ym + j·Ys, con su mitad de arriba conjugada. */
    const re = this.re, im = this.im, N2 = 2 * B;
    for (let k = 0; k <= B; k++) {
      const a = ym[2 * k], b2 = ym[2 * k + 1], c = ys[2 * k], d = ys[2 * k + 1];
      re[k] = a - d; im[k] = b2 + c;
      if (k > 0 && k < B) { re[N2 - k] = a + d; im[N2 - k] = c - b2; }
    }
    fft(re, im, true);
    for (let i = 0; i < B; i++) { const mm = re[B + i], ss = im[B + i]; o[i] = mm + ss; o[B + i] = mm - ss; }
  }
  /* DE 128 EN 128 (29-nov-2026, fase 1 del motor nativo). La convolución va
     por celdas de EQL_B muestras: con un bloque que es múltiplo de la celda y
     empieza en ella, se recorren las celdas una tras otra y sale lo mismo,
     bit a bit, que con bloques de 128. Con un bloque más corto o descolocado
     la celda no está entera hasta más tarde: entonces entra y sale por dos
     colas de una celda (`fifo`), y lo que sale lleva EQL_B muestras más de
     retardo. Una vez en las colas, se queda en ellas: cambiar de camino a
     mitad cortaría el sonido. `probar_cuanto` lo comprueba con la marca
     `cuanto` de la clase: exacto con 256 y 1024, y desplazado EQL_B con 32,
     64 y 96. */
  static get cuanto() { return EQL_B; }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const oL = out[0], oR = out[1] || out[0], n = oL.length, B = EQL_B;
    const iL = inp && inp[0], iR = inp && (inp[1] || inp[0]);
    if (!this.fifo && n % B === 0 && currentFrame % B === 0) {
      for (let o = 0; o < n; o += B) this.celda(iL, iR, oL, oR, o);
      return true;
    }
    if (!this.fifo) this.fifo = this.colas;
    const F = this.fifo;
    for (let i = 0; i < n; i++) {
      F.eL[F.j] = iL ? iL[i] : 0; F.eR[F.j] = iR ? iR[i] : 0;
      oL[i] = F.sL[F.j]; oR[i] = F.sR[F.j];
      if (++F.j === B) {
        this.celda(F.eL, F.eR, F.tL, F.tR, 0);
        F.sL.set(F.tL); F.sR.set(F.tR); F.j = 0;
      }
    }
    return true;
  }
  /* Una celda de EQL_B muestras: de iL/iR desde `o` a oL/oR desde `o`. */
  celda(iL, iR, oL, oR, o) {
    const B = EQL_B;
    /* Lo seco, al anillo de lo que sale retrasado. */
    const rl = this.rl, rr = this.rr, m = this.rm;
    for (let i = 0; i < B; i++) {
      const l = iL ? iL[o + i] : 0, r = iR ? iR[o + i] : 0;
      rl[(this.rp + i) & m] = l; rr[(this.rp + i) & m] = r;
    }
    this.rp = (this.rp + B) & m;
    /* El espectro de [anterior, actual] de m + j·s, separado en los dos. */
    const re = this.re, im = this.im, N2 = 2 * B, aM = this.ant[0], aS = this.ant[1];
    for (let i = 0; i < B; i++) {
      const l = iL ? iL[o + i] : 0, r = iR ? iR[o + i] : 0;
      re[i] = aM[i]; im[i] = aS[i];
      const mm = (l + r) * 0.5, ss = (l - r) * 0.5;
      re[B + i] = mm; im[B + i] = ss; aM[i] = mm; aS[i] = ss;
    }
    fft(re, im, false);
    this.cab = (this.cab + 1) % this.P;
    const W = (B + 1) * 2, h = this.cab * W, fm = this.fm, fs = this.fs;
    for (let k = 0; k <= B; k++) {
      const kk = (N2 - k) % N2, ar = re[k], ai = im[k], br = re[kk], bi = -im[kk];
      fm[h + 2 * k] = (ar + br) * 0.5; fm[h + 2 * k + 1] = (ai + bi) * 0.5;
      /* (X − conj X(N−k)) / 2j */
      const dr = (ar - br) * 0.5, di = (ai - bi) * 0.5;
      fs[h + 2 * k] = di; fs[h + 2 * k + 1] = -dr;
    }
    const sA = this.sal[0];
    this.ranura(this.A, sA, iL, iR);
    if (this.fa < 1) {
      const sB = this.sal[1];
      this.ranura(this.Bn, sB, iL, iR);
      const a0 = this.fa, a1 = Math.min(1, this.fa + this.dF);
      for (let i = 0; i < B; i++) {
        const a = a0 + (a1 - a0) * (i / B);
        oL[o + i] = sA[i] + (sB[i] - sA[i]) * a; oR[o + i] = sA[B + i] + (sB[B + i] - sA[B + i]) * a;
      }
      this.fa = a1;
      if (this.fa >= 1) {
        this.A = this.Bn; this.Bn = null;
        if (this.pend) { this.Bn = this.pend; this.pend = null; this.fa = 0; }
      }
    } else for (let i = 0; i < B; i++) { oL[o + i] = sA[i]; oR[o + i] = sA[B + i]; }
  }
}
registerProcessor('eqlibrum-proc', EqlibrumProcessor);
