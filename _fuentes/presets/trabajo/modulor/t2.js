const out = {};
for (const col of [30,35,40,45,50]) {
  const r = await AYU.inst('modulor', { o1on:1, o1t:1, o1m:3, o1tim:0, o1col:col }, { notas: [[36,0,2,100]], cola: 0.2 });
  out['fb'+col] = [r.lufs, r.centroide, r.bandas.medio, r.bandas.brillo];
}
for (const col of [30,40]) for (const tim of [20,45]) {
  const r = await AYU.inst('modulor', { o1on:1, o1t:1, o1m:3, o1tim:tim, o1col:col }, { notas: [[36,0,2,100]], cola: 0.2 });
  out['t'+tim+'fb'+col] = [r.lufs, r.centroide, r.bandas.medio, r.bandas.brillo];
}
return out;
