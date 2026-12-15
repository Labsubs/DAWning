/* ============================================================================
   Panel de ReichStep · ocho voces en filas y los ajustes del phasing
   Una fila por voz, en una REJILLA con la cabecera dentro —como AuralBeats—
   para que cada rótulo caiga sobre su columna. De izquierda a derecha: el
   sonido, M, FIJ (no se desplaza), PAT (el patrón es el de la 1 o uno propio),
   tres campos que se teclean o se arrastran —desplazar, avance y velocidad;
   un campo ocupa una línea de texto y un mando, un círculo—, el dado y las
   dieciséis casillas del patrón.
   Las casillas son el patrón que LEE la voz: se editan en la 1 y en las
   propias, y en las enlazadas son de sólo lectura (es el de la 1). La que
   suena en cada voz se marca con el cabezal —el mismo patrón, desplazado
   distinto en cada fila: es el phasing, que así se ve y no sólo se oye—.
   El alto: ocho filas de campos y casillas de 14 px, sin mandos redondos, para
   no pasar de los 234 de Raids.
   ========================================================================== */
function reichierPanel(dev, apply) {
  const wrap = el('div', 'bc ab rc');
  const byKey = {}; MIDIFX.reichier.p.forEach(d => byKey[d.k] = d);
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
  let g = rcGlobal(dev.params, P);
  const filas = [];
  let refrescarAjustes = () => {};

  // ---------- las voces ----------
  const sV = el('div', 'sect');
  const tit = el('div', 'stitle', 'VOCES');
  const cuenta = el('span', 'cuenta');
  cuenta.textContent = pads ? INSTS[inst.type].n : T('CROMÁTICO');
  tit.appendChild(cuenta);
  sV.appendChild(tit);
  const rej = el('div', 'voces');
  ['SONIDO', 'M', 'FIJ', 'PAT', 'DESP.', 'AVAN.', 'VEL', '', 'PASOS']
    .forEach(r => rej.appendChild(el('div', 'cab', r)));

  for (let i = 1; i <= RC_VOCES; i++) {
    const F = { i, celdas: [] };

    // --- el sonido
    const son = el('select', 'num dest');
    const pintaSonido = () => {
      son.innerHTML = '';
      opcion(son, -1, 'AUTO · ' + nombreNota(rcNotaAuto(i, pads)));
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

    // --- M, FIJ y PAT: tres interruptores
    const interruptor = (k, txt, tit, cls) => {
      const b = el('button', 'mut ' + cls, txt);
      b.title = T(tit);
      b.onclick = () => {
        if (b.disabled) return;
        H.push();
        const d = byKey[k + i], nuevo = +dev.params[d.k] > 0.5 ? 0 : 1;
        /* Pasar de «el de la 1» a «propio» parte de una copia del patrón de la
           1: empezar de cero dejaría la voz callada de golpe. */
        if (k === 'e' && nuevo === 0) {
          for (let s = 1; s <= RC_PASOS; s++)
            ponerParam(dev, byKey['s' + i + '_' + s], Math.round(+dev.params['s1_' + s]), apply);
        }
        ponerParam(dev, d, nuevo, apply);
        refrescarTodo();
      };
      return b;
    };
    const mut = interruptor('m', 'M', 'Callar esta voz sin perder sus ajustes', '');
    const fij = interruptor('x', 'FIJ', 'Fija: la voz no se desplaza y se queda en su sitio mientras las otras derivan', 'fij');
    const pat = interruptor('e', 'PAT', 'Con PAT encendido la voz lee el patrón de la voz 1; apagado, tiene el suyo', 'enl');
    if (i === 1) {
      fij.disabled = true; fij.title = T('La voz 1 es la maestra: nunca se desplaza');
      pat.style.visibility = 'hidden';
      pat.disabled = true;
    }

    // --- tres campos: se teclean, se arrastran en vertical y el doble clic los deja en fábrica
    const campo = k => {
      const d = byKey[k + i];
      const inp = el('input', 'num');
      inp.value = Math.round(dev.params[d.k]);
      inp.title = T(d.n);
      inp.onchange = () => {
        const v = clamp(Math.round(parseFloat(inp.value) || 0), d.min, d.max);
        inp.value = v;
        ponerParam(dev, d, v, apply);
        refrescarTodo();
      };
      makeDrag(inp, null, d.d);
      return inp;
    };
    const cDes = campo('o'), cAv = campo('av'), cVel = campo('v');

    /* --- el dado: un patrón nuevo para lo que lee esta voz. En una enlazada
       sortea el de la 1, que es el suyo. */
    const dado = el('button', 'mut dado');
    dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
    dado.title = T('Sortea un patrón nuevo para esta voz');
    dado.onclick = () => {
      H.push(); rcSortearPatron(dev.params, i);
      for (let s = 1; s <= RC_PASOS; s++) apply('s' + rcFuente(dev.params, i) + '_' + s, dev.params['s' + rcFuente(dev.params, i) + '_' + s]);
      refrescarTodo();
    };

    // --- las dieciséis casillas
    const cells = el('div', 'cells');
    for (let s = 0; s < RC_PASOS; s++) {
      const c = el('div', 'cel' + (s % 4 === 0 ? ' t' : ''));
      c.onclick = () => {
        const src = rcFuente(dev.params, i);
        if (src !== i) { toast('Es el patrón de la voz 1: se edita allí, o apaga PAT para darle uno propio'); return; }
        const d = byKey['s' + src + '_' + (s + 1)];
        H.push();
        ponerParam(dev, d, (Math.round(+dev.params[d.k]) + 1) % 3, apply);
        refrescarTodo();
      };
      cells.appendChild(c); F.celdas.push(c);
    }

    rej.append(son, mut, fij, pat, cDes, cAv, cVel, dado, cells);
    Object.assign(F, { son, mut, fij, pat, cDes, cAv, cVel, pintaSonido });
    filas.push(F);
  }
  sV.appendChild(rej);
  wrap.appendChild(sV);

  /* Lo que se ve en una fila, de lo que dicen los parámetros y del paso en que
     está el cabezal (o el punto de partida, con el transporte parado). */
  const pasoVista = () => Math.floor(((E && E.playing) ? E.position() : (E.startBeat || 0)) / g.st + 1e-9);
  function pintaFila(F) {
    const ps = dev.params, z = rcVoz(ps, F.i), src = rcFuente(ps, F.i), pat = rcPatron(ps, F.i);
    const k = pasoVista();
    const act = (E && E.playing && k >= g.ini) ? rcIndice(z, g, k) : -1;
    F.celdas.forEach((c, s) => {
      const e = pat[s];
      c.classList.toggle('on', e > 0);
      c.classList.toggle('ac', e > 1);
      c.classList.toggle('fuera', s >= g.L || z.m);
      c.classList.toggle('now', s === act && !z.m);
      c.classList.toggle('ro', src !== F.i);
    });
    F.mut.classList.toggle('on', z.m);
    F.fij.classList.toggle('on', z.x);
    F.pat.classList.toggle('on', z.e);
    F.cDes.disabled = false;
    F.cAv.classList.toggle('inerte', z.x);
    F.cAv.value = Math.round(ps['av' + F.i]);
    F.cDes.value = Math.round(ps['o' + F.i]);
    F.cVel.value = Math.round(ps['v' + F.i]);
  }
  function refrescarTodo() {
    g = rcGlobal(dev.params, P);
    filas.forEach(pintaFila);
    refrescarAjustes();
  }

  // ---------- el phasing ----------
  const sPh = el('div', 'sect');
  sPh.appendChild(el('div', 'stitle', 'PHASING'));
  const mandos = el('div', 'mandos');
  ['len', 'rep', 'ini'].forEach(k => {
    const d = byKey[k];
    mandos.appendChild(makeKnob(Object.assign({}, d, { size: 36 }), +dev.params[k],
      v => { ponerParam(dev, d, v, apply); refrescarTodo(); }, () => H.push()));
  });
  sPh.appendChild(mandos);
  const filaPaso = el('div', 'fila');
  filaPaso.appendChild(selParam(byKey.paso, dev, apply, MSQ_RATE_N.map((n, j) => [j, T(n)]),
    { cls: 'num', titulo: T('Cuánto dura cada paso'), luego: refrescarTodo }));
  sPh.appendChild(filaPaso);
  /* Los dos dados: el patrón de la voz 1 (y de todas las enlazadas) y los
     desplazamientos de las demás. Dos tiradas distintas, porque lo que se
     quiere cambiar casi nunca es todo a la vez. */
  const filaDados = el('div', 'fila');
  const dadoGen = (titulo, txt, tira) => {
    const b = el('button', 'mut dado gen');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg><span>' + T(txt) + '</span>';
    b.title = T(titulo);
    b.onclick = () => { H.push(); tira(); refrescarTodo(); };
    return b;
  };
  filaDados.append(
    dadoGen('Sortea el patrón de la voz 1, que heredan las voces enlazadas', 'PATRÓN', () => {
      rcSortearPatron(dev.params, 1);
      for (let s = 1; s <= RC_PASOS; s++) apply('s1_' + s, dev.params['s1_' + s]);
    }),
    dadoGen('Sortea el desplazamiento y el avance de las voces que no están fijas', 'DESPLAZ.', () => {
      rcSortearDesp(dev.params);
      for (let i = 2; i <= RC_VOCES; i++) { apply('o' + i, dev.params['o' + i]); apply('av' + i, dev.params['av' + i]); }
    }));
  sPh.appendChild(filaDados);
  const info = el('div', 'info');
  sPh.appendChild(info);
  wrap.appendChild(sPh);

  // ---------- ajustes y volcado ----------
  const sAj = el('div', 'sect');
  sAj.appendChild(el('div', 'stitle', 'AJUSTES'));
  const aju = el('div', 'aju');
  const mandosAj = el('div', 'mandos');
  mandosAj.appendChild(c1Knob(byKey.gate, dev, apply));
  const grvCel = el('div', 'swcell');
  grvCel.append(el('div', 'lb', byKey.grv.n), swBoton(byKey.grv, dev, apply, { cls: '', ancho: 1 }));
  mandosAj.appendChild(grvCel);
  aju.appendChild(mandosAj);
  sAj.appendChild(aju);

  const bake = el('button', 'sw', 'Volcar a clip');
  bake.title = T('Convierte lo que toca en un clip MIDI editable, desde el cabezal');
  const vm = selParam(byKey.vm, dev, apply, [[0, T('CICLO')], [1, T('PIEZA')], [2, T('SECCIONES')]],
    { cls: 'num vm', titulo: T('Qué se vuelca: el ciclo que vuelve a empezar, la pieza completa hasta el unísono o un número de secciones'), luego: () => refrescarAjustes() });
  const vs = selParam(byKey.vs, dev, apply, [1, 2, 3, 4, 6, 8, 12, 16, 24, 32].map(n => [n, String(n)]),
    { cls: 'num vs', titulo: T('Secciones que se vuelcan') });
  const filaBake = el('div', 'fila');
  filaBake.append(bake, vm, vs);
  sAj.appendChild(filaBake);
  wrap.appendChild(sAj);

  refrescarAjustes = () => {
    vs.style.display = Math.round(+dev.params.vm) === 2 ? '' : 'none';
    const c = rcCiclo(dev.params, P);
    if (!c) { info.textContent = T('Todas las voces están calladas'); return; }
    if (c.secs === 1) { info.textContent = T('Ninguna voz se desplaza'); return; }
    const comp = +(c.secs * g.L * g.R * g.st / msqCompas(P)).toFixed(2);
    info.textContent = T('Vuelven al unísono tras') + ' ' + c.secs + ' ' + T('secciones') + ' (' + comp + ' ' + T('comp.') + ')';
  };

  bake.onclick = () => {
    const t = abPistaDe(dev, P);
    if (!t || t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const plan = rcPlanVolcado(dev.params, P);
    if (!plan) { toast('Todas las voces están calladas'); return; }
    const at = volcarDesde();
    /* La MISMA `rcNotas` que usa el planificador, y RECTA. Y desde la sección
       0: el clip empieza al unísono sea cual sea el sitio donde se vuelque,
       así que se cuenta desde 0 con `ini` a cero y se corre al sitio después. */
    const d0 = { id: dev.id, type: dev.type, params: Object.assign({}, dev.params, { ini: 0 }) };
    const brutas = rcNotas(d0, 0, plan.len, proyectoRecto(P));
    const notas = brutas.map(x => ({ p: x.p, s: +x.abs.toFixed(6), l: x.l, v: x.v }))
      .filter(x => x.s >= -1e-9 && x.s < plan.len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const clip = { name: 'ReichStep', len: plan.len, notes: notas };
    if (plan.loop) { clip.loop = true; clip.loopLen = plan.len; }
    const donde = volcarClip(t, clip, at);
    renderAll();
    toast(T('Notas volcadas') + ': ' + notas.length + ' · ' + T('comp.') + ': ' + (+(plan.len / msqCompas(P)).toFixed(2))
      + (plan.cortado ? ' · ' + T('no cabía y se ha cortado') : '') + donde);
  };

  filas.forEach(F => { pintaFila(F); });
  refrescarAjustes();

  /* ---------- el cabezal ----------
     Sólo se toca el DOM cuando cambia el paso: esto corre en cada fotograma y
     son ciento veintiocho casillas. */
  let ultimo = -2;
  PANEL_DRAW.push(() => {
    if (!filas.length || !filas[0].celdas[0].isConnected) return;
    const k = pasoVista();
    if (k === ultimo) return;
    ultimo = k;
    filas.forEach(pintaFila);
    const s = (E && E.playing && k >= g.ini) ? Math.floor((k - g.ini) / (g.L * g.R)) + 1 : 0;
    const txt = s ? T('Sección') + ' ' + s : (pads ? INSTS[inst.type].n : T('CROMÁTICO'));
    if (cuenta.textContent !== txt) cuenta.textContent = txt;
  });

  return wrap;
}

