/* ============================================================================
   FAVORITOS Y ETIQUETAS DEL NAVEGADOR (8-dic-2026)
   Lord Labsubs pidió favoritos y etiquetas en el navegador. Todo lo que se
   arrastra desde él y tiene un nombre que dura —un dispositivo, un plugin, un
   preset, un preset de canal o un archivo de la carpeta— se puede marcar con
   la estrella (FAVORITOS, la primera sección) y llevar etiquetas (ETIQUETAS,
   la segunda: una pastilla del color de cada etiqueta, en acordeón como los
   grupos de Efectos). Las muestras del proyecto no: su id es del proyecto.
   · Cada elemento tiene una CLAVE (`nfeClave`): `fx:`/`inst:`/`mfx:` + tipo,
     `pl:` formato + id del plugin, `pf:` tipo + NOMBRE del preset de fábrica
     (no su índice, que cambia al añadir presets), `pu:` tipo + ruta, `cf:`/
     `cu:` los de canal y `file:` + la ruta dentro de la carpeta.
   · `NFE.info[clave]` guarda el arrastre y el nombre, para pintar el elemento
     aunque su sección no esté a la vista; lo que ya no existe (un plugin
     quitado, un archivo de una carpeta cerrada) sale atenuado (`.falta`) y
     se puede quitar igual.
   · Son de la persona, no del proyecto: `Favoritos y etiquetas.json` en la
     carpeta de DAWning (Música ▸ DAWning, donde viven los presets), con copia
     en IndexedDB (`'sesion'`, `navegador:favEtiq`). Al leer manda la más
     reciente (`guardada`); sin carpeta, sólo la copia, que pasa a la carpeta
     en cuanto la hay. Marcar no abre ningún diálogo de carpeta.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { nfeClave, nfeLeer, nfeGuardar, nfeFav, nfeEtiquetar, nfeNueva, nfeDialogo, nfeBorrarEtiqueta, nfeMenuEtiqueta, nfeResolver, renderBrowser, openFolder, walk, firmaArchivo, bufPreescucha, bufDeArchivo, liberarHuerfanos });
Object.defineProperties(globalThis, { NFE_IDB: { get: () => NFE_IDB, enumerable: true, configurable: true }, NFE: { get: () => NFE, enumerable: true, configurable: true }, FILE_BUF: { get: () => FILE_BUF, enumerable: true, configurable: true }, PREV: { get: () => PREV, enumerable: true, configurable: true }, huerfanos: { get: () => huerfanos, set: v => { huerfanos = v; }, enumerable: true, configurable: true } });
const NFE_ARCH = 'Favoritos y etiquetas.json', NFE_IDB = 'navegador:favEtiq';
const NFE = { fav: [], eti: [], de: {}, info: {}, guardada: '' };
let NFE_T = 0;

function nfeClave(d) {
  if (!d || typeof d !== 'object') return null;
  if ((d.k === 'fx' || d.k === 'inst') && d.pl) return 'pl:' + d.pl.f + ':' + (d.pl.u || d.pl.r);
  if (d.k === 'fx' || d.k === 'inst' || d.k === 'mfx') return d.t ? d.k + ':' + d.t : null;
  if (d.k === 'preset') {
    if (d.f != null) { const p = presetsFab(d.t)[d.f]; return p ? 'pf:' + d.t + ':' + p.n : null; }
    return d.u != null ? 'pu:' + d.t + ':' + d.u : null;
  }
  if (d.k === 'canal') return d.f ? 'cf:' + d.tipo + ':' + d.f : d.u ? 'cu:' + d.tipo + ':' + d.u : null;
  if (d.k === 'file') return d.n ? 'file:' + d.n : null;
  return null;
}
const nfeTexto = h => { const x = document.createElement('div'); x.innerHTML = h; return (x.textContent || '').trim(); };
const nfeEsFav = cl => NFE.fav.includes(cl);
const nfeEtiDe = cl => (NFE.de[cl] || []).map(id => NFE.eti.find(e => e.id === id)).filter(Boolean);
/* La tinta sobre el color de una etiqueta: oscura sobre lo claro. */
function nfeTinta(c) {
  const m = /^#([0-9a-f]{6})$/i.exec(c || '');
  if (!m) return 'var(--sobre-fam)';
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#0C0E10' : '#FFFFFF';
}
/* Lo que ya no lleva ni estrella ni etiqueta se olvida. */
function nfePodar(cl) {
  if (NFE.de[cl] && !NFE.de[cl].length) delete NFE.de[cl];
  if (!nfeEsFav(cl) && !NFE.de[cl]) delete NFE.info[cl];
}
function nfeApuntar(cl, drag, texto) {
  if (drag) NFE.info[cl] = { d: JSON.parse(JSON.stringify(drag)), n: texto || (NFE.info[cl] && NFE.info[cl].n) || '' };
}

/* ---------- guardar y leer ---------- */
const nfeDatos = () => ({ dawningNav: 1, guardada: NFE.guardada, fav: NFE.fav, eti: NFE.eti, de: NFE.de, info: NFE.info });
const nfeValido = j => !!j && typeof j === 'object' && Array.isArray(j.fav) && Array.isArray(j.eti)
  && !!j.de && typeof j.de === 'object' && !!j.info && typeof j.info === 'object';
function nfePoner(j) {
  NFE.eti = j.eti.filter(e => e && e.id && e.n).map(e => ({ id: String(e.id), n: String(e.n), c: String(e.c || TRACK_COLORS[0]) }));
  const ids = new Set(NFE.eti.map(e => e.id));
  NFE.info = {};
  Object.keys(j.info).forEach(k => { const x = j.info[k]; if (x && x.d && typeof x.d === 'object') NFE.info[k] = { d: x.d, n: String(x.n || '') }; });
  NFE.fav = j.fav.filter(c => typeof c === 'string' && NFE.info[c]);
  NFE.de = {};
  Object.keys(j.de).forEach(k => {
    const l = Array.isArray(j.de[k]) ? [...new Set(j.de[k].filter(id => ids.has(id)))] : [];
    if (l.length && NFE.info[k]) NFE.de[k] = l;
  });
  NFE.guardada = String(j.guardada || '');
}
async function nfeEscribir(raiz) { await pdefEscribir(raiz, NFE_ARCH, JSON.stringify(nfeDatos(), null, 1)); }
async function nfeLeer() {
  const raiz = await pdefRaiz();
  let copia = null, arch = null;
  try { copia = await idbLeer('sesion', NFE_IDB); } catch (e) { globalThis.calla?.(e) }
  if (raiz) { try { arch = JSON.parse(await (await (await raiz.getFileHandle(NFE_ARCH)).getFile()).text()); } catch (e) { arch = null; } }
  const a = nfeValido(arch) ? arch : null, c = nfeValido(copia) ? copia : null;
  const j = a && c ? (String(c.guardada || '') > String(a.guardada || '') ? c : a) : (a || c);
  if (!j) return;
  nfePoner(j);
  if (raiz && j !== a) { try { await nfeEscribir(raiz); } catch (e) { globalThis.calla?.(e) } }       // la copia, a la carpeta
  if (j !== c) idbGuardar('sesion', NFE_IDB, nfeDatos()).catch(e => { globalThis.calla?.(e) });
}
function nfeGuardar() {
  NFE.guardada = new Date().toISOString();
  clearTimeout(NFE_T);
  NFE_T = setTimeout(async () => {
    try { await idbGuardar('sesion', NFE_IDB, nfeDatos()); } catch (e) { globalThis.calla?.(e) }
    const raiz = await pdefRaiz();
    if (raiz) { try { await nfeEscribir(raiz); } catch (e) { console.warn('[favoritos] no se pudo escribir en la carpeta de DAWning', e); } }
  }, 250);
}
const nfeCambio = () => { nfeGuardar(); renderBrowser(); };

