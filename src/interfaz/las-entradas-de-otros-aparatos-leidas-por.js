/* ============================================================================
   LAS ENTRADAS DE OTROS APARATOS, LEÍDAS POR EL MOTOR (DAWning para Mac,
   fase 6k, 5-dic-2026; `claude/mac-fase6.md`, 6k)

   Lord Labsubs, con la Rytm por Overbridge: «si elijo Analog RYTM como fuente
   de entrada, lo que entra por ahí entra con mucha latencia», y con la
   Digitone y la Analog Four lo mismo, «y cada equipo tiene una latencia
   distinta». Con el motor nativo, las entradas de un aparato que no era el
   del motor las leía el servidor de DAWning.app (AudioQueue) y llegaban al
   `entradas-proc` del motor por un WebSocket y la página, con un colchón de
   2048 tramas que crecía 1024 cada vez que se vaciaba: 50–170 ms, distintos
   en cada aparato y cada vez.
   Ahora las abre el propio motor con el addon (su IOProc, con la marca de
   tiempo de Core Audio de cada bloque) y el nodo `entradaAparato` las saca
   alineadas con las del aparato del motor (`_mac/motor/entrada-aparato.js`).
   Medido sin abrir DAWning (cola 305): unos 3 ms por detrás de la Symphony
   (lo que el motor espera para no quedarse sin muestras), fijo y casi igual
   con la Rytm, la Digitone y la Analog Four.

   Lo que el aparato no cuenta. Overbridge declara latencia 0, y por USB cada
   máquina llega por detrás de lo que sale por su salida analógica a la
   Symphony (golpe a golpe, colas 305–317, con el buffer de 256 que el motor
   les pide): la Analog Rytm 13,9 ms, la Digitone 7,6, la Analog Four entre
   10,5 y 14,0 según la vez (12,3 de media) y la Analog Heat 5,3 (lo
   procesado vuelve por sus canales 3 y 4; por el 1 y el 2, lo que le entra),
   más lo del motor. Eso no se puede
   quitar al escuchar, pero sí al grabar: va en las medidas de latencia de
   esa entrada (Medidas guardadas), con una clave propia (`latClave`: la de
   la entrada y «@motor»), porque lo declarado por este camino no tiene nada
   que ver con lo del servidor y lo medido antes ya no vale. Para esas tres
   se pone lo medido aquí la primera vez que se abren (y se pone al día si
   cambia esta tabla y no se ha tocado a mano); para las demás, se mide o se
   escribe a mano.
   El driver de Overbridge, además, cambia su retraso por su cuenta: con un
   buffer pequeño tropieza y se va retrasando; con 256 (el que pide el motor
   a las Elektron) aguanta minutos, pero cada vez que se abre arranca con un
   colchón algo distinto (hasta 3,5 ms) y a veces salta un buffer entero sin
   decirlo. Lo que va clavado, por la salida analógica; lo que lo
   arreglaría, el plugin de Overbridge (pendiente).

   Sin el addon nuevo (`aparatosEntrada` en el saludo del motor) o si el motor
   no puede abrir el aparato, como antes: por DAWning.app.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { natPuedeAparatos, latClave, natAbrirAparato, natCerrarAparato, caTapa, caItemsInterfaz, entradaDefectoRotulo, openInput, desconectada, vigilarDispositivos, closeInput, tapInput, applyMonitoring, comprobarOrigen, initAudio, reabrirAudio, addBuffer, bytesOriginales, buildPeaks, picosNiveles, picosPiramide, picosReducir, picosEntrada });
Object.defineProperties(globalThis, { ENV: { get: () => ENV, enumerable: true, configurable: true }, LAT: { get: () => LAT, enumerable: true, configurable: true }, SINK_TRAZA: { get: () => SINK_TRAZA, set: v => { SINK_TRAZA = v; }, enumerable: true, configurable: true }, ORIGEN_LIMITADO: { get: () => ORIGEN_LIMITADO, set: v => { ORIGEN_LIMITADO = v; }, enumerable: true, configurable: true }, MC: { get: () => MC, enumerable: true, configurable: true }, BUFFERS: { get: () => BUFFERS, enumerable: true, configurable: true }, ORIG: { get: () => ORIG, enumerable: true, configurable: true }, tamOriginal: { get: () => tamOriginal, enumerable: true, configurable: true }, BUFNAMES: { get: () => BUFNAMES, enumerable: true, configurable: true }, PK_NIVELES: { get: () => PK_NIVELES, enumerable: true, configurable: true } });
/* Lo que tarda de más un aparato y su driver no declara, medido aquí. */
const AP_RETRASO_CONOCIDO = [
  { re: /analog rytm/i, ms: 13.9, de: 'Analog Rytm por Overbridge con buffer 256, contra su salida analógica (5-dic-2026)' },
  { re: /digitone/i, ms: 7.6, de: 'Digitone por Overbridge con buffer 256, contra su salida analógica (5-dic-2026)' },
  { re: /analog (four|keys)/i, ms: 12.3, de: 'Analog Four por Overbridge con buffer 256, contra su salida analógica: 10,5 y 14,0 ms en dos aperturas (5-dic-2026)' },
  { re: /analog heat/i, ms: 5.3, de: 'Analog Heat por Overbridge con buffer 256 (canales 3 y 4, lo procesado), contra su salida analógica (5-dic-2026)' }
];
function natPuedeAparatos() { return !!(ctx && ctx.__nativo && ctx.motorInfo && ctx.motorInfo.aparatosEntrada); }
/* La clave de las medidas de latencia de una entrada (LATMED.ent). */
function latClave(k) { k = k || 'default'; const i = INPUTS.get(k); return i && i.apar ? k + '@motor' : k; }
async function natAbrirAparato(key, uid) {
  const c = ctx, r = await c.__abrirAparato(uid);
  if (c !== ctx) { try { c.__cerrarAparato(uid); } catch (e) { globalThis.calla?.(e) } throw new Error(T('El motor ha cambiado mientras se abría la entrada')); }
  const ch = Math.max(1, Math.min(CA_MAX_CANALES, r.canales | 0));
  const node = ctx.__entradaAparato(uid, ch), split = ctx.createChannelSplitter(ch);
  node.connect(split);
  /* Como con las de DAWning.app: una ganancia a cero hasta la salida lo
     mantiene en marcha aunque nadie lo escuche, para que el lector mida su
     margen (el primer segundo) antes de que se grabe nada. */
  const muda = ctx.createGain(); muda.gain.value = 0;
  node.connect(muda); muda.connect(ctx.destination);
  const base = (ctx.motorInfo && ctx.motorInfo.latEntrada) || 0;
  const o = {
    stream: null, src: node, split, chCount: ch, chMax: ch, label: r.nombre || uid, id: key, diario: [],
    latencia: base + (+r.extra || 0), apar: { uid, muda, sr: r.sr, buffer: r.buffer, extra: +r.extra || 0, ctx }
  };
  node.onlatencia = x => { o.apar.extra = +x || 0; o.latencia = base + o.apar.extra; };
  INPUTS.set(key, o);
  /* Lo conocido, la primera vez; y al día si la tabla cambia y nadie lo ha retocado (`auto`). */
  const lk = key + '@motor', cono = AP_RETRASO_CONOCIDO.find(x => x.re.test(o.label)), ya = LATMED.ent[lk];
  if (cono && (!ya || (ya.como === 'conocido' && ya.ms === ya.auto && ya.auto !== cono.ms))) {
    LATMED.ent[lk] = { ms: cono.ms, auto: cono.ms, como: 'conocido', nombre: o.label, fecha: new Date().toISOString().slice(0, 10), de: cono.de };
    latMedGuardar();
  }
  return o;
}
function natCerrarAparato(o) {
  try { o.apar.muda.disconnect(); } catch (e) { globalThis.calla?.(e) }
  try { o.src.disconnect(); } catch (e) { globalThis.calla?.(e) }
  /* Al motor que la abrió (con un motor nuevo, el viejo ya se ha cerrado con todo lo suyo). */
  try { if (o.apar.ctx === ctx && ctx && ctx.__nativo) ctx.__cerrarAparato(o.apar.uid); } catch (e) { globalThis.calla?.(e) }
}
Object.assign(EN, {
  'El motor ha cambiado mientras se abría la entrada': 'The engine changed while the input was opening',
  'el motor no contesta': 'the engine does not respond',
  'lo que el aparato no declara': 'what the device does not declare',
  'por el motor': 'through the engine'
});
Object.assign(CATALA, {
  'El motor ha cambiado mientras se abría la entrada': 'El motor ha canviat mentre s’obria l’entrada',
  'el motor no contesta': 'el motor no respon',
  'lo que el aparato no declara': 'el que l’aparell no declara',
  'por el motor': 'pel motor'
});

/* ¿Tapa este aparato del servidor a una interfaz de Chrome? La misma máquina
   saldría dos veces: con dos canales y con todos. «Symphony I/O : USB Audio
   (0c60:0010)» en Chrome es «Symphony I/O : USB Audio» en Core Audio. */
