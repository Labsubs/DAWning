/* ============================ PROYECTO: GUARDAR / ABRIR / EXPORTAR ============================ */
/* ============================================================================
   Guardado con recolección de audio
   Dos formas, como en cualquier DAW serio:
     · Carpeta de proyecto → proyecto.dawning + Samples/  (editable, abrible
       desde otros programas, y los audios siguen siendo archivos sueltos)
     · Paquete .dawnpack   → un único archivo (es un ZIP real: renómbralo a
       .zip y tienes tus audios dentro)
   ========================================================================== */
let PROJDIR = null;
/* El paquete donde vive el proyecto: el que se abrió con su asa —el diálogo,
   Abrir recientes o soltarlo— o el último que se guardó. ⌘S escribe encima de
   él sin preguntar, como en la carpeta; la carpeta, si la hay, manda —un
   paquete guardado desde un proyecto en carpeta es una copia—. Sin asa (el
   <input> de los navegadores sin el API) no hay sitio. Lo sueltan los mismos
   que sueltan PROJDIR: abrir otra cosa, importar y Proyecto nuevo. */
let PROJPACK = null;

/* ⌘S, el botón SAVE de la Superficie de Control y el del Push: donde vive el
   proyecto —la carpeta, si no el paquete, si no el .dawning suelto— o, si no
   vive en ningún sitio, nombre y ubicación (GUARDAR UN PROYECTO NUEVO).
   El .dawning suelto caía en el diálogo Archivo: abierto con su asa, ⌘S no
   lo escribía encima y volvía a preguntar qué formato (12-dic-2026). Devuelve
   la promesa del guardado: ⌘N la espera antes de descartar nada. */
function guardarDondeEsta() {
  if (PROJDIR) return saveAsFolder(null);
  if (PROJPACK) return savePack(null, true);
  if (PROJH) return saveProject(false);
  return guardarNuevo();
}

/* ============================================================================
   GUARDAR UN PROYECTO NUEVO Y PROYECTO NUEVO (⌘S y ⌘N, 12-dic-2026)
   Lo que se pidió: ⌘S en un proyecto que no vive en ningún sitio pide nombre y
   ubicación y crea su carpeta; en uno abierto, guarda encima en su formato
   (guardarDondeEsta). Y ⌘N, que no existía: sólo Archivo ▸ Proyecto nuevo…,
   con un confirm() que preguntaba SIEMPRE, hubiera cambios o no, y que no
   ofrecía guardar antes.

   · ⌘S sin sitio abría el diálogo Archivo entero —abrir, paquete, .dawning,
     calidad—, que es para elegir formato y no para guardar. Ahora un diálogo
     con el nombre y «Elegir ubicación…»: el selector de carpetas, que arranca
     en la carpeta de DAWning ▸ Proyectos si la hay, y dentro «Nombre Project»
     con proyecto.dawning y Samples/. Los otros formatos, en «Más opciones…».
     De paso, el clic en «Elegir ubicación…» es el gesto que el selector exige:
     el SAVE del Push o de la Superficie llegaban sin él y no abría nada.
   · ⌘N pregunta sólo si hay cambios (MOD): Guardar / No guardar / Cancelar.
     Guardar es ⌘S; si no queda guardado —cancelado, o falló—, no se descarta.
   · El navegador se queda ⌘N en una pestaña (convenciones · Atajos): ahí llega
     ⌥⌘N, el mismo atajo con ⌥. En DAWning para Mac y en DAWning.app, que son
     ventana de aplicación, llega ⌘N.
   ========================================================================== */
/* Un diálogo con varios botones, como promesa: el índice del elegido, o -1 si
   se cierra (Cerrar, Esc o clic fuera). `principal` es el del ⏎. */
