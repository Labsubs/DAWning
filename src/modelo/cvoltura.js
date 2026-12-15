/* ============================================================================
   CVOLTURA · tensiones de control para un Eurorack (11-oct-2026)
   Pedido por Lord Labsubs: «un dispositivo tipo CV Tools de Ableton para
   controlar sistemas Eurorack externos». Sólo en pistas MIDI —es un
   INSTRUMENTO, y eligió que viva entre los Sintetizadores, sin familia
   propia—. Tres modos de trabajo:
     · SYNTH: cuatro tensiones —TONO (1 V/oct), PUERTA, MODULACIÓN (la rueda,
       CC1) y PRESIÓN (la presión de canal)— para tocar un sinte del rack.
     · BEAT: ocho puertas con nombre de batería, cada una con su secuenciador
       euclídeo (el de Drammar), y que BeatCells y AuralBeats ven como pads
       mientras el modo está puesto (la Drum Aux no: no hay audio que sacar). Las notas son las del
       General MIDI (`CV_BEAT_NOTAS`, en el worklet).
     · LFO: hasta ocho, libres o al tempo.
   Y en los tres, una salida de RELOJ —24, 4, 2 o 1 pulso por negra, o uno por
   compás— y otra de REINICIO, un pulso al arrancar.
   CADA SALIDA ELIGE SU CANAL DE LA INTERFAZ (`c_<salida>`, 0 = ninguno).
   Eligió que el aviso de canal ocupado mire TODO: el par del máster, el de la
   escucha previa, las salidas directas de las pistas y las demás salidas de
   CV de cualquier CVoltura. Ocupado, se pregunta: RECHAZAR o REASIGNAR (que
   se lo quita a quien lo tenía; el máster y la escucha previa no se
   reasignan desde aquí).
   LA CALIBRACIÓN, la que eligió: un RANGO global —los voltios que da la
   interfaz a fondo de escala— y, por salida, ESCALA (±10 %) y DESVÍO
   (±1 V) para clavar el 1 V/oct de cada entrada (`e_`, `d_`).
   CÓMO SALE: el procesador `cvoltura-proc` tiene una salida de diez canales;
   cada canal con salida asignada va por un retardo —el de la compensación,
   `E.pdcNodo(p => p.S)`: así la tensión llega a la vez que el audio del
   máster— al canal de `E.outBus`. Lo que entra en la pista es silencio
   (`out`, ganancia 0), y en un render fuera de línea no hay ni procesador: el
   CV no se exporta. Hace falta una interfaz DC ACOPLADA: con una de las de
   siempre, la tensión fija se pierde en el condensador de salida.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { cvParams, cvPads, cvConstruir, cvAsignar, cvMenuCanal, cvLayout });
Object.defineProperties(globalThis, { cvUsados: { get: () => cvUsados, set: v => { cvUsados = v; }, enumerable: true, configurable: true }, cvCanales: { get: () => cvCanales, enumerable: true, configurable: true } });
const CV_SAL = {
  0: ['tono', 'puerta', 'mod', 'pres'],
  1: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'],
  2: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8']
};
const CV_COMUNES = ['reloj', 'reinicio'];
const CV_TODAS = ['tono', 'puerta', 'mod', 'pres', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8',
  'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'reloj', 'reinicio'];
const CV_NOMBRES = {
  tono: 'Tono', puerta: 'Puerta', mod: 'Modulación', pres: 'Presión',
  b1: 'Bombo', b2: 'Caja', b3: 'Palmas', b4: 'Charles cerrado', b5: 'Charles abierto',
  b6: 'Tom grave', b7: 'Tom agudo', b8: 'Platillo',
  l1: 'LFO 1', l2: 'LFO 2', l3: 'LFO 3', l4: 'LFO 4', l5: 'LFO 5', l6: 'LFO 6', l7: 'LFO 7', l8: 'LFO 8',
  reloj: 'Reloj', reinicio: 'Reinicio'
};
/* En inglés, los suyos: «Reinicio» ya es Restart en el diccionario y en un
   rack se dice Reset. */
