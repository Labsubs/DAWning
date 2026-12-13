/* nivelar.mjs · mide presets nuevos de un instrumento y ajusta `vol` a −20 LUFS
   en la prueba de su categoría (la misma de validar.mjs); dos pasadas.
   node nivelar.mjs <tipo> <nuevos.json> [salida.json]
   Escribe la lista con `vol` ajustado y saca pico, LUFS, centroide y bandas. */
import http from 'http'; import fs from 'fs';
const [tipo, F, OUT] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const ficha = JSON.parse(fs.readFileSync(new URL('../fichas/' + tipo + '.json', import.meta.url)));
const pv = ficha.p.find(x => x.k === 'vol');
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const PRUEBA = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, 0.25], [64, 0.5, 0.25], [67, 1, 0.25], [72, 1.5, 0.25], [67, 2, 0.25], [64, 2.5, 0.25], [60, 3, 1]],
  Stabs: [[60, 0, 0.25], [60, 0.75, 0.25], [63, 1.5, 0.25], [60, 2.5, 0.25], [67, 3, 0.5], [60, 4, 0.25]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]],
  Percusión: [[48, 0, 0.5], [55, 1, 0.5], [60, 2, 0.5], [43, 3, 1]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Teclas: [[48, 0, 2], [55, 0, 2], [64, 0, 2], [45, 2, 2], [52, 2, 2], [60, 2, 2], [64, 2, 2]],
  Drones: [[36, 0, 6], [43, 0, 6]]
};
const prueba = cat => PRUEBA[cat] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(cat) ? PRUEBA.acorde : PRUEBA.Leads);
const mide = async pr => {
  const g = `return await AYU.inst(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { notas: ${JSON.stringify(prueba(pr.cat).map(x => [x[0], x[1], x[2], 100]))}, cola: 2 });`;
  let r = await post(g); if (r && r.resultado) r = r.resultado; return r;
};
for (const pr of lista) {
  let r;
  for (let i = 0; i < 3; i++) {
    r = await mide(pr);
    if (!r || r.ERROR || r.nan || !isFinite(r.lufs)) break;
    const err = -20 - r.lufs; if (Math.abs(err) < 0.4) break;
    const v0 = pr.p.vol != null ? pr.p.vol : pv.d;
    pr.p.vol = Math.round(Math.max(pv.min, Math.min(pv.max, v0 + err)) * 10) / 10;
  }
  const b = r && r.bandas ? Object.entries(r.bandas).map(([k, v]) => k + ' ' + Math.round(v)).join(' ') : '';
  console.log([pr.n, pr.cat, r && r.ERROR ? 'ERROR ' + r.ERROR.slice(0, 300) : '', 'pico ' + (r && r.pico), 'lufs ' + (r && r.lufs), 'cent ' + (r && Math.round(r.centroide)), 'vol ' + pr.p.vol, 'corr ' + (r && r.estereo && r.estereo.corr), b, r && r.nan ? 'NaN' : ''].join(' | '));
}
fs.writeFileSync(OUT || F, JSON.stringify(lista, null, 1));
