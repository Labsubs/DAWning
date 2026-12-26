/* ============================ PROYECTO ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { newTrack, newVca, esVca, vcasDe, vcaMiembros, vcaMigrar, newEnlace, enlaceDe, enlacePistas, enlaceMigrar, newProject });
Object.defineProperties(globalThis, { newDevice: { get: () => newDevice, set: v => { newDevice = v; }, enumerable: true, configurable: true }, soloEfectivo: { get: () => soloEfectivo, enumerable: true, configurable: true }, muteEfectivo: { get: () => muteEfectivo, enumerable: true, configurable: true }, ENLACE_QUE: { get: () => ENLACE_QUE, enumerable: true, configurable: true }, ENLACE_QUE_NOM: { get: () => ENLACE_QUE_NOM, enumerable: true, configurable: true } });
function newDevice(type) {
  const def = DEVICES[type] || INSTS[type] || MIDIFX[type];
  const d = { id: uid('d'), type, on: true, params: {} };
  // los valores por defecto que son objetos se clonan: si no, todos los
  // dispositivos compartirían el mismo mapa de pads
  def.p.forEach(x => d.params[x.k] = (x.d && typeof x.d === 'object')
    ? JSON.parse(JSON.stringify(x.d)) : x.d);
  /* Lo que no es un parámetro y nace con el dispositivo (las ramas de una
     Cadena) lo pone su ficha. */
  if (def.alNacer) def.alNacer(d);
  return d;
}
function newTrack(type, name, i) {
  return {
    id: uid('t'), type, name, color: TRACK_COLORS[i % TRACK_COLORS.length],
    h: 68, vol: 0, pan: 0, mute: false, solo: false, arm: false,
    sends: [0, 0], chain: [], midiChain: [], clips: [],
    slots: [],        // los clips del Lanzador, uno por escena o null
    // Automatización: un carril por parámetro, cada uno una lista de puntos de
    // ruptura {b: pulso, v: valor} ordenada por pulso. Sin carril, el valor fijo
    // de la pista manda; con carril, el valor fijo pasa a ser solo el que se ve
    // cuando el transporte está parado.
    auto: {},
    // enrutado de entrada: qué dispositivo y qué canal físico entra en esta pista
    input: type === 'audio' ? { dev: '', ch: 0, stereo: false, mon: false } : null,
    out: null,        // null = al máster; un número = par de salidas directo
    /* Destino de la suma: null = máster, o el id de una pista de grupo. El par
       de salidas directo (`out`) manda sobre esto, igual que en cualquier
       consola: una salida directa saca la pista del bus. */
    dest: null,
    cue: false,       // escucha previa por el par de cue

    /* Una pista MIDI nace sin instrumento, igual que el proyecto nuevo: el slot
       está vacío hasta que se arrastra uno del navegador o se elige en la cadena. */
    inst: null
  };
}
/* ============================================================================
   VCA · el modelo
   Pedido por Lord Labsubs el 8-nov-2026 (diseño en `claude/vca.md`). Un VCA es
   un fader SIN AUDIO: su valor en dB se suma al fader de cada canal que lo
   sigue. Lo que da y un grupo no: los envíos POST bajan con la pista —un grupo
   deja la reverb donde estaba y la mezcla se moja—, un canal puede estar en
   varios VCA y además sumar a su grupo, y su automatización va ENCIMA de la de
   cada pista, sin reescribirla.
   NO es una pista y no va en `P.tracks` —la regla de la pista de
   transposición—: metido ahí habría que sacarlo a mano del motor, la PDC, los
   stems, el armado, el Lanzador y la selección, y el primero que se olvidara
   sería un fallo. Vive en `P.vcas`; cada canal dice a cuáles sigue en
   `t.vcas` (ids). Pueden seguirlo pistas, Drum Aux, grupos y retornos; el
   máster no —ya es su propio fader— y un VCA tampoco: dentro de otro pediría
   vigilar ciclos y enseñar el nivel en cadena.
   `chain` va vacía y no se usa: está para que lo que recorre las cadenas de
   cualquier canal —moduladores, superficies, MCP— no tenga que preguntar.
   ========================================================================== */
