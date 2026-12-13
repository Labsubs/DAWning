// Genera auralbeats y auralseq. Proporciones con nombre a toda precisión.
import fs from 'fs';
const PHI = (1 + Math.sqrt(5)) / 2;
const R = { phi: 2 - PHI, phi4: 1 / Math.pow(PHI, 4), r2: Math.SQRT2 - 1, e: 1 / Math.E, pi: Math.PI - 3, '3/8': 0.375, '1/4': 0.25, '1/2': 0.5 };
const LECT = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 6 };
const escribe = (tipo, out) => {
  const ficha = JSON.parse(fs.readFileSync(new URL('../../fichas/' + tipo + '.json', import.meta.url))).p;
  for (const pr of out) for (const x of ficha) if (pr.p[x.k] != null && Math.abs(pr.p[x.k] - x.d) < 1e-12) delete pr.p[x.k];
  fs.writeFileSync(new URL('../../presets/' + tipo + '.json', import.meta.url), JSON.stringify(out, null, 1));
  for (const p of out) { if (p.n.length > 22 || p.en.length > 22) console.log('NOMBRE LARGO', p.n, p.en); if (p.d.length > 100 || p.den.length > 100) console.log('D LARGA', p.n, p.d.length, p.den.length); }
  console.log(tipo, out.length);
};
// voz rítmica: [prop, letra 'A'|'B', lectura, fase, desplazar, vel]
const ritmo = (i, [a, t, l, f, o, v]) => ({ ['a' + i]: R[a], ['t' + i]: t === 'B' ? 1 : 0, ['l' + i]: LECT[l], ['f' + i]: f || 0, ['o' + i]: o || 0, ['v' + i]: v });
const ab = (voces, extra) => { const p = {}; voces.forEach((z, k) => { if (z === null) p['m' + (k + 1)] = 1; else Object.assign(p, ritmo(k + 1, z)); }); return Object.assign(p, extra || {}); };
// Fórmulas exactas: negras = ['1/2','B',2,0.5]; contratiempo = ['1/2','B',2,0]; 2 y 4 = ['1/2','B',4,0]
const NEGRAS = ['1/2', 'B', 2, 0.5, 0], CONTRA = ['1/2', 'B', 2, 0, 0], DOSYCUATRO = ['1/2', 'B', 4, 0, 0];
const B = [];
const b = (n, en, cat, p, d, den) => B.push({ n, en, cat, p, d, den });
b('Techno áureo', 'Golden Techno', 'Techno', ab([[...NEGRAS, 112], ['phi', 'A', 1, 0, 0, 78], [...DOSYCUATRO, 100], ['e', 'B', 3, 0.2, 2, 84]]),
  'Bombo a negras y palmas en 2 y 4 exactos; charles con la palabra de Fibonacci y un tom cada tres',
  'Exact quarter kick and claps on 2 and 4; Fibonacci-word hats and a tom read every three steps');
b('House áureo', 'Golden House', 'House', ab([[...NEGRAS, 112], [...CONTRA, 96], [...DOSYCUATRO, 100], ['phi4', 'B', 1, 0.5, 1, 78]], { grv: 1 }),
  'Cuatro por cuatro, charles a contratiempo y palmas exactos, y una percusión rara con φ⁴; al groove',
  'Four-to-the-floor, offbeat hat and claps exact, plus a rare φ⁴ percussion; follows the groove');
b('Electro en tresillo', 'Tresillo Electro', 'Electro', ab([['3/8', 'B', 2, 0.75, 0, 120], ['pi', 'A', 1, 0, 0, 84], [...DOSYCUATRO, 110], ['r2', 'B', 3, 0, 1, 90]]),
  'Bombo en tresillo 3-3-2 con 3/8, palmas en 2 y 4 y semicorcheas con huecos de π que no se repiten',
  'A 3-3-2 tresillo kick from 3/8, claps on 2 and 4 and 16ths with never-repeating π gaps');
const COMPAS = ['1/4', 'B', 4, 0.75, 0];   // el 1 de cada compás, exacto
b('Breaks de Fibonacci', 'Fibonacci Breaks', 'Breaks', ab([[...COMPAS, 120], ['phi', 'A', 1, 0, 0, 74], [...DOSYCUATRO, 114], ['phi', 'B', 3, 0.9, 3, 108]], { n4: 36 }),
  'Bombo en el 1 y otro que cae con φ cada tres pasos y nunca repite compás; caja en 2 y 4',
  'Kick on the 1 plus a second one falling by φ every three steps, never the same bar; snare on 2 and 4');
