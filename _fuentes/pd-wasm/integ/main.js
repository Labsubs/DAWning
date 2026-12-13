/* ============================================================================
   PDBOX · PURE DATA DENTRO (libpd en WebAssembly)
   ----------------------------------------------------------------------------
   Un Pd de verdad por dispositivo: Pd vanilla 0.56 con libpd, la biblioteca
   ELSE y cyclone, compilados a WebAssembly (wasm32-wasi con zig cc) por
   _fuentes/pd-wasm/build.py. PD_PAQ_B64 es gzip(u32 tamaño | dwpd.wasm |
   JSON de las abstracciones) en base64, generado por _fuentes/pd-wasm/paquete.py;
   no se toca a mano. Se descomprime y se compila UNA vez, en el hilo principal
   y sin bloquear (`pdPaquete`); cada PdFX recibe el módulo compilado y, el
   primero de cada contexto, las abstracciones (ver el procesador, PDBOX en el
   worklet).
   Las licencias de lo que va dentro (todas compatibles con la GPL-3.0):
   · Pure Data — Copyright (c) 1997-2026 Miller Puckette y otros. BSD-3-Clause.
   · libpd — Copyright (c) Peter Brinkmann, Dan Wilcox y otros. BSD-3-Clause.
   · cyclone — Copyright (c) 2003-2026 Krzysztof Czaja, Fred Jan Kraan,
     Alexandre Porres, Derek Kwan, Matt Barber y otros. BSD-3-Clause.
   · ELSE — Alexandre Torres Porres y otros. WTFPL v2 (salvo los objetos que
     dicen otra cosa; los que no se compilan aquí: pdlink, play.file~, sfinfo,
     sfload, streamin~, streamout~, beat~, y los de las subcarpetas).
   BSD-3-Clause, para Pd, libpd y cyclone: «Redistribution and use in source
   and binary forms, with or without modification, are permitted provided that
   the following conditions are met: 1. Redistributions of source code must
   retain the above copyright notice, this list of conditions and the
   following disclaimer. 2. Redistributions in binary form must reproduce the
   above copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided with the
   distribution. 3. Neither the name of the copyright holder nor the names of
   its contributors may be used to endorse or promote products derived from
   this software without specific prior written permission. THIS SOFTWARE IS
   PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS
   OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
   WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
   DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
   LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
   CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
   SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
   INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
   CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
   ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
   POSSIBILITY OF SUCH DAMAGE.»
   WTFPL v2, para ELSE: «DO WHAT THE FUCK YOU WANT TO PUBLIC LICENSE. TERMS
   AND CONDITIONS FOR COPYING, DISTRIBUTION AND MODIFICATION 0. You just DO
   WHAT THE FUCK YOU WANT TO.»
   ========================================================================== */
const PD_PAQ_B64 = '@@PAQ@@';
let PD_PAQ = null, PD_LISTO = null;
const PD_LIB_CTX = new WeakSet();
function pdPaquete() {
  return PD_PAQ || (PD_PAQ = (async () => {
    const bin = Uint8Array.from(atob(PD_PAQ_B64), c => c.charCodeAt(0));
    const flujo = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(flujo).arrayBuffer());
    const n = new DataView(buf.buffer).getUint32(0, true);
    const mod = await WebAssembly.compile(buf.subarray(4, 4 + n));
    const lib = JSON.parse(new TextDecoder().decode(buf.subarray(4 + n)));
    return (PD_LISTO = { mod, lib });
  })());
}
/* Los parches de fábrica: efectos de ELSE, cyclone y Pd envueltos para entrar
   por [adc~ 1 2], salir por [dac~ 1 2] y declarar sus macros. Los genera
   _fuentes/pd-wasm/gen_parches.py; cada uno lleva su autor y su licencia. */
const PD_PARCHES = @@PARCHES@@;
/* Los de PdSynth y PdDrums (_fuentes/pd-wasm/gen_inst.py): hechos aquí con
   objetos de ELSE y de Pd; ocho voces con [poly] los sintes, y una nota GM
   por tambor las baterías. */
