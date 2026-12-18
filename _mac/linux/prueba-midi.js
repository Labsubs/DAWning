// Prueba del MIDI del motor en Linux (secuenciador de ALSA): abre el anillo,
// manda cuatro mensajes por un puerto virtual (snd-virmidi, con amidi) y
// comprueba que llegan al anillo, en orden y con la hora de los bloques.
// Uso: node prueba-midi.js <motor1.node> <puerto de amidi, p. ej. hw:1,0>
const { execFileSync } = require('child_process');
const m = require(process.argv[2]); const hw = process.argv[3];
const N = 64, anillo = new Float64Array(2 + 2 * N), cab = new Uint32Array(anillo.buffer, 0, 4), datos = new Int32Array(anillo.buffer);
console.log('conectadas', m.midiAbrir(anillo));
console.log('fuentes', JSON.stringify(m.midiFuentes()));
const t0 = process.hrtime.bigint();
execFileSync('amidi', ['-p', hw, '-S', '90 3C 64 80 3C 00 B1 07 7F E2 00 40']);
setTimeout(() => {
  const n = cab[0]; const msgs = [];
  for (let i = 0; i < n; i++) msgs.push({ ns: anillo[2 + 2 * i], fuente: datos[2 * (3 + 2 * i)], msg: (datos[2 * (3 + 2 * i) + 1] >>> 0).toString(16) });
  console.log(n, 'mensajes', JSON.stringify(msgs));
  const esperado = ['643c90', '3c80', '7f07b1', '4000e2'];
  const ok = n === 4 && msgs.every((x, i) => x.msg === esperado[i]) && msgs.every(x => x.ns >= Number(t0) - 1e6);
  m.midiCerrar();
  console.log(ok ? 'BIEN' : 'MAL'); process.exit(ok ? 0 : 1);
}, 500);
