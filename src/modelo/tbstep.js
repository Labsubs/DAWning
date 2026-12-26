/* ============================================================================
   TBSTEP · el secuenciador de la 303
   Lo comparten dos dispositivos: TBStep, el dispositivo MIDI, y el secuenciador
   de dentro de 3O3. Son la MISMA cuenta y los mismos parámetros —mismas claves—:
   el de 3O3 es un TBStep virtual que el motor pone delante de la cadena MIDI de
   la pista (`tbsVirtual`), con los parámetros del instrumento y su id, así que
   sus carriles de automatización son los del instrumento y valen igual.
   Cada paso tiene lo que tenía la 303 por paso, que es lo que guarda el
   `AcidNote` de Open303: una NOTA de la escala cromática, Do a Do (0 a 12), un
   desplazamiento de OCTAVA, un ESTADO —SILENCIO, NOTA o LIGADO, los tres modos
   de tiempo del aparato—, ACENTO y DESLIZAR. Lo que no tenía la 303 y tienen
   los secuenciadores de la casa: la longitud, el paso y las cuatro direcciones
   de SQStep, seguir la escala del proyecto, el groove y volcar a clip.
   LO QUE SALE son notas, como de cualquier secuenciador, con dos convenios que
   son los de Open303 por MIDI y los entiende 3O3:
   · Un ACENTO es una nota con velocidad 100 o más (`velA`, de 100 a 127); la
     normal (`vel`) va de 1 a 99.
   · Un DESLIZAR es una nota que dura hasta un poco DESPUÉS de que empiece la
     siguiente (`TBS_SOLAPE`): la siguiente llega con la anterior pulsada y el
     instrumento desliza en vez de volver a atacar. Sólo si el paso siguiente
     suena, como en Open303 (`note->slide && nextNote->gate`).
   Las constantes no pueden leer las de SQStep (`MSQ_RATE_N`, `MSQ_DIR`):
   viven detrás de `INSTS`, y `tbsParams()` se llama al construirlo —la zona
   muerta de `const`—. Son copias de los mismos rótulos, y `probar_tbstep` lo
   comprueba. Las FUNCIONES de SQStep (`msqPaso`, `msqIndice`, `msqCompas`) sí
   se usan: se llaman al sonar, cuando ya existen.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { tbsParams, tbsAltura, tbsNotas, tbsVirtual, tbsVolcar, tbsSecciones, tbsNotasGuia });
Object.defineProperties(globalThis, { TBS_PASOS: { get: () => TBS_PASOS, enumerable: true, configurable: true }, TBS_PASO_N: { get: () => TBS_PASO_N, enumerable: true, configurable: true }, TBS_DIR: { get: () => TBS_DIR, enumerable: true, configurable: true }, TBS_EST: { get: () => TBS_EST, enumerable: true, configurable: true } });
const TBS_PASOS = 16;
const TBS_PASO_N = ['4 comp.', '2 comp.', '1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'];
const TBS_DIR = ['ADELANTE', 'AL REVÉS', 'ALTERNA', 'AL AZAR'];
const TBS_EST = ['SILENCIO', 'NOTA', 'LIGADO'];
/* Lo que se solapa una nota con la siguiente para deslizar, en pasos: 2 %, que
   a 1/16 y 120 BPM son 2,5 ms. */
const TBS_SOLAPE = 0.02;
/* De fábrica, una línea ácida de dieciséis pasos en Do: insertarlo y darle a
   reproducir tiene que sonar a 303. [nota, octava, estado, acento, deslizar] */
const TBS_FAB = [
  [0, 0, 1, 1, 0], [0, 0, 1, 0, 0], [0, 1, 1, 0, 1], [0, 0, 1, 0, 0],
  [3, 0, 1, 1, 0], [0, 0, 0, 0, 0], [0, 0, 1, 0, 1], [7, 0, 1, 0, 0],
  [0, 0, 1, 1, 0], [0, 0, 2, 0, 0], [10, -1, 1, 0, 0], [0, 0, 1, 0, 1],
  [5, 0, 1, 1, 1], [7, 0, 1, 0, 0], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]];
