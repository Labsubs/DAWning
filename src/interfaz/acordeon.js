/* ============================================================================
   Acordeón: hacer cumplir la regla de «panel entero sin scroll»
   Se mide cada panel ya construido. Si cabe, se deja expandido —que es lo que
   pide la regla y lo que hace Raids—. Si no cabe, se pliega a acordeón para que
   la sección abierta se vea siempre completa, en vez de recortarse en silencio
   contra el overflow:hidden del contenedor.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ajustarPanel, crecerDock, ajustarPaneles, refreshDeviceLeds, applyDev });
Object.defineProperties(globalThis, { FILA_H: { get: () => FILA_H, enumerable: true, configurable: true }, FILAS_GENERICO: { get: () => FILAS_GENERICO, enumerable: true, configurable: true }, altoRaids: { get: () => altoRaids, set: v => { altoRaids = v; }, enumerable: true, configurable: true } });
const PANEL_SEL = '.rd2, .hpan, .dr, .sg, .c1, .osc';
const FILA_H = 62;                   // alto de un mando

/* Los paneles genéricos —los dispositivos MIDI y los efectos de audio sin diseño
   propio— no tienen secciones, así que el acordeón no les sirve: su rejilla
   fluye en columnas. El número de filas es FIJO, a petición de Lord Labsubs:
   aquí había una función, `ajustarRejillas()`, que medía el panel construido y
   crecía hasta el mayor número de filas que cupiera, y con eso estirar la
   vista Dispositivos le cambiaba la disposición al Reverb y al Delay. La regla del
   alto de Raids dice que un panel es del tamaño que es; esto era la puerta de
   atrás por la que se colaba lo contrario. */
const FILAS_GENERICO = 3;
const tituloSect = s => { const t = s.querySelector('.stitle'); return t ? t.textContent.trim() : ''; };

