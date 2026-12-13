const o = {};
for (const [s,d,t] of [[8,5,0.2],[8,5,0.3],[7,4,0.25],[8,6,0.25]]) { const r = await mat('reverb', {size:s,decay:d,pre:0.08,tone:t,mix:1}, 'sinte'); const m = await mat('reverb', {size:s,decay:d,pre:0.08,tone:t,mix:1}, 'mezcla'); const i = await impulso('reverb', {size:s,decay:d,pre:0.08,tone:t,mix:1}, {dur:10}); o[s+'/'+d+'/'+t] = [r.pico, r.dL, m.pico, m.dL, i.rt60]; }
return o;
