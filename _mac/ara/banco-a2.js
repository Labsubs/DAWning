/* DAWning para Mac · ARA 2, fase A2 (`claude/ara2.md`): el banco de lo nuevo
   del ayudante, sin DAWning (con Electron como node: ELECTRON_RUN_AS_NODE=1).
     banco-a2.js <motor1.node> <dawning-plugin> sondeo  AU|VST3 <ruta o ""> <uid o "">
       un plugin SIN ARA que nace con `ara: {}` (el sondeo): listo, sin ARA y sin avisos.
     banco-a2.js <motor1.node> <dawning-plugin> regiones VST3|AU <ruta o ""> <uid o ""> <voz.wav>
       un plugin ARA que nace con el sondeo y después recibe el modelo:
       1. un clip con DOS regiones (dos pases de un bucle) y el contexto con
          `mapa`/`compases`: suena la voz en los dos sitios;
       2. el mismo clip con UNA región: suena una;
       3. si el plugin estira (`ara.estira`), una región que dura el doble en la
          canción: hasta dónde suena;
       4. `ara_sel` con el clip (su ventana): sigue vivo;
       5. el archivo de ARA con el modelo de 1, en otro ayudante: suena igual.
   Salen líneas JSON y las tomas en ~/tmp/dawning-ara/a2/. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const [addon, exe, prueba, formato, ruta, uid, wav] = process.argv.slice(2);
const A = require(addon);
const SAL = path.join(os.homedir(), 'tmp', 'dawning-ara', 'a2');
fs.mkdirSync(SAL, { recursive: true });
const decir = o => console.log(JSON.stringify(o));
const dormir = ms => new Promise(r => setTimeout(r, ms));
const ok = (n, c, x) => decir({ o: 'paso', n, ok: !!c, ...(x || {}) });

function leerWav(f) {
  const d = fs.readFileSync(f);
  let fmt = 0, nc = 0, sr = 0, bits = 0, ini = 0, largo = 0;
  for (let i = 12; i + 8 <= d.length;) {
    const id = d.toString('latin1', i, i + 4), k = d.readUInt32LE(i + 4);
    if (id === 'fmt ') { fmt = d.readUInt16LE(i + 8); nc = d.readUInt16LE(i + 10); sr = d.readUInt32LE(i + 12); bits = d.readUInt16LE(i + 22); if (fmt === 0xFFFE) fmt = d.readUInt16LE(i + 32); }
    else if (id === 'data') { ini = i + 8; largo = Math.min(k, d.length - ini); break; }
    i += 8 + k + (k & 1);
  }
  const bps = bits / 8, n = Math.floor(largo / (bps * nc)), c = [];
  for (let k = 0; k < nc; k++) c.push(new Float32Array(n));
  for (let i = 0; i < n; i++) for (let k = 0; k < nc; k++) {
    const p = ini + (i * nc + k) * bps;
    c[k][i] = fmt === 3 ? d.readFloatLE(p) : bits === 16 ? d.readInt16LE(p) / 32768 : bits === 24 ? (d.readIntLE(p, 3)) / 8388608 : d.readInt32LE(p) / 2147483648;
  }
  if (nc === 1) c.push(c[0]);
  return { sr, n, c };
}
function guardarWav(f, L, R, sr) {
  const n = L.length, b = Buffer.alloc(44 + n * 8);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34);
  b.write('data', 36); b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { b.writeFloatLE(L[i], 44 + i * 8); b.writeFloatLE(R[i], 48 + i * 8); }
  fs.writeFileSync(f, b);
}

const SEG = 7, B = 512;
let SR = 48000, V = null;
const log = [];
let P = null, G = 0;
function leer() { for (const l of A.pluginLeer(P)) { let o; try { o = JSON.parse(l); } catch (e) { o = { t: 'texto', l }; } log.push(o); if (o.t === 'estado') decir({ o: 'ayudante', t: 'estado', b64: (o.b64 || '').length, ara: (o.ara || '').length, toque: o.toque }); else if (o.t !== 'ara_analisis' || o.e !== 'sigue') decir({ o: 'ayudante', ...o }); } }
async function esperar(pred, ms) {
  const t0 = Date.now();
  for (let i = log.length; Date.now() - t0 < ms; await dormir(20)) {
    leer();
    for (; i < log.length; i++) if (pred(log[i])) return log[i];
  }
  return null;
}
function lanzar(clave, modelo) {
  P = A.pluginLanzar(clave, exe, ['servir', formato, ruta || '', uid || '', String(SR), String(B)], JSON.stringify({ o: 'inicio', estado: '', titulo: 'banco ARA A2', ara: modelo }));
  G = A.pluginGen(P);
}
function orden(o) { A.pluginOrden(P, JSON.stringify(o)); }
/* De 0 a SEG s, tocando, a 120; `tr[2]` es la posición en la canción (lo que manda la A2). */
function rendir() {
  const n = Math.ceil(SEG * SR), L = new Float32Array(n), R = new Float32Array(n);
  const a = new Float32Array(B), b = new Float32Array(B), sa = new Float32Array(B), sb = new Float32Array(B), tr = new Float64Array(4);
  let malos = 0;
  for (let f = 0; f < n; f += B) {
    const k = Math.min(B, n - f);
    tr[0] = 120; tr[1] = f / SR * 2; tr[2] = f; tr[3] = 1;
    const r = A.pluginBloque(P, G, a, b, sa, sb, k, 0, tr);
    if (r !== 0) malos++;
    L.set(sa.subarray(0, k), f); R.set(sb.subarray(0, k), f);
  }
  return { L, R, malos };
}
const seco = regs => {
  const n = Math.ceil(SEG * SR), L = new Float32Array(n), R = new Float32Array(n);
  for (const g of regs) {
    const a = Math.round(g.en * SR), d = Math.round(g.desde * SR), k = Math.round(g.dur * SR);
    for (let i = 0; i < k && a + i < n; i++) if (d + i < V.n) { L[a + i] += V.c[0][d + i]; R[a + i] += V.c[1][d + i]; }
  }
  return [L, R];
};
function comparar(sal, esp) {
  const n = sal.L.length;
  let pico = 0, picoE = 0;
  for (let i = 0; i < n; i++) { pico = Math.max(pico, Math.abs(sal.L[i])); picoE = Math.max(picoE, Math.abs(esp[0][i])); }
  let mejor = 0, err = Infinity;
  for (let lag = -2048; lag <= 2048; lag++) {
    let e = 0;
    for (let i = 0; i < n; i += 7) { const j = i - lag; const x = sal.L[i] - (j >= 0 && j < n ? esp[0][j] : 0); e += x * x; }
    if (e < err) { err = e; mejor = lag; }
  }
  let dmax = 0;
  for (let i = 0; i < n; i++) { const j = i - mejor; dmax = Math.max(dmax, Math.abs(sal.L[i] - (j >= 0 && j < n ? esp[0][j] : 0)), Math.abs(sal.R[i] - (j >= 0 && j < n ? esp[1][j] : 0))); }
  return { pico: +pico.toFixed(4), picoEsperado: +picoE.toFixed(4), desfase: mejor, difMax: +dmax.toExponential(2), malos: sal.malos };
}
/* Dónde suena: el primer y el último instante por encima de -60 dB (en s). */
function tramo(s) {
  let a = -1, z = -1;
  for (let i = 0; i < s.L.length; i++) if (Math.abs(s.L[i]) > 1e-3) { if (a < 0) a = i; z = i; }
  return { desde: +(a / SR).toFixed(3), hasta: +(z / SR).toFixed(3) };
}
const contexto = { mapa: [[0, 0], [2, 4], [6, 12]], compases: [[0, 4, 4], [8, 3, 4]] };   // 120 y, desde el segundo 2, 180; 4/4 y desde la negra 8, 3/4
const modelo = regs => ({
  contexto, pista: { n: 'Voz', color: 0x3366FF },
  fuentes: [{ id: 'voz-1', ruta: wav, n: 'Voz' }],
  clips: [{ id: 'c1', f: 'voz-1', n: 'Clip', color: 0xFF8800, regiones: regs }],
});