function elegirEntre(titulo, html, botones, principal) {
  return new Promise(res => {
    let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; closeModal(); res(v); };
    const m = modal(escHtml(T(titulo)), html, botones.map((b, i) => [b, () => fin(i), i === principal]));
    m.querySelector('[data-x]').onclick = () => fin(-1);
    const bs = m.querySelectorAll('.foot button');
    if (bs[principal]) try { bs[principal].focus(); } catch (e) { globalThis.calla?.(e) }
    const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(-1); else setTimeout(vigilar, 250); };
    setTimeout(vigilar, 250);
  });
}
/* ⌘S sin sitio. true si quedó guardado. */
function guardarNuevo() {
  if (!window.showDirectoryPicker) { filesModal(); return Promise.resolve(false); }
  return new Promise(res => {
    let hecho = false, inp = null;
    const fin = v => { if (hecho) return; hecho = true; res(v); };
    const elegir = async () => {
      const n = inp.value.trim();
      if (!n) { toast(T('Ponle un nombre al proyecto')); try { inp.focus(); } catch (e) { globalThis.calla?.(e) } return; }
      P.name = n; pintarModificado();
      hecho = true; closeModal();
      await saveAsFolder(null);
      res(!MOD && !!PROJDIR);
    };
    const m = modal(T('Guardar proyecto'), `
      <div class="frow"><label>${T('Nombre del proyecto')}</label><input class="num" id="gnNom" type="text" spellcheck="false" style="width:240px"></div>
      <div class="note-box">${T('Se crea una carpeta con el nombre del proyecto y, dentro, el proyecto y una carpeta Samples con su audio. Elige dónde ponerla.')}</div>`, [
      ['Más opciones…', () => { hecho = true; closeModal(); res(false); filesModal(); }],
      ['Elegir ubicación…', elegir, true]
    ]);
    inp = m.querySelector('#gnNom');
    inp.value = P.name && P.name !== 'Sin título' ? P.name : '';
    try { inp.focus(); inp.select(); } catch (e) { globalThis.calla?.(e) }
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); elegir(); } };
    m.querySelector('[data-x]').onclick = () => { closeModal(); fin(false); };
    const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(false); else setTimeout(vigilar, 250); };
    setTimeout(vigilar, 250);
  });
}
/* ⌘N y Archivo ▸ Proyecto nuevo…. true si hay proyecto nuevo. */
async function proyectoNuevo() {
  if (MOD) {
    const nom = P.name && P.name !== 'Sin título' ? P.name : T('Sin título');
    const r = await elegirEntre('Proyecto nuevo',
      `<p>${escHtml(T('¿Guardar los cambios de «{x}»?').replace('{x}', nom))}</p><div class="note-box">${T('Si no los guardas, se pierden.')}</div>`,
      ['Cancelar', 'No guardar', 'Guardar'], 2);
    if (r <= 0) return false;
    if (r === 2) { try { await guardarDondeEsta(); } catch (e) { globalThis.calla?.(e) } if (MOD) return false; }
  }
  if (PDEF.proj) return plantillaAbrir(pdefProyecto(), null, { sinPreguntar: true, aviso: 'Proyecto nuevo', fallo: 'No se pudo abrir el proyecto por defecto: ' });   // PROYECTO Y PISTAS POR DEFECTO
  stop(); P = newProject(); E.P = P; E.lz.clear(); E.lzTempos = []; V.lzSel = null; tempoInvalidar(); E.rebuild(); H.reset(); bitNuevo();
  PROJDIR = null; PROJH = null; PROJPACK = null;    // ⌘S no puede escribir el proyecto vacío encima del anterior
  NSEL.clear(); setSelection([], null); syncTop(); renderAll();
  marcarGuardado(); toast(T('Proyecto nuevo'));
  return true;
}
/* DAWning para Mac: los clics de su menú Archivo (la carcasa, main.js). Las
   teclas no pasan por aquí —el menú las enseña sin registrarlas—, así que
   nada se hace dos veces. Con un diálogo abierto, como ⌘N: nada. */
