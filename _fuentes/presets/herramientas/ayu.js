/* AYU · ayudas para diseñar y medir presets de DAWning desde una página cargada.
   Se inyecta en la página (window.AYU). Todo lo que suena sale por el camino
   de verdad: un proyecto con una pista, su dispositivo y renderRango. */
(() => {
  const SR = 48000;
  const db = x => x > 0 ? 20 * Math.log10(x) : -200;
  const r1 = x => Math.round(x * 10) / 10;
  /* generador de semilla fija */
  const azar = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  /* ---------------- FFT radix 2 ---------------- */
  function fftR(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
          re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  }
  const BANDAS = [['sub', 20, 60], ['grave', 60, 250], ['medgrave', 250, 800], ['medio', 800, 2500], ['presencia', 2500, 6000], ['brillo', 6000, 12000], ['aire', 12000, 20000]];
  function espectro(m, sr, a, z) {
    const N = 4096, P = new Float64Array(N / 2); let k = 0;
    const w = new Float64Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    for (let s = a; s + N <= z; s += N / 2) {
      const re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = m[s + i] * w[i];
      fftR(re, im);
      for (let i = 0; i < N / 2; i++) P[i] += re[i] * re[i] + im[i] * im[i];
      k++;
    }
    if (!k) return null;
    for (let i = 0; i < N / 2; i++) P[i] /= k * (N * N / 4) * 0.375;
    return P;
  }
  function bandas(P, sr) {
    const N = P.length * 2, o = {}; let tot = 0, cen = 0;
    BANDAS.forEach(([nm, lo, hi]) => { let s = 0; for (let i = Math.ceil(lo * N / sr); i < Math.min(P.length, hi * N / sr); i++) s += P[i]; o[nm] = r1(10 * Math.log10(s + 1e-20)); });
    for (let i = 1; i < P.length; i++) { tot += P[i]; cen += P[i] * i * sr / N; }
    return { bandas: o, centroide: Math.round(cen / Math.max(1e-30, tot)) };
  }
  /* fundamental por autocorrelación normalizada (tipo YIN simplificado) */
  function f0(m, sr, at) {
    const W = 4096, s = Math.max(0, Math.min(m.length - W * 2, Math.round(at * sr)));
    const minL = Math.floor(sr / 2000), maxL = Math.floor(sr / 25);
    const d = new Float64Array(maxL + 1);
    for (let L = minL; L <= maxL; L++) { let a = 0; for (let i = 0; i < W; i++) { const x = m[s + i] - m[s + i + L]; a += x * x; } d[L] = a; }
    let run = 0; const cm = new Float64Array(maxL + 1);
    for (let L = minL; L <= maxL; L++) { run += d[L]; cm[L] = d[L] * (L - minL + 1) / Math.max(1e-20, run); }
    let best = -1;
    for (let L = minL + 1; L < maxL; L++) if (cm[L] < 0.2 && cm[L] < cm[L - 1] && cm[L] <= cm[L + 1]) { best = L; break; }
    if (best < 0) { let mn = 1e9; for (let L = minL; L <= maxL; L++) if (cm[L] < mn) { mn = cm[L]; best = L; } if (mn > 0.5) return null; }
    const a = cm[best - 1], b = cm[best], c = cm[best + 1], den = a - 2 * b + c;
    const fr = den ? best + 0.5 * (a - c) / den : best;
    return r1(sr / fr);
  }
  function kpond(x, sr) {
    const c = lufsCoefs(sr), y = new Float64Array(x.length);
    let a1 = 0, a2 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < x.length; i++) { const v = c[0] * x[i] + c[1] * a1 + c[2] * a2 - c[3] * b1 - c[4] * b2; a2 = a1; a1 = x[i]; b2 = b1; b1 = v; y[i] = v; }
    a1 = a2 = b1 = b2 = 0;
    for (let i = 0; i < y.length; i++) { const x0 = y[i], v = c[5] * x0 + c[6] * a1 + c[7] * a2 - c[8] * b1 - c[9] * b2; a2 = a1; a1 = x0; b2 = b1; b1 = v; y[i] = v; }
    return y;
  }
  function medir(buf, o) {
    o = o || {};
    const sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = L.length;
    let pk = 0, nan = false, ss = 0, sm = 0, sd = 0, lr = 0, ll = 0, rr = 0;
    const m = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = L[i], b = R[i]; if (!(a === a) || !(b === b)) { nan = true; continue; }
      pk = Math.max(pk, Math.abs(a), Math.abs(b)); m[i] = (a + b) / 2; ss += a * a + b * b;
      const mid = (a + b) / 2, side = (a - b) / 2; sm += mid * mid; sd += side * side; lr += a * b; ll += a * a; rr += b * b; }
    /* envolvente en dB cada `paso` s */
    const paso = o.paso || 0.1, env = [];
    for (let s = 0; s + paso * sr <= n; s += Math.round(paso * sr)) { let e = 0; const z = s + Math.round(paso * sr); for (let i = s; i < z; i++) e += (L[i] * L[i] + R[i] * R[i]) / 2; env.push(Math.round(db(Math.sqrt(e / (z - s))))); }
    /* sonoridad K por bloques de 400 ms, con puerta absoluta de −70 */
    const kL = kpond(L, sr), kR = kpond(R, sr), B = Math.round(0.4 * sr), H2 = Math.round(0.1 * sr); const bl = [];
    for (let s = 0; s + B <= n; s += H2) { let e = 0; for (let i = s; i < s + B; i++) e += kL[i] * kL[i] + kR[i] * kR[i]; const l = -0.691 + 10 * Math.log10(e / B + 1e-20); bl.push(l); }
    const vivos = bl.filter(x => x > -70);
    const integr = vivos.length ? -0.691 + 10 * Math.log10(vivos.reduce((a, x) => a + Math.pow(10, (x + 0.691) / 10), 0) / vivos.length) : -200;
    const a = Math.round((o.desde || 0) * sr), z = o.hasta ? Math.round(o.hasta * sr) : n;
    const P = espectro(m, sr, a, z);
    const res = {
      pico: r1(db(pk)), rms: r1(db(Math.sqrt(ss / (2 * n)))), lufs: r1(integr), lufsMax: r1(bl.length ? Math.max(...bl) : -200),
      nan, ...(P ? bandas(P, sr) : {}),
      estereo: { corr: Math.round(100 * lr / Math.max(1e-20, Math.sqrt(ll * rr))) / 100, ladoMenosCentro: r1(10 * Math.log10((sd + 1e-20) / (sm + 1e-20))) },
      env
    };
    if (o.f0) res.f0 = o.f0.map(t => f0(m, sr, t));
    return res;
  }
  function wav(buf) {
    const n = buf.length, ch = buf.numberOfChannels, out = new Int16Array(n * ch);
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) out[i * ch + c] = Math.max(-32768, Math.min(32767, Math.round((d[i] || 0) * 32767))); }
    const u8 = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return { b64: btoa(s), sr: buf.sampleRate, ch };
  }

  /* ---------------- el proyecto de medida ---------------- */
  let base = null;
  function montar(tracks, bpm) {
    if (E.playing) stop();
    if (!base) base = { r: P.returns };
    P.returns = []; P.master.chain = []; P.master.vol = 0;
    P.tracks = tracks;
    P.tracks.forEach(t => { t.sends = []; t.mute = false; t.solo = false; t.vol = 0; t.pan = 0; });
    P.bpm = bpm || 120; P.tempo = [{ b: 0, bpm: P.bpm, curva: 0 }]; P.compases = [{ b: 0, n: 4, d: 4 }]; P.sigN = 4; P.sigD = 4;
    P.groove = { m: 'off', amt: 62, fig: 16 };
    if (typeof tempoInvalidar === 'function') tempoInvalidar();
    E.rebuild();
  }
  const dev = (tipo, pr) => { const d = newDevice(tipo); Object.assign(d.params, JSON.parse(JSON.stringify(pr || {}))); return d; };

  /* notas: [[nota, inicio en pulsos, largo en pulsos, velocidad], …] */
  async function inst(tipo, params, o) {
    o = o || {};
    const bpm = o.bpm || 120, notas = o.notas || [[48, 0, 2, 100]];
    const fin = Math.max(...notas.map(x => x[1] + x[2]));
    const t = newTrack('midi', 'prueba', 0);
    t.inst = dev(tipo, params);
    t.chain = (o.cadena || []).map(([k, pr]) => dev(k, pr));
    t.midiChain = (o.midi || []).map(([k, pr]) => dev(k, pr));
    t.clips = [{ id: uid('c'), start: 0, len: Math.ceil(fin + 1), off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'n',
      notes: notas.map(([p, s, l, v]) => ({ id: uid('n'), p, s, l, v: v == null ? 100 : v })) }];
    montar([t], bpm);
    const cola = o.cola == null ? 2 : o.cola;
    const b = await renderRango(SR, 0, Math.ceil(fin), cola, null);
    const m = medir(b, { f0: o.f0, paso: o.paso, desde: o.desde, hasta: o.hasta });
    if (o.wav) m.wav = wav(b);
    return m;
  }

  /* ---------------- material de prueba para los efectos ---------------- */
  const MAT = {};
  function material(nom, bpm) {
    const k = nom + '@' + bpm; if (MAT[k]) return MAT[k];
    const pul = 60 / bpm, dur = pul * 8, n = Math.round(dur * SR);
    const L = new Float32Array(n), R = new Float32Array(n), rnd = azar(7);
    const suma = (i, v, pan) => { if (i < 0 || i >= n) return; const p = pan || 0; L[i] += v * Math.cos((p + 1) * Math.PI / 4) * 1.414; R[i] += v * Math.sin((p + 1) * Math.PI / 4) * 1.414; };
    const bombo = (t0, g) => { const s = Math.round(t0 * SR); let ph = 0; for (let i = 0; i < 0.45 * SR; i++) { const t = i / SR, f = 45 + 110 * Math.exp(-t * 30); ph += 2 * Math.PI * f / SR; suma(s + i, g * Math.sin(ph) * Math.exp(-t * 7) * (1 - Math.exp(-t * 2000))); } };
    const caja = (t0, g) => { const s = Math.round(t0 * SR); let b1 = 0, b2 = 0, ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const t = i / SR; ph += 2 * Math.PI * 185 / SR; const no = rnd() * 2 - 1; b1 += 0.35 * (no - b1); b2 = no - b1; suma(s + i, g * (0.5 * Math.sin(ph) * Math.exp(-t * 25) + 0.6 * b2 * Math.exp(-t * 14))); } };
    const charles = (t0, g, lg) => { const s = Math.round(t0 * SR); let lp = 0; for (let i = 0; i < (lg || 0.06) * SR; i++) { const t = i / SR; const no = rnd() * 2 - 1; lp += 0.6 * (no - lp); suma(s + i, g * (no - lp) * Math.exp(-t * (lg ? 12 : 60)), 0.3); } };
    const sierra = (s0, s1, f, g, pan, det) => { let ph = 0, ph2 = 0.3, lp = 0; for (let i = s0; i < s1 && i < n; i++) { const t = (i - s0) / SR; ph = (ph + f / SR) % 1; ph2 = (ph2 + f * (1 + (det || 0)) / SR) % 1; const x = (2 * ph - 1 + 2 * ph2 - 1) / 2; lp += 0.25 * (x - lp); const e = Math.min(1, t * 200) * Math.min(1, (s1 - i) / (0.01 * SR)); suma(i, g * lp * e, pan); } };
    const nota = m => 440 * Math.pow(2, (m - 69) / 12);
    if (nom === 'bateria' || nom === 'mezcla') {
      for (let p = 0; p < 8; p++) { bombo(p * pul, 0.8); if (p % 2) caja(p * pul, 0.45); }
      for (let c = 0; c < 16; c++) charles(c * pul / 2, c % 2 ? 0.12 : 0.2, c === 7 || c === 15 ? 0.25 : 0);
      bombo(3.75 * pul, 0.5);
    }
    if (nom === 'bajo' || nom === 'mezcla') {
      const seq = [28, 28, 40, 28, 31, 31, 33, 35];
      seq.forEach((m, i) => sierra(Math.round(i * pul * SR), Math.round((i + 0.85) * pul * SR), nota(m), 0.55, 0));
    }
    if (nom === 'sinte' || nom === 'mezcla') {
      [[[60, 64, 67, 71], 0], [[57, 60, 64, 67], 4]].forEach(([ac, p0]) => ac.forEach((m, j) => sierra(Math.round(p0 * pul * SR), Math.round((p0 + 3.8) * pul * SR), nota(m), 0.12, j % 2 ? 0.4 : -0.4, 0.004)));
    }
    if (nom === 'guitarra' || nom === 'mezcla') {
      /* rasgueos con Karplus-Strong */
      const acordes = [[40, 47, 52, 56, 59, 64], [45, 52, 57, 61, 64], [43, 47, 50, 55, 59, 67], [40, 47, 52, 56, 59, 64]];
      acordes.forEach((ac, k) => ac.forEach((m, j) => {
        const f = nota(m), Lp = Math.round(SR / f), buf = new Float32Array(Lp); for (let i = 0; i < Lp; i++) buf[i] = rnd() * 2 - 1;
        const s0 = Math.round((k * 2 * pul + j * 0.012) * SR); let idx = 0;
        for (let i = 0; i < 2 * pul * SR; i++) { const a = buf[idx], b2 = buf[(idx + 1) % Lp]; const v = 0.996 * 0.5 * (a + b2); buf[idx] = v; idx = (idx + 1) % Lp; suma(s0 + i, 0.18 * a, 0.2); }
      }));
    }
    if (nom === 'voz') {
      /* una voz: pulsos glotales por tres formantes, con vibrato, sílabas y eses */
      const fr = [[730, 1090, 2440], [530, 1840, 2480], [570, 840, 2410], [300, 2200, 3000]];
      const sil = [[0, 0.9, 57, 0], [1, 0.9, 59, 1], [2, 1.8, 60, 2], [4, 0.9, 62, 3], [5, 0.9, 60, 0], [6, 1.8, 57, 1]];
      const bp = []; for (let j = 0; j < 3; j++) bp.push({ a: 0, b: 0 });
      sil.forEach(([p0, lg, m, v]) => {
        const s0 = Math.round(p0 * pul * SR), s1 = Math.round((p0 + lg) * pul * SR);
        let ph = 0; const st = fr[v].map(() => ({ y1: 0, y2: 0 }));
        for (let i = s0; i < s1 && i < n; i++) {
          const t = (i - s0) / SR, f = nota(m) * (1 + 0.012 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 2));
          ph += f / SR; let g = 0; if (ph >= 1) { ph -= 1; g = 1; }
          const ex = g - (rnd() - 0.5) * 0.02;
          let y = 0; fr[v].forEach((F, j) => { const bw = 80 + j * 40, r = Math.exp(-Math.PI * bw / SR), th = 2 * Math.PI * F / SR; const out = ex + 2 * r * Math.cos(th) * st[j].y1 - r * r * st[j].y2; st[j].y2 = st[j].y1; st[j].y1 = out; y += out * (j ? 0.5 : 1); });
          const e = Math.min(1, t * 30) * Math.min(1, (s1 - i) / (0.04 * SR));
          suma(i, 0.05 * y * e, 0);
        }
        /* una ese al final de cada sílaba */
        let hp = 0; const ss = s1 - Math.round(0.09 * SR);
        for (let i = ss; i < s1 && i < n; i++) { const no = rnd() * 2 - 1; hp += 0.15 * (no - hp); const x = no - hp; let e2 = Math.sin(Math.PI * (i - ss) / (s1 - ss)); suma(i, 0.09 * x * e2, 0); }
      });
    }
    if (nom === 'piano') {
      [[[48, 55, 64], 0], [[45, 52, 60], 2], [[41, 48, 57], 4], [[43, 50, 59], 6]].forEach(([ac, p0]) => ac.forEach(m => {
        const f = nota(m), s0 = Math.round(p0 * pul * SR);
        for (let i = 0; i < 2 * pul * SR; i++) { const t = i / SR; let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f * h * t * (1 + 0.0004 * h * h)) * Math.exp(-t * (1.2 + h * 0.6)) / h; suma(s0 + i, 0.12 * v * Math.min(1, t * 400)); }
      }));
    }
    if (nom === 'ruido') for (let i = 0; i < n; i++) { L[i] = (rnd() * 2 - 1) * 0.25; R[i] = (rnd() * 2 - 1) * 0.25; }
    if (nom === 'impulsos') for (let p = 0; p < 8; p++) { const i = Math.round(p * pul * SR); L[i] = R[i] = 0.9; }
    /* todo a un pico de −6 dBFS, para que los efectos de dinámica trabajen igual con cualquier material */
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    const g = pk ? 0.5 / pk : 1; for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
    const buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
    buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
    const id = addBuffer(buf, 'prueba-' + nom);
    return (MAT[k] = { id, dur: 8 });
  }
  async function fx(tipo, params, fuente, o) {
    o = o || {};
    const bpm = o.bpm || 120, mt = material(fuente || 'mezcla', bpm), gain = o.gain || 0;
    const pista = cad => {
      const t = newTrack('audio', 'prueba', 1);
      t.clips = [{ id: uid('c'), start: 0, len: 8, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: mt.id, warp: false, clipBpm: bpm, algo: 'gr', gain, marks: [], fin: 0, fout: 0,
        wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
      t.chain = cad; return t;
    };
    const cola = o.cola == null ? 2 : o.cola;
    montar([pista([])], bpm);
    const seco = await renderRango(SR, 0, 8, cola, null);
    const d = dev(tipo, params);
    montar([pista([d])], bpm);
    const moj = await renderRango(SR, 0, 8, cola, null);
    const a = medir(seco, { paso: o.paso || 0.25 }), b = medir(moj, { paso: o.paso || 0.25 });
    const dif = {}; Object.keys(a.bandas || {}).forEach(k => dif[k] = r1(b.bandas[k] - a.bandas[k]));
    const res = { entrada: { pico: a.pico, rms: a.rms, lufs: a.lufs, centroide: a.centroide }, salida: b, difBandas: dif, difLufs: r1(b.lufs - a.lufs) };
    if (o.wav) { res.wav = wav(moj); res.wavSeco = wav(seco); }
    return res;
  }

  /* ---------------- dispositivos MIDI ---------------- */
  /* entrada: [[nota, inicio, largo, vel], …]; devuelve las notas y una rejilla de semicorcheas */
  function midi(tipo, params, entrada, o) {
    o = o || {};
    const compases = o.compases || 2, bpm = o.bpm || 120;
    const t = newTrack('midi', 'prueba', 0);
    t.inst = newDevice(o.inst || 'fmdrums');
    const d = dev(tipo, params); t.midiChain = [d];
    montar([t], bpm);
    if (o.escala) { P.key = { root: o.escala[0], scale: o.escala[1] }; }
    const notas = (entrada || []).map(([p, s, l, v]) => ({ abs: s, p, l, v: v == null ? 100 : v }));
    const fin = compases * 4;
    const sal = (MIDIFX[tipo].fn(d, notas, 0, fin, P) || []).filter(x => x.abs >= -1e-9 && x.abs < fin).sort((a, b) => a.abs - b.abs || a.p - b.p);
    const notasPorAlt = {};
    sal.forEach(x => { (notasPorAlt[x.p] = notasPorAlt[x.p] || []).push(x); });
    const rej = {};
    Object.keys(notasPorAlt).map(Number).sort((a, b) => b - a).forEach(p => {
      const fila = new Array(fin * 4).fill('.');
      notasPorAlt[p].forEach(x => { const i = Math.round(x.abs * 4); const l = Math.max(1, Math.round(x.l * 4)); for (let j = 0; j < l && i + j < fila.length; j++) fila[i + j] = j ? '-' : (x.v >= 110 ? 'X' : x.v >= 70 ? 'x' : 'o'); });
      let s = ''; for (let i = 0; i < fila.length; i++) { if (i && i % 16 === 0) s += '|'; s += fila[i]; }
      const nom = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][p % 12] + (Math.floor(p / 12) - 1);
      rej[String(p).padStart(3, ' ') + ' ' + nom.padEnd(4)] = s;
    });
    return { n: sal.length, notas: sal.slice(0, o.max || 64).map(x => [x.p, +x.abs.toFixed(3), +x.l.toFixed(3), x.v]), rejilla: rej };
  }

  /* ---------------- moduladores ---------------- */
  function mod(tipo, params, o) {
    o = o || {};
    const bpm = o.bpm || 120, seg = o.segundos || 4, n = o.n || 64;
    const d = dev(tipo, params);
    const v = { dev: d, s: lefoSemilla(d.id), ph: 0, suav: 0 };
    if (tipo === 'peakmod' && typeof pmxOfflineReinicio === 'function') try { pmxOfflineReinicio(); } catch (e) { }
    const vals = [];
    for (let i = 0; i < n; i++) { const t = i * seg / n, beat = t * bpm / 60; vals.push(Math.round(100 * modCrudoOffline(v, d.params, beat, t, 4)) / 100); }
    return { valores: vals, cada: +(seg / n).toFixed(4) };
  }

  window.AYU = { inst, fx, midi, mod, medir, dev, material, SR };
})();
