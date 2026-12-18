/* DAWning para Windows · un plugin de verdad por el ayudante (18-dic-2026,
   port a Windows, fase 4). El motor (motor1.node) lanza dawning-plugin.exe
   con `servir`, como grafo.js, crea la memoria y el semáforo de «Local\», y
   le manda bloques de 128 con una nota: tiene que salir sonido.

     node prueba-plugin.js <motor1.node> <dawning-plugin.exe> <VST3|CLAP> <ruta> <id>

   Sale con 0 si el plugin carga, suena y se deja cerrar. */
'use strict';
const [addon, exe, f, ruta, uid] = process.argv.slice(2);
const A = require(addon);
const N = 128, SR = 48000;
const vigia = setTimeout(() => { console.log('MAL: más de 90 s'); process.exit(1); }, 90000);

const p = A.pluginLanzar('prueba-' + f, exe, ['servir', f, ruta, uid, String(SR), String(N)],
  JSON.stringify({ o: 'inicio', estado: '', titulo: 'Prueba ' + f }), undefined);
const gen = A.pluginGen(p);
const a = new Float32Array(N), b = new Float32Array(N), sa = new Float32Array(N), sb = new Float32Array(N);
const tr = new Float64Array([120, 0, 0, 1]);
const lineas = [];
const leer = () => { for (const l of A.pluginLeer(p)) { lineas.push(l); console.log('  ayudante:', l.slice(0, 200)); } };

let suma = 0, pico = 0, hechos = 0, cargando = 0;
const t0 = Date.now();
for (let k = 0; k < 400; k++) {
  const midi = k === 20 ? new Uint32Array([0, 0x90 | 60 << 8 | 100 << 16]) : k === 300 ? new Uint32Array([0, 0x80 | 60 << 8]) : null;
  tr[1] = k * N / SR * 2; tr[2] = k * N;
  // plazo 0: espera lo que haga falta, también a que cargue (como al exportar)
  const r = A.pluginBloque(p, gen, a, b, sa, sb, N, 0, tr, midi, midi ? 1 : 0, null, 0, null, null, null);
  leer();
  if (r === 1) { cargando++; k--; if (cargando > 20000) break; continue; }
  if (r !== 0) { console.log('MAL: el bloque', k, 'devuelve', r); process.exit(1); }
  hechos++;
  if (k > 20 && k < 300) for (let i = 0; i < N; i++) { suma += sa[i] * sa[i] + sb[i] * sb[i]; pico = Math.max(pico, Math.abs(sa[i]), Math.abs(sb[i])); }
}
const rms = Math.sqrt(suma / (280 * N * 2));
console.log(JSON.stringify({ formato: f, bloques: hechos, ms: Date.now() - t0, rms: +rms.toFixed(5), pico: +pico.toFixed(4), espera: A.pluginEsperaModo() }));
const listo = lineas.find(l => /"t":"listo"/.test(l));
if (!listo) { console.log('MAL: no ha dicho «listo»'); process.exit(1); }
A.pluginOrden(p, JSON.stringify({ o: 'salir' }));
A.pluginSoltar(p, gen);
clearTimeout(vigia);
const ok = rms > 1e-4;
console.log(ok ? 'BIEN' : 'MAL: no suena');
setTimeout(() => process.exit(ok ? 0 : 1), 500);
