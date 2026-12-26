/* ============================================================================
   LAS SALIDAS DE MÁS DE UN PLUGIN DE INSTRUMENTO (DAWning para Mac, fase 6l,
   5-dic-2026; `claude/mac-fase6.md`, 6l)

   Lord Labsubs, con el plugin de Overbridge de la Analog Rytm: su bus
   principal llega vacío y las voces salen cada una por su bus. DAWning sólo
   cogía el principal. Eligió «Salidas múltiples»: que DAWning coja todos los
   buses del plugin.
   · El ayudante abre todos los buses de salida de un plugin de instrumento
     (VST3: los activa; AU: sus elementos de salida; CLAP: todos sus puertos)
     y dice cuáles son al cargar (`aux` en `listo`: nombre y canales). Se
     guardan en el dispositivo (`params.aux`, JSON) y el nodo del motor nace
     con una salida más por bus (la 1 + k).
   · Cada bus es un «pad» para una DRUM AUX (`dauxPads`): la nota es su
     número (1, 2…; el 0 es el principal) y el nombre, el del plugin. Como con
     una caja de ritmos, el bus que se lleva una Drum Aux deja de sonar por la
     pista del plugin.
   · SALIDAS (`axs`): TODAS (de fábrica), los buses que no se lleva ninguna
     Drum Aux suenan además por la pista del plugin, sumados a la principal
     (un bus mono, por los dos lados); PRINCIPAL, sólo la principal.
   · La PDC y la grabación de una Drum Aux cuentan la latencia del plugin del
     que sale (`dauxLatDe`): su señal llega tan tarde como la de su pista.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dauxLatDe, plLayout, plQuitarRanura, plConstruir, plNotas, plLlega, plLatencia, plRepintar, plCanalInfo, plCanalMandar, plCanalesMirar, plEjecClave, plEjecItems, plEjecItemsTipo, plPanel });
Object.defineProperties(globalThis, { dauxPads: { get: () => dauxPads, enumerable: true, configurable: true }, plPedirIds: { get: () => plPedirIds, set: v => { plPedirIds = v; }, enumerable: true, configurable: true }, PL_LAT_SR: { get: () => PL_LAT_SR, enumerable: true, configurable: true }, PL_EJEC_MODOS: { get: () => PL_EJEC_MODOS, enumerable: true, configurable: true }, PL_EJEC_TIPO: { get: () => PL_EJEC_TIPO, set: v => { PL_EJEC_TIPO = v; }, enumerable: true, configurable: true } });
/* Los buses de más de un plugin de instrumento, como los dijo su ayudante: [{n, c}], en su orden. */
function plAux(dev) {
  let l = null;
  try { l = JSON.parse((dev && dev.params && dev.params.aux) || '[]'); } catch (e) { l = null; }
  return Array.isArray(l) ? l.map(x => ({ n: String((x && x.n) || ''), c: Math.max(1, Math.min(16, Math.round(+(x && x.c)) || 1)) })) : [];
}
/* Su nombre: el del plugin o, sin él, «Salida N» (la principal es la 1). */
const plAuxNom = (l, k) => (l[k - 1] && l[k - 1].n) || (T('Salida') + ' ' + (k + 1));
/* Como pads de una Drum Aux (`nota`: el número del bus), o null. */
function plSalidasPads(inst) {
  if (!inst || inst.type !== 'plugininst') return null;
  const l = plAux(inst);
  return l.length ? l.map((b, i) => ({ nota: i + 1, nom: plAuxNom(l, i + 1), fab: false })) : null;
}
/* Lo que una Drum Aux puede sacar de un instrumento: los pads de una caja o los buses de un plugin. */
const dauxPads = inst => padsDeInst(inst) || plSalidasPads(inst);
/* Los buses (índices desde 0) que suman en la salida principal: con SALIDAS ·
   TODAS, los que no se lleva ninguna Drum Aux del proyecto que se monta. */
function plSumarLista(dev, host) {
  const l = plAux(dev);
  if (!l.length || (dev.params && dev.params.axs != null && +dev.params.axs < 0.5)) return [];
  const Q = (host && host.P) || P, f = Q && (Q.tracks || []).find(x => x.inst === dev), tom = new Set();
  if (f) Q.tracks.forEach(t => { if (t.daux && t.daux.track === f.id && t.daux.nota != null) tom.add(Math.round(+t.daux.nota)); });
  const o = [];
  for (let k = 1; k <= l.length; k++) if (!tom.has(k)) o.push(k - 1);
  return o;
}
/* Lo que dice el ayudante al cargar. El nodo nace con una salida por bus: con
   buses nuevos (la primera vez que carga ese plugin, o si cambian) se
   reconstruye, sin parar el transporte. */
function plAuxLlega(h, dev, l, cx) {
  if (!dev || dev.type !== 'plugininst' || !Array.isArray(l)) return;
  if (dev.params.axs == null) dev.params.axs = 1;
  const s = JSON.stringify(l.map(x => ({ n: String((x && x.n) || ''), c: Math.max(1, Math.min(16, Math.round(+(x && x.c)) || 1)) })));
  if ((dev.params.aux || '[]') === s) return;
  dev.params.aux = s;
  if (typeof marcarModificado === 'function') marcarModificado();
  if (esFueraDeLinea(cx)) return;
  setTimeout(() => {
    if (typeof E === 'undefined' || !E || E.ctx !== cx || !E.rebuild) return;
    E.rebuild();
    if (typeof renderAll === 'function') renderAll();
  }, 0);
}
/* Al pie de SALIDAS: cuántos buses de más tiene y cuáles se lleva una Drum Aux. */
function plAuxTag(dev) {
  const l = plAux(dev), m = dauxDeInst(dev);
  const tom = [...m.keys()].filter(k => k >= 1 && k <= l.length).sort((a, b) => a - b).map(k => plAuxNom(l, k) + ' → ' + m.get(k).name);
  return T('{n} salidas más').replace('{n}', l.length) + (tom.length ? ' · ' + tom.slice(0, 3).join(' · ') + (tom.length > 3 ? ' …' : '') : '');
}
/* El plugin de instrumento del que una Drum Aux saca una salida, si tiene
   latencia (`instLatDe` de su pista): lo de la Drum Aux llega igual de tarde. */
