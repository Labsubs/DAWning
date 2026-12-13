import fs from 'fs';
import { banco, nombre } from './dx7.mjs';
const dir = (process.env.DEXED_PGM || new URL('./dexed_pgm/', import.meta.url).pathname);
const fs_ = fs.readdirSync(dir).filter(f => f.endsWith('.syx')).sort();
const vistos = new Map(); const out = [];
for (const f of fs_) {
  const vs = banco(fs.readFileSync(dir + f));
  vs.forEach((v, i) => {
    const h = Buffer.from(v.subarray(0, 145)).toString('hex');
    if (vistos.has(h)) return;
    vistos.set(h, 1);
    out.push({ f, i, n: nombre(v).trim(), v: Array.from(v) });
  });
}
fs.writeFileSync('voces.json', JSON.stringify(out));
console.log(out.length, 'únicas');
console.log(out.map(o => o.n).join(' | '));
