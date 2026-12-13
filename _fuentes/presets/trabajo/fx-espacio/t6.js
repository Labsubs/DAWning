const o = {};
for (const [n,p,f] of [['I35',{rate:0.5,depth:0.002,mix:0.35},'sinte'],['I40',{rate:0.5,depth:0.002,mix:0.4},'sinte'],['II38',{rate:0.83,depth:0.002,mix:0.38},'sinte'],['I+II55',{rate:8,depth:0.0003,mix:0.55},'sinte'],['CE40',{rate:1.2,depth:0.003,mix:0.4},'guitarra'],['Dob25',{rate:0.25,depth:0.0015,mix:0.25},'voz'],['I40m',{rate:0.5,depth:0.002,mix:0.4},'mezcla']]) { const r = await mat('chorus', p, f); o[n] = [r.dL, r.pico, r.corr]; }
return o;
