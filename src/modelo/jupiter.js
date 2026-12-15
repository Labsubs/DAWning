/* ============================================================================
   JUPITER · los rótulos y la ficha
   Los NOMBRES de los tipos viven aquí, del lado del panel —el worklet sólo
   necesita la familia y el número (`JUP_TIPOS`, en el bloque compartido)—, y
   van delante de `DEVICES` porque los lee la ficha. Los de Saturn son los que
   enseña Saturn, los de Uranus son `WS_NOM`, y los previos de RetrAmp, los
   suyos: un tipo se llama igual en Jupiter que en su efecto.
   En el carril de automatización y en la guía el nombre de un tipo lleva
   delante el de su efecto —«Uranus · SENO»—; en el panel, el efecto va en el
   título de la sección.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { jupMandos, jupOpciones, jupPonerTipo, jupParams, vampNomIr, glCantidad, glDado });
Object.defineProperties(globalThis, { JUP_FAM: { get: () => JUP_FAM, enumerable: true, configurable: true }, JUP_SUB: { get: () => JUP_SUB, enumerable: true, configurable: true }, JUP_NOMBRES: { get: () => JUP_NOMBRES, enumerable: true, configurable: true }, VAMP_IRS: { get: () => VAMP_IRS, enumerable: true, configurable: true }, VAMP_N_IRS: { get: () => VAMP_N_IRS, enumerable: true, configurable: true }, VAMP_FAB_D: { get: () => VAMP_FAB_D, enumerable: true, configurable: true }, VAMP_FAB_B: { get: () => VAMP_FAB_B, enumerable: true, configurable: true }, VAMP_LAR: { get: () => VAMP_LAR, enumerable: true, configurable: true }, VAMP_SR: { get: () => VAMP_SR, enumerable: true, configurable: true }, VAMP_LP_OFF: { get: () => VAMP_LP_OFF, enumerable: true, configurable: true }, VAMP_WK: { get: () => VAMP_WK, enumerable: true, configurable: true }, VAMP_FUNDIDO_S: { get: () => VAMP_FUNDIDO_S, enumerable: true, configurable: true }, VAMP_SUBE: { get: () => VAMP_SUBE, enumerable: true, configurable: true }, VAMP_BAJA: { get: () => VAMP_BAJA, enumerable: true, configurable: true }, VAMP_GRUPOS: { get: () => VAMP_GRUPOS, enumerable: true, configurable: true }, GL_NOM: { get: () => GL_NOM, enumerable: true, configurable: true }, GL_COR: { get: () => GL_COR, enumerable: true, configurable: true }, GL_PK: { get: () => GL_PK, enumerable: true, configurable: true }, DBL_NOM: { get: () => DBL_NOM, enumerable: true, configurable: true }, DBL_DIVN: { get: () => DBL_DIVN, enumerable: true, configurable: true }, BRG_DIVN: { get: () => BRG_DIVN, enumerable: true, configurable: true }, BRG_LFO: { get: () => BRG_LFO, enumerable: true, configurable: true }, BRG_LAZOS: { get: () => BRG_LAZOS, enumerable: true, configurable: true }, CV_DIVN: { get: () => CV_DIVN, enumerable: true, configurable: true }, CV_MOD: { get: () => CV_MOD, enumerable: true, configurable: true } });
const JUP_FAM = ['Saturn', 'RetrAmp', 'Uranus', 'MyCrush'];
const JUP_SUB = [['SOFT', 'TAPE', 'HARD', 'FOLD'],
  ['CLASE A', 'DISCRETO', 'VÁLVULA MODERNA', 'VÁLVULA CLÁSICA', 'CONSOLA'],
  WS_NOM, ['REDONDEO', 'TRUNCADO']];
const JUP_NOMBRES = JUP_TIPOS.map(([f, s]) => JUP_FAM[f] + ' · ' + JUP_SUB[f][s]);
/* Del Muestreo de MyCrush, en hercios, a su mando, de 0 a 100: lo contrario
   de lo que hace `jupMapa`. */
