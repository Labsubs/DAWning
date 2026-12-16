/* ============================================================================
   EL MOTOR DEL MAC EN WEB WORKERS · lo de Node, imitado (16-dic-2026)
   (ver «motor en varios hilos de Chrome» en motor-web-pagina.js)

   Va delante de cada hilo (hilo.js, obrero.js) y en la página, para lanzar.js.
   require() con los módulos del motor por su nombre, process.env, y los
   puertos con on/off y receiveMessageOnPort. Éste no puede sacar del puerto lo
   que el navegador aún no ha entregado: lleva una cola propia que se llena
   cuando el hilo vuelve al bucle de eventos. Por eso los bucles de hilo.js y
   obrero.js se cargan transformados para esperar con Atomics.waitAsync, y el
   saludo del hilo 0 espera a «__vaciar» (ver mwTransformar).
   ========================================================================== */
var __ENV = self.__ENV || {};
var process = { env: __ENV, platform: 'web', exit() { try { self.close && self.close(); } catch (e) { globalThis.calla?.(e) } throw new Error('__salir'); },
  hrtime: { bigint: () => BigInt(Math.round(performance.now() * 1e6)) }, on() { }, memoryUsage: () => ({ rss: 0, heapUsed: 0 }) };
var setImmediate = typeof setImmediate === 'function' ? setImmediate : (f => setTimeout(f, 0));
function __u(p) {
  if (!p.__u) { const u = p.__u = { q: [], L: [] }; p.onmessage = e => { if (u.L.length) for (const f of u.L.slice()) f(e.data); else u.q.push(e.data); }; }
  return p.__u;
}
if (typeof MessagePort !== 'undefined' && !MessagePort.prototype.__mw) {
  MessagePort.prototype.__mw = true;
  MessagePort.prototype.on = function (ev, f) { if (ev === 'message') { const u = __u(this); u.L.push(f); while (u.q.length && u.L.length) { const m = u.q.shift(); for (const g of u.L.slice()) g(m); } } return this; };
  MessagePort.prototype.off = function (ev, f) { if (ev === 'message' && this.__u) { const i = this.__u.L.indexOf(f); if (i >= 0) this.__u.L.splice(i, 1); } return this; };
}
function receiveMessageOnPort(p) { const u = __u(p); return u.q.length ? { message: u.q.shift() } : undefined; }
var __MODS = {}, __CACHE = {};
function __def(n, f) { __MODS[n] = f; }
function require(n) {
  switch (n) {
    case 'worker_threads': return self.__WT;
    case 'vm': return { runInThisContext: s => (0, eval)(s), runInNewContext: () => { throw new Error('no vm'); } };
    case 'path': return { join: (...a) => String(a[a.length - 1]).split('/').pop(), dirname: () => '' };
    case 'os': return { homedir: () => '', cpus: () => [] };
    case 'fs': return { existsSync: () => false, readFileSync() { throw new Error('no fs'); }, writeSync: (fd, s) => console.log(s) };
    case 'v8': return { setFlagsFromString() { }, getHeapStatistics: () => ({}) };
  }
  const b = String(n).split('/').pop();
  if (__CACHE[b]) return __CACHE[b].exports;
  if (!__MODS[b]) throw new Error('módulo ' + n);
  const module = __CACHE[b] = { exports: {} };
  __MODS[b](module, module.exports, require, '');
  return module.exports;
}
var __dirname = '';
/* Una espera de hilo.js/obrero.js, sin bloquear el bucle de eventos. */
var __esp = (a, i, v, t) => Atomics.waitAsync(a, i, v, t).value;
