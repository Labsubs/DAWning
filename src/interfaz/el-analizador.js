/* ============================ EL ANALIZADOR ============================
   Ocho maneras de mirar lo mismo (Labsubs, 24-dic-2026: «poder elegir entre
   otros tipos de analizadores»). Lo usan los dos programas: los medidores de
   DUSKing (DUSKING · EL ESPECTRO) y Spektra (SPEKTRA), que desde el 25-dic-2026
   son el mismo analizador («Podría actualizarse el de DAWning usando el de
   DUSKing»). Un arreglo aquí vale para los dos.

   La cuenta es una sola: la FFT de lo último que ha sonado, calibrada para que
   un tono a −12 dB se lea −12. Lo que cambia es qué se suma y cómo se pinta:

     Curva       doceavos de octava, en una línea
     Octavas     diez barras
     Tercios     treinta y una
     Notas       una barra por nota, afinadas a La = 440
     FFT         cada línea del análisis, sin sumar
     Segmentos   sextos de octava, en columnas de luces
     Cascada     la curva de los últimos tres segundos, en perspectiva
     Sonograma   el tiempo hacia abajo y el nivel en el color

   En todas las de bandas un ruido rosa sale recto; en FFT cae tres decibelios
   por octava, porque arriba hay más líneas para la misma banda.

   NOTAS mira un tramo el doble de largo (32.768 muestras) y con otra ventana,
   Hann, de lóbulo más estrecho: en los graves un semitono son dos o tres hercios
   y con el análisis de las otras vistas se juntarían cinco notas.

   La cascada y el sonograma se quedan quietos al parar, para poder mirarlos.

   CÓMO SE MIRA lo pone quien lo usa, en un objeto `AJ` que puede cambiar en
   marcha: vista, rango, ret, prom, ventana, ventanaT y cuesta. DUSKing lo guarda
   en la ventana; Spektra lo saca de sus parámetros. Con él se pide un estado,
   `nueva(AJ, sr)`, que guarda lo acumulado; `cuenta` le mete las últimas
   muestras y `dibuja` lo pinta. Aquí no se toca el motor ni la página. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { ANALIZADOR: { get: () => ANALIZADOR, enumerable: true, configurable: true } });
const F0 = 20, F1 = 20000, OCTS = Math.log2(F1 / F0), PIE = 14;       // el pie, para los números de la frecuencia
const bandas = (po, a, b, ref) => ({ po, f: Float64Array.from({ length: b - a + 1 }, (_, i) => (ref || 1000) * Math.pow(2, (a + i) / po)) });
const NOTA0 = 16;                                                      // Mi0, 20,6 Hz: la primera que cabe
const BAN = { curva: { po: 12, f: MEDIDA.FRECS }, oct: bandas(1, -5, 4), ter: bandas(3, -17, 13), not: bandas(12, NOTA0 - 69, 135 - 69, 440), seg: bandas(6, -34, 26),
  son: { po: 24, f: Float64Array.from({ length: 600 }, (_, i) => F0 * Math.pow(2, (i + 0.5) / 600 * OCTS)) } };
BAN.cas = BAN.curva;
const VISTAS = [
  ['curva', 'Curva', 'Una línea: lo que suma cada banda de un doceavo de octava'],
  ['oct', 'Octavas', 'Diez barras de una octava: el equilibrio entre graves, medios y agudos'],
  ['ter', 'Tercios', 'Treinta y una barras de un tercio de octava'],
  ['not', 'Notas', 'Una barra por nota: en qué tono está cada cosa. Las teclas negras, más apagadas'],
  ['fft', 'FFT', 'Todas las líneas del análisis, sin sumar: para encontrar un zumbido o un tono suelto'],
  ['seg', 'Segmentos', 'Columnas de luces, de un sexto de octava'],
  ['cas', 'Cascada', 'Las curvas de los últimos tres segundos, una detrás de otra: cómo se apaga cada zona'],
  ['son', 'Sonograma', 'El tiempo hacia abajo, con lo de ahora arriba, y el nivel en el color']];
const RANGOS = [48, 72, 96, 120, 144];
const RETEN = [['no', 'Sin retención', 0], ['1', 'Retención 1 s', 1], ['3', 'Retención 3 s', 3], ['10', 'Retención 10 s', 10], ['inf', 'Retención infinita', Infinity]];
const PROM = [['no', 'Sin promedio', 0], ['r', 'Promedio rápido', 0.12], ['n', 'Promedio normal', 0.4], ['l', 'Promedio lento', 2.5], ['d', 'Promedio 10 s', 10], ['t', 'Promedio total', Infinity]];
const TAMANOS = [16384, 8192, 4096, 2048], CUESTAS = [0, 1.5, 3];
const pasa = AJ => AJ.vista === 'cas' || AJ.vista === 'son';           // las que guardan lo de antes
const valor = (l, k) => l.find(x => x[0] === k)[2];
/* Las muestras que hacen falta para el análisis. La cascada y el sonograma
   llevan la suya, más corta: ahí importa más cuándo que dónde. */
