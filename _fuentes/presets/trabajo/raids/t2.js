const out = {};
const base = {fType:3, aA:0.001, aD:3, aS:0, aR:2, vol:-12, fA:0.001, fD:1.2, fS:0, m1s:2, m1d:4};
for (const [k, p] of Object.entries({
  a: {mA:20,colA:0.4,timA:0.08,m1a:0.22, mB:24,colB:0.975,timB:0,lvlB:-6},
  b: {mA:20,colA:0.4,timA:0.08,m1a:0.22, octA:1, mB:24,colB:0.975,timB:0,lvlB:-6},
  c: {mA:20,colA:0.4,timA:0.08,m1a:0.22},
  d: {mA:20,colA:0.4,timA:0.08,m1a:0.22,octA:1},
  e: {mA:24,colA:0.975,timA:0, mB:20,colB:0.4,timB:0.1,lvlB:-8, m1d:6, m1a:0.2},
})) {
  const out2 = [];
  for (const n of [72, 60]) { const r = await AYU.inst('raids', Object.assign({}, base, p), { notas: [[n,0,1,100]], cola: 0.5, f0:[0.05,0.4], desde:0.02, hasta:0.5 });
  out2.push([n, r.lufs, r.centroide, r.f0, r.bandas.brillo, r.bandas.aire]); }
  out[k] = out2;
}
return out;
