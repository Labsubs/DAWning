/* ============================================================================
   DAWning · el grafo del motor nativo (fase 3, 30-nov-2026)

   Lo que hace Web Audio, fuera de Chromium: los nodos que usa DAWning, los
   AudioParam con su línea de tiempo, la mezcla de canales de la
   especificación y los procesadores de WORKLET_SRC tal cual. La página
   (`ContextoNativo` en dawning.html) construye el grafo con la cara de
   siempre y cada llamada llega aquí como una orden (`orden()`); el motor
   llama a `render()` una vez por bloque y se queda con la salida.

   Sirve igual en un hilo de Node del motor (con el reloj de Core Audio) y en
   un Worker de Chromium (el banco de equivalencia: el mismo grafo contra un
   OfflineAudioContext). No usa nada de ninguno de los dos.

   Lo que se procesa en cada bloque es lo que llega al destino, más los nodos
   que Chromium procesa aunque no lleguen (analizadores y worklets sin
   salidas). Un ciclo se corta leyendo la salida del bloque anterior (Web
   Audio exige un DelayNode en todo ciclo, y Chromium hace lo mismo).

   Medido contra Chromium en `banco/` (claude/mac-fase3.md). Lo que todavía
   no se imita, dicho en cada nodo.
   ========================================================================== */
(function (G) {
'use strict';
/* El ámbito de los procesadores es el global (como en un AudioWorkletGlobalScope):
   `sampleRate`, `currentFrame`, `registerProcessor`… */
const W = globalThis;
/* Dormir en silencio (fase 6a, dormir.js): en Node, al lado; en un Worker de
   Chromium (el banco), si se cargó antes con importScripts. Sin él, nada duerme. */
const SU = (() => { try { return typeof require === 'function' && typeof module !== 'undefined' ? require('./dormir.js') : (W.Sueno ? W : null); } catch (e) { return null; } })();
/* (6k) El lector de las entradas de otro aparato (entrada-aparato.js): en Node, al lado; en el banco, si se cargó. */
const LA = (() => { try { return typeof require === 'function' && typeof module !== 'undefined' ? require('./entrada-aparato.js') : (W.EntradaAparato || null); } catch (e) { return null; } })();

/* DE DÓNDE SE ABRE UN PLUGIN (14-dic-2026, auditoría completa). La ruta la
   dice la página, y la página puede escribir en la carpeta de DAWning: un
   JavaScript ajeno dejaría allí un .vst3 suyo y lo haría cargar. Un VST3 o
   un CLAP sólo se abre desde las carpetas de plugins del sistema y del
   usuario (las del escáner, escaner.js); un AU lo abre macOS por su id, de
   los que tiene dados de alta. DAWNING_PLUGINS_RUTA_LIBRE=1 lo quita (el
   banco, con plugins de prueba en otra parte). */
function rutaPluginBuena(f, r) {
  if (!ES_NODE || !r || String(f).toUpperCase() === 'AU' || process.env.DAWNING_PLUGINS_RUTA_LIBRE === '1') return true;
  const path = require('path'), casa = require('os').homedir();
  const p = path.resolve(String(r));
  if (process.platform === 'win32') {
    /* Windows (18-dic-2026): las carpetas de escaner.js, sin distinguir mayúsculas */
    if (p.toLowerCase() !== String(r).replace(/[\\/]+$/, '').toLowerCase()) return false;
    const comun = process.env.COMMONPROGRAMFILES || 'C:\\Program Files\\Common Files', local = process.env.LOCALAPPDATA || path.join(casa, 'AppData', 'Local');
    const raices = [...(process.env.CLAP_PATH || '').split(';').filter(Boolean), ...['VST3', 'CLAP'].flatMap(d => [path.join(comun, d), path.join(local, 'Programs', 'Common', d)])];
    return raices.some(raiz => p.toLowerCase().startsWith(path.resolve(raiz).toLowerCase() + '\\'));
  }
  if (p !== String(r).replace(/\/+$/, '')) return false;           // nada de «..» ni rutas relativas
  const raices = process.platform === 'linux'
    ? [path.join(casa, '.vst3'), '/usr/lib/vst3', '/usr/local/lib/vst3', ...(process.env.CLAP_PATH || '').split(':').filter(Boolean), path.join(casa, '.clap'), '/usr/lib/clap', '/usr/local/lib/clap']
    : ['VST3', 'CLAP'].flatMap(d => ['/Library/Audio/Plug-Ins/' + d, path.join(casa, 'Library/Audio/Plug-Ins', d)]);
  return raices.some(raiz => p.startsWith(raiz + '/'));
}

const MAXC = 32;                       // canales como mucho en un bus
const PI = Math.PI;

/* ---------------------------------------------------------------- AudioParam */
/* La línea de tiempo de Chromium 158 (audio_param_handler.cc), copiada paso a
   paso: los eventos se guardan como allí (las rampas lineal y exponencial,
   setTarget, la curva y su fin, las cancelaciones con su evento guardado), el
   valor intrínseco pasa de un bloque al siguiente y los eventos viejos se
   quitan igual. Cada operación redondea a 32 bits donde Chromium usa `float`
   y se queda en doble donde usa `double`; en x86 las rampas, setTarget y la
   curva van de cuatro en cuatro (SSE), en ARM de una en una, como allí.

   Por bloque, el nodo pide lo mismo que Chromium: si el parámetro tiene
   valores muestra a muestra (`HasSampleAccurateValues` y a-rate) el bloque
   entero (`cte` falso); si no, `FinalValue()`, un solo valor (`cte`), que se
   calcula a la frecuencia de control (sr / bloque). Lo conectado al
   parámetro se suma (mezclado a mono como un AudioBus) y se recorta. */
const fr = Math.fround;
const FLT_MIN = 1.1754943508222875e-38;
/* La arquitectura decide qué camino de Chromium se copia: x86 (el banco, en
   Linux) o ARM (el Mac). Y el sistema, algún nodo que en macOS va por vDSP. */
const ES_NODE = typeof process !== 'undefined' && process && process.versions && process.versions.node;
const X86 = W.ARQ_GRAFO ? W.ARQ_GRAFO === 'x86' : !(ES_NODE && (process.arch === 'arm64' || process.arch === 'arm'));
const MAC = W.SO_GRAFO ? W.SO_GRAFO === 'mac' : !!(ES_NODE && process.platform === 'darwin');
const T_SET = 0, T_LIN = 1, T_EXP = 2, T_TGT = 3, T_CUR = 4, T_CEND = 5, T_CAN = 6, T_FIN = 7;
const QUIETOS = [1, 1, 1, 0, 0, 1, 0, 0];   // (19-dic-2026) los que, ya pasados, dejan el parámetro quieto (Param.calcular)
const TC_CONV = 10, UMBRAL_TGT = fr(4.539992976248485e-05);
function evt(tipo, v, t) {
  return { tipo, v: fr(v), t, v0: 0, tl: 0, tc: 0, dur: 0, curva: null, cpps: 0, cfin: 0, guardado: null, cancelado: false };
}
function convergido(v, obj, ahora, t0, tc) {
  if (ahora > t0 + TC_CONV * tc) return true;
  if (obj === 0 && Math.abs(v) < UMBRAL_TGT) return true;
  if (obj !== 0 && Math.abs(fr(obj - v)) < fr(UMBRAL_TGT * Math.abs(v))) return true;
  return false;
}
function linealEn(t, v1, t1, v2, t2) { return fr(v1 + fr(v2 - v1) * (t - t1) / (t2 - t1)); }
function expEn(t, v1, t1, v2, t2) {
  return (v1 === 0 || (v1 < 0 || Object.is(v1, -0)) !== (v2 < 0 || Object.is(v2, -0))) ? v1 : fr(v1 * Math.pow(fr(v2 / v1), (t - t1) / (t2 - t1)));
}
function curvaEn(t, t1, dur, c) {
  const N = c.length, ci = (N - 1) / dur * (t - t1);
  const k = Math.min(Math.trunc(ci), N - 1), k1 = Math.min(k + 1, N - 1);
  const d = fr(Math.min(ci - k, 1));
  return fr(c[k] + fr(fr(c[k1] - c[k]) * d));
}
function ctd(tc, cr) { return fr(1 - Math.exp(-1 / (cr * tc))); }   // DiscreteTimeConstantForSampleRate
class Param {
  constructor(def, min, max, rate) {
    this.min = fr(min); this.max = fr(max); this.def = fr(def); this.v = this.clamp(fr(def)); this.rate = rate || 'a';
    this.ev = []; this.nuevos = new Set();
    this.ent = [];       // conexiones { n: nodo, o: salida }
    this.buf = null; this.uno = new Float32Array(1); this.cte = true; this.ultimo = this.v;
    this.siempre = false; // el nodo pide siempre el bloque entero si es a-rate (DelayNode)
    this.quieto = 0;      // (19-dic-2026) ver calcular()
  }
  clamp(x) { return x >= this.max ? this.max : x <= this.min ? this.min : x; }
  /* ------------------------------------------------- órdenes de la página -- */
  evento(m, ahora, f, sr) {
    this.quieto = 0;
    const [tipo, a, b, c] = m;
    if (f === undefined) { sr = sr || 48000; f = Math.round(ahora * sr); }
    const T = t => (t < ahora ? ahora : t);             // ClampedToCurrentTime
    switch (tipo) {
      case 'valor': this.v = this.clamp(fr(a)); this.insertar(evt(T_SET, this.v, ahora), f, sr, ahora); break;
      case 'set': this.insertar(evt(T_SET, a, T(b)), f, sr, ahora); break;
      case 'lin': case 'exp': {
        if (tipo === 'exp' && !fr(a)) break;               // Chromium lanza: el valor no puede ser 0
        const e = evt(tipo === 'lin' ? T_LIN : T_EXP, a, T(b)); e.v0 = this.v; e.tl = ahora;
        this.insertar(e, f, sr, ahora); break;
      }
      case 'target':
        if (c === 0) this.insertar(evt(T_SET, a, T(b)), f, sr, ahora);
        else { const e = evt(T_TGT, a, T(b)); e.tc = c; this.insertar(e, f, sr, ahora); }
        break;
      case 'curva': {
        const cu = Float32Array.from(a), t0 = T(b), e = evt(T_CUR, 0, t0);
        e.dur = c; e.curva = cu; e.cpps = (cu.length - 1) / c; e.cfin = cu[cu.length - 1];
        if (this.insertar(e, f, sr, ahora)) this.insertar(evt(T_CEND, cu[cu.length - 1], t0 + c), f, sr, ahora);
        break;
      }
      case 'cancelar': this.cancelar(T(a)); break;
      case 'retener': this.retener(T(a), f, sr, ahora); break;
    }
  }
  quitarViejos(k) {
    const ev = this.ev, n = ev.length;
    if (n > 1) { const q = Math.min(k, n - 1); for (let i = 0; i < q; i++) this.nuevos.delete(ev[i]); ev.splice(0, q); }
  }
  quitarDesde(i) { const ev = this.ev; for (let k = i; k < ev.length; k++) this.nuevos.delete(ev[k]); ev.length = i; }
  actual(e, sig, cf, sr) {
    if (!sig) return true;
    if (sig.t * sr >= cf) return true;
    const ef = e.t * sr;
    return (e.tipo === T_SET || e.tipo === T_CEND) && ef <= cf && cf < ef + 1;
  }
  /* InsertEvent */
  insertar(e, f, sr, ahora) {
    const ev = this.ev;
    if (ev.length) {
      let salt = 0;
      for (let i = 0; i < ev.length; i++) { if (this.actual(ev[i], i < ev.length - 1 ? ev[i + 1] : null, f, sr)) break; salt++; }
      if (salt) this.quitarViejos(salt);
    }
    if (!ev.length && (e.tipo === T_LIN || e.tipo === T_EXP)) { const s = evt(T_SET, e.v0, ahora); ev.unshift(s); this.nuevos.add(s); }
    if (!ev.length) { ev.push(e); this.nuevos.add(e); return true; }
    let idx = ev.length, ub = idx - 1;
    if (ev[ev.length - 1].t > e.t) { let lo = 0, hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (e.t < ev[m].t) hi = m; else lo = m + 1; } idx = lo; ub = idx; }
    if (e.tipo === T_CUR) {
      const fin = e.t + e.dur;
      for (let i = ub; i >= 0; i--) {
        const tt = ev[i].tipo;
        if (tt === T_CEND || tt === T_CAN) continue;
        if (tt === T_CUR) { const tf = ev[i].t + ev[i].dur; if (e.t < tf && ev[i].t < fin) return false; }
        else if (ev[i].t > e.t && ev[i].t < fin) return false;
        if (ev[i].t < e.t) break;
      }
    } else {
      for (let i = ub; i >= 0; i--) {
        const tt = ev[i].tipo;
        if (tt === T_CEND || tt === T_CAN) continue;
        if (tt === T_CUR) { const tf = ev[i].t + ev[i].dur; if (e.tipo !== T_CEND && e.t >= ev[i].t && e.t < tf) return false; }
        if (ev[i].t < e.t) break;
      }
    }
    ev.splice(idx, 0, e); this.nuevos.add(e);
    return true;
  }
  /* CancelScheduledValues */
  cancelar(t) {
    const ev = this.ev;
    for (let i = 0; i < ev.length; i++) {
      const st = ev[i].t;
      if (st >= t || (ev[i].tipo === T_CUR && st <= t && st + ev[i].dur > t)) { this.quitarDesde(i); break; }
    }
  }
  /* CancelAndHoldAtTime */
  retener(t, f, sr, ahora) {
    const ev = this.ev;
    let i; for (i = 0; i < ev.length; i++) if (ev[i].t > t) break;
    let ci = i;
    if (i > 0 && (ev[i - 1].tipo === T_TGT || ev[i - 1].tipo === T_CUR)) ci = i - 1;
    else if (i >= ev.length) return;
    const c = ev[ci];
    let nuevo = null, nuevoSet = null;
    switch (c.tipo) {
      case T_LIN: case T_EXP: {
        const g = Object.assign({}, c, { guardado: null, cancelado: false });
        nuevo = evt(T_CAN, 0, t); nuevo.guardado = g; break;
      }
      case T_TGT: if (c.t < t) { ci++; nuevo = evt(T_CAN, 0, t); } break;
      case T_CUR:
        if (c.t < t) {
          if (t > c.t + c.dur) ci++;
          else {
            const nd = t - c.t, fin = curvaEn(t, c.t, c.dur, c.curva);
            nuevo = Object.assign({}, c, { dur: nd, cfin: fin, guardado: null, cancelado: false });
            nuevoSet = evt(T_SET, fin, c.t + nd);
          }
        }
        break;
    }
    if (ci < ev.length) this.quitarDesde(ci);
    if (nuevo) { this.insertar(nuevo, f, sr, ahora); if (nuevoSet) this.insertar(nuevoSet, f, sr, ahora); }
  }
  /* ----------------------------------------------------- por bloque ------- */
  /* HasSampleAccurateValues */
  muestraAMuestra(f0, n, sr) {
    if (this.ent.length) return true;
    const ev = this.ev, k = ev.length;
    if (!k) return false;
    const e0 = ev[0];
    if (e0.t > (f0 + n) / sr && (e0.tipo === T_TGT || e0.tipo === T_SET || e0.tipo === T_CUR)) return false;
    if (k >= 2) return true;
    switch (e0.tipo) {
      case T_TGT: return e0.t <= (f0 + n) / sr;
      case T_CUR: { const ct = f0 / sr; return e0.t <= ct && ct < e0.t + e0.dur; }
      default: return !(e0.t < f0 / sr);
    }
  }
  /* Calcula el bloque [f0, f0+n). `sr` la frecuencia. */
  calcular(f0, n, sr) {
    if (this.quieto === n && !this.ent.length) return this.buf;
    if (!this.buf || this.buf.length !== n) this.buf = new Float32Array(n);
    const precisa = this.rate === 'a' && (this.siempre || this.muestraAMuestra(f0, n, sr));
    let vals;
    if (precisa) {
      vals = this.buf;
      this.v = this.clamp(this.rango(f0, f0 + n, this.v, vals, sr, sr, n));
    } else {
      /* FinalValue(): ValueForContextTime, a la frecuencia de control */
      let v = this.v;
      const ev = this.ev;
      if (ev.length && !(f0 / sr < ev[0].t)) v = this.rango(f0, f0 + 1, v, this.uno, sr, sr / n, n);
      this.v = this.clamp(v);
      vals = this.uno; vals[0] = this.v; this.buf[0] = this.v;
    }
    if (this.ent.length) {
      const m = precisa ? n : 1;
      for (let ie = 0; ie < this.ent.length; ie++) {
        const c = this.ent[ie], sal = c.n.salida(c.o), nc = Math.min(c.n.canalesSalida(c.o), sal.length);
        if (!nc || sal[0].length !== n) continue;
        if (nc === 1) { const s = sal[0]; for (let i = 0; i < m; i++) vals[i] += s[i]; }
        else if (nc === 2) { const L = sal[0], R = sal[1]; for (let i = 0; i < m; i++) vals[i] += 0.5 * L[i]; for (let i = 0; i < m; i++) vals[i] += 0.5 * R[i]; }
        else if (nc === 4) { for (let ch = 0; ch < 4; ch++) { const s = sal[ch]; for (let i = 0; i < m; i++) vals[i] += 0.25 * s[i]; } }
        else if (nc === 6) { const h = fr(Math.SQRT1_2); for (const [ch, k] of [[0, h], [1, h], [2, 1], [4, 0.5], [5, 0.5]]) { const s = sal[ch]; for (let i = 0; i < m; i++) vals[i] += fr(k * s[i]); } }
        else { const s = sal[0]; for (let i = 0; i < m; i++) vals[i] += s[i]; }
      }
      const d = this.def, lo = this.min, hi = this.max;
      for (let i = 0; i < m; i++) { let x = vals[i]; if (x !== x) x = d; vals[i] = x < lo ? lo : x > hi ? hi : x; }
      if (!precisa) this.buf[0] = vals[0];
    }
    this.cte = !precisa;
    this.ultimo = this.buf[precisa ? n - 1 : 0];
    /* (19-dic-2026, proyecto grande) QUIETO: sin nada conectado y sin eventos,
       o con uno solo que ya pasó hace más de bloque y medio (el último de
       una automatización, un valor puesto), el bloque que viene sale igual
       que éste: rangoImpl() lo resuelve en HandleAllEventsInThePast, que
       rellena con el valor de ahora y no toca nada más (la misma comparación,
       con rq = n y ct = f0 / sr; con el tiempo, sigue siendo cierta). Así
       que hasta el próximo evento (evento() lo apaga), una conexión o un
       bloque de otro tamaño, se devuelve el búfer tal cual: sólo lo escribe
       calcular(). Uno con su objetivo (T_TGT) o una curva, no. Eran 2.600 de
       los 5.600 parámetros de cada bloque con 121 pistas. */
    const ev = this.ev;
    this.quieto = !this.ent.length && !this.nuevos.size && (!ev.length || (ev.length === 1 && QUIETOS[ev[0].tipo] === 1 && ev[0].t + 1.5 * n / sr < f0 / sr)) ? n : 0;
    return this.buf;
  }
  /* ValuesForFrameRange: la línea de tiempo y el recorte; devuelve el último. */
  rango(sf, ef, def, vals, sr, cr, rq) {
    this.rangoImpl(sf, ef, def, vals, sr, cr, rq);
    const lo = this.min, hi = this.max, L = vals.length;
    for (let i = 0; i < L; i++) { const x = vals[i]; vals[i] = x < lo ? lo : x > hi ? hi : x; }
    return vals[L - 1];
  }
  rangoImpl(sf, ef, def, vals, sr, cr, rq) {
    const ev = this.ev, L = vals.length;
    if (!ev.length || ef / sr <= ev[0].t) { vals.fill(def); return; }
    const nEv = ev.length;
    if (this.nuevos.size) {               // ClampNewEventsToCurrentTime
      const ct = sf / sr; let mov = false;
      for (const e of this.nuevos) { if (e.tipo === T_CUR || e.tipo === T_CEND) continue; if (e.t < ct) { e.t = ct; mov = true; } }
      if (mov) { const o = ev.map((e, i) => [e, i]); o.sort((a, b) => a[0].t - b[0].t || a[1] - b[1]); for (let i = 0; i < o.length; i++) ev[i] = o[i][0]; }
      this.nuevos.clear();
    }
    {                                      // HandleAllEventsInThePast
      const ct = sf / sr, u = ev[ev.length - 1];
      if (u.t + 1.5 * rq / sr < ct) {
        let listo = true;
        if (u.tipo === T_TGT) { if (convergido(def, u.v, ct, u.t, u.tc)) def = u.v; else listo = false; }
        if (listo) { vals.fill(def); this.quitarViejos(ev.length); return; }
      }
    }
    /* HandleFirstEvent */
    let cf = sf, wi = 0;
    {
      const t0 = ev[0].t;
      if (t0 > sf / sr) {
        let fte = ef; const pf = Math.ceil(t0 * sr);
        if (ef > pf) fte = pf;
        const ftf = Math.min(fte - sf, L);
        vals.fill(def, wi, ftf); wi = ftf; cf += ftf;
      }
    }
    let value = def, salt = 0;
    for (let i = 0; i < nEv && wi < L; i++) {
      let e = ev[i]; const sig = i < nEv - 1 ? ev[i + 1] : null;
      if (!this.actual(e, sig, cf, sr)) { salt++; continue; }
      /* ProcessSetTargetFollowedByRamp */
      if (e.tipo === T_TGT && sig && (sig.tipo === T_LIN || sig.tipo === T_EXP)) {
        if (Math.abs(2 * sr * e.t - 2 * cf + 1) <= 1) value = fr(e.v + fr(value - e.v) * Math.exp(-(cf / sr - e.t) / e.tc));
        else value = fr(value + fr(fr(e.v - value) * ctd(e.tc, cr)));
        e = ev[i] = evt(T_SET, value, cf / sr);
      }
      const v1 = e.v, t1 = e.t;
      let v2 = sig ? sig.v : v1, t2 = sig ? sig.t : ef / sr + 1, st = sig ? sig.tipo : T_FIN;
      /* HandleCancelValues */
      if (sig && sig.tipo === T_CAN && sig.guardado && e.tipo !== T_CUR && e.tipo !== T_TGT) {
        const g = sig.guardado; t2 = sig.t; st = g.tipo;
        if (sig.cancelado) v2 = sig.v;
        else { v2 = g.tipo === T_LIN ? linealEn(sig.t, e.v, e.t, g.v, g.t) : expEn(sig.t, e.v, e.t, g.v, g.t); sig.v = v2; sig.cancelado = true; }
      }
      const fte = ef > t2 * sr ? Math.ceil(t2 * sr) : ef;
      const ftf = Math.min(fte - sf, L);
      if (st === T_LIN) { [cf, value, wi] = this.pLineal(ftf, t1, t2, v1, v2, sr, vals, cf, value, wi); }
      else if (st === T_EXP) { [cf, value, wi] = this.pExp(ftf, t1, t2, v1, v2, sr, vals, cf, value, wi); }
      else switch (e.tipo) {
        case T_SET: case T_CEND: case T_LIN: case T_EXP:
          cf = fte; value = e.v; if (ftf > wi) vals.fill(value, wi, ftf); wi = ftf; break;
        case T_CAN: {
          if (e.cancelado) value = e.v;
          else {
            const cfr = t1 * sr;
            if (i >= 1 && cfr <= cf && cf < cfr + 1) {
              const a = ev[i - 1];
              if (a.tipo === T_TGT) value = fr(value + fr(fr(a.v - value) * ctd(fr(a.tc), cr)));
            }
          }
          if (ftf > wi) vals.fill(value, wi, ftf); wi = ftf; cf = fte; break;
        }
        case T_TGT: [cf, value, wi] = this.pTarget(ftf, t1, v1, sr, cr, fte, e, vals, cf, value, wi); break;
        case T_CUR: [cf, value, wi] = this.pCurva(ftf, t1, sr, sf, ef, fte, e, vals, cf, value, wi); break;
      }
    }
    if (salt > 0) this.quitarViejos(salt);
    if (wi < L) vals.fill(value, wi);
  }
  pLineal(ftf, t1, t2, v1, v2, sr, vals, cf, value, wi) {
    const dt = t2 - t1, k = dt <= FLT_MIN ? 0 : fr(1 / dt), vd = fr(v2 - v1);
    if (X86) {
      if (ftf > wi) {
        const isr = fr(1 / sr), base = fr(cf / sr - t1), kv = fr(k * vd), inc = fr(4 / sr * k * vd);
        let a0 = fr(fr(fr(fr(isr * 0) + base) * kv) + v1), a1 = fr(fr(fr(isr + base) * kv) + v1),
          a2 = fr(fr(fr(fr(isr * 2) + base) * kv) + v1), a3 = fr(fr(fr(fr(isr * 3) + base) * kv) + v1);
        const tr = wi + Math.floor((ftf - wi) / 4) * 4;
        cf += tr - wi;
        for (; wi < tr; wi += 4) {
          vals[wi] = a0; vals[wi + 1] = a1; vals[wi + 2] = a2; vals[wi + 3] = a3;
          a0 = fr(a0 + inc); a1 = fr(a1 + inc); a2 = fr(a2 + inc); a3 = fr(a3 + inc);
        }
      }
      if (wi >= 1) value = vals[wi - 1];
    }
    for (; wi < ftf; wi++) { const x = fr((cf / sr - t1) * k); value = fr(v1 + fr(x * vd)); cf++; vals[wi] = value; }
    return [cf, value, ftf];
  }
  pExp(ftf, t1, t2, v1, v2, sr, vals, cf, value, wi) {
    if (fr(v1 * v2) <= 0 || t1 >= t2) { value = v1; if (ftf > wi) vals.fill(value, wi, ftf); wi = ftf; }
    else {
      const dt = t2 - t1, nsf = dt * sr, mult = Math.pow(fr(v2 / v1), 1 / nsf);
      value = fr(v1 * Math.pow(v2 / v1, (cf / sr - t1) / dt));
      let acc = value;
      for (; wi < ftf; wi++) { value = fr(acc); acc *= mult; cf++; vals[wi] = value; }
      wi = Math.max(wi, ftf);
      if (cf > t2 * sr - 0.5) value = v2;
    }
    return [cf, value, wi];
  }
  pTarget(ftf, t1, v1, sr, cr, fte, e, vals, cf, value, wi) {
    const obj = v1, tc = fr(e.tc), c0 = ctd(tc, cr);
    const rs = t1 * sr;
    if (rs <= cf && cf < rs + 1) value = fr(obj + fr(value - obj) * Math.exp(-(cf / sr - t1) / tc));
    else value = fr(value + fr(fr(obj - value) * c0));
    if (convergido(value, obj, cf / sr, t1, tc)) {
      cf += ftf - wi; if (ftf > wi) vals.fill(obj, wi, ftf); wi = ftf;
    } else {
      if (X86 && ftf > wi) {
        const c1 = fr(c0 * fr(2 - c0)), c2 = fr(c0 * fr(fr(fr(c0 - 3) * c0) + 3)), c3 = fr(c0 * fr(fr(c0 * fr(fr(fr(4 - c0) * c0) - 6)) + 4));
        const tr = wi + Math.floor((ftf - wi) / 4) * 4;
        for (; wi < tr; wi += 4) {
          const d = fr(obj - value);
          vals[wi] = value; vals[wi + 1] = fr(value + fr(d * c0)); vals[wi + 2] = fr(value + fr(d * c1)); vals[wi + 3] = fr(value + fr(d * c2));
          value = fr(value + fr(d * c3));
        }
      }
      for (; wi < ftf; wi++) { vals[wi] = value; value = fr(value + fr(fr(obj - value) * c0)); }
      wi = Math.max(wi, ftf);
      if (wi >= 1) value = vals[wi - 1];
      cf = fte;
    }
    return [cf, value, wi];
  }
  pCurva(ftf, t1, sr, sf, ef, fte, e, vals, cf, value, wi) {
    const c = e.curva, cfin = e.cfin, dur = e.dur, N = c ? c.length : 0;
    let cppf = e.cpps / sr;
    if (!N || dur <= 0 || sr <= 0) { cf = fte; if (ftf > wi) vals.fill(value, wi, ftf); return [cf, value, ftf]; }
    const nftf = ftf;
    { const cef = Math.ceil(sr * (t1 + dur)); fte = ef > cef ? cef : ef; }
    ftf = fte < sf ? 0 : fte - sf;
    ftf = Math.min(ftf, vals.length, nftf);
    let cvi = 0;
    if (t1 < cf / sr) cvi = cppf * (cf - t1 * sr);
    value = cfin;
    let k = 0;
    if (X86) {
      if (ftf > wi) {
        const vci = fr(cvi), vpf = fr(cppf), nm1 = fr(N - 1);
        const lanes = [0, 1, 2, 3];
        const pasos = Math.floor((ftf - wi) / 4) * 4, tr = wi + pasos;
        for (; wi < tr; wi += 4) {
          for (let j = 0; j < 4; j++) {
            const cv = fr(vci + fr(lanes[j] * vpf));
            const i0 = Math.trunc(Math.min(cv, nm1)), i1 = Math.trunc(Math.min(fr(cv + 1), nm1));
            const d = Math.min(fr(cv - i0), 1);
            const a = c[i0], b = c[i1];
            vals[wi + j] = fr(a + fr(fr(b - a) * d));
            lanes[j] = fr(lanes[j] + 4);
          }
        }
        k = pasos;
      }
      if (wi >= 1) value = vals[wi - 1];
    }
    for (; wi < ftf; wi++) {
      const cv = cvi + k * cppf;
      const i0 = cv < N ? Math.trunc(cv) : N - 1, i1 = Math.min(i0 + 1, N - 1);
      const a = c[i0], b = c[i1], d = Math.min(cv - i0, 1);
      k++;
      value = fr(a + fr(b - a) * d); vals[wi] = value;
    }
    wi = Math.max(wi, ftf);
    if (wi < nftf) { value = cfin; vals.fill(value, wi, nftf); wi = nftf; }
    cf += nftf;
    return [cf, value, wi];
  }
}
/* ¿Todos iguales? (HasConstantValues) */
function constante(a, n) { const x = a[0]; for (let i = 1; i < n; i++) if (a[i] !== x) return false; return true; }
/* (fase 6a) ¿Lo que llega a un bus es cero exacto? (sin nada conectado, también) */
function busCero(b, n) { for (let c = 0; c < b.nc; c++) { const x = b.c[c]; for (let i = 0; i < n; i++) if (x[i] !== 0) return false; } return true; }
const EPS_SUENO = 1e-40;               // lo que queda de una cola (dormir.js)
/* Para medir (banco): «q», ningún bloque es quieto; «n», sin el sueño de los procesadores. */
const SUENO_PRUEBA = typeof process !== 'undefined' && process.env ? process.env.DAWNING_SUENO_PRUEBA || '' : '';
/* Las particiones a cero del Convolver (Particiones.meter) se saltan sólo si se duerme. */
const SALTA_CEROS = !!SU && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_DORMIR === '0');
/* (fase 6c) EL SILENCIO SE PROPAGA, como en Chromium (AudioChannel::IsSilent,
   AudioHandler::ProcessIfNecessary): cada salida dice si en este bloque es
   cero exacto (`mudas`: la marca quien lo sabe —un nodo que calla— o se mira
   al acabar), un bus no suma lo que llega mudo y sabe si se ha quedado a
   cero (`b.mudo`), y la ganancia, el paneo, los que dejan pasar y el
   analizador no calculan nada con la entrada muda. Exacto: lo que llega a
   un nodo pasa siempre por su bus (ceros más lo que entra), así que un cero
   con signo no cruza de un nodo a otro, y cero por cualquier número es cero.
   Con DAWNING_DORMIR=0 o DAWNING_SILENCIO=0, no. */
const PROPAGA = SALTA_CEROS && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_SILENCIO === '0');

/* ------------------------------------------------------------------- nodos -- */
/* La mezcla de canales de la especificación («speakers» para 1↔2 y 4/6 sin
   centro, «discrete» lo demás). */
/* (18-dic-2026) Un búfer del bloque, a cero. Con bloques de 32, `fill(0)` (una
   llamada a la función de V8, que no se mete en línea) costaba más que el
   bucle: era un 14 % de prepararBloque. Lo mismo, bit a bit. */
function aCero(x, n) { x.fill(0, 0, n); }   // (19-dic-2026) de un golpe: cuatro veces más rápido que muestra a muestra
function mezclarEn(dst, ndst, src, nsrc, n, interp) {
  if (nsrc === ndst) { for (let c = 0; c < ndst; c++) { const d = dst[c], s = src[c]; for (let i = 0; i < n; i++) d[i] += s[i]; } return; }
  if (interp === 'speakers') {
    if (nsrc === 1 && ndst === 2) { const s = src[0], L = dst[0], R = dst[1]; for (let i = 0; i < n; i++) { L[i] += s[i]; R[i] += s[i]; } return; }
    if (nsrc === 2 && ndst === 1) { const L = src[0], R = src[1], d = dst[0]; for (let i = 0; i < n; i++) d[i] += 0.5 * L[i]; for (let i = 0; i < n; i++) d[i] += 0.5 * R[i]; return; }
    if (nsrc === 4 && ndst === 1) { const d = dst[0]; for (let c = 0; c < 4; c++) { const x = src[c]; for (let i = 0; i < n; i++) d[i] += 0.25 * x[i]; } return; }
    if (nsrc === 1 && ndst === 4) { mezclarEn(dst, 2, src, 2 - 1, n, interp); return; }
    if (nsrc === 4 && ndst === 2) { const a = src[0], b = src[1], c = src[2], d = src[3], L = dst[0], R = dst[1]; for (let i = 0; i < n; i++) L[i] += 0.5 * a[i]; for (let i = 0; i < n; i++) L[i] += 0.5 * c[i]; for (let i = 0; i < n; i++) R[i] += 0.5 * b[i]; for (let i = 0; i < n; i++) R[i] += 0.5 * d[i]; return; }
  }
  const m = Math.min(nsrc, ndst);
  for (let c = 0; c < m; c++) { const d = dst[c], s = src[c]; for (let i = 0; i < n; i++) d[i] += s[i]; }
}

/* DAWNING_SIN_COPIAS=0: cada nodo copia lo que le llega, como antes (ver busDe) */
const SIN_COPIAS = PROPAGA && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_SIN_COPIAS === '0');
/* (26-dic-2026) LOS BUSES SUMAN EN 64 BITS. Cada suma en coma flotante de 32
   redondea: con cien pistas en el máster, cien redondeos seguidos, y el
   ruido de redondeo sube con las pistas. Un bus con tres conexiones o más
   sonando acumula en 64 y redondea una vez, al acabar (con dos es lo mismo:
   la suma de dos números de 32 redondeada una vez). DAWNING_SUMA64=0, como
   antes, que es como suma Chromium. */
