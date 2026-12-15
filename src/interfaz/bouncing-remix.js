/* ============================================================================
   ==== BOUNCING REMIX ====
   Archivo ▸ Exportar ▸ Bouncing Remix…: el tema en un solo .html que se abre
   en cualquier navegador, sin nada de fuera, con sus PARTES (los stems: las
   pistas que suman al máster; un grupo, entero) en MP3 o FLAC y una versión
   de BouncingGrooves hecha para remezclarlo. Nació como «Disco abierto»
   (12-dic-2026, un reproductor pequeño con la mezcla y sus partes); el
   13-dic-2026 Lord Labsubs lo convirtió en esto.

   QUÉ LLEVA. Las partes, las SECCIONES (los marcadores, en pulsos desde el
   principio del tema), el tempo, el compás y lo que el códec retrasa el audio
   (`retraso`, medido aquí: el MP3 de lamejs no escribe la etiqueta que lo
   dice y el navegador lo deja delante, ~25 ms que se oirían contra los
   ritmos). No lleva la mezcla: lo que suena es la suma de las partes, que sin
   tocar nada es el tema (los stems salen antes de la cadena del máster; el
   limitador suave de BouncingGrooves hace de red).

   EL REPRODUCTOR. Está en `_remix/bouncingremix.html` y viaja comprimido en
   el bloque `bremix` (gzip + base64; lo rehace `_parches/_bremix_bloque.py`).
   `bremixPagina()` lo descomprime una vez y `discoHTML()` le mete los datos
   delante de todo, en `#remix-datos`. Allí: el guion (secciones que se
   ordenan, duplican y quitan, con su fundido en cada junta), una columna por
   parte y por ritmo con una casilla por sección, y los ocho canales de
   BouncingGrooves como ritmos. Ver su banner BOUNCING REMIX.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { exportarDiscoDialogo, discoDatos, discoHTML, midiSeccionAbierta, midiAcordeonPoner });
Object.defineProperties(globalThis, { MIDI_ACORDEON: { get: () => MIDI_ACORDEON, set: v => { MIDI_ACORDEON = v; }, enumerable: true, configurable: true }, MIDI_SUBS: { get: () => MIDI_SUBS, enumerable: true, configurable: true } });
const DISCO_LIC = [
  ['todos', 'Todos los derechos reservados', ''],
  ['by', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ['by-sa', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['by-nc', 'CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/'],
  ['by-nc-sa', 'CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/']
];
const DISCO_AJ = (() => { try { return JSON.parse(localStorage.getItem('dawning.disco') || '{}'); } catch (e) { return {}; } })();
/* Las partes que pueden ser stem: las que suman al máster. */
const discoCandidatas = () => P.tracks.filter(t => t.dest == null);
/* Lo que ocupará, más o menos: el base64 suma un tercio, y el reproductor
   (BouncingGrooves) unos 750 kB. */
function discoTamano(seg, n, fmt) {
  const bps = fmt === 'flac' ? 700000 : fmt === 'mp3-320' ? 320000 : 192000;
  return seg * n * bps / 8 * 4 / 3 + 750000;
}
const discoMB = b => (b / 1048576).toLocaleString(IDIOMA_LOC(), { maximumFractionDigits: b < 1048576 * 10 ? 1 : 0 }) + ' MB';

