/* ==== MOTOR NATIVO · EL CONTEXTO ====
   Fase 3 del motor nativo (claude/electron-motor.md, claude/mac-fase3.md,
   30-nov-2026). `ContextoNativo` tiene la cara de un AudioContext —los
   create…, los AudioParam con su línea de tiempo, connect/disconnect, los
   puertos de los worklets— y no suena: cada llamada es una orden al motor
   (en DAWning para Mac, el motor nativo; en el banco de pruebas, el mismo
   grafo en un Worker). Así los `build()` de los dispositivos, el Engine, la
   PDC y la automatización no cambian: construyen el grafo de siempre sobre
   otro contexto.

   El transporte (`tr`) es { enviar(m, transferir), alRecibir(fn) }. Lo que
   llega del motor: { t:'tiempo', f } (las muestras que lleva), { t:'msg', id,
   d } (el puerto de un worklet), { t:'foto', id, d } (lo último de un
   analizador), { t:'acabado', id } (onended), { t:'error'|'aviso', … }.

   Lo que no se imita aún está en claude/mac-fase3.md («Lo que falta»). */
const NAT_MAXF = 3.4028234663852886e38;
/* Los parámetros de cada procesador: se leen de WORKLET_SRC una vez,
   evaluándolo con un `registerProcessor` que sólo apunta las clases. */
let NAT_DESC = null;
function natDescriptores() {
  if (NAT_DESC) return NAT_DESC;
  NAT_DESC = new Map();
  try {
    const f = new Function('registerProcessor', 'sampleRate', 'currentFrame', 'currentTime', 'AudioWorkletProcessor', WORKLET_SRC);
    f((n, C) => NAT_DESC.set(n, (C.parameterDescriptors || []).map(d => Object.assign({}, d))), 48000, 0, 0, class { constructor() { this.port = { postMessage() { } }; } });
  } catch (e) { console.warn('motor nativo: no se pudieron leer los parámetros de los procesadores', e); }
  return NAT_DESC;
}

/* Un AudioParam del motor. Lleva aquí una copia de su línea de tiempo para
   que `value` diga, como en Chromium, el valor de ahora (no el último
   pedido): hay código que hace `setValueAtTime(p.value, t)` antes de una
   rampa, y con el valor pedido la rampa salía de otro sitio. */
