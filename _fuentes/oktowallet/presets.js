// Los 253 presets: los 150 de la beta 0.7.1 y los 103 que el autor dejó fuera en la 0.5 (sacados de la 0.4).
const s4 = require('./spec_9694754.js'), s7 = require('./spec_79761c9.js');
const P7 = new Map(s7.PRESETS.map(p => [p.name, p]));
const lista = [];
for (const p of s7.PRESETS) lista.push({ n: p.name, cat: p.cat, v: p.v, top: s7.PRESETS.indexOf(p) < s7.TOP });
for (const n of s7.LEFT_OUT) { const p = s4.PRESETS.find(q => q.name === n); lista.push({ n, cat: p.cat, v: p.v, fuera: true }); }
const CAT = { Bass: 'Bajos', Lead: 'Leads', Keys: 'Teclas', Organ: 'Órganos', Pad: 'Pads', Strings: 'Cuerdas', 'Brass & Wind': 'Metales',
  Pluck: 'Plucks', 'Bells & Mallets': 'Campanas', FX: 'Experimentales', 'Drums & Perc': 'Percusión', Init: 'Experimentales' };
const POR_NOMBRE = [
  ['Percusión', /\b(Hat|Snare|Kick|Tom|Wood Block)\b/], ['Bajos', /Bass|Reese|Sub Pluck/], ['Órganos', /Organ|Pipe/],
  ['Cuerdas', /String|Cello|Violin|Viola|Spiccato|Pizzicato|Ensemble\b|Tremolo/], ['Metales', /Brass|Horn/],
  ['Leads', /Lead|Flute|Clarinet|Scream|Whistle|Chip/], ['Campanas', /Bell|Mallet|Glock|Xylo|Vibra|Marimba|Music Box/],
  ['Plucks', /Pluck|Harp|Koto/], ['Teclas', /Keys|Piano|Clav|Tine|E-Piano|Wurli/], ['Stabs', /Stab/],
  ['Pads', /Pad|Choir|Dawn|Phase Is The Sound/], ['Experimentales', /Sweep|Riser|Scanner|Siren|Laser|Glitch|Robot|UFO|Alarm|Computer|Reverse|Edge|Burble|Alien/],
  ['Texturas', /Wind|Wash|Texture/]];
function cat(o) {
  if (o.cat !== 'Source Phase' && CAT[o.cat]) {
    // dentro de «Brass & Wind», las flautas y el clarinete van con los leads; los golpes de metal, con los stabs
    if (o.cat === 'Brass & Wind' && /Flute|Clarinet/.test(o.n)) return 'Leads';
    if (/Stab/.test(o.n)) return 'Stabs';
    if (o.cat === 'FX' && /Wind|Wash/.test(o.n)) return 'Texturas';
    return CAT[o.cat];
  }
  const base = o.n.replace(/ Shift$/, ''), b = base !== o.n && lista.find(q => q.n === base);
  if (b) return cat(b);
  if (/Acid/.test(o.n)) return 'Bajos';
  if (/Pad/.test(o.n)) return 'Pads';
  for (const [c, re] of POR_NOMBRE) if (re.test(o.n)) return c;
  return 'Texturas';
}
for (const o of lista) o.c = cat(o);
module.exports = { lista, s7 };
if (require.main === module) {
  const k = {}; lista.forEach(o => k[o.c] = (k[o.c] || 0) + 1); console.log(lista.length, k);
  console.log(lista.filter(o => o.cat === 'Source Phase' || o.fuera).map(o => o.n + ' → ' + o.c).join('\n'));
}