/* ---------- marcar ---------- */
function nfeFav(cl, drag, texto) {
  if (nfeEsFav(cl)) { NFE.fav = NFE.fav.filter(x => x !== cl); nfePodar(cl); }
  else { nfeApuntar(cl, drag, texto); NFE.fav.push(cl); }
  nfeCambio();
}
function nfeEtiquetar(cl, drag, texto, id) {
  const l = NFE.de[cl] || [];
  if (l.includes(id)) { NFE.de[cl] = l.filter(x => x !== id); nfePodar(cl); }
  else { nfeApuntar(cl, drag, texto); NFE.de[cl] = l.concat(id); }
  nfeCambio();
}
function nfeNueva(nombre) {
  const ya = NFE.eti.find(e => e.n.toLowerCase() === nombre.toLowerCase());
  if (ya) return ya;
  const usados = NFE.eti.map(e => e.c);
  const c = TRACK_COLORS.find(x => !usados.includes(x)) || TRACK_COLORS[NFE.eti.length % TRACK_COLORS.length];
  const e = { id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: nombre, c };
  NFE.eti.push(e);
  return e;
}
/* Un diálogo con un nombre: crear (con `cl`, la pone en ese elemento) o renombrar (`e`). */
function nfeDialogo(cl, drag, texto, e) {
  const m = modal(e ? 'Renombrar etiqueta' : 'Nueva etiqueta', `
    <div class="frow"><label for="nfeNom">Nombre</label><input class="num" id="nfeNom" style="width:260px;text-align:left" maxlength="40" translate="no"></div>`,
  [[e ? 'Renombrar' : 'Crear', mm => {
    const inp = mm.querySelector('#nfeNom'), nombre = (inp.value || '').trim();
    if (!nombre) { inp.focus(); toast(T('Ponle un nombre a la etiqueta')); return; }
    if (e) {
      const otra = NFE.eti.find(x => x !== e && x.n.toLowerCase() === nombre.toLowerCase());
      if (otra) { toast(T('Ya hay una etiqueta «{x}»').replace('{x}', otra.n)); inp.focus(); return; }
      e.n = nombre;
    } else {
      const nueva = nfeNueva(nombre);
      if (cl) { nfeApuntar(cl, drag, texto); const l = NFE.de[cl] || []; if (!l.includes(nueva.id)) NFE.de[cl] = l.concat(nueva.id); }
      V.bOpen = { t: true }; V.bOpenEti = nueva.id;
    }
    closeModal(); nfeCambio();
  }, true], ['Cancelar', () => closeModal()]]);
  const inp = m.querySelector('#nfeNom');
  if (e) inp.value = e.n;
  inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); m.querySelector('.foot button').click(); } };
  inp.focus(); inp.select();
}
function nfeBorrarEtiqueta(e) {
  const borrar = () => {
    NFE.eti = NFE.eti.filter(x => x !== e);
    Object.keys(NFE.de).forEach(cl => { NFE.de[cl] = NFE.de[cl].filter(id => id !== e.id); nfePodar(cl); });
    if (V.bOpenEti === e.id) V.bOpenEti = null;
    closeModal(); nfeCambio();
  };
  const n = Object.keys(NFE.de).filter(cl => NFE.de[cl].includes(e.id)).length;
  if (!n) { borrar(); return; }
  modal('Borrar etiqueta', `<p>${escHtml(T('«{x}» está en {n} elemento(s). Los elementos se quedan; sólo se va la etiqueta.').replace('{x}', e.n).replace('{n}', n))}</p>`,
    [['Borrar', borrar, true], ['Cancelar', () => closeModal()]]);
}
function nfeMenuEtiqueta(ev, e) {
  menu(ev, [
    ['Renombrar…', () => nfeDialogo(null, null, '', e)],
    ['Color', null, null, () => TRACK_COLORS.map(c => [`<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;vertical-align:-1px;background:${colPista(c)}"></span>${e.c === c ? '✓' : ''}`,
      () => { e.c = c; nfeCambio(); }, null, null, 1])],
    '-',
    ['Borrar etiqueta', () => nfeBorrarEtiqueta(e)],
  ]);
}
/* El menú del botón derecho de un elemento. */
function nfeMenu(cl, drag, texto) {
  const tiene = new Set(NFE.de[cl] || []);
  const etis = () => NFE.eti.slice().sort((a, b) => a.n.localeCompare(b.n, 'es', { sensitivity: 'base' }))
    .map(e => [`<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:${colPista(e.c)}"></span>${escHtml(e.n)}`,
      () => nfeEtiquetar(cl, drag, texto, e.id), tiene.has(e.id) ? '✓' : null, null, 1])
    .concat(NFE.eti.length ? ['-'] : [], [['Nueva etiqueta…', () => nfeDialogo(cl, drag, texto)]]);
  return [
    [nfeEsFav(cl) ? 'Quitar de favoritos' : 'Añadir a favoritos', () => nfeFav(cl, drag, texto)],
    ['Etiquetas', null, null, etis],
  ].concat(drag && drag.pl && typeof plEjecItemsTipo === 'function' ? ['-', ...plEjecItemsTipo(drag.pl)] : []);
}
/* La estrella, los puntos de sus etiquetas y el botón derecho, en una ficha del navegador. */
function nfeAdornar(d, drag, label, clave) {
  const cl = clave || nfeClave(drag);
  if (!cl) return;
  const texto = (NFE.info[cl] && !drag) ? NFE.info[cl].n : nfeTexto(label);
  const etis = nfeEtiDe(cl);
  if (etis.length) {
    const pt = elx('span', 'betq', etis.map(e => `<i style="background:${colPista(e.c)}"></i>`).join(''));
    pt.title = etis.map(e => e.n).join(' · ');
    const lab = d.querySelector('span[style*="flex:1"]');
    if (lab) lab.after(pt); else d.appendChild(pt);
  }
  const fav = nfeEsFav(cl);
  /* La estrella va por CSS (`::before`): el texto de la ficha sigue siendo su nombre. */
  const b = elx('button', 'bfav' + (fav ? ' on' : ''));
  b.title = T(fav ? 'Quitar de favoritos' : 'Añadir a favoritos');
  b.setAttribute('aria-label', b.title);
  b.setAttribute('aria-pressed', fav ? 'true' : 'false');
  b.draggable = false;
  b.onmousedown = ev => ev.stopPropagation();
  b.ondblclick = ev => ev.stopPropagation();
  b.onclick = ev => { ev.stopPropagation(); nfeFav(cl, drag, texto); };
  d.appendChild(b);
  d.oncontextmenu = ev => { ev.preventDefault(); ev.stopPropagation(); menu(ev, nfeMenu(cl, drag, texto)); };
}

