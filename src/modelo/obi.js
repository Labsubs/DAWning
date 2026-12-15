/* ============================================================================
   OBI · el patch, el panel y los .fxp
   Los 104 parámetros del motor (OBI · EL MOTOR del worklet), en el orden de
   sus .fxp. El motor los quiere todos entre 0 y 1; aquí cada uno guarda lo
   que se lee mejor en el panel y en la automatización:
     · los continuos, ese mismo 0…1, y su rótulo dice la unidad (Hz, ms, %,
       dB, semitonos) con la curva del motor;
     · los enteros —voces, transposición, rango de inflexión, modos— y los
       conmutadores, su número (`n` lo pasa a 0…1).
   Del .fxp: un OB-Xf guarda los valores 0…1 por su nombre en un XML (`VC2!`
   + largo + texto); un OB-Xd, sus 80 parámetros por número, y se traducen
   con las mismas cuentas que el importador del programa original
   (`obiDeObxd`, de `src/state/ObxdImporter.cpp`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { obiNorm, obiDeNorm, obiParams, obiLayout, obiEnvFiltro, obiEnvAmp, obiLeerFx, obiEscribirFxp, obiNotasGuia });
Object.defineProperties(globalThis, { OBI_P: { get: () => OBI_P, enumerable: true, configurable: true }, OBI_IDX: { get: () => OBI_IDX, enumerable: true, configurable: true }, OBI_DEF: { get: () => OBI_DEF, enumerable: true, configurable: true }, OBI_MD: { get: () => OBI_MD, enumerable: true, configurable: true } });
const OBI_SYNC = ['4/1', '3/1', '2/1', '1/1 D', '1/1', '1/2 D', '1/1 T', '1/2', '1/4 D', '1/2 T', '1/4', '1/8 D', '1/4 T', '1/8', '1/16 D', '1/8 T', '1/16', '1/32 D', '1/16 T', '1/32', '1/32 T'];
const OBI_XP = ['LP4', 'LP3', 'LP2', 'LP1', 'HP3', 'HP2', 'HP1', 'BP4', 'BP2', 'N2', 'PH3', 'HP2+LP1', 'HP3+LP1', 'N2+LP1', 'PH3+LP1'];
/* La curva de los mandos del motor: logsc(v, mín, máx, caída). */
const obiLog = (v, lo, hi, r) => ((Math.exp(v * Math.log(r + 1)) - 1) / r) * (hi - lo) + lo;
const obiMs = lo => v => { const ms = obiLog(v, lo, 60000, 900); return ms >= 1000 ? (ms / 1000).toFixed(ms >= 10000 ? 1 : 2) + ' s' : ms.toFixed(ms < 10 ? 1 : 0) + ' ms'; };
const obiPct = v => Math.round(v * 100) + ' %';
const obiDb = v => v <= 0.0005 ? '−∞ dB' : (60 * Math.log10(v)).toFixed(1) + ' dB';
const obiSt = v => { const x = -24 + 48 * v; return (x > 0.005 ? '+' : '') + x.toFixed(2) + ' st'; };
const obiPan = v => { const x = Math.round((v * 2 - 1) * 100); return x === 0 ? 'C' : Math.abs(x) + (x < 0 ? ' L' : ' R'); };
const obiOnda = (a, b) => v => { const x = Math.round((v * 2 - 1) * 100); return x === 0 ? 'DC' : Math.abs(x) + ' % ' + (x < 0 ? a : b); };
/* La velocidad de un LFO: en hercios o, sincronizado, la figura. */
const obiRitmo = sinc => (v, dev) => {
  if (dev && dev.params && +dev.params[sinc] > 0.5) return OBI_SYNC[Math.max(0, Math.min(20, Math.floor(Math.max(0, Math.min(1, v)) * 20)))];
  const hz = obiLog(v, 0, 250, 3775); return (hz < 10 ? hz.toFixed(2) : hz.toFixed(1)) + ' Hz';
};
/* [clave, nombre en el .fxp, tipo]. Tipo: 'c' continuo 0…1 (con su rótulo),
   'b' conmutador, o [mín, máx] para un entero. */
const OBI_P = [
  ['vol', 'Volume', 'c'], ['trn', 'Transpose', [-24, 24]], ['afi', 'Tune', [-100, 100]], ['voc', 'Polyphony', [1, 32]],
  ['hq', 'HQMode', 'b'], ['uvo', 'UnisonVoices', [1, 32]], ['por', 'Portamento', 'c'], ['uni', 'Unison', 'b'],
  ['udt', 'UnisonDetune', 'c'], ['leg', 'EnvLegatoMode', [0, 3]], ['pri', 'NotePriority', [0, 2]], ['rea', 'VoiceReassign', 'b'],
  ['p1', 'Osc1Pitch', 'c'], ['det', 'Osc2Detune', 'c'], ['p2', 'Osc2Pitch', 'c'], ['kt2', 'Osc2Keytrack', 'b'],
  ['s1', 'Osc1SawWave', 'b'], ['q1', 'Osc1PulseWave', 'b'], ['s2', 'Osc2SawWave', 'b'], ['q2', 'Osc2PulseWave', 'b'],
  ['pw', 'OscPW', 'c'], ['pwo', 'Osc2PWOffset', 'c'], ['ept', 'EnvToPitchAmount', 'c'], ['epb', 'EnvToPitchBothOscs', 'b'],
  ['epi', 'EnvToPitchInvert', 'b'], ['ewa', 'EnvToPWAmount', 'c'], ['ewb', 'EnvToPWBothOscs', 'b'], ['ewi', 'EnvToPWInvert', 'b'],
  ['xm', 'OscCrossmod', 'c'], ['snc', 'OscSync', 'b'], ['bri', 'OscBrightness', 'c'], ['m1', 'Osc1Mix', 'c'],
  ['m2', 'Osc2Mix', 'c'], ['rm', 'RingModMix', 'c'], ['rui', 'NoiseMix', 'c'], ['rc', 'NoiseColor', [0, 2]],
  ['pbu', 'PitchBendUp', [0, 48]], ['pbd', 'PitchBendDown', [0, 48]], ['b2', 'BendOsc2Only', 'b'], ['vw', 'VibratoWave', 'b'],
  ['vr', 'VibratoRate', 'c'], ['cut', 'FilterCutoff', 'c'], ['res', 'FilterResonance', 'c'], ['fea', 'FilterEnvAmount', 'c'],
  ['kf', 'FilterKeyFollow', 'c'], ['mm', 'FilterMode', 'c'], ['bp', 'Filter2PoleBPBlend', 'b'], ['psh', 'Filter2PolePush', 'b'],
  ['f4', 'Filter4PoleMode', 'b'], ['xp', 'Filter4PoleXpander', 'b'], ['xpm', 'FilterXpanderMode', [0, 14]]
];
/* Los dos LFO del motor son LFO A y LFO B (claves la…, lb…): l1…l3 y LFO 1 ·
   2 · 3 son los de la matriz (MATRIZ DE LOS MOTORES COMPILADOS). */
const obiLk = n => n === '1' ? 'la' : 'lb', obiLn = n => n === '1' ? 'A' : 'B';
['1', '2'].forEach(n => OBI_P.push(
  [obiLk(n) + 's', 'LFO' + n + 'TempoSync', 'b'], [obiLk(n) + 'r', 'LFO' + n + 'Rate', 'c'], [obiLk(n) + 'a', 'LFO' + n + 'ModAmount1', 'c'],
  [obiLk(n) + 'b', 'LFO' + n + 'ModAmount2', 'c'], [obiLk(n) + 'w1', 'LFO' + n + 'Wave1', 'c'], [obiLk(n) + 'w2', 'LFO' + n + 'Wave2', 'c'],
  [obiLk(n) + 'w3', 'LFO' + n + 'Wave3', 'c'], [obiLk(n) + 'pw', 'LFO' + n + 'PW', 'c'], [obiLk(n) + 'o1', 'LFO' + n + 'ToOsc1Pitch', [0, 2]],
  [obiLk(n) + 'o2', 'LFO' + n + 'ToOsc2Pitch', [0, 2]], [obiLk(n) + 'f', 'LFO' + n + 'ToFilterCutoff', [0, 2]], [obiLk(n) + 'p1', 'LFO' + n + 'ToOsc1PW', [0, 2]],
  [obiLk(n) + 'p2', 'LFO' + n + 'ToOsc2PW', [0, 2]], [obiLk(n) + 'v', 'LFO' + n + 'ToVolume', [0, 2]]));
