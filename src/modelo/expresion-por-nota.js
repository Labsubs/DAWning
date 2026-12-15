/* ============================ EXPRESIÓN POR NOTA (MPE) ============================
   Pedido por Lord Labsubs el 31-oct-2026: «Implementa soporte para MPE en
   DAWning. Esto incluye el editor MIDI, los instrumentos y las fuentes de
   modulación de los instrumentos». Eligió hacerlo POR FASES —la primera: las
   notas con expresión, la entrada MPE con su grabación, el editor y Modulor—,
   el editor COMO LIVE —la curva encima de la nota y sus carriles abajo— y que
   la inflexión mueva el TONO de la voz con un rango por instrumento (48
   semitonos de fábrica) y sea además fuente de modulación.

   EL DATO. Cada nota puede llevar `x`, con hasta tres curvas:
     · `b` — INFLEXIÓN (pitch bend de la nota), de −1 a 1. Lo que vale en
       semitonos lo decide el instrumento que la toca (su Rango MPE), igual que
       en un aparato MPE: el controlador manda la rueda en bruto y el receptor
       sabe cuántos semitonos son.
     · `s` — DESLIZAMIENTO (el CC 74 de la nota, el dedo arriba y abajo), de 0 a 1.
     · `p` — PRESIÓN (la presión de canal de la nota), de 0 a 1.
   Cada curva es un array PLANO [t0, v0, t1, v1, …] con `t` en pulsos desde el
   principio de la nota, ordenado. Plano y no de objetos porque una toma MPE
   son miles de puntos y la foto de deshacer es el proyecto entero en JSON.
   Una nota sin `x` es una nota de siempre: ni migración ni formato nuevo. Lo
   que no tiene curva vale 0.

   QUIÉN LA ENTIENDE. Un instrumento que sabe de expresión por nota lo dice con
   `expr(t, clave, k, v)` en su asa, como `expresion` dice que entiende la
   presión de canal. Los que no la tienen no reciben nada de los clips; en vivo,
   la presión MPE se les PLIEGA en presión de canal (ver `midiAPista`).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mpeValor, mpeCopia, mpeDeVivo, mpeApuntar, mpeMandar, mpeRango, mpeEntrada, mpePonerPuerto, mpeRpn });
Object.defineProperties(globalThis, { MPE_K: { get: () => MPE_K, enumerable: true, configurable: true }, mpeTiene: { get: () => mpeTiene, enumerable: true, configurable: true }, MPE_PUERTOS: { get: () => MPE_PUERTOS, enumerable: true, configurable: true }, MPE_SESION: { get: () => MPE_SESION, enumerable: true, configurable: true }, MPE_CANAL: { get: () => MPE_CANAL, enumerable: true, configurable: true } });
const MPE_K = ['b', 's', 'p'];
const MPE_PASO_S = 0.005;     // al mandar una curva, un punto cada 5 ms como mucho
/* El valor de una curva en el pulso `t` de la nota: antes del primer punto,
   el primero; después del último, el último; entre dos, en recta. */
function mpeValor(a, t) {
  if (!a || a.length < 2) return null;
  const n = a.length;
  if (t <= a[0]) return a[1];
  if (t >= a[n - 2]) return a[n - 1];
  let lo = 0, hi = (n >> 1) - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m * 2] <= t) lo = m; else hi = m; }
  const t0 = a[lo * 2], t1 = a[hi * 2];
  return a[lo * 2 + 1] + (a[hi * 2 + 1] - a[lo * 2 + 1]) * (t - t0) / Math.max(1e-12, t1 - t0);
}
const mpeTiene = n => !!(n && n.x && MPE_K.some(k => n.x[k] && n.x[k].length >= 2));
/* Una copia que no comparte arrays: Duplicar y copiar con el operador de
   propagación dejan dos notas con la MISMA curva, y el editor escribe sobre la
   suya en su sitio. Quien edita, copia antes (ver `renderExpr`). */
