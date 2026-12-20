/* ============================================================================
   VCA · la interfaz
   Un VCA tiene tira en el mezclador —entre los retornos y el máster— y fila
   en el arreglo, DEBAJO de las pistas: una cabecera con su nombre, M, S y su
   fader, y al lado el carril de su volumen, que es lo único que se automatiza
   en él. La tira no lleva paneo, envíos, entrada, salida, cadena ni armar —un
   control que no tiene sentido en un canal no se dibuja— y tampoco medidor:
   no hay audio que medir, y uno inventado —el mayor de sus canales, como
   hacen algunos— diría algo que no pasa en ningún nodo.
   Quién lo sigue se elige con el botón derecho, como los grupos: «VCA ▸» en
   la cabecera y en la tira de cada canal, y con varias pistas seleccionadas
   «Controlar con un VCA nuevo». Cada canal que sigue VCA lleva una raya de su
   color y, en la escala de su fader, una marca con el nivel que de verdad
   lleva —su fader más el de sus VCA— cuando no es el del fader.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { vcaUnir, vcaSacar, nuevoVca, nuevoVcaDesdeSeleccion, itemsVca, vcaEliminar, vcaFundir, vcaMarca, vcaRaya, vcaTira, vcaCabecera, vcaCarril });
Object.defineProperties(globalThis, { VCA_H: { get: () => VCA_H, enumerable: true, configurable: true }, vcaArrAlto: { get: () => vcaArrAlto, enumerable: true, configurable: true }, vcaY: { get: () => vcaY, enumerable: true, configurable: true }, vcaPunto: { get: () => vcaPunto, enumerable: true, configurable: true } });
const VCA_H = 50;                      // alto de la fila de un VCA en el arreglo (lo de TP_H)
const vcaArrAlto = () => (P.vcas || []).length * VCA_H;
const vcaY = k => trackY(P.tracks.length) + k * VCA_H;
function vcaUnir(t, v) { t.vcas = t.vcas || []; if (!t.vcas.includes(v.id)) t.vcas.push(v.id); }
function vcaSacar(t, v) {
  if (!Array.isArray(t.vcas)) return;
  t.vcas = t.vcas.filter(id => id !== v.id);
  if (!t.vcas.length) delete t.vcas;
}
/* Un VCA nuevo, con los canales que se le den (pueden ser ninguno). Un paso
   de deshacer. */
function nuevoVca(canales, nombre) {
  canales = (canales || []).filter(t => t && t !== P.master && !esVca(t));
  H.push();
  P.vcas = P.vcas || [];
  const v = newVca(nombre || 'VCA ' + (P.vcas.length + 1), P.vcas.length);
  P.vcas.push(v);
  canales.forEach(t => vcaUnir(t, v));
  E.rehacer(); renderAll();          // UN CAMBIO, SU PISTA: sólo los canales que lo siguen
  toast(canales.length ? T('VCA creado con {n} canal(es)').replace('{n}', canales.length)
    : T('VCA creado · añade canales con el botón derecho en su cabecera o en la de cada pista'), 4000);
  return v;
}
/* ⌥V y el menú Nueva pista: con varias pistas seleccionadas, las mete dentro. */
function nuevoVcaDesdeSeleccion() {
  const sel = (V.selKind === 'trk' && V.pistasSel.size > 1) ? pistasSeleccionadas() : [];
  return nuevoVca(sel);
}
/* Meter o sacar varios canales de un VCA: si todos lo siguen, salen; si no,
   entran todos. */
function vcaConmutar(canales, v) {
  H.push();
  const todos = canales.every(t => (t.vcas || []).includes(v.id));
  canales.forEach(t => todos ? vcaSacar(t, v) : vcaUnir(t, v));
  E.rehacer(); renderAll();
}
const vcaPunto = c => '<span class="cdot" style="background:' + colPista(c) + '"></span>';
/* El submenú «VCA ▸» de un canal o de una selección. Los nombres de los VCA
   son del usuario: no pasan por el diccionario. */
function itemsVca(canales) {
  const it = (P.vcas || []).map(v => {
    const n = canales.filter(t => (t.vcas || []).includes(v.id)).length;
    return [vcaPunto(v.color) + mcpEsc(v.name) + (n === canales.length ? '  ✓' : n ? '  –' : ''), () => vcaConmutar(canales, v), null, null, 1];
  });
  if (it.length) it.push('-');
  it.push([T(canales.length > 1 ? 'Controlar con un VCA nuevo' : 'Nuevo VCA con este canal'), () => nuevoVca(canales), null, null, 1]);
  return it;
}
/* Los canales que puede seguir un VCA, con los suyos marcados. */
function vcaItemsCanales(v) {
  const cs = (P.tracks || []).concat(P.returns || []);
  if (!cs.length) return [T('(no hay canales)')];
  return cs.map(t => [vcaPunto(t.color) + mcpEsc(t.name) + ((t.vcas || []).includes(v.id) ? '  ✓' : ''), () => vcaConmutar([t], v), null, null, 1]);
}
function vcaMenu(e, v) {
  menu(e, [
    ['Renombrar…', async () => { const x = await pedirTexto(T('Nombre del VCA'), v.name); if (x) { H.push(); v.name = x; renderAll(); } }],
    ['Color', null, null, () => itemsColor([v])],
    ['Canales', null, null, () => vcaItemsCanales(v)],
    '-',
    ['Eliminar el VCA…', () => vcaEliminar(v)]
  ]);
}

