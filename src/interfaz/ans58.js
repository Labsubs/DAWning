/* ============================================================================
   ANS58 · la miniatura del panel y el EDITOR de la placa
   La miniatura es un lienzo `lefovis`, así que `lefoVisores` la repinta en
   cada fotograma con `VISORES.ans58`: la placa —cacheada por su cadena— y
   las líneas de lectura de las voces que suenan. Pulsarla abre el editor.

   EL EDITOR es una ventana a pantalla completa: la placa entera, 720 filas
   por 256 columnas, con las octavas a la izquierda y el tiempo arriba.
   Tres herramientas —RASCAR, que quita masilla y deja pasar la luz; UNTAR,
   que la vuelve a poner; y LÍNEA, que rasca un trazo recto, el glissando—,
   el grosor en filas, la intensidad —cuánta masilla se quita— y la rejilla,
   LIBRE o SEMITONOS. Cada trazo se aplica al soltar: se guarda en el
   proyecto con `H.push()` delante —⌘Z fuera del editor lo deshace— y viaja
   al worklet una vez, no en cada punto. Dentro, ⌘Z deshace trazo a trazo con
   su propia pila, porque el deshacer de la casa rehace el proyecto entero y el
   editor se quedaría mirando un dispositivo que ya no existe.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ansManejador, ansRgb, ansMiniLienzo, ansPintarLienzo, ansMiniatura, ansLecturas, ansCerrarEditor, ansEditor });
Object.defineProperties(globalThis, { ANS_ED: { get: () => ANS_ED, set: v => { ANS_ED = v; }, enumerable: true, configurable: true } });
function ansManejador(dev) {
  if (typeof E === 'undefined' || !E || !E.nodes) return null;
  const t = (P.tracks || []).find(x => x.inst === dev);
  const h = t && E.nodes.get(t.id);
  return h && h.inst ? h.inst : null;
}
/* Un color del tema en [r, g, b]: los tokens vienen en #hex o en rgb(). */
function ansRgb(c) {
  c = String(c || '').trim();
  if (c[0] === '#') { const h = c.length === 4 ? c.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : c; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) || 0); }
  const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
}
/* La miniatura NO se escala de la placa entera: 720 filas en 150 píxeles, con
   suavizado, promedian una línea de una fila hasta hacerla desaparecer. Cada
   píxel se queda con la celda MÁS rascada de las que cubre. */
