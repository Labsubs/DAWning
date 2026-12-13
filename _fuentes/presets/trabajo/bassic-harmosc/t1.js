const o = {};
for (const [nm, p] of Object.entries({
  plano: { w1:'sine', w2:'off', sub:0, cut:18000, env:0, a:0.002, d:0.01, s:1, r:0.01 },
  s05: { w1:'sine', w2:'off', sub:0, cut:18000, env:0, a:0.002, d:0.12, s:0.35, r:0.01 },
  s05r: { w1:'sine', w2:'off', sub:0, cut:18000, env:0, a:0.002, d:0.12, s:0.35, r:0.3 },
})) { const m = await AYU.inst('synth', p, { notas: [[60,0,1,100]], cola: 1, paso: 0.05 }); o[nm] = m.env.slice(0,16).join(' '); }
return o;
