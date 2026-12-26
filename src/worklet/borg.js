/* ==========================================================================
   BORG · EL MOTOR · el de setBfree, compilado
   Copyright 2003-2004 Fredrik Kilander, 2008-2018 Robin Gareus, 2010 Ken
   Restivo y 2012 Will Panther — de setBfree (github.com/pantherb/setBfree,
   commit 39a2106), GPL-2.0 o posterior.
   Copyright 2026 Labsubs — el envoltorio (GPL-3.0-only). El código fuente
   de todo lo que va en el binario y cómo se compila están en
   `_fuentes/borg-wasm/`, con su LEEME.
   Qué es: el órgano de setBfree sin tocar —91 ruedas fónicas con su
   diafonía, los tiradores de los tres manuales, la percusión, el vibrato y
   coro de exploración, el previo con su saturación, la reverb y el altavoz
   giratorio con bocina y tambor— en WebAssembly. Lo único cambiado: dos
   llamadas a libm del altavoz (fmodf y roundf), por cuentas que dan lo mismo
   bit a bit.
   LA MATRIZ: tres LFOs y ocho ranuras, las de Raids (MATRIZ DE LOS MOTORES
   COMPILADOS), por encima del motor: en cada bloque mueve los mandos de
   tiempo real desde donde los deja el panel (`base`) —la expresión, el
   previo, la reverb, los tiradores del superior, la velocidad del
   altavoz— y la ganancia. El órgano no tiene voces: todo es de todo el
   instrumento y lee la última nota. Los tiradores van a pasos, los nueve
   de un tirador.
   CÓMO SUENA AQUÍ:
     · a la frecuencia del contexto, por bloques de 128 (los del motor); una
       nota o un cambio entran al principio del bloque más cercano (1,3 ms a
       48 kHz), como en el original;
     · los mandos de tiempo real (tiradores, percusión, vibrato, previo,
       reverb, velocidad del altavoz, expresión) van por las funciones de
       control del motor, de 0 a 127; los de construcción (afinación,
       chasquido, diafonía, tiempos de la percusión, rotores, micrófonos) son
       claves de configuración y rehacen el órgano: si alguno cambia de
       verdad, se rehace una vez, unos 80 ms, y las teclas apretadas
       vuelven a empezar;
     · el órgano no tiene voces: cada tecla es una tecla, y suenan todas;
     · DORMIR: sin teclas apretadas, sin nada en la cola y un segundo sin
       oírse (la reverb y el altavoz también se apagan), no llama al motor
       hasta la nota siguiente.
   ========================================================================== */
/* Los destinos de la matriz (BORG_MD de la interfaz): el mando del motor de
   cada uno, o −1, y cuánto lo mueve una cantidad de 1 (en 0…127; los
   tiradores, al revés: el motor los tiene con 0 todo fuera). */
const BORG_MDI = [-1, 40, -1, 36, 35, 37, 38, 39, 0, 1, 2, 3, 4, 5, 6, 7, 8, -1, -1, -1];
const BORG_MDS = [0, 127, 0, 127, 127, 127, 127, 0, -127, -127, -127, -127, -127, -127, -127, -127, -127, 0, 0, 0];
let BORG_MODULO = null;
function borgModulo() { return BORG_MODULO || (BORG_MODULO = new WebAssembly.Module(b64urlBytes(BORG_WASM_B64))); }
/* BORG PREPARADO UNA VEZ (13-dic-2026). `borg_init` y `borg_rehacer` tardan
   unos 80 ms cada uno (las ruedas, el altavoz, la reverb), y un Borg nuevo
   pasaba por los dos: 160 ms en el hilo de audio cada vez que se montaba.
   Recién nacido, lo que deja cada paso depende sólo de la frecuencia y de
   las claves de construcción, así que su memoria se guarda (`BORG_FOTOS`,
   ~2,4 MB) y el siguiente la copia en vez de calcularla: igual bit a bit. Sólo
   en esos dos momentos; rehacer un órgano que ya ha sonado lleva su estado y
   se calcula como siempre. */
