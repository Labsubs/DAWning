const o = {};
for (const L of [1, 4]) { const m = await AYU.inst('synth', { w1:'sine', w2:'off', sub:0, cut:18000, env:0, a:0.002, d:0.01, s:1, r:0.01 }, { notas: [[60,0,L,100]], cola: 1, paso: 0.25 }); o['L'+L] = m.env.join(' '); }
// lo mismo con un AudioParam a mano en un OfflineAudioContext
const ctx = new OfflineAudioContext(1, 48000, 48000); const os = ctx.createOscillator(), g = ctx.createGain();
os.connect(g).connect(ctx.destination); g.gain.setValueAtTime(0.0001, 0); g.gain.exponentialRampToValueAtTime(1, 0.002); g.gain.exponentialRampToValueAtTime(1, 0.012);
g.gain.cancelAndHoldAtTime(0.5); g.gain.exponentialRampToValueAtTime(0.0001, 0.51); os.start(0);
const b = await ctx.startRendering(); const d = b.getChannelData(0); const pk = []; for (let s = 0; s < 48000; s += 6000) { let m = 0; for (let i = s; i < s + 6000; i++) m = Math.max(m, Math.abs(d[i])); pk.push(m.toFixed(3)); }
o.manual = pk.join(' ');
return o;
