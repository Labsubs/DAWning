/* ============================================================================
   EL MENÚ IN · en acordeón, bajo su botón
   Lo pidió Lord Labsubs el 1-nov-2026: con una interfaz de dieciséis canales
   el menú no cabía, se iba a la esquina de arriba y tapaba la pista. Ahora se
   despliega bajo el botón IN de la tira, y Interfaz y Canal son dos secciones
   de acordeón (como el menú MIDI): sólo una abierta, y cada cabecera dice lo
   que hay elegido. Abre por Canal si la interfaz ya está abierta, y por
   Interfaz si no; elegir una interfaz vuelve a abrir el menú por Canal. Si aun
   así no cabe, el menú tiene su propio desplazamiento (`menuDesplegado`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { menuEntrada, inReabrir, inAcordeonPoner, itemsEntrada, inMedHtml, elegirCanal, detectarInterfaces, armarTodas, desarmarTodas, conmutarArmado });
Object.defineProperties(globalThis, { IN_ACORDEON: { get: () => IN_ACORDEON, set: v => { IN_ACORDEON = v; }, enumerable: true, configurable: true }, INMED_VIVO: { get: () => INMED_VIVO, set: v => { INMED_VIVO = v; }, enumerable: true, configurable: true } });
let IN_ACORDEON = 'canal';
function inBoton(t) { return document.querySelector('.strip .io button[data-in="' + t.id + '"]'); }
function menuEntrada(t, btn) {
  const io = t.input || { dev: '' };
  IN_ACORDEON = INPUTS.get(io.dev || 'default') ? 'canal' : 'interfaz';
  /* el clic selecciona la pista y eso repinta el mezclador: el botón pulsado ya
     no está en la página y medirlo daba cero (el menú salía en la esquina) */
  menuDesplegado(btn.isConnected ? btn : inBoton(t) || btn, itemsEntrada(t));
}
function inReabrir(t, id) {
  IN_ACORDEON = id;
  const b = inBoton(t);
  if (b) menuDesplegado(b, itemsEntrada(t));
}
function inAcordeonPoner(t, id) {
  const conTeclado = TECLA_T > PUNTERO_T;
  IN_ACORDEON = IN_ACORDEON === id ? null : id;
  const b = inBoton(t);
  if (!b) { cerrarMenus(); return; }
  menuDesplegado(b, itemsEntrada(t));
  if (conTeclado) {
    const h = ctxDe(docDe(b)).querySelector('[data-ac="' + id + '"]');
    if (h) h.focus({ preventScroll: true });
  }
}
/* Como menuBajoBoton, pero siempre DEBAJO del botón: si no cabe hasta el borde
   de la ventana, se desplaza por dentro en vez de subir a taparlo. */
