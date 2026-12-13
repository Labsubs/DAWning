const res={};
for (const [k,p] of Object.entries({a:{hp:24,lowG:1.5,lowF:80,lmG:-3,lmF:300,hmG:2,hmF:800,model:1,oRed:35,oGan:4}, e:{lowG:1.5,lowF:80,model:1,oRed:35,oGan:4}, f:{hmG:2,hmF:800,model:1,oRed:35,oGan:4},g:{lmG:-3,lmF:300,model:1,oRed:35,oGan:4}})) {
const a = await AYU.fx('strip', p, 'bajo', {paso:0.005});
const env=a.salida.env; let mi=0; env.forEach((v,i)=>{if(v>env[mi])mi=i;});
res[k]=[a.salida.pico, mi*0.005, env.slice(Math.max(0,mi-4),mi+4).join(' ')];
}
return res;
