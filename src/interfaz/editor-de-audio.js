/* ============================ EDITOR DE AUDIO ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { aeMaterial, aeLargo, aeVista, aePararFuente, aePreescuchar, aeFundidoMs, aeFundidoPulsos, aeMotor, aeRGB, aeContraste, aeFondoDetras, aeColorClip, aeTinta, renderAE, dibujarRejillaAE, aeExtras });
Object.defineProperties(globalThis, { AE: { get: () => AE, enumerable: true, configurable: true }, aeXdeB: { get: () => aeXdeB, enumerable: true, configurable: true }, aeBdeX: { get: () => aeBdeX, enumerable: true, configurable: true }, AE_MOTOR: { get: () => AE_MOTOR, enumerable: true, configurable: true }, aeMezcla: { get: () => aeMezcla, enumerable: true, configurable: true }, AE_GRID_MIN: { get: () => AE_GRID_MIN, enumerable: true, configurable: true }, AE_GRID_ALFA: { get: () => AE_GRID_ALFA, enumerable: true, configurable: true }, AE_REGLA: { get: () => AE_REGLA, enumerable: true, configurable: true }, AE_SLIP: { get: () => AE_SLIP, enumerable: true, configurable: true }, AE_TIRA: { get: () => AE_TIRA, enumerable: true, configurable: true }, AE_BUC: { get: () => AE_BUC, enumerable: true, configurable: true }, AE_INI: { get: () => AE_INI, enumerable: true, configurable: true }, AE_ARRIBA: { get: () => AE_ARRIBA, enumerable: true, configurable: true }, aplicaWarp: { get: () => aplicaWarp, set: v => { aplicaWarp = v; }, enumerable: true, configurable: true }, FLUX_MOTOR_AVISO: { get: () => FLUX_MOTOR_AVISO, enumerable: true, configurable: true } });
/* ============================================================================
   Editor de audio · vista, cursor y selección
   El lienzo sólo aceptaba marcadores de warp: no había forma de poner el
   cursor, oír un trozo, arrastrar los fundidos, deslizar el contenido dentro
   del clip ni hacer zoom. Todo eso vive aquí.
   La vista es un tramo del clip en pulsos, así que el dibujo y todos los
   gestos pasan por las mismas dos funciones de conversión.
   ========================================================================== */
const AE = { clip: null, a: 0, b: 0, cur: null, selA: null, selB: null, fuente: null };
/* Cuánto material hay: del desfase al final del archivo, en pulsos del clip.
   Es `naturalLen` sin pedir la pista, porque `aeVista` sólo tiene el clip. */
function aeMaterial(c) {
  const b = BUFFERS.get(c.bufId); if (!b) return c.len;
  return Math.max(0.01, pulsosFuente(c, Math.max(0, b.duration - (c.offset || 0))));
}
/* EL LARGO DEL EJE DEL EDITOR. Con el bucle puesto es el MATERIAL y no el
   clip: el editor enseña el archivo UNA vez y el corchete dice qué tramo de él
   se repite. Con el bucle apagado sigue siendo el clip, que es el tramo
   recortado y es lo que hay que ver.
   El máximo con `bucCont` es para el caso raro de un bucle arrastrado más allá
   del final del archivo: el eje tiene que llegar donde llega el corchete. */
function aeLargo(c) {
  return bucEn(c) ? Math.max(bucCont(c), aeMaterial(c)) : c.len;
}
function aeVista(c) {
  const L = aeLargo(c);
  if (AE.clip !== c.id || AE.b <= AE.a) { AE.clip = c.id; AE.a = 0; AE.b = L; AE.cur = null; AE.selA = AE.selB = null; }
  AE.a = clamp(AE.a, 0, Math.max(0, L - 0.01));
  AE.b = clamp(AE.b, AE.a + 0.01, L);
  return AE;
}
const aeXdeB = (b, c, w) => { const v = aeVista(c); return (b - v.a) / (v.b - v.a) * w; };
const aeBdeX = (x, c, w) => { const v = aeVista(c); return v.a + (x / w) * (v.b - v.a); };

/* Preescucha: suena el trozo del archivo que corresponde al pulso pedido, por
   el bus de escucha previa si lo hay y por el máster si no. Una sola voz: al
   pedir otra, la anterior se corta. */
let AE_PRE_N = 0;                    // la preescucha que vale: la última pedida
function aePararFuente() {
  AE_PRE_N++;
  if (AE.fuente) { try { AE.fuente.stop(); } catch (e) { globalThis.calla?.(e) } try { AE.fuente.disconnect(); } catch (e) { globalThis.calla?.(e) } AE.fuente = null; }
}
async function aePreescuchar(c, b) {
  aePararFuente();
  const yo = AE_PRE_N;
  const buf = BUFFERS.get(c.bufId); if (!buf) return;
  const speed = c.warp ? P.bpm / (c.clipBpm || P.bpm) : 1;
  const L = aeLargo(c);
  const bC = clamp(b, 0, L);
  const off = warpSrcEn(c, bC, L, speed);
  /* Hasta dónde: pulsando dentro de la entrada o del bucle, hasta el final del
     BUCLE, que es lo que el clip toca. Pulsando en la COLA —lo que queda
     detrás y no suena nunca—, hasta el final del archivo: ahí lo que se está
     haciendo es decidir dónde poner el final del bucle, y para eso hay que
     poder oírlo. */
  const hasta = bucEn(c) && bC < bucCont(c) - 1e-9 ? bucCont(c) : L;
  const finSrc = Math.min(buf.duration, warpSrcEn(c, hasta, L, speed));
  let desde = clamp(off, 0, Math.max(0, buf.duration - 0.01));
  let dura = Math.max(0.02, finSrc - desde);
  /* Del disco: se lee el trozo que va a sonar, hasta 30 s (CLIPS DEL DISCO). */
  let fuente = buf;
  if (buf.disco) {
    dura = Math.min(dura, 30);
    try { fuente = await clipDiscoTrozoReal(buf, desde, dura); } catch (e) { fuente = null; }
    if (!fuente || yo !== AE_PRE_N) return;
    desde = 0; dura = Math.min(dura, fuente.duration);
  }
  const src = ctx.createBufferSource(); src.buffer = fuente;
  const g = ctx.createGain(); g.gain.value = dbToGain(c.gain || 0);
  src.connect(g).connect((E && E.cueActivo && E.cueBus) ? E.cueBus : E.masterIn);
  try { src.start(0, desde, dura); } catch (e) { return; }
  AE.fuente = src;
  src.onended = () => { if (AE.fuente === src) AE.fuente = null; };
}

/* LOS FUNDIDOS EN MILISEGUNDOS. Se guardan en pulsos y el campo los enseña
   en ms; la cuenta se hacía con `E.b2s`, que usa el tempo del CABEZAL, así
   que con un mapa de tempo el número no era lo que dura el fundido allí donde
   está el clip —un fundido de 100 ms en un tramo a 60 BPM se leía como 50 con
   el cabezal en uno a 120—. Ahora se mide en el mapa, como lo coloca el motor
   (`scheduleSegment`, `cfi`/`cfo`): el de entrada desde el principio del clip
   y el de salida hasta su final. Un clip del Lanzador no tiene sitio en el
   mapa —suena cuando se lanza— y sigue con el tempo del cabezal. */
function aeFundidoMs(sc, cual) {
  const c = sc.c, b = Math.max(0, +c[cual] || 0);
  if (sc.slot != null) return E.b2s(b) * 1000;
  const a = cual === 'fin' ? (c.start || 0) : (c.start || 0) + c.len - b;
  return (tempoB2S(a + b) - tempoB2S(a)) * 1000;
}
function aeFundidoPulsos(sc, cual, ms) {
  const c = sc.c, seg = Math.max(0, ms) / 1000;
  if (sc.slot != null) return E.s2b(seg);
  if (cual === 'fin') { const a = c.start || 0; return tempoS2B(tempoB2S(a) + seg) - a; }
  const z = (c.start || 0) + c.len;
  return z - tempoS2B(Math.max(0, tempoB2S(z) - seg));
}

/* ======== EDITOR DE AUDIO · el color y el dibujo de cada motor de Flux ========
   Pedido por Lord Labsubs el 18-nov-2026, el mismo día que la onda de los
   clips pasó a ser la misma con cualquier motor: «me gustaría que cada motor
   de Flux tuviera su propio color en el editor de audio y, en la medida de lo
   posible, una forma de onda característica. Me gustaba que antes […] la vista
   S950 se viera pixelada, como si fuera una pantalla de un sampler AKAI».
   Las dos cosas a la vez: en el ARREGLO la onda no cambia con el motor (lo que
   hay en el archivo es lo mismo); en el EDITOR, que es donde se elige el motor
   y se trabaja con él, cada uno se reconoce de un vistazo.

   Cada motor lleva una tinta y un fondo, de los TOKENS del tema —nada escrito a
   mano: Atari los pasa a gris y Amiga a sus dos pens sin tocar esto—, y una
   textura que sale de lo que hace:
     Granular       ámbar · punteada, con el punto del tamaño del grano;
     Phase Vocoder  rojo · bandas horizontales anchas, las de una FFT;
     PV Duo         morado · filas finas en la mitad de dentro de la onda y
                    columnas finas en la de fuera: la FFT larga, fina en
                    frecuencia, y la corta, fina en tiempo;
     Percusivo      cian · un trozo por golpe, uno sí y otro no más tenue, y la
                    raya del golpe encima;
     Vinilo         verde · surcos que siguen el borde de la onda, como las
                    vueltas de un disco a contraluz;
     S950           `--lcd` sobre la PANTALLA de los analizadores · una matriz
                    de puntos, con los apagados a la vista, como un LCD de
                    sampler. `--lcd` es el ácido salvo donde no se lee sobre la
                    pantalla: en Crema, el de Grafito; en Atari y Amiga, la
                    traza de los analizadores. Pixelada con
                    cualquier estilo de ondas y con cualquier zoom.
   Sin flux, el color del clip, como en el arreglo, y sin textura.
   La onda se pinta en una CAPA aparte y la textura se le recorta encima
   (`destination-out`): así sólo toca la onda, no la rejilla ni el fondo. */