const VCA_COLOR0 = 7;                 // el primero nace azul, que no lleva ninguna pista de fábrica
function newVca(name, i) {
  return {
    id: uid('v'), name, color: TRACK_COLORS[(VCA_COLOR0 + i) % TRACK_COLORS.length],
    vol: 0, mute: false, solo: false,
    auto: {}, autoView: 'vol',        // su carril en el arreglo es siempre el del volumen
    chain: []
  };
}
/* ¿Es un VCA? Por pertenencia a la lista y no por una marca: un objeto de otro
   proyecto —el de un render— no lo es de éste. */
function esVca(c, Pp) { return !!c && ((Pp || P).vcas || []).includes(c); }
/* Los VCA que sigue un canal, en el orden en que los lista, sin repetidos y
   sin los que ya no existen. */
function vcasDe(Pp, t) {
  const L = (Pp && Pp.vcas) || [];
  if (!t || !Array.isArray(t.vcas) || !t.vcas.length || !L.length) return [];
  const out = [];
  t.vcas.forEach(id => { const v = L.find(x => x.id === id); if (v && !out.includes(v)) out.push(v); });
  return out;
}
/* Los canales que sigue un VCA: pistas y retornos, en el orden del mezclador. */
function vcaMiembros(v, Pp) {
  Pp = Pp || P;
  if (!v) return [];
  return (Pp.tracks || []).concat(Pp.returns || []).filter(t => Array.isArray(t.vcas) && t.vcas.includes(v.id));
}
/* Lo que el mute y el solo de los VCA le hacen a un canal: el mute de un VCA
   calla a sus canales y su solo los pone en solo, como si se hubiera pulsado
   el botón de cada uno. Los dos los mira `applyMix`, y las superficies y la
   tira para sus luces. */
const soloEfectivo = (t, Pp) => !!(t && (t.solo || vcasDe(Pp || P, t).some(v => v.solo)));
const muteEfectivo = (t, Pp) => !!(t && (t.mute || vcasDe(Pp || P, t).some(v => v.mute)));
/* El nivel que de verdad lleva un canal: su fader más el de cada VCA que
   sigue. `ver` deja pasar lo que ENSEÑA cada VCA —su carril sonando—, que es
   lo que dibuja la marca de su tira. */
function vcaNivel(t, ver) {
  let db = +t.vol || 0;
  vcasDe(P, t).forEach(v => { db += (ver && v._verDb != null) ? v._verDb : (+v.vol || 0); });
  return db;
}
/* Sanea lo que trae un proyecto: VCA bien formados, pertenencias que apuntan a
   un VCA que existe, y nada en sus cadenas. Un proyecto anterior abre sin VCA
   y suena igual: sin pertenencias no se monta ningún nodo. */
function vcaMigrar(proj) {
  if (!Array.isArray(proj.vcas)) proj.vcas = [];
  proj.vcas = proj.vcas.filter(v => v && typeof v === 'object');
  proj.vcas.forEach((v, i) => {
    if (!v.id) v.id = uid('v');
    if (typeof v.name !== 'string' || !v.name) v.name = 'VCA ' + (i + 1);
    if (!v.color) v.color = TRACK_COLORS[(VCA_COLOR0 + i) % TRACK_COLORS.length];
    v.vol = clamp(+v.vol || 0, MTR_BOT, MTR_TOP);
    v.mute = !!v.mute; v.solo = !!v.solo;
    if (!v.auto || typeof v.auto !== 'object') v.auto = {};
    /* Un VCA sólo tiene volumen: lo demás que traiga su automatización no es
       de nadie. */
    Object.keys(v.auto).forEach(k => { if (k !== 'vol') delete v.auto[k]; });
    v.autoView = 'vol';
    v.chain = [];
  });
  const ids = new Set(proj.vcas.map(v => v.id));
  (proj.tracks || []).concat(proj.returns || []).forEach(t => {
    if (!t || t.vcas == null) return;
    if (!Array.isArray(t.vcas)) { delete t.vcas; return; }
    t.vcas = [...new Set(t.vcas.filter(id => ids.has(id)))];
    if (!t.vcas.length) delete t.vcas;
  });
  if (proj.master) delete proj.master.vcas;
}

