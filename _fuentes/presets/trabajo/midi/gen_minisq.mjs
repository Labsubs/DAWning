// Genera presets/minisq.json. Pasos: número = semitonos sobre la raíz (ON), '-' = ligado, '.' = OFF.
import fs from 'fs';
const PASO = { '4c': 0, '2c': 1, '1c': 2, '1/2': 3, '1/4': 4, '1/8': 5, '1/8T': 6, '1/16': 7, '1/16T': 8, '1/32': 9 };
function sq(pasos, o) {
  const range = o.range || 2, len = pasos.length, p = {};
  for (let i = 0; i < 16; i++) {
    const t = pasos[i % len];
    if (t === '.') { p['s' + (i + 1)] = 0; p['a' + (i + 1)] = 0; }
    else if (t === '-') { p['s' + (i + 1)] = 2; p['a' + (i + 1)] = 0; }
    else { if (t < 0 || t > range * 12) throw new Error('fuera de rango ' + t); p['s' + (i + 1)] = 1; p['a' + (i + 1)] = +(t / (range * 12)).toFixed(4); }
  }
  const r = { len, paso: PASO[o.paso || '1/16'] };
  if (o.dir) r.dir = o.dir;
  r.root = o.root ?? 48; if (o.oct) r.oct = o.oct; r.range = range; if (o.scl != null) r.scl = o.scl;
  r.gate = o.gate ?? 0.6; if (o.vel) r.vel = o.vel; if (o.grv) r.grv = o.grv;
  Object.assign(r, p);
  // quitar lo que coincide con la ficha
  const ficha = JSON.parse(fs.readFileSync(new URL('../../fichas/minisq.json', import.meta.url))).p;
  for (const x of ficha) if (r[x.k] != null && Math.abs(r[x.k] - x.d) < 1e-9) delete r[x.k];
  return r;
}
const out = [];
const pr = (n, en, cat, p, d, den) => out.push({ n, en, cat, p, d, den });
pr('Octavas disco', 'Disco Octaves', 'Disco', sq([0, 12, 0, 12, 0, 12, 10, 22], { paso: '1/8', root: 36, gate: 0.5 }),
  'Octavas partidas a corcheas, abajo en el pulso y arriba en el «y», con subida a la 7.ª al final',
  'Broken octaves in eighths, low on the beat and high on the "and", rising to the 7th at the end');
pr('Galope hi-NRG', 'Hi-NRG Gallop', 'Disco', sq([0, 12, 0, 12, 0, 12, 0, 12, 8, 20, 8, 20, 10, 22, 10, 22], { root: 36, gate: 0.4 }),
  'Octavas a semicorcheas como el bajo secuenciado del hi-NRG y el italo: i, VI y VII en un compás',
  'Sixteenth-note octaves like sequenced hi-NRG and italo bass: i, VI and VII in one bar');
pr('Ácida de dieciséis', 'Sixteen-Step Acid', 'Acid', sq([0, '-', 12, '.', 0, 15, 12, '-', 0, '.', 3, 0, 12, 10, '.', 7], { root: 36, gate: 0.5 }),
  'Raíz en los pulsos, saltos de octava, 3.ª y 7.ª menores y ligaduras; sin acentos: MiniSQ no tiene',
  'Root on the beats, octave jumps, minor 3rd and 7th and ties; no accents: MiniSQ has none');
pr('Ácida de trece', 'Thirteen-Step Acid', 'Acid', sq([0, 12, 0, '.', 1, 0, '-', 12, 10, '.', 0, 7, 6], { root: 36, gate: 0.45, scl: 0 }),
  'Trece pasos que se desfasan del compás; cromática: el semitono y el tritono se quedan con escala',
  'Thirteen steps drifting against the bar, chromatic: the semitone and tritone stay whatever the key');
