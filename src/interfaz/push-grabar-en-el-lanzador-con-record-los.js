/* ============================================================================
   PUSH · grabar en el Lanzador con Record, los secuenciadores melódicos, y
   puentear y reordenar dispositivos (7-nov-2026)
   Lord Labsubs: «También quiero poder grabar clips MIDI desde la vista
   Lanzador con Push. Implementa los secuenciadores por pasos melódicos de
   Push. Me gustaría poder poner en bypass los dispositivos de la cadena
   pulsando Mute + botón del dispositivo desde Push y poder reordenar los
   dispositivos pulsando el botón de sección del dispositivo y moviendo el
   encoder de Push 3».

   · RECORD EN EL LANZADOR (el «Session Record» de Live). Con los pads en
     Session, la sesión en la pantalla o el Lanzador delante en DAWning
     (`lzDelante`), Record graba un clip nuevo en el Lanzador en cada pista
     armada —si no hay ninguna, arma la elegida—: en el primer hueco libre
     desde la escena elegida (la de la sesión en la pantalla, la del hueco
     elegido o la de arriba de la rejilla), con una escena nueva si no queda.
     Es `lzGrabarHueco` (MIDI y audio, como el pad de un hueco). Record otra
     vez acaba las tomas y los clips siguen en bucle. Shift + Record es lo de
     antes: grabar al arreglo lo que se lanza. Con la grabación al arreglo en
     marcha, Record la para.
   · LOS SECUENCIADORES MELÓDICOS. En una pista MIDI que se toca en escala,
     Layout pasa, como en Live, de las 64 notas al SECUENCIADOR MELÓDICO y al
     SECUENCIADOR MELÓDICO + 32 NOTAS (`PUSH.melo`: null, 'mel', 'm32'); EN
     TONO y CROMÁTICO quedan en Scales.
       - 'mel': ocho columnas de pasos y ocho filas de alturas —grados de la
         escala desde la tónica de la octava, o semitonos en cromático, con
         las de fuera de la escala apagadas—. Un pad pone o quita esa nota en
         ese paso.
       - 'm32': arriba, 32 pasos (cuatro filas); abajo, 32 notas en filas de
         ocho, que tocan y se ELIGEN (varias a la vez manteniéndolas; con
         Select, sin sonar). Un paso pone las elegidas; si ya estaban todas,
         las quita al soltarlo. Con un paso mantenido, abajo se ven sus notas
         y tocarlas las pone o las quita.
     Lo de la batería vale igual: la figura en los botones de escena, otro
     paso mantenido alarga la nota, y los encoders 1–3 desplazan, alargan y
     cambian la velocidad de lo mantenido. Octava ±, una octava; con Shift,
     un grado. Página ◀ ▶ pasa de vista en vista (en la batería, de página en
     página, que antes no hacía). El clip, como en la batería: el elegido o
     uno nuevo en el Lanzador.
   · DISPOSITIVOS, en Device: Mute + el botón de arriba de un dispositivo lo
     puentea o lo enciende (el conmutador de su cabecera; el instrumento no
     se puentea). Mantener el botón de un dispositivo y girar cualquier
     encoder lo mueve en su cadena —efectos con efectos, MIDI con MIDI—, un
     sitio cada seis muescas, en un paso de deshacer por gesto.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushEnSesion, pushEscenaElegida, pushSesGrabar, pushMel, pushMelNotasPaso, pushMelRango, pushMelLayout, pushMelPad, pushMelAlternar, pushMelEstado, pushDevBypass, pushDevMover, pushDevElegir, pushDevVer, pushDevSeguir, pushDevBorrar });
Object.defineProperties(globalThis, { pushMelVista: { get: () => pushMelVista, enumerable: true, configurable: true }, pushMelPc: { get: () => pushMelPc, enumerable: true, configurable: true } });
Object.assign(PUSH, { devVisto: null, melo: null, melDesp: 0, mpag: 0, melSel: new Set(), melMant: new Map(), devMant: null });

/* ---------- Record en el Lanzador ---------- */
function pushEnSesion() { return PUSH.pads === 'lanz' || PUSH.paso === 'sesion' || (typeof lzDelante === 'function' && lzDelante()); }
/* La escena desde la que se busca hueco. */
function pushEscenaElegida() {
  if (PUSH.paso === 'sesion' && PUSH.sesSel != null) return PUSH.sesSel;
  if (V.lzSel && V.lzSel.s != null) return V.lzSel.s;
  return PUSH.s0;
}
function pushSesGrabar() {
  if (LZREC.size) {                              // otra vez: se acaban las tomas y suenan
    [...LZREC.values()].forEach(r => { const ti = P.tracks.indexOf(r.t); if (ti >= 0) lzGrabarHueco(ti, r.s); });
    pushAvisar(T('Toma acabada'));
    return;
  }
  if (!V.rec && pushSobregrabar()) return;
  if (V.rec) { toggleRec(true); setTimeout(() => pushAvisar(T(V.rec ? 'Grabando' : 'Sin grabar')), 60); return; }
  let ts = P.tracks.filter(lzGrabable);
  if (!ts.length) {
    const ch = curChannel(), t = ch && ch.kind === 'trk' ? ch.t : null;
    if (!t || !(t.type === 'midi' || (t.type === 'audio' && !t.daux))) { pushAvisar(T('Arma una pista para grabar')); return; }
    mapPonerBoton({ canal: mapRef(t), que: 'arm' }, 1);
    if (!lzGrabable(t)) { pushAvisar(T('Arma una pista para grabar')); return; }
    ts = [t];
  }
  const s0 = Math.max(0, pushEscenaElegida() || 0);
  ts.forEach(t => {
    let sl = lzAsegurar(t), s = sl.findIndex((x, k) => k >= s0 && !x);
    if (s < 0) { lzEscenaAlFinal(); sl = lzAsegurar(t); s = sl.length - 1; }
    lzGrabarHueco(P.tracks.indexOf(t), s, pushFijaOpc());
  });
  pushAvisar(T('Grabando en el Lanzador'));
}

