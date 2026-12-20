/* ============================================================================
   ELEMENTAL · la matriz y la ficha
   Los mandos son los del panel del módulo, de 0 a 100 %; con OMINOUS —el
   sintetizador escondido de Elements— los mismos mandos mueven otra cosa, y
   el panel los rotula con lo que hacen (`elmLayout`). Los índices de
   orígenes y destinos se guardan en los proyectos: lo nuevo, AL FINAL. Los
   destinos son los del worklet (`ELM_D_*`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { elmLayout, elmParams, grColor, grSel, grTodas, grAplicar, grParams, grLayout, grBuf, grNombre, grCargar, grConstruir, grNotas });
Object.defineProperties(globalThis, { ELM_SRC: { get: () => ELM_SRC, enumerable: true, configurable: true }, ELM_DST: { get: () => ELM_DST, enumerable: true, configurable: true }, ELM_DST_GRUPOS: { get: () => ELM_DST_GRUPOS, enumerable: true, configurable: true }, GR_ESF: { get: () => GR_ESF, enumerable: true, configurable: true }, GR_LETRAS: { get: () => GR_LETRAS, enumerable: true, configurable: true }, GR_ENV_NOM: { get: () => GR_ENV_NOM, enumerable: true, configurable: true }, GR_CON_NOM: { get: () => GR_CON_NOM, enumerable: true, configurable: true }, GR_TODAS: { get: () => GR_TODAS, enumerable: true, configurable: true } });
const ELM_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Velocidad', 'Nota', 'Aleatorio', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const ELM_DST = ['—', 'Tono', 'Contorno', 'Arco', 'Timbre del arco', 'Soplo', 'Flujo', 'Timbre del soplo',
  'Golpe', 'Mazo', 'Timbre del golpe', 'Geometría', 'Brillo', 'Decaimiento', 'Posición', 'Espacio',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3', 'Fuerza'];
const ELM_DST_GRUPOS = [
  ['', [0]],
  ['Excitador', [2, 19]],
  ['Arco', [3, 4]],
  ['Soplo', [5, 6, 7]],
  ['Golpe', [8, 9, 10]],
  ['Resonador', [11, 12, 13, 14]],
  ['Tono', [1]],
  ['Espacio', [15]],
  ['LFOs', [16, 17, 18]]
];
function elmModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS, sec: 'LFO' },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1, sec: 'LFO' },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN, sec: 'LFO' });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: ELM_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: ELM_SRC, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: ELM_DST.length - 1, d: 0, step: 1, sw: ELM_DST, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0, sec: 'MODULACIÓN' },
    mtxMultParam(k, [0, 1, 2], 'MODULACIÓN'));
  return l;
}
/* El panel, según el modelo. Con OMINOUS: dos osciladores FM con su
   realimentación, dos filtros y la espacialización del módulo. */
