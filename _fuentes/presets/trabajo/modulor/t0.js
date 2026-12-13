const vac = await AYU.inst('modulor', {}, { notas: [[48,0,2,100]], cola: 0.5 });
const p = { o1on:1, o1t:0, o1m:2, o1tim:0, o1lvl:-6 };
const s = await AYU.inst('modulor', p, { notas: [[48,0,2,100]], cola: 0.5, f0:[0.5] });
delete vac.env; delete s.env;
return { vac: {pico:vac.pico, lufs:vac.lufs}, s };
