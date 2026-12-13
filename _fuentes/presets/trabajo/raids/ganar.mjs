/* ganar.mjs · ajusta `vol` de cada preset para que la prueba de validar dé −20 LUFS. node ganar.mjs entrada.json salida.json [nombre…] */
import http from 'http'; import fs from 'fs';
const [F, O, ...solo] = process.argv.slice(2);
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
const medir = async (pr) => { let r = await post(`return await AYU.inst('raids', ${JSON.stringify(pr.p)}, { notas: ${JSON.stringify(prueba(pr.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2 });`); return r.resultado || r; };
for (const pr of lista) {
  if (solo.length && !solo.includes(pr.n)) continue;
  let m;
  for (let k = 0; k < 4; k++) {
    m = await medir(pr);
    const d = -20 - m.lufs;
    if (Math.abs(d) < 0.25) break;
    const v0 = pr.p.vol == null ? -12 : pr.p.vol;
    pr.p.vol = Math.round(Math.max(-40, Math.min(6, v0 + d)) * 10) / 10;
    if (pr.p.vol === 6 && d > 0) { m = await medir(pr); break; }
  }
  console.log(pr.n.padEnd(22), 'vol', pr.p.vol, 'lufs', m.lufs, 'pico', m.pico, 'cen', m.centroide);
}
fs.writeFileSync(O, JSON.stringify(lista, null, 1));