class ParamNativo {
  constructor(nodo, nombre, def, min, max, rate) {
    this._n = nodo; this._k = nombre; this._v = def; this._ev = [];
    this.defaultValue = def; this.minValue = min; this.maxValue = max; this.automationRate = rate || 'a-rate';
  }
  _mandar(ev) { this._n.context._enviar({ o: 'p', id: this._n._id, p: this._k, ev }); return this; }
  _meter(e) { const ev = this._ev; let i = ev.length; while (i > 0 && ev[i - 1].t > e.t) i--; ev.splice(i, 0, e); if (ev.length > 64) this._podar(this._n.context.currentTime); }
  _podar(t) { const ev = this._ev; while (ev.length > 1 && ev[1].t <= t && ev[1].tipo !== 'target' && ev[1].tipo !== 'curva') { this._v = ev[1].v; ev.shift(); } }
  _valorEn(t) {
    const ev = this._ev; let v = this._v, t0 = 0;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.t > t) {
        if (e.tipo === 'lin') return v + (e.v - v) * (t - t0) / (e.t - t0);
        if (e.tipo === 'exp') return (v > 0 && e.v > 0) || (v < 0 && e.v < 0) ? v * Math.pow(e.v / v, (t - t0) / (e.t - t0)) : v;
        return v;
      }
      if (e.tipo === 'target') { if (e.v0 === undefined) e.v0 = v; const sig = ev[i + 1]; const tf = sig && sig.t <= t ? sig.t : t; v = e.v + (e.v0 - e.v) * Math.exp(-(tf - e.t) / e.tc); }
      else if (e.tipo === 'curva') { const c = e.curva, N = c.length; if (e.t + e.dur <= t) v = c[N - 1]; else { const k = (N - 1) * (t - e.t) / e.dur, j = Math.floor(k); v = j >= N - 1 ? c[N - 1] : c[j] + (c[j + 1] - c[j]) * (k - j); } }
      else v = e.v;
      t0 = e.t;
    }
    return v;
  }
  get value() { const t = this._n.context.currentTime; const v = this._ev.length ? this._valorEn(t) : this._v; return Math.fround(v < this.minValue ? this.minValue : v > this.maxValue ? this.maxValue : v); }
  set value(v) { v = +v; if (!Number.isFinite(v)) return; if (this._ev.length) this._meter({ t: this._n.context.currentTime, tipo: 'set', v }); else this._v = v; this._mandar(['valor', v]); }
  setValueAtTime(v, t) { this._meter({ t: +t, tipo: 'set', v: +v }); return this._mandar(['set', +v, +t]); }
  linearRampToValueAtTime(v, t) { this._meter({ t: +t, tipo: 'lin', v: +v }); return this._mandar(['lin', +v, +t]); }
  exponentialRampToValueAtTime(v, t) { this._meter({ t: +t, tipo: 'exp', v: +v }); return this._mandar(['exp', +v, +t]); }
  setTargetAtTime(v, t, tc) { tc = +tc; if (!(tc >= 0)) throw new RangeError('setTargetAtTime: la constante de tiempo no puede ser negativa'); this._meter(tc ? { t: +t, tipo: 'target', v: +v, tc } : { t: +t, tipo: 'set', v: +v }); return this._mandar(['target', +v, +t, tc]); }
  setValueCurveAtTime(c, t, d) { const a = Float32Array.from(c); this._meter({ t: +t, tipo: 'curva', curva: a, dur: +d, v: a[a.length - 1] }); return this._mandar(['curva', a, +t, +d]); }
  cancelScheduledValues(t) { this._ev = this._ev.filter(e => e.t < +t); return this._mandar(['cancelar', +t]); }
  cancelAndHoldAtTime(t) { t = +t; const v = this._valorEn(t), sig = this._ev.find(e => e.t > t); this._ev = this._ev.filter(e => e.t <= t); this._meter({ t, tipo: sig && (sig.tipo === 'lin' || sig.tipo === 'exp') ? sig.tipo : 'set', v }); return this._mandar(['retener', t]); }
}

/* El puerto de un worklet, del lado de la página. */
class PuertoNativo {
  constructor(n) { this._n = n; this.onmessage = null; this._L = []; this.onmessageerror = null; }
  /* Un MessagePort no cruza al motor (fase 3c): se queda aquí y viaja una
     ficha; ver ContextoNativo._puerto. */
  postMessage(d, tr) {
    const c = this._n.context; let pt = false;
    const uno = v => { if (typeof MessagePort !== 'undefined' && v instanceof MessagePort) { pt = true; return { __puertoNativo: c._puerto(v) }; } return v; };
    if (d && typeof d === 'object' && !ArrayBuffer.isView(d) && !(d instanceof ArrayBuffer)) {
      if (typeof MessagePort !== 'undefined' && d instanceof MessagePort) d = uno(d);
      else if (Array.isArray(d)) d = d.map(uno);
      else { const o = {}; for (const k in d) o[k] = uno(d[k]); d = o; }
    }
    const resto = Array.isArray(tr) ? tr.filter(x => !(typeof MessagePort !== 'undefined' && x instanceof MessagePort)) : undefined;
    c._enviar(pt ? { o: 'msg', id: this._n._id, d, pt: 1 } : { o: 'msg', id: this._n._id, d }, resto && resto.length ? resto : undefined);
  }
  addEventListener(t, f) { if (t === 'message') this._L.push(f); }
  removeEventListener(t, f) { this._L = this._L.filter(x => x !== f); }
  start() { } close() { this.onmessage = null; this._L = []; }
  _llega(d) { const e = { data: d, target: this }; if (this.onmessage) this.onmessage(e); for (const f of this._L.slice()) f(e); }
}

