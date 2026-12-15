/* ============================================================================
   PUSH · el Lanzador en la pantalla (Session Screen) (6-nov-2026)
   Lord Labsubs: «Implementa que pueda ver la rejilla de clips de la vista
   lanzador al pulsar el cuarto botón de push 3». Es el SESSION SCREEN MODE del
   Push 3 (manual del Push 3): el botón Session de encima de la rueda (CC 34;
   «Session (pantalla)» en el mapa de `claude/push.md`). El Push 2 no lo tiene:
   allí, y también en el 3, Shift + Session (el de los pads, CC 51).
   Un modo de paso (`PUSH.paso = 'sesion'`), como Setup o Escala: los pads
   siguen en lo que estaban —se puede tocar en Note mirando los clips—.
   · LA PANTALLA: las ocho pistas del banco en columnas y ocho escenas en
     filas (cuatro hasta el 11-nov-2026), cada hueco con el nombre del clip en su color: sonando, lleno, con
     ▶ y lo que lleva de vuelta debajo; en cola, parpadeando; grabando, en
     rojo con ●; vacío, un cuadradito (● si la pista está armada y graba ahí).
     La escena ELEGIDA (`PUSH.sesSel`), con el fondo marcado, y el hueco de la
     pista elegida, con borde blanco. Arriba a la izquierda, la escena.
   · LA FILA DE ARRIBA no hace nada (desde el 11-nov-2026; antes lanzaba el
     clip de cada pista en la escena elegida): su franja de la pantalla es de
     la rejilla, con la línea de lectura encima.
   · ▲ ▼ y la RUEDA mueven la escena elegida (Shift: de ocho en ocho) y la
     rejilla de los pads la sigue; ◀ ▶ y la fila de abajo, la pista (como
     siempre). El botón del centro de las flechas (CC 91) y pulsar la rueda
     (CC 94) lanzan la escena elegida; inclinar la rueda (93 y 95), la pista.
     Los números de la rueda salen de DrivenByMoss y no se han visto llegar.
   · LOS ENCODERS siguen con lo suyo (Mix o Device) y lo que mueven sale en
     un aviso, porque la pantalla está ocupada.
   · Session (34) otra vez, Mix, Device, Clip, Setup, Scales, Add o Hot swap
     lo cierran.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushSesAbrir, pushSesMover, pushSesLanzarEscena, pushSesGirar, pushSesModelo, pushSesDibujar, pushCanales, pushIdxSel, pushNomCanal, pushColCanal, pushMaster, pushNavClases, pushNavPresets, pushNavPreCats, pushNavAbrir, pushNavCerrar, pushNavMover, pushNavGirar, pushNavCargar, pushNavModelo, pushListasDibujar });
Object.defineProperties(globalThis, { pushNavItem: { get: () => pushNavItem, enumerable: true, configurable: true } });
/* OCHO, como Live (11-nov-2026, Lord Labsubs): la rejilla entera de los pads,
   una fila de la pantalla por escena; la letra se ajusta al alto de la fila. */
