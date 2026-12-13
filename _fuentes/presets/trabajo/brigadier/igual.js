// CORTO y LARGO, muestra a muestra: una huella de cada render (FNV de los bits de las dos salidas)
// Se corre igual contra dos servidores —el Brigadier de antes y el de ahora, cada uno en su puerto (oir.mjs --puerto)— y las dos listas tienen que salir iguales.
const huella = b => { let h = 0x811c9dc5 >>> 0, pk = 0; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), u = new Uint32Array(d.buffer, d.byteOffset, d.length); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; const a = Math.abs(d[i]); if (a > pk) pk = a; } } return h.toString(16) + ' ' + pk.toFixed(6); };
const C = [
  [{}, {}],
  [{ lng: 1 }, {}],
  [{ lng: 1, sync: 1, div: 2 }, {}],
  [{ sync: 1, div: 8, fb: 6 }, { bpm: 97 }],
  [{ lazo: 1, rf: 240, rm: 10, fb: 7, mix: 10, t: 250 }, {}],
  [{ lazo: 1, rf: 3, rm: 6, fb: 6.5, mix: 4, t: 330 }, {}],
  [{ lazo: 2, fc: 1100, fq: 3, lg: 2, fb: 7 }, {}],
  [{ l1s: 0, l1r: 5.5, lam: 40, mix: 10, t: 50 }, {}],
  [{ l1s: 4, l1r: 0.25, lam: 30, fb: 10, t: 200, mix: 6 }, { dur: 6 }],
  [{ l1s: 5, l1r: 2, lam: 20, lng: 1, fb: 7, drv: 12 }, {}],
  [{ fb: 10, t: 500, drv: 24 }, {}],
  [{ lng: 1, l1s: 1, l1sy: 1, l1dv: 3, lam: 100, fb: 9 }, {}],
  [{ lng: 1, lazo: 2, fc: 300, fq: 9.5, lg: 6, fb: 8 }, {}],
];
const r = [];
for (const [p, o] of C) { const b = await pasar(p, Object.assign({ f: 0, lg: 0.4, dur: 4 }, o)); r.push(JSON.stringify(p) + ' → ' + huella(b)); }
return r;
