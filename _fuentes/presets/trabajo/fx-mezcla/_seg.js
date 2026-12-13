const PRESETS = [["Desesador", "eqdyn", {"on1": 0, "on2": 0, "on3": 0, "tipo4": 1, "f4": 8000, "q4": 6, "g4": -10, "th4": -50, "rat4": 20, "atk4": 0.5, "rel4": 80}, "voz"], ["Desesador suave", "eqdyn", {"on1": 0, "on2": 0, "on3": 0, "tipo4": 1, "f4": 9000, "q4": 6, "g4": -6, "th4": -48, "rat4": 10, "atk4": 0.5, "rel4": 60}, "voz"]];
// mide por tramos: eses frente a vocales
const dec = w => { const bin = atob(w.b64), n = bin.length / 2 / w.ch, b = new AudioBuffer({ length: n, numberOfChannels: w.ch, sampleRate: w.sr });
  const dv = new DataView(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) dv.setUint8(i, bin.charCodeAt(i));
  for (let c = 0; c < w.ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = dv.getInt16((i * w.ch + c) * 2, true) / 32767; } return b; };
const P = PRESETS; const out = {};
for (const [nom, tipo, p, f] of P) {
  const r = await AYU.fx(tipo, p, f, { wav: true });
  const s = dec(r.wavSeco), m = dec(r.wav);
  const tramos = { ese1: [0.36, 0.45], ese2: [1.81, 1.90], ese3: [3.81, 3.90], voc1: [1.0, 1.7], voc2: [2.5, 2.85] };
  const o = {};
  for (const [k, [a, z]] of Object.entries(tramos)) { const A = AYU.medir(s, { desde: a, hasta: z }), B = AYU.medir(m, { desde: a, hasta: z });
    o[k] = ['medgrave', 'presencia', 'brillo', 'aire'].map(b => Math.round((B.bandas[b] - A.bandas[b]) * 10) / 10).join(' '); }
  out[nom] = o;
}
return out;