const cual = AJ => pasa(AJ) ? 'ventanaT' : 'ventana';
const muestras = AJ => AJ.vista === 'not' ? 32768 : AJ[cual(AJ)];
/* ¿Sirve todavía este estado, o ha cambiado la vista, el tramo o el motor? */
const vale = (S, AJ, sr) => !!S && S.vista === AJ.vista && S.N === muestras(AJ) && S.sr === sr;

/* ---- la cuenta ---- */
const VENT = new Map();
/* `k` deja un seno a fondo de escala en 1 al sumar su lóbulo; `linea`, al leer
   sólo su línea más alta. */
function ventana(N, hann) {
  const c = N + (hann ? 'h' : 'b'); let v = VENT.get(c);
  if (!v) {
    const w = Float64Array.from({ length: N }, (_, i) => { const a = 2 * Math.PI * i / N; return hann ? 0.5 - 0.5 * Math.cos(a) : 0.42 - 0.5 * Math.cos(a) + 0.08 * Math.cos(2 * a); });
    let m = 0, q = 0; for (const x of w) { m += x; q += x * x; } m /= N; q /= N;
    VENT.set(c, v = { w, k: 1 / (q * N * N), linea: q / m / m });
  }
  return v;
}
/* Los dos canales en una sola FFT: uno en la parte real y otro en la imaginaria. */
function analiza(S, L, R) {
  const { re, im, pot } = S, { w, k } = S.v, N = S.N, d = L.length - N;
  for (let i = 0; i < N; i++) { re[i] = L[d + i] * w[i]; im[i] = R[d + i] * w[i]; }
  fft(re, im, false);
  for (let j = 1; j < N / 2; j++) { const z = N - j; pot[j] = (re[j] * re[j] + im[j] * im[j] + re[z] * re[z] + im[z] * im[z]) * k; }
}
function nueva(AJ, sr) {
  const N = muestras(AJ), b = BAN[AJ.vista], n = b ? b.f.length : N / 2, f = k => new Float64Array(k);
  return { AJ, vista: AJ.vista, N, sr, b, n, v: ventana(N, AJ.vista === 'not'), re: f(N), im: f(N), pot: f(N / 2), sum: f(N / 2 + 1), ban: f(n), niv: f(n), ret: f(n), retT: f(n), mayor: 0, seg: 0,
    cas: [], casT: 0, son: AJ.vista === 'son' ? { d: new Float32Array(600 * FILAS).fill(-200), p: 0, n: 0, t: 0 } : null };
}
const olvida = S => { if (S && S.ret) { S.ret.fill(0); S.retT.fill(0); } };
const CURVAS_CAS = 50, PASO_CAS = 60, FILAS = 240, PASO_SON = 40;      // en milisegundos
const dB = x => x > 1e-15 ? 10 * Math.log10(x) : -150;

