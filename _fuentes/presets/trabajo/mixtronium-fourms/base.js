const out = {};
out.mx = await AYU.inst('mixtronium', {}, { notas: [[60,0,2,100]], f0:[0.5], cola: 1, paso: 0.25 });
out.fm = await AYU.inst('fourms', {}, { notas: [[60,0,2,100]], f0:[0.5], cola: 1, paso: 0.25 });
return out;
