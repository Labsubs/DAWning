// Genera herr/presets/beatcells.json. 'X' acento, 'x' golpe, '.' nada.
import fs from 'fs';
const P = s => { const a = [...s].map(c => c === 'X' ? 2 : c === 'x' ? 1 : 0); while (a.length < 16) a.push(0); return a.slice(0, 16); };
// linea: [nota, patron, len]
const L = (nota, pat, len) => ({ nota, len: len || 16, mute: 0, pasos: P(pat || '') });
const lin = (...ls) => { const o = ls.slice(0, 8); const reserva = [45, 51, 38, 46, 37, 70, 56, 49]; let r = 0;
  while (o.length < 8) { let n = reserva[r++]; if (o.some(x => x.nota === n)) continue; o.push(L(n, '')); } return o; };
const out = [];
const pr = (n, en, cat, p, d, den) => out.push({ n, en, cat, p, d, den });
// ---------------- Techno
pr('Detroit 909', 'Detroit 909', 'Techno', { vel: 96, acc: 124, lineas: lin(
  L(36, 'X...X...X...X...'), L(39, '....X.......X...'), L(46, '..x...x...x...x.'),
  L(42, '.x.x.x.x.x.x.x.x'), L(37, '..........x..x..'), L(51, ''), L(38, ''), L(56, '')) },
  'Bombo a negras, palmas en 2 y 4, abierto a contratiempo y cerrados en las semicorcheas sueltas',
  'Four-to-the-floor kick, claps on 2 and 4, offbeat open hat and closed hats on the in-between 16ths');
pr('Nave berlinesa', 'Berlin Warehouse', 'Techno', { vel: 90, acc: 120, gate: 0.4, lineas: lin(
  L(36, 'X...X...X...X...'), L(46, '..X...X...X...X.'), L(42, 'xx.xxx.xxx.xxx.x'),
  L(51, 'x.x.x.x.x.x.x.x.'), L(39, '....x.......x...'), L(37, '...x.....x..', 12), L(45, ''), L(38, '')) },
  'Bombo seco, abierto acentuado, ride a corcheas y un aro de 12 pasos que se desfasa del compás',
  'Dry kick, accented open hat, eighth-note ride and a 12-step rim that drifts against the bar');
// ---------------- House
pr('Chicago a contratiempo', 'Chicago Offbeat', 'House', { vel: 78, acc: 118, grv: 1, lineas: lin(
  L(36, 'X...X...X...X...'), L(39, '....X.......X...'), L(46, '..X...X...X...X.'),
  L(42, 'X...X..xXx..X..x'), L(37, ''), L(54, ''), L(70, ''), L(49, '')) },
  'Cuatro por cuatro, palmas en 2 y 4 y el charles abierto entre bombos; cerrados de adorno, al groove',
  'Four-to-the-floor, claps on 2 and 4, open hat between kicks, ghost closed hats; follows the groove');
pr('Deep house', 'Deep House', 'House', { vel: 74, acc: 110, grv: 1, lineas: lin(
  L(36, 'X...X...X...X...'), L(39, '....X.......X...'), L(42, '..X...X...X.....'),
  L(46, '..............X.'), L(70, 'xxxxxxxxxxxxxxxx'), L(37, '...x......x.....'), L(38, ''), L(56, '')) },
  'Bombo a negras, palmas, cerrados a contratiempo que abren al final, maracas y aro sincopado',
  'Quarter kicks, claps, offbeat closed hats opening at the end, shaker 16ths and a syncopated rim');
// ---------------- Disco
pr('Disco de abierto', 'Open-Hat Disco', 'Disco', { vel: 84, acc: 118, lineas: lin(
  L(36, 'X...X...X...X...'), L(38, '....X.......X...'), L(46, '..X...X...X...X.'),
  L(42, 'Xx.xXx.xXx.xXx.x'), L(54, '....x.......x...'), L(63, ''), L(64, ''), L(49, '')) },
  'Bombo a negras, caja en 2 y 4, abierto en el «y» y cerrados a semicorcheas a dos manos',
  'Quarter kick, snare on 2 and 4, open hat on the "and", two-handed 16th closed hats');
pr('Disco con congas', 'Conga Disco', 'Disco', { vel: 80, acc: 116, grv: 1, lineas: lin(
  L(36, 'X...X...X...X...'), L(39, '....X.......X...'), L(42, 'xxXxxxXxxxXxxxXx'),
  L(63, '...x...x.x.x...x'), L(64, '......x.......x.'), L(54, '....x.......x...'), L(46, ''), L(56, '')) },
  'Cuatro por cuatro con charles a semicorcheas acentuados en el «y», congas y pandereta',
  'Four-to-the-floor, 16th hats accented on the "and", congas and tambourine');
// ---------------- Electro
pr('Electro 808', 'Electro 808', 'Electro', { vel: 100, acc: 127, lineas: lin(
  L(36, 'X.....X...X.....'), L(38, '....X.......X...'), L(39, '............X...'),
  L(42, 'xxx.xxxxxxx.xxxx'), L(46, '...............x'), L(56, '..x..x....x..x..'), L(45, ''), L(50, '')) },
  'Bombo en tresillo 3-3-2, caja en 2 y 4, semicorcheas con huecos, abierto al final y cencerro',
  'Tresillo 3-3-2 kick, snare on 2 and 4, gappy 16th hats, final open hat and cowbell');
