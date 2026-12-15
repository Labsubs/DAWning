(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { expPanel, mcpExportar, mcpGuardar, mcpSepararStems, mcpSepararBaterias, mcpInst, mcpPonerParam, mcpLibreria, mcpRomplakt });
/* ---- exportar ---- */
const MCP_EXP_EXT = { mezcla: null, stems: null, midi: '.mid', dawproject: '.dawproject' };
function mcpRangoExp(r) {
  if (r == null || r === 'todo') return rangoExport('todo');
  if (r === 'bucle') { if (!(P.loop.b > P.loop.a)) mcpFallo('fuera_de_rango', 'No hay bucle puesto.', 'Ponlo con la orden bucle, o exporta todo.'); return rangoExport('loop'); }
  if (r === 'seleccion') { if (!selectedClips().length) mcpFallo('fuera_de_rango', 'No hay clips seleccionados.'); return rangoExport('sel'); }
  if (typeof r === 'object') { const a = mcpPos(r.desde != null ? r.desde : 0, 'desde'), b = mcpPos(r.hasta, 'hasta'); if (!(b > a)) mcpFallo('fuera_de_rango', 'El rango tiene que acabar después de empezar.'); return { a, b }; }
  mcpFallo('fuera_de_rango', 'rango: «todo», «bucle», «seleccion» o {desde, hasta}.');
}
/* Un toast de progreso de vez en cuando, que la exportación no se haga a ciegas. */
function mcpProgreso(etq, alCancelar) {
  /* (13-dic-2026) Con `alCancelar` —lo que exporta—, un panel centrado con
     su barra, el porcentaje, lo que queda y Cancelar; sin él, el aviso de
     siempre. */
  if (alCancelar) { const q = expQueda(); return f => expPanel(etq, f, q(f), alCancelar); }
  let ult = 0;
  return f => { const ahora = performance.now(); if (ahora - ult > 1500) { ult = ahora; toast(etq + ' · ' + Math.round(f * 100) + ' %', 1600); } };
}
/* El panel de progreso de lo que exporta el agente: centrado, sin velo (se
   puede seguir mirando el proyecto), y se va solo dos segundos después de la
   última noticia. */
