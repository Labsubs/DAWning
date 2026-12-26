/* ============================================================================
   GRANULIZER · el visor de las esferas y la muestra
   ----------------------------------------------------------------------------
   El visor es la mesa: las cuatro esferas donde dice el procesador (`h.est`,
   treinta veces por segundo), los granos que acaban de salir como chispas
   —un punto lleno el que lee por delante del cabezal, un anillo el que lee por
   detrás— y el oyente en el centro. Sin transporte, las esferas están donde
   saldrán al arrancar. Pulsar una esfera la elige; arrastrarla, parado, coloca
   dónde sale, y sonando la lleva y la lanza —eso es un gesto en vivo: no se
   guarda ni sale al exportar—. Al lado, cuatro botones A–D para elegir sin
   puntero.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { despertarPintado, despertarHasta, grVisor, grMuestra, lefoVisores, mixBucleMedidores, metersUnaVez, autoScroll });
Object.defineProperties(globalThis, { MTR_SUENA_T: { get: () => MTR_SUENA_T, set: v => { MTR_SUENA_T = v; }, enumerable: true, configurable: true }, TICK_T: { get: () => TICK_T, set: v => { TICK_T = v; }, enumerable: true, configurable: true }, tick: { get: () => tick, set: v => { tick = v; }, enumerable: true, configurable: true } });
const GR_VIS = 186;               // lado del visor, en px de CSS
function grEstDe(dev) { const h = ansManejador(dev); return h && h.est ? h : null; }
function grPos(dev, i) {
  const h = grEstDe(dev);
  if (h) return { x: h.est[i * 7], y: h.est[i * 7 + 1] };
  return { x: +dev.params['px' + (i + 1)], y: +dev.params['py' + (i + 1)] };
}
function grElegir(dev, apply, s) {
  dev.params.sel = s; apply('sel', s);
  renderChain();
}
function grVisor(dev, apply) {
  const caja = el('div', 'grcaja');
  caja.style.cssText = 'display:flex;gap:6px;align-items:flex-start';
  const cv = el('canvas', 'lefovis grmesa');
  cv.width = GR_VIS * 2; cv.height = GR_VIS * 2;
  cv.style.cssText = 'width:' + GR_VIS + 'px;height:' + GR_VIS + 'px;display:block;touch-action:none;border:1px solid var(--bisel);border-radius:2px;cursor:pointer';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('La mesa de Granulizer: las cuatro esferas'));
  cv._dev = dev;
  const col = el('div', 'grbot');
  col.style.cssText = 'display:flex;flex-direction:column;gap:4px';
  /* Los botones llevan el color de su esfera: encendido, lleno; apagado, el
     color en la letra y el filete. El quinto, A–D, elige las cuatro. */
  const sel = grSel(dev);
  for (let s = 1; s <= GR_TODAS; s++) {
    const on = s === sel, todas = s === GR_TODAS;
    const b = el('button', 'sw grsel' + (on ? ' on' : ''));
    b.style.cssText = 'width:30px;height:' + (todas ? 26 : 22) + 'px;padding:0;justify-content:center;font-weight:700' + (todas ? ';font-size:9px;margin-top:6px' : '');
    if (!todas) {
      const c = grColor(s - 1);
      b.style.borderColor = c;
      b.style.background = on ? c : 'transparent';
      b.style.color = on ? TEMA.n0 : c;
    }
    b.textContent = todas ? 'A–D' : GR_LETRAS[s - 1];
    b.setAttribute('translate', 'no');
    b.title = todas ? T('Las cuatro esferas a la vez: lo que toques va a las cuatro')
      : T('Esfera ' + GR_LETRAS[s - 1]) + (grNombre(dev, s) ? ' · ' + grNombre(dev, s) : '');
    b.onclick = () => grElegir(dev, apply, s);
    col.appendChild(b);
  }
  caja.append(cv, col);
  cv.onpointerdown = ev => {
    const r = cv.getBoundingClientRect();
    const fx = e2 => Math.max(0, Math.min(1, (e2.clientX - r.left) / r.width));
    const fy = e2 => Math.max(0, Math.min(1, (e2.clientY - r.top) / r.height));
    const x0 = fx(ev), y0 = fy(ev);
    let mejor = -1, dm = 0.09;
    for (let i = 0; i < GR_ESF; i++) { const p = grPos(dev, i), d = Math.hypot(p.x - x0, p.y - y0); if (d < dm) { dm = d; mejor = i; } }
    if (mejor < 0) return;
    ev.preventDefault();
    const s = mejor + 1, h0 = ansManejador(dev), vivo = !!(h0 && h0.on);
    let ult = { x: x0, y: y0, t: performance.now() }, vel = { x: 0, y: 0 }, push = false;
    arrastre(ev, {
      umbral: 3,
      onMove: e2 => {
        const x = fx(e2), y = fy(e2), t = performance.now(), d = Math.max(1, t - ult.t) / 1000;
        vel = { x: (x - ult.x) / d, y: (y - ult.y) / d }; ult = { x, y, t };
        const h = ansManejador(dev);
        if (vivo && h && h.arrastre) { h.arrastre(mejor, x, y, 0, 0, false); return; }
        if (!push) { H.push(); push = true; }
        dev.params['px' + s] = x; dev.params['py' + s] = y;
        apply('px' + s, x); apply('py' + s, y);
      },
      onEnd: (e2, movido) => {
        const h = ansManejador(dev);
        if (vivo && movido && h && h.arrastre) {
          const sp = Math.max(0.05, +dev.params.vel || 0.35);
          h.arrastre(mejor, ult.x, ult.y, vel.x / sp, vel.y / sp, true);
        }
        /* Con las cuatro elegidas, colocar una no las suelta; pulsarla, sí. */
        if (s !== grSel(dev) && !(grTodas(dev) && movido)) grElegir(dev, apply, s);
      }
    });
  };
  return caja;
}
/* La muestra de la esfera elegida: su onda con la región y el cabezal, y la
   barra para cargarla. Soltar un audio vale en toda la sección. */