const SUMA64 = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_SUMA64 === '0');
function mas64(a, x, n) { for (let i = 0; i < n; i++) a[i] += x[i]; }
/* El silencio de todos: canales a cero del tamaño del bloque. Nadie escribe
   en ellos (los que escriben su salida lo hacen siempre en la `propia`). */
const CEROS = new Map(); let CERO_N = 0, CERO_L = null;
function ceros(n, nc) {
  if (n !== CERO_N) { CERO_L = CEROS.get(n); if (!CERO_L) CEROS.set(n, CERO_L = []); CERO_N = n; }
  while (CERO_L.length < nc) CERO_L.push(new Float32Array(n));
  return CERO_L;
}
class Nodo {
  constructor(g, id, nIn, nOut, o) {
    this.g = g; this.id = id; this.nIn = nIn; this.nOut = nOut;
    this.cc = (o && o.channelCount) || 2; this.ccm = (o && o.channelCountMode) || 'max'; this.ci = (o && o.channelInterpretation) || 'speakers';
    this.ent = []; for (let i = 0; i < nIn; i++) this.ent.push([]);       // conexiones { n, o }
    this.bus = []; for (let i = 0; i < nIn; i++) { const c = []; this.bus.push({ c, propio: c, nc: 0, mudo: true }); }
    this.sal = []; this.nsal = [];
    for (let i = 0; i < nOut; i++) { this.sal.push([]); this.nsal.push(1); }
    this.mudas = []; for (let i = 0; i < nOut; i++) this.mudas.push(false);   // (6c) ¿cada salida, cero exacto en este bloque?
    this.marcadas = false;                                                     // (6c) las ha marcado el propio nodo
    this.params = {};
    this.f = -1; this.enCurso = false; this.vivo = true;
    this.libre = false; this.muerto = false;
    /* (18-dic-2026) Lo que tirar() y prepararBloque() miran en cada bloque, ya
       en el nodo al nacer: leer una propiedad que un nodo no tiene (en casi
       todos, las de los plugins) es lo más lento con tantas clases de nodo.
       NaN compara igual que undefined (nunca === f0). `pl`: sus parámetros
       en una lista (se llena la primera vez; ninguno se añade después del
       constructor). */
    this.vueloF = NaN; this.cadPrep = NaN; this.exp = null; this.pl = null;
  }
  /* Un nodo que la página ya no tiene (`libre`) y que ya no puede sonar: una
     fuente acabada (o que nunca arrancó), o un nodo sin nada conectado. Sus
     destinos lo quitan de sus entradas (como Chromium, que desconecta lo que
     ha acabado y nadie tiene). Sin esto, cada voz de cada nota se quedaba
     para siempre en la lista de su pista. */
  puedeMorir() {
    for (let i = 0; i < this.ent.length; i++) if (this.ent[i].length) return false;
    for (const k in this.params) if (this.params[k].ent.length) return false;
    /* y su cola ya ha callado (un filtro, un retardo, una reverb suenan un
       rato sin nada a la entrada, como en Chromium) */
    for (let o = 0; o < this.nOut; o++) { const s = this.sal[o]; for (let c = 0; c < this.nsal[o] && c < s.length; c++) { const x = s[c]; for (let i = 0; i < x.length; i++) if (x[i] !== 0) return false; } }
    return true;
  }
  canalesBus(i) {
    const cs = this.ent[i]; if (!cs.length) return 0;
    if (this.ccm === 'explicit') return this.cc;
    let m = 1; for (let j = 0; j < cs.length; j++) { const c = cs[j], k = c.n.canalesSalida(c.o); if (k > m) m = k; }
    return this.ccm === 'clamped-max' ? Math.min(m, this.cc) : m;
  }
  /* Los búferes de un bus o una salida, del tamaño del bloque. */
  canales(arr, nc, n) {
    if (arr.bn === n && arr.length >= nc) return arr;
    while (arr.length < nc) arr.push(new Float32Array(n));
    for (let c = 0; c < arr.length; c++) if (arr[c].length !== n) arr[c] = new Float32Array(n);
    arr.bn = n;
    return arr;
  }
  ponerSalida(o, nc, n) { this.nsal[o] = nc; const s = this.canales(this.sal[o], nc, n); for (let c = 0; c < nc; c++) aCero(s[c], n); return s; }
  /* (18-dic-2026) Como ponerSalida, sin ponerla a cero: para quien la va a
     escribir entera (Paso, Gain, Delay). */
  salidaEntera(o, nc, n) { this.nsal[o] = nc; return this.canales(this.sal[o], nc, n); }
  canalesSalida(o) { return this.nsal[o]; }
  salida(o) { return this.sal[o]; }
  /* Procesa el nodo una vez por bloque, después de lo que le llega. */
  tirar(f0, n) {
    if (this.f === f0) return;
    if (this.enCurso) { const U = this.g.unidades.get(this.u); if (U) U.ciclo = true; return; }   // (6y) un ciclo: su unidad, sin bloques grandes
    this.enCurso = true;
    /* (A3) un plugin lanzado por delante ya lo tiene; (A4) uno de detrás en
       una cadena, no: lo que le llega (las vías del de delante) se mueve igual */
    if (this.vueloF !== f0 || this.cadPrep === f0) this.prepararBloque(f0, n);
    const P = this.g.perf, PF = this.g.perfil;
    if (P || PF) {
      const t = performance.now(), e0 = this.g.espera; this.procesar(f0, n); const d = performance.now() - t - (this.g.espera - e0);
      if (P && d > P.max) { P.max = d; P.quien = this; }
      /* (fase 6a) DAWNING_PERFIL=1: lo que se va en cada clase de nodo (un
         procesador, por su nombre; dormido o no) */
      if (PF) { const k = this.nombreProc ? this.nombreProc + (this.sueno && this.sueno.dormido ? ' (dormido)' : '') : this.constructor.name; PF.set(k, (PF.get(k) || 0) + d); }
    }
    else this.procesar(f0, n);
    if (PROPAGA && !this.marcadas) this.mirarMudas();
    /* (6c) DAWNING_PERFIL=1: quién saca algo que no es cero (bloques), para saber qué no calla */
    if (PF && PROPAGA && this.nOut && !this.mudas[0]) { const S = this.g.perfilSuena, k = this.nombreProc || this.constructor.name; S.set(k, (S.get(k) || 0) + 1); }
    if (this.exp) exportar(this);
    if (this.libre && this.puedeMorir()) this.muerto = true;
    this.f = f0; this.enCurso = false;
  }
  /* Lo de antes de procesar: tirar de lo que le llega, sumarlo en sus buses y
     calcular sus parámetros. (A3) Aparte, para lanzar un plugin por delante. */
  prepararBloque(f0, n) {
    for (let i = 0; i < this.nIn; i++) {
      const l = this.ent[i];
      for (let j = 0; j < l.length; j++) { if (l[j].n.muerto) { l.splice(j--, 1); continue; } l[j].n.tirar(f0, n); }
    }
    const pl = this.pl || (this.pl = Object.values(this.params));
    for (let q = 0; q < pl.length; q++) { const l = pl[q].ent; for (let j = 0; j < l.length; j++) if (l[j].n.muerto) l.splice(j--, 1); }
    /* Como Chromium, una fuente que no suena en el bloque no calcula sus
       parámetros (ni tira de lo conectado a ellos): sus eventos nuevos se
       ajustan al bloque en que empieza (ClampNewEventsToCurrentTime). */
    const vivo = this.paramsAhora(f0, n);
    if (vivo) for (let q = 0; q < pl.length; q++) { const l = pl[q].ent; for (let j = 0; j < l.length; j++) l[j].n.tirar(f0, n); }
    for (let i = 0; i < this.nIn; i++) {
      const nc = this.canalesBus(i), b = this.bus[i];
      b.nc = nc; b.mudo = true;
      if (!nc) continue;
      if (this.soloLee && this.busDe(i, f0, n, nc, b)) continue;     // también si no le suena nada
      const cs = b.c = this.canales(b.propio, nc, n);
      if (SUMA64 && this.ent[i].length > 2 && this.sumar64(this.ent[i], cs, nc, n)) { b.mudo = false; continue; }
      /* (18-dic-2026) El bus ya no se pone a cero para luego sumarle lo
         primero que llega: si lo primero tiene sus mismos canales, se escribe
         0 + x (igual bit a bit que sumarlo a un cero, también el signo de un
         cero: 0 + −0 = 0). Si no, a cero y a sumar, como antes. */
      let lleno = false;
      const le = this.ent[i];
      for (let ie = 0; ie < le.length; ie++) {   // (18-dic) con índice: el for…of dejaba un iterador por bloque
        const c = le[ie];
        if (PROPAGA && c.n.mudas[c.o]) continue;          // (6c) lo que llega mudo no se suma
        const src = c.n.salida(c.o); const k = Math.min(c.n.canalesSalida(c.o), src.length);
        if (k && src[0].length === n) {
          if (!lleno) { lleno = true; if (k === nc) { for (let q = 0; q < nc; q++) { const d = cs[q], x = src[q]; for (let j = 0; j < n; j++) d[j] = 0 + x[j]; } b.mudo = false; continue; } for (let q = 0; q < nc; q++) aCero(cs[q], n); }
          mezclarEn(cs, nc, src, k, n, this.ci); b.mudo = false;
        }
      }
      if (!lleno) for (let q = 0; q < nc; q++) aCero(cs[q], n);
    }
    if (vivo) { const sr = this.g.sr; for (let q = 0; q < pl.length; q++) pl[q].calcular(f0, n, sr); }
    this.marcadas = false;
  }
  /* (26-dic-2026) LA CADENA DE NODOS SIMPLES, SIN COPIAS ENTRE UNO Y OTRO. Un
     Gain, un paneo, un retardo y un filtro sólo leen su bus: si en este
     bloque les suena UNA sola conexión, con sus mismos canales, leen
     directamente la salida del nodo de delante (`soloLee`). Fader, paneo,
     regla del paneo y compensación de una pista son así un paso de datos y
     no cuatro copias más cuatro cálculos. Lo de delante ya está hecho en
     este bloque (`f === f0`; en un ciclo no, y se copia) y no cambia hasta
     el siguiente. Un Remoto, no: su memoria es de la ranura. Lo mismo bit a
     bit, salvo el signo de un cero (ver Gain). Y si no le suena nada, un
     silencio común a todos (ceros), en vez de poner a cero su bus y su salida
     en cada bloque: en un proyecto grande, casi todo calla casi siempre. */
  sumar64(l, cs, nc, n) {
    let cu = 0; const sp = this.ci === 'speakers';
    for (let j = 0; j < l.length; j++) {
      const c = l[j]; if (PROPAGA && c.n.mudas[c.o]) continue;
      const src = c.n.salida(c.o), k = Math.min(c.n.canalesSalida(c.o), src.length);
      if (!k || src[0].length !== n) continue;
      if (k !== nc && !(sp && nc === 2 && k === 1) && !(sp && nc === 1 && k === 2)) return false;
      cu++;
    }
    if (cu < 3) return false;
    const G = this.g, A = G.suma64 || (G.suma64 = []);
    for (let q = 0; q < nc; q++) { if (!A[q] || A[q].length < n) A[q] = new Float64Array(Math.max(n, G.Bmax || 0)); A[q].fill(0, 0, n); }
    for (let j = 0; j < l.length; j++) {
      const c = l[j]; if (PROPAGA && c.n.mudas[c.o]) continue;
      const src = c.n.salida(c.o), k = Math.min(c.n.canalesSalida(c.o), src.length);
      if (!k || src[0].length !== n) continue;
      if (k === nc) for (let q = 0; q < nc; q++) mas64(A[q], src[q], n);
      else if (k === 1) { mas64(A[0], src[0], n); mas64(A[1], src[0], n); }
      else { const a = A[0], x = src[0], y = src[1]; for (let i = 0; i < n; i++) a[i] += 0.5 * x[i] + 0.5 * y[i]; }
    }
    for (let q = 0; q < nc; q++) { const d = cs[q], a = A[q]; for (let i = 0; i < n; i++) d[i] = a[i]; }
    return true;
  }
  busDe(i, f0, n, nc, b) {
    const l = this.ent[i]; let u = null;
    for (let j = 0; j < l.length; j++) { const c = l[j]; if (PROPAGA && c.n.mudas[c.o]) continue; if (u) return false; u = c; }
    if (!u) { b.c = ceros(n, nc); return true; }
    if (u.n.f !== f0 || u.n instanceof Remoto) return false;
    const src = u.n.salida(u.o), k = Math.min(u.n.canalesSalida(u.o), src.length);
    if (k !== nc || src[0].length !== n) return false;
    b.c = src; b.mudo = false;
    return true;
  }
  procesar(f0, n) { for (let o = 0; o < this.nOut; o++) this.ponerSalida(o, 1, n); }
  /* (26-dic-2026) Calla con el silencio común (ver busDe): sólo la salida 0, y sólo quien tiene `propia`. */
  callaCero(nc, n) { this.sal[0] = SIN_COPIAS ? ceros(n, nc) : this.canales(this.propia, nc, n); this.nsal[0] = nc; if (!SIN_COPIAS) for (let c = 0; c < nc; c++) aCero(this.sal[0][c], n); this.callada(); }
  /* (6c) Las salidas se han quedado a cero (ponerSalida) y el nodo lo sabe. */
  callada() { for (let o = 0; o < this.nOut; o++) this.mudas[o] = true; this.marcadas = true; }
  /* (6c) Quien no lo sabe: se mira (para en la primera muestra que suena). */
  mirarMudas() {
    for (let o = 0; o < this.nOut; o++) {
      const s = this.sal[o], nc = this.nsal[o]; let m = true;
      for (let c = 0; c < nc && c < s.length && m; c++) { const x = s[c]; for (let i = 0; i < x.length; i++) if (x[i] !== 0) { m = false; break; } }
      this.mudas[o] = m;
    }
  }
  paramsAhora(f0, n) { return true; }
  prop(k, v) { this[k] = v; }
  /* Lo que no suena: hasta que se le enseñe a sonar, deja pasar o calla. */
}

/* Pasa la entrada 0 tal cual (lo que todavía no se imita: aviso una vez). */
class Paso extends Nodo {
  procesar(f0, n) {
    const b = this.bus[0], nc = b.nc || 1;
    if (b.mudo) { this.ponerSalida(0, nc, n); this.callada(); return; }
    const s = this.salidaEntera(0, nc, n);
    for (let c = 0; c < nc; c++) s[c].set(b.c[c]);
  }
}

class Gain extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 1, o); this.params.gain = new Param(1, -3.4028234663852886e38, 3.4028234663852886e38); this.propia = this.sal[0]; this.pasa = null; this.pasaK = 0; }
  /* (19-dic-2026, proyecto grande, 2.ª parte) Con UNA entrada, de sus mismos
     canales, y el volumen a 1 y fijo (sin nada conectado al parámetro), la
     salida ES la del nodo de delante: ni se copia a su bus (el 0 + x de
     prepararBloque era la línea más cara del motor con 121 pistas) ni se
     toca. Lo de delante ya está hecho en este bloque (`y.f === f0`; en un
     ciclo no, y se copia como siempre) y nadie lo vuelve a escribir hasta el
     bloque siguiente. Un Remoto no: lo suyo es de la ranura, que llena otro
     hilo. Lo que llega es lo mismo bit a bit, salvo el signo de un cero
     (−0 pasa como −0), que el siguiente bus deja en +0 (0 + −0 = 0). Si no
     se puede, lo mismo que Nodo.prepararBloque con una entrada. */
  prepararBloque(f0, n) {
    this.pasa = null;
    const l = this.ent[0], p = this.params.gain;
    if (l.length !== 1 || p.ent.length) { super.prepararBloque(f0, n); return; }
    const c = l[0], y = c.n;
    if (y.muerto || y instanceof Remoto) { super.prepararBloque(f0, n); return; }
    y.tirar(f0, n);
    p.calcular(f0, n, this.g.sr);
    const b = this.bus[0], kc = y.canalesSalida(c.o), m = kc > 1 ? kc : 1;
    const nc = this.ccm === 'explicit' ? this.cc : this.ccm === 'clamped-max' ? Math.min(m, this.cc) : m;
    b.nc = nc; b.mudo = true; this.marcadas = false;
    const muda = PROPAGA && y.mudas[c.o], src = y.salida(c.o), k = Math.min(kc, src.length);
    if (!muda && k === nc && src[0].length === n && p.cte && p.buf[0] === 1 && y.f === f0) { this.pasa = src; this.pasaK = k; b.mudo = false; return; }
    if (SIN_COPIAS && (muda || !k)) { b.c = ceros(n, nc); return; }
    if (SIN_COPIAS && k === nc && src[0].length === n && y.f === f0) { b.c = src; b.mudo = false; return; }   // ver busDe()
    const cs = b.c = this.canales(b.propio, nc, n);
    if (!muda && k && src[0].length === n) {
      if (k === nc) { for (let q = 0; q < nc; q++) { const d = cs[q], x = src[q]; for (let j = 0; j < n; j++) d[j] = 0 + x[j]; } }
      else { for (let q = 0; q < nc; q++) aCero(cs[q], n); mezclarEn(cs, nc, src, k, n, this.ci); }
      b.mudo = false;
    } else for (let q = 0; q < nc; q++) aCero(cs[q], n);
  }
  procesar(f0, n) {
    if (this.pasa) { this.sal[0] = this.pasa; this.nsal[0] = this.pasaK; return; }
    const b = this.bus[0], nc = b.nc || 1;
    this.sal[0] = this.propia;
    if (b.mudo) { this.callaCero(nc, n); return; }            // (6c) también sin nada conectado
    const p = this.params.gain;
    if (p.cte && p.buf[0] === 0) { this.callaCero(nc, n); return; }
    /* (19-dic-2026, proyecto grande) A 1 y fijo, la salida ES su bus (x · 1 =
       x, bit a bit, también −0 y NaN): sin copiar ni multiplicar. El bus es
       suyo y no se vuelve a escribir hasta su bloque siguiente (como la
       ranura de Remoto). Más de la mitad de los 4.739 Gain del proyecto de
       200 pistas están así (el 15 % del motor). */
    if (p.cte && p.buf[0] === 1 && b.c === b.propio) { this.sal[0] = b.c; this.nsal[0] = nc; return; }
    /* leyendo lo de delante (busDe), copiado: en un ciclo, lo de este bloque
       se lee en el siguiente, y lo de delante ya habrá cambiado */
    if (p.cte && p.buf[0] === 1) { const s = this.salidaEntera(0, nc, n); for (let c = 0; c < nc; c++) s[c].set(b.c[c]); return; }
    const s = this.salidaEntera(0, nc, n);
    if (p.cte) { const k = p.buf[0]; for (let c = 0; c < nc; c++) { const d = s[c], x = b.c[c]; for (let i = 0; i < n; i++) d[i] = x[i] * k; } }
    else { const g = p.buf; for (let c = 0; c < nc; c++) { const d = s[c], x = b.c[c]; for (let i = 0; i < n; i++) d[i] = x[i] * g[i]; } }
  }
}

/* StereoPanner de Chromium (stereo_panner.cc): igual potencia; con entrada
   estéreo, el lado al que se va recibe también el otro canal. */
class Panner extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 1, Object.assign({ channelCount: 2, channelCountMode: 'clamped-max' }, o)); this.params.pan = new Param(0, -1, 1); this.nsal[0] = 2; this.propia = this.sal[0]; }
  procesar(f0, n) {
    const b = this.bus[0];
    if (b.mudo) { this.callaCero(2, n); return; }            // (6c) también sin nada conectado
    this.sal[0] = this.propia; const s = this.salidaEntera(0, 2, n), L = s[0], R = s[1];
    const p = this.params.pan, cte = p.cte, pb = p.buf;
    /* (fase 6) Con el paneo constante, las ganancias una vez por bloque (son
       las mismas que muestra a muestra: el mismo coseno del mismo número). En
       el paneo de Lord Labsubs (tangerine schulz) se iba el 10 % del motor. */
    if (cte) {
      const pan = pb[0];
      if (b.nc === 1) {
        const x = b.c[0], r = (pan + 1) * 0.5 * (PI / 2), gl = Math.cos(r), gr = Math.sin(r);
        for (let i = 0; i < n; i++) { L[i] = x[i] * gl; R[i] = x[i] * gr; }
      } else {
        const xl = b.c[0], xr = b.c[1];
        if (pan <= 0) { const r = (pan + 1) * (PI / 2), gl = Math.cos(r), gr = Math.sin(r); for (let i = 0; i < n; i++) { L[i] = xl[i] + xr[i] * gl; R[i] = xr[i] * gr; } }
        else { const r = pan * (PI / 2), gl = Math.cos(r), gr = Math.sin(r); for (let i = 0; i < n; i++) { L[i] = xl[i] * gl; R[i] = xr[i] + xl[i] * gr; } }
      }
      return;
    }
    if (b.nc === 1) {
      const x = b.c[0];
      for (let i = 0; i < n; i++) {
        const pan = cte ? pb[0] : pb[i], r = (pan + 1) * 0.5 * (PI / 2);
        const gl = Math.cos(r), gr = Math.sin(r);
        L[i] = x[i] * gl; R[i] = x[i] * gr;
      }
    } else {
      const xl = b.c[0], xr = b.c[1];
      for (let i = 0; i < n; i++) {
        const pan = cte ? pb[0] : pb[i];
        if (pan <= 0) { const r = (pan + 1) * (PI / 2), gl = Math.cos(r), gr = Math.sin(r); L[i] = xl[i] + xr[i] * gl; R[i] = xr[i] * gr; }
        else { const r = pan * (PI / 2), gl = Math.cos(r), gr = Math.sin(r); L[i] = xl[i] * gl; R[i] = xr[i] + xl[i] * gr; }
      }
    }
  }
}

class Splitter extends Nodo {
  constructor(g, id, o) { const k = (o && o.numberOfOutputs) || 6; super(g, id, 1, k, Object.assign({}, o, { channelCount: k, channelCountMode: 'explicit', channelInterpretation: 'discrete' })); }
  procesar(f0, n) {
    const b = this.bus[0];
    for (let k = 0; k < this.nOut; k++) { const s = this.ponerSalida(k, 1, n); if (!b.mudo && k < b.nc) s[0].set(b.c[k]); }
    if (b.mudo) this.callada();
  }
}
class Merger extends Nodo {
  constructor(g, id, o) { const k = (o && o.numberOfInputs) || 6; super(g, id, k, 1, Object.assign({}, o, { channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'speakers' })); this.nsal[0] = k; }
  procesar(f0, n) {
    const s = this.ponerSalida(0, this.nIn, n);
    let m = true;
    for (let k = 0; k < this.nIn; k++) { const b = this.bus[k]; if (!b.mudo) { s[k].set(b.c[0]); m = false; } }
    if (m) this.callada();
  }
}

for (const C of [Gain, Panner, Splitter, Merger]) C.prototype.soloLee = SIN_COPIAS;
/* DelayNode de Chromium (delay.cc): el bloque entero se copia al anillo y
   después se lee. El anillo mide un bloque de 128 más el retardo máximo, y la
   posición de lectura sale en coma flotante de 32 bits (medido: el factor de
   interpolación de Chromium va a saltos de 1/256 con un retardo máximo de 1 s):
   w + L − D, con w + L entre L y 2L. */
/* (19-dic-2026) ¿todo el bloque de un parámetro a 0 o por debajo? (NaN, no) */
function todoCero(v, n) { for (let i = 0; i < n; i++) if (!(v[i] <= 0)) return false; return true; }
class Delay extends Nodo {
  constructor(g, id, o) {
    super(g, id, 1, 1, o);
    const max = (o && o.maxDelayTime) || 1;
    this.params.delayTime = new Param((o && o.delayTime) || 0, 0, max); this.params.delayTime.siempre = true;
    this.max = max;
    /* (6y) con sitio para el bloque más grande que puede calcular este hilo (`Bmax`, los bloques grandes) */
    const Bg = Math.max(g.B, g.Bmax || 0);
    this.L = 128 + Math.round(max * g.sr) + (Bg > 128 ? Bg - 128 : 0);
    this.anillos = []; this.w = 0; this.ncAnt = 1; this.propia = this.sal[0];
    this.ceros = 0;          // (fase 6a) muestras a cero seguidas que han entrado en los anillos
  }
  procesar(f0, n) {
    const b = this.bus[0], nc = b.nc || this.ncAnt;
    if (nc !== this.ncAnt) this.ceros = 0;
    this.ncAnt = nc;
    const L = this.L;
    while (this.anillos.length < nc) this.anillos.push(new Float32Array(L));
    /* (fase 6a) Dormir: con la entrada a cero y los anillos vacíos (las L
       últimas muestras que entraron eran ceros), la salida es cero; sólo se
       mueve la posición, como al calcularlo. Exacto. */
    const cero = this.g.dormir && (b.mudo || busCero(b, n));
    if (cero && this.ceros >= L) { this.w = (this.w + n) % L; this.callaCero(nc, n); return; }
    this.sal[0] = this.propia;
    const s = this.salidaEntera(0, nc, n);
    const p = this.params.delayTime, sr = Math.fround(this.g.sr), fr = Math.fround, max = this.max;
    /* (19-dic-2026, proyecto grande) Retardo fijo a 0 (o por debajo, que se
       recorta a 0): la compensación de latencia de las pistas y envíos sin
       latencia, 712 de los 718 Delay del proyecto de 200 pistas, el 17 % del
       motor. Con D = 0 la lectura cae justo donde se acaba de escribir
       (rp = w, sin redondeo: w + L < 2^24) y el factor es 0, así que la
       fórmula de abajo se queda en s1 + 0 · (s2 − s1), con s1 la entrada de
       esa muestra y s2 la siguiente del anillo. Es lo mismo bit a bit (el
       signo de un cero y los NaN incluidos) sin el índice ni la
       interpolación. NaN no entra aquí (NaN <= 0 es falso). El retardo de
       un DelayNode se calcula siempre muestra a muestra (`siempre`): se mira
       el bloque entero, salvo sin eventos ni nada conectado, que es su valor. */
    const cero0 = p.cte ? p.buf[0] <= 0 : !p.ev.length && !p.ent.length ? p.v <= 0 : todoCero(p.buf, n);
    for (let c = 0; c < nc; c++) {
      const a = this.anillos[c], x = b.nc ? b.c[c] : null, d = s[c];
      let w = this.w;
      /* el anillo, de un golpe si no da la vuelta (lo mismo que muestra a muestra) */
      if (w + n <= L) { if (x) a.set(x, w); else a.fill(0, w, w + n); w += n; if (w === L) w = 0; }
      else for (let i = 0; i < n; i++) { a[w] = x ? x[i] : 0; if (++w === L) w = 0; }
      if (cero0) {
        const sig = a[w];           // la de después del bloque: la s2 de su última muestra
        /* (26-dic-2026) con números, s1 + 0 · (s2 − s1) es s1: copiada de un
           golpe; con un infinito o un NaN por medio, la fórmula tal cual */
        if (x) {
          let z = sig - sig; for (let i = 0; i < n; i++) z += x[i] - x[i];
          if (z === 0) d.set(x);
          else { const m = n - 1; for (let i = 0; i < m; i++) { const s1 = x[i]; d[i] = s1 + 0 * fr(x[i + 1] - s1); } const s1 = x[m]; d[m] = s1 + 0 * fr(sig - s1); }
        }
        else { d.fill(0, 0, n - 1); d[n - 1] = 0 + 0 * fr(sig); }   // 0 + (−0) = 0, como la fórmula
        continue;
      }
      w = this.w;
      for (let i = 0; i < n; i++) {
        let dt = p.cte ? p.buf[0] : p.buf[i]; if (dt < 0) dt = 0; if (dt > max) dt = max;
        /* ProcessARateVector (delay_sse2.cc / delay_neon.cc): todo en float */
        const D = fr(fr(dt) * sr);
        let rp = fr(w + fr(L - D)); if (rp >= L) rp = fr(rp - L);
        let i1 = Math.trunc(rp); if (i1 >= L) i1 -= L;
        const f = fr(rp - i1);
        let i2 = i1 + 1; if (i2 >= L) i2 -= L;
        const s1 = a[i1], s2 = a[i2];
        d[i] = fr(s1 + fr(f * fr(s2 - s1)));
        if (++w === L) w = 0;
      }
    }
    this.w = (this.w + n) % L;
    this.ceros = cero ? Math.min(this.ceros + n, 2 * L) : 0;
  }
}

/* Biquad de Chromium (biquad.cc), coeficientes en doble; la salida y el estado
   en float, salvo con coeficientes fijos en macOS (vDSP_deq22D, en doble). */
class Biquad extends Nodo {
  constructor(g, id, o) {
    super(g, id, 1, 1, o);
    const ny = g.sr / 2;
    this.params.frequency = new Param(350, 0, ny); this.params.Q = new Param(1, -3.4028234663852886e38, 3.4028234663852886e38);
    this.params.gain = new Param(0, -3.4028234663852886e38, 1541); this.params.detune = new Param(0, -153600, 153600);
    this.type = (o && o.type) || 'lowpass'; this.est = []; this.k = new Float64Array(5); this.ncAnt = 1;
    this.quieto = false;     // (fase 6a) entrada a cero, salida a cero y estado despreciable: dormido
  }
  coef(f, q, gdb, det) {
    const k = this.k, ny = this.g.sr / 2;
    let fr = f / ny; if (det) fr *= Math.pow(2, det / 1200);
    if (fr > 1) fr = 1; if (fr < 0) fr = 0;
    let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
    const w0 = PI * fr, cw = Math.cos(w0);
    switch (this.type) {
      case 'lowpass':
        if (fr === 1) { } else if (fr > 0) { const gq = Math.pow(10, -0.05 * q), al = 0.5 * Math.sin(w0) * gq; b1 = 1 - cw; b0 = 0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
        else { b0 = 0; } break;
      case 'highpass':
        if (fr === 1) { b0 = 0; } else if (fr > 0) { const gq = Math.pow(10, -0.05 * q), al = 0.5 * Math.sin(w0) * gq; b1 = -1 - cw; b0 = -0.5 * b1; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
        break;
      case 'bandpass':
        if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } }
        else { b0 = 0; } break;
      case 'lowshelf': {
        const A = Math.pow(10, gdb / 40);
        if (fr === 1) { b0 = A * A; } else if (fr > 0) {
          const al = 0.5 * Math.sin(w0) * Math.sqrt((A + 1 / A) * (1 / 1 - 1) + 2), k2 = 2 * Math.sqrt(A) * al, aP = A + 1, aM = A - 1;
          b0 = A * (aP - aM * cw + k2); b1 = 2 * A * (aM - aP * cw); b2 = A * (aP - aM * cw - k2); a0 = aP + aM * cw + k2; a1 = -2 * (aM + aP * cw); a2 = aP + aM * cw - k2;
        }
        break;
      }
      case 'highshelf': {
        const A = Math.pow(10, gdb / 40);
        if (fr === 1) { } else if (fr > 0) {
          const al = 0.5 * Math.sin(w0) * Math.sqrt((A + 1 / A) * (1 / 1 - 1) + 2), k2 = 2 * Math.sqrt(A) * al, aP = A + 1, aM = A - 1;
          b0 = A * (aP + aM * cw + k2); b1 = -2 * A * (aM + aP * cw); b2 = A * (aP + aM * cw - k2); a0 = aP - aM * cw + k2; a1 = 2 * (aM - aP * cw); a2 = aP - aM * cw - k2;
        } else { b0 = A * A; }
        break;
      }
      case 'peaking': {
        const A = Math.pow(10, gdb / 40);
        if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; } else { b0 = A * A; } }
        break;
      }
      case 'notch':
        if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1; b1 = -2 * cw; b2 = 1; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else { b0 = 0; } }
        break;
      case 'allpass':
        if (fr > 0 && fr < 1) { if (q > 0) { const al = Math.sin(w0) / (2 * q); b0 = 1 - al; b1 = -2 * cw; b2 = 1 + al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; } else { b0 = -1; } }
        break;
    }
    const i = 1 / a0; k[0] = b0 * i; k[1] = b1 * i; k[2] = b2 * i; k[3] = a1 * i; k[4] = a2 * i;
  }
  procesar(f0, n) {
    const b = this.bus[0], nc = b.nc || this.ncAnt, s = this.ponerSalida(0, nc, n);
    if (nc !== this.ncAnt) this.quieto = false;
    this.ncAnt = nc;
    while (this.est.length < nc) this.est.push(new Float64Array(4));
    /* (fase 6a) Dormir: entrada a cero con el estado despreciable y la salida
       del bloque anterior a cero: la salida sigue a cero (los coeficientes dan
       igual) y el estado no se mueve más que en lo despreciable. */
    const cero = this.g.dormir && (b.mudo || busCero(b, n));
    if (cero && this.quieto) { this.callada(); return; }
    const P = this.params, k = this.k, cte = p => p.cte || constante(p.buf, n);
    const todo = cte(P.frequency) && cte(P.Q) && cte(P.gain) && cte(P.detune), doble = todo && MAC;
    if (todo) this.coef(P.frequency.buf[0], P.Q.buf[0], P.gain.buf[0], P.detune.buf[0]);
    for (let c = 0; c < nc; c++) {
      const e = this.est[c], x = b.nc ? b.c[c] : null, d = s[c];
      let x1 = e[0], x2 = e[1], y1 = e[2], y2 = e[3];
      for (let i = 0; i < n; i++) {
        if (!todo) this.coef(P.frequency.cte ? P.frequency.buf[0] : P.frequency.buf[i], P.Q.cte ? P.Q.buf[0] : P.Q.buf[i], P.gain.cte ? P.gain.buf[0] : P.gain.buf[i], P.detune.cte ? P.detune.buf[0] : P.detune.buf[i]);
        const xi = x ? x[i] : 0;
        const yd = k[0] * xi + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2, y = doble ? yd : fr(yd);
        d[i] = y; x2 = x1; x1 = xi; y2 = y1; y1 = y;
      }
      // los desnormales, a cero (Chromium los quita con DenormalDisabler)
      if (!doble) { if (Math.abs(x1) < FLT_MIN) x1 = 0; if (Math.abs(x2) < FLT_MIN) x2 = 0; if (Math.abs(y1) < FLT_MIN) y1 = 0; if (Math.abs(y2) < FLT_MIN) y2 = 0; }
      e[0] = x1; e[1] = x2; e[2] = y1; e[3] = y2;
    }
    if (cero) {
      let q = true;
      for (let c = 0; c < nc && q; c++) { const e = this.est[c], d = s[c]; for (let j = 0; j < 4; j++) if (!(Math.abs(e[j]) < EPS_SUENO)) { q = false; break; } if (q) for (let i = 0; i < n; i++) if (d[i] !== 0) { q = false; break; } }
      this.quieto = q;
    } else this.quieto = false;
  }
}

