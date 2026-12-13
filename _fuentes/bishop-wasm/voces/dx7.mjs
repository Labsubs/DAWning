// VMEM (128 bytes) -> VCED (156 + op switch), como Cartridge::unpackProgram de Dexed (con topes).
export function unpack(b) {
  const r = new Uint8Array(156);
  const cl = (v, m) => v > m ? m : v;
  for (let op = 0; op < 6; op++) {
    const o = op * 17, d = op * 21;
    for (let i = 0; i < 11; i++) r[d + i] = cl(b[o + i] & 0x7f, 99);
    const lr = b[o + 11] & 0xf; r[d + 11] = lr & 3; r[d + 12] = (lr >> 2) & 3;
    const dr = b[o + 12] & 0x7f; r[d + 13] = dr & 7; r[d + 20] = cl(dr >> 3, 14);
    const ka = b[o + 13] & 0x1f; r[d + 14] = ka & 3; r[d + 15] = cl((ka >> 2) & 7, 7);
    r[d + 16] = cl(b[o + 14] & 0x7f, 99);
    const fm = b[o + 15] & 0x3f; r[d + 17] = fm & 1; r[d + 18] = (fm >> 1) & 0x1f;
    r[d + 19] = cl(b[o + 16] & 0x7f, 99);
  }
  for (let i = 0; i < 8; i++) r[126 + i] = cl(b[102 + i] & 0x7f, 99);
  r[134] = b[110] & 0x1f;
  const of = b[111] & 0xf; r[135] = of & 7; r[136] = of >> 3;
  r[137] = cl(b[112] & 0x7f, 99); r[138] = cl(b[113] & 0x7f, 99); r[139] = cl(b[114] & 0x7f, 99); r[140] = cl(b[115] & 0x7f, 99);
  const lw = b[116] & 0x7f; r[141] = lw & 1; r[142] = cl((lw >> 1) & 7, 5); r[143] = lw >> 4;
  r[144] = cl(b[117] & 0x7f, 48);
  for (let i = 0; i < 10; i++) r[145 + i] = b[118 + i] & 0x7f;
  r[155] = 0x3f;
  return r;
}
export function nombre(v) { return String.fromCharCode(...v.slice(145, 155)).replace(/[^\x20-\x7e]/g, ' ').trim(); }
export function banco(syx) {   // 4104 bytes: F0 43 0n 09 20 00 + 4096 + cks F7
  let i = syx.indexOf(0xf0); const out = [];
  if (i < 0) return out;
  const d = syx.subarray(i + 6, i + 6 + 4096);
  for (let k = 0; k < 32; k++) out.push(unpack(d.subarray(k * 128, k * 128 + 128)));
  return out;
}
// La voz INIT del DX7 (la de Dexed: un seno, OP1 solo).
export function initVoz() {
  const r = new Uint8Array(156);
  for (let op = 0; op < 6; op++) {
    const d = op * 21;
    r.set([99, 99, 99, 99, 99, 99, 99, 0, 39, 0, 0, 0, 0, 0, 0, 0, op === 5 ? 99 : 0, 0, 1, 0, 7], d);
  }
  r.set([99, 99, 99, 99, 50, 50, 50, 50, 0, 0, 1, 35, 0, 0, 0, 1, 0, 3, 24], 126);
  const n = 'INIT VOICE'; for (let i = 0; i < 10; i++) r[145 + i] = n.charCodeAt(i);
  r[155] = 0x3f;
  return r;
}