OBI_P.push(
  ['fa', 'FilterEnvAttack', 'c'], ['fd', 'FilterEnvDecay', 'c'], ['fs', 'FilterEnvSustain', 'c'], ['fr', 'FilterEnvRelease', 'c'],
  ['fc', 'FilterEnvAttackCurve', 'c'], ['fv', 'VelToFilterEnv', 'c'], ['fei', 'FilterEnvInvert', 'b'],
  ['aa', 'AmpEnvAttack', 'c'], ['ad', 'AmpEnvDecay', 'c'], ['as', 'AmpEnvSustain', 'c'], ['ar', 'AmpEnvRelease', 'c'],
  ['ac', 'AmpEnvAttackCurve', 'c'], ['av', 'VelToAmpEnv', 'c'],
  ['vp', 'PortamentoSlop', 'c'], ['vf', 'FilterSlop', 'c'], ['ve', 'EnvelopeSlop', 'c'], ['vl', 'LevelSlop', 'c']);
for (let i = 1; i <= 8; i++) OBI_P.push(['pn' + i, 'PanVoice' + i, 'c']);
const OBI_NP = OBI_P.length;   // 104, los del motor
const OBI_IDX = {}, OBI_ID = {};
OBI_P.forEach(([k, id], i) => { OBI_IDX[k] = i; OBI_ID[id] = i; });
/* El valor guardado → el 0…1 del motor. */
function obiNorm(i, v) {
  const t = OBI_P[i][2]; v = +v || 0;
  if (t === 'c') return Math.max(0, Math.min(1, v));
  if (t === 'b') return v > 0.5 ? 1 : 0;
  const [lo, hi] = t; return (Math.max(lo, Math.min(hi, Math.round(v))) - lo) / (hi - lo);
}
/* Y al revés: lo que trae un .fxp → el valor guardado. */
function obiDeNorm(i, x) {
  const t = OBI_P[i][2]; x = Math.max(0, Math.min(1, +x || 0));
  if (t === 'c') return Math.round(x * 1e5) / 1e5;
  if (t === 'b') return x > 0.5 ? 1 : 0;
  const [lo, hi] = t;
  /* Polifonía y voces de unísono: el motor cuenta 1 + ⌊v·32⌋. */
  if (hi === 32) return Math.max(1, Math.min(32, 1 + Math.floor(x * 32 + 1e-6)));
  /* El legato y la prioridad, el motor los trunca; el color del ruido va por tercios. */
  const k = OBI_P[i][0];
  if (k === 'leg' || k === 'pri') return Math.min(hi, Math.floor(x * hi + 1e-6));
  if (k === 'rc') return x < 1 / 3 ? 0 : x < 2 / 3 ? 1 : 2;
  return lo + Math.round(x * (hi - lo));
}
const OBI_DEF = [0.5, 0, 0, 8, 0, 8, 0, 0, 0.25, 0, 0, 0, 0.5, 0, 0.5, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 2, 2, 0, 0, 0.3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0.5, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
/* Lo que se lee en los mandos y su sección. [clave, nombre, corto, sección,
   rótulo o conmutador]. Un conmutador de tres posiciones —los destinos de los
   LFO— va apagado, encendido o invertido. */
const OBI_TRI = (a) => [a, a, a + ' INV.'];
const OBI_UI = {
  vol: ['Volumen', null, 'SALIDA', obiPct], trn: ['Transposición', 'Transp.', 'AFINACIÓN', v => (v > 0 ? '+' : '') + Math.round(v) + ' st'],
  afi: ['Afinación', null, 'AFINACIÓN', v => (v > 0 ? '+' : '') + Math.round(v) + ' ct'],
  voc: ['Voces', null, 'VOCES', v => String(Math.round(v))], hq: ['Alta calidad', null, 'VOCES', ['HQ', 'HQ']],
  uvo: ['Voces de unísono', 'Unísono', 'VOCES', v => String(Math.round(v))], por: ['Portamento', null, 'VOCES', obiPct],
  uni: ['Unísono', null, 'VOCES', ['UNÍSONO', 'UNÍSONO']], udt: ['Desafinación del unísono', 'Desaf. unís.', 'VOCES', obiPct],
  leg: ['Legato de las envolventes', null, 'VOCES', ['LEGATO LAS DOS', 'LEGATO FILTRO', 'LEGATO AMPLITUD', 'REDISPARO']],
  pri: ['Prioridad de nota', null, 'VOCES', ['ÚLTIMA', 'GRAVE', 'AGUDA']], rea: ['Reasignar voces', null, 'VOCES', ['REASIGNA', 'REASIGNA']],
  p1: ['Osc 1 · Tono', 'Tono 1', 'OSCILADORES', obiSt], det: ['Osc 2 · Desafinación', 'Desafin.', 'OSCILADORES', v => obiLog(v, 0.1, 60, 0.001).toFixed(1) + ' ct'],
  p2: ['Osc 2 · Tono', 'Tono 2', 'OSCILADORES', obiSt], kt2: ['Osc 2 · Sigue al teclado', null, 'OSCILADORES', ['OSC 2 FIJO', 'OSC 2 TECLADO']],
  s1: ['Osc 1 · Sierra', null, 'OSCILADORES', ['SIERRA 1', 'SIERRA 1']], q1: ['Osc 1 · Pulso', null, 'OSCILADORES', ['PULSO 1', 'PULSO 1']],
  s2: ['Osc 2 · Sierra', null, 'OSCILADORES', ['SIERRA 2', 'SIERRA 2']], q2: ['Osc 2 · Pulso', null, 'OSCILADORES', ['PULSO 2', 'PULSO 2']],
  pw: ['Ancho de pulso', 'Ancho', 'OSCILADORES', v => (50 + 47.5 * v).toFixed(1) + ' %'], pwo: ['Osc 2 · Desvío del ancho', 'Desvío 2', 'OSCILADORES', v => (47.5 * v).toFixed(1) + ' %'],
  ept: ['Envolvente a tono', 'Env→tono', 'ENV. A OSC.', v => (36 * v).toFixed(1) + ' st'], epb: ['Envolvente a tono de los dos', null, 'ENV. A OSC.', ['TONO OSC 2', 'TONO 1 Y 2']],
  epi: ['Envolvente a tono invertida', null, 'ENV. A OSC.', ['INVERTIR', 'INVERTIR']], ewa: ['Envolvente a ancho', 'Env→ancho', 'ENV. A OSC.', obiPct],
  ewb: ['Envolvente a ancho de los dos', null, 'ENV. A OSC.', ['ANCHO OSC 2', 'ANCHO 1 Y 2']], ewi: ['Envolvente a ancho invertida', null, 'ENV. A OSC.', ['INVERTIR', 'INVERTIR']],
  xm: ['Modulación cruzada', 'Cruzada', 'OSCILADORES', obiPct], snc: ['Sincronía', null, 'OSCILADORES', ['SINCRONÍA', 'SINCRONÍA']],
  bri: ['Brillo', null, 'OSCILADORES', v => (7 + 19 * v).toFixed(1) + ' kHz'],
  m1: ['Nivel del osc 1', 'Osc 1', 'MEZCLADOR', obiDb], m2: ['Nivel del osc 2', 'Osc 2', 'MEZCLADOR', obiDb],
  rm: ['Modulador en anillo', 'Anillo', 'MEZCLADOR', obiDb], rui: ['Ruido', null, 'MEZCLADOR', obiDb], rc: ['Color del ruido', null, 'MEZCLADOR', ['BLANCO', 'ROSA', 'ROJO']],
  pbu: ['Inflexión arriba', 'Infl. ↑', 'AFINACIÓN', v => Math.round(v) + ' st'], pbd: ['Inflexión abajo', 'Infl. ↓', 'AFINACIÓN', v => Math.round(v) + ' st'],
  b2: ['Inflexión sólo al osc 2', null, 'AFINACIÓN', ['INFLEXIÓN OSC 2', 'INFLEXIÓN OSC 2']],
  vw: ['Onda del vibrato', null, 'AFINACIÓN', ['VIBRATO SENO', 'VIBRATO CUADRADA']], vr: ['Velocidad del vibrato', 'Vibrato', 'AFINACIÓN', v => (2 + 10 * v).toFixed(2) + ' Hz'],
  cut: ['Corte', null, 'FILTRO', v => { const hz = 440 * Math.pow(2, (-45 + 120 * v) / 12); return hz >= 1000 ? (hz / 1000).toFixed(2) + ' kHz' : hz.toFixed(0) + ' Hz'; }],
  res: ['Resonancia', null, 'FILTRO', obiPct], fea: ['Envolvente al corte', 'Envolv.', 'FILTRO', obiPct], kf: ['Seguimiento del teclado', 'Teclado', 'FILTRO', obiPct],
  mm: ['Modo del filtro', 'Modo', 'FILTRO', v => obiPct(v)], bp: ['Pasabanda', null, 'FILTRO', ['PASABANDA', 'PASABANDA']], psh: ['Empuje', null, 'FILTRO', ['EMPUJE', 'EMPUJE']],
  f4: ['Cuatro polos', null, 'FILTRO', ['2 POLOS', '4 POLOS']], xp: ['Xpander', null, 'FILTRO', ['XPANDER', 'XPANDER']],
  xpm: ['Modo Xpander', 'Xpander', 'FILTRO', v => OBI_XP[Math.max(0, Math.min(14, Math.round(v)))]],
  fa: ['Filtro · Ataque', 'Ataque', 'ENV. FILTRO', obiMs(1)], fd: ['Filtro · Caída', 'Caída', 'ENV. FILTRO', obiMs(1)], fs: ['Filtro · Sostenido', 'Sosten.', 'ENV. FILTRO', obiPct],
  fr: ['Filtro · Relajación', 'Relaj.', 'ENV. FILTRO', obiMs(1)], fc: ['Filtro · Curva del ataque', 'Curva', 'ENV. FILTRO', obiPct], fv: ['Filtro · Velocidad', 'Velocidad', 'ENV. FILTRO', obiPct],
  fei: ['Filtro · Invertir', null, 'ENV. FILTRO', ['INVERTIR', 'INVERTIR']],
  aa: ['Amplitud · Ataque', 'Ataque', 'ENV. AMPLITUD', obiMs(4)], ad: ['Amplitud · Caída', 'Caída', 'ENV. AMPLITUD', obiMs(4)], as: ['Amplitud · Sostenido', 'Sosten.', 'ENV. AMPLITUD', obiPct],
  ar: ['Amplitud · Relajación', 'Relaj.', 'ENV. AMPLITUD', obiMs(8)], ac: ['Amplitud · Curva del ataque', 'Curva', 'ENV. AMPLITUD', obiPct], av: ['Amplitud · Velocidad', 'Velocidad', 'ENV. AMPLITUD', obiPct],
  vp: ['Variación del portamento', 'Portam.', 'VARIACIÓN', obiPct], vf: ['Variación del filtro', 'Filtro', 'VARIACIÓN', obiPct],
  ve: ['Variación de las envolventes', 'Envolv.', 'VARIACIÓN', obiPct], vl: ['Variación del nivel', 'Nivel', 'VARIACIÓN', obiPct]
};
['1', '2'].forEach(n => {
  const L = 'LFO ' + obiLn(n), S = 'LFO ' + obiLn(n), k = obiLk(n);
  Object.assign(OBI_UI, {
    [k + 's']: [L + ' · Al tempo', null, S, ['AL TEMPO', 'AL TEMPO']], [k + 'r']: [L + ' · Velocidad', 'Velocidad', S, obiRitmo(k + 's')],
    [k + 'a']: [L + ' · Cantidad a tono y corte', 'Tono/corte', S, obiPct], [k + 'b']: [L + ' · Cantidad a ancho y volumen', 'Ancho/vol.', S, obiPct],
    [k + 'w1']: [L + ' · Seno o triángulo', 'Sen/tri', S, obiOnda('SEN', 'TRI')], [k + 'w2']: [L + ' · Pulso o sierra', 'Pul/sie', S, obiOnda('PUL', 'SIE')],
    [k + 'w3']: [L + ' · Muestreo o deslizado', 'Mue/des', S, obiOnda('S&H', 'S&G')], [k + 'pw']: [L + ' · Ancho del pulso', 'Ancho', S, v => (50 + 45 * v).toFixed(1) + ' %'],
    [k + 'o1']: [L + ' · A tono del osc 1', null, S, OBI_TRI('TONO 1')], [k + 'o2']: [L + ' · A tono del osc 2', null, S, OBI_TRI('TONO 2')],
    [k + 'f']: [L + ' · Al corte', null, S, OBI_TRI('CORTE')], [k + 'p1']: [L + ' · Al ancho del osc 1', null, S, OBI_TRI('ANCHO 1')],
    [k + 'p2']: [L + ' · Al ancho del osc 2', null, S, OBI_TRI('ANCHO 2')], [k + 'v']: [L + ' · Al volumen', null, S, OBI_TRI('VOLUMEN')]
  });
});
for (let i = 1; i <= 8; i++) OBI_UI['pn' + i] = ['Panorama de la voz ' + i, 'Voz ' + i, 'PANORAMA', obiPan];
/* Los destinos de la matriz de Obi. Los índices se guardan en los proyectos:
   lo nuevo, AL FINAL. El tono es por voz (±2 octavas, por la inflexión del
   canal de cada nota, así que pide Rango MPE); el resto mueve el mando del
   motor desde donde está, por todo su recorrido (el corte, ±72 st), y lee
   la última nota. [nombre, clave del motor, escala] */
const OBI_MD = [['—'], ['Tono'], ['Volumen'], ['Corte', 'cut', 0.6], ['Resonancia', 'res', 1], ['Envolvente al corte', 'fea', 1],
  ['Modo del filtro', 'mm', 1], ['Ancho de pulso', 'pw', 1], ['Modulación cruzada', 'xm', 1], ['Osc 2 · Desafinación', 'det', 1],
  ['Osc 2 · Tono', 'p2', 0.5], ['Nivel del osc 1', 'm1', 1], ['Nivel del osc 2', 'm2', 1], ['Ruido', 'rui', 1], ['Brillo', 'bri', 1],
  ['Frecuencia LFO 1'], ['Frecuencia LFO 2'], ['Frecuencia LFO 3'],
  ['LFO A · Velocidad', 'lar', 1], ['LFO A · Cantidad a tono y corte', 'laa', 1], ['LFO B · Velocidad', 'lbr', 1], ['LFO B · Cantidad a tono y corte', 'lba', 1],
  ['Portamento', 'por', 1], ['Desafinación del unísono', 'udt', 1]];
const OBI_MDST = OBI_MD.map(x => x[0]);
const OBI_MDST_GRUPOS = [['', [0]], ['Osciladores', [1, 7, 8, 9, 10]], ['Mezclador', [11, 12, 13]], ['Filtro', [3, 4, 5, 6, 14]],
  ['LFO A y B', [18, 19, 20, 21]], ['LFOs', [15, 16, 17]], ['Voces', [22, 23]], ['Salida', [2]]];
let OBI_CORTOS = null;
function obiParams() {
  const l = OBI_P.map(([k, , t], i) => {
    const [n, corto, sec, r] = OBI_UI[k];
    const d = { k, n, min: 0, max: 1, d: OBI_DEF[i], sec };
    if (corto) d.corto = corto;
    if (Array.isArray(r)) { d.step = 1; d.sw = r; d.max = r.length - 1; if (t !== 'b' && Array.isArray(t)) { d.min = t[0]; d.max = t[1]; } if (k === 'leg' || k === 'pri' || k === 'rc' || k === 'f4' || k === 'kt2' || k === 'epb' || k === 'ewb' || k === 'vw') d.sinApagado = 1; }
    else {
      d.format = r;
      if (Array.isArray(t)) { d.min = t[0]; d.max = t[1]; d.step = 1; }
      if (k === 'trn' || k === 'afi' || k === 'p1' || k === 'p2' || /^l[ab]w/.test(k) || /^pn/.test(k)) d.bipolar = 1;
    }
    return d;
  });
  l.push({ k: 'gan', n: 'Nivel', min: -24, max: 24, d: 0, step: 0.1, u: ' dB', bipolar: 1, sec: 'SALIDA' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'AFINACIÓN' },
    { k: 'bpm', n: 'BPM', min: 20, max: 300, d: 120, hidden: 1 });
  l.push(...mwParams(OBI_MDST, null, 'LFO 1 · 2 · 3'));
  return l;
}
function obiLayout(dev) {
  if (!OBI_CORTOS) { OBI_CORTOS = {}; obiParams().forEach(d => { if (d.corto) OBI_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => OBI_CORTOS[k] ? [k, OBI_CORTOS[k]] : k));
  return obiSecciones().map(x => x.cols ? Object.assign(x, { cols: c(x.cols) }) : x);
}
function obiSecciones() {
  const lfo = n => { const k = obiLk(n); return { t: 'LFO ' + obiLn(n), sw: [k + 's', k + 'o1', k + 'o2', k + 'f', k + 'p1', k + 'p2', k + 'v'], swRejilla: 4, swMini: 1,
    cols: [[k + 'r', k + 'w1'], [k + 'w2', k + 'w3'], [k + 'a', k + 'b'], [k + 'pw']] }; };
  return [
    { t: 'PATCH', propio: obiPatch, propioArriba: 1, swMini: 1, cols: [['vol', 'gan']] },
    { t: 'VOCES', sw: ['uni', 'hq', 'rea', 'pri', 'leg'], swRejilla: 3, swMini: 1, cols: [['voc', 'uvo'], ['udt', 'por']] },
    { t: 'OSCILADORES', sw: ['s1', 'q1', 's2', 'q2', 'snc', 'kt2'], swRejilla: 3, swMini: 1, cols: [['p1', 'p2'], ['det', 'xm'], ['pw', 'pwo'], ['bri']] },
    { t: 'ENV. A OSC.', sw: ['epb', 'epi', 'ewb', 'ewi'], swRejilla: 2, swMini: 1, cols: [['ept', 'ewa']] },
    { t: 'MEZCLADOR', sw: ['rc'], swMini: 1, swAlto: 1, cols: [['m1', 'm2'], ['rm', 'rui']] },
    { t: 'FILTRO', sw: ['f4', 'bp', 'psh', 'xp'], swRejilla: 2, swMini: 1, cols: [['cut', 'res'], ['fea', 'kf'], ['mm', 'xpm']] },
    { t: 'ENV. FILTRO', sw: ['fei'], swMini: 1, swAlto: 1, cols: [['fa', 'fd'], ['fs', 'fr'], ['fc', 'fv']] },
    { t: 'ENV. AMPLITUD', cols: [['aa', 'ad'], ['as', 'ar'], ['ac', 'av']] },
    lfo('1'), lfo('2'),
    ...mwSecciones(OBI_MDST_GRUPOS, 'LFO 1 · 2 · 3'),
    { t: 'AFINACIÓN', sw: ['vw', 'b2'], swMini: 1, cols: [['trn', 'afi'], ['pbu', 'pbd'], ['vr', 'mpr']] },
    { t: 'VARIACIÓN', cols: [['vp', 'vf'], ['ve', 'vl']] },
    { t: 'PANORAMA', cols: [['pn1', 'pn2'], ['pn3', 'pn4'], ['pn5', 'pn6'], ['pn7', 'pn8']] }
  ];
}
/* LAS ENVOLVENTES, dibujadas con los tiempos de verdad (en escala de raíz:
   un ataque de 5 ms y uno de 5 s caben en el mismo dibujo). */
function obiEnv(g, cv, a, d, s, r, lo) {
  const W = cv.width, H = cv.height, pad = 5;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const t = v => Math.sqrt(obiLog(Math.max(0, Math.min(1, +v || 0)), lo, 60000, 900) / 60000) + 0.02;
  const segs = [t(a), t(d), 0.35, t(r)], tot = segs.reduce((x, y) => x + y, 0);
  const X = q => pad + q / tot * (W - 2 * pad), Y = l => H - pad - Math.max(0, Math.min(1, l)) * (H - 2 * pad);
  const sv = Math.max(0, Math.min(1, +s || 0));
  const pts = [[0, 0], [segs[0], 1], [segs[0] + segs[1], sv], [segs[0] + segs[1] + segs[2], sv], [tot, 0]];
  g.strokeStyle = pantFam('obi'); g.lineWidth = 2.2; g.beginPath();
  pts.forEach(([q, l], i) => { if (i) g.lineTo(X(q), Y(l)); else g.moveTo(X(q), Y(l)); });
  g.stroke(); g.lineWidth = 1;
}
function obiEnvFiltro(g, cv, dev) { const p = dev.params; obiEnv(g, cv, p.fa, p.fd, p.fs, p.fr, 1); }
function obiEnvAmp(g, cv, dev) { const p = dev.params; obiEnv(g, cv, p.aa, p.ad, p.as, p.ar, 4); }

/* EL PATCH: cargar y guardar .fxp y bancos .fxb. */
function obiPatch(dev, apply, cls) {
  /* Una columna, con el botón de los conmutadores de al lado (`cls`). */
  const bar = el('div', 'swbar col');
  const bC = el('button', cls || 'sw', 'CARGAR .FXP');
  bC.title = T('Un patch .fxp o un banco .fxb de OB-Xf u OB-Xd: de un banco se elige el patch');
  bC.onclick = () => obiCargar(dev, apply, bC);
  const bG = el('button', cls || 'sw', 'GUARDAR .FXP');
  bG.title = T('Guarda el patch que suena como .fxp');
  bG.onclick = () => dl(new Blob([obiEscribirFxp(dev.params, dev.presetNombre || 'Obi')], { type: 'application/octet-stream' }), (presetArchivo(dev.presetNombre || 'Obi') || 'obi') + '.fxp');
  bar.append(bC, bG);
  return bar;
}
function obiPonerPatch(dev, apply, p) {
  H.push();
  for (const k in p) { dev.params[k] = p[k]; apply(k, p[k]); }
  if (typeof renderChain === 'function') renderChain();
}
function obiCargar(dev, apply, btn) {
  const i = el('input'); i.type = 'file'; i.accept = '.fxp,.fxb,.FXP,.FXB,application/octet-stream';
  i.onchange = async () => {
    const f = i.files && i.files[0]; if (!f) return;
    let l = [];
    try { l = obiLeerFx(new Uint8Array(await f.arrayBuffer())); } catch (e) { l = []; }
    if (!l.length) { toast(T('Ese archivo no tiene patches de OB-Xf ni de OB-Xd')); return; }
    if (l.length === 1) { obiPonerPatch(dev, apply, l[0].p); return; }
    const items = l.map((o, k) => [(k + 1) + ' · ' + (o.n || '—'), () => obiPonerPatch(dev, apply, o.p), null, null, true]);
    items.unshift([T('Añadir el banco a mis presets'), () => obiBancoAPresets(l, f.name)], null);
    menuBajoBoton(btn, items);
  };
  i.click();
}
async function obiBancoAPresets(l, archivo) {
  if (PRE.estado !== 'abierta' && !(await presetReabrir())) return;
  if (PRE.estado !== 'abierta') return;
  const vistos = new Set(); let n = 0;
  for (const o of l) {
    let nombre = o.n || 'Patch'; let k = 2;
    while (vistos.has(nombre)) nombre = (o.n || 'Patch') + ' (' + (k++) + ')';
    vistos.add(nombre);
    try { await presetEscribir({ dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: 'obi', nombre, cat: obiCategoria(o), params: o.p }); n++; } catch (e) { globalThis.calla?.(e) }
  }
  await presetLeer();
  toast(T('{n} patches de {x} en tus presets').replace('{n}', n).replace('{x}', String(archivo || '').replace(/\.fx[pb]$/i, '')));
}
/* La categoría de un patch suelto: la que trae el .fxp de OB-Xf o, sin ella, por el nombre. */
const OBI_CAT_FXP = { Atmospheres: 'Texturas', Basses: 'Bajos', Bells: 'Campanas', Brass: 'Metales', Drums: 'Percusión', FX: 'Experimentales',
  Guitars: 'Plucks', Keys: 'Teclas', Leads: 'Leads', Mallets: 'Campanas', Organs: 'Órganos', Pads: 'Pads', Percussion: 'Percusión',
  Plucks: 'Plucks', Soundscapes: 'Texturas', Strings: 'Cuerdas', Voices: 'Pads', Winds: 'Leads' };
function obiCategoria(o) {
  if (o.cat && OBI_CAT_FXP[o.cat]) return OBI_CAT_FXP[o.cat];
  const n = String(o.n || '');
  const R = [['Bajos', /bass|\bbs\b|sub/i], ['Pads', /pad|choir|voice|vox|warm|lush/i], ['Cuerdas', /string|strg|violin|cello|orch/i], ['Metales', /brass|horn|trump|tromb|sax/i],
    ['Teclas', /piano|key|clav|rhod|wurl|ep\b|harpsi/i], ['Órganos', /organ|org\b/i], ['Campanas', /bell|chime|glock|marimba|vibe|mallet/i],
    ['Percusión', /drum|kick|snare|hat|perc|tom\b|clap|cymb/i], ['Plucks', /pluck|guitar|gtr|harp|pizz/i], ['Leads', /lead|solo|sync|mono/i],
    ['Texturas', /atmo|scape|ambient|space|drone|sweep/i], ['Experimentales', /fx|noise|zap|laser|weird/i]];
  for (const [c, re] of R) if (re.test(n)) return c;
  return 'Leads';
}
/* EL .FXP Y EL .FXB. La cabecera es la de los VST 2 (`CcnK`, `FPCh` un patch,
   `FBCh` un banco) y dentro va el XML de JUCE: `VC2!`, el largo en cuatro
   bytes, el texto. OB-Xf escribe un elemento `OB-Xf` con un atributo por
   parámetro; OB-Xd, `discoDSP` o `Datsounds` con `Val_<n>` (o `<n>`) por su
   número, y un banco con sus `program` dentro de `programs`. */
function obiLeerFx(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = o => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 60 || tag(0) !== 'CcnK') return [];
  const fx = tag(8), id = tag(16);
  let off;
  if (fx === 'FPCh') off = 60; else if (fx === 'FBCh') off = 160; else return [];
  const largo = dv.getInt32(off - 4, false);
  let x = b.subarray(off, Math.min(b.length, off + Math.max(0, largo)));
  if (x.length >= 8 && String.fromCharCode(x[0], x[1], x[2], x[3]) === 'VC2!') {
    const n = x[4] | (x[5] << 8) | (x[6] << 16) | (x[7] << 24);
    x = x.subarray(8, 8 + Math.min(n, x.length - 8));
  }
  let txt = new TextDecoder('utf-8').decode(x); const z = txt.indexOf('\0'); if (z >= 0) txt = txt.slice(0, z);
  let doc;
  try { doc = new DOMParser().parseFromString(txt, 'application/xml'); } catch (e) { return []; }
  const raiz = doc && doc.documentElement;
  if (!raiz || raiz.getElementsByTagName('parsererror').length) return [];
  if (raiz.nodeName === 'OB-Xf') return [obiDeObxf(raiz)];
  if (raiz.nodeName === 'discoDSP' || raiz.nodeName === 'Datsounds' || id === 'Obxd') {
    if (fx === 'FPCh' || raiz.hasAttribute('programName') && !raiz.getElementsByTagName('programs').length) return [obiDeObxd(raiz)];
    const ps = raiz.getElementsByTagName('programs')[0];
    if (!ps) return [];
    const l = [];
    for (const e of Array.from(ps.children)) {
      if (e.nodeName !== 'program') continue;
      const n = (e.getAttribute('programName') || '').trim();
      if (!n || /^default$/i.test(n)) continue;
      l.push(obiDeObxd(e));
      if (l.length >= 128) break;
    }
    return l;
  }
  return [];
}
/* Un patch de OB-Xf: lo que falte, por defecto; las voces de unísono de los
   anteriores al 13-12-2025 contaban de otra manera (la cuenta del programa). */
function obiDeObxf(e) {
  const ver = e.getAttribute('ob-xf_version') || '', p = {};
  OBI_P.forEach(([k, id], i) => {
    let x = e.hasAttribute(id) ? parseFloat(e.getAttribute(id)) : obiNorm(i, OBI_DEF[i]);
    if (!isFinite(x)) x = obiNorm(i, OBI_DEF[i]);
    if (id === 'UnisonVoices' && ver && ver < '2025-12-13') x = Math.max(0, Math.min(7, Math.round(x * 7))) / 31;
    p[k] = obiDeNorm(i, x);
  });
  p.gan = 0;
  return { n: e.getAttribute('programName') || 'Patch', cat: e.getAttribute('category') || '', p };
}
/* Un patch de OB-Xd, a OB-Xf: las cuentas de ObxdImporter.cpp. */
function obiDeObxd(e) {
  const val = k => { const a = e.getAttribute('Val_' + k); if (a != null) return parseFloat(a) || 0; const b = e.getAttribute(String(k)); return b != null ? parseFloat(b) || 0 : 0; };
  const xdLog = (p, lo, hi, r) => ((Math.exp(p * Math.log((r || 19) + 1)) - 1) / (r || 19)) * (hi - lo) + lo;
  const lim = v => Math.max(0, Math.min(1, v));
  const invLin = (y, lo, hi) => hi === lo ? 0 : lim((y - lo) / (hi - lo));
  const invLog = (y, lo, hi, r) => { r = r || 19; if (hi === lo) return 0; const t = r * (y - lo) / (hi - lo) + 1; return t <= 0 ? 0 : lim(Math.log(t) / Math.log(r + 1)); };
  const x = OBI_P.map((_, i) => obiNorm(i, OBI_DEF[i]));
  const S = (id, v) => { x[OBI_ID[id]] = v; };
  ['RingModMix', 'NoiseColor', 'Filter4PoleXpander', 'FilterXpanderMode', 'AmpEnvAttackCurve', 'FilterEnvAttackCurve', 'LFO1PW', 'LFO1ToVolume',
    'VibratoWave', 'NotePriority', 'EnvLegatoMode', 'EnvToPitchInvert', 'EnvToPWInvert'].forEach(id => S(id, 0));
  S('Osc2Keytrack', 1);
  const nuevo = e.hasAttribute('voiceCount'), lfoSync = val(72) > 0.5, oscStep = val(32) > 0.5;
  const transpose = Math.round(val(5) * 4) + 1;
  S('Volume', val(2)); S('Tune', val(4)); S('Transpose', Math.max(0, Math.min(4, transpose)) * 0.25);
  let vc = val(3); if (!nuevo) vc *= 0.25;
  const voces = Math.max(1, Math.min(32, Math.round(vc * 31 - 0.000001) + 1));
  S('Polyphony', (voces - 1 + 0.5) / 32);
  S('HQMode', val(47));
  const br = val(6) > 0.5 ? 12 : 2; S('PitchBendUp', br / 48); S('PitchBendDown', br / 48);
  S('BendOsc2Only', val(7));
  S('VibratoRate', invLin(xdLog(val(9), 3, 10), 2, 12));
  S('Portamento', val(13)); S('Unison', val(14));
  S('UnisonDetune', invLog(xdLog(val(15), 0.001, 0.9), 0.001, 1));
  S('EnvLegatoMode', val(8)); S('NotePriority', val(12) > 0.5 ? 0 : 0.5);
  let o1 = val(30) * 48, o2 = val(31) * 48;
  if (o1 <= 36 && o2 <= 36 && transpose > 4) { o1 += 12; o2 += 12; }
  S('Osc1Pitch', oscStep ? Math.trunc(o1) / 48 : o1 / 48); S('Osc2Pitch', oscStep ? Math.trunc(o2) / 48 : o2 / 48);
  S('Osc2Detune', val(16)); S('Osc1SawWave', val(33)); S('Osc1PulseWave', val(34)); S('Osc2SawWave', val(35)); S('Osc2PulseWave', val(36));
  S('OscSync', val(28)); S('OscCrossmod', val(29) * 0.5); S('OscPW', val(37));
  S('Osc2PWOffset', val(77) * (0.75 / 0.95)); S('EnvToPWAmount', val(73) * (0.85 / 1.0555555555));
  S('EnvToPWBothOscs', val(74)); S('EnvToPitchAmount', val(39) * (36 / 40)); S('EnvToPitchBothOscs', val(75)); S('OscBrightness', val(38));
  S('Osc1Mix', val(40)); S('Osc2Mix', val(41)); S('NoiseMix', xdLog(val(42), 0, 1, 35));
  S('FilterCutoff', val(44)); S('FilterResonance', val(45)); S('FilterMode', val(46)); S('Filter2PoleBPBlend', val(48));
  S('Filter4PoleMode', val(49)); S('Filter2PolePush', val(79)); S('FilterKeyFollow', val(43)); S('FilterEnvAmount', val(50)); S('FilterEnvInvert', val(76));
  const ataque = (v, id, lo) => S(id, invLog(xdLog(v, lo, 60000, 900) / 3, lo, 60000, 900));
  ataque(val(51), 'AmpEnvAttack', 4); S('AmpEnvDecay', val(52)); S('AmpEnvSustain', val(53)); S('AmpEnvRelease', val(54)); S('VelToAmpEnv', val(11));
  ataque(val(55), 'FilterEnvAttack', 1); S('FilterEnvDecay', val(56)); S('FilterEnvSustain', val(57)); S('FilterEnvRelease', val(58)); S('VelToFilterEnv', val(10));
  S('LFO1TempoSync', lfoSync ? 1 : 0);
  if (lfoSync) { const t = [1, 4, 5, 7, 10, 11, 13, 15, 16]; S('LFO1Rate', t[Math.max(0, Math.min(8, Math.trunc(val(17) * 8)))] / 20); }
  else S('LFO1Rate', invLog(xdLog(val(17), 0, 50, 120), 0, 250, 3775));
  const mezcla = v => v >= 0.5 ? 0 : 0.5, tri = v => v >= 0.5 ? 0.5 : 0;
  S('LFO1Wave1', mezcla(val(18))); S('LFO1Wave2', mezcla(val(19))); S('LFO1Wave3', mezcla(val(20)));
  S('LFO1ModAmount1', val(21)); S('LFO1ModAmount2', val(22));
  S('LFO1ToOsc1Pitch', tri(val(23))); S('LFO1ToOsc2Pitch', tri(val(24))); S('LFO1ToFilterCutoff', tri(val(25)));
  S('LFO1ToOsc1PW', tri(val(26))); S('LFO1ToOsc2PW', tri(val(27)));
  S('PortamentoSlop', val(61)); S('FilterSlop', val(60)); S('EnvelopeSlop', val(59)); S('LevelSlop', val(78));
  for (let i = 0; i < 8; i++) S('PanVoice' + (i + 1), val(62 + i));
  const p = {}; OBI_P.forEach(([k], i) => { p[k] = obiDeNorm(i, x[i]); }); p.gan = 0;
  return { n: e.getAttribute('programName') || 'Patch', cat: '', p };
}
/* Y el .fxp de un patch, como lo escribe OB-Xf: lo abre él y lo abre Obi. */
function obiEscribirFxp(p, nombre) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n\n<OB-Xf ob-xf_version="2025-12-13"';
  OBI_P.forEach(([k, id], i) => { xml += ' ' + id + '="' + obiNorm(i, p[k] == null ? OBI_DEF[i] : p[k]) + '"'; });
  xml += ' voiceCount="32" programName="' + esc(nombre) + '" author="" license="" category="" project=""><VoiceMatrix/></OB-Xf>';
  const tx = new TextEncoder().encode(xml);
  const chunk = new Uint8Array(8 + tx.length + 1);
  chunk.set([0x56, 0x43, 0x32, 0x21]); new DataView(chunk.buffer).setUint32(4, tx.length + 1, true); chunk.set(tx, 8);
  const b = new Uint8Array(60 + chunk.length), dv = new DataView(b.buffer);
  const put = (o, s) => { for (let i = 0; i < 4; i++) b[o + i] = s.charCodeAt(i); };
  put(0, 'CcnK'); dv.setInt32(4, b.length - 8, false); put(8, 'FPCh'); dv.setInt32(12, 1, false); put(16, 'OBXf'); dv.setInt32(20, 1, false); dv.setInt32(24, 1, false);
  const nb = new TextEncoder().encode(String(nombre).slice(0, 27)); b.set(nb.subarray(0, 27), 28);
  dv.setInt32(56, chunk.length, false); b.set(chunk, 60);
  return b;
}

