// lado por bandas, seco frente a mojado: medgrave (250-800) y brillo/aire
const dec = w => { const bin = atob(w.b64), n = bin.length / 2 / w.ch, b = new AudioBuffer({ length: n, numberOfChannels: w.ch, sampleRate: w.sr });
  const dv = new DataView(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
  for (let c = 0; c < w.ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = dv.getInt16((i * w.ch + c) * 2, true) / 32767; } return b; };
const lado = b => { const L=b.getChannelData(0),R=b.getChannelData(1),n=L.length; const s=new AudioBuffer({length:n,numberOfChannels:1,sampleRate:b.sampleRate}); const d=s.getChannelData(0); for(let i=0;i<n;i++) d[i]=(L[i]-R[i])/2; return AYU.medir(s).bandas; };
const o={};
for (const [k,p,f] of [['graves',{anch:-1,wf:150},'mezcla'],['agudos',{anch:0.25,wf:4000},'mezcla'],['pad',{anch:0.5,wf:300},'sinte']]) { const r=await AYU.fx('util',p,f,{wav:true}); const a=lado(dec(r.wavSeco)), b=lado(dec(r.wav)); o[k]=Object.keys(a).map(x=>x+' '+(b[x]-a[x]).toFixed(1)).join(', '); }
return o;
