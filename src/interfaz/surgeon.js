/* ============================ SURGEON ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { botonAnchoFijo, surgeonPanel, huecoInstrumento, compPanel, limiterPanel });
Object.defineProperties(globalThis, { manejadorDe: { get: () => manejadorDe, set: v => { manejadorDe = v; }, enumerable: true, configurable: true } });
/* Posiciones de los operadores en el diagrama: C abajo, A encima, B1 y B2 arriba */
const SG_POS = [[66, 92], [66, 64], [30, 26], [102, 26]];

function sgDiagram(dev) {
  const a = SURGEON_ALGOS[Math.round(dev.params.algo) % 8];
  const modOf = new Set(a.mods.map(m => m[0]));
  const box = (i) => {
    const [x, y] = SG_POS[i];
    const cls = i === 0 ? 'car' : modOf.has(i) ? 'mod' : 'box';
    return `<rect class="box ${cls}" x="${x - 17}" y="${y - 10}" width="34" height="20" rx="3"/>
            <text class="lbl" x="${x}" y="${y + 3.5}">${SURGEON_OPN[i]}</text>`;
  };
  const arrow = ([s, d]) => {
    const [x1, y1] = SG_POS[s], [x2, y2] = SG_POS[d];
    if (Math.abs(x1 - x2) < 2) return `<path class="arr" d="M${x1} ${y1 + 10} L${x2} ${y2 - 12}"/>`;
    const my = (y1 + y2) / 2;
    return `<path class="arr" d="M${x1} ${y1 + 10} L${x1} ${my} L${x2} ${my} L${x2} ${y2 - 12}"/>`;
  };
  const salidas = [...new Set([...a.x, ...a.y])].map(i => {
    const [x, y] = SG_POS[i];
    return `<path class="outl" d="M${x} ${y + 10} L${x} 110 L66 110"/>`;
  }).join('');
  const [fx, fy] = SG_POS[a.fb];
  const fb = dev.params.fdbk > 0.005
    ? `<path class="fbl" d="M${fx + 17} ${fy - 5} L${fx + 25} ${fy - 5} L${fx + 25} ${fy + 5} L${fx + 17} ${fy + 5}"/>`
    : '';
  return `<svg class="diag" viewBox="0 0 132 118" xmlns="http://www.w3.org/2000/svg">
      <defs><marker id="sgar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="var(--amber)"/></marker></defs>
      ${a.mods.map(arrow).join('')}${salidas}${fb}
      ${[3, 2, 1, 0].map(box).join('')}
      <circle cx="66" cy="110" r="2.5" fill="var(--cyan)"/>
    </svg>`;
}

/* Dibuja la forma de una envolvente de modulación: ataque, caída y nivel final */
/* Un botón de rótulo variable, de ancho fijo: se le meten DENTRO todos los
   rótulos posibles, superpuestos en la misma celda, y se enseña el que toca.
   Devuelve la función que elige. Es lo mismo que hace `swBoton` con `o.ancho`,
   para los botones de los LFOs, que no salen de una ficha de parámetro con `sw`
   sino de una lista suelta (`SG_LFO`, `SG_DIVN`). */
/* Se llamó `sgAnchoFijo` mientras fue sólo de Surgeon. Desde que la fila de
   LFO es una sola y la usan tres paneles, el prefijo mentía. */
function botonAnchoFijo(btn, rotulos) {
  btn.classList.add('anchofijo');
  btn.textContent = '';
  const tramos = rotulos.map(t => {
    const sp = el('span'); sp.textContent = t; btn.appendChild(sp); return sp;
  });
  return i => tramos.forEach((sp, k) => sp.classList.toggle('oculto', k !== i));
}

function sgDrawEnv(cv, atk, dec, end, col) {
  const w = cv.clientWidth || 150, h = cv.clientHeight || 44;
  cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio;
  const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);
  const total = Math.max(0.2, atk + dec) * 1.5;
  const X = t => (t / total) * w, Y = v => h - 3 - v * (h - 8);
  g.strokeStyle = TEMA.n2;
  [0.25, 0.5, 0.75].forEach(v => { g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(w, Y(v)); g.stroke(); });
  g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(X(atk), Y(1));
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    g.lineTo(X(atk + dec * k), Y(1 + (end - 1) * (1 - Math.pow(1 - k, 2))));
  }
  g.lineTo(w, Y(end));
  /* El color de la FAMILIA y no el ámbar escrito a mano: Surgeon es un
     instrumento y su panel es naranja, así que la traza salía de otro color que
     todo lo que la rodea. Es el mismo descuido que tenía el visor de LeFou. */
  g.strokeStyle = col || TEMA.amber; g.lineWidth = 1.6; g.stroke(); g.lineWidth = 1;
  g.fillStyle = tinteFam('surgeon') || TEMA.tinteAmber;
  g.lineTo(w, Y(0)); g.lineTo(0, Y(0)); g.closePath(); g.fill();
}

