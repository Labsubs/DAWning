/* ============================ CADENA / DISPOSITIVOS ============================ */
/* El índice de canal que entiende `dropPayload`: una pista es su posición, el
   máster es −1 y un retorno es −10 menos el suyo. La convención es de
   `dropPayload` y aquí se traduce a ella el canal que se está mirando. */
function idxDeCanal(c) {
  if (c && c.kind === 'vca') return null;        // un VCA no tiene cadena donde soltar nada
  if (!c || c.kind === 'mst') return -1;
  if (c.kind === 'ret') return -10 - P.returns.indexOf(c.t);
  return P.tracks.indexOf(c.t);
}
/* Dónde entraría en la cadena lo que se está arrastrando ahora, o `null` si no
   es un dispositivo o no tiene sitio en este canal.
   El lado se decide por el CENTRO de cada panel, que es el mismo criterio que
   usa la ficha de la tira del mezclador para elegir arriba o abajo. Y no se
   cuentan nodos: en la tira conviven TRES listas —dispositivos MIDI, instrumento y
   efectos de audio— así que cada panel lleva escritas la suya y su posición, y
   contar nodos daría el número equivocado en cuanto hubiera un dispositivo MIDI
   delante. Es el mismo fallo que el arrastre que llevaba el índice sin la
   lista, escrito en las convenciones. */
/* Reordenar arrastrando la CABECERA de un panel. Es el mismo gesto que la
   ficha de la tira del mezclador, y usa la misma barra de inserción que el
   arrastre desde el navegador: `chDonde`, `chPintarIns` y `chLimpiarIns` no se
   duplican, sólo aprenden a mirar también aquí. */
let CAB_ARRASTRE = null;
function chDonde(e) {
  const d = NAV_ARRASTRE || CAB_ARRASTRE || DEV_ARRASTRE; if (!d) return null;
  /* Un preset va donde iría su dispositivo: trae su clase en `cl`. */
  const kd = d.k === 'preset' ? d.cl : d.k;
  const clase = kd === 'fx' ? 'fx' : kd === 'mfx' ? 'mfx' : kd === 'inst' ? 'inst' : null;
  if (!clase) return null;
  const c = curChannel(); if (!c || c.kind === 'vca') return null;
  const t = c.kind === 'trk' ? c.t : null;
  // un instrumento y un dispositivo MIDI sólo tienen sitio en una pista MIDI
  if (clase !== 'fx' && (!t || t.type !== 'midi')) return null;
  const tira = $('#chBody'); if (!tira) return null;
  const paneles = [...tira.querySelectorAll('[data-lista="' + clase + '"]')];
  /* El instrumento no tiene POSICIÓN sino destino: hay uno y se sustituye. Se
     marca su panel entero —o el hueco de «sin instrumento»— y no un canto. */
  if (clase === 'inst') return { pos: null, marca: paneles[0] || null, der: false };
  /* Dentro de un corchete, el hueco de su rama (RACKS · ANIDAR); un
     dispositivo MIDI, en la cadena MIDI de una rama de una Cadena de
     instrumentos (RACKS · LA CADENA MIDI DE CADA RAMA). */
  if (clase === 'fx') { const rr = rackDonde(e, d, tira); if (rr) return rr.no ? null : rr; }
  if (clase === 'mfx') { const rr = rackDondeMidi(e, d, tira); if (rr) return rr; }
  for (const p of paneles) {
    const r = p.getBoundingClientRect();
    if (e.clientX < r.left + r.width / 2) return { pos: +p.dataset.i, marca: p, der: false };
  }
  return { pos: paneles.length, marca: paneles[paneles.length - 1] || null, der: true };
}
function chLimpiarIns() {
  const tira = $('#chBody'); if (!tira) return;
  tira.classList.remove('insvacio');
  tira.querySelectorAll('.chins').forEach(x => x.remove());
  tira.querySelectorAll('.insmarco').forEach(x => x.classList.remove('insmarco'));
}
function chPintarIns(d) {
  chLimpiarIns();
  const tira = $('#chBody'); if (!tira || !d) return;
  /* Sin panel al lado —la cadena está vacía— no hay hueco donde poner la
     barra, así que se marca el recuadro entero. */
  if (!d.marca) { tira.classList.add('insvacio'); return; }
  if (d.pos === null) { d.marca.classList.add('insmarco'); return; }   // el instrumento se sustituye
  /* En coordenadas de CONTENIDO, no de pantalla: `offsetLeft` cuenta desde la
     tira, que es el contenedor posicionado, así que la barra se desplaza con
     ella y no hay que recolocarla al hacer scroll. El hueco entre paneles son
     11 px, y el relleno de la tira otros 11: la barra cae en su mitad. */
  const barra = el('div', 'chins');
  barra.style.left = (d.der ? d.marca.offsetLeft + d.marca.offsetWidth + 4
    : d.marca.offsetLeft - 7) + 'px';
  tira.appendChild(barra);
}

