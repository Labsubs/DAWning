const r = await AYU.fx('util', {}, 'voz', { wav: true });
const w=r.wavSeco; const bin = atob(w.b64), n = bin.length / 2 / w.ch; const x=new Float32Array(n);
const dv = new DataView(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
for (let i = 0; i < n; i++) x[i] = (dv.getInt16((i * 2) * 2, true)+dv.getInt16((i * 2+1) * 2, true)) / 2/32767;
const out={};
for (const [f,q] of [[7000,4],[7000,6],[6000,6],[8000,6]]) {
const w0=2*Math.PI*f/48000, al=Math.sin(w0)/(2*q), a0=1+al;
const b0=al/a0, b2=-al/a0, a1=-2*Math.cos(w0)/a0, a2=(1-al)/a0;
let x1=0,x2=0,y1=0,y2=0; const y=new Float32Array(n);
for(let i=0;i<n;i++){const v=b0*x[i]+b2*x2-a1*y1-a2*y2; x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v;}
const seg=(a,z)=>{let pk=0,s=0;const A=Math.round(a*48000),Z=Math.round(z*48000);for(let i=A;i<Z;i++){pk=Math.max(pk,Math.abs(y[i]));s+=y[i]*y[i];}return (20*Math.log10(pk)).toFixed(1)+'/'+(10*Math.log10(s/(Z-A))).toFixed(1);};
out[f]={ese1:seg(0.37,0.44),ese2:seg(1.82,1.89),voc1:seg(1.0,1.7),voc2:seg(2.5,2.85)};
}
return out;