function surgeonPanel(dev, apply) {
  const defs = INSTS.surgeon.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const knobs = {};
  const wrap = el('div', 'sg');
  const sect = title => {
    const s = el('div', 'sect');
    s.appendChild(el('div', 'stitle', title));
    return s;
  };
  const redraw = (k, v) => {
    apply(k, v);
    if (k === 'algo' || k === 'fdbk') diagHost.innerHTML = sgDiagram(dev);
    if (k[0] === 'a') sgDrawEnv(cvA, dev.params.aAtk, dev.params.aDec, dev.params.aEnd, colorFam(dev.type));
    if (k[0] === 'b') sgDrawEnv(cvB, dev.params.bAtk, dev.params.bDec, dev.params.bEnd, colorFam(dev.type));
  };
  const K = k => (knobs[k] = c1Knob(byKey[k], dev, redraw));
  const row = (...els) => { const r = el('div', 'row'); els.forEach(e => r.appendChild(e)); return r; };

  // --- algoritmo ---
  const s1 = sect('ALGORITMO');
  const abox = el('div', 'algobox');
  const diagHost = el('div');
  diagHost.innerHTML = sgDiagram(dev);
  const nav = el('div', 'algonav');
  const nm = el('div', 'nm');
  const setAlgo = d => {
    H.push();
    const v = (Math.round(dev.params.algo) + d + 8) % 8;
    dev.params.algo = v; redraw('algo', v);
    nm.textContent = (v + 1) + ' · ' + T(SURGEON_ALGOS[v].n);
  };
  nm.textContent = (Math.round(dev.params.algo) + 1) + ' · ' + T(SURGEON_ALGOS[Math.round(dev.params.algo)].n);
  const bp = el('button', '', '◀'); bp.onclick = () => setAlgo(-1);
  const bn = el('button', '', '▶'); bn.onclick = () => setAlgo(1);
  nav.append(bp, nm, bn);
  const defAlgo = (INSTS.surgeon.p.find(x => x.k === 'algo') || {}).d;
  const ponAlgo = v => {
    dev.params.algo = v; redraw('algo', v);
    nm.textContent = (v + 1) + ' · ' + T(SURGEON_ALGOS[v].n);
  };
  [bp, bn].forEach(x => restaurable(x, defAlgo, ponAlgo, 1));
  restaurable(nm, defAlgo, v => { H.push(); ponAlgo(v); });
  abox.append(diagHost, nav);
  s1.appendChild(abox);
  wrap.appendChild(s1);

  // --- operadores ---
  const s2 = sect('RELACIONES');
  /* Con RATIO FIJO, los mandos enseñan la relación a la que se van a ajustar,
     no la posición cruda: si el número que se lee no es el que suena, el mando
     miente. */
  const ratFmt = v => (dev.params.ratFijo > 0.5 ? sgRatioFijo(v) : v).toFixed(2).replace(/\.00$/, '');
  const RAT = ['ratC', 'ratA', 'ratB1', 'ratB2'];
  const ratKb = {};
  const rk = k => (ratKb[k] = c1Knob(Object.assign({}, byKey[k], { format: ratFmt }), dev, apply));
  /* Los cuatro en 2×2, a petición de Lord Labsubs. La pareja B1/B2 comparte
     fila porque es una pareja: en los ocho algoritmos entran o salen juntas. */
  const rat1 = row(rk('ratC'), rk('ratA'));
  const rat2 = row(rk('ratB1'), rk('ratB2'));
  const rf = c1Switch(byKey.ratFijo, dev, (k, v) => {
    apply(k, v);
    /* Los cuatro mandos cambian de lectura a la vez. Se buscan por su CLAVE y
       no por su posición en el DOM: la lista por orden de aparición se rompía
       sola el día que se repartieran las filas, y hoy se han repartido. */
    RAT.forEach(n => {
      const kv = ratKb[n].querySelector('.kv');
      if (kv) kv.textContent = ratFmt(dev.params[n]);
    });
  }, true, { ancho: 1 });
  /* Más pequeño y colgado de la primera fila, las dos cosas que él pidió: el
     tamaño porque es un conmutador de dos posiciones y no un mando, y el sitio
     porque encima empujaba la fila 28 px y descolgaba la sección de las de al
     lado. */
  rf.classList.add('mini');
  rat1.appendChild(rf);
  s2.append(rat1, rat2);
  wrap.appendChild(s2);

  const s3 = sect('TONO');
  s3.append(row(K('harm'), K('dtun')), row(K('fdbk'), K('mix')));
  wrap.appendChild(s3);

  /* --- envolventes de modulación ---
     Cuatro mandos en 2×2 y el visor AL LADO, no encima. Encima empujaba la
     primera fila 50 px y estas dos eran las únicas secciones descolgadas del
     panel; al lado, el alto de la sección es el del más alto de los dos y no su
     suma —es lo mismo que hace el visor de LeFou con `visor: {lado:1}`—. De
     paso el dibujo pasa de 150×44 a 150×128, que es lo que miden las dos filas
     de mandos juntas. */
  const envSect = (titulo, p) => {
    const s = sect(titulo);
    const cv = el('canvas', 'env');
    const caja = el('div', 'envbox');
    caja.appendChild(cv);
    const cols = el('div', 'envcol');
    cols.append(row(K(p + 'Atk'), K(p + 'Dec')), row(K(p + 'End'), K(p + 'Lev')));
    const fila = el('div', 'row');
    fila.append(caja, cols);
    s.appendChild(fila);
    wrap.appendChild(s);
    return cv;
  };
  const cvA = envSect('ENVOLVENTE A → operador A', 'a');
  const cvB = envSect('ENVOLVENTE B → B1 y B2', 'b');

  /* --- filtro ---
     Los dos conmutadores se cuelgan EN COLUMNA de la primera fila de mandos.
     Encima, el tipo empujaba la fila 28 px y la propia envolvente partía la
     sección en dos alturas distintas; apilados caben de sobra en el alto de una
     fila —dos botones de 22 px y su hueco contra 61— y la sección ni se
     ensancha, porque la columna mide lo que el más ancho de los dos.
     El tipo de filtro deja de estar escrito a mano: era la cuarta
     reimplementación del mismo botón y `swBoton` ya hace exactamente esto
     —empujar al historial, girar la posición, repintar y restaurar con el doble
     clic, que a mano NO tenía—. */
  const s6 = sect('FILTRO');
  const ft = c1Switch(byKey.fType, dev, redraw, false, { ancho: 1 });
  const fsw = el('div', 'swcol');
  fsw.append(ft, c1Switch(byKey.fEnvProp, dev, apply, true, { ancho: 1 }));
  const fil1 = row(K('fCut'), K('fRes'), K('fEnv'));
  fil1.appendChild(fsw);
  s6.append(fil1, row(K('fA'), K('fD'), K('fS'), K('fR')));
  wrap.appendChild(s6);

  /* --- amplitud ---
     Glide y Volumen arriba, ADSR abajo, a petición de Lord Labsubs: así las dos
     filas caen justo donde las dos de FILTRO, que es la sección de al lado y la
     que se lee en paralelo. */
  const s7 = sect(T('AMPLITUD'));
  s7.append(row(K('glide'), K('mpr'), K('vol')), row(K('ampA'), K('ampD'), K('ampS'), K('ampR')));
  wrap.appendChild(s7);

  /* --- LFOs ---
     Los mismos tres que Raids, con su forma, su velocidad y su sincronía. El
     conmutador de sincronía cambia qué mando se enseña: en LIBRE la velocidad
     en hercios, y AL TEMPO la división del compás. Enseñar los dos a la vez
     ocupaba sitio para decir que uno de ellos no hace nada. */
  const push = () => H.push();
  const sl = sect('LFO');
  for (let i = 1; i <= 3; i++) {
    const fila = el('div', 'row');
    /* Los tres botones y el hueco del mando van de ANCHO FIJO. Sin eso, la
       fila entera se recoloca al cambiar de forma —«Seno» mide 34 px y
       «Triángulo» 53— y los mandos de velocidad de los tres LFOs acababan a
       tres alturas distintas, que es lo que vio Lord Labsubs. */
    const bF = el('button', 'sw mini');
    const verF = botonAnchoFijo(bF, SG_LFO.map(x => T(x)));
    const updF = () => { verF(Math.round(dev.params['l' + i + 's'])); };
    updF(); bF.title = T('Forma del LFO') + ' ' + i;
    bF.onclick = () => {
      push();
      dev.params['l' + i + 's'] = (Math.round(dev.params['l' + i + 's']) + 1) % SG_LFO.length;
      updF(); apply('l' + i + 's', dev.params['l' + i + 's']);
    };
    restaurable(bF, () => byKey['l' + i + 's'].d,
      v => { dev.params['l' + i + 's'] = v; updF(); apply('l' + i + 's', v); }, 1);

    const kHz = c1Knob(byKey['l' + i + 'r'], dev, apply);
    const bD = el('button', 'sw mini');
    const verD = botonAnchoFijo(bD, SG_DIVN.map(x => T(x)));
    const updD = () => { verD(Math.round(dev.params['l' + i + 'dv'])); };
    updD(); bD.title = T('División del compás del LFO') + ' ' + i;
    /* El mando de hercios y el de división ocupan la MISMA celda y se turnan:
       miden distinto —64 px contra 40— y turnarse con `display` cambiaba el
       ancho de la fila al conmutar la sincronía. */
    const vel = el('div', 'anchofijo velslot');
    vel.append(kHz, bD);
    bD.onclick = () => {
      push();
      dev.params['l' + i + 'dv'] = (Math.round(dev.params['l' + i + 'dv']) + 1) % SG_DIVN.length;
      updD(); apply('l' + i + 'dv', dev.params['l' + i + 'dv']);
    };
    restaurable(bD, () => byKey['l' + i + 'dv'].d,
      v => { dev.params['l' + i + 'dv'] = v; updD(); apply('l' + i + 'dv', v); }, 1);

    const bS = el('button', 'sw mini');
    const verS = botonAnchoFijo(bS, [T('LIBRE'), T('AL TEMPO')]);
    const updS = () => {
      const on = dev.params['l' + i + 'sy'] > 0.5;
      verS(on ? 1 : 0);
      bS.classList.toggle('on', on);
      kHz.classList.toggle('oculto', on);
      bD.classList.toggle('oculto', !on);
    };
    updS(); bS.title = T('Sincronía del LFO') + ' ' + i;
    bS.onclick = () => {
      push();
      dev.params['l' + i + 'sy'] = dev.params['l' + i + 'sy'] > 0.5 ? 0 : 1;
      updS(); apply('l' + i + 'sy', dev.params['l' + i + 'sy']);
    };
    restaurable(bS, () => byKey['l' + i + 'sy'].d,
      v => { dev.params['l' + i + 'sy'] = v; updS(); apply('l' + i + 'sy', v); }, 1);

    fila.append(el('div', 'lfoN', String(i)), bF, bS, vel);
    sl.appendChild(fila);
  }
  wrap.appendChild(sl);

  /* --- matriz de modulación ---
     Cuatro ranuras: origen, destino y cantidad bipolar. Idéntica a la de
     Raids, incluido el desplegable agrupado, porque veintiséis destinos en
     lista plana no se leen. */
  const filaMtx = i => {
    const r = el('div', 'modrow');
    const s1b = el('select', 's1'), s2b = el('select', 's2');
    SG_SRC_ORD.forEach(k => {
      const o = el('option', '', SG_SRC[k]); o.value = k;
      if (Math.round(dev.params['m' + i + 's']) === k) o.selected = true;
      s1b.appendChild(o);
    });
    const dstAct = Math.round(dev.params['m' + i + 'd']);
    SG_DST_GRUPOS.forEach(([rot, idxs]) => {
      const host = rot ? el('optgroup') : s2b;
      if (rot) host.label = T(rot);
      idxs.forEach(k => {
        const o = el('option', '', SG_DST[k]); o.value = k;
        if (dstAct === k) o.selected = true;
        host.appendChild(o);
      });
      if (rot) s2b.appendChild(host);
    });
    const mu = mtxMultSel(dev, i, byKey['m' + i + 'x'], apply, push);
    s1b.onpointerdown = push; s2b.onpointerdown = push;
    s1b.onchange = () => { dev.params['m' + i + 's'] = +s1b.value; apply('m' + i + 's', +s1b.value); mu.ver(); };
    s2b.onchange = () => { dev.params['m' + i + 'd'] = +s2b.value; apply('m' + i + 'd', +s2b.value); };
    // doble clic devuelve la ranura a su valor de fábrica, como en Raids
    restaurable(s1b, () => byKey['m' + i + 's'].d,
      v => { H.push(); dev.params['m' + i + 's'] = v; s1b.value = v; apply('m' + i + 's', v); mu.ver(); });
    restaurable(s2b, () => byKey['m' + i + 'd'].d,
      v => { H.push(); dev.params['m' + i + 'd'] = v; s2b.value = v; apply('m' + i + 'd', v); });
    const kn = makeKnob(Object.assign({}, byKey['m' + i + 'a'], { size: 30, n: '', aria: T('Cantidad de la ranura ') + i }),
      dev.params['m' + i + 'a'],
      v => { dev.params['m' + i + 'a'] = v; apply('m' + i + 'a', v); }, push);
    r.append(s1b, s2b, mu.sel, kn);
    return r;
  };
  const sm = sect('MODULACIÓN');
  sm.appendChild(mtxDosColumnas(filaMtx));
  wrap.append(sm);

  requestAnimationFrame(() => {
    sgDrawEnv(cvA, dev.params.aAtk, dev.params.aDec, dev.params.aEnd, colorFam(dev.type));
    sgDrawEnv(cvB, dev.params.bAtk, dev.params.bDec, dev.params.bEnd, colorFam(dev.type));
  });
  return wrap;
}