function caTapa(label) {
  if (!label || CA.estado !== 'listo') return false;
  const l = label.replace(/^Predeterminad[oa] - /, '');
  if (l !== label) return false;            // la predeterminada del sistema se queda
  return CA.disp.some(d => l === d.nombre || l.startsWith(d.nombre + ' ('));
}
/* Las líneas del menú IN (y del de ExtInsert) con los aparatos del servidor. */
function caItemsInterfaz(it, actual, elegir, opcion) {
  if (CA.estado !== 'listo' || !CA.disp.length) return;
  it.push('Con todos sus canales · DAWning.app');
  CA.disp.forEach(d => it.push(opcion(d.nombre + ' · ' + Math.min(CA_MAX_CANALES, d.canales) + ' ' + T('canales'),
    actual === 'ca:' + d.uid, () => elegir('ca:' + d.uid), inMedHtml('ca:' + d.uid, -1, 1))));
}
Object.assign(EN, {
  'Con todos sus canales · DAWning.app': 'With all their channels · DAWning.app',
  'DAWning.app ha dejado de contestar': 'DAWning.app has stopped responding',
  'DAWning.app no contesta': 'DAWning.app does not respond',
  'Esta entrada la lee DAWning.app con todos sus canales: abre DAWning desde DAWning.app.': 'This input is read by DAWning.app with all its channels: open DAWning from DAWning.app.',
  'No se encuentra el aparato: ¿está encendido y conectado?': 'The device cannot be found: is it on and connected?',
  'todo ceros en los dos primeros segundos: o no suena nada, o macOS no ha dado el micrófono a DAWning (Ajustes del Sistema ▸ Privacidad y seguridad ▸ Micrófono).': 'all zeros in the first two seconds: either nothing is playing, or macOS has not given the microphone to DAWning (System Settings ▸ Privacy & Security ▸ Microphone).'
});

/* Con el motor nativo, getUserMedia daría silencio (su audio vive en Chrome).
   Una entrada elegida en la lista de Chrome se busca por su nombre entre los
   aparatos de Core Audio —«Symphony I/O : USB Audio (0c60:0010)» es
   «Symphony I/O : USB Audio»; la predeterminada, «Predeterminado - X», es X— y
   se abre como esa (fase 3c), con la clave de Chrome. */
async function natAbrirEntradaChrome(key) {
  const d = (DEVLIST.in || []).find(x => x.deviceId === key) || (key === 'default' ? (DEVLIST.in || []).find(x => x.deviceId === 'default') : null);
  const nom = ((d && d.label) || '').replace(/^(Predeterminad[oa]|Default) - /, '').replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '');
  const mi = ctx.motorInfo || {};
  let uid = nom && mi.aparato === nom && mi.entradas ? mi.uid : null;
  if (!uid && nom && (await caListo(3000))) { const c = CA.disp.find(x => x.nombre === nom); if (c) uid = c.uid; }
  if (!uid) throw new Error(T('Con el motor nativo, esta entrada no se encuentra en Core Audio: elígela en el grupo «Con todos sus canales».'));
  const o = await caAbrirEntrada('ca:' + uid);
  INPUTS.delete('ca:' + uid); o.id = key; INPUTS.set(key, o);
  return o;
}
/* EL DISPOSITIVO DE ENTRADA (12-dic-2026). Lord Labsubs: «Me parece más
   coherente cómo lo hace Ableton Live»: en Audio ▸ Ajustes de audio…, bajo
   Motor de audio, «Dispositivo de entrada» y «Dispositivo de salida», y la
   entrada puede ser otro aparato que la salida. La pista que no elige otra
   interfaz en su botón IN (`input.dev` vacío, la clave 'default') abre ESE:
   con el motor nativo, el aparato de Core Audio de `AUD.motorEntrada` (por el
   motor, como una entrada de otro aparato si no es el de salida); con el de
   Chrome, el `deviceId` de `AUD.inputId`. Vacíos, la predeterminada del
   sistema, como antes. Antes el desplegable «Entrada por defecto» guardaba
   `AUD.inputId` y nadie lo leía. */
async function natAbrirEntradaDefecto() {
  const uid = AUD.motorEntrada, k = 'ca:' + uid, antes = INPUTS.get(k);
  const o = await caAbrirEntrada(k);
  /* Si otra pista ya tenía abierto ese aparato por su nombre, sigue con el suyo. */
  if (antes && antes !== o) INPUTS.set(k, antes); else INPUTS.delete(k);
  o.id = 'default'; INPUTS.set('default', o);
  return o;
}
/* El rótulo de la entrada por omisión en los menús IN y de ExtInsert. */
function entradaDefectoRotulo() {
  const conf = ctx && ctx.__nativo && !ctx.motorWeb ? AUD.motorEntrada : AUD.inputId;
  if (!conf) return T('Predeterminada del sistema');
  const o = INPUTS.get('default');
  return T('Dispositivo de entrada') + (o && o.label ? ' · ' + o.label : '');
}
async function openInput(devId) {
  const key = devId || 'default';
  if (INPUTS.has(key)) return INPUTS.get(key);
  if (key.startsWith('ca:')) return caAbrirEntrada(key);   // ENTRADAS DE DAWNING.APP
  /* Chrome en varios hilos (motor-web-pagina.js) abre las entradas como el
     motor de Chrome, con getUserMedia: no hay Core Audio. */
  if (ctx && ctx.__nativo && !ctx.motorWeb) {
    if (key === 'default' && AUD.motorEntrada) {
      try { return await natAbrirEntradaDefecto(); }
      catch (e) { console.warn('dispositivo de entrada ' + AUD.motorEntrada + ': ' + (e && e.message || e) + ' · se usa la del sistema'); }
    }
    return natAbrirEntradaChrome(key);
  }
  if (!ENV.canDevices) throw new Error('Este navegador no expone mediaDevices');

  const diario = [];
  let neg;
  try { neg = await negociarCanales(devId || AUD.inputId || undefined, diario); }
  catch (e) {
    /* El dispositivo de entrada guardado ya no está: la del sistema. */
    if (devId || !AUD.inputId) throw new Error(motivoGUM(e));
    try { neg = await negociarCanales(undefined, diario); }
    catch (e2) { throw new Error(motivoGUM(e2)); }
  }

  const chCount = Math.max(1, Math.min(32, neg.got || 2));
  const src = ctx.createMediaStreamSource(neg.stream);
  const split = ctx.createChannelSplitter(chCount);
  try { src.channelCountMode = 'explicit'; src.channelCount = chCount; } catch (e) { globalThis.calla?.(e) }
  src.connect(split);
  /* Latencia de captura declarada por la propia pista, en segundos. No todos
     los navegadores la exponen; cuando no está, vale 0 y la compensación se
     queda con lo que sí se sabe. */
  let latEnt = 0;
  try { const st = neg.track.getSettings ? neg.track.getSettings() : null; if (st && st.latency) latEnt = +st.latency || 0; } catch (e) { globalThis.calla?.(e) }
  const o = {
    stream: neg.stream, src, split, chCount, chMax: Math.max(neg.tope, chCount),
    label: neg.track.label || 'Entrada', id: key, diario, latencia: latEnt
  };
  INPUTS.set(key, o);
  /* Desenchufar la interfaz dejaba un stream muerto sin que nada se enterase:
     la monitorización enmudecía en silencio. */
  neg.track.onended = () => { if (INPUTS.get(key) === o) desconectada(key, o.label); };
  await refreshDevices();
  return o;
}

/* La interfaz abierta ha desaparecido */
function desconectada(key, label) {
  /* Si hay una toma en marcha por esa entrada, se apunta CUÁNTO se había
     capturado hasta este momento. A partir de aquí el grabador sigue recibiendo
     bloques —de silencio, porque su fuente ya no existe— y sin esta marca
     `finishRec` los daba por buenos y el clip acababa con minutos de nada
     pegados al final de lo que sí se tocó. */
  const cortadas = [];
  if (REC) REC.audio.forEach(e => {
    if (e.key !== key || e.cortado != null) return;
    e.cortado = e.nativo ? (e.nFrames || 0) : e.chunks.reduce((a, c) => a + c[0].length, 0);
    cortadas.push(e.t.name);
  });
  closeInput(key);
  P.tracks.forEach(t => { if (t.input && (t.input.dev || 'default') === key) t.input.mon = false; });
  applyMonitoring();
  renderMixer();
  toast(T('Se ha desconectado ') + (label || 'la interfaz de entrada')
    + (cortadas.length ? ' · grabando ' + cortadas.join(', ') + ': la toma se corta ahí' : ''), 7000);
}

/* Una interfaz enchufada después de cargar la página no aparecía nunca: no
   había ningún `devicechange` en todo el archivo, y la lista sólo se releía
   al abrir una entrada o al pulsar «Detectar interfaces…». */
