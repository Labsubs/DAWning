/* ============================ VENTANAS DE EFECTO ============================
   25-dic-2026. Labsubs: «¿Podría abrir la interfaz de los plugins AU/VST/CLAP
   simplemente haciendo clic en el efecto correspondiente de la sección central
   […]? ¿Se podría aplicar a los propios efectos internos? Que abra una ventana
   flotante de, por ejemplo, EQLin, Vamp o cualquier otro efecto propio». Y al
   ver la de DUSKing, para DAWning: «vamos a probarlo, sí».

   Un clic en una ficha —de la columna de DUSKing o de una tira del mezclador de
   DAWning— abre SU ventana: la del propio plugin, si es un AU, un VST o un CLAP
   que está cargado, y si no, una ventana flotante de la página con el panel de
   siempre. En DAWning, también los instrumentos y los dispositivos MIDI; y desde
   la vista Dispositivos, con el botón derecho, cualquiera, incluso uno de dentro
   de una Cadena.

   · EL PANEL ESTÁ EN UN SOLO SITIO. Los paneles buscan sus lienzos por el id del
     dispositivo y cada mando se apunta al mapeo por su destino, así que el mismo
     no puede estar dos veces en la página: con su ventana abierta, en la vista
     Dispositivos queda su cabecera y «Está en su ventana» (`hueco`).
   · SE HACEN CON LO DE SIEMPRE: `renderChain.paneles`, con su canal puesto
     (`curChannel.con`), y se rehacen al final de cada `renderChain()`, que es a
     donde llama todo lo que cambia la forma de un panel. Por eso abrir y cerrar
     no es más que eso: apuntarlo y llamar a `renderChain()`.
   · SON DE SU DISPOSITIVO y no de lo que esté elegido: se quedan abiertas al
     elegir otro tema, puede haber varias, y se van solas cuando su dispositivo
     deja de estar (se quita, se quita su tema, se abre otro disco).
   · No se guardan con el proyecto. Dentro de la sesión, la que se ha movido
     vuelve a salir donde se dejó.
   · SIEMPRE EN LA VENTANA PRINCIPAL, también con el mezclador en la suya: los
     paneles buscan sus lienzos en `document`.
   · LAS INTERFACES LARGAS, EN DOS FILAS (Labsubs, el mismo día: «En instrumentos
     cuya interfaz es muy larga […] que en la ventana la interfaz se divida en dos
     filas»). Lo decide lo que mide el panel y no lo que mide la pantalla: un
     dispositivo sale siempre igual. En la vista Dispositivos, una sola fila. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const ABIERTAS = [];                     // { id, caja, barra, cuerpo }: la última, la de delante
const SITIO = new Map();                 // dónde se dejó cada una, si se ha movido: id → [x, y]
const MARGEN = 8, Z = 70, Z_TOPE = 95;   // por encima de la página; por debajo de los modales (100) y los menús (150)
const LARGO = 1400, FULLHD = 1920 - 2 * MARGEN - 18;     // desde qué ancho va un panel en dos filas, y lo que cabe en una pantalla de 1920

/* El dispositivo, esté donde esté, y su canal como lo da `curChannel()`; null si
   ya no está. */
function sitioDe(id) {
  let d = devPorId(P.master, id);
  if (d) return { d, c: { t: P.master, chain: P.master.chain, kind: 'mst', name: 'MÁSTER', devs: () => E.masterDevs } };
  for (const [l, kind] of [[P.tracks, 'trk'], [P.returns, 'ret']]) for (const t of l || []) if ((d = devPorId(t, id)))
    return { d, c: { t, chain: t.chain, kind, name: t.name, devs: () => (E.nodes.get(t.id) || {}).devs } };
  return null;
}
const rotulo = c => c.kind === 'mst' ? T('Máster') : DUSK && c.kind === 'ret' ? T('Escucha') : (DUSK ? P.tracks.indexOf(c.t) + 1 + ' · ' : '') + c.t.name;
const esPlugin = d => d.type === 'plugin' || d.type === 'plugininst';
/* La vista Dispositivos con ellas, o sólo ellas si en DAWning hay otra pestaña delante. */
const repinta = () => { if (DUSK || V.pane === 'ch') renderChain(); else renderChain.sueltas(); };
const congelada = c => c.kind === 'trk' && !DUSK && congActiva(c.t);
const color = c => c.kind === 'trk' ? colPista(c.t.color) : c.kind === 'mst' ? 'var(--amber)' : 'var(--n7)';
const de = id => ABIERTAS.find(v => v.id === id);

