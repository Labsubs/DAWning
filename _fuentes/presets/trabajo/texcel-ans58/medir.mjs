/* medir.mjs · node medir.mjs <tipo> [filtro] → mide cada preset con su prueba de
   categoría y con una nota sola (f0, env, bandas al principio y al final). */
import fs from 'fs'; import { execFileSync } from 'child_process';
const tipo = process.argv[2], filtro = process.argv[3];
const L = JSON.parse(fs.readFileSync(new URL(`../../presets/${tipo}.json`, import.meta.url)));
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
const sola = { Bajos: 36, Campanas: 72, Drones: 36 };
const sel = L.filter(p => !filtro || p.n.includes(filtro));
const g = `const L = ${JSON.stringify(sel)}; const PR = ${JSON.stringify(Object.fromEntries(sel.map(p => [p.n, prueba(p.cat)])))};
const SOLA = ${JSON.stringify(sola)}; const out = [];
for (const p of L) {
  const a = await AYU.inst(${JSON.stringify(tipo)}, p.p, { notas: PR[p.n].map(x => [x[0], x[1], x[2], 100]), cola: 2 });
  const nt = SOLA[p.cat] || 60, lg = 4;
  const b = await AYU.inst(${JSON.stringify(tipo)}, p.p, { notas: [[nt, 0, lg * 2, 100]], cola: 2, paso: 0.5, f0: [0.3, 1, lg], desde: 0, hasta: 0.6 });
  const c = await AYU.inst(${JSON.stringify(tipo)}, p.p, { notas: [[nt, 0, lg * 2, 100]], cola: 2, paso: 0.5, desde: lg * 0.6, hasta: lg });
  out.push({ n: p.n, cat: p.cat, prueba: { lufs: a.lufs, pico: a.pico, cen: a.centroide, corr: a.estereo.corr, nan: a.nan },
    sola: { nota: nt, f0: b.f0, env: b.env.join(' '), cen0: b.centroide, cen1: c.centroide, b0: Object.values(b.bandas).join(' '), b1: Object.values(c.bandas).join(' ') } });
}
return out;`;
fs.writeFileSync(new URL('./_medir.js', import.meta.url), g);
const r = execFileSync('node', [new URL('../../oir.mjs', import.meta.url).pathname, new URL('./_medir.js', import.meta.url).pathname], { maxBuffer: 1 << 28 }).toString();
const j = JSON.parse(r); const res = j.resultado || j;
if (res.ERROR || !Array.isArray(res)) { console.log(r.slice(0, 3000)); process.exit(1); }
for (const x of res) {
  console.log(`\n${x.n} [${x.cat}]  prueba: ${x.prueba.lufs} LUFS, pico ${x.prueba.pico}, cen ${x.prueba.cen}, corr ${x.prueba.corr}${x.prueba.nan ? ' NaN!' : ''}`);
  console.log(`  sola ${x.sola.nota}: f0 ${JSON.stringify(x.sola.f0)} cen ${x.sola.cen0}→${x.sola.cen1}  env(0.5s) ${x.sola.env}`);
  console.log(`  bandas ini [sub grave medgr medio pres brillo aire] ${x.sola.b0}\n  bandas fin ${x.sola.b1}`);
}
