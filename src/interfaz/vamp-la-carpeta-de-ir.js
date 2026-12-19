/* ============================================================================
   VAMP · la carpeta de IR
   Una carpeta del disco con IR —las de un pack, las que se miden con REW— que
   se elige una vez y se recuerda: «Carpeta de IR…» en el menú de «Cargar
   IR…». Es de la MÁQUINA, no del proyecto.
   · El ASA del navegador se guarda en IndexedDB (`'sesion'`, clave
     `carpetaIR`, junto a `carpetaPresets` y `recientes`), y tiene los
     estados de la de presets: nada, pedir —Chrome vuelve a pedir el permiso
     en cada sesión: «Volver a abrir la carpeta de IR»— y abierta.
   · Se leen los WAV y los AIFF hasta tres niveles por debajo, y de cada uno
     sólo su cabecera (`rmpCabecera`: frecuencia, canales y largo), sin
     descodificar nada. Salen en el desplegable de las dos ranuras, detrás
     de las de fábrica: en el grupo «Mi carpeta» los de arriba y uno por
     subcarpeta, como mucho `VAMP_CARP_MAX`.
   · Elegir uno lo COPIA al proyecto como cualquier audio (`importarArchivo`)
     y lo pone como PROPIA: el proyecto no depende de la carpeta, que es sólo
     de dónde se elige. Si ya está en el proyecto —el mismo nombre y el mismo
     tamaño—, no se copia otra vez.
   · La carpeta recordada se empieza a leer la primera vez que se dibuja un
     Vamp (`vampCarpetaArrancar`): quien no usa Vamp no paga nada.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { vampCarpetaRepintar, vampCarpetaArrancar, vampCarpetaElegir, vampCarpetaReabrir, vampCarpetaLeer, vampCarpetaMenu, vampPush, vampPonerPropia, vampSoltar, vampBafle, vampEspectro, vampCurvaSuma, vampGananciasAB, vampDibujar, vampNotas });
Object.defineProperties(globalThis, { VAMP_CARP: { get: () => VAMP_CARP, enumerable: true, configurable: true }, VAMP_CARP_MAX: { get: () => VAMP_CARP_MAX, enumerable: true, configurable: true }, VAMP_CARP_EXT: { get: () => VAMP_CARP_EXT, enumerable: true, configurable: true }, VAMP_VIS_N: { get: () => VAMP_VIS_N, enumerable: true, configurable: true }, vampVisF: { get: () => vampVisF, enumerable: true, configurable: true } });
const VAMP_CARP = { dir: null, estado: 'nada', lista: [], mas: 0, arrancada: false };   // estado: nada · pedir · leyendo · abierta
const VAMP_CARP_MAX = 400, VAMP_CARP_EXT = /\.(wav|wave|aif|aiff|aifc)$/i;
/* Un Vamp a la vista se repinta cuando cambia la carpeta. */
function vampCarpetaRepintar() {
  if (typeof document !== 'undefined' && document.querySelector('.vampbafle') && typeof renderChain === 'function') renderChain();
}
async function vampCarpetaArrancar() {
  if (VAMP_CARP.arrancada) return;
  VAMP_CARP.arrancada = true;
  if (!presetHayCarpetas()) return;
  let h = null;
  try { h = await idbLeer('sesion', 'carpetaIR'); } catch (e) { globalThis.calla?.(e) }
  if (!h || VAMP_CARP.dir) return;
  VAMP_CARP.dir = h;
  let per = 'prompt';
  try { per = h.queryPermission ? await h.queryPermission({ mode: 'read' }) : 'granted'; } catch (e) { globalThis.calla?.(e) }
  if (per === 'granted') await vampCarpetaLeer();
  else { VAMP_CARP.estado = 'pedir'; vampCarpetaRepintar(); }
}
async function vampCarpetaElegir() {
  if (!presetHayCarpetas()) { toast(T('Este navegador no deja elegir carpetas')); return false; }
  let h;
  try { h = await window.showDirectoryPicker({ id: 'dawning-ir', mode: 'read' }); }
  catch (e) { return false; }
  VAMP_CARP.dir = h; VAMP_CARP.arrancada = true;
  try { await idbGuardar('sesion', 'carpetaIR', h); } catch (e) { globalThis.calla?.(e) }
  await vampCarpetaLeer();
  vampCarpetaAviso();
  return true;
}
/* Pide el permiso de la carpeta recordada: tiene que venir de un gesto. */
async function vampCarpetaReabrir() {
  if (!VAMP_CARP.dir) return vampCarpetaElegir();
  let per = 'denied';
  try { per = await VAMP_CARP.dir.requestPermission({ mode: 'read' }); } catch (e) { globalThis.calla?.(e) }
  if (per !== 'granted') { toast(T('Sin permiso para la carpeta de IR')); return false; }
  await vampCarpetaLeer();
  vampCarpetaAviso();
  return true;
}
function vampCarpetaAviso() {
  if (VAMP_CARP.estado !== 'abierta') { toast(T('Sin permiso para la carpeta de IR')); return; }
  toast(T('Carpeta de IR') + ': «' + VAMP_CARP.dir.name + '» · ' + VAMP_CARP.lista.length + ' IR'
    + (VAMP_CARP.mas ? ' · ' + T('y {n} más que no caben').replace('{n}', VAMP_CARP.mas) : ''));
}
async function vampCarpetaLeer() {
  if (!VAMP_CARP.dir) return;
  const lista = []; let mas = 0;
  const anda = async (dir, sub, prof) => {
    for await (const [nom, h] of dir.entries()) {
      if (nom.startsWith('.')) continue;
      if (h.kind === 'directory') { if (prof < 3) await anda(h, sub ? sub + '/' + nom : nom, prof + 1); continue; }
      if (!VAMP_CARP_EXT.test(nom)) continue;
      if (lista.length >= VAMP_CARP_MAX) { mas++; continue; }
      let cab = null, tam = 0;
      try { const f = await h.getFile(); tam = f.size; cab = await rmpCabecera(f); } catch (e) { globalThis.calla?.(e) }
      lista.push({ nom, sub, h, tam, sr: cab ? cab.sr : 0, nc: cab ? cab.nc : 0, n: cab ? cab.frames : 0 });
    }
  };
  VAMP_CARP.estado = 'leyendo';
  try { await anda(VAMP_CARP.dir, '', 0); VAMP_CARP.estado = 'abierta'; }
  catch (e) { VAMP_CARP.estado = 'pedir'; }
  const cmp = (a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });
  lista.sort((a, b) => (a.sub ? 1 : 0) - (b.sub ? 1 : 0) || cmp(a.sub, b.sub) || cmp(a.nom, b.nom));
  VAMP_CARP.lista = lista; VAMP_CARP.mas = mas;
  vampCarpetaRepintar();
}
/* Lo de la carpeta en el menú de «Cargar IR…». */
function vampCarpetaMenu() {
  if (!presetHayCarpetas()) return [['Carpeta de IR: este navegador no deja elegir carpetas', null]];
  if (!VAMP_CARP.dir) return [['Carpeta de IR…', () => vampCarpetaElegir()]];
  const nom = ' «' + presetEsc(VAMP_CARP.dir.name) + '»';
  return [
    VAMP_CARP.estado === 'pedir'
      ? [presetEsc(T('Volver a abrir la carpeta de IR')) + nom, () => vampCarpetaReabrir(), null, null, 1]
      : [presetEsc(T('Volver a leer la carpeta de IR')) + nom, () => vampCarpetaReabrir(), null, null, 1],
    ['Elegir otra carpeta de IR…', () => vampCarpetaElegir()]
  ];
}
/* Lo de la carpeta en un desplegable: un grupo por subcarpeta, con los
   valores `c:<índice>`; con la carpeta por abrir, la opción de abrirla. */
