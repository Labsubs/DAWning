/* ============================================================================
   DRAMMAR · UN CLIP A UN PAD
   Pedido por Lord Labsubs el 12-oct-2026: «lanzar clips de audio desde la
   vista Lanzador o incluso desde Arreglo sobre los pads o sobre la ventana de
   muestra de Drammar y que se asignen a ese pad».

   DÓNDE SE SUELTA. En un pad o en la sección MUESTRA, que es del pad elegido.
   El panel marca su caja con `data-dr` —el id del instrumento— y la sección
   con `data-dr-muestra`, y deja dos asas: `_drSel()`, el pad elegido, y
   `_drVer(n)`, repintar con ese pad. Del LANZADOR el clip llega por el
   arrastre HTML5 de sus huecos (`{"k":"lzclip"}` y `LZ_ARRASTRE`), el mismo
   que lo lleva a otro hueco; del ARREGLO, por el arrastre de los clips, que es
   de punteros (`attachClip`): al soltar se mira qué hay debajo (`drDianaEn`).

   QUÉ ENTRA. El clip COMO SUENA: el tramo del archivo que lee, con su flux, su
   ganancia, su transposición y sus fundidos, renderizado solo en su pista, sin
   la cadena y antes del fader —el modo crudo de `renderRango`, que trabaja
   sobre una copia del proyecto y no toca lo que suena; es lo que hace
   Ripper—. En bucle, hasta el final de la primera vuelta (`lzPrimera`): más
   serían copias de lo mismo en el pad. A la frecuencia del contexto, como
   Consolidar, para no remuestrear. Y si el clip lee el archivo ENTERO tal cual
   (`drClipLeeEntero`), el pad se queda con ese archivo: no se fabrica otro.

   EL PANEL NO SE VA. Pulsar un clip del Arreglo elige su pista y abre su
   editor abajo, y con eso los pads desaparecían en cuanto se empezaba a
   arrastrar. Con un Drammar a la vista (`drDianasALaVista`) las dos cosas
   esperan a soltar, y si se suelta en un pad no pasan. Mientras está encima
   de un pad, el clip vuelve a su sitio: lo que va a un pad no se mueve, y el
   arrastre no deja paso de deshacer —el del pad es el único—.
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { drPonerMuestra, drPonerEnPad, drMuestraDeClip, drSoltarClip, drDianaEn, drMarcarDiana, drDianasALaVista, fmdPanel });
Object.defineProperties(globalThis, { drNombreGM: { get: () => drNombreGM, enumerable: true, configurable: true }, FMD_PARAMS: { get: () => FMD_PARAMS, enumerable: true, configurable: true }, FMD_MACROS: { get: () => FMD_MACROS, enumerable: true, configurable: true }, fmdAcorde: { get: () => fmdAcorde, enumerable: true, configurable: true } });
/* LA ÚNICA PUERTA para poner una muestra propia en un pad —soltarla encima,
   el botón de cargar o un clip—. La afinación vuelve a 0: la que trae el pad
   es la del KIT, que usa el mismo tom en seis pads y los distingue
   afinándolos, y con una muestra propia sólo servía para transportarla sin
   pedirlo. Con capas, la muestra va a la última, que es la que se ve. */
function drPonerMuestra(pd, id, nom) {
  pd.src = { k: 'buf', id }; pd.nom = nom; pd.pitch = 0;
  if (pd.capas && pd.capas.length) pd.capas[pd.capas.length - 1].src = { k: 'buf', id };
}
const drNombreGM = n => (GM_DRUMS.find(x => x[0] === n) || [0, 'Pad ' + n])[1];
/* La muestra `id` al pad `nota` del Drammar `devId`, con su paso de deshacer,
   y su panel repintado si está a la vista. Se busca por id y no se guarda el
   objeto: entre soltar un clip y tener su muestra hay un render, y un deshacer
   en medio cambia el proyecto entero. */
