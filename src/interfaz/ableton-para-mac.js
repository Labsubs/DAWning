/* ============================ ABLETON PARA MAC ============================
   El puente con Ableton Live (11-oct-2026). Lord Labsubs: «vamos con la
   opción 1»: un programa del Mac, propio, que hace de un paso lo que se hacía
   a mano con DawVert —el conversor libre de SatyrDiamond, GPL-3.0— para pasar
   un set de Live a DAWning y un proyecto de DAWning a Live. Eligió que el Mac
   pregunte cada vez la carpeta con su diálogo —recordando la última—, el
   diálogo del Mac también para elegir el .als —así las rutas relativas de las
   muestras se resuelven—, «Mostrar en el Finder» y soltar un .als en el
   arreglo.
   EL PROGRAMA (`servidor.py`, dentro del instalador del bloque `ablmac`)
   lleva DawVert en un commit fijo con los arreglos de DAWning y escucha por
   WebSocket en 127.0.0.1:9913, sólo a orígenes de este ordenador. El camino
   es el del DAWproject en los dos sentidos —Live ⇄ DAWproject ⇄ DAWning—:
   lo que viaja y lo que no es lo de `dawprojectConstruir` y
   `dawprojectLeer`, y DawVert pone lo suyo en medio.
   AQUÍ, el cliente —`ablConectar`, `ablPedir`, como el de Loop Kreaitor para
   Mac—, las dos entradas del menú, soltar un .als y el diálogo que fabrica el
   instalador (`ablInstalador`). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ablConocido, ablConectar, ablTextoFallo, ablPedir, ablListo, ablConPlugins, exportarAAbletonDialogo, exportarAAbleton, ablInstalador, ablPintar, ablDialogo });
Object.defineProperties(globalThis, { ABL: { get: () => ABL, enumerable: true, configurable: true }, ABL_VISTO: { get: () => ABL_VISTO, enumerable: true, configurable: true }, ablVivo: { get: () => ablVivo, enumerable: true, configurable: true }, importarDeAbleton: { get: () => importarDeAbleton, set: v => { importarDeAbleton = v; }, enumerable: true, configurable: true } });
const ABL = {
  PUERTO: 9913, VERSION: '1.18', COMMIT: 'c6c8be9e0660d9e75a3acecce43a13b0dbe0029c',
  ws: null, est: null, conectando: null, esperas: new Map(), n: 0, binario: null, mirado: 0, sec: 'instalar'
};
const ABL_VISTO = 'dawning.abletonMac';
/* FUERA DEL MAC (18-dic-2026, port a Linux, fase 5): el mismo programa, con su
   instalador de Linux en el bloque `abllin` (systemd --user; diálogos con
   zenity o kdialog). Live no hay para Linux, pero los sets viajan y Link
   sincroniza. Los textos «para Mac» pasan por `laiTL` (src/modelo/loopai.js),
   que pone el sistema; se prueba desde el Mac con
   localStorage['dawning.loopaiSO'] = 'linux', como Loop Kreaitor.
   WINDOWS (18-dic-2026, port a Windows, fase 6): bloque `ablwin`, un .ps1 que
   se baja con BOM (PowerShell 5.1 lee como ANSI un UTF-8 sin él) y deja el
   programa arrancando al iniciar sesión; diálogos de Windows y el Explorador. */
const ABL_SO = (() => {
  let f = '';
  try { f = localStorage.getItem('dawning.loopaiSO') || ''; } catch (e) { globalThis.calla?.(e) }
  if (f === 'mac' || f === 'linux' || f === 'windows') return f;
  const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /Win/i.test(p) ? 'windows' : /Mac|iPhone|iPad|iPod/i.test(p) ? 'mac' : 'linux';
})();
const ABL_FUERA = ABL_SO !== 'mac';
const ABL_BLOQUE = { mac: 'ablmac', linux: 'abllin', windows: 'ablwin' }[ABL_SO];
function ablConocido() { try { return localStorage.getItem(ABL_VISTO) === '1'; } catch (e) { return false; } }
const ablVivo = () => !!(ABL.ws && ABL.ws.readyState === 1 && ABL.est);
/* Conecta si no lo está —una vez a la vez, con un plazo— y dice si hay
   programa. Sin programa no es un error: es lo normal en un ordenador que no
   lo tiene, y sólo se le busca cuando se pide. */