function vigilarDispositivos() {
  if (!ENV.canDevices || !navigator.mediaDevices.addEventListener) return;
  let pendiente = false;
  navigator.mediaDevices.addEventListener('devicechange', async () => {
    if (pendiente) return;
    pendiente = true;
    // el sistema emite varios eventos seguidos al enchufar algo
    setTimeout(async () => {
      pendiente = false;
      const antes = DEVLIST.in.map(d => d.deviceId).join('|');
      await refreshDevices().catch(e => { globalThis.calla?.(e) });
      if (REAB.sinNativo && AUD.motor === 'nativo' && ctx && !ctx.__nativo) reabrirAudio('vuelve', ctx);
      [...INPUTS.keys()].forEach(k => {
        if (k === 'default' || k.startsWith('ca:')) return;   // las del servidor las vigila él
        if (!DEVLIST.in.some(d => d.deviceId === k)) desconectada(k, INPUTS.get(k).label);
      });
      if (DEVLIST.in.map(d => d.deviceId).join('|') !== antes) {
        const n = DEVLIST.in.length;
        toast(T('Entradas de audio detectadas: ') + n, 3500);
      }
    }, 400);
  });
}
function closeInput(key) {
  const o = INPUTS.get(key); if (!o) return;
  if (o.ca || o.apar) caCerrarEntrada(o);
  try { o.src.disconnect(); if (o.stream) o.stream.getTracks().forEach(t => t.stop()); } catch (e) { globalThis.calla?.(e) }
  INPUTS.delete(key);
}
/* Devuelve un nodo con el canal (o par) que pide una pista */
/* Toma de un canal —o de un par— de una interfaz de entrada.
   `cleanup` sólo cortaba la SALIDA del nodo. La conexión de entrada
   —`split.connect(m, ch, 0)`— seguía viva, y un nodo conectado no lo recoge
   nadie: el splitter de la interfaz retiene la referencia para siempre. Como
   `applyMonitoring` cuelga de `E.onRebuild`, cada añadir o quitar un
   dispositivo, y cada deshacer, dejaba un merger nuevo enganchado.
   Ahora se corta por los dos lados. */
function tapInput(inp, ch, stereo) {
  if (stereo && ch + 1 < inp.chCount) {
    const m = ctx.createChannelMerger(2);
    inp.split.connect(m, ch, 0); inp.split.connect(m, ch + 1, 1);
    return {
      node: m, nch: 2, cleanup: () => {
        try { inp.split.disconnect(m, ch, 0); } catch (e) { globalThis.calla?.(e) }
        try { inp.split.disconnect(m, ch + 1, 1); } catch (e) { globalThis.calla?.(e) }
        try { m.disconnect(); } catch (e) { globalThis.calla?.(e) }
      }
    };
  }
  const g = ctx.createGain(), c0 = Math.min(ch, inp.chCount - 1);
  inp.split.connect(g, c0, 0);
  return {
    node: g, nch: 1, cleanup: () => {
      try { inp.split.disconnect(g, c0, 0); } catch (e) { globalThis.calla?.(e) }
      try { g.disconnect(); } catch (e) { globalThis.calla?.(e) }
    }
  };
}

/* Monitorización: enruta la entrada viva a la cadena de la pista */
const MON = new Map();         // trackId → cleanup
function applyMonitoring() {
  MON.forEach(fn => fn()); MON.clear();
  P.tracks.forEach(t => {
    if (t.type !== 'audio' || !t.input || !t.input.mon) return;
    const inp = INPUTS.get(t.input.dev || 'default'); if (!inp) return;
    const h = E.nodes.get(t.id); if (!h) return;
    const tap = tapInput(inp, t.input.ch | 0, !!t.input.stereo);
    tap.node.connect(h.in);
    MON.set(t.id, tap.cleanup);
  });
}

/* ---------- diagnóstico del entorno ---------- */
const ENV = {
  get file() { return location.protocol === 'file:'; },
  get secure() { return window.isSecureContext === true; },
  get canDevices() { return !!(navigator.mediaDevices && navigator.mediaDevices.enumerateDevices); },
  get canSink() { return typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype; },
  /* Chrome y derivados pasan todo getUserMedia por WebRTC, que tiene un tope
     de dos canales de captura cableado. Se distingue de Firefox para poder
     decirlo cuando toca. */
  get chromium() { return /Chrome\/|Chromium\/|Edg\//.test(navigator.userAgent) && !/Firefox\//.test(navigator.userAgent); }
};

/* ---------- audio ---------- */
const LAT = { 128: 0.003, 256: 0.006, 512: 0.011, 1024: 0.023, 2048: 0.046 };
/* Cómo se ha creado el contexto y qué ha dicho cada paso. Lo lee el
   diagnóstico de salidas: sin esto, cuatro causas distintas producen el mismo
   «solo hay una salida estéreo». */
let SINK_TRAZA = [];


/* ---------- ¿desde dónde se ha abierto DAWning? ----------
   Si el navegador no da identificadores de dispositivo, no hay forma de elegir
   interfaz: ni entrada, ni salida, ni salidas independientes. Los desplegables
   de Ajustes se quedan con «Predeterminada del sistema» y el contexto nace
   sobre la salida por defecto del sistema, con sus dos canales. Eso NO es un
   fallo de DAWning y conviene decirlo donde se vea. */
let ORIGEN_LIMITADO = false;
async function comprobarOrigen() {
  let anon = false;
  if (ENV.canDevices) {
    try {
      const dv = await navigator.mediaDevices.enumerateDevices();
      const con = dv.filter(d => (d.kind === 'audioinput' || d.kind === 'audiooutput') && d.deviceId);
      anon = dv.length > 0 && !con.length;
    } catch (e) { anon = true; }
  }
  ORIGEN_LIMITADO = anon || !ENV.secure;
  const el0 = $('#origen');
  if (!ORIGEN_LIMITADO) { el0.classList.remove('on'); return; }

  /* EN file:// NO SE AVISA DE NADA (16-sep-2026, Lord Labsubs). Abrir el
     archivo con doble clic es un uso legítimo —y es hacia donde va DAWning,
     que será una aplicación autónoma—, así que una franja ámbar fija diciendo
     lo que NO se puede hacer no aportaba nada y despistaba a quien sólo venía
     a probarlo: lo primero que veía era una advertencia sobre algo que no
     había pedido. Lo que ese origen impide sigue contado entero —y sin
     recortes— en Audio ▸ Salidas y escucha…, en el diagnóstico de salidas
     y en la guía, que es donde se mira cuando hace falta.
     `ORIGEN_LIMITADO` se sigue calculando: lo consultan los dos sitios de
     arriba. Lo que desaparece es la franja, no el conocimiento. */
  if (ENV.file) { el0.classList.remove('on'); return; }

  /* Queda el único caso que tiene arreglo AQUÍ MISMO, con su botón al lado:
     origen servido y permiso de micrófono sin conceder. Cuidado con lo que se
     afirma, eso sí: que no se pueda ELEGIR interfaz no significa que no haya
     salidas independientes. `maxChannelCount` no necesita permiso ni
     identificador —sale del dispositivo sobre el que nace el contexto—, así
     que si tu interfaz es la predeterminada del sistema sus salidas aparecen
     igual. Decir lo contrario mandaba a montar un servidor a quien no lo
     necesitaba. */
  const multi = E && E.nOut > 2;
  const canales = (ctx && ctx.destination) ? ctx.destination.maxChannelCount : 2;
  el0.innerHTML = `<div>
      <b>No puedes elegir tu interfaz de audio todavía.</b>
      Falta el permiso de micrófono, que es lo que hace que el navegador revele los nombres e identificadores de las interfaces —también las de salida—.
      ${multi
        ? `<br><b>Tus salidas independientes sí funcionan</b> (${E.nOut} canales): DAWning está en la
           salida predeterminada del sistema y resulta ser la buena. Lo único bloqueado es
           <b>cambiar de interfaz</b> desde aquí, y la <b>grabación</b>.`
        : `<br>La salida predeterminada del sistema solo ofrece <b>${canales} canales</b>, y por eso no
           hay salidas independientes. <b>Vía rápida:</b> pon tu interfaz como salida predeterminada
           del sistema —en macOS, ⌥ clic en el icono de volumen— y recarga; no hace falta nada más.`}
      <br>Componer, editar, mezclar y exportar funcionan igual en cualquier caso.
    </div>
    <div class="oacc"></div>`;
  const acc = el0.querySelector('.oacc');
  {
    const b = el('button', 'pill', 'Conceder permiso');
    b.onclick = async () => {
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        st.getTracks().forEach(t => t.stop());
        await refreshDevices(); await comprobarOrigen();
        toast('Permiso concedido · vuelve a elegir tu interfaz en Audio ▸ Ajustes de audio…', 6000);
      } catch (e) { toast(motivoGUM(e), 7000); }
    };
    acc.appendChild(b);
  }
  const x = el('button', 'pill', 'Ocultar');
  x.onclick = () => el0.classList.remove('on');
  acc.appendChild(x);
  el0.classList.add('on');
}

/* ¿Sigue conectada la salida que se guardó? true / false / null si no se puede
   saber (enumeración anonimizada, o navegador sin mediaDevices). */
async function salidaDisponible(id) {
  if (!id || !ENV.canDevices) return null;
  try {
    const dv = await navigator.mediaDevices.enumerateDevices();
    const outs = dv.filter(d => d.kind === 'audiooutput' && d.deviceId);
    if (!outs.length) return null;          // sin permiso no hay identificadores
    return outs.some(d => d.deviceId === id);
  } catch (e) { return null; }
}

/* UNA APERTURA CADA VEZ (26-dic-2026). Con un proyecto grande, abrir puede
   tardar segundos (al cambiar de frecuencia se decodifica todo otra vez). Si
   entremedias se volvía a pedir (otro Aplicar, un aparato que se va), la
   segunda dejaba `ctx` a null debajo de la primera, y salía «El motor de
   audio no arrancó» con el motor abriéndose bien. Ahora la primera se deja en
   cuanto puede y la segunda empieza cuando ha acabado; las dos vuelven
   cuando el motor está abierto con lo último que se ha pedido. */