async function sondeo() {
  lanzar('banco-a2-sondeo', {});
  const listo = await esperar(o => o.t === 'listo' || o.t === 'error', 60000);
  await esperar(() => false, 500);
  const avisos = log.filter(o => /aviso/.test(o.t));
  ok('sondeo: listo sin ARA y sin avisos', listo && listo.t === 'listo' && !listo.ara && !avisos.length, { listo: listo && { n: listo.n, ara: listo.ara }, avisos });
  orden({ o: 'salir' }); A.pluginSoltar(P, G);
  await esperar(o => o.t === 'fin', 5000);
}

async function regiones() {
  V = leerWav(wav); SR = V.sr;
  const DUR = V.n / SR, D = Math.min(DUR, 2);
  decir({ o: 'voz', sr: SR, s: +DUR.toFixed(3), D });
  const resumen = {};
  lanzar('banco-a2-1', {});
  const listo = await esperar(o => o.t === 'listo' || o.t === 'error', 60000);
  if (!listo || listo.t !== 'listo' || !listo.ara) { decir({ o: 'fin', e: 'no está listo con ARA', listo }); process.exit(1); }
  resumen.ara = listo.ara;
  ok('sondeo: listo con ARA', listo.ara_papeles === 7, { estira: listo.ara.estira });
  // 1. dos pases
  const R1 = [{ desde: 0, dur: D, en: 1 }, { desde: 0, dur: D, en: 1 + D + 0.5 }];
  orden({ o: 'ara', ...modelo(R1) });
  const r1 = await esperar(o => o.t === 'ara', 20000);
  ok('dos regiones de un clip', r1 && r1.clips === 1 && r1.suenan === 2, { r: r1 });
  await esperar(o => o.t === 'ara_analisis' && o.e === 'acaba', 15000);
  const s1 = rendir(); leer();
  resumen.dos = comparar(s1, seco(R1)); decir({ o: 'medida', que: 'dos pases', ...resumen.dos });
  guardarWav(path.join(SAL, `${formato}-dos.wav`), s1.L, s1.R, SR);
  const n0 = log.length;
  orden({ o: 'estado' });
  const est = await esperar(o => o.t === 'estado', 20000);
  // 2. una
  orden({ o: 'ara', ...modelo([R1[0]]) });
  const r2 = await esperar(o => o.t === 'ara', 20000);
  ok('una región', r2 && r2.clips === 1 && r2.suenan === 1, { r: r2 });
  const s2 = rendir(); leer();
  resumen.una = comparar(s2, seco([R1[0]])); decir({ o: 'medida', que: 'un pase', ...resumen.una });
  // 3. estirada
  if (listo.ara.estira) {
    orden({ o: 'ara', ...modelo([{ desde: 0, dur: D, en: 1, durRep: 2 * D }]) });
    const r3 = await esperar(o => o.t === 'ara', 20000);
    await esperar(() => false, 1500);
    const s3 = rendir(); leer();
    resumen.estirada = { r: r3, suena: tramo(s3), sinEstirar: tramo(s2), esperado: { desde: 1, hasta: +(1 + 2 * D).toFixed(3) } };
    decir({ o: 'medida', que: 'estirada', ...resumen.estirada });
    guardarWav(path.join(SAL, `${formato}-estirada.wav`), s3.L, s3.R, SR);
  } else {
    orden({ o: 'ara', ...modelo([{ desde: 0, dur: D, en: 1, durRep: 2 * D }]) });
    const r3 = await esperar(o => o.t === 'ara', 20000);
    resumen.estirada = { noEstira: true, avisos: log.slice(n0).filter(o => /aviso/.test(o.t)).map(o => o.e) };
    decir({ o: 'medida', que: 'estirada (no estira)', r: r3, ...resumen.estirada });
  }
  // 4. la selección
  orden({ o: 'ara_sel', clips: ['c1'] });
  await esperar(() => false, 800);
  ok('ara_sel: sigue vivo', !log.some(o => o.t === 'fin'));
  resumen.avisos = log.filter(o => /aviso/.test(o.t)).map(o => o.e);
  orden({ o: 'salir' }); A.pluginSoltar(P, G);
  await esperar(o => o.t === 'fin', 5000);
  // 5. el archivo con el modelo de 1, en otro ayudante
  log.length = 0;
  lanzar('banco-a2-2', { ...modelo(R1), archivo: est ? est.ara : '' });
  const listo2 = await esperar(o => o.t === 'listo' || o.t === 'error', 60000);
  const s5 = rendir(); leer();
  let d = 0; for (let i = 0; i < s5.L.length; i++) d = Math.max(d, Math.abs(s5.L[i] - s1.L[i]), Math.abs(s5.R[i] - s1.R[i]));
  resumen.restaurado = { archivo: est && est.ara ? Buffer.from(est.ara, 'base64').length : 0, difConElDeAntes: +d.toExponential(2), avisos: log.filter(o => /aviso/.test(o.t)).map(o => o.e) };
  ok('restaurado igual', listo2 && listo2.t === 'listo' && d < 1e-6, resumen.restaurado);
  orden({ o: 'salir' }); A.pluginSoltar(P, G);
  await esperar(o => o.t === 'fin', 5000);
  decir({ o: 'fin', resumen });
}

(async () => {
  if (prueba === 'sondeo') await sondeo(); else await regiones();
  process.exit(0);
})().catch(e => { decir({ o: 'fin', e: String(e && e.stack || e) }); process.exit(1); });
