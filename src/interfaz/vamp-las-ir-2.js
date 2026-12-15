(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { vampFab, vampRemuestrear, vampNivel, vampPreparar, vampCanales, vampFuente, vampIr, vampCompAB, vampTodos });
Object.defineProperties(globalThis, { VAMPI: { get: () => VAMPI, enumerable: true, configurable: true } });
const VAMPI = { fab: null, cache: new Map(), kern: null };
function vampFab(i) {
  if (!VAMPI.fab) {
    const bin = atob(VAMP_IRS_B64), u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    const d = rmpInflar(u, 0, false).d;
    const s16 = new Int16Array(d.buffer.slice(d.byteOffset, d.byteOffset + (d.length & ~1)));
    let o = 0;
    VAMPI.fab = VAMP_IRS.map(r => {
      const x = new Float32Array(r[4]);
      for (let k = 0; k < r[4]; k++) x[k] = s16[o + k] / 32767;
      o += r[4];
      return x;
    });
  }
  i = Math.max(0, Math.min(VAMP_IRS.length - 1, Math.round(+i) || 0));
  return VAMPI.fab[i];
}
/* Remuestreo síncrono: sinc enventanado con Kaiser (β = 8), 32 pasos por
   cero a cada lado y el corte en el 92 % del Nyquist más bajo. El núcleo va
   en una tabla de 1024 puntos por paso, leída con interpolación lineal.
   Medido contra la de 48 kHz: ±0,1 dB hasta 18 kHz a 44,1 y a 96 kHz. */
function vampRemuestrear(x, de, a) {
  if (de === a) return Float32Array.from(x);
  const ZC = 32, RES = 1024;
  if (!VAMPI.kern) {
    const n = ZC * RES, k = new Float64Array(n + 2), b0 = mcpI0(8);
    for (let j = 0; j <= n + 1; j++) {
      const u = j / RES, s = u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u), r = u / ZC;
      k[j] = r >= 1 ? 0 : s * mcpI0(8 * Math.sqrt(1 - r * r)) / b0;
    }
    VAMPI.kern = k;
  }
  const K = VAMPI.kern, r = a / de, n = Math.max(1, Math.round(x.length * r));
  const esc = 0.92 * Math.min(de, a) / de;          // el corte, en ciclos por muestra de entrada ×2
  const hw = ZC / esc, y = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    const t = j / r, i0 = Math.max(0, Math.ceil(t - hw)), i1 = Math.min(x.length - 1, Math.floor(t + hw));
    let s = 0;
    for (let i = i0; i <= i1; i++) {
      const u = Math.abs(t - i) * esc * RES, q = u | 0;
      if (q > ZC * RES) continue;
      s += x[i] * (K[q] + (K[q + 1] - K[q]) * (u - q));
    }
    y[j] = s * esc;
  }
  return y;
}
/* La ganancia que deja una IR igual de fuerte que las demás: la que hace que
   el ruido rosa, pesado con el filtro K de la BS.1770 (`lufsCoefs`, el de
   LoudIX), suene lo mismo a través de ella que sin ella. Con varios canales,
   la media de sus potencias: una IR de dos micros reparte lo mismo entre dos
   altavoces. De 20 Hz a 20 kHz (o al 45 % de `sr`). */
/* Lo que pesa cada bin de una FFT de N con ruido rosa por el filtro K: la
   cuenta con que `vampNivel` iguala cada IR y con que `vampCompAB` mide la
   suma de dos. Se guarda por N y frecuencia. */
