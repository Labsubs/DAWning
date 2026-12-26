/* ============================ PEAKDRUMS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pkdPanel });
Object.defineProperties(globalThis, { PKD_PARAMS: { get: () => PKD_PARAMS, enumerable: true, configurable: true }, PKD_GRUPOS: { get: () => PKD_GRUPOS, enumerable: true, configurable: true }, PKD_FMT: { get: () => PKD_FMT, enumerable: true, configurable: true } });
/* Los mandos de un pad, para la automatización y para el panel. Los cuatro
   del modelo se llaman aquí «Mando 1» a «Mando 4» porque un carril sigue al
   PAD y no al modelo: si el pad cambia de modelo, el carril mueve el mando que
   ocupa ese sitio. En el panel cada uno lleva el nombre que tiene en su modelo. */
const PKD_PARAMS = [
  { k: 'mod', n: 'Modelo', min: 0, max: PKD_MODELOS.length - 1, d: 0, step: 1, sw: PKD_MODELOS.map(m => m.nom) },
  { k: 'p0', n: 'Mando 1', min: 0, max: 65535, d: 32768 },
  { k: 'p1', n: 'Mando 2', min: 0, max: 65535, d: 32768 },
  { k: 'p2', n: 'Mando 3', min: 0, max: 65535, d: 32768 },
  { k: 'p3', n: 'Mando 4', min: 0, max: 65535, d: 32768 },
  { k: 'niv', n: 'Nivel', min: -30, max: 12, d: 0, u: ' dB' },
  { k: 'pan', n: 'Pan', min: -1, max: 1, d: 0 },
  { k: 'vsens', n: 'Sens. vel.', min: 0, max: 1, d: 1 },
  { k: 'choke', n: 'Choke', min: 0, max: 4, d: 0, step: 1, off: 0 }
];
/* Los trece, agrupados por lo que son en el desplegable. El orden de dentro
   de cada grupo es el de la lista, que es el de BouncingGrooves. */
const PKD_GRUPOS = [
  ['Bombos', ['bd', 'bd909', 'rbd', 'fmb']],
  ['Cajas y palmas', ['sd', 'rsd', 'fms', 'rim909', 'clap']],
  ['Platos', ['hh', 'oh', 'ride909']],
  ['Toms', ['tom808']]
];
/* Cómo se LEE cada mando, sacado de BouncingGrooves (`DMC_FMT`) con las
   palabras por el diccionario. Las fórmulas son las de `PKDM`, las mismas con
   las que suena el motor. */
const pkdSeg = s => s < 1 ? (s * 1000 < 10 ? (s * 1000).toFixed(1) : Math.round(s * 1000)) + ' ms' : s.toFixed(2) + ' s';
const pkdHz = h => h >= 1000 ? (h / 1000).toFixed(2) + ' kHz' : Math.round(h) + ' Hz';
const PKD_FMT = {
  pct: p => Math.round(p / 655.35) + ' %',
  bi: p => { const v = Math.round((p - 32768) / 327.67); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' %'; },
  hhz: p => pkdHz(PKDM.hhFiltroHz(p)),
  b9hz: p => PKDM.bd9Tono(p).toFixed(1) + ' Hz',
  b9bar: p => { const r = PKDM.bd9Barrido(p); return r < 1.02 ? T('sin barrido') : '×' + r.toFixed(2); },
  chz: p => pkdHz(PKDM.clapHz(p)),
  cman: p => { const n = PKDM.clapManos(p); return n + ' ' + T(n === 1 ? 'mano' : 'manos'); },
  csep: p => pkdSeg(PKDM.clapSep(p)),
  cdec: p => pkdSeg(PKDM.clapDec(p)),
  t8hz: p => PKDM.t8Tono(p).toFixed(1) + ' Hz',
  t8bar: p => { const r = PKDM.t8Barrido(p); return r < 1.02 ? T('sin barrido') : '×' + r.toFixed(2); },
  r9hz: p => pkdHz(PKDM.r9Tono(p)),
  r9f: p => pkdHz(PKDM.r9Filtro(p)),
  rd9t: p => { const r = PKDM.rd9Tono(p); return r < 0.995 ? '÷' + (1 / r).toFixed(2) : r > 1.005 ? '×' + r.toFixed(2) : T('de fábrica'); }
};

