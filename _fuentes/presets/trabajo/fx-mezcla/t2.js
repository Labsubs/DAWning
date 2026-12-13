const r = await AYU.fx('util', {}, 'voz', { wav: true });
const w=r.wavSeco; const bin = atob(w.b64), n = bin.length / 2 / w.ch, b = new AudioBuffer({ length: n, numberOfChannels: w.ch, sampleRate: w.sr });
const dv = new DataView(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
for (let c = 0; c < w.ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = dv.getInt16((i * w.ch + c) * 2, true) / 32767; }
const o={};
for (const [k,[a,z]] of Object.entries({ese1:[0.36,0.45],ese2:[1.81,1.9],voc1:[1.0,1.7],voc2:[2.5,2.85],voc3:[0.05,0.3]})) { const A=AYU.medir(b,{desde:a,hasta:z}); o[k]=JSON.stringify(A.bandas); }
return o;
