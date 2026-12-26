/* ============================================================================
   Panel de AuralSEQ · cuatro voces en filas
   El de AuralBeats con la altura al lado del ritmo: una REJILLA con la
   cabecera dentro, mandos de 26 px sin rótulo —lo pone la cabecera— y, a la
   derecha, el CONTORNO: los dieciséis pasos que suenan, cada nota con una
   barra tan alta como su grado en el rango y su nombre encima. El título de
   VOCES dice qué escala sigue, y se repinta solo si cambia en la barra.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { auralSeqPanel, beatCellsPanel, tbsRepintar, tbsRejilla, minisqPanel, monitorPanel });
function auralSeqPanel(dev, apply) {
  const wrap = el('div', 'bc ab aq');
  const byKey = {}; MIDIFX.auralseq.p.forEach(d => byKey[d.k] = d);
  const opcion = (sel, v, txt) => {
    const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); return o;
  };
  const escalaTexto = () => { const k = aqClave(dev.params, P); return NOTE_NAMES[(((k.root | 0) % 12) + 12) % 12] + ' · ' + T(k.scale); };

  // ---------- las voces ----------
  const sV = el('div', 'sect');
  const tit = el('div', 'stitle', 'VOCES');
  const cuenta = el('span', 'cuenta');
  cuenta.textContent = escalaTexto();
  cuenta.title = T('La escala que tocan las voces, por grados');
  tit.appendChild(cuenta);
  sV.appendChild(tit);

  const rej = el('div', 'voces');
  ['RITMO', 'LETRA', 'LEE', 'DENS.', 'FASE', 'DESPL.', 'MODO', 'ALTURA', 'RANGO', 'OCT.', 'VEL', 'LIG.', '', '', 'CONTORNO', 'PERIODO']
    .forEach(r => rej.appendChild(el('div', 'cab', r)));

  const filas = [];
  let refrescarAjustes = () => {};
  /* Un desplegable de proporciones con nombre, y «libre» cuando el valor es
     otro —un mando de densidad en otro sitio, o un carril—. */
  const propSel = (k, i, titulo, luego) => {
    const s = el('select', 'num prop');
    const pinta = () => {
      s.innerHTML = '';
      AB_PROP.forEach((x, j) => opcion(s, j, x.n));
      const pr = abPropDe(+dev.params[k + i]);
      if (pr) s.value = String(AB_PROP.indexOf(pr));
      else { const o = opcion(s, -1, T('libre')); o.disabled = true; s.value = '-1'; }
    };
    s.title = titulo;
    s.onpointerdown = () => H.push();
    s.onchange = () => {
      const x = AB_PROP[+s.value]; if (!x) return;
      ponerParam(dev, byKey[k + i], x.v, apply); luego(x.v);
    };
    s.pinta = pinta;
    return s;
  };
  for (let i = 1; i <= AQ_VOCES; i++) {
    const F = { i, celdas: [] };
    const mando = k => {
      const d = byKey[k + i];
      const kb = makeKnob(Object.assign({}, d, { size: 26 }), +dev.params[d.k],
        v => { ponerParam(dev, d, v, apply); refrescar(F); }, () => H.push());
      kb.title = T(d.n);
      return kb;
    };
    const kDen = mando('a'), kFas = mando('f'), kDes = mando('o');
    const kRan = mando('r'), kOct = mando('c'), kVel = mando('v');
    const prop = propSel('a', i, T('Proporción del ritmo: cuántas letras B. Con φ, φ⁴, √2, 1/e o π no se repite nunca; con 3/8 o 1/4, sí'),
      v => { kDen.setValue(v); refrescar(F); });
    const alt = propSel('b', i, T('Proporción de la altura: la que elige las notas. Con φ, φ⁴, √2, 1/e o π la melodía no se repite nunca; con 3/8 o 1/4, sí'),
      () => refrescar(F));
    const letra = swBoton(byKey['t' + i], dev, apply, { cls: 'mut letra', luego: () => refrescar(F) });
    letra.title = T('En qué letra suena esta voz');
    const lee = selParam(byKey['l' + i], dev, apply, AB_LECT.map((x, j) => [j, '÷' + x]),
      { cls: 'num lee', titulo: T('Cada cuántos pasos lee esta voz una letra'), luego: () => refrescar(F) });
    const modo = swBoton(byKey['h' + i], dev, apply, { cls: 'mut modo', ancho: 1, luego: () => refrescar(F) });
    modo.title = T('Cómo salen las notas: ROTACIÓN las reparte por el rango; PASEO da un grado por letra y rebota en los bordes');

    // --- ligado y silencio, botones de una letra
    const conmuta = (k, txt, titulo, cls) => {
      const b = el('button', 'mut' + (cls ? ' ' + cls : ''), txt);
      b.title = T(titulo);
      const pinta = () => b.classList.toggle('on', +dev.params[k + i] > 0.5);
      b.onclick = () => {
        H.push(); ponerParam(dev, byKey[k + i], +dev.params[k + i] > 0.5 ? 0 : 1, apply);
        pinta(); refrescar(F);
      };
      b.pinta = pinta;
      return b;
    };
    const lig = conmuta('g', 'L', 'Ligado: cada nota dura hasta la siguiente de esta voz', 'lig');
    const mut = conmuta('m', 'M', 'Callar esta voz sin perder sus ajustes');

    // --- el dado: ritmo y altura nuevos
    const dado = el('button', 'mut dado');
    dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
    dado.title = T('Sortea un ritmo y una altura nuevos para esta voz');
    dado.onclick = () => {
      H.push(); aqSortearVoz(dev.params, i);
      kDen.setValue(+dev.params['a' + i]); kFas.setValue(+dev.params['f' + i]); kDes.setValue(+dev.params['o' + i]);
      letra.refrescar(); modo.refrescar(); lee.value = String(dev.params['l' + i]);
      refrescar(F);
    };

    // --- el contorno y el ciclo
    const cells = el('div', 'cells');
    for (let s = 0; s < 16; s++) {
      const c = el('div', 'cel' + (s % 4 === 0 ? ' t' : ''));
      c.append(el('i'), el('b'));
      cells.appendChild(c); F.celdas.push(c);
    }
    const ciclo = el('div', 'ciclo');

    rej.append(prop, letra, lee, kDen, kFas, kDes, modo, alt, kRan, kOct, kVel, lig, mut, dado, cells, ciclo);
    Object.assign(F, { prop, alt, ciclo, lig, mut, kOct });
    filas.push(F);
  }
  sV.appendChild(rej);
  wrap.appendChild(sV);

  /* La ventana de dieciséis pasos que enseñan las filas: la que contiene al
     cabezal, empezando en un múltiplo de 16. */
  const pasoVista = () => Math.floor(((E && E.playing) ? E.position() : (E.startBeat || 0)) / AQ_ST + 1e-9);
  let s0 = Math.floor(pasoVista() / 16) * 16;
  const pintaPasos = F => {
    const z = aqVoz(dev.params, F.i);
    F.celdas.forEach((c, s) => {
      const k = s0 + s, on = abGolpe(z, k);
      c.classList.toggle('on', on);
      c.classList.toggle('fuera', z.m);
      const bar = c.firstChild, nom = c.lastChild;
      if (!on) { bar.style.height = '0'; nom.textContent = ''; c.title = ''; return; }
      const g = aqGrado(z, aqNumero(z, k)), p = aqNota(z, g, aqClave(dev.params, P));
      bar.style.height = Math.round(3 + 13 * (z.r > 1 ? g / (z.r - 1) : 0)) + 'px';
      nom.textContent = NOTE_NAMES[p % 12];
      c.title = noteName(p);
    });
  };
  function refrescar(F) {
    const z = aqVoz(dev.params, F.i), per = aqPeriodo(z);
    F.prop.pinta(); F.alt.pinta(); F.lig.pinta(); F.mut.pinta(); pintaPasos(F);
    F.ciclo.textContent = per ? String(per) : '∞';
    F.ciclo.title = per ? T('Se repite cada') + ' ' + per + ' ' + T('pasos') : T('No se repite nunca');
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
  const info = el('div', 'info');
  sAj.appendChild(info);

  const pasosCompas = () => Math.max(1, Math.round(P.sigN / AQ_ST));
  const bake = el('button', 'sw', 'Volcar a clip');
  bake.title = T('Convierte lo que toca en un clip MIDI editable, desde el cabezal');
  const vc = selParam(byKey.vc, dev, apply, [1, 2, 4, 8, 16, 32].map(n => [n, n + ' ' + T('comp.')]),
    { cls: 'num vc', titulo: T('Compases que se vuelcan, porque el patrón no se repite') });
  const filaBake = el('div', 'fila');
  filaBake.append(bake, vc);
  sAj.appendChild(filaBake);
  /* Escala, como en MiniSQ y Turing Maschina (`aqClave`): el botón solo, en
     una fila debajo del volcado —no pide bloque propio, y lo que dice ya
     explica lo que es—. Es una elección entre dos y se ve igual en las dos,
     como el MODO. Cambia el título de VOCES y los nombres del contorno, y los
     repinta ella. */
  const filaEsc = el('div', 'fila esc');
  filaEsc.append(swBoton(byKey.scl, dev, apply, { cls: 'sw', ancho: 1, luego: () => repintaEscala() }));
  sAj.appendChild(filaEsc);
  wrap.appendChild(sAj);

  refrescarAjustes = () => {
    const c = aqCiclo(dev.params);
    vc.style.display = c === 0 ? '' : 'none';
    if (c == null) { info.textContent = T('Todas las voces están calladas'); return; }
    info.textContent = c ? T('El conjunto se repite cada') + ' ' + c + ' ' + T('pasos') + ' (' +
      (+(c * AQ_ST / P.sigN).toFixed(2)) + ' ' + T('comp.') + ')' : T('El conjunto no se repite nunca');
  };

  bake.onclick = () => {
    const t = abPistaDe(dev, P);
    if (!t || t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const c = aqCiclo(dev.params);
    if (c == null) { toast('Todas las voces están calladas'); return; }
    /* Como en AuralBeats: con ciclo, lo que tardan el ciclo y el compás en
       volver a coincidir; sin él, lo que diga el desplegable. Una nota ligada
       que pasaría del final del clip se corta en él: el clip en bucle la
       cortaría igual. */
    const pc = pasosCompas(), TOPE = pc * 32;
    let pasos = c ? bcMcm(pc, c) : pc * clamp(Math.round(+dev.params.vc || 8), 1, 32);
    const recortado = pasos > TOPE;
    if (recortado) pasos = TOPE;
    const len = pasos * AQ_ST;
    const at = volcarDesde();
    /* Rectas, porque el clip pone el groove al sonar; y con los largos del
       groove, porque el clip no los estira (`aqNotas`). */
    const brutas = aqNotas(dev, at, at + len, proyectoRecto(P), P);
    const notas = brutas.map(x => {
      const s = +(x.abs - at).toFixed(6);
      return { p: x.p, s, l: Math.min(x.l, len - s), v: x.v };
    }).filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const donde = volcarClip(t, { name: 'AuralStep', len, loop: true, loopLen: len, notes: notas }, at);
    renderAll();
    toast(T('Notas volcadas') + ': ' + notas.length + ' · ' + T('comp.') + ': ' + (+(len / P.sigN).toFixed(2))
      + (recortado ? ' · ' + T('el ciclo no cabía y se ha cortado a 32') : '') + donde);
  };

  filas.forEach(refrescar);

  /* El cabezal, y la escala: si cambia en la barra, se repintan el título y
     los nombres de las notas. Sólo se toca el DOM cuando algo ha cambiado. */
  let ultimo = -2, escUlt = escalaTexto();
  /* El título, el contorno y las octavas, con la escala de ahora. Lo pide el
     conmutador de Escala y lo mira cada fotograma, porque la barra superior
     no repinta los paneles. */
  function repintaEscala() {
    escUlt = escalaTexto(); cuenta.textContent = escUlt;
    filas.forEach(F => { pintaPasos(F); F.kOct.setValue(+dev.params['c' + F.i]); });
  }
  PANEL_DRAW.push(() => {
    if (!filas.length || !filas[0].celdas[0].isConnected) return;
    if (escalaTexto() !== escUlt) repintaEscala();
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

function beatCellsPanel(dev, apply) {
  const wrap = el('div', 'bc');
  const lineas = bcNormaliza(dev);
  const push = () => H.push();
  const commit = () => apply('lineas', lineas);
  const cat = bcDestinos();                 // null = teclado cromático

  // ---------- sección de la rejilla ----------
  const sPasos = el('div', 'sect');
  const tit = el('div', 'stitle', 'PASOS');
  tit.appendChild(el('span', 'cuenta', cat ? 'PADS DEL INSTRUMENTO' : 'CROMÁTICO'));
  sPasos.appendChild(tit);

  /* 210 + 5 de hueco + 22 del dado. Lo usan la fila y el hueco de la cabecera,
     asi que la cuenta esta en un sitio. */
  const ANCHO_IZQ = '237px';
  const filaNums = el('div', 'fila rot');
  const hueco = el('div', 'izq'); hueco.style.width = ANCHO_IZQ;
  filaNums.appendChild(hueco);
  const nums = el('div', 'nums');
  for (let i = 0; i < BC_PASOS; i++) nums.appendChild(el('i', i % 4 === 0 ? 't' : '', String(i + 1)));
  filaNums.appendChild(nums);
  sPasos.appendChild(filaNums);

  const celdas = [];
  /* `pintando` es el valor que pinta un arrastre normal —apagar, encender,
     acentuar—; `pintandoRat`, los golpes que pinta un arrastre con Mayús.
     Sólo uno está activo a la vez, como en BouncingGrooves. */
  let pintando = null, pintandoRat = 0;

  const pintaLinea = li => {
    const L = lineas[li];
    celdas[li].forEach((c, i) => {
      const v = L.pasos[i] | 0;
      c.classList.toggle('on', v > 0);
      c.classList.toggle('ac', v > 1);
      c.classList.toggle('fuera', i >= L.len);
      const r = v > 0 ? ratGolpes(L.rat[i]) : 1;
      if (+c.dataset.rat !== r) {
        ratDibujar(c, r);
        c.title = T('Paso ') + (i + 1) + (r > 1 ? ' · ' + r + ' ' + T('golpes') : '')
          + ' · ' + T('pulsa para encender, otra vez para acentuar')
          + ' · ' + T('⇧ + clic: golpes dentro del paso');
      }
    });
  };

  lineas.forEach((L, li) => {
    const fila = el('div', 'fila');
    const izq = el('div', 'izq'); izq.style.width = ANCHO_IZQ;

    // --- destino
    const sel = el('select', 'num dest');
    const opcion = (v, txt) => { const o = el('option', '', txt); o.value = v; sel.appendChild(o); };
    if (cat) {
      cat.forEach(d => opcion(d.nota, d.nom));
      if (!cat.some(d => d.nota === L.nota)) opcion(L.nota, noteName(L.nota) + ' · fuera del kit');
    } else {
      for (let n = 24; n <= 96; n++) opcion(n, noteName(n));
      if (L.nota < 24 || L.nota > 96) opcion(L.nota, noteName(L.nota));
    }
    sel.value = String(L.nota);
    sel.title = T('Qué toca esta línea');
    sel.onpointerdown = push;
    sel.onchange = () => { L.nota = +sel.value; commit(); };

    // --- longitud
    const len = el('select', 'num len');
    for (let n = 1; n <= BC_PASOS; n++) { const o = el('option', '', String(n)); o.value = n; len.appendChild(o); }
    len.value = String(L.len);
    len.title = T('Cuántos pasos dura esta línea antes de repetirse.') + ' '
      + T('Distinta de las demás, el patrón se desfasa contra el compás.');
    len.onpointerdown = push;
    len.onchange = () => { L.len = clamp(+len.value, 1, BC_PASOS); pintaLinea(li); commit(); };

    // --- silencio
    const mut = el('button', 'mut' + (L.mute ? ' on' : ''), 'M');
    mut.title = T('Callar esta línea sin borrar su patrón');
    mut.onclick = () => {
      push(); L.mute = L.mute ? 0 : 1;
      mut.classList.toggle('on', !!L.mute); commit();
    };

    /* --- el dado: un patron nuevo para esta linea
       Lleva la clase `mut` ademas de la suya para heredar la caja del boton de
       silencio —tamano, borde, y las dos reglas de tema que lo aplanan— en vez
       de copiarlas. Lo unico propio es el dibujo. */
    const dado = el('button', 'mut dado');
    dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
    dado.title = T('Sortea un patrón nuevo para esta línea');
    dado.onclick = () => { push(); bcSortearLinea(L); pintaLinea(li); commit(); };

    izq.append(sel, len, mut, dado);
    fila.appendChild(izq);

    // --- las casillas
    const cells = el('div', 'cells');
    const fCel = [];
    for (let i = 0; i < BC_PASOS; i++) {
      const c = el('div', 'cel' + (i % 4 === 0 ? ' t' : ''));
      c.title = T('Paso ') + (i + 1) + ' · ' + T('pulsa para encender, otra vez para acentuar');
      /* La casilla se marca a sí misma con el id del dispositivo: dos BeatCells
         en la misma pista ponen dos rejillas en pantalla, y sin esto el arrastre
         de una pintaría sobre la otra. */
      c.dataset.bc = dev.id; c.dataset.li = li; c.dataset.i = i;
      /* Se pinta arrastrando, como en cualquier caja de ritmos: el primer clic
         decide el valor y las casillas por las que se pasa lo copian. Sin esto,
         llenar una línea de charles son dieciséis clics.
         El gesto va por `arrastre()`, que captura el puntero en la raíz: por eso
         durante el arrastre las casillas NO reciben `pointerenter` y hay que
         preguntar qué hay bajo el dedo. Enganchar un `pointerup` a `window` a
         mano sería más corto y es justo lo que dejó cientos de observadores
         colgando la otra vez: `renderChain()` reconstruye estos paneles desde
         ochenta sitios. */
      c.onpointerdown = ev => {
        ev.preventDefault();
        push();
        const L0 = lineas[li];
        if (ev.shiftKey) {
          /* RATCHET: Mayús + clic recorre 1 → 2 → 3 → 4 → 1 golpes sin apagar
             nunca la casilla, y conserva el acento; en una apagada la enciende
             con uno, para que el gesto no quede muerto. Mayús + arrastrar
             reparte ese mismo número por donde pase. */
          const n = L0.pasos[i] ? (ratGolpes(L0.rat[i]) % RAT_MAX) + 1 : 1;
          if (!L0.pasos[i]) L0.pasos[i] = 1;
          L0.rat[i] = n;
          pintando = null; pintandoRat = n;
        } else {
          pintandoRat = 0;
          pintando = (L0.pasos[i] + 1) % 3;
          L0.pasos[i] = pintando;
          /* Apagar una casilla le devuelve su golpe único: si el ratchet se
             guardara escondido, volver a encenderla daría un redoble que nadie
             ha pedido. */
          if (!pintando) L0.rat[i] = 1;
        }
        pintaLinea(li); commit();
        arrastre(ev, {
          onMove: e2 => {
            const bajo = document.elementFromPoint(e2.clientX, e2.clientY);
            if (!bajo || bajo.dataset.bc !== dev.id || bajo.dataset.li == null) return;
            const lj = +bajo.dataset.li, ij = +bajo.dataset.i, Lj = lineas[lj];
            if (pintandoRat) {
              if (Lj.pasos[ij] && ratGolpes(Lj.rat[ij]) === pintandoRat) return;
              if (!Lj.pasos[ij]) Lj.pasos[ij] = 1;
              Lj.rat[ij] = pintandoRat;
            } else {
              if (pintando === null || Lj.pasos[ij] === pintando) return;
              Lj.pasos[ij] = pintando;
              if (!pintando) Lj.rat[ij] = 1;
            }
            pintaLinea(lj); commit();
          },
          onEnd: () => { pintando = null; pintandoRat = 0; }
        });
      };
      cells.appendChild(c); fCel.push(c);
    }
    celdas.push(fCel);
    fila.appendChild(cells);
    sPasos.appendChild(fila);
    pintaLinea(li);
  });
  wrap.appendChild(sPasos);

  // ---------- sección de ajustes ----------
  const sAj = el('div', 'sect');
  sAj.appendChild(el('div', 'stitle', 'AJUSTES'));
  const aju = el('div', 'aju');
  const mandos = el('div', 'mandos');
  const byKey = {}; MIDIFX.beatcells.p.forEach(d => byKey[d.k] = d);
  ['vel', 'acc', 'gate'].forEach(k => mandos.appendChild(c1Knob(byKey[k], dev, apply)));
  /* EL GROOVE, en el sitio que dejó el Swing: RECTO o AL GROOVE, que toca con
     el swing global de la barra —la misma función que los clips—. La celda es
     la de los paneles genéricos —rótulo encima y botón—, la misma que llevan
     ARPeg y Turing Maschina para este mismo conmutador. */
  const grvCel = el('div', 'swcell');
  grvCel.append(el('div', 'lb', byKey.grv.n), swBoton(byKey.grv, dev, apply, { cls: '', ancho: 1 }));
  mandos.appendChild(grvCel);
  aju.appendChild(mandos);
  sAj.appendChild(aju);

  const bake = el('button', 'sw', 'Volcar a clip');
  bake.title = T('Convierte el patrón en un clip MIDI editable, desde el cabezal');
  bake.onclick = () => {
    const ch = curChannel.de(dev);
    if (!ch || ch.kind !== 'trk' || ch.t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const vivas = lineas.filter(L => !L.mute && L.pasos.some(v => v > 0));
    if (!vivas.length) { toast('No hay ningún paso encendido'); return; }
    /* La duración del clip no es «un compás» sino el punto en el que TODAS las
       líneas y el compás vuelven a coincidir: con una línea de 12 pasos en 4/4
       eso son tres compases. Redondear a uno cortaría el patrón por la mitad y
       el clip en bucle sonaría distinto de lo que se estaba oyendo. */
    const pasosCompas = Math.max(1, Math.round(P.sigN / BC_ST));
    let pasos = pasosCompas;
    vivas.forEach(L => { pasos = bcMcm(pasos, L.len); });
    const TOPE = pasosCompas * 32;               // 32 compases; más no es un clip, es un tema
    const recortado = pasos > TOPE;
    if (recortado) pasos = TOPE;
    const len = pasos * BC_ST;
    const at = volcarDesde();
    /* Se genera con la MISMA `fn` que usa el planificador, no con una segunda
       copia del recorrido: lo volcado y lo que se oye son la misma cosa. Y se
       genera RECTO, porque el clip ya se toca con el groove (`proyectoRecto`). */
    const brutas = MIDIFX.beatcells.fn(dev, [], at, at + len, proyectoRecto(P));
    const notas = brutas.map(x => ({ p: x.p, s: +(x.abs - at).toFixed(6), l: x.l, v: x.v }))
      .filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const donde = volcarClip(ch.t, { name: 'GridBeats', len, loop: true, loopLen: len, notes: notas }, at);
    renderAll();
    toast(notas.length + ' ' + T('notas volcadas en') + ' ' + (len / P.sigN) + ' ' + T('compás(es)')
      + (recortado ? ' · ' + T('el ciclo no cabía y se ha cortado a 32') : '') + donde);
  };
  /* DEBAJO de los mandos y no a su derecha (16-sep-2026, Lord Labsubs). Ahí
     abajo iba un renglón diciendo de dónde salen los destinos, y eso ya lo
     dice el título de la sección de pasos —«PADS DEL INSTRUMENTO» o
     «CROMÁTICO»—, que además se refresca solo al cambiar de kit. Quitado el
     renglón, el botón ocupa su sitio en vez de ensanchar los ajustes. */
  sAj.appendChild(bake);
  wrap.appendChild(sAj);

  /* ---------- el cabezal ----------
     Cada línea tiene su longitud, así que cada una va por un paso distinto.
     Sólo se toca el DOM cuando el paso cambia de verdad: esto corre en cada
     fotograma y son sesenta y cuatro casillas. */
  let ultimo = -2;
  PANEL_DRAW.push(() => {
    if (!celdas.length || !celdas[0].length || !celdas[0][0].isConnected) return;
    const k = (E && E.playing) ? Math.floor(E.position() / BC_ST + 1e-9) : -1;
    if (k === ultimo) return;
    ultimo = k;
    lineas.forEach((L, li) => {
      const n = clamp(Math.round(L.len), 1, BC_PASOS);
      const act = k < 0 ? -1 : ((k % n) + n) % n;
      celdas[li].forEach((c, i) => c.classList.toggle('now', i === act));
    });
  });

  return wrap;
}

/* ----------------------------------------------------------------------------
   MINISQ · el panel
   La secuencia entera a la vista: dieciséis columnas con su deslizador de
   altura y su estado debajo. Ver `minisqParams` para lo que hay detrás de
   cada mando y `msqIndice` para el recorrido.
   -------------------------------------------------------------------------- */
/* ----------------------------------------------------------------------------
   TBSTEP · la rejilla de pasos
   El `propio` de la sección PASOS de TBStep y de 3O3: dieciséis columnas, cada
   una con la NOTA en un deslizador —el de SQStep, con la nota que suena
   escrita debajo, sacada de `tbsAltura`—, la OCTAVA, el ESTADO, el ACENTO y el
   DESLIZAR. Delante, una columna con los rótulos de las filas.
   Lo que se dibuja según otros mandos —los pasos fuera de la longitud, las
   notas al cambiar Raíz, Octava o Escala, y el cabezal— lo pone al día un
   dibujante de `PANEL_DRAW`, y sólo cuando cambia: así ningún mando de las
   otras secciones tiene que acordarse de repintar la rejilla.
   -------------------------------------------------------------------------- */
const TBS_REPINTA = new Map();      // id de dispositivo → lo que repinta su rejilla
function tbsRepintar(dev) { const f = TBS_REPINTA.get(dev.id); if (f) f(); }
const TBS_NOTA_ALTO = 66;           // el alto del deslizador de la nota
function tbsRejilla(dev, apply) {
  const meta = INSTS[dev.type] || MIDIFX[dev.type];
  const byKey = {}; meta.p.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'tbs');
  const poner = (k, v) => { dev.params[k] = v; apply(k, v); };
  /* La columna de los rótulos. */
  const rot = el('div', 'tbcol tbrot');
  rot.append(elx('i', 'n', ' '), el('span', 'tbr tbrn', 'NOTA'), el('span', 'tbr', 'OCT.'),
    el('span', 'tbr', 'PASO'), el('span', 'tbr', 'ACENTO'), el('span', 'tbr', 'DESLIZ.'));
  wrap.appendChild(rot);
  const cols = [], notas = [], pintas = [];
  for (let i = 0; i < TBS_PASOS; i++) {
    const j = i + 1;
    const col = el('div', 'tbcol' + (i % 4 === 0 ? ' t' : ''));
    col.appendChild(elx('i', 'n', String(j)));
    const kb = c1Knob(Object.assign({}, byKey['n' + j], {
      desliz: 1, alto: TBS_NOTA_ALTO, corto: ' ',
      format: v => noteName(tbsAltura(Object.assign({}, dev.params, { ['n' + j]: v }), i, P))
    }), dev, apply);
    col.appendChild(kb); notas.push(kb);
    /* La octava: un clic sube, ⇧ + clic baja; de −2 a +2, dando la vuelta. */
    const bo = el('button', 'tbo');
    const verO = () => {
      const o = clamp(Math.round(+dev.params['o' + j]), -2, 2);
      bo.textContent = o > 0 ? '+' + o : o < 0 ? '−' + (-o) : '0';
      bo.classList.toggle('on', o !== 0);
      bo.title = T('Paso ') + j + ' · ' + T('octava') + ' ' + bo.textContent + ' · ' + T('⇧ + clic baja');
    };
    bo.onclick = ev => {
      H.push();
      let o = clamp(Math.round(+dev.params['o' + j]), -2, 2) + (ev.shiftKey ? -1 : 1);
      if (o > 2) o = -2; if (o < -2) o = 2;
      poner('o' + j, o); verO(); refrescarNotas(true);
    };
    restaurable(bo, () => 0, v => { poner('o' + j, v); verO(); refrescarNotas(true); }, 1);
    /* El estado: SILENCIO → NOTA → LIGADO, el botón de SQStep. */
    const be = el('button', 'est');
    const verE = () => {
      const e = clamp(Math.round(+dev.params['g' + j]), 0, 2);
      be.classList.toggle('on', e > 0); be.classList.toggle('lig', e === 2);
      const txt = T('Paso ') + j + ' · ' + T(TBS_EST[e]);
      be.title = txt; be.setAttribute('aria-label', txt);
    };
    be.onclick = () => { H.push(); poner('g' + j, (clamp(Math.round(+dev.params['g' + j]), 0, 2) + 1) % 3); verE(); };
    restaurable(be, () => 1, v => { poner('g' + j, v); verE(); }, 1);
    /* Acento y deslizar: dos conmutadores. */
    const conm = (k, cls, nombre) => {
      const b = el('button', cls);
      const ver = () => {
        const on = +dev.params[k + j] > 0.5;
        b.classList.toggle('on', on);
        const txt = T('Paso ') + j + ' · ' + T(nombre) + (on ? '' : ' · ' + T('no'));
        b.title = txt; b.setAttribute('aria-label', txt); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      b.onclick = () => { H.push(); poner(k + j, +dev.params[k + j] > 0.5 ? 0 : 1); ver(); };
      restaurable(b, () => 0, v => { poner(k + j, v); ver(); }, 1);
      return [b, ver];
    };
    const [ba, verA] = conm('a', 'tba', 'Acento');
    const [bs, verS] = conm('s', 'tbd', 'Deslizar');
    col.append(bo, be, ba, bs);
    pintas.push(() => { kb.setValue(+dev.params['n' + j]); verO(); verE(); verA(); verS(); });
    verO(); verE(); verA(); verS();
    wrap.appendChild(col); cols.push(col);
  }
  /* Las notas escritas: cambian con Raíz, Octava, Escala y la escala del
     proyecto. `forzar` tras tocar una octava de paso. */
  let firmaNotas = '';
  const refrescarNotas = forzar => {
    const f = [dev.params.root, dev.params.oct, dev.params.scl, P.key && P.key.scale, P.key && P.key.root].join('|');
    if (!forzar && f === firmaNotas) return;
    firmaNotas = f;
    notas.forEach((k, i) => k.setValue(+dev.params['n' + (i + 1)]));
  };
  const repintar = () => { pintas.forEach(f => f()); firmaNotas = ''; refrescarNotas(); };
  TBS_REPINTA.set(dev.id, repintar);
  /* El dibujante continuo: los pasos fuera de la vuelta, las notas y el
     cabezal, cada uno sólo cuando cambia. El cabezal va por `msqIndice`, la
     misma función que toca. En 3O3 con el secuenciador apagado no hay rejilla. */
  let ultLen = -1, ultK = -2, ultAct = -2;
  PANEL_DRAW.push(() => {
    if (!wrap.isConnected) return;
    const n = clamp(Math.round(+dev.params.len), 1, TBS_PASOS);
    if (n !== ultLen) { ultLen = n; cols.forEach((c, i) => c.classList.toggle('fuera', i >= n)); }
    refrescarNotas(false);
    const st = msqPaso(dev.params.paso, P);
    const k = (E && E.playing) ? Math.floor(E.position() / st + 1e-9) : -1;
    if (k === ultK && ultAct !== -2) return;
    ultK = k;
    const act = k < 0 ? -1 : msqIndice(k, n, clamp(Math.round(+dev.params.dir), 0, 3));
    if (act === ultAct) return;
    ultAct = act;
    cols.forEach((c, i) => c.classList.toggle('now', i === act));
  });
  return wrap;
}

function minisqPanel(dev, apply) {
  const wrap = el('div', 'sq');
  const byKey = {}; MIDIFX.minisq.p.forEach(d => byKey[d.k] = d);
  const push = () => H.push();
  const sect = t => { const x = el('div', 'sect'); x.appendChild(el('div', 'stitle', t)); return x; };
  /* Los mandos que cambian el DIBUJO repintan al aplicar. Es la misma regla
     que en los paneles por secciones: un control que cambia lo que se ve
     repinta lo que se ve, o no existe. Son de dos clases:
     · `len` y `dir` cambian QUÉ PASOS entran en la vuelta → `pinta`.
     · `root`, `oct`, `range` y `scl` cambian la NOTA de los dieciséis, que es
       lo que está escrito debajo de cada deslizador → `refrescar`. */
  const apDib = (k, v) => { apply(k, v); pinta(); };
  const apNota = (k, v) => { apply(k, v); refrescar(); };

  // ---------- la columna de pasos ----------
  const sPasos = sect('PASOS');
  const dado = el('button', 'dado');
  dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
  dado.title = T('Sortea alturas y estados nuevos. No toca la longitud');
  dado.setAttribute('aria-label', T('Sortea alturas y estados nuevos. No toca la longitud'));
  dado.onclick = () => { push(); msqSortear(dev); refrescar(); apply('a1', dev.params.a1); };
  sPasos.firstChild.appendChild(dado);

  const rej = el('div', 'rej');
  const cols = [], mandos = [], botes = [];
  const EST = ['OFF', 'ON', 'LIGADO'];
  for (let i = 0; i < MSQ_PASOS; i++) {
    const col = el('div', 'col' + (i % 4 === 0 ? ' t' : ''));
    col.appendChild(elx('i', 'n', String(i + 1)));
    /* `corto: ' '` quita el rótulo de debajo del deslizador: dieciséis veces
       «Altura» no dice nada que no diga el número de arriba. El nombre sigue
       entero en `aria` y en el tooltip, que es donde hace falta.
       Y en su sitio va LA NOTA, no el 0,43 que se guarda: la altura de un paso
       es un número interno y lo que se quiere saber mirando la columna es qué
       va a sonar. Sale de `msqAltura`, la misma cuenta que toca, así que
       cambiar Raíz, Octava, Rango o Escala reescribe los dieciséis nombres y
       se ve la transposición o la escala antes de darle a reproducir. */
    const kb = c1Knob(Object.assign({}, byKey['a' + (i + 1)],
      { desliz: 1, alto: MSQ_ALTO, corto: ' ',
        format: v => noteName(msqAltura(Object.assign({}, dev.params, { ['a' + (i + 1)]: v }), i, P)) }),
      dev, apply);
    col.appendChild(kb); mandos.push(kb);

    const b = el('button', 'est');
    const ek = 's' + (i + 1), rk = 'r' + (i + 1);
    const verEst = () => {
      const e = clamp(Math.round(dev.params[ek]), 0, 2);
      const r = e === 1 ? ratGolpes(dev.params[rk]) : 1;
      b.classList.toggle('on', e > 0);
      b.classList.toggle('lig', e === 2);
      ratDibujar(b, r);
      const txt = T('Paso ') + (i + 1) + ' · ' + T(EST[e]) + (r > 1 ? ' · ' + r + ' ' + T('golpes') : '');
      b.title = txt + ' · ' + T('⇧ + clic: golpes dentro del paso');
      b.setAttribute('aria-label', txt);
    };
    verEst();
    /* El último Mayús + clic, para que dos seguidos —de 1 a 3 golpes— no
       cuenten como el doble clic que devuelve el paso a ON. */
    let ultMayus = -1e9;
    b.onclick = ev => {
      push();
      const e0 = clamp(Math.round(dev.params[ek]), 0, 2);
      if (ev.shiftKey) {
        /* RATCHET: Mayús + clic recorre 1 → 2 → 3 → 4 → 1 golpes. Un paso
           en OFF o LIGADO pasa a ON con uno: los golpes atacan, y un paso que
           no ataca no los tiene. */
        ultMayus = performance.now();
        const n = e0 === 1 ? (ratGolpes(dev.params[rk]) % RAT_MAX) + 1 : 1;
        dev.params[ek] = 1; dev.params[rk] = n;
        verEst(); apply(ek, 1); apply(rk, n);
        return;
      }
      const e = (e0 + 1) % 3;
      dev.params[ek] = e;
      /* Dejar de atacar le devuelve el golpe único, como apagar una casilla
         de BeatCells: un ratchet escondido volvería sin que nadie lo pida. */
      if (e !== 1 && ratGolpes(dev.params[rk]) !== 1) { dev.params[rk] = 1; apply(rk, 1); }
      verEst(); apply(ek, e);
    };
    /* El doble clic no toca los golpes: sus dos clics pasan por LIGADO u OFF,
       que ya los devuelven a uno. */
    restaurable(b, () => (performance.now() - ultMayus < 250 ? undefined : 1), v => {
      dev.params[ek] = v; verEst(); apply(ek, v);
    }, 1);
    col.appendChild(b); botes.push(verEst);
    rej.appendChild(col); cols.push(col);
  }
  sPasos.appendChild(rej);
  wrap.appendChild(sPasos);

  /* Tras el dado hay que redibujar los dieciséis deslizadores, y un mando no
     se redibuja solo: `makeKnob` deja `setValue` para eso. */
  const refrescar = () => {
    mandos.forEach((k, i) => k.setValue(dev.params['a' + (i + 1)]));
    botes.forEach(f => f());
  };

  /* ---------- los tres bloques de mandos ----------
     Un parámetro enumerado va de PASTILLA y no de mando, como en el panel
     genérico: «ESCALA DEL PROYECTO» no cabe en la cifra de un mando de 38 px
     y salía cortado. La pastilla lleva el rótulo entero y además ocupa una
     fila en vez de las dos de un mando. */
  const bloque = (tit, claves, extra) => {
    const x = sect(tit);
    const g = el('div', 'mandos');
    const pil = el('div', 'pils');
    claves.forEach(k => {
      const d = byKey[k];
      const ap = (k === 'len' || k === 'dir') ? apDib
        : (k === 'root' || k === 'oct' || k === 'range' || k === 'scl') ? apNota : apply;
      if (d.sw) pil.appendChild(swBoton(d, dev, ap));
      else g.appendChild(c1Knob(d, dev, ap));
    });
    if (g.childNodes.length) x.appendChild(g);
    if (pil.childNodes.length) x.appendChild(pil);
    if (extra) x.appendChild(extra);
    wrap.appendChild(x);
  };
  bloque('SECUENCIA', ['len', 'paso', 'dir']);
  bloque('ALTURA', ['root', 'oct', 'range', 'scl']);

  // ---------- volcar a clip ----------
  /* Clase propia además de la pastilla: en esta sección hay pastillas de
     parámetro con la misma `sw`, y «el primer `.sw` del panel» no es el
     volcado. Un botón que hace algo se busca por lo que hace. */
  const bake = el('button', 'sw volcar', 'Volcar a clip');
  bake.title = T('Convierte la secuencia en un clip MIDI editable, desde el cabezal');
  bake.onclick = () => {
    const ch = curChannel.de(dev);
    if (!ch || ch.kind !== 'trk' || ch.t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const n = clamp(Math.round(dev.params.len), 1, MSQ_PASOS);
    const st = msqPaso(dev.params.paso, P);
    /* La vuelta no dura `n` pasos en las cuatro direcciones: ALTERNA tarda
       2n−2 en volver al principio. Y el clip tiene que cerrar además con el
       compás, o en bucle se desfasaría contra el proyecto. `pasosCompas` es
       cuántos pasos hacen falta para caer otra vez en una barra: con pasos
       de compás o más, uno; con 1/2 en 3/4, tres —tres blancas son dos
       compases—, que el redondeo de antes daba por dos. */
    const vuelta = Math.round(dev.params.dir) === 2 && n > 2 ? 2 * n - 2 : n;
    const compas = msqCompas(P);
    let pasosCompas = 1;
    while (pasosCompas < 96) {
      const q = pasosCompas * st / compas;
      if (Math.abs(q - Math.round(q)) < 1e-6) break;
      pasosCompas++;
    }
    let pasos = bcMcm(pasosCompas, vuelta);
    // 32 compases: más no es un clip. En pasos, redondeando a una vuelta de barra
    const TOPE = Math.max(pasosCompas, Math.floor(32 * compas / st / pasosCompas) * pasosCompas);
    const recortado = pasos > TOPE;
    if (recortado) pasos = TOPE;
    const len = pasos * st;
    const at = volcarDesde();
    /* Con la MISMA `fn` que usa el planificador, no con una segunda copia del
       recorrido: lo volcado y lo que se oye son la misma secuencia, groove
       incluido. */
    const brutas = MIDIFX.minisq.fn(dev, [], at, at + len, proyectoRecto(P));   // recto: el clip pone el groove
    const notas = brutas.map(x => ({ p: x.p, s: +(x.abs - at).toFixed(6), l: x.l, v: x.v }))
      .filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const donde = volcarClip(ch.t, { name: 'SQStep', len, loop: true, loopLen: len, notes: notas }, at);
    renderAll();
    toast(notas.length + ' ' + T('notas volcadas en') + ' ' + (+(len / compas).toFixed(2)) + ' ' + T('compás(es)')
      + (recortado ? ' · ' + T('el ciclo no cabía y se ha cortado a 32') : '') + donde);
  };
  bloque('VOZ', ['gate', 'vel', 'grv'], bake);

  /* ---------- lo que cambia al mover Pasos o Dirección ----------
     Los pasos que quedan fuera de la longitud siguen ahí —acortar y volver a
     alargar no borra nada— pero se atenúan para que se vea dónde acaba la
     vuelta. */
  function pinta() {
    const n = clamp(Math.round(dev.params.len), 1, MSQ_PASOS);
    cols.forEach((c, i) => c.classList.toggle('fuera', i >= n));
  }
  pinta();

  /* ---------- el cabezal ----------
     Por `msqIndice`, que es la misma función que toca: con AL REVÉS o ALTERNA el
     cabezal va por donde va la música y no de izquierda a derecha. Sólo se
     toca el DOM cuando el paso cambia de verdad; esto corre en cada
     fotograma. */
  let ultimo = -2;
  PANEL_DRAW.push(() => {
    if (!cols.length || !cols[0].isConnected) return;
    const st = msqPaso(dev.params.paso, P);
    const k = (E && E.playing) ? Math.floor(E.position() / st + 1e-9) : -1;
    if (k === ultimo) return;
    ultimo = k;
    const n = clamp(Math.round(dev.params.len), 1, MSQ_PASOS);
    const act = k < 0 ? -1 : msqIndice(k, n, clamp(Math.round(dev.params.dir), 0, 3));
    cols.forEach((c, i) => c.classList.toggle('now', i === act));
  });

  return wrap;
}

function monitorPanel(dev, apply) {
  const byKey = {}; MIDIFX.monitor.p.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'mon');
  const sect = (t, cls) => { const s2 = el('div', 'sect' + (cls ? ' ' + cls : '')); s2.appendChild(el('div', 'stitle', t)); return s2; };
  const sw = k => {
    const d = byKey[k], b = el('button', 'sw');
    const upd = () => {
      /* Las dos piezas por separado: componer y traducir después busca una
         clave que no existe y deja el rotulo entero en castellano. */
      b.textContent = T(d.n).toUpperCase() + ' ' + T(d.sw[Math.round(dev.params[k])] || '?');
      b.classList.toggle('on', Math.round(dev.params[k]) > 0);
    };
    upd(); b.title = T(d.h || d.n);
    b.onclick = () => {
      H.push();
      dev.params[k] = (Math.round(dev.params[k]) + 1) % d.sw.length;
      upd(); apply(k, dev.params[k]);
    };
    restaurable(b, () => d.d, v => { dev.params[k] = v; upd(); apply(k, v); }, 1);
    return b;
  };

  const s1 = sect('QUÉ SE MIRA');
  ['notas', 'cc', 'at', 'bend', 'otros'].forEach(k => s1.appendChild(sw(k)));
  wrap.appendChild(s1);

  const s2 = sect('CANAL');
  s2.appendChild(c1Knob(Object.assign({}, byKey.canal, { format: v => (v | 0) === 0 ? T('TODOS') : String(v | 0) }), dev, apply));
  s2.appendChild(sw('pausa'));
  wrap.appendChild(s2);

  const s3 = sect('ENTRADA', 'crece');
  const cab = s3.firstChild;
  const cuenta = el('span', 'cuenta', '0');
  const limp = el('button', 'sw mini', 'LIMPIAR');
  limp.title = T('Vacía la lista');
  limp.onclick = () => { const st = monEstado(dev.id); st.ev.length = 0; st.pend.length = 0; ultima = 0; filas.innerHTML = ''; pinta(); };
  cab.append(cuenta, limp);
  const log = el('div', 'monlog');
  const filas = el('div', 'filas');
  log.appendChild(filas);
  s3.appendChild(log);
  wrap.appendChild(s3);

  let ultima = 0;                       // último número de secuencia ya pintado
  function pinta() {
    const st = monEstado(dev.id);
    st.sucio = false;
    cuenta.textContent = st.ev.length ? st.ev.length + (st.ev.length >= MON_MAX ? '+' : '') + ' ev' : T('a la espera');
    const nuevas = st.ev.filter(e => e.i > ultima);
    if (!nuevas.length && filas.childElementCount) return;
    if (!st.ev.length) {
      /* Con `elx` y no interpolando el texto dentro del HTML: `el()` traduce la
         cadena ENTERA, y una traducible metida dentro de otra no es clave de
         nada. Se traduce la pieza y se mete ya traducida. */
      filas.innerHTML = '';
      filas.appendChild(elx('div', 'vacio', T('Nada todavía. Toca el teclado MIDI o reproduce el arreglo.')));
      return;
    }
    if (filas.firstChild && filas.firstChild.className === 'vacio') filas.innerHTML = '';
    const abajo = log.scrollTop + log.clientHeight >= log.scrollHeight - 12;
    let h = '';
    nuevas.forEach(e => {
      const [tipo, dato, val, cls] = monTexto(e);
      h += `<div class="f ${cls}"><span class="n">${e.i}</span><span class="ps">${e.pos}</span>`
        + `<span class="tp">${tipo}</span><span class="ch">${e.ch ? 'c' + e.ch : ''}</span>`
        + `<span class="dt">${dato}</span><span class="vl">${val}</span>`
        + `<span class="or">${e.src === 'clip' ? 'clip' : e.src === 'tecla' ? 'tecla' : 'ext'}</span></div>`;
    });
    ultima = st.ev[st.ev.length - 1].i;
    filas.insertAdjacentHTML('beforeend', h);
    while (filas.childElementCount > MON_MAX) filas.removeChild(filas.firstChild);
    if (abajo) log.scrollTop = log.scrollHeight;
  }
  MON_PINTA.push(pinta);
  pinta();
  return wrap;
}

})(); // ── fin de los nombres propios
