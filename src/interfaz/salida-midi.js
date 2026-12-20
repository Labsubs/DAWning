/* ============================ SALIDA MIDI ============================
   Una pista MIDI SIN instrumento puede tocar un instrumento externo: sus notas
   —las de los clips, las de los dispositivos MIDI y las que entran en vivo por un
   teclado— salen por un puerto y un canal Web MIDI en vez de por un motor de
   DAWning. Lo pidió Lord Labsubs el 17-sep-2026.

   Cómo está hecho: un INSTRUMENTO MUDO. `midiOutInst()` devuelve un objeto con
   la misma cara que cualquier instrumento del archivo —`noteOn`, `noteOff`,
   `panic`, `set`, `out`— y el motor lo pone en `h.inst` cuando la pista no
   tiene instrumento y sí tiene salida MIDI. Así el planificador, la entrada en
   vivo, los dispositivos MIDI, los continuos del clip y el pánico del transporte
   funcionan sin tocar una línea: para ellos es un instrumento más, sólo que
   éste no suena aquí sino allí. Su `out` es una ganancia a cero, para que la
   cadena de audio de la pista siga cableada igual.

   El TIEMPO: el motor programa en segundos del AudioContext y Web MIDI quiere
   milisegundos de `performance.now()`. Los dos relojes corren a la misma
   velocidad, así que basta el desfase de ahora mismo. El planificador va por
   delante del cabezal, de modo que la marca cae en el futuro y es el
   navegador el que la manda a tiempo.

   Los PUERTOS ACTIVADOS son un ajuste de la máquina, no del proyecto —el
   mismo proyecto abre en otro ordenador con otros puertos—, y viven en
   localStorage. El puerto y el canal de cada pista sí van en el proyecto, con
   el NOMBRE del puerto además del id: si en otra máquina no está, la tira lo
   dice por su nombre en vez de por un identificador de treinta letras. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { midiPuertoActivar, midiPuertoDe, midiOutInst, huecoInstrumento });
Object.defineProperties(globalThis, { MIDI_ACC: { get: () => MIDI_ACC, set: v => { MIDI_ACC = v; }, enumerable: true, configurable: true }, midiMarca: { get: () => midiMarca, set: v => { midiMarca = v; }, enumerable: true, configurable: true }, MIDI_OUT_ON: { get: () => MIDI_OUT_ON, set: v => { MIDI_OUT_ON = v; }, enumerable: true, configurable: true }, midiSalidas: { get: () => midiSalidas, enumerable: true, configurable: true }, MIDI_CC_DE: { get: () => MIDI_CC_DE, enumerable: true, configurable: true }, mpeSalBend: { get: () => mpeSalBend, enumerable: true, configurable: true }, mpeSal7: { get: () => mpeSal7, enumerable: true, configurable: true } });
let MIDI_ACC = null;
/* De segundos del contexto a milisegundos de `performance.now()`. Con
   `currentTime` a secas la marca bailaba hasta 11 ms de una nota a la
   siguiente —medido—: el reloj del contexto avanza a saltos del tamaño del
   búfer de salida y leído desde el hilo principal va un salto atrasado.
   `getOutputTimestamp()` da la PAREJA —un instante del contexto y el
   `performance.now()` en que ese instante SUENA—, que es un desfase estable y
   además lleva la latencia de salida: la nota le llega al aparato cuando el
   audio de DAWning sale por el altavoz, no cuando entró en la cola. */
/* Y LA LATENCIA DEL SISTEMA (22-sep-2026): el instante tt del proyecto sale
   por el altavoz S después (ver PDC). Sin sumarla, un sinte externo tocaba
   por delante de la mezcla lo que tardan sus dispositivos. */
function midiMarca(ctx, tt) {
  const o = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
  const S = (typeof E !== 'undefined' && E && E.ctx === ctx) ? E.latenciaSistema() : 0;
  const base = o && o.contextTime > 0 ? o.performanceTime + (tt + S - o.contextTime) * 1000
    : performance.now() + (tt + S - ctx.currentTime) * 1000;
  return Math.max(0, base);
}
let MIDI_OUT_ON = new Set();
try { MIDI_OUT_ON = new Set(JSON.parse(localStorage.getItem('dawning.midiOut') || '[]')); } catch (e) { globalThis.calla?.(e) }
const midiSalidas = () => MIDI_ACC ? [...MIDI_ACC.outputs.values()] : [];
function midiPuertoActivar(id, on) {
  if (on) MIDI_OUT_ON.add(id); else MIDI_OUT_ON.delete(id);
  try { localStorage.setItem('dawning.midiOut', JSON.stringify([...MIDI_OUT_ON])); } catch (e) { globalThis.calla?.(e) }
  /* UN CAMBIO, SU PISTA: sólo las pistas que tocan un aparato sin instrumento. */
  if (typeof E !== 'undefined' && E) E.rehacer({ inst: P.tracks.filter(t => !t.inst && t.midiOut && t.midiOut.port).map(t => t.id) });
  renderAll();
}
/* El puerto de una pista, si existe y está activado; si no, null y la pista
   calla —no se manda nada a un puerto que el usuario no ha encendido. */