/* ---------- los secuenciadores melódicos ---------- */
function pushMel(t) {
  return PUSH.pads === 'tocar' && PUSH.melo && t && t.type === 'midi' && pushModoTocar(t) === 'esc' ? PUSH.melo : null;
}
const pushMelPasos = () => PUSH.melo === 'm32' ? 4 * pushSpr() : pushSpr();   // pasos a la vista
const pushMelVista = () => pushMelPasos() * pushFig();
const pushMelPasoS = i => PUSH.mpag * pushMelVista() + i * pushFig();
/* La altura del grado g: desde la tónica de la octava, por la escala (o por
   semitonos en cromático), más lo que mueve Shift + Octava. */
function pushMelAltura(g) {
  const esc = SCALES[P.key.scale] || SCALES['Cromática'], L = esc.length;
  const base = 36 + (+P.key.root || 0) + 12 * PUSH.oct;
  g += PUSH.melDesp;
  const n = PUSH.enTono ? base + 12 * Math.floor(g / L) + esc[((g % L) + L) % L] : base + g;
  return n >= 0 && n <= 127 ? n : null;
}
const pushMelPc = n => ((n - (+P.key.root || 0)) % 12 + 12) % 12;
const pushMelEnEscala = n => (SCALES[P.key.scale] || []).includes(pushMelPc(n));
/* Todas las notas que empiezan en un paso, de cualquier altura. */
function pushMelNotasPaso(c, s) {
  const f = pushFig();
  return c ? (c.notes || []).filter(n => n.s >= s - f / 2 - 1e-6 && n.s < s + f / 2 - 1e-6) : [];
}
const pushNom = q => NOTE_NAMES[q % 12] + (Math.floor(q / 12) - 1);
function pushMelRango() {
  const n = PUSH.melo === 'm32' ? 32 : 8, a = pushMelAltura(0), b = pushMelAltura(n - 1);
  return a == null || b == null ? '' : pushNom(a) + '–' + pushNom(b);
}
function pushMelLayout() {
  PUSH.melo = PUSH.melo == null ? 'mel' : PUSH.melo === 'mel' ? 'm32' : null;
  PUSH.pasosMant.clear(); PUSH.melMant.clear();
  pushSoltarNotas();
  pushAvisar(PUSH.melo === 'mel' ? T('Secuenciador melódico') : PUSH.melo === 'm32' ? T('Secuenciador melódico + 32 notas') : T('64 notas'));
}
function pushMelPad(nota, vel, ch) {
  const t = pushPistaTocar(), modo = pushMel(t); if (!modo) return false;
  const { x, y } = pushXY(nota), spr = pushSpr();
  /* Con Layout mantenido (o fijado), la fila de arriba son las páginas: los pads de longitud del bucle. */
  if (pushCapa() && y === 7) { pushPagGen(t, Math.floor(PUSH.mpag / 8) * 8 + x, vel > 0, 'mel'); return true; }
  if (modo === 'mel' || y >= 4) {
    if (x >= spr) return true;
    if (!vel) { pushMelSoltar(t, nota); return true; }
    const i = modo === 'mel' ? x : (7 - y) * spr + x;
    const ps = modo === 'mel' ? [pushMelAltura(y)].filter(p => p != null) : [...PUSH.melSel];
    pushMelPaso(t, i, ps, nota, modo);
    return true;
  }
  /* m32: las 32 notas de abajo. */
  const clave = ch + '|' + nota;
  if (!vel) {
    PUSH.melMant.delete(nota);
    const n = PUSH.vivas.get(clave);
    if (n != null) { PUSH.vivas.delete(clave); PUSH.pulsados.delete(nota); midiAPista('push', [0x80 | ch, n, 0]); }
    return true;
  }
  const p = pushMelAltura(y * 8 + x); if (p == null) return true;
  const es = [...PUSH.pasosMant.values()].filter(e => !e.tramo);
  if (es.length) { pushMelAlternar(t, es, p); return true; }     // con un paso mantenido: esa nota en él
  if (PUSH.mant.select) { PUSH.uso.select = true; if (PUSH.melSel.has(p)) PUSH.melSel.delete(p); else PUSH.melSel.add(p); return true; }
  if (!PUSH.melMant.size) PUSH.melSel.clear();
  PUSH.melSel.add(p); PUSH.melMant.set(nota, p);
  PUSH.vivas.set(clave, p); PUSH.pulsados.set(nota, p);
  midiAPista('push', [0x90 | ch, p, PUSH.acento ? 127 : vel]);
  return true;
}
function pushMelPaso(t, i, ps, nota, modo) {
  const f = pushFig(), s = pushMelPasoS(i);
  let o = pushClipDe(t, false);
  if (s >= pushFinClip(o && o.c) - 1e-6) return;            // fuera del clip
  if (PUSH.mant.mute) { pushPasoMudo(t, !o ? [] : modo === 'mel' ? pushNotasPaso(o.c, ps[0], s) : pushMelNotasPaso(o.c, s)); return; }
  if (PUSH.mant.duplicate) { pushPasoCopiar(t, s, o ? pushMelNotasPaso(o.c, s) : []); return; }
  /* Con otro paso mantenido, este dice hasta dónde llegan sus notas. */
  const prim = [...PUSH.pasosMant.values()].find(e => !e.tramo);
  if (prim) {
    if (o && i > prim.i && prim.notas.length) {
      H.push();
      prim.notas.forEach(n => { n.l = Math.max(PR_MIN_LEN, s + f - n.s); });
      resolverSolapes(o.c, prim.notas);
      prim.usado = true; pushClipTocado(o, true);
      const k = Math.round((s + f - prim.s) / f);
      pushAvisar(T('Longitud') + ' ' + k + ' ' + T(k === 1 ? 'paso' : 'pasos'));
    }
    PUSH.pasosMant.set(nota, { i, s, notas: [], tramo: true });
    return;
  }
  const todas = o ? pushMelNotasPaso(o.c, s) : [];
  if (!ps.length) { PUSH.pasosMant.set(nota, { i, s, notas: todas, usado: false }); return; }   // sin notas elegidas: sólo mirarlo
  const ya = todas.filter(n => ps.includes(n.p));
  if (ya.length >= ps.length) {                               // ya estaban: se quitan al soltar
    PUSH.pasosMant.set(nota, { i, s, notas: modo === 'm32' ? todas : ya, quitar: ya, borrar: true, usado: false });
    return;
  }
  H.push();
  if (!o) o = pushClipDe(t, true);
  if (!o) return;
  if (!o.c.notes) o.c.notes = [];
  const nuevas = ps.filter(p => !ya.some(n => n.p === p)).map(p => ({ p, s, l: f, v: PUSH.acento ? 127 : 100 }));
  o.c.notes.push(...nuevas);
  resolverSolapes(o.c, nuevas);
  PUSH.pasosMant.set(nota, { i, s, notas: modo === 'm32' ? pushMelNotasPaso(o.c, s) : nuevas, usado: false });
  pushClipTocado(o, true);
}
function pushMelSoltar(t, nota) {
  const e = PUSH.pasosMant.get(nota); if (!e) return;
  PUSH.pasosMant.delete(nota);
  if (!e.borrar || e.usado) return;
  const o = pushClipDe(t, false); if (!o) return;
  const fuera = e.quitar || e.notas;
  H.push();
  o.c.notes = (o.c.notes || []).filter(n => !fuera.includes(n));
  pushClipTocado(o, true);
}
/* Con pasos mantenidos, una nota de abajo se pone o se quita en ellos. */
function pushMelAlternar(t, es, p) {
  H.push();
  const o = pushClipDe(t, true); if (!o) return;
  const f = pushFig();
  if (!o.c.notes) o.c.notes = [];
  es.forEach(e => {
    e.usado = true;
    const ya = pushMelNotasPaso(o.c, e.s).filter(n => n.p === p);
    if (ya.length) o.c.notes = o.c.notes.filter(n => !ya.includes(n));
    else { const n = { p, s: e.s, l: f, v: PUSH.acento ? 127 : 100 }; o.c.notes.push(n); resolverSolapes(o.c, [n]); }
    e.notas = pushMelNotasPaso(o.c, e.s);
  });
  pushClipTocado(o, true);
}
function pushMelEstado(t) {
  const out = [], o = pushClipDe(t, false), c = o && o.c;
  const f = pushFig(), spr = pushSpr(), fin = pushFinClip(c), pos = pushPosClip(o), cab = V.rec ? PUSH_COL.rojo : PUSH_COL.verde;
  const VL = pushMelVista(), capa = pushCapa(), banco = Math.floor(PUSH.mpag / 8) * 8;
  pushSeguirVista(pos, PUSH.mpag * VL, VL, VL, k => { PUSH.mpag = clamp(k, 0, 63); });   // la página que suena
  const mant = new Set([...PUSH.pasosMant.values()].map(e => e.i));
  const hex = (c && c.color) || t.color, lleno = pushColorDe(hex, false), tenue = pushColorDe(hex, true);
  const raizC = pushColorDe(t.color, false), elegC = pushColorDe(t.color, true);
  const pul = new Set(PUSH.pulsados.values());
  const enMant = new Set(); PUSH.pasosMant.forEach(e => e.notas.forEach(n => enMant.add(n.p)));
  const suena = s => pos >= s - 1e-6 && pos < s + f - 1e-6;
  const colNotas = ns => pushLuzNotas(ns, lleno, tenue);
  for (let nota = 36; nota <= 99; nota++) {
    const { x, y } = pushXY(nota);
    let v = 0;
    if (capa && y === 7) { out.push([nota, { c: pushLuzPag(banco + x, VL, fin, pos, banco + x === Math.floor(PUSH.mpag)) }]); continue; }
    if (PUSH.melo === 'mel') {
      const p = pushMelAltura(y), s = pushMelPasoS(x);
      if (x < spr && p != null && s < fin - 1e-6) {
        const ns = c ? pushNotasPaso(c, p, s) : [], dentro = pushMelEnEscala(p);
        v = ns.length ? (mant.has(x) ? PUSH_COL.blanco : colNotas(ns))
          : suena(s) ? cab : !PUSH.enTono && !dentro ? 0 : pushMelPc(p) === 0 ? PUSH_COL.blancoT : PUSH_COL.gris;
      }
    } else if (y >= 4) {
      const i = (7 - y) * spr + x, s = pushMelPasoS(i);
      if (x < spr && s < fin - 1e-6) {
        const ns = c ? pushMelNotasPaso(c, s) : [];
        v = mant.has(i) ? PUSH_COL.blanco : suena(s) ? cab : ns.length ? colNotas(ns) : PUSH_COL.blancoT;
      }
    } else {
      const p = pushMelAltura(y * 8 + x);
      if (p != null) {
        const elegida = enMant.size ? enMant.has(p) : PUSH.melSel.has(p);
        v = pul.has(p) ? PUSH_COL.verde : elegida ? elegC : pushMelPc(p) === 0 ? raizC : pushMelEnEscala(p) ? PUSH_COL.blancoT : 0;
      }
    }
    out.push([nota, { c: v }]);
  }
  return out;
}

