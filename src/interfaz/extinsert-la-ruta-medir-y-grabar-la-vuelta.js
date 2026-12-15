/* ============================================================================
   EXTINSERT · la ruta, medir y grabar la vuelta
   LA RUTA (`extConectar`, colgada de `E.onRebuild` junto a la
   monitorización): cada vez que el grafo se rehace, el ENVÍO —la segunda
   salida del worklet— va por un divisor a los canales de `E.outBus` que diga
   SALIDA, y la VUELTA sale de la entrada abierta por `tapInput`, la misma
   toma que usa una pista para escuchar su entrada. Sólo si están las dos, el
   worklet mezcla lo que vuelve (`vivo`). Una interfaz no se abre sola —pediría
   el micrófono sin que nadie lo haya pedido—: se abre desde el menú de
   ENTRADA. Las salidas entran en la cuenta de `cvUsados`, que es la de toda la
   interfaz: el menú enseña quién usa cada canal y, al elegir uno ocupado,
   deja rechazar o reasignar, salvo los del máster y la escucha previa.
   MEDIR (`extMedir`): un barrido exponencial de medio segundo, de 20 Hz a
   20 kHz a −12 dBFS, sale por el envío; lo que vuelve en segundo y medio se
   deconvoluciona (`extDeconv`, en frecuencia, regularizado) y la primera
   llegada fuerte —la primera muestra que pasa de la mitad del pico, afinada
   con una parábola— es la ida y vuelta; su signo, la polaridad. Con una
   confianza —el pico contra el valor eficaz del resto— de `EXT_CONF` o más,
   se escribe en un paso de deshacer: la ida y vuelta, AJUSTE a cero y la
   POLARIDAD que la corrige. `EXT_MEDIDA` recuerda qué se ha medido en esta
   sesión: la latencia cambia con el búfer y con la interfaz.
   GRABAR VUELTA (`extGrabar`): pide la ruta entera y la latencia medida en
   esta sesión. Reproduce el bucle —si está puesto— o la canción entera, más
   `EXT_COLA` segundos, con el bucle apagado, y el worklet graba lo que vuelve
   colocado en la canción. Al acabar: un audio nuevo del proyecto, GRABADA,
   todo en un paso de deshacer; se para y deja el cabezal y el bucle como
   estaban. Parar antes, o rehacer el grafo, la cancela.
   CAPTURAR IR: en su banner, EXTINSERT · capturar una IR, detrás del inglés.
   EL VISOR: el nivel del ENVÍO y el de la VUELTA tal como llega, con su
   caída, y debajo qué está haciendo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { extTodos, extDueno, extCanalesSalida, extConectar, extLatCambia, extLlega, extMenuSalida, extAsignarSalida, extMenuEntrada, extElegirCanal, extBarrido, extDeconv, extMedir, extMedido, extGrabar, extGrabFin, extBorrar, extSinVuelta, extAvisoExport, extRuta, extLectura, extPanelMedir, extPanelVuelta, extDibujar });
Object.defineProperties(globalThis, { EXT_NUM: { get: () => EXT_NUM, enumerable: true, configurable: true }, EXT_CONF: { get: () => EXT_CONF, enumerable: true, configurable: true }, EXT_COLA: { get: () => EXT_COLA, enumerable: true, configurable: true }, EXT_MEDIDA: { get: () => EXT_MEDIDA, enumerable: true, configurable: true }, EXT_GRAB: { get: () => EXT_GRAB, set: v => { EXT_GRAB = v; }, enumerable: true, configurable: true }, extMuestras: { get: () => extMuestras, enumerable: true, configurable: true }, extLimpio: { get: () => extLimpio, enumerable: true, configurable: true } });
const EXT_NUM = ['env', 'vue', 'mez', 'fase', 'aj', 'modo', 'lms', 'salSt'];
const EXT_CONF = 12, EXT_COLA = 2;
const EXT_MEDIDA = new Map();          // dev.id → lo medido en esta sesión
const EXT_CONEX = [];                  // cómo soltar lo que cableó `extConectar`
let EXT_TOPE = 0, EXT_GRAB = null, EXT_REHACER = null;
const extMuestras = v => { const n = Math.round(+v || 0); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + ' ' + T('muestras'); };
/* Todos los ExtInsert del proyecto, con el nombre de su canal. */
function extTodos() {
  const r = [];
  const ver = (t, nom) => devsDe(t, 'audio').forEach(d => { if (d.type === 'extinsert') r.push({ d, t, nom }); });
  ((typeof P !== 'undefined' && P && P.tracks) || []).forEach(t => ver(t, t.name));
  ((typeof P !== 'undefined' && P && P.returns) || []).forEach(t => ver(t, t.name));
  if (typeof P !== 'undefined' && P) ver(P.master, T('Máster'));
  return r;
}
function extDueno(dev) { const x = extTodos().find(o => o.d === dev); return x ? x.nom : 'ExtInsert'; }
/* Los canales de la interfaz por los que sale el envío de uno, de 1 en adelante. */
function extCanalesSalida(d) {
  const c = Math.round(+d.params.sal || 0);
  return c > 0 ? (+d.params.salSt > 0.5 ? [c, c + 1] : [c]) : [];
}
function extConectar() {
  EXT_CONEX.splice(0).forEach(f => { try { f(); } catch (e) { globalThis.calla?.(e) } });
  if (typeof E === 'undefined' || !E || E.offline || !E.ctx) return;
  EXT_TOPE = E.pdc ? E.pdc.tope : 0;
  if (EXT_GRAB && manejadorDe(EXT_GRAB.dev) !== EXT_GRAB.h)
    extGrabFin(EXT_GRAB.h, null, T('Se ha rehecho el grafo: la grabación de la vuelta se corta'));
  extTodos().forEach(({ d }) => {
    const h = manejadorDe(d); if (!h || !h.node) return;
    const ruta = { sal: false, ent: false, abierta: false };
    const sal = Math.round(+d.params.sal || 0), st = +d.params.salSt > 0.5;
    if (sal > 0 && E.outBus && sal + (st ? 1 : 0) <= E.nOut) {
      const sp = E.ctx.createChannelSplitter(2);
      h.node.connect(sp, 1);
      sp.connect(E.outBus, 0, sal - 1);
      if (st) sp.connect(E.outBus, 1, sal);
      EXT_CONEX.push(() => { try { h.node.disconnect(sp, 1); } catch (e) { globalThis.calla?.(e) } try { sp.disconnect(); } catch (e) { globalThis.calla?.(e) } });
      ruta.sal = true;
    }
    const ch = Math.round(+d.params.entCh);
    const inp = ch >= 0 && typeof INPUTS !== 'undefined' ? INPUTS.get(d.params.ent || 'default') : null;
    if (inp) {
      ruta.abierta = true;
      if (ch < inp.chCount) {
        const tap = tapInput(inp, ch, +d.params.entSt > 0.5);
        tap.node.connect(h.node, 0, 1);
        EXT_CONEX.push(tap.cleanup);
        ruta.ent = true;
      }
    }
    h.ruta = ruta;
    h.node.port.postMessage({ t: 'vivo', v: ruta.sal && ruta.ent ? 1 : 0 });
  });
}
/* La latencia ha cambiado: si se pasa de lo que dan los retardos que se
   montaron —o el dispositivo nació sin latencia y su vía seca no lleva
   retardo—, el grafo se rehace; si no, basta la PDC viva (`latK`). */
