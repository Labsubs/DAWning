/* node prueba.mjs borrador.json [nombre…] — mide cada preset: prueba de categoría + una nota suelta */
import http from 'http'; import fs from 'fs';
const [F, ...sel] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
const PRUEBA = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, 0.25], [64, 0.5, 0.25], [67, 1, 0.25], [72, 1.5, 0.25], [67, 2, 0.25], [64, 2.5, 0.25], [60, 3, 1]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]],
  Percusión: [[48, 0, 0.5], [55, 1, 0.5], [60, 2, 0.5], [43, 3, 1]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Teclas: [[48, 0, 2], [55, 0, 2], [64, 0, 2], [45, 2, 2], [52, 2, 2], [60, 2, 2], [64, 2, 2]],
  Drones: [[36, 0, 6], [43, 0, 6]]
};
const pr = c => PRUEBA[c] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(c) ? PRUEBA.acorde : PRUEBA.Leads);
const NOTA = { Bajos: 36, Leads: 60, Plucks: 60, Campanas: 72, Percusión: 48, Drones: 36 };
for (const p of lista) {
  if (sel.length && !sel.includes(p.n)) continue;
  const nota = p.nota || NOTA[p.cat] || 48, larga = p.larga || 4;
  const g = `const a = await AYU.inst('modulor', ${JSON.stringify(p.p)}, { notas: ${JSON.stringify(pr(p.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2 });
  const b = await AYU.inst('modulor', ${JSON.stringify(p.p)}, { notas: [[${nota}, 0, ${larga}, 100]], cola: ${p.cola || 3}, paso: 0.1, f0: [0.3, 1.0, 1.9], desde: 0.2, hasta: ${Math.min(larga / 2, 2)} });
  return { a, b };`;
  let r = await post(g); if (r.resultado) r = r.resultado;
  if (r.ERROR) { console.log(p.n, 'ERROR', r.ERROR); continue; }
  const { a, b } = r;
  console.log(`\n== ${p.n} [${p.cat}]  prueba: LUFS ${a.lufs} pico ${a.pico} cent ${a.centroide} ${a.nan ? 'NaN' : ''}`);
  console.log(`   nota ${nota}: f0 ${JSON.stringify(b.f0)} cent ${b.centroide} bandas ${JSON.stringify(b.bandas)}`);
  console.log(`   env(0.1s): ${b.env.join(' ')}`);
}
