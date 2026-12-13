/* node trim.mjs borrador.json clave [--obj 0] : ajusta la clave de salida de cada preset para que difLufs≈obj en su material de validación (2 pasadas) */
import fs from 'fs'; import http from 'http'; import path from 'path';
const [F, K] = process.argv.slice(2); const tipo = path.basename(F).split('.')[0];
const L = JSON.parse(fs.readFileSync(F, 'utf8'));
const ficha = JSON.parse(fs.readFileSync(new URL('../../fichas/' + tipo + '.json', import.meta.url)));
const fk = ficha.p.find(x => x.k === K);
const FUENTE = { Voces: 'voz', Guitarras: 'guitarra', Bajos: 'bajo', Sintes: 'sinte', Baterías: 'bateria', Teclas: 'piano' };
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
for (const pr of L) {
  if (pr.notrim) continue;
  const obj = pr.obj || 0;
  for (let it = 0; it < 3; it++) {
    let r = await post(`const r = await AYU.fx(${JSON.stringify(tipo)}, ${JSON.stringify(pr.p)}, ${JSON.stringify(FUENTE[pr.cat] || 'mezcla')}); return [r.difLufs, r.salida.pico];`);
    r = r.resultado || r; const [dl, pk] = r;
    const cur = pr.p[K] != null ? pr.p[K] : fk.d;
    console.log(pr.n, it, K + '=' + cur, 'dL', dl, 'pico', pk);
    if (Math.abs(dl - obj) <= 0.3) break;
    pr.p[K] = Math.round(Math.max(fk.min, Math.min(fk.max, cur - (dl - obj))) * 10) / 10;
  }
  fs.writeFileSync(F, JSON.stringify(L, null, 1));
}
fs.writeFileSync(F, JSON.stringify(L, null, 1));
