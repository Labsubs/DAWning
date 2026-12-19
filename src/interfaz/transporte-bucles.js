/* ============================ TRANSPORTE + BUCLES ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pinchazoConmutar, pinchazoBotones, pinchaTramo, pinchaClip, pinchaNotas, pinchazoVigila, recPicos, recVivo, cabezalAE, cabezalPR, meters, stripMeters, mmCabezal });
Object.defineProperties(globalThis, { pinchazoActivo: { get: () => pinchazoActivo, enumerable: true, configurable: true }, REC_PICO: { get: () => REC_PICO, enumerable: true, configurable: true }, setPlayhead: { get: () => setPlayhead, set: v => { setPlayhead = v; }, enumerable: true, configurable: true }, MTR_CAIDA: { get: () => MTR_CAIDA, enumerable: true, configurable: true }, TICK_FALLOS: { get: () => TICK_FALLOS, set: v => { TICK_FALLOS = v; }, enumerable: true, configurable: true }, TICK_VISTOS: { get: () => TICK_VISTOS, set: v => { TICK_VISTOS = v; }, enumerable: true, configurable: true } });
/* ============================================================================
   PINCHAZOS · de entrada y de salida (Lord Labsubs, 25-sep-2026)
   `P.punch = { a, b, ent, sal }`: dos pulsos y un conmutador por lado, que se
   encienden por separado. No existe hasta que se enciende uno: nace sobre el
   bucle si lo hay —es lo que se suele querer pinchar— y si no, cuatro
   compases desde el cabezal. Se mueven arrastrando sus banderas en la regla.
   CÓMO GRABA: los grabadores corren desde que se pulsa Grabar, como siempre, y
   el recorte se hace al montar el clip (`pinchaClip`, `pinchaNotas`): así el
   golpe cae en su muestra exacta, sin depender de a qué hora llega un mensaje.
   El recorte NO destruye: el búfer entero se queda detrás del clip, que sólo
   empieza y acaba en los pinchazos, y estirando sus bordes se recupera lo
   grabado fuera. Sin bucle, al pasar el de salida la grabación TERMINA —el
   clip se monta y el transporte sigue sonando—; con bucle, cada vuelta es una
   toma recortada a los pinchazos y se sigue grabando.
   Los pinchazos de la toma son los de cuando se pulsó Grabar (`REC.punch`):
   moverlos a media toma no cambia la que ya está en marcha.
   ========================================================================== */
function pinchazoAsegura() {
  if (!P.punch) {
    const L = P.loop, hay = L && L.b > L.a + 0.01;
    const a = hay ? L.a : snap((E && E.startBeat) || 0);
    P.punch = { a, b: hay ? L.b : a + 4 * (P.sigN || 4), ent: false, sal: false };
  }
  return P.punch;
}
const pinchazoActivo = () => !!(P.punch && (P.punch.ent || P.punch.sal));
function pinchazoConmutar(k) {
  H.push();
  const p = pinchazoAsegura();
  p[k] = !p[k];
  renderRuler();
  toast(T(k === 'ent' ? 'Pinchazo de entrada' : 'Pinchazo de salida') + ': '
    + (p[k] ? fmtPos(k === 'ent' ? p.a : p.b) : T('apagado')));
}
function pinchazoBotones() {
  const p = P.punch;
  const a = document.getElementById('bPIn'), z = document.getElementById('bPOut');
  if (a) a.classList.toggle('on', !!(p && p.ent));
  if (z) z.classList.toggle('on', !!(p && p.sal));
}
/* El tramo de un clip grabado, recortado a los pinchazos: `[ini, fin]` en
   pulsos, o null si no queda nada dentro. */
function pinchaTramo(pp, ini, fin) {
  if (!pp) return [ini, fin];
  const a = pp.ent ? Math.max(ini, pp.a) : ini, z = pp.sal ? Math.min(fin, pp.b) : fin;
  return z - a > 1e-3 ? [a, z] : null;
}
/* Un clip de audio recién grabado, a los pinchazos. Con tomas se desplaza la
   lectura de todas; sin ellas, la del clip. */
