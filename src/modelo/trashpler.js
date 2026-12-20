/* ============================================================================
   TRASHPLER · el lado de la interfaz
   El motor está en el worklet (banner TRASHPLER). Aquí: orígenes y destinos de
   la matriz, las épocas, los trozos —que se calculan AQUÍ porque el visor los
   dibuja y el motor los necesita iguales—, el visor de la muestra con sus
   marcadores y la ficha.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { smpModParams, smpTrozos, smpOnda, smpMarcas, smpVisor, smpDibujar });
Object.defineProperties(globalThis, { SMP_SRC: { get: () => SMP_SRC, enumerable: true, configurable: true }, SMP_DST: { get: () => SMP_DST, enumerable: true, configurable: true }, SMP_DST_GRUPOS: { get: () => SMP_DST_GRUPOS, enumerable: true, configurable: true }, SMP_EPOCAS: { get: () => SMP_EPOCAS, enumerable: true, configurable: true }, SMP_DIVS_UI: { get: () => SMP_DIVS_UI, enumerable: true, configurable: true } });
const SMP_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Env. filtro', 'Velocidad', 'Nota', 'Aleatorio', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const SMP_DST = ['—', 'Tono', 'Inicio', 'Corte', 'Resonancia', 'Volumen', 'Panorama',
  'Tamaño de grano', 'Densidad', 'Bits', 'Frec. de muestreo',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
/* En el orden de las secciones del panel, como en Mixtronium. */
const SMP_DST_GRUPOS = [
  ['', [0]],
  ['Muestra', [2]],
  ['Textura', [7, 8]],
  ['Tono', [1]],
  ['Filtro', [3, 4]],
  ['Época', [9, 10]],
  ['LFOs', [11, 12, 13]],
  ['Salida', [5, 6]]
];
/* Las épocas: nombre, bits y kHz. Elegir una pone sus bits y su frecuencia en
   los dos mandos, que luego se afinan a mano. La interpolación y el antialias
   de cada una viven en el worklet (`SMP_EPO_INTERP`, `SMP_EPO_AA`).
     · 8 BITS  — la primera hornada de samplers de ocho bits.
     · SP-1200 — 12 bits a 26,04 kHz, sin filtro antialias.
     · S950    — 12 bits, con su filtro delante; aquí a 40 kHz. */
const SMP_EPOCAS = [['SIN ÉPOCA', 16, 48], ['8 BITS', 8, 27.7], ['SP-1200', 12, 26.04], ['S950', 12, 40]];
const SMP_DIVS_UI = [4, 8, 16, 32];
function smpModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1 },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: SMP_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: SMP_SRC },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: SMP_DST.length - 1, d: 0, step: 1, sw: SMP_DST },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0 },
    mtxMultParam(k, [0, 1, 2]));
  return l;
}
/* El tramo de la muestra, en muestras: [S, E), nunca más corto de 16. El
   worklet hace la misma cuenta en `tramo()`. */
function smpTramo(len, p) {
  let a = Math.max(0, Math.min(1, (+p.ini || 0) / 100)), b = Math.max(0, Math.min(1, (p.fin === undefined ? 100 : +p.fin) / 100));
  if (b < a) { const t = a; a = b; b = t; }
  let S = Math.floor(a * len), E = Math.floor(b * len);
  if (E - S < 16) E = Math.min(len, S + 16);
  if (E - S < 16) S = Math.max(0, E - 16);
  return [S, E];
}
/* ----------------------------------------------------------------------------
   LOS TROZOS. REJILLA: el tramo en 4, 8, 16 o 32 partes iguales. GOLPES: donde
   la energía de la señal DERIVADA —la diferencia entre muestras, que pesa los
   agudos, que es donde está el golpe— sube de repente: tramos de 5 ms, y un
   golpe es un tramo que pasa en `umbral` dB a la media de los tres de antes,
   por encima de un piso de 45 dB bajo el más fuerte y a 40 ms por lo menos del
   anterior. La Sensibilidad mueve el umbral de 18 dB (0) a 2 dB (100). El
   trozo arranca un tramo antes del golpe, para no morder el ataque. Si lo que
   hay antes del primer golpe es silencio, el primer trozo es el golpe.
   Como mucho 64: una tecla por trozo desde la Raíz.
   Se guarda por muestra y por ajuste: el visor lo pide en cada fotograma.
   -------------------------------------------------------------------------- */
