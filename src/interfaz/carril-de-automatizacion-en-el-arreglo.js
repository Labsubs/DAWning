/* ============================================================================
   Carril de automatización en el arreglo
   Puntos de ruptura sobre una línea. Clic en vacío añade punto, arrastrar lo
   mueve, Alt+clic o doble clic lo borra. El valor se dibuja con la misma curva
   que el fader, así que la línea coincide con lo que se ve en el mezclador.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { construirCarrilAuto, nuevaPistaAudio, nuevaPistaMidi, nuevaPistaGrupo, nuevaPistaRetorno, autoBorrar, autoMenuCarril, autoMoverPoner, autoMoverTramos, autoTrasMover, attachClip, cerrarSub, llenarMenu, menuBajo, menuBajoBoton, cerrarMenus });
Object.defineProperties(globalThis, { aplicaAuto: { get: () => aplicaAuto, set: v => { aplicaAuto = v; }, enumerable: true, configurable: true }, AUTO_DBL: { get: () => AUTO_DBL, set: v => { AUTO_DBL = v; }, enumerable: true, configurable: true }, autoConPuntos: { get: () => autoConPuntos, enumerable: true, configurable: true }, AUTO_MOVER: { get: () => AUTO_MOVER, set: v => { AUTO_MOVER = v; }, enumerable: true, configurable: true }, MENU_DOC: { get: () => MENU_DOC, set: v => { MENU_DOC = v; }, enumerable: true, configurable: true }, ctxDe: { get: () => ctxDe, set: v => { ctxDe = v; }, enumerable: true, configurable: true }, docDe: { get: () => docDe, enumerable: true, configurable: true }, menu: { get: () => menu, set: v => { menu = v; }, enumerable: true, configurable: true }, MENU_ABIERTO: { get: () => MENU_ABIERTO, set: v => { MENU_ABIERTO = v; }, enumerable: true, configurable: true }, TECLA_T: { get: () => TECLA_T, set: v => { TECLA_T = v; }, enumerable: true, configurable: true }, PUNTERO_T: { get: () => PUNTERO_T, set: v => { PUNTERO_T = v; }, enumerable: true, configurable: true }, MENU_VUELTA: { get: () => MENU_VUELTA, set: v => { MENU_VUELTA = v; }, enumerable: true, configurable: true } });
function construirCarrilAuto(t, ti, top, W) {
  const def = autoLane(t, t.autoView) || autoLanes(t)[0];
  // el rótulo del carril lleva el color de la familia, igual que el selector
  const fam = def ? autoFamiliaGrupo(t, def.grupo) : '';
  const box = el('div', 'autolane' + (fam ? ' fam-' + fam : ''));
  box.style.top = top + 'px'; box.style.height = AUTO_H + 'px'; box.style.width = W + 'px';
  box.dataset.i = ti;
  t.auto = t.auto || {};
  const pts = t.auto[t.autoView] || (t.auto[t.autoView] = []);

  const cv = el('canvas', 'acv');
  box.appendChild(cv);
  const capa = el('div', 'apts');
  box.appendChild(capa);
  /* Con parámetros de dispositivo, «Frecuencia» a secas no dice de cuál: el
     rótulo lleva delante el grupo —«1 · Filtro»— que es lo mismo que enseña
     el selector. */
  /* Con los pads, «Timbre» necesita DOS pasos de contexto: de qué dispositivo
     y de qué pad: el rótulo queda «FMDrums · Bombo · Timbre». */
  const rotulo = () => {
    const g = def.grupo && def.grupo !== 'Mezclador' ? def.grupo + ' · ' : '';
    return g + (def.sec ? T(def.sec) + ' · ' : '') + T(def.n) + (pts.length ? '' : ' · ' + T('sin puntos'));
  };
  box.appendChild(el('div', 'alab', rotulo()));

  const ALTO = AUTO_H;   // ojo: no llamarlo H, que es el historial de deshacer
  const xDe = b => b * V.ppb;
  const bDe = x => Math.max(0, x / V.ppb);
  const yDe = v => 3 + def.aY(v) * (ALTO - 6);
  const vDe = y => def.deY(clamp((y - 3) / (ALTO - 6), 0, 1));

  const pinta = () => {
    const w = Math.max(2, Math.min(W, 16000));
    if (cv.width !== Math.floor(w * devicePixelRatio) || cv.height !== Math.floor(ALTO * devicePixelRatio)) {
      cv.width = Math.floor(w * devicePixelRatio); cv.height = Math.floor(ALTO * devicePixelRatio);
      cv.style.width = w + 'px'; cv.style.height = ALTO + 'px';
    }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.clearRect(0, 0, w, ALTO);
    // línea de referencia: 0 dB, centro, o cero según el carril
    g.strokeStyle = TEMA.n5; g.lineWidth = 1;
    g.beginPath(); const y0 = Math.round(yDe(def.def)) + .5; g.moveTo(0, y0); g.lineTo(w, y0); g.stroke();
    g.strokeStyle = colPista(t.color); g.lineWidth = 1.5; g.beginPath();
    if (!pts.length) {
      const y = Math.round(yDe(autoEstatico(t, t.autoView))) + .5;
      g.setLineDash([3, 3]); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]);
    } else {
      /* Escalonado se dibuja como escalera: la línea tiene que decir lo que
         de verdad va a sonar. Con una diagonal entre «paso bajo» y «paso alto»
         el dibujo prometía una transición que no existe. */
      g.moveTo(0, yDe(pts[0].v));
      if (def.escalon) {
        let yPrev = yDe(pts[0].v);
        for (let i = 0; i < pts.length; i++) {
          const x = xDe(pts[i].b), y = yDe(pts[i].v);
          g.lineTo(x, yPrev); g.lineTo(x, y); yPrev = y;
        }
        g.lineTo(w, yPrev);
      } else {
        for (let i = 0; i < pts.length; i++) g.lineTo(xDe(pts[i].b), yDe(pts[i].v));
        g.lineTo(w, yDe(pts[pts.length - 1].v));
      }
      g.stroke();
      g.globalAlpha = .13; g.fillStyle = colPista(t.color);
      g.lineTo(w, ALTO); g.lineTo(0, ALTO); g.closePath(); g.fill(); g.globalAlpha = 1;
    }
    acSombraCarril(g, t, t.autoView, def, xDe, yDe, w, ALTO);   // donde manda un clip
  };

  const pintaHandles = () => {
    capa.innerHTML = '';
    pts.forEach(p => {
      const h = el('div', 'apt');
      h.style.left = xDe(p.b) + 'px'; h.style.top = yDe(p.v) + 'px';
      h.title = T(def.n) + ' ' + def.fmt(p.v) + def.u + ' · ' + fmtPos(p.b) + '  (' + T('Alt+clic borra') + ')';
      capa.appendChild(h);
      h.onpointerdown = e => {
        e.stopPropagation(); e.preventDefault();
        if (e.altKey) { autoQuitarPunto(t, t.autoView, p); return; }
        /* EL DOBLE CLIC SE RECONOCE AQUÍ, por tiempo y distancia, como en el
           lienzo del piano roll: este manejador llama a preventDefault() y con
           eso el navegador deja de sintetizar el `dblclick` —ver
           `restaurable`—, así que el `ondblclick` que había no se disparaba
           nunca con un ratón de verdad, y la guía lo anunciaba. Un arrastre
           no cuenta como primera mitad (`RST_ARRASTRE_PREV`). */
        const ahora = performance.now();
        if (ahora - AUTO_DBL.t < 420 && !RST_ARRASTRE_PREV
            && Math.abs(e.clientX - AUTO_DBL.x) < 8 && Math.abs(e.clientY - AUTO_DBL.y) < 8) {
          autoQuitarPunto(t, t.autoView, p); return;
        }
        Object.assign(AUTO_DBL, { t: ahora, x: e.clientX, y: e.clientY });
        const r = box.getBoundingClientRect();
        let anotado = false;
        arrastre(e, {
          umbral: 1,
          onMove: ev => {
            if (!anotado) { anotado = true; H.push(); }
            p.b = snap(bDe(ev.clientX - r.left));
            p.v = vDe(ev.clientY - r.top);
            autoOrdenar(pts);
            refresca();
          },
          onEnd: () => { if (anotado) aplicaAuto(t); }
        });
      };
    });
  };

  const refresca = () => { pinta(); pintaHandles(); const lb = box.querySelector('.alab'); if (lb) lb.textContent = rotulo(); };
  /* La grabación de automatización redibuja la curva mientras suena, sin los
     tiradores: con cien puntos por segundo serían cien elementos nuevos. */
  box._arec = { t, k: t.autoView, pinta };

  box.onpointerdown = e => {
    if (e.target.closest('.apt')) return;
    if (e.button !== 0) return;
    e.preventDefault();
    H.push();
    const r = box.getBoundingClientRect();
    // primer punto sobre un carril vacío: se ancla también el valor actual en 0
    if (!pts.length) autoPonerPunto(pts, 0, autoEstatico(t, t.autoView));
    const p = autoPonerPunto(pts, snap(bDe(e.clientX - r.left)), vDe(e.clientY - r.top));
    autoOrdenar(pts);
    refresca(); aplicaAuto(t);
    arrastre(e, {
      onMove: ev => { p.v = vDe(ev.clientY - r.top); p.b = snap(bDe(ev.clientX - r.left)); autoOrdenar(pts); refresca(); },
      onEnd: () => aplicaAuto(t)
    });
  };

  /* Botón derecho: borrar este carril o toda la automatización de la pista
     (`autoMenuCarril`). Con un rango marcado encima manda el menú del rango,
     que se engancha antes, en captura sobre #lanes. */
  box.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); autoMenuCarril(e, t); };

  refresca();
  return box;
}
/* ---- crear pistas ----
   Las cuatro acciones tienen nombre porque las comparten tres sitios: el
   desplegable «Nueva pista», los atajos de teclado y el menú Editar. Antes
   eran cuatro `onclick` sueltos y no había forma de invocarlas desde fuera. */
