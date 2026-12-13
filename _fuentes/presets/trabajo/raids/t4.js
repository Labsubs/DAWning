const out={};
const A={"mA": 2, "timA": 0, "fMod": 2, "fCut": 450, "fRes": 8.5, "fEnv": 0.55, "fA": 0.003, "fD": 0.22, "fS": 0, "fR": 0.1, "aA": 0.002, "aD": 1, "aS": 0.8, "aR": 0.02, "m1s": 4, "m1d": 10, "m1a": 0.12, "m2s": 4, "m2d": 17, "m2a": -0.3, "mono": 1, "vol": 6};
for (const v of [127, 100, 60]) { const r = await AYU.inst('raids', A, { notas: [[36,0,0.5,v]], cola: 0.5, desde:0.0, hasta:0.25 }); out['acid'+v]=[r.lufs, r.centroide, r.bandas.medio, r.bandas.presencia]; }
const W={"mA": 23, "timA": 0.2, "colA": 0, "fType": 2, "fCut": 261.6, "fKey": 1, "fRes": 14, "fEnv": 0, "aA": 1.5, "aS": 1, "aR": 2.5, "l3r": 0.07, "m1s": 6, "m1d": 4, "m1a": 0.2, "vol": 0.6};
for (const n of [48, 60, 67]) { const r = await AYU.inst('raids', W, { notas: [[n,0,6,100]], cola: 0.5, f0:[1.5,2.0,2.5], desde:1, hasta:3 }); out['wind'+n]=[r.lufs, r.centroide, r.f0, r.bandas]; }
return out;