function vampCarpetaGrupos(sel) {
  if (VAMP_CARP.estado === 'pedir' && VAMP_CARP.dir) {
    const og = el('optgroup'); og.label = T('Mi carpeta');
    const op = document.createElement('option'); op.value = 'c:r';
    op.textContent = T('Volver a abrir la carpeta de IR') + ' «' + VAMP_CARP.dir.name + '»…';
    og.appendChild(op); sel.appendChild(og);
    return;
  }
  if (VAMP_CARP.estado !== 'abierta' || !VAMP_CARP.lista.length) return;
  let og = null, sub = null;
  VAMP_CARP.lista.forEach((e, i) => {
    if (!og || e.sub !== sub) {
      sub = e.sub; og = el('optgroup');
      og.label = T('Mi carpeta') + (sub ? ' · ' + sub : '');
      sel.appendChild(og);
    }
    const op = document.createElement('option');
    op.value = 'c:' + i;
    op.textContent = e.nom.replace(VAMP_CARP_EXT, '');
    if (e.sr) op.title = (e.sr / 1000).toLocaleString(IDIOMA_LOC()) + ' kHz · ' + T(e.nc > 1 ? 'estéreo' : 'mono')
      + ' · ' + Math.round(1000 * e.n / e.sr) + ' ms';
    og.appendChild(op);
  });
}
/* Elegir uno de la carpeta: se copia al proyecto, si no estaba, y queda como
   PROPIA de la ranura. */