function midiPuertoDe(cfg) {
  if (!MIDI_ACC || !cfg || !cfg.port) return null;
  const p = MIDI_ACC.outputs.get(cfg.port);
  return p && MIDI_OUT_ON.has(p.id) ? p : null;
}
const MIDI_CC_DE = { mod: 1, expr: 11, vol: 7, pan: 10, fCut: 74, sus: 64 };
/* ---- La salida en MPE (1-nov-2026, fase 4 de EXPRESIÓN POR NOTA) ----
   Con `t.midiOut.mpe`, la pista sale en la ZONA BAJA de MPE: el canal 1 es
   el de la zona —lo de todas las notas: la rueda de tono, los CC de los
   continuos del clip— y cada nota va a su propio canal, del 2 al 16, con su
   inflexión (pitch bend del canal), su deslizamiento (CC 74) y su presión
   (presión de canal). Al construirse le dice al aparato cómo es la zona: el
   MCM (RPN 6 en el canal 1 con 15 canales) y el rango de inflexión de cada
   canal de nota (RPN 0) a 48 semitonos, que es el de fábrica de MPE y el que
   usa el editor para una pista sin instrumento (`mpeRango`).
   EL REPARTO: de los canales cuya nota ya acabó, el que acabó antes —así la
   cola de la nota de antes no recibe la inflexión de la nueva—; si suenan los
   quince, el que acaba antes, soltando lo que suena en él.
   EL ARRANQUE: MPE pide que la inflexión, el CC 74 y la presión de un canal
   estén puestos ANTES de su note-on. El motor llama a `noteOn` y, detrás, a
   `expr` con el primer valor de cada curva en el mismo instante; por eso el
   note-on espera a la microtarea siguiente y recoge esos primeros valores, y
   sale detrás de ellos. Una nota sin curva sale con la inflexión al centro, la
   presión a 0 y el CC 74 a 64, el centro. */
