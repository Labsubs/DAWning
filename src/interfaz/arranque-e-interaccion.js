/* ============================ ARRANQUE E INTERACCIÓN ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { makeDrag, ppbMin, zoomH, zoomV, zoomHEn, zoomAnclar, lzNodos, lzAsegurar, lzCompas0, lzNuevoMidi, lzPonerAudio, lzSeleccionar, lzPararPista, lzLanzarEscena, lzPararTodo, lzSobreConmutar, lzTomasModoConmutar, lzSobreBotones, lzSobreRep, lzSobreCerrarTodas, lzTomaPoner, lzTomasItems, lzTomasDialogo, lzSoltarHueco, lzSgDialogo, lzSgDialogoEscena, lzSgEncadenar, lzItemsLanzamiento, lzGrabandoEn, lzRecNota, lzRecMeter, lzRecFin, lzRecPararTodo, lzRecCorrer, lzVolverAlArreglo, lzHayLanzador, lzInsertarEscena, lzBorrarEscena, lzBorrarSel, volcarDesde, lzHuecoLibre, volcarClip, lzGrabarEmpezar, lzGrabarFin, lzGrabarAviso, lzGrabPlan, lzGrabCerrar, lzGrabVivo, lzSelClips, lzEscenaAlFinal, lzSeleccionarTodo, lzDuplicarSel, lzCopiar, lzPegar, lzRenombrar, lzMuestras, lzMenuClip, lzPonerTempoEscena, lzSoltar, renderLanzador, lzPintar, lzPintarUnaVez });
Object.defineProperties(globalThis, { LZ_ARRASTRE: { get: () => LZ_ARRASTRE, set: v => { LZ_ARRASTRE = v; }, enumerable: true, configurable: true }, lzLanzar: { get: () => lzLanzar, set: v => { lzLanzar = v; }, enumerable: true, configurable: true }, LZSOB: { get: () => LZSOB, enumerable: true, configurable: true }, lzTomasModo: { get: () => lzTomasModo, enumerable: true, configurable: true }, LZREC: { get: () => LZREC, enumerable: true, configurable: true }, lzGrabable: { get: () => lzGrabable, enumerable: true, configurable: true }, lzGrabarHueco: { get: () => lzGrabarHueco, set: v => { lzGrabarHueco = v; }, enumerable: true, configurable: true }, lzRecComp: { get: () => lzRecComp, enumerable: true, configurable: true }, LZ_PORTA: { get: () => LZ_PORTA, set: v => { LZ_PORTA = v; }, enumerable: true, configurable: true } });
/* `alEmpezar` (15-dic-2026): se llama UNA vez, al primer movimiento de cada
   arrastre —donde va el H.push() de un campo del proyecto—, y el `change` que
   se manda al soltar lleva `deArrastre` para que su `onchange` no apile otra
   vez. Antes un `onpointerdown = H.push` puesto a mano se perdía: esta función
   asigna `onpointerdown` y lo pisaba. */
function makeDrag(input, onset, defecto, alEmpezar) {
  /* El detector va en fase de captura sobre el propio campo y ANTES de asignar
     `onpointerdown`, para que el segundo toque no arranque un arrastre.
     Con el `dblclick` a secas no bastaba: al arrastrar se captura el puntero
     sobre documentElement y el navegador ya no entrega el doble clic al campo,
     así que el gesto no llegaba nunca con un ratón de verdad. */
  if (defecto !== undefined) restaurable(input, defecto, v => {
    H.push();
    input.value = v;
    onset && onset(parseFloat(input.value));
    input.dispatchEvent(new Event('change'));
  }, 0, { captura: input });
  input.onpointerdown = e => {
    if (e.target !== input) return;
    const y0 = e.clientY, v0 = parseFloat(input.value) || 0;
    let moved = false;
    arrastre(e, {
      umbral: 2,
      onMove: ev => {
        if (!moved && alEmpezar) alEmpezar();
        moved = true; ev.preventDefault();
        const step = ev.shiftKey ? 0.01 : 1;
        const v = v0 + (y0 - ev.clientY) * step * 0.5;
        input.value = step < 1 ? v.toFixed(2) : Math.round(v);
        onset && onset(parseFloat(input.value));
      },
      onEnd: () => { if (moved) { const ch = new Event('change'); ch.deArrastre = true; input.dispatchEvent(ch); } }
    });
  };
}
/* EL SUELO DEL ZOOM DEPENDE DEL PROYECTO. Era 1,5 px por pulso fijo, que con
   una ventana de 1200 px deja ver unos 200 compases de 4/4: un proyecto de
   800 no cabía ni con «Ajustar al proyecto» —se quedaba en el suelo y el
   aviso decía que había encuadrado lo que no—, y alejar se paraba ahí. Ahora
   el suelo es el que sea más bajo de los dos: 1,5 px, o lo que haga falta para
   que quepa el proyecto ENTERO, con su cola —`totalBeats()`, lo mismo que mide
   el ancho de los carriles—. Así un proyecto corto no se aleja más que antes y
   uno largo, del largo que sea, siempre se puede ver de punta a punta. */
function ppbMin() {
  const w = $('#lanesWrap');
  const ancho = Math.max(100, (w && w.clientWidth) || 800) - 20;
  return Math.max(1e-3, Math.min(1.5, ancho / totalBeats()));
}
/* EL ZOOM, UNA VEZ POR FOTOGRAMA (19-dic-2026, Labsubs con el proyecto de 200
   pistas sonando: «también ocurrían [los parones] al cambiar de vista o activar
   los zooms de pista»). zoomH() y zoomV() pintaban los carriles —zoomV también
   las cabeceras— en el acto, a cada paso, y un pellizco del trackpad o la rueda
   con ⌘ mandan decenas de pasos por segundo. Con 200 pistas cada pintado cuesta
   80–150 ms: el hilo de la página no soltaba, el planificador se quedaba sin
   turno y el sonido se paraba. Ahora un paso sólo cambia la escala y apunta qué
   pulso tiene que quedar bajo qué píxel (`ZOOM_ANCLA`); el pintado lo pide
   invalidar() y lo hace repintar() una vez por fotograma, con todos los pasos
   que hayan llegado juntos. renderLanes() pone el desplazamiento del ancla
   ANTES de decidir qué clips se ven (`zoomAnclar`).
   Dos pasos antes del pintado se encadenan bien: el segundo mide el pulso bajo
   el puntero con el desplazamiento que dejará el primero (`zoomScroll`), no con
   el que todavía enseña la pantalla. */
let ZOOM_ANCLA = null;   // { b: pulso, px: píxel desde el borde izquierdo de #lanesWrap }
function zoomScroll(w) { return ZOOM_ANCLA ? Math.max(0, ZOOM_ANCLA.b * V.ppb - ZOOM_ANCLA.px) : w.scrollLeft; }
/* Zoom horizontal con el pulso que hay bajo el píxel `px` quieto. */
function zoomHEn(px, f) {
  const w = $('#lanesWrap'); if (!w) return;
  const ppb = clamp(V.ppb * f, ppbMin(), 400);
  if (ppb === V.ppb) return;
  /* Con el arreglo oculto (otra vista, una superficie de control que hace zoom)
     no hay píxeles que medir: se cambia la escala y el desplazamiento se queda. */
  if (w.clientWidth) ZOOM_ANCLA = { b: (zoomScroll(w) + px) / V.ppb, px };
  V.ppb = ppb;
  invalidar('lanes');
}
/* La llama renderLanes() con el ancho de los carriles ya puesto. */
function zoomAnclar(w) {
  if (!ZOOM_ANCLA) return;
  const a = ZOOM_ANCLA; ZOOM_ANCLA = null;
  w.scrollLeft = Math.max(0, a.b * V.ppb - a.px);
}
function zoomH(f) {
  const w = $('#lanesWrap'); if (!w) return;
  zoomHEn(w.clientWidth / 2, f);
}
function zoomV(f) {
  V.vz = clamp(V.vz * f, 0.3, 4);
  invalidar('heads', 'lanes');
}
/* ============================================================================
   LANZADOR · la vista
   La matriz: una columna por pista —en el orden del arreglo—, una fila por
   escena y, a la derecha del todo, la columna de las ESCENAS, cuyo ▶ lanza
   la fila entera. Abajo, el ■ de cada pista y PARAR TODO. Arriba, la
   cuantización de lanzamiento, VOLVER AL ARREGLO y + ESCENA.

   Lo que se dibuja una vez (`renderLanzador`) y lo que se mueve en cada
   fotograma (`lzPintar`) van separados, como el cabezal del arreglo: el
   estado de cada hueco —sonando, en cola— cambia una clase sólo cuando
   cambia, y la barra de progreso se mueve con `transform`.

   Los gestos: ▶ lanza; un clic en el clip lo selecciona —y su editor, si el
   panel de detalle lo enseña—; doble clic lo abre en su editor; doble clic en
   un hueco vacío crea un clip MIDI de un compás en bucle o, en una pista de
   audio, abre el desplegable de audios (`menuMuestra`); un audio soltado
   —del escritorio o del navegador— entra con flux al tempo del proyecto y el
   bucle en compases enteros (`lzPonerAudio`); un clip se arrastra a otro
   hueco del mismo tipo (con ⌥, se copia).
   ========================================================================== */
const LZ_COL = 118, LZ_FILA = 30;
let LZ_PINTADOS = [];               // [{el, t, s}] de los huecos con clip, para `lzPintar`
let LZ_VER = -1, LZ_ARRASTRE = null;
/* Los nodos de la vista se buscan UNA vez y se guardan, como los del
   mezclador (`mixNodos`): con el Lanzador en su propia ventana, `$('#lzRej')`
   —`querySelector` de la principal— ya no lo encuentra. `var`, porque `irA()`
   puede pedirlos durante el arranque. */
var LZN = null;
function lzNodos() {
  if (!LZN) {
    LZN = { ses: $('#ses'), rej: $('#lzRej'), cuant: $('#lzCuant'), volver: $('#lzVolver'), sobre: $('#lzSobre'), tmodo: $('#lzTomasModo'), seguir: $('#lzSeguir') };
    LZN.casa = LZN.ses && LZN.ses.parentElement;   // a dónde vuelve
  }
  return LZN;
}

function lzAsegurar(t) {
  if (!Array.isArray(t.slots)) t.slots = [];
  const n = P.lanz.escenas.length;
  while (t.slots.length < n) t.slots.push(null);
  return t.slots;
}
function lzCompas0() { return barraEn(0).n || P.sigN || 4; }
/* Un clip MIDI nuevo del Lanzador: un compás, ya en bucle. En el arreglo un
   clip vacío nace sin bucle porque se alarga escribiendo; aquí el clip ES su
   bucle, y es lo que se lanza. */
function lzNuevoMidi(ti, s) {
  const t = P.tracks[ti]; if (!t || t.type !== 'midi') return null;
  const n = lzCompas0();
  H.push();
  const c = { id: uid('c'), name: 'MIDI', start: 0, len: n, loop: true, loopA: 0, loopLen: n, notes: [] };
  lzAsegurar(t)[s] = c;
  prZoomNuevo(c, n);
  lzSeleccionar(ti, s);
  plegarDetalle(false); showDetail('pr');
  renderAll();
  return c;
}
/* Un audio en un hueco: con flux, al tempo detectado, y el bucle en el número
   ENTERO de compases más cercano a lo que dura —nunca menos de uno—. */
async function lzPonerAudio(ti, s, id) {
  const t = P.tracks[ti], buf = BUFFERS.get(id);
  if (!t || !lzMuestras(t) || !buf) return null;
  const nombre = BUFNAMES.get(id) || 'audio';
  const det = await detectBPM(buf);
  let cbpm = det.bpm;
  if (det.conf < 0.25) toast(T('Tempo poco claro en «{x}»: {n} BPM con poca confianza · revísalo en el editor de audio').replace('{x}', nombre).replace('{n}', cbpm), 7000);
  const n = lzCompas0();
  const compases = Math.max(1, Math.round(buf.duration * cbpm / 60 / n));
  /* UN LOOP DURA COMPASES ENTEROS (12-oct-2026). Si a lo detectado el audio
     dura un número entero de compases con menos de un 1 % de diferencia, el
     tempo sale de dividir —como con COMPASES en el editor de audio— y el
     bucle cierra justo donde acaba el archivo, sin la deriva del 0,1 % que
     deja hasta la mejor medida. Con poca confianza, o lejos de un número
     entero —un audio que no es un loop recortado—, se queda lo detectado. */
  const justo = compases * n * 60 / buf.duration;
  if (det.conf >= 0.25 && Math.abs(justo / cbpm - 1) < 0.01) cbpm = +justo.toFixed(4);
  const len = compases * n;
  H.push();
  const c = {
    id: uid('c'), name: nombre, bufId: id, start: 0, offset: 0,
    len, loop: true, loopA: 0, loopLen: len, fin: 0, fout: 0,
    gain: 0, warp: true, algo: 'gr', clipBpm: cbpm,
    transpose: 0, wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
  };
  lzAsegurar(t)[s] = c;
  lzSeleccionar(ti, s);
  renderAll();
  toast(nombre + ' · ' + T('{n} BPM detectados').replace('{n}', cbpm) + ' · ' + compases + ' ' + T(compases === 1 ? 'compás' : 'compases'));
  return c;
}
function lzSeleccionar(ti, s) {
  const t = P.tracks[ti]; if (!t) return;
  const c = t.slots && t.slots[s];
  V.lzSel = { ti, s }; V.lzAncla = { ti, s };
  if (c) setSelection([c.id], c.id); else { V.sel.clear(); V.selClipId = null; }
  V.selTrack = ti;
  if (c && (V.pane === 'pr' || V.pane === 'ae')) showDetail(lzTipo(t) === 'audio' ? 'ae' : 'pr');
}
/* Lanzar desde la interfaz: con el transporte parado, lo arranca. `o`:
   `pulsa` —viene de un gesto que luego se suelta: el ratón sobre el ▶ o un
   pad—, y `vel`, la velocidad del golpe de 0 a 1 (ver LOS MODOS DE
   LANZAMIENTO). */
