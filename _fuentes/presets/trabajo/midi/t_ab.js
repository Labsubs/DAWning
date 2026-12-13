const o = {};
for (const f of [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875]) {
  const g = AYU.midi('auralbeats', { a1: 0.375, t1: 1, l1: 1, f1: f, o1: 0, m2: 1, m3: 1, m4: 1 }, [], { compases: 1 });
  o['f' + f] = Object.values(g.rejilla).join(' ');
}
for (const f of [0, 0.3, 0.5, 0.6, 0.75, 0.9]) {
  const g = AYU.midi('auralbeats', { a1: 2 - (1 + Math.sqrt(5)) / 2, t1: 1, l1: 1, f1: f, o1: 0, m2: 1, m3: 1, m4: 1 }, [], { compases: 4 });
  o['phi f' + f] = Object.values(g.rejilla).join(' ');
}
return o;