pr('Electro sincopado', 'Syncopated Electro', 'Electro', { vel: 96, acc: 124, lineas: lin(
  L(36, 'X..X...X..X.....'), L(38, '....X.......X...'), L(42, 'x.x.x.x.x.x.x.xx'),
  L(37, '..x...x.......x.'), L(50, '.............x..'), L(45, '..............x.'), L(39, '....x.......x...'), L(56, '')) },
  'Bombo partido, caja y palmas en 2 y 4, corcheas con remate, aro y dos toms que cierran',
  'Broken kick, snare and claps on 2 and 4, eighth hats with a pickup, rim and a closing tom pair');
// ---------------- Breaks
pr('Break a lo amen', 'Amen-Style Break', 'Breaks', { vel: 64, acc: 122, lineas: lin(
  L(36, 'X.X.......xX....'), L(38, '....X..x.x..X..x'), L(51, 'x.x.x.x.x.x.x.x.'),
  L(46, ''), L(42, ''), L(49, ''), L(39, ''), L(37, '')) },
  'Bombo doble en el «y» del 3, caja con fantasmas y ride a corcheas: el idioma del break amen',
  'Double kick on the "and" of 3, ghosted snare and eighth ride: the amen break idiom');
pr('Breakbeat a dos pasos', 'Two-Step Breakbeat', 'Breaks', { vel: 76, acc: 124, lineas: lin(
  L(36, 'X.........X.....'), L(38, '....X......x.X..'), L(42, 'xxXxxxXxxxXxxxXx'),
  L(46, '......x.........'), L(39, ''), L(51, ''), L(37, ''), L(45, '')) },
  'Bombo en el 1 y el «y» del 3, caja en 2 y 4 con un fantasma y charles a semicorcheas',
  'Kick on 1 and the "and" of 3, snare on 2 and 4 with a ghost and 16th hats');
// ---------------- Hip hop
pr('Boom bap', 'Boom Bap', 'Hip hop', { vel: 84, acc: 120, grv: 1, lineas: lin(
  L(36, 'X......x..X.....'), L(38, '....X.......X...'), L(42, 'X.x.X.x.X.x.X.x.'),
  L(46, '..............x.'), L(37, ''), L(39, ''), L(56, ''), L(49, '')) },
  'Bombo en el 1, el «a» del 2 y el «y» del 3, caja en 2 y 4 y corcheas; pide el swing del proyecto',
  'Kick on 1, the "a" of 2 and the "and" of 3, snare on 2 and 4, eighth hats; wants project swing');
// ---------------- Funk
pr('Funk a semicorcheas', '16th-Note Funk', 'Funk', { vel: 72, acc: 118, grv: 1, lineas: lin(
  L(36, 'X.....x...X..x..'), L(38, '....X..x.x..X...'), L(42, 'XxxxXxxxXxxxXxxx'),
  L(46, '..............x.'), L(37, ''), L(39, ''), L(56, ''), L(45, '')) },
  'Bombo sincopado, caja con fantasmas en el «a» y el «e» y charles a semicorcheas acentuados',
  'Syncopated kick, snare with ghosts on the "a" and "e", accented 16th hats');
// ---------------- Dub
pr('Dub techno', 'Dub Techno', 'Dub', { vel: 78, acc: 108, gate: 0.4, lineas: lin(
  L(36, 'X...X...X...X...'), L(37, '...x......x..x..'), L(42, '..x...x...x...x.'),
  L(70, '.x.x.x.x.x.x.x.x'), L(38, '............x...'), L(46, ''), L(39, ''), L(45, '')) },
  'Bombo blando a negras, aro sincopado, cerrados y maracas suaves y una caja sólo en el 4',
  'Soft quarter kick, syncopated rim, gentle hats and shaker and a lone snare on 4');
// ---------------- Minimal
pr('Minimal de clics', 'Minimal Clicks', 'Minimal', { vel: 86, acc: 116, gate: 0.25, lineas: lin(
  L(36, 'X...X...X...X...'), L(42, '..x...x...x...x.'), L(37, 'x..x...', 7),
  L(39, '............X...'), L(75, 'x....x.x..', 10), L(70, '.x.x.x.x.x.x.x.x'), L(46, ''), L(56, '')) },
  'Bombo, cerrado a contratiempo y palmas en el 4; aro de 7 pasos y claves de 10 que nunca cuadran',
  'Kick, offbeat hat and claps on 4; a 7-step rim and 10-step claves that never line up');
// ---------------- Experimentales
pr('Bulería sobre cuatro', 'Bulería over Four', 'Experimentales', { vel: 70, acc: 118, lineas: lin(
  L(36, 'X...X...X...X...'), L(39, 'X..X..X.X.X.', 12), L(37, '.xx.xx.x.x.x', 12),
  L(42, '..x...x...x...x.'), L(45, ''), L(46, ''), L(38, ''), L(51, '')) },
  'Palmas de 12 con acentos de bulería (12, 3, 6, 8, 10) contra un bombo de 4: cuadra cada 3 compases',
  'A 12-step bulería clap (accents 12, 3, 6, 8, 10) over a four-beat kick: realigns every 3 bars');
fs.writeFileSync(new URL('../../presets/beatcells.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, 'presets');
for (const p of out) { if (p.n.length > 22 || p.en.length > 22) console.log('NOMBRE LARGO', p.n, p.en); if (p.d.length > 100 || p.den.length > 100) console.log('D LARGA', p.n, p.d.length, p.den.length); }
