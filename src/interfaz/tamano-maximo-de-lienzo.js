/* ============================================================================
   Tamaño máximo de lienzo
   Un canvas tiene un tope de lado y otro de ÁREA, y pasarse no da error: el
   navegador deja el lienzo en blanco y no se dibuja nada. Con el zoom al
   máximo, un clip de 64 pulsos pedía 25 600 px de ancho y el piano roll
   102 400: por encima del límite de Chrome (32 767) y muy por encima del de
   área de Safari, que ya se rebasa con el zoom por defecto.
   `ajustarCanvas` deja el lienzo dentro de los topes y devuelve la escala que
   hay que usar al dibujar; el resultado se ve algo menos fino en los casos
   extremos, que es infinitamente mejor que no verse.
   Los clips del arreglo no llegan a él desde el 14-oct-2026: uno que no cabe
   pinta sólo lo que se ve (`clipVentana`, aquí debajo). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ajustarCanvas, clipVentana, clipVentanaCorta, clipTiradores });
CRUCES.cuna = curvaCuna; CRUCES.icono = curvaIcono;      // los pide también el editor de audio
Object.defineProperties(globalThis, { CV_LADO: { get: () => CV_LADO, enumerable: true, configurable: true }, drawClipWave: { get: () => drawClipWave, set: v => { drawClipWave = v; }, enumerable: true, configurable: true }, drawMidiClip: { get: () => drawMidiClip, set: v => { drawMidiClip = v; }, enumerable: true, configurable: true } });
const CV_LADO = 16384;                 // lado máximo, con margen sobre Chrome
const CV_AREA = 16 * 1024 * 1024;      // ~16,7 Mpx: el tope de área más bajo que se ve por ahí
function ajustarCanvas(cv, wCss, hCss) {
  const dpr = devicePixelRatio || 1;
  let k = dpr;
  if (wCss * k > CV_LADO) k = CV_LADO / wCss;
  if (hCss * k > CV_LADO) k = Math.min(k, CV_LADO / hCss);
  if (wCss * hCss * k * k > CV_AREA) k = Math.min(k, Math.sqrt(CV_AREA / (wCss * hCss)));
  const W = Math.max(1, Math.floor(wCss * k)), H = Math.max(1, Math.floor(hCss * k));
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const g = cv.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  return { g, k, recortado: k < dpr - 1e-6 };
}

/* LA PARTE DE UN CLIP QUE SE PINTA (14-oct-2026). Lord Labsubs, con un audio
   de 40 minutos en el arreglo: «si voy haciendo zoom in, llega un momento en
   el que la forma de onda se ve borrosa, difuminada». Cada clip se pintaba en
   UN lienzo de su ancho entero y, pasado el tope de arriba, `ajustarCanvas`
   bajaba la resolución y el navegador estiraba lo pintado: con el zoom de
   fábrica, un clip de 40 minutos a 120 BPM mide 125 000 px, y cada píxel
   pintado se estiraba sobre unos quince de una pantalla Retina.
   Un clip que CABE en el tope se sigue pintando entero, como siempre, y
   desplazarse no lo repinta: devuelve null. Uno que no cabe se pinta en una
   ventana de lo que se ve y hasta dos anchos de pantalla a cada lado, a la
   resolución de la pantalla —con uno solo, la ventana se rehacía casi cada
   medio ancho de scroll, que es cada cuánto vuelve a correr `renderLanes`—:
   devuelve `{x0, ww, cw, tope}` en píxeles del clip, y el lienzo se coloca en
   `x0` con `ww` de ancho (como la rejilla del piano roll y la toma en curso).
   La ventana se conserva mientras cubra lo que se ve y medio ancho de pantalla
   más a cada lado (`sobra`), para no repintar con cada pasito de scroll; si un
   desplazamiento la deja corta antes de que `renderLanes` vuelva a correr, lo
   ve `clipVentanaCorta` desde `wrap.onscroll`. */
