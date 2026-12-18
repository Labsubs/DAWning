// Prueba del motor con un aparato (cualquier sistema): N hilos de trabajo
// mueven 3 s de bloques; el hilo 0 hace un seno de 440 Hz (los demás,
// silencio), que suena con ganancia > 0.
// Uso: node prueba-motor.js <motor1.node> [transporte: nulo|jack|…] [buffer] [ganancia] [hilos]
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const ruta = process.argv[2];
if (isMainThread) {
  const m = require(ruta);
  const [tr = 'nulo', B = 64, gan = 0, H = 3] = [process.argv[3], +(process.argv[4] || 64), +(process.argv[5] || 0), +(process.argv[6] || 3)];
  const ap = m.aparatos(); console.log('aparatos:', ap.map(a => `${a.nombre} [${a.transporte}] ${a.entradas}/${a.salidas} ${a.frecuencia} Hz ${a.buffer}`).join(' · '));
  const apa = ap.find(a => a.transporte.trim() === tr);
  if (!apa) { console.log('MAL: no hay aparato', tr); process.exit(1); }
  const ab = m.abrir(apa.id, B, 48000, H, gan);
  console.log('abierto:', ab.buffer, ab.frecuencia, `${ab.entradas}/${ab.salidas}`, 'ida y vuelta', ab.idaVueltaMs.toFixed(2), 'ms');
  let listos = 0;
  for (let h = 0; h < H; h++) {
    const w = new Worker(__filename, { workerData: { ruta, h, B: ab.buffer, nin: ab.entradas, nout: Math.max(2, ab.salidas), sr: ab.frecuencia } });
    w.on('message', x => { if (x === 'listo') { if (++listos === H) { m.arrancar(); setTimeout(fin, 3000); } } else console.log('hilo', h, x); });
  }
  function fin() {
    const r = m.cerrar();
    setTimeout(() => {
      m.soltar();
      console.log(JSON.stringify({ bloques: r.bloques, tarde: r.tarde, sobrecargas: r.sobrecargas, raros: r.tamanosRaros, segundos: r.segundos.toFixed(2), periodo: r.periodoUs, p99: r.llamadaP99Us, max: r.llamadaMaxUs, desp: r.despertarUs }));
      // en 3 s deben salir ~3 s de bloques (±5 %); los tarde no hacen fallar (las máquinas de CI no son de tiempo real)
      const esperados = 3 * ab.frecuencia / ab.buffer;
      const ok = Math.abs(r.bloques - esperados) < esperados * 0.05;
      console.log(ok ? 'BIEN' : `MAL: ${r.bloques} bloques, se esperaban ~${Math.round(esperados)}`);
      process.exit(ok ? 0 : 1);
    }, 300);
  }
} else {
  const m = require(workerData.ruta);
  const { h, B, nin, nout, sr } = workerData;
  const ent = new Float32Array(Math.max(1, nin) * B), sal = new Float32Array(nout * B);
  m.registrar(h, ent, sal);
  globalThis.vivos = [ent, sal]; // el addon escribe en ellos: que V8 no los suelte aunque el bucle ya no los nombre
  const u = m.unirse();
  parentPort.postMessage('listo'); parentPort.postMessage(u);
  let g, fase = 0;
  while ((g = m.esperarR(h)) >= 0) {
    if (h === 0) for (let i = 0; i < B; i++) { const v = 0.25 * Math.sin(fase); fase += 2 * Math.PI * 440 / sr; for (let c = 0; c < nout; c++) sal[c * B + i] = v; }
    m.hechoR(h, g);
  }
  m.salir();
}
