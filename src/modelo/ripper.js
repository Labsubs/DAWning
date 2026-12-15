/* ============================ RIPPER ============================
   El segundo GENERADOR, pedido por Lord Labsubs el 10-oct-2026: trocea un
   clip de audio por sus golpes —o en partes iguales— y deja en una pista MIDI
   un Trashpler en TROZOS con lo que suena y un clip MIDI que lo vuelve a tocar
   tal cual. A partir de ahí el loop se edita nota a nota: reordenar, quitar
   golpes, cambiar el tempo sin estirar el audio.

   LA FUENTE es un clip de audio de la pista donde está puesto: el elegido, si
   es de esta pista —en el arreglo o en el Lanzador—; si no, el que está bajo el
   cabezal; si no, el primero. Se trocea su CONTENIDO —la entrada más una
   vuelta (`bucCont`)— tal como suena, con su flux, su transporte y su
   ganancia, al tempo del proyecto y sin la cadena de la pista: un render de
   la pista sola con sólo una copia del clip, sin bucle y del largo del
   contenido (`ripRender`, por `renderRango` en modo crudo y SIN tocar `P`, así
   que se puede hacer sonando). Lo que sale se coloca en el CONTENIDO del clip
   nuevo, que hereda `len`, `loop`, `loopA` y `loopLen`: da las mismas vueltas.

   LOS CORTES son los de Trashpler y no otros: `smpTrozos` sobre ese render con
   los mismos cuatro mandos (GOLPES o REJILLA, Sensibilidad o Divisiones), que
   Ripper copia en la ficha del Trashpler de destino. Así el instrumento corta
   exactamente donde caen las notas: no hay dos detectores que puedan
   separarse. Una nota por trozo desde Do2 (`RIP_RAIZ`), como mucho 64.

   EL DESTINO lo elige el usuario (lo pidió así): una pista MIDI nueva, debajo
   de la de origen, o una de las que hay. Una con Trashpler se queda con él
   —se le cambian la muestra y los cortes, el resto de mandos se respeta—;
   una sin instrumento recibe uno; una con otro instrumento pregunta antes de
   cambiarlo. La pista nueva pasa a ser el destino: trocear otra vez rehace lo
   suyo, no abre otra pista.

   EL SITIO: si lo último que troceó este Ripper sigue en el destino y salió
   del mismo clip, se sustituye en su sitio. Si no, en el arreglo, donde empieza
   el clip de origen si está libre o el primer compás libre desde ahí; en el
   Lanzador, la misma escena si está libre o un hueco libre.

   LA REMEZCLA cambia, con esa probabilidad, el trozo que toca cada golpe por
   otro al azar; los golpes no se mueven. La semilla se apunta en el clip
   (`c.ripper`). «Remezclar» rehace sólo las notas del último clip.
   ================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ripPista, ripFuente, ripFirma, ripRender, ripLeer, ripMandos, ripGolpes, ripNotas, ripDestinos, ripPreguntar, ripTrocear, ripRemezclar, ripVisor, ripDibujar, ripPanelDestino });
Object.defineProperties(globalThis, { RIP_RAIZ: { get: () => RIP_RAIZ, enumerable: true, configurable: true }, RIP: { get: () => RIP, enumerable: true, configurable: true } });
const RIP_RAIZ = 36;                 // Do2 (Do4 = 60), como un rack de batería
const RIP = { cache: new Map(), res: new Map(), est: new Map(), rindiendo: null, enMarcha: false };

/* La pista donde está puesto, si lleva clips de audio. */
function ripPista(dev) {
  const c = rndCanal(dev);
  return c && (P.tracks || []).includes(c) && clipsDeAudio(c) ? c : null;
}
/* El clip que se trocea. */
function ripFuente(dev) {
  const t = ripPista(dev); if (!t) return null;
  const sc = selClip();
  if (sc && sc.t === t && sc.c.bufId) return { t, c: sc.c, slot: sc.slot != null ? sc.slot : null };
  const audio = t.clips.filter(c => c.bufId);
  if (!audio.length) {
    const s = (t.slots || []).findIndex(c => c && c.bufId);
    return s >= 0 ? { t, c: t.slots[s], slot: s } : null;
  }
  const pos = E ? (E.playing ? E.position() : (E.startBeat || 0)) : 0;
  const bajo = audio.find(c => pos >= c.start - 1e-9 && pos < c.start + c.len);
  return { t, c: bajo || audio.slice().sort((a, b) => a.start - b.start)[0], slot: null };
}
/* Todo lo que cambia cómo suena el contenido del clip. Si cambia, se vuelve a
   leer. */