function ablConectar(espera) {
  if (ablVivo()) return Promise.resolve(true);
  if (ABL.conectando) return ABL.conectando;
  ABL.mirado = Date.now();
  ABL.conectando = new Promise(ok => {
    let hecho = false, tm = null, ws = null;
    const fin = v => { if (hecho) return; hecho = true; ABL.conectando = null; clearTimeout(tm); ok(v); };
    try { ws = new WebSocket('ws://127.0.0.1:' + ABL.PUERTO); } catch (e) { ABL.est = null; fin(false); return; }
    ws.binaryType = 'arraybuffer';
    tm = setTimeout(() => { if (!ABL.est) { try { ws.close(); } catch (e) { globalThis.calla?.(e) } } fin(!!ABL.est); }, espera || 800);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hola' }));
    ws.onmessage = ev => { ablMensaje(ev); if (ABL.est) fin(true); };
    ws.onerror = () => fin(false);
    ws.onclose = () => {
      if (ABL.ws === ws) { ABL.ws = null; ABL.est = null; ABL.binario = null; }
      const err = new Error(laiTL('Se ha perdido la conexión con Ableton para Mac'));
      ABL.esperas.forEach(e => e.ko(err)); ABL.esperas.clear();
      fin(false);
    };
    ABL.ws = ws;
  });
  return ABL.conectando;
}
function ablMensaje(ev) {
  if (ev.data instanceof ArrayBuffer) {
    const a = ABL.binario; ABL.binario = null;
    const e = a && ABL.esperas.get(a.id);
    if (!e) return;
    /* (1.9) un trozo de un audio: la petición sigue abierta hasta su «hecho» */
    if (a.t === 'trozo') { if (e.trozo) e.trozo(a, ev.data); return; }
    ABL.esperas.delete(a.id);
    e.ok(Object.assign({}, a, { datos: ev.data }));
    return;
  }
  let m; try { m = JSON.parse(ev.data); } catch (er) { return; }
  if (m.t === 'hola') { ABL.est = m; try { localStorage.setItem(ABL_VISTO, '1'); } catch (er) { globalThis.calla?.(er) } return; }
  /* Ableton Link (ver ABLETON LINK): la hora del programa y la foto de la sesión. */
  if (m.t === 'lr' || m.t === 'link') { linkMensaje(m); return; }
  const e = ABL.esperas.get(m.id); if (!e) return;
  if (m.t === 'fase') { if (e.aviso) e.aviso(m); return; }
  if (m.t === 'proyecto' || m.t === 'trozo') { ABL.binario = m; return; }
  if (m.t === 'exportado' || m.t === 'hecho') { ABL.esperas.delete(m.id); e.ok(m); return; }
  if (m.t === 'error') {
    ABL.esperas.delete(m.id);
    const er = new Error(m.codigo === 'cancelado' ? T('Cancelado') : ablTextoFallo(m));
    er.codigo = m.codigo;
    if (m.codigo === 'cancelado') er.cancelado = true;
    e.ko(er);
  }
}
function ablTextoFallo(m) {
  if (m.codigo === 'version') return T('Ese set es de Live {v} y DawVert lee los de Live 11 y 12: ábrelo en Live, guárdalo y vuelve a importarlo').replace('{v}', m.msg);
  if (m.codigo === 'dawvert') return T('DawVert no ha podido convertirlo') + (m.msg ? ': ' + m.msg : '');
  if (m.codigo === 'plugins') return T('No se han podido pasar los plugins') + (m.msg ? ': ' + m.msg : '');   // (PLUGINS A LIVE)
  const tx = {
    ocupado: 'Ableton para Mac ya está convirtiendo otro proyecto',
    als: 'Ese archivo no es un set de Live que se pueda leer',
    dialogo: 'El Mac no ha podido abrir su diálogo',
    carpeta: 'Esa carpeta no existe',
    plazo: 'La conversión ha tardado demasiado',
    finder: 'Ese proyecto ya no está donde se guardó'
  }[m.codigo];
  return tx ? T(tx) : laiTL('Ableton para Mac: ') + (m.msg || m.codigo || T('Error'));
}
/* Una petición con su id y, si lleva, su binario detrás. `cancelado()` se
   mira cada 150 ms y lo que pide se lo dice al programa, que cierra su
   diálogo o para DawVert. */
function ablPedir(m, binario, aviso, cancelado, trozo) {
  const id = 'a' + (++ABL.n);
  return new Promise((ok, ko) => {
    let vigia = null;
    const fin = f => v => { clearInterval(vigia); f(v); };
    ABL.esperas.set(id, { ok: fin(ok), ko: fin(ko), aviso, trozo });
    if (cancelado) vigia = setInterval(() => { if (cancelado() && ablVivo()) { ABL.ws.send(JSON.stringify({ t: 'cancelar', id })); clearInterval(vigia); } }, 150);
    ABL.ws.send(JSON.stringify(Object.assign({ id }, m)));
    if (binario) ABL.ws.send(binario);
  });
}
/* ¿Está? Si no, se dice y se abre el diálogo que lo instala. */
async function ablListo() {
  if (await ablConectar(1500)) return true;
  toast(laiTL('Ableton para Mac no está funcionando en este ordenador'), 5000);
  ablDialogo('instalar');
  return false;
}
const ablLimpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* (PLUGINS A LIVE, 8-dic-2026) Desde la 1.5 el programa pasa los plugins VST3
   y AU con su estado (`als_plugins.py`). A uno anterior no se le mandan
   —DawVert se cae con ellos—: se cuentan y su instrumento se renderiza. */
function ablDesde(may, men) {
  const v = String((ABL.est && ABL.est.version) || '0').split('.').map(n => parseInt(n, 10) || 0);
  return v[0] > may || (v[0] === may && (v[1] || 0) >= men);
}
function ablConPlugins() { return ablDesde(1, 5); }
/* (1.9, 20-dic-2026) EL AUDIO, APARTE. Lord Labsubs importó un set de 40
   minutos: DawVert metía sus 245 audios (6 GB) en el .dawproject, en un ZIP
   en memoria, tardaba diez minutos y el programa se quedaba mandándolo. Desde
   la 1.9 el .dawproject llega sin audio y cada uno se pide aquí, por trozos
   de 4 MB: la barra cuenta los bytes de verdad, cancelar no toca el proyecto
   (se piden todos ANTES de abrirlo) y lo largo se queda en el disco
   (`blobAsset`, como un audio soltado). `alTrozo(hecho, total)` dice cuánto
   lleva. Devuelve un File. */
