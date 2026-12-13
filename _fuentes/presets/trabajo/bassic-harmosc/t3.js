const P = await (await fetch('about:blank').catch(()=>null), null);
const H = %H%;
const o = {};
for (const n of ['Barrido lento', 'Pares e impares', 'Drone de Verbos']) {
  const p = H.find(x => x.n === n).p; o[n] = [];
  for (const [a, b] of [[0.5, 1.5], [3, 4], [6, 7], [9, 10]]) { const m = await AYU.inst('harmosc', p, { notas: [[60, 0, 22, 100]], cola: 0.5, desde: a, hasta: b }); o[n].push(m.centroide + ' ' + Object.values(m.bandas).map(Math.round).join('/')); }
}
return o;
