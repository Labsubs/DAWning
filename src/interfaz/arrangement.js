/* ============================ ARRANGEMENT ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rrPath, fmtTiempo, renderReglaTiempo, renombrarMarcaEnRegla, marcaIr, marcaPonerTecla, marcaMenuTeclas, marcaAprenderMIDI, marcaMenuExtra, renderRuler, dobleEnCabecera, abrirDetallePista, renderHeads, repLen });
Object.defineProperties(globalThis, { LOOP_H: { get: () => LOOP_H, enumerable: true, configurable: true }, TOP_H: { get: () => TOP_H, enumerable: true, configurable: true }, BARRA_R: { get: () => BARRA_R, enumerable: true, configurable: true }, MARCA_ETQ: { get: () => MARCA_ETQ, enumerable: true, configurable: true }, MARCA_TECLAS_LIBRES: { get: () => MARCA_TECLAS_LIBRES, enumerable: true, configurable: true }, marcaDeTecla: { get: () => marcaDeTecla, enumerable: true, configurable: true }, marcaPorId: { get: () => marcaPorId, enumerable: true, configurable: true }, MARCA_CLIC: { get: () => MARCA_CLIC, enumerable: true, configurable: true }, TH_DBL: { get: () => TH_DBL, enumerable: true, configurable: true } });
const LOOP_H = 11, MARK_H = 14, TOP_H = LOOP_H + MARK_H;
/* Esquinas de las barras dibujadas en canvas (brazo de bucle del arreglo,
   corchete del editor de audio). El canvas no ve el CSS, así que decide aquí
   lo que el CSS decide con `border-radius`: redondas, y cuadradas en Amiga.
   Deja el camino puesto: quien llama rellena con `g.fill()` y, si tiene
   asas, recorta con `g.clip()` para que sigan la curva. */
const BARRA_R = 3;
function rrPath(g, x, y, w, h, r) {
  const rr = document.documentElement.dataset.tema === 'workbench' ? 0 : Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr > 0 && g.roundRect) g.roundRect(x, y, w, h, rr); else g.rect(x, y, w, h);
}

/* ----------------------------------------------------------------------------
   LA REGLA DE TIEMPO, al pie del arreglo
   Arriba se lee en compases; aquí, la misma línea de tiempo en minutos y
   segundos. Lo pidió Lord Labsubs.

   Por qué no se avanza a paso fijo: el zoom son PÍXELES POR PULSO, así que un
   pulso ocupa siempre lo mismo y un segundo no. Se recorre en SEGUNDOS y cada marca se
   convierte a pulso con `tempoS2B`, la misma función con la que el motor coloca
   las notas: con un tempo único sale una rejilla regular, y con rampas se
   ENSANCHA donde el tema acelera —el eje son pulsos, así que a 240 BPM un
   segundo son cuatro pulsos y a 60 uno solo—.
   -------------------------------------------------------------------------- */
const REGT_H = 22;
/* Paso mayor y en cuántas se parte. Se elige el primero cuyas marcas queden a
   más de `REGT_MIN` px. */
const REGT_PASOS = [
  [0.1, 2], [0.25, 5], [0.5, 5], [1, 4], [2, 4], [5, 5], [10, 5], [15, 3],
  [30, 3], [60, 4], [120, 4], [300, 5], [600, 5], [1800, 3], [3600, 4]
];
/* Los dos umbrales NO son nuevos: 56 px es el que usa `renderRuler()` para
   decidir cuándo numerar un compás, y `ARR_GRID_MIN` el que usa la rejilla para
   decidir si una línea se dibuja. Las tres cosas miden lo mismo —cuándo dos
   marcas dejan de distinguirse— así que tienen que decir lo mismo. */
const REGT_MIN = 56;

/* Segundos → `m:ss`, con decimales cuando el paso baja del segundo, y con horas
   cuando hacen falta. Todo en enteros: redondear los segundos por un lado y los
   minutos por otro es cómo sale un «3:60». */
function fmtTiempo(s, dec) {
  const k = Math.pow(10, dec || 0);
  const q = Math.round(Math.max(0, s) * k);
  const ent = Math.floor(q / k), fr = q - ent * k;
  const h = Math.floor(ent / 3600), m = Math.floor(ent / 60) % 60, sg = ent % 60;
  const dos = n => (n < 10 ? '0' : '') + n;
  let fx = '';
  if (dec) { fx = '.' + String(fr); while (fx.length < dec + 1) fx = '.0' + fx.slice(1); }
  return (h ? h + ':' + dos(m) : String(m)) + ':' + dos(sg) + fx;
}

