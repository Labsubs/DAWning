/* ============================ LOUDIX ============================
   Tres secciones: las CIFRAS —momentánea, corto plazo e integrada en grande;
   LRA, pico real y tiempo debajo; el objetivo y RESET—, el MEDIDOR —las barras
   de M y S— y la HISTORIA de los últimos 30 s. Las barras y la historia se
   centran en el objetivo: de 18 LU por debajo a 9 por encima, que es la
   escala «+9» de la EBU corrida hacia abajo lo que hace falta para ver una
   mezcla que se queda corta. Pinta a unos 16 fotogramas por segundo: la
   medida llega a 10. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lufsPanel, oscDisparo, oscPeriodo, gonioPanel });
const lufsTx = l => isFinite(l) ? l.toFixed(1).replace('-', '−') : '−∞';
function lufsPanel(dev, apply) {
  const def = DEVICES.lufs.p[0];
  const wrap = el('div', 'osc lufs');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const cifra = (rot, cls) => {
    const c = el('div', 'lcifra' + (cls ? ' ' + cls : ''));
    const v = el('div', 'lv', '−∞');
    c.append(v, el('div', 'lr', rot));
    return { c, v };
  };

  const s1 = sect('SONORIDAD');
  const cM = cifra('MOMENTÁNEA'), cS = cifra('CORTO PLAZO'), cI = cifra('INTEGRADA', 'grande');
  const cR = cifra('RANGO LRA', 'peq'), cT = cifra('PICO REAL', 'peq'), cD = cifra('TIEMPO', 'peq');
  const f1 = el('div', 'lfila'); f1.append(cI.c, cS.c, cM.c);
  const f2 = el('div', 'lfila'); f2.append(cR.c, cT.c, cD.c);
  const sel = el('select', 'mdl');
  sel.title = T('Objetivo');
  def.sw.forEach((n, k) => { const o = el('option', '', T(n)); o.value = String(k); sel.appendChild(o); });
  const selUpd = () => { const v = String(Math.round(dev.params.obj) || 0); if (sel.value !== v) sel.value = v; };
  selUpd();
  sel.onchange = () => { H.push(); dev.params.obj = +sel.value; apply('obj', +sel.value); };
  const rs = el('button', 'sw', 'RESET');
  rs.title = T('Vuelve a empezar la integrada, el LRA y el pico real');
  rs.onclick = () => lufsMedidor(dev).reset();
  const f3 = el('div', 'lfila lctl'); f3.append(sel, rs);
  s1.append(f1, f2, f3);
  wrap.appendChild(s1);

  const s2 = sect('MEDIDOR');
  const pb = el('div', 'pantalla lbarras'); const cvB = el('canvas', 'scr'); pb.appendChild(cvB);
  s2.appendChild(pb); wrap.appendChild(s2);

  const s3 = sect('HISTORIA');
  const ph = el('div', 'pantalla'); const cvH = el('canvas', 'scr'); const lect = el('div', 'lect');
  ph.append(cvH, lect); s3.appendChild(ph); wrap.appendChild(s3);

  const lienzo = cv => {
    const w = cv.clientWidth || 80, h = cv.clientHeight || 152;
    if (cv.width !== Math.round(w * devicePixelRatio)) { cv.width = Math.round(w * devicePixelRatio); cv.height = Math.round(h * devicePixelRatio); }
    const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = `rgb(${TEMA.pantalla})`; g.fillRect(0, 0, w, h);
    return { g, w, h };
  };
  const pon = (nodo, tx) => { if (nodo.textContent !== tx) nodo.textContent = tx; };
  let tUlt = 0;
  function pinta() {
    const ahora = performance.now();
    if (ahora - tUlt < 60) return;
    tUlt = ahora;
    selUpd();
    const m = lufsMedidor(dev);
    const obj = LUFS_OBJ[clamp(Math.round(dev.params.obj) || 0, 0, LUFS_OBJ.length - 1)][1];
    const lo = obj - 18, hi = obj + 9;

    // ---- cifras ----
    pon(cM.v, lufsTx(m.m)); pon(cS.v, lufsTx(m.s)); pon(cI.v, lufsTx(m.i));
    cI.c.dataset.est = !isFinite(m.i) ? '' : m.i > obj + 1 ? 'alto' : m.i < obj - 1 ? 'bajo' : 'ok';
    pon(cR.v, m.lra == null ? '—' : m.lra.toFixed(1) + ' LU');
    const tp = m.tp > 0 ? 20 * Math.log10(m.tp) : -Infinity;
    pon(cT.v, isFinite(tp) ? lufsTx(tp) + ' dBTP' : '−∞');
    cT.c.dataset.est = tp > -1 ? 'alto' : '';
    const sg = Math.floor(m.segundos);
    pon(cD.v, Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0'));

    const kc = pantFam(dev.type), tk = tinteFam(dev.type);
    // ---- barras ----
    {
      const { g, w, h } = lienzo(cvB);
      // abajo quedan 14 px para los rótulos M y S, fuera de las barras
      const Y = l => 6 + (h - 20) * (1 - (clamp(l, lo, hi) - lo) / (hi - lo));
      g.font = '600 7.5px ' + TEMA.mono; g.textBaseline = 'middle'; g.textAlign = 'right';
      for (let l = hi; l >= lo; l -= 3) {
        const y = Math.round(Y(l)) + .5;
        g.strokeStyle = tk; g.beginPath(); g.moveTo(26, y); g.lineTo(w - 4, y); g.stroke();
        if ((l - obj) % 6 === 0) { g.fillStyle = kc; g.globalAlpha = 0.75; g.fillText(String(l).replace('-', '−'), 23, y); g.globalAlpha = 1; }
      }
      /* La raya del objetivo va DETRÁS de las barras, del color de la familia
         sobre la pantalla: se lee a los lados, y la barra que la pasa se
         pinta en rojo de ahí para arriba. Sin transparencias: en Amiga una
         barra a media luz sería un color que no está en los cuatro pens. */
      const yt = Math.round(Y(obj)) + .5;
      g.strokeStyle = kc; g.lineWidth = 1;
      g.beginPath(); g.moveTo(27, yt); g.lineTo(w - 2, yt); g.stroke();
      const barra = (x, l) => {
        if (!isFinite(l) || l <= lo) return;
        const y = Y(l), yb = Y(lo);
        g.fillStyle = kc; g.fillRect(x, Math.max(y, yt), 16, yb - Math.max(y, yt));
        if (y < yt) { g.fillStyle = TEMA.red; g.fillRect(x, y, 16, yt - y); }
      };
      barra(30, m.m); barra(52, m.s);
      g.fillStyle = kc; g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.fillText('M', 38, h - 1); g.fillText('S', 60, h - 1);
    }
    // ---- historia: los últimos 30 s ----
    {
      const { g, w, h } = lienzo(cvH);
      const Y = l => 6 + (h - 12) * (1 - (clamp(l, lo, hi) - lo) / (hi - lo));
      g.font = '600 7.5px ' + TEMA.mono; g.textBaseline = 'middle'; g.textAlign = 'left';
      for (let l = hi; l >= lo; l -= 3) {
        const y = Math.round(Y(l)) + .5;
        g.strokeStyle = tk; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        if ((l - obj) % 6 === 0) { g.fillStyle = kc; g.globalAlpha = 0.75; g.fillText(String(l).replace('-', '−'), w - 22, y - 5); g.globalAlpha = 1; }
      }
      const yt = Math.round(Y(obj)) + .5;
      g.strokeStyle = kc; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(0, yt); g.lineTo(w, yt); g.stroke(); g.setLineDash([]);
      const N = 300, n = Math.min(m.hN, N), dx = w / (N - 1);
      const traza = (col, ancho, alfa) => {
        g.strokeStyle = kc; g.lineWidth = ancho; g.globalAlpha = alfa;
        g.beginPath(); let dentro = false;
        for (let k = 0; k < n; k++) {
          const idx = ((m.hPos - n + k + LUFS_HIST) % LUFS_HIST) * 2 + col;
          const v = m.hist[idx], x = w - (n - 1 - k) * dx;
          if (!isFinite(v) || v < lo - 30) { dentro = false; continue; }
          const y = Y(v);
          if (dentro) g.lineTo(x, y); else { g.moveTo(x, y); dentro = true; }
        }
        g.stroke(); g.globalAlpha = 1; g.lineWidth = 1;
      };
      traza(0, 1, 0.45); traza(1, 1.8, 1);
      pon(lect, T('M fina · S gruesa · últimos 30 s'));
    }
  }
  PANEL_DRAW.push(pinta);
  return wrap;
}