function drPonerEnPad(devId, nota, id, nom) {
  const t = P.tracks.find(x => x.inst && x.inst.type === 'drammar' && x.inst.id === devId);
  if (!t || !BUFFERS.has(id) || !(nota >= 35 && nota <= 81)) return false;
  const pads = t.inst.params.pads;
  nom = nom || BUFNAMES.get(id) || 'muestra';
  H.push();
  drPonerMuestra(pads[nota] || (pads[nota] = drammarPad(nota)), id, nom);
  const h = E && E.nodes.get(t.id);
  if (h && h.inst) h.inst.set('pads', pads);
  V.drPad = nota;
  const w = [...document.querySelectorAll('.dr[data-dr]')].find(x => x.dataset.dr === devId);
  if (w && w._drVer) w._drVer(nota);
  toast(nom + ' → pad ' + nota + ' (' + T(drNombreGM(nota)) + ')');
  return true;
}
/* ¿Lee el clip el archivo ENTERO tal cual? Entonces suena igual que el
   archivo, y el pad toca el archivo. `inicio` es dónde suena —en el Lanzador,
   el pulso 0—: sin flux, lo que dura un pulso lo dice el mapa de tempo de ahí. */
function drClipLeeEntero(c, fuente, vuelta, inicio) {
  if ((c.offset || 0) > 1e-6 || bucIni(c) > 1e-9 || c.gain || c.transpose || c.fin > 1e-6 || c.fout > 1e-6 || warpMarcas(c)) return false;
  if (c.warp && Math.abs(tempoEn(inicio) / (c.clipBpm || P.bpm || 120) - 1) > 1e-4) return false;
  return segFuente(c, 0, vuelta, inicio) >= fuente.duration - 1e-3;
}
/* La muestra de un clip: { id, nom }, o null si no hay nada que poner. */
async function drMuestraDeClip(c, t, lz) {
  const fuente = BUFFERS.get(c.bufId);
  const vuelta = lzPrimera(c);
  if (!fuente || !(vuelta > 0)) return null;
  const inicio = lz ? 0 : (c.start || 0);
  const nom = c.name || BUFNAMES.get(c.bufId) || t.name || 'clip';
  if (drClipLeeEntero(c, fuente, vuelta, inicio)) return { id: c.bufId, nom: BUFNAMES.get(c.bufId) || nom };
  toast('Preparando el clip para el pad…');
  const copia = Object.assign({}, c, { id: uid('c'), start: inicio, len: vuelta, mute: false });
  const buf = await renderRango(ctx.sampleRate, inicio, inicio + vuelta, 0, t, null, null, { clips: [copia], chain: [], slots: [] });
  let pico = 0;
  for (let k = 0; k < buf.numberOfChannels; k++) {
    const d = buf.getChannelData(k);
    for (let i = 0; i < d.length; i++) { const a = d[i] < 0 ? -d[i] : d[i]; if (a > pico) pico = a; }
  }
  if (pico < 1e-5) { toast('Ese clip no suena: no hay nada que poner en el pad'); return null; }
  return { id: addBuffer(buf, nom), nom };
}
/* Un clip al pad `nota`: `lz` si viene del Lanzador. */
async function drSoltarClip(devId, nota, c, t, lz) {
  if (!c || !t || !clipsDeAudio(t) || !c.bufId) { toast('A un pad sólo van clips de audio'); return false; }
  let r = null;
  try { r = await drMuestraDeClip(c, t, lz); }
  catch (e) { toast(T('No se pudo preparar el clip: ') + (e && e.message || e), 6000); return false; }
  return r ? drPonerEnPad(devId, nota, r.id, r.nom) : false;
}
/* La diana bajo el puntero: { w, el, nota } —un pad, o MUESTRA con el pad
   elegido— o null. */
function drDianaEn(x, y) {
  const e = document.elementFromPoint(x, y);
  const w = e && e.closest ? e.closest('.dr[data-dr]') : null;
  if (!w || !w._drSel) return null;
  const p = e.closest('.pad[data-nota]');
  if (p && w.contains(p)) { const n = +p.dataset.nota; return n >= 35 && n <= 81 ? { w, el: p, nota: n } : null; }
  const m = e.closest('[data-dr-muestra]');
  return m && w.contains(m) ? { w, el: m, nota: w._drSel() } : null;
}
/* La marca de la diana mientras se arrastra: la misma `.drop` que pone un
   arrastre HTML5. */
let DR_DIANA = null;
function drMarcarDiana(dn) {
  const x = dn ? dn.el : null;
  if (DR_DIANA && DR_DIANA !== x) DR_DIANA.classList.remove('drop');
  if (x) x.classList.add('drop');
  DR_DIANA = x;
}
/* ¿Hay pads de Drammar a la vista? Se pregunta al documento qué hay en el
   centro de cada pad: un panel plegado o tapado no cuenta. */