function colocar(v, x, y) {
  const w = v.caja.offsetWidth, h = v.caja.offsetHeight;
  x = Math.round(clamp(x, MARGEN, Math.max(MARGEN, innerWidth - w - MARGEN)));
  y = Math.round(clamp(y, MARGEN, Math.max(MARGEN, innerHeight - h - MARGEN)));
  v.caja.style.left = x + 'px'; v.caja.style.top = y + 'px'; v.sitio = [x, y];
}
/* La primera vez: a la derecha de la ficha. Si ahí no cabe taparía la columna, y
   con ella el siguiente efecto que se quiera abrir: entonces, abajo del todo.
   En el mezclador (`r.bajo`), al lado de su tira y por debajo de las fichas de
   todas, por lo mismo. Desde la vista Dispositivos (sin `r`), encima de ella. */
function primera(v, r) {
  const w = v.caja.offsetWidth, h = v.caja.offsetHeight, n = (ABIERTAS.length - 1) % 6 * 26;
  if (r && r.bajo) return [r.right + 10 + w <= innerWidth - MARGEN ? r.right + 10 + n : r.left - 10 - w >= MARGEN ? r.left - 10 - w - n : (innerWidth - w) / 2 + n, r.bajo + 8 + n];
  if (r && r.right + 12 + w <= innerWidth - MARGEN) return [Math.min(r.right + 12 + n, innerWidth - MARGEN - w), r.top - 14 + n];
  const abajo = !r && $(DUSK ? '#dkAbajo' : '#detail'), t = abajo ? abajo.getBoundingClientRect().top - MARGEN - h - n : 0;
  return [(innerWidth - w) / 2 + n, t >= MARGEN ? t : innerHeight - MARGEN - h - n];
}
const orden = () => ABIERTAS.forEach((v, i) => { v.caja.style.zIndex = Math.min(Z + i, Z_TOPE); });
function delante(v) {
  const i = ABIERTAS.indexOf(v);
  if (i >= 0 && i < ABIERTAS.length - 1) { ABIERTAS.push(ABIERTAS.splice(i, 1)[0]); orden(); }
}

