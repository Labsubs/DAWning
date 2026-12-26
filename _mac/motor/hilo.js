/* ============================================================================
   DAWning para Mac · el hilo de audio del motor (fase 3a, 30-nov-2026)

   El grafo (grafo.js) con los procesadores de WORKLET_SRC, movido por la
   llamada de Core Audio a través del addon: `esperarR` bloquea el hilo hasta
   el bloque siguiente y `hechoR` deja la salida. Entre bloque y bloque se
   leen las órdenes de la página con `receiveMessageOnPort`, sin volver al
   bucle de eventos (que no vuelve a correr una vez empieza el audio).

   Antes de arrancar: llega WORKLET_SRC ('src') y el saludo del contexto
   ('hola'); se registran los búferes en el addon y el hilo se une al
   workgroup de audio del aparato (tiempo real).

   La salida va en los dos primeros canales del aparato (fase 3a). Cada 4
   bloques se manda a la página cuánto lleva (`tiempo`).

   Multinúcleo (fase 4): con hilos de trabajo (obrero.js, `D.obreros`: sus
   puertos), este hilo reparte el grafo (reparto.js): recibe todas las
   órdenes, las manda a cada hilo y, en cada bloque, publica su número en
   `ctl[0]`, procesa sus unidades y el destino y espera a que los demás
   acaben. Las entradas del aparato las copia en `entradas`, que leen todos.
   ========================================================================== */
'use strict';
const { workerData: D, parentPort, receiveMessageOnPort } = require('worker_threads');
const vm = require('vm');
/* Pruebas (fase 6a): con DAWNING_AZAR_FIJO=1, Math.random con semilla, para que
   dos pasadas del mismo proyecto salgan iguales y se puedan comparar. */
if (process.env.DAWNING_AZAR_FIJO === '1') { let s = 12345 + 7919 * (0); Math.random = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296); }
const path = require('path');
const { Grafo, nuevaRanura, apiPlugins, resumenCrear, recoger } = require(path.join(__dirname, 'grafo.js'));
const { Reparto } = require(path.join(__dirname, 'reparto.js'));
const { MidiNativo } = require(path.join(__dirname, 'midi-nativo.js'));     // (6y) el MIDI de entrada, en el motor
const M = D.offline ? null : D.prueba ? require(path.join(__dirname, 'prueba-addon.js'))(D.prueba) : require(D.addon);
const port = D.puerto, B = D.B, SR = D.sr, NIN = D.nin | 0, NOUT = Math.max(2, D.nout | 0);
const log = s => parentPort.postMessage({ log: s });

let SRC = null, g = null, suspendido = false, prueba = null, fTotal = 0;
/* (19-dic-2026) LA SALIDA CALLADA, para EL PLAY DE CALENTAR de la página
   (reloj-del-planificador.js). `{o:'mudo', on:true}` deja el aparato en
   silencio mientras todo se sigue calculando igual; `{o:'mudo', on:false}`
   lo suelta ya, y con `max` (ms), cuando lo que sale lleva un cuarto de
   segundo por debajo de MUDO_SUELO (las colas de reverb y delay de lo
   calentado ya no se oyen) o al pasar `max`. Al soltar, la salida sube en
   20 ms (sin clic) y se avisa a la página (`{t:'mudo', on:false}`), que
   deja de callar sus medidores. */
const MUDO_SUELO = 1e-3, MUDO_QUIETO_B = Math.ceil(0.25 * SR / B), MUDO_SUBIR = Math.max(1, Math.round(0.02 * SR));
let mudo = 0, mudoQuieto = 0, mudoHasta = 0, mudoSube = 0;
function mudoSoltar() { if (mudo) mudoSube = MUDO_SUBIR; mudo = 0; enviar({ t: 'mudo', on: false }); }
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
const enviarYa = m => { try { port.postMessage(m); } catch (e) { globalThis.calla?.(e) } };
function soltar() { tSale = performance.now(); if (!SALE.length) return; const l = SALE; SALE = []; enviarYa(l.length === 1 ? l[0] : { t: 'lote', l }); }
const quizaSoltar = () => { if (SALE.length && performance.now() - tSale > JUNTAR_MS) soltar(); };
const enviar = m => {
  if (JUNTAR_H && m && JUNTA_T.has(m.t)) { if (m.d !== undefined) m.d = copiaD(m.d); SALE.push(m); if (SALE.length >= 256) soltar(); return; }
  if (SALE.length) soltar();
  enviarYa(m);
};

/* Multinúcleo: los puertos de los hilos de trabajo y la memoria compartida. */
const OB = D.obreros || [], N = 1 + OB.length, MULTI = N > 1;
const ctl = MULTI ? new Int32Array(D.ctl) : null, costes = D.costes ? new Float64Array(D.costes) : null;
const entC = MULTI ? new Float32Array(D.entradas) : null;
let rep = null, kB = 0, ocupado0 = 0, barrera0 = 0;
const MEDIR = process.env.DAWNING_MEDIR === '1', ocAnt = [];
const MEDIR_CREAR_H = process.env.DAWNING_CREAR_MEDIR === '1', UMBRAL = +process.env.DAWNING_LENTAS_MS || 1;
/* (fase 6e) LOS OCIOSOS NO SE DESPIERTAN: en tiempo real, cada bloque sólo
   despierta (y espera) a los hilos de trabajo que tienen alguna unidad
   (`rep.activos`), cada uno en su palabra de `ctl` (2N+1+h); los demás
   duermen y miran sus órdenes cada 2–20 ms. Despertar a los que no tienen
   nada retrasaba a los que sí: tangerine a 64 con 8 hilos (trabajo en 4) iba
   al 25 % del periodo, y con 4 hilos al 20 %; así, con 8, al 20 %.
   DAWNING_OCIOSOS=0 vuelve a despertarlos a todos. DAWNING_SIN_PLAZO=1
   (pruebas): se espera a todos sin plazo, para comparar bit a bit en una
   máquina lenta. */
const OCIOSOS = MULTI && !D.offline && process.env.DAWNING_OCIOSOS !== '0', SIN_PLAZO = process.env.DAWNING_SIN_PLAZO === '1';
/* (fase 6f) EL ADELANTO (`claude/procesado-anticipado.md`): con D.adelanto
   = L bloques, los hilos de trabajo calculan las pistas por su cuenta hasta
   L bloques por delante (obrero.js) y este hilo, en la llamada, sólo el
   máster: lee lo de las pistas de sus ranuras (un anillo), esperando como
   mucho al 70 % del periodo, y no espera a nadie al final. */