const ABR = { vez: 0, fin: null };
async function initAudio() {
  const vez = ++ABR.vez, antes = ABR.fin;
  let mia = ABR.fin = (async () => {
    if (antes) try { await antes; } catch (e) { globalThis.calla?.(e) }
    if (vez === ABR.vez) await abrirAudio(() => vez !== ABR.vez);
  })();
  for (;;) {
    try { await mia; } catch (e) { if (mia === ABR.fin) throw e; }
    if (mia === ABR.fin) return;
    mia = ABR.fin;
  }
}
/* `otra()`: ya se ha pedido abrir otra vez, y ésta no hace falta acabarla. */
async function abrirAudio(otra) {
  if (ctx) { try { await ctx.close(); } catch (e) { globalThis.calla?.(e) } }
  SINK_FALLO = null; SINK_TRAZA = [];

  /* EL PUNTO CLAVE DE TODO ESTO.
     `AudioDestinationNode.maxChannelCount` se fija cuando NACE el contexto, a
     partir del dispositivo de salida que tenga en ese momento. `setSinkId()`
     sobre un contexto ya creado mueve el audio a otra interfaz, pero NO
     renegocia los canales del destino: sigue valiendo lo que valiera al
     construirlo. Antes se creaba el contexto sobre la salida predeterminada
     del sistema y se llamaba a setSinkId después, así que elegir una interfaz
     de 16 salidas no servía de nada si el predeterminado del sistema era
     estéreo — y sí funcionaba, por casualidad, cuando la interfaz YA era la
     predeterminada, porque entonces el contexto nacía sobre ella.
     Chrome admite `sinkId` en el propio constructor: así el contexto nace
     sobre la interfaz elegida y maxChannelCount es el suyo desde el principio.
     Es lo que hace Seraktor, y por eso allí las salidas independientes salen
     sin más. setSinkId se conserva sólo como plan B. */
  const Ctor = window.AudioContext || window.webkitAudioContext;
  const opts = { sampleRate: AUD.sr, latencyHint: LAT[AUD.buffer] || 0.011 };
  /* EL BLOQUE DE PROCESO (30-nov-2026, fase 1 del motor nativo): Chrome 153
     admite `renderSizeHint`, y los procesadores dan lo mismo con cualquier
     bloque (`probar_cuanto`). Sólo se pide si no es el de siempre; un Chrome
     que no lo conoce lo ignora y sigue en 128. Lo que da de verdad está en
     `ctx.renderQuantumSize`. La exportación no lo usa: renderiza en 128. */
  if (AUD.bloque && AUD.bloque !== 128) opts.renderSizeHint = AUD.bloque;

  /* El id guardado hay que comprobarlo contra la lista real: el constructor
     ACEPTA un sinkId inexistente sin rechistar —y `ctx.sinkId` devuelve
     tal cual lo que le pediste—, así que ese valor no vale para saber si de
     verdad se aplicó. Si la interfaz ya no está, mejor no pasarla: el audio
     iría a un dispositivo fantasma y no sonaría nada. */
  if (AUD.outputId) {
    const existe = await salidaDisponible(AUD.outputId);
    if (existe === false) {
      SINK_FALLO = 'la interfaz guardada no aparece entre los dispositivos de salida';
      SINK_TRAZA.push('salida guardada «' + AUD.outputId.slice(0, 12) + '…» → no está conectada');
    } else {
      opts.sinkId = AUD.outputId;
      SINK_TRAZA.push('salida guardada «' + AUD.outputId.slice(0, 12) + '…» → '
        + (existe === true ? 'presente' : 'no se pudo comprobar, se intenta igual'));
    }
  }

  /* EL MOTOR NATIVO (fase 3, DAWning para Mac): si está elegido y existe,
     el contexto es el suyo; si no arranca, el de Chrome, avisando. */
  ctx = null;
  if (AUD.motor === 'nativo' && window.dawningNativo && window.dawningNativo.abrirMotor) {
    try {
      ctx = await abrirContextoNativo();
      SINK_TRAZA.push('motor nativo → ' + ctx.motorInfo.aparato + ' · buffer ' + ctx.motorInfo.B + ' · ' + ctx.motorInfo.sr + ' Hz');
    } catch (e) {
      ctx = null;
      setTimeout(() => toast(T('El motor nativo no ha arrancado: ') + (e.message || e) + '. ' + T('Suena el de Chrome.'), 8000), 1200);
    }
  }
  /* EL MOTOR EN VARIOS HILOS (16-dic-2026, motor-web-pagina.js): en Chrome,
     con la página aislada; si no arranca, el de siempre, avisando. */
  if (!ctx && AUD.motor === 'hilos' && !window.dawningNativo && globalThis.crossOriginIsolated && abrirContextoNativo.web) {
    try {
      ctx = await abrirContextoNativo.web({ sampleRate: opts.sampleRate, sinkId: opts.sinkId });
      SINK_TRAZA.push('motor en varios hilos → ' + ctx.motorInfo.hilos + ' hilos · ' + ctx.motorInfo.sr + ' Hz · anillo ' + ctx.motorInfo.anillo);
    } catch (e) {
      ctx = null;
      setTimeout(() => toast(T('El motor en varios hilos no ha arrancado: ') + (e.message || e) + '. ' + T('Suena el de Chrome.'), 8000), 1200);
    }
  }
  if (!ctx) try {
    ctx = new Ctor(opts);
    SINK_TRAZA.push('constructor' + (opts.sinkId ? ' CON sinkId' : ' sin sinkId')
      + ' → maxChannelCount ' + ctx.destination.maxChannelCount);
  } catch (e) {
    SINK_FALLO = (e && (e.name + ': ' + e.message)) || 'no se pudo seleccionar';
    SINK_TRAZA.push('constructor con sinkId → ' + SINK_FALLO);
    delete opts.sinkId;
    ctx = new Ctor(opts);
    SINK_TRAZA.push('constructor sin sinkId → maxChannelCount ' + ctx.destination.maxChannelCount);
  }

  /* Plan B para navegadores que no implementan la opción del constructor: se
     detecta porque el contexto ni siquiera tiene la propiedad `sinkId`. Ahí
     setSinkId es lo único que hay, aunque no suba los canales. */
  if (AUD.outputId && !SINK_FALLO && !('sinkId' in ctx) && ctx.setSinkId) {
    const antes = ctx.destination.maxChannelCount;
    try {
      await ctx.setSinkId(AUD.outputId);
      SINK_TRAZA.push('setSinkId (plan B, sin opción en el constructor) → maxChannelCount '
        + antes + ' → ' + ctx.destination.maxChannelCount);
    } catch (e) {
      SINK_FALLO = (e && (e.name + ': ' + e.message)) || 'no se pudo seleccionar';
      SINK_TRAZA.push('setSinkId (plan B) → ' + SINK_FALLO);
    }
  }
  if (SINK_FALLO) {
    /* El id se conserva: si la vuelve a enchufar, se recupera sola. */
    setTimeout(() => toast(T('No se pudo usar la salida elegida (') + SINK_FALLO
      + '). Se usa la predeterminada del sistema.', 7000), 1200);
  }

  E = new Engine(ctx, P);
  await E.init();
  /* La monitorización y la ruta de los ExtInsert (ver EXTINSERT · la ruta,
     medir y grabar la vuelta): las dos cuelgan de nodos que el grafo nuevo
     ya no tiene. */
  E.onRebuild = () => { applyMonitoring(); extConectar(); if (typeof pdGuiRevisar === 'function') pdGuiRevisar(); };
  E.setBitDepth(AUD.bits);
  SINK_TRAZA.push('motor abierto → ' + E.nOut + ' canal(es), ' + E.nPares + ' par(es)'
    + (E.motivoSalidas ? ' · ' + E.motivoSalidas : ''));
  // el contexto es nuevo: las entradas abiertas ya no sirven
  [...INPUTS.keys()].forEach(closeInput); MON.clear();

  // Re-decodificar a la frecuencia nueva todo lo que tenga archivo original.
  // Lo que no lo tenga (grabaciones, copias invertidas) se convierte igualmente
  // en tiempo real dentro del motor de warp, con interpolación.
  let redec = 0, interp = 0;
  for (const [id, buf] of [...BUFFERS.entries()]) {
    if (otra()) return;
    if (buf.disco || buf.sampleRate === ctx.sampleRate) continue;    // del disco: lo convierte el motor
    const o = ORIG.get(id);
    const ob = o ? await bytesOriginales(id) : null;
    if (ob) {
      try {
        const nb = await decodificarAudio(ob.slice(0).buffer, o.name);
        BUFFERS.set(id, nb); buildPeaks(id, nb); redec++;
        continue;
      } catch (e) { globalThis.calla?.(e) }
    }
    interp++;
  }
  BUFFERS.forEach((b, id) => E.registerBuffer(id, b));
  if (redec || interp) setTimeout(() => toast(
    `${redec} audio(s) re-decodificados a ${ctx.sampleRate} Hz` +
    (interp ? ` · ${interp} convertidos en tiempo real` : ''), 5000), 900);
  await refreshDevices().catch(e => { globalThis.calla?.(e) });
  renderAll();
}
/* ---- EL AUDIO, OTRA VEZ (26-dic-2026, revisión del motor) ----
   El motor nativo vigila su aparato (`vigilar`, en _mac/motor/motor.js) y la
   carcasa, su proceso. Si se pierde el aparato, si otro programa le cambia
   la frecuencia, si cambia la salida del sistema o si el motor se cae, se
   vuelve a abrir solo, donde iba: antes DAWning se quedaba mudo hasta pasar
   por Ajustes de audio ▸ Aplicar.
   · Sonando, sigue sonando desde donde estaba. Grabando, la toma se cierra
     ahí (lo grabado se queda) y no se vuelve a grabar sola.
   · Lo que no corre prisa espera a que se pare: que vuelva el aparato
     elegido (mientras suena por otro), y cambiar de salida del sistema
     mientras se graba.
   · Tres veces en dos minutos como mucho: algo que falla cada vez no se
     arregla insistiendo. Entonces se dice, y queda Ajustes de audio.
   `c` es el contexto que avisa: el de uno que ya no es el que suena, nada. */
