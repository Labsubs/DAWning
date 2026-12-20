/* ============================ ROMPLAKT · el instrumento ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpIdsDe, rmpMapas, rmpEsSuya, rmpArchivo, rmpLibNueva, rmpLibApuntar, rmpIndexar, rmpLibDeArchivos, rmpBuscar, rmpBufDe, rmpCargar, rmpAbrirArchivos, rmpGeo, rmpDibujar, rmpResumen, rmpParams, rmpLayout, rmpConstruir });
Object.defineProperties(globalThis, { RMP_LIB: { get: () => RMP_LIB, set: v => { RMP_LIB = v; }, enumerable: true, configurable: true }, RMP_SUYOS: { get: () => RMP_SUYOS, enumerable: true, configurable: true }, RMP_CACHE: { get: () => RMP_CACHE, enumerable: true, configurable: true }, RMP_EXT_INST: { get: () => RMP_EXT_INST, enumerable: true, configurable: true }, RMP_EXT_AUDIO: { get: () => RMP_EXT_AUDIO, enumerable: true, configurable: true }, RMP_EXT_PROT: { get: () => RMP_EXT_PROT, enumerable: true, configurable: true }, RMP_MAX_SUELTAS: { get: () => RMP_MAX_SUELTAS, enumerable: true, configurable: true }, rmpElegir: { get: () => rmpElegir, set: v => { rmpElegir = v; }, enumerable: true, configurable: true }, RMP_ENVIADAS: { get: () => RMP_ENVIADAS, enumerable: true, configurable: true } });
/* ============================================================================
   ROMPLAKT · LA LIBRERÍA, LA CARGA Y EL PANEL
   Un instrumento de Kontakt, SFZ o DecentSampler no viene solo: apunta a sus
   muestras por ruta, y una página web no puede abrir una ruta. Por eso se
   abre la CARPETA de la librería (`showDirectoryPicker`, o el selector de
   carpetas del navegador donde no lo hay) y se indexa entera: `RMP_LIB.idx`
   lleva cada archivo por su ruta en minúsculas, y `RMP_LIB.base` cada nombre
   de archivo con las rutas donde aparece. `rmpBuscar` resuelve una ruta del
   instrumento contra eso a la manera de ConvertWithMoss: la ruta tal cual
   desde la carpeta del instrumento; si no está, sus colas cada vez más cortas
   desde esa carpeta y desde las de encima; y si no, por el nombre del archivo
   —con la extensión cambiada a .ncw o a .wav, porque Kontakt comprime las
   librerías en NCW y la ruta sigue diciendo .wav—. Una SoundFont y un
   monolito llevan las muestras dentro y no necesitan carpeta.

   LO QUE SE GUARDA. El mapa de zonas va en el parámetro oculto `rmp` y cada
   muestra entra en `BUFFERS` con su identificador, a su frecuencia original:
   `usedBuffers` las cuenta, así que el proyecto guarda las del instrumento
   cargado —sólo ésas— y se abre en cualquier ordenador sin la librería. No
   salen en el navegador ni en «Cargar muestra…» de otros instrumentos
   (`rmpEsSuya`): son cien, y son de Romplakt. Tampoco se copian a los nodos
   de warp de las pistas de audio (`pushBuf`), que no las van a leer nunca.
   ========================================================================== */
let RMP_LIB = null;
const RMP_SUYOS = new Set();
const RMP_IDS = new WeakMap();
const RMP_CACHE = new Map();     // librería|ruta|tamaño|fecha → {id, info}
const RMP_EXT_INST = /\.(nki|nkm|sfz|sf2|dspreset)$/i;
const RMP_EXT_AUDIO = /\.(wav|wave|aif|aiff|aifc|ncw|flac|ogg|oga|mp3|m4a)$/i;
const RMP_EXT_PROT = /\.(nkx|nkr|nkc|nicnt|nksn)$/i;
/* Una carpeta de audios sin instrumento se toca como muestras sueltas, una
   por tecla como mucho: más no caben en el teclado. */
const RMP_MAX_SUELTAS = 128;
function rmpIdsDe(rmp) {
  let s = RMP_IDS.get(rmp);
  if (!s) { s = new Set((rmp.z || []).map(z => z.b).filter(Boolean)); RMP_IDS.set(rmp, s); }
  return s;
}
function rmpMapas() {
  const out = [];
  if (typeof P === 'undefined' || !P || !P.tracks) return out;
  for (const t of P.tracks) { const i = t.inst; if (i && i.type === 'romplakt' && i.params && i.params.rmp && i.params.rmp.z) out.push(i.params.rmp); }
  return out;
}
/* ¿Es una muestra de Romplakt? Las cargadas en esta sesión y las de los mapas
   del proyecto —las de un proyecto reabierto no pasaron por aquí—. */
function rmpEsSuya(id) {
  if (RMP_SUYOS.has(id)) return true;
  for (const m of rmpMapas()) if (rmpIdsDe(m).has(id)) return true;
  return false;
}

/* ---- la librería ---- */
async function rmpArchivo(h) { return h && h.getFile ? await h.getFile() : h; }
function rmpLibNueva(nom) { return { nom, idx: new Map(), base: new Map(), insts: [] }; }
function rmpLibApuntar(lib, ruta, h) {
  const r = rmpNormal(ruta), lo = r.toLowerCase();
  lib.idx.set(lo, { ruta: r, h });
  const b = rmpBase(lo);
  if (!lib.base.has(b)) lib.base.set(b, []);
  lib.base.get(b).push(lo);
  if (RMP_EXT_INST.test(r)) lib.insts.push(r);
}
async function rmpIndexar(dir) {
  const lib = rmpLibNueva(dir.name);
  lib.dir = dir;          // para leer del disco al reabrir (ver ROMPLAKT · leer del disco)
  let n = 0;
  const andar = async (d, pre, prof) => {
    if (prof > 12) return;
    for await (const [nom, h] of d.entries()) {
      if (nom[0] === '.') continue;
      if (h.kind === 'file') {
        rmpLibApuntar(lib, pre + nom, h);
        if (++n % 2000 === 0) toast(T('Leyendo la librería…') + ' ' + n, 1200);
      } else if (h.kind === 'directory') await andar(h, pre + nom + '/', prof + 1);
    }
  };
  await andar(dir, '', 0);
  lib.insts.sort((a, b) => a.localeCompare(b));
  return lib;
}
/* Sin `showDirectoryPicker` (Firefox, Safari): el selector de carpetas del
   navegador, que da una lista de archivos con su ruta relativa. */