async function vampDeCarpeta(dev, apply, s, v) {
  if (v === 'c:r') { await vampCarpetaReabrir(); return; }
  const e = VAMP_CARP.lista[+String(v).slice(2)];
  if (!e) return;
  let f;
  try { f = await e.h.getFile(); } catch (err) { toast(T('No se ha podido leer ese audio')); return; }
  let id = [...BUFNAMES.keys()].find(k => BUFFERS.has(k) && BUFNAMES.get(k) === f.name && tamOriginal(k) === f.size);
  if (!id) {
    const r = await importarArchivo(f);
    if (!r) { toast(T('No se ha podido leer ese audio')); return; }
    id = r.id;
  }
  vampPonerPropia(dev, apply, id, s);
}

/* ============================================================================
   VAMP · el bafle y el visor
   Lo que el panel genérico no sabe hacer de las secciones BAFLE y SEGUNDA IR:
   · `vampBafle(dev, apply, s)` — la columna de la izquierda de la fila de
     cada ranura (`s`: '' la A, '2' la B): con la FUENTE en FÁBRICA, el
     desplegable de las 21 agrupado (`VAMP_GRUPOS`), con la carpeta de IR
     detrás, y debajo su altavoz y su micro; en PROPIA, el nombre del audio
     —un desplegable con la carpeta, si hay carpeta— y su frecuencia,
     canales y largo. Y «Cargar IR…», el menú de siempre (`menuMuestra`):
     los audios del proyecto —también las vueltas grabadas de ExtInsert—,
     «Desde el disco…» y la carpeta de IR. Elegir uno lo pone como PROPIA en
     un paso de deshacer.
   · SOLTAR un audio en cualquier sitio de la sección —un WAV del escritorio
     o uno del navegador— hace lo mismo, como en la muestra de Drammar.
   · `vampDibujar` — el visor, al lado de los mandos del BAFLE: la respuesta
     del bafle TAL COMO SUENA —la IR preparada, con su LARGO; con la segunda
     encendida, la SUMA de las dos con su A/B, su retardo y su polaridad—, y
     los dos filtros, de 20 Hz a 20 kHz, y debajo, tenue, la de la pila de
     tono del modelo puesto con sus mandos (`vampPilaMag`, la misma que
     suena). Es un `lefovis`: lo repinta `VISORES.vamp` en cada fotograma,
     sólo si cambia algo (`_firma`). La curva de una IR se calcula una vez
     por IR preparada y se guarda con ella (`vampCurva`, y `vampEspectro`
     con la fase, para sumar dos).
   ========================================================================== */
const VAMP_VIS_F0 = 20, VAMP_VIS_F1 = 20000, VAMP_VIS_N = 160;
const vampVisF = j => VAMP_VIS_F0 * Math.pow(VAMP_VIS_F1 / VAMP_VIS_F0, j / (VAMP_VIS_N - 1));
function vampOpciones() {
  const l = [];
  VAMP_GRUPOS.forEach(([g, idx]) => idx.forEach(i => l.push([i, vampNomIr(i), g])));
  return l;
}
/* Altavoz · micro de una de fábrica, como lo lee el panel. */
function vampDetalle(i) {
  const r = VAMP_IRS[Math.max(0, Math.min(VAMP_N_IRS - 1, Math.round(+i) || 0))];
  return T(r[2]) + ' · ' + r[3];
}
const vampSr = () => (typeof E !== 'undefined' && E && E.ctx && E.ctx.sampleRate) || 48000;
/* Un paso de deshacer, salvo que el gesto ya lo haya dado: el desplegable
   apila al pulsarse, y elegir de la carpeta tarda lo que tarda la copia. */