function extLatCambia(dev) {
  const h = manejadorDe(dev);
  if (!h || typeof E === 'undefined' || !E || E.offline) return;
  const n = latDev(dev, E.ctx.sampleRate);
  if ((n > 0 && !h.lat0) || n > EXT_TOPE) {
    clearTimeout(EXT_REHACER);
    EXT_REHACER = setTimeout(() => { EXT_REHACER = null; if (!EXT_GRAB) E.rebuild(); }, 300);
  }
}
function extLlega(h, d) {
  if (!d) return;
  if (d.length === 4 && d.t === undefined) {
    const n = h.niv;
    n.e = Math.max(n.e, d[0]); n.v = Math.max(n.v, d[1]); n.prog = d[2]; n.med = d[3]; n.t = performance.now();
    return;
  }
  if (d.t === 'med' && d.r) extMedido(h, d.r, d.cortes || 0, d.r2);
  else if (d.t === 'grab') { if (d.cancel) extGrabFin(h, null); else if (d.L) extGrabFin(h, d); }
}

/* ---------- la salida y la entrada ---------- */
const extLimpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function extMenuSalida(e, dev) {
  const us = cvUsados({ dev, id: 'ext' }), n = cvCanales();
  const sal = Math.round(+dev.params.sal || 0), st = +dev.params.salSt > 0.5;
  const quien = (...cs) => { const u = cs.map(c => us.get(c)).find(Boolean); return u ? ' · ' + extLimpio(u.quien) : ''; };
  const it = [[(sal === 0 ? '● ' : '   ') + T('Sin salida'), () => extAsignarSalida(dev, 0, false), null, null, 1], 'Mono'];
  for (let c = 1; c <= n; c++)
    it.push([(sal === c && !st ? '● ' : '   ') + T('Salida') + ' ' + c + quien(c), () => extAsignarSalida(dev, c, false), null, null, 1]);
  it.push('Estéreo');
  for (let c = 1; c + 1 <= n; c += 2)
    it.push([(sal === c && st ? '● ' : '   ') + T('Salidas') + ' ' + c + '/' + (c + 1) + quien(c, c + 1), () => extAsignarSalida(dev, c, true), null, null, 1]);
  if (n <= 2) it.push('La salida de audio tiene dos canales: los usa el máster');
  menu(e, it);
}
function extAsignarSalida(dev, c, st) {
  const poner = () => {
    H.push();
    dev.params.sal = c; dev.params.salSt = st ? 1 : 0;
    const h = manejadorDe(dev); if (h) h.set('salSt', dev.params.salSt);
    extConectar(); renderChain();
  };
  if (!c) { poner(); return; }
  const us = cvUsados({ dev, id: 'ext' });
  const ocup = (st ? [c, c + 1] : [c]).map(x => us.get(x)).filter(Boolean);
  if (!ocup.length) { poner(); return; }
  const fija = ocup.find(u => u.fija), u = fija || ocup[0];
  const rot = st ? c + '/' + (c + 1) : String(c);
  const cuerpo = `<p>${T('La salida {n} ya la usa').replace('{n}', '<b>' + rot + '</b>')} <b>${extLimpio(u.quien)}</b>.</p>`
    + (fija ? `<p>${T('Para liberarla, cambia el par en Audio ▸ Salidas y escucha…')}</p>`
      : `<p>${T('Reasignar se la quita y la deja aquí.')}</p>`);
  const bot = [[T('Rechazar'), () => closeModal()]];
  if (!fija) bot.push([T('Reasignar'), () => {
    closeModal();
    H.push();
    let rehacer = false;
    ocup.forEach(o => {
      if (o.tipo === 'cv') {
        o.dev.params['c_' + o.id] = 0;
        const ho = E.nodes.get(o.t.id); if (ho && ho.inst && ho.inst._cv) ho.inst.set('c_' + o.id, 0);
      } else if (o.tipo === 'pista') { o.t.out = null; rehacer = true; }
      else if (o.tipo === 'ext') o.dev.params.sal = 0;
    });
    dev.params.sal = c; dev.params.salSt = st ? 1 : 0;
    const h = manejadorDe(dev); if (h) h.set('salSt', dev.params.salSt);
    if (rehacer) E.rebuild(); else extConectar();
    renderAll();
    toast(T('Salida {n}: {x}').replace('{n}', rot).replace('{x}', 'ExtInsert'));
  }, true]);
  modal(T('Salida {n} ocupada').replace('{n}', rot), cuerpo, bot);
}
function extMenuEntrada(e, dev) {
  const io = dev.params, key = io.ent || 'default', inp = typeof INPUTS !== 'undefined' ? INPUTS.get(key) : null;
  const ch = Math.round(+io.entCh), st = +io.entSt > 0.5;
  const op = (txt, si, fn) => [extLimpio(txt) + (si ? '  ✓' : ''), fn, null, null, 1];
  /* Quién más escucha cada canal: las pistas armadas y los otros ExtInsert. */
  const usa = new Map();
  const marca = (c, q) => { if (!usa.has(c)) usa.set(c, q); };
  P.tracks.forEach(t => { if (t.type === 'audio' && t.arm && t.input && (t.input.dev || 'default') === key) {
    const c0 = t.input.ch | 0; marca(c0, t.name); if (t.input.stereo) marca(c0 + 1, t.name); } });
  extTodos().forEach(({ d, nom }) => { if (d === dev || (d.params.ent || 'default') !== key) return;
    const c0 = Math.round(+d.params.entCh); if (c0 < 0) return; marca(c0, 'ExtInsert «' + nom + '»'); if (+d.params.entSt > 0.5) marca(c0 + 1, 'ExtInsert «' + nom + '»'); });
  const de = (...cs) => { const q = cs.map(c => usa.get(c)).find(Boolean); return q ? ' · ' + q : ''; };
  const it = [[(ch < 0 ? '● ' : '   ') + T('Sin entrada'), () => extElegirCanal(dev, -1, false), null, null, 1], 'Interfaz',
    op(entradaDefectoRotulo(), !io.ent, () => extElegirInterfaz(dev, ''))];
  if (!ENV.secure || DEVLIST.anonimos) it.push('El navegador no deja ver tus interfaces · Audio ▸ Diagnóstico de entradas…');
  else DEVLIST.in.filter(d => !caTapa(d.label)).forEach(d => it.push(op(d.label || T('Entrada') + ' ' + d.deviceId.slice(0, 6), io.ent === d.deviceId, () => extElegirInterfaz(dev, d.deviceId))));
  caItemsInterfaz(it, io.ent, k => extElegirInterfaz(dev, k), op);
  it.push('-', 'Canal');
  if (!inp) it.push(['Abrir la interfaz', () => extElegirInterfaz(dev, io.ent || '')]);
  else {
    for (let c = 0; c < inp.chCount; c++) it.push(op(T('Canal') + ' ' + (c + 1) + de(c), ch === c && !st, () => extElegirCanal(dev, c, false)));
    for (let c = 0; c + 1 < inp.chCount; c += 2) it.push(op(T('Estéreo') + ' ' + (c + 1) + '/' + (c + 2) + de(c, c + 1), ch === c && st, () => extElegirCanal(dev, c, true)));
  }
  if (ENV.chromium && TOPE_NAV.sin3 >= 2 && !TOPE_NAV.con3) it.push('Chrome limita la entrada a dos canales · Audio ▸ Diagnóstico de entradas…');
  it.push('-', ['Detectar interfaces…', detectarInterfaces]);
  menu(e, it);
}
/* Otra interfaz empieza en su primer canal; la misma sólo se abre. */
async function extElegirInterfaz(dev, id) {
  if ((dev.params.ent || '') !== id || Math.round(+dev.params.entCh) < 0) {
    H.push(); dev.params.ent = id; dev.params.entCh = 0; dev.params.entSt = 0;
  }
  try { await openInput(id); } catch (e) { toast(e.message, 6000); }
  extConectar(); renderChain();
}
function extElegirCanal(dev, c, st) {
  H.push(); dev.params.entCh = c; dev.params.entSt = st ? 1 : 0;
  extConectar(); renderChain();
}

