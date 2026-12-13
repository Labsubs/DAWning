const out = {};
const m = async (p, nota) => { const r = await AYU.inst('modulor', p, { notas: [[nota,0,2,100]], cola: 0.2, f0:[0.5], desde:0.1, hasta:0.9 }); return [r.lufs, r.centroide, r.f0[0], r.bandas.brillo]; };
for (const nota of [36, 60]) for (const col of [10, 20, 28]) for (const tim of [20, 40, 70])
  out[`n${nota} t${tim} fb${col}`] = await m({ o1on:1, o1t:1, o1m:3, o1tim:tim, o1col:col }, nota);
out.fms0 = await m({ o1on:1, o1t:4, o1m:1, o1tim:0, o1col:30 }, 48);
out.fms40 = await m({ o1on:1, o1t:4, o1m:1, o1tim:40, o1col:30 }, 48);
out.fms_oct = await m({ o1on:1, o1t:4, o1m:0, o1tim:0, o1col:0 }, 48);
return out;
