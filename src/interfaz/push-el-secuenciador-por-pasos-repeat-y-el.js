/* ============================================================================
   PUSH · el secuenciador por pasos, Repeat y el modo Clip
   Tres cosas que el Push hace en Live y que aquí van sobre lo mismo que ya
   está: las notas de un clip (`{p, s, l, v}` en pulsos del CONTENIDO), el
   bucle (`bucEn`, `bucA`, `bucLen`, `bucMap`) y `midiAPista` para lo que se
   toca.

   · EL CLIP QUE SE EDITA es el elegido (`selClip`) si es de la pista que
     tocan los pads; si no, al escribir el primer paso nace uno de un compás
     en el primer hueco libre de su columna del Lanzador —con una escena
     nueva si no queda ninguno—, se elige y, con el transporte en marcha, se
     lanza. Mirar no crea nada: sólo escribir.
   · EL SECUENCIADOR es el tercer Layout de una batería (16 pads → 64 pads →
     secuenciador). Como el de Live: arriba, cuatro filas de pasos del pad
     elegido (8 por fila; 6 con tresillos); abajo a la izquierda, los 16 pads
     de la caja, que tocan y eligen; abajo a la derecha, 16 PÁGINAS de media
     vista cada una. Una página se mira tocándola; mantener una y tocar otra
     pone el bucle de la una a la otra, y dos toques seguidos, en esa sola.
     La figura del paso, en los botones de escena.
   · REPEAT repite lo que se mantiene a la figura de los botones de escena,
     en la rejilla del transporte (parado, en la suya, desde el primer
     golpe). La primera nota es el golpe, con su velocidad; las demás, con la
     presión del dedo. Pulsado se queda; mantenido más de medio segundo, es
     momentáneo. Las notas van con su hora exacta (`midiAPista(…, cuando)`):
     a 1/32 el fotograma es demasiado grueso.
   · CLIP pasa los encoders al clip elegido: bucle, su inicio y su longitud,
     la longitud del clip y, en audio, ganancia y transposición (en MIDI, la
     transposición mueve las notas). A la derecha de la pantalla, el clip en
     pequeño con su bucle y el cabezal.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushSec, pushClipDe, pushClipObjetivo, pushFinClip, pushNotasPaso, pushPadSel, pushClipTocado, pushPasosPad, pushPonerBucle, pushPasosHay, pushPasoGirar, pushFigElegida, pushPonerFig, pushPasosEstado, pushRepNota, pushRepEmpezar, pushRepPresion, pushRepBoton, pushMuescas, pushClipGirar, pushClipModelo, pushPasoModelo });
Object.defineProperties(globalThis, { pushFigTres: { get: () => pushFigTres, enumerable: true, configurable: true }, pushFig: { get: () => pushFig, enumerable: true, configurable: true }, pushSpr: { get: () => pushSpr, enumerable: true, configurable: true }, pushPagLen: { get: () => pushPagLen, enumerable: true, configurable: true }, pushPosClip: { get: () => pushPosClip, set: v => { pushPosClip = v; }, enumerable: true, configurable: true }, pushPasoArrancar: { get: () => pushPasoArrancar, set: v => { pushPasoArrancar = v; }, enumerable: true, configurable: true }, pushBpm: { get: () => pushBpm, enumerable: true, configurable: true }, pushRepGate: { get: () => pushRepGate, enumerable: true, configurable: true }, pushPos: { get: () => pushPos, enumerable: true, configurable: true } });
/* De ABAJO arriba en los botones de escena: el 36, el de abajo, es 1/4 y el 43,
   el de arriba, 1/32t (comprobado con el Push 3). Las escenas van al revés. */
const PUSH_FIGS = [
  { n: '1/4', b: 1 }, { n: '1/4t', b: 2 / 3 }, { n: '1/8', b: 0.5 }, { n: '1/8t', b: 1 / 3 },
  { n: '1/16', b: 0.25 }, { n: '1/16t', b: 1 / 6 }, { n: '1/32', b: 0.125 }, { n: '1/32t', b: 1 / 12 }
];
const pushFigTres = k => /t$/.test(PUSH_FIGS[k].n);
Object.assign(PUSH, {
  pasos: false, fig: 4, pag0: 0, padSel: null, pasosMant: new Map(), pagMant: null, pagUlt: null,
  rep: false, repT: 0, repFig: 4, repVivas: new Map(), repT0: 0, repInt: 0
});

