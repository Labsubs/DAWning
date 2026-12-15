/* ============================================================================
   PUSH · Session Overview, los nombres de las escenas, Fixed length y New
   (6-dic-2026)
   Lord Labsubs: «Session: no hay nombres de escena por fila ni Session
   Overview. Record: no tiene Fixed length ni New». Lo de Live, mirado en el
   manual del Push 3.

   · SESSION OVERVIEW: en Session, LAYOUT MANTENIDO enseña la vista general;
     Shift + Layout la deja fija y Layout otra vez la quita. Cada pad es un
     bloque de 8 escenas por 8 pistas —la fila, las escenas; la columna, las
     pistas—, y tocarlo lleva la rejilla ahí. Los botones de escena eligen el
     grupo de 64 escenas. Luces: blanco, el bloque a la vista; verde, uno con
     algo sonando; gris, uno con clips; apagado, uno vacío.
   · LOS NOMBRES DE LAS ESCENAS: en la sesión de la pantalla, cada fila lleva
     a la derecha una pastilla con el nombre de su escena (o su número).
     En Session, Octava − / + mueve la rejilla 8 escenas.
   · FIXED LENGTH (CC 90): pulsado, se enciende o se apaga; mantenido, el
     encoder 1 elige la longitud —1, 2, 4, 8, 16 o 32 compases—. Encendido,
     lo que se graba en un hueco desde el Push acaba solo al cabo de esos
     compases y pasa a sonar en bucle (`lzGrabarHueco(ti, s, { compases })`).
     Encenderlo mientras se graba en un hueco acaba la toma, que suena.
     Es de la máquina, como los ajustes de Setup (`PUSH_AJ.fija`, `fijaN`).
   · NEW (CC 92 en el Push 3, 87 en el 2): para el clip de la pista elegida y
     deja elegido su primer hueco vacío desde la escena del que sonaba, que
     es donde graba Record en Session. Si se estaba grabando en un hueco de
     la pista, la toma acaba y suena, y el hueco siguiente queda listo.
   · RECORD en Session con «Grabar en el clip» del Lanzador: con un clip
     sonando en una pista armada, Record enciende el conmutador y se
     sobregraba en él (SOBREGRABAR EN EL CLIP QUE SUENA); otra vez, lo apaga.
     New y Fixed length no lo tocan.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushLayoutSesion, pushOvPad, pushOvEstado, pushOvEscena, pushOvLuzEscena, pushFijaBoton, pushFijaGirar, pushNuevo, pushSobregrabar });
Object.defineProperties(globalThis, { PUSH_CC_FIJA: { get: () => PUSH_CC_FIJA, enumerable: true, configurable: true }, pushCcNuevo: { get: () => pushCcNuevo, enumerable: true, configurable: true }, pushFijaOpc: { get: () => pushFijaOpc, enumerable: true, configurable: true }, pushVistaGeneral: { get: () => pushVistaGeneral, enumerable: true, configurable: true } });
Object.assign(PUSH, { ovMant: null, ovFija: false, ovBanco: 0, fijaMant: null });
const PUSH_FIJAS = [1, 2, 4, 8, 16, 32];
const PUSH_CC_FIJA = 90;
const pushCcNuevo = () => PUSH.modelo === 3 ? 92 : 87;
if (!PUSH_FIJAS.includes(PUSH_AJ.fijaN)) PUSH_AJ.fijaN = 4;
const pushFijaOpc = () => PUSH_AJ.fija ? { compases: PUSH_AJ.fijaN } : undefined;

/* --- Session Overview --- */
const pushVistaGeneral = () => PUSH.pads === 'lanz' && (PUSH.ovFija || !!PUSH.ovMant);
function pushLayoutSesion(on) {
  if (on) {
    if (PUSH.mayus) { PUSH.ovFija = !PUSH.ovFija; PUSH.ovMant = null; pushAvisar(T(PUSH.ovFija ? 'Vista general' : 'Sesión')); return; }
    if (PUSH.ovFija) { PUSH.ovFija = false; PUSH.ovMant = null; pushAvisar(T('Sesión')); return; }
    PUSH.ovMant = { t: performance.now() };
    PUSH.ovBanco = Math.floor(PUSH.s0 / 64);
    pushAvisar(T('Vista general'));
    return;
  }
  PUSH.ovMant = null;
}
function pushOvPad(x, fila) {
  const nE = P.lanz ? P.lanz.escenas.length : 0, nT = P.tracks.length;
  const s0 = (PUSH.ovBanco * 8 + fila) * 8, c0 = x * 8;
  if (s0 >= Math.max(nE, 1) || c0 >= Math.max(nT, 1)) return;
  PUSH.s0 = clamp(s0, 0, Math.max(0, nE - PUSH_N)); PUSH.c0 = c0;
  invalidar('lanz');
  pushAvisar(T('Escenas') + ' ' + (s0 + 1) + '–' + Math.min(nE, s0 + 8) + ' · ' + T('Pistas') + ' ' + (c0 + 1) + '–' + Math.min(nT, c0 + 8));
}
function pushOvEstado() {
  const out = [], vivo = !!(E && E.playing);
  const nE = P.lanz ? P.lanz.escenas.length : 0, nT = P.tracks.length;
  for (let fila = 0; fila < 8; fila++) for (let x = 0; x < 8; x++) {
    const nota = 36 + (7 - fila) * 8 + x, s0 = (PUSH.ovBanco * 8 + fila) * 8, c0 = x * 8;
    let c = 0;
    if (s0 < nE && c0 < nT) {
      let hay = false, suena = false;
      for (let ti = c0; ti < Math.min(nT, c0 + 8); ti++) {
        const t = P.tracks[ti]; if (!lzTipo(t) || !t.slots) continue;
        for (let s = s0; s < Math.min(nE, s0 + 8); s++) if (t.slots[s]) {
          hay = true;
          if (vivo && !suena) { const st = E.lzEstadoHueco(t, s); if (st && st.e === 'suena') suena = true; }
        }
      }
      /* El bloque a la vista: el del centro de la rejilla (el banco puede no empezar en múltiplo de 8). */
      const cc = PUSH.c0 + 4, sc = PUSH.s0 + 4, aqui = cc >= c0 && cc < c0 + 8 && sc >= s0 && sc < s0 + 8;
      c = aqui ? PUSH_COL.blanco : suena ? PUSH_COL.verde : hay ? PUSH_COL.blancoT : 0;
    }
    out.push([nota, { c }]);
  }
  return out;
}
/* Los botones de escena: los grupos de 64 escenas, el de arriba el primero. */
function pushOvEscena(k) {
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  if (k * 64 >= Math.max(nE, 1)) return;
  PUSH.ovBanco = k;
  pushAvisar(T('Escenas') + ' ' + (k * 64 + 1) + '–' + Math.min(nE, k * 64 + 64));
}
function pushOvLuzEscena(k) {
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  return k * 64 >= nE ? 0 : k === PUSH.ovBanco ? PUSH_COL.blanco : PUSH_COL.blancoT;
}

