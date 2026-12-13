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
const PDM_SR = 48000, PDM_TICK = 64 / PDM_SR;
function pdmNuevo(d, txt, a, bpm) {
  const files = new Map([['/p/main.pd', pdUtf8(txt)]]);
  let extra = {}; try { extra = d.params.pdf ? JSON.parse(d.params.pdf) : {}; } catch (e) { }
  for (const k in extra) if (typeof extra[k] === 'string') files.set('/p/' + k.replace(/^\/+/, ''), pdUtf8(extra[k]));
  const st = { txt, pdf: d.params.pdf, bpm, T: a, fin: a, x: new Float64Array(PD_MACROS).fill(NaN), abiertas: new Map(), offs: [], cur: a, out: null, pd: null };
  const lib = new Map(); for (const k in PD_LISTO.lib) lib.set(k, pdUtf8(PD_LISTO.lib[k]));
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
