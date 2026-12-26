/* ============================================================================
   Repintado por invalidación
   renderAll() se llamaba desde unos ochenta sitios, varios de ellos dentro de
   manejadores de puntero —el grip del panel de detalle, el resize de ventana—,
   y cada llamada destruía y recreaba cabeceras, carriles con su canvas de onda,
   tiras del mezclador, navegador y todos los paneles de dispositivo con todos
   sus mandos. A ritmo de trackpad son ~100 reconstrucciones por segundo: el
   planificador se quedaba sin turno de hilo principal y el audio se cortaba.
   Ahora renderAll() e invalidar() solo marcan qué está sucio; el repintado
   ocurre una sola vez por fotograma, dentro del tick() que ya existía. Quien
   necesite el DOM al instante llama a repintarYa().
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { invalidar, invalidarOculto, aLaVista, repintarYa, plegarDetalle, plegarNavegador, showDetail, wire });
Object.defineProperties(globalThis, { renderAll: { get: () => renderAll, set: v => { renderAll = v; }, enumerable: true, configurable: true }, repintar: { get: () => repintar, set: v => { repintar = v; }, enumerable: true, configurable: true } });
const SUCIO = { heads: false, lanes: false, mixer: false, browser: false, detail: false, playhead: false, lanz: false };
let pendienteRepintar = false;

function invalidar(...partes) {
  for (const p of partes) if (p in SUCIO) SUCIO[p] = true;
  pendienteRepintar = true;
  if (typeof despertarPintado === 'function') despertarPintado();   // si el tick está en reposo, vuelve al rAF
}
function renderAll() { invalidar('heads', 'lanes', 'mixer', 'browser', 'detail', 'playhead', 'lanz'); }

/* LO QUE NO SE VE, CUANDO SE VEA (19-dic-2026, Labsubs con el proyecto de 200
   pistas sonando: «también ocurrían [los parones] al cambiar de vista»).
   repintar() pintaba todo lo marcado, se viera o no: en el arreglo, cada
   renderAll() reconstruía también las 200 tiras del mezclador oculto, y
   cambiar de vista lo repintaba todo —ir al mezclador, el mezclador entero en
   el acto; volver al arreglo, también el mezclador oculto, el navegador y el
   panel—. Eran 300–460 ms con el hilo de la página ocupado, más que la ventana
   del planificador, y el sonido se paraba. Ahora lo que no está a la vista se
   queda marcado y se pinta cuando se ve (`aLaVista`):
     · el mezclador, si no es la vista ni está en su propia ventana;
     · cabeceras y carriles, si la vista es el mezclador o el Lanzador (al
       volver al arreglo se pintan siempre: ocultos no tienen medidas, ver irA);
     · el Lanzador, como ya era.
   repintarYa() lo pinta todo menos el Lanzador oculto, como antes: quien lo
   llama quiere el DOM ya. Y lo que cambia el proyecto sin pedir el mezclador
   también le llega: H.push() precede a todo cambio deshacible y marca el
   mezclador si está oculto (`invalidarOculto`). Antes de esto, era irA() quien
   lo tapaba todo reconstruyendo el mezclador al ir a él. */
function aLaVista(p) {
  if (p === 'mixer') return V.view === 'mix' || mezcladorFuera();
  if (p === 'lanz') return V.view === 'ses' || lanzadorFuera();
  if (p === 'heads' || p === 'lanes') return V.view !== 'mix' && V.view !== 'ses';
  return true;
}
function invalidarOculto() { if (!aLaVista('mixer')) SUCIO.mixer = true; }

function repintar(ya) {
  if (!pendienteRepintar && !ya) return;
  pendienteRepintar = false;
  const s = {};
  for (const k in SUCIO) if (SUCIO[k] && (ya && k !== 'lanz' || aLaVista(k))) { s[k] = true; SUCIO[k] = false; }
  try {
    if (DUSK) {                          // LA VENTANA de DUSKing: lo suyo y el navegador
      if (s.browser) renderBrowser();
      if (s.heads || s.lanes || s.detail) DK.pintar(); else if (s.playhead) DK.cabezal();
      if (s.detail && (V.pane === 'ch' || DK.vent.hay())) renderChain();
      return;
    }
    if (s.heads) renderHeads();
    if (s.lanes) renderLanes();
    if (s.mixer) renderMixer();
    if (s.lanz) renderLanzador();
    if (s.browser) renderBrowser();
    if (s.detail) {
      if (V.pane === 'pr') renderPR();
      else if (V.pane === 'ae') renderAE();
      else renderChain();
      if (V.pane !== 'ch' && DK.vent.hay()) renderChain.sueltas();      // VENTANAS DE EFECTO, con otra pestaña delante
    }
    if (s.playhead) setPlayhead();
  } catch (e) { console.error('DAWning: fallo al repintar', e); }
}
/* Fuerza el repintado pendiente ahora mismo. Solo hace falta cuando el código
   que sigue va a leer del DOM lo que acaba de invalidar. */
function repintarYa() { repintar(true); }
/* Plegar y desplegar el panel de detalle. Sin argumento, conmuta.
   No lo llama showDetail(): seleccionar un clip cambia de pestaña por debajo,
   y si eso desplegara, plegar no serviria de nada —al siguiente clic el panel
   volveria a comerse media pantalla—. Lo despliegan el boton, la tecla y
   pulsar una pestaña, que son las tres formas de pedirlo a proposito. */
function plegarDetalle(v) {
  const d = $('#detail'); if (!d) return;
  const plegado = v === undefined ? !d.classList.contains('plegado') : !!v;
  d.classList.toggle('plegado', plegado);
  const b = $('#dFold');
  if (b) {
    // el galón lo gira la CSS; aquí sólo el estado y lo que se lee
    b.title = T(plegado ? 'Desplegar el panel (F4)' : 'Plegar el panel (F4)');
    b.setAttribute('aria-label', T(plegado ? 'Desplegar el panel' : 'Plegar el panel'));
    b.classList.toggle('on', plegado);
  }
  V.detallePlegado = plegado;
  // al desplegar, los lienzos vuelven de display:none con tamano cero y hay
  // que repintarlos: es el mismo camino que usa el tirador de alto
  if (!plegado) invalidar('detail');
}

/* Plegar y desplegar el navegador. Gemelo de `plegarDetalle()`, y por el mismo
   motivo: ganar sitio en el arreglo y en el mezclador sin perder de vista qué
   se ha plegado. */
function plegarNavegador(v) {
  const b2 = $('#browser'); if (!b2) return;
  const plegado = v === undefined ? !b2.classList.contains('plegado') : !!v;
  b2.classList.toggle('plegado', plegado);
  const b = $('#bFold');
  if (b) {
    b.title = plegado ? 'Desplegar el navegador (F3)' : 'Plegar el navegador (F3)';
    b.setAttribute('aria-label', plegado ? 'Desplegar el navegador' : 'Plegar el navegador');
    b.classList.toggle('on', plegado);
  }
  V.navPlegado = plegado;
}

function showDetail(p) {
  if (DUSK) { DK.abajo('disp'); return; }          // su panel de abajo es otro (DUSKING · LOS EFECTOS)
  /* Quedan tres pestañas. Quien pida otra —la de Entradas y salidas, que ya
     no existe— recibe la Cadena en vez de un panel en blanco. */
  if (!['pr', 'ae', 'ch'].includes(p)) p = 'ch';
  V.pane = p;
  /* LA VISTA DISPOSITIVOS MIDE LO QUE MIDE RAIDS (11-dic-2026, a petición de
     Lord Labsubs). No se estira ni se encoge: su alto es el que deja a Raids
     entero (`altoRaids()`, que lo vuelve a medir en `ajustarPaneles`). El editor MIDI y el de audio sí se
     estiran, y el alto que el usuario les dio se guarda al entrar en
     Dispositivos y se devuelve al salir. */
  { const d = $('#detail');
    if (d) {
      const fijo = d.classList.contains('altoraids');
      if (p === 'ch' && !fijo) { V.altoEditores = d.style.height; d.style.height = Math.min(V.altoRaids || 345, Math.max(180, innerHeight - 200)) + 'px'; }
      else if (p !== 'ch' && fijo) d.style.height = V.altoEditores || '';
      d.classList.toggle('altoraids', p === 'ch');
      const g = $('#dGrip');
      if (g) g.title = p === 'ch' ? T('La vista Dispositivos tiene el alto de Raids') : '';
    } }
  $$('#dTabs .pill').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  $$('.dpane').forEach(x => x.classList.toggle('active', x.id === p));
  const sc = selClip(), ch = curChannel();
  $('#dTitle').textContent = sc ? sc.c.name : (ch ? ch.name : 'SIN SELECCIÓN');
  if (p === 'pr') renderPR();
  else if (p === 'ae') renderAE();
  else renderChain();
}