const GR_ONDA = new WeakMap();
function grOndaDe(b) {
  if (!b) return null;
  let o = GR_ONDA.get(b); if (o) return o;
  const N = 200, mn = new Float32Array(N), mx = new Float32Array(N);
  try {
    const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, n = L.length;
    for (let c = 0; c < N; c++) {
      const a = Math.floor(c * n / N), z = Math.max(a + 1, Math.floor((c + 1) * n / N));
      let lo = 0, hi = 0;
      for (let i = a; i < z && i < n; i += Math.max(1, ((z - a) / 256) | 0)) { const v = (L[i] + R[i]) * 0.5; if (v < lo) lo = v; if (v > hi) hi = v; }
      mn[c] = lo; mx[c] = hi;
    }
  } catch (e) { return null; }
  o = { mn, mx }; GR_ONDA.set(b, o); return o;
}
function grMuestra(dev, apply, s) {
  const caja = el('div', 'grmuestra');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-right:6px;width:196px';
  const cv = el('canvas', 'lefovis gronda');
  cv.width = 196 * 2; cv.height = 70 * 2;
  cv.style.cssText = 'width:196px;height:70px;display:block;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev; cv._dib = 'granulizerOnda'; cv._s = s;
  const barra = el('div', 'grbarra');
  barra.style.cssText = 'display:flex;align-items:center;gap:6px;max-width:196px';
  const bCarga = el('button', 'sw', 'Cargar…');
  bCarga.title = T('Carga una muestra; también se puede soltar un audio encima');
  bCarga.onclick = e => menuMuestra(e, id => grCargar(dev, id, s), grBuf(dev, s));
  const nom = el('span', 'note2');
  nom.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;margin:0';
  nom.setAttribute('translate', 'no');
  nom.textContent = grNombre(dev, s) || T('Sin muestra');
  const bQuita = el('button', 'sw', '×');
  bQuita.title = T('Quita la muestra de la esfera');
  bQuita.onclick = () => grCargar(dev, null, s);
  if (!grBuf(dev, s)) bQuita.style.visibility = 'hidden';
  barra.append(bCarga, nom, bQuita);
  caja.append(cv, barra);
  queueMicrotask(() => {
    const sec = caja.closest('.sect') || caja;
    chmpSoltable(sec, id => grCargar(dev, id, s));
  });
  return caja;
}
VISORES.granulizerOnda = (g, cv, dev) => {
  const W = cv.width, Hh = cv.height, s = cv._s || 1, i = s - 1, p = dev.params;
  const id = grBuf(dev, s), b = id ? BUFFERS.get(id) : null, o = grOndaDe(b);
  const a = Math.min(+p['ini' + s], +p['fin' + s]) / 100, z = Math.max(+p['ini' + s], +p['fin' + s]) / 100;
  const h = grEstDe(dev), cab = h ? h.est[i * 7 + 4] : null, suena = h ? h.est[i * 7 + 5] > 0 : false;
  const firma = [id, a, z, cab == null ? '' : cab.toFixed(3), (typeof TEMA_ACTUAL === 'undefined' ? '' : TEMA_ACTUAL), o ? 1 : 0].join('|');
  if (cv._firma === firma) return; cv._firma = firma;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, Hh);
  const col = grColor(i);
  if (!o) {
    g.fillStyle = TEMA.inkDim; g.font = '600 18px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(T(b ? 'Leyendo…' : 'Suelta un audio aquí'), W / 2, Hh / 2);
    return;
  }
  g.fillStyle = tinteFam('granulizer'); g.fillRect(a * W, 0, (z - a) * W, Hh);
  const N = o.mn.length, cw = W / N, m = Hh / 2;
  for (let c = 0; c < N; c++) {
    const x = c * cw, dentro = (c + 0.5) / N >= a && (c + 0.5) / N <= z;
    g.fillStyle = dentro ? col : TEMA.n4;
    const y1 = m - o.mx[c] * m * 0.92, y2 = m - o.mn[c] * m * 0.92;
    g.fillRect(x, y1, Math.max(1, cw - 0.5), Math.max(1, y2 - y1));
  }
  g.fillStyle = TEMA.ink; g.fillRect(a * W - 1, 0, 2, Hh); g.fillRect(z * W - 1, 0, 2, Hh);
  if (suena && cab != null) { g.fillStyle = TEMA.ink; g.fillRect(cab * W - 1.5, 0, 3, Hh); }
};
VISORES.granulizer = (g, cv, dev) => {
  const W = cv.width, Hh = cv.height, h = grEstDe(dev), sel = grSel(dev) - 1, todas = grTodas(dev);
  g.globalAlpha = 1;
  /* La estela: el fondo, translúcido, encima de lo anterior. Parado y sin
     granos, el fondo entero. */
  g.fillStyle = TEMA.n0;
  g.globalAlpha = h && h.on ? 0.22 : 1; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1;
  g.strokeStyle = TEMA.n3; g.lineWidth = 1;
  g.beginPath();
  for (let k = 1; k < 4; k++) { const x = Math.round(W * k / 4) + 0.5, y = Math.round(Hh * k / 4) + 0.5; g.moveTo(x, 0); g.lineTo(x, Hh); g.moveTo(0, y); g.lineTo(W, y); }
  g.stroke();
  g.strokeStyle = TEMA.n5; g.beginPath(); g.arc(W / 2, Hh / 2, W * 0.03, 0, 6.2832); g.stroke();
  g.beginPath(); g.moveTo(W / 2 - 10, Hh / 2); g.lineTo(W / 2 + 10, Hh / 2); g.moveTo(W / 2, Hh / 2 - 10); g.lineTo(W / 2, Hh / 2 + 10); g.stroke();
  /* Las chispas de los granos: X, su paneo; Y, la altura de la esfera con su
     intervalo. Se pintan una vez y la estela las va borrando. */
  if (h && h.ch && h.ch.length) {
    for (const c of h.ch) {
      const p = grPos(dev, c.i), x = Math.max(2, Math.min(W - 2, (0.5 + c.pan * 0.49) * W));
      const y = Math.max(2, Math.min(Hh - 2, (p.y - c.st * 0.0042) * Hh));
      g.globalAlpha = c.st === 0 ? 0.6 : 0.4;
      if (c.atras) { g.strokeStyle = grColor(c.i); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 3, 0, 6.2832); g.stroke(); }
      else { g.fillStyle = grColor(c.i); g.beginPath(); g.arc(x, y, 2.4, 0, 6.2832); g.fill(); }
    }
    g.globalAlpha = 1;
    h.ch.length = 0;
  }
  const R = 0.046 * W;          // el radio de verdad: se tocan cuando chocan
  for (let i = 0; i < GR_ESF; i++) {
    const s = i + 1, p = grPos(dev, i), x = p.x * W, y = p.y * Hh, col = grColor(i);
    const lleno = !!grBuf(dev, s), calla = +dev.params['son' + s] < 0.5;
    const lvl = h ? Math.min(1, h.est[i * 7 + 3] * 2) : 0, dop = h ? h.est[i * 7 + 2] : 1, toca = h ? h.est[i * 7 + 5] > 0 : false;
    const fija = +dev.params['fija' + s] > 0.5, r = R + lvl * 5;
    g.globalAlpha = calla ? 0.35 : 1;
    if (toca && Math.abs(dop - 1) > 0.004) {
      const up = dop > 1;
      g.globalAlpha = (calla ? 0.35 : 1) * (0.3 + Math.min(1, Math.abs(dop - 1) * 6) * 0.5);
      g.strokeStyle = col; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, r + 7, up ? -Math.PI * 0.85 : Math.PI * 0.15, up ? -Math.PI * 0.15 : Math.PI * 0.85); g.stroke();
      g.globalAlpha = calla ? 0.35 : 1;
    }
    if (fija) { g.strokeStyle = col; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.beginPath(); g.arc(x, y, r + 13, 0, 6.2832); g.stroke(); g.setLineDash([]); }
    if (i === sel || todas) { g.strokeStyle = TEMA.ink; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 5, 0, 6.2832); g.stroke(); }
    g.fillStyle = lleno ? col : TEMA.n5;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    if (!lleno) { g.strokeStyle = TEMA.n6; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.arc(x, y, r + 5, 0, 6.2832); g.stroke(); g.setLineDash([]); }
    g.fillStyle = TEMA.n0; g.font = '700 16px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(GR_LETRAS[i], x, y + 1);
    g.globalAlpha = 1;
  }
};