const ADEL = MULTI && !D.offline ? (D.adelanto | 0) : 0;
const despierta = h => 2 * N + 1 + h;
/* (15-dic-2026) HILOS QUE DUERMEN DE VERDAD. Con el adelanto, el hilo 0
   despertaba en cada bloque a TODOS los hilos de trabajo (`notify` de
   ctl[0]), también a los que no tenían nada que hacer: un hilo sin pistas, o
   uno que espera a tener sitio para su bloque grande (8 bloques a búfer 64),
   se despertaba 1.500 veces por segundo para volver a dormirse. Medido en la
   app (40 Softube, 96 kHz/64): el motor, 63 % parado y 107 % sonando, frente
   a 27 % en el banco con lo mismo; con un proyecto casi vacío, 58 % con los
   hilos de fábrica y 17 % con uno. Ahora esos dos duermen en su AVISO
   (`aviso(h)`, ver lanzar.js) y sólo se les despierta cuando les llegan
   órdenes, cuando cambia su modo o cuando llega el bloque que pidieron
   (`pide(h)`). Los demás, como antes. DAWNING_DORMIR_HILOS=0, como antes. */
const aviso = h => 3 * N + 1 + h, pide = h => 4 * N + 1 + h;
const DORMIR_HILOS = MULTI && !D.offline && process.env.DAWNING_DORMIR_HILOS !== '0';
function avisar(h) { if (DORMIR_HILOS) { Atomics.add(ctl, aviso(h), 1); Atomics.notify(ctl, aviso(h)); } }
function avisarTodos() { if (DORMIR_HILOS) for (let h = 1; h < N; h++) avisar(h); }
/* Tras publicar el bloque kB: los que pidieron llegar a él (o antes). */
function despertarPedidos() {
  if (!DORMIR_HILOS) return;
  for (let h = 1; h < N; h++) { const q = Atomics.load(ctl, pide(h)); if (q > 0 && kB >= q) { Atomics.store(ctl, pide(h), 0); avisar(h); } }
}
/* (6f, paso 2) Cuántos bloques por delante va cada hilo: 0 (al paso) o ADEL;
   (6j) `freno` menos mientras hay algo `luego` (ver aLuego()). */
function ponerModos() { for (let h = 1; h < N; h++) Atomics.store(ctl, despierta(h), rep && rep.directo[h] ? 0 : Math.max(0, ADEL - freno)); avisarTodos(); }
/* (6f) CAMBIAR DE GRAFO EN EL MISMO BLOQUE. Con el adelanto, un hilo que va
   por delante tiene calculados, con el grafo de antes, hasta L bloques más
   de los que suenan. Si al reconstruir cada hilo cambiaba al grafo nuevo
   cuando le llegaban las órdenes, el hilo 0 pasaba a leer ranuras nuevas que
   no tenían nada hasta L bloques después: un hueco de 20 ms en las pistas
   adelantadas, y Lord Labsubs oyó chasquidos al insertar plugins (3-dic-2026).
   Ahora un lote que monta pistas (`reparto`, o nodos con pista) lleva antes
   `{o:'desde', k}`: todos los hilos guardan sus órdenes hasta el bloque k (el
   primero que ninguno ha calculado, kB + L + 1) y las aplican justo antes de
   calcularlo. Hasta entonces suena el grafo de antes, entero. Lo que llegue
   mientras tanto a un hilo va detrás, en orden (una nota a una pista al paso
   puede caer hasta L bloques tarde justo después de reconstruir). */
const pend0 = [];      // las órdenes del hilo 0 guardadas: [{ k, l }]
/* LAS ÓRDENES A LOS HILOS DE TRABAJO, DE UNA VEZ. El reparto le manda a cada
   hilo sus órdenes una a una, y al reconstruir son cientos: cada `postMessage`
   copia su mensaje aparte, y todo eso pasaba en el hilo 0, dentro de la
   llamada de Core Audio (medido en el banco: 5 ms con club en un x86, el
   bloque más lento al reconstruir). Ahora se juntan por hilo y salen en un
   solo mensaje (`{o:'lote'}`) al acabar de leer las órdenes (`vaciar()`),
   en el mismo orden: obrero.js los abre uno a uno. */
const salen = OB.map(() => []), JUNTAR = process.env.DAWNING_JUNTAR !== '0';   // =0, como antes (para medir)
const aObrero = (h, m) => { if (JUNTAR) salen[h - 1].push(m); else { OB[h - 1].postMessage(m); avisar(h); } };
/* (6-dic-2026) Si un lote no se puede copiar (un objeto con funciones
   dentro), se manda uno a uno y sólo se pierde lo que no se puede copiar, con
   su nombre en el registro. Antes se perdía el lote entero, y con él lo que
   llevara detrás (así se perdió el lector del disco en los hilos de trabajo:
   ver conFichas en grafo.js). */
function vaciar() { const t = MEDIR_CREAR_H ? now() : 0; for (let i = 0; i < salen.length; i++) { const l = salen[i]; if (!l.length) continue; salen[i] = []; try { OB[i].postMessage(l.length === 1 ? l[0] : { o: 'lote', l }); } catch (e) { sueltos(i, l, e); } avisar(i + 1); } if (MEDIR_CREAR_H) DES.vac += now() - t; }
function sueltos(i, l, e0) {
  if (l.length === 1) { log('hilo: no se puede mandar al hilo ' + (i + 1) + ' «' + queEs(l[0]) + '»: ' + (e0 && e0.message || e0)); return; }
  for (const m of l) { try { OB[i].postMessage(m); } catch (e) { log('hilo: no se puede mandar al hilo ' + (i + 1) + ' «' + queEs(m) + '»: ' + (e && e.message || e)); } }
}
const queEs = m => !m ? String(m) : (m.o || '?') + (m.tipo ? ':' + m.tipo : '') + (m.d && m.d.t ? ':' + m.d.t : '') + (m.id != null ? ' #' + m.id : '');
const DES = { col: 0, una: 0, fin: 0, vac: 0 };
const aHilo = (h, m) => { if (h === 0) { if (pend0.length) pend0[pend0.length - 1].l.push(m); else if (g) g.orden(m); } else aObrero(h, m); };
let kAplazar = 0;       // (6j) con LUEGO, el bloque fijado al llegar (ver aLuego())
/* (6-dic-2026) MÁS TIEMPO PARA CREAR. El bloque en que cambia el grafo era el
   primero que ningún hilo había calculado (kB + L + 1): un hilo por delante
   llegaba enseguida y creaba ahí todos sus nodos nuevos (en tangerine, en el
   banco, 22 ms en un hilo), sin margen después para sus primeras llamadas.
   Ahora cambia MAS bloques después (DAWNING_APLAZAR_MAS_MS, 20 ms de
   fábrica), y mientras tanto los hilos de trabajo crean los nodos de las
   unidades nuevas en sus ratos libres (obrero.js, `antes`). Lo que se toca al
   reconstruir suena esos ms más tarde. Y la gracia (reparto.js): las pistas
   en directo, por delante hasta GRACIA_B bloques después del cambio (al
   abrir, GRACIA_ABRIR_B). */