/* ---------- EL DISPOSITIVO ELEGIDO ----------
   Pulsar en cualquier sitio de un panel de la Cadena —cabecera, mando,
   botón— ELIGE ese dispositivo: el panel se enmarca en el color de su familia
   y ⌫ lo quita de la cadena (Lord Labsubs, 25-oct-2026). Vale para todos:
   instrumento —una caja de ritmos es un instrumento—, dispositivos MIDI,
   efectos, moduladores, analizadores y generadores.
   Es el planteamiento de la pista elegida (`PISTA_ELEGIDA`): lo que lo dice es
   que lo ÚLTIMO que se pulsó fue ese panel, así que un oyente en captura por
   documento —también el de la ventana del mezclador— lo apunta en cada
   `pointerdown` y cualquier clic fuera de la Cadena lo apaga. Sin eso, un ⌫
   pensado para un clip se llevaría el dispositivo que se tocó hace un rato.
   Los menús (`#ctx`, `#ctxsub`) no cuentan: el botón derecho sobre un panel lo
   elige, y elegir algo en su menú no debe soltarlo.
   Se guarda el ID y no el índice: la Cadena se repinta a cada rato
   (`renderChain` vacía la tira) y el índice cambia al mover; `marcar` vuelve a
   poner la clase en el panel que lo lleve. Elegir NO repinta —cambia la clase
   y ya—: repintar en el `pointerdown` de un mando le quitaría el nodo a mitad
   del gesto.
   Con el foco en un mando por el teclado, su propio ⌫ lo devuelve a fábrica y
   corta la tecla (`stopPropagation` en `makeKnob`): ahí manda el mando. */
let DEV_ELEGIDO = null;
function devElegir(id) {
  const antes = DEV_ELEGIDO;
  DEV_ELEGIDO = id || null;
  const tira = $('#chBody'); if (!tira) return;
  /* Lo elegido entra en una Cadena plegada, o sale de ella: se repinta para
     enseñarla desplegada, o plegada otra vez (RACKS · PLEGAR UNA CADENA). */
  if (antes !== DEV_ELEGIDO && rackEnPlegada(antes) !== rackEnPlegada(DEV_ELEGIDO)) { renderChain(); return; }
  tira.querySelectorAll('[data-dev]').forEach(p =>
    p.classList.toggle('elegido', !!DEV_ELEGIDO && p.dataset.dev === DEV_ELEGIDO));
  rackMigas();                  // las migas de pan de lo elegido (RACKS · ANIDAR)
}
function devElegidoOyente(doc) {
  doc.addEventListener('pointerdown', e => {
    const x = e.target && e.target.closest ? e.target : null;
    if (x && x.closest('#ctx, #ctxsub, #menunav')) return;
    const p = x && x.closest('#chBody [data-dev]');
    const id = p ? p.dataset.dev : null;
    /* ⇧+clic elige de seguido; el botón derecho sobre lo elegido no lo suelta (RACKS · AGRUPAR). */
    if (e.shiftKey && p && rackRangoExtender(p)) return;
    if (e.button === 2 && p && DEV_RANGO && DEV_RANGO.includes(id)) return;
    if (DEV_RANGO) { DEV_RANGO = null; rackRangoPintar(); }
    if (id !== DEV_ELEGIDO) devElegir(id);
  }, true);
}
/* ⌫ con un dispositivo elegido. Lo busca por su id en el canal que se mira —en
   su cadena de audio, en la MIDI o como instrumento— y lo quita como lo hacía
   el ✕ de su cabecera (hoy, «Eliminar» del botón derecho): un paso de deshacer y sus carriles de automatización con él.
   Devuelve false si no hay nada que quitar, y el atajo sigue con lo suyo. */
function devElegidoBorrar() {
  if (!DEV_ELEGIDO) return false;
  const c = curChannel(); if (!c) return false;
  const t = c.kind === 'trk' ? c.t : null, id = DEV_ELEGIDO;
  /* En una pista, sus tres casillas; en un retorno, el máster o un VCA, sólo
     su cadena de audio (como siempre). A cualquier profundidad. */
  const base = t || { chain: c.chain };
  const dv = devPorId(base, id), w = dv ? devDonde(base, dv) : null;
  if (!dv || !w) { devElegir(null); return false; }
  const li = w.lista, enMidi = !!li && li === w.canal.midiChain;
  const tabla = !li ? INSTS : enMidi ? MIDIFX : DEVICES, audio = !enMidi;
  const nom = (tabla[dv.type] || { n: dv.type }).n;
  H.push();
  if (li) li.splice(w.i, 1); else w.canal.inst = null;
  autoPodar(c.t);                    // sus carriles se van con él, como con ✕
  rackPodarAsig(base);               // y sus asignaciones a macros
  if (audio) E.rehacerCadenas();
  DEV_ELEGIDO = null;
  renderAll();
  toast(T('Dispositivo eliminado: {x}').replace('{x}', nom));
  return true;
}
/* Lo que se acaba de AÑADIR a un canal sale elegido y a la vista: el canal
   pasa a ser el de la Cadena, el panel de detalle se despliega en ella y la
   tira se desplaza hasta el nuevo si cae fuera (Lord Labsubs, 25-oct-2026).
   `idx` es el índice de canal de `dropPayload`: −1 el máster, −10 − n un
   retorno, y si no, la pista. El canal sólo se cambia si es otro, porque
   `selectChannel` suelta la selección de clips. */