function rmpLibDeArchivos(files) {
  let nom = 'Librería';
  const lista = [...files];
  if (lista.length && lista[0].webkitRelativePath) nom = lista[0].webkitRelativePath.split('/')[0];
  const lib = rmpLibNueva(nom);
  for (const f of lista) {
    const r = f.webkitRelativePath ? f.webkitRelativePath.split('/').slice(1).join('/') : f.name;
    rmpLibApuntar(lib, r, f);
  }
  lib.insts.sort((a, b) => a.localeCompare(b));
  return lib;
}
/* 3.10 del formato, para una carpeta elegida por el usuario. */
function rmpBuscar(lib, z, rutaInst) {
  if (!lib) return null;
  const dirI = rmpDir(rutaInst);
  const variantes = r => {
    const out = [r];
    const m = /^(.*)\.(wav|wave|aif|aiff|ncw)$/i.exec(r);
    if (m) for (const e of ['ncw', 'wav', 'aif', 'aiff']) if (e !== m[2].toLowerCase()) out.push(m[1] + '.' + e);
    return out;
  };
  const prueba = r => { for (const v of variantes(rmpNormal(r).toLowerCase())) if (lib.idx.has(v)) return lib.idx.get(v); return null; };
  let x = !z.abs ? prueba(z.ruta) : null;
  if (x) return x;
  const segs = rmpNormal(String(z.ruta).replace(/^[a-zA-Z]:/, '')).split('/').filter(s => s !== '..');
  const anc = []; for (let d = dirI; ; d = rmpDir(d)) { anc.push(d); if (!d) break; }
  for (let k = 0; k < segs.length; k++) {
    const cola = segs.slice(k).join('/');
    for (const a of anc) { x = prueba(rmpUnir(a, cola)); if (x) return x; }
  }
  const nom = rmpBase(z.ruta).toLowerCase();
  let cand = [];
  for (const v of variantes(nom)) if (lib.base.has(v)) cand = cand.concat(lib.base.get(v));
  if (!cand.length) return null;
  const cola = segs.join('/').toLowerCase();
  const comun = c => { let n = 0; const a = c.split('/'), b = cola.split('/'); while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; };
  cand.sort((a, b) => comun(b) - comun(a) || (b.startsWith(dirI.toLowerCase()) ? 1 : 0) - (a.startsWith(dirI.toLowerCase()) ? 1 : 0));
  return lib.idx.get(cand[0]);
}

/* ---- elegir de una lista ---- */
/* `titulo` llega ya traducido —puede ser el nombre de una librería, que no
   se traduce—. */
function rmpElegir(titulo, nombres) {
  return new Promise(res => {
    const op = nombres.map((n, i) => `<option value="${i}">${dauxHtml(n)}</option>`).join('');
    const m = modal('<span translate="no">' + dauxHtml(titulo) + '</span>',
      `<input class="num" id="rmpFil" placeholder="${T('Buscar…')}" style="width:100%;margin-bottom:6px">`
      + `<select id="rmpSel" size="14" style="width:100%;min-width:420px">${op}</select>`,
      [['Cargar', () => { const s = $('#rmpSel'); closeModal(); res(s && s.value !== '' ? +s.value : -1); }, 1]]);
    const sel = m.querySelector('#rmpSel'), fil = m.querySelector('#rmpFil');
    if (sel.options.length) sel.selectedIndex = 0;
    sel.ondblclick = () => { closeModal(); res(sel.value !== '' ? +sel.value : -1); };
    sel.onkeydown = e => { if (e.key === 'Enter') { closeModal(); res(sel.value !== '' ? +sel.value : -1); } };
    fil.oninput = () => {
      const q = fil.value.toLowerCase();
      let primero = -1;
      [...sel.options].forEach((o, i) => { const v = !q || nombres[i].toLowerCase().includes(q); o.hidden = !v; if (v && primero < 0) primero = i; });
      if (primero >= 0) sel.selectedIndex = primero;
    };
    const x = m.querySelector('[data-x]');
    if (x) { const c = x.onclick; x.onclick = () => { c && c(); res(-1); }; }
    setTimeout(() => fil.focus(), 0);
  });
}

/* ---- muestras sueltas: un instrumento de WAV ----
   La raíz de cada muestra sale de su bloque `smpl` o de su nombre («Piano
   C3.wav», «Cello_A#2.aif»), y cada una ocupa las teclas hasta la mitad del
   camino a la siguiente. Una sola, todo el teclado. */
