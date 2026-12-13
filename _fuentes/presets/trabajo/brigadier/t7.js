const p = { t: 200, fb: 10, mix: 6, l1s: 4, l1r: 0.25, lam: 30, out: -12 };
const r = await AYU.fx('brigadier', p, 'mezcla', { cola: 20 });
return { entrada: r.entrada, salida: { pico: r.salida.pico, lufs: r.salida.lufs }, difLufs: r.difLufs };