function cuenta(S, L, R, ahora, dt, suena) {
  analiza(S, L, R);
  const { AJ, niv, ret, retT, n } = S;
  if (S.b) MEDIDA.reparte(S.pot, S.sr / S.N, S.b.f, S.b.po, S.ban, S.sum); else for (let i = 0; i < n; i++) S.ban[i] = S.pot[i] * S.v.linea;
  const T = pasa(AJ) ? 0.05 : valor(PROM, AJ.prom);
  let sube, cae;
  if (T === Infinity) { if (suena) S.seg += dt; sube = cae = suena && S.seg > 0 ? dt / S.seg : 0; }
  else { const e = x => x ? 1 - Math.exp(-dt / x) : 1; cae = e(suena ? T : Math.min(T, 0.1)); sube = e(T > 1 ? T : T / 6); }
  let mayor = 0;
  for (let i = 0; i < n; i++) { const v = S.ban[i]; niv[i] += (v - niv[i]) * (v > niv[i] ? sube : cae); if (niv[i] > mayor) mayor = niv[i]; }
  S.mayor = T === Infinity ? 0 : mayor;
  /* Lo más alto se queda el tiempo pedido y luego baja a doce decibelios por segundo. */
  const guarda = valor(RETEN, AJ.ret) * 1000, baja = Math.pow(10, -1.2 * dt);
  if (guarda && !pasa(AJ)) for (let i = 0; i < n; i++) { if (niv[i] >= ret[i]) { ret[i] = niv[i]; retT[i] = ahora; } else if (ahora - retT[i] > guarda) ret[i] *= baja; }
  if (!suena) return;
  if (S.vista === 'cas' && ahora - S.casT >= PASO_CAS) { S.casT = ahora; S.cas.push(Float32Array.from(niv, dB)); if (S.cas.length > CURVAS_CAS) S.cas.shift(); }
  if (S.son) {
    const Q = S.son; if (!Q.t || ahora - Q.t > 8 * PASO_SON) Q.t = ahora - PASO_SON;
    for (; ahora - Q.t >= PASO_SON; Q.t += PASO_SON) { for (let i = 0; i < n; i++) Q.d[Q.p * n + i] = dB(S.ban[i]); Q.p = (Q.p + 1) % FILAS; if (Q.n < FILAS) Q.n++; }
  }
}

/* Una media en doceavos, en las bandas de otra vista: la suma de lo que cae en
   cada una, con los trozos de los bordes. Se recuerda mientras no cambie. */
const JUNTAS = new WeakMap();
function enBandas(esp, S) {
  if (S.b && S.b.f === MEDIDA.FRECS) return { f: S.b.f, d: esp };
  const c = S.vista + S.N; let m = JUNTAS.get(esp); if (!m) JUNTAS.set(esp, m = {}); if (m[c]) return m[c];
  const F = MEDIDA.FRECS, n = F.length;
  if (!S.b) {                                                          // FFT: lo de cada banda, entre las líneas que le tocan
    const paso = Math.pow(2, 1 / 24) - Math.pow(2, -1 / 24), l = S.sr / S.N * S.v.linea;
    return m[c] = { f: F, d: Array.from(esp, (v, i) => v - 10 * Math.log10(Math.max(1, F[i] * paso / l))) };
  }
  const p = Array.from(esp, v => Math.pow(10, v / 10)), a = [0]; p.forEach((v, i) => a.push(a[i] + v));
  const en = x => { x = clamp(x, 0, n); const i = Math.min(n - 1, Math.floor(x)); return a[i] + (x - i) * p[i]; };
  return m[c] = { f: S.b.f, d: Array.from(S.b.f, f => { const x = 12 * Math.log2(f / F[0]) + 0.5, k = 6 / S.b.po; return dB(en(x + k) - en(x - k)); }) };
}

/* La banda más alta, o la línea; por debajo de 20 Hz no se dibuja y no cuenta. */
function masAlta(S) {
  const x = S.son ? S.ban : S.niv; let k = S.b ? 0 : Math.ceil(F0 * S.N / S.sr); for (let i = k + 1; i < S.n; i++) if (x[i] > x[k]) k = i;
  return k;
}

/* ---- el dibujo ---- */
const REJ = [[20], [30], [40], [50, '50'], [60], [70], [80], [90], [100, '100'], [200, '200'], [300], [400], [500, '500'], [600], [700], [800], [900], [1000, '1k'], [2000, '2k'], [3000], [4000], [5000, '5k'], [6000], [7000], [8000], [9000], [10000, '10k'], [20000]];
const REJ_NOTAS = Array.from({ length: 10 }, (_, i) => [440 * Math.pow(2, (12 * (i + 1) - 69) / 12), 'C' + i]).slice(1);
const herz = (a, b) => { const k = (b || a) >= 1000, n = x => DK.num(k ? x / 1000 : x, k ? 2 : x < 100 && !b ? 1 : 0); return (b ? n(a) + '–' + n(b) : n(a)) + (k ? ' kHz' : ' Hz'); };
const nota = f => noteName(Math.round(69 + 12 * Math.log2(f / 440)));
const letra = (g, s, x, y, col, al) => DK.lienzos.letra(g, s, x, y, col, al);