function vampPush() {
  if (!(H.u.length && H.igual(H.u[H.u.length - 1], H.foto()))) H.push();
}
function vampPonerPropia(dev, apply, id, s) {
  s = s || '';
  if (!id || typeof BUFFERS === 'undefined' || !BUFFERS.has(id)) return;
  vampPush();
  dev.params['irb' + s] = id; apply('irb' + s, id);
  dev.params['irf' + s] = 1; apply('irf' + s, 1);
  if (typeof renderChain === 'function') renderChain();
  toast(T(s ? 'Segunda IR' : 'IR propia') + ': «' + (BUFNAMES.get(id) || '?') + '»');
}
async function vampSoltar(e, dev, apply, s) {
  const f = e.dataTransfer && e.dataTransfer.files;
  if (f && f.length) { const r = await importarArchivo(f[0]); if (r) vampPonerPropia(dev, apply, r.id, s); else toast(T('No se ha podido leer ese audio')); return; }
  const raw = e.dataTransfer && e.dataTransfer.getData('text/plain'); if (!raw) return;
  let d = null; try { d = JSON.parse(raw); } catch (err) { return; }
  if (d.k === 'buf') vampPonerPropia(dev, apply, d.id, s);
  else if (d.k === 'file') { const r = await bufDeArchivo(d.n); if (r) vampPonerPropia(dev, apply, r.id, s); }
}
function vampBafle(dev, apply, s) {
  s = s || '';
  vampCarpetaArrancar();
  const caja = el('div', 'vampbafle');
  caja.dataset.ranura = s || 'a';
  caja.style.cssText = 'display:flex;flex-direction:column;gap:4px;width:172px;margin-right:8px;align-self:flex-start';
  const propia = Math.round(+dev.params['irf' + s]) === 1;
  const det = el('div', 'chordtag');
  det.style.cssText = 'font:7.5px/1.35 var(--mono);letter-spacing:.1em;color:var(--kc,var(--cyan));text-align:left;white-space:normal';
  const deCarpeta = sel => {
    vampCarpetaGrupos(sel);
    const antes = sel.onchange;
    sel.onchange = () => {
      const v = String(sel.value);
      if (!v.startsWith('c:')) { if (antes) antes(); return; }
      // lo elegido de la carpeta no es una de fábrica: el desplegable vuelve a la suya
      sel.value = String(Math.max(0, Math.min(VAMP_N_IRS - 1, Math.round(+dev.params['ir' + s]) || 0)));
      vampDeCarpeta(dev, apply, s, v);
    };
  };
  if (!propia) {
    const d = DEVICES.vamp.p.find(x => x.k === 'ir' + s);
    const pinta = () => { det.textContent = vampDetalle(dev.params['ir' + s]); };
    const sel = selParam(d, dev, apply, vampOpciones(), { cls: 'num', estilo: 'width:172px;font-size:10.5px;text-align:left;padding-left:6px', titulo: T('IR de fábrica'), luego: pinta });
    sel.setAttribute('translate', 'no');
    deCarpeta(sel);
    caja.appendChild(sel);
    pinta();
  } else {
    const id = dev.params['irb' + s], b = id && typeof BUFFERS !== 'undefined' ? BUFFERS.get(id) : null;
    const texto = id ? (BUFNAMES.get(id) || id) : T('— ninguna —');
    const estilo = 'width:172px;box-sizing:border-box;font-size:10.5px;text-align:left;padding-left:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    /* Con carpeta, el nombre es un desplegable con ella: se pasa de una a
       otra sin volver a FÁBRICA. Sin carpeta, el nombre a secas. */
    let nom;
    if ((VAMP_CARP.estado === 'abierta' && VAMP_CARP.lista.length) || VAMP_CARP.estado === 'pedir') {
      nom = el('select', 'num nm2');
      nom.style.cssText = estilo;
      const op = document.createElement('option'); op.value = ''; op.textContent = texto; op.selected = true;
      nom.appendChild(op);
      vampCarpetaGrupos(nom);
      nom.onchange = () => { const v = String(nom.value); nom.value = ''; if (v.startsWith('c:')) vampDeCarpeta(dev, apply, s, v); };
    } else {
      nom = el('div', 'num nm2');
      nom.style.cssText = estilo + ';cursor:default';
      nom.textContent = texto;
    }
    nom.title = texto;
    nom.setAttribute('translate', 'no');
    caja.appendChild(nom);
    if (!id) det.textContent = T('Carga una o suelta un audio aquí');
    else if (!b) det.textContent = T('No está: suena la de fábrica');
    else {
      /* Cada pieza en su nodo: una cifra con su unidad no se traduce, y el
         guardián del idioma las mira de una en una. */
      [(b.sampleRate / 1000).toLocaleString(IDIOMA_LOC()) + ' kHz', ' · ', T(b.numberOfChannels > 1 ? 'estéreo' : 'mono'),
        ' · ', Math.round(1000 * b.length / b.sampleRate) + ' ms'].forEach(x => { const sp = document.createElement('span'); sp.textContent = x; det.appendChild(sp); });
    }
  }
  const bot = el('button', 'sw', 'Cargar IR…');
  bot.style.alignSelf = 'flex-start';
  bot.title = T('Un audio del proyecto, o uno del disco: queda como IR propia');
  bot.onclick = e => menuMuestra(e, id => vampPonerPropia(dev, apply, id, s), dev.params['irb' + s], vampCarpetaMenu());
  caja.append(det, bot);
  /* Soltar en TODA la sección, no sólo en la columna: se engancha cuando ya
     está colgada. El `dragleave` de un hijo no la apaga. */
  Promise.resolve().then(() => {
    const sc = caja.closest('.sect'); if (!sc) return;
    sc.ondragover = e => { e.preventDefault(); e.stopPropagation(); sc.classList.add('drop'); };
    sc.ondragleave = e => { if (!sc.contains(e.relatedTarget)) sc.classList.remove('drop'); };
    sc.ondrop = e => { e.preventDefault(); e.stopPropagation(); sc.classList.remove('drop'); vampSoltar(e, dev, apply, s); };
  });
  return caja;
}
/* La curva del bafle en dB, en VAMP_VIS_N puntos logarítmicos: de la FFT de
   la IR preparada (la media de potencia de sus canales), una vez por IR. */
