/* ============================================================================
   GRUPOS DE MEZCLA · el gesto y la interfaz
   Mover un control de una pista que está en un grupo de mezcla mueve el de las
   demás, con la MISMA maquinaria que la selección de varias pistas: el grupo
   es otra respuesta a «¿quién se mueve con ésta?» (`multiGrupo`). Por eso un
   gesto es un paso de deshacer, cada pista graba en su propio carril y el
   volumen y el paneo van en relativo, como ya hacían con la selección.
   ⌥ mientras se empieza el gesto lo suspende: se mueve sólo esa pista.
   Las superficies, el mapeo MIDI y los botones de la tira pasan por
   `enlaceArrastra` y `enlaceConmutar`; una orden del agente, no —manda sobre
   cada canal por su nombre y un enlace le movería los que ya ha puesto—.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { enlaceOyente, enlaceGrupo, enlaceArrastra, enlaceConmutar, enlaceSeleccion, enlaceMarca, enlaceLimpiar, enlaceSacar, nuevoEnlace, itemsEnlace });
Object.defineProperties(globalThis, { ENLACE_SUSP: { get: () => ENLACE_SUSP, set: v => { ENLACE_SUSP = v; }, enumerable: true, configurable: true }, enlaceLetra: { get: () => enlaceLetra, enumerable: true, configurable: true } });
let ENLACE_SUSP = false;
function enlaceOyente(doc) {
  doc.addEventListener('pointerdown', e => { ENLACE_SUSP = !!e.altKey; }, true);
}
/* Las pistas que se mueven con `t` en este control por su grupo de mezcla, o
   null. `campo`: vol, pan, mute, solo, arm o sel (los envíos no se enlazan). */
function enlaceGrupo(t, campo) {
  if (!t || !campo || ENLACE_SUSP) return null;
  if (typeof MCP !== 'undefined' && MCP && MCP.ordenActual) return null;
  const g = enlaceDe(t);
  if (!g || !g.on || !g.que[campo]) return null;
  const ps = enlacePistas(g);
  return ps.length > 1 && ps.includes(t) ? ps : null;
}
/* Tras mover `campo` de `c` desde `antes` por fuera de la tira —una
   superficie, un mando mapeado—: las demás pistas del grupo, lo mismo en
   relativo. */
