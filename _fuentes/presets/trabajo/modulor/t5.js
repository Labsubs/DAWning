const out = {};
const m = async (p, nota) => { const r = await AYU.inst('modulor', p, { notas: [[nota,0,2,100]], cola: 0.2, f0:[0.5], desde:0.1, hasta:0.9 }); return [r.lufs, r.centroide, r.f0[0], r.bandas.medio, r.bandas.brillo, r.bandas.aire]; };
const base = {o1on:1,o1t:1,o1m:3,o1tim:10,o1lvl:-6,o1rut:3,xon:1,xt:3,xtb:11,xa:30,xb:50,xmix:100,e1on:1,e1t:0,e1atk:1,e1dec:1800,e1sus:30,e1rel:400};
out.a = await m(base, 48);
out.sinenv2 = await m(Object.assign({}, base), 48);
out.conenv2 = await m(Object.assign({}, base, {e2on:1,e2t:1,e2atk:1,e2dec:800,e2dst:49,e2amt:40}), 48);
out.tim0 = await m(Object.assign({}, base, {o1tim:0}), 48);
out.noE1 = await m(Object.assign({}, base, {e1on:0}), 48);
return out;
