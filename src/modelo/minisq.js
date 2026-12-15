/* ============================================================================
   MINISQ · constantes y tabla de parámetros
   Fuera de la ficha porque las necesitan tres sitios —el motor, el panel y el
   volcado a clip—, igual que las de BeatCells.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { msqCompas, msqPaso, minisqParams, msqIndice, msqAltura, msqSortear, bcLineasDefecto, bcDestinos, padColorDe, padColorPoner, padCallado, padConmutar, padCallarEnvolver, padColoresAlDia });
Object.defineProperties(globalThis, { MSQ_PASOS: { get: () => MSQ_PASOS, enumerable: true, configurable: true }, MSQ_RATE: { get: () => MSQ_RATE, enumerable: true, configurable: true }, MSQ_RATE_N: { get: () => MSQ_RATE_N, enumerable: true, configurable: true }, MSQ_PASO_DEF: { get: () => MSQ_PASO_DEF, enumerable: true, configurable: true }, MSQ_DIR: { get: () => MSQ_DIR, enumerable: true, configurable: true }, MSQ_ALTO: { get: () => MSQ_ALTO, enumerable: true, configurable: true }, BC_LINEAS: { get: () => BC_LINEAS, enumerable: true, configurable: true }, BC_PASOS: { get: () => BC_PASOS, enumerable: true, configurable: true }, BC_ST: { get: () => BC_ST, enumerable: true, configurable: true }, BC_NOTA_DEF: { get: () => BC_NOTA_DEF, enumerable: true, configurable: true }, padsDeInst: { get: () => padsDeInst, set: v => { padsDeInst = v; }, enumerable: true, configurable: true } });
const MSQ_PASOS = 16;                // el máximo, y lo que se dibuja siempre
/* LO QUE DURA UN PASO: las diez divisiones de Raids, LeFou y los demás, con
   los mismos rótulos, de 4 compases a 1/32. De fábrica, 1/16.
   Los compases van en NEGATIVO porque no son un número fijo de pulsos: son
   compases del proyecto, y `msqPaso` los convierte con el compás con que
   empieza —en 3/4 un compás son tres negras, no cuatro—. Un paso de
   secuenciador cae en la barra de compás o no sirve; un ciclo de LFO no tiene
   esa obligación, y por eso LeFou los cuenta de cuatro en cuatro.
   La clave es `paso` y no `rate`: hasta el 25-sep-2026 era `rate`, con seis
   posiciones de 1/4 a 1/32, y `msqPasoAntiguo` pasa los proyectos de antes. */
