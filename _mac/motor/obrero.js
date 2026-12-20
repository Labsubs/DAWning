/* ============================================================================
   DAWning para Mac · un hilo de trabajo del motor (fase 4, 1-dic-2026)

   Los hilos 1…N-1 del motor multinúcleo. Cada uno tiene su grafo (grafo.js)
   con las pistas que le da el reparto (reparto.js, en el hilo 0) y su copia
   de los procesadores de WORKLET_SRC. No los despierta Core Audio: espera a
   que el hilo 0 publique el número de bloque en `ctl[0]`, lee las órdenes
   que el hilo 0 le ha dejado para ese bloque, procesa sus unidades y apunta
   en `ctl[hilo]` que ha acabado. Lo que manda a la página (puertos de los
   worklets, fotos, avisos) va por parentPort al proceso del motor.

   Tiempo real: se une al workgroup de audio del aparato, como el hilo 0.
   ========================================================================== */
'use strict';
const { workerData: D, parentPort, receiveMessageOnPort } = require('worker_threads');
const vm = require('vm');
/* Pruebas (fase 6a): con DAWNING_AZAR_FIJO=1, Math.random con semilla, para que
   dos pasadas del mismo proyecto salgan iguales y se puedan comparar. */
if (process.env.DAWNING_AZAR_FIJO === '1') { let s = 12345 + 7919 * (D.hilo | 0); Math.random = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296); }
const path = require('path');
const { Grafo, apiPlugins, resumenCrear, recoger } = require(path.join(__dirname, 'grafo.js'));
const H = D.hilo, B = D.B, SR = D.sr, NIN = D.nin | 0;
const ctl = new Int32Array(D.ctl), costes = new Float64Array(D.costes), entradas = new Float32Array(D.entradas);
const port = D.ordenes;
const log = s => parentPort.postMessage({ log: 'hilo ' + H + ': ' + s });
/* (18-dic-2026) LO QUE VA A LA PÁGINA, JUNTO Y FUERA DEL BLOQUE. Cada
   medidor (pico-proc, ~60 por segundo y pista), el reloj y los puertos
   salían con un postMessage en el acto, dentro del bloque: con 40 pistas a
   96 kHz/32, cientos por segundo y por hilo, y alguno tardaba 0,25–0,6 ms
   (el periodo es 0,33): lo más probable detrás de los glitches sueltos de
   la «prueba 40 plugins» (en mac.log, lo más lento de esos bloques era un
   pico-proc, de 0,24 a 0,62 ms). Ahora los de
   tipo msg, tiempo y pmsg se guardan (copiando lo que el procesador vuelve a
   usar: sus Float32Array/Float64Array, y un nivel dentro de un objeto; lo
   que es de memoria compartida, tal cual) y salen en un `{t:'lote', l}`
   (la página lo abre en ContextoNativo._llega) después del bloque, cada
   JUNTAR_MS. Lo demás sale en el acto, detrás de lo guardado, en orden.
   DAWNING_JUNTAR_HILO=0, como antes. */
const JUNTAR_H = !D.offline && process.env.DAWNING_JUNTAR_HILO !== '0', JUNTAR_MS = 4, JUNTA_T = new Set(['msg', 'tiempo', 'pmsg']);
let SALE = [], tSale = 0;
function copiaV(v) {
  if (!v || typeof v !== 'object') return v;
  if (ArrayBuffer.isView(v)) { if (typeof SharedArrayBuffer !== 'undefined' && v.buffer instanceof SharedArrayBuffer) return v; return v instanceof DataView ? new DataView(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) : v.slice(); }
  if (v instanceof ArrayBuffer) return v.slice(0);
  return v;
}
function copiaD(d) {
  if (!d || typeof d !== 'object') return d;
  if (ArrayBuffer.isView(d) || d instanceof ArrayBuffer) return copiaV(d);
  if (Array.isArray(d)) { const a = new Array(d.length); for (let i = 0; i < d.length; i++) a[i] = copiaV(d[i]); return a; }
  if (Object.getPrototypeOf(d) !== Object.prototype) return d;
  const o = {}; for (const k in d) o[k] = copiaV(d[k]); return o;
}
const enviarYa = m => { try { parentPort.postMessage(m); } catch (e) { globalThis.calla?.(e) } };
function soltar() { tSale = performance.now(); if (!SALE.length) return; const l = SALE; SALE = []; enviarYa(l.length === 1 ? l[0] : { t: 'lote', l }); }
const quizaSoltar = () => { if (SALE.length && performance.now() - tSale > JUNTAR_MS) soltar(); };
const enviar = m => {
  if (JUNTAR_H && m && JUNTA_T.has(m.t)) { if (m.d !== undefined) m.d = copiaD(m.d); SALE.push(m); if (SALE.length >= 256) soltar(); return; }
  if (SALE.length) soltar();
  enviarYa(m);
};
const vEnt = []; for (let c = 0; c < NIN; c++) vEnt.push(entradas.subarray(c * B, (c + 1) * B));

let SRC = null, g = null, ocupado = 0, dU = new Set(), dV = new Set(), LV = 0;
/* (6f) Las órdenes guardadas hasta un bloque (`{o:'desde', k}`, ver aplazar()
   en hilo.js): [{ k, l }], y se aplican justo antes de calcular el bloque k. */
