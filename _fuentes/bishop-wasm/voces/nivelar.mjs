// Clasifica y nivela las voces de voces.json: escribe niveladas.json
import fs from 'fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(new URL('../bishop.wasm', import.meta.url))), {}).exports;
x.__wasm_call_ctors();
const sr = 48000; x.bsh_init(sr);
const N = x.bsh_n();
const FR = {
  Bajos: [[36,0,.75],[36,1,.5],[43,1.5,.5],[36,2,.75],[48,3,.25],[46,3.5,.5],[36,4,2]],
  Leads: [[60,0,.5],[63,.5,.5],[67,1,1],[70,2,.5],[72,2.5,1.5],[67,4,2]],
  Plucks: [[60,0,.25],[64,.5,.25],[67,1,.25],[72,1.5,.25],[67,2,.25],[64,2.5,.25],[60,3,1]],
  Stabs: [[60,0,.25],[60,.75,.25],[63,1.5,.25],[60,2.5,.25],[67,3,.5],[60,4,.25]],
  Campanas: [[72,0,1],[79,1,1],[76,2,2]],
  'Percusión': [[48,0,.5],[55,1,.5],[60,2,.5],[43,3,1]],
  acorde: [[48,0,4],[55,0,4],[64,0,4],[71,0,4]],
  Teclas: [[48,0,2],[55,0,2],[64,0,2],[45,2,2],[52,2,2],[60,2,2],[64,2,2]],
  Drones: [[36,0,6],[43,0,6]],
};
const frase = c => FR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas'].includes(c) ? FR.acorde : FR.Leads);
function render(v, notas, dur) {
  x.bsh_panico();
  const P = new Uint8Array(x.memory.buffer, x.bsh_patch(), 156); P.set(v); x.bsh_aplicar();
  const spb = 0.5, ev = [];
  notas.forEach(([p, b, d], i) => { ev.push([Math.round(b * spb * sr), 1, p, i + 1]); ev.push([Math.round((b + d) * spb * sr), 0, p, i + 1]); });
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const fin = dur || (Math.max(...ev.map(e => e[0])) + 2 * sr);
  const out = new Float32Array(fin); let k = 0;
  for (let f = 0; f < fin; f += N) {
    while (k < ev.length && ev[k][0] < f + N / 2) { const e = ev[k++]; if (e[1]) x.bsh_on(e[2], 100, e[3]); else x.bsh_off(e[3]); }
    x.bsh_bloque();
    const S = new Float32Array(x.memory.buffer, x.bsh_salida(), N);
    out.set(S.subarray(0, Math.min(N, fin - f)), f);
  }
  return out;
}
function bq(x, b, a) { const y = new Float64Array(x.length); let x1=0,x2=0,y1=0,y2=0; for (let i=0;i<x.length;i++){const v=x[i]; const o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2=x1;x1=v;y2=y1;y1=o;y[i]=o;} return y; }
function lufs(m) { // mono duplicado a L y R
  const k = bq(bq(m, [1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585]), [1,-2,1],[1,-1.99004745483398,0.99007225036621]);
  const B = 0.4*sr, H = 0.1*sr, z = [];
  for (let s = 0; s + B <= k.length; s += H) { let e = 0; for (let i = s; i < s + B; i++) e += k[i]*k[i]; z.push(2 * e / B); }
  const L = q => -0.691 + 10*Math.log10(q);
  let g = z.filter(q => L(q) > -70); if (!g.length) return -99;
  const rel = L(g.reduce((a,b)=>a+b,0)/g.length) - 10;
  g = g.filter(q => L(q) > rel);
  return L(g.reduce((a,b)=>a+b,0)/g.length);
}
const pico = a => { let p = 0; for (const v of a) { const q = Math.abs(v); if (q > p) p = q; } return p; };
// rasgos: una nota C4 1 s y suelta
function rasgos(v) {
  const o = render(v, [[60, 0, 2]], 2 * sr);
  const env = []; const W = 480; for (let i = 0; i + W <= o.length; i += W) { let p = 0; for (let j = i; j < i + W; j++) p = Math.max(p, Math.abs(o[j])); env.push(p); }
  const pk = Math.max(...env) || 1e-9, ipk = env.indexOf(pk);
  const at = ipk * 0.01, sus = env[90] / pk;
  let d20 = env.length; for (let i = ipk; i < env.length; i++) if (env[i] < pk * 0.1) { d20 = i; break; }
  return { at, sus, dec: (d20 - ipk) * 0.01, pk };
}
const R = [
  ['Drones', /DRONE|TAMBOURA/i],
  ['Leads', /FLUTE|FLT|PAN ?PIPE|BAG ?PIPE|QUENA|PICCOLO|WHISTL|RECORDER/i],
  ['Experimentales', /EFX|EFF\.|SND EFX|NOISE|LASER|HELICOP|MOTORCY|ALARM|CRICKET|CIGALES|BIRD|SPACE WAR|THUNDER|TRAFFIC|RANDOM|S&H|S-H |SCRATCH|INDUSTR|DENTIST|TYPEWRIT|AT&T|DOORBEL|ELEPHANT|HORROR|WEIRD|STRANGE|INSECT|JUNGLE|ZIBBLE|BUBBLE|HEAVY MACH|TAKE OFF|SPACEGHOST|ALIEN/i],
  ['Percusión', /DRUM|DRM|SNARE|KICK|\bBD\b|\bSD\b|4BD|CONGA|TIMBAL|CLAP|COWBELL|HI-?HAT|CYMBAL|SHAKER|CLAVES?\b|CLAVE-|AGOGO|CASTEN|TAIKO|MARACA|WOOD BLOCK|BLOCKS?\b|SIMMONS|PERC|KIT\b|TIN DRUM|POTSNPANS|KLIK|STEELLIDS|COWIMBA|HANDDRUM|AUTOHI/i],
  ['Bajos', /BASS(?!OON)|\bBAS\b|BAS$|BASSO\b|FM\.BASS/i],
  ['Órganos', /ORG|HAMMOND|B-?3\b|LESLIE|PIPE(?!S)|PIPES\b|HARMONIUM|ACCORD|CALIOPE|MUSETTE|LIMONAIRE|FARF|COMBO|HYMN|PORTATIVE|HOHNER-D|STEAM/i],
  ['Teclas', /PIANO|PIAN|PNO|\bPIA\b|PIA\.|E\.?-?P|RHOD|CLAV(?!E)|HARPSI|HARPSIC|CEMBALO|WURLI|HONKY|KEY|CP70|GRAND|PIANET|TINE|SPINET|\bPF\b|KURZ|SYNPIA/i],
  ['Campanas', /BELL|CHIME|GLOCK|VIBE|VIBRA|MARIMBA|RIMBA|XYLO|CELEST|MALLET|GAMELAN|MUSICBOX|MUSIC ?BOX|MUZAKBOX|GONG|METALLFON|DINGL|STEEL DRUM|STEEL KEY|GLASS|CRYSTAL|CRYSTL|KLOKKEN|TUB\.|TUB-|CLOCK|TWINCLE|SPARKLE|GLITTER|KALIMBA|KARIMBA|KARIMBOTOE|SANZA|TING/i],
  ['Metales', /BRASS|BRS|^BR[ .]|TRUMP|TRUMPT|TPT|TROMB|TBONE|HORN|HRN|TUBA|SAX|FANFARE|SYNBRS|BRASSSY/i],
  ['Cuerdas', /STRING|STRG|STRNG|\bSTG|\bSTR\b|STR PAD|VIOL|CELLO|CELLI|QUARTET|QRTET|FI ?DLE|ORCH|BOWED|ENSEMB/i],
  ['Plucks', /GUIT|GTR|HARP|HRP|KOTO|SITAR|BANJO|\bLUTE|PLUK|PLUC|PLUCK|PLK|PLICK|PICK|ZITHER|DULC|SHAMI|SHIYAMI|PIZZ|STRAT|TELECAST|SEGOVIA|THUMB|MANDOL|PLING|TORIM|STRUM|PLECTR/i],
  ['Leads', /LEAD|SOLO|\bLD\b|FLUTE|FLT|OBOE|CLARI|KLARI|BASSOON|PICCOLO|WHISTL|PAN ?PIPE|QUENA|HARMONICA|BAG ?PIPE|RECORDER|WIND/i],
  ['Pads', /PAD|CHOIR|CHOI|VOICE|VOCE|VOX|\bVC|VOCAL|ANGEL|CHORALE|HEAVEN|AAH|OOH|GLEE|SINGIN|HUMAN/i],
  ['Texturas', /WASH|SWEEP|SWL|SWIRL|SPACE|GALAXY|DEEP|ETHER|DRONE|AMBI|ATMOS|CIRRUS|HORIZ|WATER|DAWN|MIST|FOG/i],
];
function categoria(n, r) {
  for (const [c, re] of R) if (re.test(n)) return c;
  if (r.sus < 0.08) return r.dec < 0.35 ? (r.at < 0.02 ? 'Plucks' : 'Stabs') : r.dec > 1.2 ? 'Campanas' : 'Plucks';
  if (r.at > 0.3) return 'Pads';
  if (r.sus < 0.45) return 'Teclas';
  return 'Leads';
}
const vs = JSON.parse(fs.readFileSync('voces.json'));
const res = []; const t0 = Date.now(); const cuenta = {};
for (const o of vs) {
  const v = new Uint8Array(o.v); const r = rasgos(v);
  const cat = categoria(o.n, r);
  let out = render(v, frase(cat));
  let l = lufs(out), p = pico(out);
  /* Lo que apenas se oye en su frase (entra a los varios segundos o pide un
     controlador) se queda fuera: no hay volumen que lo deje a −20 LUFS. */
  if (l < -40) { console.log('fuera:', o.n, l.toFixed(1)); continue; }
  let g = -20 - l; const pdb = 20*Math.log10(p || 1e-9);
  if (pdb + g > -1.2) g = -1.2 - pdb;
  g = Math.max(-24, Math.min(24, Math.round(g * 10) / 10));
  cuenta[cat] = (cuenta[cat] || 0) + 1;
  res.push({ n: o.n, f: o.f, i: o.i, cat, vol: g, lufs: +l.toFixed(1), pico: +pdb.toFixed(1), r, v: o.v });
}
fs.writeFileSync('niveladas.json', JSON.stringify(res));
console.log((Date.now() - t0) / 1000, 's', cuenta);
const lim = res.filter(o => o.vol >= 24 || o.lufs < -80); console.log('sin nivel:', lim.length, lim.map(o => o.n + ' ' + o.lufs).join(' | '));
const pk = res.filter(o => o.lufs + o.vol < -23); console.log('por debajo (pico limita):', pk.length, pk.slice(0, 40).map(o => o.n + ' ' + (o.lufs + o.vol).toFixed(1)).join(' | '));
