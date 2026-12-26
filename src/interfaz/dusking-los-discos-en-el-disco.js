/* ============================ DUSKING · LOS DISCOS EN EL DISCO ============================
   Guardar y abrir. Un disco es una carpeta con su nombre y, dentro, sus cosas:

     <Nombre>/<Nombre>.dusking    el disco: orden, pausas, fundidos, niveles
     <Nombre>/Mezclas/            los audios de sus temas, copiados tal cual
     <Nombre>/Portada.jpg         su portada, si la tiene
     <Nombre>/Publicado/          lo publicado (DUSKING · PUBLICAR)

   Así se puede mover, copiar o mandar entera y sigue sonando. La carpeta de
   los discos es DUSKing, dentro de la de DAWning, y ahí se guardan sin que
   salga ningún selector: el primer ⌘S pregunta el nombre y nada más. Quien no
   tenga carpeta de DAWning, o quiera otro sitio, lo elige.

   `.dusking` es el sobre de un proyecto de DAWning (`envelope`) con la marca
   `dusking`: se abre con la misma carga defensiva. No lleva bitácora. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const CARPETA = 'DUSKing', AUDIOS = 'Mezclas', EXT = '.dusking', RECIENTES = 'duskRecientes';
/* Los audios que el disco abierto dice tener y no estaban: al guardar siguen en
   su índice, para que vuelvan solos el día que vuelva el archivo. */
let FALTAN = new Map();
/* Las mezclas que hizo DUSKing y ya no usa ningún tema. Las de esta sesión se
   apuntan en el disco y se quedan —deshacer puede volver a ellas—; las que ya
   venían apuntadas se borran al guardar. Sólo las suyas: lo que haya puesto la
   persona en Mezclas/ no se toca. */
let RESTOS = { viejos: [], nuevos: new Set(), escritas: new Map() };
/* Los archivos de Mezclas/ que el disco ha tenido desde que se abrió. */
let SESION = new Set();
const suNombre = n => String(n).split('/').pop().normalize('NFC').toLowerCase();       // en el Mac y en Windows, «A.wav» y «a.wav» son el mismo

const permiso = async (h, modo) => {
  try {
    let p = h.queryPermission ? await h.queryPermission({ mode: modo }) : 'granted';
    if (p !== 'granted' && h.requestPermission) p = await h.requestPermission({ mode: modo });
    return p === 'granted';
  } catch (e) { return false; }
};
/* La carpeta DUSKing. `pedir`, con un clic de por medio: si falta el permiso,
   se pide. */
async function carpeta(pedir) {
  if (pedir && DWC.estado === 'pedir') await dwcReabrir();
  return dwcSub(CARPETA);
}
/* El .dusking de una carpeta: el que se llama como ella o, si no, el último que
   se guardó. */
async function buscarEn(dir) {
  let mejor = null;
  try {
    for await (const [n, h] of dir.entries()) {
      if (h.kind !== 'file' || !n.toLowerCase().endsWith(EXT) || n[0] === '.') continue;
      const f = await h.getFile(), q = { dir, h, nombre: n.slice(0, -EXT.length), t: f.lastModified };
      if (!mejor || q.nombre === dir.name || (mejor.nombre !== dir.name && q.t > mejor.t)) mejor = q;
    }
  } catch (e) { return null; }
  return mejor;
}
async function losDeLaCarpeta() {
  const raiz = await carpeta(false), l = [];
  if (raiz) try { for await (const h of raiz.values()) if (h.kind === 'directory') { const q = await buscarEn(h); if (q) l.push(q); } } catch (e) { globalThis.calla?.(e); }
  return l.sort((a, b) => b.t - a.t);
}
/* Los que están en otro sitio, que hay que recordar porque no se pueden buscar. */
async function recientes() { try { return (await idbLeer('sesion', RECIENTES)) || []; } catch (e) { return []; } }
async function apuntar(dir) {
  const raiz = await carpeta(false);
  try { if (raiz && await raiz.resolve(dir)) return; } catch (e) { globalThis.calla?.(e); }
  const l = await recientes(), q = [{ dir, t: Date.now() }];
  for (const x of l) { let es = false; try { es = await x.dir.isSameEntry(dir); } catch (e) { es = true; } if (!es) q.push(x); }
  idbGuardar('sesion', RECIENTES, q.slice(0, 12)).catch(e => { globalThis.calla?.(e); });
}