/* --- Fixed length --- */
function pushFijaBoton(on) {
  if (on) { PUSH.fijaMant = { usado: false }; pushAvisar(T('Longitud fija') + ': ' + pushFijaTexto()); return; }
  const m = PUSH.fijaMant; PUSH.fijaMant = null;
  if (m && m.usado) return;
  PUSH_AJ.fija = !PUSH_AJ.fija; pushGuardar();
  /* Encenderla mientras se graba en un hueco acaba la toma, que suena. */
  if (PUSH_AJ.fija && LZREC.size) [...LZREC.values()].forEach(r => lzRecFin(r.t, { lanzar: true }));
  pushAvisar(PUSH_AJ.fija ? T('Longitud fija') + ': ' + pushFijaTexto() : T('Sin longitud fija'));
}
const pushFijaTexto = () => PUSH_AJ.fijaN + ' ' + T(PUSH_AJ.fijaN === 1 ? 'compás' : 'compases');
function pushFijaGirar(n) {
  const m = PUSH.fijaMant; if (!m) return false;
  m.usado = true;
  m.acum = (m.acum || 0) + n;
  const pasos = Math.trunc(m.acum / 6); if (!pasos) return true;
  m.acum -= pasos * 6;
  const k = clamp(PUSH_FIJAS.indexOf(PUSH_AJ.fijaN) + pasos, 0, PUSH_FIJAS.length - 1);
  PUSH_AJ.fijaN = PUSH_FIJAS[k]; PUSH_AJ.fija = true; pushGuardar();
  pushAvisar(T('Longitud fija') + ': ' + pushFijaTexto());
  return true;
}