Delay.prototype.soloLee = Biquad.prototype.soloLee = SIN_COPIAS;
/* El sobremuestreo ×2 de Chromium (up_sampler.cc, down_sampler.cc): subir
   con un sinc de 128 puntos con ventana de Blackman (las muestras pares son la
   entrada retrasada 64) y bajar con el medio-banda de 256 puntos (los impares,
   128 guardados, y el centro a 0,5). La latencia es la de Chromium: 64 muestras
   a la frecuencia de entrada al subir y 64 a la de salida al bajar. */
const NUCLEO_SUBE = (() => { const n = 128, h = 64, off = -0.5, k = new Float64Array(n);
  for (let i = 0; i < n; i++) { const s = PI * (i - h - off), sinc = s ? Math.sin(s) / s : 1, x = (i - off) / n;
    k[i] = sinc * (0.42 - 0.5 * Math.cos(2 * PI * x) + 0.08 * Math.cos(4 * PI * x)); } return k; })();
const NUCLEO_BAJA = (() => { const n = 256, h = 128, k = new Float64Array(n / 2);
  for (let i = 1; i < n; i += 2) { const s = 0.5 * PI * (i - h), sinc = (s ? Math.sin(s) / s : 1) * 0.5, x = i / n;
    k[(i - 1) / 2] = sinc * (0.42 - 0.5 * Math.cos(2 * PI * x) + 0.08 * Math.cos(4 * PI * x)); } return k; })();
/* y[i] = Σ k[j]·x[i−j], con la historia de la convolución en `h` (K−1 muestras). */
class Directa {
  constructor(k) { this.k = k; this.K = k.length; this.h = new Float32Array(0); }
  proc(x, n, y) {
    const K = this.K, k = this.k;
    if (this.h.length !== K - 1 + n) { const v = this.h; this.h = new Float32Array(K - 1 + n); if (v.length >= K - 1) this.h.set(v.subarray(v.length - (K - 1))); }
    const b = this.h; b.copyWithin(0, b.length - (K - 1) - n + n, b.length); // la historia ya está al principio
    for (let i = 0; i < n; i++) b[K - 1 + i] = x[i];
    for (let i = 0; i < n; i++) { let s = 0; const o = K - 1 + i; for (let j = 0; j < K; j++) s += k[j] * b[o - j]; y[i] = s; }
    b.copyWithin(0, n, n + K - 1);
  }
}
class Sube {
  constructor() { this.c = new Directa(NUCLEO_SUBE); this.hist = new Float32Array(64); this.t = null; }
  proc(x, n, y) {
    if (!this.t || this.t.length < n) this.t = new Float32Array(n);
    this.c.proc(x, n, this.t);
    for (let i = 0; i < n; i++) { y[2 * i] = i < 64 ? this.hist[i] : x[i - 64]; y[2 * i + 1] = this.t[i]; }
    if (n >= 64) this.hist.set(x.subarray(n - 64, n)); else { this.hist.copyWithin(0, n); this.hist.set(x.subarray(0, n), 64 - n); }
  }
}
class Baja {
  constructor() { this.c = new Directa(NUCLEO_BAJA); this.buf = new Float32Array(0); this.imp = null; }
  proc(x, n2, y) {
    const m = n2 >> 1;
    if (this.buf.length !== 128 + n2) { const v = this.buf; this.buf = new Float32Array(128 + n2); if (v.length >= 128) this.buf.set(v.subarray(0, 128)); }
    const b = this.buf; for (let i = 0; i < n2; i++) b[128 + i] = x[i];
    if (!this.imp || this.imp.length < m) this.imp = new Float32Array(m);
    for (let i = 0; i < m; i++) this.imp[i] = b[127 + 2 * i];
    this.c.proc(this.imp, m, y);
    for (let i = 0; i < m; i++) y[i] = Math.fround(y[i] + 0.5 * b[2 * i]);
    b.copyWithin(0, n2, n2 + 128);
  }
}

/* WaveShaper de Chromium: la curva con interpolación lineal; con
   `oversample`, sube, curva y baja con los filtros de Chromium (×4: dos veces
   ×2). */
class Shaper extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 1, o); this.curve = null; this.oversample = 'none'; this.ncAnt = 1; this.ov = []; }
  curvar(x, d, n) {
    const cu = this.curve, N = cu.length;
    for (let i = 0; i < n; i++) {
      const v = (N - 1) * 0.5 * (x[i] + 1);
      if (v < 0) d[i] = cu[0]; else if (v >= N - 1) d[i] = cu[N - 1];
      else { const k = Math.floor(v), f = v - k; d[i] = (1 - f) * cu[k] + f * cu[k + 1]; }
    }
  }
  procesar(f0, n) {
    const b = this.bus[0], nc = b.nc || this.ncAnt, s = this.ponerSalida(0, nc, n), cu = this.curve;
    this.ncAnt = nc;
    if (!this.vacio || this.vacio.length !== n) this.vacio = new Float32Array(n);   // (6y) del tamaño del bloque (los bloques grandes)
    const vacio = this.vacio;
    for (let c = 0; c < nc; c++) {
      const x = b.nc ? b.c[c] : vacio, d = s[c];
      if (!cu || cu.length < 2) { if (b.nc) d.set(x); continue; }
      if (this.oversample === 'none') { this.curvar(x, d, n); continue; }
      let o = this.ov[c];
      if (!o) o = this.ov[c] = { s1: new Sube(), s2: new Sube(), b1: new Baja(), b2: new Baja(), t1: null, t2: null, t3: null, t4: null };
      if (!o.t1 || o.t1.length !== 2 * n) { o.t1 = new Float32Array(2 * n); o.t2 = new Float32Array(4 * n); o.t3 = new Float32Array(4 * n); o.t4 = new Float32Array(2 * n); }   // (6y) de paso, sin estado
      if (this.oversample === '2x') { o.s1.proc(x, n, o.t1); this.curvar(o.t1, o.t4, 2 * n); o.b1.proc(o.t4, 2 * n, d); }
      else { o.s1.proc(x, n, o.t1); o.s2.proc(o.t1, 2 * n, o.t2); this.curvar(o.t2, o.t3, 4 * n); o.b2.proc(o.t3, 4 * n, o.t4); o.b1.proc(o.t4, 2 * n, d); }
    }
  }
}

/* Analizador: deja pasar y guarda las últimas `fftSize` muestras (a mono)
   para la página, que hace la FFT ella (ver ContextoNativo). */
class Analyser extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 1, Object.assign({ channelCount: 2, channelCountMode: 'max' }, o)); this.fftSize = (o && o.fftSize) || 2048; this.anillo = new Float32Array(32768); this.w = 0; this.subs = 0; this.propia = this.sal[0]; }
  /* (19-dic-2026, proyecto grande: 390 medidores) La salida es la entrada
     tal cual: el bus mismo, como en Gain a 1, en vez de ponerla a cero y
     copiarla. El anillo mide 32768 (potencia de 2): la vuelta con una
     máscara en vez del resto; los mismos valores. */
  procesar(f0, n) {
    const b = this.bus[0], nc = b.nc || 1, a = this.anillo, M = a.length, K = M - 1;
    this.sal[0] = this.propia;
    if (b.mudo) { this.ponerSalida(0, nc, n); let w = this.w; if (w + n <= M) { a.fill(0, w, w + n); w = (w + n) & K; } else for (let i = 0; i < n; i++) { a[w] = 0; w = (w + 1) & K; } this.w = w; this.callada(); return; }   // (6c) también sin nada conectado
    this.sal[0] = b.c; this.nsal[0] = nc;
    let w = this.w;
    if (nc === 1) { const x = b.c[0]; for (let i = 0; i < n; i++) { a[w] = 0 + x[i]; w = (w + 1) & K; } }
    else if (nc === 2) { const x = b.c[0], y = b.c[1]; for (let i = 0; i < n; i++) { a[w] = (0 + x[i] + y[i]) / 2; w = (w + 1) & K; } }
    else for (let i = 0; i < n; i++) {
      let v = 0; for (let c = 0; c < nc; c++) v += b.c[c][i];
      a[w] = v / nc; w = (w + 1) & K;
    }
    this.w = w;
  }
  foto() {
    const N = Math.min(this.fftSize, this.anillo.length), r = new Float32Array(N), M = this.anillo.length;
    for (let i = 0; i < N; i++) r[i] = this.anillo[(this.w - N + i + M) % M];
    return r;
  }
}

/* ------------------------------------------------------------------ FFT --- */
/* Compleja, de raíz 2, en el sitio, con las tablas de cada tamaño guardadas. */
const FFT_T = new Map();
function fftTablas(N) {
  let t = FFT_T.get(N);
  if (t) return t;
  const rev = new Uint32Array(N), co = new Float64Array(N / 2), si = new Float64Array(N / 2);
  for (let i = 0, j = 0; i < N; i++) { rev[i] = j; let b = N >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b; }
  for (let k = 0; k < N / 2; k++) { co[k] = Math.cos(2 * PI * k / N); si[k] = -Math.sin(2 * PI * k / N); }
  t = { rev, co, si }; FFT_T.set(N, t); return t;
}
function fft(re, im, inversa) {
  const N = re.length, { rev, co, si } = fftTablas(N);
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  const sg = inversa ? -1 : 1;
  for (let L = 2; L <= N; L <<= 1) {
    const h = L >> 1, paso = N / L;
    for (let i = 0; i < N; i += L) for (let k = 0; k < h; k++) {
      const wr = co[k * paso], wi = sg * si[k * paso], p = i + k, q = p + h;
      const tr = re[q] * wr - im[q] * wi, ti = re[q] * wi + im[q] * wr;
      re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
    }
  }
  if (inversa) { const k = 1 / N; for (let i = 0; i < N; i++) { re[i] *= k; im[i] *= k; } }
}

/* (Rendimiento B4, 9-dic-2026, `claude/plan-rendimiento.md`) LA FFT Y LOS
   PRODUCTOS EN WEBASSEMBLY: `fft` y el producto acumulado de `cma`, en Rust
   compilado a WebAssembly con SIMD (`_fuentes/conv-wasm`), con las mismas
   cuentas en el mismo orden: IGUAL BIT A BIT, de 3 a 5 veces más rápido.
   Cada `Particiones` tiene su instancia, con todos sus búferes dentro (los
   de siempre son vistas de su memoria, que no crece después de construir).
   Sin WebAssembly, si falla o con DAWNING_CONV_JS=1, el JavaScript. */
