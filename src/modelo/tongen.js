/* ============================ TONGEN ============================
   El generador de señales de prueba (10-oct-2026, pedido por Lord Labsubs,
   que le puso el nombre): ruidos de colores, formas de onda, impulsos y
   barridos. A diferencia de los otros Generadores, SUENA EN VIVO en la cadena
   —sumado a lo que llega a la pista o en su lugar— y, además, VOLCAR lo deja
   en un clip de audio de su pista. El sonido es el worklet `tongen-proc`
   (banner TONGEN del worklet); aquí, el panel y el volcado.
   VOLCAR renderiza un TonGen aparte en un contexto fuera de línea (en su
   marco, `marcoDeRender`) con los mandos de este: no depende de lo que haya en
   la pista ni de la cadena. Lo que dura: los compases elegidos desde el compás
   del cabezal o, con BARRIDO, UN barrido entero —que empieza con el clip, para
   que un riser acabe donde acaba el clip—. El clip va sin flux, porque ya está
   al tempo del proyecto, y por los volcados de siempre (`volcarDesde`,
   `volcarClip`): el arreglo o, con el Lanzador delante, un hueco.
   ================================================================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { tgTipo, tgFrec, tgVolcar, tgPanelTipo, tgPanelVolcar, mhPista, mhClips, mhNotas, mhUltimo, mhColocar, mhDonde });
Object.defineProperties(globalThis, { TG_TIPOS: { get: () => TG_TIPOS, enumerable: true, configurable: true }, TG_VCMP: { get: () => TG_VCMP, enumerable: true, configurable: true }, TG: { get: () => TG, enumerable: true, configurable: true }, MH_RES: { get: () => MH_RES, enumerable: true, configurable: true }, MH_VCMP: { get: () => MH_VCMP, enumerable: true, configurable: true } });
const TG_TIPOS = ['BLANCO', 'ROSA', 'MARRÓN', 'AZUL', 'VIOLETA', 'POLVO', 'SENO', 'TRIÁNGULO', 'DIENTE', 'CUADRADA', 'IMPULSOS', 'BARRIDO'];
const TG_GRUPOS = [['Ruidos', [0, 1, 2, 3, 4, 5]], ['Formas de onda', [6, 7, 8, 9]], ['Medida', [10, 11]]];
const TG_VCMP = [1, 2, 4, 8, 16, 32];
const TG = { enMarcha: false };
const TG_DEF = k => DEVICES.tongen.p.find(x => x.k === k);
function tgTipo(dev) { return clamp(Math.round(+dev.params.tipo || 0), 0, TG_TIPOS.length - 1); }
/* La pista donde está, si lleva clips de audio: ahí cae lo volcado. */
function tgPista(dev) {
  const c = rndCanal(dev);
  return c && (P.tracks || []).includes(c) && clipsDeAudio(c) ? c : null;
}
/* Una frecuencia con la nota más cercana y lo que se aparta, en cents. */
function tgFrec(v) {
  v = +v;
  const hz = v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : v.toFixed(v >= 100 ? 0 : 1) + ' Hz';
  const m = 69 + 12 * Math.log2(v / 440), k = Math.round(m), ct = Math.round((m - k) * 100);
  return hz + ' · ' + noteName(k) + (ct ? (ct > 0 ? ' +' : ' −') + Math.abs(ct) : '');
}
/* Lo que se va a volcar: pulsos y segundos, desde `at`. */
function tgTramo(dev, at) {
  const p = dev.params, barr = tgTipo(dev) === 11;
  if (barr && Math.round(+p.sinc) !== 1) {
    const seg = Math.max(0.01, +p.seg);
    return { lenB: tempoS2B(tempoB2S(at) + seg) - at, seg, comp: null };
  }
  const N = barr ? TG_CMP_N[clamp(Math.round(+p.cmp || 0), 0, TG_CMP_N.length - 1)] : TG_VCMP[clamp(Math.round(+p.vcmp || 0), 0, TG_VCMP.length - 1)];
  const lenB = N * (barraEn(at).n || P.sigN || 4);
  return { lenB, seg: E.durEntre(at, at + lenB), comp: N };
}
/* El audio de un TonGen con los mandos `p` durante `seg` segundos, en un
   contexto aparte. Sin entrada; con BARRIDO, en segundos y desde el principio. */