/* El dibujo entero, en `w`×`h`; devuelve quién sabe leer lo que hay en un punto.
     viva     hay algo que enseñar ahora mismo
     total    el promedio total, que se queda al parar
     media    una media guardada, en doceavos, en lugar de lo que suena
     disco    otra, en línea de puntos por encima
     techo    a cuántos decibelios está el borde de arriba
     color, linea   el del relleno y el del trazo
     cenido   el relleno se apaga desde lo más alto que se ve y no desde el borde:
              una pista suena mucho más floja que un disco y se quedaría sin él */
function dibuja(g, S, { w, h, viva, total, media: gm, disco, techo = 0, color, linea, cenido }) {
  const AJ = S.AJ, h1 = h - PIE, A = techo - AJ.rango, C = { color, linea, techo, A, rango: AJ.rango };
  const X = f => Math.log2(f / F0) / OCTS * w, F = xx => F0 * Math.pow(2, xx / w * OCTS), Y = v => (techo - v) / AJ.rango * h1;
  g.fillStyle = DK.lienzos.fondo(); g.fillRect(0, 0, w, h); g.font = '10px ' + TEMA.mono;
  const cu = f => AJ.cuesta * Math.log2(f / 1000);
  const ejeF = (XX, y0) => (S.vista === 'not' ? REJ_NOTAS : REJ).forEach(([f, s]) => { const xx = Math.round(XX(f)) + 0.5; g.globalAlpha = s ? 0.55 : 0.25; g.fillStyle = TEMA.n3; if (y0 != null) g.fillRect(xx - 0.5, y0, 1, h1 - y0); g.globalAlpha = 1; if (s) letra(g, s, xx, h - 3, TEMA.inkDim, 'center'); });
  if (S.vista === 'cas') return cascada(g, S, w, h1, ejeF, C);
  if (S.vista === 'son') return sonograma(g, S, w, h1, ejeF, F, C);
  ejeF(X, 0);
  const paso = h1 / AJ.rango * 12 < 17 ? 24 : 12, alto = Math.ceil(techo / paso) * paso - paso, raya = f => { for (let v = alto; v > A; v -= paso) f(v, Math.round(Y(v))); };
  raya((v, y) => { g.globalAlpha = 0.55; g.fillStyle = TEMA.n3; g.fillRect(0, y, w, 1); g.globalAlpha = 1; });
  const mm = gm && enBandas(gm, S), val = mm ? i => mm.d[i] : viva || total ? i => dB(S.niv[i]) : null, dm = S.disco = disco && enBandas(disco, S), hayR = AJ.ret !== 'no' && (viva || AJ.ret === 'inf');
  C.y0 = cenido && !mm ? clamp(Y(dB(S.niv[masAlta(S)])), 0, h1 - 24) : 0;
  g.save(); g.beginPath(); g.rect(0, 0, w, h1); g.clip(); g.lineJoin = 'round';
  const lee = S.vista === 'curva' || S.vista === 'fft' ? lineas(g, S, { w, h1, X, F, Y, cu, val, mm, dm, hayR, C }) : barras(g, S, { w, h1, X, Y, cu, val, mm, dm, hayR, C });
  g.restore(); raya((v, y) => letra(g, DK.num(v, 0), w - 4, y + 11, val ? TEMA.inkMed : TEMA.inkDim, 'right'));
  return lee;
}
const degradado = (g, h, c, y0) => { const gr = g.createLinearGradient(0, y0 || 0, 0, h); gr.addColorStop(0, c); gr.addColorStop(1, 'transparent'); return gr; };
const trazo = (g, c, gr, al) => { g.globalAlpha = al || 1; g.strokeStyle = c; g.lineWidth = gr; g.stroke(); g.globalAlpha = 1; };
const media = g => { g.setLineDash([5, 4]); trazo(g, TEMA.n9, 1.4); g.setLineDash([]); };

/* Curva y FFT. En FFT, cada píxel lleva la línea más alta de las que le caen;
   en los graves, donde hay menos líneas que píxeles, va de una a otra. */