const REAB = { en: false, veces: [], espera: 0, sinNativo: false };
const REAB_MAX = 3, REAB_VENTANA = 120000;
async function reabrirAudio(por, c, aparato) {
  if (c && c !== ctx) return;
  const grabando = () => !!(V.rec || REC || LZREC.size || LZSOB.ses.size);
  if (REAB.en) return;
  if ((por === 'vuelve' && (E.playing || grabando())) || (por === 'defecto' && grabando())) {
    clearTimeout(REAB.espera); REAB.espera = setTimeout(() => reabrirAudio(por, c, aparato), 1000);
    return;
  }
  clearTimeout(REAB.espera);
  const ahora = performance.now();
  REAB.veces = REAB.veces.filter(t => ahora - t < REAB_VENTANA);
  if (REAB.veces.length >= REAB_MAX) { toast(T('El audio se ha parado otra vez: mira el aparato y vuelve a abrirlo en Audio ▸ Ajustes de audio… ▸ Aplicar'), 15000); return; }
  REAB.veces.push(ahora); REAB.en = true;
  if (por === 'caido' && ctx) ctx.caido = true;      // nadie va a contestar: no se le espera
  try {
    const sonaba = E.playing, tomas = grabando(), pos = sonaba ? E.position() : E.startBeat;
    if (sonaba || tomas) {
      const cerrada = REC ? new Promise(r => { REC_ACABADA.push(r); setTimeout(r, 9000); }) : null;
      stop();
      if (cerrada) await cerrada;
    }
    await initAudio();
    E.startBeat = pos; setPlayhead();
    REAB.sinNativo = AUD.motor === 'nativo' && !(ctx && ctx.__nativo);
    const donde = ctx && ctx.__nativo ? ctx.motorInfo.aparato : T('la salida del sistema');
    const t = por === 'fuera' ? T('Se ha desconectado {a}. El audio sigue por {b}.') : por === 'frecuencia' ? T('Otro programa ha cambiado {a}. El audio se ha vuelto a abrir por {b}.')
      : por === 'defecto' ? T('La salida del sistema es ahora {b}.') : por === 'vuelve' ? T('{b} ha vuelto: el audio sale otra vez por ahí.')
        : por === 'parado' ? T('{a} se había parado. El audio se ha vuelto a abrir por {b}.') : T('El motor de audio se ha caído y se ha vuelto a abrir por {b}.');
    toast(t.replace('{a}', aparato || T('el aparato')).replace('{b}', donde) + (tomas ? ' ' + T('La toma se ha cerrado ahí.') : ''), 9000);
    if (sonaba && !tomas) play();
  } catch (e) { bootError(e); }
  finally { REAB.en = false; }
}
/* La carcasa: el proceso del motor se ha muerto solo (main.js, `motor-caido`). */
addEventListener('message', e => { if (e.source === window && e.data && e.data.dawningMotorCaido && ctx && ctx.__nativo && !ctx.motorWeb) reabrirAudio('caido', ctx); });
/* ==== MEDIDOR DE CARGA ====
   (6-dic-2026, a petición de Lord Labsubs) CPU, RAM y disco, a la derecha
   del zoom. Vuelve con lo que le faltó al de antes (ver la nota de abajo):
   con el MOTOR NATIVO de DAWning para Mac, la carga del hilo de audio sí se
   ve, porque la mide el propio hilo (hilo.js, `medirCarga`).
   · CPU: lo que tarda en calcularse el bloque respecto de lo que dura, de
     media y su pico (la raya), contando la espera a los demás hilos: a 100 %
     el bloque no llega a tiempo y se oye. Es lo que miden los DAW con su
     medidor de CPU, no el % del Mac. Sin motor nativo, la `renderCapacity`
     de Chrome si la tiene (la misma medida, desde su hilo de audio); si no,
     en la app, la CPU de todos los procesos de DAWning sobre el total del
     Mac (y la cifra lo dice en su título).
   · RAM: la memoria de DAWning entero —la carcasa y sus procesos, motor y
     plugins incluidos— y la barra, sobre la del Mac. En el navegador, sólo
     el montón de JavaScript de la página (performance.memory, Chrome).
   · Disco: lo que leen los discos del Mac, en MB/s, y la barra, el tiempo
     que pasa leyendo el más ocupado. En el navegador no existe.
   La carcasa lo da con `dawningNativo.sistema()` (main.js, `ps` e `ioreg`).
   Se lee cada segundo y nada si la ventana está oculta. */
const MC = { sis: null, pidiendo: false, rc: null, ctxRC: null, asa: undefined, ruta: '', rutaAbierta: '' };
/* El disco es el DEL PROYECTO: la carcasa lo saca de una ruta suya (ver
   `discoDe` en main.js). La ruta, de la carpeta del proyecto (un archivo de
   dentro), del paquete o, si se abrió con doble clic, de lo abierto
   (`rutaAbierta`, lo apunta alAbrirArchivo). Se vuelve a buscar sólo cuando
   cambia el asa. Sin ninguna, la carcasa usa la carpeta de DAWning. */