/* Su inglés y su catalán. Lo que los diccionarios ya tengan no se pisa. */
(() => {
  const pon = (tab, o) => Object.keys(o).forEach(k => { if (!(k in tab)) tab[k] = o[k]; });
  const B = {   // castellano: [inglés, catalán]
    'Suena': ['Plays', 'Sona'], 'Inicio': ['Start', 'Inici'], 'Fin': ['End', 'Final'], 'Envolvente': ['Envelope', 'Envolupant'],
    'Grano': ['Grain', 'Gra'], 'Densidad': ['Density', 'Densitat'], 'Nivel': ['Level', 'Nivell'], 'Avance': ['Scan', 'Avanç'],
    'Transposición': ['Transpose', 'Transposició'], 'Semitonos': ['Semitones', 'Semitons'], 'Fino': ['Fine', 'Fi'], 'Cantidad': ['Amount', 'Quantitat'],
    'Constelación': ['Constellation', 'Constel·lació'], 'Extensión': ['Range', 'Extensió'], 'Anchura': ['Width', 'Amplada'],
    'Fija': ['Fixed', 'Fixa'], 'Posición X': ['Position X', 'Posició X'], 'Posición Y': ['Position Y', 'Posició Y'], 'ESFERA': ['SPHERE', 'ESFERA']
  };
  const en = {}, ca = {};
  Object.keys(B).forEach(k => {
    const e = k in EN ? EN[k] : B[k][0], c = k in CATALA ? CATALA[k] : B[k][1];
    en[k] = e; ca[k] = c;
    GR_LETRAS.forEach(L => { en[k + ' ' + L] = e + ' ' + L; ca[k + ' ' + L] = c + ' ' + L; });
  });
  const S = {
    'CALLA': ['MUTED', 'CALLA'], 'SUENA': ['PLAYS', 'SONA'], 'SUELTA': ['FREE', 'SOLTA'], 'FIJA': ['FIXED', 'FIXA'],
    'ESFERAS': ['SPHERES', 'ESFERES'], 'MUESTRA': ['SAMPLE', 'MOSTRA'], 'GRANO': ['GRAIN', 'GRA'], 'CABEZAL': ['HEAD', 'CAPÇAL'],
    'TRANSPOSICIÓN': ['TRANSPOSE', 'TRANSPOSICIÓ'], 'DISPERSIÓN': ['SPREAD', 'DISPERSIÓ'], 'ESPACIO': ['SPACE', 'ESPAI'], 'SALIDA': ['OUTPUT', 'SORTIDA'],
    'Gauss': ['Gauss', 'Gauss'], 'Hann': ['Hann', 'Hann'], 'Triángulo': ['Triangle', 'Triangle'], 'Percusiva': ['Percussive', 'Percussiva'],
    'Creciente': ['Swell', 'Creixent'], 'Tukey': ['Tukey', 'Tukey'],
    'Unísono': ['Unison', 'Uníson'], 'Octavas': ['Octaves', 'Octaves'], 'Quintas': ['Fifths', 'Quintes'], 'Cuartas': ['Fourths', 'Quartes'],
    'Tríada menor': ['Minor triad', 'Tríada menor'], 'Tríada mayor': ['Major triad', 'Tríada major'], 'Frigio': ['Phrygian', 'Frigi'],
    'Serie armónica': ['Harmonic series', 'Sèrie harmònica'], 'Pentatónica': ['Pentatonic', 'Pentatònica'], 'Racimo': ['Cluster', 'Raïm'],
    'Esfera': ['Sphere', 'Esfera'], 'Las cuatro esferas': ['The four spheres', 'Les quatre esferes'],
    'Las cuatro esferas a la vez: lo que toques va a las cuatro': ['The four spheres at once: whatever you touch goes to all four', 'Les quatre esferes alhora: el que toquis va a les quatre'], 'Esfera A': ['Sphere A', 'Esfera A'], 'Esfera B': ['Sphere B', 'Esfera B'], 'Esfera C': ['Sphere C', 'Esfera C'], 'Esfera D': ['Sphere D', 'Esfera D'],
    'Doppler': ['Doppler', 'Doppler'], 'Granulizer': ['Granulizer', 'Granulizer'], 'Velocidad mesa': ['Table speed', 'Velocitat taula'], 'Sin muestra': ['No sample', 'Sense mostra'], 'Leyendo…': ['Reading…', 'Llegint…'],
    'Quita la muestra de la esfera': ['Removes the sphere\'s sample', 'Treu la mostra de l\'esfera'],
    'La mesa de Granulizer: las cuatro esferas': ['The Granulizer table: the four spheres', 'La taula de Granulizer: les quatre esferes'],
    'Suelta un audio aquí': ['Drop an audio file here', 'Deixa anar un àudio aquí'],
    'Cuatro voces granulares sobre una mesa de choques': ['Four granular voices on a table of collisions', 'Quatre veus granulars sobre una taula de xocs']
  };
  Object.keys(S).forEach(k => { en[k] = S[k][0]; ca[k] = S[k][1]; });
  pon(EN, en); pon(CATALA, ca);
})();
/* Los visores de LeFou y las rejillas de ModMax, como colecciones vivas (ver lefoVisores y enReposo). */
const VIS_LEFO = document.getElementsByClassName('lefovis'), VIS_MM = document.getElementsByClassName('mmpasos');
function lefoVisores() {
  /* Sin visores, lo que se pregunta cada fotograma es la colección viva (no un
     querySelectorAll por el documento entero: era lo más caro del tick parado). */
  if (!VIS_LEFO.length) return;
  [...VIS_LEFO].forEach(cv => {
    if (cv.tagName !== 'CANVAS') return;
    const dev = cv._dev; if (!dev) return;
    const g = cv.getContext('2d'); if (!g) return;
    const otro = VISORES[cv._dib || dev.type];
    if (otro) { otro(g, cv, dev); return; }
    const W = cv.width, H = cv.height, p = dev.params;
    const sem = lefoSemilla(dev.id);
    const f = (E && E.modFase) ? E.modFase(dev.id) : null;
    const ciclo = f ? f.ciclo : 0;
    /* `--pantalla` NO sirve aqui: es un triplete RGB para componer desde CSS,
       no un color, y un `fillStyle` que el canvas no entiende no pinta nada.
       El fondo es `--n0`, el mismo del osciloscopio de Raids. */
    g.fillStyle = TEMA.n0 || '#0C0E10';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    /* Un punto por pixel de PANTALLA, y el ancho sale del LIENZO. Antes habia
       un 146 escrito a mano —el ancho que tenia el visor cuando nacio— y al
       crecer a 236 la onda se quedo dibujada en el 61,7 % del lienzo: el ciclo
       se cortaba antes del borde. El lienzo va a doble resolucion, asi que un
       punto por pixel de pantalla es lo que hay que dibujar y no el doble. */
    const nP = Math.max(2, Math.round(W / 2));
    g.strokeStyle = colorFam(dev.type) || '#D9432F'; g.lineWidth = 2.4;
    g.beginPath();
    for (let x = 0; x <= nP; x++) {
      const v = lefoValor(p, x / nP, ciclo, sem);
      const y = H / 2 - v * (H / 2 - 4);
      if (x === 0) g.moveTo(0, y); else g.lineTo(x * (W / nP), y);
    }
    g.stroke();
    /* El cabezal: donde esta el LFO AHORA. Sin el, con el glitch puesto, el
       dibujo parece una onda rara quieta en vez de algo que se mueve. */
    if (f) {
      const x = f.ph * W;
      const v = lefoValor(p, f.ph, ciclo, sem);
      g.fillStyle = TEMA.amber || '#E8A33D';
      g.beginPath(); g.arc(x, H / 2 - v * (H / 2 - 4), 4, 0, 6.2832); g.fill();
    }
  });
}

