/* ============================================================================
   QUITAR SILENCIOS (8-dic-2026)
   Parte los clips de audio seleccionados por donde callan y borra los trozos
   callados: quedan clips sueltos con lo que suena, cada uno en su sitio. Lo
   eligió Lord Labsubs de la comparativa con los grandes DAW.
   · LO QUE SE MIRA es lo que el clip SUENA, no el archivo: el clip se recorre
     en celdas de `QS_CELDA` segundos del arreglo, cada celda pasa a su tramo de
     FUENTE —la vuelta del bucle con `bucMap`, los marcadores de flux con
     `clipFuenteMarcas` y si no `segFuente` desde el offset, como la onda— y su
     pico sale de la pirámide de picos (`PEAKS`, el nivel fino de 64 muestras),
     con la GANANCIA del clip. Sirve así para los audios que se leen del disco,
     que no están en memoria: sus picos sí.
   · Una celda SUENA si su pico llega al UMBRAL. Un hueco más corto que el
     SILENCIO MÍNIMO no cuenta —una pausa entre dos sílabas no es silencio—, y
     tampoco uno así al principio o al final del clip. A cada tramo que suena se
     le deja el MARGEN ANTES —para no comerse el ataque— y el MARGEN DESPUÉS
     —para la cola—, en milisegundos del arreglo; lo que se toca se junta.
   · Se parte con `splitClip` —el mismo Dividir, que sabe de bucles, de flux y
     de tomas— y se borran los trozos que caen en silencio. Un paso de
     deshacer. Un clip que calla entero se borra.
   · El diálogo cuenta, mientras se mueven los ajustes, cuántos trozos quedan y
     cuántos segundos se quitan: nada cambia hasta pulsar Quitar. Los ajustes
     se recuerdan (`QS_LS`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { qsAjustes, qsClips, qsPlan, qsAplicar, qsTexto, quitarSilenciosDialogo, clipMenu });
Object.defineProperties(globalThis, { QS_LS: { get: () => QS_LS, enumerable: true, configurable: true } });
const QS_CELDA = 0.005;                       // segundos del arreglo por celda
const QS_DEF = { umbral: -50, min: 200, pre: 10, post: 60 };
const QS_TOPE = { umbral: [-96, 0], min: [0, 10000], pre: [0, 2000], post: [0, 5000] };
const QS_LS = 'dawning.quitarSilencios';
function qsAjustes() {
  let o = null; try { o = JSON.parse(localStorage.getItem(QS_LS) || 'null'); } catch (e) { globalThis.calla?.(e) }
  const r = Object.assign({}, QS_DEF);
  if (o) for (const k in QS_DEF) if (o[k] != null && isFinite(+o[k])) r[k] = clamp(+o[k], QS_TOPE[k][0], QS_TOPE[k][1]);
  return r;
}
/* Los clips de audio de la selección, con su onda. */
function qsClips() {
  return selectedClips().filter(({ c, t }) => clipsDeAudio(t) && c.bufId && PEAKS.has(c.bufId));
}
/* Los tramos que SE QUEDAN de un clip, en pulsos del clip: [[a, z], …]; []
   si calla entero, y null si su onda aún se está leyendo. */