function dauxLatDe(t, Q) {
  if (!t || !t.daux || t.daux.track == null) return null;
  const f = (((Q || P) || {}).tracks || []).find(x => x.id === t.daux.track);
  return f && f.inst && f.inst.type === 'plugininst' ? instLatDe(f) : null;
}
Object.assign(EN, {
  'SALIDAS': 'OUTPUTS', 'Salidas': 'Outputs', 'PRINCIPAL': 'MAIN', 'TODAS': 'ALL', 'Salida': 'Output',
  '{n} salidas más': '{n} more outputs'
});
Object.assign(CATALA, {
  'SALIDAS': 'SORTIDES', 'Salidas': 'Sortides', 'PRINCIPAL': 'PRINCIPAL', 'TODAS': 'TOTES', 'Salida': 'Sortida',
  '{n} salidas más': '{n} sortides més'
});
function plLayout(dev) {
  const l = [{ t: 'PLUGIN', propio: d => plPanel(d) }];
  const p = dev.params || {};
  /* (fase 5c) la cadena lateral, si el plugin tiene entrada lateral; el MPE
     de un instrumento */
  if (dev.type === 'plugin' && (+p.scp > 0 || dev.sc))
    l.push({ t: 'CADENA LATERAL', fuente: 'Cadena lateral', vacia: 'NINGUNA', interna: 'Sin cadena lateral: su entrada lateral, apagada', cols: [],
      selPeq: 1, scDebajo: 1 });
  if (dev.type === 'plugininst') l.push({ t: 'MPE', sw: ['mpe'], swDer: 1, cols: +p.mpe > 0.5 ? [['mpr']] : [] });
  /* (fase 6l) un instrumento con salidas de más */
  if (dev.type === 'plugininst' && plAux(dev).length) l.push({ t: 'SALIDAS', sw: ['axs'], swDer: 1, cols: [], tag: d => plAuxTag(d), tagAbajo: 1 });
  const ks = [];
  plRanuras(dev).forEach((x, i) => { if (x) ks.push(['ra' + (i + 1), x.n || ('#' + x.i)]); });
  if (ks.length) { const cols = []; for (let i = 0; i < ks.length; i += 2) cols.push(ks.slice(i, i + 2)); l.push({ t: 'PARÁMETROS', cols }); }
  return l;
}
/* APRENDER: lo pide al ayudante y abre la ventana si no lo está. */
function plAprender(dev, on) {
  const h = manejadorDe(dev);
  if (!h || !h.aprender) { toast(T('El plugin no está cargado en el motor nativo')); return; }
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  v.aprende = !!on;
  h.aprender(!!on);
  if (on) { if (!v.ventana && h.ventana) h.ventana(true); toast(T('Mueve un mando en la ventana del plugin'), 4000); }
  plRepintar();
}
/* Quitar una ranura: su mando se va, con lo automatizado en su carril. */
function plQuitarRanura(dev, i) {
  const r = plRanuras(dev); if (!r[i]) return;
  H.push(T('Quitar la ranura {n}').replace('{n}', i + 1));
  r[i] = null; dev.ran = r;
  dev.params['ra' + (i + 1)] = 0;
  const h = manejadorDe(dev); if (h && h.ranuras) h.ranuras();
  if (typeof marcarModificado === 'function') marcarModificado();
  renderAll();
}
/* El mando de una ranura que ha cambiado en la ventana del plugin, a la vista. */
function plVerRanura(dev, k, v) {
  const fin = '|' + autoClave(dev, k);
  document.querySelectorAll('[data-clave="' + k + '"]').forEach(w => { if (w.setValue && String(w.dataset.map || w.dataset.auto || '').endsWith(fin)) w.setValue(v); });
}
/* La latencia viva de un plugin de instrumento (la de un efecto la lleva
   chainOf, por `latK`): cuando cambia, la PDC se rehace sin reconstruir, o
   reconstruye si hace falta más de lo que dan sus retardos (fase 5c). */
function plLatInst(h, dev, ctx, host) {
  const n = latDev(dev, ctx.sampleRate);
  if (n === h._lat) return;
  h._lat = n;
  if (host && host._pdcListo && host.pdcRecalcular) host.pdcRecalcular();
}
/* EL ASA DE UN PLUGIN, efecto o instrumento (`inst`): el nodo del motor
   (`ctx.__plugin`), su estado, su ventana y su transporte. Lo de cada
   momento vive en `PL_VIVO`, por el id del dispositivo. Con Chrome, el
   efecto deja pasar el sonido y el instrumento calla. */