/* Cuándo corrió el último tick(): la ventana del Lanzador lo mira para saber
   si la principal está dormida (ver `lzBucle`). */
let TICK_T = 0;
/* EL REPOSO (15-dic-2026, auditoría, «el hilo principal no descansa»). Con todo
   parado, `tick()` corría igual sesenta veces por segundo: medido en Chromium,
   un 8-10 % de un núcleo sin hacer nada (y con él, el compositor). Ahora, si
   nada se mueve, corre a 5 Hz (`REPOSO_MS`) con un temporizador, y vuelve al
   rAF en cuanto algo lo pide: un ratón, una tecla, un `invalidar()` (todo lo que
   se repinta pasa por ahí: también lo que cambian el MCP o un aparato) o que
   suene. «Nada se mueve» es (`enReposo`): parado, sin señal en los medidores en
   los últimos segundos, sin moduladores (un LeFou se mueve también parado), sin
   visores de LeFou ni ModMax a la vista, sin superficies de control ni
   ventanas aparte (mezclador, Lanzador), y tres segundos sin tocar nada.
   `DAWNING_SIN_REPOSO` en localStorage lo apaga. */
const REPOSO_MS = 200, REPOSO_ESPERA = 3000, REPOSO_SONIDO = 4000;
const REPOSO = { t: performance.now(), hasta: 0, on: false, h: 0, dentro: false, apagado: false };
try { REPOSO.apagado = localStorage.getItem('DAWNING_SIN_REPOSO') === '1'; } catch (e) { globalThis.calla?.(e) }
let MTR_SUENA_T = 0;          // la última vez que un medidor enseñó algo (lo pone meters)
function despertarPintado(deUsuario) {
  if (deUsuario) REPOSO.t = performance.now();
  if (!REPOSO.on) return;
  REPOSO.on = false;
  clearTimeout(REPOSO.h); REPOSO.h = 0;
  if (!REPOSO.dentro) requestAnimationFrame(tick);   // desde dentro de tick() ya lo pide su finally
}
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'dragenter', 'dragover', 'drop', 'focus', 'resize'])
  addEventListener(ev, () => despertarPintado(true), { capture: true, passive: true });