const VAMP_PESOK = new Map();
function vampPesoK(N, sr) {
  const clave = N + '|' + sr;
  let r = VAMP_PESOK.get(clave);
  if (r) return r;
  const c = lufsCoefs(sr);
  const mag2 = (b, w) => {
    const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    const nr = b[0] + b[1] * c1 + b[2] * c2, ni = -b[1] * s1 - b[2] * s2;
    const dr = 1 + b[3] * c1 + b[4] * c2, di = -b[3] * s1 - b[4] * s2;
    return (nr * nr + ni * ni) / (dr * dr + di * di);
  };
  const e1 = c.slice(0, 5), e2 = c.slice(5, 10);
  const k0 = Math.max(1, Math.ceil(20 * N / sr)), k1 = Math.min(N / 2 - 1, Math.floor(Math.min(20000, 0.45 * sr) * N / sr));
  const peso = new Float64Array(k1 + 1);
  let ref = 0;
  for (let k = k0; k <= k1; k++) {
    const w = 2 * Math.PI * k / N;
    peso[k] = mag2(e1, w) * mag2(e2, w) / k;
    ref += peso[k];
  }
  r = { peso, k0, k1, ref };
  VAMP_PESOK.set(clave, r);
  while (VAMP_PESOK.size > 8) VAMP_PESOK.delete(VAMP_PESOK.keys().next().value);
  return r;
}
function vampNivel(chs, sr) {
  let N = 8192; while (N < 2 * chs[0].length) N <<= 1;
  const { peso, k0, k1, ref } = vampPesoK(N, sr);
  let pot = 0;
  chs.forEach(x => {
    const re = new Float64Array(N), im = new Float64Array(N);
    re.set(x.subarray(0, Math.min(x.length, N)));
    fft(re, im, false);
    for (let k = k0; k <= k1; k++) pot += peso[k] * (re[k] * re[k] + im[k] * im[k]);
  });
  pot /= chs.length;
  return pot > 0 ? Math.sqrt(ref / pot) : 1;
}
function vampPreparar(chs, de, sr, lar) {
  // recortar lo de delante
  let pico = 0;
  chs.forEach(x => { for (let i = 0; i < x.length; i++) { const a = x[i] < 0 ? -x[i] : x[i]; if (a > pico) pico = a; } });
  if (!(pico > 0)) return { chs: chs.map(() => new Float32Array(1)), g: 0 };
  const umbral = pico * 1e-3;
  let i0 = Infinity;
  chs.forEach(x => { for (let i = 0; i < x.length && i < i0; i++) if ((x[i] < 0 ? -x[i] : x[i]) > umbral) { i0 = i; break; } });
  i0 = Math.max(0, i0 - Math.round(0.0002 * de));
  /* Remuestreada conserva la amplitud y no la respuesta —a doble frecuencia
     son el doble de muestras—, pero da igual: el nivel se iguala después. */
  let ys = chs.map(x => vampRemuestrear(x.subarray(i0), de, sr));
  // LARGO, con su fundido de 2 ms
  const n = Math.max(1, Math.round((lar || VAMP_LAR) * sr / 1000));
  if (ys[0].length > n) {
    const nf = Math.max(1, Math.round(0.002 * sr));
    ys = ys.map(y => {
      const z = y.slice(0, n);
      for (let i = 0; i < nf && i < n; i++) z[n - nf + i] *= 0.5 * (1 + Math.cos(Math.PI * (i + 1) / nf));
      return z;
    });
  }
  const g = vampNivel(ys, sr);
  ys.forEach(y => { for (let i = 0; i < y.length; i++) y[i] *= g; });
  return { chs: ys, g };
}
/* La caché guarda los canales ya preparados; cada convolver recibe su propio
   AudioBuffer, que es barato, y así uno de un contexto fuera de línea no se
   cruza con el de en vivo. */
function vampCanales(clave, sr, lar) {
  lar = Math.max(10, Math.min(1000, Math.round(+lar || VAMP_LAR)));
  const k = (typeof clave === 'number' ? 'f' + clave : 'p' + clave) + '|' + sr + '|' + lar;
  let c = VAMPI.cache.get(k);
  if (c) { VAMPI.cache.delete(k); VAMPI.cache.set(k, c); return c; }
  if (typeof clave === 'number') c = vampPreparar([vampFab(clave)], VAMP_SR, sr, lar);
  else {
    const b = typeof BUFFERS !== 'undefined' ? clipDiscoInst(BUFFERS.get(clave), clave) : null;
    if (!b) return null;
    const chs = [];
    for (let i = 0; i < Math.min(2, b.numberOfChannels); i++) chs.push(b.getChannelData(i));
    c = vampPreparar(chs, b.sampleRate, sr, lar);
  }
  VAMPI.cache.set(k, c);
  while (VAMPI.cache.size > 48) VAMPI.cache.delete(VAMPI.cache.keys().next().value);
  return c;
}
/* La IR que suena en una ranura: la propia si la FUENTE es PROPIA y el audio
   está, y si no la de fábrica. La comparten la ficha y el visor. */
function vampFuente(irf, ir, irb) {
  const propia = Math.round(+irf) === 1 && irb && typeof BUFFERS !== 'undefined' && BUFFERS.has(String(irb));
  return propia ? String(irb) : Math.max(0, Math.min(VAMP_N_IRS - 1, Math.round(+ir) || 0));
}
function vampIr(ctx, clave, lar) {
  const c = vampCanales(clave, ctx.sampleRate, lar);
  if (!c) return null;
  const b = new AudioBuffer({ length: c.chs[0].length, numberOfChannels: c.chs.length, sampleRate: ctx.sampleRate });
  c.chs.forEach((x, i) => b.copyToChannel(x, i));
  return b;
}
/* La respuesta de una IR preparada en una FFT de N, canal a canal, hasta el
   último bin que pesa `vampPesoK`. Se guarda con la IR (las dos últimas N). */