/* ---------- el clip ---------- */
/* ¿Enseñan los pads el secuenciador? Sólo en Note y con una batería. */
function pushSec(t) { return !!(PUSH.pasos && PUSH.pads === 'tocar' && t && pushModoTocar(t) === 'bat'); }
const pushFig = () => PUSH_FIGS[PUSH.fig].b;
const pushSpr = () => pushFigTres(PUSH.fig) ? 6 : 8;            // pasos por fila
const pushPagLen = () => pushSpr() * 2 * pushFig();              // una página: dos filas
const pushPasoS = i => PUSH.pag0 * pushPagLen() + i * pushFig();
/* El clip de la pista: {t, c, slot?}, o null. Con `crear`, uno nuevo si no hay. */
function pushClipDe(t, crear) {
  if (!t) return null;
  const sc = selClip();
  if (sc && sc.t === t) return sc;
  if (!crear || t.type !== 'midi' || !P.lanz) return null;
  const ti = P.tracks.indexOf(t);
  let sl = lzAsegurar(t), k = sl.findIndex(x => !x);
  if (k < 0) { lzEscenaAlFinal(); sl = lzAsegurar(t); k = sl.length - 1; }
  const n = lzCompas0();
  const c = { id: uid('c'), name: 'MIDI', start: 0, len: n, loop: true, loopA: 0, loopLen: n, notes: [] };
  sl[k] = c;
  prZoomNuevo(c, n);
  lzSeleccionar(ti, k);
  if (E && E.playing) lzLanzar(ti, k);
  invalidar('lanz'); renderAll();
  pushAvisar(T('Clip nuevo') + ' · ' + T('Escena') + ' ' + (P.lanz.escenas[k].name || k + 1));
  return { t, c, slot: k };
}
/* El de Clip: el elegido, sea de la pista que sea; si no hay, el de la que tocan los pads. */
function pushClipObjetivo(crear) { return selClip() || pushClipDe(pushPistaTocar(), crear); }
/* Hasta dónde se escribe: la entrada y una vuelta del bucle, o el clip entero.
   Sin clip, el compás del que va a nacer. */
function pushFinClip(c) { return c ? (bucEn(c) ? bucA(c) + bucLen(c) : c.len) : lzCompas0(); }
/* Por dónde suena, en pulsos del contenido, o −1. */
function pushPosClip(o) {
  if (!o || !E || !E.playing) return -1;
  const d = o.slot != null ? E.lzDentro(o.t, o.c) : E.position() - o.c.start;
  if (d < -1e-6 || d >= o.c.len) return -1;
  return bucMap(o.c, d);
}
/* Las notas de un pad en un paso: las que empiezan a menos de medio paso. */
function pushNotasPaso(c, p, s) {
  const f = pushFig();
  return c ? (c.notes || []).filter(n => n.p === p && n.s >= s - f / 2 - 1e-6 && n.s < s + f / 2 - 1e-6) : [];
}
/* El pad que se secuencia: el último tocado; si no, el elegido en Drammar o el primero. */
function pushPadSel(t) {
  const pads = pushPadsDe(t) || [];
  if (pads.some(p => p.nota === PUSH.padSel)) return PUSH.padSel;
  if (t.inst && t.inst.type === 'drammar' && pads.some(p => p.nota === V.drPad)) return V.drPad;
  return pads.length ? pads[0].nota : null;
}
/* Tras tocar las notas: se dibuja ya y se replanifica (de seguido, o un poco
   después mientras gira un encoder). */
let PUSH_REPICAR = 0;
function pushClipTocado(o, ya) {
  try { renderPR(); } catch (e) { globalThis.calla?.(e) }
  renderLanes(); invalidar('lanz');
  clearTimeout(PUSH_REPICAR);
  const r = () => { if (E && E.playing) E.repicarClips([o.c.id], [o.t]); };
  if (ya) r(); else PUSH_REPICAR = setTimeout(r, 90);
}

