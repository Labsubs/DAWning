/* ============================================================================
   ==== EL MOTOR EN VARIOS HILOS DE CHROME ==== (16-dic-2026)
   En Chrome todo el audio de DAWning iba en un solo hilo: el AudioWorklet de
   su contexto (todos los AudioContext de una página comparten uno, y no se le
   pueden dar más). Aquí corre el MOTOR DEL MAC (_mac/motor: hilo.js, obrero.js,
   grafo.js, reparto.js, lanzar.js, el mismo código, que va en este archivo en
   los bloques `text/x-dawning-motor`) repartido en Web Workers, y un contexto
   de Chrome sólo saca la salida (`motor-web-salida`, salida.js). La página lo
   ve como el motor nativo: un ContextoNativo con otro transporte.

   Hace falta la página AISLADA (`crossOriginIsolated`: memoria compartida y
   Atomics), que dan las cabeceras COOP/COEP del servidor de DAWning (Chrome);
   abierta como archivo suelto, no. Se elige en Audio ▸ Ajustes ▸ Motor
   («Chrome en varios hilos»); si no arranca, suena el de siempre.

   Lo que cambia respecto al Mac: el hilo 0 es un Worker (Chrome no deja que
   el hilo de audio espere a otros), así que todo suena con el retraso de un
   anillo de K bloques (8 de 128 a 48 kHz: 21 ms); lo que se toca en directo
   también. Sin plugins del Mac, sin grabar a disco y sin el MIDI del motor
   (el MIDI va por la página, como siempre).
   Medido en el Mac de Lord Labsubs (prototipo, 16-dic): la grabación del
   banco de 40 pistas con 4 veces la carga, 1 hilo 2142 cortes de 3015 y 4–8
   hilos ninguno. `claude/plan-rendimiento-2.md`, «Chrome con varios hilos».
   ========================================================================== */