/* Hueco del instrumento en una pista MIDI que todavía no tiene ninguno.
   Es una zona de soltar más un desplegable: las dos vías por las que ya se
   asigna instrumento en el resto de la aplicación. */
function huecoInstrumento(t) {
  const p = el('div', 'dpanel narrow inst hueco');
  p.appendChild(el('div', 'dhead', '<span class="ttl">' + T('Instrumento') + '</span>'));
  const body = el('div', 'dbody');
  const c = el('div', 'sinInst');
  c.appendChild(el('div', 'silk', 'Sin instrumento'));
  c.appendChild(el('div', 'nota', 'Arrástralo desde el navegador, o pulsa aquí con el botón derecho. Sin instrumento, la pista no suena.'));
  body.appendChild(c); p.appendChild(body);
  return p;
}

/* Panel del limitador: los cuatro mandos más un medidor de reducción de ganancia.
   Sin él no hay forma de saber cuánto le estás pidiendo, que es justo lo que
   distingue «pega un poco» de «está aplastado». */
/* El manejador de un dispositivo: lo que devolvió su `build()`, que es donde
   viven los nodos y las lecturas que el worklet manda de vuelta —la reducción
   del Compress, la del Limitor, las cuatro de EQDyn—. Se busca recorriendo el
   máster y las pistas porque el manejador apunta al dispositivo (`_dev`) y no
   al revés: el dispositivo es dato de proyecto y no puede llevar nodos
   colgando, que es justo lo que se rompía al guardar. */
