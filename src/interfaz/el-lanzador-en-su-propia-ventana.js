/* ============================================================================
   EL LANZADOR EN SU PROPIA VENTANA
   Lo mismo que el mezclador, y por las mismas razones: la vista se muda a una
   ventana aparte —propia, con `window.open`, o flotante, con Document
   Picture-in-Picture— para tenerla en otro monitor. Es el MISMO `#ses` movido
   de documento: un solo proyecto, un solo motor y los mismos manejadores. Lo
   que comparten las dos ventanas sueltas —montar el documento, la barrita, el
   tema— está arriba, en MEZCLADOR EN SU PROPIA VENTANA.

   Lo que trae de nuevo respecto al mezclador:
   · «Con el Lanzador delante» decidía cosas —a dónde va un volcado a clip, qué
     graba ● sin pistas armadas, sobre qué actúan ⌘C ⌘V ⌘D ⌘A—, y con el
     Lanzador fuera la vista principal no es nunca el Lanzador. Lo dice ahora
     `lzDelante()`: la vista, o, con el Lanzador fuera, si lo último que se ha
     tocado es su ventana (`LZ_TOCADO`; un clic en el arreglo de la principal
     lo apaga). Lo que se hace en una ventana va a lo que se ve en ella.
   · Sólo cabe UNA ventana flotante por pestaña: el navegador cierra la que
     haya al pedir otra. Se devuelve antes a casa la que estuviera y se dice.
   · Su ventana corre su propio bucle (`lzBucle`): resuelve lo pendiente de
     repintar, mueve el estado de los huecos y, si el `tick()` de la principal
     lleva un rato sin correr —la principal tapada por esta a pantalla
     completa, que en macOS es otro escritorio—, también las luces del
     Launchpad, el Push y la Superficie de Control, que si no se quedarían
     clavadas justo cuando se toca en directo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lanzadorFuera, lzDelante, lzSeQuedoFuera, lzVolverACasa, abrirLanzadorFlotante, abrirLanzadorEnVentana, lzBucle, ariaEstado, vigilarEstados, anunciar, menuFoco, teclaMenu, guiaAbierta, manejarTecla });
Object.defineProperties(globalThis, { LZ_WIN: { get: () => LZ_WIN, set: v => { LZ_WIN = v; }, enumerable: true, configurable: true }, LZ_TOCADO: { get: () => LZ_TOCADO, set: v => { LZ_TOCADO = v; }, enumerable: true, configurable: true }, CONMUTADORES: { get: () => CONMUTADORES, enumerable: true, configurable: true }, MB_NOMBRE: { get: () => MB_NOMBRE, enumerable: true, configurable: true }, itemsMenu: { get: () => itemsMenu, enumerable: true, configurable: true } });
/* `var` y funciones declaradas, como las del mezclador: `irA()`, el menú y
   `ventanasHijas()` los consultan y pueden correr antes que este bloque. */
var LZ_WIN = null, LZ_TOCADO = false;
function lanzadorFuera() { return !!LZ_WIN; }
function lzDelante() { return V.view === 'ses' || (!!LZ_WIN && !!LZ_TOCADO); }
const LZ_RECUERDO = 'dawning.lzAparte';
function lzRecordar(v) { try { localStorage.setItem(LZ_RECUERDO, v ? '1' : '0'); } catch (e) { globalThis.calla?.(e) } }
function lzSeQuedoFuera() { try { return localStorage.getItem(LZ_RECUERDO) === '1'; } catch (e) { return false; } }

/* Un clic en el arreglo de la principal le quita el Lanzador de delante; lo
   que se toca en su ventana se lo devuelve (en `lzMontarEn`). Los paneles de
   abajo, el navegador y el transporte no cuentan: se usan para las dos. */
document.addEventListener('pointerdown', e => {
  if (LZ_WIN && e.target && e.target.closest && e.target.closest('#arr')) LZ_TOCADO = false;
}, true);