function expPanel(etq, f, resto, alCancelar) {
  let d = document.getElementById('expPanel');
  if (!d) {
    d = el('div', 'exppanel'); d.id = 'expPanel';
    d.setAttribute('role', 'status');
    d.innerHTML = '<p></p><div class="expbarra"><div></div></div><div class="mcpavfila"><button class="pill">' + T('Cancelar exportación') + '</button></div>';
    document.body.appendChild(d);
  }
  d.querySelector('p').textContent = etq + '… ' + Math.round(clamp(f, 0, 1) * 100) + ' %' + (resto || '');
  d.querySelector('.expbarra div').style.width = clamp(f, 0, 1) * 100 + '%';
  const b = d.querySelector('button');
  b.onclick = () => { alCancelar(); d.querySelector('p').textContent = T('Cancelando…'); b.disabled = true; };
  clearTimeout(d._fin); d._fin = setTimeout(() => d.remove(), 2000);
}
async function mcpExportar(a) {
  if (EXPORTANDO) mcpFallo('ocupado', 'Ya hay una exportación en marcha.');
  const que = a.que || 'mezcla';
  const base = safeName(P.name || (que === 'mezcla' ? 'mezcla' : 'dawning'));
  const audio = que === 'mezcla' || que === 'stems';
  const fmt = a.formato || 'wav', bits = a.bits != null ? Math.round(+a.bits) : 24;
  if (![16, 24, 32].includes(bits)) mcpFallo('fuera_de_rango', 'bits: 16, 24 o 32 (coma flotante).');
  if (fmt === 'flac' && bits === 32) mcpFallo('fuera_de_rango', 'FLAC guarda enteros: bits 16 o 24.');
  const kbps = a.kbps != null ? Math.round(+a.kbps) : 320;
  if (!EXP_KBPS.includes(kbps)) mcpFallo('fuera_de_rango', 'kbps: ' + EXP_KBPS.join(', ') + '.');
  if (a.kbps != null && fmt !== 'mp3') mcpFallo('fuera_de_rango', 'kbps es del MP3.');
  const calidad = fmt === 'mp3' ? kbps + ' kbps' : bits + ' bits';
  const sr = a.frecuencia != null ? Math.round(+a.frecuencia) : (ctx ? ctx.sampleRate : 48000);
  if (![44100, 48000, 88200, 96000, 176400, 192000].includes(sr)) mcpFallo('fuera_de_rango', 'frecuencia: 44100, 48000, 88200, 96000, 176400 o 192000.');
  if (fmt === 'mp3' && sr > 48000) mcpFallo('fuera_de_rango', 'El MP3 llega hasta 48000 Hz: frecuencia 44100 o 48000.');
  const ext = audio ? expExt({ fmt, bits }) : MCP_EXP_EXT[que];
  if (!audio && (a.formato != null || a.bits != null || a.frecuencia != null || a.normalizar != null)) mcpFallo('fuera_de_rango', 'formato, bits, frecuencia y normalizar son de la mezcla y los stems.');
  if (que === 'midi' && !P.tracks.some(t => t.type === 'midi' && (t.clips || []).length)) mcpFallo('no_existe', 'No hay pistas MIDI con clips que exportar.');
  const rg = audio ? mcpRangoExp(a.rango) : null;
  if (audio && rg.b <= rg.a) mcpFallo('fuera_de_rango', 'El rango de exportación está vacío.');
  const cola = a.cola != null ? clamp(+a.cola, 0, 30) : 2;
  const objetivos = que === 'stems' ? P.tracks.slice() : [null];
  if (que === 'stems' && !objetivos.length) mcpFallo('no_existe', 'No hay pistas que exportar.');
  /* Los destinos, comprobados y preguntados ANTES de renderizar: un render de
     varios minutos no se tira por un nombre repetido. */
  let rutas = null;
  if (a.ruta) {
    if (que === 'stems') {
      if (!mcpEsCarpeta(a.ruta)) mcpFallo('fuera_de_rango', 'Los stems van a una CARPETA: da una ruta sin extensión (o acabada en «/»).');
      rutas = objetivos.map(t => mcpUnir(a.ruta, base + ' - ' + safeName(t.name) + ext));
    } else rutas = [mcpEsCarpeta(a.ruta) ? mcpUnir(a.ruta, base + ext) : a.ruta];
    if (!mcpEsCarpeta(a.ruta) && que !== 'stems' && !String(a.ruta).toLowerCase().endsWith(ext)) mcpFallo('fuera_de_rango', 'La ruta tiene que acabar en ' + ext + ' (' + (audio ? fmt.toUpperCase() + ', ' + calidad : que) + ').');
    const lineas = await mcpDestinos(rutas, a.sobrescribir);
    const dice = audio ? (que === 'stems' ? objetivos.length + ' pistas' : T('la mezcla')) + ' · ' + fmt.toUpperCase() + ' ' + calidad + ' · ' + sr + ' Hz · ' + fmtPos(rg.a) + ' → ' + fmtPos(rg.b)
      : que === 'midi' ? 'MIDI' : 'DAWproject';
    await mcpConfirmarDisco([dice].concat(lineas.slice(0, 12)).concat(lineas.length > 12 ? ['… ' + (lineas.length - 12) + ' ' + T('más')] : []));
  }
  /* Lo hecho: un Blob por archivo. */
  const hechos = [];
  EXPORTANDO = true; EXP_CANCELAR = false;
  let informe = [];
  try {
    if (audio) {
      for (let k = 0; k < objetivos.length; k++) {
        const t = objetivos[k], etq = t ? T('Renderizando') + ' ' + t.name : T('Renderizando la mezcla');
        const r = await renderRangoA(sr, false, rg.a, rg.b, cola, t, mcpProgreso(etq, () => { EXP_CANCELAR = true; }), () => EXP_CANCELAR);
        const chans = [r.getChannelData(0), r.getChannelData(1)];
        const pico = picoDe(chans);
        if (a.normalizar && pico > 1e-6) aplicarGanancia(chans, Math.pow(10, -0.3 / 20) / pico);
        const trozos = [];
        await codificarExport(chans, { fmt, bits, sr, kbps }, x => trozos.push(x), () => EXP_CANCELAR);
        hechos.push({ nombre: base + (t ? ' - ' + safeName(t.name) : '') + ext, blob: new Blob(trozos, { type: expFmt(fmt).mime }), pico: a.normalizar ? Math.pow(10, -0.3 / 20) : pico, dur: chans[0].length / sr });
      }
    } else if (que === 'midi') {
      const m = midiConstruir(!!a.transposicion);
      hechos.push({ nombre: base + '.mid', blob: m.blob, pistas: m.pistas });
    } else {
      const r = await dawprojectConstruir({ audio: a.audio !== false, conTransp: !!a.transposicion, estado: () => { }, barra: mcpProgreso(T('Exportando DAWproject'), () => { EXP_CANCELAR = true; }), cancelado: () => EXP_CANCELAR });
      informe = r.informe || [];
      hechos.push({ nombre: base + '.dawproject', blob: zipWrite(r.archivos), pistas: r.pistas, clips: r.clips, audios: r.audios });
    }
  } finally { EXPORTANDO = false; }
  const desc = f => f.nombre + ' · ' + mcpTam(f.blob.size) + (f.pico != null ? ' · pico ' + gainToDb(f.pico).toFixed(1) + ' dBFS · ' + mcpSeg(f.dur) : '') + (f.pistas != null ? ' · ' + f.pistas + ' pistas' : '');
  if (rutas) {
    const escritos = [];
    for (let i = 0; i < hechos.length; i++) {
      const r = await mcpEscribir(rutas[i], hechos[i].blob, { sobrescribir: a.sobrescribir, prog: hechos[i].blob.size > 3 * MCP_PARTE ? mcpProgreso(T('Escribiendo') + ' ' + hechos[i].nombre) : null });
      escritos.push(r.ruta + ' · ' + mcpTam(r.n) + (hechos[i].pico != null ? ' · pico ' + gainToDb(hechos[i].pico).toFixed(1) + ' dBFS · ' + mcpSeg(hechos[i].dur) : ''));
    }
    toast(T('Exportado') + ' · ' + escritos.length + ' ' + T('archivo(s)'), 5000);
    return { txt: 'Exportado:\n' + escritos.join('\n') + (informe.length ? '\nNo viaja: ' + informe.map(([k, v]) => k + ': ' + v).join(' · ') : ''), rutas: escritos.map(x => x.split(' · ')[0]) };
  }
  /* Sin ruta: preparado, y el usuario elige dónde. */
  const dice = que === 'stems' ? hechos.length + ' stems' : hechos[0].nombre;
  mcpAviso(T('El agente ha exportado') + ' ' + dice + ' (' + mcpTam(hechos.reduce((s, f) => s + f.blob.size, 0)) + ').',
    [[T(hechos.length > 1 ? 'Guardar en una carpeta…' : 'Guardar…'), () => hechos.length > 1 ? mcpGuardarVarios(hechos)
      : mcpGuardarBlob(hechos[0].blob, hechos[0].nombre, audio ? fmt.toUpperCase() : que === 'midi' ? 'MIDI' : 'DAWproject', ext)]]);
  return { txt: 'Preparado, sin escribir: ' + hechos.map(desc).join('\n') + '\nEl usuario tiene en DAWning un aviso con el botón «Guardar…» para elegir dónde. Con ruta (dentro de las carpetas permitidas) lo escribe el servidor.' + (informe.length ? '\nNo viaja: ' + informe.map(([k, v]) => k + ': ' + v).join(' · ') : ''), preparado: true };
}

