/* ============================================================================
   Tomas y grupos de clips
   Dos cosas que faltaban y que resultan ser la misma pieza: un clip puede
   llevar VARIAS versiones de su contenido —las pasadas de una grabación en
   bucle— y varios clips pueden comportarse como uno.

   `c.tomas` es la lista de tomas y `c.toma` cuál está sonando. Lo que suena
   sigue estando en los campos de siempre —`bufId`, `offset`, `notes`—, así que
   el planificador, el dibujo de la onda y el guardado no se enteran de que
   existen las tomas: cambiar de toma es copiar sus campos al clip.
   `c.grupo` es un identificador compartido: seleccionar uno selecciona a todos
   los del grupo, y así se mueven y se borran juntos. El comping se apoya en las
   dos: partir el clip por el tramo elegido y darle otra toma al trozo de en
   medio, con todos los trozos en el mismo grupo.
   ========================================================================== */
function aplicarToma(c, i) {
  if (!c.tomas || !c.tomas.length) return false;
  const k = clamp(i | 0, 0, c.tomas.length - 1);
  const tk = c.tomas[k];
  c.toma = k;
  if (tk.bufId != null) { c.bufId = tk.bufId; c.offset = tk.offset || 0; }
  if (tk.notes) c.notes = JSON.parse(JSON.stringify(tk.notes));
  /* Una toma del Lanzador trae además cómo se lee su audio: la grabada va con
     flux al tempo de cuando se grabó y la original con lo suyo. Las del
     arreglo no lo llevan y comparten el del clip. */
  if (tk.bufId != null && 'warp' in tk) {
    c.warp = tk.warp; c.clipBpm = tk.clipBpm; c.algo = tk.algo || c.algo;
    if (tk.wp) c.wp = JSON.parse(JSON.stringify(tk.wp));
    if (tk.marks) c.marks = JSON.parse(JSON.stringify(tk.marks)); else delete c.marks;
  }
  return true;
}
const nombreToma = (c, i) => {
  const tk = c.tomas && c.tomas[i];
  return (tk && tk.nom) || ('Toma ' + (i + 1));
};
/* Clips que se mueven con éste: él solo, o todo su grupo */
function conSuGrupo(c) {
  const out = [];
  if (!c.grupo) return out;
  eachClip((x, t, ti) => { if (x.grupo === c.grupo) out.push({ c: x, t, ti }); });
  return out;
}
function agruparClips() {
  const g = selectedClips();
  if (g.length < 2) { toast('Selecciona al menos dos clips para agruparlos'); return; }
  H.push();
  const id = uid('g');
  g.forEach(x => x.c.grupo = id);
  renderLanes();
  toast(g.length + ' clips agrupados · se mueven y se borran juntos');
}
function desagruparClips() {
  const g = selectedClips().filter(x => x.c.grupo);
  if (!g.length) { toast('Ninguno de los clips seleccionados está agrupado'); return; }
  H.push();
  const ids = new Set(g.map(x => x.c.grupo));
  let n = 0;
  eachClip(c => { if (ids.has(c.grupo)) { delete c.grupo; n++; } });
  renderLanes();
  toast(n + ' clips desagrupados');
}

/* Divide un clip en dos en la posición dada */
/* Divide un clip en dos. NO apila historial: quien la llama decide cuándo
   hacerlo, porque una sola acción del usuario puede partir ocho clips y antes
   eso dejaba ocho entradas que había que deshacer una a una. */
/* DIVIDIR UN CLIP DE AUDIO EN BUCLE (Lord Labsubs, 4-oct-2026). Un clip de
   audio no sabe empezar a media vuelta: lee un tramo seguido del archivo y
   repite desde `loopA`. Corriendo el offset y dejando el bucle —lo que se hacía
   hasta entonces— la vuelta de la segunda mitad empezaba en otro sitio de la
   fuente. Así que salen TRES clips: la izquierda; lo que queda de la vuelta en
   la que cae el corte, sin bucle; y el resto, en bucle desde el principio de la
   vuelta siguiente, con la entrada ya sonada. En una frontera de vuelta el del
   medio no existe. Devuelve el que empieza en el corte, como `splitClip`. */
