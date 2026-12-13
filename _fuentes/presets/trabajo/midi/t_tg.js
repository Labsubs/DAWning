const L = __L__; const S = { 'Bajo en bucle': [65, 21], 'Ácido en deriva': [191, 363], 'Secuencia de Berlín': [208, 199], 'Goteo minimal': [145], 'Eco dub': [253, 65], 'Campanas lentas': [363, 123], 'Tresillos errantes': [145] };
const o = {};
for (const pr of L) for (const s of (S[pr.n] || [])) o[pr.n + ' ' + s] = AYU.midi('turing', Object.assign({}, pr.p, { seed: s }), [], { compases: 2 }).rejilla;
return o;
