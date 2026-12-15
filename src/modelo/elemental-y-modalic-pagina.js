(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { bndResp, shvMag, pdFichaInst, pdFichaMidi, rotFase1, eqlTipo, eqlBandaX, eqlEnCanal });
Object.defineProperties(globalThis, { BND_ROT: { get: () => BND_ROT, enumerable: true, configurable: true }, EQL_N: { get: () => EQL_N, enumerable: true, configurable: true }, EQL_TIPOS: { get: () => EQL_TIPOS, enumerable: true, configurable: true }, EQL_CANALES: { get: () => EQL_CANALES, enumerable: true, configurable: true }, eqlBanda: { get: () => eqlBanda, set: v => { eqlBanda = v; }, enumerable: true, configurable: true }, eqlNeutra: { get: () => eqlNeutra, set: v => { eqlNeutra = v; }, enumerable: true, configurable: true }, eqlMag: { get: () => eqlMag, set: v => { eqlMag = v; }, enumerable: true, configurable: true } });
const BND_ROT = ['PB', '125', '175', '250', '350', '500', '700', '1K', '1K4', '2K', '2K8', '4K', '5K6', 'PA'];
/* La suma del banco en `f` con unos niveles lineales `g[14]`, compleja y con
   BND_COMP: lo que dibuja el visor. */
function bndResp(co, g, f, sr) {
  const w = 2 * Math.PI * f / sr, a = [0, 0], b = [0, 0];
  let re = 0, im = 0;
  for (let i = 0; i < BND_N; i++) {
    if (!g[i]) continue;
    eqfResp(co, i * 10, w, a); eqfResp(co, i * 10 + 5, w, b);
    const k = g[i] * BND_POL[i] * BND_COMP;
    re += k * (a[0] * b[0] - a[1] * b[1]); im += k * (a[0] * b[1] + a[1] * b[0]);
  }
  return [re, im];
}
/* La respuesta compleja del SVF analógico en Ω = tan(πf/fs)/tan(πfc/fs):
   paso bajo 1/(1 − Ω² + jkΩ), paso alto −Ω²/(1 − Ω² + jkΩ). */
function shvSec(lado, k, W, r) {
  const dr = 1 - W * W, di = k * W, d = dr * dr + di * di;
  const nr = lado < 0 ? 1 : -W * W;
  r[0] = nr * dr / d; r[1] = -nr * di / d;
  return r;
}
/* La magnitud del filtro entero, con el fundido de la zona muerta dentro:
   lo que dibuja el visor. `p` son los mandos de la ficha. */
function shvMag(p, f, sr) {
  const e = shvEstado((+p.f || 0) / 100, sr), K = shvK((+p.res || 0) / 100, e.r);
  const W = Math.tan(Math.PI * Math.min(f, 0.49 * sr) / sr) / Math.tan(Math.PI * e.fc / sr);
  const a = [0, 0], b = [0, 0];
  let re, im;
  if (+p.pend > 0.5) {
    shvSec(e.lado, K[1], W, a); shvSec(e.lado, K[2], W, b);
    re = a[0] * b[0] - a[1] * b[1]; im = a[0] * b[1] + a[1] * b[0];
  } else { shvSec(e.lado, K[0], W, a); re = a[0]; im = a[1]; }
  re = 1 - e.w + e.w * re; im = e.w * im;
  return Math.sqrt(re * re + im * im);
}
/* La ficha de PdSynth y PdDrums (ver INSTS): la de PdFX con el volumen y
   sin entrada. */
function pdFichaInst(n, resumen, resumenEn, cual) {
  const p = [
    { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 }
  ];
  for (let i = 1; i <= PD_MACROS; i++) p.push({ k: 'm' + i, n: 'Macro ' + i, min: 0, max: 1, d: 0.5 });
  p.push({ k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB' });
  return {
    resumen, resumenEn, n, p,
    layout: () => [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) },
      { t: 'SALIDA', cols: [['vol']] }
    ],
    build(ctx, host, dev) { return pdBuild(ctx, host, dev, cual || true); }
  };
}
/* La ficha de PdMIDI (ver MIDIFX): un Pd sin audio en el hilo principal. */
function pdFichaMidi() {
  const p = [
    { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
    { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 }
  ];
  for (let i = 1; i <= PD_MACROS; i++) p.push({ k: 'm' + i, n: 'Macro ' + i, min: 0, max: 1, d: 0.5 });
  return {
    resumen: 'Pure Data dentro: un parche de Pd como efecto MIDI', resumenEn: 'Pure Data inside: a Pd patch as a MIDI effect',
    n: 'PdMIDI', cat: 'util', p,
    layout: [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) }
    ],
    fn(d, notes, a, b, P) { return pdMidiVentana(d, notes, a, b, P); }
  };
}
/* La fase de UNA etapa en `f`, en radianes, sin desenrollar (−π…π). */
function rotFase1(co, f, sr) {
  const w = 2 * Math.PI * f / sr, r = [0, 0];
  eqfResp([co[0], co[1], 1, co[1], co[0]], 0, w, r);
  return Math.atan2(r[1], r[0]);
}

