/* BANCO · LO QUE GASTA EL MOTOR CON PLUGINS (rendimiento A0, 9-dic-2026,
   `claude/plan-rendimiento.md`). El caso de la comparación con Live: 8 pistas
   con Model 72 (instrumento) → Weiss EQ1 → Weiss Compressor Limiter, a 96 kHz
   con 512 y 8 hilos, al ritmo de un reloj de mentira (como
   prueba-plugin-adelanto.js), sin abrir DAWning. Dos tramos de SEG s:
   PARADO (sin transporte ni notas) y SONANDO (transporte en marcha y una nota
   por pista). De cada uno: la CPU del motor (este proceso, todos sus hilos) y
   la de los 24 ayudantes, en % de un núcleo, y los bloques perdidos.
   ELECTRON_RUN_AS_NODE=1 <Electron> plugins-carga.js [addon] [ayudante] [etiqueta]
   (DAWNING_PLUGIN_GIRAR=1: el motor gira como antes; DAWNING_PLUGIN_DORMIR=0:
   los plugins no duermen; HILOS y BUF: otros hilos y otro búfer; A3, 10-dic-2026:
   DAWNING_PL_JUNTOS=0, los plugins de un hilo uno tras otro, como antes) */
'use strict';
const path = require('path'), { execSync } = require('child_process');
process.env.DAWNING_ADELANTO_MS = process.env.DAWNING_ADELANTO_MS || '20';
const { lanzarHilos, compartir, mandar: mandarL } = require(path.join(__dirname, '..', 'motor', 'lanzar.js'));
const ADDON = process.argv[2] || path.join(__dirname, '..', 'motor', 'motor1.node');
const EXE = process.argv[3] || path.join(__dirname, '..', 'motor', 'dawning-plugin');
const ETQ = process.argv[4] || '';
const N = +(process.env.HILOS || 8), B = +(process.env.BUF || 512), SR = 96000, PER = B / SR * 1000, SEG = +(process.env.SEG || 12), PISTAS = +(process.env.PISTAS || 8);
const V = '/Library/Audio/Plug-Ins/VST3/';
const CADENA = [['Model 72 Synthesizer System.vst3', true], ['Weiss EQ1.vst3', false], ['Weiss Compressor Limiter.vst3', false]];
/* (A4 fase 2, 11-dic-2026) CINCO=1: la cadena de la comparación de la tarde, con CL 1B mk II y Console 1 (40 plugins) */
if (process.env.CINCO === '1') CADENA.push(['Tube-Tech CL 1B mk II.vst3', false], ['Console 1.vst3', false]);
/* (RAM, 12-dic-2026) JUNTOS=1: un ayudante por pista; JUNTOS=todo: uno para todas; JUNTOS=N: uno cada N pistas;
   JUNTOS=tipo: uno por plugin (los ocho Model 72 juntos); JUNTOS=fab: «canal|fabricante», como la página (el addon decide). MEM=1: la memoria (footprint) de cada proceso, sonando */
const GRUPO = (p, nom) => { const j = process.env.JUNTOS; if (!j) return undefined; if (j === '1') return 'pista ' + p; if (j === 'todo') return 'todo';
  if (j === 'tipo') return nom; if (j === 'fab') return 'pista ' + p + '|Softube';   /* como la página: el addon junta por fabricante */ return 'pistas ' + Math.floor(p / +j); };
function memoria() {
  const pids = [process.pid];
  try { for (const x of execSync('pgrep -P ' + process.pid, { encoding: 'utf8' }).split('\n')) if (+x) pids.push(+x); } catch (e) { }
  let tot = 0; const l = [];
  for (const q of pids) { let mb = 0; try { const m = /phys_footprint:\s+([\d.]+)\s+(KB|MB|GB)/.exec(execSync('footprint ' + q + ' 2>/dev/null', { encoding: 'utf8' })); if (m) mb = +m[1] * (m[2] === 'KB' ? 1 / 1024 : m[2] === 'GB' ? 1024 : 1); } catch (e) { } tot += mb; l.push(q === process.pid ? 'motor ' + mb.toFixed(0) : mb.toFixed(0)); }
  console.log('[' + ETQ + '] memoria (MB): ' + l.join(' · ') + ' · total ' + tot.toFixed(0) + ' en ' + (pids.length - 1) + ' ayudantes');
}
const ahora = () => Number(process.hrtime.bigint()) / 1e6, dormir = new Int32Array(new SharedArrayBuffer(4));
const hasta = t => { for (;;) { const d = t - ahora(); if (d <= 0) return; if (d > 0.3) Atomics.wait(dormir, 0, 0, d - 0.25); } };
/* segundos de CPU de los ayudantes (hijos de este proceso) */
function cpuHijos() {
  let s = 0;
  try {
    const l = execSync('ps -A -o ppid=,time=,command=', { encoding: 'utf8' }).split('\n');
    for (const x of l) {
      const m = /^\s*(\d+)\s+(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)\s+(.*)$/.exec(x);
      if (!m || +m[1] !== process.pid || !/dawning-plugin/.test(m[6])) continue;
      s += (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4]) * 60 + (+m[5]);
    }
  } catch (e) { }
  return s;
}
const cpuYo = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6; };

