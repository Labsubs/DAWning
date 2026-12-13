const o = {};
o.reactor = await movimiento('flangelico', {range:0.85,color:0.75,rate:0.1,out:2.8}, 'ruido', {ventana:0.25});
o.bomb = await movimiento('flangelico', {range:0.9,color:0.8,sync:1,div:0,out:0.8}, 'ruido', {ventana:0.25});
o.fase70 = await movimiento('desphas', {stages:0,sweep:0.45,res:0.3,rate:0.4,amt:0.5}, 'ruido', {ventana:0.25});
o.negras = await movimiento('apan', {modo:0,lfo:1,forma:0,div:2,depth:0.7}, 'ruido', {ventana:0.0625});
o.tres = await movimiento('apan', {modo:0,lfo:1,forma:0,div:4,depth:0.8}, 'ruido', {ventana:0.0417});
return o;