function elmLayout(dev) {
  const mdl = Math.round(+dev.params.mdl) || 0, om = mdl === 3;
  return [
    om ? { t: 'EXCITADOR', cols: [['env', 'vel'], [['arN', 'Desafinación'], ['arT', 'Realimentación']]] }
      : { t: 'EXCITADOR', cols: [['env', 'vel'], ['arN', 'arT']] },
    om ? { t: 'OSCILADOR 1', cols: [[['soN', 'Nivel'], ['soT', 'FM']], [['soF', 'Relación']]] }
      : { t: 'SOPLO', cols: [['soN', 'soT'], ['soF']] },
    om ? { t: 'OSCILADOR 2', cols: [[['goN', 'Nivel'], ['goT', 'FM']], [['goM', 'Relación']]] }
      : { t: 'GOLPE', cols: [['goN', 'goT'], ['goM']] },
    om ? { t: 'FILTRO', sw: ['mdl'], swDer: 1, cols: [[['geo', 'Modo'], ['bri', 'Corte']], [['amo', 'Envolvente'], ['pos', 'Distancia']]] }
      : { t: 'RESONADOR', sw: ['mdl'], swDer: 1, cols: [[elmGeo(mdl), 'bri'], ['amo', 'pos']] },
    { t: 'TONO', cols: [['oct', 'fino'], ['voc', 'mpr']] },
    { t: 'ESPACIO', sw: ['frz'], swDer: 1, cols: [['spc', 'uni']] },
    { t: 'LFO', lfos: [1, 2, 3] },
    { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: ELM_DST_GRUPOS } },
    { t: 'SALIDA', cols: [['vol']] }
  ];
}
function elmParams() {
  const pc = (k, n, d, sec, corto) => corto ? { k, n, corto, min: 0, max: 100, d, format: elmPc, sec } : { k, n, min: 0, max: 100, d, format: elmPc, sec };
  return [
    pc('env', 'Contorno', 100, 'EXCITADOR'),
    { k: 'vel', n: 'Velocidad', min: 0, max: 100, d: 50, format: elmPc, sec: 'EXCITADOR' },
    pc('arN', 'Arco', 0, 'EXCITADOR'), pc('arT', 'Timbre del arco', 50, 'EXCITADOR', 'Timbre'),
    pc('soN', 'Soplo', 0, 'SOPLO'), pc('soF', 'Flujo', 50, 'SOPLO'), pc('soT', 'Timbre del soplo', 50, 'SOPLO', 'Timbre'),
    pc('goN', 'Golpe', 80, 'GOLPE'), pc('goM', 'Mazo', 50, 'GOLPE'), pc('goT', 'Timbre del golpe', 50, 'GOLPE', 'Timbre'),
    { k: 'mdl', n: 'Modelo', min: 0, max: 3, d: 0, step: 1, sw: ELM_MODELOS, sinApagado: 1, sec: 'RESONADOR',
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    pc('geo', 'Geometría', 20, 'RESONADOR'), pc('bri', 'Brillo', 50, 'RESONADOR'),
    pc('amo', 'Decaimiento', 25, 'RESONADOR'), pc('pos', 'Posición', 30, 'RESONADOR'),
    { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'TONO' },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'TONO' },
    { k: 'voc', n: 'Voces', min: 1, max: 4, d: 1, step: 1, sec: 'TONO' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'TONO' },
    pc('spc', 'Espacio', 50, 'ESPACIO'),
    { k: 'frz', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'], sec: 'ESPACIO' },
    { k: 'uni', n: 'Unidad', min: 0, max: 255, d: 0, step: 1, format: elmUnidad, sec: 'ESPACIO' },
    ...elmModParams(),
    { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB', sec: 'SALIDA' }];
}

/* ============================================================================
   GRANULIZER · la ficha y el asa
   ----------------------------------------------------------------------------
   Cuatro esferas, cada una una voz granular con su muestra, que ruedan y chocan
   en una mesa cuadrada (el procesador, en el banner GRANULIZER del worklet).
   Suena cuando DAWning está en marcha: no hace falta ninguna nota, y las notas
   que lleguen no hacen nada. Por eso declara `transporte` en su asa.
   Los mandos de cada esfera van con su número detrás —`tam1`…`tam4`— y el panel
   enseña los de la esfera elegida (`sel`, escondido, como en Chompler). Las
   muestras viven en `params.pads` (`{1…4: {nom, src: {k:'buf', id}}}`), la
   forma que ya cuentan guardar, liberar, revincular y leer del disco; un preset
   no las lleva (`PRESET_PAD_INSTANCIA`).
   ========================================================================== */
const GR_ESF = 4;
const GR_LETRAS = ['A', 'B', 'C', 'D'];
/* Los colores de las esferas son cuatro de la paleta de las pistas, que
   `colPista` traduce en Atari y Amiga: ámbar, cian, morado y verde. */
const GR_COLOR_I = [0, 1, 3, 4];
const GR_INI_UI = [[0.24, 0.24], [0.76, 0.24], [0.24, 0.76], [0.76, 0.76]];
const GR_ENV_NOM = ['Gauss', 'Hann', 'Triángulo', 'Percusiva', 'Creciente', 'Tukey'];
const GR_CON_NOM = ['Unísono', 'Octavas', 'Quintas', 'Cuartas', 'Tríada menor', 'Tríada mayor',
  'Frigio', 'Serie armónica', 'Pentatónica', 'Racimo'];
function grColor(i) { return colPista(TRACK_COLORS[GR_COLOR_I[i] || 0]); }
/* `sel` de 1 a 4 es una esfera; 5 (`GR_TODAS`) son las cuatro a la vez: el
   panel enseña los mandos de la A y lo que se toque va a las cuatro. */
const GR_TODAS = GR_ESF + 1;
const GR_COMUNES = ['son', 'ini', 'fin', 'env', 'tam', 'den', 'niv', 'avn', 'tra', 'fino', 'can', 'con', 'ext', 'anc', 'fija'];
function grSel(dev) { return Math.max(1, Math.min(GR_TODAS, Math.round(+(dev && dev.params && dev.params.sel) || 1))); }
function grTodas(dev) { return grSel(dev) === GR_TODAS; }
/* La esfera cuyos mandos enseña el panel: la elegida, o la A con las cuatro. */
function grVista(dev) { return grTodas(dev) ? 1 : grSel(dev); }
/* Lo que toca el panel pasa por aquí (`aplicar` de la ficha): con las cuatro
   elegidas, un mando de la A se copia a la B, la C y la D. La posición y el
   resto, no. Va dentro del mismo gesto, así que es un paso de deshacer. */
function grAplicar(dev, k, v, ap) {
  const m = /^([a-z]+)1$/.exec(k);
  if (grTodas(dev) && m && GR_COMUNES.includes(m[1]))
    for (let s = 2; s <= GR_ESF; s++) { dev.params[m[1] + s] = v; ap(m[1] + s, v); }
  ap(k, v);
}
/* Los mandos de una esfera. El nombre lleva la letra: es lo que lee el carril
   de automatización, que no sabe qué esfera enseña el panel. */
function grParamsEsfera(s) {
  const L = GR_LETRAS[s - 1], sec = 'ESFERA ' + L;
  return [
    { k: 'son' + s, n: 'Suena ' + L, min: 0, max: 1, d: 1, step: 1, sw: ['CALLA', 'SUENA'], sec },
    { k: 'ini' + s, n: 'Inicio ' + L, min: 0, max: 100, d: 0, u: ' %', sec },
    { k: 'fin' + s, n: 'Fin ' + L, min: 0, max: 100, d: 100, u: ' %', sec },
    { k: 'env' + s, n: 'Envolvente ' + L, min: 0, max: GR_ENV_NOM.length - 1, d: 0, step: 1, sec,
      format: v => T(GR_ENV_NOM[Math.max(0, Math.min(GR_ENV_NOM.length - 1, Math.round(v)))]) },
    { k: 'tam' + s, n: 'Grano ' + L, min: 5, max: 1000, d: 120, u: ' ms', log: 1, sec },
    { k: 'den' + s, n: 'Densidad ' + L, min: 0.5, max: 240, d: 12, u: ' /s', log: 1, sec },
    { k: 'niv' + s, n: 'Nivel ' + L, min: -36, max: 6, d: -2, u: ' dB', sec },
    { k: 'avn' + s, n: 'Avance ' + L, min: -200, max: 200, d: 100, u: ' %', sec },
    { k: 'tra' + s, n: 'Semitonos ' + L, min: -24, max: 24, d: 0, step: 1, u: ' st', sec },
    { k: 'fino' + s, n: 'Fino ' + L, min: -100, max: 100, d: 0, u: ' ct', sec },
    { k: 'can' + s, n: 'Cantidad ' + L, min: 0, max: 100, d: 35, u: ' %', sec },
    { k: 'con' + s, n: 'Constelación ' + L, min: 0, max: GR_CON_NOM.length - 1, d: 0, step: 1, sec,
      format: v => T(GR_CON_NOM[Math.max(0, Math.min(GR_CON_NOM.length - 1, Math.round(v)))]) },
    { k: 'ext' + s, n: 'Extensión ' + L, min: 1, max: 4, d: 1, step: 1, u: ' oct', sec },
    { k: 'anc' + s, n: 'Anchura ' + L, min: 0, max: 200, d: 100, u: ' %', sec },
    { k: 'fija' + s, n: 'Fija ' + L, min: 0, max: 1, d: 0, step: 1, sw: ['SUELTA', 'FIJA'], sinApagado: 1, sec },
    /* Dónde sale la esfera cada vez que DAWning arranca. Se pone arrastrándola
       en el visor con el transporte parado. */
    { k: 'px' + s, n: 'Posición X ' + L, min: 0, max: 1, d: GR_INI_UI[s - 1][0], hidden: 1, noauto: 1, sec },
    { k: 'py' + s, n: 'Posición Y ' + L, min: 0, max: 1, d: GR_INI_UI[s - 1][1], hidden: 1, noauto: 1, sec }
  ];
}
function grParams() {
  const p = [];
  for (let s = 1; s <= GR_ESF; s++) p.push(...grParamsEsfera(s));
  p.push(
    { k: 'vel', n: 'Velocidad mesa', min: 0, max: 2, d: 0.35, u: ' ×', sec: 'ESPACIO' },
    { k: 'dop', n: 'Doppler', min: 0, max: 100, d: 35, u: ' %', sec: 'ESPACIO' },
    { k: 'reb', n: 'Rebote', min: 0.5, max: 1, d: 0.98, sec: 'ESPACIO' },
    { k: 'der', n: 'Deriva', min: 0, max: 100, d: 12, u: ' %', sec: 'ESPACIO' },
    { k: 'vol', n: 'Volumen', min: -36, max: 6, d: 0, u: ' dB', sec: 'SALIDA' },
    { k: 'sel', n: 'Esfera', min: 1, max: GR_ESF + 1, d: 1, step: 1, hidden: 1, noauto: 1 },
    { k: 'pads', n: 'Pads', d: {}, hidden: 1 }
  );
  return p;
}
function grLayout(dev) {
  const s = grVista(dev), L = grTodas(dev) ? 'A–D' : GR_LETRAS[s - 1], k = x => x + s;
  const tit = t => T(t) + ' · ' + L;
  return [
    { t: 'ESFERAS', propio: grVisor, bloque: 1 },
    { t: tit('MUESTRA'), sw: [k('son')], propio: (d, ap) => grMuestra(d, ap, s), propioLado: 1, cols: [[k('ini'), k('fin')]] },
    { t: tit('GRANO'), selBarra: 1, elige: { k: k('env'), opts: () => GR_ENV_NOM.map((n, i) => [i, T(n)]) },
      cols: [[k('tam'), k('den')], [k('niv')]] },
    { t: tit('CABEZAL'), cols: [[k('avn')]] },
    { t: tit('TRANSPOSICIÓN'), cols: [[k('tra'), k('fino')]] },
    { t: tit('DISPERSIÓN'), selBarra: 1, elige: { k: k('con'), opts: () => GR_CON_NOM.map((n, i) => [i, T(n)]) },
      cols: [[k('can'), k('ext')], [k('anc')]] },
    { t: 'ESPACIO', sw: [k('fija')], cols: [['vel', 'dop'], ['reb', 'der']] },
    { t: 'SALIDA', cols: [['vol']] }
  ];
}
/* La muestra de una esfera, o ninguna. */
function grBuf(dev, s) {
  const pd = dev.params.pads && dev.params.pads[s];
  return pd && pd.src && pd.src.k === 'buf' && pd.src.id ? pd.src.id : null;
}
function grNombre(dev, s) { const id = grBuf(dev, s); return id && BUFNAMES.get(id) ? BUFNAMES.get(id) : null; }
function grCargar(dev, id, s) {
  H.push();
  const pads = dev.params.pads = Object.assign({}, dev.params.pads || {});
  const cuales = grTodas(dev) ? [1, 2, 3, 4] : [s];
  for (const q of cuales) {
    if (id) pads[q] = { nom: BUFNAMES.get(id) || ('Esfera ' + GR_LETRAS[q - 1]), src: { k: 'buf', id } };
    else delete pads[q];
  }
  E.rehacerDev(dev); renderAll();    // UN CAMBIO, SU PISTA: sólo su instrumento
  if (id) toast(BUFNAMES.get(id) + ' → Granulizer · ' + (grTodas(dev) ? T('Las cuatro esferas') : T('Esfera ' + GR_LETRAS[s - 1])));
}
function grConstruir(ctx) {
  const p0 = {};
  INSTS.granulizer.p.forEach(x => { if (typeof x.d === 'number') p0[x.k] = x.d; });
  const node = nuevoWorklet(ctx, 'granulizer-proc', {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
    processorOptions: { vivo: !esFueraDeLinea(ctx), p: p0 }
  });
  const st = {};
  let BUFS = null;
  const hechas = new Map();
  const manda = (s, b) => {
    if (!b) { node.port.postMessage({ t: 'muestra', s: s - 1, L: null }); return; }
    const L = b.getChannelData(0).slice(), R = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : null;
    node.port.postMessage({ t: 'muestra', s: s - 1, L, R, sr: b.sampleRate }, R ? [L.buffer, R.buffer] : [L.buffer]);
  };
  const entregar = () => {
    const dev = h._dev; if (!dev || !BUFS) return;
    for (let s = 1; s <= GR_ESF; s++) {
      const id = grBuf(dev, s);
      if (id && !BUFS.has(id)) continue;                                 // llegará al registrarse
      if (id && BUFS.get(id).disco) { clipDiscoAMemoria(id); continue; } // del disco: a memoria, y llegará
      if ((hechas.has(s) ? hechas.get(s) : null) === id) continue;
      hechas.set(s, id); manda(s, id ? BUFS.get(id) : null);
    }
  };
  const h = {
    out: node, node, st, est: null, ch: [],
    setBuffers(m) { BUFS = m; entregar(); },
    set(k, v) {
      st[k] = v;
      if (k === 'pads') { entregar(); return; }
      if (k === 'sel' || typeof v !== 'number' && isNaN(+v)) return;
      node.port.postMessage({ t: 'p', k, v: +v });
    },
    /* Las notas no hacen nada: Granulizer suena con el transporte. */
    noteOn() { return null; },
    noteOff() { },
    panic() { node.port.postMessage({ t: 'panic' }); },
    transporte(a) { node.port.postMessage({ t: 'tr', on: a.on, ct: a.t }); },
    /* El puntero lleva una esfera por la mesa (el visor). */
    arrastre(i, x, y, vx, vy, suelta) { node.port.postMessage({ t: 'arr', i, x, y, vx, vy, suelta: !!suelta }); }
  };
  node.port.onmessage = e => {
    const m = e.data; if (!m || m.t !== 'est') return;
    h.est = m.e; h.on = m.on;
    if (m.ch) { const c = m.ch; for (let i = 0; i + 3 < c.length; i += 4) h.ch.push({ i: c[i], pan: c[i + 1], st: c[i + 2], atras: c[i + 3] < 0 }); if (h.ch.length > 200) h.ch.splice(0, h.ch.length - 200); }
  };
  return h;
}
/* Las notas de la guía: los mandos de las cuatro esferas son el mismo con su
   letra, así que se generan. */
function grNotas(lg) {
  const N = {
    es: {
      son: 'SUENA deja sonar la esfera; CALLA la silencia y sigue rodando.',
      ini: 'Dónde empieza la región que recorre el cabezal, en porcentaje de la muestra.',
      fin: 'Dónde acaba la región. Los granos leen siempre dentro de ella.',
      env: 'La forma de cada grano: Gauss, Hann, Triángulo, Percusiva (ataque seco), Creciente (al revés) o Tukey (casi plana, con bordes suaves).',
      tam: 'Lo que dura cada grano, de 5 ms a 1 s. Por debajo de 30 ms el material se vuelve textura; por encima de 200 ms se reconoce la fuente.',
      den: 'Granos por segundo, de 0,5 a 240. El nivel se compensa al espesar la nube.',
      niv: 'Nivel de la esfera, de −36 a +6 dB.',
      avn: 'A qué velocidad recorre el cabezal la región: 100 % es la de la muestra, 0 % la congela y en negativo va hacia atrás.',
      tra: 'Transposición de todos los granos de la esfera, en semitonos.',
      fino: 'Afinación fina, en centésimas.',
      can: 'Qué parte de los granos se desvía de la fundamental hacia los grados de la constelación, y cuánto se abren por el estéreo y por delante y detrás del cabezal.',
      con: 'Los grados por los que se reparten los granos: unísono, octavas, quintas, cuartas, tríadas menor y mayor, frigio, serie armónica, pentatónica o racimo microtonal.',
      ext: 'En cuántas octavas se reparten esos grados, con sesgo hacia arriba.',
      anc: 'Anchura estéreo: 0 % es mono, 100 % lo de siempre y por encima se abre. Los graves se quedan en el centro.',
      fija: 'FIJA ancla la esfera: no rueda y las demás rebotan en ella como en una pared.',
      vel: 'A qué velocidad ruedan las esferas, de 0 (quietas) a 2×.',
      dop: 'Cuánto cambia la altura al acercarse o alejarse del centro, donde está el oyente.',
      reb: 'Cuánta energía conservan al chocar: a 1,00 no se paran nunca.',
      der: 'Empujones al azar del tapete: tuercen las trayectorias.',
      vol: 'Nivel de salida del instrumento.'
    },
    en: {
      son: 'PLAYS lets the sphere sound; MUTED silences it and it keeps rolling.',
      ini: 'Where the region the head travels starts, as a percentage of the sample.',
      fin: 'Where the region ends. Grains always read inside it.',
      env: 'The shape of each grain: Gauss, Hann, Triangle, Percussive (sharp attack), Swell (the reverse) or Tukey (almost flat, with soft edges).',
      tam: 'How long each grain lasts, from 5 ms to 1 s. Below 30 ms the material becomes texture; above 200 ms the source is recognisable.',
      den: 'Grains per second, from 0.5 to 240. The level is compensated as the cloud thickens.',
      niv: 'Level of the sphere, from −36 to +6 dB.',
      avn: 'How fast the head travels the region: 100 % is the sample\'s own speed, 0 % freezes it and negative goes backwards.',
      tra: 'Transposition of every grain of the sphere, in semitones.',
      fino: 'Fine tuning, in cents.',
      can: 'How many grains leave the root for the degrees of the constellation, and how far they spread across the stereo field and ahead of and behind the head.',
      con: 'The degrees the grains are spread over: unison, octaves, fifths, fourths, minor and major triads, Phrygian, harmonic series, pentatonic or microtonal cluster.',
      ext: 'Over how many octaves those degrees are spread, biased upwards.',
      anc: 'Stereo width: 0 % is mono, 100 % as it is and above that it opens up. The lows stay in the centre.',
      fija: 'FIXED anchors the sphere: it does not roll and the others bounce off it as off a wall.',
      vel: 'How fast the spheres roll, from 0 (still) to 2×.',
      dop: 'How much the pitch shifts as a sphere moves towards or away from the centre, where the listener is.',
      reb: 'How much energy they keep when they collide: at 1.00 they never stop.',
      der: 'Random nudges from the table: they bend the paths.',
      vol: 'Output level of the instrument.'
    },
    ca: {
      son: 'SONA deixa sonar l\'esfera; CALLA la silencia i continua rodolant.',
      ini: 'On comença la regió que recorre el capçal, en percentatge de la mostra.',
      fin: 'On acaba la regió. Els grans llegeixen sempre a dins.',
      env: 'La forma de cada gra: Gauss, Hann, Triangle, Percussiva (atac sec), Creixent (al revés) o Tukey (gairebé plana, amb vores suaus).',
      tam: 'El que dura cada gra, de 5 ms a 1 s. Per sota de 30 ms el material es torna textura; per sobre de 200 ms es reconeix la font.',
      den: 'Grans per segon, de 0,5 a 240. El nivell es compensa quan el núvol s\'espesseix.',
      niv: 'Nivell de l\'esfera, de −36 a +6 dB.',
      avn: 'A quina velocitat recorre el capçal la regió: 100 % és la de la mostra, 0 % la congela i en negatiu va enrere.',
      tra: 'Transposició de tots els grans de l\'esfera, en semitons.',
      fino: 'Afinació fina, en cèntims.',
      can: 'Quina part dels grans es desvia de la fonamental cap als graus de la constel·lació, i quant s\'obren per l\'estèreo i per davant i darrere del capçal.',
      con: 'Els graus pels quals es reparteixen els grans: uníson, octaves, quintes, quartes, tríades menor i major, frigi, sèrie harmònica, pentatònica o raïm microtonal.',
      ext: 'En quantes octaves es reparteixen aquests graus, amb biaix cap amunt.',
      anc: 'Amplada estèreo: 0 % és mono, 100 % el de sempre i per sobre s\'obre. Els greus es queden al centre.',
      fija: 'FIXA ancora l\'esfera: no rodola i les altres hi reboten com en una paret.',
      vel: 'A quina velocitat rodolen les esferes, de 0 (quietes) a 2×.',
      dop: 'Quant canvia l\'alçada en acostar-se o allunyar-se del centre, on hi ha l\'oient.',
      reb: 'Quanta energia conserven en xocar: a 1,00 no s\'aturen mai.',
      der: 'Empentes a l\'atzar del tapet: torcen les trajectòries.',
      vol: 'Nivell de sortida de l\'instrument.'
    }
  }[lg || 'es'];
  const o = {};
  for (let s = 1; s <= GR_ESF; s++) ['son', 'ini', 'fin', 'env', 'tam', 'den', 'niv', 'avn', 'tra', 'fino', 'can', 'con', 'ext', 'anc', 'fija'].forEach(k => o[k + s] = N[k]);
  ['vel', 'dop', 'reb', 'der', 'vol'].forEach(k => o[k] = N[k]);
  return o;
}

})(); // ── fin de los nombres propios
