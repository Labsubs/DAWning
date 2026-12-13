const r = {};
r.vib = await cruces({ t: 50, fb: 0, mix: 10, l1s: 0, l1r: 5.5, lam: 4 }, { desde: 0.3, hasta: 2.5, dur: 3 });
r.dobl = await cruces({ t: 50, fb: 0, mix: 10, l1s: 1, l1r: 0.4, lam: 8.5 }, { desde: 0.3, hasta: 4.4, lg: 4.5, dur: 5 });
r.punt = await cruces({ sync: 1, div: 4, fb: 0, mix: 10, l1s: 0, l1r: 0.6, lam: 6 }, { desde: 0.6, hasta: 4.4, lg: 4.5, dur: 5 });
const f = await AYU.fx('brigadier', { t: 200, fb: 10, mix: 6, l1s: 4, l1r: 0.25, lam: 30, out: -15 }, 'mezcla', { cola: 20 });
r.aire24 = { pico: f.salida.pico, difLufs: f.difLufs };
return r;