function clipVentana(prev, izq, cw, chh) {
  const dpr = devicePixelRatio || 1;
  const tope = Math.floor(Math.min(CV_LADO / dpr, CV_AREA / (dpr * dpr * Math.max(2, chh))));
  if (cw <= tope) return null;
  const wrap = document.getElementById('lanesWrap');
  const vw = Math.max(1, (wrap && wrap.clientWidth) || 800);
  const a = (wrap ? wrap.scrollLeft : 0) - izq, b = a + vw;      // lo que se ve, en píxeles del clip
  const m = Math.max(0, Math.min(2 * vw, (tope - vw) / 2)), sobra = Math.min(m, vw / 2);
  const na = Math.max(0, a - sobra), nb = Math.min(cw, b + sobra);
  if (prev && prev.cw === cw && prev.tope === tope
      && (nb <= na || (prev.x0 <= na && prev.x0 + prev.ww >= nb))) return prev;
  const W = Math.min(tope, Math.ceil(vw + 2 * m) + 2);
  const x0 = Math.max(0, Math.min(Math.ceil(cw) - W, Math.floor(a - m)));
  return { x0, ww: W, cw, tope };
}
/* ¿Algún clip pintado por ventanas deja ver algo sin pintar? Lo pregunta
   `wrap.onscroll` en cada evento: son unos pocos clips y una resta cada uno. */
function clipVentanaCorta() {
  const lanes = document.getElementById('lanes'), wrap = document.getElementById('lanesWrap');
  if (!lanes || !lanes._cache || !wrap) return false;
  for (const d of lanes._cache.values()) {
    const v = d._vent;
    if (!v || !d.isConnected) continue;
    const izq = parseFloat(d.style.left) || 0;
    const a = Math.max(0, wrap.scrollLeft - izq), b = Math.min(v.cw, wrap.scrollLeft + wrap.clientWidth - izq);
    if (b > a && (v.x0 > a || v.x0 + v.ww < b)) return true;
  }
  return false;
}

/* Las columnas de la onda de un clip, entre los píxeles `xI` y `xI + n·step` de
   los suyos (`w`, su ancho entero), con su ganancia y sus fundidos: lo que
   suena. La piden el dibujo del clip y el de un cruce, que lleva dos. */
function columnasDe(c, t, w, xI, n, step, P2, conEx) {
  /* Nivel de detalle según cuántas muestras de la fuente caben en una columna.
     Alejado, una columna puede abarcar segundos: recorrerlos en el nivel más
     fino era leer decenas de miles de picos por columna. */
  const porColumna = Math.max(1, segFuente(c, 0, c.len / Math.max(1, w) * step) * P2.sr);
  const N = P2.nivel ? P2.nivel(porColumna) : P2, nc = N.ch || 1;
  if (conEx && !N.ex) conEx = false;
  /* LA GANANCIA DEL CLIP, en el dibujo: la onda es la que suena, no la del
     archivo. Subir el Gain o Normalizar la agranda, y lo que pasa de fondo de
     escala se queda en el borde de su carril. La firma de `renderLanes` ya
     lleva `c.gain`, así que el clip se repinta al cambiarla. */
  const gk0 = dbToGain(c.gain || 0);
  const C = ondaColumnas(n, nc, conEx); C.nc = nc;
  const fm = clipFuenteMarcas(c);          // con marcadores, la fuente que suena
  for (let j = 0, x = xI; j < n; j++, x += step) {
    // posición dentro de la repetición actual → segundos de la fuente
    const bA = (x / w) * c.len, bB = ((x + step) / w) * c.len;
    const mA = bucMap(c, bA), gk = gk0 * fundidoEn(c, (bA + bB) / 2);
    const s0 = fm ? fm(mA) : (c.offset || 0) + segFuente(c, 0, mA);
    if (P2.parcial && s0 * P2.sr >= P2.hasta) continue;      // aún no se ha leído (CLIPS DEL DISCO · la onda)
    C.ok[j] = 1;
    const s1 = fm ? Math.max(s0, fm(mA + Math.max(1e-5, bB - bA))) : s0 + segFuente(c, mA, mA + Math.max(1e-5, bB - bA));
    let i0 = Math.floor(s0 * P2.sr / N.step), i1 = Math.max(i0 + 1, Math.floor(s1 * P2.sr / N.step));
    for (let ch = 0; ch < nc; ch++) {
      let mn = 0, mx = 0, se = 0, sd = 0, cn = 0;
      for (let i = i0; i < i1; i++) {
        const q = (i * nc + ch) * 2;
        if (i < 0 || q + 1 >= N.pk.length) continue;
        if (N.pk[q] < mn) mn = N.pk[q];
        if (N.pk[q + 1] > mx) mx = N.pk[q + 1];
        if (conEx) { se += N.ex[q]; sd += N.ex[q + 1]; cn++; }
      }
      C.mx[ch][j] = Math.min(1, mx * gk); C.mn[ch][j] = Math.max(-1, mn * gk);
      if (conEx) { C.rm[ch][j] = Math.min(1, Math.sqrt(cn ? se / cn : 0) * gk); C.br[ch][j] = ondaBrillo(se, sd, P2.sr); }
    }
  }
  return C;
}
/* Lo que multiplican los fundidos de un clip en su pulso `b`: la cuenta del
   worklet. */