/* ---------- los dispositivos: puentear y mover ---------- */
function pushDevBypass(bd) {
  const c = pushCanalDev(); if (!c || !bd) return;
  const dv = bd.dev;
  if (c.inst === dv) { pushAvisar(T('El instrumento no se puentea')); return; }
  H.push();
  const nx = dv.on === false, esMfx = devsDe(c, 'midi').includes(dv);
  dv.on = nx;
  if (!esMfx && !E.setDeviceOn(dv, nx)) E.rebuild();
  renderAll();
  pushAvisar(bd.meta.n + ' · ' + T(nx ? 'activo' : 'puenteado'));
}
function pushDevMover(i, n) {
  const k = PUSH.devMant, c = pushCanalDev(); if (!k || !c) return;
  const d = pushMuescas(i, n, 6); if (!d) return;
  const dv = k.dev, w = devDonde(c, dv), li = w ? w.lista : null;
  if (!li) { pushAvisar(T('El instrumento no se mueve')); return; }
  const a = li.indexOf(dv), b = clamp(a + d, 0, li.length - 1);
  if (a === b) return;
  pushPasoDeshacer(i);
  li.splice(a, 1); li.splice(b, 0, dv);
  if (li === w.canal.chain) E.rehacerCadenas();
  k.movido = true;
  PUSH.dev.id = dv.id;
  /* Que siga a la vista en la fila de arriba. */
  const lista = mcuDispositivos(c), j = lista.findIndex(x => x.dev === dv);
  if (j >= 0 && (j < PUSH.dev.lista0 || j >= PUSH.dev.lista0 + PUSH_N)) PUSH.dev.lista0 = j - (j % PUSH_N);
  renderAll();
  pushAvisar((MIDIFX[dv.type] || DEVICES[dv.type] || {}).n + ' · ' + (b + 1) + '/' + li.length);
}