const msB = (v, def) => { const x = v != null && v !== '' ? +v : def; return ADEL && x > 0 ? Math.ceil(x * SR / 1000 / B) : 0; };
const MAS = msB(process.env.DAWNING_APLAZAR_MAS_MS, 20), GRACIA_B = msB(process.env.DAWNING_GRACIA_MS, 300), GRACIA_ABRIR_B = msB(process.env.DAWNING_GRACIA_ABRIR_MS, 1000);
function aplazar() {
  const k = kAplazar || kB + ADEL + 1 + MAS;
  for (let h = 1; h < N; h++) aObrero(h, { o: 'desde', k });
  pend0.push({ k, l: [] });
  if (rep && GRACIA_B) rep.graciaHasta = Math.max(rep.graciaHasta, k + GRACIA_B);
}
const APLAZAR = process.env.DAWNING_APLAZAR !== '0';   // =0, como antes (para medir)
const montaPistas = l => APLAZAR && l.some(x => x && (x.o === 'reparto' || (x.o === 'nodo' && x.p != null)));

const ESPECIAL = new Set(['src', 'hola', 'estado', 'pruebaEntrada', 'grande', 'midiRutas', 'mudo']);   // 'grande': ver aLuego()
let midi = null;       // (6y) el MIDI de entrada (midi-nativo.js), desde las primeras rutas
function especial(m) {
  if (m.o === 'src') { SRC = m.src; for (let h = 1; h < N; h++) aObrero(h, m); vaciar(); return; }
  if (m.o === 'hola') {
    g = new Grafo({ sr: SR, B, enviar, precalcular: true, costes, log, fuera: !!D.offline });
    g.entradas = vEnt;
    g.relojB = D.reloj ? new Float64Array(D.reloj) : null;   // (6k) para los nodos `entradaAparato`
    g.plugins = apiPlugins(D);          // fase 5
    g.calentarAlCargar = !D.offline && process.env.DAWNING_CALENTAR !== '0';
    if (SRC) g.cargar(SRC, s => vm.runInThisContext(s, { filename: 'WORKLET_SRC' }));
    g.sinPlazo = SIN_PLAZO;
    /* (6-dic-2026, para depurar) DAWNING_DEPURAR_RELOJ=1: con DAWNING_SIN_PLAZO, quien espera 3 s una ranura lo
       dice al momento (por stderr: el banco tiene el bucle de eventos parado), y el hilo 0, además, el reparto. */
    if (process.env.DAWNING_DEPURAR_RELOJ === '1') g.depurar = s => { require('fs').writeSync(2, 'VIVO hilo 0: ' + s + ' · kB ' + kB + ' · unidades ' + g.ordenU.join(' ') + '\n');
      if (rep) { const l = []; for (const [k, R] of rep.ranuras) { const n = rep.nodos.get(+k.split(':')[0]); l.push(R.idx + ':' + k + ' u' + (n ? n.u : '?') + '@h' + R.h + ' →' + [...R.rem.keys()].join(',')); }
        require('fs').writeSync(2, 'VIVO ranuras ' + l.join(' | ') + '\nVIVO directas ' + [...rep.directas].join(',') + ' · claveD ' + rep.claveD.join(' / ') + ' · pistaU ' + [...rep.pistaU].map(([p, u]) => p + '=' + u + '@h' + (rep.unidades.get(u) || {}).h).join(' ') + '\nVIVO aristas ' + rep.aristas.map(e => e.uDe + '>' + e.uA + (e.rem != null ? '*' : '')).join(' ') + '\n'); } };
    if (MULTI) { rep = new Reparto({ N, B, sr: SR, aHilo, costes, nuevaRanura, log, adelanto: ADEL, fuera: !!D.offline || process.env.DAWNING_FUERA === '1', vCostes: g.plugins && g.plugins.ns ? 2 : 0 }); rep.graciaHasta = GRACIA_ABRIR_B; for (let h = 1; h < N; h++) aObrero(h, m); vaciar();
      if (MEDIR_CREAR_H) { const c0 = rep.colocar.bind(rep), u0 = rep.una.bind(rep), f0 = rep.fin.bind(rep); rep.colocar = l => { const t = now(); c0(l); DES.col += now() - t; }; rep.una = x => { const t = now(); u0(x); DES.una += now() - t; }; rep.fin = () => { const t = now(); f0(); DES.fin += now() - t; }; } }
    if (ADEL) for (let h = 1; h < N; h++) Atomics.store(ctl, despierta(h), ADEL);   // (6f, paso 2) todos por delante, hasta que el reparto diga
    return true;
  }
  if (m.o === 'estado') { suspendido = m.e !== 'running'; return; }
  if (m.o === 'mudo') {   // LA SALIDA CALLADA (arriba)
    if (m.on) { mudo = 1; mudoSube = 0; }
    else if (mudo && m.max > 0) { mudo = 2; mudoQuieto = 0; mudoHasta = fTotal + Math.ceil(m.max * SR / 1000); }
    else mudoSoltar();
    return;
  }
  /* (6y) EL MIDI DE ENTRADA, EN EL MOTOR (midi-nativo.js): las rutas de la
     página, ya con su fuente de CoreMIDI (motor.js), y la primera vez el
     anillo donde las deja el addon. Las notas van como las de la página:
     una orden `msg` al nodo del instrumento, por el reparto. */
  if (m.o === 'midiRutas') {
    if (D.offline) return;
    if (!midi) midi = new MidiNativo({ sr: SR, B, reloj: D.reloj, margenMs: process.env.DAWNING_MIDI_MARGEN_MS, enviar, log,
      /* (18-dic-2026) a una pista que va por delante con lo que tocas (reparto.js, VIVO_MS), el golpe se corre lo mismo que ella: suena LV bloques más tarde pero a la misma distancia del golpe, sin bailar */
      mandar: x => { if (rep) { if (rep.LV && x.d && x.d.f != null && rep.vivo(x.id)) x.d.f += rep.LV * B; rep.orden(x); } else if (g) g.orden(x); } });
    if (m.anillo) midi.ponerAnillo(m.anillo);
    midi.ponerRutas(m.l);
    return;
  }
  /* Prueba (fase 3c): clics en las entradas, para probar grabar y monitorizar
     sin nada enchufado. Un clic de 0,5 de 48 muestras al principio de cada
     `periodo` tramas, contadas desde el primer bloque del motor. */
  if (m.o === 'pruebaEntrada') { prueba = m.on ? { periodo: m.periodo | 0 || SR } : null; return; }
}
/* Las órdenes de una tarea de la página llegan en un lote (fase 4): las que
   son del hilo, aquí; las demás, al reparto de una vez (o al grafo). */
function orden(m) {
  if (!m) return;
  if (m.o === 'lote') {
    let r; const resto = [];
    for (const x of m.l) { if (x && ESPECIAL.has(x.o)) { if (especial(x) === true) r = true; } else resto.push(x); }
    if (resto.length) { const tl = now(); if (rep) { if (ADEL && kB > 0 && montaPistas(resto)) aplazar(); rep.lote(resto); } else if (g) for (const x of resto) g.orden(x); tLote += now() - tl; }
    return r;
  }
  if (ESPECIAL.has(m.o)) return especial(m);
  if (rep) { if (ADEL && kB > 0 && montaPistas([m])) aplazar(); rep.orden(m); } else if (g) g.orden(m);
}

/* Todas las entradas y todas las salidas del aparato, canal tras canal (el
   addon motor1 las copia así). Las vistas de entrada son las que lee el nodo
   `entrada` del grafo. */
