/* ============================================================================
   Decodificación de audio
   Chrome no sabe decodificar AIFF con decodeAudioData: acepta WAV, MP3, AAC,
   OGG y FLAC, pero no AIFF ni AIFC. Como es un formato habitual en Mac,
   aquí va un decodificador propio que entra cuando el navegador falla.
   Y desde el 8-oct-2026 también los WAV de 64 bits en coma flotante, que el
   navegador tampoco abre (`decodificarWAV64`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { leerExtendido, decodificarWAV64, decodificarAIFF, importarArchivo });
Object.defineProperties(globalThis, { decodificarAudio: { get: () => decodificarAudio, set: v => { decodificarAudio = v; }, enumerable: true, configurable: true }, menuMuestra: { get: () => menuMuestra, set: v => { menuMuestra = v; }, enumerable: true, configurable: true }, DROP_NUEVA: { get: () => DROP_NUEVA, enumerable: true, configurable: true }, dropPayload: { get: () => dropPayload, set: v => { dropPayload = v; }, enumerable: true, configurable: true } });
function leerExtendido(dv, o) {                 // coma flotante de 80 bits
  const e0 = dv.getUint16(o, false);
  const signo = (e0 & 0x8000) ? -1 : 1;
  const exp = (e0 & 0x7fff) - 16383;
  const hi = dv.getUint32(o + 2, false), lo = dv.getUint32(o + 6, false);
  const man = hi / Math.pow(2, 31) + lo / Math.pow(2, 63);
  return signo * man * Math.pow(2, exp);
}
/* WAV DE 64 BITS EN COMA FLOTANTE, que Chrome tampoco descodifica (8-oct-2026:
   Studio One graba así si se le pide). Formato 3, o 0xFFFE —la cabecera
   extensible— con el subformato de coma flotante, que son los dos primeros
   bytes de su GUID. Devuelve lo mismo que `decodificarAIFF`, que es quien lo
   llama, o null si el WAV no es de esos: los demás los abre el navegador. */