/* ---------- eliminar: soltar o fundir ----------
   SOLTAR deja a sus canales con su fader, así que suenan distinto si el VCA no
   estaba a 0 dB. FUNDIR suma su nivel al fader de cada canal y su
   automatización al carril de volumen de cada uno, y suena igual: los dos
   carriles son rectas en dB entre sus puntos, así que su suma es otra recta
   entre los puntos de los dos, exacta. Sin nada que fundir no se pregunta. */
function vcaEliminar(v) {
  const ms = vcaMiembros(v);
  const hayAuto = !!(v.auto && v.auto.vol && v.auto.vol.length);
  const quitar = modo => {
    closeModal();
    H.push();
    if (modo === 'fundir') vcaFundir(v, ms);
    ms.forEach(t => vcaSacar(t, v));
    const k = P.vcas.indexOf(v);
    if (k >= 0) P.vcas.splice(k, 1);
    if (V.selKind === 'vca') { V.selKind = 'trk'; V.selTrack = clamp(V.selTrack, 0, Math.max(0, P.tracks.length - 1)); }
    E.rehacer(); renderAll();
  };
  if (!ms.length || (Math.abs(+v.vol || 0) < 1e-9 && !hayAuto)) { quitar('soltar'); return; }
  modal(T('Eliminar el VCA') + ' «<span translate="no">' + mcpEsc(v.name) + '</span>»',
    '<p>' + T('Fundir lleva su nivel —y su automatización— al fader de cada canal, y la mezcla suena igual. Soltar deja cada canal con su fader.') + '</p>',
    [['Fundir en los canales', () => quitar('fundir'), true], ['Soltar', () => quitar('soltar')]]);
}
function vcaFundir(v, ms) {
  const pv = (v.auto && v.auto.vol) || [], dv = +v.vol || 0;
  ms.forEach(t => {
    const vol0 = +t.vol || 0, pt = (t.auto && t.auto.vol) || [];
    t.vol = clamp(vol0 + dv, MTR_BOT, MTR_TOP);
    if (!pv.length && !pt.length) return;
    /* Con carril en uno de los dos: los puntos de los dos, y en cada uno la
       suma de lo que vale cada carril ahí —un carril vacío vale su fader—. */
    const bs = [...new Set(pv.map(p => p.b).concat(pt.map(p => p.b)))].sort((a, b) => a - b);
    const en = (pts, b, fijo) => pts.length ? autoValorEn(pts, b) : fijo;
    t.auto = t.auto || {};
    t.auto.vol = bs.map(b => ({ b, v: clamp(en(pt, b, vol0) + en(pv, b, dv), MTR_BOT, MTR_TOP) }));
  });
}

/* ---------- lo que se ve ---------- */
/* Enseñar un nivel del VCA sin escribirlo —lo que hace su carril sonando— en
   sus dos faders, y la marca de cada canal que lo sigue. */
function vcaVer(v, db) {
  v._verDb = +db || 0;
  const n = meterNorm(v._verDb), tx = v._verDb.toFixed(1);
  const pon = (e, s2) => { if (e && e.textContent !== s2) e.textContent = s2; };
  const th = v._faderTh, st = v._faderStrip;
  if (th && th.el && th.el.isConnected) { rangoVer(th.el, n); pon(th.tx, tx); }
  if (st && st.el && st.el.isConnected) { rangoVer(st.el, n); pon(st.tx, tx + ' dB'); }
  vcaMiembros(v).forEach(vcaMarca);
}
/* La marca del nivel efectivo en la escala del fader de un canal: su fader más
   el de cada VCA que sigue, en lo que ENSEÑA cada uno. Escondida si coincide
   con el fader —un VCA a 0 dB no dice nada— o si no sigue ninguno. */
