/* ============================================================================
   Consolidar
   Funde la selección en un solo audio, con el render offline que ya existe.
   Lo que se hornea es el CONTENIDO —warp, transposición, ganancia del clip,
   fundidos y las repeticiones del bucle—, no la cadena de efectos de la pista
   ni su fader: si no, consolidar dos veces acumularía el mismo compresor dos
   veces y el resultado dejaría de poder mezclarse.
   En una pista de audio sustituye a los clips.
   En una pista MIDI NO se renderiza nada (15-nov-2026; Lord Labsubs: «debería
   limitarse a convertir los clips MIDI seleccionados en uno solo, pero lo que
   hace es crear una versión renderizada en audio en una nueva pista»). Antes
   el resultado iba a una pista de audio nueva y el MIDI se silenciaba: eso es
   congelar, no consolidar. Ahora los clips se funden en UN clip MIDI que
   ocupa de la primera nota del primero al final del último, con lo que suena
   —`consolidarMidi`—.
   ========================================================================== */
async function consolidar() {
  const g = selectedClips();
  if (!g.length) { toast('Selecciona los clips que quieres fundir en uno'); return; }
  const t = (selClip() && selClip().t) || g[0].t;
  const dentro = g.filter(x => x.t === t);
  if (dentro.length !== g.length) toast(T('Consolido sólo los de «') + t.name + '»: una pista cada vez', 5000);
  const a = Math.min(...dentro.map(x => x.c.start));
  const b = Math.max(...dentro.map(x => x.c.start + x.c.len));
  if (b - a < 0.01) { toast('La selección no tiene duración'); return; }
  if (t.type === 'midi') { consolidarMidi(t, dentro, a, b); return; }

  const antes = P.tracks.map(x => ({ x, mute: x.mute, solo: x.solo, chain: x.chain, vol: x.vol, pan: x.pan, sends: x.sends, dest: x.dest }));
  toast(T('Consolidando ') + dentro.length + ' clip(s)…');
  let buf;
  try {
    /* Se renderiza con TODO lo demás mudo y la pista objetivo desnuda: sin
       cadena, sin fader, sin paneo, sin envíos y fuera de su grupo. Así lo que
       sale es el contenido, no la mezcla. */
    P.tracks.forEach(x => {
      if (x === t) { x.mute = false; x.solo = false; x.chain = []; x.vol = 0; x.pan = 0; x.sends = (x.sends || []).map(() => 0); x.dest = null; }
      else { x.mute = true; x.solo = false; }
    });
    const guardaM = P.master.chain; P.master.chain = [];
    t._acNo = true;      // su automatización de clip va al clip nuevo: no se hornea en el audio
    try { buf = await renderRango(ctx.sampleRate, a, b, 0.05, null); }
    finally { P.master.chain = guardaM; delete t._acNo; }
  } catch (e) {
    antes.forEach(o => Object.assign(o.x, { mute: o.mute, solo: o.solo, chain: o.chain, vol: o.vol, pan: o.pan, sends: o.sends, dest: o.dest }));
    E.rebuild(); toast(T('No se pudo consolidar: ') + e.message, 7000); return;
  }
  antes.forEach(o => Object.assign(o.x, { mute: o.mute, solo: o.solo, chain: o.chain, vol: o.vol, pan: o.pan, sends: o.sends, dest: o.dest }));

  H.push();
  const id = addBuffer(buf, (t.name || 'audio') + ' consolidado');
  const len = b - a;
  const nuevo = {
    id: uid('c'), name: (dentro[0].c.name || t.name) + ' ✱', bufId: id,
    start: a, offset: 0, len, loop: false, loopLen: len, fin: 0, fout: 0,
    gain: 0, warp: false, algo: 'gr', clipBpm: P.bpm, transpose: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
  };
  { const au = acConsolidar(t, dentro.map(x => x.c), a, b); if (au) nuevo.auto = au; }
  const fuera = new Set(dentro.map(x => x.c.id));
  t.clips = t.clips.filter(c => !fuera.has(c.id));
  t.clips.push(nuevo);
  setSelection([nuevo.id], nuevo.id);
  E.rebuild(); renderAll();
  toast(dentro.length + ' clip(s) fundidos en uno de ' + len.toFixed(2) + ' pulsos', 6000);
}