function verDispositivoNuevo(idx, dv) {
  if (!dv) return;
  const kind = idx === -1 ? 'mst' : idx <= -10 ? 'ret' : 'trk';
  const i = kind === 'ret' ? -10 - idx : idx;
  if (kind === 'trk' && !P.tracks[i]) return;
  const mismo = V.selKind === kind && (kind === 'mst' || (kind === 'trk' ? V.selTrack === i : V.selRet === i));
  if (!mismo) selectChannel(kind, i);
  DEV_ELEGIDO = dv.id || null;
  plegarDetalle(false);
  showDetail('ch');
  const p = DEV_ELEGIDO && $('#chBody [data-dev="' + DEV_ELEGIDO + '"]');
  if (p) try { p.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { globalThis.calla?.(e) }
}
Object.assign(EN, { 'Dispositivo eliminado: {x}': 'Device removed: {x}' });

/* ---------- INTERCAMBIAR POR ----------
   El botón derecho sobre un panel de la cadena cambia ese dispositivo por otro
   de su CLASE —un efecto por un efecto, un modulador por un modulador, un
   analizador, un generador o un dispositivo MIDI por otro de los suyos— en el
   mismo sitio de la cadena. Es quitar y meter en un solo paso de deshacer: el
   nuevo nace con sus valores de fábrica, y el que se va se lleva sus ajustes,
   su preset y sus carriles de automatización, como al eliminarlo con ✕.
   Lo que es del SITIO y no del dispositivo pasa al nuevo (`chHeredar`):
     · la cadena lateral (`dev.sc`), si el nuevo la admite (`sc: 1`);
     · las ocho rutas de un modulador de rutas a otro —LeFou, ModMax, Stepper
       y PeakMod: destino, cantidad y multiplicador—, que significan lo mismo
       en los cuatro (recorrido de mando, la misma clave de destino).
   Lo que apuntaba al que se va —un modulador, Randomer, un mapeo MIDI— sigue
   apuntando a su id, que ya no existe: queda marcado como al eliminarlo. */
const chFamilia = k => esModulador(k) ? 'mod' : esAnalizador(k) ? 'ana' : esGenerador(k) ? 'gen' : esRack(k) ? 'rack' : k === 'plugin' ? 'plug' : 'fx';
function chHeredar(viejo, nuevo) {
  const fv = DEVICES[viejo.type], fn = DEVICES[nuevo.type];
  if (fv && fn && fv.sc && fn.sc && viejo.sc != null) nuevo.sc = viejo.sc;
  /* Las que caben en los dos —KnobiOne tiene dieciséis y los demás ocho—, y
     el multiplicador sólo si el nuevo lo tiene. */
  if (presetConRutas(viejo.type) && presetConRutas(nuevo.type))
    for (let i = 1, nr = Math.min(modRutasN(viejo.type), modRutasN(nuevo.type)); i <= nr; i++) ['d', 'a', 'x'].forEach(s => {
      const k = 'r' + i + s;
      if (s === 'x' && nuevo.params[k] === undefined) return;
      if (viejo.params[k] !== undefined) nuevo.params[k] = presetCopia(viejo.params[k]);
    });
}
/* `li` es la lista donde vive (la cadena de audio del canal o su cadena MIDI);
   `audio` dice si hay que reconstruir el grafo, que en la MIDI no hace falta. */
function chIntercambiar(c, li, i, k, audio) {
  const viejo = li && li[i];
  if (!viejo || viejo.type === k || !(DEVICES[k] || MIDIFX[k])) return null;
  H.push();
  const nuevo = newDevice(k);
  chHeredar(viejo, nuevo);
  li[i] = nuevo;
  if (DEV_ELEGIDO === viejo.id) DEV_ELEGIDO = nuevo.id;   // el elegido era ése: lo es el nuevo
  if (c && c.t) autoPodar(c.t);       // sus carriles se van con él, como al eliminarlo
  if (c) rackPodarAsig(c.t || c);     // y sus asignaciones a macros
  if (audio) E.rehacerCadenas();
  renderAll();
  return nuevo;
}