/* ---------- MEDIR ---------- */
function extBarrido(sr) {
  const dur = 0.5, n = Math.round(dur * sr), f1 = 20, f2 = Math.min(20000, 0.45 * sr);
  const Lg = Math.log(f2 / f1), K = dur * 2 * Math.PI * f1 / Lg, nf = Math.round(0.005 * sr);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fa = Math.min(1, i / nf, (n - 1 - i) / nf);
    x[i] = 0.25 * fa * Math.sin(K * (Math.exp(i / sr * Lg / dur) - 1));
  }
  return x;
}
/* La respuesta del camino: lo que vuelve entre el barrido, en frecuencia y
   regularizado a −40 dB del pico del barrido para no dividir por casi cero
   por encima de 20 kHz. De ella, la primera llegada fuerte. */
function extDeconv(x, r, sr) {
  let N = 1; while (N < x.length + r.length) N <<= 1;
  const xr = new Float64Array(N), xi = new Float64Array(N), yr = new Float64Array(N), yi = new Float64Array(N);
  xr.set(x); yr.set(r);
  fft(xr, xi, false); fft(yr, yi, false);
  let mx = 0; for (let k = 0; k < N; k++) mx = Math.max(mx, xr[k] * xr[k] + xi[k] * xi[k]);
  const eps = 1e-4 * mx;
  for (let k = 0; k < N; k++) {
    const d = xr[k] * xr[k] + xi[k] * xi[k] + eps;
    const ar = (yr[k] * xr[k] + yi[k] * xi[k]) / d, ai = (yi[k] * xr[k] - yr[k] * xi[k]) / d;
    yr[k] = ar; yi[k] = ai;
  }
  fft(yr, yi, true);
  const M = Math.min(N - 2, Math.round(sr) + 2);
  let pv = 0; for (let t = 0; t < M; t++) pv = Math.max(pv, Math.abs(yr[t]));
  if (!(pv > 0)) return null;
  let j = 0; while (j < M && Math.abs(yr[j]) < 0.5 * pv) j++;
  for (let t = j + 1; t < Math.min(M, j + 8); t++) if (Math.abs(yr[t]) > Math.abs(yr[j])) j = t;
  const sg = yr[j] < 0 ? -1 : 1;
  const a = sg * (j > 0 ? yr[j - 1] : 0), b = sg * yr[j], c = sg * yr[j + 1], q = a - 2 * b + c;
  const lag = j + (q < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / q)) : 0);
  let e = 0, ne = 0;
  for (let t = 0; t < M; t++) if (Math.abs(t - j) > 64) { e += yr[t] * yr[t]; ne++; }
  return { lag, sg, pico: yr[j], conf: Math.abs(yr[j]) / Math.sqrt(e / Math.max(1, ne) + 1e-30) };
}
function extMedir(dev) {
  const h = manejadorDe(dev);
  if (!h) { toast(T('ExtInsert tiene que estar en una pista que suene')); return; }
  if (h.med) return;
  if (!h.ruta || !h.ruta.sal || !h.ruta.ent) { toast(T('Elige antes la salida y la entrada de la interfaz')); return; }
  if (E.ctx.state === 'suspended') E.ctx.resume();
  const sr = E.ctx.sampleRate, x = extBarrido(sr);
  h.med = { x, timer: setTimeout(() => { if (!h.med) return; h.med = null; toast(T('No ha vuelto la medida: revisa la ruta')); renderChain(); }, 6000) };
  h.node.port.postMessage({ t: 'med', x: x.slice(), n: Math.round(1.5 * sr) });
  renderChain();
}
function extMedido(h, r, cortes, r2) {
  const a = h.med; if (!a) return;
  clearTimeout(a.timer); h.med = null;
  if (a.ir) { extCapturado(h, a, r, r2, cortes); return; }
  const dev = h._dev, sr = E.ctx.sampleRate;
  if (cortes > 0) {
    toast(T('El audio se ha cortado mientras medía: vuelve a medir'), 5000);
    if (typeof renderChain === 'function') renderChain();
    return;
  }
  const res = extDeconv(a.x, r, sr);
  if (!dev || !res || res.conf < EXT_CONF) {
    toast(T('No ha vuelto nada reconocible: revisa los cables y los niveles'));
    if (typeof renderChain === 'function') renderChain();
    return;
  }
  const def = k => DEVICES.extinsert.p.find(x => x.k === k);
  const ap = (k, v) => { const hh = manejadorDe(dev); if (hh) hh.set(k, v); };
  H.push();
  ponerParam(dev, def('lms'), +(res.lag / sr * 1000).toFixed(4), ap);
  ponerParam(dev, def('aj'), 0, ap);
  ponerParam(dev, def('fase'), res.sg < 0 ? 1 : 0, ap);
  EXT_MEDIDA.set(dev.id, res);
  extLatCambia(dev);
  toast(T('Ida y vuelta') + ': ' + latDev(dev, sr) + ' ' + T('muestras') + ' · ' + (res.lag / sr * 1000).toFixed(2) + ' ms'
    + (res.sg < 0 ? ' · ' + T('polaridad invertida') : ''));
  if (typeof renderChain === 'function') renderChain();
}