/* Antes de dejar el disco que hay: ¿se guarda? Falso si se cancela. */
async function soltar(titulo) {
  if (DK.publicando()) { toast(T('Se está publicando este disco: espera a que acabe o déjalo de publicar'), 5000); return false; }
  if (!MOD) return true;
  const r = await elegirEntre(titulo, `<p>${escHtml(T('¿Guardar los cambios de «{x}»?').replace('{x}', DK.nombre()))}</p><div class="note-box">${T('Si no los guardas, se pierden.')}</div>`,
    ['Cancelar', 'No guardar', 'Guardar'], 2);
  if (r <= 0) return false;
  if (r === 2) { await DK.guardar(); if (MOD) return false; }
  return true;
}

/* ---- guardar ---- */
/* Pregunta el nombre y el sitio. Devuelve { nombre, donde: 'aqui' | 'otra' } o null. */
function preguntar(nombre, sitio) {
  return new Promise(res => {
    let hecho = false; const fin = v => { if (hecho) return; hecho = true; closeModal(); res(v); };
    const va = donde => { const n = safeName(m.querySelector('input').value.trim()); if (!n) { m.querySelector('input').focus(); return; } fin({ nombre: n, donde }); };
    const bs = [['Cancelar', () => fin(null)]];
    if (sitio) bs.push(['En otra carpeta…', () => va('otra')], ['Guardar', () => va('aqui'), true]);
    else bs.push(['Elegir ubicación…', () => va('otra'), true]);
    const m = modal(T('Guardar el disco'), `<div class="dkguardar"><label>${T('Nombre del disco')}<input type="text" spellcheck="false"></label>
      <div class="note-box">${sitio ? T('Se guarda en {x}, en una carpeta con su nombre: el disco y una copia de los audios de sus temas.').replace('{x}', '<b translate="no">' + escHtml(sitio) + '</b>')
        : T('Se crea una carpeta con el nombre del disco y, dentro, el disco y una copia de los audios de sus temas. Elige dónde ponerla.')}</div></div>`, bs);
    const i = m.querySelector('input'); i.value = nombre; i.focus(); i.select();
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); va(sitio ? 'aqui' : 'otra'); } else if (e.key === 'Escape') fin(null); };
    m.querySelector('[data-x]').onclick = () => fin(null);
    const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(null); else setTimeout(vigilar, 250); }; setTimeout(vigilar, 250);
  });
}
let GUARDANDO = false;
Object.assign(DK, {
  dir: null, archivo: null,              // la carpeta del disco abierto y el nombre de su .dusking
  nombre: () => P.dusking.titulo || (DK.dir && DK.dir.name) || T('Disco sin título'),
  async guardar(otra) {
    if (GUARDANDO) return;
    if (!window.showDirectoryPicker) { toast(T('Este navegador no deja escribir carpetas. Con Chrome, con Edge o con la aplicación, sí.'), 7000); return; }
    GUARDANDO = true;
    try {
      let dir = !otra && DK.dir && await permiso(DK.dir, 'readwrite') ? DK.dir : null, archivo = DK.archivo;
      if (!dir) {
        const hay = DWC.estado === 'abierta' || DWC.estado === 'pedir';
        const q = await preguntar(P.dusking.titulo || (DK.dir && DK.dir.name) || '', hay ? DWC.dir.name + ' ▸ ' + CARPETA : '');
        if (!q) return;
        let raiz = q.donde === 'aqui' ? await carpeta(true) : null;
        if (!raiz) { try { raiz = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dusking-discos' }); } catch (e) { return; } }
        /* Elegida la propia carpeta del disco, no se crea otra dentro. */
        let ya = raiz.name === q.nombre ? raiz : null;
        if (!ya) try { ya = await raiz.getDirectoryHandle(q.nombre); } catch (e) { ya = null; }
        const suyo = ya && await buscarEn(ya);
        let mismo = false; try { mismo = !!(suyo && DK.dir && await DK.dir.isSameEntry(ya)); } catch (e) { mismo = false; }
        if (suyo && !mismo && await elegirEntre('Guardar el disco', `<p>${escHtml(T('Ya hay un disco «{x}» en esa carpeta').replace('{x}', q.nombre))}</p><div class="note-box">${T('Si lo sustituyes, se escribe encima.')}</div>`, ['Cancelar', 'Sustituirlo'], 0) !== 1) return;
        try { dir = ya || await raiz.getDirectoryHandle(q.nombre, { create: true }); } catch (e) { toast(T('No se pudo crear la carpeta: ') + (e.message || e), 7000); return; }
        archivo = suyo ? suyo.h.name : q.nombre + EXT;
        if (!P.dusking.titulo) P.dusking.titulo = q.nombre;
      }
      toast(T('Guardando el disco…'), 60000);
      const sdir = await dir.getDirectoryHandle(AUDIOS, { create: true });
      const suyos = new Set(usedBuffers(true, true)), assets = (await collectAssets('orig', sdir)).filter(a => suyos.has(a.id));
      await guardarAudios(sdir, assets); await DK.guardarPortada(dir);
      if (DK.dir && dir !== DK.dir) RESTOS = { viejos: [], nuevos: new Set(), escritas: new Map() };       // otra carpeta: aquí no ha escrito nada
      const borrar = apuntarRestos(assets); assets.forEach(a => SESION.add(suNombre(a.name)));
      const fh = await dir.getFileHandle(archivo || dir.name + EXT, { create: true });
      const w = await fh.createWritable(); await w.write(sobre(assets)); await w.close();
      for (const n of borrar) try { await sdir.removeEntry(n); } catch (e) { globalThis.calla?.(e); }
      DK.dir = dir; DK.archivo = fh.name; P.name = DK.nombre();
      marcarGuardado(); apuntar(dir); invalidar('lanes');
      toast(T('Disco guardado en «{x}» · {n} audio(s), {t}').replace('{x}', dir.name).replace('{n}', assets.length)
        .replace('{t}', fmtSize(assets.reduce((s, a) => s + (a.blob ? a.blob.size : a.bytes.length), 0))), 5000);
    } catch (e) { toast(T('Error al guardar: ') + (e.message || e), 8000); }
    finally { GUARDANDO = false; }
  },

  /* ---- los audios que ya no usa ----
     Sustituir el audio de un tema, o quitarlo, deja su archivo en Mezclas/:
     puede ser el único que quede de él. Así que se quitan cuando se pide y
     viéndolos antes: los que no nombra ningún .dusking de la carpeta. Los que el
     disco ha tenido desde que se abrió se quedan, que deshacer puede volver a ellos. */
  async limpiar() {
    if (!DK.dir || GUARDANDO) return;
    if (MOD) { toast(T('Guarda antes el disco: se mira lo que usa el guardado'), 5000); return; }
    try {
      if (!await permiso(DK.dir, 'readwrite')) return;
      const usados = new Set(), sobran = []; let hoy = 0;
      for await (const [n, h] of DK.dir.entries()) if (h.kind === 'file' && n.toLowerCase().endsWith(EXT)) (JSON.parse(await (await h.getFile()).text()).assets || []).forEach(a => usados.add(suNombre(a.file)));
      const sdir = await DK.dir.getDirectoryHandle(AUDIOS);
      for await (const [n, h] of sdir.entries()) if (h.kind === 'file' && DK.AUDIO.test(n) && !usados.has(suNombre(n))) { if (SESION.has(suNombre(n))) hoy++; else sobran.push({ n, t: (await h.getFile()).size }); }
      const luego = hoy ? T('Los que ha tenido el disco desde que lo abriste se quedan, por si deshaces. Al volver a abrirlo se podrán quitar.') : '';
      if (!sobran.length) { toast(T('En «{x}» no sobra ningún audio').replace('{x}', AUDIOS) + (luego ? '. ' + luego : ''), 6000); return; }
      sobran.sort((a, b) => a.n.localeCompare(b.n));
      const l = sobran.slice(0, 12).map(x => `<li>${escHtml(x.n)} · ${escHtml(fmtSize(x.t))}</li>`).join('') + (sobran.length > 12 ? `<li>${T('y {n} más').replace('{n}', sobran.length - 12)}</li>` : '');
      if (await elegirEntre('Quitar los audios sin usar', `<p>${escHtml(T(sobran.length === 1 ? 'En «{x}» hay 1 audio que este disco ya no usa: {t}' : 'En «{x}» hay {n} audios que este disco ya no usa: {t}').replace('{x}', AUDIOS).replace('{n}', sobran.length).replace('{t}', fmtSize(sobran.reduce((s, x) => s + x.t, 0))))}</p><ul class="dkavisos">${l}</ul><div class="note-box">${T('Se borran de la carpeta del disco y no se pueden recuperar.')}${luego ? ' ' + luego : ''}</div>`,
        ['Cancelar', 'Quitarlos'], 0) !== 1) return;
      let k = 0; for (const x of sobran) try { await sdir.removeEntry(x.n); k++; } catch (e) { globalThis.calla?.(e); }
      toast(T(k === 1 ? '1 archivo quitado' : '{n} archivos quitados').replace('{n}', k));
    } catch (e) { toast(T('No se ha quitado nada: ') + (e.message || e), 8000); }
  },

  /* ---- disco nuevo ---- */
  async nuevo() {
    if (!await soltar('Disco nuevo')) return;
    stop(); P = DISCO.nuevo(); E.P = P; tempoInvalidar(); E.rebuild(); H.reset(); bitNuevo();
    estrenar(null, null); syncTop(); renderAll(); marcarGuardado(); toast(T('Disco nuevo'));
  },

  /* ---- abrir ---- */
  async abrirDialogo() {
    if (!window.showDirectoryPicker) { toast(T('Este navegador no deja abrir carpetas. Con Chrome, con Edge o con la aplicación, sí.'), 7000); return; }
    if (!await soltar('Abrir disco')) return;
    const m = modal(T('Abrir disco'), `<div class="dkdiscos">${T('Buscando tus discos…')}</div>`, [
      ['Cancelar', () => closeModal()],
      ['Otra carpeta…', async () => { let d; try { d = await window.showDirectoryPicker({ id: 'dusking-discos', mode: 'readwrite' }); } catch (e) { return; } closeModal(); await DK.abrirCarpeta(d); }]
    ]);
    const caja = m.querySelector('.dkdiscos');
    const pon = async () => {
      const l = await losDeLaCarpeta(), otros = await recientes();
      if (!caja.isConnected) return;
      caja.innerHTML = '';
      const fila = (nombre, dice, fn) => { const b = el('button'); b.type = 'button'; const s = elx('span'), i = elx('small'); s.textContent = nombre; i.textContent = dice; b.append(s, i); b.onclick = fn; caja.append(b); };
      if (DWC.estado === 'pedir') fila(T('Dar permiso a «{x}»').replace('{x}', DWC.dir.name), T('para ver tus discos'), async () => { if (await dwcReabrir()) pon(); });
      l.forEach(q => fila(q.nombre, new Date(q.t).toLocaleDateString(IDIOMA_LOC(), { day: 'numeric', month: 'long', year: 'numeric' }), () => { closeModal(); DK.abrirCarpeta(q.dir); }));
      otros.forEach(q => fila(q.dir.name, T('en otra carpeta'), async () => { if (!await permiso(q.dir, 'readwrite')) return; closeModal(); DK.abrirCarpeta(q.dir); }));
      if (!caja.children.length) { const n = elx('div', 'note-box'); n.textContent = T('Aún no hay discos en la carpeta DUSKing. Si tienes alguno en otro sitio, ábrelo con «Otra carpeta…».'); caja.append(n); }
      const b = caja.querySelector('button'); if (b) b.focus();
    };
    pon();
  },
  /* Llega un tema de DAWning y no hay ningún disco abierto: ¿a cuál va? Sin
     elegir, a uno nuevo. */
  async elegirDiscoPara(nombre) {
    const l = await losDeLaCarpeta(); if (!l.length) return;
    await new Promise(res => {
      let hecho = false; const fin = async dir => { if (hecho) return; hecho = true; closeModal(); if (dir) await DK.abrirCarpeta(dir); res(); };
      const m = modal(escHtml(T('¿A qué disco va «{x}»?').replace('{x}', nombre)), '<div class="dkdiscos"></div>', [['Un disco nuevo', () => fin(), true]]);
      l.forEach(q => { const b = elx('button'), s = elx('span'), i = elx('small'); b.type = 'button'; s.textContent = q.nombre; i.textContent = new Date(q.t).toLocaleDateString(IDIOMA_LOC(), { day: 'numeric', month: 'long', year: 'numeric' }); b.append(s, i); b.onclick = () => fin(q.dir); m.querySelector('.dkdiscos').append(b); });
      m.querySelector('[data-x]').onclick = () => fin();
      const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(); else setTimeout(vigilar, 250); }; setTimeout(vigilar, 250);
    });
  },
  async abrirCarpeta(dir, h) {
    try {
      const q = h ? { h } : await buscarEn(dir);
      if (!q) { toast(T('En «{x}» no hay ningún disco de DUSKing').replace('{x}', dir.name), 7000); return false; }
      let sdir = null; try { sdir = await dir.getDirectoryHandle(AUDIOS); } catch (e) { globalThis.calla?.(e); }
      const asa = async p => sdir ? sdir.getFileHandle(String(p).split('/').pop()) : null;
      await cargar(await (await q.h.getFile()).text(),
        async p => { const a = await asa(p); return a ? new Uint8Array(await (await a.getFile()).arrayBuffer()) : null; },
        async p => { const a = await asa(p); return a ? { f: await a.getFile(), h: a } : null; }, dir, q.h.name);
      apuntar(dir);
      return true;
    } catch (e) { toast(T('No se pudo abrir: ') + (e.message || e), 8000); return false; }
  },
  /* Un .dusking suelto —arrastrado, o de un diálogo—: el navegador da el
     archivo y no lo que tiene al lado. Si es de los de la carpeta DUSKing, se
     abre desde ahí; si no, hay que pedir la carpeta. */
  async abrirDeArchivo(h) {
    if (!await soltar('Abrir disco')) return;
    const f = h.getFile ? await h.getFile() : h, txt = await f.text();
    const d = await suCarpeta(f.name, txt); if (d) { await DK.abrirCarpeta(d.dir, d.h); return; }
    if (await elegirEntre('Abrir disco', `<p>${escHtml(T('Para leer los audios de «{x}», DUSKing necesita la carpeta donde está.').replace('{x}', f.name))}</p>`, ['Cancelar', 'Elegir la carpeta…'], 1) !== 1) return;
    let dir; try { dir = await window.showDirectoryPicker(Object.assign({ mode: 'readwrite' }, h.getFile ? { startIn: h } : {})); } catch (e) { return; }
    await DK.abrirCarpeta(dir);
  },
  /* Doble clic en el Finder o en el Explorador, desde la aplicación. */
  async abrirDeFuera(x) {
    if (!x || !x.url || !await soltar('Abrir disco')) return;
    const r = await fetch(x.url); if (!r.ok) throw new Error(T('no se puede leer') + ' ' + x.nombre);
    const txt = await r.text(), d = await suCarpeta(x.nombre, txt);
    if (d) { await DK.abrirCarpeta(d.dir, d.h); return; }
    /* Sin permiso para su carpeta, los audios los sirve la aplicación. */
    await cargar(txt, async p => { const a = await fetch(x.mezclas + encodeURIComponent(String(p).split('/').pop())); return a.ok ? new Uint8Array(await a.arrayBuffer()) : null; }, null, null, null,
      async n => { const a = await fetch(x.mezclas + encodeURIComponent(n)); if (!a.ok) throw new Error(n); return a.arrayBuffer(); });
  }
});
/* La carpeta de este .dusking, si es una de las que se conocen: mismo nombre y
   guardado en el mismo instante. */
async function suCarpeta(nombre, txt) {
  const cuando = t => { try { return JSON.parse(t).guardado; } catch (e) { return null; } }, yo = cuando(txt);
  const l = (await losDeLaCarpeta()).concat(await Promise.all((await recientes()).map(async q => { try { return await q.dir.queryPermission({ mode: 'read' }) === 'granted' ? await buscarEn(q.dir) : null; } catch (e) { return null; } })));
  for (const q of l) if (q && q.h.name === nombre && cuando(await (await q.h.getFile()).text()) === yo) return q;
  return null;
}
function apuntarRestos(assets) {
  const van = new Set(assets.map(a => a.name)), mias = new Set(DK.mezclas());
  RESTOS.escritas.forEach((n, id) => { if (!van.has(n)) RESTOS.nuevos.add(n); });
  assets.forEach(a => { if (mias.has(a.id)) RESTOS.escritas.set(a.id, a.name); });
  van.forEach(n => RESTOS.nuevos.delete(n));
  const q = RESTOS.viejos.filter(n => !van.has(n)); RESTOS.viejos = [];
  return q;
}
function sobre(assets) {
  const usados = new Set(usedBuffers(true, true)), van = new Set(assets.map(a => a.id));
  const faltan = [...FALTAN.values()].filter(a => usados.has(a.id) && !van.has(a.id));
  return JSON.stringify({
    dusking: 1, dawning: 2, guardado: new Date().toISOString(),
    assets: assets.map(a => ({ id: a.id, file: AUDIOS + '/' + a.name, name: BUFNAMES.get(a.id) || a.name })).concat(faltan),
    restos: RESTOS.nuevos.size ? [...RESTOS.nuevos] : undefined,
    project: JSON.parse(JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v))
  }, null, 1);
}
/* `fuera(nombre)`, los bytes de lo que está a su lado cuando no hay carpeta. */
async function cargar(txt, bytes, blob, dir, archivo, fuera) {
  let j; try { j = JSON.parse(txt); } catch (e) { throw new Error(T('el archivo no es un disco de DUSKing')); }
  if (!j || !j.dusking || !j.project) throw new Error(T('el archivo no es un disco de DUSKing'));
  stop();
  const faltan = await loadEnvelope(j, bytes, blob);
  H.reset(); estrenar(dir, archivo);
  /* Un nombre de archivo y nada más: lo de `restos` se borra. */
  RESTOS.viejos = (Array.isArray(j.restos) ? j.restos : []).filter(n => typeof n === 'string' && / mezcla \d+(_\d+)?\.wav$/.test(n) && !/[\/\\]/.test(n));
  (j.assets || []).forEach(a => { if (a && a.file) SESION.add(suNombre(a.file)); });
  { const mias = new Set(DK.mezclas()); (j.assets || []).forEach(a => { if (a && mias.has(a.id)) RESTOS.escritas.set(a.id, String(a.file).split('/').pop()); }); }
  FALTAN = new Map((j.assets || []).filter(a => a && !BUFFERS.has(a.id)).map(a => [a.id, a]));
  await DK.traerPortada(async n => dir ? (await dir.getFileHandle(n)).getFile() : fuera ? new Blob([await fuera(n)]) : null);
  P.name = DK.nombre(); renderAll(); marcarGuardado();
  toast(faltan.length ? T('Disco abierto · faltan {n} audio(s)').replace('{n}', faltan.length) : T('Disco abierto: «{x}»').replace('{x}', DK.nombre()), 5000);
  avisarMigracion();
}
/* Lo que es de la ventana y no del disco vuelve a su sitio. */
function estrenar(dir, archivo) {
  DK.dir = dir; DK.archivo = archivo; DK.sel = null; DK.repite = false; DK.uniones = null; FALTAN = new Map(); RESTOS = { viejos: [], nuevos: new Set(), escritas: new Map() }; SESION = new Set();
  DK.proyectosDisco();
  E.startBeat = 0; DK.asentado(); DK.verTodo();
}
})(); // ── fin de los nombres propios
