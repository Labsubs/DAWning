/* node trabajo/drums/nivelar.mjs <tipo> <presets.json> <reglas.mjs> <salida.json>
   Mide la sonoridad corta (lufsMax) de cada pad suelto y propone el Nivel que lo lleva a su objetivo. */
import http from 'http'; import fs from 'fs';
const [tipo, F, R, OUT] = process.argv.slice(2);
const { objetivo } = await import(new URL(R, 'file://' + process.cwd() + '/').href);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const res = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
for (const pr of lista) {
  const g = `const p = ${JSON.stringify(pr.p)}; const o = {};
  for (const n of Object.keys(p.pads)) { const r = []; for (let k = 0; k < 3; k++) { const m = await AYU.inst(${JSON.stringify(tipo)}, p, { notas: [[+n, 0, 0.25, 110]], cola: 1.2 }); r.push(m.lufsMax); } r.sort((a,b)=>a-b); o[n] = r[1]; }
  return o;`;
  let M = await post(g); if (M.resultado) M = M.resultado;
  res[pr.n] = {};
  const lineas = [];
  for (const [n, m] of Object.entries(M)) {
    const pd = pr.p.pads[n]; const t = objetivo(+n, pd.nom, pd);
    let niv = Math.max(-30, Math.min(12, Math.round((pd.niv + t - m) * 2) / 2));
    res[pr.n][n] = niv; lineas.push(`${n} ${pd.nom.padEnd(20)} M ${m} obj ${t} niv ${pd.niv} → ${niv}`);
  }
  console.log('== ' + pr.n + '\n' + lineas.join('\n'));
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
}