function fundidoEn(c, b) {
  let k = 1;
  if (c.fin > 0.001 && b < c.fin) k *= curvaFundido(c.curvaE | 0, clamp(b / c.fin, 0, 1));
  if (c.fout > 0.001 && b > c.len - c.fout) k *= curvaFundido(c.curvaS | 0, clamp((c.len - b) / c.fout, 0, 1));
  return k;
}
function drawClipWave(cv, c, w, h, t, vent, cruces) {
  const P2 = PEAKS.get(c.bufId); if (!P2 || w < 2) return;
  /* `vent`: la parte del clip que se pinta (`clipVentana`), en píxeles del
     clip; sin ella, el clip entero. Se sigue dibujando en coordenadas del
     clip: el lienzo empieza en `x0` y el `translate` lo pone en su sitio, así
     que cada columna sale igual que pintando el clip entero. */
  const x0 = vent ? vent.x0 : 0, xFin = vent ? Math.min(w, vent.x0 + vent.ww) : w;
  const { g } = ajustarCanvas(cv, Math.max(2, xFin - x0), Math.max(2, h));
  if (x0) g.translate(-x0, 0);
  g.clearRect(x0, 0, xFin - x0, h);
  const rep = repLen(c, t);
  /* La onda es la misma con cualquier motor de Flux: el motor cambia cómo
     suena, no lo que hay en el archivo. Hasta el 18-nov-2026 cada motor
     pintaba su textura encima —rayas de grano, rayas horizontales, el
     escalón del S950— y se leía como si el audio fuera otro. */
  const step = 1;
  /* Un carril por canal: el estéreo enseña IZQUIERDA arriba y DERECHA abajo,
     cada una con su propia línea de cero; el mono sigue con uno a toda altura.
     `hC` es el alto de cada carril y `medio` su centro, y con eso el resto del
     bucle es el mismo de siempre — la escala de amplitud sale del carril, no
     del clip, así que una onda a fondo llega al borde de SU mitad. */
  /* Las columnas y, después, el pintor del ESTILO DE ONDAS: con LLENA, los
     mismos rectángulos que siempre. */
  const xI = x0 - x0 % step, nCol = Math.max(0, Math.ceil((xFin - xI) / step));
  const C = columnasDe(c, t, w, xI, nCol, step, P2, ondaConEnergia()), nc = C.nc, hC = h / nc;
  ondaPintar(g, C, {
    n: nCol, x: j => xI + j * step, w: step, nc, q: 0,
    carril: ch => [hC * ch + hC / 2, (hC / 2) * .92],
    // la rectificada: en mono de abajo arriba; en estéreo, la izquierda sube y la derecha baja del centro
    rect: ch => nc > 1 ? [h / 2, (h / 2) * .92, ch ? -1 : 1] : [h - 1, (h - 2) * .94, 1],
    col: TEMA.sombra1, rmsCol: TEMA.sobreClip, rmsA: .45, lin: TEMA.sobreClip, linA: .55, esp: [TEMA.sobreClip, .6, .14]
  });
  g.fillStyle = TEMA.sombra1;
  /* El filete que separa los dos canales. Sin él, la mitad de abajo de la
     izquierda y la de arriba de la derecha se tocan y se leen como UNA onda
     grande, que es justo lo contrario de lo que se quiere enseñar. */
  if (nc > 1) g.fillRect(x0, Math.round(hC) - .5, xFin - x0, 1);
  drawFades(g, c, w, h);
  if (cruces) cruces.forEach(q => pintaCruce(g, c, w, h, t, q, x0, xFin));
}

