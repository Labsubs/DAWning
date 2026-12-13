const p = { w2: "off", sub: 0, cut: 300, res: 15, env: 4200, a: 0.002, d: 0.3, s: 0.8, r: 0.02, mono: 1, vol: -4 };
const o = {};
for (const v of [70, 127]) { const m = await AYU.inst('synth', p, { notas: [[36, 0, 0.5, v]], cola: 0.5, desde: 0, hasta: 0.12 }); o['vel' + v] = { lufs: m.lufs, cen: m.centroide, b: Object.values(m.bandas).map(Math.round).join('/') }; }
return o;