const AE_MOTOR = {
  gr:   { tinta: 'amberHi', fondo: 'tinteAmber' },
  pv:   { tinta: 'redHi',   fondo: 'tinteAmber' },
  pv2:  { tinta: 'morado',  fondo: 'tinteCyan' },
  pc:   { tinta: 'cyanHi',  fondo: 'tinteCyan' },
  vn:   { tinta: 'verde',   fondo: 'tinteVerde' },
  s950: { tinta: 'lcd',     fondo: 'pantalla' }
};
let AE_LCD = null;                       // el mosaico de los puntos apagados
const AE_S950_CELDA = 3;                 // px de CSS por punto del LCD, con uno de hueco
function aeMotor(c) { return c && c.warp && AE_MOTOR[c.algo || 'gr'] ? (c.algo || 'gr') : null; }
/* Sin flux, el COLOR DEL CLIP (18-nov-2026, Lord Labsubs: «cuando flux no esté
   activo, el color del clip de audio abierto en el editor de audio fuera el
   del clip en el arreglo»). La onda, en `colClip` —el del clip, o el de su
   pista, traducido en Atari y Amiga—, y el fondo, ese mismo color con la
   opacidad de `--tinte-amber` del tema: el tinte de siempre, del color del
   clip. Un color de pista claro sobre un tema claro no se leería (el verde y
   el amarillo de la casa, en Crema; los grises claros de Atari): si la onda no
   llega a 3:1 contra su fondo —el mínimo de WCAG para lo que no es texto—, se
   acerca a la tinta del tema a pasos del 10 % hasta llegar. */
const AE_RGB = new Map();
function aeRGB(col) {
  let v = AE_RGB.get(col);
  if (!v) {
    const q = (aeRGB.q ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
    q.clearRect(0, 0, 1, 1); q.fillStyle = '#000'; q.fillStyle = col; q.fillRect(0, 0, 1, 1);
    v = [...q.getImageData(0, 0, 1, 1).data];
    if (AE_RGB.size > 256) AE_RGB.clear();
    AE_RGB.set(col, v);
  }
  return v;
}
function aeLum([r, g, b]) {
  const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function aeContraste(a, b) { const x = aeLum(a), y = aeLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const aeMezcla = (a, b, k) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * k));
/* El fondo opaco que hay detrás del lienzo: el primero de sus padres que lo tenga. */
function aeFondoDetras(cv) {
  for (let e = cv && cv.parentElement; e; e = e.parentElement) {
    const v = aeRGB(getComputedStyle(e).backgroundColor);
    if (v[3] > 250) return v;
  }
  return aeRGB(TEMA.n1);
}
function aeColorClip(t, c, cv) {
  const base = aeRGB(colClip(t, c)), alfa = aeRGB(TEMA.tinteAmber)[3] / 255;
  const fondo = aeMezcla(aeFondoDetras(cv), base, alfa), ink = aeRGB(TEMA.ink);
  let tinta = base.slice(0, 3);
  for (let k = 1; k <= 10 && aeContraste(tinta, fondo) < 3; k++) tinta = aeMezcla(base, ink, k / 10);
  return { tinta: `rgb(${tinta})`, fondo: `rgba(${base.slice(0, 3)},${alfa})` };
}
function aeTinta(c, t, cv) {
  if (!aeMotor(c) && t) return aeColorClip(t, c, cv).tinta;
  return TEMA[(AE_MOTOR[aeMotor(c)] || AE_MOTOR.gr).tinta];
}
function aeFondo(c, t, cv) {
  if (!aeMotor(c) && t) return aeColorClip(t, c, cv).fondo;
  const f = (AE_MOTOR[aeMotor(c)] || AE_MOTOR.gr).fondo;
  // --pantalla es un trío «r,g,b» (los analizadores le ponen su opacidad)
  return f === 'pantalla' ? `rgb(${TEMA.pantalla})` : TEMA[f];
}
/* La capa: un lienzo fuera del documento del tamaño del editor, reutilizado. */
let AE_CAPA = null;
function aeCapa(cv, w, h) {
  if (!AE_CAPA) AE_CAPA = document.createElement('canvas');
  const L = AE_CAPA;
  if (L.width !== cv.width || L.height !== cv.height) { L.width = cv.width; L.height = cv.height; }
  const g = L.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, L.width, L.height);
  g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  return g;
}
/* El punteado de Granular: un mosaico de 48 px con puntos al azar (siempre los
   mismos), uno por cada tamaño de punto. */
const AE_GRANO = {};
function aeGrano(g, pt) {
  if (!AE_GRANO[pt]) {
    const L = 48, m = document.createElement('canvas'); m.width = m.height = L;
    const q = m.getContext('2d'); q.fillStyle = '#000';
    let x = 12345;
    const azar = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let y = 0; y < L; y += pt) for (let k = 0; k < L; k += pt) if (azar() < .32) q.fillRect(k, y, pt, pt);
    AE_GRANO[pt] = m;
  }
  return g.createPattern(AE_GRANO[pt], 'repeat');
}
/* S950: la onda en celdas de la matriz. Cada celda junta las columnas que
   caen en ella (su mínimo y su máximo) y llega hasta la de antes, para que la
   onda no se rompa en puntos sueltos cuando se mira de cerca. */
function aeS950(gw, I) {
  const { w, h, mid, step, n, vMin, vMax } = I, cw = AE_S950_CELDA, lado = cw - 1;
  const filas = Math.floor(h / cw), esc = (I.semi || mid) * .9;
  const fila = y => clamp(Math.round(y / cw), 0, filas - 1);
  // los puntos apagados: un mosaico de una celda
  if (!AE_LCD) { AE_LCD = document.createElement('canvas'); AE_LCD.width = AE_LCD.height = cw * 4; }
  { const q = AE_LCD.getContext('2d'), k = AE_LCD.width / cw;
    q.clearRect(0, 0, AE_LCD.width, AE_LCD.height); q.fillStyle = TEMA.lcd;
    q.fillRect(0, 0, (cw - 1) * k, (cw - 1) * k);
    const pat = gw.createPattern(AE_LCD, 'repeat'); pat.setTransform(new DOMMatrix().scale(1 / k));
    gw.fillStyle = pat; gw.globalAlpha = .08; gw.fillRect(0, 0, w, filas * cw); }
  gw.globalAlpha = 1;
  gw.fillStyle = TEMA.lcd;
  let ant = null;
  for (let x = 0; x * cw < w; x++) {
    const i0 = Math.floor(x * cw / step), i1 = Math.min(n, Math.ceil((x + 1) * cw / step));
    if (i0 >= n) break;
    let mn = Infinity, mx = -Infinity;
    for (let i = i0; i < Math.max(i1, i0 + 1); i++) { if (vMin[i] < mn) mn = vMin[i]; if (vMax[i] > mx) mx = vMax[i]; }
    let a = fila(mid - mx * esc), b = fila(mid - mn * esc);
    if (ant) { a = Math.min(a, ant[1]); b = Math.max(b, ant[0]); }
    ant = [fila(mid - mx * esc), fila(mid - mn * esc)];
    if (a > b) { const t = a; a = b; b = t; }
    for (let y = a; y <= b; y++) gw.fillRect(x * cw, y * cw, lado, lado);
  }
}
/* La textura de cada motor, recortada a la onda de la capa. Devuelve lo que va
   ENCIMA, en el lienzo del editor: las x de los golpes de Percusivo. */