function renderReglaTiempo() {
  const cv = $('#rulerT'); if (!cv) return;
  const w = cv.clientWidth, h = cv.clientHeight || REGT_H;
  if (!w) return;                                    // el arreglo no está a la vista
  const W2 = Math.round(w * devicePixelRatio), H2 = Math.round(h * devicePixelRatio);
  if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; }
  const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);

  const sx = $('#lanesWrap').scrollLeft, ppb = V.ppb;
  const b0 = sx / ppb, b1 = b0 + w / ppb;
  const s0 = tempoB2S(b0), s1 = tempoB2S(b1);
  if (!(s1 > s0)) return;

  /* El paso se elige con los segundos por píxel MEDIOS de lo que se ve. Con
     tempo constante es exacto; con rampas, las marcas se aprietan o se separan
     alrededor de esa media, que es justo lo que se quiere enseñar. */
  const sdx = (s1 - s0) / w;
  let paso = REGT_PASOS[REGT_PASOS.length - 1];
  for (let i = 0; i < REGT_PASOS.length; i++) {
    if (REGT_PASOS[i][0] / sdx >= REGT_MIN) { paso = REGT_PASOS[i]; break; }
  }
  const P0 = paso[0], sub = paso[1];
  const dec = P0 >= 1 ? 0 : (Math.abs(P0 * 10 - Math.round(P0 * 10)) < 1e-9 ? 1 : 2);
  const verSub = (P0 / sub) / sdx >= ARR_GRID_MIN;

  const X = seg => tempoS2B(seg) * ppb - sx;
  g.font = '600 9px ' + TEMA.mono; g.textBaseline = 'middle';
  let t = Math.floor(s0 / P0) * P0, guard = 0;
  while (t < s1 + P0 && guard++ < 4096) {
    const x = X(t);
    if (x > -60 && x < w + 4) {
      g.strokeStyle = TEMA.n5;
      g.beginPath(); g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, h); g.stroke();
      g.fillStyle = TEMA.inkMed; g.fillText(fmtTiempo(t, dec), x + 4, h / 2);
    }
    if (verSub) for (let k = 1; k < sub; k++) {
      const xk = X(t + P0 * k / sub);
      if (xk < -2 || xk > w + 2) continue;
      g.strokeStyle = TEMA.n3;
      g.beginPath(); g.moveTo(Math.round(xk) + .5, h - 6); g.lineTo(Math.round(xk) + .5, h); g.stroke();
    }
    t += P0;
  }
}
/* Dónde quedó la etiqueta de cada marcador en el último dibujo, en píxeles de
   la regla: así pulsar sobre el nombre coge el marcador y no crea otro. */
const MARCA_ETQ = new WeakMap();
/* RENOMBRAR UN MARCADOR (12-dic-2026): una casilla encima de su etiqueta, en la
   regla. ⏎ o salir del campo guarda —con deshacer—; Esc lo deja como estaba, y
   un nombre vacío también. El foco se pone al siguiente turno: si viene de un
   doble clic, el mousedown que sigue al pointerdown se lo quitaría. */
function renombrarMarcaEnRegla(m) {
  const cv = $('#ruler'); if (!cv || !m) return;
  const R = cv.getBoundingClientRect();
  const x = Math.max(0, Math.min(R.width - 150, m.b * V.ppb - $('#lanesWrap').scrollLeft));
  const inp = document.createElement('input');
  inp.className = 'marcaNombre'; inp.value = m.n || ''; inp.spellcheck = false; inp.maxLength = 40;
  inp.style.left = (R.left + x) + 'px'; inp.style.top = (R.top + LOOP_H) + 'px'; inp.style.height = MARK_H + 'px';
  document.body.appendChild(inp);
  let hecho = false;
  const acabar = guardar => {
    if (hecho) return;
    hecho = true;
    const v = inp.value.trim().slice(0, 40);
    inp.remove();
    if (guardar && v && v !== m.n) { H.push(); m.n = v; }
    renderRuler();
  };
  inp.onkeydown = ev => {
    ev.stopPropagation();
    if (ev.key === 'Enter') acabar(true);
    else if (ev.key === 'Escape') acabar(false);
  };
  inp.onpointerdown = ev => ev.stopPropagation();
  setTimeout(() => { if (hecho) return; inp.focus(); inp.select(); inp.onblur = () => acabar(true); }, 0);
}
/* ============================================================================
   MARCADORES EN TECLAS DE FUNCIÓN Y EN MANDOS MIDI (13-dic-2026)
   Lo pidió Lord Labsubs: saltar a un marcador con una tecla F o con un botón
   del controlador, y elegirlo desde el menú del propio marcador.
   · LA TECLA VIVE EN EL MARCADOR (`m.tecla`, «F2»), no en una tabla aparte:
     borrar el marcador se lleva su tecla y deshacer la devuelve, sin una
     segunda lista que sincronizar. Una tecla es de UN marcador: dársela a otro
     se la quita al que la tenía, igual que un mando MIDI sólo mueve una cosa.
   · SÓLO LAS TECLAS F LIBRES. F1 (guía), F3, F4, F6 y F9 ya tienen dueño en
     ATAJOS, y quitárselas en silencio rompería lo que la guía enseña. En el
     submenú salen apagadas y con su dueño, para que no parezca que faltan. El
     salto se declara en ATAJOS como cualquier atajo y la guía lo lista.
   · EL MIDI ES UN DESTINO MÁS DEL MAPEO, `marca|<id>`. El marcador no tenía
     identidad —es su posición, y la posición cambia al arrastrarlo—, así que
     se le da un id la primera vez que se mapea. El aprendizaje es el de
     siempre pero DE UN SOLO USO: el marcador se pinta en un lienzo y no es un
     control del DOM que se pueda pulsar en el modo, así que el menú deja el
     destino en espera y, aprendido el mando (o con Esc), el modo se apaga.
   ========================================================================== */
const MARCA_TECLAS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];
const MARCA_TECLAS_LIBRES = ['F2', 'F5', 'F7', 'F8', 'F10', 'F11', 'F12'];
/* Quién usa ya una tecla F, por su nombre en la guía; null si está libre. */
function marcaTeclaDueno(k) {
  if (MARCA_TECLAS_LIBRES.includes(k)) return null;
  const a = ATAJOS.find(x => x.key === k && x.shift !== true) || ATAJOS_MANUALES.find(x => x.t === k);
  return a ? a.n : 'otro atajo';
}
const marcaDeTecla = k => (P.marcas || []).find(m => m.tecla === k) || null;
const marcaPorId = id => (P.marcas || []).find(m => m.id === id) || null;
/* Ir a un marcador: lo mismo que «Marcador siguiente», con el transporte
   parado o sonando. */
