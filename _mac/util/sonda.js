// Sonda por CDP para DAWning (Mac): ELECTRON_RUN_AS_NODE=1 Electron sonda.js PUERTO 'expresión'
// (15-dic-2026) SONDA_GESTO=1: como si viniera de un clic (abrir un reciente pide el gesto para el permiso)
const puerto = process.argv[2] || 9223, expr = process.argv[3] || 'location.href';
(async () => {
  const l = await (await fetch('http://127.0.0.1:' + puerto + '/json')).json();
  const p = l.find(x => x.type === 'page' && /dawning/.test(x.url)) || l.find(x => x.type === 'page');
  if (!p) { console.log('sin página', JSON.stringify(l)); return; }
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { console.log(JSON.stringify(d.result.result.value !== undefined ? d.result.result.value : d.result, null, 1)); ws.close(); process.exit(0); } };
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true, userGesture: process.env.SONDA_GESTO === '1' } }));
  setTimeout(() => { console.log("sin respuesta"); process.exit(1); }, +(process.env.SONDA_MS || 10000));
})().catch(e => { console.log('FALLO', e.message); process.exit(1); });