function plConstruir(ctx, host, dev, inst) {
  const P = (dev && dev.params) || {};
  const clave = dev ? dev.id : 'pl' + Math.random().toString(36).slice(2);
  const h = { _estUlt: P.est || '' };
  if (!ctx.__nativo) {
    const g = ctx.createGain();
    if (inst) Object.assign(h, { out: g, node: g, _lat: latDev(dev, ctx.sampleRate), set(k) { if (k === 'latm') plLatInst(h, dev, ctx, host); }, noteOn() { return null; }, noteOff() { }, panic() { } });
    else Object.assign(h, { in: g, out: g, node: g, set() { } });
    if (esFueraDeLinea(ctx)) plAvisarChrome();
    return h;
  }
  /* (ARA 2, A2) un efecto de una pista de audio nace con lo suyo de ARA (ver
     ARA): el sondeo en directo, el modelo entero al exportar. */
  const araIni = inst ? undefined : araInicio(ctx, host, dev, h);
  h._arnIni = +P.arn > 0.5;
  const node = ctx.__plugin({ clave, f: P.f, r: P.r, u: P.u, est: P.est || '', titulo: (P.pn || 'Plugin') + ' · DAWning', apagado: !inst && !!(dev && dev.on === false), ara: araIni,
    ranuras: dev ? plRanIds(dev) : null,
    /* (fase 5c) con una fuente en su cadena lateral, el ayudante enciende su
       entrada lateral; un instrumento, si sus notas van en MPE y con qué rango */
    lateral: !inst && !!(dev && dev.sc), mpe: inst && +P.mpe > 0.5, rango: P.mpr == null ? 48 : +P.mpr,
    /* (fase 6l) un instrumento abre todos sus buses de salida: los de más que
       ya se saben, una salida del nodo cada uno, y los que suman en la principal */
    salidas: !!inst, aux: inst && dev ? plAux(dev).map(b => b.c) : null, sumar: inst && dev ? plSumarLista(dev, host) : null,
    /* (fase 2) su grupo: un ayudante para los plugins de su canal (ver plProceso) */
    grupo: plProceso(dev, host) });
  Object.assign(h, inst ? { out: node, node } : { in: node, out: node, node });
  if (!inst) h.scIn = node;            // la cadena lateral llega a su entrada 1 (conectarCadenasLaterales)
  if (inst) h._lat = latDev(dev, ctx.sampleRate);      // su latencia viva (ver plLatInst)
  const D = () => h._dev || dev;
  if (!PL_VIVO.has(clave)) PL_VIVO.set(clave, { estado: 'cargando' });
  /* El estado: uno que llega distinto del último que se sabe (deshacer) se
     le pone al plugin. Una ranura: su valor, al parámetro que tiene puesto
     (al motor, que se lo da al plugin al principio del bloque siguiente). */
  h.set = (k, v) => {
    if (k === 'est' && v && v !== h._estUlt) { h._estUlt = v; if (h._ara) araPoner(h, node); else node.port.postMessage({ o: 'poner', b64: v }); return; }
    /* (ARA 2) el archivo de ARA va con el estado (deshacer); el interruptor ARA lo vuelve a cargar */
    if (k === 'arc') { if (h._ara && v && v !== h._arcUlt) { h._arcUlt = v; araPoner(h, node); } return; }
    if (k === 'arn') { if (!inst && (+v > 0.5) !== h._arnIni) { h._arnIni = +v > 0.5; araRecargar(D(), h); } return; }
    if (k === 'ara') return;
    if (k === 'latm' && inst) { plLatInst(h, D(), ctx, host); return; }
    if (k === 'axs' && inst) { node.port.postMessage({ t: 'sumar', l: plSumarLista(D(), host) }); return; }
    const i = plRanIndice(k); if (i < 0) return;
    const x = plRanuras(D())[i]; if (!x) return;
    const vv = PL_VIVO.get(clave); if (vv) (vv.ultRa = vv.ultRa || {})[i] = performance.now();
    node.port.postMessage({ t: 'p', id: x.i, v: clamp(+v || 0, 0, 1) });
  };
  /* Las ranuras puestas, al ayudante (al nacer van con el inicio; esto es
     para cuando se engancha a uno que ya estaba, y al cambiarlas). */
  h.ranuras = () => node.port.postMessage({ o: 'ranuras', ids: plRanIds(D()) });
  h.aprender = on => node.port.postMessage({ o: 'aprender', v: !!on });
  h.ranuras();
  if (!inst) h.alEncender = on => node.port.postMessage({ t: 'on', v: on ? 1 : 0 });
  h.transporte = a => {
    /* (ARA 2, A2) y el segundo de la canción del ancla, con el bucle del
       arreglo en segundos: con ellos el motor da a cada bloque su posición en
       la canción (`tr[2]`, grafo.js), que es lo que un plugin ARA mira para
       saber qué suena y lo que VST3 llama `projectTimeSamples`. */
    const tb = host && host.tab, Lp = host && host.P && host.P.loop;
    const bucle = !!(Lp && Lp.on && Lp.b > Lp.a && ((host && host.startBeat) || 0) < Lp.b);
    node.port.postMessage({ t: 'tr', f: Math.round((+a.t || 0) * ctx.sampleRate), ppq: +a.b || 0, tempo: plTempo(host), on: a.on ? 1 : 0,
      s: tempoB2S(+a.b || 0, tb), la: bucle ? tempoB2S(Lp.a, tb) : null, lb: bucle ? tempoB2S(Lp.b, tb) : null });
  };
  h.ventana = v => node.port.postMessage({ o: 'ventana', v: !!v, titulo: (D().params.pn || 'Plugin') + ' · ' + DK.vent.canal(D().id) + (DUSK ? 'DUSKing' : 'DAWning') });
  node.port.onmessage = e => plLlega(h, D(), e.data, ctx);
  if (ctx.__plVivos) ctx.__plVivos.add(clave);
  if (inst) plNotas(h, node, ctx, D);
  /* (fase 6l) una salida de más, para una Drum Aux: `nota` es el número del bus, que es la salida del nodo */
  if (inst) h.padSalida = nota => {
    const k = Math.round(+nota);
    if (!(k >= 1 && k < node.numberOfOutputs)) return null;
    const g = ctx.createGain(); node.connect(g, k);
    return g;
  };
  return h;
}
/* LAS NOTAS DE UN PLUGIN DE INSTRUMENTO (fase 5b): MIDI con su trama (`f`,
   la del contexto; sin instante, «ya»). La rueda de tono es la inflexión;
   la de modulación, la expresión, el pedal y los continuos del clip, sus CC
   (`PL_CC`); la presión, presión de canal. El motor guarda lo que suena y el
   pánico lo suelta (ver PluginNodo en grafo.js).
   SIN MPE, todo por el canal 1, y la presión de cada nota (de un controlador
   MPE o de la curva de un clip) se pliega: la mayor de las que suenan.
   CON MPE (fase 5c, `mpe`), como la salida MIDI en MPE (`midiOutInst`): la
   zona baja, cada nota a su canal (2–16) con su inflexión, su presión y su
   CC 74, y lo común (la rueda, los CC del clip) por el canal 1. El canal de
   una nota es el que acabó antes (el planificador llama a noteOn, noteOff y
   expr de cada nota seguidos, con instantes del futuro), y lo de una vuelta
   del planificador sale ordenado en la microtarea siguiente: así el note-on
   lleva delante sus primeros valores, que llegan detrás con su instante. La
   zona (el mensaje de configuración, RPN 6, y el Rango MPE, RPN 0) se le
   dice al cargar y al cambiarla (`mpeZona`); un CLAP con notas de CLAP la
   recibe además como expresiones de nota (en el ayudante). */