/* ---- guardar el proyecto ---- */
const MCP_CALIDAD = { '16': '16', '24': '24', '32': '32', original: 'orig', originales: 'orig' };
async function mcpGuardar(a) {
  const q = a.calidad != null ? MCP_CALIDAD[String(a.calidad)] : (P.calidad || '24');
  if (!q) mcpFallo('fuera_de_rango', 'calidad: 16, 24, 32 u original (los archivos tal como llegaron).');
  if (a.ruta) {
    const r = String(a.ruta).trim(), lo = r.toLowerCase();
    const como = mcpEsCarpeta(r) ? 'carpeta' : lo.endsWith('.dawnpack') ? 'paquete' : lo.endsWith('.dawning') ? 'proyecto' : null;
    if (!como) mcpFallo('fuera_de_rango', 'La ruta de guardar es una carpeta (carpeta de proyecto, con proyecto.dawning y Samples/), un .dawnpack (paquete con el audio dentro) o un .dawning (sólo el proyecto, sin audio).');
    if (a.como && a.como !== como) mcpFallo('fuera_de_rango', 'La ruta dice ' + como + ' y como dice ' + a.como + '.');
    let assets = [];
    if (como !== 'proyecto') { toast(T('Recopilando audio…'), 2000); assets = await collectAssets(q); }
    const archivos = como === 'carpeta'
      ? [{ ruta: mcpUnir(r, 'proyecto.dawning'), blob: new Blob([envelope(assets)]) }].concat(await Promise.all(assets.map(async x => ({ ruta: mcpUnir(r, 'Samples/' + x.name), blob: await natBlobReal(assetBlob(x)) }))))
      : como === 'paquete'
        ? [{ ruta: r, blob: zipWrite([{ name: 'proyecto.dawning', data: new TextEncoder().encode(envelope(assets)) }].concat(await Promise.all(assets.map(x => zipEntradaAudio('Samples/' + x.name, x))))) }]
        : [{ ruta: r, blob: new Blob([serialize()], { type: 'application/json' }) }];
    /* Una carpeta de proyecto se sustituye entera: lo que se pregunta es el
       proyecto.dawning; las muestras van detrás. */
    const lineas = await mcpDestinos([archivos[0].ruta], a.sobrescribir);
    await mcpConfirmarDisco([{ carpeta: T('Guardar el proyecto en carpeta'), paquete: T('Guardar el proyecto en un paquete, con el audio dentro'), proyecto: T('Guardar el proyecto sin audio (sólo referencias)') }[como]
      + (assets.length ? ' · ' + assets.length + ' ' + T('audio(s)') + ', ' + mcpTam(assets.reduce((s, x) => s + assetTam(x), 0)) : '')].concat(lineas));
    let total = 0;
    for (const f of archivos) { const w = await mcpEscribir(f.ruta, f.blob, { sobrescribir: como === 'carpeta' ? true : a.sobrescribir }); total += w.n; }
    if (como !== 'proyecto') P.calidad = q;
    marcarGuardado();
    if (como !== 'proyecto') natGrabTrasGuardar(assets);
    return { txt: 'Guardado (' + como + ') en ' + r + ' · ' + archivos.length + ' archivo(s), ' + mcpTam(total) + (como === 'proyecto' ? '\nSin audio: para abrirlo hace falta la carpeta con los audios.' : '') + '\n⌘S en DAWning seguirá preguntando dónde: este archivo no queda como el del proyecto.', ruta: r };
  }
  /* Sin ruta: donde ya se guardaba, si el navegador conserva el permiso. */
  const como = a.como || (PROJDIR ? 'carpeta' : PROJPACK ? 'paquete' : PROJH ? 'proyecto' : null);
  const permiso = async h => { try { return !h ? 'no' : h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; } catch (e) { return 'no'; } };
  const h = como === 'carpeta' ? PROJDIR : como === 'paquete' ? PROJPACK : como === 'proyecto' ? PROJH : null;
  if (h && await permiso(h) === 'granted') {
    const { r: si, avisos } = await mcpRecogeAvisos(() => mcpConGuardado(() => como === 'carpeta' ? saveAsFolder(q, false) : como === 'paquete' ? savePack(q, true) : saveProject(false)));
    if (!si) mcpFallo('interno', 'No se ha podido guardar' + (avisos.length ? ': ' + avisos.join(' · ') : '.'));
    return { txt: 'Guardado donde ya estaba (' + (como === 'carpeta' ? 'carpeta «' + PROJDIR.name + '»' : '«' + h.name + '»') + ').' + (avisos.length ? '\n' + avisos.join(' · ') : '') };
  }
  const accion = como === 'paquete' ? () => savePack(q, !!PROJPACK) : como === 'proyecto' ? () => saveProject(!PROJH) : () => PROJDIR ? saveAsFolder(q, false) : filesModal();
  mcpAviso(T('El agente quiere guardar el proyecto') + (h ? ' · ' + T('el navegador pide tu permiso para escribir') : ''), [[T('Guardar…'), accion]]);
  return { txt: 'No guardado todavía: ' + (h ? 'el navegador ha perdido el permiso de escribir donde estaba' : 'el proyecto no tiene archivo') + '. El usuario tiene en DAWning un aviso con el botón «Guardar…». Con ruta (dentro de las carpetas permitidas) lo escribe el servidor.', preparado: true };
}