const ent = new Float32Array(Math.max(1, NIN) * B), sal = new Float32Array(NOUT * B);
const vEnt = [], vSal = [];
for (let c = 0; c < NIN; c++) vEnt.push(ent.subarray(c * B, (c + 1) * B));
for (let c = 0; c < NOUT; c++) vSal.push(sal.subarray(c * B, (c + 1) * B));
const entV = entC ? ent.subarray(0, entC.length) : null;     // (18-dic) la vista, una vez (no una por bloque)

/* Medida (fase 3b): cuánto se va en las órdenes de la página (crear nodos,
   cargar procesadores) y cuánto en el grafo, por ventanas de 2 s. Al
   registro: p50/p99/máx del grafo y los bloques que pasan del 70 % del
   periodo, separados por la causa. */
const PER = B / SR * 1000, HM = new Uint32Array(400), now = () => performance.now();
let vQuien = '';
/* (18-dic-2026) «quién» (el nodo más lento de un bloque lento) cronometra
   cada nodo del hilo 0 en cada bloque, y cada performance.now() deja un
   número en el montón: a 96 kHz/32 eran megas por segundo de basura y
   recogidas de 0,4–0,9 ms dentro del bloque (que dura 0,33). Ahora sólo con
   búferes de 128 o más; DAWNING_QUIEN=1 lo pone siempre, =0 nunca. */
const QUIEN = process.env.DAWNING_QUIEN ? process.env.DAWNING_QUIEN === '1' : B >= 128;
let vB = 0, vOrd = 0, vGra = 0, vMax = 0, vOrdMax = 0, vOrdQue = '', v0 = 0, vSum = 0;
function medir(tOrd, tGra, que) {
  vB++; const lim = 0.7 * PER;
  if (tOrd + tGra > lim) { if (tOrd > tGra) vOrd++; else vGra++; }
  HM[Math.min(399, (tGra / PER * 100) | 0)]++; if (tGra > vMax) vMax = tGra; vSum += tGra;
  if (tOrd > vOrdMax) { vOrdMax = tOrd; vOrdQue = que; }
  if (vB * PER >= 2000) {
    let a = 0, p50 = -1, p99 = -1;
    for (let i = 0; i < 400; i++) { a += HM[i]; if (p50 < 0 && a >= vB * 0.5) p50 = i; if (p99 < 0 && a >= vB * 0.99) { p99 = i; break; } }
    /* (26-dic-2026) lo ocupado se resta en cada ventana, se escriba la línea o
       no: si no, la primera tras un rato sin avisos salía con lo de todo ese rato (hasta el 400 %) */
    const ocu2 = MULTI ? Array.from({ length: N }, (_, h) => { const x = costes[costes.length - 1 - h], d = x - (ocAnt[h] || 0); ocAnt[h] = x; return d; }) : null;
    if (v0 < 2 || vOrd || vGra || MEDIR) {
      /* Con varios hilos: lo ocupado de cada uno en la ventana (sin esperas). */
      let oc = '';
      if (MULTI) { oc = ' · ocupado por hilo ' + ocu2.map(x => (x / 20).toFixed(0) + '%').join(' '); }
      /* (fase 6e, para el procesado anticipado) Con DAWNING_MEDIR, en qué se
         va el bloque del hilo 0 además de calcular: esperando a las ranuras
         de otros hilos dentro de sus unidades (el máster espera a las pistas)
         y en la barrera del final; lo que esperan los demás a sus ranuras
         (obrero.js, en `costes`, 16 por debajo de lo ocupado); y lo mínimo
         que tardaría el bloque con lo mismo perfectamente repartido (lo más
         ocupado de un hilo, o todo entre N). En % del periodo, de media. */
      if (MULTI && MEDIR) {
        const vt = vB * PER, pc = x => (100 * x / vt).toFixed(1) + '%';
        const esp0 = g ? g.espera - (ocAnt.esp0 || 0) : 0; ocAnt.esp0 = g ? g.espera : 0;
        const bar = barrera0 - (ocAnt.bar || 0); ocAnt.bar = barrera0;
        const le = []; let suma = 0, maxo = 0;
        for (let h = 0; h < N; h++) {
          const ocu = (costes[costes.length - 1 - h] - (ocAnt['o' + h] || 0)); ocAnt['o' + h] = costes[costes.length - 1 - h]; suma += ocu; if (ocu > maxo) maxo = ocu;
          if (h > 0 && h < 16) { const x = costes[costes.length - 17 - h]; le.push(pc(x - (ocAnt['e' + h] || 0))); ocAnt['e' + h] = x; }
        }
        oc += ' · hilo 0: espera a ranuras ' + pc(esp0) + ', barrera ' + pc(bar) + ' · esperas de los demás ' + le.join(' ') + ' · todo ' + pc(suma) + ', lo mínimo repartido ' + pc(Math.max(maxo, suma / N));
        { const hu = g ? g.huecos - (ocAnt.hu || 0) : 0, ta = g ? g.tardias - (ocAnt.ta || 0) : 0; ocAnt.hu = g ? g.huecos : 0; ocAnt.ta = g ? g.tardias : 0; oc += ' · el hilo 0 calla una ranura: ' + hu + ' sin el bloque, ' + ta + ' tarde'; }   // (6f)
        if (ADEL) { const la = []; for (let h = 1; h < N; h++) la.push(rep && !rep.activos[h] ? '·' : (Atomics.load(ctl, h) - kB) + (Atomics.load(ctl, despierta(h)) ? '' : '=')); oc += ' · adelanto (bloques; «=», al paso; «·», sin trabajo) ' + la.join(' ') + ' de ' + ADEL; }   // (6f)
      }
      /* (fase 6a) la media del grafo y los procesadores que duermen (los de este hilo) */
      const su = g && g.sueno ? g.sueno() : null;
      log('hilo: t ' + (v0 * 2) + '–' + (v0 * 2 + 2) + ' s · grafo p50 ' + p50 + ' % p99 ' + p99 + ' % máx ' + (vMax / PER * 100).toFixed(0) + ' % media ' + (vSum / vB / PER * 100).toFixed(1) + ' % del periodo · lentos por órdenes ' + vOrd + ', por el grafo ' + vGra + ' · orden más larga ' + vOrdMax.toFixed(2) + ' ms (' + vOrdQue + ') · quién: ' + vQuien + oc + (su && su.t ? ' · duermen ' + su.d + ' de ' + su.t : '') + (su && su.propias ? ' (con regla propia: ' + su.propias + ')' : ''));
      if (MULTI && MEDIR && rep && v0 % 5 === 4) log('reparto: ' + JSON.stringify(rep.resumen()));
      /* (fase 6a) DAWNING_PERFIL=1: cada 20 s, en qué se va el grafo de este hilo */
      if (g && g.perfil && v0 % 10 === 9) { const l = [...g.perfil].sort((a, b) => b[1] - a[1]), tot = l.reduce((a, x) => a + x[1], 0);
        log('perfil (20 s, ' + tot.toFixed(0) + ' ms): ' + l.slice(0, 14).map(([k, v]) => k + ' ' + (100 * v / tot).toFixed(1) + '%').join(' · ')); g.perfil.clear();
        /* (6c) lo que no sale a cero: bloques de 20 s (7.500 a 48 kHz con 128) por clase */
        { const su = g.sueno(); if (su.porque) log('perfil, despiertos (lo último que les impidió dormir): ' + su.porque); }   // (6d)
        if (g.perfilSuena && g.perfilSuena.size) { log('perfil, no callan (bloques en 20 s, sumando los nodos de cada clase): ' + [...g.perfilSuena].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, v]) => k + ' ' + v).join(' · ')); g.perfilSuena.clear(); } }
    }
    HM.fill(0); vB = vOrd = vGra = 0; vMax = vOrdMax = 0; vSum = 0; vOrdQue = ''; vQuien = ''; v0++;
  }
}
/* EL MEDIDOR DE CARGA de la barra superior (6-dic-2026). Cada medio segundo,
   a la página (`{t:'carga'}`, la lee ContextoNativo): cuánto ha tardado el
   bloque respecto de lo que dura —media y pico, en % del periodo, contando
   las órdenes de la página y la espera a los demás hilos, que es lo que
   decide si llega a tiempo—, cuántos han pasado del periodo y, con varios
   hilos, lo ocupado de cada uno (de `costes`, sin sus esperas). Un objeto
   pequeño cada 190 bloques, como los «tiempo» que ya salen cada 4.
   (20-dic-2026) Y `pl`: los bloques de plugin perdidos en todos los hilos
   desde el anterior (cada hilo deja su cuenta en `costes`, 33 por debajo de
   lo ocupado; obrero.js, apuntar). Un plugin fuera de plazo calla su bloque
   aunque ningún bloque del motor llegue tarde: el medidor lo tiene que ver. */