function pinchaClip(base, pp) {
  if (!pp) return true;
  const tr = pinchaTramo(pp, base.start, base.start + base.len);
  if (!tr) return false;
  const d = tempoB2S(tr[0]) - tempoB2S(base.start);
  if (base.tomas) { base.tomas.forEach(tk => { tk.offset = (tk.offset || 0) + d; }); }
  else base.offset = (base.offset || 0) + d;
  base.start = tr[0]; base.len = base.loopLen = tr[1] - tr[0];
  if (base.tomas) aplicarToma(base, base.toma);
  return true;
}
/* Las notas grabadas, a los pinchazos. `s` va desde `origen`. */
function pinchaNotas(ns, pp, origen) {
  if (!pp) return ns;
  return ns.filter(n => {
    const x = origen + n.s;
    return (!pp.ent || x >= pp.a - 1e-6) && (!pp.sal || x < pp.b - 1e-6);
  });
}
/* Sin bucle, pasado el pinchazo de salida la toma se acaba y el transporte
   sigue. Se espera lo que tarda en llegar el audio de ese instante —la ida y
   vuelta que compensa la grabación— y un poco más, para que el grabador lo
   tenga dentro. Lo mira `tick()` en cada fotograma. */
function pinchazoVigila() {
  if (!V.rec || !REC || !REC.punch || !REC.punch.sal || REC.bucle || !E || !E.playing || REC.pinchadoFin) return;
  const margen = E.s2b(latenciaGrabacion() + (AUD.recComp || 0) / 1000 + 0.2);
  if (E.position() < REC.punch.b + margen) return;
  REC.pinchadoFin = true;
  finishRec();
  $('#bRec').classList.remove('on');
}

/* ============================================================================
   LA TOMA A LA VISTA · lo pidió Lord Labsubs el 25-sep-2026: mientras se graba,
   cada pista de audio armada enseña su clip creciendo con el cabezal, con la
   onda de lo que ya ha llegado. Antes el clip no existía hasta pulsar Parar.
   No es un clip del proyecto —no entra en el historial, no se guarda, no se
   toca—: es una capa `.clip.recvivo` en el carril, que `tick()` pone al día
   en cada fotograma y quita en cuanto deja de grabarse. El clip de verdad lo
   sigue haciendo `finishRec()`, con su compensación y sus tomas.
   QUÉ TRAMO: desde donde empezó la toma —o, con el bucle, desde el principio
   de la vuelta que suena— hasta el cabezal. `recTramo()` es la única cuenta.
   LA ONDA: los bloques que manda el grabador (`e.chunks`, uno cada 8192
   muestras) se reducen a un pico cada `REC_PICO` muestras según llegan
   (`recPicos`), y cada columna del dibujo busca los suyos por el reloj del
   contexto: el pulso de la columna → su instante (`ctxTimeOf`) → su muestra
   en la toma, contando desde `e.t0rec`, que es cuando arrancó el grabador, y
   con la misma compensación de ida y vuelta que aplicará `finishRec`. Lo que
   todavía no ha llegado —unos 170 ms— se queda sin onda.
   ========================================================================== */
