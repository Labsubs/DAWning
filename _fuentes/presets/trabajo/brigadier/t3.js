const r = {};
r.vib = await cruces({ t: 50, fb: 0, mix: 10, l1s: 0, l1r: 5.5, lam: 3.5 }, { desde: 0.3, hasta: 2.5, dur: 3 });
r.coro = await cruces({ t: 150, fb: 0, mix: 10, l1s: 0, l1r: 0.5, lam: 8 }, { desde: 0.4, hasta: 4.4, lg: 4.5, dur: 5 });
r.dobl = await cruces({ t: 50, fb: 0, mix: 10, l1s: 1, l1r: 0.4, lam: 6 }, { desde: 0.3, hasta: 4.4, lg: 4.5, dur: 5 });
r.gast = await cruces({ lng: 1, t: 450, fb: 0, mix: 10, drv: 12, l1s: 0, l1r: 0.35, lam: 10 }, { desde: 1.1, hasta: 5.5, lg: 5.5, dur: 6.5 });
r.punt = await cruces({ sync: 1, div: 4, fb: 0, mix: 10, l1s: 0, l1r: 0.6, lam: 5 }, { desde: 0.6, hasta: 4.4, lg: 4.5, dur: 5 });
r.seco = await cruces({ t: 150, fb: 0, mix: 10 }, { desde: 0.4, hasta: 2.4, dur: 3 });
return r;