function aeTextura(gw, mot, I) {
  const { w, h, mid, step, n, vMin, vMax, colS, c, dpx } = I, semi = I.semi || mid;
  if (!mot || mot === 's950' || !n) return null;
  gw.save();
  gw.globalCompositeOperation = 'destination-out';
  gw.fillStyle = '#000'; gw.strokeStyle = '#000';
  const raya = Math.max(dpx, 1);
  if (mot === 'gr') {
    /* Grano: la onda punteada, con el punto del tamaño del grano (de 1 px con
       granos de 1024 o menos a 3 px con los de 8192). El punteado es fijo en la
       pantalla, como el grano de una película. */
    const gr = c.wp?.grain || 2048, pt = gr <= 1024 ? 1 : gr <= 4096 ? 2 : 3;
    gw.globalAlpha = .6;
    gw.fillStyle = aeGrano(gw, pt);
    gw.fillRect(0, 0, w, h);
  } else if (mot === 'pv') {
    /* Bandas anchas: 3 px de onda y 2 de hueco. */
    gw.globalAlpha = .6;
    for (let d = 2.5; d < semi; d += 5) { gw.fillRect(0, mid - d - 1, w, 2); gw.fillRect(0, mid + d - 1, w, 2); }
  } else if (mot === 'pv2') {
    /* Dentro, filas cada 3 px (la FFT de 4096, fina en frecuencia); fuera,
       columnas cada 3 px (la de 1024, fina en tiempo). El borde, a media
       altura de la onda en cada columna. */
    const esc = semi * .9, sp = Math.max(1, Math.round(1 / step));   // un punto por px de CSS
    const zona = () => { gw.beginPath();
      const y = (i, v) => mid - v * esc * .5;
      gw.moveTo(0, y(0, vMax[0]));
      for (let i = sp; i < n; i += sp) gw.lineTo(i * step, y(i, vMax[i]));
      for (let i = Math.floor((n - 1) / sp) * sp; i >= 0; i -= sp) gw.lineTo(i * step, y(i, vMin[i]));
      gw.closePath(); };
    gw.globalAlpha = .55;
    gw.save(); zona(); gw.clip();
    for (let d = 1.5; d < semi; d += 3) { gw.fillRect(0, mid - d - raya / 2, w, raya); gw.fillRect(0, mid + d - raya / 2, w, raya); }
    gw.restore();
    for (let x = 1; x < w; x += 3) {
      const i = Math.min(n - 1, Math.round(x / step)), a = vMax[i] * esc, b = -vMin[i] * esc;
      if (a > 0) gw.fillRect(x, mid - a, raya, a / 2);
      if (b > 0) gw.fillRect(x, mid + b / 2, raya, b / 2);
    }
  } else if (mot === 'vn') {
    /* Surcos: líneas paralelas al borde de arriba y al de abajo, cada 2,5 px
       hacia dentro, que se cortan donde llegarían al centro. */
    const esc = semi * .9, R = Math.max(2, Math.round(8 / step));
    /* La envolvente, suavizada: siguiendo cada columna los surcos temblarían
       con la onda y se leerían como ruido, no como vueltas de un disco. */
    const env = lado => { const e = new Float32Array(n); let sum = 0;
      const v = i => lado > 0 ? Math.max(0, vMax[i]) : Math.max(0, -vMin[i]);
      for (let i = 0; i < Math.min(n, R); i++) sum += v(i);
      for (let i = 0; i < n; i++) { if (i + R < n) sum += v(i + R); if (i - R - 1 >= 0) sum -= v(i - R - 1);
        e[i] = sum / (Math.min(n - 1, i + R) - Math.max(0, i - R) + 1); }
      return e; };
    /* Por rectángulos y no por trazos: catorce trazos por lado costaban 30 ms
       con un audio largo en una pantalla retina; así, unos pocos. */
    const sp = Math.max(1, Math.round(2 / step)), an = sp * step;  // un trozo cada 2 px de CSS
    gw.globalAlpha = .5;
    for (const lado of [1, -1]) { const E = env(lado);
      for (let i = 0; i < n; i += sp) { const v = E[i] * esc;
        for (let d = 2.5; v - d > 1; d += 2.5) gw.fillRect(i * step, mid - lado * (v - d) - raya / 2, an, raya); } }
  } else if (mot === 'pc') {
    /* Un trozo por golpe: uno sí y otro no, más tenue; la raya del golpe va
       encima, en el lienzo del editor. Los golpes son los mismos que usa el
       motor (`pcGolpes`); de un audio del disco llegan después, y entonces
       se repinta. */
    const G = pcGolpes(c);
    if (G && G.length) {
      const trozo = s => { let lo = 0, hi = G.length; while (lo < hi) { const m = (lo + hi) >> 1; if (G[m] <= s) lo = m + 1; else hi = m; } return lo; };
      gw.globalAlpha = .35;
      let i0 = 0, t0 = trozo(colS[0]);
      const marcas = [];
      for (let i = 1; i <= n; i++) {
        const t = i < n ? trozo(colS[i]) : -1;
        if (t !== t0) {
          if (t0 % 2) gw.fillRect(i0 * step, 0, (i - i0) * step, h);
          if (i < n) marcas.push(i * step);
          i0 = i; t0 = t;
        }
      }
      gw.restore();
      return marcas;
    }
  }
  gw.restore();
  return null;
}
function renderAE() {
  acAEInit(); acRenderAE();              // el carril del clip, antes: cambia el alto de la onda
  const sc = selClip(), cv = $('#aeCv');
  const w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio;
  const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);
  if (!sc || !clipsDeAudio(sc.t)) { $('#aeInfo').textContent = T('Selecciona un clip de audio'); $('#aeExtra').innerHTML = ''; $('#aeMarc').innerHTML = ''; return; }
  const c = sc.c, pk = PEAKS.get(c.bufId), gk = dbToGain(c.gain || 0);
  if ($('#warpSel').value !== (c.algo || 'gr')) $('#warpSel').value = c.algo || 'gr';
  $('#aeWarpOn').classList.toggle('on', !!c.warp);
  /* Con Vinilo la transposición no se aplica: el tono es el de la velocidad. */
  { const vn = !!c.warp && c.algo === 'vn', tr = $('#aeTr');
    if (tr.disabled !== vn) { tr.disabled = vn; tr.title = vn ? T('Con el motor Vinilo el tono lo pone el tempo: la transposición no se aplica') : ''; } }
  $('#aeBpm').value = (c.clipBpm || 120).toFixed(2);
  $('#aeComp').value = c.comp ? String(c.comp) : '';
  $('#aeTr').value = c.transpose || 0; $('#aeGain').value = (c.gain || 0).toFixed(1);
  $('#aeLoop').classList.toggle('on', !!c.loop);
  bucCamposPintar('ae', c, sc.t);
  $('#aeAuto').classList.toggle('on', V.autoFade);
  $('#aeAnti').classList.toggle('on', c.anticlic !== false);
  $('#aeFin').value = Math.round(aeFundidoMs(sc, 'fin'));
  $('#aeFout').value = Math.round(aeFundidoMs(sc, 'fout'));
  aeExtras(c);
  engancharLienzoAE();
  if (!pk) return;
  const buf = BUFFERS.get(c.bufId);
  const speed = c.warp ? P.bpm / (c.clipBpm || P.bpm) : 1;
  /* La onda vive en la franja LIBRE, entre las de arriba (regla, corchete e
     inicio: `AE_ARRIBA`) y la de deslizar (`AE_SLIP`): `mid` es su centro y
     `semi` su media altura. Con el centro en h/2 —como estaba— las franjas de
     arriba, tres veces más altas que la de abajo, tapaban la cresta de un
     audio fuerte: normalizado se veía recortado por arriba y no por abajo. */
  const semi = (h - AE_SLIP - AE_ARRIBA) / 2, mid = AE_ARRIBA + semi;
  const mot = aeMotor(c);                 // el motor de Flux, o null sin flux
  g.fillStyle = aeFondo(c, sc.t, cv); g.fillRect(0, 0, w, h);
  /* La rejilla va DEBAJO de la onda: se dibuja antes, y la onda la tapa donde
     hay señal. Al revés —que es como estaba— las rayas cruzaban por encima y
     ensuciaban justo lo que hay que mirar para cuadrar un transitorio. */
  dibujarRejillaAE(g, c, w, h);
  /* Cada motor, su tinta (EDITOR DE AUDIO · el color y el dibujo de cada
     motor de Flux). La onda va a una capa aparte: `gw`. */
  const tinta = aeTinta(c, sc.t, cv);
  const gw = aeCapa(cv, w, h);
  gw.fillStyle = tinta; gw.strokeStyle = tinta;
  /* El paso de dibujo es un píxel de PANTALLA, no uno de CSS. El lienzo se
     escala por `devicePixelRatio` y este bucle iba de uno en uno sobre las
     coordenadas ya escaladas, así que en una pantalla retina la onda se pintaba
     a la mitad de la resolución que el propio lienzo tenía. Cambiar el paso es
     todo lo que hace falta para doblar el detalle en un portátil moderno. */
  const dpx = 1 / (window.devicePixelRatio || 1);
  const step = dpx;
  /* El dominio es EL EJE, no una vuelta: aquí se dibuja el archivo entero y
     los marcadores de la cola tienen que caer donde les toca. El motor sigue
     usando `bucCont`, que es lo que de verdad suena — son dos cosas y esto es
     el dibujo. */
  const repB = aeLargo(c);
  const V0 = aeVista(c);
  /* Del disco no hay muestras aquí: el dibujo se queda en el nivel fino de la
     pirámide (CLIPS DEL DISCO). */
  const ch1 = buf.disco ? null : buf.getChannelData(0);
  const ch2 = buf.disco ? null : buf.numberOfChannels > 1 ? buf.getChannelData(1) : ch1;
  /* …salvo con el zoom por debajo de ese nivel: entonces se leen del disco
     las muestras que se ven (`clipDiscoVentana`), y mientras llegan, la onda. */
  let VD = null;
  if (buf.disco) {
    const sA = warpSrcEn(c, aeBdeX(0, c, w), repB, speed), sB = warpSrcEn(c, aeBdeX(w, c, w), repB, speed);
    const N0 = Math.floor(Math.min(sA, sB) * pk.sr), N1 = Math.ceil(Math.max(sA, sB) * pk.sr);
    if ((N1 - N0) * step / Math.max(1, w) <= pk.step) VD = clipDiscoVentana(c.bufId, buf, N0, N1);
  }
  const fL = ch1 || (VD && VD.L), fR = ch2 || (VD && VD.R), fA = ch1 ? 0 : VD ? VD.a : 0;
  const nCol = Math.ceil(w / step) + 1;
  const vMin = new Float32Array(nCol), vMax = new Float32Array(nCol);
  const vUna = new Float32Array(nCol);      // la muestra suelta, si sólo hay una
  const colS = new Float64Array(nCol);      // el segundo de la fuente de cada columna
  // la RMS y el agudo de cada columna, sólo si el ESTILO DE ONDAS los dibuja
  const conEx = ondaConEnergia() && !!pk.ex;
  const vRm = conEx ? new Float32Array(nCol) : null, vBr = conEx ? new Float32Array(nCol) : null;
  let porColMin = Infinity;
  let col = 0;
  for (let x = 0; x < w; x += step, col++) {
    const bA = aeBdeX(x, c, w);
    /* LINEAL, sin doblar. El eje del editor es el material del archivo, así
       que la columna `x` enseña el pulso `x` del archivo y no el pulso del
       clip mapeado sobre el contenido. Doblar aquí es lo que pintaba la misma
       onda una vez por vuelta y dejaba el corchete marcando sólo la primera. */
    const bR = bA;
    const s0 = warpSrcEn(c, bR, repB, speed);
    const s1 = warpSrcEn(c, Math.min(repB, bR + Math.max(1e-9, (V0.b - V0.a) / w * step)), repB, speed);
    const n0 = Math.floor(s0 * pk.sr), n1 = Math.max(n0 + 1, Math.ceil(s1 * pk.sr));
    const porCol = n1 - n0;
    if (porCol < porColMin) porColMin = porCol;
    colS[col] = s0;
    let mn = 0, mx = 0, una = 0, se = 0, sd = 0, cn = 0;
    if (porCol <= pk.step && fL && (ch1 || (n0 >= fA && n1 <= fA + fL.length))) {
      /* Por debajo del paso más fino de la pirámide, la pirámide ya no tiene
         nada que contar: se leen las MUESTRAS. Es lo que separa «la onda tiene
         más detalle» de «la onda está más estirada». */
      const a = Math.max(0, n0), b2 = Math.min(fA + fL.length, n1);
      let ant = a - 1 >= fA ? (fL[a - 1 - fA] + fR[a - 1 - fA]) * 0.5 : a < b2 ? (fL[a - fA] + fR[a - fA]) * 0.5 : 0;
      for (let k = a; k < b2; k++) {
        const v = (fL[k - fA] + fR[k - fA]) * 0.5;
        if (v < mn) mn = v; if (v > mx) mx = v;
        if (conEx) { const dv = v - ant; se += v * v; sd += dv * dv; ant = v; cn++; }
      }
      una = a < b2 ? (fL[a - fA] + fR[a - fA]) * 0.5 : 0;
    } else {
      /* La pirámide pasó a ser POR CANAL el 17-sep-2026 —cuatro valores por
         cubo en estéreo, dos en mono— y esto seguía leyéndola con paso de dos.
         El efecto no era un detalle: con un archivo estéreo, el índice avanzaba
         a la mitad de velocidad y alternaba izquierda y derecha, así que el
         editor dibujaba la PRIMERA MITAD del clip estirada al doble sobre todo
         el ancho. Medido: un archivo que calla en su segunda mitad se dibujaba
         lleno de punta a punta. Sólo pasaba de LEJOS: de cerca el dibujo lee
         las muestras y ese camino no cambió, que es por lo que no saltó a la
         vista. El editor enseña UNA onda, así que los canales se promedian. */
      const L = pk.nivel(porCol), nc = L.ch || 1;
      const i0 = Math.floor(n0 / L.step), i1 = Math.max(i0 + 1, Math.ceil(n1 / L.step));
      for (let i = i0; i < i1; i++) {
        if (i < 0 || (i * nc + nc - 1) * 2 + 1 >= L.pk.length) continue;
        let bmn = 0, bmx = 0;
        for (let ch = 0; ch < nc; ch++) { const q = (i * nc + ch) * 2; bmn += L.pk[q]; bmx += L.pk[q + 1];
          if (conEx) { se += L.ex[q] / nc; sd += L.ex[q + 1] / nc; } }
        if (conEx) cn++;
        bmn /= nc; bmx /= nc;
        if (bmn < mn) mn = bmn;
        if (bmx > mx) mx = bmx;
      }
      una = (mn + mx) * 0.5;
    }
    /* La ganancia del clip, como en el arreglo (ver drawClipWave). Sin
       tope: aquí la onda ocupa el lienzo entero y lo que se pasa lo tapan la
       regla y la banda de abajo, que se pintan encima. */
    vMin[col] = mn * gk; vMax[col] = mx * gk; vUna[col] = una * gk;
    if (conEx) { vRm[col] = Math.sqrt(cn ? se / cn : 0) * gk; vBr[col] = ondaBrillo(se, sd, pk.sr); }
  }
  const nCols = col;
  if (mot === 's950') {
    /* El S950, como un LCD de sampler: pixelado con cualquier estilo y zoom. */
    aeS950(gw, { w, h, mid, semi, step, n: nCols, vMin, vMax });
  } else if (porColMin < 2) {
    /* Con menos de dos muestras por columna, min y max son la misma muestra y
       pintar barras desde el centro da un peine, no una onda. A esa distancia
       lo que se espera ver es la LÍNEA que une las muestras, como en cualquier
       editor de audio. */
    gw.lineWidth = Math.max(1, 1.2 * dpx);
    gw.lineJoin = 'round';
    gw.beginPath();
    for (let i = 0; i < nCols; i++) {
      const x = i * step, y = mid - vUna[i] * semi * .9;
      if (i === 0) gw.moveTo(x, y); else gw.lineTo(x, y);
    }
    gw.stroke();
    gw.lineWidth = 1;
  } else {
    /* El pintor del ESTILO DE ONDAS. Muy de cerca, la línea de arriba sale
       con cualquiera: a esa distancia lo que se mira son las muestras. */
    ondaPintar(gw, { n: nCols, ok: null, mn: [vMin], mx: [vMax], rm: conEx ? [vRm] : null, br: conEx ? [vBr] : null }, {
      n: nCols, x: i => i * step, w: step, nc: 1, dpx, q: 0,
      carril: () => [mid, semi * .9],
      rect: () => [h - AE_SLIP, (h - AE_SLIP - AE_ARRIBA) * .94, 1],
      col: tinta, lin: tinta, linA: 1, esp: [tinta, 1, .3]
    });
  }
  /* La textura del motor, recortada a la onda, y la capa sobre el editor. */
  /* Muy de cerca la onda es una línea: una textura encima la rompería en
     trozos. Ahí sólo quedan los trozos de Percusivo (y el S950, que es otro
     dibujo). */
  const encima = aeTextura(gw, porColMin < 2 && mot !== 'pc' ? null : mot, { w, h, mid, semi, step, n: nCols, vMin, vMax, colS, c, dpx });
  g.drawImage(gw.canvas, 0, 0, w, h);
  if (encima) {
    g.save(); g.fillStyle = TEMA[AE_MOTOR.pc.tinta]; g.globalAlpha = .8;
    for (const x of encima) g.fillRect(Math.round(x / dpx) * dpx, 0, Math.max(dpx, 1), h);
    g.restore();
  }
  dibujarFadesAE(g, c, w, h);
  if (bucEn(c)) {
    g.strokeStyle = TEMA.glowMaxc;
    bucPases(c).slice(1).forEach(pz => {
      const px = aeXdeB(pz.b0, c, w);
      if (px < -1 || px > w + 1) return;
      g.beginPath(); g.moveTo(px + .5, 0); g.lineTo(px + .5, h); g.stroke();
    });
  }
  dibujarMarcas(g, c, w, h, repB);
  dibujarAdornosAE(g, c, w, h);
  const reps = bucPases(c).length;
  const VIS = aeVista(c);
  const zoom = aeLargo(c) / Math.max(1e-6, VIS.b - VIS.a);
  $('#aeInfo').textContent = `${buf.duration.toFixed(2)}s · ${buf.sampleRate} Hz · ${buf.numberOfChannels}ch · x${speed.toFixed(3)}`
    + (reps > 1 ? ' · ' + reps + ' repeticiones' : '')
    + (zoom > 1.01 ? ' · zoom ×' + zoom.toFixed(1) : '')
    + (AE.selA != null ? ' · sel ' + (AE.selB - AE.selA).toFixed(2) + ' pulsos' : '')
    + clipDiscoPie(c, buf, sc.t);                 // CLIPS DEL DISCO: de dónde se lee
  $('#aeInfo').title = $('#aeInfo').textContent;  // entera en su nota, si no cabe (POR GRUPOS)
}

