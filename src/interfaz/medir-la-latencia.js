/* ============================================================================
   MEDIR LA LATENCIA · con un cable o con una nota MIDI
   Lo pidió Lord Labsubs el 1-nov-2026: graba con monitorización por hardware
   y las tomas caían tarde. La compensación automática suma lo que DECLARAN
   el navegador, Core Audio y el colchón de DAWning.app, y lo declarado no
   siempre es lo real (Chrome se queda corto con la salida en macOS; lo que
   dice Overbridge no tiene por qué ser lo que tarda). Aquí se MIDE:
   · CON UN CABLE, de una salida de la interfaz a una de sus entradas: cinco
     clics por todas las salidas, y lo que tardan en volver es la ida y vuelta
     de verdad. Lo que se guarda es la DIFERENCIA con lo declarado por ese
     camino (salida + entrada), y `latenciaGrabacion(k)` la suma a esa
     entrada: si luego cambia la cadena del máster o el colchón, sigue valiendo.
   · CON UNA NOTA MIDI, para una máquina que DAWning toca o sincroniza (una
     Elektron por Overbridge): cinco notas con la marca de siempre
     (`midiMarca`, que ya cuenta la salida y los dispositivos) y lo que tarda
     en volver su sonido. Lo que pasa de lo declarado es lo que tardan el MIDI
     por USB y la propia máquina, más el error de la entrada. Con «adelantar»
     (lo normal) el puerto recibe ANTES el reloj y las notas (`midiAdelanto`)
     y la máquina suena con el resto: es lo más cerca que se puede estar de la
     sincronía del plugin de Overbridge, que va por un canal privado de
     Elektron. Sin adelantar, se compensa sólo la grabación de esa entrada.
   · CON EL RELOJ MIDI, para una máquina que sigue el reloj de DAWning y no
     acepta notas: la Analog Rytm MKI en modo Overbridge recibe el reloj y el
     arranque por USB pero no las notas (Lord Labsubs, 1-nov-2026). Con un
     patrón de bombo a negras en la máquina, DAWning arranca desde el
     principio cuatro compases como maestro de ese puerto y mide cuánto llega
     tarde cada bombo respecto a su pulso. Mide el camino que de verdad se usa
     al grabar —reloj, máquina y vuelta—, y si ya había un adelanto la medida
     da el total que hace falta, así que repetirla confirma.
   Las medidas son de este ordenador y viven en localStorage: las entradas por
   su clave de `INPUTS` y los puertos por su nombre.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { latMedGuardar, latAjuste, midiAdelanto, latBuscar, latMedir, latGrabar, latDialogo });
Object.defineProperties(globalThis, { LATMED: { get: () => LATMED, enumerable: true, configurable: true }, esc0: { get: () => esc0, enumerable: true, configurable: true } });
const LATMED_K = 'dawning.latencias';
const LATMED = { ent: {}, puertos: {} };
try { const g = JSON.parse(localStorage.getItem(LATMED_K) || '{}'); LATMED.ent = g.ent || {}; LATMED.puertos = g.puertos || {}; } catch (e) { globalThis.calla?.(e) }
function latMedGuardar() { try { localStorage.setItem(LATMED_K, JSON.stringify(LATMED)); } catch (e) { globalThis.calla?.(e) } }
function latAjuste(k) { const m = LATMED.ent[latClave(k)]; return m ? (+m.ms || 0) / 1000 : 0; }   // (6k) latClave: ver entradas_aparato
function midiAdelanto(p) { const m = p && LATMED.puertos[p.name]; return m ? Math.max(0, +m.ms || 0) : 0; }
const latEspera = ms => new Promise(r => setTimeout(r, ms));

/* Dónde empieza cada golpe en lo grabado. `x` empieza en la trama `f0` del
   contexto; los golpes se mandaron para los instantes `ts`. El ataque es el
   primer punto por encima de una cuarta parte del pico de su ventana (y muy
   por encima del ruido); sin eso, el golpe no cuenta. */
