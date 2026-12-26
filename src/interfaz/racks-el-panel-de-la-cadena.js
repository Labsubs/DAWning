/* ============================================================================
   RACKS · EL PANEL DE LA CADENA (fase 1, 15-nov-2026)
   El panel de una Cadena es su LISTA DE RAMAS: una fila por rama con su
   nombre, su volumen (dB), su paneo y sus botones M y S. Pulsar el nombre la
   ELIGE: los dispositivos de la rama elegida salen en la vista detrás del
   panel, dentro de un corchete del color de Cadenas, y lo que se añade con el
   botón derecho sobre el panel o el corchete va a esa rama. Doble clic en el
   nombre, para renombrarla.
   El color de Cadenas tiñe la cabecera, la lista y el corchete; los
   dispositivos de dentro llevan el de su familia.
   ALTO: ocho ramas (`RACK_RAMAS_MAX`) caben en los 234 px de una sección de
   Raids con su cabecera y el botón de añadir; por eso no hay más.
   Volumen y paneo son CAMPOS, no mandos (convenciones: una cifra con unidad
   que casi siempre se pone redonda), con `makeDrag`: teclear, arrastrar en
   vertical y doble clic a fábrica.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rackEnPlegada, rackPlegada, rackPlegar, rackPanel, rackRenombrarMacro, rackAñadirRama, rackQuitarRama, rackCorchete });
/* ============================================================================
   RACKS · PLEGAR UNA CADENA (fase 11, 16-nov-2026)
   Una Cadena plegada se queda en lo que se toca en directo: su panel, en las
   ocho macros (y el selector, en la de instrumentos), sin la columna de
   asignaciones, ni la de ramas, ni las zonas —de 750 a 280 px de ancho, más o
   menos—; y su corchete, en una tira estrecha que dice cuántas ramas y
   dispositivos lleva y que se despliega al pulsarla. Se pliega con el botón de
   su cabecera o con el botón derecho. Es de la vista: se guarda con el
   proyecto (`dev.plegada`) pero no es un paso de deshacer, y no cambia nada de
   lo que suena. Si lo elegido está dentro —lo acaba de añadir el menú, el
   Push o el MCP—, la Cadena se ENSEÑA desplegada mientras lo esté, sin
   tocar el modelo (`rackPlegada`).
   ========================================================================== */
/* Las Cadenas plegadas del canal elegido que tienen dentro este id, en texto:
   si cambia al elegir otro, hay que repintar (si no, no: repintar a mitad de
   un clic sobre un mando se llevaría el arrastre). */
function rackEnPlegada(id) {
  if (!id) return '';
  const c = typeof curChannel === 'function' ? curChannel() : null, b = c && (c.t || c);
  return b ? devsDe(b).filter(d => d.plegada && esRack(d.type) && rackTieneDentro(d, id)).map(d => d.id).join() : '';
}
function rackPlegada(dev) {
  return !!(dev && dev.plegada) && !(DEV_ELEGIDO && rackTieneDentro(dev, DEV_ELEGIDO));
}
function rackPlegar(dev, v) {
  if (!dev || !esRack(dev.type)) return false;
  dev.plegada = v == null ? !dev.plegada : !!v;
  if (!dev.plegada) delete dev.plegada;          // desplegada es lo de siempre: no se guarda nada
  marcarModificado();
  renderChain();
  return true;
}
/* Cuántas ramas y dispositivos lleva dentro, a cualquier profundidad. */
function rackCuenta(dev) {
  let k = 0;
  devRamas(dev).forEach(rm => devsRecorrer(rm, () => { k++; }));
  return { ramas: devRamas(dev).length, devs: k };
}
function rackPanel(dev, ap) {
  const caja = el('div', 'rkpan');
  if (rackPlegada(dev)) {
    caja.classList.add('plegada');
    caja.append(rackColMacros(dev, ap)[0]);          // sólo las macros
    return caja;
  }
  caja.append(...rackColMacros(dev, ap), rackColRamas(dev));
  if (INSTS[dev.type]) caja.appendChild(rackColZonas(dev));     // la Cadena de instrumentos
  return caja;
}
/* LAS MACROS: ocho mandos en dos filas de cuatro y, en la columna de al lado,
   lo que mueve la elegida —pulsar un mando la elige—, con su rango: hasta
   nueve destinos por macro (`RACK_ASIG_MAX`), los que caben en 234 px. El mando es `c1Knob`, el
   de todos: doble clic a fábrica, teclado, rueda, mapeo por MIDI y la marca
   de automatización. Elegir no repinta la vista: repintar en mitad del
   arrastre se llevaría el arrastre. */
