const L = __L__; const o = {};
for (const inst of ['drammar', 'drums', 'peakdrums', 'fmdrums']) {
  const pr = L.find(x => x.n === 'Boom bap irracional');
  const g = AYU.midi('auralbeats', pr.p, [], { compases: 1, inst });
  const pads = padsDeInst(P.tracks[0].inst) || [];
  o[inst] = Object.keys(g.rejilla).map(k => { const n = +k.trim().split(' ')[0]; const pd = pads.find(p => p.nota === n); return n + '=' + (pd ? pd.nom : '?'); }).join(', ');
}
return o;