const CONV_WASM_B64 = 'AGFzbQEAAAABPgpgA39/fwF/YAJ/fwF/YAJ/fwBgB39/f39/f38AYAN/f38AYAAAYAF/AX9gAX8AYAR/f39/AX9gBH9/f38AAzEwAQMDBAUGBgIHAgIFAgQBAQcIAQgCBQkFAgICBwcHBwECAgQJBwIAAQACAQICAgICBAUBcAEUFAUDAQARBgkBfwFBgIDAAAsHIQQGbWVtb3J5AgADY21hAAEDZmZ0AAIIcmVzZXJ2YXIABQkZAQBBAQsTEg8OACQmJygqKywtHR8gIRgZJQqVhwEwIgAgASgCAEGAgMCAAEELIAEoAgQoAgwRgICAgACAgICAAAuaBAIIfwR7AkAgBkUNAEEAIQcCQCAGQQ5JDQAgACABIAZBA3QiCGoiCUkgASAAIAhqIgpJcQ0AIAAgAiAIaiILSSACIApJcQ0AIAAgBCAIaiIMSSAEIApJcQ0AIAAgAyAIaiINSSADIApJcQ0AIAAgBSAIaiIISSAFIApJcQ0AIAEgC0kgAiAJSXENACABIAxJIAQgCUlxDQAgASANSSADIAlJcQ0AIAEgCEkgBSAJSXENACACIQkgBCELIAMhDCAFIQ0gACEIIAEhCiAGQX5xIgchDgNAIAggCP0AAwAgCf0AAwAiDyAL/QADACIQ/fIBIAz9AAMAIhEgDf0AAwAiEv3yAf3xAf3wAf0LAwAgCiAK/QADACAPIBL98gEgESAQ/fIB/fAB/fAB/QsDACAJQRBqIQkgC0EQaiELIAxBEGohDCANQRBqIQ0gCEEQaiEIIApBEGohCiAOQX5qIg4NAAsgBiAHRg0BCyAGIAdrIQ4gAiAHQQN0Ig1qIQggBCANaiEKIAMgDWohCSAFIA1qIQsgACANaiEMIAEgDWohDQNAIAwgDCsDACAIKwMAIAorAwCiIAkrAwAgCysDAKKhoDkDACANIA0rAwAgCCsDACALKwMAoiAJKwMAIAorAwCioKA5AwAgCEEIaiEIIApBCGohCiAJQQhqIQkgC0EIaiELIAxBCGohDCANQQhqIQ0gDkF/aiIODQALCwuKCgcFfwF+C38DfAF/AnwBewJAIAJFDQAgAkEBdiEHQQAhCEEAIQkDQAJAIAMoAgAiCiAJTQ0AAkAgCiACTw0AIAAgCGoiCykDACEMIAsgACAKQQN0IgpqIg0pAwA3AwAgDSAMNwMAIAEgCGoiCykDACEMIAsgASAKaiIKKQMANwMAIAogDDcDAAwBCyAKIAJB8ILAgAAQg4CAgAAACyADQQRqIQMgCEEIaiEIIAIgCUEBaiIJRw0ACwJAAkACQAJAAkACQAJAAkACQAJAAkAgAkEBRg0AIAZFDQJBAiEOA0AgDkUNByAOQQN0IQ8gASAOQQF2IhBBA3QiA2ohESAAIANqIRIgAiAOaHYiE0EDdCEUQQAhFUEAIRYDQEEAIQpBACEIIBUhCSAWIQNBACEXA0AgCCAHTw0KIBAgA2ogAk8NBCADIAJPDQ0gEiAJaiINIAAgCWoiCysDACANKwMAIhggBCAKaisDACIZoiAFIApqKwMAIhogESAJaiIbKwMAIhyioCIdoTkDACAbIAEgCWoiDSsDACAcIBmiIBogGKKhIhihOQMAIAsgHSALKwMAoDkDACANIBggDSsDAKA5AwAgCiAUaiEKIAggE2ohCCAJQQhqIQkgA0EBaiEDIBAgF0EBaiIXRw0ACyAVIA9qIRUgFiAOaiIWIAJJDQALIA5BAXQiDiACTQ0ADAQLCyAGRQ0KRAAAAAAAAPA/IAK4oyEYQQAhCkEBIQMMAwsgDkEBdiADaiEDDAcLQQIhDgNAIA5FDQQgDkEDdCEPIAEgDkEBdiIQQQN0IgNqIREgACADaiESIAIgDmh2IhNBA3QhFEEAIRVBACEWA0BBACEKQQAhCCAVIQkgFiEDQQAhFwNAIAggB08NByAQIANqIAJPDQggAyACTw0KIBIgCWoiDSAAIAlqIgsrAwAgDSsDACIYIAQgCmorAwAiGaIgESAJaiIbKwMAIhogBSAKaisDACIcoqEiHaE5AwAgGyABIAlqIg0rAwAgGCAcoiAaIBmioCIYoTkDACALIB0gCysDAKA5AwAgDSAYIA0rAwCgOQMAIAogFGohCiAIIBNqIQggCUEIaiEJIANBAWohAyAQIBdBAWoiF0cNAAsgFSAPaiEVIBYgDmoiFiACSQ0ACyAOQQF0Ig4gAk0NAAsLIAZFDQdEAAAAAAAA8D8gArijIRhBACEKAkAgAkEGSQ0AAkAgACABIAJBA3QiA2pPDQAgASAAIANqSQ0BCyAY/RQhHiAAIQMgASEJIAJBfnEiCiEIA0AgAyAeIAP9AAMA/fIB/QsDACAJIB4gCf0AAwD98gH9CwMAIANBEGohAyAJQRBqIQkgCEF+aiIIDQALIAIgCkYNCAsgCkEBciEDIAJBAXFFDQELIAAgCkEDdCIJaiIIIBggCCsDAKI5AwAgASAJaiIJIBggCSsDAKI5AwAgCkEBciEKCyACIANGDQUgAiAKayEIIAAgCkEDdCIJaiEDIAEgCWohCQNAIAMgGCADKwMAojkDACAJIBggCSsDAKI5AwAgA0EIaiIKIBggCisDAKI5AwAgCUEIaiIKIBggCisDAKI5AwAgA0EQaiEDIAlBEGohCSAIQX5qIggNAAwGCwsQhICAgAAACyAIIAdBwILAgAAQg4CAgAAACyAOQQF2IANqIQMLIAMgAkHQgsCAABCDgICAAAALIAMgAkHggsCAABCDgICAAAALC18CAX8BfiOAgICAAEEgayIDJICAgIAAIAMgATYCDCADIAA2AgggA0GBgICAAK1CIIYiBCADQQhqrYQ3AxggAyAEIANBDGqthDcDEEGLgMCAACADQRBqIAIQjYCAgAAACxcAQbiFwIAAQTNBsILAgAAQjYCAgAAAC8QDAQl/I4CAgIAAQRBrIgEkgICAgAACQAJAAkACQCAAQfH///8HTw0AQQAhAkEQIABBCCAAQQhLGyIDQQtqQfj///8HcSAAQQtJGyIEQRxqEIaAgIAAIgBFDQMgAEF4aiEFAkAgAEEPcQ0AIAUhAAwDCyAAQXxqIgYoAgAiB0F4cSAAQQ9qQXBxQXhqIgBBAEEQIAAgBWtBEEsbaiIAIAVrIghrIQkgB0EDcUUNASAAIAkgACgCBEEBcXJBAnI2AgQgACAJaiIJIAkoAgRBAXI2AgQgBiAIIAYoAgBBAXFyQQJyNgIAIAUgCGoiCSAJKAIEQQFyNgIEIAUgCBCHgICAAAwCCyABQQ9qEIiAgIAAAAsgBSgCACEFIAAgCTYCBCAAIAUgCGo2AgALAkAgACgCBCIFQQNxRQ0AIAVBeHEiCCAEQRBqTQ0AIAAgBCAFQQFxckECcjYCBCAAIARqIgUgCCAEayIEQQNyNgIEIAAgCGoiCCAIKAIEQQFyNgIEIAUgBBCHgICAAAsgAEEIaiIFRQ0AAkAgAEEEai0AAEEDcUUNACADRQ0AIAVBACAD/AsACyAFIQILIAFBEGokgICAgAAgAgudKgEIfwJAAkACQCAAQfQBSw0AAkACQAJAAkBBACgC9IvAgAAiAUEQIABBC2pB+ANxIABBC0kbIgJBA3YiA3YiAEEDcQ0AIAJBACgC/IvAgABNDQUgAA0BQQAoAviLwIAAIgBFDQUgAGhBAnRB3IjAgABqKAIAIgQoAgRBeHEgAmshAyAEIQEDQAJAIAQoAhAiAA0AIAQoAhQiAA0AIAEoAhghBQJAAkACQCABKAIMIgAgAUcNACABQRRBECABKAIUIgAbaigCACIEDQFBACEADAILIAEoAggiBCAANgIMIAAgBDYCCAwBCyABQRRqIAFBEGogABshBgNAIAYhByAEIgBBFGogAEEQaiAAKAIUIgQbIQYgAEEUQRAgBBtqKAIAIgQNAAsgB0EANgIACyAFRQ0FAkACQCABIAEoAhxBAnRB3IjAgABqIgQoAgBGDQACQCAFKAIQIAFGDQAgBSAANgIUIAANAgwICyAFIAA2AhAgAA0BDAcLIAQgADYCACAARQ0FCyAAIAU2AhgCQCABKAIQIgRFDQAgACAENgIQIAQgADYCGAsgASgCFCIERQ0FIAAgBDYCFCAEIAA2AhgMBQsgACgCBEF4cSACayIEIAMgBCADSSIEGyEDIAAgASAEGyEBIAAhBAwACwsCQAJAIABBf3NBAXEgA2oiBkEDdCIAQeyJwIAAaiICIABB9InAgABqKAIAIgMoAggiBEYNACAEIAI2AgwgAiAENgIIDAELQQAgAUF+IAZ3cTYC9IvAgAALIAMgAEEDcjYCBCADIABqIgAgACgCBEEBcjYCBCADQQhqDwsCQAJAIAAgA3RBAiADdCIAQQAgAGtycWgiB0EDdCIDQeyJwIAAaiIEIANB9InAgABqKAIAIgAoAggiBkYNACAGIAQ2AgwgBCAGNgIIDAELQQAgAUF+IAd3cTYC9IvAgAALIAAgAkEDcjYCBCAAIAJqIgEgAyACayICQQFyNgIEIAAgA2ogAjYCAAJAQQAoAvyLwIAAIgRFDQBBACgChIzAgAAhAwJAAkBBACgC9IvAgAAiBkEBIARBA3Z0IgdxDQBBACAGIAdyNgL0i8CAACAEQXhxQeyJwIAAaiIEIQYMAQsgBEF4cSIEQeyJwIAAaiEGIARB9InAgABqKAIAIQQLIAYgAzYCCCAEIAM2AgwgAyAGNgIMIAMgBDYCCAtBACABNgKEjMCAAEEAIAI2AvyLwIAAIABBCGoPC0EAQQAoAviLwIAAQX4gASgCHHdxNgL4i8CAAAsCQAJAAkAgA0EQSQ0AIAEgAkEDcjYCBCABIAJqIgQgA0EBcjYCBCAEIANqIAM2AgBBACgC/IvAgAAiBkUNAUEAKAKEjMCAACEAAkACQEEAKAL0i8CAACIHQQEgBkEDdnQiBXENAEEAIAcgBXI2AvSLwIAAIAZBeHFB7InAgABqIgYhBwwBCyAGQXhxIgZB7InAgABqIQcgBkH0icCAAGooAgAhBgsgByAANgIIIAYgADYCDCAAIAc2AgwgACAGNgIIDAELIAEgAyACaiIAQQNyNgIEIAEgAGoiACAAKAIEQQFyNgIEDAELQQAgBDYChIzAgABBACADNgL8i8CAAAsgAUEIaiIARQ0BDAILIABBC2oiA0F4cSECQQAoAviLwIAAIghFDQBBHyEFAkAgAEH1//8HTw0AIAJBJiADQQh2ZyIAa3ZBAXEgAEEBdGtBPmohBQtBACACayEDAkACQAJAAkAgBUECdEHciMCAAGooAgAiAQ0AQQAhBEEAIQAMAQtBACEEIAJBAEEZIAVBAXZrIAVBH0YbdCEGQQAhAANAAkAgASIBKAIEQXhxIgcgAkkNACAHIAJrIgcgA08NACABIQQgByEDIAcNAEEAIQMgASEAIAEhBAwDCyABKAIUIgcgACAHIAEgBkEddkEEcWooAhAiAUcbIAAgBxshACAGQQF0IQYgAQ0ACwsCQCAAIARyDQBBACEEQQIgBXQiAEEAIABrciAIcSIARQ0DIABoQQJ0QdyIwIAAaigCACEACyAARQ0BCwNAIAAoAgRBeHEiASACayIGIAMgBiADSSIHGyEFIAEgAkkhBiAAIAQgBxshBwJAIAAoAhAiAQ0AIAAoAhQhAQsgAyAFIAYbIQMgBCAHIAYbIQQgASEAIAENAAsLIARFDQACQEEAKAL8i8CAACIAIAJJDQAgAyAAIAJrTw0BCyAEKAIYIQUCQAJAAkAgBCgCDCIAIARHDQAgBEEUQRAgBCgCFCIAG2ooAgAiAQ0BQQAhAAwCCyAEKAIIIgEgADYCDCAAIAE2AggMAQsgBEEUaiAEQRBqIAAbIQYDQCAGIQcgASIAQRRqIABBEGogACgCFCIBGyEGIABBFEEQIAEbaigCACIBDQALIAdBADYCAAsCQCAFRQ0AAkACQAJAIAQgBCgCHEECdEHciMCAAGoiASgCAEYNAAJAIAUoAhAgBEYNACAFIAA2AhQgAA0CDAQLIAUgADYCECAADQEMAwsgASAANgIAIABFDQELIAAgBTYCGAJAIAQoAhAiAUUNACAAIAE2AhAgASAANgIYCyAEKAIUIgFFDQEgACABNgIUIAEgADYCGAwBC0EAQQAoAviLwIAAQX4gBCgCHHdxNgL4i8CAAAsCQAJAAkACQCADQRBJDQAgBCACQQNyNgIEIAQgAmoiASADQQFyNgIEIAEgA2ogAzYCAAJAIANBgAJJDQBBHyEAIANBgICACEkNAgwDCwJAAkBBACgC9IvAgAAiAEEBIANBA3Z0IgZxDQBBACAAIAZyNgL0i8CAACADQfgBcUHsicCAAGoiACEDDAELIANB+AFxIgBB7InAgABqIQMgAEH0icCAAGooAgAhAAsgAyABNgIIIAAgATYCDCABIAM2AgwgASAANgIIDAMLIAQgAyACaiIAQQNyNgIEIAQgAGoiACAAKAIEQQFyNgIEDAILIANBJiADQQh2ZyIAa3ZBAXEgAEEBdHJBPnMhAAsgAUIANwIQIAEgADYCHCAAQQJ0QdyIwIAAaiEGAkBBACgC+IvAgABBASAAdCIHcQ0AIAYgATYCACABIAY2AhggASABNgIMIAEgATYCCEEAQQAoAviLwIAAIAdyNgL4i8CAAAwBCwJAAkACQCAGKAIAIgcoAgRBeHEgA0cNACAHIQAMAQsgA0EAQRkgAEEBdmsgAEEfRht0IQYDQCAHIAZBHXZBBHFqIgUoAhAiAEUNAiAGQQF0IQYgACEHIAAoAgRBeHEgA0cNAAsLIAAoAggiAyABNgIMIAAgATYCCCABQQA2AhggASAANgIMIAEgAzYCCAwBCyAFQRBqIAE2AgAgASAHNgIYIAEgATYCDCABIAE2AggLIARBCGoiAA0BCwJAAkACQAJAAkACQEEAKAL8i8CAACIAIAJPDQACQEEAKAKAjMCAACIAIAJLDQBBACEAQQAtAMiIwIAAIQRBAEEBOgDIiMCAAEGwjMCAACEBIAJBr4AEaiIGQYCAfHEhAwJAAkBBgIDEgABBsIzAgABNDQAgA0GAgMSAAEGwjMCAAGtLDQAgBEH/AXENAEGAgMSAAEGwjMCAAGshBwwBCyAGQRB2QAAiBEF/Rg0IQQAhACAEQRB0IgFFDQggA0FwaiADIAFBACADa0YbIQcLQQBBACgCjIzAgAAgB2oiADYCjIzAgABBACAAQQAoApCMwIAAIgMgACADSxs2ApCMwIAAAkACQAJAQQAoAoiMwIAAIgNFDQBB3InAgAAhAANAIAEgACgCACIEIAAoAgQiBmpGDQIgACgCCCIADQAMAwsLAkACQEEAKAKYjMCAACIARQ0AIAEgAE8NAQtBACABNgKYjMCAAAtBAEH/HzYCnIzAgABBACAHNgLgicCAAEEAIAE2AtyJwIAAQQBB7InAgAA2AviJwIAAQQBB9InAgAA2AoCKwIAAQQBB7InAgAA2AvSJwIAAQQBB/InAgAA2AoiKwIAAQQBB9InAgAA2AvyJwIAAQQBBhIrAgAA2ApCKwIAAQQBB/InAgAA2AoSKwIAAQQBBjIrAgAA2ApiKwIAAQQBBhIrAgAA2AoyKwIAAQQBBlIrAgAA2AqCKwIAAQQBBjIrAgAA2ApSKwIAAQQBBnIrAgAA2AqiKwIAAQQBBlIrAgAA2ApyKwIAAQQBBpIrAgAA2ArCKwIAAQQBBnIrAgAA2AqSKwIAAQQBBADYC6InAgABBAEGsisCAADYCuIrAgABBAEGkisCAADYCrIrAgABBAEGsisCAADYCtIrAgABBAEG0isCAADYCwIrAgABBAEG0isCAADYCvIrAgABBAEG8isCAADYCyIrAgABBAEG8isCAADYCxIrAgABBAEHEisCAADYC0IrAgABBAEHEisCAADYCzIrAgABBAEHMisCAADYC2IrAgABBAEHMisCAADYC1IrAgABBAEHUisCAADYC4IrAgABBAEHUisCAADYC3IrAgABBAEHcisCAADYC6IrAgABBAEHcisCAADYC5IrAgABBAEHkisCAADYC8IrAgABBAEHkisCAADYC7IrAgABBAEHsisCAADYC+IrAgABBAEH0isCAADYCgIvAgABBAEHsisCAADYC9IrAgABBAEH8isCAADYCiIvAgABBAEH0isCAADYC/IrAgABBAEGEi8CAADYCkIvAgABBAEH8isCAADYChIvAgABBAEGMi8CAADYCmIvAgABBAEGEi8CAADYCjIvAgABBAEGUi8CAADYCoIvAgABBAEGMi8CAADYClIvAgABBAEGci8CAADYCqIvAgABBAEGUi8CAADYCnIvAgABBAEGki8CAADYCsIvAgABBAEGci8CAADYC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RQ0BIAAoAgAiAyABaiEBAkAgACADayIAQQAoAoSMwIAARw0AIAIoAgRBA3FBA0cNAUEAIAE2AvyLwIAAIAIgAigCBEF+cTYCBCAAIAFBAXI2AgQgAiABNgIADwsgACADEKmAgIAACwJAAkACQCACKAIEIgNBAnENACACQQAoAoiMwIAARg0CIAJBACgChIzAgABGDQQgAiADQXhxIgMQqYCAgAAgACADIAFqIgFBAXI2AgQgACABaiABNgIAIABBACgChIzAgABHDQFBACABNgL8i8CAAA8LIAIgA0F+cTYCBCAAIAFBAXI2AgQgACABaiABNgIACwJAIAFBgAJJDQBBHyECIAFBgICACEkNBAwFCwJAAkBBACgC9IvAgAAiAkEBIAFBA3Z0IgNxDQBBACACIANyNgL0i8CAACABQfgBcUHsicCAAGoiASECDAELIAFB+AFxIgFB7InAgABqIQIgAUH0icCAAGooAgAhAQsgAiAANgIIIAEgADYCDCAAIAI2AgwgACABNgIIDwtBACAANgKIjMCAAEEAQQAoAoCMwIAAIAFqIgE2AoCMwIAAIAAgAUEBcjYCBCAAQQAoAoSMwIAARw0AQQBBADYC/IvAgABBAEEANgKEjMCAAAsPC0EAIAA2AoSMwIAAQQBBACgC/IvAgAAgAWoiATYC/IvAgAAgACABQQFyNgIEIAAgAWogATYCAA8LIAFBJiABQQh2ZyICa3ZBAXEgAkEBdHJBPnMhAgsgAEIANwIQIAAgAjYCHCACQQJ0QdyIwIAAaiEDAkBBACgC+IvAgABBASACdCIEcQ0AIAMgADYCACAAIAM2AhggACAANgIMIAAgADYCCEEAQQAoAviLwIAAIARyNgL4i8CAAA8LAkACQAJAIAMoAgAiBCgCBEF4cSABRw0AIAQhAgwBCyABQQBBGSACQQF2ayACQR9GG3QhAwNAIAQgA0EddkEEcWoiBSgCECICRQ0CIANBAXQhAyACIQQgAigCBEF4cSABRw0ACwsgAigCCCIBIAA2AgwgAiAANgIIIABBADYCGCAAIAI2AgwgACABNgIIDwsgBUEQaiAANgIAIAAgBDYCGCAAIAA2AgwgACAANgIIC3oBAX8jgICAgABBIGsiASSAgICAACABQSs2AgQgAUGQg8CAADYCACABQYCDwIAANgIMIAEgADYCCCAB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QQNxDgQCAAECAgsgByEJDAELIAdB/v8DcUEBdiEJCyAEQf///wBxIQggASgCBCEKIAEoAgAhBQJAAkADQCAAQf//A3EgCUH//wNxTw0BQQEhBiAAQQFqIQAgBSAIIAooAhARgYCAgACAgICAAEUNAAwCCwtBASEGIAUgAyACIAooAgwRgICAgACAgICAAA0AIAcgCWtB//8DcSECQQAhAANAAkAgAEH//wNxIAJJDQBBAA8LQQEhBiAAQQFqIQAgBSAIIAooAhARgYCAgACAgICAAEUNAAsLIAYLHAAgACgCACABIAAoAgQoAgwRgYCAgACAgICAAAs4AgF/AX4jgICAgABBEGsiASSAgICAACAAKQIAIQIgASAANgIMIAEgAjcCBCABQQRqEJuAgIAAAAv0BAEIfyOAgICAAEEQayIEJICAgIAAAkACQAJAIANBAXENACACLQAAIgUNAUEAIQUMAgsgACACIANBAXYgASgCDBGAgICAAICAgIAAIQUMAQsgASgCDCEGQQAhBwNAIAJBAWohCAJAAkACQAJAAkAgBcBBf0oNACAFQf8BcSIJQYABRg0BIAlBwAFHDQMgBCABNgIEIAQgADYCACAEQqCAgIAGNwIIIAMgB0EDdGoiBSgCACAEIAUoAgQRgYCAgACAgICAAEUNAkEBIQUMBgsCQCAAIAggBUH/AXEiBSAGEYCAgIAAgICAgAANACAIIAVqIQIMBAtBASEFDAULAkAgACACQQNqIgUgAi8AASICIAYRgICAgACAgICAAA0AIAUgAmohAgwDC0EBIQUMBAsgB0EBaiEHIAghAgwBC0GggICABiEKAkAgBUEBcUUNACACQQVqIQggAigAASEKC0EAIQkCQAJAIAVBAnENAEEAIQsgCCECDAELIAhBAmohAiAILwAAIQsLAkACQCAFQQRxDQAgAiEIDAELIAJBAmohCCACLwAAIQkLAkACQCAFQQhxDQAgCCECDAELIAhBAmohAiAILwAAIQcLAkAgBUEQcUUNACADIAtB//8DcUEDdGovAQQhCwsCQCAFQSBxRQ0AIAMgCUH//wNxQQN0ai8BBCEJCyAEIAk7AQ4gBCALOwEMIAQgCjYCCCAEIAE2AgQgBCAANgIAAkAgAyAHQQN0aiIFKAIAIAQgBSgCBBGBgICAAICAgIAARQ0AQQEhBQwDCyAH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QRBqIAE2AgAgASAENgIYIAEgATYCDCABIAE2AggLQQBBACgCnIzAgABBf2oiATYCnIzAgAAgAQ0AAkACQEEAKALkicCAACIADQBB/x8hAQwBC0EAIQEDQCABQQFqIQEgACgCCCIADQALIAFB/x8gAUH/H0sbIQELQQAgATYCnIzAgAAPCwtUAAJAIAAoAgBBf0YNACABKAIAIAAoAgQgACgCCCABKAIEKAIMEYCAgIAAgICAgAAPCyABKAIAIAEoAgQgACgCDCgCACIAKAIAIAAoAgQQkYCAgAAL/QECAn8BfiOAgICAAEEgayICJICAgIAAAkAgASgCAEF/Rw0AIAEoAgwhAyACQQA2AhggAkKAgICAEDcCECACQRBqQdSFwIAAIAMoAgAiAygCACADKAIEEJGAgIAAGiACIAIoAhgiAzYCCCACIAIpAhAiBDcDACABIAM2AgggASAENwIACyABKAIIIQMgAUEANgIIIAEpAgAhBCABQoCAgIAQNwIAIAIgAzYCGCACIAQ3AxACQEEMEIaAgIAAIgENAEEEQQwQioCAgAAACyABIAIoAhg2AgggASACKQMQNwIAIABBgIjAgAA2AgQgACABNgIAIAJBIGokgICAgAALoQECAn8BfiOAgICAAEEgayICJICAgIAAAkAgASgCAEF/Rw0AIAEoAgwhAyACQQA2AhwgAkKAgICAEDcCFCACQRRqQdSFwIAAIAMoAgAiAygCACADKAIEEJGAgIAAGiACIAIoAhwiAzYCECACIAIpAhQiBDcDCCABIAM2AgggASAENwIACyAAQYCIwIAANgIEIAAgATYCACACQSBqJICAgIAAC58BAQF/I4CAgIAAQRBrIgMkgICAgAACQCACIAFqIgEgAk8NAEEAQQAQiYCAgAAACyADQQRqIAAoAgAiAiAAKAIEIAEgAkEBdCICIAEgAksbIgJBCCACQQhLGyICEKOAgIAAAkAgAygCBEEBRw0AIAMoAgggAygCDBCJgICAAAALIAMoAgghASAAIAI2AgAgACABNgIEIANBEGokgICAgAAL8AYBBX8CQAJAIANBAE4NAEEBIQFBBCECQQAhAwwBCwJAAkACQAJAAkACQAJAAkACQCABRQ0AIAJBfGoiBCgCACIFQXhxIgZBBEEIIAVBA3EiBxsgAWpJDQECQCAHRQ0AIAYgAUEnaksNAwtBECADQQtqQXhxIANBC0kbIQEgAkF4aiEIAkAgBw0AIAFBgAJJDQYgCEUNBiAGIAFNDQYgBiABa0GAgAhLDQYgAiEBDAcLIAggBmohBwJAAkAgBiABTw0AIAdBACgCiIzAgABGDQECQCAHQQAoAoSMwIAARg0AIAcoAgQiBUECcQ0IIAVBeHEiBSAGaiIGIAFJDQggByAFEKmAgIAAAkAgBiABayIHQRBJDQAgBCABIAQoAgBBAXFyQQJyNgIAIAggAWoiASAHQQNyNgIEIAggBmoiBiAGKAIEQQFyNgIEIAEgBxCHgICAAAwICyAEIAYgBCgCAEEBcXJBAnI2AgAgCCAGaiIBIAEoAgRBAXI2AgQMBwtBACgC/IvAgAAgBmoiBiABSQ0HAkACQCAGIAFrIgdBD0sNACAEIAVBAXEgBnJBAnI2AgAgCCAGaiIBIAEoAgRBAXI2AgRBACEHQQAhAQwBCyAEIAEgBUEBcXJBAnI2AgAgCCABaiIBIAdBAXI2AgQgCCAGaiIGIAc2AgAgBiAGKAIEQX5xNgIEC0EAIAE2AoSMwIAAQQAgBzYC/IvAgAAMBgsgBiABayIGQQ9NDQUgBCABIAVBAXFyQQJyNgIAIAggAWoiASAGQQNyNgIEIAcgBygCBEEBcjYCBCABIAYQh4CAgAAMBQtBACgCgIzAgAAgBmoiBiABSw0DDAULIAMQhoCAgAAiAQ0FDAYLQcSGwIAAQfSGwIAAEJSAgIAAAAtBhIfAgABBtIfAgAAQlICAgAAACyAEIAEgBUEBcXJBAnI2AgAgCCABaiIHIAYgAWsiAUEBcjYCBEEAIAE2AoCMwIAAQQAgBzYCiIzAgAALIAhFDQAgAiEBDAELIAMQhoCAgAAiAUUNAQJAIANBfEF4IAQoAgAiBkEDcRsgBkF4cWoiBiADIAZJGyIGRQ0AIAEgAiAG/AoAAAsgAhCegICAAAsgACABNgIEQQAhAQwBC0EBIQEgAEEBNgIEC0EIIQILIAAgAmogAzYCACAAIAE2AgALfgEDfwJAAkACQCAAKAIAIgFFDQAgACgCBCICQXxqKAIAIgBBeHEiA0EEQQggAEEDcSIAGyABakkNAQJAIABFDQAgAyABQSdqSw0DCyACEJ6AgIAACw8LQcSGwIAAQfSGwIAAEJSAgIAAAAtBhIfAgABBtIfAgAAQlICAgAAACxIAIABBAP0AArSGwIAA/QsCAAtaAQF/AkACQAJAIAIgACgCACAAKAIIIgNrTQ0AIAAgAyACEKKAgIAAIAAoAgghAwwBCyACRQ0BCyACRQ0AIAAoAgQgA2ogASAC/AoAAAsgACADIAJqNgIIQQALmgIBBn8gACgCCCECAkACQCABQYABTw0AQQEhAwwBCwJAIAFBgBBPDQBBAiEDDAELQQNBBCABQYCABEkbIQMLAkAgAyAAKAIAIAJrTQ0AIAAgAiADEKKAgIAACyAAKAIEIAJqIQQCQAJAIAFBgAFJDQAgAUE/cUGAf3IhBSABQQZ2IQYCQCABQYAQTw0AIAQgBToAASAEIAZBwAFyOgAADAILIAFBDHYhByAGQT9xQYB/ciEGAkAgAUH//wNLDQAgBCAFOgACIAQgBjoAASAEIAdB4AFyOgAADAILIAQgBToAAyAEIAY6AAIgBCAHQT9xQYB/cjoAASAEIAFBEnZBcHI6AAAMAQsgBCABOgAACyAAIAMgAmo2AghBAAsUACAAQdSFwIAAIAEgAhCRgICAAAuSAwEEfyAAKAIMIQICQAJAAkACQCABQYACSQ0AIAAoAhghAwJAAkACQCACIABHDQAgAEEUQRAgACgCFCICG2ooAgAiAQ0BQQAhAgwCCyAAKAIIIgEgAjYCDCACIAE2AggMAQsgAEEUaiAAQRBqIAIbIQQDQCAEIQUgASICQRRqIAJBEGogAigCFCIBGyEEIAJBFEEQIAEbaigCACIBDQALIAVBADYCAAsgA0UNAgJAAkAgACAAKAIcQQJ0QdyIwIAAaiIBKAIARg0AIAMoAhAgAEYNASADIAI2AhQgAg0DDAQLIAEgAjYCACACRQ0EDAILIAMgAjYCECACDQEMAgsCQCACIAAoAggiBEYNACAEIAI2AgwgAiAENgIIDwtBAEEAKAL0i8CAAEF+IAFBA3Z3cTYC9IvAgAAPCyACIAM2AhgCQCAAKAIQIgFFDQAgAiABNgIQIAEgAjYCGAsgACgCFCIBRQ0AIAIgATYCFCABIAI2AhgPCw8LQQBBACgC+IvAgABBfiAAKAIcd3E2AviLwIAACyQAIAEoAgAgACgCACAAKAIEIAEoAgQoAgwRgICAgACAgICAAAtMAQJ/IAEoAgQhAiABKAIAIQMCQEEIEIaAgIAAIgENAEEEQQgQioCAgAAACyABIAI2AgQgASADNgIAIABB8IfAgAA2AgQgACABNgIACxQAIABB8IfAgAA2AgQgACABNgIACwwAIAAgASkCADcDAAvDAgEEf0EfIQICQCABQYCAgAhPDQAgAUEmIAFBCHZnIgJrdkEBcSACQQF0ckE+cyECCyAAQgA3AhAgACACNgIcIAJBAnRB3IjAgABqIQMCQEEAKAL4i8CAAEEBIAJ0IgRxDQAgAyAANgIAIAAgAzYCGCAAIAA2AgwgACAANgIIQQBBACgC+IvAgAAgBHI2AviLwIAADwsCQAJAAkAgAygCACIEKAIEQXhxIAFHDQAgBCECDAELIAFBAEEZIAJBAXZrIAJBH0YbdCEDA0AgBCADQR12QQRxaiIFKAIQIgJFDQIgA0EBdCEDIAIhBCACKAIEQXhxIAFHDQALCyACKAIIIgMgADYCDCACIAA2AgggAEEANgIYIAAgAjYCDCAAIAM2AggPCyAFQRBqIAA2AgAgACAENgIYIAAgADYCDCAAIAA2AggLDQAgACABEJqAgIAAAAsL0ggBAEGAgMAAC8gITGF5b3V0RXJyb3IgaW5kZXggb3V0IG9mIGJvdW5kczogdGhlIGxlbiBpcyDAEiBidXQgdGhlIGluZGV4IGlzIMAAwAI6IMAAL3J1c3RjLzJkODE0NGI3ODgwNTk3YjZlNmQzZGZkNjNhOWE5ZWZhZTNmNTMzZDMvbGlicmFyeS9zdGQvc3JjL3N5cy9zeW5jL3J3bG9jay9ub190aHJlYWRzLnJzAC9ydXN0Yy8yZDgxNDRiNzg4MDU5N2I2ZTZkM2RmZDYzYTlhOWVmYWUzZjUzM2QzL2xpYnJhcnkvYWxsb2Mvc3JjL3Jhd192ZWMvbW9kLnJzAC9ydXN0L2RlcHMvZGxtYWxsb2MtMC4yLjEzL3NyYy9kbG1hbGxvYy5ycwBzcmMvbGliLnJzAAAAACIBEAAKAAAACQAAACQAAAAiARAACgAAAA0AAAAaAAAAIgEQAAoAAAAOAAAAGgAAACIBEAAKAAAADwAAABkAAAAiARAACgAAAAUAAAA8AAAAAAAAAAAAAAABAAAABAAAAGNhbGxlZCBgUmVzdWx0Ojp1bndyYXAoKWAgb24gYW4gYEVycmAgdmFsdWUAIgEQAAoAAAACAAAAlAAAAGNhcGFjaXR5IG92ZXJmbG93AAAApgAQAFAAAAAcAAAABQAAADAwMDEwMjAzMDQwNTA2MDcwODA5MTAxMTEyMTMxNDE1MTYxNzE4MTkyMDIxMjIyMzI0MjUyNjI3MjgyOTMwMzEzMjMzMzQzNTM2MzczODM5NDA0MTQyNDM0NDQ1NDY0NzQ4NDk1MDUxNTI1MzU0NTU1NjU3NTg1OTYwNjE2MjYzNjQ2NTY2Njc2ODY5NzA3MTcyNzM3NDc1NzY3Nzc4Nzk4MDgxODI4Mzg0ODU4Njg3ODg4OTkwOTE5MjkzOTQ5NTk2OTc5ODk5YXR0ZW1wdCB0byBkaXZpZGUgYnkgemVybwAAAAUAAAAMAAAABAAAAAYAAAAHAAAACAAAAAAAAAAIAAAABAAAAAkAAAAKAAAACwAAAAwAAAANAAAAEAAAAAQAAAAOAAAADwAAABAAAAARAAAAXPbpX9wC9rnxwXBs8mHBJEr+DDRxT/df3zjkeSX+HHRhc3NlcnRpb24gZmFpbGVkOiBwc2l6ZSA+PSBzaXplICsgbWluX292ZXJoZWFkAAD3ABAAKgAAALEEAAAJAAAAYXNzZXJ0aW9uIGZhaWxlZDogcHNpemUgPD0gc2l6ZSArIG1heF9vdmVyaGVhZAAA9wAQACoAAAC3BAAADQAAAHJ3bG9jayBvdmVyZmxvd2VkIHJlYWQgbG9ja3NIABAAXQAAABUAAAAsAAAAAAAAAAgAAAAEAAAAEgAAAAUAAAAMAAAABAAAABMAAAByd2xvY2sgaGFzIG5vdCBiZWVuIGxvY2tlZCBmb3IgcmVhZGluZwAASAAQAF0AAAA+AAAACQAAAADUHgRuYW1lAAoJY29udi53YXNtAaAeMABTX1JOdlhzZF9OdE50Q3NhTGxBeEdBcHh4VF80Y29yZTVhbGxvYzZsYXlvdXROdEI1XzExTGF5b3V0RXJyb3JOdE50QjlfM2ZtdDVEZWJ1ZzNmbXQBA2NtYQIDZmZ0AzdfUk52TnRDc2FMbEF4R0FweHhUXzRjb3JlOXBhbmlja2luZzE4cGFuaWNfYm91bmRzX2NoZWNrBEtfUk52TnROdENzYUxsQXhHQXB4eFRfNGNvcmU5cGFuaWNraW5nMTFwYW5pY19jb25zdDIzcGFuaWNfY29uc3RfZGl2X2J5X3plcm8FCHJlc2VydmFyBmVfUk52TXMwX050Q3M0eGs5UGIybVpycl84ZGxtYWxsb2M4ZGxtYWxsb2NJTnRCNV84RGxtYWxsb2NOdE50QjdfM3N5czZTeXN0ZW1FNm1hbGxvY0NzN1hXWVV4QXV1Vm9fM3N0ZAdtX1JOdk1zMF9OdENzNHhrOVBiMm1acnJfOGRsbWFsbG9jOGRsbWFsbG9jSU50QjVfOERsbWFsbG9jTnROdEI3XzNzeXM2U3lzdGVtRTEzZGlzcG9zZV9jaHVua0NzN1hXWVV4QXV1Vm9fM3N0ZAgvX1JOdk50Q3NhTGxBeEdBcHh4VF80Y29yZTZyZXN1bHQxM3Vud3JhcF9mYWlsZWQJMF9STnZOdENzNjU3VlpRMzJnbnBfNWFsbG9jN3Jhd192ZWMxMmhhbmRsZV9lcnJvcgo0X1JOdk50Q3M2NTdWWlEzMmducF81YWxsb2M1YWxsb2MxOGhhbmRsZV9hbGxvY19lcnJvcgs1X1JOdk50Q3M2NTdWWlEzMmducF81YWxsb2M3cmF3X3ZlYzE3Y2FwYWNpdHlfb3ZlcmZsb3cMOF9STnZDczloSjAzczVEaXFQXzdfX19ydXN0YzI2X19fcnVzdF9hbGxvY19lcnJvcl9oYW5kbGVyDS1fUk52TnRDc2FMbEF4R0FweHhUXzRjb3JlOXBhbmlja2luZzlwYW5pY19mbXQOOF9STnZYczFpX050Q3NhTGxBeEdBcHh4VF80Y29yZTNmbXRSZU50QjZfN0Rpc3BsYXkzZm10QjhfDzxfUk52WHMxZ19OdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10UkROdEI2XzVEZWJ1Z0VMX0J4XzNmbXRCOF8QLl9STnZDczloSjAzczVEaXFQXzdfX19ydXN0YzE3cnVzdF9iZWdpbl91bndpbmQRI19STnZOdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10NXdyaXRlEj9fUk52WHNpX050TnROdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10M251bTNpbXBqTnRCOV83RGlzcGxheTNmbXQTTl9STnZOdk1zYV9OdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10TnRCN185Rm9ybWF0dGVyMTJwYWRfaW50ZWdyYWwxMndyaXRlX3ByZWZpeBQpX1JOdk50Q3NhTGxBeEdBcHh4VF80Y29yZTlwYW5pY2tpbmc1cGFuaWMVL19STnZOdENzYUxsQXhHQXB4eFRfNGNvcmU2b3B0aW9uMTNleHBlY3RfZmFpbGVkFjNfUk52TnRDczdYV1lVeEF1dVZvXzNzdGQ5cGFuaWNraW5nMTVwYW5pY193aXRoX2hvb2sXJ19STnZDczloSjAzczVEaXFQXzdfX19ydXN0YzEwcnVzdF9wYW5pYxh1X1JOdllJTnROdk50Q3M3WFdZVXhBdXVWb18zc3RkOXBhbmlja2luZzExYmVnaW5fcGFuaWM3UGF5bG9hZFJlRU50TnRDc2FMbEF4R0FweHhUXzRjb3JlNXBhbmljMTJQYW5pY1BheWxvYWQ2YXNfc3RyQjlfGUNfUk52WE50Q3NhTGxBeEdBcHh4VF80Y29yZTNhbnlSZU50QjJfM0FueTd0eXBlX2lkQ3M3WFdZVXhBdXVWb18zc3RkGmRfUklOdk50TnRDczdYV1lVeEF1dVZvXzNzdGQzc3lzOWJhY2t0cmFjZTI2X19fcnVzdF9lbmRfc2hvcnRfYmFja3RyYWNlTkNOdk50QjZfNWFsbG9jOHJ1c3Rfb29tMHpFQjZfG25fUklOdk50TnRDczdYV1lVeEF1dVZvXzNzdGQzc3lzOWJhY2t0cmFjZTI2X19fcnVzdF9lbmRfc2hvcnRfYmFja3RyYWNlTkNOdk50QjZfOXBhbmlja2luZzEzcGFuaWNfaGFuZGxlcjB6RUI2Xxw3X1JOQ052TnRDczdYV1lVeEF1dVZvXzNzdGQ5cGFuaWNraW5nMTNwYW5pY19oYW5kbGVyMEI1Xx1yX1JJTnZOdENzYUxsQXhHQXB4eFRfNGNvcmUzcHRyOWRyb3BfZ2x1ZU50TnZOdENzN1hXWVV4QXV1Vm9fM3N0ZDlwYW5pY2tpbmcxM3BhbmljX2hhbmRsZXIxOUZvcm1hdFN0cmluZ1BheWxvYWRFQkhfHmNfUk52TXMwX050Q3M0eGs5UGIybVpycl84ZGxtYWxsb2M4ZGxtYWxsb2NJTnRCNV84RGxtYWxsb2NOdE50QjdfM3N5czZTeXN0ZW1FNGZyZWVDczdYV1lVeEF1dVZvXzNzdGQfeF9STnZYczBfTnZOdENzN1hXWVV4QXV1Vm9fM3N0ZDlwYW5pY2tpbmcxM3BhbmljX2hhbmRsZXJOdEI1XzE5Rm9ybWF0U3RyaW5nUGF5bG9hZE50TnRDc2FMbEF4R0FweHhUXzRjb3JlM2ZtdDdEaXNwbGF5M2ZtdCCEAV9STnZYc19Odk50Q3M3WFdZVXhBdXVWb18zc3RkOXBhbmlja2luZzEzcGFuaWNfaGFuZGxlck50QjRfMTlGb3JtYXRTdHJpbmdQYXlsb2FkTnROdENzYUxsQXhHQXB4eFRfNGNvcmU1cGFuaWMxMlBhbmljUGF5bG9hZDh0YWtlX2JveCF/X1JOdlhzX052TnRDczdYV1lVeEF1dVZvXzNzdGQ5cGFuaWNraW5nMTNwYW5pY19oYW5kbGVyTnRCNF8xOUZvcm1hdFN0cmluZ1BheWxvYWROdE50Q3NhTGxBeEdBcHh4VF80Y29yZTVwYW5pYzEyUGFuaWNQYXlsb2FkM2dldCKEAV9SSU52TnZNczJfTnRDczY1N1ZaUTMyZ25wXzVhbGxvYzdyYXdfdmVjSU50QjhfMTFSYXdWZWNJbm5lcnBFN3Jlc2VydmUyMWRvX3Jlc2VydmVfYW5kX2hhbmRsZU50TnRCYV81YWxsb2M2R2xvYmFsRUNzN1hXWVV4QXV1Vm9fM3N0ZCNXX1JOdk1zNF9OdENzNjU3VlpRMzJnbnBfNWFsbG9jN3Jhd192ZWNOdEI1XzExUmF3VmVjSW5uZXIxMWZpbmlzaF9ncm93Q3M3WFdZVXhBdXVWb18zc3RkJGFfUklOdk50Q3NhTGxBeEdBcHh4VF80Y29yZTNwdHI5ZHJvcF9nbHVlTnROdENzNjU3VlpRMzJnbnBfNWFsbG9jNnN0cmluZzZTdHJpbmdFQ3M3WFdZVXhBdXVWb18zc3RkJWdfUk52WE50Q3NhTGxBeEdBcHh4VF80Y29yZTNhbnlOdE50Q3M2NTdWWlEzMmducF81YWxsb2M2c3RyaW5nNlN0cmluZ050QjJfM0FueTd0eXBlX2lkQ3M3WFdZVXhBdXVWb18zc3RkJl9fUk52WHNaX050Q3M2NTdWWlEzMmducF81YWxsb2M2c3RyaW5nTnRCNV82U3RyaW5nTnROdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10NVdyaXRlOXdyaXRlX3N0ci43NydhX1JOdlhzWl9OdENzNjU3VlpRMzJnbnBfNWFsbG9jNnN0cmluZ050QjVfNlN0cmluZ050TnRDc2FMbEF4R0FweHhUXzRjb3JlM2ZtdDVXcml0ZTEwd3JpdGVfY2hhci43OChoX1JOdllOdE50Q3M2NTdWWlEzMmducF81YWxsb2M2c3RyaW5nNlN0cmluZ050TnRDc2FMbEF4R0FweHhUXzRjb3JlM2ZtdDVXcml0ZTl3cml0ZV9mbXRDczdYV1lVeEF1dVZvXzNzdGQpbF9STnZNczBfTnRDczR4azlQYjJtWnJyXzhkbG1hbGxvYzhkbG1hbGxvY0lOdEI1XzhEbG1hbGxvY050TnRCN18zc3lzNlN5c3RlbUUxMnVubGlua19jaHVua0NzN1hXWVV4QXV1Vm9fM3N0ZCp1X1JOdlhzMl9Odk50Q3M3WFdZVXhBdXVWb18zc3RkOXBhbmlja2luZzEzcGFuaWNfaGFuZGxlck50QjVfMTZTdGF0aWNTdHJQYXlsb2FkTnROdENzYUxsQXhHQXB4eFRfNGNvcmUzZm10N0Rpc3BsYXkzZm10K4IBX1JOdlhzMV9Odk50Q3M3WFdZVXhBdXVWb18zc3RkOXBhbmlja2luZzEzcGFuaWNfaGFuZGxlck50QjVfMTZTdGF0aWNTdHJQYXlsb2FkTnROdENzYUxsQXhHQXB4eFRfNGNvcmU1cGFuaWMxMlBhbmljUGF5bG9hZDh0YWtlX2JveCx9X1JOdlhzMV9Odk50Q3M3WFdZVXhBdXVWb18zc3RkOXBhbmlja2luZzEzcGFuaWNfaGFuZGxlck50QjVfMTZTdGF0aWNTdHJQYXlsb2FkTnROdENzYUxsQXhHQXB4eFRfNGNvcmU1cGFuaWMxMlBhbmljUGF5bG9hZDNnZXQtgAFfUk52WHMxX052TnRDczdYV1lVeEF1dVZvXzNzdGQ5cGFuaWNraW5nMTNwYW5pY19oYW5kbGVyTnRCNV8xNlN0YXRpY1N0clBheWxvYWROdE50Q3NhTGxBeEdBcHh4VF80Y29yZTVwYW5pYzEyUGFuaWNQYXlsb2FkNmFzX3N0ci5yX1JOdk1zMF9OdENzNHhrOVBiMm1acnJfOGRsbWFsbG9jOGRsbWFsbG9jSU50QjVfOERsbWFsbG9jTnROdEI3XzNzeXM2U3lzdGVtRTE4aW5zZXJ0X2xhcmdlX2NodW5rQ3M3WFdZVXhBdXVWb18zc3RkLydfUk52TnRDczdYV1lVeEF1dVZvXzNzdGQ1YWxsb2M4cnVzdF9vb20HEgEAD19fc3RhY2tfcG9pbnRlcgkKAQAHLnJvZGF0YQBNCXByb2R1Y2VycwIIbGFuZ3VhZ2UBBFJ1c3QADHByb2Nlc3NlZC1ieQEFcnVzdGMdMS45Ny4wICgyZDgxNDRiNzggMjAyNi0wNy0wNykAnQEPdGFyZ2V0X2ZlYXR1cmVzCSsLYnVsay1tZW1vcnkrD2J1bGstbWVtb3J5LW9wdCsWY2FsbC1pbmRpcmVjdC1vdmVybG9uZysKbXVsdGl2YWx1ZSsPbXV0YWJsZS1nbG9iYWxzKxNub250cmFwcGluZy1mcHRvaW50Kw9yZWZlcmVuY2UtdHlwZXMrCHNpZ24tZXh0KwdzaW1kMTI4';
let CONV_MOD;
function convModulo() {
  if (CONV_MOD !== undefined) return CONV_MOD;
  CONV_MOD = null;
  try {
    if (typeof WebAssembly === 'undefined' || (typeof process !== 'undefined' && process.env && process.env.DAWNING_CONV_JS === '1')) return null;
    const b = typeof Buffer !== 'undefined' ? Buffer.from(CONV_WASM_B64, 'base64') : Uint8Array.from(atob(CONV_WASM_B64), c => c.charCodeAt(0));
    CONV_MOD = new WebAssembly.Module(b);
  } catch (e) { CONV_MOD = null; }
  return CONV_MOD;
}
/* Una instancia con K particiones de N: punteros de todo, y después las
   vistas (reservar puede hacer crecer la memoria y soltar las de antes). */
function convInstancia(N, K) { const g = convInstanciaPasos(N, K); let r; do r = g.next(); while (!r.done); return r.value; }
/* (11-dic-2026) A pasos (ver CONV_PASOS): un `yield` tras crear la instancia
   y cada 2 particiones reservadas (la memoria crece a trozos). */
function* convInstanciaPasos(N, K) {
  const M = convModulo(); if (!M || !K) return null;
  try {
    const x = new WebAssembly.Instance(M, {}).exports, r = n => x.reservar(n);
    yield;
    const p = { Hr: [], Hi: [], Xr: [], Xi: [] };
    for (let j = 0; j < K; j++) { p.Hr.push(r(N * 8)); p.Hi.push(r(N * 8)); p.Xr.push(r(N * 8)); p.Xi.push(r(N * 8)); if ((j & 1) === 1) yield; }
    p.yr = r(N * 8); p.yi = r(N * 8); p.rev = r(N * 4); p.co = r(N * 4); p.si = r(N * 4);
    const B = x.memory.buffer, v = q => new Float64Array(B, q, N), { rev, co, si } = fftTablas(N);
    new Uint32Array(B, p.rev, N).set(rev); new Float64Array(B, p.co, N / 2).set(co); new Float64Array(B, p.si, N / 2).set(si);
    return { x, p, B, Hr: p.Hr.map(v), Hi: p.Hi.map(v), Xr: p.Xr.map(v), Xi: p.Xi.map(v), yr: v(p.yr), yi: v(p.yi) };
  } catch (e) { return null; }
}

/* Una convolución por particiones iguales de P muestras (UPOLS: FFT de 2P,
   solapar y quedarse con la segunda mitad), sin latencia: cada bloque de P
   sale en cuanto entra. Convuelve con h[ini, fin). */
class Particiones {
  /* Con `pasos`, no se prepara aquí: `this.pasos` es el generador que lo hace
     (ver CONV_PASOS); sin él, de una vez, como siempre. Las mismas cuentas. */
  constructor(h, ini, fin, P, pasos) {
    const g = this.construir(h, ini, fin, P);
    if (pasos) this.pasos = g; else { let r; do r = g.next(); while (!r.done); }
  }
  *construir(h, ini, fin, P) {
    this.P = P; const N = 2 * P; this.N = N;
    this.K = Math.max(0, Math.ceil((fin - ini) / P));
    const w = this.w = yield* convInstanciaPasos(N, this.K);
    this.Hr = w ? w.Hr : []; this.Hi = w ? w.Hi : [];
    for (let j = 0; j < this.K; j++) {
      const r = w ? w.Hr[j] : new Float64Array(N), m = w ? w.Hi[j] : new Float64Array(N);
      for (let i = 0; i < P; i++) { const k = ini + j * P + i; if (k < fin) r[i] = h[k]; }
      if (w) w.x.fft(w.p.Hr[j], w.p.Hi[j], N, w.p.rev, w.p.co, w.p.si, 0);
      else { fft(r, m, false); this.Hr.push(r); this.Hi.push(m); }
      yield;
    }
    if (w) { this.Xr = w.Xr; this.Xi = w.Xi; }
    else { this.Xr = []; this.Xi = []; for (let j = 0; j < this.K; j++) { this.Xr.push(new Float64Array(N)); this.Xi.push(new Float64Array(N)); } }
    this.cab = 0; this.ent = new Float64Array(N); this.yr = w ? w.yr : new Float64Array(N); this.yi = w ? w.yi : new Float64Array(N);
    /* (fase 6a) Las entradas guardadas que son cero (la FFT de ceros es cero):
       no se transforman, no se multiplican y, si no hay ninguna que no lo
       sea, no hay FFT inversa. Lo que sale es lo mismo, salvo el signo de
       algún cero. */
    this.z = new Uint8Array(this.K).fill(SALTA_CEROS ? 1 : 0); this.algo = false;
  }
  /* La entrada de ahora (2P: lo de antes y lo nuevo) a su sitio, transformada. */
  meter() {
    const e = this.ent, xr = this.Xr[this.cab], xi = this.Xi[this.cab];
    let cero = SALTA_CEROS; if (cero) for (let i = 0; i < e.length; i++) if (e[i] !== 0) { cero = false; break; }
    if (cero) { if (!this.z[this.cab]) { xr.fill(0); xi.fill(0); this.z[this.cab] = 1; } }
    else {
      xr.set(e); xi.fill(0);
      const w = this.w;
      if (w) w.x.fft(w.p.Xr[this.cab], w.p.Xi[this.cab], this.N, w.p.rev, w.p.co, w.p.si, 0); else fft(xr, xi, false);
      this.z[this.cab] = 0;
    }
    this.yr.fill(0); this.yi.fill(0); this.algo = false;
  }
  /* x: P muestras nuevas; suma en y[o..o+P) la salida. */
  paso(x, xo, y, yo, escala) {
    if (!this.K) return;
    const P = this.P, N = this.N, e = this.ent;
    e.copyWithin(0, P);
    for (let i = 0; i < P; i++) e[P + i] = x[xo + i];
    this.cab = (this.cab + this.K - 1) % this.K;
    this.meter();
    this.cma(0, this.K);
    this.salir(y, yo, escala);
  }
  /* Por trozos (la cola repartida en varios bloques): entrar, cma de las
     particiones [j0, j1) y salir hacen lo mismo que paso. */
  entrar(x, xo) {
    const P = this.P, e = this.ent;
    e.copyWithin(0, P);
    for (let i = 0; i < P; i++) e[P + i] = x[xo + i];
    this.cab = (this.cab + this.K - 1) % this.K;
    this.meter();
  }
  cma(j0, j1) {
    const N = this.N, yr = this.yr, yi = this.yi;
    for (let j = j0; j < j1; j++) {
      if (this.z[(this.cab + j) % this.K]) continue;
      this.algo = true;
      const w = this.w;
      if (w) { const q = (this.cab + j) % this.K; w.x.cma(w.p.yr, w.p.yi, w.p.Xr[q], w.p.Xi[q], w.p.Hr[j], w.p.Hi[j], N); continue; }
      const a = this.Xr[(this.cab + j) % this.K], b = this.Xi[(this.cab + j) % this.K], hr = this.Hr[j], hi = this.Hi[j];
      for (let k = 0; k < N; k++) { yr[k] += a[k] * hr[k] - b[k] * hi[k]; yi[k] += a[k] * hi[k] + b[k] * hr[k]; }
    }
  }
  salir(y, yo, escala) {
    if (SALTA_CEROS && !this.algo) return;
    const P = this.P, yr = this.yr, w = this.w;
    if (w) w.x.fft(w.p.yr, w.p.yi, this.N, w.p.rev, w.p.co, w.p.si, 1); else fft(yr, this.yi, true);
    for (let i = 0; i < P; i++) y[yo + i] += yr[P + i] * escala;
  }
}

/* Una respuesta, sin latencia. La cabeza, en particiones del tamaño del
   bloque; la cola, en particiones de Q = 2048 (o del bloque, si es mayor).
   Con bloques pequeños (Q/B ≥ 4) la cabeza cubre las 2Q primeras muestras y
   la cola de cada trozo de Q se calcula repartida en los Q/B bloques
   siguientes (FFT, productos y FFT inversa por partes): su salida empieza Q
   muestras después de tener el trozo, así que llega a tiempo. Chromium la
   calcula en otro hilo; aquí, de una vez, costaba un bloque entero cada
   2048 muestras (medido en el Mac, buffer 64: 1,1–1,3 ms de 1,33). */
class Convolucion {
  /* `pasos`: como en Particiones. */
  constructor(h, B, escala, pasos) {
    const g = this.construir(h, B, escala);
    if (pasos) this.pasos = g; else { let r; do r = g.next(); while (!r.done); }
  }
  *construir(h, B, escala) {
    const Q = Math.max(B, 2048), U = Q / B, rep = U >= 4, C = rep ? 2 * Q : Q;
    this.B = B; this.Q = Q; this.U = U; this.rep = rep; this.escala = escala;
    this.cabeza = new Particiones(h, 0, Math.min(h.length, C), B, true); yield* this.cabeza.pasos;
    this.cola = h.length > C ? new Particiones(h, C, h.length, Q, true) : null;
    if (this.cola) yield* this.cola.pasos;
    this.trozo = [new Float64Array(Q), new Float64Array(Q)]; this.tz = 0; this.n = 0;
    this.M = 4 * Q; this.sale = new Float64Array(this.M); this.t = 0;
    this.paso = -1; this.listo = 0;
    this.yb = new Float64Array(B);
  }
  /* El trabajo del bloque u (0 … U−1) después de cerrar un trozo. */
  trabajo(u) {
    const c = this.cola, U = this.U, K = c.K;
    if (u === 0) c.entrar(this.trozo[this.tz ^ 1], 0);
    const j0 = Math.floor(u * K / U), j1 = Math.floor((u + 1) * K / U);
    if (j1 > j0) c.cma(j0, j1);
    if (u === U - 1) {
      const s = this.sale, M = this.M, Q = this.Q, y = this.tmpQ || (this.tmpQ = new Float64Array(Q)); y.fill(0);
      c.salir(y, 0, this.escala);
      for (let i = 0, p = this.listo % M; i < Q; i++, p = (p + 1) % M) s[p] += y[i];
    }
  }
  /* x, y: Float32Array de B; y se SOBREESCRIBE. */
  procesar(x, y) {
    const B = this.B, yb = this.yb; yb.fill(0);
    this.cabeza.paso(x, 0, yb, 0, this.escala);
    if (this.cola) {
      const s = this.sale, M = this.M, Q = this.Q;
      for (let i = 0, p = this.t % M; i < B; i++, p = (p + 1) % M) { yb[i] += s[p]; s[p] = 0; }
      if (this.rep && this.paso >= 0) { this.trabajo(this.paso); this.paso = this.paso + 1 < this.U ? this.paso + 1 : -1; }
      const tr = this.trozo[this.tz];
      for (let i = 0; i < B; i++) tr[this.n + i] = x[i];
      this.n += B; this.t += B;
      if (this.n === Q) {
        this.n = 0;
        if (this.rep) { this.tz ^= 1; this.listo = this.t + Q; this.paso = 0; }
        else { const yQ = this.tmpQ || (this.tmpQ = new Float64Array(Q)); yQ.fill(0); this.cola.paso(tr, 0, yQ, 0, this.escala); for (let i = 0, p = this.t % M; i < Q; i++, p = (p + 1) % M) s[p] += yQ[i]; }
      }
    }
    for (let i = 0; i < B; i++) y[i] = yb[i];
  }
}

