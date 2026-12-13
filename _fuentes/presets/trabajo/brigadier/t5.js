const r = {};
for (const fc of [2000, 2800, 4000]) for (const fq of [0, 2]) {
  r['b' + fc + '_' + fq] = await brillo({ t: 400, fb: 7, mix: 10, lazo: 2, fc, fq }, { dur: 3 });
  r['e' + fc + '_' + fq] = (await ecos({ t: 400, fb: 7, mix: 10, lazo: 2, fc, fq }, { dur: 3, necos: 6 })).ecos;
}
r.tiro2 = (await ecos({ sync: 1, div: 4, fb: 7, mix: 10, lazo: 2, fc: 1100, fq: 1, lg: 2 }, { dur: 3, necos: 6 })).ecos;
r.tiro3 = (await ecos({ sync: 1, div: 4, fb: 7.5, mix: 10, lazo: 2, fc: 1100, fq: 1, lg: 3 }, { dur: 3.5, necos: 8 })).ecos;
return r;