function vcaMarca(t) {
  const m = t && t._vcaMarca;
  if (!m) return;
  const vs = vcasDe(P, t);
  const propio = t._verDb != null ? t._verDb : (+t.vol || 0);
  let db = propio;
  vs.forEach(v => { db += v._verDb != null ? v._verDb : (+v.vol || 0); });
  const ver = vs.length && Math.abs(db - propio) >= 0.05;
  const d = ver ? '' : 'none';
  if (m.style.display !== d) m.style.display = d;
  if (!ver) return;
  const b = (meterNorm(clamp(db, MTR_BOT, MTR_TOP)) * 100).toFixed(2) + '%';
  if (m.style.bottom !== b) m.style.bottom = b;
  const tt = T('Nivel con los VCA') + ': ' + db.toFixed(1) + ' dB';
  if (m.title !== tt) m.title = tt;
}
/* La raya de los VCA que sigue un canal: un tramo por VCA, en su color. */
function vcaRaya(t) {
  const vs = vcasDe(P, t);
  if (!vs.length) return null;
  const r = el('div', 'vcar');
  vs.forEach(v => { const i = el('i'); i.style.background = colPista(v.color); r.appendChild(i); });
  r.title = 'VCA: ' + vs.map(v => v.name).join(', ');
  r.setAttribute('translate', 'no');
  return r;
}
/* El fader de un VCA, en la cabecera o en la tira: mismo gesto que el de una
   pista —se graba como automatización, doble clic a 0 dB—. */
function vcaFader(v, fd, tx, sufijo) {
  fd.min = 0; fd.max = 1; fd.step = 0.0005; fd.value = meterNorm(v.vol || 0);
  fd.title = T('Volumen del VCA · doble clic para 0 dB');
  fd.onpointerdown = () => H.push();
  fd.oninput = e => arecToca(v, 'vol', () => {
    v.vol = clamp(meterDb(+e.target.value), MTR_BOT, MTR_TOP);
    E.applyMix(); vcaVer(v, v.vol);
  });
  restaurable(fd, 0, x => { H.push(); arecToca(v, 'vol', () => { v.vol = x; E.applyMix(); }); vcaVer(v, v.vol); });
  if (tx) tx.textContent = (v.vol || 0).toFixed(1) + (sufijo || '');
}
/* M y S: el mute calla a sus canales y el solo los pone en solo. ⇧ + S, el
   solo exclusivo, como en cualquier canal. */
function vcaBotones(v, row) {
  const mb = (lbl, cls, on, fn, que) => {
    const b = el('button', 'mb ' + cls + (on ? ' on' : ''), lbl);
    b.onclick = fn;
    mapRegistrar(b, 'boton|' + v.id + '|' + que, null);
    row.appendChild(b);
    return b;
  };
  mb('M', 'm', v.mute, () => { H.push(); v.mute = !v.mute; E.applyMix(); renderAll(); }, 'mute').title = T('Silenciar los canales del VCA');
  mb('S', 's', v.solo, e => {
    if (e.shiftKey) { soloExclusivo(v); return; }
    H.push(); v.solo = !v.solo; E.applyMix(); renderAll();
  }, 'solo').title = T('Solo de los canales del VCA') + ' · ' + T(SOLO_EXCL_AYUDA);
}
/* La tira del mezclador. Mismas secciones que las demás, para que todas las
   tiras alineen: lo que el VCA no tiene va en hueco. */
