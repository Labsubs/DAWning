const o = {};
for (const a of [0,2,3,4]) for (const m of [0, 0.05, 0.12]) { const r = await mat('riiiverb', {alg:a, mix:m}, 'piano'); o[a+'/'+m] = [r.dL, r.pico]; }
return o;
