const out = {};
const m = async (p, nota) => { const r = await AYU.inst('modulor', p, { notas: [[nota,0,2,100]], cola: 0.2, f0:[0.5], desde:0.1, hasta:0.9 }); return [r.lufs, r.centroide, r.f0[0], r.bandas.medio, r.bandas.brillo]; };
for (const lvl of [-6, 0, 6]) for (const xa of [0, 20, 50, 80])
  out[`fold l${lvl} a${xa}`] = await m({ o1on:1, o1t:1, o1m:3, o1tim:0, o1lvl:lvl, o1rut:3, xon:1, xt:0, xa, xb:50 }, 48);
for (const xa of [0, 20, 40, 60]) for (const tb of [0, 4, 11])
  out[`ws t${tb} a${xa}`] = await m({ o1on:1, o1t:1, o1m:3, o1tim:0, o1lvl:-6, o1rut:3, xon:1, xt:3, xtb:tb, xa, xb:50 }, 48);
out.seco = await m({ o1on:1, o1t:1, o1m:3, o1tim:0, o1lvl:-6 }, 48);
return out;