function vampCurva(clave, sr, lar) {
  const c = vampCanales(clave, sr, lar);
  if (!c) return null;
  if (c.curva) return c.curva;
  let N = 4096; while (N < c.chs[0].length) N <<= 1;
  const pot = new Float64Array(N / 2 + 1);
  c.chs.forEach(x => {
    const re = new Float64Array(N), im = new Float64Array(N);
    re.set(x.subarray(0, Math.min(N, x.length)));
    fft(re, im, false);
    for (let k = 0; k <= N / 2; k++) pot[k] += (re[k] * re[k] + im[k] * im[k]) / c.chs.length;
  });
  const out = new Float32Array(VAMP_VIS_N);
  for (let j = 0; j < VAMP_VIS_N; j++) {
    const f = vampVisF(j);
    const kf = Math.min(N / 2, f * N / sr), k = Math.floor(kf), u = kf - k;
    const v = pot[k] * (1 - u) + (pot[Math.min(N / 2, k + 1)] || 0) * u;
    out[j] = 10 * Math.log10(Math.max(v, 1e-12));
  }
  c.curva = out;
  return out;
}
/* La respuesta de la IR preparada CON SU FASE, canal a canal, en los puntos
   del visor: para sumar dos hay que sumar números complejos, no dB. Se
   evalúa directa —cada frecuencia, un fasor que gira—, una vez por IR. */
function vampEspectro(clave, sr, lar) {
  const c = vampCanales(clave, sr, lar);
  if (!c) return null;
  if (c.esp) return c.esp;
  const re = [], im = [];
  c.chs.forEach(x => {
    const R = new Float64Array(VAMP_VIS_N), I = new Float64Array(VAMP_VIS_N);
    for (let j = 0; j < VAMP_VIS_N; j++) {
      const w = 2 * Math.PI * vampVisF(j) / sr, cw = Math.cos(w), sw = Math.sin(w);
      let zr = 1, zi = 0, ar = 0, ai = 0;
      for (let n = 0; n < x.length; n++) {
        const v = x[n];
        if (v) { ar += v * zr; ai += v * zi; }
        const t = zr * cw + zi * sw; zi = zi * cw - zr * sw; zr = t;
        if ((n & 1023) === 1023) { const m = 1 / Math.hypot(zr, zi); zr *= m; zi *= m; }
      }
      R[j] = ar; I[j] = ai;
    }
    re.push(R); im.push(I);
  });
  c.esp = { re, im };
  return c.esp;
}
/* La suma de las dos ranuras como suena, en dB: A·gA + B·gB por el RETARDO B
   del DelayNode —su parte entera y la recta entre dos muestras de la
   fracción— y canal a canal, que una IR mono suena igual en los dos. */
function vampCurvaSuma(eA, eB, gA, gB, ret, sr) {
  const nA = eA.re.length, nB = eB.re.length, nO = Math.max(nA, nB);
  const d = Math.max(0, ret) * sr / 1000, D = Math.floor(d), u = d - D;
  const out = new Float32Array(VAMP_VIS_N);
  for (let j = 0; j < VAMP_VIS_N; j++) {
    const w = 2 * Math.PI * vampVisF(j) / sr;
    // e^{-jωD}·((1 − u) + u·e^{-jω})
    const lr = (1 - u) + u * Math.cos(w), li = -u * Math.sin(w);
    const cr = Math.cos(w * D), ci = -Math.sin(w * D);
    const hr = lr * cr - li * ci, hi = lr * ci + li * cr;
    let pot = 0;
    for (let k = 0; k < nO; k++) {
      const a = Math.min(k, nA - 1), b = Math.min(k, nB - 1);
      const br = eB.re[b][j] * hr - eB.im[b][j] * hi, bi = eB.re[b][j] * hi + eB.im[b][j] * hr;
      const sr2 = gA * eA.re[a][j] + gB * br, si = gA * eA.im[a][j] + gB * bi;
      pot += sr2 * sr2 + si * si;
    }
    out[j] = 10 * Math.log10(Math.max(pot / nO, 1e-12));
  }
  return out;
}
/* Butterworth de segundo orden: lo que dejan pasar los dos filtros, en dB. */
const vampFiltroDb = (f, hp, lp) => {
  let g = 0;
  if (hp > 20.5) { const r = Math.pow(f / hp, 4); g += 10 * Math.log10(r / (1 + r)); }
  if (lp < VAMP_LP_OFF) { const r = Math.pow(lp / f, 4); g += 10 * Math.log10(r / (1 + r)); }
  return g;
};
/* Las ganancias de A/B como las pone el grafo: A cos θ, B sen θ con su
   polaridad; con la segunda apagada, A a 1. */