const MPE_SAL_RANGO = 48;
function mpeSalidaZona(p) {
  try {
    p.send([0xB0, 101, 0, 0xB0, 100, 6, 0xB0, 6, 15, 0xB0, 101, 127, 0xB0, 100, 127]);
    for (let c = 1; c < 16; c++)
      p.send([0xB0 | c, 101, 0, 0xB0 | c, 100, 0, 0xB0 | c, 6, MPE_SAL_RANGO, 0xB0 | c, 38, 0, 0xB0 | c, 101, 127, 0xB0 | c, 100, 127]);
  } catch (e) { globalThis.calla?.(e) }
}
const mpeSalBend = v => { const b = Math.round(8192 + Math.max(-1, Math.min(1, +v || 0)) * 8191); return [b & 127, b >> 7]; };
const mpeSal7 = v => Math.round(Math.max(0, Math.min(1, +v || 0)) * 127);
function midiOutInst(ctx, t) {
  const cfg = t.midiOut;
  const out = ctx.createGain(); out.gain.value = 0;
  const live = new Map(); let n = 0;
  /* SIN CLEAR (ver `reanclar`): el instante del último note-on mandado, y
     hasta dónde no se vuelve a mandar nada después de soltar sin poder vaciar
     la cola del puerto: esos note-on ya están en ella, con su note-off. */
  let hastaOn = -Infinity, corte = -Infinity;
  const mpe = !!(cfg && cfg.mpe);
  /* En MPE, lo que no es de una nota va al canal de la zona, el 1. */
  const ch = () => mpe ? 0 : (Math.round((t.midiOut && t.midiOut.ch) || 0) & 15);
  /* De segundos del contexto a milisegundos de `performance.now()`. Con
     `currentTime` a secas la marca bailaba hasta 11 ms de una nota a la
     siguiente —medido—: el reloj del contexto avanza a saltos del tamaño del
     búfer de salida y leído desde el hilo principal va un salto atrasado.
     `getOutputTimestamp()` da la PAREJA —un instante del contexto y el
     `performance.now()` en que ese instante SUENA—, que es un desfase estable y
     además lleva la latencia de salida: la nota le llega al aparato cuando el
     audio de DAWning sale por el altavoz, no cuando entró en la cola. */
  const marca = tt => midiMarca(ctx, tt);
  /* EL PLAY DE CALENTAR (reloj-del-planificador.js) no llega al aparato: ni
     sus notas ni el pánico o el soltar de su stop. */
  const calentando = () => typeof E !== 'undefined' && E && E.calentando;
  const manda = (datos, tt) => {
    if (calentando()) return true;
    const p = midiPuertoDe(t.midiOut); if (!p) return false;
    try { p.send(datos, tt == null ? undefined : Math.max(0, marca(tt) - midiAdelanto(p) + retPistaMs(t))); } catch (e) { globalThis.calla?.(e) }   // + RETARDO DE PISTA
    return true;
  };
  /* El estado de la zona. EL PLANIFICADOR llama a `noteOn`, a `noteOff` y a
     `expr` de cada nota seguidos y con instantes del futuro, así que una nota
     ya tiene su final apuntado cuando llega la siguiente: el canal de cada una
     se elige mirando CUÁNDO acaba lo que hay en él (`fin`), no cuántas notas
     lleva. Y todo lo que sale en una vuelta del planificador se junta en una
     cola, se ordena por instante y sale en la microtarea siguiente: así el
     note-on espera a sus primeros valores (que llegan detrás, con su mismo
     instante) y ningún mensaje sale antes que otro que debe ir delante. */
  const Z = mpe ? { fin: new Float64Array(16), cola: [], prog: false, seq: 0 } : null;
  if (mpe) { const p = midiPuertoDe(t.midiOut); if (p) mpeSalidaZona(p); }
  const encola = (tt, datos, pe) => {
    Z.cola.push({ tt, datos, pe, i: Z.seq++ });
    if (!Z.prog) { Z.prog = true; queueMicrotask(vaciar); }
  };
  const vaciar = () => {
    Z.prog = false;
    const l = Z.cola; Z.cola = [];
    const k = q => q.tt == null ? -Infinity : q.tt;
    l.sort((a, b) => k(a) - k(b) || a.i - b.i);
    l.forEach(q => {
      if (!q.pe) { manda(q.datos, q.tt); return; }
      const pe = q.pe, c = pe.c, x = pe.x;
      manda([0xE0 | c, ...mpeSalBend(x.b), 0xB0 | c, 74, x.s != null ? mpeSal7(x.s) : 64, 0xD0 | c, mpeSal7(x.p),
        0x90 | c, pe.nota & 127, Math.max(1, Math.min(127, Math.round(pe.vel || 100)))], q.tt);
    });
  };
  /* El canal de una nota que empieza en `tt`: de los que ya han acabado, el
     que acabó antes; si no hay ninguno, el que acaba antes, soltando lo que
     suene en él. Sin instante (en vivo), cuenta como «ahora». */
  const canal = tt => {
    const ahora = tt == null ? ctx.currentTime : tt;
    let best = 1;
    for (let c = 2; c < 16; c++) if (Z.fin[c] < Z.fin[best]) best = c;
    if (Z.fin[best] > ahora + 1e-9) {
      live.forEach((o, key) => {
        if (o.c !== best || o.off <= ahora + 1e-9) return;
        encola(tt, [0x80 | best, o.nota & 127, 0]); o.off = ahora;
      });
    }
    return best;
  };
  const limpiar = () => {
    const viejo = ctx.currentTime - 2;
    live.forEach((o, key) => { if (o.off < viejo) live.delete(key); });
  };
  const inst = {
    out, _midiOut: true,
    set(k, v, tt) {
      /* Los continuos del clip y el bend, por CC y por pitch bend. `bpm` y
         cualquier otra clave que un instrumento de verdad entendería, aquí no
         significan nada. */
      if (k === 'msb' || k === 'lsb' || k === 'pc') { inst.patchcSet(k, v); return; }   // PATCHCALLER
      if (/^cc\dv$/.test(k)) { inst.patchcCC(k, v); return; }                          // y sus CC
      if (k === 'bend') { const b = Math.round(clamp((+v + 1) / 2, 0, 1) * 16383); manda([0xE0 | ch(), b & 127, b >> 7], tt); return; }
      const cc = MIDI_CC_DE[k]; if (cc == null) return;
      manda([0xB0 | ch(), cc, Math.round(clamp(+v, 0, 1) * 127)], tt);
    },
    noteOn(tt, nota, vel) {
      const key = ++n;
      if (tt != null) {
        if (tt <= corte + 1e-4) return key;       // ya está en la cola del puerto
        if (tt > hastaOn) hastaOn = tt;
      }
      if (mpe) {
        limpiar();
        const c = canal(tt);
        const pe = { key, c, nota, vel, x: {}, tt };
        live.set(key, { nota, c, off: Infinity, pe });
        Z.fin[c] = Infinity;
        encola(tt, null, pe);
        return key;
      }
      live.set(key, nota);
      manda([0x90 | ch(), nota & 127, Math.max(1, Math.min(127, Math.round(vel || 100)))], tt);
      return key;
    },
    noteOff(tt, key) {
      if (mpe) {
        const o = live.get(key); if (!o || o.off !== Infinity) return;
        o.off = tt == null ? ctx.currentTime : tt;
        let fin = o.off;
        live.forEach(q => { if (q !== o && q.c === o.c && q.off > fin) fin = q.off; });
        Z.fin[o.c] = fin;
        encola(tt, [0x80 | o.c, o.nota & 127, 0]);
        return;
      }
      const nota = live.get(key); if (nota == null) return;
      live.delete(key);
      manda([0x80 | ch(), nota & 127, 0], tt);
    },
    /* Al REANCLAR —cambio de tempo en marcha— el motor tira lo planificado y
       lo vuelve a planificar desde la posición actual. Lo que ya estaba en la
       cola del puerto con marca en el futuro se mandaría dos veces: hay que
       vaciar la cola, y como con ella se van también los note-off de lo que
       está sonando, se sueltan a mano. Es lo mismo que le pasa al audio: el
       clip que cruza el punto se corta y se vuelve a lanzar. */
    soltar() {
      const ahora = ctx.currentTime;
      if (mpe) { Z.cola = []; Z.prog = false; Z.fin.fill(0); }
      const p = calentando() ? null : midiPuertoDe(t.midiOut); if (!p) { live.clear(); return; }
      if (p.clear) { try { p.clear(); } catch (e) { globalThis.calla?.(e) } }
      else corte = hastaOn;              // Chrome: lo encolado sale igual, no se repite
      /* En MPE, sólo lo que suena todavía (`live` guarda también lo ya acabado
         un rato, para la expresión de su cola). */
      live.forEach(o => { try {
        if (!mpe) p.send([0x80 | ch(), o & 127, 0]);
        else if (o.off > ahora) p.send([0x80 | o.c, o.nota & 127, 0]);
      } catch (e) { globalThis.calla?.(e) } });
      live.clear();
    },
    panic() {
      /* Parar tiene que callar lo que ya está programado en el futuro, no sólo
         lo que suena: `clear()` vacía la cola del puerto, y All Notes Off y
         All Sound Off cubren lo que el aparato tuviera colgando. En MPE, en
         los dieciséis canales de la zona. */
      if (mpe) { Z.cola = []; Z.prog = false; Z.fin.fill(0); }
      const p = calentando() ? null : midiPuertoDe(t.midiOut);
      if (p) { try { if (p.clear) p.clear(); } catch (e) { globalThis.calla?.(e) }
        try {
          if (mpe) for (let c = 0; c < 16; c++) p.send([0xB0 | c, 123, 0, 0xB0 | c, 120, 0, 0xE0 | c, 0, 64]);
          else { p.send([0xB0 | ch(), 123, 0]); p.send([0xB0 | ch(), 120, 0]); }
        } catch (e) { globalThis.calla?.(e) } }
      live.clear();
    }
  };
  /* La expresión de cada nota, sólo en MPE: sin `expr`, una pista que toca un
     aparato de un canal sigue recibiendo la presión plegada. */
  if (mpe) inst.expr = (tt, key, k, v) => {
    const o = live.get(key); if (!o) return;
    /* El primer valor, con el instante del note-on que aún no ha salido: va
       con él, delante. */
    if (Z.prog && o.pe && (tt === o.pe.tt || (tt != null && o.pe.tt != null && Math.abs(tt - o.pe.tt) < 1e-9))
        && Z.cola.some(q => q.pe === o.pe)) { o.pe.x[k] = v; return; }
    /* Lo de después de soltar la nota no sale: el canal puede ser ya de otra. */
    if (tt != null && tt > o.off + 1e-9) return;
    if (k === 'b') encola(tt, [0xE0 | o.c, ...mpeSalBend(v)]);
    else if (k === 's') encola(tt, [0xB0 | o.c, 74, mpeSal7(v)]);
    else if (k === 'p') encola(tt, [0xD0 | o.c, mpeSal7(v)]);
  };
  /* PATCHCALLER: el banco y el programa —el panel, Play y la
     automatización— (ver PATCHCALLER). */
  patchcEnInst(inst, t, manda);
  return inst;
}
/* Un pánico a mano, para el menú: todos los canales de todos los puertos
   activados. Es lo que se pulsa cuando un aparato se queda con una nota
   colgada por lo que sea. */