/* ---- separar stems ---- */
const MCP_STEMS = { bateria: 'drums', drums: 'drums', bajo: 'bass', bass: 'bass', otros: 'other', otro: 'other', other: 'other', voz: 'vocals', voces: 'vocals', vocals: 'vocals' };
async function mcpSepararStems(a) {
  if (DMX_EN_MARCHA) mcpFallo('ocupado', 'Ya hay una separación en marcha.');
  const k = mcpClip(a.clip);
  if (!k.c.bufId) mcpFallo('fuera_de_rango', '«' + k.c.name + '» es un clip MIDI: se separan clips de audio.');
  if (k.slot != null) mcpFallo('no_permitido', 'Los stems salen al arreglo: el clip tiene que estar en el arreglo, no en el Lanzador.');
  if (!BUFFERS.get(k.c.bufId)) mcpFallo('no_existe', 'El clip no tiene su audio cargado.');
  const stems = a.stems && a.stems.length ? a.stems.map(s => { const x = MCP_STEMS[mcpPlano(s)]; if (!x) mcpFallo('fuera_de_rango', 'Stem «' + s + '»: batería, bajo, otros o voz.'); return x; }) : STEMS.map(s => s.k);
  const motor = a.motor || 'auto';
  const mod = await dmxModeloGuardado().catch(() => 'falta');
  const lineas = [T('Separar') + ' «' + k.c.name + '» (' + k.t.name + ') ' + T('en') + ' ' + STEMS.filter(s => stems.includes(s.k)).map(s => T(s.n)).join(', ') + ' · ' + T('una pista nueva por stem; el original se silencia')];
  if (mod !== 'cache' && mod !== 'disco') lineas.push(T('La primera vez baja el modelo HTDemucs') + ' (' + DMX.MB + ' MB)');
  if (!(await mcpConfirmar(lineas, { titulo: T('El agente quiere separar stems'), siempre: true, nota: T('Puede tardar varios minutos. Se deshace con ⌘Z.') })))
    mcpFallo('confirmacion', 'El usuario no ha confirmado la separación.');
  DMX_EN_MARCHA = true; DMX_CANCELAR = false;
  let r;
  try {
    r = await separarStems(k.c, { motor, stems, estado: () => { }, barra: mcpProgreso(T('Separando stems')), cancelado: () => DMX_CANCELAR });
  } catch (e) { mcpFallo('interno', 'No se ha podido separar: ' + (e.message || e), mod === 'falta' ? 'La primera vez hace falta conexión para bajar el modelo, o cargarlo desde el disco en el diálogo de Separar stems.' : undefined); }
  finally { DMX_EN_MARCHA = false; }
  const antes = mcpFotoClips();
  stemsAlArreglo(k.t, k.c, r);
  mcpAvisar();
  const nv = mcpNuevos(antes);
  return { txt: 'Separado con ' + r.motor + ': ' + nv.clips.map(y => 'Clip ' + y.c.id + ' «' + y.c.name + '» en ' + mcpClipDonde(y)).join('\n') + '\nEl original («' + k.c.name + '») queda silenciado. ⌘Z lo deshace.', clips: nv.clips.map(y => y.c.id), clip: nv.clips[0] && nv.clips[0].c.id, pistas: nv.pistas.map(t => t.id) };
}