async function mcRuta(N) {
  if (typeof N.rutaDe !== 'function') return '';
  const h = PROJDIR || PROJPACK || null;
  if (h !== MC.asa) {
    MC.asa = h; MC.ruta = '';
    try {
      if (PROJDIR) { for await (const x of PROJDIR.values()) if (x.kind === 'file') { MC.ruta = N.rutaDe(await x.getFile()); break; } }
      else if (PROJPACK) MC.ruta = N.rutaDe(await PROJPACK.getFile());
    } catch (e) { MC.ruta = ''; }
  }
  return MC.ruta || (h ? '' : MC.rutaAbierta || '');
}
const mcNum = (x, d) => { const s = x.toFixed(d); return IDIOMA === 'en' ? s : s.replace('.', ','); };
const MC_DISCO = { es: 'Disco', en: 'Disk', ca: 'Disc' };
const mcNivel = (f, rojo) => rojo || f >= 0.9 ? 2 : f >= 0.7 ? 1 : 0;
function mcFila(k, txt, f, pico, n, titulo) {
  const v = document.getElementById('cg' + k), b = document.getElementById('cg' + k + 'B');
  if (!v || !b) return;
  if (v.textContent !== txt) v.textContent = txt;
  b.style.setProperty('--f', Math.max(0, Math.min(1, f || 0)).toFixed(3));
  if (pico != null) b.style.setProperty('--p', Math.max(0, Math.min(1, pico)).toFixed(3));
  b.classList.toggle('sinp', pico == null);
  if (b.dataset.n !== String(n)) b.dataset.n = n;
  if (k === 'Cpu') titulo += ' · ' + T('Clic: la carga de cada núcleo');
  /* El título, en las tres piezas de la fila: en el último peldaño sólo se ve la barra. */
  const rot = b.previousElementSibling;
  for (const x of [rot, b, v]) if (x && x.title !== titulo) x.title = titulo;
}
/* La renderCapacity de Chrome (AudioContext.renderCapacity), donde exista. */
function mcRenderCapacity(c) {
  if (!c || c.__nativo || MC.ctxRC === c || !c.renderCapacity) return;
  MC.ctxRC = c; MC.rc = null;
  try {
    c.renderCapacity.addEventListener('update', e => { if (MC.ctxRC === c) MC.rc = { m: e.averageLoad * 100, p: e.peakLoad * 100, u: e.underrunRatio, t: performance.now() }; });
    c.renderCapacity.start({ updateInterval: 1 });
  } catch (e) { globalThis.calla?.(e) }
}
async function medidorCarga() {
  if (document.hidden) return;
  const caja = document.getElementById('carga');
  if (!caja || !caja.offsetParent) return;
  const k = document.getElementById('cgDiscoK'), kd = MC_DISCO[IDIOMA] || MC_DISCO.es;
  if (k && k.textContent !== kd) k.textContent = kd;
  const N = window.dawningNativo, c = ctx;
  if (N && typeof N.sistema === 'function') {
    if (MC.pidiendo) return;
    MC.pidiendo = true;
    try { MC.sis = await N.sistema(await mcRuta(N)); } catch (e) { MC.sis = null; }
    MC.pidiendo = false;
  }
  const S = MC.sis, ahora = performance.now();
  nucTick(S);
  mcRenderCapacity(c);
  /* CPU */
  const cpuMac = S && S.cpu != null && S.nucleos ? S.cpu / S.nucleos : null;
  const deMac = cpuMac == null ? '' : ' · ' + T('CPU de DAWning') + ': ' + mcNum(cpuMac, 0) + ' % ' + T('del Mac') + ' (' + mcNum(S.cpu, 0) + ' % ' + T('de un núcleo') + ')';
  if (c && c.__nativo && c.carga && ahora - c.cargaT < 2500) {
    const q = c.carga, pico = Math.max(c.cargaPico || 0, q.p), tarde = c.cargaTarde || 0, pl = c.cargaPl || 0;
    c.cargaPico = 0; c.cargaTarde = 0; c.cargaPl = 0;
    const hilos = q.h && q.h.length > 1 ? ' · ' + T('hilos') + ': ' + q.h.map(x => x + ' %').join(' · ') : '';
    /* (16-dic-2026) En Chrome con varios hilos el hilo que entrega los bloques
       va holgado (lo pesado se calcula por delante en los otros): el número es
       el del hilo más ocupado, que es el que dice cuánto queda.
       (20-dic-2026, prueba con Live: el medidor marcaba 3 % con cinco núcleos
       ocupados, y Live 88 %) EN EL MAC TAMBIÉN, Y CON LOS PLUGINS. El hilo que
       entrega los bloques va holgado también en el motor nativo, y los plugins
       van en su propio proceso. El número es lo que más pesa de tres: ese
       hilo, el hilo de trabajo más ocupado y la CPU de todo DAWning sobre la
       del Mac (con los plugins; la lee main.js cada segundo). Un bloque de
       plugin perdido (el plugin no acabó a tiempo y calló) lo pone en rojo,
       como un bloque tarde. */
    const hMax = q.h && q.h.length > 1 ? Math.max(...q.h) : 0, mac = cpuMac || 0;
    const m = Math.max(q.m, hMax, mac);
    const quien = m === q.m ? '' : m === hMax ? T('El hilo del motor más ocupado') + ': ' + mcNum(hMax, 0) + ' % · ' : T('CPU de DAWning') + ': ' + mcNum(mac, 0) + ' % ' + T('del Mac') + ' · ';
    const dePl = S && S.cpuPlugins != null && S.nucleos && S.cpuPlugins > 0.5 ? ' · ' + T('plugins') + ': ' + mcNum(S.cpuPlugins / 100, 1) + ' ' + T('núcleos') : '';
    mcFila('Cpu', Math.round(m) + ' %', m / 100, Math.max(pico, m) / 100, mcNivel(m / 100, tarde > 0 || pl > 0 || pico >= 100),
      (pl ? pl + ' ' + T('bloques de plugin perdidos (el plugin no acabó a tiempo y calló): sube el búfer o quita plugins') + ' · ' : '') + quien
      + T('Carga del motor de audio: lo que tarda en calcularse cada bloque respecto de lo que dura') + ' · ' + T('media') + ' ' + mcNum(q.m, 0) + ' %, ' + T('pico') + ' ' + mcNum(pico, 0) + ' %'
      + (tarde ? ' · ' + tarde + ' ' + T('bloques tarde') : '') + hilos + deMac + dePl);
  } else if (MC.rc && ahora - MC.rc.t < 3000) {
    const q = MC.rc;
    mcFila('Cpu', Math.round(q.m) + ' %', q.m / 100, q.p / 100, mcNivel(q.m / 100, q.u > 0 || q.p >= 100),
      T('Carga del hilo de audio de Chrome') + ' · ' + T('media') + ' ' + mcNum(q.m, 0) + ' %, ' + T('pico') + ' ' + mcNum(q.p, 0) + ' %' + deMac);
  } else if (cpuMac != null) {
    mcFila('Cpu', Math.round(cpuMac) + ' %', cpuMac / 100, null, mcNivel(cpuMac / 100),
      T('CPU de todos los procesos de DAWning, sobre el total del Mac. La carga del hilo de audio sólo se ve con el motor nativo') + ' (' + mcNum(S.cpu, 0) + ' % ' + T('de un núcleo') + ')');
  } else mcFila('Cpu', '—', 0, null, 0, T('Este navegador no deja medir la carga del hilo de audio. En DAWning para Mac, con el motor nativo, sí'));
  /* RAM */
  if (S && S.ram) {
    const g = S.ram / 1073741824, f = S.ram / (S.ramTotal || 1);
    mcFila('Ram', mcNum(g, g < 10 ? 1 : 0) + ' GB', f, null, mcNivel(f),
      T('Memoria de DAWning, con el motor y los plugins') + ': ' + mcNum(g, 2) + ' GB ' + T('de') + ' ' + mcNum((S.ramTotal || 0) / 1073741824, 0) + ' GB · ' + S.procesos + ' ' + T('procesos'));
  } else if (performance.memory && performance.memory.usedJSHeapSize) {
    const m = performance.memory, mb = m.usedJSHeapSize / 1048576, f = m.usedJSHeapSize / (m.jsHeapSizeLimit || 1);
    mcFila('Ram', mb >= 1024 ? mcNum(mb / 1024, 1) + ' GB' : Math.round(mb) + ' MB', f, null, mcNivel(f),
      T('Memoria de JavaScript de la página. El audio descodificado y lo demás del navegador no se ve desde aquí'));
  } else mcFila('Ram', '—', 0, null, 0, T('Este navegador no deja medir la memoria'));
  /* Disco */
  if (S && S.disco != null) {
    const mb = S.disco / 1e6, f = (S.discoOcupado || 0) / 100;
    mcFila('Disco', (mb >= 9.95 ? Math.round(mb) : mcNum(mb, 1)) + ' MB/s', f, null, mcNivel(f),
      (S.discoTodos ? T('Lectura de los discos del Mac') + ': ' + mcNum(mb, 1) + ' MB/s · ' + T('el disco más ocupado lee el')
        : T('Lectura del disco del proyecto') + (S.discoNombre ? ' (' + S.discoNombre + ')' : '') + ': ' + mcNum(mb, 1) + ' MB/s · ' + T('leyendo el'))
      + ' ' + mcNum(S.discoOcupado || 0, 0) + ' % ' + T('del tiempo'));
  } else mcFila('Disco', '—', 0, null, 0, N && typeof N.sistema === 'function' ? T('Midiendo…') : T('El navegador no deja ver la lectura del disco. En DAWning para Mac, sí'));
}
setInterval(() => { medidorCarga().catch(() => { MC.pidiendo = false; }); }, 1000);
/* ---- LA CARGA DE CADA NÚCLEO (8-dic-2026, a petición de Lord Labsubs) ----
   «¿Sería posible visualizar qué carga tiene cada núcleo? Tanto los de
   eficiencia como los de rendimiento … que se adapte a cada ordenador.»
   Clic en el medidor: un panel con una barra por núcleo, tantos como tenga
   ese Mac (4+8 en un M4 Pro, 4+4 en un M1…), los de EFICIENCIA en verde
   claro y los de RENDIMIENTO en verde oscuro, y un hueco entre clústeres. En
   la barra no cabe: el mínimo de una fila está a 18 px de un 13" (ver los
   peldaños de #top) y el número de núcleos cambia de un Mac a otro.
   Es la carga del Mac ENTERO, como el historial de la CPU del Monitor de
   Actividad, no la de DAWning. Llegan ticks acumulados de cada núcleo
   (`ocupado`, `total`), su tipo (`tipo`, 'E'/'P' o '' en un Intel), su
   clúster (`grupo`) y `modelo`:
   · DAWning para Mac: la carcasa, en `sistema()` → `nucleosCpu` (os.cpus(),
     que es host_processor_info, y el tipo del árbol de dispositivos).
   · DAWning.app (Chrome): su servidor local, `/__nucleos` (lo mismo con
     ctypes). Sólo se pregunta con el panel abierto.
   · Otro navegador: no hay forma; el panel lo dice y da cuántos núcleos
     lógicos hay (navigator.hardwareConcurrency).
   Se pinta cada segundo, con el medidor; abierto o cerrado se recuerda. */