const REC_PICO = 256;
function recPicos(e) {
  /* Con el pico, la energía de cada tramo (`vivoPe`, `vivoPd`: la media de x²
     y la de (Δx)² de los dos canales promediados), para el ESTILO DE ONDAS. */
  const pk = e.vivoPk || (e.vivoPk = []), pe = e.vivoPe || (e.vivoPe = []), pd = e.vivoPd || (e.vivoPd = []);
  let r = e.vivoResto || 0, m = e.vivoM || 0, ci = e.vivoCi || 0;
  let se = e.vivoSe || 0, sd = e.vivoSd || 0, ant = e.vivoAnt || 0;
  for (; ci < e.chunks.length; ci++) {
    const c = e.chunks[ci], L = c[0].length;
    for (let i = 0; i < L; i++) {
      let v = Math.abs(c[0][i]);
      if (c[1]) { const w = Math.abs(c[1][i]); if (w > v) v = w; }
      if (v > m) m = v;
      const u = c[1] ? (c[0][i] + c[1][i]) * 0.5 : c[0][i], du = u - ant;
      se += u * u; sd += du * du; ant = u;
      if (++r === REC_PICO) { pk.push(m); pe.push(se / REC_PICO); pd.push(sd / REC_PICO); r = 0; m = 0; se = 0; sd = 0; }
    }
  }
  e.vivoResto = r; e.vivoM = m; e.vivoCi = ci; e.vivoSe = se; e.vivoSd = sd; e.vivoAnt = ant;
  return pk;
}
function recTramo(b, lb) {
  const B = REC.bucle;
  let xa = REC.start;
  // con el bucle, en cuanto se ha dado la primera vuelta el tramo es el del bucle
  if (B && lb >= B.b - REC.start - 1e-9) xa = B.a;
  const tr = pinchaTramo(REC.punch, xa, b);         // antes de entrar, nada
  return tr || [b, b];
}
function recVivo() {
  const lanes = document.getElementById('lanes');
  if (!lanes) return;
  const capas = lanes._recVivo;
  const activo = V.rec && REC && E && E.playing && ((REC.audio && REC.audio.length) || (REC.midi && REC.midi.length));
  if (!activo) {
    if (capas) { capas.forEach(d => d.remove()); lanes._recVivo = null; }
    return;
  }
  const m = capas || (lanes._recVivo = new Map());
  const b = E.position(), lb = E.linearBeat(), sr = ctx.sampleRate;
  const [xa, xb] = recTramo(b, lb);
  const wrap = $('#lanesWrap'), v0 = wrap.scrollLeft / V.ppb, v1 = v0 + wrap.clientWidth / V.ppb;
  const vivos = new Set();
  REC.audio.forEach(e => {
    const i = P.tracks.indexOf(e.t);
    if (i < 0 || xb - xa <= 1e-6) return;
    vivos.add(e);
    let d = m.get(e);
    if (!d) {
      d = el('div', 'clip recvivo');
      d.innerHTML = '<div class="cn"></div><canvas></canvas>';
      d.firstElementChild.textContent = '● ' + T('Grabando') + ' · ' + e.t.name;
      lanes.appendChild(d); m.set(e, d);
    }
    const th = TH_BASE(e.t), chh = th - 5 - 13;
    d.style.left = xa * V.ppb + 'px';
    d.style.width = Math.max(2, (xb - xa) * V.ppb) + 'px';
    d.style.top = trackY(i) + 2 + 'px'; d.style.height = th - 5 + 'px';
    d.style.background = colPista(e.t.color);
    /* El lienzo cubre sólo lo que se VE del clip: una toma de cinco minutos
       mide miles de píxeles y no hay por qué dibujarlos cada fotograma. */
    const va = Math.max(xa, v0), vb = Math.min(xb, v1);
    const cv = d.querySelector('canvas');
    if (vb <= va) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    const w = Math.max(1, Math.round((vb - va) * V.ppb)), dpr = devicePixelRatio || 1;
    cv.style.position = 'absolute'; cv.style.left = (va - xa) * V.ppb + 'px'; cv.style.top = '13px';
    cv.style.width = w + 'px'; cv.style.height = chh + 'px';
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(chh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(chh * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, chh);
    const pk = recPicos(e);
    if (e.vivoComp == null) e.vivoComp = e.interno ? 0 : latenciaGrabacion(e.key) + (AUD.recComp || 0) / 1000;
    const t0 = e.t0rec != null ? e.t0rec : E.t0;
    const mid = chh / 2;
    g.fillStyle = TEMA.sobreClip; g.globalAlpha = .75;
    const f = x => Math.floor(((E.ctxTimeOf(lb - (b - x)) + e.vivoComp - t0) * sr) / REC_PICO);
    let k0 = f(va);
    if (ONDA_ACTUAL === 'llena') {
      for (let x = 0; x < w; x++) {
        const k1 = f(va + (x + 1) / V.ppb);
        let a = 0;
        for (let k = Math.max(0, k0); k < Math.min(pk.length, Math.max(k0 + 1, k1)); k++) if (pk[k] > a) a = pk[k];
        if (a > 0) { const h = Math.max(1, a * mid * .9); g.fillRect(x, mid - h, 1, 2 * h); }
        k0 = k1;
      }
    } else {
      /* Los otros cuatro estilos, por el pintor del ESTILO DE ONDAS. */
      const conEx = ondaConEnergia(), C = ondaColumnas(w, 1, conEx);
      for (let x = 0; x < w; x++) {
        const k1 = f(va + (x + 1) / V.ppb);
        let a = 0, se = 0, sd = 0, cn = 0;
        for (let k = Math.max(0, k0); k < Math.min(pk.length, Math.max(k0 + 1, k1)); k++) {
          if (pk[k] > a) a = pk[k];
          if (conEx) { se += e.vivoPe[k]; sd += e.vivoPd[k]; cn++; }
        }
        if (a > 0) {
          C.ok[x] = 1; C.mn[0][x] = -a; C.mx[0][x] = a;
          if (conEx) { C.rm[0][x] = Math.sqrt(cn ? se / cn : 0); C.br[0][x] = ondaBrillo(se, sd, sr); }
        }
        k0 = k1;
      }
      ondaPintar(g, C, { n: w, x: x => x, w: 1, nc: 1, carril: () => [mid, mid * .9],
        rect: () => [chh - 1, (chh - 2) * .94, 1], col: TEMA.sobreClip, lin: TEMA.sobreClip, linA: 1, esp: [TEMA.sobreClip, 1, .25] });
    }
    g.globalAlpha = 1;
  });
  recVivoMidi(lanes, m, vivos, xa, xb, v0, v1);      // y las pistas MIDI (ver GRABAR MIDI: LAS NOTAS A LA VISTA)
  m.forEach((d, e) => { if (!vivos.has(e)) { d.remove(); m.delete(e); } });
}
/* Ni el contador ni el cabezal tocan la página en cada fotograma: el
   contador se escribe sólo si cambia, y el cabezal se
   mueve con `transform`, como los del piano roll y del editor de audio. Con
   `left` cada fotograma era un *layout* y la ventana entera repintada
   (medido el 4-oct-2026). */
function setPlayhead() {
  const b = E ? E.position() : 0;
  const pos = $('#pos'), tx = fmtReloj(b), mc = relojMarca();
  if (pos.textContent !== tx) pos.textContent = tx;
  if (pos.dataset.fmt !== mc) { pos.dataset.fmt = mc; pos.classList.toggle('largo', RELOJ.fmt !== 'compases'); }
  $('#play').style.transform = 'translateX(' + (b * V.ppb) + 'px)';
  transpLectura(b);
  cabezalPR(b);
  cabezalAE(b);
  /* parado: que lo que suena ahí del disco esté ya leído (LA PRIMERA PÁGINA DEL DISCO AL DARLE A PLAY) */
  if (E && !E.playing && typeof clipDiscoArranqueMovido === 'function') clipDiscoArranqueMovido();
}
/* Cabezal del editor de audio. Lo pidió Lord Labsubs el 18-sep-2026: se cuadra
   un bucle mirando la onda y hasta ahora no había forma de saber por dónde iba
   la reproducción sin mirar al arreglo, que es la otra mitad de la pantalla.
   Es el hermano de `cabezalPR` y va por el mismo sitio —una capa con
   `transform` dentro del rAF que ya corre—, y no repintando el lienzo: aquí un
   repintado lee el buffer entero columna a columna.
   La diferencia con el piano roll es que NO hay módulo que aplicar: el editor
   enseña el clip entero con sus vueltas puestas una detrás de otra, así que el
   pulso del clip es directamente el eje del dibujo. */
function cabezalAE(b) {
  const ph = document.getElementById('aePlay'); if (!ph) return;
  const sc = selClip(), cv = document.getElementById('aeCv');
  if (!sc || !clipsDeAudio(sc.t) || !cv || !E || !E.playing || V.pane !== 'ae') {
    if (ph.classList.contains('on')) ph.classList.remove('on');
    return;
  }
  const c = sc.c, dentro = sc.slot != null ? E.lzDentro(sc.t, c) : b - c.start;
  if (dentro < -1e-6 || dentro >= c.len) { ph.classList.remove('on'); return; }
  const w = cv.clientWidth;
  /* AL PULSO DEL CONTENIDO, que es lo que el eje enseña: con el bucle puesto,
     al llegar al final vuelve al inicio del bucle en vez de seguir de largo.
     Lo mismo que hace `cabezalPR`. */
  const x = aeXdeB(bucMap(c, dentro), c, w);
  if (x < -1 || x > w + 1) { ph.classList.remove('on'); return; }
  ph.style.top = cv.offsetTop + 'px';
  ph.style.height = cv.clientHeight + 'px';
  ph.classList.add('on');
  ph.style.transform = `translateX(${x}px)`;
}
/* Cabezal del piano roll y notas que están sonando.
   Es una capa movida con transform dentro del rAF que ya corre, no un repintado:
   antes no había forma de saber por dónde iba la reproducción mientras se
   editaba. La nota que suena se marca conmutando una clase sobre el div que
   renderPR ya dejó guardado en n._el. */
let PR_SONANDO = new Set();
function cabezalPR(b) {
  const ph = document.getElementById('prPlay'); if (!ph) return;
  const sc = selClip();
  if (!sc || sc.t.type !== 'midi' || !E || !E.playing || V.pane !== 'pr') {
    if (ph.classList.contains('on')) {
      ph.classList.remove('on');
      PR_SONANDO.forEach(n => { if (n._el) n._el.classList.remove('suena'); });
      PR_SONANDO.clear();
    }
    return;
  }
  /* Con varios clips, el cabezal va recto por el eje y cada clip marca lo
     suyo que suena (VARIOS CLIPS A LA VEZ). */
  if (PR_MULTI) {
    const u = b - PR_MULTI.O;
    if (u < -1e-6 || u >= PR_MULTI.fin) { ph.classList.remove('on'); return; }
    ph.classList.add('on');
    ph.style.transform = `translateX(${u * V.prPpb}px)`;
    const nuevas = new Set();
    PR_MULTI.clips.forEach(x => {
      const dn = b - x.c.start; if (dn < -1e-6 || dn >= x.c.len) return;
      const loc = bucMap(x.c, dn);
      (x.c.notes || []).forEach(n => { if (loc >= n.s - 1e-6 && loc < n.s + n.l) nuevas.add(n); });
    });
    PR_SONANDO.forEach(n => { if (!nuevas.has(n) && n._el) n._el.classList.remove('suena'); });
    nuevas.forEach(n => { if (!PR_SONANDO.has(n) && n._el) n._el.classList.add('suena'); });
    PR_SONANDO = nuevas;
    return;
  }
  const c = sc.c, rep = repLen(c, { type: 'midi' });
  // posición dentro del clip, teniendo en cuenta sus repeticiones; uno del
  // Lanzador, por donde lo lleva su lanzamiento
  const dentro = sc.slot != null ? E.lzDentro(sc.t, c) : b - c.start;
  if (dentro < -1e-6 || dentro >= c.len) { ph.classList.remove('on'); return; }
  const local = bucMap(c, dentro);
  ph.classList.add('on');
  ph.style.transform = `translateX(${local * V.prPpb}px)`;
  const nuevas = new Set();
  (c.notes || []).forEach(n => { if (local >= n.s - 1e-6 && local < n.s + n.l) nuevas.add(n); });
  PR_SONANDO.forEach(n => { if (!nuevas.has(n) && n._el) n._el.classList.remove('suena'); });
  nuevas.forEach(n => { if (!PR_SONANDO.has(n) && n._el) n._el.classList.add('suena'); });
  PR_SONANDO = nuevas;
}
/* Caída del pico retenido, en dB por SEGUNDO.
   Era `prev - 0.35` por fotograma: a 144 Hz caía al doble de rápido que a 72, y
   con la pestaña de fondo se quedaba clavado. 21 dB/s es exactamente lo que
   daban esos 0,35 a 60 fotogramas, así que se ve igual donde se veía bien y
   deja de depender de la pantalla. */
const MTR_CAIDA = 21;
let MTR_ULT = 0;
function meters() {
  if (!E || E.offline) return;
  const ahora = performance.now();
  const dt = MTR_ULT ? Math.min(0.5, (ahora - MTR_ULT) / 1000) : 1 / 60;
  MTR_ULT = ahora;
  const rd = (an, buf) => {
    if (!an) return 0;
    an.getFloatTimeDomainData(buf);
    let p = 0;
    for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > p) p = a; }
    return p;
  };
  /* Lee y vacía lo que el medidor del hilo de audio ha acumulado desde el
     fotograma anterior: sea cual sea el ritmo de repintado, aquí llega el
     máximo de TODAS las muestras de ese intervalo. */
  /* Si entre dos repintados no ha llegado ningún mensaje —un fotograma más
     corto que el intervalo de publicación—, se sostiene la lectura anterior un
     fotograma en vez de pintar un cero: el audio de ese intervalo no se ha
     perdido, todavía no ha llegado. Dos fotogramas seguidos sin mensaje ya sí
     son silencio. */
  const leerPico = est => {
    if (est.l === 0 && est.r === 0 && est.hueco === 0) { est.hueco = 1; return est.ult; }
    est.hueco = 0;
    est.ult = [est.l, est.r];
    est.l = 0; est.r = 0;
    return est.ult;
  };
  /* Un único camino para TODOS los canales: pista, retorno o máster.
     Misma escala, mismo pico retenido, misma lectura numérica.
     Dos barras: izquierda y derecha por separado. La retención de pico y la
     cifra en dB toman el mayor de los dos, que es lo que importa para no
     recortar. */
  const paint = (t, pkL, pkR) => {
    if (pkL > 1e-5 || pkR > 1e-5) MTR_SUENA_T = ahora;   // suena algo: el tick no se va al reposo
    const dbL = gainToDb(pkL), dbR = gainToDb(pkR);
    const nL = meterNorm(dbL) * 100, nR = meterNorm(dbR) * 100;
    // 'i' tapa desde arriba la parte no alcanzada por la señal
    if (t._meterL) t._meterL.style.height = (100 - nL) + '%';
    if (t._meterR) t._meterR.style.height = (100 - nR) + '%';
    if (t._vmeterL) t._vmeterL.style.transform = 'scaleY(' + (100 - nL) / 100 + ')';
    if (t._vmeterR) t._vmeterR.style.transform = 'scaleY(' + (100 - nR) / 100 + ')';
    const db = Math.max(dbL, dbR);
    t._dbAhora = db;                 // lo lee la Superficie de Control
    t._dbL = dbL; t._dbR = dbR;      // y el Push, que dibuja las dos barras
    const prev = t._pk == null ? -99 : t._pk;
    /* Con suelo: sin él la rayita seguía cayendo para siempre —−302 dB
       medidos— y el medidor no se paraba nunca. */
    t._pk = db > prev ? db : Math.max(MTR_BOT, prev - MTR_CAIDA * dt);
    if (t._vhold) t._vhold.style.transform = 'translateY(calc(' + (1 - clamp(meterNorm(t._pk), 0, 1)) * 100 + '% - 1px))';
    /* La RAYITA y la CIFRA son dos cosas distintas y antes compartían variable.
       La rayita del medidor tiene que caer —si no, deja de seguir a la música y
       a los diez segundos está clavada arriba—. La cifra tiene que quedarse: lo
       que se quiere saber al terminar una pasada es a cuánto llegó de verdad
       esa pista, no a cuánto llegó hace medio segundo. Así que la cifra es el
       MÁXIMO desde el último reinicio y no baja nunca.
       El rojo de «over» se queda pegado por lo mismo, y es lo que se quiere:
       dice «esta pista clipeó en algún momento», que es la pregunta. */
    if (t._pkMax == null || db > t._pkMax) t._pkMax = db;
    if (t._pkTx) {
      const v = t._pkMax;
      /* SÓLO SI CAMBIA (4-oct-2026). Asignar `textContent` sustituye el nodo
         de texto aunque el texto sea el mismo, y eso es un *layout* y la
         ventana entera repintada; en todas las tiras y en cada fotograma, con
         el mezclador a la vista o no. Medido arrastrando un fader: de 511
         *layouts* a 2. */
      const tx = v <= MTR_BOT ? '-∞' : (v > 0 ? '+' : '') + v.toFixed(1);
      if (t._pkTx.textContent !== tx) t._pkTx.textContent = tx;
      t._pkTx.classList.toggle('over', v > MTR_RED);
    }
  };
  /* EL PLAY DE CALENTAR (reloj-del-planificador.js) no se ve: mientras la
     salida del motor esté callada, lo medido se lee (y se tira) y se pinta 0. */
  const calla = !!(E.calentando || (E.ctx && E.ctx.callado));
  const fromNode = t => {
    const h = E.nodes.get(t.id);
    if (h && h.pico) { const v = leerPico(h.pico); if (calla) paint(t, 0, 0); else paint(t, v[0], v[1]); }
    else if (h && h.anL && !calla) paint(t, rd(h.anL, h.bufL), rd(h.anR, h.bufR));
    else paint(t, 0, 0);
  };
  P.tracks.forEach(fromNode);
  P.returns.forEach(fromNode);
  if (E.masterPico) {
    const v = leerPico(E.masterPico);
    if (calla) paint(P.master, 0, 0); else paint(P.master, v[0], v[1]);
  } else if (E.masterAnL) {
    if (!E._mbL) { E._mbL = new Float32Array(E.masterAnL.fftSize); E._mbR = new Float32Array(E.masterAnR.fftSize); }
    if (calla) paint(P.master, 0, 0); else paint(P.master, rd(E.masterAnL, E._mbL), rd(E.masterAnR, E._mbR));
  }
  if (!calla) stripMeters();
}
/* Medidores del Labstrip visible: reducción de ganancia, entrada y salida */

