/* ============================================================================
   PUSH · el navegador: escuchar, buscar, las muestras y los audios, y
   Shift + Add (6-dic-2026)
   Lord Labsubs: «Navegador: no se puede escuchar antes de cargar ni buscar,
   no hay muestras ni audios, y falta Shift+Add para crear una pista».

   · MUESTRAS Y AUDIOS: en ADD, detrás de las clases de dispositivos, las
     MUESTRAS del proyecto y, si el navegador de la pantalla tiene una carpeta
     abierta, sus AUDIOS. Los elementos son claves con prefijo —`b:` una
     muestra, `f:` un archivo— para no confundirlas con las de los
     dispositivos. Cargar uno lo suelta como al arrastrarlo (`dropPayload`):
     en una pista de audio, donde está el cabezal; en otra, en una pista de
     audio nueva con su nombre.
   · ESCUCHAR: el séptimo botón de arriba enciende la escucha; encendida, la
     muestra o el audio elegido suena al llegar a él, por el mismo camino que
     el ▶ del navegador de la pantalla (`navSonar`: la escucha previa si está
     activa, si no el máster). Apagarla o cerrar el navegador lo para.
   · BUSCAR: lo que se escribe en el buscador del navegador de la pantalla
     abre en el Push, la primera, la clase «Buscar: …» con todo lo que
     coincide —dispositivos, muestras y audios—. Y con SHIFT, los encoders de
     las listas saltan de letra en letra (la primera letra del nombre).
   · SHIFT + ADD: PISTA NUEVA. La lista del medio es el tipo —MIDI, audio,
     grupo o retorno— y la de la derecha, en una MIDI, su instrumento (o
     ninguno). Cargar la crea al final, como «Nueva pista», y la elige.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushNavNom, pushNavCatsAudio, pushNavBuscar, pushNavCatsPista, pushNavInstsPista, pushNavPreNom, pushNavOirBoton, pushNavOir, pushNavLetra, pushNavCargarMas, pushClipVista, pushClipZoom, pushClipDesplazar, pushClipFlux, pushClipArriba, pushClipMarcas, pushClipLuzArriba, pushClipArribaModelo, pushClipNombres });
Object.defineProperties(globalThis, { pushNavEsAudio: { get: () => pushNavEsAudio, enumerable: true, configurable: true }, pushNavEsPista: { get: () => pushNavEsPista, enumerable: true, configurable: true }, pushNavTitulo: { get: () => pushNavTitulo, enumerable: true, configurable: true }, pushClipFluxNom: { get: () => pushClipFluxNom, enumerable: true, configurable: true }, pushClipFluxF: { get: () => pushClipFluxF, enumerable: true, configurable: true } });
const pushNavEsAudio = k => typeof k === 'string' && (k.startsWith('b:') || k.startsWith('f:'));
const pushNavEsPista = k => typeof k === 'string' && k.startsWith('t:');
const PUSH_NAV_PISTAS = [['t:midi', 'Pista MIDI'], ['t:audio', 'Pista de audio'], ['t:grupo', 'Grupo'], ['t:ret', 'Retorno']];
function pushNavNom(k) {
  if (k.startsWith('b:')) return BUFNAMES.get(k.slice(2)) || T('muestra');
  if (k.startsWith('f:')) return k.slice(2).split('/').pop();
  if (pushNavEsPista(k)) return T((PUSH_NAV_PISTAS.find(x => x[0] === k) || [, k])[1]);
  return presetFicha(k).n;
}
function pushNavCatsAudio(f) {
  f = f || (() => true);
  const ms = [...BUFNAMES.keys()].filter(id => BUFFERS.has(id) && !rmpEsSuya(id) && !laiEsCandidato(id) && !congEsSuyo(id) && f(BUFNAMES.get(id)))
    .sort((a, b) => BUFNAMES.get(a).localeCompare(BUFNAMES.get(b), 'es', { sensitivity: 'base' })).map(id => 'b:' + id);
  const as = [...FILES.keys()].filter(f).sort().slice(0, 500).map(k => 'f:' + k);
  return [{ n: 'Muestras', items: ms }, { n: 'Audios', items: as }].filter(g => g.items.length);
}
/* Lo del buscador de la pantalla, como una clase más: la primera. */
function pushNavBuscar(cats, modo) {
  const i = document.getElementById('bFilter'), q = i ? i.value.trim().toLowerCase() : '';
  if (!q) return cats;
  const ve = s => String(s).toLowerCase().includes(q);
  const items = [];
  cats.forEach(g => g.items.forEach(k => { if (!items.includes(k) && ve(pushNavNom(k))) items.push(k); }));
  if (modo === 'add') pushNavCatsAudio(ve).forEach(g => g.items.forEach(k => { if (!items.includes(k)) items.push(k); }));
  return [{ n: T('Buscar') + ': ' + i.value.trim(), busca: true, items }].concat(cats);
}
function pushNavCatsPista() { return [{ n: 'Pista nueva', items: PUSH_NAV_PISTAS.map(x => x[0]) }]; }
/* En una pista MIDI nueva, a la derecha, su instrumento. */
function pushNavInstsPista(k) {
  if (k !== 't:midi') return [null];
  const L = pushNavClases();
  return [null].concat(L.sint.items, L.drum.items).map(x => x && { inst: x });
}
function pushNavPreNom(p) {
  if (!p) return T(PUSH.nav && PUSH.nav.modo === 'pista' ? 'Sin instrumento' : 'Valores iniciales');
  if (p.inst) return presetFicha(p.inst).n;
  return presetNombre(p) + (p.tuyo ? ' ·' : '');
}
const pushNavTitulo = nav => T(nav.modo === 'add' ? 'AÑADIR' : nav.modo === 'pista' ? 'PISTA NUEVA' : 'CAMBIAR');