const MSQ_RATE = [-4, -2, -1, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
const MSQ_RATE_N = ['4 comp.', '2 comp.', '1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'];
const MSQ_PASO_DEF = 7;              // 1/16
/* Los pulsos de un compás: el del compás con que empieza el proyecto. Con
   cambios de compás la rejilla de MiniSQ no se rehace en cada uno: sigue
   contando desde el principio, como los pasos. */
function msqCompas(Q) {
  const c = Q && Q.compases && Q.compases[0];
  return (c && c.n) || (Q && Q.sigN) || 4;
}
/* Cuántos pulsos dura un paso, en el proyecto `Q`. */
function msqPaso(v, Q) {
  const r = MSQ_RATE[clamp(Math.round(+v), 0, MSQ_RATE.length - 1)];
  if (r == null || isNaN(r)) return 0.25;
  return r < 0 ? -r * msqCompas(Q) : r;
}
/* Las cuatro direcciones del SQ1, que las rotula FWD, REV, FWD/REV y RANDOM.
   ADELANTE y AL REVÉS son las de Dublay tal cual —mismo rótulo para la misma
   idea, y de paso ya estaban traducidas—; las otras dos son nuevas.
   AL AZAR es determinista —ver `msqIndice`—, así que no es una quinta forma de
   decir «cada vez otra cosa»: es un recorrido fijo que sólo cambia si cambian
   los pasos. */
const MSQ_DIR = ['ADELANTE', 'AL REVÉS', 'ALTERNA', 'AL AZAR'];
/* El alto del deslizador. Es lo único del panel que se mide en píxeles
   desde JavaScript —el resto lo pone el CSS—, y sale de la cuenta que está
   escrita en `.sq`: con 132 el panel pide 201 px y el techo son 234. */
const MSQ_ALTO = 132;
/* De fábrica: ocho pasos, todos encendidos y una altura en rampa. Insertarlo y
   no tocar nada tiene que sonar a algo —un arpegio que sube—, que es lo que
   enseña qué hace el aparato sin leer la guía. La regla de la casa dice que
   insertar algo no puede cambiar el sonido, y no lo cambia: un dispositivo que
   GENERA no tiene señal de entrada que respetar. */
const MSQ_ALT_DEF = [0, 0.14, 0.29, 0.43, 0.57, 0.71, 0.86, 1,
                     0, 0.14, 0.29, 0.43, 0.57, 0.71, 0.86, 1];

function minisqParams() {
  const p = [
    { k: 'len', n: 'Pasos', min: 1, max: MSQ_PASOS, d: 8, step: 1, sec: 'SECUENCIA',
      h: 'Cuántos pasos dura la vuelta. Los que quedan fuera siguen ahí, atenuados, y vuelven al alargarla.' },
    { k: 'paso', n: 'Paso', min: 0, max: MSQ_RATE.length - 1, d: MSQ_PASO_DEF, step: 1, sw: MSQ_RATE_N, sec: 'SECUENCIA',
      h: 'Cuánto dura cada paso, de 4 compases a 1/32.' },
    { k: 'dir', n: 'Dirección', min: 0, max: 3, d: 0, step: 1, sw: MSQ_DIR, sec: 'SECUENCIA', sinApagado: 1,
      h: 'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.' },
    { k: 'root', n: 'Raíz', min: 12, max: 96, d: 48, step: 1, sec: 'ALTURA',
      format: v => noteName(Math.round(v)),
      h: 'La nota del paso con el deslizador abajo del todo.' },
    /* SIN `off`, que aquí el cero no es apagado: es «sin transportar», y un
       mando que dice OFF en su posición de reposo estaría diciendo que no
       hace nada cuando lo que no hace es mover. */
    { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'ALTURA',
      h: 'Transporta la secuencia entera por octavas, sin tocar el dibujo de los deslizadores.' },
    { k: 'range', n: 'Rango', min: 1, max: 4, d: 2, step: 1, u: ' oct', sec: 'ALTURA',
      h: 'Cuántas octavas abarca el recorrido de un deslizador.' },
    { k: 'scl', n: 'Escala', min: 0, max: 1, d: 1, step: 1, sw: ['CROMÁTICA', 'ESCALA DEL PROYECTO'], sec: 'ALTURA',
      h: 'Con ESCALA DEL PROYECTO, cada paso cae en el grado más cercano de la escala de la barra superior. Cambiar la escala ahí reafina la secuencia sin tocar un solo deslizador.' },
    { k: 'gate', n: 'Gate', min: 0.05, max: 1.5, d: 0.6, sec: 'VOZ',
      h: 'Cuánto del paso dura la nota. Por encima de 1 las notas se solapan.' },
    { k: 'vel', n: 'Velocidad', min: 1, max: 127, d: 100, step: 1, sec: 'VOZ' },
    { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'VOZ',
      h: 'Con AL GROOVE los pasos caen en la rejilla con swing del proyecto en vez de en la recta.' }
  ];
  /* Del segundo en adelante van `hidden`, que si no la tabla de la guía repite
     dieciséis veces la misma fila; el primero queda de muestra. Es lo que hace
     ModMax con sus dieciséis pasos. */
  for (let i = 1; i <= MSQ_PASOS; i++) {
    p.push({ k: 'a' + i, n: 'Altura ' + i, min: 0, max: 1, d: MSQ_ALT_DEF[i - 1],
      sec: 'PASOS', hidden: i > 1 });
    p.push({ k: 's' + i, n: 'Estado ' + i, min: 0, max: 2, d: 1, step: 1,
      sw: ['OFF', 'ON', 'LIGADO'], sec: 'PASOS', hidden: i > 1 });
  }
  /* Los golpes de cada paso (ver `RATCHET`), DETRÁS de los treinta y dos de
     antes: el orden de la tabla es el que ven la guía y la automatización, y
     así lo que ya había no se mueve de sitio. */
  for (let i = 1; i <= MSQ_PASOS; i++) {
    p.push({ k: 'r' + i, n: 'Golpes ' + i, min: 1, max: RAT_MAX, d: 1, step: 1,
      sec: 'PASOS', hidden: i > 1 });
  }
  return p;
}

/* QUÉ PASO TOCA. Recibe el paso absoluto y devuelve el índice dentro de la
   vuelta. Las cuatro direcciones del SQ1:
   · ADELANTE y AL REVÉS son el módulo y su espejo.
   · ALTERNA es el ping-pong SIN repetir los extremos, que es como suena un
     arpegiador: el ciclo son 2n−2 pasos y no 2n. Con n=1 eso da cero y hay que
     salir antes, o la división revienta.
   · AL AZAR sortea con `tmHash` sembrando con el número de paso, no
     con `Math.random()`. Ésa es la regla de BeatFlux: un generador que se
     siembra con el reloj suena distinto en cada pasada y lo exportado deja de
     ser lo que se oye. Aquí la misma vuelta da siempre el mismo orden. */
function msqIndice(k, n, dir) {
  const m = ((k % n) + n) % n;
  if (n <= 1) return 0;
  if (dir === 1) return n - 1 - m;
  if (dir === 2) {
    const ciclo = 2 * n - 2;
    const j = ((k % ciclo) + ciclo) % ciclo;
    return j < n ? j : ciclo - j;
  }
  if (dir === 3) return Math.min(n - 1, Math.floor(tmHash(k, 20260920) * n));
  return m;
}

/* QUÉ NOTA SUENA. Una sola puerta para la altura de un paso, igual que
   `snapToKey` lo es para la escala: la usan el motor —para tocar— y el panel
   —para escribir el nombre de la nota debajo de cada deslizador—, y así no hay
   dos copias de la misma cuenta que puedan separarse.
   La altura se guarda de 0 a 1, que es el CV del potenciómetro del SQ1, y no
   en semitonos: por eso mover RANGO transporta la frase entera en vez de
   destrozarla, y por eso el dado no necesita saber nada de música. */
function msqAltura(prm, i, P2) {
  const base = Math.round(prm.root) + clamp(Math.round(prm.oct), -3, 3) * 12;
  const rango = clamp(Math.round(prm.range), 1, 4);
  let b = base + Math.round(clamp(prm['a' + (i + 1)], 0, 1) * rango * 12);
  if (prm.scl > 0.5) b = snapToKey(b, P2.key.scale, P2.key.root);
  return clamp(b, 0, 127);
}

/* El dado. Sortea altura y estado de los dieciséis pasos y NO toca la
   longitud, igual que el de ModMax. Los pesos del estado están elegidos para
   que salga una frase y no una ametralladora: tres de cada cuatro pasos
   suenan y uno de cada seis de los que suenan queda ligado al anterior. Un
   sorteo uniforme entre los tres estados dejaría un tercio de silencios y un
   tercio de ligaduras, que no es música: es ruido blanco de estados. */
function msqSortear(dev) {
  for (let i = 1; i <= MSQ_PASOS; i++) {
    dev.params['a' + i] = +Math.random().toFixed(3);
    const r = Math.random();
    dev.params['s' + i] = r < 0.25 ? 0 : r < 0.375 ? 2 : 1;
    /* Sin ratchets, a petición de Lord Labsubs: un golpe por paso. */
    dev.params['r' + i] = 1;
  }
}

/* ============================================================================
   BEATCELLS · constantes y catálogo de destinos
   Viven fuera de la ficha del dispositivo porque las necesitan tres sitios: el
   motor, el panel y el volcado a clip. La tabla de fábrica se declara UNA vez
   y `newDevice` la clona, igual que los pads de Drammar.
   ========================================================================== */
const BC_LINEAS = 8;                 // ocho líneas: cuatro se quedaban cortas
const BC_PASOS = 16;                 // y dieciséis pasos como máximo
const BC_ST = 0.25;                  // el paso es una semicorchea, fijo
/* Notas de fábrica. Están elegidas para que suenen en los TRES kits, y eso las
   encierra en el tramo 36-43: es donde viven las ocho partes de FMDrums, y ahí
   Drammar sigue el mapa GM y BasicBeat reparte sus doce sonidos por clase de
   altura desde Do. Ocho líneas y ocho notas: justo el kit entero de FMDrums.
   El charles abierto de GM, el 46, se queda fuera de FMDrums y por eso no está;
   el orden —bombo, caja, charles, palmas y luego los cuatro de relleno— es el de
   uso, no el numérico, para que las cuatro primeras líneas sigan siendo las de
   siempre en los proyectos que ya existían. */
const BC_NOTA_DEF = [36, 38, 42, 39, 37, 40, 41, 43];
/* Las cuatro primeras traen un ritmo básico; las otras cuatro nacen vacías. Con
   ocho líneas llenas de fábrica, lo primero que habría que hacer al insertarlo
   sería apagar la mitad. */
const BC_PAT_DEF = [
  [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
  [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
];
/* Insertarlo y no tocar nada tiene que dar algo, no silencio: es la misma regla
   que hace que un instrumento suene desde el primer golpe. */
function bcLineasDefecto() {
  const o = [];
  for (let i = 0; i < BC_LINEAS; i++) {
    o.push({ nota: BC_NOTA_DEF[i], len: BC_PASOS, mute: 0, pasos: BC_PAT_DEF[i].slice() });
  }
  return o;
}
/* Qué se puede tocar desde una línea. Depende del instrumento que haya en la
   pista AHORA: con un kit de pads salen sus pads por su nombre, y sin él —o con
   un instrumento melódico— sale el teclado cromático. Devuelve `null` para
   decir «cromático», que no es lo mismo que una lista vacía. */
function bcDestinos() {
  const ch = typeof curChannel === 'function' ? curChannel() : null;
  const t = ch && ch.kind === 'trk' ? ch.t : null;
  return padsDeInst(t && t.inst ? t.inst : null);
}
/* Los pads de un instrumento de batería, `{nota, nom, fab}` —`fab` si el
   nombre es el de fábrica, que se traduce; uno escrito a mano no—, o `null`
   si no es una batería. Lo usan BeatCells y la Drum Aux. */
/* EL COLOR DE UN PAD (11-dic-2026, Lord Labsubs: «Si es posible cambiar el
   color de un Pad para un bombo, un pad para un clap»). Uno de los diez de la
   casa, en `inst.padCol[nota]`: fuera de `params`, así que no viaja en los
   presets, y se guarda y se deshace con el proyecto. Sin color, el de siempre.
   Se elige desde el Push (Shift + pad) y se ve en el pad del panel
   (`padColoresAlDia`), en sus notas del editor MIDI y en el Push. */
function padColorDe(inst, nota) {
  const c = inst && inst.padCol && inst.padCol[nota];
  return c && TRACK_COLORS.includes(c) ? c : null;
}
function padColorPoner(inst, nota, hex) {
  if (!inst) return;
  if (hex) (inst.padCol || (inst.padCol = {}))[nota] = hex;
  else if (inst.padCol) { delete inst.padCol[nota]; if (!Object.keys(inst.padCol).length) delete inst.padCol; }
}
/* Los pads de los paneles abiertos (`.pad[data-nota]` dentro de un
   `[data-dev]`), con su color: lo llama `stripMeters` en cada fotograma y
   sólo escribe si cambia. */
/* MUTE Y SOLO DE UN PAD (11-dic-2026, Lord Labsubs: «que los botones de mute
   y solo afectasen a los pads de una pista de caja de ritmos»). En
   `inst.padMu[nota]` y `inst.padSolo[nota]`, como el color: con algún pad en
   solo suenan sólo los que lo están; si no, todos menos los callados. Lo hace
   cumplir `padCallarEnvolver`, que envuelve el `noteOn` del instrumento al
   montarlo: vale para los clips, el teclado, el Push y los secuenciadores. Lo
   que toca el motor nativo directamente desde un puerto (MIDI · LAS NOTAS EN
   EL MOTOR) no pasa por ahí. */
function padCallado(inst, nota) {
  if (!inst) return false;
  const so = inst.padSolo;
  if (so && Object.keys(so).length) return !so[nota];
  return !!(inst.padMu && inst.padMu[nota]);
}
function padConmutar(inst, que, nota) {
  const k = que === 'solo' ? 'padSolo' : 'padMu';
  if (!inst) return false;
  const m = inst[k] || (inst[k] = {});
  if (m[nota]) delete m[nota]; else m[nota] = true;
  if (!Object.keys(m).length) delete inst[k];
  return !!(inst[k] && inst[k][nota]);
}
function padCallarEnvolver(hi) {
  if (!hi || !hi.noteOn || hi._padCallar) return;
  const on = hi.noteOn;
  hi._padCallar = true;
  hi.noteOn = function (tt, nota, ...r) { return padCallado(this._dev, nota) ? null : on.call(this, tt, nota, ...r); };
}
function padColoresAlDia() {
  const ps = document.querySelectorAll('#chain [data-dev] .pad[data-nota], [data-dev] .pad[data-nota]');
  if (!ps.length) return;
  const devs = new Map();
  P.tracks.forEach(t => { if (t.inst) devs.set(t.inst.id, t.inst); });
  ps.forEach(p => {
    const caja = p.closest('[data-dev]'), inst = caja && devs.get(caja.dataset.dev);
    const c = inst ? padColorDe(inst, +p.dataset.nota) : null, k = c ? colPista(c) : '';
    /* callado (por mute o por el solo de otro) y en solo */
    const nn = +p.dataset.nota, mu = inst && padCallado(inst, nn) ? '1' : '', so = inst && inst.padSolo && inst.padSolo[nn] ? '1' : '';
    if ((p.dataset.padmu || '') !== mu) { if (mu) p.dataset.padmu = mu; else delete p.dataset.padmu; }
    if ((p.dataset.padsolo || '') !== so) { if (so) p.dataset.padsolo = so; else delete p.dataset.padsolo; }
    if ((p.dataset.padcol || '') === k) return;
    if (k) { p.dataset.padcol = k; p.style.setProperty('--padcol', k); }
    else { delete p.dataset.padcol; p.style.removeProperty('--padcol'); }
  });
}
function padsDeInst(inst) {
  const tipo = inst ? inst.type : null;
  const pads = (inst && inst.params && inst.params.pads) || {};
  if (tipo === 'drammar') {
    return GM_DRUMS.map(g => {
      const nom = (pads[g[0]] && pads[g[0]].nom) || g[1];
      return { nota: g[0], nom, fab: nom === g[1] };
    });
  }
  if (tipo === 'fmdrums') {
    const o = [];
    for (let i = 0; i < FMD_N; i++) {
      const n = FMD_NOTA0 + i;
      const fab = (FMD_PRESET[i] && FMD_PRESET[i].nom) || ('Pad ' + (i + 1));
      const nom = (pads[n] && pads[n].nom) || fab;
      o.push({ nota: n, nom, fab: nom === fab });
    }
    return o;
  }
  /* PeakDrums: sus doce pads por su nombre, que de fábrica es el del modelo
     —«808 BD», «Hi-hat cerrado»— y cambia si se renombra el pad. */
  if (tipo === 'peakdrums') {
    const o = [];
    for (let i = 0; i < PKD_N; i++) {
      const n = PKD_NOTA0 + i;
      const fab = pkdPad(i).nom, nom = (pads[n] && pads[n].nom) || fab;
      o.push({ nota: n, nom, fab: nom === fab });
    }
    return o;
  }
  /* SPSDrums: sus dieciséis pads en las notas de la Machinedrum, por su
     nombre, que de fábrica es el de la pista del aparato —BD, SD, HT…—. */
  if (tipo === 'spsdrums') {
    return SPS_NOTAS.map((n, i) => {
      const fab = SPS_KIT[i].nom, nom = (pads[n] && pads[n].nom) || fab;
      return { nota: n, nom, fab: nom === fab };
    });
  }
  /* LXRDrums: sus siete pads por su nombre —las voces del aparato, con el
     charles en dos: cerrado y abierto—. */
  if (tipo === 'lxrdrums') return lxrPadsLista(inst);
  /* BasicBeat no tiene tabla de pads —decide por clase de altura dentro de su
     `noteOn`—, así que los nombres salen de `BB_NOMBRES`, que es la tabla del
     propio instrumento: cambiar de kit cambia lo que se lee aquí, y no hay una
     segunda lista que se quede atrás. */
  if (tipo === 'drums') {
    const kit = clamp(Math.round((inst.params && inst.params.kit) || 0), 0, BB_NOMBRES.length - 1);
    return BB_NOMBRES[kit].map((nom, k) => ({ nota: 36 + k, nom, fab: true }));
  }
  /* PdDrums: sus once tambores GM por su nombre (ver PD_DRUM_NOTAS). */
  if (tipo === 'pddrums') return pdDrumsPads(inst);
  /* CVoltura en BEAT: sus ocho salidas de disparo (ver CVOLTURA). */
  if (tipo === 'cvoltura') return cvPads(inst);
  /* Chompler en CUBBI: sus quince ranuras con el nombre de su muestra. */
  if (tipo === 'chompler') return chmpPads(inst);
  return null;
}

})(); // ── fin de los nombres propios
