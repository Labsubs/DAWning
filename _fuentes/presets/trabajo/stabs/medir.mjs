/* medir.mjs · hace sonar los presets de nuevos.json con la prueba de su categoría (la de validar.mjs) y mide.
   node medir.mjs [--nivelar] [--solo nombre]  → con --nivelar reescribe vol para −20 LUFS */
import http from 'http'; import fs from 'fs';
const A = process.argv.slice(2), NIV = A.includes('--nivelar'), is = A.indexOf('--solo'), SOLO = is >= 0 ? A[is + 1] : null;
const N = JSON.parse(fs.readFileSync('nuevos.json', 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
const PRUEBA = {
  Bajos: [[36, 0, 0.75], [36, 1, 0.5], [43, 1.5, 0.5], [36, 2, 0.75], [48, 3, 0.25], [46, 3.5, 0.5], [36, 4, 2]],
  Leads: [[60, 0, 0.5], [63, 0.5, 0.5], [67, 1, 1], [70, 2, 0.5], [72, 2.5, 1.5], [67, 4, 2]],
  Stabs: [[60, 0, 0.25], [60, 0.75, 0.25], [63, 1.5, 0.25], [60, 2.5, 0.25], [67, 3, 0.5], [60, 4, 0.25]],
  acorde: [[48, 0, 4], [55, 0, 4], [64, 0, 4], [71, 0, 4]],
  Drones: [[36, 0, 6], [43, 0, 6]]
};
const prueba = c => PRUEBA[c] || (['Pads', 'Cuerdas', 'Órganos', 'Metales', 'Texturas'].includes(c) ? PRUEBA.acorde : PRUEBA.Leads);
for (const t of Object.keys(N)) {
  const ficha = JSON.parse(fs.readFileSync('../../fichas/' + t + '.json', 'utf8'));
  const porK = Object.fromEntries(ficha.p.map(x => [x.k, x]));
  for (const pr of N[t]) {
    if (SOLO && pr.n !== SOLO) continue;
    for (const [k, v] of Object.entries(pr.p)) { const x = porK[k]; if (!x) console.log('  !! clave', t, k); else if (typeof v === 'number' && ((x.min != null && v < x.min) || (x.max != null && v > x.max))) console.log('  !! rango', t, k, v); }
    const notas = prueba(pr.cat).map(x => [x[0], x[1], x[2], 100]);
    const f0 = pr.cat === 'Bajos' ? [0.3, 2.3] : [];
    const g = `const r = await AYU.inst(${JSON.stringify(t)}, ${JSON.stringify(pr.p)}, { notas: ${JSON.stringify(notas)}, cola: 2, paso: 0.1, f0: ${JSON.stringify(f0)} }); return r;`;
    let r = await post(g); if (r && r.resultado) r = r.resultado;
    if (!r || r.ERROR) { console.log(t, pr.n, 'ERROR', r && r.ERROR); continue; }
    const b = r.bandas || {};
    console.log(`${t.padEnd(8)} ${pr.cat.padEnd(7)} ${pr.n.padEnd(26)} LUFS ${r.lufs} pico ${r.pico} cent ${r.centroide} sub ${b.sub} grave ${b.grave} medio ${b.medio} brillo ${b.brillo} f0 ${JSON.stringify(r.f0)} corr ${r.estereo && r.estereo.corr} env ${r.env.slice(0, 24).join(',')}`);
    if (NIV && isFinite(r.lufs)) {
      const ft = ficha.p.find(x => x.k === 'vol'), v0 = pr.p.vol != null ? pr.p.vol : ft.d;
      let v = Math.round((v0 + (-20 - r.lufs)) * 10) / 10;
      v = Math.max(ft.min, Math.min(ft.max, v));
      if (r.pico + (v - v0) > -1.2) v = Math.round((v0 + (-1.2 - r.pico)) * 10) / 10;
      pr.p.vol = v;
    }
  }
}
if (NIV) fs.writeFileSync('nuevos.json', JSON.stringify(N, null, 1));