function stripMeters() {
  if (V.pane !== 'ch') return;
  PANEL_DRAW.forEach(f => { try { f(); } catch (e) { globalThis.calla?.(e) } });
  padColoresAlDia();
  const ch = curChannel(); if (!ch) return;
  const chain = ch.chain, list = ch.devs();
  /* Se comprobaba el contenedor y NO su primer hijo. Basta un fotograma que
     pille el elemento existiendo pero ya vaciado —reconstruir la cadena de
     efectos y pintar sus medidores caen en el mismo fotograma— para que
     `firstChild` sea null, y antes eso se llevaba por delante el bucle entero.
     La barra vive en el primer hijo, así que se pide ese y se comprueba. */
  const alto = (cont, sel, frac) => {
    const n = sel ? cont.querySelector(sel) : cont;
    const barra = n && n.firstElementChild;
    if (barra) barra.style.height = clamp(frac, 0, 1) * 100 + '%';
  };
  /* Todo el canal, también lo de dentro de una Cadena (RACKS · EQ4 Y STRIP
     DENTRO DE UNA CADENA): antes, `chain.forEach`, sólo el primer nivel. */
  const todos = []; devsRecorrer(ch.t, d => { todos.push(d); });
  todos.forEach(d => {
    /* EQ4 tiene el mismo visor, así que entra en el mismo repintado. Lo demás
       —medidor de reducción, entrada y salida— es del Labstrip y se salta. */
    if (d.type === 'eq4') {
      if (Math.round(d.params.spec || 0) > 0 && document.getElementById('eqc-' + d.id)) drawEQCurve(d);
      return;
    }
    if (d.type !== 'strip') return;
    const b = asaVista(d); if (!b || !b.meter) return;
    if (Math.round(d.params.spec || 0) > 0 && document.getElementById('eqc-' + d.id)) drawEQCurve(d);
    const gr = document.getElementById('gr-' + d.id);
    if (gr) alto(gr, null, b.meter.g / 24);
    const io = document.getElementById('io-' + d.id);
    if (io) {
      alto(io, '[data-m="i"]', (gainToDb(b.meter.i) + 54) / 60);
      alto(io, '[data-m="o"]', (gainToDb(b.meter.o) + 54) / 60);
    }
  });
}

