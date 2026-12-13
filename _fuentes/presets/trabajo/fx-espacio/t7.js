const o = {};
const C = [[1.875,0.5,5,1.5],[1.875,1,5,2],[1.875,0.5,5,1],[1.875,1,8,1.5],[1.3,1,5,2],[1.3,1.5,8,2.5],[3.75,0.5,5,2],[7.5,0.5,5,2],[15,0.5,5,2],[30,0.5,5,2],[30,0.3,5,1]];
for (const [s,sp,th,g] of C) { const r = await AYU.fx('tapelab', {speed:s,spacing:sp,thick:th,gap:g}, 'ruido'); o[[s,sp,th,g].join('/')] = Object.values(r.difBandas).join(' ') + ' | ' + r.difLufs; }
for (const az of [0.3,0.6,1]) { const r = await AYU.fx('tapelab', {azim:az,speed:7.5}, 'sinte'); o['az'+az] = r.salida.estereo.corr + ' ' + r.difLufs; }
return o;
