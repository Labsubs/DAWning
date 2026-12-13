const a = AYU.midi('minisq', {}, [], { compases: 1, escala: [9, 'Menor natural'] });
const b = AYU.midi('beatcells', {}, [], { compases: 1 });
const c = AYU.midi('auralbeats', {}, [], { compases: 2 });
const d = AYU.midi('chord', {s1:3,s2:7,s3:10}, [[48,0,4,100]], { compases: 1 });
return {a: a.rejilla, b: b.rejilla, c: c.rejilla, d: d.notas, key: P.key, inst: P.tracks[0].inst.type};