try {
  const N = typeof window !== 'undefined' && window.dawningNativo;
  if (N && typeof N.alMenu === 'function') N.alMenu(que => {
    if ($('#veil').classList.contains('on')) return;
    if (DUSK && ['nuevo', 'abrir', 'guardar'].includes(que)) { DK[{ nuevo: 'nuevo', abrir: 'abrirDialogo', guardar: 'guardar' }[que]](); return; }
    if (que === 'nuevo') proyectoNuevo();
    else if (que === 'abrir') filesModal();
    else if (que === 'guardar') guardarDondeEsta();
    else if (que === 'paquete') savePack(null);
    else if (que === 'acerca') ACERCA.abrir();              // DAWning ▸ Acerca de DAWning
  });
} catch (e) { globalThis.calla?.(e) }
/* GUARDAR UN PROYECTO NUEVO · su inglés y su catalán */
Object.assign(EN, {
  'Guardar proyecto': 'Save project',
  'Más opciones…': 'More options…',
  'Elegir ubicación…': 'Choose location…',
  'Se crea una carpeta con el nombre del proyecto y, dentro, el proyecto y una carpeta Samples con su audio. Elige dónde ponerla.': 'A folder named after the project is created, with the project and a Samples folder with its audio inside. Choose where to put it.',
  'Ponle un nombre al proyecto': 'Give the project a name',
  '¿Guardar los cambios de «{x}»?': 'Save the changes to «{x}»?',
  'Si no los guardas, se pierden.': 'If you don\'t save them, they will be lost.',
  'No guardar': 'Don\'t save',
  'Ya hay un proyecto «{x}» en esa carpeta': 'There is already a project «{x}» in that folder',
  'Si lo sustituyes, se escribe encima.': 'If you replace it, it will be overwritten.',
  'Sustituirlo': 'Replace it',
  'Guardar…': 'Save…',
  '<b translate=no>Proyectos</b> — donde DAWning propone guardar tus proyectos.': '<b translate=no>Proyectos</b> — where DAWning suggests saving your projects.'
});
Object.assign(CATALA, {
  'Guardar proyecto': 'Desar el projecte',
  'Más opciones…': 'Més opcions…',
  'Elegir ubicación…': 'Triar la ubicació…',
  'Se crea una carpeta con el nombre del proyecto y, dentro, el proyecto y una carpeta Samples con su audio. Elige dónde ponerla.': 'Es crea una carpeta amb el nom del projecte i, a dins, el projecte i una carpeta Samples amb el seu àudio. Tria on posar-la.',
  'Ponle un nombre al proyecto': 'Posa-li un nom al projecte',
  '¿Guardar los cambios de «{x}»?': 'Vols desar els canvis de «{x}»?',
  'Si no los guardas, se pierden.': 'Si no els deses, es perden.',
  'No guardar': 'No desar',
  'Ya hay un proyecto «{x}» en esa carpeta': 'Ja hi ha un projecte «{x}» en aquesta carpeta',
  'Si lo sustituyes, se escribe encima.': 'Si el substitueixes, s\'hi escriu a sobre.',
  'Sustituirlo': 'Substituir-lo',
  'Guardar…': 'Desar…',
  'Proyecto nuevo': 'Projecte nou',
  '<b translate=no>Proyectos</b> — donde DAWning propone guardar tus proyectos.': '<b translate=no>Proyectos</b> — on DAWning proposa desar els teus projectes.'
});

