/* ============================================================================
   ENTRADAS DE DAWNING.APP · las entradas de Core Audio con todos sus canales
   Chrome abre cualquier entrada con dos canales como mucho: getUserMedia pasa
   por WebRTC, que no admite más (Chromium 40403559, abierta desde 2015; ver
   el diagnóstico de entradas). Pedido por Lord Labsubs el 1-nov-2026 para
   grabar en multipista sus Elektron por Overbridge —el plugin de Core Audio de
   Elektron las presenta como aparatos de 4 a 12 canales— y, de paso, los 16 de
   su Symphony I/O. Se miraron WebUSB (el driver de Overbridge para DriverKit
   retiene las interfaces y el navegador no puede quitárselas; y las MKI hablan
   otro protocolo) y un programa aparte; eligió que lo haga el SERVIDOR de
   DAWning.app, que ya corre en el Mac: `_parches/app/entradas.py` lee Core
   Audio por ctypes y `servidor.py` lo manda por el WebSocket `/__entradas`.
   Aquí: un Worker tiene el WebSocket —el hilo principal se para cuando la
   interfaz se atasca y el audio no puede esperarle— y reparte cada bloque al
   MessagePort de su aparato, que es el de un `entradas-proc` (el colchón, la
   deriva y la conversión de frecuencia, en el worklet). Cada aparato abierto
   es una entrada más de INPUTS, con la clave `ca:<uid>` y la misma forma que
   las de Chrome (`src`, `split`, `chCount`, `label`, `latencia`), así que
   tapInput, la monitorización, la grabación —arreglo y Lanzador— y ExtInsert
   lo usan sin saber de dónde viene. `latencia` sale de lo que declara el
   aparato más un bloque de red más el objetivo del colchón, y se pone al día
   si el colchón crece.
   Sólo se intenta servido desde localhost (es el servidor de DAWning.app el
   que contesta); en otro origen no aparece nada. Los aparatos de más de 64
   canales (el Dolby Audio Bridge, 130, que no es una interfaz) no se listan,
   y un aparato se abre con 32 canales como mucho: lo que admite un nodo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { caArrancar, caListo, caPedirLista, natAbrirEntrada, caAbrirEntrada, caCerrarEntrada });
Object.defineProperties(globalThis, { CA_MAX_CANALES: { get: () => CA_MAX_CANALES, enumerable: true, configurable: true }, CA: { get: () => CA, enumerable: true, configurable: true } });
const CA_TRAMAS = 512;            // el bloque que pide al servidor: 10,7 ms a 48 kHz
const CA_OBJETIVO = 2048;         // el colchón de arranque, en tramas del aparato
const CA_MAX_CANALES = 32;
const CA = { w: null, estado: 'nada', disp: [], sig: 1, esperas: new Map(), avisoSilencio: false, conecto: false };

/* El Worker. Se construye con toString(): no comparte nada con la página. */
function caWorkerCuerpo() {
  let ws = null;
  const puertos = new Map();
  self.onmessage = e => {
    const m = e.data;
    if (m.t === 'conectar') {
      try { ws = new WebSocket(m.url); } catch (er) { self.postMessage({ t: 'ws', abierto: false }); return; }
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => self.postMessage({ t: 'ws', abierto: true });
      ws.onclose = () => { puertos.clear(); self.postMessage({ t: 'ws', abierto: false }); };
      ws.onmessage = ev => {
        if (typeof ev.data === 'string') { try { self.postMessage(JSON.parse(ev.data)); } catch (er) { globalThis.calla?.(er) } return; }
        const id = new DataView(ev.data).getUint32(0, true), p = puertos.get(id);
        if (p) p.postMessage(ev.data, [ev.data]);
      };
    } else if (m.t === 'abrir') {
      puertos.set(m.id, m.p);
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'abrir', id: m.id, uid: m.uid, tramas: m.tramas }));
    } else if (m.t === 'cerrar') {
      const p = puertos.get(m.id); if (p) { try { p.close(); } catch (er) { globalThis.calla?.(er) } }
      puertos.delete(m.id);
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'cerrar', id: m.id }));
    } else if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));      // lista, estado
  };
}

function caPuede() { return location.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); }