/* (11-dic-2026) CONV_PASOS: PONER UN IR SIN CORTAR. Preparar las particiones
   de una respuesta larga (una reverb de 2,7 s a 96 kHz: ~50 ms, entre
   reservar la memoria del módulo y las FFT) se hacía de una vez al llegar la
   orden, en el hilo del motor: todo el proyecto se cortaba un instante al
   poner una reverb sonando, al mover un efecto dentro de una Cadena que lleva
   una (se monta la Cadena entera) o al cambiar su tamaño («se corta todo el
   proyecto», Lord Labsubs). Ahora, en la app (`precalcular`, no al exportar),
   se prepara a pasos en procesar(): como mucho esta parte del periodo en cada
   bloque, y mientras tanto suena el IR de antes (o nada, si no había). Las
   mismas cuentas: lo que sale después es igual. DAWNING_CONV_PASOS=0, de una
   vez, como antes. */
const CONV_PASOS = 0.2;
/* (13-dic-2026) Lo que tarda en fundirse una cola soltada cuando llega otra (`soltar`). */
const SOLTAR_FUNDE = 1024;
/* `pw` más la suma de cuadrados de c[i0, i1), en el mismo orden (fuera del generador: dentro, el bucle va lento). */
function convPotencia(c, i0, i1, pw) { for (let i = i0; i < i1; i++) pw += c[i] * c[i]; return pw; }
/* ConvolverNode (reverb.cc de Chromium): la normalización con la calibración
   de −58 dB a 44,1 kHz, y el reparto de canales de Chromium (respuesta mono,
   estéreo o de cuatro para el estéreo verdadero). Sin latencia. */
class Convolver extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 1, Object.assign({ channelCount: 2, channelCountMode: 'clamped-max' }, o)); this.normalize = true; this.convs = null; this.nr = 0; this.tmp = null; }
  prop(k, v) {
    if (k === 'normalize') { this.normalize = !!v; return; }
    if (k !== 'buffer') { this[k] = v; return; }
    const b = v != null ? this.g.bufs.get(v) : null;
    this.pend = null;
    if (!b) { this.convs = null; this.solt = null; this.entra = 0; return; }
    const g = this.construir(b);
    if (this.g.convPasos) { this.pend = g; return; }       // CONV_PASOS: lo avanza procesar()
    let r; do r = g.next(); while (!r.done);
  }
  /* Las particiones del IR, a pasos (`yield`): la potencia, a trozos de 16k
     muestras, y cada Convolucion. Lo de antes suena hasta que está todo. */
  *construir(b) {
    const nr = b.c.length, L = b.c[0].length;
    let esc = 1;
    if (this.normalize) {
      let pw = 0; for (const c of b.c) for (let i = 0; i < L; i += 16384) { pw = convPotencia(c, i, Math.min(L, i + 16384), pw); yield; }
      pw = Math.sqrt(pw / (nr * L)); if (!isFinite(pw) || pw < 0.000125) pw = 0.000125;
      esc = 1 / pw * Math.pow(10, -58 * 0.05) * (44100 / b.sr);
      if (nr === 4) esc *= 0.5;
    }
    const n = Math.max(nr, 2), convs = [];
    for (let i = 0; i < n; i++) { const c = new Convolucion(b.c[Math.min(i, nr - 1)], this.g.B, esc, true); yield* c.pasos; convs.push(c); }
    /* (13-dic-2026) `soltarCola` (Revolution): el IR de antes no se corta, se
       queda sonando su cola con la entrada a cero (ver `soltando`). */
    if (this.soltarCola && this.convs) { this.soltar(this.convs, this.nr, this.lenIR || 0); this.entra = SOLTAR_FUNDE; }
    this.convs = convs; this.nr = nr; this.lenIR = L; this.pend = null;
  }
  /* Los que se sueltan suenan hasta acabar su cola (el IR más lo que la cola
     lleva de retraso); si llega otro mientras, los de antes se funden en
     SOLTAR_FUNDE muestras. Como mucho tres a la vez. */
  soltar(convs, nr, L) {
    const S = this.solt || (this.solt = []);
    for (const x of S) if (x.f == null) x.f = SOLTAR_FUNDE;
    S.push({ convs, nr, resta: L + 2 * Math.max(this.g.B, 2048) + this.g.B, f: null });
    while (S.length > 3) S.shift();
  }
  /* El paso de la entrada de un IR al otro: el nuevo la recibe subiendo en
     SOLTAR_FUNDE muestras y el que se acaba de soltar, bajando (`xs`). */
  soltando(s, n, ni, xs0, xs1) {
    const S = this.solt, cero = this.cero;
    if (!this.ts || this.ts[0].length !== n) this.ts = [new Float32Array(n), new Float32Array(n)];
    const ts = this.ts;
    for (let q = S.length - 1; q >= 0; q--) {
      const x = S[q];
      const ul = q === S.length - 1 && xs0;
      const k = this.una(x.convs, x.nr, ni, ul ? xs0 : cero, ul ? xs1 : cero, ts[0], ts[1]);
      for (let c = 0, nc = Math.min(s.length, this.nsal[0]); c < nc; c++) {
        const y = s[c]; if (!y) continue;
        const z = ts[Math.min(c, k - 1)];
        if (x.f == null) for (let i = 0; i < n; i++) y[i] += z[i];
        else for (let i = 0; i < n; i++) { const g = Math.max(0, x.f - i) / SOLTAR_FUNDE; y[i] += z[i] * g; }
      }
      if (x.f != null) x.f -= n;
      x.resta -= n;
      if (x.resta <= 0 || (x.f != null && x.f <= 0)) S.splice(q, 1);
    }
  }
  procesar(f0, n) {
    /* (CONV_PASOS) Un IR nuevo se prepara aquí, un poco en cada bloque. */
    if (this.pend) {
      const lim = performance.now() + CONV_PASOS * n / this.g.sr * 1000, g = this.pend;
      while (!g.next().done && performance.now() < lim);
    }
    const b = this.bus[0], ni = b.nc || 1, nr = this.nr;
    const nc = !this.convs ? 1 : Math.max(1, Math.min(2, Math.max(ni, nr === 4 ? 2 : nr)));
    const s = this.ponerSalida(0, nc, n);
    if (!this.convs) return;
    /* (6y) Un bloque grande, a trozos del bloque del motor (las particiones son de B). */
    const Bm = this.g.B;
    if (n !== Bm) {
      if (n % Bm) return;
      /* las vistas de cada trozo, una vez por búfer (sin basura en cada bloque) */
      const VC = this.vc || (this.vc = new WeakMap()), vis = a => { let l = VC.get(a); if (!l || l.length !== n / Bm) { l = []; for (let o = 0; o < n; o += Bm) l.push(a.subarray(o, o + Bm)); VC.set(a, l); } return l; };
      const ss = this.ssub || (this.ssub = [null, null]), sb = this.bsub || (this.bsub = { c: [null, null], nc: 0 });
      const bc = b.nc, v0 = bc ? vis(b.c[0]) : null, v1 = bc > 1 ? vis(b.c[1]) : null, w0 = vis(s[0]), w1 = s[1] ? vis(s[1]) : null;
      for (let q = 0; q < n / Bm; q++) { ss[0] = w0[q]; ss[1] = w1 ? w1[q] : null; sb.nc = bc; sb.c[0] = v0 ? v0[q] : null; sb.c[1] = v1 ? v1[q] : null; this.trozo(sb, ss, Bm, ni, nr); }
      return;
    }
    this.trozo(b, s, n, ni, nr);
  }
  trozo(b, s, n, ni, nr) {
    if (!this.cero || this.cero.length !== n) this.cero = new Float32Array(n);
    const cero = this.cero;
    const x0 = b.nc ? b.c[0] : cero, x1 = b.nc > 1 ? b.c[1] : x0;
    if (!this.tmp || this.tmp[0].length !== n) this.tmp = [new Float32Array(n), new Float32Array(n)];
    let a0 = x0, a1 = x1, xs0 = null, xs1 = null;
    if (this.entra > 0) {
      if (!this.xe || this.xe[0].length !== n) this.xe = [0, 1, 2, 3].map(() => new Float32Array(n));
      const e = this.xe, F = SOLTAR_FUNDE, k0 = F - this.entra;
      for (let i = 0; i < n; i++) { const g = Math.min(1, (k0 + i) / F); e[0][i] = x0[i] * g; e[1][i] = x1[i] * g; e[2][i] = x0[i] - e[0][i]; e[3][i] = x1[i] - e[1][i]; }
      a0 = e[0]; a1 = e[1]; xs0 = e[2]; xs1 = e[3]; this.entra -= n;
    }
    this.una(this.convs, nr, ni, a0, a1, s[0], s[1]);
    if (this.solt && this.solt.length) this.soltando(s, n, ni, xs0, xs1);
  }
  /* Una respuesta (sus Convolucion C, de nr canales) sobre x0/x1, a y0/y1; devuelve los canales que escribe. */
  una(C, nr, ni, x0, x1, y0, y1) {
    const n = y0.length, cero = this.cero;
    if (ni === 1 && nr === 1) { C[0].procesar(x0, y0); C[1].procesar(cero, this.tmp[0]); return 1; }
    if (nr === 4) {
      C[0].procesar(x0, y0); C[1].procesar(x0, y1);
      C[2].procesar(ni > 1 ? x1 : x0, this.tmp[0]); C[3].procesar(ni > 1 ? x1 : x0, this.tmp[1]);
      for (let i = 0; i < n; i++) { y0[i] += this.tmp[0][i]; y1[i] += this.tmp[1][i]; }
      return 2;
    }
    C[0].procesar(x0, y0); C[1].procesar(ni > 1 ? x1 : x0, y1);
    return 2;
  }
}

/* Las fuentes programadas (start/stop): ConstantSource, BufferSource, Oscillator. */
class Fuente extends Nodo {
  constructor(g, id, o) { super(g, id, 0, 1, o); this.ini = Infinity; this.fin = Infinity; this.acabado = false; }
  /* El tramo del bloque en que suena: [a, b) en muestras del bloque. */
  tramo(f0, n) {
    const sr = this.g.sr, fi = Math.max(0, Math.ceil(this.ini * sr - 1e-9) - f0), ff = this.fin === Infinity ? n : Math.ceil(this.fin * sr - 1e-9) - f0;
    return [Math.max(0, Math.min(n, fi)), Math.max(0, Math.min(n, ff))];
  }
  terminar() { if (!this.acabado) { this.acabado = true; this.g.enviar({ t: 'acabado', id: this.id }); } }
  paramsAhora(f0, n) { if (this.acabado) return false; const [a, b] = this.tramo(f0, n); return b > a; }
  puedeMorir() { return this.acabado || this.ini === Infinity; }
}
class Constante extends Fuente {
  constructor(g, id, o) { super(g, id, o); this.params.offset = new Param((o && o.offset) != null ? o.offset : 1, -3.4028234663852886e38, 3.4028234663852886e38); }
  procesar(f0, n) {
    const s = this.ponerSalida(0, 1, n)[0], [a, b] = this.tramo(f0, n), p = this.params.offset;
    for (let i = a; i < b; i++) s[i] = p.cte ? p.buf[0] : p.buf[i];
    if (this.fin !== Infinity && f0 + n >= this.fin * this.g.sr) this.terminar();
  }
}
/* BufferSource de Chromium (audio_buffer_source_handler.cc): empieza en la
   primera muestra entera tras `when` y lo que se pierde al redondear se salta
   en la lectura (interpolada); la duración cuenta muestras del búfer; el lazo
   envuelve con fmod; al final del búfer sin lazo, extrapola. */
class BufSrc extends Fuente {
  constructor(g, id, o) {
    super(g, id, o); this.buffer = null; this.loop = false; this.loopStart = 0; this.loopEnd = 0;
    this.params.playbackRate = new Param(1, -3.4028234663852886e38, 3.4028234663852886e38, 'k');
    this.params.detune = new Param(0, -3.4028234663852886e38, 3.4028234663852886e38, 'k');
    this.pos = -1; this.offset = 0; this.dur = Infinity; this.sonado = 0;
  }
  arrancar(when, offset, dur) { this.ini = when; this.offset = offset || 0; this.dur = dur == null ? Infinity : dur; this.pos = -1; }
  procesar(f0, n) {
    const buf = this.g.bufs.get(this.buffer), nc = buf ? buf.c.length : 1, s = this.ponerSalida(0, nc, n);
    if (!buf || this.acabado) return;
    const sr = this.g.sr, bsr = buf.sr, L = buf.c[0].length;
    const [a, b] = this.tramo(f0, n);
    if (b <= a) { if (this.fin !== Infinity && f0 + n >= Math.ceil(this.fin * sr - 1e-9)) this.terminar(); return; }
    let rate = this.params.playbackRate.buf[0] * Math.pow(2, this.params.detune.buf[0] / 1200) * (bsr / sr);
    if (rate > 1024) rate = 1024; if (rate < -1024) rate = -1024;
    if (this.pos < 0) {
      const exacto = this.params.playbackRate.buf[0] === 1 && this.params.detune.buf[0] === 0;
      this.pos = exacto ? Math.round(this.offset * bsr) : this.offset * bsr;
      const fs = Math.ceil(this.ini * sr - 1e-9), salto = (fs - this.ini * sr) * rate;
      if (salto > 0) this.pos += salto;
    }
    let lo = 0, hi = L;
    if (this.loop && (this.loopStart > 0 || this.loopEnd > 0) && this.loopStart >= 0 && this.loopEnd > 0 && this.loopStart < this.loopEnd) { lo = this.loopStart * bsr; hi = Math.min(L, this.loopEnd * bsr); }
    const maxS = this.dur * bsr;
    for (let i = a; i < b; i++) {
      if (this.sonado >= maxS) { this.terminar(); break; }
      let p = this.pos;
      if (this.loop) { if (p >= hi) { p = lo + ((p - hi) % (hi - lo)); this.pos = p; } }
      else if (p >= L) { this.terminar(); break; }
      const k = Math.floor(p), f = p - k;
      for (let c = 0; c < nc; c++) {
        const d = buf.c[c];
        if (f === 0) { s[c][i] = d[k]; continue; }
        let k2 = k + 1;
        if (k2 >= L || (this.loop && k2 >= hi)) {
          if (this.loop) k2 = Math.floor(lo) + (k2 - Math.ceil(hi));
          else { s[c][i] = d[k] + (d[k] - d[k - 1]) * f; continue; }
        }
        s[c][i] = (1 - f) * d[k] + f * d[k2];
      }
      this.pos += rate; this.sonado += rate;
    }
  }
}
/* OscillatorNode de Chromium (periodic_wave_handler.cc, oscillator_handler.cc):
   tablas de banda limitada por tercios de octava (400 cents), del tamaño que
   toca a cada frecuencia de muestreo, normalizadas al pico de la primera; se
   leen con interpolación lineal (3 o 5 puntos de Lagrange a frecuencias muy
   bajas) y se mezclan la tabla de arriba y la de abajo. La fase, en doble. */
const OLAS = new Map();
function olaDe(tipo, sr) {
  const clave = tipo + '@' + sr;
  let o = OLAS.get(clave); if (o) return o;
  const S = sr <= 24000 ? 2048 : sr <= 88200 ? 4096 : 16384, mitad = S / 2;
  const R = Math.floor(0.5 + 3 * Math.fround(Math.log2(S)));
  const b = new Float64Array(mitad);
  for (let n = 1; n < mitad; n++) {
    const pf = 2 / (n * PI);
    b[n] = tipo === 'sine' ? (n === 1 ? 1 : 0) : tipo === 'square' ? (n & 1 ? 2 * pf : 0)
      : tipo === 'sawtooth' ? pf * (n & 1 ? 1 : -1) : tipo === 'triangle' ? (n & 1 ? 2 * pf * pf * (((n - 1) >> 1) & 1 ? -1 : 1) : 0) : 0;
  }
  const tablas = []; let norma = 0.5;
  for (let r = 0; r < R; r++) {
    const P = Math.floor(Math.pow(2, -(r * 400) / 1200) * mitad);
    const re = new Float64Array(S), im = new Float64Array(S);
    for (let k = 1; k < mitad && k <= P; k++) { im[k] = -b[k] * mitad; im[S - k] = b[k] * mitad; }
    fft(re, im, true);              // x[n] = Σ b_k·sin(2πkn/S) (con el factor que sea: se normaliza)
    const t = new Float32Array(S);
    if (r === 0) { let m = 0; for (let i = 0; i < S; i++) m = Math.max(m, Math.abs(Math.fround(re[i]))); if (m) norma = 1 / m; }
    for (let i = 0; i < S; i++) t[i] = Math.fround(Math.fround(re[i]) * norma);
    tablas.push(t);
  }
  const baja = fr(sr / S);
  o = { S, R, tablas, baja, rs: fr(S / sr), invBaja: fr(1 / baja), inv400: fr(1 / 400) };
  OLAS.set(clave, o); return o;
}
const INTERP2 = fr(0.3), INTERP3 = fr(0.16);
/* TimeToSampleFrame con kRoundUp (audio_utilities.cc) */
function aMuestra(t, sr) { return Math.ceil(Math.round(t * sr * 1024) / 1024); }
class Osc extends Fuente {
  constructor(g, id, o) {
    super(g, id, o); this.type = (o && o.type) || 'sine';
    const ny = fr(g.sr / 2);
    this.params.frequency = new Param((o && o.frequency) != null ? o.frequency : 440, -ny, ny);
    this.params.detune = new Param((o && o.detune) || 0, -153600, 153600);
    this.vri = 0; this.sonando = false; this.pinc = null; this.detv = null;
  }
  /* WaveDataForFundamentalFrequency: [alta (menos parciales… la de arriba en
     Chromium es `higher`: la de índice menor), baja, factor]. `rec`: la versión
     NEON de cuatro, que multiplica por los inversos en vez de dividir. */
  tablas(f, w, rec) {
    f = Math.abs(f);
    const ratio = f > 0 ? (rec ? fr(f * w.invBaja) : fr(f / w.baja)) : 0.5;
    const cents = fr(fr(Math.log2(ratio)) * 1200);
    let pr = fr(1 + (rec ? fr(cents * w.inv400) : fr(cents / 400)));
    if (pr < 0) pr = 0; if (pr > w.R - 1) pr = w.R - 1;
    const i1 = Math.trunc(pr), i2 = i1 < w.R - 1 ? i1 + 1 : i1;
    return [w.tablas[i1], w.tablas[i2], fr(pr - i1)];
  }
  /* DoInterpolation */
  interp(vri, incr, M, k, alta, baja) {
    let sb = 0, sa = 0;
    const r0 = Math.trunc(vri);
    if (incr >= INTERP2) {
      const f = fr(fr(vri) - r0), i0 = r0 & M, i2 = (r0 + 1) & M;
      sa = (1 - f) * alta[i0] + f * alta[i2]; sb = (1 - f) * baja[i0] + f * baja[i2];
    } else if (incr >= INTERP3) {
      const t = vri - r0, a0 = 0.5 * t * (t - 1), a1 = 1 - t * t, a2 = 0.5 * t * (t + 1);
      const im = (r0 - 1) & M, i0 = r0 & M, ip = (r0 + 1) & M;
      sb += a0 * baja[im]; sa += a0 * alta[im]; sb += a1 * baja[i0]; sa += a1 * alta[i0]; sb += a2 * baja[ip]; sa += a2 * alta[ip];
    } else {
      const t = vri - r0, t2 = t * t;
      const a = [t * (t2 - 1) * (t - 2) / 24, -t * (t - 1) * (t2 - 4) / 6, (t2 - 1) * (t2 - 4) / 4, -t * (t + 1) * (t2 - 4) / 6, t * (t2 - 1) * (t + 2) / 24];
      for (let j = 0; j < 5; j++) { const ix = (r0 - 2 + j) & M; sb += a[j] * baja[ix]; sa += a[j] * alta[ix]; }
    }
    return fr(fr(1 - k) * sa + k * sb);
  }
  /* UpdateSchedulingInfo: [desde, cuántas, desfase del arranque] */
  programa(f0, n, s) {
    const sr = this.g.sr;
    if (this.ini === Infinity || this.acabado) return [0, 0, 0];
    const sf = aMuestra(this.ini, sr), ef = this.fin === Infinity ? 0 : aMuestra(this.fin, sr);
    if (this.fin !== Infinity && ef <= f0) { this.terminar(); return [0, 0, 0]; }
    if (sf >= f0 + n) return [0, 0, 0];
    let sfo = 0;
    if (!this.sonando) { this.sonando = true; sfo = this.ini * sr - sf; }
    const qfo = Math.min(sf > f0 ? sf - f0 : 0, n);
    let nsf = n - qfo;
    if (!nsf) return [qfo, 0, sfo];
    if (this.fin !== Infinity && ef >= f0 && ef <= f0 + n) {
      if (ef < f0 + n) { const z = ef - f0, nz = n - z; nsf = nz > nsf ? 0 : nsf - nz; }
      this.terminar();
    }
    return [qfo, nsf, sfo];
  }
  /* CalculateSampleAccuratePhaseIncrements */
  incrementos(n, w) {
    const P = this.params, Pf = P.frequency, Pd = P.detune, ny = fr(this.g.sr / 2);
    if (!this.pinc || this.pinc.length !== n) { this.pinc = new Float32Array(n); this.detv = new Float32Array(n); }
    const pi = this.pinc;
    let escala = w.rs, hay = false, cambia = false;
    if (!Pf.cte) { hay = cambia = true; pi.set(Pf.buf); }
    else escala = fr(escala * Pf.buf[0]);
    if (!Pd.cte) {
      hay = true;
      const dv = cambia ? this.detv : pi, k = fr(1 / 1200);
      dv.set(Pd.buf);
      for (let i = 0; i < n; i++) dv[i] = fr(dv[i] * k);
      for (let i = 0; i < n; i++) dv[i] = fr(Math.pow(2, dv[i]));
      if (cambia) for (let i = 0; i < n; i++) pi[i] = fr(dv[i] * pi[i]);
    } else escala = fr(escala * fr(Math.pow(2, fr(Pd.buf[0] / 1200))));
    if (hay) {
      for (let i = 0; i < n; i++) { const f = pi[i]; pi[i] = f !== f ? ny : f < -ny ? -ny : f > ny ? ny : f; }
      for (let i = 0; i < n; i++) pi[i] = fr(pi[i] * escala);
    }
    return hay;
  }
  paramsAhora(f0, n) { this.prog = this.programa(f0, n); return this.prog[1] > 0; }
  procesar(f0, n) {
    const s = this.ponerSalida(0, 1, n)[0];
    const [qfo, nsf, sfo] = this.prog;
    if (!nsf) return;
    const sr = this.g.sr, w = olaDe(this.type, sr), rs = w.rs;
    let vri = this.vri;
    const hay = this.incrementos(n, w);
    let frec = 0;
    if (!hay) {
      const ny = fr(sr / 2);
      frec = fr(this.params.frequency.buf[0] * fr(Math.pow(2, fr(this.params.detune.buf[0] / 1200))));
      frec = frec !== frec ? ny : frec < -ny ? -ny : frec > ny ? ny : frec;
    }
    let di = qfo, nn = nsf;
    if (sfo > 0) { di++; nn--; vri += (1 - sfo) * frec * rs; }
    else if (sfo < 0) vri = -sfo * frec * rs;
    const d = s.subarray(di, di + nn);
    this.vri = hay ? this.aRate(nn, d, vri, this.pinc, w) : this.kRate(nn, d, vri, frec, w);
  }
  kRate(n, d, vri, frec, w) {
    const S = w.S, M = S - 1, inv = 1 / S;
    const [alta, baja, k] = this.tablas(frec, w, false);
    const incr = fr(frec * w.rs);
    if (incr >= INTERP2) {
      /* ProcessKRateVector (SSE2 / NEON): la fase en float, de cuatro en cuatro */
      const fS = fr(S), vinc = fr(4 * incr), lanes = new Array(4);
      if (X86) for (let j = 0; j < 4; j++) lanes[j] = fr(vri + fr(j * incr));
      else { const vf = fr(vri); for (let j = 0; j < 4; j++) lanes[j] = fr(vf + fr(j * incr)); }
      const envolver = x => { const r = fr(x * inv); let fl = Math.trunc(r); if (r < fl) fl -= 1; return fr(x - fr(fl * fS)); };
      for (let j = 0; j < 4; j++) lanes[j] = envolver(lanes[j]);
      const nl = Math.floor(n / 4); let kk = 0;
      for (let l = 0; l < nl; l++, kk += 4) {
        for (let j = 0; j < 4; j++) {
          const vi = lanes[j], r0 = Math.trunc(vi) & M, r1 = (r0 + 1) & M, f = fr(vi - r0);
          const sh = fr(alta[r0] + fr(f * fr(alta[r1] - alta[r0]))), sl = fr(baja[r0] + fr(f * fr(baja[r1] - baja[r0])));
          d[kk + j] = fr(sh + fr(k * fr(sl - sh)));
          lanes[j] = envolver(fr(vi + vinc));
        }
      }
      let v = vri + fr(kk * incr); v -= Math.floor(v * inv) * S;
      /* ProcessKRateScalar, lo que no llega a cuatro */
      for (let j = kk; j < n; j++) {
        const r = Math.trunc(v), f = fr(fr(v) - r), r0 = r & M, r1 = (r0 + 1) & M;
        const sh = fr(alta[r0] + fr(f * fr(alta[r1] - alta[r0]))), sl = fr(baja[r0] + fr(f * fr(baja[r1] - baja[r0])));
        d[j] = fr(sh + fr(k * fr(sl - sh)));
        v += incr; v -= Math.floor(v * inv) * S;
      }
      vri += fr(n * incr); vri -= Math.floor(vri * inv) * S;
    } else {
      const ai = Math.abs(incr);
      for (let j = 0; j < n; j++) { d[j] = this.interp(vri, ai, M, k, alta, baja); vri += incr; vri -= Math.floor(vri * inv) * S; }
    }
    return vri;
  }
  aRate(n, d, vri, pi, w) {
    const S = w.S, M = S - 1, inv = 1 / S, irs = fr(1 / w.rs);
    const nl = Math.floor(n / 4); let kk = 0;
    const fq = [0, 0, 0, 0], T = [null, null, null, null];
    for (let l = 0; l < nl; l++, kk += 4) {
      let grande = true;
      for (let m = 0; m < 4; m++) { const p = pi[kk + m]; grande = grande && Math.abs(p) >= INTERP2; fq[m] = fr(irs * p); }
      for (let m = 0; m < 4; m++) T[m] = this.tablas(fq[m], w, !X86);
      if (grande) {
        /* ProcessARateVectorKernel: la fase en doble, las cuatro a la vez */
        const s0 = pi[kk], s1 = s0 + pi[kk + 1], s2 = s1 + pi[kk + 2], s3 = s2 + pi[kk + 3];
        const pos = [vri, vri + s0, vri + s1, vri + s2];
        for (let m = 0; m < 4; m++) {
          let x = pos[m], r0, f;
          if (X86) {
            const r = x * inv; let fl = Math.trunc(r); if (r < fl) fl -= 1; x = x - fl * S;
            r0 = Math.trunc(x); f = fr(fr(x) - r0);
          } else {
            x = x - Math.floor(x * inv) * S;
            let xf = fr(x); const r = fr(xf * inv); let fl = Math.trunc(r); if (r < fl) fl -= 1; xf = fr(xf - fr(fl * S));
            r0 = Math.trunc(xf); f = fr(xf - (r0 & M)); r0 = r0;
          }
          const i0 = r0 & M, i1 = (r0 + 1) & M, [alta, baja, k] = T[m];
          const sh = fr(alta[i0] + fr(f * fr(alta[i1] - alta[i0]))), sl = fr(baja[i0] + fr(f * fr(baja[i1] - baja[i0])));
          d[kk + m] = fr(sh + fr(k * fr(sl - sh)));
        }
        vri += s3; vri -= Math.floor(vri * inv) * S;
      } else {
        for (let m = 0; m < 4; m++) {
          const p = pi[kk + m], [alta, baja, k] = T[m];
          d[kk + m] = this.interp(vri, Math.abs(p), M, k, alta, baja);
          vri += p; vri -= Math.floor(vri * inv) * S;
        }
      }
    }
    /* ProcessARateScalar */
    for (let m = kk; m < n; m++) {
      const p = pi[m], [alta, baja, k] = this.tablas(fr(irs * p), w, false);
      d[m] = this.interp(vri, Math.abs(p), M, k, alta, baja);
      vri += p; vri -= Math.floor(vri * inv) * S;
    }
    return vri;
  }
}

/* ---------------------------------------------------------------- worklets -- */
/* El ámbito de AudioWorkletGlobalScope: lo pone el motor (o el banco) antes de
   evaluar WORKLET_SRC, con `G.sampleRate` y compañía. Cada procesador recibe
   su puerto, que entrega a la página por `enviar`. */
class PuertoProc {
  constructor(g, id) { this.g = g; this.id = id; this.onmessage = null; this.L = []; this.cola = []; this.empezado = false; this.nodo = null; }
  postMessage(d) {
    const n = this.nodo; if (n && n.sueno && n.sueno.mira) n.mandados.push(d);     // (fase 6a) lo que manda mientras se le mira
    this.g.enviar({ t: 'msg', id: this.id, d });
  }
  addEventListener(t, f) { if (t === 'message') { this.L.push(f); this.start(); } }
  removeEventListener(t, f) { this.L = this.L.filter(x => x !== f); }
  start() { this.empezado = true; }
  close() { }
  recibir(d) {
    if (this.nodo) this.nodo.msgNuevo = true;              // (fase 6a) un mensaje lo despierta
    const e = { data: d };
    try { if (this.onmessage) this.onmessage(e); for (const f of this.L) f(e); } catch (x) { this.g.error(this.id, x); }
  }
}
/* Un MessagePort de la página que viajó en un mensaje a un worklet (fase 3c):
   el lector del disco de los clips largos (`{t:'lector', port}`) y el de las
   entradas del servidor (`{t:'puerto', p}`). La página se queda el puerto de
   verdad y manda una ficha `{__puertoNativo: n}`; aquí es este objeto, y lo
   que va y viene por él son `pmsg` con su número. */
class PuertoRemoto {
  constructor(g, pid) { this.g = g; this.pid = pid; this.onmessage = null; this.L = []; }
  postMessage(d) { this.g.enviar({ t: 'pmsg', id: this.pid, d }); }
  addEventListener(t, f) { if (t === 'message') this.L.push(f); }
  removeEventListener(t, f) { this.L = this.L.filter(x => x !== f); }
  start() { }
  close() { if (this.g.puertos.delete(this.pid)) this.g.enviar({ t: 'pcerrar', id: this.pid }); }
  recibir(d) {
    const e = { data: d, target: this };
    try { if (this.onmessage) this.onmessage(e); for (const f of this.L) f(e); } catch (x) { this.g.error(0, x); }
  }
}
/* Cambia las fichas de un mensaje (hasta cuatro niveles) por lo que nombran:
   `{__puertoNativo}` por un puerto remoto y `{__wasmNativo}` por el
   WebAssembly.Module que el motor compiló de sus bytes (`wasm`).
   (6-dic-2026) SIN TOCAR EL MENSAJE: lo que cambia sale en una copia (la
   del objeto o la lista que lo lleva, y las de encima), y lo demás se
   comparte. Un mensaje al ámbito va a todos los hilos (reparto.js, `ambito`)
   en copias por encima que comparten su `d`, y desde la 6j lo de los demás
   hilos sale junto al acabar las órdenes (hilo.js, `vaciar()`): el hilo 0,
   que lo procesa en el momento, metía su PuertoRemoto (con el grafo dentro)
   en ese `d` compartido, el lote no se podía copiar y se perdía entero. Así
   se perdía el lector del disco de los clips largos en los hilos de trabajo
   («no consigo que suene ninguno», Lord Labsubs; banco/prueba-lector-hilos.js). */