const pend = [];
function orden(m) {
  if (!m) return;
  /* (6j) Lo del hilo 0 llega junto (`{o:'lote'}`, ver vaciar() en hilo.js): uno a uno, en orden. */
  if (m.o === 'lote') { for (const x of m.l) orden(x); return; }
  if (m.o === 'desde') { pend.push({ k: m.k, l: [] }); return; }
  /* (6-dic-2026) Las unidades de este hilo que van al paso (reparto.js,
     modos()): en cuanto llega, no con lo guardado para un bloque. */
  if (m.o === 'alpaso') { dU = new Set(m.l); dV = new Set(m.v || []); LV = m.lv | 0; return; }   // (18-dic) dV: las de lo que tocas, LV bloques por delante (reparto.js, VIVO_MS)
  /* (6j) El hilo 0 espera, antes de sonar, a que lo de antes esté hecho (ver
     empezar() en hilo.js). Aquí y no en aplicar(): lo de antes ya se ha
     aplicado (o está guardado para su bloque), y no hay que esperar a eso. */
  if (m.o === 'sincro') { if (recoger) recoger(); Atomics.store(ctl, D.N + H, m.n); Atomics.notify(ctl, D.N + H); return; }   // y la basura de calentar y cargar, recogida (grafo.js)
  if (pend.length) {
    /* (6-dic-2026) CREAR ANTES lo que no suena todavía: los nodos de una
       unidad nueva (no está en la lista de este hilo, así que nadie tira de
       ellos hasta el bloque del cambio) van a `antes`, y se crean de uno en
       uno en los ratos libres (bucleAdelanto()); los que queden, justo antes
       de lo guardado (aplicarHasta). Lo que necesitan al nacer también va ya:
       las ranuras, y los búferes y WebAssembly que aún no estaban. Los que
       tocan algo de fuera al nacer (un plugin se engancha a su ayudante, un
       grabador, la entrada, un analizador) esperan con lo demás.
       DAWNING_ANTES_CREAR=0, como antes (para medir). */
    if (ANTES && g) {
      if (m.o === 'ranura' || (m.o === 'wasm' && !g.wasm.has(m.id)) || (m.o === 'buf' && !g.bufs.has(m.id))) { aplicar(m); return; }
      if (m.o === 'nodo' && m.u > 0 && TIPOS_ANTES.has(m.tipo) && !g.ordenU.includes(m.u)) { antes.push(m); return; }
    }
    pend[pend.length - 1].l.push(m); return;
  }
  aplicar(m);
}
const ANTES = process.env.DAWNING_ANTES_CREAR !== '0', antes = [];
const TIPOS_ANTES = new Set(['worklet', 'gain', 'panner', 'splitter', 'merger', 'delay', 'biquad', 'shaper', 'constant', 'osc', 'bufsrc', 'convolver', 'compressor', 'iir', 'remoto']);
let creadosAntes = 0, msAntes = 0;
function crearAntes(n) { while (antes.length && n-- > 0) { const m = antes.shift(), t = performance.now(); try { aplicar(m); } catch (e) { log(e && e.stack || e); } msAntes += performance.now() - t; creadosAntes++; } }
function aplicarHasta(j) { if (antes.length && pend.length && pend[0].k <= j) crearAntes(Infinity); while (pend.length && pend[0].k <= j) for (const x of pend.shift().l) { try { aplicar(x); } catch (e) { log(e && e.stack || e); } } }
function aplicar(m) {
  if (m.o === 'src') { SRC = m.src; return; }
  if (m.o === 'hola') {
    g = new Grafo({ sr: SR, B, enviar, precalcular: true, costes, log, fuera: !!D.offline });
    g.entradas = vEnt;
    g.relojB = D.reloj ? new Float64Array(D.reloj) : null;   // (6k) para los nodos `entradaAparato`
    g.plugins = apiPlugins(D);          // fase 5
    g.sinPlazo = process.env.DAWNING_SIN_PLAZO === '1';   // (6f) las pruebas: esperar a las ranuras sin plazo
    if (KG > 1) g.Bmax = KG * B;                          // (6y) los bloques grandes: los retardos, con sitio (grafo.js)
    if (!D.offline && (D.adelanto | 0)) g.reloj = ctl;    // (6f) no esperar por un bloque que ya ha sonado (esperarRanura)
    g.calentarAlCargar = !D.offline && process.env.DAWNING_CALENTAR !== '0';
    if (SRC) g.cargar(SRC, s => vm.runInThisContext(s, { filename: 'WORKLET_SRC' }));
    /* (6-dic, para depurar: ver hilo.js) los relojes de este hilo */
    if (process.env.DAWNING_DEPURAR_RELOJ === '1') g.depurar = s => require('fs').writeSync(2, 'VIVO hilo ' + H + ': ' + s + ' · kB ' + Atomics.load(ctl, 0) + ' · g.k ' + g.k + ' · md ' + Atomics.load(ctl, MODO) + ' · unidades ' + g.ordenU.map(u => u + (dU.has(u) ? 'D' : '') + '@' + (g.unidades.get(u) || {}).j).join(' ') + ' · pend ' + pend.map(x => x.k).join(',') + '\n');
    Atomics.store(ctl, D.N + H, 1); Atomics.notify(ctl, D.N + H);
    return;
  }
  if (g) g.orden(m);
}

