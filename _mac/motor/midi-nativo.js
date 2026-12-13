/* ============================================================================
   DAWning para Mac · el MIDI de entrada, en el motor (6y, 8-dic-2026;
   `claude/midi-nativo.md`, la C)

   Una tecla iba de CoreMIDI a Chromium, de Chromium al hilo principal de la
   página y de la página al motor. Con la interfaz ocupada la página la veía
   tarde, y desde 6h (MIDI · LA MARCA DE CADA GOLPE) la nota suena a una
   distancia fija del golpe sólo si la página la ve dentro del margen: con un
   bloqueo más largo, tarde (cola 288). Ahora el motor lee CoreMIDI él mismo
   (el addon, midi.rs: la llamada de lectura de CoreMIDI deja cada mensaje de
   canal, con su marca, en un anillo de memoria compartida) y el hilo 0, en
   cada bloque, antes de mandar las órdenes a los demás hilos, lo lee aquí y
   toca las notas del instrumento de la pista armada, sin pasar por la
   página. La página lo sigue viendo todo por Web MIDI (graba, el MIDI Scout,
   la expresión, los mapeos): sólo deja de tocar ella las notas de las
   fuentes que el motor ha confirmado (`midiNativo`).

   LAS RUTAS (`{o:'midiRutas', l}`, de la página; motor.js pone a cada una su
   `fuente`, el uniqueID de CoreMIDI): [{ fid, fuente, ch (-1: todos), nodo
   (el del instrumento: su worklet entiende {t:'on'|'off'|'sus'}), excl
   (lo que tiene un mapeo y es de la página: 'n<canal>:<nota>' y
   'c<canal>:<cc>') }]. Sólo van las notas (0x80/0x90), el pedal (CC64) y el
   pánico del teclado (CC120/123); lo demás lo sigue haciendo la página.

   CUÁNDO SUENA. La llamada de Core Audio de cada bloque apunta en el reloj
   (`registrarReloj`, [6]) la hora a la que empezó, T. Lo que llega entre
   una llamada y la siguiente se reparte igual dentro del bloque siguiente:
   un golpe de hace `e` segundos suena en f0 + B − e·sr (f0, la primera trama
   del bloque que se calcula ahora). La distancia del golpe a lo que suena es
   siempre la misma (un bloque más lo que tarda en salir), sin el baile de
   hasta un bloque que tendría tocarlo «ya». Lo que llega más tarde que eso
   (más de un bloque de edad: el hilo 0 iba retrasado), en f0, y se cuenta
   (`tarde`). Con un addon sin la hora de la llamada, en f0.
   DAWNING_MIDI_MARGEN_MS añade margen (pruebas).

   LAS VOCES VIVAS van por fuente, canal y nota, y apuntan a qué nodo fueron:
   la nota se suelta donde sonó aunque la ruta haya cambiado. Un segundo
   Note-On de una voz viva la cierra antes (como la página). El pedal, por
   nodo: pisado, lo que se suelta sigue sonando hasta levantarlo.
   ========================================================================== */
'use strict';