/* ============================ PATCHCALLER ============================
   Se llama MIDIBAY desde el 16-dic-2026 (lo eligió Lord Labsubs; nació como
   «PatchCaller» y se llamó un rato «Patxi MIDI»): el banner y la clave
   `patchc` se quedan como estaban.
   La caja que ocupa el sitio del instrumento en una pista MIDI que no tiene
   ninguno (16-dic-2026, a petición de Lord Labsubs): sin instrumento, las
   notas ya salían a un aparato externo, pero no había por dónde decirle QUÉ
   SONIDO poner. MIDIBay manda el cambio de banco (CC 0 y CC 32) y el
   cambio de programa por el puerto y el canal de la pista, y lleva el botón de
   la salida MIDI, con el mismo menú que el de la tira del mezclador.

   No es un dispositivo de la cadena: es el HUECO del instrumento. Por eso se
   va solo en cuanto se pone un sinte, una caja de ritmos o un plugin de
   instrumento —ese instrumento ocupa el sitio— y vuelve, con sus valores, al
   quitarlo. Se le suelta un instrumento encima igual que al hueco vacío de
   antes (`marcar(…, 'inst', 0)` en `renderChain`).

   Pero SE AUTOMATIZA COMO UN DISPOSITIVO (lo pidió él el mismo día, también
   dentro de los clips). Para eso `t.midiPrg` tiene forma de dispositivo
   —`{id, type: 'patchc', params}`— y su ficha (`PATCHC`) sale en
   `autoDispositivos` mientras la pista no tenga instrumento, con el grupo
   «MIDIBay»: los carriles, los de los clips, el mapeo, grabar
   automatización y el MCP lo ven por la maquinaria de siempre. Lo que suena
   lo pone el instrumento mudo (`midiOutInst`), que lleva el dispositivo en
   `_dev` y la ficha en `_meta` para que `autoDestinoDev` lo encuentre: su
   `set` manda el banco y el programa. La automatización NO escribe en el
   proyecto: cambia la copia viva (`vivo`), y al parar `quieto` devuelve el
   aparato a lo que dice el panel. Los valores van en `t.midiPrg` y no en
   `t.midiOut`, que el menú del puerto rehace entero.

   LOS VALORES son posiciones de una lista, como cualquier parámetro
   enumerado: 0 es «—» (no se manda: muchos aparatos no tienen bancos, y un
   CC 0 que no esperan les cambia el banco a cero); en los bancos, 1…128 son
   0…127; en el programa, 1…128 son los programas 1…128 —como los numeran casi
   todos los aparatos—, que viajan como 0…127. Se eligen en DESPLEGABLES (más
   de diez posiciones: ver «Un parámetro enumerado enseña su NOMBRE»), en
   grupos de dieciséis.

   Cuándo sale: al cambiar un desplegable —para ir probando sonidos—, con
   ENVIAR, con la automatización y, si AL TOCAR está en SÍ, al pulsar Play
   (`programa`), con marca de tiempo y por delante de la primera nota. */
