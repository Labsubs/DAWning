/* ============================================================================
   PUSH · lo que faltaba de Live en los secuenciadores, Delete + encoder y
   Repeat (6-dic-2026)
   Lord Labsubs: «Implementa todo esto: Secuenciadores melódicos: pads de
   longitud del bucle, Mute para silenciar pasos, Duplicate para copiar
   páginas, parámetros por paso. Secuenciador de batería: que siga la página
   que suena, y el Layout de 16 velocidades. […] Delete + encoder para volver
   un mando a su valor de fábrica. Repeat: swing, y sus notas con MPE».
   Lo de Live, mirado en el manual del Push 3.

   · LAYOUT MANTENIDO (en un secuenciador): la otra capa mientras se mantiene
     —en el melódico, los PADS DE LONGITUD DEL BUCLE en la fila de arriba; en
     el de la batería, las 16 velocidades o las páginas, la que no esté—.
     Shift + Layout la deja fija; Layout otra vez la quita. Layout pulsado y
     soltado sin usar la capa sigue pasando de disposición, como antes.
   · LAS 16 VELOCIDADES: el cuarto Layout de una batería (16 pads → 64 pads →
     secuenciador → secuenciador con 16 velocidades). Abajo a la derecha, en
     vez de las páginas, 16 velocidades del pad elegido, de 8 a 127, de abajo
     a la izquierda a arriba a la derecha: tocan, eligen la velocidad de los
     pasos nuevos y, con pasos mantenidos, se la ponen.
   · MUTE + PASO silencia las notas del paso (o las vuelve a encender), sin
     borrarlas: `n.mu`, que `notaSuena` salta y el editor MIDI pinta apagada.
     DUPLICATE + PASO y luego otro paso copia sus notas; DUPLICATE + PÁGINA y
     luego otra copia la página encima de lo que haya; DELETE + PÁGINA la
     vacía.
   · PARÁMETROS POR PASO: con pasos mantenidos, en Mix y en Clip, los
     encoders 1–6 son los de la nota —Desplazar, Longitud, Velocidad (los de
     antes), Probabilidad, Golpes y Condición, los del menú del editor MIDI—.
     En Device, como en Live, cada encoder escribe la automatización de su
     mando sólo en el tramo de esos pasos (en un clip del arreglo: los del
     Lanzador no llevan automatización).
   · LA PÁGINA QUE SUENA: con el cabezal a la vista, cuando sale de ella la
     vista lo sigue (en los dos secuenciadores). Mirando otra página, se queda.
   · DELETE + ENCODER: mantener Delete y tocar un encoder pone su mando en el
     valor de fábrica (en Mix, Device y el del máster), un paso de deshacer.
   · REPEAT: el SWING es el del groove del proyecto (el encoder de swing),
     a las figuras que no son de tresillo, como en Live. Y en el Push 3 sus
     notas van por el canal del pad: llevan su inflexión, su presión y su
     deslizamiento (antes salían sin expresión).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushCapa, pushLayoutBoton, pushPagGen, pushLuzPag, pushSeguirVista, pushPasoMudo, pushPasoCopiar, pushLuzNotas, pushPasoGirarMas, pushPasoAuto, pushVelPad, pushValorFabrica, pushRepSwing, pushRepSoltar, pushPasoAutoModelo, pushPasoModeloMas });
Object.defineProperties(globalThis, { pushVel16: { get: () => pushVel16, enumerable: true, configurable: true }, pushVelNueva: { get: () => pushVelNueva, enumerable: true, configurable: true }, PUSH_CONDS: { get: () => PUSH_CONDS, enumerable: true, configurable: true } });
Object.assign(PUSH, { layMant: null, layFija: false, vel16: false, velSel: 100, velVivas: new Map(),
  dupPaso: null, dupPag: null, segVis: false, repOffs: [], autoAviso: 0 });
/* Las 16 velocidades: de 8 a 127. */
const pushVel16 = k => Math.round((k + 1) * 127 / 16);
const pushVelNueva = () => PUSH.acento ? 127 : PUSH.vel16 ? PUSH.velSel : 100;

