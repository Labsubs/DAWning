/* ============================================================================
   EL EDITOR DE LA EXPRESIÓN POR NOTA (MPE) · como en Live
   En el carril de abajo, «Inflexión», «Deslizamiento» y «Presión» enseñan la
   curva de CADA nota en su tramo —las elegidas, enteras; las demás, tenues— y
   el lápiz dibuja la de la nota que hay debajo del puntero: la elegida, si hay
   alguna en ese pulso; si no, la de arriba, que pasa a ser la elegida. Encima
   de la nota, en la rejilla, se ve la curva del carril puesto (la inflexión,
   si el carril es otro), la inflexión en filas de semitono con el Rango MPE
   del instrumento de la pista.
   · arrastrar dibuja —con el puntero y con el lápiz, porque una curva por
     nota se dibuja, no se coloca punto a punto—, rellenando los pasos que el
     puntero se salta;
   · Alt+clic quita el punto más cercano; ⇧+Alt+clic, la curva entera.
   Quien edita COPIA antes la curva de su nota (`mpeCopia`): duplicar una nota
   la deja compartiendo arrays con la copia.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { renderExpr, prCurvasMpe, notaCondCorta, notaEtiqueta, notaCondLista, pasosPaso, pasosEn, pasosCursor, pasosCursorPintar, pasosMidi, pasosTecla, prAerosol, renderVel, previewNote });
Object.defineProperties(globalThis, { MPE_CARRIL: { get: () => MPE_CARRIL, enumerable: true, configurable: true }, PR_CARRIL_NOTA: { get: () => PR_CARRIL_NOTA, enumerable: true, configurable: true }, PASOS: { get: () => PASOS, enumerable: true, configurable: true } });
const MPE_CARRIL = { mpb: 'b', msl: 's', mpr: 'p' };
const MPE_CARRIL_ROT = { mpb: 'Inflex.', msl: 'Desliz.', mpr: 'Presión' };
function mpeCarril() { const k = carrilPR(); return MPE_CARRIL[k] || null; }
function renderExpr(c, lane) {
  const k = MPE_CARRIL[lane];
  const box = $('#velIn'); box.innerHTML = '';
  const W = Math.max(400, c.len * V.prPpb);
  prCajaCarril(box, W, false);
  const alto = box.clientHeight || 60;
  const cv = el('canvas');
  cv.style.width = W + 'px'; cv.style.height = alto + 'px';
  cv.style.position = 'absolute'; cv.style.left = '0'; cv.style.top = '0';
  box.appendChild(cv);
  const { g } = ajustarCanvas(cv, W, Math.max(1, alto));
  const bip = k === 'b';
  const y = v => bip ? alto / 2 - v * (alto / 2 - 2) : alto - 1 - v * (alto - 2);
  const vDe = ev => {
    const r = box.getBoundingClientRect(), yy = ev.clientY - r.top;
    return bip ? clamp((alto / 2 - yy) / (alto / 2 - 2), -1, 1) : clamp((alto - 1 - yy) / (alto - 2), 0, 1);
  };
  g.clearRect(0, 0, W, alto);
  g.strokeStyle = TEMA.n4; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, Math.round(y(0)) + .5); g.lineTo(W, Math.round(y(0)) + .5); g.stroke();
  const kc = colPR(), notas = (c.notes || []).slice().sort((a, b) => a.s - b.s);
  let alguna = false;
  notas.forEach(n => {
    const sel = NSEL.has(n), a = n.x && n.x[k];
    const x0 = n.s * V.prPpb, x1 = (n.s + n.l) * V.prPpb;
    /* El tramo de la nota, para saber dónde se dibuja. */
    g.fillStyle = sel ? kc.glow : TEMA.tinteCyan || 'rgba(0,0,0,.04)';
    if (sel) g.fillRect(x0, 0, Math.max(1, x1 - x0), alto);
    if (!a || a.length < 2) return;
    alguna = true;
    g.globalAlpha = sel ? 1 : 0.45;
    g.strokeStyle = sel ? kc.base : TEMA.inkDim; g.lineWidth = sel ? 1.5 : 1;
    g.beginPath();
    g.moveTo(x0, y(mpeValor(a, 0)));
    for (let i = 0; i < a.length; i += 2) {
      if (a[i] > n.l) { g.lineTo(x1, y(mpeValor(a, n.l))); break; }
      g.lineTo(x0 + a[i] * V.prPpb, y(a[i + 1]));
    }
    if (a[a.length - 2] < n.l) g.lineTo(x1, y(a[a.length - 1]));
    g.stroke();
    if (sel && a.length <= 400) {
      g.fillStyle = kc.hi;
      for (let i = 0; i < a.length; i += 2) if (a[i] <= n.l) { g.beginPath(); g.arc(x0 + a[i] * V.prPpb, y(a[i + 1]), 2, 0, 6.2832); g.fill(); }
    }
    g.globalAlpha = 1;
  });
  if (!alguna && !NSEL.size) {
    g.fillStyle = TEMA.inkFaint; g.font = '9px ' + TEMA.mono;
    g.fillText(T('sin curvas · arrastra sobre una nota para dibujar la suya, Alt+clic borra un punto, ⇧+Alt+clic la curva'), 8, 12);
  }
  /* La nota que hay en un pulso: la elegida si hay alguna; si no, la de
     arriba. */
  const notaEn = b => {
    const aqui = (c.notes || []).filter(n => b >= n.s - 1e-9 && b <= n.s + n.l + 1e-9);
    if (!aqui.length) return null;
    return aqui.find(n => NSEL.has(n)) || aqui.sort((p, q) => q.p - p.p)[0];
  };
  const pulsoEn = ev => Math.max(0, (ev.clientX - box.getBoundingClientRect().left) / V.prPpb);
  cv.onpointerdown = ev => {
    ev.preventDefault();
    const b = pulsoEn(ev), n = notaEn(b);
    if (!n) return;
    if (!NSEL.has(n)) { NSEL.clear(); NSEL.add(n); }
    H.push();
    if (ev.altKey) {
      if (n.x && n.x[k]) {
        if (ev.shiftKey) delete n.x[k];
        else {
          const a = n.x[k].slice(); let mejor = -1, d = 8;
          for (let i = 0; i < a.length; i += 2) {
            const dd = Math.abs((n.s + a[i]) * V.prPpb - (b * V.prPpb));
            if (dd < d) { d = dd; mejor = i; }
          }
          if (mejor >= 0) { a.splice(mejor, 2); n.x = mpeCopia(Object.assign({}, n.x, { [k]: a })) || {}; if (!n.x[k]) delete n.x[k]; }
        }
        if (n.x && !mpeTiene(n)) delete n.x;
      }
      renderPR(); if (E.playing) E.repicarMidi(); return;
    }
    /* Copiar antes de escribir: la curva puede ser la de otra nota (Duplicar). */
    n.x = mpeCopia(n.x) || {};
    const pares = [];
    const a0 = n.x[k] || [];
    for (let i = 0; i < a0.length; i += 2) pares.push([a0[i], a0[i + 1]]);
    const paso = Math.min(pasoLapiz(), 0.0625);
    const enPaso = e2 => clamp(Math.round((pulsoEn(e2) - n.s) / paso) * paso, 0, n.l);
    const poner = (t2, v2) => {
      const i = pares.findIndex(q => Math.abs(q[0] - t2) < paso * 0.4);
      if (i >= 0) pares[i][1] = v2; else pares.push([t2, v2]);
    };
    const volcar = () => {
      pares.sort((p, q) => p[0] - q[0]);
      const plano = [];
      pares.forEach(([t2, v2]) => plano.push(+t2.toFixed(4), +v2.toFixed(3)));
      /* Una curva de un solo punto es un valor fijo: se le pone un segundo
         al final de la nota para que se lea como una recta. */
      if (plano.length === 2) plano.push(+n.l.toFixed(4), plano[1]);
      n.x[k] = plano;
    };
    let tAnt = enPaso(ev), vAnt = vDe(ev);
    poner(tAnt, vAnt); volcar(); renderExpr(c, lane);
    arrastre(ev, {
      onMove: e2 => {
        const t2 = enPaso(e2), v2 = vDe(e2);
        const n2 = Math.round(Math.abs(t2 - tAnt) / paso);
        for (let j = 1; j <= n2; j++) { const f = j / n2; poner(tAnt + (t2 - tAnt) * f, vAnt + (v2 - vAnt) * f); }
        if (!n2) poner(t2, v2);
        tAnt = t2; vAnt = v2;
        volcar(); renderExpr(c, lane);
      },
      onEnd: () => { renderPR(); if (E.playing) E.repicarMidi(); }
    });
  };
}
/* Las curvas encima de las notas, en la rejilla: una capa SVG por encima de
   todas, sin puntero, para que la inflexión pueda salirse de su fila —es lo
   que dice: cuántos semitonos se va la nota—. */
