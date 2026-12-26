/* ============================ CAPTURAR MIDI ============================
   Pedido por Lord Labsubs el 8-dic-2026 (el Capture MIDI de Live). Lo que se
   toca en una pista MIDI —el teclado, el Push, cualquier entrada que pase por
   `midiAPista`— se apunta SIEMPRE, se grabe o no, y Capturar MIDI lo convierte
   en un clip de la pista donde se tocó: la armada o, sin ninguna, la
   seleccionada, como la entrada de notas.

   QUÉ SE CAPTURA: la última FRASE de esa pista. Una frase se corta cuando el
   transporte cambia (sonando ↔ parado) o tras más de `CAPT_PAUSA_S` segundos
   sin tocar nada; lo capturado sale del búfer, y lo de antes se queda.
     · SONANDO, con el bucle del arreglo puesto: el clip ocupa el bucle y lleva
       todas las pasadas encima, como un overdub (cada nota, en su sitio del
       bucle; la que cruza el final, cortada en él).
     · SONANDO, sin bucle: cada nota donde se tocó, y el clip va del compás de
       la primera al final del compás de la última.
     · PARADO: las notas van seguidas al tempo de ahora, desde la primera, y el
       clip se pone donde está el cabezal (`volcarDesde`), en compases enteros.
       Si el proyecto está VACÍO —ni un clip en el arreglo ni en el Lanzador—,
       con un solo tempo y sin Ableton Link, el tempo sale de lo tocado
       (`captTempo`) y se pone, como hace Live con un set vacío.
   Con el Lanzador delante el clip va al primer hueco libre de la pista
   (`volcarClip`). Los principios pasan por `cuantGrabar`, como al grabar
   (MIDI ▸ Cuantizar las notas grabadas). Un paso de deshacer.
   Dónde se pide: Audio ▸ Grabación ▸ Capturar MIDI, ⌥C y el botón Capture
   MIDI del Push (tenue mientras hay algo que capturar).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { captOn, captOff, captHay, capturarMIDI, grabarSostenido, finishRec, finishRecCuerpo });
Object.defineProperties(globalThis, { CAPT: { get: () => CAPT, enumerable: true, configurable: true }, REC_ACABADA: { get: () => REC_ACABADA, enumerable: true, configurable: true } });
const CAPT = { notas: [], vivas: new Map(), ses: 0, ult: null };
const CAPT_PAUSA_S = 10;      // una pausa más larga empieza otra frase
const CAPT_MAX = 4000;        // notas que se guardan, de todas las pistas
function captBucle() {
  const L = P && P.loop;
  return L && L.on && L.b > L.a + 0.01 ? { a: L.a, b: L.b } : null;
}
function captOn(t, vk, p, v, L) {
  if (typeof ctx === 'undefined' || !ctx) return;
  const ahora = ctx.currentTime, toca = !!(E && E.playing), u = CAPT.ult;
  if (!u || u.toca !== toca || ahora - u.c > CAPT_PAUSA_S) CAPT.ses++;
  CAPT.ult = { toca, c: ahora };
  const n = { tid: t.id, p, v: v || 100, c0: L && L.c0 != null ? L.c0 : ahora, c1: null,
    b0: toca && L ? L.t : null, b1: null, ses: CAPT.ses, bucle: toca ? captBucle() : null };
  CAPT.notas.push(n);
  if (CAPT.notas.length > CAPT_MAX) CAPT.notas.splice(0, CAPT.notas.length - CAPT_MAX);
  CAPT.vivas.set(t.id + '|' + vk, n);
}
function captOff(t, vk, b1, c1) {
  const k = t.id + '|' + vk, n = CAPT.vivas.get(k);
  if (!n) return;
  CAPT.vivas.delete(k);
  n.c1 = c1;
  n.b1 = n.b0 != null && b1 != null ? b1 : null;
  if (CAPT.ult) CAPT.ult.c = Math.max(CAPT.ult.c, c1);
}
/* La pista de la captura: la misma regla que la entrada de notas. */
function captPista() {
  if (!P) return null;
  const arm = P.tracks.find(x => x.arm && x.type === 'midi');
  const sel = P.tracks[V.selTrack];
  return arm || (sel && sel.type === 'midi' ? sel : null);
}
function captFrase(t) {
  const mias = CAPT.notas.filter(n => n.tid === t.id);
  if (!mias.length) return [];
  const ses = mias[mias.length - 1].ses;
  return mias.filter(n => n.ses === ses);
}
/* ¿Hay algo que capturar? (la luz del botón del Push) */
function captHay() {
  const t = captPista();
  if (!t) return false;
  for (let i = CAPT.notas.length - 1; i >= 0; i--) if (CAPT.notas[i].tid === t.id) return true;
  return false;
}
/* El tempo de lo tocado parado: la mediana del tiempo entre golpes (juntando
   los de un acorde), llevada a 80–160 doblando o partiendo, y afinada a la
   que mejor cuadra todos los golpes con la rejilla de semicorcheas. Sólo con
   cinco golpes o más: con menos, no se puede saber. */
