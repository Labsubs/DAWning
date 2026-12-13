/* DAWning para Mac · ARA 2, fase A2 (`claude/ara2.md`): el nodo `plugin` del
   motor (grafo.js, PluginNodo) con un plugin ARA, fuera de tiempo real (como
   al exportar), sin la app. Mira:
     1. que `ara` del inicio pasa por el motor (el modelo entero, como al
        exportar): `listo` con `ara`;
     2. que con el ancla del transporte con `s` (el segundo de la canción) el
        clip suena en su sitio de la canción aunque la trama del motor no
        empiece en 0 (antes iba la trama del motor en `tr[2]`);
     3. que con el bucle (`la`, `lb`) da la vuelta como el arreglo.
   ELECTRON_RUN_AS_NODE=1 <Electron> banco-a2-motor.js <dawning-plugin> <FORMATO:ruta | AU::uid> <voz.wav> */
'use strict';
const fs = require('fs'), path = require('path');
const { lanzarHilos } = require(path.join(__dirname, '..', 'motor', 'lanzar.js'));
const [exe, ARG, wav] = process.argv.slice(2);
const PLUGINS = { addon: path.join(__dirname, '..', 'motor', 'motor1.node'), exe };
const [F, R, U] = /^AU::/.test(ARG) ? ['AU', '', ARG.slice(4)] : [ARG.split(':')[0], ARG.split(':').slice(1).join(':'), ''];
const dormir = ms => new Promise(r => setTimeout(r, ms));
let fallos = 0;
const ok = (c, t, x) => { if (!c) fallos++; console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + JSON.stringify(x))); };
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
    c[k][i] = fmt === 3 ? d.readFloatLE(p) : bits === 16 ? d.readInt16LE(p) / 32768 : bits === 24 ? d.readIntLE(p, 3) / 8388608 : d.readInt32LE(p) / 2147483648;
  }
  if (nc === 1) c.push(c[0]);
  return { sr, n, c };
}
(async () => {
  const V = leerWav(wav), SR = +(process.env.SRM || 0) || V.sr, B = 128, D = Math.min(V.n / SR, 1), EN = 1;
  /* HILOS=n: con n hilos, como al exportar en la app; CERO=1: el inicio con el modelo sin clips (y el clip después, con la orden `ara`) */
  const HILOS = +(process.env.HILOS || 1), CERO = process.env.CERO === '1';
  const L = lanzarHilos({ N: HILOS, B, sr: SR, nin: 0, nout: 2, offline: true, plugins: PLUGINS });
  const msgs = [];
  let espera = null, fAhora = 0;
  L.puerto.on('message', m => {
    if (!m) return;
    if (m.t === 'render') { const r = espera; espera = null; r(m); }
    else if (m.t === 'tiempo') fAhora = m.f;
    else if (m.t === 'msg') msgs.push(m.d);
    else if (m.t === 'error') console.log('  error ' + JSON.stringify(m.e).slice(0, 200));
  });
  L.hilo.on('message', m => { if (m && m.log && /plugin|ARA|ara/.test(m.log)) console.log('  log ' + String(m.log).slice(0, 200)); });
  L.hilo.on('error', e => { console.log('EL HILO SE CAE: ' + (e && e.stack || e)); process.exit(1); });
  const env = m => L.puerto.postMessage(m);
  const render = b => new Promise(z => { espera = z; env({ o: 'render', bloques: b }); });
  const modelo = { contexto: { mapa: [[0, 0], [2, 4]], compases: [[0, 4, 4]] }, pista: { n: 'Voz', color: 0x3366FF },
    fuentes: [{ id: 'voz', ruta: wav, n: 'Voz' }], clips: [{ id: 'c1', f: 'voz', n: 'Clip', color: 0xFF8800, regiones: [{ desde: 0, dur: D, en: EN, durRep: D }] }] };
  env({ o: 'hola' });
  env({ o: 'lote', l: [
    { o: 'nodo', id: 3, tipo: 'plugin', opts: { clave: 'banco-a2-motor', f: F, r: R, u: U, est: '', titulo: 'banco A2 motor', ara: CERO ? Object.assign({}, modelo, { fuentes: [], clips: [] }) : modelo } },
    { o: 'con', de: 3, a: 0 }] });
  let listo = null;
  const t0 = Date.now();
  while (!listo && Date.now() - t0 < 60000) { await render(8); listo = msgs.find(m => m.t === 'listo' || m.t === 'error'); if (!listo) await dormir(50); }
  ok(listo && listo.t === 'listo' && listo.ara, '1. el plugin nace con ARA por el inicio del motor', listo && { t: listo.t, n: listo.n, ara: listo.ara });
  if (!listo || !listo.ara) { await L.hilo.terminate(); process.exit(1); }
  if (CERO) {
    /* CERO_SEG s sin clips, de segundo en segundo (tocando, como al exportar: el ancla con `s`) */
    const seg = +(process.env.CERO_SEG || 1), bps = Math.ceil(SR / B);
    if (process.env.CERO_TOCA === '1') env({ o: 'msg', id: 3, d: { t: 'tr', f: fAhora, ppq: 0, tempo: 120, on: 1, s: 0 } });
    for (let k = 0; k < seg; k++) {
      const t1 = Date.now();
      const z = await Promise.race([render(bps), new Promise(r => setTimeout(() => r('PLAZO'), 15000))]);
      if (z === 'PLAZO') { console.log('MAL sin clips: el segundo ' + (k + 1) + ' no acaba en 15 s (colgado)'); console.log('FALLAN 1'); process.exit(1); }
      console.log('  sin clips: el segundo ' + (k + 1) + ' en ' + (Date.now() - t1) + ' ms');
    }
    env({ o: 'msg', id: 3, d: Object.assign({ o: 'ara' }, modelo) });
  }
  // que acabe de leer la fuente (el `ara` de la respuesta: suenan 1)
  await render(32); await dormir(800); await render(32);
  console.log('  mensajes: ' + msgs.filter(m => m.t !== 'listo').map(m => JSON.stringify(m).slice(0, 120)).join(' | '));
  // la trama del motor ya no está en 0: que pase por lo menos un segundo
  while (fAhora < SR) await render(64);
  /* Graba `seg` s desde el ancla y lo compara con lo esperado: cada bloque
     empieza en la posición de la canción que dice grafo.js (s, y el bucle). */
  const grabar = async (anc, seg) => {
    const f0 = fAhora;
    env({ o: 'msg', id: 3, d: { t: 'tr', f: f0, ppq: 0, tempo: 120, on: 1, ...anc } });
    const nb = Math.ceil(seg * SR / B), Lc = new Float32Array(nb * B), Rc = new Float32Array(nb * B);
    for (let k = 0; k < nb; k += 64) { const r = await render(Math.min(64, nb - k)); Lc.set(r.c[0], k * B); Rc.set(r.c[1], k * B); }
    const El = new Float32Array(nb * B), Er = new Float32Array(nb * B), a0 = Math.round(EN * SR), d0 = 0, kD = Math.round(D * SR);
    for (let k = 0; k < nb; k++) {
      let pos = anc.s * SR + k * B;
      if (anc.lb != null && anc.s < anc.lb && pos >= anc.lb * SR) pos = anc.la * SR + (pos - anc.la * SR) % ((anc.lb - anc.la) * SR);
      pos = Math.round(pos);
      for (let i = 0; i < B; i++) { const j = pos + i - a0; if (j >= 0 && j < kD) { El[k * B + i] = V.c[0][d0 + j]; Er[k * B + i] = V.c[1][d0 + j]; } }
    }
    let mejor = 0, err = Infinity;
    for (let lag = -2048; lag <= 2048; lag += 1) { let e = 0; for (let i = 0; i < Lc.length; i += 7) { const j = i - lag; const x = Lc[i] - (j >= 0 && j < El.length ? El[j] : 0); e += x * x; } if (e < err) { err = e; mejor = lag; } }
    let dmax = 0, pico = 0, picoE = 0, ini = -1, fin = -1;
    for (let i = 0; i < Lc.length; i++) {
      const j = i - mejor;
      dmax = Math.max(dmax, Math.abs(Lc[i] - (j >= 0 && j < El.length ? El[j] : 0)), Math.abs(Rc[i] - (j >= 0 && j < Er.length ? Er[j] : 0)));
      pico = Math.max(pico, Math.abs(Lc[i])); picoE = Math.max(picoE, Math.abs(El[i]));
      if (Math.abs(Lc[i]) > 1e-3) { if (ini < 0) ini = i; fin = i; }
    }
    /* dónde difiere (tramos de más de 1e-4, juntando los que distan menos de 5 ms) y cuánto difiere fuera de ±30 ms de cada salto */
    const zonas = []; let z = null;
    for (let i = 0; i < Lc.length; i++) {
      const j = i - mejor, x = Math.abs(Lc[i] - (j >= 0 && j < El.length ? El[j] : 0));
      if (x > 1e-4) { if (z && i - z[1] < 0.005 * SR) { z[1] = i; z[2] = Math.max(z[2], x); } else { z = [i, i, x]; zonas.push(z); } }
    }
    const saltos = [];
    for (let k = 1; k < nb; k++) { const p = (q => { let pos = anc.s * SR + q * B; if (anc.lb != null && anc.s < anc.lb && pos >= anc.lb * SR) pos = anc.la * SR + (pos - anc.la * SR) % ((anc.lb - anc.la) * SR); return Math.round(pos); }); if (p(k) !== p(k - 1) + B) saltos.push(k * B); }
    let lejos = 0;
    for (let i = 0; i < Lc.length; i++) { if (saltos.some(f => Math.abs(i - f) < 0.03 * SR)) continue; const j = i - mejor; lejos = Math.max(lejos, Math.abs(Lc[i] - (j >= 0 && j < El.length ? El[j] : 0))); }
    return { pico: +pico.toFixed(4), picoEsperado: +picoE.toFixed(4), desfase: mejor, difMax: +dmax.toExponential(2), suenaDesde: +(ini / SR).toFixed(3), hasta: +(fin / SR).toFixed(3),
      saltos: saltos.map(f => +(f / SR).toFixed(3)), difLejosDeLosSaltos: +lejos.toExponential(2),
      zonas: zonas.slice(0, 12).map(([a, b, x]) => [+(a / SR).toFixed(4), +(b / SR).toFixed(4), +x.toFixed(4)]) };
  };
  const r2 = await grabar({ s: 0 }, 3);
  ok(r2.picoEsperado > 0.01 && r2.difMax < 1e-3 && r2.desfase === 0, '2. sin bucle: el clip suena en el segundo ' + EN + ' de la canción', r2);
  const r3 = await grabar({ s: 0, la: 0.5, lb: 1.5 }, 3.5);
  ok(r3.picoEsperado > 0.01 && r3.difLejosDeLosSaltos < 1e-3 && r3.desfase === 0, '3. con el bucle de 0,5 a 1,5 s: vuelve a sonar en cada vuelta', r3);
  // y el ancla vieja (sin `s`): la trama del motor, como antes
  const r4 = await grabar({ s: null }, 0.5);
  console.log('  sin `s` (trama del motor, ' + (fAhora / SR).toFixed(2) + ' s): ' + JSON.stringify(r4));
  env({ o: 'lote', l: [{ o: 'libre', id: 3 }, { o: 'pluginsVivos', l: [] }] });
  await render(8);
  console.log(fallos ? 'FALLAN ' + fallos : 'TODO BIEN');
  await dormir(300);
  await L.hilo.terminate();
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
