/* ============================================================================
   Editar varias pistas a la vez
   Seleccionar varias pistas servía para moverlas y borrarlas, y ahí se
   acababa: mover el fader de una no movía el de las demás, que es justo para
   lo que se selecciona un grupo de pistas en una mezcla.

   Se mueve en RELATIVO, no en absoluto. Bajar 6 dB un grupo de seis pistas
   tiene que bajarlas seis decibelios a cada una y dejar su balance intacto;
   igualarlas todas al mismo valor destruiría la mezcla y no es lo que nadie
   quiere. Lo mismo con el paneo y con los envíos.

   Los valores de partida se toman al EMPEZAR el gesto y cada movimiento
   escribe `ancla + delta`. Con el delta incremental —sumar lo que se ha movido
   en este evento— una pista que llega al tope se descuelga: al volver hacia
   atrás arranca desde el tope y el balance queda roto para siempre. Con anclas,
   tocar el tope es reversible: se recupera el valor exacto al desandar.

   Los conmutadores —silencio, solo, armado— no son relativos: no hay delta que
   aplicar. Ahí todas las pistas toman el estado de la que has pulsado.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { multiGrupo, multiEmpezar, multiAplicar, multiRefrescar, multiConmutar, soloExclusivo, seleccionarPistas, selectChannel, selectTrack, selectCanal, dropTarget, pintarSeleccion });
Object.defineProperties(globalThis, { MULTI: { get: () => MULTI, set: v => { MULTI = v; }, enumerable: true, configurable: true }, SOLO_EXCL_AYUDA: { get: () => SOLO_EXCL_AYUDA, enumerable: true, configurable: true } });
let MULTI = null;

// ¿este control pertenece a una pista dentro de una selección múltiple?
function multiGrupo(t, campo) {
  /* La selección manda; sin ella, el grupo de mezcla de la pista en ese
     control (ver GRUPOS DE MEZCLA). */
  if (t && V.selKind === 'trk' && V.pistasSel.size >= 2 && V.pistasSel.has(t.id)) {
    const g = P.tracks.filter(x => V.pistasSel.has(x.id));
    if (g.length > 1) return g;
  }
  return enlaceGrupo(t, campo);
}
const multiLee = (x, campo, idx) => campo === 'send' ? ((x.sends || [])[idx] || 0) : (x[campo] || 0);

function multiEmpezar(t, campo, idx) {
  MULTI = null;
  const g = multiGrupo(t, campo);
  if (!g) return false;
  const base = new Map();
  g.forEach(x => base.set(x.id, multiLee(x, campo, idx)));
  MULTI = { campo, idx: idx == null ? -1 : idx, base, pivote: t.id, g };
  /* El gesto de grupo entra en el historial como uno solo, y una vez: la tira
     ya ha apilado su foto al pulsar, y dos iguales dejaban un ⌘Z en blanco. */
  if (!H.igual(H.u[H.u.length - 1], H.foto())) H.push();
  return true;
}
/* Reparte el movimiento del pivote al resto. Devuelve true si ha tocado algo,
   para que quien llama sepa si debe refrescar los demás controles. */
function multiAplicar(t, campo, idx, lo, hi) {
  const i = idx == null ? -1 : idx;
  if (!MULTI || MULTI.pivote !== t.id || MULTI.campo !== campo || MULTI.idx !== i) return false;
  const d = multiLee(t, campo, idx) - (MULTI.base.get(t.id) || 0);
  MULTI.g.forEach(x => {
    if (x === t) return;
    const v = clamp((MULTI.base.get(x.id) || 0) + d, lo, hi);
    // cada pista del grupo se graba en su propio carril, como la que se mueve
    arecToca(x, campo === 'send' ? 'send' + i : campo, () => {
      if (campo === 'send') { x.sends = x.sends || []; x.sends[i] = v; }
      else x[campo] = v;
    });
    multiRefrescar(x, campo, i);
  });
  return true;
}
/* Refresca el control de la otra pista SIN reconstruir nada: repintar el
   mezclador a media pista destruiría el propio elemento que se está
   arrastrando y cortaría el gesto. */
function multiRefrescar(x, campo, i) {
  if (campo === 'vol') { sincronizarFader(x); return; }
  if (campo === 'pan') { if (x._panKnob && x._panKnob.isConnected) x._panKnob.setValue(x.pan || 0); return; }
  if (campo === 'send') {
    const u = (x._sendUI || [])[i];
    if (u && u.el && u.el.isConnected) { u.el.value = x.sends[i]; u.tx.textContent = u.txt(x.sends[i]); }
  }
}
function multiFin() { MULTI = null; }
// conmutadores: todas toman el estado de la pulsada, sin delta que valga
function multiConmutar(t, campo, valor) {
  const g = multiGrupo(t, campo);
  if (!g) return false;
  g.forEach(x => { if (x !== t) x[campo] = valor; });
  return true;
}
/* ⇧ + S: EL SOLO EXCLUSIVO. Sobre un canal en solo quita TODOS los solos
   —pistas y retornos—; sobre uno que no lo está, lo deja como el único solo.
   El clic suelto sigue sumando un solo a los que ya hay. Con varias pistas
   seleccionadas y ésta entre ellas, la selección cuenta como una: se quedan en
   solo todas. Un paso de deshacer. Lo usan la cabecera y la tira. */
