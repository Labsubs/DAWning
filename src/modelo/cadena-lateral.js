/* ============================================================================
   CADENA LATERAL · GANANCIA Y FILTROS (13-dic-2026)
   Lo que entra por la segunda entrada de un dispositivo con `sc: 1` —el
   disparo de Compress y del Labstrip, el seguidor de Filtr, la clave de
   EQRes, la portadora de Marps, la referencia de Align, la entrada lateral de
   un plugin— pasa antes por una GANANCIA, un PASO ALTO y un PASO BAJO. Lo
   pidió Lord Labsubs: «un mayor control de la señal entrante», con los tres
   mandos en UNA columna junto al desplegable de la fuente.
   Es del envoltorio y no de cada procesador (ver «Lo que tienen TODOS va en
   el envoltorio»): tres nodos entre la fuente y `scIn`, que monta
   `Engine.scFiltro()` desde `conectarCadenasLaterales`. Ningún worklet cambia
   —ni su texto, ni lo que duerme— y ninguno de los tres retrasa: la PDC no
   tiene nada que alinear.
   De fábrica no hacen nada, y no hacen nada DE VERDAD: 0 dB es una ganancia
   de 1, el paso alto abajo del todo es un biquad a 0 Hz y el paso bajo arriba
   del todo uno a la mitad de la frecuencia de muestreo, y los dos son la
   identidad exacta en Chromium (biquad.cc) y en el motor nativo, que lo copia.
   Compress y el Labstrip ya tenían su paso alto del disparo (`scHp`, que
   filtra también el disparo INTERNO): en ellos la columna enseña el suyo y no
   se añade otro.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { scFilPoner, scFilSoltar, drammarKit, euclid, instsDePista, drammarPad });
Object.defineProperties(globalThis, { SC_FIL: { get: () => SC_FIL, enumerable: true, configurable: true }, SC_PA_OFF: { get: () => SC_PA_OFF, enumerable: true, configurable: true }, SC_PB_OFF: { get: () => SC_PB_OFF, enumerable: true, configurable: true }, SC_Q: { get: () => SC_Q, enumerable: true, configurable: true }, scColumna: { get: () => scColumna, enumerable: true, configurable: true }, esAnalizador: { get: () => esAnalizador, enumerable: true, configurable: true }, esGenerador: { get: () => esGenerador, enumerable: true, configurable: true }, GM_DRUMS: { get: () => GM_DRUMS, enumerable: true, configurable: true }, MDL_TIPOS: { get: () => MDL_TIPOS, enumerable: true, configurable: true }, MDL_FILTROS: { get: () => MDL_FILTROS, enumerable: true, configurable: true }, MDL_FIL_NOMBRES: { get: () => MDL_FIL_NOMBRES, enumerable: true, configurable: true }, MDL_ENVS: { get: () => MDL_ENVS, enumerable: true, configurable: true }, MDL_EFS: { get: () => MDL_EFS, enumerable: true, configurable: true }, MDL_EFMACROS: { get: () => MDL_EFMACROS, enumerable: true, configurable: true }, MDL_EFDEF: { get: () => MDL_EFDEF, enumerable: true, configurable: true }, MDL_FORMAS: { get: () => MDL_FORMAS, enumerable: true, configurable: true }, RZ_NOMBRES: { get: () => RZ_NOMBRES, enumerable: true, configurable: true } });
const SC_FIL = ['scGan', 'scPA', 'scPB'];
const SC_PA_OFF = 20, SC_PB_OFF = 20000;
const SC_Q = -3.0103;            // Q de un biquad de Web Audio, en dB: Butterworth, 12 dB/oct
const scHz = v => v >= 10000 ? (v / 1000).toFixed(1) + 'kHz' : v >= 1000 ? (v / 1000).toFixed(2) + 'kHz' : Math.round(v) + 'Hz';
function scFilParams(conPA) {
  const l = [{ k: 'scGan', n: 'Ganancia', min: -24, max: 24, d: 0, u: ' dB', sec: 'CADENA LATERAL', siDev: d => !!d.sc }];
  if (conPA) l.push({ k: 'scPA', n: 'Paso alto', min: SC_PA_OFF, max: 5000, d: SC_PA_OFF, u: ' Hz', log: 1, sec: 'CADENA LATERAL',
    siDev: d => !!d.sc, format: v => v <= SC_PA_OFF ? 'OFF' : scHz(v) });
  l.push({ k: 'scPB', n: 'Paso bajo', min: 100, max: SC_PB_OFF, d: SC_PB_OFF, u: ' Hz', log: 1, sec: 'CADENA LATERAL',
    siDev: d => !!d.sc, format: v => v >= SC_PB_OFF ? 'OFF' : scHz(v) });
  return l;
}
Object.keys(DEVICES).forEach(k => {
  const D = DEVICES[k];
  if (!D.sc || !D.p) return;
  const hay = new Set(D.p.map(x => x.k));
  scFilParams(!hay.has('scHp')).forEach(x => { if (!hay.has(x.k)) D.p.push(x); });
});
/* Las tres claves de la columna de un dispositivo: el paso alto es el suyo
   (`scHp`) si lo tiene. */