const ANS_MINIS = new Map();
function ansMiniLienzo(u8, clave, W, H) {
  const k = clave + '|' + W + 'x' + H + '|' + (TEMA.n0 || '');
  if (ANS_MINIS.has(k)) return ANS_MINIS.get(k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const fo = ansRgb(TEMA.n0 || '#0C0E10'), lu = ansRgb(pantFam('ans58') || colorFam('ans58') || '#E86A33');
  for (let x = 0; x < W; x++) {
    const c0 = Math.floor(x * ANS_COLS_UI / W), c1 = Math.max(c0 + 1, Math.floor((x + 1) * ANS_COLS_UI / W));
    for (let y = 0; y < H; y++) {
      const r1 = ANS_FILAS_UI - Math.floor(y * ANS_FILAS_UI / H), r0 = Math.min(r1 - 1, ANS_FILAS_UI - Math.floor((y + 1) * ANS_FILAS_UI / H));
      let m = 0;
      for (let c = c0; c < c1 && c < ANS_COLS_UI; c++) { const o = c * ANS_FILAS_UI; for (let r = Math.max(0, r0); r < r1; r++) if (u8[o + r] > m) m = u8[o + r]; }
      const v = m / 15, i = (y * W + x) * 4;
      d[i] = fo[0] + (lu[0] - fo[0]) * v; d[i + 1] = fo[1] + (lu[1] - fo[1]) * v; d[i + 2] = fo[2] + (lu[2] - fo[2]) * v; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  if (ANS_MINIS.size > 6) ANS_MINIS.delete(ANS_MINIS.keys().next().value);
  ANS_MINIS.set(k, cv);
  return cv;
}
/* La placa entera, para el editor: un píxel por celda y la fila 0 abajo. La
   masilla es el fondo del tema y la luz, el color de la familia sobre
   pantalla, mezclados según lo rascada que esté cada celda. */
function ansPintarLienzo(cv, u8) {
  const g = cv.getContext('2d'), im = g.createImageData(ANS_COLS_UI, ANS_FILAS_UI), d = im.data;
  const fo = ansRgb(TEMA.n0 || '#0C0E10'), lu = ansRgb(pantFam('ans58') || colorFam('ans58') || '#E86A33');
  for (let c = 0; c < ANS_COLS_UI; c++) for (let r = 0; r < ANS_FILAS_UI; r++) {
    const v = u8[c * ANS_FILAS_UI + r] / 15, i = ((ANS_FILAS_UI - 1 - r) * ANS_COLS_UI + c) * 4;
    d[i] = fo[0] + (lu[0] - fo[0]) * v; d[i + 1] = fo[1] + (lu[1] - fo[1]) * v; d[i + 2] = fo[2] + (lu[2] - fo[2]) * v; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
function ansMiniatura(dev, apply) {
  const cv = el('canvas', 'lefovis ansmini');
  const W = 240, H = 150;
  cv.width = W * 2; cv.height = H * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + H + 'px;display:block;cursor:pointer;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev;
  cv.title = T('Pulsa para abrir la placa y pintarla');
  cv.onclick = () => ansEditor(dev, apply);
  return cv;
}
/* Las líneas de lectura: dónde va cada voz, de 0 a 1. */
function ansLecturas(g, dev, x0, y0, w, h, grueso) {
  const m = ansManejador(dev), est = m && m.est;
  if (!est || !est.pos) return;
  g.strokeStyle = TEMA.ink || '#FFFFFF'; g.lineWidth = grueso;
  est.pos.forEach(p => { const x = x0 + p * w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); });
}
let ANS_ED = null;
function ansCerrarEditor() {
  if (!ANS_ED) return;
  const e = ANS_ED; ANS_ED = null;
  cancelAnimationFrame(e.raf);
  removeEventListener('keydown', e.teclas, true);
  removeEventListener('resize', e.medir);
  removeEventListener('paste', e.pegar, true);
  if (e.cerrarImg) e.cerrarImg(false);
  if (e.escuchando) e.escuchar(false);
  e.ov.remove();
}
function ansEditor(dev, apply) {
  ansCerrarEditor();
  const u8 = ansDescodificar(dev.params.placa).slice();
  const deshacer = [];
  const E2 = { u8, herr: 0, grosor: 3, intens: 15, rejilla: 0, escuchando: false, id: null };
  const ov = el('div', 'ansed fam-' + familiaDev('ans58'));
  const barra = el('div', 'ansbar');
  const tit = el('span', 'anstit'); tit.textContent = 'ANS58 · ' + T('PLACA');
  barra.appendChild(tit);
  const boton = (txt, fn, tit2) => { const b = el('button', 'pill', txt); if (tit2) b.title = T(tit2); b.onclick = fn; barra.appendChild(b); return b; };
  const herrs = [
    boton('RASCAR', () => ponHerr(0), 'Quita masilla: deja pasar la luz y suena (R)'),
    boton('UNTAR', () => ponHerr(1), 'Vuelve a poner masilla: calla (U)'),
    boton('LÍNEA', () => ponHerr(2), 'Rasca un trazo recto: un glissando (L)')
  ];
  const ponHerr = i => { E2.herr = i; herrs.forEach((b, k) => b.classList.toggle('on', k === i)); };
  ponHerr(0);
  const deslizador = (rot, min, max, v, fn) => {
    const w = el('label', 'ansdesl'); w.appendChild(el('span', '', rot));
    const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.value = v;
    const lec = el('span', 'anslec'); lec.textContent = v;
    r.oninput = () => { lec.textContent = r.value; fn(+r.value); };
    w.append(r, lec); barra.appendChild(w); return r;
  };
  deslizador('Grosor', 1, 36, E2.grosor, v => E2.grosor = v);
  deslizador('Intensidad', 1, 15, E2.intens, v => E2.intens = v);
  /* Las placas de muestra: elegir una sustituye la placa entera, con su
     deshacer como cualquier trazo. */
  const selP = document.createElement('select'); selP.className = 'num ansplacas';
  selP.title = T('Placas de muestra: sustituyen la placa entera. Se deshace con ⌘Z');
  const o0 = el('option', '', 'PLACAS…'); o0.value = ''; selP.appendChild(o0);
  ANS_PLACAS.forEach(([nom], i) => { const o = el('option', '', nom); o.value = i; selP.appendChild(o); });
  selP.onchange = () => {
    const i = selP.value; selP.value = '';
    if (i === '') return;
    aPila(); H.push(); u8.set(ANS_PLACAS[+i][1]()); guardar(); pintar(true);
  };
  barra.appendChild(selP);
  /* La imagen: una foto o un dibujo, leídos como placa. Lo claro deja pasar la
     luz y suena; lo oscuro es masilla. Se ajusta en una segunda barra antes de
     aceptar, y mientras tanto la placa se ve y se oye como quedaría. */
  const inpImg = document.createElement('input'); inpImg.type = 'file'; inpImg.accept = 'image/*'; inpImg.style.display = 'none';
  barra.appendChild(inpImg);
  inpImg.onchange = () => { const f = inpImg.files && inpImg.files[0]; inpImg.value = ''; if (f) E2.abrirImagen(f); };
  boton('IMAGEN…', () => inpImg.click(), 'Lee una imagen como placa: lo claro suena. También se puede soltar o pegar encima');
  const bRej = boton('LIBRE', () => { E2.rejilla = 1 - E2.rejilla; bRej.textContent = T(E2.rejilla ? 'SEMITONOS' : 'LIBRE'); bRej.classList.toggle('on', !!E2.rejilla); }, 'Rejilla: LIBRE pinta en sextos de semitono; SEMITONOS encaja el trazo en el semitono');
  const guardar = () => {
    const txt = ansCodificar(u8);
    dev.params.placa = txt; apply('placa', txt);
  };
  const aPila = () => { deshacer.push(u8.slice()); if (deshacer.length > 40) deshacer.shift(); };
  const bDes = boton('DESHACER', () => { if (!deshacer.length) return; u8.set(deshacer.pop()); guardar(); pintar(true); }, 'Deshace el último trazo (⌘Z)');
  let borrarArmado = 0;
  const bBor = boton('BORRAR TODO', () => {
    if (Date.now() - borrarArmado > 3000) { borrarArmado = Date.now(); bBor.textContent = T('¿SEGURO?'); setTimeout(() => { bBor.textContent = T('BORRAR TODO'); }, 3000); return; }
    borrarArmado = 0; bBor.textContent = T('BORRAR TODO');
    aPila(); H.push(); u8.fill(0); guardar(); pintar(true);
  }, 'Cubre la placa entera de masilla. Pulsa dos veces');
  E2.escuchar = on => {
    const h = ansManejador(dev); if (!h) return;
    try { if (typeof ctx !== 'undefined' && ctx && ctx.state !== 'running') ctx.resume(); } catch (e) { globalThis.calla?.(e) }
    if (on && !E2.id) E2.id = h.noteOn(ctx.currentTime + 0.01, 60, 100);
    else if (!on && E2.id) { h.noteOff(ctx.currentTime + 0.01, E2.id); E2.id = null; }
    E2.escuchando = on; bEsc.classList.toggle('on', on);
  };
  const bEsc = boton('ESCUCHAR', () => E2.escuchar(!E2.escuchando), 'Toca Do4 mientras esté encendido: la placa tal como está pintada (espacio)');
  const hueco = el('span', 'anshueco'); barra.appendChild(hueco);
  boton('CERRAR', () => ansCerrarEditor(), 'Cierra el editor (Esc)').classList.add('ansvivo');
  bEsc.classList.add('ansvivo'); hueco.classList.add('ansvivo');

  /* ---- La segunda barra: la imagen, antes de aceptarla ----
     La imagen se estira a la placa entera en el tiempo y, en altura, a las
     octavas que se elijan: su borde de abajo es el Grave y el de arriba, el
     Agudo. El brillo se autonivela —del 1 % más oscuro al 1 % más claro—, así
     que una foto apagada rinde igual que una contrastada; el Umbral manda a la
     masilla todo lo que no llegue, y es lo que separa un dibujo de un ruido. */
  const bImg = el('div', 'ansbar ansimg');
  bImg.appendChild(el('span', 'anstit', 'IMAGEN'));
  const IM = { img: null, base: null, lo: 2, hi: 9, umbral: 20, inv: false };
  const deslImg = (rot, min, max, v, fmt, fn, tit2) => {
    const w = el('label', 'ansdesl'); w.appendChild(el('span', '', rot)); if (tit2) w.title = T(tit2);
    const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.value = v;
    const lec = el('span', 'anslec'); lec.textContent = fmt(v);
    const o = { r, pon: x => { r.value = x; lec.textContent = fmt(x); } };
    r.oninput = () => { lec.textContent = fmt(+r.value); fn(+r.value); leerImg(); };
    r.onchange = () => oirImg();
    w.append(r, lec); bImg.appendChild(w); return o;
  };
  const dLo = deslImg('Grave', 0, 9, IM.lo, v => 'C' + v, v => { IM.lo = v; if (IM.hi <= v) { IM.hi = v + 1; dHi.pon(IM.hi); } }, 'La octava del borde de abajo de la imagen');
  const dHi = deslImg('Agudo', 1, 10, IM.hi, v => 'C' + v, v => { IM.hi = v; if (IM.lo >= v) { IM.lo = v - 1; dLo.pon(IM.lo); } }, 'La octava del borde de arriba de la imagen');
  deslImg('Umbral', 0, 90, IM.umbral, v => v + ' %', v => { IM.umbral = v; }, 'Lo que no llegue a este brillo se queda en masilla y calla');
  const bImgBoton = (txt, fn, tit2) => { const b = el('button', 'pill', txt); if (tit2) b.title = T(tit2); b.onclick = fn; bImg.appendChild(b); return b; };
  const bInv = bImgBoton('INVERTIR', () => { IM.inv = !IM.inv; bInv.classList.toggle('on', IM.inv); leerImg(); oirImg(); }, 'Lo oscuro suena y lo claro calla: para dibujos con tinta sobre papel');
  bImg.appendChild(el('span', 'anshueco'));
  bImgBoton('ACEPTAR', () => cerrarImg(true), 'Deja la imagen en la placa. Se deshace con ⌘Z (Intro)');
  bImgBoton('CANCELAR', () => cerrarImg(false), 'Vuelve a la placa de antes (Esc)');
  const lienzoImg = document.createElement('canvas');
  const leerImg = () => {
    if (!IM.img) return;
    const r0 = IM.lo * 72, r1 = Math.min(ANS_FILAS_UI, IM.hi * 72), nf = r1 - r0;
    lienzoImg.width = ANS_COLS_UI; lienzoImg.height = nf;
    const g = lienzoImg.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, ANS_COLS_UI, nf); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(IM.img, 0, 0, ANS_COLS_UI, nf);
    const d = g.getImageData(0, 0, ANS_COLS_UI, nf).data, n = ANS_COLS_UI * nf;
    const L = new Float32Array(n), hist = new Uint32Array(256);
    let cuenta = 0;
    for (let i = 0; i < n; i++) {
      const l = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
      L[i] = l;
      if (d[i * 4 + 3] > 8) { hist[Math.min(255, Math.round(l))]++; cuenta++; }
    }
    let bajo = 0, alto = 255, acc = 0;
    for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc > cuenta * 0.01) { bajo = k; break; } }
    acc = 0;
    for (let k = 255; k >= 0; k--) { acc += hist[k]; if (acc > cuenta * 0.01) { alto = k; break; } }
    if (alto - bajo < 8) { bajo = 0; alto = 255; }   // una imagen lisa se lee tal cual
    const u = IM.umbral / 100;
    u8.fill(0);
    for (let y = 0; y < nf; y++) {
      const fila = r1 - 1 - y;
      for (let c = 0; c < ANS_COLS_UI; c++) {
        const i = y * ANS_COLS_UI + c;
        let v = (L[i] - bajo) / (alto - bajo);
        v = v < 0 ? 0 : v > 1 ? 1 : v;
        if (IM.inv) v = 1 - v;
        v = (v * d[i * 4 + 3] / 255 - u) / (1 - u);
        if (v > 0) u8[c * ANS_FILAS_UI + fila] = Math.round(v * 15);
      }
    }
    pintar(true);
  };
  /* Mientras se ajusta, el motor ya suena con la vista previa, pero el
     proyecto no se toca: no hay nada que deshacer hasta ACEPTAR. */
  const oirImg = () => { const h = ansManejador(dev); if (h && IM.img) h.set('placa', ansCodificar(u8)); };
  const ponerImg = im => {
    if (!IM.img) { IM.base = u8.slice(); ov.classList.add('conimg'); }
    IM.img = im; leerImg(); oirImg();
    E2.medir();
  };
  const cerrarImg = acepta => {
    if (!IM.img) return;
    if (acepta) { const nuevo = u8.slice(); u8.set(IM.base); aPila(); H.push(); u8.set(nuevo); guardar(); }
    else { u8.set(IM.base); const h = ansManejador(dev); if (h) h.set('placa', dev.params.placa); }
    IM.img = null; IM.base = null; ov.classList.remove('conimg');
    if (ANS_ED) E2.medir(); else pintar(true);
  };
  E2.cerrarImg = cerrarImg;
  E2.abrirImagen = f => new Promise(res => {
    if (!f || !/^image\//.test(f.type || '')) { toast(T('Eso no es una imagen')); return res(false); }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); if (ANS_ED === E2) ponerImg(im); res(true); };
    im.onerror = () => { URL.revokeObjectURL(url); toast(T('No se ha podido leer la imagen')); res(false); };
    im.src = url;
  });
  E2.imagen = IM;
  const zona = el('div', 'anszona');
  const cv = document.createElement('canvas'); cv.className = 'ansplaca'; zona.appendChild(cv);
  ov.append(barra, bImg, zona);
  document.body.appendChild(ov);
  E2.ov = ov;
  /* Soltar un archivo de imagen encima, o pegarla: lo mismo que IMAGEN…. */
  ov.addEventListener('dragover', ev => {
    if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return;
    ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = 'copy';
  });
  ov.addEventListener('drop', ev => {
    const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (!f) return;
    ev.preventDefault(); ev.stopPropagation(); E2.abrirImagen(f);
  });
  E2.pegar = ev => {
    if (ANS_ED !== E2) return;
    const it = [...((ev.clipboardData && ev.clipboardData.items) || [])].find(q => q.kind === 'file' && /^image\//.test(q.type));
    if (!it) return;
    ev.preventDefault(); ev.stopPropagation(); E2.abrirImagen(it.getAsFile());
  };
  addEventListener('paste', E2.pegar, true);

  /* Geometría: un margen a la izquierda para las octavas y otro arriba para el
     tiempo; la placa ocupa el resto. Todo en píxeles de lienzo. */
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const MI = 44, MA = 22;
  let G = null;
  E2.medir = () => {
    const r = zona.getBoundingClientRect();
    cv.width = Math.max(200, Math.round(r.width * dpr)); cv.height = Math.max(200, Math.round(r.height * dpr));
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    const x0 = MI * dpr, y0 = MA * dpr;
    G = { x0, y0, w: cv.width - x0 - 4 * dpr, h: cv.height - y0 - 4 * dpr };
    pintar(true);
  };
  const lienzo = document.createElement('canvas'); lienzo.width = ANS_COLS_UI; lienzo.height = ANS_FILAS_UI;
  let sucio = true, linea = null;
  const pintar = todo => { if (todo) sucio = true; };
  const dibujar = () => {
    if (!G) return;
    if (sucio) { ansPintarLienzo(lienzo, u8); sucio = false; }
    const g = cv.getContext('2d');
    g.fillStyle = TEMA.n1 || '#141719'; g.fillRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(lienzo, 0, 0, ANS_COLS_UI, ANS_FILAS_UI, G.x0, G.y0, G.w, G.h);
    // las octavas: una línea en cada Do y su nombre; los semitonos si la rejilla los pide
    const fy = r => G.y0 + G.h * (1 - (r + 0.5) / ANS_FILAS_UI);
    g.font = (11 * dpr) + 'px ' + TEMA.mono;
    for (let r = 0; r <= ANS_FILAS_UI; r += E2.rejilla ? 6 : 72) {
      const esDo = r % 72 === 0, y = G.y0 + G.h * (1 - r / ANS_FILAS_UI);
      g.strokeStyle = esDo ? (TEMA.n5 || '#666') : (TEMA.n3 || '#333'); g.lineWidth = esDo ? dpr : dpr * 0.6;
      g.beginPath(); g.moveTo(G.x0, y); g.lineTo(G.x0 + G.w, y); g.stroke();
      if (esDo && r < ANS_FILAS_UI) { g.fillStyle = TEMA.inkDim || '#AAA'; g.fillText('C' + (r / 72), 6 * dpr, y - 3 * dpr); }
    }
    // el tiempo: compases al tempo, segundos libres
    const p = dev.params, alTempo = +p.sinc > 0.5;
    const total = alTempo ? [1, 2, 4, 8, 16, 32, 64][clamp(Math.round(+p.comp), 0, 6)] : +p.dur;
    const paso = alTempo ? (total >= 16 ? 4 : 1) : (total > 20 ? 5 : total > 4 ? 1 : 0.5);
    g.fillStyle = TEMA.inkDim || '#AAA';
    for (let tq = 0; tq <= total + 1e-9; tq += paso) {
      const x = G.x0 + G.w * (tq / total);
      g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = dpr * 0.6;
      g.beginPath(); g.moveTo(x, G.y0); g.lineTo(x, G.y0 + G.h); g.stroke();
      g.fillText(alTempo ? String(tq / 4 + 1).replace(/\.0+$/, '') : (tq + 's'), x + 3 * dpr, G.y0 - 7 * dpr);
    }
    // el Inicio
    const xi = G.x0 + G.w * (+p.ini / 100);
    g.strokeStyle = colorFam('ans58') || '#E86A33'; g.lineWidth = 2 * dpr; g.setLineDash([6 * dpr, 4 * dpr]);
    g.beginPath(); g.moveTo(xi, G.y0); g.lineTo(xi, G.y0 + G.h); g.stroke(); g.setLineDash([]);
    // la línea que se está trazando
    if (linea) {
      g.strokeStyle = TEMA.ink || '#FFF'; g.lineWidth = dpr;
      g.beginPath(); g.moveTo(G.x0 + (linea.c0 + 0.5) / ANS_COLS_UI * G.w, fy(linea.r0)); g.lineTo(G.x0 + (linea.c1 + 0.5) / ANS_COLS_UI * G.w, fy(linea.r1)); g.stroke();
    }
    ansLecturas(g, dev, G.x0, G.y0, G.w, G.h, 2 * dpr);
  };
  const bucle = () => { dibujar(); E2.raf = requestAnimationFrame(bucle); };

  /* El pincel: una elipse en celdas que en pantalla es un círculo. El grosor
     son filas; las columnas salen de la proporción de la celda. */
  const celda = ev => {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) * dpr, y = (ev.clientY - r.top) * dpr;
    const c = clamp(Math.floor((x - G.x0) / G.w * ANS_COLS_UI), 0, ANS_COLS_UI - 1);
    let f = clamp(Math.floor((1 - (y - G.y0) / G.h) * ANS_FILAS_UI), 0, ANS_FILAS_UI - 1);
    if (E2.rejilla) f = clamp(Math.round(f / 6) * 6, 0, ANS_FILAS_UI - 1);
    return { c, r: f };
  };
  const sello = (c, r, borra) => {
    const rf = (E2.grosor - 1) / 2;
    const celH = G.h / ANS_FILAS_UI, celW = G.w / ANS_COLS_UI;
    const rc = rf * celH / celW;
    const f0 = Math.floor(r - rf), f1 = Math.ceil(r + rf), c0 = Math.floor(c - rc), c1 = Math.ceil(c + rc);
    for (let cc = c0; cc <= c1; cc++) for (let ff = f0; ff <= f1; ff++) {
      if (cc < 0 || cc >= ANS_COLS_UI || ff < 0 || ff >= ANS_FILAS_UI) continue;
      const dx = rc > 0 ? (cc - c) / (rc + 0.5) : 0, dy = rf > 0 ? (ff - r) / (rf + 0.5) : 0;
      if (dx * dx + dy * dy > 1.0001) continue;
      const i = cc * ANS_FILAS_UI + ff;
      u8[i] = borra ? 0 : Math.max(u8[i], E2.intens);
    }
  };
  const trazo = (a, b, borra) => {
    const n = Math.max(1, Math.abs(b.c - a.c), Math.abs(b.r - a.r));
    for (let k = 0; k <= n; k++) sello(Math.round(a.c + (b.c - a.c) * k / n), Math.round(a.r + (b.r - a.r) * k / n), borra);
  };
  let ultimo = null, pintando = false;
  cv.onpointerdown = ev => {
    if (!G || IM.img) return;
    ev.preventDefault();
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { globalThis.calla?.(e) }
    pintando = true; aPila(); H.push();
    const q = celda(ev);
    if (E2.herr === 2) { linea = { c0: q.c, r0: q.r, c1: q.c, r1: q.r }; return; }
    sello(q.c, q.r, E2.herr === 1); ultimo = q; pintar(true);
  };
  cv.onpointermove = ev => {
    if (!pintando) return;
    const q = celda(ev);
    if (E2.herr === 2) { linea.c1 = q.c; linea.r1 = q.r; return; }
    trazo(ultimo, q, E2.herr === 1); ultimo = q; pintar(true);
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!pintando) return;
    pintando = false;
    if (E2.herr === 2 && linea) { trazo({ c: linea.c0, r: linea.r0 }, { c: linea.c1, r: linea.r1 }, false); linea = null; }
    ultimo = null; guardar(); pintar(true);
  };
  /* El teclado: dentro del editor, las teclas son suyas. */
  E2.teclas = ev => {
    if (!ANS_ED) return;
    const k = ev.key;
    if (k === 'Escape') { if (IM.img) cerrarImg(false); else ansCerrarEditor(); }
    else if ((ev.metaKey || ev.ctrlKey) && (k === 'z' || k === 'Z')) { if (IM.img) cerrarImg(false); else bDes.onclick(); }
    else if (k === 'Enter' && IM.img) cerrarImg(true);
    else if (k === 'r' || k === 'R') ponHerr(0);
    else if (k === 'u' || k === 'U') ponHerr(1);
    else if (k === 'l' || k === 'L') ponHerr(2);
    else if (k === ' ') E2.escuchar(!E2.escuchando);
    else return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
  };
  addEventListener('keydown', E2.teclas, true);
  addEventListener('resize', E2.medir);
  E2.u8 = u8; E2.dev = dev; E2.celda = celda; E2.geo = () => G;
  ANS_ED = E2;
  E2.medir();
  bucle();
  return E2;
}
})(); // ── fin de los nombres propios