const SMP_TROZOS_CACHE = new WeakMap();
function smpTrozos(b, p) {
  if (!b || !b.length) return { st: new Float64Array(0), fin: 0 };
  const len = b.length, [S, E] = smpTramo(len, p);
  const modo = Math.round(+p.tModo || 0);
  const div = SMP_DIVS_UI[Math.max(0, Math.min(3, Math.round(+p.tDiv || 0)))];
  const sens = Math.max(0, Math.min(100, p.tSens === undefined ? 50 : +p.tSens));
  const clave = S + ',' + E + ',' + modo + ',' + (modo ? div : sens);
  const c = SMP_TROZOS_CACHE.get(b);
  if (c && c.clave === clave) return c.r;
  let st;
  if (modo === 1) {
    st = new Float64Array(div);
    for (let k = 0; k < div; k++) st[k] = Math.floor(S + k * (E - S) / div);
  } else {
    const sr = b.sampleRate, A = b.getChannelData(0), B = b.numberOfChannels > 1 ? b.getChannelData(1) : null;
    const H = Math.max(16, Math.round(sr * 0.005)), N = Math.floor((E - S) / H);
    const le = new Float64Array(N);
    let prev = 0, mx = -1e9;
    for (let k = 0; k < N; k++) {
      let e = 0; const i0 = S + k * H;
      for (let i = i0; i < i0 + H; i++) { const x = B ? (A[i] + B[i]) * 0.5 : A[i]; const d = x - prev; prev = x; e += d * d; }
      le[k] = 10 * Math.log10(e / H + 1e-12); if (le[k] > mx) mx = le[k];
    }
    const umbral = 2 + (100 - sens) / 100 * 16, piso = mx - 45, gap = Math.max(1, Math.round(0.04 * sr / H));
    const l = [S];
    let ult = -gap;
    for (let k = 1; k < N && l.length < 64; k++) {
      const base = k >= 3 ? (le[k - 1] + le[k - 2] + le[k - 3]) / 3 : le[k - 1];
      if (le[k] > piso && le[k] - base > umbral && k - ult >= gap) {
        const pos = S + (k - 1) * H;
        if (pos - S > 0.02 * sr) l.push(pos);
        ult = k;
      }
    }
    /* Silencio antes del primer golpe: fuera el trozo de silencio. */
    if (l.length > 1) {
      let silencio = true;
      for (let k = 0; k < Math.floor((l[1] - S) / H) - 1; k++) if (le[k] > piso) { silencio = false; break; }
      if (silencio) l.shift();
    }
    st = Float64Array.from(l);
  }
  const r = { st, fin: E };
  SMP_TROZOS_CACHE.set(b, { clave, r });
  return r;
}
/* ----------------------------------------------------------------------------
   EL VISOR. La onda entera, con lo que queda fuera del Inicio y el Fin en
   sombra; los marcadores de Inicio y Fin del color de la familia, el de
   Bucle a trazos, los cortes de los trozos y dónde va cada voz. Se ARRASTRAN
   los marcadores; en TROZOS, pulsar en un trozo lo toca. Soltar un audio
   encima —o el botón de debajo— carga la muestra.
   -------------------------------------------------------------------------- */
