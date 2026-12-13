/* DAWning para Mac · ARA 2, fase A1 (`claude/ara2.md`): el banco del ayudante
   con ARA, sin DAWning. Con el addon (motor1.node) lanza el ayudante de
   plugins con un inserto ARA, le pasa bloques como el motor y comprueba:
     1. nace con un clip (la voz en 1 s) y suena donde toca;
     2. la orden `ara` lo mueve (a 2 s) y añade otro clip (en 4 s);
     3. `estado` trae el archivo de ARA, y `poner` con él (deshacer) no cambia nada;
        con VENTANA=1, su ventana (la del editor de ARA) se abre unos segundos
        (y con CAPTURA=ruta.png, una foto de la pantalla);
     4. sin clips, calla (Melodyne; RX procesa la entrada, que aquí es silencio);
     5. otro ayudante que nace con ese archivo suena igual que antes.
   Uso (con Electron como node: ELECTRON_RUN_AS_NODE=1):
     banco-a1.js <motor1.node> <dawning-plugin> VST3|AU <ruta o ""> <uid o ""> <voz.wav> [entrada]
   Con `entrada`, la pista llega también como entrada del inserto (como en
   DAWning): Melodyne la ignora; RX la procesa. Salen líneas JSON y, al final,
   las tomas en ~/tmp/dawning-ara/a1/. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const [addon, exe, formato, ruta, uid, wav, modo] = process.argv.slice(2);
const A = require(addon);
const ENTRADA = modo === 'entrada';
const SAL = path.join(os.homedir(), 'tmp', 'dawning-ara', 'a1');
fs.mkdirSync(SAL, { recursive: true });
const decir = o => console.log(JSON.stringify(o));
const dormir = ms => new Promise(r => setTimeout(r, ms));

/* ---- el WAV de la voz (PCM 16/24/32, float 32) ---- */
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

const V = leerWav(wav), SR = V.sr, B = 512, DUR = V.n / SR;
decir({ o: 'voz', sr: SR, n: V.n, s: +DUR.toFixed(3) });
const pistaSeca = clips => {     // lo que DAWning mandaría al inserto: los clips sonando en la pista
  const n = Math.ceil(7 * SR), L = new Float32Array(n), R = new Float32Array(n);
  for (const c of clips) {
    const a = Math.round(c.en * SR), d = Math.round(c.desde * SR), k = Math.round(c.dur * SR);
    for (let i = 0; i < k && a + i < n; i++) if (d + i < V.n) { L[a + i] += V.c[0][d + i]; R[a + i] += V.c[1][d + i]; }
  }
  return [L, R];
};