(() => {
const MW_ARCHIVOS = ['grafo.js', 'reparto.js', 'dormir.js', 'entrada-aparato.js', 'midi-nativo.js', 'lanzar.js', 'hilo.js', 'obrero.js', 'shim.js', 'prueba-addon.js', 'salida.js'];
const MW_K = 8, MW_NIN = 8;   // MW_NIN: canales de entrada del motor (cuatro entradas estéreo de getUserMedia)
function mwFuentes() {
  const f = {};
  for (const s of document.querySelectorAll('script[type="text/x-dawning-motor"]')) f[s.dataset.archivo] = s.textContent;
  for (const n of MW_ARCHIVOS) if (!f[n]) throw new Error(T('falta una parte del motor: ') + n);
  return f;
}
/* Los bucles de hilo.js y obrero.js, para un Worker: esperan con
   Atomics.waitAsync (si no, no les llegaría ninguna orden), y el saludo del
   hilo 0 arranca al llegar «__vaciar», que se manda detrás de lo que la
   página tenga antes de sonar (en Node lo sacaba todo de golpe con
   receiveMessageOnPort). Si un cambio en esos archivos deja de casar, falla
   aquí con su frase y suena el motor de siempre. */
function mwCambia(s, a, b, todas) { if (!s.includes(a)) throw new Error(T('el motor ha cambiado y no casa: ') + a.slice(0, 60)); return todas ? s.split(a).join(b) : s.replace(a, b); }
function mwTransformar(f) {
  let hilo = f['hilo.js'], obrero = f['obrero.js'];
  hilo = mwCambia(hilo, 'function bucle() {', 'async function bucle() {');
  hilo = mwCambia(hilo, 'const gen = M.esperarR(0);', 'const gen = await M.esperarRA(0);');
  hilo = mwCambia(hilo, 'const alLlegar = e => { if (orden(e) === true) empezar(); };', "let __saludo = false, __vac = false; const alLlegar = e => { if (e && e.o === '__vaciar') { __vac = true; if (__saludo) empezar(); return; } if (orden(e) === true) { __saludo = true; if (__vac) empezar(); } };");
  obrero = mwCambia(obrero, 'function bucleAdelanto() {', 'async function bucleAdelanto() {');
  obrero = mwCambia(obrero, 'if (ADEL) bucleAdelanto();', 'if (ADEL) await bucleAdelanto();');
  obrero = mwCambia(obrero, 'Atomics.wait(', 'await __esp(', true);
  return { hilo, obrero };
}
const mwBlob = s => URL.createObjectURL(new Blob([s], { type: 'text/javascript' }));
function mwBundles(f, env) {
  const { hilo, obrero } = mwTransformar(f);
  const defs = ['grafo.js', 'reparto.js', 'dormir.js', 'entrada-aparato.js', 'midi-nativo.js', 'prueba-addon.js']
    .map(n => `__def(${JSON.stringify(n)}, function (module, exports, require, __dirname) {\n${f[n]}\n});`).join('\n');
  const uno = main => `self.__ENV = ${JSON.stringify(env)};\n${f['shim.js']}\n${defs}\n` +
    `self.onmessage = e => { self.onmessage = null; const PP = { postMessage: (m, t) => self.postMessage(m, t), on(ev, g) { self.addEventListener('message', x => g(x.data)); } };\n` +
    `self.__WT = { workerData: e.data, parentPort: PP, receiveMessageOnPort };\n(async () => { try {\n${main}\n} catch (x) { if (!x || x.message !== '__salir') self.postMessage({ log: 'el motor se ha caído: ' + (x && x.stack || x) }); } })(); };`;
  return { 'hilo.js': mwBlob(uno(hilo)), 'obrero.js': mwBlob(uno(obrero)) };
}
/* lanzar.js en la página, con un Worker «de Node» encima del de la web.
   Los puertos de la página también necesitan on/off (shim.js los pone en
   MessagePort.prototype; aquí, lo mismo sin el resto). */
function mwLanzar(f, urls, env) {
  if (!MessagePort.prototype.__mw) {
    MessagePort.prototype.__mw = true;
    MessagePort.prototype.on = function (ev, g) { if (ev === 'message') { this.addEventListener('message', e => g(e.data)); this.start(); } return this; };
    MessagePort.prototype.off = function () { return this; };
  }
  class WNode {
    constructor(r, o) { this.w = new Worker(urls[String(r).split('/').pop()]); this.w.postMessage(o.workerData, o.transferList || []); }
    on(ev, g) { if (ev === 'message') this.w.addEventListener('message', e => g(e.data)); else if (ev === 'error') this.w.addEventListener('error', e => g(e.message || e)); return this; }
    postMessage(m, t) { this.w.postMessage(m, t); }
    terminate() { this.w.terminate(); }
  }
  const req = n => n === 'path' ? { join: (...a) => String(a[a.length - 1]).split('/').pop() } : n === 'worker_threads' ? { Worker: WNode, MessageChannel } : {};
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'process', '__dirname', f['lanzar.js'])(module, module.exports, req, { env }, '');
  return module.exports;
}
function mwHilosPorOmision() { const n = navigator.hardwareConcurrency || 4; return Math.max(2, Math.min(6, Math.floor(n / 2))); }

async function abrirContextoWeb(opts = {}) {
  if (!globalThis.crossOriginIsolated) throw new Error(T('la página no está aislada (hacen falta las cabeceras COOP/COEP del servidor de DAWning)'));
  const f = mwFuentes(), env = {};
  const urls = mwBundles(f, env), { lanzarHilos, compartir, juntar: juntarTrozos, mandar } = mwLanzar(f, urls, env);
  const o = { latencyHint: 'interactive' };
  if (opts.sampleRate) o.sampleRate = opts.sampleRate;
  if (opts.sinkId) o.sinkId = opts.sinkId;
  const ictx = new AudioContext(o);
  await ictx.audioWorklet.addModule(mwBlob(f['salida.js']));
  const sr = ictx.sampleRate, B = 128, K = MW_K, NOUT = Math.max(2, ictx.destination.maxChannelCount || 2);
  try { ictx.destination.channelCount = NOUT; ictx.destination.channelInterpretation = 'discrete'; } catch (e) { globalThis.calla?.(e) }
  const N = Math.max(1, Math.min(16, +AUD.motorHilos || mwHilosPorOmision()));
  const reloj = new SharedArrayBuffer(16), R = new Int32Array(reloj), sal = new SharedArrayBuffer(4 * K * NOUT * B), tags = new SharedArrayBuffer(4 * K);
  new Int32Array(tags).fill(-1);
  const NIN = MW_NIN, ent = new SharedArrayBuffer(4 * K * NIN * B);
  const L = lanzarHilos({ N, B, sr, nin: NIN, nout: NOUT, adelantoMs: Math.max(+AUD.motorAdelanto || 0, 60), prueba: { reloj, sal, tags, K, nout: NOUT, B, nin: NIN, ent } });
  const salida = new AudioWorkletNode(ictx, 'motor-web-salida', { numberOfInputs: 1, outputChannelCount: [NOUT], channelCount: NIN, channelCountMode: 'explicit', channelInterpretation: 'discrete',
    processorOptions: { reloj, sal, tags, K, B, nout: NOUT, nin: NIN, ent } });
  salida.connect(ictx.destination);
  const juntar = ictx.createChannelMerger(NIN); juntar.connect(salida);
  /* Lo que entra: con el motor de Chrome, la página abre la entrada con
     getUserMedia y la lleva al grafo con createMediaStreamSource (openInput).
     Aquí cada una ocupa dos canales de las entradas del motor (`juntar` →
     salida.js → el anillo `ent` → aparato.js), y en el grafo es un nodo
     'entrada' que lee desde su primer canal. */
  const huecos = new Array(NIN / 2).fill(null);
  function entradaDeStream(c, stream) {
    const h = huecos.indexOf(null);
    if (h < 0) throw new Error(T('el motor en varios hilos no abre más de cuatro entradas a la vez'));
    const src = ictx.createMediaStreamSource(stream), sp = ictx.createChannelSplitter(2);
    try { src.channelCountMode = 'explicit'; src.channelCount = 2; src.channelInterpretation = 'speakers'; } catch (e) { globalThis.calla?.(e) }
    src.connect(sp); sp.connect(juntar, 0, 2 * h); sp.connect(juntar, 1, 2 * h + 1);
    huecos[h] = src;
    const soltar = () => { if (huecos[h] !== src) return; huecos[h] = null; try { src.disconnect(); sp.disconnect(); } catch (e) { globalThis.calla?.(e) } };
    for (const t of stream.getAudioTracks()) t.addEventListener('ended', soltar);
    const n = new NodoNativo(c, 'entrada', { canales: 2, desde: 2 * h }, 0, 1); n.mediaStream = stream; n.__soltar = soltar;
    return n;
  }

  let alRec = null, cerrado = false; const pend = [];
  const aPagina = m => { if (alRec) alRec(m); else pend.push(m); };
  const log = s => { if (/caído|error|Error/.test(s)) console.warn('[motor web] ' + s); else console.debug('[motor web] ' + s); };
  L.puerto.on('message', aPagina);
  L.hilo.on('message', m => {
    if (m && m.t === 'listo') { ictx.resume().catch(e => globalThis.calla?.(e)); salida.port.postMessage('go'); log('listo · ' + m.rt); return; }
    if (m && m.log) { log(m.log); return; }
    aPagina(m);
  });
  L.hilo.on('error', e => aPagina({ t: 'fallo', e: T('el hilo del motor se ha caído: ') + e }));
  for (const w of L.obreros) {
    w.on('message', m => { if (m && m.log) log(m.log); else if (m && m.t === 'obrero') log('hilo ' + m.hilo + ' · ' + m.rt); else aPagina(m); });
    w.on('error', e => aPagina({ t: 'fallo', e: T('un hilo de trabajo del motor se ha caído: ') + e }));
  }
  /* Lo que la página manda al motor (lo que hace motor.js en el Mac). */
  let cola = Promise.resolve(), compilando = 0, vaciado = false, tVaciar = 0, srcMandado = false;
  const vaciar = () => { if (vaciado) return; clearTimeout(tVaciar); tVaciar = setTimeout(() => { vaciado = true; L.puerto.postMessage({ o: '__vaciar' }); }, 300); };
  function recibir(x) {
    if (!x || cerrado) return;
    x = juntarTrozos(x); if (!x) return;    // EL AUDIO GRANDE, POR TROZOS (juntar en lanzar.js)
    switch (x.o) {
      case 'aparatos': aPagina({ t: 'aparatos', l: [], nucleos: navigator.hardwareConcurrency || 0 }); return;
      case 'cerrar': cerrar(); return;
      case 'abrirAparato': case 'cerrarAparato': return;
      case 'midiRutas': aPagina({ t: 'midiNativo', ok: false, l: [], e: T('el motor de Chrome no lee el MIDI por su cuenta') }); return;
      case 'plugins': aPagina({ t: 'plugins', e: T('los plugins del Mac sólo están en DAWning para Mac') }); return;
      case 'estado': if (x.e === 'running') ictx.resume().catch(e => globalThis.calla?.(e)); break;
      case 'wasm':
        compilando++;
        cola = cola.then(() => WebAssembly.compile(x.bytes)).then(mod => { if (!cerrado) L.puerto.postMessage({ o: 'wasm', id: x.id, mod }); }, e => log('WebAssembly ' + x.id + ': ' + (e && e.message || e))).finally(() => { compilando--; });
        return;
    }
    if (x.o === 'src') srcMandado = true;
    const y = N > 1 ? compartir(x) : x;
    if (compilando) cola = cola.then(() => { if (!cerrado) mandar(L.puerto, y, N); });
    else mandar(L.puerto, y, N);
    if (srcMandado && !vaciado) vaciar();
  }
  function cerrar() {
    if (cerrado) return; cerrado = true;
    try { salida.port.postMessage('fin'); } catch (e) { globalThis.calla?.(e) }
    setTimeout(() => { try { L.hilo.terminate(); for (const w of L.obreros) w.terminate(); } catch (e) { globalThis.calla?.(e) } ictx.close().catch(e => globalThis.calla?.(e)); for (const u of Object.values(urls)) URL.revokeObjectURL(u); }, 300);
  }
  const lat = (ictx.baseLatency || 0) + (ictx.outputLatency || 0) + K * B / sr;
  const tr = { enviar: m => recibir(m), alRecibir: g => { alRec = g; pend.splice(0).forEach(g); } };
  recibir({ o: 'src', src: WORKLET_SRC });     // como en el Mac: el código de los worklets, antes del saludo
  const c = new ContextoNativo({ sampleRate: sr, bloque: B, salidas: NOUT, latSalida: lat, tr });
  c.motorInfo = { aparato: 'Chrome · ' + N + ' hilos', web: 1, B, sr, salidas: NOUT, entradas: 0, latSalida: lat, latEntrada: 0, idaVueltaMs: lat * 1000,
    hilos: N, nucleos: navigator.hardwareConcurrency || 0, adelanto: L.adelanto || 0, pedida: opts.sampleRate || 0, frecuencias: [], grabador: 0, aparatosEntrada: 0, midiNativo: 0, anillo: K, bufRef: 1 };   // bufRef: AUDIO COMPARTIDO (grafo.js, bufDeRef)
  c.motorWeb = { ictx, R, cortes: () => Atomics.load(R, 3) };
  c.createMediaStreamSource = stream => entradaDeStream(c, stream);
  NAT_NUCLEOS = navigator.hardwareConcurrency || NAT_NUCLEOS;
  return c;
}
abrirContextoNativo.web = abrirContextoWeb;
})(); // ── fin de los nombres propios