function vampGananciasAB(p) {
  if (Math.round(+p.b) !== 1) return [1, 0];
  const u = Math.max(0, Math.min(100, +p.ab)) / 100;
  const gA = u <= 0 ? 1 : u >= 1 ? 0 : Math.cos(u * Math.PI / 2), gB = u <= 0 ? 0 : u >= 1 ? 1 : Math.sin(u * Math.PI / 2);
  return [gA, Math.round(+p.pol2) === 1 ? -gB : gB];
}
function vampDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, sr = vampSr();
  const clave = vampFuente(p.irf, p.ir, p.irb);
  const lar = Math.max(10, Math.min(1000, Math.round(+p.lar || VAMP_LAR)));
  const conB = Math.round(+p.b) === 1;
  const claveB = conB ? vampFuente(p.irf2, p.ir2, p.irb2) : null;
  const larB = Math.max(10, Math.min(1000, Math.round(+p.lar2 || VAMP_LAR)));
  const [gA, gB] = vampGananciasAB(p);
  const amp = Math.max(0, Math.min(3, Math.round(+p.amp) || 0));
  const firma = [W, H, clave, lar, sr, (+p.hp).toFixed(1), (+p.lp).toFixed(0), amp, (+p.gra).toFixed(2), (+p.med).toFixed(2), (+p.agu).toFixed(2),
    conB ? [claveB, larB, gA.toFixed(4), gB.toFixed(4), (+p.ret2).toFixed(4)].join(',') : '-',
    TEMA.n0, colorFam('vamp'), TEMA.mono].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  const fam = colorFam('vamp') || '#D9432F', tinte = tinteFam('vamp') || 'rgba(217,67,47,.14)';
  g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, W, H);
  const X = j => j / (VAMP_VIS_N - 1) * W, Xf = f => W * Math.log(f / VAMP_VIS_F0) / Math.log(VAMP_VIS_F1 / VAMP_VIS_F0);
  g.strokeStyle = TEMA.n2 || '#222'; g.lineWidth = 2;
  for (const f of [100, 1000, 10000]) { const x = Math.round(Xf(f)) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  /* De +6 a −42 dB, con el 0 en el máximo de la curva entre 80 Hz y 8 kHz. */
  const arriba = 4, alto = H - 8, DB0 = 6, DB = 48;
  const Y = d => arriba + Math.max(0, Math.min(1, (DB0 - d) / DB)) * alto;
  { const y = Math.round(Y(0)) + 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // la pila de tono, tenue
  if (amp) {
    const M = VAMP_MODELOS[amp];
    g.beginPath();
    for (let j = 0; j < VAMP_VIS_N; j++) {
      const y = Y(20 * Math.log10(Math.max(1e-6, vampPilaMag(M, p.gra, p.med, p.agu, vampVisF(j)))));
      if (j) g.lineTo(X(j), y); else g.moveTo(X(j), y);
    }
    g.strokeStyle = TEMA.n5 || '#555'; g.lineWidth = 2; g.stroke();
  }
  let c = null;
  if (conB) {
    const eA = vampEspectro(clave, sr, lar), eB = vampEspectro(claveB, sr, larB);
    if (eA && eB) c = vampCurvaSuma(eA, eB, gA, gB, +p.ret2 || 0, sr);
  } else c = vampCurva(clave, sr, lar);
  if (c) {
    let mx = -Infinity;
    for (let j = 0; j < VAMP_VIS_N; j++) { const f = vampVisF(j); if (f >= 80 && f <= 8000) mx = Math.max(mx, c[j] + vampFiltroDb(f, +p.hp, +p.lp)); }
    g.beginPath();
    for (let j = 0; j < VAMP_VIS_N; j++) {
      const y = Y(c[j] + vampFiltroDb(vampVisF(j), +p.hp, +p.lp) - mx);
      if (j) g.lineTo(X(j), y); else g.moveTo(X(j), y);
    }
    g.save();
    g.lineTo(W, arriba + alto); g.lineTo(0, arriba + alto); g.closePath();
    g.fillStyle = tinte; g.fill();
    g.restore();
    g.strokeStyle = fam; g.lineWidth = 2.4; g.stroke();
  }
  const rot = k => typeof k === 'number' ? String(k + 1).padStart(2, '0') : T('PROPIA');
  g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
  g.font = '15px ' + TEMA.mono;
  g.fillText(rot(clave) + (conB ? ' + ' + rot(claveB) : ''), 6, 17);
}
/* Las notas de la guía, mando a mando. */
function vampNotas(en) {
  return en ? {
    amp: 'CABINET ONLY: no amp, just the IR. AMERICAN, in the manner of a Fender Bassman; BRITISH, of a Marshall JCM800; MODERN, high gain. Changing it while playing does not click.',
    gan: 'How hard the preamp is driven, from 0 to 10: how much it saturates. The level after it is evened out, rising only 0.4 dB per step.',
    pue: 'Noise gate before the amp, as on the Stripe. At −80 dB it is off.',
    gra: 'The tone stack’s bass pot. The three controls interact, as on the amp.',
    med: 'The tone stack’s middle pot. With all three at 5 there is already a dip in the mids.',
    agu: 'The tone stack’s treble pot.',
    vol: 'How hard the power stage is driven, with power supply sag. The output is compensated: it says how much it saturates, not how loud it is.',
    pre: 'Lifts the highs around 4 kHz at the input of the power stage, up to 9 dB: it equalises and pushes that region towards saturation.',
    pro: 'Lifts the lows around 100 Hz at the input of the power stage, up to 9 dB.',
    irf: 'FACTORY plays one of the twenty-one IRs inside the file; OWN, the one you loaded. Both are remembered.',
    ir: 'The factory IR: twenty-one by Jester Dyne Productions, CC0. Automated, it moves in steps and each step fades over 30 ms.',
    lar: 'Cuts the IR, with a 2 ms fade: short tightens, long keeps the room. It remakes the IR, so it is not automated.',
    hp: 'High pass after the cabinet —after both IRs—, 12 dB per octave. At 20 Hz it is OFF.',
    lp: 'Low pass after the cabinet —after both IRs—, 12 dB per octave. At the top it is OFF.',
    b: 'Turns the second IR on: two mics, or two cabinets, mixed. Off, nothing of it is built and Vamp sounds with one.',
    irf2: 'The second IR’s source: FACTORY or OWN, as in the CABINET. Both are remembered.',
    ir2: 'The second factory IR. Out of the box, 19 · Pesto Paladin: the same Greenback as 16 with an e606 next to the SM57.',
    lar2: 'Cuts the second IR, like the CABINET’s Length.',
    ab: 'How the two are shared, at constant power: 100/0 is only the first, 0/100 only the second, and in the middle each one 3 dB down. They are equally loud already, and what the sum gains by being alike is taken off: the volume does not change.',
    ret2: 'Delays the second IR up to 2 ms, by fractions of a sample: what separates two mics at different distances. Mixed, it makes a comb; turned, it lines them up.',
    pol2: 'Turns the second IR upside down. With two mics out of phase, it brings back the lows that cancel.',
    mix: 'Mix between the cabinet and the input as it is, aligned: at 0 % exactly what goes in comes out, 36 samples later.',
    out: 'Output level, after everything.'
  } : {
    amp: 'SÓLO BAFLE: sin ampli, sólo la IR. AMERICANO, a la manera de un Fender Bassman; BRITÁNICO, de un Marshall JCM800; MODERNO, alta ganancia. Cambiarlo sonando no chasquea.',
    gan: 'Cuánto se empuja el previo, de 0 a 10: cuánto satura. El nivel de detrás se iguala, subiendo sólo 0,4 dB por punto.',
    pue: 'Puerta de ruido delante del ampli, la del Stripe. A −80 dB está apagada.',
    gra: 'El potenciómetro de graves de la pila de tono. Los tres mandos se tocan entre sí, como en el ampli.',
    med: 'El de medios de la pila. Con los tres a 5 ya hay un hueco en los medios.',
    agu: 'El de agudos de la pila.',
    vol: 'Cuánto se empuja la etapa de potencia, con la caída de la fuente. La salida se compensa: dice cuánto satura, no cuánto suena.',
    pre: 'Sube los agudos alrededor de 4 kHz a la entrada de la potencia, hasta 9 dB: ecualiza y empuja esa zona hacia la saturación.',
    pro: 'Sube los graves alrededor de 100 Hz a la entrada de la potencia, hasta 9 dB.',
    irf: 'FÁBRICA suena una de las veintiuna IR del archivo; PROPIA, la que hayas cargado. Las dos se recuerdan.',
    ir: 'La IR de fábrica: veintiuna de Jester Dyne Productions, CC0. Automatizada, va a escalones y cada escalón se funde en 30 ms.',
    lar: 'Corta la IR, con un fundido de 2 ms: corta aprieta, larga deja la sala. Rehace la IR, así que no se automatiza.',
    hp: 'Paso alto detrás del bafle —de las dos IR—, de 12 dB por octava. A 20 Hz está en OFF.',
    lp: 'Paso bajo detrás del bafle —de las dos IR—, de 12 dB por octava. En su tope está en OFF.',
    b: 'Enciende la segunda IR: dos micros, o dos bafles, mezclados. Apagada no se monta nada y Vamp suena con una.',
    irf2: 'La fuente de la segunda IR: FÁBRICA o PROPIA, como en el BAFLE. Las dos se recuerdan.',
    ir2: 'La segunda IR de fábrica. De fábrica, la 19 · Pesto Paladin: el mismo Greenback que la 16, con un e606 al lado del SM57.',
    lar2: 'Corta la segunda IR, como el Largo del BAFLE.',
    ab: 'Cómo se reparten las dos, a potencia constante: 100/0 es sólo la primera, 0/100 sólo la segunda y en el centro cada una 3 dB más baja. Ya son igual de fuertes, y lo que la suma suena de más por parecerse se descuenta: el volumen no cambia.',
    ret2: 'Retrasa la segunda IR hasta 2 ms, en fracciones de muestra: lo que separa dos micros a distinta distancia. Mezclado, hace un peine; girándolo, se alinean.',
    pol2: 'Le da la vuelta a la segunda IR. Con dos micros en contrafase, devuelve los graves que se anulan.',
    mix: 'Mezcla entre el bafle y la entrada tal cual, alineadas: a 0 % sale exactamente lo que entra, 36 muestras después.',
    out: 'Nivel de salida, después de todo.'
  };
}
/* Su inglés. Los nombres de las IR son del autor y no se traducen; los
   altavoces y los micros son nombres de producto, que se quedan como están. */
Object.assign(EN, {
  'Medios': 'Mids', 'Presencia': 'Presence', 'Fuente': 'Source', 'IR': 'IR', 'IR propia': 'Own IR',
  'PILA DE TONO': 'TONE STACK', 'POTENCIA': 'POWER', 'BAFLE': 'CABINET',
  'SÓLO BAFLE': 'CABINET ONLY', 'AMERICANO': 'AMERICAN', 'BRITÁNICO': 'BRITISH', 'MODERNO': 'MODERN', 'FÁBRICA': 'FACTORY',
  'Cargar IR…': 'Load IR…', 'IR de fábrica': 'Factory IR', '— ninguna —': '— none —',
  'estéreo': 'stereo', 'mono': 'mono',
  'Carga una o suelta un audio aquí': 'Load one or drop an audio file here',
  'No está: suena la de fábrica': 'Missing: the factory one plays',
  'Un audio del proyecto, o uno del disco: queda como IR propia': 'An audio file from the project or from disk: it becomes the own IR',
  'Brutal · dos micros': 'Brutal · two mics',
  'Greenback, arriba izq.': 'Greenback, upper left', 'Greenback, abajo izq.': 'Greenback, lower left',
  'Vintage 30': 'Vintage 30', 'DV-77': 'DV-77', 'Rockdriver Jr': 'Rockdriver Jr',
  'Rockdriver Jr + DV-77': 'Rockdriver Jr + DV-77', 'Rockdriver Jr + Vintage 30': 'Rockdriver Jr + Vintage 30',
  'DV-77 + Vintage 30': 'DV-77 + Vintage 30', 'Vintage 30 + DV-77': 'Vintage 30 + DV-77',
  'SM57': 'SM57', 'e606': 'e606', 'PDMIC75': 'PDMIC75', 'e606 + SM57': 'e606 + SM57', 'e606 + PDMIC75': 'e606 + PDMIC75',
  'SM57 + SM57': 'SM57 + SM57', 'PDMIC75 + SM57': 'PDMIC75 + SM57',
  'SEGUNDA IR': 'SECOND IR', 'Segunda IR': 'Second IR', 'A/B': 'A/B', 'Retardo B': 'Delay B', 'Polaridad B': 'Polarity B',
  'Mi carpeta': 'My folder', 'Carpeta de IR': 'IR folder', 'Carpeta de IR…': 'IR folder…',
  'Elegir otra carpeta de IR…': 'Choose another IR folder…',
  'Volver a abrir la carpeta de IR': 'Reopen the IR folder', 'Volver a leer la carpeta de IR': 'Read the IR folder again',
  'Carpeta de IR: este navegador no deja elegir carpetas': 'IR folder: this browser cannot choose folders',
  'Este navegador no deja elegir carpetas': 'This browser cannot choose folders',
  'Sin permiso para la carpeta de IR': 'No permission for the IR folder',
  'y {n} más que no caben': 'and {n} more that do not fit'
});
/* Y los veintiún nombres, con su entrada idéntica: así dice la casa «esto no
   se traduce», y el desplegable —«16 · Nacho Guacamole»— se parte en piezas
   conocidas. Desde la tabla, para que una IR nueva no se quede fuera. */
VAMP_IRS.forEach(r => { EN[r[0]] = r[0]; });

})(); // ── fin de los nombres propios