/* Devuelve el Lanzador a la ventana principal. Se llama al cerrar la ventana
   —el navegador dispara `pagehide`— y desde el menú y DEVOLVER. */
function lzVolverACasa(cerrar) {
  const w = LZ_WIN;
  if (!w) return;
  cerrarMenus();              // antes de soltarla: un menú abierto allí se cierra con ella
  LZ_WIN = null; LZ_TOCADO = false;
  const n = lzNodos();
  if (n.ses && n.casa) { n.ses.classList.remove('aparte', 'active'); n.casa.appendChild(n.ses); }
  lzRecordar(false);
  irA(V.view);
  renderAll();
  if (cerrar) { try { w.close(); } catch (e) { globalThis.calla?.(e) } }
  toast('El Lanzador vuelve a la ventana principal');
}

function lzMontarEn(w, modo) {
  const d = ventanaHijaMontar(w, { titulo: 'Lanzador · DAWning', rotulo: 'LANZADOR', barra: 'sesbar', modo,
    devolver: () => lzVolverACasa(true) });
  const n = lzNodos();
  d.body.appendChild(n.ses);
  n.ses.classList.add('aparte', 'active');
  /* La principal se queda en el arreglo, como con el mezclador: el nodo es uno. */
  if (V.view === 'ses') irA('arr');
  LZ_TOCADO = true;
  ['pointerdown', 'keydown'].forEach(k => d.addEventListener(k, () => { LZ_TOCADO = true; }, true));
  renderLanzador();
  w.addEventListener('pagehide', () => lzVolverACasa(false));
  lzBucle(w);
  lzRecordar(true);
}

/* Ventana FLOTANTE: siempre encima y pequeña; ni se maximiza ni va a pantalla
   completa (eso lo decide el navegador). */
async function abrirLanzadorFlotante() {
  if (LZ_WIN) { try { LZ_WIN.focus(); } catch (e) { globalThis.calla?.(e) } return; }
  if (!window.documentPictureInPicture) {
    toast('Este navegador no sabe abrir una ventana flotante de documento. Hace falta Chrome 116 o posterior — prueba «Lanzador en ventana propia».', 8000);
    return;
  }
  /* Sólo cabe una: si el mezclador ocupa la flotante, vuelve a casa antes de
     pedir la nueva —el navegador la cerraría igual, pero sin decir nada—. */
  const quita = ventanaEsFlotante(MIX_WIN);
  if (quita) mixVolverACasa(true);
  let w;
  try {
    w = await documentPictureInPicture.requestWindow({ width: 980, height: 420 });
  } catch (e) {
    toast(T('No se pudo abrir la ventana flotante: ') + ((e && e.message) || e)
      + ' · ' + T('prueba «Lanzador en ventana propia»'), 9000);
    return;
  }
  LZ_WIN = w;
  lzMontarEn(w, 'flotante');
  toast(quita ? 'Lanzador en ventana flotante · sólo cabe una: el mezclador ha vuelto a la ventana principal'
    : 'Lanzador en ventana flotante · ciérrala para devolverlo', quita ? 6000 : undefined);
}

/* Ventana PROPIA: una ventana del sistema, para un segundo monitor. */
function abrirLanzadorEnVentana() {
  if (LZ_WIN) { try { LZ_WIN.focus(); } catch (e) { globalThis.calla?.(e) } return; }
  const w = window.open('', 'dawningLanzador',
    'popup=yes,width=' + Math.min(1500, Math.round(screen.availWidth * 0.85))
    + ',height=' + Math.min(820, Math.round(screen.availHeight * 0.75)) + ',left=90,top=90');
  if (!w) {
    toast('El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.', 9000);
    return;
  }
  try {
    if (!w.document.body) { w.document.write('<!doctype html><html><head></head><body></body></html>'); w.document.close(); }
  } catch (e) { globalThis.calla?.(e) }
  LZ_WIN = w;
  lzMontarEn(w, 'ventana');
  toast('Lanzador en ventana propia · arrástrala al otro monitor y usa PANTALLA COMPLETA');
}