/* ---------- los dispositivos: quitar con Delete y elegir en DAWning (8-nov-2026) ----------
   Lord Labsubs: «me gustaría poder eliminar dispositivo pulsando el botón
   Delete y seleccionar el dispositivo desde su botón de selección».
   · DELETE + el botón de arriba de un dispositivo, en Device, lo quita de su
     cadena, como ⌫ con un dispositivo elegido (`devElegidoBorrar`): un paso de
     deshacer, sus carriles de automatización con él (`autoPodar`) y el
     instrumento también —como en Live—. El Push se queda en el que viene
     detrás (o en el de delante, si era el último).
   · El botón de un dispositivo, además de dárselo a los encoders, lo ELIGE en
     DAWning (`DEV_ELEGIDO`) y, como en Live, lo ENSEÑA: abre la pestaña de la
     Cadena del panel de detalle —y lo despliega si estaba plegado— con su
     panel enmarcado y a la vista («lo quiero como en Live lo de abrir el
     panel de cadena», 8-nov-2026). ⌫ en el teclado lo quitaría. Y al revés: pulsar un panel en la
     Cadena lo pone en los encoders del Push (`pushDevSeguir`, en cada
     fotograma). Con LOCK en otro canal, el Push no elige nada en DAWning. */
function pushDevElegir(bd) {
  PUSH.dev.id = bd.dev.id; PUSH.dev.pag = 0;
  if (PUSH.dev.lock) PUSH.dev.lock = mapRef(pushCanalDev());
  pushDevVer(bd.dev.id);
  pushAvisar(bd.meta.n);
}
/* Enseñar en DAWning, como Live: la Cadena abierta —el panel de detalle
   desplegado— y en ella el dispositivo `id` elegido, enmarcado y a la vista.
   Lo hacen el botón de un dispositivo y entrar en Device (sin dispositivos,
   sólo la Cadena). Con Lock en otro canal, nada: lo que mira DAWning no es lo
   que mueve el Push. */
