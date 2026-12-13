const r = await AYU.fx('filter', {}, 'mezcla');
const r2 = await AYU.fx('filter', {mod:2, freq:300, q:14, env:7000, atk:0.003, rel:0.15, drv:40}, 'bajo');
return {r: [r.difLufs, r.difBandas, r.entrada], r2: [r2.difLufs, r2.difBandas, r2.salida.pico]};
