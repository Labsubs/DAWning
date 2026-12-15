(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { amdSesion, amdSesionVoz, amdMono, amdUltimo, amdInstrumento, amdTranscribir, amdSegundos, amdVisor, amdPanelDestino });
Object.defineProperties(globalThis, { AMD_Q: { get: () => AMD_Q, enumerable: true, configurable: true }, AMDS: { get: () => AMDS, enumerable: true, configurable: true }, amdModo: { get: () => amdModo, enumerable: true, configurable: true }, amdDstK: { get: () => amdDstK, enumerable: true, configurable: true }, AMD_SOLO_S: { get: () => AMD_SOLO_S, enumerable: true, configurable: true } });

/* ---- AUTOMID · el dispositivo ---- */
const AMD_Q = [0, 0.25, 0.5, 1];                    // LIBRE, 1/16, 1/8, 1/4 en pulsos
const AMD_INST = { 0: ['surgeon', 'Piano eléctrico DX'], 1: ['drums', null], 2: ['surgeon', 'Lead sincronizado'] };
const AMDS = { cache: new Map(), res: new Map(), est: new Map(), enMarcha: false, ses: null, sesV: null };
const amdModo = dev => { const m = Math.round(+dev.params.modo || 0); return m === 1 || m === 2 ? m : 0; };
const amdDstK = dev => ['dstT', 'dstB', 'dstV'][amdModo(dev)];
/* La sesión de ONNX Runtime, una para todos: el modelo sale del base64. */
async function amdSesion() {
  if (AMDS.ses) return AMDS.ses;
  const ort = await dmxCargarOrt();
  const bin = atob(AMD_MODELO_B64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const ses = await ort.InferenceSession.create(u, { executionProviders: ['wasm'] });
  AMDS.ses = { ort, ses };
  return AMDS.ses;
}
/* La de SwiftF0, para VOZ. */
async function amdSesionVoz() {
  if (AMDS.sesV) return AMDS.sesV;
  const ort = await dmxCargarOrt();
  const bin = atob(AMD_SF0_B64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const ses = await ort.InferenceSession.create(u, { executionProviders: ['wasm'] });
  AMDS.sesV = { ort, ses };
  return AMDS.sesV;
}
/* El render del clip, mezclado a mono. */
function amdMono(buf) {
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, x = new Float32Array(L.length);
  for (let i = 0; i < x.length; i++) x[i] = (L[i] + R[i]) / 2;
  return x;
}
/* El análisis del clip en el modo que toca, del caché si no ha cambiado: lo
   que tarda (el modelo, los golpes) se hace una vez; los mandos sólo vuelven
   a sacar las notas. */
async function amdLeer(dev, f) {
  const modo = amdModo(dev), firma = ripFirma(f) + '|' + modo;
  let k = AMDS.cache.get(dev.id);
  if (k && k.firma === firma) return k.pend ? await k.pend : k;
  k = { firma, modo, pend: null };
  AMDS.cache.set(dev.id, k);
  const vale = () => AMDS.cache.get(dev.id) === k;
  k.pend = (async () => {
    AMDS.est.set(dev.id, T('Leyendo el clip…'));
    const r = await ripLeer(dev, f);
    const x = amdMono(r.buf), sr = r.buf.sampleRate;
    Object.assign(k, { a: r.a, cont: r.cont, buf: r.buf });
    if (modo === 1) k.an = amdBateriaAnalisis(x, sr);
    else if (modo === 2) {
      AMDS.est.set(dev.id, T('Cargando el modelo…'));
      const { ort, ses } = await amdSesionVoz();
      const [x16] = await dmxRemuestrear([x], sr, AMDV.SR, Math.round(x.length * AMDV.SR / sr));
      AMDS.est.set(dev.id, T('Escuchando la voz…'));
      k.v = await amdVozModelo(ort, ses, x16, { progreso: fr => { if (vale()) AMDS.est.set(dev.id, T('Escuchando la voz…') + ' ' + Math.round(fr * 100) + ' %'); } });
    }
    else {
      AMDS.est.set(dev.id, T('Cargando el modelo…'));
      const { ort, ses } = await amdSesion();
      const [x22] = await dmxRemuestrear([x], sr, AMD.SR, Math.round(x.length * AMD.SR / sr));
      AMDS.est.set(dev.id, T('Escuchando las notas…'));
      k.m = await amdModelo(ort, ses, x22, { progreso: fr => { if (vale()) AMDS.est.set(dev.id, T('Escuchando las notas…') + ' ' + Math.round(fr * 100) + ' %'); } });
      k.x22 = x22;
    }
    k.pend = null;
    return k;
  })();
  try { return await k.pend; }
  catch (e) { if (vale()) AMDS.cache.delete(dev.id); throw e; }
  finally { if (vale()) AMDS.est.delete(dev.id); }
}
/* Lo fuerte que suena una nota en su ataque, en dB: sus tres primeros
   armónicos (Goertzel con ventana de Hann) en los primeros 80 ms. */
function amdFuerza(x, nota, t0, dur) {
  const SR = AMD.SR, f0 = 440 * Math.pow(2, (nota - 69) / 12);
  const i0 = Math.max(0, Math.round(t0 * SR)), n = Math.max(256, Math.min(Math.round(0.08 * SR), Math.round(dur * SR)));
  let E = 0;
  for (let h = 1; h <= 3; h++) {
    const f = f0 * h; if (f >= SR / 2) break;
    const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w);
    let s1 = 0, s2 = 0;
    for (let j = 0; j < n; j++) { const v = (x[i0 + j] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / (n - 1))); const s0 = v + c * s1 - s2; s2 = s1; s1 = s0; }
    E += (s1 * s1 + s2 * s2 - c * s1 * s2) / (n * n);
  }
  return 10 * Math.log10(E + 1e-20);
}
/* Las notas del clip, en pulsos del contenido: {p, s, l, v}. */
function amdNotasClip(dev, k) {
  const p = dev.params, s0 = tempoB2S(k.a), cont = k.cont;
  const b = seg => tempoS2B(s0 + seg) - k.a;
  let notas = [];
  if (k.modo === 1) {
    const g = amdGolpes(k.an, [p.sG, p.sM, p.sA]), nn = [p.nG, p.nM, p.nA].map(v => clamp(Math.round(+v), 0, 127));
    notas = g.map(x => ({ p: nn[x.b], s: b(x.s), l: 0.25, v: x.v }));
  } else if (k.modo === 2) {
    /* VOZ: las notas de la curva de tono y, con CON CURVAS, la de cada una
       (en pulsos desde su principio y semitonos; `amdTranscribir` la pasa a
       inflexión con el Rango MPE del destino) */
    const op = { umbral: amdVozUmbral(p), tol: amdVozTol(p), ataque: amdVozAtaque(p),
      minimo: clamp(+p.dmin, 12, 500) / 1000, grave: clamp(Math.round(+p.grv), 21, 108), agudo: clamp(Math.round(+p.agu), 21, 108) };
    const curvas = Math.round(amdP(p, 'vzc', 1)) !== 0;
    notas = amdVozNotas(k.v, op).map(x => {
      const s = b(x.t0), e = b(x.t1), n = { p: x.q, s, l: e - s, v: x.v };
      if (curvas) { const cv = []; for (let i = 0; i < x.curva.length; i += 2) cv.push(b(x.t0 + x.curva[i]) - s, x.curva[i + 1]); n.cv = cv; }
      return n;
    });
  } else {
    const op = { ataque: clamp(+p.ata, 5, 95) / 100, nota: clamp(+p.nta, 5, 95) / 100,
      minimo: Math.round(clamp(+p.dmin, 12, 500) / 1000 * (AMD.SR / AMD.HOP)),
      grave: clamp(Math.round(+p.grv), 21, 108), agudo: clamp(Math.round(+p.agu), 21, 108) };
    /* la fuerza: lo que suena su altura en el ataque (amdFuerza), contra la
       nota más fuerte del clip. La «amplitud» de Basic Pitch es lo seguro que
       está el modelo, y apenas cambia con el volumen: no sirve de velocidad. */
    const crudas = amdNotas(k.m, op).map(([i, j, q]) => ({ q, t0: amdTiempo(i), t1: amdTiempo(j) }));
    const L = crudas.map(x => amdFuerza(k.x22, x.q, x.t0, x.t1 - x.t0)), Lmax = Math.max(...L);
    notas = crudas.map((x, n) => {
      const s = b(x.t0), e = b(x.t1);
      return { p: x.q, s, l: e - s, v: clamp(Math.round(127 * Math.pow(10, (L[n] - Lmax) / 40)), 1, 127) };
    });
  }
  /* la rejilla: el principio, y en TONAL también el final (una casilla como poco) */
  const qq = AMD_Q[clamp(Math.round(+p.q || 0), 0, 3)];
  if (qq) notas.forEach(n => {
    const e = n.s + n.l, s1 = n.s; n.s = Math.round(n.s / qq) * qq;
    n.l = k.modo === 1 ? qq : Math.max(qq, Math.round(e / qq) * qq - n.s);
    if (n.cv) n.cv = amdCurvaMover(n.cv, s1 - n.s, n.l);
  });
  const conCv = (n, o) => { if (n.cv) o.cv = n.cv; return o; };
  notas = notas.filter(n => n.s >= -1e-9 && n.s < cont - 1e-9).map(n => conCv(n, { p: n.p, s: Math.max(0, +n.s.toFixed(6)), l: n.l, v: n.v }));
  /* la misma nota no se pisa: la de delante acaba donde empieza la siguiente;
     dos en el mismo sitio, la más fuerte */
  notas.sort((x, y) => x.p - y.p || x.s - y.s || y.v - x.v);
  const o = [];
  notas.forEach(n => { const u = o[o.length - 1]; if (u && u.p === n.p && Math.abs(u.s - n.s) < 1e-6) return; if (u && u.p === n.p && u.s + u.l > n.s) u.l = n.s - u.s; o.push(n); });
  return o.filter(n => n.l > 1e-6).map(n => conCv(n, { p: n.p, s: n.s, l: +Math.min(n.l, cont - n.s).toFixed(6), v: n.v }))
    .sort((x, y) => x.s - y.s || x.p - y.p);
}
/* Las notas para el clip: la curva de VOZ, a inflexión con el Rango MPE del
   instrumento de la pista (de −1 a 1). */