function conFichas(g, d, n = 0) {
  if (!d || typeof d !== 'object' || n > 4 || ArrayBuffer.isView(d) || d instanceof ArrayBuffer) return d;
  if (typeof d.__wasmNativo === 'number') return g.wasm.get(d.__wasmNativo) || null;
  if (typeof d.__puertoNativo === 'number') return conPuertos(g, d);
  let c = null;
  if (Array.isArray(d)) { for (let i = 0; i < d.length; i++) { const v = conFichas(g, d[i], n + 1); if (v !== d[i]) { if (!c) c = d.slice(); c[i] = v; } } return c || d; }
  for (const k in d) { const v = conFichas(g, d[k], n + 1); if (v !== d[k]) { if (!c) c = Object.assign({}, d); c[k] = v; } }
  return c || d;
}
function conPuertos(g, d) {
  const uno = v => {
    if (v && typeof v === 'object' && typeof v.__puertoNativo === 'number') {
      let p = g.puertos.get(v.__puertoNativo);
      if (!p) { p = new PuertoRemoto(g, v.__puertoNativo); g.puertos.set(v.__puertoNativo, p); }
      return p;
    }
    return v;
  };
  if (!d || typeof d !== 'object' || ArrayBuffer.isView(d) || d instanceof ArrayBuffer) return d;
  if (typeof d.__puertoNativo === 'number') return uno(d);
  /* (6-dic-2026) Sin tocar el mensaje, como conFichas: lo que cambia, en una copia. */
  let c = null;
  if (Array.isArray(d)) { for (let i = 0; i < d.length; i++) { const v = uno(d[i]); if (v !== d[i]) { if (!c) c = d.slice(); c[i] = v; } } return c || d; }
  for (const k in d) { const v = uno(d[k]); if (v !== d[k]) { if (!c) c = Object.assign({}, d); c[k] = v; } }
  return c || d;
}
class Worklet extends Nodo {
  constructor(g, id, o) {
    const nIn = o.numberOfInputs != null ? o.numberOfInputs : 1, nOut = o.numberOfOutputs != null ? o.numberOfOutputs : 1;
    super(g, id, nIn, nOut, o);
    this.occ = o.outputChannelCount || null; this.nombreProc = o.nombre;
    const C = g.procs.get(o.nombre);
    if (!C) throw new Error('no hay procesador «' + o.nombre + '»');
    for (const d of C.parameterDescriptors || []) {
      const v = o.parameterData && o.parameterData[d.name] != null ? o.parameterData[d.name] : (d.defaultValue != null ? d.defaultValue : 0);
      this.params[d.name] = new Param(v, d.minValue != null ? d.minValue : -3.4028234663852886e38, d.maxValue != null ? d.maxValue : 3.4028234663852886e38, d.automationRate === 'k-rate' ? 'k' : 'a');
    }
    this.puerto = new PuertoProc(g, id);
    W.__puertoNuevo = this.puerto;
    try { this.p = new C({ numberOfInputs: nIn, numberOfOutputs: nOut, outputChannelCount: o.outputChannelCount, processorOptions: o.processorOptions || {}, parameterData: o.parameterData || {} }); }
    finally { W.__puertoNuevo = null; }
    this.ins = []; this.outs = []; this.pv = {}; this.activo = true;
    for (let i = 0; i < nIn; i++) this.ins.push([]);
    for (let i = 0; i < nOut; i++) this.outs.push([]);
    this.vacio = Object.freeze([]);
    this.p1 = {};
    /* (fase 6a) Dormir en silencio: sin salidas (lo que mide), no. */
    this.puerto.nodo = this; this.msgNuevo = false; this.mandados = [];
    this.sueno = g.dormir && SU && nOut > 0 && SUENO_PRUEBA !== 'n' ? new SU.Sueno(this.p, o.nombre, g.maxSueno) : null;
    if (this.sueno && g.aMirar) { this.sueno.cola = g.aMirar; this.sueno.maxHueco = g.maxHueco; this.sueno.nodo = this; }   // (6w) lo grande, en el hueco
    if (this.sueno && SU.SUENO_AVISOS && SU.SUENO_AVISOS.length) for (const x of SU.SUENO_AVISOS.splice(0)) g.avisar('dormir · ' + x);   // (6b) una regla propia que no vale
  }
  procesar(f0, n) {
    for (let o = 0; o < this.nOut; o++) {
      let nc = this.occ ? this.occ[o] : (this.nIn === 1 && this.nOut === 1 ? (this.bus[0].nc || 1) : 1);
      const s = this.ponerSalida(o, nc, n);
      const arr = this.outs[o]; arr.length = nc; for (let c = 0; c < nc; c++) arr[c] = s[c];
    }
    for (let i = 0; i < this.nIn; i++) {
      const b = this.bus[i];
      if (!b.nc) { this.ins[i] = this.vacio; continue; }
      const arr = this.ins[i] === this.vacio ? (this.ins[i] = []) : this.ins[i];
      arr.length = b.nc; for (let c = 0; c < b.nc; c++) arr[c] = b.c[c];
    }
    let pq = true;          // (fase 6a) ¿parámetros constantes y los del bloque anterior?
    for (const k in this.params) {
      const p = this.params[k];
      if (p.cte || constante(p.buf, n)) { let u = this.p1[k]; if (!u) { u = this.p1[k] = new Float32Array(1); pq = false; } else if (u[0] !== p.buf[0]) pq = false; u[0] = p.buf[0]; this.pv[k] = u; }
      else { this.pv[k] = p.buf; pq = false; }
    }
    if (!this.activo) { this.callada(); return; }
    /* (fase 6a) Dormido y quieto: las salidas ya están a cero. Si no, se
       calcula, y el sueño mira si se puede dormir (dormir.js). */
    const S = this.sueno;
    let q = false;
    if (S) {
      /* (6d) Si el sueño falla (una regla con un procesador que no esperaba),
         este procesador deja de dormir y sigue calculando: el audio no cae. */
      try {
        let mudos = PROPAGA; for (let i = 0; i < this.nIn && mudos; i++) mudos = this.bus[i].mudo;   // (6c) las entradas ya se sabe que callan
        q = SUENO_PRUEBA !== 'q' && S.quieto(this.ins, pq, this.msgNuevo, mudos); this.msgNuevo = false;
        if (S.saltar(q, n, this.outs)) { if (S.salida === null) this.callada(); else S.rellenar(this.outs); return; }   // (6d) o su salida constante
        if (S.antes(q)) this.mandados.length = 0;
      } catch (e) { this.sueno = null; q = false; this.g.avisar('dormir · ' + this.nombreProc + ' deja de dormir: ' + String(e).slice(0, 160)); }
    }
    let r; const tP0 = MEDIR_CREAR && (this.mcN = (this.mcN || 0) + 1) <= 3 ? performance.now() : 0;
    try { r = this.p.process(this.ins, this.outs, this.pv); }
    catch (e) { if (S) S.soltar(); this.g.error(this.id, e); this.activo = false; return; }
    if (tP0) { const d = performance.now() - tP0; const g = this.g; g.mcPrim = (g.mcPrim || 0) + d; (g.mcPL || (g.mcPL = [])).push([this.nombreProc + '#' + this.mcN, d, g.k]); }
    if (this.sueno) try { this.sueno.tras(q, this.outs, this.mandados); } catch (e) { this.sueno = null; this.g.avisar('dormir · ' + this.nombreProc + ' deja de dormir: ' + String(e).slice(0, 160)); }
    if (r === false && !this.ent.some(x => x.length)) this.activo = false;
  }
  puedeMorir() { return !this.activo && super.puedeMorir(); }
}

/* Destino: lo que sale al aparato. */
class Destino extends Nodo {
  constructor(g, id, o) { super(g, id, 1, 0, Object.assign({ channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' }, o)); }
  procesar() { }
}

/* Las entradas del aparato del motor (fase 3d): los canales que el hilo deja
   en `g.entradas` en cada bloque, desde el primero. */
class Entrada extends Fuente {
  /* `desde`: el primer canal (en Chrome con varios hilos, cada entrada de
     getUserMedia ocupa dos canales de las del motor; ver motor-web-pagina.js). */
  constructor(g, id, o) { super(g, id, o); this.k = (o && o.canales) || 2; this.d = (o && o.desde) | 0; }
  procesar(f0, n) {
    const e = this.g.entradas || [], d = this.d, k = Math.max(1, Math.min(this.k, (e.length - d) || 1)), s = this.ponerSalida(0, k, n);
    for (let c = 0; c < k && c + d < e.length; c++) s[c].set(e[c + d]);
  }
}
/* (6k) LAS ENTRADAS DE OTRO APARATO (entrada-aparato.js, 5-dic-2026): las
   abre el proceso del motor con el addon (`abrirEntrada`), que las deja en un
   anillo de memoria compartida con su marca de tiempo, y el lector saca en
   cada bloque las muestras que tocan, alineadas con las del aparato del motor
   por las marcas de los dos. El proceso del motor le pone a las opciones del
   nodo el anillo, la cabecera y lo que sabe del aparato (motor.js); sin eso
   (en el banco, o si no se pudo abrir), calla. Lo que va por detrás (D) lo
   dice a la página cuando cambia (`aparatoLat`). */
class EntradaAparato extends Fuente {
  constructor(g, id, o) {
    super(g, id, o);
    this.k = Math.max(1, Math.min(MAXC, (o && o.canales) || 2));
    this.lector = null;
    if (LA && o && o.anillo && o.cab && g.relojB) {
      this.lector = new LA.LectorAparato({ anillo: o.anillo, cab: o.cab, reloj: g.relojB, nch: o.nch, canales: this.k, srDev: o.srDev, srMain: g.sr,
        latDev: o.latDev, latMain: o.latMain, bufferDev: o.bufferDev, avisar: m => g.enviar({ t: 'aparatoLat', id, uid: o.uid, extra: m.extra, ajustado: m.ajustado }) });
    }
  }
  procesar(f0, n) { const s = this.ponerSalida(0, this.k, n); if (!this.lector || !this.lector.leer(s, n)) this.callada(); }
}
/* Una entrada de audio de Chrome (MediaStreamSource): silencio estéreo. */
class Silencio extends Fuente { procesar(f0, n) { this.ponerSalida(0, 2, n); this.callada(); } }

/* (6g) EL GRABADOR NATIVO (grabador.js, 4-dic-2026). Copia su entrada, en
   cada bloque, a un anillo de memoria compartida que el proceso del motor
   vacía en un WAV; en el hilo de audio no manda mensajes ni crea nada. Lo
   que no llega (sin nada conectado) va como silencio. Escribe siempre,
   desde que nace: el anillo guarda unos segundos, y así la toma puede
   empezar en una trama que ya ha pasado (el mensaje llega tarde; con Link,
   el arranque cae después). La página dice desde qué trama y hasta cuándo
   (`{on:true, f}`, `{on:false}` o `{on:false, f}`) y el nodo se lo pasa al escritor en su
   cuenta (`desde`, `hasta`: tramas desde que nació). Se procesa aunque no
   llegue al destino, como un worklet sin salidas. */
const GRAB_MASCARA = 0x3FFFFFFF;
class Grabador extends Nodo {
  constructor(g, id, o) {
    o = o || {};
    const nch = Math.max(1, Math.min(8, (o.nch | 0) || (o.channelCount | 0) || 1));
    super(g, id, 1, 0, Object.assign({}, o, { channelCount: nch, channelCountMode: 'explicit', channelInterpretation: 'discrete' }));
    let R = 1 << 16; while (R < (g.sr || 48000) * 4) R *= 2;          // anilloFrames de grabador.js
    this.nch = nch; this.R = R;
    this.sab = new SharedArrayBuffer(16 + nch * R * 4);
    this.hdr = new Int32Array(this.sab, 0, 4);
    this.an = []; for (let c = 0; c < nch; c++) this.an.push(new Float32Array(this.sab, 16 + c * R * 4, R));
    this.base = g.f; this.rel = 0;             // la trama del grafo en que empieza su cuenta, y lo que lleva escrito
    this.puerto = new PuertoProc(g, id);
    this.puerto.onmessage = e => {
      const d = e.data || {};
      if (d.on) this.puerto.postMessage({ desde: Math.round(+d.f || 0) - this.base });
      /* (6-dic) `{on:false, f}`: hasta esa trama, si ya ha pasado (el Lanzador
         para en el final del clip, que llega con la compensación). */
      else if (d.on === false) this.puerto.postMessage({ hasta: d.f != null ? Math.max(0, Math.min(this.rel, Math.round(+d.f || 0) - this.base)) : this.rel });
    };
    g.enviar({ t: 'grab', id, sab: this.sab, nch, R, sr: g.sr, archivo: String(o.archivo || '') });
  }
  procesar(f0, n) {
    const M = this.R - 1, b = this.bus[0], nc = b.nc, nch = this.nch;
    let rel = f0 - this.base;
    /* Los bloques que no se procesaron (no debería haberlos): silencio. */
    if (rel > this.rel) { const k = Math.min(rel - this.rel, this.R); for (let c = 0; c < nch; c++) { const a = this.an[c]; for (let j = 0, i = this.rel & M; j < k; j++, i = (i + 1) & M) a[i] = 0; } }
    if (rel < this.rel) rel = this.rel;
    const i0 = rel & M, cabe = Math.min(n, this.R - i0);
    for (let c = 0; c < nch; c++) {
      const a = this.an[c], x = nc ? b.c[Math.min(c, nc - 1)] : null;
      if (x) { a.set(cabe === n ? x : x.subarray(0, cabe), i0); if (cabe < n) a.set(x.subarray(cabe, n), 0); }
      else { a.fill(0, i0, i0 + cabe); if (cabe < n) a.fill(0, 0, n - cabe); }
    }
    this.rel = rel + n;
    Atomics.store(this.hdr, 0, this.rel & GRAB_MASCARA);
  }
  /* La página ya no lo tiene: que el escritor cierre lo que tenga. */
  alSoltar() { this.puerto.postMessage({ hasta: this.rel }); }
}

/* ------------------------------------------------------- multinúcleo (4) -- */
/* Con el motor en varios hilos (fase 4), cada hilo tiene su grafo con los
   nodos de sus pistas. Lo que cruza de un hilo a otro pasa por una RANURA de
   memoria compartida: el nodo que la llena la escribe al acabar su bloque
   (`exportar`) y, en el otro hilo, un nodo `Remoto` espera a que esté y la
   lee sin copiarla. Es un ANILLO de R huecos de CAP canales × B (el bloque
   k va al hueco k % R). Sin adelanto, R = 2 (las dos paridades de siempre:
   quien lee el bloque anterior, en un ciclo entre hilos, no se cruza con
   quien escribe). Con el adelanto (fase 6f, `claude/procesado-anticipado.md`)
   las pistas van hasta L bloques por delante del máster, y R = L + 3.
   Cabecera (Int32): [0] el último bloque escrito, [1] R, [2…2+R) los canales
   de cada hueco y [2+R…2+2R) el bloque que guarda cada hueco. */
/* AUDIO COMPARTIDO (19-dic-2026, proyecto grande): un lector de audio
   (`warp-proc`) recibía cada muestra con sus canales copiados, uno por pista:
   82 pistas con los mismos 8 audios eran 252 MB en el motor. Ahora la página
   manda el audio UNA vez (`buf`, que motor.js deja en memoria compartida
   para todos los hilos) y al lector sólo su número (`ref`); aquí se le dan
   los canales de ése, sin copiar (el lector se hace vistas: `new
   Float32Array(b)`). Lo pide la página sólo si el motor lo dice al abrir
   (`bufRef`). Sin ese audio (no debería pasar), sin canales: calla. */
function bufDeRef(g, d) {
  const B = g.bufs.get(d.ref);
  if (!B || !B.c || !B.c.length) return Object.assign({}, d, { ch: [new ArrayBuffer(4 * Math.max(1, d.len | 0))] });
  const ch = B.c.slice(0, 2).map(x => (x.byteOffset === 0 && x.byteLength === x.buffer.byteLength) ? x.buffer : x.slice().buffer);
  return Object.assign({}, d, { ch, len: d.len != null ? d.len : B.c[0].length, sr: d.sr || B.sr });
}
const CAP_RANURA = 8;
function nuevaRanura(B, R) {
  R = Math.max(2, R | 0);
  const sab = new SharedArrayBuffer(4 * (2 + 2 * R) + R * CAP_RANURA * B * 4);
  new Int32Array(sab, 0, 2)[1] = R;
  return sab;
}
const RANURA_LARGA = 40;
/* Las vistas de los `nc` primeros canales del hueco p. */
function vistasDe(r, p, nc) {
  const v = r.vistas[p], B = r.B;
  for (let c = nc - 1; c >= 0 && !v[c]; c--) { const o = (r.largo ? c * r.R + p : p * CAP_RANURA + c) * B; v[c] = r.datos.subarray(o, o + B); }
  return v;
}
function abrirRanura(sab, B) {
  const R = new Int32Array(sab, 0, 2)[1] || 2, H = 2 + 2 * R;
  const r = { sab, B, R, hdr: new Int32Array(sab, 0, H), datos: new Float32Array(sab, 4 * H), vistas: [] };
  /* (26-dic-2026) CON EL ADELANTO DE MEZCLAR el anillo tiene cientos de huecos
     (300 ms a 96 kHz/64: 453, con ocho canales cada uno, casi 1 MB por
     conexión). Los canales van entonces uno detrás de otro, el anillo entero
     de cada uno, para que los que nadie escribe no lleguen a ocupar memoria,
     y las vistas se hacen la primera vez que se usan (vistasDe). */
  r.largo = R > RANURA_LARGA;
  for (let p = 0; p < R; p++) { const v = new Array(CAP_RANURA).fill(null); r.vistas.push(v); if (!r.largo) vistasDe(r, p, CAP_RANURA); }
  return r;
}
/* Espera a que la ranura tenga el bloque `k`: un poco dando vueltas y luego
   durmiendo. Lo esperado se apunta en `g.espera` (no cuenta como coste).
   Como mucho 250 ms o, si el grafo tiene `limite` (el hilo 0 con el
   adelanto: el plazo de su bloque), hasta entonces; con `sinPlazo` (las
   pruebas), lo que haga falta. */
/* (fase 6, 5-dic-2026) GIRAR ANTES DE DORMIR: el hilo 0 y los hilos al paso
   (`g.alPaso`) esperan a otro hilo que está calculando ESTE bloque, y
   dormirse en Atomics.wait les cuesta despertar (decenas de µs en macOS):
   dan vueltas hasta GIRO_MS antes de dormirse. En la plantilla de club
   (ligera) con 8 hilos, el hilo 0 esperaba el 12 % del periodo a una cadena
   de dos hilos al paso, y con un hilo el bloque entero costaba el 6 % (cola
   340). Con 0,1 ms y las pistas esparcidas (reparto.js), del 17 % al 7 %, y
   tangerine del 26 % al 10 %; con 0,3, poco más y el doble de CPU (colas
   341–343). DAWNING_GIRO_MS lo cambia (0: como antes). */
const GIRO_ENV = typeof process !== 'undefined' && process.env ? process.env.DAWNING_GIRO_MS : undefined;
const GIRO_MS = GIRO_ENV != null && GIRO_ENV !== '' ? Math.max(0, +GIRO_ENV || 0) : 0.1;
function yaSono(g) { const c = Atomics.load(g.reloj, 0); return c < 0 || c > g.k; }
function esperarRanura(g, r, k) {
  let v = Atomics.load(r.hdr, 0);
  if (v >= k) return true;
  const t0 = performance.now();
  /* (26-dic-2026) SI EL HILO 0 YA HA SACADO ESTE BLOQUE, NO SE ESPERA NADA. Se
     miraba después de dormir hasta 1 ms, y eso en cada ranura que faltaba: dos
     hilos que se dan sonido el uno al otro (los buses repartidos) y se
     retrasaban a la vez ya no se ponían al día nunca (proyecto de 200 pistas a
     48 kHz con 64 y 128: el 99 % de los bloques, tarde, con los hilos al 13 %).
     Y si el motor se está cerrando (su ctl a -1), tampoco: quien tenía que
     escribirla puede haber acabado ya. */
  if (g.reloj && !g.sinPlazo && yaSono(g)) return false;
  for (let i = 0; i < 4000 && v < k; i++) v = Atomics.load(r.hdr, 0);
  if (v < k && GIRO_MS && (g.limite || g.alPaso)) { while (v < k && performance.now() - t0 < GIRO_MS) v = Atomics.load(r.hdr, 0); }
  while (v < k) {
    Atomics.wait(r.hdr, 0, v, g.limite || g.reloj ? 1 : 20); v = Atomics.load(r.hdr, 0);
    /* (6f) Con el adelanto, un hilo de trabajo no espera por un bloque que el
       hilo 0 ya ha sacado (`g.reloj`, su ctl): no le sirve a nadie. Sin esto,
       dos hilos al paso que se esperan el uno al otro tras una reconstrucción
       se quedaban hasta el plazo de 250 ms (medido en tangerine, 3-dic-2026:
       72 bloques tarde seguidos). Sin plazo (las pruebas), el hilo 0 no pasa
       de un bloque que necesita, así que no salta antes de tiempo. */
    if (v < k && g.reloj && yaSono(g)) { g.espera += performance.now() - t0; return false; }
    if (v < k && !g.sinPlazo) { const t = performance.now(); if (t - t0 > 250 || (g.limite && t > g.limite)) { g.espera += t - t0; return false; } }
    if (v < k && g.sinPlazo && g.depurar && !g.depurado && performance.now() - t0 > 3000) { g.depurado = true; g.depurar('espera 3 s la ranura ' + r.idx + ' bloque ' + k + ' (tiene ' + v + ')'); }
  }
  g.espera += performance.now() - t0;
  return true;
}
function exportar(nodo) {
  const k = nodo.g.k, nb = nodo.g.nb || 1;
  for (const x of nodo.exp) {
    const r = x.r, s = nodo.salida(x.o), nc = Math.min(CAP_RANURA, nodo.canalesSalida(x.o), s.length);
    if (nb === 1) {
      const p = k % r.R, v = vistasDe(r, p, nc);
      for (let c = 0; c < nc; c++) v[c].set(s[c]);
      r.hdr[2 + p] = nc; r.hdr[2 + r.R + p] = k;
      Atomics.store(r.hdr, 0, k); Atomics.notify(r.hdr, 0);
      continue;
    }
    /* (6y) UN BLOQUE GRANDE (nb bloques del motor): cada trozo, a su hueco,
       y al final se dice que están todos. */
    const B = r.B;
    for (let q = 0; q < nb; q++) {
      const kk = k + q, p = kk % r.R, v = vistasDe(r, p, nc);
      for (let c = 0; c < nc; c++) v[c].set(s[c].subarray(q * B, (q + 1) * B));
      r.hdr[2 + p] = nc; r.hdr[2 + r.R + p] = kk;
    }
    Atomics.store(r.hdr, 0, k + nb - 1); Atomics.notify(r.hdr, 0);
  }
}
/* LO QUE NO LLEGA, FUNDIDO (26-dic-2026, revisión del motor). Un bloque que
   no llega a tiempo —de otro hilo, de un plugin— salía en silencio seco: un
   escalón a la ida y otro a la vuelta, dos chasquidos. Ahora, en lo que dura
   un fundido (FUNDIR_MS, o el bloque si es más corto), lo que venía sonando
   se apaga leído hacia atrás desde su última muestra (empieza donde acabó:
   sin escalón, y con su mismo color), y lo que vuelve, entra subiendo. Se
   sigue notando el hueco, pero no chasquea. Lo mismo hace el addon con el
   bloque entero (lib.rs, medio_bloque). Lo que llega a tiempo no se toca: ni
   una muestra distinta. DAWNING_FUNDIR=0, como antes. */
const FUNDIR = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_FUNDIR === '0'), FUNDIR_MS = 5;
const ESPEJO = new Float32Array(1024);
const largoFundido = (sr, n) => Math.min(n, ESPEJO.length, Math.round(sr * FUNDIR_MS / 1000));
/* `d`, los `m` primeros: lo que acaba en la muestra `fin` de `x`, hacia atrás y apagándose. */
function apagarEspejo(d, x, fin, m) {
  for (let i = 0; i < m; i++) { const j = fin - 1 - i; ESPEJO[i] = j >= 0 ? x[j] * (0.5 + 0.5 * Math.cos(Math.PI * (i + 1) / (m + 1))) : 0; }
  for (let i = 0; i < m; i++) d[i] = ESPEJO[i];
}
function encender(x, m) { for (let i = 0; i < m; i++) x[i] *= 0.5 - 0.5 * Math.cos(Math.PI * (i + 1) / (m + 1)); }
class Remoto extends Nodo {
  constructor(g, id, o) { super(g, id, 0, 1, o); this.r = g.ranuras.get(o.ranura) || null; this.retrasado = !!o.retrasado; this.nsal[0] = 0; this.propia = this.sal[0]; this.kSono = -1; this.fundido = false; }
  /* Este bloque no está. Si el anterior sonó, se apaga (LO QUE NO LLEGA,
     FUNDIDO); si no, calla. El anterior sigue en su hueco del anillo, o en
     el búfer propio si fue un bloque grande. */
  falta(n) {
    const r = this.r, k = this.kSono, nc = this.nsal[0], x = this.sal[0];
    this.kSono = -1;
    if (!FUNDIR || k < 0 || !nc || (x !== this.propia && r.hdr[2 + r.R + k % r.R] !== k)) { this.callar(n); return; }
    const fin = x[0].length, m = largoFundido(this.g.sr, n);
    const d = this.propia;
    /* (el búfer propio puede ser el mismo que se lee, y de otro largo) */
    const de = []; for (let c = 0; c < nc; c++) de.push(x[c]);
    this.sal[0] = d; this.nsal[0] = nc; this.canales(d, nc, n);
    for (let c = 0; c < nc; c++) { apagarEspejo(d[c], de[c], fin, m); d[c].fill(0, m); }
    this.fundido = true;
  }
  /* Vuelve a estar tras un hueco: entra subiendo, en el búfer propio. */
  vuelve(n) {
    this.fundido = false;
    const x = this.sal[0], nc = this.nsal[0], d = this.canales(this.propia, nc, n), m = largoFundido(this.g.sr, n);
    for (let c = 0; c < nc; c++) { if (d[c] !== x[c]) d[c].set(x[c]); encender(d[c], m); }
    this.sal[0] = d;
  }
  /* Sin ranura (o sin llegar a tiempo), silencio en un búfer propio: los de
     la ranura son del otro hilo. */
  callar(n) { this.sal[0] = this.propia; this.ponerSalida(0, 1, n); }
  procesar(f0, n) {
    const r = this.r, k = this.g.k;
    if (r && n > r.B && !(n % r.B)) { this.grande(r, k, n); return; }    // (6y)
    if (!r || r.B !== n) { this.kSono = -1; this.callar(n); return; }
    const kk = this.retrasado ? k - 1 : k;
    /* (6-dic-2026) Una ranura que llena este mismo hilo (dos unidades del
       mismo hilo, con el adelanto: ver RELOJ_UNIDAD en reparto.js) no se
       espera: si no tiene el bloque ya, no lo va a tener mientras este hilo
       espere. Calla y se cuenta (`propias`). */
    if (!this.retrasado && r.propia) { if (Atomics.load(r.hdr, 0) < k) { this.falta(n); this.g.tardias++; this.g.propias++; return; } }
    else if (!this.retrasado && !esperarRanura(this.g, r, k)) { this.falta(n); this.g.tardias++; this.g.avisar('un hilo no llega a tiempo'); return; }
    const p = kk % r.R;
    /* (6f) Con el anillo, el hueco tiene que guardar ese bloque: quien
       escribe pudo saltarse alguno (se quedó atrás) o empezar después. */
    if (r.R > 2 && kk > 0 && r.hdr[2 + r.R + p] !== kk) { this.falta(n); this.g.huecos++; return; }   // (6f) contados: DAWNING_MEDIR los dice
    this.nsal[0] = r.hdr[2 + p]; this.sal[0] = vistasDe(r, p, this.nsal[0]); this.kSono = kk;
    if (this.fundido) this.vuelve(n);
  }
  /* (6y) UN BLOQUE GRANDE: los nb bloques de la ranura, copiados seguidos en
     un búfer propio (los huecos del anillo no son contiguos). Quien calcula
     un bloque grande ya ha mirado que estén (Grafo.lista); lo que falte (un
     hueco que no guarda su bloque) va en silencio. Con canales distintos de
     un hueco a otro (algo que acaba de nacer), los de todos; uno mono se
     dobla, como lo abriría una entrada estéreo. */
  grande(r, k, n) {
    const B = r.B, nb = n / B, k1 = k + nb - 1;
    if (this.retrasado) { this.callar(n); return; }
    if (r.propia) { if (Atomics.load(r.hdr, 0) < k1) { this.falta(n); this.g.tardias++; this.g.propias++; return; } }
    else if (!esperarRanura(this.g, r, k1)) { this.falta(n); this.g.tardias++; this.g.avisar('un hilo no llega a tiempo'); return; }
    let nc = 1;
    for (let q = 0; q < nb; q++) { const p = (k + q) % r.R; if (r.hdr[2 + r.R + p] === k + q && r.hdr[2 + p] > nc) nc = r.hdr[2 + p]; }
    const d = this.canales(this.propia, nc, n);
    for (let q = 0; q < nb; q++) {
      const kk = k + q, p = kk % r.R, o = q * B;
      if (r.R > 2 && kk > 0 && r.hdr[2 + r.R + p] !== kk) { for (let c = 0; c < nc; c++) d[c].fill(0, o, o + B); this.g.huecos++; continue; }
      const m = r.hdr[2 + p], v = vistasDe(r, p, m);
      for (let c = 0; c < nc; c++) { if (c < m) d[c].set(v[c], o); else if (m === 1) d[c].set(v[0], o); else d[c].fill(0, o, o + B); }
    }
    this.sal[0] = d; this.nsal[0] = nc; this.kSono = k1;
    if (this.fundido) this.vuelve(n);
  }
  prop(k, v) { if (k === 'retrasado') this.retrasado = !!v; }
}

/* PLUGIN (fase 5, `claude/mac-fase5.md`): un VST3, AU o CLAP en su ayudante
   (`_mac/ayudante`, un proceso por plugin), por memoria compartida con el
   addon (`plugins.rs`). opts: { clave (el id del dispositivo), f (formato),
   r (ruta), u (su id), est (su estado en base64), titulo, apagado, lateral
   (fase 5c: hay fuente en su cadena lateral, la entrada 1), mpe y rango (un
   instrumento con sus notas en MPE), salidas (fase 6l: un instrumento abre
   todos sus buses de salida), aux (los canales de cada bus que no es el
   principal, en su orden: una salida del nodo por bus, la 1 + k) y sumar
   (los buses que además suman en la salida 0: los que no se lleva una Drum
   Aux) }. Estéreo (una entrada mono se dobla). Al reconstruir, el nodo nuevo se engancha al
   ayudante de su clave: el plugin no se vuelve a cargar. En directo espera
   al ayudante con un plazo (el 60 % del periodo; si no llega, ese bloque
   calla y se cuenta); al exportar, lo que haga falta. Lo que cuenta el
   ayudante va a la página por el puerto del nodo; lo que manda la página,
   al ayudante (salvo `on`, apagado, y `tr`, el transporte, que son de aquí).
   Sin el addon (el banco), deja pasar. */
/* Los eventos MIDI y los parámetros de un bloque, como mucho (igual que
   MAXMIDI y MAXPAR en el addon). */
const PL_MAXMIDI = 512, PL_MAXPAR = 64;
/* (6-dic-2026, sólo para probar: banco/prueba-plugin-adelanto.js) otro plazo de directo, en µs */
/* (A3) Las órdenes que cambian la forma del grafo (ver Grafo.plugAdelanto). */
const FORMA = new Set(['nodo', 'con', 'conP', 'des', 'libre', 'unidades', 'raiz', 'noraiz', 'exportar', 'noexportar']);
const PL_PLAZO_PRUEBA = (typeof process !== 'undefined' && process.env && +process.env.DAWNING_PLAZO_PLUGIN_US) || 0;
/* DORMIR LOS PLUGINS EN SILENCIO (rendimiento A2, 9-dic-2026,
   `claude/plan-rendimiento.md`). Un plugin al que no le llega nada —la
   entrada y la cadena lateral mudas (6c), sin MIDI, sin ranuras que poner,
   con su ventana cerrada y el transporte sin cambiar— y que durante
   PL_DUERME_S segundos saca menos de PL_UMBRAL (−100 dBFS) por todas sus
   salidas, deja de llamarse: calla (cero exacto, y el silencio se propaga) y
   su ayudante no se despierta. En cuanto le llega algo, el mismo bloque va
   al plugin como siempre. No duermen nunca: un instrumento con el
   transporte en marcha (puede tener su propio secuenciador), los de
   Overbridge (el sonido les llega del aparato), los de ARA (leen los clips
   ellos mismos) ni nada al exportar. DAWNING_PLUGIN_DORMIR=0 lo apaga (para medir). No es igual bit
   a bit: lo que sacara por debajo de −100 dBFS (el ruido de fondo de una
   emulación) se pierde mientras duerme. */
const PL_DUERME = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_PLUGIN_DORMIR === '0');
const PL_DUERME_S = 4, PL_UMBRAL = 1e-5;
/* (R2, 12-dic-2026) los plugins, con bloques grandes cuando van por delante (ver grandeOk) */
const PL_GRANDE = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_PL_GRANDE === '0');
/* (A3, 10-dic-2026) LOS PLUGINS DE UN HILO, A LA VEZ. Antes cada plugin se
   despertaba y se esperaba en su sitio, uno tras otro: con tres pistas con
   plugins en el mismo hilo, el bloque tardaba lo que los tres sumados. Ahora,
   antes de tirar del grafo, el hilo lanza todos los que puede (Grafo.
   lanzarPlugins: lo de su entrada se calcula antes, y el addon despierta al
   ayudante sin esperarlo, `pluginEnviar`) y los recoge cuando el grafo llega
   a ellos (`pluginRecoger`): calculan a la vez, cada uno en su proceso. Sólo
   los que no leen nada de otra unidad (Remoto) ni están en un ciclo: así el
   orden de lo demás no cambia nada. Sin las funciones en el addon (uno de
   antes), como siempre. DAWNING_PL_JUNTOS=0 lo apaga. */
const PL_JUNTOS = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_PL_JUNTOS === '0');
/* (A4, 11-dic-2026) LA CADENA DE UNA PISTA, EN UN VIAJE. Con A → B → C
   seguidos (entre uno y otro sólo las ganancias de sus vías, fijas a 1 la
   que pasa y a 0 la otra: los dos encendidos, sin rampa ni automatización;
   el de detrás sin cadena lateral; todos en la misma unidad), el hilo ya no
   despierta a A, lo espera, despierta a B, lo espera… Prepara B y C
   (`pluginPreparar`), manda el bloque a A y A se lo pasa a B al acabar, y B a
   C, cada uno en su proceso (`siguiente` en el ayudante). El hilo espera sólo
   a C y recoge lo de A y B, que ya está. Se mira en cada bloque (Grafo.
   cadenas): lo que no encadena va como siempre. Al exportar, no.
   DAWNING_PL_CADENA=0 lo apaga. */
const PL_CADENA = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_PL_CADENA === '0');
/* (A4) ¿La ganancia de este Gain vale `v` en todo el bloque que viene? Sin
   nada conectado a su parámetro, sin eventos nuevos, con el valor de ahora
   y, como mucho, un evento que va a ese mismo valor (lo que deja una rampa
   ya acabada). */