async function ablAudio(a, alTrozo, cancelado) {
  const partes = [], bloque = [];
  let enBloque = 0;
  await ablPedir({ t: 'audio', n: a.n }, null, null, cancelado, (m, datos) => {
    bloque.push(datos); enBloque += datos.byteLength;
    // cada 64 MB a un Blob: Chrome los guarda en el disco si no caben
    if (enBloque >= 64 << 20) { partes.push(new Blob(bloque.splice(0))); enBloque = 0; }
    if (alTrozo) alTrozo(m.hecho, m.total);
  });
  if (bloque.length) partes.push(new Blob(bloque));
  return new File(partes, String(a.ruta).split(/[\/\\]/).pop() || 'audio');
}

/* ---- DE LIVE A DAWNING ----
   Con `archivo`, un .als soltado: llega sin su carpeta, así que las muestras
   se buscan por la ruta completa que guarda el set. Sin él, el diálogo del
   Mac, que sí la sabe. Lo que vuelve es un .dawproject que se abre como
   cualquier otro, por `dawprojectAbrir`: se puede deshacer. */
let ABL_CANCELAR = false;
/* LA BARRA (1.9, 20-dic-2026). Lord Labsubs: «estaría bien poner una barra
   de progreso en % sobre cómo va la importación». Tramos: convertir —lo que
   dice el programa, de 0 a 1— hasta el 35 %; los audios, por sus bytes,
   hasta el 95 %; montar, el resto. Sin audio aparte (un programa anterior a
   la 1.9), convertir llega hasta el 90 %. */
const ABL_FASES = {
  leer: 'Leyendo el set…', dawvert: 'Convirtiendo «{n}» con DawVert…',
  dispositivos: 'Pasando los plugins y los dispositivos de Live…', enviar: 'Recibiendo el proyecto…'
};
async function importarDeAbleton(archivo) {
  if (!(await ablListo())) return;
  ABL_CANCELAR = false;
  const aparte = ablDesde(1, 9);
  modal('Importar de Ableton Live', `<div class="note-box" id="ablEstado"></div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:-6px">
      <div style="flex:1;height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden">
        <div id="ablBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div></div>
      <span id="ablPct" class="num" style="min-width:3.2em;text-align:right" translate="no">0 %</span></div>`,
    [['Cancelar', () => { ABL_CANCELAR = true; ablEstado(T('Cancelando…')); }, false, 'ablCancelar']]);
  const ablEstado = t => { const e = $('#ablEstado'); if (e) e.textContent = t; };
  let tope = 0;
  const barra = f => {
    tope = Math.max(tope, clamp(f, 0, 1));          // no vuelve atrás
    const e = $('#ablBarra'); if (e) e.style.width = (tope * 100).toFixed(1) + '%';
    const q = $('#ablPct'); if (q) q.textContent = Math.floor(tope * 100) + ' %';
  };
  ablEstado(archivo ? T('Enviando «{n}» al Mac…').replace('{n}', archivo.name) : T('Elige el set en la ventana del Mac…'));
  const hastaConv = aparte ? 0.35 : 0.9;
  const aviso = m => {
    ablEstado(T(ABL_FASES[m.que] || ABL_FASES.dawvert).replace('{n}', m.nombre || ''));
    if (m.p != null) barra(hastaConv * m.p);
  };
  let r;
  try {
    r = archivo
      ? await ablPedir({ t: 'importar_bytes', nombre: archivo.name, fuera: aparte }, await archivo.arrayBuffer(), aviso, () => ABL_CANCELAR)
      : await ablPedir({ t: 'importar', fuera: aparte, titulo: T('Elige el set de Ableton Live que quieres abrir en DAWning') }, null, aviso, () => ABL_CANCELAR);
  } catch (e) {
    if (e.cancelado) { if ($('#ablEstado')) closeModal(); return; }
    ablEstado(e.message);
    const b = $('#ablCancelar'); if (b) b.style.display = 'none';
    return;
  }
  barra(hastaConv);
  /* Los audios, todos antes de abrir: cancelar aquí deja el proyecto de antes. */
  const externos = new Map();
  if (r.audios && r.audios.length) {
    const total = r.audios.reduce((s, a) => s + (a.bytes || 0), 0) || 1;
    const mb = x => (x / 1048576).toFixed(0);
    let antes = 0;
    try {
      for (let i = 0; i < r.audios.length; i++) {
        if (ABL_CANCELAR) throw Object.assign(new Error(T('Cancelado')), { cancelado: true });
        const a = r.audios[i];
        const pinta = hecho => {
          ablEstado(T('Leyendo los audios: {i} de {n} ({a} de {b} MB)').replace('{i}', i + 1).replace('{n}', r.audios.length)
            .replace('{a}', mb(antes + hecho)).replace('{b}', mb(total)));
          barra(hastaConv + (0.95 - hastaConv) * (antes + hecho) / total);
        };
        pinta(0);
        externos.set(a.ruta, await ablAudio(a, h => pinta(h), () => ABL_CANCELAR));
        antes += a.bytes || 0;
      }
    } catch (e) {
      if (e.cancelado) { if ($('#ablEstado')) closeModal(); return; }
      ablEstado(T('No se pudo leer un audio del set: ') + e.message);
      const b = $('#ablCancelar'); if (b) b.style.display = 'none';
      return;
    }
  }
  barra(0.96);
  ablEstado(T('Abriendo «{n}»…').replace('{n}', r.nombre));
  { const b = $('#ablCancelar'); if (b) b.style.display = 'none'; }
  await new Promise(ok => setTimeout(ok, 30));        // que se vea antes de montar
  let res;
  try {
    res = await dawprojectAbrir(r.datos, r.nombre + '.dawproject', externos.size ? {
      bytes: async ruta => { const f = externos.get(ruta); return f ? new Uint8Array(await f.arrayBuffer()) : null; },
      blob: async ruta => { const f = externos.get(ruta); return f ? { f } : null; }
    } : null);
  }
  catch (e) { ablEstado(T('No se pudo abrir: ') + e.message); return; }
  barra(1);
  const lineas = res.informe.filter(([k]) => !(externos.size && k === 'Audios que no van dentro del archivo'))
    .map(([k, v]) => `<li>${T(k)}: <span translate="no">${ablLimpio(v)}</span></li>`);
  if (r.faltan) lineas.push(`<li>${T('Audios del set que no están en este Mac')}: ${r.faltan}</li>`);
  if (r.pluginsFuera) lineas.push(`<li>${T('Plugins dentro de racks de Live de varias ramas o de baterías: no entran')}: ${r.pluginsFuera}</li>`);   // (PLUGINS A LIVE)
  if (r.racks) lineas.push(`<li>${T('Racks de Live de varias ramas y baterías: sus dispositivos no entran')}: ${r.racks}</li>`);
  (r.avisos || []).forEach(a => lineas.push(`<li>${ablLimpio(T(a))}</li>`));
  if (res.faltan.length) lineas.push(`<li>${T('Audios que faltan')}: <span translate="no">${ablLimpio(res.faltan.join(', '))}</span></li>`);
  (P._avisos || []).forEach(a => lineas.push('<li>' + a + '</li>')); P._avisos = null;
  if (lineas.length) modal('Importado de Ableton Live', `<div class="iomsg" style="margin:0">
    <b translate="no">${ablLimpio(P.name)}</b> · ${P.tracks.length} ${T(P.tracks.length === 1 ? 'pista' : 'pistas')}, ${P.returns.length} ${T(P.returns.length === 1 ? 'retorno' : 'retornos')}
    <ul style="margin:9px 0 0 18px">${lineas.join('')}</ul></div>`, [['Entendido', closeModal, true]]);
  else { closeModal(); toast(T('Importado de Ableton Live') + ' · ' + P.name, 5000); }
}

