// Genera pieza/presets.js: PRESETS_FAB.oktowallet con los 253 presets, nombres y descripciones en tres idiomas.
const fs = require('fs');
const { lista } = require('./presets.js');
const niv = new Map(require('./niveles.json').map(x => [x.n, x.vol]));
const s7 = require('./spec_79761c9.js');
const KEYS = s7.PARAMS.map(p => p.key);
const DEF = Object.fromEntries(s7.PARAMS.map(p => [p.key, p.def]));
const FUERA = new Set(['bend', 'modwheel', 'hold']);
const NOM = new Map(fs.readFileSync(__dirname + '/nombres.tsv', 'utf8').trim().split('\n').map(l => { const [en, es, ca] = l.split('\t'); return [en, { es, ca }]; }));
const ORDEN = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'];
const OND = ['Haar', 'Daubechies 2', 'Daubechies 4', 'Daubechies 8', 'Symlet 8', 'Coiflet 3', 'Daubechies 20'];
const ONDA = { es: ['sierra', 'cuadrada', 'pulso', 'triángulo', 'seno', 'ruido'], en: ['saw', 'square', 'pulse', 'triangle', 'sine', 'noise'], ca: ['serra', 'quadrada', 'pols', 'triangle', 'sinus', 'soroll'] };
const PAT = { es: ['rampa', 'espejo', 'alterno', 'Walsh', 'impulso', 'al azar'], en: ['ramp', 'mirror', 'alternate', 'Walsh', 'impulse', 'random'], ca: ['rampa', 'mirall', 'altern', 'Walsh', 'impuls', 'a l\'atzar'] };
const PHASE_T = 9;
function nombre(n, l) {
  const m = /^(A|B|AB) · (.*?)( Shift)?$/.exec(n);
  const t = NOM.get(m[2]) || NOM.get(m[2] + (m[3] || ''));
  if (!t) throw new Error('sin traducción: ' + n);
  return m[1] + ' · ' + t[l] + (m[3] ? ' (fase)' : '');
}
function desc(v, l) {
  const g = k => v[k] !== undefined ? v[k] : DEF[k];
  const mix = g('ab_mix'), w = OND[Math.round(g('wavelet'))], wv = ONDA[l][Math.round(g('a_wave'))], pt = PAT[l][Math.round(g('b_pattern'))];
  const A = mix < 1, B = mix > 0;
  let s;
  if (A && !B) s = { es: `Motor A: ${wv} filtrada por las bandas de ${w}`, en: `Engine A: ${wv} filtered through the ${w} bands`, ca: `Motor A: ${wv} filtrada per les bandes de ${w}` }[l];
  else if (B && !A) s = { es: `Motor B: átomos de ${w} en patrón ${pt}`, en: `Engine B: ${w} atoms in a ${pt} pattern`, ca: `Motor B: àtoms de ${w} en patró ${pt}` }[l];
  else { const a = Math.round((1 - mix) * 100);
    s = { es: `Los dos motores (${a} % de A): ${wv} y átomos en patrón ${pt}, con ${w}`, en: `Both engines (${a} % A): ${wv} and atoms in a ${pt} pattern, with ${w}`, ca: `Els dos motors (${a} % d'A): ${wv} i àtoms en patró ${pt}, amb ${w}` }[l]; }
  const x = [];
  const fase = Math.round(g('lfo2_target')) === PHASE_T && g('lfo2_amt') !== 0 && A;
  if (fase) x.push({ es: 'el LFO 2 mueve la fase de la fuente', en: 'LFO 2 moves the source phase', ca: 'el LFO 2 mou la fase de la font' }[l]);
  if (g('wmorph') > 0 || g('lfo_wav') > 0 || g('env_wav') !== 0) x.push({ es: `se funde hacia ${OND[Math.round(g('wav2'))]}`, en: `morphs towards ${OND[Math.round(g('wav2'))]}`, ca: `es fon cap a ${OND[Math.round(g('wav2'))]}` }[l]);
  if (g('v_unison') > 1) x.push({ es: 'al unísono', en: 'in unison', ca: 'a l\'uníson' }[l]);
  if (g('sub_level') > 0) x.push({ es: 'con sub', en: 'with a sub', ca: 'amb sub' }[l]);
  if (g('a_sparsity') > 0 && A) x.push({ es: 'con la fuente escasa', en: 'with a sparse source', ca: 'amb la font escassa' }[l]);
  if (x.length) s += '; ' + x.slice(0, 3).join(', ');
  return s;
}
const filas = [], caN = {}, caD = {};
lista.forEach((o, i) => {
  const p = {};
  KEYS.forEach(k => { if (!FUERA.has(k) && o.v[k] !== undefined && o.v[k] !== DEF[k]) p[k] = o.v[k]; });
  if (!niv.has(o.n)) throw new Error('sin nivel ' + o.n);
  const vol = niv.get(o.n); if (vol) p.vol = vol;
  const es = nombre(o.n, 'es'), ca = nombre(o.n, 'ca'), de = desc(o.v, 'es');
  caN[es] = ca; caD[de] = desc(o.v, 'ca');
  filas.push({ c: ORDEN.indexOf(o.c), top: o.top ? 0 : 1, i, f: [es, o.n, o.c, p, de, desc(o.v, 'en')] });
});
if (filas.some(f => f.c < 0)) throw new Error('categoría');
filas.sort((a, b) => a.c - b.c || a.top - b.top || a.i - b.i);
const J = x => JSON.stringify(x);
let out = `/* ============================================================================
   OKTOWALLET · los presets de fábrica
   ${filas.length}, con el volumen que los deja a −20 LUFS en la frase de prueba de
   su categoría y el pico por debajo de −1 dBFS (\`_fuentes/oktowallet/nivelar.js\`).
   La letra del principio dice qué motor suena: A, B o los dos.
   ========================================================================== */
PRESETS_FAB.oktowallet = [
${filas.map(f => '  ' + J(f.f)).join(',\n')}
];
Object.assign(PRESETS_CA_N, ${J(caN)});
Object.assign(PRESETS_CA_D, ${J(caD)});
`;
fs.writeFileSync(__dirname + '/pieza/presets.js', out);
console.log(filas.length, 'presets', out.length, 'bytes', Object.keys(caD).length, 'descripciones');
console.log(filas.slice(0, 3).map(f => J(f.f)).join('\n'));
