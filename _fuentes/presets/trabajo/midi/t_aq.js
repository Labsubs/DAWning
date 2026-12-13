const L = __L__; const o = {};
for (const pr of L) { o[pr.n] = AYU.midi('auralseq', pr.p, [], { compases: 2, escala: [0, 'Menor natural'] }).rejilla; }
return o;