/* --- escuchar --- */
function pushNavOirBoton() {
  const nav = PUSH.nav; if (!nav) return;
  nav.oir = !nav.oir;
  if (nav.oir) { nav._oido = null; pushNavOir(); } else navParar();
  pushAvisar(T(nav.oir ? 'Escuchar' : 'Sin escuchar'));
}
async function pushNavOir() {
  const nav = PUSH.nav; if (!nav || !nav.oir) return;
  const k = pushNavItem(nav);
  if (k === nav._oido) return;
  nav._oido = k;
  if (!pushNavEsAudio(k)) { navParar(); return; }
  try {
    let buf = k.startsWith('b:') ? BUFFERS.get(k.slice(2)) : await bufPreescucha(k.slice(2));
    if (buf && buf.disco) buf = await clipDiscoTrozoReal(buf, 0, 30);
    if (PUSH.nav !== nav || nav._oido !== k || !nav.oir) return;   // ya se ha movido
    if (buf) navSonar(k.startsWith('b:') ? 'b:' + k.slice(2) : 'f:' + k.slice(2), buf); else navParar();
  } catch (e) { navParar(); }
}

/* --- buscar: con Shift, de letra en letra --- */
function pushNavLetra(que, d) {
  const nav = PUSH.nav; if (!nav || !d) return;
  const lista = que === 'ii' ? nav.cats[nav.ci].items.map(pushNavNom) : pushNavPresets(nav).map(pushNavPreNom);
  const ini = s => (String(s).normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '')[0] || '').toUpperCase();
  let i = que === 'ii' ? nav.ii : nav.pi;
  const l0 = ini(lista[i]);
  if (d > 0) { while (i < lista.length - 1 && ini(lista[i]) === l0) i++; }
  else {
    while (i > 0 && ini(lista[i - 1]) === l0) i--;          // al principio de la suya
    if (i > 0) { i--; const l1 = ini(lista[i]); while (i > 0 && ini(lista[i - 1]) === l1) i--; }
  }
  if (que === 'ii') { nav.ii = i; nav.pi = 0; } else nav.pi = i;
  pushAvisar(ini(lista[i]) || '·');
  pushNavOir();
}