const jupMuestreoB = hz => 100 * Math.log(hz / 500) / Math.log(96);
/* Lo que traen los dos mandos de una banda al cambiar de FAMILIA: los de
   fábrica de su efecto suelto —Saturn con su Drive de 0,25; RetrAmp a 0 dB, y
   su válvula a 0 dB; Uranus con Empuje 55 y Sesgo 50; MyCrush a 12 bits y
   26.040 Hz—. Dentro de la misma familia los mandos se quedan donde estaban. */
const JUP_DEF = [{ a: 25, b: 50 }, { a: 200 / 7, b: 60 }, { a: 55, b: 50 }, { a: 220 / 3, b: jupMuestreoB(26040) }];
/* Las cuatro bandas de fábrica. Suena al insertarlo, y poco —lo eligió Lord
   Labsubs—: el hierro de CLASE A en los graves, la cinta de Saturn en los
   medios, la CURVA SUAVE de Uranus arriba y doce bits a 40 kHz en los agudos.
   Los NIVELES devuelven lo que sube o baja cada uno, medidos con ruido rosado
   a −18 dBFS: ponerlo no cambia el volumen más de medio decibelio
   (`probar_jupiter`). */
const JUP_FAB = [
  { t: 4, a: 50, b: 60, n: -7 },
  { t: 1, a: 4, b: 50, n: -5.5 },
  { t: 19, a: 15, b: 50, n: -3.7 },
  { t: 21, a: 220 / 3, b: jupMuestreoB(40000), n: 0.5 }
];
const jupTipoN = v => clamp(Math.round(+v) || 0, 0, JUP_TIPOS.length - 1);
/* La cifra de un mando, con el formateador de la casa (`makeKnob`): en una
   banda, el número se escribe igual que en el mando de su efecto. */
function jupCifra(v, u, bip) {
  const a = Math.abs(v);
  const s = a >= 10000 ? (v / 1000).toFixed(1) + 'k' : a >= 1000 ? (v / 1000).toFixed(2) + 'k'
    : a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
  return (bip && v > 0 ? '+' : '') + s + (u || '').trim();
}
/* Cómo se llaman y cómo se leen los mandos de una banda con el tipo `t`: el
   primero (`a`), el segundo (`b`, o null si la familia no lo tiene) y el
   NIVEL, que en Saturn y RetrAmp es su Salida. */
function jupMandos(t) {
  const [f, s] = JUP_TIPOS[jupTipoN(t)], o = { x: 0, y: 0 }, fam = JUP_FAM[f].toUpperCase();
  if (f === 0) return { fam, a: ['Drive', v => jupCifra(jupMapa(0, v, 0, o).x)], b: null, n: 'Salida' };
  if (f === 1) return { fam,
    a: ['Ganancia', v => jupCifra(jupMapa(1, v, 0, o).x, ' dB', true)],
    b: s === 2 || s === 3 ? ['Nivel', v => jupCifra(jupMapa(1, 0, v, o).y, ' dB', true)] : null, n: 'Salida' };
  if (f === 2) return { fam,
    a: ['Empuje', v => jupCifra(jupMapa(2, v, 0, o).x, ' %')],
    b: ['Sesgo', v => jupCifra(jupMapa(2, 0, v, o).y, ' %')], n: 'Nivel' };
  return { fam,
    a: ['Bits', v => String(jupMapa(3, v, 0, o).x)],
    b: ['Muestreo', v => jupCifra(jupMapa(3, 0, v, o).y, ' Hz')], n: 'Nivel' };
}
/* El desplegable, agrupado por efecto: cada opción, sólo el tipo, porque el
   efecto ya lo dice el título de la sección. El nombre entero (`JUP_NOMBRES`)
   es el del carril de automatización y la guía, que no tienen título. */