function ajustarPanel(cont) {
  const sects = [...cont.children].filter(x => x.classList.contains('sect'));
  if (sects.length < 2) return;
  // medir siempre desde el estado expandido
  cont.classList.remove('acordeon');
  sects.forEach(s => s.classList.remove('plegada', 'abierta'));
  /* El acordeón salta por ALTO y no por ancho, y la diferencia importa:
     la tira de dispositivos tiene `overflow-x:auto`, así que un panel más
     ancho que la ventana se alcanza desplazándose en horizontal —el
     instrumento grande se recorre como en cualquier DAW—. En vertical no:
     ahí hay `overflow-y:hidden` y lo que no cabe sencillamente no existe,
     que es contra lo que el acordeón protege de verdad. Plegar un panel que
     sólo era ancho escondía secciones sin necesidad. */
  const cabeAlto = sects.every(s => s.scrollHeight <= s.clientHeight + 1);
  if (cabeAlto) return;

  cont.classList.add('acordeon');
  const guardada = cont.dataset.acc || '';
  let i = sects.findIndex(s => tituloSect(s) === guardada);
  if (i < 0) i = 0;
  abrirSect(cont, sects, i);
}
function abrirSect(cont, sects, idx) {
  sects.forEach((s, k) => {
    s.classList.toggle('abierta', k === idx);
    s.classList.toggle('plegada', k !== idx);
    const t = s.querySelector('.stitle');
    if (t) { t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-expanded', k === idx ? 'true' : 'false'); }
  });
  cont.dataset.acc = tituloSect(sects[idx]);   // se recuerda entre repintados
  const ab = sects[idx];
  ab.classList.toggle('apretada', ab.scrollHeight > ab.clientHeight + 1);
  PANEL_DRAW.forEach(f => { try { f(); } catch (e) { globalThis.calla?.(e) } });   // redibujar lo que cambió de tamaño
}
/* La regla dice que el panel se vea entero; el alto del dock es la variable
   libre. Se mide el déficit con todo expandido y se hace crecer el dock lo
   justo (nunca se encoge solo, para no pelear con el grip). Si aun al máximo no
   cabe —ventana muy baja—, la sección abierta recibe scroll propio y VISIBLE:
   sigue siendo un fallo, pero deja de ser silencioso. */
function crecerDock(px) {
  const d = $(DUSK ? '#dkAbajo' : '#detail'); if (!d) return;
  /* En Dispositivos el alto es FIJO, el de Raids (11-dic-2026, a petición de
     Lord Labsubs): lo que no quepa lo resuelve el acordeón, no el dock. */
  if (d.classList.contains('altoraids')) return;
  const tope = Math.max(180, innerHeight - 200);
  const nuevo = Math.min(tope, d.offsetHeight + px + 2);
  if (nuevo > d.offsetHeight + 1) d.style.height = nuevo + 'px';
}
/* LA BARRA DE DESPLAZAMIENTO DE LA CADENA NO PUEDE EMPUJAR EL DOCK (11-oct-2026,
   lo vio Lord Labsubs con capturas: al insertar LeFou, ModMax, PeakMod o
   Randomer al lado de Raids, o al poner Surgeon solo, «sube la ventana»).
   Los paneles medían lo mismo; lo que pasaba es que la tira se hacía más ancha
   que la ventana, salía su barra horizontal —9 px en un Mac con ratón, que
   enseña las barras siempre—, la barra se comía ese alto de la caja de
   contenido, las secciones dejaban de caber en sus 234 y `crecerDock()`
   estiraba el panel de detalle 9 px. Con barras superpuestas (trackpad, y
   Chromium sin cabeza) la barra no ocupa sitio, y por eso ninguna prueba lo
   veía. La barra se mete DENTRO del relleno de abajo: el relleno pierde lo
   que mide la barra, medida en el sitio —no un número—, y la caja de
   contenido queda igual con barra o sin ella. */
function chBarra() {
  const cb = $('#chBody'); if (!cb) return;
  cb.style.paddingBottom = '';
  const barra = cb.offsetHeight - cb.clientHeight;
  if (barra > 0) cb.style.paddingBottom = Math.max(0, parseFloat(getComputedStyle(cb).paddingBottom) - barra) + 'px';
}
/* Al cambiar de ancho la ventana no hace falta nada más: la cadena se
   repinta y pasa por aquí. Se probó un `ResizeObserver` y su roto no se
   cazaba. */
/* EL ALTO DE RAIDS (11-dic-2026). La vista Dispositivos mide lo que mide con
   Raids dentro: su sección más alta pide 234 px —la regla— y el dock le deja
   2 más de holgura, los mismos que dejaba `crecerDock()` cuando era él quien
   lo estiraba (345 px con el tema de fábrica). Raids es un panel `wide`, sin
   relleno en el cuerpo, así que una sección suya mide lo que el cuerpo. Lo que
   lo rodea se MIDE en el panel que haya a la vista, sea el que sea: lo de
   encima de la tira (tirador, pestañas), el relleno de la tira, y la cabecera
   y los bordes del panel, que son los mismos en todos. Sin ningún panel, lo
   último medido. */
const RAIDS_SECCION = 234;
function altoRaids() {
  const d = $(DUSK ? '#dkAbajo' : '#detail'), cb = $('#chBody');
  const pan = cb && cb.querySelector('.dpanel'), cab = pan && pan.querySelector(':scope > .dhead');
  if (d && pan && cab && cb.clientHeight > 0) {
    const cs = getComputedStyle(cb);
    V.altoRaids = Math.round(d.offsetHeight - cb.clientHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
      + (pan.offsetHeight - pan.clientHeight) + cab.offsetHeight + RAIDS_SECCION + 2);
  }
  return V.altoRaids || 345;
}
function fijarAltoRaids() {
  const d = $(DUSK ? '#dkAbajo' : '#detail'); if (!d || !d.classList.contains('altoraids') || d.classList.contains('plegado')) return;
  const h = Math.min(altoRaids(), Math.max(180, innerHeight - 200)) + 'px';
  if (d.style.height !== h) d.style.height = h;
}
function ajustarPaneles() {
  chBarra();
  fijarAltoRaids();
  const paneles = $$(PANEL_SEL).filter(x => !x.closest('.dkvent'));      // las ventanas de efecto se ajustan solas
  if (!paneles.length) return;
  let deficit = 0;
  paneles.forEach(cont => {
    const sects = [...cont.children].filter(x => x.classList.contains('sect'));
    if (!sects.length) return;
    cont.classList.remove('acordeon');
    sects.forEach(x => x.classList.remove('plegada', 'abierta', 'apretada'));
    sects.forEach(x => { const d = x.scrollHeight - x.clientHeight; if (d > deficit) deficit = d; });
    /* Un panel `fijo` (Stripe, EQFour) no se encoge al alto del cuerpo: lo que
       sobra es lo que le falta al cuerpo, no a sus secciones (11-nov-2026). */
    if (cont.classList.contains('fijo') && cont.parentNode) {
      const d = cont.offsetHeight - cont.parentNode.clientHeight;
      if (d > deficit) deficit = d;
    }
  });
  if (deficit > 0) crecerDock(deficit);
  paneles.forEach(ajustarPanel);
}

/* Un solo manejador delegado: los paneles se reconstruyen constantemente y
   enganchar el clic en cada rótulo sería otra fuente de duplicación. */
function tocarTitulo(e) {
  const tit = e.target.closest && e.target.closest('.stitle');
  if (!tit) return;
  const sec = tit.parentElement, cont = sec && sec.parentElement;
  if (!cont || !cont.classList.contains('acordeon')) return;
  const sects = [...cont.children].filter(x => x.classList.contains('sect'));
  const i = sects.indexOf(sec);
  if (i >= 0) { e.preventDefault(); abrirSect(cont, sects, i); }
}
document.addEventListener('click', tocarTitulo);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') tocarTitulo(e);
});
/* Actualiza solo los pilotos de los dispositivos en el mezclador */
function refreshDeviceLeds() {
  if (DUSK) { invalidar('lanes'); return; }      // allí las fichas son las de la columna de los efectos
  const all = [];
  // los dispositivos MIDI también tienen ficha en la tira desde que se listan ahí
  devCanales(P).forEach(c => devsRecorrer(c, (d, l) => { if (l) all.push(d); }));
  const _mxs = mixNodos().strips;
  [...(_mxs ? _mxs.querySelectorAll('.dev[data-dev]') : [])].forEach(node => {
    const d = all.find(x => x.id === node.dataset.dev);
    if (d) node.classList.toggle('off', !d.on);
  });
}

function applyDev(dev, k, v, isInst) {
  // aplica en caliente sin reconstruir el grafo
  const ch = curChannel(); if (!ch) return;
  if (isInst) {
    const h = E.nodes.get(ch.t.id);
    /* El de la pista, o uno de dentro de su Cadena de instrumentos; el de una
       ventana de efecto puede ser de otra pista. */
    const b = (h && h.inst ? h.inst._dev === dev ? h.inst : asaDe([h.inst], dev) : null) || manejadorDe(dev);
    if (b) b.set(k, v);
    return;
  }
  const hN = ch.t && E.nodes && E.nodes.get(ch.t.id);
  const list = hN ? asasCanal(hN) : (ch.devs() || []);
  /* `asaDe` baja por las ramas de una Cadena: un mando de dentro suena sin
     reconstruir el grafo. */
  const b = asaDe(list, dev) || manejadorDe(dev);      // el de una ventana de efecto puede ser de otro canal
  if (b) b.set(k, v); else E.rebuild();
}

})(); // ── fin de los nombres propios