function gainFijo(x, v) {
  const p = x.params.gain;
  if (p.ent.length || p.nuevos.size || p.v !== v) return false;
  const ev = p.ev;
  return !ev.length || (ev.length === 1 && ev[0].tipo !== T_CUR && ev[0].v === v);
}
class PluginNodo extends Nodo {
  constructor(g, id, o) {
    /* Dos entradas: la 0, la señal; la 1, la cadena lateral (fase 5c), que
       el ayudante le da a la entrada lateral del plugin (`lateral`). */
    /* LAS SALIDAS DE MÁS (fase 6l): una salida más por cada bus de salida del
       plugin que no es el principal, con sus canales (`aux`); los de `sumar`
       suenan además por la 0 (un bus mono, por los dos lados, como lo abriría
       una entrada estéreo). Lo que no llega en un bloque, calla. */
    const aux = Array.isArray(o && o.aux) ? o.aux.map(c => Math.max(1, Math.min(16, Math.round(+c) || 1))) : [];
    super(g, id, 2, 1 + aux.length, Object.assign({ channelCount: 2, channelCountMode: 'explicit' }, o));
    this.nsal[0] = 2;
    this.aux = aux; this.naux = aux.reduce((a, c) => a + c, 0); this.axb = null;
    for (let k = 0; k < aux.length; k++) this.nsal[1 + k] = aux[k];
    this.sumar = new Set((Array.isArray(o && o.sumar) ? o.sumar : []).map(x => Math.round(+x)).filter(x => x >= 0 && x < aux.length));
    this.P = g.plugins || null; this.ext = null; this.gen = 0; this.k = 0; this.estado = 'cargando';
    this.apagado = !!o.apagado;
    /* (A2) dormir en silencio: quién puede, cuánto lleva callado y si duerme */
    this.ob = /\/Elektron\//i.test(String(o.r || '')) || /454C454B$/i.test(String(o.u || ''));
    this.inst = !!o.salidas; this.esAra = !!o.ara;
    this.vent = false; this.onAnt = -1; this.calla = 0; this.dormido = false;
    /* LO QUE NO LLEGA, FUNDIDO: el final de lo último que sacó (salida 0), y si hay que entrar subiendo */
    this.nFin = largoFundido(g.sr, ESPEJO.length); this.fin = [new Float32Array(this.nFin), new Float32Array(this.nFin)]; this.finDe = 0; this.fundido = false;
    /* (ARA 2, A2) `s`: el segundo de la canción en el ancla (lo manda la
       página); con él, `tr[2]` es la posición en la canción en muestras, que
       es lo que pide VST3 (`projectTimeSamples`) y lo que lee un plugin ARA
       para saber qué región suena. Sin él, la trama del motor, como antes.
       Con el bucle del arreglo puesto (`la`, `lb`, en segundos), da la vuelta
       como el arreglo: el motor calcula por delante y el ancla llega cada
       25 ms, así que sin esto un plugin ARA sonaría lo de después del bucle
       hasta el ancla siguiente. */
    this.tr = new Float64Array(4); this.anc = { f: 0, ppq: 0, tempo: 120, on: 0, s: null, la: null, lb: null };
    this.cero = null;
    /* EL MIDI DE UN INSTRUMENTO (fase 5b): lo que manda la página —notas y
       controles, con su trama absoluta, o −1 para «ya»— espera en `cola` y
       cada bloque se lleva lo suyo (`midi`, con la trama dentro del bloque).
       La cola se ordena (por trama y por orden de llegada) cuando ha llegado
       algo y se consume desde `cab`: al exportar llega la canción entera de
       una vez. Si el bloque no ha ido (el anterior seguía en marcha) lo suyo
       se queda para el siguiente; cargando, de otro nodo o caído, se tira.
       `notas` cuenta lo que suena, por canal y tono, para que el pánico lo
       suelte también en un VST3, que no entiende el CC 123. */
    this.cola = []; this.cab = 0; this.desorden = false; this.nev = 0;
    this.midi = new Uint32Array(PL_MAXMIDI * 2);
    this.notas = new Uint8Array(16 * 128);
    /* LAS RANURAS (fase 5b): lo que la página le pone a un parámetro del
       plugin (`{t:'p', id, v}`, normalizado) espera en `pend`, el último por
       id, y va al principio del bloque siguiente (`par`: id y los bits del
       valor en f32). Si el bloque no llega al plugin (cargando, o el
       anterior seguía en marcha), espera al siguiente. */
    this.pend = new Map();
    this.par = new Uint32Array(PL_MAXPAR * 2); this.parF = new Float32Array(this.par.buffer);
    this.plazo = this.P && this.P.fuera ? 0 : PL_PLAZO_PRUEBA || Math.max(200, Math.round(g.B / g.sr * 1e6 * 0.6));
    this.puerto = { recibir: d => this.mensaje(d) };
    /* Al registro del motor (mac.log), lo que pasa con cada plugin: cuál se
       lanza y lo que cuenta su ayudante (listo, error, ventana, fin…). */
    this.nom = String(o.f || '?') + ' ' + String(o.titulo || o.r || o.u || '').replace(/ · DAWning$/, '');
    if (!this.P) { g.avisar('plugin (sin el ayudante: deja pasar)'); return; }
    if (!rutaPluginBuena(o.f, o.r)) { g.log('plugin ' + this.nom + ': fuera de las carpetas de plugins, no se abre (' + o.r + ')'); g.avisar('plugin (fuera de las carpetas de plugins: deja pasar)'); return; }
    g.log('plugin ' + this.nom + ': se lanza (' + (o.r || '—') + ' · ' + (o.u || '—') + ')');
    try {
      /* El bloque más grande que se le dice: el del motor, 128 como poco; a
         un plugin de Overbridge (Elektron), el del motor tal cual: su
         latencia crece con él (la Analog Heat, 9 ms más con 128 que con 64;
         colas 321–327, `claude/entradas-aparato.md`). */
      const ob = this.ob;
      this.ext = this.P.lanzar(String(o.clave), this.P.exe,
        ['servir', String(o.f || ''), String(o.r || ''), String(o.u || ''), String(g.sr), String(ob ? Math.max(g.B, 16) : Math.max(g.B, 128, PL_GRANDE ? g.Bmax || 0 : 0))],
        JSON.stringify({ o: 'inicio', estado: o.est || '', titulo: o.titulo || '', lateral: !!o.lateral, mpe: !!o.mpe, rango: +o.rango || 48, salidas: !!o.salidas,
          /* (ARA 2, A2) el modelo de ARA de su pista (`{}`: el sondeo; ver ARA en dawning.html) */
          ara: o.ara && typeof o.ara === 'object' ? o.ara : undefined }),
        /* (fase 2) su grupo: un ayudante con los demás de su pista (ver plConstruir en dawning.html) */
        !ob && o.grupo ? String(o.grupo) + (this.P.fuera ? ' · fuera' : '') : undefined);
      this.gen = this.P.gen(this.ext);
      /* Enganchado a un ayudante que ya estaba: lo que la página sabe de él
         (listo, latencia) lo vuelve a pedir el dispositivo; la entrada lateral
         (si ahora hay fuente o ya no) y el MPE, al ayudante. */
      if (this.gen > 1) {
        this.P.orden(this.ext, JSON.stringify({ o: 'lateral', v: !!o.lateral }));
        this.P.orden(this.ext, JSON.stringify({ o: 'mpe', v: !!o.mpe, rango: +o.rango || 48 }));
        g.enviar({ t: 'msg', id, d: { t: 'enganchado' } });
      }
    } catch (e) { this.ext = null; g.log('plugin ' + this.nom + ': no se ha podido lanzar: ' + (e && e.message || e)); g.error(id, e); }
  }
  mensaje(d) {
    if (!d) return;
    if (d.t === 'm') { this.meter(d.f == null ? -1 : Math.round(+d.f), (d.s & 0xFF) | ((d.a & 0x7F) << 8) | ((d.b & 0x7F) << 16)); return; }
    if (d.t === 'panic') { this.panico(); return; }
    if (d.t === 'p') { const id = d.id >>> 0, v = +d.v; if (isFinite(v)) this.pend.set(id, v < 0 ? 0 : v > 1 ? 1 : v); return; }
    if (d.t === 'on') { this.apagado = !d.v; return; }
    if (d.o === 'ventana') this.vent = !!d.v;                  // (A2) con la ventana abierta no duerme (sigue al ayudante)
    /* (fase 6l) los buses que suman en la salida 0, otra vez (SALIDAS en su panel) */
    if (d.t === 'sumar') { this.sumar = new Set((Array.isArray(d.l) ? d.l : []).map(x => Math.round(+x)).filter(x => x >= 0 && x < this.aux.length)); return; }
    if (d.t === 'tr') {
      const num = x => x != null && isFinite(+x) ? +x : null, la = num(d.la), lb = num(d.lb);
      this.anc = { f: +d.f || 0, ppq: +d.ppq || 0, tempo: +d.tempo || 120, on: d.on ? 1 : 0, s: num(d.s), la: la != null && lb > la ? la : null, lb: la != null && lb > la ? lb : null };
      return;
    }
    if (this.ext) this.P.orden(this.ext, JSON.stringify(d));
  }
  /* Un evento a la cola (se ordena antes del bloque siguiente). */
  meter(f, m) {
    const c = this.cola;
    if (c.length - this.cab > 2e6) return;          // una canción enorme, o nadie la vacía: no crece sin fin
    const u = c.length > this.cab ? c[c.length - 1] : null;
    if (u && u.f > f) this.desorden = true;
    c.push({ f, m, i: this.nev++ });
  }
  ordenar() {
    if (this.cab) { this.cola = this.cola.slice(this.cab); this.cab = 0; }
    this.cola.sort((a, b) => a.f - b.f || a.i - b.i);
    this.desorden = false;
  }
  /* El pánico: lo que esperaba, fuera; lo que suena, suelto, y el pedal arriba. */
  panico() {
    this.cola.length = 0; this.cab = 0; this.desorden = false;
    const N = this.notas;
    for (let k = 0; k < N.length; k++) if (N[k]) { this.meter(-1, 0x80 | (k >> 7) | ((k & 127) << 8)); }
    this.meter(-1, 0xB0 | (64 << 8));             // el pedal, arriba
    this.meter(-1, 0xB0 | (123 << 8));            // All Notes Off, para quien lo entienda
  }
  /* Los eventos de la cola que tocan en este bloque, a `midi`. Devuelve cuántos. */
  empaquetar(f0, n) {
    if (this.desorden) this.ordenar();
    const c = this.cola, M = this.midi, fin = f0 + n, h = this.cab;
    let k = 0;
    while (h + k < c.length && k < PL_MAXMIDI && c[h + k].f < fin) {
      const off = c[h + k].f - f0;
      M[2 * k] = off < 0 ? 0 : off >= n ? n - 1 : off; M[2 * k + 1] = c[h + k].m;
      k++;
    }
    return k;
  }
  /* Los `k` primeros ya han ido (`suenan`: han llegado al plugin): fuera de la cola. */
  soltarCola(k, suenan) {
    if (!k) return;
    if (suenan) {
      const N = this.notas, c = this.cola, h = this.cab;
      for (let i = 0; i < k; i++) {
        const m = c[h + i].m, st = m & 0xF0, nota = ((m & 0x0F) << 7) | ((m >> 8) & 0x7F);
        if (st === 0x90 && (m >> 16) & 0x7F) { if (N[nota] < 255) N[nota]++; }
        else if (st === 0x80 || st === 0x90) { if (N[nota]) N[nota]--; }
        else if (st === 0xB0 && (((m >> 8) & 0x7F) === 123 || ((m >> 8) & 0x7F) === 120)) N.fill(0, (m & 0x0F) << 7, ((m & 0x0F) + 1) << 7);
      }
    }
    this.cab += k;
    if (this.cab >= this.cola.length) { this.cola.length = 0; this.cab = 0; }
    else if (this.cab > 4096 && this.cab * 2 > this.cola.length) { this.cola = this.cola.slice(this.cab); this.cab = 0; }
  }
  /* (A3) Lanzado por delante (Grafo.lanzarPlugins): lo de su entrada ya
     está y el bloque ha ido (o no) al ayudante; aquí sólo se recoge. */
  adelantar(f0, n, cad) {
    if (this.f === f0 || this.enCurso || this.vueloF === f0) return;
    this.enCurso = true; this.prepararBloque(f0, n); this.enCurso = false;
    this.vueloF = f0; this.vueloR = this.empezar(f0, n, true, cad);
  }
  procesar(f0, n) {
    if (this.vueloF === f0) {
      this.vueloF = -1;
      if (this.vueloR !== 0) return;                       // ya acabado al lanzar (no ha ido, o duerme)
      const s = this.sal[0], A = this.aux.length ? this.vueloA : null;
      /* (A4) en una cadena, el addon espera antes al último (`cadTras`) */
      return this.acabar(this.P.recoger(this.ext, this.gen, s[0], s[1], n, this.vueloPz, A ? this.axb : undefined, this.cadTras ? this.cadTras.ext : undefined), n, s, A, 0, 0, this.vueloQ);
    }
    this.empezar(f0, n, false);
  }
  /* Hasta despertar al ayudante. Con `lanzar`, sin esperarlo: devuelve 0 si
     ha ido (lo recoge procesar), y si no, −1 (ya está todo hecho). */
  empezar(f0, n, lanzar, cad) {
    const b = this.bus[0], s = this.ponerSalida(0, 2, n);
    const A = this.aux.length ? this.salidasDeMas(n) : null;
    if (!this.cero || this.cero.length !== n) this.cero = new Float32Array(n);
    const L = b.nc ? b.c[0] : this.cero, R = b.nc > 1 ? b.c[1] : L;
    const nm = this.cola.length > this.cab ? this.empaquetar(f0, n) : 0;
    let np = 0;
    if (this.pend.size) for (const [id, v] of this.pend) { if (np >= PL_MAXPAR) break; this.par[2 * np] = id; this.parF[2 * np + 1] = v; np++; }
    if (!this.ext || this.apagado || this.colgado) { this.soltarCola(nm, false); s[0].set(L); s[1].set(R); this.leer(); return -1; }
    const onAnt = this.onAnt, a = this.anc, t = this.transporte(f0);
    /* la cadena lateral (la entrada 1), si le llega algo */
    const b1 = this.bus[1], la = b1 && b1.nc ? b1.c[0] : null, lb = la ? (b1.nc > 1 ? b1.c[1] : la) : null;
    /* (A2) DORMIR EN SILENCIO (ver PL_DUERME): ¿le llega algo en este bloque? */
    const quieto = PL_DUERME && !this.ob && !this.esAra && !this.P.fuera && !this.vent && !nm && !np
      && a.on === onAnt && !(this.inst && a.on) && b.mudo && (!b1 || b1.mudo);
    if (!quieto) { this.calla = 0; this.dormido = false; }
    else if (this.dormido) { this.callada(); this.leer(); return -1; }
    /* (fase 6, 6-dic-2026) POR DELANTE, MÁS PLAZO: un bloque que va d por
       delante del que suena no hace falta hasta d periodos después. En un
       hilo sin nada al paso (`g.conPaso`, obrero.js), el plugin puede tardar
       hasta d − 1 periodos (como mucho 8) en vez del 60 % de uno: un bloque
       que se le atraganta no se pierde, ni el siguiente («el anterior seguía
       en marcha»). Al paso, como siempre.
       (26-dic-2026) Con el adelanto de mezclar (100 ms o más), hasta la cuarta
       parte de lo que va por delante: con 8 periodos justos, el colchón de 300
       ms no le servía de nada a un plugin a 96 kHz/64 (5 ms). */
    let pz = this.plazo; const G = this.g;
    if (pz && !G.alPaso && !G.conPaso && G.reloj) { const per = G.B / G.sr * 1e6, ad = G.k - Atomics.load(G.reloj, 0); if (ad > 1) pz = Math.round(Math.min(Math.max(pz, (ad - 1) * per), Math.max(8 * per, ad * per / 4))); }
    if (lanzar) {
      /* (A4) los de detrás en la cadena, preparados antes de mandarle el
         bloque a éste (lo pasará al acabar) */
      const m = cad && cad.length > 1 && !la ? this.prepararCadena(cad, f0, n, pz) : 0;
      this.cadTras = m > 1 ? cad[m - 1] : null;
      const r = this.P.enviar(this.ext, this.gen, L, R, n, pz, t, this.midi, nm, this.par, np, la, lb, m > 1);
      if (r === 0) { this.vueloPz = pz; this.vueloA = A; this.vueloQ = quieto; this.soltarEnviado(nm, np); return 0; }
      /* no ha ido: los preparados no van a recibir nada (el addon lo deshace) */
      if (m > 1) { for (let i = 1; i < m; i++) { cad[i].vueloF = -1; cad[i].cadTras = null; } this.cadTras = null; }
      this.acabar(r, n, s, A, nm, np, quieto, L, R); return -1;
    }
    this.acabar(this.P.bloque(this.ext, this.gen, L, R, s[0], s[1], n, pz, t, this.midi, nm, this.par, np, la, lb, A ? this.axb : undefined), n, s, A, nm, np, quieto, L, R);
  }
  /* La posición del transporte en el bloque que empieza en f0 (`tr`). */
  transporte(f0) {
    const a = this.anc, t = this.tr;
    t[0] = a.tempo; t[1] = a.on ? a.ppq + (f0 - a.f) / this.g.sr * a.tempo / 60 : a.ppq; t[3] = a.on;
    if (a.s == null) t[2] = f0;
    else {
      const sr = this.g.sr;
      let pos = a.s * sr + (a.on ? f0 - a.f : 0);
      if (a.on && a.lb != null && a.s < a.lb && pos >= a.lb * sr) pos = a.la * sr + (pos - a.la * sr) % ((a.lb - a.la) * sr);
      t[2] = Math.round(pos);
    }
    this.onAnt = a.on;
    return t;
  }
  /* (A4) Los de detrás de éste en la cadena `cad` (cad[0] es él), hasta el
     primero que no puede o no está enlazado: su bloque preparado (sin el
     audio, que se lo pasa el de delante) y en vuelo. Devuelve cuántos van,
     con él (1: ninguno detrás). */
  prepararCadena(cad, f0, n, pz) {
    const P = this.P;
    let m = 1;
    while (m < cad.length && P.enlazado(cad[m - 1].ext, cad[m].ext) && P.puede(cad[m].ext, cad[m].gen) === 0) m++;
    for (let i = 1; i < m; i++) {
      const y = cad[i];
      y.ponerSalida(0, 2, n);
      const A = y.aux.length ? y.salidasDeMas(n) : null;
      const nm = y.cola.length > y.cab ? y.empaquetar(f0, n) : 0;
      let np = 0;
      if (y.pend.size) for (const [id, v] of y.pend) { if (np >= PL_MAXPAR) break; y.par[2 * np] = id; y.parF[2 * np + 1] = v; np++; }
      P.preparar(y.ext, y.gen, n, y.transporte(f0), y.midi, nm, y.par, np, i < m - 1);
      y.soltarEnviado(nm, np);
      y.calla = 0; y.dormido = false;
      y.vueloF = f0; y.cadPrep = f0; y.vueloR = 0; y.vueloPz = pz; y.vueloA = A; y.vueloQ = false; y.cadTras = cad[m - 1];
    }
    return m;
  }
  /* El MIDI y los parámetros del bloque han llegado al plugin: fuera. */
  soltarEnviado(nm, np) {
    this.soltarCola(nm, true);
    if (np) { if (np >= this.pend.size) this.pend.clear(); else { let k = 0; for (const id of this.pend.keys()) { if (k++ >= np) break; this.pend.delete(id); } } }
  }
  /* Lo de después del bloque (`r`, lo que ha dicho el addon). Recogido tras
     lanzarlo, `nm` y `np` son 0: lo suyo ya salió en soltarEnviado. */
  acabar(r, n, s, A, nm, np, quieto, L, R) {
    const G = this.g;
    if (r === 2 || r === 5) {     // (6-dic) los bloques que no llegan, contados (obrero.js e hilo.js los dicen al cerrar)
      G.plTarde = (G.plTarde || 0) + 1; if (r === 5) G.plSeguia = (G.plSeguia || 0) + 1;
      /* (20-dic-2026) y de quién, para decirlo sonando (plPerdidos) */
      const q = G.plTardeQ || (G.plTardeQ = new Map()); q.set(this.nom, (q.get(this.nom) || 0) + 1);
    }
    if (r === 0 && A) this.repartir(n, s, A);
    if (FUNDIR && !this.P.fuera) this.fundir(r, n, s);
    /* cargando: deja pasar; tarde, de otro nodo, caído o sin ir: calla. Si
       ha caído, el `fin` (con su código o su señal) lo trae leer(): el addon
       lo pone en la cola al ver que el ayudante ha salido. El MIDI del
       bloque ha llegado con 0 y 2; con 5 espera al siguiente; con los demás,
       se tira (cargando, una nota de antes sonaría a destiempo). */
    if (r !== 5) this.soltarCola(nm, r === 0 || r === 2);
    if (np && r !== 1 && r !== 5) { if (np >= this.pend.size) this.pend.clear(); else { let k = 0; for (const id of this.pend.keys()) { if (k++ >= np) break; this.pend.delete(id); } } }
    if (r === 1) { if (L) { s[0].set(L); s[1].set(R); } }
    else if (r === 4 && this.estado !== 'caido') this.estado = 'caido';
    /* EXPORTANDO, UN PLUGIN QUE NO CONTESTA (auditoría, 15-dic-2026): el addon
       espera cada bloque hasta 10 s, y con un plugin colgado la exportación
       tardaba 10 s por bloque, horas. Al primer bloque vencido se para: la
       página da el fallo con su nombre, y lo que queda de la tanda pasa sin él. */
    if (r === 2 && this.P.fuera && !this.colgado) {
      this.colgado = true;
      G.log('plugin ' + this.nom + ': no contesta exportando, se para la exportación');
      G.enviar({ t: 'fallo', e: 'el plugin «' + this.nom + '» no contesta: la exportación se ha parado' });
    }
    /* (A2) quieto y sin sacar nada que se oiga: cuenta; PL_DUERME_S seguidos, duerme */
    if (quieto && r === 0) {
      let m = 0;
      for (let c = 0; c < 2 && m < PL_UMBRAL; c++) { const x = s[c]; for (let i = 0; i < n; i++) { const v = x[i] < 0 ? -x[i] : x[i]; if (v > m) { m = v; if (m >= PL_UMBRAL) break; } } }
      if (m < PL_UMBRAL && A) { const X = this.axb; for (let i = 0; i < X.length; i++) if (X[i] >= PL_UMBRAL || X[i] <= -PL_UMBRAL) { m = 1; break; } }
      if (m >= PL_UMBRAL) this.calla = 0;
      else if ((this.calla += n) >= PL_DUERME_S * this.g.sr) this.dormido = true;
    }
    this.leer();
  }
  /* LO QUE NO LLEGA, FUNDIDO (ver su nota): con el bloque bueno se guarda su
     final; al primero que falta, se apaga desde ahí; al volver, sube. */
  fundir(r, n, s) {
    if (r === 0) {
      if (this.fundido) { this.fundido = false; const m = largoFundido(this.g.sr, n); encender(s[0], m); encender(s[1], m); }
      const q = Math.min(n, this.nFin), o = this.nFin - q;
      for (let c = 0; c < 2; c++) { const f = this.fin[c]; if (o) f.copyWithin(0, q); for (let i = 0; i < q; i++) f[o + i] = s[c][n - q + i]; }
      this.finDe = 1;
    } else if (r !== 1) {
      if (!this.finDe) return;
      this.finDe = 0; this.fundido = true;
      const m = largoFundido(this.g.sr, n);
      for (let c = 0; c < 2; c++) apagarEspejo(s[c], this.fin[c], this.nFin, m);
    } else this.finDe = 0;
  }
  /* Las salidas de más, a cero (las 1…), y el búfer en que el addon deja sus canales seguidos. */
  salidasDeMas(n) {
    if (!this.axb || this.axb.length !== this.naux * n) this.axb = new Float32Array(this.naux * n);
    const o = [];
    for (let k = 0; k < this.aux.length; k++) o.push(this.ponerSalida(1 + k, this.aux[k], n));
    return o;
  }
  /* Cada canal a su salida; los buses de `sumar`, además, a la 0. */
  repartir(n, s, A) {
    const X = this.axb;
    for (let k = 0, c0 = 0; k < this.aux.length; c0 += this.aux[k], k++) {
      const c = this.aux[k], d = A[k], suma = this.sumar.has(k);
      for (let j = 0; j < c; j++) {
        const x = d[j], off = (c0 + j) * n;
        x.set(X.subarray(off, off + n));
        if (!suma) continue;
        if (c === 1) { const a = s[0], b = s[1]; for (let i = 0; i < n; i++) { a[i] += x[i]; b[i] += x[i]; } }
        else { const a = s[j & 1]; for (let i = 0; i < n; i++) a[i] += x[i]; }
      }
    }
  }
  /* Lo que ha contado el ayudante, a la página (cada 16 bloques). */
  leer() {
    if (!this.ext || (++this.k & 15)) return;
    const l = this.P.leer(this.ext);
    for (let i = 0; i < l.length; i++) {
      let d; try { d = JSON.parse(l[i]); } catch (e) { continue; }
      if (d.t === 'listo') this.estado = 'listo';
      if (d.t === 'ventana') this.vent = !!d.v;                // (A2)
      /* (lo vigilado, `vg`, llega a decenas por segundo mientras se mueve la
         Console 1 Fader, y `textos` son 257 cadenas: no van al registro) */
      if (d.t !== 'estado' && d.t !== 'param' && d.t !== 'vg' && d.t !== 'textos') this.g.log('plugin ' + this.nom + ': ' + l[i].slice(0, 300));
      this.g.enviar({ t: 'msg', id: this.id, d });
    }
  }
  /* La página lo ha soltado: el ayudante se cierra si nadie se engancha. */
  alSoltar() { if (this.ext) this.P.soltar(this.ext, this.gen); }
}

/* Los plugins (fase 5), para un hilo del motor: las funciones del addon y
   el ayudante. Sin addon (el banco) o sin ayudante, null. */
function apiPlugins(D) {
  const x = D && D.plugins;
  if (!x || !x.addon || !x.exe) return null;
  try {
    const A = require(x.addon);
    if (typeof A.pluginLanzar !== 'function') return null;
    return { lanzar: A.pluginLanzar, gen: A.pluginGen, bloque: A.pluginBloque, orden: A.pluginOrden, leer: A.pluginLeer,
             /* (A3) las dos mitades de `bloque`; un addon de antes no las tiene */
             enviar: PL_JUNTOS && typeof A.pluginEnviar === 'function' && typeof A.pluginRecoger === 'function' ? A.pluginEnviar : null,
             recoger: A.pluginRecoger,
             /* (A4) la cadena; un addon de antes no la tiene */
             cadena: PL_CADENA && !D.offline && typeof A.pluginPreparar === 'function' && typeof A.pluginSiguiente === 'function',
             preparar: A.pluginPreparar, puede: A.pluginPuede, enlazado: A.pluginEnlazado, siguiente: A.pluginSiguiente,
             soltar: A.pluginSoltar, vivos: A.pluginVivos, tarde: A.pluginTarde, exe: x.exe, fuera: !!D.offline,
             /* (20-dic-2026) lo que tarda el plugin; un addon de antes no lo tiene */
             ns: typeof A.pluginNs === 'function' ? A.pluginNs : null };
  } catch (e) { return null; }
}

const TIPOS = {
  gain: Gain, panner: Panner, splitter: Splitter, merger: Merger, delay: Delay, biquad: Biquad, shaper: Shaper,
  analyser: Analyser, constant: Constante, bufsrc: BufSrc, osc: Osc, worklet: Worklet,
  convolver: Convolver, compressor: Paso, iir: Paso, mstream: Silencio, entrada: Entrada, remoto: Remoto, entradaAparato: EntradaAparato,
  plugin: PluginNodo, grabador: Grabador
};

/* --------------------------------------------------------------- el grafo --- */
/* Los que no se calientan: Pd (su estado vive en WebAssembly, que llega
   aparte), y lo que graba o lee el disco. */