function exportarDiscoDialogo() {
  if (EXPORTANDO) { toast(T('Ya hay una exportación en marcha')); return; }
  const rg = rangoExport('todo'), seg = tempoB2S(rg.b) - tempoB2S(rg.a) + 2;
  const cand = discoCandidatas();
  if (!cand.length) { toast(T('No hay pistas que exportar')); return; }
  const fmt0 = DISCO_AJ.fmt || 'mp3-192';
  const m = modal('Bouncing Remix', `
    <div class="note-box">${T('Un solo archivo .html con las partes del tema dentro de BouncingGrooves. Quien lo abra, en cualquier navegador, puede reordenar las secciones, duplicarlas o quitarlas, añadir ritmos encima y procesar cada parte con sus efectos, siempre a compás, y guardar su remezcla en WAV.')}</div>
    <div class="frow"><label for="dscTit">${T('Título')}</label><input class="num" id="dscTit" style="width:300px;text-align:left" maxlength="80" translate="no"></div>
    <div class="frow"><label for="dscAut">${T('Autor')}</label><input class="num" id="dscAut" style="width:300px;text-align:left" maxlength="80" translate="no"></div>
    <div class="frow"><label for="dscLic">${T('Licencia')}</label><select class="num" id="dscLic" style="width:300px">${DISCO_LIC.map(([k, n]) => `<option value="${k}"${(DISCO_AJ.lic || 'todos') === k ? ' selected' : ''}>${T(n)}</option>`).join('')}</select></div>
    <div class="frow"><label for="dscFmt">${T('Formato')}</label><select class="num" id="dscFmt" style="width:300px">
      <option value="mp3-192"${fmt0 === 'mp3-192' ? ' selected' : ''}>MP3 192 kbps</option>
      <option value="mp3-320"${fmt0 === 'mp3-320' ? ' selected' : ''}>MP3 320 kbps</option>
      <option value="flac"${fmt0 === 'flac' ? ' selected' : ''}>FLAC 16 bits</option></select></div>
    <div class="frow" style="align-items:flex-start"><label>${T('Partes')}</label><div id="dscPartes" style="display:flex;flex-direction:column;gap:3px;max-height:220px;overflow:auto;width:300px">
      ${cand.map((t, i) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-i="${i}"${t.mute ? '' : ' checked'}><span translate="no"></span></label>`).join('')}</div></div>
    <div class="note-box" id="dscPeso"></div>
    <div class="note-box">${T('Las secciones salen de los marcadores: sin marcadores, el tema es una sola sección. Los grupos van enteros, como una parte. Lo que lleva compresión lateral sale ya comprimido: bajar la parte que la dispara no quita el bombeo de las demás.')}</div>
  `, [['Exportar', async mm => {
    const op = {
      titulo: mm.querySelector('#dscTit').value.trim() || P.name || T('Sin título'),
      autor: mm.querySelector('#dscAut').value.trim(),
      lic: mm.querySelector('#dscLic').value, fmt: mm.querySelector('#dscFmt').value,
      pistas: [...mm.querySelectorAll('#dscPartes input')].filter(x => x.checked).map(x => cand[+x.dataset.i])
    };
    if (!op.pistas.length) { toast(T('Elige al menos una parte')); return; }
    Object.assign(DISCO_AJ, { autor: op.autor, lic: op.lic, fmt: op.fmt });
    try { localStorage.setItem('dawning.disco', JSON.stringify(DISCO_AJ)); } catch (e) { globalThis.calla?.(e) }
    /* Dónde se guarda, ANTES de renderizar: con el gesto de este clic, que
       después de un render largo ya no valdría. Cancelar deja el diálogo. */
    if (window.showSaveFilePicker) {
      try {
        op.h = await expHojaCentrada(() => window.showSaveFilePicker({ id: EXP_ID, suggestedName: (presetArchivo(op.titulo) || 'remix') + '.html',
          types: [{ description: 'Bouncing Remix', accept: { 'text/html': ['.html'] } }] }));
      } catch (e) { if (e && e.name === 'AbortError') return; op.h = null; }
    }
    closeModal();
    await discoExportar(op);
  }]]);
  /* Los valores, después: `modal` traduce su texto, y un nombre no se traduce. */
  m.querySelector('#dscTit').value = P.name && P.name !== 'Sin título' ? P.name : '';
  m.querySelector('#dscAut').value = DISCO_AJ.autor || '';
  m.querySelectorAll('#dscPartes span').forEach((s, i) => { s.textContent = cand[i].name; });
  const peso = () => {
    const n = m.querySelectorAll('#dscPartes input:checked').length;
    m.querySelector('#dscPeso').textContent = T('{n} partes · {d} · unos {x}').replace('{n}', n).replace('{d}', fmtDur(seg)).replace('{x}', discoMB(discoTamano(seg, n, m.querySelector('#dscFmt').value)));
  };
  m.querySelectorAll('#dscPartes input, #dscFmt').forEach(x => x.addEventListener('change', peso));
  peso();
}
const fmtDur = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

const discoB64 = blob => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1] || '');
  r.onerror = () => mal(r.error);
  r.readAsDataURL(blob);
});
/* Un render, a MP3 o FLAC, en base64. */
async function discoCodificar(r, fmt, onProg) {
  const chans = [r.getChannelData(0), r.numberOfChannels > 1 ? r.getChannelData(1) : r.getChannelData(0)];
  const tr = fmt === 'flac' ? await codificarFLAC(chans, r.sampleRate, 16, true, onProg || null, () => EXP_CANCELAR)
    : await codificarMP3(chans, r.sampleRate, fmt === 'mp3-320' ? 320 : 192, onProg || null, () => EXP_CANCELAR);
  if (!tr) return null;
  return discoB64(new Blob(tr));
}
/* Un pico cada 50 ms, de 0 a 255. */
function discoPicos(r) {
  const paso = Math.round(r.sampleRate * 0.05), n = Math.ceil(r.length / paso), out = new Uint8Array(n);
  const a = r.getChannelData(0), b = r.numberOfChannels > 1 ? r.getChannelData(1) : a;
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let j = i * paso, f = Math.min(r.length, j + paso); j < f; j++) { const v = Math.max(Math.abs(a[j]), Math.abs(b[j])); if (v > m) m = v; }
    out[i] = Math.min(255, Math.round(Math.sqrt(Math.min(1, m)) * 255));
  }
  let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(out[i]);
  return btoa(s);
}
/* Cuánto retrasa el códec una parte: la lectura del MP3 contra el render del
   que salió, por correlación en el medio segundo con más energía del primer
   minuto. En segundos; positivo, el audio decodificado llega tarde. */
async function discoRetraso(r, b64) {
  try {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const dec = await new OfflineAudioContext(1, 1, r.sampleRate).decodeAudioData(u.buffer);
    const a = r.getChannelData(0), b = dec.getChannelData(0), sr = r.sampleRate;
    const W = Math.round(sr / 2), MAX = 4096, n = Math.min(a.length, b.length, sr * 60) - W - MAX;
    if (n <= 0) return 0;
    let mejor = 0, e0 = -1;
    for (let i = 0; i < n; i += W) { let e = 0; for (let j = i; j < i + W; j += 4) e += a[j] * a[j]; if (e > e0) { e0 = e; mejor = i; } }
    if (e0 <= 1e-6) return 0;
    let lag = 0, cm = -Infinity;
    for (let d = 0; d <= MAX; d++) {
      let c = 0;
      for (let j = mejor; j < mejor + W; j += 2) c += a[j] * b[j + d];
      if (c > cm) { cm = c; lag = d; }
    }
    return lag / sr;
  } catch (e) { console.warn('[Bouncing Remix] retraso', e); return 0; }
}
/* Los datos del disco (sin el reproductor). `prog(f, texto)` cuenta cómo va.
   (13-dic-2026) Como Exportar mezcla: cada fase —renderizar, convertir a
   44,1 kHz, codificar— con su barra, su porcentaje y lo que queda, y el paso
   delante (2/5). */
async function discoDatos(op, prog) {
  const rg = rangoExport('todo'), sr = 44100, cola = 2;
  const s0 = tempoB2S(rg.a);
  const pasos = op.pistas.length;
  const fase = (k, txt) => { const q = expQueda(); return f => { if (prog) prog(f, `${k + 1}/${pasos} · ${txt}… ${Math.round(f * 100)} %${q(f)}`); }; };
  const ren = async (t, k) => {
    const nom = t ? t.name : T('mezcla');
    const pR = fase(k, T('Renderizando') + ' ' + nom); let pC = null;
    pR(0);
    return renderRangoA(sr, false, rg.a, rg.b, cola, t, pR, () => EXP_CANCELAR,
      f => { if (!pC) pC = fase(k, T('Convirtiendo a {sr} Hz').replace('{sr}', sr) + ' · ' + nom); pC(f); });
  };
  const cod = (r, k, t) => discoCodificar(r, op.fmt, fase(k, T('Codificando') + ' ' + (t ? t.name : T('mezcla'))));
  const d = {
    v: 2, titulo: op.titulo, autor: op.autor || '', lic: op.lic, fmt: op.fmt === 'flac' ? 'flac' : 'mp3',
    dur: tempoB2S(rg.b) - s0, bpm: Math.round(tempoEn(rg.a) * 100) / 100, compas: P.sigN || 4,
    fin: rg.b - rg.a, retraso: 0, fecha: new Date().toISOString().slice(0, 10),
    secs: (P.marcas || []).filter(m => m.b >= rg.a && m.b < rg.b).sort((a, b) => a.b - b.b)
      .map(m => ({ b: Math.round((m.b - rg.a) * 1000) / 1000, s: Math.round((tempoB2S(m.b) - s0) * 1000) / 1000, n: m.n || '' })),
    partes: []
  };
  for (let k = 0; k < op.pistas.length; k++) {
    const t = op.pistas[k];
    const r = await ren(t, k);
    if (!r || EXP_CANCELAR) return null;
    const a = await cod(r, k, t);
    if (!a) return null;
    if (k === 0 && d.fmt === 'mp3') d.retraso = Math.round(await discoRetraso(r, a) * 1e6) / 1e6;
    d.partes.push({ n: t.name, col: colPista(t.color || TRACK_COLORS[k % TRACK_COLORS.length]), a });
  }
  return d;
}
async function discoExportar(op) {
  EXPORTANDO = true; EXP_CANCELAR = false;
  const av = document.createElement('div');
  av.className = 'diatarjeta discoprog'; av.setAttribute('role', 'status');
  av.innerHTML = '<p class="dpt"></p><div class="dpb"><i></i></div><div class="bitfila"><button type="button" class="pill">' + bitEsc(T('Cancelar')) + '</button></div>';
  document.body.appendChild(av);
  av.querySelector('button').onclick = () => { EXP_CANCELAR = true; av.querySelector('.dpt').textContent = T('Cancelando…'); av.querySelector('button').disabled = true; };
  const prog = (f, txt) => { if (EXP_CANCELAR) return; av.querySelector('.dpt').textContent = txt; av.querySelector('.dpb i').style.width = Math.round(f * 100) + '%'; };
  try {
    const d = await discoDatos(op, prog);
    if (!d) { toast(T('Exportación cancelada')); return; }
    const html = await discoHTML(d);
    const blob = new Blob([html], { type: 'text/html' });
    if (op.h) { const w = await op.h.createWritable(); await w.write(blob); await w.close(); }
    else dl(blob, (presetArchivo(d.titulo) || 'remix') + '.html');
    toast(T('Bouncing Remix listo: {x}').replace('{x}', discoMB(html.length)), 6000);
  } catch (e) {
    if (EXP_CANCELAR) toast(T('Exportación cancelada'));
    else { console.error(e); toast(T('No se pudo exportar: ') + (e.message || e), 8000); }
  } finally { EXPORTANDO = false; av.remove(); }
}

/* ---------------------------------------------------------------- el reproductor
   BouncingGrooves para remezclar, del bloque `bremix`: gzip en base64 dentro
   de un comentario (el portero de sintaxis lo lee como JavaScript). Se
   descomprime una vez por sesión. */
let BREMIX_HTML = null;
async function bremixPagina() {
  if (BREMIX_HTML) return BREMIX_HTML;
  const t = document.getElementById('bremix').textContent.replace(/^\s*\/\*/, '').replace(/\*\/\s*$/, '').replace(/\s+/g, '');
  const bin = atob(t), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const flujo = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  BREMIX_HTML = await new Response(flujo).text();
  return BREMIX_HTML;
}
async function discoHTML(d) {
  const lic = DISCO_LIC.find(x => x[0] === d.lic) || DISCO_LIC[0];
  d.licN = T(lic[1]); d.licU = lic[2];
  const datos = JSON.stringify(d).replace(/</g, '\\u003c');
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const pag = await bremixPagina();
  const tit = '<title>' + esc(d.titulo) + (d.autor ? ' · ' + esc(d.autor) : '') + ' · Bouncing Remix</title><meta name="generator" content="DAWning">';
  return pag.replace(/<title>[^<]*<\/title>/, () => tit)
    .replace('<body>', () => '<body>\n<script type="application/json" id="remix-datos">' + datos + '<\/script>');
}
/* BOUNCING REMIX: sus textos (el módulo va antes que los diccionarios). El
   nombre es propio y no se traduce. */
(() => {
  const t = {
    'Un solo archivo .html con las partes del tema dentro de BouncingGrooves. Quien lo abra, en cualquier navegador, puede reordenar las secciones, duplicarlas o quitarlas, añadir ritmos encima y procesar cada parte con sus efectos, siempre a compás, y guardar su remezcla en WAV.':
      ['A single .html file with the song’s parts inside BouncingGrooves. Whoever opens it, in any browser, can reorder the sections, duplicate or remove them, add rhythms on top and process each part with its effects, always in time, and save their remix as a WAV.',
        'Un sol fitxer .html amb les parts del tema dins de BouncingGrooves. Qui l’obri, en qualsevol navegador, pot reordenar les seccions, duplicar-les o treure-les, afegir-hi ritmes a sobre i processar cada part amb els seus efectes, sempre a compàs, i desar la seva remescla en WAV.'],
    'Las secciones salen de los marcadores: sin marcadores, el tema es una sola sección. Los grupos van enteros, como una parte. Lo que lleva compresión lateral sale ya comprimido: bajar la parte que la dispara no quita el bombeo de las demás.':
      ['The sections come from the markers: with no markers, the song is a single section. Groups go whole, as one part. Anything with sidechain compression comes out already compressed: lowering the part that triggers it does not remove the pumping from the others.',
        'Les seccions surten dels marcadors: sense marcadors, el tema és una sola secció. Els grups van sencers, com una part. El que porta compressió lateral surt ja comprimit: baixar la part que la dispara no treu el bombeig de les altres.'],
    'Título': ['Title', 'Títol'],
    'Autor': ['Artist', 'Autor'],
    'Licencia': ['Licence', 'Llicència'],
    'Partes': ['Parts', 'Parts'],
    'Todos los derechos reservados': ['All rights reserved', 'Tots els drets reservats'],
    '{n} partes · {d} · unos {x}': ['{n} parts · {d} · about {x}', '{n} parts · {d} · uns {x}'],
    'Elige al menos una parte': ['Pick at least one part', 'Tria almenys una part'],
    'No hay pistas que exportar': ['There are no tracks to export', 'No hi ha pistes per exportar'],
    'Renderizando la mezcla': ['Rendering the mix', 'Renderitzant la mescla'],
    'Exportación cancelada': ['Export cancelled', 'Exportació cancel·lada'],
    'Bouncing Remix listo: {x}': ['Bouncing Remix ready: {x}', 'Bouncing Remix a punt: {x}'],
    'Bouncing Remix…': ['Bouncing Remix…', 'Bouncing Remix…'],
    'No se pudo exportar: ': ['Could not export: ', 'No s’ha pogut exportar: ']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* PROYECTO Y PISTAS POR DEFECTO · su inglés y su catalán */
(() => {
  const t = {
    'Guardar como proyecto por defecto…': ['Save as default project…', 'Desar com a projecte per defecte…'],
    'Guardar como proyecto por defecto': ['Save as default project', 'Desar com a projecte per defecte'],
    'Volver al proyecto por defecto de fábrica': ['Back to the factory default project', 'Tornar al projecte per defecte de fàbrica'],
    'Guardar como pista de audio por defecto': ['Save as default audio track', "Desar com a pista d'àudio per defecte"],
    'Guardar como pista MIDI por defecto': ['Save as default MIDI track', 'Desar com a pista MIDI per defecte'],
    'Volver a la pista de audio de fábrica': ['Back to the factory audio track', "Tornar a la pista d'àudio de fàbrica"],
    'Volver a la pista MIDI de fábrica': ['Back to the factory MIDI track', 'Tornar a la pista MIDI de fàbrica'],
    'DAWning se abrirá con este proyecto, y Proyecto nuevo… también lo dará.': ['DAWning will open with this project, and New project… will give it too.', "DAWning s'obrirà amb aquest projecte, i Projecte nou… també el donarà."],
    'Se guarda en «Por defecto», dentro de la carpeta de DAWning.': ['It is saved in «Por defecto», inside the DAWning folder.', 'Es desa a «Por defecto», dins de la carpeta de DAWning.'],
    'Se guarda en «Canales», dentro de la carpeta de DAWning.': ['It is saved in «Canales», inside the DAWning folder.', 'Es desa a «Canales», dins de la carpeta de DAWning.'],
    'Al guardar, DAWning te pedirá permiso para volver a abrir su carpeta.': ['When saving, DAWning will ask for permission to reopen its folder.', 'En desar, DAWning et demanarà permís per tornar a obrir la seva carpeta.'],
    'Al guardar, elige dónde crear la carpeta de DAWning.': ['When saving, choose where to create the DAWning folder.', 'En desar, tria on crear la carpeta de DAWning.'],
    'Este navegador no deja elegir carpetas: se guarda dentro del navegador, en este ordenador.': ['This browser does not let you choose folders: it is saved inside the browser, on this computer.', 'Aquest navegador no deixa triar carpetes: es desa dins del navegador, en aquest ordinador.'],
    'Los presets de canal necesitan la carpeta de DAWning, y este navegador no deja elegir carpetas.': ['Channel presets need the DAWning folder, and this browser does not let you choose folders.', 'Els presets de canal necessiten la carpeta de DAWning, i aquest navegador no deixa triar carpetes.'],
    'Proyecto por defecto guardado': ['Default project saved', 'Projecte per defecte desat'],
    'Proyecto por defecto guardado sólo en este navegador': ['Default project saved only in this browser', 'Projecte per defecte desat només en aquest navegador'],
    'No se pudo guardar el proyecto por defecto': ['Could not save the default project', "No s'ha pogut desar el projecte per defecte"],
    'No se pudo abrir el proyecto por defecto: ': ['Could not open the default project: ', "No s'ha pogut obrir el projecte per defecte: "],
    'Vuelve el proyecto por defecto de fábrica': ['The factory default project is back', 'Torna el projecte per defecte de fàbrica'],
    'Pista de audio por defecto guardada': ['Default audio track saved', "Pista d'àudio per defecte desada"],
    'Pista MIDI por defecto guardada': ['Default MIDI track saved', 'Pista MIDI per defecte desada'],
    'Pista de audio por defecto guardada sólo en este navegador': ['Default audio track saved only in this browser', "Pista d'àudio per defecte desada només en aquest navegador"],
    'Pista MIDI por defecto guardada sólo en este navegador': ['Default MIDI track saved only in this browser', 'Pista MIDI per defecte desada només en aquest navegador'],
    'No se pudo guardar la pista por defecto': ['Could not save the default track', "No s'ha pogut desar la pista per defecte"],
    'Vuelve la pista de audio de fábrica': ['The factory audio track is back', "Torna la pista d'àudio de fàbrica"],
    'Vuelve la pista MIDI de fábrica': ['The factory MIDI track is back', 'Torna la pista MIDI de fàbrica'],
    'No se pudo guardar en la carpeta de DAWning: ': ['Could not save in the DAWning folder: ', "No s'ha pogut desar a la carpeta de DAWning: "],
    'Presets de canal…': ['Channel presets…', 'Presets de canal…'],
    'Presets de canal': ['Channel presets', 'Presets de canal'],
    'Guardar como preset de canal…': ['Save as channel preset…', 'Desar com a preset de canal…'],
    'Guardar como preset de canal': ['Save as channel preset', 'Desar com a preset de canal'],
    'Guardar este canal como preset…': ['Save this channel as a preset…', 'Desar aquest canal com a preset…'],
    'Cada preset cambia los dispositivos de la pista y deja sus clips. Puedes probar varios mientras suena: ⌘Z deshace cada uno.': ["Each preset changes the track's devices and leaves its clips. You can try several while it plays: ⌘Z undoes each one.", 'Cada preset canvia els dispositius de la pista i en deixa els clips. En pots provar diversos mentre sona: ⌘Z desfà cadascun.'],
    'MIS PRESETS': ['MY PRESETS', 'ELS MEUS PRESETS'],
    'Leyendo…': ['Reading…', 'Llegint…'],
    'Todavía no hay ninguno': ['None yet', "Encara no n'hi ha cap"],
    'Tus presets de canal van en «Canales», dentro de la carpeta de DAWning.': ['Your channel presets go in «Canales», inside the DAWning folder.', 'Els teus presets de canal van a «Canales», dins de la carpeta de DAWning.'],
    'Volver a abrir la carpeta de DAWning…': ['Reopen the DAWning folder…', 'Tornar a obrir la carpeta de DAWning…'],
    'Preset de canal: {x}': ['Channel preset: {x}', 'Preset de canal: {x}'],
    'La pista ya no existe': ['The track no longer exists', 'La pista ja no existeix'],
    'Guarda el instrumento, los efectos MIDI, los efectos, el volumen y el paneo de la pista.': ["It saves the track's instrument, MIDI effects, effects, volume and pan.", "Desa l'instrument, els efectes MIDI, els efectes, el volum i el panorama de la pista."],
    'Guarda los efectos, el volumen y el paneo de la pista.': ["It saves the track's effects, volume and pan.", 'Desa els efectes, el volum i el panorama de la pista.'],
    'Ponle un nombre al preset': ['Give the preset a name', 'Posa-li un nom al preset'],
    'Sin la carpeta de DAWning no se puede guardar el preset.': ['Without the DAWning folder the preset cannot be saved.', 'Sense la carpeta de DAWning no es pot desar el preset.'],
    'Preset de canal guardado: {x}': ['Channel preset saved: {x}', 'Preset de canal desat: {x}'],
    'No se pudo guardar el preset: ': ['Could not save the preset: ', "No s'ha pogut desar el preset: "],
    'Ese preset ya existe': ['That preset already exists', 'Aquest preset ja existeix'],
    'Ya tienes un preset de canal «{x}». ¿Lo sustituyes?': ['You already have a channel preset «{x}». Replace it?', 'Ja tens un preset de canal «{x}». El substitueixes?'],
    'Sustituirlo': ['Replace it', 'Substituir-lo'],
    'Canal de audio': ['Audio channel', "Canal d'àudio"],
    'Canal MIDI': ['MIDI channel', 'Canal MIDI'],
    'Presets de canal: la pista entera, con sus dispositivos y su nivel': ['Channel presets: the whole track, with its devices and its level', 'Presets de canal: la pista sencera, amb els seus dispositius i el seu nivell'],
    'Suelta sobre una pista MIDI para ponerlo, o debajo de la última pista para crear una': ['Drop it on a MIDI track to put it on, or below the last track to create one', "Deixa'l anar sobre una pista MIDI per posar-lo, o sota l'última pista per crear-ne una"],
    'Suelta sobre una pista de audio para ponerlo, o debajo de la última pista para crear una': ['Drop it on an audio track to put it on, or below the last track to create one', "Deixa'l anar sobre una pista d'àudio per posar-lo, o sota l'última pista per crear-ne una"],
    'Los presets de canal van en pistas de audio o MIDI': ['Channel presets go on audio or MIDI tracks', "Els presets de canal van a pistes d'àudio o MIDI"],
    'Un preset de canal MIDI va en una pista MIDI, o debajo de la última pista para crear una': ['A MIDI channel preset goes on a MIDI track, or below the last track to create one', "Un preset de canal MIDI va en una pista MIDI, o sota l'última pista per crear-ne una"],
    'Un preset de canal de audio va en una pista de audio, o debajo de la última pista para crear una': ['An audio channel preset goes on an audio track, or below the last track to create one', "Un preset de canal d'àudio va en una pista d'àudio, o sota l'última pista per crear-ne una"],
    'Este preset no se puede leer': ['This preset cannot be read', 'Aquest preset no es pot llegir']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();

let MIDI_ACORDEON = 'salidas';
/* Los bloques de dentro de Superficies de Control (20-nov-2026). Abrir uno es
   abrir también la sección; cerrarlo deja la sección abierta, y cerrar la
   sección cierra el bloque que hubiera. Un solo estado para los dos niveles:
   no puede quedar abierto un bloque de una sección cerrada. */
const MIDI_SUBS = ['mcu', 'c1f', 'lcx', 'osd', 'touchdawn', 'push', 'launchpad'];
function midiSeccionAbierta(id) {
  return MIDI_ACORDEON === id || (id === 'superficie' && MIDI_SUBS.includes(MIDI_ACORDEON));
}
function midiAcordeonPoner(id) {
  if (MIDI_SUBS.includes(id)) MIDI_ACORDEON = MIDI_ACORDEON === id ? 'superficie' : id;
  else MIDI_ACORDEON = midiSeccionAbierta(id) ? null : id;
  const btn = MENU_ABIERTO;
  if (!btn || btn.dataset.m !== 'midi') return;
  const conTeclado = TECLA_T > PUNTERO_T;
  cerrarSub();
  menuBajo(btn, MENUS.midi());
  if (conTeclado) {
    const h = $('#ctx').querySelector('[data-ac="' + id + '"]');
    if (h) h.focus({ preventScroll: true });
  }
}
})(); // ── fin de los nombres propios