function lineas(g, S, { w, h1, X, F, Y, cu, val, mm, dm, hayR, C }) {
  const de = (f, d) => { g.beginPath(); for (let i = 0; i < f.length; i++) g.lineTo(X(f[i]), Math.min(h1 + 2, Y(d(i) + cu(f[i])))); };
  const df = S.sr / S.N, fina = p => xx => {
    const a = F(xx) / df, b = F(xx + 1) / df, j0 = Math.ceil(a), j1 = Math.min(S.n - 1, Math.floor(b)); let v = 0;
    if (j1 >= j0) { for (let j = j0; j <= j1; j++) if (p[j] > v) v = p[j]; return dB(v); }
    const c = (a + b) / 2, j = Math.floor(c); return dB(p[j]) + (dB(p[j + 1]) - dB(p[j])) * (c - j);
  };
  const porPx = p => { const v = fina(p); g.beginPath(); for (let xx = 0; xx <= w; xx++) g.lineTo(xx, Math.min(h1 + 2, Y(v(xx) + cu(F(xx + 0.5))))); };
  const viva = p => S.b ? de(S.b.f, i => dB(p[i])) : porPx(p);
  if (val) {
    const pinta = mm ? () => de(mm.f, val) : () => viva(S.niv);
    pinta(); g.lineTo(w + 9, h1 + 9); g.lineTo(-9, h1 + 9); g.closePath(); g.globalAlpha = mm ? 0.35 : 0.6; g.fillStyle = degradado(g, h1, C.color, C.y0); g.fill(); g.globalAlpha = 1;
    pinta(); trazo(g, C.linea, S.b || mm ? 1.4 : 1);
  }
  if (hayR) { viva(S.ret); trazo(g, C.linea, 1, 0.6); }
  if (dm) { de(dm.f, i => dm.d[i]); media(g); }
  return (xx) => {
    const f = F(xx), i = clamp(Math.round(12 * Math.log2(f / MEDIDA.FRECS[0])), 0, MEDIDA.FRECS.length - 1);
    return { x: xx, f: herz(f), nota: nota(f), v: !val ? null : mm ? mm.d[i] : S.b ? dB(S.niv[i]) : fina(S.niv)(xx) };
  };
}

/* Octavas, tercios, notas y segmentos. */
function barras(g, S, { w, h1, X, Y, cu, val, mm, dm, hayR, C }) {
  const { f, po } = S.b, n = f.length, r = Math.pow(2, 0.5 / po), hueco = S.vista === 'seg' ? 2 : 1, alto = v => clamp(Y(v), 0, h1);
  const x0 = i => Math.max(0, Math.round(X(f[i] / r))), x1 = i => Math.min(w, Math.round(X(f[i] * r)) - hueco), negra = i => S.vista === 'not' && [1, 3, 6, 8, 10].includes((NOTA0 + i) % 12);
  if (val) {
    const caja = q => { g.beginPath(); for (let i = 0; i < n; i++) if (q == null || negra(i) === q) { const y = alto(val(i) + cu(f[i])); if (y < h1) g.rect(x0(i), y, x1(i) - x0(i), h1 - y); } };
    const gr = degradado(g, h1 * 1.25, C.color, C.y0), k = mm ? 0.6 : 1;
    if (S.vista === 'seg') { caja(); g.globalAlpha = k; g.fillStyle = C.color; g.fill(); }
    else (S.vista === 'not' ? [false, true] : [null]).forEach(q => { caja(q); g.globalAlpha = k * (q ? 0.16 : 0.3); g.fillStyle = C.color; g.fill(); g.globalAlpha = k * (q ? 0.42 : 0.75); g.fillStyle = gr; g.fill(); });
    g.globalAlpha = 1;
    if (S.vista !== 'seg') { g.fillStyle = C.linea; for (let i = 0; i < n; i++) { const y = alto(val(i) + cu(f[i])); if (y < h1) g.fillRect(x0(i), y, x1(i) - x0(i), 1.5); } }
  }
  if (S.vista === 'seg') {
    /* Las luces: la columna entera, y encima las rayas que la parten. Las que no
       están encendidas se adivinan. */
    const paso = [1, 1.5, 2, 3, 6].find(d => d / C.rango * h1 >= 4) || 6, k = paso / C.rango * h1;
    g.globalAlpha = 0.35; g.fillStyle = TEMA.n2; for (let i = 0; i < n; i++) g.fillRect(x0(i), 0, x1(i) - x0(i), val ? alto(val(i) + cu(f[i])) : h1);
    g.globalAlpha = 1; g.fillStyle = DK.lienzos.fondo(); for (let y = 0; y < h1; y += k) g.fillRect(0, y, w, 1.2);
  }
  if (hayR) { g.fillStyle = C.linea; for (let i = 0; i < n; i++) { const y = alto(dB(S.ret[i]) + cu(f[i])); if (y < h1) g.fillRect(x0(i), Math.max(0, y - 1), x1(i) - x0(i), 2); } }
  if (dm) { g.beginPath(); for (let i = 0; i < n; i++) { const y = Y(dm.d[i] + cu(f[i])); g.lineTo(X(f[i] / r), y); g.lineTo(X(f[i] * r), y); } media(g); }
  return xx => { const i = clamp(Math.round(po * (Math.log2(F0 / f[0]) + xx / w * OCTS)), 0, n - 1);
    return { x: (x0(i) + x1(i)) / 2, a: x0(i), b: x1(i), f: herz(f[i] / r, f[i] * r), nota: S.vista === 'not' ? noteName(NOTA0 + i) : '', v: val ? val(i) : null }; };
}