function rmpNotaDeNombre(n) {
  const b = rmpBase(n).replace(/\.[^.]+$/, '');
  const m = /(?:^|[^a-z])([a-g])([#b]?)(-?\d)(?![0-9])/i.exec(b);
  if (m) { const v = rmpNota(m[1] + m[2] + m[3]); if (isFinite(v)) return v; }
  const d = /(?:^|[^0-9])(\d{2,3})(?![0-9])/.exec(b);
  if (d && +d[1] <= 127) return +d[1];
  return NaN;
}
function rmpDeMuestras(rutas) {
  const ins = rmpCrudo(rutas.length === 1 ? rmpBase(rutas[0]).replace(/\.[^.]+$/, '') : rmpBase(rmpDir(rutas[0])) || 'Muestras', 'Muestras');
  ins.pb = 2; ins.gn = ['Muestras'];
  const zs = rutas.map(r => ({ ruta: r, g: 0, r: rmpNotaDeNombre(r), rS: 1, lS: 1, e: [0.001, 0, 0, 1, 0.08] }));
  ins.z = zs; ins.repartir = 1;
  return ins;
}
function rmpRepartir(zs) {
  const vale = zs.filter(z => isFinite(z.r));
  vale.sort((a, b) => a.r - b.r);
  if (!vale.length) { zs.forEach(z => { z.r = 60; z.lk = 0; z.hk = 127; }); return; }
  vale.forEach((z, i) => {
    z.lk = i ? Math.floor((vale[i - 1].r + z.r) / 2) + 1 : 0;
    z.hk = i + 1 < vale.length ? Math.floor((z.r + vale[i + 1].r) / 2) : 127;
  });
  zs.filter(z => !isFinite(z.r)).forEach(z => { z.r = 60; z.lk = 0; z.hk = 127; });
}

/* ---- la carga ---- */
function rmpRegistrar(buf, nombre, src) {
  const id = uid('b');
  BUFFERS.set(id, buf); BUFNAMES.set(id, nombre || 'muestra');
  if (src) ORIG.set(id, { src: src.h, name: nombre || 'muestra', size: src.size });
  RMP_SUYOS.add(id);
  if (typeof E !== 'undefined' && E && E.registerBuffer) E.registerBuffer(id, buf);
  return id;
}
function rmpBufDe(r) {
  const len = r.chans[0].length;
  const b = ctx.createBuffer(Math.min(2, r.chans.length), Math.max(1, len), Math.max(3000, Math.min(768000, r.sr)));
  for (let c = 0; c < b.numberOfChannels; c++) b.getChannelData(c).set(r.chans[c].subarray ? r.chans[c].subarray(0, len) : r.chans[c]);
  return b;
}
/* Abre lo que sea —un archivo de la librería, uno suelto o varios audios— y
   deja el instrumento en el dispositivo. */
async function rmpCargar(dev, origen) {
  const lib = origen.lib || null;
  const ruta = origen.ruta;
  const avisa = t => toast('Romplakt · ' + t, 2500);
  let ins = null, embK = null;
  try {
    if (origen.audios) ins = rmpDeMuestras(origen.audios);
    else {
      if (RMP_EXT_PROT.test(ruta)) throw new RmpError(RMP_CIFRADO, 'cifrado');
      const ent = lib.idx.get(rmpNormal(ruta).toLowerCase());
      if (!ent) throw new RmpError(T('No se encuentra') + ' ' + ruta);
      const f = await rmpArchivo(ent.h);
      const u8 = new Uint8Array(await f.arrayBuffer());
      const ext = (/\.([^.]+)$/.exec(ruta) || [])[1].toLowerCase();
      if (ext === 'sfz') {
        const leerTexto = async r => { const e = lib.idx.get(rmpNormal(r).toLowerCase()); return e ? rmpUtf8(new Uint8Array(await (await rmpArchivo(e.h)).arrayBuffer())) : null; };
        ins = await rmpSfz(rmpUtf8(u8), ent.ruta, leerTexto);
      } else if (ext === 'dspreset') ins = rmpDs(rmpUtf8(u8), ent.ruta);
      else if (ext === 'sf2') {
        const sf = rmpSf2Leer(u8);
        if (!sf.presets.length) throw new RmpError('La SoundFont no tiene presets');
        let k = 0;
        if (sf.presets.length > 1) {
          k = await rmpElegir(T('Elegir programa de la SoundFont'), sf.presets.map(p => String(p.banco).padStart(3, '0') + ':' + String(p.prog).padStart(3, '0') + '  ' + p.n));
          if (k < 0) return false;
        }
        ins = rmpSf2(sf, sf.presets[k].i, ent.ruta);
      } else if (ext === 'nki' || ext === 'nkm') {
        const kk = await rmpKontakt(u8, ent.ruta);
        let k = 0;
        if (kk.lista.length > 1) { k = await rmpElegir(T('Elegir instrumento'), kk.lista.map(x => x.n)); if (k < 0) return false; }
        ins = kk.leer(k);
        embK = kk.emb;
      } else throw new RmpError(T('Romplakt no sabe leer') + ' .' + ext);
    }
  } catch (e) {
    toast((e.cod === 'cifrado' ? '' : 'Romplakt · ') + T(e.message || String(e)), 7000);
    return false;
  }
  /* Las muestras: cada una una vez, por su clave. */
  const claves = new Map();
  let faltan = 0;
  const faltaN = [];
  for (const z of ins.z) {
    let k = null, src = null;
    if (z.emb) k = 'e:' + z.emb;
    else if (embK) {
      const nom = rmpBase(z.ruta).toLowerCase();
      if (embK.has(nom)) { k = 'm:' + nom; src = { bytes: embK.get(nom), nom }; }
      else { const alt = nom.replace(/\.(wav|aif|aiff)$/, '.ncw'); if (embK.has(alt)) { k = 'm:' + alt; src = { bytes: embK.get(alt), nom: alt }; } }
    } else {
      const ent = origen.audios ? (lib && lib.idx.get(rmpNormal(z.ruta).toLowerCase())) : rmpBuscar(lib, z, ruta);
      if (ent) { k = 'f:' + ent.ruta.toLowerCase(); src = { ent }; }
    }
    if (!k) { faltan++; if (faltaN.length < 6) faltaN.push(rmpBase(z.ruta || z.emb)); z._k = null; continue; }
    z._k = k;
    if (!claves.has(k)) claves.set(k, src);
  }
  /* ¿DEL DISCO? (ver ROMPLAKT · leer del disco). DISCO, siempre que se pueda;
     AUTO, si lo que se puede leer así pasa de `RMP_AUTO_BYTES`. Lo que llega
     por el puente del agente (MCP) va siempre a memoria: el servidor manda
     los archivos enteros. */
  const libNom = lib && !lib.sueltos ? lib.nom : '';
  const lec = Math.round(+dev.params.lec || 0);
  let disco = lec === 2;
  if (lec === 0) {
    let bytes = 0;
    for (const [k, src] of claves) if (k[0] === 'f' && RMP_EXT_DISCO.test(src.ent.ruta)) {
      try { src.f = await rmpArchivo(src.ent.h); bytes += src.f.size; } catch (e) { globalThis.calla?.(e) }
    }
    disco = rmpAutoDisco(bytes);
  }
  if (lib && lib.mcp) disco = false;
  if (lib && lib.dir && libNom) rmpRecordarLib(libNom, lib.dir);
  const info = new Map();
  let hechas = 0, ultimo = 0, nDisco = 0;
  for (const [k, src] of claves) {
    try {
      let r = null, nombre = '', orig = null;
      if (k[0] === 'e') { const e = ins.emb.get(k.slice(2)); r = e; nombre = e.nom || k.slice(2); }
      else if (k[0] === 'm') { r = await rmpDescodificar(src.bytes, src.nom); nombre = src.nom; }
      else {
        const f = src.f || await rmpArchivo(src.ent.h);
        const cl = (lib ? lib.nom : '') + '|' + src.ent.ruta + '|' + f.size + '|' + (f.lastModified || 0);
        const ya = RMP_CACHE.get(cl);
        if (ya && (disco && RMP_EXT_DISCO.test(src.ent.ruta) ? RMP_DISCO.has(ya.id) : BUFFERS.has(ya.id))) {
          info.set(k, ya); hechas++; if (RMP_DISCO.has(ya.id)) nDisco++; continue;
        }
        nombre = rmpBase(src.ent.ruta);
        const c = disco && RMP_EXT_DISCO.test(src.ent.ruta) ? await rmpCabecera(f) : null;
        if (c) {
          /* Del disco: aquí sólo la cabecera; el audio, cuando suene. */
          const id = uid('b');
          rmpAltaDisco(id, f, c, src.ent.ruta, libNom, nombre);
          const it = { id, sr: c.sr, raiz: c.raiz, bucle: c.bucle, len: c.frames, ruta: rmpNormal(src.ent.ruta), tam: f.size };
          info.set(k, it); RMP_CACHE.set(cl, it); nDisco++;
          hechas++;
          continue;
        }
        const u8 = new Uint8Array(await f.arrayBuffer());
        r = await rmpDescodificar(u8, f.name);
        /* El original se guarda tal cual —con su nombre— si el navegador lo
           sabe abrir al reabrir el proyecto; un NCW no, y va en WAV. */
        if (!/\.ncw$/i.test(nombre)) orig = { h: src.ent.h, size: f.size };
        r.cl = cl; r.f = f; r.ruta = rmpNormal(src.ent.ruta);
      }
      const buf = rmpBufDe(r);
      const id = rmpRegistrar(buf, nombre, orig);
      /* De qué archivo salió: para pasarla al disco con el conmutador, y para
         encontrarla en la librería al reabrir. */
      if (r.f) RMP_ORIGEN.set(id, { f: r.f, ruta: r.ruta, lib: libNom });
      const it = { id, sr: r.sr0 || r.sr, raiz: r.raiz, bucle: r.bucle, len: r.chans[0].length * ((r.sr0 || r.sr) / r.sr) };
      if (r.f) { it.ruta = r.ruta; it.tam = r.f.size; }
      info.set(k, it);
      if (r.cl) RMP_CACHE.set(r.cl, it);
    } catch (e) {
      info.set(k, null);
      if (faltaN.length < 6) faltaN.push(k.slice(2));
    }
    hechas++;
    const ahora = performance.now();
    if (ahora - ultimo > 400) { ultimo = ahora; avisa(T('cargando muestras') + ' ' + hechas + '/' + claves.size); await new Promise(r => setTimeout(r)); }
  }
  /* Las zonas, con su muestra ya puesta. */
  const zs = [];
  for (const z of ins.z) {
    const k = z._k, it = k ? info.get(k) : null;
    delete z._k;
    if (!it) { if (k) faltan++; continue; }
    z.b = it.id; z.sr = it.sr;
    if (z.rS) { if (isFinite(it.raiz)) z.r = it.raiz; }
    if (z.lS && it.bucle) { z.lm = 1; z.la = it.bucle.a; z.lb = it.bucle.b; if (it.bucle.pp) z.pp = 1; }
    if (z.lbS) z.lb = it.bucle ? it.bucle.b : it.len;
    if (z.xfS) z.xf = Math.round(z.xfS * it.sr);
    for (const k of ['ruta', 'emb', 'abs', 'rS', 'lS', 'lbS', 'xfS']) delete z[k];
    zs.push(z);
  }
  if (ins.repartir) rmpRepartir(zs);
  if (!zs.length) {
    /* Elegido suelto, un .sfz o un .nki no trae sus muestras: lo que hace
       falta es la carpeta. */
    toast(T(lib && lib.sueltos ? 'Romplakt · sus muestras no están entre los archivos elegidos: abre la carpeta de la librería con «Abrir librería…»'
      : 'Romplakt · no se ha encontrado ninguna muestra del instrumento') + (faltaN.length ? ': ' + faltaN.join(', ') : ''), 8000);
    return false;
  }
  const rmp = { v: 1, n: ins.nom, f: ins.fmt, o: ruta || '', gn: ins.gn, z: zs, vt: ins.vt, rrk: ins.rrk, ks: ins.ks, pb: ins.pb };
  /* De dónde salió cada muestra dentro de su librería: lo que el proyecto
     guarda de las que se leen del disco, y lo que deja pasarlas de memoria a
     disco y al revés (ver ROMPLAKT · leer del disco). */
  { const m = {}, porId = new Map(); let hay = false;
    for (const it of info.values()) if (it) porId.set(it.id, it);
    for (const z of zs) { const it = porId.get(z.b); if (it && it.ruta) { m[z.b] = [it.ruta, it.tam || 0]; hay = true; } }
    if (hay) rmp.dd = { lib: libNom, m }; }
  H.push();
  dev.params.rmp = rmp;
  if (ins.pb > 0) dev.params.pb = Math.min(24, ins.pb);
  E.rehacerDev(dev); renderAll();    // UN CAMBIO, SU PISTA: sólo su instrumento
  const nZ = zs.length, nM = new Set(zs.map(z => z.b)).size;
  let msg = ins.nom + ' → Romplakt · ' + nZ + ' ' + T('zonas') + ', ' + nM + ' ' + T('muestras');
  if (nDisco) msg += ' · ' + nDisco + ' ' + T('desde el disco');
  if (faltan) msg += ' · ' + faltan + ' ' + T('sin muestra') + (faltaN.length ? ' (' + faltaN.join(', ') + ')' : '');
  if (ins.avisos && ins.avisos.length) msg += ' · ' + ins.avisos.slice(0, 2).join(' · ');
  toast(msg, faltan || (ins.avisos && ins.avisos.length) ? 8000 : 4000);
  return true;
}

/* ---- abrir: carpeta, archivos ---- */
async function rmpAbrirLibreria(dev) {
  let lib = null;
  if (window.showDirectoryPicker) {
    let dir;
    try { dir = await window.showDirectoryPicker({ id: 'romplakt' }); } catch (e) { return; }
    toast(T('Leyendo la librería…'), 1500);
    try { lib = await rmpIndexar(dir); } catch (e) { toast(T('No se pudo leer ') + dir.name); return; }
  } else {
    lib = await new Promise(res => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true;
      inp.onchange = () => res(inp.files && inp.files.length ? rmpLibDeArchivos(inp.files) : null);
      inp.click();
    });
    if (!lib) return;
  }
  RMP_LIB = lib;
  return rmpElegirDeLib(dev, lib);
}
async function rmpElegirDeLib(dev, lib) {
  if (!lib.insts.length) {
    /* Una carpeta de muestras sin instrumento: se toca como muestras sueltas. */
    let audios = [...lib.idx.values()].filter(e => RMP_EXT_AUDIO.test(e.ruta)).map(e => e.ruta).sort();
    if (!audios.length) { toast(T('No hay instrumentos en') + ' ' + lib.nom, 5000); return; }
    if (audios.length > RMP_MAX_SUELTAS) audios = audios.slice(0, RMP_MAX_SUELTAS);
    return rmpCargar(dev, { lib, audios });
  }
  if (lib.insts.length === 1) return rmpCargar(dev, { lib, ruta: lib.insts[0] });
  const k = await rmpElegir(lib.nom, lib.insts);
  if (k < 0) return;
  return rmpCargar(dev, { lib, ruta: lib.insts[k] });
}
/* Archivos sueltos: una SoundFont o un monolito se bastan solos; un .sfz o
   un .nki con sus muestras al lado, si se eligen a la vez; y unos audios,
   un instrumento de muestras. */
async function rmpAbrirArchivos(dev, files) {
  const lista = [...files];
  if (!lista.length) return;
  const lib = rmpLibNueva(T('archivos sueltos'));
  lib.sueltos = 1;
  for (const f of lista) rmpLibApuntar(lib, f.name, f);
  const inst = lista.filter(f => RMP_EXT_INST.test(f.name) || RMP_EXT_PROT.test(f.name));
  if (inst.length) return rmpCargar(dev, { lib, ruta: inst[0].name });
  const audios = lista.filter(f => RMP_EXT_AUDIO.test(f.name)).map(f => f.name).sort();
  if (audios.length) return rmpCargar(dev, { lib, audios });
  toast(T('Romplakt no sabe leer') + ' ' + lista[0].name, 5000);
}
function rmpPedirArchivos(dev) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.multiple = true;
  inp.accept = '.nki,.nkm,.sfz,.sf2,.dspreset,.nkx,.wav,.aif,.aiff,.ncw,.flac,.ogg,.mp3';
  inp.onchange = () => rmpAbrirArchivos(dev, inp.files || []);
  inp.click();
}
function rmpMenu(e, dev) {
  const items = [
    ['Abrir librería…', () => rmpAbrirLibreria(dev)],
    ['Abrir archivos…', () => rmpPedirArchivos(dev)]
  ];
  if (RMP_LIB && RMP_LIB.insts.length) items.push('-', [T('Otro de') + ' ' + dauxHtml(RMP_LIB.nom) + '…', () => rmpElegirDeLib(dev, RMP_LIB), null, null, 1]);
  if (dev.params.rmp && dev.params.rmp.z && dev.params.rmp.z.length) {
    /* Recoger: copia sus muestras a una carpeta que pasa a ser su librería
       (ver ROMPLAKT · leer del disco). Sólo si se sabe de qué archivos salieron. */
    if (dev.params.rmp.dd) items.push('-', ['Recoger muestras…', () => rmpRecoger(dev)]);
    items.push('-', ['Quitar instrumento', () => { H.push(); dev.params.rmp = null; E.rebuild(); renderAll(); }]);
  }
  menu(e, items);
}