/* Lo que hay que pintar de una clave guardada, con lo que exista HOY:
   {html, txt, cls, meta, drag, ico, ok}. */
function nfeResolver(cl) {
  const inf = NFE.info[cl]; if (!inf || (DUSK && !DK.vale(inf.d))) return null;
  const d = inf.d, r = { html: escHtml(inf.n), txt: inf.n, cls: 'condev', meta: '', drag: d, ico: null, ok: false };
  try {
    if ((d.k === 'fx' || d.k === 'inst') && d.pl) {
      r.ico = iconoDev(d.k === 'inst' ? 'plugininst' : 'plugin');
      r.html = escHtml(d.pl.n); r.txt = d.pl.n; r.meta = escHtml(d.pl.f || '');
      r.ok = typeof PL !== 'undefined' && !!PL.lista && PL.lista.some(x => x.f === d.pl.f && (x.u || x.r) === (d.pl.u || d.pl.r));
    } else if (d.k === 'fx' || d.k === 'inst' || d.k === 'mfx') {
      const tabla = d.k === 'fx' ? DEVICES : d.k === 'inst' ? INSTS : MIDIFX;
      r.ico = iconoDev(d.t);
      if (tabla[d.t]) { r.ok = true; r.html = tabla[d.t].n; r.txt = nfeTexto(tabla[d.t].n); }
    } else if (d.k === 'preset') {
      r.ico = iconoDev(d.t);
      let p = null;
      if (cl.startsWith('pf:')) {
        const nom = cl.slice(('pf:' + d.t + ':').length);
        p = presetsFab(d.t).find(x => x.n === nom) || null;
        if (p) r.drag = Object.assign({}, d, { f: p.i, cl: presetClase(d.t) });
      } else p = (PRE.lista || []).find(x => x.tipo === d.t && x.ruta === d.u) || null;
      if (p) { r.ok = true; r.txt = presetNombre(p); r.html = presetEsc(r.txt); }
      try { r.meta = presetEsc(nfeTexto(presetFicha(d.t).n)) + (cl.startsWith('pu:') ? ' · ' + T('tuyo') : ''); } catch (e) { globalThis.calla?.(e) }
    } else if (d.k === 'canal') {
      const x = pcanBuscar(d);
      r.meta = escHtml(T(d.tipo === 'midi' ? 'Canal MIDI' : 'Canal de audio'));
      if (x) { r.ok = true; r.txt = x.n; r.html = escHtml(x.n); }
    } else if (d.k === 'file') {
      r.cls = 'aud'; r.html = escHtml(d.n); r.txt = d.n;
      r.ok = FILES.has(d.n);
    }
  } catch (e) { r.ok = false; }
  return r;
}
function nfeFicha(cl, item) {
  const r = nfeResolver(cl); if (!r) return null;
  if (r.ok) return item(r.html, r.cls, r.meta, r.drag, null, r.ico);
  const d = elx('div', 'bitem falta ' + r.cls,
    `${r.ico || '<span class="dot"></span>'}<span style="flex:1;overflow:hidden;text-overflow:ellipsis">${r.html}</span>${r.meta ? `<span class="meta">${r.meta}</span>` : ''}`);
  d.title = T(r.drag.k === 'file' ? 'No está en la carpeta abierta: abre su carpeta para usarlo' : 'No está disponible ahora');
  nfeAdornar(d, null, r.html, cl);
  return d;
}

/* Las dos secciones, arriba del todo. `group`, `item`, `q` y `match` son los de `renderBrowser`. */
function nfeGrupos(group, item, q, match) {
  const porTxt = (a, b) => a.txt.localeCompare(b.txt, 'es', { sensitivity: 'base' });
  const casa = (cl, r) => !q || match(r.txt) || nfeEtiDe(cl).some(e => match(e.n));
  /* FAVORITOS */
  const fav = NFE.fav.map(cl => ({ cl, r: nfeResolver(cl) })).filter(x => x.r && casa(x.cl, x.r))
    .sort((a, b) => porTxt(a.r, b.r));
  const fitems = fav.map(x => nfeFicha(x.cl, item)).filter(Boolean);
  if (!fitems.length && !q) fitems.push(el('div', 'bmore', T('Pulsa la ☆ de cualquier elemento, o su botón derecho, para tenerlo aquí')));
  group('v', 'Favoritos', fitems, fav.length);
  /* ETIQUETAS: una pastilla por etiqueta, en acordeón (`V.bOpenEti`). */
  const titems = [];
  if (!q) {
    const nueva = el('div', 'bact', T('Nueva etiqueta…'));
    nueva.onclick = () => nfeDialogo(null, null, '');
    titems.push(nueva);
  }
  const conEti = new Set();
  NFE.eti.slice().sort((a, b) => a.n.localeCompare(b.n, 'es', { sensitivity: 'base' })).forEach(e => {
    const todos = Object.keys(NFE.de).filter(cl => NFE.de[cl].includes(e.id)).map(cl => ({ cl, r: nfeResolver(cl) })).filter(x => x.r);
    const vis = q && !match(e.n) ? todos.filter(x => match(x.r.txt)) : todos;
    if (q && !vis.length) return;
    vis.forEach(x => conEti.add(x.cl));
    const ab = q ? true : V.bOpenEti === e.id;
    const c = colPista(e.c);
    const cab = elx('div', 'bsec eti' + (ab ? ' open' : ''), `<span class="tw">▶</span><span class="bsn" translate="no">${escHtml(e.n)}</span><span class="count">${vis.length}</span>`);
    cab.style.setProperty('--ec', c); cab.style.setProperty('--ect', nfeTinta(c));
    cab.dataset.foco = 't:' + e.id;
    cab.tabIndex = 0;
    cab.setAttribute('role', 'button');
    cab.setAttribute('aria-expanded', ab ? 'true' : 'false');
    cab.title = T('Botón derecho: renombrar, cambiar el color o borrar');
    cab.onclick = () => { if (q) return; V.bOpenEti = V.bOpenEti === e.id ? null : e.id; renderBrowser(); };
    cab.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cab.onclick(); } };
    cab.oncontextmenu = ev => { ev.preventDefault(); ev.stopPropagation(); nfeMenuEtiqueta(ev, e); };
    const caja = el('div', 'bseci' + (ab ? ' open' : ''));
    vis.sort((a, b) => porTxt(a.r, b.r)).forEach(x => { const f = nfeFicha(x.cl, item); if (f) caja.appendChild(f); });
    if (!vis.length) caja.appendChild(el('div', 'bmore', T('Vacía: botón derecho sobre un elemento ▸ Etiquetas')));
    titems.push(cab, caja);
  });
  if (!NFE.eti.length && !q) titems.push(el('div', 'bmore', T('Botón derecho sobre un elemento ▸ Etiquetas para ponerle una')));
  group('t', 'Etiquetas', titems, conEti.size);
}

