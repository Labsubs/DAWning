/* m.mjs · mide presets de Raids: la prueba de su categoría + una nota sola (env, f0)
   node m.mjs <archivo.json> [nombre…] */
import http from 'http'; import fs from 'fs';
const [F, ...solo] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const PRUEBA = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, 0.25], [64, 0.5, 0.25], [67, 1, 0.25], [72, 1.5, 0.25], [67, 2, 0.25], [64, 2.5, 0.25], [60, 3, 1]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
};
const prueba = c => PRUEBA[c] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(c) ? PRUEBA.acorde : PRUEBA.Leads);
const sola = c => c === 'Bajos' ? 36 : c === 'Campanas' ? 72 : ['Pads', 'Cuerdas', 'Metales', 'Texturas'].includes(c) ? 48 : 60;
for (const pr of lista) {
  if (solo.length && !solo.includes(pr.n)) continue;
  const nota = pr.nota || sola(pr.cat), larga = pr.largo || (['Pads','Cuerdas','Metales','Texturas'].includes(pr.cat) ? 4 : 2);
  const g = `const P = ${JSON.stringify(pr.p)};
    const a = await AYU.inst('raids', P, { notas: ${JSON.stringify(prueba(pr.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2 });
    const b = await AYU.inst('raids', P, { notas: [[${nota}, 0, ${larga}, ${pr.vel || 100}]], cola: 2, paso: ${pr.paso || 0.05}, f0: [0.15, 0.5, ${larga * 0.5 - 0.2}], desde: 0.05, hasta: ${larga * 0.5} });
    return { a, b };`;
  let r = await post(g); if (r.resultado) r = r.resultado;
  if (r.ERROR) { console.log(pr.n, 'ERROR', r.ERROR); continue; }
  const { a, b } = r;
  console.log(`\n== ${pr.n} [${pr.cat}]  prueba: pico ${a.pico} lufs ${a.lufs} cen ${a.centroide} ${a.nan ? 'NaN!' : ''}`);
  console.log('   bandas', JSON.stringify(a.bandas));
  console.log(`   nota ${nota}: f0 ${JSON.stringify(b.f0)} cen ${b.centroide} bandas ${JSON.stringify(b.bandas)}`);
  console.log('   env', b.env.join(' '));
}