function menuDesplegado(btn, items) {
  menuBajoBoton(btn, items);
  const doc = docDe(btn), win = doc.defaultView || window, m = ctxDe(doc);
  const r = btn.getBoundingClientRect(), top = r.bottom + 2;
  m.classList.add('desplegado');
  m.style.top = top + 'px';
  m.style.maxHeight = Math.max(160, win.innerHeight - top - 8) + 'px';
}
function itemsEntrada(t) {
  const io = t.input || (t.input = { dev: '', ch: 0, stereo: false, mon: false });
  const inp = INPUTS.get(io.dev || 'default');
  // `med`: el mini medidor de la fila (inMedHtml), que va delante para flotar a la derecha
  const opcion = (txt, si, fn, med) => [(med || '') + dauxHtml(txt) + (si ? '  ✓' : ''), fn, null, null, 1];
  const it = [];
  const seccion = (id, rotulo, resumen, filas) => {
    const abierta = IN_ACORDEON === id;
    it.push([dauxHtml(T(rotulo)) + (resumen ? ' <span class="acres">· ' + dauxHtml(resumen) + '</span>' : ''),
      () => inAcordeonPoner(t, id), null, null, 1, { id, abierta }]);
    if (abierta) filas();
  };
  // elegir interfaz vuelve a abrir el menú por Canal
  const elige = k => elegirInterfaz(t, k).then(() => inReabrir(t, 'canal'));
  const nomInterfaz = io.dev ? (inp ? inp.label : '') : entradaDefectoRotulo();
  seccion('interfaz', 'Interfaz', nomInterfaz, () => {
    it.push(opcion(entradaDefectoRotulo(), !io.dev, () => elige(''), inMedHtml('default', -1, 1)));
    if (!ENV.secure || DEVLIST.anonimos) it.push('El navegador no deja ver tus interfaces · Audio ▸ Diagnóstico de entradas…');
    else DEVLIST.in.filter(d => !caTapa(d.label)).forEach(d => it.push(opcion(d.label || T('Entrada') + ' ' + d.deviceId.slice(0, 6),
      io.dev === d.deviceId, () => elige(d.deviceId), inMedHtml(d.deviceId, -1, 1))));
    caItemsInterfaz(it, io.dev, elige, opcion);
  });
  it.push('-');
  const og = inp ? obGrupoDe(inp, io) : null;
  const nomCanal = !inp ? '' : og ? og.nom
    : io.stereo ? T('Estéreo') + ' ' + (io.ch + 1) + '/' + (io.ch + 2) : T('Canal') + ' ' + (io.ch + 1);
  seccion('canal', 'Canal', nomCanal, () => {
    if (!inp) it.push(['Abrir la interfaz', () => elige(io.dev || '')]);
    else if (obMaquina(inp.label)) obItemsCanal(it, t, io, inp, opcion);
    else {
      for (let i = 0; i < inp.chCount; i++)
        it.push(opcion(T('Canal') + ' ' + (i + 1), io.ch === i && !io.stereo, () => elegirCanal(t, i, false), inMedHtml(inp.id, i, 1)));
      for (let i = 0; i + 1 < inp.chCount; i += 2)
        it.push(opcion(T('Estéreo') + ' ' + (i + 1) + '/' + (i + 2), io.ch === i && io.stereo, () => elegirCanal(t, i, true), inMedHtml(inp.id, i, 2)));
      if (inp.chMax > inp.chCount)
        it.push(dauxHtml(inp.label) + ': ' + T('la interfaz declara') + ' ' + inp.chMax + '; ' + T('el navegador solo concedió') + ' ' + inp.chCount);
    }
  });
  if (ENV.chromium && TOPE_NAV.sin3 >= 2 && !TOPE_NAV.con3 && !(inp && inp.ca)) it.push('Chrome limita la entrada a dos canales · Audio ▸ Diagnóstico de entradas…');
  it.push('-', ['Detectar interfaces…', detectarInterfaces]);
  setTimeout(inMedArrancar, 0);      // el menú se pinta justo después de volver de aquí
  return it;
}
/* ============================================================================
   EL MENÚ IN · LOS MINI MEDIDORES
   Lo pidió Lord Labsubs el 6-dic-2026: al desplegar la lista de entradas, ver
   por cuáles entra señal. Cada fila de Canal lleva una barra por canal (dos en
   un par estéreo), y cada interfaz ABIERTA de la sección Interfaz, una barra
   con el mayor de todos sus canales; una interfaz cerrada no lleva medidor,
   porque abrirla para medir pediría permiso o cambiaría el aparato.
   Un analizador por canal, colgado del ChannelSplitter de la interfaz, sólo
   mientras el menú está abierto: al cerrarse se desenganchan todos. Cuelgan de
   una ganancia a cero hasta la salida, para que también corran en el motor
   nativo, que sólo procesa lo que llega a la salida. El bucle corre en el rAF
   de la ventana del menú (el mezclador puede estar en la suya), con la misma
   escala que los medidores del mezclador (`meterNorm`), y escribe sólo si
   cambia, con `scaleX` desde la derecha.
   ========================================================================== */