/* Despierto hasta `ms` (un `performance.now()`): lo que va a pasar sin que nadie toque
   nada —un golpe programado que enciende su pad— tiene que verse a su hora, no al
   siguiente tic de 5 Hz. */
function despertarHasta(ms) {
  if (ms > REPOSO.hasta) REPOSO.hasta = ms;
  despertarPintado();
}
function enReposo() {
  if (REPOSO.apagado) return false;
  const ahora = performance.now();
  if (ahora - REPOSO.t < REPOSO_ESPERA || ahora - MTR_SUENA_T < REPOSO_SONIDO || ahora < REPOSO.hasta) return false;
  if (!E || E.playing || E.offline) return false;
  if (E._modVias && E._modVias.length) return false;
  if (VIS_LEFO.length || VIS_MM.length) return false;
  if (typeof MIX_WIN !== 'undefined' && MIX_WIN) return false;
  if (typeof LZ_WIN !== 'undefined' && LZ_WIN) return false;
  try {
    if (LP.m && LP.salida) return false;
    if (mcuConectada() || C1F.salida || lcxConectada() || pushActivo() || DDC.entrada) return false;
  } catch (e) { return false; }
  return true;
}
function tick() {
  TICK_T = performance.now();
  REPOSO.dentro = true;
  try {
    repintar();   // resuelve aquí todo lo que se haya invalidado desde el fotograma anterior
    recVivo();    // la toma que se está grabando, a la vista (y fuera en cuanto se para)
    lzGrabVivo(); // y lo que se graba del Lanzador
    pinchazoVigila();
    if (E && E.playing) {
      setPlayhead(); autoScroll();
      // con mapa variable, o con el tempo de una escena, el campo sigue al cabezal
      if (tempoVariable() || E.lzTempos.length) {
        const v = tempoVigente(E.position()).toFixed(2);
        const f = $('#bpm'); if (f && f.value !== v && document.activeElement !== f) f.value = v;
      }
    }
    metersUnaVez();
    lzPintarUnaVez();     // el Lanzador: lo que suena, lo que espera y por dónde va
    lpPintar();           // y lo que luce el Launchpad, si hay uno
    mcuPintar();          // y lo que enseña la Superficie de Control
    c1fPintar();          // y los motores de la Console 1 Fader
    lcxPintar();          // y las luces y la pantalla del Launch Control
    ddcPintar();          // y lo que sabe el On-Screen Display de Softube
    pushPintar();         // y lo que luce el Push
    autoVerUnaVez();      // los controles siguen a su carril, y la marca ámbar al día
    modParado();
    modPintar();
    natDirectas();        // (6f) las pistas en directo, al motor nativo, si cambian
  } catch (e) {
    try {
      TICK_FALLOS++;
      const firma = (e && (e.stack || e.message)) || String(e);
      if (!TICK_VISTOS.has(firma) && TICK_VISTOS.size < 20) {
        TICK_VISTOS.add(firma);
        console.error('DAWning: fallo dibujando un fotograma (nº ' + TICK_FALLOS + '). El bucle sigue.', e);
        if (TICK_FALLOS === 1) {
          toast('Un fallo de dibujo se ha saltado un fotograma. La reproducción sigue; el detalle está en la consola.', 7000);
        }
      }
    } catch (e2) { /* ni el aviso puede tumbar el bucle */ }
  } finally {
    REPOSO.dentro = false;
    /* Se mira en CADA vuelta: lo que despierta sin un gesto (un modulador nuevo, un
       mando que se conecta, el transporte que arranca desde el MCP) no pasa por
       despertarPintado y, si no, el bucle se quedaba a 5 Hz. */
    REPOSO.on = enReposo();
    if (REPOSO.on) REPOSO.h = setTimeout(tick, REPOSO_MS);
    else requestAnimationFrame(tick);
  }
}
/* ---- quién mueve los medidores ----
   `tick()` corre en el rAF de la ventana PRINCIPAL, y el navegador lo suspende
   en cuanto esa ventana deja de verse: poniendo delante la ventana propia del
   mezclador —o mandándola a pantalla completa, que en macOS es otro
   escritorio— los medidores se quedaban clavados. Con la ventana FLOTANTE no
   pasaba, y ahí está la pista: una ventana de Document Picture-in-Picture es
   una capa de la propia pestaña, así que la pestaña sigue considerándose
   visible y su rAF no se para nunca.
   Así que cuando el mezclador está fuera, lo mueve TAMBIÉN el rAF de su
   ventana. El cerrojo por fotograma es imprescindible: `leerPico()` VACÍA lo
   que el hilo de audio ha acumulado, y dos bucles llamando en el mismo cuadro
   dejarían al segundo leyendo ceros — la lectura parpadearía. */
let MTR_FRAME = 0;
function metersUnaVez() {
  const t = performance.now();
  if (t - MTR_FRAME < 6) return;      // ya lo ha hecho el otro bucle en este cuadro
  MTR_FRAME = t;
  meters();
}
function mixBucleMedidores(w) {
  const paso = () => {
    if (MIX_WIN !== w) return;        // ha vuelto a casa o se ha cerrado: fin del bucle
    try { metersUnaVez(); } catch (e) { globalThis.calla?.(e) }
    try { autoVerUnaVez(); } catch (e) { globalThis.calla?.(e) }
    try { w.requestAnimationFrame(paso); } catch (e) { globalThis.calla?.(e) }
  };
  try { w.requestAnimationFrame(paso); } catch (e) { globalThis.calla?.(e) }
}
function autoScroll() {
  const w = $('#lanesWrap'), x = E.position() * V.ppb;
  if (x < w.scrollLeft || x > w.scrollLeft + w.clientWidth - 60) w.scrollLeft = x - 60;
}
})(); // ── fin de los nombres propios