function decodificarWAV64(ab) {
  const dv = new DataView(ab), u8 = new Uint8Array(ab);
  const S = (o, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(u8[o + i]); return s; };
  if (ab.byteLength < 12 || S(0, 4) !== 'RIFF' || S(8, 4) !== 'WAVE') return null;
  let o = 12, fmt = -1, data = -1, dataLen = 0;
  while (o + 8 <= ab.byteLength) {
    const id = S(o, 4), len = dv.getUint32(o + 4, true);
    if (id === 'fmt ') fmt = o + 8;
    else if (id === 'data') { data = o + 8; dataLen = Math.min(len, ab.byteLength - data); break; }
    o += 8 + len + (len & 1);
  }
  if (fmt < 0 || data < 0) return null;
  let tag = dv.getUint16(fmt, true);
  if (tag === 0xFFFE) tag = dv.getUint16(fmt + 24, true);
  const nc = dv.getUint16(fmt + 2, true), sr = dv.getUint32(fmt + 4, true), bits = dv.getUint16(fmt + 14, true);
  if (tag !== 3 || bits !== 64) return null;
  const frames = Math.floor(dataLen / (8 * nc));
  if (!(frames > 0) || !(nc > 0) || !(sr > 0)) return null;
  const chans = [];
  for (let c = 0; c < nc; c++) chans.push(new Float32Array(frames));
  const bulk = (i0, i1) => {
    for (let i = i0; i < i1; i++) for (let c = 0; c < nc; c++) chans[c][i] = dv.getFloat64(data + (i * nc + c) * 8, true);
  };
  return { chans, sr, nc, bits, comp: 'fl64', frames, bulk };
}
function decodificarAIFF(ab) {
  const dv = new DataView(ab), u8 = new Uint8Array(ab);
  const S = (o, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(u8[o + i]); return s; };
  /* Un RIFF/WAVE que llega aquí es uno que el navegador no ha podido abrir. */
  if (ab.byteLength >= 12 && S(0, 4) === 'RIFF') return decodificarWAV64(ab);
  if (ab.byteLength < 12 || S(0, 4) !== 'FORM') return null;
  const tipo = S(8, 4);
  if (tipo !== 'AIFF' && tipo !== 'AIFC') return null;
  let o = 12, comm = -1, commLen = 0, ssnd = -1, ssndLen = 0;
  while (o + 8 <= ab.byteLength) {
    const id = S(o, 4), len = dv.getUint32(o + 4, false);
    if (id === 'COMM') { comm = o + 8; commLen = len; }
    else if (id === 'SSND') { ssnd = o + 8; ssndLen = len; }
    o += 8 + len + (len & 1);
    if (len < 0 || o < 0) break;
  }
  if (comm < 0 || ssnd < 0) return null;
  const nc = dv.getUint16(comm, false);
  const frames = dv.getUint32(comm + 2, false);
  const bits = dv.getUint16(comm + 6, false);
  const sr = Math.round(leerExtendido(dv, comm + 8));
  // el campo de compresión solo existe si el bloque COMM es lo bastante largo
  const comp = (tipo === 'AIFC' && commLen >= 22) ? S(comm + 18, 4) : 'NONE';
  const le = comp === 'sowt';                  // 'sowt' es PCM en orden inverso
  const flot = comp === 'fl32' || comp === 'FL32';
  const flot64 = comp === 'fl64' || comp === 'FL64';
  if (!['NONE', 'none', 'twos', 'sowt', 'fl32', 'FL32', 'fl64', 'FL64'].includes(comp))
    throw new Error('AIFC comprimido en «' + comp + '», no admitido');
  const off = dv.getUint32(ssnd, false);
  const inicio = ssnd + 8 + off;
  const by = flot64 ? 8 : flot ? 4 : Math.ceil(bits / 8);
  const disp = Math.min(frames, Math.floor((ssndLen - 8 - off) / (by * nc)));
  if (!(disp > 0) || !(nc > 0) || !(sr > 0)) return null;
  const chans = [];
  for (let c = 0; c < nc; c++) chans.push(new Float32Array(disp));
  /* El bucle de muestras se saca a `bulk(i0, i1)` para poder trocearlo y
     soltar el hilo entre trozo y trozo. Lo que NO se ha cambiado es cómo se
     lee cada muestra: la auditoría daba por hecho que las ~57 M llamadas a
     DataView de un AIFF largo eran el cuello de botella, y no lo son. Medido
     sobre un AIFF de 24 bits, 2 canales y 20 s —1,92 M muestras—: leyendo con
     DataView, 20 ms; reescrito con operaciones de bits sobre el Uint8Array,
     21 ms. V8 optimiza DataView de sobra. Lo que congelaba la pestaña no era
     el coste por muestra sino hacerlo todo de una tacada, y eso sí está
     arreglado. */
  const bulk = (i0, i1) => {
    for (let i = i0; i < i1; i++) {
      for (let c = 0; c < nc; c++) {
        const p2 = inicio + (i * nc + c) * by;
        let v;
        if (flot64) v = dv.getFloat64(p2, le);
        else if (flot) v = dv.getFloat32(p2, le);
        else if (by === 1) v = (dv.getInt8(p2)) / 128;
        else if (by === 2) v = dv.getInt16(p2, le) / 32768;
        else if (by === 3) {
          const a = le ? (u8[p2] | (u8[p2 + 1] << 8) | (dv.getInt8(p2 + 2) << 16))
            : ((dv.getInt8(p2) << 16) | (u8[p2 + 1] << 8) | u8[p2 + 2]);
          v = a / 8388608;
        } else v = dv.getInt32(p2, le) / 2147483648;
        chans[c][i] = v;
      }
    }
  };
  return { chans, sr, nc, bits, comp, frames: disp, bulk };
}
/* Intenta con el navegador y, si no puede, con el decodificador propio.
   El decodificado propio va por trozos de medio segundo soltando el hilo entre
   uno y otro: antes recorría el archivo entero de una tacada y la pestaña se
   quedaba congelada, sin progreso ni forma de saber si seguía viva. */