/* ---------- los pads del secuenciador ---------- */
/* Lo que es del secuenciador; los 16 pads de la caja siguen tocando. */
function pushPasosPad(nota, vel) {
  const t = pushPistaTocar(); if (!pushSec(t)) return false;
  const { x, y } = pushXY(nota);
  if (y >= 4) { pushPaso(t, 7 - y, x, vel > 0, nota); return true; }
  if (x >= 4) {
    if (PUSH.vel16 !== pushCapa()) pushVelPad(t, y * 4 + (x - 4), vel, nota);
    else pushPagGen(t, (3 - y) * 4 + (x - 4), vel > 0, 'bat');
    return true;
  }
  if (vel && PUSH.mant.delete) {
    PUSH.uso.delete = true;
    const n = pushNotaBateria(t, x, y); if (n != null) pushBorrarPad(t, n);
    return true;
  }
  return false;
}
function pushPaso(t, r, x, on, nota) {
  if (!on) { pushPasoSoltar(t, nota); return; }
  const spr = pushSpr(); if (x >= spr) return;
  const i = r * spr + x, s = pushPasoS(i), f = pushFig();
  let o = pushClipDe(t, false);
  if (s >= pushFinClip(o && o.c) - 1e-6) return;            // fuera del clip
  const p = pushPadSel(t); if (p == null) return;
  if (PUSH.mant.mute) { pushPasoMudo(t, o ? pushNotasPaso(o.c, p, s) : []); return; }          // Mute + paso: callarlo
  if (PUSH.mant.duplicate) { pushPasoCopiar(t, s, o ? pushNotasPaso(o.c, p, s) : []); return; }   // Duplicate + paso: copiarlo
  /* Con otro paso mantenido y Shift, este dice hasta dónde llega su nota. Sin
     Shift, varios pasos a la vez se ponen o se quitan cada uno, como en Live
     (y los encoders mueven todos los mantenidos). */
  const prim = PUSH.mayus && [...PUSH.pasosMant.values()].find(e => !e.tramo);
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
  const ya = o ? pushNotasPaso(o.c, p, s) : [];
  if (ya.length) { PUSH.pasosMant.set(nota, { i, s, notas: ya, borrar: true, usado: false }); return; }
  H.push();
  if (!o) o = pushClipDe(t, true);
  if (!o) return;
  const n = { p, s, l: f, v: pushVelNueva() };
  if (!o.c.notes) o.c.notes = [];
  o.c.notes.push(n);
  resolverSolapes(o.c, [n]);
  PUSH.pasosMant.set(nota, { i, s, notas: [n], usado: false });
  pushClipTocado(o, true);
  pushPasoArrancar(t, o);
}
/* Como en Live: poner un paso con el transporte parado arranca, y lo que
   arranca es el clip del Lanzador que se está secuenciando (elegido ya). */
function pushPasoArrancar(t, o) {
  if (!E || E.playing || !o || o.slot == null) return;
  lzSeleccionar(P.tracks.indexOf(t), o.slot);
  lzLanzar(P.tracks.indexOf(t), o.slot);
}
/* Un paso que ya tenía nota se borra al SOLTARLO, si no se ha usado para otra cosa. */
function pushPasoSoltar(t, nota) {
  const e = PUSH.pasosMant.get(nota); if (!e) return;
  PUSH.pasosMant.delete(nota);
  if (!e.borrar || e.usado) return;
  const o = pushClipDe(t, false); if (!o) return;
  H.push();
  o.c.notes = (o.c.notes || []).filter(n => !e.notas.includes(n));
  pushClipTocado(o, true);
}
function pushPagina(t, k, on) { pushPagGen(t, k, on, 'bat'); }
/* El bucle de la página a a la b. En el Lanzador el clip acaba donde el bucle;
   en el arreglo conserva lo que ocupa. */