/* -------------------------------------------------------------- EQLIBRUM --
   Ecualizador paramétrico de ocho bandas de FASE LINEAL, con cada banda en
   ESTÉREO, en el MEDIO o en los LADOS. La curva se convierte en un filtro FIR
   simétrico —una respuesta al impulso que es su propio espejo— y por eso no
   gira la fase de nada: un realce no corre los graves respecto a los agudos,
   cosa que hace cualquier ecualizador de los de siempre, y sumar una pista
   ecualizada con su original no hace peine.
   · EL PRECIO ES LA LATENCIA, y es FIJA: la mitad del filtro. 8191 coeficientes
     a 44,1 y 48 kHz —4095 muestras, 93 y 85 ms— y 16383 a 88,2 y 96, para que
     la resolución en graves sea la misma. La compensación de latencia de la
     casa la absorbe; al tocar en directo se nota.
   · Y EL OTRO PRECIO, el preeco: un realce estrecho en graves, al ser
     simétrico, suena también ANTES del golpe. Es lo que tiene la fase lineal.
   · Y EL TERCERO, la resolución: lo muy estrecho en graves no cabe en 8191
     coeficientes. Una campana de +12 dB a 100 Hz con Q 8 llega a +11; a 40 Hz
     con Q 18, a +4,5. La guía lo dice.
   · LAS CURVAS son las analógicas de siempre —campana, estantes, pasos de 12,
     24 y 48 dB, muesca— evaluadas tal cual, sin la bilineal: en fase lineal no
     hay que imitar un biquad, y así una campana a 16 kHz no se aplasta contra
     Nyquist.
   · `eqlTipo(i)` dice qué mandos tiene cada tipo: una muesca no tiene ganancia
     y un paso de 24 dB no tiene Q (es un Butterworth), y un mando que no hace
     nada no se enseña.
   ------------------------------------------------------------------------- */
const EQL_N = 8;
/* Los tipos van en INGLÉS también con la interfaz en castellano, como los
   SHELF y BELL del EQ4: es como se llaman en cualquier ecualizador. Pedido
   por Lord Labsubs. */
const EQL_TIPOS = ['BELL', 'LOW SHELF', 'HIGH SHELF', 'HIGH PASS 12', 'HIGH PASS 24', 'HIGH PASS 48',
  'LOW PASS 12', 'LOW PASS 24', 'LOW PASS 48', 'NOTCH'];
const EQL_CANALES = ['ESTÉREO', 'MEDIO', 'LADOS'];
function eqlTipo(t) {
  t = Math.max(0, Math.min(EQL_TIPOS.length - 1, Math.round(+t) || 0));
  return { gan: t <= 2, q: t <= 3 || t === 6 || t === 9, orden: t === 4 || t === 7 ? 4 : t === 5 || t === 8 ? 8 : 2 };
}
/* La magnitud LINEAL de una banda en `f`. `eqlBandaX` es la cuenta, con
   x = f/f0 y A = 10^(g/40) ya hechos: el diseño del filtro la llama dieciséis
   mil veces por banda y no rehace la potencia en cada una. */
function eqlBandaX(t, x, A, Q) {
  const x2 = x * x;
  const mod = (nr, ni, dr, di) => Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
  switch (t) {
    case 0: return mod(1 - x2, x * A / Q, 1 - x2, x / (A * Q));
    case 1: { const r = Math.sqrt(A) * x / Q; return A * mod(A - x2, r, 1 - A * x2, r); }
    case 2: { const r = Math.sqrt(A) * x / Q; return A * mod(1 - A * x2, r, A - x2, r); }
    case 3: return mod(-x2, 0, 1 - x2, x / Q);
    case 4: return 1 / Math.sqrt(1 + 1 / (x2 * x2 * x2 * x2));
    case 5: { const y = x2 * x2 * x2 * x2; return 1 / Math.sqrt(1 + 1 / (y * y)); }
    case 6: return mod(1, 0, 1 - x2, x / Q);
    case 7: return 1 / Math.sqrt(1 + x2 * x2 * x2 * x2);
    case 8: { const y = x2 * x2 * x2 * x2; return 1 / Math.sqrt(1 + y * y); }
    default: return mod(1 - x2, 0, 1 - x2, x / Q);
  }
}
function eqlBanda(t, f0, g, q, f) {
  return eqlBandaX(Math.round(+t) || 0, f / Math.max(1, f0), Math.pow(10, (+g || 0) / 40), Math.max(0.05, +q || 0.71));
}
/* Una banda que no cambia nada: apagada, o de las que llevan ganancia con la
   ganancia a cero. Con todas así el filtro es un impulso y se lo salta. */
function eqlNeutra(p, i) {
  if (+p['on' + i] < 0.5) return true;
  return eqlTipo(p['t' + i]).gan && Math.abs(+p['g' + i] || 0) < 1e-4;
}
/* ¿Le toca a esta banda el canal `c` (0 el medio, 1 los lados)? */
function eqlEnCanal(p, i, c) { const k = Math.round(+p['c' + i] || 0); return k === 0 || k === c + 1; }
/* La curva de un canal en `f`, lineal: el producto de sus bandas. */
function eqlMag(p, f, c) {
  let m = 1;
  for (let i = 1; i <= EQL_N; i++) {
    if (eqlNeutra(p, i) || !eqlEnCanal(p, i, c)) continue;
    m *= eqlBanda(p['t' + i], +p['f' + i], +p['g' + i], +p['q' + i], f);
  }
  return m;
}
})(); // ── fin de los nombres propios