/* --- cargar una muestra, un audio o una pista nueva --- */
async function pushNavCargarMas(nav, k, pre, c) {
  if (pushNavEsAudio(k)) {
    const d = k.startsWith('b:') ? { k: 'buf', id: k.slice(2) } : { k: 'file', n: k.slice(2) };
    const ti = c && c.kind === 'trk' && c.t.type === 'audio' ? P.tracks.indexOf(c.t) : DROP_NUEVA;
    navParar();
    await dropPayload(d, ti, E ? E.position() : 0);
    pushNavCerrar();
    pushAvisar(pushNavNom(k) + ' → ' + (P.tracks[V.selTrack] ? P.tracks[V.selTrack].name : ''));
    return true;
  }
  if (pushNavEsPista(k)) {
    const nT = P.tracks.length;
    if (k === 't:ret') { nuevaPistaRetorno(); pushNavCerrar(); pushAvisar(T('Retorno') + ' · ' + P.returns[P.returns.length - 1].name); return true; }
    if (k === 't:midi') nuevaPistaMidi(); else if (k === 't:audio') nuevaPistaAudio(); else nuevaPistaGrupo();
    if (P.tracks.length === nT) return true;
    const ti = P.tracks.length - 1;
    selectChannel('trk', ti);
    if (k === 't:midi' && pre && pre.inst) await dropPayload({ k: 'inst', t: pre.inst }, ti, 0);
    pushNavCerrar();
    pushElegir(ti);
    pushAvisar(T('Pista nueva') + ' · ' + P.tracks[ti].name + (pre && pre.inst ? ' · ' + presetFicha(pre.inst).n : ''));
    return true;
  }
  return false;
}
[[EN, {
  'Pista MIDI': 'MIDI track', 'Pista de audio': 'Audio track', 'Grupo': 'Group', 'Retorno': 'Return', 'Audios': 'Audio files',
  'Buscar': 'Search', 'Pista nueva': 'New track', 'PISTA NUEVA': 'NEW TRACK', 'Sin instrumento': 'No instrument',
  'Escuchar': 'Preview', 'Sin escuchar': 'Preview off', 'ESCUCHAR': 'PREVIEW', 'muestra': 'sample'
}], [CATALA, {
  'Pista MIDI': 'Pista MIDI', 'Pista de audio': "Pista d'àudio", 'Grupo': 'Grup', 'Retorno': 'Retorn', 'Audios': 'Àudios',
  'Buscar': 'Cercar', 'Pista nueva': 'Pista nova', 'PISTA NUEVA': 'PISTA NOVA', 'Sin instrumento': 'Sense instrument',
  'Escuchar': 'Escoltar', 'Sin escuchar': 'Sense escoltar', 'ESCUCHAR': 'ESCOLTAR', 'muestra': 'mostra'
}]].forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