const CV_NOMBRES_EN = {
  tono: 'Pitch', puerta: 'Gate', mod: 'Modulation', pres: 'Pressure',
  b1: 'Kick', b2: 'Snare', b3: 'Clap', b4: 'Closed hat', b5: 'Open hat', b6: 'Low tom', b7: 'High tom', b8: 'Cymbal',
  reloj: 'Clock', reinicio: 'Reset'
};
const cvNom = id => (typeof IDIOMA !== 'undefined' && IDIOMA === 'en' && CV_NOMBRES_EN[id]) || CV_NOMBRES[id];
/* Las del worklet, repetidas: los dos lados están en <script> distintos. */
const CV_BEAT_NOTAS_UI = [36, 38, 39, 42, 46, 45, 50, 49];
const CV_FORMAS = ['SENO', 'TRIÁNGULO', 'SIERRA', 'CUADRADA', 'AZAR', 'DERIVA'];
const CV_DIV_N = ['8/1', '4/1', '2/1', '1/1', '1/2', '1/4', '1/8', '1/16', '1/32'];
function cvPadsDefecto() {
  const o = {};
  CV_BEAT_NOTAS_UI.forEach((n, i) => { o[n] = { nom: CV_NOMBRES['b' + (i + 1)] }; });
  return o;
}
function cvParams() {
  const rr = () => { if (typeof renderChain === 'function') renderChain(); };
  const p = [
    { k: 'modo', n: 'Modo', min: 0, max: 2, d: 0, step: 1, sw: ['SYNTH', 'BEAT', 'LFO'], sinApagado: 1, noauto: 1, hook: rr },
    { k: 'vfs', n: 'Rango', min: 1, max: 20, d: 10, u: ' V', noauto: 1, format: v => v.toFixed(1) + ' V' },
    { k: 'ref', n: 'Nota a 0 V', min: 0, max: 127, d: 60, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
    { k: 'pbr', n: 'Rueda', min: 0, max: 24, d: 2, step: 1, u: ' st' },
    { k: 'gl', n: 'Deslizar', min: 0, max: 2000, d: 0, u: ' ms', format: v => Math.round(v) + ' ms' },
    { k: 'gv', n: 'Puerta', min: 1, max: 10, d: 5, u: ' V', format: v => v.toFixed(1) + ' V' },
    { k: 'mv', n: 'Modulación', min: 0, max: 10, d: 5, u: ' V', format: v => v.toFixed(1) + ' V' },
    { k: 'av', n: 'Presión', min: 0, max: 10, d: 5, u: ' V', format: v => v.toFixed(1) + ' V' },
    { k: 'trg', n: 'Disparo', min: 1, max: 100, d: 10, u: ' ms', format: v => Math.round(v) + ' ms' },
    { k: 'velv', n: 'Tensión', min: 0, max: 1, d: 0, step: 1, sw: ['FIJA', 'POR VELOCIDAD'] },
    { k: 'ckr', n: 'Reloj', min: 0, max: 4, d: 1, step: 1, sw: ['24 PPQN', '4 PPQN', '2 PPQN', '1 PPQN', 'COMPÁS'], noauto: 1 },
    { k: 'nlfo', n: 'LFOs', min: 1, max: 8, d: 4, step: 1, noauto: 1, hook: rr },
    { k: 'sel', n: 'Salida elegida', min: 0, max: 9, d: 0, step: 1, hidden: 1, noauto: 1 },
    { k: 'pads', n: 'Pads', d: cvPadsDefecto(), hidden: 1 }
  ];
  for (let i = 1; i <= 8; i++) p.push(
    { k: 'l' + i + 'f', n: 'Forma ' + i, min: 0, max: 5, d: 0, step: 1, sw: CV_FORMAS, hidden: 1 },
    { k: 'l' + i + 's', n: 'Al tempo ' + i, min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'AL TEMPO'], hidden: 1 },
    { k: 'l' + i + 'r', n: 'Frecuencia ' + i, min: 0.01, max: 40, d: 1, log: 1, u: ' Hz', hidden: 1, format: v => (v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : v.toFixed(0)) + ' Hz' },
    { k: 'l' + i + 'd', n: 'División ' + i, min: 0, max: 8, d: 3, step: 1, hidden: 1, format: v => CV_DIV_N[Math.round(v)] || '' },
    { k: 'l' + i + 'a', n: 'Amplitud ' + i, min: 0, max: 10, d: 5, u: ' V', hidden: 1, format: v => v.toFixed(1) + ' V' },
    { k: 'l' + i + 'o', n: 'Desplazamiento ' + i, min: -10, max: 10, d: 0, u: ' V', hidden: 1, format: v => v.toFixed(1) + ' V' },
    { k: 'l' + i + 'p', n: 'Fase ' + i, min: 0, max: 1, d: 0, hidden: 1, format: v => Math.round(v * 360) + '°' });
  CV_TODAS.forEach(id => p.push(
    { k: 'c_' + id, n: 'Canal ' + CV_NOMBRES[id], min: 0, max: 64, d: 0, step: 1, hidden: 1, noauto: 1 },
    { k: 'e_' + id, n: 'Escala', min: -10, max: 10, d: 0, u: ' %', hidden: 1, noauto: 1, format: v => (v > 0 ? '+' : '') + v.toFixed(2) + ' %' },
    { k: 'd_' + id, n: 'Desvío', min: -1, max: 1, d: 0, u: ' V', hidden: 1, noauto: 1, format: v => (v > 0 ? '+' : '') + v.toFixed(3) + ' V' }));
  return p;
}
/* Las salidas que están en uso con lo puesto: [{id, k}] —k, el canal del
   worklet—. Las del modo y, detrás, reloj (8) y reinicio (9). */