class NodoNativo {
  constructor(ctx, tipo, opts, nIn, nOut, defs) {
    this.context = ctx; this._id = ++ctx._ids; this.numberOfInputs = nIn; this.numberOfOutputs = nOut;
    const o = opts || {};
    this._cc = o.channelCount || (defs && defs.channelCount) || 2;
    this._ccm = o.channelCountMode || (defs && defs.channelCountMode) || 'max';
    this._ci = o.channelInterpretation || (defs && defs.channelInterpretation) || 'speakers';
    this._L = {};
    ctx._nodos.set(this._id, new WeakRef(this));
    ctx._libres.register(this, this._id);
    const m = { o: 'nodo', id: this._id, tipo, opts: Object.assign({}, o, { channelCount: this._cc, channelCountMode: this._ccm, channelInterpretation: this._ci }) };
    if (ctx._pista != null) m.p = ctx._pista;      // la pista que se está montando (fase 4)
    ctx._enviar(m);
  }
  get channelCount() { return this._cc; }
  set channelCount(v) { this._cc = v | 0; this._prop('channelCount', this._cc); }
  get channelCountMode() { return this._ccm; }
  set channelCountMode(v) { this._ccm = v; this._prop('channelCountMode', v); }
  get channelInterpretation() { return this._ci; }
  set channelInterpretation(v) { this._ci = v; this._prop('channelInterpretation', v); }
  _prop(k, v) { this.context._enviar({ o: 'prop', id: this._id, k, v }); }
  _param(k, def, min, max, rate) { const p = new ParamNativo(this, k, def, min, max, rate); this[k] = p; return p; }
  connect(d, sal = 0, ent = 0) {
    if (d instanceof ParamNativo) { this.context._enviar({ o: 'conP', de: this._id, sal, a: d._n._id, p: d._k }); return undefined; }
    if (!d || !(d instanceof NodoNativo)) throw new TypeError('connect: el destino no es de este contexto');
    this.context._enviar({ o: 'con', de: this._id, sal, a: d._id, ent });
    return d;
  }
  disconnect(d, sal, ent) {
    const m = { o: 'des', de: this._id };
    if (typeof d === 'number') m.sal = d;
    else if (d instanceof ParamNativo) { m.a = d._n._id; m.p = d._k; if (sal != null) m.sal = sal; }
    else if (d instanceof NodoNativo) { m.a = d._id; if (sal != null) m.sal = sal; if (ent != null) m.ent = ent; }
    this.context._enviar(m);
  }
  addEventListener(t, f) { (this._L[t] || (this._L[t] = [])).push(f); }
  removeEventListener(t, f) { if (this._L[t]) this._L[t] = this._L[t].filter(x => x !== f); }
  _evento(t) { const e = { type: t, target: this }; const h = this['on' + t]; if (h) h.call(this, e); (this._L[t] || []).slice().forEach(f => f.call(this, e)); }
}

class FuenteNativa extends NodoNativo {
  constructor(ctx, tipo, opts) { super(ctx, tipo, opts, 0, 1); this.onended = null; }
  start(when = 0, offset, dur) { this.context._enviar({ o: 'start', id: this._id, when: +when || 0, offset: offset == null ? 0 : +offset, dur: dur == null ? null : +dur }); }
  stop(when = 0) { this.context._enviar({ o: 'stop', id: this._id, when: +when || 0 }); }
}

/* Los coeficientes del Biquad, los mismos que el motor (grafo.js): para
   getFrequencyResponse, que dibuja las curvas de los EQ. */