function nuevaPistaAudio() {
  H.push();
  P.tracks.push(pdefPistaPoner(newTrack('audio', 'Audio ' + (P.tracks.length + 1), P.tracks.length)));
  E.rehacerCadenas(); renderAll();         // PISTAS EN CALIENTE: sin rehacer las demás
}
function nuevaPistaMidi() {
  H.push();
  P.tracks.push(pdefPistaPoner(newTrack('midi', 'MIDI ' + (P.tracks.length + 1), P.tracks.length)));
  E.rehacerCadenas(); renderAll();
}
function nuevaPistaGrupo() {
  H.push();
  const g = newTrack('group', 'Grupo ' + (P.tracks.filter(x => x.type === 'group').length + 1), P.tracks.length);
  P.tracks.push(g); E.rehacerCadenas(); renderAll();
  toast('Grupo creado · manda pistas a él con el botón de salida del mezclador');
}
function nuevaPistaRetorno() {
  H.push();
  const r = newTrack('return', String.fromCharCode(65 + P.returns.length) + ' Retorno', 5 + P.returns.length);
  /* Un retorno nuevo nace SIN efectos: quien lo crea sabe qué quiere poner
     en él, y una reverb puesta de antemano había que quitarla cada vez. */
  r.pre = false;
  P.returns.push(r); P.tracks.forEach(t => t.sends.push(0)); E.rebuild(); renderAll();
  selectChannel('ret', P.returns.length - 1); $('#vMix').click();
}

