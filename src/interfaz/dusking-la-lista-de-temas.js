/* ============================ DUSKING · LA LISTA DE TEMAS ============================
   Los temas en su orden, con lo que se mira de cada uno: la pausa que lleva
   delante, lo que dura, en qué minuto del disco empieza y a qué nivel va. Al
   lado, la ficha del elegido, con lo que no cabe en una fila: fundidos,
   recortes y la curva del cruce. Sin ninguno elegido, la ficha es la del disco.

   La lista NO se rehace al repintar: cada fila se queda y se pone al día. Así
   se puede escribir en una cifra mientras el disco suena y las demás cambian. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const AUDIO = /\.(wav|wave|aif|aiff|aifc|flac|mp3|m4a|mp4|ogg|oga|opus|caf)$/i;
const FORMATOS = 'WAV, AIFF, FLAC, MP3, M4A, OGG y OPUS';
const FILAS = new Map();                 // id del tema → su fila
let FICHA = null;                        // { id, campos } de lo que enseña la ficha
let LEYENDO = 0;
const SUELTA = 'Arrastra aquí proyectos de DAWning o archivos de audio, o pulsa para elegirlos';

/* ---- los campos de un tema, en la lista y en la ficha ---- */
const falta = t => !BUFFERS.has((clip(t) || {}).bufId);
const cola = t => { const c = clip(t); return Math.max(0, t.dusk.dur - c.offset - c.len); };
function ponPausa(t, v) { t.dusk.pausa = v; }
/* Un cruce se dice en positivo —«Cruce 3 s»— y se guarda en negativo. En la
   ficha el rótulo ya dice que es un cruce: ahí va el número solo. */
const CRUCE = () => ({ en: 'Cross', ca: 'Creua' })[IDIOMA] || 'Cruce';       // la palabra entera no cabe en su columna
function campoPausa(t, ficha) {
  const i = () => DK.indice(t.id);
  return DK.campo({
    txt: 'Pausa del tema', tit: 'Segundos de silencio antes del tema. En negativo, se pisa con el anterior y es un cruce. Doble clic: la pausa del disco',
    paso: 0.02, fabrica: null, valor: () => DISCO.pausa(P, i()), poner: v => ponPausa(t, v),
    texto: v => v < -1e-6 && !ficha ? CRUCE() + ' ' + DK.num(-v, 1) + ' s' : DK.num(Math.abs(v), ficha ? 2 : 1) + ' s',
    escribe: v => DK.num(v, 2),
    leer: s => { const v = DK.leer(s); return /^\s*[cxe]/i.test(s) ? -Math.abs(v) : v; },
    pinta: e => e.classList.toggle('cruce', DISCO.pausa(P, i()) < -1e-6)
  });
}
DK.campoNivel = t => campoNivel(t);
const TIT_NIVEL = 'Nivel del tema en el disco, en dB. Doble clic: 0';
/* Con curva (LA AUTOMATIZACIÓN), la cifra lo dice. */
DK.pintaNivel = (e, c, tit) => { const si = DK.nivelAuto(c); if (e.classList.contains('auto') === si) return; e.classList.toggle('auto', si); e.title = T(si ? 'Nivel automatizado: lo que vale al empezar. Moverlo sube o baja la curva entera' : tit); };
function campoNivel(t) {
  return DK.campo({
    txt: 'Nivel del tema', tit: TIT_NIVEL, paso: 0.05, fabrica: 0,
    valor: () => DK.nivelDe(t), poner: v => DK.ponNivel(t, v),
    texto: v => (v > 0.04 ? '+' : '') + DK.num(v, 1) + ' dB', escribe: v => DK.num(v, 1), pinta: e => DK.pintaNivel(e, t, TIT_NIVEL)
  });
}