const PL_CC = { mod: 1, expr: 11, vol: 7, pan: 10, fCut: 74, sus: 64 };
function plNotas(h, node, ctx, D) {
  const vivas = new Map(), pres = new Map(); let n = 0;
  const m = (t, st, a, b) => node.port.postMessage({ t: 'm', f: t == null || !isFinite(t) ? null : Math.round(t * ctx.sampleRate), s: st, a: a & 127, b: b & 127 });
  const s7 = v => Math.round(clamp(+v || 0, 0, 1) * 127);
  const inflexion = (v, t) => { const b = Math.round(clamp(((+v || 0) + 1) / 2, 0, 1) * 16383); m(t, 0xE0, b & 127, b >> 7); };
  const par = () => ((D && D()) || {}).params || {};
  const enMpe = () => +par().mpe > 0.5;
  const rango = () => { const r = par().mpr; return r == null || !isFinite(+r) ? 48 : clamp(Math.round(+r), 0, 96); };
  const Z = { fin: new Float64Array(16), cola: [], prog: false, seq: 0, zona: '' };
  const vaciar = () => {
    Z.prog = false;
    const l = Z.cola; Z.cola = [];
    const k = q => q.t == null ? -Infinity : q.t;
    l.sort((a, b) => k(a) - k(b) || a.i - b.i);
    for (const q of l) {
      if (!q.pe) { m(q.t, q.s, q.a, q.b); continue; }
      const pe = q.pe, c = pe.c, x = pe.x, bb = mpeSalBend(x.b);
      m(q.t, 0xE0 | c, bb[0], bb[1]); m(q.t, 0xB0 | c, 74, x.s != null ? mpeSal7(x.s) : 64); m(q.t, 0xD0 | c, mpeSal7(x.p), 0);
      m(q.t, 0x90 | c, pe.nota, pe.vel);
      pe.salio = true;
    }
  };
  const encola = (t, q) => { q.t = t; q.i = Z.seq++; Z.cola.push(q); if (!Z.prog) { Z.prog = true; queueMicrotask(vaciar); } };
  /* El canal de una nota que empieza en `t`: de los que ya han acabado, el
     que acabó antes; si suenan los quince, el que acaba antes, soltando su nota. */
  const canal = t => {
    const ahora = t == null ? ctx.currentTime : t;
    let best = 1;
    for (let c = 2; c < 16; c++) if (Z.fin[c] < Z.fin[best]) best = c;
    if (Z.fin[best] > ahora + 1e-9) vivas.forEach(o => { if (o.c !== best || o.off <= ahora + 1e-9) return; encola(t, { s: 0x80 | best, a: o.p, b: 0 }); o.off = ahora; });
    return best;
  };
  /* Lo que acabó hace rato, fuera (se guarda un poco: la cola de su expresión). */
  const limpiar = () => { const viejo = ctx.currentTime - 2; vivas.forEach((o, k) => { if (o.off < viejo) vivas.delete(k); }); };
  const plegada = t => { let mx = 0; pres.forEach(v => { if (v > mx) mx = v; }); m(t, 0xD0, s7(mx), 0); };
  /* La zona, al plugin: al cargar (`siempre`) y cuando cambia. Sin MPE, y
     sin haberlo tenido, no se le dice nada. */
  h.mpeZona = siempre => {
    const on = enMpe(), r = rango(), clave = on ? 'on' + r : 'off';
    if (!siempre && clave === Z.zona) return;
    const antes = Z.zona; Z.zona = clave;
    node.port.postMessage({ o: 'mpe', v: on, rango: r });
    if (!on && !(antes && antes !== 'off')) return;
    m(null, 0xB0, 101, 0); m(null, 0xB0, 100, 6); m(null, 0xB0, 6, on ? 15 : 0); m(null, 0xB0, 101, 127); m(null, 0xB0, 100, 127);
    if (on) for (let c = 1; c < 16; c++) { m(null, 0xB0 | c, 101, 0); m(null, 0xB0 | c, 100, 0); m(null, 0xB0 | c, 6, r); m(null, 0xB0 | c, 38, 0); m(null, 0xB0 | c, 101, 127); m(null, 0xB0 | c, 100, 127); }
  };
  h.noteOn = (t, p, v) => {
    const k = ++n, nota = p & 127, vel = Math.max(1, Math.min(127, Math.round(+v || 100)));
    if (enMpe()) {
      limpiar();
      const c = canal(t), pe = { c, nota, vel, x: {}, t, salio: false };
      vivas.set(k, { p: nota, c, off: Infinity, pe });
      Z.fin[c] = Infinity;
      encola(t, { pe });
      return k;
    }
    vivas.set(k, { p: nota, c: 0, off: Infinity });
    m(t, 0x90, nota, vel);
    return k;
  };
  h.noteOff = (t, k) => {
    const o = vivas.get(k); if (!o || o.off !== Infinity) return;
    if (o.pe) {
      o.off = t == null ? ctx.currentTime : t;
      let fin = o.off;
      vivas.forEach(q => { if (q !== o && q.c === o.c && q.off > fin) fin = q.off; });
      Z.fin[o.c] = fin;
      encola(t, { s: 0x80 | o.c, a: o.p, b: 0 });
      return;
    }
    vivas.delete(k);
    m(t, 0x80, o.p, 0);
    if (pres.delete(k)) plegada(t);
  };
  /* La expresión de cada nota: inflexión (`b`, de −1 a 1), deslizamiento
     (`s`) y presión (`p`). En MPE, a su canal; el primer valor, con el
     note-on que aún no ha salido. Sin MPE, sólo la presión, plegada. */
  h.expr = (t, k, q, v) => {
    const o = vivas.get(k); if (!o) return;
    if (!o.pe) {
      if (q !== 'p' || o.off !== Infinity) return;
      pres.set(k, clamp(+v || 0, 0, 1)); plegada(t);
      return;
    }
    const pe = o.pe;
    if (!pe.salio && (t === pe.t || (t != null && pe.t != null && Math.abs(t - pe.t) < 1e-9))) { pe.x[q] = v; return; }
    if (t != null && t > o.off + 1e-9) return;        // después de soltarla, el canal puede ser ya de otra
    if (q === 'b') { const bb = mpeSalBend(v); encola(t, { s: 0xE0 | o.c, a: bb[0], b: bb[1] }); }
    else if (q === 's') encola(t, { s: 0xB0 | o.c, a: 74, b: mpeSal7(v) });
    else if (q === 'p') encola(t, { s: 0xD0 | o.c, a: mpeSal7(v), b: 0 });
  };
  h.panic = () => { vivas.clear(); pres.clear(); Z.cola = []; Z.fin.fill(0); node.port.postMessage({ t: 'panic' }); };
  /* En vivo (teclado sin MPE): ya, por el canal 1. */
  h.expresion = (k, v) => {
    if (k === 'at') m(null, 0xD0, s7(v), 0);
    else if (k === 'bend') inflexion(v, null);
    else if (PL_CC[k] != null) m(null, 0xB0, PL_CC[k], s7(v));
  };
  h.sostenido = (v, t) => m(t, 0xB0, 64, s7(v));
  const poner = h.set;
  h.set = (k, v, t) => {
    if (k === 'bend') inflexion(v, t);
    else if (PL_CC[k] != null) m(t, 0xB0, PL_CC[k], s7(v));
    else { poner(k, v, t); if (k === 'mpe' || k === 'mpr') h.mpeZona(false); }
  };
}
/* El tempo para el transporte del plugin. */
function plTempo(host) {
  const Pp = (host && host.P) || (typeof P !== 'undefined' ? P : null);
  return Pp && +Pp.bpm > 0 ? +Pp.bpm : 120;
}
/* RELANZAR UN PROCESO DE PLUGINS QUE SE CAE (15-dic-2026, auditoría). Si el
   ayudante sale con un código distinto de 0 o lo tira una señal, se vuelve a
   cargar solo, como haría VOLVER A CARGAR: se olvida su estado y se rehace el
   grafo. Un cierre a propósito (quitar el plugin, cerrar DAWning, rehacer el
   grafo) llega sin código, porque el motor ya ha recogido el proceso: ése no se
   relanza. Como un proceso lleva todos los plugins de un fabricante, se juntan
   los `fin` que lleguen seguidos y se rehace una sola vez. Más de
   PL_RELANZAR_MAX caídas en PL_RELANZAR_VENTANA ms: se deja caído (con su
   aviso y su botón), para no entrar en un bucle con un plugin que no aguanta.
   Exportando no se toca: la exportación ya se para con un plugin colgado. */