const scColumna = dev => {
  const D = DEVICES[dev.type];
  return D && D.sc ? ['scGan', (D.p || []).some(x => x.k === 'scHp') ? 'scHp' : 'scPA', 'scPB'] : [];
};
/* Pone los tres valores en los nodos del asa. De golpe al montarlos; si no,
   con un deslizamiento de 8 ms que acaba EXACTO en el valor (el
   `setValueAtTime` del final): un filtro que se apaga vuelve a ser la
   identidad, no algo muy parecido. */
function scFilPoner(b, ctx, deGolpe) {
  const F = b._scF, v = b._scV;
  if (!F || !v) return;
  const ny = ctx.sampleRate / 2;
  const x = [
    [F.g.gain, dbToGain(+v.scGan || 0)],
    [F.pa.frequency, !(+v.scPA > SC_PA_OFF) ? 0 : Math.min(+v.scPA, ny)],
    [F.pb.frequency, !(+v.scPB < SC_PB_OFF) ? ny : Math.min(+v.scPB, ny)]
  ];
  const t = ctx.currentTime;
  x.forEach(([p, val]) => {
    if (deGolpe) { p.value = val; return; }
    try { p.cancelScheduledValues(t); p.setTargetAtTime(val, t, 0.008); p.setValueAtTime(val, t + 0.08); } catch (e) { p.value = val; }
  });
}
/* Suelta la salida de los tres nodos (la fuente la suelta quien llama). */
function scFilSoltar(b) {
  if (!b || !b._scF) return;
  try { b._scF.pb.disconnect(); } catch (e) { globalThis.calla?.(e) }
  b._scF = null;
}
/* ANALIZADORES: como los moduladores, viven en `DEVICES` —van en la cadena de
   audio— y la familia la declara la ficha. No tocan la señal: la miden. */
const esAnalizador = tipo => !!(DEVICES[tipo] && DEVICES[tipo].fam === 'ana');
/* GENERADORES: lo mismo otra vez. No tocan la señal: crean clips. */
const esGenerador = tipo => !!(DEVICES[tipo] && DEVICES[tipo].fam === 'gen');
/* CADENAS: `esRack` vive con el motor de la Cadena (banner RACKS · LA CADENA
   EN PARALELO); su familia es `rack`, y su color, el acero. */

/* ============================================================================
   DRAMMAR · kit de percusión generado
   Los pads apuntan a muestras. Para que el instrumento suene nada más cargarlo
   se sintetiza un kit interno con un generador de ruido con semilla fija, así
   el mismo proyecto suena idéntico siempre. Cualquier pad admite un archivo
   propio en su lugar.
   ========================================================================== */
