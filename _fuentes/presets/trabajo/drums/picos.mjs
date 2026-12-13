import http from 'http'; import fs from 'fs';
const [tipo, F] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(F, 'utf8'));
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
for (const pr of lista) {
  const g = `const p = ${JSON.stringify(pr.p)}; const o = [];
  for (const n of Object.keys(p.pads)) { const m = await AYU.inst(${JSON.stringify(tipo)}, p, { notas: [[+n, 0, 0.25, 110]], cola: 1 }); o.push(n + ':' + p.pads[n].nom.slice(0,10) + ' ' + m.pico + '/' + m.lufsMax); }
  return o.join(' | ');`;
  let r = await post(g); if (r.resultado) r = r.resultado; console.log('== ' + pr.n + ' vol ' + pr.p.vol + '\n' + r);
}