function natBiquadCoef(tipo, sr, f, q, gdb, det) {
  const ny = sr / 2; let fr = f / ny; if (det) fr *= Math.pow(2, det / 1200);
  fr = Math.max(0, Math.min(1, fr));
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  const w0 = Math.PI * fr, cw = Math.cos(w0);
  const A = Math.pow(10, gdb / 40);
  const sh = () => { const al = 0.5 * Math.sin(w0) * Math.sqrt(2), k2 = 2 * Math.sqrt(A) * al; return [k2, A + 1, A - 1]; };
  switch (tipo) {
    case 'lowpass': if (fr === 1) { } else if (fr > 0) { const al = 0.5 * Math.sin(w0) * Math.pow(10, -0.05 * q); b1 = 1 - cw; b0 = 0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = 0; break;
    case 'highpass': if (fr === 1) b0 = 0; else if (fr > 0) { const al = 0.5 * Math.sin(w0) * Math.pow(10, -0.05 * q); b1 = -1 - cw; b0 = -0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } break;
    case 'bandpass': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = al; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } } else b0 = 0; break;
    case 'lowshelf': if (fr === 1) b0 = A * A; else if (fr > 0) { const [k2, aP, aM] = sh(); b0 = A * (aP - aM * cw + k2); b1 = 2 * A * (aM - aP * cw); b2 = A * (aP - aM * cw - k2); a0 = aP + aM * cw + k2; a1 = -2 * (aM + aP * cw); a2 = aP + aM * cw - k2; } break;
    case 'highshelf': if (fr === 1) { } else if (fr > 0) { const [k2, aP, aM] = sh(); b0 = A * (aP + aM * cw + k2); b1 = -2 * A * (aM + aP * cw); b2 = A * (aP + aM * cw - k2); a0 = aP - aM * cw + k2; a1 = 2 * (aM - aP * cw); a2 = aP - aM * cw - k2; } else b0 = A * A; break;
    case 'peaking': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; } else b0 = A * A; } break;
    case 'notch': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1; b1 = -2 * cw; b2 = 1; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = 0; } break;
    case 'allpass': if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 - al; b1 = -2 * cw; b2 = 1 + al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else b0 = -1; } break;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/* FFT de raíz 2, en el sitio (para el analizador). */
function natFFT(re, im) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let L = 2; L <= N; L <<= 1) {
    const a = -2 * Math.PI / L, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < N; i += L) { let cr = 1, ci = 0;
      for (let k = 0; k < L / 2; k++) { const p = i + k, q = p + L / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}

class AnalizadorNativo extends NodoNativo {
  constructor(ctx, o) {
    super(ctx, 'analyser', Object.assign({ fftSize: 2048 }, o), 1, 1);
    this._fft = (o && o.fftSize) || 2048; this.minDecibels = (o && o.minDecibels) ?? -100; this.maxDecibels = (o && o.maxDecibels) ?? -30;
    this.smoothingTimeConstant = (o && o.smoothingTimeConstant) ?? 0.8; this._foto = null; this._pedido = 0; this._suave = null;
  }
  get fftSize() { return this._fft; }
  set fftSize(v) { this._fft = v | 0; this._prop('fftSize', this._fft); this._suave = null; }
  get frequencyBinCount() { return this._fft / 2; }
  /* Lo último que mandó el motor; y se pide otra foto, como mucho cada 15 ms. */
  _datos() {
    const t = performance.now();
    if (t - this._pedido > 15) { this._pedido = t; this.context._enviar({ o: 'ver', id: this._id }); }
    return this._foto;
  }
  getFloatTimeDomainData(a) { const f = this._datos(); const n = Math.min(a.length, this._fft); if (!f) { a.fill(0, 0, n); return; } const o = f.length - n; for (let i = 0; i < n; i++) a[i] = f[o + i] || 0; }
  getByteTimeDomainData(a) { const f = new Float32Array(Math.min(a.length, this._fft)); this.getFloatTimeDomainData(f); for (let i = 0; i < f.length; i++) a[i] = Math.max(0, Math.min(255, Math.floor(128 * (f[i] + 1)))); }
  _espectro() {
    const N = this._fft, f = this._datos(), re = new Float64Array(N), im = new Float64Array(N);
    if (f) for (let i = 0; i < N; i++) { const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N); re[i] = (f[f.length - N + i] || 0) * w; }
    natFFT(re, im);
    if (!this._suave || this._suave.length !== N / 2) this._suave = new Float64Array(N / 2);
    const k = Math.max(0, Math.min(1, this.smoothingTimeConstant)), s = this._suave;
    for (let i = 0; i < N / 2; i++) { const m = Math.hypot(re[i], im[i]) / N; s[i] = k * s[i] + (1 - k) * m; }
    return s;
  }
  getFloatFrequencyData(a) { const s = this._espectro(); const n = Math.min(a.length, s.length); for (let i = 0; i < n; i++) a[i] = s[i] > 0 ? 20 * Math.log10(s[i]) : -Infinity; }
  getByteFrequencyData(a) { const s = this._espectro(), r = this.maxDecibels - this.minDecibels; const n = Math.min(a.length, s.length);
    for (let i = 0; i < n; i++) { const db = s[i] > 0 ? 20 * Math.log10(s[i]) : -Infinity; a[i] = Math.max(0, Math.min(255, Math.floor(255 * (db - this.minDecibels) / r))); } }
}