const PL_RELANZAR_MAX = 3, PL_RELANZAR_VENTANA = 120000, PL_RELANZAR_ESPERA = 1500;
let PL_RELANZAR_T = 0;
function plRelanzar(h, dev, m, v, cx, nom) {
  if (!m.senal && !(m.codigo != null && +m.codigo !== 0)) return false;
  if (typeof E === 'undefined' || !E || E.offline || esFueraDeLinea(cx)) return false;
  if (manejadorDe(dev) !== h) return false;          // ya no es el de ahora
  const ahora = Date.now();
  v.caidas = (v.caidas || []).filter(t => ahora - t < PL_RELANZAR_VENTANA);
  v.caidas.push(ahora);
  if (v.caidas.length > PL_RELANZAR_MAX) {
    toast(T('{x} se ha caído {n} veces seguidas: no se vuelve a abrir solo').replace('{x}', nom).replace('{n}', v.caidas.length), 9000);
    return true;
  }
  v.relanzar = true;
  toast(T('{x} ha caído: se vuelve a abrir').replace('{x}', nom), 5000);
  if (!PL_RELANZAR_T) PL_RELANZAR_T = setTimeout(() => {
    PL_RELANZAR_T = 0;
    let n = 0;
    PL_VIVO.forEach((x, id) => { if (x.relanzar) { PL_VIVO.set(id, { caidas: x.caidas }); n++; } });
    if (!n || typeof E === 'undefined' || !E || E.offline) return;
    E.rebuild(); renderAll();
  }, PL_RELANZAR_ESPERA);
  return true;
}
Object.assign(EN, {
  '{x} ha caído: se vuelve a abrir': '{x} crashed: reopening it',
  '{x} se ha caído {n} veces seguidas: no se vuelve a abrir solo': '{x} crashed {n} times in a row: it won\'t reopen by itself'
});
Object.assign(CATALA, {
  '{x} ha caído: se vuelve a abrir': '{x} ha caigut: es torna a obrir',
  '{x} se ha caído {n} veces seguidas: no se vuelve a abrir solo': '{x} ha caigut {n} cops seguides: no es torna a obrir sol'
});
/* Lo que cuenta el ayudante (por el nodo del motor). */
function plLlega(h, dev, m, cx) {
  if (!m || !dev) return;
  if (h && h._araSale) { if (m.t === 'fin') h._araSale(); return; }   // (ARA 2) se cierra para volver a cargarlo: araRecargar
  /* CADENAS EN CALIENTE: el plugin recién puesto entra en rampa ahora
     (Engine.cadEsperaListo), después de lo que diga aquí de su latencia. */
  if (h && h._alListo && (m.t === 'listo' || m.t === 'enganchado' || m.t === 'error')) setTimeout(h._alListo, 0);
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  const nom = dev.params.pn || 'Plugin';
  /* CONSOLE 1 UNIDO: si se cae o no carga, el nivel vuelve a DAWning */
  if ((m.t === 'error' || m.t === 'fin') && c1pEs(dev)) c1pSoltar(dev);
  switch (m.t) {
    case 'listo':
      v.estado = 'listo'; v.error = null; plLatencia(h, dev, m.lat, cx);
      if (v.abrirLuego) { v.abrirLuego = false; if (h && h.ventana) h.ventana(true); }      // se pidió mientras cargaba (VENTANAS DE EFECTO)
      araListo(h, dev, m, cx);                    // (ARA 2) si tiene ARA, su modelo
      /* (fase 5c) cuántos canales tiene su entrada lateral (0: ninguna; el
         panel enseña CADENA LATERAL si tiene) y, si es MPE, la zona */
      if (m.sc != null && (+dev.params.scp || 0) !== (m.sc | 0)) dev.params.scp = m.sc | 0;
      v.lateral = !!m.lateral;
      plAuxLlega(h, dev, m.aux, cx);              // (fase 6l) sus salidas de más
      /* (fase 5d) si el MPE le llega por expresiones de nota, adónde va
         cada cosa ({x, y, p}: los nombres del plugin; vacío, no va a una) */
      v.ne = m.ne && typeof m.ne === 'object' ? m.ne : null;
      if (h && h.mpeZona) h.mpeZona(true);
      if (c1pEs(dev)) c1pPreparar(h, dev, cx);       // CONSOLE 1: unirlo al mezclador
      if (!esFueraDeLinea(cx)) plCanalMandar(h, dev, true);   // y su canal (ver EL CANAL DE CADA PLUGIN)
      break;
    case 'enganchado': araEnganchado(h, dev, cx); if (v.estado !== 'error') v.estado = v.estado === 'caido' ? 'caido' : v.estado || 'listo'; if (h && h.mpeZona) h.mpeZona(true); if (c1pEs(dev)) c1pPreparar(h, dev, cx); if (!esFueraDeLinea(cx)) plCanalMandar(h, dev, true); break;
    case 'lateral': v.lateral = !!m.v; break;
    case 'ids': if (v.idsEspera) v.idsEspera(Array.isArray(m.l) ? m.l : []); return;
    /* LO VIGILADO (Console 1 unido al mezclador) y los textos de un parámetro */
    case 'vg': c1pLlega(h, dev, m); return;
    case 'textos': if (v.textosEspera) v.textosEspera(m); return;
    case 'lat': plLatencia(h, dev, m.n, cx); break;
    case 'estado':
      if (v.estadoEspera) { const f = v.estadoEspera; v.estadoEspera = null; setTimeout(f, 0); }   // (PLUGINS EN DAWPROJECT) plEstadosFrescos
      /* Lo tocado en su ventana (`toque`) es un paso del historial: se apila
         ANTES de apuntarlo, uno por gesto (lo que llega en menos de 1,5 s va
         en el mismo). Lo que cambia solo (al cargar, al ponerle un estado) se
         apunta sin paso. */
      /* (ARA 2) con ARA, el estado trae también el archivo de ARA (`ara`):
         lo editado en su ventana cambia uno, el otro o los dos */
      if ((m.b64 && m.b64 !== dev.params.est) || (m.ara && m.ara !== dev.params.arc)) {
        if (m.toque && typeof H !== 'undefined' && H.push) {
          const ahora = performance.now();
          if (!v.ultToque || ahora - v.ultToque > 1500) H.push(T('{x}: cambios en su ventana').replace('{x}', nom));
          v.ultToque = ahora;
        }
        if (m.b64) { dev.params.est = m.b64; if (h) h._estUlt = m.b64; }
        if (m.ara) { dev.params.arc = m.ara; if (h) h._arcUlt = m.ara; }
        if (typeof marcarModificado === 'function') marcarModificado();
      }
      return;
    case 'ventana': v.ventana = !!m.v; if (m.e) toast(T('{x} no abre su ventana').replace('{x}', nom) + ': ' + m.e, 7000); break;
    case 'error': v.estado = 'error'; v.error = String(m.e || ''); v.ventana = false; toast(T('No se ha podido cargar {x}').replace('{x}', nom) + ': ' + v.error, 9000); break;
    case 'aviso': console.warn('plugin · ' + nom + ': ' + m.e); return;
    /* ARA 2 (A2): lo que cuenta su documento (ver ARA) */
    case 'ara': case 'ara_aviso': case 'ara_analisis': case 'ara_contenido': case 'ara_pide': case 'ara_lic': araLlega(h, dev, m, cx, v); return;
    /* ⌘Z, ⌘⇧Z y ⌘Y pulsados con la ventana del plugin delante (el teclado es
       de su proceso): son de DAWning. */
    case 'atajo': if (typeof H !== 'undefined') { if (m.k === 'deshacer') H.undo(); else if (m.k === 'rehacer') H.redo(); } return;
    /* APRENDER: el parámetro tocado en su ventana, a la primera ranura libre
       (un paso de deshacer), con el valor que tiene. */
    case 'aprende': {
      v.aprende = false;
      const r = plRanuras(dev), ya = r.findIndex(x => x && x.i === m.id), nomP = String(m.n || '').trim() || ('#' + m.id);
      if (ya >= 0) { toast(T('{x} ya está en la ranura {n}').replace('{x}', nomP).replace('{n}', ya + 1)); break; }
      const i = r.findIndex(x => !x);
      if (i < 0) { toast(T('Las dieciséis ranuras están llenas: quita una')); break; }
      if (typeof H !== 'undefined' && H.push) H.push(T('Ranura {n}: {x}').replace('{n}', i + 1).replace('{x}', nomP));
      r[i] = { i: m.id >>> 0, n: nomP }; dev.ran = r;
      dev.params['ra' + (i + 1)] = clamp(+m.v || 0, 0, 1);
      if (h && h.ranuras) h.ranuras();
      if (typeof marcarModificado === 'function') marcarModificado();
      toast(T('Ranura {n}: {x}').replace('{n}', i + 1).replace('{x}', nomP));
      if (typeof renderAll === 'function') renderAll();
      return;
    }
    /* Una ranura que ha cambiado en la ventana del plugin: el mando la sigue
       (sin paso de deshacer: lo tocado en la ventana ya lo apunta el estado).
       Lo que DAWning acaba de mandar no vuelve: se ignora un rato. */
    case 'pv': {
      const i = +m.i, k = 'ra' + (i + 1);
      if (!(i >= 0 && i < PL_RANURAS) || !plRanuras(dev)[i]) return;
      if (v.ultRa && performance.now() - (v.ultRa[i] || 0) < 500) return;
      const x = clamp(+m.v || 0, 0, 1);
      if (Math.abs((+dev.params[k] || 0) - x) < 0.002) return;
      dev.params[k] = x;
      plVerRanura(dev, k, x);
      return;
    }
    case 'fin': if (v.estado !== 'error') { v.estado = 'caido'; if (!plRelanzar(h, dev, m, v, cx, nom)) toast(T(m.senal ? '{x} ha caído' : '{x} se ha cerrado').replace('{x}', nom), 7000); } v.ventana = false; break;
    default: return;
  }
  plRepintar();
}
/* Los parámetros del propio plugin (id, nombre y valor de 0 a 1), del
   ayudante: la orden `ids`, y la respuesta llega a `plLlega`. */
