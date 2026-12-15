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
Object.assign(globalThis, { midiPuertoActivar, midiPuertoDe, midiOutInst });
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
  if (typeof E !== 'undefined' && E) E.rebuild();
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
  const manda = (datos, tt) => {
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
      const p = midiPuertoDe(t.midiOut); if (!p) { live.clear(); return; }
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
      const p = midiPuertoDe(t.midiOut);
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
  return inst;
}
/* Un pánico a mano, para el menú: todos los canales de todos los puertos
   activados. Es lo que se pulsa cuando un aparato se queda con una nota
   colgada por lo que sea. */
})(); // ── fin de los nombres propios