/* ---- rejilla de compases, pulsos y subdivisión ----
   Antes había UNA raya por compás, en `tinte-amber`, o sea prácticamente
   invisible y encima dibujada por delante de la onda. Para cuadrar un
   marcador de warp con un pulso eso no sirve de nada.
   Ahora son tres capas de menos a más contraste —subdivisión, pulso y
   compás—, cada una dibujada SÓLO si sus líneas quedan a más de siete
   píxeles: sin ese filtro, una vista alejada se convierte en una pared de
   rayas que tapa la onda entera. Y el compás se agrupa de dos en dos, de
   cuatro en cuatro… hasta que quepa, en vez de desaparecer.
   La subdivisión es la REJILLA del proyecto, la misma con la que encaja todo
   lo demás, así que cambiarla arriba cambia lo que se ve aquí.
   Las tres capas son la MISMA tinta (n7) a tres transparencias, no tres tonos
   distintos de la escala neutra. Con n2/n4/n5 —los del piano roll— la jerarquía
   se medía al revés en el tema oscuro y en el claro: aquí el fondo lleva el
   tinte ámbar y los grises fríos de la escala caen a un lado y a otro de él, de
   modo que la capa del medio salía MENOS marcada que la de subdivisión
   (ΔE 13,5 frente a 13,2 en oscuro; 11,8 frente a 11,5 en claro). Una tinta y
   tres alfas garantizan el orden sea cual sea el fondo.
   Las alfas están ajustadas para que la escalera mida lo mismo que la del piano
   roll —ΔE 3,9 / 14,3 / 22,1 en oscuro— y no otra cosa. Medido sobre el lienzo:
   3,9 / 14,6 / 25,7 en oscuro, 4,7 / 16,3 / 29,0 en medio y 4,7 / 16,9 / 32,0 en
   claro. Ojo al medirlo: las capas se PISAN —en un compás se dibujan las tres—,
   así que la alfa efectiva del compás no es 0,52 sino 0,71. Que la rejilla pese
   igual en los dos editores no es estética: es que el ojo aprende una sola vez
   qué raya es un compás. */
const AE_GRID_MIN = 7;
const AE_GRID_ALFA = [0.10, 0.32, 0.52];            // subdivisión · pulso · compás
function dibujarRejillaAE(g, c, w, h) {
  const v = aeVista(c);
  const ppp = w / Math.max(1e-6, v.b - v.a);        // píxeles por pulso
  const compas = Math.max(1, P.sigN);
  const capas = [];
  const sub = V.snap;
  if (sub > 0 && sub < 1 && sub * ppp >= AE_GRID_MIN) capas.push([sub, AE_GRID_ALFA[0]]);
  if (ppp >= AE_GRID_MIN) capas.push([1, AE_GRID_ALFA[1]]);
  let paso = compas;
  while (paso * ppp < AE_GRID_MIN * 3 && paso < 4096) paso *= 2;
  capas.push([paso, AE_GRID_ALFA[2]]);

  g.lineWidth = 1;
  g.strokeStyle = TEMA.n7;
  capas.forEach(([p2, alfa]) => {
    g.globalAlpha = alfa;
    g.beginPath();
    const k0 = Math.floor(v.a / p2), k1 = Math.ceil(v.b / p2);
    for (let k = k0; k <= k1; k++) {
      const b = k * p2;
      if (b < -1e-9 || b > aeLargo(c) + 1e-9) continue;
      const x = Math.round(aeXdeB(b, c, w)) + 0.5;
      g.moveTo(x, 0); g.lineTo(x, h);
    }
    g.stroke();
  });
  g.globalAlpha = 1;
  /* El número va CONTADO DESDE EL CLIP y no desde el arreglo: lo que se cuadra
     aquí es el compás 1 del bucle, no en qué punto del tema cae. Y sólo cuando
     hay sitio de sobra, que si no son manchas. */
  if (paso * ppp >= 34) {
    /* n6 sobre el tinte ámbar da 1,63 de contraste en oscuro: para un número de
       ocho píxeles eso es no ponerlo. n7 sube a 3,2 · 3,7 · 4,7 en los tres. */
    g.fillStyle = TEMA.n7;
    g.font = '600 8px ' + TEMA.mono;
    const k0 = Math.floor(v.a / paso), k1 = Math.ceil(v.b / paso);
    for (let k = k0; k <= k1; k++) {
      const b = k * paso;
      if (b < -1e-9 || b > aeLargo(c) + 1e-9) continue;
      g.fillText(String(Math.round(b / compas) + 1), Math.round(aeXdeB(b, c, w)) + 3, AE_REGLA + 9);
    }
  }
}

