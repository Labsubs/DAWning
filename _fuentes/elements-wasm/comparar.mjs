import fs from 'fs';
const a = new Float32Array(fs.readFileSync(process.argv[2]).buffer.slice(0)), b = new Float32Array(fs.readFileSync(process.argv[3]).buffer.slice(0));
let dif = 0, mx = 0, pk = 0, prim = -1;
for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { dif++; if (prim < 0) prim = i; } mx = Math.max(mx, d); pk = Math.max(pk, Math.abs(a[i])); }
console.log(`muestras ${a.length / 2}  distintas ${dif}  primera ${prim}  dif máx ${mx}  pico ${pk.toFixed(3)}`);
