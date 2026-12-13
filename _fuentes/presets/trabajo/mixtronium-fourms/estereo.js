const out={};
for (const [n,p] of Object.entries(PRESETS)) { const r = await AYU.inst('fourms', p, {notas:[[n.includes('Bajo')?36:60,0,2,100]], cola:0}); out[n]=r.estereo; }
return out;