/* Reprograma: si suena, hay que rehacer la ventana ya encolada */
function aplicaAuto(canal) {
  if (!E) return;
  E.limpiarAutomatizacion();
  E.applyMix();
  if (E.playing) { E.schedLB = E.linearBeat(); }
  /* El panel del dispositivo marca en ámbar los mandos que tienen carril: si
     no se le avisa, el primer punto que dibujas no enciende nada hasta que el
     panel se reconstruya por otro motivo. */
  invalidar('detail', 'heads');
}

/* ---- borrar automatización ----
   Lo pidió Lord Labsubs el 1-oct-2026: desde el botón derecho del carril,
   borrar ESTE carril o TODA la automatización de la pista. Las claves se
   quitan de `canal.auto` DESPUÉS de `limpiarAutomatizacion`, que recorre esas
   mismas claves para cancelar las rampas ya programadas y devolver cada
   parámetro a su mando: quitadas antes, el parámetro se quedaría donde lo
   dejó el carril. Un carril que se está grabando cierra antes la pasada.
   Y los tres caminos de vuelta al mando: los de `set()` con su `quieto`, en
   `limpiarAutomatizacion`; el mezclador con `applyMix`, en `aplicaAuto`; y un
   AudioParam de dispositivo —el corte de Filtr—, que no tiene ninguno de los
   dos y se quedaba donde lo dejó la última rampa, aquí. */
function autoBorrar(canal, claves) {
  const auto = canal && canal.auto;
  if (!auto) return 0;
  const ks = claves.filter(k => auto[k] && auto[k].length);
  if (!ks.length) return 0;
  if (ks.some(k => arecEscribe(canal, k))) arecCerrar(false);
  H.push();
  E.limpiarAutomatizacion();
  ks.forEach(k => {
    const dst = autoPartes(k) && E.autoDestino(canal, k);
    if (!dst || !dst.p) return;
    const v = autoEstatico(canal, k), ahora = ctx.currentTime;
    try { dst.p.setTargetAtTime((dst.f || (x => x))(v), ahora, 0.005); } catch (e) { globalThis.calla?.(e) }
    if (dst.extra) { try { dst.extra.p.setTargetAtTime(dst.extra.f(v), ahora, 0.005); } catch (e) { globalThis.calla?.(e) } }
  });
  ks.forEach(k => { delete auto[k]; });
  aplicaAuto(canal);
  invalidar('lanes');
  toast(ks.length === 1 ? T('Carril borrado · ⌘Z lo devuelve') : ks.length + ' ' + T('carriles borrados · ⌘Z los devuelve'));
  return ks.length;
}
/* Quitar un punto a mano —Alt+clic o doble clic sobre él— reprograma lo que
   suena, y si era el ÚLTIMO del carril, el carril deja de existir y el
   parámetro vuelve a su mando por el mismo camino que «Borrar este carril».
   Hasta el 3-oct-2026 el doble clic no llegaba nunca —ver el tirador—, y su
   código dejaba la clave con un array vacío: un AudioParam de dispositivo
   —el corte de Filtr— se habría quedado donde lo dejó la última rampa hasta
   reconstruir el grafo. Y el Alt+clic no reprogramaba: lo borrado seguía
   sonando lo que quedaba de la ventana del planificador. */
let AUTO_DBL = { t: 0, x: 0, y: 0 };
function autoQuitarPunto(canal, k, p) {
  const pts = canal && canal.auto && canal.auto[k];
  const i = pts ? pts.indexOf(p) : -1;
  if (i < 0) return;
  if (pts.length === 1) { autoBorrar(canal, [k]); return; }
  H.push(); pts.splice(i, 1); aplicaAuto(canal); invalidar('lanes');
}
/* Las claves de los carriles de un canal que tienen algo escrito. */
const autoConPuntos = canal => Object.keys((canal && canal.auto) || {}).filter(k => canal.auto[k] && canal.auto[k].length);
/* El menú del carril. Cada entrada dice cuánto se lleva, y sin nada que
   borrar sale apagada. */
function autoMenuCarril(e, t) {
  const k = t.autoView, n = ((t.auto || {})[k] || []).length;
  const todas = autoConPuntos(t);
  menu(e, [
    [T('Borrar este carril') + ' (' + n + ' ' + T(n === 1 ? 'punto' : 'puntos') + ')', n ? () => autoBorrar(t, [k]) : null, null, null, 1],
    [T('Borrar toda la automatización de la pista') + ' (' + todas.length + ' ' + T(todas.length === 1 ? 'carril' : 'carriles') + ')',
      todas.length ? () => autoBorrar(t, todas) : null, null, null, 1]
  ]);
}

/* ---------- la automatización al mover clips (9-oct-2026) ----------
   Lord Labsubs: «si desplazo clips y hay automatización grabada, DAWning
   pregunte si quiero que los datos de automatización se muevan o se queden
   como están. Vale tanto para clips de una única pista como si hay varios
   seleccionados de varias pistas». Al soltar un arrastre que ha movido clips
   en el TIEMPO, si alguna de sus pistas tiene algo escrito, se pregunta —o
   se hace lo que se dejó recordado: `AUTO_MOVER`, de la máquina
   (`dawning.autoMover`), y se cambia en Edición—.
   MOVERLA es llevarse lo escrito bajo cada clip —en el tramo que ocupaba— al
   tramo que ocupa ahora, en su pista: lo de fuera no cambia —se fijan puntos
   en los bordes—, lo que había en el destino queda pisado, y el hueco que
   deja se une con lo de los lados. Un clip que cambia de pista no se la
   lleva: los carriles son de la pista y de sus dispositivos. Todo va en el
   mismo paso de deshacer que el arrastre. */
