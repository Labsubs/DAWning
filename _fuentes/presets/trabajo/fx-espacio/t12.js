const o = {};
for (const [k,p] of Object.entries({a:{spacing:0.2,gap:1,thick:5}, b:{spacing:0.2,gap:1,thick:1}, c:{spacing:0,gap:0.5,thick:1}, d:{spacing:0.2,gap:1,thick:2}})) { const r = await AYU.fx('tapelab', Object.assign({drive:50},p), 'ruido'); o[k] = Object.values(r.difBandas).join(' '); }
return o;