/* Renombrar una macro en el sitio de `nodo` —su nombre debajo del mando, o la
   cabecera de la columna de asignaciones— (RACKS · DOCE MACROS). Intro o salir
   lo guardan; Esc, no; vacío vuelve a «Macro N». Un paso de deshacer. */
function rackRenombrarMacro(dev, m, nodo) {
  if (!nodo || !nodo.isConnected) return;
  const inp = el('input', 'rkren'); inp.value = (dev.macNom || [])[m] || ''; inp.placeholder = T('Macro') + ' ' + (m + 1);
  let hecho = false;
  const fin = ok => {
    if (hecho) return; hecho = true;
    const v = inp.value.trim().slice(0, 24);
    if (ok && v !== ((dev.macNom || [])[m] || '')) { H.push(); (dev.macNom || (dev.macNom = []))[m] = v; }
    renderChain();
  };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); };
  inp.onblur = () => fin(true);
  inp.onpointerdown = e => e.stopPropagation();
  nodo.replaceWith(inp); inp.focus(); inp.select();
}
function rackColMacros(dev, ap) {
  const col = el('div', 'rkcol rkmacs');
  const cab = el('div', 'rkcab'); cab.append(el('span', 'rkc1', 'MACROS'));
  const rej = el('div', 'rkmrej');
  const asig = el('div', 'rkcol rkasig');
  const ficha = DEVICES[dev.type] || INSTS[dev.type];
  const defs = (ficha.p || []).filter(d => /^m\d+$/.test(d.k));
  const celdas = [];
  const pintarAsig = () => {
    const m = rackMacSel(dev);
    celdas.forEach((c, i) => c.classList.toggle('sel', i === m));
    asig.innerHTML = '';
    const t = el('div', 'rkatit');
    const nom = el('span', 'rkanom'); nom.textContent = rackMacNombre(dev, m);
    nom.title = T('Doble clic para renombrar la macro');
    nom.ondblclick = () => rackRenombrarMacro(dev, m, nom);
    t.append(nom, el('span', 'rkacol', 'DESDE'), el('span', 'rkacol', 'HASTA'), el('span', 'rkacx', ''));
    asig.appendChild(t);
    const mias = rackAsig(dev).filter(a => a.m === m);
    if (!mias.length) { asig.appendChild(el('div', 'rkavacia', 'Botón derecho sobre un mando de dentro ▸ Asignar a macro.')); return; }
    const lista = el('div', 'rkalista');          // con tope: ocho a la vista
    asig.appendChild(lista);
    mias.forEach(a => {
      const fila = el('div', 'rkafila');
      const n = rackDestNombre(dev, a.d);
      const lb = el('span', 'rkadest' + (n ? '' : ' muerto'));
      lb.textContent = n || ('⚠ ' + T('ya no está'));
      lb.title = n || a.d;
      const campo = k => {
        const inp = el('input', 'num rka' + k);
        inp.value = Math.round(a[k] == null ? (k === 'hasta' ? 100 : 0) : +a[k]);
        inp.title = T(k === 'desde' ? 'Con la macro a 0: cuánto se mueve el mando, en % de su recorrido' : 'Con la macro a 100: cuánto se mueve el mando, en % de su recorrido');
        let empujado = false;
        inp.addEventListener('pointerdown', () => { empujado = false; }, true);
        const pon = v => { if (!empujado) { H.push(); empujado = true; } a[k] = clamp(Math.round(+v || 0), -100, 100); };
        inp.onchange = () => { pon(parseFloat(inp.value)); inp.value = a[k]; empujado = false; };
        makeDrag(inp, v => pon(v), k === 'hasta' ? 100 : 0);
        return inp;
      };
      const x = el('button', 'dbtn rkms rkquita', '✕');
      x.title = T('Quitar de la macro');
      x.onclick = () => rackDesasignar(dev, m, a.d);
      fila.append(lb, campo('desde'), campo('hasta'), x);
      lista.appendChild(fila);
    });
  };
  defs.forEach((d, i) => {
    const c = el('div', 'rkmk'); c.dataset.m = i;
    const def = Object.assign({}, d, { n: rackMacNombre(dev, i), corto: rackMacNombre(dev, i) });
    const k = c1Knob(def, dev, ap, { size: 30 });
    const kl = k.querySelector('.kl');
    if (kl) {
      kl.textContent = rackMacNombre(dev, i);          // un nombre no se traduce
      /* Doble clic en el nombre de debajo: renombrarla ahí mismo, también
         con la Cadena plegada (RACKS · DOCE MACROS). */
      kl.title = T('Doble clic para renombrar la macro');
      kl.classList.add('rkmren');
      kl.ondblclick = e => { e.stopPropagation(); rackRenombrarMacro(dev, i, kl); };
    }
    c.appendChild(k);
    const n = rackAsig(dev).filter(a => a.m === i).length;
    if (n) c.classList.add('conasig');
    c.addEventListener('pointerdown', () => { if (rackMacSel(dev) !== i) { dev.macSel = i; pintarAsig(); } }, true);
    celdas.push(c); rej.appendChild(c);
  });
  col.append(cab, rej);
  pintarAsig();
  return [col, asig];
}
/* LAS RAMAS: una fila por rama con su nombre, su volumen (dB), su paneo y sus
   botones M y S. Pulsar el nombre la elige; doble clic, la renombra. */
