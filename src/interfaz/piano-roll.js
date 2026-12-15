/* ============================ PIANO ROLL ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { prZoomNuevo, centrarPR, prPadsAlDia, prY, prAltura, prSaltar, rejillaPRInvalidar, colPR, colPRDe, publicarColPR, prSelPor, prFantasmasItems, prCajaCarril, prColorNota, prPlegadoAlClip, renderPR, bucCompas, bucTexto, bucLeer, bucCamposPintar, bucCamposEnganchar, drawKeys, ccPuntos, pasoLapiz, prFormaBoton, prFormaMenu, prFormaVel, renderCC });
Object.defineProperties(globalThis, { PR_CENTRADO: { get: () => PR_CENTRADO, set: v => { PR_CENTRADO = v; }, enumerable: true, configurable: true }, PR_PADS: { get: () => PR_PADS, set: v => { PR_PADS = v; }, enumerable: true, configurable: true }, PR_PAD_NOM: { get: () => PR_PAD_NOM, set: v => { PR_PAD_NOM = v; }, enumerable: true, configurable: true }, PR_USADAS: { get: () => PR_USADAS, set: v => { PR_USADAS = v; }, enumerable: true, configurable: true }, prEscalaLock: { get: () => prEscalaLock, enumerable: true, configurable: true }, PR_FILAS: { get: () => PR_FILAS, set: v => { PR_FILAS = v; }, enumerable: true, configurable: true }, prFilas: { get: () => prFilas, enumerable: true, configurable: true }, prAlto: { get: () => prAlto, enumerable: true, configurable: true }, PR_MENU_MAS: { get: () => PR_MENU_MAS, enumerable: true, configurable: true }, PR_MULTI: { get: () => PR_MULTI, set: v => { PR_MULTI = v; }, enumerable: true, configurable: true }, prOx: { get: () => prOx, enumerable: true, configurable: true }, prEntradaDe: { get: () => prEntradaDe, enumerable: true, configurable: true }, prNotasEditor: { get: () => prNotasEditor, enumerable: true, configurable: true }, prClipsEditor: { get: () => prClipsEditor, enumerable: true, configurable: true }, CC_DEF: { get: () => CC_DEF, enumerable: true, configurable: true }, carrilPR: { get: () => carrilPR, enumerable: true, configurable: true }, prFormaElegida: { get: () => prFormaElegida, enumerable: true, configurable: true } });
/* Instante y posicion del ultimo clic en el lienzo, para reconocer el doble.
   Viven fuera de renderPR() porque el manejador se vuelve a asignar en cada
   repintado y un contador dentro se reiniciaria entre los dos clics. */
let PR_DBL_T = 0, PR_DBL_X = 0, PR_DBL_Y = 0;
/* El piano roll se abría siempre con scrollTop = 0, o sea mirando a C9: el
   contenido mide 128 × noteH y el panel unos 200 px, así que se veía la octava
   8–9, vacía en la práctica totalidad de los casos, y había que desplazarse a
   mano hasta las notas cada vez que se abría un clip. Se centra una sola vez por
   clip —no en cada repintado, que pelearía con el scroll del usuario— en el
   punto medio del registro que usa el clip, o en la tónica del proyecto en la
   octava central si el clip está vacío.
   Devuelve false si el panel aún no tiene altura (pestaña oculta), para que el
   siguiente repintado vuelva a intentarlo. */
let PR_CENTRADO = null;
/* EL ZOOM DE UN CLIP MIDI NUEVO (12-dic-2026, a petición de Lord Labsubs).
   Un clip recién creado —en el arreglo o en el Lanzador— abre el editor con el
   zoom horizontal que enseña exactamente DOS COMPASES a lo ancho, como si se
   hubiera ajustado a un clip de dos compases, mida lo que mida el clip. Los
   que ya existían conservan el zoom que hubiera. Se apunta al crear
   (`prZoomNuevo(c, pulsosCompas)`) y lo gasta `renderPR` la primera vez que
   pinta ESE clip con el panel a la vista: el panel puede estar plegado al
   crearlo y no tener ancho todavía. */
let PR_ZOOM_NUEVO = null;
function prZoomNuevo(c, compas) { PR_ZOOM_NUEVO = c ? { id: c.id, pulsos: 2 * (compas || P.sigN || 4) } : null; }
function prZoomNuevoAplicar(c) {
  const z = PR_ZOOM_NUEVO; if (!z) return;
  if (z.id !== c.id) { PR_ZOOM_NUEVO = null; return; }   // se abrió otro antes: ya no toca
  const cont = $('#prScroll'); if (!cont || !cont.clientWidth) return;
  V.prPpb = clamp((cont.clientWidth - 16) / z.pulsos, 2, 400);   // la cuenta de prAjustarClip
  PR_ZOOM_NUEVO = null;
}
function centrarPR(c) {
  const cont = $('#prScroll');
  if (!cont || !cont.clientHeight) return false;
  const notas = c.notes || [];
  let p;
  if (notas.length) {
    let lo = 127, hi = 0;
    for (const n of notas) { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; }
    p = (lo + hi) / 2;
  } else {
    p = 60 + (((P.key.root % 12) + 12) % 12);   // tónica, octava central
  }
  const y = prY(p);
  const alto = prAlto();
  cont.scrollTop = clamp(y - cont.clientHeight / 2 + V.noteH / 2, 0, Math.max(0, alto - cont.clientHeight));
  return true;
}

/* Rejilla del piano roll.
   Se dibujaba el clip ENTERO en un solo lienzo: con el zoom al máximo un clip
   de 64 pulsos pide 102 400 px de ancho, muy por encima del tope de Chrome
   (32 767) y del de área de Safari. El lienzo se quedaba en blanco sin ningún
   error y desaparecía la rejilla completa. Ahora se dibuja sólo el tramo
   visible más un margen a cada lado, y el lienzo se coloca donde toca: nunca
   pide más de tres pantallas de ancho, y de paso deja de pintar cien mil
   píxeles de rejilla que nadie está mirando. */
/* ============================================================================
   Plegado de escala en el piano roll
   Con el plegado puesto, las filas que no pertenecen a la tonalidad no se
   dibujan: un acorde pasa a leerse como una FIGURA —terceras contiguas— en vez
   de obligar a contar semitonos. No es una estructura nueva: es un cambio de
   coordenada. Todo el piano roll deja de convertir altura↔Y con
   `(127 - p) * noteH` y pasa por estas dos funciones; sin plegado la tabla es
   la identidad, así que el mismo código sirve para los dos casos y no hay dos
   caminos que mantener.
   ========================================================================== */
/* ----------------------------------------------------------------------------
   EL MODO BATERÍA del editor MIDI (20-nov-2026)
   Con una caja de ritmos en la pista —cualquier instrumento que `padsDeInst`
   sepa leer: Drammar, FMDrums, PeakDrums, SPSDrums, LXRDrums, BasicBeat…—
   cada fila de pad lleva su NOMBRE en el teclado lateral y en la nota, y las
   filas con sonido se distinguen de las vacías en la rejilla. «Plegar» deja
   sólo los pads y las alturas que ya tiene el clip, como la vista Clip del
   Push, pero sin quitar los pads vacíos: así se puede escribir en ellos. Y
   «Solo escala» no actúa: una batería no tiene escala, y ajustar al grado
   movería el golpe a otro pad.
   Se calcula una vez por repintado (`prPadsAlDia`, desde `renderPR`), porque
   `prTabla` se consulta en cada `prY` y no puede ir buscando el instrumento.
   ---------------------------------------------------------------------------- */
let PR_PADS = null, PR_PAD_NOM = new Map(), PR_PADS_NOTAS = [], PR_PADS_FIRMA = '';
function prPads() {
  const sc = typeof selClip === 'function' ? selClip() : null;
  const t = sc && sc.t;
  if (!t || t.type !== 'midi' || !t.inst) return null;
  const l = padsDeInst(t.inst);
  return l && l.length ? l : null;
}
function prPadsAlDia() {
  PR_PADS = prPads(); PR_PAD_NOM = new Map(); PR_PADS_NOTAS = []; PR_PADS_FIRMA = '';
  if (!PR_PADS) return;
  PR_PADS.forEach(x => PR_PAD_NOM.set(x.nota, x.fab ? T(x.nom) : x.nom));
  const sc = selClip(), ps = new Set(PR_PADS.map(x => x.nota));
  ((sc && sc.c && sc.c.notes) || []).forEach(n => ps.add(n.p));
  PR_PADS_NOTAS = [...ps].filter(p => p >= 0 && p <= 127).sort((a, b) => b - a);
  PR_PADS_FIRMA = 'd' + PR_PADS_NOTAS.join(',');
}
/* PLEGAR A NOTAS (12-dic-2026): las alturas que tienen alguna nota en el clip,
   o en los clips que se editan a la vez. Se calcula en cada repintado, como los
   pads; sin notas no pliega nada (no hay filas que dejar). */
let PR_USADAS = new Set(), PR_USADAS_FIRMA = '';
function prUsadasAlDia() {
  PR_USADAS = new Set(); PR_USADAS_FIRMA = '';
  if (!V.prPlegNotas) return;
  const sc = typeof selClip === 'function' ? selClip() : null;
  if (!sc || !sc.t || sc.t.type !== 'midi') return;
  const cl = PR_MULTI ? PR_MULTI.clips.map(x => x.c) : [sc.c];
  cl.forEach(c => ((c && c.notes) || []).forEach(n => { if (n.p >= 0 && n.p <= 127) PR_USADAS.add(n.p | 0); }));
  PR_USADAS_FIRMA = 'n' + [...PR_USADAS].sort((a, b) => a - b).join(',');
}
/* ¿Hay plegado en marcha? La escala, los pads o las notas: una fila deja de
   ser un semitono. */
const prPlegando = () => V.prPlegado || PR_USADAS.size > 0;
/* «Solo escala» cuenta sólo fuera del modo batería y sin plegar a notas: plegado
   a notas, cada fila es una altura que ya está en el clip y no hay que corregirla. */
