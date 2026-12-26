/* ============================ DUSKING · LA MEDIDA ============================
   La sonoridad de un tema entero —o de la referencia— sin escucharlo: la
   integrada y el rango de la BS.1770, el pico real, el espectro medio y la
   curva de sonoridad segundo a segundo. La hace un Worker, a trozos, que un
   disco de una hora no puede parar la página.

   SE MIDE LO QUE SE VA A PUBLICAR: el tema con su ganancia, sus fundidos, sus
   efectos, su nivel y los efectos del máster, él solo. Sin ningún efecto por
   medio eso es el archivo con unas multiplicaciones, y sale solo en un momento;
   con ellos hay que renderizarlo, y se pide.

   LA FIRMA dice con qué se midió: si cambia algo que suene, lo medido ya no
   vale y se ve atenuado. Lo ya medido se recuerda por su firma mientras la
   ventana está abierta: deshacer, o apagar y encender un efecto para comparar,
   no cuesta otra medida.

   Lo que se guarda con el disco va en `t.dusk.med`: unas décimas de precisión
   en un par de kB. El histograma de los tramos de 400 ms está ahí para que la
   sonoridad del disco entero salga de verdad y no de una media de medias. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { MEDIDA: { get: () => MEDIDA, enumerable: true, configurable: true } });

const POR_OCTAVA = 12, K0 = -68, K1 = 52;            // de 20 Hz a 20 kHz, en doceavos de octava
const FRECS = Float64Array.from({ length: K1 - K0 + 1 }, (_, i) => 1000 * Math.pow(2, (K0 + i) / POR_OCTAVA));
/* La potencia de un seno a fondo de escala cae entera en su banda y se lee
   0 dB: 4 por ser media amplitud a cada lado, entre la media del cuadrado de la
   ventana de Blackman, que es la del analizador del navegador. */
const SENO = 4 / 0.3046;
/* Muestras por fase del que busca el pico real: el doble y el doble que en
   LoudIX. Es recto hasta 20 kHz, y ahí están los picos de lo muy limitado. */
const FINO = 48;

/* Reparte las casillas de una FFT entre las bandas. `pot`, la potencia de cada
   casilla. Una casilla que cae entre dos bandas se parte: en los graves hay
   menos casillas que bandas. */
function reparte(pot, df, frecs, porOct, sale, suma) {
  const n = pot.length, r = Math.pow(2, 1 / (2 * porOct)); let a = 0;
  for (let j = 0; j < n; j++) { suma[j] = a; a += pot[j]; } suma[n] = a;
  const en = f => { const x = f / df + 0.5; if (x >= n) return a; const j = Math.floor(x); return suma[j] + (x - j) * pot[j]; };
  for (let i = 0; i < frecs.length; i++) sale[i] = en(frecs[i] * r) - en(frecs[i] / r);
  return sale;
}

/* ---- el Worker ----
   `empieza` {sr, n}, `datos` {L, R} las veces que haga falta y `acaba`. */