/* ---- separar baterías (17-oct-2026): como separar_stems, con DrumSep ---- */
const MCP_BATERIAS = { bombo: 'kick', kick: 'kick', caja: 'snare', redoblante: 'snare', snare: 'snare', platos: 'cymbals', platillos: 'cymbals', charles: 'cymbals', cymbals: 'cymbals', toms: 'toms', tom: 'toms' };
async function mcpSepararBaterias(a) {
  if (DMX_EN_MARCHA) mcpFallo('ocupado', 'Ya hay una separación en marcha.');
  const k = mcpClip(a.clip);
  if (!k.c.bufId) mcpFallo('fuera_de_rango', '«' + k.c.name + '» es un clip MIDI: se separan clips de audio.');
  if (k.slot != null) mcpFallo('no_permitido', 'Las partes salen al arreglo: el clip tiene que estar en el arreglo, no en el Lanzador.');
  if (!BUFFERS.get(k.c.bufId)) mcpFallo('no_existe', 'El clip no tiene su audio cargado.');
  const stems = a.partes && a.partes.length ? a.partes.map(s => { const x = MCP_BATERIAS[mcpPlano(s)]; if (!x) mcpFallo('fuera_de_rango', 'Parte «' + s + '»: bombo, caja, platos o toms.'); return x; }) : BATERIAS.map(s => s.k);
  const motor = a.motor || 'auto';
  const mod = await dbsModeloGuardado().catch(() => 'falta');
  const lineas = [T('Separar') + ' «' + k.c.name + '» (' + k.t.name + ') ' + T('en') + ' ' + BATERIAS.filter(s => stems.includes(s.k)).map(s => T(s.n)).join(', ') + ' · ' + T('una pista nueva por parte; el original se silencia')];
  if (mod !== 'cache' && mod !== 'disco') lineas.push(T('La primera vez baja el modelo DrumSep') + ' (' + DBS.MB + ' MB)');
  if (!(await mcpConfirmar(lineas, { titulo: T('El agente quiere separar la batería'), siempre: true, nota: T('Puede tardar varios minutos. Se deshace con ⌘Z.') })))
    mcpFallo('confirmacion', 'El usuario no ha confirmado la separación.');
  DMX_EN_MARCHA = true; DMX_CANCELAR = false;
  let r;
  try {
    r = await separarBaterias(k.c, { motor, stems, estado: () => { }, barra: mcpProgreso(T('Separando la batería')), cancelado: () => DMX_CANCELAR });
  } catch (e) { mcpFallo('interno', 'No se ha podido separar: ' + (e.message || e), mod === 'falta' ? 'La primera vez hace falta conexión para bajar el modelo, o cargarlo desde el disco en el diálogo de Separar baterías.' : undefined); }
  finally { DMX_EN_MARCHA = false; }
  const antes = mcpFotoClips();
  stemsAlArreglo(k.t, k.c, r, BATERIAS);
  mcpAvisar();
  const nv = mcpNuevos(antes);
  return { txt: 'Separado con ' + r.motor + ': ' + nv.clips.map(y => 'Clip ' + y.c.id + ' «' + y.c.name + '» en ' + mcpClipDonde(y)).join('\n') + '\nEl original («' + k.c.name + '») queda silenciado. ⌘Z lo deshace.', clips: nv.clips.map(y => y.c.id), clip: nv.clips[0] && nv.clips[0].c.id, pistas: nv.pistas.map(t => t.id) };
}

