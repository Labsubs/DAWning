// PARTIDO · lo medido de los ocho presets, con su Salida: delante va PRESETS_JSON, el brigadier.json entero como texto:
//   python3 -c "import json;d=json.load(open('../../brigadier.json'));print('const PRESETS_JSON = '+json.dumps(json.dumps(d, ensure_ascii=False), ensure_ascii=False)+';')" > pre.js && cat pre.js t11.js > g.js && bash oir.sh g.js
const L = JSON.parse(PRESETS_JSON);
const r = {};
for (const pr of L.slice(15)) {
  const x = { ecos: await ecosLR(pr.p, { dur: 4.5, necos: 6 }) };
  if (pr.n === 'Negra y blanca') { x.brilloI = await brillo(pr.p, { canal: 0, dur: 4, necos: 5 }); x.brilloD = await brillo(pr.p, { canal: 1, dur: 4, necos: 5 }); }
  if (pr.n === 'Coro abierto' || pr.n === 'Puntillo a dos lados') {
    const q = Object.assign({}, pr.p, { mix: 10, fb: 0, prof: 100 });
    x.centsI = await cruces(q, { canal: 0, lg: 4, dur: 4.5, hasta: 4 }); x.centsD = await cruces(q, { canal: 1, lg: 4, dur: 4.5, hasta: 4 }); }
  if (pr.n === 'Semicorcheas abiertas') { x.thd = await thd(pr.p, { amp: 0.5 }); x.thd0 = await thd(Object.assign({}, pr.p, { drv: 0 }), { amp: 0.5 }); }
  r[pr.n] = x;
}
return r;