/* --- New --- */
function pushNuevo() {
  const ch = curChannel(), t = ch && ch.kind === 'trk' ? ch.t : null;
  if (!t || !lzTipo(t)) { pushAvisar(T('Elige una pista')); return; }
  const ti = P.tracks.indexOf(t);
  const r = LZREC.get(t.id);
  let s0 = r ? r.s : null;
  if (r) lzRecFin(t, { lanzar: true });
  else {
    const st = E && E.playing ? E.lz.get(t.id) : null;
    const rep = st && st.reps.filter(x => !x.previa && x.slot >= 0).pop();
    if (rep) s0 = rep.slot;
    lzPararPista(ti);
  }
  if (s0 == null) s0 = Math.max(0, pushEscenaElegida() || 0);
  let sl = lzAsegurar(t), s = sl.findIndex((x, k) => k > (r ? s0 : s0 - 1) && !x && !lzGrabandoEn(t, k));
  if (s < 0) { lzEscenaAlFinal(); sl = lzAsegurar(t); s = sl.length - 1; }
  lzSeleccionar(ti, s);
  PUSH.sesSel = s;
  if (s < PUSH.s0 || s >= PUSH.s0 + PUSH_N) PUSH.s0 = Math.max(0, s - PUSH_N + 1);
  invalidar('lanz'); renderAll();
  pushAvisar(T('Hueco nuevo') + ' · ' + t.name + ' · ' + T('Escena') + ' ' + ((P.lanz.escenas[s] || {}).name || s + 1));
}

/* --- Record en Session sobre el clip que suena --- */
function pushSobregrabar() {
  if (LZREC.size) return false;
  if (LZSOB.on) { lzSobreConmutar(false); pushAvisar(T('Sin grabar en el clip')); return true; }
  const vivo = !!(E && E.playing);
  if (!vivo || !P.tracks.some(t => lzGrabable(t) && lzSobreRep(t))) return false;
  lzSobreConmutar(true);
  pushAvisar(T('Grabando en el clip'));
  return true;
}
[[EN, {
  'Vista general': 'Overview', 'Sesión': 'Session', 'Escenas': 'Scenes', 'Pistas': 'Tracks',
  'Longitud fija': 'Fixed length', 'Sin longitud fija': 'Fixed length off', 'compás': 'bar', 'compases': 'bars',
  'Elige una pista': 'Select a track', 'Hueco nuevo': 'New slot', 'Sin grabar en el clip': 'Clip recording off',
  'Grabando en el clip': 'Recording into the clip'
}], [CATALA, {
  'Vista general': 'Vista general', 'Sesión': 'Sessió', 'Escenas': 'Escenes', 'Pistas': 'Pistes',
  'Longitud fija': 'Longitud fixa', 'Sin longitud fija': 'Sense longitud fixa', 'compás': 'compàs', 'compases': 'compassos',
  'Elige una pista': 'Tria una pista', 'Hueco nuevo': 'Forat nou', 'Sin grabar en el clip': 'Sense gravar al clip',
  'Grabando en el clip': 'Gravant al clip'
}]].forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

})(); // ── fin de los nombres propios