/* ---------- Layout mantenido ---------- */
/* ¿Se ve la otra capa? En el melódico, las páginas arriba; en la batería, la que no es la suya. */
function pushCapa() { return !!(PUSH.layMant || PUSH.layFija); }
function pushLayoutBoton(on) {
  const t = pushPistaTocar(), sec = pushSec(t) || !!pushMel(t);
  if (on) {
    if (sec && PUSH.mayus) { PUSH.layFija = !PUSH.layFija; PUSH.layMant = null; pushAvisar(T(PUSH.layFija ? 'Capa fija' : 'Capa suelta')); return; }
    if (sec && PUSH.layFija) { PUSH.layFija = false; PUSH.layMant = null; pushAvisar(T('Capa suelta')); return; }
    if (!sec) { pushLayoutCiclo(); return; }
    PUSH.layMant = { t: performance.now(), usado: false };
    return;
  }
  const m = PUSH.layMant; PUSH.layMant = null;
  if (m && !m.usado && performance.now() - m.t < 450) pushLayoutCiclo();
}
function pushLayoutCiclo() {
  const t = pushPistaTocar();
  PUSH.layFija = false;
  /* En batería, cuatro: 16 pads → 64 pads → el secuenciador → el secuenciador con 16 velocidades. */
  if (pushModoTocar(t) === 'bat') {
    if (PUSH.pasos && PUSH.vel16) { PUSH.pasos = false; PUSH.vel16 = false; }
    else if (PUSH.pasos) PUSH.vel16 = true;
    else if (PUSH.l64) { PUSH.l64 = false; PUSH.pasos = true; PUSH.vel16 = false; }
    else PUSH.l64 = true;
    pushSoltarNotas();
    pushAvisar(PUSH.pasos ? T(PUSH.vel16 ? '16 velocidades' : 'Secuenciador') : PUSH.l64 ? '64 pads' : '16 pads');
  }
  /* En escala, como en Live: 64 notas → secuenciador melódico → + 32 notas
     (EN TONO y CROMÁTICO, en Scales). Una pista que no es MIDI no secuencia. */
  else if (t && t.type === 'midi') pushMelLayout();
  else { PUSH.enTono = !PUSH.enTono; pushSoltarNotas(); pushAvisar(T(PUSH.enTono ? 'EN TONO' : 'CROMÁTICO')); }
}
const pushCapaUsada = () => { if (PUSH.layMant) PUSH.layMant.usado = true; };