function manejadorDe(dev) {
  if (typeof E === 'undefined' || !E || !dev) return null;
  let r = null;
  const busca = l => asasRecorrer(l, h => { if (h._dev === dev) { r = h; return true; } });
  busca(E.masterDevs);
  /* (el instrumento de la pista, también: un plugin de instrumento abre su ventana por aquí) */
  if (E.nodes) E.nodes.forEach(h => { if (!r && h.inst && h.inst._dev === dev) r = h.inst; if (!r) busca(asasCanal(h)); });
  return r;
}

function compPanel(dev, apply) {
  const defs = DEVICES.comp.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'hpan');
  const sec = t => { const d = el('div', 'sect'); d.appendChild(el('div', 'stitle', t)); return d; };
  const row = (...e) => { const r = el('div', 'row'); e.forEach(x => r.appendChild(x)); return r; };
  const K = k => c1Knob(byKey[k], dev, apply);
  /* `rot` pisa el rótulo del botón: '' deja sólo la posición —COMPRIMIR y
     LIMITAR se explican solos— y 'Ratio' ahorra decir de qué modelo es,
     que ya lo dice el panel. */
  const sw = (k, rot) => {
    const d = byKey[k], b = el('button', 'sw');
    const upd = () => {
      /* Las dos piezas por separado: componer y traducir después busca una
         clave que no existe y deja el rotulo entero en castellano. Y van en
         dos nodos de texto, no en uno: el guardián de `probar_idioma` lee
         cada nodo, y «MODEL CLEAN» junto no es la clave de nada. */
      b.textContent = '';
      if (rot !== '') b.append(T(rot || d.n).toUpperCase(), ' ');
      b.append(T(d.sw[Math.round(dev.params[k])] || '?'));
      b.classList.toggle('on', !!d.sinApagado || Math.round(dev.params[k]) > 0);
    };
    upd(); b.title = T(d.n);
    /* Por `ponerParam`, que honra el `hook`: el del MODELO repinta la cadena. */
    const poner = v => { ponerParam(dev, d, v, apply); upd(); };
    b.onclick = () => { H.push(); poner((Math.round(dev.params[k]) + 1) % d.sw.length); };
    restaurable(b, () => d.d, poner, 1);
    return b;
  };
  /* LA PRIMERA LÍNEA DE CADA SECCIÓN MIDE LO MISMO, para que las filas de
     mandos arranquen todas a la misma altura. El MODELO es un `.sw` y la
     CADENA LATERAL empieza por su desplegable, que mide tres píxeles más: la
     celda del MODELO lleva detrás un desplegable invisible —mide lo que el
     más alto de los dos—, y las secciones sin nada arriba reservan el hueco
     con un desplegable de verdad, invisible. Si cambia el CSS, el hueco
     cambia con él. */
  const oculto = x => { x.style.visibility = 'hidden'; x.setAttribute('aria-hidden', 'true'); x.tabIndex = -1; return x; };
  /* Desde el 11-nov-2026 la CADENA LATERAL es un desplegable pequeño, del alto
     de un conmutador (Lord Labsubs), y la primera línea de cada sección es una
     barra con un `.sw` escondido y sin ancho: mide lo que un conmutador. */
  const linea = (...xs) => {
    const c = el('div', 'swbar consel'); xs.forEach(x => c.appendChild(x));
    const h0 = oculto(el('button', 'sw', '·'));
    h0.style.cssText += ';width:0;min-width:0;padding-left:0;padding-right:0;margin:0;border-left:0;border-right:0';
    c.appendChild(h0); return c;
  };
  const hueco = () => linea();
  const cabeza = x => linea(x);

  /* CADA MODELO ENSEÑA LO SUYO. El MODELO va arriba del todo en los tres, y
     cambiarlo repinta el panel (su `hook`). Lo de LIMPIO —umbral, ratio,
     rodilla, makeup, ataque, release y detector— no hace nada en FET ni en
     ÓPTICO, que ponen todo eso con su circuito, y no se enseña; la mezcla,
     la cadena lateral y el medidor valen para los tres. */
  const mod = Math.max(0, Math.min(2, Math.round(dev.params.model) || 0));
  const s1 = sec('COMPRESIÓN');
  s1.appendChild(cabeza(sw('model')));
  if (mod === 0) s1.append(row(K('th'), K('ratio')), row(K('knee'), K('mk')));
  else if (mod === 1) s1.append(row(K('fIn'), K('fOut')), sw('fRat', 'Ratio'));
  /* ÓPTICO no tiene tiempos, así que la MEZCLA va con su GANANCIA, en la
     misma fila: las dos deciden qué sale. */
  else s1.append(row(K('oRed'), K('oGan'), K('mix')), sw('oLim', ''));
  wrap.appendChild(s1);

  if (mod < 2) {
    const s2 = sec('TIEMPOS');
    s2.appendChild(hueco());
    if (mod === 0) s2.append(row(K('atk'), K('rel')), row(K('mix')), sw('det'));
    else s2.append(row(K('fAtk'), K('fRel')), row(K('mix')));
    wrap.appendChild(s2);
  }
  /* La cadena lateral es lo que faltaba: el ducking de bombo contra bajo se
     imitaba con automatización dibujada a mano. La fuente es otra pista, y se
     toma PRE fader para que bajarle el volumen al bombo no apague el efecto. */
  const s3 = sec('CADENA LATERAL');
  const selF = selCadLat(el('select', 'num selmini'));
  const rellenar = () => {
    selF.innerHTML = '';
    const o0 = el('option', '', 'INTERNA'); o0.value = '';
    selF.appendChild(o0);
    const propia = curChannel();
    P.tracks.concat(P.returns).forEach(t => {
      if (propia && t === propia.t) return;          // una pista no se dispara a sí misma
      const o = elx('option', '', escHtml(t.name)); o.translate = false; o.value = t.id; selF.appendChild(o);
    });
    selF.value = dev.sc || '';
    if (selF.value !== (dev.sc || '')) selF.value = '';   // la fuente ya no existe
  };
  rellenar();
  selF.title = T('Qué pista dispara la compresión');
  selF.onchange = () => {
    H.push();
    dev.sc = selF.value || null;
    E.rebuild(); renderChain();
    toast(dev.sc ? 'Disparo desde «' + ((P.tracks.concat(P.returns).find(x => x.id === dev.sc) || {}).name || '?') + '»'
      : 'Cadena lateral interna');
  };
  /* (13-dic-2026) A la izquierda, el desplegable, ESCUCHAR y el estado; a la
     derecha, la columna de la cadena lateral: GANANCIA, el paso alto del
     disparo (el suyo) y PASO BAJO, con el hueco de una línea encima para que
     arranque con los mandos de las otras secciones. */
  const est = el('div', 'silk'); est.style.marginTop = '2px';
  const scIzq = el('div', 'scizq'), scDer = el('div', 'scder'), scK = el('div', 'kcol');
  scIzq.append(linea(selF), sw('lis'), est);
  scColumna(dev).forEach(k => scK.appendChild(c1Knob(byKey[k], dev, apply, { size: 30 })));
  scDer.append(hueco(), scK);
  const scFila = el('div', 'scfila'); scFila.append(scIzq, scDer);
  s3.appendChild(scFila);
  wrap.appendChild(s3);

  const s4 = sec('REDUCCIÓN');
  s4.appendChild(hueco());           // el medidor arranca con las filas de mandos
  /* VERTICAL, y el alto no es un número suelto: 128 px es lo que miden las dos
     filas de mandos de las secciones de al lado —2 × 62 más los 6 de hueco—,
     así que el medidor llega exactamente hasta donde llegan ellas y la sección
     no crece. El ancho baja de 132 a 46: veinte para la barra y el resto para
     las cifras de la escala. */
  const cv = el('canvas'); cv.style.width = '46px'; cv.style.height = '128px';
  cv.style.display = 'block'; cv.style.borderRadius = '2px';
  const lec = el('div', 'silk'); lec.textContent = '0.0 dB';
  s4.append(cv, lec);
  wrap.appendChild(s4);

  const MAX = 24;
  const pinta = () => {
    let gr = 0, lateral = 0;
    const h2 = manejadorDe(dev);
    if (h2) { if (h2.gr != null) gr = h2.gr; lateral = h2.lateral || 0; }
    est.textContent = T(dev.sc ? (lateral ? 'DISPARO EXTERNO ACTIVO' : 'FUENTE SIN SEÑAL') : 'DISPARO INTERNO');
    const w = cv.clientWidth || 46, h = cv.clientHeight || 128;
    const W = Math.round(w * devicePixelRatio), H = Math.round(h * devicePixelRatio);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, w, h);
    /* La barra: veinte de ancho a la izquierda, y el recorrido de arriba abajo
       con cuatro píxeles de margen a cada lado. El CERO está ARRIBA y la
       reducción cuelga de él, que es como se lee en una consola y como se leen
       los otros medidores de la casa. */
    const bx = 4, bw = 20, by = 4, bh = h - 8;
    g.fillStyle = TEMA.n1; g.fillRect(bx, by, bw, bh);
    const y = clamp(gr / MAX, 0, 1) * bh;
    if (y > 0.5) {
      const grad = g.createLinearGradient(0, by, 0, by + bh);
      grad.addColorStop(0, TEMA.acid); grad.addColorStop(0.5, TEMA.aviso); grad.addColorStop(1, TEMA.red);
      g.fillStyle = grad; g.fillRect(bx, by, bw, y);
    }
    /* La escala, con su cifra al lado: en horizontal cabían dos números en los
       cantos y las marcas de en medio iban a ciegas; en vertical hay sitio para
       rotular las cuatro. */
    g.lineWidth = 1;
    g.fillStyle = TEMA.inkDim; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
    for (let d2 = 0; d2 <= MAX; d2 += 6) {
      const yy = by + d2 / MAX * bh;
      if (d2 > 0 && d2 < MAX) {
        g.strokeStyle = TEMA.n3;
        g.beginPath(); g.moveTo(bx, yy + .5); g.lineTo(bx + bw, yy + .5); g.stroke();
      }
      g.fillText(d2 === 0 ? '0' : '−' + d2, bx + bw + 3, clamp(yy, by + 4, by + bh - 4));
    }
    lec.textContent = (gr > 0.05 ? '−' + gr.toFixed(1) : '0.0') + ' dB';
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return wrap;
}