function tbsParams() {
  const p = [
    { k: 'len', n: 'Pasos', min: 1, max: TBS_PASOS, d: 16, step: 1, sec: 'SECUENCIA',
      h: 'Cuántos pasos dura la vuelta. Los que quedan fuera siguen ahí, atenuados, y vuelven al alargarla.' },
    { k: 'paso', n: 'Paso', min: 0, max: TBS_PASO_N.length - 1, d: 7, step: 1, sw: TBS_PASO_N, sec: 'SECUENCIA',
      h: 'Cuánto dura cada paso, de 4 compases a 1/32. La 303 iba en semicorcheas.' },
    { k: 'dir', n: 'Dirección', min: 0, max: 3, d: 0, step: 1, sw: TBS_DIR, sec: 'SECUENCIA', sinApagado: 1,
      h: 'Por dónde recorre la vuelta. ALTERNA va y vuelve sin repetir los extremos; AL AZAR sortea el orden, pero siempre el mismo.' },
    { k: 'root', n: 'Raíz', min: 12, max: 84, d: 36, step: 1, sec: 'SECUENCIA',
      format: v => noteName(Math.round(v)),
      h: 'La nota de un paso en Do sin octava.' },
    { k: 'oct', n: 'Octava', min: -2, max: 2, d: 0, step: 1, sec: 'SECUENCIA',
      h: 'Transporta la secuencia entera por octavas.' },
    { k: 'scl', n: 'Escala', min: 0, max: 1, d: 0, step: 1, sw: ['CROMÁTICA', 'ESCALA DEL PROYECTO'], sec: 'NOTAS',
      h: 'Con ESCALA DEL PROYECTO, cada nota cae en el grado más cercano de la escala de la barra superior.' },
    { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5, sec: 'NOTAS',
      h: 'Cuánto del paso dura una nota que no desliza. La 303 lo tenía a la mitad.' },
    { k: 'vel', n: 'Velocidad', min: 1, max: 99, d: 80, step: 1, sec: 'NOTAS',
      h: 'La velocidad de las notas sin acento. Por debajo de 100, que es donde empieza el acento.' },
    { k: 'velA', n: 'Vel. acento', min: 100, max: 127, d: 127, step: 1, sec: 'NOTAS',
      h: 'La velocidad de las notas con acento. 3O3 lee como acento cualquier nota de 100 o más.' },
    { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'NOTAS',
      h: 'Con AL GROOVE los pasos caen en la rejilla con swing del proyecto en vez de en la recta.' }
  ];
  /* Del segundo paso en adelante, `hidden`: la tabla de la guía no repite
     dieciséis veces la misma fila. Es lo que hacen SQStep y ModMax. */
  for (let i = 1; i <= TBS_PASOS; i++) {
    const f = TBS_FAB[i - 1], h = i > 1;
    p.push({ k: 'n' + i, n: 'Nota ' + i, min: 0, max: 12, d: f[0], step: 1, sec: 'PASOS', hidden: h,
      format: v => noteName(Math.round(v)).replace(/-?\d+$/, '') });
    p.push({ k: 'o' + i, n: 'Octava ' + i, min: -2, max: 2, d: f[1], step: 1, sec: 'PASOS', hidden: h });
    p.push({ k: 'g' + i, n: 'Estado ' + i, min: 0, max: 2, d: f[2], step: 1, sw: TBS_EST, sec: 'PASOS', hidden: h });
    p.push({ k: 'a' + i, n: 'Acento ' + i, min: 0, max: 1, d: f[3], step: 1, sec: 'PASOS', hidden: h });
    p.push({ k: 's' + i, n: 'Deslizar ' + i, min: 0, max: 1, d: f[4], step: 1, sec: 'PASOS', hidden: h });
  }
  return p;
}
/* QUÉ NOTA SUENA en el paso i (0 a 15). Una sola puerta: la usan el motor y la
   rejilla, que escribe la nota de cada paso con ella. */
