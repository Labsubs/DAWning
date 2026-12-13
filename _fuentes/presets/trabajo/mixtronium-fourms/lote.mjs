// node lote.mjs pruebas.json  → genera guion y lo corre con oir.mjs; resumen compacto
import fs from 'fs'; import { execFileSync } from 'child_process';
const L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const PR = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Plucks: [[60, 0, 0.25], [64, 0.5, 0.25], [67, 1, 0.25], [72, 1.5, 0.25], [67, 2, 0.25], [64, 2.5, 0.25], [60, 3, 1]],
  Campanas: [[72, 0, 1], [79, 1, 1], [76, 2, 2]],
  Percusión: [[48, 0, 0.5], [55, 1, 0.5], [60, 2, 0.5], [43, 3, 1]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Teclas: [[48, 0, 2], [55, 0, 2], [64, 0, 2], [45, 2, 2], [52, 2, 2], [60, 2, 2], [64, 2, 2]],
  Drones: [[36, 0, 6], [43, 0, 6]]
};
const pr = c => PR[c] || (['Pads','Cuerdas','Órganos','Metales','Texturas'].includes(c) ? PR.acorde : PR.Leads);
let g = 'const R = {};\n';
for (const x of L) {
  const notas = x.notas || pr(x.cat).map(n => [n[0], n[1], n[2], x.vel || 100]);
  g += `R[${JSON.stringify(x.n)}] = await AYU.inst(${JSON.stringify(x.tipo)}, ${JSON.stringify(x.p)}, { notas: ${JSON.stringify(notas)}, cola: ${x.cola ?? 2}, paso: ${x.paso ?? 0.25}, f0: ${JSON.stringify(x.f0 || [])}, desde: ${x.desde ?? 0}, hasta: ${x.hasta ?? 0}, wav: ${!!x.wav} });\n`;
}
g += 'return R;';
fs.writeFileSync('_lote.js', g);
const args = ['../../oir.mjs', '_lote.js']; if (process.argv[3]) args.push('--wav', process.argv[3]);
const out = JSON.parse(execFileSync('node', args, { maxBuffer: 1 << 28 }).toString());
const R = out.resultado || out;
if (out.erroresPagina) console.log('ERRORES', out.erroresPagina);
for (const [k, m] of Object.entries(R)) {
  if (!m || m.ERROR) { console.log(k, JSON.stringify(m)); continue; }
  const b = m.bandas || {};
  console.log(`== ${k}: pico ${m.pico} lufs ${m.lufs} cen ${m.centroide} corr ${m.estereo?.corr} nan ${m.nan}`);
  console.log(`   bandas sub ${b.sub} gr ${b.grave} mg ${b.medgrave} me ${b.medio} pr ${b.presencia} br ${b.brillo} ai ${b.aire}`);
  if (m.f0 && m.f0.length) console.log('   f0', m.f0.join(' '));
  console.log('   env', m.env.join(' '));
}