/* Los tiradores de fundido de un clip de audio en el arreglo: cada uno, centrado
   donde acaba su cuña —el de entrada en el final del fundido de entrada, el de
   salida en el principio del de salida—, y sin salirse del clip. Se colocan en
   cada repintado, no sólo cuando cambia el dibujo, porque el zoom los mueve. */
function clipTiradores(d, c, cw) {
  const fi = d.querySelector('.fd.fi'), fo = d.querySelector('.fd.fo');
  if (!fi || !fo) return;
  const lado = x => clamp(x - 4, 0, Math.max(0, cw - 8));
  fi.style.left = lado((c.fin || 0) * V.ppb) + 'px';
  fo.style.left = lado(cw - (c.fout || 0) * V.ppb) + 'px';
  // la ayuda, aquí y no al crear el clip: el elemento se reaprovecha y el idioma puede cambiar
  fi.title = T('Fundido de entrada: arrastra para alargarlo; doble clic lo quita; botón derecho, su curva');
  fo.title = T('Fundido de salida: arrastra para alargarlo; doble clic lo quita; botón derecho, su curva');
}

/* Los fundidos: la curva que suena, y en sombra lo que quita. La cuña va de
   `xa`, donde calla, a `xb`, donde llega a su nivel. */
function curvaTrazo(g, xa, xb, h, k) {
  const n = k === 1 ? 1 : clamp(Math.ceil(Math.abs(xb - xa) / 3), 8, 48);
  for (let i = 0; i <= n; i++) g.lineTo(xa + (xb - xa) * i / n, h * (1 - curvaFundido(k, i / n)));
}
function curvaCuna(g, xa, xb, h, k) {
  g.fillStyle = TEMA.sombra2; g.beginPath(); g.moveTo(xa, 0); curvaTrazo(g, xa, xb, h, k); g.closePath(); g.fill();
  g.strokeStyle = TEMA.glowMaxc; g.beginPath(); curvaTrazo(g, xa, xb, h, k); g.stroke();
}
function drawFades(g, c, w, h) {
  const px = b => b / c.len * w;
  if (c.fin > 0.001) curvaCuna(g, 0, Math.min(w, px(c.fin)), h, c.curvaE | 0);
  if (c.fout > 0.001) curvaCuna(g, w, Math.max(0, w - px(c.fout)), h, c.curvaS | 0);
}
/* La curva `k` en un botón; la de salida, al revés. */
function curvaIcono(k, sale) {
  let d = '';
  for (let i = 0; i <= 12; i++) d += (i ? 'L' : 'M') + (sale ? 13 - i : 1 + i) + ' ' + (9 - 8 * curvaFundido(k, i / 12)).toFixed(2);
  return `<svg viewBox="0 0 14 10" width="14" height="10" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* LA ZONA DE UN CRUCE (FUNDIDOS CRUZADOS). El clip de encima tapaba al de
   debajo, y de un cruce sólo se veía la mitad. La pintan los DOS clips, cada
   uno en su lienzo y los dos igual, así que da lo mismo cuál quede encima —el
   elegido sube—: fondo oscuro, la onda de cada uno con su color y su fundido,
   las dos curvas y lo que dura, si cabe. */
function pintaCruce(g, c, w, h, t, q, x0, xFin) {
  const ppb = w / c.len, za = (q.ini - c.start) * ppb, zb = (q.fin - c.start) * ppb;
  const a = Math.max(x0, Math.floor(za)), b = Math.min(xFin, Math.ceil(zb)), n = b - a;
  if (n < 1) return;
  g.save(); g.beginPath(); g.rect(za, 0, zb - za, h); g.clip();
  g.fillStyle = `rgb(${TEMA.pantalla})`; g.fillRect(za, 0, zb - za, h);
  /* La pantalla es oscura en todos los temas menos en uno, y `maxc` no va con
     ella: en Crema es negro. El trazo se elige contra el fondo. */
  const trazo = TEMA.pantalla.split(',').reduce((s, v) => s + +v, 0) > 420 ? '#000' : '#fff';
  const cA = colClip(t, q.a), cB = colClip(t, q.b);
  [q.a, q.b].forEach(o => {
    const P2 = PEAKS.get(o.bufId); if (!P2) return;
    const C = columnasDe(o, t, o.len * ppb, a - (o.start - c.start) * ppb, n, 1, P2, ondaConEnergia()), nc = C.nc, hC = h / nc;
    /* Del mismo color, que es lo corriente en una pista, el que entra va más
       claro: si no, las dos ondas se leen como una. */
    const col = o === q.b && cA === cB ? `color-mix(in srgb, ${cB} 45%, ${trazo})` : colClip(t, o);
    g.globalAlpha = 0.62;
    ondaPintar(g, C, { n, x: j => a + j, w: 1, nc, q: 0, carril: ch => [hC * ch + hC / 2, (hC / 2) * .92],
      rect: ch => nc > 1 ? [h / 2, (h / 2) * .92, ch ? -1 : 1] : [h - 1, (h - 2) * .94, 1],
      col, rmsCol: TEMA.sobreClip, rmsA: .45, lin: col, linA: .9, esp: [col, .4, 1] });
    g.globalAlpha = 1;
  });
  g.strokeStyle = trazo; g.lineWidth = 1.25;
  [[q.a, 'fout'], [q.b, 'fin']].forEach(([o, cual]) => {
    if (!(o[cual] > 0.001)) return;
    const ini = (o.start - c.start) * ppb, sale = cual === 'fout', xa = sale ? ini + o.len * ppb : ini;
    g.beginPath(); curvaTrazo(g, xa, xa + (sale ? -1 : 1) * o[cual] * ppb, h, sale ? o.curvaS | 0 : o.curvaE | 0); g.stroke();
  });
  g.fillStyle = TEMA.amber; g.fillRect(za, 0, 1, h); g.fillRect(zb - 1, 0, 1, h);
  if (q.a.fout > 0.001 || q.b.fin > 0.001) {
    const s = CRUCES.dura(q.ini, q.fin); g.font = '600 9px ' + TEMA.mono;
    const W = g.measureText(s).width + 10, x = (za + zb) / 2;
    if (zb - za > W + 8 && h > 34) {
      g.fillStyle = TEMA.amber; g.beginPath(); rrPath(g, x - W / 2, h - 16, W, 13, 6.5); g.fill();
      g.fillStyle = TEMA.sobreAcento; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, h - 9);
    }
  }
  g.restore();
}

function drawMidiClip(cv, c, w, h, t, vent) {
  // `vent`, como en `drawClipWave`: la parte del clip que se pinta
  const x0 = vent ? vent.x0 : 0, xFin = vent ? Math.min(w, vent.x0 + vent.ww) : w;
  const { g } = ajustarCanvas(cv, Math.max(2, xFin - x0), Math.max(2, h));
  if (x0) g.translate(-x0, 0);
  g.clearRect(x0, 0, xFin - x0, h);
  const ns = c.notes || []; if (!ns.length) return;
  let lo = 127, hi = 0; ns.forEach(n => { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); });
  const span = Math.max(11, hi - lo + 2), pad = 2;
  g.fillStyle = TEMA.sombra2;
  bucPases(c).forEach(pz => {
    const anc = pz.b1 - pz.b0;
    ns.forEach(n => {
      if (n.s < pz.c0 - 1e-9 || n.s >= pz.c0 + anc - 1e-9) return;
      const st = pz.b0 + (n.s - pz.c0); if (st >= c.len) return;
      const x = st / c.len * w, ww = Math.max(1.5, Math.min(n.l, pz.c0 + anc - n.s) / c.len * w);
      if (x + ww < x0 || x > xFin) return;                 // fuera de lo que se pinta
      const y = h - pad - ((n.p - lo + 1) / span) * (h - pad * 2);
      g.fillRect(x, y, ww, Math.max(1.5, (h - pad * 2) / span * .8));
    });
  });
}

})(); // ── fin de los nombres propios