function captTempo(golpes) {
  const g = golpes.slice().sort((a, b) => a - b), u = [];
  g.forEach(x => { if (!u.length || x - u[u.length - 1] > 0.05) u.push(x); });
  if (u.length < 5) return null;
  const ioi = [];
  for (let i = 1; i < u.length; i++) ioi.push(u[i] - u[i - 1]);
  ioi.sort((a, b) => a - b);
  let bpm = 60 / ioi[ioi.length >> 1];
  while (bpm < 80) bpm *= 2;
  while (bpm >= 160) bpm /= 2;
  let mejor = bpm, err = Infinity;
  for (let k = -40; k <= 40; k++) {
    const b = bpm * (1 + k / 1000), sx = 60 / b / 4;
    let e = 0;
    u.forEach(x => { const r = (x - u[0]) / sx; e += (r - Math.round(r)) ** 2; });
    if (e < err - 1e-9) { err = e; mejor = b; }
  }
  return Math.round(mejor * 100) / 100;
}
function captProyectoVacio() {
  return P.tracks.every(x => !(x.clips && x.clips.length) && !(x.slots && x.slots.some(Boolean)));
}
function capturarMIDI() {
  const t = captPista();
  if (!t) { toast(T('Capturar MIDI: arma o selecciona una pista MIDI')); return 0; }
  const fr = captFrase(t);
  if (!fr.length) { toast(T('Capturar MIDI: no has tocado nada en esta pista')); return 0; }
  const ahora = ctx.currentTime, sonando = !!(E && E.playing), pos = sonando ? E.position() : null;
  const compas = P.sigN || 4, MIN = 0.0625;
  let notas, len, at, base, tempoNuevo = null;
  if (fr[0].b0 != null) {
    const B0 = fr[0].bucle;
    const B = B0 && fr.every(n => n.bucle && n.bucle.a === B0.a && n.bucle.b === B0.b) ? B0 : null;
    /* Lo que sigue pulsado acaba ahora (o un semicorchea, si ya no suena). */
    const fin = n => n.b1 != null ? n.b1 : pos != null ? pos : n.b0 + 0.25;
    if (B) {
      len = B.b - B.a; at = B.a;
      notas = fr.map(n => {
        let l = fin(n) - n.b0; if (l < 0) l += len;
        const s = clamp(n.b0 - B.a, 0, len - MIN);
        return { p: n.p, s, l: Math.max(MIN, Math.min(l, len - s)), v: n.v };
      });
    } else {
      let a = Infinity, b = -Infinity;
      fr.forEach(n => { a = Math.min(a, n.b0); b = Math.max(b, Math.max(fin(n), n.b0 + MIN)); });
      at = lzInicioCompas(barraEn(Math.max(0, a)).bar);
      len = Math.max(compas, lzInicioCompas(barraEn(Math.max(at, b - 1e-6)).bar + 1) - at);
      notas = fr.map(n => {
        const s = clamp(n.b0 - at, 0, len - MIN);
        return { p: n.p, s, l: Math.max(MIN, Math.min(Math.max(MIN, fin(n) - n.b0), len - s)), v: n.v };
      });
    }
    base = at;
  } else {
    const LINK_ON = typeof LINK !== 'undefined' && LINK && LINK.quiere;
    if (captProyectoVacio() && !LINK_ON && (!P.tempo || P.tempo.length <= 1))
      tempoNuevo = captTempo(fr.map(n => n.c0));
    const bps = (tempoNuevo || tempoVigente(E.startBeat || 0)) / 60;
    const c0 = Math.min(...fr.map(n => n.c0));
    notas = fr.map(n => ({ p: n.p, s: (n.c0 - c0) * bps, l: Math.max(MIN, ((n.c1 != null ? n.c1 : ahora) - n.c0) * bps), v: n.v }));
    let mx = 0; notas.forEach(n => mx = Math.max(mx, n.s + n.l));
    len = Math.max(compas, Math.ceil((mx - 1e-6) / compas) * compas);
    at = volcarDesde();
    base = at;
  }
  /* Los principios, como al grabar; lo que dura, lo que se tocó. */
  notas.forEach(n => { n.s = Math.min(cuantGrabar(n.s, base), len - MIN); n.l = Math.max(MIN, Math.min(n.l, len - n.s)); });
  notas.sort((x, y) => x.s - y.s || x.p - y.p);
  H.push();
  if (tempoNuevo) {
    P.tempo = [{ b: 0, bpm: tempoNuevo, curva: 0 }]; P.bpm = tempoNuevo;
    E.reanclar(); syncTop();
  }
  const c = { name: T('MIDI capturado'), len, loop: true, loopLen: len, notes: notas };
  const donde = volcarClip(t, c, at);
  resolverSolapes(c, c.notes.slice());          // dos pasadas pueden traer la misma nota encima
  const fuera = new Set(fr);
  CAPT.notas = CAPT.notas.filter(n => !fuera.has(n));
  renderAll();
  toast(T('MIDI capturado') + ': ' + c.notes.length + ' ' + T('notas') + ' · ' + (+(len / compas).toFixed(2)) + ' ' + T('compás(es)')
    + (tempoNuevo ? ' · ' + tempoNuevo.toFixed(2) + ' BPM' : '') + donde);
  return c.notes.length;
}
Object.assign(EN, {
  'Capturar MIDI': 'Capture MIDI',
  'Capturar MIDI: arma o selecciona una pista MIDI': 'Capture MIDI: arm or select a MIDI track',
  'Capturar MIDI: no has tocado nada en esta pista': 'Capture MIDI: you have not played anything on this track',
  'MIDI capturado': 'Captured MIDI',
  'Nada que capturar': 'Nothing to capture'
});
Object.assign(CATALA, {
  'Capturar MIDI': 'Capturar MIDI',
  'Capturar MIDI: arma o selecciona una pista MIDI': 'Capturar MIDI: arma o selecciona una pista MIDI',
  'Capturar MIDI: no has tocado nada en esta pista': 'Capturar MIDI: no has tocat res en aquesta pista',
  'MIDI capturado': 'MIDI capturat',
  'Nada que capturar': 'Res a capturar'
});