function tbsAltura(prm, i, P2) {
  let b = Math.round(+prm.root) + 12 * clamp(Math.round(+prm.oct), -2, 2)
    + clamp(Math.round(+prm['n' + (i + 1)]), 0, 12) + 12 * clamp(Math.round(+prm['o' + (i + 1)]), -2, 2);
  if (+prm.scl > 0.5 && P2 && P2.key) b = snapToKey(b, P2.key.scale, P2.key.root);
  return clamp(b, 0, 127);
}
/* LAS NOTAS de [a, b). La recorre `msqIndice`, la de SQStep, y un paso LIGADO
   alarga la nota de antes en el orden de reproducción, no por índice. */
function tbsNotas(prm, a, b, P2) {
  const st = msqPaso(prm.paso, P2);
  const n = clamp(Math.round(+prm.len), 1, TBS_PASOS);
  const dir = clamp(Math.round(+prm.dir), 0, 3);
  const grv = +prm.grv > 0.5, mg = grv ? grooveMax(P2) : 0;
  const pos = k => grv ? grooveAplicar(P2, k * st) : k * st;
  const est = k => clamp(Math.round(+prm['g' + (msqIndice(k, n, dir) + 1)]), 0, 2);
  const gate = clamp(+prm.gate, 0.05, 1);
  const vel = clamp(Math.round(+prm.vel), 1, 99), velA = clamp(Math.round(+prm.velA), 100, 127);
  const first = Math.floor((a - mg) / st - 1e-9), last = Math.floor((b - 1e-9) / st);
  const out = [];
  for (let k = first; k <= last; k++) {
    if (est(k) !== 1) continue;                   // un silencio calla; un ligado no ataca
    const t0 = pos(k);
    if (t0 < a - 1e-9 || t0 >= b) continue;
    const i = msqIndice(k, n, dir);
    let largo = 1;
    while (largo < n && est(k + largo) === 2) largo++;
    /* El deslizar es del ÚLTIMO paso de la nota —el que la lleva a la
       siguiente—, y sólo si la siguiente suena. */
    const ult = msqIndice(k + largo - 1, n, dir);
    const desliza = +prm['s' + (ult + 1)] > 0.5 && est(k + largo) === 1;
    const t1 = pos(k + largo);
    const l = desliza ? (t1 - t0) + st * TBS_SOLAPE : (t1 - t0) - st * (1 - gate);
    out.push({ abs: t0, p: tbsAltura(prm, i, P2), v: +prm['a' + (i + 1)] > 0.5 ? velA : vel, l: Math.max(1e-4, l) });
  }
  return out;
}
/* El dado: sortea nota, octava, estado, acento y deslizar de los dieciséis
   pasos, y no toca la longitud. Como el `randomize` de Open303 pero con pesos:
   uniforme saca una nota de cada dos en silencio y la mitad con deslizar, y
   eso no suena a una línea de 303. La nota, sobre todo la raíz, la quinta y la
   octava, que es de lo que viven las líneas ácidas. */
function tbsSortear(dev) {
  const NOTAS = [0, 0, 0, 0, 3, 5, 7, 7, 10, 12];
  for (let i = 1; i <= TBS_PASOS; i++) {
    const r = Math.random(), ro = Math.random();
    dev.params['n' + i] = NOTAS[Math.floor(Math.random() * NOTAS.length)];
    dev.params['o' + i] = ro < 0.7 ? 0 : ro < 0.85 ? 1 : -1;
    dev.params['g' + i] = i === 1 ? 1 : r < 0.18 ? 0 : r < 0.28 ? 2 : 1;
    dev.params['a' + i] = Math.random() < 0.3 ? 1 : 0;
    dev.params['s' + i] = Math.random() < 0.22 ? 1 : 0;
  }
}
/* El secuenciador de 3O3 como un TBStep virtual, o null si está apagado. Lo
   piden el motor (`scheduleSegment`), el render de congelar (`congFin`) y el
   rango de exportar (`rangoExport`): lo que genera sin clips cuenta igual que
   un dispositivo MIDI que genera. `_tb303` dice a la ficha de TBStep que lo
   que toca SUSTITUYE a las notas de los clips en vez de sumarse: una 303 es
   monofónica y con las dos a la vez no se oiría ninguna de las dos. */
