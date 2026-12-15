/* ============================================================================
   Panel de AuralBeats · cuatro voces en filas
   Una fila por voz, en una REJILLA y no en cuatro filas flex: los rótulos de
   arriba tienen que caer sobre sus columnas aunque un nombre de pad sea más
   largo que otro, y eso lo decide la maquetación, no un ancho a ojo. Los
   mandos de las filas van sin rótulo —lo pone la cabecera, una vez— y a 26 px:
   con el rótulo y a 38 cuatro filas no cabían en los 234 de Raids.
   A la derecha de cada fila van los dieciséis pasos que se están tocando —o
   los que sonarán desde el cabezal, con el transporte parado— y el PERIODO de la
   voz, que es lo que el prototipo decía en una línea: cada cuántos pasos se
   repite, o ∞. El cabezal se mueve desde `PANEL_DRAW`, como en BeatCells.
   Detrás de la M, el dado de la voz (`abSortearVoz`).
   ========================================================================== */
function auralBeatsPanel(dev, apply) {
  const wrap = el('div', 'bc ab');
  const byKey = {}; MIDIFX.auralbeats.p.forEach(d => byKey[d.k] = d);
  const pista = abPistaDe(dev, P);
  const inst = pista && pista.inst ? pista.inst : null;
  const pads = padsDeInst(inst);
  const nomPad = pd => pd.fab ? T(pd.nom) : pd.nom;
  const opcion = (sel, v, txt) => {
    const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); return o;
  };
  const nombreNota = n => {
    const pd = pads && pads.find(x => x.nota === n);
    return pd ? nomPad(pd) : noteName(n);
  };

  // ---------- las voces ----------
  const sV = el('div', 'sect');
  const tit = el('div', 'stitle', 'VOCES');
  /* Qué caja de ritmos hay detrás, por su nombre —que no se traduce—, o
     CROMÁTICO si lo que hay no es una batería. */
  const cuenta = el('span', 'cuenta');
  cuenta.textContent = pads ? INSTS[inst.type].n : T('CROMÁTICO');
  tit.appendChild(cuenta);
  sV.appendChild(tit);

  const rej = el('div', 'voces');
  ['SONIDO', 'PROP.', 'LETRA', 'LEE', 'DENS.', 'FASE', 'DESPL.', 'VEL', '', '', 'PASOS', 'PERIODO']
    .forEach(r => rej.appendChild(el('div', 'cab', r)));

  const filas = [];
  let refrescarAjustes = () => {};
  for (let i = 1; i <= AB_VOCES; i++) {
    const F = { i, celdas: [] };

    // --- el sonido
    const son = el('select', 'num dest');
    const pintaSonido = () => {
      son.innerHTML = '';
      opcion(son, -1, 'AUTO · ' + nombreNota(abNotaAuto(i, pads)));
      if (pads) pads.forEach(pd => opcion(son, pd.nota, nomPad(pd)));
      else for (let n = 24; n <= 96; n++) opcion(son, n, noteName(n));
      const n = Math.round(+dev.params['n' + i]);
      if (n >= 0 && !son.querySelector('option[value="' + n + '"]'))
        opcion(son, n, noteName(n) + ' · ' + T('fuera del kit'));
      son.value = String(n >= 0 ? n : -1);
    };
    pintaSonido();
    son.title = T('Qué sonido toca esta voz. AUTO lo busca por su nombre en el kit de la pista');
    son.onpointerdown = () => H.push();
    son.onchange = () => { ponerParam(dev, byKey['n' + i], +son.value, apply); };

    // --- la proporción: las de nombre, y «libre» cuando el mando está en otro sitio
    const prop = el('select', 'num prop');
    const pintaProp = () => {
      prop.innerHTML = '';
      AB_PROP.forEach((x, j) => opcion(prop, j, x.n));
      const pr = abPropDe(+dev.params['a' + i]);
      if (pr) prop.value = String(AB_PROP.indexOf(pr));
      else { const o = opcion(prop, -1, T('libre')); o.disabled = true; prop.value = '-1'; }
    };
    prop.title = T('Proporción de letras B. Con φ, φ⁴, √2, 1/e o π el patrón no se repite nunca; con 3/8 o 1/4, sí');
    prop.onpointerdown = () => H.push();

    // --- la letra y la lectura
    const letra = swBoton(byKey['t' + i], dev, apply, { cls: 'mut letra', luego: () => refrescar(F) });
    letra.title = T('En qué letra suena esta voz');
    const lee = selParam(byKey['l' + i], dev, apply, AB_LECT.map((x, j) => [j, '÷' + x]),
      { cls: 'num lee', titulo: T('Cada cuántos pasos lee esta voz una letra'), luego: () => refrescar(F) });

    // --- los cuatro mandos, sin rótulo: lo lleva la cabecera
    const mando = k => {
      const d = byKey[k + i];
      const kb = makeKnob(Object.assign({}, d, { size: 26 }), +dev.params[d.k],
        v => { ponerParam(dev, d, v, apply); refrescar(F); }, () => H.push());
      kb.title = T(d.n);
      return kb;
    };
    const kDen = mando('a'), kFas = mando('f'), kDes = mando('o'), kVel = mando('v');
    prop.onchange = () => {
      const x = AB_PROP[+prop.value]; if (!x) return;
      ponerParam(dev, byKey['a' + i], x.v, apply);
      kDen.setValue(x.v); refrescar(F);
    };

    // --- silencio
    const mut = el('button', 'mut', 'M');
    mut.title = T('Callar esta voz sin perder sus ajustes');
    const pintaMut = () => mut.classList.toggle('on', +dev.params['m' + i] > 0.5);
    mut.onclick = () => {
      H.push(); ponerParam(dev, byKey['m' + i], +dev.params['m' + i] > 0.5 ? 0 : 1, apply);
      pintaMut(); refrescar(F);
    };

    /* --- el dado: un ritmo nuevo para esta voz
       La caja es la del de BeatCells —`mut dado`—. Cambia cinco parámetros a
       la vez, así que pone al día sus controles uno a uno: repintar el panel
       entero por un botón de una fila sería tirar las otras tres. */
    const dado = el('button', 'mut dado');
    dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
    dado.title = T('Sortea un ritmo nuevo para esta voz');
    dado.onclick = () => {
      H.push(); abSortearVoz(dev.params, i);
      kDen.setValue(+dev.params['a' + i]); kFas.setValue(+dev.params['f' + i]); kDes.setValue(+dev.params['o' + i]);
      letra.refrescar(); lee.value = String(dev.params['l' + i]);
      refrescar(F);
    };

    // --- los dieciséis pasos y el ciclo
    const cells = el('div', 'cells');
    for (let s = 0; s < 16; s++) {
      const c = el('div', 'cel' + (s % 4 === 0 ? ' t' : ''));
      cells.appendChild(c); F.celdas.push(c);
    }
    const ciclo = el('div', 'ciclo');

    rej.append(son, prop, letra, lee, kDen, kFas, kDes, kVel, mut, dado, cells, ciclo);
    Object.assign(F, { son, prop, ciclo, pintaSonido, pintaProp, pintaMut, mut });
    filas.push(F);
  }
  sV.appendChild(rej);
  wrap.appendChild(sV);

  /* La ventana de dieciséis pasos que enseñan las filas: la que contiene al
     cabezal. Empieza en un múltiplo de 16 —un compás en 4/4—. */
  const pasoVista = () => Math.floor(((E && E.playing) ? E.position() : (E.startBeat || 0)) / AB_ST + 1e-9);
  let s0 = Math.floor(pasoVista() / 16) * 16;
  const pintaPasos = F => {
    const z = abVoz(dev.params, F.i);
    F.celdas.forEach((c, s) => {
      c.classList.toggle('on', abGolpe(z, s0 + s));
      c.classList.toggle('fuera', z.m);
    });
  };
  function refrescar(F) {
    const z = abVoz(dev.params, F.i), per = abPeriodo(z);
    F.pintaProp(); F.pintaMut(); pintaPasos(F);
    F.ciclo.textContent = per ? String(per) : '∞';
    F.ciclo.title = per ? T('Se repite cada') + ' ' + per + ' ' + T('pasos')
      : T('No se repite nunca');
    refrescarAjustes();
  }

  // ---------- ajustes ----------
  const sAj = el('div', 'sect');
  sAj.appendChild(el('div', 'stitle', 'AJUSTES'));
  const aju = el('div', 'aju');
  const mandos = el('div', 'mandos');
  mandos.appendChild(c1Knob(byKey.gate, dev, apply));
  const grvCel = el('div', 'swcell');
  grvCel.append(el('div', 'lb', byKey.grv.n), swBoton(byKey.grv, dev, apply, { cls: '', ancho: 1 }));
  mandos.appendChild(grvCel);
  aju.appendChild(mandos);
  sAj.appendChild(aju);

  /* El ciclo del conjunto, en una línea: cuándo vuelven a coincidir todas las
     voces que suenan, o que no lo hacen nunca. */
  const info = el('div', 'info');
  sAj.appendChild(info);

  const pasosCompas = () => Math.max(1, Math.round(P.sigN / AB_ST));
  const bake = el('button', 'sw', 'Volcar a clip');
  bake.title = T('Convierte lo que toca en un clip MIDI editable, desde el cabezal');
  /* Cuántos compases se vuelcan cuando no hay ciclo. Sólo se enseña entonces:
     con ciclo, la duración correcta es el ciclo y el desplegable no haría nada. */
  const vc = selParam(byKey.vc, dev, apply, [1, 2, 4, 8, 16, 32].map(n => [n, n + ' ' + T('comp.')]),
    { cls: 'num vc', titulo: T('Compases que se vuelcan, porque el patrón no se repite') });
  const filaBake = el('div', 'fila');
  filaBake.append(bake, vc);
  sAj.appendChild(filaBake);
  wrap.appendChild(sAj);

  refrescarAjustes = () => {
    const c = abCiclo(dev.params);
    vc.style.display = c === 0 ? '' : 'none';
    if (c == null) { info.textContent = T('Todas las voces están calladas'); return; }
    info.textContent = c ? T('El conjunto se repite cada') + ' ' + c + ' ' + T('pasos') + ' (' +
      (+(c * AB_ST / P.sigN).toFixed(2)) + ' ' + T('comp.') + ')' : T('El conjunto no se repite nunca');
  };

  bake.onclick = () => {
    const t = abPistaDe(dev, P);
    if (!t || t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const c = abCiclo(dev.params);
    if (c == null) { toast('Todas las voces están calladas'); return; }
    /* Con ciclo, el clip dura lo que tardan el ciclo y el compás en volver a
       coincidir, como en BeatCells: así el clip en bucle suena igual que lo
       que se oía. Sin ciclo no hay duración correcta, y manda el desplegable. */
    const pc = pasosCompas(), TOPE = pc * 32;
    let pasos = c ? bcMcm(pc, c) : pc * clamp(Math.round(+dev.params.vc || 8), 1, 32);
    const recortado = pasos > TOPE;
    if (recortado) pasos = TOPE;
    const len = pasos * AB_ST;
    const at = volcarDesde();
    /* La MISMA `fn` que usa el planificador, y RECTA: el clip ya se toca con el
       groove (`proyectoRecto`). */
    const brutas = MIDIFX.auralbeats.fn(dev, [], at, at + len, proyectoRecto(P));
    const notas = brutas.map(x => ({ p: x.p, s: +(x.abs - at).toFixed(6), l: x.l, v: x.v }))
      .filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const donde = volcarClip(t, { name: 'AuralBeats', len, loop: true, loopLen: len, notes: notas }, at);
    renderAll();
    toast(T('Notas volcadas') + ': ' + notas.length + ' · ' + T('comp.') + ': ' + (+(len / P.sigN).toFixed(2))
      + (recortado ? ' · ' + T('el ciclo no cabía y se ha cortado a 32') : '') + donde);
  };

  filas.forEach(refrescar);

  /* ---------- el cabezal ----------
     Sólo se toca el DOM cuando cambia el paso o la ventana: esto corre en cada
     fotograma y son sesenta y cuatro casillas. */
  let ultimo = -2;
  PANEL_DRAW.push(() => {
    if (!filas.length || !filas[0].celdas[0].isConnected) return;
    const k = pasoVista();
    if (k === ultimo) return;
    ultimo = k;
    const s1 = Math.floor(k / 16) * 16;
    if (s1 !== s0) { s0 = s1; filas.forEach(pintaPasos); }
    const act = (E && E.playing) ? k - s0 : -1;
    filas.forEach(F => F.celdas.forEach((c, s) => c.classList.toggle('now', s === act)));
  });

  return wrap;
}