const BORG_GUARDADAS = 6;
const BORG_FOTOS = new Map();
function borgFotoPoner(x, k) {
  const f = BORG_FOTOS.get(k); if (!f) return false;
  BORG_FOTOS.delete(k); BORG_FOTOS.set(k, f);
  const m = x.memory, falta = f.byteLength - m.buffer.byteLength;
  if (falta > 0) m.grow(Math.ceil(falta / 65536));
  const d = new Uint8Array(m.buffer); d.set(f); if (d.length > f.length) d.fill(0, f.length);
  return true;
}
function borgFotoGuardar(x, k) {
  BORG_FOTOS.delete(k); BORG_FOTOS.set(k, new Uint8Array(x.memory.buffer).slice());
  while (BORG_FOTOS.size > BORG_GUARDADAS) BORG_FOTOS.delete(BORG_FOTOS.keys().next().value);
}
class BorgProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const x = this.x = new WebAssembly.Instance(borgModulo(), {}).exports;
    x.__wasm_call_ctors();
    if (!borgFotoPoner(x, 'i' + sampleRate)) { x.borg_init(sampleRate); borgFotoGuardar(x, 'i' + sampleRate); }
    this.virgen = true;      // nada ha tocado el motor desde que nació (ver BORG PREPARADO UNA VEZ)
    this.NCFG = x.borg_ncfg(); this.NCTL = x.borg_nctl(); this.N = 128;
    this.vistas();
    this.b = new Float32Array(2 * this.N);
    this.q = []; this.f0 = -1; this.e = 0; this.pos = this.N;
    this.g = 1; this.gObj = 1;
    this.ctl = new Map(); this.sucio = false; this.duerme = false; this.quieto = 0;
    this.cfg = new Float64Array(this.NCFG).fill(NaN); this.cfgNueva = new Map(); this.cfgEspera = 0;
    this.corte = false; this.fade = 1;
    this.ids = new Map();
    /* La matriz: lo que lee de cada nota, el mando tal como lo deja el panel
       (`base`, −1 si no ha llegado) y lo que tiene puesto el motor. */
    this.mtx = new MtxW([17, 18, 19]); this.mtx.pr = this;
    this.vd = new Map(); this.mtxSucio = false; this.mg = 1; this.bpm = 120;
    this.base = new Int16Array(this.NCTL).fill(-1); this.cur = new Int16Array(this.NCTL).fill(-1);
    this.port.onmessage = ev => {
      const m = ev.data;
      if (!m) return;
      switch (m.t) {
        case 'c': { const d = m.d; for (let i = 0; i < d.length; i += 2) this.ctl.set(d[i] | 0, d[i + 1] | 0); this.sucio = true; return; }
        case 'm':
          if (m.k === 'lfoReset') { this.mtx.reiniciar(); return; }
          if (m.k === 'bpm') { this.bpm = +m.v || 120; return; }
          if (this.mtx.toma(m.k, m.v) && m.k[0] === 'm') this.mtxSucio = true;
          return;
        case 'x': { const c = Math.max(0, Math.min(1, +m.v || 0)); if (m.k === 'mod') this.mtx.rueda = c; else if (m.k === 'at') this.mtx.pres = c; else if (m.k === 'expr') this.mtx.expr = c; return; }
        case 'xn': { const d = this.vd.get(m.id), w = +m.v || 0; if (d) { if (m.k === 'b') d.xbs = w; else if (m.k === 's') d.xss = w; else if (m.k === 'p') d.xps = w; } return; }
        case 'g': { const d = m.d; for (let i = 0; i < d.length; i += 2) this.cfgNueva.set(d[i] | 0, +d[i + 1]); this.cfgEspera = this.e === 0 ? 1 : 8; this.duerme = false; this.quieto = 0; return; }
        case 'gan': this.gObj = +m.v; return;
        case 'on': this.duerme = false; this.quieto = 0; this.q.push(m); return;
        case 'off': this.q.push(m); return;
        case 'panic': this.q.length = 0; this.corte = true; return;
      }
    };
  }
  vistas() { const x = this.x; this.mem = x.memory.buffer; this.S = new Float32Array(this.mem, x.borg_salida(), 256); }
  evento(e) {
    const x = this.x;
    if (e.t === 'on') {
      const p = Math.max(0, Math.min(127, e.p | 0)), m = Math.max(0, Math.min(2, e.m | 0));
      if (this.ids.size > 512) this.ids.delete(this.ids.keys().next().value);
      this.ids.set(e.id, p * 4 + m);
      const vel = Math.max(1, Math.min(127, Math.round(e.v) || 1));
      this.vd.set(e.id, this.mtx.voz(p, vel));
      if (this.vd.size > 64) this.vd.delete(this.vd.keys().next().value);
      x.borg_on(p, vel, m);
      return;
    }
    const pm = this.ids.get(e.id);
    if (pm === undefined) return;
    this.ids.delete(e.id); this.vd.delete(e.id);
    /* Dos notas en la misma tecla: el órgano tiene una; se suelta con la última. */
    for (const v of this.ids.values()) if (v === pm) return;
    x.borg_off(pm >> 2, pm & 3);
  }
  /* Las claves de construcción: sólo si alguna cambia de verdad, y una vez
     que dejan de llegar (cargar un registro las manda todas); las primeras,
     antes del primer bloque. */
  construir() {
    const x = this.x; let cambia = false;
    this.cfgNueva.forEach((v, i) => { if (i >= 0 && i < this.NCFG && !(this.cfg[i] === v)) { this.cfg[i] = v; x.borg_cfg(i, v); cambia = true; } });
    this.cfgNueva.clear();
    if (!cambia) return;
    if (this.virgen) {
      const k = 'c' + sampleRate + '|' + Array.prototype.join.call(this.cfg, ',');
      if (!borgFotoPoner(x, k)) { x.borg_rehacer(); borgFotoGuardar(x, k); }
    } else x.borg_rehacer();
    if (x.memory.buffer !== this.mem) this.vistas();
    /* El órgano rehecho no tiene teclas: las que siguen apretadas vuelven a sonar. */
    const vistas = new Set();
    this.ids.forEach(pm => { if (!vistas.has(pm)) { vistas.add(pm); x.borg_on(pm >> 2, 100, pm & 3); } });
  }
  /* Un mando del motor, si cambia. */
  poner(i, v) { if (this.cur[i] !== v) { this.cur[i] = v; this.x.borg_ctl(i, v); } }
  /* Al cambiar una ranura: cada mando, como lo dejó el panel. */
  restaurar() {
    this.mtxSucio = false; this.mg = 1;
    for (let d = 1; d < BORG_MDI.length; d++) { const i = BORG_MDI[d]; if (i >= 0 && this.base[i] >= 0) this.poner(i, this.base[i]); }
  }
  /* La matriz, una vez por bloque y antes de calcularlo. El altavoz: por
     encima de 0,5, rápido (bocina y tambor); por debajo de −0,5, parado;
     entre medias, el del panel. */
  modular() {
    const M = this.mtx, B = this.base;
    M.paso(this.N, this.bpm);
    for (let d = 1; d < BORG_MDI.length; d++) {
      const i = BORG_MDI[d];
      if (i < 0 || B[i] < 0 || !M.en(d)) continue;
      const m = M.val(d, null);
      const v = d === 7 ? (m > 0.5 ? 120 : m < -0.5 ? 0 : B[i]) : Math.max(0, Math.min(127, Math.round(B[i] + m * BORG_MDS[d])));
      this.poner(i, v);
    }
    this.mg = M.en(2) ? Math.max(0, 1 + M.val(2, null)) : 1;
  }
  /* Un bloque del motor: 128 muestras. */
  bloque() {
    const N = this.N, x = this.x, e0 = this.e;
    if (this.corte && this.fade <= 0) { x.borg_panico(); this.ids.clear(); this.corte = false; this.fade = 1; }
    if (this.cfgNueva.size && --this.cfgEspera <= 0) this.construir();
    this.virgen = false;
    /* Los mandos, antes que las notas. */
    if (this.sucio) { this.ctl.forEach((v, i) => { if (i >= 0 && i < this.NCTL) { this.base[i] = v; this.cur[i] = v; } x.borg_ctl(i, v); }); this.ctl.clear(); this.sucio = false; }
    if (this.mtxSucio) this.restaurar();
    if (this.q.length && !this.corte) {
      const q = this.q; let w = 0;
      q.sort((a, b) => a.f - b.f);
      for (let k = 0; k < q.length; k++) {
        const ev = q[k];
        if (ev.f - this.f0 >= e0 + N / 2) { q[w++] = ev; continue; }      // al bloque más cercano
        this.evento(ev);
      }
      q.length = w;
    }
    if (this.duerme) { this.g = this.gObj; this.e += N; this.pos = 0; return; }
    if (this.mtx.hay) this.modular();
    let pico = x.borg_bloque();
    if (x.memory.buffer !== this.mem) this.vistas();
    const S = this.S, b = this.b;
    if (!(pico === pico)) { x.borg_panico(); x.borg_rehacer(); if (x.memory.buffer !== this.mem) this.vistas(); b.fill(0); pico = 0; }
    else {
      const g0 = this.g, g1 = this.gObj * this.mg, dg = (g1 - g0) / N;
      let f = this.fade;
      const kf = this.corte ? 1 / (0.008 * sampleRate) : 0;
      for (let j = 0; j < N; j++) {
        const gg = (g0 + dg * j) * f;
        b[j] = S[j] * gg; b[N + j] = S[128 + j] * gg;
        if (kf) f = Math.max(0, f - kf);
      }
      this.g = g1; this.fade = f;
    }
    /* Sin teclas, sin nada en la cola y un segundo sin oírse, a dormir. */
    if (!this.q.length && !this.corte && !this.cfgNueva.size && x.borg_teclas() === 0) {
      if (pico < 1e-7) { if (++this.quieto > sampleRate / N) { this.duerme = true; b.fill(0); } }
      else this.quieto = 0;
    } else this.quieto = 0;
    this.e += N; this.pos = 0;
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || out[0], k = L.length, N = this.N;
    if (this.f0 < 0) this.f0 = currentFrame;
    let j = 0;
    while (j < k) {
      if (this.pos >= N) this.bloque();
      const n = Math.min(k - j, N - this.pos), p = this.pos, b = this.b;
      if (this.duerme) { for (let q = 0; q < n; q++) { L[j + q] = 0; R[j + q] = 0; } }
      else for (let q = 0; q < n; q++) { L[j + q] = b[p + q]; R[j + q] = b[N + p + q]; }
      j += n; this.pos += n;
    }
    return true;
  }
}
registerProcessor('borg-proc', BorgProcessor);
/* El binario de Morty en base64 sin relleno: lo rehace `_fuentes/morty-wasm/build.sh`. */