/* ----------------------------------------------------------------------------
   El bucle de dibujo, y por qué el rAF va en un `finally`.
   Reportado por el usuario: en Brave sobre un Mac Intel, el loop del arreglo
   seguía sonando y el cabezal se quedó clavado. No era un cuelgue — la pestaña
   respondía— y el audio no se enteró de nada.
   La causa es de diseño, y era mía: esto era una cadena de rAF donde cada
   fotograma pide el siguiente en la ÚLTIMA sentencia. Cualquier excepción antes
   de esa línea y el siguiente fotograma no se pide NUNCA. La interfaz queda
   congelada para siempre mientras el planificador —que vive en un Worker— y el
   DSP —que vive en el AudioWorklet— siguen tan tranquilos: ninguno depende del
   rAF. De ahí el síntoma exacto: suena y no se mueve.
   Medido inyectando UNA excepción: el bucle moría con la primera —se lanzaba
   una sola vez, no una por fotograma— y no se recuperaba jamás.
   `repintar()` ya se protegía; `meters()`, `setPlayhead()` y `autoScroll()` no,
   sin ninguna razón. Ahora el cuerpo entero va en un `try` y el rAF en un
   `finally`, que es lo único que se ejecuta aunque el `catch` también falle.
   Un fotograma malo cuesta un fotograma, no la sesión.
   No se calla el fallo: se registra en la consola —una vez por mensaje
   distinto, para no inundarla si se repite— y la primera vez se avisa en
   pantalla, porque un error tragado en silencio es cómo se llega a un fallo que
   nadie reproduce. */