function drammarKit(ctx) {
  const sr = ctx.sampleRate;
  let seed = 0x5EED1;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const mk = secs => { const n = Math.max(8, Math.floor(sr * secs)); const b = ctx.createBuffer(1, n, sr); return [b, b.getChannelData(0), n]; };
  const K = {};

  const sweep = (d, n, f0, f1, k, dec, amp) => {   // barrido de tono con fase integrada
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t * k);
      ph += 2 * Math.PI * f / sr;
      d[i] += Math.sin(ph) * Math.exp(-t * dec) * amp;
    }
  };
  const noise = (d, n, dec, amp, hp, lp) => {       // ruido con dos polos simples
    let l = 0, h = 0;
    for (let i = 0; i < n; i++) {
      const x = rnd();
      l += (x - l) * lp; h = x - l;
      d[i] += (hp ? h : l) * Math.exp(-(i / sr) * dec) * amp;
    }
  };
  const metal = (d, n, base, parts, dec, amp) => {  // parciales inarmónicos
    const r = [1, 1.41, 1.73, 2.19, 2.63, 3.07, 3.71, 4.33];
    for (let p = 0; p < parts; p++) {
      const f = base * r[p % r.length] * (1 + p * 0.013);
      for (let i = 0; i < n; i++) d[i] += Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-(i / sr) * dec) * amp / parts;
    }
  };
  const norm = (d, n, peak) => {
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]));
    if (m > 1e-6) { const g = peak / m; for (let i = 0; i < n; i++) d[i] *= g; }
    // 2 ms de fundido final para que ningún pad chasquee
    const f = Math.min(n, Math.floor(sr * 0.002));
    for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
  };

  let b, d, n;
  [b, d, n] = mk(0.55); sweep(d, n, 165, 48, 42, 7.5, 1); noise(d, n, 420, 0.55, true, 0.4); norm(d, n, 0.95); K.kick = b;
  [b, d, n] = mk(0.28); sweep(d, n, 210, 175, 60, 22, 0.55); sweep(d, n, 340, 300, 60, 24, 0.35);
  noise(d, n, 19, 0.9, true, 0.32); norm(d, n, 0.9); K.snare = b;
  [b, d, n] = mk(0.16); sweep(d, n, 260, 210, 80, 34, 0.4); noise(d, n, 34, 1, true, 0.5); norm(d, n, 0.88); K.snare2 = b;
  [b, d, n] = mk(0.07); sweep(d, n, 1750, 900, 300, 90, 0.7); noise(d, n, 150, 0.5, true, 0.6); norm(d, n, 0.8); K.rim = b;
  [b, d, n] = mk(0.34);                                          // palmas: cuatro golpes
  [0, 0.009, 0.018, 0.028].forEach((off, k) => {
    const o = Math.floor(off * sr);
    let l = 0;
    for (let i = o; i < n; i++) { const x = rnd(); l += (x - l) * 0.42; d[i] += (x - l) * Math.exp(-((i - o) / sr) * (k === 3 ? 13 : 90)) * 0.6; }
  });
  norm(d, n, 0.9); K.clap = b;
  [b, d, n] = mk(0.42); sweep(d, n, 230, 118, 26, 8.5, 1); noise(d, n, 200, 0.25, true, 0.4); norm(d, n, 0.92); K.tom = b;
  [b, d, n] = mk(0.06); noise(d, n, 120, 1, true, 0.82); metal(d, n, 3100, 6, 110, 0.5); norm(d, n, 0.72); K.hhc = b;
  [b, d, n] = mk(0.45); noise(d, n, 11, 1, true, 0.8); metal(d, n, 3100, 6, 9, 0.45); norm(d, n, 0.72); K.hho = b;
  [b, d, n] = mk(1.9); noise(d, n, 3.4, 1, true, 0.6); metal(d, n, 900, 8, 3.1, 0.75); norm(d, n, 0.8); K.crash = b;
  [b, d, n] = mk(1.5); noise(d, n, 6, 0.5, true, 0.72); metal(d, n, 1500, 8, 3.6, 1); norm(d, n, 0.7); K.ride = b;
  [b, d, n] = mk(0.7); metal(d, n, 2400, 5, 7, 1); noise(d, n, 90, 0.3, true, 0.8); norm(d, n, 0.72); K.bell = b;
  [b, d, n] = mk(0.36); noise(d, n, 16, 1, true, 0.88); metal(d, n, 5200, 6, 14, 0.55); norm(d, n, 0.68); K.tamb = b;
  [b, d, n] = mk(0.4);                                           // cencerro: dos cuadradas
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t * 9);
    d[i] = (Math.sign(Math.sin(2 * Math.PI * 542 * t)) * 0.5 + Math.sign(Math.sin(2 * Math.PI * 815 * t)) * 0.5) * e * 0.5;
  }
  norm(d, n, 0.8); K.cowbell = b;
  [b, d, n] = mk(0.09); sweep(d, n, 1250, 1150, 200, 46, 1); noise(d, n, 260, 0.2, true, 0.6); norm(d, n, 0.82); K.block = b;
  [b, d, n] = mk(0.14);
  { let l = 0; for (let i = 0; i < n; i++) { const x = rnd(); l += (x - l) * 0.55; const t = i / sr; d[i] = (x - l) * Math.min(1, t * 90) * Math.exp(-t * 26); } }
  norm(d, n, 0.62); K.shaker = b;
  [b, d, n] = mk(0.3); sweep(d, n, 340, 210, 40, 11, 1); noise(d, n, 260, 0.16, true, 0.45); norm(d, n, 0.88); K.conga = b;
  [b, d, n] = mk(1.6); metal(d, n, 4200, 5, 2.6, 1); norm(d, n, 0.5); K.triangle = b;
  [b, d, n] = mk(0.3); sweep(d, n, 900, 620, 55, 13, 1); norm(d, n, 0.7); K.whistle = b;
  [b, d, n] = mk(0.2);
  { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sign(Math.sin(2 * Math.PI * (55 + 40 * Math.sin(t * 180)) * t)) * Math.exp(-t * 12) * 0.4; } }
  norm(d, n, 0.7); K.guiro = b;
  return K;
}