const prEscalaLock = () => { const e = $('#prScaleLock'); return !!(e && e.checked) && !PR_PADS && !PR_USADAS.size; };
[[EN, { 'Plegar a notas': 'Fold to notes',
  'Ocultar las filas sin notas: quedan sólo las alturas que usa el clip': 'Hide the rows without notes: only the pitches the clip uses remain',
  'Plegado a notas · sólo las filas que usa el clip': 'Folded to notes · only the rows the clip uses',
  'Notas desplegadas · las 128 filas': 'Notes unfolded · all 128 rows',
  'El clip no tiene notas: las filas se pliegan en cuanto escribas alguna': 'The clip has no notes: the rows fold as soon as you write one',
  'Plegar a los pads': 'Fold to pads',
  'Ocultar las filas sin pad: quedan los pads de la caja de ritmos y las alturas que ya tiene el clip': 'Hide the rows without a pad: the drum machine\'s pads and the pitches the clip already has remain',
  'Con una caja de ritmos no hay escala que seguir: las notas se quedan en su pad': 'A drum machine has no scale to follow: notes stay on their pad',
  'Plegado a los pads · sólo las filas con sonido o con notas': 'Folded to pads · only the rows with a sound or with notes' }],
 [CATALA, { 'Plegar a notas': 'Plegar a notes',
  'Ocultar las filas sin notas: quedan sólo las alturas que usa el clip': 'Amagar les files sense notes: queden només les altures que fa servir el clip',
  'Plegado a notas · sólo las filas que usa el clip': 'Plegat a notes · només les files que fa servir el clip',
  'Notas desplegadas · las 128 filas': 'Notes desplegades · les 128 files',
  'El clip no tiene notas: las filas se pliegan en cuanto escribas alguna': 'El clip no té notes: les files es pleguen tan bon punt n\'escriguis alguna',
  'Plegar a los pads': 'Plegar als pads',
  'Ocultar las filas sin pad: quedan los pads de la caja de ritmos y las alturas que ya tiene el clip': 'Amagar les files sense pad: queden els pads de la caixa de ritmes i les altures que ja té el clip',
  'Con una caja de ritmos no hay escala que seguir: las notas se quedan en su pad': 'Amb una caixa de ritmes no hi ha escala a seguir: les notes es queden al seu pad',
  'Plegado a los pads · sólo las filas con sonido o con notas': 'Plegat als pads · només les files amb so o amb notes' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

let PR_FILAS = null, PR_FILA_DE = null, PR_FIRMA = '';
function prTabla() {
  const firma = (V.prPlegado ? 'p' : '-') + P.key.root + '|' + P.key.scale + '|' + PR_PADS_FIRMA + '|' + PR_USADAS_FIRMA;
  if (PR_FILAS && PR_FIRMA === firma) return;
  PR_FIRMA = firma;
  PR_FILAS = []; PR_FILA_DE = new Int16Array(128).fill(-1);
  const plegarPads = V.prPlegado && PR_PADS, plegarNotas = PR_USADAS.size > 0;
  for (let p = 127; p >= 0; p--) {
    if (plegarNotas ? !PR_USADAS.has(p) : plegarPads ? !PR_PADS_NOTAS.includes(p) : (V.prPlegado && !inScale(p))) continue;
    PR_FILA_DE[p] = PR_FILAS.length;
    PR_FILAS.push(p);
  }
  /* Una escala vacía o una tonalidad rara dejaría el lienzo sin filas: en ese
     caso se cae a las 128 de siempre en vez de dibujar nada. */
  if (PR_FILAS.length < (plegarNotas ? 1 : 2)) {
    PR_FILAS = []; PR_FILA_DE.fill(-1);
    for (let p = 127; p >= 0; p--) { PR_FILA_DE[p] = PR_FILAS.length; PR_FILAS.push(p); }
  }
}
const prFilas = () => { prTabla(); return PR_FILAS.length; };
const prAlto = () => prFilas() * V.noteH;
/* Y de una altura. Una nota fuera de la escala con el plegado puesto no tiene
   fila propia: se dibuja en la de la altura de escala más cercana por debajo,
   para que siga viéndose y se pueda arrastrar fuera. */
function prY(p) {
  prTabla();
  let q = clamp(p | 0, 0, 127);
  if (PR_FILA_DE[q] < 0) { let d = 1; while (d < 12 && PR_FILA_DE[clamp(q - d, 0, 127)] < 0) d++; q = clamp(q - d, 0, 127); }
  const f = PR_FILA_DE[q];
  return (f < 0 ? 0 : f) * V.noteH;
}
function prAltura(y) {
  prTabla();
  const f = clamp(Math.floor(y / V.noteH), 0, PR_FILAS.length - 1);
  return PR_FILAS[f];
}
/* Mover N filas desde una altura: con el plegado, «un paso» es el grado
   siguiente de la escala, no el semitono siguiente. */
function prSaltar(p, filas) {
  prTabla();
  let q = clamp(p | 0, 0, 127);
  if (PR_FILA_DE[q] < 0) { let d = 1; while (d < 12 && PR_FILA_DE[clamp(q - d, 0, 127)] < 0) d++; q = clamp(q - d, 0, 127); }
  const f = clamp(PR_FILA_DE[q] - filas, 0, PR_FILAS.length - 1);
  return PR_FILAS[f];
}

function dibujarRejillaPR(c, W, ALTO) {
  const cv = $('#prCv'), cont = $('#prScroll');
  if (!cv || !c) return;
  const vis = (cont && cont.clientWidth) || 800;
  const margen = vis;
  const sx = (cont && cont.scrollLeft) || 0;
  const x0 = Math.max(0, Math.floor(sx - margen));
  const x1 = Math.min(W, Math.ceil(sx + vis + margen));
  const wCv = Math.max(1, x1 - x0);
  cv.style.left = x0 + 'px';
  cv.style.width = wCv + 'px'; cv.style.height = ALTO + 'px';
  const { g } = ajustarCanvas(cv, wCv, ALTO);
  g.clearRect(0, 0, wCv, ALTO);
  g.translate(-x0, 0);            // así se sigue dibujando en coordenadas del clip
  prTabla();
  for (let f = 0; f < PR_FILAS.length; f++) {
    const p = PR_FILAS[f], y = f * V.noteH;
    const black = [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);
    if (PR_PADS) {                       // modo batería: con pad o sin él
      g.fillStyle = PR_PAD_NOM.has(p) ? TEMA.n3 : TEMA.n1;
      g.fillRect(x0, y, wCv, V.noteH);
    } else {
    g.fillStyle = inScale(p) ? (black ? TEMA.n2 : TEMA.n3) : (black ? TEMA.n1 : TEMA.n1);
    g.fillRect(x0, y, wCv, V.noteH);
    if (((p - P.key.root) % 12 + 12) % 12 === 0) { g.fillStyle = TEMA.tinteCyan; g.fillRect(x0, y, wCv, V.noteH); }
    }
    g.strokeStyle = TEMA.n0; g.beginPath(); g.moveTo(x0, y + .5); g.lineTo(x1, y + .5); g.stroke();
  }
  /* La rejilla se recorría con `b += gr`, que acumula el error de coma flotante:
     con tresillos (0,3333) las líneas de compás y de pulso dejaban de caer en
     valor entero y desaparecían todas. Ahora se indexa, y las líneas de pulso y
     de compás se dibujan en su propia pasada para que estén siempre. */
  const gr = prRejilla() || 0.25;
  const EPS = 1e-4;
  const linea = (b, color) => {
    const x = b * V.prPpb;
    if (x < x0 - 2 || x > x1 + 2) return;      // fuera del tramo dibujado
    g.strokeStyle = color;
    g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, ALTO); g.stroke();
  };
  /* Las tres capas, tres peldaños más arriba de la rampa de lo que iban: con
     n2, n4 y n5 la subdivisión se confundía con el fondo de las filas (n1 a
     n3) y el pulso casi también; con dos peldaños, apenas se notaba. La rampa va a «más contraste con el fondo»,
     así que en los temas claros salen más oscuras y en los oscuros, más claras. */
  if (gr * V.prPpb >= 3) for (let i = 0, n = Math.floor(c.len / gr + EPS); i <= n; i++) linea(i * gr, TEMA.n5);
  if (V.prPpb >= 3) for (let b = 0; b <= c.len + EPS; b += 1) linea(b, TEMA.n7);
  for (let b = 0; b <= c.len + EPS; b += P.sigN) linea(b, TEMA.n8);
  /* VARIOS CLIPS: cada uno, una raya de su color donde empieza y donde acaba su
     contenido, y su nombre arriba; el activo, con un velo de su color. */
  if (PR_MULTI && c === PR_MULTI.vc) {
    const sc0 = selClip();
    PR_MULTI.clips.forEach(x => {
      const a = x.off * V.prPpb, z = (x.off + bucCont(x.c)) * V.prPpb, col = colClip(x.t, x.c);
      if (z < x0 - 2 || a > x1 + 2) return;
      if (sc0 && x.c === sc0.c) { g.globalAlpha = 0.07; g.fillStyle = col; g.fillRect(a, 0, z - a, ALTO); g.globalAlpha = 1; }
      g.fillStyle = col; g.fillRect(a, 0, 2, ALTO); g.fillRect(z - 2, 0, 2, ALTO);
      g.font = '600 9px ' + TEMA.mono; g.textBaseline = 'top';
      const cv0 = document.getElementById('prScroll'), y = (cv0 ? cv0.scrollTop : 0) + 3;
      g.fillText((x.c.name || x.t.name) + (sc0 && x.c === sc0.c ? ' · ' + T('activo') : ''), a + 5, y);
    });
    g.textBaseline = 'alphabetic';
    return;
  }
  /* EL INICIO DE REPRODUCCIÓN: lo de delante de él y del bucle no suena nunca
     y se atenúa como en el editor de audio; una raya de puntos marca dónde
     empieza a sonar el clip. */
  if (bucEn(c)) {
    const I = bucIni(c), xN = Math.min(I, bucA(c)) * V.prPpb, xI = I * V.prPpb;
    if (xN > x0) {
      const xa = x0, xb = Math.min(xN, x1);
      g.fillStyle = TEMA.sombra2; g.fillRect(xa, 0, xb - xa, ALTO);
      g.fillStyle = TEMA.sombra1; g.fillRect(xa, 0, xb - xa, ALTO);
    }
    if (I > 1e-9 && xI >= x0 - 2 && xI <= x1 + 2) {
      g.strokeStyle = TEMA.ink; g.setLineDash([2, 2]);
      g.beginPath(); g.moveTo(xI + .5, 0); g.lineTo(xI + .5, ALTO); g.stroke();
      g.setLineDash([]);
    }
  }
}

/* Repintado de la rejilla al desplazarse, una vez por fotograma */
let PR_REJ_PEND = false;
function rejillaPRInvalidar() {
  if (PR_REJ_PEND) return;
  PR_REJ_PEND = true;
  requestAnimationFrame(() => {
    PR_REJ_PEND = false;
    const sc = selClip();
    if (!sc || sc.t.type !== 'midi') return;
    dibujarRejillaPR(PR_MULTI ? PR_MULTI.vc : sc.c, PR_MULTI ? PR_MULTI.W : Math.max(400, sc.c.len * V.prPpb), prAlto());
  });
}

/* ---- EL COLOR DE LA PISTA, DENTRO DEL PIANO ROLL ------------------------
   Las notas y el carril de velocidad eran cian fijo, y el cian en esta casa
   significa «MIDI y selección»: decía la CLASE de dato, que a esas alturas ya
   se sabe —estás dentro del piano roll—, y no decía DE QUIÉN es. Ahora llevan
   el color de la pista, que es el mismo que ves en la cabecera, en el clip del
   arreglo y en la tira del mezclador: la misma parte, del mismo color, en las
   cuatro vistas.

   Pasa por `colPista()`, así que Atari lo traduce a su gris y Amiga a su pen,
   igual que hacen el clip y la cabecera. El proyecto no se toca.

   Los dos derivados no se escriben a mano —hay diez colores de pista por cinco
   temas— sino que se calculan:

   - `hi` es el filo de arriba del degradado: el color hacia el blanco. Es un
     bisel, y un bisel es más claro por arriba sobre cualquier papel.

   - `lo` es EL FILETE, Y ES EL QUE SOSTIENE LA NOTA. Con el cian fijo de antes
     bastaba con moverlo hacia el fondo del tema —así estaban escritos los
     tokens a mano: `--cyan-lo` es #215966 en Oscuro y #D0DDDB en Crema—, pero
     eso valía porque el relleno era SIEMPRE un acento lejos del papel. Un color
     de pista no lo es: medido, la nota de la pista 5 sobre la rejilla de Amiga
     da 1,03 de contraste, y en Atari 1,40. Ahí el relleno no dibuja nada y lo
     único que queda es el filete — y un filete hacia el fondo, en ese caso, va
     justo en la dirección equivocada.
     Así que el filete va hacia EL LADO MÁS LEJANO del relleno: la tinta o el
     papel, el que esté más lejos de él. En Oscuro eso da el papel —el filete
     oscurece, como siempre— y en los tres temas claros da la tinta. Una sola
     cuenta, los cuatro casos, y ninguna nota sin borde.

   El seleccionado NO se toca: sigue en `--maxc`, el contraste máximo del tema.
   Si la selección también llevara el color de la pista no habría forma de ver
   qué está seleccionado en una pista de color claro. */
function lumRel(c) {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const r = hexRgb(c);
  return 0.2126 * f(r[0]) + 0.7152 * f(r[1]) + 0.0722 * f(r[2]);
}
function contrasteHex(a, b) {
  const x = lumRel(a), y = lumRel(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function colPR() {
  const sc = typeof selClip === 'function' ? selClip() : null;
  return colPRDe(sc && sc.t, sc && sc.c);
}
/* Los colores de las notas de un clip (lo que antes era `colPR` entero): con
   varios clips abiertos cada uno lleva los suyos. */
function colPRDe(t, c) {
  /* El color del CLIP —el suyo, si lo tiene, o el de su pista—, que es el que
     se ve en el arreglo y en el Lanzador (`colClip`). */
  const cru = t && ((c && c.color) || t.color);
  const base = cru ? colClip(t, c) : (TEMA.cyan || '#47B4C9');
  const r = hexRgb(base);
  const tinta = TEMA.ink || '#000000', papel = TEMA.n0 || '#FFFFFF';
  const lejos = contrasteHex(base, tinta) >= contrasteHex(base, papel) ? tinta : papel;
  return {
    base,
    hi: mezclarHex(base, '#FFFFFF', 0.26),
    lo: mezclarHex(base, lejos, 0.55),
    glow: 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',.45)',
    tinte: 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',.10)'
  };
}
function publicarColPR() {
  const pr = $('#pr'); if (!pr) return;
  const k = colPR();
  pr.style.setProperty('--nc', k.base);
  pr.style.setProperty('--nc-hi', k.hi);
  pr.style.setProperty('--nc-lo', k.lo);
  pr.style.setProperty('--nc-glow', k.glow);
}

/* ----------------------------------------------------------------------------
   SELECCIONAR POR CRITERIO en el editor MIDI (20-nov-2026)
   El botón derecho sobre la rejilla abre un menú de notas (`prMenuNotas`). Si
   se pulsa sobre una nota que no está elegida, se elige ella sola antes, como
   en el arreglo. Los criterios son una función PURA (`prSelPor`) que devuelve
   las notas a elegir; el menú sólo la llama y repinta:
   - «Las de su misma altura»: todas las del clip en las alturas elegidas.
   - «Una de cada N»: en cada altura por separado y por orden de tiempo, la
     primera y luego una de cada N —en una batería, uno de cada dos golpes de
     charles—; sobre lo elegido, o sobre todo el clip si no hay nada.
   - «Velocidad por debajo de» y «Velocidad desde»: igual, por la fuerza.
   - «Invertir la selección».
   ---------------------------------------------------------------------------- */
function prSelPor(c, como, x, sel) {
  const todas = (c.notes || []).slice();
  const elegidas = todas.filter(n => sel.has(n));
  const base = elegidas.length ? elegidas : todas;
  if (como === 'todas') return todas;
  if (como === 'invertir') return todas.filter(n => !sel.has(n));
  if (como === 'altura') { const ps = new Set(elegidas.map(n => n.p)); return todas.filter(n => ps.has(n.p)); }
  if (como === 'cada') {
    const porAltura = new Map();
    base.slice().sort((a, b) => (prOx(a) + a.s) - (prOx(b) + b.s)).forEach(n => { if (!porAltura.has(n.p)) porAltura.set(n.p, []); porAltura.get(n.p).push(n); });
    const o = []; porAltura.forEach(l => l.forEach((n, k) => { if (k % x === 0) o.push(n); }));
    return o;
  }
  if (como === 'velBajo') return base.filter(n => n.v < x);
  if (como === 'velDesde') return base.filter(n => n.v >= x);
  return elegidas;
}
/* Lo que otras partes del editor añaden al final del menú: cada una, una
   función (c, t) que devuelve sus elementos. */
const PR_MENU_MAS = [];
function prMenuNotas(e, c, t) {
  e.preventDefault();
  const nd = e.target.closest && e.target.closest('.note:not(.fantasma)');
  if (nd) {
    const n = (c.notes || []).find(q => q._el === nd);
    if (n && !NSEL.has(n)) { NSEL.clear(); NSEL.add(n); renderPR(); }
  }
  const hay = [...NSEL].some(n => (c.notes || []).includes(n));
  const elegir = (como, x) => () => {
    const o = prSelPor(c, como, x, NSEL);
    NSEL.clear(); o.forEach(n => NSEL.add(n));
    renderPR(); renderVel(c);
    toast(o.length + ' ' + T('nota(s) seleccionadas'));
  };
  const vels = [16, 32, 48, 64, 80, 96, 112];
  const items = [
    T(hay ? 'Sobre las notas elegidas' : 'Sobre todo el clip'),
    ['Seleccionar todo', elegir('todas'), '⌘A'],
    ['Las de su misma altura', hay ? elegir('altura') : null],
    ['Una de cada 2', elegir('cada', 2)],
    ['Una de cada 3', elegir('cada', 3)],
    ['Una de cada 4', elegir('cada', 4)],
    ['Velocidad por debajo de', null, null, () => vels.map(v => ['< ' + v, elegir('velBajo', v)])],
    ['Velocidad desde', null, null, () => vels.map(v => ['≥ ' + v, elegir('velDesde', v)])],
    ['Invertir la selección', elegir('invertir')]
  ];
  PR_MENU_MAS.forEach(f => items.push(...f(c, t)));
  menu(e, items);
}
[[EN, { 'Sobre las notas elegidas': 'On the selected notes', 'Sobre todo el clip': 'On the whole clip',
  'Las de su misma altura': 'Those on the same pitch', 'Una de cada 2': 'One in every 2', 'Una de cada 3': 'One in every 3',
  'Una de cada 4': 'One in every 4', 'Velocidad por debajo de': 'Velocity below', 'Velocidad desde': 'Velocity from',
  'Invertir la selección': 'Invert selection' }],
 [CATALA, { 'Sobre las notas elegidas': 'Sobre les notes triades', 'Sobre todo el clip': 'Sobre tot el clip',
  'Las de su misma altura': 'Les de la mateixa altura', 'Una de cada 2': "Una de cada 2", 'Una de cada 3': 'Una de cada 3',
  'Una de cada 4': 'Una de cada 4', 'Velocidad por debajo de': 'Velocitat per sota de', 'Velocidad desde': 'Velocitat des de',
  'Invertir la selección': 'Invertir la selecció' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

/* Un clip de otra pista del Lanzador, colocado para dibujarlo como fantasma
   del que se edita: empieza con él y, en bucle, da vueltas mientras dure. */
function prFantasmasItems() {
  const sc = selClip();
  const ocultas = V.fantasOcultas || (V.fantasOcultas = new Set());
  const otras = P.tracks.filter(t2 => t2.type === 'midi' && (!sc || t2 !== sc.t));
  const enciende = () => { V.fantasmas = true; $('#prGhost').checked = true; renderPR(); };
  const items = otras.length ? otras.map(t2 => [((V.fantasmas && !ocultas.has(t2.id)) ? '✓ ' : '  ') + t2.name,
    () => { if (!V.fantasmas) { ocultas.clear(); otras.forEach(x => { if (x !== t2) ocultas.add(x.id); }); } else if (ocultas.has(t2.id)) ocultas.delete(t2.id); else ocultas.add(t2.id); enciende(); }, null, null, 1])
    : [T('No hay otras pistas MIDI')];
  if (otras.length) items.push('-', ['Todas', () => { ocultas.clear(); enciende(); }],
    ['Ninguna', () => { V.fantasmas = false; $('#prGhost').checked = false; renderPR(); }]);
  return items;
}
PR_MENU_MAS.push(() => ['-', ['Fantasmas de', null, null, () => prFantasmasItems()]]);
function lzFantasma(c2, c) {
  return Object.assign({}, c2, { start: c.start, len: bucEn(c2) ? Math.max(c.len, c2.len) : c2.len });
}
/* ----------------------------------------------------------------------------
   VARIOS CLIPS A LA VEZ en el editor MIDI (20-nov-2026)
   Con dos o más clips MIDI del ARREGLO elegidos —⇧ o ⌘ + clic, o el recuadro—
   el editor los enseña todos en su sitio, cada uno en su color, y se editan
   juntos: elegir, mover, alargar, borrar, la velocidad, el teclado y los
   botones de la barra actúan sobre las notas de cualquiera. El clip ACTIVO
   (`V.selClipId`, el último que se tocó) es el que recibe las notas nuevas y
   el pegado, y el dueño del bucle, del inicio, de Duplicar y de los carriles
   de CC y MPE; pulsar una nota de otro clip lo vuelve activo.
   El eje empieza en el clip que empieza antes (`O`) y cada clip enseña su
   contenido una vez desde su principio (`off`, en pulsos desde `O`). Las notas
   guardan su posición dentro de su clip: lo único que cambia es dónde se
   DIBUJAN y cómo se lee el puntero (`prOx`).
   `PR_MULTI` se rehace en cada `renderPR` (`prMultiAlDia`): null con un solo
   clip, y entonces todo es lo de siempre.
   ---------------------------------------------------------------------------- */
let PR_MULTI = null;
function prMultiAlDia(sc) {
  PR_MULTI = null;
  if (!sc || sc.slot != null || !sc.t || sc.t.type !== 'midi' || !V.sel || V.sel.size < 2 || !V.sel.has(sc.c.id)) return;
  const l = [];
  P.tracks.forEach(t => { if (t.type === 'midi') (t.clips || []).forEach(c => { if (V.sel.has(c.id)) l.push({ t, c }); }); });
  if (l.length < 2) return;
  const O = Math.min(...l.map(x => x.c.start));
  l.forEach(x => { x.off = x.c.start - O; });
  const act = l.find(x => x.c === sc.c);
  const fin = Math.max(...l.map(x => x.off + bucCont(x.c)));
  const de = new Map();
  l.forEach(x => (x.c.notes || []).forEach(n => de.set(n, x)));
  PR_MULTI = { O, clips: l, act, offAct: act.off, fin, de, ids: new Set(l.map(x => x.c.id)), vc: { id: '·multi', len: fin, notes: [] }, W: 0 };
}
/* Dónde empieza el clip de una nota, en pulsos desde `O` (0 con un clip). Una
   nota recién creada aún no está en el mapa: es del activo. */
const prOx = n => { const m = PR_MULTI; if (!m) return 0; const x = m.de.get(n); return x ? x.off : m.offAct; };
const prEntradaDe = n => (PR_MULTI && PR_MULTI.de.get(n)) || null;
/* Las notas que enseña el editor: las de todos los clips o las del activo. */
const prNotasEditor = c => PR_MULTI ? PR_MULTI.clips.flatMap(x => x.c.notes || []) : ((c && c.notes) || []);
/* Los clips con los que trabajan los botones: todos, o el activo. */
const prClipsEditor = c => PR_MULTI ? PR_MULTI.clips.map(x => x.c) : [c];
/* Reparte unas notas por su clip y llama a `fn(clip, notas)` con cada grupo. */
function prPorClip(notas, fn, def) {
  const g = new Map();
  notas.forEach(n => { const x = prEntradaDe(n), cl = x ? x.c : def; if (!g.has(cl)) g.set(cl, []); g.get(cl).push(n); });
  g.forEach((ns, cl) => fn(cl, ns));
}
/* El ancho de la caja de un carril: con varios clips, hasta el final del eje.
   `todas` dice si el carril enseña las notas de todos (velocidad, probabilidad,
   golpes) o es sólo del activo (CC, MPE, bucle, inicio), que va desplazado a
   donde empieza el activo con `margin-left`. */
function prCajaCarril(box, px, todas) {
  const m = PR_MULTI;
  if (!m) { box.style.marginLeft = ''; box.style.width = px + 'px'; return; }
  const o = todas ? 0 : m.offAct * V.prPpb;
  box.style.marginLeft = o ? o + 'px' : '';
  box.style.width = Math.max(px, m.W - o) + 'px';
}
/* El color de una nota de otro clip: el de SU clip, como el del activo. */
function prColorNota(d, t, c) {
  const k = colPRDe(t, c);
  d.style.setProperty('--nc', k.base); d.style.setProperty('--nc-hi', k.hi); d.style.setProperty('--nc-lo', k.lo);
}
[[EN, { 'clips': 'clips', 'activo': 'active', 'Clip activo': 'Active clip' }],
 [CATALA, { 'clips': 'clips', 'activo': 'actiu', 'Clip activo': 'Clip actiu' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

/* La barra en el modo batería: «Plegar escala» pasa a «Plegar a los pads» y
   «Solo escala» se apaga, con su porqué en la nota. */
function prBarraBateria() {
  const fl = $('#prFold'), sl = $('#prScaleLock');
  if (fl && fl.nextElementSibling) {
    const txt = T(PR_PADS ? 'Plegar a los pads' : 'Plegar escala');
    if (fl.nextElementSibling.textContent !== txt) fl.nextElementSibling.textContent = txt;
    fl.parentElement.title = T(PR_PADS ? 'Ocultar las filas sin pad: quedan los pads de la caja de ritmos y las alturas que ya tiene el clip'
      : 'Ocultar las filas que no están en la escala: el acorde se lee como una figura y no hay que contar semitonos');
  }
  if (sl) {
    sl.parentElement.style.opacity = PR_PADS ? '.45' : '';
    sl.parentElement.title = PR_PADS ? T('Con una caja de ritmos no hay escala que seguir: las notas se quedan en su pad') : '';
  }
}
/* EL PLEGADO ES DEL CLIP (12-dic-2026): `c.fold` es 'escala' (Plegar escala,
   o a los pads con una caja de ritmos), 'notas' (Plegar a notas) o nada. Cada
   repintado lo pasa a `V.prPlegado`/`V.prPlegNotas` y a las dos casillas, así
   que al cambiar de clip el editor se pliega como lo dejaste en ese clip. Con
   varios clips, manda el activo. */
function prPlegadoDelClip(sc) {
  const f = sc && sc.t && sc.t.type === 'midi' && sc.c ? sc.c.fold : null;
  const pe = f === 'escala', pn = f === 'notas';
  if (!!V.prPlegado !== pe || !!V.prPlegNotas !== pn) PR_FILAS = null;
  V.prPlegado = pe; V.prPlegNotas = pn;
  const a = $('#prFold'), b = $('#prFoldNotas');
  if (a && a.checked !== pe) a.checked = pe;
  if (b && b.checked !== pn) b.checked = pn;
}
/* Lo que pulsa la casilla se apunta en el clip. No se deshace con ⌘Z (es la
   vista, como el zoom), pero el proyecto queda con cambios sin guardar. */
function prPlegadoAlClip(modo, v) {
  const sc = selClip(); if (!sc || !sc.t || sc.t.type !== 'midi' || !sc.c) return;
  if (v) sc.c.fold = modo; else if (sc.c.fold === modo) delete sc.c.fold;
  if (typeof marcarModificado === 'function') marcarModificado();
}
function renderPR() {
  const sc = selClip();
  prPlegadoDelClip(sc);
  const grid = $('#prGrid'), notes = $('#prNotes'), cv = $('#prCv');
  publicarColPR();
  prPadsAlDia();
  prBarraBateria();
  prTransLlenar();
  if (!sc || sc.t.type !== 'midi') { PR_USADAS = new Set(); PR_USADAS_FIRMA = ''; notes.innerHTML = ''; grid.style.width = '100%'; $('#dHint').textContent = T('Selecciona un clip MIDI'); drawKeys(); return; }
  const c = sc.c;
  prMultiAlDia(sc);
  prUsadasAlDia();
  if (!PR_MULTI) prZoomNuevoAplicar(c);           // un clip recién creado: dos compases a lo ancho
  const ox = PR_MULTI ? PR_MULTI.offAct : 0;     // dónde empieza el activo en el eje (VARIOS CLIPS)
  /* El ancho es el del CONTENIDO —la entrada mas una vuelta del bucle—, no el
     del clip. Con un clip en bucle, `c.len` puede ser de cuatro compases y
     `prTope()` no deja escribir mas alla del contenido: la rejilla ensenaba
     tres compases en los que el lapiz no pintaba y el doble clic no hacia
     nada, sin decir por que.
     Desde el 18-sep-2026 el contenido incluye la ENTRADA, que es lo que hay
     delante de `loopA` y suena una sola vez: por eso `bucCont` y no
     `repLen`. Con `loopA` a 0 son el mismo numero. */
  const W = Math.max(400, (PR_MULTI ? PR_MULTI.fin : bucCont(c)) * V.prPpb), ALTO = prAlto();
  if (PR_MULTI) PR_MULTI.W = W;
  grid.style.width = W + 'px'; grid.style.height = ALTO + 'px';
  /* Con varios clips, cambiar de activo no vuelve a centrar la vista: el
     centrado es del grupo entero. */
  const claveCentro = PR_MULTI ? '·m' + [...PR_MULTI.ids].sort().join() : c.id;
  if (PR_CENTRADO !== claveCentro && centrarPR(c)) PR_CENTRADO = claveCentro;
  dibujarRejillaPR(PR_MULTI ? PR_MULTI.vc : c, W, ALTO);
  notes.innerHTML = '';
  const band = el('div'); band.id = 'prBand'; notes.appendChild(band);
  /* Notas fantasma: lo que suena en las demás pistas MIDI en el mismo tramo de
     tiempo, sin recibir el puntero. Sirve para escribir una línea contra otra
     sin ir saltando de clip. Cada pista en el color de su clip (`--fc`), y sólo
     las que no se han quitado en su menú —botón derecho sobre la casilla, o «Fantasmas de» en el de la rejilla— (`V.fantasOcultas`, ids de pista).
     Un clip del LANZADOR enseña los de la misma escena de las otras pistas,
     que son los que suenan con él; uno del arreglo, los del arreglo. */
  if (V.fantasmas) {
    const ocultas = V.fantasOcultas || new Set();
    P.tracks.forEach(t2 => {
      if (t2 === sc.t || t2.type !== 'midi' || ocultas.has(t2.id)) return;
      const lista = sc.slot != null
        ? ((t2.slots || [])[sc.slot] ? [lzFantasma(t2.slots[sc.slot], c)] : [])
        : (t2.clips || []);
      lista.forEach(c2 => {
        if (PR_MULTI && PR_MULTI.ids.has(c2.id)) return;   // abierto: se edita, no es fantasma
        const col = colClip(t2, c2);
        bucPases(c2).forEach(pz => {
          const base = c2.start + pz.b0 - c.start;   // en pulsos del clip visible
          const anc = pz.b1 - pz.b0;
          (c2.notes || []).forEach(n2 => {
            if (n2.s < pz.c0 - 1e-9 || n2.s >= pz.c0 + anc - 1e-9) return;
            const sx = base + (n2.s - pz.c0);
            if (sx + n2.l < -ox || sx > (PR_MULTI ? PR_MULTI.fin - ox : c.len)) return;
            const g2 = el('div', 'note fantasma');
            g2.style.setProperty('--fc', col);
            g2.style.left = (ox + sx) * V.prPpb + 'px';
            g2.style.width = Math.max(3, n2.l * V.prPpb - 1) + 'px';
            g2.style.top = prY(n2.p) + 1 + 'px';
            g2.style.height = V.noteH - 2 + 'px';
            g2.title = t2.name + (PR_PAD_NOM.get(n2.p) ? '' : ' · ' + noteName(n2.p));
            notes.appendChild(g2);
          });
        });
      });
    });
  }
  { const todas = new Set(prNotasEditor(c)); NSEL.forEach(n => { if (!todas.has(n)) NSEL.delete(n); }); }
  prCurvasMpe(c, notes, W, ALTO, sc.t);

  const pitchAt = y => prAltura(y);
  const beatAt = x => Math.max(0, x / V.prPpb - ox);   // en pulsos del clip ACTIVO

  prNotasEditor(c).forEach(n => {
    const xc = prEntradaDe(n), cl = xc ? xc.c : c;      // el clip de la nota
    const clDe = m => { const e2 = prEntradaDe(m); return e2 ? e2.c : cl; };
    const muda = !!n.mu || (bucEn(cl) && n.s < Math.min(bucIni(cl), bucA(cl)) - 1e-9);
    const d = el('div', 'note' + (NSEL.has(n) ? ' sel' : '') + (muda ? ' muda' : ''));
    if (PR_PAD_NOM.has(n.p)) d.title = PR_PAD_NOM.get(n.p) + ' · ' + noteName(n.p);
    const anchoN = Math.max(3, n.l * V.prPpb - 1);
    d.style.left = (prOx(n) + n.s) * V.prPpb + 'px'; d.style.width = anchoN + 'px';
    d.style.top = prY(n.p) + 1 + 'px'; d.style.height = V.noteH - 2 + 'px';
    // A poco zoom la nota medía 3 px y el tirador 5: cubría la nota entera y
    // cualquier arrastre redimensionaba en vez de mover.
    const rz = anchoN >= 8 ? `<div class="rz" style="width:${Math.min(5, Math.floor(anchoN / 3))}px"></div>` : '';
    d.innerHTML = `<div class="vh" style="width:${(1 - n.v / 127) * 100}%"></div>${rz}`;
    n._el = d;   // para mover la nota durante el arrastre sin repintar el mundo
    if (cl !== c) { prColorNota(d, xc.t, cl); d.classList.add('otro'); }
    { const tn = xc ? xc.t : sc.t, pc = tn && padColorDe(tn.inst, n.p); if (pc) prColorNota(d, tn, { color: pc }); }   // el color de su pad
    if (notaRat(n) > 1) notaRatDibujar(d, n);   // detrás del innerHTML, que lo borraría
    if (notaCondicionada(n) || n.vd > 0) {
      const et = notaEtiqueta(n);
      d.title = (d.title ? d.title + ' · ' : '') + et;
      if (anchoN >= 14 && V.noteH >= 8) { const sp = document.createElement('span'); sp.className = 'ncond'; sp.textContent = et; d.appendChild(sp); }
    }
    d.onpointerdown = e => {
      e.stopPropagation();
      if (gestoMenu(e)) return;           // el menú de notas (ver `prMenuNotas`)
      if (V.prTool === 'del' || V.prTool === 'spray' || e.altKey) {
        H.push(); cl.notes.splice(cl.notes.indexOf(n), 1); NSEL.delete(n);
        renderPR(); renderLanes(); return;
      }
      /* ⇧+clic: los golpes de la nota (ratchet), como en BeatCells y MiniSQ.
         Si la nota está en una selección de varias, los de todas. Sumar a la
         selección se hace con ⌘ o Ctrl. */
      if (e.shiftKey && !e.metaKey && !e.ctrlKey && V.prTool !== 'range') {
        H.push();
        const r = notaRat(n) >= RAT_MAX ? 1 : notaRat(n) + 1;   // de 1 a 4; más, con el carril o el menú
        (NSEL.has(n) && NSEL.size > 1 ? [...NSEL] : [n]).forEach(m => { if (r > 1) m.r = r; else delete m.r; });
        renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
        return;
      }
      if (V.prTool === 'range' || e.shiftKey || e.metaKey || e.ctrlKey) {
        NSEL.has(n) ? NSEL.delete(n) : NSEL.add(n);
        renderPR(); return;
      }
      if (V.prTool === 'draw') return;
      if (V.prTool === 'step') { if (cl === c) pasosCursor(n.s); return; }
      /* Una nota de otro clip lo vuelve el ACTIVO (VARIOS CLIPS A LA VEZ). */
      if (cl !== c) { V.selClipId = cl.id; if (NSEL.has(n)) renderPR(); invalidar('lanes'); }
      if (!NSEL.has(n)) { NSEL.clear(); NSEL.add(n); renderPR(); }

      const rz = e.target.classList.contains('rz');
      const x0 = e.clientX, y0 = e.clientY;
      const grupo = [...NSEL].map(x => ({ n: x, s: x.s, l: x.l, p: x.p }));
      let noted = false;
      /* Durante el arrastre se mueven los estilos de las notas implicadas y nada
         más. Antes cada pointermove llamaba a renderPR(), que reasigna el búfer
         del canvas —con un clip de 64 pulsos son decenas de MB por fotograma—,
         vacía #prNotes con innerHTML y recrea un div por nota más otro en el
         carril de velocidad. El repintado completo se hace una sola vez, al
         soltar. */
      const mover = () => {
        grupo.forEach(g => {
          const el = g.n._el; if (!el) return;
          el.style.left = (prOx(g.n) + g.n.s) * V.prPpb + 'px';
          el.style.top = prY(g.n.p) + 1 + 'px';
          el.style.width = Math.max(3, g.n.l * V.prPpb - 1) + 'px';
        });
      };
      const mv = ev => {
        if (!noted) { noted = true; H.push(); }
        const db = (ev.clientX - x0) / V.prPpb;
        if (rz) {
          /* Antes se cuadriculaba la DURACIÓN y el ajuste se propagaba al grupo
             como delta absoluto: una nota corta seleccionada junto a una larga
             se aplastaba al mínimo, y el final nunca caía en rejilla. */
          const base = grupo.find(g => g.n === n);
          const rep = repLen(c, { type: 'midi' });
          const fin = Math.max(base.s + PR_MIN_LEN, prSnap(base.s + base.l + db));
          const fac = (fin - base.s) / Math.max(PR_MIN_LEN, base.l);
          grupo.forEach(g => {
            const alto = Math.max(PR_MIN_LEN, repLen(clDe(g.n), { type: 'midi' }) - g.n.s);
            g.n.l = clamp(g === base ? fin - base.s : g.l * fac, PR_MIN_LEN, alto);
          });
        } else {
          const ref = grupo.find(g => g.n === n);
          const ds = prSnap(ref.s + db) - ref.s;
          const df = Math.round((y0 - ev.clientY) / V.noteH);   // filas, no semitonos
          const tope = prTope(c);   // sin tope, una nota arrastrada más allá del
          grupo.forEach(g => {      // final quedaba fuera del lienzo y muda
            g.n.s = clamp(g.s + ds, 0, PR_MULTI ? prTope(clDe(g.n)) : tope);
            /* Con el plegado, una fila es un GRADO de la escala; sin él, un
               semitono, que es lo de siempre. Así arrastrar hacia arriba sube lo
               que se ve que sube. */
            let np = prPlegando() ? prSaltar(g.p, df) : clamp(g.p + df, 0, 127);
            if (!prPlegando() && prEscalaLock()) np = alGrado(np, df);
            g.n.p = np;
          });
        }
        mover();
      };
      arrastre(e, {
        umbral: 2, onMove: mv,
        onEnd: () => {
          // mover o alargar una nota sobre otra del mismo tono también solapaba
          prPorClip(grupo.map(g => g.n), (cc, ns) => resolverSolapes(cc, ns), cl);
          renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
        }
      });
      previewNote(n.p, n.v);
    };
    notes.appendChild(d);
  });

  /* ---- lienzo del piano roll: nota nueva, lápiz, área de selección y deselección ---- */
  const crearNotaEn = (cx, cy) => {
    const r = notes.getBoundingClientRect();
    const b = prCasilla(beatAt(cx - r.left));
    let p = pitchAt(cy - r.top);
    if (prEscalaLock()) p = alGrado(p, 1);
    H.push();
    c.notes = c.notes || [];
    const s0 = clamp(b, 0, prTope(c));
    const nueva = { p, s: s0, l: Math.min(+$('#prLen').value, Math.max(PR_MIN_LEN, c.len - s0)), v: 100 };
    c.notes.push(nueva); NSEL.clear(); NSEL.add(nueva);
    resolverSolapes(c, [nueva]);
    previewNote(p, 100); renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
  };

  pasosCursorPintar(notes, c, ox);       // ENTRADA POR PASOS
  notes.oncontextmenu = e => prMenuNotas(e, PR_MULTI ? { id: c.id, notes: prNotasEditor(c) } : c, sc.t);
  notes.onpointerdown = e => {
    if (gestoMenu(e)) return;             // el botón derecho (o ctrl+clic en el Mac): el menú de notas
    if (e.button !== 0 || e.target.closest('.note')) return;
    const r = notes.getBoundingClientRect();
    const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
    const add = e.shiftKey || e.metaKey || e.ctrlKey;

    /* Doble clic con el puntero = nota nueva.
       Se reconoce aqui, por tiempo y distancia, y NO con `ondblclick`: en cuanto
       este mismo manejador llama a arrastre() para la banda de seleccion, el
       puntero queda capturado sobre documentElement y el navegador deja de
       entregar el doble clic al lienzo. Habia un `notes.ondblclick` escrito y
       era inalcanzable con un raton de verdad: el gesto estaba anunciado en la
       guia desde el principio y no funcionaba. Es el mismo detector —y las
       mismas constantes— que usa restaurable() para el «doble clic = valor de
       fabrica» de los mandos, que tropezo con esto antes.
       RST_ARRASTRE_PREV dice si lo anterior fue un arrastre: soltar la banda de
       seleccion y volver a pulsar enseguida no debe crear una nota. */
    if (V.prTool === 'sel') {
      const t = performance.now();
      const doble = t - PR_DBL_T < 420
        && Math.abs(e.clientX - PR_DBL_X) < 8 && Math.abs(e.clientY - PR_DBL_Y) < 8;
      PR_DBL_T = t; PR_DBL_X = e.clientX; PR_DBL_Y = e.clientY;
      if (doble && !RST_ARRASTRE_PREV) {
        PR_DBL_T = 0;                 // un tercer toque no crea una tercera nota
        crearNotaEn(e.clientX, e.clientY);
        e.preventDefault();
        return;                       // y la banda de seleccion no llega a arrancar
      }
    }

    if (V.prTool === 'step') { pasosCursor(Math.floor(beatAt(x0) / pasosPaso() + 1e-9) * pasosPaso()); return; }
    if (V.prTool === 'spray') { prAerosol(e, c, r, x0, y0, beatAt, pitchAt); return; }
    if (V.prTool === 'draw') {
      H.push();
      const largo = +$('#prLen').value;
      const nuevas = [];
      /* EL TRAZO ES MONOFÓNICO (19-nov-2026, pedido por Lord Labsubs: «debería
         dibujar líneas monofónicas»). En cada instante el trazo deja UNA nota:
         - si el punto cae dentro de una nota del trazo con la misma altura, el
           trazo sigue y no crea otra (con la rejilla en «Off» eran decenas);
         - si cae en la MISMA casilla que una nota del trazo con otra altura, esa
           nota cambia de altura: subir o bajar sin avanzar mueve la nota, no
           apila un acorde (antes lo hacía);
         - si cae en la cola de una nota del trazo, más allá de su casilla, la
           cola se corta ahí y empieza la nota nueva;
         - y la nota nueva no pasa del principio de la siguiente del trazo, por
           si se dibuja hacia atrás.
         Con la rejilla, «la misma casilla» es la misma casilla; sin ella (Off o
         ⌘), lo que cae a menos de 1/32 del principio de la nota.
         Las notas que ya había en el clip no se tocan, salvo las de la misma
         altura que el trazo pisa (`resolverSolapes`), como siempre. */
      const conRejilla = prRejilla() > 0 && !SNAP_OFF;
      const MISMA = conRejilla ? 1e-9 : PR_MIN_LEN * 2;
      const pinta = (x, y) => {
        const s = prCasilla(beatAt(x));
        let p = pitchAt(y);
        if (prEscalaLock()) p = alGrado(p, 1);
        if (s >= c.len) return;
        c.notes = c.notes || [];
        const enc = nuevas.find(n => s > n.s - 1e-9 && s < n.s + n.l - 1e-9);
        if (enc) {
          if (enc.p === p) return;
          if (s - enc.s < MISMA) {
            enc.p = p;
            resolverSolapes(c, nuevas);
            if (p !== ultAltura) { ultAltura = p; previewNote(p, 100); }
            return true;
          }
          enc.l = s - enc.s;               // la cola de la de antes se corta aquí
        }
        const sig = nuevas.reduce((m, n) => n.s > s + 1e-9 ? Math.min(m, n.s) : m, c.len);
        const nueva = { p, s, l: Math.max(PR_MIN_LEN, Math.min(largo, sig - s)), v: 100 };
        c.notes.push(nueva); NSEL.add(nueva); nuevas.push(nueva);
        resolverSolapes(c, nuevas);        // manda lo que se acaba de dibujar
        if (p !== ultAltura) { ultAltura = p; previewNote(p, 100); }
        return true;
      };
      /* El trazo se RELLENA. El navegador no entrega un movimiento por píxel:
         con el ratón rápido —y más mientras el piano roll se repinta— llegan
         dos o tres por pulso, y como sólo se pintaba donde caía cada uno, el
         trazo dejaba casillas vacías (cuatro pulsos de un tirón pintaban en
         0, 1,25, 2,5 y 3,75). Ahora se recorre la recta entre el punto de
         antes y el de ahora a pasos de 2 px, que es menos que cualquier
         casilla de la rejilla, y se repinta UNA vez por movimiento y no una
         por nota. Cada punto, rellenado o real, pasa por la regla monofónica
         de `pinta`: en diagonal sale una escalera de una nota por casilla.
         El sonido de prueba, sólo cuando cambia la altura. */
      let ultAltura = null, px = x0, py = y0;
      const tramo = (x, y) => {
        const pasos = Math.max(1, Math.ceil(Math.max(Math.abs(x - px), Math.abs(y - py)) / 2));
        let alguna = false;
        for (let i = 1; i <= pasos; i++) {
          const f = i / pasos;
          if (pinta(px + (x - px) * f, py + (y - py) * f)) alguna = true;
        }
        px = x; py = y;
        if (alguna) renderPR();
      };
      if (pinta(x0, y0)) renderPR();
      arrastre(e, {
        onMove: ev => tramo(ev.clientX - r.left, ev.clientY - r.top),
        onEnd: () => { resolverSolapes(c, nuevas); renderPR(); renderLanes(); if (E.playing) E.repicarMidi(); }
      });
      return;
    }

    if (!add) { NSEL.clear(); renderPR(); }
    const bd = $('#prBand');
    let arrastrando = false;
    const antes = new Set(NSEL);
    const mv = ev => {
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      arrastrando = true;
      const L = Math.min(x0, x), T = Math.min(y0, y), W = Math.abs(x - x0), Hh = Math.abs(y - y0);
      bd.style.cssText = `left:${L}px;top:${T}px;width:${W}px;height:${Hh}px`;
      bd.classList.add('on');
      const b0 = L / V.prPpb, b1 = (L + W) / V.prPpb, p1 = pitchAt(T), p0 = pitchAt(T + Hh);
      NSEL = new Set(antes);
      prNotasEditor(c).forEach(n0 => {
        const n = { s: prOx(n0) + n0.s, l: n0.l, p: n0.p }, nOrig = n0;
        // Por INICIO de nota. Con el criterio de solapamiento, una banda trazada
        // sobre una zona aparentemente vacía atrapaba notas largas cuya cabeza
        // estaba muy a la izquierda, fuera de la vista. Alt vuelve al anterior.
        const dentro = ev.altKey ? (n.s + n.l > b0 && n.s < b1) : (n.s >= b0 && n.s < b1);
        if (dentro && n.p >= p0 && n.p <= p1) NSEL.add(nOrig);
      });
      /* Sólo se conmuta la clase de las notas afectadas: repintar el piano roll
         entero en cada movimiento de la banda costaba lo mismo que arrastrar. */
      prNotasEditor(c).forEach(nn => { if (nn._el) nn._el.classList.toggle('sel', NSEL.has(nn)); });
    };
    const up = () => {
      const b2 = $('#prBand'); if (b2) b2.classList.remove('on');
      renderPR();
      if (arrastrando && NSEL.size) toast(NSEL.size + ' ' + T('nota(s) seleccionadas'));
    };
    arrastre(e, { umbral: 3, onMove: mv, onEnd: up });
  };

  drawKeys(); cablearTeclado(); renderVel(c); renderPRBucle(c, sc.t, W); renderPRInicio(c, sc.t, W);
  ['prLoopIn', 'prIniIn'].forEach(id => { const b2 = document.getElementById(id); if (b2) prCajaCarril(b2, W, false); });
  const enBucle = bucEn(c) && c.len > bucCont(c) + 1e-6;
  $('#dHint').textContent = `${prNotasEditor(c).length} ${T('notas')}${PR_MULTI ? ' · ' + PR_MULTI.clips.length + ' ' + T('clips') + ' · ' + T('activo') + ': ' + (c.name || sc.t.name) : ''} · ${NOTE_NAMES[P.key.root]} ${T(P.key.scale)}`
    + (enBucle ? ` · en bucle cada ${(c.loopLen / P.sigN).toFixed(2).replace(/\.?0+$/, '')} compás(es)` : '');
}
/* ----------------------------------------------------------------------------
   EL CORCHETE DEL BUCLE del piano roll
   El eje del piano roll son pulsos del CONTENIDO: de 0 a `bucCont`, o sea la
   entrada mas una vuelta. El corchete parte ese eje en dos, y por eso su
   tirador derecho cae SIEMPRE en el borde: mover el derecho es cambiar cuanto
   dura la vuelta, y con ello cuanto se puede escribir; mover el izquierdo es
   decidir cuanto de lo escrito es entrada y no se repite.
   No es lo mismo que en el editor de audio, y la diferencia tiene motivo: alli
   el contenido es un archivo que existe pase lo que pase y el editor ensena el
   clip entero con sus vueltas, asi que el corchete se apoya sobre la primera y
   los dos tiradores van sueltos. Aqui el contenido es exactamente lo que se
   puede escribir, y ensenar rejilla donde el lapiz no pinta ya fue un fallo
   una vez.
   ---------------------------------------------------------------------------- */
/* ----------------------------------------------------------------------------
   LOS CAMPOS DEL BUCLE (23-nov-2026)
   El corchete con números: «Inicio» y «Fin» en el grupo Clip de los dos
   editores, en compás.pulso.semicorchea desde 1 y contando desde el principio
   del CONTENIDO del clip —el 1.1.1 es donde empieza el clip, no el compás 1 del
   proyecto—, como los campos Loop de Live. El compás es el del proyecto donde
   empieza el clip.
   Las reglas son las del corchete: «Inicio» deja quieto el final, como el
   tirador izquierdo; «Fin» deja quieto el inicio. Un inicio escrito en el final
   o más allá mueve el bucle entero con su largo, que es lo que se quiere al
   teclearlo. En el editor de audio ninguno pasa del final del archivo.
   Escribir en uno con el bucle apagado lo enciende, como pulsar la franja: con
   el bucle apagado los campos enseñan, atenuados, el tramo que se pondría.
   El texto se lee del clip y no del campo: corregir sólo el final no reescribe
   un inicio que estaba fuera de la semicorchea.
   ---------------------------------------------------------------------------- */
function bucCompas(c) { return Math.max(1, barraEn((c && c.start) || 0).n || 4); }
function bucTexto(b, n) {
  b = Math.max(0, b) + 1e-7;
  const k = Math.floor(b / n), r = b - k * n, p = Math.floor(r), q = Math.floor((r - p) * 4);
  return (k + 1) + '.' + (p + 1) + '.' + (q + 1);
}
function bucLeer(x, n) {
  const m = String(x == null ? '' : x).trim().replace(/[,:\s]+/g, '.').match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  if (!m) return null;
  return (Math.max(1, +m[1]) - 1) * n + (Math.max(1, +(m[2] || 1)) - 1) + (Math.max(1, +(m[3] || 1)) - 1) * 0.25;
}
/* El tramo que hay, o el que se pondría al encenderlo —el mismo que ponen el
   botón Bucle y la franja de cada editor—. */
function bucTramo(c, t) {
  const audio = t.type !== 'midi';
  const L = c.loopLen > 0.01 ? c.loopLen
    : Math.max(0.25, (audio ? naturalLen(c, t) : 0) || c.len);
  return { A: Math.max(0, c.loopA || 0), L, audio };
}
function bucPoner(c, t, cual, v) {
  if (!isFinite(v)) return;
  const { A, L, audio } = bucTramo(c, t), mn = PR_MIN_LEN;
  const tope = audio ? Math.max(aeMaterial(c), A + L) : Infinity;
  let a = A, l = L;
  if (cual === 'a') {
    v = Math.max(0, v);
    if (v <= A + L - mn) { a = v; l = A + L - v; }
    else { a = Math.min(v, Math.max(0, tope - L)); l = L; }
  } else {
    l = clamp(v - A, mn, audio ? Math.max(mn, tope - A) : 512);
  }
  H.push();
  c.loop = true; c.loopA = a; c.loopLen = l;
  clipsTocados([c.id], [t]);
}
function bucCamposPintar(pre, c, t, forzar) {
  const ia = document.getElementById(pre + 'BucA'), ib = document.getElementById(pre + 'BucB');
  if (!ia || !ib || !c || !t) return;
  const { A, L } = bucTramo(c, t), n = bucCompas(c), off = !bucEn(c);
  [[ia, A], [ib, A + L]].forEach(([i, b]) => {
    i.classList.toggle('off', off);
    if (forzar || document.activeElement !== i) i.value = bucTexto(b, n);
  });
}
function bucCamposEnganchar(pre, dame) {
  [['a', pre + 'BucA'], ['b', pre + 'BucB']].forEach(([cual, id]) => {
    const i = document.getElementById(id); if (!i) return;
    /* Al confirmar se repinta aunque el campo siga con el foco —el `change`
       llega antes de que lo pierda—; fuera de eso, el que se escribe no se
       toca, para no quitarle el texto a medias a quien teclea. */
    const repinta = s => bucCamposPintar(pre, s.c, s.t, true);
    i.onchange = () => {
      const s = dame(); if (!s) return;
      const v = bucLeer(i.value, bucCompas(s.c));
      if (v == null) {
        toast(T('No se entiende «{x}»: escribe compás.pulso.semicorchea, como 3.1.1').replace('{x}', i.value));
        repinta(s); return;
      }
      bucPoner(s.c, s.t, cual, v); repinta(s);
    };
    i.onkeydown = e => {
      const s = dame(); if (!s) return;
      if (e.key === 'Enter') { e.preventDefault(); i.blur(); return; }
      if (e.key === 'Escape') { e.preventDefault(); repinta(s); i.blur(); return; }
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault(); e.stopPropagation();
      const { A, L } = bucTramo(s.c, s.t);
      const paso = (e.shiftKey ? bucCompas(s.c) : 1) * (e.key === 'ArrowUp' ? 1 : -1);
      bucPoner(s.c, s.t, cual, (cual === 'a' ? A : A + L) + paso);
      repinta(s);
    };
    i.onblur = () => { const s = dame(); if (s) repinta(s); };
  });
}

function renderPRBucle(c, t, W) {
  const box = document.getElementById('prLoopIn'); if (!box) return;
  const wrap = document.getElementById('prLoopWrap');
  box.innerHTML = ''; box.style.width = W + 'px';
  const btn = document.getElementById('prLoop');
  if (btn) btn.classList.toggle('on', !!c.loop);
  bucCamposPintar('pr', c, t);
  wrap.classList.toggle('off', !bucEn(c));
  if (!bucEn(c)) {
    const av = el('div', 'aviso');
    av.textContent = T('bucle apagado — pulsa aquí para encenderlo');
    box.appendChild(av);
    box.onpointerdown = e => {
      e.preventDefault(); H.push();
      c.loop = true;
      if (!c.loopLen || c.loopLen <= 0.01) c.loopLen = Math.max(0.25, c.len);
      c.loopA = c.loopA || 0;
      clipsTocados([c.id], [t]);
    };
    return;
  }
  box.onpointerdown = null;
  const A = bucA(c), L = c.loopLen;
  const d = el('div', 'bucB');
  d.style.left = (A * V.prPpb) + 'px';
  d.style.width = Math.max(4, L * V.prPpb) + 'px';
  d.title = T('Inicio del bucle') + ': ' + A.toFixed(2) + ' · ' + T('final') + ': ' + (A + L).toFixed(2);
  const asa = cl => { const q = el('div', 'as ' + cl); d.appendChild(q); return q; };
  asa('l'); asa('r');
  box.appendChild(d);
  d.onpointerdown = e => {
    const r = box.getBoundingClientRect();
    const lx = e.clientX - r.left;
    const x1 = A * V.prPpb, x2 = x1 + L * V.prPpb;
    const cual = lx <= x1 + 7 ? 'a' : lx >= x2 - 7 ? 'b' : 'mov';
    e.preventDefault(); e.stopPropagation(); H.push();
    const bx = lx / V.prPpb, mn = Math.max(PR_MIN_LEN, prRejilla() || PR_MIN_LEN);
    arrastre(e, {
      umbral: 1,
      onMove: ev => {
        /* Encaja a la rejilla del piano roll, y con ⌥ no encaja. Se encaja el
           RESULTADO y no el desplazamiento, por lo mismo que en el editor de
           audio: el error del punto donde se pulsó se arrastraría entero. */
        const enc = v => ev.altKey ? v : prSnap(v);
        const dd = (ev.clientX - r.left) / V.prPpb - bx;
        if (cual === 'a') {
          const na = clamp(enc(A + dd), 0, Math.max(0, A + L - mn));
          c.loopA = na; c.loopLen = Math.max(mn, L + (A - na));
        } else if (cual === 'b') {
          c.loopLen = clamp(enc(A + L + dd) - A, mn, 512);
        } else {
          c.loopA = Math.max(0, enc(A + dd));
        }
        renderPR(); invalidar('lanes');
      },
      onEnd: () => clipsTocados([c.id], [t])
    });
  };
}

/* ----------------------------------------------------------------------------
   EL INICIO DE REPRODUCCIÓN del editor MIDI
   El banderín de `c.ini` (EL BUCLE DE UN CLIP, `bucIni`): dónde empieza a sonar
   el clip, aparte de dónde empieza el bucle. Es el del editor de audio llevado
   aquí, con lo mismo: sólo con el bucle puesto, toda la franja es el banderín
   —pulsar lo pone, arrastrar lo mueve—, encaja a la rejilla del editor MIDI y
   con ⌥ no, y va del principio del contenido al final del bucle. Lo que queda
   delante del inicio y del bucle no suena nunca: se atenúa la rejilla
   (`dibujarRejillaPR`) y sus notas (`.note.muda`).
   ---------------------------------------------------------------------------- */
function renderPRInicio(c, t, W) {
  const box = document.getElementById('prIniIn'); if (!box) return;
  const wrap = document.getElementById('prIniWrap');
  box.innerHTML = ''; box.style.width = W + 'px';
  wrap.classList.toggle('off', !bucEn(c));
  if (!bucEn(c)) {
    const av = el('div', 'aviso');
    av.textContent = T('inicio de reproducción: con el bucle puesto');
    box.appendChild(av);
    box.title = '';
    box.onpointerdown = e => {
      e.preventDefault();
      toast(T('El inicio de reproducción va con el bucle puesto: enciéndelo en la franja de arriba'));
    };
    return;
  }
  const I = bucIni(c);
  const b = el('div', 'bandera');
  b.style.left = (I * V.prPpb) + 'px';
  box.appendChild(b);
  box.title = T('Inicio de reproducción') + ': ' + I.toFixed(2);
  box.onpointerdown = e => {
    e.preventDefault(); e.stopPropagation(); H.push();
    const r = box.getBoundingClientRect();
    const mn = Math.max(PR_MIN_LEN, prRejilla() || PR_MIN_LEN);
    const pon = ev => {
      const v0 = (ev.clientX - r.left) / V.prPpb;
      const v = ev.altKey ? v0 : prSnap(v0);
      c.ini = +clamp(v, 0, Math.max(0, bucA(c) + c.loopLen - mn)).toFixed(9);
      renderPR(); invalidar('lanes');
    };
    pon(e);
    arrastre(e, { umbral: 1, onMove: pon, onEnd: () => clipsTocados([c.id], [t]) });
  };
}

/* El teclado lateral era un dibujo inerte. Ahora suena al pulsarlo y se puede
   deslizar por él como en un teclado de verdad: se toca el instrumento de la
   pista seleccionada, con la misma vista previa que usa el lápiz. */
function cablearTeclado() {
  const cv = $('#keys'); if (!cv || cv._cableado) return; cv._cableado = true;
  let ultima = null;
  const alturaEn = ev => {
    const r = cv.getBoundingClientRect();
    const y = ev.clientY - r.top + $('#prScroll').scrollTop;
    return prAltura(y);
  };
  /* La nota dice qué fila es: con una caja de ritmos, el nombre ENTERO del pad,
     que en el teclado se recorta. */
  cv.addEventListener('pointermove', ev => {
    const p = alturaEn(ev), nom = PR_PADS ? PR_PAD_NOM.get(p) : null;
    const t = nom ? nom + ' · ' + noteName(p) : noteName(p);
    if (cv.title !== t) cv.title = t;
  });
  cv.onpointerdown = e => {
    e.preventDefault();
    ultima = alturaEn(e); previewNote(ultima, 100);
    arrastre(e, {
      onMove: ev => { const p2 = alturaEn(ev); if (p2 !== ultima) { ultima = p2; previewNote(p2, 100); } },
      onEnd: () => { ultima = null; }
    });
  };
}
function drawKeys() {
  const cv = $('#keys'), h = $('#prMain').clientHeight || 200;
  cv.width = 52 * devicePixelRatio; cv.height = h * devicePixelRatio;
  cv.style.width = '52px'; cv.style.height = h + 'px';
  const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, 52, h);
  const sy = $('#prScroll').scrollTop;
  g.font = '600 8px ' + TEMA.mono; g.textBaseline = 'middle';
  /* Se recorren las FILAS visibles, no las 128 alturas: con el plegado puesto
     las que no están en la escala no tienen fila y apilarlas en la de al lado
     dejaría el teclado ilegible. Y con plegado se pone el nombre a cada tecla,
     porque ya no se puede contar por la forma. */
  prTabla();
  for (let f = 0; f < PR_FILAS.length; f++) {
    const p = PR_FILAS[f], y = f * V.noteH - sy;
    if (y < -V.noteH || y > h) continue;
    if (PR_PADS) {
      /* Modo batería: una tira por fila, clara si tiene pad, con su nombre
         recortado a lo que cabe; el entero, en la nota del teclado. */
      const nom = PR_PAD_NOM.get(p);
      g.fillStyle = nom ? TEMA.n9 : TEMA.n2;
      g.fillRect(0, y, 50, V.noteH - .5);
      if (V.noteH >= 8) {
        let txt = nom || ((prPlegando() || p % 12 === 0) ? noteName(p) : '');
        if (txt) {
          if (g.measureText(txt).width > 46) { while (txt.length > 1 && g.measureText(txt + '…').width > 46) txt = txt.slice(0, -1); txt += '…'; }
          g.fillStyle = nom ? TEMA.n1 : TEMA.n6;
          g.fillText(txt, 3, y + V.noteH / 2);
        }
      }
      continue;
    }
    const black = [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);
    g.fillStyle = black ? TEMA.n1 : TEMA.n9;
    g.fillRect(0, y, 40, V.noteH - .5);
    if (inScale(p)) { g.fillStyle = TEMA.glowCyan; g.fillRect(42, y + 2, 4, V.noteH - 4); }
    if (prPlegando() || ((p % 12) + 12) % 12 === 0) {
      g.fillStyle = black ? TEMA.n8 : TEMA.n4;
      if (V.noteH >= 8) g.fillText(noteName(p), 4, y + V.noteH / 2);
    }
  }
}
/* Carriles de continuos: mod, expresión, volumen, pan, brillo y pitch bend.
   Se guardan en el clip como `c.cc[<num>] = [{b, v}]` con b en pulsos del clip y
   v en 0..127 (0..16383 centrado para el bend), y el planificador los envía como
   automatización del parámetro que toque. Se dibujan y se editan en el mismo
   carril inferior que la velocidad, eligiendo cuál en la barra. */
const CC_DEF = { cc1: 1, cc11: 11, cc7: 7, cc10: 10, cc74: 74, cc64: 64 };
/* Los textos del pedal de sostenido, sin pisar lo que ya tenga el diccionario. */
[[EN, { 'CC 64 · Pedal': 'CC 64 · Sustain', 'Pedal (CC 64)': 'Sustain (CC 64)', 'Pedal': 'Pedal', 'PEDAL': 'PEDAL',
  'Destino pedal': 'Pedal destination', 'Cantidad pedal': 'Pedal amount',
  'La expresión de cada nota (MPE) y el pedal de sostenido, como fuentes.': 'The expression of each note (MPE) and the sustain pedal, as sources.' }],
 [CATALA, { 'CC 64 · Pedal': 'CC 64 · Pedal', 'Pedal (CC 64)': 'Pedal (CC 64)', 'Pedal': 'Pedal', 'PEDAL': 'PEDAL',
  'Destino pedal': 'Destí pedal', 'Cantidad pedal': 'Quantitat pedal',
  'La expresión de cada nota (MPE) y el pedal de sostenido, como fuentes.': "L'expressió de cada nota (MPE) i el pedal de sosteniment, com a fonts." }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
const carrilPR = () => { const e = $('#prLane'); return e ? e.value : 'vel'; };
function ccPuntos(c, k) {
  if (!c.cc) c.cc = {};
  if (!c.cc[k]) c.cc[k] = [];
  return c.cc[k];
}
/* Cada cuánto deja un punto el lápiz. Con rejilla puesta, la rejilla: así lo
   dibujado cuadra con lo demás y el número de puntos es el que el usuario
   espera. Con la rejilla en «Off» se usa una resolución en PÍXELES —un punto
   cada seis— para que la curva salga suave a cualquier zoom, con topes por
   los dos lados: sin el tope de abajo, alejando la vista un trazo dejaría dos
   puntos; sin el de arriba, acercándola dejaría miles. */
function pasoLapiz() {
  const g = prRejilla();
  return g > 0 ? g : clamp(6 / Math.max(1, V.prPpb), 1 / 96, 0.25);
}

/* ----------------------------------------------------------------------------
   LAS FORMAS DEL CARRIL (20-nov-2026)
   Con el lápiz y una forma elegida en el botón `#prForma` —bajo el nombre del
   carril, en su canaleta; en la barra no cabía—, arrastrar por el carril de
   velocidad o por uno de CC dibuja una figura en vez de seguir la mano:
   - RECTA: del punto donde se pulsa al punto donde se suelta; es la rampa.
   - SENO, SIERRA y TRIÁNGULO: entre el valor donde se pulsa y el de donde está
     el puntero, con un ciclo por cada paso de la rejilla del editor (Rej.; sin
     rejilla, un pulso). Empiezan en el valor de donde se pulsa.
   El tramo va del pulso donde se pulsa al de donde está el puntero, los dos
   encajados a la rejilla (⌘ la salta). En velocidad cambia las notas que
   EMPIEZAN dentro; en CC sustituye los puntos del tramo por la figura, con
   dieciséis puntos por ciclo (la recta, dos). Mientras se arrastra se rehace
   desde lo que había al pulsar, así que volver atrás deshace lo pintado. Las
   curvas MPE se dibujan a mano.
   ---------------------------------------------------------------------------- */
const PR_FORMAS = [['mano', 'A mano', '✎'], ['recta', 'Recta', '╱'], ['seno', 'Seno', '∿'], ['sierra', 'Sierra', '⩘'], ['tri', 'Triángulo', '⋀']];
const prFormaElegida = () => V.prForma || 'mano';
/* El botón dice la forma con su signo, encendido si no es «a mano»; pulsarlo
   abre la lista. Elegir una forma pone el lápiz. */
function prFormaBoton() {
  const b = $('#prForma'); if (!b) return;
  const f = PR_FORMAS.find(x => x[0] === prFormaElegida()) || PR_FORMAS[0];
  if (b.textContent !== f[2]) b.textContent = f[2];
  b.classList.toggle('on', f[0] !== 'mano');
  b.title = T('Forma del lápiz') + ': ' + T(f[1]);
  b.style.visibility = (MPE_CARRIL[carrilPR()] || PR_CARRIL_NOTA[carrilPR()] || acEsCarril(carrilPR())) ? 'hidden' : '';
}
function prFormaMenu(e) {
  menuBajoBoton(e.currentTarget, PR_FORMAS.map(f => [(f[0] === prFormaElegida() ? '✓ ' : '  ') + f[2] + '  ' + T(f[1]), () => {
    V.prForma = f[0]; if (f[0] !== 'mano') setPrTool('draw'); prFormaBoton();
  }, null, null, 1]));
}
const prCiclo = () => { const g = prRejilla(); return g > 0 ? g : 1; };
function prFormaValor(forma, b, b0, b1, va, vb, ciclo) {
  if (forma === 'recta') {
    const u = Math.abs(b1 - b0) < 1e-9 ? 1 : clamp((b - b0) / (b1 - b0), 0, 1);
    return va + (vb - va) * u;
  }
  const f = Math.abs(b - b0) / ciclo + 1e-9, fr = f - Math.floor(f);
  const u = forma === 'seno' ? (1 - Math.cos(2 * Math.PI * f)) / 2
    : forma === 'sierra' ? fr : (fr < 0.5 ? 2 * fr : 2 - 2 * fr);
  return va + (vb - va) * u;
}
function prFormaVel(e, c, box) {
  e.preventDefault();
  const alto = box.clientHeight || 60, rect = () => box.getBoundingClientRect();
  const bDe = ev => clamp(prSnap((ev.clientX - rect().left) / V.prPpb), 0, PR_MULTI ? PR_MULTI.fin : c.len);
  const vDe = ev => clamp(Math.round((1 - (ev.clientY - rect().top) / alto) * 127), 1, 127);
  const forma = prFormaElegida(), ciclo = prCiclo();
  const b0 = bDe(e), va = vDe(e);
  const antes = new Map(prNotasEditor(c).map(n => [n, n.v]));
  H.push();
  const aplicar = ev => {
    const b1 = bDe(ev), vb = vDe(ev), a = Math.min(b0, b1) - 1e-9, z = Math.max(b0, b1) + 1e-9;
    prNotasEditor(c).forEach(n => {
      n.v = antes.get(n);
      const sx = prOx(n) + n.s;
      if (sx >= a && sx <= z) n.v = clamp(Math.round(prFormaValor(forma, sx, b0, b1, va, vb, ciclo)), 1, 127);
    });
    renderVel(c);
  };
  aplicar(e);
  arrastre(e, { onMove: aplicar, onEnd: () => { renderVel(c); renderPR(); if (E.playing) E.repicarMidi(); } });
}
function prFormaCC(ev0, c, k, pts, box, valorEn) {
  const forma = prFormaElegida(), ciclo = prCiclo(), pedal = k === SOS_CLAVE;
  const bDe = e2 => clamp(prSnap((e2.clientX - box.getBoundingClientRect().left) / V.prPpb), 0, c.len);
  const b0 = bDe(ev0), va = valorEn(ev0);
  const orig = pts.map(p => ({ b: p.b, v: p.v }));
  const aplicar = e2 => {
    const b1 = bDe(e2), vb = valorEn(e2), a = Math.min(b0, b1), z = Math.max(b0, b1);
    pts.length = 0;
    orig.forEach(p => { if (p.b < a - 1e-9 || p.b > z + 1e-9) pts.push({ b: p.b, v: p.v }); });
    const pon = (b, v) => pts.push({ b, v: pedal ? (v >= 64 ? 127 : 0) : Math.round(v) });
    if (z - a < 1e-9) pon(b0, va);
    else {
      const n = forma === 'recta' ? 1 : Math.max(1, Math.round((z - a) / Math.max(1 / 96, ciclo / 16)));
      for (let j = 0; j <= n; j++) { const b = a + (z - a) * j / n; pon(b, prFormaValor(forma, b, b0, b1, va, vb, ciclo)); }
    }
    pts.sort((x, y) => x.b - y.b);
    renderCC(c, k);
  };
  aplicar(ev0);
  arrastre(ev0, { onMove: aplicar, onEnd: () => { renderCC(c, k); if (E.playing) E.repicarMidi(); } });
}
[[EN, { 'Forma del lápiz': 'Pencil shape', 'A mano': 'Freehand', 'Recta': 'Line', 'Seno': 'Sine', 'Sierra': 'Saw', 'Triángulo': 'Triangle',
  'Lo que dibuja el lápiz en el carril de velocidad y en los de CC: a mano, una recta, o un seno, una sierra o un triángulo que repiten un ciclo por cada paso de la rejilla del editor':
  "What the pencil draws on the velocity and CC lanes: freehand, a line, or a sine, a saw or a triangle repeating one cycle per step of the editor's grid" }],
 [CATALA, { 'Forma del lápiz': 'Forma del llapis', 'A mano': 'A mà', 'Recta': 'Recta', 'Seno': 'Sinus', 'Sierra': 'Serra', 'Triángulo': 'Triangle',
  'Lo que dibuja el lápiz en el carril de velocidad y en los de CC: a mano, una recta, o un seno, una sierra o un triángulo que repiten un ciclo por cada paso de la rejilla del editor':
  "El que dibuixa el llapis al carril de velocitat i als de CC: a mà, una recta, o un sinus, una serra o un triangle que repeteixen un cicle per cada pas de la quadrícula de l'editor" }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

function renderCC(c, k) {
  const box = $('#velIn'); box.innerHTML = '';
  const W = Math.max(400, c.len * V.prPpb);
  prCajaCarril(box, W, false);
  const alto = box.clientHeight || 60;
  const pts = ccPuntos(c, k);
  const cv = el('canvas');
  cv.style.width = W + 'px'; cv.style.height = alto + 'px';
  cv.style.position = 'absolute'; cv.style.left = '0'; cv.style.top = '0';
  box.appendChild(cv);
  const { g } = ajustarCanvas(cv, W, Math.max(1, alto));
  const bend = k === 'pb', max = bend ? 16383 : 127, med = bend ? 8192 : 0;
  const y = v => alto - (v / max) * (alto - 2) - 1;
  g.clearRect(0, 0, W, alto);
  if (bend) { g.strokeStyle = TEMA.n4; g.beginPath(); g.moveTo(0, y(med) + .5); g.lineTo(W, y(med) + .5); g.stroke(); }
  if (pts.length) {
    /* Este carril se pinta en canvas y el canvas no lee CSS: el color de la
       pista tiene que llegar por JS, como todo lo que se dibuja a mano. */
    const kc = colPR();
    g.strokeStyle = kc.base; g.lineWidth = 1.5; g.beginPath();
    /* El pedal es un ESCALÓN: así lo lee el motor, y así se dibuja, con lo
       pisado sombreado. */
    const escalon = k === SOS_CLAVE;
    if (escalon) {
      g.save(); g.fillStyle = kc.base; g.globalAlpha = 0.2;
      pts.forEach((p, i) => {
        if (p.v < 64) return;
        const x0 = p.b * V.prPpb, x1 = i + 1 < pts.length ? pts[i + 1].b * V.prPpb : W;
        g.fillRect(x0, y(127), x1 - x0, alto - y(127));
      });
      g.restore(); g.beginPath();
    }
    pts.forEach((p, i) => {
      const x = p.b * V.prPpb;
      if (!i) { g.moveTo(x, y(p.v)); return; }
      if (escalon) g.lineTo(x, y(pts[i - 1].v));
      g.lineTo(x, y(p.v));
    });
    const ult = pts[pts.length - 1];
    g.lineTo(W, y(ult.v)); g.stroke();
    g.fillStyle = kc.hi;
    pts.forEach(p => { g.beginPath(); g.arc(p.b * V.prPpb, y(p.v), 2.5, 0, 6.2832); g.fill(); });
  } else {
    g.fillStyle = TEMA.inkFaint; g.font = '9px ' + TEMA.mono;
    g.fillText(T('sin puntos · clic para añadir, Alt+clic para borrar, lápiz para dibujar'), 8, alto / 2);
  }
  /* Se mide contra `box` y no contra `cv`: cada movimiento del arrastre
     vuelve a llamar a `renderCC`, que vacía la caja y crea OTRO lienzo, así
     que el `cv` de este cierre queda fuera del documento y su rectángulo
     pasa a ser todo ceros. `box` es `#velIn` y ése no se sustituye. */
  const valorEn = ev => {
    const r = box.getBoundingClientRect();
    const v = clamp(Math.round((1 - (ev.clientY - r.top - 1) / (alto - 2)) * max), 0, max);
    return k === SOS_CLAVE ? (v >= 64 ? 127 : 0) : v;     // el pedal, pisado o suelto
  };
  const pulsoEn = ev => {
    const r = box.getBoundingClientRect();
    return clamp(prSnap((ev.clientX - r.left) / V.prPpb), 0, c.len);
  };
  /* --- el LÁPIZ dibuja la curva ---
     Con el puntero, pulsar crea UN punto y arrastrarlo lo mueve, que es lo
     que hace falta para colocar un punto exacto. Con el lápiz, arrastrar
     deja un rastro de puntos, que es lo que hace falta para una curva.
     Lo que no puede faltar es rellenar los pasos INTERMEDIOS: el puntero da
     una posición cada fotograma, así que un trazo rápido saltaría de un
     extremo del carril al otro dejando dos puntos y una recta entre ellos.
     Se recorre de `bAnt` a `b2` paso a paso interpolando el valor. */
  const pintarCC = ev0 => {
    const paso = pasoLapiz();
    const enPaso = e2 => {
      const r = box.getBoundingClientRect();     // `cv` se queda huérfano al repintar
      return clamp(Math.round(((e2.clientX - r.left) / V.prPpb) / paso) * paso, 0, c.len);
    };
    const poner = (b2, v2) => {
      if (k === SOS_CLAVE) v2 = v2 >= 64 ? 127 : 0;
      const i = pts.findIndex(q => Math.abs(q.b - b2) < paso * 0.4);
      if (i >= 0) pts[i].v = v2; else pts.push({ b: b2, v: v2 });
    };
    let bAnt = enPaso(ev0), vAnt = valorEn(ev0);
    poner(bAnt, vAnt); pts.sort((a, z) => a.b - z.b); renderCC(c, k);
    arrastre(ev0, {
      onMove: e2 => {
        const b2 = enPaso(e2), v2 = valorEn(e2);
        const n2 = Math.round(Math.abs(b2 - bAnt) / paso);
        for (let j = 1; j <= n2; j++) {
          const f = j / n2;
          poner(bAnt + (b2 - bAnt) * f, Math.round(vAnt + (v2 - vAnt) * f));
        }
        if (!n2) poner(b2, v2);
        bAnt = b2; vAnt = v2;
        pts.sort((a, z) => a.b - z.b); renderCC(c, k);
      },
      onEnd: () => { renderCC(c, k); if (E.playing) E.repicarMidi(); }
    });
  };

  cv.onpointerdown = ev => {
    ev.preventDefault(); H.push();
    const b = pulsoEn(ev);
    if (ev.altKey) {
      const i = pts.findIndex(p => Math.abs(p.b - b) < 0.15);
      if (i >= 0) pts.splice(i, 1);
      renderCC(c, k); if (E.playing) E.repicarMidi(); return;
    }
    if (V.prTool === 'draw' && prFormaElegida() !== 'mano') return prFormaCC(ev, c, k, pts, box, valorEn);
    if (V.prTool === 'draw') return pintarCC(ev);
    let p = pts.find(q => Math.abs(q.b - b) < 1e-6);
    if (!p) { p = { b, v: valorEn(ev) }; pts.push(p); pts.sort((a, z) => a.b - z.b); }
    p.v = valorEn(ev);
    renderCC(c, k);
    arrastre(ev, {
      onMove: e2 => { p.v = valorEn(e2); p.b = pulsoEn(e2); pts.sort((a, z) => a.b - z.b); renderCC(c, k); },
      onEnd: () => { renderCC(c, k); if (E.playing) E.repicarMidi(); }
    });
  };
}
})(); // ── fin de los nombres propios