function partirBucleAudio(t, c, at) {
  /* `F`, el primer pase: con el INICIO puesto no es `A + L` (31-oct-2026). */
  const cut = at - c.start, A = bucA(c), L = c.loopLen, len = c.len, F = bucPrimero(c);
  // dónde acaba la vuelta en la que cae el corte, en pulsos del clip
  const pe = cut < F - 1e-9 ? F : F + (Math.floor((cut - F) / L + 1e-9) + 1) * L;
  const enFrontera = cut >= F - 1e-9 && Math.abs((cut - F) / L - Math.round((cut - F) / L)) < 1e-9;
  const copia = () => { const x = JSON.parse(JSON.stringify(c)); x.id = uid('c'); x.fin = 0; delete x.curvaE; return x; };
  const nuevos = [];
  // 2 · lo que queda de esta vuelta, sin bucle
  if (!enFrontera) {
    const b1 = copia();
    b1.loop = false; b1.loopA = 0; delete b1.ini;
    correrContenido(b1, bucMap(c, cut), c.start);
    b1.start = at; b1.len = Math.min(pe, len) - cut; b1.loopLen = b1.len;
    nuevos.push(b1);
  }
  // 3 · el resto, en bucle desde el principio de la vuelta siguiente
  const desde = enFrontera ? cut : pe;
  if (len - desde > 1e-6) {
    const b2 = copia();
    if (A > 1e-9) { b2.loop = false; correrContenido(b2, A, c.start); }
    b2.loop = true; b2.loopA = 0; b2.loopLen = L; delete b2.ini;
    b2.start = c.start + desde; b2.len = len - desde;
    nuevos.push(b2);
  }
  // el fundido de salida se lo queda el último; los de en medio, sin fundidos
  nuevos.forEach((x, i) => { if (i < nuevos.length - 1) { x.fout = 0; delete x.curvaS; } });
  c.fout = 0; delete c.curvaS; c.len = cut;
  nuevos.forEach(x => t.clips.push(x));
  return nuevos[0] || null;
}
function splitClip(t, c, at) {
  if (at <= c.start + 1e-6 || at >= c.start + c.len - 1e-6) return null;
  if (clipsDeAudio(t) && bucEn(c)) return partirBucleAudio(t, c, at);
  const b = JSON.parse(JSON.stringify(c));
  b.id = uid('c');
  const cut = at - c.start;
  if (clipsDeAudio(t)) {
    correrContenido(b, cut);
    b.fin = 0; c.fout = 0; delete b.curvaE; delete c.curvaS;
  } else {
    // al dividir, cada mitad deja de repetir y conserva las notas que le tocan
    if (c.tomas && !c.tomasL && c.loop) c.tomasL = b.tomasL = c.loopLen;   // CARRIL DE TOMAS
    const expand = [];
    bucPases(c).forEach(pz => {
      const anc = pz.b1 - pz.b0;
      (c.notes || []).forEach(n => {
        if (n.s < pz.c0 - 1e-9 || n.s >= pz.c0 + anc - 1e-9) return;
        expand.push({ ...n, s: pz.b0 + (n.s - pz.c0) });
      });
    });
    c.notes = expand.filter(n => n.s < cut).map(n => ({ ...n, l: Math.min(n.l, cut - n.s) }));
    b.notes = expand.filter(n => n.s >= cut).map(n => ({ ...n, s: n.s - cut }));
    acPartir(t, c, b, cut);                // y su automatización, desplegada como las notas
    c.loop = false; c.loopLen = cut; c.loopA = 0; delete c.ini;
    b.loop = false; b.loopA = 0; delete b.ini;
    if (b.tomas) b.tomaD = (c.tomaD || 0) + cut;                          // CARRIL DE TOMAS: su sitio en la toma
  }
  b.start = at; b.len = c.len - cut;
  if (t.type === 'midi') b.loopLen = b.len;
  c.len = cut;
  t.clips.push(b);
  return b;
}

