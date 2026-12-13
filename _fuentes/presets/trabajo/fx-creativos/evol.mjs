// node evol.mjs tipo fuente '[["n",{p}],...]' [paso_s] [opc]  -> centroide y nivel en el tiempo
import http from 'http';
const [tipo, fuente, lista, paso, opc] = process.argv.slice(2);
const g = `const L = ${lista}; const out = {}; const paso = ${paso || 0.25};
const dec = w => { const b = atob(w.b64), n = b.length / 2 / w.ch, m = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < w.ch; c++) { const j = (i * w.ch + c) * 2; let v = b.charCodeAt(j) | (b.charCodeAt(j + 1) << 8); if (v > 32767) v -= 65536; s += v / 32768; } m[i] = s / w.ch; } return m; };
const cen = (m, sr) => { const N = 2048, H = Math.round(paso * sr), o = []; for (let s = 0; s + N <= m.length; s += H) { let re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = m[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  // DFT por FFT simple
  const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], k = i + j + len / 2, vr = re[k] * cr - im[k] * ci, vi = re[k] * ci + im[k] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[k] = ur - vr; im[k] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
  fft(re, im); let t = 0, c = 0, e = 0; for (let i = 1; i < N / 2; i++) { const p = re[i] * re[i] + im[i] * im[i]; t += p; c += p * i * sr / N; } for (let i = s; i < s + N; i++) e += m[i] * m[i]; o.push([Math.round(c / Math.max(1e-20, t)), Math.round(10 * Math.log10(e / N + 1e-20))]); } return o; };
for (const [n, p, f] of L) { const r = await AYU.fx(${JSON.stringify(tipo)}, p, f || ${JSON.stringify(fuente)}, Object.assign({ wav: true }, ${opc || '{}'})); out[n] = { dL: r.difLufs, c: cen(dec(r.wav), r.wav.sr), cs: cen(dec(r.wavSeco), r.wav.sr) }; }
return out;`;
const post = s => new Promise((z, f) => { const q = http.request({ host: 'localhost', port: 7700, method: 'POST', path: '/' }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => z(JSON.parse(d))); }); q.on('error', f); q.setTimeout(3600000); q.end(s); });
const r = await post(g); const res = r.resultado || r; if (res.ERROR) { console.log(res); process.exit(); }
let first = true;
for (const [k, v] of Object.entries(res)) { if (first) { console.log('SECO cen  ' + v.cs.map(x => x[0]).join(' ')); console.log('SECO dB   ' + v.cs.map(x => x[1]).join(' ')); first = false; }
  console.log(k + ' (dL ' + v.dL + ')\n  cen ' + v.c.map(x => x[0]).join(' ') + '\n  dB  ' + v.c.map(x => x[1]).join(' ')); }