function enlaceArrastra(c, campo, antes, lo, hi) {
  const ps = enlaceGrupo(c, campo); if (!ps) return;
  const d = (+c[campo] || 0) - (+antes || 0);
  if (!d) return;
  ps.forEach(x => {
    if (x === c) return;
    const v = clamp((+x[campo] || 0) + d, lo, hi);
    arecToca(x, campo, () => { x[campo] = v; });
    multiRefrescar(x, campo, -1);
  });
}
function enlaceConmutar(c, campo, valor) {
  const ps = enlaceGrupo(c, campo); if (!ps) return;
  ps.forEach(x => { if (x !== c) x[campo] = valor; });
}
/* Elegir una pista de un grupo con «Selección» enlazada elige todas. */
function enlaceSeleccion(t) {
  const ps = enlaceGrupo(t, 'sel'); if (!ps) return;
  V.pistasSel = new Set(ps.map(x => x.id));
  renderHeads(); renderLanes(); renderMixer();
  $('#dTitle').textContent = ps.length + ' ' + T('pistas');
}
const enlaceLetra = g => String.fromCharCode(97 + Math.max(0, (P.enlaces || []).indexOf(g)) % 26);
/* RETARDO DE PISTA: sus textos (el resto, delante de la PDC). */
Object.assign(EN, {
  'Retardo de pista': 'Track delay', 'Hecho': 'Done',
  'Más tarde con valores positivos y antes con negativos. Sirve para cuadrar un aparato externo o un sonido que llega tarde.':
    'Later with positive values and earlier with negative ones. Use it to line up an external device or a sound that arrives late.'
});
Object.assign(CATALA, {
  'Retardo de pista': 'Retard de pista', 'Hecho': 'Fet',
  'Más tarde con valores positivos y antes con negativos. Sirve para cuadrar un aparato externo o un sonido que llega tarde.':
    'Més tard amb valors positius i abans amb negatius. Serveix per quadrar un aparell extern o un so que arriba tard.'
});
/* CARRIL DE TOMAS: sus textos. */
Object.assign(EN, {
  'Esa toma no tiene nada en ese tramo': 'That take has nothing in that stretch',
  'Elige un clip con tomas, o marca un tramo encima': 'Select a clip with takes, or mark a stretch over it',
  'Escuchar esta toma en todo el montaje (otra vez, vuelve al montaje)': 'Listen to this take across the whole comp (again: back to the comp)',
  'Clic: esta toma en el trozo · arrastrar: esta toma en ese tramo · ⌥↑/↓ cambia de toma': 'Click: this take in that piece · drag: this take in that stretch · ⌥↑/↓ changes take',
  'Arrastra para mover la junta entre las dos tomas': 'Drag to move the join between the two takes',
  'Pasada': 'Pass', 'clic: el carril de tomas (T)': 'click: the takes lane (T)',
  'debajo de la pista, en su carril: arrastra sobre una para elegir ese tramo': 'below the track, in its lane: drag over one to pick that stretch',
  'Toma anterior / siguiente en lo elegido': 'Previous / next take in the selection',
  'Ese clip no tiene tomas · se crean grabando con el bucle puesto, o grabando encima': 'That clip has no takes · they come from recording with the loop on, or recording over it'
});
Object.assign(CATALA, {
  'Esa toma no tiene nada en ese tramo': 'Aquesta presa no té res en aquest tram',
  'Elige un clip con tomas, o marca un tramo encima': 'Tria un clip amb preses, o marca un tram al damunt',
  'Escuchar esta toma en todo el montaje (otra vez, vuelve al montaje)': 'Escoltar aquesta presa en tot el muntatge (un altre cop, torna al muntatge)',
  'Clic: esta toma en el trozo · arrastrar: esta toma en ese tramo · ⌥↑/↓ cambia de toma': 'Clic: aquesta presa en el tros · arrossegar: aquesta presa en aquest tram · ⌥↑/↓ canvia de presa',
  'Arrastra para mover la junta entre las dos tomas': 'Arrossega per moure la junta entre les dues preses',
  'Pasada': 'Passada', 'clic: el carril de tomas (T)': 'clic: el carril de preses (T)',
  'debajo de la pista, en su carril: arrastra sobre una para elegir ese tramo': 'sota la pista, al seu carril: arrossega damunt d\'una per triar aquest tram',
  'Toma anterior / siguiente en lo elegido': 'Presa anterior / següent en el que has triat',
  'Ese clip no tiene tomas · se crean grabando con el bucle puesto, o grabando encima': 'Aquest clip no té preses · es creen gravant amb el bucle posat, o gravant-hi al damunt'
});
/* La marca en la cabecera y en la tira: la letra del grupo en su color, tenue
   si está suspendido. */