function lzLanzar(ti, s, o) {
  o = o || {};
  const t = P.tracks[ti]; if (!t || !E) return;
  if (congActiva(t)) { toast('Pista congelada: sus clips del Lanzador no suenan'); return; }
  /* Grabando en un hueco: el hueco que graba la acaba y suena; otro, la acaba. */
  if (LZREC.has(t.id)) { if (LZREC.get(t.id).s === s && !(t.slots && t.slots[s])) { lzGrabarHueco(ti, s); return; } lzRecFin(t, { lanzar: false }); }
  const c = t.slots && t.slots[s], modo = lzModo(c), cod = lzCuantClip(c);
  /* ALTERNAR: con el clip sonando —o esperando a entrar—, pulsarlo lo para. */
  const es = c && modo === 'alternar' && E.playing ? E.lzEstadoHueco(t, s) : null;
  if (es && !es.para) {
    E.lzParar(t, E.lzQ(cod)); invalidar('lanz'); return;
  }
  if (!E.playing) play();
  const Q = E.lzLanzar(t, s, E.lzQ(cod), { vel: o.vel });
  if (c && o.pulsa && (modo === 'puerta' || modo === 'repetir')) lzManoPulsar(t, s, c, modo, cod, Q, o.vel);
  invalidar('lanz');
}
function lzPararPista(ti) {
  const t = P.tracks[ti];
  if (t && LZREC.has(t.id)) lzRecFin(t, { lanzar: false });
  if (t && E && E.playing) { E.lzParar(t); invalidar('lanz'); }
}
function lzLanzarEscena(i) { if (!E) return; LZREC.forEach(r => lzRecFin(r.t, { lanzar: false })); if (!E.playing) play(); E.lzEscena(i); invalidar('lanz'); }
function lzPararTodo() { LZREC.forEach(r => lzRecFin(r.t, { lanzar: false })); if (E && E.playing) E.lzPararTodo(); invalidar('lanz'); }
/* ---------- SOBREGRABAR Y TOMAS POR VUELTA (23-nov-2026) ----------
   Pedido por Lord Labsubs: «Sobregrabar y tomas por vuelta en huecos. Toca la
   grabación en MIDI y en audio, y obliga a un modelo de tomas (carriles,
   elegir, comparar)». Eligió un conmutador SOBREGRABAR / TOMAS para el MIDI;
   el audio hace siempre una toma por vuelta.
   · ● GRABAR EN EL CLIP, en la barra del Lanzador (de la sesión: no se
     guarda): mientras está encendido, cada pista ARMADA que suena un clip del
     Lanzador graba en él. Empieza y acaba sola al lanzar y parar sus clips
     (`lzSobreTic`); apagarlo o parar el transporte lo cierra todo.
   · MIDI en SOBREGRABAR: cada nota entra en el clip al soltarla, en su sitio
     dentro de la vuelta (`bucMap`), y suena desde la vuelta siguiente. Una
     pasada de grabación es un paso de deshacer.
   · MIDI en TOMAS y AUDIO: lo de cada vuelta completa es una toma, y al
     acabar la última pasa a sonar. El clip sigue sonando su toma mientras
     tanto. La primera vez, lo que tenía el clip se guarda como la toma
     «Original». El audio se graba de corrido y se corta por las vueltas
     (como GRABAR EN UN HUECO: `rec-proc` con `avisa` y la compensación de
     `latenciaGrabacion`); cada toma lee su trozo con flux al tempo de cuando
     se grabó (`aplicarToma` copia ese flux). Sólo cuentan las vueltas
     enteras.
   · El modelo de tomas es el del arreglo (`c.tomas`, `c.toma`), y elegir una
     sonando la cambia al momento (`lzTomaPoner`): así se comparan. Lo
     editado en la que suena se queda en ella al cambiar. «Tomas del clip…»
     las enseña en carriles, una por fila. */
const LZSOB = { on: false, ses: new Map(), reloj: null };
const lzTomasModo = () => (P.lanz && P.lanz.tomas === 'tomas') ? 'tomas' : 'sobre';
function lzSobreConmutar(on) {
  LZSOB.on = on == null ? !LZSOB.on : !!on;
  if (LZSOB.on) { if (!LZSOB.reloj) LZSOB.reloj = setInterval(lzSobreTic, 40); lzSobreTic(); }
  else { lzSobreCerrarTodas(); clearInterval(LZSOB.reloj); LZSOB.reloj = null; }
  lzSobreBotones();
}
function lzTomasModoConmutar() {
  H.push(); P.lanz.tomas = lzTomasModo() === 'tomas' ? 'sobre' : 'tomas';
  if (P.lanz.tomas === 'sobre') delete P.lanz.tomas;
  lzSobreBotones();
}
function lzSobreBotones() {
  const b = typeof LZN !== 'undefined' && LZN && LZN.sobre, m = LZN && LZN.tmodo;
  if (b) b.classList.toggle('on', LZSOB.on);
  const sgb = LZN && LZN.seguir;
  if (sgb && P.lanz) sgb.classList.toggle('on', !P.lanz.sgOff);
  if (m) { const t = T(lzTomasModo() === 'tomas' ? 'Una toma por vuelta' : 'Sobregrabar'); if (m.textContent !== t) m.textContent = t; }
}
/* Lo que suena ahora en la pista del Lanzador, si es un clip de verdad. */
function lzSobreRep(t) {
  const st = E && E.lz.get(t.id); if (!st) return null;
  const u = E.lzU();
  const r = st.reps.filter(x => !x.previa && x.slot >= 0 && lzDesde(x) <= u + 1e-9 && lzFin(x) > u).pop();
  return r && t.slots && t.slots[r.slot] === r.cl ? r : null;
}
function lzSobreTic() {
  if (!LZSOB.on) return;
  if (!E || !E.playing || V.rec) { if (LZSOB.ses.size) lzSobreCerrarTodas(); return; }
  P.tracks.forEach(t => {
    const z = LZSOB.ses.get(t.id);
    const r = lzGrabable(t) && !conEscucha(t) && !LZREC.has(t.id) && !congActiva(t) ? lzSobreRep(t) : null;
    if (z && (!r || r !== z.r)) lzSobreCerrar(z);
    if (r && (!z || z.r !== r) && !LZSOB.ses.has(t.id)) lzSobreAbrir(t, r);
  });
  LZSOB.ses.forEach(z => { if (!P.tracks.includes(z.t)) lzSobreCerrar(z); });
}
async function lzSobreAbrir(t, r) {
  const z = { t, r, c: r.cl, modo: t.type === 'midi' ? 'midi' : 'audio', tipo: t.type === 'midi' ? lzTomasModo() : 'tomas',
    abiertas: new Map(), pasos: new Map(), apilado: false, u0: E.lzU(), bpm: tempoVigente(E.position()), notas: 0 };
  LZSOB.ses.set(t.id, z);
  invalidar('lanz');
  if (z.modo === 'audio') {
    if (!bucEn(z.c) || !z.c.bufId) { z.inutil = true; return; }       // sin bucle no hay vueltas
    try { await lzRecAbrirAudio(z); }
    catch (e) { LZSOB.ses.delete(t.id); toast(t.name + ': ' + (e && e.message || e), 6000); lzSobreConmutar(false); return; }
    if (LZSOB.ses.get(t.id) !== z || z.cerrando) { if (z.audio && z.audio.nativo) lzRecNatCerrar(z.audio, null, true); lzRecSoltarAudio(z); return; }
    z.trA = E.lzTrama(E.lzU());
    /* Al disco: desde aquí, con lo que va antes del bucle en el contenido
       delante (las tomas leen el archivo con un desplazamiento que no puede
       ser negativo); eso, de antes de abrir la entrada, va en silencio. */
    if (z.audio.nativo) lzRecNatEmpezar(z, z.trA + lzRecComp() - Math.round(bucA(z.c) * 60 / (z.bpm || P.bpm) * ctx.sampleRate));
  }
}
/* Dónde cae `u` dentro del clip que suena: la vuelta y el pulso del contenido. */
function lzSobreDonde(z, u) {
  const c = z.c, r = z.r, d = u - r.u0;
  const F = lzPrimera(c), Lv = bucEn(c) ? c.loopLen : Infinity;
  const k = d < F ? 0 : 1 + Math.floor((d - F) / Lv);
  const fin = k === 0 ? bucIni(c) + F : bucA(c) + Lv;
  return { k, pos: bucMap(c, Math.max(0, d)), fin };
}
function lzSobreNota(t, data, cuando, x) {
  if (!LZSOB.on || !E || !E.playing) return;
  let z = LZSOB.ses.get(t.id);
  if (!z) { lzSobreTic(); z = LZSOB.ses.get(t.id); }
  if (!z || z.modo !== 'midi' || z.cerrando) return;
  const cmd = data[0] & 0xF0, p = data[1], v = data[2];
  const dt = cuando != null ? Math.max(0, cuando - ctx.currentTime) : 0;
  const u = E.lzU() + dt * tempoVigente(E.position()) / 60;
  if (cmd === 0x90 && v > 0) { z.abiertas.set(p, { u, v }); return; }
  if (cmd !== 0x80 && cmd !== 0x90) return;
  const a = z.abiertas.get(p); if (!a) return;
  z.abiertas.delete(p);
  lzSobreMeter(z, p, a, u, x);
}
function lzSobreMeter(z, p, a, uOff, x) {
  if (a.u < lzDesde(z.r) - 1e-6) return;
  const w = lzSobreDonde(z, a.u);
  const nt = Object.assign({ p, s: w.pos, l: Math.max(PR_MIN_LEN, Math.min(uOff - a.u, w.fin - w.pos)), v: a.v || 100 }, x ? { x } : {});
  z.notas++;
  if (z.tipo === 'sobre') {
    if (!z.apilado) { H.push(); z.apilado = true; }
    (z.c.notes = z.c.notes || []).push(nt);
    renderAll();
  } else {
    if (!z.pasos.has(w.k)) z.pasos.set(w.k, []);
    z.pasos.get(w.k).push(nt);
  }
}
/* La toma «Original»: lo que tenía el clip antes de la primera toma. */
function lzTomaOriginal(c) {
  if (c.tomas && c.tomas.length) return;
  const tk = { id: uid('k'), nom: 'Original', bufId: c.bufId != null ? c.bufId : null, offset: c.offset || 0, notes: c.bufId != null ? null : JSON.parse(JSON.stringify(c.notes || [])) };
  if (c.bufId != null) Object.assign(tk, { warp: !!c.warp, clipBpm: c.clipBpm, algo: c.algo, wp: c.wp ? JSON.parse(JSON.stringify(c.wp)) : null, marks: c.marks ? JSON.parse(JSON.stringify(c.marks)) : null });
  c.tomas = [tk]; c.toma = 0;
}
function lzTomasNuevas(z, tomas) {
  const c = z.c;
  H.push();
  lzTomaOriginal(c);
  const act = c.tomas[c.toma || 0];
  if (act && act.notes) act.notes = JSON.parse(JSON.stringify(c.notes || []));
  tomas.forEach(tk => c.tomas.push(Object.assign({ id: uid('k'), nom: T('Toma') + ' ' + (c.tomas.length) }, tk)));
  aplicarToma(c, c.tomas.length - 1);
  if (E && E.playing) E.repicarClips([c.id], [z.t]);
  toast(T('Tomas nuevas') + ' · ' + z.t.name + ' · ' + tomas.length + ' · ' + T('suena la última'));
}
function lzSobreCerrarTodas() { [...LZSOB.ses.values()].forEach(z => lzSobreCerrar(z)); }
function lzSobreCerrar(z) {
  if (z.cerrando) return;
  z.cerrando = true;
  if (LZSOB.ses.get(z.t.id) === z) LZSOB.ses.delete(z.t.id);
  invalidar('lanz');
  const uFin = E && E.playing ? E.lzU() : (z.uFin != null ? z.uFin : z.u0);
  if (z.modo === 'midi') {
    z.abiertas.forEach((a, p) => lzSobreMeter(z, p, a, uFin)); z.abiertas.clear();
    if (z.tipo === 'sobre') { if (z.notas) toast(T('Sobregrabado') + ' · ' + z.t.name + ' · ' + z.notas + ' ' + T('notas')); renderAll(); return; }
    const ks = [...z.pasos.keys()].sort((a, b) => a - b);
    if (ks.length) lzTomasNuevas(z, ks.map(k => ({ bufId: null, offset: 0, notes: z.pasos.get(k) })));
    renderAll();
    return;
  }
  /* AUDIO: las vueltas enteras grabadas, de corrido, en un solo audio. */
  const a = z.audio;
  if (!a || z.inutil) { if (a) { if (a.nativo) lzRecNatCerrar(a, null, true); else try { a.node.port.postMessage({ on: false }); } catch (e) { globalThis.calla?.(e) } lzRecSoltarAudio(z); } return; }
  const c = z.c, r = z.r, F = lzPrimera(c), Lv = c.loopLen;
  const bounds = [];
  const k0 = Math.abs(F - Lv) < 1e-6 ? 0 : 1;                   // con entrada, la primera vuelta no es una vuelta
  for (let k = k0; k < 100000; k++) {
    const ua = k === 0 ? r.u0 : r.u0 + F + (k - 1) * Lv, ub = ua + Lv;
    if (ub > uFin + 1e-6 || ub > lzFin(r) + 1e-6) break;
    if (ua < z.u0 - 1e-6) continue;
    bounds.push({ a: E.lzTrama(ua), b: E.lzTrama(ub) });
  }
  const sr = ctx.sampleRate, comp = Math.round((latenciaGrabacion() + (AUD.recComp || 0) / 1000) * sr);
  const espera = latenciaGrabacion() + (AUD.recComp || 0) / 1000 + 0.15;
  setTimeout(async () => {
    if (a.nativo) { await lzSobreCerrarNat(z, a, bounds, comp); return; }
    await new Promise(res => {
      let ok = false;
      a.done = () => { if (!ok) { ok = true; res(); } };
      try { a.node.port.postMessage({ on: false }); } catch (e) { res(); }
      setTimeout(() => a.done(), 400);
    });
    lzRecSoltarAudio(z);
    if (!bounds.length) { toast(T('No se ha grabado ninguna vuelta entera: no hay toma')); return; }
    const total = a.chunks.reduce((n, ch) => n + ch[0].length, 0);
    const f0 = a.f0 != null ? a.f0 : z.trA;
    const spb = 60 / (z.bpm || P.bpm), A = bucA(c);
    const pre = Math.round(A * spb * sr);                     // lo que va antes del bucle en el contenido: silencio
    const ini = bounds[0].a + comp - f0 - pre, fin = bounds[bounds.length - 1].b + comp - f0;
    const ok = bounds.filter(b => b.a + comp - f0 >= 0 && b.b + comp - f0 <= total);
    if (!ok.length) { toast(T('No llegó audio de la entrada: no hay nada que guardar')); return; }
    const n = fin - ini;
    const buf = ctx.createBuffer(a.nch, n, sr);
    let o = 0;
    a.chunks.forEach(ch => {
      const len = ch[0].length;
      const d0 = Math.max(ini, o), d1 = Math.min(fin, o + len);
      if (d1 > d0) for (let k = 0; k < a.nch; k++) buf.getChannelData(k).set(ch[k].subarray(d0 - o, d1 - o), d0 - ini);
      o += len;
    });
    const id = addBuffer(buf, z.t.name + ' · ' + T('tomas') + ' ' + new Date().toLocaleTimeString());
    const wp = { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 };
    lzTomasNuevas(z, ok.map(b => ({ bufId: id, notes: null, offset: (b.a + comp - f0 - ini) / sr - A * spb, warp: true, clipBpm: z.bpm || P.bpm, algo: c.algo || 'gr', wp, marks: null })));
    renderAll(); invalidar('lanz');
  }, espera * 1000);
}
/* Las tomas de un clip que suena, del disco (EL GRABADOR NATIVO): el archivo
   empieza en `a.f0` (con lo de antes del bucle delante: `lzSobreAbrir`) y
   acaba en el final de la última vuelta; cada toma lo lee desde la suya. */