/* El bucle de su ventana. `repintar()` y `lzPintarUnaVez()` se protegen solos
   de correr dos veces —el primero sólo hace algo si hay algo pendiente; el
   segundo lleva cerrojo por fotograma—; las luces de los aparatos sólo se
   pintan desde aquí si la principal está dormida, para no mandarlas dos veces
   por cuadro. */
const LZ_PRINCIPAL_DORMIDA = 120;   // ms sin tick() de la principal
function lzBucle(w) {
  const paso = () => {
    if (LZ_WIN !== w) return;        // ha vuelto a casa o se ha cerrado: fin del bucle
    try { repintar(); } catch (e) { globalThis.calla?.(e) }
    try { lzPintarUnaVez(); } catch (e) { globalThis.calla?.(e) }
    try { autoVerUnaVez(); } catch (e) { globalThis.calla?.(e) }
    if (performance.now() - TICK_T > LZ_PRINCIPAL_DORMIDA) {
      try { lpPintar(); } catch (e) { globalThis.calla?.(e) }
      try { mcuPintar(); } catch (e) { globalThis.calla?.(e) }
      try { c1fPintar(); } catch (e) { globalThis.calla?.(e) }
      try { ddcPintar(); } catch (e) { globalThis.calla?.(e) }
      try { pushPintar(); } catch (e) { globalThis.calla?.(e) }
    }
    try { w.requestAnimationFrame(paso); } catch (e) { globalThis.calla?.(e) }
  };
  try { w.requestAnimationFrame(paso); } catch (e) { globalThis.calla?.(e) }
}

/* El despachador de teclado tiene nombre propio porque hay que engancharlo en
   DOS documentos: el principal y el de la ventana del mezclador. Sin eso, con
   el foco puesto en el mezclador no funcionaría ni la barra espaciadora. */
/* ============================================================================
   ACCESIBILIDAD · estados, menús y diálogos con teclado (4-oct-2026)
   La auditoría de ese día (`medir_accesibilidad.mjs`) encontró que un lector
   de pantalla oía «Bucle, botón» estuviera puesto o no, que los diálogos se
   quedaban con el foco fuera y que los menús no se usaban sin ratón.
   ========================================================================== */
/* Los botones que se encienden y se apagan. Su estado lo lleva la clase `.on`
   en cuarenta sitios; en vez de tocarlos todos, un vigilante por documento
   sigue a la clase y escribe `aria-pressed`. */