const PD_SINTES = @@SINTES@@;
const PD_BATERIAS = @@BATERIAS@@;
/* PdMIDI (_fuentes/pd-wasm/gen_midi.py): generadores y transformadores de
   notas con la convención dw.in / dw.out (ver PDMIDI). */
const PD_MIDI = @@MIDI@@;
/* Los tambores de PdDrums: la nota GM de cada uno, el canal de Pd por el que
   sale (3 + i) y su nombre, el que ven los secuenciadores y la Drum Aux. */
const PD_DRUM_NOTAS = [36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56];
const PD_DRUM_NOMBRES = ['Bombo', 'Baqueta en aro', 'Caja', 'Palmas', 'Tom grave', 'Charles cerrado', 'Tom medio', 'Charles abierto', 'Tom agudo', 'Platillo', 'Cencerro'];
function pdDrumsPads(inst) {
  const pads = (inst && inst.params && inst.params.pads) || {};
  return PD_DRUM_NOTAS.map((n, i) => { const fab = PD_DRUM_NOMBRES[i], nom = (pads[n] && pads[n].nom) || fab; return { nota: n, nom, fab: nom === fab }; });
}
const PD_CATS = [['gen', 'Generadores'], ['tra', 'Transformadores'], ['pol', 'Polifónicos'], ['pad', 'Pads'], ['baj', 'Bajos'], ['tec', 'Teclas'], ['lea', 'Solistas'], ['kit', 'Kits'], ['rev', 'Reverberación'], ['del', 'Retardos'], ['mod', 'Modulación'], ['ton', 'Tono y tiempo'], ['fil', 'Filtros'], ['dis', 'Distorsión'], ['din', 'Dinámica']];
function pdBuild(ctx, host, dev, inst) {
  const P = (dev && dev.params) || {};
  const x = [];
  for (let i = 1; i <= PD_MACROS; i++) { const v = +P['m' + i]; x.push(v === v ? v : null); }
  const naux = inst === 'drums' ? PD_DRUM_NOTAS.length : 0;
  const nace = { pd: String(P.pd || ''), pdf: String(P.pdf || ''), x, bpm: host && host.bpm ? host.bpm() : 120, inst: inst ? 1 : 0, naux };
  if (PD_LISTO) { nace.mod = PD_LISTO.mod; if (!PD_LIB_CTX.has(ctx)) { nace.lib = PD_LISTO.lib; PD_LIB_CTX.add(ctx); } }
  /* PdSynth y PdDrums: sin entrada, y las notas con su muestra (ver el procesador). */
  let h, node;
  if (inst) {
    node = nuevoWorklet(ctx, 'pd-proc', { numberOfInputs: 0, numberOfOutputs: 1 + naux, outputChannelCount: new Array(1 + naux).fill(2), processorOptions: nace });
    let n = 0;
    h = {
      out: node, node,
      noteOn(t, pitch, vel) { const id = 'p' + (++n); node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id }); return id; },
      noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
      panic() { node.port.postMessage({ t: 'panic' }); },
      preview(nota) { const id = this.noteOn(ctx.currentTime + 0.01, nota, 100); this.noteOff(ctx.currentTime + 0.4, id); }
    };
    /* PdDrums: un tambor a su propia salida, para una Drum Aux (ver DRUM AUX). */
    if (naux) h.padSalida = nota => {
      const i = PD_DRUM_NOTAS.indexOf(Math.round(+nota));
      if (i < 0) return null;
      node.port.postMessage({ t: 'ruta', i, on: 1 });
      const g = ctx.createGain(); node.connect(g, 1 + i); return g;
    };
  } else { h = buildWorkletEstereo(ctx, 'pd-proc', host, nace); node = h.node; }
  if (!nace.mod) pdPaquete().then(pq => {
    const m = { t: 'mod', mod: pq.mod };
    if (!PD_LIB_CTX.has(ctx)) { m.lib = pq.lib; PD_LIB_CTX.add(ctx); }
    node.port.postMessage(m);
  }).catch(e => { const d = h._dev || dev; if (d) { d._pdLog = { error: String(e && e.message || e) }; pdRepinta(d); } });
  h.set = (k, v) => {
    if (k === 'pd' || k === 'pdf') node.port.postMessage({ t: k, v: String(v == null ? '' : v) });
    else if (k !== 'pdn') node.port.postMessage({ t: 'p', k, v: +v });
  };
  const vivo = typeof OfflineAudioContext === 'undefined' || !(ctx instanceof OfflineAudioContext);
  node.port.onmessage = e => {
    const m = e.data, d = h._dev || dev;
    if (m && m.t === 'log' && d && vivo) { d._pdLog = m; pdRepinta(d); }
  };
  return h;
}