function ripFirma(f) {
  return JSON.stringify([f.c, f.slot != null, P.tempo, P.groove, P.compases]);
}
/* El render del contenido: una copia del clip SIN bucle y del largo del
   contenido, sola en su pista, sin la cadena —ni el propio Ripper— y antes del
   fader. `renderRango` en modo crudo trabaja sobre una copia del proyecto: no
   toca nada de lo que está sonando. Uno a la vez. */
async function ripRender(f) {
  const cont = bucCont(f.c), a = f.slot != null ? 0 : f.c.start;
  const copia = Object.assign({}, f.c, { id: uid('c'), start: a, len: cont, loop: false, loopA: 0, loopLen: cont,
    fin: 0, fout: 0, finA: 0, foutA: 0, mute: false });
  while (RIP.rindiendo) { try { await RIP.rindiendo; } catch (e) { globalThis.calla?.(e) } }
  const p = renderRango(44100, a, a + cont, 0, f.t, null, null, { clips: [copia], chain: [], slots: [] });
  RIP.rindiendo = p;
  try { return { buf: await p, a, cont }; } finally { if (RIP.rindiendo === p) RIP.rindiendo = null; }
}
/* El render de la fuente, del caché si no ha cambiado. */
async function ripLeer(dev, f) {
  const firma = ripFirma(f);
  let k = RIP.cache.get(dev.id);
  if (k && k.firma === firma) return k.pend ? await k.pend : k;
  k = { firma, pend: null };
  RIP.cache.set(dev.id, k);
  k.pend = ripRender(f).then(r => { Object.assign(k, r); k.pend = null; return k; },
    e => { if (RIP.cache.get(dev.id) === k) RIP.cache.delete(dev.id); throw e; });
  return await k.pend;
}
/* Los cuatro mandos de los cortes, en la forma de la ficha de Trashpler. */
function ripMandos(dev) {
  const p = dev.params;
  return { ini: 0, fin: 100, tModo: Math.round(+p.tModo || 0), tSens: +p.tSens, tDiv: Math.round(+p.tDiv || 0), tRep: Math.round(+p.tRep || 0) };
}
/* Dónde cae cada trozo, en pulsos del contenido, y lo que dura hasta el
   siguiente —el último, hasta el final del contenido—. `smpTrozos` da
   muestras del render; el render empieza en el pulso `a`, así que el pulso de
   una muestra es el del instante en que suena. */
function ripGolpes(k, mandos) {
  const tz = smpTrozos(k.buf, mandos), sr = k.buf.sampleRate, s0 = tempoB2S(k.a);
  const pos = Array.from(tz.st).slice(0, 64).map(i => Math.max(0, tempoS2B(s0 + i / sr) - k.a));
  return pos.map((s, i) => ({ s: +s.toFixed(6), l: +Math.max(1 / 64, (i + 1 < pos.length ? pos[i + 1] : k.cont) - s).toFixed(6) }));
}
/* Las notas: el golpe i toca el trozo i, salvo que la remezcla lo cambie. Lo
   que sale depende sólo de la semilla, la remezcla y los golpes. */
function ripNotas(golpes, mez, sem) {
  const n = golpes.length, m = clamp(+mez || 0, 0, 100) / 100;
  return golpes.map((g, i) => {
    let j = i;
    if (m > 0 && n > 1 && tmHash(sem, 2 * i) < m) j = Math.min(n - 1, Math.floor(tmHash(sem, 2 * i + 1) * n));
    return { p: RIP_RAIZ + j, s: g.s, l: g.l, v: 127 };
  });
}
/* Las pistas a las que puede ir: una nueva, o una MIDI de las que hay. */
function ripDestinos(dev) {
  const l = [['', T('Pista MIDI nueva'), '']];
  (P.tracks || []).forEach(t => {
    if (t.type !== 'midi') return;
    const ins = t.inst ? nomDev(t.inst) : T('sin instrumento');
    l.push([t.id, t.name + ' · ' + ins, '']);
  });
  return l;
}
/* ¿Sigue en el proyecto lo último que hizo este Ripper? Devuelve su pista, el
   clip y su sitio. */
