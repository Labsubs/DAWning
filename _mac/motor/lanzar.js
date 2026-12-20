/* ============================================================================
   DAWning para Mac · arrancar los hilos del motor (fase 4, 1-dic-2026)

   El hilo 0 (hilo.js, el de Core Audio) y los de trabajo (obrero.js), con la
   memoria que comparten:
   - `ctl`: Int32Array de 5N+1; ctl[0] el bloque que toca (−1 para acabar),
     ctl[h] el último que el hilo h ha acabado, ctl[N+h] 1 cuando el hilo h
     tiene su grafo (y WORKLET_SRC) listo, y ctl[2N+1+h] el bloque que toca
     al hilo h, que sólo se despierta si tiene trabajo (fase 6e, hilo.js);
     con el adelanto (6f), cuántos bloques por delante puede ir el hilo h
     (0, al paso, si tiene pistas en directo).
     (15-dic-2026, HILOS QUE DUERMEN) ctl[3N+1+h], el AVISO del hilo h: el hilo 0
     lo sube y lo despierta cuando le manda órdenes, cuando cambia su modo o
     cuando llega el bloque que el hilo h pidió en ctl[4N+1+h] (0: ninguno).
   - `costes`: Float64Array de MAXU; lo que tarda cada unidad (reparto.js).
   - `entradas`: los canales de entrada del aparato de cada bloque.
   Lo usan motor.js y el banco (banco/multinucleo.js, con `prueba`: un reloj
   de mentira en vez del aparato, ver prueba-addon.js).
   ========================================================================== */
'use strict';
const path = require('path');
const { Worker, MessageChannel } = require('worker_threads');
const MAXU = 4096;

/* (fase 6f) El adelanto de las pistas, en bloques: `o.adelantoMs` (la
   página, Audio ▸ Ajustes ▸ Adelanto) o, para medir, DAWNING_ADELANTO_MS,
   que manda sobre lo de la página; sólo en tiempo real y con hilos de
   trabajo (`claude/procesado-anticipado.md`).
   (19-dic-2026) EL MÍNIMO: CUATRO BLOQUES GRANDES. Un hilo calcula sus
   pistas en bloques grandes (obrero.js, KG: 512 muestras), cada hilo a su
   fase, y los retornos y grupos, también de KG en KG, esperan a tener los
   KG de todas; el máster, a ellos. Esa cadena tarda hasta dos bloques
   grandes y lo que cuesta calcularlos, así que con un adelanto de sólo dos
   (20 ms a 48 kHz con 128: 8 bloques y KG 4) no llega. El proyecto de 200
   pistas, en su Mac: 1 de cada 5 bloques lentos, glitches todo el rato, con
   los hilos al 35–63 %; con 40 ms (15 bloques), ni uno. Así que el adelanto
   no baja de 4·KG − 1 bloques: 2.048 muestras menos un bloque (a 48k/128,
   15, lo que él probó; a 96k/64, 31 en vez de 30). Sin bloques grandes (KG
   1: búferes de 512 o más), nada cambia. DAWNING_ADELANTO_MS, tal cual (sin
   el mínimo, para medir); DAWNING_ADELANTO_MIN=0, sin el mínimo.
   (20-dic-2026) Y CON BÚFERES GRANDES, CUATRO BLOQUES. Un plugin tiene de
   plazo los bloques que su hilo va por delante menos uno (grafo.js,
   PluginNodo: hasta 8 periodos); con 1.024 muestras y 20 ms pedidos salían 1
   o 2 bloques, así que el plugin tenía entre el 60 % de un periodo y uno
   entero para un bloque que le cuesta 8 veces más que uno de 128 (que tiene
   8 periodos). En la prueba con Live (48 pistas, Model 77, TSAR-1 y
   Console 1, 96 kHz con 1.024), «algunos enganches ocasionales, muy
   sutiles» sin un solo bloque lento del motor. Ahora, de 512 muestras para
   arriba, el adelanto no baja de 4 bloques (3 periodos de plazo), sin pasar
   de unos 110 ms (con 2.048 a 48 kHz, 2). Lo que se toca «ya» (un fader)
   llega hasta esos bloques más tarde: a 48 kHz con 1.024, 85 ms. */
