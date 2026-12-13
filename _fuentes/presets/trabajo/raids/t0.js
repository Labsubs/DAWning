const r = await AYU.inst('raids', {}, { notas: [[48,0,2,100]], f0:[0.5], cola: 1 });
const d = newDevice('raids'); 
return { r, defs: d.params };