const SOLO_EXCL_AYUDA = '⇧-clic: sólo éste, o quitar todos los solos';
function soloExclusivo(t) {
  H.push();
  const g = (P.tracks.includes(t) && multiGrupo(t, 'solo')) || [t];
  const poner = !t.solo;
  P.tracks.concat(P.returns, P.vcas || []).forEach(x => { x.solo = false; });
  if (poner) g.forEach(x => { x.solo = true; });
  E.applyMix(); renderAll();
}
addEventListener('pointerup', multiFin);
addEventListener('pointercancel', multiFin);
function seleccionarPistas(i, e) {
  const t = P.tracks[i]; if (!t) return;
  const rango = e && e.shiftKey, suelta = e && (e.metaKey || e.ctrlKey);
  if (rango) {
    const a = clamp(V.selTrack, 0, P.tracks.length - 1);
    const lo = Math.min(a, i), hi = Math.max(a, i);
    V.pistasSel = new Set(P.tracks.slice(lo, hi + 1).map(x => x.id));
    V.selKind = 'trk'; V.selTrack = i;
    V.selClipId = null; V.sel.clear();
    pintarSeleccion();
    if (V.pane === 'ch') renderChain();
    $('#dTitle').textContent = V.pistasSel.size > 1 ? V.pistasSel.size + ' pistas' : t.name;
    return;
  }
  if (suelta) {
    if (V.pistasSel.has(t.id) && V.pistasSel.size > 1) V.pistasSel.delete(t.id);
    else { V.pistasSel.add(t.id); V.selTrack = i; }
    if (!V.pistasSel.has(P.tracks[V.selTrack] && P.tracks[V.selTrack].id)) {
      V.selTrack = P.tracks.findIndex(x => V.pistasSel.has(x.id));
    }
    V.selKind = 'trk';
    pintarSeleccion();
    if (V.pane === 'ch') renderChain();
    $('#dTitle').textContent = V.pistasSel.size > 1 ? V.pistasSel.size + ' pistas' : t.name;
    return;
  }
  selectChannel('trk', i);
  enlaceSeleccion(t);
}
function selectChannel(kind, i) {
  if (DUSK) { DK.canal(kind, i); return; }
  V.selKind = kind;
  if (kind === 'trk') V.selTrack = i;
  else if (kind === 'ret') V.selRet = i;
  else if (kind === 'vca') V.selVca = i;
  V.pistasSel = new Set();
  if (kind === 'trk' && P.tracks[i]) V.pistasSel.add(P.tracks[i].id);
  V.selClipId = null; V.sel.clear();
  pintarSeleccion();
  if (V.pane === 'ch') renderChain();
  const ch = curChannel();
  $('#dTitle').textContent = ch ? ch.name : '';
}
/* (19-dic-2026) SELECCIONAR SIN VOLVER A PINTARLO TODO. Elegir una pista,
   un retorno o un clip sólo cambia dos clases (`sel`, `foco`) en las
   cabeceras, los clips y las tiras, pero se reconstruían enteros las
   cabeceras, los carriles y el mezclador: con el proyecto de 200 pistas,
   220–280 ms de página parada en cada clic (medido en el contenedor). Y el
   planificador (reloj-del-planificador.js, 350 ms por delante) corre en
   este mismo hilo: en su Mac, sonando, el sonido se paraba al cambiar de
   pista o pulsar un clip (Lord Labsubs, 19-dic). Ahora se cambian las
   clases de lo que ya está pintado (renderHeads y mixStrip apuntan en cada
   elemento de qué pista o canal es, y renderLanes en cada carril; los
   clips, en su caché).
   Si lo pintado no casa con el proyecto (pistas o retornos nuevos, quitados
   o en otro orden), esa parte se pinta entera, como antes; si no está a la
   vista, se marca y se pinta cuando se vea (ver «LO QUE NO SE VE, CUANDO SE
   VEA»). */