const NUC = { abierto: false, el: null, prev: null, d: null, carga: null, firma: '', pidiendo: false, noServidor: false };
const NUC_CLAVE = 'dawning.nucleos';
function nucDatos(d) {
  if (!d || d === NUC.prev || !Array.isArray(d.ocupado) || !Array.isArray(d.total) || !d.total.length) return;
  const p = NUC.prev;
  if (p && p.total.length === d.total.length)
    NUC.carga = d.total.map((t, i) => { const dt = t - p.total[i], dO = d.ocupado[i] - p.ocupado[i]; return dt > 0 && dO >= 0 ? Math.min(100, dO / dt * 100) : 0; });
  NUC.prev = d; NUC.d = d;
}
async function nucServidor() {
  if (!/^https?:$/.test(location.protocol) || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) { NUC.noServidor = true; return; }
  if (NUC.pidiendo) return;
  NUC.pidiendo = true;
  try { const r = await fetch('/__nucleos', { cache: 'no-store' }); if (!r.ok) throw 0; nucDatos(await r.json()); }
  catch (e) { NUC.noServidor = !NUC.d; }
  NUC.pidiendo = false;
}
function nucTick(S) {
  if (S && S.nucleosCpu) nucDatos(S.nucleosCpu);
  if (!NUC.abierto) return;
  if (S && S.nucleosCpu || NUC.noServidor) nucPintar();
  else nucServidor().then(nucPintar, () => { });
}
function nucPintar() {
  const el = NUC.el; if (!el) return;
  const cuerpo = el.querySelector('.nucgr'), ayuda = el.querySelector('.histayuda'), d = NUC.d;
  if (!d) {
    const N = window.dawningNativo, hc = navigator.hardwareConcurrency;
    const txt = !NUC.noServidor ? T('Midiendo…')
      : N && typeof N.sistema === 'function' ? T('Hace falta volver a abrir DAWning para ver la carga de cada núcleo.')
      : T('Este navegador no deja ver la carga de cada núcleo. En DAWning para Mac y en DAWning.app, sí.') + (hc ? ' ' + T('Este ordenador tiene {n} núcleos lógicos.').replace('{n}', hc) : '');
    if (ayuda.textContent !== txt) ayuda.textContent = txt;
    if (NUC.firma) { cuerpo.innerHTML = ''; NUC.firma = ''; }
    return;
  }
  const n = d.total.length, tipo = String(d.tipo || ''), grupo = Array.isArray(d.grupo) ? d.grupo : [];
  const firma = IDIOMA + '|' + n + '|' + tipo + '|' + grupo.join(',');
  if (firma !== NUC.firma) {
    NUC.firma = firma;
    const ne = tipo.split('E').length - 1, np = tipo.split('P').length - 1, ep = ne + np === n && ne > 0;
    /* Sin tipos (un Intel), una sola clase, en el verde de rendimiento. */
    const clases = ep ? [['e', 'E', T('Eficiencia')], ['p', 'P', T('Rendimiento')]] : [['p', null, T('Núcleos')]];
    cuerpo.innerHTML = clases.map(([c, t, rot]) => {
      const ids = []; for (let i = 0; i < n; i++) if (t == null || tipo[i] === t) ids.push(i);
      if (!ids.length) return '';
      let h = '', g0 = grupo[ids[0]];
      for (const i of ids) { if (grupo[i] !== g0) { h += '<s></s>'; g0 = grupo[i]; } h += '<span data-i="' + i + '"><i></i></span>'; }
      return '<div class="nucg ' + c + '"><div class="nucb">' + h + '</div><div class="nucpie"><span class="nuck">' + esc0(rot) + ' · ' + ids.length + '</span><span class="nucv">—</span></div></div>';
    }).join('');
    ayuda.textContent = (d.modelo ? d.modelo + ' · ' : '')
      + (ep ? T('{e} de eficiencia y {p} de rendimiento').replace('{e}', ne).replace('{p}', np) : T('{n} núcleos').replace('{n}', n))
      + '. ' + T('La carga de todo el Mac, no sólo la de DAWning. Se actualiza cada segundo.');
  }
  const c = NUC.carga; if (!c) return;
  for (const g of cuerpo.querySelectorAll('.nucg')) {
    let suma = 0, k = 0;
    for (const sp of g.querySelectorAll('.nucb span')) {
      const i = +sp.dataset.i, v = c[i] || 0; suma += v; k++;
      sp.style.setProperty('--f', (v / 100).toFixed(3));
      const t = T('Núcleo {n}').replace('{n}', i + 1) + ': ' + Math.round(v) + ' %';
      if (sp.title !== t) sp.title = t;
    }
    const v = g.querySelector('.nucv'), t = T('media') + ' ' + Math.round(k ? suma / k : 0) + ' %';
    if (v.textContent !== t) v.textContent = t;
  }
}
function nucAbrir() {
  if (NUC.abierto) return;
  const el = document.createElement('div');
  el.className = 'histpanel'; el.id = 'nucPanel'; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Carga de cada núcleo'));
  el.innerHTML = '<div class="histcab"><b>' + esc0(T('Carga de cada núcleo')) + '</b>' +
    '<button type="button" class="histx" aria-label="' + esc0(T('Cerrar')) + '" title="' + esc0(T('Cerrar')) + '">×</button></div>' +
    '<p class="histayuda"></p><div class="nucgr"></div>';
  /* Colgado debajo del medidor, con su borde derecho en el del medidor. */
  const caja = document.getElementById('carga'), r = caja && caja.getBoundingClientRect();
  if (r && r.width) { el.style.right = Math.max(8, innerWidth - r.right) + 'px'; el.style.top = Math.round(r.bottom + 6) + 'px'; }
  document.body.appendChild(el);
  NUC.el = el; NUC.abierto = true; NUC.firma = ''; NUC.noServidor = false;
  el.querySelector('.histx').onclick = () => nucCerrar();
  el.querySelector('.histcab').addEventListener('pointerdown', e => {
    if (e.target.closest('.histx')) return;
    const q = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    el.style.left = q.left + 'px'; el.style.top = q.top + 'px'; el.style.right = 'auto';
    arrastre(e, { onMove: ev => {
      el.style.left = Math.max(0, Math.min(innerWidth - 80, q.left + ev.clientX - x0)) + 'px';
      el.style.top = Math.max(0, Math.min(innerHeight - 40, q.top + ev.clientY - y0)) + 'px';
    } });
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); nucCerrar(); } });
  try { localStorage.setItem(NUC_CLAVE, '1'); } catch (e) { globalThis.calla?.(e) }
  nucTick(MC.sis);
}
function nucCerrar() {
  if (!NUC.abierto) return;
  NUC.abierto = false; NUC.firma = '';
  if (NUC.el) NUC.el.remove();
  NUC.el = null;
  try { localStorage.setItem(NUC_CLAVE, '0'); } catch (e) { globalThis.calla?.(e) }
}
document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#carga')) NUC.abierto ? nucCerrar() : nucAbrir(); });
try { if (localStorage.getItem(NUC_CLAVE) === '1') setTimeout(nucAbrir, 1500); } catch (e) { globalThis.calla?.(e) }
(() => {
  const textos = [[EN, {
    'Clic: la carga de cada núcleo': "Click: each core's load", 'Carga de cada núcleo': "Each core's load",
    'Eficiencia': 'Efficiency', 'Rendimiento': 'Performance', 'Núcleos': 'Cores', 'Núcleo {n}': 'Core {n}',
    '{e} de eficiencia y {p} de rendimiento': '{e} efficiency and {p} performance', '{n} núcleos': '{n} cores',
    'La carga de todo el Mac, no sólo la de DAWning. Se actualiza cada segundo.': 'The load of the whole Mac, not just DAWning. Updates every second.',
    'Hace falta volver a abrir DAWning para ver la carga de cada núcleo.': "DAWning needs to be reopened to show each core's load.",
    'Este navegador no deja ver la carga de cada núcleo. En DAWning para Mac y en DAWning.app, sí.': "This browser doesn't show each core's load. DAWning for Mac and DAWning.app do.",
    'Este ordenador tiene {n} núcleos lógicos.': 'This computer has {n} logical cores.'
  }], [CATALA, {
    'Clic: la carga de cada núcleo': 'Clic: la càrrega de cada nucli', 'Carga de cada núcleo': 'Càrrega de cada nucli',
    'Eficiencia': 'Eficiència', 'Rendimiento': 'Rendiment', 'Núcleos': 'Nuclis', 'Núcleo {n}': 'Nucli {n}',
    '{e} de eficiencia y {p} de rendimiento': "{e} d'eficiència i {p} de rendiment", '{n} núcleos': '{n} nuclis',
    'La carga de todo el Mac, no sólo la de DAWning. Se actualiza cada segundo.': "La càrrega de tot el Mac, no només la de DAWning. S'actualitza cada segon.",
    'Hace falta volver a abrir DAWning para ver la carga de cada núcleo.': 'Cal tornar a obrir DAWning per veure la càrrega de cada nucli.',
    'Este navegador no deja ver la carga de cada núcleo. En DAWning para Mac y en DAWning.app, sí.': 'Aquest navegador no deixa veure la càrrega de cada nucli. A DAWning per a Mac i a DAWning.app, sí.',
    'Este ordenador tiene {n} núcleos lógicos.': 'Aquest ordinador té {n} nuclis lògics.'
  }]];
  for (const [D, o] of textos) for (const k in o) if (!(k in D)) D[k] = o[k];
})();

/* ==== FIN DEL MEDIDOR DE CARGA ==== */

/* Aquí vivía el medidor de carga. Se retira entero —barra, texto, muestreo del
   hilo de la interfaz y suscripción a renderCapacity—: el dato que de verdad
   importaba, la carga del hilo de AUDIO, Chrome no la expone, y el que se podía
   medir, el del hilo de la interfaz, no le dice nada a quien está haciendo
   música. Un indicador que no cambia ninguna decisión es ruido en la barra de
   transporte, y encima costaba dos llamadas a performance.now() y una cuenta
   por fotograma. */

const BUFFERS = new Map();   // bufId → AudioBuffer (fuente de verdad en el hilo principal)
const ORIG = new Map();      // bufId → {bytes, name} archivo original tal cual se cargó