/* ¿Empieza por FORM…AIFF o FORM…AIFC? Doce bytes bastan y no cuesta nada. */
function pareceAIFF(ab) {
  if (!ab || ab.byteLength < 12) return false;
  const u = new Uint8Array(ab, 0, 12);
  if (u[0] !== 70 || u[1] !== 79 || u[2] !== 82 || u[3] !== 77) return false;   // FORM
  if (u[8] !== 65 || u[9] !== 73 || u[10] !== 70) return false;                 // AIF…
  return u[11] === 70 || u[11] === 67;                                          // …F o …C
}
/* Descodifica un AIFF con el decodificador propio, en el hilo de al lado si lo
   hay y aquí por trozos si no. Devuelve null si el archivo no es un AIFF que
   sepamos leer, para que quien llame pueda probar con el navegador. */
async function decodificarAIFFAsync(ab, nombre) {
  const avisa = f => { if (nombre) toast(T('Decodificando ') + nombre + '… ' + Math.round(f * 100) + '%', 1200); };
  /* Al Worker se le entrega el ArrayBuffer en propiedad —transferido, no
     copiado— y devuelve los canales igual, así que los veinte megas de un AIFF
     largo cruzan dos veces sin duplicarse. El AudioBuffer se monta aquí porque
     en un Worker no existe. */
  const copia = ab.slice(0);
  const t = enTrabajador({ t: 'aiff', ab: copia }, [copia], avisa);
  if (t) {
    let r;
    try { r = await t; }
    catch (err) { if (/formato/.test(err.message)) return null; throw err; }
    /* Lo único que no se puede mover de aquí: el AudioBuffer sólo existe en
       este hilo. Copiar 11 MB por canal es un bloque que no se interrumpe, así
       que al menos se sueltan las riendas entre canal y canal en vez de hacer
       los dos seguidos. */
    const b = ctx.createBuffer(r.nc, r.frames, r.sr);
    for (let c = 0; c < r.nc; c++) {
      if (c) await new Promise(res => setTimeout(res));
      b.getChannelData(c).set(new Float32Array(r.chans[c]));
    }
    return b;
  }
  // sin Worker —abriendo el archivo con doble clic, por ejemplo—: por trozos aquí
  const r = decodificarAIFF(ab);
  if (!r) return null;
  const paso = Math.max(4096, Math.round(r.sr * 0.5));
  for (let i = 0; i < r.frames; i += paso) {
    r.bulk(i, Math.min(r.frames, i + paso));
    if (r.frames > paso * 2 && (i / paso) % 4 === 3) { avisa(i / r.frames); await new Promise(res => setTimeout(res)); }
  }
  const b = ctx.createBuffer(r.nc, r.frames, r.sr);
  for (let c = 0; c < r.nc; c++) b.getChannelData(c).set(r.chans[c]);
  return b;
}
async function decodificarAudio(ab, nombre) {
  /* Si el archivo YA dice que es un AIFF, no se le ofrece antes al navegador:
     Chrome no los descodifica —por eso existe este camino— y el intento cuesta
     una copia entera del archivo y su parseo para nada. Medido sobre un AIFF de
     24 bits, 2 canales y 60 s: 24 ms y 17 MB tirados. Si por lo que sea nuestro
     decodificador no puede con él, entonces sí se prueba con el navegador. */
  if (pareceAIFF(ab)) {
    const b = await decodificarAIFFAsync(ab, nombre);
    if (b) return b;
  }
  try { return await ctx.decodeAudioData(ab.slice(0)); }
  catch (e) {
    const b = pareceAIFF(ab) ? null : await decodificarAIFFAsync(ab, nombre);
    if (b) return b;
    throw new Error('Formato no reconocido' + (nombre ? ' en ' + nombre : ''));
  }
}

/* Decodifica un archivo soltado desde el escritorio y lo deja registrado en el
   proyecto, con sus bytes originales, para que viaje al guardar. */
/* ---- ELEGIR UNA MUESTRA ----
   Los botones de cargar muestra la pedían con un `prompt()` y una lista
   numerada: había que leer, contar y teclear el número. Ahora es un menú en el
   propio botón con los audios cargados en el navegador, por su nombre —sin
   pasar por el diccionario: son nombres de archivo—, con una marca en el que
   ya está puesto, y al final «Desde el disco…», que abre un archivo y lo deja
   cargado en el navegador como si se hubiera soltado. `elegir(id)` recibe el
   audio elegido; `actual`, el que hay; `extra`, lo que un dispositivo pone al
   final, con su raya (la carpeta de IR de Vamp). */