function nueva(id) {
  const v = { id }, caja = v.caja = elx('section', 'dkvent'), barra = v.barra = elx('div', 'dkvbarra', '<i></i><span></span>');
  const x = elx('button', 'dkvx', '✕'); x.type = 'button'; x.title = T('Cerrar la ventana (Esc)'); x.setAttribute('aria-label', x.title);
  x.onclick = () => DK.vent.cerrar(id);
  v.cuerpo = el('div', 'dkvcuerpo');
  caja.setAttribute('role', 'dialog'); caja.tabIndex = -1; caja.dataset.vent = id;
  barra.append(x); caja.append(barra, v.cuerpo);
  /* Se mueve por su barra y también por la cabecera del panel, donde no hay nada que pulsar. */
  caja.addEventListener('pointerdown', e => {
    delante(v);
    if (!caja.contains(document.activeElement)) caja.focus({ preventScroll: true });
    if (e.button !== 0 || !e.target.closest('.dkvbarra, .dhead') || e.target.closest('button, select, input, .dpre')) return;
    const r = caja.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    arrastre(e, { umbral: 3, onMove(e2, mov) { if (mov) { colocar(v, e2.clientX - dx, e2.clientY - dy); SITIO.set(id, v.sitio); } } });
  }, true);
  /* ⌫ aquí dentro no es para el tema ni para el disco. */
  caja.addEventListener('keydown', e => {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); DK.vent.cerrar(id); }
    else if (e.key === 'Backspace' || e.key === 'Delete') e.stopPropagation();
  });
  /* El botón derecho, como en la vista Dispositivos, con lo que es del dispositivo.
     Lo que se elija se hace en SU canal, que puede no ser el elegido. */
  caja.addEventListener('contextmenu', e => {
    if (e.defaultPrevented || e.target.closest('input, textarea')) return;
    e.preventDefault(); e.stopPropagation();
    const s = sitioDe(id); if (!s) return;
    const l = congelada(s.c) ? congItems([s.c.t]) : curChannel.con(s.c, () => renderChain.menu(e, s.c, v.cuerpo, true));
    menu(e, [['Verlo en Dispositivos', () => DK.vent.abajo(s.d)], ['Cerrar su ventana', () => DK.vent.cerrar(id)], ...(l.length ? ['-', ...enCanal(s.c, l)] : [])]);
  });
  renderChain.rueda(v.cuerpo);
  document.body.append(caja);
  return v;
}
/* Las filas de un menú y sus submenús, con cada acción en el canal `c`. */
const enCanal = (c, l) => l.map(x => !Array.isArray(x) ? x : x.map((y, k) =>
  k === 1 && typeof y === 'function' ? (...a) => curChannel.con(c, () => y(...a))
    : k === 3 && Array.isArray(y) ? enCanal(c, y)
      : k === 3 && typeof y === 'function' ? (...a) => enCanal(c, y(...a)) : y));

/* Un panel largo, en dos filas. Sus secciones son hermanas en una fila `flex`:
   no se mueve ninguna, sólo se le da el ancho del reparto más igualado y se la
   deja saltar de línea. Con ese ancho siempre salen dos: si el mejor corte cabe,
   la primera fila se lleva como poco lo que él le daba. */
function dosFilas(p) {
  const cont = p.querySelector(':scope > .dbody > :is(.rd2, .hpan, .dr, .sg, .c1)'); if (!cont) return;
  const corte = () => {
    const w = [...cont.children].map(x => x.getBoundingClientRect().width), total = w.reduce((a, b) => a + b, 0);
    if (total < LARGO || w.length < 4) return 0;
    let mejor = Infinity, a = 0;
    for (const x of w.slice(0, -1)) { a += x; mejor = Math.min(mejor, Math.max(a, total - a)); }
    return Math.ceil(mejor + .5);
  };
  let ancho = corte(); if (!ancho) return;
  /* Obi no cabría en una pantalla de 1920 por 28 px: sus secciones, algo más juntas. */
  if (ancho > FULLHD) { p.classList.add('dkvjusto'); ancho = corte(); }
  cont.style.width = ancho + 'px';
  p.classList.add('dkvdos');
  let y = null, i = 0;
  [...cont.children].forEach(x => { const t = x.offsetTop; if (y !== null && t > y + 1) i++; y = t; x.classList.toggle('fila2', i > 0); });
  for (const f of [0, 1]) { const l = [...cont.children].filter(x => x.classList.contains('fila2') === !!f); if (l.length) l[l.length - 1].classList.add('finfila'); }
}