/* Fundidos, dibujados en coordenadas de la vista */
function dibujarFadesAE(g, c, w, h) {
  const L = aeLargo(c);
  /* El de entrada empieza donde empieza a sonar el clip (`bucIni`). */
  const px = b => aeXdeB(b, c, w), x0 = px(bucIni(c)), xL = px(L);
  if (c.fin > 0.001) {
    const x = px(bucIni(c) + c.fin);
    g.fillStyle = TEMA.sombra2; g.beginPath();
    g.moveTo(x0, 0); g.lineTo(x, 0); g.lineTo(x0, h); g.closePath(); g.fill();
    g.strokeStyle = TEMA.glowMaxc; g.beginPath(); g.moveTo(x0, h); g.lineTo(x, 0); g.stroke();
  }
  if (c.fout > 0.001) {
    const x = px(L - c.fout);
    g.fillStyle = TEMA.sombra2; g.beginPath();
    g.moveTo(xL, 0); g.lineTo(x, 0); g.lineTo(xL, h); g.closePath(); g.fill();
    g.strokeStyle = TEMA.glowMaxc; g.beginPath(); g.moveTo(x, 0); g.lineTo(xL, h); g.stroke();
  }
}

/* Regla, tiradores, selección y cursor: lo que hace clicable el editor.
   Las zonas están dibujadas a propósito —una franja arriba y otra abajo— para
   que se vea dónde actúa cada gesto sin tener que descubrirlo probando. */
/* `AE_BUC` es la franja del CORCHETE del bucle, entre la regla y los
   tiradores de fundido. No cabe dentro de la regla: ahí ya vive el gesto de
   oír y seleccionar, y dos gestos en la misma banda es un gesto que se pierde.
   Todo lo que va debajo se baja `AE_BUC` píxeles, tiradores incluidos. */
/* `AE_INI` es la franja del INICIO DE REPRODUCCIÓN (31-oct-2026), debajo de
   la del corchete: el banderín de dónde empieza a sonar el clip. Va en su
   propia franja por lo mismo que el corchete: con el inicio en el principio
   del bucle —lo de fábrica— los dos tiradores caerían en el mismo píxel. */
const AE_REGLA = 14, AE_SLIP = 12, AE_TIRA = 11, AE_BUC = 12, AE_ASA = 7, AE_INI = 10;
/* Donde empieza lo de debajo de las franjas de arriba: tiradores y onda. */
const AE_ARRIBA = AE_REGLA + AE_BUC + AE_INI;
/* El corchete vive en pulsos del CLIP, y ahí coincide con el PRIMER pase: el
   bucle empieza en `loopA` y acaba una vuelta después. Lo que se ve es
   exactamente lo que se repite. */
function aeBucRango(c) { return { a: bucA(c), b: bucA(c) + bucLen(c) }; }
function dibujarAdornosAE(g, c, w, h) {
  // franja superior: regla y selección
  g.fillStyle = TEMA.sombra2; g.fillRect(0, 0, w, AE_REGLA);
  if (AE.selA != null && AE.selB != null && AE.selB > AE.selA) {
    const x1 = aeXdeB(AE.selA, c, w), x2 = aeXdeB(AE.selB, c, w);
    g.fillStyle = TEMA.tinteCyan; g.fillRect(x1, 0, Math.max(1, x2 - x1), h);
    g.strokeStyle = TEMA.cyan;
    g.beginPath(); g.moveTo(x1 + .5, 0); g.lineTo(x1 + .5, h); g.moveTo(x2 + .5, 0); g.lineTo(x2 + .5, h); g.stroke();
  }
  // franja del bucle
  g.fillStyle = TEMA.sombra1; g.fillRect(0, AE_REGLA, w, AE_BUC);
  if (bucEn(c)) {
    const R = aeBucRango(c);
    const x1 = aeXdeB(R.a, c, w), x2 = aeXdeB(R.b, c, w);
    g.fillStyle = TEMA.tinteCyan;
    g.beginPath(); rrPath(g, x1, AE_REGLA, Math.max(2, x2 - x1), AE_BUC, BARRA_R); g.fill();
    g.save(); g.clip();                                    // asas y filete siguen la curva
    g.fillStyle = TEMA.cyan;
    g.fillRect(x1, AE_REGLA, AE_ASA, AE_BUC);
    g.fillRect(x2 - AE_ASA, AE_REGLA, AE_ASA, AE_BUC);
    g.fillRect(x1, AE_REGLA, Math.max(2, x2 - x1), 2);
    g.restore();
    /* Los dos extremos bajan hasta la onda: un corchete que se queda en su
       franja no dice sobre QUÉ transitorio cae, que es lo único que se mira
       al cuadrar un bucle. */
    g.strokeStyle = TEMA.cyan;
    [x1, x2].forEach(px => { g.beginPath(); g.moveTo(px + .5, AE_REGLA); g.lineTo(px + .5, h - AE_SLIP); g.stroke(); });
    /* La entrada —lo que va delante del bucle y suena una sola vez— se
       atenúa: se sigue viendo, pero se lee como lo que es. */
    const yT = AE_ARRIBA, hT = h - AE_SLIP - AE_ARRIBA;
    /* Con el INICIO: lo de delante de él no suena nunca y se atenúa como la
       cola; lo que va del inicio al bucle es la entrada, una vez. Con el
       inicio dentro del bucle no hay entrada. */
    const I = bucIni(c), xI = aeXdeB(I, c, w), xN = Math.min(xI, x1);
    if (xN > 0) { g.fillStyle = TEMA.sombra2; g.fillRect(0, yT, xN, hT); g.fillStyle = TEMA.sombra1; g.fillRect(0, yT, xN, hT); }
    if (R.a > I + 1e-6) { g.fillStyle = TEMA.sombra2; g.fillRect(Math.max(0, xI), yT, Math.max(0, x1 - Math.max(0, xI)), hT); }
    /* Y LA COLA: lo que queda detrás del final del bucle no suena NUNCA. Se
       atenúa el doble que la entrada, porque es menos —una suena una vez y la
       otra ninguna— y porque es lo que contesta a la pregunta que trajo todo
       esto: hasta dónde llega el bucle. */
    const xF = aeXdeB(aeLargo(c), c, w);
    if (xF > x2 + 1) {
      g.fillStyle = TEMA.sombra2; g.fillRect(x2, yT, xF - x2, hT);
      g.fillStyle = TEMA.sombra1; g.fillRect(x2, yT, xF - x2, hT);
    }
  } else {
    g.fillStyle = TEMA.inkFaint; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
    g.fillText('bucle apagado — pulsa aquí para encenderlo', 6, AE_REGLA + AE_BUC / 2);
  }
  // franja del INICIO DE REPRODUCCIÓN, debajo de la del corchete
  {
    const y0 = AE_REGLA + AE_BUC;
    g.fillStyle = TEMA.sombra2; g.fillRect(0, y0, w, AE_INI);
    if (bucEn(c)) {
      const xi = aeXdeB(bucIni(c), c, w);
      g.fillStyle = TEMA.ink;
      g.beginPath(); g.moveTo(xi, y0); g.lineTo(xi + 8, y0 + AE_INI / 2); g.lineTo(xi, y0 + AE_INI); g.closePath(); g.fill();
      g.strokeStyle = TEMA.ink; g.setLineDash([2, 2]);
      g.beginPath(); g.moveTo(xi + .5, y0); g.lineTo(xi + .5, h - AE_SLIP); g.stroke();
      g.setLineDash([]);
      if (xi < w - 160) {
        g.fillStyle = TEMA.inkFaint; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
        g.fillText(T('inicio: arrastra para elegir dónde empieza a sonar'), Math.max(6, xi + 12), y0 + AE_INI / 2);
      }
    } else {
      g.fillStyle = TEMA.inkFaint; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
      g.fillText(T('inicio de reproducción: con el bucle puesto'), 6, y0 + AE_INI / 2);
    }
    g.textBaseline = 'alphabetic';
  }
  // franja inferior: deslizar el contenido
  g.fillStyle = TEMA.sombra1; g.fillRect(0, h - AE_SLIP, w, AE_SLIP);
  g.fillStyle = TEMA.inkFaint; g.font = '8px ' + TEMA.mono; g.textBaseline = 'middle';
  g.fillText('◄ deslizar contenido ►', 6, h - AE_SLIP / 2);
  g.fillText('regla: clic para oír · arrastra para seleccionar', 6, AE_REGLA / 2);
  g.textBaseline = 'alphabetic';
  // tiradores de fundido, en las esquinas de arriba
  const tir = (x, dentro) => {
    g.fillStyle = TEMA.glowMaxc;
    g.fillRect(dentro ? x : x - AE_TIRA, AE_ARRIBA + 1, AE_TIRA, AE_TIRA);
  };
  tir(aeXdeB(bucIni(c) + (c.fin > 0.001 ? c.fin : 0), c, w), true);
  tir(aeXdeB(c.fout > 0.001 ? aeLargo(c) - c.fout : aeLargo(c), c, w), false);
  // cursor
  if (AE.cur != null) {
    const x = aeXdeB(AE.cur, c, w);
    if (x >= -1 && x <= w + 1) {
      g.strokeStyle = TEMA.maxc; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke(); g.lineWidth = 1;
    }
  }
}
/* Marcadores dibujados sobre la onda: una línea con su banderín arriba, y UNO
   POR MARCADOR. Salían una vez por vuelta del bucle, con el banderín sólo en
   la primera y las demás atenuadas, porque el eje era el clip desplegado; con
   el eje en el material cada marcador tiene un solo sitio donde caer. Con él
   se va el séptimo bucle de repeticiones del archivo. */
function dibujarMarcas(g, c, w, h, repB) {
  const m = c.marks;
  if (!c.warp || !m || !m.length) return;
  const L = aeLargo(c);
  for (let k = 0; k < m.length; k++) {
    if (m[k].b < -1e-9) continue;
    if (m[k].b > L + 1e-6) break;
    const x = Math.round(aeXdeB(m[k].b, c, w)) + 0.5;
    if (x < -1 || x > w + 1) continue;
    g.strokeStyle = TEMA.amber;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    g.fillStyle = TEMA.amber;
    g.beginPath(); g.moveTo(x - 0.5, 0); g.lineTo(x + 8, 0); g.lineTo(x - 0.5, 8); g.closePath(); g.fill();
  }
}

/* Edición en el lienzo: clic añade, arrastrar mueve, Alt borra.
   Mover un marcador cambia el PULSO al que va atado ese instante de la fuente,
   que es lo que estira o comprime los tramos vecinos. */