function menuMuestra(e, elegir, actual, extra) {
  const ids = [...BUFNAMES.keys()].filter(i => BUFFERS.has(i) && !rmpEsSuya(i) && !laiEsCandidato(i) && !congEsSuyo(i));
  const items = ids.map(i => [dauxHtml(BUFNAMES.get(i)), () => elegir(i), i === actual ? '✓' : null, null, 1]);
  if (items.length) items.push('-');
  items.push(['Desde el disco…', () => muestraDelDisco(elegir)]);
  if (extra && extra.length) items.push('-', ...extra);
  menu(e, items);
}
function muestraDelDisco(elegir) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'audio/*,.wav,.aif,.aiff,.flac,.mp3,.ogg,.m4a';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const r = await importarArchivo(f, true);         // para un instrumento: en memoria
    if (r) elegir(r.id); else toast('No se ha podido leer ese audio');
  };
  inp.click();
}
async function importarArchivo(file, memoria) {
  if (!file || !/audio|\.(wav|wave|aif|aiff|aifc|aiffc|mp3|m4a|mp4|flac|ogg|oga|opus|caf)$/i.test(file.type + ' ' + file.name)) return null;
  const nombre = file.name.split('/').pop();
  FILES.set(nombre, file);
  let r;
  try { r = await bufDeArchivo(nombre, memoria); }
  catch (e) { toast(e.message, 6000); return null; }
  if (!r) return null;
  renderBrowser();
  return { id: r.id, nombre };
}

/* Soltar audio donde no hay ninguna pista —debajo de la última, o en un
   proyecto vacío— crea una pista de audio para él, con el nombre del archivo:
   lo pidió Lord Labsubs el 25-sep-2026. Es un destino más de `dropPayload`. */
const DROP_NUEVA = 'nueva';
/* VARIAS PISTAS A LA VEZ (8-dic-2026, lo pidió Lord Labsubs: «si tengo 4
   pistas seleccionadas y hago clic en el plugin Console 1, que se inserte en
   todas»). `varias` lo pasan sólo los gestos del navegador —el doble clic,
   soltar sobre una pista, su tira o su cadena—, no Push ni el MCP: si la pista
   de destino está en una selección de varias, el efecto, el instrumento, el
   dispositivo MIDI, el plugin o el preset entra en TODAS. Es todo o nada: si
   una no lo admite —un instrumento o un dispositivo MIDI en una pista que no
   es MIDI—, no entra en ninguna y el aviso dice cuál. Un solo paso de
   deshacer. Soltando sobre una pista que no está en la selección manda ella,
   como en el menú de pista. */