function marcaIr(m) {
  if (!m) return;
  E.startBeat = m.b;
  if (E.playing) play(); else setPlayhead();
  if (typeof autoScroll === 'function') autoScroll();
  renderAll(); toast(m.n);
}
function marcaPonerTecla(m, k) {
  if (!m || (m.tecla || null) === (k || null)) return;
  H.push();
  const otro = k ? marcaDeTecla(k) : null;
  if (otro) delete otro.tecla;
  if (k) m.tecla = k; else delete m.tecla;
  renderRuler();
  toast(k ? m.n + ' → ' + k + (otro ? '  (' + T('se la quita a') + ' ' + otro.n + ')' : '') : T('Marcador sin tecla'));
}
/* El submenú de teclas: las doce, con la puesta marcada, las de otro marcador
   con su nombre y las de otro atajo apagadas. */
function marcaMenuTeclas(m) {
  const f = MARCA_TECLAS.map(k => {
    const dueno = marcaTeclaDueno(k);
    if (dueno) return ['   ' + k + ' · ' + T(dueno), null, null, null, 1];
    const otro = marcaDeTecla(k);
    return [(m.tecla === k ? '● ' : '   ') + k + (otro && otro !== m ? ' · ' + escHtml(otro.n) : ''), () => marcaPonerTecla(m, k), null, null, 1];
  });
  f.push('-', [(m.tecla ? '   ' : '● ') + T('Sin tecla'), m.tecla ? () => marcaPonerTecla(m, null) : null, null, null, 1]);
  return f;
}
function marcaAprenderMIDI(m) {
  if (!m) return;
  if (!m.id) m.id = uid('mk');
  MAP_UNA_VEZ = !MAP_APRENDE;
  if (!MAP_APRENDE) { MAP_APRENDE = true; document.body.classList.add('mapmodo'); }
  MAP_ESPERA = 'marca|' + m.id;
  mapPintar();
  toast(T('Pulsa el botón o mueve el mando MIDI para este marcador · Esc cancela'), 4000);
}
const marcaMapeo = m => (m && m.id && (P.midiMap || []).find(x => x.destino && x.destino.k === 'marca' && x.destino.id === m.id)) || null;
function marcaQuitarMIDI(m) {
  const mp = marcaMapeo(m); if (!mp) return;
  H.push();
  P.midiMap = P.midiMap.filter(x => x !== mp);
  mapPintar(); toast(T('Mapeo quitado'));
}
/* Las líneas del menú del marcador que añade esta sección. */
function marcaMenuExtra(m) {
  const mp = marcaMapeo(m);
  return [
    [T('Tecla de función') + (m.tecla ? ': ' + m.tecla : ''), null, null, () => marcaMenuTeclas(m), 1],
    mp ? [T('Quitar el mapeo MIDI') + ' (' + mapNombreMsg(mp) + ')', () => marcaQuitarMIDI(m), null, null, 1]
       : ['Asignar a un mando MIDI…', () => marcaAprenderMIDI(m)]
  ];
}
const MARCA_CLIC = { m: null, t: 0 };   // el último clic en un marcador, para el doble clic
function renderRuler() {
  const cv = $('#ruler'), w = cv.clientWidth, h = cv.clientHeight || 48;
  const W2 = Math.round(w * devicePixelRatio), H2 = Math.round(h * devicePixelRatio);
  if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; }
  const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  g.clearRect(0, 0, w, h);
  const sx = $('#lanesWrap').scrollLeft, ppb = V.ppb;
  const b0 = sx / ppb, b1 = b0 + w / ppb;

  /* Con métrica variable el ancho de un compás cambia a lo largo del proyecto,
     así que la regla no puede avanzar de paso fijo: se recorre compás a compás
     desde el que contiene b0, saltando los que no toca numerar. */
  const r0 = barraEn(b0);
  let bb = r0.b0 + Math.floor((b0 - r0.b0) / r0.n) * r0.n;
  let nBar = r0.bar, salta = 1;
  { const sg = sigEn(b0); while (sg.n * ppb * salta < 56) salta *= 2; }
  g.font = '600 9px ' + TEMA.mono; g.textBaseline = 'middle';
  let guard = 0;
  while (bb < b1 && guard++ < 1e6) {
    const sg = sigEn(bb), x = bb * ppb - sx;
    if (nBar % salta === 0) {
      g.strokeStyle = TEMA.n5; g.beginPath(); g.moveTo(x + .5, TOP_H); g.lineTo(x + .5, h); g.stroke();
      g.fillStyle = TEMA.inkMed; g.fillText(String(nBar + 1), x + 4, h - 9);
    }
    if (sg.n * ppb > 16) for (let k = 1; k < sg.n; k++) {
      const xk = (bb + k) * ppb - sx;
      g.strokeStyle = TEMA.n3; g.beginPath(); g.moveTo(xk + .5, h - 7); g.lineTo(xk + .5, h); g.stroke();
    }
    // un cambio de métrica puede caer dentro del compás en curso
    const sig = (P.compases || []).find(c => c.b > bb + 1e-9 && c.b < bb + sg.n - 1e-9);
    bb = sig ? sig.b : bb + sg.n;
    nBar++;
  }

  /* --- banda de marcadores ---
     Una banderola por marcador, con la etiqueta recortada contra el siguiente
     para que dos marcadores juntos no solapen texto. */
  g.fillStyle = TEMA.n1; g.fillRect(0, LOOP_H, w, MARK_H);
  g.strokeStyle = TEMA.n3; g.beginPath(); g.moveTo(0, TOP_H + .5); g.lineTo(w, TOP_H + .5); g.stroke();
  const marcas = (P.marcas || []).slice().sort((a, b) => a.b - b.b);
  g.font = '600 8.5px ' + TEMA.mono; g.textBaseline = 'middle';
  marcas.forEach(m => {
    const x = m.b * ppb - sx;
    if (x > w + 4) return;
    const sig = marcas.find(o => o.b > m.b + 1e-9);
    const wMax = Math.max(10, (sig ? sig.b * ppb - sx : w) - x - 3);
    const col = m.col != null ? colPista(TRACK_COLORS[m.col % TRACK_COLORS.length]) : TEMA.amber;
    if (x + wMax > 0) {
      g.save(); g.beginPath(); g.rect(x, LOOP_H, wMax, MARK_H); g.clip();
      g.fillStyle = col;
      const txt = m.tecla ? m.n + ' · ' + m.tecla : m.n;   // la tecla F, si tiene (MARCADORES EN TECLAS DE FUNCIÓN…)
      const wEtq = Math.min(wMax, g.measureText(txt).width + 13);
      MARCA_ETQ.set(m, [x, x + wEtq]);
      g.fillRect(x, LOOP_H + 1, wEtq, MARK_H - 2);
      g.fillStyle = TEMA.sobreClip;
      g.fillText(txt, x + 9, LOOP_H + MARK_H / 2);
      g.restore();
    }
    g.fillStyle = col; g.beginPath();
    g.moveTo(x, LOOP_H); g.lineTo(x + 6, LOOP_H); g.lineTo(x, LOOP_H + 7); g.closePath(); g.fill();
    g.strokeStyle = col; g.globalAlpha = .28;
    g.beginPath(); g.moveTo(x + .5, TOP_H); g.lineTo(x + .5, h); g.stroke(); g.globalAlpha = 1;
  });

  /* --- puntos del mapa de tempo ---
     Se dibujan sobre la línea de compases, sólo si hay más de uno: con un tempo
     único no hay nada que mostrar y la regla se queda como estaba. */
  if (tempoVariable()) {
    /* Una rampa es una línea de su rombo al siguiente: un escalón no tiene
       línea, porque el tempo no pasa por en medio. */
    const tp = (P.tempo || []).slice().sort((x2, y2) => x2.b - y2.b);
    g.strokeStyle = TEMA.acid; g.lineWidth = 1.5;
    tp.forEach((pt, k) => {
      const z = tp[k + 1];
      if (!pt.curva || !z) return;
      const x1 = pt.b * ppb - sx, x2 = z.b * ppb - sx;
      if (x2 < -8 || x1 > w + 8) return;
      g.beginPath(); g.moveTo(x1 + 5, TOP_H + 6); g.lineTo(x2 - 5, TOP_H + 6); g.stroke();
    });
    g.lineWidth = 1;
    (P.tempo || []).forEach(pt => {
      const x = pt.b * ppb - sx; if (x < -8 || x > w + 8) return;
      g.fillStyle = TEMA.acid;
      g.beginPath(); g.moveTo(x, TOP_H + 2); g.lineTo(x + 5, TOP_H + 6); g.lineTo(x, TOP_H + 10);
      g.lineTo(x - 5, TOP_H + 6); g.closePath(); g.fill();
    });
  }

  // brazo de bucle: franja superior con asas en los extremos
  const L = P.loop;
  g.fillStyle = TEMA.n1; g.fillRect(0, 0, w, LOOP_H);
  g.strokeStyle = TEMA.n3; g.beginPath(); g.moveTo(0, LOOP_H + .5); g.lineTo(w, LOOP_H + .5); g.stroke();
  if (L.b > L.a) {
    const x1 = L.a * ppb - sx, x2 = L.b * ppb - sx;
    const wd = Math.max(3, x2 - x1);
    g.fillStyle = L.on ? TEMA.amber : TEMA.n6;
    g.beginPath(); rrPath(g, x1, 1, wd, LOOP_H - 2, BARRA_R); g.fill();
    g.save(); g.clip();                                    // las asas siguen la curva
    g.fillStyle = L.on ? TEMA.amberHi : TEMA.n8;           // asas
    g.fillRect(x1, 1, 2, LOOP_H - 2);
    g.fillRect(x2 - 2, 1, 2, LOOP_H - 2);
    g.restore();
    if (wd > 46) {
      g.fillStyle = L.on ? TEMA.sombra2 : TEMA.sombra1;
      g.font = '600 8px ' + TEMA.mono; g.textBaseline = 'middle';
      g.fillText(((L.b - L.a) / sigEn(L.a).n).toFixed(2).replace(/\.00$/, '') + ' comp.', x1 + 5, LOOP_H / 2);
    }
  }

  /* --- los pinchazos ---
     Dos banderas colgadas bajo la banda de marcadores, IN a la derecha de su
     raya y OUT a la izquierda de la suya, y un filete entre las dos. En rojo
     —es grabar— la que está encendida, en gris la que no: con un lado
     encendido el otro se sigue viendo para poder colocarlo. */
  pinchazoBotones();
  if (pinchazoActivo()) {
    const pp = P.punch, xa = pp.a * ppb - sx, xb = pp.b * ppb - sx;
    g.globalAlpha = .55; g.fillStyle = TEMA.red;
    g.fillRect(Math.max(-2, xa), TOP_H, Math.min(w + 2, xb) - Math.max(-2, xa), 2);
    g.globalAlpha = 1;
    g.font = '700 8px ' + TEMA.mono; g.textBaseline = 'middle';
    [[xa, 'IN', pp.ent, 1], [xb, 'OUT', pp.sal, -1]].forEach(([x, r, on, lado]) => {
      if (x < -30 || x > w + 30) return;
      const col = on ? TEMA.red : TEMA.n6, tw = g.measureText(r).width + 6;
      g.fillStyle = col;
      g.fillRect(lado > 0 ? x : x - tw, TOP_H + 1, tw, 11);
      g.fillRect(x - (lado > 0 ? 0 : 1), TOP_H, 1, h - TOP_H);
      g.fillStyle = on ? TEMA.sobreClip : TEMA.n1;
      g.fillText(r, (lado > 0 ? x : x - tw) + 3, TOP_H + 6.5);
    });
  }

  /* La regla de tiempo se refresca SIEMPRE con ésta, y no desde sus propias
     llamadas: las dos leen el mismo scroll y el mismo zoom, y hay una docena de
     sitios que refrescan la de arriba —el scroll, el zoom, mover un marcador,
     el bucle—. Llamarlas por separado es cómo se quedan desincronizadas. */
  renderReglaTiempo();
}
/* ---------- reordenar pistas arrastrando la cabecera ----------
   No había forma de cambiar el orden: ni arrastrando ni por menú. Se arrastra
   la cabecera arriba o abajo, una línea marca dónde va a caer, y se mueven
   TODAS las pistas seleccionadas, conservando su orden relativo. La cabecera no
   se marca como `draggable`: eso es el arrastre HTML5 que ya usa para recibir
   efectos y muestras del navegador, y son dos cosas distintas. */
