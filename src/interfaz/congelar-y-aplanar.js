/* ============================================================================
   CONGELAR Y APLANAR · la interfaz (15-nov-2026)
   El modelo y el motor, en el banner CONGELAR (delante del de PDC). Aquí, lo
   que se hace desde el menú de la pista:
   · CONGELAR renderiza fuera de línea la pista ENTERA —instrumento,
     dispositivos MIDI, cadena, automatización de sus dispositivos, retardos y
     colas— desde el pulso 0 hasta el final de su último clip más `CONG_COLA`
     segundos, con el render CRUDO de la exportación de DAWproject: la pista
     sola y antes del fader. Lo que queda en silencio delante y detrás se
     recorta. El resultado sustituye a la pista en el motor y lo de detrás de
     la cadena —fader, paneo, envíos, VCA, salida— sigue vivo. Un paso de
     deshacer, y DESCONGELAR lo quita.
   · APLANAR convierte la pista en una pista de audio con ese audio: sin
     instrumento ni efectos, con su fader, su paneo, sus envíos y su
     automatización de mezcla. Si estaba congelada y no ha cambiado, usa lo
     congelado; si no, lo renderiza antes.
   · APLANAR A PISTA NUEVA hace lo mismo en una pista de audio nueva debajo,
     con la mezcla copiada; la original se queda congelada y silenciada.
   Los clips del Lanzador no entran: el render es el del arreglo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { congEsSuyo, congClips, congNoPuede, congFin, congFirma, congVieja, congRenderizar, congFuentes, congSinEnvios, congHacer, congDescongelar, congItems, congBoton, olvidarPista });
const CONG_COLA = 10;          // segundos de cola detrás del último clip
const CONG_UMBRAL = 1e-5;      // −100 dBFS: lo que queda por debajo, delante y detrás, se recorta
const CONG_BUFS = new Set();   // los audios de los congelados de esta sesión: fuera del navegador
let CONG_EN_MARCHA = false;
/* El audio de un congelado no es una muestra del proyecto: no sale en el
   navegador ni en «Cargar muestra…». Al descongelar se queda en memoria (para
   rehacer) hasta que se liberan las muestras sin usar. */
function congEsSuyo(id) {
  return CONG_BUFS.has(id) || (typeof P !== 'undefined' && P && (P.tracks || []).some(t => t.cong && t.cong.bufId === id));
}
function congClips(t) { const c = congClip(t); return c ? [c] : []; }
/* Por qué una pista no se puede congelar, o null. */
function congNoPuede(t) {
  if (!t || (t.type !== 'midi' && t.type !== 'audio')) return T('sólo se congelan pistas MIDI y de audio');
  if (t.daux) return T('una Drum Aux no se congela: su pad sale vivo de la caja');
  if (t.type === 'midi' && !t.inst) return T('sin instrumento no suena: no hay nada que congelar');
  if (t.inst && t.inst.type === 'cvoltura') return T('CVoltura no suena: manda tensiones de control');
  if (P.tracks.some(x => x.daux && x.daux.track === t.id)) return T('saca pads por una Drum Aux, que tienen que seguir vivos');
  return null;
}
/* Hasta dónde se renderiza: el final del último clip que suena; con un
   secuenciador que genera sin clips —un euclídeo, un dispositivo MIDI que
   genera—, lo que exportaría la mezcla. */
function congFin(t) {
  let fin = 0;
  (t.clips || []).forEach(c => { if (!c.mute) fin = Math.max(fin, c.start + c.len); });
  const gen = devsDe(t, 'midi').some(d => d.on !== false && MIDIFX[d.type] && MIDIFX[d.type].gen) || !!tbsVirtual(t);
  if (gen) fin = Math.max(fin, rangoExport('todo').b);
  return fin;
}
/* La huella de lo que suena en la pista, sin su mezcla: lo que, si cambia,
   deja el audio congelado atrás. Las claves que empiezan por `_` son de la
   sesión y no cuentan. */