async function dropPayload(d, trackIdx, beat, pos, varias) {
  if (DUSK) {                          // un audio, a la lista; un efecto, a la cadena elegida o a la que se le da
    if (d && (d.k === 'file' || d.k === 'buf' || d.k === 'proy')) { DK.delNavegador(d); return; }
    if (!DK.vale(d)) { toast(T('En un disco van audios y efectos')); return; }
    if (!canalPorIdx(trackIdx)) { toast(T('Elige antes un tema, el máster o la Escucha')); return; }
  }
  if (d && d.k === 'canal') { pcanSoltar(d, trackIdx); return; }      // PRESETS DE CANAL
  /* `pos` es la posición dentro de la cadena, y sólo la trae quien la sabe: se
     suelta DENTRO de la vista Dispositivos, entre dos paneles. Soltando sobre una
     pista o sobre una tira del mezclador no hay entre dos qué elegir, así que
     llega sin ella y el dispositivo va al final, como siempre. */
  const meter = (lista, dv) => {
    if (pos == null) lista.push(dv);
    else lista.splice(clamp(pos, 0, lista.length), 0, dv);
  };
  /* Un PRESET del navegador entra como su dispositivo con el preset puesto
     (banner PRESETS): la misma clase, los mismos sitios. El canal se le pasa
     para que un modulador encuentre ahí sus destinos. */
  const k = d.k === 'preset' ? presetClase(d.t) : d.k;
  const pre = d.k === 'preset' ? presetDePayload(d) : null;
  if (d.k === 'preset' && (!k || !pre)) { toast(T('Este preset no se puede leer')); return; }
  const crear = canal => {
    if (!pre && d.pl) return plNuevoDev(d.pl);       // un plugin del navegador (fase 5)
    if (!pre) return newDevice(d.t);
    const dv = presetNuevoDev(d.t, pre, canal);
    if (!dv) toast(T('Este preset no se puede leer'));
    return dv;
  };
  const rot = tabla => d.pl ? d.pl.n : tabla[d.t].n + (pre ? ' · ' + presetNombre(pre) : '');
  if (varias && (k === 'fx' || k === 'mfx' || k === 'inst') && typeof trackIdx === 'number' && P.tracks[trackIdx] && enSeleccionVarias(P.tracks[trackIdx])) {
    const t0 = P.tracks[trackIdx], sel = pistasSeleccionadas();
    const tabla = k === 'fx' ? DEVICES : k === 'mfx' ? MIDIFX : INSTS;
    const mal = k === 'fx' ? null : sel.find(t => t.type !== 'midi');
    if (mal) {
      toast(T(k === 'inst' ? 'Los instrumentos van en pistas MIDI' : 'Los dispositivos MIDI van en pistas MIDI') + ' · ' + mal.name + ' · ' + T('No se ha insertado en ninguna pista'), 5000);
      return;
    }
    /* Se crean todos ANTES de tocar el proyecto: si uno no sale (un preset
       que no se lee), no entra ninguno y no queda un paso de deshacer vacío. */
    const nuevos = sel.map(t => crear({ t, chain: t.chain }));
    if (nuevos.some(x => !x)) return;
    H.push();
    sel.forEach((t, j) => {
      const dv = nuevos[j];
      /* La posición en la cadena es la de la pista donde se soltó; en las
         demás, al final, como al soltar sobre una pista. */
      const poner = (lista, x) => { if (t === t0) meter(lista, x); else lista.push(x); };
      if (k === 'fx') poner(t.chain, dv);
      else if (k === 'mfx') { if (!t.midiChain) t.midiChain = []; poner(t.midiChain, dv); }
      else {
        if (esRack(dv.type) && t.inst && !esRack(t.inst.type) && dv.ramas[0] && !dv.ramas[0].inst) dv.ramas[0].inst = t.inst;
        t.inst = dv;
      }
    });
    if (k !== 'mfx') E.rehacerCadenas();
    renderAll();
    /* El panel que se abre es el de la pista con el foco, que está siempre en
       la selección: así no se cambia de canal y la selección no se pierde. */
    const jf = sel.indexOf(P.tracks[V.selTrack]);
    if (jf >= 0) verDispositivoNuevo(V.selTrack, nuevos[jf]);
    toast(`${rot(tabla)} → ${sel.length} ${T('pistas')}`);
    if (k === 'inst') { const sps = nuevos.find(x => x.type === 'spsdrums'); if (sps) spsAlInsertar(sps); }
    return;
  }
  if (k === 'fx') {
    if (trackIdx === -1) {
      const dv = crear({ t: P.master, chain: P.master.chain }); if (!dv) return;
      H.push(); meter(P.master.chain, dv); E.rehacerCadenas(); renderAll(); verDispositivoNuevo(-1, dv); toast(`${rot(DEVICES)} → ${T('MÁSTER')}`); return;
    }
    if (trackIdx <= -10) {                       // destino: canal de retorno
      const r = P.returns[-10 - trackIdx];
      if (!r) return;
      const dv = crear({ t: r, chain: r.chain }); if (!dv) return;
      H.push(); meter(r.chain, dv); E.rehacerCadenas(); renderAll(); verDispositivoNuevo(trackIdx, dv); toast(`${rot(DEVICES)} → ${r.escucha ? T('Escucha') : r.name}`); return;
    }
    const t = P.tracks[trackIdx] || P.tracks[V.selTrack] || P.tracks[0];
    if (!t) return;
    const dv = crear({ t, chain: t.chain }); if (!dv) return;
    H.push(); meter(t.chain, dv); E.rehacerCadenas(); renderAll(); verDispositivoNuevo(P.tracks.indexOf(t), dv); toast(`${rot(DEVICES)} → ${t.name}`);
  } else if (k === 'mfx') {
    const t = P.tracks[trackIdx] || (V.selKind === 'trk' ? P.tracks[V.selTrack] : null);
    if (!t || t.type !== 'midi') { toast('Los dispositivos MIDI van en pistas MIDI'); return; }
    const dv = crear({ t, chain: t.chain }); if (!dv) return;
    H.push();
    if (!t.midiChain) t.midiChain = [];
    meter(t.midiChain, dv);
    renderAll(); verDispositivoNuevo(P.tracks.indexOf(t), dv); toast(`${rot(MIDIFX)} → ${t.name}`);
  } else if (k === 'inst') {
    if (trackIdx < 0) { toast('Los instrumentos van en pistas MIDI'); return; }
    const t = P.tracks[trackIdx];
    if (!t || t.type !== 'midi') { toast('Los instrumentos van en pistas MIDI'); return; }
    const dv = crear({ t, chain: t.chain }); if (!dv) return;
    H.push();
    /* Una Cadena de instrumentos se lleva el instrumento que hubiera a su primera rama. */
    if (esRack(dv.type) && t.inst && !esRack(t.inst.type) && dv.ramas[0] && !dv.ramas[0].inst) dv.ramas[0].inst = t.inst;
    t.inst = dv; E.rehacerCadenas(); renderAll(); verDispositivoNuevo(P.tracks.indexOf(t), dv); toast(`${rot(INSTS)} → ${t.name}`);
    spsAlInsertar(t.inst);          // SPSDrums pregunta por la ROM, una vez
  } else if (d.k === 'file' || d.k === 'buf') {
    let id = d.id, name = BUFNAMES.get(d.id);
    if (d.k === 'file') {
      if (!FILE_BUF.has(d.n)) toast(T('Decodificando ') + d.n + '…');
      const r = await bufDeArchivo(d.n); if (!r) { toast(T('No se pudo leer ') + d.n); return; }
      name = d.n.split('/').pop(); id = r.id;
    }
    const nueva = trackIdx === DROP_NUEVA;
    let t = nueva ? null : P.tracks[trackIdx];
    if (!nueva && (!t || t.type !== 'audio')) { t = P.tracks.find(x => x.type === 'audio'); }
    H.push();
    if (!t) {
      /* La pista nueva se llama como el archivo, sin la extensión. */
      const nom = nueva ? ((name || '').replace(/\.[^.\/]+$/, '') || 'Audio ' + (P.tracks.length + 1)) : 'Audio ' + (P.tracks.length + 1);
      t = pdefPistaPoner(newTrack('audio', nom, P.tracks.length)); P.tracks.push(t); E.rehacerCadenas();   // PISTAS EN CALIENTE
    }
    const buf = BUFFERS.get(id);
    const det = await detectBPM(buf);
    const cbpm = det.bpm;
    if (det.conf < 0.25) toast(T('Tempo poco claro en «{x}»: {n} BPM con poca confianza · revísalo en el editor de audio').replace('{x}', name).replace('{n}', cbpm), 7000);
    const len = E.s2b(buf.duration);
    const c = {
      id: uid('c'), name, bufId: id, start: snap(beat), offset: 0,
      len, loop: false, loopLen: len, fin: 0, fout: 0,
      gain: 0, warp: false, algo: 'gr', clipBpm: cbpm,
      transpose: 0, wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
    };
    t.clips.push(c); setSelection([c.id], c.id); V.selTrack = P.tracks.indexOf(t);
    if (V.autoFade) autoFades(t);
    renderAll(); showDetail('ae');
    toast(name + ' · ' + T('{n} BPM detectados').replace('{n}', cbpm));
  }
}
Object.assign(EN, { 'No se ha insertado en ninguna pista': 'Not inserted on any track' });
Object.assign(CATALA, { 'No se ha insertado en ninguna pista': "No s'ha inserit a cap pista" });

})(); // ── fin de los nombres propios