const safeName = s => (s || 'audio').replace(/[\/\\:*?"<>|\x00-\x1f]/g, '_').slice(0, 120);

/* Qué buffers usa realmente el proyecto (clips y samplers) */
function usedBuffers(todos, sinPasos) {
  const used = new Set();
  P.tracks.forEach(t => {
    if (t.cong && t.cong.bufId) used.add(t.cong.bufId);     // el audio de una congelada (CONGELAR)
    t.clips.concat(lzClips(t)).forEach(c => {
      if (c.bufId) used.add(c.bufId);
      /* Las tomas que no suenan ahora mismo siguen siendo audio del proyecto:
         si no se cuentan aquí, guardar el proyecto las tira y «liberar
         muestras sin usar» las borra. Sólo suena una, pero están todas. */
      if (c.tomas) c.tomas.forEach(tk => { if (tk && tk.bufId) used.add(tk.bufId); });
    });
    if (!t.inst) return;
    if (t.inst.sampleBufId) used.add(t.inst.sampleBufId);
    // muestras propias cargadas en los pads de Drammar
    const pads = t.inst.params && t.inst.params.pads;
    if (pads) Object.keys(pads).forEach(n => {
      const sc = pads[n].src;
      if (sc && sc.k === 'buf' && sc.id) used.add(sc.id);
      // y las capas del pad, que tienen cada una su muestra
      const cp = pads[n].capas;
      if (cp) cp.forEach(l => { const s = l && l.src; if (s && s.k === 'buf' && s.id) used.add(s.id); });
    });
    // las muestras de Romplakt, zona a zona (ver ROMPLAKT)
    const rm = t.inst.type === 'romplakt' && t.inst.params && t.inst.params.rmp;
    if (rm && rm.z) rm.z.forEach(z => { if (z.b) used.add(z.b); });
  });
  /* DUSKING: las canciones de referencia van con el disco. */
  if (P.dusking && P.dusking.refs) P.dusking.refs.forEach(r => used.add(r.bufId));
  if (P.dusking) DK.mezclasGuardadas(P).forEach(id => used.add(id));     // y la mezcla anterior de cada proyecto
  /* La vuelta grabada de cada ExtInsert, en cualquier cadena: sin esto,
     guardar el proyecto la tiraba (ver EXTINSERT). */
  extTodos().forEach(({ d }) => { if (d.params && d.params.grab) used.add(d.params.grab); });
  /* Y las IR propias de cada Vamp, la del BAFLE y la de la SEGUNDA IR (ver
     VAMP · las IR). */
  vampTodos().forEach(({ d }) => { if (d.params) ['irb', 'irb2'].forEach(k => { if (d.params[k]) used.add(d.params[k]); }); });
  /* Y las muestras de los pads de cada DrumXchanger, capas incluidas. */
  dxTodos().forEach(({ d }) => dxMuestras(d).forEach(id => used.add(id)));
  /* BITÁCORA: los audios de pasos pasados, mientras sigan cargados. Un disco
     de DUSKing no la guarda, y los pide sin ellos. */
  if (!sinPasos && BIT && BIT.bufs) BIT.bufs.forEach(id => { if (BUFFERS.has(id)) used.add(id); });
  /* Con `todos`, también los que faltan: los que hay que revincular. */
  return todos ? [...used] : [...used].filter(id => BUFFERS.has(id));
}

/* Tamaño aproximado sin llegar a codificar nada */
function estimateSize(quality) {
  let bytes = 0;
  usedBuffers().forEach(id => {
    const o = ORIG.get(id), bd0 = BUFFERS.get(id);
    if (bd0 && bd0.disco && !o) { bytes += bd0.disco.f.size; return; }     // de la zona: tal cual
    if ((quality === 'orig' || (BUFFERS.get(id) || {}).disco) && o) { bytes += tamOriginal(id); return; }
    const b = BUFFERS.get(id);
    bytes += b.length * b.numberOfChannels * (quality === 'orig' ? 3 : (+quality) / 8) + 44;
  });
  return bytes;
}
const fmtSize = b => b > 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' kB';

/* Prepara los archivos de audio a escribir */
async function collectAssets(quality, sdir) {
  const out = [], taken = new Set();
  /* CLIPS DEL DISCO: los del disco, los primeros (`clipDiscoOrden`), y como
     ARCHIVO, copiado tal cual sea cual sea la calidad: ni se descodifican ni
     se vuelven a codificar. */
  for (const id of await clipDiscoOrden(usedBuffers(), sdir)) {
    const orig = ORIG.get(id), bd = BUFFERS.get(id);
    if (bd && bd.disco && bd.disco.copia) {
      /* Una copia de trabajo (CLIPS DEL DISCO · la zona de trabajo): va su
         ORIGINAL, el comprimido, sea cual sea la calidad; se sigue leyendo de
         la copia. Si el original ya no se puede leer, la copia, en WAV. */
      const ob = await bytesOriginales(id);
      if (ob) {
        const b0 = safeName((orig && orig.name) || BUFNAMES.get(id) || 'audio');
        let n = b0, k = 2;
        while (taken.has(n)) n = b0.replace(/(\.[^.]+)$/, '_' + (k++) + '$1');
        taken.add(n);
        out.push({ id, name: n, bytes: ob, copia: true });
        continue;
      }
      bd.disco.copia = null;
      if (orig) orig.name = String(orig.name || BUFNAMES.get(id) || 'audio').replace(/\.[^.]+$/, '') + '.wav';
    }
    if (bd && bd.disco) {
      let base = safeName((orig && orig.name) || BUFNAMES.get(id) || 'audio');
      if (!/\.[^.]+$/.test(base)) base += '.wav';
      let n = base, k = 2;
      while (taken.has(n)) n = base.replace(/(\.[^.]+)$/, '_' + (k++) + '$1');
      taken.add(n);
      out.push({ id, name: n, blob: bd.disco.f, h: orig && orig.src && orig.src.kind === 'file' ? orig.src : null });
      continue;
    }
    let bytes, base;
    const ob = (quality === 'orig' && orig) ? await bytesOriginales(id) : null;
    if (ob) {
      bytes = ob; base = safeName(orig.name);
    } else {
      const buf = BUFFERS.get(id);
      const ch = [];
      for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
      // copias de trabajo del paquete: sin dither, para que no acumulen ruido a cada guardado
      const blob = encodeWAV(ch, buf.sampleRate, quality === 'orig' ? 24 : +quality, false);
      bytes = new Uint8Array(await blob.arrayBuffer());
      base = safeName((BUFNAMES.get(id) || 'muestra').replace(/\.[^.]+$/, '') + '.wav');
    }
    let n = base, k = 2;
    while (taken.has(n)) n = base.replace(/(\.[^.]+)$/, '_' + (k++) + '$1');
    taken.add(n);
    out.push({ id, name: n, bytes });
  }
  return out;
}

/* Sobre del proyecto: el modelo más el índice de audios */
function envelope(assets) {
  const clone = JSON.parse(JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v));
  return JSON.stringify({
    dawning: 2,
    guardado: new Date().toISOString(),
    /* Sin `audio`: los ajustes de audio son de la máquina (4-oct-2026). */
    assets: assets.map(a => ({ id: a.id, file: 'Samples/' + a.name, name: BUFNAMES.get(a.id) || a.name })),
    project: clone,
    bitacora: bitSobre()                                  // BITÁCORA (sin ella, no sale)
  }, null, 1);
}

/* Carga un sobre, pidiendo cada audio a quien sepa dársela */