function vampEspK(clave, sr, lar, N) {
  const c = vampCanales(clave, sr, lar);
  if (!c) return null;
  if (!c.espK) c.espK = new Map();
  let e = c.espK.get(N);
  if (e) return e;
  const { k1 } = vampPesoK(N, sr);
  e = { re: [], im: [] };
  c.chs.forEach(x => {
    const re = new Float64Array(N), im = new Float64Array(N);
    re.set(x.subarray(0, Math.min(x.length, N)));
    fft(re, im, false);
    e.re.push(Float32Array.from(re.subarray(0, k1 + 1)));
    e.im.push(Float32Array.from(im.subarray(0, k1 + 1)));
  });
  while (c.espK.size >= 2) c.espK.delete(c.espK.keys().next().value);
  c.espK.set(N, e);
  return e;
}
/* LA MEZCLA DE LAS DOS RANURAS, COMPENSADA. A/B reparte a potencia constante
   —gA² + gB² = 1—, que deja el volumen igual si las dos IR no se parecen; dos
   micros en el mismo altavoz suman casi en fase y sonarían hasta 3 dB más (la
   16 y la 19 de fábrica en el centro, 2,8). Aquí se mide, con ruido rosa por
   el filtro K —lo de `vampNivel`—, cuánto suena gA·A + gB·B, con B por el
   RETARDO B (su parte entera y la recta del DelayNode) y canal a canal (una
   IR mono suena igual en los dos), frente a gA²·A + gB²·B, lo que sonarían sin
   parecerse; y se devuelve la ganancia que quita lo de más. SÓLO HACIA
   ABAJO: con la POLARIDAD B invertida, lo que se anula se oye más bajo, que es
   lo que hace la polaridad, y subirlo sería sacar a nivel un hueco. Entre 1 y
   1/√2 (−3 dB): la suma no puede pasar del doble. En los extremos de A/B, 1. */
function vampCompAB(claveA, larA, claveB, larB, gA, gB, ret, sr) {
  if (!gA || !gB) return 1;
  const cA = vampCanales(claveA, sr, larA), cB = vampCanales(claveB, sr, larB);
  if (!cA || !cB) return 1;
  let N = 8192; const n = Math.max(cA.chs[0].length, cB.chs[0].length); while (N < 2 * n) N <<= 1;
  const eA = vampEspK(claveA, sr, larA, N), eB = vampEspK(claveB, sr, larB, N);
  if (!eA || !eB) return 1;
  const { peso, k0, k1 } = vampPesoK(N, sr);
  const d = Math.max(0, +ret || 0) * sr / 1000, D = Math.floor(d), u = d - D;
  const nA = eA.re.length, nB = eB.re.length, nO = Math.max(nA, nB);
  let pA = 0, pB = 0, pS = 0;
  for (let k = k0; k <= k1; k++) {
    const w = 2 * Math.PI * k / N, pk = peso[k];
    // e^{-jωD}·((1 − u) + u·e^{-jω})
    const lr = (1 - u) + u * Math.cos(w), li = -u * Math.sin(w), cr = Math.cos(w * D), ci = -Math.sin(w * D);
    const hr = lr * cr - li * ci, hi = lr * ci + li * cr;
    for (let c = 0; c < nO; c++) {
      const a = Math.min(c, nA - 1), b = Math.min(c, nB - 1);
      const ar = eA.re[a][k], ai = eA.im[a][k], xr = eB.re[b][k], xi = eB.im[b][k];
      const br = xr * hr - xi * hi, bi = xr * hi + xi * hr;
      const tr = gA * ar + gB * br, ti = gA * ai + gB * bi;
      pA += pk * (ar * ar + ai * ai); pB += pk * (br * br + bi * bi); pS += pk * (tr * tr + ti * ti);
    }
  }
  const sin = gA * gA * pA + gB * gB * pB;
  return pS > sin && sin > 0 ? Math.sqrt(sin / pS) : 1;
}
/* Cada Vamp del proyecto, con su pista y su nombre, como `extTodos`. */
function vampTodos() {
  const r = [];
  const ver = (t, nom) => devsDe(t, 'audio').forEach(d => { if (d.type === 'vamp') r.push({ d, t, nom }); });
  ((typeof P !== 'undefined' && P && P.tracks) || []).forEach(t => ver(t, t.name));
  ((typeof P !== 'undefined' && P && P.returns) || []).forEach(t => ver(t, t.name));
  if (typeof P !== 'undefined' && P) ver(P.master, T('Máster'));
  return r;
}
})(); // ── fin de los nombres propios