function latBuscar(x, f0, sr, ts, fin = 0.5) {
  /* El ruido de fondo: el tramo de 10 ms más tranquilo de los primeros 0,3 s.
     Con la media de todo el tramo, la cola de un golpe anterior (la máquina
     que acaba de parar) lo subía tanto que ningún golpe pasaba el umbral. */
  const nb = Math.round(0.01 * sr), nr = Math.min(x.length, Math.round(0.3 * sr));
  let ruido = Infinity;
  for (let a = 0; a + nb <= nr; a += nb) {
    let r2 = 0; for (let i = a; i < a + nb; i++) r2 += x[i] * x[i];
    ruido = Math.min(ruido, Math.sqrt(r2 / nb));
  }
  if (!isFinite(ruido)) ruido = 0;
  const lat = [];
  ts.forEach(t => {
    const k0 = Math.round(t * sr) - f0, a = Math.max(0, k0 - Math.round(0.005 * sr)), z = Math.min(x.length, k0 + Math.round(fin * sr));
    let pico = 0; for (let i = a; i < z; i++) { const v = Math.abs(x[i]); if (v > pico) pico = v; }
    if (pico < 0.002 || pico < ruido * 8) return;
    const umbral = Math.max(pico * 0.25, ruido * 6);
    for (let i = a; i < z; i++) if (Math.abs(x[i]) > umbral) { lat.push((i - k0) / sr); break; }
  });
  let pico = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > pico) pico = v; }
  return { lat, ruido, pico };
}
/* La medida. `m`: la ida y vuelta medida (mediana de los golpes encontrados);
   `dif`: lo que se aparta de lo declarado por el mismo camino. En segundos. */
async function latMedir(o) {
  const key = o.dev || 'default';
  const inp = await openInput(o.dev || '');
  const c = Math.max(0, Math.min((o.ch | 0) - 1, inp.chCount - 1));
  const tap = tapInput(inp, c, false);
  const node = nuevoWorklet(ctx, 'rec-proc', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'discrete', processorOptions: { nch: 1 } });
  const trozos = []; let f0 = null, fin = null;
  node.port.onmessage = e => {
    const d = e.data;
    if (d.f0 != null) { f0 = d.f0; return; }
    if (d.done) { if (fin) fin(); return; }
    if (d.ch) trozos.push(new Float32Array(d.ch[0]));
  };
  tap.node.connect(node);
  node.port.postMessage({ on: true, avisa: true });
  const sr = ctx.sampleRate, N = 5, SEP = 0.6, ts = [];
  try {
    await latEspera(350);                          // el ruido de fondo, antes del primero
    const t0 = ctx.currentTime + 0.3;
    for (let i = 0; i < N; i++) ts.push(t0 + i * SEP);
    if (o.modo === 'cable') {
      const nc = Math.max(1, ctx.destination.channelCount || 2);
      const b = ctx.createBuffer(nc, 64, sr);
      for (let k = 0; k < nc; k++) b.getChannelData(k)[0] = 0.6;
      ts.forEach(t => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(t); });
    } else {
      const p = midiSalidas().find(x => x.id === o.puerto);
      if (!p) throw new Error(T('Ese puerto MIDI ya no está'));
      const cm = Math.max(0, Math.min(15, (o.cm | 0) - 1)), nota = Math.max(0, Math.min(127, o.nota | 0));
      ts.forEach(t => { p.send([0x90 | cm, nota, 110], midiMarca(ctx, t)); p.send([0x80 | cm, nota, 0], midiMarca(ctx, t + 0.08)); });
    }
    await latEspera((ts[N - 1] - ctx.currentTime + 0.7) * 1000);
    await new Promise(res => { fin = res; node.port.postMessage({ on: false }); setTimeout(res, 600); });
  } finally {
    try { tap.node.disconnect(node); tap.cleanup(); } catch (e) { globalThis.calla?.(e) }
  }
  if (f0 == null || !trozos.length) throw new Error(T('No llegó audio de la entrada'));
  let total = 0; trozos.forEach(y => total += y.length);
  const x = new Float32Array(total); let q = 0; trozos.forEach(y => { x.set(y, q); q += y.length; });
  const { lat } = latBuscar(x, f0, sr, ts);
  if (lat.length < 3) throw new Error(o.modo === 'cable'
    ? T('No se oyen los clics en esa entrada: revisa el cable, el canal y que la salida suene')
    : T('No se oye la máquina en esa entrada: revisa el puerto, el canal MIDI, la nota y el canal de entrada'));
  lat.sort((a, b) => a - b);
  const m = lat[lat.length >> 1];
  const declarada = o.modo === 'cable' ? E.latenciaSalida() + (inp.latencia || 0)
    : E.latenciaSalida() + E.latenciaSistema() + (inp.latencia || 0);
  return { m, dif: m - declarada, n: lat.length, abanico: lat[lat.length - 1] - lat[0], key, nombre: inp.label || key };
}

