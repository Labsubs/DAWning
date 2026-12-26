/* ============================================================================
   DRUM AUX · un pad de una caja de ritmos en su propia pista
   Lo pidió Lord Labsubs el 25-sep-2026: una pista auxiliar para baterías que
   toma UN sonido —el bombo, la caja— de cualquier caja de ritmos del proyecto
   para procesarlo con efectos propios, que lo saca del canal de la caja, que
   lo marca en el panel de la caja y que se puede armar para grabarlo a audio.
   Es una pista de AUDIO con `t.daux = { track, nota, esc }`: así hereda los
   clips, el warp, el armado, la grabación por pasadas y todo el mezclador sin
   una línea más. `track` es el id de la pista de la caja; `nota`, la del pad
   —la canónica de `padsDeInst()`—; `esc`, la escucha: 1 el pad en vivo, 0 los
   clips grabados. Nunca los dos a la vez, que sería el mismo golpe dos veces.
   No tiene `input`: su entrada no es una interfaz sino un pad, y así ninguno
   de los caminos de la entrada física —monitorizar, el menú del botón IN,
   la latencia de grabación— la ve.
   El motor: cada instrumento de batería tiene `padSalida(nota)`, que SACA el
   pad de su mezcla y devuelve un nodo con él solo —con su nivel, su paneo y el
   volumen general de la caja, que es como sonaba dentro—. Drammar y BasicBeat
   conectan la voz a un nodo propio del pad en vez de a `out`; FMDrums y
   PeakDrums escriben el pad en la salida 1 + i de su worklet. Lo conecta
   `Engine.conectarDrumAux()` en la segunda pasada del rebuild, a `h.padTap`.
   Un pad sólo tiene una Drum Aux: si hubiera dos —duplicando a mano un
   proyecto—, se lo queda la primera de la lista, en el motor y en el panel.
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dauxClave, escuchaEntrada, ponerEscucha, tipoClips, dauxFuente, dauxNombreFuente, dauxDeInst, dauxMarcarPad, dauxTagBB, itemsFuenteDrumAux, menuFuenteDrumAux, dauxPonerEscucha, dauxTiraIO, grupoTiraIO, grabadorInterno, nuevaPistaDrumAux });
Object.defineProperties(globalThis, { dauxHtml: { get: () => dauxHtml, enumerable: true, configurable: true }, dauxNomPad: { get: () => dauxNomPad, enumerable: true, configurable: true }, conEscucha: { get: () => conEscucha, enumerable: true, configurable: true }, clipsDeAudio: { get: () => clipsDeAudio, enumerable: true, configurable: true }, dauxGrabador: { get: () => dauxGrabador, enumerable: true, configurable: true }, grupoConPistas: { get: () => grupoConPistas, enumerable: true, configurable: true } });
/* El pad de una Drum Aux por su clave: en FMDrums y PeakDrums las octavas se
   repiten, en BasicBeat manda la clase de altura y en Drammar la nota exacta;
   en SPSDrums también, pero se guarda el índice de su pista. */
function dauxClave(tipo, nota) {
  nota = Math.round(+nota);
  if (tipo === 'fmdrums') return fmdIndice(nota);
  if (tipo === 'peakdrums') return pkdIndice(nota);
  // SPSDrums: la nota EXACTA del mapa de la Machinedrum, que no se repite por octavas
  if (tipo === 'spsdrums') return spsIndice(nota);
  /* LXRDrums: la VOZ, que es lo que tiene salida propia. Los dos charles son
     una voz y se van juntos a la misma Drum Aux. */
  if (tipo === 'lxrdrums') return lxrVoz(nota);
  if (tipo === 'drums') return ((nota % 12) + 12) % 12;
  return nota;
}
const dauxHtml = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dauxNomPad = pd => pd.fab ? T(pd.nom) : pd.nom;
/* LA ESCUCHA de una pista que graba una señal INTERNA: la Drum Aux —su pad—
   y, desde el 25-sep-2026, el GRUPO —lo que le llega de sus pistas—. 1 es
   ENTRADA, lo que llega en vivo; 0 es CLIPS, lo grabado. Nunca las dos, que
   sería lo mismo dos veces. En la Drum Aux vive en `t.daux.esc`; en el grupo,
   en `t.gesc`, que falta en los proyectos de antes y vale ENTRADA. */
