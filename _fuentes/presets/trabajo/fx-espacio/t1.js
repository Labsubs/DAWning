const r = await AYU.fx('delay', { sync:'off', ms: 110, fb: 0.1, mix: 0.3 }, 'impulsos', { paso: 0.01, cola: 1 });
const e = r.salida.env; const picos = []; e.forEach((v,i)=>{ if (v>-120) picos.push((i*10)+'ms:'+v); });
return { difLufs: r.difLufs, picos: picos.slice(0,20).join(' ') };
