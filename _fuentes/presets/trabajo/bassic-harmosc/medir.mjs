/* medir.mjs · node medir.mjs <tipo> <presets.json> [nombre…]
   Para cada preset: la prueba de su categoría (la de validar) y, además, una nota
   suelta (_nota: [nota, largo en pulsos], por defecto [48, 1]) para ver f0, envolvente y bandas. */
import http from 'http'; import fs from 'fs';
const [tipo, F, ...solo] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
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
const prueba = c => PRUEBA[c] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(c) ? PRUEBA.acorde : PRUEBA.Leads);
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
for (const pr of lista) {
  if (solo.length && !solo.includes(pr.n)) continue;
  const [nt, lg, vel] = pr._nota || [48, 1, 100];
  const paso = pr._paso || 0.05;
  const g = `
    const a = await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: ${JSON.stringify(prueba(pr.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2 });
    const b = await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: [[${nt}, 0, ${lg}, ${vel}]], cola: ${pr._cola || 2}, paso: ${paso}, f0: [0.05, 0.15, 0.4], desde: 0.02, hasta: ${Math.max(0.3, lg * 0.5)} });
    const c = ${pr._suave ? `await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: [[${nt}, 0, ${lg}, 40]], cola: 1, desde: 0.02, hasta: ${Math.max(0.3, lg * 0.5)} })` : 'null'};
    return { prueba: { lufs: a.lufs, pico: a.pico, cen: a.centroide, b: a.bandas },
             nota: { f0: b.f0, cen: b.centroide, b: b.bandas, env: b.env.join(' ') },
             suave: c && { lufs: c.lufs, cen: c.centroide },
             vent: await Promise.all(${JSON.stringify(pr._ventanas || [])}.map(async ([d0, d1]) => { const m = await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: [[${nt}, 0, ${lg}, ${vel}]], cola: ${pr._cola || 2}, desde: d0, hasta: d1 }); return [d0, d1, m.centroide, Object.values(m.bandas).map(Math.round).join('/')]; })) };`;
  let r = await post(g); if (r.resultado) r = r.resultado;
  if (r.ERROR) { console.log(pr.n, 'ERROR', r.ERROR); continue; }
  const B = o => Object.values(o).map(v => Math.round(v)).join('/');
  console.log(`\n## ${pr.n} [${pr.cat}]  PRUEBA lufs ${r.prueba.lufs} pico ${r.prueba.pico} cen ${r.prueba.cen} bandas ${B(r.prueba.b)}`);
  console.log(`   nota ${nt}: f0 ${r.nota.f0.join(',')} cen ${r.nota.cen} bandas ${B(r.nota.b)}` + (r.suave ? `  | vel40: lufs ${r.suave.lufs} cen ${r.suave.cen}` : ''));
  console.log(`   env(${paso}s): ${r.nota.env}`);
  for (const v of r.vent || []) console.log(`   ventana ${v[0]}-${v[1]} s: cen ${v[2]} bandas ${v[3]}`);
}