/* ---------- GRABAR VUELTA ---------- */
function extGrabar(dev) {
  const h = manejadorDe(dev);
  if (EXT_GRAB) { if (EXT_GRAB.dev === dev) extGrabFin(EXT_GRAB.h, null); else toast(T('Ya se está grabando otra vuelta')); return; }
  if (!h) { toast(T('ExtInsert tiene que estar en una pista que suene')); return; }
  if (!h.ruta || !h.ruta.sal || !h.ruta.ent) { toast(T('Elige antes la salida y la entrada de la interfaz')); return; }
  if (!EXT_MEDIDA.has(dev.id)) { toast(T('Mide antes la latencia: pulsa MEDIR')); return; }
  if (E.playing) stop();
  const sr = E.ctx.sampleRate, L = P.loop, enBucle = !!(L.on && L.b > L.a);
  const g0 = enBucle ? L.a : 0, g1 = enBucle ? L.b : rangoExport('todo').b;
  const s0 = tempoB2S(g0), n = Math.ceil((tempoB2S(g1) + EXT_COLA - s0) * sr);
  const modo = Math.round(+dev.params.modo) || 0;
  EXT_GRAB = { dev, h, g0, g1, s0, n, loop: L.on, start: E.startBeat || 0, modo,
    timer: setTimeout(() => { if (EXT_GRAB && EXT_GRAB.h === h) extGrabFin(h, null, T('La vuelta no ha llegado entera: grabación cancelada')); }, (n / sr + 8) * 1000) };
  /* Graba lo que vuelve EN VIVO: en GRABADA el envío está callado. */
  if (modo) { dev.params.modo = 0; h.set('modo', 0); }
  h.node.port.postMessage({ t: 'grab', on: 1, s0, n });
  P.loop.on = false; E.startBeat = g0;
  play();
  if (typeof renderChain === 'function') renderChain();
}
function extGrabFin(h, d, msg) {
  const a = EXT_GRAB; if (!a || a.h !== h) return;
  EXT_GRAB = null; clearTimeout(a.timer);
  try { h.node.port.postMessage({ t: 'grab', on: 0 }); } catch (e) { globalThis.calla?.(e) }
  if (E.playing) stop();
  P.loop.on = a.loop; E.startBeat = a.start;
  if (typeof setPlayhead === 'function') setPlayhead();
  const dev = a.dev, ap = (k, v) => { const hh = manejadorDe(dev); if (hh) hh.set(k, v); };
  dev.params.modo = a.modo; ap('modo', a.modo);
  if (!d) {
    toast(msg || T('Grabación de la vuelta cancelada'));
    if (typeof renderChain === 'function') renderChain();
    return;
  }
  const sr = E.ctx.sampleRate, buf = E.ctx.createBuffer(2, d.L.length, sr);
  buf.copyToChannel(d.L, 0); buf.copyToChannel(d.R, 1);
  const id = addBuffer(buf, T('Vuelta') + ' · ' + extDueno(dev));
  H.push();
  dev.params.grab = id; dev.params.grabB = a.g0; dev.params.grabE = a.g1;
  ap('grab', id); ap('grabB', a.g0);
  ponerParam(dev, DEVICES.extinsert.p.find(x => x.k === 'modo'), 1, ap);
  if (d.cortes > 0) toast(T('Vuelta grabada, pero el audio se ha cortado {n} veces mientras grababa: conviene grabarla otra vez').replace('{n}', d.cortes), 8000);
  else toast(T('Vuelta grabada') + ': ' + fmtTiempo(d.L.length / sr, 1));
  if (typeof renderChain === 'function') renderChain();
}
function extBorrar(dev) {
  if (!dev.params.grab) return;
  H.push();
  const ap = (k, v) => { const hh = manejadorDe(dev); if (hh) hh.set(k, v); };
  dev.params.grab = ''; dev.params.grabB = 0; dev.params.grabE = 0;
  ap('grab', ''); ponerParam(dev, DEVICES.extinsert.p.find(x => x.k === 'modo'), 0, ap);
  toast(T('Vuelta grabada borrada'));
  if (typeof renderChain === 'function') renderChain();
}
/* Los que, al exportar, saldrían secos: encendidos y sin vuelta grabada. */
function extSinVuelta() {
  return extTodos().filter(({ d }) => d.on !== false
    && !(+d.params.modo > 0.5 && d.params.grab && typeof BUFFERS !== 'undefined' && BUFFERS.has(d.params.grab)));
}
function extAvisoExport(limpio) {
  const l = extSinVuelta(); if (!l.length) return '';
  const nombres = '<span translate="no">' + l.slice(0, 3).map(x => limpio(x.nom)).join(', ') + '</span>'
    + (l.length > 3 ? ' ' + T('y') + ' ' + (l.length - 3) + ' ' + T('más') : '');
  return '<b>ExtInsert</b> — ' + nombres + '. '
    + T('Sin una vuelta grabada, en el archivo suena la señal seca: un aparato externo no se puede volcar a archivo.');
}

