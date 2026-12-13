// node picos.mjs tipo fuente '[["n",{p}],...]' [desde_s] [hasta_s] -> picos espectrales (nota) de la salida
import http from 'http';
const [tipo, fuente, lista, desde, hasta] = process.argv.slice(2);
const g = `const L = ${lista}; const out = {};
const dec = w => { const b = atob(w.b64), n = b.length / 2 / w.ch, m = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < w.ch; c++) { const j = (i * w.ch + c) * 2; let v = b.charCodeAt(j) | (b.charCodeAt(j + 1) << 8); if (v > 32767) v -= 65536; s += v / 32768; } m[i] = s / w.ch; } return m; };
const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], k = i + j + len / 2, vr = re[k] * cr - im[k] * ci, vi = re[k] * ci + im[k] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[k] = ur - vr; im[k] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
const NN = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const picos = (m, sr) => { const N = 32768, P = new Float64Array(N / 2); const a = Math.round(${desde || 0} * sr), z = Math.min(m.length, Math.round(${hasta || 99} * sr)); let k = 0;
  for (let s = a; s + N <= z; s += N / 2) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = m[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let i = 0; i < N / 2; i++) P[i] += re[i] * re[i] + im[i] * im[i]; k++; }
  const pk = []; for (let i = 3; i < N / 2 - 3; i++) { const f = i * sr / N; if (f < 30 || f > 6000) continue; if (P[i] > P[i-1] && P[i] >= P[i+1] && P[i] > P[i-2] && P[i] > P[i+2] && P[i] > P[i-3] && P[i] > P[i+3]) pk.push([f, P[i]]); }
  pk.sort((x, y) => y[1] - x[1]); const top = pk.slice(0, 10); const mx = top.length ? top[0][1] : 1;
  return top.map(([f, p]) => { const mi = 69 + 12 * Math.log2(f / 440), r = Math.round(mi); return NN[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (mi - r >= 0 ? '+' : '') + Math.round((mi - r) * 100) + ' ' + f.toFixed(1) + 'Hz ' + (10 * Math.log10(p / mx)).toFixed(0) + 'dB'; }); };
for (const [n, p, f] of L) { const r = await AYU.fx(${JSON.stringify(tipo)}, p, f || ${JSON.stringify(fuente)}, { wav: true }); out[n] = { dL: r.difLufs, pk: r.salida.pico, picos: picos(dec(r.wav), r.wav.sr), seco: picos(dec(r.wavSeco), r.wav.sr).slice(0, 5) }; }
return out;`;
const post = s => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(s); });
const r = await post(g); const res = r.resultado || r; if (res.ERROR) { console.log(res); process.exit(); }
for (const [k, v] of Object.entries(res)) { console.log(k + ' (dL ' + v.dL + ', pk ' + v.pk + ')\n  ' + v.picos.join(' | ') + (process.env.SECO ? '\n  seco: ' + v.seco.join(' | ') : '')); }