const CONMUTADORES = '#bPlay,#bRec,#bAutoRec,#bLoop,#bMet,#tools button,#prTools button,#viewsw button,button.mb,#dTabs button,#menubar .mbtn';
const MB_NOMBRE = { m: 'Silenciar', s: 'Solo', a: 'Armar' };
function ariaEstado(b) {
  const on = b.classList.contains('on');
  if (b.closest('#dTabs')) {
    if (b.getAttribute('role') !== 'tab') { b.setAttribute('role', 'tab'); b.parentElement.setAttribute('role', 'tablist'); }
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  } else if (b.classList.contains('mbtn')) {
    b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-expanded', on ? 'true' : 'false');
  } else {
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    /* M, S y ● de las tiras no tenían más nombre que la letra */
    if (b.classList.contains('mb') && !b.title && !b.getAttribute('aria-label')) {
      const k = ['m', 's', 'a'].find(c => b.classList.contains(c));
      if (k) b.setAttribute('aria-label', T(MB_NOMBRE[k]));
    }
  }
}
function vigilarEstados(doc) {
  const raiz = doc.body; if (!raiz || raiz._vigilado) return;
  raiz._vigilado = true;
  const pasa = n => {
    if (n.nodeType !== 1) return;
    if (n.matches(CONMUTADORES)) ariaEstado(n);
    n.querySelectorAll(CONMUTADORES).forEach(ariaEstado);
  };
  pasa(raiz);
  new (doc.defaultView || window).MutationObserver(ls => {
    for (const m of ls) {
      if (m.type === 'attributes') { if (m.target.matches && m.target.matches(CONMUTADORES)) ariaEstado(m.target); }
      else m.addedNodes.forEach(pasa);
    }
  }).observe(raiz, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}
/* Lo que sólo hay que oír —el cambio de vista con Tab— va a una región viva que
   no se ve. Se vacía antes para que el mismo texto dos veces se diga dos. */
function anunciar(txt) {
  const a = document.getElementById('anuncio'); if (!a) return;
  a.textContent = '';
  setTimeout(() => { a.textContent = txt; }, 30);
}
/* ---- los menús, con teclado ----
   Se abren con la tecla de menú o ⇧F10 sobre lo que tenga el foco —o sobre el
   clip elegido, si no hay nada enfocado— y se recorren con las flechas. Si el
   menú se ha abierto con el teclado el foco va al primer elemento; con el ratón,
   al menú, para que las flechas sirvan igual sin pintar un elemento elegido. */
const itemsMenu = m => m && m.id === 'menunav' ? navEnfocables(m) : m ? [...m.children].filter(x => x.getAttribute('role') === 'menuitem' && x.getAttribute('aria-disabled') !== 'true') : [];
function menuFoco(m) {
  const doc = m.ownerDocument, a = doc.activeElement;
  if (a && a !== doc.body && !a.closest('#ctx,#ctxsub,#menunav')) MENU_VUELTA = a;
  const tecla = TECLA_T > PUNTERO_T && performance.now() - TECLA_T < 1000;
  m.tabIndex = -1;
  const primero = itemsMenu(m)[0];
  try { (tecla && primero ? primero : m).focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) }
}
function teclaMenu(e) {
  const doc = e.target.ownerDocument || document;
  TECLA_T = performance.now();
  const m = doc.getElementById('ctx'), sm = doc.getElementById('ctxsub');
  // abrir con el teclado: el menú contextual de lo que tiene el foco
  if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
    let t = doc.activeElement;
    if (!t || t === doc.body) {
      const c = V.selClipId && $('#lanes')._cache && $('#lanes')._cache.get(V.selClipId);
      t = c && c.isConnected ? c : null;
    }
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const r = t.getBoundingClientRect();
    t.dispatchEvent(new (doc.defaultView || window).MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, view: doc.defaultView, button: 2,
      clientX: r.left + Math.min(r.width / 2, 40), clientY: r.top + Math.min(r.height / 2, 20) }));
    return;
  }
  const nv = doc.getElementById('menunav');
  if (nv && nv.classList.contains('on')) { navTecla(e, nv); return; }
  if (!m || !m.classList.contains('on')) return;
  const enSub = sm && sm.classList.contains('on') && sm.contains(doc.activeElement);
  const caja = enSub ? sm : m, its = itemsMenu(caja), i = its.indexOf(doc.activeElement);
  const para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    para();
    if (!its.length) return;
    const j = i < 0 ? (e.key === 'ArrowDown' ? 0 : its.length - 1) : (i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length;
    its[j].focus();
  } else if (e.key === 'Home' || e.key === 'End') {
    para(); if (its.length) its[e.key === 'Home' ? 0 : its.length - 1].focus();
  } else if (e.key === 'ArrowRight' || ((e.key === 'Enter' || e.key === ' ') && i >= 0 && its[i].classList.contains('sub') && !its[i].onclick)) {
    const d = its[i];
    if (!d || !d.classList.contains('sub')) { if (e.key === 'ArrowRight') para(); return; }
    para();
    if (d.onmouseenter) d.onmouseenter();
    const p = itemsMenu(sm)[0]; if (p) p.focus();
  } else if (e.key === 'ArrowLeft') {
    para();
    if (enSub) { const padre = m.querySelector('div.sub.abierto'); cerrarSub(); if (padre) padre.focus(); }
  } else if (e.key === 'Enter' || e.key === ' ') {
    para(); if (i >= 0) its[i].click();
  } else if (e.key === 'Escape') {
    para();
    if (enSub) { const padre = m.querySelector('div.sub.abierto'); cerrarSub(); if (padre) padre.focus(); }
    else cerrarMenus();
  } else if (e.key === 'Tab') {
    para(); cerrarMenus();
  }
}
document.addEventListener('keydown', teclaMenu, true);
['pointerdown', 'mousedown'].forEach(t => document.addEventListener(t, () => { PUNTERO_T = performance.now(); }, true));
/* ---- los diálogos ----
   El foco entra al abrir y vuelve al cerrar; el tabulador se queda dentro y
   Escape cierra, igual que el botón Cerrar. En captura: con un diálogo
   abierto, ninguna tecla tiene que llegar a los atajos de detrás. */