const PUSH_SES_FILAS = 8;
function pushSesAbrir() {
  if (PUSH.paso === 'sesion') { PUSH.paso = null; return; }
  if (PUSH.paso === 'nav') pushNavCerrar();
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  if (PUSH.enc === 'clip') PUSH.enc = 'mix';      // Clip y la sesión no van juntos: los encoders vuelven a Mix
  PUSH.paso = 'sesion';
  if (PUSH.sesSel == null || PUSH.sesSel < PUSH.s0 || PUSH.sesSel >= PUSH.s0 + PUSH_N) PUSH.sesSel = PUSH.s0;
  PUSH.sesSel = clamp(PUSH.sesSel, 0, Math.max(0, nE - 1));
  pushAvisar(T('Sesión'));
}
/* Mover la escena elegida; la rejilla de los pads la sigue. */
function pushSesMover(d) {
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  if (!nE) return;
  PUSH.sesSel = clamp((PUSH.sesSel || 0) + d, 0, nE - 1);
  if (PUSH.sesSel < PUSH.s0) PUSH.s0 = PUSH.sesSel;
  if (PUSH.sesSel >= PUSH.s0 + PUSH_N) PUSH.s0 = PUSH.sesSel - PUSH_N + 1;
  PUSH.s0 = clamp(PUSH.s0, 0, Math.max(0, nE - PUSH_N));
  invalidar('lanz');
}
function pushSesLanzarEscena() {
  const s = PUSH.sesSel || 0;
  if (!P.lanz || s >= P.lanz.escenas.length) return;
  lzLanzarEscena(s); pushAvisar(T('Escena') + ' ' + (P.lanz.escenas[s].name || s + 1));
}
/* Los encoders, con lo suyo; lo que mueven, en un aviso. */
function pushSesGirar(i, n) {
  PUSH.paso = null;
  try { pushGirar(i, n); } finally { PUSH.paso = 'sesion'; }
  const o = pushEnc(i);
  if (o && o.l) pushAvisar((o.c ? pushNomCanal(o.c) + ' · ' : '') + T(o.l.n) + ' ' + mcuTextoValor(o));
}
/* El hueco de una pista en una escena, para pintarlo. */
function pushSesHueco(t, s, vivo) {
  if (!t || !P.tracks.includes(t) || !lzTipo(t)) return null;
  const c = t.slots && t.slots[s];
  if (lzGrabandoEn(t, s)) return { e: 'rec', n: c ? c.name || '' : '' };
  if (!c) return { e: lzGrabable(t) ? 'armado' : 'vacio' };
  const st = vivo ? E.lzEstadoHueco(t, s) : null;
  return { e: st ? st.e : 'clip', f: st && st.e === 'suena' ? Math.round(st.f * 100) / 100 : null, n: c.name || '', col: c.color || t.color };
}
function pushSesModelo(m, N) {
  if (PUSH.paso !== 'sesion') return false;
  const nE = P.lanz ? P.lanz.escenas.length : 0, vivo = !!(E && E.playing), banco = pushBanco();
  const sel = PUSH.sesSel = clamp(PUSH.sesSel || 0, 0, Math.max(0, nE - 1));
  const ch = curChannel(), tSel = ch ? ch.t : null;
  /* Las filas a la vista: la elegida, con una por encima si cabe. */
  let v0 = clamp(PUSH.sesV == null ? sel - 1 : PUSH.sesV, 0, Math.max(0, nE - PUSH_SES_FILAS));
  if (sel < v0) v0 = sel;
  if (sel >= v0 + PUSH_SES_FILAS) v0 = sel - PUSH_SES_FILAS + 1;
  PUSH.sesV = v0;
  const esc = nE ? P.lanz.escenas[sel] : null;
  m.izq = T('SESIÓN') + (esc ? ' · ' + T('Escena') + ' ' + (esc.name || sel + 1) : '');
  m.der = nE ? (sel + 1) + '/' + nE : T('Sin escenas');
  const filas = [];
  for (let s = v0; s < Math.min(nE, v0 + PUSH_SES_FILAS); s++) filas.push({ s, sel: s === sel, n: String((P.lanz.escenas[s] || {}).name || s + 1), h: banco.map(t => pushSesHueco(t, s, vivo)) });
  const parpadeo = Math.floor(performance.now() / 250) % 2 === 0;
  m.ses = { filas, col: banco.map(t => t === tSel), parpadeo };
  return true;
}
function pushSesDibujar(g, m, N, cw, y0, y1) {
  const k = m.ses, fh = Math.floor((y1 - y0) / PUSH_SES_FILAS);
  const fs = Math.max(8, Math.min(12, fh - 2)), barra = fh > 12 ? 3 : 2;
  const et = Math.min(56, Math.round(cw * 0.42));   // la pastilla del nombre de la escena, a la derecha
  g.textBaseline = 'middle';
  k.filas.forEach((f, r) => {
    const y = y0 + r * fh;
    if (f.sel) { g.fillStyle = N.panel; g.fillRect(0, y, PUSH_PW, fh); }
    f.h.forEach((h, i) => {
      const x = i * cw + 3, w = cw - 6 - (i === PUSH_N - 1 ? et : 0), hh = fh - 3, yc = y + 1;
      if (!h) return;
      g.textAlign = 'left'; g.font = fs + 'px ' + N.sans;
      if (h.e === 'vacio' || h.e === 'armado') {
        g.fillStyle = h.e === 'armado' ? N.rojo : N.borde;
        const rr = Math.min(3, Math.floor(hh / 3));
        if (h.e === 'armado') { g.beginPath(); g.arc(x + w / 2, yc + hh / 2, rr, 0, Math.PI * 2); g.fill(); }
        else g.fillRect(x + w / 2 - rr, yc + hh / 2 - rr, rr * 2, rr * 2);
      } else {
        const col = h.e === 'rec' ? N.rojo : h.col || N.tinta, lleno = h.e === 'suena' || h.e === 'rec' || (h.e === 'cola' && k.parpadeo);
        g.globalAlpha = lleno ? 1 : 0.32; g.fillStyle = col; g.fillRect(x, yc, w, hh); g.globalAlpha = 1;
        const marca = h.e === 'suena' ? '▶ ' : h.e === 'rec' ? '● ' : '';
        g.fillStyle = lleno ? N.fondo : N.tinta;
        g.fillText(pushRecortar(g, marca + h.n, w - 10), x + 5, yc + hh / 2 + 1);
        if (h.e === 'suena' && h.f != null) { g.fillStyle = N.fondo; g.fillRect(x, yc + hh - barra, w, barra); g.fillStyle = N.tinta; g.fillRect(x, yc + hh - barra, Math.round(w * h.f), barra); }
      }
      if (f.sel && k.col[i]) { g.strokeStyle = N.tinta; g.lineWidth = 2; g.strokeRect(x - 1, yc - 1, w + 2, hh + 2); }
    });
    const tx = PUSH_PW - et + 1, tw = et - 4, th = fh - 3;
    g.fillStyle = f.sel ? N.tinta : N.borde; g.fillRect(tx, y + 1, tw, th);
    g.fillStyle = f.sel ? N.fondo : N.tinta; g.textAlign = 'center'; g.font = Math.max(8, fs - 1) + 'px ' + N.sans;
    g.fillText(pushRecortar(g, f.n, tw - 4), tx + tw / 2, y + 1 + th / 2 + 1);
  });
}