async function tgRender(p, seg, sr) {
  const marco = marcoDeRender();
  try {
    const oc = new marco.OAC(2, Math.max(1, Math.ceil(seg * sr)), sr);
    await loadWorklet(oc);
    const p0 = Object.assign({}, p, { ent: 1, cuando: 0 });
    if (Math.round(+p0.tipo) === 11) { p0.sinc = 0; p0.seg = seg; }
    const h = DEVICES.tongen.build(oc, null, { params: p0 });
    Object.keys(p0).forEach(k => h.set(k, p0[k]));
    h.out.connect(oc.destination);
    await sincronizarWorklets(oc);
    return bufferDePagina(await oc.startRendering(), 0);
  } finally { marco.quitar(); }
}
/* VOLCAR: un paso de deshacer. */
async function tgVolcar(dev) {
  if (TG.enMarcha) return null;
  const t = tgPista(dev);
  if (!t) { toast(T('TonGen vuelca a clips de audio: ponlo en una pista de audio')); return null; }
  const at = volcarDesde(), tr = tgTramo(dev, at), tipo = tgTipo(dev);
  TG.enMarcha = true;
  let buf;
  try { buf = await tgRender(dev.params, tr.seg, ctx.sampleRate); }
  catch (e) { console.error(e); toast(T('No se ha podido volcar')); return null; }
  finally { TG.enMarcha = false; }
  H.push();
  const nombre = 'TonGen · ' + T(TG_TIPOS[tipo]);
  const id = addBuffer(buf, nombre);
  const c = { name: nombre, bufId: id, start: at, offset: 0, len: tr.lenB, loop: false, loopA: 0, loopLen: tr.lenB,
    fin: 0, fout: 0, gain: 0, warp: false, algo: 'gr', clipBpm: tempoEn(at), transpose: 0 };
  const donde = volcarClip(t, c, at);
  renderAll();
  toast(T('Volcado: {n}').replace('{n}', nombre) + (!lzDelante() ? ' · ' + T('en el compás') + ' ' + (barraEn(at).bar + 1) : '') + donde);
  return c;
}

/* ---- el panel ----
   SEÑAL lleva el desplegable del tipo —doce, en tres grupos: con más de diez,
   un botón no se puede usar— y, al lado, sólo los mandos de ese tipo (el
   `layout` se rehace al cambiarlo). SALIDA, el nivel y cómo entra. VOLCAR, los
   compases —con BARRIDO, el barrido entero— y el botón. */
