/* m.mjs · surgeon: renderiza cada caso UNA vez y mide por ventanas.
   node m.mjs casos.json   (lista de {n, p, notas, ventanas:[[desde,hasta],...], f0:[t...], paso, cola})
   o bien: node m.mjs --preset ../../presets/surgeon.json "Nombre" ... */
import http from 'http'; import fs from 'fs';
const args = process.argv.slice(2);
let casos;
if (args[0] === '--preset') {
  const L = JSON.parse(fs.readFileSync(args[1], 'utf8'));
  const quiero = args.slice(2);
  casos = L.filter(x => !quiero.length || quiero.includes(x.n)).map(x => ({ n: x.n, p: x.p, cat: x.cat }));
} else casos = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const DEF_NOTAS = { Bajos: [[36, 0, 1, 100]], Campanas: [[72, 0, 1, 100]], Percusión: [[48, 0, 0.5, 100]], Plucks: [[60, 0, 0.5, 100]],
  Teclas: [[48, 0, 2, 100]], Leads: [[60, 0, 2, 100]], Pads: [[48, 0, 4, 100]], Cuerdas: [[48, 0, 4, 100]], Metales: [[48, 0, 2, 100]], Órganos: [[48, 0, 2, 100]], Drones: [[36, 0, 6, 100]] };
const DEF_VEN = { Pads: [[0, 0.3], [0.3, 1], [1, 2], [2, 3], [3, 4]], Cuerdas: [[0, 0.3], [0.3, 1], [1, 2], [2, 3], [3, 4]], Campanas: [[0, 0.1], [0.1, 0.4], [0.4, 1], [1, 2], [2, 3]], Drones: [[0, 0.5], [0.5, 1.5], [1.5, 3], [3, 4.5]] };
for (const c of casos) {
  const notas = c.notas || DEF_NOTAS[c.cat] || [[48, 0, 2, 100]];
  const fin = Math.max(...notas.map(x => x[1] + x[2]));
  const ven = c.ventanas || DEF_VEN[c.cat] || [[0, 0.1], [0.1, 0.3], [0.3, 0.6], [0.6, 1], [1, 2]];
  const g = `
    const notas = ${JSON.stringify(notas)};
    const t = newTrack('midi', 'prueba', 0);
    t.inst = AYU.dev('surgeon', ${JSON.stringify(c.p)});
    t.chain = []; t.midiChain = [];
    t.clips = [{ id: uid('c'), start: 0, len: Math.ceil(${fin} + 1), off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'n',
      notes: notas.map(([p, s, l, v]) => ({ id: uid('n'), p, s, l, v })) }];
    if (E.playing) stop();
    P.returns = []; P.master.chain = []; P.master.vol = 0; P.tracks = [t];
    P.tracks.forEach(t => { t.sends = []; t.mute = false; t.solo = false; t.vol = 0; t.pan = 0; });
    P.bpm = 120; P.tempo = [{ b: 0, bpm: 120, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }]; P.sigN = 4; P.sigD = 4;
    P.groove = { m: 'off', amt: 62, fig: 16 };
    if (typeof tempoInvalidar === 'function') tempoInvalidar();
    E.rebuild();
    const b = await renderRango(48000, 0, Math.ceil(${fin}), ${c.cola == null ? 2 : c.cola}, null);
    const tot = AYU.medir(b, { f0: ${JSON.stringify(c.f0 || [0.1, 0.4])}, paso: ${c.paso || 0.05} });
    const ven = ${JSON.stringify(ven)}.map(([a, z]) => { const m = AYU.medir(b, { desde: a, hasta: z }); return { v: a + '-' + z, cen: m.centroide, b: m.bandas }; });
    return { pico: tot.pico, lufs: tot.lufs, f0: tot.f0, env: tot.env, ven };`;
  let r = await post(g);
  if (r && r.resultado) r = r.resultado;
  if (!r || r.ERROR) { console.log(c.n, 'ERROR', r && r.ERROR); continue; }
  console.log(`\n## ${c.n}  pico ${r.pico}  lufs ${r.lufs}  f0 ${JSON.stringify(r.f0)}`);
  console.log('env ' + r.env.slice(0, c.envN || 40).join(' '));
  for (const w of r.ven) console.log(`  ${w.v.padEnd(9)} cen ${String(w.cen).padStart(5)}  ` + Object.entries(w.b).map(([k, v]) => k.slice(0, 4) + ' ' + v).join('  '));
}