function plPedirIds(dev, max) {
  const h = manejadorDe(dev);
  if (!h || !h.node || !h.node.port) return Promise.reject(new Error('no está cargado en el motor nativo'));
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  return new Promise((res, rej) => {
    const to = setTimeout(() => { if (v.idsEspera === fin) v.idsEspera = null; rej(new Error('no ha contestado en 6 s')); }, 6000);
    const fin = l => { clearTimeout(to); v.idsEspera = null; res(l); };
    v.idsEspera = fin;
    h.node.port.postMessage({ o: 'ids', max: max || 4096 });
  });
}
/* La latencia que declara el plugin: a la PDC, sin reconstruir (`latK`). */
/* (10-dic-2026) LA LATENCIA DE CADA PLUGIN, POR FRECUENCIA: id del
   dispositivo → (frecuencia → muestras), lo que ha dicho su ayudante en un
   motor a esa frecuencia (el que suena o uno de exportar). Un plugin no
   retrasa lo mismo en segundos a 48 que a 96 kHz. Un motor de exportar sólo
   la apunta aquí y avisa a su asa: no cambia `latm`/`latsr` del proyecto,
   que son los del motor que suena. */
const PL_LAT_SR = new Map();
function plLatencia(h, dev, n, cx) {
  if (n == null || !isFinite(+n)) return;
  n = Math.max(0, Math.round(+n));
  const sr = (cx && cx.sampleRate) || 48000;
  let porSr = PL_LAT_SR.get(dev.id); if (!porSr) PL_LAT_SR.set(dev.id, porSr = new Map());
  porSr.set(sr, n);
  if (esFueraDeLinea(cx)) { if (h && h.set) h.set('latm', n); return; }
  if (+dev.params.latm === n && +dev.params.latsr === sr) return;
  dev.params.latm = n; dev.params.latsr = sr;
  if (h && h.set) h.set('latm', n);
}
let PL_PINTAR = 0;
function plRepintar() {
  if (PL_PINTAR) return;
  PL_PINTAR = requestAnimationFrame(() => { PL_PINTAR = 0; DK.vent.avisar(); if (typeof renderChain === 'function' && document.querySelector('.dpanel')) renderChain(); });
}
/* EL CANAL DE CADA PLUGIN (4-dic-2026, Lord Labsubs: «usando el plugin Console 1,
   los nombres y colores de las pistas no se trasladan al OSD de Softube […] si
   reordeno los canales en DAWning, no tiene ningún efecto»). DAWning le dice a
   cada plugin el NOMBRE, el COLOR y el NÚMERO del canal donde está, como un
   anfitrión de VST3 (ChannelContext::IInfoListener; un AU, sólo el nombre): la
   orden `canal` del ayudante. El número es su sitio en el mezclador —pistas,
   luego retornos, luego el máster—, en un solo espacio de números («DAWning»),
   y empieza en 1; las pistas sin plugin dejan su hueco, como en cualquier DAW
   (Console 1 lo llena con su modo compacto). Se manda al cargar y cuando
   cambia algo (`plCanalesMirar`, dos veces por segundo: renombrar, recolorear,
   reordenar, poner o quitar pistas). Console 1 lo enseña en su On-Screen
   Display y ordena por el número sus tiras y las de la Fader. */
