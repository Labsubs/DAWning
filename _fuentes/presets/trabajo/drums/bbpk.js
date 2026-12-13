const out = {};
for (const [nm, p] of [['techno', { kit: 2, tune: -1, decay: 0.8, snap: 0.85, vol: -6 }], ['808', { kit: 1, vol: -6 }]]) {
  const pp = [36,38,42,46,39,37,41,49]; const notas = [];
  pp.forEach((n, i) => notas.push([n, i * 0.5, 0.25, 110]));
  const o = pp.length * 0.5; for (let s = 0; s < 16; s++) { notas.push([pp[0], o + s, 0.25, 110]); if (s % 2) notas.push([pp[1], o + s, 0.25, 100]); notas.push([pp[2], o + s + 0.5, 0.2, 90]); }
  const t = newTrack('midi', 'x', 0); t.inst = AYU.dev('drums', p);
  t.clips = [{ id: uid('c'), start: 0, len: 25, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'n', notes: notas.map(([q, s, l, v]) => ({ id: uid('n'), p: q, s, l, v })) }];
  P.tracks = [t]; P.returns = []; P.master.chain = []; P.master.vol = 0; P.bpm = 120; P.tempo = [{ b: 0, bpm: 120, curva: 0 }]; E.rebuild();
  const b = await renderRango(48000, 0, 25, 1.5, null);
  const L = b.getChannelData(0); const pk = []; 
  for (let s = 0; s < 25 * 24000; s += 12000) { let m = 0; for (let i = s; i < s + 12000 && i < L.length; i++) m = Math.max(m, Math.abs(L[i])); pk.push(Math.round(20 * Math.log10(m + 1e-9))); }
  out[nm] = pk.join(' ');
}
return out;