let AUTO_MOVER = 'preguntar';
try { AUTO_MOVER = localStorage.getItem('dawning.autoMover') || 'preguntar'; } catch (e) { globalThis.calla?.(e) }
function autoMoverPoner(v) { AUTO_MOVER = v; try { localStorage.setItem('dawning.autoMover', v); } catch (e) { globalThis.calla?.(e) } }
/* Llevar lo escrito en `canal` bajo los tramos `tr` ([{a, b}]) `ds` pulsos.
   Devuelve cuántos carriles ha tocado. */
function autoMoverTramos(canal, tr, ds) {
  if (!canal || !canal.auto || !tr.length || Math.abs(ds) < 1e-9) return 0;
  const R = [];
  tr.slice().sort((x, y) => x.a - y.a).forEach(x => {
    const u = R[R.length - 1];
    if (u && x.a <= u.b + 1e-9) u.b = Math.max(u.b, x.b); else R.push({ a: x.a, b: x.b });
  });
  const D = R.map(x => ({ a: x.a + ds, b: x.b + ds }));
  const en = (L, b) => L.some(x => b >= x.a - 1e-9 && b <= x.b + 1e-9);
  const EPS = 1e-4;
  let n = 0;
  Object.keys(canal.auto).forEach(k => {
    const pts = canal.auto[k];
    if (!pts || !pts.length || !pts.some(p => en(R, p.b) || en(D, p.b))) return;
    if (typeof arecEscribe === 'function' && arecEscribe(canal, k)) arecCerrar(false);
    const def = autoLane(canal, k), esc = !!(def && def.escalon);
    const val = (L, b) => esc ? autoValorEscalon(L, b) : autoValorEn(L, b);
    // lo que viaja: lo de dentro, con su valor en el principio —y en el final, si rampa—
    const seg = [];
    R.forEach(x => {
      seg.push({ b: x.a + ds, v: val(pts, x.a) });
      pts.forEach(p => { if (p.b > x.a + 1e-9 && p.b < x.b - 1e-9) seg.push(Object.assign({}, p, { b: p.b + ds })); });
      if (!esc) seg.push({ b: x.b + ds, v: val(pts, x.b) });
    });
    // lo que se queda, con los bordes del hueco fijados: fuera no cambia nada
    const resto = pts.filter(p => !en(R, p.b)).map(p => Object.assign({}, p));
    R.forEach(x => {
      if (!esc) resto.push({ b: x.a, v: val(pts, x.a) });
      resto.push({ b: x.b, v: val(pts, x.b) });
    });
    resto.sort((p, q) => p.b - q.b);
    // y alrededor del destino, lo que había justo fuera
    const bordes = [];
    D.forEach(x => {
      if (!esc && !en(D, x.a - EPS) && x.a - EPS >= 0) bordes.push({ b: x.a - EPS, v: val(resto, x.a) });
      if (esc) bordes.push({ b: x.b, v: val(resto, x.b) });
      else if (!en(D, x.b + EPS)) bordes.push({ b: x.b + EPS, v: val(resto, x.b) });
    });
    const todos = resto.filter(p => !en(D, p.b)).map(p => [p, 0])
      .concat(bordes.map(p => [p, 1]), seg.map(p => [p, 2]))
      .filter(([p]) => p.b >= -1e-9)
      .sort((x, y) => x[0].b - y[0].b || x[1] - y[1]);
    // sin dos puntos en el mismo pulso: manda el que viaja
    const fin = [];
    todos.forEach(([p]) => {
      const u = fin[fin.length - 1];
      if (u && Math.abs(u.b - p.b) < 1e-6) fin[fin.length - 1] = p; else fin.push(p);
    });
    canal.auto[k] = fin;
    n++;
  });
  if (n && typeof aplicaAuto === 'function') aplicaAuto(canal);
  return n;
}
/* Al soltar un arrastre: `init` son los clips movidos con su `s0` y su
   pista de origen (`home`). */
