const out = {};
const base = {fType:3, aA:0.001, aD:3, aS:0, aR:2, vol:-12};
for (const [k, p] of Object.entries({
  fm35: {mA:20,colA:0.4,timA:0.2,fA:0.001,fD:1.5,fS:0,m1s:2,m1d:4,m1a:0.5},
  fm35lo: {mA:20,colA:0.4,timA:0.35},
  fm14: {mA:20,colA:0.0667*1,timA:0.35},
  wtbell: {mA:24,colA:0.975,timA:0.5},
  wtbell0: {mA:24,colA:0.975,timA:0.0},
  wtbell1: {mA:24,colA:0.975,timA:0.9},
  wtvibes: {mA:24,colA:0.475,timA:0.5},
  wtmetal: {mA:24,colA:0.875,timA:0.5},
})) {
  const r = await AYU.inst('raids', Object.assign({}, base, p), { notas: [[72,0,1,100]], cola: 0.5, f0:[0.1,0.4], desde:0.02, hasta:0.4 });
  out[k] = [r.lufs, r.centroide, r.f0, r.bandas];
}
return out;