/* Las notas de la guía para cada mando de Obi, en los tres idiomas: las de
   los LFO y las del panorama se repiten para cada uno. */
function obiNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const G = {
    vol: ['Volumen del motor, antes de su salida: el que guarda el patch.', 'Engine volume, before its output: the one the patch stores.', 'Volum del motor, abans de la seva sortida: el que desa el patch.'],
    gan: ['Nivel de salida en decibelios. Los presets de fábrica lo traen puesto para sonar a −20 LUFS.', 'Output level in decibels. Factory presets set it so they sound at −20 LUFS.', 'Nivell de sortida en decibels. Els presets de fàbrica el porten posat per sonar a −20 LUFS.'],
    trn: ['Transposición del instrumento entero, en semitonos.', 'Transposes the whole instrument, in semitones.', "Transposició de l'instrument sencer, en semitons."],
    afi: ['Afinación fina del instrumento entero, en centésimas.', 'Fine tuning of the whole instrument, in cents.', "Afinació fina de l'instrument sencer, en centèsimes."],
    voc: ['Cuántas voces pueden sonar a la vez, de 1 a 32. Con una, el instrumento es monofónico.', 'How many voices can sound at once, 1 to 32. With one, the instrument is monophonic.', "Quantes veus poden sonar alhora, d'1 a 32. Amb una, l'instrument és monofònic."],
    hq: ['Calcula las voces al doble de frecuencia: menos aliasing en los agudos y en la modulación cruzada, al doble de coste.', 'Computes the voices at twice the rate: less aliasing in the treble and in cross modulation, at twice the cost.', 'Calcula les veus al doble de freqüència: menys aliasing als aguts i a la modulació creuada, al doble de cost.'],
    uvo: ['Cuántas voces suenan juntas en cada nota cuando el unísono está puesto.', 'How many voices sound together on each note when unison is on.', "Quantes veus sonen juntes a cada nota quan l'unísson és posat."],
    por: ['El tiempo que tarda el tono en deslizarse de una nota a la siguiente.', 'The time the pitch takes to glide from one note to the next.', 'El temps que triga el to a lliscar d’una nota a la següent.'],
    uni: ['Apila varias voces en cada nota, un poco desafinadas entre sí: un sonido más gordo y ancho.', 'Stacks several voices on each note, slightly detuned from each other: a fatter, wider sound.', 'Apila diverses veus a cada nota, una mica desafinades entre elles: un so més gros i ample.'],
    udt: ['Cuánto se separan entre sí las voces del unísono. Sin unísono, es la pequeña desafinación al azar de cada nota; a cero, todas las notas suenan exactas.', 'How far apart the unison voices are detuned. Without unison, it is the small random detuning of each note; at zero every note is exactly in tune.', "Quant se separen entre elles les veus de l'unísson. Sense unísson, és la petita desafinació a l'atzar de cada nota; a zero, totes les notes sonen exactes."],
    leg: ['Qué envolventes no vuelven a empezar cuando una nota llega sobre otra que aún suena: las dos, la del filtro, la de amplitud o ninguna (REDISPARO).', 'Which envelopes do not restart when a note arrives over one still sounding: both, the filter one, the amplitude one or none (RETRIGGER).', 'Quines envolupants no tornen a començar quan una nota arriba sobre una altra que encara sona: les dues, la del filtre, la d’amplitud o cap (REDISPAR).'],
    pri: ['Con menos voces que notas, cuál se queda: la última tocada, la más grave o la más aguda.', 'With fewer voices than notes, which one stays: the last played, the lowest or the highest.', "Amb menys veus que notes, quina es queda: l'última tocada, la més greu o la més aguda."],
    rea: ['Una nota repetida vuelve a la voz que ya la tocaba en vez de tomar otra.', 'A repeated note goes back to the voice that was already playing it instead of taking another.', 'Una nota repetida torna a la veu que ja la tocava en lloc de prendre’n una altra.'],
    p1: ['Tono del oscilador 1, de −24 a +24 semitonos.', 'Pitch of oscillator 1, −24 to +24 semitones.', "To de l'oscil·lador 1, de −24 a +24 semitons."],
    p2: ['Tono del oscilador 2, de −24 a +24 semitonos.', 'Pitch of oscillator 2, −24 to +24 semitones.', "To de l'oscil·lador 2, de −24 a +24 semitons."],
    det: ['Separa un poco el oscilador 2 del 1: los dos baten.', 'Detunes oscillator 2 slightly from 1: the two beat.', "Separa una mica l'oscil·lador 2 de l'1: els dos baten."],
    kt2: ['Con OSC 2 FIJO, el oscilador 2 suena siempre a la misma altura, toques la tecla que toques.', 'With OSC 2 FIXED, oscillator 2 always sounds at the same pitch, whatever key you play.', "Amb OSC 2 FIX, l'oscil·lador 2 sona sempre a la mateixa altura, toquis la tecla que toquis."],
    s1: ['Enciende la sierra del oscilador 1. Con sierra y pulso a la vez suenan las dos.', 'Turns on oscillator 1’s saw. With saw and pulse both on, both sound.', "Encén la serra de l'oscil·lador 1. Amb serra i pols alhora sonen les dues."],
    q1: ['Enciende el pulso del oscilador 1. Sin sierra ni pulso, el oscilador da un triángulo.', 'Turns on oscillator 1’s pulse. With neither saw nor pulse, the oscillator gives a triangle.', "Encén el pols de l'oscil·lador 1. Sense serra ni pols, l'oscil·lador dona un triangle."],
    s2: ['Enciende la sierra del oscilador 2.', 'Turns on oscillator 2’s saw.', "Encén la serra de l'oscil·lador 2."],
    q2: ['Enciende el pulso del oscilador 2. Sin sierra ni pulso, un triángulo.', 'Turns on oscillator 2’s pulse. With neither, a triangle.', "Encén el pols de l'oscil·lador 2. Sense serra ni pols, un triangle."],
    pw: ['El ancho del pulso de los dos osciladores, del 50 % (cuadrada) hacia lo estrecho y nasal.', 'The pulse width of both oscillators, from 50 % (square) towards narrow and nasal.', "L'amplada del pols dels dos oscil·ladors, del 50 % (quadrada) cap a l'estret i nasal."],
    pwo: ['Cuánto más estrecho es el pulso del oscilador 2 que el del 1.', 'How much narrower oscillator 2’s pulse is than oscillator 1’s.', "Quant més estret és el pols de l'oscil·lador 2 que el de l'1."],
    ept: ['Cuánto mueve el tono la envolvente del filtro: el golpe de tono de un bajo o el barrido de una sincronía.', 'How much the filter envelope moves the pitch: a bass’s pitch punch or a sync sweep.', "Quant mou el to l'envolupant del filtre: el cop de to d'un baix o l'escombrat d'una sincronia."],
    epb: ['A qué oscilador llega la envolvente de tono: sólo al 2 o a los dos.', 'Which oscillator the pitch envelope reaches: only 2 or both.', "A quin oscil·lador arriba l'envolupant de to: només al 2 o als dos."],
    epi: ['La envolvente de tono baja en vez de subir.', 'The pitch envelope goes down instead of up.', "L'envolupant de to baixa en lloc de pujar."],
    ewa: ['Cuánto mueve el ancho del pulso la envolvente del filtro.', 'How much the filter envelope moves the pulse width.', "Quant mou l'amplada del pols l'envolupant del filtre."],
    ewb: ['A qué oscilador llega la envolvente de ancho: sólo al 2 o a los dos.', 'Which oscillator the width envelope reaches: only 2 or both.', "A quin oscil·lador arriba l'envolupant d'amplada: només al 2 o als dos."],
    ewi: ['La envolvente de ancho estrecha en vez de ensanchar.', 'The width envelope narrows instead of widening.', "L'envolupant d'amplada estreny en lloc d'eixamplar."],
    xm: ['El oscilador 1 modula la frecuencia del 2: de un brillo metálico a un ruido áspero.', 'Oscillator 1 modulates the frequency of 2: from a metallic shine to a harsh noise.', "L'oscil·lador 1 modula la freqüència del 2: d'una brillantor metàl·lica a un soroll aspre."],
    snc: ['El oscilador 2 vuelve a empezar con cada ciclo del 1: al mover el tono del 2, un barrido de armónicos.', 'Oscillator 2 restarts with each cycle of 1: moving 2’s pitch then sweeps the harmonics.', "L'oscil·lador 2 torna a començar amb cada cicle de l'1: en moure el to del 2, un escombrat d'harmònics."],
    bri: ['Hasta dónde llegan los agudos de los osciladores antes del filtro.', 'How high the oscillators’ treble reaches before the filter.', 'Fins on arriben els aguts dels oscil·ladors abans del filtre.'],
    m1: ['Nivel del oscilador 1 en el mezclador.', 'Oscillator 1 level in the mixer.', "Nivell de l'oscil·lador 1 al mesclador."],
    m2: ['Nivel del oscilador 2 en el mezclador.', 'Oscillator 2 level in the mixer.', "Nivell de l'oscil·lador 2 al mesclador."],
    rm: ['Nivel del producto de los dos osciladores: sumas y diferencias, sonido de campana.', 'Level of the product of both oscillators: sums and differences, a bell-like sound.', 'Nivell del producte dels dos oscil·ladors: sumes i diferències, so de campana.'],
    rui: ['Nivel del ruido en el mezclador.', 'Noise level in the mixer.', 'Nivell del soroll al mesclador.'],
    rc: ['El color del ruido: blanco, rosa (más grave) o rojo (más todavía).', 'Noise colour: white, pink (darker) or red (darker still).', 'El color del soroll: blanc, rosa (més greu) o vermell (encara més).'],
    pbu: ['Cuántos semitonos sube la rueda de inflexión.', 'How many semitones the bend wheel goes up.', "Quants semitons puja la roda d'inflexió."],
    pbd: ['Cuántos semitonos baja la rueda de inflexión.', 'How many semitones the bend wheel goes down.', "Quants semitons baixa la roda d'inflexió."],
    b2: ['La rueda de inflexión mueve sólo el oscilador 2: con la sincronía, un barrido a mano.', 'The bend wheel moves only oscillator 2: with sync, a sweep by hand.', "La roda d'inflexió mou només l'oscil·lador 2: amb la sincronia, un escombrat a mà."],
    vw: ['La forma del vibrato de la rueda de modulación: seno o cuadrada (un trino).', 'The shape of the mod wheel vibrato: sine or square (a trill).', 'La forma del vibrato de la roda de modulació: sinus o quadrada (un trinat).'],
    vr: ['La velocidad del vibrato que pone la rueda de modulación.', 'The rate of the vibrato the mod wheel adds.', 'La velocitat del vibrato que posa la roda de modulació.'],
    mpr: ['Cuántos semitonos mueve la inflexión por nota de un clip o de un controlador MPE.', 'How many semitones per-note bend from a clip or an MPE controller moves.', "Quants semitons mou la inflexió per nota d'un clip o d'un controlador MPE."],
    cut: ['La frecuencia de corte del filtro.', 'The filter cutoff frequency.', 'La freqüència de tall del filtre.'],
    res: ['La resonancia: un pico en el corte que, a tope, silba solo.', 'Resonance: a peak at the cutoff that, at maximum, whistles on its own.', 'La ressonància: un pic al tall que, al màxim, xiula sol.'],
    fea: ['Cuánto abre el corte la envolvente del filtro.', 'How much the filter envelope opens the cutoff.', "Quant obre el tall l'envolupant del filtre."],
    kf: ['Cuánto sigue el corte a la nota: con todo, el filtro suena igual en todo el teclado.', 'How much the cutoff follows the note: at full, the filter sounds the same across the keyboard.', 'Quant segueix el tall la nota: amb tot, el filtre sona igual a tot el teclat.'],
    mm: ['En dos polos, el modo continuo: paso bajo, banda eliminada en medio y paso alto al final.', 'With two poles, the continuous mode: low-pass, notch in the middle and high-pass at the end.', 'En dos pols, el mode continu: passa baix, banda eliminada al mig i passa alt al final.'],
    bp: ['El filtro de dos polos pasa a pasabanda.', 'The two-pole filter becomes band-pass.', 'El filtre de dos pols passa a passabanda.'],
    psh: ['Empuja el filtro de dos polos hacia la autooscilación: resonancia más gorda.', 'Pushes the two-pole filter towards self-oscillation: a fatter resonance.', "Empeny el filtre de dos pols cap a l'autooscil·lació: ressonància més grossa."],
    f4: ['Dos polos (12 dB por octava, con su modo continuo) o cuatro (24 dB, más oscuro).', 'Two poles (12 dB per octave, with its continuous mode) or four (24 dB, darker).', 'Dos pols (12 dB per octava, amb el seu mode continu) o quatre (24 dB, més fosc).'],
    xp: ['En cuatro polos, los quince modos del Xpander: paso bajo, alto, banda, eliminada y desfasador, de una a cuatro etapas.', 'With four poles, the fifteen Xpander modes: low, high, band, notch and phaser, one to four stages.', "En quatre pols, els quinze modes de l'Xpander: passa baix, alt, banda, eliminada i desfasador, d'una a quatre etapes."],
    xpm: ['Cuál de los quince modos del Xpander suena.', 'Which of the fifteen Xpander modes sounds.', "Quin dels quinze modes de l'Xpander sona."],
    fa: ['Ataque de la envolvente del filtro.', 'Filter envelope attack.', "Atac de l'envolupant del filtre."],
    fd: ['Caída de la envolvente del filtro hasta el sostenido.', 'Filter envelope decay to the sustain.', "Caiguda de l'envolupant del filtre fins al sosteniment."],
    fs: ['Nivel en el que se queda la envolvente del filtro mientras dura la nota.', 'Level the filter envelope holds while the note lasts.', "Nivell en què es queda l'envolupant del filtre mentre dura la nota."],
    fr: ['Lo que tarda la envolvente del filtro en volver al soltar.', 'How long the filter envelope takes to return on release.', "El que triga l'envolupant del filtre a tornar en deixar anar."],
    fc: ['La forma del ataque del filtro, de recto a curvo.', 'The shape of the filter attack, from straight to curved.', "La forma de l'atac del filtre, de recte a corb."],
    fv: ['Cuánto abre la velocidad la envolvente del filtro.', 'How much velocity opens the filter envelope.', "Quant obre la velocitat l'envolupant del filtre."],
    fei: ['La envolvente del filtro cierra en vez de abrir.', 'The filter envelope closes instead of opening.', "L'envolupant del filtre tanca en lloc d'obrir."],
    aa: ['Ataque de la envolvente de amplitud.', 'Amplitude envelope attack.', "Atac de l'envolupant d'amplitud."],
    ad: ['Caída de la envolvente de amplitud hasta el sostenido.', 'Amplitude envelope decay to the sustain.', "Caiguda de l'envolupant d'amplitud fins al sosteniment."],
    as: ['Nivel en el que se queda el sonido mientras dura la nota.', 'Level the sound holds while the note lasts.', 'Nivell en què es queda el so mentre dura la nota.'],
    ar: ['Lo que tarda el sonido en apagarse al soltar.', 'How long the sound takes to fade on release.', "El que triga el so a apagar-se en deixar anar."],
    ac: ['La forma del ataque de amplitud, de recto a curvo.', 'The shape of the amplitude attack, from straight to curved.', "La forma de l'atac d'amplitud, de recte a corb."],
    av: ['Cuánto cambia el volumen con la velocidad.', 'How much volume follows velocity.', 'Quant canvia el volum amb la velocitat.'],
    vp: ['Cuánto cambia el portamento de una voz a otra.', 'How much portamento varies from voice to voice.', "Quant canvia el portament d'una veu a una altra."],
    vf: ['Cuánto cambia el corte de una voz a otra: cada voz suena un poco distinta.', 'How much cutoff varies from voice to voice: each voice sounds a little different.', "Quant canvia el tall d'una veu a una altra: cada veu sona una mica diferent."],
    ve: ['Cuánto cambian los tiempos de las envolventes de una voz a otra.', 'How much envelope times vary from voice to voice.', "Quant canvien els temps de les envolupants d'una veu a una altra."],
    vl: ['Cuánto cambia el nivel de una voz a otra.', 'How much level varies from voice to voice.', "Quant canvia el nivell d'una veu a una altra."]
  };
  const L = {
    s: ['Sincroniza el LFO § con el tempo: la velocidad pasa a ser una figura.', 'Syncs LFO § to the tempo: the rate becomes a note value.', 'Sincronitza el LFO § amb el tempo: la velocitat passa a ser una figura.'],
    r: ['La velocidad del LFO §, en hercios o, al tempo, en figuras.', 'The rate of LFO §, in hertz or, synced, in note values.', 'La velocitat del LFO §, en hertzs o, al tempo, en figures.'],
    a: ['Cuánto mueve el LFO § el tono y el corte de los destinos puestos.', 'How much LFO § moves the pitch and cutoff of the chosen destinations.', 'Quant mou el LFO § el to i el tall dels destins posats.'],
    b: ['Cuánto mueve el LFO § el ancho de pulso y el volumen de los destinos puestos.', 'How much LFO § moves the pulse width and volume of the chosen destinations.', "Quant mou el LFO § l'amplada de pols i el volum dels destins posats."],
    w1: ['La mezcla de seno (a la izquierda) o triángulo (a la derecha) en la onda del LFO §.', 'The mix of sine (left) or triangle (right) in the LFO § wave.', "La mescla de sinus (a l'esquerra) o triangle (a la dreta) a l'ona del LFO §."],
    w2: ['La mezcla de pulso (a la izquierda) o sierra (a la derecha) en la onda del LFO §.', 'The mix of pulse (left) or saw (right) in the LFO § wave.', "La mescla de pols (a l'esquerra) o serra (a la dreta) a l'ona del LFO §."],
    w3: ['La mezcla de muestreo y retención (a la izquierda) o muestreo deslizado (a la derecha) en la onda del LFO §.', 'The mix of sample & hold (left) or sample & glide (right) in the LFO § wave.', "La mescla de mostreig i retenció (a l'esquerra) o mostreig lliscat (a la dreta) a l'ona del LFO §."],
    pw: ['El ancho del pulso de la onda del LFO §.', 'The pulse width of the LFO § wave.', "L'amplada del pols de l'ona del LFO §."],
    o1: ['El LFO § mueve el tono del oscilador 1, o al revés con INV.', 'LFO § moves oscillator 1 pitch, or the other way with INV.', "El LFO § mou el to de l'oscil·lador 1, o al revés amb INV."],
    o2: ['El LFO § mueve el tono del oscilador 2, o al revés con INV.', 'LFO § moves oscillator 2 pitch, or the other way with INV.', "El LFO § mou el to de l'oscil·lador 2, o al revés amb INV."],
    f: ['El LFO § mueve el corte del filtro, o al revés con INV.', 'LFO § moves the filter cutoff, or the other way with INV.', 'El LFO § mou el tall del filtre, o al revés amb INV.'],
    p1: ['El LFO § mueve el ancho de pulso del oscilador 1, o al revés con INV.', 'LFO § moves oscillator 1 pulse width, or the other way with INV.', "El LFO § mou l'amplada de pols de l'oscil·lador 1, o al revés amb INV."],
    p2: ['El LFO § mueve el ancho de pulso del oscilador 2, o al revés con INV.', 'LFO § moves oscillator 2 pulse width, or the other way with INV.', "El LFO § mou l'amplada de pols de l'oscil·lador 2, o al revés amb INV."],
    v: ['El LFO § mueve el volumen (un trémolo), o al revés con INV.', 'LFO § moves the volume (a tremolo), or the other way with INV.', 'El LFO § mou el volum (un trèmol), o al revés amb INV.']
  };
  const r = {};
  for (const k in G) r[k] = G[k][i];
  ['1', '2'].forEach(n => { for (const s in L) r[obiLk(n) + s] = L[s][i].replace('§', obiLn(n)); });
  Object.assign(r, mwNotasGuia(lg));
  const pan = ['Dónde suena la voz § en el estéreo: cada nota nueva va a la voz siguiente.', 'Where voice § sits in the stereo field: each new note goes to the next voice.', "On sona la veu § a l'estèreo: cada nota nova va a la veu següent."][i];
  for (let n = 1; n <= 8; n++) r['pn' + n] = pan.replace('§', n);
  return r;
}

})(); // ── fin de los nombres propios