let rt = 'sin aparato';
if (D.addon) { try { rt = require(D.addon).unirse(); } catch (e) { rt = 'no: ' + (e && e.message || e); } }
parentPort.postMessage({ t: 'obrero', hilo: H, rt });

/* El bucle: un bloque cada vez que el hilo 0 publica uno nuevo, sin saltarse
   ninguno (todos los hilos llevan el mismo reloj). */
/* (fase 6e) En tiempo real (salvo DAWNING_OCIOSOS=0), el hilo 0 sólo despierta a
   los que tienen unidades, cada uno en su palabra (`YO`), con el número de
   bloque. Uno sin trabajo duerme ahí y lee sus órdenes cada 2–20 ms. Al
   volver a tener trabajo se salta los bloques que no ha calculado: su reloj
   (`g.f`) se pone en el del bloque que le toca, (v−1)·B, el mismo que lleva
   el hilo 0. */
const OCIOSOS = !D.offline && process.env.DAWNING_OCIOSOS !== '0', YO = OCIOSOS ? 2 * D.N + 1 + H : 0;
let k = Atomics.load(ctl, YO);
/* Las órdenes se leen también mientras se espera: el hilo 0 sólo manda las
   de un bloque cuando todos han acabado el anterior, así que da igual
   leerlas antes; y lo pesado (WORKLET_SRC, crear nodos) no cae dentro de un
   bloque. */
let r;
const leer = () => { while ((r = receiveMessageOnPort(port))) { try { orden(r.message); } catch (e) { log(e && e.stack || e); } } };
/* Lo calculado de un bloque, al registro de lo ocupado (y lo esperado). */
/* (11-dic-2026) DAWNING_PERFIL=1: cada 20 s, en qué se va el grafo de este
   hilo (como el hilo 0, en hilo.js), lo ocupado y las vueltas del bucle. */
const PV = { t: 0, oc: 0, vueltas: 0, espera02: 0, giros: 0, cpu: null, c0: 0, cR: 0 };
const cpuHilo = () => { const c = process.threadCpuUsage ? process.threadCpuUsage() : null; return c ? (c.user + c.system) / 1000 : 0; };
function perfilHilo() {
  const t = performance.now();
  if (!PV.t) { PV.t = t; PV.oc = ocupado; PV.cpu = cpuHilo(); return; }
  if (t - PV.t < 20000) return;
  const l = [...g.perfil].sort((a, b) => b[1] - a[1]), tot = l.reduce((a, x) => a + x[1], 0);
  const cpu = cpuHilo();
  log('perfil (' + ((t - PV.t) / 1000).toFixed(0) + ' s): CPU del hilo ' + (100 * (cpu - PV.cpu) / (t - PV.t)).toFixed(0) + ' % (calculando bloques ' + (100 * PV.cR / (t - PV.t)).toFixed(0) + ' %) · ocupado ' + (ocupado - PV.oc).toFixed(0) + ' ms, en los nodos ' + tot.toFixed(0) + ' ms · vueltas ' + PV.vueltas + ', esperas de 0,2 ms ' + PV.espera02 + ', giros ' + PV.giros + ', dormidas ' + PV.dormidas + ' · ' + l.slice(0, 10).map(([k, v]) => k + ' ' + v.toFixed(0) + ' ms').join(' · '));
  g.perfil.clear(); PV.t = t; PV.oc = ocupado; PV.cpu = cpu; PV.vueltas = PV.espera02 = PV.giros = PV.dormidas = 0; PV.cR = 0;
}
function apuntar(t0, e0) {
  const ahora = performance.now(), d = ahora - t0 - (g.espera - e0); ocupado += d; costes[costes.length - 1 - H] += d;
  if (g.perfil) { if (PV.c0) { PV.cR += cpuHilo() - PV.c0; PV.c0 = 0; } perfilHilo(); }
  if (H < 16) {
    costes[costes.length - 17 - H] += g.espera - e0;    // (fase 6e) lo que espera a las ranuras de otros hilos (hilo.js lo escribe con DAWNING_MEDIR)
    costes[costes.length - 33 - H] = g.plTarde || 0;     // (20-dic-2026) los bloques de plugin perdidos, para el medidor (hilo.js, medirCarga)
  }
  const t = g.plPerdidos(ahora); if (t) log(t);         // (20-dic-2026) y al registro, sonando
}
/* (fase 6f) EL ADELANTO (`claude/procesado-anticipado.md`): con D.adelanto
   = L bloques, el hilo 0 no despierta a nadie. Este hilo calcula sus pistas
   por su cuenta, bloque a bloque (`j`), hasta L por delante del que suena
   (`ctl[0]`), y cada bloque queda en el anillo de sus ranuras. Empieza con el
   primer bloque del hilo 0, cuando ya le ha mandado las órdenes de antes.
   Si se queda atrás (el hilo 0 ya sacó ese bloque, en silencio), salta al
   que suena, con su reloj en (j−1)·B. Sin unidades no calcula. Las órdenes
   se aplican entre bloque y bloque: lo que llega «ya» cae hasta L bloques
   más tarde (decidido); lo que llega con su instante, en su sitio. */