/* (19-dic-2026, proyecto grande) Los cabezales del editor de audio y del
   piano roll lo piden en cada fotograma sonando: recorría todos los clips de
   todas las pistas (12.400 en el de 200 pistas y una hora, el 5 % de la
   página). Sin nada elegido, nada; y lo último que encontró, si sigue en su
   sitio (la pista en el proyecto y el clip en la pista, con ese id). */
function selClip() {
  if (!V.selClipId) return null;
  const u = selClip.ult;
  if (u && u.id === V.selClipId && u.r.c.id === u.id && P.tracks.includes(u.r.t)
    && (u.r.slot == null ? u.r.t.clips.includes(u.r.c) : (u.r.t.slots || [])[u.r.slot] === u.r.c)) return u.r;
  const r = (() => {
    for (const t of P.tracks) for (const c of t.clips) if (c.id === V.selClipId) return { t, c };
    /* Los del Lanzador también: el editor de audio y el piano roll los abren
       igual. `slot` dice que es de ahí, y con eso los cabezales saben de qué
       reloj leer. */
    for (const t of P.tracks) {
      const s = (t.slots || []).findIndex(c => c && c.id === V.selClipId);
      if (s >= 0) return { t, c: t.slots[s], slot: s };
    }
    return null;
  })();
  selClip.ult = r ? { id: V.selClipId, r } : null;
  return r;
}
/* longitud «natural» de un clip: el audio completo, o el clip MIDI original */
function naturalLen(c, t) {
  if (t.type === 'midi') return c.len;
  const b = BUFFERS.get(c.bufId); if (!b) return c.len;
  return pulsosFuente(c, b.duration - (c.offset || 0));
}
/* Recalcula los fundidos CRUZADOS de una pista a partir de los solapes reales.
   Sólo toca los suyos: los que pone él llevan marca (`finA`, `foutA`) y son
   los únicos que vuelve a cero antes de rehacerlos. Ponía a cero TODOS, así que
   un fundido puesto a mano —en el clip o en el editor de audio— desaparecía en
   cuanto se movía cualquier clip de la pista con Auto encendido, que es como
   viene. Un solape sigue mandando: si dos clips se solapan, el fundido cruzado
   pisa el que hubiera a mano en esos dos bordes. La CURVA se queda: la que ya
   compartían los dos lados del cruce (`CRUCES.comun`). */
function autoFades(t) {
  if (!clipsDeAudio(t)) return;
  const cs = [...t.clips].sort((a, b) => a.start - b.start);
  const ks = cs.map((c, i) => cs[i + 1] ? CRUCES.comun(c, cs[i + 1]) : 0);      // antes de borrar nada
  cs.forEach(c => {
    if (c.finA) { c.fin = 0; delete c.finA; delete c.curvaE; }
    if (c.foutA) { c.fout = 0; delete c.foutA; delete c.curvaS; }
  });
  for (let i = 0; i < cs.length - 1; i++) {
    const a = cs[i], b = cs[i + 1];
    const ov = (a.start + a.len) - b.start;
    if (ov > 0.001) { a.fout = Math.min(ov, a.len); a.foutA = 1; b.fin = Math.min(ov, b.len); b.finA = 1; CRUCES.escribe(a, 'fout', ks[i]); CRUCES.escribe(b, 'fin', ks[i]); }
  }
}
const noteName = p => NOTE_NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1);
function inScale(p) {
  const s = SCALES[P.key.scale] || SCALES['Cromática'];
  return s.includes((((p - P.key.root) % 12) + 12) % 12);
}