function rackColRamas(dev) {
  /* RACKS · LOS REPARTOS: con bandas o transitorio y cuerpo, una columna
     más (el corte, o la sensibilidad y la duración). */
  const rep = rackRep(dev), conCol = rep === 'bandas' || rep === 'trans', usadas = repUsadas(dev);
  const caja = el('div', 'rkcol rkramas' + (conCol ? ' conrep' : ''));
  const rs = devRamas(dev), sel = rackRamaSel(dev);
  const noms = [];
  const renombrar = () => noms.forEach(([b, j]) => { if (b.isConnected && !(rs[j] && rs[j].name)) b.textContent = rackRamaNombre(dev, j); });
  const mezcla = () => { const h = manejadorDe(dev); if (h && h.mezcla) h.mezcla(); };
  const cab = el('div', 'rkcab');
  cab.append(el('span', 'rkc1', 'RAMAS'), ...(conCol ? [el('span', 'rkcx', rep === 'bandas' ? 'Hz' : '')] : []), el('span', 'rkcv', 'dB'), el('span', 'rkcp', 'PAN'), el('span', 'rkcm', ''));
  caja.appendChild(cab);
  const lista = el('div', 'rklista');
  rs.forEach((rm, i) => {
    const sobra = !!rep && i >= usadas;                // con este reparto no recibe nada
    const fila = el('div', 'rkrama' + (i === sel ? ' sel' : '') + (sobra ? ' sinrep' : ''));
    fila.dataset.rama = rm.id;
    const nom = el('button', 'rknom');
    nom.textContent = rackRamaNombre(dev, i);          // un nombre no se traduce
    nom.title = T('Elegir la rama · doble clic para renombrarla');
    if (sobra) nom.title = T('Con este reparto, esta rama no recibe nada') + ' · ' + nom.title;
    noms.push([nom, i]);
    nom.onclick = () => { if (dev.ramaSel === i) return; dev.ramaSel = i; DEV_ELEGIDO = dev.id; renderChain(); };
    nom.ondblclick = () => {
      const inp = el('input', 'rkren'); inp.value = rm.name || '';
      inp.placeholder = rackRamaNombre(dev, i);
      let hecho = false;
      const fin = ok => {
        if (hecho) return; hecho = true;
        const v = inp.value.trim().slice(0, 40);
        if (ok && v !== (rm.name || '')) { H.push(); rm.name = v; }
        renderChain();
      };
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); };
      inp.onblur = () => fin(true);
      nom.replaceWith(inp); inp.focus(); inp.select();
    };
    /* Un campo numérico: un gesto, un paso de deshacer (el empujón va al
       primer movimiento, no a cada píxel). */
    const campo = (k, min, max, fab, tit) => {
      const inp = el('input', 'num rk' + k);
      inp.value = Math.round(+rm[k] || 0); inp.title = T(tit);
      let empujado = false;
      inp.addEventListener('pointerdown', () => { empujado = false; }, true);
      const pon = v => {
        if (!empujado) { H.push(); empujado = true; }
        rm[k] = clamp(Math.round(+v || 0), min, max); mezcla();
      };
      inp.onchange = () => { pon(parseFloat(inp.value)); inp.value = rm[k]; empujado = false; };
      makeDrag(inp, v => pon(v), fab);
      return inp;
    };
    const boton = (k, rot, tit) => {
      const b = el('button', 'dbtn rkms rk' + k + (rm[k] ? ' on' : ''), rot);
      b.title = T(tit);
      b.setAttribute('aria-pressed', rm[k] ? 'true' : 'false');
      b.onclick = () => { H.push(); rm[k] = !rm[k]; mezcla(); renderChain(); };
      return b;
    };
    const cpan = campo('pan', -100, 100, 0, 'Paneo de la rama');
    if (rep === 'ms') { cpan.disabled = true; cpan.title = T('Con M/S, el paneo no se usa'); }
    fila.append(nom, ...(conCol ? [repCampo(dev, i, renombrar)] : []), campo('vol', -60, 12, 0, 'Volumen de la rama (dB)'), cpan,
      boton('mute', 'M', 'Silenciar la rama'), boton('solo', 'S', 'Solo de la rama'));
    lista.appendChild(fila);
  });
  caja.appendChild(lista);
  const mas = el('button', 'dbtn rkmas', '+ Rama');
  mas.title = T('Añadir rama');
  mas.disabled = rs.length >= repTope(dev);           // con un reparto, las que usa
  mas.onclick = () => rackAñadirRama(dev);
  /* El reparto, al lado (sólo en la Cadena de efectos): en la fila del botón,
     para no sumar alto. */
  if (DEVICES[dev.type]) { const pie = el('div', 'rkpie'); pie.append(mas, repBoton(dev)); caja.appendChild(pie); }
  else caja.appendChild(mas);
  return caja;
}
function rackAñadirRama(dev) {
  if (devRamas(dev).length >= repTope(dev)) return false;          // con un reparto, las que usa
  H.push();
  dev.ramas.push(rackRamaNueva());
  dev.ramaSel = dev.ramas.length - 1; DEV_ELEGIDO = dev.id;
  E.rehacerCadenas(); renderAll();
  return true;
}
function rackQuitarRama(dev, id, t) {
  const rs = devRamas(dev), i = rs.findIndex(r => r.id === id);
  if (i < 0 || rs.length < 2) return false;
  H.push();
  rs.splice(i, 1);
  dev.ramaSel = clamp(rackRamaSel(dev), 0, rs.length - 1);
  if (t) autoPodar(t);                 // los carriles de lo que se va, con ello
  rackPodarAsig({ chain: [dev] });     // y sus asignaciones a macros
  E.rehacerCadenas(); renderAll();
  return true;
}
/* El corchete: los dispositivos de la rama elegida, detrás del panel de la
   Cadena. Cada panel sale marcado `rfx` —no `fx`—, con la Cadena y la rama:
   así la barra de soltar (`chDonde`) no los cuenta entre los de arriba, y el
   menú del botón derecho sabe en qué lista están. */