/* ---------- las páginas, en los dos ---------- */
/* La longitud de una página: en la batería, dos filas; en el melódico, la vista. */
const pushPagL = modo => modo === 'mel' ? pushMelVista() : pushPagLen();
function pushPagGen(t, k, on, modo) {
  const L = pushPagL(modo);
  if (on) pushCapaUsada();
  if (on && PUSH.mant.delete) { PUSH.uso.delete = true; pushPagBorrar(t, k, L); return; }
  if (on && PUSH.mant.duplicate) {
    PUSH.uso.duplicate = true;
    if (PUSH.dupPag == null) { PUSH.dupPag = k; pushAvisar(T('Copiar la página') + ' ' + (k + 1)); }
    else { pushPagCopiar(t, PUSH.dupPag, k, L); PUSH.dupPag = null; }
    return;
  }
  if (!on) { if (PUSH.pagMant === k) PUSH.pagMant = null; return; }
  const ahora = performance.now();
  if (PUSH.pagMant != null && PUSH.pagMant !== k) {
    pushPonerBucle(t, Math.min(k, PUSH.pagMant), Math.max(k, PUSH.pagMant), L); PUSH.pagUlt = null; return;
  }
  PUSH.pagMant = k;
  if (PUSH.pagUlt && PUSH.pagUlt.k === k && ahora - PUSH.pagUlt.t < 350) { pushPonerBucle(t, k, k, L); PUSH.pagUlt = null; return; }
  PUSH.pagUlt = { k, t: ahora };
  if (modo === 'mel') PUSH.mpag = k; else PUSH.pag0 = k;
  PUSH.pasosMant.clear();
}
const pushEnTramo = (n, a, b) => n.s >= a - 1e-6 && n.s < b - 1e-6;
function pushPagBorrar(t, k, L) {
  const o = pushClipDe(t, false), a = k * L, b = a + L;
  if (!o || !(o.c.notes || []).some(n => pushEnTramo(n, a, b))) { pushAvisar(T('Página vacía')); return; }
  H.push();
  o.c.notes = o.c.notes.filter(n => !pushEnTramo(n, a, b));
  pushClipTocado(o, true);
  pushAvisar(T('Página vaciada') + ' · ' + (k + 1));
}
/* Encima de lo que haya, como en Live: no borra nada del destino. */
function pushPagCopiar(t, de, a, L) {
  if (de === a) { pushAvisar(T('Copiar la página') + ' ' + (a + 1)); return; }
  const o = pushClipDe(t, false); if (!o) return;
  const ns = (o.c.notes || []).filter(n => pushEnTramo(n, de * L, (de + 1) * L));
  if (!ns.length) { pushAvisar(T('Página vacía')); return; }
  H.push();
  const d = (a - de) * L, nuevas = ns.map(n => Object.assign(JSON.parse(JSON.stringify(n)), { s: n.s + d }));
  o.c.notes.push(...nuevas); resolverSolapes(o.c, nuevas);
  pushClipTocado(o, true);
  pushAvisar(T('Página copiada') + ' · ' + (de + 1) + ' → ' + (a + 1));
}
/* Las luces de una página. */
function pushLuzPag(k, L, fin, pos, vista) {
  const a = k * L, dentro = a < fin - 1e-6;
  if (PUSH.dupPag === k) return PUSH_COL.ambar;
  return dentro && pos >= a - 1e-6 && pos < a + L - 1e-6 ? (V.rec ? PUSH_COL.rojo : PUSH_COL.verde)
    : vista ? (dentro ? PUSH_COL.blanco : PUSH_COL.gris) : dentro ? PUSH_COL.blancoT : 0;
}
/* La vista sigue al cabezal si lo tenía delante. */
function pushSeguirVista(pos, a0, ancho, L, poner) {
  if (pos < 0) { PUSH.segVis = false; return; }
  const vis = pos >= a0 - 1e-6 && pos < a0 + ancho - 1e-6;
  if (!vis && PUSH.segVis && !PUSH.pasosMant.size && PUSH.pagMant == null) { poner(Math.floor(pos / L + 1e-9)); PUSH.segVis = true; return; }
  PUSH.segVis = vis;
}