function drDianasALaVista() {
  return [...document.querySelectorAll('.dr[data-dr] .pad[data-nota]')].some(p => {
    const r = p.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const e = document.elementFromPoint(x, y);
    return !!e && (e === p || p.contains(e));
  });
}

/* ============================ FMDRUMS ============================ */
const FMD_PARAMS = [
  /* La máquina no tiene mando redondo —es el botón grande de la sección— pero
     sí es un parámetro del pad, y automatizarla es cambiar de motor a mitad de
     tema. Sale de la lista de mandos que dibuja el panel, así que el panel no
     la dibuja y la automatización sí la ve. */
  { k: 'maq', n: 'Máquina', min: 0, max: FMD_MAQ.length - 1, d: 0, step: 1, sw: FMD_MAQ },
  { k: 'ton', n: 'Tono', min: -36, max: 36, d: 0, step: 1, u: ' st' },
  { k: 'cai', n: 'Caída', min: 0.02, max: 4, d: 0.35, u: ' s', log: 1 },
  { k: 'tim', n: 'Timbre', min: 0, max: 100, d: 50, u: ' %' },
  { k: 'frm', n: 'Forma', min: 0, max: 100, d: 40, u: ' %' },
  { k: 'bar', n: 'Barrido', min: -100, max: 100, d: 30, u: ' %' },
  { k: 'con', n: 'Contorno', min: 0, max: 100, d: 40, u: ' %' },
  { k: 'peg', n: 'Pegada', min: 0, max: 100, d: 25, u: ' %' },
  { k: 'niv', n: 'Nivel', min: -30, max: 12, d: 0, u: ' dB' },
  { k: 'pan', n: 'Pan', min: -1, max: 1, d: 0 },
  { k: 'vsens', n: 'Sens. vel.', min: 0, max: 1, d: 1 },
  { k: 'choke', n: 'Choke', min: 0, max: 4, d: 0, step: 1, off: 0 },
  /* El filtro del pad, con su envolvente de ataque y caída. Los nombres
     largos son los del carril de automatización, donde conviven con la Caída
     del golpe; en el panel van los cortos. */
  { k: 'fti', n: 'Filtro', min: 0, max: FMD_FILTROS.length - 1, d: 0, step: 1, sw: FMD_FILTROS },
  { k: 'fco', n: 'Corte', min: 20, max: 20000, d: 1200, u: ' Hz', log: 1 },
  { k: 'fre', n: 'Resonancia', min: 0, max: 100, d: 20, u: ' %' },
  { k: 'fen', n: 'Envolvente del filtro', corto: 'Envolvente', min: -100, max: 100, d: 50, u: ' %' },
  { k: 'fat', n: 'Ataque del filtro', corto: 'Ataque', min: 0.5, max: 1000, d: 2, u: ' ms', log: 1 },
  { k: 'fde', n: 'Caída del filtro', corto: 'Caída', min: 5, max: 4000, d: 250, u: ' ms', log: 1 }
];
/* Qué hace cada macro en cada máquina. Los rótulos de los mandos NO cambian
   —un mando que se llama distinto según el modo es un mando que hay que volver
   a aprender cada vez— pero debajo se dice a qué apunta aquí, que es la mitad
   de lo que hace falta saber para usar un Model:Cycles. */
const FMD_MACROS = [
  ['caída del barrido', 'realimentación', 'barrido de altura', 'curva de la caída'],
  ['cuerpo ↔ ruido', 'color del ruido', 'barrido de altura', 'ruido contra cuerpo'],
  ['inarmonicidad', 'realimentación', 'barrido de altura', 'curva de la caída'],
  ['modos de la membrana', 'realimentación', 'barrido de altura', 'curva de la caída'],
  ['caída del brillo', 'realimentación', 'barrido de altura', 'curva de la caída'],
  ['brillo', 'acorde', 'barrido de altura', 'desafinación']
];
/* El acorde que elige el Forma en ACORDE: ocho tramos iguales del mando, con
   la tabla de Modulor (`MDL_ACORDES` en el worklet, `MDL_ACORDES_N` aquí). */
const fmdAcorde = frm => Math.max(0, Math.min(7, Math.floor((frm || 0) / 100 * 8)));

