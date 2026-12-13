/* node mide.mjs borrador.json [--imp] [--solo n] : mide cada preset sobre su material y (con --imp) con un impulso */
import fs from 'fs'; import http from 'http'; import path from 'path';
const a = process.argv.slice(2); const F = a[0]; const tipo = path.basename(F).split('.')[0];
const IMP = a.includes('--imp'); const is = a.indexOf('--solo'); const SOLO = is >= 0 ? a[is + 1] : null;
const idur = a.indexOf('--dur'); const DUR = idur >= 0 ? +a[idur + 1] : 8;
const lib = fs.readFileSync(new URL('./lib.js', import.meta.url), 'utf8');
const L = JSON.parse(fs.readFileSync(F, 'utf8'));
const FUENTE = { Voces: 'voz', Guitarras: 'guitarra', Bajos: 'bajo', Sintes: 'sinte', Baterías: 'bateria', Teclas: 'piano' };
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
for (const pr of L) {
  if (SOLO && !pr.n.includes(SOLO)) continue;
  const fuentes = pr.mat ? [].concat(pr.mat) : [FUENTE[pr.cat] || 'mezcla'];
  let g = lib + '\nconst out = {};\n';
  g += `out.val = await mat(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, ${JSON.stringify(FUENTE[pr.cat] || 'mezcla')});\n`;
  fuentes.forEach(fu => { if (fu !== (FUENTE[pr.cat] || 'mezcla')) g += `out[${JSON.stringify(fu)}] = await mat(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, ${JSON.stringify(fu)});\n`; });
  if (IMP) g += `out.imp = await impulso(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, { dur: ${pr.dur || DUR} });\n`;
  g += 'return out;';
  let r = await post(g); if (r.resultado) r = r.resultado;
  console.log('== ' + pr.n + ' [' + pr.cat + '] ' + JSON.stringify(pr.p));
  for (const [k, v] of Object.entries(r)) console.log('   ' + k + ': ' + JSON.stringify(v));
}