function obrero() {
  let S = null;
  const pesos = L => {                             // el sinc de Kaiser del medidor de sonoridad (LOUDIX)
    const T = FINO, i0 = x => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; } return s; };
    const N = T * L + 1, c = T / 2 * L, b = i0(6), h = [], fs = [];
    for (let n = 0; n < N; n++) { const x = (n - c) / L, r = 2 * n / (N - 1) - 1; h.push((x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1) * i0(6 * Math.sqrt(Math.max(0, 1 - r * r))) / b); }
    for (let p = 1; p < L; p++) fs.push(Float64Array.from({ length: T }, (_, k) => h[p + L * k]));
    return fs;
  };
  const empieza = (sr, n) => {
    const N = sr > 50000 ? 32768 : 16384, nv = n > N ? Math.min(400, Math.floor((n - N) / (N / 2)) + 1) : 1;
    const fases = pesos(sr >= 176400 ? 1 : sr >= 88200 ? 2 : 4);
    S = { sr, k: lufsCoefs(sr), z: new Float64Array(8), nb: Math.round(sr / 10), c: 0, acc: 0, es: [], tp: 0, fases,
      /* Lo más que puede salir el interpolador por encima de sus muestras: por
         debajo de eso, un trozo no puede dar el pico y no se interpola. */
      G: Math.max(1, ...fases.map(f => f.reduce((s, x) => s + Math.abs(x), 0))), cola: [new Float32Array(FINO), new Float32Array(FINO)],
      N, hop: nv > 1 ? (n - N) / (nv - 1) : N, v: 0, ido: 0, re: new Float64Array(N), im: new Float64Array(N), pot: new Float64Array(N / 2), nPot: 0,
      vent: Float64Array.from({ length: N }, (_, i) => 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N)), qL: new Float32Array(0), qR: new Float32Array(0) };
  };
  const pico = (x, cola) => {
    const n = x.length, Q = FINO, d = new Float32Array(n + Q), T = 64; d.set(cola); d.set(x, Q);
    for (let a = Q; a < d.length; a += T) {
      const b = Math.min(d.length, a + T); let m = 0;
      for (let i = a - Q + 1; i < b; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > m) m = v; }
      if (m * S.G <= S.tp) continue;
      for (let i = a; i < b; i++) {
        const v = d[i] < 0 ? -d[i] : d[i]; if (v > S.tp) S.tp = v;
        for (const f of S.fases) { let y = 0; for (let q = 0; q < Q; q++) y += f[q] * d[i - q]; if (y < 0) y = -y; if (y > S.tp) S.tp = y; }
      }
    }
    return d.slice(d.length - Q);
  };
  const espectro = (L, R) => {
    const junta = (a, b) => { const z = new Float32Array(a.length + b.length); z.set(a); z.set(b, a.length); return z; };
    S.qL = junta(S.qL, L); S.qR = junta(S.qR, R);
    for (;;) {
      const a = Math.round(S.v * S.hop) - S.ido; if (a + S.N > S.qL.length) break;
      let e = 0;
      for (let i = 0; i < S.N; i++) { const l = S.qL[a + i], r = S.qR[a + i]; e += l * l + r * r; S.re[i] = l * S.vent[i]; S.im[i] = r * S.vent[i]; }
      S.v++;
      if (e / S.N < 1e-7) continue;                // un silencio no baja la media
      fft(S.re, S.im, false); S.nPot++;
      for (let k = 1; k < S.N / 2; k++) { const j = S.N - k; S.pot[k] += (S.re[k] * S.re[k] + S.im[k] * S.im[k] + S.re[j] * S.re[j] + S.im[j] * S.im[j]) / 4; }
    }
    const t = Math.max(0, Math.min(S.qL.length, Math.round(S.v * S.hop) - S.ido));
    S.qL = S.qL.slice(t); S.qR = S.qR.slice(t); S.ido += t;
  };
  const come = (L, R) => {
    const k = S.k, z = S.z;
    for (let i = 0; i < L.length; i++) {
      for (let c = 0; c < 8; c += 4) {
        const x = c ? R[i] : L[i], y1 = k[0] * x + z[c]; z[c] = k[1] * x - k[3] * y1 + z[c + 1]; z[c + 1] = k[2] * x - k[4] * y1;
        const y2 = k[5] * y1 + z[c + 2]; z[c + 2] = k[6] * y1 - k[8] * y2 + z[c + 3]; z[c + 3] = k[7] * y1 - k[9] * y2; S.acc += y2 * y2;
      }
      if (++S.c === S.nb) { S.es.push(S.acc / S.nb); S.acc = 0; S.c = 0; }
    }
    S.cola = [pico(L, S.cola[0]), L === R ? S.cola[1] : pico(R, S.cola[1])];
    espectro(L, R);
  };
  onmessage = e => {
    const d = e.data;
    if (d.t === 'empieza') { empieza(d.sr, d.n); return; }
    if (d.t === 'datos') { come(d.L, d.R || d.L); postMessage({ t: 'mas' }); return; }
    /* Lo que quede de un tramo cuenta si llega a la mitad. */
    if (S.c > S.nb / 2) S.es.push(S.acc / S.c);
    const q = S.nPot ? reparte(S.pot.map(x => x * SENO / S.N / S.N / S.nPot), S.sr / S.N, FRECS, POR_OCTAVA, new Float64Array(FRECS.length), new Float64Array(S.N / 2 + 1)) : null;
    postMessage({ t: 'hecho', es: S.es, tp: S.tp, esp: q });
  };
}
/* Una medida por Worker, y se cierra al acabar. `dar` pide trozos uno a uno,
   que no se amontonen, y espera a que el anterior esté masticado. */