/* ============================================================================
   GRUPOS DE MEZCLA · el modelo
   Un grupo de mezcla ENLAZA controles de varias pistas: mover el fader de una
   mueve el de las demás, y lo mismo el paneo, el mute, el solo, armar y
   seleccionar, según lo que tenga marcado. No suma audio —eso es un grupo— ni
   añade un fader —eso es un VCA—: no toca el motor. Es la selección de varias
   pistas (`multiGrupo`), pero guardada en el proyecto y con nombre.
   `que` dice qué se enlaza; el volumen y el paneo se mueven en RELATIVO —se
   conservan las diferencias— y lo demás toma el estado de la pulsada.
   Una pista está en UN grupo de mezcla como mucho: con dos, mover una
   arrastraría a las de los dos y un gesto acabaría moviendo media mesa.
   Sólo pistas (de audio, MIDI, Drum Aux y grupos): es lo que reparte
   `multiGrupo`, y los retornos se mueven con un VCA.
   ========================================================================== */
const ENLACE_QUE = ['vol', 'pan', 'mute', 'solo', 'arm', 'sel'];
const ENLACE_QUE_NOM = { vol: 'Volumen', pan: 'Paneo', mute: 'Mute', solo: 'Solo', arm: 'Armar', sel: 'Selección' };
function newEnlace(name, i, miembros) {
  const que = {}; ENLACE_QUE.forEach(k => { que[k] = true; });
  return { id: uid('g'), name, color: TRACK_COLORS[(3 + i) % TRACK_COLORS.length], que, on: true, miembros: miembros || [] };
}
function enlaceDe(t, Pp) {
  if (!t) return null;
  return ((Pp || P).enlaces || []).find(g => g.miembros.includes(t.id)) || null;
}
function enlacePistas(g, Pp) {
  Pp = Pp || P;
  return g ? (Pp.tracks || []).filter(t => g.miembros.includes(t.id)) : [];
}
function enlaceMigrar(proj) {
  if (!Array.isArray(proj.enlaces)) proj.enlaces = [];
  const pistas = new Set((proj.tracks || []).map(t => t.id)), usadas = new Set();
  proj.enlaces = proj.enlaces.filter(g => g && typeof g === 'object');
  proj.enlaces.forEach((g, i) => {
    if (!g.id) g.id = uid('g');
    if (typeof g.name !== 'string' || !g.name) g.name = 'Grupo de mezcla ' + (i + 1);
    if (!g.color) g.color = TRACK_COLORS[(3 + i) % TRACK_COLORS.length];
    const q = g.que && typeof g.que === 'object' ? g.que : {};
    g.que = {}; ENLACE_QUE.forEach(k => { g.que[k] = q[k] !== false; });
    g.on = g.on !== false;
    /* Una pista en dos grupos se queda en el primero. */
    g.miembros = [...new Set(Array.isArray(g.miembros) ? g.miembros : [])].filter(id => pistas.has(id) && !usadas.has(id));
    g.miembros.forEach(id => usadas.add(id));
  });
  proj.enlaces = proj.enlaces.filter(g => g.miembros.length > 1);
}