function engancharLienzoAE() {
  const cv = $('#aeCv');
  if (!cv || cv._enganchado) return;
  cv._enganchado = true;
  const cerca = (c, w, x) => {
    const m = c.marks || [];
    let mejor = -1, dist = 7;
    for (let k = 0; k < m.length; k++) {
      const px = aeXdeB(m[k].b, c, w);
      const d = Math.abs(px - x);
      if (d < dist) { dist = d; mejor = k; }
    }
    return mejor;
  };
  /* Zoom y desplazamiento de la vista. Con ⌘/Ctrl la rueda hace zoom en torno
     al puntero; sin modificador, desplaza. */
  cv.addEventListener('wheel', e => {
    const sc = selClip(); if (!sc || !clipsDeAudio(sc.t)) return;
    e.preventDefault();
    const c = sc.c, r = cv.getBoundingClientRect(), w = r.width;
    const V = aeVista(c), largo = V.b - V.a;
    if (e.ctrlKey || e.metaKey) {
      const centro = aeBdeX(e.clientX - r.left, c, w);
      const f = Math.exp(e.deltaY * 0.0016);
      const L = aeLargo(c);
      const nuevo = clamp(largo * f, Math.max(0.02, L / 400), L);
      AE.a = clamp(centro - (centro - V.a) * (nuevo / largo), 0, L - nuevo);
      AE.b = AE.a + nuevo;
    } else {
      const d = (e.deltaX || e.deltaY) / w * largo;
      AE.a = clamp(V.a + d, 0, aeLargo(c) - largo); AE.b = AE.a + largo;
    }
    renderAE();
  }, { passive: false });

  cv.onpointerdown = e => {
    const sc = selClip(); if (!sc || !clipsDeAudio(sc.t)) return;
    const c = sc.c;
    const r = cv.getBoundingClientRect(), w = r.width, h = r.height;
    const x = e.clientX - r.left, y = e.clientY - r.top;

    /* --- la franja del bucle: el corchete --- */
    if (y >= AE_REGLA && y < AE_REGLA + AE_BUC) {
      e.preventDefault();
      if (!bucEn(c)) {
        /* Con el bucle apagado, la franja entera es el interruptor. Es la
           única manera de que se descubra: un rótulo que dice «apagado» y no
           se puede pulsar no lo lee nadie. */
        H.push(); c.loop = true;
        if (!c.loopLen || c.loopLen <= 0.01) c.loopLen = Math.max(0.25, naturalLen(c, sc.t) || c.len);
        c.loopA = c.loopA || 0;
        clipsTocados([c.id], [sc.t]); return;
      }
      const R = aeBucRango(c);
      const x1 = aeXdeB(R.a, c, w), x2 = aeXdeB(R.b, c, w);
      const cual = (x >= x1 - 3 && x <= x1 + AE_ASA) ? 'a'
        : (x >= x2 - AE_ASA && x <= x2 + 3) ? 'b' : (x > x1 && x < x2) ? 'mov' : null;
      if (!cual) return;
      H.push();
      const a0 = R.a, l0 = c.loopLen, bx = aeBdeX(x, c, w);
      arrastre(e, {
        umbral: 1,
        onMove: ev => {
          /* Encaja a la rejilla del arreglo, y con ⌥ no encaja: cuadrar un
             bucle al pulso es lo que se quiere el 95 % de las veces, y la
             excepción es un bucle que no empieza en la rejilla —un corte a
             transitorio— que necesita el píxel.
             Se encaja el RESULTADO, no el desplazamiento. Encajando el
             desplazamiento, el error del punto exacto donde se pulsó —que
             nunca cae en la rejilla— se arrastra entero: soltando sobre el
             pulso 2,5 el inicio quedaba en 2,489 y el corchete no encajaba con
             nada. Medido antes de arreglarlo. */
          const mn = V.snap || 0.0625;
          const enc = v => ev.altKey ? v : Math.round(v / mn) * mn;
          const d = aeBdeX(ev.clientX - r.left, c, w) - bx;
          /* El tope es EL MATERIAL y no el clip: en un editor de audio el
             corchete se pone en cualquier punto del archivo, y cuánto dura el
             clip en la línea de tiempo es otra decisión. Se toma antes de
             mover nada, porque `aeLargo` mira el propio bucle. */
          const L = Math.max(aeMaterial(c), a0 + l0);
          if (cual === 'a') {
            const na = clamp(enc(a0 + d), 0, Math.max(0, L - mn));
            c.loopA = na; c.loopLen = clamp(l0 + (a0 - na), mn, Math.max(mn, L - na));
          } else if (cual === 'b') {
            c.loopLen = clamp(enc(a0 + l0 + d) - a0, mn, Math.max(mn, L - a0));
          } else {
            c.loopA = clamp(enc(a0 + d), 0, Math.max(0, L - l0));
          }
          renderAE(); invalidar('lanes');
        },
        onEnd: () => clipsTocados([c.id], [sc.t])
      });
      return;
    }

    /* --- la franja del INICIO: toda ella es el banderín. Pulsar lo pone
       ahí; arrastrar lo mueve. Encaja a la rejilla como el corchete, y con ⌥
       no. Va del principio del material al final del bucle. --- */
    if (y >= AE_REGLA + AE_BUC && y < AE_ARRIBA) {
      e.preventDefault();
      if (!bucEn(c)) { toast(T('El inicio de reproducción va con el bucle puesto: enciéndelo en la franja de arriba')); return; }
      H.push();
      const pon = ev => {
        const mn = V.snap || 0.0625;
        const b = aeBdeX(ev.clientX - r.left, c, w);
        const v = ev.altKey ? b : Math.round(b / mn) * mn;
        c.ini = +clamp(v, 0, Math.max(0, bucA(c) + c.loopLen - mn)).toFixed(9);
        renderAE(); invalidar('lanes');
      };
      pon(e);
      arrastre(e, { umbral: 1, onMove: pon, onEnd: () => clipsTocados([c.id], [sc.t]) });
      return;
    }

    /* --- tiradores de fundido, en las esquinas de arriba --- */
    const xIn = aeXdeB(bucIni(c) + (c.fin > 0.001 ? c.fin : 0), c, w);
    const xOut = aeXdeB(c.fout > 0.001 ? aeLargo(c) - c.fout : aeLargo(c), c, w);
    if (y > AE_ARRIBA && y < AE_ARRIBA + AE_TIRA + 4) {
      const cual = (x >= xIn && x <= xIn + AE_TIRA) ? 'in'
        : (x >= xOut - AE_TIRA && x <= xOut) ? 'out' : null;
      if (cual) {
        e.preventDefault(); H.push();
        arrastre(e, {
          umbral: 1,
          onMove: ev => {
            const L = aeLargo(c);
            const b = clamp(aeBdeX(ev.clientX - r.left, c, w), 0, L);
            if (cual === 'in') { c.fin = clamp(b - bucIni(c), 0, Math.max(0, c.len - (c.fout || 0))); delete c.finA; }
            else { c.fout = clamp(L - b, 0, Math.max(0, c.len - (c.fin || 0))); delete c.foutA; }
            renderAE(); invalidar('lanes');
          },
          onEnd: () => clipsTocados([c.id], [sc.t])
        });
        return;
      }
    }

    /* --- franja inferior: deslizar el contenido dentro del clip --- */
    if (y > h - AE_SLIP) {
      e.preventDefault(); H.push();
      const o0 = c.offset || 0;
      /* Con marcadores el offset no se lee: deslizar corre sus segundos de
         fuente, todos lo mismo que el offset. */
      const m0 = !bucEn(c) && warpMarcas(c) ? c.marks.map(x => ({ b: x.b, s: x.s })) : null;
      const buf = BUFFERS.get(c.bufId);
      const x0 = e.clientX;
      arrastre(e, {
        umbral: 1,
        onMove: ev => {
          const db = (ev.clientX - x0) / w * (AE.b - AE.a);
          const nuevo = o0 - segFuente(c, 0, db);
          c.offset = clamp(nuevo, 0, buf ? Math.max(0, buf.duration - 0.02) : 1e9);
          if (m0) c.marks = m0.map(x => ({ b: x.b, s: Math.max(0, +(x.s + c.offset - o0).toFixed(9)) }));
          renderAE(); invalidar('lanes');
        },
        onEnd: () => { clipsTocados([c.id], [sc.t]); toast(T('Contenido deslizado · offset ') + (c.offset || 0).toFixed(3) + ' s'); }
      });
      return;
    }

    /* --- regla: cursor, preescucha y selección de tramo --- */
    if (y < AE_REGLA) {
      e.preventDefault();
      const b0 = clamp(aeBdeX(x, c, w), 0, aeLargo(c));
      AE.cur = b0; AE.selA = AE.selB = null;
      aePreescuchar(c, b0);
      renderAE();
      arrastre(e, {
        umbral: 3,
        onMove: ev => {
          const b1 = clamp(aeBdeX(ev.clientX - r.left, c, w), 0, aeLargo(c));
          AE.selA = Math.min(b0, b1); AE.selB = Math.max(b0, b1);
          renderAE();
        },
        onEnd: (ev, movido) => { if (movido) aePararFuente(); }
      });
      return;
    }

    if (!c.warp) {
      // sin warp no hay marcadores: el cuerpo del lienzo también pone el cursor
      e.preventDefault();
      AE.cur = clamp(aeBdeX(x, c, w), 0, aeLargo(c));
      aePreescuchar(c, AE.cur); renderAE();
      return;
    }
    c.marks = c.marks || [];
    const repB = bucCont(c);
    const i = cerca(c, w, x);
    if (i >= 0 && (e.altKey || e.button === 2)) {
      H.push(); c.marks.splice(i, 1); renderAE(); renderLanes(); aplicaWarp(); return;
    }
    e.preventDefault();
    let k = i;
    if (k < 0) {
      // clic en vacío: nuevo marcador anclado al instante de fuente que suena ahí
      H.push();
      const b = clamp(aeBdeX(x, c, w), 0, repB);
      const speed = P.bpm / (c.clipBpm || P.bpm);
      const tr = warpTramos(c, 0, b || 1e-6, repB, speed);
      const sSrc = tr.length ? tr[tr.length - 1].s1 : (c.offset || 0);
      /* Se busca por el OBJETO, no por el pulso: guardado a seis decimales,
         el pulso del puntero no casaba con una tolerancia de 10⁻⁹ y el
         marcador recién puesto no se encontraba —según el píxel—. */
      const nueva = { b: +b.toFixed(6), s: +sSrc.toFixed(6) };
      c.marks.push(nueva);
      c.marks.sort((a, b2) => a.b - b2.b);
      k = c.marks.indexOf(nueva);
      renderAE();
    }
    const marca = c.marks[k];
    /* Un gesto, un paso de deshacer. Uno NUEVO ya se apuntó al crearlo; uno
       que ya estaba se apunta al empezar a moverlo. Estuvo al revés hasta el
       3-oct-2026: mover uno existente no se apuntaba —⌘Z deshacía lo de
       antes— y pulsar y arrastrar uno nuevo eran dos pasos. */
    let anotado = k !== i;
    arrastre(e, {
      umbral: 1,
      onMove: ev => {
        if (!anotado) { anotado = true; H.push(); }
        const nx = ev.clientX - r.left;
        /* Se ajusta a la rejilla al ARRASTRAR, no al crear. Son dos gestos con
           dos intenciones: pulsar marca un transitorio de la grabación —y ahí
           lo que hace falta es la muestra exacta— y arrastrar lo lleva al
           pulso, que es justo lo que la rejilla resuelve. Ctrl o ⌘ mientras se
           arrastra lo salta, como en el resto del programa. */
        let b = clamp(snap(clamp(aeBdeX(nx, c, w), 0, repB)), 0, repB);
        // no se puede cruzar a los vecinos: el mapeo debe seguir siendo monótono
        const idx = c.marks.indexOf(marca);
        const anterior = idx > 0 ? c.marks[idx - 1].b + 1e-3 : 0;
        const siguiente = idx < c.marks.length - 1 ? c.marks[idx + 1].b - 1e-3 : repB;
        marca.b = +clamp(b, anterior, siguiente).toFixed(6);
        renderAE(); 
      },
      onEnd: () => { renderLanes(); aplicaWarp(); }
    });
  };
  cv.oncontextmenu = e => e.preventDefault();
  cv.ondblclick = () => { aePararFuente(); AE.selA = AE.selB = null; AE.cur = null; renderAE(); };
}
/* Un cambio de marcadores invalida lo ya encolado en el worklet */
/* Reprograma el clip de audio seleccionado tras tocar su warp, su tempo, su
   transposición o su ganancia. Antes esto llamaba a `E.reanclar()`, que tira
   TODO lo encolado en todas las pistas y corta las voces que suenan: mover un
   marcador de warp dejaba un hueco en la mezcla entera. Ahora sólo sale y vuelve
   a entrar el clip que se ha tocado. */
