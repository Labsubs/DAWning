/* ============================ SPSDRUMS ============================
   El panel de SPSDrums, calcado de PeakDrums: PADS en cuatro filas de cuatro,
   MÁQUINA en un desplegable agrupado por familia, los ocho MANDOS de la
   máquina con el nombre que les da el aparato, la PISTA de la Machinedrum, la
   SALIDA y el euclídeo. Y la ROM, que es lo único que no tiene ningún otro
   instrumento: la imagen del OS 1.63 del aparato, que pone el usuario y se
   queda en su ordenador (ver SPSDRUMS · LA ROM, aquí debajo).
   ================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { spsPanel });
Object.defineProperties(globalThis, { SPS_PARAMS: { get: () => SPS_PARAMS, enumerable: true, configurable: true } });
/* Los mandos de un pad, para la automatización y para el panel. Los ocho de
   la máquina se llaman «Mando 1» a «Mando 8» porque un carril sigue al PAD y
   no a la máquina —como en PeakDrums—: si el pad cambia de máquina, el carril
   mueve el mando que ocupa ese sitio. En el panel cada uno lleva el nombre que
   tiene en la suya. Los de la pista, con el nombre de la Machinedrum. Todos de
   0 a 127 y enteros, que es lo que manda el aparato. */
const spsPanFmt = v => { const d = Math.round(v) - 64; return d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '0'; };
const SPS_PARAMS = [
  { k: 'maq', n: 'Máquina', min: 0, max: SPS_MAQUINAS.length - 1, d: spsMaqIndice('TRX-BD'), step: 1, sw: SPS_MAQUINAS.map(m => m.id) },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(q => ({ k: 'p' + q, n: 'Mando ' + q, min: 0, max: 127, d: 64, step: 1 })),
  ...[['amd', 'AMD', 0], ['amf', 'AMF', 0], ['eqf', 'EQF', 64], ['eqg', 'EQG', 64], ['flf', 'FLTF', 0], ['flw', 'FLTW', 127],
    ['flq', 'FLTQ', 0], ['srr', 'SRR', 0], ['dst', 'DIST', 0], ['vol', 'VOL', 127], ['pan', 'PAN', 64], ['lev', 'LEV', 100]]
    .map(([k, n, d]) => Object.assign({ k, n, min: 0, max: 127, d, step: 1 }, k === 'pan' ? { format: spsPanFmt } : {})),
  { k: 'vsens', n: 'Sens. vel.', min: 0, max: 1, d: 1 },
  { k: 'choke', n: 'Choke', min: 0, max: 4, d: 0, step: 1, off: 0 }
];
/* La pista de la Machinedrum, repartida en filas. Los nueve mandos no caben en
   dos filas de cuatro sin pasar la sección por encima de los 234 px de Raids
   —tres filas de mandos sí caben—, así que van en el orden de la señal: la
   modulación de amplitud y el ecualizador, el filtro, y la reducción de
   muestreo con la distorsión. */
const SPS_PISTA_FILAS = [['amd', 'amf', 'eqf', 'eqg'], ['flf', 'flw', 'flq'], ['srr', 'dst']];