function mpeCopia(x) {
  if (!x) return undefined;
  const o = {};
  MPE_K.forEach(k => { if (x[k] && x[k].length >= 2) o[k] = x[k].slice(); });
  return Object.keys(o).length ? o : undefined;
}
/* Adelgazar una curva grabada: Ramer-Douglas-Peucker con la tolerancia en el
   valor (tan cerca de la recta entre sus vecinos que no se oiría quitarlo), y
   redondeada a una diezmilésima de pulso y una milésima de valor. Un dedo
   quieto manda cientos de mensajes iguales y una toma de un minuto serían
   decenas de miles de puntos. */
function mpeAdelgazar(a, tol) {
  const n = (a ? a.length : 0) >> 1;
  if (n <= 2) return a ? a.map((v, i) => i & 1 ? Math.round(v * 1000) / 1000 : Math.round(v * 1e4) / 1e4) : [];
  const vale = new Uint8Array(n); vale[0] = vale[n - 1] = 1;
  const pila = [[0, n - 1]];
  while (pila.length) {
    const [i0, i1] = pila.pop();
    const t0 = a[i0 * 2], v0 = a[i0 * 2 + 1], t1 = a[i1 * 2], v1 = a[i1 * 2 + 1];
    let peor = -1, dmax = tol;
    for (let i = i0 + 1; i < i1; i++) {
      const f = t1 > t0 ? (a[i * 2] - t0) / (t1 - t0) : 0;
      const d = Math.abs(a[i * 2 + 1] - (v0 + (v1 - v0) * f));
      if (d > dmax) { dmax = d; peor = i; }
    }
    if (peor >= 0) { vale[peor] = 1; pila.push([i0, peor], [peor, i1]); }
  }
  const o = [];
  for (let i = 0; i < n; i++) if (vale[i]) o.push(Math.round(a[i * 2] * 1e4) / 1e4, Math.round(a[i * 2 + 1] * 1000) / 1000);
  return o;
}
/* Lo grabado de una tecla viva (`L.x`, ver `mpeApuntar`) como `x` de una nota. */
function mpeDeVivo(xv) {
  if (!xv) return undefined;
  const o = {};
  MPE_K.forEach(k => {
    const a = xv[k]; if (!a || !a.length) return;
    const b = mpeAdelgazar(a.length === 2 ? [a[0], a[1], a[0] + 1e-4, a[1]] : a, 0.004);
    if (b.length >= 2 && b.some((v, i) => (i & 1) && Math.abs(v) > 5e-4)) o[k] = b;
  });
  return Object.keys(o).length ? o : undefined;
}
/* Un punto en la curva de una tecla viva, en pulsos desde que se pulsó. */
function mpeApuntar(L, k, v) {
  if (!L || L.c0 == null) return;
  if (!L.x) L.x = {};
  const a = L.x[k] || (L.x[k] = []);
  const t = Math.max(0, ctx.currentTime - L.c0) * (L.bps || 2);
  if (a.length >= 2 && t - a[a.length - 2] < 1e-5) { a[a.length - 1] = v; return; }
  a.push(t, v);
}
/* La curva de una nota de un clip, al instrumento: un punto en su instante y,
   entre dos puntos, en recta, uno cada `MPE_PASO_S` y sólo si el valor cambia.
   El instrumento suaviza unos milisegundos lo que le llega (ver Modulor), así
   que la recta no se oye a escalones. `b2s` pasa pulsos de la nota a segundos;
   `dur`, hasta dónde suena la nota. */
