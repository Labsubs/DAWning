/* ============================================================================
   DAWning para Mac · el proceso del motor (fase 3a, 30-nov-2026)

   Un `utilityProcess` de Electron. La carcasa le da un MessagePort que llega
   directo a la página (`ContextoNativo`). Hace tres cosas:
   1. Abre el aparato de Core Audio con el addon de la fase 0 (motor1.node):
      el de salida del sistema, o el que se nombre, al buffer y la frecuencia
      que se pidan.
   2. Arranca el hilo de audio (hilo.js) con el grafo, y le pasa las órdenes
      de la página por un canal que el hilo lee entre bloque y bloque sin
      volver a su bucle de eventos. Con varios hilos (fase 4), además los de
      trabajo (obrero.js), entre los que hilo.js reparte las pistas
      (lanzar.js, reparto.js).
   3. Devuelve a la página lo que manda el hilo: el tiempo, los puertos de
      los worklets, las fotos de los analizadores, los avisos.
   4. (fase 6g) Escribe las tomas en ~/Música/DAWning/Grabaciones: lo que
      los grabadores del grafo dejan en su anillo (grabador.js).
   5. (fase 6k) Abre las entradas de otros aparatos (una Elektron por
      Overbridge, otra interfaz) con el addon, para los nodos `entradaAparato`
      (ver «Las entradas de otros aparatos», más abajo).

   Los flags de V8 del motor (fase 0 y 1): el recolector en un hilo y la
   inserción en línea generosa, fijados antes de crear el hilo. (6s) Con
   `--max-inlined-bytecode-size-absolute` también: es el tope de lo que V8
   inserta de una vez contando lo que ya trae insertado cada función (4600
   por omisión), y en las cadenas de clases de RetrAmp y Jupiter
   (`SolPre.paso` con modelos distintos) lo de dentro se quedaba sin insertar
   y cada número que cruzaba la llamada iba al montón: 8–25 MB/s de basura
   cada uno. Con 20000, nada; lo que tarda en compilar, lo mismo.
   ========================================================================== */
'use strict';
const v8 = require('v8');
for (const f of ['--single-threaded-gc', '--max-inlined-bytecode-size-cumulative=20000', '--max-inlined-bytecode-size=2000', '--max-inlined-bytecode-size-absolute=20000']) v8.setFlagsFromString(f);
/* (15-dic-2026) PARA MEDIR EN LA APP SIN RELANZARLA DESDE UNA TERMINAL: las
   líneas `DAWNING_…=valor` de ~/.dawning/motor-env.txt se ponen en el entorno
   de este motor (y de sus hilos, que lo heredan) al arrancarlo, como si la app
   se hubiera abierto con ellas: DAWNING_PERFIL=1, DAWNING_GIRO_MS=0… Lo lee
   cada motor nuevo (abrir DAWning, cambiar de aparato, de buffer o de hilos).
   DAWNING_TRAZA_V8=1: cada función que V8 optimiza o desoptimiza sale por
   stdout, y la carcasa la apunta en mac.log (cola 470). */
try {
  const f = require('path').join(require('os').homedir(), '.dawning', 'motor-env.txt');
  if (require('fs').existsSync(f)) for (const l of require('fs').readFileSync(f, 'utf8').split('\n')) { const m = /^\s*(DAWNING_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m) process.env[m[1]] = m[2]; }
} catch (e) { globalThis.calla?.(e) }   // sin el archivo, como siempre
if (process.env.DAWNING_TRAZA_V8 === '1') for (const f of ['--trace-opt', '--trace-deopt']) v8.setFlagsFromString(f);
/* (15-dic-2026, punto 3 del plan de rendimiento) El wasm de los worklets se
   compila ENTERO al crear el módulo, no función a función la primera vez que
   suena: sin esto, la primera llamada de una clase sin calentar paga de 0,3 a
   1 ms más (Obi 1,5 → 0,4 ms; Tapelab 5,4 → 2,7). Memoria y tiempo de carga,
   iguales (medido en el contenedor); el sonido, idéntico nodo a nodo.
   DAWNING_WASM_PEREZOSO=1 (también en motor-env.txt) lo deja como antes. */
if (process.env.DAWNING_WASM_PEREZOSO !== '1') v8.setFlagsFromString('--no-wasm-lazy-compilation');
const path = require('path');
const { lanzarHilos, compartir, juntar, mandar } = require(path.join(__dirname, 'lanzar.js'));
const { Grabador } = require(path.join(__dirname, 'grabador.js'));
/* Los núcleos de rendimiento del Mac (en un Intel, que no los distingue, la
   mitad de los hilos lógicos: los núcleos físicos). Son lo más que se puede
   pedir en Audio ▸ Ajustes ▸ Hilos de proceso: con más hilos de audio que
   núcleos de rendimiento, alguno iría a uno de eficiencia o se turnaría, y
   cada bloque espera al más lento. La página lo sabe por `nucleos`. */