function amdNotasMidi(notas, t) {
  const R = mpeRango(t);
  return notas.map(n => {
    const o = { p: n.p, s: n.s, l: n.l, v: n.v };
    if (n.cv && n.cv.length >= 4 && R > 0) {
      const b = [];
      for (let i = 0; i < n.cv.length; i += 2) b.push(+n.cv[i].toFixed(6), clamp(n.cv[i + 1] / R, -1, 1));
      o.x = { b };
    }
    return o;
  });
}
function amdUltimo(dev) {
  const r = AMDS.res.get(dev.id); if (!r) return null;
  const t = (P.tracks || []).find(x => x.id === r.tid); if (!t) return null;
  const i = t.clips.findIndex(c => c.id === r.cid);
  if (i >= 0) return { r, t, c: t.clips[i], slot: null };
  const s = (t.slots || []).findIndex(c => c && c.id === r.cid);
  return s >= 0 ? { r, t, c: t.slots[s], slot: s } : null;
}
/* La pista de destino: la elegida o una MIDI nueva debajo de la de origen, con
   un instrumento de la casa —el Piano eléctrico DX de Surgeon en TONAL,
   BasicBeat en BATERÍA—. Una elegida sin instrumento recibe el mismo. */
function amdInstrumento(t, modo) {
  const [tipo, nom] = AMD_INST[modo];
  t.inst = newDevice(tipo);
  const pre = nom && presetsFab(tipo).find(x => x.n === nom);
  if (pre) { const pp = presetParamsPara(t.inst, t, pre); if (pp) { Object.keys(t.inst.params).forEach(x => delete t.inst.params[x]); Object.assign(t.inst.params, pp); t.inst.pre = pre.en ? { n: pre.n, en: pre.en } : { n: pre.n }; } }
  autoPodar(t);
}

