const o = {};
const C = {osc45:{size:3,decay:4.5,pre:0.02,tone:0.1,mix:1}, osc5:{size:2.8,decay:5,pre:0.02,tone:0.12,mix:1}, cat6:{size:8,decay:6,pre:0.08,tone:0.3,mix:1}, cat7:{size:8,decay:7,pre:0.08,tone:0.35,mix:1}, hall:{size:4.5,decay:3,pre:0.04,tone:0.3,mix:1}};
for (const [k,p] of Object.entries(C)) { const pk = []; for (let i=0;i<5;i++) { const r = await mat('reverb', p, 'mezcla'); pk.push(r.pico); } const im = await impulso('reverb', p, {dur:10}); o[k] = pk.join(' ') + ' | rt ' + im.rt60; }
return o;