[
  ['Favoritos', 'Favourites', 'Preferits'],
  ['Etiquetas', 'Tags', 'Etiquetes'],
  ['Añadir a favoritos', 'Add to favourites', 'Afegir a preferits'],
  ['Quitar de favoritos', 'Remove from favourites', 'Treure de preferits'],
  ['Nueva etiqueta…', 'New tag…', 'Etiqueta nova…'],
  ['Nueva etiqueta', 'New tag', 'Etiqueta nova'],
  ['Renombrar etiqueta', 'Rename tag', 'Canviar el nom de l\'etiqueta'],
  ['Renombrar…', 'Rename…', 'Canviar el nom…'],
  ['Renombrar', 'Rename', 'Canviar el nom'],
  ['Crear', 'Create', 'Crear'],
  ['Borrar etiqueta', 'Delete tag', 'Esborrar l\'etiqueta'],
  ['Ponle un nombre a la etiqueta', 'Give the tag a name', 'Posa un nom a l\'etiqueta'],
  ['Ya hay una etiqueta «{x}»', 'There is already a tag «{x}»', 'Ja hi ha una etiqueta «{x}»'],
  ['«{x}» está en {n} elemento(s). Los elementos se quedan; sólo se va la etiqueta.', '«{x}» is on {n} item(s). The items stay; only the tag goes.', '«{x}» és a {n} element(s). Els elements es queden; només se\'n va l\'etiqueta.'],
  ['Pulsa la ☆ de cualquier elemento, o su botón derecho, para tenerlo aquí', 'Click the ☆ on any item, or right-click it, to keep it here', 'Prem la ☆ de qualsevol element, o el seu botó dret, per tenir-lo aquí'],
  ['Botón derecho: renombrar, cambiar el color o borrar', 'Right-click: rename, change the colour or delete', 'Botó dret: canviar el nom, el color o esborrar'],
  ['Vacía: botón derecho sobre un elemento ▸ Etiquetas', 'Empty: right-click an item ▸ Tags', 'Buida: botó dret sobre un element ▸ Etiquetes'],
  ['Botón derecho sobre un elemento ▸ Etiquetas para ponerle una', 'Right-click an item ▸ Tags to give it one', 'Botó dret sobre un element ▸ Etiquetes per posar-li\'n una'],
  ['No está en la carpeta abierta: abre su carpeta para usarlo', 'Not in the open folder: open its folder to use it', 'No és a la carpeta oberta: obre la seva carpeta per fer-lo servir'],
  ['No está disponible ahora', 'Not available right now', 'No està disponible ara'],
].forEach(([es, en, ca]) => { if (!EN[es]) EN[es] = en; if (!CATALA[es]) CATALA[es] = ca; });