/* WebAssembly compilado en la página y pasado a un worklet (Pd: `pdPaquete`
   lo compila y se lo da a `pd-proc`). Un WebAssembly.Module no cruza al
   proceso del motor: quien compila guarda aquí sus bytes, y el contexto manda
   los bytes una vez y, en su lugar, una ficha `{__wasmNativo: n}`; el motor
   lo compila fuera del hilo de audio (fase 3c, 1-dic-2026). */
const NAT_WASM = new WeakMap();
function natRegistrarWasm(mod, bytes) { try { NAT_WASM.set(mod, bytes); } catch (e) { } }
class ContextoNativo {
  /* o: { sampleRate, bloque, salidas, tr } */
  constructor(o) {
    this.__nativo = true;
    this.sampleRate = o.sampleRate; this.renderQuantumSize = o.bloque || 128;
    this.baseLatency = (o.bloque || 128) / o.sampleRate;
    /* La latencia de salida que da Core Audio (la del aparato, su margen, la
       del flujo y el buffer) YA lleva el buffer, que aquí es también el
       bloque: con `baseLatency` encima (E.latenciaSalida suma las dos, como
       con Chrome) se contaba dos veces. Medido con un cable de la Symphony
       (1-dic-2026): las tomas caían un buffer antes, menos 53 muestras. */
    this.outputLatency = Math.max(0, (o.latSalida || 0) - this.baseLatency);
    this._tr = o.tr; this._manual = !!o.manual; this._ids = 0; this._puertos = new Map(); this._npuerto = 0; this._wasm = new Map(); this._nwasm = 0; this._nodos = new Map(); this._bufs = new WeakMap(); this._nbuf = 0;
    this._f = 0; this._ft = performance.now(); this._estado = 'running'; this.onstatechange = null; this._L = [];
    this._cola = []; this._colaTr = []; this._vaciando = false; this._pista = null;
    this._libres = new FinalizationRegistry(id => { this._nodos.delete(id); this._enviar({ o: 'libre', id }); });
    this._enviar({ o: 'hola', sr: this.sampleRate, B: this.renderQuantumSize });
    this.destination = Object.create(NodoNativo.prototype);
    Object.assign(this.destination, { context: this, _id: 0, numberOfInputs: 1, numberOfOutputs: 0, _cc: 2, _ccm: 'explicit', _ci: 'speakers', _L: {}, maxChannelCount: o.salidas || 2 });
    this.audioWorklet = { addModule: async () => { } };
    this.listener = {};
    o.tr.alRecibir(m => this._llega(m));
  }
  /* Las órdenes de una tarea salen juntas al acabarla (fase 4): el motor
     recibe cada reconstrucción entera y reparte sus nodos entre los hilos
     sabiendo ya cómo se conectan. Lo que espera respuesta sale enseguida. */
  _enviar(m, tr) {
    if (m && (m.o === 'nodo' || m.o === 'msg') && typeof WebAssembly !== 'undefined') m = this._conWasm(m);
    if (m && (m.o === 'aparatos' || m.o === 'cerrar')) { this._vaciar(); this._tr.enviar(m, tr); return; }
    this._cola.push(m);
    if (tr) for (const x of tr) this._colaTr.push(x);
    if (!this._vaciando) { this._vaciando = true; queueMicrotask(() => this._vaciar()); }
  }
  _vaciar() {
    this._vaciando = false;
    if (!this._cola.length) return;
    const l = this._cola, t = this._colaTr; this._cola = []; this._colaTr = [];
    this._tr.enviar(l.length === 1 ? l[0] : { o: 'lote', l }, t.length ? t : undefined);
  }
  /* Los WebAssembly.Module de un mensaje (hasta cuatro niveles), por su ficha;
     se copia sólo lo que cambia. */
  _conWasm(m) {
    let hay = false;
    const ver = (v, d) => {
      if (!v || typeof v !== 'object' || d > 4 || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v;
      if (v instanceof WebAssembly.Module) { hay = true; return { __wasmNativo: this._wasmId(v) }; }
      let o = null;
      if (Array.isArray(v)) { v.forEach((x, i) => { const y = ver(x, d + 1); if (y !== x) { o = o || v.slice(); o[i] = y; } }); return o || v; }
      for (const k in v) { const x = v[k], y = ver(x, d + 1); if (y !== x) { o = o || Object.assign({}, v); o[k] = y; } }
      return o || v;
    };
    const r = ver(m, 0);
    if (hay) r.wz = 1;
    return r;
  }
  _wasmId(mod) {
    let id = this._wasm.get(mod);
    if (id) return id;
    id = ++this._nwasm; this._wasm.set(mod, id);
    const b = NAT_WASM.get(mod);
    if (!b) console.warn('motor nativo · un WebAssembly sin sus bytes: el worklet no lo tendrá');
    else { const c = b.slice(); this._tr.enviar({ o: 'wasm', id, bytes: c }, [c.buffer]); }
    return id;
  }
  /* Se queda un MessagePort de la página: lo que llega por él va al motor
     (`pmsg`) y lo que el motor manda por su ficha sale por él. */
  _puerto(p) {
    const id = ++this._npuerto;
    this._puertos.set(id, p);
    p.onmessage = e => this._enviar({ o: 'pmsg', id, d: e.data });
    try { p.start(); } catch (e) { }
    return id;
  }
  _llega(m) {
    switch (m.t) {
      case 'tiempo': if (m.f >= this._f) { this._f = m.f; this._ft = performance.now(); } break;
      case 'msg': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n && n.port) n.port._llega(m.d); break; }
      case 'pmsg': { const p = this._puertos && this._puertos.get(m.id); if (p) p.postMessage(m.d); break; }
      case 'pcerrar': { const p = this._puertos && this._puertos.get(m.id); if (p) { this._puertos.delete(m.id); try { p.close(); } catch (e) { } } break; }
      case 'foto': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n) n._foto = m.d; break; }
      case 'acabado': { const r = this._nodos.get(m.id), n = r && r.deref(); if (n) n._evento('ended'); break; }
      case 'error': { console.warn('motor nativo · error en el nodo ' + m.id + ':', m.e); const r = this._nodos.get(m.id), n = r && r.deref(); if (n && n.onprocessorerror) n.onprocessorerror({ message: m.e }); break; }
      case 'aviso': console.info('motor nativo · todavía no se imita:', m.q); break;
      case 'aparatos': if (this._aparatos) { const f = this._aparatos; this._aparatos = null; f(m.l || []); } break;
    }
  }
  /* El tiempo: lo que el motor dice que lleva, más lo que ha pasado desde
     entonces (como mucho un bloque y medio: si el motor se para, el tiempo
     también). */
  get currentTime() {
    if (this._manual || this._estado !== 'running') return this._f / this.sampleRate;
    const extra = Math.min((performance.now() - this._ft) / 1000 * this.sampleRate, 1.5 * this.renderQuantumSize);
    return (this._f + Math.max(0, extra)) / this.sampleRate;
  }
  getOutputTimestamp() { return { contextTime: this.currentTime, performanceTime: performance.now() }; }
  get state() { return this._estado; }
  _cambiar(e) { if (this._estado === e) return; this._estado = e; const ev = { type: 'statechange', target: this }; if (this.onstatechange) this.onstatechange(ev); this._L.forEach(f => f(ev)); }
  async resume() { if (this._estado === 'closed') return; this._enviar({ o: 'estado', e: 'running' }); this._cambiar('running'); }
  async suspend() { if (this._estado === 'closed') return; this._enviar({ o: 'estado', e: 'suspended' }); this._cambiar('suspended'); }
  async close() { this._enviar({ o: 'cerrar' }); this._cambiar('closed'); }
  addEventListener(t, f) { if (t === 'statechange') this._L.push(f); }
  removeEventListener(t, f) { this._L = this._L.filter(x => x !== f); }

  createGain() { const n = new NodoNativo(this, 'gain', {}, 1, 1); n._param('gain', 1, -NAT_MAXF, NAT_MAXF); return n; }
  createStereoPanner() { const n = new NodoNativo(this, 'panner', {}, 1, 1, { channelCount: 2, channelCountMode: 'clamped-max' }); n._param('pan', 0, -1, 1); return n; }
  createDelay(max = 1) { const n = new NodoNativo(this, 'delay', { maxDelayTime: +max }, 1, 1); n._param('delayTime', 0, 0, +max); return n; }
  createBiquadFilter() {
    const n = new NodoNativo(this, 'biquad', {}, 1, 1); let tipo = 'lowpass';
    Object.defineProperty(n, 'type', { get: () => tipo, set: v => { tipo = v; n._prop('type', v); } });
    n._param('frequency', 350, 0, this.sampleRate / 2); n._param('Q', 1, -NAT_MAXF, NAT_MAXF); n._param('gain', 0, -NAT_MAXF, 1541); n._param('detune', 0, -153600, 153600);
    n.getFrequencyResponse = (fr, mag, fase) => {
      const [b0, b1, b2, a1, a2] = natBiquadCoef(tipo, this.sampleRate, n.frequency.value, n.Q.value, n.gain.value, n.detune.value);
      for (let i = 0; i < fr.length; i++) {
        const w = Math.PI * fr[i] / (this.sampleRate / 2);
        if (!(w >= 0 && w <= Math.PI)) { mag[i] = NaN; fase[i] = NaN; continue; }
        const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
        const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
        const d = dr * dr + di * di, rr = (nr * dr + ni * di) / d, ri = (ni * dr - nr * di) / d;
        mag[i] = Math.hypot(rr, ri); fase[i] = Math.atan2(ri, rr);
      }
    };
    return n;
  }
  createChannelSplitter(k = 6) { return new NodoNativo(this, 'splitter', { numberOfOutputs: k }, 1, k, { channelCount: k, channelCountMode: 'explicit', channelInterpretation: 'discrete' }); }
  createChannelMerger(k = 6) { return new NodoNativo(this, 'merger', { numberOfInputs: k }, k, 1, { channelCount: 1, channelCountMode: 'explicit' }); }
  createWaveShaper() {
    const n = new NodoNativo(this, 'shaper', {}, 1, 1); let curva = null, ov = 'none';
    Object.defineProperty(n, 'curve', { get: () => curva, set: v => { curva = v ? Float32Array.from(v) : null; n._prop('curve', curva); } });
    Object.defineProperty(n, 'oversample', { get: () => ov, set: v => { ov = v; n._prop('oversample', v); } });
    return n;
  }
  createConvolver() {
    const n = new NodoNativo(this, 'convolver', {}, 1, 1, { channelCount: 2, channelCountMode: 'clamped-max' }); let b = null, nz = true;
    /* Como en Web Audio, `normalize` vale lo que valga al poner el búfer. */
    Object.defineProperty(n, 'normalize', { get: () => nz, set: v => { nz = !!v; n._prop('normalize', nz); } });
    Object.defineProperty(n, 'buffer', { get: () => b, set: v => { b = v; n._prop('buffer', v ? this._buf(v) : null); } });
    return n;
  }
  createAnalyser() { return new AnalizadorNativo(this, {}); }
  createConstantSource() { const n = new FuenteNativa(this, 'constant', {}); n._param('offset', 1, -NAT_MAXF, NAT_MAXF); return n; }
  createOscillator() {
    const n = new FuenteNativa(this, 'osc', {}); let tipo = 'sine';
    Object.defineProperty(n, 'type', { get: () => tipo, set: v => { tipo = v; n._prop('type', v); } });
    n._param('frequency', 440, -this.sampleRate / 2, this.sampleRate / 2); n._param('detune', 0, -153600, 153600);
    n.setPeriodicWave = () => { console.info('motor nativo · todavía no se imita: setPeriodicWave'); };
    return n;
  }
  createBufferSource() {
    const n = new FuenteNativa(this, 'bufsrc', {}); let b = null, loop = false, ls = 0, le = 0;
    Object.defineProperty(n, 'buffer', { get: () => b, set: v => { b = v; n._prop('buffer', v ? this._buf(v) : null); } });
    Object.defineProperty(n, 'loop', { get: () => loop, set: v => { loop = !!v; n._prop('loop', loop); } });
    Object.defineProperty(n, 'loopStart', { get: () => ls, set: v => { ls = +v; n._prop('loopStart', ls); } });
    Object.defineProperty(n, 'loopEnd', { get: () => le, set: v => { le = +v; n._prop('loopEnd', le); } });
    n._param('playbackRate', 1, -NAT_MAXF, NAT_MAXF, 'k-rate'); n._param('detune', 0, -NAT_MAXF, NAT_MAXF, 'k-rate');
    return n;
  }
  createMediaStreamSource(stream) { const n = new NodoNativo(this, 'mstream', {}, 0, 1); n.mediaStream = stream; return n; }
  createBuffer(c, l, sr) { return new AudioBuffer({ numberOfChannels: c, length: l, sampleRate: sr }); }
  decodeAudioData(ab, ok, ko) {
    const p = new OfflineAudioContext(1, 1, this.sampleRate).decodeAudioData(ab);
    if (ok || ko) p.then(ok, ko);
    return p;
  }
  /* Un AudioBuffer va al motor una vez (sus canales, copiados) y después se
     nombra por su número. Si la página lo cambia por dentro después de
     ponerlo en un nodo, el motor no se entera: igual que no debería
     hacerse en Web Audio. */
  _buf(b) {
    let id = this._bufs.get(b);
    if (id) return id;
    id = ++this._nbuf; this._bufs.set(b, id);
    const c = []; for (let k = 0; k < b.numberOfChannels; k++) c.push(b.getChannelData(k).slice());
    this._enviar({ o: 'buf', id, c, sr: b.sampleRate }, c.map(x => x.buffer));
    return id;
  }
  /* Los canales de entrada del aparato del motor (fase 3d): ver natAbrirEntrada. */
  __entrada(canales) { return new NodoNativo(this, 'entrada', { canales }, 0, 1); }
  /* La lista de aparatos de Core Audio, por el motor que suena. */
  __aparatos() {
    return new Promise(ok => { this._aparatos = ok; this._enviar({ o: 'aparatos' }); setTimeout(() => { if (this._aparatos === ok) { this._aparatos = null; ok([]); } }, 3000); });
  }
  /* El AudioWorkletNode de este contexto (ver `nuevoWorklet`). */
  __worklet(nombre, opts) {
    const o = Object.assign({ numberOfInputs: 1, numberOfOutputs: 1 }, opts || {}, { nombre });
    const n = new NodoNativo(this, 'worklet', o, o.numberOfInputs, o.numberOfOutputs);
    n.port = new PuertoNativo(n); n.onprocessorerror = null;
    n.parameters = new Map();
    for (const d of natDescriptores().get(nombre) || []) {
      const v = o.parameterData && o.parameterData[d.name] != null ? o.parameterData[d.name] : (d.defaultValue ?? 0);
      n.parameters.set(d.name, new ParamNativo(n, d.name, v, d.minValue ?? -NAT_MAXF, d.maxValue ?? NAT_MAXF, d.automationRate || 'a-rate'));
    }
    return n;
  }
}
