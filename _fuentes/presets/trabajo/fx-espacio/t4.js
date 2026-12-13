const o = {};
const C = [['Nave7',{alg:1,size:1.15,decay:7,damp:0.35,bw:0.6,diff:0.75,mod:0.6,pre:0.05,mix:1}],['Nave6',{alg:1,size:1.15,decay:6,damp:0.4,bw:0.55,diff:0.75,mod:0.6,pre:0.05,mix:1}],
['Dub35',{alg:5,size:1.5,decay:3.5,damp:0.7,diff:0.8,mod:0.5,pre:0.02,mix:1}],['Dub4b',{alg:5,size:1.2,decay:4,damp:0.6,diff:0.8,mod:0.5,pre:0.02,mix:1}],
['Piano08',{alg:4,size:1.2,decay:2.2,damp:0.5,refl:0.5,pre:0.02,mix:0.08}]];
for (const [n,p] of C) { const a = await mat('riiiverb', p, 'mezcla'); const b = await mat('riiiverb', p, n.startsWith('Piano')?'piano':'sinte'); o[n] = [a.pico, a.dL, b.pico, b.dL]; }
return o;