/* ---------- Mute, Duplicate y los parámetros de un paso ---------- */
/* Mute + un paso: sus notas, calladas o de vuelta. Sin notas, nada. */
function pushPasoMudo(t, ns) {
  PUSH.uso.mute = true;
  const o = pushClipDe(t, false); if (!o || !ns.length) return;
  H.push();
  const callar = !ns.every(n => n.mu);
  ns.forEach(n => { if (callar) n.mu = true; else delete n.mu; });
  pushClipTocado(o, true);
  pushAvisar(T(callar ? 'Paso silenciado' : 'Paso activo'));
}
/* Duplicate + un paso: el primero es de dónde; el segundo, adónde. */
function pushPasoCopiar(t, s, ns) {
  PUSH.uso.duplicate = true;
  if (!PUSH.dupPaso) { if (ns.length) { PUSH.dupPaso = { s, notas: ns.slice() }; pushAvisar(T('Copiar el paso')); } return; }
  const de = PUSH.dupPaso; PUSH.dupPaso = null;
  if (Math.abs(de.s - s) < 1e-6) return;
  const o = pushClipDe(t, false); if (!o) return;
  H.push();
  const nuevas = de.notas.map(n => Object.assign(JSON.parse(JSON.stringify(n)), { s: n.s - de.s + s }));
  o.c.notes.push(...nuevas); resolverSolapes(o.c, nuevas);
  pushClipTocado(o, true);
  pushAvisar(T('Paso copiado'));
}
/* El color de un paso con notas: en el del clip; todas calladas, en gris claro. */
function pushLuzNotas(ns, lleno, tenue) {
  if (ns.every(n => n.mu)) return PUSH_COL.grisC;
  return Math.max(...ns.map(n => n.v || 100)) >= 64 ? lleno : tenue;
}
const PUSH_CONDS = () => notaCondLista().map(x => x[0]);
/* Los encoders 4, 5 y 6 con pasos mantenidos: probabilidad, golpes y condición. */
function pushPasoGirarMas(i, n, es) {
  if (i === 3) {
    es.forEach(e => e.notas.forEach(x => { const v = clamp((x.pr != null ? x.pr : 100) + n, 0, 100); if (v >= 100) delete x.pr; else x.pr = v; }));
    return true;
  }
  const p = pushMuescas(i, n, 6); if (!p) return false;
  if (i === 4) es.forEach(e => e.notas.forEach(x => { const r = clamp(notaRat(x) + p, 1, NOTA_RAT_MAX); if (r > 1) x.r = r; else delete x.r; }));
  else {
    const L = PUSH_CONDS();
    es.forEach(e => e.notas.forEach(x => { const k = clamp(Math.max(0, L.indexOf(x.c || '')) + p, 0, L.length - 1); if (L[k]) x.c = L[k]; else delete x.c; }));
  }
  return true;
}
/* En Device: la automatización de cada mando, sólo en el tramo de los pasos
   mantenidos, en cada vuelta del clip por el arreglo. */
function pushPasoAuto(i, n) {
  const t = pushPistaTocar(), o = pushClipDe(t, false), q = pushEnc(i);
  if (!o || !q || !q.l) return;
  if (o.slot != null) {
    if (performance.now() - PUSH.autoAviso > 1500) { PUSH.autoAviso = performance.now(); pushAvisar(T('Automatización por paso: sólo en un clip del arreglo')); }
    return;
  }
  const es = [...PUSH.pasosMant.values()].filter(e => !e.tramo); if (!es.length) return;
  const c = q.c, l = q.l, f = pushFig(), cl = o.c;
  pushPasoDeshacer(i);
  es.forEach(e => e.usado = true);
  c.auto = c.auto || {};
  const pts = c.auto[l.k] = c.auto[l.k] || [];
  const leer = b => pts.length ? autoValorLane(pts, b, l.escalon) : autoEstatico(c, l.k);
  const tramos = [];
  es.forEach(e => bucPases(cl).forEach(pz => {
    const anc = pz.b1 - pz.b0;
    if (e.s < pz.c0 - 1e-9 || e.s >= pz.c0 + anc - 1e-9) return;
    const a = cl.start + pz.b0 + (e.s - pz.c0);
    if (a < cl.start + cl.len - 1e-6) tramos.push([a, Math.min(a + f, cl.start + cl.len)]);
  }));
  /* Lo de antes y lo de después se leen antes de escribir nada. */
  const leidos = tramos.map(([a, b]) => ({ a, b, antes: leer(a - 1e-3), v: leer(a + 1e-4), despues: leer(b + 1e-4) }));
  leidos.forEach(x => {
    const n01 = clamp(1 - l.aY(x.v) + n * (PUSH.mayus ? 1 / 2000 : 1 / 200), 0, 1);
    let v = l.deY(1 - n01);
    if (l.escalon) {
      PUSH.acum[i] += n; const pasos = Math.trunc(PUSH.acum[i] / 6);
      if (!pasos) return;
      v = clamp(Math.round(x.v) + pasos, l.min, l.max);
    }
    x.nv = v;
  });
  if (l.escalon && leidos.some(x => x.nv != null)) PUSH.acum[i] = 0;
  leidos.forEach(x => {
    if (x.nv == null) return;
    autoPonerPunto(pts, x.a - 1e-3, x.antes);
    autoPonerPunto(pts, x.a, x.nv);
    autoPonerPunto(pts, x.b - 1e-3, x.nv);
    autoPonerPunto(pts, x.b, x.despues);
  });
  autoOrdenar(pts);
  aplicaAuto(c); invalidar('lanes'); renderLanes();
}

