/* ============================================================================
   Panel de BeatCells · la rejilla de pasos
   Ocho filas iguales: destino, longitud, silencio y dieciséis casillas. La
   fila de números de arriba tiene que cuadrar con las casillas, así que el
   bloque de controles de la izquierda lleva ANCHO FIJO y el hueco de la fila de
   números el mismo: alinear a ojo con márgenes se descuadra en cuanto un nombre
   de pad es más largo que otro.
   El cabezal —la casilla que suena— se mueve desde `PANEL_DRAW`, que es el
   bucle que ya reparte el resto de los dibujos continuos de los paneles: un
   `requestAnimationFrame` propio sería un segundo reloj que nadie apaga al
   cerrar el panel.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { bcSortearLinea, bcNormaliza, chordPanel, euclidBeatsPanel });
Object.defineProperties(globalThis, { bcMcd: { get: () => bcMcd, enumerable: true, configurable: true }, bcMcm: { get: () => bcMcm, enumerable: true, configurable: true } });
/* Lo que hay en el proyecto puede venir de una versión anterior, de un archivo
   tocado a mano o de un dispositivo recién creado. El panel escribe sobre estos
   objetos, así que antes de enseñarlos se les pone la forma completa: cuatro
   líneas, dieciséis pasos, y los campos que falten con su valor de fábrica. */
/* Un patron nuevo para UNA linea. No toca su destino, ni su longitud, ni su
   silencio, ni a las demas lineas: el dado es de la linea.
   Los pesos por posicion son lo que separa un patron de un confeti. Con una
   tirada uniforme salen semicorcheas sueltas por todas partes y no suena a
   ritmo; pesando los pulsos por encima de las corcheas y estas por encima de
   las semicorcheas, lo que cae se apoya en la rejilla. Media: 29 %.
   Se sortean las dieciseis casillas y no solo las que caben en la longitud, para
   que alargar la linea despues encuentre patron y no silencio. */
function bcSortearLinea(L) {
  /* Sin ratchets, a petición de Lord Labsubs: un golpe en cada casilla. */
  L.rat = new Array(BC_PASOS).fill(1);
  const peso = i => (i % 4 === 0) ? 0.55 : (i % 2 === 0) ? 0.30 : 0.16;
  for (let i = 0; i < BC_PASOS; i++) {
    L.pasos[i] = Math.random() < peso(i)
      ? (Math.random() < (i % 4 === 0 ? 0.45 : 0.18) ? 2 : 1)
      : 0;
  }
  /* Una linea que sale vacia DENTRO de su longitud es una tirada perdida: se
     pone un golpe en el uno, que es el sitio que nunca sobra. */
  const n = clamp(Math.round(L.len || BC_PASOS), 1, BC_PASOS);
  let hay = false;
  for (let i = 0; i < n; i++) if (L.pasos[i]) hay = true;
  if (!hay) L.pasos[0] = 1;
}

function bcNormaliza(dev) {
  const def = bcLineasDefecto();
  let ls = Array.isArray(dev.params.lineas) ? dev.params.lineas : [];
  for (let i = 0; i < BC_LINEAS; i++) {
    const d = def[i];
    const L = (ls[i] && typeof ls[i] === 'object') ? ls[i] : (ls[i] = {});
    if (!Number.isFinite(+L.nota)) L.nota = d.nota;
    L.nota = clamp(Math.round(+L.nota), 0, 127);
    L.len = clamp(Math.round(+L.len || BC_PASOS), 1, BC_PASOS);
    L.mute = L.mute ? 1 : 0;
    const ps = Array.isArray(L.pasos) ? L.pasos : [];
    L.pasos = [];
    for (let k = 0; k < BC_PASOS; k++) L.pasos[k] = clamp(Math.round(+ps[k] || 0), 0, 2);
    /* Los golpes de cada casilla (ver `RATCHET`). Un proyecto de antes no los
       trae; una casilla apagada tiene uno. */
    const rs = Array.isArray(L.rat) ? L.rat : [];
    L.rat = [];
    for (let k = 0; k < BC_PASOS; k++) L.rat[k] = L.pasos[k] ? ratGolpes(rs[k]) : 1;
  }
  ls.length = BC_LINEAS;
  dev.params.lineas = ls;
  return ls;
}
/* Mínimo común múltiplo, para saber cada cuántos pasos vuelve el patrón entero
   a repetirse. Con las ocho líneas en 16 es 16; con una en 12, 48. */