/* ---- el ayudante ---- */
const log = [];
let P = null, G = 0;
function leer() { for (const l of A.pluginLeer(P)) { let o; try { o = JSON.parse(l); } catch (e) { o = { t: 'texto', l }; } log.push(o); if (o.t !== 'estado') decir({ o: 'ayudante', ...o }); else decir({ o: 'ayudante', t: 'estado', b64: (o.b64 || '').length, ara: (o.ara || '').length, toque: o.toque }); } }
async function esperar(pred, ms) {
  const t0 = Date.now();
  for (let i = log.length; Date.now() - t0 < ms; await dormir(20)) {
    leer();
    for (; i < log.length; i++) if (pred(log[i])) return log[i];
  }
  return null;
}
function lanzar(clave, modelo) {
  P = A.pluginLanzar(clave, exe, ['servir', formato, ruta || '', uid || '', String(SR), String(B)], JSON.stringify({ o: 'inicio', estado: '', titulo: 'banco ARA', ara: modelo }));
  G = A.pluginGen(P);
}
function orden(o) { A.pluginOrden(P, JSON.stringify(o)); }
/* De 0 a 7 s, tocando, a 120. Devuelve [L, R]. */
function rendir(entrada) {
  const n = Math.ceil(7 * SR), L = new Float32Array(n), R = new Float32Array(n);
  const a = new Float32Array(B), b = new Float32Array(B), sa = new Float32Array(B), sb = new Float32Array(B), tr = new Float64Array(4);
  let malos = 0;
  const t0 = Date.now();
  for (let f = 0; f < n; f += B) {
    const k = Math.min(B, n - f);
    a.fill(0); b.fill(0);
    if (entrada) { a.set(entrada[0].subarray(f, f + k)); b.set(entrada[1].subarray(f, f + k)); }
    tr[0] = 120; tr[1] = f / SR * 2; tr[2] = f; tr[3] = 1;
    const r = A.pluginBloque(P, G, a, b, sa, sb, k, 0, tr);
    if (r !== 0) malos++;
    L.set(sa.subarray(0, k), f); R.set(sb.subarray(0, k), f);
  }
  return { L, R, malos, ms: Date.now() - t0 };
}
/* Cuánto se parece la salida a lo esperado: el mejor desfase (±2048) y la diferencia máxima con él. */
function comparar(sal, esp) {
  const n = sal.L.length;
  let pico = 0, rms = 0, picoE = 0;
  for (let i = 0; i < n; i++) { pico = Math.max(pico, Math.abs(sal.L[i])); rms += sal.L[i] * sal.L[i]; picoE = Math.max(picoE, Math.abs(esp[0][i])); }
  rms = Math.sqrt(rms / n);
  let mejor = 0, err = Infinity;
  for (let lag = -2048; lag <= 2048; lag += 1) {
    let e = 0;
    for (let i = 0; i < n; i += 7) { const j = i - lag; const x = sal.L[i] - (j >= 0 && j < n ? esp[0][j] : 0); e += x * x; }
    if (e < err) { err = e; mejor = lag; }
  }
  let dmax = 0;
  for (let i = 0; i < n; i++) { const j = i - mejor; dmax = Math.max(dmax, Math.abs(sal.L[i] - (j >= 0 && j < n ? esp[0][j] : 0)), Math.abs(sal.R[i] - (j >= 0 && j < n ? esp[1][j] : 0))); }
  return { pico: +pico.toFixed(4), picoEsperado: +picoE.toFixed(4), rms: +rms.toFixed(5), desfase: mejor, difMax: +dmax.toExponential(2), malos: sal.malos, ms: sal.ms };
}
const modelo = clips => ({
  contexto: { tempo: 120, num: 4, den: 4 }, pista: { n: 'Voz', color: 0x3366FF },
  fuentes: clips.length ? [{ id: 'voz-1', ruta: wav, n: 'Voz' }] : [],
  clips: clips.map(c => ({ id: c.id, f: 'voz-1', desde: c.desde, dur: c.dur, en: c.en, n: c.id, color: 0xFF8800 })),
});
const ok = (n, c) => decir({ o: 'paso', n, ok: !!c });