/* ============================ OSCOPE ============================ */
/* Busca el punto de disparo hacia atrás desde el centro del búfer, para que la
   onda quede estable en pantalla en lugar de deslizarse. */
function oscDisparo(buf, modo, nivel, desde) {
  if (!modo) return desde;
  for (let i = desde; i > 1; i--) {
    const a = buf[i - 1], b = buf[i];
    if (modo === 1 ? (a < nivel && b >= nivel) : (a > nivel && b <= nivel)) return i;
  }
  return desde;
}
/* Periodo medio entre disparos, para estimar la frecuencia */
function oscPeriodo(buf, n0, n1, nivel) {
  let ult = -1, suma = 0, cuenta = 0;
  for (let i = n0 + 1; i < n1; i++) {
    if (buf[i - 1] < nivel && buf[i] >= nivel) {
      if (ult >= 0) { suma += i - ult; cuenta++; }
      ult = i;
    }
  }
  return cuenta ? suma / cuenta : 0;
}

/* Panel del VScope: la pantalla, el correlómetro y cuatro mandos. */
function gonioPanel(dev, apply) {
  const defs = DEVICES.gonio.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'osc');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const row = (...e) => { const r = el('div', 'row'); e.forEach(x => r.appendChild(x)); return r; };
  const K = k => c1Knob(byKey[k], dev, apply);
  /* La CUARTA copia de este botón vivía aquí, calcada en OSCope, RTA y el
     goniómetro, y escribía su texto sin pasar por `T()`: de ahí salían SUBIDA,
     EN VIVO, LIBRE, PLANA y PUNTOS en castellano con la interfaz en inglés. */
  const btn = k => swBoton(byKey[k], dev, apply, { cls: 'sw' });

  const s1 = sect('VECTORSCOPIO');
  const pant = el('div', 'pantalla');
  const cv = el('canvas', 'scr');
  const lect = el('div', 'lect');
  pant.append(cv, lect);
  s1.appendChild(pant);
  wrap.appendChild(s1);

  const s2 = sect('PANTALLA');
  s2.appendChild(row(K('gain'), K('persist')));
  s2.appendChild(row(K('puntos')));
  s2.appendChild(btn('estilo'));
  s2.appendChild(btn('freeze'));
  wrap.appendChild(s2);

  let congelado = null, tUlt = 0, lectUlt = '', plano = 0;
  function pinta() {
    /* Mismo freno que el osciloscopio: mientras no entra señal baja a ~8 fps
       en vez de trazar miles de puntos sobre una pantalla vacía sesenta veces
       por segundo. */
    const ahora = performance.now();
    if (plano > 3 && ahora - tUlt < 120) return;
    tUlt = ahora;
    const b = asaVista(dev);        // también dentro de una Cadena
    const w = cv.clientWidth || 340, h = cv.clientHeight || 152;
    if (cv.width !== w * devicePixelRatio) { cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio; }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const p = dev.params;

    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(${TEMA.pantalla},${1 - clamp(p.persist, 0, 0.95)})`;
    g.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
    // ejes: la vertical es MONO y la horizontal, oposición de fase
    g.strokeStyle = tinteFam(dev.type); g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx + .5, cy - R); g.lineTo(cx + .5, cy + R);
    g.moveTo(cx - R, cy + .5); g.lineTo(cx + R, cy + .5);
    g.stroke();
    // las diagonales son los ejes L y R puros
    g.beginPath();
    const d2 = R * 0.71;
    g.moveTo(cx - d2, cy - d2); g.lineTo(cx + d2, cy + d2);
    g.moveTo(cx + d2, cy - d2); g.lineTo(cx - d2, cy + d2);
    g.stroke();
    g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.stroke();
    g.fillStyle = TEMA.inkFaint; g.font = '600 7.5px ' + TEMA.mono;
    g.textAlign = 'center';
    g.fillText('M', cx, cy - R - 2 + 9);
    g.textAlign = 'left'; g.fillText('L', cx - R + 3, cy - 4);
    g.textAlign = 'right'; g.fillText('R', cx + R - 3, cy - 4);
    g.textAlign = 'left';

    let L, Rr;
    if (Math.round(p.freeze) > 0.5 && congelado) { L = congelado[0]; Rr = congelado[1]; }
    else if (b && b.anL) {
      b.anL.getFloatTimeDomainData(b.bufL); b.anR.getFloatTimeDomainData(b.bufR);
      L = b.bufL; Rr = b.bufR;
      congelado = [L.slice(), Rr.slice()];
    }
    if (!L) { plano++; return; }

    const n = Math.min(L.length, Math.max(64, Math.round(p.puntos)));
    const desde = L.length - n;
    let pico = 0, sLR = 0, sLL = 0, sRR = 0;
    for (let i = desde; i < L.length; i++) {
      const a = L[i], c = Rr[i];
      const m = Math.max(Math.abs(a), Math.abs(c)); if (m > pico) pico = m;
      sLR += a * c; sLL += a * a; sRR += c * c;
    }
    plano = pico < 1e-4 ? plano + 1 : 0;
    if (plano > 3) { lect.textContent = T('sin señal'); return; }

    /* Giro de 45°: x = (R − L)/√2, y = −(L + R)/√2. Con eso, una señal mono
       —L = R— cae en la vertical y una en oposición, en la horizontal, que es
       la convención de todos los goniómetros. */
    const k = R * clamp(p.gain, 0.1, 16) / Math.SQRT2;
    const linea = Math.round(p.estilo) > 0.5;
    /* La nube va del color del dispositivo, como la traza del osciloscopio.
       Con los ejes teñidos y la nube en ácido el panel quedaba a medias, que
       es peor que cualquiera de las dos cosas enteras. */
    g.strokeStyle = pantFam(dev.type); g.fillStyle = pantFam(dev.type);
    g.globalAlpha = linea ? 0.8 : 0.55;
    if (linea) { g.lineWidth = 1; g.beginPath(); }
    for (let i = desde; i < L.length; i++) {
      const a = L[i], c = Rr[i];
      const x = cx + (c - a) * k, y = cy - (a + c) * k;
      if (linea) { i === desde ? g.moveTo(x, y) : g.lineTo(x, y); }
      else g.fillRect(x, y, 1.2, 1.2);
    }
    if (linea) g.stroke();
    g.globalAlpha = 1;

    // correlómetro: +1 mono, 0 sin relación, −1 en oposición
    const cor = (sLL > 1e-12 && sRR > 1e-12) ? sLR / Math.sqrt(sLL * sRR) : 0;
    const bw = w - 16, bx = 8, by = h - 9;
    g.strokeStyle = TEMA.n5; g.beginPath();
    g.moveTo(bx, by + .5); g.lineTo(bx + bw, by + .5); g.stroke();
    g.fillStyle = cor < 0 ? TEMA.red : TEMA.acid;
    const mid = bx + bw / 2;
    g.fillRect(Math.min(mid, mid + cor * bw / 2), by - 3, Math.abs(cor) * bw / 2, 6);
    g.strokeStyle = TEMA.n7; g.beginPath();
    g.moveTo(mid + .5, by - 5); g.lineTo(mid + .5, by + 4); g.stroke();

    /* Por piezas y por `T()`: «pico» salía en castellano con la interfaz en
       inglés. Al cambiar de idioma la cadena cambia y `lectUlt` la repinta. */
    const tx = T('corr') + ' ' + (cor >= 0 ? '+' : '') + cor.toFixed(2)
      + ' · ' + T('pico') + ' ' + (pico > 0 ? (20 * Math.log10(pico)).toFixed(1) : '-∞') + ' dB';
    if (tx !== lectUlt) { lect.textContent = tx; lectUlt = tx; }
  }
  PANEL_DRAW.push(pinta);
  return wrap;
}

})(); // ── fin de los nombres propios