function caArrancar() {
  if (!caPuede() || CA.w || typeof Worker === 'undefined') return;
  try { CA.w = new Worker(URL.createObjectURL(new Blob(['(' + caWorkerCuerpo.toString() + ')()'], { type: 'text/javascript' }))); }
  catch (e) { CA.w = null; return; }
  CA.w.onmessage = e => caMensaje(e.data);
  CA.estado = 'conectando';
  CA.w.postMessage({ t: 'conectar', url: 'ws://' + location.host + '/__entradas' });
}
/* Espera a que el WebSocket esté abierto y la lista haya llegado, hasta `ms`. */
async function caListo(ms) {
  caArrancar();
  const t0 = performance.now();
  while ((CA.estado === 'conectando' || (CA.estado === 'listo' && !CA.lista)) && performance.now() - t0 < ms)
    await new Promise(r => setTimeout(r, 50));
  return CA.estado === 'listo';
}
function caPedirLista() { if (CA.w && CA.estado === 'listo') CA.w.postMessage({ t: 'lista' }); }

function caMensaje(m) {
  if (m.t === 'ws') {
    if (m.abierto) { CA.estado = 'listo'; CA.conecto = true; caPedirLista(); return; }
    const antes = CA.estado;
    CA.estado = 'nada'; CA.lista = false; CA.disp = [];
    try { CA.w.terminate(); } catch (e) { globalThis.calla?.(e) }
    CA.w = null;
    CA.esperas.forEach(x => x.rej(new Error(T('DAWning.app ha dejado de contestar')))); CA.esperas.clear();
    // Lo abierto se ha ido con él: como una interfaz desenchufada (lo que lee el motor, no: 3d, 6k).
    [...INPUTS.keys()].filter(k => k.startsWith('ca:') && INPUTS.get(k).ca).forEach(k => desconectada(k, INPUTS.get(k).label));
    // Si estuvo conectado, se vuelve a intentar: el servidor puede haberse relevado.
    if (antes === 'listo' && CA.conecto) setTimeout(caArrancar, 3000);
    return;
  }
  if (m.t === 'lista') {
    CA.disp = (m.disp || []).filter(d => d.uid && d.canales > 0 && d.canales <= 64);
    CA.lista = true;
    return;
  }
  if (m.t === 'abierto') { const x = CA.esperas.get(m.id); if (x) { CA.esperas.delete(m.id); x.res(m); } return; }
  if (m.t === 'error') {
    const x = CA.esperas.get(m.id); if (x) { CA.esperas.delete(m.id); x.rej(new Error(m.msg || 'error')); }
    return;
  }
  if (m.t === 'estado' && m.silencio && !CA.avisoSilencio) {
    CA.avisoSilencio = true;
    const k = [...INPUTS.entries()].find(([, o]) => o.ca && o.ca.id === m.id);
    toast((k ? k[1].label + ': ' : '') + T('todo ceros en los dos primeros segundos: o no suena nada, o macOS no ha dado el micrófono a DAWning (Ajustes del Sistema ▸ Privacidad y seguridad ▸ Micrófono).'), 9000);
  }
}

/* Lo que se tarda: lo que declara el aparato, un bloque de red y el colchón. */
function caLatencia(o) { return (o.ca.lat + CA_TRAMAS + o.ca.obj) / o.ca.sr; }

/* Abre un aparato del servidor como entrada de INPUTS. La llama openInput con
   la clave `ca:<uid>`. */
/* Con el motor nativo, una entrada del aparato que tiene abierto el motor se
   lee del propio motor (fase 3d): mismo reloj que la salida, sin colchón ni
   deriva, y con la latencia que da Core Audio. Las de otros aparatos, no. */
