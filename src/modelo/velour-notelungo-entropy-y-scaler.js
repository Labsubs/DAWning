/* ============================================================================
   VELOUR, NOTELUNGO, ENTROPY Y SCALER · las utilidades de notas
   Cuatro dispositivos MIDI de utilidad (8-nov-2026), cada uno sobre UNA
   propiedad de la nota —la velocidad, la duración, la altura al azar, la
   altura contra una escala— y sin tocar el resto. Como todo dispositivo MIDI
   son funciones PURAS de la nota y su posición: sin estado, sin nodo, así que
   el clip, el bucle, el teclado en vivo y la exportación dan lo mismo.

   Lo que se sortea (el Azar de Velour y todo Entropy) sale de `tmHash` sobre
   la POSICIÓN de la nota —su pulso a 1/960 y su altura— y la Semilla, nunca de
   `Math.random()`: la misma zona suena igual cada vez y lo exportado es lo que
   se oye. Un clip que se repite en bucle sortea de nuevo en cada vuelta, porque
   sus notas caen en otro pulso de la canción. Es la misma razón por la que el
   ALEATORIO de ARPeg lleva semilla.

   El valor de fábrica de los cuatro es el NEUTRO: insertar uno y no tocar nada
   no cambia el sonido. Scaler arranca en Cromática —los doce semitonos dentro,
   nada que corregir— y no en una escala bonita (ver «Un valor de fábrica no es
   un dato: decide por el usuario», en convenciones).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { velourVel, scalerNota, ncoFig, ncoCola, ncoNotas });
Object.defineProperties(globalThis, { NLG_FIG: { get: () => NLG_FIG, enumerable: true, configurable: true }, NLG_ROT: { get: () => NLG_ROT, enumerable: true, configurable: true }, SCL_ESC: { get: () => SCL_ESC, enumerable: true, configurable: true }, NCO_FIG: { get: () => NCO_FIG, enumerable: true, configurable: true }, NCO_ROT: { get: () => NCO_ROT, enumerable: true, configurable: true }, NCO_TOPE: { get: () => NCO_TOPE, enumerable: true, configurable: true }, MIDIFX: { get: () => MIDIFX, enumerable: true, configurable: true } });
/* <<MIDI_UTIL>> */
/* La clave de sorteo de una nota. `| 0`: `tmHash` mezcla enteros de 32 bits. */
function utilClave(n) { return (Math.round(n.abs * 960) * 131 + n.p) | 0; }

/* VELOUR · la velocidad, por este orden: FIJA (o la de la nota) → EMPUJE
   (curva) → DINÁMICA (comprimir o expandir) → RANGO (reescalar) → AZAR.
   Se trabaja en 0…1 sobre el recorrido útil de 1 a 127. El exponente del
   Empuje es siempre positivo —2^(−e/50)—, así que la curva nunca se divide
   por cero con la velocidad 1. Con todo en su sitio sale la misma velocidad:
   `lo + x·(hi − lo)` con 1 y 127 es la identidad. */
function velourVel(q, n) {
  const fija = Math.round(q.fija);
  const v = fija > 0 ? fija : n.v;
  let x = clamp((v - 1) / 126, 0, 1);
  if (q.drive) x = Math.pow(x, Math.pow(2, -q.drive / 50));
  if (q.din) x = clamp(0.5 + (x - 0.5) * (1 - q.din / 100 * 0.9), 0, 1);
  const lo = Math.min(q.piso, q.techo), hi = Math.max(q.piso, q.techo);
  let y = lo + x * (hi - lo);
  if (q.azar > 0) y += (tmHash(utilClave(n), q.seed | 0) * 2 - 1) * q.azar * 0.635;
  return clamp(Math.round(y), 1, 127);
}
function velourToca(q) {
  return Math.round(q.fija) > 0 || q.drive || q.din || q.piso > 1 || q.techo < 127 || q.azar > 0;
}

/* NOTELUNGO · la duración. LONGITUD (una figura, en pulsos; 0 = la de la
   nota), luego GATE (multiplica) y luego AÑADIR (treintaidosavos de pulso).
   Una tecla que sigue pulsada llega con `viva` y una duración de cientos de
   miles de pulsos («hasta que se suelte», `VIVO_ABIERTA`): sin figura NO se
   toca —Gate sobre un millón de pulsos la convertiría en una nota con final
   y la tecla se quedaría sonando—; con figura, la tecla pasa a durar esa
   figura, que es lo que se pide. */
const NLG_FIG = [0, 0.125, 1 / 6, 0.25, 1 / 3, 0.5, 1, 2, 4];
const NLG_ROT = ['ORIGINAL', '1/32', '1/16T', '1/16', '1/8T', '1/8', '1/4', '1/2', '1/1'];
const NLG_MIN = 0.02;        // pulsos: el motor ya pone 20 ms de suelo al note-off
const NLG_LIBRE = 1e5;       // pulsos: lo que es una tecla abierta (VIVO_ABIERTA es 1e6)
function nlgToca(q) { return Math.round(q.lon) > 0 || Math.abs(q.gate - 100) > 1e-9 || Math.round(q.suma) !== 0; }
function nlgNota(q, n) {
  const fig = NLG_FIG[clamp(Math.round(q.lon), 0, NLG_FIG.length - 1)] || 0;
  if (!fig && n.viva != null && n.l >= NLG_LIBRE) return n;
  const l = Math.max(NLG_MIN, (fig || n.l) * q.gate / 100 + Math.round(q.suma) * 0.125);
  return Object.assign({}, n, { l });
}

/* ENTROPY · una nota puede perderse (OMITIR) o cambiar de altura
   (PROBABILIDAD, hasta RANGO semitonos, SENTIDO) y, si se pide, caer en la
   escala del proyecto. Cada decisión tiene su propia tirada —`semilla`,
   `+1000`, `+2000`, `+3000`— para que una no arrastre a la otra. */
function entropyNota(q, n, P) {
  const s = q.seed | 0, k = utilClave(n);
  if (q.omite > 0 && tmHash(k, s) * 100 < q.omite) return null;
  if (q.prob > 0 && tmHash(k, s + 1000) * 100 < q.prob) {
    const m = 1 + Math.floor(tmHash(k, s + 2000) * Math.max(1, Math.round(q.rango)));
    const sg = q.signo < 0.5 ? 1 : q.signo < 1.5 ? -1 : (tmHash(k, s + 3000) < 0.5 ? -1 : 1);
    let p = n.p + sg * m;
    if (q.escala > 0.5 && P && P.key) p = snapToKey(p, P.key.scale, P.key.root);
    if (p >= 0 && p <= 127 && p !== n.p) return Object.assign({}, n, { p });
  }
  return n;
}

/* SCALER · encajar en una escala. La lista de escalas es SUYA y de orden
   fijo —el índice se guarda en el proyecto—: que `SCALES` gane una entrada
   no la mueve. Para cada nota se hace la lista de los grados de la escala
   en nueve octavas alrededor de ella (ordenada de por sí: los pasos crecen
   dentro de la octava y la siguiente empieza por encima); la nota o es uno
   de ellos o cae entre dos, y GRADOS se mueve por esa lista, que es lo que
   hace de la transposición una diatónica. A diferencia de `snapToKey`, el
   hueco de arriba de la última nota de la escala es la tónica de la octava
   siguiente, no la de ésta. */