pr('Pedal de Berlín', 'Berlin Pedal', 'Arpegios', sq([0, 12, 0, 15, 0, 19, 0, 15, 0, 12, 0, 10, 0, 7, 0, 10], { root: 48, gate: 0.35 }),
  'Ostinato de escuela de Berlín: la tónica repetida como pedal y una línea que sube y baja encima',
  'Berlin School ostinato: the tonic repeated as a pedal with a line rising and falling above it');
pr('Berlín de doce', 'Twelve-Step Berlin', 'Arpegios', sq([0, 7, 12, 15, 12, 7, 0, 7, 10, 15, 10, 7], { root: 48, gate: 0.4 }),
  'Arpegio de 12 semicorcheas contra el compás de 16: se desfasa y vuelve a cuadrar cada 3 compases',
  'A 12-sixteenth arpeggio against a 16-step bar: it drifts and realigns every 3 bars');
pr('Bajo rodante', 'Rolling Bass', 'Techno', sq(['.', 0, 0, 0, '.', 0, 0, 0, '.', 0, 0, 0, '.', 0, 12, 0], { root: 36, range: 1, gate: 0.55 }),
  'Tres semicorcheas por pulso que dejan el hueco al bombo, con una octava al final del compás',
  'Three sixteenths per beat leaving the downbeat to the kick, with an octave at the end of the bar');
pr('Bajo a contratiempo', 'Offbeat Bass', 'House', sq(['.', '.', 0, '.', '.', '.', 0, '.', '.', '.', 0, '.', '.', '.', 12, '.'], { root: 36, range: 1, gate: 0.8 }),
  'Una corchea en cada «y», entre los bombos, y la última a la octava: el bajo del house y del trance',
  'An eighth on every "and", between the kicks, the last one up an octave: house and trance bass');
pr('Dub de dos notas', 'Two-Note Dub', 'Dub', sq([12, '-', '-', '.', '.', '.', '.', 12, '-', '.', '.', '.', '.', '.', 7, '.'], { root: 24, gate: 0.9 }),
  'Sub largo y escaso: la tónica en el 1, otra en el «a» del 2 y la quinta de abajo al final',
  'Long, sparse sub: the tonic on 1, again on the "a" of 2 and the fifth below at the end');
pr('Goteo minimal', 'Minimal Drip', 'Minimal', sq([0, '.', '.', 7, '.', '.', 12, '.', 3, '.'], { root: 60, gate: 0.2 }),
  'Cuatro notas cortas en diez pasos: un goteo agudo que nunca cae dos veces en el mismo sitio',
  'Four short notes in ten steps: a high drip that never lands in the same place twice');
pr('Bajo electro', 'Electro Bass', 'Electro', sq([0, '.', '.', 0, '.', '.', 12, '.', '.', '.', 0, '.', 10, '.', 12, '.'], { root: 36, gate: 0.5 }),
  'Bajo que sigue a un bombo partido de electro, con saltos de octava y la 7.ª menor',
  'Bass following a broken electro kick, with octave jumps and the minor 7th');
pr('Funk de octavas', 'Funk Octaves', 'Funk', sq([0, '.', 12, 0, '.', 0, 10, 12, 0, '.', '.', 0, 12, '.', 7, 10], { root: 36, gate: 0.35, grv: 1 }),
  'Semicorcheas cortas y sincopadas con octavas, 5.ª y 7.ª; al groove del proyecto',
  'Short syncopated sixteenths with octaves, 5th and 7th; follows the project groove');
pr('Raíces por compás', 'Root per Bar', 'Ambient', sq([0, 8, 3, 10], { paso: '1c', root: 36, gate: 1 }),
  'Una nota por compás, i–VI–III–VII en menor: el pie para un pad o para Chordie detrás',
  'One note per bar, i–VI–III–VII in minor: the footing for a pad or for Chordie after it');
fs.writeFileSync(new URL('../../presets/minisq.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, 'presets');
for (const p of out) { if (p.n.length > 22 || p.en.length > 22) console.log('NOMBRE LARGO', p.n, p.en); if (p.d.length > 100 || p.den.length > 100) console.log('D LARGA', p.n, p.d.length, p.den.length); }
