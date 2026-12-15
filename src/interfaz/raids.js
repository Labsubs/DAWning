/* ============================ RAIDS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mtxMultSel, rutaMultSel, mtxDosColumnas, lfoFila, raidsPanel });
/* Las ocho ranuras de la matriz en UN bloque de dos columnas por cuatro filas.
   La cuenta, medida: una fila mide 45 px, asi que cuatro piden 198 con sus
   huecos y la seccion 234 con el titulo y el relleno — que es EXACTAMENTE lo
   que pide la seccion MODULACION de Raids desde siempre, y el techo de la casa.
   Ocho filas seguidas pedirian 432.
   Lo usan Raids y Surgeon, que dibujan su panel a mano; HarmOSC llega a lo
   mismo por `matriz: { cols: 2 }` de `hPanel`. La fila la pone cada uno, que es
   lo unico que se diferencia entre ellos. */
/* El desplegable del multiplicador de una ranura, el mismo en todas las
   matrices —Raids, Surgeon y Texcel lo ponen en su fila; las de `hPanel`, en
   la suya—. Con un origen que no es un LFO se ESCONDE con `visibility`, que
   sigue midiendo: las ocho filas miden lo mismo y nada salta al cambiar de
   origen. `ver()` lo pone al día; se llama al cambiar el origen. */
function multSel(dev, k, d, apply, push, i, titulo) {
  const s3 = el('select', 's3');
  s3.setAttribute('aria-label', T('Multiplicador') + ' ' + i);
  s3.title = titulo;
  const act = Math.round(dev.params[k] ?? d.d);
  d.sw.forEach((n, j) => { const o = elx('option', '', n); o.value = j; if (act === j) o.selected = true; s3.appendChild(o); });
  s3.onpointerdown = push;
  s3.onchange = () => { dev.params[k] = +s3.value; apply(k, +s3.value); };
  restaurable(s3, () => d.d, v => { H.push(); dev.params[k] = v; s3.value = v; apply(k, v); });
  return s3;
}
function mtxMultSel(dev, i, d, apply, push) {
  const k = 'm' + i + 'x', ks = 'm' + i + 's';
  const s3 = multSel(dev, k, d, apply, push, i, T('Velocidad a la que esta ranura lee su LFO'));
  const ver = () => { s3.style.visibility = (d.lfos || []).includes(Math.round(dev.params[ks])) ? '' : 'hidden'; };
  ver();
  return { sel: s3, ver };
}
/* En una ruta de LeFou, ModMax o PeakMod (`r<i>x`) va SIEMPRE a la vista: lo
   que la ruta lee es el propio modulador, y no hay origen que lo deje sin
   sentido. */
function rutaMultSel(dev, i, d, apply) {
  return multSel(dev, 'r' + i + 'x', d, apply, () => H.push(), i, T('Velocidad a la que esta ruta lee el modulador'));
}
function mtxDosColumnas(filaMtx) {
  const r = el('div', 'row');
  const c1 = el('div', 'mtxcol'), c2 = el('div', 'mtxcol');
  const mitad = Math.ceil(MTX_RANURAS / 2);
  for (let i = 1; i <= MTX_RANURAS; i++) (i <= mitad ? c1 : c2).appendChild(filaMtx(i));
  r.append(c1, c2);
  return r;
}

/* ----------------------------------------------------------------------------
   UNA FILA DE LFO · la misma en Raids y en HarmOSC
   Forma y sincronía en una columna, y al lado la velocidad: o los hercios o la
   división del compás, nunca las dos, porque enseñar las dos es ocupar sitio
   para decir que una no hace nada.

   EL ALTO NO CAMBIA, y ése es el motivo de que esto exista. Las dos copias que
   había turnaban el mando y el botón con `display`, que no mide: al sincronizar
   desaparecía el mando y aparecía un tercer botón en la columna, y la fila
   pasaba de medir lo que mide un mando a medir tres botones apilados. Con los
   tres LFOs en SINC la sección de Raids pedía 260 px contra los 234 del techo
   —232 con la sincronía quitada— y el acordeón plegaba el panel. Ahora el mando
   y la división comparten LA MISMA celda y se turnan con `visibility`, que sí
   mide, que es como lo tenía Surgeon desde el principio.

   Y NO BAILA DE ANCHO: los tres botones van de ancho fijo, con todos sus
   rótulos superpuestos y el que no toca escondido. «Seno» y «Triángulo» miden
   distinto, y sin esto la columna se recolocaba en cada pulsación.

   Los rótulos salen de los `sw` de la ficha. No hay tabla nueva que mantener.
   `o.luego` es lo que haya que repintar después —HarmOSC reescribe los rótulos
   de su matriz, que nombran a los LFOs—.
   -------------------------------------------------------------------------- */