function medidor(sr, n) {
  const w = obreroDeTexto('const SENO=' + SENO + ',FINO=' + FINO + ',POR_OCTAVA=' + POR_OCTAVA + ',FRECS=Float64Array.from(' + JSON.stringify([...FRECS]) + ');\n'
    + [lufsCoefs, fft, reparte].join('\n') + '\n(' + obrero + ')();');
  let si, no;
  const espera = () => new Promise((a, b) => { si = a; no = b; });
  w.onmessage = e => si(e.data); w.onerror = e => { e.preventDefault?.(); no(new Error(e.message || 'Worker')); };
  w.postMessage({ t: 'empieza', sr, n });
  return {
    dar(L, R) { const p = espera(); w.postMessage({ t: 'datos', L, R }, R ? [L.buffer, R.buffer] : [L.buffer]); return p; },
    async fin() { const p = espera(); w.postMessage({ t: 'acaba' }); try { return resumen(await p); } finally { w.terminate(); } },
    cerrar() { w.terminate(); }
  };
}
const lufs = e => e > 0 ? -0.691 + 10 * Math.log10(e) : -Infinity;
const dec = (x, d) => x == null || !isFinite(x) ? null : +x.toFixed(d);
const PASO_H = 0.1;                                  // el histograma, en décimas de dB
function resumen(r) {
  const q = new LufsMedidor(true); let st = -Infinity; const h = new Map(), cu = [];
  q.calcular = () => {};                             // de una vez al final, y no en cada tramo
  r.es.forEach((e, i) => {
    q.bloque(e, 0, true);
    if (i >= 29 && q.s > st) st = q.s;
    if (i >= 3 && q.m > -70) { const j = Math.floor((q.m + 70) / PASO_H); h.set(j, (h.get(j) || 0) + 1); }
  });
  delete q.calcular; q.calcular();
  for (let i = 0; i < r.es.length; i += 10) { const z = r.es.slice(i, i + 10); cu.push(dec(Math.max(-70, lufs(z.reduce((a, b) => a + b, 0) / z.length)), 1)); }
  const ks = [...h.keys()], a = ks.length ? Math.min(...ks) : 0, b = ks.length ? Math.max(...ks) : -1;
  return { i: dec(q.i, 2), tp: dec(r.tp > 0 ? 20 * Math.log10(r.tp) : null, 2), st: dec(st, 1), lra: dec(q.lra, 1), seg: r.es.length / 10,
    h: { a, c: Array.from({ length: b - a + 1 }, (_, i) => h.get(a + i) || 0) }, cu,
    esp: r.esp ? Array.from(r.esp, x => dec(x > 1e-12 ? 10 * Math.log10(x) : -120, 1)) : null };
}