/* Un grabador de una entrada para medir: arranca ya y dice en qué trama. */
function latGrabar(inp, c) {
  const tap = tapInput(inp, c, false);
  const node = nuevoWorklet(ctx, 'rec-proc', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'discrete', processorOptions: { nch: 1 } });
  const trozos = []; let f0 = null, fin = null;
  node.port.onmessage = e => {
    const d = e.data;
    if (d.f0 != null) { f0 = d.f0; return; }
    if (d.done) { if (fin) fin(); return; }
    if (d.ch) trozos.push(new Float32Array(d.ch[0]));
  };
  tap.node.connect(node);
  node.port.postMessage({ on: true, avisa: true });
  const soltar = () => { try { tap.node.disconnect(node); tap.cleanup(); } catch (e) { globalThis.calla?.(e) } };
  return {
    soltar,
    async parar() {
      await new Promise(res => { fin = res; node.port.postMessage({ on: false }); setTimeout(res, 600); });
      soltar();
      if (f0 == null || !trozos.length) throw new Error(T('No llegó audio de la entrada'));
      let total = 0; trozos.forEach(y => total += y.length);
      const x = new Float32Array(total); let q = 0; trozos.forEach(y => { x.set(y, q); q += y.length; });
      return { x, f0 };
    }
  };
}
/* CON EL RELOJ MIDI. Cuatro compases desde el principio, con DAWning de
   maestro hacia ese puerto (sólo mientras mide: el modo, los puertos activos
   y el cabezal vuelven a como estaban). El bombo de cada pulso tiene que
   llegar antes del siguiente: la ventana es el 85 % de la negra. `dif` es el
   adelanto TOTAL que hace falta: lo medido menos lo declarado, más el
   adelanto que ya llevaba el puerto. */
async function latMedirReloj(o) {
  const p = midiSalidas().find(x => x.id === o.puerto);
  if (!p) throw new Error(T('Ese puerto MIDI ya no está'));
  const key = o.dev || 'default';
  const inp = await openInput(o.dev || '');
  const c = Math.max(0, Math.min((o.ch | 0) - 1, inp.chCount - 1));
  const antes = { modo: MIDI_CLK.modo, on: MIDI_OUT_ON.has(p.id), desde: E.startBeat || 0, adel: midiAdelanto(p) };
  if (E.playing) stop();
  const g = latGrabar(inp, c);
  const sr = ctx.sampleRate, ts = [], pulsos = 4 * (P.sigN || 4);
  let negra = 0.5;
  try {
    MIDI_CLK.modo = 'master'; MIDI_OUT_ON.add(p.id);
    await latEspera(350);                          // el ruido de fondo, antes del arranque
    E.startBeat = 0;
    play();
    for (let i = 0; i < pulsos; i++) ts.push(E.ctxTimeOf(i));
    negra = ts[1] - ts[0];
    await latEspera((ts[pulsos - 1] - ctx.currentTime + Math.min(0.6, negra)) * 1000);
  } catch (e) { g.soltar(); throw e; }
  finally {
    if (E.playing) stop();
    MIDI_CLK.modo = antes.modo;
    if (!antes.on) MIDI_OUT_ON.delete(p.id);
    E.startBeat = antes.desde;
    renderAll();
  }
  const { x, f0 } = await g.parar();
  const { lat, pico } = latBuscar(x, f0, sr, ts, Math.min(0.5, negra * 0.85));
  /* Qué ha fallado, para que el aviso sirva: con el canal del Main de una
     Rytm MKI (apagado para que quepan las voces) no llega NADA; con la
     máquina sin seguir el arranque, llegan golpes que no caen en su pulso. */
  if (lat.length < Math.max(4, pulsos / 2)) throw new Error(pico < 0.002
    ? T('Por ese canal de entrada no llega nada: elige el del bombo. En una Elektron, el que lleva su nombre (en la Analog Rytm, BD · 3); el Main de las MKI suele estar apagado.')
    : T('Llega sonido, pero sólo {n} de {m} golpes caen detrás de su pulso: comprueba que la máquina arranca con el Start de DAWning y que su patrón lleva el bombo en cada negra.').replace('{n}', lat.length).replace('{m}', pulsos));
  lat.sort((a, b) => a - b);
  const m = lat[lat.length >> 1];
  const declarada = E.latenciaSalida() + E.latenciaSistema() + (inp.latencia || 0) - antes.adel / 1000;
  return { m, dif: m - declarada, n: lat.length, de: pulsos, abanico: lat[lat.length - 1] - lat[0], key, nombre: inp.label || key };
}