const PATCHC_BANCOS = ['—'].concat(Array.from({ length: 128 }, (_, i) => String(i)));
const PATCHC_NCC = 8;   // eran cuatro; ocho a petición suya (16-dic-2026)
const PATCHC_PROGS = ['—'].concat(Array.from({ length: 128 }, (_, i) => String(i + 1)));
const PATCHC = { n: 'MIDIBay', p: [
  { k: 'msb', n: 'Banco MSB', sw: PATCHC_BANCOS, min: 0, max: 128, step: 1, d: 0 },
  { k: 'lsb', n: 'Banco LSB', sw: PATCHC_BANCOS, min: 0, max: 128, step: 1, d: 0 },
  { k: 'pc', n: 'Programa', sw: PATCHC_PROGS, min: 0, max: 128, step: 1, d: 0 },
  { k: 'play', n: 'Al tocar', sw: ['NO', 'SÍ'], min: 0, max: 1, step: 1, d: 1, noauto: 1 }
].concat(...Array.from({ length: PATCHC_NCC }, (_, j) => [
  /* LOS CC ASIGNABLES (16-dic-2026, también a petición suya): en cada uno,
     el NÚMERO se elige en un desplegable —es un dato que se busca por su
     número— y el VALOR es un mando, porque un corte o una resonancia se buscan
     de oído (ver «Un control que se teclea ocupa menos que uno que se gira»).
     El número no se automatiza; el valor sí, y sin escalón: un barrido de
     filtro es una rampa, y lo que viaja se redondea al entero. El carril se
     llama por su CC («CC 74»), ver `rackNomParam`. */
  { k: 'cc' + (j + 1) + 'n', n: 'Número del CC ' + (j + 1), sw: PATCHC_BANCOS, min: 0, max: 128, step: 1, d: 0, noauto: 1 },
  /* `siDev`: sin número no hay carril que ofrecer. */
  { k: 'cc' + (j + 1) + 'v', n: 'CC ' + (j + 1), min: 0, max: 127, d: 0, siDev: dv => Math.round(+(dv.params || {})['cc' + (j + 1) + 'n'] || 0) > 0 }
])) };
huecoInstrumento.ficha = PATCHC;      // para `autoDispositivos`, sin un global más
/* El de la pista, con su forma de dispositivo. `crear`: si no lo tiene, nace
   (lo hace el panel al pintarse). La forma de la primera entrega
   —`{msb, lsb, pc}` con null o el valor que viaja— se convierte aquí. */
function patchcDe(t, crear) {
  let g = t && t.midiPrg;
  if (g && g.type !== 'patchc') {
    const a = v => v == null || !isFinite(v) ? 0 : (v & 127) + 1;
    g = t.midiPrg = { id: uid('d'), type: 'patchc', on: true, params: { msb: a(g.msb), lsb: a(g.lsb), pc: a(g.pc), play: g.play ? 1 : 0 } };
  }
  if (!g && crear && t) g = t.midiPrg = { id: uid('d'), type: 'patchc', on: true, params: { msb: 0, lsb: 0, pc: 0, play: 1 } };
  /* Lo que la ficha tiene y el proyecto no (los CC llegaron después): de fábrica. */
  if (g) PATCHC.p.forEach(x => { if (g.params[x.k] == null) g.params[x.k] = x.d; });
  return g || null;
}
/* Los mensajes de unos valores (los del panel, o los vivos), en el canal de la
   pista. En MPE, el de la zona. */
function patchcMensajes(t, pr) {
  if (!pr) return null;
  const c = t.midiOut && t.midiOut.mpe ? 0 : (Math.round((t.midiOut && t.midiOut.ch) || 0) & 15);
  const m = [], i = k => Math.round(+pr[k] || 0);
  if (i('msb') > 0) m.push(0xB0 | c, 0, (i('msb') - 1) & 127);
  if (i('lsb') > 0) m.push(0xB0 | c, 32, (i('lsb') - 1) & 127);
  if (i('pc') > 0) m.push(0xC0 | c, (i('pc') - 1) & 127);
  return m.length ? m : null;
}
/* Ahora mismo, sin marca de tiempo: es lo que se pulsa con el aparato delante.
   Con el instrumento mudo montado va por él, que sabe lo que ya ha mandado. */
function patchcEnviar(t) {
  const h = typeof E !== 'undefined' && E && E.nodes && E.nodes.get(t.id);
  if (h && h.inst && h.inst._midiOut && h.inst.patchcAhora) return h.inst.patchcAhora();
  const g = patchcDe(t), p = midiPuertoDe(t.midiOut), m = g && patchcMensajes(t, g.params);
  if (!p || !m) return false;
  try { p.send(m); } catch (e) { globalThis.calla?.(e) }
  return true;
}
/* Lo que el instrumento mudo hace con MIDIBay: se llama desde
   `midiOutInst` y le cuelga `_dev`, `_meta`, `patchcAhora` y `programa`, y
   le dice a su `set` qué hacer con msb, lsb y pc. */