function enlaceMarca(t) {
  const g = enlaceDe(t); if (!g) return null;
  const m = el('span', 'enl' + (g.on ? '' : ' off'));
  m.textContent = enlaceLetra(g);
  m.style.setProperty('--ec', colPista(g.color));
  m.title = T('Grupo de mezcla') + ' «' + g.name + '»' + (g.on ? '' : ' · ' + T('suspendido'));
  m.setAttribute('translate', 'no');
  return m;
}
function enlaceLimpiar() {
  P.enlaces = (P.enlaces || []).filter(g => enlacePistas(g).length > 1);
}
function enlaceSacar(t) {
  (P.enlaces || []).forEach(g => { g.miembros = g.miembros.filter(id => id !== t.id); });
}
function nuevoEnlace(pistas) {
  pistas = pistas.filter(t => P.tracks.includes(t));
  if (pistas.length < 2) { toast(T('Un grupo de mezcla necesita dos pistas como mínimo')); return null; }
  H.push();
  P.enlaces = P.enlaces || [];
  pistas.forEach(enlaceSacar);
  const i = P.enlaces.length;
  const g = newEnlace(T('Grupo de mezcla') + ' ' + String.fromCharCode(65 + i % 26), i, pistas.map(t => t.id));
  P.enlaces.push(g);
  enlaceLimpiar();
  renderAll();
  toast(T('Grupo de mezcla «{x}» · ⌥ al mover un control lo suspende').replace('{x}', g.name), 4500);
  return g;
}
/* Meter o sacar pistas de un grupo: si todas están, salen; si no, entran
   (y salen del que tuvieran). Un grupo que se queda con una pista se deshace. */
function enlaceMeter(pistas, g) {
  H.push();
  const todas = pistas.every(t => g.miembros.includes(t.id));
  if (todas) g.miembros = g.miembros.filter(id => !pistas.some(t => t.id === id));
  else pistas.forEach(t => { enlaceSacar(t); g.miembros.push(t.id); });
  enlaceLimpiar();
  renderAll();
}
function itemsEnlace(sel) {
  const it = (P.enlaces || []).map(g => {
    const n = sel.filter(t => g.miembros.includes(t.id)).length;
    return [vcaPunto(g.color) + enlaceLetra(g) + ' · ' + mcpEsc(g.name) + (n === sel.length ? '  ✓' : n ? '  –' : ''), () => enlaceMeter(sel, g), null, null, 1];
  });
  if (it.length) it.push('-');
  if (sel.length > 1) it.push([T('Nuevo grupo de mezcla con estas pistas'), () => nuevoEnlace(sel), null, null, 1]);
  const g = sel.length === 1 ? enlaceDe(sel[0]) : null;
  if (g) {
    it.push([T(g.on ? 'Suspender' : 'Reanudar') + ' «' + mcpEsc(g.name) + '»', () => { H.push(); g.on = !g.on; renderAll(); }, null, null, 1]);
    it.push([T('Ajustes de') + ' «' + mcpEsc(g.name) + '»…', () => enlaceDialogo(g), null, null, 1]);
  }
  if (!it.length) it.push(T('Selecciona dos pistas o más para crear uno'));
  return it;
}
/* Nombre, qué se enlaza, activo, y deshacerlo. */
function enlaceDialogo(g) {
  const cas = ENLACE_QUE.map(k => `<label class="enlq"><input type="checkbox" data-k="${k}"${g.que[k] ? ' checked' : ''}> ${T(ENLACE_QUE_NOM[k])}</label>`).join('');
  const m = modal(T('Grupo de mezcla') + ' ' + enlaceLetra(g),
    `<p><label>${T('Nombre')} <input class="enlnom" translate="no"></label></p>
     <p>${T('Qué se mueve con todas sus pistas')}:</p><div class="enlqs">${cas}</div>
     <p><label class="enlq"><input type="checkbox" class="enlon"${g.on ? ' checked' : ''}> ${T('Activo')}</label></p>
     <p class="enlms" translate="no"></p>`,
    [['Aceptar', mm => {
      H.push();
      g.name = mm.querySelector('.enlnom').value.trim() || g.name;
      mm.querySelectorAll('[data-k]').forEach(c => { g.que[c.dataset.k] = c.checked; });
      g.on = mm.querySelector('.enlon').checked;
      closeModal(); renderAll();
    }, true],
    ['Deshacer el grupo', () => { H.push(); P.enlaces.splice(P.enlaces.indexOf(g), 1); closeModal(); renderAll(); }]]);
  m.querySelector('.enlnom').value = g.name;
  m.querySelector('.enlms').textContent = enlacePistas(g).map(t => t.name).join(' · ');
}

})(); // ── fin de los nombres propios