/* (6f, paso 2) Cuánto por delante, en cada vuelta: ADEL, o 0 si alguna de
   sus pistas está en directo (o cuelga de una), y entonces calcula el bloque
   que suena, al paso del hilo 0, como sin adelanto. Lo escribe el hilo 0 en
   `ctl[2N+1+H]` (reparto.js, modos()). Desde el 6-dic, 0 sólo si TODAS sus
   unidades van al paso: las que van al paso, por la lista `dU` (abajo). */
const ADEL = !D.offline ? (D.adelanto | 0) : 0, MODO = 2 * D.N + 1 + H;
/* (fase 6, 5-dic-2026) AL PASO, GIRAR: un hilo al paso sabe cuándo llega el
   bloque siguiente (un periodo después del que vio): duerme hasta GIRO ms
   antes y da vueltas hasta verlo, en vez de esperar a que lo despierte el
   aviso del hilo 0 (lo que tarda en despertar, cada bloque, se sumaba a la
   cadena del hilo 0). Si no llega (el motor parado), vuelve a dormir como
   siempre. Con DAWNING_GIRO_MS=0, como antes. Cuesta unos 10–15 puntos de
   un núcleo (cola 343). (M1, 11-dic-2026) 0,03 ms de fábrica (era 0,1, como
   en grafo.js, esperarRanura): a búfer 64 giraba 1.500 veces por segundo y
   cada hilo al paso gastaba ~17 % sólo en eso; con 0,03, ~6 %, y el hilo 0
   tarda ~15 µs más por bloque. DAWNING_GIRO_MS=0.1, como antes.
   (15-dic-2026) APAGADO DE FÁBRICA: medido en la app (cola 474/477, 40 Softube
   a 96 kHz/64), los dos hilos al paso daban 1.500 vueltas por segundo cada
   uno, unos 14 puntos, y sin ellas el motor pasa del 71–73 % al 62 % sin un
   bloque tarde más (el aviso del hilo 0 y esperarRanura, que sí sigue
   girando, bastan). DAWNING_GIRO_PASO_MS=0.03 lo vuelve a poner; cambia
   sólo éste (no el de esperarRanura), y si no está, DAWNING_GIRO_MS. */
const GIRO_E = process.env.DAWNING_GIRO_PASO_MS != null && process.env.DAWNING_GIRO_PASO_MS !== '' ? process.env.DAWNING_GIRO_PASO_MS : process.env.DAWNING_GIRO_MS, GIRO = GIRO_E != null && GIRO_E !== '' ? Math.max(0, +GIRO_E || 0) : 0, PER = B / SR * 1000;
/* (M1) Por delante y sin nada listo, lejos (más de 4 bloques): se mira cada
   1 ms en vez de cada 0,2. DAWNING_ESPERA_LEJOS=0, como antes. */
const LEJOS = process.env.DAWNING_ESPERA_LEJOS !== '0';
let kVisto = 0, tVisto = 0;
const SALTO = process.env.DAWNING_SALTO !== '0';    // (6j) ver abajo; =0, como antes (para medir)
const MEDIR_CREAR_O = process.env.DAWNING_CREAR_MEDIR === '1', LENT = [], VENT = [], LENTOS = [], V8 = require('v8'), PER_MS = B / SR * 1000;
let vigila = 0, minAd = 1e9, minAdK = 0, vent = MEDIR_CREAR_O ? 12 : 0, reservas = 0, faltas = 0, dtB = 0, kDep = -1, tDep = 0, depDicho = false;    // vent: (medir) cuántos bloques más se apuntan, tras aplicar lo aplazado o al empezar
/* (fase 6, 6-dic-2026) UN RELOJ POR UNIDAD. Antes, el hilo llevaba un solo
   reloj (`j`): o todo por delante o, con una sola unidad en directo, todo al
   paso. Ahora cada unidad lleva el suyo (`U.j` en grafo.js, el próximo bloque
   que le toca): las de `dU` (la lista del reparto: las pistas en directo y lo
   que cuelga de ellas) calculan el bloque que suena, y las demás siguen por
   delante, hasta `md` bloques. En cada vuelta se calcula el bloque más atrasado
   de los que se pueden calcular, con todas las unidades que van por él, en
   el orden del reparto (renderUnidades): las del paso, primero, en cuanto
   llega su bloque.
   - Una unidad nueva empieza donde se aplicaron las órdenes que la traen
     (`jNuevo`); una que se ha quedado atrás (el hilo 0 ya sacó ese bloque,
     en silencio) salta al que suena, como antes el hilo entero.
   - Lo guardado para el bloque k (`{o:'desde', k}`, aplazar() en hilo.js) se
     aplica cuando TODAS han llegado a k: hasta entonces, las de por delante
     no pasan de k−1 (`tope`) y las del paso siguen. Cambia el grafo entero,
     y ninguna unidad puede calcular un bloque con el grafo que no es.
   - RESERVA: con unidades al paso que van a hacer falta, un bloque por
     delante sólo si cabe antes del siguiente que suena (con lo que cuestan,
     `costes`, más un margen de RESERVA_F periodos menos lo de las del paso):
     si no, se espera al bloque que suena y se calcula primero lo del paso.
     DAWNING_RESERVA=0, sin reserva (para medir). */