/* ---- el instrumento de una pista, de un tipo ---- */
function mcpInst(ref, tipos, alta) {
  const l = [].concat(tipos);
  /* El de una rama de una Cadena de instrumentos: por su id en `pista`, o el
     único de esa clase que haya en sus ramas (RACKS · LOS EUCLÍDEOS DE DENTRO). */
  const porId = typeof ref === 'string' ? P.tracks.find(x => x.type === 'midi' && instsDePista(x).some(i => i.id === ref)) : null;
  if (porId) {
    const dv = instsDePista(porId).find(i => i.id === ref);
    if (!l.includes(dv.type)) mcpFallo('no_existe', mcpNomDev(dv) + ' no es ' + l.map(x => (INSTS[x] || {}).n || x).join(' o ') + '.');
    return { t: porId, dev: dv };
  }
  const t = mcpCanal(ref, true);
  if (t.inst && esRack(t.inst.type)) {
    const ds = instsDePista(t).slice(1).filter(i => l.includes(i.type));
    if (ds.length === 1) return { t, dev: ds[0] };
    if (ds.length > 1) mcpFallo('ambiguo', mcpNomCanal(t) + ' lleva ' + ds.length + ' en las ramas de su Cadena: di cuál con su id en pista.', ds.map(mcpNomDev).join(', '));
  }
  if (!t.inst || !l.includes(t.inst.type)) {
    const n = l.map(x => (INSTS[x] || {}).n || x).join(' o ');
    mcpFallo('no_existe', mcpNomCanal(t) + ' no tiene ' + n + (t.inst ? ': lleva ' + mcpNomDev(t.inst) : '') + '.', alta || 'Ponlo con poner_instrumento (' + l.join(', ') + ').');
  }
  return { t, dev: t.inst };
}
/* Un parámetro que no es un mando —el mapa de Romplakt, la placa de ANS58,
   el Grapher de Texcel, las ranuras de Modulor, los pads— se escribe en el
   proyecto y se le pasa al asa viva; si no la hay, se reconstruye. */