function ripUltimo(dev) {
  const r = RIP.res.get(dev.id); if (!r) return null;
  const t = (P.tracks || []).find(x => x.id === r.tid); if (!t) return null;
  const i = t.clips.findIndex(c => c.id === r.cid);
  if (i >= 0) return { r, t, c: t.clips[i], slot: null };
  const s = (t.slots || []).findIndex(c => c && c.id === r.cid);
  return s >= 0 ? { r, t, c: t.slots[s], slot: s } : null;
}
function ripPreguntar(titulo, html, si) {
  return new Promise(ok => {
    let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; ok(v); };
    const m = modal(titulo, html, [[T('Cancelar'), () => { closeModal(); fin(false); }], [si, () => { closeModal(); fin(true); }, true]]);
    m.querySelector('[data-x]').onclick = () => { closeModal(); fin(false); };
  });
}

/* ---- TROCEAR ---- */
async function ripTrocear(dev) {
  if (RIP.enMarcha) return null;
  const f = ripFuente(dev);
  if (!ripPista(dev)) { toast(T('Ripper trocea clips de audio: ponlo en una pista de audio')); return null; }
  if (!f) { toast(T('No hay ningún clip de audio en esta pista')); return null; }
  const dst = String(dev.params.dst || '');
  let tD = dst ? (P.tracks || []).find(x => x.id === dst) : null;
  if (dst && (!tD || tD.type !== 'midi')) { toast(T('La pista de destino ya no está: elige otra')); return null; }
  RIP.enMarcha = true;
  try {
    RIP.est.set(dev.id, T('Leyendo el clip…'));
    let k;
    try { k = await ripLeer(dev, f); }
    catch (e) { console.error(e); toast(T('No se ha podido leer el clip')); return null; }
    const mandos = ripMandos(dev), golpes = ripGolpes(k, mandos);
    if (!golpes.length) { toast(T('No ha salido ningún trozo: sube la Sensibilidad o usa REJILLA')); return null; }
    if (tD && tD.inst && tD.inst.type !== 'sampler') {
      const nom = (INSTS[tD.inst.type] && INSTS[tD.inst.type].n) || tD.inst.type;
      const ok = await ripPreguntar(T('Ripper necesita un Trashpler'),
        '<p>' + T('La pista {p} tiene {i}. Para tocar los trozos, Ripper pone en su lugar un Trashpler.')
          .replace('{p}', '<b translate="no">' + escHtml(tD.name) + '</b>').replace('{i}', '<b translate="no">' + escHtml(nom) + '</b>') + '</p>'
        + '<p>' + T('Se puede deshacer con ⌘Z.') + '</p>', T('Cambiarlo'));
      if (!ok) return null;
      if (!(P.tracks || []).includes(tD)) return null;
    }
    const ult = ripUltimo(dev);
    const mismo = ult && tD && ult.t === tD && ult.r.src === f.c.id ? ult : null;
    H.push();
    const nombre = 'Ripper · ' + (f.c.name || BUFNAMES.get(f.c.bufId) || f.t.name);
    if (!tD) {
      const i = P.tracks.indexOf(f.t);
      tD = newTrack('midi', nombre, i + 1);
      tD.sends = (P.returns || []).map(() => 0);
      tD.dest = f.t.dest; tD.out = f.t.out;
      P.tracks.splice(i + 1, 0, tD);
      if (P.lanz) lzAsegurar(tD);
      dev.params.dst = tD.id;
    }
    if (!tD.inst || tD.inst.type !== 'sampler') { tD.inst = newDevice('sampler'); tD.inst.params.vol = 0; autoPodar(tD); }
    const inst = tD.inst;
    Object.assign(inst.params, mandos, { modo: 1, rev: 0, root: RIP_RAIZ });
    if (!k.bufId || !BUFFERS.has(k.bufId) || BUFFERS.get(k.bufId) !== k.buf) k.bufId = addBuffer(k.buf, nombre);
    inst.sampleBufId = k.bufId;
    const sem = crypto.getRandomValues(new Uint32Array(1))[0];
    const c = {
      id: uid('c'), name: nombre, start: 0, len: f.c.len,
      loop: !!f.c.loop, loopA: f.c.loop ? (f.c.loopA || 0) : 0, loopLen: f.c.loop ? f.c.loopLen : f.c.len,
      notes: ripNotas(golpes, dev.params.mez, sem),
      ripper: { src: f.c.id, sem, mez: +dev.params.mez || 0, n: golpes.length }
    };
    let donde;
    if (mismo) {
      if (mismo.slot != null) { c.start = 0; tD.slots[mismo.slot] = c; donde = T('en el Lanzador, escena') + ' ' + P.lanz.escenas[mismo.slot].name; }
      else { c.start = mismo.c.start; tD.clips[tD.clips.indexOf(mismo.c)] = c; donde = T('en el compás') + ' ' + (barraEn(c.start).bar + 1); }
    } else if (f.slot != null && P.lanz) {
      const sl = lzAsegurar(tD), ti = P.tracks.indexOf(tD);
      const s = f.slot < sl.length && !sl[f.slot] ? f.slot : lzHuecoLibre(ti);
      c.start = 0; tD.slots[s] = c;
      donde = T('en el Lanzador, escena') + ' ' + P.lanz.escenas[s].name;
    } else {
      const libre = !tD.clips.some(x => x.start < f.c.start + c.len - 1e-6 && x.start + x.len > f.c.start + 1e-6);
      c.start = libre ? f.c.start : laiSitioLibre(tD, f.c.start, c.len);
      tD.clips.push(c);
      donde = T('en el compás') + ' ' + (barraEn(c.start).bar + 1);
    }
    RIP.res.set(dev.id, { cid: c.id, tid: tD.id, src: f.c.id, golpes, sem });
    E.rebuild();
    if (c.start != null && tD.clips.includes(c)) clipsTocados([c.id], [tD]);
    renderAll();
    toast(T('{n} trozos en {p}').replace('{n}', golpes.length).replace('{p}', tD.name) + ' · ' + donde);
    return c;
  } finally {
    RIP.enMarcha = false;
    RIP.est.delete(dev.id);
  }
}
/* REMEZCLAR: otra semilla para el último clip, con la Remezcla de ahora. */
function ripRemezclar(dev) {
  const u = ripUltimo(dev);
  if (!u) { toast(T('Trocea primero un clip')); return false; }
  if (!(+dev.params.mez > 0)) { toast(T('Sube la Remezcla para que cambie algo')); return false; }
  const sem = crypto.getRandomValues(new Uint32Array(1))[0];
  H.push();
  u.c.notes = ripNotas(u.r.golpes, dev.params.mez, sem);
  u.c.ripper = Object.assign({}, u.c.ripper, { sem, mez: +dev.params.mez });
  u.r.sem = sem;
  clipsTocados([u.c.id], [u.t]);
  renderAll();
  toast(T('Remezclado') + ' · ' + T('semilla') + ' ' + sem);
  return true;
}