/* ---------- secuenciador euclídeo ----------
   Reparto de Bresenham: equivalente al de Bjorklund salvo rotación, con la
   semilla ajustada para que el primer pulso caiga siempre en el paso 1. */
function euclid(pulses, steps) {
  const a = new Uint8Array(Math.max(1, steps | 0));
  const p = clamp(pulses | 0, 0, a.length);
  if (p === 0) return a;
  if (p >= a.length) { a.fill(1); return a; }
  let bucket = a.length - p;
  for (let i = 0; i < a.length; i++) {
    bucket += p;
    if (bucket >= a.length) { bucket -= a.length; a[i] = 1; }
  }
  return a;
}
/* Los instrumentos de una pista: el suyo y, si es una Cadena de instrumentos,
   los de sus ramas (RACKS · LOS EUCLÍDEOS DE DENTRO). */
function instsDePista(t) {
  if (!t || !t.inst) return [];
  return [t.inst].concat(devRamas(t.inst).map(rm => rm.inst).filter(Boolean));
}

/* Mapa General MIDI de percusión: nota, nombre, muestra base y transposición */
const GM_DRUMS = [
  [35, 'Bombo acústico', 'kick', -3], [36, 'Bombo 1', 'kick', 0], [37, 'Baqueta en aro', 'rim', 0],
  [38, 'Caja acústica', 'snare', 0], [39, 'Palmas', 'clap', 0], [40, 'Caja eléctrica', 'snare2', 0],
  [41, 'Tom grave 2', 'tom', -7], [42, 'Charles cerrado', 'hhc', 0], [43, 'Tom grave 1', 'tom', -5],
  [44, 'Charles pedal', 'hhc', -2], [45, 'Tom medio 2', 'tom', -2], [46, 'Charles abierto', 'hho', 0],
  [47, 'Tom medio 1', 'tom', 0], [48, 'Tom agudo 2', 'tom', 3], [49, 'Crash 1', 'crash', 0],
  [50, 'Tom agudo 1', 'tom', 5], [51, 'Ride 1', 'ride', 0], [52, 'Platillo chino', 'crash', -4],
  [53, 'Campana del ride', 'bell', 0], [54, 'Pandereta', 'tamb', 0], [55, 'Splash', 'crash', 7],
  [56, 'Cencerro', 'cowbell', 0], [57, 'Crash 2', 'crash', 2], [58, 'Vibraslap', 'tamb', -5],
  [59, 'Ride 2', 'ride', 3], [60, 'Bongo agudo', 'conga', 7], [61, 'Bongo grave', 'conga', 3],
  [62, 'Conga aguda apagada', 'conga', 2], [63, 'Conga aguda', 'conga', 0], [64, 'Conga grave', 'conga', -5],
  [65, 'Timbal agudo', 'tom', 7], [66, 'Timbal grave', 'tom', 2], [67, 'Agogo agudo', 'cowbell', 5],
  [68, 'Agogo grave', 'cowbell', 0], [69, 'Cabasa', 'shaker', 2], [70, 'Maracas', 'shaker', 0],
  [71, 'Silbato corto', 'whistle', 5], [72, 'Silbato largo', 'whistle', 0], [73, 'Güiro corto', 'guiro', 4],
  [74, 'Güiro largo', 'guiro', 0], [75, 'Claves', 'block', 4], [76, 'Bloque agudo', 'block', 2],
  [77, 'Bloque grave', 'block', -4], [78, 'Cuica apagada', 'guiro', 7], [79, 'Cuica abierta', 'guiro', 2],
  [80, 'Triángulo apagado', 'triangle', 0], [81, 'Triángulo abierto', 'triangle', -2]
];
const GM_CHOKE = { 42: 1, 44: 1, 46: 1, 71: 2, 72: 2, 73: 3, 74: 3, 78: 4, 79: 4, 80: 5, 81: 5 };
function drammarPad(note) {
  const g = GM_DRUMS.find(x => x[0] === note);
  return {
    src: { k: 'kit', id: g ? g[2] : 'kick' }, nom: g ? g[1] : 'Pad ' + note,
    pitch: g ? g[3] : 0, fine: 0, start: 0, rev: 0,
    lvl: 0, pan: 0, vsens: 1,
    // velocidad → tono y → corte del filtro; 0 = no toca nada, como antes
    vpit: 0, vcut: 0,
    // capas: vacío = una sola muestra, la de `src`. `rr` las recorre por turnos
    capas: null, rr: 0,
    atk: 0.001, dec: 0, rel: 0.05, mode: 0,
    ftype: 0, cut: 20000, res: 0.7, fenv: 0,
    choke: GM_CHOKE[note] || 0
  };
}


