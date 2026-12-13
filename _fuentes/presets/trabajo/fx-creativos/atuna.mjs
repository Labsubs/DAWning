// node atuna.mjs '[["n",{p}],...]' [clave: '[root,"Escala"]']  -> afinación (cents frente a la nota más cercana) de seco y mojado, por sílaba
import http from 'http';
const [lista, clave, tipo] = process.argv.slice(2);
const g = `
const SR = 48000, bpm = 120, pul = 0.5, dur = 4, n = SR * dur;
const L = new Float32Array(n), R = new Float32Array(n);
let s = 7; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const nota = m => 440 * Math.pow(2, (m - 69) / 12);
const fr = [[730, 1090, 2440], [530, 1840, 2480], [570, 840, 2410], [300, 2200, 3000]];
/* sílabas: [inicio en pulsos, largo, nota MIDI, desafinación en cents, vocal, deslizamiento en cents desde el inicio] */
const sil = [[0, 0.9, 57, 35, 0, 0], [1, 0.9, 59, -40, 1, 0], [2, 1.8, 60, 20, 2, -150], [4, 0.9, 62, -30, 3, 0], [5, 0.9, 60, 45, 0, 0], [6, 1.8, 57, -15, 1, 0]];
sil.forEach(([p0, lg, m, det, v, gl]) => {
  const s0 = Math.round(p0 * pul * SR), s1 = Math.round((p0 + lg) * pul * SR);
  let ph = 0; const st = fr[v].map(() => ({ y1: 0, y2: 0 }));
  for (let i = s0; i < s1 && i < n; i++) {
    const t = (i - s0) / SR, glc = gl * Math.max(0, 1 - t / 0.15);
    const f = nota(m) * Math.pow(2, (det + glc) / 1200) * (1 + 0.012 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 2));
    ph += f / SR; let gg = 0; if (ph >= 1) { ph -= 1; gg = 1; }
    const ex = gg - (rnd() - 0.5) * 0.02; let y = 0;
    fr[v].forEach((F, j) => { const bw = 80 + j * 40, r = Math.exp(-Math.PI * bw / SR), th = 2 * Math.PI * F / SR; const o = ex + 2 * r * Math.cos(th) * st[j].y1 - r * r * st[j].y2; st[j].y2 = st[j].y1; st[j].y1 = o; y += o * (j ? 0.5 : 1); });
    const e = Math.min(1, t * 30) * Math.min(1, (s1 - i) / (0.04 * SR));
    L[i] += 0.05 * y * e; R[i] += 0.05 * y * e;
  }
});
let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i])); for (let i = 0; i < n; i++) { L[i] *= 0.5 / pk; R[i] *= 0.5 / pk; }
const buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }); buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
const id = addBuffer(buf, 'voz-desafinada');
const pista = cad => { const t = newTrack('audio', 'prueba', 1); t.clips = [{ id: uid('c'), start: 0, len: 8, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: id, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0, wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }]; t.chain = cad; return t; };
const montar = tr => { if (E.playing) stop(); P.returns = []; P.master.chain = []; P.master.vol = 0; P.tracks = tr; tr.forEach(t => { t.sends = []; t.vol = 0; t.pan = 0; }); P.bpm = bpm; P.tempo = [{ b: 0, bpm, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }]; P.groove = { m: 'off', amt: 62, fig: 16 }; if (typeof tempoInvalidar === 'function') tempoInvalidar(); E.rebuild(); };
const clave0 = JSON.parse(JSON.stringify(P.key));
${clave ? `P.key = { root: ${JSON.parse(clave)[0]}, scale: ${JSON.stringify(JSON.parse(clave)[1])} };` : ''}
const tiempos = []; for (let t = 0.02; t < 3.9; t += 0.025) tiempos.push(+t.toFixed(3));
const resumen = (f0s) => sil.map(([p0, lg, m]) => { const a = p0 * pul + 0.06, z = (p0 + lg) * pul - 0.06; const v = []; tiempos.forEach((t, i) => { if (t >= a && t <= z && f0s[i]) v.push(1200 * Math.log2(f0s[i] / 440) + 6900); });
  if (!v.length) return '—'; const so = v.slice().sort((x, y) => x - y); const med = so[so.length >> 1]; const w = v.filter(x => Math.abs(x - med) < 300); const near = Math.round(med / 100) * 100; const sd = Math.sqrt(w.reduce((x, y) => x + (y - med) ** 2, 0) / w.length);
  const NN = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']; const nn = near / 100; return NN[nn % 12] + (Math.floor(nn / 12) - 1) + (med - near >= 0 ? '+' : '') + Math.round(med - near) + '±' + Math.round(sd); });
montar([pista([])]); const seco = await renderRango(SR, 0, 8, 1, null); const ms = AYU.medir(seco, { f0: tiempos });
const out = { seco: resumen(ms.f0).join('  ') + '   lufs ' + ms.lufs };
for (const [nm, p] of ${lista}) { const d = AYU.dev(${JSON.stringify(tipo || 'atuna')}, p); montar([pista([d])]); const b = await renderRango(SR, 0, 8, 1, null); const m = AYU.medir(b, { f0: tiempos }); out[nm] = resumen(m.f0).join('  ') + '   dL ' + (m.lufs - ms.lufs).toFixed(1) + ' pk ' + m.pico; }
P.key = clave0;
return out;`;
const post = s => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(s); });
const r = await post(g); const res = r.resultado || r; if (res.ERROR || r.erroresPagina) console.log(r);
for (const [k, v] of Object.entries(res)) console.log(k.padEnd(14) + v);