function arrastrarPistas(e, i, colapsarSiNoMueve) {
  const box = $('#heads');
  if (!box || P.tracks.length < 2) return;
  const y0 = e.clientY;
  let linea = null, destino = -1, movido = false;
  /* Alturas y bordes de cada cabecera en coordenadas de página, medidos una
     vez: durante el gesto no cambia nada de esto. */
  const cajas = [...box.querySelectorAll('.th')].map(n => n.getBoundingClientRect());
  const rBox = box.getBoundingClientRect();
  const idsMovidos = new Set(pistasSeleccionadas().map(t => t.id));

  const hueco = y => {
    // ¿entre qué dos cabeceras cae el puntero?
    for (let k = 0; k < cajas.length; k++) if (y < cajas[k].top + cajas[k].height / 2) return k;
    return cajas.length;
  };
  arrastre(e, {
    umbral: 5,
    onMove: ev => {
      if (!movido) {
        movido = true;
        box.classList.add('reord');
        linea = el('div', 'thline');
        box.appendChild(linea);
      }
      destino = hueco(ev.clientY);
      const y = destino < cajas.length ? cajas[destino].top : cajas[cajas.length - 1].bottom;
      linea.style.top = (y - rBox.top + box.scrollTop) + 'px';
    },
    onEnd: () => {
      box.classList.remove('reord');
      if (linea) linea.remove();
      if (!movido) { if (colapsarSiNoMueve) selectChannel('trk', i); return; }
      if (destino < 0) return;
      /* Cuántas de las pistas que se mueven estaban ANTES del punto de destino:
         al sacarlas de la lista, el índice de inserción baja otras tantas. */
      const antes = P.tracks.slice(0, destino).filter(t => idsMovidos.has(t.id)).length;
      const dest = destino - antes;
      const mover = P.tracks.filter(t => idsMovidos.has(t.id));
      const resto = P.tracks.filter(t => !idsMovidos.has(t.id));
      if (dest === P.tracks.indexOf(mover[0]) && mover.length === P.tracks.length) return;
      const nuevo = resto.slice(0, dest).concat(mover, resto.slice(dest));
      if (nuevo.every((t, k) => t === P.tracks[k])) return;   // no se ha movido nada
      H.push();
      P.tracks = nuevo;
      V.selTrack = clamp(P.tracks.findIndex(t => idsMovidos.has(t.id)), 0, P.tracks.length - 1);
      /* El grafo no cambia de forma —las mismas pistas, los mismos
         dispositivos—: el orden sólo decide en qué orden se suman las pistas
         en su grupo, y eso no se oye. Ya no se reconstruye (UN CAMBIO, SU
         PISTA; con una Drum Aux, sí: el pad se lo queda la primera). */
      E.rehacer(); renderAll();
      toast(mover.length === 1 ? `«${mover[0].name}» movida` : `${mover.length} pistas movidas`);
    }
  });
}

