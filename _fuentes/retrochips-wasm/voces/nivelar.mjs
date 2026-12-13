/* RETROCHIPS · los presets de fábrica y su volumen.
   Cada sonido y cada kit de las nueve consolas (y los del C64 otra vez con el
   chip 8580), con sus mandos de fábrica, tocando una frase de prueba de su
   fila (bajos graves, teclas en acordes, solistas una melodía, los propios una
   nota larga, los kits un ritmo). `vol` los deja a −20 LUFS (BS.1770, puerta
   absoluta de −70) sin que el pico pase de −1 dBFS.
   Uso: node nivelar.mjs retrochips.wasm datos.json salida.json */
import fs from 'fs';
const [WASM, DAT, SAL] = process.argv.slice(2);
const D = JSON.parse(fs.readFileSync(DAT, 'utf8'));
const mod = new WebAssembly.Module(fs.readFileSync(WASM));
const SR = 48000, B = 64;
function kw() {   /* el filtro K de BS.1770 (a 48 kHz): repisa alta y paso alto */
  const a = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
             [1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621]];
  const z = a.map(() => [0, 0, 0, 0]);
  return x => { for (let i = 0; i < 2; i++) { const [b0, b1, b2, a1, a2] = a[i], s = z[i]; const y = b0 * x + b1 * s[0] + b2 * s[1] - a1 * s[2] - a2 * s[3]; s[1] = s[0]; s[0] = x; s[3] = s[2]; s[2] = y; x = y; } return x; };
}
function frase(fila, kit) {   /* [segundo, nota, dur] */
  const ev = [];
  if (kit) { for (let c = 0; c < 4; c++) for (let s = 0; s < 8; s++) { const t = c * 2 + s * 0.25; ev.push([t, 42, 0.1]); if (s % 4 === 0) ev.push([t, 36, 0.2]); if (s % 4 === 2) ev.push([t, 38, 0.2]); } return ev; }
  if (fila === 0) [36, 36, 43, 41, 36, 39, 41, 43].forEach((n, i) => ev.push([i * 0.5, n, 0.4]));
  else if (fila === 1) [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]].forEach((a, i) => a.forEach(n => ev.push([i * 1.5, n + 12, 1.3])));
  else if (fila === 2) [72, 74, 76, 79, 76, 74, 72, 67].forEach((n, i) => ev.push([i * 0.5, n, 0.45]));
  else ev.push([0, 60, 3], [3.2, 64, 1.5]);
  return ev;
}
function medir(c, s, fx3) {
  const x = new WebAssembly.Instance(mod, {}).exports;
  x.rc_init(SR); x.rc_tempo(120); x.rc_consola(c); x.rc_sonido(s);
  const C = D[c], kit = s >= 16;
  for (let k = 0; k < 4; k++) { x.rc_mando(k, kit ? 50 : C.snd[s].k[k].d); x.rc_efecto(k, k === 2 && fx3 != null ? fx3 : C.fx[k].d); }
  x.rc_sensib(0.7); x.rc_pista(2, 50);
  const ev = frase(kit ? -1 : (s >> 2), kit).flatMap(([t, n, d], i) => [[t, 'on', n, i + 1], [t + d, 'off', n, i + 1]]).sort((a, b) => a[0] - b[0]);
  const fin = Math.max(...ev.map(e => e[0])) + 1.5, NB = Math.ceil(fin * SR / B);
  const fl = kw(), fr = kw(); let k = 0, pico = 0; const bloques = [];
  let acc = 0, na = 0;
  for (let b = 0; b < NB; b++) {
    const t = b * B / SR;
    while (k < ev.length && ev[k][0] <= t) { const e = ev[k++]; if (e[1] === 'on') x.rc_on(e[2], 100, e[3]); else x.rc_off(e[3]); }
    x.rc_bloque(B);
    const L = new Float32Array(x.memory.buffer, x.rc_sal_l(), B), R = new Float32Array(x.memory.buffer, x.rc_sal_r(), B);
    for (let j = 0; j < B; j++) { const l = L[j], r = R[j]; pico = Math.max(pico, Math.abs(l), Math.abs(r)); const a = fl(l), bb = fr(r); acc += a * a + bb * bb; na++; }
    if (na >= SR * 0.4) { bloques.push(acc / na); acc = 0; na = 0; }   // bloques de 400 ms
  }
  const vivos = bloques.filter(m => -0.691 + 10 * Math.log10(m + 1e-30) > -70);
  const lufs = vivos.length ? -0.691 + 10 * Math.log10(vivos.reduce((a, b) => a + b, 0) / vivos.length) : -120;
  return { lufs, pico: 20 * Math.log10(pico + 1e-30) };
}
const out = [];
for (let c = 0; c < D.length; c++) for (let s = 0; s < 18; s++) for (const fx3 of (c === 1 ? [null, 100] : [null])) {
  const { lufs, pico } = medir(c, s, fx3);
  let vol = -20 - lufs;
  if (pico + vol > -1) vol = -1 - pico;
  vol = Math.max(-24, Math.min(24, Math.round(vol * 10) / 10));
  out.push({ c, s, fx3, vol, lufs: +lufs.toFixed(1), pico: +pico.toFixed(1) });
}
fs.writeFileSync(SAL, JSON.stringify(out));
const mal = out.filter(o => o.lufs < -60);
console.log(out.length, 'presets; sin sonido:', mal.map(o => D[o.c].n + ' ' + o.s).join(', ') || 'ninguno');
console.log('vol min/max', Math.min(...out.map(o => o.vol)), Math.max(...out.map(o => o.vol)));
