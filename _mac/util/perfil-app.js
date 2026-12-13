// C0 (10-dic-2026): perfil de la página de DAWning (Mac) sonando, por CDP.
// ELECTRON_RUN_AS_NODE=1 Electron perfil-app.js PUERTO SALIDA_SIN_EXTENSION [segundos]
const fs = require('fs');
const puerto = process.argv[2] || 9224, sal = process.argv[3] || '/tmp/perfil-app', SEG = +(process.argv[4] || 10);
(async () => {
  const l = await (await fetch('http://127.0.0.1:' + puerto + '/json')).json();
  const p = l.find(x => x.type === 'page' && /dawning/.test(x.url)) || l.find(x => x.type === 'page');
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0; const pend = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result || d); pend.delete(d.id); } };
  const cmd = (method, params) => new Promise(r => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  const ev = async e => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result.value;
  const met = async () => Object.fromEntries((await cmd('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  await cmd('Performance.enable'); await cmd('Profiler.enable'); await cmd('Profiler.setSamplingInterval', { interval: 250 });
  const info = await ev(`(() => ({ pistas: P.tracks.length, abiertos: document.querySelectorAll('.dpanel').length, lienzos: document.querySelectorAll('canvas').length, nodos: document.getElementsByTagName('*').length, vista: typeof V !== 'undefined' ? V.view || V.vista || null : null }))()`);
  const medir = async (nombre) => {
    const m0 = await met(); const t0 = Date.now();
    await cmd('Profiler.start'); await new Promise(r => setTimeout(r, SEG * 1000)); const { profile } = await cmd('Profiler.stop');
    const m1 = await met(); const s = (Date.now() - t0) / 1000;
    fs.writeFileSync(sal + '-' + nombre + '.cpuprofile', JSON.stringify(profile));
    const d = k => +((m1[k] - m0[k]) / s * 100).toFixed(1);
    return { script: d('ScriptDuration'), tareas: d('TaskDuration'), layout: d('LayoutDuration'), estilo: d('RecalcStyleDuration'), heapMB: Math.round(m1.JSHeapUsedSize / 1048576), nodos: m1.Nodes };
  };
  const parado = await medir('parado');
  await ev('play()'); await new Promise(r => setTimeout(r, 2000));
  const sonando = await medir('sonando');
  await ev('stop()');
  console.log(JSON.stringify({ info, parado, sonando }, null, 1));
  ws.close(); process.exit(0);
})().catch(e => { console.log('FALLO', e && e.stack || e); process.exit(1); });