function cvActivas(ps) {
  const m = clamp(Math.round(+ps.modo || 0), 0, 2);
  let ids = CV_SAL[m];
  if (m === 2) ids = ids.slice(0, clamp(Math.round(+ps.nlfo || 4), 1, 8));
  return ids.map((id, k) => ({ id, k })).concat([{ id: 'reloj', k: 8 }, { id: 'reinicio', k: 9 }]);
}
/* Los pads, para BeatCells y AuralBeats: sólo en BEAT. */
function cvPads(inst) {
  if (!inst || Math.round(+inst.params.modo || 0) !== 1) return null;
  const pads = inst.params.pads || {};
  return CV_BEAT_NOTAS_UI.map((n, i) => {
    const fab = CV_NOMBRES['b' + (i + 1)], nom = (pads[n] && pads[n].nom) || fab;
    return { nota: n, nom, fab: nom === fab };
  });
}

/* ---------- el asa ---------- */
/* Un fusor de dos canales por contexto, para cuando la interfaz es estéreo y
   el motor no tiene `outBus`. */
const CV_FUSOR = new WeakMap();
function cvBus(ctx) {
  if (typeof E !== 'undefined' && E && E.ctx === ctx && E.outBus) return E.outBus;
  let m = CV_FUSOR.get(ctx);
  if (!m) { m = ctx.createChannelMerger(2); m.connect(ctx.destination); CV_FUSOR.set(ctx, m); }
  return m;
}
function cvConstruir(ctx) {
  const st = {};
  const callado = ctx.createGain(); callado.gain.value = 0;
  /* Fuera de línea no hay CV: un archivo no lleva tensiones a un rack. */
  if (esFueraDeLinea(ctx) || typeof E === 'undefined' || !E || E.ctx !== ctx) {
    return { out: callado, _cv: 1, st, set(k, v) { st[k] = v; }, noteOn() { return null; }, noteOff() { }, panic() { }, expresion() { } };
  }
  const node = nuevoWorklet(ctx, 'cvoltura-proc', {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [10],
    processorOptions: { sonando: !!E.playing }
  });
  /* Lo que va a la pista: silencio, pero tira del procesador para que corra
     aunque ninguna salida esté asignada. */
  const g0 = ctx.createGain(); g0.channelCount = 1; g0.channelCountMode = 'explicit'; g0.channelInterpretation = 'discrete';
  g0.gain.value = 0; node.connect(g0).connect(callado);
  const sp = ctx.createChannelSplitter(10);
  node.connect(sp);
  const ruta = new Array(10).fill(null);
  let n = 0;
  const h = {
    out: callado, node, _cv: 1, st, ruta,
    /* Cada salida activa con canal, a su canal, por su retardo. */
    rutar() {
      const quiero = new Array(10).fill(0);
      cvActivas(st).forEach(({ id, k }) => { quiero[k] = Math.max(0, Math.round(+st['c_' + id] || 0)); });
      const nOut = E.nOut || 2;
      for (let k = 0; k < 10; k++) {
        const ch = quiero[k] <= nOut ? quiero[k] : 0;
        if (ruta[k] && ruta[k].ch === ch) continue;
        if (ruta[k]) { try { sp.disconnect(ruta[k].d, k); } catch (e) { globalThis.calla?.(e) } try { ruta[k].d.disconnect(); } catch (e) { globalThis.calla?.(e) } ruta[k] = null; }
        if (!ch) continue;
        const d = E.pdcNodo(p => p.S);
        d.delayTime.value = (E.pdc ? E.pdc.S : 0) / ctx.sampleRate;
        sp.connect(d, k);
        d.connect(cvBus(ctx), 0, ch - 1);
        ruta[k] = { ch, d };
      }
    },
    /* La calibración de los diez canales con lo que hay puesto. */
    calibrar() {
      const v = new Float64Array(20);
      for (let k = 0; k < 10; k++) v[k * 2] = 1;
      cvActivas(st).forEach(({ id, k }) => {
        v[k * 2] = 1 + (+st['e_' + id] || 0) / 100;
        v[k * 2 + 1] = +st['d_' + id] || 0;
      });
      node.port.postMessage({ t: 'cal', v });
    },
    set(k, v, t) {
      if (k === 'bend' || k === 'mod') {
        if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', k, v: +v, f: Math.round(t * ctx.sampleRate) });
        else node.port.postMessage({ t: 'x', k, v: +v });
        return;
      }
      if (k === 'pads') { st.pads = v; return; }
      st[k] = v;
      if (typeof v === 'number' || (typeof v === 'string' && v !== '' && isFinite(+v))) node.port.postMessage({ t: 'p', k, v: +v });
      if (k === 'modo' || k === 'nlfo' || k.startsWith('c_')) this.rutar();
      if (k === 'modo' || k === 'nlfo' || k.startsWith('e_') || k.startsWith('d_')) this.calibrar();
    },
    expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
    transporte(a) { node.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on, cb: a.cb, bpb: a.bpb }); },
    noteOn(t, pitch, vel) {
      const id = 'c' + (++n);
      node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
      return id;
    },
    noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
    preview(nota) { const id = this.noteOn(ctx.currentTime + 0.01, nota, 110); this.noteOff(ctx.currentTime + 0.2, id); },
    panic() { node.port.postMessage({ t: 'panic' }); }
  };
  return h;
}