const bcMcd = (a, b) => { while (b) { const t = a % b; a = b; b = t; } return a; };
const bcMcm = (a, b) => a / bcMcd(a, b) * b;

/* ============================================================================
   Panel de Chord
   Cada voz es un mando de SEMITONOS con su VELOCIDAD debajo, en una caja
   numérica. A petición de Lord Labsubs: con la velocidad en potenciómetro, doce
   mandos en fila daban seis voces y un panel ancho; así cada voz ocupa una
   celda, caben dos por columna y ocho voces entran en cuatro columnas.
   La velocidad además se lee y se escribe mejor tecleada: es un porcentaje y
   casi siempre se quiere un número redondo, no un ángulo.
   ========================================================================== */
function chordPanel(dev, apply) {
  const defs = MIDIFX.chord.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'hpan');
  const sect = t => { const x = el('div', 'sect'); x.appendChild(el('div', 'stitle', t)); return x; };

  const voz = i => {
    const caja = el('div', 'chvoz');
    const dS = byKey['s' + i];
    caja.appendChild(makeKnob(Object.assign({}, dS, { size: 36 }), +dev.params['s' + i],
      v => { dev.params['s' + i] = v; apply('s' + i, v); }, () => H.push()));
    const dV = byKey['v' + i];
    const inp = el('input', 'num');
    inp.value = Math.round(dev.params['v' + i]);
    inp.title = dV.n;
    /* El campo hace lo mismo que cualquier otro número de DAWning: se teclea,
       se arrastra en vertical y el doble clic lo devuelve a fábrica. Eso lo
       monta `makeDrag`, que ya lleva dentro el `restaurable` y el empujón al
       historial; aquí sólo hay que recortar y aplicar. */
    inp.onchange = () => {
      const v = clamp(Math.round(parseFloat(inp.value) || 0), dV.min, dV.max);
      inp.value = v;
      dev.params['v' + i] = v;
      apply('v' + i, v);
    };
    makeDrag(inp, null, dV.d);
    caja.appendChild(inp);
    caja.appendChild(el('div', 'chlbl', 'VEL %'));
    return caja;
  };

  const sv = sect('VOCES');
  const fila = el('div', 'row');
  for (let c = 0; c < 4; c++) {
    const col = el('div', 'kcol');
    col.appendChild(voz(c * 2 + 1));
    col.appendChild(voz(c * 2 + 2));
    fila.appendChild(col);
  }
  sv.appendChild(fila);
  wrap.appendChild(sv);

  const se = sect('ESCALA');
  const dSc = byKey.scl;
  const bar = el('div', 'swbar');
  const b = el('button', 'sw');
  const upd = () => {
    const v = Math.round(dev.params.scl);
    b.textContent = T(dSc.sw[v] || '?');
    b.classList.toggle('on', v > 0);
  };
  upd();
  b.onclick = () => {
    H.push();
    dev.params.scl = (Math.round(dev.params.scl) + 1) % dSc.sw.length;
    upd(); apply('scl', dev.params.scl);
  };
  restaurable(b, () => dSc.d, v => { dev.params.scl = v; upd(); apply('scl', v); }, 1);
  bar.appendChild(b);
  se.appendChild(bar);
  wrap.appendChild(se);
  return wrap;
}