function wire() {
  /* transporte */
  $('#bPlay').onclick = () => E.playing ? stop() : play();
  $('#bStop').onclick = stop;
  $('#bRec').onclick = toggleRec;
  $('#bAutoRec').onclick = arecConmutar;
  /* El bucle va en el proyecto (se guarda con él): conmutarlo es un paso del
     historial, como crearlo arrastrando en la regla (15-dic-2026). */
  $('#bLoop').onclick = () => { H.push(); P.loop.on = !P.loop.on; $('#bLoop').classList.toggle('on', P.loop.on); renderRuler(); };
  $('#bPIn').onclick = () => pinchazoConmutar('ent');
  $('#bPOut').onclick = () => pinchazoConmutar('sal');
  $('#bUndo').onclick = () => H.undo();
  $('#bRedo').onclick = () => H.redo();
  $('#bUndo').oncontextmenu = $('#bRedo').oncontextmenu = e => { e.preventDefault(); HIST.conmutar(); };
  $('#zhm').onclick = () => zoomH(1 / 1.35); $('#zhp').onclick = () => zoomH(1.35);
  $('#zvm').onclick = () => zoomV(1 / 1.25); $('#zvp').onclick = () => zoomV(1.25);
  $('#zfit').onclick = zoomFit;
  $('#przhm').onclick = () => prZoomH(1 / 1.35);
  $('#przhp').onclick = () => prZoomH(1.35);
  $('#przfit').onclick = prAjustarClip;
  $('#przvm').onclick = () => prZoomV(-2);
  $('#przvp').onclick = () => prZoomV(2);
  $('#bMet').onclick = e => {
    const on = !$('#bMet').classList.contains('on');
    $('#bMet').classList.toggle('on', on); P._met = on;
    if (on && !P.tracks.some(t => t.name === 'Metrónomo')) toast('El metrónomo suena en el clic del compás');
  };
  /* Los campos de tempo y compás editan el PUNTO DEL MAPA vigente en la posición
     del cursor, no un escalar global. Con un solo punto —el caso de siempre—
     eso es exactamente el tempo del proyecto, así que nada cambia hasta que se
     añade el segundo punto desde el menú. */
  const posActual = () => (E && E.playing ? E.position() : (E.startBeat || 0));
  const puntoTempo = () => {
    if (!P.tempo || !P.tempo.length) P.tempo = [{ b: 0, bpm: P.bpm || 120, curva: 0 }];
    const b = posActual(); let r = P.tempo[0];
    for (const q of P.tempo) if (q.b <= b + 1e-9) r = q;
    return r;
  };
  const puntoCompas = () => {
    if (!P.compases || !P.compases.length) P.compases = [{ b: 0, n: P.sigN || 4, d: P.sigD || 4 }];
    const b = posActual(); let r = P.compases[0];
    for (const q of P.compases) if (q.b <= b + 1e-9) r = q;
    return r;
  };
  const ponerTempo = v => {
    /* Mientras manda el tempo de una escena, el campo mueve ése —lo que suena—,
       no el mapa ni la escena. */
    if (E && E.lzTempoVivo() != null) { E.lzTempoPoner(clamp(v, 20, 300)); syncTempo(); return; }
    const q = puntoTempo();
    q.bpm = clamp(v, 20, 300);
    if (q.b < 1e-9) P.bpm = q.bpm;      // el punto 0 sigue siendo P.bpm
    /* PRIMERO reanclar, y sin invalidar la tabla antes. `reanclar()` calcula
       la posición con el mapa que se venía usando —la tabla sigue en caché— y
       sólo entonces la invalida y entra el nuevo. Aquí se llamaba a
       `tempoInvalidar()` ANTES, así que `position()` reconstruía la tabla con
       el tempo nuevo y el cabezal saltaba Δt·Δbpm/60 en cada cambio: medido
       con el reloj esclavo el 17-sep-2026, 0,19 pulsos por corrección, y con
       el campo a mano lo mismo —cuanto más rato llevaras sonando, más salto—.
       El comentario de `reanclar()` ya decía que la posición tenía que salir
       del tempo viejo; lo que faltaba era que el llamante lo respetara. */
    E.reanclar();
    syncTempo();
  };
  /* HISTORIAL DE TEMPO Y COMPÁS (15-dic-2026, de una auditoría de fuera). Aquí
     había un `#bpm.onpointerdown = H.push`, pero `makeDrag` asigna después su
     propio `onpointerdown` y lo pisaba: ni arrastrar ni escribir el tempo, ni
     el compás, entraban en el historial ni marcaban el proyecto. Ahora el
     arrastre apila UNA vez al empezar a moverse (`alEmpezar`) y escribir a mano
     apila en el `change` sólo si el valor cambia; el `change` que manda el
     propio arrastre al soltar no vuelve a apilar. */
  makeDrag($('#bpm'), ponerTempo, () => deFabrica('bpm'), () => H.push());
  $('#bpm').onchange = e => {
    if (e && e.deArrastre) return;
    const v = clamp(parseFloat($('#bpm').value) || 120, 20, 300);
    if (Math.abs(v - tempoVigente(posActual())) > 1e-9) H.push();
    ponerTempo(v);
  };
  const syncTempo = () => {
    $('#bpm').value = tempoVigente(posActual()).toFixed(2);
    E.masterDevs && E.masterDevs.forEach(d => d.retune && d.retune());
    E.pushTempo();
    E.nodes.forEach(h => h.devs.forEach(d => d.retune && d.retune()));
    renderAll();
  };
  makeDrag($('#sigN'), v => {
    const q = puntoCompas(); q.n = clamp(v | 0, 1, 16);
    if (q.b < 1e-9) P.sigN = q.n;
    renderAll();
  }, () => deFabrica('sigN'), () => H.push());
  makeDrag($('#sigD'), v => {
    const q = puntoCompas(); q.d = clamp(v | 0, 1, 16);
    if (q.b < 1e-9) P.sigD = q.d;
    renderAll();
  }, () => deFabrica('sigD'), () => H.push());
  cablearGroove();
  $('#grid').onchange = e => { V.snap = +e.target.value; renderAll(); };
  restaurable($('#grid'), 0.25, v => { $('#grid').value = v; V.snap = v; renderAll(); });
  NOTE_NAMES.forEach((n, i) => { const o = el('option', '', n); o.value = i; $('#keyRoot').appendChild(o); });
  Object.keys(SCALES).forEach(s => { const o = el('option', '', s); o.value = s; $('#keyScale').appendChild(o); });
  /* UNA SOLA PUERTA PARA LA TONALIDAD. Eran cuatro sitios haciendo lo mismo
     —los dos desplegables y sus dos restauradores, que son además por donde
     entra el mapeo MIDI— y desde que Resonix puede SEGUIR a la tonalidad,
     cuatro sitios son cuatro sitios donde olvidarse de avisarle. */
  const ponerTonalidad = (root, scale) => {
    if (root != null) { P.key.root = +root; $('#keyRoot').value = P.key.root; }
    if (scale != null) { P.key.scale = scale; $('#keyScale').value = P.key.scale; }
    renderPR();
    rsxAjustarTodos();
    atnAjustarTodos();
  };
  $('#keyRoot').onchange = e => ponerTonalidad(+e.target.value, null);
  $('#keyScale').onchange = e => ponerTonalidad(null, e.target.value);
  restaurable($('#keyRoot'), () => deFabrica('key.root'),
    v => { H.push(); ponerTonalidad(v, null); });
  restaurable($('#keyScale'), () => deFabrica('key.scale'),
    v => { H.push(); ponerTonalidad(null, v); });

  /* vistas */
  // una sola puerta para cambiar de vista: la usan los pills, el menú Ver y Tab
  $('#vArr').onclick = () => irA('arr');
  $('#vSes').onclick = () => irA('ses');
  $('#vMix').onclick = () => irA('mix');
  $('#lzCuant').onchange = e => { H.push(); P.lanz.cuant = e.target.value; };
  $('#lzVolver').onclick = lzVolverAlArreglo;
  $('#lzSeguir').onclick = () => { H.push(); if (P.lanz.sgOff) delete P.lanz.sgOff; else P.lanz.sgOff = true; lzSobreBotones(); toast(T(P.lanz.sgOff ? 'Acciones de seguimiento: apagadas' : 'Acciones de seguimiento: encendidas')); };
  RELLENO.boton = $('#lzRelleno'); RELLENO.boton.onclick = () => rellenoConmutar();
  $('#lzSobre').onclick = () => lzSobreConmutar();
  $('#lzTomasModo').onclick = () => lzTomasModoConmutar();
  $('#lzMasEsc').onclick = () => lzInsertarEscena(P.lanz.escenas.length - 1, false);
  cablearMenus();
  vigilarDispositivos();
  caArrancar();                   // ENTRADAS DE DAWNING.APP
  $('#bOpenDir').onclick = openFolder;
  $('#bRefresh').onclick = refrescarCarpeta;
  $('#bFilter').oninput = e => { V.bFilter = e.target.value; renderBrowser(); };
  $('#bFilter').onkeydown = e => { if (e.key === 'Escape') { e.target.value = ''; V.bFilter = ''; renderBrowser(); } };
  $('#bClear').onclick = () => { $('#bFilter').value = ''; V.bFilter = ''; renderBrowser(); $('#bFilter').focus(); };
  $('#midIn').onchange = async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { importarMIDI(await f.arrayBuffer(), f.name); }
    catch (err) { toast(T('No se pudo leer el MIDI: ') + err.message, 6000); }
  };
  $('#fileIn').onchange = async e => {
    for (const f of e.target.files) FILES.set(f.name, f);
    V.bOpen = { f: true };
    renderBrowser(); toast(e.target.files.length + ' archivos añadidos');
  };

  /* pistas */
  $$('#tools button').forEach(b => b.onclick = () => setTool(b.dataset.t));
  $$('#prTools button').forEach(b => b.onclick = () => setPrTool(b.dataset.t));
  $('#addTrk').onclick = e => {
    e.stopPropagation();
    menuBajoBoton(e.currentTarget, [
      ['Pista de audio', nuevaPistaAudio, '⌥A'],
      ['Pista MIDI', nuevaPistaMidi, '⌥M'],
      ['Drum Aux', nuevaPistaDrumAux, '⌥D'],
      ['Transposición', nuevaPistaTransposicion, '⌥T'],
      '-',
      ['Grupo', nuevaPistaGrupo, '⌥G'],
      ['Retorno', nuevaPistaRetorno, '⌥R'],
      ['VCA', nuevoVcaDesdeSeleccion, '⌥V']
    ]);
  };

  /* scroll sincronizado */
  const wrap = $('#lanesWrap');
  let scrollBase = wrap.scrollLeft;
  wrap.onscroll = () => {
    renderRuler(); setPlayhead(); dibujarRejillaArr();
    if ($('#heads')._inner) $('#heads')._inner.style.transform = `translateY(${-wrap.scrollTop}px)`;
    /* renderLanes descarta los clips que quedan a más de un ancho de pantalla.
       Al desplazarse hay que reponer los que entran, pero sólo cuando se ha
       recorrido medio ancho: hacerlo en cada evento de scroll costaría lo mismo
       que no descartar nada. */
    /* …y también si un clip pintado por ventanas (`clipVentana`) deja ver
       algo sin pintar, que con un salto grande de scroll puede pasar antes. */
    /* (19-dic-2026) Desde donde pintó renderLanes() por última vez, que es lo que
       cuenta: el zoom y la vuelta a la vista pintan sin pasar por aquí. */
    const ln = $('#lanes'), sx = ln._sx;
    if (Math.abs(wrap.scrollLeft - (sx ?? scrollBase)) > wrap.clientWidth * 0.5 || clipVentanaCorta()
      || (ln._sy != null && Math.abs(wrap.scrollTop - ln._sy) > wrap.clientHeight * 0.5)) {
      scrollBase = wrap.scrollLeft; invalidar('lanes');
    }
  };
  wrap.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (e.shiftKey) { zoomV(e.deltaY > 0 ? 1 / 1.12 : 1.12); return; }
      // pinta una vez por fotograma: ver «EL ZOOM, UNA VEZ POR FOTOGRAMA»
      zoomHEn(e.clientX - wrap.getBoundingClientRect().left, e.deltaY > 0 ? 0.88 : 1.14);
    }
  }, { passive: false });

  /* regla: cursor arriba y bucle abajo, sin necesitar modificadores */
  const rulerHit = e => {
    const r = $('#ruler').getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const beat = Math.max(0, (x + wrap.scrollLeft) / V.ppb);
    const L = P.loop;
    const xa = L.a * V.ppb - wrap.scrollLeft, xb = L.b * V.ppb - wrap.scrollLeft;
    let zone = 'play', marca = null;
    if (y <= LOOP_H) {
      if (L.b > L.a && Math.abs(x - xa) <= 5) zone = 'a';
      else if (L.b > L.a && Math.abs(x - xb) <= 5) zone = 'b';
      else if (L.b > L.a && x > xa && x < xb) zone = 'move';
      else zone = 'new';
    } else if (y < TOP_H) {
      // banda de marcadores: se busca el más cercano a menos de 7 px
      let mejor = 1e9;
      (P.marcas || []).forEach(m => {
        const d = Math.abs(m.b * V.ppb - wrap.scrollLeft - x);
        if (d < 7 && d < mejor) { mejor = d; marca = m; }
      });
      if (!marca) (P.marcas || []).forEach(m => {
        const r = MARCA_ETQ.get(m);
        if (r && x >= r[0] && x <= r[1]) marca = m;
      });
      zone = marca ? 'marca' : 'marcaNueva';
    } else if (pinchazoActivo() && y < TOP_H + 13) {
      /* Las banderas de los pinchazos: IN se coge por su raya y por la
         bandera, que va a su derecha; OUT, a su izquierda. */
      const xa = P.punch.a * V.ppb - wrap.scrollLeft, xb = P.punch.b * V.ppb - wrap.scrollLeft;
      if (x >= xb - 22 && x <= xb + 4) zone = 'pout';
      else if (x >= xa - 4 && x <= xa + 18) zone = 'pin';
      else if (e.shiftKey || e.button === 2) zone = 'new';
    } else if (e.shiftKey || e.button === 2) zone = 'new';
    return { zone, beat, x, marca };
  };
  $('#ruler').onmousemove = e => {
    const { zone } = rulerHit(e);
    $('#ruler').style.cursor =
      zone === 'a' || zone === 'b' || zone === 'pin' || zone === 'pout' ? 'ew-resize' : zone === 'move' ? 'grab' : zone === 'new' ? 'crosshair' : 'text';
  };
  let reglaToque = -1e9;          // el último `pointerdown` de la franja del bucle (ver más abajo)
  $('#ruler').onpointerdown = e => {
    const hit = rulerHit(e);
    /* Marcadores: clic en la banda vacía crea uno, arrastrar el suyo lo mueve,
       doble clic lo renombra, Alt+clic lo borra y el botón derecho abre su
       menú —Renombrar…, Borrar— al soltar, como el del mapa de tempo. */
    if (hit.zone === 'marca' || hit.zone === 'marcaNueva') {
      if (!P.marcas) P.marcas = [];
      if (e.button === 2) {
        if (hit.marca) { const ev0 = e; arrastre(e, { umbral: 4, onMove: () => {}, onEnd: () => menuMarca(ev0, hit.marca) }); }
        return;
      }
      if (e.altKey) {
        if (hit.marca) borrarMarca(hit.marca);
        return;
      }
      /* El doble clic se cuenta aquí: el arrastre de abajo se queda el puntero
         y el segundo clic ya no llega a la regla, así que su ondblclick no
         saltaba nunca. */
      const ahora = performance.now();
      if (hit.marca && MARCA_CLIC.m === hit.marca && ahora - MARCA_CLIC.t < 450) { MARCA_CLIC.m = null; renombrarMarca(hit.marca); return; }
      let m = hit.marca;
      if (!m) {
        H.push();
        m = { b: snap(hit.beat), n: 'Marca ' + (P.marcas.length + 1), col: P.marcas.length % TRACK_COLORS.length };
        P.marcas.push(m); renderRuler();
      } else H.push();
      MARCA_CLIC.m = m; MARCA_CLIC.t = ahora;
      const x0 = e.clientX, b0m = m.b;
      arrastre(e, {
        umbral: 3,
        onMove: ev => { m.b = Math.max(0, snap(b0m + (ev.clientX - x0) / V.ppb)); renderRuler(); },
        onEnd: () => { P.marcas.sort((a, z) => a.b - z.b); renderRuler(); }
      });
      return;
    }
    /* El botón derecho en la banda de abajo hace dos cosas, y las separa el
       arrastre: ARRASTRANDO dibuja un bucle nuevo, como siempre; SOLTANDO sin
       moverse abre el menú del mapa de tempo en ese pulso —cambio de tempo,
       rampa y quitar el punto—, sin mover el cabezal. El menú se abre al
       soltar porque en el Mac y en Linux el `contextmenu` llega al pulsar,
       antes de saber si la mano va a arrastrar. */
    if (e.button === 2 && !e.shiftKey && hit.zone === 'new') {
      const b0 = hit.beat, ev0 = e, L = P.loop;
      let creado = false;
      arrastre(e, {
        umbral: 4,
        onMove: ev => {
          const b = Math.max(0, ((ev.clientX - $('#ruler').getBoundingClientRect().left) + wrap.scrollLeft) / V.ppb);
          if (!creado) { creado = true; H.push(); L.a = snap(b0); L.b = L.a + P.sigN; L.on = true; $('#bLoop').classList.add('on'); }
          L.b = Math.max(L.a + (V.snap || .25), snap(b));
          renderRuler();
        },
        onEnd: () => {
          if (creado) toast(T('Bucle: compás {a} → {b}').replace('{a}', (L.a / P.sigN + 1).toFixed(2).replace(/\.00$/, '')).replace('{b}', (L.b / P.sigN + 1).toFixed(2).replace(/\.00$/, '')));
          else menuTempoRegla(ev0, b0);
        }
      });
      return;
    }
    if (hit.zone === 'pin' || hit.zone === 'pout') {
      H.push();
      const pp = P.punch, paso = V.snap || .25;
      arrastre(e, {
        onMove: ev => {
          const b = snap(Math.max(0, ((ev.clientX - $('#ruler').getBoundingClientRect().left) + wrap.scrollLeft) / V.ppb));
          if (hit.zone === 'pin') pp.a = Math.min(b, pp.b - paso); else pp.b = Math.max(b, pp.a + paso);
          renderRuler();
        },
        onEnd: () => toast(T('Pinchazos') + ': ' + fmtPos(pp.a) + ' → ' + fmtPos(pp.b))
      });
      return;
    }
    if (hit.zone === 'play') {
      E.startBeat = snap(hit.beat);
      if (E.playing) play(); else setPlayhead();
      return;
    }
    /* Un doble clic en la franja del bucle son dos `pointerdown`, y cada uno
       apilaba su paso: hacían falta dos ⌘Z para deshacer un solo gesto. El
       segundo toque, si llega enseguida, sigue en el paso del primero
       (15-dic-2026). */
    const ahora = performance.now(), segundo = ahora - reglaToque < 400;
    reglaToque = ahora;
    if (!segundo) H.push();
    const L = P.loop;
    const a0 = L.a, b0 = L.b, start = hit.beat;
    if (hit.zone === 'new') { L.a = snap(hit.beat); L.b = L.a + P.sigN; }
    L.on = true; $('#bLoop').classList.add('on');
    const mv = ev => {
      const b = Math.max(0, ((ev.clientX - $('#ruler').getBoundingClientRect().left) + wrap.scrollLeft) / V.ppb);
      const g = snap(b);
      if (hit.zone === 'a') L.a = Math.min(g, L.b - (V.snap || .25));
      else if (hit.zone === 'b') L.b = Math.max(g, L.a + (V.snap || .25));
      else if (hit.zone === 'move') {
        const d = snap(b - start);
        L.a = Math.max(0, a0 + d); L.b = L.a + (b0 - a0);
      } else L.b = Math.max(L.a + (V.snap || .25), g);
      renderRuler();
    };
    const up = () => {
      toast(T('Bucle: compás {a} → {b}').replace('{a}', (L.a / P.sigN + 1).toFixed(2).replace(/\.00$/, '')).replace('{b}', (L.b / P.sigN + 1).toFixed(2).replace(/\.00$/, '')));
    };
    arrastre(e, { onMove: mv, onEnd: up });
  };
  const renombrarMarca = renombrarMarcaEnRegla;
  const borrarMarca = m => { H.push(); P.marcas.splice(P.marcas.indexOf(m), 1); renderRuler(); toast(T('Marcador borrado')); };
  const menuMarca = (e, m) => menu(e, [['Renombrar…', () => renombrarMarca(m)], ...marcaMenuExtra(m), '-', ['Borrar', () => borrarMarca(m)]]);
  $('#ruler').ondblclick = e => {
    const hit0 = rulerHit(e);
    if (hit0.zone === 'marca') return;   // el doble clic de un marcador lo cuenta onpointerdown
    if (hit0.zone === 'marcaNueva' || hit0.zone === 'pin' || hit0.zone === 'pout') return;
    if (rulerHit(e).zone === 'play') return;
    /* Sus dos clics ya apilaron (uno, ver `reglaToque`): conmutar va en ese
       mismo paso, sin otro. Si el doble clic llega sin clics delante, apila. */
    if (performance.now() - reglaToque > 600) H.push();
    P.loop.on = !P.loop.on; $('#bLoop').classList.toggle('on', P.loop.on); renderRuler();
  };
  $('#ruler').oncontextmenu = e => e.preventDefault();
  /* El menú del mapa de tempo en un pulso de la regla. */
  const menuTempoRegla = (e, b) => menu(e, [
    ['Cambio de tempo aquí', () => {
      H.push();
      if (!P.tempo || !P.tempo.length) P.tempo = [{ b: 0, bpm: P.bpm, curva: 0 }];
      const bb = snap(b);
      if (!P.tempo.some(q => Math.abs(q.b - bb) < 1e-6)) {
        P.tempo.push({ b: bb, bpm: Math.round(tempoEn(bb) * 100) / 100, curva: 0 });
        P.tempo.sort((x, y) => x.b - y.b);
      }
      E.reanclar(); syncTop(); renderAll();
      toast(T('Punto de tempo en ') + fmtPos(bb) + ' · ' + T('edítalo con el campo Tempo'));
    }],
    tempoMenuRampa(b),
    ['Quitar el punto de tempo de aquí', (() => {
      const bb = snap(b);
      const i = (P.tempo || []).findIndex(q => q.b > 1e-9 && Math.abs(q.b - bb) < 0.5);
      return i < 0 ? null : () => { H.push(); P.tempo.splice(i, 1); E.reanclar(); syncTop(); renderAll(); };
    })()]
  ]);

  /* doble clic en carril vacío = clip MIDI nuevo */
  $('#lanes').ondblclick = e => {
    if (e.target.closest('.clip')) return;
    const lane = e.target.closest('.lane'); if (!lane) return;
    const i = +lane.dataset.i, t = P.tracks[i];
    const r = $('#lanes').getBoundingClientRect();
    const b = snap(Math.max(0, (e.clientX - r.left) / V.ppb));
    if (t.type !== 'midi') { toast('Arrastra un audio aquí desde el navegador'); return; }
    if (t.clips.some(c => b < c.start + c.len - 1e-6 && b + P.sigN > c.start + 1e-6)) return;
    H.push();
    /* Sin bucle. Un clip que nace en bucle no se puede alargar arrastrando su
       borde derecho: el borde mueve `len`, la repeticion sigue midiendo un
       compas y lo unico que se consigue es que el mismo compas suene cuatro
       veces. La regla es: un clip que creas VACIO es un lienzo y se alarga
       escribiendo, asi que nace sin bucle; un clip que nace CON material —una
       toma, un volcado del euclideo o de la Touring— es ese material, y ahi el
       bucle si tiene sentido. El tirador `.rl` y el menu contextual siguen
       encendiendolo cuando de verdad quieres repetir. */
    const c = { id: uid('c'), name: 'MIDI', start: b, len: P.sigN, loop: false, loopLen: P.sigN, notes: [] };
    t.clips.push(c); prZoomNuevo(c, barraEn(b).n); setSelection([c.id], c.id); V.selTrack = i; renderAll(); showDetail('pr');
  };
  /* La guía se engancha al contenedor con scroll, no a #lanes: así sigue
     saliendo cuando el puntero pasa por encima de un clip —que es justo donde
     se va a cortar— y desaparece al salir del área. */
  const lw = $('#lanesWrap');
  lw.addEventListener('pointermove', e => { if (V.tool === 'cut') guiaCorte(e.clientX); });
  lw.addEventListener('pointerleave', () => guiaCorte(null));
  lw.addEventListener('scroll', () => guiaCorte(null));

  /* Botón derecho sobre el rango marcado: sus operaciones. Sobre un clip
     manda el menú del clip, que ya estaba. */
  $('#lanes').addEventListener('contextmenu', e => {
    if (!V.rango || e.target.closest('.clip')) return;
    const r = $('#lanes').getBoundingClientRect();
    const b = (e.clientX - r.left) / V.ppb;
    if (b < V.rango.a - 0.001 || b > V.rango.b + 0.001) return;
    e.preventDefault(); e.stopPropagation(); rangoMenu(e);
  }, true);

  $('#lanes').onpointerdown = e => {
    if (e.button !== 0) return;
    if (V.tool !== 'range' && e.target.closest('.clip')) return;
    const lane = e.target.closest('.lane');
    if (lane) V.selTrack = +lane.dataset.i;
    const r = $('#lanes').getBoundingClientRect();
    const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    const before = new Set(V.sel);
    if (!add) { V.sel.clear(); V.selClipId = null; }
    renderHeads(); renderLanes();
    const band = $('#band');
    let dragging = false;
    /* Con la herramienta Selección, arrastrar marca un RANGO DE TIEMPO sobre
       las pistas que cruza, no clips sueltos: es lo que hace falta para
       borrar un compás, insertar silencio o recortar a lo marcado. Con el
       puntero sigue siendo el marquee de siempre. */
    if (V.tool === 'range') { arrastrarRango(e); return; }
    const mv = ev => {
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      dragging = true; band.classList.add('on');
      const L = Math.min(x0, x), T = Math.min(y0, y), W = Math.abs(x - x0), Hh = Math.abs(y - y0);
      band.style.cssText = `left:${L}px;top:${T}px;width:${W}px;height:${Hh}px`;
      band.classList.add('on');
      // qué clips cruza el rectángulo
      const b0 = L / V.ppb, b1 = (L + W) / V.ppb;
      const hit = new Set(add ? before : []);
      P.tracks.forEach((t, ti) => {
        const ty = trackY(ti), th = TH(t);
        if (ty + th < T || ty > T + Hh) return;
        t.clips.forEach(c => { if (c.start + c.len > b0 && c.start < b1) hit.add(c.id); });
      });
      setSelection([...hit], [...hit][0]);
      invalidar('lanes');   // coalescido: el marquee recorría todos los clips por evento
    };
    const up = () => {
      band.classList.remove('on');
      if (dragging) { if (V.sel.size) toast(V.sel.size + ' clip(s) seleccionados'); return; }

      // Clic simple sin arrastre sobre zona vacía de una pista MIDI: crea un
      // clip de un compás. En pistas de audio no se hace nada, porque ahí
      // el material entra arrastrando un archivo.
      if (V.tool !== 'sel' || !lane || add) return;
      const tr = P.tracks[+lane.dataset.i];
      if (!tr || tr.type !== 'midi') return;
      const b = snap(Math.max(0, x0 / V.ppb));
      const largo = P.sigN;
      if (tr.clips.some(c => b < c.start + c.len - 1e-6 && b + largo > c.start + 1e-6)) return;
      H.push();
      // sin bucle, por lo mismo que el de doble clic: nace vacio, se alarga escribiendo
      const c = { id: uid('c'), name: 'MIDI', start: b, len: largo, loop: false, loopLen: largo, notes: [] };
      tr.clips.push(c); prZoomNuevo(c, barraEn(b).n);
      setSelection([c.id], c.id); V.selTrack = +lane.dataset.i;
      renderAll(); showDetail('pr');
    };
    arrastre(e, { umbral: 3, onMove: mv, onEnd: up });
  };

  /* arrastrar y soltar */
  wrap.addEventListener('dragover', e => { e.preventDefault(); $('#dz').classList.add('on'); });
  wrap.addEventListener('dragleave', () => $('#dz').classList.remove('on'));
  wrap.addEventListener('drop', async e => {
    e.preventDefault(); $('#dz').classList.remove('on');
    /* Un proyecto —un set de Live o uno de DAWning— se abre caiga donde caiga,
       también encima de la pista de transposición (12-oct-2026). Lo soltado
       se lee ANTES de esperar a nada: después del primer `await` el arrastre
       ya no da ni la lista de archivos. */
    const archivos = [...e.dataTransfer.files], soltados = soltadoProyecto(e.dataTransfer);
    /* Un set de Live entra por Ableton para Mac, como con Importar de
       Ableton Live… (11-oct-2026). */
    const als = archivos.find(f => /\.als$/i.test(f.name));
    if (als) { importarDeAbleton(als); return; }
    /* Un .dawproject, o una sesión AAF —el .aaf solo, con sus audios al
       lado, o la carpeta que lo lleva todo—, se abren como al importarlos
       (19-dic-2026). */
    const dwp = archivos.find(f => /\.dawproject$/i.test(f.name));
    if (dwp) { importarDAWproject(dwp); return; }
    const aaf = archivos.find(f => /\.aaf$/i.test(f.name));
    if (aaf) { importarAAF(aaf, archivos); return; }
    if (soltados.some(x => x.tipo) && await abrirSoltado(soltados)) return;
    if (soltados.some(x => x.tipo === 'carpeta') && await AAF.carpeta(soltados)) return;
    const r = $('#lanes').getBoundingClientRect();
    const beat = Math.max(0, (e.clientX - r.left) / V.ppb);
    let y = e.clientY - r.top, i = 0, acc = TP_H();
    if (y < acc) { toast('La pista de transposición no lleva clips: suelta el audio en otra pista'); return; }
    for (; i < P.tracks.length; i++) { acc += TH(P.tracks[i]); if (y < acc) break; }
    /* Debajo de la última pista no hay pista: el audio que caiga ahí se lleva
       una nueva —una por archivo, si se sueltan varios—. Lo demás que se
       suelte ahí —un efecto, un instrumento— va a la última, como siempre. */
    const vacio = i >= P.tracks.length;
    i = clamp(i, 0, P.tracks.length - 1);
    if (archivos.length) {
      for (const f of archivos) {
        if (!/audio|\.(wav|aif|aiff|mp3|m4a|flac|ogg)$/i.test(f.type + f.name)) continue;
        FILES.set(f.name, f);
        await dropPayload({ k: 'file', n: f.name }, vacio ? DROP_NUEVA : i, beat);
      }
      return;
    }
    const d = e.dataTransfer.getData('text/plain'); if (!d) return;
    const pl = JSON.parse(d);
    if (pl && pl.k === 'reorder') { if (DEV_ARRASTRE) devLlevar(DEV_ARRASTRE, i, null, e.altKey); return; }
    dropPayload(pl, vacio && (pl.k === 'file' || pl.k === 'buf' || pl.k === 'canal') ? DROP_NUEVA : i, beat, null, !vacio);
  });

  /* panel de detalle */
  $$('#dTabs .pill').forEach(b => b.onclick = () => { plegarDetalle(false); showDetail(b.dataset.p); });
  $('#dFold').onclick = () => plegarDetalle();
  { const b = $('#bFold'); if (b) b.onclick = () => plegarNavegador(); }
  $('#dGrip').onpointerdown = e => {
    e.preventDefault();
    if ($('#detail').classList.contains('altoraids')) return;   // Dispositivos: alto fijo
    const y0 = e.clientY, h0 = $('#detail').offsetHeight;
    arrastre(e, {
      onMove: ev => {
        $('#detail').style.height = clamp(h0 + y0 - ev.clientY, 100, innerHeight - 200) + 'px';
        // solo el panel de detalle depende de este alto: no hay que reconstruir
        // carriles, mezclador ni navegador. Y va invalidado, así que se repinta
        // una vez por fotograma en vez de una por evento de puntero.
        invalidar('detail');
      },
      onEnd: () => invalidar('detail')
    });
  };
  $('#prScroll').onscroll = () => { drawKeys(); rejillaPRInvalidar(); };
  $('#prScroll').addEventListener('scroll', () => {
    $('#velScroll').scrollLeft = $('#prScroll').scrollLeft;
    $('#prLoopScroll').scrollLeft = $('#prScroll').scrollLeft;
    $('#prIniScroll').scrollLeft = $('#prScroll').scrollLeft;
  });
  $('#prLoop').onclick = () => {
    const s2 = selClip(); if (!s2 || s2.t.type !== 'midi') return;
    H.push(); s2.c.loop = !s2.c.loop;
    if (s2.c.loop && (!s2.c.loopLen || s2.c.loopLen <= 0.01)) s2.c.loopLen = Math.max(0.25, s2.c.len);
    if (s2.c.loop) s2.c.loopA = s2.c.loopA || 0;
    clipsTocados([s2.c.id], [s2.t]);
  };
  bucCamposEnganchar('pr', () => { const s = selClip(); return s && s.t.type === 'midi' ? s : null; });
  $('#prScroll').addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); prZoomH(e.deltaY > 0 ? .88 : 1.14); }
  }, { passive: false });

  /* piano roll: acciones */
  /* Con varios clips abiertos, cada botón trabaja en cada uno con sus notas
     (`dianas`): las elegidas de ese clip, o todas si no hay nada elegido. */
  const withClip = fn => { const s = selClip(); if (s && s.t.type === 'midi') { H.push(); prClipsEditor(s.c).forEach(cl => fn(cl)); renderPR(); renderLanes(); } };
  const withActivo = fn => { const s = selClip(); if (s && s.t.type === 'midi') { H.push(); fn(s.c); renderPR(); renderLanes(); } };
  const dianas = c => NSEL.size ? c.notes.filter(n => NSEL.has(n)) : c.notes;
  /* Cuantizar. Antes era `n.s = snap(n.s)` y con eso se colaban cuatro fallos:
     no hacía nada con la rejilla en «Off», empujaba las últimas notas justo
     sobre el final del clip —donde el planificador las descarta y enmudecen—,
     apilaba dos notas de la misma altura en el mismo instante (nota colgada)
     y no tenía ni fuerza ni swing.
     SIN SWING desde el 24-sep-2026, a petición de Lord Labsubs: el swing es el
     Groove del proyecto, que se aplica AL SONAR a todos los clips. Cuantizar
     con swing lo grababa en las notas y el Groove se lo sumaba encima —dos
     balanceos, y con convenciones distintas (aquí el tresillo era 33 %, en
     el Groove 66,67)—. Ahora cuantizar lleva a la rejilla RECTA. */
  function cuantizar(finTambien) {
    const g = prRejilla();
    if (!(g > 0)) { toast('La rejilla está en «Off»: elige una para cuantizar'); return; }
    const f = clamp((parseFloat($('#prQStr').value) || 0) / 100, 0, 1);
    const destino = s => Math.round(s / g) * g;
    withClip(c => {
      const tope = prTope(c), rep = repLen(c, { type: 'midi' });
      const vistas = new Set(), sobran = [];
      dianas(c).slice().sort((a, b) => a.s - b.s || a.p - b.p).forEach(n => {
        if (finTambien) {
          // El final se lleva a la línea de rejilla más cercana, pero nunca por
          // debajo de una división: si no, una nota corta se aplastaba al mínimo.
          const k = Math.max(Math.round((n.s + n.l) / g), Math.floor(n.s / g + 1e-9) + 1);
          n.l = clamp(k * g - n.s, PR_MIN_LEN, Math.max(PR_MIN_LEN, rep - n.s));
        } else {
          let d = destino(n.s);
          // Si el destino cae sobre el final del clip —donde el planificador la
          // descarta y la nota enmudece— se retrocede una línea de rejilla, en
          // vez de amontonarlo todo contra el tope.
          while (d > tope && d - g >= 0) d -= g;
          n.s = clamp(n.s + (d - n.s) * f, 0, tope);
          n.l = Math.max(PR_MIN_LEN, Math.min(n.l, rep - n.s));
        }
        const k = n.p + '@' + n.s.toFixed(4);
        if (vistas.has(k)) sobran.push(n); else vistas.add(k);
      });
      sobran.forEach(n => { const i = c.notes.indexOf(n); if (i >= 0) c.notes.splice(i, 1); NSEL.delete(n); });
      if (sobran.length) toast(sobran.length + ' nota(s) duplicada(s) fusionada(s)');
    });
    if (E.playing) E.repicarMidi();
  }
  $('#prQuant').onclick = () => cuantizar(false);
  $('#prQLen').onclick = () => cuantizar(true);
  /* La cantidad de humanización iba atada a la rejilla del arreglo (±19 ms con
     1/8 a 138 BPM) y cambiaba sola al tocar un desplegable de otra barra. */
  $('#prHum').onclick = () => withClip(c => {
    const ms = clamp(parseFloat($('#prHumMs').value) || 0, 0, 200);
    const pulsos = ms / 1000 * P.bpm / 60, tope = prTope(c);
    dianas(c).forEach(n => {
      n.s = clamp(n.s + (Math.random() * 2 - 1) * pulsos, 0, tope);
      n.v = clamp(Math.round(n.v + (Math.random() * 2 - 1) * 11), 1, 127);
    });
  });
  /* Legato encadenaba por tiempo sin separar por altura, así que dentro de un
     acorde cada voz chocaba con su hermana y quedaba reducida a un 1/64. */
  $('#prLegato').onclick = () => withClip(c => {
    const rep = repLen(c, { type: 'midi' });
    // Cada nota se estira hasta el siguiente ATAQUE, no hasta la siguiente nota
    // del array: así un acorde entero llega junto al evento siguiente en vez de
    // que cada voz choque con su hermana y quede en un 1/64. Como tope adicional,
    // nunca se solapa con la próxima nota de la misma altura.
    const ataques = [...new Set(c.notes.map(n => n.s))].sort((a, b) => a - b);
    const porAltura = new Map();
    c.notes.forEach(n => { if (!porAltura.has(n.p)) porAltura.set(n.p, []); porAltura.get(n.p).push(n); });
    porAltura.forEach(v => v.sort((a, b) => a.s - b.s));
    dianas(c).forEach(n => {
      const sigAtaque = ataques.find(x => x > n.s + 1e-6);
      const sigIgual = porAltura.get(n.p).find(x => x.s > n.s + 1e-6);
      const fin = Math.min(sigAtaque != null ? sigAtaque : rep, sigIgual ? sigIgual.s : rep, rep);
      n.l = clamp(fin - n.s, PR_MIN_LEN, Math.max(PR_MIN_LEN, rep - n.s));
    });
  });
  $('#prDup').onclick = () => withActivo(c => { prDuplicar(c); if (E.playing) E.repicarMidi(); });
  /* Transformadores MIDI: el desplegable y OK (banner TRANSFORMADORES MIDI). Sin
     notas no apila un paso de deshacer vacío. */
  prTransLlenar();
  $('#prTransOk').onclick = () => {
    const s = selClip(); if (!s || s.t.type !== 'midi') return;
    const id = $('#prTrans').value, nom = prTransNombre(id); if (!nom) return;
    if (!prNotasEditor(s.c).length) { toast(T('Sin notas que transformar')); return; }
    H.push();
    /* Con varios clips, cada uno con lo suyo: el que no tiene nada elegido
       —habiendo algo elegido en otro— se queda como está. */
    const hayEleg = NSEL.size > 0, r = { n: 0, nuevas: 0, todas: [] };
    prClipsEditor(s.c).forEach(cl => {
      if (hayEleg && !(cl.notes || []).some(n => NSEL.has(n))) return;
      const r1 = prTransformar(cl, id, P.key, { sel: NSEL, g: prRejilla(), ppms: (P.bpm || 120) / 60000 });
      r.n += r1.n || 0; r.nuevas += r1.nuevas || 0; r.todas.push(...(r1.todas || []));
    });
    NSEL.clear(); (r.todas || []).forEach(n => NSEL.add(n));
    renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
    const cuantas = r.n + (r.nuevas || 0);
    toast(PR_TRANS_ESCALA.has(id)
      ? T('{x} · {n} notas · {e}').replace('{x}', T(nom)).replace('{n}', cuantas).replace('{e}', noteName(60 + P.key.root).replace(/\d/, '') + ' ' + T(P.key.scale))
      : T('{x} · {n} notas').replace('{x}', T(nom)).replace('{n}', cuantas));
  };
  $('#prGridSel').onchange = () => renderPR();
  $('#prScaleLock').onchange = () => renderPR();
  $('#prGhost').onchange = e => { V.fantasmas = e.target.checked; renderPR(); };
  /* Qué pistas se ven como fantasmas: con el botón derecho sobre la casilla, y
     en el menú de la rejilla (`prFantasmasItems`). En la barra no cabía un
     botón más. */
  $('#prGhost').parentElement.oncontextmenu = e => { e.preventDefault(); menu(e, prFantasmasItems()); };
  [[EN, { 'Dibujar lo que tocan las demás pistas MIDI, cada una en su color': 'Draw what the other MIDI tracks play, each in its colour',
    'Fantasmas de': 'Ghosts of', 'No hay otras pistas MIDI': 'There are no other MIDI tracks',
    'Todas': 'All', 'Ninguna': 'None' }],
   [CATALA, { 'Dibujar lo que tocan las demás pistas MIDI, cada una en su color': 'Dibuixar el que toquen les altres pistes MIDI, cadascuna del seu color',
    'Fantasmas de': 'Fantasmes de', 'No hay otras pistas MIDI': 'No hi ha altres pistes MIDI',
    'Todas': 'Totes', 'Ninguna': 'Cap' }]]
    .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
  // renderPR y no sólo el carril: la curva encima de las notas sigue al carril MPE puesto
  $('#prLane').onchange = () => { if (acCarrilCambio()) return; const sc = selClip(); if (sc && sc.t.type === 'midi') renderPR(); };
  $('#prForma').onclick = e => prFormaMenu(e);
  /* Los ajustes propios del piano roll —rejilla, longitud, carril y las tres
     cifras de cuantización— y algún control suelto más. El valor de fábrica no
     se copia aquí: se toma del propio control en el arranque, que es cuando
     todavía tiene el que trae el HTML. Así no hay una segunda lista que se
     desincronice al cambiar un `selected`. */
  const comoNace = (id, tras) => {
    const n = $('#' + id); if (!n) return;
    const v0 = n.type === 'checkbox' ? n.checked : n.value;
    restaurable(n, v0, x => {
      if (n.type === 'checkbox') n.checked = !!x; else n.value = x;
      tras ? tras(x) : n.dispatchEvent(new Event('change'));
    });
  };
  ['prGridSel', 'prLen', 'prLane'].forEach(id => comoNace(id));
  ['prQStr', 'prHumMs', 'prTrans'].forEach(id => comoNace(id, () => { }));
  comoNace('prScaleLock', () => renderPR());
  comoNace('prGhost', v => { V.fantasmas = !!v; renderPR(); });
  const plegar = (v, ajustar) => {
    prPlegadoAlClip('escala', !!v);
    V.prPlegado = !!v; PR_FILAS = null;
    if (v && V.prPlegNotas) { V.prPlegNotas = false; $('#prFoldNotas').checked = false; }
    const sc = selClip();
    renderPR();
    /* El alto cambia: hay que recolocar la vista. Con el clic, AJUSTAR AL CLIP
       (las notas a lo alto y el contenido a lo ancho), como el botón ⤢. */
    if (sc && sc.t.type === 'midi') { if (ajustar) prAjustarClip(); else centrarPR(sc.c); }
    prPadsAlDia();
    toast(V.prPlegado && PR_PADS ? T('Plegado a los pads · sólo las filas con sonido o con notas') : V.prPlegado
      ? T('Escala plegada · sólo las filas de') + ' ' + noteName(60 + P.key.root).replace(/\d/, '') + ' ' + T(P.key.scale)
      : 'Escala desplegada · las 128 filas', 2600);
  };
  comoNace('prFold', v => plegar(v));
  $('#prFold').onchange = e => plegar(e.target.checked, true);
  /* Plegar a notas: sólo las alturas que usa el clip. Quita «Plegar escala» (o
     «a los pads»): dos plegados a la vez no tienen una lectura clara. */
  const plegarNotas = (v, ajustar) => {
    prPlegadoAlClip('notas', !!v);
    V.prPlegNotas = !!v; PR_FILAS = null;
    if (v && V.prPlegado) { V.prPlegado = false; $('#prFold').checked = false; }
    const sc = selClip();
    renderPR();
    if (sc && sc.t.type === 'midi') { if (ajustar) prAjustarClip(); else centrarPR(sc.c); }
    toast(!V.prPlegNotas ? T('Notas desplegadas · las 128 filas')
      : PR_USADAS.size ? T('Plegado a notas · sólo las filas que usa el clip')
      : T('El clip no tiene notas: las filas se pliegan en cuanto escribas alguna'), 2600);
  };
  comoNace('prFoldNotas', v => plegarNotas(v));
  $('#prFoldNotas').onchange = e => plegarNotas(e.target.checked, true);

  /* editor de audio */
  /* El algoritmo y el Flux van por separado: elegir uno no toca el otro, así
     que el botón Flux dice lo mismo en los tres modos (7-oct-2026). */
  $('#warpSel').onchange = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) return;
    const a = $('#warpSel').value;
    H.push(); s.c.algo = a; clipsTocados([s.c.id], [s.t]);
    toast(FLUX_MOTOR_AVISO[a] || '');
  };
  $('#aeWarpOn').onclick = () => { const s = selClip(); if (!s) return; H.push(); s.c.warp = !s.c.warp; clipsTocados([s.c.id], [s.t]); };
  /* Los conmutadores del clip vuelven a lo que trae un clip recién creado:
     warp apagado, motor granular, sin bucle, fundidos automáticos puestos. */
  restaurable($('#aeWarpOn'), false, v => {
    const s = selClip(); if (!s) return;
    s.c.warp = v; clipsTocados([s.c.id], [s.t]);
  }, 1);
  restaurable($('#warpSel'), 'gr', v => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) return;
    H.push(); s.c.algo = v; $('#warpSel').value = v; clipsTocados([s.c.id], [s.t]);
  });
  $('#aeBpm').onchange = () => { const s = selClip(); if (s) { s.c.clipBpm = clamp(parseFloat($('#aeBpm').value) || 120, 20, 400); clipsTocados([s.c.id], [s.t]); } };
  makeDrag($('#aeBpm'), null, () => (deFabrica('bpm') || 120).toFixed(2));
  $('#aeComp').onchange = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) return;
    const comp = parseFloat($('#aeComp').value) || 0;
    H.push();
    s.c.comp = comp || 0;
    if (!comp) { clipsTocados([s.c.id], [s.t]); return; }
    const r = bpmDeCompases(s.c, comp);
    if (!r) { toast(T('Este clip no tiene audio que medir')); return; }
    /* Decir los compases no es sólo calcular el tempo: es pedir que el clip
       CUADRE. Así que además se enciende el warp y el clip pasa a ocupar
       exactamente esos compases al tempo del proyecto, que es el gesto
       completo y lo que evita tener que ajustar el largo a mano después. */
    s.c.clipBpm = +r.bpm.toFixed(4);
    s.c.warp = true;
    s.c.len = r.pulsos;
    if (s.c.loop && s.c.loopLen > 0.01) s.c.loopLen = r.pulsos;
    clipsTocados([s.c.id], [s.t]);
    renderAll();
    toast(comp + (comp === 1 ? T(' compás') : T(' compases')) + ' · '
      + r.bpm.toFixed(2) + ' BPM · ' + T('el clip cuadra con el proyecto'));
  };
  $('#aeDetect').onclick = async () => {
    const s = selClip(); if (!s || !BUFFERS.has(s.c.bufId)) return;
    const btn = $('#aeDetect'); btn.disabled = true;
    const rot = btn.textContent;
    const det = await detectBPM(BUFFERS.get(s.c.bufId), f => { btn.textContent = Math.round(f * 100) + '%'; });
    btn.textContent = rot; btn.disabled = false;
    /* Con los compases puestos, el detector tiene un patrón. Lo que un detector
       de tempo acierta casi siempre es la FIGURA y lo que falla es la octava
       —da la mitad, el doble, o tres cuartos con material en tresillos—, así
       que se busca la relación simple que más acerca su resultado al tempo que
       sale de la división y se corrige sólo si cae cerca. Si no cae cerca, se
       respeta lo detectado y se avisa: puede que los compases estén mal
       puestos, y no es el programa quien decide eso. */
    const patron = bpmDeCompases(s.c, s.c.comp || 0);
    let bpm = det.bpm, nota = '';
    if (patron) {
      const rel = [1, 2, 0.5, 1.5, 2 / 3, 3, 1 / 3, 4, 0.25];
      let mejor = det.bpm, dif = Infinity, cual = 1;
      for (const q of rel) {
        const v = det.bpm * q, e = Math.abs(v - patron.bpm) / patron.bpm;
        if (e < dif) { dif = e; mejor = v; cual = q; }
      }
      if (dif < 0.06) {
        bpm = +mejor.toFixed(4);
        nota = cual === 1 ? ' · ' + T('coincide con los compases')
          : ' · ' + T('corregido con los compases') + ' (×' + (+cual.toFixed(3)) + ')';
      } else {
        nota = ' · ' + T('no cuadra con los compases puestos') + ' (' + patron.bpm.toFixed(2) + ')';
      }
    }
    H.push(); s.c.clipBpm = bpm; clipsTocados([s.c.id], [s.t]);
    /* La otra octava puede ser la mitad o el doble (12-oct-2026: antes sólo
       se ofrecía la mitad). Todo por `T`, con el número en un hueco: el aviso
       entero salía en castellano con la interfaz en inglés. */
    const otra = det.alterna && !patron
      ? ' · ' + T(det.alterna < det.bpm ? 'también podría ser {n}, a mitad de tiempo' : 'también podría ser {n}, a doble tiempo').replace('{n}', det.alterna) : '';
    toast(T('Tempo detectado: {n} BPM').replace('{n}', +bpm.toFixed(2)) + ' · '
      + T(det.conf >= 0.5 ? 'confianza alta' : det.conf >= 0.25 ? 'confianza media' : 'confianza baja, compruébalo')
      + ' (' + det.conf.toFixed(2) + ')' + otra + nota,
      det.conf < 0.25 || (det.alterna && !patron) || /no cuadra/.test(nota) ? 7000 : 4000);
  };
  $('#aeTr').onchange = () => { const s = selClip(); if (s) { s.c.transpose = clamp(parseInt($('#aeTr').value) || 0, -24, 24); clipsTocados([s.c.id], [s.t]); } };
  makeDrag($('#aeTr'), () => { }, 0);
  $('#aeGain').onchange = () => { const s = selClip(); if (s) { s.c.gain = clamp(parseFloat($('#aeGain').value) || 0, -40, 24); clipsTocados([s.c.id], [s.t]); } };
  makeDrag($('#aeGain'), () => { }, 0);
  $('#aeLoop').onclick = () => {
    const s = selClip(); if (!s) return;
    H.push(); s.c.loop = !s.c.loop;
    if (s.c.loop && (!s.c.loopLen || s.c.loopLen <= 0.01)) s.c.loopLen = Math.max(0.25, naturalLen(s.c, s.t) || s.c.len);
    if (s.c.loop) s.c.loopA = s.c.loopA || 0;
    clipsTocados([s.c.id], [s.t]);
  };
  bucCamposEnganchar('ae', () => { const s = selClip(); return s && clipsDeAudio(s.t) ? s : null; });
  restaurable($('#aeLoop'), false, v => {
    const s = selClip(); if (!s) return;
    s.c.loop = v; clipsTocados([s.c.id], [s.t]);
  }, 1);
  /* El mismo tope que al arrastrar —lo que deja el otro fundido— y no la mitad
     del clip; y `clipsTocados`, para que con el transporte en marcha se oiga ya. */
  const setFade = (which, ms) => {
    const s = selClip(); if (!s) return;
    H.push();
    const otro = which === 'fin' ? (s.c.fout || 0) : (s.c.fin || 0);
    s.c[which] = clamp(aeFundidoPulsos(s, which, ms), 0, Math.max(0, s.c.len - otro));
    delete s.c[which + 'A'];
    clipsTocados([s.c.id], [s.t]);
  };
  $('#aeFin').onchange = () => setFade('fin', parseFloat($('#aeFin').value) || 0);
  $('#aeFout').onchange = () => setFade('fout', parseFloat($('#aeFout').value) || 0);
  makeDrag($('#aeFin'), null, 0); makeDrag($('#aeFout'), null, 0);
  /* La curva de cada fundido: el botón enseña la que hay y abre las cuatro. */
  [['aeFinC', 'fin'], ['aeFoutC', 'fout']].forEach(([id, cual]) => {
    const pon = k => { const s = selClip(); if (s && clipsDeAudio(s.t) && CRUCES.curva(s.c, cual) !== k) CRUCES.ponCurva(s.t, s.c, cual, k); };
    $('#' + id).onclick = () => { const s = selClip(); if (s && clipsDeAudio(s.t)) menuBajoBoton($('#' + id), CRUCES.itemsCurva(s.t, s.c, cual)); };
    restaurable($('#' + id), 0, k => { cerrarMenus(); pon(k); });
  });
  $('#aeAuto').onclick = () => {
    V.autoFade = !V.autoFade;
    $('#aeAuto').classList.toggle('on', V.autoFade);
    toast(V.autoFade ? 'Fundidos automáticos al solapar clips' : 'Fundidos manuales');
  };
  restaurable($('#aeAuto'), true, v => {
    V.autoFade = v; $('#aeAuto').classList.toggle('on', v);
  });
  $('#aeZoomTodo').onclick = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) return;
    AE.a = 0; AE.b = s.c.len; renderAE();
  };
  /* Recortar a lo seleccionado en la regla: el clip se queda con ese tramo y
     el contenido no se mueve, porque el offset avanza lo mismo que el inicio. */
  $('#aeRecortar').onclick = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) { toast('Selecciona un clip de audio'); return; }
    const c = s.c;
    if (AE.selA == null || AE.selB == null || AE.selB - AE.selA < 0.01) {
      toast('Arrastra en la regla de arriba para marcar el tramo que quieres conservar', 5000); return;
    }
    H.push();
    const a2 = AE.selA, b2 = AE.selB;
    /* EN BUCLE el eje del editor es el MATERIAL (ver `aeLargo`), no el clip:
       se recorta el material y el clip se queda donde está y con su largo
       (Lord Labsubs, 4-oct-2026). La entrada y el tramo que se repite se
       ajustan a lo que queda: con la selección abarcándolos, suena igual; si
       el tramo que se repite cae fuera, se repite la selección entera. El
       contenido se corre como sin bucle —con marcadores, los marcadores; ver
       `correrContenido`—, que en bucle no los tocaría. */
    if (bucEn(c)) {
      const A = bucA(c), L = c.loopLen, I0 = bucIni(c);
      const ini = Math.max(a2, A), fin = Math.min(b2, A + L);
      c.loop = false; correrContenido(c, a2); c.loop = true;
      if (fin - ini > 0.01) { c.loopA = +(ini - a2).toFixed(9); c.loopLen = +(fin - ini).toFixed(9); }
      else { c.loopA = 0; c.loopLen = +(b2 - a2).toFixed(9); }
      // el inicio de reproducción se corre con el material; fuera de él, al principio
      c.ini = I0 > a2 + 1e-9 && I0 < b2 - 1e-9 ? +(I0 - a2).toFixed(9) : 0;
      AE.a = 0; AE.b = aeLargo(c); AE.selA = AE.selB = null; AE.cur = null;
      clipsTocados([c.id], [s.t]); renderAE();
      toast(T('Material recortado a {n} pulsos').replace('{n}', (b2 - a2).toFixed(2)));
      return;
    }
    correrContenido(c, a2);
    c.start += a2; c.len = b2 - a2;
    if (!c.loop) c.loopLen = c.len;
    c.fin = Math.min(c.fin || 0, c.len); c.fout = Math.min(c.fout || 0, c.len);
    AE.a = 0; AE.b = c.len; AE.selA = AE.selB = null; AE.cur = null;
    clipsTocados([c.id], [s.t]); renderAE();
    toast(T('Recortado a {n} pulsos').replace('{n}', c.len.toFixed(2)));
  };
  $('#aeXf').onclick = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) { toast('Selecciona un clip de audio'); return; }
    H.push();
    const cs = [...s.t.clips].sort((a, b) => a.start - b.start);
    const i = cs.indexOf(s.c);
    let done = 0;
    /* Si no se tocan, se SOLAPAN medio compás para poder fundir, y el audio
       se queda donde estaba en la línea de tiempo. Antes se adelantaba el
       segundo clip entero —`start` sin tocar `offset`—, así que todo lo que
       venía detrás sonaba medio compás antes: en un clip partido, el corte
       dejaba de casar y se oía un salto. Ahora cada clip crece hacia el otro
       con el audio que ya tenía escondido —el primero, lo que sigue a su
       final; el segundo, lo que precede a su principio—, repartido a medias
       si los dos tienen, y lo que no tenga uno lo pone el otro. Un clip en
       bucle no se alarga hacia atrás: correría todas sus vueltas. */
    const durBuf = c => { const bf = BUFFERS.get(c.bufId); return bf ? bf.duration : 0; };
    const pair = (a, b) => {
      let ov = (a.start + a.len) - b.start;
      if (ov <= 0.001) {
        if (Math.abs(ov) > P.sigN) return;          // demasiado lejos, no tocar
        const hueco = Math.max(0, -ov);             // si hay hueco, se cierra con lo mismo
        const want = Math.min(P.sigN / 2, a.len * .5, b.len * .5);
        // cuánto audio escondido tiene cada uno, en pulsos
        const tras = a.loop ? Infinity
          : Math.max(0, pulsosFuente(a, durBuf(a) - (a.offset || 0)) - a.len);
        const ante = b.loop ? 0 : -pulsosFuente(b, -(b.offset || 0));
        let hB = Math.min(ante, hueco + want / 2);
        let hA = Math.min(tras, hueco + want - hB);
        hB = Math.min(ante, hueco + want - hA);
        if (hA + hB <= hueco + 0.001) return;       // ninguno tiene con qué
        a.len += hA; if (!a.loop) a.loopLen = a.len;
        b.start -= hB; b.len += hB; if (!b.loop) b.loopLen = b.len;
        correrContenido(b, -hB, b.start + hB);
        ov = hA + hB - hueco;
      }
      ov = Math.min(ov, a.len, b.len);
      const k = CRUCES.comun(a, b);
      a.fout = ov; b.fin = ov; CRUCES.escribe(a, 'fout', k); CRUCES.escribe(b, 'fin', k); done++;
      tocados.push(a.id, b.id);
    };
    const tocados = [];
    if (i > 0) pair(cs[i - 1], s.c);
    if (i < cs.length - 1) pair(s.c, cs[i + 1]);
    clipsTocados(tocados, [s.t]);
    toast(done === 1 ? T('1 fundido cruzado creado') : done ? T('{n} fundidos cruzados creados').replace('{n}', done) : 'No hay clips contiguos con los que fundir');
  };
  $('#aeAnti').onclick = () => {
    const s = selClip(); if (!s || !clipsDeAudio(s.t)) return;
    H.push();
    if (s.c.anticlic === false) delete s.c.anticlic; else s.c.anticlic = false;
    clipsTocados([s.c.id], [s.t]);
    $('#aeAnti').classList.toggle('on', s.c.anticlic !== false);
  };
  $('#aeRev').onclick = async () => {
    const s = selClip(); if (!s || !BUFFERS.has(s.c.bufId)) return;
    /* Del disco: el audio entero, un rato; la copia invertida queda en memoria. */
    const s0 = BUFFERS.get(s.c.bufId);
    if (s0.disco) {
      toast(T('Leyendo el audio del disco…'), 2000);
      try { await audioEntero(s0); } catch (e) { toast(T('No se pudo leer el audio del disco'), 5000); return; }
    }
    H.push();
    const src = BUFFERS.get(s.c.bufId);
    const b = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate);
    for (let c = 0; c < src.numberOfChannels; c++) {
      const a = src.getChannelData(c), d = b.getChannelData(c);
      for (let i = 0; i < a.length; i++) d[i] = a[a.length - 1 - i];
    }
    /* El buffer espejo estaba bien, pero c.offset se quedaba igual. La lectura
       arranca en `offset` segundos del buffer, y en el espejo ese mismo segundo
       corresponde a OTRA región del audio: en un clip recortado no se oía «esto
       mismo al revés», se oía otro trozo. Al invertir, la ventana [offset,
       offset+consumido] pasa a ser [dur−offset−consumido, dur−offset]. */
    /* El tramo que se invierte es el CONTENIDO —en bucle, la entrada más una
       vuelta—, no el largo del clip en el arreglo (4-oct-2026). */
    const c = s.c, Lc = bucEn(c) ? bucCont(c) : c.len, dur = src.duration;
    const m = warpMarcas(c);
    if (m) {
      /* Con marcadores el offset no se lee: es el MAPA lo que se da la vuelta.
         Cada anclaje (b, s) pasa a (Lc − b, dur − s), con los dos extremos
         puestos para que el espejo sea exacto también en la cabeza y la cola;
         lo que quedaba fuera del contenido no tiene espejo y se va. */
      const speed = (P.bpm || 120) / (c.clipBpm || P.bpm || 120);
      const pts = warpAnclas(c, Lc, speed);
      const lista = [{ b: 0, s: warpInterp(pts, 0, speed) }]
        .concat(pts.filter(p => p.b > 1e-6 && p.b < Lc - 1e-6))
        .concat([{ b: Lc, s: warpInterp(pts, Lc, speed) }]);
      c.marks = lista.map(p => ({ b: +(Lc - p.b).toFixed(9), s: +Math.max(0, dur - p.s).toFixed(9) }))
        .sort((x, y) => x.b - y.b);
      c.offset = c.marks[0].s;
    } else {
      const consumido = segFuente(c, 0, Lc);
      c.offset = Math.max(0, dur - (c.offset || 0) - consumido);
    }
    /* En bucle la vuelta invertida va delante: el bucle empieza en 0, y la
       entrada —que en el espejo vendría detrás— se pierde. */
    if (bucEn(c)) { c.loopA = 0; }
    s.c.bufId = addBuffer(b, (BUFNAMES.get(s.c.bufId) || 'audio') + ' ↺');
    clipsTocados([s.c.id], [s.t]);
    renderAll(); toast('Clip invertido (copia no destructiva)');
  };
  $('#aeNorm').onclick = () => {
    const s = selClip(); if (!s || !BUFFERS.has(s.c.bufId)) return;
    const src = BUFFERS.get(s.c.bufId); let pk = 0;
    if (src.disco) {
      /* Del disco: el pico sale de la onda, cuyo nivel fino guarda el mínimo y
         el máximo de verdad de cada trozo: el mismo número sin leer el archivo. */
      const pq = PEAKS.get(s.c.bufId);
      if (!pq || pq.parcial) { toast(T('La onda de este audio aún se está leyendo del disco'), 4000); return; }
      const x = pq.niveles[0].pk;
      for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
    } else
    for (let c = 0; c < src.numberOfChannels; c++) { const d = src.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); }
    if (pk < 1e-6) return;
    H.push(); s.c.gain = clamp(gainToDb(0.98 / pk), -40, 24); renderAll();
    toast(T('Ganancia del clip: ') + s.c.gain.toFixed(1) + ' dB');
  };

  /* teclado */
  addEventListener('keydown', manejarTecla);
  vigilarEstados(document);
  pistaElegidaOyente(document);       // ⌫ sobre la pista elegida
  enlaceOyente(document);             // ⌥ suspende el grupo de mezcla
  devElegidoOyente(document);         // ⌫ sobre el dispositivo elegido de la Cadena
  restaurable.soltar(document);       // un control modificado con el ratón devuelve el foco
  autoVerOyentes(document);           // la mano, para que la automatización no se pelee con ella
  // renderAll() ya solo marca: el repintado lo resuelve tick() una vez por
  // fotograma, así que un resize continuo no dispara cien reconstrucciones.
  addEventListener('resize', () => renderAll());
}


})(); // ── fin de los nombres propios
