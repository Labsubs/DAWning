const L = __L__;
const menor = new Set([0,2,3,5,7,8,10]);
const out = {};
for (const pr of L) {
  const cands = [];
  for (let s = 1; s <= 400; s++) {
    const p = Object.assign({}, pr.p, { seed: s });
    const g = AYU.midi('turing', p, [], { compases: 4, max: 400 });
    const ns = g.notas; if (!ns.length) continue;
    const root = p.root ?? 48;
    const enMenor = ns.filter(x => menor.has(((x[0] - root) % 12 + 12) % 12)).length / ns.length;
    const primero = ns[0][1] === 0 ? 1 : 0;
    const raizPrimero = primero && (ns[0][0] - root) % 12 === 0 ? 1 : 0;
    const raices = ns.filter(x => (x[0] - root) % 12 === 0).length / ns.length;
    const distintas = new Set(ns.map(x => x[0])).size;
    const sc = enMenor * 3 + primero + raizPrimero * 1.5 + Math.min(raices, 0.35) * 3 + Math.min(distintas, 6) * 0.15;
    cands.push([+sc.toFixed(2), s, +enMenor.toFixed(2), primero, raizPrimero, +raices.toFixed(2), distintas, ns.length]);
  }
  cands.sort((a, b) => b[0] - a[0]);
  out[pr.n] = cands.slice(0, 6).map(c => c.join(' '));
}
return out;