/* ============================================================================
   Panel de EuclidBeats · ocho anillos concéntricos
   La pieza que se ve es el lienzo de ANILLOS: una parte por anillo, la 1 la de
   fuera, cada una con sus pasos alrededor —golpe, acento o silencio— y el
   paso que suena encendido; la parte elegida lleva además su polígono y su
   aguja. Pulsar un anillo elige su parte. Al lado, PARTES —las ocho filas con
   su pad de la caja de ritmos, M y su cuenta—, PARTE n —los mandos de la
   elegida— y AJUSTES.
   El lienzo se pinta desde `PANEL_DRAW` sólo si cambia su firma (lo de los
   parámetros, el tema y el paso de cada anillo), y su geometría la comparten
   el dibujo y el clic (`ebGeo`), para que señalar un anillo elija ése y no el
   de al lado. Mide 196 px de lado, dentro de los 234 de Raids.
   ========================================================================== */
const EB_LADO = 196;
function ebGeo(w) {
  const R = w / 2 - 7, r0 = 26;
  const paso = (R - r0) / (EB_PARTES - 1);
  return { cx: w / 2, cy: w / 2, R, r0, paso, radio: i => R - (i - 1) * paso };
}
/* El paso de cada parte bajo el cabezal (o −1 parado), como lo cuenta el motor. */
function ebCabezal(z, Q) {
  if (!(E && E.playing)) return -1;
  const st = ebPaso(z, Q).st;
  return ebMod(Math.floor(E.position() / st + 1e-9), z.L);
}
function ebDibujar(cv, dev, sel) {
  const w = cv.clientWidth || EB_LADO, h = cv.clientHeight || EB_LADO;
  const dpr = devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const G = ebGeo(Math.min(w, h)), ps = dev.params;
  const kc = colorFam('euclidbeats'), tk = tinteFam('euclidbeats');
  const ang = (s, L) => -Math.PI / 2 + s / L * Math.PI * 2;
  for (let i = 1; i <= EB_PARTES; i++) {
    const z = ebParte(ps, i), pat = ebPatron(z), r = G.radio(i);
    const cur = z.m ? -1 : ebCabezal(z, P);
    const elegida = i === sel;
    g.globalAlpha = z.m ? 0.28 : 1;
    // el anillo
    g.beginPath(); g.arc(G.cx, G.cy, r, 0, Math.PI * 2);
    g.strokeStyle = elegida ? kc : TEMA.n2; g.lineWidth = elegida ? 1.4 : 1; g.stroke(); g.lineWidth = 1;
    // el polígono de la elegida
    if (elegida && z.k > 1) {
      g.beginPath(); let pr = true;
      for (let s = 0; s < z.L; s++) {
        if (!pat[s]) continue;
        const a = ang(s, z.L), x = G.cx + Math.cos(a) * r, y = G.cy + Math.sin(a) * r;
        if (pr) { g.moveTo(x, y); pr = false; } else g.lineTo(x, y);
      }
      g.closePath(); g.fillStyle = tk; g.fill();
      g.globalAlpha = (z.m ? 0.28 : 1) * 0.55; g.strokeStyle = kc; g.stroke(); g.globalAlpha = z.m ? 0.28 : 1;
    }
    // la aguja de la elegida
    if (elegida && cur >= 0) {
      const a = ang(cur, z.L);
      g.beginPath(); g.moveTo(G.cx + Math.cos(a) * (G.r0 - 6), G.cy + Math.sin(a) * (G.r0 - 6));
      g.lineTo(G.cx + Math.cos(a) * (G.R + 4), G.cy + Math.sin(a) * (G.R + 4));
      g.strokeStyle = TEMA.cyan; g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = z.m ? 0.28 : 1;
    }
    // los pasos: más pequeños cuanto más juntos
    const hueco = 2 * Math.PI * r / z.L;
    const rp = Math.max(1.1, Math.min(3.6, hueco * 0.32, G.paso * 0.36));
    for (let s = 0; s < z.L; s++) {
      const a = ang(s, z.L), x = G.cx + Math.cos(a) * r, y = G.cy + Math.sin(a) * r, e = pat[s];
      g.beginPath(); g.arc(x, y, e === 2 ? rp * 1.3 : e ? rp : Math.max(0.8, rp * 0.45), 0, Math.PI * 2);
      g.fillStyle = e === 2 ? TEMA.maxc : e ? kc : TEMA.n4;
      g.fill();
      if (s === cur) {
        g.beginPath(); g.arc(x, y, rp + 2.2, 0, Math.PI * 2);
        g.strokeStyle = TEMA.cyan; g.lineWidth = e ? 1.6 : 1; g.stroke(); g.lineWidth = 1;
      }
    }
  }
  g.globalAlpha = 1;
  // en el centro, la parte elegida y su cuenta
  const z = ebParte(ps, sel);
  g.textAlign = 'center';
  g.fillStyle = kc; g.font = '700 13px ' + TEMA.mono;
  g.fillText(String(sel), G.cx, G.cy + 1);
  g.fillStyle = TEMA.inkFaint; g.font = '600 8px ' + TEMA.mono;
  g.fillText(z.k + '/' + z.L, G.cx, G.cy + 12);
  g.textAlign = 'left';
}