function limiterPanel(dev, apply) {
  const wrap = el('div', 'hpan');
  const sec = (titulo) => { const d = el('div', 'sect'); d.appendChild(el('div', 'stitle', titulo)); return d; };
  const K = k => c1Knob(DEVICES.limiter.p.find(x => x.k === k), dev, apply);
  /* Los dos mandos de cada sección van en COLUMNA y no en fila, a petición de
     Lord Labsubs: el limitador está en el máster de todos los proyectos, así
     que es el que más se mira, y en fila ocupaba 482 px de los que la mitad
     eran aire. Apilados caben igual —dos mandos son 130 px de los 234 que
     permite la regla del alto— y el panel se estrecha un tercio. */
  const col = (...k) => { const c = el('div', 'kcol'); k.forEach(x => c.appendChild(x)); return c; };
  const s1 = sec('SALIDA');
  s1.appendChild(col(K('ceil'), K('gain')));
  wrap.appendChild(s1);
  const s2 = sec('TIEMPOS');
  s2.appendChild(col(K('la'), K('rel')));
  wrap.appendChild(s2);

  /* VERTICAL desde el 11-nov-2026 (Lord Labsubs), como el de Compress: el cero
     arriba y la reducción colgando de él, del alto de los dos mandos de cada
     columna —61 y 62 px, medidos: la columna no lleva hueco—, con la escala
     rotulada al lado. */
  const s3 = sec('REDUCCIÓN');
  const cv = el('canvas'); cv.style.width = '46px'; cv.style.height = '123px';
  cv.style.display = 'block'; cv.style.borderRadius = '2px';
  s3.appendChild(cv);
  const lec = el('div', 'silk'); lec.textContent = '0.0 dB';
  s3.appendChild(lec);
  wrap.appendChild(s3);

  const MAX = 12;      // fondo de escala del medidor, en dB de reducción
  const pinta = () => {
    const w = cv.clientWidth || 46, h = cv.clientHeight || 123;
    const W = Math.round(w * devicePixelRatio), H = Math.round(h * devicePixelRatio);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, w, h);
    // el handle del dispositivo lleva la lectura que manda el worklet
    const h2 = manejadorDe(dev);
    const gr = (h2 && h2.gr != null) ? h2.gr : 0;
    const bx = 4, bw = 20, by = 4, bh = h - 8;
    g.fillStyle = TEMA.n1; g.fillRect(bx, by, bw, bh);
    const y = clamp(gr / MAX, 0, 1) * bh;
    if (y > 0.5) {
      const grad = g.createLinearGradient(0, by, 0, by + bh);
      grad.addColorStop(0, TEMA.acid); grad.addColorStop(0.5, TEMA.aviso); grad.addColorStop(1, TEMA.red);
      g.fillStyle = grad; g.fillRect(bx, by, bw, y);
    }
    g.lineWidth = 1;
    g.fillStyle = TEMA.inkDim; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
    for (let d2 = 0; d2 <= MAX; d2 += 3) {
      const yy = by + d2 / MAX * bh;
      if (d2 > 0 && d2 < MAX) {
        g.strokeStyle = TEMA.n3;
        g.beginPath(); g.moveTo(bx, yy + .5); g.lineTo(bx + bw, yy + .5); g.stroke();
      }
      g.fillText(d2 === 0 ? '0' : '−' + d2, bx + bw + 3, clamp(yy, by + 4, by + bh - 4));
    }
    lec.textContent = (gr > 0.05 ? '−' + gr.toFixed(1) : '0.0') + ' dB';
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return wrap;
}

})(); // ── fin de los nombres propios
