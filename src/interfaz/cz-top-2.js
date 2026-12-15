(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { cztFabRegistrar });
/* categoría, volumen en décimas de dB, banco y número */
const CZT_FAB_I = '5,-121,0,A-1;5,-116,0,A-2;5,-99,0,A-3;6,-143,0,A-4;6,-115,0,A-5;6,-107,0,A-6;6,-97,0,A-7;6,-129,0,A-8;7,63,0,B-1;7,-18,0,B-2;7,-62,0,B-3;0,16,0,B-4;0,-17,0,B-5;0,-47,0,B-6;0,-11,0,B-7;7,35,0,B-8;5,-60,0,C-1;5,85,0,C-2;6,-121,0,C-3;1,-62,0,C-4;1,-87,0,C-5;1,-56,0,C-6;1,80,0,C-7;7,-23,0,C-8;3,-48,0,D-1;3,-28,0,D-2;3,-21,0,D-3;3,-60,0,D-4;3,-62,0,D-5;3,-64,0,D-6;3,34,0,D-7;3,61,0,D-8;4,-101,0,E-1;4,-95,0,E-2;4,-128,0,E-3;4,-131,0,E-4;4,-19,0,E-5;2,-81,0,E-6;2,-64,0,E-7;2,-77,0,E-8;9,-47,0,F-1;9,15,0,F-2;9,48,0,F-3;9,42,0,F-4;9,2,0,F-5;10,52,0,F-6;9,-39,0,F-7;9,-15,0,F-8;6,-93,0,G-1;6,-97,0,G-2;7,11,0,G-3;1,-35,0,G-4;1,-96,0,G-5;1,0,0,G-6;1,-33,0,G-7;11,-3,0,G-8;10,25,0,H-1;10,30,0,H-2;10,135,0,H-3;10,8,0,H-4;11,-42,0,H-5;13,-30,0,H-6;13,-66,0,H-7;13,-5,0,H-8;5,-88,1,00;5,-105,1,01;5,-101,1,02;6,-73,1,03;6,-45,1,04;6,-79,1,05;6,-133,1,06;6,-104,1,07;6,-45,1,08;6,-62,1,09;7,108,1,10;13,-40,1,11;2,-6,1,12;2,-49,1,13;5,-114,1,14;5,-76,1,15;6,-175,1,16;7,-12,1,17;7,-121,1,18;9,-8,1,19;4,-120,1,20;4,-81,1,22;4,-93,1,23;4,-36,1,24;2,-129,1,25;2,-97,1,26;2,-99,1,27;2,-92,1,28;1,-32,1,29;5,-4,1,30;1,-72,1,31;1,-109,1,32;6,-137,1,33;6,-107,1,34;1,45,1,35;1,-54,1,36;7,69,1,37;7,61,1,38;7,-34,1,39;1,-80,1,40;9,-62,1,41;1,-47,1,42;1,-29,1,43;2,-127,1,44;2,-125,1,45;2,-64,1,46;7,-23,1,47;1,-65,1,48;7,-14,1,49;3,-84,1,50;3,-97,1,51;3,-48,1,52;3,-59,1,53;3,240,1,54;3,36,1,55;3,4,1,56;3,45,1,57;3,-58,1,58;7,-3,1,59;9,-25,1,60;9,3,1,61;9,-48,1,62;9,200,1,63;9,-24,1,64;9,-155,1,65;9,23,1,66;9,40,1,67;9,-21,1,68;9,201,1,69;7,-43,1,70;7,-8,1,71;7,-90,1,72;13,-3,1,73;7,32,1,74;7,-52,1,75;0,-83,1,76;0,-54,1,77;0,108,1,78;0,-10,1,79;10,24,1,80;10,0,1,81;10,73,1,82;10,64,1,83;10,-4,1,84;10,9,1,85;10,54,1,86;10,57,1,87;10,-28,1,88;10,6,1,89;13,-51,1,92;13,59,1,94;13,48,1,95;13,-90,1,96;13,14,1,97;13,-132,1,98;11,-100,1,99;0,-102,2,Bassbling;4,-5,2,Churchs;13,-23,2,Duhrb;2,-142,2,Dungeon;13,0,2,Duu;13,30,2,Rremo;4,11,2,Sakral1;13,-124,2,Whrr';
const CZT_FAB_N = ["BRASS 1", "BRASS 2", "BRASS 3", "STRINGS 1", "STRINGS 2", "STRINGS 3", "STRINGS 4", "ORCHESTRA", "ACO.GUITAR", "JAZZ GUITAR", "ELEC.GUITAR", "SLAP BASS", "SYNTH.BASS", "ELEC.BASS 1", "ELEC.BASS 2", "HARP", "BRASS 4", "SAXOPHONE", "CELLO", "FLUTE", "WHISTLE", "HARMONICA", "RECORDER", "KOTO", "PIANO 1", "PIANO 2", "PIANO 3", "ELEC.PIANO", "HONKY-TONK", "FUNKY CLAVI.1", "FUNKY CLAVI.2", "HARPSICHORD", "JAZZ ORGAN 1", "JAZZ ORGAN 2", "PIPE ORGAN 1", "PIPE ORGAN 2", "ACCORDION", "VOICE 1", "VOICE 2", "VOICE 3", "MUSIC BOX", "VIBRAPHONE", "XYLOPHONE", "MARIMBA", "MALLET LOG", "AFRO-PERCUSSION", "BELLS", "METALLIC SOUND", "SYNTH.STRINGS", "FAT ENSEMBLE", "SITAR", "SYNTH.LEAD 1", "SYNTH.LEAD 2", "SYNTH.LEAD 3", "SYNTH.LEAD 4", "SWEEP SOUND 1", "SYNTH.DRUMS 1", "SYNTH.DRUMS 2", "CONGA", "STEEL DRUM", "SWEEP SOUND 2", "JET ROAR", "MOTORCYCLE", "TYPHOON SOUND", "Brass Ens. 1", "Brass Ens. 2", "Brass Ens. 3", "Symphonic Ens. 1", "Symphonic Ens. 2", "Symphonic Ens. 3", "String Ens. 1", "String Ens. 2", "Synth Ens. 1", "Synth Ens. 2", "Light Harp", "Mars Sound", "Southern Wing", "Magical Wind", "Funky Horn", "Slap Horn", "Sweet Strings", "Light Attack", "Synth Harp", "Metallic Sound · 230S", "Jazz Organ 1 · 230S", "Pipe Organ 1 · 230S", "Pipe Organ 2 · 230S", "Accordion · 230S", "Female Chorus", "Male Chorus", "Space Voice 1", "Space Voice 2", "Wah Voice", "Trumpet", "Flute · 230S", "Whistle · 230S", "Violin", "Cello · 230S", "Blues Harmonica", "Shakuhachi", "Koto · 230S", "Shamisen", "Qanun", "Synth Reed", "Pearl Drop", "Double Reed", "Meow Attack", "Soft Attack", "Fantasy 1", "Fantasy 2", "Plunk Extend", "Slash Reed", "Synth Sitar", "Piano 1 · 230S", "Piano 2 · 230S", "Piano 3 · 230S", "Honky-Tonk Piano", "Elec. Piano · 230S", "Harpsichord 1", "Harpsichord 2", "Synth Clavi.", "Metal Honky-Tonk", "Double Attack", "Bells · 230S", "Carillon", "Synth Celesta", "Synth Vib. 1", "Synth Vib. 2", "Synth Vib. 3", "Bell-Lyra", "Xylophone · 230S", "Soft Xylophone", "Marimba · 230S", "Aco. Guitar 1", "Aco. Guitar 2", "Semiaco. Guitar", "Feedback", "Elec. Guitar 1", "Elec. Guitar 2", "Elec. Bass 1 · 230S", "Elec. Bass 2 · 230S", "Slap Bass · 230S", "Metallic Bass", "Synth Drums 1 · 230S", "Synth Drums 2 · 230S", "Synth Drums 3", "Synth Clapper", "Tambourine", "Cowbell", "Conga · 230S", "Tabla", "Afro-Percussion · 230S", "Steel Drum · 230S", "Explosion", "Cavernous Sound", "Scratch Sound", "Computer Game", "Laser Gun", "Miracle", "Sweep", "Bassbling", "Churchs", "Duhrb", "Dungeon", "Duu", "Rremo", "Sakral1", "Whrr"];
const CZT_FAB_BANCOS = ['CZ-1', 'CZ-230S', 'and-kal'];
const CZT_FAB_CATS = ["Bajos", "Leads", "Pads", "Teclas", "Órganos", "Metales", "Cuerdas", "Plucks", "Stabs", "Campanas", "Percusión", "Texturas", "Drones", "Experimentales"];
let CZT_FAB_DEF = null;
function cztFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.cztop) return;
  const s = atob(CZT_FAB.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const l = [];
  CZT_FAB_I.split(';').forEach((x, i) => {
    const [c, v, bk, num] = x.split(',');
    const n = CZT_FAB_N[i], banco = CZT_FAB_BANCOS[+bk], cat = CZT_FAB_CATS[+c];
    const d = +bk === 0 ? ['Tono de fábrica ' + (i + 1) + ' del CZ-1', 'CZ-1 factory tone ' + (i + 1)]
      : +bk === 1 ? ['Preset ' + (+num) + ' del banco del CZ-230S', 'CZ-230S bank, preset ' + (+num)]
      : ['Tono libre de and-kal para el CZ-101', 'Free and-kal tone for the CZ-101'];
    const fila = [n, n, cat, null, d[0], d[1]];
    Object.defineProperty(fila, 3, { configurable: true, enumerable: true, get() {
      const p = cztParamsDe(b.slice(i * 144, i * 144 + 144));
      p.vol = +v / 10;
      /* Sólo lo que no es de fábrica, como los de los demás. */
      const D = CZT_FAB_DEF || (CZT_FAB_DEF = Object.fromEntries(cztParams().map(x => [x.k, x.d])));
      for (const k in p) if (k in D && JSON.stringify(p[k]) === JSON.stringify(D[k])) delete p[k];
      Object.defineProperty(fila, 3, { value: p, writable: true, enumerable: true, configurable: true });
      return p;
    } });
    l.push([+c, l.length, fila]);
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = n;
  });
  l.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  PRESETS_FAB.cztop = l.map(x => x[2]);
}
Object.assign(PRESETS_CA_PLANT, { 'Tono de fábrica § del CZ-§': 'To de fàbrica § del CZ-§', 'Preset § del banco del CZ-§S': 'Preset § del banc del CZ-§S' });
Object.assign(PRESETS_CA_D, { 'Tono libre de and-kal para el CZ-101': "To lliure d'and-kal per al CZ-101" });
try { cztFabRegistrar(); } catch (e) { console.warn('CZ-Top: los tonos de fábrica', e); }
/* ============================================================================
   RETROCHIPS · los presets de fábrica
   Los dieciséis sonidos y los dos kits de cada una de las nueve consolas, con
   sus mandos de fábrica, y los del Commodore 64 otra vez con el chip 8580:
   180. Por consola; `vol` los deja a −20 LUFS en la frase de prueba de su
   fila (`_fuentes/retrochips-wasm/voces/nivelar.mjs`).
   ========================================================================== */
})(); // ── fin de los nombres propios