/* (fase 6y, 8-dic-2026) LOS BLOQUES GRANDES POR DELANTE, como Reaper: las
   unidades que van por delante, en un hilo sin nada al paso, se calculan de
   KG bloques en KG bloques (KG·B muestras, 512 de fábrica: con 64 de buffer,
   8 bloques de una vez). Cada bloque del motor cuesta casi lo mismo sea del
   tamaño que sea (llamar a cada nodo y a cada procesador, mezclar, mirar si
   duermen): medido en el banco, club en un hilo, 31 s con bloques de 64 y
   13 s con bloques de 512. El hilo espera a tener KG bloques libres y los
   calcula juntos: lo que lleva por delante va de L−KG a L (KG, como mucho la
   mitad del adelanto, para que siempre quede la otra mitad). Con unidades al
   paso, de uno en uno, como antes (la RESERVA no deja sitio para tanto). Lo
   que no va con bloques grandes (grandeOk() en grafo.js): un plugin, la
   entrada del aparato, un ciclo. Antes de sonar y hasta un cambio de grafo
   (`tope`), lo que falte, de uno en uno.
   DAWNING_BLOQUE_GRANDE=n (muestras; 0, como antes). */
const KG_ENV = process.env.DAWNING_BLOQUE_GRANDE, KG_MUESTRAS = KG_ENV != null && KG_ENV !== '' ? Math.max(0, +KG_ENV || 0) : 512;
const KG = ADEL ? Math.max(1, Math.min(Math.floor(KG_MUESTRAS / B), Math.floor((ADEL + 1) / 2))) : 1;
let grandes = 0, gB = 0;
/* (18-dic-2026) AL PASAR AL PASO, SIN BLOQUES GRANDES ANTES. Una unidad que
   pasa al paso (la seleccionada cuando empiezas a tocar) aún tiene por delante
   lo que ya calculó (hasta ADEL bloques) y no le toca hasta que el que suena
   llega allí; mientras, el hilo seguía con los bloques grandes de las demás
   (KG de una vez: a 32, 16 bloques de una pista con plugins, unos 4 ms) y,
   si uno de esos coincidía con su primer bloque al paso, éste llegaba tarde y
   detrás 12–13 más («el anterior seguía en marcha»): el tropiezo al empezar a
   tocar. Medido en su Mac (cola 525–532, 8 pistas × 5 plugins, 96k/32): 13–14
   cortes en cada paso, 0 sin bloques grandes. Ahora, CERCA bloques antes de
   que le toque, el hilo calcula de uno en uno, y los plugins de las demás, con
   el plazo de al paso. DAWNING_CERCA=0, como antes. */
const CERCA_E = process.env.DAWNING_CERCA, CERCA = CERCA_E != null && CERCA_E !== '' ? Math.max(0, +CERCA_E || 0) : 2 * KG + 2;
const BG_FASE = process.env.DAWNING_BG_FASE !== '0';    // (R2) cada hilo, a su fase (ver arriba)
const RESERVA = process.env.DAWNING_RESERVA !== '0', RESERVA_F = process.env.DAWNING_RESERVA_F != null && process.env.DAWNING_RESERVA_F !== '' ? +process.env.DAWNING_RESERVA_F : 0.3;
const costeU = u => costes[u % costes.length] || 0;
/* (15-dic-2026) HILOS QUE DUERMEN DE VERDAD (ver hilo.js, `aviso`): sin
   unidades, o esperando a tener sitio para el bloque grande, el hilo duerme
   en su AVISO (ctl[3N+1+H]) en vez de en ctl[0], que el hilo 0 toca en cada
   bloque; para el bloque grande pide el bloque que le hace falta en
   ctl[4N+1+H]. DAWNING_DORMIR_HILOS=0, como antes. */