function bloquesAdelanto(o, N) {
  const env = process.env.DAWNING_ADELANTO_MS, fijo = env != null && env !== '';
  const ms = fijo ? +env : +(o.adelantoMs || 0);
  if (o.offline || N < 2 || !(ms > 0)) return 0;
  const L = Math.max(1, Math.ceil(ms * (o.sr || 48000) / 1000 / o.B));
  if (fijo || process.env.DAWNING_ADELANTO_MIN === '0') return L;
  const kgE = process.env.DAWNING_BLOQUE_GRANDE, kg = Math.floor((kgE != null && kgE !== '' ? Math.max(0, +kgE || 0) : 512) / o.B);
  if (kg > 1) return Math.max(L, 4 * kg - 1);
  if (o.B >= 512) { const per = o.B / (o.sr || 48000) * 1000; return Math.max(L, Math.max(2, Math.min(4, Math.floor(110 / per)))); }
  return L;
}
function lanzarHilos(o) {
  const N = Math.max(1, o.N | 0), B = o.B, nin = o.nin | 0, adelanto = bloquesAdelanto(o, N);
  const ctl = new SharedArrayBuffer(4 * (5 * N + 1)), costes = new SharedArrayBuffer(8 * MAXU), entradas = new SharedArrayBuffer(4 * Math.max(1, nin) * B);
  /* (6k) El reloj: donde la llamada de Core Audio del aparato del motor deja
     la marca de tiempo de cada bloque (el addon, `registrarReloj`, lo
     registra el hilo 0); lo leen los nodos `entradaAparato` de cualquier hilo
     (entrada-aparato.js). */
  const reloj = new SharedArrayBuffer(128);
  /* (15-dic-2026, punto 5 del plan de rendimiento) LA GENERACIÓN JOVEN DE CADA
     HILO, A 2 MB. V8 la deja crecer a 16 MB con la basura de cargar y calentar,
     y no la devuelve: en cada hilo, 16 MB vacíos. Sonando no se hace basura
     (0 recogidas menores en el banco), así que no cuesta nada; con órdenes o
     reconstruyendo, más recogidas pero más cortas (banco de 4 hilos: p95
     3,6 → 0,4 ms; el mismo tiempo de render). Memoria: unos 28 MB menos por
     hilo (99 → 71 MB). Exportando, como antes (ahí importa el total, no las
     pausas). DAWNING_JOVEN_MB=0 lo deja como antes; otro número, ese tope. */
  const JMB = process.env.DAWNING_JOVEN_MB != null && process.env.DAWNING_JOVEN_MB !== '' ? +process.env.DAWNING_JOVEN_MB : 2;
  const JOVEN = JMB > 0 && !o.offline ? { maxYoungGenerationSizeMb: JMB } : undefined;
  const canal = new MessageChannel(), obreros = [], puertos = [];
  for (let h = 1; h < N; h++) {
    const ch = new MessageChannel();
    obreros.push(new Worker(path.join(__dirname, 'obrero.js'), {
      workerData: { hilo: h, N, B, sr: o.sr, nin, ctl, costes, entradas, reloj, ordenes: ch.port2, adelanto, addon: o.prueba || o.offline ? null : o.addon, plugins: o.plugins || null, offline: !!o.offline },
      transferList: [ch.port2], resourceLimits: JOVEN
    }));
    puertos.push(ch.port1);
  }
  const hilo = new Worker(path.join(__dirname, 'hilo.js'), {
    workerData: { B, sr: o.sr, nin, nout: o.nout, addon: o.offline ? null : o.addon, puerto: canal.port2, obreros: puertos, ctl, costes, entradas, reloj, adelanto, prueba: o.prueba || null, offline: !!o.offline, plugins: o.plugins || null },
    transferList: [canal.port2, ...puertos], resourceLimits: JOVEN
  });
  return { hilo, puerto: canal.port1, obreros, N, adelanto };
}

/* Una orden de la página camino de varios hilos: los canales de un búfer
   ('buf'), a memoria compartida, una vez, para que no se copien a cada hilo.
   Fuera del hilo de audio (lo hace motor.js al recibirla). */