function prCurvasMpe(c, cont, W, ALTO, t) {
  const notas = (c.notes || []).filter(mpeTiene);
  if (!notas.length) return;
  const k = mpeCarril() || 'b';
  const NS = 'http://www.w3.org/2000/svg';
  const sv = document.createElementNS(NS, 'svg');
  sv.setAttribute('class', 'mpec'); sv.setAttribute('width', W); sv.setAttribute('height', ALTO);
  const rango = mpeRango(t);
  notas.forEach(n => {
    const a = n.x[k];
    if (!a || a.length < 2) return;
    const x0 = (prOx(n) + n.s) * V.prPpb, top = prY(n.p) + 1, h = V.noteH - 2, yc = top + h / 2;
    const yv = v => k === 'b' ? yc - v * rango * V.noteH : top + (1 - v) * h;
    const pts = [[x0, yv(mpeValor(a, 0))]];
    for (let i = 0; i < a.length && a[i] <= n.l; i += 2) pts.push([x0 + a[i] * V.prPpb, yv(a[i + 1])]);
    pts.push([x0 + n.l * V.prPpb, yv(mpeValor(a, n.l))]);
    const pl = document.createElementNS(NS, 'polyline');
    pl.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
    if (NSEL.has(n)) pl.setAttribute('class', 'sel');
    sv.appendChild(pl);
  });
  cont.appendChild(sv);
}

/* ----------------------------------------------------------------------------
   LOS CARRILES DE UN VALOR POR NOTA (20-nov-2026): «Ratchet» —los golpes,
   de 1 a 4— y, con su entrega, «Probabilidad». Una barra por nota, como la
   velocidad: con el puntero se arrastra (a todas las elegidas, si es de
   ellas) y con el lápiz se pinta por encima de varias. El valor es absoluto,
   el de la altura del puntero. Cada tipo dice cómo se lee y se escribe.
   ---------------------------------------------------------------------------- */