function pushPonerBucle(t, a, b, L) {
  H.push();
  const o = pushClipDe(t, true); if (!o) return;
  L = L || pushPagLen(); const c = o.c;
  c.loop = true; c.loopA = a * L; c.loopLen = (b - a + 1) * L;
  if (o.slot != null) c.len = c.loopA + c.loopLen;
  clipsTocados([c.id], [o.t]);
  pushAvisar(T('Bucle') + ' ' + pushPos(c.loopA) + ' · ' + pushDur(c.loopLen));
}
function pushBorrarPad(t, p) {
  const o = pushClipDe(t, false);
  if (!o || !(o.c.notes || []).some(n => n.p === p)) return;
  H.push();
  o.c.notes = o.c.notes.filter(n => n.p !== p);
  pushClipTocado(o, true);
  pushAvisar(T('Pad vaciado'));
}
/* Mantener pasos y girar: desplazar, longitud y velocidad de sus notas. */
function pushPasosHay() {
  const es = [...PUSH.pasosMant.values()];
  /* En Device, cualquier paso mantenido: su automatización (PUSH · lo que faltaba de Live). */
  return es.some(e => e.notas.length) || (PUSH.enc === 'dev' && es.some(e => !e.tramo));
}
function pushPasoGirar(i, n) {
  if (PUSH.enc === 'dev') { pushPasoAuto(i, n); return; }      // en Device, la automatización de ese tramo
  if (i > 5) return;
  const es = [...PUSH.pasosMant.values()].filter(e => e.notas.length);
  const o = pushClipDe(pushPistaTocar(), false); if (!es.length || !o) return;
  const f = pushFig();
  pushPasoDeshacer(i);
  if (i > 2) { es.forEach(e => { e.usado = true; }); if (pushPasoGirarMas(i, n, es)) pushClipTocado(o, false); return; }
  es.forEach(e => {
    e.usado = true;
    e.notas.forEach(x => {
      if (i === 0) x.s = clamp(x.s + n * f / (PUSH.mayus ? 96 : 24), Math.max(0, e.s - f / 2), e.s + f / 2 - 1e-3);
      else if (i === 1) x.l = Math.max(PR_MIN_LEN, x.l + n * f / (PUSH.mayus ? 32 : 8));
      else x.v = clamp(Math.round((x.v || 100) + n), 1, 127);
    });
  });
  pushClipTocado(o, false);
}
/* La figura en los botones de escena: la del paso o, con Repeat, la suya. */
function pushFigElegida() {
  if (PUSH.pads !== 'tocar') return null;
  if (PUSH.rep) return PUSH.repFig;
  const t = pushPistaTocar();
  return pushSec(t) || pushMel(t) ? PUSH.fig : null;
}
function pushPonerFig(k) {
  if (PUSH.rep) {
    PUSH.repFig = k;
    const b = pushRepBeat(), r = PUSH_FIGS[k].b;
    PUSH.repVivas.forEach(e => { e.sig = Math.ceil(b / r - 1e-9) * r; if (e.sig - b < r * 0.4) e.sig += r; });
    pushAvisar(T('Repetir') + ' ' + PUSH_FIGS[k].n);
    return;
  }
  const t0 = PUSH.pag0 * pushPagLen(), t1 = PUSH.mpag * pushMelVista();
  PUSH.fig = k; PUSH.pasosMant.clear();
  PUSH.pag0 = clamp(Math.floor(t0 / pushPagLen() + 1e-9), 0, 15);
  PUSH.mpag = clamp(Math.floor(t1 / pushMelVista() + 1e-9), 0, 63);
  pushAvisar(T('Paso') + ' ' + PUSH_FIGS[k].n);
}
/* Las luces del secuenciador. */
function pushPasosEstado(t) {
  const out = [], o = pushClipDe(t, false), c = o && o.c;
  const f = pushFig(), spr = pushSpr(), L = pushPagLen(), fin = pushFinClip(c);
  const p = pushPadSel(t), pos = pushPosClip(o), cab = V.rec ? PUSH_COL.rojo : PUSH_COL.verde;
  pushSeguirVista(pos, PUSH.pag0 * L, 2 * L, L, k => { PUSH.pag0 = clamp(k, 0, 14); });   // la página que suena
  const mant = new Set([...PUSH.pasosMant.values()].map(e => e.i));
  const suenan = pushGolpes(t), pul = new Set(PUSH.pulsados.values());
  /* Los pasos, en el color del pad que se secuencia si tiene uno; si no, en el del clip. */
  const hex = padColorDe(t.inst, p) || (c && c.color) || t.color, lleno = pushColorDe(hex, false), tenue = pushColorDe(hex, true);
  for (let nota = 36; nota <= 99; nota++) {
    const { x, y } = pushXY(nota);
    let v = 0;
    if (y >= 4) {
      const i = (7 - y) * spr + x, s = pushPasoS(i);
      if (x < spr && s < fin - 1e-6) {
        const ns = c ? pushNotasPaso(c, p, s) : [];
        v = mant.has(i) ? PUSH_COL.blanco
          : pos >= s - 1e-6 && pos < s + f - 1e-6 ? cab
          : ns.length ? pushLuzNotas(ns, lleno, tenue) : PUSH_COL.blancoT;
      }
    } else if (x >= 4) {
      if (PUSH.vel16 !== pushCapa()) {             // las 16 velocidades
        const k = y * 4 + (x - 4);
        v = PUSH.velVivas.has(nota) ? PUSH_COL.verde : pushVel16(k) === PUSH.velSel ? PUSH_COL.blanco : PUSH_COL.vel0 + k;
      } else {
        const k = (3 - y) * 4 + (x - 4);
        v = pushLuzPag(k, L, fin, pos, k === PUSH.pag0 || k === PUSH.pag0 + 1);
      }
    } else {
      const n = pushNotaBateria(t, x, y);
      if (n != null) v = pul.has(n) ? PUSH_COL.verde : n === p ? PUSH_COL.blanco : suenan.has(n) ? PUSH_COL.drum
        : t.inst.padSolo && t.inst.padSolo[n] ? PUSH_COL.cian : padCallado(t.inst, n) ? PUSH_COL.gris
        : padColorDe(t.inst, n) ? pushColorDe(padColorDe(t.inst, n), false) : PUSH_COL.drumT;
    }
    out.push([nota, { c: v }]);
  }
  return out;
}