/* ============================================================================
   PUSH · Clip: el zoom, los marcadores de flux, la velocidad y los nombres de
   las notas en la franja, y el motor de flux (6-dic-2026)
   Lord Labsubs: «Clip: no tiene zoom, ni marcadores de warp, ni velocidad o
   nombres de nota en la franja, ni el modo de flux del audio».

   · EL ZOOM de la franja (la onda o las notas): `PUSH.clipVista` —{id, z,
     d0}—, por clip: z es cuántas veces se acerca (1, 2, 4… hasta 64) y d0 el
     pulso del contenido donde empieza lo que se ve. La RUEDA del Push 3 acerca
     y aleja; con Shift, se desplaza. En los dos Push, los botones de arriba
     7 y 8 (ZOOM − y ZOOM +), y Página ◀ ▶ mueve la ventana media franja.
     Al acercar, lo que se ve se centra en el cabezal si el clip suena y
     está a la vista, y si no en el centro de lo que se veía.
     `pushClipVista` da la ventana y la fracción de cada pulso (`f`); la onda
     se lee sólo de la ventana (`pushOndaColumnas(c, ancho, desde)`).
   · AUDIO: el botón de arriba 1 es FLUX (encendido o apagado, como el del
     editor de audio) y el ENCODER 8 elige su motor (Granular, Phase Vocoder,
     PV Duo, Percusivo, Vinilo o S950; girado a la izquierda del todo, sin
     flux). El botón 2, MARCADOR, pone un marcador de flux donde está el
     cabezal —o, parado, en el centro de lo que se ve— anclado al instante de
     la fuente que suena ahí, como un clic en el editor de audio; Delete +
     MARCADOR los quita todos. Los marcadores se ven en la franja: una raya
     con un triángulo arriba.
   · MIDI: el botón 1 es VELOCIDADES —debajo de las notas, un palito por nota
     con su velocidad— y el 2, NOMBRES —a la izquierda, el nombre de cada fila:
     la nota, o el pad en una caja de ritmos—. Los dos se quedan puestos
     (`PUSH_AJ.clipVel`, `clipNom`); con VELOCIDADES, cada nota lleva además
     el brillo de su velocidad.
   ========================================================================== */