/* ---- TRANSCRIBIR ---- */
async function amdTranscribir(dev) {
  if (AMDS.enMarcha) return null;
  if (!ripPista(dev)) { toast(T('AutoMid transcribe clips de audio: ponlo en una pista de audio')); return null; }
  const f = ripFuente(dev);
  if (!f) { toast(T('No hay ningún clip de audio en esta pista')); return null; }
  const modo = amdModo(dev), kd = amdDstK(dev), dst = String(dev.params[kd] || '');
  let tD = dst ? (P.tracks || []).find(x => x.id === dst) : null;
  if (dst && (!tD || tD.type !== 'midi')) { toast(T('La pista de destino ya no está: elige otra')); return null; }
  AMDS.enMarcha = true;
  try {
    let k;
    try { k = await amdLeer(dev, f); }
    catch (e) { console.error(e); toast(/onnx|ONNX|jsdelivr/.test(e.message || '') ? e.message : T('No se ha podido leer el clip')); return null; }
    const notas = amdNotasClip(dev, k);
    if (!notas.length) { toast(T('No ha salido ninguna nota: baja los umbrales o sube la sensibilidad')); return null; }
    if (!(P.tracks || []).includes(f.t) || (tD && !(P.tracks || []).includes(tD))) return null;
    const ult = amdUltimo(dev);
    const mismo = ult && tD && ult.t === tD && ult.r.src === f.c.id ? ult : null;
    H.push();
    const nombre = 'AutoMid · ' + (f.c.name || BUFNAMES.get(f.c.bufId) || f.t.name);
    if (!tD) {
      const i = P.tracks.indexOf(f.t);
      tD = newTrack('midi', nombre, i + 1);
      tD.sends = (P.returns || []).map(() => 0);
      tD.dest = f.t.dest; tD.out = f.t.out;
      P.tracks.splice(i + 1, 0, tD);
      if (P.lanz) lzAsegurar(tD);
      dev.params[kd] = tD.id;
    }
    if (!tD.inst) amdInstrumento(tD, modo);
    const c = {
      id: uid('c'), name: nombre, start: 0, len: f.c.len,
      loop: !!f.c.loop, loopA: f.c.loop ? (f.c.loopA || 0) : 0, loopLen: f.c.loop ? f.c.loopLen : f.c.len,
      notes: amdNotasMidi(notas, tD), automid: { src: f.c.id, modo }
    };
    let x;
    if (mismo) x = mhColocar(tD, c, 0, null, mismo);
    else if (f.slot != null && P.lanz) x = mhColocar(tD, c, 0, f.slot, null);
    else {
      const libre = !tD.clips.some(q => q.start < f.c.start + c.len - 1e-6 && q.start + q.len > f.c.start + 1e-6);
      x = mhColocar(tD, c, libre ? f.c.start : laiSitioLibre(tD, f.c.start, c.len), null, null);
    }
    AMDS.res.set(dev.id, { cid: c.id, tid: tD.id, src: f.c.id, n: notas.length });
    E.rebuild();
    if (x.slot == null) clipsTocados([c.id], [tD]);
    renderAll();
    toast(T('{n} notas en {p}').replace('{n}', notas.length).replace('{p}', tD.name) + ' · ' + mhDonde(x));
    return c;
  } finally {
    AMDS.enMarcha = false;
  }
}