const congSinMezcla = auto => { const o = {}; for (const k in (auto || {})) if (k !== 'vol' && k !== 'pan' && !/^send\d+$/.test(k)) o[k] = auto[k]; return o; };
const congMezcla = auto => { const o = {}; for (const k in (auto || {})) if (k === 'vol' || k === 'pan' || /^send\d+$/.test(k)) o[k] = auto[k]; return o; };
function congFirma(t) {
  const o = { ty: t.type, i: t.inst, ch: t.chain, mc: t.midiChain, cl: t.clips, au: congSinMezcla(t.auto), g: false,   // era el groove de la pista: se deja en false para no descongelar nada
    te: tempoFirma(P.tempo), bpm: P.bpm, cm: P.compases, gr: P.groove,
    tp: t.type === 'midi' && !t.sinTransp && P.transp ? [P.transp.mute, P.transp.pasos] : null };
  const s = JSON.stringify(o, (k, v) => (k && k[0] === '_') ? undefined : v);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + ':' + s.length;
}
/* ¿Ha cambiado desde que se congeló? Se mira una vez por versión del
   proyecto (`MCP_VER` sube en cada cambio): la cabecera se repinta a menudo. */
const CONG_VISTA = new Map();
function congVieja(t) {
  if (!t || !t.cong) return false;
  const m = CONG_VISTA.get(t.id);
  if (m && m.v === MCP_VER && m.k === t.cong) return m.r;
  const r = congFirma(t) !== t.cong.firma;
  CONG_VISTA.set(t.id, { v: MCP_VER, k: t.cong, r });
  return r;
}
/* El render. Devuelve `{buf, a, len, firma}` o `{vacio: true}`. La copia que se
   renderiza va sin marca (`cong: null`): congelar otra vez una congelada es
   renderizar lo vivo. */
async function congRenderizar(t, aviso) {
  const fin = congFin(t);
  if (!(fin > 0)) return { vacio: true };
  const firma = congFirma(t);
  const sr = ctx.sampleRate;
  const r = await renderRango(sr, 0, fin, CONG_COLA, t, aviso, null, { cong: null });
  const nc = r.numberOfChannels, chs = [];
  for (let c = 0; c < nc; c++) chs.push(r.getChannelData(c));
  let i0 = -1, i1 = -1;
  for (let i = 0; i < r.length && i0 < 0; i++) for (let c = 0; c < nc; c++) if (Math.abs(chs[c][i]) > CONG_UMBRAL) { i0 = i; break; }
  if (i0 < 0) return { vacio: true };
  for (let i = r.length - 1; i >= i0 && i1 < 0; i--) for (let c = 0; c < nc; c++) if (Math.abs(chs[c][i]) > CONG_UMBRAL) { i1 = i; break; }
  /* Unos milisegundos de margen a cada lado: el anticlic del lector cae en
     silencio y no en el primer golpe. */
  let s0 = Math.max(0, i0 - Math.round(0.01 * sr)), s1 = Math.min(r.length, i1 + 1 + Math.round(0.05 * sr));
  /* (20-dic-2026) Un render grande (más de 8 M de muestras: minutos de
     pista) que casi no se recorta se queda tal cual, sin copiarlo: congelar
     una pista de una hora tenía en la página dos copias de 1,4 GB (Labsubs,
     con el proyecto de 200 pistas). Lo de delante y detrás es silencio. */
  let buf;
  if (r.length * nc > (1 << 23) && (s0 + r.length - s1) * 10 < r.length) { buf = r; s0 = 0; s1 = r.length; }
  else {
    buf = new AudioBuffer({ length: s1 - s0, sampleRate: sr, numberOfChannels: nc });
    for (let c = 0; c < nc; c++) buf.copyToChannel(chs[c].subarray(s0, s1), c);
  }
  const seg0 = tempoB2S(0) + s0 / sr;
  const a = tempoS2B(seg0);
  const len = tempoS2B(seg0 + (s1 - s0) / sr) - a;
  return { buf, a, len, firma };
}
/* Las pistas y retornos que tienen que sonar en el render CRUDO de `t` para
   que sus cadenas laterales disparen como en vivo (`renderRangoEn`). `devs`,
   los dispositivos de lo que se renderiza. Devuelve `{sonar, retSon}`: ids, e
   índices de los retornos que suenan. La red se recorre entera: un grupo
   fuente trae sus pistas; un retorno, lo que le envía; y cada cosa que suena,
   las fuentes de sus propias cadenas laterales —salvo si está congelada, que
   ya las lleva dentro—. Lo silenciado no entra, ni la propia `t`. */