function pkdPanel(dev, apply) {
  const wrap = el('div', 'dr fmd pkd');
  const pads = dev.params.pads;
  let sel = V.pkdPad;
  if (sel === undefined || pkdIndice(sel) < 0) sel = PKD_NOTA0;
  const padOf = n => pads[n] || (pads[n] = pkdPad(pkdIndice(n)));
  const modDe = pd => clamp(Math.round(pd.mod || 0), 0, PKD_MODELOS.length - 1);

  const sect = title => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', title)); return s; };
  const push = () => H.push();
  const commit = () => { apply('pads', pads); };

  // ---- rejilla de pads ----
  const s1 = sect('PADS');
  const grid = el('div', 'grid');
  const info = el('div', 'info');
  const drawGrid = () => {
    grid.innerHTML = '';
    // tres columnas de cuatro, y abajo las notas más graves, como FMDrums
    for (let r = 3; r >= 0; r--) for (let c = 0; c < 3; c++) {
      const note = PKD_NOTA0 + r * 3 + c;
      const pd = padOf(note), m = PKD_MODELOS[modDe(pd)];
      const aux = dauxDeInst(dev).get(pkdIndice(note));
      const p = el('div', 'pad' + (note === sel ? ' sel' : ''));
      p.dataset.nota = note;
      /* Arriba el modelo y abajo el nombre, SÓLO si el pad se ha renombrado:
         de fábrica el nombre es el del modelo y saldría dos veces. */
      const pl = pd.nom !== m.nom ? pd.nom : '';
      const pn = el('div', 'pn'), pln = el('div', 'pl');
      pn.textContent = T(m.nom); pln.textContent = pl;   // un nombre escrito a mano no es marcado
      p.append(pn, pln);
      p.title = (pl ? pl + ' · ' : '') + `${T(m.nom)} · ${T('nota MIDI')} ${note}`;
      dauxMarcarPad(p, aux);
      p.onclick = () => {
        sel = note; V.pkdPad = note; drawGrid(); drawEditor();
        const inst = instConPads('peakdrums', dev); if (inst && inst.preview) inst.preview(note);
      };
      grid.appendChild(p);
    }
  };
  s1.append(grid, info);
  wrap.appendChild(s1);

  // ---- modelo ----
  /* Trece modelos no caben en un botón que da la vuelta: con más de diez la
     casa pone desplegable, agrupado. */
  const s2 = sect('MODELO');
  const modSel = el('select', 'mdl');
  modSel.style.cssText = 'width:132px';
  PKD_GRUPOS.forEach(([g, ids]) => {
    const og = el('optgroup'); og.label = T(g);
    ids.forEach(id => {
      const k = PKD_MODELOS.findIndex(m => m.id === id);
      const op = el('option', '', PKD_MODELOS[k].nom); op.value = k;
      og.appendChild(op);
    });
    modSel.appendChild(og);
  });
  modSel.title = T('Modelo');
  const renBtn = el('button', 'sw mini', 'Nombre…');
  const origen = el('div', 'info');
  s2.append(modSel, renBtn, origen);
  wrap.appendChild(s2);

  // ---- los cuatro mandos del modelo ----
  const s3 = sect('MANDOS');
  const kr1 = el('div', 'row'), kr2 = el('div', 'row');
  s3.append(kr1, kr2);
  wrap.appendChild(s3);

  // ---- salida del pad ----
  const s4 = sect('SALIDA');
  const kr4 = el('div', 'row'), kr5 = el('div', 'row');
  s4.append(kr4, kr5);
  wrap.appendChild(s4);

  const K = (host, key) => {
    const def = PKD_PARAMS.find(x => x.k === key);
    const pd = padOf(sel);
    host.appendChild(makeKnob(Object.assign({}, def, { size: 34, mapDest: mapDestPad(dev, sel, key) }),
      pd[key], v => { pd[key] = v; commit(); }, push));
  };
  /* Un mando del modelo: su nombre, su lectura y su valor de fábrica son los
     del modelo, y el doble clic vuelve a ése. Se redondea a entero porque es
     lo que lee el firmware: en BouncingGrooves el mando no tiene decimales. */
  const KM = (host, q) => {
    const pd = padOf(sel), m = PKD_MODELOS[modDe(pd)], k = 'p' + q;
    const def = Object.assign({}, PKD_PARAMS.find(x => x.k === k), {
      n: m.p[q], d: m.def[q], size: 34, format: PKD_FMT[m.f[q]] || PKD_FMT.pct,
      bipolar: m.f[q] === 'bi', mapDest: mapDestPad(dev, sel, k)
    });
    host.appendChild(makeKnob(def, pd[k], v => { pd[k] = Math.round(v); commit(); }, push));
  };

  function drawEditor() {
    const pd = padOf(sel), mi = modDe(pd), m = PKD_MODELOS[mi];
    info.textContent = (pd.nom !== m.nom ? pd.nom + ' · ' : '') + `${T(m.nom)} · ${T('nota')} ${sel}`;
    modSel.value = mi;
    origen.textContent = m.fn >= 0 ? 'Peaks · Dead Man’s Catch' : 'BasicBeat';
    [kr1, kr2, kr4, kr5].forEach(r => r.innerHTML = '');
    KM(kr1, 0); KM(kr1, 1); KM(kr2, 2); KM(kr2, 3);
    ['niv', 'pan', 'vsens'].forEach(k => K(kr4, k));
    K(kr5, 'choke');
    /* El volumen del instrumento, junto a los niveles del pad, como en FMDrums. */
    kr5.appendChild(makeKnob(
      Object.assign({}, INSTS.peakdrums.p.find(x => x.k === 'vol'), { size: 32 }),
      dev.params.vol, v => { dev.params.vol = v; apply('vol', v); }, push));
  }

  /* Cambiar de modelo devuelve los cuatro mandos a los de fábrica del modelo
     nuevo: el 40 % de un Clap no significa nada en un Ride. Y si el pad se
     seguía llamando como su modelo, pasa a llamarse como el nuevo; un nombre
     puesto a mano se respeta. */
  const ponerModelo = (pd, k) => {
    const antes = PKD_MODELOS[modDe(pd)];
    if (pd.nom === antes.nom) pd.nom = PKD_MODELOS[k].nom;
    pd.mod = k;
    Object.assign(pd, pkdMandos(k));
  };
  modSel.onpointerdown = () => push();
  modSel.onchange = () => {
    ponerModelo(padOf(sel), +modSel.value);
    commit(); drawGrid(); drawEditor();
    const inst = instConPads('peakdrums', dev); if (inst && inst.preview) inst.preview(sel);
  };
  restaurable(modSel, () => pkdPad(pkdIndice(sel)).mod,
    v => { push(); ponerModelo(padOf(sel), v); commit(); drawGrid(); drawEditor(); });
  renBtn.onclick = async () => {
    const pd = padOf(sel);
    const n = await pedirTexto(T('Nombre del pad') + ' ' + sel + ':', T(pd.nom));
    if (n === null) return;
    push(); pd.nom = (n.trim() || pd.nom).slice(0, 14);
    commit(); drawGrid(); drawEditor();
  };

  drawGrid();
  drawEditor();
  PANEL_DRAW.push(padLuces('peakdrums', grid, n => { const i = pkdIndice(n); return i < 0 ? null : PKD_NOTA0 + i; }));
  return wrap;
}

})(); // ── fin de los nombres propios