const SCL_ESC = ['Mayor', 'Menor natural', 'Menor armónica', 'Dórico', 'Frigio', 'Frigio dominante',
  'Lidio', 'Mixolidio', 'Locrio', 'Pentatónica menor', 'Blues', 'Cromática'];
function scalerPasos(q, P) {
  let nom, ton;
  if (q.seguir > 0.5 && P && P.key) { nom = P.key.scale; ton = P.key.root; }
  else { nom = SCL_ESC[clamp(Math.round(q.esc), 0, SCL_ESC.length - 1)]; ton = Math.round(q.ton); }
  return { pasos: SCALES[nom] || SCALES['Cromática'], ton: ((ton % 12) + 12) % 12 };
}
function scalerNota(q, p, P) {
  const { pasos, ton } = scalerPasos(q, P);
  const oct = Math.floor((p - ton) / 12);
  const cand = [];
  for (let o = oct - 4; o <= oct + 4; o++) for (const x of pasos) cand.push(ton + o * 12 + x);
  let i = cand.indexOf(p);
  if (i < 0) {
    if (q.fuera > 0.5) return null;                       // ELIMINAR
    const arriba = cand.findIndex(c => c > p), abajo = arriba - 1, modo = Math.round(q.red);
    i = modo === 1 ? abajo : modo === 2 ? arriba : (p - cand[abajo] <= cand[arriba] - p ? abajo : arriba);
  }
  const r = cand[i + Math.round(q.gr)];
  return r >= 0 && r <= 127 ? r : null;
}
function scalerToca(q) { return q.seguir > 0.5 || Math.round(q.esc) !== 11 || Math.round(q.gr) !== 0; }
/* <</MIDI_UTIL>> */


/* ============================================================================
   NOTECHO · el eco de notas
   Pedido por Lord Labsubs el 8-dic-2026, de la lista de ideas de Bitwig (allí,
   Note Echo), con este nombre. Repite cada nota que le llega a una figura del
   tempo, ECOS veces, con la velocidad cayendo por la REALIMENTACIÓN y, si se
   pide, subiendo o bajando GRADOS de la escala del proyecto en cada eco.

   Como todo dispositivo MIDI es una función PURA de las notas y su posición:
   el eco sale de la nota misma, no de un estado que recuerde lo que sonó, así
   que el clip, el bucle, el teclado y la exportación dan lo mismo. Lo que eso
   cuesta es que el motor tiene que entregarle también las notas que EMPEZARON
   ANTES del tramo y cuyos ecos caen dentro: `ncoCola` dice cuántos pulsos hay
   que mirar hacia atrás, y la suman `arpMirada` (los clips y las ramas de una
   Cadena) y el teclado (`vivoPaso`, que no olvida una tecla soltada mientras
   le queden ecos por sonar).

   La DURACIÓN de cada eco es la de su nota, con un tope del 95 % de la figura:
   un eco más largo que el hueco hasta el siguiente pisaría su misma tecla, y
   dos notas idénticas a la vez no suenan más: son un note-off que llega antes
   de tiempo (lo mismo que evita Chordie). Por eso, con GRADOS a 0 la nota
   ORIGINAL lleva ese tope también —sin él, una redonda con ecos a corcheas la
   cortaría el note-off del primer eco—, y una tecla mantenida (`viva`, que dura
   «hasta que se suelte») pasa a durar esa figura, como con una Longitud de
   NoteLungo. Con GRADOS distinto de 0 cada eco cae en otra tecla y la original
   se queda como llega.

   Los GRADOS son de la escala del proyecto, con `prTransEscala`, la misma de
   los transformadores del editor MIDI: una nota fuera de la escala conserva
   su alteración y, con Cromática, un grado es un semitono. Un eco que se
   saldría de las 128 notas no suena; el resto sí.
   ========================================================================== */
/* <<NOTECHO>> */
const NCO_FIG = [0.125, 1 / 6, 0.25, 1 / 3, 0.375, 0.5, 2 / 3, 0.75, 1, 1.5, 2, 4];   // en pulsos
const NCO_ROT = ['1/32', '1/16T', '1/16', '1/8T', '1/16.', '1/8', '1/4T', '1/8.', '1/4', '1/4.', '1/2', '1/1'];
const NCO_TOPE = 0.95;       // lo más que dura un eco, en fracción de la figura
function ncoFig(q) { return NCO_FIG[clamp(Math.round(q.tiempo), 0, NCO_FIG.length - 1)]; }
/* Lo más que puede caer el último eco detrás de su nota, en pulsos, sumando
   los Notecho que haya en la cadena (uno detrás de otro, los ecos de los ecos
   llegan hasta la suma). 0 sin ninguno. */
function ncoCola(fx) {
  let m = 0;
  (fx || []).forEach(d => { if (d && d.type === 'notecho' && d.on !== false) m += ncoFig(d.params) * Math.max(0, Math.round(d.params.rep)); });
  return m;
}
function ncoNotas(q, notes, P) {
  const T = ncoFig(q), rep = Math.round(q.rep), fb = clamp(q.fb, 0, 100) / 100, gr = Math.round(q.gr);
  const tope = T * NCO_TOPE, ES = gr ? prTransEscala(P && P.key) : null;
  const out = [];
  notes.forEach(n => {
    if (!(q.seco > 0.5)) out.push(gr || n.l <= tope ? n : Object.assign({}, n, { l: tope }));
    const g = ES ? ES.grado(n.p) : null;
    for (let k = 1; k <= rep; k++) {
      const v = Math.round(n.v * Math.pow(fb, k));
      if (v < 1) break;                                    // los que siguen, más flojos todavía
      const p = ES ? ES.altura(g.d + k * gr, g.r) : n.p;
      if (p < 0 || p > 127) continue;
      const e = Object.assign({}, n, { abs: n.abs + k * T, p, v, l: Math.min(n.l, tope) });
      delete e.viva;                                       // un eco tiene final: no espera a la tecla
      out.push(e);
    }
  });
  return out.sort((x, y) => x.abs - y.abs);
}
/* <</NOTECHO>> */