/* ---- la lista ---- */
DK.montarLista = function () {
  const L = el('div'); L.id = 'dkLista';
  const cab = el('div', 'dkcab');
  const texto = (cls, hueco, txt, leer, poner) => {
    const e = el('input', cls); e.type = 'text'; e.spellcheck = false; e.placeholder = T(hueco); e.setAttribute('aria-label', T(hueco));
    e.pintar = () => { if (document.activeElement !== e) e.value = leer(); e.size = clamp((e.value || e.placeholder).length + 1, 8, 34); };
    e.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') e.blur(); else if (ev.key === 'Escape') { e.value = leer(); e.blur(); } };
    e.onblur = () => { const v = e.value.trim(); if (v !== leer()) { H.push(T(txt)); poner(v); } invalidar('lanes'); };
    return e;
  };
  const tit = texto('dktit', 'Disco sin título', 'Título del disco', () => P.dusking.titulo, v => { P.dusking.titulo = v; });
  const art = texto('dktit art', 'Artista', 'Artista del disco', () => P.dusking.artista, v => { P.dusking.artista = v; });
  const mas = el('button', 'pill', 'Añadir…'); mas.title = T('Añadir proyectos de DAWning o archivos de audio'); mas.onclick = e => DK.menuAnadir(e);
  const der = el('div', 'der'), med = DK.botonMedir(), ref = DK.botonRefrescar(); der.append(med, mas, ref);
  cab.append(tit, art, der);
  const col = el('div', 'dkcol');
  ['Nº', 'Tema', 'Pausa', 'Dura', 'Empieza', 'Nivel', 'LUFS', 'Estado'].forEach(x => { const s = el('span', 'silk', x); if (x === 'LUFS') s.title = T('La sonoridad de cada tema con sus efectos y los del máster: lo que se va a publicar'); col.append(s); });
  const F = el('div'); F.id = 'dkFilas'; F.setAttribute('role', 'list'); F.setAttribute('aria-label', T('Temas del disco'));
  const marca = el('div'); marca.id = 'dkMarca';
  const suelta = el('button', '', SUELTA); suelta.id = 'dkSuelta'; suelta.onclick = e => DK.menuAnadir(e);
  F.append(suelta, marca);
  F.onpointerdown = e => { if (e.target === F) DK.elegir(null); };
  F.ondragover = e => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; L.classList.add('suelta'); ponMarca(huecoEn(e.clientY)); };
  F.ondragleave = e => { if (!F.contains(e.relatedTarget)) { L.classList.remove('suelta'); ponMarca(-1); } };
  F.ondrop = e => { e.preventDefault(); e.stopPropagation(); L.classList.remove('suelta'); ponMarca(-1); DK.soltar(e, huecoEn(e.clientY)); };
  L.append(cab, col, F);
  DK.lista = { L, F, marca, suelta, tit, art, med, ref };
  return L;
};
const filas = () => P.tracks.map(t => FILAS.get(t.id)).filter(Boolean);
/* Entre qué dos temas cae la `y`: el puesto que ocuparía lo que se suelte. */
function huecoEn(y) {
  const fs = filas();
  let i = 0; while (i < fs.length) { const r = fs[i].getBoundingClientRect(); if (y < r.top + r.height / 2) break; i++; }
  return i;
}
function ponMarca(i) {
  const { marca, F } = DK.lista, fs = filas();
  if (i < 0 || !fs.length) { marca.style.display = 'none'; return; }
  const f = fs[Math.min(i, fs.length - 1)];
  marca.style.display = 'block';
  marca.style.top = (i < fs.length ? f.offsetTop : f.offsetTop + f.offsetHeight + 4) + 'px';
  F.append(marca);
}
function nuevaFila(t) {
  const id = t.id, f = el('div', 'dkfila'); f.setAttribute('role', 'listitem'); f.dataset.id = id;
  const num = el('span', 'dknum'), n = el('div', 'dkn'), b = elx('b'), s = elx('small'), dura = el('span', 'dkv'), emp = el('span', 'dkv');
  n.append(b, s);
  /* MUTE Y SOLO no están en DUSKing más que por fuera: los pone una superficie
     Console 1, o la ventana de su plugin. Son para escuchar —no se publican ni
     se guardan—, y si están se ven aquí, que es donde se quitan. */
  const ms = elx('button', 'dkms'); ms.type = 'button'; ms.hidden = true; ms.title = T('Puesto desde Console 1. Es sólo para escuchar: al publicar no cuenta. Pulsa para quitarlo');
  ms.onpointerdown = e => e.stopPropagation(); ms.ondblclick = e => e.stopPropagation();
  ms.onclick = () => { H.push(); t.mute = t.solo = false; E.applyMix(); invalidar('lanes'); }; n.append(ms);
  const pausa = campoPausa(t), nivel = campoNivel(t), son = DK.celdaLufs(t), est = DK.celdaEstado(t);
  f.append(num, n, pausa, dura, emp, nivel, son, est);
  const pon = (e, x) => { if (e.textContent !== x) e.textContent = x; };
  f.tema = t;
  f.pintar = i => {
    const c = clip(t), no = falta(t), pr = DK.registro(t), que = pr ? pr.nombre : t.dusk.arch || '';
    f.style.setProperty('--c', colPista(t.color));
    f.classList.toggle('on', DK.sel === id); f.classList.toggle('falta', no); f.classList.toggle('suena', DK.suenaFila === i);
    f.setAttribute('aria-current', DK.sel === id ? 'true' : 'false');
    pon(num, String(i + 1)); pon(b, t.name); b.title = t.name;
    pon(s, no ? T('Falta el audio') + (que ? ' · ' + que : '') : que); s.title = s.textContent;
    pon(dura, DK.reloj(c.len)); pon(emp, DK.reloj(c.start));
    pausa.pintar(); nivel.pintar(); son.pintar(); est.pintar();
    ms.hidden = !t.mute && !t.solo; pon(ms, t.mute ? 'Mute' : 'Solo'); ms.classList.toggle('solo', !t.mute);
  };
  f.renombrar = () => {
    if (n.querySelector('input')) return;
    const e = el('input'); e.type = 'text'; e.value = t.name; e.spellcheck = false; e.setAttribute('aria-label', T('Nombre del tema'));
    let nulo = false;
    e.onpointerdown = ev => ev.stopPropagation(); e.ondblclick = ev => ev.stopPropagation();
    e.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') e.blur(); else if (ev.key === 'Escape') { nulo = true; e.blur(); } };
    e.onblur = () => { e.remove(); b.hidden = s.hidden = false; const v = e.value.trim(); if (!nulo && v && v !== t.name) DK.editar('Renombrar el tema', () => { t.name = v; }); };
    b.hidden = s.hidden = true; n.append(e); e.focus(); e.select();
  };
  f.oncontextmenu = e => { e.preventDefault(); DK.elegir(id); menu(e, DK.menuTema()); };
  f.onpointerdown = e => {
    if (e.button || e.target.closest('input')) return;
    DK.elegir(id);
    if (DK.doble(e)) { if (n.contains(e.target)) { e.preventDefault(); f.renombrar(); } return; }
    const F = DK.lista.F; let a = -1, y = e.clientY, rueda = 0;
    /* Cerca de un borde la lista corre sola, para llegar a lo que no se ve. */
    const correr = () => { const r = F.getBoundingClientRect(), d = y < r.top + 26 ? -8 : y > r.bottom - 26 ? 8 : 0; if (d) { F.scrollTop += d; a = huecoEn(y); ponMarca(a); } rueda = requestAnimationFrame(correr); };
    arrastre(e, { umbral: 5,
      onMove: ev => { DK._clic = null; y = ev.clientY; if (!rueda) rueda = requestAnimationFrame(correr); f.classList.add('lleva'); a = huecoEn(y); ponMarca(a); },
      onEnd: (ev, movido) => {
        cancelAnimationFrame(rueda); f.classList.remove('lleva'); ponMarca(-1);
        if (!movido || a < 0 || ev.type === 'pointercancel') return;
        const i = DK.indice(id), j = a > i ? a - 1 : a;
        if (j !== i) DK.mover(i, j);
      } });
  };
  return f;
}
DK.pintarLista = function () {
  const { F, suelta, tit, art, med, ref } = DK.lista;
  tit.pintar(); art.pintar(); med.pintar(); ref.pintar();
  const vivos = new Set(P.tracks.map(t => t.id));
  /* Deshacer trae otro proyecto entero: los mismos ids, otros objetos. */
  FILAS.forEach((f, id) => { if (!vivos.has(id) || P.tracks[DK.indice(id)] !== f.tema) { f.remove(); FILAS.delete(id); } });
  /* Entre ellos, los proyectos que aún se están mezclando, donde van a caer. */
  const nuevas = DK.filasNuevas(); let n = 0;
  const pon = f => { if (F.children[n] !== f) F.insertBefore(f, F.children[n] || null); n++; };
  (nuevas.get(null) || []).forEach(pon);
  P.tracks.forEach((t, i) => {
    let f = FILAS.get(t.id); if (!f) FILAS.set(t.id, f = nuevaFila(t));
    pon(f); f.pintar(i); (nuevas.get(t.id) || []).forEach(pon);
  });
  F.classList.toggle('vacia', !n);
  const x = LEYENDO ? T('Leyendo los audios…') : T(SUELTA);
  if (suelta.textContent !== x) suelta.textContent = x;
};
/* El menú de un tema: el de la barra, sin su cabecera. */
DK.menuTema = () => {
  const m = DK.MENUS.tema(), t = DK.elegido(), k = m.length - 4;       // lo del proyecto son las tres últimas y Refrescar solos
  return [...m.slice(0, 2), ...(DK.registro(t) ? ['-', ...m.slice(k, k + 3)] : []), '-', ...m.slice(2, 9), '-', ...m.slice(9, 12), '-', m[12]];
};
DK.colores = t => TRACK_COLORS.map((c, i) => [
  '<span class="cdot" style="background:' + colPista(c) + '"></span>' + T(TRACK_COLOR_NOMBRES[i]) + (c === t.color ? '  ✓' : ''),
  () => DK.editar('Color del tema', () => { t.color = c; })]);