/* ---------- las 16 velocidades ---------- */
function pushVelPad(t, k, vel, nota) {
  const v = pushVel16(k);
  if (!vel) {
    const p = PUSH.velVivas.get(nota); if (p == null) return;
    PUSH.velVivas.delete(nota); PUSH.pulsados.delete(nota);
    if (PUSH.repVivas.has('v|' + nota)) { PUSH.repVivas.delete('v|' + nota); return; }
    midiAPista('push', [0x80, p, 0]);
    return;
  }
  pushCapaUsada();
  PUSH.velSel = v;
  const es = [...PUSH.pasosMant.values()].filter(e => e.notas.length);
  if (es.length) {                                   // con pasos mantenidos: su velocidad
    const o = pushClipDe(t, false); if (!o) return;
    H.push();
    es.forEach(e => { e.usado = true; e.notas.forEach(x => { x.v = v; }); });
    pushClipTocado(o, true);
    pushAvisar(T('Velocidad') + ' ' + v);
    return;
  }
  const p = pushPadSel(t); if (p == null) return;
  PUSH.velVivas.set(nota, p); PUSH.pulsados.set(nota, p);
  if (PUSH.rep) { pushRepEmpezar('v|' + nota, nota, p, v, 0); return; }
  midiAPista('push', [0x90, p, v]);
}

/* ---------- Delete + encoder ---------- */
function pushValorFabrica(i) {
  if (PUSH.paso || (i < PUSH_N && (PUSH.enc === 'clip' || pushPasosHay()))) return false;
  const o = pushEnc(i);
  PUSH.uso.delete = true;
  if (!o || !o.l || o.l.def == null) return true;
  pushCerrarGesto();
  mcuPoner(o, 1 - o.l.aY(o.l.def));
  pushCerrarGesto();
  pushAvisar(T(o.l.n || '') + ' · ' + mcuTextoValor(o));
  return true;
}

/* ---------- Repeat: swing y MPE ---------- */
/* El swing del groove del proyecto, en fracción de figura (0 a 0,5), sólo a las figuras sin tresillo. */
function pushRepSwing() {
  const g = P.groove;
  if (!g || g.m === 'off' || !GROOVES[g.m] || pushFigTres(PUSH.repFig)) return 0;
  return clamp((+g.amt || 50) - 50, 0, 25) / 50;
}
/* Los Note-Off van cuando les toca (con 50 ms de margen): así la nota sigue
   viva para la expresión de su canal mientras suena. */
