const out = {};
out.def = await AYU.inst('texcel', {}, { notas: [[48,0,2,100]], f0:[0.3], cola:1, paso:0.25 });
out.placas = ANS_PLACAS.map(([n,f]) => [n, ansCodificar(f()).length]);
out.defPlaca = ansPlacaDefecto().length;
out.ans = await AYU.inst('ans58', {}, { notas: [[60,0,4,100]], f0:[0.5], cola:1, paso:0.25 });
return out;