const conEscucha = t => !!t && (!!t.daux || t.type === 'group');
function escuchaEntrada(t) {
  if (!t) return true;
  if (t.daux) return t.daux.esc !== 0;
  if (t.type === 'group') return t.gesc !== 0;
  return true;
}
function ponerEscucha(t, entrada, tras) {
  if (t.daux) t.daux.esc = entrada ? 1 : 0;
  else if (t.type === 'group') t.gesc = entrada ? 1 : 0;
  else return;
  E.escuchaDrumAux(t, tras);
}
/* QUÉ CLIPS LLEVA UNA PISTA: 'audio' las de audio —Drum Aux incluidas— y los
   grupos, que desde el 25-sep-2026 graban lo que les llega; 'midi' las MIDI.
   Lo que decide que un clip se dibuje como onda, se abra en el editor de
   audio, se toque por el lector de flux o pueda caer en otra pista al
   arrastrarlo. */
function tipoClips(t) {
  if (!t) return null;
  if (t.type === 'audio' || t.type === 'group') return 'audio';
  return t.type === 'midi' ? 'midi' : null;
}
const clipsDeAudio = t => tipoClips(t) === 'audio';
/* De dónde sale: `{ t, nota, clave, nom, fab }` o null —sin elegir, la pista
   de la caja borrada o sin caja de ritmos puesta—. */
function dauxFuente(t, proy) {
  const Q = proy || P, d = t && t.daux;
  if (!d || d.track == null || d.nota == null) return null;
  const f = Q.tracks.find(x => x.id === d.track);
  if (!f || f.type !== 'midi' || !f.inst) return null;
  const lista = dauxPads(f.inst);
  if (!lista) return null;
  const clave = dauxClave(f.inst.type, d.nota);
  const pd = lista.find(x => dauxClave(f.inst.type, x.nota) === clave);
  return pd ? { t: f, nota: pd.nota, clave, nom: pd.nom, fab: pd.fab } : null;
}
function dauxNombreFuente(t) {
  const f = dauxFuente(t);
  return f ? f.t.name + ' › ' + dauxNomPad(f) : T('sin pad');
}
/* Las Drum Aux que se llevan pads de este instrumento, por clave de pad. */
function dauxDeInst(dev) {
  const m = new Map();
  const f = P.tracks.find(x => x.inst === dev);
  if (!f) return m;
  P.tracks.forEach(t => {
    if (!t.daux || t.daux.track !== f.id || t.daux.nota == null) return;
    const c = dauxClave(dev.type, t.daux.nota);
    if (!m.has(c)) m.set(c, t);
  });
  return m;
}
/* La marca en el pad de la caja: un filete del color de la Drum Aux, «AUX»
   arriba a la derecha y, en la ayuda, por dónde sale. */
function dauxMarcarPad(p, aux) {
  if (!aux) return;
  p.classList.add('aux');
  p.style.setProperty('--auxc', colPista(aux.color));
  const b = document.createElement('div'); b.className = 'pax'; b.textContent = 'AUX';
  p.appendChild(b);
  p.title += ' · ' + T('sale por la Drum Aux') + ' «' + aux.name + '»';
}
/* BasicBeat no tiene rejilla de pads: lo dice el rótulo de su SALIDA. */
function dauxTagBB(dev) {
  const m = dauxDeInst(dev);
  if (!m.size) return '';
  const kit = clamp(Math.round((dev.params && dev.params.kit) || 0), 0, BB_NOMBRES.length - 1);
  return [...m.keys()].sort((a, b) => a - b).map(k => T(BB_NOMBRES[kit][k]) + ' → ' + m.get(k).name).join(' · ');
}
/* La lista para elegir el pad. Con `plano`, todo en una columna —para el
   submenú del botón derecho, que no admite otro nivel—; sin él, una entrada
   por caja con sus pads en submenú, que es lo que cabe bajo un botón: Drammar
   tiene 47. Los pads que ya tienen otra Drum Aux salen apagados y dicen cuál. */
