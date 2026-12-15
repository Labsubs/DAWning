/* ============================================================================
   EQRES · lo que comparten la interfaz y el worklet
   El supresor de resonancias (13 y 15-nov-2026, Lord Labsubs: «Me gustaría
   incluir un plugin de EQ de esos que corrigen problemas de resonancias»; el
   planteamiento, en `claude/eqres.md`). Lo de aquí lo usan el procesador
   —inyectado en `WORKLET_SRC`— y el visor, para que lo que se dibuja y lo que
   suena salgan de las mismas cuentas:
   · la REJILLA DE DETECCIÓN: 479 puntos a 1/48 de octava de 20 Hz a 20 kHz.
     El espectro se lleva a ella y todo lo demás —la referencia, la reducción,
     su forma— se calcula ahí, en octavas, sea cual sea el tamaño de la FFT;
   · la ley de reducción (`erRed`): lo que sobresale de la referencia más el
     UMBRAL, por el ratio del MODO, con una rodilla de 4 dB y con la
     PROFUNDIDAD de techo;
   · la NITIDEZ en octavas (`erNit`): lo estrecho que tiene que ser algo para
     contar como resonancia, y con ello el ancho de la referencia y el de la
     forma de la reducción; en el modo de cero latencia, la Q y los vecinos;
   · la CURVA DE SENSIBILIDAD de seis nodos (`erPrep`, `erSens`) y el SOLO de
     un nodo (`erSoloLim`): la misma en el visor, en el motor espectral y en el
     banco de filtros;
   · el tamaño de la FFT y la latencia (`erNfft`, `erLat`), que la ficha
     declara con la misma cuenta.
   ========================================================================== */
const ER_G = 479, ER_PO = 48, ER_F0 = 20;
const ER_RATIOS = [0.4, 0.7, 1];
const ER_RODILLA = 4;
const ER_TECHO = 48;
const ER_NODOS = 6, ER_NODOS_F = [80, 250, 800, 2500, 6000, 12000];
const ER_RES = [1024, 2048, 4096];
const ER_BANDAS = 32;
const ER_CLAVE_SUELO = -50;
const ER_VIS = 160;
/* El tamaño de la FFT: el de la RESOLUCIÓN a 44,1 y 48 kHz, y el doble por
   encima de 64 kHz, para que la resolución en hercios no cambie con la
   frecuencia del proyecto (la regla de `eqlTaps`). */
function erNfft(res, sr) {
  const r = Math.max(0, Math.min(2, Math.round(res === undefined ? 1 : +res || 0)));
  return ER_RES[r] * (sr > 64000 ? 2 : 1);
}
/* La latencia, en muestras: la FFT entera en el modo espectral, nada en el de
   cero latencia. */
function erLat(p, sr) {
  p = p || {};
  return +p.lat0 > 0.5 ? 0 : erNfft(p.res === undefined ? 1 : p.res, sr);
}
/* La NITIDEZ, de 0 a 10: `r`, la media anchura en octavas de lo que cuenta
   como resonancia (media octava con 0, 1/24 con 10); `R`, la de la referencia
   de alrededor; `q` y `w`, la Q de las campanas y cuántos vecinos mira cada
   banda en el modo de cero latencia. */
function erNit(nit) {
  const t = Math.max(0, Math.min(1, (+nit || 0) / 10));
  const r = Math.pow(2, -1 + t * (1 - Math.log2(24)));
  return { r, R: Math.max(r * 4, r + 1 / 12), q: 2 * Math.pow(6, t), w: Math.round(3 - 2 * t) };
}
/* La ley: `e` es cuánto pasa del umbral, en dB. */
function erRed(e, prof, ratio) {
  const k = ER_RODILLA;
  const ee = e <= -k / 2 ? 0 : e >= k / 2 ? e : (e + k / 2) * (e + k / 2) / (2 * k);
  return Math.min(prof, ratio * ee);
}
/* Los seis nodos, ordenados por frecuencia: `b[0]` cuántos, y detrás, de tres
   en tres, frecuencia, ganancia y número del nodo. Sin alojar nada: lo llama el
   hilo de audio en cada trama. */
function erPrep(p, b) {
  let n = 0;
  for (let i = 1; i <= ER_NODOS; i++) {
    const f = Math.max(ER_F0, Math.min(20000, +p['s' + i + 'f'] || ER_NODOS_F[i - 1])), g = +p['s' + i + 'g'] || 0;
    let j = n++;
    while (j > 0 && b[1 + (j - 1) * 3] > f) { b[1 + j * 3] = b[1 + (j - 1) * 3]; b[2 + j * 3] = b[2 + (j - 1) * 3]; b[3 + j * 3] = b[3 + (j - 1) * 3]; j--; }
    b[1 + j * 3] = f; b[2 + j * 3] = g; b[3 + j * 3] = i;
  }
  b[0] = n;
  return b;
}
/* La sensibilidad en una frecuencia, en dB: en línea recta en octavas entre
   dos nodos, y plana por fuera del primero y del último. Positiva, más
   sensible: lo que sobresale cuenta más. */
function erSens(b, f) {
  const n = b[0];
  if (f <= b[1]) return b[2];
  if (f >= b[1 + (n - 1) * 3]) return b[2 + (n - 1) * 3];
  for (let j = 1; j < n; j++) {
    const f1 = b[1 + j * 3];
    if (f <= f1) {
      const f0 = b[1 + (j - 1) * 3], g0 = b[2 + (j - 1) * 3], g1 = b[2 + j * 3];
      const t = f1 > f0 ? Math.log(f / f0) / Math.log(f1 / f0) : 0;
      return g0 + (g1 - g0) * t;
    }
  }
  return b[2 + (n - 1) * 3];
}
/* Lo que abarca el nodo en SOLO: de la media geométrica con su vecino de abajo
   a la de su vecino de arriba (de 0 o hasta el final en los extremos). */
function erSoloLim(b, solo, o) {
  const n = b[0];
  for (let j = 0; j < n; j++) {
    if (b[3 + j * 3] !== solo) continue;
    const f = b[1 + j * 3];
    o[0] = j > 0 ? Math.sqrt(f * b[1 + (j - 1) * 3]) : 0;
    o[1] = j < n - 1 ? Math.sqrt(f * b[1 + (j + 1) * 3]) : 1e9;
    return true;
  }
  return false;
}
/* DESDE y HASTA, con un sexto de octava de caída por fuera de cada borde. */
function erMascara(f, fmin, fmax) {
  const c = 1 / 6;
  if (f < fmin) { const d = Math.log2(fmin / f) / c; return d >= 1 ? 0 : 1 - d; }
  if (f > fmax) { const d = Math.log2(f / fmax) / c; return d >= 1 ? 0 : 1 - d; }
  return 1;
}