/* Lo que dura el contenido del clip, en segundos. El visor sólo lo escucha
   por su cuenta hasta AMD_SOLO_S: más largo, espera a TRANSCRIBIR. */
const AMD_SOLO_S = 60;
function amdSegundos(f) {
  const a = f.slot != null ? 0 : f.c.start;
  return tempoB2S(a + bucCont(f.c)) - tempoB2S(a);
}
/* ---- el panel ----
   TRANSCRIBIR: los conmutadores, los mandos del modo y, al lado, el visor: la
   onda del clip y lo que saldría —notas por altura en TONAL, tres filas en
   BATERÍA—, que cambia en cuanto se toca un mando. El clip se lee solo, a los
   600 ms de quedarse quieto lo que lo cambia, si dura un minuto o menos.
   DESTINO: adónde va y TRANSCRIBIR. */
function amdVisor(dev) {
  const caja = el('div', 'ripcaja amdcaja');
  const cv = el('canvas', 'lefovis ripvis');
  cv.width = 480; cv.height = 152;
  const linea = el('div', 'riplin');
  caja.append(cv, linea);
  let ultFirma = '', desde = 0, ultMira = 0, dibujado = '', txtAnt = null, fallo = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now();
    if (ahora - ultMira < 150) return;
    ultMira = ahora;
    const f = ripFuente(dev), modo = amdModo(dev);
    const fi = f ? ripFirma(f) + '|' + modo : '';
    if (fi !== ultFirma) { ultFirma = fi; desde = ahora; fallo = null; }
    const k = AMDS.cache.get(dev.id), listo = k && !k.pend && k.firma === fi && (k.an || k.m || k.v);
    /* por su cuenta, sólo si es corto: un tema entero en TONAL son segundos de cuenta */
    const corto = f && amdSegundos(f) <= AMD_SOLO_S;
    if (f && corto && !listo && !(k && k.pend && k.firma === fi) && !fallo && ahora - desde > 600 && !RIP.rindiendo && !AMDS.enMarcha)
      amdLeer(dev, f).catch(e => { fallo = /onnx|ONNX|jsdelivr/.test(e.message || '') ? e.message : T('No se ha podido leer el clip'); });
    const notas = listo ? amdNotasClip(dev, k) : null;
    const est = AMDS.est.get(dev.id);
    const t = !ripPista(dev) ? T('AutoMid transcribe clips de audio: ponlo en una pista de audio')
      : !f ? T('No hay ningún clip de audio en esta pista')
        : fallo || est || (listo ? '«' + (f.c.name || BUFNAMES.get(f.c.bufId) || '') + '» · ' + notas.length + ' ' + T('notas')
          : corto ? T('Leyendo el clip…') : T('Más de un minuto: pulsa TRANSCRIBIR para escucharlo'));
    if (t !== txtAnt) { txtAnt = t; linea.textContent = t; }
    const clave = (listo ? k.firma + ':' + JSON.stringify(notas) : '-') + (TEMA.n0 || '');
    if (clave !== dibujado) { dibujado = clave; amdDibujar(cv, listo ? k : null, notas, dev); }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function amdDibujar(cv, k, notas, dev) {
  ripDibujar(cv, k && k.buf ? { buf: k.buf, cont: k.cont } : null, null, dev);
  if (!k || !notas || !notas.length) return;
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height;
  g.globalAlpha = 0.35; g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2); g.globalAlpha = 1;
  g.fillStyle = TEMA.ink || '#EEE';
  if (k.modo === 1) {
    const filas = [dev.params.nA, dev.params.nM, dev.params.nG].map(v => Math.round(+v));
    notas.forEach(n => {
      const fila = filas.indexOf(n.p); if (fila < 0) return;
      const x = Math.round(n.s / k.cont * W), h = (H2 - 8) / 3, y = 4 + fila * h;
      g.globalAlpha = 0.35 + 0.65 * n.v / 127; g.fillRect(Math.min(W - 3, x), y + 2, 3, h - 4);
    });
  } else {
    let lo = Infinity, hi = -Infinity; notas.forEach(n => { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); });
    lo -= 1; hi += 1;
    const fh = Math.max(2, Math.min(8, (H2 - 8) / (hi - lo + 1)));
    notas.forEach(n => {
      const x = n.s / k.cont * W, w = Math.max(2, n.l / k.cont * W), y = 4 + (hi - n.p) / (hi - lo) * (H2 - 8 - fh);
      g.globalAlpha = 0.45 + 0.55 * n.v / 127; g.fillRect(x, y, w, fh);
    });
    /* VOZ: encima, la curva de tono que ha oído */
    if (k.modo === 2 && k.v) {
      const V = k.v, s0 = tempoB2S(k.a), um = amdVozUmbral(dev.params);
      g.globalAlpha = 0.9; g.strokeStyle = TEMA.ink || '#EEE'; g.lineWidth = 1; g.beginPath();
      let dentro = false;
      for (let i = 0; i < V.n; i++) {
        if (!(V.c[i] >= um && V.p[i] > 0)) { dentro = false; continue; }
        const mm = 69 + 12 * Math.log2(V.p[i] / 440), bb = tempoS2B(s0 + i * AMDV.FP) - k.a;
        if (bb > k.cont) break;
        const x = bb / k.cont * W, y = 4 + (hi - mm) / (hi - lo) * (H2 - 8 - fh) + fh / 2;
        if (dentro) g.lineTo(x, y); else g.moveTo(x, y);
        dentro = true;
      }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
function amdPanelDestino(dev, apply) {
  const caja = el('div', 'ripdst');
  const fs = el('div', 'modrow');
  const kd = amdDstK(dev), lista = ripDestinos(dev);
  const sel = selRuta(dev, kd, apply, lista, T('Adónde va el clip MIDI'), 196);
  [...sel.options].forEach(op => { const x = lista.find(l => l[0] && l[0] === op.value); if (x) { op.textContent = x[1]; op.setAttribute('translate', 'no'); } });
  sel.setAttribute('aria-label', T('Destino'));
  fs.appendChild(sel);
  const fb = el('div', 'laifila');
  const tr = el('button', 'laigen'); tr.type = 'button'; tr.textContent = T('TRANSCRIBIR');
  tr.title = T('Escribe en el destino el clip MIDI de lo que suena en el clip de audio');
  tr.onclick = () => amdTranscribir(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(tr, 'boton|' + ref + '|automid|' + dev.id, null);
  fb.append(tr);
  const lin = el('div', 'riplin');
  caja.append(fs, fb, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    tr.disabled = AMDS.enMarcha || !ripPista(dev);
    const u = amdUltimo(dev);
    const t = u ? T('Último: {n} notas en {p}').replace('{n}', u.r.n).replace('{p}', u.t.name) : T('Todavía no ha transcrito nada');
    if (t !== ant) { ant = t; lin.textContent = t; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

})(); // ── fin de los nombres propios