function tbsVirtual(t) {
  const d = t && t.type === 'midi' ? t.inst : null;
  if (!d || d.type !== 'tb303' || !(+d.params.seq > 0.5)) return null;
  return { id: d.id, type: 'tbstep', on: true, params: d.params, _tb303: 1 };
}
/* VOLCAR A CLIP, para los dos. La vuelta cierra con el compás —en bucle no se
   desfasa— y con ALTERNA dura 2n−2 pasos, como en SQStep. Con la misma
   `tbsNotas` que suena, en recto: el groove se lo pone el clip al sonar. Desde
   3O3, además, apaga su secuenciador: si no, el clip y el secuenciador
   tocarían lo mismo y el clip no se oiría. El paso de deshacer lo da el botón. */
function tbsVolcar(dev, nombre) {
  const ch = curChannel.de(dev);
  if (!ch || ch.kind !== 'trk' || ch.t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
  const n = clamp(Math.round(+dev.params.len), 1, TBS_PASOS);
  const st = msqPaso(dev.params.paso, P);
  const vuelta = Math.round(+dev.params.dir) === 2 && n > 2 ? 2 * n - 2 : n;
  const compas = msqCompas(P);
  let pasosCompas = 1;
  while (pasosCompas < 96) {
    const q = pasosCompas * st / compas;
    if (Math.abs(q - Math.round(q)) < 1e-6) break;
    pasosCompas++;
  }
  let pasos = bcMcm(pasosCompas, vuelta);
  const TOPE = Math.max(pasosCompas, Math.floor(32 * compas / st / pasosCompas) * pasosCompas);
  const recortado = pasos > TOPE;
  if (recortado) pasos = TOPE;
  const len = pasos * st;
  const at = volcarDesde();
  const notas = tbsNotas(dev.params, at, at + len, proyectoRecto(P))
    .map(x => ({ p: x.p, s: +(x.abs - at).toFixed(6), l: x.l, v: x.v }))
    .filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
  if (!notas.length) { toast('No ha salido ninguna nota en ese tramo'); return; }
  const donde = volcarClip(ch.t, { name: nombre, len, loop: true, loopLen: len, notes: notas }, at);
  const apagado = dev.type === 'tb303' && +dev.params.seq > 0.5;
  if (apagado) dev.params.seq = 0;
  renderAll();
  if (apagado && typeof renderChain === 'function') renderChain();
  toast(notas.length + ' ' + T('notas volcadas en') + ' ' + (+(len / compas).toFixed(2)) + ' ' + T('compás(es)')
    + (recortado ? ' · ' + T('el ciclo no cabía y se ha cortado a 32') : '') + donde
    + (apagado ? ' · ' + T('secuenciador apagado') : ''));
}
/* LAS SECCIONES del secuenciador en un panel de `hPanel`: PASOS —la rejilla, un
   `propio` que hace de bloque, con el dado—, SECUENCIA y NOTAS, con Volcar a
   clip. En 3O3 van detrás de las del sintetizador, y con el secuenciador
   apagado sólo queda su conmutador: un mando que no hace nada no se enseña. */
function tbsSecciones(dev, en303, nombre) {
  if (en303 && !(+dev.params.seq > 0.5)) return [{ t: 'SECUENCIADOR', sw: ['seq'] }];
  return [
    { t: 'PASOS', propio: tbsRejilla, bloque: 1,
      botones: [{ t: 'Random', ico: MM_DADO,
        h: 'Sortea las notas, las octavas, los estados, los acentos y los deslizar de los dieciséis pasos. No toca la longitud.',
        fn: () => { tbsSortear(dev); tbsRepintar(dev); marcarModificado(); } }] },
    { t: 'SECUENCIA', sw: en303 ? ['seq', 'paso', 'dir'] : ['paso', 'dir'], cols: [['len', 'root'], ['oct']] },
    { t: 'NOTAS', sw: ['scl', 'grv'], cols: [['gate', 'vel'], ['velA']],
      botones: [{ t: 'Volcar a clip', h: 'Convierte la secuencia en un clip MIDI en bucle, desde el cabezal',
        fn: () => tbsVolcar(dev, nombre) }] }
  ];
}

/* LAS NOTAS DE LA GUÍA, una por mando que se ve, en los tres idiomas. Las del
   secuenciador las comparten los artículos de 3O3 y de TBStep; `en303` añade
   las del sintetizador. Los pasos 2 a 16 son `hidden`: la nota del paso 1 vale
   para los dieciséis. */
function tbsNotasGuia(lg, en303) {
  const T3 = {
    es: {
      wav: 'De la sierra (0 %) a la cuadrada (100 %) de la 303, fundidas.',
      tun: 'La frecuencia del La4, de 400 a 480 Hz.',
      cut: 'El corte del filtro sin la envolvente, de 314 a 2394 Hz.',
      res: 'La resonancia del filtro.',
      env: 'Cuánto abre el filtro la envolvente en cada nota.',
      dec: 'Lo que tarda en cerrarse la envolvente del filtro en las notas sin acento, de 200 a 2000 ms. Las acentuadas, siempre 200 ms.',
      flt: '303, el filtro de la 303; 18 dB y 24 dB, la escalera de cuatro polos con la salida en la tercera o en la cuarta etapa.',
      acc: 'Cuánto suben el volumen y el filtro las notas de velocidad 100 o más.',
      sld: 'Lo que tarda el tono en llegar a la nota nueva al deslizar, de 5 a 300 ms.',
      vol: 'El volumen de salida, de −60 a 0 dB.',
      seq: 'ENCENDIDO, toca sus pasos y no hace caso de las notas de los clips; APAGADO, se toca por MIDI.'
    },
    en: {
      wav: 'From the 303\'s saw (0 %) to its square (100 %), blended.',
      tun: 'The frequency of A4, from 400 to 480 Hz.',
      cut: 'The filter cutoff without the envelope, from 314 to 2394 Hz.',
      res: 'The filter resonance.',
      env: 'How far the envelope opens the filter on each note.',
      dec: 'How long the filter envelope takes to close on unaccented notes, from 200 to 2000 ms. Accented ones, always 200 ms.',
      flt: '303, the 303\'s filter; 18 dB and 24 dB, the four-pole ladder with the output at the third or the fourth stage.',
      acc: 'How much volume and filter rise on notes with velocity 100 or more.',
      sld: 'How long the pitch takes to reach the new note when sliding, from 5 to 300 ms.',
      vol: 'The output volume, from −60 to 0 dB.',
      seq: 'ON, it plays its steps and ignores the notes of the clips; OFF, it is played over MIDI.'
    },
    ca: {
      wav: 'De la serra (0 %) a la quadrada (100 %) de la 303, fosa l\'una amb l\'altra.',
      tun: 'La freqüència del La4, de 400 a 480 Hz.',
      cut: 'El tall del filtre sense l\'envolupant, de 314 a 2394 Hz.',
      res: 'La ressonància del filtre.',
      env: 'Quant obre el filtre l\'envolupant a cada nota.',
      dec: 'El que triga a tancar-se l\'envolupant del filtre a les notes sense accent, de 200 a 2000 ms. Les accentuades, sempre 200 ms.',
      flt: '303, el filtre de la 303; 18 dB i 24 dB, l\'escala de quatre pols amb la sortida a la tercera o a la quarta etapa.',
      acc: 'Quant pugen el volum i el filtre les notes de velocitat 100 o més.',
      sld: 'El que triga el to a arribar a la nota nova en lliscar, de 5 a 300 ms.',
      vol: 'El volum de sortida, de −60 a 0 dB.',
      seq: 'ENCÈS, toca els seus passos i no fa cas de les notes dels clips; APAGAT, es toca per MIDI.'
    }
  };
  const SQ = {
    es: {
      len: 'Cuántos de los dieciséis pasos entran en la vuelta.',
      paso: 'La figura que dura cada paso, de cuatro compases a la fusa.',
      dir: 'Cómo se recorren los pasos: ADELANTE, AL REVÉS, ALTERNA (ida y vuelta) o AL AZAR.',
      root: 'La nota de la que parten todos los pasos.',
      oct: 'Sube o baja la secuencia entera de octava en octava.',
      scl: 'CROMÁTICA, las notas tal cual; ESCALA DEL PROYECTO, cada una a la más cercana de la escala.',
      gate: 'Lo que suena cada nota que no desliza, en parte de su paso.',
      vel: 'La velocidad de las notas sin acento, de 1 a 99.',
      velA: 'La velocidad de las acentuadas, de 100 a 127: la que 3O3 entiende como acento.',
      grv: 'RECTO, los pasos a tiempo; AL GROOVE, movidos con el groove del proyecto.',
      n1: 'La nota del paso, en semitonos sobre la raíz, de 0 a 12. Debajo se lee la que suena.',
      o1: 'La octava del paso, de −2 a +2. Un clic sube, ⇧ + clic baja.',
      g1: 'SILENCIO, NOTA o LIGADO: un ligado alarga la nota de antes sin volver a atacar.',
      a1: 'El paso suena con la velocidad de acento.',
      s1: 'La nota de este paso desliza hasta la del siguiente, si el siguiente suena.'
    },
    en: {
      len: 'How many of the sixteen steps go into the loop.',
      paso: 'The note value each step lasts, from four bars to a thirty-second.',
      dir: 'How the steps are walked: FORWARD, REVERSE, ALTERNATE (there and back) or RANDOM.',
      root: 'The note all the steps start from.',
      oct: 'Moves the whole sequence up or down by octaves.',
      scl: 'CHROMATIC, the notes as they are; PROJECT SCALE, each one to the nearest note of the scale.',
      gate: 'How long each note that does not slide sounds, as a part of its step.',
      vel: 'The velocity of unaccented notes, from 1 to 99.',
      velA: 'The velocity of accented ones, from 100 to 127: what 3O3 takes as an accent.',
      grv: 'STRAIGHT, the steps on time; TO GROOVE, moved by the project groove.',
      n1: 'The step\'s note, in semitones above the root, from 0 to 12. The note that sounds is shown below.',
      o1: 'The step\'s octave, from −2 to +2. A click raises it, ⇧ + click lowers it.',
      g1: 'REST, NOTE or TIE: a tie lengthens the note before without striking again.',
      a1: 'The step plays with the accent velocity.',
      s1: 'This step\'s note slides into the next one\'s, if the next one sounds.'
    },
    ca: {
      len: 'Quants dels setze passos entren a la volta.',
      paso: 'La figura que dura cada pas, de quatre compassos a la fusa.',
      dir: 'Com es recorren els passos: ENDAVANT, ENRERE, ALTERNA (anada i tornada) o A L\'ATZAR.',
      root: 'La nota de la qual parteixen tots els passos.',
      oct: 'Puja o baixa la seqüència sencera d\'octava en octava.',
      scl: 'CROMÀTICA, les notes tal qual; ESCALA DEL PROJECTE, cadascuna a la més propera de l\'escala.',
      gate: 'El que sona cada nota que no llisca, en part del seu pas.',
      vel: 'La velocitat de les notes sense accent, d\'1 a 99.',
      velA: 'La velocitat de les accentuades, de 100 a 127: la que 3O3 entén com a accent.',
      grv: 'RECTE, els passos a temps; AL GROOVE, moguts amb el groove del projecte.',
      n1: 'La nota del pas, en semitons sobre l\'arrel, de 0 a 12. A sota es llegeix la que sona.',
      o1: 'L\'octava del pas, de −2 a +2. Un clic puja, ⇧ + clic baixa.',
      g1: 'SILENCI, NOTA o LLIGAT: un lligat allarga la nota d\'abans sense tornar a atacar.',
      a1: 'El pas sona amb la velocitat d\'accent.',
      s1: 'La nota d\'aquest pas llisca fins a la del següent, si el següent sona.'
    }
  };
  return Object.assign({}, en303 ? T3[lg] : {}, SQ[lg]);
}

})(); // ── fin de los nombres propios