/* CONSOLIDAR MIDI. Los clips de la pista se sustituyen por UNO, sin bucle,
   que va de `a` a `b` y lleva dentro lo que sonaba, ya desplegado: cada nota
   donde la ponía `gatherMidi` —el mismo reparto en pases de `bucPases`, la
   misma ventana de contenido por pase y el mismo recorte de la duración al
   final del pase y del clip— pero SIN groove, que lo vuelve a poner el motor
   al reproducir; aplicarlo aquí lo pondría dos veces. Lo mismo la pista de
   transposición: se aplica al sonar, no se hornea.
   Un clip silenciado no suena, así que no aporta nada: se va con los demás.
   Los CONTINUOS se despliegan igual. `scheduleCC` interpola entre puntos y
   sostiene el primero y el último, y al dar la vuelta un bucle salta de golpe
   al valor del principio; por eso cada pase deja un punto en su principio y
   otro en su final con el valor que tenía ahí, y dos puntos en el mismo pulso
   son un escalón —el bucle del planificador se queda con el segundo—. En un
   hueco entre clips el planificador no manda nada y el instrumento se queda
   con el último valor: por eso cada pase repite antes el último punto, en su
   mismo pulso, y el hueco queda plano en vez de hacer una rampa. */
function ccValorEn(pts, local) {
  let v = pts[0].v, i = 0;
  while (i < pts.length && pts[i].b <= local) { v = pts[i].v; i++; }
  if (i > 0 && i < pts.length) {
    const p0 = pts[i - 1], p1 = pts[i];
    v = p0.v + (p1.v - p0.v) * (local - p0.b) / Math.max(1e-9, p1.b - p0.b);
  }
  return v;
}
function consolidarMidi(t, dentro, a, b) {
  const r6 = x => Math.round(x * 1e6) / 1e6;
  const orden = dentro.slice().sort((x, y) => x.c.start - y.c.start);
  const notas = [], cc = {};
  orden.forEach(({ c: cl }) => {
    if (cl.mute) return;
    const cA = cl.start, cB = cl.start + cl.len;
    bucPases(cl).forEach(pz => {
      const base = cA + pz.b0, anc = pz.b1 - pz.b0;
      if (base >= cB || anc <= 1e-9) return;
      (cl.notes || []).forEach(nt => {
        if (nt.s < pz.c0 - 1e-9 || nt.s >= pz.c0 + anc - 1e-9) return;
        const recta = base + (nt.s - pz.c0);
        notas.push(Object.assign({}, nt, {
          s: r6(recta - a),
          l: r6(Math.max(0.02, Math.min(nt.l, cB - recta, base + anc - recta)))
        }));
      });
      for (const k in (cl.cc || {})) {
        const pts = cl.cc[k]; if (!pts || !pts.length) continue;
        const o = cc[k] || (cc[k] = []);
        /* El valor de antes se sostiene hasta aquí: sin este punto, entre el
           final de un clip y el principio del siguiente saldría una rampa. */
        if (o.length) o.push({ b: r6(base - a), v: o[o.length - 1].v });
        o.push({ b: r6(base - a), v: ccValorEn(pts, pz.c0) });
        pts.forEach(pt => {
          if (pt.b > pz.c0 + 1e-9 && pt.b < pz.c0 + anc - 1e-9) o.push({ b: r6(base + pt.b - pz.c0 - a), v: pt.v });
        });
        o.push({ b: r6(base + anc - a), v: ccValorEn(pts, pz.c0 + anc) });
      }
    });
  });
  /* Dos clips solapados con la misma nota a la vez sonaban como una: una. */
  const vistas = new Map();
  const unicas = [];
  notas.sort((x, y) => x.s - y.s || x.p - y.p).forEach(n => {
    const k = n.s + '|' + n.p, prev = vistas.get(k);
    if (prev) { prev.l = Math.max(prev.l, n.l); prev.v = Math.max(prev.v, n.v); return; }
    vistas.set(k, n); unicas.push(n);
  });
  /* Un punto repetido —mismo pulso, mismo valor— no dice nada. El orden
     estable de `sort` conserva el de inserción en los escalones. */
  for (const k in cc) {
    cc[k] = cc[k].sort((x, y) => x.b - y.b)
      .filter((p, i, l) => !(i && p.b === l[i - 1].b && p.v === l[i - 1].v));
  }
  H.push();
  const len = r6(b - a);
  const prim = orden[0].c;
  const nuevo = {
    id: uid('c'), name: prim.name || 'MIDI', start: a, len,
    loop: false, loopA: 0, loopLen: len, notes: unicas
  };
  if (prim.color) nuevo.color = prim.color;
  if (Object.keys(cc).length) nuevo.cc = cc;
  { const au = acConsolidar(t, orden.map(x => x.c), a, b); if (au) nuevo.auto = au; }
  const fuera = new Set(dentro.map(x => x.c.id));
  t.clips = t.clips.filter(c => !fuera.has(c.id));
  t.clips.push(nuevo);
  setSelection([nuevo.id], nuevo.id);
  clipsTocados([...fuera, nuevo.id], [t]);
  toast(T('{n} clip(s) MIDI fundidos en uno de {l} pulsos')
    .replace('{n}', dentro.length).replace('{l}', len.toFixed(2)), 6000);
}