/* ---- EL DIÁLOGO: en acordeón, como el de Ableton para Mac ---- */
const LATD = { sec: 'cable', dev: '', ch: 1, puerto: '', cm: 1, nota: 60, adel: true, ocupado: false, res: null };
function latEntradas() {
  const l = [{ k: '', n: entradaDefectoRotulo() }];
  if (typeof CA !== 'undefined' && CA.disp) CA.disp.forEach(d => l.push({ k: 'ca:' + d.uid, n: d.nombre + ' · DAWning.app' }));
  (DEVLIST.in || []).filter(d => d.deviceId && d.deviceId !== 'default' && !caTapa(d.label))
    .forEach(d => l.push({ k: d.deviceId, n: d.label || d.deviceId.slice(0, 8) }));
  return l;
}
/* Los canales de una entrada, por su nombre: en una Elektron, los de
   Overbridge (BD · 3, Main L · 1…); si no, «Canal n». Cuántos: los que tiene
   abiertos, los que da DAWning.app o, sin saberlo, dos. */
function latInfo(k) {
  const i = INPUTS.get(k || 'default');
  if (i) return { label: i.label || '', n: i.chCount || 2 };
  if (k && k.startsWith('ca:') && typeof CA !== 'undefined') {
    const d = (CA.disp || []).find(x => 'ca:' + x.uid === k);
    if (d) return { label: d.nombre, n: Math.min(CA_MAX_CANALES, d.canales) };
  }
  const d = (DEVLIST.in || []).find(x => x.deviceId === k);
  return { label: d ? d.label : '', n: 2 };
}
function latCanales(k) {
  const { label, n } = latInfo(k), m = obMaquina(label), l = [];
  for (let c = 0; c < n; c++) l.push(T('Canal') + ' ' + (c + 1));
  if (m) obGrupos(m).forEach(g => {
    if (g.ch < n) l[g.ch] = g.nom + (g.st ? ' L' : '') + ' · ' + (g.ch + 1);
    if (g.st && g.ch + 1 < n) l[g.ch + 1] = g.nom + ' R · ' + (g.ch + 2);
  });
  return l;
}
function latCanalInicial(k) {
  const m = obMaquina(latInfo(k).label);
  const v = m && obGrupos(m).find(g => g.papel === 'v');
  return v ? v.ch + 1 : 1;
}
/* Lo que de verdad se compensa: el ajuste fino (que se suma a todo, y que
   con la latencia ya medida suele sobrar: con 68 ms puestos a mano de antes,
   las tomas de Lord Labsubs caían 66 ms antes) y el total de cada entrada
   abierta. */