/* ----------------------------------------------------------------------------
   MODULOR · la tabla de parametros
   Se genera con un bucle porque las cuatro ranuras de cada clase son iguales y
   escribirlas a mano son 120 lineas en las que una errata no se ve. Los
   nombres LLEVAN el numero de ranura —«Timbre 2»— porque ese nombre es lo que
   sale en el selector de automatizacion, donde no hay seccion que lo situe.

   Las marcas `on` de cada ranura van `hidden`: no son un mando, son el estado
   de «esta ranura existe», y quien las mueve es el boton «+». Por eso tampoco
   piden nota en la guia.
   -------------------------------------------------------------------------- */
const MDL_TIPOS = ['Raids', 'FM', 'Aditivo', 'Acorde', 'FourMS', 'NPlethora', 'Wave'];
/* Se escriben como nombres y no en mayúsculas desde el 13-oct-2026, a
   petición de Lord Labsubs: son nombres —de un instrumento, de un aparato—,
   no rótulos de mando. El MCP los busca sin mirar mayúsculas. */
/* El sexto se llamó ROISE hasta el 13-oct-2026. Lo que se guarda es su
   número, así que cambiarle el nombre no toca ningún proyecto; el viejo
   sigue en el `busca` de la guía y el MCP lo entiende (`MCP_MDL_MOTOR_ANTES`). */