/* ---- el panel ----
   TROZOS: los conmutadores y mandos de los cortes y, al lado, el visor: la
   onda del clip que se va a trocear y dónde caen los cortes, que se mueven en
   cuanto se toca un mando. El clip se lee solo, a los 400 ms de quedarse
   quieto lo que lo cambia. DESTINO: adónde va, TROCEAR y REMEZCLAR. */
function ripVisor(dev) {
  const caja = el('div', 'ripcaja');
  const cv = el('canvas', 'lefovis ripvis');
  cv.width = 480; cv.height = 152;
  const linea = el('div', 'riplin');
  caja.append(cv, linea);
  let ultFirma = '', desde = 0, ultMira = 0, dibujado = '', txtAnt = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now();
    if (ahora - ultMira > 150) {
      ultMira = ahora;
      const f = ripFuente(dev);
      const fi = f ? ripFirma(f) : '';
      if (fi !== ultFirma) { ultFirma = fi; desde = ahora; }
      const k = RIP.cache.get(dev.id);
      if (f && (!k || k.firma !== fi) && ahora - desde > 400 && !RIP.rindiendo && !RIP.enMarcha) ripLeer(dev, f).catch(e => { globalThis.calla?.(e) });
      const est = RIP.est.get(dev.id);
      const kk = RIP.cache.get(dev.id), listo = kk && kk.buf && kk.firma === fi;
      const golpes = listo ? ripGolpes(kk, ripMandos(dev)) : null;
      const t = !ripPista(dev) ? T('Ripper trocea clips de audio: ponlo en una pista de audio')
        : !f ? T('No hay ningún clip de audio en esta pista')
          : est || (listo ? '«' + (f.c.name || BUFNAMES.get(f.c.bufId) || '') + '» · ' + golpes.length + ' ' + T('trozos')
            : T('Leyendo el clip…'));
      if (t !== txtAnt) { txtAnt = t; linea.textContent = t; }
      const clave = (listo ? kk.firma + ':' + golpes.map(g => g.s).join(',') : '-') + (TEMA.n0 || '');
      if (clave !== dibujado) { dibujado = clave; ripDibujar(cv, listo ? kk : null, golpes, dev); }
    }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* La onda, de picos por columna, y una raya por corte. */
function ripDibujar(cv, k, golpes, dev) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height;
  g.clearRect(0, 0, W, H2);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2);
  g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, H2 / 2 + 0.5); g.lineTo(W, H2 / 2 + 0.5); g.stroke();
  if (!k || !k.buf) return;
  const L = k.buf.getChannelData(0), R = k.buf.numberOfChannels > 1 ? k.buf.getChannelData(1) : L;
  const por = L.length / W, col = colorFam(dev.type) || TEMA.famGen;
  g.fillStyle = col; g.globalAlpha = 0.75;
  for (let x = 0; x < W; x++) {
    let m = 0;
    for (let i = Math.floor(x * por), fN = Math.min(L.length, Math.floor((x + 1) * por)); i < fN; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > m) m = v; }
    const h = Math.max(1, Math.min(1, m) * (H2 / 2 - 2));
    g.fillRect(x, H2 / 2 - h, 1, 2 * h);
  }
  g.globalAlpha = 1;
  if (!golpes) return;
  g.fillStyle = TEMA.ink || '#EEE';
  golpes.forEach(gp => { const x = Math.round(gp.s / k.cont * W); g.fillRect(Math.min(W - 2, x), 0, 2, H2); });
}
function ripPanelDestino(dev, apply) {
  const caja = el('div', 'ripdst');
  const fs = el('div', 'modrow');
  const lista = ripDestinos(dev);
  const sel = selRuta(dev, 'dst', apply, lista, T('Adónde van el Trashpler y el clip'), 196);
  /* Los nombres de pista los escribió el usuario: no se traducen. `selRuta`
     pasa cada rótulo por el diccionario, así que se reponen tal cual. */
  [...sel.options].forEach(op => { const x = lista.find(l => l[0] && l[0] === op.value); if (x) { op.textContent = x[1]; op.setAttribute('translate', 'no'); } });
  sel.setAttribute('aria-label', T('Destino'));
  fs.appendChild(sel);
  const fb = el('div', 'laifila');
  const tro = el('button', 'laigen'); tro.type = 'button'; tro.textContent = T('TROCEAR');
  tro.title = T('Trocea el clip y deja el Trashpler y el clip MIDI en el destino');
  tro.onclick = () => ripTrocear(dev);
  const mez = el('button', 'sw'); mez.type = 'button'; mez.textContent = T('Remezclar');
  mez.title = T('Otra semilla para el último clip: cambia qué trozo toca cada golpe');
  mez.onclick = () => ripRemezclar(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) { mapRegistrar(tro, 'boton|' + ref + '|ripper|' + dev.id, null); mapRegistrar(mez, 'boton|' + ref + '|ripperMez|' + dev.id, null); }
  fb.append(tro, mez);
  const lin = el('div', 'riplin');
  caja.append(fs, fb, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    tro.disabled = RIP.enMarcha || !ripPista(dev);
    const u = ripUltimo(dev);
    mez.disabled = !u;
    const t = u ? T('Último: {n} trozos en {p}').replace('{n}', u.r.golpes.length).replace('{p}', u.t.name) + ' · ' + T('semilla') + ' ' + u.r.sem
      : T('Todavía no ha troceado nada');
    if (t !== ant) { ant = t; lin.textContent = t; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

})(); // ── fin de los nombres propios
