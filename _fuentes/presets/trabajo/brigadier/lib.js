/* lib de los presets de Brigadier: una ráfaga suelta y lo que vuelve de ella.
   Se antepone a cada guion (oir.mjs). Corre dentro de DAWning, con AYU. */
const SR = 48000;
function montarX(tracks, bpm) {
  if (E.playing) stop();
  P.returns = []; P.master.chain = []; P.master.vol = 0; P.tracks = tracks;
  P.tracks.forEach(t => { t.sends = []; t.mute = false; t.solo = false; t.vol = 0; t.pan = 0; });
  P.bpm = bpm || 120; P.tempo = [{ b: 0, bpm: P.bpm, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }]; P.sigN = 4; P.sigD = 4;
  P.groove = { m: 'off', amt: 62, fig: 16 };
  if (typeof tempoInvalidar === 'function') tempoInvalidar();
  E.rebuild();
}
const RAF = {};
/* una ráfaga: seno de f Hz (o ruido rosado si f = 0) de lg s a `amp` de pico, en t = 0,1 s */
function rafagaBuf(f, lg, amp) {
  const k = f + '|' + lg + '|' + amp; if (RAF[k]) return RAF[k];
  const n = Math.round((0.2 + lg) * SR), L = new Float32Array(n);
  let s = 12345, b0 = 0, b1 = 0, b2 = 0;
  const az = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
  const i0 = Math.round(0.1 * SR), m = Math.round(lg * SR), fade = Math.round(0.003 * SR);
  for (let i = 0; i < m; i++) {
    const e = Math.min(1, i / fade, (m - i) / fade);
    let x;
    if (f) x = Math.sin(2 * Math.PI * f * i / SR);
    else { const w = az(); b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913; x = (b0 + b1 + b2 + w * 0.1848) * 0.25; }
    L[i0 + i] = amp * x * e;
  }
  const b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }); b.copyToChannel(L, 0); b.copyToChannel(L, 1);
  return (RAF[k] = addBuffer(b, 'rafaga'));
}
async function pasar(params, o) {
  o = o || {}; const bpm = o.bpm || 120, dur = o.dur || 6, pul = 60 / bpm;
  const id = rafagaBuf(o.f == null ? 440 : o.f, o.lg || 0.06, o.amp || 0.126);
  const t = newTrack('audio', 'raf', 1);
  t.clips = [{ id: uid('c'), start: 0, len: Math.ceil((0.2 + (o.lg || 0.06)) / pul), off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: id, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
  t.chain = [AYU.dev('brigadier', params)];
  montarX([t], bpm);
  return await renderRango(SR, 0, Math.ceil(dur / pul), 0.01, null);
}
/* los ecos de una ráfaga: cuándo llegan (ms desde que empieza la ráfaga) y a cuántos dB de ella */
async function ecos(params, o) {
  o = o || {};
  const b = await pasar(params, o), L = b.getChannelData(0), R = b.getChannelData(1);
  const W = Math.round((o.ventana || 0.01) * SR), env = [];
  for (let s = 0; s + W <= L.length; s += W) { let a = 0; for (let i = s; i < s + W; i++) a += (L[i] * L[i] + R[i] * R[i]) / 2; env.push(10 * Math.log10(a / W + 1e-20)); }
  const amp = o.amp || 0.126, ref = 10 * Math.log10((o.f === 0 ? amp * amp * 0.03 : amp * amp / 2));
  const pico = env.reduce((m, v) => Math.max(m, v), -300);
  const pk = []; const vec = Math.max(2, Math.round((o.vecindad || 0.03) * SR / W));
  for (let i = vec; i < env.length - vec; i++) {
    let max = true; for (let j = i - vec; j <= i + vec; j++) if (env[j] > env[i]) { max = false; break; }
    if (!max || env[i] < pico - (o.rango || 50)) continue;
    const ms = Math.round((i * W / SR - 0.1) * 1000);
    pk.push([ms, Math.round((env[i] - ref) * 10) / 10]);
  }
  let picoS = 0; for (let i = 0; i < L.length; i++) picoS = Math.max(picoS, Math.abs(L[i]), Math.abs(R[i]));
  // lo que queda al final (los últimos 0,5 s)
  let fin = 0, nf = Math.round(0.5 * SR); for (let i = L.length - nf; i < L.length; i++) fin += L[i] * L[i];
  return { ecos: pk.slice(0, o.necos || 10).map(x => x[0] + ':' + x[1]).join(' '), picoDb: Math.round(20 * Math.log10(picoS + 1e-12) * 10) / 10, colaDb: Math.round(10 * Math.log10(fin / nf + 1e-20) * 10) / 10 };
}
/* el brillo de cada eco: centroide de 2048 muestras alrededor de cada máximo */
async function brillo(params, o) {
  o = Object.assign({ f: 0, lg: 0.08 }, o || {});
  const b = await pasar(params, o), L = b.getChannelData(o.canal || 0);
  const N = 2048, W = Math.round(0.01 * SR), env = [];
  for (let s = 0; s + W <= L.length; s += W) { let a = 0; for (let i = s; i < s + W; i++) a += L[i] * L[i]; env.push(10 * Math.log10(a / W + 1e-20)); }
  const pico = env.reduce((m, v) => Math.max(m, v), -300), out = [];
  for (let i = 3; i < env.length - 3 && out.length < (o.necos || 6); i++) {
    let max = true; for (let j = i - 3; j <= i + 3; j++) if (env[j] > env[i]) { max = false; break; }
    if (!max || env[i] < pico - 45) continue;
    const c = i * W + W / 2 - N / 2; if (c < 0 || c + N > L.length) continue;
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let k = 0; k < N; k++) re[k] = L[c + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N));
    for (let a = 1, j = 0; a < N; a++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (a < j) { const q = re[a]; re[a] = re[j]; re[j] = q; } }
    for (let len = 2; len <= N; len <<= 1) { const an = -2 * Math.PI / len, wr = Math.cos(an), wi = Math.sin(an); for (let a = 0; a < N; a += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const p = a + j, q = p + len / 2; const vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr; re[q] = re[p] - vr; im[q] = im[p] - vi; re[p] += vr; im[p] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
    /* la inclinación: lo de 2 a 6 kHz contra lo de 200 a 800 Hz, en dB (más negativo, más oscuro) */
    let alto = 0, bajo = 0; for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k], fz = k * SR / N; if (fz >= 2000 && fz < 6000) alto += p; else if (fz >= 200 && fz < 800) bajo += p; }
    out.push(Math.round((i * W / SR - 0.1) * 1000) + 'ms:' + Math.round(10 * Math.log10((alto + 1e-30) / (bajo + 1e-30))) + 'dB');
  }
  return out.join(' ');
}
/* la altura de lo que vuelve, con un seno largo dentro: f0 por ventanas (AYU.medir) */
async function altura(params, o) {
  o = Object.assign({ f: 500, lg: 0.5, dur: 4 }, o || {});
  const b = await pasar(params, o);
  const ts = []; for (let t = o.desde || 0.75; t < (o.hasta || 3); t += o.paso || 0.05) ts.push(+t.toFixed(3));
  const m = AYU.medir(b, { f0: ts });
  const v = m.f0.filter(x => x);
  return { min: Math.min(...v), max: Math.max(...v), n: v.length, f0: m.f0.join(' ') };
}
/* la altura periodo a periodo, por los cruces por cero de subida (para un seno dentro) */
async function cruces(params, o) {
  o = Object.assign({ f: 500, lg: 3, dur: 4 }, o || {});
  const b = await pasar(params, o), L0 = b.getChannelData(o.canal || 0);
  /* un paso banda de cuarto orden en la nota: los cubos dejan ruido y restos del reloj, que cruzan por cero */
  const L = new Float64Array(L0.length); L.set(L0);
  for (let pase = 0; pase < 2; pase++) {
    const w0 = 2 * Math.PI * o.f / SR, al = Math.sin(w0) / (2 * 4), c = Math.cos(w0), a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < L.length; i++) { const x = L[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; L[i] = y; }
  }
  const a = Math.round((o.desde || 0.5) * SR), z = Math.round((o.hasta || 2.5) * SR);
  const ts = []; let prev = L[a];
  for (let i = a + 1; i < z; i++) { const x = L[i]; if (prev < 0 && x >= 0) ts.push(i - 1 + prev / (prev - x)); prev = x; }
  const fr = []; for (let i = 1; i < ts.length; i++) fr.push(SR / (ts[i] - ts[i - 1]));
  // mediana de 5 contra los saltos
  const med = fr.map((v, i) => { const w = fr.slice(Math.max(0, i - 2), i + 3).sort((p, q) => p - q); return w[w.length >> 1]; });
  const ref = o.f, c = med.map(v => 1200 * Math.log2(v / ref));
  const s = c.slice().sort((p, q) => p - q), p2 = s[Math.floor(s.length * 0.02)], p98 = s[Math.floor(s.length * 0.98)];
  // cuántas veces cruza su media por segundo / 2 = la frecuencia de la modulación
  const m = c.reduce((p, q) => p + q, 0) / c.length; let k = 0; for (let i = 1; i < c.length; i++) if ((c[i - 1] - m) * (c[i] - m) < 0) k++;
  const seg = (z - a) / SR;
  return { centsMin: Math.round(p2 * 10) / 10, centsMax: Math.round(p98 * 10) / 10, media: Math.round(m * 10) / 10, modHz: Math.round(k / 2 / seg * 100) / 100, n: c.length };
}
/* la distorsión armónica de lo que vuelve: un seno de f a `amp`, sólo lo húmedo (Mezcla 10, sin realimentación) */
async function thd(params, o) {
  o = Object.assign({ f: 1000, lg: 1.5, dur: 2.5 }, o || {});
  const p = Object.assign({}, params, { mix: 10, fb: 0, lam: 0, lazo: 0 });
  const b = await pasar(p, o), L = b.getChannelData(o.canal || 0), N = 16384;
  const s0 = Math.round(0.9 * SR), re = new Float64Array(N), im = new Float64Array(N);
  for (let k = 0; k < N; k++) re[k] = L[s0 + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N));
  for (let a = 1, j = 0; a < N; a++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (a < j) { const q = re[a]; re[a] = re[j]; re[j] = q; } }
  for (let len = 2; len <= N; len <<= 1) { const an = -2 * Math.PI / len, wr = Math.cos(an), wi = Math.sin(an); for (let a = 0; a < N; a += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const pp = a + j, q = pp + len / 2; const vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr; re[q] = re[pp] - vr; im[q] = im[pp] - vi; re[pp] += vr; im[pp] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  const pot = k0 => { let s = 0; for (let k = k0 - 3; k <= k0 + 3; k++) s += re[k] * re[k] + im[k] * im[k]; return s; };
  const kf = Math.round(o.f * N / SR), f1 = pot(kf); let h = 0;
  for (let n = 2; n * o.f < 20000; n++) h += pot(Math.round(n * o.f * N / SR));
  return Math.round(Math.sqrt(h / f1) * 1000) / 10;
}
/* los ecos de una ráfaga, CANAL POR CANAL (para PARTIDO): cuándo llegan y a cuántos dB de la ráfaga, en cada lado */
async function ecosLR(params, o) {
  o = o || {};
  const b = await pasar(params, o), out = {};
  const amp = o.amp || 0.126, ref = 10 * Math.log10(o.f === 0 ? amp * amp * 0.03 : amp * amp / 2);
  const W = Math.round((o.ventana || 0.01) * SR);
  for (const [nom, c] of [['izq', 0], ['der', 1]]) {
    const X = b.getChannelData(c), env = [];
    for (let s = 0; s + W <= X.length; s += W) { let a = 0; for (let i = s; i < s + W; i++) a += X[i] * X[i]; env.push(10 * Math.log10(a / W + 1e-20)); }
    const pico = env.reduce((m, v) => Math.max(m, v), -300), vec = Math.max(2, Math.round((o.vecindad || 0.03) * SR / W)), pk = [];
    for (let i = vec; i < env.length - vec; i++) {
      let max = true; for (let j = i - vec; j <= i + vec; j++) if (env[j] > env[i]) { max = false; break; }
      if (!max || env[i] < pico - (o.rango || 50)) continue;
      pk.push(Math.round((i * W / SR - 0.1) * 1000) + ':' + Math.round((env[i] - ref) * 10) / 10);
    }
    out[nom] = pk.slice(0, o.necos || 8).join(' ');
  }
  return out;
}