function mpeMandar(inst, key, on, x, b2s, dur) {
  if (!inst || !inst.expr || key == null || !x) return;
  MPE_K.forEach(k => {
    const a = x[k]; if (!a || a.length < 2) return;
    let ult = null;
    const emite = (tt, v) => {
      if (ult !== null && Math.abs(v - ult) < 5e-4) return;
      ult = v; inst.expr(tt, key, k, v);
    };
    emite(on, mpeValor(a, 0));
    for (let i = 0; i + 3 < a.length; i += 2) {
      const s0 = b2s(Math.max(0, a[i])), s1 = b2s(Math.max(0, a[i + 2]));
      if (s0 >= dur) break;
      const v0 = a[i + 1], v1 = a[i + 3];
      const n = Math.max(1, Math.min(400, Math.ceil((s1 - s0) / MPE_PASO_S)));
      for (let j = 1; j <= n; j++) {
        const s = s0 + (s1 - s0) * j / n;
        if (s > dur) return;
        emite(on + s, v0 + (v1 - v0) * j / n);
      }
    }
  });
}
/* El rango de inflexión del instrumento de una pista, en semitonos: lo que
   el editor tiene que saber para dibujar la curva en filas del piano roll. */
function mpeRango(t) {
  const d = t && t.inst, r = d && d.params ? d.params.mpr : null;
  return r == null || !isFinite(+r) ? 48 : +r;
}

/* ---- LAS ENTRADAS MPE ----
   Un teclado MPE manda cada nota por su canal (2–16) con su inflexión, su
   presión y su CC 74; el canal 1 es el de la ZONA (la rueda y la presión que
   valen para todas). Un teclado de siempre en el canal 2 se leería igual y su
   rueda moviría ±48 semitonos, así que una entrada es MPE sólo si se dice: en
   el menú MIDI ▸ Entradas (recordado en el equipo, por el NOMBRE del puerto),
   o porque el aparato se anuncia con el mensaje de configuración MPE (el RPN 6;
   vale para la sesión). Los pads del Push 3 lo son siempre. */
const MPE_PUERTOS = (() => { try { return new Set(JSON.parse(localStorage.getItem('dawning.mpe') || '[]')); } catch (e) { return new Set(); } })();
const MPE_SESION = new Set();
const MPE_RPN = new Map();    // fid|canal → [MSB, LSB] del RPN en curso
const MPE_CANAL = new Map();  // fid|canal → { b, s, p }: lo último que mandó el canal
function mpeNombrePuerto(fid) {
  try { const i = MIDI_ACC && MIDI_ACC.inputs.get(fid); return i ? i.name : null; } catch (e) { return null; }
}
function mpeEntrada(fid) {
  if (fid === 'push') return typeof PUSH !== 'undefined' && PUSH.modelo === 3;
  if (MPE_SESION.has(fid)) return true;
  const n = mpeNombrePuerto(fid);
  return !!(n && MPE_PUERTOS.has(n));
}
function mpePonerPuerto(nombre, on) {
  if (on) MPE_PUERTOS.add(nombre); else MPE_PUERTOS.delete(nombre);
  try { localStorage.setItem('dawning.mpe', JSON.stringify([...MPE_PUERTOS])); } catch (e) { globalThis.calla?.(e) }
  toast(nombre + ' · ' + (on ? T('entrada MPE') : T('entrada sin MPE')));
}
/* El mensaje de configuración MPE: RPN 6 (MSB 0, LSB 6) en el canal de la
   zona, y la entrada de datos dice cuántos canales tiene. Devuelve si lo era. */
function mpeRpn(fid, ch, cc, v) {
  const k = fid + '|' + ch;
  if (cc === 101 || cc === 100) {
    const r = MPE_RPN.get(k) || [127, 127];
    r[cc === 101 ? 0 : 1] = v; MPE_RPN.set(k, r);
    return false;
  }
  if (cc !== 6) return false;
  const r = MPE_RPN.get(k);
  if (!r || r[0] !== 0 || r[1] !== 6 || (ch !== 0 && ch !== 15)) return false;
  if (v > 0) {
    if (!MPE_SESION.has(fid)) { MPE_SESION.add(fid); toast((mpeNombrePuerto(fid) || fid) + ' · ' + T('se anuncia como MPE')); }
  } else MPE_SESION.delete(fid);
  return true;
}

})(); // ── fin de los nombres propios
