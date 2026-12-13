const out = {};
for (const [tim, col] of [[0,0],[30,0],[30,30],[30,60],[60,0],[100,0]]) {
  const r = await AYU.inst('modulor', { o1on:1, o1t:1, o1m:3, o1tim:tim, o1col:col }, { notas: [[36,0,2,100]], cola: 0.2 });
  out[tim+'/'+col] = [r.lufs, r.centroide, JSON.stringify(r.bandas)];
}
return out;