let cB = 0, cSum = 0, cMax = 0, cTarde = 0, cPl = 0; const cAnt = [];
function medirCarga(d) {
  cB++; cSum += d; if (d > cMax) cMax = d; if (d > PER) cTarde++;
  if (cB * PER < 500) return;
  let h = null;
  if (MULTI && costes) { h = []; for (let i = 0; i < N; i++) { const x = costes[costes.length - 1 - i]; h.push(Math.round((x - (cAnt[i] || 0)) / (cB * PER) * 100)); cAnt[i] = x; } }
  let pl = g ? g.plTarde || 0 : 0;
  if (MULTI && costes) for (let i = 1; i < Math.min(N, 16); i++) pl += costes[costes.length - 33 - i] || 0;
  const dpl = Math.max(0, pl - cPl); cPl = pl;
  if (g) { const t = g.plPerdidos(now()); if (t) log('hilo 0: ' + t); }
  enviar({ t: 'carga', m: cSum / cB / PER * 100, p: cMax / PER * 100, x: cTarde, h, hilos: N, pl: dpl });
  cB = 0; cSum = cMax = 0; cTarde = 0;
}
/* El grafo de un bloque. Con varios hilos: el bloque kB para todos (las
   entradas, el número, lo de este hilo y el destino) y después esperar a que
   los demás acaben, como mucho `plazo` ms (sin plazo, fuera de tiempo real). */