function congFuentes(P, t, devs) {
  const rets = P.returns || [], porId = new Map();
  P.tracks.forEach(x => porId.set(x.id, x)); rets.forEach(x => porId.set(x.id, x));
  const fuentes = lista => lista.filter(d => d.on !== false && DEVICES[d.type] && DEVICES[d.type].sc && d.sc != null).map(d => d.sc);
  const sonar = new Set(), cola = [];
  const meter = id => {
    const x = porId.get(id);
    if (!x || id === t.id || sonar.has(id) || muteEfectivo(x, P)) return;
    sonar.add(id); cola.push(id);
  };
  fuentes(devs).forEach(meter);
  while (cola.length) {
    const id = cola.shift(), x = porId.get(id);
    if (!congActiva(x)) fuentes(devsDe(x)).filter(f => f !== id).forEach(meter);
    if (x.type === 'group') P.tracks.forEach(y => { if (y.dest === id) meter(y.id); });
    const ri = rets.indexOf(x);
    if (ri >= 0) P.tracks.forEach(y => {
      if ((y.sends && y.sends[ri] > 0.001) || (y.auto && y.auto['send' + ri])) meter(y.id);
    });
  }
  const retSon = new Set();
  rets.forEach((r, i) => { if (sonar.has(r.id)) retSon.add(i); });
  return { sonar, retSon };
}
/* La automatización sin los envíos a retornos que no suenan: un carril
   pisaría el envío puesto a cero. */
function congSinEnvios(auto, retSon) {
  const o = {};
  for (const k in (auto || {})) { const m = /^send(\d+)$/.exec(k); if (!m || retSon.has(+m[1])) o[k] = auto[k]; }
  return o;
}
/* Un clip de audio de verdad con lo congelado: lo que deja APLANAR. */
function congClipReal(t) {
  const k = t.cong;
  return { id: uid('c'), name: (t.name || 'audio') + ' ❄', bufId: k.bufId, start: k.a, offset: 0, len: k.len,
    loop: false, loopLen: k.len, loopA: 0, fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: P.bpm, transpose: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } };
}
/* APLANAR en su sitio: la pista pasa a ser de audio. Se queda con su nombre,
   su color, su fader, su paneo, sus envíos, su salida y su automatización de
   mezcla; lo demás —instrumento, dispositivos MIDI y efectos— ya está dentro
   del audio. Los clips del Lanzador que no son audio se van. */
function congAplanarEn(t) {
  const c = congClipReal(t);
  t.type = 'audio'; t.inst = null; t.midiChain = []; t.chain = []; t.clips = [c];
  t.slots = (t.slots || []).map(s => (s && s.bufId) ? s : null);
  t.auto = congMezcla(t.auto);
  if (t.autoView && !t.auto[t.autoView]) t.autoView = null;
  if (!t.input) t.input = { dev: '', ch: 0, stereo: false, mon: false };
  delete t.midiOut; delete t.sinTransp; delete t.cong;
  t.arm = false;
  return c;
}
/* APLANAR A PISTA NUEVA: una de audio debajo, con la mezcla copiada; la
   original, congelada y silenciada, por si se quiere volver. */
function congAplanarNueva(t) {
  const n = newTrack('audio', (t.name || 'audio') + ' (' + T('aplanada') + ')', P.tracks.length);
  Object.assign(n, { color: t.color, h: t.h, vol: t.vol, pan: t.pan, sends: (t.sends || []).slice(), dest: t.dest, out: t.out,
    auto: JSON.parse(JSON.stringify(congMezcla(t.auto))) });
  if (t.vcas) n.vcas = t.vcas.slice();
  n.clips = [congClipReal(t)];
  P.tracks.splice(P.tracks.indexOf(t) + 1, 0, n);
  t.mute = true;
  return n;
}
/* La que hace las tres cosas, a una pista o a varias, con un solo paso de
   deshacer al final: renderizar es asíncrono, y el proyecto no se toca hasta
   tener todos los audios. `modo`: 'cong', 'aplanar' o 'nueva'. */