/* ---------- Repeat ---------- */
const pushBpm = () => tempoVigente(E && E.playing ? E.position() : (E && E.startBeat) || 0) || 120;
/* El pulso de la rejilla: el del transporte o, parado, uno propio desde el primer golpe. */
function pushRepBeat() { return E && E.playing ? E.position() : (ctx.currentTime - PUSH.repT0) * pushBpm() / 60; }
const pushRepGate = (r, spb) => Math.max(0.02, r * spb * 0.5);
function pushRepNota(n, v, cuando, gate, ch) {
  /* En el Push 3, por el canal del pad: la nota lleva su expresión (ver «PUSH · lo que faltaba de Live»). */
  const c = PUSH.modelo === 3 && ch > 0 ? ch : 0, fid = c ? 'push' : 'pushR';
  midiAPista(fid, [0x90 | c, n, v], cuando);
  PUSH.repOffs.push({ fid, d: [0x80 | c, n, 0], t: cuando + gate });
}
function pushRepEmpezar(clave, nota, n, v, ch) {
  /* Parado, la rejilla empieza con el golpe: la primera nota es su primer punto. */
  if (!PUSH.repVivas.size) PUSH.repT0 = ctx.currentTime + 0.005;
  const r = PUSH_FIGS[PUSH.repFig].b, spb = 60 / pushBpm();
  pushRepNota(n, v, E && E.playing ? ctx.currentTime + 0.005 : Math.max(ctx.currentTime + 0.005, PUSH.repT0), pushRepGate(r, spb), ch);
  const b = pushRepBeat();
  let sig = Math.ceil(b / r - 1e-9) * r;
  if (sig - b < r * 0.4) sig += r;                // un golpe justo antes de la rejilla no se dobla
  PUSH.repVivas.set(clave, { nota, n, v, ch, sig, vivo: !!(E && E.playing) });
  if (!PUSH.repInt) PUSH.repInt = setInterval(pushRepTic, 10);
}
function pushRepTic() {
  pushRepSoltar(false);
  if (!PUSH.repVivas.size || !pushActivo()) { pushRepSoltar(true); clearInterval(PUSH.repInt); PUSH.repInt = 0; PUSH.repVivas.clear(); return; }
  const ahora = ctx.currentTime, spb = 60 / pushBpm(), r = PUSH_FIGS[PUSH.repFig].b, vivo = !!(E && E.playing);
  const b = pushRepBeat(), sw = pushRepSwing();
  PUSH.repVivas.forEach(e => {
    /* Arranque, parada, un salto del cabezal o la vuelta del bucle: a la rejilla de nuevo. */
    if (e.vivo !== vivo || e.sig - b > 2 * r || e.sig < b - r) { e.vivo = vivo; e.sig = Math.ceil(b / r - 1e-9) * r; }
    let k = 0;
    while ((e.sig - b) * spb < 0.05 && k++ < 4) {
      /* El swing retrasa los de lugar impar de la rejilla. */
      const tarde = sw && Math.round(e.sig / r) % 2 ? sw * r * spb : 0;
      pushRepNota(e.n, PUSH.acento ? 127 : e.v, ahora + Math.max(0, (e.sig - b) * spb) + tarde, pushRepGate(r, spb), e.ch);
      e.sig += r;
    }
  });
}
function pushRepParar() {
  PUSH.repVivas.forEach(e => PUSH.pulsados.delete(e.nota));
  PUSH.repVivas.clear();
}
/* La presión del dedo es la velocidad de lo que se repite. */
function pushRepPresion(ch, v) {
  PUSH.repVivas.forEach(e => { if (e.ch === ch || 'a' + e.nota === ch) e.v = clamp(v, 1, 127); });
}
function pushRepBoton(on) {
  const ahora = performance.now();
  if (on) { PUSH.rep = !PUSH.rep; PUSH.repT = ahora; }
  else if (ahora - PUSH.repT > 500) PUSH.rep = !PUSH.rep;         // mantenido: momentáneo
  else return;
  if (!PUSH.rep) pushRepParar();
  pushAvisar(PUSH.rep ? T('Repetir') + ' ' + PUSH_FIGS[PUSH.repFig].n : T('Sin repetir'));
}