function patchcEnInst(inst, t, manda) {
  Object.defineProperty(inst, '_dev', { get: () => t.midiPrg && t.midiPrg.type === 'patchc' ? t.midiPrg : null, configurable: true });
  inst._meta = PATCHC;
  const vivo = {};
  const valores = () => { const g = t.midiPrg; return g && g.params ? Object.assign({}, g.params, vivo) : null; };
  /* Lo último que se le mandó. Al montarse se da por hecho que el aparato
     está en lo del panel: si no, el `quieto` del arranque —que devuelve cada
     parámetro a su valor guardado— mandaría un programa más cada vez que se
     reconstruye el grafo. Para ponerlo en su sitio están AL TOCAR y ENVIAR. */
  let ult = (patchcMensajes(t, valores()) || []).join(','), pendiente = false;
  const sale = tt => {
    const m = patchcMensajes(t, valores());
    ult = m ? m.join(',') : '';
    return m ? manda(m, tt) : false;
  };
  /* Desde la automatización (y su `quieto`, y el mapeo): sólo si cambia lo que
     suena, para no mandarle al aparato el mismo programa a cada vuelta. Un
     cambio de programa corta lo que suena en muchos aparatos. */
  inst.patchcSet = (k, v) => {
    const g = t.midiPrg; if (!g || !g.params) return;
    if (Math.round(+v || 0) === Math.round(+g.params[k] || 0)) delete vivo[k]; else vivo[k] = Math.round(+v || 0);
    const m = patchcMensajes(t, valores()), s = m ? m.join(',') : '';
    if (s === ult && !pendiente) return;
    pendiente = false;
    sale();
  };
  /* LOS CC: uno por ranura con número puesto. Se manda cuando cambia el
     entero que viaja —un mando que se arrastra o un carril con rampa llaman
     muchas veces con el mismo—. `ccUlt` arranca, como `ult`, en lo del panel. */
  const ccCanal = () => t.midiOut && t.midiOut.mpe ? 0 : (Math.round((t.midiOut && t.midiOut.ch) || 0) & 15);
  const ccMsg = (j, x) => { const nn = Math.round(+x['cc' + j + 'n'] || 0); return nn > 0 ? [0xB0 | ccCanal(), (nn - 1) & 127, clamp(Math.round(+x['cc' + j + 'v'] || 0), 0, 127)] : null; };
  const ccUlt = [];
  { const x = valores() || {}; for (let j = 1; j <= PATCHC_NCC; j++) { const m = ccMsg(j, x); ccUlt[j] = m ? m.join(',') : ''; } }
  const ccSale = (j, tt, siempre) => {
    const m = ccMsg(j, valores() || {}), s2 = m ? m.join(',') : '';
    if (!m || (s2 === ccUlt[j] && !siempre)) return false;
    ccUlt[j] = s2; manda(m, tt); return true;
  };
  inst.patchcCC = (k, v) => {
    const g = t.midiPrg; if (!g || !g.params) return;
    if (+v === +g.params[k]) delete vivo[k]; else vivo[k] = +v;
    ccSale(+k[2]);
  };
  /* Desde el panel: cambia el número o el valor de una ranura. */
  inst.patchcCCPanel = j => { delete vivo['cc' + j + 'v']; ccSale(j); };
  inst.patchcAhora = () => {
    if (!midiPuertoDe(t.midiOut)) return false;
    let algo = sale() !== false && ult !== '';
    for (let j = 1; j <= PATCHC_NCC; j++) algo = ccSale(j, undefined, true) || algo;
    return algo;
  };
  /* Play, con AL TOCAR en SÍ: lo del panel, con la marca del arranque. Si
     alguno de los tres está automatizado —en la pista o en un clip—, lo pone
     el carril en su primer pulso, y no se manda dos veces: se deja pendiente
     para que ese primer valor salga aunque sea el mismo que el del panel. */
  inst.programa = tt => {
    const g = t.midiPrg; if (!g || g.type !== 'patchc' || !g.params || !g.params.play) return;
    const cla = acClaves(t);
    const auto = ['msb', 'lsb', 'pc'].some(k => { const c = 'd:' + g.id + ':' + k; return !!((t.auto && t.auto[c] && t.auto[c].length) || (cla && cla.has(c))); });
    if (auto) pendiente = true; else sale(tt);
    /* Y los CC con número: los automatizados los pone su carril (su primer
       valor sale aunque sea el del panel). */
    for (let j = 1; j <= PATCHC_NCC; j++) {
      const c = 'd:' + g.id + ':cc' + j + 'v';
      if ((t.auto && t.auto[c] && t.auto[c].length) || (cla && cla.has(c))) ccUlt[j] = '';
      else ccSale(j, tt, true);
    }
  };
}
function huecoInstrumento(t) {
  const g = patchcDe(t, true);
  const p = el('div', 'dpanel wide inst fam-mfx pcaller');
  p.appendChild(el('div', 'dhead', '<span class="ttl">MIDIBay</span>'));
  const body = el('div', 'dbody'), wrap = el('div', 'hpan');
  const sect = tx => { const x = el('div', 'sect'); x.appendChild(el('div', 'stitle', tx)); return x; };

  /* SALIDA: el puerto y el canal. Un rótulo variable, solo en su fila. */
  const ss = sect('SALIDA');
  const bs = el('button', 'sw pcsal');
  bs.textContent = nombreSalidaMidi(t);
  bs.title = bs.textContent;
  bs.classList.toggle('on', !!midiPuertoDe(t.midiOut));
  bs.onclick = e => menuSalidaMidi(e, t);
  ss.appendChild(bs);
  ss.appendChild(el('div', 'note2', 'Sin instrumento, la pista toca un aparato externo. Arrastra un instrumento desde el navegador y esta caja se va.'));
  wrap.appendChild(ss);

  /* PROGRAMA: tres desplegables, uno debajo de otro con su rótulo delante, y
     ENVIAR y AL TOCAR debajo. Cada uno es un parámetro automatizable: se
     registra para el mapeo y para seguir a su carril, y lo que mueve la mano
     pasa por `arecTocaDest` (grabar automatización). */
  const sp = sect('PROGRAMA');
  const rej = el('div', 'pcrej');
  const ref = mapRef(t);
  const campo = (k, ayuda) => {
    const d = PATCHC.p.find(x => x.k === k);
    const sel = el('select', 'num pcsel');
    sel.title = T(ayuda);
    sel.appendChild(Object.assign(el('option', '', '—'), { value: 0 }));
    /* En grupos de dieciséis: 129 opciones seguidas no se recorren. */
    for (let a = 1; a <= 128; a += 16) {
      const og = el('optgroup'); og.label = d.sw[a] + '–' + d.sw[a + 15];
      for (let i = a; i < a + 16; i++) og.appendChild(Object.assign(el('option', '', d.sw[i]), { value: i }));
      sel.appendChild(og);
    }
    sel.value = Math.round(+g.params[k] || 0);
    const dest = ref ? 'param|' + ref + '|d:' + g.id + ':' + k : null;
    const poner = v => {
      arecTocaDest(dest, () => { g.params[k] = v; });
      sel.value = v;
      const h = typeof E !== 'undefined' && E && E.nodes && E.nodes.get(t.id);
      if (h && h.inst && h.inst._midiOut && h.inst.patchcSet) h.inst.patchcSet(k, v); else patchcEnviar(t);
    };
    sel.onpointerdown = () => H.push();
    sel.onkeydown = () => H.push();
    sel.onchange = () => poner(+sel.value);
    if (dest) mapRegistrar(sel, dest, v => { const x = String(clamp(Math.round(v), 0, 128)); if (sel.value !== x) sel.value = x; });
    restaurable(sel, () => 0, v => { H.push(); poner(v); });
    rej.append(el('div', 'chlbl', d.n.toUpperCase()), sel);
  };
  campo('msb', 'Cambio de banco, byte alto (CC 0), de 0 a 127. Con «—», no se manda.');
  campo('lsb', 'Cambio de banco, byte bajo (CC 32), de 0 a 127. Con «—», no se manda.');
  campo('pc', 'Cambio de programa, del 1 al 128. Con «—», no se manda.');
  sp.appendChild(rej);
  const bar = el('div', 'swbar');
  const be = el('button', 'sw');
  be.textContent = T('ENVIAR'); be.title = T('Manda ahora el banco y el programa al aparato');
  be.onclick = () => { if (!patchcEnviar(t)) toast(T(midiPuertoDe(t.midiOut) ? 'No hay banco ni programa que mandar' : 'Elige antes un puerto MIDI activado')); };
  const bt = el('button', 'sw');
  const verT = () => { bt.textContent = ''; bt.append(T('AL TOCAR'), ' ', T(g.params.play ? 'SÍ' : 'NO')); bt.classList.toggle('on', !!g.params.play); };
  verT(); bt.title = T('Manda el banco y el programa cada vez que se pulsa Play');
  bt.onclick = () => { H.push(); g.params.play = g.params.play ? 0 : 1; verT(); };
  restaurable(bt, () => 1, v => { g.params.play = v; verT(); }, 1);
  bar.append(be, bt);
  sp.appendChild(bar);
  wrap.appendChild(sp);

  /* CC: ocho ranuras en cuatro columnas y dos filas —la altura de antes—, el mando del valor
     encima y el desplegable del número debajo. El mando lleva su destino a mano (`mapDest`): MIDIBay no es un
     panel de `renderChain`, así que `DEV_EN_PANEL` no dice que sea suyo. */
  const sc = sect('CC');
  const filaCC = el('div', 'row pccfila');
  const mandaCC = j => {
    const h = typeof E !== 'undefined' && E && E.nodes && E.nodes.get(t.id);
    if (h && h.inst && h.inst._midiOut && h.inst.patchcCCPanel) { h.inst.patchcCCPanel(j); return; }
    const p2 = midiPuertoDe(t.midiOut), nn = Math.round(+g.params['cc' + j + 'n'] || 0);
    if (!p2 || nn < 1) return;
    const c = t.midiOut && t.midiOut.mpe ? 0 : (Math.round((t.midiOut && t.midiOut.ch) || 0) & 15);
    try { p2.send([0xB0 | c, (nn - 1) & 127, clamp(Math.round(+g.params['cc' + j + 'v'] || 0), 0, 127)]); } catch (e) { globalThis.calla?.(e) }
  };
  for (let j = 1; j <= PATCHC_NCC; j++) {
    const kv = 'cc' + j + 'v', kn = 'cc' + j + 'n';
    const cel = el('div', 'chvoz pccel');
    const dv = PATCHC.p.find(x => x.k === kv);
    const kb = makeKnob(Object.assign({}, dv, { n: '', size: 30, aria: T('Valor del CC ') + j,
      mapDest: ref ? 'param|' + ref + '|d:' + g.id + ':' + kv : '', format: v => String(Math.round(v)) }),
      +g.params[kv] || 0, v => { g.params[kv] = v; mandaCC(j); }, () => H.push());
    const sel = el('select', 'num pcsel');
    sel.title = T('Qué CC mueve este mando. Con «—», no manda nada.');
    sel.appendChild(Object.assign(el('option', '', '—'), { value: 0 }));
    for (let a = 1; a <= 128; a += 16) {
      const og = el('optgroup'); og.label = PATCHC_BANCOS[a] + '–' + PATCHC_BANCOS[a + 15];
      for (let i = a; i < a + 16; i++) og.appendChild(Object.assign(el('option', '', 'CC ' + PATCHC_BANCOS[i]), { value: i }));
      sel.appendChild(og);
    }
    sel.value = Math.round(+g.params[kn] || 0);
    /* Sin número el mando no mueve nada: se ve apagado, en su sitio. */
    const apagar = () => kb.classList.toggle('pcoff', !(Math.round(+g.params[kn] || 0) > 0));
    apagar();
    const ponerN = v => { g.params[kn] = v; sel.value = v; apagar(); mandaCC(j); if (typeof renderHeads === 'function') renderHeads(); };
    sel.onpointerdown = () => H.push();
    sel.onkeydown = () => H.push();
    sel.onchange = () => ponerN(+sel.value);
    restaurable(sel, () => 0, v => { H.push(); ponerN(v); });
    cel.append(kb, sel);
    filaCC.appendChild(cel);
  }
  sc.appendChild(filaCC);
  wrap.appendChild(sc);

  body.appendChild(wrap); p.appendChild(body);
  return p;
}
/* PATCHCALLER · su inglés y su catalán ('SALIDA', 'PROGRAMA'… de la primera
   entrega; 'SÍ' ya estaba). Los nombres de los parámetros, en las dos formas:
   la del carril y la del rótulo. */