/* ---------- quién usa cada canal ---------- */
/* Un mapa canal → {quien, tipo, fija, …} con todo lo que sale por la
   interfaz: el máster y la escucha previa (fijas: se cambian en Audio ▸
   Salidas y escucha…), las salidas directas de las pistas y las salidas de
   CV de todas las CVoltura. `salvo` = {dev, id}: la salida que pregunta. */
function cvUsados(salvo) {
  const u = new Map();
  const par = (p, info) => { [p * 2 + 1, p * 2 + 2].forEach(ch => { if (!u.has(ch)) u.set(ch, info); }); };
  const O = (P && P.outs) || { master: 0, cue: 1 };
  par(O.master || 0, { quien: T('el máster'), tipo: 'master', fija: true });
  if (E && E.cueActivo) par(O.cue == null ? 1 : O.cue, { quien: T('la escucha previa'), tipo: 'cue', fija: true });
  (P.tracks || []).forEach(t => {
    const p = E && E.salidaDirecta ? E.salidaDirecta(t) : null;
    if (p != null) par(p, { quien: T('la pista') + ' «' + t.name + '»', tipo: 'pista', t });
    const d = t.inst;
    if (!d || d.type !== 'cvoltura') return;
    cvActivas(d.params).forEach(({ id }) => {
      if (salvo && salvo.dev === d && salvo.id === id) return;
      const ch = Math.round(+d.params['c_' + id] || 0);
      if (ch > 0 && !u.has(ch)) u.set(ch, { quien: 'CVoltura «' + t.name + '» · ' + cvNom(id), tipo: 'cv', t, dev: d, id });
    });
  });
  /* Y los envíos de los ExtInsert, de cualquier cadena —pistas, retornos y
     máster—: un canal o un par (ver EXTINSERT). */
  if (typeof extTodos === 'function') extTodos().forEach(({ d, nom }) => {
    if (salvo && salvo.dev === d) return;
    extCanalesSalida(d).forEach(ch => { if (!u.has(ch)) u.set(ch, { quien: 'ExtInsert «' + nom + '»', tipo: 'ext', dev: d }); });
  });
  return u;
}
const cvCanales = () => (typeof E !== 'undefined' && E && E.nOut) || 2;
function cvAsignar(dev, id, ch, apply) {
  const poner = () => {
    H.push();
    dev.params['c_' + id] = ch;
    apply('c_' + id, ch);
    renderChain();
  };
  if (!ch) { poner(); return; }
  const u = cvUsados({ dev, id }).get(ch);
  if (!u) { poner(); return; }
  const cuerpo = `<p>${T('La salida {n} ya la usa').replace('{n}', '<b>' + ch + '</b>')} <b>${escHtml(u.quien)}</b>.</p>`
    + (u.fija ? `<p>${T('Para liberarla, cambia el par en Audio ▸ Salidas y escucha…')}</p>`
      : `<p>${T('Reasignar se la quita y la deja aquí.')}</p>`);
  const bot = [[T('Rechazar'), () => closeModal()]];
  if (!u.fija) bot.push([T('Reasignar'), () => {
    closeModal();
    H.push();
    if (u.tipo === 'cv') {
      u.dev.params['c_' + u.id] = 0;
      const ho = E.nodes.get(u.t.id); if (ho && ho.inst && ho.inst._cv) ho.inst.set('c_' + u.id, 0);
    } else if (u.tipo === 'pista') { u.t.out = null; }
    else if (u.tipo === 'ext') u.dev.params.sal = 0;
    dev.params['c_' + id] = ch;
    if (u.tipo === 'pista') E.rebuild(); else apply('c_' + id, ch);
    if (u.tipo === 'ext') extConectar();
    renderAll();
    toast(T('Salida {n}: {x}').replace('{n}', ch).replace('{x}', cvNom(id)));
  }, true]);
  modal(T('Salida {n} ocupada').replace('{n}', ch), cuerpo, bot);
}
function cvMenuCanal(e, dev, id, apply) {
  const usados = cvUsados({ dev, id }), act = Math.round(+dev.params['c_' + id] || 0);
  const items = [[(act === 0 ? '● ' : '   ') + T('Sin salida'), () => cvAsignar(dev, id, 0, apply)]];
  for (let ch = 1; ch <= cvCanales(); ch++) {
    const u = usados.get(ch);
    items.push([(act === ch ? '● ' : '   ') + T('Salida') + ' ' + ch + (u ? ' · ' + u.quien : ''), () => cvAsignar(dev, id, ch, apply), null, null, 1]);
  }
  menu(e, items);
}