/* ============================================================================
   PUSH · el navegador (Add, Hot swap y Browse) y el máster y los retornos
   · LOS CANALES del Push son, como en Live, las pistas, después los retornos y
     al final el máster (`pushCanales`): el banco los recorre todos, la fila de
     abajo los elige, Mix los mueve (los envíos, sólo en las pistas) y Device
     enseña su cadena. MASTER elige el máster, y otra vez vuelve a donde se
     estaba. La rejilla de Session sigue siendo de pistas: un retorno o el
     máster no tienen huecos.
   · EL NAVEGADOR (`PUSH.paso = 'nav'`): tres listas en la pantalla —clase,
     dispositivo y preset—, que mueven los encoders 1–2, 3–5 y 6–8; la rueda
     mueve los dispositivos y, con Shift, los presets. El botón de arriba de la
     derecha carga.
       · ADD: lo que se puede poner en el canal elegido —en una pista MIDI,
         también instrumentos y dispositivos MIDI—; entra detrás del
         dispositivo elegido en Device (si es de la misma cadena) o al final,
         con el preset si se elige uno, por `dropPayload`, como al soltarlo del
         navegador de la pantalla. Cargado, se cierra y Device enseña el nuevo.
       · HOT SWAP (y BROWSE del Push 2): los de la misma clase que el
         dispositivo elegido, con él marcado. Cargar el mismo con otro preset
         pone el preset (`presetAplicar`; «Valores iniciales», los de
         fábrica); otro, lo cambia en su sitio con lo que es del sitio
         (`chHeredar`), como «Intercambiar por». Se queda abierto para seguir
         probando.
     Add, Hot swap otra vez, o Mix, Device, Clip, Setup y Scales, lo cierran.
   ========================================================================== */
/* Pistas, retornos, VCA y máster: los VCA, entre los retornos y el máster,
   como en el mezclador. */