/* ---- de dónde salen las muestras ---- */
const TROZO = 1 << 19;
/* Las tramas [a, b) de un audio, esté en memoria o en el disco. */
async function tramas(buf, a, b) {
  if (buf.disco) { const ch = await clipDiscoLeer(buf.disco, a, b); return [ch[0], ch[1] || null]; }
  return [buf.getChannelData(0).slice(a, b), buf.numberOfChannels > 1 ? buf.getChannelData(1).slice(a, b) : null];
}
const largo = buf => buf.disco ? buf.disco.len : buf.length;
/* El archivo entre `a` y `b` segundos, con sus fundidos. `sigue()` falso, lo deja. */
async function delArchivo(buf, a, b, c, prog, sigue) {
  const sr = buf.disco ? buf.disco.sr : buf.sampleRate, i0 = Math.round(a * sr), i1 = Math.min(largo(buf), Math.round(b * sr)), n = Math.max(0, i1 - i0);
  if (!n) return null;
  const m = medidor(sr, n), nE = c && c.fin > 0 ? c.fin * sr : 0, nS = c && c.fout > 0 ? c.fout * sr : 0;
  try {
    for (let x = 0; x < n; x += TROZO) {
      if (sigue && !sigue()) { m.cerrar(); return null; }
      const z = Math.min(n, x + TROZO), [L, R] = await tramas(buf, i0 + x, i0 + z);
      const pon = (d, h, k) => { L[d] *= k; if (R) R[d] *= k; };
      for (let i = x; i < Math.min(z, nE); i++) pon(i - x, 0, curvaFundido(c.curvaE | 0, i / nE));
      for (let i = Math.max(x, Math.ceil(n - nS)); i < z; i++) pon(i - x, 0, curvaFundido(c.curvaS | 0, (n - i) / nS));
      await m.dar(L, R); if (prog) prog(z / n);
    }
    return await m.fin();
  } catch (e) { m.cerrar(); throw e; }
}
/* Lo mismo con todo subido o bajado `d` dB: los niveles no obligan a releer. */
function corrida(r, d) {
  if (!r || Math.abs(d) < 1e-6) return r;
  const q = (x, n) => x == null ? null : dec(x + d, n), k = Math.round(d / PASO_H);
  return Object.assign({}, r, { i: q(r.i, 2), tp: q(r.tp, 2), st: q(r.st, 1), h: { a: r.h.a + k, c: r.h.c }, cu: r.cu.map(x => x <= -70 ? x : dec(Math.max(-70, x + d), 1)), esp: r.esp && r.esp.map(x => q(x, 1)) });
}