/* ---- la ficha ---- */
DK.montarFicha = function () { const f = el('div'); f.id = 'dkFicha'; f.setAttribute('role', 'region'); f.setAttribute('aria-label', T('Ficha del tema')); DK.ficha = f; return f; };
DK.pintarFicha = function () {
  const t = DK.elegido();
  const k = t && DK.registro(t) ? t.dusk.k : null;
  if (!FICHA || FICHA.t !== t || FICHA.p !== P || FICHA.k !== k) { FICHA = { t, p: P, k, campos: [] }; DK.ficha.innerHTML = ''; t ? fichaTema(t) : fichaDisco(); }
  FICHA.campos.forEach(c => c.pintar());
};
function tarjeta(tit, color) {
  const s = el('section', 'dktar'), h = elx('h3', '', color !== undefined ? '<i></i><span></span>' : ''), d = el('div');
  if (color !== undefined) h.lastChild.textContent = tit; else h.textContent = tit;
  s.append(h, d); DK.ficha.append(s); d.cabeza = h; return d;
}
/* Una fila de la ficha: su rótulo y su mando. */
function fila(d, rot, m, ancho) {
  const r = el('span', '', rot); d.append(r);
  if (ancho) { r.classList.add('ancho'); const c = el('div', 'fila2 ancho'); c.append(...[].concat(m)); d.append(c); } else d.append(m);
  [].concat(m).forEach(x => { if (x.pintar) FICHA.campos.push(x); });
}
function campoSeg(txt, tit, valor, poner, op) {
  return DK.campo(Object.assign({ txt, tit, paso: 0.02, fabrica: 0, valor, poner, texto: v => DK.num(v, 2) + ' s', escribe: v => DK.num(v, 2) }, op));
}
function boton(txt, fn, tit) { const b = el('button', 'pill', txt); b.onclick = fn; if (tit) b.title = T(tit); return b; }