/* ---- el visor: el mapa de zonas ----
   Teclas en horizontal —sólo las que usa el instrumento, con un margen— y
   velocidad en vertical, una caja por zona con el color de su grupo; las que
   suenan, encendidas. Debajo un teclado, con las teclas de cambio marcadas.
   La capa de las zonas se cachea por mapa, tamaño y tema: se repinta cada
   fotograma sólo lo que se enciende. */
const RMP_CAPA = new WeakMap();
function rmpRango(rmp) {
  let a = 127, b = 0;
  for (const z of rmp.z) { a = Math.min(a, z.lk | 0); b = Math.max(b, z.hk | 0); }
  if (rmp.ks) { a = Math.min(a, rmp.ks.lo); b = Math.max(b, rmp.ks.hi); }
  if (b < a) { a = 0; b = 127; }
  const falta = Math.max(0, 24 - (b - a + 1));
  a = Math.max(0, a - 2 - Math.floor(falta / 2)); b = Math.min(127, b + 2 + Math.ceil(falta / 2));
  return [a, b];
}
const RMP_TECLADO = 0.13;
function rmpGeo(rmp, W, H) {
  const [a, b] = rmpRango(rmp), kb = Math.round(H * RMP_TECLADO);
  const n = b - a + 1, kw = W / n, alto = H - kb - 2;
  return { a, b, kw, kb, alto, x: k => (k - a) * kw, y: v => alto - (v / 127) * alto };
}
const rmpNegra = k => [1, 3, 6, 8, 10].includes(((k % 12) + 12) % 12);
function rmpCapa(rmp, W, H, col) {
  const clave = W + 'x' + H + '|' + col + '|' + TEMA.n0;
  const c0 = RMP_CAPA.get(rmp);
  if (c0 && c0.clave === clave) return c0.cv;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), G = rmpGeo(rmp, W, H);
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  g.fillStyle = TEMA.n2;
  for (let k = G.a; k <= G.b; k++) if (k % 12 === 0) g.fillRect(Math.round(G.x(k)), 0, 1, G.alto);
  const nG = Math.max(1, (rmp.gn || []).length);
  for (const z of rmp.z) {
    const x0 = G.x(z.lk), x1 = G.x((z.hk | 0) + 1), y0 = G.y(Math.min(127, z.hv)), y1 = G.y(Math.max(0, (z.lv || 0) - 1));
    g.globalAlpha = 0.16 + 0.22 * (((z.g || 0) % nG) % 3) / 2 + (z.rt ? -0.08 : 0);
    g.fillStyle = col; g.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    g.globalAlpha = 0.55; g.strokeStyle = col; g.lineWidth = 1;
    g.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, y1 - y0 - 1));
  }
  g.globalAlpha = 1;
  const yk = H - G.kb;
  for (let k = G.a; k <= G.b; k++) {
    const ks = rmp.ks && k >= rmp.ks.lo && k <= rmp.ks.hi;
    g.fillStyle = ks ? (TEMA.cyan || col) : rmpNegra(k) ? TEMA.n3 : TEMA.n6;
    g.fillRect(Math.round(G.x(k)), yk, Math.max(1, Math.round(G.kw) - 1), G.kb);
  }
  RMP_CAPA.set(rmp, { clave, cv });
  return cv;
}
function rmpDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, rmp = dev.params.rmp;
  const col = pantFam(dev.type) || colorFam(dev.type) || '#E86A33';
  /* La línea de abajo dice cómo va la lectura del disco —la precarga que ha
     llegado, lo que llega tarde—, y eso cambia sin repintar el panel. Sólo se
     escribe si cambia. */
  const res = cv.parentNode && cv.parentNode.querySelector('.rmpres');
  if (res) { const t = rmpResumen(rmp, ansManejador(dev)); if (res.textContent !== t) res.textContent = t; }
  if (!rmp || !rmp.z || !rmp.z.length) {
    g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
    g.font = '18px ' + TEMA.mono; g.textAlign = 'center';
    g.fillText(T('ABRE UNA LIBRERÍA'), W / 2, H / 2 + 6); g.textAlign = 'left';
    return;
  }
  g.drawImage(rmpCapa(rmp, W, H, col), 0, 0);
  const h = ansManejador(dev), est = h && h.est;
  if (!est || !est.z || !est.z.length) return;
  const G = rmpGeo(rmp, W, H);
  g.fillStyle = col; g.globalAlpha = 0.85;
  for (const i of est.z) {
    const z = rmp.z[i]; if (!z) continue;
    const x0 = G.x(z.lk), x1 = G.x((z.hk | 0) + 1), y0 = G.y(Math.min(127, z.hv)), y1 = G.y(Math.max(0, (z.lv || 0) - 1));
    g.fillRect(x0, y0, Math.max(2, x1 - x0), Math.max(2, y1 - y0));
  }
  g.globalAlpha = 1;
}
function rmpResumen(rmp, h) {
  if (!rmp || !rmp.z || !rmp.z.length) return T('suelta aquí una librería, un instrumento o unos audios');
  const nM = new Set(rmp.z.map(z => z.b)).size, nG = (rmp.gn || []).length;
  const dsc = rmpEstadoDisco(rmp, h);
  return T(rmp.f || '') + ' · ' + rmp.z.length + ' ' + T('zonas') + ' · ' + nM + ' ' + T('muestras')
    + (nG > 1 ? ' · ' + nG + ' ' + T('grupos') : '') + (dsc ? ' · ' + dsc : '');
}
function rmpVisor(dev, apply) {
  const caja = el('div', 'rmpcaja');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:3px;margin-right:6px';
  const W = 280, ALTO = 112;
  const cv = el('canvas', 'lefovis rmpmapa');
  cv.width = W * 2; cv.height = ALTO * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + ALTO + 'px;display:block;cursor:pointer;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev;
  const barra = el('div', 'rmpbarra');
  barra.style.cssText = 'display:flex;align-items:center;gap:6px;max-width:' + W + 'px';
  const bCarga = el('button', 'sw', 'Cargar…');
  /* LECTURA: de dónde lee las muestras (ver ROMPLAKT · leer del disco). */
  const bLec = swBoton(INSTS.romplakt.p.find(d => d.k === 'lec'), dev, apply, { ancho: 1 });
  bLec.classList.add('rmplec');
  const nom = elx('span', 'note2', '');
  nom.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;margin:0';
  const rmp = dev.params.rmp;
  nom.textContent = rmp && rmp.z && rmp.z.length ? rmp.n : '';
  /* Si sus muestras están en una librería que todavía no se puede leer —falta
     el permiso del navegador, o no se sabe dónde está—, en lugar del nombre,
     el botón que lo arregla. */
  const libP = rmp && rmp.dd ? rmp.dd.lib || '' : null;
  const pend = libP !== null && RMP_PEND.get(libP);
  if (pend && pend !== 'leyendo' && rmpPendientes().get(libP)) {
    const bPend = el('button', 'sw on rmppend', pend === 'permiso' ? 'Dar permiso…' : 'Buscar la librería…');
    bPend.title = T('Las muestras están en') + ' «' + (libP || T('archivos sueltos')) + '»';
    bPend.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:130px';
    bPend.onclick = () => rmpPedirLib(dev);
    barra.append(bCarga, bLec, bPend);
  } else barra.append(bCarga, bLec, nom);
  const res = elx('div', 'note2 rmpres', '');
  res.style.cssText = 'margin:0;max-width:' + W + 'px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  res.textContent = rmpResumen(rmp, ansManejador(dev));
  caja.append(cv, barra, res);
  bCarga.onclick = e => rmpMenu(e, dev);
  /* Pulsar el mapa toca la tecla y la velocidad de ese punto. */
  cv.onpointerdown = ev => {
    const r = dev.params.rmp; if (!r || !r.z || !r.z.length) { rmpMenu(ev, dev); return; }
    const b = cv.getBoundingClientRect(), G = rmpGeo(r, W, ALTO);
    const x = ev.clientX - b.left, y = ev.clientY - b.top;
    const nota = Math.max(0, Math.min(127, Math.floor(G.a + x / G.kw)));
    const vel = y >= ALTO - G.kb ? 100 : Math.max(1, Math.min(127, Math.round((1 - y / G.alto) * 127)));
    const h = ansManejador(dev);
    if (!h || !h.node) return;
    const c = h.node.context;
    try { if (c.state !== 'running') c.resume(); } catch (e) { globalThis.calla?.(e) }
    const id = h.noteOn(c.currentTime + 0.01, nota, vel);
    const suelta = () => { h.noteOff(c.currentTime + 0.01, id); window.removeEventListener('pointerup', suelta); };
    window.addEventListener('pointerup', suelta);
  };
  /* Soltar: una carpeta —donde el navegador la da como carpeta—, una
     SoundFont, un instrumento o unos audios, en toda la sección. */
  queueMicrotask(() => {
    const s = caja.closest('.sect') || caja;
    s.classList.add('dropzone');
    s.addEventListener('dragover', ev => { ev.preventDefault(); ev.stopPropagation(); s.classList.add('drop'); });
    s.addEventListener('dragleave', () => s.classList.remove('drop'));
    s.addEventListener('drop', async ev => {
      ev.preventDefault(); ev.stopPropagation(); s.classList.remove('drop');
      const items = ev.dataTransfer.items ? [...ev.dataTransfer.items] : [];
      if (items.length && items[0].getAsFileSystemHandle) {
        const hs = (await Promise.all(items.map(i => i.kind === 'file' ? i.getAsFileSystemHandle() : null))).filter(Boolean);
        const dir = hs.find(x => x.kind === 'directory');
        if (dir) {
          toast(T('Leyendo la librería…'), 1500);
          try { RMP_LIB = await rmpIndexar(dir); } catch (e) { toast(T('No se pudo leer ') + dir.name); return; }
          rmpElegirDeLib(dev, RMP_LIB); return;
        }
      }
      const fich = ev.dataTransfer.files;
      if (fich && fich.length) { rmpAbrirArchivos(dev, fich); return; }
      const raw = ev.dataTransfer.getData('text/plain');
      let d2 = null; try { d2 = JSON.parse(raw); } catch (e) { return; }
      if (d2 && d2.k === 'file' && FILES.has(d2.n)) {
        const lib = rmpLibNueva(DIRH ? DIRH.name : T('Carpeta'));
        for (const [k, h] of FILES) rmpLibApuntar(lib, k, h);
        rmpCargar(dev, { lib, audios: [rmpNormal(d2.n)] });
      }
    });
  });
  return caja;
}