function renderBrowser() {
  const box = $('#bBody');
  /* Lo desplazado de cada lista se guarda antes de vaciar: cada sección
     desplaza la suya, y repintar —abrir un dispositivo en Presets, liberar
     muestras— no puede devolverla arriba. */
  const despl = {};
  box.querySelectorAll('.bgroup').forEach(g => { despl[g.dataset.k] = g.querySelector('.items').scrollTop; });
  const foco = box.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.foco : null;
  box.innerHTML = '';
  const q = (V.bFilter || '').trim().toLowerCase();
  box.classList.toggle('busca', !!q);

  const group = (key, title, items, extra, sub) => {
    if (!items.length && q) return;                 // el filtro oculta grupos vacíos
    if (DUSK && !DK.GRUPOS.includes(key)) return;   // DUSKing: sólo lo que se puede poner en un disco
    const open = q ? true : !!V.bOpen[key];         // al buscar se abre todo
    const g = el('div', 'bgroup' + (open ? ' open' : ''));
    g.dataset.k = key;
    g.style.setProperty('--gc', NAV_COLOR[key] || 'var(--n6)');
    const h = el('div', 'bhead',
      `<span class="tw">▶</span><span class="silk">${T(title)}${sub ? `<span class="bdir" translate="no"> · ${presetEsc(sub)}</span>` : ''}</span><span class="count">${extra ?? items.length}</span>`);
    h.tabIndex = 0;
    h.dataset.foco = 'g:' + key;
    h.setAttribute('role', 'button');
    h.setAttribute('aria-expanded', open ? 'true' : 'false');
    /* ACORDEÓN: abrir una sección cierra las demás; pulsar la abierta las
       deja todas cerradas. Buscando no se pliega nada: lo abierto lo decide
       el filtro. */
    h.onclick = () => { if (q) return; const abrir = !V.bOpen[key]; V.bOpen = {}; if (abrir) V.bOpen[key] = true; renderBrowser(); };
    h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.onclick(); } };
    const bx = el('div', 'items');
    items.forEach(i => bx.appendChild(i));
    g.append(h, bx); box.appendChild(g);
    if (despl[key]) bx.scrollTop = despl[key];
  };
  const match = s => !q || s.toLowerCase().includes(q);
  const item = (label, cls, meta, drag, title, ico) => {
    const d = el('div', 'bitem ' + cls,
      `${ico || '<span class="dot"></span>'}<span style="flex:1;overflow:hidden;text-overflow:ellipsis">${label}</span>${meta ? `<span class="meta">${meta}</span>` : ''}`);
    d.draggable = true;
    /* Un dispositivo dice QUÉ ES (`resumenDev`) y nada más; un preset, una
       muestra o un audio, dónde se suelta. */
    const que = drag && (drag.k === 'fx' || drag.k === 'inst' || drag.k === 'mfx') ? resumenDev(drag.t) : '';
    d.title = que || T(DUSK ? (drag && drag.k === 'preset' ? 'Suelta sobre una de las tres cadenas: entra el efecto con el preset puesto' : 'Arrastra a la lista o a la línea de tiempo. Doble clic: detrás del tema elegido') : title || 'Arrastra a una pista, a su canal del mezclador o a un carril');
    d.ondragstart = e => {
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', JSON.stringify(drag));
      /* Y ADEMÁS por referencia, porque `dataTransfer.getData()` no se puede
         leer durante `dragover`: el navegador sólo abre el contenido en el
         `drop`, para que una página no pueda espiar lo que le pasa por encima.
         La marca de inserción de la cadena necesita saber ANTES de soltar si
         esto es un dispositivo y de qué clase, así que se guarda aquí. Es lo
         mismo que ya hacía `DEV_ARRASTRE` con las fichas de la tira. */
      NAV_ARRASTRE = drag;
    };
    d.ondragend = () => { NAV_ARRASTRE = null; };
    d.ondblclick = () => dropPayload(drag, DUSK ? DK.destino() : V.selTrack, E ? E.position() : 0, null, true);   // con varias pistas seleccionadas, a todas
    /* Botón de preescucha para todo lo que sea audio */
    if (drag && (drag.k === 'buf' || drag.k === 'file')) {
      const clave = drag.k === 'buf' ? 'b:' + drag.id : 'f:' + drag.n;
      const suena = NAV.clave === clave;
      const pb = el('button', 'bplay' + (suena ? ' on' : ''), suena ? '■' : '▶');
      pb.title = T('Preescuchar · vuelve a pulsar para parar');
      pb.draggable = false;
      pb.onmousedown = ev => ev.stopPropagation();
      /* Sin esto, dos clics seguidos en ▶ llegaban al elemento y lo soltaban en
         la pista, que es lo que hace el doble clic sobre la ficha. */
      pb.ondblclick = ev => ev.stopPropagation();
      pb.onclick = async ev => {
        ev.stopPropagation();
        if (NAV.clave === clave) { navParar(); return; }
        navParar();
        try {
          let buf = drag.k === 'buf' ? BUFFERS.get(drag.id) : await bufPreescucha(drag.n);
          if (buf && buf.disco) buf = await clipDiscoTrozoReal(buf, 0, 30);   // del disco: el principio
          if (!buf) { toast(T('No se pudo leer ') + (drag.n || 'la muestra')); return; }
          navSonar(clave, buf, pb);
        } catch (e) { toast(T('No se pudo leer ') + (drag.n || 'la muestra')); }
      };
      d.appendChild(pb);
    }
    nfeAdornar(d, drag, label);        // FAVORITOS Y ETIQUETAS: la estrella y el botón derecho
    return d;
  };

  /* --- efectos e instrumentos primero: son lo que más se usa ---
     Por orden alfabético del NOMBRE, no del orden en que están escritos en el
     código: con trece efectos, la lista sin ordenar obliga a leérsela entera
     para encontrar uno. Se compara con `localeCompare` en español, que es lo
     que coloca bien los acentos y la ñ. */
  const porNombre = (tabla) => Object.keys(tabla)
    .filter(k => match(tabla[k].n))
    .sort((a, b) => tabla[a].n.localeCompare(tabla[b].n, 'es', { sensitivity: 'base' }));
  /* Los moduladores salen de `DEVICES` igual que los efectos —ahi es donde
     viven— pero se listan aparte y debajo de los dispositivos MIDI: son otra cosa y
     el navegador tiene que decirlo. El payload sigue siendo `k:'fx'`, que es lo
     que hace que al soltarlos entren en la cadena de audio. */
  /* Los analizadores, ARRIBA DEL TODO, a petición de Lord Labsubs: van a la
     misma cadena que los efectos —el payload es `k:'fx'`— pero no suenan, y
     son lo primero que se busca para mirar una señal. */
  nfeGrupos(group, item, q, match);      // FAVORITOS Y ETIQUETAS, arriba del todo
  group('a', 'Analizadores', porNombre(DEVICES).filter(esAnalizador)
    .map(k => item(DEVICES[k].n, 'condev', '', { k: 'fx', t: k }, null, iconoDev(k))));
  /* EFECTOS, POR TIPO, a petición de Lord Labsubs: con más de treinta, la
     lista entera ya no se lee. Los grupos de `NAV_FX_CATS` en un acordeón
     DENTRO de la sección —abrir uno cierra los otros, y Efectos sigue
     abierta; pulsar el abierto los deja todos cerrados—, con la cabecera en
     pastilla, del color de la sección. Cuál está abierto vive en
     `V.bOpenFx`; de entrada, ninguno. Buscando se abren todos los que tengan
     resultados y los vacíos no salen, como las secciones. Dentro de cada
     grupo, por orden alfabético. */
  {
    const fx = porNombre(DEVICES).filter(k => !esModulador(k) && !esAnalizador(k) && !esGenerador(k) && !esRack(k) && k !== 'plugin');
    const conocidas = NAV_FX_CATS.map(c => c[0]);
    const eitems = [];
    NAV_FX_CATS.concat([['otros', 'Otros']]).forEach(([c, nom]) => {
      const ks = fx.filter(k => c === 'otros' ? !conocidas.includes(DEVICES[k].cat) : DEVICES[k].cat === c);
      if (!ks.length) return;
      const abierta = q ? true : V.bOpenFx === c;
      const cab = el('div', 'bsec' + (abierta ? ' open' : ''),
        `<span class="tw">▶</span><span class="bsn">${T(nom)}</span><span class="count">${ks.length}</span>`);
      cab.dataset.c = c;
      cab.dataset.foco = 's:' + c;
      cab.tabIndex = 0;
      cab.setAttribute('role', 'button');
      cab.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      cab.onclick = () => { if (q) return; V.bOpenFx = V.bOpenFx === c ? null : c; renderBrowser(); };
      cab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cab.onclick(); } };
      const caja = el('div', 'bseci' + (abierta ? ' open' : ''));
      ks.forEach(k => caja.appendChild(item(DEVICES[k].n, 'condev', '', { k: 'fx', t: k }, null, iconoDev(k))));
      eitems.push(cab, caja);
    });
    group('e', 'Efectos', eitems, fx.length);
  }
  /* Los instrumentos salen en DOS grupos por su familia: SINTETIZADORES y
     DRUMS. El payload es el mismo `k:'inst'` —los dos van a la cabeza de una
     pista MIDI—; lo que cambia es dónde se buscan. La clave del grupo de
     sintetizadores sigue siendo `i` para que un plegado guardado se respete. */
  const insts = porNombre(INSTS);
  const itemInst = k => item(INSTS[k].n, 'condev', '', { k: 'inst', t: k }, null, iconoDev(k));
  group('i', 'Sintetizadores', insts.filter(k => familiaDev(k) !== 'drum' && !esRack(k) && k !== 'plugininst').map(itemInst));   // los plugins, en Plugins
  group('d', 'Cajas de Ritmo', insts.filter(k => familiaDev(k) === 'drum').map(itemInst));
  /* DISPOSITIVOS MIDI, por tipo, con el mismo acordeón que los efectos: abrir un
     grupo cierra el otro, pulsar el abierto los deja cerrados y buscando se abren
     los que tengan resultados. La pastilla cerrada lleva el ocre de la familia
     (`.bsec.midi`) y no el granate de los efectos. */
  {
    const mf = porNombre(MIDIFX);
    const conocidasM = NAV_MFX_CATS.map(c => c[0]);
    const mitems = [];
    NAV_MFX_CATS.concat([['otros', 'Otros']]).forEach(([c, nom]) => {
      const ks = mf.filter(k => c === 'otros' ? !conocidasM.includes(MIDIFX[k].cat) : MIDIFX[k].cat === c);
      if (!ks.length) return;
      const abierta = q ? true : V.bOpenMfx === c;
      const cab = el('div', 'bsec midi' + (abierta ? ' open' : ''),
        `<span class="tw">▶</span><span class="bsn">${T(nom)}</span><span class="count">${ks.length}</span>`);
      cab.dataset.c = c;
      cab.dataset.foco = 'm:' + c;
      cab.tabIndex = 0;
      cab.setAttribute('role', 'button');
      cab.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      cab.onclick = () => { if (q) return; V.bOpenMfx = V.bOpenMfx === c ? null : c; renderBrowser(); };
      cab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cab.onclick(); } };
      const caja = el('div', 'bseci' + (abierta ? ' open' : ''));
      ks.forEach(k => caja.appendChild(item(MIDIFX[k].n, 'condev', '', { k: 'mfx', t: k }, null, iconoDev(k))));
      mitems.push(cab, caja);
    });
    group('m', 'Dispositivos MIDI', mitems, mf.length);
  }
  group('o', 'Moduladores', porNombre(DEVICES).filter(esModulador)
    .map(k => item(DEVICES[k].n, 'condev', '', { k: 'fx', t: k }, null, iconoDev(k))));
  /* Los generadores, debajo de todo: van a la cadena de audio —el payload es
     `k:'fx'`— pero no son efectos, y se buscan para otra cosa. */
  /* CADENAS, aparte: una Cadena no es un efecto sino donde van los efectos. */
  group('r', 'Cadenas', porNombre(DEVICES).filter(esRack)
    .map(k => item(DEVICES[k].n, 'condev', '', { k: 'fx', t: k }, null, iconoDev(k)))
    .concat(DUSK ? [] : porNombre(INSTS).filter(esRack).map(k => item(INSTS[k].n, 'condev', '', { k: 'inst', t: k }, null, iconoDev(k)))));
  group('g', 'Generadores', porNombre(DEVICES).filter(esGenerador)
    .map(k => item(DEVICES[k].n, 'condev', '', { k: 'fx', t: k }, null, iconoDev(k))));
  /* PLUGINS (DAWning para Mac, fase 5). Debajo de Generadores (Lord Labsubs, 3-dic-2026): no son
     de DAWning, y entre Efectos y Sintetizadores se mezclaban con ellos.
     Lo que encuentra el escáner del
     motor, por formato (AU, VST3, CLAP), dentro de cada uno en Efectos e
     Instrumentos y dentro, por fabricante: tres acordeones, cada uno con más
     sangría (`.bsec.sub`, `.sub2`). Abrir un formato cierra los otros y «No
     se han podido leer» (`V.bOpenPlF`); abrir Efectos o Instrumentos cierra
     el otro (`V.bOpenPlT`, con el formato delante); abrir un fabricante
     cierra los demás (`V.bOpenPl`, con el formato y el tipo delante). Un
     plugin en varios formatos sale en cada uno. Arriba, buscar o volver a
     buscar. */
  if (plHay()) {
    const lista = (PL.lista || []).filter(x => (x.t === 'efecto' || (x.t === 'instrumento' && !DUSK)) && (match(x.n) || match(x.v || '')));
    const pitems = [], errItems = [];
    if (!q) {
      const e = PL.escaneando;
      const fila = elx('div', 'bact', e ? escHtml(T('Buscando plugins…') + (e.total ? ' ' + e.hechos + '/' + e.total : '')) : escHtml(PL.lista ? T('Volver a buscar plugins') : T('Buscar plugins (VST3, AU y CLAP)…')));
      fila.id = 'plProg';
      fila.title = T('Lee los plugins de /Library/Audio/Plug-Ins y de tu carpeta de plugins; los que no han cambiado no se vuelven a abrir');
      fila.onclick = () => { if (!PL.escaneando) plEscanear(false); };
      pitems.push(fila);
      if (PL.lista && PL.errores && PL.errores.length) {
        /* Los que no se han podido leer, con su motivo (sólo para Intel, no
           contesta, ha caído…), en el mismo acordeón que los formatos, debajo. */
        const K = '\u0000errores', ab = V.bOpenPlF === K;
        const ce = el('div', 'bsec' + (ab ? ' open' : ''), `<span class="tw">▶</span><span class="bsn">${escHtml(T('No se han podido leer'))}</span><span class="count">${PL.errores.length}</span>`);
        ce.tabIndex = 0;
        ce.setAttribute('role', 'button');
        ce.setAttribute('aria-expanded', ab ? 'true' : 'false');
        ce.onclick = () => { V.bOpenPlF = ab ? null : K; renderBrowser(); };
        ce.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ce.onclick(); } };
        const caja = el('div', 'bseci' + (ab ? ' open' : ''));
        const re = elx('div', 'bact', escHtml(T('Volver a probar éstos')));
        re.title = T('Vuelve a abrir los que no contestaron o cayeron (los que son sólo para Intel, no)');
        re.onclick = () => { if (!PL.escaneando) plEscanear(false, true); };
        caja.appendChild(re);
        PL.errores.slice().sort((a, b) => String(a.r).localeCompare(String(b.r), 'es', { sensitivity: 'base' })).forEach(x => {
          const d = elx('div', 'bmore', `<b>${escHtml(String(x.r).split('/').pop() || x.r)}</b> · ${escHtml(T(x.e))}`);
          d.title = x.r;
          caja.appendChild(d);
        });
        errItems.push(ce, caja);
      }
    }
    /* Una pastilla del acordeón: la de un formato o, con `sub`, la de un fabricante. */
    const pastilla = (cls, nom, n, abierta, foco, alPulsar) => {
      const cab = elx('div', cls + (abierta ? ' open' : ''), `<span class="tw">▶</span><span class="bsn">${escHtml(nom)}</span><span class="count">${n}</span>`);
      cab.dataset.foco = foco;
      cab.tabIndex = 0;
      cab.setAttribute('role', 'button');
      cab.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      cab.onclick = () => { if (q) return; alPulsar(); renderBrowser(); };
      cab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cab.onclick(); } };
      return cab;
    };
    const porNom = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });
    PL_FORMATOS.forEach(fm => {
      const enF = lista.filter(x => x.f === fm);
      if (!enF.length) return;
      const abF = q ? true : V.bOpenPlF === fm;
      const cajaF = el('div', 'bseci' + (abF ? ' open' : ''));
      [['efecto', 'Efectos'], ['instrumento', 'Instrumentos']].forEach(([tp, nomT]) => {
        const enT = enF.filter(x => x.t === tp);
        if (!enT.length) return;
        const kt = fm + '|' + tp, abT = q ? true : V.bOpenPlT === kt;
        const cajaT = el('div', 'bseci sub' + (abT ? ' open' : ''));
        [...new Set(enT.map(x => x.v || '—'))].sort(porNom).forEach(fb => {
          const ks = enT.filter(x => (x.v || '—') === fb).sort((a, b) => porNom(a.n, b.n));
          const kv = kt + '|' + fb, abV = q ? true : V.bOpenPl === kv;
          const caja = el('div', 'bseci sub2' + (abV ? ' open' : ''));
          /* Un instrumento va a una pista MIDI (`k:'inst'`), con el icono de los instrumentos. */
          ks.forEach(x => {
            const ins = x.t === 'instrumento', pl = { f: x.f, r: x.r, u: x.u, n: x.n, v: x.v, t: x.t };
            caja.appendChild(item(escHtml(x.n), 'condev', '', ins ? { k: 'inst', t: 'plugininst', pl } : { k: 'fx', t: 'plugin', pl }, null, iconoDev(ins ? 'plugininst' : 'plugin')));
          });
          cajaT.appendChild(pastilla('bsec sub2', fb, ks.length, abV, 'pl:' + kv, () => { V.bOpenPl = V.bOpenPl === kv ? null : kv; }));
          cajaT.appendChild(caja);
        });
        cajaF.appendChild(pastilla('bsec sub', T(nomT), enT.length, abT, 'plt:' + kt, () => { V.bOpenPlT = V.bOpenPlT === kt ? null : kt; }));
        cajaF.appendChild(cajaT);
      });
      pitems.push(pastilla('bsec', fm, enF.length, abF, 'plf:' + fm, () => { V.bOpenPlF = V.bOpenPlF === fm ? null : fm; }), cajaF);
    });
    pitems.push(...errItems);       // los que no se han podido leer, debajo de los formatos
    group('pl', 'Plugins', pitems, plUnicos(lista).length);
  }

  /* PRESETS (banner PRESETS): una fila por dispositivo que tenga alguno, de
     fábrica o tuyo, que se despliega con los suyos debajo. Buscando se abre
     todo y casan el nombre del preset, su categoría y el del dispositivo. La
     primera fila es la carpeta de los tuyos. */
  {
    if (!V.bOpenPre) V.bOpenPre = {};
    const pitems = [];
    if (!q && presetHayCarpetas()) {
      const txt = PRE.estado === 'abierta' ? T('Carpeta de presets · {x} · volver a leer').replace('{x}', presetEsc(PRE.dir.name))
        : PRE.estado === 'pedir' ? T('Volver a abrir la carpeta de presets «{x}»').replace('{x}', presetEsc(PRE.dir.name))
        : T('Elegir la carpeta de tus presets…');
      const fila = el('div', 'bact', txt);
      fila.onclick = () => { PRE.estado === 'abierta' ? presetLeer() : PRE.estado === 'pedir' ? presetReabrir() : presetElegirCarpeta(); };
      pitems.push(fila);
      if (PRE.malos) pitems.push(el('div', 'bmore', T('{n} archivo(s) de la carpeta no son presets que DAWning entienda').replace('{n}', PRE.malos)));
    }
    let npre = DUSK ? 0 : pcanNavFilas(pitems, q, match, item);       // PRESETS DE CANAL, delante
    const tipos = Object.keys(DEVICES).concat(Object.keys(INSTS), Object.keys(MIDIFX))
      .filter(k => (!DUSK || DK.vale({ k: 'preset', t: k })) && (presetsFab(k).length || presetsUsuario(k).length))
      .sort((a, b) => presetFicha(a).n.localeCompare(presetFicha(b).n, 'es', { sensitivity: 'base' }));
    tipos.forEach(k => {
      const nom = presetFicha(k).n;
      const todos = presetOrdenar(k, presetsUsuario(k).map(p => Object.assign({ tuyo: 1 }, p)).concat(presetsFab(k)));
      const vis = q ? todos.filter(p => match(nom) || match(presetNombre(p)) || match(p.n) || match(presetCatNombre(p.cat))) : todos;
      if (!vis.length) return;
      npre += vis.length;
      const abierto = q ? true : !!V.bOpenPre[k];
      const cab = elx('div', 'bsubg' + (abierto ? ' open' : ''), `<span class="tw">▶</span>${iconoDev(k)}<span>${nom}</span><span class="count">${vis.length}</span>`);
      cab.onclick = () => { V.bOpenPre[k] = !V.bOpenPre[k]; renderBrowser(); };
      cab.title = resumenDev(k);
      pitems.push(cab);
      const fila = (p, encat) => {
        const desc = p.fab ? (IDIOMA === 'en' && p.den ? p.den : IDIOMA === 'ca' ? presetDescCa(p.d) : p.d) : '';
        const fi = item(presetEsc(presetNombre(p)), 'condev pre' + (encat ? ' encat' : '') + (p.tuyo ? ' tuyo' : ''),
          encat ? (p.tuyo ? T('tuyo') : '') : presetEsc(presetCatNombre(p.cat)) + (p.tuyo ? ' · ' + T('tuyo') : ''),
          p.fab ? { k: 'preset', t: k, cl: presetClase(k), f: p.i } : { k: 'preset', t: k, cl: presetClase(k), u: p.ruta },
          'Suelta sobre una pista o en la cadena: entra el dispositivo con el preset puesto');
        if (desc) fi.title = desc;
        pitems.push(fi);
      };
      /* PRESETS EN ACORDEÓN (banner PRESETS): con muchos, por categoría, una
         abierta cada vez; buscando, la lista entera */
      const gc = abierto && !q ? presetPorCat(k, vis) : null;
      if (gc && presetEnAcordeon(gc)) {
        if (!V.bOpenPreCat) V.bOpenPreCat = {};
        gc.forEach(([c, ps]) => {
          const ab = V.bOpenPreCat[k] === c;
          const cc = elx('div', 'bsubg cat' + (ab ? ' open' : ''), `<span class="tw">▶</span><span>${presetEsc(presetCatRotulo(c))}</span><span class="count">${ps.length}</span>`);
          cc.dataset.foco = 'pc:' + k + '|' + c;
          cc.tabIndex = 0;
          cc.setAttribute('role', 'button');
          cc.setAttribute('aria-expanded', ab ? 'true' : 'false');
          cc.onclick = () => { V.bOpenPreCat[k] = ab ? null : c; renderBrowser(); };
          cc.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cc.onclick(); } };
          pitems.push(cc);
          if (ab) ps.forEach(p => fila(p, true));
        });
      } else if (abierto) vis.forEach(p => fila(p, false));
    });
    group('p', 'Presets', pitems, npre);
  }

  const samples = [...BUFNAMES.keys()].filter(id => BUFFERS.has(id) && !rmpEsSuya(id) && !laiEsCandidato(id) && !congEsSuyo(id) && match(BUFNAMES.get(id)));
  const usados = new Set(usedBuffers());
  const sitems = samples.map(id => item(BUFNAMES.get(id), 'aud' + (usados.has(id) ? '' : ' libre'),
    BUFFERS.get(id).duration.toFixed(1) + 's', { k: 'buf', id },
    usados.has(id) ? null : 'Sin usar en el proyecto · arrástrala a una pista o libérala'));
  const hu = huerfanos().length;
  if (hu) {
    const fila = el('div', 'bact', `Liberar ${hu} muestra${hu === 1 ? '' : 's'} sin usar · ${fmtSize(bytesDeHuerfanos())}`);
    fila.title = T('Suelta de la memoria las muestras que ya no usa ningún clip, sampler ni pad');
    fila.onclick = () => { const n = liberarHuerfanos(); renderBrowser(); toast(n === 1 ? T('1 muestra liberada') : T('{n} muestras liberadas').replace('{n}', n)); };
    sitems.push(fila);
  }
  /* Abierta y vacía, la tarjeta mediría sólo su cabecera: lo dice, como Carpeta. */
  if (!sitems.length) sitems.push(el('div', 'bitem', '<span style="color:var(--ink-faint)">' + T(DUSK ? 'Aún no hay ninguno' : 'Sin muestras todavía') + '</span>'));
  group('s', DUSK ? 'Audios del disco' : 'Muestras', sitems, samples.length);

  const fs = [...FILES.keys()].filter(match).sort();
  const shown = fs.slice(0, 250);
  const fitems = fs.length
    ? shown.map(n => item(n, 'aud', '', { k: 'file', n }))
    : [el('div', 'bitem', '<span style="color:var(--ink-faint)">' + T('Abre una carpeta para ver tus audios') + '</span>')];
  if (fs.length > shown.length) fitems.push(el('div', 'bmore', `+${fs.length - shown.length} ` + T('más · afina la búsqueda')));
  group('f', 'Carpeta', fitems, fs.length, DIRH ? DIRH.name : '');
  if (DUSK) { const g = DK.navProyectos(match, item); if (g.n || !q) group('pr', 'Proyectos DAWning', g.its, g.n); }
  /* En DUSKing, los audios delante: el orden es el de DK.GRUPOS. */
  if (DUSK) DK.GRUPOS.forEach(k => { const g = box.querySelector('.bgroup[data-k="' + k + '"]'); if (g) box.append(g); });
  if (foco) { const f = box.querySelector(`[data-foco="${foco}"]`); if (f) f.focus(); }
}