async function congHacer(lista, modo) {
  if (CONG_EN_MARCHA) { toast('Ya hay una pista congelándose'); return; }
  const ok = [];
  lista.forEach(t => { const m = congNoPuede(t); if (m) toast('«' + t.name + '»: ' + m, 6000); else ok.push(t); });
  if (!ok.length) return;
  CONG_EN_MARCHA = true;
  const hechos = [];
  try {
    for (let k = 0; k < ok.length; k++) {
      const t = ok[k];
      /* Aplanar una congelada que no ha cambiado no vuelve a renderizar. */
      if (modo !== 'cong' && congActiva(t) && !congVieja(t)) { hechos.push({ t }); continue; }
      const etq = T('Congelando') + ' «' + t.name + '»' + (ok.length > 1 ? ' (' + (k + 1) + '/' + ok.length + ')' : '');
      toast(etq + '…', 60000);
      await new Promise(r => setTimeout(r, 20));     // deja pintar el aviso
      const r = await congRenderizar(t, f => toast(etq + ' · ' + Math.round(clamp(f, 0, 1) * 100) + ' %', 60000));
      if (r.vacio) { toast(T('«{p}» no suena: no hay nada que congelar').replace('{p}', t.name), 6000); continue; }
      hechos.push({ t, r });
    }
  } catch (e) {
    CONG_EN_MARCHA = false;
    toast(T('No se pudo congelar: ') + (e && e.message || e), 7000);
    return;
  }
  CONG_EN_MARCHA = false;
  if (!hechos.length) return;
  H.push();
  let nueva = null;
  hechos.forEach(x => {
    const t = x.t;
    if (!P.tracks.includes(t)) return;       // borrada mientras se renderizaba
    if (x.r) {
      const id = addBuffer(x.r.buf, (t.name || 'audio') + ' ❄');
      CONG_BUFS.add(id);
      t.cong = { bufId: id, a: x.r.a, len: x.r.len, firma: x.r.firma };
    }
    if (modo === 'aplanar') congAplanarEn(t);
    else if (modo === 'nueva') nueva = congAplanarNueva(t);
  });
  if (nueva) {
    V.selTrack = P.tracks.indexOf(nueva); V.selKind = 'trk';
    V.pistasSel.clear(); V.pistasSel.add(nueva.id);
  }
  E.rehacer(); renderAll();          // UN CAMBIO, SU PISTA: sólo las que se congelan
  const n = hechos.length;
  toast(modo === 'cong' ? T(n === 1 ? 'Pista congelada' : '{n} pistas congeladas').replace('{n}', n)
    : T(n === 1 ? 'Pista aplanada' : '{n} pistas aplanadas').replace('{n}', n), 4000);
}
function congDescongelar(lista) {
  lista = lista.filter(t => t.cong);
  if (!lista.length) return;
  H.push();
  lista.forEach(t => { delete t.cong; });
  E.rehacer(); renderAll();
  toast(T(lista.length === 1 ? 'Pista descongelada' : '{n} pistas descongeladas').replace('{n}', lista.length));
}
/* Las entradas del menú de la pista. Con varias, el rótulo lleva cuántas y va
   ya traducido (el quinto elemento). */
