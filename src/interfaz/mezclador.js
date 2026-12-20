/* ============================ MEZCLADOR ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { enElCuerpo, saltarDeZona, idxDeLista, devLlevar, devDianaEn, devDianaPos, devDianaMarca, devRow, applyMeterColors, nombreDestino, ponerSalidaFisica, itemsSalida, grupoNuevoCon, itemsColor, renombrarTira, pistaSinAudio, mixStrip, mixNodos, mixSincronizarRaiz, renderMixer });
Object.defineProperties(globalThis, { ZONAS: { get: () => ZONAS, enumerable: true, configurable: true }, ENFOCABLE: { get: () => ENFOCABLE, enumerable: true, configurable: true }, DEV_ARRASTRE: { get: () => DEV_ARRASTRE, set: v => { DEV_ARRASTRE = v; }, enumerable: true, configurable: true }, MTR_TOP: { get: () => MTR_TOP, enumerable: true, configurable: true }, MTR_BOT: { get: () => MTR_BOT, enumerable: true, configurable: true }, meterNorm: { get: () => meterNorm, set: v => { meterNorm = v; }, enumerable: true, configurable: true }, MTR_TICKS: { get: () => MTR_TICKS, enumerable: true, configurable: true }, MTR_TICKS_MAY: { get: () => MTR_TICKS_MAY, enumerable: true, configurable: true }, meterDb: { get: () => meterDb, set: v => { meterDb = v; }, enumerable: true, configurable: true }, MTR_GREEN: { get: () => MTR_GREEN, enumerable: true, configurable: true }, MTR_RED: { get: () => MTR_RED, enumerable: true, configurable: true }, MIX_NOMBRE_ULT: { get: () => MIX_NOMBRE_ULT, set: v => { MIX_NOMBRE_ULT = v; }, enumerable: true, configurable: true } });
/* ---------- navegación por teclado ----------
   `enElCuerpo()` distingue «no hay nada enfocado» de «el foco está en un
   control», que es lo que decide si Tab cambia de vista o recorre los mandos.
   `saltarDeZona()` es F6: lleva el foco al primer control de la zona siguiente,
   que es cómo se entra en la interfaz sin tocar el ratón. */
function enElCuerpo() {
  const a = document.activeElement;
  return !a || a === document.body || a === document.documentElement;
}
const ZONAS = [
  ['#top', 'Transporte'],
  ['#browser', 'Navegador'],
  ['#heads', 'Pistas'],
  ['#lzRej', 'Lanzador'],
  ['#mixStrips', 'Mezclador'],
  ['#detail', 'Panel de detalle']
];
const ENFOCABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"])';
function saltarDeZona(paso) {
  const visibles = ZONAS.filter(([sel]) => {
    const n = document.querySelector(sel);
    return n && n.offsetParent !== null && n.querySelector(ENFOCABLE);
  });
  if (!visibles.length) return;
  const a = document.activeElement;
  let i = visibles.findIndex(([sel]) => { const n = document.querySelector(sel); return n && a && n.contains(a); });
  i = i < 0 ? (paso > 0 ? 0 : visibles.length - 1) : (i + paso + visibles.length) % visibles.length;
  const [sel, nombre] = visibles[i];
  const destino = document.querySelector(sel).querySelector(ENFOCABLE);
  if (!destino) return;
  destino.focus();
  toast(nombre + ' · Tab recorre los controles, Esc sale', 2000);
}
/* Escape devuelve el foco al documento, y con él Tab vuelve a cambiar de vista */
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || enElCuerpo()) return;
  const a = document.activeElement;
  if (/INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.value !== '' && a.type !== 'range') return;   // Esc ya sirve para otra cosa ahí
  a.blur();
});

/* Fila de dispositivo del mezclador: piloto ON/OFF, arrastre para reordenar, borrar */
/* Qué ficha se está arrastrando y de qué array. Vive fuera porque las fichas
   se reconstruyen a cada repintado y el arrastre cruza dos de ellas. */
let DEV_ARRASTRE = null;
/* ---------- LLEVAR UN DISPOSITIVO A OTRO CANAL ----------
   Pedido por Lord Labsubs el 18-oct-2026: arrastrar un dispositivo insertado
   de un canal a otro, desde el mezclador —la ficha de la tira— y desde la
   vista Dispositivos —la cabecera del panel, con el Arreglo o el Mezclador delante—,
   y con ⌥ copiarlo en vez de moverlo. Va con sus ajustes.
   · MOVER es el MISMO objeto: el id no cambia, así que sus carriles de
     automatización (`d:<id>:…`) se mudan con él al canal nuevo y lo que
     apuntaba a su id —un mapeo MIDI, un modulador del canal de antes— sigue
     apuntando a él.
   · COPIAR es una copia con id nuevo y SIN carriles: se copian los ajustes, no
     lo que hace en el tiempo de la otra pista. Con ⌥ dentro de la misma cadena
     también vale: es duplicarlo en el sitio donde se suelta.
   Hasta hoy soltar una ficha sobre otra cadena no hacía nada, a propósito
   (convenciones: «un arrastre que reordena una lista tiene que llevar la
   LISTA»). La sigue llevando, y es lo que deja saber de dónde sale; lo que
   cambia es que el destino se decide por la CLASE del dispositivo —uno MIDI,
   a la cadena MIDI de una pista MIDI; lo demás, a la cadena de audio del
   canal—, nunca por la lista de la ficha sobre la que cae.
   El instrumento no viaja: hay uno por pista y no se arrastra. */
function canalPorIdx(idx) {
  if (idx == null) return null;
  if (idx === -1) return P.master;
  if (idx <= -10) return P.returns[-10 - idx] || null;
  return P.tracks[idx] || null;
}
/* El canal de una lista, en el código de canal de `dropPayload` (−1 el máster,
   −10−i un retorno, el índice de la pista); `null` si no es de nadie. No vale
   devolver −1 por «no encontrado»: es el máster. */
function idxDeLista(lista) {
  if (!lista) return null;
  if (lista === P.master.chain) return -1;
  const r = P.returns.findIndex(x => x.chain === lista); if (r >= 0) return -10 - r;
  const i = P.tracks.findIndex(x => x.chain === lista || x.midiChain === lista);
  if (i >= 0) return i;
  /* La lista de una rama de una Cadena es del canal que la lleva (RACKS · ANIDAR). */
  for (const c of devCanales(P)) if (devListas(c).some(x => x.lista === lista)) return idxDeLista(c.chain);
  return null;
}
/* La lista del canal `c` en la que entra `dv`, o `null` si ahí no tiene sitio. */
function devListaDestino(c, dv) {
  if (!c || !dv) return null;
  if (MIDIFX[dv.type]) {
    if (c.type !== 'midi' || !P.tracks.includes(c)) return null;
    return c.midiChain || (c.midiChain = []);
  }
  return c.chain || null;
}
/* `origen` es `{ lista, i }`; `pos`, el hueco del destino ANTES de quitar nada
   (`null`: al final, como al soltar sobre una pista). Devuelve si hizo algo. */