function euclidBeatsPanel(dev, apply) {
  const wrap = el('div', 'bc ab eb');
  const byKey = {}; MIDIFX.euclidbeats.p.forEach(d => byKey[d.k] = d);
  const pista = abPistaDe(dev, P);
  const inst = pista && pista.inst ? pista.inst : null;
  const pads = padsDeInst(inst);
  const nomPad = pd => pd.fab ? T(pd.nom) : pd.nom;
  const nombreNota = n => { const pd = pads && pads.find(x => x.nota === n); return pd ? nomPad(pd) : noteName(n); };
  const opcion = (s, v, txt) => { const o = document.createElement('option'); o.value = v; o.textContent = txt; s.appendChild(o); return o; };
  let sel = clamp(EB_SEL[dev.id] || 1, 1, EB_PARTES);
  const filas = [];
  let pintaParte = () => {}, refrescarAjustes = () => {};

  // ---------- los anillos ----------
  const sA = el('div', 'sect');
  sA.appendChild(el('div', 'stitle', 'ANILLOS'));
  const caja = el('div', 'ebcaja');
  const cv = el('canvas', 'ebanillos');
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Las ocho partes en anillos concéntricos; pulsa un anillo para elegir su parte'));
  caja.appendChild(cv);
  sA.appendChild(caja);
  wrap.appendChild(sA);
  const anilloEn = ev => {
    const rc = cv.getBoundingClientRect(), G = ebGeo(Math.min(rc.width, rc.height));
    const d = Math.hypot(ev.clientX - rc.left - G.cx, ev.clientY - rc.top - G.cy);
    if (d < G.r0 - G.paso / 2 || d > G.R + G.paso / 2) return 0;
    return clamp(Math.round((G.R - d) / G.paso) + 1, 1, EB_PARTES);
  };
  cv.onpointerdown = ev => { const i = anilloEn(ev); if (i) elegir(i); };
  cv.onpointermove = ev => {
    const i = anilloEn(ev);
    cv.style.cursor = i ? 'pointer' : '';
    cv.title = i ? T('Parte') + ' ' + i + ' · ' + nombreNota(ebNota(dev.params, i, pads)) : '';
  };

  // ---------- las partes ----------
  const sP = el('div', 'sect');
  const tit = el('div', 'stitle', 'PARTES');
  const cuenta = el('span', 'cuenta');
  cuenta.textContent = pads ? INSTS[inst.type].n : T('CROMÁTICO');
  tit.appendChild(cuenta);
  sP.appendChild(tit);
  const rej = el('div', 'voces');
  for (let i = 1; i <= EB_PARTES; i++) {
    const F = { i };
    F.num = el('button', 'mut num', String(i));
    F.num.title = T('Elegir esta parte');
    F.num.onclick = () => elegir(i);
    F.son = el('select', 'num dest');
    F.pintaSonido = () => {
      F.son.innerHTML = '';
      opcion(F.son, -1, 'AUTO · ' + nombreNota(rcNotaAuto(i, pads)));
      if (pads) pads.forEach(pd => opcion(F.son, pd.nota, nomPad(pd)));
      else for (let n = 24; n <= 96; n++) opcion(F.son, n, noteName(n));
      const n = Math.round(+dev.params['n' + i]);
      if (n >= 0 && !F.son.querySelector('option[value="' + n + '"]')) opcion(F.son, n, noteName(n) + ' · ' + T('fuera del kit'));
      F.son.value = String(n >= 0 ? n : -1);
    };
    F.pintaSonido();
    F.son.title = T('Qué pad de la caja de ritmos toca esta parte. AUTO lo busca por su nombre en el kit de la pista');
    F.son.onpointerdown = () => H.push();
    F.son.onchange = () => { ponerParam(dev, byKey['n' + i], +F.son.value, apply); elegir(i); };
    F.mut = el('button', 'mut', 'M');
    F.mut.title = T('Callar esta parte sin perder sus ajustes');
    F.mut.onclick = () => {
      H.push();
      ponerParam(dev, byKey['m' + i], +dev.params['m' + i] > 0.5 ? 0 : 1, apply);
      refrescarTodo();
    };
    F.cta = el('span', 'cta');
    rej.append(F.num, F.son, F.mut, F.cta);
    filas.push(F);
  }
  sP.appendChild(rej);
  wrap.appendChild(sP);

  // ---------- la parte elegida ----------
  const sE = el('div', 'sect');
  const titE = el('div', 'stitle');
  const titTxt = el('span', '');
  titE.appendChild(titTxt);
  const dado = el('button', 'mut dado');
  dado.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MM_DADO + '</svg>';
  dado.title = T('Sortea pulsos, desplazamiento y acentos para esta parte');
  titE.appendChild(dado);
  sE.appendChild(titE);
  const cuerpo = el('div', 'ebparte');
  sE.appendChild(cuerpo);
  wrap.appendChild(sE);
  dado.onclick = () => {
    H.push(); ebSortear(dev.params, sel);
    ['p', 'o', 'a'].forEach(k => apply(k + sel, dev.params[k + sel]));
    pintaParte(); refrescarTodo();
  };
  pintaParte = () => {
    titTxt.textContent = T('PARTE') + ' ' + sel;
    cuerpo.innerHTML = '';
    const m1 = el('div', 'mandos3'), m2 = el('div', 'mandos3');
    const mando = (host, k) => {
      const d = byKey[k + sel];
      host.appendChild(makeKnob(Object.assign({}, d, { n: d.n.replace(/ \d+$/, ''), size: 32 }), +dev.params[d.k],
        v => { ponerParam(dev, d, v, apply); refrescarTodo(); }, () => H.push()));
    };
    ['l', 'p', 'o'].forEach(k => mando(m1, k));
    ['a', 'v'].forEach(k => mando(m2, k));
    const celRes = el('div', 'swcell');
    celRes.append(el('div', 'lb', 'Resolución'),
      selParam(byKey['r' + sel], dev, apply, MSQ_RATE_N.map((n, j) => [j, T(n)]),
        { cls: 'num res', titulo: T('Cuánto dura cada paso de esta parte'), luego: refrescarTodo }));
    m2.appendChild(celRes);
    cuerpo.append(m1, m2);
  };

  // ---------- ajustes y volcado ----------
  const sAj = el('div', 'sect');
  sAj.appendChild(el('div', 'stitle', 'AJUSTES'));
  const mandosAj = el('div', 'mandos');
  mandosAj.appendChild(c1Knob(byKey.gate, dev, apply));
  mandosAj.appendChild(c1Knob(byKey.acc, dev, apply));
  sAj.appendChild(mandosAj);
  const grvCel = el('div', 'swcell');
  grvCel.append(el('div', 'lb', byKey.grv.n), swBoton(byKey.grv, dev, apply, { cls: '', ancho: 1 }));
  sAj.appendChild(grvCel);
  const bake = el('button', 'sw', 'Volcar a clip');
  bake.title = T('Convierte lo que tocan las ocho partes en un clip MIDI editable, desde el cabezal');
  const vc = selParam(byKey.vc, dev, apply, EB_VOLCADOS.map((n, j) => [j, T(n)]),
    { cls: 'num vm', titulo: T('Qué se vuelca: el ciclo en que todas las partes vuelven a empezar juntas, o unos compases'), luego: () => refrescarAjustes() });
  const filaBake = el('div', 'fila');
  filaBake.append(bake, vc);
  sAj.appendChild(filaBake);
  const info = el('div', 'info');
  sAj.appendChild(info);
  wrap.appendChild(sAj);

  refrescarAjustes = () => {
    const c = ebCiclo(dev.params, P);
    if (!c) { info.textContent = T('Todas las partes están calladas'); return; }
    info.textContent = T('Vuelven a empezar juntas cada') + ' ' + (+c.comp.toFixed(2)) + ' ' + T('comp.');
  };
  function pintaFila(F) {
    const z = ebParte(dev.params, F.i);
    F.num.classList.toggle('on', F.i === sel);
    F.mut.classList.toggle('on', z.m);
    F.cta.textContent = z.k + '/' + z.L;
    F.cta.classList.toggle('callada', z.m);
  }
  let firma = '';
  function refrescarTodo() { filas.forEach(pintaFila); refrescarAjustes(); firma = ''; }
  function elegir(i) {
    sel = EB_SEL[dev.id] = i;
    pintaParte(); refrescarTodo();
  }

  bake.onclick = () => {
    const t = abPistaDe(dev, P);
    if (!t || t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
    const plan = ebPlanVolcado(dev.params, P);
    if (!plan) { toast('Todas las partes están calladas'); return; }
    const at = volcarDesde();
    /* La MISMA `ebNotas` que usa el planificador, y RECTA, desde el origen: el
       clip empieza en el paso 0 de cada parte, que es donde vuelven a coincidir. */
    const notas = ebNotas(dev, 0, plan.len, proyectoRecto(P))
      .map(x => ({ p: x.p, s: +x.abs.toFixed(6), l: x.l, v: x.v }))
      .filter(x => x.s >= -1e-9 && x.s < plan.len - 1e-9);
    if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
    H.push();
    const donde = volcarClip(t, { name: 'EuclidBeats', len: plan.len, loop: true, loopLen: plan.len, notes: notas }, at);
    renderAll();
    toast(T('Notas volcadas') + ': ' + notas.length + ' · ' + T('comp.') + ': ' + (+(plan.len / msqCompas(P)).toFixed(2))
      + (plan.cortado ? ' · ' + T('no cabía y se ha cortado') : '') + donde);
  };

  pintaParte(); refrescarTodo();

  /* El lienzo, desde el bucle de los paneles: sólo se repinta si cambia lo
     que enseña —los parámetros, la parte elegida, el tema y el paso de cada
     anillo—. */
  PANEL_DRAW.push(() => {
    if (!cv.isConnected) return;
    let f = sel + '|' + (TEMA.amber || '') + '|' + cv.clientWidth;
    for (let i = 1; i <= EB_PARTES; i++) {
      const z = ebParte(dev.params, i);
      f += '|' + z.L + ',' + z.k + ',' + z.o + ',' + z.a + ',' + z.r + ',' + (z.m ? 1 : 0) + ',' + (z.m ? -1 : ebCabezal(z, P));
    }
    if (f === firma) return;
    firma = f;
    ebDibujar(cv, dev, sel);
  });
  return wrap;
}

})(); // ── fin de los nombres propios