/* ---------- el panel ---------- */
function cvSel(dev) {
  const a = cvActivas(dev.params);
  return a[clamp(Math.round(+dev.params.sel || 0), 0, a.length - 1)];
}
function cvPanelSalidas(dev, apply) {
  const a0 = cvActivas(dev.params);
  const caja = el('div', 'cvsal' + (a0.length > 6 ? ' dos' : ''));
  const a = a0, usados = cvUsados({ dev, id: null }), sel = cvSel(dev);
  const otros = id => cvUsados({ dev, id });
  a.forEach(({ id }, i) => {
    const f = el('div', 'cvfila' + (sel && sel.id === id ? ' on' : ''));
    const nom = el('button', 'cvnom', cvNom(id));
    nom.title = T('Elegir esta salida para calibrarla');
    nom.onclick = () => { dev.params.sel = i; renderChain(); };
    const ch = Math.round(+dev.params['c_' + id] || 0);
    const b = el('button', 'cvch' + (ch ? ' on' : ''), ch ? String(ch) : '—');
    b.title = T('Por qué salida de la interfaz sale');
    b.onclick = e => cvMenuCanal(e, dev, id, apply);
    f.append(nom, b);
    if (ch) {
      const u = otros(id).get(ch);
      if (u || ch > cvCanales()) {
        const w = el('span', 'cvaviso', '⚠');
        w.title = u ? T('También la usa') + ' ' + u.quien : T('La interfaz no tiene tantas salidas');
        f.appendChild(w);
      }
    }
    caja.appendChild(f);
  });
  void usados;
  if (cvCanales() <= 2) caja.appendChild(el('div', 'cvnota', T('La salida de audio tiene dos canales: los usa el máster')));
  return caja;
}
function cvPanelLfo(dev, apply) {
  const meta = INSTS.cvoltura, byKey = {};
  meta.p.forEach(d => { byKey[d.k] = d; });
  const caja = el('div', 'cvlfo');
  const nl = clamp(Math.round(+dev.params.nlfo || 4), 1, 8);
  [0, 4].forEach(desde => {
    if (desde >= nl) return;
    const rej = el('div', 'cvrej');
    ['', 'FORMA', 'MODO', 'FREC.', 'AMPL.', 'DESPL.', 'FASE'].forEach(r => rej.appendChild(el('div', 'cab', r)));
    for (let i = desde + 1; i <= Math.min(nl, desde + 4); i++) {
      rej.appendChild(el('div', 'cvn', String(i)));
      rej.appendChild(swBoton(byKey['l' + i + 'f'], dev, apply, { cls: 'sw cvf', ancho: 1 }));
      rej.appendChild(swBoton(byKey['l' + i + 's'], dev, apply, { cls: 'sw cvf', ancho: 1, luego: () => renderChain() }));
      const sinc = +dev.params['l' + i + 's'] > 0.5;
      const mando = k => {
        const d = byKey['l' + i + k];
        const kb = makeKnob(Object.assign({}, d, { size: 26 }), +dev.params[d.k],
          v => ponerParam(dev, d, v, apply), () => H.push());
        kb.title = T(d.n.replace(/ \d$/, ''));
        return kb;
      };
      rej.appendChild(mando(sinc ? 'd' : 'r'));
      rej.appendChild(mando('a'));
      rej.appendChild(mando('o'));
      rej.appendChild(mando('p'));
    }
    caja.appendChild(rej);
  });
  return caja;
}
function cvLayout(dev) {
  const m = clamp(Math.round(+dev.params.modo || 0), 0, 2);
  const s = cvSel(dev), id = s ? s.id : 'tono';
  const cal = { t: 'CALIBRACIÓN', cols: [['vfs'], ['e_' + id, 'd_' + id]] };
  const sal = { t: 'SALIDAS', propio: cvPanelSalidas };
  if (m === 1) return [
    { t: 'BEAT', sw: ['modo', 'velv'], cols: [['trg', 'gv']] },
    sal, cal, { t: 'RELOJ', sw: ['ckr'] }];
  if (m === 2) return [
    { t: 'LFO', sw: ['modo'], cols: [['nlfo', 'gv']] },
    { t: 'LFOS', propio: cvPanelLfo }, sal, cal, { t: 'RELOJ', sw: ['ckr'], cols: [['trg']] }];
  return [
    { t: 'SYNTH', sw: ['modo'], cols: [['ref', 'pbr'], ['gl', 'gv'], ['mv', 'av']] },
    sal, cal, { t: 'RELOJ', sw: ['ckr'], cols: [['trg']] }];
}

})(); // ── fin de los nombres propios