const PR_CARRIL_NOTA = {
  prob: { rot: 'Prob.', deF: f => clamp(Math.round(f * 100), 0, 100), aF: v => v / 100, lee: n => (n.pr != null ? n.pr : 100),
    pon: (n, v) => { if (v >= 100) delete n.pr; else n.pr = v; }, txt: v => v + ' %' },
  /* `deF` pasa de la altura (0 abajo, 1 arriba) al valor y `aF` al revés. */
  rat: { rot: 'Ratch.', deF: notaRatDeF, aF: notaRatAF, lee: notaRat,
    pon: (n, v) => { if (v > 1) n.r = v; else delete n.r; }, txt: v => v + ' ' + T(v === 1 ? 'golpe' : 'golpes') },
  /* Los OPERADORES DE NOTA: la curva y la velocidad del último golpe, y la
     dispersión de velocidad. */
  ratc: { rot: 'Curva', deF: f => clamp(Math.round(f * 40) * 5 - 100, -100, 100), aF: v => (v + 100) / 200, lee: n => clamp(Math.round(+n.rc) || 0, -100, 100),
    pon: (n, v) => { if (v) n.rc = v; else delete n.rc; },
    txt: v => v ? (v > 0 ? '+' : '') + v + ' · ' + T(v > 0 ? 'acelerando' : 'frenando') : T('iguales') },
  ratv: { rot: 'Vel. fin.', deF: f => clamp(Math.round(f * 40) * 5, 0, 200), aF: v => v / 200, lee: n => n.rv != null ? clamp(+n.rv, 0, 200) : 100,
    pon: (n, v) => { if (v === 100) delete n.rv; else n.rv = v; }, txt: v => v + ' %' },
  vsp: { rot: 'Disp.', deF: f => clamp(Math.round(f * 64), 0, 64), aF: v => v / 64, lee: n => clamp(Math.round(+n.vd) || 0, 0, 64),
    pon: (n, v) => { if (v > 0) n.vd = v; else delete n.vd; }, txt: v => '±' + v }
};
function renderNotaCarril(c, k) {
  const K = PR_CARRIL_NOTA[k];
  const box = $('#velIn'); box.innerHTML = '';
  prCajaCarril(box, Math.max(400, c.len * V.prPpb), true);
  const alto = box.clientHeight || 60;
  const vDe = ev => K.deF(clamp(1 - (ev.clientY - box.getBoundingClientRect().top) / alto, 0, 1));
  const alt = v => K.aF(v) * 100;
  const cuenta = new Map();
  prNotasEditor(c).slice().sort((a, b) => (prOx(a) + a.s) - (prOx(b) + b.s) || b.p - a.p).forEach(n => {
    const kk = (prOx(n) + n.s).toFixed(4), i = cuenta.get(kk) || 0; cuenta.set(kk, i + 1);
    const d = el('div', 'vbar' + (NSEL.has(n) ? ' sel' : ''));
    d.title = (PR_PAD_NOM.get(n.p) ? PR_PAD_NOM.get(n.p) + ' · ' : '') + noteName(n.p) + ' · ' + K.txt(K.lee(n));
    d.style.left = ((prOx(n) + n.s) * V.prPpb + i * 5) + 'px'; d.style.width = Math.max(3, Math.min(10 - i * 2, n.l * V.prPpb)) + 'px';
    { const xc = prEntradaDe(n); if (xc && xc.c !== c) prColorNota(d, xc.t, xc.c); }   // cada barra, del color de su clip
    d.style.height = alt(K.lee(n)) + '%';
    d.onpointerdown = e => {
      if (V.prTool === 'draw') return;
      e.preventDefault();
      const grupo = NSEL.has(n) && NSEL.size > 1 ? [...NSEL] : [n];
      H.push();
      const pon = ev => { const v = vDe(ev); grupo.forEach(m => K.pon(m, v)); renderNotaCarril(c, k); };
      pon(e);
      arrastre(e, { onMove: pon, onEnd: () => { renderPR(); if (E.playing) E.repicarMidi(); } });
    };
    box.appendChild(d);
  });
  box.onpointerdown = e => {
    if (V.prTool !== 'draw') return;
    e.preventDefault(); H.push();
    const xDe = ev => ev.clientX - box.getBoundingClientRect().left;
    const media = Math.max(3, (prRejilla() > 0 ? prRejilla() : 0.25) * V.prPpb / 2);
    let x0 = xDe(e);
    const aplicar = ev => {
      const x1 = xDe(ev), v = vDe(ev), a = Math.min(x0, x1) - media, z = Math.max(x0, x1) + media;
      prNotasEditor(c).forEach(n => { const xn = (prOx(n) + n.s) * V.prPpb; if (xn >= a && xn <= z) K.pon(n, v); });
      x0 = x1; renderNotaCarril(c, k);
    };
    aplicar(e);
    arrastre(e, { onMove: aplicar, onEnd: () => { renderPR(); if (E.playing) E.repicarMidi(); } });
  };
}
/* La condición y la probabilidad de una nota, escritas corto: «1:4», «1ª»,
   «¬1ª», «PRE», «¬PRE», «60%». */