/* ---- DE DAWNING A LIVE ----
   El mismo diálogo que el DAWproject —qué hacer con el audio de los
   instrumentos, cómo van las notas transportadas—, y el proyecto entero, con
   sus audios, viaja al programa como un .dawproject. Allí el Mac pregunta la
   carpeta y DawVert escribe «Nombre Project/Nombre.als» con las muestras en
   Samples/Imported. */
async function exportarAAbletonDialogo() {
  if (!(await ablListo())) return;
  const sig = midiTranspPistas();
  let con = true, aud = true;
  try { con = localStorage.getItem('dawning.midiTransp') !== '0'; aud = localStorage.getItem('dawning.dwpAudio') !== '0'; } catch (e) { globalThis.calla?.(e) }
  /* (PLUGINS A LIVE) con el programa de la 1.5 un instrumento de plugin
     suena en Live y no se renderiza; con uno anterior, sí. */
  const conPl = ablConPlugins(), nPl = dwpPlugins(P).length;
  /* (1.15) Surgeon, Raids, Elemental, Trashpler y Drammar salen como instrumentos de Live: no se renderizan */
  const instLive = ablDesde(1, 15), grabar = ablDesde(1, 17);
  const suyo = t => instLive && t.type === 'midi' && t.inst && (['surgeon', 'raids', 'elemental', 'sampler', 'drammar'].includes(t.inst.type)
    || (grabar && t.inst.type !== 'plugininst' && t.inst.type !== 'rackinst' && t.inst.type !== 'cvoltura'));
  const nInst = P.tracks.filter(t => (dwpSinClips(t) && !suyo(t)) || (!conPl && t.type === 'midi' && dwpInstPlug(t))).length;
  const m = modal('Exportar a Ableton Live', `
    <div class="frow"><label>Audio de los instrumentos<div class="hint">Los instrumentos y efectos de DAWning no existen en Live</div></label>
      <select class="num" id="xdAudio" style="width:260px">
        <option value="1">${T('Renderizado, en una pista de audio al lado')}</option>
        <option value="0">${T('Sin audio: sólo las notas')}</option>
      </select></div>
    ${sig.length ? `<div class="frow"><label>Notas</label>
      <select class="num" id="xdTransp" style="width:260px">
        <option value="1">${T('Como suenan, con la transposición')}</option>
        <option value="0">${T('Como están escritas en los clips')}</option>
      </select></div>` : ''}
    <div class="frow"><label>Nombre del proyecto</label>
      <input class="num" id="xdNombre" style="width:260px" value="${String(P.name || 'DAWning').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></div>
    <div class="note-box" id="expEstado">${nInst} ${T(nInst === 1 ? 'pista suena sin clips —una MIDI con instrumento o una Drum Aux—.' : 'pistas suenan sin clips —MIDI con instrumento o Drum Aux—.')}
      ${nPl ? T(conPl ? 'Los plugins VST3 y AU van con su estado; los CLAP no, porque Live no los carga.' : 'Los plugins no van: para llevarlos, vuelve a pasar el instalador de Ableton para Mac.') : ''}
      ${P.tracks.some(suyo) ? T(grabar ? 'Los instrumentos de DAWning salen como instrumentos de Live: con sus mandos o grabados.' : 'Surgeon, Raids, Elemental, Trashpler y Drammar salen como instrumentos de Live.') : ''}
      ${T('El Mac pregunta después dónde guardar el proyecto de Live.')}</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden;margin-top:-6px">
      <div id="expBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div>
    </div>
  `, [['Cancelar exportación', () => { EXP_CANCELAR = true; const e = $('#expEstado'); if (e) e.textContent = T('Cancelando…'); }, false, 'expCancelar'],
    ['Exportar', () => {
      const op = { audio: $('#xdAudio').value === '1', conTransp: sig.length ? $('#xdTransp').value === '1' : false, nombre: $('#xdNombre').value.trim() };
      try {
        localStorage.setItem('dawning.dwpAudio', op.audio ? '1' : '0');
        if (sig.length) localStorage.setItem('dawning.midiTransp', op.conTransp ? '1' : '0');
      } catch (e) { globalThis.calla?.(e) }
      exportarAAbleton(op);
    }, true, 'expLanzar']]);
  { const bx = $('#expCancelar'); if (bx) bx.style.display = 'none'; }
  m.querySelector('#xdAudio').value = aud ? '1' : '0';
  if (sig.length) m.querySelector('#xdTransp').value = con ? '1' : '0';
}
async function exportarAAbleton(op) {
  if (EXPORTANDO) { toast('Ya hay una exportación en marcha'); return; }
  const estado = m => { const e = $('#expEstado'); if (e) e.textContent = m; };
  const barra = f => { const e = $('#expBarra'); if (e) e.style.width = clamp(f, 0, 1) * 100 + '%'; };
  const cancelado = () => EXP_CANCELAR;
  EXPORTANDO = true; EXP_CANCELAR = false;
  { const bx = $('#expCancelar'); if (bx) bx.style.display = ''; const be = $('#expLanzar'); if (be) be.disabled = true; }
  const terminar = () => {
    EXPORTANDO = false;
    const bx = $('#expCancelar'); if (bx) bx.style.display = 'none';
    const be = $('#expLanzar'); if (be) be.disabled = false;
  };
  let r, x;
  try {
    r = await dawprojectConstruir(Object.assign({ estado: t => estado(T(t)), barra, cancelado, sinPlugins: !ablConPlugins(), nativosLive: ablDesde(1, 14), instLive: ablDesde(1, 15), grabarLive: ablDesde(1, 17) }, op));   // (PLUGINS A LIVE) un programa anterior a la 1.5, no: DawVert se cae con ellos
    if (!(await ablConectar(1500))) throw new Error(laiTL('Ableton para Mac no está funcionando en este ordenador'));
    const datos = await zipWrite(r.archivos).arrayBuffer();
    estado(T('Elige la carpeta en la ventana del Mac…'));
    x = await ablPedir({ t: 'exportar', nombre: op.nombre || P.name || 'DAWning', titulo: T('Elige dónde guardar el proyecto de Live') }, datos,
      () => estado(T('Convirtiendo a un set de Live con DawVert…')), cancelado);
  } catch (e) {
    /* Lo que dice el programa ya viene contado para quien lo lee; un fallo
       de aquí, con su «Error:» delante. */
    estado(e.cancelado || cancelado() ? T('Cancelado') : (e.codigo ? '' : T('Error: ')) + e.message);
    barra(0); terminar(); return;
  }
  barra(1); terminar();
  /* EL INFORME se queda en el diálogo, como en DAWproject, con el botón que
     enseña el proyecto en el Finder. */
  const e = $('#expEstado');
  const donde = x.nombre + ' Project/' + x.nombre + '.als';
  /* (PLUGINS A LIVE) lo que dice el programa de los plugins, en lugar de la
     cuenta del DAWproject: allí van todos; aquí, los que Live carga. */
  if (x.plugins !== undefined) {
    r.informe = r.informe.filter(([k]) => k !== 'Plugins VST3, AU y CLAP, con su estado');
    if (x.plugins) r.informe.push(['Plugins en Live, con su estado', x.plugins]);
    if (x.pluginsFuera) r.informe.push(['Plugins que no van a Live', x.pluginsFuera]);
    if (x.carriles) r.informe.push(['Carriles de parámetros de plugin que no van a Live', x.carriles]);
  }
  /* (1.14) lo que sale aproximado al pasar los de DAWning a los de Live */
  (x.avisos || []).forEach(a => r.informe.push([String(a), '']));
  if (e) {
    e.innerHTML = `<b>${T('Exportado')} «<span translate="no">${ablLimpio(donde)}</span>»</b> · ${r.pistas} ${T('pistas')}, ${r.clips} clips, ${x.muestras} ${T('muestras')}`
      + (r.informe.length ? '<ul style="margin:6px 0 0 16px;padding:0">' + r.informe.map(([k, v]) => `<li>${ablLimpio(T(k))}${v === '' ? '' : `: <span translate="no">${ablLimpio(v)}</span>`}</li>`).join('') + '</ul>' : '')
      + `<div style="margin-top:8px"><button class="pill" data-ablfinder>${ABL_SO === 'windows' ? T('Mostrar en el Explorador') : ABL_FUERA ? T('Mostrar en el gestor de archivos') : T('Mostrar en el Finder')}</button></div>`;
    e.querySelector('[data-ablfinder]').onclick = () => ablFinder(x.ruta);
  }
  /* AL TERMINAR, Exportar pasa a Hecho y cierra la ventana: el informe ya
     está a la vista y no hay nada más que exportar. */
  { const be = $('#expLanzar'); if (be) { be.textContent = T('Hecho'); be.onclick = closeModal; try { be.focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) } } }
  toast(`${T('Exportado')} «${donde}»`, 5000);
}
/* (PLUGINS A LIVE) los textos nuevos, en inglés y en catalán. */
(() => {
  const en = {
    'No se han podido pasar los plugins': 'The plugins could not be carried over',
    'Plugins dentro de racks de Live de varias ramas o de baterías: no entran': 'Plugins inside Live racks with several chains or in drum racks: they do not come in',
    'Los plugins VST3 y AU van con su estado; los CLAP no, porque Live no los carga.': 'VST3 and AU plugins go with their state; CLAP ones do not, because Live does not load them.',
    'Los plugins no van: para llevarlos, vuelve a pasar el instalador de Ableton para Mac.': 'Plugins do not go: to take them, run the Ableton for Mac installer again.',
    'Plugins en Live, con su estado': 'Plugins in Live, with their state',
    'Plugins que no van a Live': 'Plugins that do not go to Live',
    'Carriles de parámetros de plugin que no van a Live': 'Plugin parameter lanes that do not go to Live'
  };
  Object.keys(en).forEach(k => { if (EN[k] === undefined) EN[k] = en[k]; });
  Object.assign(CATALA, {
    'No se han podido pasar los plugins': "No s'han pogut passar els plugins",
    'Plugins dentro de racks de Live de varias ramas o de baterías: no entran': 'Plugins dins de racks de Live de diverses branques o de bateries: no hi entren',
    'Los plugins VST3 y AU van con su estado; los CLAP no, porque Live no los carga.': 'Els plugins VST3 i AU hi van amb el seu estat; els CLAP no, perquè Live no els carrega.',
    'Los plugins no van: para llevarlos, vuelve a pasar el instalador de Ableton para Mac.': "Els plugins no hi van: per portar-los, torna a passar l'instal·lador d'Ableton per a Mac.",
    'Plugins en Live, con su estado': 'Plugins a Live, amb el seu estat',
    'Plugins que no van a Live': 'Plugins que no van a Live',
    'Carriles de parámetros de plugin que no van a Live': 'Carrils de paràmetres de plugin que no van a Live'
  });
})();
async function ablFinder(ruta) {
  try {
    if (!(await ablConectar(1500))) throw new Error(laiTL('Ableton para Mac no está funcionando en este ordenador'));
    await ablPedir({ t: 'finder', ruta });
  } catch (e) { toast(e.message, 5000); }
}