/* ---------- Clip ---------- */
/* Posiciones como Live: compás.pulso.semicorchea desde 1; duraciones desde 0. */
function pushTiempo(b, base) {
  const n = lzCompas0(), br = Math.floor(b / n + 1e-9), r = b - br * n, bt = Math.floor(r + 1e-9);
  const sx = Math.floor((r - bt) * 4 + 1e-6);
  return (br + base) + '.' + (bt + base) + '.' + (sx + base);
}
const pushPos = b => pushTiempo(b, 1), pushDur = b => pushTiempo(b, 0);
function pushMuescas(i, n, cada) {
  PUSH.acum[i] += n;
  const p = Math.trunc(PUSH.acum[i] / cada); PUSH.acum[i] -= p * cada;
  return p;
}
/* Los encoders de Clip (6-nov-2026, con el INICIO; Lord Labsubs: «poder ajustar
   también el principio de la reproducción del clip»), en el orden de Live:
     1 Bucle · 2 Inicio del bucle · 3 Long. del bucle · 4 Inicio · 5 Longitud ·
     6 Ganancia (audio) · 7 Transposición.
   · INICIO es `c.ini`, el «Start Offset» de Live y el banderín del editor de
     audio: dónde empieza a SONAR el clip, aparte de dónde empieza el bucle
     (EL BUCLE DE UN CLIP, `bucIni`). Sólo con el bucle puesto, como allí; sin
     él avisa y no hace nada. Va de 0 al final del bucle (menos un paso).
   · Como en Live, si el inicio está en el inicio del bucle, mover el inicio del
     bucle se lo lleva consigo (con `ini` sin poner y el bucle en 0, también).
   · LONGITUD es lo que el clip ocupa: en el arreglo, cuánto dura en la línea
     de tiempo (con bucle, cuántas vueltas); en el Lanzador sin bucle, lo que
     suena al lanzarlo. En el Lanzador CON bucle no hay longitud aparte —el
     clip es la entrada más una vuelta, y da vueltas hasta que se para—: antes
     el 4 movía el bucle igual que el 3 y no se distinguían («no tengo claro
     qué diferencia hay»); ahora sale tenue y, girado, lo dice. */