function rackCorchete(dev, pintar, desconocido, marcar) {
  /* Plegada: una tira que dice lo que lleva y se despliega al pulsarla
     (RACKS · PLEGAR UNA CADENA). Sin `data-rack`: ahí no se suelta nada. */
  if (rackPlegada(dev)) {
    const k = rackCuenta(dev);
    const tira = el('div', 'rkcorchete fam-rack rkplegado');
    tira.dataset.plegada = dev.id;
    tira.textContent = k.ramas + ' ' + T(k.ramas === 1 ? 'rama' : 'ramas') + ' · ' + k.devs;
    tira.title = T('Desplegar la Cadena');
    tira.onclick = () => rackPlegar(dev, false);
    return tira;
  }
  const sel = rackRamaSel(dev), rm = devRamas(dev)[sel];
  const co = el('div', 'rkcorchete fam-rack');
  co.dataset.rack = dev.id;
  if (!rm) return co;
  co.dataset.rama = rm.id;
  co.title = rackRamaNombre(dev, sel);
  const ch = rm.chain || [];
  /* En una Cadena de instrumentos, el instrumento de la rama va el primero;
     y delante de él, su cadena MIDI (`rmfx`; RACKS · LA CADENA MIDI DE CADA RAMA). */
  if (INSTS[dev.type]) {
    const mc = rm.midiChain || [];
    mc.forEach((d, i) => {
      const p = MIDIFX[d.type] ? pintar(d, MIDIFX[d.type].p, false, 'midi', mc) : desconocido(d);
      marcar(p, 'rmfx', i, d);
      p.dataset.rack = dev.id; p.dataset.rama = rm.id;
      co.appendChild(p);
    });
    if (rm.inst && INSTS[rm.inst.type]) {
      const p = pintar(rm.inst, INSTS[rm.inst.type].p, true, 'rama', null);
      marcar(p, 'rinst', 0, rm.inst);
      p.dataset.rack = dev.id; p.dataset.rama = rm.id;
      co.appendChild(p);
    } else co.appendChild(el('div', 'iomsg rkvacia rksininst', 'Rama sin instrumento. Pulsa con el botón derecho ▸ Instrumento de la rama.'));
  }
  ch.forEach((d, i) => {
    const p = DEVICES[d.type] ? pintar(d, DEVICES[d.type].p, false, 'rama', ch) : desconocido(d);
    marcar(p, 'rfx', i, d);
    p.dataset.rack = dev.id; p.dataset.rama = rm.id;
    co.appendChild(p);
    /* Una Cadena de dentro, con su corchete dentro de éste (RACKS · ANIDAR). */
    if (esRack(d.type) && !pintar.fuera(d)) co.appendChild(rackCorchete(d, pintar, desconocido, marcar));
  });
  /* Los mandos de dentro que mueven una macro de esta Cadena, con su etiqueta
     (RACKS · LAS MACROS SE VEN). Una Cadena de dentro se pinta antes: si las
     dos lo mueven, la de fuera se añade a lo que ya puso la de dentro. */
  const enMac = new Map();
  rackAsig(dev).forEach(a => { if (a.d) (enMac.get(a.d) || enMac.set(a.d, []).get(a.d)).push(a.m); });
  if (enMac.size) co.querySelectorAll('.dpanel[data-dev] .kb[data-clave]').forEach(k => {
    const pn = k.closest('.dpanel[data-dev]');
    const ms = pn && enMac.get(autoClave({ id: pn.dataset.dev }, k.dataset.clave));
    if (!ms) return;
    const txt = [...new Set(ms)].sort((x, y) => x - y).map(m => m + 1).join('·');
    k.classList.add('enmacro');
    k.dataset.mac = k.dataset.mac ? k.dataset.mac + ' M' + txt : 'M' + txt;
    const qui = [...new Set(ms)].sort((x, y) => x - y).map(m => rackMacNombre(dev, m)).join(', ');
    k.title = (k.title ? k.title + ' · ' : '') + T('Lo mueve {m}').replace('{m}', qui);
  });
  if (!ch.length && !INSTS[dev.type]) co.appendChild(el('div', 'iomsg rkvacia', 'Rama vacía. Pulsa con el botón derecho para añadirle un efecto.'));
  return co;
}

})(); // ── fin de los nombres propios
