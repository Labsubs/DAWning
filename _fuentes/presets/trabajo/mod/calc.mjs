const SR=48000, ex=4294967296, maxI=ex/(0.0005*SR), minI=ex/(8*SR), g=0.175, a=Math.pow(maxI,-g), b=Math.pow(minI,-g);
export const envM = s => Math.round(65535*(Math.pow(ex/(s*SR),-g)-a)/(b-a));
export const envS = p => ex/(Math.pow(a+(b-a)*(p/65535),-1/g)*SR);
export const hzM = h => Math.round(65535*Math.log(h*32)/Math.log(5120));
export const mHz = p => (1/32)*Math.pow(5120,p/65535);
const [,,cmd,...xs]=process.argv;
for (const x of xs) console.log(cmd, x, cmd==='env'?envM(+x):cmd==='hz'?hzM(+x):cmd==='s'?envS(+x).toFixed(4):mHz(+x).toFixed(3));