/* EL INSTALADOR: el texto del bloque `ablmac` —un comentario de JavaScript,
   para que el portero de sintaxis lo dé por bueno, con el programa, sus dos
   ayudantes y los arreglos de DawVert dentro— con el puerto, el commit y la
   versión puestos. Se descarga como .command y se abre en Terminal con
   `bash`: un archivo bajado de una página no lleva permiso de ejecución. */
function ablInstalador() {
  const nodo = ABL_BLOQUE && document.getElementById(ABL_BLOQUE);
  if (!nodo) return null;
  const crudo = nodo.textContent;
  const txt = crudo.slice(crudo.indexOf('/*') + 2, crudo.lastIndexOf('*/')).replace(/^\n/, '');
  return txt.split('__PUERTO__').join(String(ABL.PUERTO)).split('__COMMIT__').join(ABL.COMMIT).split('__VERSION__').join(ABL.VERSION);
}
const ABL_ORDEN = ABL_SO === 'windows' ? 'powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\\Downloads\\instalar-ableton.ps1"' : ABL_FUERA ? 'bash "$(xdg-user-dir DOWNLOAD 2>/dev/null || echo ~/Downloads)/instalar-ableton.sh"' : 'bash ~/Downloads/instalar-ableton.command';
const ABL_QUITAR = ABL_SO === 'windows' ? 'powershell -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\\DAWning\\Ableton\\desinstalar.ps1"' : ABL_FUERA ? 'bash "${XDG_DATA_HOME:-$HOME/.local/share}/DAWning/Ableton/desinstalar.sh"' : 'bash "$HOME/Library/Application Support/DAWning/Ableton/desinstalar.command"';
const ABL_CARPETA = ABL_SO === 'windows' ? '%LOCALAPPDATA%\\DAWning\\Ableton' : ABL_FUERA ? '~/.local/share/DAWning/Ableton' : '~/Library/Application Support/DAWning/Ableton';
const ablTerminal = () => ABL_SO === 'windows' ? T('Abre PowerShell (en el menú Inicio, escribe «PowerShell»), pega esta línea y pulsa Intro:') : ABL_FUERA ? T('Abre un terminal, pega esta línea y pulsa Intro:') : T('Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:');