function pushCanales() { return P.tracks.concat(P.returns || [], P.vcas || [], [P.master]); }
function pushIdxSel() {
  const nT = P.tracks.length, nR = (P.returns || []).length;
  if (V.selKind === 'mst') return nT + nR + (P.vcas || []).length;
  if (V.selKind === 'vca') return nT + nR + (V.selVca | 0);
  if (V.selKind === 'ret') return nT + (V.selRet | 0);
  return V.selTrack | 0;
}
function pushNomCanal(t) { return t === P.master ? T('MÁSTER') : t.name; }
/* El máster y los retornos no tienen color de pista: en blanco. */
function pushColCanal(t, tenue) {
  if (t === P.master || !t.color) return tenue ? PUSH_COL.blancoT : PUSH_COL.blanco;
  return pushColorDe(t.color, tenue);
}
function pushMaster() {
  if (V.selKind === 'mst') { pushElegir(PUSH.antesMst != null ? PUSH.antesMst : 0); return; }
  PUSH.antesMst = pushIdxSel();
  pushElegir(pushCanales().length - 1);
  pushAvisar(T('MÁSTER'));
}

/* ---------- el navegador ---------- */
const pushNavPor = (tabla, f) => Object.keys(tabla).filter(f || (() => true))
  .sort((a, b) => tabla[a].n.localeCompare(tabla[b].n, 'es', { sensitivity: 'base' }));
function pushNavClases() {
  const fx = pushNavPor(DEVICES, k => !esModulador(k) && !esAnalizador(k) && !esGenerador(k) && !esRack(k));
  const conocidas = NAV_FX_CATS.map(x => x[0]);
  const insts = pushNavPor(INSTS);
  return {
    efectos: NAV_FX_CATS.concat([['otros', 'Otros']])
      .map(([c, n]) => ({ n, items: fx.filter(k => c === 'otros' ? !conocidas.includes(DEVICES[k].cat) : DEVICES[k].cat === c) }))
      .filter(g => g.items.length),
    sint: { n: 'Sintetizadores', items: insts.filter(k => familiaDev(k) !== 'drum' && familiaDev(k) !== 'plug') },
    drum: { n: 'Cajas de Ritmo', items: insts.filter(k => familiaDev(k) === 'drum') },
    mfx: { n: 'Dispositivos MIDI', items: pushNavPor(MIDIFX) },
    ana: { n: 'Analizadores', items: pushNavPor(DEVICES, esAnalizador) },
    mod: { n: 'Moduladores', items: pushNavPor(DEVICES, esModulador) },
    gen: { n: 'Generadores', items: pushNavPor(DEVICES, esGenerador) }
  };
}
function pushNavCats(modo, c, bd) {
  if (modo === 'pista') return pushNavCatsPista();
  const L = pushNavClases();
  if (modo === 'add') {
    const midi = c.kind === 'trk' && c.t.type === 'midi';
    /* Y las muestras y los audios (PUSH · el navegador: escuchar, buscar…). */
    const cs = [].concat(midi ? [L.sint, L.drum, L.mfx] : [], [L.ana], L.efectos, [L.mod, L.gen]).filter(g => g.items.length);
    return pushNavBuscar(cs.concat(c.kind === 'trk' ? pushNavCatsAudio() : []), modo);
  }
  const k = bd.dev.type;
  if (INSTS[k]) return [L.sint, L.drum];
  if (MIDIFX[k]) return [L.mfx];
  const f = chFamilia(k);
  return pushNavBuscar(f === 'mod' ? [L.mod] : f === 'ana' ? [L.ana] : f === 'gen' ? [L.gen] : L.efectos, modo);
}
const pushNavItem = nav => { const c = nav.cats[nav.ci]; return c ? c.items[nav.ii] || null : null; };
/* Los presets del dispositivo que se mira: primero, sin preset. */
function pushNavPresets(nav) {
  const k = pushNavItem(nav); if (!k) return [null];
  if (nav._pk === k && nav._ps) return nav._ps;
  if (pushNavEsAudio(k) || pushNavEsPista(k)) { nav._pk = k; nav._ps = pushNavInstsPista(k); return nav._ps; }
  const l = presetOrdenar(k, presetsUsuario(k).map(p => Object.assign({ tuyo: 1 }, p)).concat(presetsFab(k)));
  nav._pk = k; nav._ps = [null].concat(l);
  return nav._ps;
}
/* LAS CATEGORÍAS DE LOS PRESETS (12-dic-2026). Lord Labsubs: «¿puedes hacer
   que las categorías de presets se vean también en Push?». Cuando el
   dispositivo tiene presets para el acordeón de la pantalla (`presetEnAcordeon`:
   al menos trece y dos categorías), el navegador enseña cuatro listas en vez
   de tres: clase (encoders 1–2), dispositivo (3–4), categoría (5–6) y preset
   (7–8), que es sólo el de la categoría elegida. Sale de la misma lista de
   `pushNavPresets`, que ya viene ordenada por categoría: cada categoría es un
   tramo [cat, desde, hasta) de ella, y el primer puesto —sin preset— va con
   la primera. El preset sigue siendo `nav.pi` sobre la lista entera: girando
   el preset se pasa de una categoría a la siguiente, y girando la categoría
   se salta al primero de la otra. */