function llenar(v, s) {
  const { d, c } = s, foco = v.cuerpo.contains(document.activeElement);
  /* De qué lista es, como lo escribe la vista Dispositivos: el menú lo lee. */
  const w = devDonde(c.t, d) || {}, li = w.lista, midi = !!li && li === w.canal.midiChain;
  const F = (midi ? MIDIFX : li ? DEVICES : INSTS)[d.type], cual = midi ? 'mfx' : li ? 'fx' : 'inst';
  const marca = (p, l, i, x) => { if (l) { p.dataset.lista = l; p.dataset.i = i; } if (x && x.id) p.dataset.dev = x.id; return p; };
  const desde = PANEL_DRAW.length;
  v.d = d;
  v.cuerpo.replaceChildren(...curChannel.con(c, () => {
    const { panel, panelDesconocido } = renderChain.paneles(c, d.id);
    const p = marca(!F ? panelDesconocido(d) : panel(d, F.p, !li, midi ? 'midi' : w.nivel ? 'rama' : undefined, w.nivel ? li : undefined), (w.nivel ? 'r' : '') + cual, li ? w.i : 0, d), l = [p];
    if (w.nivel) (sitioRama(c.t, w.canal) || []).forEach((x, k) => { p.dataset[k ? 'rama' : 'rack'] = x; });
    if (esRack(d.type)) l.push(rackCorchete(d, panel, panelDesconocido, marca));
    return l;
  }));
  /* Lo que se dibuja en cada fotograma, también con su canal. */
  for (let i = desde; i < PANEL_DRAW.length; i++) { const f = PANEL_DRAW[i]; PANEL_DRAW[i] = () => curChannel.con(c, f); }
  v.cuerpo.classList.toggle('cngchain', !!congelada(c));
  v.caja.setAttribute('aria-label', nomDev(d) + ' · ' + rotulo(c));
  rotular(v, c);
  if (v.cuerpo.children.length === 1) dosFilas(v.cuerpo.firstChild);
  v.cuerpo.querySelectorAll('.rd2, .hpan, .dr, .sg, .c1, .osc').forEach(ajustarPanel);
  if (foco) v.caja.focus({ preventScroll: true });
}
/* [la Cadena, la rama] de un canal de dentro, por sus ids. */
function sitioRama(base, rama) {
  let r = null;
  devsRecorrer(base, x => { if (esRack(x.type) && devRamas(x).includes(rama)) { r = [x.id, rama.id]; return true; } });
  return r;
}
function rotular(v, c) {
  const t = rotulo(c) + (congelada(c) ? ' · ' + T('congelada') : ''), s = v.barra.children[1];
  if (s.textContent !== t) s.textContent = t;
  v.barra.children[0].style.background = color(c);
}