/* Qué ES esta pista, en una palabra, para el rótulo de su cabecera. La maqueta
   de Lord Labsubs pone «BATERÍA» debajo del nombre y no «MIDI»: lo que importa
   no es el tipo técnico sino qué suena ahí, así que en una pista MIDI se
   enseña el nombre del instrumento que lleve puesto. */
/* DOBLE CLIC EN LA CABECERA DE UNA PISTA: su Cadena, en el panel de detalle y
   desplegado (Lord Labsubs, 4-oct-2026). Se cuenta a mano —dos pulsaciones
   en menos de 420 ms y a menos de 8 px—, porque el primer clic repinta las
   cabeceras y el `dblclick` del navegador no llega nunca. No hace falta mirar
   si las dos son de la misma pista: entre dos cabeceras está el tirador de
   alto, 7 px que no cuentan, así que dos pulsaciones en pistas distintas
   quedan siempre a 8 o más. Un arrastre no cuenta como primera mitad
   (`RST_ARRASTRE_PREV`): soltar una pista que se acaba de mover y pulsar otra
   vez no abre nada. */
const TH_DBL = { t: 0, x: 0, y: 0 };
function dobleEnCabecera(e) {
  const ahora = performance.now();
  const doble = ahora - TH_DBL.t < 420 && !RST_ARRASTRE_PREV
    && Math.abs(e.clientX - TH_DBL.x) < 8 && Math.abs(e.clientY - TH_DBL.y) < 8;
  Object.assign(TH_DBL, { t: doble ? 0 : ahora, x: e.clientX, y: e.clientY });
  return doble;
}
function abrirDetallePista(i) {
  selectChannel('trk', i);
  plegarDetalle(false);
  showDetail('ch');
}
function renderHeads() {
  const box = $('#heads');
  /* Con la automatización oculta, el selector tampoco se enseña: era lo único
     que seguía ocupando sitio en la cabecera para algo que no está a la vista.
     Vuelve con A. */
  const verAuto = autoVisible();
  box.innerHTML = ''; const inner = el('div'); inner.style.position = 'absolute';
  inner.style.left = 0; inner.style.right = 0; inner.style.top = 0;
  if (P.transp) inner.appendChild(transpCabecera());      // siempre arriba del todo
  P.tracks.forEach((t, i) => {
    const esGrupo = t.type === 'group';
    const d = el('div', 'th' + (esGrupo ? ' grp' : '') + (pistaSinAudio(t) ? ' sinaudio' : '')
      + (V.selKind === 'trk' && pistaSeleccionada(t) ? ' sel' : '')
      + (V.selKind === 'trk' && i === V.selTrack ? ' foco' : '')
      + (mcuEnBanco(t) ? ' mcu' : '') + (pushEnBanco(t) ? ' push' : ''));
    d._t = t; d._i = i;             // (19-dic-2026) para pintarSeleccion(): de qué pista es
    d.style.height = TH(t) + 'px';
    d.innerHTML = `<div class="cc" style="background:${colPista(t.color)}"></div>
      <div class="r1">
        <input class="nm">
        <button class="mb a${t.arm ? ' on' : ''}" title="${T(esGrupo ? 'Armar: graba en clips lo que llega al grupo' : 'Armar')}">●</button>
        <button class="mb m${t.mute ? ' on' : ''}" title="${T('Silenciar')}">M</button>
        <button class="mb s${t.solo ? ' on' : ''}" title="Solo">S</button>
      </div>
      <div class="r2">
        ${t.daux ? '<button class="dax"></button>' : ''}
        ${t.cong ? '<button class="cng">❄</button>' : ''}
        <span class="fdcaja fdh"><i class="fdluz"></i><input type="range" class="fader" min="0" max="1" step="0.0005" value="${meterNorm(t.vol)}"></span>
        <span class="db">${t.vol.toFixed(1)}</span>
      </div>
      ${verAuto ? `<div class="r3">
        <select class="asel adev" title="Dispositivo"></select>
        <select class="asel apar${t.autoView ? ' on' : ''}" title="Parámetro"></select>
      </div>` : ''}
      <div class="thResize"></div>`;
    cabeceraTomas(d, t);            // CARRIL DE TOMAS: las filas, con su nombre y su altavoz
    d.onpointerdown = e => {
      if (e.target.closest('input,button,select,.thResize,.rst')) return;
      /* Sólo el clic izquierdo sin modificadores: con ⇧ o ⌘ se está
         seleccionando un tramo, y eso no es la primera mitad de nada. */
      if (e.button === 0 && !(e.shiftKey || e.metaKey || e.ctrlKey || e.altKey)) {
        if (dobleEnCabecera(e)) { abrirDetallePista(i); return; }
      } else TH_DBL.t = 0;
      /* Pulsar sin modificador sobre una pista que YA está dentro de una
         selección de varias no la deshace: si lo hiciera, arrastrar el grupo
         sería imposible —el gesto empieza pulsando una de ellas—. La selección
         se reduce a esa pista al soltar, y sólo si no se ha arrastrado. */
      if (gestoMenu(e)) { if (!enSeleccionVarias(t)) seleccionarPistas(i, null); return; }
      const conMod = e.shiftKey || e.metaKey || e.ctrlKey;
      const enGrupo = !conMod && V.selKind === 'trk' && V.pistasSel.has(t.id) && V.pistasSel.size > 1;
      if (!enGrupo) seleccionarPistas(i, e);
      if (e.button === 0) arrastrarPistas(e, i, enGrupo);
    };
    dropTarget(d, () => i);
    /* Drum Aux: su pad, en su color, y el menú para cambiarlo. */
    const dax = d.querySelector('.dax');
    if (dax) {
      dax.textContent = '◆ ' + (dauxFuente(t) ? dauxNomPad(dauxFuente(t)) : T('sin pad'));
      dax.title = 'Drum Aux · ' + dauxNombreFuente(t) + ' · ' + T('clic para elegir el pad');
      dax.style.setProperty('--dax', colPista(t.color));
      dax.onclick = e => { e.stopPropagation(); menuFuenteDrumAux(dax, t); };
    }
    /* Congelada: el ❄ dice si está al día y abre lo que se puede hacer. */
    const cngB = d.querySelector('.cng');
    if (cngB) congBoton(cngB, t);
    d.querySelector('.nm').value = t.name;   // por el DOM, no dentro del HTML: un nombre es texto, nunca marcado
    /* Renombrar es un cambio del proyecto: sin H.push() no se podía deshacer,
       no salía el «modificado» ni entraba en la copia automática (15-dic-2026,
       de una auditoría de fuera; el mezclador ya lo hacía). */
    d.querySelector('.nm').onchange = e => {
      const v = e.target.value;
      if (v === t.name) return;
      H.push(); t.name = v; renderAll();
    };
    /* TABULADOR en el nombre: guarda éste y pasa al de la pista de al lado
       (⇧ a la anterior), para nombrar una tras otra sin tocar el ratón. Guardar
       es soltar el campo —`blur` dispara el `change` de arriba—, y como
       renderAll() repinta DIFERIDO hay que forzarlo con repintarYa() antes de
       buscar el campo siguiente: el de antes de repintar ya no está en el
       documento. En los extremos manda el tabulador de siempre. */
    d.querySelector('.nm').onkeydown = e => {
      if (e.key !== 'Tab') return;
      const j = i + (e.shiftKey ? -1 : 1);
      if (j < 0 || j >= P.tracks.length) return;
      e.preventDefault(); e.stopPropagation();
      e.target.blur(); repintarYa();
      const sig = $('#heads').querySelectorAll('.th .nm')[j];
      if (sig) { sig.focus(); sig.select(); }
    };
    d.querySelector('.mb.a').onclick = () => conmutarArmado(t);
    d.querySelector('.mb.m').onclick = () => {
      t.mute = !t.mute; multiConmutar(t, 'mute', t.mute);
      E.applyMix(); renderHeads(); renderMixer();
    };
    d.querySelector('.mb.s').onclick = e => {
      if (e.shiftKey) { soloExclusivo(t); return; }
      t.solo = !t.solo; multiConmutar(t, 'solo', t.solo);
      E.applyMix(); renderHeads(); renderMixer();
    };
    d.querySelector('.mb.s').title = T('Solo') + ' · ' + T(SOLO_EXCL_AYUDA);
    t._faderTh = { el: faderVivo(d.querySelector('.fader')), tx: d.querySelector('.db') };
    /* El de la cabecera no se mapea —ya lo hace el de la tira—, pero sí sigue
       a la automatización y lleva su marca. */
    if (mapRef(t)) autoVerRegistrar(t._faderTh.el, 'param|' + mapRef(t) + '|vol', v => verFader(t, v));
    d.querySelector('.fader').addEventListener('pointerdown', () => multiEmpezar(t, 'vol', null));
    d.querySelector('.fader').oninput = e => arecToca(t, 'vol', () => {
      t.vol = clamp(meterDb(+e.target.value), MTR_BOT, MTR_TOP);
      multiAplicar(t, 'vol', null, MTR_BOT, MTR_TOP);
      d.querySelector('.db').textContent = t.vol.toFixed(1);
      E.applyMix(); sincronizarFader(t);
    });
    restaurable(d.querySelector('.fader'), () => deFabrica('master.vol'),
      v => { H.push(); arecToca(t, 'vol', () => { t.vol = v; E.applyMix(); }); renderAll(); });
    // selector del carril de automatización visible
    /* Selector de automatización en DOS pasos: primero el dispositivo, luego
       su parámetro. Con una sola lista, aunque estuviera agrupada, había que
       recorrer más de cien entradas para llegar a un mando del instrumento.
       Y lo que ya tiene datos escritos se marca en ámbar —en los dos
       desplegables— para poder ver de un vistazo dónde hay automatización sin
       tener que abrirlos uno a uno. */
    const adev = d.querySelector('.adev'), apar = d.querySelector('.apar');
    if (adev && apar) {
      /* Los grupos se listan SIN fabricar sus carriles: sólo hacen falta los
         nombres y cuáles tienen datos, y eso se sabe mirando las pocas claves
         escritas en `t.auto`. Los carriles del dispositivo elegido se
         construyen al abrir el segundo desplegable, no antes. */
      const grupos = autoGruposLigeros(t);
      const conDatos = l => ((t.auto && t.auto[l.k] && t.auto[l.k].length) || 0);
      const etiquetaLane = l => (l.sec ? T(l.sec) + ' · ' : '') + T(l.n);
      const opcion = (v, txt, marcado) => {
        const o = document.createElement('option');
        o.value = v; o.textContent = (marcado ? '● ' : '') + txt;
        if (marcado) o.style.color = TEMA.amber;
        return o;
      };
      // qué grupo está a la vista: el del carril abierto, o el último elegido
      const laneActual = t.autoView ? autoLane(t, t.autoView) : null;
      const nombreGrupo = laneActual ? laneActual.grupo
        : (t._autoGrupo && grupos.some(g => g.n === t._autoGrupo) ? t._autoGrupo
          : (grupos.find(g => g.datos) || grupos[0] || { n: '' }).n);
      t._autoGrupo = nombreGrupo;
      const grupo = grupos.find(g => g.n === nombreGrupo) || grupos[0];
      // el recuadro toma el color de la familia del dispositivo elegido
      const fam = autoFamiliaGrupo(t, nombreGrupo);
      const fila = adev.parentElement;
      if (fila) fila.className = 'r3' + (fam ? ' fam-' + fam : '');

      grupos.forEach(g => adev.appendChild(opcion(g.n, g.n === 'Mezclador' ? T(g.n) : g.n, g.datos)));
      adev.value = nombreGrupo;
      adev.classList.toggle('on', !!(grupo && grupo.datos));
      // cabe poco: el nombre entero va en el tooltip
      adev.title = nombreGrupo + (grupo && grupo.datos ? ' · con automatización escrita' : '');

      /* El segundo se llena al abrirlo, no al pintar: construirlo entero en
         cada repintado con un instrumento de sesenta mandos costaba medido más
         del doble en `renderHeads`. Cerrado sólo hace falta lo que se ve. */
      const llenarPar = () => {
        if (apar.dataset.lleno) return;
        apar.dataset.lleno = '1';
        apar.innerHTML = '';
        apar.appendChild(opcion('', T('— ninguno —'), false));
        const g2 = autoGrupos(t).find(x => x.n === nombreGrupo);
        /* Con noventa y siete mandos —FMDrums y sus ocho pads— una lista plana
           no se puede recorrer. Los que declaran sección van dentro de su
           `<optgroup>`, que es la misma regla que sigue la matriz de
           modulación con sus veintiún destinos. Los que no la declaran quedan
           sueltos arriba, en el orden en que se declaran. */
        const secs = new Map();
        (g2 ? g2.lanes : []).forEach(l => {
          const n = conDatos(l);
          const o = opcion(l.k, (l.sec ? T(l.n) : etiquetaLane(l)) + (n ? ' · ' + n : ''), !!n);
          if (!l.sec) { apar.appendChild(o); return; }
          let og = secs.get(l.sec);
          if (!og) {
            og = document.createElement('optgroup');
            og.label = T(l.sec);
            secs.set(l.sec, og);
            apar.appendChild(og);
          }
          og.appendChild(o);
        });
        apar.value = t.autoView || '';
      };
      if (t.autoView && laneActual) {
        const n = conDatos(laneActual);
        apar.appendChild(opcion(t.autoView, etiquetaLane(laneActual) + (n ? ' · ' + n : ''), !!n));
        apar.title = (laneActual.grupo ? laneActual.grupo + ' · ' : '')
          + (laneActual.sec ? T(laneActual.sec) + ' · ' : '') + T(laneActual.n)
          + (n ? ' · ' + n + ' ' + T(n > 1 ? 'puntos' : 'punto') : ' · ' + T('sin puntos'));
      } else {
        apar.appendChild(opcion('', T('— ninguno —'), false));
      }
      // pointerdown cubre el ratón y focus el teclado: un select recibe el foco
      // antes de cualquier tecla, así que un tercer oyente para keydown sobraba
      apar.onpointerdown = llenarPar;
      apar.onfocus = llenarPar;

      adev.onchange = e => {
        t._autoGrupo = e.target.value;
        const g2 = autoGrupos(t).find(x => x.n === e.target.value);
        /* Al cambiar de dispositivo se abre su primer carril CON datos —si lo
           hay— y no el primero de la lista: si no, elegir un dispositivo que ya
           tiene trabajo dentro te dejaba mirando un carril vacío. */
        const l2 = g2 && ((g2.lanes.find(conDatos)) || g2.lanes[0]);
        t.autoView = l2 ? l2.k : null;
        renderHeads(); renderLanes();
      };
      apar.onchange = e => { t.autoView = e.target.value || null; renderHeads(); renderLanes(); };
      adev.onmousedown = e => e.stopPropagation();
      apar.onmousedown = e => e.stopPropagation();
    }
    /* La altura. Con VARIAS PISTAS SELECCIONADAS y ésta entre ellas, todas
       toman la altura que se arrastra —la misma, no el mismo incremento: lo
       que se busca al seleccionar varias y estirar una es que queden
       iguales—, como el fader con `multiGrupo`. Un solo paso de deshacer. */
    d.querySelector('.thResize').onpointerdown = e => {
      e.preventDefault(); const y0 = e.clientY, h0 = t.h; let noted = false;
      const todas = multiGrupo(t) || [t];
      arrastre(e, {
        umbral: 2,
        onMove: ev => {
          if (!noted) { noted = true; H.push(); }
          const h = clamp(h0 + (ev.clientY - y0) / V.vz, 30, 300);
          todas.forEach(x => { x.h = h; });
          invalidar('heads', 'lanes');
        }
      });
    };
    d.oncontextmenu = e => { e.preventDefault(); trackMenu(e, i); };
    { const vr = vcaRaya(t); if (vr) d.appendChild(vr); }
    { const rm = retMarca(t); if (rm) d.querySelector('.r1').prepend(rm); }   // RETARDO DE PISTA
    { const em = enlaceMarca(t); if (em) d.querySelector('.r1').prepend(em); }
    // sin medidor en la cabecera: las referencias viejas se sueltan para que
    // meters() no pinte sobre nodos de un render anterior
    t._meterL = t._meterR = null;
    inner.appendChild(d);
  });
  (P.vcas || []).forEach((v, k) => inner.appendChild(vcaCabecera(v, k)));     // los VCA, debajo de las pistas
  box.appendChild(inner); box._inner = inner;
  inner.style.transform = `translateY(${-$('#lanesWrap').scrollTop}px)`;
}

function repLen(c, t) { return bucLen(c); }

})(); // ── fin de los nombres propios