function aplicaWarp() {
  if (!E || !E.playing) return;
  const s = selClip();
  if (s) E.repicarClips([s.c.id], [s.t]); else E.repicarClips(null, null);
}

/* El botón Rejilla de los marcadores, en inglés y en catalán. */
Object.assign(EN, {
  'Buscar transitorios y poner un marcador en cada uno, justo donde cae': 'Find transients and place a marker on each, exactly where it falls',
  'Encendido, Detectar lleva cada marcador a la rejilla de la barra superior; apagado, lo deja en el transitorio exacto':
    'On, Detect snaps each marker to the grid on the top bar; off, it leaves it on the exact transient'
});
Object.assign(CATALA, {
  'Rejilla': 'Quadrícula',
  'Buscar transitorios y poner un marcador en cada uno, llevándolo al pulso de rejilla más cercano':
    'Buscar transitoris i posar un marcador a cadascun, portant-lo al pols de quadrícula més proper',
  'Buscar transitorios y poner un marcador en cada uno, justo donde cae': 'Buscar transitoris i posar un marcador a cadascun, just on cau',
  'Encendido, Detectar lleva cada marcador a la rejilla de la barra superior; apagado, lo deja en el transitorio exacto':
    'Encès, Detectar porta cada marcador a la quadrícula de la barra superior; apagat, el deixa al transitori exacte'
});
/* La barra del editor de audio por grupos, en inglés y en catalán. */
Object.assign(EN, { 'Tono y nivel': 'Pitch and level', 'Fundidos': 'Fades', 'Ent.': 'In', 'Sal.': 'Out' });
Object.assign(CATALA, { 'Carril': 'Carril', 'Vista': 'Vista', 'Motor': 'Motor', 'Tempo': 'Tempo', 'Clip': 'Clip', 'Tono y nivel': 'To i nivell', 'Fundidos': 'Fosses', 'Ent.': 'Ent.', 'Sal.': 'Sort.' });
/* Lo nuevo del Flux, en inglés y en catalán. */
Object.assign(EN, {
  'Motor de fluxing: cómo se estira el audio para seguir al tempo': 'Fluxing engine: how the audio is stretched to follow the tempo',
  'FFT de 4096 en los graves y de 1024 en los agudos': '4096-point FFT in the lows and 1024-point in the highs',
  'Phase Vocoder Duo': 'Phase Vocoder Duo', 'Percusivo': 'Percussive', 'Vinilo': 'Vinyl', 'VINILO': 'VINYL',
  'Phase Vocoder Duo · FFT larga en graves y corta en agudos': 'Phase Vocoder Duo · long FFT in the lows, short in the highs',
  'Percusivo · cada golpe entero y a su velocidad': 'Percussive · every hit whole and at its own speed',
  'Vinilo · el tono sigue al tempo': 'Vinyl · the pitch follows the tempo',
  'Con el motor Vinilo el tono lo pone el tempo: la transposición no se aplica': 'With the Vinyl engine the tempo sets the pitch: transposition is not applied',
  'Pocos': 'Few', 'Normal': 'Normal', 'Muchos': 'Many', 'Callar': 'Silence', 'Adelante': 'Forward', 'Vaivén': 'Back and forth',
  'El tono sigue al tempo': 'The pitch follows the tempo',
  'Cuántos golpes busca en el audio para trocearlo: Pocos se queda con los más claros, Muchos coge también los flojos.': 'How many hits it looks for to slice the audio: Few keeps the clearest, Many also takes the soft ones.',
  'Lo que suena en el hueco cuando un trozo se queda corto al bajar el tempo: silencio, lo último del trozo repetido, o lo último del trozo hacia delante y hacia atrás.': 'What plays in the gap when a slice falls short as the tempo drops: silence, the end of the slice repeated, or the end of the slice forwards and backwards.',
  'Fundido de la cola, en milisegundos: lo que tarda en apagarse con Callar, y el cruce de cada vuelta con Adelante.': 'Tail fade, in milliseconds: how long it takes to die away with Silence, and the crossfade of each repeat with Forward.'
});
Object.assign(CATALA, {
  'Motor de fluxing: cómo se estira el audio para seguir al tempo': 'Motor de fluxing: com s\'estira l\'àudio per seguir el tempo',
  'FFT de 4096 en los graves y de 1024 en los agudos': 'FFT de 4096 als greus i de 1024 als aguts',
  'Phase Vocoder Duo': 'Phase Vocoder Duo', 'Percusivo': 'Percussiu', 'Vinilo': 'Vinil', 'VINILO': 'VINIL',
  'Phase Vocoder Duo · FFT larga en graves y corta en agudos': 'Phase Vocoder Duo · FFT llarga als greus i curta als aguts',
  'Percusivo · cada golpe entero y a su velocidad': 'Percussiu · cada cop sencer i a la seva velocitat',
  'Vinilo · el tono sigue al tempo': 'Vinil · el to segueix el tempo',
  'Con el motor Vinilo el tono lo pone el tempo: la transposición no se aplica': 'Amb el motor Vinil el to el posa el tempo: la transposició no s\'aplica',
  'Pocos': 'Pocs', 'Normal': 'Normal', 'Muchos': 'Molts', 'Callar': 'Callar', 'Adelante': 'Endavant', 'Vaivén': 'Vaivé',
  'El tono sigue al tempo': 'El to segueix el tempo',
  'Cuántos golpes busca en el audio para trocearlo: Pocos se queda con los más claros, Muchos coge también los flojos.': 'Quants cops busca a l\'àudio per trossejar-lo: Pocs es queda amb els més clars, Molts agafa també els fluixos.',
  'Lo que suena en el hueco cuando un trozo se queda corto al bajar el tempo: silencio, lo último del trozo repetido, o lo último del trozo hacia delante y hacia atrás.': 'El que sona al buit quan un tros es queda curt en baixar el tempo: silenci, l\'últim del tros repetit, o l\'últim del tros endavant i enrere.',
  'Fundido de la cola, en milisegundos: lo que tarda en apagarse con Callar, y el cruce de cada vuelta con Adelante.': 'Fosa de la cua, en mil·lisegons: el que triga a apagar-se amb Callar, i el creuament de cada volta amb Endavant.'
});
Object.assign(EN, { 'Plegar o desplegar el grupo': 'Fold or unfold the group' });
Object.assign(CATALA, { 'Plegar o desplegar el grupo': 'Plegar o desplegar el grup' });
/* PLEGAR GRUPOS (8-dic-2026): ver el CSS del mismo rótulo. Una sola escucha por
   barra —los grupos son marcado fijo, no se rehacen—. La clave lleva la barra
   delante porque «clip» está en las dos. Tras plegar se llama a renderAll(),
   lo mismo que hace un `resize`: la barra cambia de alto y los lienzos de
   debajo se miden otra vez. */