function grafoBloque(plazo) {
  if (!MULTI) return g.render();
  entC.set(entV);
  if (ADEL) {
    kB++; Atomics.store(ctl, 0, kB); Atomics.notify(ctl, 0); despertarPedidos();
    const tR = now(), eR = g.espera;
    g.limite = plazo ? tR + plazo : 0;
    const o = g.renderHilo(kB, true);
    g.limite = 0;
    const d = now() - tR - (g.espera - eR); ocupado0 += d; costes[costes.length - 1] += d;
    return o;
  }
  kB++;
  const act = OCIOSOS ? rep.activos : null;
  if (act) { for (let h = 1; h < N; h++) if (act[h]) { Atomics.store(ctl, despierta(h), kB); Atomics.notify(ctl, despierta(h)); } Atomics.store(ctl, 0, kB); }
  else { Atomics.store(ctl, 0, kB); Atomics.notify(ctl, 0); }
  const tR = now(), eR = g.espera;
  const o = g.renderHilo(kB, true);
  { const d = now() - tR - (g.espera - eR); ocupado0 += d; costes[costes.length - 1] += d; }
  const tB = now();
  for (let h = 1; h < N; h++) {
    if (act && !act[h]) continue;
    let v = Atomics.load(ctl, h);
    for (let i = 0; i < 2000 && v < kB; i++) v = Atomics.load(ctl, h);
    const t = now();
    while (v < kB && (!plazo || now() - t < plazo)) { Atomics.wait(ctl, h, v, 2); v = Atomics.load(ctl, h); }
  }
  barrera0 += now() - tB;
  return o;
}
const MAXORD = { t: 0, k: 0 }, LENTAS = [];
let tLote = 0, tPend = 0;
function bloque() {
  let r; const t0 = now(); let que = ''; tLote = 0; DES.col = DES.una = DES.fin = DES.vac = 0;
  /* (6j) Con algo `luego` a medias, otro bloque más que suena: los hilos de
     trabajo, uno menos por delante, para que sigan sin llegar a kLuego; y si
     ya no se puede (L bloques), se acaba aquí. */
  if (abierto) { freno++; if (freno > ADEL) { const tl = now(); seguirLuego(Infinity); if (MEDIR_CREAR_H) LENTAS.push('b' + (kB + 1) + ' luego a la fuerza ' + (now() - tl).toFixed(1) + 'ms'); } else ponerModos(); }
  while ((r = receiveMessageOnPort(port))) {
    const m = r.message; const a = now();
    if (LUEGO && rep && ADEL && kB > 0) {
      if (m && m.o === 'grande') { abrirLuego(); faltaGrande = true; break; }     // lo que viene detrás, en el hueco (sin leerlo aquí)
      if (abierto || esGrande(m)) aLuego(m); else orden(m);
    } else orden(m);
    if (now() - a > 0.2) que += (m.o || '?') + (m.tipo ? ':' + m.tipo : '') + ' ';
  }
  if (rep) { rep.kB = kB; if (rep.graciaHasta && kB >= rep.graciaHasta) { rep.graciaHasta = 0; rep.sucioModo = true; } }   // (6-dic) acaba la gracia (reparto.js)
  const tf = now(); if (rep && !abierto) rep.fin(); const dFin = now() - tf;
  { const d = now() - t0; if (d > MAXORD.t) { MAXORD.t = d; MAXORD.k = kB + 1; } if (d > UMBRAL && MEDIR_CREAR_H) LENTAS.push('b' + (kB + 1) + ' ' + d.toFixed(1) + 'ms (lote ' + tLote.toFixed(1) + ' = colocar ' + DES.col.toFixed(1) + ' + una ' + DES.una.toFixed(1) + ', fin ' + dFin.toFixed(1) + ')'); }
  /* (6f, paso 2) El modo de cada hilo: 0 bloques por delante (al paso) o
     ADEL. Al pasar al paso, un hilo deja de calcular hasta que el que suena
     alcanza lo que ya tiene; al volver, se adelanta de un tirón. Ninguno de
     los dos cambios se salta un bloque. */
  /* (6f) Lo guardado para el bloque que viene (ver aplazar()). */
  { const tp = now(); let hubo = false; while (pend0.length && pend0[0].k <= kB + 1) { hubo = true; for (const x of pend0.shift().l) { try { if (g) g.orden(x); } catch (e) { log(e && e.stack || e); } } } if (hubo && MEDIR_CREAR_H) LENTAS.push('b' + (kB + 1) + ' aplazadas ' + (now() - tp).toFixed(1) + 'ms'); }
  if (ADEL && rep.cambioModo) { rep.cambioModo = false; ponerModos(); }
  /* Y a la página, qué pistas van por delante y cuánto (en segundos), para
     que les mande la automatización por delante. */
  if (ADEL && rep.cambioAdel) { rep.cambioAdel = false; enviar({ t: 'adelantadas', l: rep.adelantadas, s: ADEL * B / SR }); }
  /* (6y) Las teclas que han llegado desde el bloque de antes (midi-nativo.js),
     antes de mandar las órdenes a los demás hilos: el bloque que se calcula
     ahora ya las lleva. Con el contexto parado, se tiran. */
  if (midi) { try { if (g && !suspendido) midi.bloque(g.f); else midi.saltar(); } catch (e) { log('hilo: MIDI · ' + (e && e.stack || e)); } }
  if (!abierto) vaciar();
  if (MEDIR_CREAR_H && DES.vac > UMBRAL) LENTAS.push('b' + (kB + 1) + ' vaciar ' + DES.vac.toFixed(1) + 'ms');
  if (prueba) {
    const P = prueba.periodo;
    for (let c = 0; c < NIN; c++) { const e = vEnt[c]; for (let i = 0; i < B; i++) e[i] = (fTotal + i) % P < 48 ? 0.5 : 0; }
  }
  fTotal += B;
  const t1 = now();
  if (!g || suspendido) { sal.fill(0); return; }
  if (QUIEN) { if (!g.perf) g.perf = { max: 0, quien: null }; g.perf.max = 0; g.perf.quien = null; }
  const o = grafoBloque(SIN_PLAZO ? 0 : ADEL ? 0.7 * PER : 4 * PER);
  const tg = now() - t1;
  if (tg > 0.7 * PER && g.perf && g.perf.quien && vQuien.length < 300) { const q = g.perf.quien; vQuien += (q.nombreProc || q.constructor.name) + ' ' + g.perf.max.toFixed(2) + ' ms; '; }
  medir(t1 - t0, tg, que);
  medirCarga(t1 - t0 + tg);
  /* LA SALIDA CALLADA (arriba): calculado todo, al aparato nada; y esperando
     a que se apague, lo más alto de lo que sale. */
  if (mudo) {
    if (mudo === 2) {
      let pk = 0;
      for (let c = 0; c < o.nc; c++) { const x = o.c[c]; for (let i = 0; i < B; i++) { const a = x[i] < 0 ? -x[i] : x[i]; if (a > pk) pk = a; } }
      mudoQuieto = pk < MUDO_SUELO ? mudoQuieto + 1 : 0;
      if (mudoQuieto >= MUDO_QUIETO_B || fTotal >= mudoHasta) mudoSoltar();
    }
    if (mudo) { sal.fill(0); return; }
  }
  if (!o.nc) { sal.fill(0); return; }
  const k = Math.min(o.nc, NOUT);
  for (let c = 0; c < k; c++) vSal[c].set(o.c[c]);
  if (o.nc === 1) vSal[1].set(o.c[0]);
  for (let c = Math.max(k, o.nc === 1 ? 2 : 0); c < NOUT; c++) vSal[c].fill(0);
  if (mudoSube) {   // al soltarla, sube en MUDO_SUBIR muestras
    const n0 = mudoSube;
    for (let c = 0; c < NOUT; c++) { const v = vSal[c]; for (let i = 0; i < B; i++) { const f = 1 - (n0 - i) / MUDO_SUBIR; if (f < 1) v[i] *= f > 0 ? f : 0; } }
    mudoSube = n0 > B ? n0 - B : 0;
  }
}

/* Hasta el saludo, las órdenes llegan por el bucle de eventos. */
const alLlegar = e => { if (orden(e) === true) empezar(); };
if (!D.offline) port.on('message', alLlegar);

/* FUERA DE TIEMPO REAL (fase 4d, exportar con el motor): sin aparato ni
   reloj. Las órdenes llegan por el bucle de eventos y `{o:'render',
   bloques}` calcula ese número de bloques lo más deprisa que puede, con
   todos los hilos, y devuelve la salida (`{t:'render', c, nc}`), como el
   OfflineAudioContext de Chromium por tramos. */
if (D.offline) {
  let listos = !MULTI;
  port.on('message', m => {
    if (m && m.o === 'render') return renderFuera(m.bloques | 0);
    orden(m); vaciar();
  });
  function renderFuera(n) {
    if (rep) rep.fin();
    vaciar();
    if (!listos) { const t = now(); for (let h = 1; h < N; h++) while (Atomics.load(ctl, N + h) !== 1 && now() - t < 10000) Atomics.wait(ctl, N + h, 0, 20); listos = true; }
    const out = []; let nc = 0;
    for (let k = 0; k < n; k++) {
      const o = g && !suspendido ? grafoBloque(0) : null;
      const c = o ? o.nc : 0; if (c > nc) nc = c;
      while (out.length < Math.max(2, c)) out.push(new Float32Array(n * B));
      for (let ch = 0; ch < c; ch++) out[ch].set(o.c[ch].subarray(0, B), k * B);
    }
    /* (fase 6a) DAWNING_PERFIL=1 fuera de tiempo real: en qué se ha ido este render */
    if (g && g.perfil && g.perfil.size) { const l = [...g.perfil].sort((a, b) => b[1] - a[1]), tot = l.reduce((a, x) => a + x[1], 0);
      const su = g.sueno(); log('perfil (' + n + ' bloques, ' + tot.toFixed(0) + ' ms; duermen ahora ' + su.d + ' de ' + su.t + '): ' + l.slice(0, 16).map(([k, v]) => k + ' ' + (100 * v / tot).toFixed(1) + '%').join(' · ') + (su.huellas ? ' · huellas (veces/ms): ' + su.huellas : '') + (su.propias ? ' · con regla propia: ' + su.propias : '')); g.perfil.clear(); }
    enviar({ t: 'tiempo', f: g ? g.f : 0 });
    port.postMessage({ t: 'render', c: out, nc }, out.map(x => x.buffer));
  }
}