DK.vent = {
  hay: () => ABIERTAS.length > 0,
  tiene: id => !!de(id),
  devs: () => ABIERTAS.length ? ABIERTAS.map(v => v.d).filter(Boolean) : ABIERTAS,      // en cada fotograma
  canalDe(d) { const s = d.id && sitioDe(d.id); return s && s.d === d ? s.c : null; },
  /* «Cala · »: de qué es, para el título de la ventana de un plugin. */
  canal(id) { const s = sitioDe(id); return s ? rotulo(s.c).replace(/^\d+ · /, '') + ' · ' : ''; },
  /* ¿Se le ve la ventana? La suya, o la nuestra. */
  abierta: d => !!de(d.id) || (esPlugin(d) && !!(PL_VIVO.get(d.id) || {}).ventana),
  /* Dónde está una ficha, para salir a su lado: se mide antes de elegir su canal,
     que puede rehacerla. En la ventana del mezclador no hay lado que valga. */
  junto(f) {
    if (!f || !f.isConnected || f.ownerDocument !== document) return null;
    const t = f.closest('.strip'), r = (t || f).getBoundingClientRect(), k = t && f.closest('.chain').getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bajo: k ? k.bottom : 0 };
  },
  /* La ventana de `d`, abierta y delante. `junto`: la ficha que se ha pulsado, o su sitio. */
  abrir(d, junto) {
    if (esPlugin(d)) {
      const h = manejadorDe(d), v = PL_VIVO.get(d.id) || {};
      if (h && h.ventana && v.estado === 'listo') { DK.vent.cerrar(d.id); h.ventana(true); return; }
      /* Cargando todavía: se abre en cuanto esté. Caído, con error o sin motor
         nativo: su panel de DAWning, que dice por qué y sabe volver a cargarlo. */
      if (h && h.ventana && v.estado !== 'error' && v.estado !== 'caido') { v.abrirLuego = true; PL_VIVO.set(d.id, v); toast(T('{x} se está cargando: su ventana se abre en cuanto esté').replace('{x}', nomDev(d)), 3000); return; }
    }
    let v = de(d.id);
    if (v) { delante(v); v.caja.focus({ preventScroll: true }); return; }
    if (!sitioDe(d.id)) return;
    v = nueva(d.id); ABIERTAS.push(v); orden();
    repinta();
    if (!de(d.id)) return;
    colocar(v, ...(SITIO.get(d.id) || primera(v, junto && junto.nodeType ? DK.vent.junto(junto) : junto)));
    if (!document.hasFocus()) window.focus();            // se ha pulsado en la ventana del mezclador
    v.caja.focus({ preventScroll: true });
    DK.vent.avisar();
  },
  /* A la vista Dispositivos, con él elegido. */
  abajo(d) {
    const s = sitioDe(d.id); if (!s) return;
    DK.vent.cerrar(d.id);
    verDispositivoNuevo(s.c.kind === 'mst' ? -1 : s.c.kind === 'ret' ? -10 - P.returns.indexOf(s.c.t) : P.tracks.indexOf(s.c.t), d);
  },
  /* Las fichas enseñan si la suya está abierta. */
  avisar() {
    if (DUSK) { invalidar('lanes'); return; }
    const m = mixNodos().mix;
    if (m) m.querySelectorAll('.strip .dev').forEach(f => { if (f._dev) f.classList.toggle('abierta', DK.vent.abierta(f._dev)); });
  },
  /* Las filas del menú de una ficha. */
  filas: (d, abrir) => [DK.vent.abierta(d) ? ['Cerrar su ventana', () => DK.vent.quitar(d)] : ['Abrir su ventana', abrir], ['Verlo en Dispositivos', () => DK.vent.abajo(d)]],
  /* La que tenga: la nuestra o la del plugin. */
  quitar(d) { const h = de(d.id) ? null : manejadorDe(d); if (h && h.ventana) h.ventana(false); else DK.vent.cerrar(d.id); },
  cerrar(id) {
    const v = de(id); if (!v) return;
    ABIERTAS.splice(ABIERTAS.indexOf(v), 1); v.caja.remove(); orden();
    repinta(); DK.vent.avisar();
  },
  cerrarTodas() { if (ABIERTAS.length) { ABIERTAS.splice(0).forEach(v => v.caja.remove()); repinta(); DK.vent.avisar(); } },
  /* Al final de cada `renderChain()`. */
  rehacer() {
    for (const v of ABIERTAS.slice()) {
      const s = sitioDe(v.id);
      if (s) llenar(v, s); else { ABIERTAS.splice(ABIERTAS.indexOf(v), 1); v.caja.remove(); }
    }
  },
  /* El número, el nombre y el color de su tema, que cambian sin que cambie el panel. */
  rotular() { ABIERTAS.forEach(v => { const s = sitioDe(v.id); if (s) rotular(v, s.c); }); },
  /* Lo que queda en la vista Dispositivos mientras su panel está en la ventana. */
  hueco(d) {
    const b = el('div', 'dkvhueco'), t = el('button', 'dbtn', 'Traerlo aquí'); t.type = 'button';
    t.onclick = () => DK.vent.cerrar(d.id);
    b.append(el('span', '', 'Está en su ventana'), t);
    return b;
  }
};
addEventListener('resize', () => ABIERTAS.forEach(v => { if (v.sitio) colocar(v, ...v.sitio); }));
})(); // ── fin de los nombres propios
