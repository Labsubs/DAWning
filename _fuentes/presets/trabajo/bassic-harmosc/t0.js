const a = await AYU.inst('synth', {}, { notas: [[36,0,1,100]], f0:[0.2], cola: 1 });
const b = await AYU.inst('harmosc', {}, { notas: [[48,0,1,100]], f0:[0.1], cola: 1 });
delete a.env; delete b.env;
return {a, b};