function natAbrirEntrada(key) {
  const mi = ctx.motorInfo, ch = Math.min(CA_MAX_CANALES, mi.entradas || 0);
  if (!ch) throw new Error(T('El aparato del motor no tiene entradas'));
  const node = ctx.__entrada(ch), split = ctx.createChannelSplitter(ch);
  node.connect(split);
  const o = { stream: null, src: node, split, chCount: ch, chMax: ch, label: mi.aparato, id: key, diario: [], latencia: mi.latEntrada || 0, nativa: true };
  INPUTS.set(key, o);
  return o;
}
async function caAbrirEntrada(key) {
  const uid = key.slice(3);
  if (ctx && ctx.__nativo) {
    if (ctx.motorInfo && uid === ctx.motorInfo.uid) return natAbrirEntrada(key);
    /* (6k) Las de otro aparato, el motor mismo (ver natAbrirAparato). */
    if (natPuedeAparatos()) {
      try { return await natAbrirAparato(key, uid); }
      catch (e) { console.warn('motor nativo · la entrada ' + uid + ' no la abre el motor (' + (e && e.message || e) + '): por DAWning.app'); }
    }
    /* Sin eso (fase 3c), como en Chrome: las lee el servidor y llegan al
       `entradas-proc` del motor por su puerto, que la página reenvía (ver
       ContextoNativo._puerto). Pasan por el hilo principal: si la interfaz se
       atasca, el colchón del worklet crece. */
  }
  if (!(await caListo(3000)))
    throw new Error(T('Esta entrada la lee DAWning.app con todos sus canales: abre DAWning desde DAWning.app.'));
  let d = CA.disp.find(x => x.uid === uid);
  if (!d) { caPedirLista(); await new Promise(r => setTimeout(r, 400)); d = CA.disp.find(x => x.uid === uid); }
  if (!d) throw new Error(T('No se encuentra el aparato: ¿está encendido y conectado?'));
  const id = CA.sig++, ch = Math.min(CA_MAX_CANALES, d.canales);
  const oe = {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [ch],
    processorOptions: { canales: d.canales, sr: d.sr, objetivo: CA_OBJETIVO }
  };
  /* Sin nuevoWorklet: no es de ninguna pista (WK_DUENO lo mataría al rehacerla). */
  const node = ctx.__nativo ? ctx.__worklet('entradas-proc', oe) : new AudioWorkletNode(ctx, 'entradas-proc', oe);
  const mc = new MessageChannel();
  node.port.postMessage({ t: 'puerto', p: mc.port1 }, [mc.port1]);
  let info;
  try {
    info = await new Promise((res, rej) => {
      CA.esperas.set(id, { res, rej });
      CA.w.postMessage({ t: 'abrir', id, uid, tramas: CA_TRAMAS, p: mc.port2 }, [mc.port2]);
      setTimeout(() => { if (CA.esperas.delete(id)) rej(new Error(T('DAWning.app no contesta'))); }, 6000);
    });
  } catch (e) {
    try { node.port.postMessage({ t: 'fin' }); node.disconnect(); } catch (er) { globalThis.calla?.(er) }
    throw e;
  }
  const split = ctx.createChannelSplitter(ch);
  node.connect(split);
  /* Chrome sólo hace correr un nodo al que tira alguien: sin monitor ni toma
     el colchón se quedaría quieto, desbordándose, y la corrección de la
     deriva perdería el paso. Una ganancia a cero hasta la salida lo mantiene
     en marcha siempre. */
  const muda = ctx.createGain(); muda.gain.value = 0;
  node.connect(muda); muda.connect(ctx.destination);
  const o = {
    stream: null, src: node, split, chCount: ch, chMax: ch, label: d.nombre, id: key, diario: [],
    latencia: 0, ca: { id, uid, sr: d.sr, lat: info.lat || 0, obj: CA_OBJETIVO, est: null, muda }
  };
  o.latencia = caLatencia(o);
  node.port.onmessage = e => {
    const m = e.data;
    if (m && m.t === 'est') { o.ca.est = m; o.ca.obj = m.obj; o.latencia = caLatencia(o); }
  };
  INPUTS.set(key, o);
  return o;
}
/* Lo que hace closeInput con una entrada del servidor (o, 6k, del motor). */
function caCerrarEntrada(o) {
  if (o.apar) { natCerrarAparato(o); return; }
  try { o.src.port.postMessage({ t: 'fin' }); o.ca.muda.disconnect(); } catch (e) { globalThis.calla?.(e) }
  if (CA.w) CA.w.postMessage({ t: 'cerrar', id: o.ca.id });
}
})(); // ── fin de los nombres propios