function compartir(m) {
  if (!m || typeof m !== 'object') return m;
  if (m.o === 'lote') { for (let i = 0; i < m.l.length; i++) m.l[i] = compartir(m.l[i]); return m; }
  /* Lo del ámbito va a todos los hilos (reparto.js): sus muestras y tablas,
     a memoria compartida, para no tenerlas copiadas en cada uno. */
  if (m.o === 'msg' && m.amb) { m.d = aCompartida(m.d, 0); return m; }
  /* (6-dic-2026) Lo que llega por un puerto de la página (`pmsg`) va también
     a todos los hilos: las páginas de los clips largos del disco, sobre todo.
     Copiadas, el hilo 0 las clonaba siete veces dentro de la llamada de Core
     Audio (tres páginas estéreo a 7 hilos: 0,7 ms de mediana y 6 ms en el
     peor caso, medido; un bloque de 64 a 48 kHz dura 1,33 ms) y cada hilo las
     volvía a leer: con muchos clips largos, chasquidos al arrancar, al saltar
     y al empezar cada clip (Lord Labsubs, con las pistas duplicadas). En
     memoria compartida, una copia aquí, fuera del hilo de audio. */
  if (m.o === 'pmsg' && m.d && typeof m.d === 'object') { m.d = aCompartida(m.d, 0); return m; }
  if (m.o === 'buf' && Array.isArray(m.c)) {
    m.c = m.c.map(x => { if (x.buffer instanceof SharedArrayBuffer) return x; const s = new Float32Array(new SharedArrayBuffer(x.length * 4)); s.set(x); return s; });
  }
  return m;
}

/* EL AUDIO GRANDE, POR TROZOS (20-dic-2026). Un búfer de más de 32 MB sale
   de la página en trozos de un canal (`bufTrozo`: canal k, desde la muestra
   de, sus muestras d, y n muestras por canal de nc canales; ver _vaciarAudio
   en la página): un mensaje de 1–2 GB no se puede copiar de un proceso a
   otro (congelar una pista de una hora). Aquí se juntan, en memoria
   compartida, y al llegar el último sigue como el 'buf' de siempre. Lo hace
   motor.js (y el motor de Chrome en varios hilos) al recibir, fuera del
   hilo de audio; devuelve null si no queda nada que mandar. */
const TROZOS = new Map();
function juntar(m) {
  if (!m || typeof m !== 'object') return m;
  if (m.o === 'bufTrozo') return trozo(m);
  if (m.o === 'lote' && m.l.some(x => x && x.o === 'bufTrozo')) {
    const l = []; for (const x of m.l) { const y = x && x.o === 'bufTrozo' ? trozo(x) : x; if (y) l.push(y); }
    if (!l.length) return null;
    m.l = l; return m;
  }
  return m;
}
function trozo(m) {
  let j = TROZOS.get(m.id);
  if (!j) {
    j = { c: [], falta: m.n * m.nc };
    for (let k = 0; k < m.nc; k++) j.c.push(new Float32Array(typeof SharedArrayBuffer === 'function' ? new SharedArrayBuffer(m.n * 4) : m.n));
    TROZOS.set(m.id, j);
  }
  j.c[m.k].set(m.d, m.de); j.falta -= m.d.length;
  if (j.falta > 0) return null;
  TROZOS.delete(m.id);
  return { o: 'buf', id: m.id, c: j.c, sr: m.sr };
}

function aCompartida(v, n) {
  if (!v || typeof v !== 'object' || n > 5) return v;
  if (ArrayBuffer.isView(v)) {
    if (v instanceof DataView || v.buffer instanceof SharedArrayBuffer || v.byteLength < 4096) return v;
    const s = new v.constructor(new SharedArrayBuffer(v.byteLength)); s.set(v); return s;
  }
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = aCompartida(v[i], n + 1); return v; }
  const pr = Object.getPrototypeOf(v);
  if (pr !== Object.prototype && pr !== null) return v;
  for (const k in v) v[k] = aCompartida(v[k], n + 1);
  return v;
}

/* (6j) EL AVISO DE LO GRANDE: delante de un lote de muchas órdenes (una
   reconstrucción), el proceso del motor manda `{o:'grande'}`, para que el
   hilo 0 no lo lea dentro de la llamada de Core Audio sino después de
   entregar el bloque (ver aLuego() en hilo.js). Sólo con varios hilos. */
const GRANDE = 32, AVISO = { o: 'grande' };
const grande = m => !!m && m.o === 'lote' && m.l.length >= GRANDE;
function mandar(puerto, m, N) { if (N > 1 && grande(m)) puerto.postMessage(AVISO); puerto.postMessage(m); }
module.exports = { lanzarHilos, compartir, juntar, MAXU, mandar, bloquesAdelanto };