function lfoFila(dev, i, apply, byKey, o) {
  o = o || {};
  const luego = o.luego || (() => { });
  const kf = 'l' + i + 's', ky = 'l' + i + 'sy', kd = 'l' + i + 'dv', kr = 'l' + i + 'r';
  const df = byKey[kf], dy = byKey[ky], dd = byKey[kd], dr = byKey[kr];
  if (!df || !dy || !dd || !dr) return null;

  const bf = el('button', 'sw mini'), by = el('button', 'sw mini'), bd = el('button', 'sw mini');
  const pre = o.solo ? 'LFO · ' : 'LFO ' + i + ' · ';
  const verF = botonAnchoFijo(bf, df.sw.map(x => pre + T(x)));
  const verY = botonAnchoFijo(by, dy.sw.map(x => T(x)));
  const verD = botonAnchoFijo(bd, dd.sw.map(x => T(x)));

  /* La velocidad: el mando de hercios y el botón de división en la MISMA
     celda. Miden distinto —un mando 38 px y el botón veinte— y turnarse con
     `display` cambiaba el ancho de la fila al conmutar. */
  const vel = el('div', 'anchofijo velslot');
  const kHz = makeKnob(Object.assign({}, dr, { size: 36 }), +dev.params[kr],
    v => { dev.params[kr] = v; apply(kr, v); luego(); }, () => H.push());
  vel.append(kHz, bd);

  const upd = () => {
    verF(clamp(Math.round(dev.params[kf]), 0, df.sw.length - 1));
    verD(clamp(Math.round(dev.params[kd]), 0, dd.sw.length - 1));
    const on = dev.params[ky] > 0.5;
    verY(on ? 1 : 0);
    by.classList.toggle('on', on);
    kHz.classList.toggle('oculto', on);
    bd.classList.toggle('oculto', !on);
  };
  const ciclo = (b, k, d) => {
    b.onclick = () => {
      H.push();
      const v = (Math.round(dev.params[k]) + 1) % d.sw.length;
      dev.params[k] = v; apply(k, v); upd(); luego();
    };
    restaurable(b, () => d.d, v => { dev.params[k] = v; apply(k, v); upd(); luego(); }, 1);
  };
  ciclo(bf, kf, df); ciclo(by, ky, dy); ciclo(bd, kd, dd);
  bf.title = T(df.n); by.title = T(dy.n); bd.title = T(dd.n);
  upd();

  const cols = el('div', 'lfobot');
  cols.append(bf, by);
  const fila = el('div', 'row lfofila');
  fila.append(cols, vel);
  return fila;
}