document.addEventListener('keydown', e => {
  const veil = document.getElementById('veil');
  if (!veil || !veil.classList.contains('on')) return;
  const m = document.getElementById('modal');
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeModal(); return; }
  if (e.key !== 'Tab') return;
  const f = [...m.querySelectorAll(ENFOCABLE)].filter(x => x.offsetParent !== null);
  e.preventDefault(); e.stopImmediatePropagation();
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  const j = i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length;
  f[j].focus();
}, true);
/* La guía abierta y, dentro de su artículo, un trozo de texto elegido. */
function guiaAbierta() { const g = $('#guia'); return !!(g && g.classList.contains('on')); }
function textoElegidoEnGuia() {
  const sel = getSelection(), art = $('#gart');
  return !!(sel && art && !sel.isCollapsed && sel.anchorNode && art.contains(sel.anchorNode));
}
function manejarTecla(e) {
  /* F6 salta de zona y tiene que funcionar SIEMPRE, también desde un campo de
     texto: si no, entrar en el nombre de una pista te deja encerrado ahí. */
  if (e.key === 'F6') { e.preventDefault(); saltarDeZona(e.shiftKey ? -1 : 1); return; }
  const meta = e.metaKey || e.ctrlKey;
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
    /* ⌘S desde un campo —el nombre de una pista— guarda igual: antes no hacía
       nada aquí y en Chrome abría «Guardar página como». Primero se suelta el
       campo, que es lo que apunta lo escrito. Con un diálogo abierto, nada. */
    if (meta && !e.altKey && e.code === 'KeyS') {
      e.preventDefault();
      if ($('#veil').classList.contains('on')) return;
      try { e.target.blur(); } catch (x) { globalThis.calla?.(x) }
      const a = ATAJOS.find(x => x.key === 's' && x.meta === true);
      if (a) a.hacer(e);
    }
    return;
  }
  /* Con la guía abierta, ⌘C copia el TEXTO elegido en ella —el navegador lo
     hace solo si no se le quita— y ⌘A elige el artículo, no los clips de
     detrás. */
  if (meta && !e.altKey && !e.shiftKey && guiaAbierta()) {
    if (e.code === 'KeyC' && textoElegidoEnGuia()) return;
    if (e.code === 'KeyA') {
      e.preventDefault();
      const art = $('#gart'), sel = getSelection();
      if (art && sel) { const r = document.createRange(); r.selectNodeContents(art); sel.removeAllRanges(); sel.addRange(r); }
      return;
    }
  }
  /* Un solo despachador. La tabla ATAJOS decide y gana el PRIMERO que casa,
     igual que ganaba el primer `else if` que casaba: el orden del array es la
     precedencia, pero ahora se lee de un vistazo en vez de contando ramas. */
  const a = atajoDe(e, meta);
  if (!a) return;
  if (a.pd !== false) e.preventDefault();
  a.hacer(e);
}

/* El metrónomo ya no tiene temporizador propio: se planifica dentro de pulso(),
   junto al resto del audio. Ver metronomo() en la sección de transporte. */


})(); // ── fin de los nombres propios