const DORMIR_HILOS = !D.offline && process.env.DAWNING_DORMIR_HILOS !== '0' && ctl.length >= 5 * D.N + 1;
const AVI = 3 * D.N + 1 + H, PIDE = 4 * D.N + 1 + H;
PV.dormidas = 0;
function bucleAdelanto() {
  let quieto = 0, jNuevo = 1, hasta = 0;
  const lista = [], js = [], grande = [], uno = [];
  for (;;) {
    /* (6j) Primero el reloj y cuánto por delante, y después las órdenes: el
       hilo 0 las manda antes de publicar el bloque (o de soltar el freno,
       ver aLuego() en hilo.js), así que si aquí se ve el bloque nuevo, sus
       órdenes ya están en la cola. Al revés, podía calcular el bloque k sin
       haber leído lo que le tocaba en él. */
    const av = DORMIR_HILOS ? Atomics.load(ctl, AVI) : 0;   // antes de leer: lo que llegue después la cambia
    const kB = Atomics.load(ctl, 0);
    if (kB < 0) return;
    PV.vueltas++;
    quizaSoltar();
    const md = Atomics.load(ctl, MODO);
    if (kB !== kVisto) { const t = performance.now(); if (kVisto > 0 && kB === kVisto + 1) dtB = t - tVisto; kVisto = kB; tVisto = t; }
    leer();
    const us = g ? g.ordenU : [];
    /* (6j) UN HILO SIN UNIDADES no calcula: lo guardado para el bloque k
       (aplazar() en hilo.js) lo aplica en cuanto le llega (SALTO), y sus
       unidades nuevas empiezan en k, L por delante con los demás. Antes lo
       aplicaba cuando el que suena llegaba a k−1, sin margen, y en ese mismo
       bloque sus nodos nuevos hacían sus primeras llamadas: los cortes de
       después de reconstruir, cuando el reparto pone pistas en hilos que
       estaban parados (medido en el M4 al ritmo del aparato: 4–7 bloques).
       Con DAWNING_SALTO=0, cuando el que suena llega a k−1. */
    if (!us.length) {
      if (pend.length) {
        const k0 = SALTO ? Math.max(pend[0].k, kB + 1) : kB + 1;
        if (pend[0].k <= k0) { const ta = performance.now(); if (g) g.f = (k0 - 1) * B; aplicarHasta(k0); jNuevo = k0; if (MEDIR_CREAR_O) { LENT.push('b' + k0 + ' aplica ' + (performance.now() - ta).toFixed(1) + 'ms con ' + (k0 - kB) + ' por delante'); vigila = 60; vent = 14; VENT.push('|'); } continue; }
      }
      if (antes.length) { crearAntes(1); continue; }
      quizaSoltar();
      if (DORMIR_HILOS) { PV.dormidas++; Atomics.wait(ctl, AVI, av, quieto < 50 ? 2 : 20); }
      else Atomics.wait(ctl, 0, kB, quieto < 50 ? 2 : 20);
      quieto++;
      continue;
    }
    /* Los relojes: las nuevas, donde se aplicó lo que las trae; las que se
       han quedado atrás, al que suena. Y lo que necesitan las del paso. */
    let minJ = Infinity, hayD = false, cD = 0, cerca = false;
    for (const u of us) {
      const U = g.unidades.get(u); if (!U) continue;
      if (U.j == null) U.j = jNuevo;
      if (kB >= 1 && U.j < kB) U.j = kB;
      if (U.j < minJ) minJ = U.j;
      if (dU.has(u)) { const lim = kB + 1 + (dV.has(u) ? LV : 0); if (U.j <= lim) { hayD = true; cD += costeU(u); } else if (U.j <= lim + CERCA) cerca = true; }
    }
    /* (18-dic) cerca: una que acaba de pasar al paso y aún tiene por delante
       lo calculado; le toca en menos de CERCA bloques (ver CERCA, arriba) */
    g.conPaso = hayD || cerca;     // (6-dic) un plugin por delante puede esperar más a su ayudante si no hay nada al paso (grafo.js)
    /* Lo guardado, cuando todas han llegado a su bloque (ver arriba). */
    if (pend.length && pend[0].k <= minJ) {
      const ta = performance.now();
      g.f = (minJ - 1) * B; aplicarHasta(minJ); jNuevo = minJ;
      if (MEDIR_CREAR_O) { LENT.push('b' + minJ + ' aplica ' + (performance.now() - ta).toFixed(1) + 'ms con ' + (minJ - kB) + ' por delante'); vigila = 40; vent = 14; VENT.push('|'); }
      continue;
    }
    /* (6j) Antes del primer bloque, sólo con el permiso del hilo 0 (`ctl[N]`,
       ver empezar() en hilo.js): sus L primeros bloques, antes de sonar (las
       del paso, no). */
    const tope = pend.length ? pend[0].k - 1 : Infinity;
    /* Los bloques que se pueden calcular, del más atrasado al más adelantado:
       uno al paso (el que suena, o uno que ya sonó) se calcula esperando a lo
       que haga falta; uno por delante, con las unidades que ya lo tienen todo
       (renderUnidades), y si no se ha podido con ninguna, el siguiente. */
    js.length = 0;
    if (kB >= 1 || Atomics.load(ctl, D.N) === 1) for (const u of us) {
      const U = g.unidades.get(u); if (!U) continue;
      if (U.j <= Math.min(dU.has(u) ? kB + (dV.has(u) ? LV : 0) : kB + md, tope) && !js.includes(U.j)) js.push(U.j);
    }
    js.sort((a, b) => a - b);
    let hecho = false, jm = Infinity, objetivo = Infinity, faltaR = false;
    for (let t = 0; t < js.length && t < 4 && !hecho; t++) {
      jm = js[t];
      lista.length = 0; let cA = 0, conV = false;
      for (const u of us) { const U = g.unidades.get(u); if (!U || U.j !== jm) continue; const v = dV.has(u); if (jm > Math.min(dU.has(u) ? kB + (v ? LV : 0) : kB + md, tope)) continue; lista.push(u); cA += costeU(u); if (v && jm > kB) conV = true; }
      if (!lista.length) continue;
      /* (6y) LOS BLOQUES GRANDES (ver KG): por delante y sin nada al paso en
         este hilo. Con KG bloques libres, de una vez las que pueden; con
         menos y KG o más ya calculados, se espera; si no, de uno en uno. */
      let nb = 1;
      const kgH = KG > 1 && !hayD && !cerca && jm > kB ? Math.min(KG, Math.floor((md + 1) / 2)) : 1;
      if (kgH > 1) {
        grande.length = 0; uno.length = 0;
        for (const u of lista) (g.grandeOk(g.unidades.get(u)) ? grande : uno).push(u);
        if (grande.length) {
          const libres = Math.min(kB + md, tope) - jm + 1;
          /* (R2) a su fase: hasta el siguiente múltiplo de kgH desplazado H */
          const quiero = BG_FASE ? kgH - (((jm - 1 + H) % kgH) + kgH) % kgH : kgH;
          if (libres >= quiero) nb = quiero;
          else if (kB >= 1 && jm - 1 - kB >= kgH && !pend.length) {
            /* las grandes esperan; las demás, de uno en uno, como siempre */
            if (!uno.length) { objetivo = Math.min(objetivo, jm + quiero - 1 - md); continue; }
            lista.length = 0; for (const u of uno) lista.push(u);
          }
        }
      }
      if (nb > 1) {
        const t0 = performance.now(), e0 = g.espera; if (g.perfil) PV.c0 = cpuHilo();
        let n1 = 0, n2 = 0;
        try { n1 = g.renderUnidades(jm, grande, false, nb); } catch (e) { n1 = 1; log(e && e.stack || e); }
        if (uno.length) { try { n2 = g.renderUnidades(jm, uno, false); } catch (e) { n2 = 1; log(e && e.stack || e); } }
        if (!n1 && !n2) { faltas++; faltaR = true; continue; }
        apuntar(t0, e0); if (n1) { grandes++; gB += nb; }
        const hh = n1 ? jm + nb - 1 : jm;
        if (hh > hasta) { hasta = hh; Atomics.store(ctl, H, hh); }
        hecho = true; continue;
      }
      /* RESERVA, sólo al ritmo del aparato (en el banco sin ritmo, los
         bloques llegan más deprisa que un periodo y no habría hueco nunca). */
      const cabe = !(RESERVA && hayD && kB >= 1 && jm > kB && !conV && dtB > 0.5 * PER) || cA <= tVisto + PER - performance.now() + RESERVA_F * PER - cD;
      if (!cabe) { reservas++; break; }
      if (vigila > 0 && MEDIR_CREAR_O && jm > kB) { vigila--; const ad = jm - Atomics.load(ctl, 0); if (ad < minAd) { minAd = ad; minAdK = jm; } }
      const t0 = performance.now(), e0 = g.espera, h0 = vent > 0 ? V8.getHeapStatistics().used_heap_size : 0; if (g.perfil) PV.c0 = cpuHilo();
      let n = 0;
      /* (18-dic) lo que tocas, por delante, espera a lo que le llega como al paso */
      try { n = g.renderUnidades(jm, lista, jm <= kB || conV); } catch (e) { n = 1; log(e && e.stack || e); }
      if (!n) { faltas++; faltaR = true; continue; }
      apuntar(t0, e0);
      if (MEDIR_CREAR_O) { const d = performance.now() - t0; if (d > PER_MS && LENTOS.length < 40) LENTOS.push(jm + ':' + d.toFixed(1) + '/' + (jm - Atomics.load(ctl, 0))); }
      if (vent > 0) { vent--; const d = performance.now() - t0, dh = (V8.getHeapStatistics().used_heap_size - h0) / 1048576; VENT.push(jm + ':' + d.toFixed(1) + (Math.abs(dh) >= 1 ? '(' + (dh > 0 ? '+' : '') + dh.toFixed(0) + 'MB)' : '') + '/' + (jm - Atomics.load(ctl, 0))); }
      if (jm > hasta) { hasta = jm; Atomics.store(ctl, H, jm); }
      hecho = true;
    }
    if (hecho) { quieto = 0; continue; }
    /* (fase 6w) Lo grande que quiere dormir (grafo.js, mirarHueco): con
       unidades al paso, hasta 0,3 periodos antes del bloque siguiente; si no,
       medio periodo. */
    if (g.aMirar && g.aMirar.length) {
      const ahora = performance.now(), lim = hayD ? tVisto + 0.7 * PER - GIRO : ahora + 0.5 * PER;
      if (lim > ahora + 0.05) { try { g.mirarHueco(lim); } catch (e) { log(e && e.stack || e); } continue; }
      g.aMirar.length = 0;
    }
    /* (6-dic) Un rato libre: un nodo de los de `antes` (ver orden()). Con
       unidades al paso, sólo si queda medio periodo para el bloque siguiente. */
    if (antes.length && (!hayD || tVisto + PER - performance.now() > 0.5 * PER)) { crearAntes(1); continue; }
    /* Por delante y sin nada que ya lo tenga todo: un momento, y otra vez. */
    if (js.length && !hayD) {
      /* (15-dic-2026) sólo esperando sitio para el bloque grande: dormir hasta el bloque que hace falta */
      if (DORMIR_HILOS && objetivo !== Infinity && !faltaR && objetivo > kB) {
        quizaSoltar();
        Atomics.store(ctl, PIDE, objetivo);
        const k1 = Atomics.load(ctl, 0);
        if (k1 >= 0 && k1 < objetivo) { PV.dormidas++; Atomics.wait(ctl, AVI, av, 20); }
        Atomics.store(ctl, PIDE, 0);
        continue;
      }
      quizaSoltar(); PV.espera02++; Atomics.wait(ctl, 0, kB, LEJOS && js[0] - kB > 4 ? 1 : 0.2); continue;
    }
    if (g && g.depurar) { if (kB !== kDep) { kDep = kB; tDep = performance.now(); depDicho = false; } else if (!depDicho && performance.now() - tDep > 3000) { depDicho = true; g.depurar('quieto 3 s (jm ' + jm + ', tope ' + tope + ', minJ ' + minJ + ', hayD ' + hayD + ')'); } }
    /* (fase 6, 5-dic-2026) AL PASO, GIRAR: con unidades al paso, este hilo
       sabe cuándo llega el bloque siguiente (un periodo después del que vio):
       duerme hasta GIRO ms antes y da vueltas hasta verlo. */
    if (GIRO && hayD && quieto < 50) {
      quizaSoltar();
      const falta = tVisto + PER - GIRO - performance.now();
      if (falta > 0.05) Atomics.wait(ctl, 0, kB, falta);
      const t1 = performance.now(); PV.giros++;
      while (Atomics.load(ctl, 0) === kB && performance.now() - t1 < GIRO + 0.5) { }
      if (Atomics.load(ctl, 0) === kB) quieto++;
      continue;
    }
    quizaSoltar(); Atomics.wait(ctl, 0, kB, quieto < 50 ? 2 : 20); quieto++;
  }
}
if (ADEL) bucleAdelanto();
else for (;;) {
  let v = Atomics.load(ctl, YO);
  if (v === k) { for (let i = 0; i < 2000 && v === k; i++) v = Atomics.load(ctl, YO); }
  let quieto = 0;    // parado (el motor en pausa, o sin trabajo): se mira cada vez más despacio, hasta 20 ms
  while (v === k) {
    leer();
    if (OCIOSOS) { const k0 = Atomics.load(ctl, 0); if (k0 < 0) { v = -1; break; } if (g && k0 > 1 && (k0 - 1) * B > g.f) g.f = (k0 - 1) * B; }   // sin trabajo: el reloj, al día (nunca por delante)
    Atomics.wait(ctl, YO, k, quieto < 50 ? 2 : 20); quieto++; v = Atomics.load(ctl, YO);
  }
  if (v < 0) break;
  if (OCIOSOS) { k = v; if (g) g.f = (v - 1) * B; } else k++;
  leer();
  const t0 = performance.now(), e0 = g ? g.espera : 0;
  try { if (g) g.renderHilo(k, false); } catch (e) { log(e && e.stack || e); }
  if (g) apuntar(t0, e0);
  Atomics.store(ctl, H, k); Atomics.notify(ctl, H);
  quizaSoltar();                 // (18-dic) lo de la página, ya entregado el bloque
  if (g && g.aMirar && g.aMirar.length) try { g.mirarHueco(t0 + 0.6 * PER); } catch (e) { log(e && e.stack || e); }   // (fase 6w) lo grande, en el hueco
}
soltar();
if (g) log('ocupado ' + ocupado.toFixed(0) + ' ms, esperando a otros ' + g.espera.toFixed(0) + ' ms en ' + Math.max(k, Atomics.load(ctl, H)) + ' bloques' + (ADEL ? ' · al paso ' + dU.size + ' unidades' + (KG > 1 ? ' · bloques grandes ' + grandes + (grandes ? ' (de ' + (gB / grandes).toFixed(1) + ' de media, hasta ' + KG + ')' : '') : '') + ' · reservas ' + reservas + ' · sin lo de otro hilo ' + faltas + (g.propias ? ' · ranuras propias calladas ' + g.propias : '') + (creadosAntes ? ' · creados antes ' + creadosAntes + ' en ' + msAntes.toFixed(0) + ' ms' : '') : '') + (g.plTarde ? ' · bloques de plugin perdidos ' + g.plTarde : '') + (g.huecosSueno ? ' · miradas en el hueco ' + g.huecosSueno + ' (' + g.msHueco.toFixed(0) + ' ms)' : ''));
if (g && resumenCrear) { const t = resumenCrear(g); if (t) log(t + (LENT.length ? ' · al aplicar lo aplazado: ' + LENT.slice(0, 12).join(', ') + ' · lo menos por delante después: ' + (minAd === 1e9 ? '-' : minAd + ' bloques (en el ' + minAdK + ')') : '') + (VENT.length ? ' · bloques (ms/por delante): ' + VENT.join(' ') : '') + (LENTOS.length ? ' · los de más de un periodo: ' + LENTOS.join(' ') : '')); }
if (D.addon) { try { require(D.addon).salir(); } catch (e) { globalThis.calla?.(e) } }
process.exit(0);