function raidsPanel(dev, apply) {
  const defs = INSTS.raids.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'rd2');
  const sect = (t, extra) => {
    const s = el('div', 'sect');
    const tit = el('div', 'stitle', t);
    if (extra) { extra.style.marginLeft = 'auto'; tit.appendChild(extra); }
    s.appendChild(tit); return s;
  };
  const row = (...e) => { const r = el('div', 'row'); e.forEach(x => r.appendChild(x)); return r; };
  const push = () => H.push();
  const K = k => c1Knob(byKey[k], dev, apply);

  /* --- selector de modelo: UN DESPLEGABLE ---
     Fueron dos flechas y un rótulo hasta el 20-sep-2026. Las flechas obligan a
     recorrer veintinueve nombres a ciegas, de uno en uno, y eso es lo que hizo
     que Lord Labsubs creyera que algunos modelos estaban repetidos: no lo
     están —se midió—, pero doce de los veintinueve viven en tres rachas de
     nombres casi iguales y pasando de uno en uno no hay forma de situarse.
     El desplegable los enseña todos de golpe, agrupados por FAMILIA, y deja
     ir de CSAW a HAT en un gesto. Y se lleva por delante la pregunta de los
     topes: una lista desplegada tiene principio y final a la vista.

     LO QUE SE PIERDE, dicho: el doble clic de restablecer. En un desplegable
     el primer clic abre la lista del sistema y el segundo cae dentro de ella,
     así que el gesto no llega; ningún otro desplegable de DAWning lo lleva
     tampoco. El modelo de fábrica se vuelve a elegir a mano, que en una lista
     abierta cuesta lo mismo.

     La FAMILIA va en el título de la sección y no encima del desplegable, que
     es lo único que se aparta de lo pedido: los mandos del oscilador están
     alineados con los del filtro de al lado, y una línea más aquí los baja
     14 px. El título ya es una fila con hueco a la derecha, así que ahí el
     rótulo cuesta cero píxeles de alto. */
  const oscSect = (L, color) => {
    const fam = el('div', 'fam');
    const s = sect('OSCILADOR ' + L, fam);
    const sel = el('select', 'mdl');
    RAIDS_FAMILIAS.forEach(f => {
      const g = el('optgroup');
      g.label = T(f.n);
      for (let i = f.a; i <= f.z; i++) {
        const o = el('option', '', T(RAIDS_MODELS[i]));
        o.value = String(i);
        g.appendChild(o);
      }
      sel.appendChild(g);
    });
    const upd = () => {
      const i = Math.round(dev.params['m' + L]);
      if (+sel.value !== i) sel.value = String(i);
      fam.textContent = T(raidsFamilia(i));
    };
    sel.onchange = () => {
      const v = +sel.value;
      if (v === Math.round(dev.params['m' + L])) return;
      push();
      dev.params['m' + L] = v; apply('m' + L, v); upd();
    };
    s.append(sel);
    upd();
    s.appendChild(row(K('tim' + L), K('col' + L), K('lvl' + L)));
    s.appendChild(row(K('oct' + L), K('sem' + L), K('fin' + L)));
    return s;
  };
  wrap.appendChild(oscSect('A', TEMA.amber));
  wrap.appendChild(oscSect('B', TEMA.cyan));

  // --- filtro ---
  const sf = sect('FILTRO');
  /* Los dos botones van en LA MISMA línea, y no es cosmético: la barra del tipo
     de filtro es lo que la sección de AMPLITUD de al lado compensa con su
     POLIFÓNICO para que las dos filas de mandos caigan a la misma altura. Una
     segunda línea aquí desalinearía el panel entero.
     Y van en `swpar` —que ya existía para los dos conmutadores de WFX— y NO en
     una `.row`: una `.row` es una fila de MANDOS, y las filas de mandos son
     justo lo que mide el guardián de alineación del panel de Raids. Con `.row`
     el guardián contaba tres filas en FILTRO y dos en sus vecinas, y tenía
     razón. */
  const bf = el('div', 'swpar');
  const mod = el('button', 'sw on');
  const ft = el('button', 'sw on');
  /* Qué respuestas ofrece el modelo puesto. El 303 es un paso bajo y nada más,
     así que su botón de tipo salta de PASO BAJO a DIRECTO y se acabó. La
     máscara NO recorta la lista: el valor sigue indexando la ficha de verdad,
     que es lo que guardan los proyectos, y lo único que cambia es a dónde salta
     el siguiente clic. Si lo guardado no está disponible, se enseña —y suena—
     el paso bajo, que es la respuesta que tienen los cinco. */
  const fmodDe = () => Math.max(0, Math.min(FIL_MODELOS.length - 1, Math.round(dev.params.fMod) || 0));
  const tipoVale = v => !!RD_FMOD_OK[fmodDe()][v];
  const tipoEf = () => { const v = Math.round(dev.params.fType); return tipoVale(v) ? v : 0; };
  const updFt = () => ft.textContent = T(byKey.fType.sw[tipoEf()]);
  const updMod = () => { mod.textContent = T(FIL_MODELOS[fmodDe()]); updFt(); };
  updMod();
  ft.onclick = () => {
    push();
    let v = tipoEf();
    for (let i = 0; i < 4; i++) { v = (v + 1) % 4; if (tipoVale(v)) break; }
    dev.params.fType = v; apply('fType', v); updFt();
  };
  mod.onclick = () => {
    push();
    const v = (fmodDe() + 1) % FIL_MODELOS.length;
    dev.params.fMod = v; apply('fMod', v);
    /* Cambiar de modelo puede dejar el tipo sin respuesta: se baja al paso bajo
       en el PARÁMETRO y no sólo en el rótulo, para que lo que se ve, lo que se
       oye y lo que se guarda digan lo mismo. */
    if (!tipoVale(Math.round(dev.params.fType))) { dev.params.fType = 0; apply('fType', 0); }
    updMod();
  };
  restaurable(ft, () => byKey.fType.d, v => { dev.params.fType = v; apply('fType', v); updFt(); }, 1);
  restaurable(mod, () => byKey.fMod.d, v => { dev.params.fMod = v; apply('fMod', v); updMod(); }, 1);
  bf.append(mod, ft);
  sf.appendChild(bf);
  sf.appendChild(row(K('fCut'), K('fRes'), K('fEnv'), K('fKey')));
  sf.appendChild(row(K('fA'), K('fD'), K('fS'), K('fR')));
  wrap.appendChild(sf);

  /* --- envolvente de amplitud ---
     POLIFÓNICO arriba y no al final, a petición de Lord Labsubs: ocupa el sitio
     de la barra del tipo de filtro en la sección de al lado, así que las dos
     filas de mandos de AMPLITUD caen exactamente donde las dos de FILTRO. Y se
     lee mejor arriba, que es donde se dice de qué va la sección.
     Glide y Volumen pasan a la primera fila y la envolvente a la segunda, con
     lo que la de amplitud queda justo debajo de la de filtro. */
  const sa = sect(T('AMPLITUD'));
  sa.appendChild(c1Switch(byKey.mono, dev, apply, true));
  sa.appendChild(row(K('glide'), K('mpr'), K('vol')));
  sa.appendChild(row(K('aA'), K('aD'), K('aS'), K('aR')));
  wrap.appendChild(sa);

  // --- LFOs ---
  /* Los tres LFOs, por `lfoFila()`, que es la misma que usa HarmOSC. Aquí
     estaba escrito a mano —y en HarmOSC otra vez, «calcado del panel de
     Raids», con su mismo fallo de alto—. */
  const sl = sect('LFO');
  [1, 2, 3].forEach(i => { const f = lfoFila(dev, i, apply, byKey); if (f) sl.appendChild(f); });
  /* El LFO va DETRAS de WFX y pegado a la matriz, a peticion de Lord Labsubs:
     el LFO y la matriz hablan de lo mismo —de que mueve a que— y WFX es una
     etapa de sonido, que va con las otras. El orden queda: OSC A, OSC B,
     FILTRO, AMPLITUD, WFX, LFO y MODULACION. */

  // --- sección Warps: modulación cruzada entre los dos osciladores ---
  /* Dónde se inserta el cruce dentro de la voz. Iba en una barra propia bajo el
     título, y a petición de Lord Labsubs sube al TÍTULO, pequeño, al lado del
     encendido. La cuenta sale exacta: encima de la primera fila quedan 28 px de
     título —lleva el conmutador dentro, por eso mide el doble que los demás—,
     6 de hueco, 8 del rótulo del algoritmo y 6 más = 48, que es lo mismo que
     suman en FILTRO los 14 del título, 6, los 22 de su barra y 6. Las dos filas
     de WFX caen entonces donde las de FILTRO y las de AMPLITUD.
     Va por `swBoton` con `ancho` en vez de escrito a mano —era la quinta copia
     del mismo botón— porque ahora tiene el encendido a su derecha: sus tres
     rótulos miden distinto y sin ancho fijo lo movería en cada pulsación. */
  const posB = c1Switch(byKey.fxPos, dev, apply, false, { ancho: 1 });
  posB.classList.add('mini');
  const swx = el('div', 'swpar');
  swx.append(posB, c1Switch(byKey.fxOn, dev, apply, true));
  const sx = sect('WFX', swx);
  const algTx = el('div', 'chordtag');
  const updAlg = () => {
    const n = RAIDS_WARPS.length;
    const k = Math.min(Math.max(0, dev.params.fxAlg) * (n - 1), n - 1.001);
    const i = k | 0, f = k - i;
    algTx.textContent = f < 0.02 ? T(RAIDS_WARPS[i]) : f > 0.98 ? T(RAIDS_WARPS[i + 1])
      : RAIDS_WARPS[i] + ' → ' + RAIDS_WARPS[i + 1] + ' ' + Math.round(f * 100) + '%';
  };
  updAlg();
  const kAlg = c1Knob(byKey.fxAlg, dev, (k, v) => { apply(k, v); updAlg(); });
  sx.append(algTx, row(kAlg, K('fxTim'), K('fxMix')), row(K('fxLv1'), K('fxLv2')));
  wrap.appendChild(sx);
  wrap.appendChild(sl);

  /* --- matriz de modulación, UN bloque de dos columnas ---
     La fila sale a una función y `mtxDosColumnas` la reparte. Ocho filas
     seguidas se pasan del techo de alto; en dos columnas caben en los 234 de
     siempre. */
  const filaMtx = i => {
    const r = el('div', 'modrow');
    const s1 = el('select', 's1'), s2 = el('select', 's2');
    RAIDS_SRC_ORD.forEach(k => { const n = RAIDS_SRC[k]; const o = el('option', '', n); o.value = k; if (Math.round(dev.params['m' + i + 's']) === k) o.selected = true; s1.appendChild(o); });
    const dstAct = Math.round(dev.params['m' + i + 'd']);
    RAIDS_DST_GRUPOS.forEach(([rot, idxs]) => {
      const host = rot ? el('optgroup') : s2;
      if (rot) host.label = T(rot);
      idxs.forEach(k => {
        const o = el('option', '', RAIDS_DST[k]); o.value = k;
        if (dstAct === k) o.selected = true;
        host.appendChild(o);
      });
      if (rot) s2.appendChild(host);
    });
    /* El multiplicador, detrás del destino: la pieza de todas las matrices. */
    const mu = mtxMultSel(dev, i, byKey['m' + i + 'x'], apply, push), s3 = mu.sel, verS3 = mu.ver;
    s1.onpointerdown = push; s2.onpointerdown = push;
    s1.onchange = () => { dev.params['m' + i + 's'] = +s1.value; apply('m' + i + 's', +s1.value); verS3(); };
    s2.onchange = () => { dev.params['m' + i + 'd'] = +s2.value; apply('m' + i + 'd', +s2.value); };
    restaurable(s1, () => byKey['m' + i + 's'].d,
      v => { H.push(); dev.params['m' + i + 's'] = v; s1.value = v; apply('m' + i + 's', v); verS3(); });
    restaurable(s2, () => byKey['m' + i + 'd'].d,
      v => { H.push(); dev.params['m' + i + 'd'] = v; s2.value = v; apply('m' + i + 'd', v); });
    const kn = makeKnob(Object.assign({}, byKey['m' + i + 'a'], { size: 30, n: '', aria: T('Cantidad de la ranura ') + i }),
      dev.params['m' + i + 'a'],
      v => { dev.params['m' + i + 'a'] = v; apply('m' + i + 'a', v); }, push);
    r.append(s1, s2, s3, kn);
    return r;
  };
  const sm = sect('MODULACIÓN');
  sm.appendChild(mtxDosColumnas(filaMtx));
  wrap.append(sm);
  return wrap;
}

})(); // ── fin de los nombres propios
