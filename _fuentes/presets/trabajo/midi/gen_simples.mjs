// Genera arpeg, chord, pitch y turing
import fs from 'fs';
const escribe = (tipo, out) => {
  const ficha = JSON.parse(fs.readFileSync(new URL('../../fichas/' + tipo + '.json', import.meta.url))).p;
  for (const pr of out) for (const x of ficha) if (pr.p[x.k] != null && Math.abs(pr.p[x.k] - x.d) < 1e-9) delete pr.p[x.k];
  fs.writeFileSync(new URL('../../presets/' + tipo + '.json', import.meta.url), JSON.stringify(out, null, 1));
  for (const p of out) { if (p.n.length > 22 || p.en.length > 22) console.log('NOMBRE LARGO', p.n, p.en); if (p.d.length > 100 || p.den.length > 100) console.log('D LARGA', p.n, p.d.length, p.den.length); }
  console.log(tipo, out.length);
};
// ------------------------------------------------ ARPEG
// mode: 0 arriba 1 abajo 2 arriba-abajo 3 abajo-arriba 4 aleatorio 5 acorde · rate: 0 1/4 1 1/8 2 1/8T 3 1/16 4 1/16T 5 1/32
const A = [];
const a = (n, en, cat, p, d, den) => A.push({ n, en, cat, p, d, den });
a('Ida y vuelta trance', 'Trance Up-Down', 'Trance', { mode: 2, rate: 3, oct: 2, gate: 0.45, hold: 1 },
  'Sube y baja dos octavas a semicorcheas, picado y con Hold: el arpegio del trance', 'Up and down two octaves in 16ths, clipped, with Hold: the trance arpeggio');
a('Escalera de Berlín', 'Berlin Staircase', 'Arpegios', { mode: 0, rate: 3, oct: 3, gate: 0.3, hold: 1 },
  'Sube tres octavas a semicorcheas muy cortas, como un secuenciador analógico de la escuela de Berlín', 'Climbs three octaves in very short 16ths, like a Berlin School analogue sequencer');
a('Tresillos que caen', 'Falling Triplets', 'Arpegios', { mode: 1, rate: 4, oct: 2, gate: 0.6 },
  'Baja dos octavas en tresillos de semicorchea: seis notas por pulso que ruedan contra el cuatro', 'Falls two octaves in 16th triplets: six notes a beat rolling against the four');
a('Octavas disco', 'Disco Octaves', 'Disco', { mode: 0, rate: 1, oct: 2, gate: 0.5 },
  'Con una nota da el bajo de octavas partidas a corcheas; con un acorde, un arpegio de dos octavas', 'One note gives broken-octave eighths; a chord gives a two-octave arpeggio');
a('Octavas hi-NRG', 'Hi-NRG Octaves', 'Disco', { mode: 0, rate: 3, oct: 2, gate: 0.35 },
  'Con una nota, octavas a semicorcheas cortas: el bajo secuenciado del hi-NRG y el italo', 'One note gives short 16th octaves: the sequenced bass of hi-NRG and italo');
a('Stab a corcheas', 'Eighth Stabs', 'House', { mode: 5, rate: 1, gate: 0.18, hold: 1 },
  'Repite el acorde entero a corcheas, muy corto: el stab de órgano o de piano del house', 'Repeats the whole chord in short eighths: the house organ or piano stab');
a('Puerta trance', 'Trance Gate', 'Trance', { mode: 5, rate: 3, gate: 0.5, hold: 1 },
  'El acorde troceado a semicorcheas a medio paso: la puerta rítmica de los pads del trance', 'The chord chopped into half-length 16ths: the rhythmic gate of trance pads');
a('Lluvia ambient', 'Ambient Rain', 'Ambient', { mode: 4, rate: 1, oct: 3, gate: 1.7, vel: 70, hold: 1, seed: 23 },
  'Notas del acorde al azar en tres octavas, largas y solapadas y más flojas: para pianos y campanas', 'Random chord notes over three octaves, long, overlapping and softer: for pianos and bells');
escribe('arpeg', A);
// ------------------------------------------------ CHORD
const C = [];
const c = (n, en, cat, v, d, den, extra) => { const p = {}; v.forEach(([s, vel], i) => { p['s' + (i + 1)] = s; if (vel != null) p['v' + (i + 1)] = vel; }); Object.assign(p, extra || {}); C.push({ n, en, cat, p, d, den }); };
c('Tríada menor', 'Minor Triad', 'Acordes', [[3], [7], [-12, 80]],
  'Tercera menor y quinta, con la raíz doblada una octava abajo un poco más floja', 'Minor third and fifth, with the root doubled an octave below, a little softer');
