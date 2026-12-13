const out = {};
const base = {"mA":2,"timA":0,"finA":-12,"mB":2,"timB":0,"finB":12,"lvlB":-2,"fMod":1,"fCut":650,"fRes":2.5,"fEnv":0.1,"fD":0.6,"fS":0.4,"aA":0.005,"aS":1,"aR":0.12,"mono":1,"vol":-6};
for (const [k, p] of Object.entries({
  base: {},
  drive: {lvlA:5, lvlB:3, vol:-12},
  cut900: {fCut:900, fRes:3, lvlA:4, lvlB:2, vol:-12},
  ms20: {fMod:3, fCut:700, fRes:5, lvlA:4, lvlB:2, vol:-12},
  sem: {fMod:4, fCut:700, fRes:3, vol:-8},
})) {
  const r = await AYU.inst('raids', Object.assign({}, base, p), { notas: [[36,0,4,100]], cola: 0.5, f0:[0.3,1.0], desde:0.1, hasta:2 });
  out[k] = [r.lufs, r.pico, r.centroide, r.f0, r.bandas];
}
return out;
