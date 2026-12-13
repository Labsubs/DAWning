const out = {};
for (const n of [42, 43, 45]) {
  const m = await AYU.inst('peakdrums', {}, { notas: [[n, 0, 0.25, 110], [n, 2, 0.25, 110], [n, 4, 0.25, 110]], cola: 1, paso: 0.05 });
  out[n] = { pico: m.pico, M: m.lufsMax, cen: m.centroide, env: m.env.join(' ') };
}
return out;