function itemsFuenteDrumAux(t, plano) {
  const cajas = P.tracks.filter(x => x !== t && x.type === 'midi' && x.inst && x.inst.type !== 'cvoltura' && dauxPads(x.inst));
  if (!cajas.length) return ['No hay ninguna caja de ritmos en el proyecto'];
  const actual = dauxFuente(t);
  const tomados = new Map();
  P.tracks.forEach(a => {
    if (a === t || !a.daux) return;
    const f = dauxFuente(a);
    if (f && !tomados.has(f.t.id + '|' + f.clave)) tomados.set(f.t.id + '|' + f.clave, a);
  });
  const padsDe = c => dauxPads(c.inst).map(pd => {
    const clave = dauxClave(c.inst.type, pd.nota), otra = tomados.get(c.id + '|' + clave);
    const es = !!actual && actual.t === c && actual.clave === clave;
    const rot = (es ? '● ' : '') + dauxHtml(dauxNomPad(pd))
      + (otra ? ' <span class="ka">→ ' + dauxHtml(otra.name) + '</span>' : '');
    return [rot, otra || es ? null : () => ponerFuenteDrumAux(t, c, pd.nota), '', null, 1];
  });
  const nomInst = c => nomDev(c.inst);
  const o = [];
  cajas.forEach(c => {
    const rot = dauxHtml(c.name) + ' <span class="ka">' + dauxHtml(nomInst(c)) + '</span>';
    if (plano) { o.push([rot, null, '', null, 1]); o.push(...padsDe(c)); }
    else o.push([rot, null, '', () => padsDe(c), 1]);
  });
  o.push('-', ['Sin pad', t.daux.track != null ? () => ponerFuenteDrumAux(t, null, null) : null]);
  return o;
}
function menuFuenteDrumAux(btn, t) { menuBajoBoton(btn, itemsFuenteDrumAux(t, false)); }
function ponerFuenteDrumAux(t, c, nota) {
  if (!t.daux) return;
  H.push();
  t.daux.track = c ? c.id : null;
  t.daux.nota = c ? nota : null;
  E.rebuild(); renderAll();
  const f = dauxFuente(t);
  toast(f ? `${f.t.name} › ${dauxNomPad(f)} → ${t.name}` : `${t.name}: ` + T('sin pad'));
}
/* La escucha no reconstruye nada: cruza dos ganancias, con una rampa de 5 ms. */
function dauxPonerEscucha(t, entrada) {
  if (!conEscucha(t)) return;
  ponerEscucha(t, entrada);
  renderMixer(); renderHeads();
}
/* La tira del mezclador: donde una pista de audio lleva su entrada y su
   monitor, una Drum Aux lleva su pad y su escucha. */
function dauxTiraIO(io, t) {
  const f = dauxFuente(t);
  const b = el('button', 'fila');
  b.textContent = '◆ ' + (f ? dauxNomPad(f) : T('sin pad'));
  b.title = f ? 'Drum Aux · ' + f.t.name + ' › ' + dauxNomPad(f) + ' · ' + T('clic para cambiar el pad')
    : T('Drum Aux sin pad · clic para elegir uno de una caja de ritmos');
  b.onclick = e => { e.stopPropagation(); menuFuenteDrumAux(b, t); };
  const esc = escuchaEntrada(t);
  const mb = el('button', esc ? 'fila dxe' : 'fila', esc ? 'ENTRADA' : 'CLIPS');
  mb.title = T(esc ? 'Suena el pad en vivo y los clips de la pista callan · clic para escuchar los clips'
    : 'Suenan los clips grabados y el pad en vivo calla · clic para escuchar el pad');
  mb.onclick = () => dauxPonerEscucha(t, !escuchaEntrada(t));
  io.append(b, mb);
}
/* La tira de un grupo: donde una pista de audio lleva su entrada, el grupo
   dice que es un BUS y lleva su escucha, como la Drum Aux. */