function pushNavPreCats(nav) {
  const ps = pushNavPresets(nav);
  if (nav._qk === ps) return nav._qs;
  const k = pushNavItem(nav);
  let qs = null;
  if (k && ps.length > 1 && !pushNavEsAudio(k) && !pushNavEsPista(k)) {
    const g = presetPorCat(k, ps.slice(1));
    if (presetEnAcordeon(g)) {
      let i = 1;
      qs = g.map(([c, l]) => { const q = [c, i, i + l.length]; i += l.length; return q; });
      qs[0][1] = 0;
    }
  }
  nav._qk = ps; nav._qs = qs;
  return qs;
}
const pushNavCatDe = (qs, pi) => Math.max(0, qs.findIndex(q => pi < q[2]));
function pushNavAbrir(modo) {
  if (PUSH.paso === 'nav' && PUSH.nav && PUSH.nav.modo === modo) { pushNavCerrar(); return; }
  const c = curChannel(); if (!c) return;
  const bd = modo === 'pista' ? null : pushDevActual();
  if (modo === 'swap' && !bd) { pushAvisar(T('Sin dispositivos')); return; }
  const cats = pushNavCats(modo, c, bd); if (!cats.length) return;
  const nav = { modo, cats, ci: 0, ii: 0, pi: 0 };
  if (modo === 'swap') {
    cats.forEach((g, i) => { const j = g.items.indexOf(bd.dev.type); if (j >= 0) { nav.ci = i; nav.ii = j; } });
    const n = bd.dev.pre && bd.dev.pre.n, j = n ? pushNavPresets(nav).findIndex(p => p && p.n === n) : -1;
    if (j > 0) nav.pi = j;
  }
  pushSoltarNotas();
  PUSH.nav = nav; PUSH.paso = 'nav';
  pushAvisar(modo === 'pista' ? T('Pista nueva') : T(modo === 'add' ? 'Añadir a' : 'Cambiar') + ' ' + (modo === 'add' ? c.name : bd.meta.n));
}
function pushNavCerrar() { if (PUSH.nav && PUSH.nav.oir) navParar(); PUSH.paso = null; PUSH.nav = null; }
function pushNavMover(que, d) {
  const nav = PUSH.nav; if (!nav || !d) return;
  if (que === 'ci') { nav.ci = clamp(nav.ci + d, 0, nav.cats.length - 1); nav.ii = 0; nav.pi = 0; }
  else if (que === 'ii') { const g = nav.cats[nav.ci]; nav.ii = clamp(nav.ii + d, 0, g.items.length - 1); nav.pi = 0; }
  else if (que === 'qi') {
    const qs = pushNavPreCats(nav); if (!qs) return;
    const q0 = pushNavCatDe(qs, nav.pi), q = clamp(q0 + d, 0, qs.length - 1);
    if (q === q0) return;
    nav.pi = q === 0 ? 1 : qs[q][1];
    pushAvisar(presetCatRotulo(qs[q][0]));
  }
  else nav.pi = clamp(nav.pi + d, 0, pushNavPresets(nav).length - 1);
  pushNavOir();
}
function pushNavGirar(i, n) {
  const qs = PUSH.nav && pushNavPreCats(PUSH.nav);
  const que = i < 2 ? 'ci' : qs ? (i < 4 ? 'ii' : i < 6 ? 'qi' : 'pi') : i < 5 ? 'ii' : 'pi';
  const p = pushMuescas(i, n, 4); if (!p) return;
  if (PUSH.mayus && que !== 'ci' && que !== 'qi') pushNavLetra(que, Math.sign(p)); else pushNavMover(que, p);
}
async function pushNavCargar() {
  const nav = PUSH.nav; if (!nav) return;
  const k = pushNavItem(nav), pre = pushNavPresets(nav)[nav.pi] || null, c = curChannel();
  if (!k || !c) return;
  if (await pushNavCargarMas(nav, k, pre, c)) return;          // una muestra, un audio o una pista nueva
  const bd = pushDevActual();
  if (nav.modo === 'add') {
    const tabla = INSTS[k] ? 'inst' : MIDIFX[k] ? 'mfx' : 'fx';
    if (tabla !== 'fx' && !(c.kind === 'trk' && c.t.type === 'midi')) {
      pushAvisar(T(tabla === 'inst' ? 'Los instrumentos van en pistas MIDI' : 'Los dispositivos MIDI van en pistas MIDI')); return;
    }
    const li = tabla === 'mfx' ? (c.t.midiChain || []) : c.t.chain || [];
    const j = bd ? li.indexOf(bd.dev) : -1, pos = tabla === 'inst' ? null : j >= 0 ? j + 1 : null;
    const idx = c.kind === 'mst' ? -1 : c.kind === 'ret' ? -10 - (V.selRet | 0) : V.selTrack;
    const d = pre ? Object.assign({ k: 'preset', t: k }, pre.fab ? { f: pre.i } : { u: pre.ruta }) : { k: tabla, t: k };
    const antes = tabla === 'inst' ? c.t.inst : null, n0 = li.length;
    await dropPayload(d, idx, 0, pos);
    const nuevo = tabla === 'inst' ? (c.t.inst !== antes ? c.t.inst : null)
      : (tabla === 'mfx' ? (c.t.midiChain || []) : c.t.chain).length > n0 ? (tabla === 'mfx' ? c.t.midiChain : c.t.chain)[pos != null ? pos : n0] : null;
    if (!nuevo) return;
    pushNavCerrar();
    PUSH.enc = 'dev'; PUSH.dev.id = nuevo.id; PUSH.dev.pag = 0;
    const ds = mcuDispositivos(pushCanalDev()), q = ds.findIndex(x => x.dev === nuevo);
    if (q >= 0) PUSH.dev.lista0 = q - (q % PUSH_N);
    pushAvisar(presetFicha(k).n + (pre ? ' · ' + presetNombre(pre) : '') + ' → ' + c.name);
    return;
  }
  if (!bd) return;
  const dev = bd.dev, t = c.t;
  if (k === dev.type) { presetAplicar(dev, c, pre, true); pushAvisar(presetFicha(k).n + ' · ' + (pre ? presetNombre(pre) : T('Valores iniciales'))); return; }
  const nuevo = pre ? presetNuevoDev(k, pre, c) : newDevice(k);
  if (!nuevo) { pushAvisar(T('Este preset no se puede leer')); return; }
  H.push();
  chHeredar(dev, nuevo);
  {
    const w = devDonde(t, dev);
    if (!w) return;
    if (w.lista) w.lista[w.i] = nuevo; else w.canal.inst = nuevo;
  }
  autoPodar(t);
  if (!MIDIFX[k]) E.rehacerCadenas();
  renderAll();
  if (t.inst === nuevo) spsAlInsertar(nuevo);
  PUSH.dev.id = nuevo.id;
  pushAvisar(presetFicha(dev.type).n + ' → ' + presetFicha(k).n + (pre ? ' · ' + presetNombre(pre) : ''));
}
/* La pantalla del navegador: las tres listas. `col` es la de `pushPantallaModelo`. */
function pushNavModelo(m, N) {
  if (PUSH.paso !== 'nav' || !PUSH.nav) return false;
  const nav = PUSH.nav, c = curChannel(), bd = pushDevActual();
  m.izq = pushNavTitulo(nav) + (nav.modo === 'pista' ? '' : ' · ' + (nav.modo === 'add' ? (c ? (c.kind === 'mst' ? T('MÁSTER') : c.name) : '') : bd ? bd.meta.n : ''));
  m.der = nav.modo === 'add' && bd ? T('detrás de') + ' ' + bd.meta.n : '';
  m.arriba[PUSH_N - 1] = { t: T(nav.modo === 'swap' ? 'CARGAR' : 'AÑADIR'), sel: true, col: N.ambar };
  if (nav.modo === 'add') m.arriba[PUSH_N - 2] = { t: T('ESCUCHAR'), sel: !!nav.oir, col: N.verde };
  const k = pushNavItem(nav), puesto = nav.modo === 'swap' && bd ? bd.dev.type : null;
  const ps = pushNavPresets(nav), qs = pushNavPreCats(nav), bD = qs ? 4 : 5;
  const tq = (a, b) => { for (let i = a; i < b; i++) if (PUSH.toque[i]) return true; return false; };
  m.listas = [
    { a: 0, b: 2, items: nav.cats.map(g => T(g.n)), sel: nav.ci, toque: tq(0, 2) },
    { a: 2, b: bD, items: nav.cats[nav.ci].items.map(x => (x === puesto ? '● ' : '') + pushNavNom(x)), sel: nav.ii, toque: tq(2, bD), col: k && !pushNavEsAudio(k) && !pushNavEsPista(k) ? pushColFam(k) : null }
  ];
  if (qs) {
    const q = pushNavCatDe(qs, nav.pi), d0 = qs[q][1], d1 = qs[q][2];
    m.listas.push({ a: 4, b: 6, items: qs.map(x => presetCatRotulo(x[0])), sel: q, toque: tq(4, 6) },
      { a: 6, b: 8, items: ps.slice(d0, d1).map(pushNavPreNom), sel: nav.pi - d0, toque: tq(6, 8) });
  } else m.listas.push({ a: 5, b: 8, items: ps.map(pushNavPreNom), sel: nav.pi, toque: tq(5, 8) });
  return true;
}
function pushListasDibujar(g, m, N, cw, y0, y1) {
  const filas = 5, fh = Math.floor((y1 - y0 - 4) / filas);
  m.listas.forEach(L => {
    const x0 = L.a * cw + 4, w = (L.b - L.a) * cw - 8;
    g.fillStyle = N.fondo; g.fillRect(L.a * cw + 1, y0, (L.b - L.a) * cw - 1, y1 - y0);
    if (L.toque) { g.fillStyle = N.panel; g.fillRect(x0 - 2, y0, w + 4, y1 - y0); }
    const desde = clamp(L.sel - 2, 0, Math.max(0, L.items.length - filas));
    g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let r = 0; r < filas; r++) {
      const i = desde + r; if (i >= L.items.length) break;
      const y = y0 + 2 + r * fh, sel = i === L.sel;
      if (sel) { g.fillStyle = L.col || N.ambar; g.fillRect(x0, y, w, fh - 2); }
      g.font = (sel ? '600 ' : '') + '13px ' + N.sans;
      g.fillStyle = sel ? N.fondo : N.tintaDim;
      g.fillText(pushRecortar(g, L.items[i], w - 12), x0 + 6, y + (fh - 2) / 2);
    }
    if (L.items.length > filas) {
      const f = L.items.length > 1 ? L.sel / (L.items.length - 1) : 0;
      g.fillStyle = N.surco; g.fillRect(x0 + w - 3, y0 + 2, 2, filas * fh - 2);
      g.fillStyle = N.tinta; g.fillRect(x0 + w - 3, y0 + 2 + f * (filas * fh - 14), 2, 12);
    }
  });
}

})(); // ── fin de los nombres propios