function latTotales() {
  const f = AUD.recComp || 0, l = [];
  l.push(`<p class="latf"><b>${T('Ajuste fino de grabación')}</b>: ${f} ms ${f ? `<button class="pill on" data-latfino>${T('Ponerlo a 0')}</button>` : ''}</p>`);
  if (f) l.push(`<p class="mcpnota">${T('Se suma a todas las entradas, medidas o no. Si lo pusiste a mano para corregir un retraso que ya está medido, déjalo en 0.')}</p>`);
  INPUTS.forEach((i, k) => l.push(`<p class="latf"><span translate="no">${String(i.label || k).replace(/[&<>]/g, '')}</span> · ${T('se compensa')} <b>${((latenciaGrabacion(k === 'default' ? '' : k) * 1000) + f).toFixed(1)} ms</b></p>`));
  return l.join('');
}
const latMs = s => (s * 1000).toFixed(1).replace('-0.0', '0.0') + ' ms';
function latCuerpo() {
  const s = LATD.sec, esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const sec = (k, titulo, html) => `<div class="mcpsec${s === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${s === k}">${T(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  const ents = latEntradas();
  const selEnt = `<select class="num" data-lat="dev">${ents.map(e => `<option value="${esc(e.k)}"${e.k === LATD.dev ? ' selected' : ''} translate="no">${esc(e.n)}</option>`).join('')}</select>`;
  const chs = latCanales(LATD.dev);
  if (LATD.ch > chs.length) LATD.ch = 1;
  const canal = `<select class="num" data-lat="ch">${chs.map((n, i) => `<option value="${i + 1}"${i + 1 === LATD.ch ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  const boton = `<button class="pill on" data-latmedir${LATD.ocupado ? ' disabled' : ''}>${T(LATD.ocupado ? 'Midiendo…' : 'Medir')}</button>`;
  const res = LATD.res && LATD.res.sec === s ? `<p class="${LATD.res.ok ? 'mcpest' : 'mcpnota'}">${LATD.res.txt}</p>` : '';
  const outs = typeof MIDI_ACC !== 'undefined' && MIDI_ACC ? midiSalidas() : null;
  if (outs && outs.length && !outs.some(p => p.id === LATD.puerto)) LATD.puerto = outs[0].id;
  const camposPuerto = conNota => !outs
    ? `<p><button class="pill" data-latmidi>${T('Buscar aparatos MIDI…')}</button></p>`
    : !outs.length ? `<p class="mcpnota">${T('No hay ninguna salida MIDI conectada.')}</p>`
    : `<p class="latf">${T('Puerto MIDI')} <select class="num" data-lat="puerto">${outs.map(p => `<option value="${esc(p.id)}"${p.id === LATD.puerto ? ' selected' : ''} translate="no">${esc(p.name)}</option>`).join('')}</select>` + (!conNota ? '</p>' : `
         ${T('canal')} <input class="num" data-lat="cm" type="number" min="1" max="16" value="${LATD.cm}" style="width:50px">
         ${T('nota')} <input class="num" data-lat="nota" type="number" min="0" max="127" value="${LATD.nota}" style="width:56px"></p>`);
  const midiCampos = camposPuerto(true);
  const filas = [];
  Object.keys(LATMED.ent).forEach(k => {
    const m = LATMED.ent[k];
    filas.push(`<p class="latf"${m.de ? ` title="${esc(m.de)}"` : ''}><span translate="no">${esc(m.nombre || k)}</span> · ${T(m.como === 'midi' ? 'nota MIDI' : m.como === 'conocido' ? 'lo que el aparato no declara' : 'cable')}${k.endsWith('@motor') ? ' · ' + T('por el motor') : ''}
      <input class="num" data-latent="${esc(k)}" type="number" step="0.1" value="${(+m.ms).toFixed(1)}" style="width:70px"> ms
      <button class="pill" data-latborra="${esc(k)}">${T('Quitar')}</button></p>`);
  });
  Object.keys(LATMED.puertos).forEach(k => {
    const m = LATMED.puertos[k];
    filas.push(`<p class="latf">${T('Reloj y notas a')} <span translate="no">${esc(k)}</span>, ${T('adelantados')}
      <input class="num" data-latpue="${esc(k)}" type="number" step="0.1" min="0" value="${(+m.ms).toFixed(1)}" style="width:70px"> ms
      <button class="pill" data-latborrap="${esc(k)}">${T('Quitar')}</button></p>`);
  });
  return sec('cable', 'Con un cable: una interfaz', `
      <p>${T('Une con un cable una salida de la interfaz con una de sus entradas. DAWning manda cinco clics por todas las salidas a la vez y mide lo que tardan en volver. Baja antes los monitores: los clics suenan.')}</p>
      <p class="latf">${T('Entrada')} ${selEnt} ${T('canal')} ${canal}</p>
      <p>${boton}</p>${res}
      <p class="mcpnota">${T('Sirve para todo lo que grabes por esa entrada escuchándote por la propia interfaz (monitorización por hardware).')}</p>`)
    + sec('midi', 'Con una nota MIDI: una máquina', `
      <p>${T('Para una máquina que DAWning toca o sincroniza por MIDI, como una Elektron por Overbridge: DAWning le manda cinco notas y mide cuándo vuelve su sonido por la entrada. Elige una nota que suene seca, como el bombo.')}</p>
      ${midiCampos}
      <p class="latf">${T('Entrada')} ${selEnt} ${T('canal')} ${canal}</p>
      <p class="latf"><label><input type="checkbox" data-lat="adel"${LATD.adel ? ' checked' : ''}> ${T('Adelantar el reloj MIDI y las notas de ese puerto lo que tarde la máquina')}</label></p>
      <p>${outs && outs.length ? boton : ''}</p>${res}
      <p class="mcpnota">${T('Adelantando, la máquina suena a la vez que el resto y su grabación cae en su sitio. Sin adelantar, sólo se corrige la grabación de esa entrada.')}</p>`)
    + sec('reloj', 'Con el reloj MIDI: una máquina sincronizada', `
      <p>${T('Para una máquina que sigue el reloj MIDI de DAWning y no acepta notas, como una Analog Rytm en modo Overbridge. Pon en la máquina un patrón con el bombo en cada negra, parada y esperando el arranque. DAWning arranca desde el principio cuatro compases, mandándole el reloj, y mide cuánto llega tarde cada bombo respecto a su pulso.')}</p>
      ${camposPuerto(false)}
      <p class="latf">${T('Entrada')} ${selEnt} ${T('canal')} ${canal}</p>
      <p>${outs && outs.length ? boton : ''}</p>${res}
      <p class="mcpnota">${T('Mientras mide, suena también el proyecto. El reloj y el arranque hacia ese puerto salen antes lo medido; si ya llevaba un adelanto, la medida da el total, y repetirla debería dar casi lo mismo.')}</p>`)
    + sec('guardadas', 'Medidas guardadas', (filas.length
      ? filas.join('') + `<p class="mcpnota">${T('Son lo que se SUMA a la compensación declarada de cada entrada, y lo que se adelanta cada puerto. Se pueden retocar a mano. Son de este ordenador.')}</p>`
      : `<p class="mcpnota">${T('Todavía no hay ninguna medida.')}</p>`) + latTotales());
}
function latLeer(caja) {
  const v = k => { const el2 = caja.querySelector(`.mcpsec.on [data-lat="${k}"]`); return el2 ? (el2.type === 'checkbox' ? el2.checked : el2.value) : null; };
  const d = v('dev'); if (d != null) LATD.dev = d;
  const c = v('ch'); if (c != null) LATD.ch = Math.max(1, parseInt(c) || 1);
  const p = v('puerto'); if (p != null) LATD.puerto = p;
  const cm = v('cm'); if (cm != null) LATD.cm = Math.max(1, Math.min(16, parseInt(cm) || 1));
  const n = v('nota'); if (n != null) LATD.nota = Math.max(0, Math.min(127, parseInt(n) || 0));
  const a = v('adel'); if (a != null) LATD.adel = !!a;
}
async function latMedirDialogo(caja) {
  latLeer(caja);
  if (V.rec) { toast(T('Para la grabación antes de medir')); return; }
  const modo = LATD.sec === 'midi' ? 'midi' : LATD.sec === 'reloj' ? 'reloj' : 'cable';
  LATD.ocupado = true; LATD.res = null; latPintar();
  try {
    const o = { modo, dev: LATD.dev, ch: LATD.ch, puerto: LATD.puerto, cm: LATD.cm, nota: LATD.nota };
    const r = modo === 'reloj' ? await latMedirReloj(o) : await latMedir(o);
    const ms = Math.round(r.dif * 10000) / 10, hoy = new Date().toISOString().slice(0, 10);
    let txt = `✓ ${T('Ida y vuelta medida')}: <b>${latMs(r.m)}</b> (${r.n}${r.de ? ' ' + T('de') + ' ' + r.de : ''} ${T('golpes')}, ${T('abanico')} ${latMs(r.abanico)}) · ${T('lo declarado se quedaba en')} ${latMs(r.m - r.dif)}.`;
    if ((modo === 'midi' && LATD.adel) || modo === 'reloj') {
      const p = midiSalidas().find(x => x.id === LATD.puerto);
      const adel = Math.max(0, ms);
      if (p) LATMED.puertos[p.name] = { ms: adel, fecha: hoy };
      if (ms < 0) LATMED.ent[latClave(r.key)] = { ms, como: 'midi', nombre: r.nombre, fecha: hoy }; else delete LATMED.ent[latClave(r.key)];
      txt += ` ${T('El reloj y las notas a ese puerto salen')} <b>${adel.toFixed(1)} ms</b> ${T('antes')}.`;
    } else {
      LATMED.ent[latClave(r.key)] = { ms, como: modo, nombre: r.nombre, fecha: hoy };
      txt += ` ${T('Las tomas de esa entrada se adelantan')} <b>${ms.toFixed(1)} ms</b> ${T('más')}.`;
    }
    if (r.abanico > 0.003) txt += ` ${T('Los golpes no han vuelto todos igual: repite la medida para confirmarla.')}`;
    if (AUD.recComp) txt += ` <b>${T('Ojo: el ajuste fino de grabación vale {n} ms y se suma encima; con la latencia medida, lo normal es dejarlo en 0 (en Medidas guardadas).').replace('{n}', AUD.recComp)}</b>`;
    latMedGuardar();
    LATD.res = { ok: true, txt, sec: LATD.sec };
  } catch (e) {
    LATD.res = { ok: false, txt: esc0(e.message || String(e)), sec: LATD.sec };
  } finally { LATD.ocupado = false; latPintar(); }
}
const esc0 = t => String(t).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
function latPintar() {
  const caja = document.querySelector('#modal [data-latdlg]');
  if (!caja) return false;
  caja.innerHTML = latCuerpo();
  traducirDialogo && traducirDialogo(caja);
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { latLeer(caja); const k = b.parentNode.dataset.sec; LATD.sec = LATD.sec === k ? null : k; latPintar(); });
  caja.querySelectorAll('[data-latmedir]').forEach(b => b.onclick = () => latMedirDialogo(caja));
  caja.querySelectorAll('[data-latfino]').forEach(b => b.onclick = () => { AUD.recComp = 0; guardarAudio(); toast(T('Ajuste fino de grabación a 0')); latPintar(); });
  // otra entrada: sus canales, y en una máquina, su primera voz
  caja.querySelectorAll('[data-lat="dev"]').forEach(s => s.onchange = () => { latLeer(caja); LATD.ch = latCanalInicial(LATD.dev); latPintar(); });
  caja.querySelectorAll('[data-latmidi]').forEach(b => b.onclick = async () => { try { await initMIDI(); } catch (e) { globalThis.calla?.(e) } latPintar(); });
  caja.querySelectorAll('[data-latent]').forEach(i => i.onchange = () => { const m = LATMED.ent[i.dataset.latent]; if (m) { m.ms = Math.round((parseFloat(i.value) || 0) * 10) / 10; latMedGuardar(); } });
  caja.querySelectorAll('[data-latpue]').forEach(i => i.onchange = () => { const m = LATMED.puertos[i.dataset.latpue]; if (m) { m.ms = Math.max(0, Math.round((parseFloat(i.value) || 0) * 10) / 10); latMedGuardar(); } });
  caja.querySelectorAll('[data-latborra]').forEach(b => b.onclick = () => { delete LATMED.ent[b.dataset.latborra]; latMedGuardar(); latPintar(); });
  caja.querySelectorAll('[data-latborrap]').forEach(b => b.onclick = () => { delete LATMED.puertos[b.dataset.latborrap]; latMedGuardar(); latPintar(); });
  return true;
}
function latDialogo(sec) {
  if (sec) LATD.sec = sec;
  LATD.res = null;
  modal('Medir latencia', '<div data-latdlg></div>', []);
  latPintar();
}

Object.assign(EN, {
  "Ojo: el ajuste fino de grabación vale {n} ms y se suma encima; con la latencia medida, lo normal es dejarlo en 0 (en Medidas guardadas).": "Note: the recording fine adjustment is {n} ms and is added on top; with the latency measured, it is normally left at 0 (in Saved measurements).",
  "Ponerlo a 0": "Set it to 0",
  "Se suma a todas las entradas, medidas o no. Si lo pusiste a mano para corregir un retraso que ya está medido, déjalo en 0.": "It is added to every input, measured or not. If you set it by hand to correct a delay that is now measured, leave it at 0.",
  "se compensa": "compensated by",
  "Ajuste fino de grabación a 0": "Recording fine adjustment set to 0",
  "Por ese canal de entrada no llega nada: elige el del bombo. En una Elektron, el que lleva su nombre (en la Analog Rytm, BD · 3); el Main de las MKI suele estar apagado.": "Nothing arrives through that input channel: choose the kick’s. On an Elektron, the one with its name (on the Analog Rytm, BD · 3); the Main of the MKI machines is usually off.",
  "Llega sonido, pero sólo {n} de {m} golpes caen detrás de su pulso: comprueba que la máquina arranca con el Start de DAWning y que su patrón lleva el bombo en cada negra.": "Sound arrives, but only {n} of {m} hits land after their beat: check that the machine starts with DAWning’s Start and that its pattern has the kick on every quarter note.",
  "Con el reloj MIDI: una máquina sincronizada": "With the MIDI clock: a synced machine",
  "Para una máquina que sigue el reloj MIDI de DAWning y no acepta notas, como una Analog Rytm en modo Overbridge. Pon en la máquina un patrón con el bombo en cada negra, parada y esperando el arranque. DAWning arranca desde el principio cuatro compases, mandándole el reloj, y mide cuánto llega tarde cada bombo respecto a su pulso.": "For a machine that follows DAWning’s MIDI clock and does not accept notes, such as an Analog Rytm in Overbridge mode. Put a pattern on the machine with the kick on every quarter note, stopped and waiting for the start. DAWning plays four bars from the beginning, sending it the clock, and measures how late each kick arrives against its beat.",
  "Mientras mide, suena también el proyecto. El reloj y el arranque hacia ese puerto salen antes lo medido; si ya llevaba un adelanto, la medida da el total, y repetirla debería dar casi lo mismo.": "While it measures, the project plays too. The clock and the start to that port go out earlier by what was measured; if it already had an offset, the measurement gives the total, and repeating it should give almost the same.",
  "No se oye el bombo a negras en esa entrada: revisa que la máquina siga el reloj y el arranque de DAWning, su patrón y el canal de entrada": "The quarter-note kick cannot be heard on that input: check that the machine follows DAWning’s clock and start, its pattern and the input channel",
  "Medir latencia": "Measure latency",
  "Medir latencia…": "Measure latency…",
  "Para medirlo, Medir latencia…": "To measure it, Measure latency…",
  "Con un cable: una interfaz": "With a cable: an interface",
  "Con una nota MIDI: una máquina": "With a MIDI note: a machine",
  "Medidas guardadas": "Saved measurements",
  "Midiendo…": "Measuring…",
  "Medir": "Measure",
  "cable": "cable",
  "Adelantando, la máquina suena a la vez que el resto y su grabación cae en su sitio. Sin adelantar, sólo se corrige la grabación de esa entrada.": "Moving it earlier, the machine sounds together with everything else and its recording lands in place. Without it, only that input’s recording is corrected.",
  "Adelantar el reloj MIDI y las notas de ese puerto lo que tarde la máquina": "Send that port’s MIDI clock and notes earlier by what the machine takes",
  "El reloj y las notas a ese puerto salen": "Clock and notes to that port go out",
  "Ese puerto MIDI ya no está": "That MIDI port is gone",
  "Ida y vuelta medida": "Measured round trip",
  "Las tomas de esa entrada se adelantan": "Takes from that input are moved earlier by",
  "Los golpes no han vuelto todos igual: repite la medida para confirmarla.": "The hits did not all come back the same: repeat the measurement to confirm it.",
  "No hay ninguna salida MIDI conectada.": "No MIDI output is connected.",
  "No llegó audio de la entrada": "No audio arrived from the input",
  "No se oye la máquina en esa entrada: revisa el puerto, el canal MIDI, la nota y el canal de entrada": "The machine cannot be heard on that input: check the port, the MIDI channel, the note and the input channel",
  "No se oyen los clics en esa entrada: revisa el cable, el canal y que la salida suene": "The clicks cannot be heard on that input: check the cable, the channel and that the output is sounding",
  "Para la grabación antes de medir": "Stop recording before measuring",
  "Para una máquina que DAWning toca o sincroniza por MIDI, como una Elektron por Overbridge: DAWning le manda cinco notas y mide cuándo vuelve su sonido por la entrada. Elige una nota que suene seca, como el bombo.": "For a machine DAWning plays or syncs over MIDI, such as an Elektron over Overbridge: DAWning sends it five notes and measures when its sound comes back through the input. Choose a note with a dry sound, like the kick.",
  "Puerto MIDI": "MIDI port",
  "Reloj y notas a": "Clock and notes to",
  "Sirve para todo lo que grabes por esa entrada escuchándote por la propia interfaz (monitorización por hardware).": "It applies to everything you record through that input while listening through the interface itself (hardware monitoring).",
  "Son lo que se SUMA a la compensación declarada de cada entrada, y lo que se adelanta cada puerto. Se pueden retocar a mano. Son de este ordenador.": "They are what is ADDED to each input’s declared compensation, and how much earlier each port is sent. They can be adjusted by hand. They belong to this computer.",
  "Todavía no hay ninguna medida.": "No measurements yet.",
  "Une con un cable una salida de la interfaz con una de sus entradas. DAWning manda cinco clics por todas las salidas a la vez y mide lo que tardan en volver. Baja antes los monitores: los clics suenan.": "Connect one of the interface’s outputs to one of its inputs with a cable. DAWning sends five clicks through every output at once and measures how long they take to come back. Turn the monitors down first: the clicks are audible.",
  "abanico": "spread",
  "adelantados": "sent earlier by",
  "antes": "earlier",
  "lo declarado se quedaba en": "what was declared came to"
});

})(); // ── fin de los nombres propios