function autoTrasMover(init) {
  const quietos = init.filter(g => Math.abs(g.c.start - g.s0) > 1e-9 && g.home.clips.includes(g.c));
  if (!quietos.length) return;
  const pistas = [...new Set(quietos.map(g => g.home))];
  if (!pistas.some(t => autoConPuntos(t).length)) return;
  const hacer = () => {
    let n = 0;
    pistas.forEach(t => {
      const porDs = new Map();
      quietos.filter(g => g.home === t).forEach(g => {
        const ds = +(g.c.start - g.s0).toFixed(9);
        if (!porDs.has(ds)) porDs.set(ds, []);
        porDs.get(ds).push({ a: g.s0, b: g.s0 + g.c.len });
      });
      porDs.forEach((tr, ds) => { n += autoMoverTramos(t, tr, ds); });
    });
    invalidar('lanes');
    if (n) toast(T('{n} carril(es) de automatización movido(s) con los clips').replace('{n}', n));
  };
  if (AUTO_MOVER === 'mover') { hacer(); return; }
  if (AUTO_MOVER === 'dejar') return;
  const recordar = (m, v) => { const c = m.querySelector('#autoMoverRec'); if (c && c.checked) autoMoverPoner(v); };
  modal('Mover clips con automatización',
    `<p>Has movido clips en pistas que tienen automatización escrita. ¿La que hay debajo de los clips se va con ellos o se queda donde está?</p>
     <label class="chk"><input type="checkbox" id="autoMoverRec"> <span>Recordar la respuesta (se cambia en Edición → Automatización al mover clips)</span></label>`,
    [['Moverla con los clips', m => { recordar(m, 'mover'); closeModal(); hacer(); }, true],
     ['Dejarla donde está', m => { recordar(m, 'dejar'); closeModal(); }]]);
}
function attachClip(d, t, c, ti) {
  d.onpointerdown = e => {
    if (e.button !== 0) return;
    if (V.tool === 'range') return;                 // lo gestiona el carril
    const r = $('#lanes').getBoundingClientRect();
    const at = snap((e.clientX - r.left) / V.ppb);

    // --- herramientas de edición ---
    if (V.tool === 'cut') {
      e.stopPropagation();
      H.push();
      const antes = new Set(t.clips.map(x => x.id));
      const b = splitClip(t, c, at);
      // un clip de audio en bucle se parte en tres: todos los trozos, seleccionados
      const ids = [c.id].concat(t.clips.filter(x => !antes.has(x.id)).map(x => x.id));
      setSelection(ids, c.id);
      clipsTocados(ids, [t]);
      toast(b ? 'Clip dividido en ' + fmtPos(at) : 'Corta dentro del clip');
      return;
    }
    if (V.tool === 'del') {
      e.stopPropagation(); H.push();
      t.clips.splice(t.clips.indexOf(c), 1); V.sel.delete(c.id);
      if (V.autoFade) autoFades(t);
      clipsTocados([c.id], [t]); return;
    }
    if (V.tool === 'mute') {
      e.stopPropagation(); H.push();
      c.mute = !c.mute; clipsTocados([c.id], [t]); return;
    }

    /* DOBLE TOQUE EN UN TIRADOR DE FUNDIDO: sin fundido. Se reconoce aquí, por
       tiempo y distancia, y no con `dblclick`: el arrastre captura el puntero
       sobre documentElement y el navegador ya no le entrega el doble clic al
       tirador (lo mismo que cuenta `restaurable`). */
    if (e.target.classList && e.target.classList.contains('fd')) {
      const k = e.target.classList.contains('fi') ? 'fin' : 'fout', ahora = performance.now(), u = d._fdUlt;
      d._fdUlt = { k, t: ahora, x: e.clientX, y: e.clientY };
      if (u && u.k === k && ahora - u.t < 420 && Math.abs(e.clientX - u.x) < 8 && Math.abs(e.clientY - u.y) < 8) {
        d._fdUlt = null; e.stopPropagation(); e.preventDefault();
        if (c[k] > 0) { H.push(); c[k] = 0; delete c[k + 'A']; clipsTocados([c.id], [t]); }
        return;
      }
    }

    // --- selección ---
    // un clip agrupado nunca se selecciona solo: el grupo entra entero
    const hermanos = conSuGrupo(c).map(x => x.c.id);
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      if (hermanos.length) { const dentro = V.sel.has(c.id); hermanos.forEach(id => dentro ? V.sel.delete(id) : V.sel.add(id)); V.selClipId = dentro ? [...V.sel][0] || null : c.id; }
      else toggleSelection(c.id);
      pintarSeleccion(); return;
    }
    if (!V.sel.has(c.id)) setSelection(hermanos.length ? hermanos : [c.id], c.id);
    else V.selClipId = c.id;

    const cls = e.target.classList;
    const mode = cls.contains('fd') ? (cls.contains('fi') ? 'fi' : 'fo')
      : cls.contains('rl') ? 'loop'
      : cls.contains('hd') ? (cls.contains('l') ? 'l' : 'r') : 'mv';

    /* UN CLIP A UN PAD (ver DRAMMAR · UN CLIP A UN PAD). Pulsar un clip elige
       su pista y abre su editor abajo, y con eso los pads de Drammar se iban
       antes de poder llegar a ellos. Con un Drammar a la vista, la pista y el
       editor esperan a SOLTAR, y si se suelta en un pad no cambian. */
    const aPad = mode === 'mv' && drDianasALaVista();
    const mostrar = () => {
      V.selTrack = ti;
      pintarSeleccion();          // (19-dic-2026) sólo las clases: ver pintarSeleccion()
      showDetail(clipsDeAudio(t) ? 'ae' : 'pr');
    };
    if (aPad) pintarSeleccion(); else mostrar();

    // con la herramienta de selección, el clip no se arrastra: manda el área
    if (V.tool === 'range') return;

    let noted = false, moved = false;
    const note = () => { if (!noted) { noted = true; H.push(); } };
    const x0 = e.clientX, y0 = e.clientY, alt = e.altKey;
    const selAntes = [...V.sel], selClipAntes = V.selClipId;

    // estado inicial de TODO lo seleccionado, para moverlo en bloque
    let group = mode === 'mv' ? selectedClips() : [{ c, t, ti }];
    if (alt && mode === 'mv') {
      note();
      const copies = group.map(g => {
        const n = JSON.parse(JSON.stringify(g.c)); n.id = uid('c'); g.t.clips.push(n);
        return { c: n, t: g.t, ti: g.ti };
      });
      setSelection(copies.map(x => x.c.id), copies[0].c.id);
      group = copies;
    }
    const init = group.map(g => ({ ...g, i0: g.t.clips.indexOf(g.c), s0: g.c.start, l0: g.c.len, o0: g.c.offset || 0, home: g.t,
      m0: g.c.marks ? JSON.parse(JSON.stringify(g.c.marks)) : null,
      fi0: g.c.fin || 0, fo0: g.c.fout || 0,
      a0: g.c.auto ? JSON.parse(JSON.stringify(g.c.auto)) : null }));
    /* La lectura del fundido, mientras se arrastra: en milisegundos, como en el
       editor de audio, y pegada al tirador. */
    const lectura = (mode === 'fi' || mode === 'fo') ? d.querySelector('.fdv') : null;
    const tirador = lectura ? e.target : null;
    const prim = init.find(g => g.c.id === V.selClipId) || init[0];
    /* De vuelta a donde estaban —su pista y su sitio en la lista—: lo que se
       suelta en un pad no se mueve. */
    const volver = () => init.forEach(g => {
      const cur = P.tracks.find(x => x.clips.includes(g.c));
      if (cur && cur !== g.home) {
        cur.clips.splice(cur.clips.indexOf(g.c), 1);
        g.home.clips.splice(Math.min(g.i0 < 0 ? g.home.clips.length : g.i0, g.home.clips.length), 0, g.c);
      }
      g.c.start = g.s0;
    });

    const mv = ev => {
      if (aPad) {
        const dn = drDianaEn(ev.clientX, ev.clientY);
        drMarcarDiana(dn);
        if (dn) { if (noted) { volver(); invalidar('lanes'); } return; }
      }
      note(); moved = true;
      const target = prim.c;
      if (mode === 'loop' && !target.loop) {
        target.loop = true;
        if (!target.loopLen || target.loopLen <= 0.01) target.loopLen = Math.max(0.25, naturalLen(target, t) || target.len);
      }
      const db = (ev.clientX - x0) / V.ppb;
      if (mode === 'fi' || mode === 'fo') {
        /* SIN REJILLA: un fundido se ajusta de oído y en milisegundos, y con
           la rejilla a un pulso no se podría hacer uno de 10 ms. Cada fundido
           cabe en lo que deja el otro. Puesto a mano, deja de ser de Auto
           (`finA`/`foutA`): Auto ya no lo toca. */
        const L = target.len;
        if (mode === 'fi') {
          let v = clamp(prim.fi0 + db, 0, Math.max(0, L - (target.fout || 0)));
          if (v < 0.001) v = 0;
          target.fin = v; delete target.finA;
        } else {
          let v = clamp(prim.fo0 - db, 0, Math.max(0, L - (target.fin || 0)));
          if (v < 0.001) v = 0;
          target.fout = v; delete target.foutA;
        }
        const v = mode === 'fi' ? target.fin : target.fout;
        lectura.textContent = (mode === 'fi' ? T('Entrada') : T('Salida')) + ' · ' + Math.round(E.b2s(v) * 1000) + ' ms';
        lectura.classList.add('on'); tirador.classList.add('on');
        lectura.style.left = mode === 'fi' ? clamp(v * V.ppb + 6, 0, Math.max(0, target.len * V.ppb - 70)) + 'px' : '';
        lectura.style.right = mode === 'fo' ? clamp(v * V.ppb + 6, 0, Math.max(0, target.len * V.ppb - 70)) + 'px' : '';
        invalidar('lanes');
        return;
      }
      if (mode === 'mv') {
        const ds = Math.max(-prim.s0, snap(prim.s0 + db) - prim.s0);
        const dy = Math.round((ev.clientY - y0) / Math.max(20, TH_BASE(P.tracks[ti])));
        init.forEach(g => {
          g.c.start = Math.max(0, g.s0 + ds);
          const ni = clamp(g.ti + dy, 0, P.tracks.length - 1);
          const cur = P.tracks.find(x => x.clips.includes(g.c));
          if (cur && cur !== P.tracks[ni] && tipoClips(P.tracks[ni]) === tipoClips(g.home)) {
            cur.clips.splice(cur.clips.indexOf(g.c), 1);
            P.tracks[ni].clips.push(g.c);
          }
        });
      } else if (mode === 'loop') {
        /* El suelo es el CONTENIDO —entrada más una vuelta—, no la vuelta
           sola: con entrada puesta, un clip más corto que eso se queda sin
           dar la primera vuelta. */
        const suelo = bucCont(target);
        target.len = Math.max(suelo, snap(prim.l0 + db) || suelo);
      } else if (mode === 'r') {
        target.len = Math.max(V.snap || .125, snap(prim.l0 + db));
        if (!target.loop) target.loopLen = target.len;
      } else {
        /* Borde izquierdo. El límite NO es recortar el offset a 0 al final
           —eso dejaba `start` y `len` corriendo mientras la lectura se quedaba
           clavada en el principio del archivo, o sea que el contenido se
           deslizaba respecto a la línea de tiempo— sino un tope sobre cuánto
           puede moverse el borde. */
        const rep = repLen(c, t), enBucle = !!c.loop && rep > 0.01;
        let dd = Math.max(0, snap(prim.s0 + db)) - prim.s0;
        /* En un clip en bucle la lectura vuelve al principio cada `rep` pulsos
           contados desde `start`, así que mover el borde media vuelta corre
           TODAS las repeticiones: lo que sonaba en un punto de la línea de
           tiempo pasa a sonar otra cosa. El borde se mueve por repeticiones
           enteras —quitas o añades vueltas, no trozos de vuelta— y así los
           puntos de salto se quedan donde estaban y el offset no se toca.
           Vale igual para audio y para MIDI, que repite con la misma regla. */
        if (enBucle) dd = Math.round(dd / rep) * rep;
        // un clip sin bucle no puede empezar antes del primer sample del archivo
        else if (clipsDeAudio(t)) dd = Math.max(dd, pulsosFuente(target, -prim.o0, 0, prim.s0));
        if (prim.l0 - dd > 0.05) {
          target.start = prim.s0 + dd; target.len = prim.l0 - dd;
          if (clipsDeAudio(t) && !enBucle) {
            target.offset = prim.o0;
            if (prim.m0) target.marks = JSON.parse(JSON.stringify(prim.m0));
            if (prim.a0) target.auto = JSON.parse(JSON.stringify(prim.a0));   // se corre desde como estaba al pulsar
            correrContenido(target, dd, prim.s0);
          }
        }
      }
      invalidar('lanes');   // una vez por fotograma, no una por evento de puntero
    };
    const up = ev => {
      if (lectura) { lectura.classList.remove('on'); tirador.classList.remove('on'); }
      if (aPad) {
        const dn = ev && ev.type === 'pointerup' ? drDianaEn(ev.clientX, ev.clientY) : null;
        drMarcarDiana(null);
        if (dn) {
          if (noted) {
            volver();
            if (alt) {                     // las copias de ⌥ no se quedan
              init.forEach(g => { const x = P.tracks.find(y => y.clips.includes(g.c)); if (x) x.clips.splice(x.clips.indexOf(g.c), 1); });
              setSelection(selAntes, selClipAntes);
            }
            H.soltar(1);                   // nada se ha movido: el paso es el del pad
          }
          invalidar('lanes');
          drSoltarClip(dn.w.dataset.dr, dn.nota, c, t, false);
          return;
        }
        mostrar();
      }
      if (!noted) return;
      if (V.autoFade) P.tracks.forEach(autoFades);
      /* Al soltar, no antes: reprogramar en cada fotograma del arrastre haría
         reentrar el clip decenas de veces. Se pasan también las pistas de origen
         porque un clip arrastrado a otra pista deja huérfana a la primera. */
      const pistas = [...new Set(init.map(g => g.home).concat(
        init.map(g => P.tracks.find(x => x.clips.includes(g.c))).filter(Boolean)))];
      clipsTocados(init.map(g => g.c.id), pistas);
      // y la automatización de debajo, si la hay: se pregunta (ver autoTrasMover)
      if (mode === 'mv' && !alt && moved) autoTrasMover(init);
    };
    arrastre(e, { umbral: 2, onMove: mv, onEnd: up });
  };
  d.oncontextmenu = e => { e.preventDefault(); clipMenu(e, t, c); };
  d.ondblclick = () => showDetail(clipsDeAudio(t) ? 'ae' : 'pr');
}

