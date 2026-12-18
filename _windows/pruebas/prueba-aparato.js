// DAWning para Windows · el motor con un aparato de verdad (WASAPI).
//   node prueba-aparato.js <motor1.node> [buffer] [transporte] [frecuencia]
// Como _mac/linux/prueba-nulo.js, con el primer aparato del transporte que se
// diga (wasapi de fábrica): 3 hilos de trabajo mueven 3 s de bloques al ritmo
// de la tarjeta. Si no hay ninguno (las máquinas de CI no tienen tarjeta), lo
// dice y sale bien: la lista se ha leído sin romperse, que ya es algo.
const { Worker, isMainThread, workerData } = require('worker_threads');
const ruta = process.argv[2];
if (isMainThread) {
  const m = require(ruta);
  const ap = m.aparatos();
  console.log('aparatos:\n  ' + ap.map(a => `${a.id.toString(16)} ${a.transporte} «${a.nombre}» ${a.entradas}/${a.salidas} ${a.frecuencia} Hz${a.defecto ? ' (defecto)' : ''}`).join('\n  '));
  const tr = process.argv[4] || 'wasapi';
  const el = ap.filter(a => a.transporte === tr).sort((a, b) => b.defecto - a.defecto)[0];
  if (!el) { console.log(`SIN APARATO: no hay ninguno de ${tr} en esta máquina; no se prueba el sonido`); process.exit(process.env.DAWNING_EXIGIR_APARATO ? 1 : 0); }
  const H = 3, B = +(process.argv[3] || 128);
  const ab = m.abrir(el.id, B, +(process.argv[5] || 0), H, 0);
  console.log(`abierto «${el.nombre}»:`, ab.buffer, ab.frecuencia, 'Hz', ab.entradas, 'entradas', ab.salidas, 'salidas · latencia sal', ab.latAparatoSal, 'ent', ab.latAparatoEnt, '· ida y vuelta', ab.idaVueltaMs.toFixed(2), 'ms');
  let listos = 0;
  for (let h = 0; h < H; h++) {
    const w = new Worker(__filename, { workerData: { ruta, h, B: ab.buffer } });
    w.on('message', x => { if (x === 'listo' && ++listos === H) { m.arrancar(); setTimeout(fin, 3000); } else if (x !== 'listo') console.log('hilo', h, x); });
  }
  function fin() {
    const r = m.cerrar();
    setTimeout(() => {
      m.soltar();
      console.log(JSON.stringify({ bloques: r.bloques, tarde: r.tarde, raros: r.raros, segundos: r.segundos.toFixed(2), periodo: r.periodoUs, p99: r.llamadaP99Us, max: r.llamadaMaxUs, desvio: r.intervaloDesvioMaxUs }));
      const esperados = 3 * ab.frecuencia / ab.buffer;
      const ok = Math.abs(r.bloques - esperados) < esperados * 0.1;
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
  while ((g = m.esperarR(h)) >= 0) { for (let i = 0; i < sal.length; i++) sal[i] = 0.1 * Math.sin(i + g); m.hechoR(h, g); }
  m.salir();
}