c('Séptima menor', 'Minor Seventh', 'Acordes', [[3], [7], [10]],
  'Menor con 7.ª: 3, 7 y 10 semitonos, el acorde de casi todo el techno y el house', 'Minor with a 7th: 3, 7 and 10 semitones, the chord behind most techno and house');
c('Séptimas de la escala', 'Diatonic Sevenths', 'Acordes', [[4], [7], [11]],
  'Cuatriada ajustada a la escala del proyecto: cada grado da la séptima que le toca', 'Four-note chord snapped to the project key: each degree gets its own seventh', { scl: 1 });
c('Cuartas modales', 'Modal Fourths', 'Acordes', [[5, 90], [10, 90], [15, 90], [19]],
  'Tres cuartas y una tercera mayor encima: el voicing «So What» del jazz modal', 'Three fourths and a major third on top: the "So What" voicing of modal jazz');
c('Stab de dub', 'Dub Stab', 'Dub', [[3, 85], [7, 85], [10, 90], [14]],
  'Menor con 7.ª y 9.ª, cerrado y con la novena arriba: el acorde del dub techno', 'Minor 7th with a 9th, close voiced with the ninth on top: the dub techno chord');
c('Stab invertido', 'Inverted Stab', 'House', [[-2, 90], [3], [7]],
  'Menor 7.ª en tercera inversión, la séptima debajo de la raíz: el stab de órgano del house', 'Minor 7th in third inversion, seventh under the root: the house organ stab');
c('Menor once', 'Minor Eleven', 'House', [[3, 85], [7, 80], [10, 85], [14, 75], [17, 90]],
  'Menor 7.ª con 9.ª y 11.ª, voces altas más suaves: el acorde ancho del deep house', 'Minor 7th with 9th and 11th, upper voices softer: the wide deep house chord');
c('Mayor nueve', 'Major Nine', 'Disco', [[4, 90], [7, 85], [11, 90], [14]],
  'Mayor 7.ª con 9.ª: el acorde brillante de la disco y del house de los 90', 'Major 7th with a 9th: the bright chord of disco and 90s house');
c('Quinta y octava', 'Fifth and Octave', 'Techno', [[7], [12, 90], [-12, 85]],
  'Raíz, quinta, octava y octava baja, sin tercera: ni mayor ni menor, para stabs secos', 'Root, fifth, octave and sub octave, no third: neither major nor minor, for dry stabs');
c('Stab rave', 'Rave Stab', 'Techno', [[3], [7], [12], [-12, 90]],
  'Tríada menor doblada en dos octavas: el stab grueso del rave y del hardcore', 'Minor triad doubled across two octaves: the fat rave and hardcore stab');
c('Novena dominante', 'Dominant Ninth', 'Funk', [[4, 90], [10, 90], [14]],
  'Tercera, séptima menor y novena: el acorde de nueve del funk, sin la quinta', 'Third, minor seventh and ninth: the funk ninth chord, fifth left out');
c('Menor nueve lo-fi', 'Lo-fi Minor Nine', 'Hip hop', [[-12, 75], [3, 85], [10, 85], [14, 90]],
  'Menor 9.ª sin quinta y con la raíz abajo: el voicing de piano eléctrico del hip hop lo-fi', 'Minor 9th without the fifth, root below: the electric piano voicing of lo-fi hip hop');
c('Lidio abierto', 'Open Lydian', 'Ambient', [[-12, 80], [7, 85], [11, 80], [14, 85], [18, 75]],
  'Mayor 7.ª con 9.ª y 11.ª aumentada repartida en tres octavas: claro y suspendido', 'Major 7th with 9th and sharp 11th spread over three octaves: bright and floating');
c('Racimo cromático', 'Chromatic Cluster', 'Experimentales', [[1, 90], [2, 90], [3, 90]],
  'Cuatro semitonos seguidos a la vez: un cluster, roce puro para texturas y golpes', 'Four adjacent semitones at once: a cluster, pure friction for textures and hits');
c('Acorde místico', 'Mystic Chord', 'Experimentales', [[6, 90], [10, 90], [16, 85], [21, 85], [26]],
  'Cuartas aumentadas, disminuidas y justas apiladas: el acorde místico de Scriabin', 'Stacked augmented, diminished and perfect fourths: Scriabin\'s mystic chord');
