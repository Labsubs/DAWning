/* ============================ LOUDIX ============================
   Tres secciones: las CIFRAS en una columna estrecha —la integrada en grande;
   debajo, una por renglón, corto plazo, momentánea, LRA, pico real y tiempo; y
   al pie el objetivo y RESET—, el MEDIDOR —las barras de M y S— y la HISTORIA
   de los últimos 30 s, las dos con la pantalla del tamaño de la de VScope
   (Labsubs, 25-dic-2026: el ancho de `.osc .pantalla` es uno). Las barras y la historia se
   centran en el objetivo: de 18 LU por debajo a 9 por encima, que es la
   escala «+9» de la EBU corrida hacia abajo lo que hace falta para ver una
   mezcla que se queda corta. Pinta a unos 16 fotogramas por segundo: la
   medida llega a 10. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lufsPanel, oscDisparo, oscPeriodo });
const lufsTx = l => isFinite(l) ? l.toFixed(1).replace('-', '−') : '−∞';
function lufsPanel(dev, apply) {
  const def = DEVICES.lufs.p[0];
  const wrap = el('div', 'osc lufs');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const cifra = (rot, cls) => {
    const c = el('div', 'lcifra' + (cls ? ' ' + cls : ''));
    const v = el('div', 'lv', '−∞');
    c.append(el('div', 'lr', rot), v);
    return { c, v };
  };

  const s1 = sect('SONORIDAD');
  const cM = cifra('MOMENTÁNEA'), cS = cifra('CORTO PLAZO'), cI = cifra('INTEGRADA', 'grande');
  const cR = cifra('RANGO LRA', 'peq'), cT = cifra('PICO REAL', 'peq'), cD = cifra('TIEMPO', 'peq');
  const sel = el('select', 'mdl');
  sel.title = T('Objetivo');
  def.sw.forEach((n, k) => { const o = el('option', '', T(n)); o.value = String(k); sel.appendChild(o); });
  const selUpd = () => { const v = String(Math.round(dev.params.obj) || 0); if (sel.value !== v) sel.value = v; };
  selUpd();
  sel.onchange = () => { H.push(); dev.params.obj = +sel.value; apply('obj', +sel.value); };
  const rs = el('button', 'sw peq', 'RESET');
  rs.title = T('Vuelve a empezar la integrada, el LRA y el pico real');
  rs.onclick = () => lufsMedidor(dev).reset();
  s1.append(cI.c, cS.c, cM.c, cR.c, cT.c, cD.c, sel, rs);
  wrap.appendChild(s1);

  const s2 = sect('MEDIDOR');
  const pb = el('div', 'pantalla'); const cvB = el('canvas', 'scr'); pb.appendChild(cvB);
  s2.appendChild(pb); wrap.appendChild(s2);

  const s3 = sect('HISTORIA');
  const ph = el('div', 'pantalla'); const cvH = el('canvas', 'scr'); const lect = el('div', 'lect');
  ph.append(cvH, lect); s3.appendChild(ph); wrap.appendChild(s3);

  const lienzo = cv => {
    const w = cv.clientWidth || 268, h = cv.clientHeight || 198;
    const W = Math.round(w * devicePixelRatio), A = Math.round(h * devicePixelRatio);
    if (cv.width !== W || cv.height !== A) { cv.width = W; cv.height = A; }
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
    /* Las dos pantallas miden lo mismo y van juntas: la misma escala, para que
       sus rayas y la del objetivo caigan a la misma altura. Abajo quedan 14 px
       para los rótulos, M y S en una y los segundos en la otra. */
    const yDe = h => l => 6 + (h - 20) * (1 - (clamp(l, lo, hi) - lo) / (hi - lo));
    // ---- barras ----
    {
      const { g, w, h } = lienzo(cvB);
      const Y = yDe(h);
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
      // las dos barras se reparten el ancho, con el mismo aire a los lados y en medio
      const aire = Math.round((w - 30) * 0.12), an = Math.round((w - 30 - 3 * aire) / 2);
      const barra = (n, rot, l) => {
        const x = 28 + aire + n * (an + aire);
        g.fillStyle = kc; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.fillText(rot, x + an / 2, h - 1);
        if (!isFinite(l) || l <= lo) return;
        const y = Y(l), yb = Y(lo);
        g.fillRect(x, Math.max(y, yt), an, yb - Math.max(y, yt));
        if (y < yt) { g.fillStyle = TEMA.red; g.fillRect(x, y, an, yt - y); }
      };
      barra(0, 'M', m.m); barra(1, 'S', m.s);
    }
    // ---- historia: los últimos 30 s ----
    {
      const { g, w, h } = lienzo(cvH);
      const Y = yDe(h);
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
      g.fillStyle = kc; g.textBaseline = 'bottom';
      for (const sg of [30, 20, 10, 0]) {
        g.textAlign = sg === 30 ? 'left' : sg ? 'center' : 'right';
        g.fillText(sg ? '−' + sg + ' s' : '0', sg === 30 ? 3 : sg ? w * (1 - sg / 30) : w - 4, h - 1);
      }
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

})(); // ── fin de los nombres propios