/* ---------- el panel ---------- */
function extRuta(dev) {
  const caja = el('div', 'cvsal');
  const sal = Math.round(+dev.params.sal || 0), st = +dev.params.salSt > 0.5;
  const ch = Math.round(+dev.params.entCh), est = +dev.params.entSt > 0.5;
  const inp = ch >= 0 && typeof INPUTS !== 'undefined' ? INPUTS.get(dev.params.ent || 'default') : null;
  const fila = (rot, txt, on, aviso, fn, tit) => {
    const f = el('div', 'cvfila');
    const nom = el('button', 'cvnom', rot); nom.onclick = fn; nom.title = T(tit);
    const b = el('button', 'cvch' + (on ? ' on' : ''), txt); b.onclick = fn; b.title = T(tit);
    f.append(nom, b);
    if (aviso) { const w = el('span', 'cvaviso', '⚠'); w.title = aviso; f.appendChild(w); }
    return f;
  };
  let avS = null;
  if (sal) {
    const us = cvUsados({ dev, id: 'ext' }), u = extCanalesSalida(dev).map(c => us.get(c)).find(Boolean);
    if (sal + (st ? 1 : 0) > cvCanales()) avS = T('La interfaz no tiene tantas salidas');
    else if (u) avS = T('También la usa') + ' ' + u.quien;
  }
  let avE = null;
  if (ch >= 0 && !inp) avE = T('La interfaz de entrada está sin abrir: pulsa para abrirla');
  else if (inp && ch + (est ? 1 : 0) >= inp.chCount) avE = T('La interfaz no tiene tantas entradas');
  caja.append(
    fila('SALIDA', sal ? (st ? sal + '/' + (sal + 1) : String(sal)) : '—', !!sal, avS, e => extMenuSalida(e, dev), 'Por qué salida de la interfaz va el envío'),
    fila('ENTRADA', ch >= 0 ? (est ? (ch + 1) + '/' + (ch + 2) : String(ch + 1)) : '—', ch >= 0, avE, e => extMenuEntrada(e, dev), 'Por qué entrada de la interfaz vuelve'));
  if (cvCanales() <= 2) caja.appendChild(el('div', 'cvnota', T('La salida de audio tiene dos canales: los usa el máster')));
  return caja;
}
function extLectura(dev) {
  const sr = (typeof E !== 'undefined' && E && E.ctx && E.ctx.sampleRate) || 48000, n = latDev(dev, sr);
  return n + ' ' + T('muestras') + ' · ' + (n / sr * 1000).toFixed(2) + ' ms';
}
function extPanelMedir(dev) {
  const caja = el('div', '');
  const bar = el('div', 'swbar'), h = manejadorDe(dev);
  const b = el('button', 'sw' + (h && h.med && !h.med.ir ? ' on' : ''), 'MEDIR');
  b.title = T('Saca un barrido por el envío y mide cuánto tarda en volver');
  b.onclick = () => extMedir(dev);
  /* CAPTURAR IR, al lado: es MEDIR con un barrido de verdad (ver EXTINSERT ·
     capturar una IR). Pulsado otra vez, la para. */
  const c = el('button', 'sw' + (h && h.med && h.med.ir ? ' on' : ''), 'CAPTURAR IR');
  c.title = T('Saca un barrido por la SALIDA y graba lo que vuelve: la respuesta al impulso de lo que haya en medio, para el BAFLE de Vamp');
  c.onclick = () => extCapturar(dev);
  bar.append(b, c); caja.appendChild(bar);
  const est = !(+dev.params.lms > 0) ? 'Sin medir' : EXT_MEDIDA.has(dev.id) ? 'Medida en esta sesión' : 'Sin comprobar en esta sesión';
  caja.appendChild(el('div', 'note2', est));
  return caja;
}
function extPanelVuelta(dev) {
  const caja = el('div', '');
  const bar = el('div', 'swbar'), g = !!(EXT_GRAB && EXT_GRAB.dev === dev);
  const b = el('button', 'sw' + (g ? ' on' : ''), 'GRABAR VUELTA');
  b.title = T('Graba lo que vuelve del aparato —la canción entera o el bucle— para que suene y se exporte sin él');
  b.onclick = () => extGrabar(dev);
  const x = el('button', 'sw', 'BORRAR');
  x.title = T('Olvida la vuelta grabada y vuelve a EN VIVO');
  x.onclick = () => extBorrar(dev);
  if (!dev.params.grab) x.disabled = true;
  bar.append(b, x); caja.appendChild(bar);
  let est;
  if (g) est = T('Grabando…');
  else if (!dev.params.grab) est = T('Sin grabar');
  else if (typeof BUFFERS === 'undefined' || !BUFFERS.has(dev.params.grab)) est = T('La vuelta grabada no está');
  else {
    const bf = BUFFERS.get(dev.params.grab);
    est = T('Grabada') + ': ' + fmtPos(+dev.params.grabB || 0) + ' → ' + fmtPos(+dev.params.grabE || 0) + ' · ' + fmtTiempo(bf.length / bf.sampleRate, 1);
  }
  const nt = el('div', 'note2'); nt.textContent = est; caja.appendChild(nt);
  return caja;
}
function extDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, h = manejadorDe(dev), ahora = performance.now();
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const col = pantFam(dev.type) || colorFam(dev.type) || '#D9432F', tenue = TEMA.inkFaint || TEMA.n6 || '#888';
  if (h) {
    const n = h.niv, dt = Math.min(500, ahora - (h._td || ahora)), k = Math.pow(0.5, dt / 150);
    h._td = ahora;
    h.mE = Math.max(n.e, (h.mE || 0) * k); h.mV = Math.max(n.v, (h.mV || 0) * k); n.e = 0; n.v = 0;
  }
  const filas = [['ENVÍO', h ? h.mE : 0], ['VUELTA', h ? h.mV : 0]];
  g.font = '15px ' + TEMA.mono; g.textBaseline = 'middle';
  const x0 = 92, x1 = W - 8;
  filas.forEach(([rot, v], i) => {
    const y = 8 + i * 30;
    g.fillStyle = tenue; g.textAlign = 'left'; g.fillText(T(rot), 8, y + 10);
    g.fillStyle = TEMA.n2 || '#222'; g.fillRect(x0, y + 2, x1 - x0, 16);
    const db = v > 1e-6 ? 20 * Math.log10(v) : -120, u = Math.max(0, Math.min(1, (db + 60) / 60));
    g.fillStyle = db > -1 ? (TEMA.red || '#E5484D') : col; g.fillRect(x0, y + 2, (x1 - x0) * u, 16);
    g.fillStyle = TEMA.n3 || '#333';
    [-48, -36, -24, -12, -6].forEach(m => g.fillRect(Math.round(x0 + (x1 - x0) * (m + 60) / 60), y + 2, 1, 16));
  });
  const sal = Math.round(+dev.params.sal || 0), ch = Math.round(+dev.params.entCh);
  let txt, color = tenue;
  if (EXT_GRAB && EXT_GRAB.dev === dev) { txt = T('GRABANDO') + ' ' + Math.max(0, Math.round(((h && h.niv.prog) || 0) * 100)) + ' %'; color = TEMA.amber || col; }
  else if (h && h.med) {
    txt = h.med.ir ? T('CAPTURANDO IR') + ' ' + Math.max(0, Math.min(99, Math.round(100 * (performance.now() - h.med.t0) / 1000 / h.med.dur))) + ' %'
      : T('MIDIENDO') + '…';
    color = TEMA.amber || col;
  }
  else if (+dev.params.modo > 0.5) { txt = dev.params.grab ? T('SUENA LA VUELTA GRABADA') : T('GRABADA · SIN GRABAR'); color = dev.params.grab ? col : tenue; }
  else if (!sal) txt = T('SIN SALIDA');
  else if (ch < 0) txt = T('SIN ENTRADA');
  else if (!(h && h.ruta && h.ruta.abierta)) txt = T('ENTRADA SIN ABRIR');
  else if (!(h.ruta.sal && h.ruta.ent)) txt = T('RUTA NO DISPONIBLE');
  else { txt = T('EN VIVO'); color = col; }
  g.fillStyle = TEMA.n3 || '#333'; g.fillRect(0, H - 30, W, 1);
  g.textAlign = 'left'; g.fillStyle = color; g.fillText(txt, 8, H - 14);
}
Object.assign(EN, {
  'RUTA': 'ROUTING', 'ExtInsert': 'ExtInsert', 'NIVELES': 'LEVELS', 'LATENCIA': 'LATENCY', 'VUELTA GRABADA': 'RECORDED RETURN',
  'Vuelta': 'Return', 'Ajuste': 'Trim', 'GRABADA': 'RECORDED', 'Salida estéreo': 'Stereo output', 'Interfaz de entrada': 'Input interface',
  'Entrada estéreo': 'Stereo input', 'Ida y vuelta': 'Round trip', 'Desde': 'From', 'Hasta': 'To',
  'MEDIR': 'MEASURE', 'GRABAR VUELTA': 'RECORD RETURN', 'BORRAR': 'CLEAR', 'ENVÍO': 'SEND', 'VUELTA': 'RETURN',
  'Sin medir': 'Not measured', 'Medida en esta sesión': 'Measured this session', 'Sin comprobar en esta sesión': 'Not checked this session',
  'Sin grabar': 'Not recorded', 'Grabando…': 'Recording…', 'Grabada': 'Recorded', 'La vuelta grabada no está': 'The recorded return is missing',
  'GRABANDO': 'RECORDING', 'MIDIENDO': 'MEASURING', 'SUENA LA VUELTA GRABADA': 'PLAYING THE RECORDED RETURN',
  'GRABADA · SIN GRABAR': 'RECORDED · NOTHING RECORDED', 'SIN SALIDA': 'NO OUTPUT', 'SIN ENTRADA': 'NO INPUT',
  'ENTRADA SIN ABRIR': 'INPUT NOT OPEN', 'RUTA NO DISPONIBLE': 'ROUTE NOT AVAILABLE',
  'Sin entrada': 'No input', 'Mono': 'Mono',
  'Por qué salida de la interfaz va el envío': 'Which interface output the send goes through',
  'Por qué entrada de la interfaz vuelve': 'Which interface input the return comes back through',
  'La interfaz de entrada está sin abrir: pulsa para abrirla': 'The input interface is not open: click to open it',
  'La interfaz no tiene tantas entradas': 'The interface does not have that many inputs',
  'Saca un barrido por el envío y mide cuánto tarda en volver': 'Plays a sweep through the send and measures how long it takes to come back',
  'Graba lo que vuelve del aparato —la canción entera o el bucle— para que suene y se exporte sin él': 'Records what comes back from the unit —the whole song or the loop— so it plays and exports without it',
  'Olvida la vuelta grabada y vuelve a EN VIVO': 'Forgets the recorded return and goes back to LIVE',
  'ExtInsert tiene que estar en una pista que suene': 'ExtInsert has to be on a track that plays',
  'Elige antes la salida y la entrada de la interfaz': 'Choose the interface output and input first',
  'No ha vuelto la medida: revisa la ruta': 'The measurement did not come back: check the routing',
  'No ha vuelto nada reconocible: revisa los cables y los niveles': 'Nothing recognisable came back: check the cables and the levels',
  'Mide antes la latencia: pulsa MEDIR': 'Measure the latency first: press MEASURE',
  'Ya se está grabando otra vuelta': 'Another return is already being recorded',
  'Grabación de la vuelta cancelada': 'Return recording cancelled',
  'La vuelta no ha llegado entera: grabación cancelada': 'The return did not arrive in full: recording cancelled',
  'Se ha rehecho el grafo: la grabación de la vuelta se corta': 'The graph was rebuilt: the return recording stops',
  'Vuelta grabada': 'Return recorded', 'Vuelta grabada borrada': 'Recorded return cleared',
  'El audio se ha cortado mientras medía: vuelve a medir': 'The audio dropped out while measuring: measure again',
  'Vuelta grabada, pero el audio se ha cortado {n} veces mientras grababa: conviene grabarla otra vez': 'Return recorded, but the audio dropped out {n} times while recording: better record it again',
  'Sin una vuelta grabada, en el archivo suena la señal seca: un aparato externo no se puede volcar a archivo.':
    'Without a recorded return, the file plays the dry signal: an outboard unit cannot be rendered to a file.'
});

})(); // ── fin de los nombres propios