function pushDevVer(id) {
  const ch = curChannel();
  if (!ch || ch.t !== pushCanalDev()) return;
  if (id) { DEV_ELEGIDO = id; PUSH.devVisto = id; }
  if (V.detallePlegado) plegarDetalle(false);
  if (V.pane !== 'ch') showDetail('ch');          // renderChain ya lo enmarca
  else if (id) devElegir(id);
  const p = id && $('#chBody [data-dev="' + id + '"]');
  if (p) try { p.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { globalThis.calla?.(e) }
}
function pushDevSeguir() {
  const id = typeof DEV_ELEGIDO === 'string' ? DEV_ELEGIDO : null;
  if (id === PUSH.devVisto) return;
  PUSH.devVisto = id;
  if (!id) return;
  const ch = curChannel(); if (!ch || ch.t !== pushCanalDev()) return;
  const lista = mcuDispositivos(ch.t), j = lista.findIndex(x => x.dev.id === id);
  if (j < 0) return;
  PUSH.dev.id = id; PUSH.dev.pag = 0;
  if (j < PUSH.dev.lista0 || j >= PUSH.dev.lista0 + PUSH_N) PUSH.dev.lista0 = j - (j % PUSH_N);
}
function pushDevBorrar(bd) {
  const c = pushCanalDev(); if (!c || !bd) return;
  const dv = bd.dev;
  const w = devDonde(c, dv), li = w ? w.lista : null;
  if (!w) return;
  const j = mcuDispositivos(c).findIndex(x => x.dev === dv);
  H.push();
  if (li) li.splice(li.indexOf(dv), 1); else w.canal.inst = null;
  autoPodar(c);                                   // sus carriles se van con él
  if (!li || li === w.canal.chain) E.rehacerCadenas();   // un MIDI no está en el grafo
  if (DEV_ELEGIDO === dv.id) devElegir(null);
  const resto = mcuDispositivos(c), n = resto.length;
  if (PUSH.dev.id === dv.id) { const sig = resto[Math.min(Math.max(j, 0), n - 1)]; PUSH.dev.id = sig ? sig.dev.id : null; PUSH.dev.pag = 0; }
  PUSH.dev.lista0 = clamp(PUSH.dev.lista0, 0, n ? (n - 1) - ((n - 1) % PUSH_N) : 0);
  renderAll();
  pushAvisar(T('Dispositivo eliminado: {x}').replace('{x}', bd.meta.n));
}

})(); // ── fin de los nombres propios
