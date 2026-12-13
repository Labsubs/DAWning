// Exhibición aérea: lo que hace con el tiempo, tras la ráfaga y en silencio
const b = await pasar({ t: 200, fb: 10, mix: 6, l1s: 4, l1r: 0.25, lam: 30 }, { dur: 40, lg: 0.5, amp: 0.5 });
const L = b.getChannelData(0), R = b.getChannelData(1), out = [];
for (let s = 0; s < L.length; s += 2 * SR) { let pk = 0, e = 0, n = 0; for (let i = s; i < Math.min(L.length, s + 2 * SR); i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); e += L[i] * L[i]; n++; } out.push(Math.round(s / SR) + 's:' + (20 * Math.log10(pk + 1e-9)).toFixed(1) + '/' + (10 * Math.log10(e / n + 1e-20)).toFixed(1)); }
// y desde el silencio del todo
const b2 = await pasar({ t: 200, fb: 10, mix: 6, l1s: 4, l1r: 0.25, lam: 30 }, { dur: 40, lg: 0.06, amp: 0.00001 });
const L2 = b2.getChannelData(0), o2 = [];
for (let s = 0; s < L2.length; s += 4 * SR) { let pk = 0; for (let i = s; i < Math.min(L2.length, s + 4 * SR); i++) pk = Math.max(pk, Math.abs(L2[i])); o2.push(Math.round(s / SR) + 's:' + (20 * Math.log10(pk + 1e-9)).toFixed(1)); }
return { trasRafaga: out.join(' '), desdeSilencio: o2.join(' ') };