function vcaTira(v, k) {
  const sel = V.selKind === 'vca' && V.selVca === k;
  const s = el('div', 'strip vca' + (sel ? ' sel' : '') + (mcuEnBanco(v) ? ' mcu' : '') + (pushEnBanco(v) ? ' push' : ''));
  const pick = () => selectChannel('vca', k);
  s.addEventListener('mousedown', e => {
    if (e.target.closest('input,button,.knob,.rst,.vmb')) return;
    if (gestoMenu(e)) { pick(); return; }
    if (e.button === 0 && e.target.closest('.nm2')) {
      const ahora = performance.now(), u = MIX_NOMBRE_ULT;
      MIX_NOMBRE_ULT = { id: v.id, t: ahora };
      if (u && u.id === v.id && ahora - u.t < 400) { MIX_NOMBRE_ULT = null; e.preventDefault(); renombrarTira(nm, v); return; }
    }
    pick();
  });
  s.oncontextmenu = e => { e.preventDefault(); vcaMenu(e, v); };
  const top = el('div', 'top'); top.style.background = colPista(v.color);
  if (v.color) { s.classList.add('tinta'); s.style.setProperty('--pc', colPista(v.color)); }   // TIRAS DEL COLOR DE LA PISTA
  const nm = elx('div', 'nm2', escHtml(v.name));
  nm.title = v.name + ' · ' + T('doble clic para renombrar');
  s.append(top, nm);
  /* Donde las pistas llevan su cadena, el VCA lleva sus canales: pulsar uno
     lo elige. */
  const chain = el('div', 'chain');
  const ms = vcaMiembros(v);
  ms.forEach(t => {
    const c = elx('div', 'vmb', escHtml(t.name));
    c.style.setProperty('--vc', colPista(t.color));
    c.title = t.name + ' · ' + T('clic para elegirlo');
    c.onclick = () => { const i = P.tracks.indexOf(t); if (i >= 0) selectChannel('trk', i); else selectChannel('ret', P.returns.indexOf(t)); };
    chain.appendChild(c);
  });
  if (!ms.length) { const g = el('div', 'ghost'); g.style.height = '100%'; g.textContent = T('SIN CANALES'); chain.appendChild(g); }
  s.appendChild(chain);
  const sd = el('div', 'sends'); { const g = el('div', 'ghost'); g.style.height = '100%'; g.textContent = 'VCA'; sd.appendChild(g); }
  s.appendChild(sd);
  const io = el('div', 'io');
  io.appendChild(el('div', 'lbl', 'CANALES'));
  const bc = el('button', 'fila', ms.length + ' ▾');
  bc.title = T('Qué canales sigue este VCA');
  bc.onclick = e => { e.stopPropagation(); menu(e, vcaItemsCanales(v)); };
  io.appendChild(bc);
  s.appendChild(io);
  // el fader y su escala; el medidor va en hueco, para que todo alinee
  const fz = el('div', 'fz');
  const fd = el('input'); fd.type = 'range'; fd.className = 'vfader';
  const meter = el('div', 'vmeter vacio', '<span class="c"></span><span class="c"></span>');
  const tks = el('div', 'mtks');
  MTR_TICKS.forEach(db => {
    const may = MTR_TICKS_MAY.indexOf(db) >= 0;
    const tk = el('div', 'tk' + (db === 0 ? ' zero' : '') + (may ? ' mayor' : ''), may ? `<b>${db > 0 ? '+' + db : db}</b>` : '');
    tk.style.bottom = (meterNorm(db) * 100) + '%';
    tks.appendChild(tk);
  });
  fz.append(faderCaja(fd), meter, tks);
  const pk = el('div', 'pk', ''); pk.style.visibility = 'hidden';
  s.append(fz, pk);
  const bot = el('div', 'bot');
  const hueco = el('div', 'kbhueco'); bot.appendChild(hueco);
  const row = el('div', 'row'); vcaBotones(v, row); bot.appendChild(row);
  const vtx = el('div', 'val', '');
  bot.appendChild(vtx);
  s.appendChild(bot);
  vcaFader(v, fd, vtx, ' dB');
  mapRegistrar(fd, 'param|' + v.id + '|vol', x => vcaVer(v, x));
  v._faderStrip = { el: fd, tx: vtx };
  return s;
}
/* La cabecera del arreglo: la tarjeta de la de transposición, con M, S y el
   fader. No es `.th`: nada que cuente cabeceras de pista tiene que verla. */
function vcaCabecera(v, k) {
  const sel = V.selKind === 'vca' && V.selVca === k;
  const d = el('div', 'vch' + (sel ? ' sel' : ''));
  d.style.height = VCA_H + 'px';
  d.innerHTML = `<div class="cc" style="background:${colPista(v.color)}"></div>
    <div class="r1"><span class="vtag">VCA</span><input class="nm"></div>
    <div class="r2"><span class="fdcaja fdh"><i class="fdluz"></i><input type="range" class="fader"></span><span class="db"></span></div>`;
  const nm = d.querySelector('.nm');
  nm.value = v.name; nm.setAttribute('translate', 'no');
  nm.onchange = e => { H.push(); v.name = e.target.value || v.name; renderAll(); };
  vcaBotones(v, d.querySelector('.r1'));
  const fd = faderVivo(d.querySelector('.fader')), tx = d.querySelector('.db');
  vcaFader(v, fd, tx, '');
  v._faderTh = { el: fd, tx };
  autoVerRegistrar(fd, 'param|' + v.id + '|vol', x => vcaVer(v, x));
  d.onpointerdown = e => {
    if (e.target.closest('input,button,select')) return;
    if (gestoMenu(e)) return;
    selectChannel('vca', k);
  };
  d.oncontextmenu = e => { e.preventDefault(); selectChannel('vca', k); vcaMenu(e, v); };
  d.title = T('VCA · su carril, a la derecha, es el de su volumen');
  return d;
}
/* Su carril: el de automatización de siempre, con el volumen fijo. */
function vcaCarril(lanes, v, k, W) {
  v.autoView = 'vol';
  const bx = construirCarrilAuto(v, -1, vcaY(k) + 1, W);
  bx.classList.add('vcalane');
  bx.style.height = (VCA_H - 2) + 'px';
  lanes.appendChild(bx);
}

})(); // ── fin de los nombres propios