function pintarSeleccion() {
  const esTrk = V.selKind === 'trk';
  const hb = $('#heads');
  const ths = hb ? [...hb.querySelectorAll('.th')].filter(d => d._t) : [];
  if (ths.length === P.tracks.length && ths.every((d, i) => d._t === P.tracks[i] && d._i === i)) {
    ths.forEach((d, i) => { d.classList.toggle('sel', esTrk && pistaSeleccionada(d._t)); d.classList.toggle('foco', esTrk && i === V.selTrack); });
  } else if (aLaVista('heads')) renderHeads(); else invalidar('heads');
  const lanes = $('#lanes'), ls = lanes ? [...lanes.querySelectorAll('.lane')].filter(l => l._t) : [];
  if (lanes && lanes._cache && ls.length === P.tracks.length && ls.every((l, i) => l._t === P.tracks[i])) {
    for (const [id, d] of lanes._cache) if (d.isConnected) d.classList.toggle('sel', V.sel.has(id));
  } else if (aLaVista('lanes')) renderLanes(); else invalidar('lanes');
  const tiras = [...document.querySelectorAll('.strip')].filter(s => s._sel);
  const de = k => tiras.filter(s => s._sel.kind === k);
  const casa = (l, lista) => l.length === lista.length && l.every((s, i) => s._sel.t === lista[i] && s._sel.idx === i);
  if (casa(de('trk'), P.tracks) && casa(de('ret'), P.returns) && de('mst').length === 1) {
    for (const s of tiras) {
      const { t, kind, idx } = s._sel;
      s.classList.toggle('sel', kind === 'mst' ? V.selKind === 'mst' : kind === 'ret' ? V.selKind === 'ret' && idx === V.selRet : esTrk && pistaSeleccionada(t));
      s.classList.toggle('foco', kind === 'trk' && esTrk && idx === V.selTrack);
    }
  } else if (aLaVista('mixer')) renderMixer(); else invalidar('mixer');
}
/* compatibilidad: índice de pista, o -1 para el máster */
function selectTrack(i) { selectChannel(i === -1 ? 'mst' : 'trk', i); }
/* Elegir un canal por su objeto: lo que necesitan las superficies, que
   recorren pistas, retornos, VCA y máster en una sola lista. */
function selectCanal(c) {
  if (!c) return;
  if (c === P.master) { selectChannel('mst', -1); return; }
  let i = P.tracks.indexOf(c); if (i >= 0) { selectChannel('trk', i); return; }
  i = P.returns.indexOf(c); if (i >= 0) { selectChannel('ret', i); return; }
  i = (P.vcas || []).indexOf(c); if (i >= 0) selectChannel('vca', i);
}

/* Convierte cualquier elemento en destino para soltar efectos e instrumentos.
   `ins` es opcional y es lo que convierte un destino a secas en un destino CON
   SITIO: `ins.donde(e)` dice en qué posición entraría lo que se arrastra ahora
   —o `null` si eso no se puede soltar aquí, y entonces no se intercepta el
   gesto y lo trata quien deba—, `ins.pintar(d)` dibuja la marca de inserción y
   `ins.limpiar()` la borra. Se hizo ampliando esto y no con un segundo
   manejador porque el gesto es el mismo y la casa tiene un solo componente por
   gesto: lo único que cambia es que además de en qué canal, aquí se decide en
   qué punto de la cadena. */
function dropTarget(node, idxFn, ins) {
  /* El canal del destino, para quien no arrastra con el navegador: la
     cabecera de un panel de la Cadena (`devDianaEn`). */
  node._canal = idxFn;
  node.addEventListener('dragover', e => {
    if (ins) {
      const d = ins.donde(e);
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      e.dataTransfer.dropEffect = DEV_ARRASTRE && !e.altKey ? 'move' : 'copy';
      ins.pintar(d);
      return;
    }
    e.preventDefault(); e.dataTransfer.dropEffect = DEV_ARRASTRE && !e.altKey ? 'move' : 'copy'; node.classList.add('drop');
  });
  node.addEventListener('dragleave', e => {
    /* Con marca de inserción no vale borrarla en cualquier `dragleave`: la tira
       está llena de paneles y pasar de uno a otro dispara uno por cada frontera
       aunque el puntero no haya salido. Se mira a dónde va. */
    if (ins) { if (!node.contains(e.relatedTarget)) ins.limpiar(); return; }
    node.classList.remove('drop');
  });
  node.addEventListener('drop', async e => {
    let pos = null, rama = null;
    if (ins) { const d = ins.donde(e); ins.limpiar(); if (!d) return; pos = d.pos; if (d.rama) rama = d; }
    e.preventDefault(); e.stopPropagation(); node.classList.remove('drop');
    const raw = e.dataTransfer.getData('text/plain');
    const i = idxFn();
    if (raw) {
      const pl = JSON.parse(raw);
      /* Una ficha de la tira del mezclador: se lleva a este canal, o se copia
         con ⌥ (banner LLEVAR UN DISPOSITIVO A OTRO CANAL). */
      /* Dentro de un corchete: a esa rama (RACKS · ANIDAR). */
      if (rama) { rackSoltarNav(pl, rama.lista, rama.pos); return; }
      if (pl && pl.k === 'reorder') { if (DEV_ARRASTRE) devLlevar(DEV_ARRASTRE, i, pos, e.altKey); return; }
      await dropPayload(pl, i, E ? E.position() : 0, pos, true); return;
    }
    for (const f of e.dataTransfer.files || []) {
      if (!/audio|\.(wav|aif|aiff|mp3|m4a|flac|ogg)$/i.test(f.type + f.name)) continue;
      FILES.set(f.name, f);
      await dropPayload({ k: 'file', n: f.name }, i, E ? E.position() : 0);
    }
  });
}

})(); // ── fin de los nombres propios
