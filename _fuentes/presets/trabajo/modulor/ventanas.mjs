/* node ventanas.mjs presets.json "Nombre" nota largaPulsos v1a,v1b v2a,v2b ... [--sin clave,clave] */
import http from 'http'; import fs from 'fs';
const a = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(a[0], 'utf8'));
const pr = lista.find(x => x.n === a[1]); const nota = +a[2], larga = +a[3];
let vs = a.slice(4).filter(x => x.includes(',') && !x.startsWith('--'));
const is = a.indexOf('--mod'); const mod = is >= 0 ? JSON.parse(a[is + 1]) : {};
const p = Object.assign({}, pr.p, mod);
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.end(g); });
const g = `const o = []; for (const [d, h] of ${JSON.stringify(vs.map(v => v.split(',').map(Number)))}) {
  const r = await AYU.inst('modulor', ${JSON.stringify(p)}, { notas: [[${nota}, 0, ${larga}, 100]], cola: 3, desde: d, hasta: h, f0: [d + 0.05] });
  o.push([d + '-' + h + 's', r.centroide, r.f0[0], JSON.stringify(r.bandas)]); } return o;`;
let r = await post(g); if (r.resultado) r = r.resultado;
console.log(pr.n, JSON.stringify(mod)); (r.ERROR ? [[r.ERROR]] : r).forEach(x => console.log('  ' + x.join(' | ')));