/* ---- las firmas ---- */
const NO = new Set(['id', 'pre', 'ab', 'plegado', 'color']);
const LARGAS = new Map();
/* El estado de un plugin son cientos de kB: se resume una vez, no cada vez. */
function corta(s) { let h = LARGAS.get(s); if (!h) { h = resume(s); if (LARGAS.size > 80) LARGAS.clear(); LARGAS.set(s, h); } return h; }
function resume(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const cosas = (k, v) => k[0] === '_' || NO.has(k) ? undefined : typeof v === 'string' && v.length > 1500 ? corta(v) : v;
/* Los que cambian el sonido: encendidos y que no sean analizadores. */
const activos = (c, auto) => (c || []).filter(d => (d.on !== false || (auto && (auto[autoClave(d, '_on')] || []).length)) && !(DEVICES[d.type] && DEVICES[d.type].fam === 'ana'));
const clip = t => t.clips[0];
/* Lo leído del archivo, sin los niveles. */
const firmaCruda = t => { const c = clip(t), r = x => +(+x || 0).toFixed(4); return [c.bufId, r(c.offset), r(c.len), r(c.fin), r(c.fout), c.fin ? c.curvaE | 0 : 0, c.fout ? c.curvaS | 0 : 0].join(','); };
function firma(p, t) {
  const c = clip(t), a = activos(t.chain, t.auto), m = activos(p.master.chain, p.master.auto), n = x => +(+x || 0).toFixed(3), au = DISCO.hayAuto(p) ? DISCO.autoFirma(p, t) : '';
  return resume(firmaCruda(t) + '|' + (a.length || m.length || au ? [n(c.gain), n(t.vol), n(p.master.vol), JSON.stringify([a, m], cosas), ...(au ? [au] : [])].join('|') : n((c.gain || 0) + (t.vol || 0) + (p.master.vol || 0))));
}

const HECHAS = new Map(), CRUDAS = new Map();         // firma → medida, de esta ventana
const guarda = (M, k, r) => { M.delete(k); M.set(k, r); if (M.size > 240) M.delete(M.keys().next().value); return r; };
const MEDIDA = {
  FRECS, POR_OCTAVA, SENO, FINO, reparte, firma, medidor, activos, tramas,
  conCadena: (p, t) => activos(t.chain, t.auto).length + activos(p.master.chain, p.master.auto).length > 0,
  /* La automatización cuenta como un efecto: para saber cómo queda hay que pasarla. */
  conEfectos: (p, t) => MEDIDA.conCadena(p, t) || DISCO.autoClaves(t).length + DISCO.autoClaves(p.master).length > 0,
  /* Lo medido de un tema: { r, vale }. Si lo que hay ahora ya se midió, vuelve. */
  de(p, t) {
    const f = firma(p, t), d = t.dusk; let r = d.med && d.med.f === f ? d.med : HECHAS.get(f) || null;
    if (!r && !MEDIDA.conEfectos(p, t)) { const c = CRUDAS.get(firmaCruda(t)); if (c) r = pon(f, corrida(c, (clip(t).gain || 0) + (t.vol || 0) + (p.master.vol || 0))); }
    if (r && d.med !== r) d.med = r;
    return { r: r || d.med || null, vale: !!r };
  },
  /* Sin efectos, del archivo; con ellos, un render del tema y del máster. */
  async tema(p, t, prog, sigue) {
    const c = clip(t), b = BUFFERS.get(c.bufId), f = firma(p, t); if (!b) return null;
    if (!MEDIDA.conEfectos(p, t)) {
      const k = firmaCruda(t), r = CRUDAS.get(k) || await delArchivo(b, c.offset, c.offset + c.len, Object.assign({}, c), prog, sigue);
      if (r) { guarda(CRUDAS, k, r); MEDIDA.de(p, t); }
      return r;
    }
    const r = await render(p, t, prog, sigue); if (!r) return null;
    pon(f, r); if (p === P && P.tracks.includes(t)) MEDIDA.de(p, t);
    return r;
  },
  archivo: (buf, prog, sigue) => delArchivo(buf, 0, largo(buf) / (buf.disco ? buf.disco.sr : buf.sampleRate), null, prog, sigue),
  /* El disco entero, de lo medido de cada tema: la integrada con sus dos
     puertas, el pico real mayor y el espectro medio, cada tema por lo que dura. */
  disco: p => MEDIDA.junta(p.tracks.map(t => t.dusk.med)),
  junta(ms) {
    ms = ms.filter(m => m && m.h); if (!ms.length) return null;
    const suma = desde => { let n = 0, e = 0; ms.forEach(m => m.h.c.forEach((c, i) => { const l = -70 + (m.h.a + i + 0.5) * PASO_H; if (c && l >= desde) { n += c; e += c * Math.pow(10, (l + 0.691) / 10); } })); return n ? lufs(e / n) : null; };
    const g = suma(-70), con = ms.filter(m => m.esp), seg = con.reduce((s, m) => s + m.seg, 0);
    return { i: g == null ? null : suma(g - 10), tp: Math.max(...ms.map(m => m.tp == null ? -Infinity : m.tp)), n: ms.length,
      esp: seg ? FRECS.length && Array.from(FRECS, (_, k) => 10 * Math.log10(con.reduce((s, m) => s + Math.pow(10, m.esp[k] / 10) * m.seg, 0) / seg)) : null };
  }
};
const pon = (f, r) => guarda(HECHAS, f, Object.assign({ f }, r));
/* El tema solo, desde el segundo 0, por sus efectos y los del máster. Los muy
   largos van por partes, cada una con unos segundos de antes para que los
   compresores lleguen donde estaban: una hora entera no cabe en memoria. */
const PARTE = 480, ANTES = 8;
async function render(p, t, prog, sigue) {
  const c = clip(t), sr = ctx.sampleRate, pr = DISCO.solo(p, t), dur = c.len, m = medidor(sr, Math.round(dur * sr));
  try {
    for (let a = 0; a < dur - 1e-6; a += PARTE) {
      const z = Math.min(dur, a + PARTE), a0 = Math.max(0, a - ANTES), no = () => !!(sigue && !sigue());
      const b = await renderRango(sr, a0, z, 0, null, x => prog && prog((a + x * (z - a)) / dur), no, { proyecto: pr });
      const i0 = Math.round((a - a0) * sr), i1 = Math.min(b.length, i0 + Math.round((z - a) * sr));
      for (let x = i0; x < i1; x += TROZO) { if (no()) throw new Error('cancelado'); await m.dar(...await tramas(b, x, Math.min(i1, x + TROZO))); }
    }
    return await m.fin();
  } catch (e) { m.cerrar(); if (sigue && !sigue()) return null; throw e; }
}
})(); // ── fin de los nombres propios