/* ---- PdMIDI · Pd en el hilo principal, al paso del planificador ----
   Un efecto MIDI de DAWning es una función que recibe las notas de una
   ventana [a, b) en pulsos y devuelve las que suenan en ella. PdMIDI corre
   un Pd SIN audio en el hilo principal y lo hace avanzar tick a tick (64
   muestras a 48 kHz) por esa ventana, al tempo del proyecto:
   · cada nota de entrada llega, en su momento, a [notein] y, con su
     duración, a [r dw.in] como «altura velocidad ms»;
   · cada semicorchea del proyecto llega a [r dw.s16] con su número;
   · lo que el parche manda a [s dw.out] («altura velocidad ms») o a
     [noteout] sale como nota en el momento en que sale.
   El estado vive entre ventanas (una por dispositivo, por su id): si la
   siguiente no empieza donde acabó la anterior —un salto, un bucle, otro
   tempo, otro parche—, se empieza un Pd nuevo. */
const PDM = new Map(), PDM_LOG = new Map();
let PDM_LIB = null;
const PDM_SR = 48000, PDM_TICK = 64 / PDM_SR;
function pdmNuevo(d, txt, a, bpm) {
  const files = new Map([['/p/main.pd', pdUtf8(txt)]]);
  let extra = {}; try { extra = d.params.pdf ? JSON.parse(d.params.pdf) : {}; } catch (e) { }
  for (const k in extra) if (typeof extra[k] === 'string') files.set('/p/' + k.replace(/^\/+/, ''), pdUtf8(extra[k]));
  const st = { txt, pdf: d.params.pdf, bpm, T: a, fin: a, x: new Float64Array(PD_MACROS).fill(NaN), abiertas: new Map(), offs: [], cur: a, out: null, pd: null };
  const lib = PDM_LIB || (PDM_LIB = new Map(Object.keys(PD_LISTO.lib).map(k => [k, pdUtf8(PD_LISTO.lib[k])])));
  const log = [];
  try {
    st.pd = pdCrear(PD_LISTO.mod, { files, lib, sr: PDM_SR, nin: 0, nout: 0, print: l => { if (log.length < 400) log.push(l); },
      onLista: (r, p, v, ms) => { if (r === 'dw.out' && st.out) pdmSale(st, p, v, ms > 0 ? ms / 1000 * st.bpm / 60 : 0.25); },
      onNota: (c, p, v) => {
        if (!st.out) return;
        if (v > 0) st.abiertas.set(p, { abs: st.cur, p, v, n: null });
        else {
          const o = st.abiertas.get(p); if (!o) return;
          st.abiertas.delete(p);
          const l = Math.max(1 / 64, st.cur - o.abs);
          if (o.n) o.n.l = l; else st.out.push({ abs: o.abs, p: o.p, v: Math.min(127, o.v), l });
        }
      } });
    log.length = 0;
    for (const r of ['/p', '/lib', '/lib/else', '/lib/cyclone', '/lib/extra']) st.pd.ruta(r);
    st.pd.ligar('dw.out');
    st.pd.abrir('/p/main.pd');
    st.pd.float('dw.tempo', bpm);
  } catch (e) { st.pd = null; PDM_LOG.set(d.id, { t: 'log', error: String(e && e.message || e) }); return st; }
  const faltan = [];
  for (let i = 1; i < log.length; i++) if (/couldn't create/.test(log[i])) { const t = log[i - 1].replace(/^verbose\(\d+\):\s*/, '').trim(); if (t && !faltan.includes(t)) faltan.push(t); }
  const ant = PDM_LOG.get(d.id), nuevo = { t: 'log', faltan, errores: log.filter(l => /^error:/.test(l)).slice(0, 20) };
  PDM_LOG.set(d.id, nuevo);
  if (!ant || JSON.stringify(ant) !== JSON.stringify(nuevo)) pdRepinta(d);
  st.M = pdMacros(txt);
  return st;
}
function pdmSale(st, p, v, l) {
  p = Math.round(p); v = Math.round(v);
  if (p < 0 || p > 127 || v < 1) return;
  st.out.push({ abs: st.cur, p, v: Math.min(127, v), l: Math.max(1 / 64, l) });
}
function pdMidiVentana(d, notes, a, b, P) {
  const txt = String(d.params.pd || '');
  if (!txt) return notes;
  if (!PD_LISTO) { pdPaquete(); return notes; }
  const bpm = (P && +P.bpm) || 120;
  let st = PDM.get(d.id);
  if (!st || st.txt !== txt || st.pdf !== d.params.pdf || st.bpm !== bpm || Math.abs(a - st.fin) > 1e-6) PDM.set(d.id, st = pdmNuevo(d, txt, a, bpm));
  if (!st.pd) return notes;
  const pd = st.pd;
  for (let i = 0; i < PD_MACROS; i++) {
    const v = +d.params['m' + (i + 1)], mc = st.M[i];
    if (mc && v === v && v !== st.x[i]) { st.x[i] = v; pd.float(mc.r, pdMacroValor(mc, v)); }
  }
  /* Lo que pasa en la ventana, en orden: las notas que acaban, las que
     empiezan y las semicorcheas. */
  const ev = [], s2b = bpm / 60;
  for (const n of notes) if (n.abs >= a - 1e-9 && n.abs < b - 1e-9) { ev.push({ t: n.abs, k: 1, n }); st.offs.push({ t: n.abs + n.l, p: n.p }); }
  st.offs = st.offs.filter(o => { if (o.t < b - 1e-9) { ev.push({ t: Math.max(a, o.t), k: 0, p: o.p }); return false; } return true; });
  for (let s = Math.ceil(a * 4 - 1e-9); s / 4 < b - 1e-9; s++) ev.push({ t: s / 4, k: 2, s });
  ev.sort((x, y) => x.t - y.t || x.k - y.k);
  const out = st.out = [];
  const tb = PDM_TICK * s2b;
  let T = st.T, i = 0;
  for (; ;) {
    while (i < ev.length && ev[i].t < T + tb - 1e-12) {
      const e = ev[i++];
      st.cur = Math.max(a, e.t);
      if (e.k === 1) { pd.lista('dw.in', e.n.p, e.n.v, e.n.l / s2b * 1000); pd.nota(0, e.n.p, Math.max(1, Math.min(127, Math.round(e.n.v)))); }
      else if (e.k === 0) pd.nota(0, e.p, 0);
      else pd.float('dw.s16', e.s);
    }
    if (T >= b - 1e-9) break;
    st.cur = Math.max(a, T);
    pd.tick();
    T += tb;
  }
  st.T = T; st.fin = b;
  /* Las de [noteout] que aún no han acabado, con lo que llevan o un cuarto de pulso. */
  st.abiertas.forEach(o => { if (!o.n) { o.n = { abs: o.abs, p: o.p, v: o.v, l: 0.25 }; out.push(o.n); } });
  st.out = null;
  return out.filter(n => n.abs >= a - 1e-9 && n.abs < b - 1e-9).sort((x, y) => x.abs - y.abs);
}