function congItems(sel) {
  const n = sel.length, rot = x => n > 1 ? T(x) + ' (' + n + ' ' + T('pistas') + ')' : T(x);
  const cong = sel.filter(t => t.cong), viejas = cong.filter(congVieja);
  const it = [];
  if (cong.length < n) it.push([rot('Congelar pista'), () => congHacer(sel.filter(t => !t.cong), 'cong'), null, null, 1]);
  if (viejas.length) it.push([rot('Volver a congelar'), () => congHacer(viejas, 'cong'), null, null, 1]);
  if (cong.length) it.push([rot('Descongelar pista'), () => congDescongelar(cong), null, null, 1]);
  it.push([rot('Aplanar'), () => congHacer(sel, 'aplanar'), null, null, 1]);
  it.push([rot('Aplanar a pista nueva'), () => congHacer(sel, 'nueva'), null, null, 1]);
  return it;
}
/* El ❄ de la cabecera: su rótulo y su nota. */
function congBoton(b, t) {
  const vieja = congVieja(t), viva = !congActiva(t);
  b.classList.toggle('vieja', vieja || viva);
  b.title = viva ? T('Congelada, pero falta su audio: suena viva')
    : vieja ? T('Congelada · ha cambiado desde que se congeló: vuelve a congelarla')
      : T('Congelada: suena su audio renderizado. Clic para descongelar o aplanar');
  b.onclick = e => { e.stopPropagation(); menu(e, congItems([t])); };
}
/* CONGELAR Y APLANAR · su inglés. */
Object.assign(EN, {
  'Congelar pista': 'Freeze track', 'Volver a congelar': 'Freeze again', 'Descongelar pista': 'Unfreeze track',
  'Aplanar': 'Flatten', 'Aplanar a pista nueva': 'Flatten to new track', 'aplanada': 'flattened', 'congelada': 'frozen',
  'Congelando': 'Freezing', 'Ya hay una pista congelándose': 'A track is already being frozen',
  '«{p}» no suena: no hay nada que congelar': '“{p}” makes no sound: there is nothing to freeze',
  'No se pudo congelar: ': 'Could not freeze: ',
  'Pista congelada': 'Track frozen', '{n} pistas congeladas': '{n} tracks frozen',
  'Pista aplanada': 'Track flattened', '{n} pistas aplanadas': '{n} tracks flattened',
  'Pista descongelada': 'Track unfrozen', '{n} pistas descongeladas': '{n} tracks unfrozen',
  'sólo se congelan pistas MIDI y de audio': 'only MIDI and audio tracks can be frozen',
  'una Drum Aux no se congela: su pad sale vivo de la caja': 'a Drum Aux is not frozen: its pad comes live from the drum machine',
  'sin instrumento no suena: no hay nada que congelar': 'without an instrument it makes no sound: there is nothing to freeze',
  'CVoltura no suena: manda tensiones de control': 'CVoltura makes no sound: it sends control voltages',
  'saca pads por una Drum Aux, que tienen que seguir vivos': 'it sends pads out through a Drum Aux, which have to stay live',
  'Congelada, pero falta su audio: suena viva': 'Frozen, but its audio is missing: it plays live',
  'Congelada · ha cambiado desde que se congeló: vuelve a congelarla': 'Frozen · it has changed since it was frozen: freeze it again',
  'Congelada: suena su audio renderizado. Clic para descongelar o aplanar': 'Frozen: its rendered audio plays. Click to unfreeze or flatten',
  'Pista congelada: sus clips del Lanzador no suenan': 'Frozen track: its Launcher clips do not play'
});

/* Al borrar una pista hay que soltar lo que apuntaba a ella: las que salían a
   ese grupo vuelven al máster y los compresores que la usaban de disparo pasan
   a disparo interno. Sin esto quedan referencias muertas en el archivo. */
function olvidarPista(t) {
  let sueltas = 0, disparos = 0;
  P.tracks.concat(P.returns).forEach(x => {
    if (x.dest === t.id) { x.dest = null; sueltas++; }
    devsDe(x, 'audio').forEach(d => { if (d.sc === t.id) { d.sc = null; disparos++; } });
  });
  devsDe(P.master, 'audio').forEach(d => { if (d.sc === t.id) { d.sc = null; disparos++; } });
  /* Y sale de su grupo de mezcla; uno que se queda con una pista se deshace. */
  enlaceSacar(t); enlaceLimpiar();
  /* La caja se va: sus Drum Aux se quedan sin pad. */
  P.tracks.forEach(x => { if (x.daux && x.daux.track === t.id) { x.daux.track = null; x.daux.nota = null; } });
  if (sueltas || disparos) toast(
    (sueltas ? sueltas + ' pista(s) vuelven al máster' : '') +
    (sueltas && disparos ? ' · ' : '') +
    (disparos ? disparos + ' compresor(es) pasan a disparo interno' : ''), 5000);
}

})(); // ── fin de los nombres propios