/* ---- la ficha ---- */
const RMP_MULT = v => { const m = Math.pow(8, Math.max(-1, Math.min(1, v / 100))); return '×' + (m >= 10 ? m.toFixed(0) : m >= 1 ? m.toFixed(2) : m.toFixed(3)); };
function rmpParams() {
  return [
    { k: 'rmp', n: 'Mapa', d: null, hidden: 1 },
    /* De dónde lee las muestras: lo decide la interfaz al cargar y al
       cambiarlo (ver ROMPLAKT · leer del disco). No se automatiza: mueve
       gigas de un sitio a otro. */
    { k: 'lec', n: 'Lectura', min: 0, max: 2, d: 0, step: 1, sw: ['AUTO', 'MEMORIA', 'DISCO'], sinApagado: 1, noauto: 1,
      h: 'De dónde lee las muestras. AUTO las deja en el disco si el instrumento es grande',
      hook(dev) { rmpLecturaCambio(dev); } },
    { k: 'tr', n: 'Transponer', min: -24, max: 24, d: 0, step: 1, u: ' st' },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
    { k: 'pb', n: 'Rango de bend', min: 0, max: 24, d: 2, step: 1, u: ' st' },
    { k: 'vib', n: 'Vibrato', min: 0, max: 100, d: 0, u: ' ct' },
    { k: 'vibR', n: 'Frec. vibrato', min: 0.5, max: 12, d: 5.5, u: ' Hz', log: 1 },
    /* MPE (1-nov-2026, ver EXPRESIÓN POR NOTA): el Rango, aparte del de la
       rueda de tono —éste es para el dedo, aquél para la rueda—, y los destinos
       fijos del deslizamiento (abre el corte) y de la presión (el volumen). */
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
    { k: 'mps', n: 'Desliz. → corte', min: 0, max: 100, d: 50, u: ' %' },
    { k: 'mpp', n: 'Presión → volumen', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'aA', n: 'Ataque', min: -100, max: 100, d: 0, format: RMP_MULT },
    { k: 'aD', n: 'Caída', min: -100, max: 100, d: 0, format: RMP_MULT },
    { k: 'aS', n: 'Sostenido', min: -100, max: 100, d: 0, u: ' %' },
    { k: 'aR', n: 'Liberación', min: -100, max: 100, d: 0, format: RMP_MULT },
    { k: 'vVel', n: 'Velocidad', min: 0, max: 200, d: 100, u: ' %' },
    { k: 'fMod', n: 'Modelo de filtro', min: 0, max: 4, d: 0, step: 1, sw: FIL_MODELOS,
      hook(dev, v) {
        const nT = Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(v) || 0))]);
        if (Math.round(+dev.params.ft || 0) >= nT) { dev.params.ft = 0; applyDev(dev, 'ft', 0, true); }
        if (typeof renderChain === 'function') renderChain();
      } },
    { k: 'ft', n: 'Respuesta', min: 0, max: 2, d: 0, step: 1, sw: ['BAJO', 'BANDA', 'ALTO'], sinApagado: 1,
      nDe: dev => Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(dev.params.fMod) || 0))]) },
    { k: 'cut', n: 'Corte', min: 20, max: 20000, d: 20000, u: 'Hz', log: 1 },
    { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'fKey', n: 'Seguim. teclado', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'fVel', n: 'Vel. filtro', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'fEnv', n: 'Env. filtro', min: -100, max: 100, d: 0, u: ' %' },
    { k: 'fDrv', n: 'Empuje', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'fa', n: 'Ataque filtro', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1 },
    { k: 'fd', n: 'Caída filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
    { k: 'fs', n: 'Sostenido filtro', min: 0, max: 100, d: 0, u: ' %' },
    { k: 'fr', n: 'Liberación filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
    { k: 'poly', n: 'Voces', min: 1, max: 88, d: 32, step: 1 },
    { k: 'rel', n: 'Liberaciones', min: 0, max: 100, d: 100, u: ' %' },
    { k: 'vol', n: 'Volumen', min: -36, max: 12, d: 0, u: ' dB' }
  ];
}