let TICK_FALLOS = 0, TICK_VISTOS = new Set();
/* Lo que los moduladores abiertos tienen que repintar en cada fotograma: el
   lienzo de LeFou y el cabezal de ModMax. Se buscan en el DOM en vez de llevar
   una lista aparte: una lista hay que invalidarla cada vez que se redibuja la
   cadena, y una lista desincronizada dibuja sobre algo que ya no existe. */
/* El cabezal de ModMax: que paso esta sonando, y cuales se han quedado fuera
   de la longitud elegida. Se pinta por fotograma como los visores de LeFou, y
   NO redibujando la cadena al mover el mando de Pasos: redibujar el panel
   entero sesenta veces por segundo mientras se arrastra un mando es lo que hace
   que un control se sienta pegajoso. */
const MM_REJ = document.getElementsByClassName('mmpasos');
function mmCabezal() {
  if (!MM_REJ.length) return;        // colección viva: sin rejillas, no se recorre el documento
  [...MM_REJ].forEach(g => {
    const dev = g._dev; if (!dev) return;
    const n = clamp(Math.round(dev.params.pasos) || 8, 2, MM_PASOS);
    const f = (E && E.modFase) ? E.modFase(dev.id) : null;
    const act = f ? f.paso : -1;
    g.querySelectorAll('.kb[data-paso]').forEach(k => {
      const i = +k.dataset.paso;
      k.classList.toggle('fuera', i > n);
      k.classList.toggle('tocando', i === act + 1);
    });
  });
}

})(); // ── fin de los nombres propios
