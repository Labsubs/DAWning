// Prueba del aparato nulo del motor (cualquier sistema): N hilos de trabajo
// mueven 3 s de bloques. Uso: node prueba-nulo.js <motor1.node> [buffer]
const { Worker, isMainThread, workerData } = require('worker_threads');
const ruta = process.argv[2];
if (isMainThread) {
  const m = require(ruta);
  const ap = m.aparatos(); console.log('aparatos:', ap.map(a => `${a.id} ${a.nombre} ${a.entradas}/${a.salidas}`));
  const nulo = ap.find(a => a.transporte === 'nulo');
  const H = 3, B = +(process.argv[3] || 64);
  const ab = m.abrir(nulo.id, B, 48000, H, 0);
  console.log('abierto:', ab.buffer, ab.frecuencia, 'ida y vuelta', ab.idaVueltaMs.toFixed(2), 'ms');
  let listos = 0; const ws = [];
  for (let h = 0; h < H; h++) {
    const w = new Worker(__filename, { workerData: { ruta, h, B } });
    w.on('message', x => { if (x === 'listo' && ++listos === H) { m.arrancar(); setTimeout(fin, 3000); } else if (x !== 'listo') console.log('hilo', h, x); });
    ws.push(w);
  }
  function fin() {
    const r = m.cerrar();
    setTimeout(() => {
      m.soltar();
      console.log(JSON.stringify({ bloques: r.bloques, tarde: r.tarde, segundos: r.segundos.toFixed(2), periodo: r.periodoUs, p99: r.llamadaP99Us, max: r.llamadaMaxUs, desvio: r.intervaloDesvioMaxUs, desp: r.despertarUs }));
      // en 3 s deben salir ~3 s de bloques (±5 %); los tarde no hacen fallar (las máquinas de CI no son de tiempo real)
      const esperados = 3 * ab.frecuencia / ab.buffer;
      const ok = Math.abs(r.bloques - esperados) < esperados * 0.05;
      console.log(ok ? 'BIEN' : `MAL: ${r.bloques} bloques, se esperaban ~${Math.round(esperados)}`);
      process.exit(ok ? 0 : 1);
    }, 300);
  }
} else {
  const m = require(workerData.ruta);
  const { h, B } = workerData;
  const ent = new Float32Array(2 * B), sal = new Float32Array(2 * B);
  m.registrar(h, ent, sal);
  const u = m.unirse();
  require('worker_threads').parentPort.postMessage('listo');
  require('worker_threads').parentPort.postMessage(u);
  let g;
  while ((g = m.esperarR(h)) >= 0) { for (let i = 0; i < sal.length; i++) sal[i] = Math.sin(i + g); m.hechoR(h, g); }
  m.salir();
}