/* El pedal durante la grabación, colocado como `grabarNota` coloca la tecla. */
function grabarSostenido(t, v) {
  if (!t._sosRec) return;
  const B = REC.bucle, pos = E.position();
  if (B) {
    const k = Math.max(0, (E.pass | 0) - (REC.pass0 == null ? (REC.pass0 = E.pass | 0) : REC.pass0));
    t._sosRec.push({ b: Math.max(0, pos - B.a), v, k });
  } else t._sosRec.push({ b: Math.max(0, pos - REC.start), v, k: 0 });
}

/* La toma, cerrada: quien esperaba a que acabara —el puente MCP, que
   desarma lo que armó y devuelve los clips— se entera aquí, haya acabado
   como haya acabado: Parar, el pinchazo de salida o la orden del agente. */
const REC_ACABADA = [];
async function finishRec() {
  try { return await finishRecCuerpo(); }
  finally { REC_ACABADA.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
}
async function finishRecCuerpo() {
  if (!REC) { V.rec = false; return; }
  V.rec = false;
  const r = REC; REC = null;
  H.push();

  // pedir el último bloque a cada grabador y esperar su confirmación
  await Promise.all(r.audio.map(e => new Promise(res => {
    let settled = false;
    if (e.fin) return res();              // ya cerrada: el motor la cerró al perder el aparato
    e.done = () => { if (!settled) { settled = true; res(); } };
    e.node.port.postMessage({ on: false });
    setTimeout(() => e.done(), e.nativo ? (ctx && ctx.caido ? 300 : 8000) : 400);     // el motor cierra el archivo antes de contestar
  })));
  /* Las tomas del disco (EL GRABADOR NATIVO), de su archivo. */
  for (const e of r.audio) if (e.nativo) await natGrabPreparar(e);

  /* Compensación de grabación.
     Antes era SÓLO un número que el usuario tecleaba a mano, cuando el
     navegador ya declara casi todo lo que hay que compensar:
       · la latencia de salida —lo que tarda en llegar al altavoz lo que el
         músico está oyendo mientras toca—,
       · el retardo de la propia cadena del máster, que con un limitador con
         anticipación son otros 5 ms,
       · y la latencia de captura de la interfaz, cuando el navegador la dice.
     El campo de los ajustes pasa a ser un ajuste fino que se SUMA a eso. */
  const compSeg = latenciaGrabacion() + (AUD.recComp || 0) / 1000;
  const comp = E.s2b(compSeg);
  let made = 0, tomasHechas = 0, tomasAbrir = null;   // tomasAbrir: el montaje cuyo carril se abre al acabar
  const perdidas = [], dauxHechas = [], fueraPinchazo = [];
  r.audio.forEach(e => {
    try { e.node.disconnect(); e.tap.cleanup(); } catch (_) { globalThis.calla?.(_) }
    /* EL GRABADOR NATIVO: la toma ya está en su archivo (natGrabPreparar). */
    const NG = e.nativo ? e.nat : null;
    if (e.nativo && !NG) { if (e.natPerdida) perdidas.push(e.t.name); return; }
    let total = NG ? NG.total : e.chunks.reduce((a, c) => a + c[0].length, 0);
    /* La entrada desapareció a media toma: el clip se queda donde se perdió la
       señal, no donde el usuario pulsó Parar. Se recorta por la marca y, como
       el corte cae en el borde de un bloque, se retrocede hasta la última
       muestra que suena de verdad: lo que hay entre medias es silencio digital
       exacto, no una cola. */
    let cortado = false;
    if (!NG && e.cortado != null && e.cortado < total) { total = e.cortado; cortado = true; }
    if (NG && NG.cortado) cortado = true;
    if (cortado && !NG) {
      const plano = [];
      for (let ch = 0; ch < e.nch; ch++) plano.push(new Float32Array(total));
      let o2 = 0;
      for (const c of e.chunks) {
        const n2 = Math.min(c[0].length, total - o2);
        if (n2 <= 0) break;
        for (let ch = 0; ch < e.nch; ch++) plano[ch].set(c[ch].subarray(0, n2), o2);
        o2 += n2;
      }
      let fin = total;
      while (fin > 0) {
        let mudo = true;
        for (let ch = 0; ch < e.nch; ch++) if (Math.abs(plano[ch][fin - 1]) > 1e-5) { mudo = false; break; }
        if (!mudo) break;
        fin--;
      }
      total = fin;
      e.chunks = [plano.map(x => x.subarray(0, total))];
    }
    if (total < 256) {
      if (cortado) perdidas.push(e.t.name);
      return;
    }
    if (cortado) perdidas.push(null);      // marca de que hubo recorte, con clip
    /* LA CABEZA. El grabador de una entrada arranca ANTES que el transporte
       —80 ms sin más, y con Link hasta un compás, lo que tarda en caer en
       fase—, y el clip se colocaba en el pulso de arranque con esa espera
       dentro: todo caía tarde lo que hubiera esperado. Se quita desde la
       trama en que empezó a grabar (`f0`) hasta la del arranque, más la
       compensación de ESA entrada; así el clip empieza justo en el pulso de
       arranque, y las tomas en bucle salen de ahí. Una Drum Aux o un grupo ya
       arrancan en su trama (`E.tardeInterno`) y no traen cabeza. */
    const sr0 = ctx.sampleRate;
    let cabeza = 0;
    if (!e.interno && !NG) {
      const fT = Math.round((r.t0 != null ? r.t0 : E.t0) * sr0);
      const fR = e.f0 != null ? e.f0 : Math.round(e.t0rec * sr0);
      cabeza = fT - fR + Math.round((latenciaGrabacion(e.key) + (AUD.recComp || 0) / 1000) * sr0);
    }
    if (total - cabeza < 256) { perdidas.push(e.t.name); return; }
    const buf = NG ? { duration: total / sr0 } : ctx.createBuffer(e.nch, total - cabeza, sr0);       // con cabeza < 0, silencio delante
    let o = 0;
    e.chunks.forEach(c => {
      const L = c[0].length, a = Math.max(0, cabeza - o), dst = o - cabeza;   // dst < 0: aún en la cabeza
      const n2 = Math.min(L, total - o) - a;
      if (n2 > 0) for (let ch = 0; ch < e.nch; ch++) buf.getChannelData(ch).set(c[ch].subarray(a, a + n2), Math.max(0, dst + a));
      o += L;
    });
    const hora = new Date().toLocaleTimeString();
    const id = NG ? NG.registrar() : addBuffer(buf, `${e.t.name} ${hora}`);
    const len = E.s2b(buf.duration);
    const base = {
      id: uid('c'), name: e.t.name, bufId: id,
      start: r.start, offset: 0,                    // la cabeza ya se quitó: empieza en el arranque
      len, loop: false, loopLen: len, fin: 0, fout: 0,
      gain: 0, warp: false, algo: 'gr', clipBpm: P.bpm, transpose: 0,
      wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
    };
    /* --- grabación en bucle: una toma por vuelta ---
       Antes esto salía como UN clip lineal con toda la duración capturada, así
       que se estiraba por encima de lo que hubiera después del bucle y las
       cinco pasadas de una voz quedaban una detrás de otra en vez de una encima
       de otra. Ahora el mismo búfer se lee por tramos: cada vuelta es una toma
       con su propio desplazamiento dentro del audio, el clip ocupa el tramo del
       bucle y ninguna pasada se pierde. */
    const B = r.bucle;
    if (B && r.start >= B.a - 1e-6) {
      const largoSeg = E.b2s(B.largo);
      const desdeA = E.b2s(r.start - B.a);           // lo que se grabó antes de la primera vuelta completa
      const vueltas = Math.floor((buf.duration + desdeA) / largoSeg + 1e-6);
      if (vueltas >= 1) {
        base.start = B.a; base.len = B.largo; base.loopLen = B.largo;
        base.tomas = []; base.toma = 0;
        for (let k = 0; k < vueltas; k++) {
          const off = k * largoSeg - desdeA;
          if (off < -1e-6) continue;                 // vuelta incompleta al principio
          base.tomas.push({ id: uid('k'), nom: 'Pasada ' + (base.tomas.length + 1), bufId: id, offset: off, notes: null });
        }
        if (base.tomas.length) {
          base.toma = base.tomas.length - 1;         // la última es la que suena, como en cualquier DAW
          aplicarToma(base, base.toma);
          base.grupoTomas = base.id;
        } else { delete base.tomas; delete base.toma; }
      }
    }
    /* Los pinchazos: el clip empieza y acaba en ellos. Si la toma quedó
       entera fuera —se paró antes de llegar al de entrada—, no hay clip. */
    if (!pinchaClip(base, r.punch)) { fueraPinchazo.push(e.t.name); return; }
    if (base.tomas) base.tomasL = base.len;
    /* GRABAR ENCIMA SUMA TOMAS (CARRIL DE TOMAS): encima de un montaje o de un
       clip corriente, lo grabado entra como tomas nuevas. */
    if (!e.interno && !e.daux) {
      const m = tomasAlGrabar(e.t, base);
      if (m) { tomasHechas += base.tomas ? base.tomas.length : 1; made++; if (V.autoFade) autoFades(e.t); if (!tomasAbrir) tomasAbrir = { t: e.t, c: m }; return; }
    }
    e.t.clips.push(base);
    if (base.tomas) { tomasHechas += base.tomas.length; if (!tomasAbrir) tomasAbrir = { t: e.t, c: base }; }
    /* Una Drum Aux graba golpes: el anticlic se comería el ataque del
       primero de cada toma. */
    if (e.daux) base.anticlic = false;
    if (V.autoFade) autoFades(e.t);
    made++;
    /* Tomada la toma, la Drum Aux o el grupo escuchan sus clips: lo que llega
       en vivo encima sonaría dos veces. */
    if (e.interno && conEscucha(e.t)) { ponerEscucha(e.t, false, E.playing); dauxHechas.push(e.t.name); }
  });

  let midiN = 0;
  r.midi.forEach(t => {
    const ns = pinchaNotas(t._midiRec || [], r.punch, r.bucle ? r.bucle.a : r.start); t._midiRec = null;
    const sosR = t._sosRec || []; t._sosRec = null;
    if (!ns.length) return;
    const B = r.bucle;
    if (B) {
      /* Una toma por pasada, igual que en audio. Las notas ya vienen colocadas
         dentro del tramo del bucle y con el número de vuelta en `k`. */
      const porPasada = new Map();
      ns.forEach(n => {
        const k = n.k | 0;
        if (!porPasada.has(k)) porPasada.set(k, []);
        porPasada.get(k).push(Object.assign({ p: n.p, s: n.s, l: n.l, v: n.v }, n.x ? { x: n.x } : {}));
      });
      const claves = [...porPasada.keys()].sort((a, b) => a - b);
      const c = {
        id: uid('c'), name: 'MIDI grabado', start: B.a, len: B.largo,
        loop: true, loopLen: B.largo, notes: []
      };
      c.tomas = claves.map((k, i) => ({ id: uid('k'), nom: 'Pasada ' + (i + 1), bufId: null, offset: 0, notes: porPasada.get(k) }));
      c.toma = c.tomas.length - 1;
      c.grupoTomas = c.id; c.tomasL = B.largo;
      aplicarToma(c, c.toma);
      sosEnClip(c, sosR.filter(q => (q.k | 0) === claves[claves.length - 1]));   // el pedal de la última pasada
      { const m = tomasAlGrabar(t, c);                                 // GRABAR ENCIMA SUMA TOMAS
        if (m) { tomasHechas += c.tomas.length; midiN += ns.length; made++; if (!tomasAbrir) tomasAbrir = { t, c: m }; return; } }
      t.clips.push(c);
      if (!tomasAbrir) tomasAbrir = { t, c };
      tomasHechas += c.tomas.length;
      midiN += ns.length; made++;
      return;
    }
    ns.forEach(n => { delete n.k; });
    let mx = 0; ns.forEach(n => mx = Math.max(mx, n.s + n.l));
    const len = Math.max(P.sigN, Math.ceil(mx / P.sigN) * P.sigN);
    const nv = sosEnClip({ id: uid('c'), name: 'MIDI grabado', start: r.start, len, loop: true, loopLen: len, notes: ns }, sosR);
    /* Encima de un montaje MIDI, una toma más; encima de un clip corriente, se suma como siempre. */
    const m = tomasAlGrabar(t, nv);
    if (m) { tomasHechas++; if (!tomasAbrir) tomasAbrir = { t, c: m }; } else t.clips.push(nv);
    midiN += ns.length; made++;
  });

  /* El carril de tomas se abre solo: las tomas se ven sin saber que existen. */
  if (tomasAbrir) { V.tomas = tomasAbrir.c.grupoTomas || tomasAbrir.c.id; V.tomasO = tomaOrigen(tomasAbrir.t, tomasAbrir.c); V.tomaEscucha = null; }
  renderAll();
  const nombresPerdidos = perdidas.filter(Boolean);
  if (nombresPerdidos.length) {
    toast(T('Se perdió la entrada nada más empezar en ') + nombresPerdidos.join(', ')
      + ': no hay nada que guardar de esas pistas', 8000);
  } else if (perdidas.length) {
    toast(T('{n} clip(s) grabado(s) · la entrada se desconectó a media toma y el clip acaba donde se perdió la señal').replace('{n}', made), 8000);
  } else {
    toast(made
      ? `${made} clip(s) grabado(s)${midiN ? ' · ' + midiN + ' notas' : ''}`
        + (tomasHechas ? ` · ${tomasHechas} ` + T('tomas') + ' · ' + T('debajo de la pista, en su carril: arrastra sobre una para elegir ese tramo') : '')
        + (dauxHechas.length ? ' · ' + dauxHechas.join(', ') + T(': escucha en CLIPS') : '')
      : fueraPinchazo.length ? 'No se grabó nada entre los pinchazos' : 'No se capturó señal', tomasHechas ? 6000 : 2600);
  }
}

})(); // ── fin de los nombres propios