(async () => {
  let modo = '?'; try { const A = require(ADDON); modo = typeof A.pluginEsperaModo === 'function' ? A.pluginEsperaModo() : 'girar (addon de antes)'; } catch (e) { modo = 'sin addon: ' + e.message; }
  const reloj = new SharedArrayBuffer(8), sal = new SharedArrayBuffer(4 * 2 * B), Rl = new Int32Array(reloj);
  const L = lanzarHilos({ N, B, sr: SR, nin: 0, nout: 2, prueba: { reloj, sal }, plugins: { addon: ADDON, exe: EXE } });
  const logs = []; let listos = 0;
  const oir = m => { if (!m) return; if (m.log) { logs.push(m.log); if (process.env.DAWNING_PERFIL === '1' && /perfil/.test(m.log)) console.log(m.log); }   /* (11-dic) con el perfil, a la vista */ if (m.t === 'msg' && m.d && (m.d.t === 'listo' || m.d.t === 'enganchado')) listos++; };
  let listo; const pListo = new Promise(z => listo = z);
  L.hilo.on('message', m => { if (m && m.t === 'listo') listo(); else oir(m); });
  for (const w of L.obreros) w.on('message', oir);
  L.puerto.on('message', oir);
  const mandar = m => mandarL(L.puerto, compartir(m), N);
  mandar({ o: 'hola', sr: SR, B });
  const l = [{ o: 'reparto' }], plugs = [], insts = [];
  let id = 1;
  for (let p = 0; p < PISTAS; p++) {
    let ant = null;
    for (const [nom, inst] of CADENA) {
      const k = id++;
      l.push({ o: 'nodo', id: k, p: 't' + p, tipo: 'plugin', opts: { clave: 'c' + k, f: 'VST3', r: V + nom, u: '', est: '', titulo: nom, salidas: inst, grupo: GRUPO(p, nom) } });   /* (fase 2) JUNTOS=1: un ayudante por pista */
      if (ant) l.push({ o: 'con', de: ant, a: k });
      plugs.push(k); if (inst) insts.push(k); ant = k;
    }
    const gk = id++;
    l.push({ o: 'nodo', id: gk, p: 't' + p, tipo: 'gain', opts: { gain: 0.25 } }, { o: 'con', de: ant, a: gk }, { o: 'con', de: gk, a: 0 });
  }
  mandar({ o: 'lote', l });
  await Promise.race([pListo, new Promise(z => setTimeout(z, 8000))]);
  /* que carguen los 24 (corriendo el reloj: el ayudante dice «listo» por el bloque) */
  let gen = 0, t = ahora() + PER, cortes = 0; const DONDE = [];
  const bloques = (k, contar) => {
    for (let b = 0; b < k; b++) {
      hasta(t); if (ahora() - t > PER / 2) t = ahora();
      const lim = ahora() + 0.8 * PER; t += PER;
      gen++; Atomics.store(Rl, 0, gen); Atomics.notify(Rl, 0);
      let v; while ((v = Atomics.load(Rl, 1)) < gen) { const d = lim - ahora(); if (d <= 0) break; Atomics.wait(Rl, 1, v, d); }
      if (contar && Atomics.load(Rl, 1) < gen) { cortes++; if (DONDE.length < 60) DONDE.push(b); }
    }
  };
  const t0 = ahora();
  /* (entre tandas, que los mensajes de los hilos lleguen: el reloj bloquea este hilo) */
  while (listos < plugs.length && ahora() - t0 < (+process.env.CARGA_S || 60) * 1000) { bloques(Math.round(0.5 * SR / B), false); await new Promise(z => setImmediate(z)); }
  console.log('[' + ETQ + '] espera: ' + modo + ' · plugins cargados ' + listos + ' de ' + plugs.length + ' en ' + ((ahora() - t0) / 1000).toFixed(1) + ' s'
    + ' · GIRAR=' + (process.env.DAWNING_PLUGIN_GIRAR || '') + ' DORMIR=' + (process.env.DAWNING_PLUGIN_DORMIR || ''));
  const tramo = (nombre, preparar) => {
    if (preparar) preparar();
    if (!tramo.sinAsentar) bloques(Math.round(5 * SR / B), false);            // que se asiente (y, parado, que se duerman: 4 s)
    DONDE.length = 0;
    const c0 = cpuYo(), h0 = cpuHijos(), w0 = ahora(); cortes = 0;
    bloques(Math.round(SEG * SR / B), true);
    const dt = (ahora() - w0) / 1000, cm = (cpuYo() - c0) / dt * 100, ch = (cpuHijos() - h0) / dt * 100;
    console.log('[' + ETQ + '] ' + nombre.padEnd(8) + ' motor ' + cm.toFixed(0).padStart(4) + ' % · ayudantes ' + ch.toFixed(0).padStart(4) + ' % · total ' + (cm + ch).toFixed(0).padStart(4) + ' % · cortes ' + cortes + (DONDE.length ? ' (bloques ' + DONDE.join(' ') + ')' : ''));
    return { cm, ch };
  };
  const tr = on => { for (const k of plugs) mandar({ o: 'msg', id: k, d: { t: 'tr', f: gen * B, ppq: 0, tempo: 120, on } }); };
  tramo('PARADO', () => tr(0));
  tramo('SONANDO', () => { tr(1); insts.forEach((k, i) => mandar({ o: 'msg', id: k, d: { t: 'm', f: -1, s: 0x90, a: 45 + 3 * i, b: 90 } })); });
  /* (18-dic-2026) DIRECTA=1: con todo sonando, la pista 0 pasa a «en directo» (como la seleccionada al tocar), y se cuentan los cortes desde ese bloque; luego vuelve y otra vez. */
  if (process.env.DIRECTA === '1') { tramo.sinAsentar = true;
    for (let r = 0; r < 3; r++) { tramo('DIRECTA' + r, () => mandar({ o: 'directas', l: ['t0'] })); tramo('NORMAL' + r, () => mandar({ o: 'directas', l: [] })); } tramo.sinAsentar = false; }
  /* (18-dic-2026) CAMBIO=1: como al cambiar de pista tocando: «en directo» la 0, luego la 1, la 0… (la de antes vuelve por delante en el mismo bloque) */
  if (process.env.CAMBIO === '1') { tramo.sinAsentar = true;
    for (let r = 0; r < 3; r++) { tramo('PISTA0_' + r, () => mandar({ o: 'directas', l: ['t0'] })); tramo('PISTA1_' + r, () => mandar({ o: 'directas', l: ['t1'] })); } tramo.sinAsentar = false; }
  if (process.env.MEM === '1') memoria();
  insts.forEach((k, i) => mandar({ o: 'msg', id: k, d: { t: 'm', f: -1, s: 0x80, a: 45 + 3 * i, b: 0 } }));
  /* (A4 fase 2) APAGADOS: los 40 apagados (bypass) y parado: el ayudante no se despierta */
  if (process.env.APAGADOS === '1') tramo('APAGADOS', () => { tr(0); for (const k of plugs) mandar({ o: 'msg', id: k, d: { t: 'on', v: false } }); });
  Atomics.store(Rl, 0, -1); Atomics.notify(Rl, 0);
  await new Promise(z => setTimeout(z, 500));
  const perd = logs.map(s => { const m = / bloques de plugin perdidos (\d+)/.exec(s); return m ? +m[1] : 0; }).reduce((a, x) => a + x, 0);
  console.log('[' + ETQ + '] bloques de plugin perdidos ' + perd);
  await L.hilo.terminate(); for (const w of L.obreros) await w.terminate();
  setTimeout(() => process.exit(0), 300);
})();