function qsTramos(c, o) {
  const P2 = PEAKS.get(c.bufId);
  if (!P2 || (P2.parcial && P2.hasta < P2.len)) return null;
  const L = P2.niveles[0], pk = L.pk, nc = P2.ch || 1, st = L.step, sr = P2.sr;
  const nb = pk.length / (2 * nc);
  const gk = dbToGain(c.gain || 0), umbral = dbToGain(o.umbral);
  const fm = clipFuenteMarcas(c), off = c.offset || 0;
  const fuente = q => fm ? fm(q) : off + segFuente(c, 0, q);
  const s0 = tempoB2S(c.start);
  const pul = x => tempoS2B(s0 + x) - c.start;              // segundos del clip → pulsos del clip
  const durS = tempoB2S(c.start + c.len) - s0, n = Math.max(1, Math.ceil(durS / QS_CELDA - 1e-9));
  const suena = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const b0 = pul(k * QS_CELDA), b1 = Math.min(c.len, pul(Math.min(durS, (k + 1) * QS_CELDA)));
    const q0 = bucMap(c, b0);
    let q1 = bucMap(c, b1);
    if (q1 < q0) q1 = q0 + (b1 - b0);                      // la celda cruza la vuelta del bucle
    let a = fuente(q0), z = fuente(q1);
    if (z < a) { const x = a; a = z; z = x; }
    const i0 = Math.max(0, Math.floor(a * sr / st)), i1 = Math.min(nb, Math.max(i0 + 1, Math.ceil(z * sr / st)));
    let p = 0;
    for (let i = i0; i < i1; i++) for (let ch = 0; ch < nc; ch++) {
      const j = (i * nc + ch) * 2, v = Math.max(-pk[j], pk[j + 1]);
      if (v > p) p = v;
    }
    if (p * gk >= umbral) suena[k] = 1;
  }
  // los tramos que suenan, en segundos del clip, sin los huecos cortos
  const min = o.min / 1000, tr = [];
  for (let k = 0; k < n; k++) if (suena[k]) {
    let z = k; while (z + 1 < n && suena[z + 1]) z++;
    const x = [k * QS_CELDA, Math.min(durS, (z + 1) * QS_CELDA)], u = tr[tr.length - 1];
    if (u && x[0] - u[1] < min) u[1] = x[1]; else tr.push(x);
    k = z;
  }
  if (!tr.length) return [];
  if (tr[0][0] < min) tr[0][0] = 0;
  if (durS - tr[tr.length - 1][1] < min) tr[tr.length - 1][1] = durS;
  // los márgenes; lo que se toca se junta
  const res = [];
  for (const x of tr) {
    const a = Math.max(0, x[0] - o.pre / 1000), z = Math.min(durS, x[1] + o.post / 1000), u = res[res.length - 1];
    if (u && a <= u[1] + 1e-9) u[1] = Math.max(u[1], z); else res.push([a, z]);
  }
  return res.map(([a, z]) => [a <= 1e-9 ? 0 : pul(a), z >= durS - 1e-9 ? c.len : pul(z)]);
}
/* Lo que haría con estos ajustes: el plan (sólo los clips que cambian) y la
   cuenta para el diálogo. */
