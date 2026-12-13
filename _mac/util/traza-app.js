// C0 (10-dic-2026): traza de Chromium de DAWning (Mac) sonando: qué hilo de qué proceso gasta.
// ELECTRON_RUN_AS_NODE=1 Electron traza-app.js PUERTO SALIDA.json [segundos]
const fs = require('fs');
const puerto = process.argv[2] || 9224, sal = process.argv[3] || '/tmp/traza.json', SEG = +(process.argv[4] || 8);
(async () => {
  const ver = await (await fetch('http://127.0.0.1:' + puerto + '/json/version')).json();
  const l = await (await fetch('http://127.0.0.1:' + puerto + '/json')).json();
  const pg = l.find(x => x.type === 'page' && /dawning/.test(x.url)) || l.find(x => x.type === 'page');
  const conecta = async url => { const ws = new WebSocket(url); await new Promise(r => ws.onopen = r); let n = 0; const pend = new Map(), ev = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result || d); pend.delete(d.id); } else if (d.method) ev.push(d); };
    return { ws, ev, cmd: (method, params) => new Promise(r => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params: params || {} })); }) }; };
  const P = await conecta(pg.webSocketDebuggerUrl);
  await P.cmd('Runtime.evaluate', { expression: 'play()', awaitPromise: true });
  await new Promise(r => setTimeout(r, 2000));
  const B = await conecta(ver.webSocketDebuggerUrl);
  const eventos = [];
  await B.cmd('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['toplevel', 'disabled-by-default-devtools.timeline', 'cc', 'gpu', 'viz', 'blink', 'v8', '__metadata'] } });
  await new Promise(r => setTimeout(r, SEG * 1000));
  const fin = new Promise(r => { const t = setInterval(() => { for (const d of B.ev.splice(0)) { if (d.method === 'Tracing.dataCollected') eventos.push(...d.params.value); if (d.method === 'Tracing.tracingComplete') { clearInterval(t); r(); } } }, 50); });
  await B.cmd('Tracing.end'); await fin;
  await P.cmd('Runtime.evaluate', { expression: 'stop()', awaitPromise: true });
  // nombres de proceso e hilo
  const pn = new Map(), tn = new Map();
  for (const e of eventos) if (e.ph === 'M') { if (e.name === 'process_name') pn.set(e.pid, e.args.name); if (e.name === 'thread_name') tn.set(e.pid + ':' + e.tid, e.args.name); }
  // tiempo de CPU de las tareas de primer nivel por hilo (tdur, µs)
  const cpu = new Map(), top = new Map();
  for (const e of eventos) {
    if (e.ph !== 'X' || !(e.tdur >= 0)) continue;
    const k = e.pid + ':' + e.tid;
    if (/^(ThreadControllerImpl::RunTask|ThreadPool_RunTask|RunTask|TaskQueueManager::ProcessTaskFromWorkQueue)$/.test(e.name)) cpu.set(k, (cpu.get(k) || 0) + e.tdur);
    const kk = k + '|' + e.name; top.set(kk, (top.get(kk) || 0) + e.tdur);
  }
  const filas = [...cpu].map(([k, v]) => [(v / 1e4 / SEG).toFixed(1) + ' %', pn.get(+k.split(':')[0]) || k.split(':')[0], tn.get(k) || k]).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
  const nombres = [...top].map(([k, v]) => { const [h, n] = k.split('|'); return [(v / 1e4 / SEG).toFixed(2) + ' %', (tn.get(h) || h), n]; }).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0])).slice(0, 40);
  fs.writeFileSync(sal, JSON.stringify({ hilos: filas, eventos: nombres }, null, 1));
  console.log(JSON.stringify({ hilos: filas.slice(0, 20), eventos: nombres.slice(0, 30) }, null, 1));
  process.exit(0);
})().catch(e => { console.log('FALLO', e && e.stack || e); process.exit(1); });