function grupoTiraIO(io, t) {
  const g = el('div', 'ghost bus', 'BUS');
  g.title = T('Un grupo no tiene entrada propia: lo alimentan las pistas que salen a él');
  const esc = escuchaEntrada(t);
  const mb = el('button', esc ? 'fila dxe' : 'fila', esc ? 'ENTRADA' : 'CLIPS');
  mb.title = T(esc ? 'Suena lo que llega al grupo y sus clips callan · clic para escuchar los clips'
    : 'Suenan los clips grabados y lo que llega al grupo calla · clic para escuchar lo que llega');
  mb.onclick = () => dauxPonerEscucha(t, !escuchaEntrada(t));
  io.append(g, mb);
}
/* El grabador de una señal INTERNA —el pad de una Drum Aux, lo que le llega a
   un grupo—: cuelga del `padTap` —la señal antes de la escucha, así que se
   graba aunque se esté oyendo CLIPS— y graba en estéreo, en el modo INTERNO
   del grabador: arranca en la muestra del primer pulso y graba como silencio
   la entrada vacía —entre golpe y golpe de Drammar no hay ningún nodo sonando
   delante—. Ver RecProcessor.
   LO QUE LLEGA VIENE TARDE la latencia de lo de delante (`E.tardeInterno`): se
   graba desde esas muestras después, así que el clip cae en la rejilla, y al
   sonar el lector espera lo mismo (`clipsTarde` en motor.js). Hasta el
   22-dic-2026 un grupo no lo compensaba y la onda se veía a la derecha. */
function grabadorInterno(t) {
  const h = E.nodes.get(t.id);
  if (!h || !h.padTap || (t.daux && !h.padOk)) return null;
  const g = ctx.createGain();
  /* Con el motor de DAWning para Mac, al disco (EL GRABADOR NATIVO). */
  if (natGrabDisco()) {
    const e = natGrabEntrada(t, { node: g, nch: 2, cleanup() { try { g.disconnect(); } catch (x) { globalThis.calla?.(x) } } }, null, true);
    h.padTap.connect(g); g.connect(e.node);
    return e;
  }
  const node = nuevoWorklet(ctx, 'rec-proc', {
    numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit',
    processorOptions: { nch: 2, interno: 1 }
  });
  h.padTap.connect(g); g.connect(node);
  const entry = {
    t, node, chunks: [], nch: 2, done: null, key: null, cortado: null,
    interno: true, daux: !!t.daux, grupo: t.type === 'group',
    tap: { node: g, nch: 2, cleanup() { try { g.disconnect(); } catch (e) { globalThis.calla?.(e) } } }
  };
  node.port.onmessage = ev => {
    if (ev.data.done) { entry.done && entry.done(); return; }
    entry.chunks.push(ev.data.ch.map(x => new Float32Array(x)));
  };
  return entry;
}
const dauxGrabador = grabadorInterno;
/* Lo que le llega a un grupo: alguna pista —u otro grupo— sale a él. */
const grupoConPistas = t => P.tracks.some(x => x !== t && x.dest === t.id);
function nuevaPistaDrumAux() {
  H.push();
  const n = P.tracks.filter(x => x.daux).length + 1;
  const t = newTrack('audio', 'Drum Aux ' + n, P.tracks.length);
  t.input = null;
  t.daux = { track: null, nota: null, esc: 1 };
  P.tracks.push(t);
  E.rebuild(); renderAll();
  const hay = P.tracks.some(x => x.type === 'midi' && x.inst && dauxPads(x.inst));
  toast(hay ? 'Drum Aux creada · elige su pad con el botón ◆ de su cabecera'
    : 'Drum Aux creada · pon una caja de ritmos en una pista MIDI para darle un pad', 5000);
}

})(); // ── fin de los nombres propios