function empezar() {
  port.off('message', alLlegar);
  /* Con varios hilos, no se arranca hasta que todos tienen su grafo (como
     mucho 10 s): si no, los primeros bloques los esperarían. */
  if (MULTI) {
    const t = now();
    for (let h = 1; h < N; h++) while (Atomics.load(ctl, N + h) !== 1 && now() - t < 10000) Atomics.wait(ctl, N + h, 0, 20);
    log('hilo: los ' + N + ' hilos listos en ' + (now() - t).toFixed(0) + ' ms');
  }
  /* LO QUE YA HA LLEGADO, ANTES DE SONAR. Al abrir, la página manda el
     proyecto entero justo después del saludo, y llega mientras este hilo
     carga WORKLET_SRC: antes se aplicaba en el primer bloque, dentro de la
     llamada (medido: 20–48 ms en el hilo 0, y los hilos de trabajo creando
     lo suyo con el audio en marcha). Ahora se aplica aquí, y se espera (como
     mucho 3 s) a que los hilos de trabajo lo hayan creado (`sincro`).
     DAWNING_ANTES=0 lo deja como antes. */
  if (process.env.DAWNING_ANTES !== '0') {
    const t = now(); let r, nm = 0;
    while ((r = receiveMessageOnPort(port))) { const m = r.message; if (m && m.o !== 'grande') nm++; if (orden(m) === true) log('hilo: otro saludo antes de sonar'); }
    if (rep) rep.fin();
    if (MULTI) { for (let h = 1; h < N; h++) aObrero(h, { o: 'sincro', n: 2 }); vaciar();
      const t2 = now(); for (let h = 1; h < N; h++) while (Atomics.load(ctl, N + h) !== 2 && now() - t2 < 3000) Atomics.wait(ctl, N + h, Atomics.load(ctl, N + h), 20); }
    if (nm) log('hilo: ' + nm + ' órdenes de la página aplicadas antes de sonar, en ' + (now() - t).toFixed(0) + ' ms');
    /* Y CON EL ADELANTO, LOS HILOS DE TRABAJO YA POR DELANTE. Sin esto
       empezaban a la vez que el hilo 0, sin margen, justo cuando cada nodo
       hace sus primeras llamadas (las más caras): los primeros bloques se
       cortaban (medido en el M4, al ritmo del aparato: 5–9). Ahora calculan
       sus L primeros bloques antes de sonar (`ctl[N]`, el permiso; ver
       bucleAdelanto() en obrero.js). Es lo mismo que harían en cuanto
       empezara a sonar, antes de que llegue nada más de la página: no cambia
       ninguna muestra. Los que van al paso, no. Como mucho 2 s.
       DAWNING_PREVIO=0 lo apaga. */
    if (MULTI && ADEL && rep && process.env.DAWNING_PREVIO !== '0') {
      const t3 = now();
      if (rep.cambioModo) { rep.cambioModo = false; ponerModos(); }
      Atomics.store(ctl, N, 1); Atomics.notify(ctl, 0); avisarTodos();
      let n = 0;
      for (let h = 1; h < N; h++) { if (!rep.activos[h] || rep.directo[h]) continue; n++; let v; while ((v = Atomics.load(ctl, h)) < ADEL && now() - t3 < 2000) Atomics.wait(ctl, h, v, 5); }
      if (n) log('hilo: ' + n + ' hilos de trabajo con sus ' + ADEL + ' bloques por delante antes de sonar, en ' + (now() - t3).toFixed(0) + ' ms');
    }
    /* (6j) Y la basura de calentar y de cargar, recogida ya (ver recoger() en grafo.js). */
    if (recoger) { const d = recoger(); if (d >= 0) log('hilo: basura recogida antes de sonar, en ' + d.toFixed(0) + ' ms'); }
  }
  M.registrar(0, ent, sal);
  /* (6k) Donde la llamada del aparato deja su marca de tiempo (ver lanzar.js). */
  if (D.reloj && typeof M.registrarReloj === 'function') { try { M.registrarReloj(new Float64Array(D.reloj)); } catch (e) { log('hilo: sin reloj para otros aparatos · ' + (e && e.message || e)); } }
  const rt = M.unirse();
  parentPort.postMessage({ t: 'listo', rt });
  setImmediate(bucle);
}

/* EN EL HUECO ENTRE BLOQUES. Lo que la página ha mandado mientras se
   calculaba el bloque se lee justo después de entregarlo (`hechoR`), sin
   esperar a la llamada siguiente: crear nodos, el reparto y las órdenes a
   los hilos de trabajo caen en el rato libre del periodo en vez de dentro de
   la llamada de Core Audio. Lo que se lee aquí se aplica antes del bloque
   siguiente, igual que si se leyera al empezarlo (el reloj del grafo ya es
   el suyo): no cambia ninguna muestra. Lo aplazado (`pend0`) y los cambios
   de modo, como siempre, al empezar el bloque. DAWNING_HUECO=0 lo apaga. */
const HUECO = process.env.DAWNING_HUECO !== '0';
const PREAPLICAR = HUECO && process.env.DAWNING_PREAPLICAR !== '0';
/* LO QUE MONTA PISTAS, DESPUÉS DEL BLOQUE. Con el adelanto, una
   reconstrucción (lo que monta pistas: `montaPistas`) se guarda para el
   bloque kB+L+1 (aplazar()), pero el reparto la procesaba al llegar, dentro
   de la llamada de Core Audio: colocar, repartir y mandar cientos de órdenes
   (club, 743; tangerine, 1499), varios ms. Ahora se guarda tal cual
   (`luego`), con el bloque que le toca fijado al llegar (`kLuego`, el mismo
   de antes), y se procesa en el hueco, después de entregar el bloque. Lo que
   llega detrás, también, para no cambiar el orden. Para que los hilos de
   trabajo no lleguen a ese bloque antes de recibirlo (van hasta L por
   delante del que suena, y el que suena avanza uno), mientras tanto van uno
   menos por delante (`freno`, ponerModos()). No cambia ninguna muestra.
   DAWNING_LUEGO=0 lo apaga.
   POR PARTES: leerlo, repartirlo (colocar y una) y mandarlo (fin y vaciar)
   son tres pasos; si uno ya ha gastado medio periodo, el siguiente va en el
   hueco de después (seguirLuego()), y mientras tanto los hilos de trabajo,
   un bloque menos por delante por cada uno que suena (`freno`): siguen sin
   llegar a kLuego. Medido en el banco al ritmo del aparato (M4, sin tiempo
   real para el hilo 0): leer tangerine, ~2 ms; repartirlo, ~3; mandarlo, ~1. */
const LUEGO = HUECO && process.env.DAWNING_LUEGO !== '0';
/* Leer un lote grande (recibirlo: deshacer la copia de cientos de objetos)
   también cuesta, y pasaba dentro de la llamada. El proceso del motor manda
   delante de cada lote grande un aviso (`{o:'grande'}`, lanzar.js); al verlo,
   el hilo 0 deja de leer y lo que sigue se lee en el hueco. Si en el hueco
   aún no ha llegado (raro: van seguidos), se suelta el freno y se lee
   después, como antes. */