async function openFolder() {
  try {
    if (window.showDirectoryPicker) {
      DIRH = await window.showDirectoryPicker();
      FILES.clear();
      await walk(DIRH, '');
      V.bOpen = { f: true };   // acordeón: lo que se acaba de abrir, a la vista
      toast(T('{n} archivos de audio en {x}').replace('{n}', FILES.size).replace('{x}', DIRH.name));
    } else {
      $('#fileIn').click(); return;
    }
  } catch (e) { return; }
  renderBrowser();
}
async function walk(dir, prefix, depth = 0) {
  if (depth > 3) return;
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'file' && /\.(wav|aif|aiff|mp3|m4a|flac|ogg|opus|aifc)$/i.test(name)) FILES.set(prefix + name, h);
    else if (h.kind === 'directory') await walk(h, prefix + name + '/', depth + 1);
  }
}
/* ---------- un archivo, una muestra ----------
   Cada arrastre del mismo archivo lo descodificaba otra vez y guardaba una
   copia idéntica: tres arrastres de un WAV de dos segundos dejaban tres
   AudioBuffer y tres juegos de bytes en memoria, y en el navegador aparecían
   tres entradas con el mismo nombre. FILE_BUF recuerda qué identificador
   corresponde a cada archivo, con su firma —tamaño y fecha de modificación—
   para que un archivo editado por fuera sí vuelva a leerse. */