b('Boom bap irracional', 'Irrational Boom Bap', 'Hip hop', ab([[...COMPAS, 118], ['1/2', 'B', 1, 0.5, 0, 76], [...DOSYCUATRO, 112], ['phi', 'B', 2, 0.5, 1, 104]], { n4: 36, grv: 1 }),
  'Bombo en el 1 y réplicas con φ en las semicorcheas sueltas, caja en 2 y 4 y corcheas; pide swing',
  'Kick on the 1 with φ answers on the odd 16ths, snare on 2 and 4 and eighth hats; wants swing');
b('Dub en 1/e', 'Dub in 1/e', 'Dub', ab([[...NEGRAS, 100], ['phi4', 'B', 1, 0.3, 0, 64], ['e', 'B', 4, 0, 0, 70], ['r2', 'B', 3, 0.5, 0, 72]], { gate: 0.4 }),
  'Bombo a negras, charles escasos con φ⁴ y unas palmas que caen en un pulso de cada tres, con 1/e',
  'Quarter kick, sparse φ⁴ hats and claps landing on about one beat in three, from 1/e');
b('Minimal de π', 'Minimal π', 'Minimal', ab([[...NEGRAS, 110], [...CONTRA, 88], null, ['pi', 'B', 1, 0.4, 0, 96]], { gate: 0.25 }),
  'Bombo y charles a contratiempo, y un clic de percusión que cae con π: dos por compás, nunca igual',
  'Kick and offbeat hat, plus a percussion click falling by π: two a bar, never the same');
b('Polimetría áurea', 'Golden Polymeter', 'Experimentales', ab([['e', 'A', 3, 0, 0, 112], ['r2', 'B', 1, 0.5, 0, 80], ['phi', 'B', 5, 0, 2, 100], ['phi4', 'A', 2, 0.7, 1, 84]]),
  'Cuatro voces irracionales leyendo cada 3, 1, 5 y 2 pasos: un ritmo ordenado que no vuelve nunca',
  'Four irrational voices reading every 3, 1, 5 and 2 steps: an ordered rhythm that never returns');
escribe('auralbeats', B);
// ---------------------------------------------------------------- AURALSEQ
// voz: { r: [prop, letra, lectura, fase, despl], h: 'ROT'|'PASEO', b: prop|número, rg: rango, c: octava, v, g }
const aq = (voces, extra) => { const p = {}; voces.forEach((z, k) => { const i = k + 1; if (!z) { p['m' + i] = 1; return; }
  Object.assign(p, ritmo(i, [...z.r, z.v])); p['h' + i] = z.h === 'PASEO' ? 1 : 0; p['b' + i] = typeof z.b === 'number' ? z.b : R[z.b];
  p['r' + i] = z.rg; p['c' + i] = z.c; p['g' + i] = z.g ? 1 : 0; });
  return Object.assign(p, extra || {}); };
const Q = [];
const q = (n, en, cat, p, d, den) => Q.push({ n, en, cat, p, d, den });
q('Disco áureo', 'Golden Disco', 'Disco', aq([
  { r: NEGRAS, h: 'ROT', b: 'phi', rg: 1, c: 2, v: 110 }, { r: CONTRA, h: 'ROT', b: 'phi', rg: 1, c: 3, v: 100 },
  { r: ['phi', 'B', 2, 0.3, 0], h: 'ROT', b: 'phi', rg: 8, c: 4, v: 88 }, null], { gate: 0.45 }),
  'Bajo de octavas exacto a corcheas, abajo en el pulso y arriba en el «y»; melodía que rota con φ',
  'Exact eighth-note octave bass, low on the beat and high on the "and", with a melody rotating by φ');
q('Galope italo', 'Italo Gallop', 'Disco', aq([
  { r: ['1/2', 'B', 1, 0.5, 0], h: 'ROT', b: 'phi', rg: 1, c: 2, v: 108 }, { r: ['1/2', 'B', 1, 0, 0], h: 'ROT', b: 'phi', rg: 1, c: 3, v: 92 },
  { r: ['r2', 'B', 2, 0, 0], h: 'ROT', b: '3/8', rg: 5, c: 4, v: 90 }, null], { gate: 0.4 }),
  'Octavas a semicorcheas como el bajo del italo y el hi-NRG, con un arpegio de 3/8 que entra con √2',
  'Sixteenth-note octaves like italo and hi-NRG bass, with a 3/8 arpeggio entering by √2');