function plCanalInfo(dev) {
  if (typeof P === 'undefined' || !P) return null;
  const canal = devCanalDe(dev); if (!canal) return null;
  const nt = (P.tracks || []).length, ti = (P.tracks || []).indexOf(canal), ri = (P.returns || []).indexOf(canal);
  /* El número, el mismo que le da DAWning al On-Screen Display (`ddcCanales`:
     con los VCA en su sitio); si aún no se puede saber, sin ellos. */
  let i = 0; try { i = ddcCanales().indexOf(canal) + 1; } catch (e) { i = 0; }
  if (!(i > 0)) i = ti >= 0 ? ti + 1 : ri >= 0 ? nt + ri + 1 : nt + (P.returns || []).length + 1;
  const m = /^#?([0-9a-f]{6})$/i.exec(String(canal.color || ''));
  const color = (0xFF000000 | (m ? parseInt(m[1], 16) : 0x808080)) >>> 0;
  const n = canal === P.master ? 'Master' : String(canal.name || '').trim() || (ti >= 0 ? 'Track ' + (ti + 1) : 'Return ' + String.fromCharCode(65 + Math.max(0, ri)));
  /* Un Console 1 se llama como su tira en el On-Screen Display. Y con el OSD en
     la otra ventana (DE QUIÉN ES EL OSD), lejos de los números de sus pistas y
     con el nombre de la suya delante: así no se cuela en ellas. */
  if (c1pEs(dev)) { const s = DDC.nombre(canal, i), f = DDC.fuera(); return { n: f ? DK.NOMBRE[DK.yo] + ' · ' + s : s, uid: ddcId(canal), color, i: f ? i + 500 : i, es: 'DAWning', eo: 0 }; }
  return { n, uid: String(canal === P.master ? 'mst' : canal.id), color, i, es: 'DAWning', eo: 0 };
}
function plCanalMandar(a, dev, siempre) {
  if (!a || !a.node || !a.node.port || !dev) return;
  const x = plCanalInfo(dev); if (!x) return;
  const k = JSON.stringify(x);
  if (!siempre && a._canalK === k) return;
  a._canalK = k;
  try { a.node.port.postMessage(Object.assign({ o: 'canal' }, x)); } catch (e) { globalThis.calla?.(e) }
}
/* Los plugins del motor que suena, cargados: a cada uno, lo de su canal si ha cambiado. */
function plCanalesMirar() {
  if (typeof E === 'undefined' || !E || !E.nodes || typeof ctx === 'undefined' || !ctx || !ctx.__nativo || esFueraDeLinea(ctx)) return;
  const uno = a => {
    const d = a && a._dev;
    if (!d || (d.type !== 'plugin' && d.type !== 'plugininst')) return;
    if ((PL_VIVO.get(d.id) || {}).estado !== 'listo') return;
    plCanalMandar(a, d, false);
  };
  asasRecorrer(E.masterDevs, uno);
  E.nodes.forEach(h => { if (h && h.inst) uno(h.inst); asasRecorrer(asasCanal(h), uno); });
}
var PL_CANALES_RELOJ = PL_CANALES_RELOJ || (plHay() ? setInterval(() => { try { plCanalesMirar(); } catch (e) { globalThis.calla?.(e) } }, 500) : 0);
/* FASE 2 (11-dic-2026): VARIOS PLUGINS EN UN AYUDANTE. Los plugins de un
   mismo canal (pista, retorno o máster) se cargan en un solo proceso
   (`dawning-plugin anfitrion`): menos procesos, menos memoria y menos CPU, y
   la cadena de la pista pasa de uno a otro dentro de él. Si ese proceso cae,
   caen todos los suyos (VOLVER A CARGAR, y AISLAR el que falle). AISLAR
   (`params.ais`) lo deja en un proceso suyo, como antes. Un plugin de ARA
   se aísla solo (lo decide el ayudante), y los de Overbridge van siempre
   solos (grafo.js). DAWNING_PLUGINS_JUNTOS=0: todos solos.
   RAM (12-dic-2026): se dice el canal y, tras «|», el fabricante; el addon
   junta por FABRICANTE (los de una marca comparten bibliotecas y licencia:
   40 Softube, de 3,1 GB a 0,85 GB) salvo DAWNING_PLUGINS_GRUPO=canal. */
function plProceso(dev, host) {
  if (!dev || +(dev.params || {}).ais > 0.5) return undefined;
  const Q = (host && host.P) || (typeof P !== 'undefined' ? P : null);
  const l = devCanales(Q), c = l.find(x => devPorId(x, dev.id));
  if (!c) return undefined;
  const fab = String((dev.params || {}).pv || '').replace(/[|]/g, ' ').trim();
  return 'canal ' + (c.id != null ? c.id : (Q && c === Q.master ? 'máster' : 'n' + l.indexOf(c))) + '|' + fab;
}
/* EJECUTAR COMO (12-dic-2026, antes el botón AISLAR del panel): en el menú
   contextual del plugin, CON LOS DE SU MARCA (el proceso compartido, el de
   siempre) o EN UN PROCESO PROPIO (`params.ais` = 1, lo que hacía AISLAR: un
   proyecto que lo tenía puesto abre igual). Un plugin nuevo entra con el modo
   de Ajustes de audio ▸ Plugins nuevos (`AUD.plEjec`) o, si se le eligió uno
   en el menú contextual del navegador, con el suyo (`PL_EJEC_TIPO`, de este
   ordenador). Los de Overbridge y los de ARA (con ARA · SÍ) van siempre solos:
   su menú lo dice y no deja cambiarlo. */
