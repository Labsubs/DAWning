/* ============================ DUSKING · LOS DATOS DEL DISCO ============================
   Lo que se escribe dentro de lo publicado y no se oye: el año, el género, el
   sello, el código de barras, la portada y, de cada tema, su artista, quien lo ha
   escrito y su ISRC. Un diálogo con todo, y un paso de deshacer al aceptarlo.

   LA PORTADA es un archivo más del disco: `Portada.jpg` o `.png` en su carpeta,
   al lado del .dusking. En el proyecto sólo van su nombre y su medida
   (`P.dusking.portada`), que una imagen de 5 MB en cada paso de deshacer no
   puede ser. Aquí están los bytes de las de esta sesión, por su `id`; la última
   se guarda además en el navegador, por si se cierra sin haber guardado. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const PORTADAS = new Map(), CLAVE = 'duskPortada', LADO = 1400, PESO = 1.5e6;     // lo que va dentro de cada archivo
const D = () => P.dusking;
const portada = () => D().portada && PORTADAS.get(D().portada.id) || null;
const aJpeg = async (bm, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, w, h); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('JPEG')), 'image/jpeg', 0.92)); };
/* Un archivo de imagen → { id, arch, mime, w, h }, con sus bytes ya apuntados.
   JPEG y PNG se quedan como vienen; lo demás, en JPEG. */