function fichaTema(t) {
  const d = t.dusk, i = () => DK.indice(t.id), c = () => clip(t);
  const a = tarjeta(t.name, 1), nota = elx('div', 'nota ancho');
  const cab = a.cabeza, nom = cab.lastChild;
  FICHA.campos.push({ pintar: () => {
    cab.style.setProperty('--c', colPista(t.color)); nom.textContent = (i() + 1) + ' · ' + t.name;
    const b = BUFFERS.get(c().bufId);
    nota.textContent = (t.dusk.arch || t.name) + ' · ' + (b ? DK.khz(b.sampleRate) + ' · ' + T(b.numberOfChannels > 1 ? 'Estéreo' : 'Mono') + ' · ' + DK.reloj(d.dur, 1) : T('Falta el audio'));
  } });
  a.append(nota);
  fila(a, 'Ganancia de entrada', DK.campo({
    txt: 'Ganancia de entrada', tit: 'Lo que entra en los efectos del tema, en dB: con un compresor o un limitador, cuánto trabaja. Doble clic: 0', paso: 0.05, fabrica: 0,
    valor: () => c().gain || 0, poner: v => { c().gain = clamp(v, -24, 24); },
    texto: v => (v > 0.04 ? '+' : '') + DK.num(v, 1) + ' dB', escribe: v => DK.num(v, 1)
  }));
  fila(a, 'Nivel', campoNivel(t));
  const pie = el('div', 'pie ancho');
  pie.append(boton('Escuchar', () => { DK.ir(DISCO.inicio(t)); if (!E.playing) play(); }, 'Reproducir desde el principio de este tema'), boton('Sustituir…', () => DK.sustituir(t), 'Poner otro archivo en su lugar, con sus pausas y sus fundidos'), boton('Datos…', () => DK.datosDialogo(t.id), 'Su artista, su autoría y su ISRC'), boton('Quitar', () => DK.quitar(t.id), 'Quitar el tema del disco. El archivo no se toca'));
  a.append(pie);
  if (DK.registro(t)) DK.tarjetaProyecto(t, { tarjeta, fila, boton, campos: FICHA.campos });
  sonoridad(t);

  const p = tarjeta(T('Principio'));
  const rp = el('span'); p.append(rp); const cp = campoPausa(t, true); p.append(cp); FICHA.campos.push(cp);
  const rc = el('span', '', 'Curva del cruce'), kc = DK.curva(0, v => DK.editar('Curva del cruce', () => { d.cruceC = v; })); p.append(rc, kc);
  const ent = campoSeg('Fundido de entrada', 'Lo que tarda el tema en llegar a su nivel. Doble clic: sin fundido', () => c().fin, v => { d.ent = clamp(v, 0, c().len); });
  const kE = DK.curva(0, v => DK.editar('Curva del fundido', () => { d.cEnt = v; }));
  fila(p, 'Fundido de entrada', [ent, kE], 1);
  fila(p, 'Recorte del principio', campoSeg('Recorte del principio', 'Segundos del archivo que no suenan al principio. Doble clic: ninguno', () => c().offset, v => DK.recorteIni(t, v)));
  const un = boton('Escuchar la unión', () => DK.union(i(), true), 'Unos segundos antes y después del paso entre los dos temas'), pu = el('div', 'pie ancho'); pu.append(un); p.append(pu);

  const f = tarjeta(T('Final'));
  const sal = campoSeg('Fundido de salida', 'Lo que tarda el tema en apagarse. Doble clic: sin fundido', () => c().fout, v => { d.sal = clamp(v, 0, c().len); });
  const kS = DK.curva(0, v => DK.editar('Curva del fundido', () => { d.cSal = v; }));
  fila(f, 'Fundido de salida', [sal, kS], 1);
  fila(f, 'Recorte del final', campoSeg('Recorte del final', 'Segundos del archivo que no suenan al final. Doble clic: ninguno', () => cola(t), v => DK.recorteFin(t, v)));
  const q = boton('Quitar los recortes', () => DK.sinRecortes(t)), pq = el('div', 'pie ancho'); pq.append(q); f.append(pq);
  /* En un cruce los fundidos los pone el cruce: se ven y no se tocan. */
  FICHA.campos.push({ pintar: () => {
    const k = i(), X = k > 0 && DISCO.cruce(P, k) > 0, Y = k < P.tracks.length - 1 && DISCO.cruce(P, k + 1) > 0;
    rp.textContent = T(X ? 'Cruce con el anterior' : k ? 'Pausa antes' : 'Silencio al principio');
    rc.hidden = kc.hidden = !X; kc.value = c().curvaE; kE.value = c().curvaE; kS.value = c().curvaS;
    ent.disabled = kE.disabled = X; sal.disabled = kS.disabled = Y;
    pu.hidden = k < 1; pq.hidden = !(c().offset > 1e-4 || cola(t) > 1e-4);
  } });
}
function fichaDisco() {
  const D = P.dusking, a = tarjeta(T('El disco'));
  fila(a, 'Pausa entre temas', DK.campoPausaDisco());
  fila(a, 'Curva de los cruces', DK.curvaDisco());
  const pie = el('div', 'pie ancho'); pie.append(boton('Datos del disco…', () => DK.datosDialogo(), 'La portada, el ISRC de cada tema y todo lo que va escrito dentro de lo que se publica')); a.append(pie);
  const n = elx('div', 'nota ancho');
  n.textContent = T(P.tracks.length ? 'Elige un tema para ver sus pausas, sus fundidos y sus recortes.' : 'Añade los temas y ponlos en orden. Las pausas, los fundidos y los cruces se hacen aquí o en la línea de tiempo.');
  a.append(n);
  if (P.tracks.length) sonoridad(null);
}
/* Lo medido del tema, o de todo el disco (LA SONORIDAD DE CADA TEMA). */
function sonoridad(t) {
  const d = tarjeta(T(t ? 'Sonoridad' : 'Sonoridad del disco')), q = {};
  [['i', 'Integrada'], ['tp', 'Pico real'], ['st', 'Corto plazo más alto'], ['lra', 'Rango']].forEach(([k, n]) => {
    if (!t && (k === 'st' || k === 'lra')) return;
    q[k] = elx('b', 'dkv'); d.append(el('span', '', n), q[k]);
  });
  const n = elx('div', 'nota ancho'), b = t ? boton('Medir', () => DK.medirTemas([t.id])) : null, pb = el('div', 'pie ancho'); if (b) pb.append(b); d.append(n, pb);
  FICHA.campos.push({ pintar: () => {
    const m = DK.cifrasMedida(t); Object.keys(q).forEach(k => { if (q[k].textContent !== m[k]) q[k].textContent = m[k]; q[k].classList.toggle('vieja', !m.vale); });
    const pide = !m.vale && (!t || MEDIDA.conEfectos(P, t)) && !(t && falta(t)); n.hidden = pb.hidden = !pide;
    n.textContent = T(t ? 'Con efectos por medio hay que medirlo entero: tarda un poco.' : 'Falta medir algún tema.');
  } });
}
/* Los dos valores de fábrica del disco, que salen también en la línea de tiempo. */
DK.campoPausaDisco = () => campoSeg('Pausa del disco', 'La pausa que llevan los temas que no tienen una propia', () => P.dusking.pausa, v => { P.dusking.pausa = clamp(v, 0, 60); }, { fabrica: 2, texto: v => DK.num(v, 1) + ' s' });
DK.curvaDisco = () => { const s = DK.curva(P.dusking.curva, v => DK.editar('Curva de los cruces', () => { P.dusking.curva = v; })); s.pintar = () => { s.value = P.dusking.curva; }; return s; };