function pushRepSoltar(todo) {
  const ahora = ctx.currentTime;
  PUSH.repOffs = PUSH.repOffs.filter(x => {
    if (!todo && x.t - ahora > 0.05) return true;
    midiAPista(x.fid, x.d, Math.max(ahora, x.t));
    return false;
  });
}
/* La pantalla con pasos mantenidos en Device: el valor de cada mando en el paso. */
function pushPasoAutoModelo(m, N, col) {
  const es = [...PUSH.pasosMant.values()].filter(e => !e.tramo); if (!es.length) return false;
  const o = pushClipDe(pushPistaTocar(), false), bd = pushDevActual();
  m.izq = T('PASO') + ' · ' + T('automatización');
  if (!o || o.slot != null || !bd) { m.der = T('Automatización por paso: sólo en un clip del arreglo'); return true; }
  m.der = bd.meta.n;
  const e = es[0], pz = bucPases(o.c).find(z => e.s >= z.c0 - 1e-9 && e.s < z.c0 + (z.b1 - z.b0) - 1e-9);
  const a = pz ? o.c.start + pz.b0 + e.s - pz.c0 : o.c.start + e.s;
  for (let i = 0; i < PUSH_N; i++) {
    const q = pushEnc(i); if (!q || !q.l) continue;
    const pts = (q.c.auto || {})[q.l.k], v = pts && pts.length ? autoValorLane(pts, a + 1e-4, q.l.escalon) : autoEstatico(q.c, q.l.k);
    m.cols[i] = col(T(q.l.n), q.l.fmt(v), 1 - q.l.aY(v), pushColFam(bd.dev.type), i);
  }
  return true;
}
/* Los encoders 4, 5 y 6 en la pantalla de un paso. */
function pushPasoModeloMas(m, ns, cc, col, rango) {
  const prs = ns.map(q => q.x.pr != null ? q.x.pr : 100), gol = ns.map(q => notaRat(q.x)), cnd = ns.map(q => q.x.c || '');
  const L = PUSH_CONDS(), cn = c => c ? notaCondCorta(c) : T('Siempre');
  m.cols[3] = col(T('Probabilidad'), rango(prs, v => v + ' %'), prs[0] / 100, cc, 3);
  m.cols[4] = col(T('Golpes'), rango(gol, String), (gol[0] - 1) / (NOTA_RAT_MAX - 1), cc, 4);
  m.cols[5] = col(T('Condición'), new Set(cnd).size > 1 ? '…' : cn(cnd[0]), Math.max(0, L.indexOf(cnd[0])) / Math.max(1, L.length - 1), cc, 5);
}
/* El editor MIDI también: silenciar las notas elegidas sin borrarlas. */
PR_MENU_MAS.push(c => {
  const sel = (c.notes || []).filter(n => NSEL.has(n));
  if (!sel.length) return [];
  const mudas = sel.every(n => n.mu);
  return [[mudas ? 'Activar las notas' : 'Silenciar las notas', () => {
    H.push(); sel.forEach(n => { if (mudas) delete n.mu; else n.mu = true; });
    renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
  }]];
});
[[EN, { 'Capa fija': 'Layer locked', 'Capa suelta': 'Layer unlocked', '16 velocidades': '16 velocities',
  'Copiar la página': 'Copy page', 'Página vacía': 'Empty page', 'Página vaciada': 'Page cleared', 'Página copiada': 'Page copied',
  'Paso silenciado': 'Step muted', 'Paso activo': 'Step active', 'Copiar el paso': 'Copy step', 'Paso copiado': 'Step copied',
  'Automatización por paso: sólo en un clip del arreglo': 'Step automation: only in an arrangement clip',
  'automatización': 'automation', 'Golpes': 'Ratchets', 'Silenciar las notas': 'Mute notes', 'Activar las notas': 'Unmute notes' }],
 [CATALA, { 'Capa fija': 'Capa fixa', 'Capa suelta': 'Capa lliure', '16 velocidades': '16 velocitats',
  'Copiar la página': 'Copiar la pàgina', 'Página vacía': 'Pàgina buida', 'Página vaciada': 'Pàgina buidada', 'Página copiada': 'Pàgina copiada',
  'Paso silenciado': 'Pas silenciat', 'Paso activo': 'Pas actiu', 'Copiar el paso': 'Copiar el pas', 'Paso copiado': 'Pas copiat',
  'Automatización por paso: sólo en un clip del arreglo': "Automatització per pas: només en un clip de l'arranjament",
  'automatización': 'automatització', 'Golpes': 'Cops', 'Silenciar las notas': 'Silenciar les notes', 'Activar las notas': 'Activar les notes' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

})(); // ── fin de los nombres propios
