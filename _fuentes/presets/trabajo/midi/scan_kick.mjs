// réplica de abLetra/abGolpe para buscar bombos
const PHI = (1 + Math.sqrt(5)) / 2;
const R = { phi: 2 - PHI, phi4: 1 / Math.pow(PHI, 4), r2: Math.SQRT2 - 1, e: 1 / Math.E, pi: Math.PI - 3 };
const letra = (al, rho, m) => Math.floor((m + 1) * al + rho + 1e-9) - Math.floor(m * al + rho + 1e-9);
const golpe = (z, n) => { const k = n - z.o; if (k < 0 || k % z.div) return false; return letra(z.a, z.f, k / z.div) === z.t; };
const res = [];
for (const [nm, a] of Object.entries(R)) for (const t of [0, 1]) for (const div of [1, 2, 3]) for (let f = 0; f < 1; f += 0.05) for (const o of [0, 1, 2, 3]) {
  const z = { a, t, div, f, o };
  let dw = 0, sn = 0, tot = 0; const bars = [];
  for (let bar = 0; bar < 16; bar++) { let s = ''; for (let i = 0; i < 16; i++) { const g = golpe(z, bar * 16 + i); s += g ? 'X' : '.'; if (g) { tot++; if (i === 0) dw++; if (i === 4 || i === 12) sn++; } } bars.push(s); }
  const pb = tot / 16;
  if (pb < 2 || pb > 4 || sn > 0) continue;
  const distintos = new Set(bars).size;
  res.push([dw / 16, distintos, nm, t ? 'B' : 'A', div, +f.toFixed(2), o, pb.toFixed(2), bars.slice(0, 4).join('|')]);
}
res.sort((x, y) => y[0] - x[0] || y[1] - x[1]);
res.slice(0, 25).forEach(r => console.log(r.join(' ')));