const PLEGADOS = new Set((() => { try { return JSON.parse(localStorage.getItem('dawning.plegados') || '[]'); } catch (e) { return []; } })());
function grupoClave(g) { return (g.closest('#aeBar') ? 'ae' : 'pr') + ':' + g.dataset.g; }
function grupoPintar(g) {
  const pl = PLEGADOS.has(grupoClave(g));
  g.classList.toggle('plegado', pl);
  const t = g.querySelector('.aegt');
  if (t) t.setAttribute('aria-expanded', pl ? 'false' : 'true');
}
function grupoConmutar(g) {
  const k = grupoClave(g);
  if (PLEGADOS.has(k)) PLEGADOS.delete(k); else PLEGADOS.add(k);
  try { localStorage.setItem('dawning.plegados', JSON.stringify([...PLEGADOS])); } catch (e) { globalThis.calla?.(e) }
  grupoPintar(g);
  if (typeof renderAll === 'function') renderAll();
}
['#aeBar', '#prBar'].forEach(sel => {
  const bar = $(sel); if (!bar) return;
  bar.querySelectorAll('.aegrp').forEach(grupoPintar);
  bar.addEventListener('click', e => {
    const g = e.target.closest('.aegrp');
    if (!g || !(e.target.closest('.aegt') || g.classList.contains('plegado'))) return;
    e.preventDefault(); e.stopPropagation(); grupoConmutar(g);
  });
  bar.addEventListener('keydown', e => {
    if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.classList.contains('aegt')) return;
    e.preventDefault(); e.stopPropagation(); grupoConmutar(e.target.closest('.aegrp'));
  });
});
/* Lo que dice el aviso al elegir un motor de Flux. */
const FLUX_MOTOR_AVISO = {
  gr: 'Motor granular', pv: 'Phase Vocoder', pv2: 'Phase Vocoder Duo · FFT larga en graves y corta en agudos',
  pc: 'Percusivo · cada golpe entero y a su velocidad', vn: 'Vinilo · el tono sigue al tempo',
  s950: 'S950 · SOLA + 12 bits'
};
function aeExtras(c) {
  const box = $('#aeExtra'); box.innerHTML = '';
  /* Los marcadores van en su grupo (POR GRUPOS); sin
     flux, el grupo se esconde: no hay marcadores que poner. */
  const mbox = $('#aeMarc'); mbox.innerHTML = '';
  mbox.parentNode.style.display = c.warp ? '' : 'none';
  const add = (label, node) => { box.appendChild(el('span', 'silk', label)); box.appendChild(node); };
  const numIn = (val, on, w = 44) => {
    const i = el('input', 'num'); i.style.width = w + 'px'; i.value = val;
    i.onchange = () => { H.push(); on(+i.value); renderAll(); }; makeDrag(i, on); return i;
  };
  if (!c.warp) { box.appendChild(el('span', 'silk', 'Flux desactivado · reproducción a velocidad original')); return; }

  /* --- marcadores de warp --- */
  const nM = (c.marks || []).length;
  const bDet = el('button', 'pill', 'Detectar');
  /* Rejilla: encendida (lo de siempre), Detectar sigue a la REJILLA de la barra
     superior; apagada, como si esa estuviera en Off. Es del clip (c.wp.sinRej). */
  const conRej = !(c.wp && c.wp.sinRej);
  bDet.title = T(conRej
    ? 'Buscar transitorios y poner un marcador en cada uno, llevándolo al pulso de rejilla más cercano'
    : 'Buscar transitorios y poner un marcador en cada uno, justo donde cae');
  bDet.onclick = async () => {
    /* Del disco: el audio entero, un rato —los transitorios lo recorren todo—. */
    const bd = BUFFERS.get(c.bufId);
    if (bd && bd.disco) {
      toast(T('Leyendo el audio del disco…'), 2000);
      try { await audioEntero(bd); } catch (e) { toast(T('No se pudo leer el audio del disco'), 5000); return; }
    }
    H.push();
    const n = warpAutoMarcas(c, 1.6, conRej && V.snap > 0 ? V.snap : 0);
    toast(n ? n + ' ' + T('marcadores puestos sobre los transitorios') : 'No se han encontrado transitorios claros');
    renderAll(); aplicaWarp();
  };
  const bRej = el('button', 'pill' + (conRej ? ' on' : ''), 'Rejilla');
  bRej.title = T('Encendido, Detectar lleva cada marcador a la rejilla de la barra superior; apagado, lo deja en el transitorio exacto');
  bRej.onclick = () => { H.push(); if (!c.wp) c.wp = {}; if (conRej) c.wp.sinRej = 1; else delete c.wp.sinRej; renderAll(); };
  const bClr = el('button', 'pill' + (nM ? '' : ' off'), 'Borrar');
  bClr.title = T('Quitar todos los marcadores y volver al estiramiento lineal');
  bClr.disabled = !nM;
  bClr.onclick = () => { H.push(); c.marks = []; renderAll(); aplicaWarp(); };
  const info = el('span', 'silk', nM ? nM + ' ' + T('MARC.') : 'LINEAL');
  info.title = T(nM
    ? 'El clip se estira por tramos entre marcadores'
    : 'Sin marcadores: un solo estiramiento para todo el clip');
  mbox.appendChild(bDet); mbox.appendChild(bRej); mbox.appendChild(bClr); mbox.appendChild(info);

  if (c.algo === 'gr') {
    const s = el('select', 'num');
    [512, 1024, 2048, 4096, 8192].forEach(v => { const o = el('option', '', v + ''); o.value = v; if (c.wp.grain === v) o.selected = true; s.appendChild(o); });
    s.onchange = () => { H.push(); c.wp.grain = +s.value; renderAll(); };
    add('Grano', s);
  } else if (c.algo === 'pc') {
    /* PERCUSIVO: cuántos golpes busca, qué hace en el hueco y el fundido. */
    const sel = (pares, val, on, titulo) => {
      const q = el('select', 'num');
      pares.forEach(([v, n]) => { const o = el('option', '', n); o.value = v; if (val === v) o.selected = true; q.appendChild(o); });
      q.title = T(titulo);
      q.onchange = () => { H.push(); on(+q.value); renderAll(); aplicaWarp(); };
      return q;
    };
    add('Golpes', sel([[0, 'Pocos'], [1, 'Normal'], [2, 'Muchos']], c.wp.pcSens == null ? 1 : c.wp.pcSens | 0, v => c.wp.pcSens = v,
      'Cuántos golpes busca en el audio para trocearlo: Pocos se queda con los más claros, Muchos coge también los flojos.'));
    add('Cola', sel([[0, 'Callar'], [1, 'Adelante'], [2, 'Vaivén']], c.wp.cola | 0, v => c.wp.cola = v,
      'Lo que suena en el hueco cuando un trozo se queda corto al bajar el tempo: silencio, lo último del trozo repetido, o lo último del trozo hacia delante y hacia atrás.'));
    const xf = el('input', 'num'); xf.style.width = '34px'; xf.value = c.wp.pcxf == null ? 10 : c.wp.pcxf;
    xf.title = T('Fundido de la cola, en milisegundos: lo que tarda en apagarse con Callar, y el cruce de cada vuelta con Adelante.');
    xf.onchange = () => { H.push(); c.wp.pcxf = clamp(Math.round(+xf.value || 10), 1, 100); renderAll(); aplicaWarp(); };
    makeDrag(xf, v => { c.wp.pcxf = clamp(Math.round(v), 1, 100); });
    add('Fundido', xf);
  } else if (c.algo === 'vn') {
    box.appendChild(el('span', 'silk', 'El tono sigue al tempo'));
  } else if (c.algo === 'pv' || c.algo === 'pv2') {
    /* «FFT 2048 · solape 4×» no es un parámetro —no se puede cambiar— y era
       lo más ancho de la barra: va en el título del botón del motor. */
    const sw = (etiq, activo, on, titulo) => {
      const b2 = el('button', 'pill' + (activo ? ' on' : ''), etiq);
      b2.title = T(titulo);
      b2.onclick = () => { H.push(); on(); renderAll(); aplicaWarp(); };
      return b2;
    };
    if (c.wp.plock === undefined) c.wp.plock = 0;
    if (c.wp.ptrans === undefined) c.wp.ptrans = 0;
    /* La fase: 0 sigue al proyecto —y la opción dice qué hace él—, −1 y 1 la
       deciden para este clip. */
    const fa = el('select', 'num');
    [[0, P.plock ? 'Proy.: bloq.' : 'Proy.: libre'], [-1, 'Libre'], [1, 'Bloqueada']].forEach(([v, n]) => {
      const o = el('option', '', n); o.value = v;
      if ((c.wp.plock || 0) === v) o.selected = true; fa.appendChild(o);
    });
    fa.title = T('Bloqueo por picos espectrales. Medido: en material tonal sostenido y a partir de ×4 quita casi toda la incoherencia de fase dentro de cada parcial (nueve veces menos a ×4); en percusión ablanda el ataque (22 → 59 ms a ×4). Ponlo en tonos sostenidos y quítalo en golpes. «Proyecto» sigue a Audio ▸ Bloqueo de fase en el fluxing.');
    fa.onchange = () => { H.push(); c.wp.plock = +fa.value; renderAll(); aplicaWarp(); };
    add('Fase', fa);
    /* El Duo reinicia siempre en los golpes: es para lo que está. */
    if (c.algo === 'pv') add('Transitorios', sw(c.wp.ptrans ? 'REINICIO' : 'NO', !!c.wp.ptrans,
      () => c.wp.ptrans = c.wp.ptrans ? 0 : 1,
      'Reinicia la fase cuando detecta un ataque. Medido sobre golpes: empeora la subida a ×2 (6 → 9 ms) y a ×4 (22 → 33 ms), y sólo ayuda algo a ×8 (102 → 89 ms). Por eso viene quitado.'));
    const fs = el('select', 'num');
    [[0, 'No'], [0.5, 'Media'], [1, 'Completa']].forEach(([v, n]) => {
      const o = el('option', '', n); o.value = v;
      if (Math.abs((c.wp.formant || 0) - v) < 0.01) o.selected = true; fs.appendChild(o);
    });
    fs.title = T('Mantiene la envolvente espectral al transponer: quita el efecto ardilla. Medido: un formante en 3 kHz transpuesto +12 se iba a 5,4 kHz y ahora se queda en 2,7 kHz.');
    fs.onchange = () => { H.push(); c.wp.formant = +fs.value; renderAll(); aplicaWarp(); };
    add('Formantes', fs);
  } else {
    const s = el('select', 'num');
    [['0', 'Ciclo fijo'], ['1', 'Inteligente']].forEach(([v, n]) => { const o = el('option', '', n); o.value = v; if ((c.wp.xcorr ? '1' : '0') === v) o.selected = true; s.appendChild(o); });
    s.onchange = () => { H.push(); c.wp.xcorr = s.value === '1'; renderAll(); };
    add('Modo', s);
    add('Ciclo', numIn(c.wp.cycle, v => c.wp.cycle = clamp(v | 0, 128, 8192), 46));
    const sr = el('select', 'num');
    [7500, 11025, 16000, 19800, 22050, 26040, 32000, 44100].forEach(v => { const o = el('option', '', v + ' Hz'); o.value = v; if (c.wp.s950sr === v) o.selected = true; sr.appendChild(o); });
    sr.onchange = () => { H.push(); c.wp.s950sr = +sr.value; renderAll(); };
    add('Frec.', sr);   // frecuencia del sampler, no el instrumento
    add('Filtro', numIn(c.wp.s950cut, v => c.wp.s950cut = clamp(v, 200, 20000), 52));
  }
}

})(); // ── fin de los nombres propios