function pushClipGirar(i, n) {
  if (i === 7) {                                  // el motor de flux (PUSH · Clip: el zoom…)
    const o7 = pushClipObjetivo(false); if (!o7 || !clipsDeAudio(o7.t)) return;
    const p7 = pushMuescas(7, n, 6); if (!p7) return;
    pushPasoDeshacer(7); pushClipFlux(o7, p7); clipsTocados([o7.c.id], [o7.t]);
    return;
  }
  if (i > 6) return;
  const p = pushMuescas(i, n, [6, 4, 4, 4, 4, 1, 6][i]); if (!p) return;
  let o = pushClipObjetivo(false);
  const audio = o && clipsDeAudio(o.t);
  if (!o) {
    if (i > 4) return;
    H.push(); PUSH.gestoT = performance.now();
    o = pushClipObjetivo(true); if (!o) return;
  } else {
    if (i > 4 && !audio && i !== 6) return;
    if (i === 3 && !bucEn(o.c)) { pushAvisar(T('Inicio: sólo con el bucle')); return; }
    if (i === 4 && o.slot != null && bucEn(o.c)) { pushAvisar(T('En el Lanzador, la longitud es la del bucle')); return; }
    pushPasoDeshacer(i);
  }
  const c = o.c, u = PUSH.mayus ? pushFig() : 1, lzc = o.slot != null;
  const ajustar = () => { if (lzc && bucEn(c)) c.len = bucA(c) + c.loopLen; };
  switch (i) {
    case 0:
      c.loop = p > 0;
      if (c.loop) { if (!(c.loopLen > 0.01)) c.loopLen = c.len; c.loopA = c.loopA || 0; ajustar(); }
      break;
    case 1: {
      const pegado = bucEn(c) && Math.abs(bucIni(c) - bucA(c)) < 1e-9;
      c.loopA = Math.max(0, Math.round(((c.loopA || 0) + p * u) / u) * u);
      if (pegado) c.ini = c.loopA;
      ajustar(); break;
    }
    case 2: c.loopLen = Math.max(u, Math.round(((c.loopLen > 0.01 ? c.loopLen : c.len) + p * u) / u) * u); ajustar(); break;
    case 3: {
      if (!bucEn(c)) { pushAvisar(T('Inicio: sólo con el bucle')); return; }
      const fin = bucA(c) + c.loopLen;
      c.ini = Math.max(0, Math.min(fin - Math.min(u, c.loopLen), Math.round((bucIni(c) + p * u) / u) * u));
      break;
    }
    case 4:
      if (lzc && bucEn(c)) { pushAvisar(T('En el Lanzador, la longitud es la del bucle')); return; }
      c.len = Math.max(u, Math.round((c.len + p * u) / u) * u);
      break;
    case 5: c.gain = clamp(Math.round(((c.gain || 0) + p * (PUSH.mayus ? 0.1 : 0.5)) * 10) / 10, -40, 24); break;
    case 6:
      if (audio) c.transpose = clamp((c.transpose || 0) + p, -24, 24);
      else {
        const ns = c.notes || [];
        if (!ns.length || ns.some(x => x.p + p < 0 || x.p + p > 127)) return;
        ns.forEach(x => { x.p += p; });
      }
      break;
  }
  clipsTocados([c.id], [o.t]);
}
/* La pantalla en Clip. `col` es la de `pushPantallaModelo`. */
function pushClipModelo(m, N, col) {
  if (PUSH.enc !== 'clip') return false;
  const o = pushClipObjetivo(false);
  m.izq = T('CLIP');
  if (!o) { m.der = T('Sin clip'); return true; }
  const c = o.c, audio = clipsDeAudio(o.t), cc = c.color || o.t.color || N.ambar, bu = bucEn(c);
  const tope = Math.max(c.len, bucCont(c), 1e-6), ccB = bu ? cc : N.tintaTenue;
  m.izq += ' · ' + (c.name || '');
  m.der = o.slot != null ? T('Lanzador') + ' · ' + T('Escena') + ' ' + ((P.lanz.escenas[o.slot] || {}).name || o.slot + 1) : T('Arreglo') + ' · ' + pushPos(c.start);
  pushClipArribaModelo(m, N, audio, c);
  m.cols[0] = col(T('Bucle'), T(bu ? 'SÍ' : 'NO'), bu ? 1 : 0, cc, 0);
  m.cols[1] = col(T('Inicio del bucle'), pushPos(c.loopA || 0), (c.loopA || 0) / tope, ccB, 1);
  m.cols[2] = col(T('Long. del bucle'), pushDur(c.loopLen > 0.01 ? c.loopLen : c.len), (c.loopLen || c.len) / tope, ccB, 2);
  /* El inicio (sólo con bucle) y la longitud, que en el Lanzador con bucle es
     la entrada más una vuelta y sale tenue (ver `pushClipGirar`). */
  const ini = bucIni(c), lenFija = o.slot != null && bu;
  m.cols[3] = col(T('Inicio'), bu ? pushPos(ini) : '—', ini / tope, ccB, 3);
  m.cols[4] = col(T('Longitud'), pushDur(c.len), c.len / tope, lenFija ? N.tintaTenue : cc, 4);
  if (audio) {
    m.cols[5] = col(T('Ganancia'), pushCifra(c.gain || 0, 1) + ' dB', ((c.gain || 0) + 40) / 64, cc, 5, { bip: 40 / 64 });
    m.cols[6] = col(T('Transp.'), ((c.transpose || 0) > 0 ? '+' : '') + (c.transpose || 0) + ' st', ((c.transpose || 0) + 24) / 48, cc, 6, { bip: 0.5 });
    m.cols[7] = col(T('Flux'), pushClipFluxNom(c), pushClipFluxF(c), cc, 7);
  } else if ((c.notes || []).length) {
    const ps = c.notes.map(x => x.p), lo = Math.min(...ps), hi = Math.max(...ps), nom = q => NOTE_NAMES[q % 12] + (Math.floor(q / 12) - 1);
    m.cols[6] = col(T('Transp.'), lo === hi ? nom(lo) : nom(lo) + '–' + nom(hi), (lo + hi) / 254, cc, 6, { bip: 0.5 });
  }
  /* Un clip de audio: su onda, a lo ancho (PUSH · la onda de un clip de audio en Clip). */
  if (audio) {
    const cab = pushPosClip(o), zv = pushClipVista(c, tope), zf = zv.f;
    if (zv.z > 1) m.der += ' · ×' + zv.z;
    m.onda = { clave: pushOndaColumnas(c, zv.span, zv.d0).clave, col: cc, bucle: bu,
      a: pushR3(zf(bu ? bucA(c) : 0)), b: pushR3(zf(bu ? bucA(c) + c.loopLen : c.len)),
      ini: bu && zv.dentro(ini) ? pushR3(zf(ini)) : null, cab: cab >= 0 && zv.dentro(cab) ? pushR3(zf(cab)) : null,
      marcas: pushClipMarcas(c, zv) };
    return true;
  }
  /* Un clip MIDI: sus notas, a lo ancho, en fracciones de su contenido y con
     la fila de su altura (PUSH · las notas de un clip MIDI en Clip). */
  const pos = pushPosClip(o), todas = c.notes || [], zv = pushClipVista(c, tope), zf = zv.f;
  if (zv.z > 1) m.der += ' · ×' + zv.z;
  let lo = 127, hi = 0; todas.forEach(x => { lo = Math.min(lo, x.p); hi = Math.max(hi, x.p); });
  // en una caja de ritmos, una fila por cada pad que suena; en lo demás, por altura
  const usadas = pushModoTocar(o.t) === 'bat' ? new Map([...new Set(todas.map(x => x.p))].sort((p, q) => p - q).map((p, i) => [p, i])) : null;
  /* Con zoom, sólo las de la ventana; las filas, las de todo el clip (no bailan al moverse). */
  const ns = todas.filter(x => x.s + x.l > zv.d0 && x.s < zv.d0 + zv.span).slice(0, PUSH_ROLLO_MAX);
  const filas = !todas.length ? 0 : usadas ? usadas.size : hi - lo + 1;
  m.rollo = {
    col: cc, bucle: bu, filas,
    notas: ns.map(x => [pushR3(zf(x.s)), pushR3(zf(x.s + x.l)), usadas ? usadas.get(x.p) : x.p - lo, x.mu ? 0 : (x.v || 100)]),
    a: pushR3(zf(bu ? bucA(c) : 0)), b: pushR3(zf(bu ? bucA(c) + c.loopLen : c.len)),
    ini: bu && zv.dentro(ini) ? pushR3(zf(ini)) : null, cab: pos >= 0 && zv.dentro(pos) ? pushR3(zf(pos)) : null,
    vel: !!PUSH_AJ.clipVel, nombres: PUSH_AJ.clipNom && filas ? pushClipNombres(o.t, filas, usadas, lo) : null
  };
  return true;
}
/* La pantalla con pasos mantenidos: lo que mueven los tres primeros encoders. */
function pushPasoModelo(m, N, col) {
  if (PUSH.enc === 'dev' && pushPasoAutoModelo(m, N, col)) return true;
  const ns = [];
  PUSH.pasosMant.forEach(e => e.notas.forEach(x => ns.push({ x, e })));
  if (!ns.length) return false;
  const f = pushFig(), t = pushPistaTocar(), cc = (t && t.color) || N.ambar;
  const rango = (a, d) => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? d(lo) : d(lo) + '–' + d(hi); };
  const des = ns.map(q => Math.round((q.x.s - q.e.s) / f * 100)), lon = ns.map(q => Math.round(q.x.l / f * 100) / 100), vel = ns.map(q => q.x.v || 100);
  m.izq = T('PASO') + ' ' + PUSH_FIGS[PUSH.fig].n + (ns.length > 1 ? ' · ' + ns.length + ' ' + T('notas') : '');
  m.cols[0] = col(T('Desplazar'), rango(des, v => (v > 0 ? '+' : '') + v + ' %'), 0.5 + des[0] / 100, cc, 0, { bip: 0.5 });
  m.cols[1] = col(T('Longitud'), rango(lon, v => pushCifra(v, v % 1 ? 2 : 0)) + ' ' + T(lon.length === 1 && lon[0] === 1 ? 'paso' : 'pasos'), clamp(lon[0] / 16, 0, 1), cc, 1);
  m.cols[2] = col(T('Velocidad'), rango(vel, String), vel[0] / 127, cc, 2);
  pushPasoModeloMas(m, ns, cc, col, rango);
  return true;
}

})(); // ── fin de los nombres propios