async function leerPortada(f) {
  const bm = await createImageBitmap(f), { width: w, height: h } = bm, vale = /^image\/(jpeg|png)$/.test(f.type);
  const b = vale ? new Blob([await f.arrayBuffer()], { type: f.type }) : await aJpeg(bm, w, h);
  bm.close();
  const p = { id: uid('por'), arch: b.type === 'image/png' ? 'Portada.png' : 'Portada.jpg', mime: b.type, w, h };
  PORTADAS.set(p.id, b);
  idbGuardar('sesion', CLAVE, { id: p.id, b }).catch(e => { globalThis.calla?.(e); });
  return p;
}
Object.assign(DK, {
  portada,
  /* La que va dentro de cada archivo: la misma o, si es enorme, más pequeña. */
  async portadaDentro() {
    const b = portada(), p = D().portada; if (!b) return null;
    if (Math.max(p.w, p.h) <= LADO && b.size <= PESO) return { mime: p.mime, w: p.w, h: p.h, bytes: new Uint8Array(await b.arrayBuffer()) };
    const k = Math.min(1, LADO / Math.max(p.w, p.h)), w = Math.round(p.w * k), h = Math.round(p.h * k), bm = await createImageBitmap(b);
    try { return { mime: 'image/jpeg', w, h, bytes: new Uint8Array(await (await aJpeg(bm, w, h)).arrayBuffer()) }; } finally { bm.close(); }
  },
  /* Al guardar el disco: su imagen, al lado. */
  async guardarPortada(dir) {
    const b = portada(); if (!b) return;
    const h = await dir.getFileHandle(D().portada.arch, { create: true }), w = await h.createWritable();
    await w.write(b); await w.close();
  },
  /* Al abrirlo —`leer(nombre)` da su Blob— o al recuperar una sesión. */
  async traerPortada(leer) {
    const p = D().portada; if (!p || PORTADAS.has(p.id)) return;
    let b = null;
    if (leer) try { b = await leer(p.arch); } catch (e) { b = null; }
    if (!b) try { const g = await idbLeer('sesion', CLAVE); if (g && g.id === p.id) b = g.b; } catch (e) { globalThis.calla?.(e); }
    if (b) { PORTADAS.set(p.id, new Blob([b], { type: p.mime })); invalidar('lanes'); }
  },
  /* Los datos que van dentro de un archivo: el del tema `i` o, sin él, el del
     disco. `p`, el disco: al publicar, el de cuando se empezó. */
  datosPara(i, dentro, p = P) {
    const d = p.dusking, t = i == null ? null : p.tracks[i], tit = d.titulo || DK.nombre();
    return { titulo: t ? t.name : tit, artista: t && t.dusk.art || d.artista, disco: tit, artistaDisco: d.artista, pista: t ? i + 1 : 0, pistas: t ? p.tracks.length : 0,
      anio: d.anio, genero: d.genero, autor: t ? t.dusk.aut : '', isrc: t ? t.dusk.isrc : '', upc: d.upc, sello: d.sello, copyright: d.copyright, comentario: d.comentario, portada: dentro || null };
  },

  /* ---- el diálogo ---- */
  /* `id`, el tema por el que se abre. */
  datosDialogo(id) {
    let por = D().portada || null, url = '';
    const m = modal(T('Datos del disco'), `<div class="dkdatos"><div class="dkpor"><button type="button" class="dkimg" aria-label="${T('Portada')}"></button><div class="pie"><button type="button" class="pill" data-q>${T('Quitar la portada')}</button></div><small></small></div>
      <div class="dkcampos"></div></div><div class="dktemas" role="table"></div><div class="dkpie"><button type="button" class="pill" data-n>${T('Numerar los ISRC que faltan')}</button><small>${T('Van dentro de cada archivo que se publica, y en el CUE y el informe.')}</small></div>`,
      [['Cancelar', () => closeModal()], ['Aceptar', () => acepta(), true]]);
    const caja = m.querySelector('.dkcampos'), tabla = m.querySelector('.dktemas'), img = m.querySelector('.dkimg'), dice = m.querySelector('.dkpor small'), quita = m.querySelector('[data-q]');
    const entrada = (v, hueco, rot) => { const e = elx('input'); e.type = 'text'; e.spellcheck = false; e.autocomplete = 'off'; e.value = v || ''; e.placeholder = hueco || ''; e.setAttribute('aria-label', rot); return e; };
    const pinta = () => {
      const b = por && PORTADAS.get(por.id); if (url) URL.revokeObjectURL(url); url = b ? URL.createObjectURL(b) : '';
      img.style.backgroundImage = url ? 'url(' + url + ')' : ''; img.textContent = url ? '' : T(por ? 'Falta la imagen de la portada' : 'Portada: suelta aquí una imagen o pulsa');
      quita.hidden = !por; dice.textContent = por ? por.w + ' × ' + por.h + (por.w !== por.h ? ' · ' + T('no es cuadrada') : por.w < 3000 ? ' · ' + T('las plataformas piden 3000 × 3000') : '') : '';
      dice.classList.toggle('mal', !!por && (por.w !== por.h || por.w < 1400));
    };
    const pon = async f => { if (!f) return; try { por = await leerPortada(f); pinta(); } catch (e) { toast(T('No se puede leer esa imagen: usa JPEG o PNG'), 6000); } };
    img.onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/jpeg,image/png,image/webp'; i.onchange = () => pon(i.files[0]); i.click(); };
    img.ondragover = e => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; };
    img.ondrop = e => { e.preventDefault(); e.stopPropagation(); pon([...e.dataTransfer.files].find(f => /^image\//.test(f.type))); };
    quita.onclick = () => { por = null; pinta(); };
    const C = {};
    [['titulo', 'Título', 'Disco sin título'], ['artista', 'Artista', ''], ['anio', 'Año', String(new Date().getFullYear())], ['genero', 'Género', ''], ['sello', 'Sello', ''], ['upc', 'UPC o EAN', T('el código de barras')],
      ['copyright', 'Derechos', ''], ['comentario', 'Comentario', '']].forEach(([k, rot, hueco]) => {
      const l = elx('label', k === 'comentario' || k === 'copyright' ? 'ancho' : ''), s = elx('span'); s.textContent = T(rot); C[k] = entrada(D()[k], k === 'titulo' ? T(hueco) : hueco, T(rot)); l.append(s, C[k]); caja.append(l);
    });
    /* Lo que no cuadra, en rojo y con el porqué; en blanco no es un error. */
    const mira = (e, bien, porque) => { const mal = !!e.value.trim() && !bien(e.value); e.classList.toggle('mal', mal); e.title = mal ? T(porque) : ''; };
    const miraUpc = () => mira(C.upc, DATOSAUDIO.upcBien, 'Doce o trece cifras, y la última no cuadra con las demás o sobra o falta alguna');
    C.upc.oninput = miraUpc; miraUpc();
    const cab = elx('div', 'cab'); ['Nº', 'Título', 'Artista', 'Autoría', 'ISRC'].forEach(x => { const s = elx('span', 'silk'); s.textContent = T(x); cab.append(s); }); tabla.append(cab);
    const F = P.tracks.map((t, i) => {
      const f = elx('div', 'f'), n = elx('span', 'n'), d = t.dusk; n.textContent = i + 1; f.style.setProperty('--c', colPista(t.color));
      const q = { t, n: entrada(t.name, '', T('Título')), art: entrada(d.art, C.artista.value, T('Artista')), aut: entrada(d.aut, '', T('Autoría')), isrc: entrada(DATOSAUDIO.isrcLeer(d.isrc), i ? '' : 'ES-XXX-26-00001', 'ISRC') };
      f.append(n, q.n, q.art, q.aut, q.isrc); tabla.append(f); return q;
    });
    const isrcs = () => {
      const v = F.map(q => DATOSAUDIO.isrc(q.isrc.value));
      F.forEach((q, i) => { if (v[i] && v.indexOf(v[i]) !== v.lastIndexOf(v[i])) { q.isrc.classList.add('mal'); q.isrc.title = T('Dos temas no pueden llevar el mismo ISRC'); } else mira(q.isrc, DATOSAUDIO.isrcBien, 'Dos letras del país, tres del registrante, dos cifras del año y cinco del número'); });
    };
    F.forEach((q, i) => {
      q.isrc.oninput = isrcs; q.isrc.onblur = () => { q.isrc.value = DATOSAUDIO.isrcLeer(q.isrc.value); isrcs(); };
      ['n', 'art', 'aut', 'isrc'].forEach(k => { q[k].onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const s = F[i + (e.shiftKey ? -1 : 1)]; if (s) { s[k].focus(); s[k].select(); } } }; });
    });
    C.artista.oninput = () => F.forEach(q => { q.art.placeholder = C.artista.value; });
    /* Desde el primero que haya, seguidos: cada hueco, el siguiente libre. */
    m.querySelector('[data-n]').onclick = () => {
      const hay = new Set(F.map(q => DATOSAUDIO.isrc(q.isrc.value)).filter(Boolean)), i0 = F.findIndex(q => DATOSAUDIO.isrcBien(q.isrc.value));
      if (i0 < 0) { toast(T('Escribe el primero y los demás van detrás'), 5000); if (F[0]) F[0].isrc.focus(); return; }
      let v = F[i0].isrc.value;
      F.forEach((q, i) => { if (i <= i0 && q.isrc.value.trim()) return; if (q.isrc.value.trim()) { if (DATOSAUDIO.isrcBien(q.isrc.value)) v = q.isrc.value; return; } do v = DATOSAUDIO.isrcSigue(v); while (v && hay.has(DATOSAUDIO.isrc(v))); if (v) { q.isrc.value = v; hay.add(DATOSAUDIO.isrc(v)); } });
      isrcs();
    };
    m.onkeydown = e => { if (e.target.matches && e.target.matches('.dkdatos input,.dktemas input') && e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); };
    const acepta = () => {
      const n = {}, era = JSON.stringify([D(), P.tracks.map(t => [t.name, t.dusk])]);
      Object.keys(C).forEach(k => { n[k] = C[k].value.trim(); }); if (n.upc) n.upc = DATOSAUDIO.upc(n.upc);
      const pasa = () => { Object.assign(D(), n, { portada: por }); F.forEach(q => { const t = q.t; t.name = q.n.value.trim() || t.name; t.dusk.art = q.art.value.trim(); t.dusk.aut = q.aut.value.trim(); t.dusk.isrc = DATOSAUDIO.isrc(q.isrc.value); }); };
      const antes = [Object.assign({}, D()), P.tracks.map(t => [t.name, Object.assign({}, t.dusk)])];
      /* Aceptar sin haber cambiado nada no es un paso de deshacer. */
      pasa(); const cambia = JSON.stringify([D(), P.tracks.map(t => [t.name, t.dusk])]) !== era;
      Object.assign(D(), antes[0]); P.tracks.forEach((t, i) => { t.name = antes[1][i][0]; Object.assign(t.dusk, antes[1][i][1]); });
      closeModal(); if (url) URL.revokeObjectURL(url);
      if (cambia) DK.editar('Datos del disco', pasa);
    };
    pinta(); isrcs();
    const i = id ? P.tracks.findIndex(t => t.id === id) : -1; if (F[i]) { F[i].isrc.focus(); F[i].isrc.scrollIntoView({ block: 'nearest' }); } else C.titulo.focus();
  }
});
})(); // ── fin de los nombres propios
