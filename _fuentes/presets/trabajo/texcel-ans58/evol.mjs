/* evol.mjs · node evol.mjs <tipo> <segundos> <nota> "Nombre1" "Nombre2"… → wav y centroide/nivel por ventanas */
import fs from 'fs'; import { execFileSync } from 'child_process';
const [tipo, seg, nota, ...noms] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(new URL(`../../presets/${tipo}.json`, import.meta.url))).filter(p => noms.includes(p.n));
const g = `const L = ${JSON.stringify(L)}; const o = {};
for (const p of L) o[p.n] = (await AYU.inst(${JSON.stringify(tipo)}, p.p, { notas: [[${+nota}, 0, ${seg * 2}, 100]], cola: 2, wav: true })).wav;
return o;`;
fs.writeFileSync(new URL('./_evol.js', import.meta.url), g);
const dir = new URL('./wav/', import.meta.url).pathname;
execFileSync('node', [new URL('../../oir.mjs', import.meta.url).pathname, new URL('./_evol.js', import.meta.url).pathname, '--wav', dir], { maxBuffer: 1 << 28 });
for (const p of L) console.log(execFileSync('python3', [new URL('./ventanas.py', import.meta.url).pathname, dir + p.n.replace(/[^\w.-]+/g, '_') + '.wav', p.n]).toString());