function fmdPanel(dev, apply) {
  const wrap = el('div', 'dr fmd');
  const pads = dev.params.pads;
  let sel = V.fmdPad;
  if (sel === undefined || fmdIndice(sel) < 0) sel = FMD_NOTA0;
  /* Un pad de un proyecto de antes no trae el filtro: se le ponen los
     valores de fábrica que le falten —el motor hace lo mismo al recibirlos—,
     y así ningún mando nace en undefined. */
  const padOf = n => {
    const pd = pads[n] || (pads[n] = fmdPad(fmdIndice(n)));
    const fab = fmdPad(fmdIndice(n));
    for (const k of ['fti', 'fco', 'fre', 'fen', 'fat', 'fde']) if (pd[k] == null) pd[k] = fab[k];
    return pd;
  };
  const maqDe = pd => Math.round(pd.maq || 0) % FMD_MAQ.length;
  const filDe = pd => Math.round(pd.fti || 0) % FMD_FILTROS.length;

  const sect = title => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', title)); return s; };
  const push = () => H.push();
  const commit = () => { apply('pads', pads); };

  // ---- rejilla de pads ----
  const s1 = sect('PADS');
  const grid = el('div', 'grid');
  const info = el('div', 'info');
  const drawGrid = () => {
    grid.innerHTML = '';
    const auxes = dauxDeInst(dev);
    // dos columnas de cuatro, y abajo las notas más graves, como en un rack
    for (let r = 3; r >= 0; r--) for (let c = 0; c < 2; c++) {
      const note = FMD_NOTA0 + r * 2 + c;
      const pd = padOf(note);
      const p = el('div', 'pad' + (note === sel ? ' sel' : ''));
      p.dataset.nota = note;
      p.innerHTML = `<div class="pn">${T(FMD_MAQ[maqDe(pd)])}</div><div class="pl">${T(pd.nom)}</div>`;
      p.title = `${T(pd.nom)} · ${T(FMD_MAQ[maqDe(pd)])} · ${T('nota MIDI')} ${note}`;
      dauxMarcarPad(p, auxes.get(fmdIndice(note)));
      p.onclick = () => {
        sel = note; V.fmdPad = note; drawGrid(); drawEditor();
        const inst = instConPads('fmdrums', dev); if (inst && inst.preview) inst.preview(note);
      };
      grid.appendChild(p);
    }
  };
  s1.append(grid, info);
  wrap.appendChild(s1);

  // ---- máquina y afinación ----
  const s2 = sect('MÁQUINA');
  const maqBtn = el('button', 'sw');
  const renBtn = el('button', 'sw mini', 'Nombre…');
  const filaM = el('div', 'eucrow'); filaM.append(maqBtn, renBtn);
  const kr1 = el('div', 'row');
  s2.append(filaM, kr1);
  wrap.appendChild(s2);

  // ---- los cuatro macros y la pegada ----
  const s3 = sect('MACROS');
  const kr2 = el('div', 'row'), kr3 = el('div', 'row');
  const macroTx = el('div', 'info');
  s3.append(kr2, kr3, macroTx);
  wrap.appendChild(s3);

  // ---- el filtro del pad, con su envolvente de ataque y caída ----
  const s5 = sect('FILTRO');
  const filBtn = el('button', 'sw');
  const filaF = el('div', 'eucrow'); filaF.append(filBtn);
  const kr6 = el('div', 'row'), kr7 = el('div', 'row');
  s5.append(filaF, kr6, kr7);
  wrap.appendChild(s5);

  // ---- salida del pad ----
  const s4 = sect('SALIDA');
  const kr4 = el('div', 'row'), kr5 = el('div', 'row');
  s4.append(kr4, kr5);
  wrap.appendChild(s4);

  const K = (host, key) => {
    const def = FMD_PARAMS.find(x => x.k === key);
    const pd = padOf(sel);
    /* El rótulo del mando es el corto —Ataque, Caída— y el largo —Ataque del
       filtro— se queda para lo que se lee fuera del panel. */
    const vis = def.corto ? { n: def.corto, aria: def.n } : {};
    host.appendChild(makeKnob(Object.assign({}, def, vis, { size: 34, mapDest: mapDestPad(dev, sel, key) }),
      pd[key] != null ? pd[key] : def.d, v => { pd[key] = v; commit(); if (key === 'frm') drawMacros(); }, push));
  };
  let drawMacros = () => { };

  function drawEditor() {
    const pd = padOf(sel);
    const m = maqDe(pd);
    info.textContent = `${T(pd.nom)} · ${T('nota')} ${sel} · ${T(FMD_MAQ[m])}`;
    maqBtn.textContent = T(FMD_MAQ[m]);
    maqBtn.classList.add('on');
    [kr1, kr2, kr3, kr4, kr5, kr6, kr7].forEach(r => r.innerHTML = '');
    ['ton', 'cai'].forEach(k => K(kr1, k));
    ['tim', 'frm', 'bar'].forEach(k => K(kr2, k));
    ['con', 'peg'].forEach(k => K(kr3, k));
    /* El rótulo corto sale del NOMBRE del mando, traducido —TIM, FOR, BAR y
       CON en castellano; TIM, SHA, SWE y CON en inglés—, y lo que hace cada
       macro pasa por T(): las claves estaban y la línea no las usaba. */
    drawMacros = () => {
      const pd = padOf(sel), m = maqDe(pd);
      /* En ACORDE, el Forma dice además QUÉ acorde ha elegido. Se repinta al
         mover el Forma sin rehacer los mandos: rehacerlos a mitad de un
         arrastre dejaría la mano agarrando un nodo muerto. */
      macroTx.innerHTML = ['tim', 'frm', 'bar', 'con']
        .map((k, i) => `${T(FMD_PARAMS.find(x => x.k === k).n).slice(0, 3).toUpperCase()} · ${T(FMD_MACROS[m][i])}`
          + (m === 5 && k === 'frm' ? ' · ' + T(MDL_ACORDES_N[fmdAcorde(pd.frm)]) : '')).join('<br>');
    };
    drawMacros();
    const f = filDe(pd);
    filBtn.textContent = T(FMD_FILTROS[f]);
    filBtn.classList.toggle('on', f > 0);
    ['fco', 'fre'].forEach(k => K(kr6, k));
    ['fen', 'fat', 'fde'].forEach(k => K(kr7, k));
    /* Los dos botones también siguen a su carril y llevan la marca ámbar: ver
       LOS CONTROLES SIGUEN A LA AUTOMATIZACIÓN. Se vuelven a registrar en cada
       pintado porque el pad elegido cambia y, con él, el destino. */
    autoVerRegistrar(maqBtn, mapDestPad(dev, sel, 'maq'),
      v => { const t = T(FMD_MAQ[Math.round(v) % FMD_MAQ.length]); if (maqBtn.textContent !== t) maqBtn.textContent = t; });
    autoVerRegistrar(filBtn, mapDestPad(dev, sel, 'fti'), v => {
      const i = Math.round(v) % FMD_FILTROS.length, t = T(FMD_FILTROS[i]);
      if (filBtn.textContent !== t) filBtn.textContent = t;
      filBtn.classList.toggle('on', i > 0);
    });
    ['niv', 'pan', 'vsens'].forEach(k => K(kr4, k));
    K(kr5, 'choke');
    /* Volumen general del instrumento: no tiene panel propio, así que vive
       junto a los niveles del pad. Mismo apaño que en Drammar. */
    kr5.appendChild(makeKnob(
      Object.assign({}, INSTS.fmdrums.p.find(x => x.k === 'vol'), { size: 32 }),
      dev.params.vol, v => { dev.params.vol = v; apply('vol', v); }, push));
  }

  maqBtn.onclick = () => {
    push(); const pd = padOf(sel);
    pd.maq = (maqDe(pd) + 1) % FMD_MAQ.length;
    commit(); drawGrid(); drawEditor();
  };
  restaurable(maqBtn, () => fmdPad(fmdIndice(sel)).maq,
    v => { padOf(sel).maq = v; commit(); drawGrid(); drawEditor(); }, 1);
  filBtn.onclick = () => {
    push(); const pd = padOf(sel);
    pd.fti = (filDe(pd) + 1) % FMD_FILTROS.length;
    commit(); drawEditor();
  };
  restaurable(filBtn, () => fmdPad(fmdIndice(sel)).fti,
    v => { padOf(sel).fti = v; commit(); drawEditor(); }, 1);
  renBtn.onclick = async () => {
    const pd = padOf(sel);
    const n = await pedirTexto(T('Nombre del pad') + ' ' + sel + ':', pd.nom);
    if (n === null) return;
    push(); pd.nom = (n.trim() || pd.nom).slice(0, 14);
    commit(); drawGrid(); drawEditor();
  };

  drawGrid();
  drawEditor();
  PANEL_DRAW.push(padLuces('fmdrums', grid, n => { const i = fmdIndice(n); return i < 0 ? null : FMD_NOTA0 + i; }));
  return wrap;
}

})(); // ── fin de los nombres propios
