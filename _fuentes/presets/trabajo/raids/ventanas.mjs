/* ventanas.mjs · una nota y su centroide/f0 por ventanas: node ventanas.mjs archivo.json nombre nota largo(pulsos) [ventanas s]... */
import http from 'http'; import fs from 'fs';
const [F, nom, nota, largo, ...vs] = process.argv.slice(2);
const pr = JSON.parse(fs.readFileSync(F, 'utf8')).find(x => x.n === nom);
const post = g => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(g); });
const W = (vs.length ? vs.map(Number) : [0, 0.1, 0.2, 0.4, 0.7, 1.0, 1.5]);
const g = `const P=${JSON.stringify(pr.p)}; const out=[];
 for (const t of ${JSON.stringify(W)}) { const r = await AYU.inst('raids', P, { notas: [[${nota},0,${largo},100]], cola: 2, f0:[t], desde:t, hasta:t+0.1 }); out.push([t, r.centroide, r.f0[0], r.bandas.medio, r.bandas.presencia]); }
 return out;`;
let r = await post(g); if (r.resultado) r = r.resultado;
console.log(nom, 'nota', nota); (r.map ? r : [r]).forEach(x => console.log('  ', JSON.stringify(x)));