function spsPanel(dev, apply) {
  const wrap = el('div', 'dr sps');
  const pads = dev.params.pads;
  let sel = V.spsPad;
  if (sel === undefined || spsIndice(sel) < 0) sel = SPS_NOTAS[0];
  const padOf = n => pads[n] || (pads[n] = spsPad(spsIndice(n)));
  const maqDe = pd => clamp(Math.round(pd.maq || 0), 0, SPS_MAQUINAS.length - 1);
  const sect = title => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', title)); return s; };
  const push = () => H.push();
  const commit = () => { apply('pads', pads); };
  const tocar = n => { const inst = instConPads('spsdrums', dev); if (inst && inst.preview) inst.preview(n); };

  // ---- rejilla de pads: la pista 1 abajo a la izquierda, la 16 arriba a la derecha ----
  const s1 = sect('PADS');
  const grid = el('div', 'grid');
  const info = el('div', 'info');
  const drawGrid = () => {
    grid.innerHTML = '';
    const aux = dauxDeInst(dev);
    for (let r = 3; r >= 0; r--) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c, note = SPS_NOTAS[i];
      const pd = padOf(note), m = SPS_MAQUINAS[maqDe(pd)];
      const p = el('div', 'pad' + (note === sel ? ' sel' : ''));
      p.dataset.nota = note;
      /* Arriba la máquina, como la pantalla del aparato; abajo el nombre de la
         pista. Los dos son nombres, no marcado: no pasan por el diccionario. */
      const pn = el('div', 'pn'), pl = el('div', 'pl');
      pn.textContent = m.id; pl.textContent = pd.nom;
      p.append(pn, pl);
      p.title = `${pd.nom} · ${m.id} · ${note}`;
      dauxMarcarPad(p, aux.get(i));
      p.onclick = () => { sel = note; V.spsPad = note; drawGrid(); drawEditor(); tocar(note); };
      grid.appendChild(p);
    }
  };
  s1.append(grid, info);
  wrap.appendChild(s1);

  // ---- la máquina, el nombre y la ROM ----
  /* Setenta y cuatro máquinas: desplegable agrupado, el mismo de Raids y de
     PeakDrums. Las E12 y las ROM sólo se pueden elegir con la ROM guardada. */
  const s2 = sect('MÁQUINA');
  const maqSel = el('select', 'mdl');
  maqSel.style.cssText = 'width:132px';
  maqSel.title = T('Máquina');
  const renBtn = el('button', 'sw mini', 'Nombre…');
  const romLin = el('div', 'romlin');
  const modoBtn = el('button', 'sw mini modo');
  const filaModo = el('div', 'romlin');
  filaModo.appendChild(modoBtn);
  s2.append(maqSel, renBtn, romLin, filaModo);
  wrap.appendChild(s2);
  const llenarMaquinas = () => {
    const hay = spsRomHay();
    maqSel.innerHTML = '';
    SPS_FAMILIAS.forEach(f => {
      const og = el('optgroup');
      og.label = T(SPS_FAM_ROTULO[f](hay));
      SPS_MAQUINAS.forEach((m, k) => {
        if (m.fam !== f) return;
        const op = el('option', '', m.id); op.value = k;
        /* Una ROM enseña al lado el nombre de su muestra, el que le da el banco
           de fábrica (BD01, ATAK…): sin él son treinta y dos números. */
        if (m.fam === 'ROM') op.textContent = m.id + spsUwRotulo(m.id);
        op.disabled = !!m.rom && !hay;
        og.appendChild(op);
      });
      maqSel.appendChild(og);
    });
  };

  // ---- los ocho mandos de la máquina ----
  const s3 = sect('MANDOS');
  const kr1 = el('div', 'row'), kr2 = el('div', 'row');
  s3.append(kr1, kr2);
  wrap.appendChild(s3);

  // ---- la pista de la Machinedrum ----
  const s4 = sect('PISTA');
  const krP = SPS_PISTA_FILAS.map(() => el('div', 'row'));
  s4.append(...krP);
  wrap.appendChild(s4);

  // ---- salida del pad ----
  const s5 = sect('SALIDA');
  const kr6 = el('div', 'row'), kr7 = el('div', 'row');
  s5.append(kr6, kr7);
  wrap.appendChild(s5);

  const K = (host, key) => {
    const def = SPS_PARAMS.find(x => x.k === key), pd = padOf(sel);
    host.appendChild(makeKnob(Object.assign({}, def, { size: 34, mapDest: mapDestPad(dev, sel, key) }),
      pd[key], v => { pd[key] = def.step ? Math.round(v) : v; commit(); }, push));
  };
  /* Un mando de la máquina: su nombre y su valor de fábrica son los de la
     máquina, y el doble clic vuelve a ése. El que la máquina no tiene se
     dibuja ESCONDIDO —con su rótulo, que es lo que mide—, como el hueco de
     `hPanel`: así los de al lado no se mueven al cambiar de máquina. */
  const KM = (host, q) => {
    const pd = padOf(sel), m = SPS_MAQUINAS[maqDe(pd)], k = 'p' + (q + 1);
    const base = SPS_PARAMS.find(x => x.k === k);
    if (!m.p[q]) {
      const h = makeKnob(Object.assign({}, base, { n: '—', size: 34, mapDest: '' }), 0, () => { }, () => { });
      h.style.visibility = 'hidden'; h.setAttribute('aria-hidden', 'true'); h.classList.add('hueco');
      h.querySelectorAll('[tabindex]').forEach(x => { x.tabIndex = -1; });
      host.appendChild(h);
      return;
    }
    const def = Object.assign({}, base, { n: m.p[q], d: m.def[q], size: 34, mapDest: mapDestPad(dev, sel, k) });
    host.appendChild(makeKnob(def, pd[k], v => { pd[k] = Math.round(v); commit(); }, push));
  };

  /* La línea de la ROM y el conmutador de modo. La ROM es de ESTE ordenador
     y no del proyecto, así que se pregunta a `spsRomHay()` cada vez. */
  const pintarRom = () => {
    const hay = spsRomHay();
    romLin.innerHTML = '';
    if (hay) {
      const ok = el('span', 'romok', 'ROM 1.63 ✓');
      ok.title = T('La ROM de la Machinedrum está guardada en este ordenador');
      romLin.appendChild(ok);
    } else {
      const b = el('button', 'sw mini rom', 'Cargar ROM…');
      b.title = T('La imagen del OS 1.63 de la Machinedrum: un .bin de 8 MiB');
      b.onclick = () => spsRomElegir(mal => { if (mal) toast(mal); else { toast(T('ROM 1.63 guardada en este ordenador')); } });
      romLin.appendChild(b);
    }
    const orig = Math.round(+dev.params.modo || 0) === 1;
    modoBtn.textContent = T(orig ? 'ORIGINAL' : 'EMULADO');
    modoBtn.classList.toggle('on', orig && hay);
    modoBtn.disabled = !hay;
    modoBtn.title = hay ? T('EMULADO es el motor de DAWning; ORIGINAL, el firmware de la Machinedrum')
      : T('ORIGINAL sólo se enciende con la ROM');
  };
  modoBtn.onclick = () => {
    if (!spsRomHay()) return;
    push();
    dev.params.modo = Math.round(+dev.params.modo || 0) === 1 ? 0 : 1;
    apply('modo', dev.params.modo);
    pintarRom();
  };
  restaurable(modoBtn, () => 0, v => { dev.params.modo = v; apply('modo', v); pintarRom(); }, 1);

  function drawEditor() {
    const pd = padOf(sel), mi = maqDe(pd), m = SPS_MAQUINAS[mi];
    info.textContent = pd.nom + ' · ' + m.id + ' · ' + T('nota') + ' ' + sel;
    llenarMaquinas();
    maqSel.value = mi;
    pintarRom();
    [kr1, kr2, kr6, kr7, ...krP].forEach(r => r.innerHTML = '');
    for (let q = 0; q < 4; q++) KM(kr1, q);
    for (let q = 4; q < 8; q++) KM(kr2, q);
    SPS_PISTA_FILAS.forEach((f, i) => f.forEach(k => K(krP[i], k)));
    ['vol', 'pan', 'lev'].forEach(k => K(kr6, k));
    ['vsens', 'choke'].forEach(k => K(kr7, k));
    /* El volumen del instrumento, junto a los niveles del pad, como en FMDrums. */
    kr7.appendChild(makeKnob(
      Object.assign({}, INSTS.spsdrums.p.find(x => x.k === 'vol'), { size: 34 }),
      dev.params.vol, v => { dev.params.vol = v; apply('vol', v); }, push));
    /* El desplegable también sigue a su carril y lleva la marca ámbar: ver LOS
       CONTROLES SIGUEN A LA AUTOMATIZACIÓN. Se registra en cada pintado porque
       el pad elegido cambia y, con él, el destino. */
    autoVerRegistrar(maqSel, mapDestPad(dev, sel, 'maq'), v => {
      const s = String(clamp(Math.round(v), 0, SPS_MAQUINAS.length - 1));
      if (maqSel.value !== s) maqSel.value = s;
    });
  }

  /* Cambiar de máquina pone sus ocho mandos de fábrica —el 40 de un DEC de
     bombo no es el de un charles— y, si el pad se seguía llamando como su
     máquina, el nombre de la nueva. Un nombre puesto a mano se respeta. */
  const ponerMaquina = (pd, k) => {
    const antes = SPS_MAQUINAS[maqDe(pd)];
    if (pd.nom === antes.nom) pd.nom = SPS_MAQUINAS[k].nom;
    pd.maq = k;
    Object.assign(pd, spsMandos(k));
  };
  maqSel.onpointerdown = () => push();
  maqSel.onchange = () => {
    const k = +maqSel.value, m = SPS_MAQUINAS[k];
    if (!m || (m.rom && !spsRomHay())) { drawEditor(); return; }
    ponerMaquina(padOf(sel), k);
    commit(); drawGrid(); drawEditor();
    tocar(sel);
  };
  restaurable(maqSel, () => spsPad(spsIndice(sel)).maq,
    v => { push(); ponerMaquina(padOf(sel), v); commit(); drawGrid(); drawEditor(); });
  renBtn.onclick = async () => {
    const pd = padOf(sel);
    const n = await pedirTexto(T('Nombre del pad') + ' ' + sel + ':', pd.nom);
    if (n === null) return;
    push(); pd.nom = (n.trim() || pd.nom).slice(0, 14);
    commit(); drawGrid(); drawEditor();
  };

  drawGrid();
  drawEditor();
  PANEL_DRAW.push(padLuces('spsdrums', grid, n => spsIndice(n) < 0 ? null : Math.round(n)));
  return wrap;
}
/* El rótulo de cada familia en el desplegable. El de las E12 dice, sin ROM,
   por qué no se pueden elegir. */
const SPS_FAM_ROTULO = {
  GND: () => 'GND · generadores', TRX: () => 'TRX · analógicas', EFM: () => 'EFM · FM',
  E12: hay => hay ? 'E12 · muestras de la ROM' : 'E12 · necesitan la ROM',
  ROM: hay => hay ? 'ROM · muestras UW de fábrica' : 'ROM · necesitan la ROM'
};
/* « · BD01»: el nombre de la muestra de una ROM, si la ROM está leída. */
function spsUwRotulo(id) {
  const n = SPS_ROM_DATOS && SPS_ROM_DATOS.uwNombres && SPS_ROM_DATOS.uwNombres[id];
  return n && n !== id ? ' · ' + n : '';
}

})(); // ── fin de los nombres propios