/* La cascada: la de ahora, delante; las de antes se van hacia arriba y a la
   derecha. Cada una tapa lo que tiene detrás. */
const vacia = (g, w, h1) => { g.font = '12px ' + getComputedStyle(document.body).fontFamily; letra(g, T('Se dibuja mientras suena'), w / 2, h1 / 2, TEMA.inkDim, 'center'); };
function cascada(g, S, w, h1, ejeF, C) {
  const W = w * 0.86, alto = h1 * 0.5, dx = w - W - 6, dy = h1 - alto - 8, X = f => Math.log2(f / F0) / OCTS * W, f = S.b.f, K = S.cas.length;
  ejeF(X); g.lineWidth = 1; g.strokeStyle = TEMA.n3; g.globalAlpha = 0.6; g.beginPath(); REJ.forEach(([q, s]) => { if (s) { g.moveTo(X(q), h1); g.lineTo(X(q) + dx, h1 - dy); } }); g.stroke(); g.globalAlpha = 1;
  if (!K) { vacia(g, w, h1); return null; }
  const y = v => alto * clamp((v - C.A) / C.rango, 0, 1);
  S.cas.forEach((c, k) => {
    const e = (K - 1 - k) / (CURVAS_CAS - 1), x0 = dx * e, y0 = h1 - dy * e, linea = () => { g.beginPath(); for (let i = 0; i < f.length; i++) g.lineTo(x0 + X(f[i]), y0 - y(c[i])); };
    linea(); g.lineTo(x0 + W, y0); g.lineTo(x0, y0); g.closePath(); g.globalAlpha = 1; g.fillStyle = DK.lienzos.fondo(); g.fill();
    g.globalAlpha = 0.3 * (1 - e) + 0.04; g.fillStyle = C.color; g.fill();
    linea(); trazo(g, C.linea, k === K - 1 ? 1.6 : 1, k === K - 1 ? 1 : 0.62 * (1 - e) + 0.1);
  });
  return xx => { if (xx > W) return null; const q = F0 * Math.pow(2, xx / W * OCTS), i = clamp(Math.round(12 * Math.log2(q / f[0])), 0, f.length - 1); return { x: xx, f: herz(q), nota: nota(q), v: S.cas[K - 1][i] }; };
}

/* El sonograma: una fila cada 40 ms, casi diez segundos. */
/* Del fondo al acento, y del acento a la tinta. La subida no es recta: lo flojo
   se queda oscuro y los golpes se despegan. */