function devLlevar(origen, idxDest, pos, copiar) {
  const dv = origen && origen.lista && origen.lista[origen.i]; if (!dv) return false;
  const de = canalPorIdx(idxDeLista(origen.lista)), a = canalPorIdx(idxDest);
  if (!a) return false;
  const lista = devListaDestino(a, dv);
  if (!lista) { toast(T('Los dispositivos MIDI van en pistas MIDI')); return false; }
  const misma = lista === origen.lista;
  let p = pos == null ? lista.length : clamp(pos, 0, lista.length);
  if (misma && !copiar) {
    if (origen.i < p) p--;
    if (p === origen.i) return false;
  }
  H.push();
  let nuevo = dv;
  if (copiar) {
    // como la foto de deshacer: lo que empieza por «_» es del motor, no del dispositivo
    nuevo = JSON.parse(JSON.stringify(dv, (k, v) => k.startsWith('_') ? undefined : v));
    nuevo.id = uid('d');
    rackReId(nuevo);                  // y lo de dentro de una Cadena
  } else {
    origen.lista.splice(origen.i, 1);
    if (de && de !== a && de.auto) {
      /* Con los de todo lo que lleve dentro, si es una Cadena (RACKS · ANIDAR). */
      const pres = rackIds(dv).map(id => AUTO_PRE + id + ':');
      Object.keys(de.auto).forEach(k => {
        if (!pres.some(pre => k.startsWith(pre))) return;
        (a.auto || (a.auto = {}))[k] = de.auto[k];
        delete de.auto[k];
        if (de.autoView === k) de.autoView = null;
        if (de._autoPrev === k) de._autoPrev = null;
      });
    }
  }
  /* Una cadena lateral que escucha al canal de destino se dispararía con su
     propia señal: se suelta, como cuando se borra la pista que la disparaba. */
  if (a.id != null) devsDe({ chain: [nuevo] }).forEach(x => { if (x.sc != null && x.sc === a.id) x.sc = null; });   // también lo de dentro de una Cadena
  if (de && !copiar) rackPodarAsig(de);   // lo que sale de una Cadena deja de moverlo su macro
  lista.splice(p, 0, nuevo);
  /* Los carriles de la pista ya se han mudado; los de sus clips se quedan
     con los clips, en el canal de antes, y ahí ya no son de nadie. */
  if (de && de !== a && !copiar) autoPodar(de);
  if (!MIDIFX[dv.type]) E.rehacerCadenas();
  renderAll();
  const nom = (DEVICES[dv.type] || MIDIFX[dv.type] || { n: dv.type }).n;
  const nomA = a === P.master ? T('MÁSTER') : a.name;
  if (!misma || copiar) toast(nom + ' → ' + nomA + (copiar ? ' · ' + T('copia') : ''));
  return true;
}
/* Lo que hay debajo del puntero en un arrastre de PUNTERO —el de la cabecera
   de un panel de la Cadena, que no es un arrastre del navegador y no dispara
   `dragover`—: un canal donde soltar o nada. Los destinos son los mismos que
   los del arrastre del navegador, porque `dropTarget` le deja a cada nodo
   `_canal`: las tiras del mezclador y las cabeceras del arreglo. Además, los
   carriles del arreglo por altura, como el `drop` de `#lanesWrap`. La propia
   tira de la Cadena no cuenta: allí manda `chDonde`. */
function devDianaEn(x, y) {
  const n = document.elementFromPoint(x, y); if (!n) return null;
  const tira = $('#chBody'); if (tira && tira.contains(n)) return null;
  const fila = n.closest('.dev[data-dev]');
  for (let m = n; m; m = m.parentElement) if (m._canal) return { nodo: m, idx: m._canal(), fila };
  const w = $('#lanesWrap'), ls = $('#lanes');
  if (w && ls && w.contains(n)) {
    const yy = y - ls.getBoundingClientRect().top;
    let acc = TP_H();
    if (yy < acc) return null;
    for (let i = 0; i < P.tracks.length; i++) {
      acc += TH(P.tracks[i]);
      if (yy < acc) return { nodo: document.querySelectorAll('#heads .th')[i] || null, idx: i, fila: null };
    }
  }
  return null;
}
/* Encima de una ficha de la tira del mezclador, el hueco de su lado; si la
   ficha es de la otra lista del canal (la MIDI frente a la de audio), al final. */