const PL_EJEC_MODOS = [['marca', 'Con los de su marca'], ['propio', 'En un proceso propio']];
const PL_EJEC_CLAVE = 'dawning.plEjec';
let PL_EJEC_TIPO = (() => { try { const v = JSON.parse(localStorage.getItem(PL_EJEC_CLAVE) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
function plEjecClave(pl) { return pl ? String(pl.f || '') + ':' + String(pl.u || pl.r || '') : ''; }
function plEjecModo(dev) { return +((dev && dev.params) || {}).ais > 0.5 ? 'propio' : 'marca'; }
/* Siempre en un proceso propio: Overbridge (grafo.js, `this.ob`) y ARA (el ayudante). */
function plEjecFijo(dev) {
  const p = (dev && dev.params) || {};
  if (/\/Elektron\//i.test(String(p.r || '')) || /454C454B$/i.test(String(p.u || ''))) return 'Overbridge';
  if (dev && dev.type === 'plugin' && +p.ara > 0.5 && !(+p.arn > 0.5)) return 'ARA';
  return '';
}
/* A otro proceso (o de vuelta con los de su marca), cargándolo otra vez. */
function plEjecutar(dev, modo) {
  if (!dev || plEjecModo(dev) === modo) return;
  H.push(T('Ejecutar como'));
  dev.params.ais = modo === 'propio' ? 1 : 0;
  araRecargar(dev);
  if (typeof marcarModificado === 'function') marcarModificado();
}
/* Lo que añade al menú contextual de la cadena sobre el panel de un plugin. */
function plEjecItems(dev) {
  if (!dev || (dev.type !== 'plugin' && dev.type !== 'plugininst')) return [];
  const fijo = plEjecFijo(dev), m = plEjecModo(dev);
  const sub = () => fijo
    ? [['En un proceso propio', null, '✓'], T(fijo === 'ARA' ? 'Con ARA va siempre en un proceso propio' : 'Overbridge va siempre en un proceso propio')]
    : PL_EJEC_MODOS.map(([k, n]) => [n, () => plEjecutar(dev, k), k === m ? '✓' : null]);
  return [['Ejecutar como', null, null, sub]];
}
/* Y al del navegador: el modo con el que entra ESE plugin (o el de Ajustes). */
function plEjecItemsTipo(pl) {
  const k = plEjecClave(pl); if (!k) return [];
  const cur = PL_EJEC_TIPO[k] || '';
  const poner = v => { if (v) PL_EJEC_TIPO[k] = v; else delete PL_EJEC_TIPO[k]; try { localStorage.setItem(PL_EJEC_CLAVE, JSON.stringify(PL_EJEC_TIPO)); } catch (e) { globalThis.calla?.(e) } };
  const def = (PL_EJEC_MODOS.find(x => x[0] === AUD.plEjec) || PL_EJEC_MODOS[0])[1];
  const sub = () => [[T('Como en Ajustes de audio') + ' (' + T(def).toLowerCase() + ')', () => poner(''), cur ? null : '✓', null, 1], '-']
    .concat(PL_EJEC_MODOS.map(([v, n]) => [n, () => poner(v), cur === v ? '✓' : null]));
  return [['Ejecutar como', null, null, sub]];
}
/* Abrir o cerrar su ventana. */
function plVentana(dev, abrir) {
  const h = manejadorDe(dev);
  if (!h || !h.ventana) { toast(T('El plugin no está cargado en el motor nativo')); return; }
  h.ventana(abrir);
}
/* El panel: qué plugin es, ABRIR (su ventana) y cómo está. */
function plPanel(dev) {
  const caja = el('div', '');
  const p = dev.params || {}, v = PL_VIVO.get(dev.id) || {};
  const nat = typeof ctx !== 'undefined' && !!(ctx && ctx.__nativo);
  const quien = elx('div', 'note2', `<b>${escHtml(p.pn || 'Plugin')}</b>${p.pv ? ' · ' + escHtml(p.pv) : ''}${p.f ? ' · ' + escHtml(p.f) : ''}`);
  caja.appendChild(quien);
  const bar = el('div', 'swbar');
  const roto = v.estado === 'error' || v.estado === 'caido';
  const b = el('button', 'sw' + (v.ventana ? ' on' : ''), v.ventana ? 'CERRAR' : 'ABRIR');
  b.title = T('Abre la ventana del plugin; ciérrala aquí o con su botón');
  b.disabled = !nat || roto;
  b.onclick = () => plVentana(dev, !v.ventana);
  bar.appendChild(b);
  if (roto && nat) {
    const r = el('button', 'sw', 'VOLVER A CARGAR');
    r.title = T('Lo abre otra vez, con lo último que se guardó de él');
    r.onclick = () => { PL_VIVO.delete(dev.id); E.rebuild(); renderAll(); };
    bar.appendChild(r);
  }
  /* (fase 2) AISLAR ya no va aquí: menú contextual ▸ Ejecutar como (plEjecItems) */
  caja.appendChild(bar);
  /* LAS RANURAS: APRENDER y, debajo, las puestas (con ✕ para quitarlas). */
  const R = plRanuras(dev), llenas = R.every(Boolean);
  const bar2 = el('div', 'swbar');
  const ap = el('button', 'sw' + (v.aprende ? ' on' : ''), v.aprende ? 'APRENDIENDO…' : 'APRENDER');
  ap.title = llenas ? T('Las dieciséis ranuras están llenas: quita una') : T('Mueve después un mando en la ventana del plugin: pasa a la primera ranura libre, como un mando de DAWning');
  ap.disabled = !nat || roto || v.estado !== 'listo' || (llenas && !v.aprende);
  ap.onclick = () => plAprender(dev, !v.aprende);
  bar2.appendChild(ap);
  R.forEach((x, i) => {
    if (!x) return;
    const q = el('button', 'sw', escHtml((i + 1) + ' · ' + (x.n || '#' + x.i)) + ' ✕');
    q.title = T('Quitar la ranura {n}').replace('{n}', i + 1);
    q.onclick = () => plQuitarRanura(dev, i);
    bar2.appendChild(q);
  });
  caja.appendChild(bar2);
  let est;
  const ins = dev.type === 'plugininst';
  if (!plHay()) est = T(ins ? 'Necesita DAWning para Mac: aquí no suena.' : 'Necesita DAWning para Mac: aquí deja pasar el sonido.');
  else if (!nat) est = T(ins ? 'Necesita el motor nativo (Audio ▸ Ajustes de audio… ▸ Motor de audio): con Chrome no suena.' : 'Necesita el motor nativo (Audio ▸ Ajustes de audio… ▸ Motor de audio): con Chrome deja pasar el sonido.');
  else if (v.estado === 'error') est = T('No se ha podido cargar') + ': ' + (v.error || '');
  else if (v.estado === 'caido') est = T('Se ha cerrado. VOLVER A CARGAR lo abre otra vez con lo último que se guardó de él.')
    + (+p.ais > 0.5 || plEjecFijo(dev) ? '' : ' ' + T('Si vuelve a pasar, en su menú contextual, Ejecutar como ▸ En un proceso propio lo carga aparte.'));
  else if (v.estado === 'listo') est = T('Latencia') + ': ' + (+p.latm || 0) + ' ' + T('muestras')
    + (+p.ais > 0.5 || plEjecFijo(dev) ? ' · ' + T('en un proceso propio') : '')
    + (ins && +p.mpe > 0.5 ? ' · MPE ' + T(v.ne ? 'por expresiones de nota' : 'por canales (2–16)') : '');
  else est = T('Cargando…');
  const nt = elx('div', 'note2', ''); nt.textContent = est; caja.appendChild(nt);
  /* Un Console 1: si está unido al mezclador, y si no, por qué */
  const n1 = c1pNota(dev); if (n1) { const x = elx('div', 'note2', ''); x.textContent = n1; caja.appendChild(x); }
  const na = araPanel(dev, v, nat); if (na) caja.appendChild(na);    // (ARA 2) el interruptor y cómo va
  return caja;
}
/* Exportar con Chrome un proyecto con plugins: sin ellos (dejan pasar). Un aviso. */
let PL_AVISO = 0;
function plAvisarChrome() {
  if (Date.now() - PL_AVISO < 10000) return;
  PL_AVISO = Date.now();
  toast(T('Los plugins sólo suenan con el motor nativo: aquí dejan pasar el sonido'), 7000);
}

})(); // ── fin de los nombres propios