let NUCLEOS = 0;
function nucleosRendimiento() {
  if (NUCLEOS) return NUCLEOS;
  let n = 0;
  if (process.platform === 'darwin')
    try { n = parseInt(require('child_process').execFileSync('/usr/sbin/sysctl', ['-n', 'hw.perflevel0.physicalcpu'], { encoding: 'utf8', timeout: 2000 }), 10); } catch (e) { globalThis.calla?.(e) }
  if (!(n > 0)) n = Math.max(1, (require('os').availableParallelism ? require('os').availableParallelism() : 4) >> 1);
  return (NUCLEOS = n);
}
/* Cuántos hilos por omisión (Automático): los núcleos de rendimiento (fase
   0: lo mejor eran tantos como esos), hasta 8. Lo pedido, como mucho los
   núcleos de rendimiento (un ajuste traído de otro Mac); DAWNING_HILOS, sin
   tope (las pruebas). */
function hilosPorOmision() { return Math.max(1, Math.min(8, nucleosRendimiento())); }
function hilosPedidos(o) {
  const n = +process.env.DAWNING_HILOS || Math.min(+o.hilos || 0, nucleosRendimiento());
  return Math.max(1, Math.min(16, n || hilosPorOmision()));
}

const P = process.parentPort;
const log = (...a) => P.postMessage({ log: a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') });
/* Los catch vacíos (14-dic-2026, auditoría): cada error distinto se apunta
   UNA vez en mac.log (por la carcasa), con el mensaje y dónde; lo demás sigue igual. */
const CALLADOS = new Set();
globalThis.calla = e => {
  try {
    const donde = (String(e && e.stack || '').split('\n').find(l => /^\s*at /.test(l)) || '').trim().slice(0, 200);
    const k = String(e && e.message !== undefined ? e.message : e).slice(0, 200) + (donde ? ' @ ' + donde : '');
    if (CALLADOS.has(k) || CALLADOS.size >= 200) return;
    CALLADOS.add(k); log('error callado: ' + k);
  } catch (_) { }
};
let A = null;
const ADDON = process.env.DAWNING_ADDON || path.join(__dirname, 'motor1.node');
try { A = require(ADDON); }
catch (e) { log('motor: sin addon de Core Audio:', String(e && e.message || e)); }
/* Los plugins (fase 5): el ayudante (`_mac/ayudante`, lo monta
   `_mac/plugins.sh` aquí al lado) y el addon, que lo lanza y le pasa el audio. */
const AYUDANTE = process.env.DAWNING_AYUDANTE || path.join(__dirname, process.platform === 'win32' ? 'dawning-plugin.exe' : 'dawning-plugin');
/* El proceso de la app (DAWning para Mac): con ella delante, las ventanas de
   los plugins flotan sobre la suya (el ayudante lo mira). */
process.env.DAWNING_APP_PID = String(process.ppid || 0);
/* Lo que los ayudantes de plugins dicen por stderr (el plugin, rack, macOS),
   a ~/Library/Logs/DAWning/plugins.log (Linux: ~/.local/state/DAWning), que se empieza de nuevo pasado 4 MB:
   cuando un plugin no carga, se calla o cae, ahí está lo que dijo. */
if (!process.env.DAWNING_PLUGIN_LOG) {
  try {
    const fs = require('fs'), dir = process.platform === 'darwin' ? path.join(require('os').homedir(), 'Library', 'Logs', 'DAWning') : process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || require('os').homedir(), 'DAWning', 'Logs') : path.join(process.env.XDG_STATE_HOME || path.join(require('os').homedir(), '.local', 'state'), 'DAWning'), f = path.join(dir, 'plugins.log');
    fs.mkdirSync(dir, { recursive: true });
    try { if (fs.statSync(f).size > 4 * 1024 * 1024) fs.renameSync(f, f + '.1'); } catch (e) { globalThis.calla?.(e) }
    fs.appendFileSync(f, '\n== ' + new Date().toISOString() + ' · motor ' + process.pid + '\n');
    process.env.DAWNING_PLUGIN_LOG = f;
  } catch (e) { globalThis.calla?.(e) }
}
const PLUGINS = A && typeof A.pluginLanzar === 'function' && require('fs').existsSync(AYUDANTE) ? { addon: ADDON, exe: AYUDANTE } : null;
if (!PLUGINS) log('motor: sin plugins (' + (A && typeof A.pluginLanzar === 'function' ? 'falta ' + AYUDANTE : 'el addon no los trae') + ')');

let pagina = null, hilo = null, canal = null, obreros = [], NH = 1, abierto = false, cerrando = false;
let DEV = null, INFO = null;      // (6k) el aparato del motor y lo que dio al abrirlo
/* Los WebAssembly de la página (`{o:'wasm', id, bytes}`, fase 3c) se compilan
   aquí, fuera del hilo de audio, y pasan compilados al hilo. Mientras se
   compila uno, lo que llega detrás espera en `cola`, en orden. */
let cola = Promise.resolve(), compilando = 0;

/* (C2, 9-dic-2026) LO QUE VA A LA PÁGINA, DE UNA VEZ. Los medidores de cada
   dispositivo (`msg`, cada ~40 ms cada uno), el reloj (`tiempo`, cada 4
   bloques) y los puertos (`pmsg`) cruzaban a la página uno a uno: cada uno es
   una copia y una tarea en el proceso de la página. Ahora los que llegan en la
   misma vuelta del bucle se juntan en un `{ t: 'lote', l }` (la página lo abre
   en ContextoNativo._llega). Lo demás sale en el acto, y antes lo que estuviera
   esperando, para no cambiar el orden. El motor de exportar no junta nada.
   DAWNING_JUNTAR_PAGINA=0, como antes (para medir). */
const JUNTAR_PAG = process.env.DAWNING_JUNTAR_PAGINA !== '0', JUNTABLES = new Set(['msg', 'tiempo', 'pmsg']);
let salePag = [], salePagProg = false;
function mandarPagina(m) { try { pagina && pagina.postMessage(m); } catch (e) { log('motor: no se pudo mandar a la página:', String(e.message || e)); } }
function vaciarPagina() {
  salePagProg = false;
  const l = salePag; if (!l.length) return; salePag = [];
  if (l.length === 1) { mandarPagina(l[0]); return; }
  try { pagina && pagina.postMessage({ t: 'lote', l }); } catch (e) { for (const m of l) mandarPagina(m); }
}
function aPagina(m) {
  if (m && m.t === 'fallo') log('motor: fallo · ' + m.e);
  if (JUNTAR_PAG && !fuera && m && JUNTABLES.has(m.t)) { salePag.push(m); if (!salePagProg) { salePagProg = true; setImmediate(vaciarPagina); } return; }
  if (salePag.length) vaciarPagina();
  mandarPagina(m);
}
/* (6g) EL GRABADOR NATIVO (grabador.js): lo que los hilos mandan de un
   grabador (su anillo, desde y hasta cuándo) lo atiende aquí su escritor, que
   vacía el anillo en ~/Música/DAWning/Grabaciones; el resto va a la página. */
const GRAB = Grabador.crear({ aPagina, log });
/* (18-dic-2026) Los hilos juntan lo suyo en `lote` (enviar() en hilo.js y
   obrero.js): se abre aquí, para que el grabador vea lo que es suyo. */
const deHilo = m => { if (m && m.t === 'lote') { for (const x of m.l) deHilo(x); return; } if (!GRAB.mensaje(m)) aPagina(m); };
/* (6y, 8-dic-2026) EL MIDI DE ENTRADA, EN EL MOTOR (midi-nativo.js;
   `claude/midi-nativo.md`, la C). La página manda las rutas (`midiRutas`:
   qué entradas de Web MIDI tocan qué instrumento) cuando cambian. La
   primera vez que hay alguna se abre CoreMIDI con el addon (midi.rs: un
   cliente que escucha todas las fuentes y deja cada mensaje, con su marca,
   en un anillo de memoria compartida que lee el hilo 0) y el anillo va al
   hilo con las rutas. A cada ruta se le pone aquí su fuente de CoreMIDI: la
   del mismo uniqueID (en el Mac, Chromium da a cada entrada de Web MIDI el
   suyo como id) o, si no, la única con su nombre. Sin un bucle de
   CoreFoundation en este hilo, el addon atiende los avisos de CoreMIDI en
   un hilo suyo; aquí, cada medio segundo, si ha avisado de algo, se
   conectan las fuentes nuevas. */
let MIDI = null;
const MIDI_N = 4096;      // mensajes en el anillo: de sobra entre bloque y bloque
function midiRutas(x) {
  const l = Array.isArray(x.l) ? x.l : [];
  if (!A || typeof A.midiAbrir !== 'function' || !canal || fuera) { aPagina({ t: 'midiNativo', ok: false, l: [], e: !A || typeof A.midiAbrir !== 'function' ? 'el addon es de antes' : 'el motor no está abierto' }); return; }
  let nuevo = null;
  if (!MIDI) {
    if (!l.length) return;                  // nada que tocar: CoreMIDI, sin abrir
    const sab = new SharedArrayBuffer(8 * (2 + 2 * MIDI_N));
    try {
      const n = A.midiAbrir(new Float64Array(sab));
      MIDI = { sab, t: setInterval(() => { try { A.midiConectar(true); } catch (e) { globalThis.calla?.(e) } }, 500) };
      nuevo = sab;
      log('motor: MIDI de entrada en el motor · ' + n + (n === 1 ? ' fuente' : ' fuentes'));
    } catch (e) { aPagina({ t: 'midiNativo', ok: false, l: [], e: String(e && e.message || e) }); return; }
  } else { try { A.midiConectar(); } catch (e) { globalThis.calla?.(e) } }
  let fu = []; try { fu = A.midiFuentes(); } catch (e) { globalThis.calla?.(e) }
  const r = [];
  for (const y of l) {
    if (!y || !(y.nodo > 0)) continue;
    let f = fu.find(s => String(s.id) === String(y.id));
    if (!f) { const c = fu.filter(s => s.mostrado === y.nombre || s.nombre === y.nombre); if (c.length === 1) f = c[0]; }
    if (f && f.conectada) r.push({ fid: y.fid, fuente: f.id, ch: y.ch == null ? -1 : y.ch, nodo: y.nodo, excl: y.excl || [] });
  }
  const m = nuevo ? { o: 'midiRutas', l: r, anillo: nuevo } : { o: 'midiRutas', l: r };
  /* Detrás de lo que espere a un WebAssembly: la ruta nombra un nodo que llega antes. */
  if (compilando) { cola = cola.then(() => { if (canal) mandar(canal.port1, m, NH); }); return; }
  mandar(canal.port1, m, NH);
}

/* Elige el aparato: el pedido (su uid, o parte del nombre), si no el de
   salida del sistema, si no el físico con más salidas. */
function elegir(nombre) {
  const l = A.aparatos();
  const q = (nombre || '').toLowerCase();
  return (q && l.find(a => a.salidas > 0 && a.uid === nombre))
    || (q && l.find(a => a.salidas > 0 && a.nombre.toLowerCase().includes(q)))
    || l.find(a => a.defecto && a.salidas > 0)
    || l.filter(a => a.salidas > 0 && !/virt|grup|aggr/.test(a.transporte)).sort((a, b) => b.salidas - a.salidas)[0];
}

/* (26-dic-2026, revisión del motor) VIGILAR EL APARATO. Nadie miraba qué era
   del aparato de salida una vez abierto: si se desenchufaba, si otro programa
   le cambiaba la frecuencia o si el driver se paraba, DAWning se quedaba mudo
   (o sonando a otra velocidad) hasta volver a Aplicar en Ajustes de audio.
   Ahora, cada medio segundo, se mira cómo está (`aparatoAhora`, del addon, que
   no le pregunta nada: lo lee de un hilo aparte) y, si hay algo que hacer, se
   dice a la página UNA vez (`{t:'aparatoPerdido', por, aparato}`), que para,
   vuelve a abrir el motor y sigue (reabrirAudio, en la página):
   · 'fuera'       ya no está: se abrirá otro (elegir());
   · 'parado'      sus bloques no avanzan en dos segundos;
   · 'frecuencia'  otro le ha cambiado la frecuencia, o el buffer;
   · 'defecto'     se usa el de salida del sistema, y ahora es otro;
   · 'vuelve'      el elegido no estaba al abrir y ya está.
   Lo que no es urgente (los dos últimos) lo hace la página al parar.
   DAWNING_VIGILAR_APARATO=0 lo apaga. */
let vigia = null;
function vigilar(o) {
  clearInterval(vigia); vigia = null;
  if (process.env.DAWNING_VIGILAR_APARATO === '0' || typeof A.aparatoAhora !== 'function') return;
  let ant = -1, quietos = 0, raro = 0, otro = 0, n = 0;
  const di = por => { clearInterval(vigia); vigia = null;
    /* Sin bloques nadie cierra las tomas: se cierran aquí con lo que tengan. */
    if (por === 'fuera' || por === 'parado') try { GRAB.cerrarTodo(); } catch (x) { log('motor: grabador · ' + (x && x.message || x)); }
    log('motor: el aparato · ' + por + ' (' + DEV.nombre + ')'); aPagina({ t: 'aparatoPerdido', por, aparato: DEV.nombre }); };
  vigia = setInterval(() => {
    let e; try { e = A.aparatoAhora(); } catch (x) { return; }
    if (!e.vivo) return di('fuera');
    quietos = e.bloques === ant ? quietos + 1 : 0; ant = e.bloques;
    if (quietos >= 4) return di('parado');
    /* dos veces seguidas: un cambio en marcha se ve un momento a medias */
    raro = (e.frecuencia > 0 && Math.abs(e.frecuencia - INFO.frecuencia) > 0.5) || (e.buffer > 0 && e.buffer !== INFO.buffer) ? raro + 1 : 0;
    if (raro >= 2) return di('frecuencia');
    if (!o.aparato) { otro = e.defecto > 0 && e.defecto !== DEV.id ? otro + 1 : 0; if (otro >= 2) di('defecto'); return; }
    /* el elegido no estaba: ¿ha vuelto? (la lista entera cuesta: cada tres segundos y sólo en ese caso) */
    if (DEV.uid !== o.aparato && ++n % 6 === 0) { let d = null; try { d = elegir(o.aparato); } catch (x) { globalThis.calla?.(x) } if (d && d.id !== DEV.id) di('vuelve'); }
  }, 500);
}

async function abrir(o) {
  if (!A) { aPagina({ t: 'fallo', e: 'no está el addon de Core Audio (motor1.node)' }); return; }
  const dev = elegir(o.aparato);
  if (!dev) { aPagina({ t: 'fallo', e: 'no hay ningún aparato de salida' }); return; }
  let info;
  /* (6f) DAWNING_GANANCIA=0, para medir con la app sonando sin que salga nada
     por el aparato (ni las salidas directas ni la escucha previa, que no
     pasan por el máster): el addon calcula igual y copia ceros. */
  const GAN = process.env.DAWNING_GANANCIA != null && process.env.DAWNING_GANANCIA !== '' ? +process.env.DAWNING_GANANCIA : 1;
  /* (20-dic-2026) el búfer pedido, no más de lo que dice el aparato (con 4096 guardado y otro aparato) */
  const bPide = Math.max(1, Math.min(o.buffer || 128, dev.bufferMax > 0 ? dev.bufferMax : 1 << 30));
  if (bPide !== (o.buffer || 128)) log('motor: ' + dev.nombre + ' llega a ' + dev.bufferMax + ' muestras: buffer ' + bPide + ' en vez de ' + o.buffer);
  try { info = A.abrir(dev.id, bPide, o.sr || 0, 1, GAN); }
  catch (e) { aPagina({ t: 'fallo', e: dev.nombre + ': ' + (e.message || e) }); return; }
  DEV = dev; INFO = info;
  log('motor: ' + dev.nombre + ' · buffer ' + info.buffer + ' · ' + info.frecuencia + ' Hz · ida y vuelta ' + info.idaVueltaMs.toFixed(2) + ' ms · workgroup ' + info.workgroup + (GAN === 1 ? '' : ' · ganancia de salida ' + GAN));
  NH = hilosPedidos(o);
  const L = lanzarHilos({ N: NH, B: info.buffer, sr: info.frecuencia, nin: info.entradas, nout: info.salidas, addon: ADDON, plugins: PLUGINS, adelantoMs: o.adelantoMs });
  hilo = L.hilo; obreros = L.obreros;
  canal = { port1: L.puerto };
  log('motor: ' + NH + (NH === 1 ? ' hilo' : ' hilos (uno de Core Audio y ' + (NH - 1) + ' de trabajo)') + (L.adelanto ? ' · las pistas, ' + L.adelanto + ' bloques por delante (6f; pedidos ' + (o.adelantoMs != null ? o.adelantoMs + ' ms' : 'sin decir') + ')' : ''));
  /* Lo que el hilo manda a la página (el tiempo, los puertos, las fotos) va
     por el canal; por parentPort, sólo «listo» y el registro. Los de trabajo
     lo mandan todo por parentPort. */
  canal.port1.on('message', deHilo);
  for (const w of obreros) {
    w.on('message', m => { if (m && m.log) log(m.log); else if (m && m.t === 'obrero') log('motor: hilo ' + m.hilo + ' · ' + m.rt); else deHilo(m); });
    w.on('error', e => { log('motor: un hilo de trabajo se ha caído:', String(e && e.stack || e)); aPagina({ t: 'fallo', caido: 1, e: 'un hilo de trabajo del motor se ha caído: ' + (e && e.message || e) }); });
  }
  hilo.on('message', m => {
    if (m && m.t === 'listo') { log('motor: hilo listo · ' + m.rt); try { A.arrancar(); abierto = true; vigilar(o); } catch (e) { aPagina({ t: 'fallo', e: String(e.message || e) }); } return; }
    if (m && m.log) { log(m.log); return; }
    deHilo(m);
  });
  hilo.on('error', e => { log('motor: el hilo se ha caído:', String(e && e.stack || e)); aPagina({ t: 'fallo', caido: 1, e: 'el hilo de audio se ha caído: ' + (e && e.message || e) }); });
  aPagina({ t: 'abierto', aparato: dev.nombre, uid: dev.uid, B: info.buffer, sr: info.frecuencia, salidas: Math.max(2, info.salidas), entradas: info.entradas,
    latSalida: (info.latAparatoSal + info.margenSal + info.latStreamSal + info.buffer) / info.frecuencia,
    latEntrada: (info.latAparatoEnt + info.margenEnt + info.latStreamEnt + info.buffer) / info.frecuencia,
    idaVueltaMs: info.idaVueltaMs, hilos: NH, nucleos: nucleosRendimiento(), adelanto: L.adelanto || 0, pedida: o.sr || 0, frecuencias: dev.frecuencias || [], bufferMin: dev.bufferMin, bufferMax: dev.bufferMax,
    grabador: 1,       // (6g) graba al disco (grabador.js): la página usa el nodo `grabador`
    aparatosEntrada: typeof A.abrirEntrada === 'function' ? 1 : 0,   // (6k) lee otros aparatos (abrirAparato)
    midiNativo: typeof A.midiAbrir === 'function' ? 1 : 0,           // (6y) toca él las notas del teclado (midiRutas)
    bufRef: 1 });      // (19-dic-2026) AUDIO COMPARTIDO: un lector de audio recibe el número de un `buf` (grafo.js, bufDeRef)
}

/* (6k, 5-dic-2026) LAS ENTRADAS DE OTROS APARATOS. Antes las leía el
   servidor de DAWning.app (AudioQueue), iban a la página por un WebSocket y
   de ahí al motor por un puerto, con un colchón que empezaba en 43 ms y
   crecía cada vez que se vaciaba: 50–170 ms de latencia, distinta en cada
   aparato (Lord Labsubs, con la Rytm, la Digitone y la Analog Four). Ahora
   la página pide el aparato (`{o:'abrirAparato', uid, ref}`); aquí se abre
   con el addon (`abrirEntrada`: su propio IOProc, que copia cada bloque a un
   anillo de memoria compartida con su marca de tiempo) y se contesta
   (`aparatoAbierto`) con sus canales y su frecuencia. Después, el nodo
   `entradaAparato` de la página llega con el uid, y aquí se le ponen el
   anillo, la cabecera y lo que hace falta para alinearlo (ponerAparato): el
   lector del grafo (entrada-aparato.js) hace el resto en el hilo de audio.
   Un aparato se abre una vez, aunque lo usen varias entradas; se cierra con
   `cerrarAparato` cuando la página deja de usarlo, o al cerrar el motor
   (lo cierra el addon con el aparato del motor). */
const APARATOS = new Map();       // uid → { id, anillo, cab, nch, info, usos }
function abrirAparato(x) {
  const r = { t: 'aparatoAbierto', ref: x.ref, uid: x.uid };
  try {
    if (!A || typeof A.abrirEntrada !== 'function') throw new Error('este motor no lee otros aparatos (el addon es de antes)');
    if (!INFO || !DEV) throw new Error('el motor no tiene aparato abierto');
    let c = APARATOS.get(x.uid);
    if (!c) {
      const dev = A.aparatos().find(a => a.uid === x.uid);
      if (!dev) throw new Error('no se encuentra el aparato: ¿está encendido y conectado?');
      if (dev.id === DEV.id) throw new Error('es el aparato del motor');
      if (!(dev.entradas > 0)) throw new Error(dev.nombre + ' no tiene entradas');
      const nch = dev.entradas, N = 1 << 16;
      const anillo = new SharedArrayBuffer(4 * nch * N), cab = new SharedArrayBuffer(128);
      /* Su buffer: lo que dura el del motor (lo pequeño entrega antes: menos
         latencia), redondeado a una POTENCIA DE DOS, y no menos de 64 tramas;
         una máquina Elektron (Overbridge), 256 como poco. Medido con la Analog
         Four contra su salida analógica (colas 309–315): con 70 (64 a 44,1 kHz
         son 69,7 a 48) el driver de Overbridge tropezaba (un salto en sus
         marcas) cada 10–40 s, y tras cada tropiezo su audio llegaba de 0,5 a
         1,9 ms más tarde sin que las marcas lo dijeran: se acumulaba. Con 64,
         dos minutos limpios y después 27 tropiezos en tres (de 13,5 a 33 ms).
         Con 256, ninguno en 5 min y el retraso quieto (17,3 ms ±0,1) salvo un
         salto de un buffer entero (5,3 ms) a los 4 min, que el driver hace por
         su cuenta y no se ve desde Core Audio (Lord Labsubs eligió 256; lo
         que lo arreglaría es el plugin de Overbridge, por su canal propio). En
         Core Audio el buffer es de cada proceso: a los demás que lo usen no les
         cambia nada. */
      const dur = INFO.buffer / INFO.frecuencia * (dev.frecuencia || 48000);
      const elektron = /analog (rytm|four|keys|heat)|digitone|digitakt|syntakt|overbridge/i.test(dev.nombre || '');
      const buf = Math.max(dev.bufferMin || 32, elektron ? 256 : 64, Math.pow(2, Math.round(Math.log2(Math.max(1, dur)))));
      const info = A.abrirEntrada(dev.id, new Float32Array(anillo), new Float64Array(cab), buf);
      c = { id: dev.id, anillo, cab, nch, info, usos: 0 };
      APARATOS.set(x.uid, c);
      log('motor: entradas de ' + info.nombre + ' · ' + nch + ' canales · ' + info.frecuencia + ' Hz · buffer ' + info.buffer + ' · latencia ' + (info.latAparato + info.latStream) + '+' + info.margen + ' tramas');
    }
    c.usos++;
    const i = c.info;
    Object.assign(r, { ok: true, canales: c.nch, sr: i.frecuencia, buffer: i.buffer, nombre: i.nombre,
      /* lo que va por detrás de las entradas del motor hasta que el lector lo mida (D de entrada-aparato.js) */
      extra: (i.buffer / i.frecuencia) + 0.005 });
  } catch (e) { r.ok = false; r.e = String(e && e.message || e); }
  aPagina(r);
}
function cerrarAparato(x) {
  const c = APARATOS.get(x.uid);
  if (!c || --c.usos > 0) return;
  APARATOS.delete(x.uid);
  try { A.cerrarEntrada(c.id); log('motor: entradas de ' + c.info.nombre + ', cerradas'); } catch (e) { log('motor: cerrar ' + c.info.nombre + ' · ' + (e && e.message || e)); }
}
/* Al nodo `entradaAparato` (en un lote o suelto), su anillo y lo demás. */
function ponerAparato(m) {
  if (!m || typeof m !== 'object') return;
  if (m.o === 'lote') { for (const x of m.l) ponerAparato(x); return; }
  if (m.o !== 'nodo' || m.tipo !== 'entradaAparato' || !m.opts) return;
  const c = APARATOS.get(m.opts.uid);
  if (!c || !INFO) return;      // callará
  const i = c.info;
  Object.assign(m.opts, { anillo: c.anillo, cab: c.cab, nch: c.nch, srDev: i.frecuencia, bufferDev: i.buffer,
    latDev: (i.latAparato + i.latStream) / i.frecuencia, latMain: (INFO.latAparatoEnt + INFO.latStreamEnt) / INFO.frecuencia });
}

/* Un motor para exportar (fase 4d): sin aparato, con todos los hilos, lo
   más deprisa que se pueda. La página lo usa como un OfflineAudioContext
   (`OACMotor` en dawning.html) y lo cierra al acabar. */
let fuera = false;
function offline(o) {
  fuera = true;
  NH = hilosPedidos(o);
  const B = o.B || 128, sr = o.sr || 48000;
  const L = lanzarHilos({ N: NH, B, sr, nin: 0, nout: 2, offline: true, plugins: PLUGINS });
  hilo = L.hilo; obreros = L.obreros; canal = { port1: L.puerto };
  log('motor: para exportar, sin aparato · ' + sr + ' Hz · ' + NH + (NH === 1 ? ' hilo' : ' hilos'));
  canal.port1.on('message', m => aPagina(m));
  hilo.on('message', m => { if (m && m.log) log(m.log); else aPagina(m); });
  hilo.on('error', e => { log('motor: el hilo se ha caído:', String(e && e.stack || e)); aPagina({ t: 'fallo', e: 'el hilo del motor se ha caído: ' + (e && e.message || e) }); });
  for (const w of obreros) {
    w.on('message', m => { if (m && m.log) log(m.log); else if (m && m.t === 'obrero') { } else aPagina(m); });
    w.on('error', e => { log('motor: un hilo de trabajo se ha caído:', String(e && e.stack || e)); aPagina({ t: 'fallo', e: 'un hilo de trabajo del motor se ha caído: ' + (e && e.message || e) }); });
  }
  aPagina({ t: 'abierto', offline: true, B, sr, hilos: NH, nucleos: nucleosRendimiento(), bufRef: 1 });
}

async function cerrar() {
  if (cerrando) return; cerrando = true;
  clearInterval(vigia);
  /* Lo que se esté grabando, al archivo y cerrado, antes que nada. */
  try { GRAB.cerrarTodo(); } catch (e) { log('motor: grabador · ' + (e && e.message || e)); }
  if (MIDI) { clearInterval(MIDI.t); try { A.midiCerrar(); } catch (e) { globalThis.calla?.(e) } MIDI = null; }      // (6y)
  try {
    if (abierto || hilo) {
      let est = null; if (!fuera) { try { est = A.cerrar(); } catch (e) { globalThis.calla?.(e) } }
      if (hilo) { if (!fuera) await Promise.race([new Promise(r => hilo.once('exit', r)), new Promise(r => setTimeout(r, 1500))]); try { await hilo.terminate(); } catch (e) { globalThis.calla?.(e) } }
      /* Los de trabajo, que acaben solos (dicen lo suyo en el registro); al que no lo haga en medio segundo, se le corta. */
      if (obreros.length && !fuera) await Promise.race([Promise.all(obreros.map(w => w.threadId < 0 ? null : new Promise(r => w.once('exit', r)))), new Promise(r => setTimeout(r, 500))]);
      for (const w of obreros) { try { await w.terminate(); } catch (e) { globalThis.calla?.(e) } }
      if (!fuera) { try { A.soltar(); } catch (e) { globalThis.calla?.(e) } }
      if (est) log('motor: cerrado · ' + est.bloques + ' bloques, ' + est.tarde + ' tarde (' + est.tardePrimerSegundo + ' en el primer segundo) · ' + est.sobrecargas + ' sobrecargas del sistema · llamada p99 ' + est.llamadaP99Us + ' µs de ' + est.periodoUs.toFixed(0));
    }
  } finally { process.exit(0); }
}

P.on('message', e => {
  const m = e.data || {};
  if (m.puerto && e.ports && e.ports[0]) {
    pagina = e.ports[0];
    pagina.on('message', ev => {
      let x = ev.data;
      if (!x) return;
      if (x.o === 'abrir') return abrir(x);
      if (x.o === 'offline') return offline(x);
      if (x.o === 'aparatos') { try { aPagina({ t: 'aparatos', l: A ? A.aparatos() : [], nucleos: nucleosRendimiento() }); } catch (e) { aPagina({ t: 'aparatos', l: [], nucleos: nucleosRendimiento(), e: String(e.message || e) }); } return; }
      if (x.o === 'cerrar') return cerrar();
      if (x.o === 'abrirAparato') return abrirAparato(x);      // (6k)
      if (x.o === 'cerrarAparato') return cerrarAparato(x);
      if (x.o === 'midiRutas') return midiRutas(x);            // (6y)
      /* Buscar los plugins (fase 5): aquí, fuera de los hilos de audio. */
      if (x.o === 'plugins') {
        if (!PLUGINS) { aPagina({ t: 'plugins', e: 'DAWning para Mac no tiene todavía el ayudante de plugins (_mac/plugins.sh)' }); return; }
        const t0 = Date.now();
        require(path.join(__dirname, 'escaner.js')).escanear({ exe: AYUDANTE, forzar: !!x.forzar, reintentar: !!x.reintentar, avisar: p => aPagina(Object.assign({ t: 'pluginsProgreso' }, p)) })
          .then(r => { log('motor: plugins · ' + r.l.length + ' leídos, ' + r.errores.length + ' con fallos, en ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); aPagina(Object.assign({ t: 'plugins' }, r)); },
                e => aPagina({ t: 'plugins', e: String(e && e.message || e) }));
        return;
      }
      if (x.o === 'wasm') {
        compilando++;
        cola = cola.then(() => WebAssembly.compile(x.bytes))
          .then(mod => { if (canal) canal.port1.postMessage({ o: 'wasm', id: x.id, mod }); }, e => log('motor: fallo · WebAssembly ' + x.id + ': ' + (e && e.message || e)))
          .finally(() => { compilando--; });
        return;
      }
      /* EL AUDIO GRANDE, POR TROZOS: se junta aquí, en memoria compartida (lanzar.js). */
      x = juntar(x); if (!x) return;
      if (APARATOS.size) ponerAparato(x);                       // (6k)
      /* Con varios hilos, los búferes van en memoria compartida (lanzar.js). */
      const y = NH > 1 ? compartir(x) : x;
      if (compilando) { cola = cola.then(() => { if (canal) mandar(canal.port1, y, NH); }); return; }
      if (canal) mandar(canal.port1, y, NH);     // (6j) con el aviso de lo grande (lanzar.js)
    });
    pagina.on('close', () => cerrar());
    pagina.start();
    return;
  }
  if (m.cerrar) cerrar();
});