c('Octavas', 'Octaves', 'Utilidad', [[-12, 90], [12, 90]],
  'La nota una octava abajo y otra arriba: engorda sin tocar la armonía', 'The note an octave below and one above: thickens without touching the harmony');
escribe('chord', C);
// ------------------------------------------------ PITCH
escribe('pitch', [
  { n: 'Octava abajo', en: 'Octave Down', cat: 'Utilidad', p: { st: -12 }, d: 'Doce semitonos abajo: el teclado suena una octava más grave', den: 'Twelve semitones down: the keyboard plays an octave lower' },
  { n: 'Octava arriba', en: 'Octave Up', cat: 'Utilidad', p: { st: 12 }, d: 'Doce semitonos arriba: el teclado suena una octava más aguda', den: 'Twelve semitones up: the keyboard plays an octave higher' },
  { n: 'Al sótano', en: 'Down to the Sub', cat: 'Utilidad', p: { st: -24, fold: 1 }, d: 'Dos octavas abajo, plegando al rango lo que se salga: para llevar una línea al sub', den: 'Two octaves down, folding back anything out of range: to drop a line into the sub' }
]);
// ------------------------------------------------ TURING
const T = [];
const t = (n, en, cat, p, d, den) => T.push({ n, en, cat, p, d, den });
t('Bajo en bucle', 'Looped Bass', 'Techno', { len: 8, prob: 0, rate: 3, root: 36, range: 1, dens: 0.8, gate: 0.45, vrnd: 0.3, seed: 65 },
  'Ocho pasos sin mutación en una octava grave: un bajo de techno que se repite, cambia de Semilla', 'Eight steps, no mutation, one low octave: a repeating techno bass; change the Seed');
t('Ácido en deriva', 'Drifting Acid', 'Acid', { len: 16, prob: 0.06, rate: 3, root: 36, range: 2, dens: 0.85, gate: 0.5, vrnd: 0.5, seed: 191 },
  'Dieciséis pasos graves que mutan muy poco; el azar de velocidad hace de acento', 'Sixteen low steps mutating very slowly; velocity randomness stands in for accent');
t('Secuencia de Berlín', 'Berlin Sequence', 'Arpegios', { len: 16, prob: 0.03, rate: 3, root: 48, range: 2, dens: 1, gate: 0.35, vrnd: 0.15, seed: 208 },
  'Todas las semicorcheas suenan, cortas, y la frase deriva despacio: el ostinato que evoluciona', 'Every 16th plays, short, and the phrase drifts slowly: the evolving ostinato');
t('Goteo minimal', 'Minimal Drip', 'Minimal', { len: 16, prob: 0.02, rate: 3, root: 60, range: 1, dens: 0.3, gate: 0.15, vel: 90, seed: 145 },
  'Pocas notas agudas y muy cortas en una octava: el clic melódico del minimal', 'Few, very short high notes within one octave: the melodic click of minimal');
t('Eco dub', 'Dub Echo', 'Dub', { len: 8, prob: 0.04, rate: 1, root: 48, range: 1, dens: 0.4, gate: 0.25, vrnd: 0.3, seed: 253 },
  'Corcheas escasas y cortas en una octava, que dejan sitio a un delay', 'Sparse, short eighths within one octave, leaving room for a delay');
t('Campanas lentas', 'Slow Bells', 'Ambient', { len: 12, prob: 0.25, rate: 0, root: 60, range: 2, dens: 0.6, gate: 1.8, vel: 80, vrnd: 0.4, seed: 123 },
  'Negras largas y solapadas que cambian a menudo, en dos octavas: para pianos, campanas y pads', 'Long, overlapping quarters that change often, over two octaves: for pianos, bells and pads');
t('Tresillos errantes', 'Wandering Triplets', 'Experimentales', { len: 9, prob: 0.15, rate: 2, root: 48, range: 3, dens: 0.7, gate: 0.6, seed: 145 },
  'Nueve pasos en tresillos de corchea por tres octavas: una frase que nunca cae igual en el compás', 'Nine steps in eighth triplets over three octaves: a phrase that never lands the same way');
t('Ruido de notas', 'Note Noise', 'Experimentales', { len: 16, prob: 1, rate: 3, root: 36, range: 4, dens: 0.75, gate: 0.4, vrnd: 0.6, seed: 356 },
  'Mutación al máximo por cuatro octavas: azar puro, cada vuelta es otra', 'Mutation at full over four octaves: pure chance, every pass is new');
escribe('turing', T);