(async () => {
  const resumen = {};
  const C1 = { id: 'c1', desde: 0, dur: DUR, en: 1 }, C1b = { ...C1, en: 2 }, C2 = { id: 'c2', desde: 0.5, dur: Math.min(1, DUR - 0.5), en: 4 };
  // 1. nace con un clip
  lanzar('banco-ara-1', modelo([C1]));
  const listo = await esperar(o => o.t === 'listo' || o.t === 'error', 60000);
  if (!listo || listo.t !== 'listo') { decir({ o: 'fin', e: 'no está listo', listo }); process.exit(1); }
  resumen.ara = listo.ara; resumen.licencia = listo.ara_lic; resumen.papeles = listo.ara_papeles;
  ok('listo con ARA', listo.ara && listo.ara_papeles === 7);
  let esp = pistaSeca([C1]);
  let s1 = rendir(ENTRADA ? esp : null); leer();
  resumen.uno = comparar(s1, esp); decir({ o: 'medida', que: 'un clip en 1 s', ...resumen.uno });
  guardarWav(path.join(SAL, `${formato}-1.wav`), s1.L, s1.R, SR);
  // 2. moverlo y añadir otro
  orden({ o: 'ara', ...modelo([C1b, C2]) });
  const r2 = await esperar(o => o.t === 'ara', 20000);
  resumen.orden = r2 && { ms: +r2.ms.toFixed(1), clips: r2.clips, suenan: r2.suenan };
  ok('orden ara: dos clips', r2 && r2.clips === 2 && r2.suenan === 2);
  esp = pistaSeca([C1b, C2]);
  const s2 = rendir(ENTRADA ? esp : null); leer();
  resumen.dos = comparar(s2, esp); decir({ o: 'medida', que: 'en 2 s y en 4 s', ...resumen.dos });
  guardarWav(path.join(SAL, `${formato}-2.wav`), s2.L, s2.R, SR);
  // 3. el estado, con el archivo de ARA
  orden({ o: 'estado' });
  const est = await esperar(o => o.t === 'estado', 20000);
  resumen.archivo = est && est.ara ? Buffer.from(est.ara, 'base64').length : 0;
  ok('estado con archivo de ARA', resumen.archivo > 12);
  if (est) {
    const n0 = log.length;
    orden({ o: 'poner', b64: est.b64, ara: est.ara });
    await esperar(() => false, 1500);
    resumen.avisosPoner = log.slice(n0).filter(o => /aviso/.test(o.t)).map(o => o.e);
    const s3 = rendir(ENTRADA ? esp : null); leer();
    let d = 0; for (let i = 0; i < s3.L.length; i++) d = Math.max(d, Math.abs(s3.L[i] - s2.L[i]), Math.abs(s3.R[i] - s2.R[i]));
    resumen.poner = { difConElDeAntes: +d.toExponential(2) };
    ok('poner con el archivo: suena igual', resumen.avisosPoner.length === 0 && d < 1e-6);
  }
  if (process.env.VENTANA) {
    orden({ o: 'ventana', v: true, titulo: 'banco ARA · ' + formato });
    const v = await esperar(o => o.t === 'ventana' && (o.v === false || o.tam), 15000);
    resumen.ventana = v;
    ok('ventana abierta', v && v.v);
    await esperar(() => false, 3000);
    if (process.env.CAPTURA) { try { require('child_process').execFileSync('/usr/sbin/screencapture', ['-x', process.env.CAPTURA]); } catch (e) { decir({ o: 'captura', e: String(e) }); } }
    await esperar(() => false, 1000);
    orden({ o: 'ventana', v: false });
    await esperar(o => o.t === 'ventana' && o.v === false, 5000);
  }
  // 4. sin clips
  orden({ o: 'ara', ...modelo([]) });
  const r4 = await esperar(o => o.t === 'ara' && o.clips === 0, 20000);
  ok('orden ara: sin clips', r4 && r4.fuentes === 0);
  const s4 = rendir(null); leer();
  resumen.vacio = comparar(s4, pistaSeca([])); decir({ o: 'medida', que: 'sin clips', ...resumen.vacio });
  orden({ o: 'salir' }); A.pluginSoltar(P, G);
  await esperar(o => o.t === 'fin', 5000);
  // 5. otro ayudante, con el archivo
  log.length = 0;
  lanzar('banco-ara-2', { ...modelo([C1b, C2]), archivo: est ? est.ara : '' });
  const listo2 = await esperar(o => o.t === 'listo' || o.t === 'error', 60000);
  ok('listo otra vez, con el archivo', listo2 && listo2.t === 'listo');
  resumen.avisosRestaurar = log.filter(o => /aviso/.test(o.t)).map(o => o.e);
  const s5 = rendir(ENTRADA ? esp : null); leer();
  let d = 0; for (let i = 0; i < s5.L.length; i++) d = Math.max(d, Math.abs(s5.L[i] - s2.L[i]), Math.abs(s5.R[i] - s2.R[i]));
  resumen.restaurado = { ...comparar(s5, esp), difConElDeAntes: +d.toExponential(2) };
  decir({ o: 'medida', que: 'restaurado', ...resumen.restaurado });
  guardarWav(path.join(SAL, `${formato}-5.wav`), s5.L, s5.R, SR);
  orden({ o: 'salir' }); A.pluginSoltar(P, G);
  await esperar(o => o.t === 'fin', 5000);
  resumen.eventos = {};
  decir({ o: 'fin', resumen });
  process.exit(0);
})().catch(e => { decir({ o: 'fin', e: String(e && e.stack || e) }); process.exit(1); });