/* ---- lo que se le hace a un tema ---- */
Object.assign(DK, {
  /* Recortar por delante se lleva el sonido y no mueve el principio: lo de
     detrás se arrima. */
  recorteIni(t, v) { const c = clip(t), z = c.offset + c.len; v = clamp(v, 0, z - DISCO.MINIMO); c.offset = v; c.len = z - v; },
  recorteFin(t, v) { const c = clip(t); c.len = clamp(t.dusk.dur - c.offset - v, DISCO.MINIMO, t.dusk.dur - c.offset); },
  sinRecortes(t) { DK.editar('Quitar los recortes', () => { const c = clip(t); c.offset = 0; c.len = t.dusk.dur; }); },
  mover(i, j) {
    H.push(T('Mover el tema'));
    const [t] = P.tracks.splice(i, 1); P.tracks.splice(j, 0, t);
    E.rehacerCadenas(); DK.elegir(t.id); DK.asentar(); DK.elegir(t.id, true);
  },
  empujar(d) {
    const t = DK.elegido(), i = t ? DK.indice(t.id) : -1; if (!t) return;
    DK.editar('Pausa del tema', () => { ponPausa(t, Math.round((DISCO.pausa(P, i) + d) * 1000) / 1000); });
  },
  renombrar(id) { DK.elegir(id, true); const f = FILAS.get(id); if (f) f.renombrar(); },
  quitar(id) {
    const i = DK.indice(id); if (i < 0) return;
    const t = P.tracks[i];
    H.push(T('Quitar el tema'));
    olvidarPista(t); P.tracks.splice(i, 1);
    E.rehacerCadenas();
    DK.sel = null; if (P.tracks.length) DK.elegir(P.tracks[Math.min(i, P.tracks.length - 1)].id);
    DK.asentar(); renderBrowser();
    toast(T('«{x}» ya no está en el disco').replace('{x}', t.name));
  },
  /* PARTIR: el mismo archivo en dos temas pegados, sin nada en medio. */
  partible() {
    if (!E) return null;
    const b = E.position(), i = DK.enTema(b); if (i < 0) return null;
    const c = clip(P.tracks[i]);
    return b > c.start + Math.max(c.fin, DISCO.MINIMO) && b < c.start + c.len - Math.max(c.fout, DISCO.MINIMO) ? { i, x: b - c.start } : null;
  },
  partir() {
    const q = DK.partible(); if (!q) { toast(T('Pon el cabezal dentro de un tema, fuera de sus fundidos')); return; }
    H.push(T('Partir el tema'));
    const t = P.tracks[q.i], c = clip(t), ej = ctx.sampleRate;
    const x = Math.round(q.x * ej) / ej, u = pistaCopia(t), k = clip(u);       // con sus efectos, cada uno con su id
    u.color = colorNuevo(q.i + 1);
    k.offset = c.offset + x; k.len = c.len - x; u.dusk.pausa = 0; u.dusk.ent = 0; delete u.dusk.cruceC;
    u.name = nombreLibre(t.name);
    c.len = x; t.dusk.sal = 0;
    P.tracks.splice(q.i + 1, 0, u);
    DISCO.colocar(P); DISCO.recuerda(P);       // cada segundo sigue donde estaba: la automatización, también
    E.rehacerCadenas(); DK.elegir(u.id); DK.asentar(); DK.elegir(u.id, true);
  },
  async sustituir(t) {
    const [h] = await elegirArchivos(false); if (!h) return;
    const r = await leer(h); if (!r) return;
    if (DK.indice(t.id) < 0) return;
    DK.editar('Sustituir el audio', () => {
      const c = clip(t), z = cola(t), dur = r.dur;
      c.bufId = r.id; t.dusk.arch = r.arch; t.dusk.dur = dur; delete t.dusk.k;
      /* Lo recortado por cada lado se queda recortado; lo demás, lo que dure el nuevo. */
      c.offset = Math.min(c.offset, Math.max(0, dur - DISCO.MINIMO)); c.len = Math.max(DISCO.MINIMO, dur - c.offset - z);
    });
    renderBrowser(); toast(T('«{x}» suena ahora con {y}').replace('{x}', t.name).replace('{y}', r.arch));
  },
  elegirArchivos: varios => elegirArchivos(varios), leerAudio: x => leer(x), AUDIO,
  async anadirDialogo() { const hs = await elegirArchivos(true); if (hs.length) await DK.anadir(hs, P.tracks.length); },

  /* Lo que se suelta: un audio del navegador, o archivos y carpetas del
     ordenador. Lo del arrastre sólo se puede leer dentro del evento. */
  async soltar(e, i) {
    const dt = e.dataTransfer; if (!dt) return;
    let nav = null; try { nav = JSON.parse(dt.getData('text/plain') || 'null'); } catch (x) { nav = null; }
    if (nav && ['file', 'buf', 'proy'].includes(nav.k)) { await DK.ponerDelNavegador(nav, i); return; }
    const its = [...(dt.items || [])].filter(x => x.kind === 'file');
    const sueltos = [...(dt.files || [])];
    const hs = await Promise.all(its.map((x, k) => x.getAsFileSystemHandle ? x.getAsFileSystemHandle().catch(() => sueltos[k]) : Promise.resolve(sueltos[k])));
    const lista = hs.filter(Boolean); if (!lista.length) return;
    const disco = lista.find(h => /\.dusking$/i.test(h.name)); if (disco) { DK.abrirDeArchivo(disco); return; }
    const fuera = [];
    const andar = async (h, hondo) => {
      /* Un proyecto es un tema, y de su carpeta no se saca nada más. */
      const tipo = await DK.tipoDe(h); if (tipo) { fuera.push({ name: h.name, tipo, h }); return; }
      if (h.kind !== 'directory') { if (AUDIO.test(h.name)) fuera.push(h); return; }
      if (hondo < 3) for await (const x of h.values()) await andar(x, hondo + 1);
    };
    for (const h of lista) await andar(h, 0);
    if (!fuera.length) { toast(T('Ahí no hay proyectos de DAWning ni audio que DUSKing pueda leer: {x}').replace('{x}', T(FORMATOS)), 6000); return; }
    /* Por orden de nombre, seguidos los que son de lo mismo: un audio entra ya y
       un proyecto, cuando esté su mezcla. */
    fuera.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const tandas = []; fuera.forEach(x => { const u = tandas[tandas.length - 1]; if (u && !!u[0].tipo === !!x.tipo) u.push(x); else tandas.push([x]); });
    let j = i, espera = [];
    for (const l of tandas) if (l[0].tipo) espera.push([l, j]); else { const n = await DK.anadir(l, j); j += n.length; }
    for (const [l, k] of espera.reverse()) await DK.anadirProyectos(l, k);
  },
  /* Un doble clic en el navegador: detrás del elegido, o al final. */
  delNavegador(d) { return DK.ponerDelNavegador(d, DK.sel ? DK.indice(DK.sel) + 1 : P.tracks.length); },
  ponerDelNavegador(d, i) {
    if (d.k !== 'proy') return DK.anadir([d], i);
    const x = DK.delaLista(d.n); return x ? DK.anadirProyectos([x], i) : null;
  },

  async anadir(cosas, i) {
    const tras = i > 0 && P.tracks[i - 1] ? P.tracks[i - 1].id : null, Pp = P, listos = [];
    LEYENDO++; invalidar('lanes');
    try {
      for (let k = 0; k < cosas.length; k++) {
        if (cosas.length > 1) toast(T('Leyendo {n} de {m}…').replace('{n}', k + 1).replace('{m}', cosas.length), 60000);
        const r = await leer(cosas[k]); if (r) listos.push(r);
        if (P !== Pp && !P.tracks.length !== !Pp.tracks.length) break;
      }
    } finally { LEYENDO--; invalidar('lanes'); }
    if (!listos.length) return [];
    /* Mientras se leía puede haberse movido el sitio: se busca el tema de antes. */
    let j = tras ? DK.indice(tras) + 1 : 0; if (tras && !j) j = P.tracks.length;
    return DK.insertar(listos, j, { elige: true });
  },
  /* Los temas nuevos, ya leídos, en el puesto `j`. `hacer`, lo que haya que
     cambiar en el mismo paso de deshacer. */
  insertar(listos, j, op) {
    op = op || {};
    H.push(T(listos.length > 1 ? 'Añadir temas' : 'Añadir un tema'));
    if (op.hacer) op.hacer();
    const nombres = sinNumero(listos.map(r => r.nombre));
    const nuevos = listos.map((r, k) => {
      const t = newTrack('audio', nombres[k], 0);
      t.dusk = DISCO.tema(r.dur); t.dusk.arch = r.arch; if (r.k) t.dusk.k = r.k;
      t.clips = [{ id: uid('c'), name: nombres[k], bufId: r.id, start: 0, offset: 0, len: r.dur, loop: false, loopLen: r.dur, fin: 0, fout: 0,
        gain: 0, warp: false, algo: 'gr', clipBpm: 60, transpose: 0,
        wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
      return t;
    });
    nuevos.forEach((t, k) => { P.tracks.splice(j + k, 0, t); t.color = colorNuevo(j + k); });
    E.rehacerCadenas(); if (op.elige) DK.elegir(nuevos[0].id); DK.asentar(); if (op.elige) DK.elegir(nuevos[0].id, true); renderBrowser();
    if (nuevos.length === P.tracks.length) DK.verTodo();
    toast(nuevos.length > 1 ? T('{n} temas añadidos al disco').replace('{n}', nuevos.length) : T('«{x}» añadido al disco').replace('{x}', nuevos[0].name));
    return nuevos;
  }
});
/* El color del puesto `i`: el primero de la rueda que no lleve ningún vecino. */
function colorNuevo(i) {
  const cerca = [P.tracks[i - 1], P.tracks[i + 1]].filter(Boolean).map(t => t.color);
  const usados = new Map(); P.tracks.forEach((t, k) => { if (k !== i) usados.set(t.color, (usados.get(t.color) || 0) + 1); });
  return TRACK_COLORS.filter(c => !cerca.includes(c)).sort((a, b) => (usados.get(a) || 0) - (usados.get(b) || 0))[0];
}
function nombreLibre(n) {
  const base = n.replace(/ \(\d+\)$/, ''), hay = new Set(P.tracks.map(t => t.name));
  let k = 2; while (hay.has(base + ' (' + k + ')')) k++;
  return base + ' (' + k + ')';
}
/* «01 Alba», «02 - Bruma»…: si TODOS los que entran llevan número, era el
   orden, y el orden ya lo da la lista. Uno suelto —«99 globos»— se respeta. */
function sinNumero(ns) {
  const re = /^\d{1,3}(?:\s*[-._)]\s*|\s+)(?=\S)/;
  return ns.length > 1 && ns.every(n => re.test(n)) ? ns.map(n => n.replace(re, '')) : ns;
}
async function elegirArchivos(varios) {
  if (window.showOpenFilePicker) {
    try {
      const hs = await window.showOpenFilePicker({ multiple: varios, id: 'dusking-audio',
        types: [{ description: 'Audio', accept: { 'audio/*': ['.wav', '.aif', '.aiff', '.aifc', '.flac', '.mp3', '.m4a', '.ogg', '.opus', '.caf'] } }] });
      return hs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    } catch (e) { if (e.name === 'AbortError') return []; globalThis.calla?.(e); }
  }
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.multiple = varios; i.accept = 'audio/*,.wav,.aif,.aiff,.flac,.mp3,.m4a,.ogg,.opus';
    i.onchange = () => res([...i.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))); i.oncancel = () => res([]);
    i.click();
  });
}
/* Un archivo, un manejador o algo del navegador → { id, dur, nombre, arch }. */
async function leer(x) {
  let arch = '', id = null;
  try {
    if (x.k === 'buf') { id = x.id; arch = BUFNAMES.get(id) || ''; }
    else if (x.k === 'file') { const r = await bufDeArchivo(x.n); id = r && r.id; arch = x.n.split('/').pop(); }
    else { arch = x.name; const r = await importarArchivo(x); id = r && r.id; }
  } catch (e) { toast(T('No se pudo leer ') + arch + ': ' + (e.message || e), 7000); return null; }
  const b = id && BUFFERS.get(id);
  if (!b) { toast(T('No se pudo leer ') + arch, 6000); return null; }
  return { id, dur: b.duration, arch, nombre: arch.replace(/\.[^.\/]+$/, '').replace(/_/g, ' ').trim() || 'Audio' };
}
})(); // ── fin de los nombres propios