/* Lo que ya cruzó a cada contexto (ver `RMP_ALMACEN` en el worklet). */
/* Lo que ya cruzó a cada contexto (ver `RMP_ALMACEN` en el worklet), con su
   versión: una muestra que pasa de memoria a disco, o al revés, vuelve a
   cruzar. Las del disco cruzan sin audio —su largo, su frecuencia y su
   precarga— y, antes que ellas, el canal con el lector. */
const RMP_ENVIADAS = new WeakMap();
function rmpEntregar(ctx, node, BUFS, propio) {
  if (!BUFS) return;
  let env = RMP_ENVIADAS.get(ctx);
  if (!env) { env = new Map(); RMP_ENVIADAS.set(ctx, env); }
  const hace = new Set();
  for (const m of rmpMapas()) for (const id of rmpIdsDe(m)) hace.add(id);
  if (propio) for (const id of rmpIdsDe(propio)) hace.add(id);
  for (const id of hace) {
    const ver = RMP_VER.get(id) || 0;
    if (env.get(id) === ver) continue;
    const d = RMP_DISCO.get(id);
    if (d) {
      rmpPuertoPara(ctx, node);
      env.set(id, ver);
      alAmbito(node, { t: 'mst', id, fid: d.fid, len: d.len, sr: d.sr, cab: d.cab, mono: d.mono, fijar: !esFueraDeLinea(ctx) });
      continue;
    }
    if (!BUFS.has(id)) continue;
    env.set(id, ver);
    const b = BUFS.get(id);
    const L = b.getChannelData(0).slice(), R = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : null;
    alAmbito(node, { t: 'mst', id, L, R, sr: b.sampleRate }, R ? [L.buffer, R.buffer] : [L.buffer]);
  }
  for (const id of [...env.keys()]) if (!hace.has(id)) { env.delete(id); alAmbito(node, { t: 'mstDel', id }); }
}
function rmpLayout(dev) {
  const empuje = Math.round(+dev.params.fMod || 0) > 0;
  return [
    { t: 'INSTRUMENTO', propio: rmpVisor },
    { t: 'TONO', cols: [['tr', 'fino', 'pb'], ['vib', 'vibR', 'mpr']] },
    { t: 'AMPLITUD', cols: [['aA', 'aD', 'vVel'], ['aS', 'aR']] },
    { t: 'FILTRO', sw: ['fMod', 'ft'], swDer: 1, cols: [['cut', 'res', 'fKey'], empuje ? ['fEnv', 'fVel', 'fDrv'] : ['fEnv', 'fVel']] },
    { t: 'ENV. FILTRO', cols: [[['fa', 'Ataque'], ['fd', 'Caída']], [['fs', 'Sostenido'], ['fr', 'Liberación']]] },
    { t: 'MPE', cols: [['mps', 'mpp']] },
    { t: 'SALIDA', cols: [['poly', 'rel', 'vol']] }
  ];
}
function rmpConstruir(ctx) {
  const node = nuevoWorklet(ctx, 'romplakt-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
  const st = {};
  let n = 0, BUFS = null, mapa = null;
  const h = {
    out: node, node, st, est: null, disco: null, rmp: 1,
    setBuffers(m) { BUFS = m; rmpEntregar(ctx, node, BUFS, mapa); },
    /* Del disco: si este instrumento lee algo de él, y PREPARAR lo que va a
       sonar hasta una trama —lo usa `renderRango` al exportar—. */
    tieneDisco() { return !!mapa && mapa.z.some(z => RMP_DISCO.has(z.b)); },
    prep(hasta) {
      const id = ++RMP_PREP_N;
      return new Promise(res => {
        const to = setTimeout(() => { esperas.delete(id); res(null); }, 60000);
        esperas.set(id, m => { clearTimeout(to); res(m); });
        node.port.postMessage({ t: 'prep', id, hasta });
      });
    },
    set(k, v, t) {
      if (k === 'rmp') {
        st.rmp = v; mapa = v && v.z && v.z.length ? v : null;
        node.port.postMessage({ t: 'mapa', z: mapa ? mapa.z : [], vt: mapa ? mapa.vt : 1, rrk: mapa ? mapa.rrk : 0, ks: mapa ? mapa.ks : null });
        rmpEntregar(ctx, node, BUFS, mapa);
        return;
      }
      /* La rueda de tono, la de modulación y la expresión: con instante, del
         clip; sin él, del teclado en vivo. */
      if (k === 'bend' || k === 'mod' || k === 'expr') {
        if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', k, v: +v, f: Math.round(t * ctx.sampleRate) });
        else node.port.postMessage({ t: 'x', k, v: +v });
        return;
      }
      st[k] = v;
      node.port.postMessage({ t: 'p', k, v: +v });
    },
    expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
    /* La expresión por nota (ver EXPRESIÓN POR NOTA): 'xn', porque 'x' es la de canal. */
    expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: Math.round(t * ctx.sampleRate), id, k, v }); },
    noteOn(t, pitch, vel) {
      const id = 'r' + (++n);
      node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
      return id;
    },
    noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
    panic() { node.port.postMessage({ t: 'panic' }); }
  };
  const esperas = new Map();
  node.port.onmessage = e => {
    const m = e.data;
    if (!m) return;
    if (m.t === 'est') h.est = m;
    else if (m.t === 'disco') h.disco = m.d;
    else if (m.t === 'prepOk') { const f = esperas.get(m.id); if (f) { esperas.delete(m.id); f(m); } }
  };
  if (typeof RMP_TOPE_PRUEBA === 'number') alAmbito(node, { t: 'tope', n: RMP_TOPE_PRUEBA });
  return h;
}

})(); // ── fin de los nombres propios