const SMP_ONDAS = new WeakMap();
function smpOnda(b, W, H, col) {
  const c = SMP_ONDAS.get(b), clave = W + 'x' + H + col;
  if (c && c.clave === clave) return c.cv;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), A = b.getChannelData(0), B = b.numberOfChannels > 1 ? b.getChannelData(1) : null;
  const n = b.length, paso = n / W;
  g.fillStyle = col;
  for (let x = 0; x < W; x++) {
    let lo = 1, hi = -1;
    const i0 = Math.floor(x * paso), i1 = Math.max(i0 + 1, Math.floor((x + 1) * paso));
    const salto = Math.max(1, Math.floor((i1 - i0) / 256));
    for (let i = i0; i < i1 && i < n; i += salto) { const v = B ? (A[i] + B[i]) * 0.5 : A[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (hi < lo) continue;
    const y0 = H / 2 - hi * H / 2 * 0.95, y1 = H / 2 - lo * H / 2 * 0.95;
    g.fillRect(x, y0, 1, Math.max(1, y1 - y0));
  }
  SMP_ONDAS.set(b, { clave, cv });
  return cv;
}
function smpBuf(dev) { return dev.sampleBufId && BUFFERS.has(dev.sampleBufId) ? clipDiscoInst(BUFFERS.get(dev.sampleBufId), dev.sampleBufId) : null; }
/* Dónde cae cada marcador, de 0 a 1 de la muestra. El de Bucle sólo existe en
   CLÁSICO con bucle; con el reverso el bucle está al principio del tramo. */
function smpMarcas(dev) {
  const p = dev.params, m = { ini: +p.ini / 100, fin: +p.fin / 100 };
  if (Math.round(+p.modo || 0) === 0 && Math.round(+p.lazo || 0) > 0) {
    const a = Math.min(m.ini, m.fin), z = Math.max(m.ini, m.fin), L = z - a, ls = L * (1 - (+p.lb) / 100);
    m.lb = +p.rev > 0.5 ? z - ls : a + ls;
  }
  return m;
}
function smpVisor(dev, apply) {
  const caja = el('div', 'smpcaja');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-right:6px';
  /* ALTO y no H: dentro de esta función H es el historial. */
  const W = 260, ALTO = 124;
  const cv = el('canvas', 'lefovis smponda');
  cv.width = W * 2; cv.height = ALTO * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + ALTO + 'px;display:block;cursor:ew-resize;touch-action:none;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev;
  const barra = el('div', 'smpbarra');
  barra.style.cssText = 'display:flex;align-items:center;gap:6px;max-width:' + W + 'px';
  const bCarga = el('button', 'sw', 'Cargar muestra…');
  const nom = el('span', 'note2');
  nom.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;margin:0';
  nom.textContent = dev.sampleBufId && BUFNAMES.get(dev.sampleBufId) ? BUFNAMES.get(dev.sampleBufId) : T('suelta un audio aquí o pulsa el botón');
  barra.append(bCarga, nom);
  caja.append(cv, barra);
  const cargar = id => { H.push(); dev.sampleBufId = id; E.rehacerDev(dev); renderAll(); toast(BUFNAMES.get(id) + ' → Trashpler'); };
  bCarga.onclick = e => menuMuestra(e, cargar, dev.sampleBufId);
  /* Soltar: vale en toda la sección, no sólo en el visor. La sección aún no
     existe cuando se construye esto; en la siguiente vuelta, sí. */
  queueMicrotask(() => {
    const s = caja.closest('.sect') || caja;
    s.classList.add('dropzone');
    s.addEventListener('dragover', ev => { ev.preventDefault(); ev.stopPropagation(); s.classList.add('drop'); });
    s.addEventListener('dragleave', () => s.classList.remove('drop'));
    s.addEventListener('drop', async ev => {
      ev.preventDefault(); ev.stopPropagation(); s.classList.remove('drop');
      let id = null;
      const fich = ev.dataTransfer.files;
      if (fich && fich.length) { const r = await importarArchivo(fich[0]); if (r) id = r.id; }
      else {
        const raw = ev.dataTransfer.getData('text/plain');
        if (!raw) return;
        let d2 = null; try { d2 = JSON.parse(raw); } catch (e) { return; }
        if (d2.k === 'buf') id = d2.id;
        else if (d2.k === 'file') { const r = await bufDeArchivo(d2.n); if (r) id = r.id; }
      }
      if (id) cargar(id);
    });
  });
  /* Los marcadores, con el puntero. */
  const fr = ev => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); };
  let arr = null;
  cv.onpointerdown = ev => {
    const b = smpBuf(dev); if (!b) return;
    const x = fr(ev), m = smpMarcas(dev), tol = 8 / W;
    let mejor = null, dm = tol;
    for (const k of ['lb', 'fin', 'ini']) if (m[k] !== undefined && Math.abs(m[k] - x) <= dm) { mejor = k; dm = Math.abs(m[k] - x); }
    if (mejor) {
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { globalThis.calla?.(e) }
      H.push(); arr = mejor; mover(ev);
      return;
    }
    /* En TROZOS, pulsar un trozo lo toca: la tecla de ese trozo, medio segundo. */
    if (Math.round(+dev.params.modo || 0) === 1) {
      const t = smpTrozos(b, dev.params), pos = x * b.length;
      let k = -1; for (let i = 0; i < t.st.length; i++) if (pos >= t.st[i]) k = i;
      const h = ansManejador(dev);
      if (k >= 0 && h && h.node) {
        const c = h.node.context, nota = Math.round(+dev.params.root) + k;
        if (nota > 127) return;
        try { if (c.state !== 'running') c.resume(); } catch (e) { globalThis.calla?.(e) }
        const id = h.noteOn(c.currentTime + 0.01, nota, 100);
        h.noteOff(c.currentTime + 0.5, id);
      }
    }
  };
  const mover = ev => {
    if (!arr) return;
    const x = fr(ev), p = dev.params;
    if (arr === 'lb') {
      const a = Math.min(+p.ini, +p.fin) / 100, z = Math.max(+p.ini, +p.fin) / 100, L = Math.max(1e-6, z - a);
      const ls = +p.rev > 0.5 ? z - x : x - a;
      const v = Math.max(1, Math.min(100, Math.round((1 - ls / L) * 1000) / 10));
      p.lb = v; apply('lb', v);
    } else {
      let v = Math.round(x * 1000) / 10;
      if (arr === 'ini') v = Math.min(v, +p.fin - 0.1); else v = Math.max(v, +p.ini + 0.1);
      v = Math.max(0, Math.min(100, v));
      p[arr] = v; apply(arr, v);
    }
  };
  cv.onpointermove = mover;
  cv.onpointerup = cv.onpointercancel = () => { if (!arr) return; arr = null; if (typeof renderChain === 'function') renderChain(); };
  cv.title = T('Arrastra Inicio, Fin y Bucle. En TROZOS, pulsa un trozo para oírlo');
  return caja;
}
function smpDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, b = smpBuf(dev);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const col = pantFam(dev.type) || colorFam(dev.type) || '#E86A33';
  if (!b) {
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
    g.font = '18px ' + TEMA.mono; g.textAlign = 'center';
    g.fillText(T('SUELTA UN AUDIO AQUÍ'), W / 2, H / 2 + 6); g.textAlign = 'left';
    return;
  }
  g.drawImage(smpOnda(b, W, H, col), 0, 0);
  const m = smpMarcas(dev), a = Math.min(m.ini, m.fin) * W, z = Math.max(m.ini, m.fin) * W;
  // fuera del tramo, en sombra
  g.globalAlpha = 0.62; g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, a, H); g.fillRect(z, 0, W - z, H); g.globalAlpha = 1;
  const modo = Math.round(+p.modo || 0);
  if (modo === 1) {
    const t = smpTrozos(b, p);
    g.strokeStyle = TEMA.inkDim || '#AAA'; g.lineWidth = 1.5;
    g.fillStyle = TEMA.inkDim || '#AAA'; g.font = '15px ' + TEMA.mono;
    for (let i = 0; i < t.st.length; i++) {
      const x = t.st[i] / b.length * W;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
      if (t.st.length <= 16) g.fillText(String(i + 1), x + 3, 16);
    }
  }
  if (m.lb !== undefined) {
    const x = m.lb * W;
    g.globalAlpha = 0.14; g.fillStyle = col;
    if (+p.rev > 0.5) g.fillRect(a, 0, x - a, H); else g.fillRect(x, 0, z - x, H);
    g.globalAlpha = 1;
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([6, 4]);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.setLineDash([]);
  }
  g.strokeStyle = col; g.lineWidth = 3;
  for (const x of [a, z]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  // dónde va cada voz
  const h = ansManejador(dev), est = h && h.est;
  if (est && est.pos) {
    g.strokeStyle = TEMA.ink || '#FFF'; g.lineWidth = 2;
    est.pos.forEach(q => { const x = q * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); });
  }
}
})(); // ── fin de los nombres propios
