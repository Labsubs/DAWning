const o = {};
for (const a of [0,1,5,4]) for (const s of [1, 1.2, 1.4, 1.7, 2]) { const i = await impulso('riiiverb', {alg:a,size:s,decay:4,mix:1}, {dur:12}); o[a+'/'+s] = i.rt60; }
return o;