const PUSH_FLUX = [['gr', 'Granular'], ['pv', 'Phase Vocoder'], ['pv2', 'PV Duo'], ['pc', 'Percusivo'], ['vn', 'Vinilo'], ['s950', 'S950']];
const PUSH_ZOOM_MAX = 64;
function pushClipVista(c, tope) {
  let v = PUSH.clipVista;
  if (!v || v.id !== c.id) v = PUSH.clipVista = { id: c.id, z: 1, d0: 0 };
  v.z = clamp(v.z, 1, PUSH_ZOOM_MAX);
  const span = tope / v.z;
  v.d0 = clamp(v.d0, 0, Math.max(0, tope - span));
  return { z: v.z, d0: v.d0, span, f: b => (b - v.d0) / span, dentro: b => b >= v.d0 - 1e-9 && b <= v.d0 + span + 1e-9 };
}
function pushClipTope(c) { return Math.max(c.len, bucCont(c), 1e-6); }
function pushClipZoom(d) {
  const o = pushClipObjetivo(false); if (!o || !d) return;
  const c = o.c, tope = pushClipTope(c), v0 = pushClipVista(c, tope);
  const z = clamp(d > 0 ? v0.z * 2 : v0.z / 2, 1, PUSH_ZOOM_MAX);
  if (z === v0.z) return;
  const cab = pushPosClip(o);
  const centro = cab >= 0 && v0.dentro(cab) ? cab : v0.d0 + v0.span / 2;
  PUSH.clipVista.z = z; PUSH.clipVista.d0 = centro - tope / z / 2;
  pushClipVista(c, tope);
  pushAvisar(T('Zoom') + ' ×' + z);
}
function pushClipDesplazar(d) {
  const o = pushClipObjetivo(false); if (!o || !d) return;
  const c = o.c, tope = pushClipTope(c), v = pushClipVista(c, tope);
  if (v.z === 1) return;
  PUSH.clipVista.d0 = v.d0 + d * v.span / 2;
  const w = pushClipVista(c, tope);
  pushAvisar(pushPos(w.d0) + ' – ' + pushPos(w.d0 + w.span));
}
/* El encoder 8 en un audio: sin flux y los motores. */
function pushClipFlux(o, p) {
  const c = o.c;
  let k = c.warp ? 1 + Math.max(0, PUSH_FLUX.findIndex(x => x[0] === (c.algo || 'gr'))) : 0;
  k = clamp(k + p, 0, PUSH_FLUX.length);
  if (k === 0) c.warp = false;
  else { c.warp = true; c.algo = PUSH_FLUX[k - 1][0]; if (!c.clipBpm) c.clipBpm = P.bpm; }
  pushAvisar(T('Flux') + ': ' + (k ? T(PUSH_FLUX[k - 1][1]) : T('NO')));
}
const pushClipFluxNom = c => c.warp ? T((PUSH_FLUX.find(x => x[0] === (c.algo || 'gr')) || PUSH_FLUX[0])[1]) : T('NO');
const pushClipFluxF = c => c.warp ? (1 + Math.max(0, PUSH_FLUX.findIndex(x => x[0] === (c.algo || 'gr')))) / PUSH_FLUX.length : 0;
/* La fila de arriba en Clip. */
function pushClipArriba(i) {
  const o = pushClipObjetivo(false); if (!o) return;
  const c = o.c, audio = clipsDeAudio(o.t);
  if (i === 6 || i === 7) { pushClipZoom(i === 7 ? 1 : -1); return; }
  if (audio && i === 0) {
    H.push(); c.warp = !c.warp; if (c.warp && !c.clipBpm) c.clipBpm = P.bpm;
    clipsTocados([c.id], [o.t]); pushAvisar(T('Flux') + ': ' + (c.warp ? pushClipFluxNom(c) : T('NO'))); return;
  }
  if (audio && i === 1) {
    if (PUSH.mant.delete) {
      PUSH.uso.delete = true;
      if (!(c.marks || []).length) return;
      H.push(); c.marks = []; clipsTocados([c.id], [o.t]); pushAvisar(T('Marcadores quitados')); return;
    }
    pushClipMarcar(o); return;
  }
  if (!audio && i === 0) { PUSH_AJ.clipVel = !PUSH_AJ.clipVel; pushGuardar(); pushAvisar(T(PUSH_AJ.clipVel ? 'Velocidad a la vista' : 'Sin velocidad')); return; }
  if (!audio && i === 1) { PUSH_AJ.clipNom = !PUSH_AJ.clipNom; pushGuardar(); pushAvisar(T(PUSH_AJ.clipNom ? 'Nombres de las notas' : 'Sin nombres')); }
}
/* Un marcador de flux donde está el cabezal, o en el centro de lo que se ve. */
function pushClipMarcar(o) {
  const c = o.c;
  if (!c.warp) { pushAvisar(T('Marcadores: sólo con flux')); return; }
  const repB = bucCont(c), tope = pushClipTope(c), v = pushClipVista(c, tope);
  const cab = pushPosClip(o);
  let b = cab >= 0 ? cab : v.d0 + v.span / 2;
  b = clamp(((b % repB) + repB) % repB, 0, repB);
  b = Math.round(b * 4) / 4;                       // a la semicorchea, como al arrastrar con la rejilla
  const speed = P.bpm / (c.clipBpm || P.bpm);
  const tr = warpTramos(c, 0, b || 1e-6, repB, speed);
  const s = tr.length ? tr[tr.length - 1].s1 : (c.offset || 0);
  c.marks = c.marks || [];
  if (c.marks.some(m => Math.abs(m.b - b) < 1e-6)) { pushAvisar(T('Ya hay un marcador ahí')); return; }
  H.push();
  c.marks.push({ b: +b.toFixed(6), s: +s.toFixed(6) });
  c.marks.sort((x, y) => x.b - y.b);
  clipsTocados([c.id], [o.t]);
  pushAvisar(T('Marcador') + ' · ' + pushPos(b) + ' · ' + c.marks.length + ' ' + T('MARC.'));
}
/* Los marcadores a la vista, en fracciones de la franja: los de cada vuelta. */
function pushClipMarcas(c, v) {
  const ms = c.warp ? warpMarcas(c) : null; if (!ms) return [];
  const rep = bucCont(c), out = [];
  for (let k = 0; k * rep < v.d0 + v.span && k < 256; k++)
    ms.forEach(m => { const b = m.b + k * rep; if (v.dentro(b)) out.push(pushR3(v.f(b))); });
  return out.slice(0, 200);
}
function pushClipLuzArriba(i) {
  const o = pushClipObjetivo(false); if (!o) return 0;
  const audio = clipsDeAudio(o.t), c = o.c;
  if (i === 6 || i === 7) return PUSH_COL.blancoT;
  if (i === 0) return audio ? (c.warp ? PUSH_COL.ambar : PUSH_COL.blancoT) : (PUSH_AJ.clipVel ? PUSH_COL.ambar : PUSH_COL.blancoT);
  if (i === 1) return audio ? (c.warp ? PUSH_COL.blancoT : 0) : (PUSH_AJ.clipNom ? PUSH_COL.ambar : PUSH_COL.blancoT);
  return 0;
}
function pushClipArribaModelo(m, N, audio, c) {
  if (audio) {
    m.arriba[0] = { t: T('FLUX'), sel: !!c.warp, col: N.ambar };
    if (c.warp) m.arriba[1] = { t: T('MARCADOR'), sel: false, col: N.ambar };
  } else {
    m.arriba[0] = { t: T('VELOCIDADES'), sel: !!PUSH_AJ.clipVel, col: N.ambar };
    m.arriba[1] = { t: T('NOMBRES'), sel: !!PUSH_AJ.clipNom, col: N.ambar };
  }
  m.arriba[6] = { t: T('ZOOM −'), sel: false };
  m.arriba[7] = { t: T('ZOOM +'), sel: false };
}
/* El nombre de cada fila de las notas: la nota, o el pad en una caja. */
function pushClipNombres(t, filas, usadas, lo) {
  const nom = q => NOTE_NAMES[q % 12] + (Math.floor(q / 12) - 1);
  if (usadas) {
    const pads = pushPadsDe(t) || [], de = p => { const x = pads.find(q => q.nota === p); return x ? x.nom : nom(p); };
    const out = []; usadas.forEach((r, p) => { out[r] = de(p); }); return out;
  }
  return Array.from({ length: filas }, (_, r) => nom(lo + r));
}
[[EN, {
  'Zoom': 'Zoom', 'ZOOM −': 'ZOOM −', 'ZOOM +': 'ZOOM +', 'FLUX': 'FLUX', 'MARCADOR': 'MARKER', 'Marcador': 'Marker',
  'Marcadores quitados': 'Markers removed', 'Marcadores: sólo con flux': 'Markers: only with flux', 'Ya hay un marcador ahí': 'There is a marker there already',
  'VELOCIDADES': 'VELOCITIES', 'NOMBRES': 'NAMES', 'Velocidad a la vista': 'Velocity shown', 'Sin velocidad': 'Velocity hidden',
  'Nombres de las notas': 'Note names', 'Sin nombres': 'Names hidden', 'PV Duo': 'PV Duo', 'Granular': 'Granular', 'Flux': 'Flux'
}], [CATALA, {
  'Zoom': 'Zoom', 'ZOOM −': 'ZOOM −', 'ZOOM +': 'ZOOM +', 'FLUX': 'FLUX', 'MARCADOR': 'MARCADOR', 'Marcador': 'Marcador',
  'Marcadores quitados': 'Marcadors trets', 'Marcadores: sólo con flux': 'Marcadors: només amb flux', 'Ya hay un marcador ahí': 'Ja hi ha un marcador aquí',
  'VELOCIDADES': 'VELOCITATS', 'NOMBRES': 'NOMS', 'Velocidad a la vista': 'Velocitat a la vista', 'Sin velocidad': 'Sense velocitat',
  'Nombres de las notas': 'Noms de les notes', 'Sin nombres': 'Sense noms', 'PV Duo': 'PV Duo', 'Granular': 'Granular', 'Flux': 'Flux'
}]].forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

})(); // ── fin de los nombres propios