const FILE_BUF = new Map();   // clave de FILES → {id, firma}
/* Caché de preescucha: lo que suena al pulsar ▶ en el navegador no entra en el
   proyecto —no se registra en el motor ni se copia a los nodos de warp—, pero
   se guarda un rato por si acaba cayéndose a una pista. Cuatro archivos como
   mucho, el más viejo se suelta. */
const PREV = new Map();       // clave de FILES → {buf, firma}
const PREV_MAX = 4;

async function firmaArchivo(key) {
  const h = FILES.get(key); if (!h) return null;
  const f = h.getFile ? await h.getFile() : h;
  return { f, h, firma: f.size + ':' + (f.lastModified || 0) };
}

/* Devuelve el AudioBuffer del archivo sin meterlo en el proyecto. */
async function bufPreescucha(key) {
  const a = await firmaArchivo(key); if (!a) return null;
  const yaEnProyecto = FILE_BUF.get(key);
  if (yaEnProyecto && yaEnProyecto.firma === a.firma && BUFFERS.has(yaEnProyecto.id)) {
    const b = BUFFERS.get(yaEnProyecto.id);
    return b.disco ? clipDiscoTrozoReal(b, 0, 30) : b;       // del disco: el principio
  }
  const c = PREV.get(key);
  if (c && c.firma === a.firma) { PREV.delete(key); PREV.set(key, c); return c.buf; }   // renueva su turno
  /* Uno largo, que se leería del disco: sus primeros segundos, sin
     descodificarlo entero (no se guarda: no es el audio entero). */
  const ex = await clipDiscoPreescucha(a.f, key);
  if (ex) return ex;
  const buf = await decodificarAudio(await a.f.arrayBuffer(), key);
  PREV.set(key, { buf, firma: a.firma });
  while (PREV.size > PREV_MAX) PREV.delete(PREV.keys().next().value);
  return buf;
}

