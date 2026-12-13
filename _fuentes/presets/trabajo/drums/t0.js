const pads = newDevice('fmdrums').params.pads;
const out = {};
for (const n of Object.keys(pads)) {
  const m = await AYU.inst('fmdrums', {}, { notas: [[+n, 0, 0.25, 110]], cola: 1.5, paso: 0.05, f0: [0.02, 0.1, 0.3] });
  out[n + ' ' + pads[n].nom] = { pico: m.pico, lufs: m.lufs, cen: m.centroide, b: m.bandas, env: m.env.slice(0, 14).join(' '), f0: m.f0 };
}
return out;