/* menús contextuales */
/* Rellena el popover. `items` son [etiqueta, fn] o [etiqueta, fn, atajo],
   '-' como separador, y una cadena suelta como título deshabilitado. */
/* Un elemento de menú es [rótulo, acción, atajo, submenú?]. Si trae submenú
   —una lista con la misma forma— se despliega a un lado al pasar el ratón, y
   el rótulo deja de ser pulsable si no tiene acción propia. Hacía falta para
   Guía de referencia ▸ Efectos ▸ cada efecto: tres niveles. */
/* ---- el menú se dibuja en el documento donde se ha hecho clic ----
   Con el mezclador en su propia ventana, `$('#ctx')` seguía siendo el menú de
   la ventana principal: pulsar el botón derecho sobre una tira del segundo
   monitor abría el menú en el primero. Ahora cada documento tiene el suyo, y
   al que no lo tenga se le fabrica al vuelo —el estilo ya está clonado allí—. */
let MENU_DOC = null;
function ctxDe(doc) {
  const d = doc || document;
  let m = d.getElementById('ctx');
  if (!m) {
    m = d.createElement('div'); m.id = 'ctx'; d.body.appendChild(m);
    const sm = d.createElement('div'); sm.id = 'ctxsub'; d.body.appendChild(sm);
  }
  return m;
}
function subDe(doc) { ctxDe(doc); return (doc || document).getElementById('ctxsub'); }
const docDe = x => (x && (x.ownerDocument || (x.target && x.target.ownerDocument))) || document;