class MidiNativo {
  /* o: { sr, B, reloj (el SharedArrayBuffer del reloj del motor), mandar
     (una orden al grafo: {o:'msg', id, d}), enviar (a la página), log } */
  constructor(o) {
    this.sr = o.sr; this.B = o.B;
    this.mandar = o.mandar; this.enviar = o.enviar || (() => { }); this.log = o.log || (() => { });
    this.rf = o.reloj ? new Float64Array(o.reloj) : null; this.ri = o.reloj ? new Int32Array(o.reloj) : null;
    this.rl = new Float64Array(8);
    this.margen = Math.max(0, Math.round((+o.margenMs || 0) * this.sr / 1000));
    this.anillo = null; this.cab = null; this.i32 = null; this.N = 0; this.r = 0;
    this.rutas = new Map();     // fuente → [{ ch, nodo, excl }]
    this.vivas = new Map();     // 'fuente|canal|nota' → { nodo, id, suelta }
    this.pie = new Map();       // nodo → el pedal pisado
    this.n = 0;
    this.est = { mensajes: 0, notas: 0, tarde: 0, perdidos: 0, sinRuta: 0 };
  }
  ponerAnillo(sab) {
    this.anillo = new Float64Array(sab); this.cab = new Uint32Array(sab, 0, 4); this.i32 = new Int32Array(sab);
    this.N = Atomics.load(this.cab, 1) || ((this.anillo.length - 2) >> 1);
    this.r = Atomics.load(this.cab, 0);      // lo de antes de llegar, no
  }
  ponerRutas(l) {
    this.rutas = new Map();
    const ok = [];
    for (const x of l || []) {
      if (!x || !(x.nodo > 0) || x.fuente == null) continue;
      const r = { ch: x.ch == null ? -1 : x.ch | 0, nodo: x.nodo, excl: new Set(x.excl || []) };
      const a = this.rutas.get(x.fuente | 0);
      if (a) a.push(r); else this.rutas.set(x.fuente | 0, [r]);
      ok.push([x.fid, x.nodo]);
    }
    /* A la página, lo que ya toca el motor: ella deja de tocarlo. */
    this.enviar({ t: 'midiNativo', ok: !!this.anillo, l: ok });
  }
  ruta(fuente, ch) {
    const a = this.rutas.get(fuente);
    if (!a) return null;
    for (let i = 0; i < a.length; i++) if (a[i].ch < 0 || a[i].ch === ch) return a[i];
    return null;
  }
  /* La hora (ns) a la que empezó la llamada de este bloque, o 0. */
  horaLlamada() {
    const ci = this.ri, cf = this.rf, d = this.rl;
    if (!ci) return 0;
    for (let t = 0; t < 16; t++) {
      const s1 = Atomics.load(ci, 0);
      if (s1 & 1) continue;
      d[6] = cf[6];
      if (Atomics.load(ci, 0) === s1) return d[6] > 0 ? d[6] : 0;
    }
    return 0;
  }
  /* La trama de un golpe de `ns` (ver CUÁNDO SUENA). */
  trama(f0, T, ns) {
    if (!(T > 0) || !(ns > 0)) return f0;
    let f = f0 + this.B + this.margen + Math.round((ns - T) * this.sr / 1e9);
    if (f < f0) { f = f0; this.est.tarde++; }
    const tope = f0 + 3 * this.B + this.margen;       // un reloj raro no deja la nota para luego
    return f > tope ? tope : f;
  }
  /* En cada bloque, antes de mandar las órdenes a los hilos: lo que haya. */
  bloque(f0) {
    if (!this.anillo) return 0;
    const w = Atomics.load(this.cab, 0);
    let pend = (w - this.r) >>> 0;
    if (!pend) return 0;
    if (pend > this.N) { this.est.perdidos += pend - this.N; this.r = (w - this.N) >>> 0; pend = this.N; }
    const T = this.horaLlamada(), A = this.anillo, I = this.i32;
    for (let k = 0; k < pend; k++) {
      const i = ((this.r + k) >>> 0) % this.N, j = 2 + 2 * i;
      this.uno(f0, T, A[j], I[2 * (j + 1)], I[2 * (j + 1) + 1]);
    }
    this.r = w;
    this.est.mensajes += pend;
    return pend;
  }
  /* Con el contexto parado: lo que haya, fuera, sin tocarlo. */
  saltar() { if (this.anillo) this.r = Atomics.load(this.cab, 0); }
  off(v, f) { this.mandar({ o: 'msg', id: v.nodo, d: { t: 'off', f, id: v.id } }); }
  uno(f0, T, ns, fuente, msg) {
    const st = msg & 0xff, d1 = (msg >>> 8) & 0x7f, d2 = (msg >>> 16) & 0x7f, cmd = st & 0xf0, ch = st & 15;
    if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
      const k = fuente + '|' + ch + '|' + d1, v = this.vivas.get(k);
      if (!v || v.suelta) return;
      if (this.pie.get(v.nodo)) { v.suelta = true; return; }
      this.vivas.delete(k); this.off(v, this.trama(f0, T, ns));
      return;
    }
    const ru = this.ruta(fuente, ch);
    if (cmd === 0x90) {
      if (!ru) { this.est.sinRuta++; return; }
      if (ru.excl.size && ru.excl.has('n' + ch + ':' + d1)) return;
      const k = fuente + '|' + ch + '|' + d1, f = this.trama(f0, T, ns), ant = this.vivas.get(k);
      if (ant) { this.vivas.delete(k); this.off(ant, f); }
      const id = 'M' + (++this.n);
      this.mandar({ o: 'msg', id: ru.nodo, d: { t: 'on', f, p: d1, v: d2, id } });
      this.vivas.set(k, { nodo: ru.nodo, id, suelta: false });
      this.est.notas++;
      return;
    }
    if (cmd !== 0xB0 || !ru) return;
    if (d1 === 64) {
      if (ru.excl.size && ru.excl.has('c' + ch + ':64')) return;
      const f = this.trama(f0, T, ns), abajo = d2 >= 64, antes = !!this.pie.get(ru.nodo);
      this.mandar({ o: 'msg', id: ru.nodo, d: { t: 'sus', v: d2 / 127, f } });
      this.pie.set(ru.nodo, abajo);
      if (antes && !abajo) for (const [k, v] of this.vivas) if (v.nodo === ru.nodo && v.suelta) { this.vivas.delete(k); this.off(v, f); }
    } else if (d1 === 120 || d1 === 123) {
      if (ru.excl.size && ru.excl.has('c' + ch + ':' + d1)) return;
      const f = this.trama(f0, T, ns), pre = fuente + '|' + ch + '|';
      for (const [k, v] of this.vivas) if (k.startsWith(pre)) { this.vivas.delete(k); this.off(v, f); }
    }
  }
  resumen() { return Object.assign({ vivas: this.vivas.size, rutas: this.rutas.size }, this.est); }
}

module.exports = { MidiNativo };