const COL = new Map();
function colores(color) {
  const f = DK.lienzos.fondo(), k = f + color + TEMA.n9; if (COL.has(k)) return COL.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 1; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = f; g.fillRect(0, 0, 256, 1);
  for (let i = 0; i < 256; i++) { const x = i / 255; g.globalAlpha = Math.min(1, Math.pow(x / 0.8, 2)); g.fillStyle = color; g.fillRect(i, 0, 1, 1); if (x > 0.8) { g.globalAlpha = (x - 0.8) / 0.2; g.fillStyle = TEMA.n9; g.fillRect(i, 0, 1, 1); } }
  const d = new Uint32Array(g.getImageData(0, 0, 256, 1).data.buffer); if (COL.size > 20) COL.clear(); COL.set(k, d); return d;
}
let IMG = null;
function sonograma(g, S, w, h1, ejeF, F, C) {
  const Q = S.son, n = S.n, X = f => Math.log2(f / F0) / OCTS * w;
  if (!IMG) { const c = document.createElement('canvas'); c.width = n; c.height = FILAS; const cg = c.getContext('2d'), d = cg.createImageData(n, FILAS); IMG = { c, cg, d, p: new Uint32Array(d.data.buffer) }; }
  const col = colores(C.color), k = 255 / C.rango;
  for (let r = 0; r < FILAS; r++) { const a = ((Q.p - 1 - r + 2 * FILAS) % FILAS) * n, b = r * n; for (let i = 0; i < n; i++) { const v = (Q.d[a + i] - C.A) * k; IMG.p[b + i] = col[v <= 0 ? 0 : v >= 255 ? 255 : v | 0]; } }
  IMG.cg.putImageData(IMG.d, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(IMG.c, 0, 0, w, h1); ejeF(X, 0);
  if (!Q.n) { vacia(g, w, h1); return null; }
  for (let s = 2; s < FILAS * PASO_SON / 1000; s += 2) { const y = Math.round(s * 1000 / PASO_SON / FILAS * h1); g.globalAlpha = 0.5; g.fillStyle = TEMA.n3; g.fillRect(0, y, w, 1); g.globalAlpha = 1; letra(g, '−' + s + ' s', w - 4, y - 4, TEMA.inkDim, 'right'); }
  return (xx, yy) => { const i = clamp(Math.floor(xx / w * n), 0, n - 1), r = clamp(Math.floor(yy / h1 * FILAS), 0, FILAS - 1), v = Q.d[((Q.p - 1 - r + 2 * FILAS) % FILAS) * n + i]; const f = F(xx);
    return { x: xx, f: herz(f), nota: nota(f), v: v > -199 ? v : null, mas: r ? T('hace {x} s').replace('{x}', DK.num(r * PASO_SON / 1000, 1)) : '' }; };
}

/* ---- la lectura ---- La cruz va con el ratón; las cifras, de la banda. */
function lectura(g, [xx, yy], lee, w, h) {
  const h1 = h - PIE;
  if (xx < 0 || xx > w || yy < 0 || yy > h1) return '';
  const d = lee(xx, yy); if (!d) return '';
  g.globalAlpha = 0.55; g.fillStyle = TEMA.n9; if (d.a == null) g.fillRect(Math.round(d.x), 0, 1, h1); else { g.globalAlpha = 0.13; g.fillRect(d.a, 0, Math.max(1, d.b - d.a), h1); g.globalAlpha = 0.55; }
  g.fillRect(0, Math.round(yy), w, 1); g.globalAlpha = 1;
  const s = [d.f, d.nota, d.v == null || d.v <= -149 ? '−∞ dB' : DK.num(d.v, 1) + ' dB', d.mas].filter(Boolean).join('  ·  ');
  g.font = '11px ' + TEMA.mono; const a = g.measureText(s).width + 16, x = clamp(d.x + 12 + a > w ? d.x - 12 - a : d.x + 12, 2, Math.max(2, w - a - 2)), y = yy < 34 ? yy + 10 : yy - 30;
  g.fillStyle = TEMA.n1; g.strokeStyle = TEMA.n5; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, a, 21, 5); g.fill(); g.stroke();
  letra(g, s, x + 8, y + 15, TEMA.ink); return s;
}

/* Lo más alto de lo que se ve: dónde está y cuánto marca, ya escrito. */
function cima(S) {
  const k = masAlta(S), m = (S.son ? S.ban : S.niv)[k];
  const f = S.b ? S.b.f[k] : k * S.sr / S.N;
  return { f: S.vista === 'not' ? noteName(NOTA0 + k) : herz(f), v: m > 1e-15 ? DK.num(dB(m), 1) + ' dB' : '−∞ dB' };
}
const ANALIZADOR = { VISTAS, RANGOS, RETEN, PROM, TAMANOS, CUESTAS, pasa, cual, muestras, vale, nueva, cuenta, olvida, dibuja, lectura, cima };
})(); // ── fin de los nombres propios
