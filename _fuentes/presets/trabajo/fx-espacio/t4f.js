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
const o = {};
const C = [['Nave7',{alg:1,size:1.15,decay:7,damp:0.35,bw:0.6,diff:0.75,mod:0.6,pre:0.05,mix:1}],['Nave6',{alg:1,size:1.15,decay:6,damp:0.4,bw:0.55,diff:0.75,mod:0.6,pre:0.05,mix:1}],
['Dub35',{alg:5,size:1.5,decay:3.5,damp:0.7,diff:0.8,mod:0.5,pre:0.02,mix:1}],['Dub4b',{alg:5,size:1.2,decay:4,damp:0.6,diff:0.8,mod:0.5,pre:0.02,mix:1}],
['Piano08',{alg:4,size:1.2,decay:2.2,damp:0.5,refl:0.5,pre:0.02,mix:0.08}]];
for (const [n,p] of C) { const a = await mat('riiiverb', p, 'mezcla'); const b = await mat('riiiverb', p, n.startsWith('Piano')?'piano':'sinte'); o[n] = [a.pico, a.dL, b.pico, b.dL]; }
return o;