/* EL ORDEN DE ESTA LISTA NO ES DE GUSTO. Cada modelo se queda con las
   primeras N respuestas (`FIL_MOD_NT`), así que lo que no tiene todo el mundo
   tiene que ir al final: el PEINE sólo lo tiene el LIMPIO y por eso cierra. */
const MDL_FILTROS = ['PASO BAJO', 'PASO BANDA', 'PASO ALTO', 'PEINE'];
/* Los cinco modelos de filtro como los enseña Modulor: como nombres, igual
   que sus motores (13-oct-2026). `FIL_MODELOS` es la misma lista en el mismo
   orden, pero la comparten Filtr, Raids, Trashpler, FourMS y Romplakt, que
   siguen en mayúsculas: Lord Labsubs lo pidió sólo para Modulor. */
const MDL_FIL_NOMBRES = ['Limpio', 'Moog', '303', 'MS-20', 'SEM'];
const MDL_ENVS = ['ADSR', 'AD', 'LPG'];
const MDL_EFS = ['Plegador', 'Rectificador', 'Anillo', 'Moldeador'];
/* Como nombres desde el 13-oct-2026, como los motores; y las formas del LFO
   (`MDL_FORMAS`), lo mismo. Las envolventes son siglas y se quedan. */
/* Los rotulos de los tres mandos del efecto, uno por algoritmo, igual que
   `MDL_MACROS` con los osciladores: el mando es el mismo y lo que cambia es lo
   que significa. El tercero es la mezcla en los cuatro y no esta aqui. */
const MDL_EFMACROS = [
  ['Pliegues', 'Simetría'],        // PLEGADOR
  ['Sesgo', 'Suavidad'],           // RECTIFICADOR
  ['Frecuencia', 'Seguimiento'],   // ANILLO, donde el primero es `xfr`
  ['Empuje', 'Sesgo']              // MOLDEADOR
];
/* Y con que valores arranca cada uno. Un modulo recien puesto tiene que SONAR
   A ALGO —si no, no hay manera de saber que se ha puesto—, y el valor que hace
   eso no es el mismo en los cuatro: un rectificador lo hace con el sesgo a
   CERO, que es donde dobla la onda entera, y un plegador con la simetria en el
   CENTRO. Un solo valor de fabrica para los cuatro dejaba al rectificador
   entrando medio apagado. */
const MDL_EFDEF = [
  { xa: 50, xb: 50 },              // PLEGADOR: pliegues a medias, simetría centrada
  { xa: 0, xb: 20 },               // RECTIFICADOR: sesgo a cero = rectifica entera
  { xb: 0 },                       // ANILLO: sin seguimiento, con su frecuencia de ficha
  { xa: 60, xb: 50, xtb: 0 }       // MOLDEADOR: empuje alto —hay que recorrer la tabla— y sesgo al centro
];
const MDL_FORMAS = ['Seno', 'Triángulo', 'Diente', 'Cuadrada', 'Aleatorio'];
/* Los treinta programas de ROISE con el nombre que llevan en el Noise
   Plethora, que es como se buscan en su manual: la letra es el banco. */
const RZ_NOMBRES = ['RadioOhNo', 'Rwalk_SineFMFlange', 'xModRingSqr', 'xModRingSine', 'CrossModRing',
  'Resonoise', 'GrainGlitch', 'GrainGlitchII', 'GrainGlitchIII', 'Basurilla',
  'ClusterSaw', 'PwCluster', 'CrCluster2', 'SineFMcluster', 'TriFMcluster',
  'Primecluster', 'PrimeCnoise', 'FibonacciCluster', 'PartialCluster', 'PhasingCluster',
  'BasuraTotal', 'Atari', 'WalkingFilomena', 'S_H', 'ArrayOnTheRocks',
  'ExistenceIsPain', 'WhoKnows', 'SatanWorkout', 'Rwalk_BitCrushPW', 'Rwalk_LFree']
  .map((n, k) => 'ABC'[(k / 10) | 0] + (k % 10) + ' · ' + n);
})(); // ── fin de los nombres propios
