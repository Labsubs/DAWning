/* ans_build.mjs · corre ans_placas.js en DAWning y escribe herr/presets/ans58.json */
import fs from 'fs'; import { execFileSync } from 'child_process';
const r = JSON.parse(execFileSync('node', [new URL('../../oir.mjs', import.meta.url).pathname, new URL('./ans_placas.js', import.meta.url).pathname], { maxBuffer: 1 << 28 }).toString());
const L = r.resultado || r;
if (!Array.isArray(L)) { console.log(JSON.stringify(r).slice(0, 2000)); process.exit(1); }
/* sólo lo que cambia respecto a la ficha */
const FICHA = JSON.parse(fs.readFileSync(new URL('../../fichas/ans58.json', import.meta.url)));
const DEF = Object.fromEntries(FICHA.p.map(x => [x.k, x.d]));
const quitarDef = x => { for (const k of Object.keys(x.p)) if (typeof DEF[k] === 'number' && Math.abs(x.p[k] - DEF[k]) < 1e-9) delete x.p[k]; };
L.forEach(quitarDef);
const ORDEN = ['Bajos', 'Pads', 'Drones', 'Campanas', 'Percusión', 'Texturas', 'Experimentales'];
L.sort((a, b) => ORDEN.indexOf(a.cat) - ORDEN.indexOf(b.cat));
for (const x of L) { console.log(`${x.cat.padEnd(15)} ${x.n.padEnd(26)} ${x._kb} kB  ${x._celdas} celdas`); delete x._kb; delete x._celdas;
  if (x.n.length > 22 || x.en.length > 22) console.log('  NOMBRE LARGO'); if (x.d.length > 100 || x.den.length > 100) console.log('  d LARGA', x.d.length, x.den.length); }
fs.writeFileSync(new URL('../../presets/ans58.json', import.meta.url), JSON.stringify(L, null, 1));
console.log('total', (fs.statSync(new URL('../../presets/ans58.json', import.meta.url)).size / 1024).toFixed(1), 'kB');
