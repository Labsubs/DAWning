const a = await mat('apan', {}, 'sinte'); const b = await mat('tapelab', {"drive":50,"sat":50,"bias":55,"speed":7.5,"fdep":8,"wdep":6,"wrate":0.4,"outG":0.6}, 'sinte');
const m = await mat('tapelab', {"drive":50,"sat":50,"bias":55,"speed":7.5,"azim":0.35,"fdep":8,"wdep":6,"wrate":0.4,"outG":0.6}, 'sinte');
return { entrada: a.corr, sinAzim: b.corr, conAzim: m.corr };