const NOTA_COND_CORTA = { '1': '1ª', '!1': '¬1ª', 'pre': 'PRE', '!pre': '¬PRE', 'fill': 'REL', '!fill': '¬REL' };
function notaCondCorta(c) {
  const s = NOTA_COND_CORTA[c];
  return s ? (/fill$/.test(c) ? T(s) : s) : c;
}
function notaEtiqueta(n) {
  const o = [];
  if (n.c) o.push(notaCondCorta(n.c));
  if (n.pr != null && n.pr < 100) o.push(n.pr + '%');
  if (n.vd > 0) o.push('±' + Math.round(n.vd));   // la dispersión de velocidad
  return o.join(' ');
}
/* Las condiciones del menú, como en el aparato: A:B con B de 2 a 8. */
function notaCondLista() {
  const o = [['', 'Siempre'], ['1', '1ª vuelta'], ['!1', 'Menos la 1ª vuelta'], ['pre', 'Si la anterior sonó'], ['!pre', 'Si la anterior no sonó'],
    ['fill', 'Con relleno'], ['!fill', 'Sin relleno']];
  for (let b = 2; b <= 8; b++) for (let a = 1; a <= b; a++) o.push([a + ':' + b, a + ':' + b]);
  return o;
}
PR_MENU_MAS.push(c => {
  const sel = (c.notes || []).filter(n => NSEL.has(n));
  if (!sel.length) return [];
  const hecho = () => { renderPR(); renderLanes(); if (E.playing) E.repicarMidi(); };
  const cond = v => () => { H.push(); sel.forEach(n => { if (v) n.c = v; else delete n.c; }); hecho(); };
  const prob = v => () => { H.push(); sel.forEach(n => { if (v >= 100) delete n.pr; else n.pr = v; }); hecho(); };
  const marca = f => sel.every(f) ? '✓ ' : '\u2003 ';
  return ['-',
    ['Condición', null, null, () => {
      const l = notaCondLista(), o = [];
      const ab = x => /^\d+:\d+$/.test(x[0]);
      l.forEach((x, i) => {
        if (ab(x) && !ab(l[i - 1])) o.push('-', T('Vuelta A de cada B'));
        o.push([marca(n => (n.c || '') === x[0]) + (ab(x) ? x[1] : T(x[1])), cond(x[0]), null, null, 1]);
      });
      return o;
    }],
    ['Probabilidad', null, null, () => [100, 90, 75, 66, 50, 33, 25, 10].map(v => [marca(n => (n.pr != null ? n.pr : 100) === v) + v + ' %', prob(v), null, null, 1])]];
});
[[EN, { 'Probabilidad': 'Probability', 'Prob.': 'Prob.', 'Condición': 'Condition', 'Siempre': 'Always', '1ª vuelta': '1st turn',
  'Menos la 1ª vuelta': 'All but the 1st turn', 'Si la anterior sonó': 'If the previous one played', 'Si la anterior no sonó': "If the previous one didn't play",
  'Vuelta A de cada B': 'Turn A of every B' }],
 [CATALA, { 'Probabilidad': 'Probabilitat', 'Prob.': 'Prob.', 'Condición': 'Condició', 'Siempre': 'Sempre', '1ª vuelta': '1a volta',
  'Menos la 1ª vuelta': 'Totes menys la 1a volta', 'Si la anterior sonó': "Si l'anterior ha sonat", 'Si la anterior no sonó': "Si l'anterior no ha sonat",
  'Vuelta A de cada B': 'Volta A de cada B' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

/* Lo que el carril y el menú de la rejilla ponen a las notas elegidas (o a la
   de debajo): los golpes. */
PR_MENU_MAS.push(c => {
  const sel = (c.notes || []).filter(n => NSEL.has(n));
  if (!sel.length) return [];
  const poner = r => () => { H.push(); sel.forEach(n => { if (r > 1) n.r = r; else delete n.r; }); renderPR(); renderLanes(); if (E.playing) E.repicarMidi(); };
  /* Los OPERADORES DE NOTA: más golpes, su curva, la velocidad del último y
     la dispersión de velocidad. */
  const marca = f => sel.every(f) ? '✓ ' : '\u2003 ', K = PR_CARRIL_NOTA;
  const campo = (k, neutro) => v => () => { H.push(); sel.forEach(n => { if (v === neutro) delete n[k]; else n[k] = v; }); renderPR(); renderLanes(); if (E.playing) E.repicarMidi(); };
  const lista = (q, k, neutro, vs) => () => vs.map(v => [marca(n => K[q].lee(n) === v) + K[q].txt(v), campo(k, neutro)(v), null, null, 1]);
  return ['-', ['Golpes (ratchet)', null, null, () => NOTA_RAT_MENU.map(r => [marca(n => notaRat(n) === r) + r, poner(r), null, null, 1])],
    ['Curva de los golpes', null, null, lista('ratc', 'rc', 0, [100, 50, 25, 0, -25, -50, -100])],
    ['Velocidad del último golpe', null, null, lista('ratv', 'rv', 100, [200, 150, 125, 100, 75, 50, 25, 0])],
    ['Dispersión de velocidad', null, null, lista('vsp', 'vd', 0, [0, 4, 8, 12, 16, 24, 32, 48, 64])]];
});
[[EN, { 'Con relleno': 'With fill', 'Sin relleno': 'Without fill', 'REL': 'FILL', '¬REL': '¬FILL',
  'Modo relleno': 'Fill mode', 'Modo relleno: encendido': 'Fill mode: on', 'Modo relleno: apagado': 'Fill mode: off',
  'Encendido, suenan las notas con la condición Con relleno y callan las de Sin relleno (⌥F)': 'When on, notes with the With fill condition play and those with Without fill go silent (⌥F)',
  'Curva de los golpes': 'Hit curve', 'Velocidad del último golpe': 'Last hit velocity', 'Dispersión de velocidad': 'Velocity spread',
  'Curva de golpes': 'Hit curve', 'Vel. último golpe': 'Last hit vel.', 'Dispersión vel.': 'Vel. spread',
  'Curva': 'Curve', 'Vel. fin.': 'End vel.', 'Disp.': 'Spread', 'acelerando': 'speeding up', 'frenando': 'slowing down', 'iguales': 'even' }],
 [CATALA, { 'Con relleno': 'Amb farciment', 'Sin relleno': 'Sense farciment', 'REL': 'FARC', '¬REL': '¬FARC',
  'Modo relleno': 'Mode farciment', 'Modo relleno: encendido': 'Mode farciment: encès', 'Modo relleno: apagado': 'Mode farciment: apagat',
  'Encendido, suenan las notas con la condición Con relleno y callan las de Sin relleno (⌥F)': 'Encès, sonen les notes amb la condició Amb farciment i callen les de Sense farciment (⌥F)',
  'Curva de los golpes': 'Corba dels cops', 'Velocidad del último golpe': "Velocitat de l'últim cop", 'Dispersión de velocidad': 'Dispersió de velocitat',
  'Curva de golpes': 'Corba de cops', 'Vel. último golpe': 'Vel. últim cop', 'Dispersión vel.': 'Dispersió vel.',
  'Curva': 'Corba', 'Vel. fin.': 'Vel. fin.', 'Disp.': 'Disp.', 'acelerando': 'accelerant', 'frenando': 'frenant', 'iguales': 'iguals' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
[[EN, { 'Ratchet': 'Ratchet', 'Ratch.': 'Ratch.', 'golpe': 'hit', 'golpes': 'hits', 'Golpes (ratchet)': 'Hits (ratchet)' }],
 [CATALA, { 'Ratchet': 'Ratchet', 'Ratch.': 'Ratch.', 'golpe': 'cop', 'golpes': 'cops', 'Golpes (ratchet)': 'Cops (ratchet)' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

/* <<PASOS_AEROSOL>> ---------------------------------------------------------
   ENTRADA POR PASOS Y AEROSOL del editor MIDI (8-dic-2026, ideas de Bitwig).
   · PASOS (herramienta 6): un clic pone el CURSOR en una casilla de la
     rejilla. Lo que se toca en el teclado MIDI —también el Push y TouchDAWn,
     que entran por `midiAPista`— se escribe ahí, en el clip activo y con su
     velocidad. Las teclas que se pulsan mientras otra sigue abajo son del
     mismo acorde, y al soltarlas TODAS el cursor avanza lo que dura el
     acorde. → con teclas pulsadas lo alarga un paso; sin teclas deja un
     silencio. ← retrocede un paso (con teclas, acorta el acorde). ⌫ borra lo
     que empieza en el paso de antes y retrocede. El paso es la rejilla del
     editor (sin rejilla, 1/16). No hace falta que corra el transporte, y lo
     que se toca sigue sonando; mientras se graba no se escribe nada. Las
     notas entran en el clip al pulsar la tecla, así que se ven y se deshacen
     como cualquier otra (un paso de deshacer por acorde).
   · AEROSOL (herramienta 5): arrastrar pinta una FILA de notas, una por
     casilla, a la altura del primer clic, y lo que el puntero sube o baja
     respecto del clic es la velocidad de todas (100 en el clic, medio punto
     por píxel). Con ⌥ cada casilla toma la altura del puntero al pasar por
     ella, como un secuenciador por pasos, y la velocidad se queda en 100.
     Volver atrás encoge la fila. Un clic sobre una nota la borra.
   ---------------------------------------------------------------------------- */
const PASOS = { b: 0, clip: null, acorde: null, vivas: new Set() };
function pasosPaso() { const g = prRejilla(); return g > 0 ? g : 0.25; }
function pasosEn() { return V.prTool === 'step' && V.pane === 'pr'; }
/* El clip activo del editor, y el cursor en su sitio si se cambió de clip. */
function pasosClip() {
  const sc = selClip();
  if (!sc || !sc.c || sc.t.type !== 'midi') return null;
  if (PASOS.clip !== sc.c.id) { PASOS.clip = sc.c.id; PASOS.b = 0; PASOS.acorde = null; }
  sc.c.notes = sc.c.notes || [];
  return sc.c;
}
function pasosRepintar() { renderPR(); renderLanes(); if (E.playing) E.repicarMidi(); }
function pasosCursor(b) {
  const c = pasosClip(); if (!c) return;
  PASOS.acorde = null;
  PASOS.b = clamp(b, 0, Math.max(0, bucCont(c) - pasosPaso()));
  renderPR();
}
function pasosCursorPintar(notes, c, ox) {
  if (V.prTool !== 'step') return;
  if (PASOS.clip !== c.id) { PASOS.clip = c.id; PASOS.b = 0; PASOS.acorde = null; }
  const d = el('div', 'pasoCur');
  d.style.left = ((ox + PASOS.b) * V.prPpb) + 'px';
  d.style.width = Math.max(2, pasosPaso() * V.prPpb) + 'px';
  notes.appendChild(d);
}
/* Una tecla del teclado MIDI (desde `midiAPista`). */
function pasosMidi(p, v, on) {
  if (!pasosEn() || (V.rec && E.playing)) return;
  const c = pasosClip(); if (!c) return;
  if (on) {
    if (PASOS.b >= bucCont(c) - 1e-9) { toast(T('Entrada por pasos: el clip se acaba aquí')); return; }
    if (!PASOS.acorde) { H.push(); PASOS.acorde = { s: PASOS.b, n: 1, notas: [] }; NSEL.clear(); }
    const A = PASOS.acorde;
    PASOS.vivas.add(p);
    if (A.notas.some(x => x.p === p)) return;      // la misma tecla otra vez dentro del acorde
    const nt = { p, s: A.s, l: Math.min(A.n * pasosPaso(), bucCont(c) - A.s), v: clamp(Math.round(v) || 100, 1, 127) };
    c.notes.push(nt); A.notas.push(nt); NSEL.add(nt);
    resolverSolapes(c, A.notas);
  } else {
    if (!PASOS.vivas.delete(p)) return;
    if (PASOS.vivas.size || !PASOS.acorde) return;
    const A = PASOS.acorde; PASOS.acorde = null;
    PASOS.b = Math.min(A.s + A.n * pasosPaso(), bucCont(c));
  }
  pasosRepintar();
}
/* → ← ⌫ con la herramienta Pasos (ATAJOS). */
function pasosTecla(k) {
  const c = pasosClip(); if (!c) return;
  const paso = pasosPaso(), fin = bucCont(c), A = PASOS.acorde;
  if (k === 'ArrowRight') {
    if (A) {
      if (A.s + (A.n + 1) * paso > fin + 1e-9) return;
      A.n++; A.notas.forEach(n => { n.l = A.n * paso; }); resolverSolapes(c, A.notas);
    } else PASOS.b = Math.min(PASOS.b + paso, fin);                  // un silencio
  } else if (k === 'ArrowLeft') {
    if (A) { if (A.n > 1) { A.n--; A.notas.forEach(n => { n.l = A.n * paso; }); } }
    else PASOS.b = Math.max(0, PASOS.b - paso);
  } else if (k === 'Backspace' && !A) {
    const a = Math.max(0, PASOS.b - paso), b = PASOS.b;
    const fuera = c.notes.filter(n => n.s >= a - 1e-9 && n.s < b - 1e-9);
    if (fuera.length) { H.push(); fuera.forEach(n => { c.notes.splice(c.notes.indexOf(n), 1); NSEL.delete(n); }); }
    PASOS.b = a;
  } else return;
  pasosRepintar();
}
/* El AEROSOL: el gesto entero, desde el `pointerdown` de la rejilla. */
function prAerosol(e, c, r, x0, y0, beatAt, pitchAt) {
  H.push();
  c.notes = c.notes || [];
  NSEL.clear();
  const paso = pasosPaso(), largo = Math.min(+$('#prLen').value || paso, paso), fin = bucCont(c);
  const alt = e.altKey;
  const altura = y => { let p = pitchAt(y); if (prEscalaLock()) p = alGrado(p, 1); return clamp(p, 0, 127); };
  const casilla = x => Math.floor(Math.max(0, beatAt(x)) / paso + 1e-9);
  const p0 = altura(y0), k0 = casilla(x0), fila = new Map();
  let v = 100, oida = null;
  const poner = (x, y) => {
    const k1 = casilla(x), pY = altura(y);
    if (!alt) v = clamp(Math.round(100 + (y0 - y) / 2), 1, 127);
    const a = Math.min(k0, k1), b = Math.max(k0, k1);
    for (const [k, n] of fila) if (k < a || k > b) { c.notes.splice(c.notes.indexOf(n), 1); NSEL.delete(n); fila.delete(k); }
    for (let k = a; k <= b; k++) {
      const s = k * paso;
      if (s >= fin - 1e-9) break;
      let n = fila.get(k);
      if (!n) {
        n = { p: alt ? pY : p0, s, l: Math.min(largo, fin - s), v };
        c.notes.push(n); NSEL.add(n); fila.set(k, n);
      } else if (alt && k === k1) n.p = pY;
      if (!alt) n.v = v;
    }
    resolverSolapes(c, [...fila.values()]);
    const oye = alt ? pY : p0;
    if (oye !== oida) { oida = oye; previewNote(oye, v); }
    renderPR();
  };
  poner(x0, y0);
  arrastre(e, {
    onMove: ev => poner(ev.clientX - r.left, ev.clientY - r.top),
    onEnd: () => { resolverSolapes(c, [...fila.values()]); pasosRepintar(); }
  });
}
[[EN, { 'Aerosol: una fila de notas a la rejilla; la altura del arrastre es la velocidad (5)': 'Spray: a row of notes on the grid; how far you drag up or down is the velocity (5)',
  'Pasos: escribir desde el cursor con el teclado MIDI (6)': 'Steps: write from the cursor with the MIDI keyboard (6)',
  'Arrastra: una fila de notas · arriba o abajo, la velocidad · ⌥, la altura de cada paso': 'Drag: a row of notes · up or down, the velocity · ⌥, the pitch of each step',
  'Clic: el cursor · toca en el teclado MIDI · → silencio · ← atrás · ⌫ borra el paso': 'Click: the cursor · play the MIDI keyboard · → rest · ← back · ⌫ deletes the step',
  'Entrada por pasos: el clip se acaba aquí': 'Step input: the clip ends here',
  'Puntero / lápiz / área / goma / aerosol / pasos': 'Pointer / pencil / range / eraser / spray / steps',
  'Entrada por pasos: silencio, atrás y borrar el paso': 'Step input: rest, back and delete the step' }],
 [CATALA, { 'Aerosol: una fila de notas a la rejilla; la altura del arrastre es la velocidad (5)': "Esprai: una fila de notes a la quadrícula; l'alçada de l'arrossegament és la velocitat (5)",
  'Pasos: escribir desde el cursor con el teclado MIDI (6)': 'Passos: escriure des del cursor amb el teclat MIDI (6)',
  'Arrastra: una fila de notas · arriba o abajo, la velocidad · ⌥, la altura de cada paso': "Arrossega: una fila de notes · amunt o avall, la velocitat · ⌥, l'alçada de cada pas",
  'Clic: el cursor · toca en el teclado MIDI · → silencio · ← atrás · ⌫ borra el paso': 'Clic: el cursor · toca al teclat MIDI · → silenci · ← enrere · ⌫ esborra el pas',
  'Entrada por pasos: el clip se acaba aquí': "Entrada per passos: el clip s'acaba aquí",
  'Puntero / lápiz / área / goma / aerosol / pasos': 'Punter / llapis / àrea / goma / esprai / passos',
  'Entrada por pasos: silencio, atrás y borrar el paso': 'Entrada per passos: silenci, enrere i esborrar el pas' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
/* <</PASOS_AEROSOL>> */
/* RACKS · LOS REPARTOS: sus textos (el módulo va antes que los diccionarios). */
[[EN, { 'Reparto': 'Split', 'En paralelo': 'In parallel', 'Por bandas': 'By bands', 'M/S': 'M/S',
  'Transitorio y cuerpo': 'Transient and body', 'Medio': 'Mid', 'Lados': 'Side', 'Transitorio': 'Transient', 'Cuerpo': 'Body',
  'Corte 1': 'Crossover 1', 'Corte 2': 'Crossover 2', 'Corte 3': 'Crossover 3', 'REPARTO': 'SPLIT', 'Sensibilidad': 'Sensitivity', 'Duración': 'Duration',
  'Cómo se reparte lo que entra entre las ramas': 'How the input is split across the branches',
  'Con este reparto, esta rama no recibe nada': 'With this split, this branch receives nothing',
  'Corte con la banda de arriba (Hz)': 'Crossover with the band above (Hz)',
  'Sensibilidad: cuánto cuenta como golpe (%)': 'Sensitivity: how much counts as a hit (%)',
  'Duración: lo que tarda el golpe en pasar al cuerpo (ms)': 'Duration: how long the hit takes to pass into the body (ms)',
  'Con M/S, el paneo no se usa': 'With M/S, pan is not used' }],
 [CATALA, { 'Reparto': 'Repartiment', 'En paralelo': 'En paral·lel', 'Por bandas': 'Per bandes', 'M/S': 'M/S',
  'Transitorio y cuerpo': 'Transitori i cos', 'Medio': 'Mig', 'Lados': 'Costats', 'Transitorio': 'Transitori', 'Cuerpo': 'Cos',
  'Corte 1': 'Tall 1', 'Corte 2': 'Tall 2', 'Corte 3': 'Tall 3', 'REPARTO': 'REPARTIMENT', 'Sensibilidad': 'Sensibilitat', 'Duración': 'Durada',
  'Cómo se reparte lo que entra entre las ramas': 'Com es reparteix el que entra entre les branques',
  'Con este reparto, esta rama no recibe nada': 'Amb aquest repartiment, aquesta branca no rep res',
  'Corte con la banda de arriba (Hz)': 'Tall amb la banda de dalt (Hz)',
  'Sensibilidad: cuánto cuenta como golpe (%)': 'Sensibilitat: quant compta com a cop (%)',
  'Duración: lo que tarda el golpe en pasar al cuerpo (ms)': 'Durada: el que triga el cop a passar al cos (ms)',
  'Con M/S, el paneo no se usa': 'Amb M/S, la panoràmica no es fa servir' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
/* PRESETS · EL SELECTOR DE LA CABECERA: sus textos. */
[[EN, { 'Preset': 'Preset', 'Sin preset': 'No preset', 'Preset anterior': 'Previous preset', 'Preset siguiente': 'Next preset', 'Elegir un preset': 'Choose a preset' }],
 [CATALA, { 'Preset': 'Preset', 'Sin preset': 'Sense preset', 'Preset anterior': 'Preset anterior', 'Preset siguiente': 'Preset següent', 'Elegir un preset': 'Triar un preset' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
/* Rótulos de ramas y macros de las Cadenas de instrumentos del 12-dic-2026 (sólo los que faltaban). */
Object.assign(EN, Object.fromEntries(Object.entries({"Coros": "Choir", "Ruedas": "Tonewheels", "Ondículas": "Wavelets", "Calíope": "Calliope", "Analógicas": "Analogue", "Bronce": "Bronze", "Balafón": "Balafon", "Lecho": "Bed", "Neblina": "Haze", "Altavoz": "Speaker", "Lados": "Sides", "Cuerpo": "Body", "Vocal": "Vowel", "Cabina": "Booth", "Colas": "Tails", "Eses": "Esses"}).filter(([k]) => !(k in EN))));
Object.assign(CATALA, Object.fromEntries(Object.entries({"Coros": "Cor", "Ruedas": "Rodes", "Ondículas": "Ondetes", "Calíope": "Cal·líope", "Analógicas": "Analògiques", "Bronce": "Bronze", "Balafón": "Balafó", "Chip": "Xip", "Soprano": "Soprano", "Lecho": "Llit", "Neblina": "Boirina", "Altavoz": "Altaveu", "Lados": "Costats", "Vocal": "Vocal", "Cabina": "Cabina", "Colas": "Cues", "Eses": "Esses", "8 bits": "8 bits"}).filter(([k]) => !(k in CATALA))));
/* Rótulos de las macros de las Cadenas con reparto (8-dic-2026). */
Object.assign(EN, { 'Movimiento': 'Movement', 'Púa': 'Pick' });
Object.assign(CATALA, { 'Movimiento': 'Moviment', 'Púa': 'Pua' });
/* PRESETS · COMPARAR A/B y MEZCLADOR · INSTANTÁNEAS DE MEZCLA: sus textos (el módulo va antes que los diccionarios). */
[[EN, { '{x}: comparar A/B': '{x}: compare A/B', '{x}: A guardada; lo que toques ahora es la B': '{x}: A stored; what you change now is B',
  '{x}: pasar a {y}': '{x}: switch to {y}', '{x}: copiar {y} en {z}': '{x}: copy {y} to {z}', '{x}: quedarse con {y}': '{x}: keep {y}',
  'Comparar A/B': 'Compare A/B', 'Pasar a {x}': 'Switch to {x}', 'Copiar {y} en {z}': 'Copy {y} to {z}', 'Quedarse con {x}': 'Keep {x}',
  'Suena la {x}. Clic: pasar a la {y}. Botón derecho: copiar una en la otra o quedarse con una': '{x} is playing. Click: switch to {y}. Right click: copy one to the other or keep one',
  'Comparar A/B: guarda estos ajustes como A y sigue en B, una copia': 'Compare A/B: stores these settings as A and carries on in B, a copy',
  'Instantáneas de mezcla': 'Mix snapshots', 'Mezcla {n}': 'Mix {n}', 'Nombre de la instantánea': 'Snapshot name',
  'Guardar la instantánea «{x}»': 'Save snapshot “{x}”', 'Instantánea «{x}» guardada': 'Snapshot “{x}” saved',
  'Poner al día «{x}»': 'Update “{x}”', 'Instantánea «{x}» puesta al día': 'Snapshot “{x}” updated',
  'Borrar la instantánea «{x}»': 'Delete snapshot “{x}”', 'Instantánea «{x}» borrada': 'Snapshot “{x}” deleted',
  'Recuperar la instantánea «{x}»': 'Recall snapshot “{x}”', 'Instantánea «{x}»': 'Snapshot “{x}”',
  'Instantánea «{x}», sólo faders y envíos': 'Snapshot “{x}”, faders and sends only',
  'Recupera o guarda dos instantáneas para alternar entre ellas': 'Recall or save two snapshots to toggle between them',
  'Guardar instantánea de la mezcla…': 'Save mix snapshot…', 'Alternar con la anterior': 'Toggle with the previous one',
  'Todavía no hay ninguna': 'None yet', 'Recuperar': 'Recall', 'Recuperar sólo los faders y los envíos': 'Recall faders and sends only',
  'Poner al día con la mezcla de ahora': 'Update with the current mix', 'Renombrar…': 'Rename…', 'Borrar': 'Delete' }],
 [CATALA, { '{x}: comparar A/B': '{x}: comparar A/B', '{x}: A guardada; lo que toques ahora es la B': '{x}: A desada; el que toquis ara és la B',
  '{x}: pasar a {y}': '{x}: passar a {y}', '{x}: copiar {y} en {z}': '{x}: copiar {y} a {z}', '{x}: quedarse con {y}': '{x}: quedar-se amb {y}',
  'Comparar A/B': 'Comparar A/B', 'Pasar a {x}': 'Passar a {x}', 'Copiar {y} en {z}': 'Copiar {y} a {z}', 'Quedarse con {x}': 'Quedar-se amb {x}',
  'Suena la {x}. Clic: pasar a la {y}. Botón derecho: copiar una en la otra o quedarse con una': 'Sona la {x}. Clic: passar a la {y}. Botó dret: copiar una a l\'altra o quedar-se amb una',
  'Comparar A/B: guarda estos ajustes como A y sigue en B, una copia': 'Comparar A/B: desa aquests ajustaments com a A i continua a B, una còpia',
  'Instantáneas de mezcla': 'Instantànies de mescla', 'Mezcla {n}': 'Mescla {n}', 'Nombre de la instantánea': 'Nom de la instantània',
  'Guardar la instantánea «{x}»': 'Desar la instantània «{x}»', 'Instantánea «{x}» guardada': 'Instantània «{x}» desada',
  'Poner al día «{x}»': 'Posar al dia «{x}»', 'Instantánea «{x}» puesta al día': 'Instantània «{x}» posada al dia',
  'Borrar la instantánea «{x}»': 'Esborrar la instantània «{x}»', 'Instantánea «{x}» borrada': 'Instantània «{x}» esborrada',
  'Recuperar la instantánea «{x}»': 'Recuperar la instantània «{x}»', 'Instantánea «{x}»': 'Instantània «{x}»',
  'Instantánea «{x}», sólo faders y envíos': 'Instantània «{x}», només faders i enviaments',
  'Recupera o guarda dos instantáneas para alternar entre ellas': 'Recupera o desa dues instantànies per alternar entre elles',
  'Guardar instantánea de la mezcla…': 'Desar instantània de la mescla…', 'Alternar con la anterior': 'Alternar amb l\'anterior',
  'Todavía no hay ninguna': 'Encara no n\'hi ha cap', 'Recuperar': 'Recuperar', 'Recuperar sólo los faders y los envíos': 'Recuperar només els faders i els enviaments',
  'Poner al día con la mezcla de ahora': 'Posar al dia amb la mescla d\'ara', 'Renombrar…': 'Canviar el nom…', 'Borrar': 'Esborrar' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
/* Automatización dentro de los clips: sus textos (el módulo va antes que los diccionarios). */
[[EN, {
  'Automatización del clip': 'Clip automation', 'Elegir parámetro…': 'Choose parameter…',
  'Borrar la automatización del clip': 'Clear the clip automation', 'Automatización del clip borrada': 'Clip automation cleared',
  'sin puntos: manda la pista · clic para añadir, Alt+clic para borrar, lápiz para dibujar': 'no points: the track rules · click to add, Alt+click to delete, pencil to draw',
  'Automatización del clip: qué parámetro se edita debajo de la onda': 'Clip automation: which parameter is edited below the waveform' }],
 [CATALA, {
  'Automatización del clip': 'Automatització del clip', 'Elegir parámetro…': 'Triar paràmetre…',
  'Borrar la automatización del clip': "Esborrar l'automatització del clip", 'Automatización del clip borrada': 'Automatització del clip esborrada',
  'sin puntos: manda la pista · clic para añadir, Alt+clic para borrar, lápiz para dibujar': 'sense punts: mana la pista · clic per afegir, Alt+clic per esborrar, llapis per dibuixar',
  'Automatización del clip: qué parámetro se edita debajo de la onda': "Automatització del clip: quin paràmetre s'edita sota l'ona" }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });

function renderVel(c) {
  const k = carrilPR();
  acCarrilPR();
  const lbl = $('#velLbl'); if (lbl) lbl.firstElementChild.textContent =
    acEsCarril(k) ? 'Auto' : k === 'vel' ? 'Vel' : k === 'pb' ? 'Bend' : PR_CARRIL_NOTA[k] ? T(PR_CARRIL_NOTA[k].rot) : MPE_CARRIL_ROT[k] ? T(MPE_CARRIL_ROT[k]) : 'CC ' + CC_DEF[k];
  prFormaBoton();
  if (PR_CARRIL_NOTA[k]) return renderNotaCarril(c, k);
  if (MPE_CARRIL[k]) return renderExpr(c, k);
  if (acEsCarril(carrilPR())) return acRenderCarril(c, carrilPR().slice(2));
  if (k !== 'vel') return renderCC(c, k);
  const box = $('#velIn'); box.innerHTML = '';
  prCajaCarril(box, Math.max(400, c.len * V.prPpb), true);
  /* Las barras de un acorde se dibujaban en el mismo píxel, unas encima de
     otras, y sólo la última recibía el puntero: no había forma de editar la
     velocidad de las voces internas. Se abren en abanico por instante. */
  const cuenta = new Map();
  prNotasEditor(c).slice().sort((a, b) => (prOx(a) + a.s) - (prOx(b) + b.s) || b.p - a.p).forEach(n => {
    const k = (prOx(n) + n.s).toFixed(4), i = cuenta.get(k) || 0; cuenta.set(k, i + 1);
    const d = el('div', 'vbar' + (NSEL.has(n) ? ' sel' : ''));
    d.title = (PR_PAD_NOM.get(n.p) ? PR_PAD_NOM.get(n.p) + ' · ' : '') + noteName(n.p) + ' · ' + n.v;
    d.style.left = ((prOx(n) + n.s) * V.prPpb + i * 5) + 'px'; d.style.width = Math.max(3, Math.min(10 - i * 2, n.l * V.prPpb)) + 'px';
    { const xc = prEntradaDe(n); if (xc && xc.c !== c) prColorNota(d, xc.t, xc.c); }   // cada barra, del color de su clip
    d.style.height = (n.v / 127 * 100) + '%';
    d.onpointerdown = e => {
      /* Con el lápiz, la barra no se queda con el gesto: deja que suba al
         carril, que es quien sabe pintar por encima de varias. */
      if (V.prTool === 'draw') return;
      e.preventDefault();
      // Con varias notas seleccionadas se editan todas a la vez, conservando sus
      // diferencias relativas. Antes sólo se podía cambiar una velocidad cada vez.
      const grupo = NSEL.has(n) && NSEL.size > 1 ? [...NSEL] : [n];
      const v0 = new Map(grupo.map(m => [m, m.v]));
      const y0 = e.clientY; let noted = false;
      arrastre(e, {
        umbral: 2,
        onMove: ev => {
          if (!noted) { noted = true; H.push(); }
          const dv = y0 - ev.clientY;
          grupo.forEach(m => m.v = Math.round(clamp(v0.get(m) + dv, 1, 127)));
          if (grupo.length === 1) d.style.height = (n.v / 127 * 100) + '%';
          else renderVel(c);
        },
        onEnd: () => renderPR()
      });
    };
    box.appendChild(d);
  });

  /* --- el LÁPIZ pinta la velocidad de todas las notas por las que pasa ---
     Arrastrar una barra con el puntero cambia UNA velocidad (o la selección
     entera, conservando sus diferencias), que es lo que sirve para afinar.
     Esto es lo otro: una rampa, un acento cada cuatro, un crescendo. Se
     aplica a las notas cuyo INICIO cae en el tramo recorrido desde la última
     posición, no sólo a la de debajo del puntero: con un trazo rápido el
     puntero salta decenas de píxeles y si no, se saltaría notas enteras. Y el
     valor se interpola a lo largo de ese tramo, así que una rampa rápida sale
     igual de recta que una lenta. */
  box.onpointerdown = e => {
    if (V.prTool !== 'draw') return;
    if (prFormaElegida() !== 'mano') return prFormaVel(e, c, box);
    e.preventDefault();
    const alto = box.clientHeight || 60;
    const xDe = ev => ev.clientX - box.getBoundingClientRect().left;
    const vDe = ev => clamp(Math.round((1 - (ev.clientY - box.getBoundingClientRect().top) / alto) * 127), 1, 127);
    let x0 = xDe(e), v0 = vDe(e), tocado = false;
    const media = Math.max(3, (prRejilla() > 0 ? prRejilla() : 0.25) * V.prPpb / 2);
    const aplicar = (x1, v1) => {
      const a = Math.min(x0, x1) - media, z = Math.max(x0, x1) + media;
      prNotasEditor(c).forEach(n => {
        const xn = (prOx(n) + n.s) * V.prPpb;
        if (xn < a || xn > z) return;
        const f = Math.abs(x1 - x0) < 1e-6 ? 1 : clamp((xn - x0) / (x1 - x0), 0, 1);
        const v = clamp(Math.round(v0 + (v1 - v0) * f), 1, 127);
        if (n.v !== v) { if (!tocado) { tocado = true; H.push(); } n.v = v; }
      });
      x0 = x1; v0 = v1;
    };
    aplicar(x0, v0);
    renderVel(c);
    arrastre(e, {
      onMove: ev => { aplicar(xDe(ev), vDe(ev)); renderVel(c); },
      onEnd: () => { renderVel(c); renderPR(); }
    });
  };
}
function previewNote(p, v) {
  const t = P.tracks[V.selTrack]; if (!t || t.type !== 'midi') return;
  monEntrada(t, [0x90, p, v || 100], 'tecla');
  setTimeout(() => monEntrada(t, [0x80, p, 0], 'tecla'), 250);
  const h = E.nodes.get(t.id); if (!h || !h.inst) return;
  const now = ctx.currentTime + 0.01;
  const k = h.inst.noteOn(now, p, v || 100);
  if (k != null) h.inst.noteOff(now + 0.25, k);
}

Object.entries({"Rango MPE": "MPE range", "Inflexión MPE": "MPE pitch bend", "Deslizamiento MPE": "MPE slide", "Presión MPE": "MPE pressure", "Destino inflexión": "Pitch bend destination", "Cantidad inflexión": "Pitch bend amount", "Destino deslizamiento": "Slide destination", "Cantidad deslizamiento": "Slide amount", "Destino presión": "Pressure destination", "Cantidad presión": "Pressure amount", "INFLEXIÓN": "PITCH BEND", "DESLIZAMIENTO": "SLIDE", "PRESIÓN": "PRESSURE", "Inflexión": "Pitch bend", "Deslizamiento": "Slide", "Presión": "Pressure", "Inflex.": "Bend", "Desliz.": "Slide", "Inflexión (MPE)": "Pitch bend (MPE)", "MPE · canales 2–16": "MPE · channels 2–16", "Desliz. → corte": "Slide → cutoff", "Desliz. → filtro": "Slide → filter", "Presión → volumen": "Pressure → volume", "Deslizamiento (MPE)": "Slide (MPE)", "Presión (MPE)": "Pressure (MPE)", "Elegir expresión…": "Pick an expression…", "La expresión de cada nota (MPE) como fuente, voz a voz.": "The expression of each note (MPE) as a source, voice by voice.", "sin curvas · arrastra sobre una nota para dibujar la suya, Alt+clic borra un punto, ⇧+Alt+clic la curva": "no curves · drag over a note to draw its own, Alt+click removes a point, ⇧+Alt+click the curve", "entrada MPE": "MPE input", "entrada sin MPE": "input without MPE", "se anuncia como MPE": "announces itself as MPE", "(pulsa una entrada para tratarla como MPE)": "(click an input to treat it as MPE)"}).forEach(([k, v]) => { if (!(k in EN)) EN[k] = v; });  // el inglés de la expresión por nota (MPE)

})(); // ── fin de los nombres propios