function addBuffer(buf, name, origBytes, origSrc) {
  const id = uid('b'); BUFFERS.set(id, buf); E.registerBuffer(id, buf);
  buildPeaks(id, buf); BUFNAMES.set(id, name || 'muestra');
  if (origBytes) ORIG.set(id, { bytes: origBytes, name: name || 'muestra', size: origBytes.length });
  else if (origSrc) ORIG.set(id, { src: origSrc.h, name: name || 'muestra', size: origSrc.size });
  /* CLIPS DEL DISCO · la zona de trabajo: si es largo y lo usa un clip, al
     disco en cuanto se pueda —una toma, Consolidar, invertir, los stems—. */
  if (typeof clipDiscoProgramar === 'function') clipDiscoProgramar();
  return id;
}
/* Los bytes del archivo original, a demanda.
   Antes se guardaba siempre una copia en RAM junto al AudioBuffer descodificado:
   por cada muestra convivían el doble de datos, y de los dos el que casi nunca
   se toca es el original —sólo hace falta al guardar el proyecto o al cambiar
   la frecuencia de muestreo—. Cuando la muestra viene de un archivo del disco
   basta con recordar de dónde salió: File y FileSystemFileHandle son
   referencias perezosas, no contenido. Lo que sí se guarda en memoria es lo
   que no existe en ningún archivo: grabaciones, consolidados, audios que
   llegaron dentro de un .dawning. */
async function bytesOriginales(id) {
  const o = ORIG.get(id); if (!o) return null;
  if (o.bytes) return o.bytes;
  if (!o.src) return null;
  try {
    const f = o.src.getFile ? await o.src.getFile() : o.src;
    return new Uint8Array(await f.arrayBuffer());
  } catch (e) { return null; }        // el archivo se movió o se borró
}
const tamOriginal = id => { const o = ORIG.get(id); return o ? (o.size || (o.bytes ? o.bytes.length : 0)) : 0; };
const BUFNAMES = new Map();
/* Picos en varios niveles de detalle.
   Antes se generaba un único paso de 256 muestras, así que alejado —donde una
   columna de píxel abarca segundos— había que recorrer decenas de miles de
   picos para dibujar cada columna. Ahora hay una pirámide: 256, 1024, 4096 y
   16384, cada nivel construido a partir del anterior —que es barato, un
   máximo y un mínimo de cuatro— y el dibujo pide el nivel que corresponde a
   cuántas muestras cabe en una columna.
   El nivel 0 sigue siendo exactamente el de antes, así que de cerca se ve lo
   mismo que se veía. */
/* El nivel más fino bajó de 256 a 64 muestras el 15-sep-2026. Con 256, un
   píxel no podía enseñar nada por debajo de 5,8 ms a 44,1 kHz: por mucho que
   se acercara el zoom, la onda se quedaba en escalones de casi seis
   milisegundos y cuadrar un transitorio a ojo era imposible. Con 64 son 1,45
   ms, y por debajo de eso el dibujo deja de usar la pirámide y lee las
   MUESTRAS, que es lo único que da más detalle.
   Cuesta cuatro veces el nivel 0 de antes: para un archivo estéreo de tres
   minutos a 44,1 kHz, ~1 MB. Los niveles gruesos siguen igual y son los que
   hacen barato el zoom lejano. */
const PK_NIVELES = [64, 256, 1024, 4096, 16384];
/* Los picos van POR CANAL desde el 17-sep-2026. Antes se guardaba la SUMA
   —`(d[k] + d2[k]) * 0.5`— y con ella no hay forma de enseñar la izquierda y
   la derecha por separado, que es lo que pidió Lord Labsubs: la suma ya se ha
   comido la diferencia. Ahora un archivo estéreo guarda cuatro valores por
   cubo —mínimo y máximo de cada canal— y uno mono sigue guardando dos, así que
   lo que cuesta el doble es sólo el estéreo y sólo en memoria de dibujo.
   El cubo `i` del canal `ch` está en `pk[(i * ch_n + ch) * 2]` y `+ 1`: los
   dos canales entrelazados, como las muestras, y no dos arrays — así el nivel
   siguiente se reduce con el mismo bucle y no hay dos caminos que mantener. */
function buildPeaks(id, buf) {
  if (TALLER) return;                    // nadie va a ver la onda
  /* Un audio del disco no está aquí: sus picos se leen a trozos (CLIPS DEL DISCO). */
  if (buf && buf.disco) { clipDiscoPicos(id, buf); return; }
  const nc = buf.numberOfChannels > 1 ? 2 : 1;
  const canales = []; for (let ch = 0; ch < nc; ch++) canales.push(buf.getChannelData(ch));
  // nivel 0, desde las muestras
  const step0 = PK_NIVELES[0], n0 = Math.ceil(buf.length / step0);
  /* `ex` (ESTILO DE ONDAS, 20-oct-2026): por cubo y canal, la media de x² y
     la de (Δx)², para la RMS y el agudo de cada columna. La diferencia sigue
     de un cubo al siguiente; la primera muestra no tiene anterior y cuenta 0. */
  const pk0 = new Float32Array(n0 * 2 * nc), ex0 = new Float32Array(n0 * 2 * nc);
  for (let ch = 0; ch < nc; ch++) {
    const d = canales[ch];
    let ant = buf.length ? d[0] : 0;
    for (let i = 0; i < n0; i++) {
      let mn = 1, mx = -1, se = 0, sd = 0;
      const a = i * step0, b = Math.min(buf.length, a + step0);
      for (let k = a; k < b; k++) {
        const v = d[k]; if (v < mn) mn = v; if (v > mx) mx = v;
        const dv = v - ant; se += v * v; sd += dv * dv; ant = v;
      }
      pk0[(i * nc + ch) * 2] = mn; pk0[(i * nc + ch) * 2 + 1] = mx;
      const nb = Math.max(1, b - a);
      ex0[(i * nc + ch) * 2] = se / nb; ex0[(i * nc + ch) * 2 + 1] = sd / nb;
    }
  }
  picosNiveles(id, pk0, nc, buf.sampleRate, buf.length, ex0);
}
/* La pirámide desde su nivel fino: la de un audio en memoria y la de uno del
   disco salen de aquí, iguales. */
function picosNiveles(id, pk0, nc, sr, len, ex0) {
  const niveles = picosPiramide(pk0, nc, ex0);
  picosReducir(niveles, nc, 0, pk0.length / (2 * nc));
  PEAKS.set(id, picosEntrada(niveles, nc, sr, len, false));
}
/* Los niveles de la pirámide a su tamaño, el fino el que se da y los demás a
   cero. Se parte en tres (13-oct-2026) para que la onda de un audio del disco
   se pueda ir llenando por tramos mientras se lee (`clipDiscoPicos`). */
function picosPiramide(pk0, nc, ex0) {
  /* `ex`, la energía de cada cubo, va al lado de `pk` con su misma forma (ver
     `buildPeaks`); sin ella, a cero. */
  const niveles = [{ pk: pk0, ex: ex0 || new Float32Array(pk0.length), step: PK_NIVELES[0], ch: nc }];
  for (let L = 1; L < PK_NIVELES.length; L++) {
    const ant = niveles[L - 1], f = PK_NIVELES[L] / ant.step;
    const nn = Math.ceil(ant.pk.length / (2 * nc) / f);
    niveles.push({ pk: new Float32Array(nn * 2 * nc), ex: new Float32Array(nn * 2 * nc), step: PK_NIVELES[L], ch: nc });
  }
  return niveles;
}
/* Los niveles gruesos de los cubos finos [i0, i1), cada uno reduciendo el
   anterior de cuatro en cuatro. Un cubo grueso se rehace entero con lo que
   tenga debajo, así que el de la frontera de un tramo sale bien al llegar el
   siguiente; con el tramo entero, es la pirámide de siempre, valor a valor. */
function picosReducir(niveles, nc, i0, i1) {
  for (let L = 1; L < niveles.length; L++) {
    const ant = niveles[L - 1], niv = niveles[L], f = niv.step / ant.step;
    const nAnt = ant.pk.length / (2 * nc);
    const a0 = Math.floor(i0 / f), b0 = Math.min(niv.pk.length / (2 * nc), Math.ceil(i1 / f));
    for (let ch = 0; ch < nc; ch++) for (let i = a0; i < b0; i++) {
      let mn = 1, mx = -1, se = 0, sd = 0, cn = 0;
      const a = i * f, b = Math.min(nAnt, a + f);
      for (let k = a; k < b; k++) {
        const q = (k * nc + ch) * 2;
        if (ant.pk[q] < mn) mn = ant.pk[q];
        if (ant.pk[q + 1] > mx) mx = ant.pk[q + 1];
        se += ant.ex[q]; sd += ant.ex[q + 1]; cn++;     // la energía, en media
      }
      niv.pk[(i * nc + ch) * 2] = mn; niv.pk[(i * nc + ch) * 2 + 1] = mx;
      niv.ex[(i * nc + ch) * 2] = cn ? se / cn : 0; niv.ex[(i * nc + ch) * 2 + 1] = cn ? sd / cn : 0;
    }
    i0 = a0; i1 = b0;
  }
}
/* Lo que va en `PEAKS`. `parcial`, mientras se lee del disco: la onda está
   hasta la trama `hasta`, y lo de detrás está a cero. */
function picosEntrada(niveles, nc, sr, len, parcial) {
  return {
    pk: niveles[0].pk, ex: niveles[0].ex, step: niveles[0].step, ch: nc, sr, len, niveles,
    v: ++PICOS_VER, parcial: !!parcial, hasta: parcial ? 0 : len,
    /* Nivel adecuado para `porColumna` muestras de fuente por columna de
       píxel: el más grueso cuyo paso no se pase, para no saltarse detalle. */
    nivel(porColumna) {
      let L = 0;
      while (L + 1 < this.niveles.length && this.niveles[L + 1].step <= porColumna) L++;
      return this.niveles[L];
    }
  };
}

})(); // ── fin de los nombres propios