function jupOpciones() { return JUP_TIPOS.map(([f, s], i) => [i, JUP_SUB[f][s], JUP_FAM[f]]); }
/* El `hook` del TIPO de la banda `i`. Si cambia la FAMILIA, los dos mandos
   vuelven a los de fábrica de la nueva: el 30 % de un Empuje no es un 30 % de
   Bits. `f1`…`f4`, ocultos, dicen de qué familia son los valores guardados.
   Se le mandan al nodo vivo, que el `hook` no lleva el `aplicar` de nadie
   (`manejadorDe`, que lo encuentra en cualquier pista: el MCP también pasa
   por aquí). Y se le manda PRIMERO EL TIPO —el `aplicar` de después lo repite
   y el nodo no hace nada—: así los mandos nuevos le llegan al tipo que entra,
   que corre su previo sin oírse, y el que sale se va con los suyos. Al revés,
   el que sale sonaba 50 ms con los mandos de otra familia. Los rótulos
   cambian, así que se repinta la cadena. */
function jupPonerTipo(dev, i, v) {
  const f = JUP_TIPOS[jupTipoN(v)][0];
  if (Math.round(+dev.params['f' + i]) !== f) {
    const D = JUP_DEF[f];
    dev.params['f' + i] = f; dev.params['a' + i] = D.a; dev.params['b' + i] = D.b;
    const h = typeof manejadorDe === 'function' ? manejadorDe(dev) : null;
    if (h && h.set) { h.set('t' + i, v); h.set('a' + i, D.a); h.set('b' + i, D.b); }
  }
  if (typeof renderChain === 'function') renderChain();
}
function jupParams() {
  const p = [
    { k: 'c1', n: 'Cruce 1', min: 30, max: 2000, d: 120, u: ' Hz', log: 1, sec: 'CRUCES' },
    { k: 'c2', n: 'Cruce 2', min: 100, max: 8000, d: 1000, u: ' Hz', log: 1, sec: 'CRUCES' },
    { k: 'c3', n: 'Cruce 3', min: 500, max: 18000, d: 6000, u: ' Hz', log: 1, sec: 'CRUCES' }
  ];
  const pc = v => Math.round(v) + ' %';
  for (let i = 1; i <= 4; i++) {
    const F = JUP_FAB[i - 1], sec = 'BANDA ' + i;
    p.push(
      { k: 't' + i, n: 'Tipo', min: 0, max: JUP_TIPOS.length - 1, d: F.t, step: 1, sw: JUP_NOMBRES, sinApagado: 1, sec,
        hook(dev, v) { jupPonerTipo(dev, i, v); } },
      /* Los dos mandos de la distorsión, de 0 a 100: cada familia les pone su
         nombre y sus unidades en el panel (`jupMandos`); en el carril, que no
         sabe qué tipo hay puesto, se leen en tanto por ciento. */
      { k: 'a' + i, n: 'Mando 1', min: 0, max: 100, d: F.a, sec, format: pc },
      { k: 'b' + i, n: 'Mando 2', min: 0, max: 100, d: F.b, sec, format: pc },
      { k: 'n' + i, n: 'Nivel', min: -24, max: 12, d: F.n, u: ' dB', sec },
      { k: 'm' + i, n: 'Mezcla', min: 0, max: 1, d: 1, sec },
      /* SOLO no se automatiza: es para oír, no para sonar. */
      { k: 's' + i, n: 'Solo', min: 0, max: 1, d: 0, step: 1, sw: ['SOLO', 'SOLO'], noauto: 1, sec },
      { k: 'f' + i, n: 'Familia', min: 0, max: 3, d: JUP_TIPOS[F.t][0], step: 1, hidden: 1, noauto: 1 });
  }
  p.push(
    { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
    { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' });
  return p;
}

/* ============================================================================
   VAMP · la tabla de las IR y los rótulos
   Delante de `DEVICES` porque los lee la ficha. `VAMP_IRS` es la tabla de las
   21 IR de fábrica —las muestras van aparte, en el banner VAMP · las IR—; el
   ÍNDICE ES LO QUE GUARDA EL PROYECTO, y una nueva va AL FINAL.
   · `VAMP_GRUPOS` — el desplegable, agrupado como en Darwin's Cat: por
     altavoz las de Brutal de un micro, las de dos micros juntas, y las de
     Emerald, que son todas del mismo bafle.
   · `vampNomIr(i)` — «16 · Nacho Guacamole»: número de la tabla y nombre del
     autor, que es nombre propio y no se traduce.
   · `VAMP_WK` — los mandos que van al worklet; los demás son del grafo.
   · `VAMP_SUBE`/`VAMP_BAJA` — el fundido de 30 ms de un convolver a otro, en
     S (3w² − 2w³): sale y llega con pendiente cero y los dos suman uno.
   ========================================================================== */
/* Las 21 IR de Jester Dyne Productions (CC0): [nombre, pack, altavoz, micro,
   muestras a 48 kHz]. La escribe `_parches/_vamp_irs.py`: no se edita a mano. */
const VAMP_IRS = [
  ["Cookie Monster", "Brutal", "Vintage 30", "SM57", 9600],
  ["Darth Genocider", "Brutal", "DV-77", "SM57", 9600],
  ["Kitten Slayer", "Brutal", "Rockdriver Jr", "e606", 9600],
  ["Kaijū Tamer", "Brutal", "Rockdriver Jr + DV-77", "e606 + SM57", 9600],
  ["Iceburn Suicide", "Brutal", "Rockdriver Jr + Vintage 30", "e606 + PDMIC75", 9600],
  ["Vertical Lip Stabber", "Brutal", "DV-77 + Vintage 30", "SM57 + SM57", 9600],
  ["Manslaughter Joe", "Brutal", "Vintage 30 + DV-77", "PDMIC75 + SM57", 9600],
  ["Big Bubba", "Brutal", "Rockdriver Jr + Vintage 30", "e606 + SM57", 9600],
  ["Devils Cunnilingus", "Brutal", "Vintage 30", "PDMIC75", 9600],
  ["October 32th", "Brutal", "DV-77", "SM57", 9600],
  ["Wumbo", "Brutal", "Rockdriver Jr", "SM57", 9600],
  ["World Collider", "Brutal", "Vintage 30", "SM57", 9600],
  ["Cannibal Choir", "Brutal", "DV-77", "SM57", 9600],
  ["Cathode Ray Fleshburn", "Brutal", "Vintage 30", "SM57", 9600],
  ["Impaler Jim", "Brutal", "DV-77", "SM57", 9600],
  ["Nacho Guacamole", "Emerald", "Greenback, arriba izq.", "SM57", 9542],
  ["Pickle Punisher", "Emerald", "Greenback, arriba izq.", "SM57", 8781],
  ["Wasabi Warrior", "Emerald", "Greenback, arriba izq.", "SM57", 9028],
  ["Pesto Paladin", "Emerald", "Greenback, arriba izq.", "e606", 9159],
  ["Don Spinacio", "Emerald", "Greenback, abajo izq.", "SM57", 8972],
  ["Kill Dill", "Emerald", "Greenback, abajo izq.", "e606", 8907]
];
/* De fábrica, la 16 · Nacho Guacamole en el BAFLE y la 19 · Pesto Paladin en
   la SEGUNDA IR: el mismo Greenback, con un SM57 y con un e606. */
const VAMP_N_IRS = VAMP_IRS.length, VAMP_FAB_D = 15, VAMP_FAB_B = 18, VAMP_LAR = 200, VAMP_SR = 48000;
const VAMP_LP_OFF = 19800;
const VAMP_WK = ['amp', 'gan', 'pue', 'gra', 'med', 'agu', 'vol', 'pre', 'pro'];
const VAMP_FUNDIDO_S = 0.03;
const VAMP_SUBE = new Float32Array(64), VAMP_BAJA = new Float32Array(64);
for (let i = 0; i < 64; i++) { const w = i / 63; VAMP_SUBE[i] = w * w * (3 - 2 * w); VAMP_BAJA[i] = 1 - VAMP_SUBE[i]; }
const VAMP_GRUPOS = [
  ['Brutal · Vintage 30', [0, 8, 11, 13]],
  ['Brutal · DV-77', [1, 9, 12, 14]],
  ['Brutal · Rockdriver Jr', [2, 10]],
  ['Brutal · dos micros', [3, 4, 5, 6, 7]],
  ['Emerald · 1960AX Greenback', [15, 16, 17, 18, 19, 20]]
];
function vampNomIr(v) {
  const i = Math.max(0, Math.min(VAMP_N_IRS - 1, Math.round(+v) || 0));
  return String(i + 1).padStart(2, '0') + ' · ' + VAMP_IRS[i][0];
}

/* ---------------------------------------------------------------------------
   GLITCHELER · los rótulos
   `GL_NOM` son los de `GL_DIVS`, que vive en el worklet: dos listas a
   propósito, como las de BeatFlux —el worklet necesita pulsos y el panel
   figuras—, con el mismo orden; `probar_glitcheler` lo comprueba. Van antes
   de `DEVICES` porque los lee la ficha.
   -------------------------------------------------------------------------- */
const GL_NOM = ['4/1', '2/1', '1/1', '1/2', '1/4', '1/4T', '1/8', '1/8T', '1/16', '1/16T', '1/32', '1/64'];
const GL_COR = ['DECIMAR', 'CORTES', 'DESTRUIR', 'FILTRO DJ', 'VINILO'];
/* Lo que enseña CANTIDAD según el tipo de CORROMPER. A cada lado del cero el
   mando hace una cosa distinta —con DESTRUIR, un lado satura y el otro
   recorta—, y el número solo no lo diría. En el carril de automatización sale el porcentaje con su signo:
   el carril no sabe qué tipo hay puesto. */
function glCantidad(tipo, v) {
  v = +v || 0;
  const a = Math.abs(v) / 100, pc = Math.round(Math.abs(v)) + ' %';
  if (Math.abs(v) < 0.5) return T('APAGADO');
  if (tipo === 0) return v < 0 ? (16 - 13 * a).toFixed(1) + ' bits' : '÷' + (1 + a * a * 47).toFixed(1);
  if (tipo === 1) return T(v < 0 ? 'POCOS' : 'MUCHOS') + ' ' + pc;
  if (tipo === 2) return T(v < 0 ? 'SATURA' : 'RECORTA') + ' ' + pc;
  if (tipo === 3) return T(v < 0 ? 'PASO BAJO' : 'PASO ALTO') + ' ' + pc;
  return T(v < 0 ? 'CRUJE' : 'GASTADO') + ' ' + pc;
}
/* El dado de AZAR: otra SEMILLA, que es otro patrón fijo. No sortea mandos:
   lo que suena cambia porque cambia el azar, no porque cambie el ajuste. */
function glDado(dev) {
  let s = +dev.params.sem || 1, v = s;
  while (v === s) v = 1 + Math.floor(Math.random() * 99);
  dev.params.sem = v;
  const h = typeof manejadorDe === 'function' ? manejadorDe(dev) : null;
  if (h) h.set('sem', v);
  if (typeof renderChain === 'function') renderChain();
}
/* Los picos del visor: uno cada 512 muestras, más de un minuto a 96 kHz. */
const GL_PK = 12000;

/* ---------------------------------------------------------------------------
   EQDYN · los cuarenta mandos
   Cuatro bandas de nueve mandos mas cuatro globales. Van en una funcion y no
   escritos a mano por lo de siempre —un literal dentro de `DEVICES` que lea
   una constante de mas abajo revienta el arranque— y porque cuatro bandas
   iguales escritas cuatro veces se separan a la tercera edicion.
   LOS RECORRIDOS SE SOLAPAN A PROPOSITO: la banda 2 llega a 2 kHz y la 3
   arranca en 300, asi que dos bandas contiguas pueden trabajar sobre la misma
   zona. Recortarlos para que no se pisaran habria convertido el reparto en una
   regla que el usuario tiene que adivinar.
   ------------------------------------------------------------------------- */
/* ---------------------------------------------------------------------------
   RESONIX · los veintiséis mandos
   Seis bandas de dos mandos —intervalo y ganancia— más ocho globales. La
   GANANCIA hace además de interruptor: en el tope de abajo se apaga la banda,
   y el mando dice OFF. Se hizo así y no con seis conmutadores porque seis
   conmutadores en una barra son 400 px de ancho para decir seis veces lo
   mismo, y porque bajar la ganancia hasta apagar es el gesto que ya se hace
   sin pensar. `off` es la marca que ya llevan el paso alto y el paso bajo del
   Labstrip; lo nuevo es que aquí también lo mira el DSP.
   ------------------------------------------------------------------------- */
/* Las siete combinaciones de los tres cabezales. El rótulo ES la combinación
   —«1+3» dice qué suena— y por eso no pasa por el diccionario: los números y
   el signo más se escriben igual en los dos idiomas. Van en el mismo orden que
   `DBL_MODOS` del worklet, que es una máscara de bits, y ése es el contrato;
   `probar_dublay` lo comprueba tomando el tiempo de cada cabezal. */
const DBL_NOM = ['1', '2', '3', '1+2', '1+3', '2+3', '1+2+3'];
const DBL_DIVN = ['1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '1/32'];

/* ----------------------------------------------------------------------------
   BRIGADIER · los rótulos
   Las figuras de AL TEMPO, de la blanca a la fusa con puntillos y tresillos:
   sus valores, en pulsos, viven en el worklet (`BRG_DIV`) y las dos listas van
   en el mismo orden y con el mismo largo, que es lo que comprueba
   `probar_brigadier`. Son once, así que desplegable. Las formas del LFO son
   las de LeFou sin ESCALERA ni DERIVA, en su orden (`brgLfo` del worklet).
   -------------------------------------------------------------------------- */
const BRG_DIVN = ['1/2', '1/4.', '1/4', '1/4T', '1/8.', '1/8', '1/8T', '1/16.', '1/16', '1/16T', '1/32'];
const BRG_LFO = ['SENO', 'TRIÁNGULO', 'SIERRA ↑', 'SIERRA ↓', 'CUADRADA', 'ALEATORIO'];
const BRG_LAZOS = ['INTERNO', 'ANILLO', 'FILTRO'];

/* ----------------------------------------------------------------------------
   CLOUDVERB · los rótulos y lo de fábrica de cada modelo
   Las figuras del PRE-DELAY AL TEMPO, de la corchea a la semifusa: sus
   valores, en pulsos, viven en el worklet (`CV_DIV`), en el mismo orden y con
   el mismo largo, que es lo que comprueba `probar_cloudverb`. Son ocho, así
   que desplegable, en el sitio del mando (`cvDivision`).
   LO DE FÁBRICA DE CADA MODELO (`CV_FAB`) es lo que hace su módulo con el
   mando de la reverb a media carrera —en Clouds, con el de realimentación a
   cero—: Tiempo, Difusión y Mezcla salen de `granular_processor.cc` y de
   `processor.cc` de Beads. Al cambiar de modelo desde el panel, los mandos
   que siguen como vinieron pasan a los del otro (`cvPonerModelo`); los
   tocados se quedan como están.
   -------------------------------------------------------------------------- */
const CV_DIVN = ['1/8', '1/8T', '1/16.', '1/16', '1/16T', '1/32', '1/32T', '1/64'];
const CV_MOD = ['CLOUDS', 'BEADS'];
})(); // ── fin de los nombres propios