async function lzSobreCerrarNat(z, a, bounds, comp) {
  const c = z.c, sr = ctx.sampleRate;
  const nat = await lzRecNatCerrar(a, bounds.length ? bounds[bounds.length - 1].b + comp : null, !bounds.length);
  lzRecSoltarAudio(z);
  if (!bounds.length) { toast(T('No se ha grabado ninguna vuelta entera: no hay toma')); return; }
  if (!nat) { if (!a.natPerdida) toast(T('No llegó audio de la entrada: no hay nada que guardar')); return; }
  const spb = 60 / (z.bpm || P.bpm), A = bucA(c);
  const ok = bounds.filter(b => b.a >= z.trA && b.b + comp - a.f0 <= nat.total && (b.a + comp - a.f0) / sr - A * spb >= 0);
  if (!ok.length) { lzRecNatTirar(a); toast(T('No llegó audio de la entrada: no hay nada que guardar')); return; }
  const id = nat.registrar();
  const wp = { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 };
  lzTomasNuevas(z, ok.map(b => ({ bufId: id, notes: null, offset: (b.a + comp - a.f0) / sr - A * spb, warp: true, clipBpm: z.bpm || P.bpm, algo: c.algo || 'gr', wp, marks: null })));
  renderAll(); invalidar('lanz');
}
/* ---------- las tomas de un clip del Lanzador ---------- */
function lzTomaPoner(t, c, i) {
  if (!c.tomas || !c.tomas[i]) return;
  H.push();
  const act = c.tomas[c.toma || 0];
  if (act && act.notes) act.notes = JSON.parse(JSON.stringify(c.notes || []));   // lo editado se queda en su toma
  aplicarToma(c, i);
  if (E && E.playing) E.repicarClips([c.id], [t]);
  invalidar('lanz'); renderAll();
}
function lzTomasItems(ti, s) {
  const t = P.tracks[ti], c = t && t.slots && t.slots[s];
  if (!c || !c.tomas || !c.tomas.length) return [];
  return c.tomas.map((tk, i) => [(i === (c.toma || 0) ? '● ' : '   ') + lzTomaNombre(c, i), () => lzTomaPoner(t, c, i), null, null, 1])
    .concat(['-', ['Tomas del clip…', () => lzTomasDialogo(ti, s)]]);
}
const lzTomaNombre = (c, i) => { const n = nombreToma(c, i); return n === 'Original' ? T('Original') : n; };
/* Los carriles: una fila por toma, con su dibujo. Pulsar una fila la elige,
   y con el clip sonando se oye al momento: así se comparan. */
function lzTomasDialogo(ti, s) {
  const t = P.tracks[ti], c = t && t.slots && t.slots[s];
  if (!c || !c.tomas || !c.tomas.length) return;
  const m = modal('<span translate="no">' + presetEsc(T('Tomas del clip')) + ' · ' + presetEsc(c.name) + '</span>', '<div class="lztomas"></div><div class="note-box">' +
    T('Pulsa una toma para que suene; con el clip sonando, cambia al momento y así se comparan. Lo que edites en el editor se queda en la toma que suena.') + '</div>', [
    ['Quedarse sólo con la que suena', () => {
      const k = c.toma || 0; if (c.tomas.length < 2) return;
      H.push(); c.tomas = [c.tomas[k]]; c.toma = 0; pintar(); invalidar('lanz');
    }],
    ['Cerrar', () => closeModal(), true]]);
  const caja = m.querySelector('.lztomas');
  const pintar = () => {
    caja.textContent = '';
    c.tomas.forEach((tk, i) => {
      const f = el('div', 'lztfila' + (i === (c.toma || 0) ? ' on' : ''));
      const nm = el('span', 'lztnom'); nm.textContent = lzTomaNombre(c, i); nm.setAttribute('translate', 'no');
      const cv = el('canvas', 'lztcv'); cv.width = 520; cv.height = 36;
      f.appendChild(nm); f.appendChild(cv);
      f.tabIndex = 0; f.setAttribute('role', 'button');
      f.onclick = () => { lzTomaPoner(t, c, i); pintar(); };
      f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.onclick(); } };
      caja.appendChild(f);
      lzTomaDibujar(cv, c, tk);
    });
  };
  pintar();
}
function lzTomaDibujar(cv, c, tk) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H2);
  g.fillStyle = TEMA.amber;
  const largo = bucEn(c) ? bucA(c) + c.loopLen : c.len;
  if (tk.notes) {
    const ps = tk.notes.map(n => n.p), lo = Math.min(...ps, 127), hi = Math.max(...ps, 0), rg = Math.max(1, hi - lo + 1);
    tk.notes.forEach(n => g.fillRect(n.s / largo * W, H2 - (n.p - lo + 1) / rg * H2, Math.max(1, n.l / largo * W), Math.max(2, H2 / rg - 1)));
    return;
  }
  const b = BUFFERS.get(tk.bufId); if (!b) return;
  let d; try { d = b.getChannelData(0); } catch (e) { return; }
  const spb = 60 / ((tk.warp ? tk.clipBpm : c.clipBpm) || P.bpm), sr = b.sampleRate;
  const i0 = Math.max(0, Math.round((tk.offset || 0) * sr)), n = Math.round(largo * spb * sr);
  for (let x = 0; x < W; x++) {
    let mx = 0;
    const a = i0 + Math.floor(x / W * n), z = Math.min(d.length, i0 + Math.floor((x + 1) / W * n));
    for (let k = a; k < z; k += 8) { const v = Math.abs(d[k]); if (v > mx) mx = v; }
    const h = Math.min(1, mx) * H2;
    g.fillRect(x, (H2 - h) / 2, 1, Math.max(1, h));
  }
}
/* ---------- LOS MODOS DE LANZAMIENTO · lo que se mantiene pulsado ----------
   Puerta y Repetir necesitan saber cuándo se SUELTA: lo dicen el ▶ del hueco
   (pulsado con el ratón), los pads del Launchpad y del Push. `LZ_MANO` son
   los huecos pulsados ahora; Repetir vuelve a lanzar el clip en cada punto de
   su cuantización mientras siga ahí, unas décimas de segundo por delante
   para que llegue al hilo de audio (`lzManoTic`). Con la cuantización en
   Ninguna no hay rejilla que repetir y se porta como Puerta. Soltar para la
   pista en el punto siguiente de la rejilla del clip, salvo que ya suene en
   ella otro clip. */
const LZ_MANO = new Map();            // 'id|hueco' → {t, s, c, modo, cod, ult, vel}
let LZ_MANO_RELOJ = null;
const LZ_MANO_ANTES = 0.2;            // segundos por delante con que se lanza cada repetición
function lzManoPulsar(t, s, c, modo, cod, Q, vel) {
  const q = cod || (P.lanz && P.lanz.cuant) || '1c';
  LZ_MANO.set(t.id + '|' + s, { t, s, c, modo: modo === 'repetir' && q !== 'no' ? 'repetir' : 'puerta', cod, q, ult: Q, vel });
  if (!LZ_MANO_RELOJ) LZ_MANO_RELOJ = setInterval(lzManoTic, 20);
}
function lzManoTic() {
  if (!LZ_MANO.size) { clearInterval(LZ_MANO_RELOJ); LZ_MANO_RELOJ = null; return; }
  if (!E || !E.playing) return;
  const u = E.lzU(), antes = E.s2b(LZ_MANO_ANTES);
  LZ_MANO.forEach(m => {
    if (m.modo !== 'repetir' || !m.t.slots || m.t.slots[m.s] !== m.c) return;
    for (let i = 0; i < 16; i++) {
      let sig = lzCuantizar(m.ult + 1e-4, m.q);
      if (sig <= u + 1e-6) sig = lzCuantizar(u + 1e-4, m.q);
      if (sig - u > antes) break;
      E.lzLanzar(m.t, m.s, sig, { vel: m.vel });
      m.ult = sig;
    }
  });
}
function lzSoltarHueco(ti, s) {
  const t = P.tracks[ti]; if (!t) return;
  const k = t.id + '|' + s, m = LZ_MANO.get(k); if (!m) return;
  LZ_MANO.delete(k);
  if (!E || !E.playing) return;
  const st = E.lz.get(t.id);
  const ult = st && st.reps.filter(r => !r.previa).pop();
  if (!ult || ult.slot !== s) return;          // en la pista ya suena otro clip
  /* AL SOLTAR (ACCIONES DE SEGUIMIENTO): parar, seguir, volver al anterior o
     hacer ya la acción de seguimiento —la del clip aunque esté apagada, o
     Siguiente si no tiene—, todo en el punto de su cuantización. */
  const sl = lzSuelta(m.c), Q = E.lzQ(m.cod);
  if (sl === 'seguir') return;
  if (sl === 'volver') { if (ult.ant != null && t.slots[ult.ant]) E.lzLanzar(t, ult.ant, Q); else E.lzParar(t, Q); }
  else if (sl === 'accion') {
    ult.sgHecho = 1;
    if (!E.lzSgHacer(t, ult, lzSgSanear((m.c.lzm && m.c.lzm.sg) || {}), Q)) E.lzParar(t, Q);
  } else E.lzParar(t, Q);
  invalidar('lanz');
}
/* El reloj de las ACCIONES DE SEGUIMIENTO: cada 25 ms, lo que salta en las
   próximas décimas de segundo. */
const LZ_SG_ANTES = 0.4;
function lzSgReloj() {
  if (typeof E === 'undefined' || !E || !E.playing || !E.lzSgTic) return;
  if (E.lzSgTic(E.s2b(LZ_SG_ANTES))) invalidar('lanz');
}
setInterval(lzSgReloj, 25);
/* Lo que dice la marca y el menú: «Siguiente · 1 vuelta», «Parar 75 % ·
   Otra vez 25 % · 2.0.0». */