function cerrarSub() {
  docsTodos().forEach(d => {
    if (!d) return;
    const sm = d.getElementById('ctxsub');
    if (sm) sm.classList.remove('on');
    [...d.querySelectorAll('#ctx div.sub')].forEach(x => x.classList.remove('abierto'));
  });
}
function abrirSub(padre, items) {
  const doc = docDe(padre);
  const win = doc.defaultView || window;
  const sm = subDe(doc);
  llenarMenu(sm, items);
  sm.classList.add('on');
  [...doc.querySelectorAll('#ctx div.sub')].forEach(d => d.classList.toggle('abierto', d === padre));
  const r = padre.getBoundingClientRect();
  // a la derecha si cabe; si no, al otro lado
  const x = r.right + sm.offsetWidth + 8 < win.innerWidth ? r.right + 1 : r.left - sm.offsetWidth - 1;
  sm.style.left = Math.max(4, x) + 'px';
  sm.style.top = Math.max(4, Math.min(r.top - 3, win.innerHeight - sm.offsetHeight - 8)) + 'px';
}
function llenarMenu(m, items) {
  m.innerHTML = '';
  m.setAttribute('role', 'menu');
  items.forEach(it => {
    if (it === '-') { const h = el('hr'); h.setAttribute('role', 'separator'); m.appendChild(h); return; }
    if (typeof it === 'string') { const t = el('div', 'dis', it); t.setAttribute('role', 'presentation'); m.appendChild(t); return; }
    const ka = it[2] ? `<span class="ka">${it[2]}</span>` : '';
    const sub = it[3];
    /* El rótulo se traduce aquí y no en cada lista: los menús se construyen en
       veinte sitios distintos y todos acaban en esta línea. El atajo no se
       traduce —⌘S es ⌘S en los dos idiomas—, así que se pega después. */
    /* `it[4]` marca el rótulo como nombre propio —el de un dispositivo— y lo
       saca del diccionario. Con `el` pasaría dos veces por T(): una aquí y
       otra dentro, y basta con que el nombre coincida con una clave para que
       «Filtro» salga como «Filter» en inglés. */
    const d = it[4] ? elx('div', sub ? 'sub' : '', it[0] + ka)
      : el('div', sub ? 'sub' : '', T(it[0]) + ka);
    // para el teclado y el lector (ver `teclaMenu`)
    d.setAttribute('role', 'menuitem'); d.tabIndex = -1;
    if (sub) d.setAttribute('aria-haspopup', 'menu');
    /* `it[5]` = { id, abierta }: una CABECERA DE ACORDEÓN (el menú MIDI). Se
       pulsa sin cerrar el menú —quien la define lo vuelve a pintar con otra
       sección abierta— y le dice su estado a un lector con `aria-expanded`. */
    if (it[5] && it[1]) {
      d.classList.add('ac'); d.classList.toggle('abierta', !!it[5].abierta);
      d.classList.toggle('ac2', !!it[5].nivel);    // un bloque DENTRO de una sección
      d.setAttribute('aria-expanded', it[5].abierta ? 'true' : 'false');
      d.dataset.ac = it[5].id;
      if (m.id === 'ctx') d.onmouseenter = cerrarSub;
      d.onclick = () => it[1]();
      m.appendChild(d);
      return;
    }
    if (sub) {
      d.onmouseenter = () => abrirSub(d, typeof sub === 'function' ? sub() : sub);
      if (it[1]) d.onclick = () => { cerrarMenus(); it[1](); };
      m.appendChild(d);
      return;
    }
    if (!it[1]) { d.className = 'dis'; d.setAttribute('aria-disabled', 'true'); m.appendChild(d); return; }
    // salir de un elemento normal cierra el submenú que hubiera abierto otro
    if (m.id === 'ctx') d.onmouseenter = cerrarSub;
    d.onclick = () => { cerrarMenus(); it[1](); };
    m.appendChild(d);
  });
}
function menu(e, items) {
  const doc = docDe(e), win = doc.defaultView || window;
  cerrarMenus();
  MENU_DOC = doc;
  const m = ctxDe(doc); m.classList.remove('barra');
  llenarMenu(m, items);
  m.classList.add('on');   // hay que medirlo YA visible: offsetHeight valía 0
  m.style.left = Math.min(e.clientX, win.innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = Math.min(e.clientY, win.innerHeight - m.offsetHeight - 20) + 'px';
  menuFoco(m);
}
/* Igual, pero anclado bajo un botón de la barra de menús en vez de al puntero. */
function menuBajo(btn, items) {
  /* LOS MENÚS DE LA BARRA, COMO EL NAVEGADOR: los de la barra van en pastillas.
     Si construirlo fallara, el de siempre, que un menú que no se abre deja a
     la persona sin Archivo. */
  if (MENU_NAV && btn && btn.dataset && btn.dataset.m && btn.closest && btn.closest('#menubar')) {
    try { navAbrir(btn, items); return; }
    catch (e) { console.error('[menús] el de pastillas no se pudo abrir; va el de siempre', e); navCerrar(); }
  }
  const m = $('#ctx');
  llenarMenu(m, items);
  m.classList.add('barra', 'on');
  const r = btn.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.min(r.bottom + 2, innerHeight - m.offsetHeight - 8) + 'px';
  $$('#menubar .mbtn').forEach(b => b.classList.toggle('on', b === btn));
  MENU_ABIERTO = btn;
  menuFoco(m);
}
/* Como menuBajo, pero para un botón que no vive en la barra de menús: no toca
   MENU_ABIERTO ni marca ningún `.mbtn`, así que pasar el ratón por la barra no
   se lo lleva por delante. */
function menuBajoBoton(btn, items) {
  const doc = docDe(btn), win = doc.defaultView || window;
  cerrarMenus();
  MENU_DOC = doc;
  const m = ctxDe(doc);
  llenarMenu(m, items);
  m.classList.remove('barra');
  m.classList.add('on');
  const r = btn.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(r.left, win.innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.min(r.bottom + 2, win.innerHeight - m.offsetHeight - 8) + 'px';
  menuFoco(m);
}
let MENU_ABIERTO = null;
/* para `menuFoco` y `teclaMenu`: la última tecla, el último clic y a dónde
   vuelve el foco al cerrar */
let TECLA_T = 0, PUNTERO_T = 0, MENU_VUELTA = null;
function cerrarMenus() {
  const vuelta = MENU_VUELTA; MENU_VUELTA = null;
  const dentro = docsTodos().some(d => d && d.activeElement && d.activeElement.closest && d.activeElement.closest('#ctx,#ctxsub,#menunav'));
  cerrarSub();
  docsTodos().forEach(d => {
    const m = d && d.getElementById('ctx');
    if (m) { m.classList.remove('on', 'barra', 'desplegado'); m.style.maxHeight = ''; }
  });
  navCerrar();
  $$('#menubar .mbtn').forEach(b => b.classList.remove('on'));
  MENU_ABIERTO = null; MENU_POR_HOVER = false; MENU_DOC = null;
  if (dentro) {
    if (vuelta && vuelta.isConnected) { try { vuelta.focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) } }
    else docsTodos().forEach(d => { if (d && d.activeElement && d.activeElement.closest && d.activeElement.closest('#ctx,#ctxsub,#menunav')) d.activeElement.blur(); });
  }
}
addEventListener('mousedown', e => {
  if (e.target.closest('#ctx') || e.target.closest('#ctxsub') || e.target.closest('#menunav') || e.target.closest('#menubar .mbtn')) return;
  cerrarMenus();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && MENU_ABIERTO) { e.stopPropagation(); cerrarMenus(); } }, true);

})(); // ── fin de los nombres propios