function tgPanelTipo(dev, apply) {
  const caja = el('div', 'tgcaja');
  const lista = [];
  TG_GRUPOS.forEach(([g, l]) => l.forEach(i => lista.push([i, T(TG_TIPOS[i]), g])));
  const fs = el('div', 'modrow');
  const sel = selParam(TG_DEF('tipo'), dev, apply, lista, { estilo: 'width:150px' });
  sel.setAttribute('aria-label', T('Señal'));
  fs.appendChild(sel);
  const lin = el('div', 'tglin');
  lin.textContent = T(TG_AYUDA[tgTipo(dev)]);
  caja.append(fs, lin);
  return caja;
}
const TG_AYUDA = [
  'Todas las frecuencias con la misma energía: suena brillante',
  'La misma energía por octava: el de calibrar una mezcla',
  'Cae 6 dB por octava: grave, como un rumor',
  'Sube 3 dB por octava: agudo y fino',
  'Sube 6 dB por octava: casi sólo agudos',
  'Chasquidos sueltos al azar, como el polvo de un vinilo',
  'Un tono puro',
  'Pocos armónicos impares, suaves',
  'Todos los armónicos',
  'Armónicos impares; la anchura cambia cuáles',
  'Un golpe de una muestra cada tanto: para oír colas y ecos',
  'Un seno que va de una frecuencia a otra y vuelve a empezar'
];
function tgPanelVolcar(dev, apply) {
  const caja = el('div', 'tgdst');
  const barr = tgTipo(dev) === 11;
  const fs = el('div', 'modrow');
  if (!barr) {
    const s = selParam(TG_DEF('vcmp'), dev, apply, TG_VCMP.map((n, i) => [i, n + ' ' + T('comp.')]), { estilo: 'width:96px' });
    s.title = T('Compases que se vuelcan, desde el compás del cabezal');
    fs.appendChild(s);
  }
  const b = el('button', 'laigen'); b.type = 'button'; b.textContent = T('VOLCAR');
  b.title = T('Deja lo que suena en un clip de audio de esta pista, desde el compás del cabezal');
  b.onclick = () => tgVolcar(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(b, 'boton|' + ref + '|tongen|' + dev.id, null);
  fs.appendChild(b);
  const lin = el('div', 'tglin');
  caja.append(fs, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    b.disabled = TG.enMarcha || !tgPista(dev);
    const tx = !tgPista(dev) ? T('TonGen vuelca a clips de audio: ponlo en una pista de audio')
      : TG.enMarcha ? T('Volcando…')
        : barr ? T('Un barrido entero: {s} s').replace('{s}', tgTramo(dev, volcarDesde()).seg.toFixed(2))
          : T('Apágalo después para oír sólo el clip');
    if (tx !== ant) { ant = tx; lin.textContent = tx; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

/* ======================= MARKOV Y HARMOCLIP =======================
   Los dos generadores de notas (10-oct-2026, pedidos por Lord Labsubs, que
   les puso el nombre a HarmoClip). Van en la cadena de una pista MIDI, como
   los otros Generadores, y trabajan con los clips MIDI de esa pista.

   MARKOV aprende de unos clips —los elegidos de su pista o, si no hay
   ninguno, todos los suyos; o de un .mid— y escribe un clip nuevo «al estilo
   de»: una cadena de Markov para la ALTURA (cada acontecimiento es el acorde
   que empieza en un mismo instante, una nota o varias) y otra, aparte, para el
   RITMO (lo que hay hasta el siguiente y cuánto dura). El ORDEN es cuántos
   acontecimientos de antes miran las dos: con 1 inventa más; con 4 se parece
   mucho al original. Si un contexto no sale en lo aprendido, mira uno menos
   (hasta ninguno, que es sortear entre todo lo aprendido). Todo sale de la
   semilla: la misma da lo mismo. ESCALA lo deja tal cual o lo lleva a la del
   proyecto con `snapToKey`. Lo generado no se aprende: los clips de Markov
   llevan `c.markov` y se saltan.

   HARMOCLIP lee una melodía —el clip elegido de su pista, el del cabezal o el
   primero— y le pone ACORDES, BAJO o LOS DOS, cada uno en la pista que se
   elija (como en Ripper: una MIDI nueva debajo, con un instrumento de la casa,
   o una que haya). La tonalidad es la del proyecto; en Cromática, la que
   suena (Krumhansl sobre lo que dura cada nota). Los acordes se apilan por
   terceras sobre cada grado de la escala —tríadas, cuatriadas o suspendidos—
   y se eligen todos a la vez (Viterbi): cada uno por las notas de la melodía
   que caen en su tramo —pesando lo que duran y si empiezan en él— y el paso de
   uno a otro por las cadencias de siempre —quinta abajo, grado vecino, el
   primero y el último en la tónica—. VARIACIÓN mete azar con semilla en esa
   cuenta: a 0, siempre la misma armonía. Las voces se enlazan buscando el
   movimiento más corto.

   Lo de los dos: el clip nuevo sustituye en su sitio al último que hizo ese
   mismo dispositivo si sigue donde lo dejó —para oír variantes con OTRA—, y si
   se ha movido o borrado, se pone uno nuevo. Un paso de deshacer.
   ================================================================ */
const MH_RES = new Map();                    // dev.id → lo último que hizo
const MH_VCMP = [1, 2, 4, 8, 16];
/* La pista donde está, si es MIDI. */
function mhPista(dev) {
  const c = rndCanal(dev);
  return c && (P.tracks || []).includes(c) && c.type === 'midi' ? c : null;
}
/* Los clips MIDI de una pista, en el arreglo y en el Lanzador, con su sitio. */
function mhClips(t) {
  const l = t.clips.filter(c => c.notes).map(c => ({ t, c, slot: null }));
  (t.slots || []).forEach((c, s) => { if (c && c.notes) l.push({ t, c, slot: s }); });
  return l;
}
/* Las notas que suenan de un clip: del contenido, la entrada y una vuelta. */
function mhNotas(c) {
  const fin = bucCont(c);
  return (c.notes || []).filter(n => n.s >= -1e-9 && n.s < fin - 1e-9).map(n => ({ p: n.p, s: n.s, l: Math.min(n.l, fin - n.s), v: n.v == null ? 100 : n.v }))
    .sort((a, b) => a.s - b.s || a.p - b.p);
}
/* ¿Sigue en su sitio lo último que hizo un dispositivo con la clave `k`? */
function mhUltimo(dev, k) {
  const r = MH_RES.get(dev.id), x = r && r[k]; if (!x) return null;
  const t = (P.tracks || []).find(y => y.id === x.tid); if (!t) return null;
  const c = t.clips.find(y => y.id === x.cid);
  if (c) return c.start === x.at ? { t, c, slot: null } : null;
  const s = (t.slots || []).findIndex(y => y && y.id === x.cid);
  return s >= 0 && s === x.slot ? { t, c: t.slots[s], slot: s } : null;
}
/* Deja el clip `c` en `t`: en el sitio de `prev` si lo hay; si no, en `slot`
   del Lanzador o en el pulso `at`. Devuelve dónde quedó. */
function mhColocar(t, c, at, slot, prev) {
  if (prev && prev.t === t) {
    if (prev.slot != null) { c.start = 0; t.slots[prev.slot] = c; return { slot: prev.slot, at: 0 }; }
    c.start = prev.c.start; t.clips[t.clips.indexOf(prev.c)] = c; return { slot: null, at: c.start };
  }
  if (slot != null && P.lanz) {
    const sl = lzAsegurar(t), ti = P.tracks.indexOf(t);
    const s = slot < sl.length && !sl[slot] ? slot : lzHuecoLibre(ti);
    c.start = 0; t.slots[s] = c; return { slot: s, at: 0 };
  }
  c.start = at; t.clips.push(c); return { slot: null, at };
}
function mhDonde(x) {
  return x.slot != null ? T('en el Lanzador, escena') + ' ' + P.lanz.escenas[x.slot].name : T('en el compás') + ' ' + (barraEn(x.at).bar + 1);
}

})(); // ── fin de los nombres propios