function newProject() {
  const p = {
    name: 'Sin título', bpm: 120, sigN: 4, sigD: 4,
    /* Mapa de tempo: lista ordenada por pulso, con un punto siempre en b=0.
       `curva` 0 = escalón, 1 = rampa lineal en BPM hasta el punto siguiente.
       P.bpm sigue existiendo y es el tempo del primer punto, así que un proyecto
       guardado antes de esto se abre y funciona sin conversión. */
    tempo: [{ b: 0, bpm: 120, curva: 0 }],
    compases: [{ b: 0, n: 4, d: 4 }],
    marcas: [],
    /* Do CROMÁTICA, a petición de Lord Labsubs. Nació en A# frigio, que es una
       decisión musical fuerte metida en un proyecto vacío: tiñe el sombreado del
       piano roll, decide a qué grado cae cada nota que se dibuja —«Solo escala»
       viene activado— y pliega el teclado por unas filas y no otras, todo antes
       de que nadie haya tocado nada. Cromática no elige por nadie: los doce
       semitonos están dentro, así que no hay grados ajenos ni ajuste que
       corrija lo que se escribe. Quien quiera una escala la pone.
       Un proyecto guardado conserva la suya: esto es sólo lo que trae uno
       nuevo, y es además lo que restaura el doble clic (`deFabrica`). */
    key: { root: 0, scale: 'Cromática' },
    /* Groove: swing global. Un proyecto nuevo nace RECTO, y uno guardado
       antes de que esto existiera también —`migrarProyecto` le pone esto
       mismo—, así que abre sonando como se guardó. */
    groove: { m: 'off', amt: 62, fig: 16 },
    loop: { on: true, a: 0, b: 16 },
    /* El Lanzador: sus escenas y la cuantización de lanzamiento. Los clips
       van en cada pista (`t.slots`). Ver el banner LANZADOR. */
    lanz: lzNuevo(),
    // Ruteo de salidas: qué par de canales físicos usa cada bus.
    // master 0 = salidas 1/2, cue 1 = salidas 3/4 si la interfaz las tiene.
    outs: { master: 0, cue: 1, cueVol: 0, clickVol: -6, clickCue: false },
    /* Regla de panorama: índice en PAN_LEYES (0 dB, −3 dB, −6 dB).
       Un proyecto NUEVO nace en −3 dB. Potencia constante —0 dB— es lo que hace
       el panorámico del navegador si no se le compensa, y eso significa que
       mover el paneo sube el nivel sin que nadie lo haya pedido: no es una
       decisión de mezcla, es un efecto secundario de la implementación. Se
       queda como opción, porque es lo que suena en los proyectos hechos hasta
       hoy y cambiárselo por debajo sería cambiarles la mezcla.
       Los proyectos guardados sin este campo siguen abriendo en 0: lo decide el
       `|| 0` de la carga, no este valor. */
    panLaw: 1,
    /* Bloqueo de fase del fluxing (Phase Vocoder) para los clips que no lo
       deciden ellos: Audio ▸ Bloqueo de fase en el fluxing. Nace quitado porque
       ablanda los ataques de la percusión (22 → 59 ms a ×4) y la prueba de
       tonalidad no sabe separar un golpe de una nota. */
    plock: 0,
    /* Los clips de los grupos van en la rejilla (22-dic-2026, ver `gruposEnRejilla`). */
    clipsGrupo: 1,
    // cómo se recopilan las muestras al guardar: la eligió el usuario una vez
    // y ⌘S la respeta en vez de reconvertirlo todo a 24 bits
    calidad: '24',
    // compases de metrónomo antes de empezar a grabar; 0 = sin cuenta
    cuenta: 1,
    tracks: [], returns: [], master: { vol: 0, pan: 0, chain: [], auto: {} },
    /* Los VCA (ver VCA · el modelo) y los grupos de mezcla (ver GRUPOS DE
       MEZCLA): un proyecto nuevo no trae ninguno. */
    vcas: [], enlaces: [],
    /* Los mapeos a un controlador externo. Van en el PROYECTO y no en la
       máquina —lo pidió así—: un proyecto se abre en otro sitio con sus
       mapeos puestos, y dos proyectos del mismo día pueden querer el mismo
       mando en cosas distintas. Lo que sí es de la máquina es el PUERTO, y
       por eso un mapeo NO guarda de qué entrada vino: guarda el mensaje
       —canal, tipo y número— y lo acepta venga por donde venga. Cambiar de
       interfaz no rompe un mapeo. */
    midiMap: []
  };
  /* Un proyecto nuevo abre limpio: una pista MIDI y una de audio, las dos
     vacías, y el slot de instrumento de la MIDI sin nada dentro. Antes traía
     tres pistas con batería y bajo ya montados y cuatro compases de ejemplo,
     que servían para oír algo al primer Play pero había que desmontar cada vez
     que se empezaba de cero. */
  p.tracks.push(newTrack('midi', 'MIDI 1', 0));
  p.tracks.push(newTrack('audio', 'Audio 1', 1));

  // Los dos retornos sí vienen puestos: son la estructura del mezclador, no
  // material del proyecto, y los envíos sirven desde el minuto cero. El máster
  // NO lleva nada: un limitador metido sin pedirlo decide por quien empieza.
  const r1 = newTrack('return', 'A Reverb', 5); r1.chain.push(newDevice('reverb'));
  r1.chain[0].params.mix = 1;
  const r2 = newTrack('return', 'B Delay', 6); r2.chain.push(newDevice('delay'));
  r2.chain[0].params.mix = 1;
  p.returns.push(r1, r2);
  return p;
}

})(); // ── fin de los nombres propios