const INMED_FFT = 1024, INMED_CAIDA = 30;   // dB por segundo
let INMED_VIVO = false;
/* `ch` = -1: la interfaz entera (el mayor de sus canales) en una barra. */
function inMedHtml(key, ch, n) {
  if (!INPUTS.has(key)) return '';
  return '<span class="inmed" aria-hidden="true" data-k="' + dauxHtml(key) + '" data-ch="' + ch + '">'
    + '<b><i></i></b>'.repeat(n) + '</span>';
}
function inMedAn(o, i) {
  if (!ctx || !o || !o.split || i < 0 || i >= o.chCount) return null;
  const m = o._med || (o._med = []);
  if (!m[i]) {
    try {
      if (!o._medMuda) { o._medMuda = ctx.createGain(); o._medMuda.gain.value = 0; o._medMuda.connect(ctx.destination); }
      const a = ctx.createAnalyser(); a.fftSize = INMED_FFT; a.smoothingTimeConstant = 0;
      o.split.connect(a, i); a.connect(o._medMuda);
      m[i] = { a, buf: new Float32Array(INMED_FFT), db: MTR_BOT, f: -1 };
    } catch (e) { return null; }
  }
  return m[i];
}
function inMedSoltar() {
  INPUTS.forEach(o => {
    (o._med || []).forEach((x, i) => { if (x) { try { o.split.disconnect(x.a, i); } catch (e) { globalThis.calla?.(e) } try { x.a.disconnect(); } catch (e) { globalThis.calla?.(e) } } });
    if (o._medMuda) try { o._medMuda.disconnect(); } catch (e) { globalThis.calla?.(e) }
    o._med = null; o._medMuda = null;
  });
}
function inMedArrancar() {
  if (INMED_VIVO) return;
  INMED_VIVO = true;
  let ult = 0, fot = 0;
  const paso = () => {
    const spans = [];
    docsTodos().forEach(d => {
      const m = d && d.getElementById('ctx');
      if (m && m.classList.contains('on')) spans.push(...m.querySelectorAll('.inmed'));
    });
    if (!spans.length) { INMED_VIVO = false; inMedSoltar(); return; }
    const ahora = performance.now(), dt = ult ? Math.min(0.5, (ahora - ult) / 1000) : 1 / 60;
    ult = ahora; fot++;
    // un canal se lee una vez por fotograma aunque salga en dos filas
    const leer = (o, i) => {
      const x = inMedAn(o, i); if (!x) return MTR_BOT;
      if (x.f === fot) return x.db;
      x.a.getFloatTimeDomainData(x.buf);
      let p = 0; for (let k = 0; k < x.buf.length; k++) { const v = Math.abs(x.buf[k]); if (v > p) p = v; }
      const db = gainToDb(p);
      x.db = db > x.db ? db : Math.max(MTR_BOT, x.db - INMED_CAIDA * dt);
      x.f = fot;
      return x.db;
    };
    spans.forEach(sp => {
      const o = INPUTS.get(sp.dataset.k), ch = +sp.dataset.ch, bs = sp.children;
      for (let j = 0; j < bs.length; j++) {
        let db = MTR_BOT;
        if (o && ch < 0) for (let i = 0; i < o.chCount; i++) db = Math.max(db, leer(o, i));
        else if (o) db = leer(o, ch + j);
        const tapa = bs[j].firstChild, tx = 'scaleX(' + (1 - meterNorm(db)).toFixed(3) + ')';
        if (tapa && tapa._tx !== tx) { tapa._tx = tx; tapa.style.transform = tx; }
      }
    });
    const win = spans[0].ownerDocument.defaultView || window;
    win.requestAnimationFrame(paso);
  };
  paso();
}
/* Otra interfaz empieza en su primer canal; la misma sólo se abre. */
async function elegirInterfaz(t, dev) {
  const io = t.input;
  if ((io.dev || '') !== dev) { H.push(); io.dev = dev; io.ch = 0; io.stereo = false; }
  try { await openInput(dev); } catch (e) { toast(e.message, 6000); }
  applyMonitoring(); renderMixer();
}
function elegirCanal(t, ch, estereo) {
  H.push(); t.input.ch = ch; t.input.stereo = estereo;
  applyMonitoring(); renderMixer();
}

/* ---------- los tres del menú Audio que eran botones de la pestaña ---------- */
async function detectarInterfaces() {
  caArrancar(); caPedirLista();       // ENTRADAS DE DAWNING.APP
  try {
    await unlockDevices();
    await openInput('');            // abre la predeterminada para saber sus canales
    applyMonitoring(); renderMixer();
    const n = DEVLIST.in.length;
    toast(T('{n} entrada(s) detectada(s)').replace('{n}', n) + (INPUTS.size ? ' · ' + T('predeterminada: {n} canales').replace('{n}', [...INPUTS.values()][0].chCount) : ''), 5000);
  } catch (e) {
    toast(ENV.file
      ? 'Chrome bloquea el micrófono en file://. Sirve el archivo desde localhost.'
      : (e.name === 'NotAllowedError' ? 'Permiso denegado. Revisa el candado de la barra de direcciones.' : e.message), 7000);
  }
}
function armarTodas() { P.tracks.forEach(t => { if (t.type === 'audio') t.arm = true; }); renderHeads(); renderMixer(); invalidar('lanz'); }
function desarmarTodas() { P.tracks.forEach(t => t.arm = false); renderHeads(); renderMixer(); invalidar('lanz'); }
/* El ● de una pista, se pulse donde se pulse —cabecera del arreglo, tira del
   mezclador o pie de su columna en el Lanzador—: el mismo estado (`t.arm`),
   con la selección múltiple, y repinta los tres sitios, que el Lanzador puede
   estar en su ventana aparte con el arreglo delante. No entra en el historial. */
function conmutarArmado(t) {
  t.arm = !t.arm; multiConmutar(t, 'arm', t.arm);
  renderHeads(); renderMixer(); invalidar('lanz');
}

})(); // ── fin de los nombres propios