/* EL DIÁLOGO: en acordeón, como el de Loop Kreaitor para Mac: Instalar,
   Estado y Dónde está y cómo quitarlo. Mientras está abierto mira cada dos
   segundos si el programa ha aparecido. */
function ablCuerpo() {
  const e = ABL.est, s = ABL.sec;
  const sec = (k, titulo, html) => `<div class="mcpsec${s === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${s === k}">${laiTL(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  const cod = t => `<code translate="no">${ablLimpio(t)}</code>`;
  const estado = e
    ? `<p class="mcpest">✓ ${T('Funcionando')} · ${T('versión')} ${ablLimpio(e.version)}${e.simulado ? ' · simulado' : ''}</p>
       <p class="mcpnota" translate="no">DawVert ${ablLimpio((e.dawvert || '').slice(0, 7))} · Python ${ablLimpio(e.python || '')}</p>
       <p>${T('Si no eliges otra, los proyectos de Live se guardan en:')}<br>${cod(e.carpeta || '')}</p>
       ${e.version !== ABL.VERSION ? `<p class="mcpnota">${T('Hay una versión nueva del programa: vuelve a pasar el instalador.')}</p>` : ''}`
    : `<p class="mcpest">${T('No está funcionando en este ordenador. Si acabas de instalarlo, espera unos segundos.')}</p>${location.protocol === 'file:' ? `<p class="mcpnota">${ABL_FUERA ? T('DAWning está abierto como archivo: el programa sólo atiende a DAWning servido desde este ordenador (el lanzador de DAWning o la aplicación).') : T('DAWning está abierto como archivo: el programa sólo atiende a DAWning servido desde este ordenador (DAWning.app o DAWning (Mac)).')}</p>` : ''}`;
  const ahora = e
    ? `<p class="mcpest">${T('Ahora mismo sigue funcionando.')}</p>`
    : `<p class="mcpest">${T('Ahora mismo no está funcionando en este ordenador.')}</p>`
      + (ablConocido() ? `<p>${T('Si ya lo has quitado, que DAWning deje de buscarlo:')} <button class="pill" data-ablolvidar>${laiTL('Olvidar Ableton para Mac')}</button></p>` : '');
  const instalar = !ABL_FUERA ? null : !ABL_BLOQUE ? `<p>${T('Todavía no hay instalador para este sistema')}.</p>` : ABL_SO === 'windows' ? `
      <p>${T('Ableton para Windows es un programa pequeño que pasa los sets de Ableton Live a DAWning y los proyectos de DAWning a Live, con DawVert, el conversor libre de SatyrDiamond, y sincroniza el tempo con Ableton Link. Los diálogos para elegir el set y la carpeta son los de Windows.')}</p>
      <p class="mcpnota">${T('Hace falta Windows 10 o 11. No pide permisos de administrador. No es un programa de Ableton: es de DAWning. Todo se queda en el ordenador: la primera vez se bajan DawVert de GitHub y su Python, unos 250 MB. La primera vez que enciendas Link, Windows puede preguntar si deja a Python usar la red: acepta en redes privadas.')}</p>
      <ol class="mcplista">
        <li>${T('Descarga el instalador:')} <button class="pill on" data-abldesc>${T('Descargar el instalador')}</button></li>
        <li>${ablTerminal()}<br>${cod(ABL_ORDEN)} <button class="pill" data-ablcopiar>${T('Copiar')}</button>
          <br><span class="mcpnota">${T('Si el navegador lo guardó en otra carpeta, cambia la ruta por la del archivo (en el Explorador: clic derecho en el archivo ▸ Copiar como ruta de acceso).')}</span></li>
        <li>${T('Tarda un par de minutos. Cuando termine, DAWning lo encuentra solo y arranca con la sesión.')}</li>
      </ol>` : `
      <p>${T('Ableton para Linux es un programa pequeño que pasa sets de Ableton Live a DAWning y proyectos de DAWning a Live, con DawVert, el conversor libre de SatyrDiamond, y sincroniza el tempo con Ableton Link. Live no tiene versión para Linux: los sets van y vienen de quien lo use en otro ordenador. Los diálogos para elegir el set y la carpeta son los de zenity o kdialog.')}</p>
      <p class="mcpnota">${T('Hace falta Linux con curl, tar y patch, y zenity o kdialog para los diálogos. No es un programa de Ableton: es de DAWning. Todo se queda en el ordenador: la primera vez se bajan DawVert de GitHub y su Python, unos 250 MB.')}</p>
      <ol class="mcplista">
        <li>${T('Descarga el instalador:')} <button class="pill on" data-abldesc>${T('Descargar el instalador')}</button></li>
        <li>${ablTerminal()}<br>${cod(ABL_ORDEN)} <button class="pill" data-ablcopiar>${T('Copiar')}</button>
          <br><span class="mcpnota">${T('Si el navegador lo guardó en otra carpeta, escribe «bash » y arrastra el archivo al terminal.')}</span></li>
        <li>${T('Tarda un par de minutos. Cuando termine, DAWning lo encuentra solo y arranca con la sesión.')}</li>
      </ol>`;
  return sec('instalar', 'Instalar en este Mac', instalar || `
      <p>${laiTL('Ableton para Mac es un programa pequeño que pasa los sets de Ableton Live a DAWning y los proyectos de DAWning a Live, con DawVert, el conversor libre de SatyrDiamond. Los diálogos para elegir el set y la carpeta son los del Mac.')}</p>
      <p class="mcpnota">${T('Hace falta macOS 13 o posterior. No es un programa de Ableton: es de DAWning. Todo se queda en el ordenador: la primera vez se bajan DawVert de GitHub y su Python, unos 250 MB.')}</p>
      <ol class="mcplista">
        <li>${T('Descarga el instalador:')} <button class="pill on" data-abldesc>${T('Descargar el instalador')}</button></li>
        <li>${T('Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:')}<br>${cod(ABL_ORDEN)} <button class="pill" data-ablcopiar>${T('Copiar')}</button>
          <br><span class="mcpnota">${T('Si el navegador lo guardó en otra carpeta, escribe «bash » y arrastra el archivo a la ventana de Terminal.')}</span></li>
        <li>${T('Tarda un par de minutos. Cuando termine, DAWning lo encuentra solo y arranca con el Mac.')}</li>
      </ol>`)
    + sec('estado', 'Estado', estado)
    + sec('quitar', 'Dónde está y cómo quitarlo', `
      <p><b>${T('Dónde está')}</b></p>
      <p>${cod(ABL_CARPETA)}</p>
      <p class="mcpnota">${ABL_SO === 'windows' ? T('Para abrir la carpeta, pega su ruta en la barra de direcciones del Explorador. No hay una aplicación con icono: es un programa sin ventana que arranca solo al iniciar sesión. También se puede quitar desde Configuración ▸ Aplicaciones.') : ABL_FUERA ? T('Es una carpeta oculta (empieza por punto): en el gestor de archivos, Ctrl+H la enseña. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.') : T('Es una carpeta oculta: en el Finder, ⌘⇧G y pega la ruta. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.')}</p>
      <p><b>${T('Cómo quitarlo')}</b></p>
      <ol class="mcplista">
        <li>${ablTerminal()}<br>${cod(ABL_QUITAR)} <button class="pill" data-ablcopiar2>${T('Copiar')}</button></li>
        <li>${T('Para el programa, quita su arranque con la sesión y borra su carpeta, con DawVert y su Python. Los proyectos de Live que haya hecho se quedan donde los guardaste.')}</li>
      </ol>
      ${ahora}`);
}
function ablOlvidar() {
  try { localStorage.removeItem(ABL_VISTO); } catch (e) { globalThis.calla?.(e) }
  const ws = ABL.ws;
  ABL.ws = null; ABL.est = null; ABL.binario = null;
  if (ws) { try { ws.close(); } catch (e) { globalThis.calla?.(e) } }
}
function ablPintar() {
  const caja = document.querySelector('#modal [data-abldlg]');
  if (!caja) return false;
  caja.innerHTML = ablCuerpo();
  traducirDialogo && traducirDialogo(caja);
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.sec; ABL.sec = ABL.sec === k ? null : k; ablPintar(); });
  const q = s => caja.querySelector(s);
  if (q('[data-abldesc]')) q('[data-abldesc]').onclick = () => {
    const t = ablInstalador();
    if (!t) return;
    if (ABL_SO === 'windows') dl(new Blob(['\uFEFF' + t], { type: 'text/plain' }), 'instalar-ableton.ps1');
    else dl(new Blob([t], { type: 'application/x-sh' }), ABL_FUERA ? 'instalar-ableton.sh' : 'instalar-ableton.command');
  };
  const copiar = t => { try { navigator.clipboard.writeText(t); toast(T('Copiado')); } catch (er) { globalThis.calla?.(er) } };
  if (q('[data-ablcopiar]')) q('[data-ablcopiar]').onclick = () => copiar(ABL_ORDEN);
  if (q('[data-ablcopiar2]')) q('[data-ablcopiar2]').onclick = () => copiar(ABL_QUITAR);
  if (q('[data-ablolvidar]')) q('[data-ablolvidar]').onclick = () => { ablOlvidar(); toast(laiTL('DAWning ha olvidado Ableton para Mac')); ablPintar(); };
  return true;
}
function ablDialogo(sec) {
  if (sec) ABL.sec = sec;
  modal(laiTL('Ableton para Mac'), '<div data-abldlg></div>', []);
  ablPintar();
  let firma = '';
  const mira = async () => {
    if (!document.querySelector('#modal [data-abldlg]') || !$('#veil').classList.contains('on')) return;
    await ablConectar(800);
    const f = JSON.stringify(ABL.est);
    if (f !== firma) { firma = f; if (ABL.est && ABL.sec === 'instalar' && f !== 'null') ABL.sec = 'estado'; ablPintar(); }
    setTimeout(mira, 2000);
  };
  mira();
}

})(); // ── fin de los nombres propios