function lzSgNombre(k, j) {
  const nm = T((LZ_SG.find(x => x[0] === k) || [, k])[1]);
  return k === 'salto' ? nm.replace('…', ' ') + j : nm;
}
function lzSgResumen(sg) {
  const n = lzCompas0();
  const dos = sg.b !== 'no' && sg.pb > 0 && sg.pa > 0;
  let s = lzSgNombre(sg.a, sg.ja) + (dos ? ' ' + Math.round(100 * sg.pa / (sg.pa + sg.pb)) + ' % · ' + lzSgNombre(sg.b, sg.jb) + ' ' + Math.round(100 * sg.pb / (sg.pa + sg.pb)) + ' %' : '');
  if (sg.pa <= 0 && sg.pb > 0) s = lzSgNombre(sg.b, sg.jb);
  s += ' · ' + (sg.enl ? sg.n + ' ' + T(sg.n === 1 ? 'vuelta' : 'vueltas') : lzSgDurTexto(sg.t, n));
  return s;
}
/* El diálogo, para los clips elegidos o para una escena. */
function lzSgDialogoAbrir(titulo, sg0, esc, aplicar, quitar) {
  const sg = lzSgSanear(sg0 || {}, esc), n = lzCompas0();
  const opc = v => LZ_SG.filter(x => !esc || LZ_SG_ESC.includes(x[0]))
    .map(([k, nm]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + presetEsc(T(nm)) + '</option>').join('');
  const fila = (lab, html, id) => '<div class="frow lzsgfila"' + (id ? ' id="' + id + '"' : '') + '><label>' + lab + '</label><span class="lzsgcampos">' + html + '</span></div>';
  const acc = x => fila('Acción ' + x.toUpperCase(),
    '<select class="num" id="lzsg' + x + '">' + opc(sg[x]) + '</select>'
    + '<input class="num lzsgj" id="lzsgj' + x + '" value="' + sg['j' + x] + '" inputmode="numeric" spellcheck="false" title="' + (esc ? 'Número de la escena, desde arriba' : 'Número del hueco, desde arriba') + '">'
    + '<input class="num lzsgp" id="lzsgp' + x + '" value="' + sg['p' + x] + '" inputmode="numeric" spellcheck="false" title="Probabilidad: cuántas veces de cada cien sale esta acción frente a la otra"><span class="silk">%</span>');
  const cuerpo =
    fila('Encendida', '<input type="checkbox" id="lzsgOn"' + (sg.on ? ' checked' : '') + '>') + acc('a') + acc('b')
    + (esc ? '' : fila('Cuándo', '<select class="num" id="lzsgEnl"><option value="1"' + (sg.enl ? ' selected' : '') + '>' + presetEsc(T('Al acabar el clip')) + '</option><option value="0"' + (sg.enl ? '' : ' selected') + '>' + presetEsc(T('A un tiempo fijo')) + '</option></select>'
      + '<input class="num lzsgn" id="lzsgN" value="' + sg.n + '" inputmode="numeric" spellcheck="false" title="Cuántas vueltas del clip antes de saltar"><span class="silk" id="lzsgNlab">' + presetEsc(T('vueltas')) + '</span>'))
    + fila(esc ? 'Cuándo' : 'Tiempo', '<input class="num lzsgt" id="lzsgT" value="' + lzSgDurTexto(sg.t, n) + '" spellcheck="false" title="Compases.pulsos.semicorcheas desde que empieza a sonar: «1.0.0» es un compás, «0.2.0» dos pulsos">', 'lzsgFilaT')
    + (esc ? '' : fila('Ámbito', '<select class="num" id="lzsgAmb"><option value="grupo"' + (sg.amb === 'grupo' ? ' selected' : '') + '>' + presetEsc(T('El grupo')) + '</option><option value="pista"' + (sg.amb === 'pista' ? ' selected' : '') + '>' + presetEsc(T('Toda la pista')) + '</option></select>'
      + '<select class="num" id="lzsgVta"><option value="1"' + (sg.vuelta ? ' selected' : '') + '>' + presetEsc(T('Dar la vuelta')) + '</option><option value="0"' + (sg.vuelta ? '' : ' selected') + '>' + presetEsc(T('Parar en el borde')) + '</option></select>'))
    + '<div class="note-box">' + (esc
      ? 'Al lanzar la escena empieza a contar; al llegar el tiempo, sale A o B según su probabilidad y se lanza la escena que diga. Manda sobre las acciones de los clips.'
      : 'Un grupo son los clips seguidos de una pista, sin huecos vacíos en medio. Al llegar el momento sale A o B según su probabilidad, y el clip de destino entra en ese punto, o en el de su cuantización si tiene una propia.') + '</div>';
  const m = modal('<span translate="no">' + presetEsc(titulo) + '</span>', cuerpo, [
    ['Quitar', () => { quitar(); closeModal(); }],
    ['Aceptar', mm => {
      const q = id => mm.querySelector('#' + id);
      const t = lzSgDurLeer(q('lzsgT').value, n);
      if (t == null && (esc || q('lzsgEnl').value === '0')) { toast(T('No se entiende «{x}»: escribe compases.pulsos.semicorcheas, como 1.0.0').replace('{x}', q('lzsgT').value)); return; }
      const x = { on: q('lzsgOn').checked, a: q('lzsga').value, b: q('lzsgb').value, pa: q('lzsgpa').value, pb: q('lzsgpb').value, ja: q('lzsgja').value, jb: q('lzsgjb').value, t: t == null ? sg.t : t };
      if (!esc) Object.assign(x, { enl: q('lzsgEnl').value === '1', n: q('lzsgN').value, amb: q('lzsgAmb').value, vuelta: q('lzsgVta').value === '1' });
      aplicar(lzSgSanear(x, esc));
      closeModal();
    }, true]]);
  const q = id => m.querySelector('#' + id);
  const ver = () => {
    ['a', 'b'].forEach(x => { q('lzsgj' + x).style.visibility = q('lzsg' + x).value === 'salto' ? '' : 'hidden'; });
    if (!esc) {
      const enl = q('lzsgEnl').value === '1';
      q('lzsgN').style.display = q('lzsgNlab').style.display = enl ? '' : 'none';
      q('lzsgFilaT').style.display = enl ? 'none' : '';
    }
  };
  ['lzsga', 'lzsgb', 'lzsgEnl'].forEach(id => { const e = q(id); if (e) e.onchange = ver; });
  m.querySelectorAll('input.num').forEach(i => { i.onkeydown = ev => ev.stopPropagation(); });
  ver();
  return m;
}
function lzSgDialogo(cs) {
  if (!cs.length) return;
  const nm = T('Acción de seguimiento') + ' · ' + (cs.length > 1 ? cs.length + ' ' + T('clips') : cs[0].name);
  lzSgDialogoAbrir(nm, cs[0].lzm && cs[0].lzm.sg, false,
    x => { H.push(); cs.forEach(c => { c.lzm = Object.assign({}, c.lzm || {}, { sg: x }); }); invalidar('lanz'); renderAll(); },
    () => { H.push(); cs.forEach(c => { if (!c.lzm) return; const o = Object.assign({}, c.lzm); delete o.sg; if (Object.keys(o).length) c.lzm = o; else delete c.lzm; }); invalidar('lanz'); renderAll(); });
}
function lzSgDialogoEscena(i) {
  const e = P.lanz.escenas[i]; if (!e) return;
  lzSgDialogoAbrir(T('Acción de seguimiento') + ' · ' + e.name, e.sg, true,
    x => { H.push(); e.sg = x; invalidar('lanz'); renderAll(); },
    () => { H.push(); delete e.sg; invalidar('lanz'); renderAll(); });
}
/* ENCADENAR LOS ELEGIDOS: en cada pista, cada clip elegido salta al
   siguiente elegido y el último al primero, al acabar su vuelta. */
function lzSgEncadenar() {
  const g = lzSelClips(); if (g.length < 2) return;
  H.push();
  const por = new Map();
  g.forEach(x => { if (!por.has(x.t)) por.set(x.t, []); por.get(x.t).push(x); });
  por.forEach(xs => {
    xs.sort((p, q) => p.s - q.s);
    xs.forEach((x, k) => {
      const sig = xs[(k + 1) % xs.length];
      const ant = (x.c.lzm && x.c.lzm.sg) || {};
      x.c.lzm = Object.assign({}, x.c.lzm || {}, { sg: lzSgSanear({ on: true, a: 'salto', ja: sig.s + 1, pa: 100, b: 'no', pb: 0, enl: ant.enl, n: ant.n, t: ant.t }) });
    });
  });
  invalidar('lanz'); renderAll();
  toast(T('Encadenados: {n} clips').replace('{n}', g.length));
}
/* Lo que el menú de un clip pone, en todos los clips elegidos a la vez. */
function lzPonerLanzamiento(cs, k, v) {
  H.push();
  cs.forEach(c => {
    const o = Object.assign({}, c.lzm || {});
    if (v == null || v === false || v === 0 || (k === 'modo' && v === 'disparo')) delete o[k]; else o[k] = v;
    if (Object.keys(o).length) c.lzm = o; else delete c.lzm;
  });
  invalidar('lanz'); renderAll();
}
function lzItemsLanzamiento(cs) {
  const c0 = cs[0];
  const marca = (si, txt) => (si ? '● ' : '   ') + T(txt);
  return [
    'MODO',
    ...LZ_MODOS.map(([k, nm]) => [marca(lzModo(c0) === k, nm), () => lzPonerLanzamiento(cs, 'modo', k), null, null, 1]),
    '-',
    [marca(lzLegato(c0), 'Legato'), () => lzPonerLanzamiento(cs, 'legato', !lzLegato(c0)), null, null, 1],
    '-',
    'CUANTIZACIÓN',
    [marca(!lzCuantClip(c0), 'La del Lanzador'), () => lzPonerLanzamiento(cs, 'q', null), null, null, 1],
    ...LZ_CUANT.map(([k, nm]) => [marca(lzCuantClip(c0) === k, nm), () => lzPonerLanzamiento(cs, 'q', k), null, null, 1]),
    '-',
    'VELOCIDAD DEL LANZAMIENTO',
    ...LZ_VELS.map(v => [(Math.abs(lzVelClip(c0) - v) < 1e-6 ? '● ' : '   ') + Math.round(v * 100) + ' %', () => lzPonerLanzamiento(cs, 'vel', v), null, null, 1]),
    '-',
    'AL SOLTAR (PUERTA Y REPETIR)',
    ...LZ_SG_SUELTA.map(([k, nm]) => [marca(lzSuelta(c0) === k, nm), () => lzPonerLanzamiento(cs, 'suelta', k === 'parar' ? null : k), null, null, 1]),
    '-',
    [marca(!!lzSgClip(c0), 'Acción de seguimiento…'), () => lzSgDialogo(cs)],
    cs.length > 1 ? ['   ' + T('Encadenar los elegidos'), () => lzSgEncadenar()] : null
  ].filter(Boolean);
}
/* La marca del hueco: el modo, si no es Disparo, y la L de legato. */
const LZ_MODO_MARCA = { puerta: '⊓', alternar: '⇄', repetir: '↻' };
function lzMarcaLanzamiento(c) {
  const m = lzModo(c), q = lzCuantClip(c), v = lzVelClip(c);
  if (!lzSgClip(c) && lzSuelta(c) === 'parar' && m === 'disparo' && !lzLegato(c) && !q && !v) return null;
  const txt = (LZ_MODO_MARCA[m] || '') + (lzLegato(c) ? '⌒' : '') + (lzSgClip(c) ? '↪' : '') + (q ? ' ' + (LZ_CUANT.find(x => x[0] === q) || [, q])[1].replace(/ compás| compases/, 'c') : '');
  if (!txt && !v && lzSuelta(c) === 'parar') return null;
  const sp = el('span', 'lzmodo'); sp.textContent = txt || '·';
  sp.setAttribute('translate', 'no');
  const partes = [T('Modo') + ': ' + T((LZ_MODOS.find(x => x[0] === m) || [, 'Disparo'])[1])];
  if (lzLegato(c)) partes.push('Legato');
  if (q) partes.push(T('Cuantización') + ': ' + T((LZ_CUANT.find(x => x[0] === q) || [, q])[1]));
  if (v) partes.push(T('Velocidad') + ': ' + Math.round(v * 100) + ' %');
  if (lzSgClip(c)) partes.push(T('Acción de seguimiento') + ': ' + lzSgResumen(lzSgClip(c)));
  if (lzSuelta(c) !== 'parar') partes.push(T('Al soltar') + ': ' + T(LZ_SG_SUELTA.find(x => x[0] === lzSuelta(c))[1]));
  sp.title = partes.join(' · ');
  return sp;
}
/* ---------- GRABAR EN UN HUECO (19-oct-2026) ----------
   Como en Live: en una pista ARMADA, un hueco vacío graba. Pulsarlo (o su
   pad en el Push) empieza en el punto de la rejilla de lanzamiento —con el
   transporte parado, lo arranca—, y la pista pasa al Lanzador desde ahí,
   callando su arreglo (`E.lzReservar`). Pulsarlo otra vez acaba la toma en
   el punto siguiente de la rejilla y el clip, en bucle, sigue sonando desde
   ese mismo punto. Lanzar otro clip de la pista, pararla, lanzar una escena o
   parar el transporte la acaban también, y entonces no suena.
   · MIDI: lo que llega a la pista por `midiAPista` —un teclado, los pads del
     Push, su Repeat—, sin cuantizar; un golpe hasta un semipulso antes del
     principio cuenta desde el principio. El clip se crea al pedir el final y
     se lanza en ese punto, y las notas siguen entrando hasta llegar a él.
   · AUDIO: la entrada de la pista con un `rec-proc` que dice en qué trama
     empezó (`f0`); al acabar se corta del principio al final del clip, con la
     compensación de la grabación al arreglo (`latenciaGrabacion`). Con el
     motor de DAWning para Mac, al disco (EL GRABADOR NATIVO): el archivo ya
     va del principio al final, con la compensación. El clip
     sale con flux al tempo de cuando se grabó. Como el audio llega con la
     latencia, el clip se lanza en su punto cuando ya ha pasado: los primeros
     milisegundos de la primera vuelta no suenan.
   · DRUM AUX Y GRUPOS (22-dic-2026, Labsubs): graban lo suyo —el pad, lo que
     llega al grupo— con `grabadorInterno`, el mismo de grabar al arreglo. La
     señal es de dentro: no hay ida y vuelta que compensar, sólo lo tarde que
     llega por la latencia de lo de delante (`r.comp`, `E.tardeInterno`). Al empezar pasan a ENTRADA y,
     con el clip hecho, a CLIPS, como al grabar al arreglo.
   Lo que se graba vive en `LZREC`, por pista. Un clip grabado es UN paso de
   deshacer. */
const LZREC = new Map();
const lzGrabable = t => !!(t && t.arm && lzTipo(t));
function lzGrabandoEn(t, s) { const r = t && LZREC.get(t.id); return r && r.s === s ? r : null; }
async function lzGrabarHueco(ti, s, o) {
  const t = P.tracks[ti]; if (!t || !E) return;
  const r0 = LZREC.get(t.id);
  if (r0) { lzRecFin(t, { lanzar: r0.s === s }); return; }   // otra vez: acaba y suena
  if (!lzGrabable(t)) { toast(T('Arma la pista para grabar en un hueco')); return; }
  if (V.rec) { toast(T('Se está grabando al arreglo: para antes de grabar en un hueco')); return; }
  const sl = lzAsegurar(t); if (sl[s]) return;
  const r = { t, s, modo: t.type === 'midi' ? 'midi' : 'audio', abiertas: new Map(), notas: [], u0: null, uFin: null };
  LZREC.set(t.id, r);
  invalidar('lanz');
  if (r.modo === 'audio') {
    try { await lzRecAbrirAudio(r); }
    catch (e) { LZREC.delete(t.id); toast(t.name + ': ' + (e && e.message || e), 6000); invalidar('lanz'); return; }
    if (LZREC.get(t.id) !== r) { lzRecSoltarAudio(r); return; }   // se acabó mientras se abría
  }
  if (!E.playing) play();
  r.u0 = E.lzReservar(t);
  r.trA = E.lzTrama(r.u0);
  if (r.audio && (r.audio.nativo || r.audio.interno)) lzRecNatEmpezar(r, r.trA + lzRecCompDe(r));
  r.bpm = tempoVigente(E.position());
  /* Con `o.compases` (FIXED LENGTH del Push), la toma acaba sola esos compases después. */
  if (o && o.compases) lzRecFin(t, { Q: r.u0 + o.compases * (barraEn(r.u0).n || 4) });
  invalidar('lanz');
  toast(T('Grabando en el hueco') + ' · ' + t.name + ' · ' + T('Escena') + ' ' + ((P.lanz.escenas[s] || {}).name || s + 1));
}
async function lzRecAbrirAudio(r) {
  const t = r.t;
  if (conEscucha(t)) {
    const e = t.daux || grupoConPistas(t) ? grabadorInterno(t) : null;
    if (!e) throw new Error(T(t.daux ? 'esta Drum Aux no tiene pad que grabar' : 'no le llega ninguna pista que grabar'));
    e.f0 = null; r.audio = e;
    r.comp = E.tardeInterno(t);
    if (!escuchaEntrada(t)) dauxPonerEscucha(t, true);     // lo que se graba se oye
    return;
  }
  if (!t.input) t.input = { dev: '', ch: 0, stereo: false, mon: false };
  const inp = await openInput(t.input.dev || '');
  if (t.input.ch >= inp.chCount) t.input.ch = 0;
  const tap = tapInput(inp, t.input.ch | 0, !!t.input.stereo);
  /* Con el motor de DAWning para Mac, al disco (EL GRABADOR NATIVO): el nodo
     no escribe nada hasta que se le dice desde qué trama (`lzRecNatEmpezar`). */
  if (natGrabDisco()) {
    const e = natGrabEntrada(t, tap, t.input.dev || 'default');
    tap.node.connect(e.node);
    e.f0 = null;
    r.audio = e;
    return;
  }
  const node = nuevoWorklet(ctx, 'rec-proc', {
    numberOfOutputs: 0, channelCount: tap.nch, channelCountMode: 'explicit', channelInterpretation: 'discrete',
    processorOptions: { nch: tap.nch }
  });
  const a = { node, tap, nch: tap.nch, chunks: [], f0: null, done: null };
  node.port.onmessage = e => {
    if (e.data.done) { if (a.done) a.done(); return; }
    if (e.data.f0 != null) { a.f0 = e.data.f0; return; }
    if (e.data.ch) a.chunks.push(e.data.ch.map(x => new Float32Array(x)));
  };
  tap.node.connect(node);
  node.port.postMessage({ on: true, avisa: true });
  r.audio = a;
}
function lzRecSoltarAudio(r) {
  const a = r.audio; if (!a) return;
  try { a.node.disconnect(); a.tap.cleanup(); } catch (e) { globalThis.calla?.(e) }
}
/* La compensación de lo que se graba en el Lanzador, en tramas. */
const lzRecComp = () => Math.round((latenciaGrabacion() + (AUD.recComp || 0) / 1000) * ctx.sampleRate);
const lzRecCompDe = r => r.comp != null ? r.comp : lzRecComp();
/* EL GRABADOR NATIVO en el Lanzador: el archivo empieza en la trama `F` de la
   entrada (su muestra 0 es `a.f0`, como la de `rec-proc`). Una trama que ya
   ha pasado sale del anillo del nodo; una anterior a él, en silencio. */
function lzRecNatEmpezar(r, F) {
  const a = r.audio; if (!a || !(a.nativo || a.interno)) return;
  a.f0 = Math.round(F);
  try { a.node.port.postMessage({ on: true, f: a.f0 }); } catch (e) { globalThis.calla?.(e) }
}
/* Para en la trama `fin` de la entrada (o ya, sin ella), espera a que el
   motor cierre el archivo y lo prepara (`natGrabPreparar`): devuelve
   `a.nat` (`total`, `registrar()`) o null. Con `tirar`, el archivo se borra. */
async function lzRecNatCerrar(a, fin, tirar) {
  await new Promise(res => {
    let ok = false;
    a.done = () => { if (!ok) { ok = true; res(); } };
    try { a.node.port.postMessage(fin != null ? { on: false, f: Math.round(fin) } : { on: false }); } catch (e) { res(); }
    setTimeout(() => a.done(), 8000);       // el motor cierra el archivo antes de contestar
  });
  if (tirar) { lzRecNatTirar(a); return null; }
  await natGrabPreparar(a);
  return a.nat;
}
function lzRecNatTirar(a) {
  const n = a.fin && a.fin.archivo;
  if (n) { NAT_GRAB.ses.delete(n); natGrabBorrar([n]); }
}
/* Las notas que llegan a la pista: desde `midiAPista`, con su hora. */
/* `x`: la curva MPE de la tecla que se suelta (ver EXPRESIÓN POR NOTA). */
function lzRecNota(t, data, cuando, x) {
  const r = LZREC.get(t.id);
  if (!r) { lzSobreNota(t, data, cuando, x); return; }   // o en el clip que suena (SOBREGRABAR)
  if (!r || r.modo !== 'midi' || r.u0 == null || r.cerrado || !E.playing) return;
  const cmd = data[0] & 0xF0, p = data[1], v = data[2];
  const dt = cuando != null ? Math.max(0, cuando - ctx.currentTime) : 0;
  const u = E.lzU() + dt * tempoVigente(E.position()) / 60;
  if (cmd === 0x90 && v > 0) { r.abiertas.set(p, { u, v }); return; }
  if (cmd !== 0x80 && cmd !== 0x90) return;
  const a = r.abiertas.get(p); if (!a) return;
  r.abiertas.delete(p);
  lzRecMeter(r, p, a, u, x);
}
function lzRecMeter(r, p, a, uOff, x) {
  let s = a.u - r.u0;
  if (s < 0) { if (s < -0.5) return; s = 0; }          // un golpe un poco antes, al principio
  if (r.uFin != null && a.u >= r.uFin - 1e-6) return;  // lo de después del final, a la vuelta siguiente no
  let fin = uOff - r.u0;
  if (r.uFin != null) fin = Math.min(fin, r.uFin - r.u0);
  r.notas.push(Object.assign({ p, s, l: Math.max(PR_MIN_LEN, fin - s), v: a.v || 100 }, x ? { x } : {}));
}
/* `o.lanzar`: que el clip siga sonando; `o.Q`: dónde acaba (si no, en el
   punto siguiente de la rejilla); `o.ya`: ahora mismo (al parar). */
function lzRecFin(t, o) {
  const r = LZREC.get(t.id); if (!r || r.pedido) return;
  o = o || {};
  r.pedido = true;
  if (r.u0 == null || !E || !E.playing) { lzRecDescartar(r); return; }
  const ahora = E.lzU();
  let Q = o.Q != null ? o.Q : o.ya ? ahora : E.lzQ();
  if (Q <= r.u0 + 1e-6) {
    /* Todavía no había empezado: no hay toma. */
    if (ahora < r.u0 + 1e-6 || o.ya) { lzRecDescartar(r); return; }
    Q = ahora;
  }
  r.uFin = Q; r.trB = E.lzTrama(Q);
  r.lanzar = o.lanzar !== false && !o.ya;
  if (r.modo === 'midi') {
    /* El clip ya, con lo que haya; lo que llegue hasta el final entra en él. */
    r.clip = lzRecClip(r);
    if (r.lanzar) E.lzLanzar(t, r.s, Q);
    renderAll();
  }
  invalidar('lanz');
  const seg = Math.max(0, (Q - ahora) * 60 / (tempoVigente(E.position()) || 120));
  const extra = r.modo === 'audio' ? (r.comp != null ? r.comp / ctx.sampleRate : latenciaGrabacion() + (AUD.recComp || 0) / 1000) + 0.15 : 0.03;
  if (o.ya) lzRecCerrar(r); else r.reloj = setTimeout(() => lzRecCerrar(r), (seg + extra) * 1000);
}
function lzRecDescartar(r) {
  clearTimeout(r.reloj);
  if (r.audio) { try { r.audio.node.port.postMessage({ on: false }); } catch (e) { globalThis.calla?.(e) } lzRecSoltarAudio(r); }
  LZREC.delete(r.t.id);
  invalidar('lanz');
}
/* El clip MIDI, en su hueco (o, si alguien lo ha llenado mientras, en el
   primer hueco libre de la pista), en un paso de deshacer. */
function lzRecClip(r, extra) {
  const L = r.uFin - r.u0;
  const c = Object.assign({ id: uid('c'), name: r.t.name, start: 0, len: L, loop: true, loopA: 0, loopLen: L }, extra || { notes: r.notas });
  H.push();
  const sl = lzAsegurar(r.t);
  if (sl[r.s]) {
    let k = sl.findIndex(x => !x);
    if (k < 0) { lzEscenaAlFinal(); k = lzAsegurar(r.t).length - 1; }
    r.s = k;
  }
  lzAsegurar(r.t)[r.s] = c;
  return c;
}
async function lzRecCerrar(r) {
  if (r.cerrado) return;
  r.cerrado = true; clearTimeout(r.reloj);
  const t = r.t;
  try {
    if (r.modo === 'midi') {
      r.abiertas.forEach((a, p) => lzRecMeter(r, p, a, r.uFin)); r.abiertas.clear();
      if (!r.clip) r.clip = lzRecClip(r);
      toast(T('Grabado en el hueco') + ' · ' + t.name + ' · ' + r.notas.length + ' ' + T('notas'));
    } else {
      const a = r.audio;
      const sr = ctx.sampleRate, comp = lzRecCompDe(r);
      let id, seg, offset = 0;
      if (a.nativo) {
        /* EL GRABADOR NATIVO: el archivo va de la trama del principio (más la
           compensación) a la del final; el clip lo lee entero. */
        const nat = await lzRecNatCerrar(a, r.trB + comp);
        lzRecSoltarAudio(r);
        const n = Math.min(r.trB - r.trA, nat ? nat.total : 0);
        if (!nat || n < 256) { if (nat) lzRecNatTirar(a); if (!a.natPerdida) toast(T('No llegó audio de la entrada: no hay nada que guardar')); return; }
        id = nat.registrar(); seg = n / sr; offset = Math.max(0, r.trA + comp - a.f0) / sr;
      } else {
        await new Promise(res => {
          let ok = false;
          a.done = () => { if (!ok) { ok = true; res(); } };
          try { a.node.port.postMessage({ on: false }); } catch (e) { res(); }
          setTimeout(() => a.done(), 400);
        });
        lzRecSoltarAudio(r);
        const total = a.chunks.reduce((s, c) => s + c[0].length, 0);
        const f0 = a.f0 != null ? a.f0 : r.trA;
        const ini = r.trA + comp - f0, fin = r.trB + comp - f0, n = fin - ini;
        if (n < 256 || total < 256) { toast(T('No llegó audio de la entrada: no hay nada que guardar')); return; }
        const buf = ctx.createBuffer(a.nch, n, sr);
        let o = 0;
        a.chunks.forEach(c => {
          const len = c[0].length;
          const d0 = Math.max(ini, o), d1 = Math.min(fin, o + len);
          if (d1 > d0) for (let ch = 0; ch < a.nch; ch++) buf.getChannelData(ch).set(c[ch].subarray(d0 - o, d1 - o), d0 - ini);
          o += len;
        });
        id = addBuffer(buf, t.name + ' ' + new Date().toLocaleTimeString()); seg = buf.duration;
      }
      r.clip = lzRecClip(r, {
        bufId: id, offset, fin: 0, fout: 0, gain: 0, warp: true, algo: 'gr', clipBpm: r.bpm || P.bpm, transpose: 0,
        wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
      });
      if (r.audio.interno) {
        if (t.daux) r.clip.anticlic = false;               // se comería el ataque del primer golpe
        ponerEscucha(t, false, r.lanzar && E.playing);     // desde aquí se oye el clip: lo que llega, encima, sonaría dos veces
      }
      if (r.lanzar && E.playing) E.lzLanzar(t, r.s, r.uFin);
      toast(T('Grabado en el hueco') + ' · ' + t.name + ' · ' + seg.toFixed(1).replace('.', IDIOMA === 'en' ? '.' : ',') + ' s');
    }
  } finally {
    if (LZREC.get(t.id) === r) LZREC.delete(t.id);
    renderAll(); invalidar('lanz');
  }
}
/* Parar el transporte acaba todo lo que se graba, ahora, y no suena. */
function lzRecPararTodo() {
  [...LZREC.values()].forEach(r => {
    if (!r.pedido) { lzRecFin(r.t, { ya: true }); return; }
    if (r.cerrado || r.uFin == null) return;
    /* Ya tenía final, y no ha llegado: se acaba aquí. */
    const ahora = E.lzU();
    r.lanzar = false;
    if (ahora < r.uFin) {
      if (ahora <= r.u0 + 1e-6) { if (r.clip) lzAsegurar(r.t)[r.s] = null; lzRecDescartar(r); return; }
      r.uFin = ahora; r.trB = E.lzTrama(ahora);
      if (r.clip) { r.clip.len = r.clip.loopLen = ahora - r.u0; }
    }
    lzRecCerrar(r);
  });
}
/* `reanclar()` corre el reloj del Lanzador: lo apuntado va con él. */
function lzRecCorrer(d) {
  LZSOB.ses.forEach(z => { z.u0 += d; z.abiertas.forEach(a => { a.u += d; }); });
  LZREC.forEach(r => {
    if (r.u0 != null) r.u0 += d;
    if (r.uFin != null) r.uFin += d;
    r.abiertas.forEach(a => { a.u += d; });
  });
}

function lzVolverAlArreglo() { if (E) E.lzVolver(); if (E && !E.playing) syncTop(); invalidar('lanz'); }
function lzHayLanzador() { return !!E && [...E.lz.values()].some(st => st.enLanz); }

/* Las escenas: insertar, duplicar, borrar. Cada pista lleva un hueco por
   escena, así que se tocan todas a la vez. */
function lzInsertarEscena(i, copia) {
  H.push();
  const e = { id: uid('e'), name: copia ? P.lanz.escenas[i].name : String(P.lanz.escenas.length + 1) };
  if (copia && lzTempoEscena(P.lanz.escenas[i]) != null) e.bpm = P.lanz.escenas[i].bpm;
  if (copia && P.lanz.escenas[i].sg) e.sg = JSON.parse(JSON.stringify(P.lanz.escenas[i].sg));
  P.lanz.escenas.splice(i + 1, 0, e);
  P.tracks.forEach(t => {
    lzAsegurar(t);
    const c = copia && t.slots[i] ? Object.assign(JSON.parse(JSON.stringify(t.slots[i])), { id: uid('c') }) : null;
    t.slots.splice(i + 1, 0, c);
    t.slots.length = P.lanz.escenas.length;
  });
  renderAll();
}
function lzBorrarEscena(i) {
  if (P.lanz.escenas.length < 2) { toast('El Lanzador necesita al menos una escena'); return; }
  H.push();
  P.lanz.escenas.splice(i, 1);
  P.tracks.forEach(t => { lzAsegurar(t); t.slots.splice(i, 1); });
  renderAll();
}
/* Borrar los clips del Lanzador que estén seleccionados. Lo llama Suprimir
   (`editDelete`) antes de mirar el arreglo. */
function lzBorrarSel() {
  if (!V.sel.size) return false;
  const quitar = [];
  P.tracks.forEach(t => (t.slots || []).forEach((c, s) => { if (c && V.sel.has(c.id)) quitar.push({ t, s, c }); }));
  if (!quitar.length) return false;
  H.push();
  quitar.forEach(({ t, s, c }) => {
    t.slots[s] = null;
    if (E && E.playing && E.lz.has(t.id) && E.lz.get(t.id).reps.some(r => r.cl === c)) E.lzParar(t, E.lzU());
  });
  V.sel.clear(); V.selClipId = null;
  renderAll();
  return true;
}
/* Volcar a clip con el Lanzador delante (fase 2, 9-oct-2026, Lord Labsubs:
   «todos los dispositivos que tengan volcar a clip tienen que poder volcarlo a
   un clip MIDI si se está en la vista lanzador»). Los seis volcados
   —AuralBeats, AuralSEQ, BeatCells, MiniSQ, Turing Maschina y el euclídeo de
   las cajas— piden aquí desde dónde generar (`volcarDesde`) y dónde dejar el
   clip (`volcarClip`). Con otra vista delante, lo de siempre: el arreglo, en el
   cabezal. Con el Lanzador, un hueco de la pista —el seleccionado si es suyo,
   si no el primero libre de ahí abajo y luego de arriba, y si no queda ninguno
   una escena nueva al final— y nunca uno ocupado. Y lo volcado empieza en el
   compás del cabezal y no en el cabezal: un clip del Lanzador arranca en un
   punto de la rejilla de lanzamiento, que por defecto es un compás, y empezar
   a media barra lo desfasaría contra lo que se estaba oyendo. */
function volcarDesde() {
  const pos = E.playing ? E.position() : (E.startBeat || 0);
  if (!lzDelante()) return snap(pos);
  return lzInicioCompas(barraEn(Math.max(0, pos)).bar);
}
function lzHuecoLibre(ti) {
  const sl = lzAsegurar(P.tracks[ti]), sel = V.lzSel;
  const desde = sel && sel.ti === ti && sel.s < sl.length ? sel.s : 0;
  for (let i = desde; i < sl.length; i++) if (!sl[i]) return i;
  for (let i = 0; i < desde; i++) if (!sl[i]) return i;
  P.lanz.escenas.push({ id: uid('e'), name: String(P.lanz.escenas.length + 1) });
  P.tracks.forEach(lzAsegurar);
  return sl.length - 1;
}
/* Devuelve la coletilla del aviso: vacía en el arreglo, la escena en el Lanzador. */
function volcarClip(t, c, at) {
  c.id = uid('c');
  if (!lzDelante() || !P.lanz) { c.start = at; t.clips.push(c); return ''; }
  c.start = 0; c.loopA = 0;
  const ti = P.tracks.indexOf(t), s = lzHuecoLibre(ti);
  t.slots[s] = c;
  lzSeleccionar(ti, s);
  return ' · ' + T('en el Lanzador, escena') + ' ' + P.lanz.escenas[s].name;
}

/* ---------- grabar el Lanzador en el arreglo (9-oct-2026) ----------
   Lord Labsubs: «si estoy en la vista lanzador, cuando le doy al botón de
   grabar coloque en la vista arreglo los clips que voy lanzando para poder
   estructurar canciones al vuelo». Antes, sin ninguna pista armada, Grabar
   sólo decía que se armara una. Ahora, con el Lanzador delante —o con
   alguna pista en él—, graba lo que suena del Lanzador; con pistas armadas,
   además de lo suyo. Volver a pulsar Grabar deja de grabar SIN parar el
   transporte, como en Ableton; Parar, también.
   Lo grabado es lo que se oyó: en cada pista que sonó algún clip del
   Lanzador, el tramo en que su arreglo estuvo callado se vacía, y cada clip
   lanzado se escribe donde sonó, como una copia suelta del de su hueco. Con
   el bucle del arreglo puesto, cada vuelta pisa la anterior, igual que un
   pinchazo. Al dejar de grabar, las pistas VUELVEN SOLAS al arreglo
   (`lzVolverTrasGrabar`), y lanzar otro clip pasa la suya al Lanzador. */
async function lzGrabarEmpezar() {
  V.rec = true; $('#bRec').classList.add('on');
  if (!E.playing) {
    const cuenta = Math.max(0, Math.round(P.cuenta || 0));
    if (cuenta > 0) { await cuentaAtras(cuenta * (P.sigN || 4)); if (!V.rec) return; }
    play();
  }
  E.lzGrabar();
  toast('Grabando el Lanzador en el arreglo', 3000);
}
function lzGrabarFin() {
  const r = lzGrabCerrar();
  V.rec = false; $('#bRec').classList.remove('on');
  lzGrabarAviso(r);
}
function lzGrabarAviso(r) {
  if (!r) return;
  if (!r.clips) { toast('No ha sonado nada del Lanzador: el arreglo no cambia', 4000); return; }
  toast(T('Grabado en el arreglo: {n} clip(s) en {m} pista(s)').replace('{n}', r.clips).replace('{m}', r.pistas)
    + ' · ' + T('las pistas vuelven al arreglo'), 6000);
}
/* Vaciar [a, b) del arreglo de una pista: lo que lo cruza se parte en los
   bordes y lo de dentro se va. */
function lzDespejar(t, a, b) {
  if (b - a < 1e-6) return;
  t.clips.slice().forEach(c => { if (c.start < a - 1e-6 && c.start + c.len > a + 1e-6) splitClip(t, c, a); });
  t.clips.slice().forEach(c => { if (c.start < b - 1e-6 && c.start + c.len > b + 1e-6) splitClip(t, c, b); });
  for (let i = t.clips.length - 1; i >= 0; i--) {
    const c = t.clips[i];
    if (c.start >= a - 1e-6 && c.start + c.len <= b + 1e-6) t.clips.splice(i, 1);
  }
}
/* Al dejar de grabar, todas las pistas vuelven al arreglo (9-oct-2026,
   Lord Labsubs, al ver lo grabado sombreado y sonando aún el Lanzador:
   «en el momento que vuelva a reproducir un clip desde lanzador, mandará
   Lanzador»). Sonando, en el punto exacto en que acaba lo grabado, para que
   lo grabado y lo que sigue empalmen sin esperar a la cuantización; parado,
   ya. */
function lzVolverTrasGrabar(uF) {
  if (!E || !lzHayLanzador()) return;
  E.lzVolver(E.playing ? uF : undefined);
  invalidar('lanz');
}
/* Lo que la grabación escribiría si acabara en `uF`: por pista, en orden,
   las operaciones —vaciar un tramo del arreglo (`k` 0) o escribir en él una
   vuelta de un clip (`k` 1)—, cada una en un trozo que no cruza una vuelta
   del bucle del arreglo. La usan el cierre (`lzGrabCerrar`) y lo que se ve
   mientras se graba (`lzGrabVivo`): lo que se ve es lo que quedará. */
function lzGrabPlan(g, uF) {
  const mapa = g.mapa.slice().sort((x, y) => x.u - y.u);
  const pDe = u => { let m = mapa[0]; for (const x of mapa) if (x.u <= u + 1e-9) m = x; return m.p + (u - m.u); };
  // [a, b) del reloj sin doblar, en trozos que no cruzan una vuelta del bucle
  const trozos = (a, b) => {
    const out = []; let u = a;
    while (u < b - 1e-9) {
      const sig = mapa.find(x => x.u > u + 1e-9);
      const f = Math.min(b, sig ? sig.u : Infinity);
      out.push({ u0: u, u1: f, p: pDe(u) });
      u = f;
    }
    return out;
  };
  const porPista = new Map();
  g.reps.forEach(({ t, r }) => {
    const a = Math.max(lzDesde(r), g.u0), b = Math.min(lzFin(r), uF);
    if (b - a < 1e-6 || !P.tracks.includes(t)) return;
    if (!porPista.has(t)) porPista.set(t, []);
    porPista.get(t).push({ r, a, b });
  });
  const plan = new Map();
  porPista.forEach((lista, t) => {
    const st = E.lz.get(t.id), ops = [];
    (st ? st.bloq : []).forEach(([a, b]) => {
      a = Math.max(a, g.u0); b = Math.min(b, uF);
      if (b - a > 1e-6) trozos(a, b).forEach(z => ops.push(Object.assign({ k: 0 }, z)));
    });
    lista.forEach(({ r, a, b }) => trozos(a, b).forEach(z => ops.push(Object.assign({ k: 1, r }, z))));
    // en orden: cada vuelta vacía su tramo y luego escribe lo que sonó en él
    ops.sort((x, y) => x.u0 - y.u0 || x.k - y.k);
    plan.set(t, ops);
  });
  return plan;
}
function lzGrabCerrar() {
  const g = E && E.lzGrab;
  if (!g) return null;
  E.lzGrab = null;
  const uF = E.lzU();
  const plan = lzGrabPlan(g, uF);
  if (!plan.size) { lzVolverTrasGrabar(uF); return { clips: 0, pistas: 0 }; }
  H.push();
  const ids = [];
  plan.forEach((ops, t) => {
    ops.forEach(o => {
      const len = o.u1 - o.u0;
      lzDespejar(t, o.p, o.p + len);
      if (!o.k) return;
      const r = o.r, x0 = o.u0 - r.u0;
      const natural = !bucEn(r.cl) && o.u1 >= r.u0 + r.cl.len - 1e-6;
      const c = JSON.parse(JSON.stringify(r.cl));
      c.id = uid('c');
      const antes = t.clips.length;
      if (x0 < 1e-6) { c.start = o.p; c.len = len; t.clips.push(c); }
      else {
        /* A media vuelta: el clip entero desde donde habría empezado, partido
           en el principio del trozo. Partir ya sabe correr el contenido. */
        c.start = o.p - x0; c.len = x0 + len;
        splitClip(t, c, o.p);
      }
      t.clips.slice(antes).forEach(x => { if (!natural) x.fout = 0; ids.push(x.id); });
    });
    if (V.autoFade) autoFades(t);
  });
  /* Antes de repicar: repicar con los clips del Lanzador aún sonando
     volvería a mandar sus notas de la ventana, y una nota mandada ya no se
     retira. */
  lzVolverTrasGrabar(uF);
  clipsTocados(ids, [...plan.keys()]);
  return { clips: ids.length, pistas: plan.size };
}
/* LO QUE SE VA GRABANDO, A LA VISTA (9-oct-2026, Lord Labsubs: «si estoy
   grabando desde Lanzador y cambio a la vista Arreglo, poder ver in situ
   cómo se van generando los clips»). Como la toma de audio (`recVivo`), una
   capa en el carril que `tick()` pone al día: el mismo plan que escribirá el
   cierre, hasta el cabezal. Cada vuelta, un bloque con el color y el nombre
   de su clip; cada tramo que se vaciará, un hueco oscuro encima de lo que
   había. Lo de verdad lo escribe `lzGrabCerrar` al dejar de grabar. */
function lzGrabVivo() {
  const lanes = document.getElementById('lanes');
  if (!lanes) return;
  const g = E && E.playing && E.lzGrab;
  if (!g || V.view !== 'arr') {
    if (lanes._lzVivo) { lanes._lzVivo.forEach(d => d.remove()); lanes._lzVivo = null; }
    return;
  }
  const m = lanes._lzVivo || (lanes._lzVivo = new Map()), vivos = new Set();
  lzGrabPlan(g, E.lzU()).forEach((ops, t) => {
    const i = P.tracks.indexOf(t); if (i < 0) return;
    let tr = [];
    const corta = (a, b) => {
      tr = tr.flatMap(x => (x.b <= a + 1e-9 || x.a >= b - 1e-9) ? [x]
        : [x.a < a - 1e-9 ? Object.assign({}, x, { b: a }) : null, x.b > b + 1e-9 ? Object.assign({}, x, { a: b }) : null].filter(Boolean));
    };
    ops.forEach(o => {
      const a = o.p, b = o.p + (o.u1 - o.u0);
      corta(a, b);
      tr.push({ a, b, c: o.k ? o.r.cl : null });
    });
    const th = TH_BASE(t);
    tr.forEach((x, k) => {
      const key = t.id + '#' + k; vivos.add(key);
      let d = m.get(key);
      if (!d) { d = el('div', 'clip recvivo lzvivo'); d.innerHTML = '<div class="cn"></div>'; lanes.appendChild(d); m.set(key, d); }
      const cls = 'clip recvivo lzvivo' + (x.c ? '' : ' vacio');
      if (d.className !== cls) d.className = cls;
      const nm = x.c ? '● ' + x.c.name : '';
      if (d.firstChild.textContent !== nm) d.firstChild.textContent = nm;
      d.style.left = x.a * V.ppb + 'px';
      d.style.width = Math.max(2, (x.b - x.a) * V.ppb) + 'px';
      d.style.top = trackY(i) + 2 + 'px'; d.style.height = th - 5 + 'px';
      d.style.background = x.c ? colClip(t, x.c) : '';
    });
  });
  m.forEach((d, k) => { if (!vivos.has(k)) { d.remove(); m.delete(k); } });
}
/* ---------- varios clips a la vez (9-oct-2026) ----------
   Lord Labsubs: «poder seleccionar varios clips dentro de la vista lanzador y
   poder editarlos a la vez para, por ejemplo, duplicarlos». La selección es
   la de siempre —`V.sel`, ids de clip—; `V.lzSel` es el hueco con el foco y
   `V.lzAncla` el de partida de ⇧-clic. ⌘-clic suma o quita un clip, ⇧-clic
   toma el rectángulo. Con ellos: ⌘D duplica, ⌘C/⌘X/⌘V copian, cortan y
   pegan con su forma, ⌫ borra, arrastrar mueve el bloque (⌥, copia), ⌘A los
   toma todos y el botón derecho los lanza. */
let LZ_PORTA = null;
function lzSelClips() {
  const out = [];
  P.tracks.forEach((t, ti) => (t.slots || []).forEach((c, s) => { if (c && V.sel.has(c.id)) out.push({ t, ti, s, c }); }));
  return out;
}
function lzEscenaAlFinal() {
  P.lanz.escenas.push({ id: uid('e'), name: String(P.lanz.escenas.length + 1) });
  P.tracks.forEach(lzAsegurar);
}
const lzClonar = c => Object.assign(JSON.parse(JSON.stringify(c)), { id: uid('c') });
function lzClic(ev, ti, s) {
  const t = P.tracks[ti], c = t && t.slots && t.slots[s];
  if (ev.shiftKey && V.lzAncla) {
    const a = V.lzAncla, ids = [];
    for (let i = Math.min(a.ti, ti); i <= Math.max(a.ti, ti); i++) {
      const sl = (P.tracks[i] && P.tracks[i].slots) || [];
      for (let k = Math.min(a.s, s); k <= Math.max(a.s, s); k++) if (sl[k]) ids.push(sl[k].id);
    }
    setSelection(ids, c ? c.id : ids[0]);
    V.lzSel = { ti, s }; V.selTrack = ti;
  } else if (ev.metaKey || ev.ctrlKey) {
    if (!c) return;
    if (!lzSelClips().length) V.sel.clear();      // lo del arreglo no se mezcla
    if (V.sel.has(c.id)) { V.sel.delete(c.id); if (V.selClipId === c.id) V.selClipId = [...V.sel][0] || null; }
    else { V.sel.add(c.id); V.selClipId = c.id; }
    V.lzSel = { ti, s }; V.lzAncla = { ti, s }; V.selTrack = ti;
  } else lzSeleccionar(ti, s);
  invalidar('lanz', 'heads', 'lanes');
}
function lzSeleccionarTodo() {
  const ids = [];
  P.tracks.forEach(t => (t.slots || []).forEach(c => { if (c) ids.push(c.id); }));
  setSelection(ids, ids[0]);
  invalidar('lanz', 'lanes');
  toast(T('{n} clip(s) seleccionado(s)').replace('{n}', ids.length));
}
/* Cada uno, en el primer hueco libre de debajo de SU pista; sin ninguno,
   una escena nueva. De arriba abajo, así dos seguidos quedan seguidos. */
function lzDuplicarSel() {
  const g = lzSelClips(); if (!g.length) return false;
  H.push();
  const nuevos = []; let foco = null;
  g.sort((a, b) => a.ti - b.ti || a.s - b.s).forEach(({ t, ti, s, c }) => {
    const sl = lzAsegurar(t);
    let k = sl.findIndex((x, i) => i > s && !x);
    if (k < 0) { lzEscenaAlFinal(); k = sl.length - 1; }
    const n = lzClonar(c);
    sl[k] = n; nuevos.push(n.id);
    if (!foco) foco = { ti, s: k };
  });
  setSelection(nuevos, nuevos[0]); V.lzSel = foco; V.lzAncla = foco;
  renderAll();
  toast(T('{n} clip(s) duplicado(s)').replace('{n}', nuevos.length));
  return true;
}
/* Copiar guarda la forma —pista y fila contadas desde la esquina—, y deja
   también en el portapapeles del arreglo las filas una detrás de otra: así
   unas escenas copiadas se pegan en el arreglo en orden. */
function lzCopiar(cortar) {
  const g = lzSelClips(); if (!g.length) return false;
  const t0 = Math.min(...g.map(x => x.ti)), s0 = Math.min(...g.map(x => x.s));
  LZ_PORTA = g.map(x => ({ dt: x.ti - t0, ds: x.s - s0, tipo: lzTipo(x.t), clip: JSON.parse(JSON.stringify(x.c)) }));
  const filas = [...new Set(g.map(x => x.s))].sort((a, b) => a - b), desde = new Map();
  let off = 0;
  filas.forEach(f => { desde.set(f, off); off += Math.max(...g.filter(x => x.s === f).map(x => x.c.len)); });
  CLIPBOARD = g.map(x => ({ dt: x.ti - t0, ds: desde.get(x.s), clip: Object.assign(JSON.parse(JSON.stringify(x.c)), { start: 0 }) }));
  RANGO_PORTA = null; NOTEBOARD = null;          // lo último copiado es lo que se pega
  if (cortar) lzBorrarSel();
  else toast(T('{n} clip(s) copiado(s)').replace('{n}', g.length));
  return true;
}
/* Un hueco que se pisa: si lo que había sonaba, se para. */
function lzPisar(t, s, n) {
  const sl = lzAsegurar(t), v = sl[s];
  if (v && E && E.playing && E.lz.has(t.id) && E.lz.get(t.id).reps.some(r => r.cl === v && lzFin(r) > E.lzU())) E.lzParar(t, E.lzU());
  sl[s] = n;
}
/* Pegar en el hueco con el foco, con la forma de lo copiado. Lo copiado en
   el arreglo también entra: cada pista en filas seguidas, por orden. */
function lzPegar() {
  const a = V.lzSel;
  if (!a || !P.tracks[a.ti]) { toast('Elige un hueco del Lanzador donde pegar'); return; }
  let lista = LZ_PORTA;
  if (!lista && CLIPBOARD && CLIPBOARD.length) {
    const k = new Map();
    lista = CLIPBOARD.slice().sort((x, y) => x.ds - y.ds).map(e => {
      const i = k.get(e.dt) || 0; k.set(e.dt, i + 1);
      return { dt: e.dt, ds: i, tipo: e.clip.notes ? 'midi' : 'audio', clip: e.clip };
    });
  }
  if (!lista || !lista.length) { toast('El portapapeles está vacío'); return; }
  H.push();
  const nuevos = []; let fuera = 0;
  lista.forEach(e => {
    const t = P.tracks[a.ti + e.dt];
    if (!t || lzTipo(t) !== e.tipo) { fuera++; return; }
    const s = a.s + e.ds;
    while (P.lanz.escenas.length <= s) lzEscenaAlFinal();
    const n = Object.assign(lzClonar(e.clip), { start: 0 });
    lzPisar(t, s, n); nuevos.push(n.id);
  });
  setSelection(nuevos, nuevos[0]);
  renderAll();
  toast(T('{n} clip(s) pegado(s)').replace('{n}', nuevos.length)
    + (fuera ? ' · ' + T('{n} no caben: pista de otro tipo o fuera de la rejilla').replace('{n}', fuera) : ''));
}
/* Lanzar los seleccionados: uno por pista —el de más arriba—, todos en el
   mismo punto de la rejilla. */
function lzLanzarSel() {
  const g = lzSelClips(); if (!g.length || !E) return;
  if (!E.playing) play();
  const Q = E.lzQ(), hechas = new Set();
  g.sort((a, b) => a.s - b.s).forEach(({ t, s }) => { if (!hechas.has(t)) { hechas.add(t); E.lzLanzar(t, s, Q); } });
  invalidar('lanz');
}
/* Mover —o con ⌥, copiar— el bloque seleccionado: todos con el mismo
   desplazamiento de pista y de fila. Si alguno caería fuera o en una pista
   de otro tipo, no se mueve ninguno. */
function lzMoverBloque(g, dt, ds, copia) {
  for (const x of g) {
    const tD = P.tracks[x.ti + dt];
    if (!tD || lzTipo(tD) !== lzTipo(x.t) || x.s + ds < 0) { toast('Algún clip caería en una pista de otro tipo o fuera de la rejilla'); return false; }
  }
  H.push();
  if (!copia) g.forEach(x => { x.t.slots[x.s] = null; });
  const nuevos = [];
  g.forEach(x => {
    const tD = P.tracks[x.ti + dt], sD = x.s + ds;
    while (P.lanz.escenas.length <= sD) lzEscenaAlFinal();
    const n = copia ? lzClonar(x.c) : x.c;
    if (copia) lzPisar(tD, sD, n); else lzAsegurar(tD)[sD] = n;
    nuevos.push(n.id);
  });
  setSelection(nuevos, nuevos[0]);
  renderAll();
  return true;
}
/* Renombrar un clip, en su sitio, con el mismo campo que una escena. */
function lzRenombrar(ti, s) {
  const t = P.tracks[ti], c = t && t.slots && t.slots[s]; if (!c) return;
  const d = lzNodos().rej.querySelector(`.lzs[data-t="${ti}"][data-s="${s}"]`);
  const nm = d && d.querySelector('.lzn'); if (!nm) return;
  d.draggable = false;
  renombrarTira(nm, c);
  const inp = nm.querySelector('input');
  if (inp) ['mousedown', 'click', 'dblclick'].forEach(k => inp.addEventListener(k, ev => ev.stopPropagation()));
}
/* Las muestras del disco van a las pistas de audio. Un grupo o una Drum Aux
   llevan clips de audio —los que graban de lo que les llega—, pero no se les
   añaden muestras: ni desplegable al hacer doble clic, ni audios soltados. */
function lzMuestras(t) { return lzTipo(t) === 'audio' && t.type !== 'group' && !t.daux; }
/* El menú de un clip: con varios seleccionados, lanzar, duplicar y borrar
   valen para todos. */
function lzMenuClip(e, ti, s) {
  const t = P.tracks[ti], c = t.slots[s];
  if (!V.sel.has(c.id)) setSelection([c.id], c.id);
  const varios = lzSelClips().length > 1;
  menu(e, [
    [varios ? 'Lanzar los seleccionados' : 'Lanzar', () => varios ? lzLanzarSel() : lzLanzar(ti, s)],
    ['Abrir en el editor', () => { lzSeleccionar(ti, s); plegarDetalle(false); showDetail(lzTipo(t) === 'audio' ? 'ae' : 'pr'); }],
    ['Renombrar', () => lzRenombrar(ti, s)],
    ['Lanzamiento', null, null, () => lzItemsLanzamiento(lzSelClips().map(x => x.c))],
    c.tomas && c.tomas.length ? [T('Tomas') + ' (' + c.tomas.length + ') · ' + lzTomaNombre(c, c.toma || 0), null, null, () => lzTomasItems(ti, s), 1] : null,
    ['Color', null, null, () => itemsColorClip(lzSelClips())],
    clipItemRam(c, lzSelClips().map(x => x.c)),
    [varios ? 'Duplicar los seleccionados' : 'Duplicar', () => lzDuplicarSel()],
    acItemBorrar(lzSelClips().map(x => x.c), [t]),
    ['Copiar', () => lzCopiar(false)],
    '-',
    [varios ? 'Borrar los seleccionados' : 'Borrar', () => lzBorrarSel()]
  ].filter(Boolean));
}
/* EL TEMPO DE UNA ESCENA (8-nov-2026). Un campo de la casa (`makeDrag`:
   arrastrar en vertical, con ⇧ en centésimas, escribir, y doble clic a lo de
   fábrica, que es vacío). Vacío, la escena no cambia el tempo; pulsarlo
   vacío lo empieza en el que suena. Cambiarlo no toca lo que suena ahora:
   entra al lanzarla, como en Live. */
function lzPonerTempoEscena(i, v) {
  const e = P.lanz && P.lanz.escenas[i]; if (!e) return;
  if (v == null || !isFinite(v)) delete e.bpm;
  else e.bpm = Math.round(clamp(v, LZ_TEMPO_MIN, LZ_TEMPO_MAX) * 100) / 100;
}
function lzTempoAhora() { return Math.round(tempoVigente(E && E.playing ? E.position() : ((E && E.startBeat) || 0)) * 100) / 100; }
function lzCampoTempo(i) {
  const e = P.lanz.escenas[i];
  const bp = el('input', 'num lzbpm' + (lzTempoEscena(e) == null ? ' vacio' : ''));
  bp.value = lzTempoTexto(e); bp.placeholder = '—'; bp.inputMode = 'decimal'; bp.spellcheck = false;
  bp.title = T('Tempo de la escena: arrastra en vertical o escribe. Vacío, la escena no cambia el tempo');
  bp.setAttribute('aria-label', T('Tempo de la escena') + ' · ' + e.name);
  let apilado = false;
  const apilar = () => { if (!apilado) { H.push(); apilado = true; } };
  /* En captura y antes que el arrastre, que lee el valor al pulsar. */
  bp.addEventListener('pointerdown', () => { apilado = false; if (bp.value === '') bp.value = String(lzTempoAhora()); }, true);
  makeDrag(bp, v => { apilar(); lzPonerTempoEscena(i, v); bp.classList.toggle('vacio', !isFinite(v)); }, () => '');
  bp.onchange = () => {
    const s = bp.value.trim().replace(',', '.');
    const v = s === '' ? NaN : parseFloat(s);
    if ((isFinite(v) ? Math.round(clamp(v, LZ_TEMPO_MIN, LZ_TEMPO_MAX) * 100) / 100 : null) !== lzTempoEscena(P.lanz.escenas[i])) apilar();
    lzPonerTempoEscena(i, v);
    apilado = false;
    invalidar('lanz');
  };
  bp.onblur = () => { const t2 = lzTempoTexto(P.lanz.escenas[i]); if (bp.value !== t2) bp.value = t2; };
  bp.onkeydown = ev => { if (ev.key === 'Enter') bp.blur(); else if (ev.key === 'Escape') { bp.value = lzTempoTexto(P.lanz.escenas[i]); bp.blur(); } ev.stopPropagation(); };
  return bp;
}
function lzMenuEscena(e, i, nm) {
  const conTempo = lzTempoEscena(P.lanz.escenas[i]) != null;
  menu(e, [
    ['Lanzar la escena', () => lzLanzarEscena(i)],
    ['Renombrar', () => renombrarTira(nm, P.lanz.escenas[i])],
    ['Poner el tempo actual a la escena', () => { H.push(); lzPonerTempoEscena(i, lzTempoAhora()); invalidar('lanz'); }],
    conTempo ? ['Quitar el tempo de la escena', () => { H.push(); lzPonerTempoEscena(i, null); invalidar('lanz'); }] : null,
    '-',
    [(lzSgEscena(P.lanz.escenas[i]) ? '● ' : '') + T('Acción de seguimiento…'), () => lzSgDialogoEscena(i)],
    '-',
    ['Insertar una escena debajo', () => lzInsertarEscena(i, false)],
    ['Duplicar la escena', () => lzInsertarEscena(i, true)],
    ['Borrar la escena', () => lzBorrarEscena(i)]
  ].filter(Boolean));
}
Object.assign(EN, {
  'Tempo de la escena': 'Scene tempo',
  'Tempo de la escena: arrastra en vertical o escribe. Vacío, la escena no cambia el tempo': 'Scene tempo: drag vertically or type. Empty, the scene does not change the tempo',
  'Poner el tempo actual a la escena': 'Set the current tempo on the scene',
  'Quitar el tempo de la escena': 'Remove the scene tempo',
  'Escenas con su tempo': 'Scenes with their tempo'
});
Object.assign(CATALA, {
  'Tempo de la escena': "Tempo de l'escena",
  'Tempo de la escena: arrastra en vertical o escribe. Vacío, la escena no cambia el tempo': "Tempo de l'escena: arrossega en vertical o escriu. Buit, l'escena no canvia el tempo",
  'Poner el tempo actual a la escena': "Posar el tempo actual a l'escena",
  'Quitar el tempo de la escena': "Treure el tempo de l'escena",
  'Escenas con su tempo': 'Escenes amb el seu tempo'
});
/* Soltar en un hueco: audios —del escritorio o del navegador— en las pistas
   de audio, y clips de otro hueco del Lanzador. */
async function lzSoltar(ev, ti, s) {
  const t = P.tracks[ti]; if (!t) return;
  if (LZ_ARRASTRE) {
    const o = LZ_ARRASTRE; LZ_ARRASTRE = null;
    const tO = P.tracks[o.ti], c = tO && tO.slots && tO.slots[o.s];
    if (!c || (o.ti === ti && o.s === s)) return;
    const g = lzSelClips();
    if (g.length > 1 && V.sel.has(c.id)) {
      if (lzMoverBloque(g, ti - o.ti, s - o.s, ev.altKey)) { V.lzSel = { ti, s }; V.lzAncla = { ti, s }; }
      return;
    }
    if (lzTipo(tO) !== lzTipo(t)) { toast(lzTipo(t) === 'audio' ? 'Ese clip es MIDI y la pista es de audio' : 'Ese clip es de audio y la pista es MIDI'); return; }
    H.push();
    lzAsegurar(t)[s] = ev.altKey ? Object.assign(JSON.parse(JSON.stringify(c)), { id: uid('c') }) : c;
    if (!ev.altKey) tO.slots[o.s] = null;
    lzSeleccionar(ti, s); renderAll();
    return;
  }
  if (!lzMuestras(t)) { toast(lzTipo(t) === 'audio' ? 'Los grupos y las Drum Aux no llevan muestras: graban lo que les llega' : 'Los audios van en las pistas de audio'); return; }
  const fs = ev.dataTransfer && ev.dataTransfer.files;
  if (fs && fs.length) {
    let k = s;
    for (const f of fs) {
      const r = await importarArchivo(f);
      if (!r) continue;
      while (k < P.lanz.escenas.length && lzAsegurar(t)[k] && k !== s) k++;
      if (k >= P.lanz.escenas.length) { toast('No caben más audios en esta columna'); break; }
      await lzPonerAudio(ti, k, r.id);
      k++;
    }
    return;
  }
  let pl = null;
  try { pl = JSON.parse(ev.dataTransfer.getData('text/plain')); } catch (e) { globalThis.calla?.(e) }
  if (!pl) return;
  if (pl.k === 'buf') await lzPonerAudio(ti, s, pl.id);
  else if (pl.k === 'file') {
    if (!FILE_BUF.has(pl.n)) toast(T('Decodificando ') + pl.n + '…');
    const r = await bufDeArchivo(pl.n);
    if (!r) { toast(T('No se pudo leer ') + pl.n); return; }
    await lzPonerAudio(ti, s, r.id);
  } else toast('Al Lanzador se sueltan audios y clips');
}

let LZ_NOMBRE_ULT = null;   // el último clic en una cabecera del lanzador, para el doble clic
function renderLanzador() {
  lzSobreBotones();
  const _n = lzNodos(), rej = _n.rej; if (!rej) return;
  if (LZ_WIN) ventanaSincronizarRaiz(LZ_WIN);
  if (!P.lanz) P.lanz = lzNuevo();
  const esc = P.lanz.escenas, nE = esc.length;
  const pistas = P.tracks;
  rej.innerHTML = '';
  /* Las pistas, un hueco que se come lo que sobra y las escenas al borde
     derecho: «a la derecha del todo», tenga el proyecto dos pistas o veinte. */
  rej.style.gridTemplateColumns = `repeat(${pistas.length}, ${LZ_COL}px) minmax(0, 1fr) ${LZ_COL + 22}px`;
  rej.style.gridTemplateRows = `28px repeat(${nE}, ${LZ_FILA}px) 30px`;
  LZ_PINTADOS = [];
  // cabeceras
  pistas.forEach((t, ti) => {
    const h = el('div', 'lzh' + (V.selTrack === ti ? ' sel' : ''));
    h.style.gridColumn = ti + 1; h.style.gridRow = 1;
    h.style.setProperty('--lzc', colPista(t.color));
    const nm = el('span', 'nm'); nm.textContent = t.name;
    h.appendChild(nm);
    h.title = t.name; h.dataset.tid = t.id;
    /* DOBLE CLIC: renombrar, contado a mano como en el mezclador (ver
       MIX_NOMBRE_ULT): el primer clic selecciona y repinta el lanzador, y el
       segundo cae en otra cabecera, así que no llega ningún `dblclick`. */
    h.onclick = ev => {
      if (ev.target.tagName === 'INPUT') return;
      const ahora = performance.now(), u = LZ_NOMBRE_ULT;
      LZ_NOMBRE_ULT = { id: t.id, t: ahora };
      if (u && u.id === t.id && ahora - u.t < 400) {
        /* El repintado que pidió el primer clic aún no ha llegado y se
           llevaría el campo: se hace ya y se coge la cabecera nueva. */
        LZ_NOMBRE_ULT = null; repintarYa();
        const nm2 = h.ownerDocument.querySelector('#lzRej .lzh[data-tid="' + t.id + '"] .nm');
        renombrarTira(nm2 || nm, t); return;
      }
      selectTrack(ti); invalidar('lanz');
    };
    h.oncontextmenu = ev => { ev.preventDefault(); if (!enSeleccionVarias(t)) selectTrack(ti); trackMenu(ev, ti); };
    rej.appendChild(h);
  });
  const he = el('div', 'lzh esc', 'Escenas'); he.style.gridColumn = pistas.length + 2; he.style.gridRow = 1;
  rej.appendChild(he);
  [1, nE + 2].forEach(f => { const r = el('div', f === 1 ? 'lzh hueco' : 'lzpie hueco'); r.style.gridColumn = pistas.length + 1; r.style.gridRow = f; rej.appendChild(r); });
  // huecos
  pistas.forEach((t, ti) => {
    const tipo = lzTipo(t);
    lzAsegurar(t);
    for (let s = 0; s < nE; s++) {
      const c = t.slots[s];
      const d = el('div', 'lzs' + (c ? ' lleno' : '') + (!tipo ? ' nada' : '')
        + (V.lzSel && V.lzSel.ti === ti && V.lzSel.s === s ? ' sel' : '') + (c && V.sel.has(c.id) ? ' clipsel' : ''));
      d.style.gridColumn = ti + 1; d.style.gridRow = s + 2;
      d.dataset.t = ti; d.dataset.s = s;
      if (c) {
        d.style.setProperty('--lzc', colClip(t, c));
        const p = el('button', 'lzp', '▶'); p.title = T('Lanzar'); p.setAttribute('aria-label', T('Lanzar') + ' · ' + c.name);
        /* Se lanza al PULSAR y se suelta al levantar el dedo (Puerta y
           Repetir); lanzar repinta el hueco, así que el soltar se escucha en
           la ventana del gesto, que puede ser la del Lanzador fuera. Con el
           teclado (un clic sin puntero) se lanza como siempre. */
        p.onpointerdown = ev => {
          if (ev.button) return;
          ev.stopPropagation(); ev.preventDefault();
          const w = ev.target.ownerDocument.defaultView, id = ev.pointerId;
          const fin = e2 => { if (e2.pointerId !== id) return; w.removeEventListener('pointerup', fin, true); w.removeEventListener('pointercancel', fin, true); lzSoltarHueco(ti, s); };
          w.addEventListener('pointerup', fin, true); w.addEventListener('pointercancel', fin, true);
          lzLanzar(ti, s, { pulsa: 1 });
        };
        p.onclick = ev => { ev.stopPropagation(); if (ev.detail === 0) lzLanzar(ti, s); };
        p.ondragstart = ev => ev.preventDefault();
        d.appendChild(p);
        { const n2 = el('span', 'lzn'); n2.textContent = c.name; d.appendChild(n2); }
        { const mk = lzMarcaLanzamiento(c); if (mk) d.appendChild(mk); }
        if (acClavesClip(c).length) {          // AUTOMATIZACIÓN DENTRO DE LOS CLIPS
          const am = el('span', 'lzmodo lzau'); am.textContent = 'A'; am.setAttribute('translate', 'no');
          am.title = T('Automatización del clip') + ': ' + acClavesClip(c).map(x => acNombre(t, x)).join(', ');
          d.appendChild(am); acPintarClip(d, t, c);
        }
        if (c.tomas && c.tomas.length > 1) { const tk = el('span', 'lzmodo lztk'); tk.textContent = ((c.toma || 0) + 1) + '/' + c.tomas.length; tk.title = T('Tomas') + ': ' + lzTomaNombre(c, c.toma || 0); tk.setAttribute('translate', 'no'); d.appendChild(tk); }
        if (LZSOB.ses.has(t.id) && LZSOB.ses.get(t.id).c === c) d.classList.add('grabando');
        const pr = el('i', 'lzpr'); d.appendChild(pr);
        d.draggable = true;
        d.ondragstart = ev => { LZ_ARRASTRE = { ti, s }; ev.dataTransfer.effectAllowed = 'copyMove'; ev.dataTransfer.setData('text/plain', '{"k":"lzclip"}'); };
        d.ondragend = () => { LZ_ARRASTRE = null; };
        d.onclick = ev => lzClic(ev, ti, s);
        d.ondblclick = () => { lzSeleccionar(ti, s); plegarDetalle(false); showDetail(tipo === 'audio' ? 'ae' : 'pr'); };
        d.oncontextmenu = ev => { ev.preventDefault(); if (V.sel.has(c.id)) V.lzSel = { ti, s }; else lzSeleccionar(ti, s); lzMenuClip(ev, ti, s); };
        LZ_PINTADOS.push({ el: d, pr, t, s, e: '' });
      } else if (tipo) {
        /* Armada, el hueco graba, como en Live: ● en vez de ■. */
        const gr = lzGrabandoEn(t, s), rec = !!(gr || lzGrabable(t));
        if (gr) d.classList.add('grabando');
        if (rec) d.classList.add('armada');
        const b = el('button', 'lzst' + (rec ? ' lzrec' : ''), rec ? '●' : '■');
        b.title = T(gr ? 'Acabar la grabación' : rec ? 'Grabar en este hueco' : 'Parar la pista'); b.setAttribute('aria-label', b.title + ' · ' + t.name);
        b.onclick = ev => { ev.stopPropagation(); if (rec) lzGrabarHueco(ti, s); else lzPararPista(ti); };
        d.appendChild(b);
        d.onclick = ev => lzClic(ev, ti, s);
        d.oncontextmenu = ev => {
          ev.preventDefault(); lzSeleccionar(ti, s); invalidar('lanz');
          const its = [];
          if (LZ_PORTA || (CLIPBOARD && CLIPBOARD.length)) its.push(['Pegar', () => lzPegar()]);
          /* Los Loop Kreaitor de la pista: el loop cae en ESTE hueco. */
          if (tipo === 'audio') (t.chain || []).filter(x => x.type === 'loopai' && x.on !== false).forEach((x, j, l) =>
            its.push([l.length > 1 ? T('Generar con Loop Kreaitor') + ' ' + (j + 1) : 'Generar con Loop Kreaitor', () => laiGenerar(x, { ti, s }), null, null, l.length > 1 ? 1 : 0]));
          if (its.length) menu(ev, its);
        };
        d.ondblclick = ev => {
          if (tipo === 'midi') lzNuevoMidi(ti, s);
          else if (lzMuestras(t)) menuMuestra(ev, id => lzPonerAudio(ti, s, id));
        };
      }
      if (tipo) {
        d.ondragover = ev => { ev.preventDefault(); d.classList.add('drop'); };
        d.ondragleave = () => d.classList.remove('drop');
        d.ondrop = ev => { ev.preventDefault(); ev.stopPropagation(); d.classList.remove('drop'); lzSoltar(ev, ti, s); };
      }
      rej.appendChild(d);
    }
    // el pie de la pista: M, S, ● y ■
    const sp = el('div', 'lzpie');
    sp.style.gridColumn = ti + 1; sp.style.gridRow = nE + 2;
    /* M y S son los de la tira y la cabecera: el mismo estado, con la
       selección múltiple, ⇧ + S exclusivo y un paso de deshacer. Van en todas
       las columnas, también en las que no llevan clips. */
    const m = el('button', 'lzst lzm' + (t.mute ? ' on' : ''), 'M'), so = el('button', 'lzst lzso' + (t.solo ? ' on' : ''), 'S');
    m.title = T('Silenciar'); so.title = T('Solo') + ' · ' + T(SOLO_EXCL_AYUDA);
    [[m, 'Silenciar', t.mute], [so, 'Solo', t.solo]].forEach(([b, n, v]) => {
      b.setAttribute('translate', 'no');
      b.setAttribute('aria-label', T(n) + ' · ' + t.name); b.setAttribute('aria-pressed', v ? 'true' : 'false');
    });
    const conmutar = campo => { H.push(); t[campo] = !t[campo]; multiConmutar(t, campo, t[campo]); E.applyMix(); renderAll(); };
    m.onclick = () => conmutar('mute');
    so.onclick = ev => { if (ev.shiftKey) soloExclusivo(t); else conmutar('solo'); };
    sp.append(m, so);
    if (tipo) {
      const a = el('button', 'lzst lzarm' + (t.arm ? ' on' : ''), '●');
      a.title = T(t.type === 'group' ? 'Armar: graba en clips lo que llega al grupo' : 'Armar para grabar');
      a.setAttribute('aria-label', a.title + ' · ' + t.name); a.setAttribute('aria-pressed', t.arm ? 'true' : 'false');
      a.onclick = () => conmutarArmado(t);
      const b = el('button', 'lzst', '■'); b.title = T('Parar la pista'); b.setAttribute('aria-label', T('Parar la pista') + ' · ' + t.name);
      b.onclick = () => lzPararPista(ti);
      sp.append(a, b);
    }
    rej.appendChild(sp);
  });
  /* La caja del Launchpad: las ocho pistas por ocho escenas que tiene en la
     rejilla (ver LAUNCHPAD). */
  if (LP.m) {
    const k = el('div', 'lpcaja'); k.title = LP.m.nom;
    k.style.gridColumn = (LP.c0 + 1) + ' / span ' + Math.max(1, Math.min(8, pistas.length - LP.c0));
    k.style.gridRow = (LP.s0 + 2) + ' / span ' + Math.max(1, Math.min(8, nE - LP.s0));
    rej.appendChild(k);
  }
  /* Y la del Push: sus ocho pistas por ocho escenas (ver PUSH). */
  if (pushActivo() && PUSH.c0 < pistas.length) {
    const k = el('div', 'lpcaja pushcaja'); k.title = PUSH.nombre;
    k.style.gridColumn = (PUSH.c0 + 1) + ' / span ' + Math.max(1, Math.min(8, pistas.length - PUSH.c0));
    k.style.gridRow = (PUSH.s0 + 2) + ' / span ' + Math.max(1, Math.min(8, nE - PUSH.s0));
    rej.appendChild(k);
  }
  // las escenas, a la derecha
  esc.forEach((e, i) => {
    const d = el('div', 'lzesc');
    d.style.gridColumn = pistas.length + 2; d.style.gridRow = i + 2;
    const b = el('button', 'lzp', '▶'); b.title = T('Lanzar la escena'); b.setAttribute('aria-label', T('Lanzar la escena') + ' ' + e.name);
    b.onclick = () => lzLanzarEscena(i);
    const nm = el('span', 'lzn'); nm.textContent = e.name;
    nm.ondblclick = () => renombrarTira(nm, e);
    d.append(b, nm);
    if (lzSgEscena(e)) {           // ACCIONES DE SEGUIMIENTO
      const mk = el('span', 'lzmodo lzsgm'); mk.textContent = '↪'; mk.setAttribute('translate', 'no');
      mk.title = T('Acción de seguimiento') + ': ' + lzSgResumen(lzSgEscena(e));
      d.appendChild(mk);
    }
    d.appendChild(lzCampoTempo(i));
    d.oncontextmenu = ev => { ev.preventDefault(); lzMenuEscena(ev, i, nm); };
    rej.appendChild(d);
  });
  const pt = el('div', 'lzpie esc');
  pt.style.gridColumn = pistas.length + 2; pt.style.gridRow = nE + 2;
  const bt = el('button', 'lzst todo', '■ Parar todo'); bt.onclick = lzPararTodo;
  pt.appendChild(bt);
  rej.appendChild(pt);
  // la barra
  const sel = _n.cuant;
  if (sel && !sel.options.length) LZ_CUANT.forEach(([k, n]) => { const o = el('option', '', n); o.value = k; sel.appendChild(o); });
  /* Los rótulos, en cada repintado: el desplegable se llena una vez y el
     idioma puede cambiar después. */
  if (sel) [...sel.options].forEach((op, i) => { const t2 = T(LZ_CUANT[i][1]); if (op.textContent !== t2) op.textContent = t2; });
  if (sel && sel.value !== P.lanz.cuant) sel.value = P.lanz.cuant;
  LZ_VER = -1;
  lzPintar();
}
/* En cada fotograma, con la vista delante: el estado de cada hueco y su
   progreso, y si VOLVER AL ARREGLO tiene algo que hacer. */
let LZ_VER_ARR = -1, LZ_FIRMA_ARR = '';
function lzPintar() {
  lzSobreBotones();
  if (!E) return;
  /* En el ARREGLO, los clips de las pistas que suenan desde el Lanzador se
     apagan: es lo que dice que no suenan. Los carriles se repintan sólo si
     cambia QUÉ pistas son del Lanzador —no a cada lanzamiento, ni al
     arrancar: repintarlos rehace los carriles de automatización, y la
     grabación de automatización dibuja en el que hay—. */
  if (LZ_VER_ARR !== E.lzVer) {
    LZ_VER_ARR = E.lzVer;
    const f = [...E.lz].filter(([, st]) => st.enLanz).map(([id]) => id).join(',');
    if (f !== LZ_FIRMA_ARR) { LZ_FIRMA_ARR = f; invalidar('lanes'); }
  }
  if (V.view !== 'ses' && !lanzadorFuera()) return;   // fuera de casa se ve siempre
  const vivo = E.playing;
  LZ_PINTADOS.forEach(x => {
    const st = vivo ? E.lzEstadoHueco(x.t, x.s) : null;
    const e = st ? st.e + (st.para ? ' para' : '') : '';
    if (e !== x.e) {
      x.el.classList.toggle('suena', !!st && st.e === 'suena');
      x.el.classList.toggle('cola', !!st && st.e === 'cola');
      x.el.classList.toggle('para', !!st && !!st.para);
      x.e = e;
    }
    const f = st && st.e === 'suena' ? st.f : 0;
    const tr = 'scaleX(' + f.toFixed(4) + ')';
    if (x.pr.style.transform !== tr) x.pr.style.transform = tr;
  });
  if (LZ_VER !== E.lzVer) {
    LZ_VER = E.lzVer;
    const b = lzNodos().volver; if (b) b.classList.toggle('on', lzHayLanzador());
  }
}
/* Lo llaman `tick()` y el bucle de la ventana del Lanzador: con cerrojo por
   fotograma, para que los dos en el mismo cuadro no lo hagan dos veces. */
let LZ_FRAME = 0;
function lzPintarUnaVez() {
  const t = performance.now();
  if (t - LZ_FRAME < 6) return;
  LZ_FRAME = t;
  lzPintar();
}
})(); // ── fin de los nombres propios