function mcpPonerParam(t, dev, k, v, X) {
  dev.params[k] = v;
  if (!mcpVivo(t, dev, k, v)) X.rehacer = true;
}

/* ---- Romplakt: una librería de una carpeta permitida ----
   El servidor da la lista de la carpeta y cada archivo cuando hace falta, y
   Romplakt carga con su camino de siempre (`rmpCargar`): las asas que recibe
   se parecen a las del navegador —`getFile()`— y guardan el archivo leído,
   para que guardar el proyecto con «Archivos originales» lo encuentre después
   de que la orden acabe. */
function mcpAsa(ruta, n, mt) {
  let f = null;
  return {
    kind: 'file', name: ruta.split('/').pop(),
    async getFile() {
      if (f) return f;
      const r = await mcpFsPedir('leer', { ruta });
      f = new File([r.datos], r.nombre || ruta.split('/').pop(), { lastModified: r.mt || mt || 0 });
      return f;
    }
  };
}
async function mcpLibreria(carpeta) {
  const l = await mcpFsPedir('listar', { ruta: carpeta });
  const lib = rmpLibNueva(l.nombre || carpeta.split(/[\\/]/).filter(Boolean).pop());
  l.archivos.forEach(x => rmpLibApuntar(lib, x.r, mcpAsa(mcpUnir(l.base, x.r), x.n, x.mt)));
  lib.insts.sort((p, q) => p.localeCompare(q));
  lib.base0 = l.base; lib.cortada = l.cortada;
  lib.mcp = 1;      // Romplakt no la lee del disco: el servidor manda los archivos enteros
  return lib;
}
async function mcpRomplakt(a) {
  const { t, dev } = mcpInst(a.pista, 'romplakt');
  if (!a.ruta) {
    const m = dev.params.rmp;
    return { txt: mcpNomCanal(t) + ' · Romplakt · ' + (m && m.z && m.z.length ? '«' + m.n + '» (' + m.f + ') · ' + m.z.length + ' zonas, ' + new Set(m.z.map(z => z.b)).size + ' muestras' + (m.o ? ' · ' + m.o : '') : 'vacío') };
  }
  /* La librería es la carpeta: la que se da, o la del instrumento si se da
     un archivo (sus muestras se buscan desde ahí). */
  const lib = await mcpLibreria(mcpEsCarpeta(a.ruta) ? a.ruta : String(a.ruta).replace(/[\\/][^\\/]*$/, ''));
  /* Si la ruta es un instrumento, ése; si es una carpeta, el que se diga, o
     el único que haya; sin instrumentos, sus audios como muestras sueltas. */
  const arch = !mcpEsCarpeta(a.ruta) ? String(a.ruta).split(/[\\/]/).pop() : null;
  let origen;
  if (arch && RMP_EXT_AUDIO.test(arch)) origen = { lib, audios: [lib.idx.get(arch.toLowerCase()).ruta] };
  else if (arch) {
    if (RMP_EXT_PROT.test(arch)) mcpFallo('no_permitido', '«' + arch + '» es un formato protegido (Kontakt Player, Native Access): Romplakt no lee nada cifrado.');
    if (!RMP_EXT_INST.test(arch)) mcpFallo('fuera_de_rango', 'Romplakt no sabe leer «' + arch + '».', 'Lee .nki, .nkm, .sfz, .sf2, .dspreset y audios sueltos.');
    origen = { lib, ruta: lib.idx.get(arch.toLowerCase()).ruta };
  } else if (lib.insts.length) {
    let ruta = null;
    if (a.instrumento != null) {
      const qq = mcpPlano(a.instrumento);
      let m = lib.insts.filter(x => mcpPlano(x) === qq || mcpPlano(x.split('/').pop()) === qq || mcpPlano(x.split('/').pop().replace(/\.[^.]+$/, '')) === qq);
      if (!m.length) m = lib.insts.filter(x => mcpPlano(x).includes(qq));
      if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' instrumentos que encajan con «' + a.instrumento + '».', m.slice(0, 12).join(' · '));
      if (!m.length) mcpFallo('no_existe', 'No hay ningún instrumento «' + a.instrumento + '» en ' + lib.nom + '.', 'Los que hay: ' + lib.insts.slice(0, 20).join(' · ') + (lib.insts.length > 20 ? ' … (' + lib.insts.length + ')' : ''));
      ruta = m[0];
    } else if (lib.insts.length === 1) ruta = lib.insts[0];
    else mcpFallo('ambiguo', lib.nom + ' tiene ' + lib.insts.length + ' instrumentos: di cuál con instrumento.', lib.insts.slice(0, 30).join(' · ') + (lib.insts.length > 30 ? ' …' : ''));
    origen = { lib, ruta };
  } else {
    let audios = [...lib.idx.values()].filter(e => RMP_EXT_AUDIO.test(e.ruta)).map(e => e.ruta).sort();
    if (!audios.length) mcpFallo('no_existe', 'No hay instrumentos ni audios en «' + a.ruta + '».');
    if (audios.length > RMP_MAX_SUELTAS) audios = audios.slice(0, RMP_MAX_SUELTAS);
    origen = { lib, audios };
  }
  /* Un .sf2 o un .nki con varios programas preguntaría cuál: se contesta con
     `programa` (número desde 1 o un trozo del nombre). */
  const elegir = rmpElegir; let lista = null;
  rmpElegir = (titulo, nombres) => {
    lista = nombres;
    if (a.programa == null) return Promise.resolve(-2);
    const p = a.programa;
    if (typeof p === 'number' || /^\d+$/.test(String(p))) { const i = Math.round(+p) - 1; return Promise.resolve(i >= 0 && i < nombres.length ? i : -3); }
    const qq = mcpPlano(p), i = nombres.findIndex(x => mcpPlano(x).includes(qq));
    return Promise.resolve(i >= 0 ? i : -3);
  };
  let res;
  /* `rmpCargar` apila su propio paso de deshacer, el único de esta orden. */
  try { res = await mcpRecogeAvisos(() => rmpCargar(dev, origen)); }
  finally { rmpElegir = elegir; }
  if (!res.r) {
    if (lista && a.programa == null) mcpFallo('ambiguo', 'Tiene ' + lista.length + ' programas: di cuál con programa (número desde 1 o un trozo del nombre).', lista.slice(0, 30).map((x, i) => (i + 1) + ' ' + x).join(' · '));
    if (lista) mcpFallo('no_existe', 'No hay programa «' + a.programa + '».', lista.slice(0, 30).map((x, i) => (i + 1) + ' ' + x).join(' · '));
    mcpFallo('fuera_de_rango', 'Romplakt no ha cargado nada' + (res.avisos.length ? ': ' + res.avisos.join(' · ') : '.'));
  }
  RMP_LIB = lib;
  mcpAvisar();
  const m = dev.params.rmp;
  return { txt: 'Romplakt · «' + m.n + '» (' + m.f + ') · ' + m.z.length + ' zonas, ' + new Set(m.z.map(z => z.b)).size + ' muestras' + (lib.cortada ? '\nAviso: la carpeta es muy grande y la lista se cortó a 60.000 archivos.' : '') + (res.avisos.length ? '\n' + res.avisos.join(' · ') : ''), pista: t.id, dispositivo: dev.id };
}

})(); // ── fin de los nombres propios