/* Devuelve el identificador de la muestra del proyecto para ese archivo,
   descodificándolo sólo si hace falta. */
async function bufDeArchivo(key, memoria) {
  const a = await firmaArchivo(key); if (!a) return null;
  const ya = FILE_BUF.get(key);
  if (ya && ya.firma === a.firma && BUFFERS.has(ya.id)) {
    /* Lo quiere un instrumento (`memoria`): si se leía del disco, a memoria. */
    if (memoria && BUFFERS.get(ya.id).disco) await clipDiscoAMemoria(ya.id);
    return { id: ya.id, reutilizado: true };
  }
  /* CLIPS DEL DISCO: un WAV o un AIFF largo no se descodifica, se lee del disco. */
  const dd = memoria ? null : await clipDiscoDeArchivo(key, a);
  if (dd) { PREV.delete(key); FILE_BUF.set(key, { id: dd.id, firma: a.firma }); return dd; }
  /* …y lo comprimido que ya tiene copia de trabajo no se vuelve a descodificar. */
  const cd = memoria ? null : await clipCopiaDeArchivo(key, a);
  if (cd) { PREV.delete(key); FILE_BUF.set(key, { id: cd.id, firma: a.firma }); return cd; }
  const pre = PREV.get(key);
  let buf;
  if (pre && pre.firma === a.firma) { buf = pre.buf; PREV.delete(key); }   // ya sonaba: no se vuelve a leer
  else buf = await decodificarAudio(await a.f.arrayBuffer(), key);
  const nombre = key.split('/').pop();
  const id = addBuffer(buf, nombre, null, { h: a.h, size: a.f.size });
  CLIP_FIRMAS.set(id, clipDiscoFirma(a.f));          // por si va a su copia de trabajo
  FILE_BUF.set(key, { id, firma: a.firma });
  return { id, reutilizado: false };
}

/* Muestras que ya no usa nadie. El proyecto acumulaba para siempre todo lo que
   se hubiera arrastrado alguna vez, aunque su clip se hubiera borrado. */
function huerfanos() {
  const usados = new Set(usedBuffers());
  // el loop de Loop Kreaitor que se está escuchando no es una muestra sin usar
  return [...BUFFERS.keys()].filter(id => !usados.has(id) && !laiEsCandidato(id));
}
function bytesDeHuerfanos() {
  return huerfanos().reduce((n, id) => {
    const b = BUFFERS.get(id);
    return n + (b && !b.disco ? b.length * b.numberOfChannels * 4 : 0) + (ORIG.get(id) && ORIG.get(id).bytes ? ORIG.get(id).bytes.length : 0);
  }, 0);
}
function liberarHuerfanos() {
  const lista = huerfanos();
  lista.forEach(id => {
    const bd = BUFFERS.get(id);
    if (bd && bd.disco) rmpLectorDisco().postMessage({ t: 'quitar', fid: bd.disco.fid });   // CLIPS DEL DISCO
    if (bd && bd.disco && typeof clipZonaSoltar === 'function') clipZonaSoltar(bd.disco, 0);
    BUFFERS.delete(id); PEAKS.delete(id); BUFNAMES.delete(id); ORIG.delete(id);
    if (E && E.unregisterBuffer) E.unregisterBuffer(id);
    for (const [k, v] of FILE_BUF) if (v.id === id) FILE_BUF.delete(k);
  });
  return lista.length;
}

})(); // ── fin de los nombres propios