function devDianaPos(dn, y, dv) {
  if (!dn || !dn.fila) return null;
  const lista = devListaDestino(canalPorIdx(dn.idx), dv); if (!lista) return null;
  const j = lista.findIndex(x => x.id === dn.fila.dataset.dev); if (j < 0) return null;
  const r = dn.fila.getBoundingClientRect();
  return j + (y > r.top + r.height / 2 ? 1 : 0);
}
let DEV_DIANA = null;
function devDianaMarca(dn, y, dv) {
  if (DEV_DIANA) {
    if (DEV_DIANA.nodo) DEV_DIANA.nodo.classList.remove('drop');
    if (DEV_DIANA.fila) DEV_DIANA.fila.classList.remove('over', 'below');
  }
  DEV_DIANA = dn || null;
  if (!dn) return;
  if (dn.nodo) dn.nodo.classList.add('drop');
  if (dn.fila && devDianaPos(dn, y, dv) != null) {
    const r = dn.fila.getBoundingClientRect();
    dn.fila.classList.add('over');
    dn.fila.classList.toggle('below', y > r.top + r.height / 2);
  }
}
function devRow(dv, di, chain, onOpen) {
  /* El nombre, el de `nomDev()`: un plugin sale con el suyo (PitchNet,
     Console 1) y no como «Plugin»; si no cabe, `.nm3` lo recorta con elipsis. */
  const nombre = nomDev(dv, DEVICES[dv.type] || INSTS[dv.type] || MIDIFX[dv.type] || { n: dv.type });
  /* La familia la trae la propia ficha y no un contenedor: en la tira del
     mezclador conviven las tres —dispositivos MIDI, instrumento y efectos de
     audio— en la misma caja, así que el color no puede venir de arriba. */
  const d = el('div', 'dev fam-' + familiaDev(dv.type) + (dv.on ? '' : ' off'),
    `<span class="pw"></span>${iconoDev(dv.type)}<span class="nm3">${escHtml(nombre)}</span><span class="x">✕</span>`);
  d.dataset.dev = dv.id;
  d.title = `${nombre} — ${T(dv.on ? 'activo' : 'puenteado')}\n` +
    T('Clic en el piloto: activar o puentear\nClic en el nombre: editar\n') +
    T('Arrastra: cambiar el orden o llevarlo a otro canal (⌥: copiar)\nClic derecho: más opciones');

  const esMfx = !!MIDIFX[dv.type];
  const toggle = () => {
    H.push();
    /* Un dispositivo MIDI no está en el grafo de audio: `setDeviceOn` no lo
       encontraría, devolvería false y eso dispararía un `rebuild()` entero
       —todos los worklets abajo y arriba— para puentear algo que el motor lee
       del propio objeto. El panel ya distinguía los dos casos; esta ficha no
       tenía por qué hacerlo mientras los dispositivos MIDI no salían en la tira. */
    if (esMfx) dv.on = !dv.on;
    else if (!E.setDeviceOn(dv, !dv.on)) E.rebuild();
    d.classList.toggle('off', !dv.on);
    d.title = d.title.replace(/— (activo|puenteado|on|bypassed)/, '— ' + T(dv.on ? 'activo' : 'puenteado'));
    if (V.pane === 'ch') renderChain();
  };
  const mover = paso => {
    const to = di + paso;
    if (to < 0 || to >= chain.length) return;
    H.push(); E.moveDevice(chain, di, to); renderAll();
  };
  const borrar = () => {
    H.push(); chain.splice(di, 1);
    /* Sus carriles y sus asignaciones a macros se van con él, como con ⌫. */
    const c = canalPorIdx(idxDeLista(chain));
    if (c) { autoPodar(c); rackPodarAsig(c); }
    if (!esMfx) E.rehacerCadenas(); renderAll();
  };

  d.querySelector('.pw').onclick = e => { e.stopPropagation(); toggle(); };
  d.querySelector('.x').onclick = e => { e.stopPropagation(); borrar(); };
  d.querySelector('.nm3').onclick = e => { e.stopPropagation(); onOpen(); };
  d.onclick = e => { if (e.shiftKey) toggle(); };
  d.ondblclick = onOpen;

  d.oncontextmenu = e => {
    e.preventDefault(); e.stopPropagation();
    menu(e, [
      [dv.on ? 'Puentear' : 'Activar', toggle],
      ['Editar parámetros', onOpen],
      '-',
      ['Mover arriba', () => mover(-1)],
      ['Mover abajo', () => mover(1)],
      ['Llevar al principio', () => { if (di > 0) { H.push(); E.moveDevice(chain, di, 0); renderAll(); } }],
      ['Llevar al final', () => { if (di < chain.length - 1) { H.push(); E.moveDevice(chain, di, chain.length - 1); renderAll(); } }],
      '-',
      ['Eliminar', borrar]
    ]);
  };

  // reordenar arrastrando la fila entera
  d.draggable = true;
  d.ondragstart = e => {
    /* `copyMove`: con ⌥ el navegador pide copiar, y con sólo `move` permitido
       rechazaría el gesto. */
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/plain', JSON.stringify({ k: 'reorder', i: di }));
    /* El array de origen, por identidad. En el payload sólo viaja el índice, y
       un índice no dice DE QUÉ cadena es: soltar una ficha sobre otra de una
       cadena distinta movía el dispositivo que ocupara ese número en la de
       destino. Se notaba poco mientras la única forma de que pasara era
       arrastrar entre dos tiras; con los dispositivos MIDI y los de audio en la
       misma caja, pasa dentro de un solo canal. */
    /* `k`: su clase, para que la vista Dispositivos (`chDonde`) le pinte la barra. */
    DEV_ARRASTRE = { k: esMfx ? 'mfx' : 'fx', lista: chain, i: di };
    d.classList.add('drag');
  };
  d.ondragend = () => { DEV_ARRASTRE = null; d.classList.remove('drag'); $$('.dev.over').forEach(x => x.classList.remove('over', 'below')); };
  d.ondragover = e => {
    e.preventDefault(); e.stopPropagation();
    if (DEV_ARRASTRE) e.dataTransfer.dropEffect = e.altKey ? 'copy' : 'move';
    const r = d.getBoundingClientRect();
    d.classList.add('over');
    d.classList.toggle('below', e.clientY > r.top + r.height / 2);
  };
  d.ondragleave = () => d.classList.remove('over', 'below');
  d.ondrop = e => {
    e.preventDefault(); e.stopPropagation();
    const below = d.classList.contains('below');
    d.classList.remove('over', 'below');
    let p; try { p = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (_) { return; }
    if (!p || p.k !== 'reorder' || !DEV_ARRASTRE) return;
    /* Otra cadena, o ⌥: se lleva o se copia (banner LLEVAR UN DISPOSITIVO A
       OTRO CANAL). El hueco de esta ficha sólo vale si es la lista a la que
       va; si no —un efecto de audio sobre una ficha MIDI—, al final. */
    if (DEV_ARRASTRE.lista !== chain || e.altKey) {
      const idx = idxDeLista(chain); if (idx == null) return;
      const dest = devListaDestino(canalPorIdx(idx), DEV_ARRASTRE.lista[DEV_ARRASTRE.i]);
      devLlevar(DEV_ARRASTRE, idx, dest === chain ? (below ? di + 1 : di) : null, e.altKey);
      return;
    }
    let to = below ? di + 1 : di;
    if (p.i < to) to--;
    if (p.i === to) return;
    H.push(); E.moveDevice(chain, p.i, to); renderAll();
  };
  return d;
}

/* ---------- escala de los medidores ----------
   Lineal en dB con la zona alta expandida, que es donde se mira de verdad.
   La MISMA función alimenta el relleno del medidor y las etiquetas de la
   regla, así que nunca se descuadran. */
const MTR_TOP = 6, MTR_BOT = -60, MTR_WARP = 1.7;
function meterNorm(db) {
  const x = clamp((db - MTR_BOT) / (MTR_TOP - MTR_BOT), 0, 1);
  return Math.pow(x, MTR_WARP);
}
const MTR_TICKS = [6, 0, -6, -12, -18, -24, -30, -40, -50, -60];
// las que llevan cifra en la escala de la tira; el resto son sólo una raya
const MTR_TICKS_MAY = [6, 0, -12, -24, -40, -60];
/* Inversa de meterNorm: convierte posición del fader (0..1) en dB.
   Al compartir curva, el fader en 0 dB cae justo sobre la línea del medidor. */
function meterDb(n) {
  return MTR_BOT + Math.pow(clamp(n, 0, 1), 1 / MTR_WARP) * (MTR_TOP - MTR_BOT);
}
/* Umbrales de color, en dB */
const MTR_GREEN = -6, MTR_RED = -1;
function meterGradient() {
  const g = meterNorm(MTR_GREEN) * 100, r = meterNorm(MTR_RED) * 100;
  const tw = 2.2;                       // ancho de la transición entre zonas
  const at = v => clamp(v, 0, 100).toFixed(2) + '%';
  // Cada zona tiene su propio degradado interno y se funde con la siguiente
  // en una franja estrecha centrada justo en el umbral.
  /* En ATARI el medidor no puede ir de verde a rojo, así que va de POCA a
     MUCHA TINTA: la zona segura es un gris medio y los dos umbrales aprietan
     hasta el negro. Se lee igual —cuanto más sube, más denso— y los dos saltos
     siguen cayendo exactamente en −6 y en −1, que es lo que informa.
     La rampa va al revés que en color a propósito: sobre papel, «más» es más
     oscuro, no más luminoso. */
  /* En WORKBENCH el medidor va con los dos pens: el azul es la zona segura y
     el naranja los dos umbrales, que es exactamente para lo que servía el
     naranja en esa paleta —avisar—. Los saltos siguen cayendo en −6 y −1. */
  if (typeof TEMA_ACTUAL !== 'undefined' && TEMA_ACTUAL === 'workbench') return 'linear-gradient(0deg,' + [
    '#00376E 0%',
    '#00458A ' + at(g * 0.38),
    '#0055AA ' + at(g * 0.72),
    '#2E7BC8 ' + at(g - tw),            // último «verde» pleno
    '#FFB347 ' + at(g + tw),            // primer «amarillo» pleno (umbral -6)
    '#FF8800 ' + at(r - tw),
    '#DD2200 ' + at(r + tw),            // primer «rojo» pleno     (umbral -1)
    '#F04422 100%'
  ].join(',') + ')';
  const gris = typeof TEMA_ACTUAL !== 'undefined' && TEMA_ACTUAL === 'atari';
  if (gris) return 'linear-gradient(0deg,' + [
    '#C4C4C4 0%',
    '#B0B0B0 ' + at(g * 0.38),
    '#9A9A9A ' + at(g * 0.72),
    '#8B8B8B ' + at(g - tw),            // último «verde» pleno
    '#5E5E5E ' + at(g + tw),            // primer «amarillo» pleno (umbral -6)
    '#4A4A4A ' + at(r - tw),
    '#000000 ' + at(r + tw),            // primer «rojo» pleno     (umbral -1)
    '#000000 100%'
  ].join(',') + ')';
  return 'linear-gradient(0deg,' + [
    '#1E4614 0%',
    '#31701F ' + at(g * 0.38),
    '#4C9A2A ' + at(g * 0.72),
    '#6FC53A ' + at(g - tw),            // último verde pleno
    '#E0C63C ' + at(g + tw),            // primer amarillo pleno  (umbral -6)
    '#F4DD5A ' + at(r - tw),
    '#D9432F ' + at(r + tw),            // primer rojo pleno      (umbral -1)
    '#FF6446 100%'
  ].join(',') + ')';
}
/* El degradado del medidor NO es un token del tema: es una propiedad puesta a
   mano sobre `<html>`. Clonar las etiquetas <style> no se la lleva, así que en
   la ventana del mezclador `--mtr-grad` no existía y las columnas caían al
   color de fondo: la cifra de pico se movía y la barra no se veía. Se escribe
   en las dos. */
function applyMeterColors() {
  const g = meterGradient(), gh = g.replace('linear-gradient(0deg,', 'linear-gradient(90deg,');
  // `--mtr-grad-h`: el mismo, tumbado, para los mini medidores del menú IN
  const poner = d => { d.documentElement.style.setProperty('--mtr-grad', g); d.documentElement.style.setProperty('--mtr-grad-h', gh); };
  poner(document);
  ventanasHijas().forEach(w => { try { poner(w.document); } catch (e) { globalThis.calla?.(e) } });
}

/* ---------- canal del mezclador ----------
   kind: 'trk' | 'ret' | 'mst'. La estructura vertical es idéntica en los tres
   casos; lo que no aplica se dibuja como hueco atenuado para no romper la
   retícula y que los faders y medidores queden siempre alineados. */
/* ---------- enrutado de salida ----------
   Un grupo es una pista más: tiene cadena, fader, envíos y automatización, y
   lo único que lo distingue es que su entrada la alimentan otras pistas en vez
   de un clip. Por eso vive en P.tracks y no en una lista aparte. */
function gruposDisponibles(t) {
  // no se ofrece un grupo que ya cuelga de esta pista: sería un lazo
  const cuelga = g => {
    let d = g.dest, n = 0;
    while (d != null && n++ < 64) { if (d === t.id) return true; const x = P.tracks.find(y => y.id === d); d = x ? x.dest : null; }
    return false;
  };
  return P.tracks.filter(g => g.type === 'group' && g !== t && !cuelga(g));
}
function nombreDestino(t) {
  if (t.out != null) return 'SAL ' + (t.out * 2 + 1) + '/' + (t.out * 2 + 2);
  if (t.dest == null) return 'MÁSTER';
  const g = P.tracks.find(x => x.id === t.dest);
  return g ? g.name : 'MÁSTER';
}
function ponerDestino(t, id) {
  H.push();
  t.dest = id;
  /* Se suelta SIEMPRE la salida directa, no solo al elegir grupo. Antes elegir
     «Máster» dejaba `out` como estaba, y como nombreDestino() le da prioridad a
     `out` sobre `dest`, el botón seguía diciendo «SAL 3/4» y la pista seguía
     saliendo por ahí: elegir Máster no hacía absolutamente nada. */
  t.out = null;
  E.rehacer(); renderAll();          // UN CAMBIO, SU PISTA: sin rehacer las demás
}
/* Una salida directa saca la pista del bus, igual que en cualquier consola.
   Es la simetría de ponerDestino(): allí el grupo suelta la salida física. */
function ponerSalidaFisica(t, par) {
  H.push();
  t.out = par; t.dest = null;
  E.rehacer(); renderAll();
}

/* Los items del menú de salida. Estaban escritos DOS veces —en el menú de la
   cabecera de pista y en el del botón de la tira— y por eso las salidas físicas
   se podían añadir a uno y olvidar en el otro. Ahora salen de un sitio. */
function itemsSalida(t) {
  const items = [['Máster' + (t.dest == null && t.out == null ? '  ✓' : ''), () => ponerDestino(t, null)]];
  const gs = gruposDisponibles(t);
  if (gs.length) items.push('-');
  gs.forEach(g => items.push([g.name + (t.dest === g.id ? '  ✓' : ''), () => ponerDestino(t, g.id)]));
  /* Salidas físicas. El motor y el modelo ya las tenían enteras —`t.out`,
     `aPar()`, `paresSalida()`, y la exclusión con el bus— y la tira ya sabía
     enseñarlas: nombreDestino() devuelve «SAL 3/4» desde el principio. Lo único
     que faltaba era poder ELEGIRLAS sin ir a la matriz de la pestaña Entradas y
     salidas. Con una sola salida estéreo no se ofrecen: no hay nada que elegir. */
  const pares = (typeof E !== 'undefined' && E) ? E.paresSalida() : [];
  if (pares.length > 1) {
    items.push('-');
    pares.forEach(p => items.push([T('Salidas') + ' ' + p.n + (t.out === p.i ? '  ✓' : ''),
      () => ponerSalidaFisica(t, p.i)]));
  }
  /* La escucha previa de la pista —era la C de la tabla de salidas de la
     pestaña Entradas y salidas—: suena también por el par de la escucha
     previa, antes del fader. Sólo si ese par está puesto y no es el del
     máster, que es cuando existe. */
  if (typeof E !== 'undefined' && E && E.cueActivo)
    items.push('-', [(t.cue ? '● ' : '   ') + T('Escucha previa, antes del fader'),
      () => { H.push(); t.cue = !t.cue; E.rehacer(); renderAll(); }, null, null, 1]);
  items.push('-', ['Grupo nuevo con esta pista dentro', () => grupoNuevoCon([t])]);
  return items;
}
/* Un grupo nuevo con estas pistas dentro: la entrada del menú de salida, con
   una, y la del menú de la selección, con varias —lo pidió Lord Labsubs el
   25-sep-2026—. Entran las pistas cuya salida NO va ya a otra de la
   selección: un grupo seleccionado entra con lo que lleva dentro en vez de
   vaciarse. El grupo hereda el destino si todas las que entran iban al mismo
   sitio, y si no sale al máster; se coloca detrás de la última de la
   selección. Entrar en un grupo suelta la salida directa, como al elegirlo en
   el menú de salida. */
function grupoNuevoCon(pistas) {
  const ids = new Set(pistas.map(x => x.id));
  const orden = P.tracks.filter(x => ids.has(x.id));
  const entran = orden.filter(x => x.dest == null || !ids.has(x.dest));
  if (!entran.length) return null;
  H.push();
  const g = newTrack('group', 'Grupo ' + (P.tracks.filter(x => x.type === 'group').length + 1), P.tracks.length);
  const d0 = entran[0].dest;
  g.dest = entran.every(x => x.dest === d0) ? d0 : null;
  P.tracks.splice(P.tracks.indexOf(orden[orden.length - 1]) + 1, 0, g);
  entran.forEach(x => { x.dest = g.id; x.out = null; });
  E.rehacer(); renderAll();
  toast(entran.length === 1 ? T('«') + entran[0].name + '» → ' + g.name
    : entran.length + ' ' + T('pistas') + ' → ' + g.name);
  return g;
}

/* Submenú de color. Antes sólo había «Color siguiente», que para llegar al
   décimo color obliga a pulsar nueve veces: el color estaba en el proyecto y se
   pintaba en todas partes, pero no se podía ELEGIR. Las muestras usan la misma
   clase `.cdot` que la matriz de salidas. */
function itemsColor(pistas) {
  const actual = pistas.length === 1 ? pistas[0].color : null;
  return TRACK_COLORS.map((c, i) => [
    '<span class="cdot" style="background:' + colPista(c) + '"></span>' + TRACK_COLOR_NOMBRES[i]
      + (c === actual ? '  ✓' : ''),
    () => { H.push(); pistas.forEach(t => t.color = c); renderAll(); }
  ]);
}
function menuSalida(e, t) { menu(e, itemsSalida(t)); }

/* Renombrar desde el mezclador: el nombre de la tira se vuelve un campo en su
   sitio. ⏎ o salir del campo lo guarda —con deshacer—; Esc lo deja como
   estaba, y un nombre vacío también. El campo se crea en el documento de la
   tira, que puede ser la ventana suelta del mezclador. */
let MIX_NOMBRE_ULT = null;
function renombrarTira(nm, t) {
  const doc = nm.ownerDocument;
  const inp = doc.createElement('input');
  inp.value = t.name; inp.spellcheck = false;
  nm.textContent = ''; nm.appendChild(inp);
  inp.focus(); inp.select();
  let hecho = false;
  const acabar = guardar => {
    if (hecho) return;
    hecho = true;
    const v = inp.value.trim();
    if (guardar && v && v !== t.name) { H.push(); t.name = v; }
    renderAll();
  };
  /* Los atajos no escuchan dentro de un campo (ver manejarTecla): lo que
     se teclea aquí es el nombre. */
  inp.onkeydown = ev => {
    if (ev.key === 'Enter') acabar(true);
    else if (ev.key === 'Escape') acabar(false);
    /* TABULADOR: guarda y renombra la pista de al lado (⇧, la anterior). Sólo
       entre pistas: un retorno, un VCA, el máster o el extremo de la lista
       conservan el tabulador de siempre. */
    else if (ev.key === 'Tab') {
      const k = P.tracks.indexOf(t), j = k + (ev.shiftKey ? -1 : 1);
      if (k < 0 || j < 0 || j >= P.tracks.length) return;
      ev.preventDefault(); ev.stopPropagation();
      acabar(true); repintarYa();
      const sig = doc.querySelector('.strip[data-tid="' + P.tracks[j].id + '"] .nm2');
      if (sig) renombrarTira(sig, P.tracks[j]);
    }
  };
  inp.onblur = () => acabar(true);
}
/* ---- MIDI SIN AUDIO (22-nov-2026) ----
   Una pista MIDI sin instrumento y sin nada en su cadena de audio no suena: lo
   que sale de ella es MIDI (→ MIDI, ver la salida más abajo). No tiene nada que
   mezclar, así que su tira y su cabecera no enseñan fader, medidor, paneo ni
   envíos hasta que se le pone un instrumento o un dispositivo de audio —un
   generador puede sonar sin instrumento—. Se esconden con `visibility` y no se
   quitan: las tiras siguen alineadas y lo que apunta a esos mandos sigue ahí. */
function pistaSinAudio(t) {
  return !!t && t.type === 'midi' && !t.daux && !t.inst && !(t.chain && t.chain.length);
}
function mixStrip(t, kind) {
  const isTrk = kind === 'trk', isMst = kind === 'mst', isRet = kind === 'ret';
  const sinAudio = isTrk && pistaSinAudio(t);
  const mref = mapRef(t);          // 'mst' o el id: la referencia de los mapeos
  const idx = isTrk ? P.tracks.indexOf(t) : isRet ? P.returns.indexOf(t) : -2;
  const selected = isMst ? V.selKind === 'mst'
    : isRet ? (V.selKind === 'ret' && idx === V.selRet)
      : (V.selKind === 'trk' && pistaSeleccionada(t));
  const conFoco = isTrk && V.selKind === 'trk' && idx === V.selTrack;
  const pick = () => { selectChannel(kind, idx); if (isTrk) enlaceSeleccion(t); };
  const esGrupo = isTrk && t.type === 'group';
  const s = el('div', 'strip' + (kind === 'ret' ? ' ret' : isMst ? ' mst' : '') + (esGrupo ? ' grp' : '') + (sinAudio ? ' sinaudio' : '')
    + (selected ? ' sel' : '') + (conFoco ? ' foco' : '') + (isTrk && t.arm ? ' armed' : '') + (isTrk && t.arm && V.rec ? ' rec' : '') + (mcuEnBanco(t) ? ' mcu' : '') + (pushEnBanco(t) ? ' push' : ''));
  s._sel = { t, kind, idx };        // (19-dic-2026) para pintarSeleccion(): de qué canal es

  /* TIRAS DEL COLOR DE LA PISTA: el color, ya traducido al tema, para el CSS. */
  if (!isMst && t.color) { s.classList.add('tinta'); s.style.setProperty('--pc', colPista(t.color)); }
  if (isTrk) s.dataset.tid = t.id;    // para que el Tab del renombrado encuentre la tira de al lado
  s.addEventListener('mousedown', e => {
    /* La cifra de pico entra en las exclusiones, y no es cosmético: pulsar la
       tira llama a selectChannel(), que llama a renderMixer() SIN comprobar si
       el canal ya estaba seleccionado, y eso reconstruye la tira entera. El
       elemento sobre el que se pulsó deja de existir entre el mousedown y el
       mouseup, así que el navegador no llega a emitir ni `click` ni `dblclick`:
       el reinicio del pico no funcionaba, ni con uno ni con dos, y no se notaba
       porque la cifra caía sola a 21 dB/s y parecía que se hubiera reiniciado.
       Al dejar de caer, el fallo salió a la luz. */
    if (e.target.closest('input,button,.knob,.dev,.rst,.pk')) return;
    if (gestoMenu(e)) { if (!(isTrk && enSeleccionVarias(t))) pick(); return; }
    /* DOBLE CLIC EN EL NOMBRE: renombrar. No puede ser un `dblclick`: el
       primer clic selecciona, y seleccionar reconstruye la tira —ver arriba—,
       así que el segundo cae en un nombre que ya es otro elemento y el
       navegador no junta los dos. Se cuentan a mano, por canal: dos
       pulsaciones sobre el nombre del mismo canal en menos de 400 ms. */
    if (!isMst && e.button === 0 && e.target.closest('.nm2')) {
      const ahora = performance.now(), u = MIX_NOMBRE_ULT;
      MIX_NOMBRE_ULT = { id: t.id, t: ahora };
      if (u && u.id === t.id && ahora - u.t < 400) {
        MIX_NOMBRE_ULT = null;
        e.preventDefault();
        renombrarTira(nm, t);
        return;
      }
    }
    // el mezclador entiende ⇧ y ⌘ igual que las cabeceras del arreglo
    if (isTrk && (e.shiftKey || e.metaKey || e.ctrlKey)) { seleccionarPistas(idx, e); return; }
    pick();
  });
  dropTarget(s, () => isTrk ? idx : isRet ? -10 - idx : -1);   // -10-i identifica un retorno
  /* El clic derecho sobre una tira abre el mismo menú que la cabecera de la
     pista en el arreglo. El color se elige mirando las tiras unas al lado de
     otras, que es donde se ve si dos se parecen demasiado; ir al arreglo a
     cambiarlo y volver a mirar no tiene ningún sentido. */
  if (isTrk) s.oncontextmenu = e => { e.preventDefault(); if (!enSeleccionVarias(t)) pick(); trackMenu(e, idx); };
  /* Un retorno también puede seguir a un VCA. */
  else if (isRet) s.oncontextmenu = e => { e.preventDefault(); pick(); menu(e, [['VCA', null, null, () => itemsVca([t])]]); };

  const top = el('div', 'top'); top.style.background = isMst ? 'var(--amber)' : colPista(t.color);
  // el nombre de la pista es del usuario: `elx` no pasa por el diccionario
  const nm = elx('div', 'nm2', isMst ? T('MÁSTER') : escHtml(t.name));
  nm.title = isMst ? T('Máster') : t.name + ' · ' + T('doble clic para renombrar');
  s.append(top, nm);
  /* La raya de los VCA que sigue (ver VCA · la interfaz). */
  if (!isMst) { const vr = vcaRaya(t); if (vr) nm.appendChild(vr); }
  if (isTrk) { const rm = retMarca(t); if (rm) nm.prepend(rm); }   // RETARDO DE PISTA
  if (isTrk) { const em = enlaceMarca(t); if (em) nm.prepend(em); }

  /* --- cadena de dispositivos ---
     En ORDEN DE SEÑAL: primero los dispositivos MIDI, luego el instrumento y
     después los de audio. Los dispositivos MIDI no salían aquí —la tira sólo
     miraba `t.chain` y el instrumento— así que un Chordie o un arpegiador
     puestos en la pista eran invisibles desde el mezclador y no había forma
     de saber que estaban ahí sin abrir el panel. */
  const chain = el('div', 'chain');
  const abrir = () => { pick(); plegarDetalle(false); showDetail('ch'); };
  if (isTrk && t.type === 'midi') {
    const mfx = t.midiChain || (t.midiChain = []);
    mfx.forEach((dv, di) => chain.appendChild(devRow(dv, di, mfx, abrir)));
    // Una pista MIDI puede estar sin instrumento: es como nace.
    const meta = t.inst && INSTS[t.inst.type];
    const nmi = meta ? nomDev(t.inst, meta) : '';
    const di = el('div', 'dev fam-' + (meta ? familiaDev(t.inst.type) : 'inst') + (meta ? '' : ' vacio'),
      `<span class="pw"></span>${meta ? iconoDev(t.inst.type) : ''}<span class="nm3">${meta ? escHtml(nmi) : T('+ INSTRUMENTO')}</span>`);
    di.title = meta ? nmi + T(' — instrumento de la pista')
      : 'Sin instrumento: arrastra uno desde el navegador o elígelo en la cadena';
    di.style.cursor = 'pointer';
    di.onclick = abrir;
    chain.appendChild(di);
  }
  const list = isMst ? P.master.chain : t.chain;
  /* Pedir un dispositivo desde la tira DESPLIEGA el panel si estaba plegado.
     El manejador de doble clic ya existía —`devRow` lo engancha— pero llamaba
     a `showDetail()` a secas, que cambia de pestaña por debajo y no despliega:
     con el panel plegado, hacer doble clic sobre un efecto no producía ningún
     efecto visible. Es la misma familia de fallo que el doble clic del piano
     roll y el reinicio del pico: el código estaba y no se llegaba a él.
     `plegarDetalle()` documenta que sólo despliegan las peticiones expresas;
     ésta lo es, así que se suma a la lista. */
  list.forEach((dv, di) => chain.appendChild(devRow(dv, di, list, abrir)));
  if (!list.length && !(isTrk && t.type === 'midi')) {
    const g = el('div', 'ghost'); g.style.height = '100%'; g.textContent = T('SIN EFECTOS');
    chain.appendChild(g);
  }
  s.appendChild(chain);

  // --- envíos ---
  const sd = el('div', 'sends');
  if (isTrk && P.returns.length && !sinAudio) {
    P.returns.forEach((r, i) => {
      const row = el('div', 'sendrow', `<label>${String.fromCharCode(65 + i)}</label>`);
      const rr = el('input'); rr.type = 'range'; rr.className = 'fader';
      rr.min = 0; rr.max = 1; rr.step = .01; rr.value = t.sends[i] || 0;
      const sv = el('div', 'sv');
      // el envío va de silencio a 0 dB; mostramos el valor real, no un 0..1
      const txt = v => v <= 0.001 ? '−∞' : (-60 + v * 60).toFixed(0);
      sv.textContent = txt(+rr.value);
      const tip = () => rr.title = `${T('Envío a ')}${r.name}: ${txt(+rr.value)} dB (${r.pre ? 'PRE' : 'POST'} fader)`;
      tip();
      (t._sendUI = t._sendUI || [])[i] = { el: rr, tx: sv, txt };
      rr.onpointerdown = () => { if (!multiEmpezar(t, 'send', i)) H.push(); row.classList.add('act'); };
      rr.onpointerup = () => row.classList.remove('act');
      rr.oninput = e => arecToca(t, 'send' + i, () => {
        t.sends[i] = +e.target.value; multiAplicar(t, 'send', i, 0, 1);
        sv.textContent = txt(+e.target.value); tip(); E.applyMix();
      });
      restaurable(rr, 0, v => {
        H.push(); rr.value = v; sv.textContent = '−∞'; tip();
        arecToca(t, 'send' + i, () => { t.sends[i] = v; E.applyMix(); });
      });
      sv.onpointerdown = e => {                       // arrastre vertical sobre la cifra
        e.preventDefault(); if (!multiEmpezar(t, 'send', i)) H.push();
        row.classList.add('act');
        const y0 = e.clientY, v0 = +rr.value;
        const mv = ev => {
          const v = clamp(v0 + (y0 - ev.clientY) / 120, 0, 1);
          rr.value = v;
          arecToca(t, 'send' + i, () => { t.sends[i] = v; multiAplicar(t, 'send', i, 0, 1); E.applyMix(); });
          sv.textContent = txt(v); tip();
        };
        const up = () => { row.classList.remove('act'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
      };
      mapRegistrar(rr, mref ? 'param|' + mref + '|send' + i : '',
        v => { rangoVer(rr, v); const x = txt(v); if (sv.textContent !== x) { sv.textContent = x; tip(); } });
      rr._autoAsa = sv;                               // arrastrar la cifra también es agarrarlo
      row.append(rr, sv); sd.appendChild(row);
    });
  } else {
    const g = el('div', 'ghost'); g.style.height = '100%';
    g.textContent = T(sinAudio ? 'SIN AUDIO' : isTrk ? 'SIN RETORNOS' : 'SIN ENVÍOS');
    sd.appendChild(g);
  }
  s.appendChild(sd);

  // --- entrada y monitorización ---
  const io = el('div', 'io');
  if (isTrk && t.daux) dauxTiraIO(io, t);
  else if (esGrupo) grupoTiraIO(io, t);
  else if (isTrk && t.type === 'audio') {
    const inp2 = t.input || (t.input = { dev: '', ch: 0, stereo: false, mon: false });
    const dev = INPUTS.get(inp2.dev || 'default');
    const og = obGrupoDe(dev, inp2);      // una Elektron dice qué lleva el canal
    const lab = dev ? (og ? 'IN ' + og.corto : inp2.stereo ? `IN ${inp2.ch + 1}/${inp2.ch + 2}` : `IN ${inp2.ch + 1}`) : 'IN —';
    const b = el('button', 'fila', lab);
    b.dataset.in = t.id;                // para volver a abrir el menú tras repintar
    b.title = dev ? dev.label + (og ? ' · ' + og.nom : '') : T('Sin interfaz abierta · clic para configurar');
    b.onclick = () => { selectTrack(idx); menuEntrada(t, b); };
    const mb = el('button', inp2.mon ? 'fila mon' : 'fila', inp2.mon ? 'monitor on' : 'monitor');
    mb.onclick = async () => {
      if (!inp2.mon && !INPUTS.get(inp2.dev || 'default')) {
        try { await openInput(inp2.dev); } catch (e) { toast(e.message, 6000); return; }
      }
      inp2.mon = !inp2.mon; applyMonitoring(); renderMixer();
    };
    io.append(b, mb);
  } else if (isRet) {
    io.appendChild(el('div', 'lbl', 'ENVÍOS'));
    const pp = el('div', 'pp');
    [['PRE', true], ['POST', false]].forEach(([lbl, val]) => {      // primero PRE (Lord Labsubs, 3-dic-2026)
      const b = el('button', (!!t.pre === val) ? 'on' : '', lbl);
      b.title = T(val
        ? 'Pre-fader: los envíos a este retorno ignoran el fader y el silencio de la pista'
        : 'Post-fader: los envíos siguen al fader de la pista');
      b.onclick = () => {
        if (!!t.pre === val) return;
        H.push(); t.pre = val; if (!E.envioPreAlDia()) E.rebuild(); renderAll();   // sin reconstruir: sin corte
        toast(T('Envíos a «{x}»: {y} fader').replace('{x}', t.name).replace('{y}', val ? 'PRE' : 'POST'));
      };
      pp.appendChild(b);
    });
    io.appendChild(pp);
  } else {
    const g = el('div', 'ghost'); g.style.height = '100%';
    /* El máster dice lo que ES —lo que entra ahí no viene de una entrada,
       viene de otras pistas—, y eso sí hace falta saberlo; el grupo lo dice en
       `grupoTiraIO`, junto a su escucha. Una pista MIDI no dice nada: decía
       «MIDI», que es justo el rótulo que se retiró. */
    g.textContent = isTrk ? '' : 'SUMA';
    io.appendChild(g);
  }
  s.appendChild(io);

  // --- salida: a qué bus suma esta pista, o por qué puerto MIDI sale ---
  if (isTrk && t.type === 'midi' && !t.inst) {
    /* Sin instrumento no hay audio que enrutar: lo que sale de aquí es MIDI,
       y el botón dice puerto y canal. En cuanto se pone un instrumento la
       tira se vuelve a dibujar y este mismo sitio enseña la salida de audio,
       que de fábrica es el máster. */
    const ob = el('button', 'outbtn midi', '→ ' + nombreSalidaMidi(t));
    ob.title = T('Salida MIDI de la pista · clic para elegir puerto y canal') + '\n' + nombreSalidaMidi(t);
    ob.onclick = e => { pick(); menuSalidaMidi(e, t); };
    if (midiPuertoDe(t.midiOut)) ob.classList.add('on');
    s.appendChild(ob);
  } else if (isTrk) {
    const ob = el('button', 'outbtn', '→ ' + nombreDestino(t));
    /* La C de la escucha previa: la pista suena también por los cascos. */
    if (t.cue && E && E.cueActivo) ob.appendChild(elx('span', 'cue', ' · C'));
    ob.title = T('Salida de la pista · clic para elegir máster, grupo o salida física');
    ob.onclick = e => { pick(); menuSalida(e, t); };
    if (t.dest != null) ob.classList.add('on');
    s.appendChild(ob);
  }

  // --- fader, medidor y lectura de pico ---
  const fz = el('div', 'fz');
  const fd = el('input'); fd.type = 'range'; fd.className = 'vfader';
  // el recorrido va en unidades de la escala del medidor, no en dB lineales
  fd.min = 0; fd.max = 1; fd.step = 0.0005; fd.value = meterNorm(t.vol || 0);
  fd.title = T('Volumen · doble clic para 0 dB');
  mapRegistrar(fd, mref ? 'param|' + mref + '|vol' : '', v => verFader(t, v));
  fd.onpointerdown = () => H.push();
  const meter = el('div', 'vmeter',
    '<span class="c"><i style="height:100%"></i></span><span class="c"><i style="height:100%"></i></span>' +
    '<div class="z"></div><div class="hold"></div>');
  meter.querySelector('.z').style.bottom = (meterNorm(0) * 100) + '%';
  const pk = el('div', 'pk', '-∞');
  pk.title = T('Pico máximo alcanzado · doble clic para reiniciarlo');
  /* la escala del medidor, en la propia tira: ver el comentario de `.mtks` */
  const tks = el('div', 'mtks');
  MTR_TICKS.forEach(db => {
    const may = MTR_TICKS_MAY.indexOf(db) >= 0;
    const k = el('div', 'tk' + (db === 0 ? ' zero' : '') + (may ? ' mayor' : ''),
      may ? `<b>${db > 0 ? '+' + db : db}</b>` : '');
    k.style.bottom = (meterNorm(db) * 100) + '%';
    tks.appendChild(k);
  });
  fz.append(faderCaja(fd), meter, tks);   // la caja: ver ESTILO DE FADERS
  if (sinAudio) s.title = T('Pista MIDI sin instrumento: no suena, así que no tiene fader ni envíos. Pon un instrumento o un efecto y aparecen.');
  if (!isMst) { const mk = el('div', 'vcaef'); mk.style.display = 'none'; tks.appendChild(mk); t._vcaMarca = mk; vcaMarca(t); }
  s.append(fz, pk);

  // --- paneo, silencio y solo ---
  const bot = el('div', 'bot');
  const panObj = isMst ? P.master : t;
  const kPan = makeKnob(
    { n: '', aria: T('Paneo de ') + (isMst ? T('MÁSTER') : t.name), min: -1, max: 1, d: 0, size: 30,
      mapDest: mref ? 'param|' + mref + '|pan' : '',
      format: v => Math.abs(v) < .01 ? 'C' : (v < 0 ? 'I' : 'D') + Math.round(Math.abs(v) * 100) },
    panObj.pan || 0,
    v => { panObj.pan = v; if (isTrk) multiAplicar(t, 'pan', null, -1, 1); E.applyMix(); },
    () => { if (!(isTrk && multiEmpezar(t, 'pan', null))) H.push(); });
  if (isTrk) t._panKnob = kPan;
  bot.appendChild(kPan);
  const row = el('div', 'row');
  const mkb = (lbl, cls, active, fn, dis) => {
    const b = el('button', `mb ${cls}${active ? ' on' : ''}`, lbl);
    if (dis) b.disabled = true; else b.onclick = fn;
    return b;
  };
  /* El máster no lleva ninguno de los tres. Silenciar la suma es bajar el
     fader, ponerla en solo no quiere decir nada —es la suma— y no se graba.
     Estaban los tres pintados, dos apagados y uno encendido que no hacía nada:
     tres botones que sólo servían para preguntarse qué hacían. */
  if (!isMst) {
    const mkbMap = (b, que) => mapRegistrar(b, mref ? 'boton|' + mref + '|' + que : '', null);
    row.append(
      mkbMap(mkb('M', 'm', !!t.mute, () => {
        H.push(); t.mute = !t.mute;
        if (isTrk) multiConmutar(t, 'mute', t.mute);
        E.applyMix(); renderAll();
      }), 'mute'),
      /* El solo de un retorno funciona desde el 14-sep-2026: ver applyMix(). */
      mkbMap(mkb('S', 's', !!t.solo, e => {
        if (e.shiftKey) { soloExclusivo(t); return; }
        H.push(); t.solo = !t.solo;
        if (isTrk) multiConmutar(t, 'solo', t.solo);
        E.applyMix(); renderAll();
      }), 'solo'));
    row.lastChild.title = T(isTrk ? 'Solo'
      : 'Solo: calla los demás retornos y el camino directo de las pistas, que siguen alimentando éste')
      + ' · ' + T(SOLO_EXCL_AYUDA);
    // armar es cosa de pistas: un retorno no tiene entrada que grabar
    if (isTrk) {
      const arm = mkb('●', 'a', !!t.arm, () => conmutarArmado(t));
      arm.title = T(esGrupo ? 'Armar: graba en clips lo que llega al grupo' : 'Armar para grabar');
      mkbMap(arm, 'arm');
      row.appendChild(arm);
    }
    bot.appendChild(row);
  }
  const vtx = el('div', 'val', (t.vol || 0).toFixed(1) + ' dB');
  bot.appendChild(vtx);
  s.appendChild(bot);

  t._faderStrip = { el: fd, tx: vtx };
  const setVol = v => {
    t.vol = clamp(v, MTR_BOT, MTR_TOP); fd.value = meterNorm(t.vol);
    E.applyMix(); vtx.textContent = t.vol.toFixed(1) + ' dB';
    if (isTrk) sincronizarFader(t);
  };
  if (isTrk) fd.addEventListener('pointerdown', () => multiEmpezar(t, 'vol', null));
  fd.oninput = e => arecToca(t, 'vol', () => {
    t.vol = clamp(meterDb(+e.target.value), MTR_BOT, MTR_TOP);
    if (isTrk) multiAplicar(t, 'vol', null, MTR_BOT, MTR_TOP);
    E.applyMix(); vtx.textContent = t.vol.toFixed(1) + ' dB';
    if (isTrk) sincronizarFader(t);
  });
  restaurable(fd, () => deFabrica('master.vol'), v => { H.push(); arecToca(t, 'vol', () => setVol(v)); });

  const vcols = meter.querySelectorAll('i');
  t._vmeterL = vcols[0]; t._vmeterR = vcols[1];
  t._vhold = meter.querySelector('.hold');
  t._pkTx = pk;
  /* DOBLE clic, no clic. La cifra está pegada al panorámico y se pulsa sin
     querer al andar por la tira; con un solo clic bastaba un roce para perder
     el máximo de una pasada entera, que es justo lo que se guardaba para
     mirarlo. Reinicia las dos: la rayita y el máximo.

     `ondblclick` a secas vale aquí, pero por menos razones de las que parecía:
     la cifra no se arrastra, así que nadie captura el puntero —ése era el
     problema del lienzo del piano roll— PERO había un segundo camino para
     perder el evento, y éste sí estaba activo: pulsar la tira la reconstruía
     entera y el elemento desaparecía entre el mousedown y el mouseup. Por eso
     `.pk` está en las exclusiones del mousedown de la tira. Sin esa línea, esto
     no funciona por mucho `ondblclick` que se le ponga.

     La regla general que sale de las dos veces: un manejador de clic sobre algo
     que el navegador puede destruir a mitad del gesto —por captura de puntero o
     por repintado— no se ejecuta nunca. Antes de escribir un `ondblclick`, mirar
     qué pasa con el nodo entre los dos clics. */
  pk.ondblclick = () => { t._pk = -99; t._pkMax = -99; pk.textContent = '-∞'; pk.classList.remove('over'); };
  return s;
}

/* Los nodos del mezclador se buscan UNA vez y se guardan. En cuanto el
   mezclador se muda a su propia ventana, `$('#mixStrips')` —que es
   `document.querySelector` de la ventana principal— devuelve null y
   `renderMixer()` se estrella en la primera línea; fue el primer error de la
   prueba. Guardarlos vale igual dentro y fuera porque son siempre los mismos:
   `renderMixer()` les vacía el contenido, no los sustituye. */
const MIXN = {};
function mixNodos() {
  if (!MIXN.strips) {
    MIXN.strips = $('#mixStrips'); MIXN.fixed = $('#mixFixed');
    MIXN.tracks = $('#mixTracks'); MIXN.mix = $('#mix');
    MIXN.casa = MIXN.mix && MIXN.mix.parentElement;   // a dónde vuelve
  }
  return MIXN;
}
/* Copia al documento de la ventana del mezclador lo que NO viaja en las
   etiquetas <style>: el `style` en línea del elemento raíz —donde vive
   `--mtr-grad`— y el atributo del tema. Se rehace en cada repintado y no sólo
   al abrir, para que ningún reemplazo del documento por parte del navegador
   deje los medidores sin color. */
function mixSincronizarRaiz() { if (MIX_WIN) ventanaSincronizarRaiz(MIX_WIN); }
function renderMixer() {
  DEV_EN_PANEL = null;   // aquí no hay dispositivo: los mandos son del canal
  mixSincronizarRaiz();
  const n = mixNodos();
  const box = n.strips, fixed = n.fixed;
  if (!box || !fixed) return;
  const scrollX = n.tracks ? n.tracks.scrollLeft : 0;
  box.innerHTML = ''; fixed.innerHTML = '';
  P.tracks.forEach(t => box.appendChild(mixStrip(t, 'trk')));
  // retornos y máster viven fuera del área desplazable: siempre visibles
  P.returns.forEach(t => fixed.appendChild(mixStrip(t, 'ret')));
  (P.vcas || []).forEach((v, k) => fixed.appendChild(vcaTira(v, k)));
  fixed.appendChild(mixStrip(P.master, 'mst'));
  if (n.tracks) n.tracks.scrollLeft = scrollX;
}

})(); // ── fin de los nombres propios
