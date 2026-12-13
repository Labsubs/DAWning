const L = { vib: { t: 50, fb: 0, mix: 10, l1s: 0, l1r: 5.5, lam: 3.5 },
  coro: { t: 150, fb: 0, mix: 10, l1s: 0, l1r: 0.5, lam: 8 },
  dobl: { t: 50, fb: 0, mix: 10, l1s: 1, l1r: 0.4, lam: 6 },
  gast: { lng: 1, t: 450, fb: 0, mix: 10, drv: 12, l1s: 0, l1r: 0.35, lam: 10 },
  punt: { sync: 1, div: 4, fb: 0, mix: 10, l1s: 0, l1r: 0.6, lam: 5 } };
const r = {};
r.vib = await altura(L.vib, { desde: 0.3, hasta: 2.0, paso: 0.02, dur: 3, lg: 2.5 });
r.coro = await altura(L.coro, { desde: 0.4, hasta: 4.2, paso: 0.1, dur: 5, lg: 4.5 });
r.dobl = await altura(L.dobl, { desde: 0.3, hasta: 4.0, paso: 0.1, dur: 5, lg: 4.5 });
r.gast = await altura(L.gast, { desde: 1.2, hasta: 5.5, paso: 0.1, dur: 6.5, lg: 5.5 });
r.punt = await altura(L.punt, { desde: 0.6, hasta: 4.0, paso: 0.1, dur: 5, lg: 4.5 });
for (const k in r) { const c = 1200 * Math.log2(r[k].max / r[k].min) / 2; r[k].cents = Math.round(c * 10) / 10; delete r[k].f0; }
r.slapT = await ecos({ t: 95, fb: 0.5, mix: 4 }, { lg: 0.01, dur: 1, ventana: 0.002, vecindad: 0.01 });
r.doblT = await ecos({ t: 50, fb: 0, mix: 3.5 }, { lg: 0.01, dur: 1, ventana: 0.002, vecindad: 0.01 });
return r;