q('Berlín entrelazado', 'Interlaced Berlin', 'Arpegios', aq([
  { r: ['1/2', 'B', 1, 0.5, 0], h: 'ROT', b: '3/8', rg: 8, c: 3, v: 100 }, { r: ['1/2', 'B', 1, 0, 0], h: 'ROT', b: 'phi', rg: 5, c: 4, v: 84 },
  { r: ['1/4', 'B', 4, 0.75, 0], h: 'PASEO', b: 'phi', rg: 3, c: 2, v: 104, g: 1 }, null], { gate: 0.3 }),
  'Dos rotaciones a semicorcheas alternas, 3/8 y φ, sobre un bajo ligado por compás: ostinato de Berlín',
  'Two rotations on alternate 16ths, 3/8 and φ, over a tied bass note per bar: a Berlin ostinato');
q('Ácido áureo', 'Golden Acid', 'Acid', aq([
  { r: ['phi', 'A', 1, 0, 0], h: 'PASEO', b: 'r2', rg: 8, c: 2, v: 96 }, { r: ['phi4', 'B', 1, 0, 2], h: 'ROT', b: 'phi', rg: 1, c: 3, v: 124 },
  null, null], { gate: 0.5 }),
  'Línea grave que pasea con √2 por la escala en semicorcheas de Fibonacci y octavas fuertes sueltas',
  'A low line walking the scale by √2 on Fibonacci 16ths, with loud stray octaves');
q('Dub de proporciones', 'Proportional Dub', 'Dub', aq([
  { r: ['3/8', 'A', 4, 0, 0], h: 'ROT', b: 0.5, rg: 8, c: 2, v: 104, g: 1 }, { r: ['pi', 'B', 1, 0.5, 0], h: 'ROT', b: 'phi', rg: 5, c: 4, v: 80 },
  null, null], { gate: 0.3 }),
  'Bajo ligado de tónica y quinta en cinco de cada ocho pulsos y notas agudas escasas con π, para eco',
  'A tied tonic-and-fifth bass on five beats in eight, and sparse high π notes for the echo');
q('Cuatro capas lentas', 'Four Slow Layers', 'Ambient', aq([
  { r: ['e', 'B', 8, 0, 0], h: 'ROT', b: 'phi', rg: 7, c: 4, v: 72, g: 1 }, { r: ['r2', 'B', 6, 0.5, 3], h: 'PASEO', b: 'phi4', rg: 5, c: 5, v: 60 },
  { r: ['phi', 'A', 5, 0, 0], h: 'ROT', b: '3/8', rg: 4, c: 3, v: 76, g: 1 }, { r: ['pi', 'B', 3, 0.3, 0], h: 'ROT', b: 'phi', rg: 7, c: 6, v: 56 }], { gate: 1 }),
  'Cuatro voces lentas que leen cada 8, 6, 5 y 3 pasos: capas que nunca coinciden, a lo Eno',
  'Four slow voices reading every 8, 6, 5 and 3 steps: layers that never line up, Eno-style');
q('Minimal de π', 'Minimal π', 'Minimal', aq([
  { r: ['pi', 'B', 1, 0.4, 0], h: 'ROT', b: 'phi', rg: 3, c: 4, v: 96 }, { r: ['phi4', 'B', 2, 0, 1], h: 'PASEO', b: 'phi', rg: 2, c: 3, v: 84 },
  null, null], { gate: 0.2 }),
  'Dos voces de notas cortas y escasas, una con π y otra con φ⁴ que alterna dos grados',
  'Two voices of short, sparse notes, one by π and one by φ⁴ alternating two degrees');
q('Techno rodante', 'Rolling Techno', 'Techno', aq([
  { r: ['1/4', 'A', 1, 0.75, 0], h: 'ROT', b: 'phi', rg: 1, c: 2, v: 100 }, { r: ['phi', 'B', 2, 0.3, 0], h: 'ROT', b: '3/8', rg: 5, c: 4, v: 88 },
  null, { r: ['phi4', 'B', 1, 0.6, 1], h: 'ROT', b: 'phi', rg: 1, c: 3, v: 112 }], { gate: 0.5 }),
  'Bajo rodante exacto, tres semicorcheas por pulso, un riff de 3/8 que entra con φ y octavas sueltas',
  'Exact rolling bass, three 16ths per beat, a 3/8 riff entering by φ and stray octaves');
escribe('auralseq', Q);