Object.assign(EN, {
  'PROGRAMA': 'PROGRAM', 'BANCO MSB': 'BANK MSB', 'BANCO LSB': 'BANK LSB', 'ENVIAR': 'SEND', 'AL TOCAR': 'ON PLAY',
  'Banco MSB': 'Bank MSB', 'Banco LSB': 'Bank LSB', 'Programa': 'Program', 'Al tocar': 'On play',
  'Número del CC 1': 'CC 1 number', 'Número del CC 2': 'CC 2 number', 'Número del CC 3': 'CC 3 number', 'Número del CC 4': 'CC 4 number',
  'Número del CC 5': 'CC 5 number', 'Número del CC 6': 'CC 6 number', 'Número del CC 7': 'CC 7 number', 'Número del CC 8': 'CC 8 number',
  'Valor del CC ': 'Value of CC ', 'Qué CC mueve este mando. Con «—», no manda nada.': 'Which CC this knob moves. With “—”, it sends nothing.',
  'Sin instrumento, la pista toca un aparato externo. Arrastra un instrumento desde el navegador y esta caja se va.': 'With no instrument, the track plays an external device. Drag an instrument from the browser and this box goes away.',
  'Cambio de banco, byte alto (CC 0), de 0 a 127. Con «—», no se manda.': 'Bank select, high byte (CC 0), 0 to 127. With “—”, it is not sent.',
  'Cambio de banco, byte bajo (CC 32), de 0 a 127. Con «—», no se manda.': 'Bank select, low byte (CC 32), 0 to 127. With “—”, it is not sent.',
  'Cambio de programa, del 1 al 128. Con «—», no se manda.': 'Program change, 1 to 128. With “—”, it is not sent.',
  'Manda ahora el banco y el programa al aparato': 'Sends the bank and program to the device now',
  'Manda el banco y el programa cada vez que se pulsa Play': 'Sends the bank and program every time Play is pressed',
  'No hay banco ni programa que mandar': 'There is no bank or program to send',
  'Elige antes un puerto MIDI activado': 'Choose an enabled MIDI port first'
});
Object.assign(CATALA, {
  'PROGRAMA': 'PROGRAMA', 'BANCO MSB': 'BANC MSB', 'BANCO LSB': 'BANC LSB', 'ENVIAR': 'ENVIAR', 'AL TOCAR': 'EN TOCAR',
  'Banco MSB': 'Banc MSB', 'Banco LSB': 'Banc LSB', 'Programa': 'Programa', 'Al tocar': 'En tocar',
  'Número del CC 1': 'Número del CC 1', 'Número del CC 2': 'Número del CC 2', 'Número del CC 3': 'Número del CC 3', 'Número del CC 4': 'Número del CC 4',
  'Número del CC 5': 'Número del CC 5', 'Número del CC 6': 'Número del CC 6', 'Número del CC 7': 'Número del CC 7', 'Número del CC 8': 'Número del CC 8',
  'Valor del CC ': 'Valor del CC ', 'Qué CC mueve este mando. Con «—», no manda nada.': "Quin CC mou aquest comandament. Amb «—», no envia res.",
  'Sin instrumento, la pista toca un aparato externo. Arrastra un instrumento desde el navegador y esta caja se va.': "Sense instrument, la pista toca un aparell extern. Arrossega un instrument des del navegador i aquesta caixa se'n va.",
  'Cambio de banco, byte alto (CC 0), de 0 a 127. Con «—», no se manda.': "Canvi de banc, byte alt (CC 0), de 0 a 127. Amb «—», no s'envia.",
  'Cambio de banco, byte bajo (CC 32), de 0 a 127. Con «—», no se manda.': "Canvi de banc, byte baix (CC 32), de 0 a 127. Amb «—», no s'envia.",
  'Cambio de programa, del 1 al 128. Con «—», no se manda.': "Canvi de programa, de l'1 al 128. Amb «—», no s'envia.",
  'Manda ahora el banco y el programa al aparato': "Envia ara el banc i el programa a l'aparell",
  'Manda el banco y el programa cada vez que se pulsa Play': 'Envia el banc i el programa cada cop que es prem Play',
  'No hay banco ni programa que mandar': 'No hi ha banc ni programa per enviar',
  'Elige antes un puerto MIDI activado': 'Tria abans un port MIDI activat'
});

})(); // ── fin de los nombres propios