function qsPlan(lista, o) {
  const r = { plan: [], quedan: 0, quita: 0, borra: 0, espera: 0 };
  for (const x of lista) {
    const tr = qsTramos(x.c, o);
    if (!tr) { r.espera++; continue; }
    const st = x.c.start, seg = (a, z) => tempoB2S(st + z) - tempoB2S(st + a);
    if (tr.length === 1 && tr[0][0] <= 1e-9 && tr[0][1] >= x.c.len - 1e-9) { r.quedan++; continue; }
    if (!tr.length) r.borra++;
    r.plan.push(Object.assign({ tr }, x));
    r.quedan += tr.length;
    r.quita += seg(0, x.c.len) - tr.reduce((s2, [a, z]) => s2 + seg(a, z), 0);
  }
  return r;
}
function qsAplicar(plan) {
  if (!plan.length) return;
  H.push();
  const ids = [], pistas = new Set(), quedan = [];
  for (const { t, c, tr } of plan) {
    pistas.add(t);
    const st = c.start, antes = new Set(t.clips);
    const trozos = () => [c].concat(t.clips.filter(x => !antes.has(x)));
    const cortes = [];
    tr.forEach(([a, z]) => cortes.push(st + a, st + z));
    for (const x of cortes) {
      const q = trozos().find(y => x > y.start + 1e-6 && x < y.start + y.len - 1e-6);
      if (q) splitClip(t, q, x);
    }
    for (const q of trozos()) {
      const m = q.start + q.len / 2 - st;
      ids.push(q.id);
      if (tr.some(([a, z]) => m > a && m < z)) quedan.push(q.id);
      else { const i = t.clips.indexOf(q); if (i >= 0) t.clips.splice(i, 1); }
    }
  }
  if (V.autoFade) pistas.forEach(autoFades);
  setSelection(quedan, quedan[0]);
  clipsTocados(ids, [...pistas]);
}
function qsTexto(r) {
  if (!r.plan.length) return T(r.espera ? 'La onda aún se está leyendo: espera un momento' : 'Con estos ajustes no hay silencio que quitar');
  let t = T('Quedan {q} trozo(s) · se quitan {s} s de silencio').replace('{q}', r.quedan).replace('{s}', r.quita.toFixed(1));
  if (r.borra) t += ' · ' + T('{n} clip(s) callan enteros y se borran').replace('{n}', r.borra);
  if (r.espera) t += ' · ' + T('{n} clip(s) aún sin onda no entran').replace('{n}', r.espera);
  return t;
}
function quitarSilenciosDialogo() {
  const lista = qsClips();
  if (!lista.length) { toast(T('Selecciona uno o más clips de audio')); return; }
  const o = qsAjustes();
  const fila = (id, et, hint, un) => `<div class="frow"><label>${et}<div class="hint">${hint}</div></label>
      <input class="num" id="${id}" style="width:80px" value="${o[id.slice(2).toLowerCase()]}"><span class="silk">${un}</span></div>`;
  const leer = () => {
    const r = {};
    for (const k in QS_DEF) {
      const v = parseFloat(String(($('#qs' + k[0].toUpperCase() + k.slice(1)) || {}).value || '').replace(',', '.'));
      r[k] = isFinite(v) ? clamp(v, QS_TOPE[k][0], QS_TOPE[k][1]) : QS_DEF[k];
    }
    return r;
  };
  let cuenta = null;
  const m = modal('Quitar silencios', `
    ${fila('qsUmbral', 'Umbral', 'Lo que no llega se da por silencio', 'dB')}
    ${fila('qsMin', 'Silencio mínimo', 'Un hueco más corto no se quita', 'ms')}
    ${fila('qsPre', 'Margen antes', 'Lo que se deja delante de cada trozo', 'ms')}
    ${fila('qsPost', 'Margen después', 'Lo que se deja detrás, para la cola', 'ms')}
    <div class="note-box" id="qsEstado"></div>`,
    [['Quitar', () => {
      const o2 = leer();
      try { localStorage.setItem(QS_LS, JSON.stringify(o2)); } catch (e) { globalThis.calla?.(e) }
      const r = qsPlan(lista, o2);
      closeModal();
      if (!r.plan.length) { toast(qsTexto(r)); return; }
      qsAplicar(r.plan);
      toast(qsTexto(r), 5000);
    }, true]]);
  const contar = () => { const e = $('#qsEstado'); if (e) e.textContent = qsTexto(qsPlan(lista, leer())); };
  m.querySelectorAll('.mb2 input').forEach(x => x.addEventListener('input', () => { clearTimeout(cuenta); cuenta = setTimeout(contar, 120); }));
  contar();
}
Object.assign(EN, {
  'Quitar tramo': 'Remove span', 'Repetir tramo': 'Repeat span',
  'Marca un rango con la herramienta Selección o selecciona clips': 'Mark a range with the Range tool or select clips',
  'Tramo repetido: {a} → {b} en todas las pistas · lo de después se ha corrido a la derecha': 'Span repeated: {a} → {b} on every track · everything after it has moved right',
  'Tramo quitado: {a} → {b} en todas las pistas · lo de después se ha corrido a la izquierda': 'Span removed: {a} → {b} on every track · everything after it has moved left',
  '{n} carril(es) de automatización': '{n} automation lane(s)',
  'Quitar silencios…': 'Strip silence…', 'Quitar silencios': 'Strip silence',
  'Silencio mínimo': 'Minimum silence', 'Margen antes': 'Margin before', 'Margen después': 'Margin after',
  'Lo que no llega se da por silencio': 'What does not reach it counts as silence',
  'Un hueco más corto no se quita': 'A shorter gap is not removed',
  'Lo que se deja delante de cada trozo': 'What is left before each piece',
  'Lo que se deja detrás, para la cola': 'What is left after, for the tail',
  'Selecciona uno o más clips de audio': 'Select one or more audio clips',
  'La onda aún se está leyendo: espera un momento': 'The waveform is still being read: wait a moment',
  'Con estos ajustes no hay silencio que quitar': 'With these settings there is no silence to remove',
  'Quedan {q} trozo(s) · se quitan {s} s de silencio': '{q} piece(s) remain · {s} s of silence removed',
  '{n} clip(s) callan enteros y se borran': '{n} clip(s) are silent throughout and are deleted',
  '{n} clip(s) aún sin onda no entran': '{n} clip(s) still without a waveform are left out'
});
Object.assign(CATALA, {
  'Quitar tramo': 'Treure tram', 'Repetir tramo': 'Repetir tram',
  'Marca un rango con la herramienta Selección o selecciona clips': "Marca un rang amb l'eina Selecció o selecciona clips",
  'Tramo repetido: {a} → {b} en todas las pistas · lo de después se ha corrido a la derecha': "Tram repetit: {a} → {b} a totes les pistes · el que hi havia després s'ha desplaçat a la dreta",
  'Tramo quitado: {a} → {b} en todas las pistas · lo de después se ha corrido a la izquierda': "Tram tret: {a} → {b} a totes les pistes · el que hi havia després s'ha desplaçat a l'esquerra",
  '{n} carril(es) de automatización': "{n} carril(s) d'automatització",
  'Quitar silencios…': 'Treure silencis…', 'Quitar silencios': 'Treure silencis',
  'Silencio mínimo': 'Silenci mínim', 'Margen antes': 'Marge abans', 'Margen después': 'Marge després',
  'Lo que no llega se da por silencio': 'El que no hi arriba es dona per silenci',
  'Un hueco más corto no se quita': 'Un buit més curt no es treu',
  'Lo que se deja delante de cada trozo': 'El que es deixa davant de cada tros',
  'Lo que se deja detrás, para la cola': 'El que es deixa darrere, per a la cua',
  'Selecciona uno o más clips de audio': "Selecciona un o més clips d'àudio",
  'La onda aún se está leyendo: espera un momento': "L'ona encara s'està llegint: espera un moment",
  'Con estos ajustes no hay silencio que quitar': 'Amb aquests ajustos no hi ha silenci per treure',
  'Quedan {q} trozo(s) · se quitan {s} s de silencio': 'Queden {q} tros(sos) · es treuen {s} s de silenci',
  '{n} clip(s) callan enteros y se borran': '{n} clip(s) callen sencers i s\'esborren',
  '{n} clip(s) aún sin onda no entran': '{n} clip(s) encara sense ona no hi entren'
});
function clipMenu(e, t, c) {
  if (!V.sel.has(c.id)) {
    const g = conSuGrupo(c).map(x => x.c.id);
    setSelection(g.length ? g : [c.id], c.id);
  }
  const n = V.sel.size;
  const suf = n > 1 ? ` (${n})` : '';
  const tomas = (c.tomas && c.tomas.length) || 0;
  menu(e, [
    ...CRUCES.menu(e, t, c),
    ['Cortar' + suf, () => editCopy(true)],
    ['Copiar' + suf, () => editCopy(false)],
    ['Pegar en el cursor', () => editPaste()],
    ['Dividir en el cursor', () => editSplitAtPlayhead()],
    [(c.mute ? 'Activar' : 'Silenciar') + suf, () => editMute()],
    '-',
    ['Duplicar', () => { H.push(); const n = JSON.parse(JSON.stringify(c)); n.id = uid('c'); n.start = c.start + c.len; t.clips.push(n); if (V.autoFade) autoFades(t); clipsTocados([n.id], [t]); }],
    ['Consolidar' + suf + '…', () => consolidar()],
    c.bufId && BUFFERS.has(c.bufId) ? ['Separar stems…', () => separarStemsDialogo(t, c)] : null,
    c.bufId && BUFFERS.has(c.bufId) ? ['Separar baterías…', () => separarBateriasDialogo(t, c)] : null,
    clipsDeAudio(t) && c.bufId ? ['Quitar silencios…', () => quitarSilenciosDialogo()] : null,
    clipItemRam(c, selectedClips().map(x => x.c)),
    ['Renombrar…', async () => { const v = await pedirTexto(T('Nombre del clip'), c.name); if (v) { H.push(); c.name = v; renderLanes(); } }],
    ['Color' + suf, null, null, () => itemsColorClip(selectedClips())],
    [c.loop ? 'Desactivar bucle del clip' : 'Activar bucle del clip', () => {
      H.push(); c.loop = !c.loop;
      if (c.loop && (!c.loopLen || c.loopLen <= 0.01)) c.loopLen = Math.max(0.25, naturalLen(c, t) || c.len);
      if (c.loop) c.loopA = c.loopA || 0;
      clipsTocados([c.id], [t]);
    }],
    acItemBorrar(selectedClips().map(x => x.c), [...new Set(selectedClips().map(x => x.t))]),
    ['Repetición = longitud actual', () => { H.push(); c.loopLen = c.len; c.loopA = 0; c.loop = true; clipsTocados([c.id], [t]); }],
    ['Definir bucle de transporte aquí', () => { H.push(); P.loop.a = c.start; P.loop.b = c.start + c.len; P.loop.on = true; $('#bLoop').classList.add('on'); renderAll(); }],
    '-',
    [c.grupo ? 'Desagrupar' : 'Agrupar' + suf, () => c.grupo ? desagruparClips() : agruparClips(), c.grupo ? '⇧⌘G' : '⌘G'],
    tomas ? [`Tomas (${tomas}) · ${nombreToma(c, c.toma || 0)}`, null, null, () => {
      const items = c.tomas.map((tk, i) => [
        (i === (c.toma || 0) ? '● ' : '○ ') + nombreToma(c, i),
        () => ponerToma(t, c, i, c.start, c.start + c.len)       // en su sitio (CARRIL DE TOMAS)
      ]);
      items.push('-', ['Mostrar el carril de tomas', () => carrilTomasDe(t, c, true)]);
      return items;
    }] : null,
    '-',
    ['Eliminar' + suf, () => editDelete()]
  ].filter(Boolean));
}
})(); // ── fin de los nombres propios
