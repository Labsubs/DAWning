/* lib de fx-espacio: un impulso suelto y análisis de colas y ecos */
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
let IMPBUF = null;
async function impulso(tipo, params, o) {
  o = o || {}; const bpm = o.bpm || 120, pul = 60 / bpm, dur = o.dur || 8;  // dur en segundos
  const nb = Math.ceil(dur / pul);
  if (!IMPBUF) { const n = Math.round(0.5 * SR); const b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
    const L = new Float32Array(n), R = new Float32Array(n); L[Math.round(0.1 * SR)] = R[Math.round(0.1 * SR)] = 0.5; b.copyToChannel(L, 0); b.copyToChannel(R, 1); IMPBUF = addBuffer(b, 'imp1'); }
  const t = newTrack('audio', 'imp', 1);
  t.clips = [{ id: uid('c'), start: 0, len: 1, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: IMPBUF, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
  const d = AYU.dev(tipo, params); t.chain = [d];
  montarX([t], bpm);
  const b = await renderRango(SR, 0, nb, 0.01, null);
  const L = b.getChannelData(0), R = b.getChannelData(1), paso = Math.round((o.paso || 0.005) * SR);
  const eL = [], eR = [];
  for (let s = 0; s + paso <= L.length; s += paso) { let a = 0, c = 0; for (let i = s; i < s + paso; i++) { a += L[i] * L[i]; c += R[i] * R[i]; } eL.push(10 * Math.log10(a / paso + 1e-20)); eR.push(10 * Math.log10(c / paso + 1e-20)); }
  const e = eL.map((x, i) => 10 * Math.log10((Math.pow(10, x / 10) + Math.pow(10, eR[i] / 10)) / 2));
  const ms = i => Math.round((i * paso / SR - 0.1) * 1000);
  // referencia: la energía del impulso seco a ese paso (0,5 de amplitud, una muestra)
  const ref = 10 * Math.log10(0.25 / paso);
  let mx = -999, imx = 0; e.forEach((v, i) => { if (v > mx) { mx = v; imx = i; } });
  // cola: último instante por encima de máx − 60
  let ult = 0; e.forEach((v, i) => { if (v > mx - 60) ult = i; });
  // ecos: máximos locales por encima de máx − 50 con 4 pasos de vecindad
  const ecos = [];
  for (let i = 2; i < e.length - 2; i++) { if (e[i] > mx - 45 && e[i] >= e[i - 1] && e[i] >= e[i + 1] && e[i] >= e[i - 2] && e[i] >= e[i + 2] && e[i] - Math.min(e[i - 2], e[i + 2]) > 6) ecos.push(ms(i) + 'ms:' + Math.round(e[i] - ref) + (Math.abs(eL[i] - eR[i]) > 6 ? (eL[i] > eR[i] ? 'L' : 'R') : '')); }
  // RT60 por integración inversa de Schroeder desde el máximo
  const en = e.map(v => Math.pow(10, v / 10)); const sch = new Array(en.length).fill(0); let acc = 0; for (let i = en.length - 1; i >= 0; i--) { acc += en[i]; sch[i] = acc; }
  const s0 = sch[imx]; let i5 = -1, i25 = -1, i35 = -1;
  for (let i = imx; i < en.length; i++) { const v = 10 * Math.log10(sch[i] / s0); if (i5 < 0 && v < -5) i5 = i; if (i25 < 0 && v < -25) i25 = i; if (i35 < 0 && v < -35) i35 = i; }
  const rt = i5 > 0 && i35 > 0 ? +((i35 - i5) * paso / SR * 2).toFixed(2) : null;
  return { maxRel: Math.round(mx - ref), picoEn: ms(imx), cola60: ms(ult), rt60: rt, ecos: ecos.slice(0, o.necos || 12).join(' ') };
}
async function mat(tipo, params, fuente, o) {
  const r = await AYU.fx(tipo, params, fuente, o || {});
  return { dL: r.difLufs, pico: r.salida.pico, corr: r.salida.estereo.corr, lmc: r.salida.estereo.ladoMenosCentro, cen: r.entrada.centroide + '→' + r.salida.centroide,
    dB: Object.values(r.difBandas).join(' ') };
}
/* movimiento: centroide y balance L/R por ventanas, con el efecto sobre un material */
async function movimiento(tipo, params, fuente, o) {
  o = o || {}; const bpm = 120, mt = AYU.material(fuente, bpm);
  const t = newTrack('audio', 'prueba', 1);
  t.clips = [{ id: uid('c'), start: 0, len: 8, off: 0, offset: 0, loop: false, loopLen: 0, mute: false, name: 'x', bufId: mt.id, warp: false, clipBpm: bpm, algo: 'gr', gain: 0, marks: [], fin: 0, fout: 0,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 } }];
  t.chain = [AYU.dev(tipo, params)]; montarX([t], bpm);
  const b = await renderRango(SR, 0, 8, 0.1, null);
  const L = b.getChannelData(0), R = b.getChannelData(1), W = Math.round((o.ventana || 0.125) * SR);
  const cen = [], bal = [];
  for (let s = 0; s + 4096 <= L.length && s < 4 * SR; s += W) {
    const N = 4096, re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (L[s + i] + R[s + i]) / 2 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    // DFT por FFT radix 2
    for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let q = re[i]; re[i] = re[j]; re[j] = q; } }
    for (let len = 2; len <= N; len <<= 1) { const an = -2 * Math.PI / len, wr = Math.cos(an), wi = Math.sin(an); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const a = i + j, c = a + len / 2; const vr = re[c] * cr - im[c] * ci, vi = re[c] * ci + im[c] * cr; re[c] = re[a] - vr; im[c] = im[a] - vi; re[a] += vr; im[a] += vi; const q = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = q; } } }
    let tot = 0, c = 0; for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; tot += p; c += p * k * SR / N; } cen.push(Math.round(c / (tot + 1e-30)));
    let a = 0, d = 0; for (let i = s; i < s + W; i++) { a += L[i] * L[i]; d += R[i] * R[i]; } bal.push(Math.round(10 * Math.log10((a + 1e-20) / (d + 1e-20))));
  }
  return { cen: cen.join(' '), balLR: bal.join(' ') };
}
const o = {};
o.reactor = await movimiento('flangelico', {range:0.85,color:0.75,rate:0.1,out:2.8}, 'ruido', {ventana:0.25});
o.bomb = await movimiento('flangelico', {range:0.9,color:0.8,sync:1,div:0,out:0.8}, 'ruido', {ventana:0.25});
o.fase70 = await movimiento('desphas', {stages:0,sweep:0.45,res:0.3,rate:0.4,amt:0.5}, 'ruido', {ventana:0.25});
o.negras = await movimiento('apan', {modo:0,lfo:1,forma:0,div:2,depth:0.7}, 'ruido', {ventana:0.0625});
o.tres = await movimiento('apan', {modo:0,lfo:1,forma:0,div:4,depth:0.8}, 'ruido', {ventana:0.0417});
return o;