const MIDIFX = {
  pitch: {
    resumen: 'Transpone las notas',
    resumenEn: 'Transposes the notes',
    n: 'Pitchie', cat: 'util',
    p: [{ k: 'st', n: 'Semitonos', min: -36, max: 36, d: 0, step: 1, u: ' st' },
    { k: 'fold', n: 'Plegar', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'AL RANGO'] }],
    fn(d, notes) {
      const st = Math.round(d.params.st);
      return notes.map(n => {
        let p = n.p + st;
        if (d.params.fold > 0.5) { while (p > 127) p -= 12; while (p < 0) p += 12; }
        return p < 0 || p > 127 ? null : Object.assign({}, n, { p });
      }).filter(Boolean);
    }
  },
  /* <<MIDI_UTIL_FICHAS>> */
  /* ==========================================================================
     VELOUR · la velocidad de las notas. Las cuentas, arriba (`velourVel`).
     ========================================================================== */
  velour: {
    resumen: 'Controla la velocidad de las notas',
    resumenEn: 'Controls the velocity of the notes',
    n: 'Velour', cat: 'util',
    layout: [
      { t: 'CURVA', cols: [['fija'], ['drive', 'din']] },
      { t: 'RANGO', cols: [['piso', 'techo']] },
      { t: 'AZAR', cols: [['azar', 'seed']] }
    ],
    p: [
      { k: 'fija', n: 'Fija', min: 0, max: 127, d: 0, step: 1, off: 0.5, sec: 'CURVA' },
      { k: 'drive', n: 'Empuje', min: -100, max: 100, d: 0, step: 1, u: ' %', sec: 'CURVA' },
      { k: 'din', n: 'Dinámica', min: -100, max: 100, d: 0, step: 1, u: ' %', sec: 'CURVA' },
      { k: 'piso', n: 'Mínima', min: 1, max: 127, d: 1, step: 1, sec: 'RANGO' },
      { k: 'techo', n: 'Máxima', min: 1, max: 127, d: 127, step: 1, sec: 'RANGO' },
      { k: 'azar', n: 'Azar', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'AZAR' },
      { k: 'seed', n: 'Semilla', min: 1, max: 999, d: 1, step: 1, sec: 'AZAR' }],
    fn(d, notes) {
      const q = d.params;
      if (!velourToca(q)) return notes;
      return notes.map(n => Object.assign({}, n, { v: velourVel(q, n) }));
    }
  },
  /* ==========================================================================
     NOTELUNGO · la duración de las notas. Las cuentas, arriba (`nlgNota`).
     ========================================================================== */
  notelungo: {
    resumen: 'Cambia la duración de las notas',
    resumenEn: 'Changes the length of the notes',
    n: 'NoteLungo', cat: 'util',
    layout: [
      { t: 'LONGITUD', selBarra: 1, elige: { k: 'lon', opts: () => NLG_ROT.map((n, i) => [i, n]) }, cols: [['gate', 'suma']] }
    ],
    p: [
      { k: 'lon', n: 'Longitud', min: 0, max: 8, d: 0, step: 1, sw: NLG_ROT, sec: 'LONGITUD' },
      { k: 'gate', n: 'Gate', min: 5, max: 400, d: 100, step: 1, u: ' %', sec: 'LONGITUD' },
      { k: 'suma', n: 'Añadir', min: -16, max: 16, d: 0, step: 1, u: ' /32', sec: 'LONGITUD' }],
    fn(d, notes) {
      const q = d.params;
      if (!nlgToca(q)) return notes;
      return notes.map(n => nlgNota(q, n));
    }
  },
  /* ==========================================================================
     ENTROPY · altura y presencia al azar. Las cuentas, arriba (`entropyNota`).
     ========================================================================== */
  entropy: {
    resumen: 'Cambia o descarta notas al azar',
    resumenEn: 'Randomly changes or drops notes',
    n: 'Entropy', cat: 'util',
    layout: [
      { t: 'ALTURA', sw: ['signo', 'escala'], cols: [['prob', 'rango']] },
      { t: 'SORTEO', cols: [['omite', 'seed']] }
    ],
    p: [
      { k: 'prob', n: 'Probabilidad', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'ALTURA' },
      { k: 'rango', n: 'Rango', min: 1, max: 24, d: 12, step: 1, u: ' st', sec: 'ALTURA' },
      { k: 'signo', n: 'Sentido', min: 0, max: 2, d: 2, step: 1, sw: ['SUBE', 'BAJA', 'AMBOS'], sec: 'ALTURA' },
      { k: 'escala', n: 'Escala', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'ESCALA DEL PROYECTO'], sec: 'ALTURA' },
      { k: 'omite', n: 'Omitir', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'SORTEO' },
      { k: 'seed', n: 'Semilla', min: 1, max: 999, d: 1, step: 1, sec: 'SORTEO' }],
    fn(d, notes, a, b, P) {
      const q = d.params;
      if (!(q.prob > 0) && !(q.omite > 0)) return notes;
      return notes.map(n => entropyNota(q, n, P)).filter(Boolean);
    }
  },
  /* ==========================================================================
     SCALER · las notas, encajadas en una escala. Las cuentas, arriba
     (`scalerNota`). Con ORIGEN en DEL PROYECTO ESCALA y TÓNICA no hacen
     nada, así que no se enseñan: la forma del panel cambia y el conmutador
     repinta la cadena desde su `hook`.
     ========================================================================== */
  scaler: {
    resumen: 'Encaja las notas en una escala',
    resumenEn: 'Fits the notes into a scale',
    n: 'Scaler', cat: 'util',
    layout: dev => [
      (+dev.params.seguir > 0.5)
        ? { t: 'ESCALA', sw: ['seguir'], selBarra: 1 }
        : { t: 'ESCALA', sw: ['seguir'], selBarra: 1, elige: { k: 'esc', opts: () => SCL_ESC.map((n, i) => [i, n]) }, cols: [['ton']] },
      { t: 'AJUSTE', sw: ['red', 'fuera'], cols: [['gr']] }
    ],
    p: [
      { k: 'seguir', n: 'Origen', min: 0, max: 1, d: 0, step: 1, sw: ['PROPIA', 'DEL PROYECTO'], sec: 'ESCALA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'esc', n: 'Escala', min: 0, max: 11, d: 11, step: 1, sw: SCL_ESC, sec: 'ESCALA' },
      { k: 'ton', n: 'Tónica', min: 0, max: 11, d: 0, step: 1, sec: 'ESCALA', format: v => NOTE_NAMES[Math.round(v) % 12] },
      { k: 'red', n: 'Redondeo', min: 0, max: 2, d: 0, step: 1, sw: ['CERCANA', 'ABAJO', 'ARRIBA'], sec: 'AJUSTE' },
      { k: 'fuera', n: 'Fuera de escala', min: 0, max: 1, d: 0, step: 1, sw: ['AJUSTAR', 'ELIMINAR'], sec: 'AJUSTE' },
      { k: 'gr', n: 'Grados', min: -14, max: 14, d: 0, step: 1, sec: 'AJUSTE' }],
    fn(d, notes, a, b, P) {
      const q = d.params;
      if (!scalerToca(q)) return notes;
      const out = [];
      notes.forEach(n => {
        const p = scalerNota(q, n.p, P);
        if (p == null) return;
        out.push(p === n.p ? n : Object.assign({}, n, { p }));
      });
      return out;
    }
  },
  /* <</MIDI_UTIL_FICHAS>> */
  /* <<NOTECHO_FICHA>> */
  /* ==========================================================================
     NOTECHO · el eco de notas. Las cuentas, arriba (`ncoNotas`). No es neutro
     de fábrica, como ARPeg o Chordie: insertarlo es pedir ecos, y salen tres a
     corcheas que se apagan.
     ========================================================================== */
  notecho: {
    resumen: 'Repite cada nota en ecos a tempo',
    resumenEn: 'Repeats each note in tempo-synced echoes',
    n: 'Notecho', cat: 'util',
    layout: [
      { t: 'TIEMPO', selBarra: 1, elige: { k: 'tiempo', opts: () => NCO_ROT.map((n, i) => [i, n]) }, cols: [['rep', 'fb']] },
      { t: 'ALTURA', cols: [['gr']] },
      { t: 'ORIGINAL', sw: ['seco'] }
    ],
    p: [
      { k: 'tiempo', n: 'Tiempo', min: 0, max: 11, d: 5, step: 1, sw: NCO_ROT, sec: 'TIEMPO' },
      { k: 'rep', n: 'Ecos', min: 1, max: 16, d: 3, step: 1, sec: 'TIEMPO' },
      { k: 'fb', n: 'Realimentación', min: 0, max: 100, d: 60, step: 1, u: ' %', sec: 'TIEMPO' },
      { k: 'gr', n: 'Grados', min: -7, max: 7, d: 0, step: 1, sec: 'ALTURA' },
      { k: 'seco', n: 'Original', min: 0, max: 1, d: 0, step: 1, sw: ['SUENA', 'CALLA'], sec: 'ORIGINAL' }],
    fn(d, notes, a, b, P) { return ncoNotas(d.params, notes, P); }
  },
  /* <</NOTECHO_FICHA>> */
  /* PdMIDI: un parche de Pure Data como efecto MIDI (ver PDMIDI). */
  pdmidi: pdFichaMidi(),
  arpeg: {
    resumen: 'Arpegiador',
    resumenEn: 'Arpeggiator',
    n: 'ARPeg', cat: 'seq',
    p: [
      { k: 'mode', n: 'Modo', min: 0, max: 5, d: 0, step: 1, sw: ['ARRIBA', 'ABAJO', 'ARRIBA-ABAJO', 'ABAJO-ARRIBA', 'ALEATORIO', 'ACORDE'] },
      { k: 'rate', n: 'Paso', min: 0, max: 5, d: 3, step: 1, sw: ['1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'] },
      { k: 'oct', n: 'Octavas', min: 1, max: 4, d: 1, step: 1 },
      { k: 'gate', n: 'Gate', min: 0.05, max: 2, d: 0.6 },
      { k: 'vel', n: 'Velocidad', min: 10, max: 150, d: 100, u: ' %' },
      { k: 'hold', n: 'Hold', min: 0, max: 1, d: 0, step: 1, sw: ['SIN HOLD', 'HOLD'] },
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'] },
      { k: 'seed', n: 'Semilla', min: 1, max: 999, d: 1, step: 1 }],
    fn(d, notes, a, b, P) {
      const RATE = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
      const st = RATE[Math.round(d.params.rate)] || 0.25;
      const mode = Math.round(d.params.mode), oct = Math.round(d.params.oct);
      const out = [];
      /* El arpegiador no tenía swing de ninguna clase: o seguía al groove del
         proyecto, o iba recto. Lee el acorde en el paso RECTO y lo suelta
         tarde, que es el orden correcto: lo que se retrasa es la pulsación,
         no la lectura de qué está sonando. */
      const grv = d.params.grv > 0.5;
      const mg = grv ? grooveMax(P) : 0;
      const first = Math.ceil((a - mg) / st - 1e-9), last = Math.floor((b - 1e-9) / st);
      const hold = d.params.hold > 0.5;
      if (!notes.length) return out;
      /* Las notas por orden de pulsación, y a cada una el principio de su
         RACIMO (`cini`): el acorde al que pertenece. `maxL` es lo que más dura
         una nota, y dice hasta dónde hay que mirar atrás para ver lo que suena. */
      const ord = notes.slice().sort((x, y) => x.abs - y.abs);
      const N = ord.length, cini = new Array(N);
      let maxL = 0, ci = -Infinity;
      for (let i = 0; i < N; i++) {
        if (ord[i].abs - ci > ARP_RACIMO + 1e-9) ci = ord[i].abs;
        cini[i] = ci;
        if (ord[i].l > maxL) maxL = ord[i].l;
      }
      // cuántas notas han empezado a más tardar en x: ord[0..n)
      const hasta = x => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (ord[m].abs <= x) lo = m + 1; else hi = m; } return lo; };
      for (let k = first; k <= last; k++) {
        const t = k * st;
        const tg = grv ? grooveAplicar(P, t) : t;
        if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
        const hi = hasta(t + 1e-9);
        if (!hi) continue;
        const lo = hasta(t - maxL - 1e-9);          // las de antes de aquí ya acabaron
        const suena = i => ord[i].abs + ord[i].l > t + 1e-9;
        const sel = [];
        for (let i = lo; i < hi; i++) if (suena(i)) sel.push(i);
        /* HOLD: además de lo que suena, el último acorde ENTERO —también las
           notas que se soltaron antes que las demás—, hasta que llegue otro.
           Antes sólo entraba si no sonaba nada, y retenía lo que empezaba en el
           mismo instante que la última nota: con duraciones distintas el
           acorde se encogía y volvía a crecer, y con inicios escalonados se
           quedaba en una sola nota. */
        if (hold) {
          for (let i = hi - 1; i >= 0 && cini[i] === cini[hi - 1]; i--) if (i < lo || !suena(i)) sel.push(i);
        }
        if (!sel.length) continue;
        let ini = Infinity, fuerte = 0;
        const alturas = new Set();
        sel.forEach(i => { if (cini[i] < ini) ini = cini[i]; if (ord[i].v > fuerte) fuerte = ord[i].v; alturas.add(ord[i].p); });
        const pitches = [...alturas].sort((x, y) => x - y);
        const pool = [];
        /* La nota 127 es el techo del MIDI: una octava que lo pasa no es una
           nota aguda, es una frecuencia por encima de Nyquist. */
        for (let o = 0; o < oct; o++) pitches.forEach(pp => { if (pp + 12 * o <= 127) pool.push(pp + 12 * o); });
        const L = pool.length;
        if (!L) continue;
        const vel = Math.round(clamp(fuerte * d.params.vel / 100, 1, 127));
        const len = st * d.params.gate;
        if (mode === 5) { pool.forEach(pp => out.push({ abs: tg, p: pp, l: len, v: vel })); continue; }
        /* El recorrido cuenta los pasos desde el primero del acorde —el paso de
           la rejilla en que empieza su racimo—, no desde el pulso 0: contado
           desde el 0, con tríadas a 1/16 el mismo acorde empezaba por una nota
           distinta cada vez, porque 16 no es múltiplo de 3. Sigue siendo una
           función de la posición y del acorde, sin estado: el bucle, el salto
           del cursor y la exportación dan lo mismo. */
        const j = Math.max(0, k - Math.ceil((ini - 1e-9) / st));
        let idx;
        if (mode === 0) idx = j % L;
        else if (mode === 1) idx = L - 1 - (j % L);
        else if (mode === 2 || mode === 3) {
          const m = Math.max(1, 2 * L - 2), jj = j % m;
          idx = jj < L ? jj : m - jj;
          if (mode === 3) idx = L - 1 - idx;
        } else {
          /* `tmHash` y no `tmRandom(k * 7919 + semilla)()`: la primera salida de
             un LCG sembrado con una función lineal de k es una progresión
             aritmética mod 1 —aquí +0,069 por paso—, o sea una escalera lenta
             con cada nota repetida cinco veces. Es lo que `tmHash` resuelve. */
          idx = Math.floor(tmHash(k, d.params.seed | 0) * L) % L;
        }
        out.push({ abs: tg, p: pool[idx], l: len, v: vel });
      }
      return out;                                   // el arpegio sustituye la entrada
    }
  },
  /* ==========================================================================
     CHORD · seis voces, seis desplazamientos
     El planteamiento de Ableton, y es mejor que una tabla de acordes: en vez de
     elegir «MAYOR» de una lista cerrada, se escriben los intervalos. Con eso
     salen los acordes de la lista y tambien los que no estaban —un cluster, una
     quinta con la novena arriba, dos octavas y una septima—, y ademas se puede
     automatizar cada voz por separado, que con un selector de tipo no se puede.

     Un desplazamiento de 0 deja la voz EN SILENCIO, no al unisono. La nota que
     has tocado ya suena siempre; duplicarla en su misma altura no engorda nada
     y en cambio adelanta su note-off. Asi 0 significa «esta voz no la uso», que
     es lo que se quiere decir al dejar un mando a cero.

     Con los seis a cero el efecto es transparente, como manda la regla de la
     casa: insertar algo y no tocar nada no cambia el sonido.
     ========================================================================== */
  chord: {
    resumen: 'Convierte cada nota en un acorde',
    resumenEn: 'Turns each note into a chord',
    n: 'Chordie', cat: 'util',
    p: [
      { k: 's1', n: 'Voz 1', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v1', n: 'Vel. 1', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's2', n: 'Voz 2', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v2', n: 'Vel. 2', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's3', n: 'Voz 3', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v3', n: 'Vel. 3', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's4', n: 'Voz 4', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v4', n: 'Vel. 4', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's5', n: 'Voz 5', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v5', n: 'Vel. 5', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's6', n: 'Voz 6', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v6', n: 'Vel. 6', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      /* Siete y ocho entran el 15-sep-2026: con la velocidad en caja numérica
         debajo de su semitono caben dos voces por columna, y en el mismo ancho
         que ocupaban seis en fila caben ocho. Un proyecto anterior no las trae
         y `completarParams` las pone a su valor de fábrica —desplazamiento 0,
         o sea voz en silencio—, así que abre sonando igual que se guardó. */
      { k: 's7', n: 'Voz 7', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v7', n: 'Vel. 7', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 's8', n: 'Voz 8', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'VOCES' },
      { k: 'v8', n: 'Vel. 8', min: 0, max: 200, d: 100, step: 1, u: ' %', sec: 'VOCES' },
      { k: 'scl', n: 'Ajustar', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'ESCALA DEL PROYECTO'], sec: 'ESCALA' }],
    fn(d, notes, a, b, P) {
      const p = d.params;
      const aEscala = p.scl > 0.5;
      const out = [];
      notes.forEach(n => {
        out.push(Object.assign({}, n));
        /* Dos voces pueden acabar en la misma altura —+12 y +11 ajustado a la
           escala, por ejemplo—, y dos notas identicas a la vez no son un acorde
           mas gordo: son un note-off que llega antes de tiempo. */
        const vistos = new Set([n.p]);
        for (let i = 1; i <= 8; i++) {
          const st = Math.round(p['s' + i]);
          if (!st) continue;                       // 0 = voz en silencio
          let alt = n.p + st;
          if (aEscala) alt = snapToKey(alt, P.key.scale, P.key.root);
          if (alt < 0 || alt > 127 || vistos.has(alt)) continue;
          vistos.add(alt);
          const v = clamp(Math.round(n.v * p['v' + i] / 100), 1, 127);
          out.push(Object.assign({}, n, { p: alt, v }));
        }
      });
      return out;
    }
  },
  monitor: {
    resumen: 'Enseña los mensajes MIDI que pasan',
    resumenEn: 'Shows the MIDI messages passing through',
    n: 'MIDI Scout', custom: 1, cat: 'util',
    /* Pasa la señal intacta: sólo mira. Registra lo que entra desde el clip
       —notas del arreglo, ya con lo que hayan hecho los efectos anteriores de
       la cadena— y lo que llega del exterior por el puerto MIDI, que hasta
       ahora se descartaba entero salvo las notas. */
    p: [
      { k: 'notas', n: 'Notas', min: 0, max: 1, d: 1, step: 1, sw: ['NO', 'SÍ'], h: 'Note on y note off, con su velocidad.' },
      { k: 'cc', n: 'Control', min: 0, max: 1, d: 1, step: 1, sw: ['NO', 'SÍ'], h: 'Cambios de control (CC): modulación, pedal, expresión…' },
      { k: 'at', n: 'Presión', min: 0, max: 1, d: 1, step: 1, sw: ['NO', 'SÍ'], h: 'Aftertouch de canal y por nota.' },
      { k: 'bend', n: 'Bend', min: 0, max: 1, d: 1, step: 1, sw: ['NO', 'SÍ'], h: 'Rueda de tono, con su valor de 14 bits.' },
      { k: 'otros', n: 'Otros', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'SÍ'], h: 'Programa, reloj, transporte y sistema. Apagado por defecto porque el reloj llega 24 veces por negra.' },
      { k: 'canal', n: 'Canal', min: 0, max: 16, d: 0, step: 1, h: 'Filtra por canal MIDI. En 0 pasan todos.' },
      { k: 'pausa', n: 'Pausa', min: 0, max: 1, d: 0, step: 1, sw: ['CORRIENDO', 'EN PAUSA'], h: 'Congela la lista para poder leerla sin que siga corriendo.' }],
    fn(d, notes, a, b) {
      monDeClip(d, notes, a, b);
      return notes;                               // no toca nada
    }
  },
  turing: {
    resumen: 'Secuenciador generativo inspirado en la Turing Machine',
    resumenEn: 'Generative sequencer inspired by the Turing Machine',
    n: 'TuringStep', gen: 1, cat: 'seq',
    p: [
      { k: 'len', n: 'Pasos', min: 2, max: 16, d: 8, step: 1 },
      { k: 'prob', n: 'Mutación', min: 0, max: 1, d: 0.15 },
      {
        k: 'lock', n: 'Bloqueo', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'BLOQUEADO'],
        h: 'Congela las últimas N notas generadas —N = Pasos— y las repite en bucle. Cambiar Pasos recorta o alarga ese bucle.',
        /* Al activarlo se captura el registro tal como está AHORA, N pasos atrás.
           Antes el bloqueo se limitaba a poner la mutación a cero y volver a
           simular desde el paso 0: eso no congela nada, tira toda la historia de
           mutaciones que el usuario venía oyendo y la melodía pega un salto. */
        hook(dev) {
          if (dev.params.lock > 0.5) {
            const RATE = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
            const st = RATE[Math.round(dev.params.rate)] || 0.25;
            const kAhora = Math.floor((E && E.playing ? E.position() : 0) / st + 1e-9);
            const n = clamp(Math.round(dev.params.len), 2, 16);
            dev.lockStep = Math.max(0, kAhora - n + 1);
            dev.lockSeed = dev.params.seed | 0;
            dev.lockSeq = tmSnapshot(dev.lockSeed, dev.params.len, dev.params.prob, dev.lockStep);
          } else { delete dev.lockSeq; delete dev.lockStep; delete dev.lockSeed; }
        }
      },
      { k: 'rate', n: 'Paso', min: 0, max: 5, d: 3, step: 1, sw: ['1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'] },
      { k: 'root', n: 'Raíz', min: 24, max: 84, d: 48, step: 1 },
      { k: 'range', n: 'Rango', min: 1, max: 4, d: 2, step: 1, u: ' oct' },
      { k: 'scl', n: 'Escala', min: 0, max: 1, d: 1, step: 1, sw: ['CROMÁTICA', 'ESCALA DEL PROYECTO'] },
      { k: 'dens', n: 'Densidad', min: 0, max: 1, d: 0.75 },
      { k: 'gate', n: 'Gate', min: 0.05, max: 2, d: 0.7 },
      { k: 'vel', n: 'Velocidad', min: 1, max: 127, d: 100, step: 1 },
      { k: 'vrnd', n: 'Vel. azar', min: 0, max: 1, d: 0.2 },
      /* La Semilla, DELANTE de Groove. El panel genérico fluye en columnas de
         tres, y con trece controles el último se quedaba solo en una columna
         para él —a 134 px de la anterior, porque la celda de Groove es ancha—.
         Aquí cae en la columna de Velocidad, que es de lo que habla. */
      { k: 'seed', n: 'Semilla', min: 1, max: 999, d: 7, step: 1 },
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'] }],
    /* Volcar a clip, como los euclídeos de Drammar. La máquina es un generador
       que sólo existe mientras suena: si te gusta lo que está haciendo, esto lo
       congela en notas de verdad que ya se pueden editar, cuantizar o
       transponer. Se vuelca lo que suena AHORA —desde el cabezal— y no desde el
       principio del proyecto, porque con la mutación puesta la secuencia cambia
       en cada vuelta y lo que se quiere guardar es lo que se está oyendo.
       Se genera llamando a la MISMA `fn` que usa el planificador: no hay una
       segunda implementación que se pueda quedar atrás. */
    /* Va al lado del conmutador de Groove, que es donde cabe y donde los dos
       gestos del ritmo quedan juntos — pero NO bajo su rótulo: el rótulo
       «Groove» corona sólo su conmutador, porque un volcado a clip no tiene
       nada que ver con el groove y ahí parecía que sí. Con eso recupera además
       su nombre entero: la celda crece a lo ancho y «A clip» sólo existía por
       la estrechez que ya no hay. */
    extraEn: 'grv',
    extra(dev) {
      const b = el('button', '', T('Volcar a clip'));
      b.title = T('Convierte lo que la máquina está tocando en un clip MIDI editable,') + ' '
        + T('desde el cabezal y con la duración de su bucle de pasos');
      b.onclick = () => {
        const ch = curChannel.de(dev);
        if (!ch || ch.kind !== 'trk' || ch.t.type !== 'midi') { toast('Ponlo en una pista MIDI'); return; }
        const RATE = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
        const st = RATE[Math.round(dev.params.rate)] || 0.25;
        const n = clamp(Math.round(dev.params.len), 2, 16);
        // el bucle son N pasos; el clip se redondea a compases enteros
        const largo = n * st;
        const len = Math.max(P.sigN, Math.ceil((largo - 1e-9) / P.sigN) * P.sigN);
        const at = volcarDesde();
        const brutas = MIDIFX.turing.fn(dev, [], at, at + len, proyectoRecto(P));   // recto: el clip pone el groove
        const notas = brutas.map(x => ({ p: x.p, s: +(x.abs - at).toFixed(6), l: x.l, v: x.v }))
          .filter(x => x.s >= -1e-9 && x.s < len - 1e-9);
        if (!notas.length) { toast('La máquina no ha producido ninguna nota en ese tramo · sube la Densidad'); return; }
        H.push();
        const donde = volcarClip(ch.t, { name: 'Touring', len, loop: true, loopLen: len, notes: notas }, at);
        renderAll();
        toast(notas.length + ' ' + T('notas volcadas en') + ' ' + (len / P.sigN) + ' ' + T('compás(es)')
          + (dev.params.lock > 0.5 ? '' : ' · ' + T('con el Bloqueo puesto vuelcas justo el bucle que se repite')) + donde);
      };
      return b;
    },
    fn(d, notes, a, b, P) {
      const RATE = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
      const st = RATE[Math.round(d.params.rate)] || 0.25;
      const n = clamp(Math.round(d.params.len), 2, 16);
      const bloq = d.params.lock > 0.5;
      const cong = bloq && Array.isArray(d.lockSeq) && d.lockSeq.length ? d.lockSeq : null;
      // proyectos guardados antes de esto: bloqueo sin instantánea → como antes
      const seq = tmSequence(d.params.seed | 0, n, bloq && !cong ? 0 : d.params.prob);
      const semilla = cong ? (d.lockSeed | 0) : (d.params.seed | 0);
      const k0 = d.lockStep | 0;
      const out = notes.slice();
      /* El groove no toca NADA de la generación: el registro de
         desplazamiento sigue avanzando paso a paso y las mismas semillas dan
         las mismas notas. Sólo cambia cuándo suena cada una, que es lo que
         permite encenderlo y apagarlo sin perder la melodía. */
      const grv = d.params.grv > 0.5;
      const mg = grv ? grooveMax(P) : 0;
      const first = Math.ceil((a - mg) / st - 1e-9), last = Math.floor((b - 1e-9) / st);
      for (let k = first; k <= last; k++) {
        const i = ((k % seq.length) + seq.length) % seq.length;
        /* Todos los sorteos cuelgan de la FASE dentro del bucle de N pasos, no
           del paso absoluto. Antes la densidad y la velocidad se sorteaban con k:
           aunque las alturas se repitieran cada N, qué pasos sonaban y con qué
           velocidad cambiaba en cada vuelta, y el bucle «bloqueado» no se repetía
           nunca. Esto es exactamente lo que se oía. */
        const fase = cong ? ((((k - k0) % n) + n) % n) : i % n;
        // La fase de los sorteos se mide desde el paso capturado, no desde el
        // inicio del bucle congelado: así el paso que callaba sigue callando y
        // la velocidad es la misma. Sin esto el bucle se repetía, pero con una
        // máscara de densidad corrida respecto a lo que se estaba oyendo.
        const fh = cong ? ((k0 + fase) % n) : fase;
        const val = cong ? cong[fase] : seq[i];
        const byte = Math.round(val * 255);
        if (tmHash(byte * 31 + fh, semilla) > d.params.dens) continue;   // pasos en silencio
        const semis = Math.round(val * Math.round(d.params.range) * 12);
        let bruto = Math.round(d.params.root) + semis;
        // con la escala del proyecto activada, la nota se ajusta a su tonalidad
        if (d.params.scl > 0.5) bruto = snapToKey(bruto, P.key.scale, P.key.root);
        const p = clamp(bruto, 0, 127);
        const g1 = tmHash(byte * 31 + fh + 65536, semilla);
        const v = clamp(Math.round(d.params.vel * (1 - d.params.vrnd * g1)), 1, 127);
        const tg = grv ? grooveAplicar(P, k * st) : k * st;
        if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
        out.push({ abs: tg, p, l: st * d.params.gate, v });
      }
      return out;
    }
  },
  /* --------------------------------------------------------------------------
     BeatCells · secuenciador de pasos, al modo del Channel Rack
     Los dos secuenciadores que ya había son de una sola voz —el euclídeo vive
     DENTRO de un pad y Turing Maschina genera una melodía—, así que programar
     un ritmo a mano obligaba a dibujar notas en el piano roll. Éste es lo otro:
     ocho líneas, cada una con su destino y su longitud, y una rejilla de
     casillas que se enciende con el ratón.
     El paso es SIEMPRE una semicorchea y el máximo son dieciséis, tal como se
     pidió. Lo interesante es que la longitud sea por línea: con el bombo en 16
     y el charles en 12 el patrón se desfasa contra el compás y vuelve a cuadrar
     cada tres, que es la polirritmia de toda la vida y sale gratis.
     Cada casilla tiene tres estados —apagada, encendida y acentuada—, como el
     euclídeo de Drammar, en vez de una velocidad por paso: con dos niveles se
     programa un ritmo de un vistazo, y para el detalle está el volcado a clip.
     Los pasos se cuentan desde el ORIGEN del arreglo, no desde el compás: si se
     contaran desde el compás, una línea de 12 se reiniciaría cada cuatro
     tiempos y no habría polirritmia ninguna. */
  beatcells: {
    resumen: 'Secuenciador de pasos de ocho líneas',
    resumenEn: 'Eight-lane step sequencer',
    n: 'GridBeats', gen: 1, custom: 1, cat: 'seq',
    p: [
      { k: 'lineas', n: 'Líneas', d: bcLineasDefecto(), hidden: 1 },
      { k: 'vel', n: 'Velocidad', min: 1, max: 127, d: 100, step: 1 },
      { k: 'acc', n: 'Acento', min: 1, max: 127, d: 127, step: 1 },
      { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5 },
      /* Sin Swing propio desde el 23-sep-2026, a petición de Lord Labsubs: el
         swing es el del proyecto —el Groove de la barra— y aquí sólo se elige
         seguirlo o no, igual que en ARPeg y Turing Maschina. Tenía el suyo,
         en % del paso —tresillo en 33 y no en 66, la otra convención—, y dos
         mandos para lo mismo con dos escalas distintas era una trampa. Un
         proyecto viejo con Swing puesto abre recto: se decidió así, sin
         migración. */
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'] }],
    fn(d, notes, a, b, P) {
      const out = notes.slice();
      const ls = Array.isArray(d.params.lineas) ? d.params.lineas : [];
      if (!ls.length) return out;
      const vel = clamp(Math.round(d.params.vel), 1, 127);
      const acc = clamp(Math.round(d.params.acc), 1, 127);
      const gate = clamp(d.params.gate, 0.05, 1);
      const grv = d.params.grv > 0.5;
      /* El barrido empieza ANTES de la ventana: un paso impar retrasado por el
         groove puede caer dentro aunque su posición recta quede fuera por la
         izquierda. Sin ese margen se perdería una nota de cada dos justo en la
         frontera entre bloques del planificador, que es de los fallos que sólo
         aparecen al reproducir. */
      const mgPasos = grv ? Math.ceil(grooveMax(P) / BC_ST) : 0;
      const first = Math.floor(a / BC_ST) - 1 - mgPasos, last = Math.floor((b - 1e-9) / BC_ST);
      for (let k = first; k <= last; k++) {
        for (let i = 0; i < ls.length; i++) {
          const L = ls[i];
          if (!L || L.mute) continue;
          const n = clamp(Math.round(L.len || BC_PASOS), 1, BC_PASOS);
          const idx = ((k % n) + n) % n;
          const v = (L.pasos || [])[idx] | 0;
          if (!v) continue;
          /* RATCHET: `r` golpes iguales dentro del paso, todos con la
             velocidad del paso —un paso acentuado da sus golpes acentuados—.
             Se colocan rectos y el groove los reparte (ver `RATCHET`). El
             Gate recorta cada golpe, no el paso. */
          const r = ratGolpes(L.rat && L.rat[idx]);
          for (let j = 0; j < r; j++) {
            const s0 = j ? k * BC_ST + j * BC_ST / r : k * BC_ST;
            const t = grv ? grooveAplicar(P, s0) : s0;
            if (t < a - 1e-9 || t >= b) continue;
            out.push({ abs: t, p: clamp(Math.round(L.nota), 0, 127), v: v > 1 ? acc : vel, l: BC_ST / r * gate });
          }
        }
      }
      return out;
    }
  },
  /* --------------------------------------------------------------------------
     AuralBeats · cuatro voces que leen una palabra mecánica
     Las cuentas están arriba, con sus constantes (`AURALBEATS`). Aquí sólo el
     recorrido, que es el de BeatCells: los pasos desde el origen del arreglo,
     con el margen del groove por la izquierda.
     La nota de cada voz se resuelve AQUÍ, en cada tramo, y no se guarda: en
     AUTO sigue al kit que haya en la pista, así que cambiar de caja de ritmos
     cambia lo que suena sin tocar el dispositivo.
     El margen por la izquierda es SÓLO el del groove, en pasos enteros: sin
     groove no hace falta mirar atrás, y el retraso más grande —75 % con la
     figura de corchea— es de un paso justo. */
  auralbeats: {
    resumen: 'Ritmos que salen de proporciones',
    resumenEn: 'Rhythms drawn from ratios',
    n: 'AuralBeats', gen: 1, custom: 1, cat: 'seq',
    p: abParams().concat([
      { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5, sec: 'AJUSTES' },
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'AJUSTES' },
      /* Cuántos compases se vuelcan cuando el patrón no se repite: sin ciclo
         no hay una duración correcta, así que la elige el usuario. */
      { k: 'vc', n: 'Compases al volcar', min: 1, max: 32, d: 8, step: 1, hidden: 1 }]),
    fn(d, notes, a, b, P) {
      const out = notes.slice();
      const ps = d.params;
      const t = abPistaDe(d, P);
      const pads = padsDeInst(t && t.inst ? t.inst : null);
      const vs = [];
      for (let i = 1; i <= AB_VOCES; i++) {
        const z = abVoz(ps, i);
        if (z.m) continue;
        z.nota = abNota(ps, i, pads);
        vs.push(z);
      }
      if (!vs.length) return out;
      const gate = clamp(+ps.gate || 0.5, 0.05, 1);
      const grv = ps.grv > 0.5;
      const mgPasos = grv ? Math.ceil(grooveMax(P) / AB_ST) : 0;
      const first = Math.floor(a / AB_ST) - mgPasos, last = Math.floor((b - 1e-9) / AB_ST);
      for (let k = first; k <= last; k++) {
        const tg = grv ? grooveAplicar(P, k * AB_ST) : k * AB_ST;
        if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
        for (const z of vs) if (abGolpe(z, k)) out.push({ abs: tg, p: z.nota, v: z.v, l: AB_ST * gate });
      }
      return out;
    }
  },
  /* --------------------------------------------------------------------------
     AuralSEQ · cuatro voces que leen dos palabras mecánicas
     Las cuentas están arriba, con sus constantes (`AURALSEQ`), y las notas las
     saca `aqNotas`, que comparte con el volcado a clip. Con LIG., la nota dura
     hasta la siguiente de su voz —con el groove, hasta donde el groove la
     pone—. */
  auralseq: {
    resumen: 'Melodías que salen de proporciones',
    resumenEn: 'Melodies drawn from ratios',
    n: 'AuralStep', gen: 1, custom: 1, cat: 'seq',
    p: aqParams().concat([
      { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5, sec: 'AJUSTES' },
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'AJUSTES' },
      { k: 'scl', n: 'Escala', min: 0, max: 1, d: 1, step: 1, sw: ['CROMÁTICA', 'ESCALA DEL PROYECTO'], sec: 'AJUSTES' },
      { k: 'vc', n: 'Compases al volcar', min: 1, max: 32, d: 8, step: 1, hidden: 1 }]),
    fn(d, notes, a, b, P) {
      return notes.concat(aqNotas(d, a, b, P, P));
    }
  },
  /* --------------------------------------------------------------------------
     MINISQ · secuenciador de pasos al modo del Korg SQ1
     El tercero de los que generan, y el que faltaba: Turing Maschina saca una
     melodía que nadie ha escrito y BeatCells programa el ritmo de unas notas
     fijas. Aquí la melodía se escribe a mano, paso a paso, que es para lo que
     existe un secuenciador de pasos.
     La ALTURA de cada paso se guarda de 0 a 1 —el CV del potenciómetro del
     SQ1— y no en semitonos. Por eso mover RANGO transporta la frase entera en
     vez de destrozarla, y por eso el dado no necesita saber nada de música:
     sortea números y el cuantizador hace lo demás.
     Ver `msqIndice` para las direcciones y `msqSortear` para el dado.
     -------------------------------------------------------------------------- */
  minisq: {
    resumen: 'Secuenciador de pasos inspirado en el Korg SQ-1',
    resumenEn: 'Step sequencer inspired by the Korg SQ-1',
    n: 'SQStep', gen: 1, custom: 1, cat: 'seq',
    p: minisqParams(),
    fn(d, notes, a, b, P) {
      const st = msqPaso(d.params.paso, P);
      const n = clamp(Math.round(d.params.len), 1, MSQ_PASOS);
      const dir = clamp(Math.round(d.params.dir), 0, 3);
      const out = notes.slice();
      const est = i => clamp(Math.round(d.params['s' + (i + 1)]), 0, 2);
      /* El groove no toca la generación: el recorrido de pasos es el mismo y
         sólo cambia cuándo suena cada uno. Encenderlo y apagarlo no cambia ni
         una nota, que es lo que permite probarlo sin perder la frase. */
      const grv = d.params.grv > 0.5;
      const mg = grv ? grooveMax(P) : 0;
      /* Desde el paso que CONTIENE `a − mg`, no desde el primero que empieza
         después: los golpes de un ratchet de ese paso pueden caer dentro. */
      const first = Math.floor((a - mg) / st - 1e-9), last = Math.floor((b - 1e-9) / st);
      const gate = clamp(d.params.gate, 0.05, 1.5);
      const vel = clamp(Math.round(d.params.vel), 1, 127);
      for (let k = first; k <= last; k++) {
        const i = msqIndice(k, n, dir);
        const e = est(i);
        if (e !== 1) continue;                    // apagado calla; ligado no ataca
        /* CUÁNTO DURA. Se mira hacia delante EN EL ORDEN DE REPRODUCCIÓN y no
           por índice: con AL REVÉS o ALTERNA «el paso siguiente» no es el de al
           lado en la fila, y una ligadura que se leyera por índice ataría la
           nota a un paso que todavía no ha sonado.
           La guarda `< n` es obligatoria: con los dieciséis pasos en LIGADO no
           habría dónde parar. */
        let largo = 1;
        while (largo < n && est(msqIndice(k + largo, n, dir)) === 2) largo++;
        /* Los pasos ligados se cubren ENTEROS y el gate sólo recorta el
           último: si el gate mordiera todos, una ligadura dejaría huecos y
           sería exactamente lo que una ligadura no es. */
        /* RATCHET: `r` golpes iguales de la misma nota. Cada uno dura su
           trozo por el Gate, y el ÚLTIMO se alarga además por los pasos
           ligados que vengan detrás: la ligadura es del paso, no del primer
           golpe. Se colocan rectos y el groove los reparte (ver `RATCHET`). */
        const r = ratGolpes(d.params['r' + (i + 1)]);
        if (r > 1) {
          const nota = msqAltura(d.params, i, P);
          for (let j = 0; j < r; j++) {
            const s0 = j ? k * st + j * st / r : k * st;
            const tj = grv ? grooveAplicar(P, s0) : s0;
            if (tj < a - 1e-9 || tj >= b) continue;
            out.push({ abs: tj, p: nota, v: vel, l: st / r * gate + (j === r - 1 ? st * (largo - 1) : 0) });
          }
          continue;
        }
        const l = st * (largo - 1 + gate);
        const tg = grv ? grooveAplicar(P, k * st) : k * st;
        if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
        // la altura por `msqAltura`, que es la misma cuenta que enseña el panel
        out.push({ abs: tg, p: msqAltura(d.params, i, P), v: vel, l });
      }
      return out;
    }
  },
  /* --------------------------------------------------------------------------
     ReichStep · el phasing de «Clapping Music» a ocho voces
     Las cuentas están arriba, con sus constantes (`REICHIER`): aquí sólo la
     ficha. Como los otros que generan, no necesita entrada MIDI y se suma a lo
     que venga del clip o del teclado. */
  reichier: {
    resumen: 'Phasing de patrones al modo de Steve Reich',
    resumenEn: 'Pattern phasing in the style of Steve Reich',
    n: 'ReichStep', gen: 1, custom: 1, cat: 'seq',
    p: rcParams(),
    fn(d, notes, a, b, P) {
      return notes.concat(rcNotas(d, a, b, P));
    }
  },
  /* --------------------------------------------------------------------------
     EuclidBeats · ocho partes euclídeas
     Las cuentas están arriba, con sus constantes (`EUCLIDBEATS`): aquí sólo la
     ficha. No necesita entrada MIDI y se suma a lo que venga del clip o del
     teclado. */
  euclidbeats: {
    resumen: 'Secuenciador euclídeo de ocho partes',
    resumenEn: 'Eight-part euclidean sequencer',
    n: 'EuclidBeats', gen: 1, custom: 1, cat: 'seq',
    p: ebParams(),
    fn(d, notes, a, b, P) {
      return notes.concat(ebNotas(d, a, b, P));
    }
  }  ,
  /* --------------------------------------------------------------------------
     TBStep · el secuenciador de la 303
     Las cuentas están arriba, en TBSTEP: aquí sólo la ficha. Es el mismo
     secuenciador que lleva 3O3 dentro. Como los otros que generan, no necesita
     entrada MIDI y se suma a lo que venga del clip o del teclado; el de 3O3
     (`_tb303`), no: sustituye. */
  tbstep: {
    resumen: 'Secuenciador de pasos inspirado en la TB-303',
    resumenEn: 'Step sequencer inspired by the TB-303',
    n: 'TBStep', gen: 1, cat: 'seq',
    layout: dev => tbsSecciones(dev, false, 'TBStep'),
    p: tbsParams(),
    fn(d, notes, a, b, P) {
      const s = tbsNotas(d.params, a, b, P);
      return d._tb303 ? s : notes.concat(s);
    }
  }
};

})(); // ── fin de los nombres propios
