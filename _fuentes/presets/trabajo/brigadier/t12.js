// PARTIDO · los cents de cada lado en Puntillo a dos lados y Coro abierto (con PRESETS_JSON delante, como t11.js)
const L = JSON.parse(PRESETS_JSON);
const r = {};
for (const pr of L.filter(x => x.n === 'Coro abierto' || x.n === 'Puntillo a dos lados')) {
  const q = Object.assign({}, pr.p, { mix: 10, fb: 0, prof: 100 });
  r[pr.n] = { I: await cruces(q, { canal: 0, lg: 4.4, dur: 4.6, desde: 1.2, hasta: 4.4 }), D: await cruces(q, { canal: 1, lg: 4.4, dur: 4.6, desde: 1.2, hasta: 4.4 }) };
  if (pr.n === 'Coro abierto') r.ecos = await ecosLR(pr.p, { dur: 2, necos: 6 });
}
return r;