const SIN_CALENTAR = new Set(['pd-proc', 'rec-proc', 'entradas-proc']);
const CAL_NOTAS_B = 48;   // (16-dic-2026) bloques con notas al calentar cada clase: ver calentar()
const MEDIR_CREAR = typeof process !== 'undefined' && process.env && process.env.DAWNING_CREAR_MEDIR === '1';
function resumenCrear(g) {
  if (!MEDIR_CREAR) return '';
  const top = (l, n) => (l || []).slice().sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0] + ' ' + x[1].toFixed(2) + '@' + x[2]).join(', ');
  return 'crear ' + (g.mcCrear || 0).toFixed(1) + ' ms en ' + ((g.mcL || []).length) + ' nodos [' + top(g.mcL, 8) + '] · primeras llamadas ' + (g.mcPrim || 0).toFixed(1) + ' ms [' + top(g.mcPL, 8) + ']';
}
class Grafo {
  /* o: { sr, B, enviar(m), log(texto) } */
  constructor(o) {
    this.sr = o.sr; this.B = o.B; this.enviar = o.enviar || (() => { }); this.log = o.log || (() => { });
    /* (fase 6a) Dormir en silencio: de fábrica sí (`dormir: false`, o
       DAWNING_DORMIR=0, lo apagan; el banco de Chromium no lo tiene). */
    this.dormir = !!SU && o.dormir !== false && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_DORMIR === '0');
    this.perfil = typeof process !== 'undefined' && process.env && process.env.DAWNING_PERFIL === '1' ? new Map() : null;
    this.perfilSuena = this.perfil ? new Map() : null;   // (6c) bloques que no salen a cero, por clase
    /* Lo más que se mira del estado de un procesador para dormirlo (dormir.js):
       en tiempo real, poco (mirar no puede hacer tarde un bloque); al exportar,
       sin plazo, mucho más. */
    this.maxSueno = o.fuera ? 1 << 22 : 1 << 15;
    /* (CONV_PASOS) los IR, a pasos: sólo en la app, en tiempo real */
    this.convPasos = !!o.precalcular && !o.fuera && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_CONV_PASOS === '0');
    /* (6w) MIRAR EN EL HUECO: en tiempo real, lo que no cabe en `maxSueno` se
       mira después del bloque, antes del siguiente (mirarHueco(), la llaman
       hilo.js y obrero.js), con lo que se mira al exportar.
       DAWNING_HUECO_SUENO=0, como antes (no duerme). */
    this.aMirar = !o.fuera && !(typeof process !== 'undefined' && process.env && process.env.DAWNING_HUECO_SUENO === '0') ? [] : null;
    this.maxHueco = 1 << 22; this.huecosSueno = 0; this.msHueco = 0;
    this.nodos = new Map(); this.bufs = new Map(); this.procs = new Map(); this.puertos = new Map(); this.wasm = new Map();
    this.f = 0; this.avisados = new Set();
    /* Las tablas de los osciladores, ahora y no en el hilo de audio (4 ms la
       primera vez en el Mac: un bloque perdido al primer OscillatorNode). */
    if (o.precalcular) for (const t of ['sine', 'square', 'sawtooth', 'triangle']) olaDe(t, o.sr);
    this.dest = new Destino(this, 0, {}); this.nodos.set(0, this.dest);
    this.tirones = new Set();       // los que se procesan aunque no lleguen al destino
    this.entradas = [];             // los canales de entrada del aparato (los pone el hilo)
    /* Multinúcleo (fase 4): las ranuras de memoria compartida, las unidades
       (una pista, o lo de fuera de las pistas) con sus raíces, el orden en
       que este hilo las procesa y el coste medido de cada una. */
    this.verG = 0; this.plVer = -1; this.plL = [];   // (A3) ver plugAdelanto()
    this.ranuras = new Map(); this.unidades = new Map(); this.ordenU = []; this.k = 0; this.espera = 0; this.propias = 0;
    this.limite = 0; this.sinPlazo = false;   // (6f) el plazo del bloque para esperar a las ranuras (esperarRanura)
    this.reloj = null;                        // (6f) en un hilo de trabajo con adelanto, ctl: ctl[0] es el bloque que suena
    this.huecos = 0; this.tardias = 0;        // (6f) lecturas de ranura que callan: el bloque no está en el anillo, o no llegó a tiempo
    this.costes = o.costes || null;  // Float64Array compartido, por unidad (MAXU)
  }
  /* (A3) LOS PLUGINS QUE SE PUEDEN LANZAR POR DELANTE (ver PL_JUNTOS): los
     que, hacia atrás (entradas y parámetros), no llegan a un Remoto ni están
     en un ciclo. Primero los que no tienen otro plugin detrás: así, al lanzar
     uno que sí, el de antes ya va en vuelo. Se recuenta al cambiar la forma. */
  plugAdelanto() {
    if (this.plVer === this.verG) return this.plL;
    this.plVer = this.verG;
    const L = [];
    if (this.plugins && this.plugins.enviar) for (const x of this.nodos.values()) {
      if (!(x instanceof PluginNodo)) continue;
      /* en profundidad, con los que están en la pila: volver a uno es un ciclo */
      const est = new Map([[x, 1]]), pila = [[x, 0]]; let mal = false, d = 0;
      const hijos = y => { const l = []; for (const e of y.ent) for (const c of e) l.push(c.n); for (const k in y.params) for (const c of y.params[k].ent) l.push(c.n); return l; };
      const H = new Map([[x, hijos(x)]]);
      while (pila.length && !mal) {
        const t = pila[pila.length - 1], hs = H.get(t[0]);
        if (t[1] >= hs.length) { est.set(t[0], 2); pila.pop(); continue; }
        const y = hs[t[1]++], e = est.get(y);
        if (e === 1 || y instanceof Remoto) { mal = true; break; }
        if (e === 2) continue;
        if (y instanceof PluginNodo) d++;
        est.set(y, 1); H.set(y, hijos(y)); pila.push([y, 0]);
      }
      if (!mal) L.push([x, d]);
    }
    L.sort((a, b) => a[1] - b[1]);
    return (this.plL = L.map(a => a[0]));
  }
  /* (A3) Lanza los de las unidades que se van a calcular ahora (`ok(u)`). */
  lanzarPlugins(f0, n, ok) {
    const L = this.plugAdelanto(); if (!L.length) return null;
    const C = this.plugins && this.plugins.cadena && this.plugins.enviar ? this.cadenas(L) : false;
    let v = null;
    for (const x of L) {
      if (x.muerto || x.libre || !ok(x.u) || x.vueloF === f0) continue;
      let cad = null;
      if (C && x.cadSig && !x.cadAnt) { cad = [x]; for (let y = x.cadSig; y; y = y.cadSig) cad.push(y); }
      x.adelantar(f0, n, cad);
      if (x.vueloF === f0) {
        (v || (v = [])).push(x);
        if (x.cadTras) for (let y = x.cadSig; y; y = y.cadSig) { if (y.vueloF === f0) v.push(y); if (y === x.cadTras) break; }
      }
    }
    return v;
  }
  /* (A4) LAS CADENAS DE ESTE BLOQUE (ver PL_CADENA): a cada plugin que puede
     ir detrás de otro, el de delante (`cadAnt`) si lo que le llega es justo
     lo que saca aquél, y a aquél éste (`cadSig`). Al ayudante de delante se
     le dice quién va detrás (sólo cuando cambia: `pluginSiguiente`). Al
     cambiar una cadena, al registro. */
  cadenas(L) {
    for (const x of L) { x.cadSig = null; x.cadAnt = null; }
    for (const y of L) {
      if (!y.ext || y.apagado || y.inst || y.esAra || y.ob || y.muerto || y.libre) continue;
      const x = this.delante(y);
      if (!x || x.cadSig || !x.ext || x.apagado || x.esAra || x.ob || x.muerto || x.libre || x.u !== y.u) continue;
      x.cadSig = y; y.cadAnt = x;
    }
    let cambio = false;
    for (const x of L) {
      const q = x.cadSig;
      if (x.ext && q && x.sigPedido !== q) { if (this.plugins.siguiente(x.ext, q.ext)) x.sigPedido = q; cambio = true; }
      if (!x.cadAnt && (x.cadSig ? 1 : 0) !== (x.cadVista ? 1 : 0)) cambio = true;
      x.cadVista = !!x.cadSig;
    }
    if (cambio) {
      const l = [];
      for (const x of L) if (x.cadSig && !x.cadAnt) { const c = [x.nom]; for (let y = x.cadSig; y; y = y.cadSig) c.push(y.nom); l.push(c.join(' → ')); }
      const t = l.join(' | ');
      if (t !== this.cadTexto) { this.cadTexto = t; this.log('cadenas de plugins: ' + (t || 'ninguna')); }
    }
    return true;
  }
  /* (A4) El plugin cuya salida 0 es, tal cual, lo único que le llega a `y`
     (por ganancias fijas a 1; las que están a 0 no cuentan), o null. */
  delante(y) {
    const e1 = y.ent[1];
    if (e1) for (let j = 0; j < e1.length; j++) if (!e1[j].n.muerto) return null;   // con cadena lateral, no
    let l = y.ent[0];
    for (let paso = 0; paso < 16; paso++) {
      let c = null;
      for (let j = 0; j < l.length; j++) {
        const k = l[j], x = k.n;
        if (x.muerto) continue;
        if (x instanceof Gain && gainFijo(x, 0)) continue;
        if (c) return null;
        c = k;
      }
      if (!c) return null;
      const x = c.n;
      if (x instanceof PluginNodo) return c.o === 0 ? x : null;
      if (!(x instanceof Gain) || !gainFijo(x, 1)) return null;
      l = x.ent[0];
    }
    return null;
  }
  /* (A3) Los lanzados que el grafo no ha recogido (no llegaban a nada): se
     recogen aquí, para que el siguiente bloque no los encuentre en marcha. */
  /* (20-dic-2026, prueba con Live: con 96 pistas, los hilos 4–7 al 100–125 %
     y los 1–3 al 60–80 %) LO QUE PESAN LOS PLUGINS, EN EL COSTE DE SU PISTA.
     Un plugin trabaja en su ayudante, en paralelo, y la unidad sólo medía lo
     que esperaba por él: casi nada si lo recogía tarde, mucho si pronto, así
     que el reparto creía ligeras pistas con un Model 77 y las amontonaba. Lo
     que el ayudante tardó en el bloque (`ns`, del addon) se suma a la media
     de su unidad (`costes`: la media es lineal, así que sumar 0,02·ms tras
     el paso de la unidad es la media de lo medido más el plugin). Sólo con
     un addon que lo diga. */
  recogerPlugins(v, f0, n) {
    if (!v) return;
    const C = this.costes, ns = C && this.plugins ? this.plugins.ns : null, nb = this.nb || 1;
    for (const x of v) if (x.vueloF === f0) {
      x.procesar(f0, n);
      if (ns && x.ext && x.u != null) { const t = ns(x.ext) / 1e6 / nb, i = x.u % C.length; if (t > 0 && t < 1e3 && C[i] > 0) C[i] += 0.02 * t; }
    }
  }
  unidad(u) { let U = this.unidades.get(u); if (!U) { U = { tirones: new Set(), raices: new Set(), remotos: new Set(), j: null, noGrande: new Set(), ciclo: false }; this.unidades.set(u, U); } return U; }
  /* (6y) ¿La unidad puede ir con BLOQUES GRANDES? No, con un nodo que no los
     acepta (un plugin, que se abre con el bloque del motor; la entrada del
     aparato), con un ciclo dentro (su latencia es la del bloque: un eco con
     realimentación sonaría más tarde) ni con lo que lee el bloque anterior de
     otro hilo (un ciclo entre hilos). */
  grandeOk(U) {
    if (U.ciclo) return false;
    /* (26-dic) y uno que la página ya no tiene y del que nadie ha tirado hace ocho bloques, tampoco cuenta (sin tirar de él no muere) */
    if (U.noGrande.size) { for (const n of U.noGrande) if (n.muerto || (n.libre && n.f < (U.j - 8) * this.B)) U.noGrande.delete(n); if (U.noGrande.size) return false; }
    for (const n of U.remotos) if (n.retrasado && !n.muerto) return false;
    return true;
  }
  /* (6y) ¿Hay ya un camino de `b` a `a`? (conectar a → b cerraría un ciclo):
     hacia atrás desde `a`, por sus entradas y las de sus parámetros. */
  llegaA(b, a) {
    if (a === b) return true;
    const vistos = new Set([a]), pila = [a];
    while (pila.length) {
      const x = pila.pop();
      const mirar = l => { for (const c of l) { const y = c.n; if (y === b) return true; if (!vistos.has(y)) { vistos.add(y); pila.push(y); } } return false; };
      for (const l of x.ent) if (mirar(l)) return true;
      for (const k in x.params) if (mirar(x.params[k].ent)) return true;
    }
    return false;
  }
  marcarCiclo(a, b) { if (this.llegaA(b, a)) { for (const n of [a, b]) { const U = this.unidades.get(n.u); if (U) U.ciclo = true; } } }
  /* (6-dic-2026) Si la unidad tiene ya, de las otras, todo lo del bloque k
     (sus remotos: el bloque está en la ranura; los que leen el anterior, en
     un ciclo, no cuentan). Sin esperar. */
  lista(U, k) {
    for (const n of U.remotos) {
      if (n.muerto) { U.remotos.delete(n); continue; }
      const r = n.r; if (!r || n.retrasado || r.B !== this.B) continue;
      if (Atomics.load(r.hdr, 0) < k) return false;
    }
    return true;
  }
  /* (6-dic-2026) La trama en que empieza el próximo bloque de la unidad u: el
     suyo (`U.j`, el bloque que le toca, ver renderUnidades()) o, si no lleva
     reloj propio (el hilo 0, un hilo sin adelanto, una unidad aún sin
     calcular), el del grafo. */
  tramaDe(u) { const U = u ? this.unidades.get(u) : null; return U && U.j != null ? (U.j - 1) * this.B : this.f; }
  get ahora() { return this.f / this.sr; }
  error(id, e) { this.enviar({ t: 'error', id, e: String(e && e.stack || e).slice(0, 600) }); }
  /* Evalúa WORKLET_SRC en el ámbito que toca (`evaluar` lo da quien llama:
     vm en Node, eval global en un Worker). */
  cargar(src, evaluar) {
    W.sampleRate = this.sr; W.currentFrame = 0; W.currentTime = 0;
    /* (fase 6a) quién mira el tiempo o el azar (DAWNING_VIGILAR=0, sólo para medir lo que cuesta) */
    { const V = typeof process !== 'undefined' && process.env ? process.env.DAWNING_VIGILAR : '';
      if (SU && (this.dormir ? V !== '0' : V === '2')) SU.vigilarSueno(W); }
    W.registerProcessor = (n, C) => this.procs.set(n, C);
    const g = this;
    W.AudioWorkletProcessor = class AudioWorkletProcessor { constructor() { this.port = W.__puertoNuevo || new PuertoProc(g, -1); } };
    evaluar(src);
    /* (fase 6b) lo que piden las reglas propias de dormir.js (Raids, HarmOSC):
       unas constantes del código, que no son globales */
    if (SU && SU.AYUDA_SUENO && this.dormir) { try { evaluar(SU.AYUDA_SUENO); } catch (e) { globalThis.calla?.(e) } }
    if (this.calentarAlCargar) this.calentar();
  }
  /* CALENTAR LOS PROCESADORES al cargar, antes de que suene nada: uno de cada
     clase, construido y tres veces calculado con ruido, y tirado. Así la
     primera vez de verdad (al abrir el motor, o al reconstruir con una pista
     que cambia de hilo) no paga compilar en frío: medido en el banco, hasta
     17 ms la primera llamada de Maxim, 16 la de Dublay, 35 crear CloudVerb.
     Sin mover nada de lo que suena: `Math.random` y el tiempo, de mentira y
     devueltos como estaban; un puerto que no manda nada. De paso apunta qué
     clases leen el azar o el tiempo al construirse (`alCrear`). */
  calentar() {
    const t0 = performance.now(), B = this.B, M = W.Math || Math;
    const mr = M.random; let azar = 0; M.random = function random() { azar++; return 0.5; };
    const dF = Object.getOwnPropertyDescriptor(W, 'currentFrame'), dT = Object.getOwnPropertyDescriptor(W, 'currentTime');
    let tiempo = 0;
    Object.defineProperty(W, 'currentFrame', { get() { tiempo++; return 0; }, set() { }, configurable: true, enumerable: true });
    Object.defineProperty(W, 'currentTime', { get() { tiempo++; return 0; }, set() { }, configurable: true, enumerable: true });
    const nada = () => { }, oyentes = [], puerto = { postMessage: nada, addEventListener: (t, f) => { if (t === 'message') oyentes.push(f); }, removeEventListener: nada, start: nada, close: nada, onmessage: null };
    const ins = [[new Float32Array(B), new Float32Array(B)]], outs = [[new Float32Array(B), new Float32Array(B)]];
    /* (16-dic-2026) CON NOTAS. Con sólo ruido, lo que hace un instrumento al
       tocar (disparar voces, envolventes, robar una voz, las salidas Drum Aux)
       se compilaba en frío en el primer play, en cada hilo: a 96 kHz/64,
       peakproject sonaba roto unos segundos la primera vez y bien después.
       Ahora, tras el ruido, a cada clase con puerto se le mandan notas como
       las del motor ({t:'on'|'off', f, p, v, id}), las rutas de Drum Aux
       encendidas, y se calcula CAL_NOTAS_B bloques. Un mensaje que una clase no
       entiende lo ignora; es un objeto que se tira, como el del ruido.
       DAWNING_CALENTAR=sinnotas: como antes. */
    const outsN = [outs[0]]; for (let i = 0; i < 32; i++) outsN.push([new Float32Array(B), new Float32Array(B)]);
    const mandar = (p, d) => { const e = { data: d }; try { if (typeof p.port.onmessage === 'function') p.port.onmessage(e); for (const f of oyentes) f(e); } catch (e) { } };
    const PITCH = [36, 38, 42, 46, 49, 51, 60, 64, 67, 72];
    let s = 22222; const ruido = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1) * 0.3;
    this.alCrear = new Map(); let n = 0, lentos = [];
    /* (6j, para medir) DAWNING_CALENTAR=construir: sólo construir; =silencio: las tres llamadas con la entrada a cero. */
    const MODO = typeof process !== 'undefined' && process.env.DAWNING_CALENTAR || '', LLAMAR = MODO !== 'construir', RUIDO = MODO !== 'silencio';
    try {
      for (const [nombre, C] of this.procs) {
        if (SIN_CALENTAR.has(nombre)) continue;
        const tc = performance.now(), a0 = azar, t0c = tiempo;
        let p = null; oyentes.length = 0; puerto.onmessage = null;
        W.__puertoNuevo = puerto;
        try { p = new C({ numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: {}, parameterData: {} }); } catch (e) { p = null; }
        finally { W.__puertoNuevo = null; }
        this.alCrear.set(nombre, { azar: azar > a0, tiempo: tiempo > t0c });
        if (LLAMAR && p && typeof p.process === 'function') {
          const pv = {}; for (const d of C.parameterDescriptors || []) pv[d.name] = new Float32Array([d.defaultValue != null ? d.defaultValue : 0]);
          for (let k = 0; k < 3; k++) {
            for (const c of ins[0]) for (let i = 0; i < B; i++) c[i] = RUIDO ? ruido() : 0;
            try { p.process(ins, outs, pv); } catch (e) { break; }
          }
          if (MODO !== 'sinnotas' && (typeof puerto.onmessage === 'function' || oyentes.length)) {
            for (let i = 0; i < 32; i++) mandar(p, { t: 'ruta', i, on: 1 });
            let id = 0; const tn = performance.now();
            for (let k = 0; k < CAL_NOTAS_B; k++) {
              if (k % 12 === 0) for (const q of PITCH) mandar(p, { t: 'on', f: 0, p: q, v: 70 + (k % 48), id: 'cal' + (++id) });
              if (k % 12 === 8) for (let j = id - PITCH.length + 1; j <= id; j++) mandar(p, { t: 'off', f: 0, id: 'cal' + j });
              for (const c of ins[0]) for (let i = 0; i < B; i++) c[i] = RUIDO ? ruido() : 0;
              try { p.process(ins, outsN, pv); } catch (e) { break; }
              if (performance.now() - tn > 40) break;            // una clase cara no alarga el arranque
            }
          }
        }
        n++; const d = performance.now() - tc; if (d > 5) lentos.push(nombre + ' ' + d.toFixed(0));
      }
    } finally {
      M.random = mr;
      if (dF) Object.defineProperty(W, 'currentFrame', dF); else delete W.currentFrame;
      if (dT) Object.defineProperty(W, 'currentTime', dT); else delete W.currentTime;
      W.currentFrame = 0; W.currentTime = 0;
    }
    this.log('calentar' + (MODO && MODO !== '1' ? ' (' + MODO + ')' : '') + ': ' + n + ' procesadores en ' + (performance.now() - t0).toFixed(0) + ' ms' + (lentos.length ? ' (los de más de 5 ms: ' + lentos.join(', ') + ')' : ''));
  }
  orden(m) {
    if (FORMA.has(m.o)) this.verG++;     // (A3) cambia la forma: los plugins que se pueden lanzar por delante, a recontar
    switch (m.o) {
      case 'nodo': {
        const C = TIPOS[m.tipo];
        if (!C) { this.avisar('tipo ' + m.tipo); return; }
        if (C === Paso) this.avisar(m.tipo + ' (deja pasar)');
        if (m.tipo === 'mstream') this.avisar('mstream (calla)');
        if (m.wz && m.opts) m.opts = conFichas(this, m.opts);   // (6-dic-2026) devuelve una copia: el mensaje no se toca
        let n; const tC0 = MEDIR_CREAR ? performance.now() : 0, fG = this.f;
        this.f = this.tramaDe(m.u | 0);      // (6-dic) el reloj de su unidad, para lo que lo mire al nacer (el grabador)
        try { n = C === Paso ? new Paso(this, m.id, 1, 1, m.opts || {}) : new C(this, m.id, m.opts || {}); }
        catch (e) { this.error(m.id, e); n = new Paso(this, m.id, 1, 1, {}); }
        finally { this.f = fG; }
        if (MEDIR_CREAR) { const d = performance.now() - tC0; this.mcCrear = (this.mcCrear || 0) + d; (this.mcL || (this.mcL = [])).push([(n.nombreProc || m.tipo), d, this.k]); }
        this.nodos.set(m.id, n); n.u = m.u | 0;
        if (n instanceof Remoto) this.unidad(n.u).remotos.add(n);     // (6-dic) lo que lee de otras unidades (ver lista())
        if ((n instanceof PluginNodo && (!PL_GRANDE || n.ob)) || n instanceof Entrada || n instanceof EntradaAparato) this.unidad(n.u).noGrande.add(n);   // (6y) ver grandeOk(); (R2) un plugin, ya sí
        if (m.tipo === 'analyser' || m.tipo === 'grabador' || (m.tipo === 'worklet' && n.nOut === 0)) { this.tirones.add(n); this.unidad(n.u).tirones.add(n); }
        break;
      }
      case 'lote': for (const x of m.l) this.orden(x); break;
      /* Multinúcleo: lo manda el reparto (reparto.js). */
      case 'ranura': if (!this.ranuras.has(m.ranura)) { const r = abrirRanura(m.sab, this.B); r.idx = m.ranura; this.ranuras.set(m.ranura, r); } break;   // (6-dic) la de este mismo hilo ya está (`exportar` va antes)
      case 'raiz': { const n = this.nodos.get(m.id); if (n) this.unidad(n.u).raices.add(n); break; }
      case 'noraiz': { const n = this.nodos.get(m.id); if (n) this.unidad(n.u).raices.delete(n); break; }
      case 'exportar': { const n = this.nodos.get(m.id); if (!n) return; const r = this.ranuras.get(m.ranura) || abrirRanura(m.sab, this.B); this.ranuras.set(m.ranura, r);
        r.propia = true; r.idx = m.ranura;     // (6-dic) la llena este hilo (ver Remoto)
        (n.exp || (n.exp = [])).push({ o: m.sal | 0, r });
        /* (6f) Lo que este hilo ya ha calculado (hasta el bloque `k`) no va a
           estar en esta ranura: si va por delante, quien la lea por esos
           bloques no tiene que esperar, ve el hueco y calla (la marca del
           anillo no casa). Sin adelanto nadie pide bloques tan atrás. */
        /* (6-dic) Con un reloj por unidad, lo calculado es lo de SU unidad. */
        { const U = this.unidades.get(n.u), kh = U && U.j != null ? U.j - 1 : this.k;
          if (kh > 0 && Atomics.load(r.hdr, 0) < kh) { Atomics.store(r.hdr, 0, kh); Atomics.notify(r.hdr, 0); } }
        break; }
      case 'noexportar': { const r = this.ranuras.get(m.ranura), n = this.nodos.get(m.id); this.ranuras.delete(m.ranura);     // (26-dic) ya no la lee nadie: su memoria, fuera, aunque el nodo ya no esté
        if (!n || !n.exp) return; n.exp = n.exp.filter(x => x.r !== r); if (!n.exp.length) n.exp = null; break; }
      case 'unidades': this.ordenU = m.l; for (const u of m.l) this.unidad(u); break;
      case 'con': { const a = this.nodos.get(m.de), b = this.nodos.get(m.a); if (!a || !b) return;
        const l = b.ent[m.ent || 0]; if (!l) return;
        if (this.Bmax && !(a instanceof Remoto)) this.marcarCiclo(a, b);     // (6y) ver grandeOk()
        if (!l.some(c => c.n === a && c.o === (m.sal || 0))) l.push({ n: a, o: m.sal || 0 }); break; }
      case 'conP': { const a = this.nodos.get(m.de), b = this.nodos.get(m.a); if (!a || !b || !b.params[m.p]) return;
        if (this.Bmax && !(a instanceof Remoto)) this.marcarCiclo(a, b);
        const l = b.params[m.p].ent; if (!l.some(c => c.n === a && c.o === (m.sal || 0))) l.push({ n: a, o: m.sal || 0 }); break; }
      case 'des': {
        /* disconnect(): todo lo que sale de `de`; con `a`, sólo hacia ese nodo
           (sus entradas, o la `ent`); con `p`, sólo hacia ese parámetro de `a`. */
        const a = this.nodos.get(m.de); if (!a) return;
        const quita = l => l.filter(c => !(c.n === a && (m.sal == null || c.o === m.sal)));
        for (const b of this.nodos.values()) {
          if (m.a != null && b.id !== m.a) continue;
          if (m.p != null) { if (b.params[m.p]) b.params[m.p].ent = quita(b.params[m.p].ent); continue; }
          for (let i = 0; i < b.ent.length; i++) if (m.ent == null || i === m.ent) b.ent[i] = quita(b.ent[i]);
          if (m.a == null) for (const k in b.params) b.params[k].ent = quita(b.params[k].ent);
        }
        break;
      }
      /* (6-dic) «Ahora», para un parámetro, es el bloque que toca calcular a su unidad (`U.j`, obrero.js). */
      case 'p': { const n = this.nodos.get(m.id); const p = n && n.params[m.p]; if (p) { const f = this.tramaDe(n.u); p.evento(m.ev, f / this.sr, f, this.sr); } break; }
      case 'prop': { const n = this.nodos.get(m.id); if (!n) return;
        if (m.k === 'channelCount') n.cc = m.v; else if (m.k === 'channelCountMode') n.ccm = m.v; else if (m.k === 'channelInterpretation') n.ci = m.v;
        else n.prop(m.k, m.v); break; }
      case 'start': { const n = this.nodos.get(m.id); if (!n) return; if (n.arrancar) n.arrancar(m.when, m.offset, m.dur); else n.ini = m.when; break; }
      case 'stop': { const n = this.nodos.get(m.id); if (n) n.fin = m.when; break; }
      case 'msg': { const n = this.nodos.get(m.id); if (n && n.puerto) n.puerto.recibir(m.wz ? conFichas(this, m.d) : m.pt ? conPuertos(this, m.d) : (m.d && m.d.t === 'buf' && m.d.ref != null && !m.d.ch) ? bufDeRef(this, m.d) : m.d); break; }
      case 'wasm': this.wasm.set(m.id, m.mod); break;
      case 'pmsg': { const p = this.puertos.get(m.id); if (p) p.recibir(m.d); break; }
      case 'pcerrar': this.puertos.delete(m.id); break;
      case 'buf': this.bufs.set(m.id, { c: m.c, sr: m.sr }); break;
      case 'bufFuera': this.bufs.delete(m.id); break;
      /* EL AUDIO GRANDE, POR TROZOS: lo junta motor.js (juntar() en lanzar.js);
         si llegan aquí (el banco), se juntan aquí. */
      case 'bufTrozo': {
        const T = this.trozos || (this.trozos = new Map());
        let j = T.get(m.id);
        if (!j) { j = { c: [], falta: m.n * m.nc }; for (let k = 0; k < m.nc; k++) j.c.push(new Float32Array(m.n)); T.set(m.id, j); }
        j.c[m.k].set(m.d, m.de); j.falta -= m.d.length;
        if (j.falta <= 0) { T.delete(m.id); this.bufs.set(m.id, { c: j.c, sr: m.sr }); }
        break;
      }
      /* La página ya no lo tiene: se olvida su número y, cuando ya no pueda
         sonar, sus destinos lo sueltan (`muerto`, en Nodo.tirar). */
      case 'libre': { const n = this.nodos.get(m.id); if (!n) return; this.nodos.delete(m.id); this.tirones.delete(n); n.libre = true; if (n.alSoltar) n.alSoltar();
        const U = this.unidades.get(n.u); if (U) U.tirones.delete(n);
        /* (26-dic-2026, el registro de su prueba con 200 pistas a 128) UN
           REMOTO QUE SE VA DEJA DE CONTAR EN EL ACTO. Sólo se quitaba de lo
           que su unidad espera (lista()) al morir, y para morir alguien tenía
           que tirar de él; pero antes de soltarlo ya se le ha desconectado
           (dejarRemoto() en reparto.js), así que no moría nunca. Una unidad
           que sigue mientras las de detrás se rehacen (el máster, un grupo)
           esperaba para siempre la ranura de una pista que ya no existe: por
           delante no podía calcular nada y se quedaba al paso, a merced de lo
           que tardaran los bloques grandes de su hilo (uno de cada cuatro
           bloques, tarde). Y su ranura, que ya no llena nadie, fuera: si
           alguien aún tirase de él, calla sin esperar. La memoria de la
           ranura se suelta con él, salvo que la llene este mismo hilo
           (`propia`: esa la suelta `noexportar`). */
        if (n instanceof Remoto) { if (U) U.remotos.delete(n); const r = n.r; n.r = null; if (r && !r.propia && this.ranuras.get(r.idx) === r) this.ranuras.delete(r.idx); }
        break; }
      case 'ver': { const n = this.nodos.get(m.id); if (n && n.foto) this.enviar({ t: 'foto', id: m.id, d: n.foto() }); break; }
      /* Los plugins que siguen en el proyecto (fase 5): los demás ayudantes se cierran. */
      case 'pluginsVivos': if (this.plugins) this.plugins.vivos((m.l || []).map(String)); break;
    }
  }
  avisar(q) { if (!this.avisados.has(q)) { this.avisados.add(q); this.enviar({ t: 'aviso', q }); } }
  /* (fase 6a) Los procesadores de este grafo que duermen ahora, de cuántos. */
  /* (6w) Las miradas apuntadas en este bloque (dormir.js, Sueno.hueco), hasta
     `limite` (ms de performance.now()). Las que no caben se pierden: el
     procesador vuelve a apuntarla más adelante. */
  mirarHueco(limite) {
    const l = this.aMirar; if (!l || !l.length) return 0;
    const t0 = performance.now(); let k = 0;
    for (let i = 0; i < l.length; i++) {
      const S = l[i];
      if (performance.now() >= limite) { S.enCola = false; continue; }     // (su mirada se pierde: saltar() la quita)
      try { S.hueco(limite, !!(S.nodo && S.nodo.msgNuevo)); k++; } catch (e) { S.no = true; S.pend = 0; this.avisar('dormir · ' + S.nombre + ' deja de dormir: ' + String(e).slice(0, 160)); }
    }
    l.length = 0; this.huecosSueno += k; this.msHueco += performance.now() - t0;
    return k;
  }
  /* (20-dic-2026, prueba con Live: «algunos enganches ocasionales, muy
     sutiles» sin un solo bloque lento) LOS BLOQUES DE PLUGIN PERDIDOS,
     SONANDO: un plugin que no acaba en su plazo calla ese bloque, y eso sólo
     salía al cerrar el motor. Ahora, cada 2 s (cada 10 s después de los diez
     primeros avisos), cuántos ha perdido este hilo y de qué plugins. Lo llama
     el hilo (obrero.js, hilo.js) entre bloque y bloque; sin pérdidas, nada. */
  plPerdidos(ahora) {
    const n = this.plTarde || 0, s5 = this.plSeguia || 0;
    const P = this.plInf || (this.plInf = { t: ahora, n, s5, k: 0 });
    if (ahora - P.t < (P.k < 10 ? 2000 : 10000)) return null;
    const d = n - P.n, d5 = s5 - P.s5, dt = (ahora - P.t) / 1000, q = this.plTardeQ;
    P.t = ahora; P.n = n; P.s5 = s5;
    if (!(d > 0)) { if (q) q.clear(); return null; }
    P.k++;
    const l = q ? [...q].sort((a, b) => b[1] - a[1]) : [];
    if (q) q.clear();
    return 'plugins: ' + d + ' bloques perdidos en ' + dt.toFixed(0) + ' s (fuera de plazo, callan' + (d5 ? '; ' + d5 + ' con el anterior aún en marcha' : '') + ')'
      + (l.length ? ' · ' + l.slice(0, 6).map(([k, v]) => k + ' ' + v).join(', ') + (l.length > 6 ? ' y ' + (l.length - 6) + ' más' : '') : '');
  }
  sueno() {
    let d = 0, t = 0; const l = [], pr = new Map();
    for (const n of this.nodos.values()) if (n.sueno) { const S = n.sueno; t++; if (S.dormido) d++; if (S.pasadas) l.push(S.nombre + ' ' + S.pasadas + '/' + S.msPasadas.toFixed(0) + 'ms');
      if (S.R) { const x = pr.get(S.nombre) || [0, 0, 0]; x[0]++; x[1] += S.nd; x[2] += S.n; pr.set(S.nombre, x); } }
    /* (6b) los de regla propia: cuántos, y la parte de sus bloques dormida */
    const propias = [...pr].map(([k, x]) => k + ' ×' + x[0] + ' ' + (x[2] ? (100 * x[1] / x[2]).toFixed(0) : 0) + ' %').join(', ');
    /* (6d) los despiertos, con lo último que les impidió dormir */
    const porque = []; for (const n of this.nodos.values()) { const S = n.sueno; if (S && !S.dormido && !S.no && S.motivo) porque.push(S.nombre + ': ' + S.motivo); }
    return { d, t, huellas: l.join(' '), propias, porque: porque.slice(0, 12).join(' · ') };
  }
  /* Un bloque en un hilo del motor multinúcleo (fase 4): las unidades de este
     hilo en el orden del reparto (las de las que dependen otras antes), cada
     una con sus raíces (lo que sale de la unidad, lo que se procesa aunque
     no llegue a ninguna parte) y, en el hilo 0, el destino al final. `k` es
     el número de bloque, el mismo en todos los hilos. Mide lo que tarda cada
     unidad, sin lo que espera a otros hilos. */
  renderHilo(k, conDestino) {
    const n = this.B, f0 = this.f, C = this.costes;
    this.k = k; this.nb = 1;
    W.currentFrame = f0; W.currentTime = f0 / this.sr;
    const V = this.plL.length || this.plVer !== this.verG ? this.lanzarPlugins(f0, n, conDestino ? () => true : u => this.ordenU.includes(u)) : null;
    for (const u of this.ordenU) {
      const U = this.unidades.get(u); if (!U) continue;
      const t0 = performance.now(), e0 = this.espera;
      for (const t of U.tirones) t.tirar(f0, n);
      for (const r of U.raices) r.tirar(f0, n);
      if (C) { const d = performance.now() - t0 - (this.espera - e0), i = u % C.length; C[i] = C[i] ? 0.98 * C[i] + 0.02 * d : d; }
    }
    if (conDestino) {
      /* El destino y lo que cuelga de él sin ser de otra unidad: la unidad 0. */
      const t0 = performance.now(), e0 = this.espera;
      this.dest.tirar(f0, n);
      if (C) { const d = performance.now() - t0 - (this.espera - e0); C[0] = C[0] ? 0.98 * C[0] + 0.02 * d : d; }
    }
    this.recogerPlugins(V, f0, n);
    this.f += n;
    const b = this.dest.bus[0];
    return { c: b.c, nc: b.nc };
  }
  /* (fase 6, 6-dic-2026) EL BLOQUE k DE ALGUNAS UNIDADES (`us`, en el orden
     del reparto), cada una con su reloj (`U.j`, el próximo bloque que le
     toca): en un hilo de trabajo con el adelanto, las unidades al paso van
     por el bloque que suena y las demás por delante (obrero.js). Las
     conexiones entre unidades pasan todas por ranuras (RELOJ_UNIDAD en
     reparto.js), así que ningún nodo es de dos relojes. `alPaso`: es el
     bloque que suena (esperarRanura gira antes de dormir).
     POR DELANTE, SIN ESPERAR: un bloque que aún no suena no espera a otro
     hilo. Una unidad a la que le falta algo de otra (lista()) se deja para
     la vuelta siguiente, y con ella lo que cuelga de ella en este hilo (su
     ranura, propia, tampoco tiene el bloque). Si esperara, dos hilos se
     podían quedar esperándose: éste, por delante, a una unidad del otro, y
     el otro, al paso, a una unidad de éste que va detrás en la cola (en el
     banco, con DAWNING_SIN_PLAZO, para siempre; en la app, 250 ms). Al paso
     sí se espera: todos van por el mismo bloque y por niveles, sin ciclos.
     Devuelve cuántas ha calculado.
     (6y) LOS BLOQUES GRANDES: con nb > 1, los bloques k … k+nb−1 de una
     vez (nb·B muestras), como los calcula Reaper por delante. Cada unidad
     tiene que tener ya lo de las otras hasta el último (lista()). El coste
     se apunta por bloque del motor. */
  renderUnidades(k, us, alPaso, nb) {
    nb = nb > 1 ? nb : 1;
    const B = this.B, n = B * nb, f0 = (k - 1) * B, C = this.costes;
    this.k = k; this.nb = nb; this.f = f0; this.alPaso = !!alPaso;
    W.currentFrame = f0; W.currentTime = f0 / this.sr;
    let hechas = 0, V = null;
    const PF = this.perfil && CPUH ? this.perfil : null; let c0 = PF ? CPUH() : 0;    // (11-dic) DAWNING_PERFIL=1: la CPU de cada parte
    if ((nb === 1 || PL_GRANDE) && (this.plL.length || this.plVer !== this.verG)) {
      const si = new Set();
      for (const u of us) { const U = this.unidades.get(u); if (U && (alPaso || this.lista(U, k + nb - 1))) si.add(u); }
      if (si.size) V = this.lanzarPlugins(f0, n, u => si.has(u));
    }
    if (PF) { const c = CPUH(); PF.set('cpu: lanzar', (PF.get('cpu: lanzar') || 0) + (c - c0) / 1000); c0 = c; }
    for (const u of us) {
      const U = this.unidades.get(u); if (!U) continue;
      if (!alPaso && !this.lista(U, k + nb - 1)) continue;
      U.j = k + nb; hechas++;
      const t0 = performance.now(), e0 = this.espera;
      for (const t of U.tirones) t.tirar(f0, n);
      for (const r of U.raices) r.tirar(f0, n);
      if (C) { const d = (performance.now() - t0 - (this.espera - e0)) / nb, i = u % C.length; C[i] = C[i] ? 0.98 * C[i] + 0.02 * d : d; }
    }
    if (PF) { const c = CPUH(); PF.set('cpu: nodos', (PF.get('cpu: nodos') || 0) + (c - c0) / 1000); c0 = c; }
    this.recogerPlugins(V, f0, n);
    if (PF) { const c = CPUH(); PF.set('cpu: recoger', (PF.get('cpu: recoger') || 0) + (c - c0) / 1000); }
    this.f = f0 + n; this.nb = 1;
    return hechas;
  }
  /* Un bloque: devuelve los canales del destino (el número es el suyo). */
  render() {
    const n = this.B, f0 = this.f;
    this.nb = 1;
    W.currentFrame = f0; W.currentTime = f0 / this.sr;
    const V = this.plL.length || this.plVer !== this.verG ? this.lanzarPlugins(f0, n, () => true) : null;
    for (const t of this.tirones) t.tirar(f0, n);
    this.dest.tirar(f0, n);
    this.recogerPlugins(V, f0, n);
    this.f += n;
    const b = this.dest.bus[0];
    return { c: b.c, nc: b.nc };
  }
}

/* (6j) RECOGER LA BASURA ANTES DE SONAR. Calentar (65 procesadores en cada
   hilo, con sus búferes) y cargar el proyecto dejan mucha basura, y con
   `--single-threaded-gc` (motor.js) la recogida grande la hace el propio hilo,
   sin ayudantes: medido en el banco al ritmo del aparato, pausas en el hilo 0
   a los 5–7 s de tangerine (varios bloques cortados seguidos), que sin
   calentar no salían. Se fuerza una antes de sonar (hilo.js, antes de
   «listo»; obrero.js, al contestar `sincro`), cuando aún no corta nada. `gc`
   no está en el ámbito: se saca con --expose-gc y un contexto nuevo.
   Devuelve lo que ha tardado (−1 si no se ha podido). DAWNING_RECOGER=0 lo
   apaga. */
let gcF = null;
/* (11-dic-2026) la CPU de este hilo, en µs (DAWNING_PERFIL=1) */
const CPUH = typeof process !== 'undefined' && process.threadCpuUsage ? () => { const u = process.threadCpuUsage(); return u.user + u.system; } : null;
function recoger() {
  if (typeof process === 'undefined' || process.env.DAWNING_RECOGER === '0') return -1;
  try { if (!gcF) { require('v8').setFlagsFromString('--expose-gc'); gcF = require('vm').runInNewContext('gc'); } const t = performance.now(); gcF(); return performance.now() - t; }
  catch (e) { return -1; }
}
G.Grafo = Grafo;
G.resumenCrear = resumenCrear;
G.recoger = recoger;
G.Param = Param;
G.nuevaRanura = nuevaRanura;
G.apiPlugins = apiPlugins;
})(typeof module !== 'undefined' && module.exports ? module.exports : self);