let luego = [], kLuego = 0, freno = 0, abierto = false, faltaGrande = false;
const PASO_LUEGO = 0.5 * B / SR * 1000;     // ms: pasado esto, el paso siguiente, en el hueco siguiente
const esGrande = m => !!m && !ESPECIAL.has(m.o) && montaPistas(m.o === 'lote' ? m.l : [m]);
function abrirLuego() { if (abierto) return; abierto = true; kLuego = kB + ADEL + 1 + MAS; freno = 1; ponerModos(); }
function aLuego(m) {
  if (m && (m.o === 'hola' || m.o === 'src')) { procesarLuego(); orden(m); return; }
  abrirLuego(); luego.push(m);
}
function procesarLuego() { const l = luego; luego = []; kAplazar = kLuego; try { for (const x of l) { try { orden(x); } catch (e) { log('hilo: ' + (e && e.stack || e)); } } } finally { kAplazar = 0; } }
function cerrarLuego() { abierto = false; faltaGrande = false; if (freno) { freno = 0; if (rep) rep.cambioModo = false; ponerModos(); Atomics.notify(ctl, 0); avisarTodos(); } }
/* Los pasos que falten, hasta gastar `tope` ms (desde t0); true si ha acabado. */
function seguirLuego(tope, t0 = now()) {
  try {
    if (faltaGrande) { const r = receiveMessageOnPort(port); faltaGrande = false; if (r) luego.push(r.message); if (now() - t0 > tope) return false; }
    if (luego.length) { procesarLuego(); if (now() - t0 > tope) return false; }
    if (rep) rep.fin(); vaciar(); cerrarLuego(); return true;
  } catch (e) { log('hilo: ' + (e && e.stack || e)); luego = []; if (rep) rep.fin(); vaciar(); cerrarLuego(); return true; }
}
function hueco() {
  let r, hubo = false; const t0 = now(); tLote = 0; DES.col = DES.una = DES.fin = DES.vac = 0;
  let nl = luego.length + (faltaGrande ? 1 : 0), acabado = true;
  if (abierto) { hubo = true; acabado = seguirLuego(PASO_LUEGO, t0); }
  if (!abierto) {                // lo que llegue con algo a medias, `luego` (al bloque se lo lleva aLuego())
    while ((r = receiveMessageOnPort(port))) { hubo = true; orden(r.message); }
    if (hubo) { if (rep) rep.fin(); vaciar(); }
  }
  if (MEDIR_CREAR_H && hubo) { const d = now() - t0; if (d > UMBRAL) LENTAS.push('hueco tras b' + kB + (nl ? ' (' + nl + ' de luego' + (acabado ? '' : ', a medias') + ')' : '') + ' ' + d.toFixed(1) + 'ms (lote ' + tLote.toFixed(1) + ' = colocar ' + DES.col.toFixed(1) + ' + una ' + DES.una.toFixed(1) + ', fin ' + DES.fin.toFixed(1) + ', vaciar ' + DES.vac.toFixed(1) + ')'); }
  /* Y lo del hilo 0 guardado para el bloque que viene (ver aplazar()), ya
     aquí: crear sus nodos tampoco cae dentro de la llamada. En el mismo
     orden que al empezar el bloque: lo que llegue antes de él irá detrás. */
  if (PREAPLICAR && pend0.length && pend0[0].k <= kB + 1) {
    const tp = now();
    while (pend0.length && pend0[0].k <= kB + 1) for (const x of pend0.shift().l) { try { if (g) g.orden(x); } catch (e) { log(e && e.stack || e); } }
    if (MEDIR_CREAR_H) LENTAS.push('hueco tras b' + kB + ': aplazadas ' + (now() - tp).toFixed(1) + 'ms');
  }
}
let nCostes = 0;
const CADA_T = Math.max(1, Math.min(4, Math.floor(2048 / B)));
function bucle() {
  let n = 0;
  for (;;) {
    const gen = M.esperarR(0);
    if (gen < 0) break;
    const tG = now();
    try { bloque(); } catch (e) { sal.fill(0); log('hilo: ' + (e && e.stack || e)); }
    M.hechoR(0, gen);
    /* Cada 4 bloques; de 1.024 muestras para arriba, más a menudo: a 4.096 y
       48 kHz eran 341 ms sin hora nueva, y la página no la adelanta tanto
       por su cuenta (`_ahora`), así que planificaba tarde (22-dic-2026). */
    if (++n % CADA_T === 0 && g) enviar({ t: 'tiempo', f: g.f });
    quizaSoltar();                                             // (18-dic) lo de la página, ya entregado el bloque
    if (rep && (n & 63) === 0) rep.muestrear(64 * B / SR);     // (6-dic) lo que cuesta cada pista, con memoria (reparto.js)
    /* (6y) Y a la página, cada 3 s más o menos, si ha cambiado: lo guarda con
       el proyecto y lo devuelve con el reparto al abrirlo (reparto.js). */
    if (rep && (n & 63) === 0 && (n - nCostes) * B > 3 * SR) { nCostes = n; const l = rep.paraPagina(); if (l) enviar({ t: 'costesPistas', l, v: rep.vCostes }); }
    if (HUECO) try { hueco(); } catch (e) { log('hilo: ' + (e && e.stack || e)); }
    /* (fase 6w) Lo grande que quiere dormir, mirado aquí, antes del bloque
       siguiente (grafo.js, mirarHueco): hasta el 60 % del periodo. */
    if (g && g.aMirar && g.aMirar.length) try { g.mirarHueco(tG + 0.6 * PER); } catch (e) { log('hilo: ' + (e && e.stack || e)); }
  }
  soltar();
  if (MULTI) { Atomics.store(ctl, 0, -1); Atomics.notify(ctl, 0); avisarTodos(); if (OCIOSOS) for (let h = 1; h < N; h++) { Atomics.store(ctl, despierta(h), -1); Atomics.notify(ctl, despierta(h)); } if (rep) log('reparto: ' + JSON.stringify(rep.resumen())); log('hilo 0: ocupado ' + ocupado0.toFixed(0) + ' ms, esperando a otros ' + (g ? g.espera : 0).toFixed(0) + ' ms y en la barrera ' + barrera0.toFixed(0) + ' ms en ' + kB + ' bloques' + (g ? ' · ranuras calladas: ' + g.huecos + ' sin el bloque, ' + g.tardias + ' tarde' + (g.propias ? ' (' + g.propias + ' propias)' : '') + (g.plTarde ? ' · bloques de plugin perdidos ' + g.plTarde : '') + (g.huecosSueno ? ' · miradas en el hueco ' + g.huecosSueno + ' (' + g.msHueco.toFixed(0) + ' ms)' : '') : '')); }
  if (g && resumenCrear) { const t = resumenCrear(g); if (t) log('hilo 0 · ' + t + ' · bloque más lento por órdenes ' + (MAXORD.t).toFixed(2) + ' ms (bloque ' + MAXORD.k + ')'); }
  if (MEDIR_CREAR_H && LENTAS.length) log('hilo 0 · bloques con órdenes de más de ' + UMBRAL + ' ms: ' + LENTAS.slice(0, 40).join(' · '));
  if (midi) log('hilo 0 · MIDI de entrada: ' + JSON.stringify(midi.resumen()));     // (6y)
  M.salir();
  process.exit(0);
}
