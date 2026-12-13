const dec = w => { const bin = atob(w.b64), n = bin.length / 2 / w.ch, b = new AudioBuffer({ length: n, numberOfChannels: w.ch, sampleRate: w.sr });
  const dv = new DataView(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
  for (let c = 0; c < w.ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = dv.getInt16((i * w.ch + c) * 2, true) / 32767; } return b; };
const r = await AYU.fx('eqdyn', {"on1":0,"on2":0,"on3":0,"tipo4":1,"f4":7000,"g4":-8,"th4":-38,"rat4":6,"atk4":3,"rel4":60}, 'voz', { wav: true });
const s = dec(r.wavSeco), m = dec(r.wav); const o=[];
for (let t=0; t<3.95; t+=0.1) { const A=AYU.medir(s,{desde:t,hasta:t+0.09}), B=AYU.medir(m,{desde:t,hasta:t+0.09}); o.push(t.toFixed(1)+':'+A.bandas.brillo+'/'+(B.bandas.brillo-A.bandas.brillo).toFixed(1)); }
return o.join('  ');
