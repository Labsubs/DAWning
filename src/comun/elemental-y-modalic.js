/* ============================================================================
   ELEMENTAL Y MODALIC · lo que comparten el hilo principal y el worklet
   El motor de Elements (ver ELEMENTAL · EL MOTOR, en el worklet) va SIEMPRE a
   32 kHz, que es a lo que va el módulo, en bloques de 16 muestras. Modalic,
   que lo usa como efecto, tiene que llegar a él desde la frecuencia del
   proyecto y volver, y eso retrasa lo mojado: `modalicLatencia(sr)` es ese
   retraso en muestras ENTERAS del proyecto, la misma cuenta a los dos lados
   —el worklet alinea lo mojado con ella y la ficha la declara a la PDC—.
     · la conversión es la de PeakDrums y CloudVerb (`pkdTablaSRC`): la mitad
       del sinc de ida y la de vuelta, de 64 coeficientes por paso;
     · más el bloque de 16 del motor, que sólo sale entero;
     · a 32 kHz no hay conversión y el bloque cae dentro del cuanto: cero.
   ========================================================================== */
const ELM_FS = 32000, ELM_N = 16;
function modalicLatencia(sr) {
  sr = sr || 48000;
  if (Math.abs(sr - 32000) < 0.5) return 0;
  const pd = sr / 32000;
  const medio = paso => (Math.ceil(64 * Math.max(1, paso) / 2) * 2) >> 1;
  const D = Math.ceil(medio(1 / pd) + medio(pd) / pd) + 3 + 16;
  return Math.ceil(D * pd);
}
/* ============================================================================
   LXRDRUMS · constantes compartidas hilo principal ↔ worklet
   El motor del LXR-02 de Erica Synths compilado (ver LXRDRUMS · EL MOTOR, en
   el worklet). Lo que el panel y el procesador tienen que leer igual vive
   aquí y se inyecta al worklet, como las tablas de PeakDrums y SPSDrums:
     · LXR_KIT, el kit de fábrica del aparato —`initKit.c`, repartido como lo
       reparte `preset_init()`—: el valor de cada uno de sus 247 parámetros de
       sonido, de 0 a 127, en el número de parámetro del LXR (`Parameters.h`);
     · LXR_MT, la tabla de destinos de modulación del menú del aparato
       (`modTargets` de `menu/Cc2Text.c`): un destino se guarda como el ÍNDICE
       en esta tabla, igual que en un kit del LXR, y lo que se le pasa al motor
       es el parámetro que hay en esa casilla;
     · qué pad toca cada nota.
   Los números son datos del aparato y de sus kits: no se renumeran.
   Las tablas las saca `_fuentes/lxr-wasm/tablas/gen.py` del código del LXR.
   ========================================================================== */
const LXR_FS = 44140;            // la frecuencia de muestreo del aparato (REAL_FS)
const LXR_FIN = 247;             // END_OF_SOUND_PARAMETERS
const LXR_KIT = [0,0,0,0,1,0,4,0,31,63,41,63,58,63,45,64,127,63,50,63,0,0,0,0,0,0,0,127,61,0,0,0,0,56,127,127,127,127,127,127,127,68,104,0,0,0,0,0,0,0,21,0,13,0,3,0,10,0,107,0,5,17,46,11,4,10,0,6,0,0,26,93,7,14,44,14,127,81,22,10,14,15,0,0,0,0,0,0,127,127,127,127,127,127,63,63,63,0,0,63,63,63,63,63,63,63,63,63,127,127,127,127,127,127,127,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const LXR_MT = [0,114,8,9,1,228,49,50,62,70,78,74,149,143,137,82,83,20,134,203,197,209,37,43,191,128,115,179,121,155,173,185,88,94,108,102,238,239,240,241,10,11,2,229,51,52,63,71,79,75,150,144,138,84,85,21,135,204,198,210,38,44,192,129,116,180,122,156,174,186,89,95,109,103,238,239,240,241,12,13,3,230,53,54,64,72,80,76,151,145,139,86,87,22,136,205,199,211,39,45,193,130,117,181,123,157,175,187,90,96,110,104,238,239,240,241,14,15,27,28,4,231,55,56,68,65,73,81,77,152,146,140,206,200,212,40,46,194,131,118,182,124,158,176,188,91,99,111,105,238,239,240,241,16,17,6,232,57,58,69,66,153,147,141,29,30,31,32,23,24,207,201,213,41,47,195,132,119,183,125,159,177,189,92,100,112,106,238,239,240,241,18,19,7,233,59,60,61,67,154,148,142,33,34,35,36,25,26,208,202,214,42,48,196,133,120,184,126,160,178,190,93,101,113,107,238,239,240,241];
/* Los primeros parámetros de los dos bloques de destinos: VEL_DEST_1…6 y
   TARGET_LFO1…6 guardan un índice de LXR_MT, no un valor. */
const LXR_P_VELDEST = 149, LXR_P_LFODEST = 167;
/* Los siete pads, en el orden de los botones del aparato: las voces 1, 2 y 3
   (de fábrica, un bombo y dos toms), la caja, el platillo y el charles, que
   es UNA voz con dos golpes —cerrado y abierto—, como en el LXR. Van en las
   notas de General MIDI de lo que suenan de fábrica. */
const LXR_NOTAS = [36, 45, 50, 38, 49, 42, 46];
/* Y las vecinas de General MIDI, para que un archivo de batería suene sin
   reasignar: el otro bombo, los toms, la caja eléctrica, el aro y las palmas
   en la caja, los platos en el platillo y el charles de pedal en el cerrado. */
const LXR_ALIAS = { 35: 0, 41: 1, 43: 1, 47: 2, 48: 2, 37: 3, 39: 3, 40: 3, 51: 4, 52: 4, 53: 4, 55: 4, 57: 4, 59: 4, 44: 5 };
/* El pad de una nota (0…6), o −1. El 6 es el charles abierto. */
function lxrIndice(nota) {
  const n = Math.round(nota), i = LXR_NOTAS.indexOf(n);
  if (i >= 0) return i;
  const a = LXR_ALIAS[n];
  return a === undefined ? -1 : a;
}
/* La VOZ del aparato que suena con una nota (0…5): los dos charles son la
   misma voz. Es lo que sale por su propia salida para una Drum Aux. */
function lxrVoz(nota) { const i = lxrIndice(nota); return i < 0 ? -1 : Math.min(5, i); }

/* ============================================================================
   EQ Y FILTROS · lo que comparten la interfaz y el worklet
   Bandito, Shavr, RotEQ y EQlibrum, los cuatro que entraron en la categoría
   Ecualización y filtros (1-nov-2026, a petición de Lord Labsubs). Viaja al
   worklet por `WORKLET_SRC`, como lo de Vamp y Jupiter: lo que dibuja cada
   visor sale de las MISMAS cuentas que suenan, y no de una copia parecida.
   Nada de aquí usa `clamp` ni nada del hilo principal: el worklet no lo tiene.
   ========================================================================== */

/* --- Un biquad analógico, por la bilineal ---
   H(s) = (n2·s² + n1·s + n0) / (s² + d1·s + d0), con s = c·(1 − z⁻¹)/(1 + z⁻¹)
   y c = 2·fs. Escribe en `o` desde `i` [b0, b1, b2, a1, a2], ya divididos por
   a0. Las frecuencias se PREDEFORMAN antes de llamar (`eqfW`), así que lo que
   cae en su sitio es la frecuencia que se pidió y no una corrida hacia abajo. */
function eqfBilineal(n2, n1, n0, d1, d0, c, o, i) {
  const c2 = c * c, a0 = c2 + d1 * c + d0;
  o[i] = (n2 * c2 + n1 * c + n0) / a0;
  o[i + 1] = (2 * n0 - 2 * n2 * c2) / a0;
  o[i + 2] = (n2 * c2 - n1 * c + n0) / a0;
  o[i + 3] = (2 * d0 - 2 * c2) / a0;
  o[i + 4] = (c2 - d1 * c + d0) / a0;
}
/* La frecuencia angular analógica que la bilineal lleva a `f`. Con un tope en
   el 45 % de la de muestreo: por encima la tangente se dispara. */
function eqfW(f, sr) { return 2 * sr * Math.tan(Math.PI * Math.min(f, 0.45 * sr) / sr); }
/* La respuesta COMPLEJA de un biquad digital en `w`, en radianes por muestra:
   [re, im] en `r`. La usan los visores para sumar bandas con su fase, que es
   lo que hace el motor. */
function eqfResp(o, i, w, r) {
  const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const nr = o[i] + o[i + 1] * c1 + o[i + 2] * c2, ni = -(o[i + 1] * s1 + o[i + 2] * s2);
  const dr = 1 + o[i + 3] * c1 + o[i + 4] * c2, di = -(o[i + 3] * s1 + o[i + 4] * s2);
  const d = dr * dr + di * di;
  r[0] = (nr * dr + ni * di) / d; r[1] = (ni * dr - nr * di) / d;
  return r;
}

/* --------------------------------------------------------------- BANDITO --
   El banco de filtros fijos al modo del Moog 914: doce bandas a media octava
   de 125 Hz a 5,6 kHz —las del panel del aparato—, un paso bajo por debajo y
   un paso alto por encima. EL ÍNDICE ES LO QUE GUARDA EL PROYECTO (los
   niveles `l1`…`l14` y los bits de cada paso del patrón): no se reordena.
   · Cada banda es un PASO BANDA DE CUARTO ORDEN —la transformación de un
     Butterworth de dos polos—, dos biquads en cascada; el paso bajo y el paso
     alto, Butterworth de cuarto orden. Con dos polos por banda la suma de las
     catorce a 0 dB ondulaba 4,4 dB en el mejor de los anchos; con cuatro y la
     POLARIDAD ALTERNA —una banda sí y otra no, invertida, como se hace en un
     cruce— baja a 1,8 dB. Lo midió `_parches/eq_filtros/medir_bandito.py`
     antes de escribir una línea: anchos de 0,3 a 1,2 octavas, las dos
     polaridades y tres pares de cortes para los extremos. Lo mejor, 0,96
     octavas, con el paso bajo en 88 Hz y el paso alto en 8 kHz, que es media
     octava por fuera de la última banda, como el resto del reparto.
   · BND_COMP sube la suma lo que pierde de media: todo a 0 dB, el banco queda
     centrado en 0 dB y no 1,1 dB por debajo.
   · La RESONANCIA estrecha las doce bandas, de 0,96 a 0,12 octavas: a tope
     cada una es casi un tono, y el banco abierto entero ya no es plano sino
     un peine de doce picos, que es el otro sonido del aparato.
   ------------------------------------------------------------------------- */
const BND_N = 14;
const BND_F = [88, 125, 177, 250, 354, 500, 707, 1000, 1414, 2000, 2828, 4000, 5657, 8000];
const BND_POL = [1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1, -1];
const BND_ANCHO = 0.96, BND_COMP = 1.131;
function bndAncho(res) { return BND_ANCHO * Math.pow(0.125, Math.max(0, Math.min(1, +res || 0))); }
/* Los coeficientes de las catorce: diez por banda, [b0 b1 b2 a1 a2] de cada una
   de sus dos secciones, en `o` (Float64Array de BND_N·10). `res` de 0 a 1. */
function bndCoefs(res, sr, o) {
  o = o || new Float64Array(BND_N * 10);
  const c = 2 * sr, bw = bndAncho(res), Q1 = 0.5412, Q2 = 1.3066;
  for (let i = 0; i < BND_N; i++) {
    const j = i * 10;
    if (i === 0 || i === BND_N - 1) {
      const w = eqfW(BND_F[i], sr), hp = i > 0;
      eqfBilineal(hp ? 1 : 0, 0, hp ? 0 : w * w, w / Q1, w * w, c, o, j);
      eqfBilineal(hp ? 1 : 0, 0, hp ? 0 : w * w, w / Q2, w * w, c, o, j + 5);
      continue;
    }
    /* El paso banda de cuarto orden: cada polo p del prototipo (−1 ± j)/√2 da
       dos, raíces de s² − p·B·s + ω0² = 0. Con p = (−1 + j)/√2, (p·B)² = −j·B²
       y el discriminante es −4·ω0² − j·B². Cada raíz y su conjugada son una
       sección B·s / (s² − 2·Re·s + |r|²); el producto vale 1 en ω0. */
    const wl = eqfW(BND_F[i] * Math.pow(2, -bw / 2), sr), wh = eqfW(BND_F[i] * Math.pow(2, bw / 2), sr);
    const w0 = Math.sqrt(wl * wh), B = wh - wl;
    const pr = -B / Math.SQRT2, pi = B / Math.SQRT2;
    const dr = -4 * w0 * w0, di = -B * B, m = Math.sqrt(dr * dr + di * di);
    const sr2 = Math.sqrt((m + dr) / 2), si2 = (di < 0 ? -1 : 1) * Math.sqrt((m - dr) / 2);
    const raices = [[(pr + sr2) / 2, (pi + si2) / 2], [(pr - sr2) / 2, (pi - si2) / 2]];
    raices.forEach(([rr, ri], k) => {
      eqfBilineal(0, B, 0, -2 * rr, rr * rr + ri * ri, c, o, j + 5 * k);
    });
  }
  return o;
}
/* El nivel de un deslizador, de dB a lineal: el fondo del recorrido es OFF. */
const BND_OFF = -48;
/* El DRIVE: de OFF —hasta BND_DRV_OFF, que es también el `off` del mando— a
   +30 dB de ganancia en el previo, y lo que la SALIDA del previo devuelve por
   cada dB de ganancia (ver BANDITO · el DRIVE en el worklet). */
const BND_DRV_OFF = 0.05, BND_DRV_MAX = 30, BND_DRV_COMP = 1;
function bndGan(db) { db = +db || 0; return db <= BND_OFF + 0.05 ? 0 : Math.pow(10, db / 20); }
/* El patrón de fábrica: ocho pasos que suben por las bandas pares y bajan, y
   ocho más por las impares para quien alargue la secuencia. Un bit por banda,
   el 0 es el paso bajo y el 13 el paso alto. */
const BND_PASOS = 16;
const BND_PATRON = [2, 4, 6, 8, 10, 12, 8, 4, 3, 5, 7, 9, 11, 9, 7, 5].map(b => 1 << b);
/* Las cuatro direcciones de MiniSQ y Stepper —ADELANTE, AL REVÉS, ALTERNA y
   AL AZAR—, en una COPIA de `msqIndice` y de su `tmHash`: aquéllas viven en
   el bloque de la interfaz, que se carga después de construir `WORKLET_SRC`,
   y no se pueden inyectar desde aquí. `probar_eq_filtros` compara esta copia
   con la de MiniSQ paso a paso, en las cuatro direcciones y en las dieciséis
   longitudes: si una cambia y la otra no, la prueba lo dice. */
function bndIndice(k, n, dir) {
  const m = ((k % n) + n) % n;
  if (n <= 1) return 0;
  if (dir === 1) return n - 1 - m;
  if (dir === 2) {
    const ciclo = 2 * n - 2, j = ((k % ciclo) + ciclo) % ciclo;
    return j < n ? j : ciclo - j;
  }
  if (dir === 3) {
    let h = Math.imul(k | 0, 374761393) + Math.imul(20260920, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return Math.min(n - 1, Math.floor(((h ^ (h >>> 16)) >>> 0) / 4294967296 * n));
  }
  return m;
}
/* El paso que suena en el pulso `pos`, con la división en pulsos. */
function bndPaso(pos, div, n, dir) { return bndIndice(Math.floor(pos / div + 1e-9), Math.max(1, n), dir); }

/* ----------------------------------------------------------------- SHAVR --
   El filtro de DJ de un solo mando: a la izquierda del centro, un paso bajo
   que se va cerrando; a la derecha, un paso alto que se va abriendo; en el
   centro, nada. Es un SVF de topología de trapecios (el de Andrew Simper):
   aguanta que el corte se mueva a cada muestra sin chasquidos, y su
   respuesta es EXACTAMENTE la del analógico con la frecuencia predeformada,
   así que el visor la dibuja con la fórmula y no con una aproximación.
   · ZONA MUERTA: con el mando a menos del 2 % del centro no se filtra nada y
     la señal sale tal cual, muestra a muestra. Pasado el 2 %, lo filtrado
     entra en un fundido del 5 % del recorrido: en ese tramo el corte está
     todavía en un extremo —20 kHz el paso bajo, 20 Hz el paso alto— y el
     fundido no se oye, pero quita el escalón de enchufar un filtro resonante.
   · LA RESONANCIA ENTRA CON EL CORTE: en los primeros 15 % del recorrido sube
     de nada a lo pedido. Si no, el paso bajo recién enganchado pitaría a 20 kHz.
   · EL RECORRIDO: el paso bajo de 20 kHz a 30 Hz y el paso alto de 20 Hz a
     12 kHz, en octavas, que es como se oye un barrido.
   ------------------------------------------------------------------------- */
const SHV_ZONA = 0.02, SHV_FUNDIDO = 0.05, SHV_RES_RAMPA = 0.15;
/* Del mando, de −1 a +1, a lo que hace el filtro: lado (−1 paso bajo, +1 paso
   alto), corte en Hz, cuánto entra lo filtrado (`w`, 0…1) y cuánto de la
   resonancia (`r`, 0…1). */
function shvEstado(x, sr, o) {
  o = o || {};
  const a = Math.abs(+x || 0);
  o.lado = x < 0 ? -1 : 1;
  const u = a <= SHV_ZONA ? 0 : Math.min(1, (a - SHV_ZONA) / (1 - SHV_ZONA));
  o.w = a <= SHV_ZONA ? 0 : Math.min(1, u / SHV_FUNDIDO);
  o.r = Math.min(1, u / SHV_RES_RAMPA);
  const fc = o.lado < 0 ? 20000 * Math.pow(30 / 20000, u) : 20 * Math.pow(12000 / 20, u);
  o.fc = Math.min(fc, 0.45 * (sr || 48000));
  return o;
}
/* Los amortiguamientos (k = 1/Q, la convención de la casa) de las dos
   secciones. Con 12 dB suena sólo la primera, de Q 0,707 a 8; con 24, la
   cascada de un Butterworth de cuarto orden —Q 0,54 y 1,31— con la
   resonancia en la SEGUNDA, la de Q alta, hasta 10. `res` de 0 a 1. */
function shvK(res, r, o) {
  const q = Math.max(0, Math.min(1, +res || 0)) * r;
  o = o || [0, 0, 0];
  o[0] = 1 / (0.7071 + q * 7.3);      // la sección sola, en 12 dB
  o[1] = 1 / 0.5412;                  // la primera de las dos, en 24 dB
  o[2] = 1 / (1.3066 + q * 8.7);      // la segunda, con la resonancia
  return o;
}

/* ---------------------------------------------------------------- ROTEQ --
   El rotador de fase: hasta ocho pasa-todo de segundo orden en cascada, todos
   en la misma frecuencia y con la misma Q. No toca la magnitud —es la
   definición de un pasa-todo— y retrasa los graves respecto a los agudos lo
   que digan la frecuencia y las etapas: N etapas giran N·360° de un extremo a
   otro, y en la frecuencia, N·180°.
   El de la fórmula de Robert Bristow-Johnson: con α = sen ω0 / 2Q,
   H(z) = (b0 + b1·z⁻¹ + z⁻²)/(1 + b1·z⁻¹ + b0·z⁻²), b0 = (1 − α)/(1 + α) y
   b1 = −2·cos ω0/(1 + α). Dos números: los demás son los mismos al revés.
   ------------------------------------------------------------------------- */
/* ---- PdFX · las macros que declara un parche (ver PDBOX · PURE DATA DENTRO) ---- */
const PD_MACROS = 8;
/* Las macros que declara un parche: «#X text x y dw.pN Nombre min max unidad curva defecto».
   Sin declaración, cada [r dw.pN] es una macro de 0 a 1. Devuelve una lista
   indexada por N-1 (huecos a null). */
function pdMacros(txt) {
  const M = [];
  const lineas = String(txt || '').replace(/\r/g, '').split(/;\s*\n/);
  for (const l0 of lineas) {
    const l = l0.replace(/\s+/g, ' ').trim();
    let m = l.match(/^#X text -?\d+ -?\d+ dw\.p(\d+)\s+(.*)$/);
    if (m) {
      const k = +m[1] - 1, t = m[2].replace(/\\,/g, ',').split(' ');
      if (k < 0 || k >= 64) continue;
      const num = (v, d) => (v !== undefined && isFinite(+v) ? +v : d);
      const lo = num(t[1], 0), hi = num(t[2], 1);
      const cur = /^(log|int|lin)$/.test(t[4]) ? t[4] : 'lin';
      M[k] = { r: 'dw.p' + (k + 1), n: (t[0] || ('Macro ' + (k + 1))).replace(/_/g, ' '), min: lo, max: hi > lo ? hi : lo + 1,
        u: t[3] && t[3] !== '-' ? t[3] : '', curva: cur === 'log' && lo <= 0 ? 'lin' : cur, d: num(t[5], lo) };
      continue;
    }
    m = l.match(/^#X obj -?\d+ -?\d+ (?:r|receive) dw\.p(\d+)$/);
    if (m) { const k = +m[1] - 1; if (k >= 0 && k < 64 && !M[k]) M[k] = { r: 'dw.p' + (k + 1), n: 'Macro ' + (k + 1), min: 0, max: 1, u: '', curva: 'lin', d: 0, auto: 1 }; }
  }
  return M;
}
/* 0..1 del mando → valor de la macro, y al revés */
function pdMacroValor(m, x) {
  x = Math.max(0, Math.min(1, +x || 0));
  let v = m.curva === 'log' ? m.min * Math.pow(m.max / m.min, x) : m.min + (m.max - m.min) * x;
  if (m.curva === 'int') v = Math.round(v);
  return v;
}
function pdMacroNorm(m, v) {
  v = Math.max(m.min, Math.min(m.max, +v));
  return m.curva === 'log' ? Math.log(v / m.min) / Math.log(m.max / m.min) : (v - m.min) / (m.max - m.min);
}
/* ---- Pd · el entorno WASI mínimo para libpd ----
   Una instancia por dispositivo. Los archivos (el parche, sus abstracciones,
   sus muestras) viven en memoria, en un mapa ruta → Uint8Array; '/' es el
   único directorio abierto (fd 3). Lo que Pd haría con la red o con procesos
   devuelve ENOSYS, salvo LA INTERFAZ DE PD (pd-gui de Pd de escritorio, para
   editar el parche mientras suena): Pd le habla por un «socket» que aquí es
   el fd 1000, y sus bytes van y vienen por `o.gui` ({ ent: [Uint8Array…],
   sal(bytes) }). Un archivo que Pd escribe (⌘S en su ventana) se cuenta al
   cerrarlo: `o.onGuardado(ruta, bytes)`. */
/* El AudioWorkletGlobalScope no tiene TextEncoder ni TextDecoder: UTF-8 a mano. */
function pdUtf8(s) {
  s = String(s); const o = []; 
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
    if (c < 0x80) o.push(c);
    else if (c < 0x800) o.push(0xc0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) o.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else o.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return Uint8Array.from(o);
}
function pdDeUtf8(u) {
  let s = '';
  for (let i = 0; i < u.length;) {
    const a = u[i++];
    let c = a < 0x80 ? a : a < 0xe0 ? (a & 31) << 6 | u[i++] & 63 : a < 0xf0 ? (a & 15) << 12 | (u[i++] & 63) << 6 | u[i++] & 63
      : (a & 7) << 18 | (u[i++] & 63) << 12 | (u[i++] & 63) << 6 | u[i++] & 63;
    if (c >= 0x10000) { c -= 0x10000; s += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 1023)); } else s += String.fromCharCode(c);
  }
  return s;
}
function pdCrear(modulo, o) {
  const fs = o.files || new Map(), lib = o.lib || new Map(), dec = { decode: pdDeUtf8 }, enc = { encode: pdUtf8 };
  const fds = new Map(); let sigFd = 4, mem = null, ex = null;
  const GUI_FD = 1000, gui = o.gui || null;
  if (gui) { gui.ent = gui.ent || []; gui.off = 0; }
  const U8 = () => new Uint8Array(mem.buffer), DV = () => new DataView(mem.buffer);
  const S = (p, n) => dec.decode(U8().subarray(p, p + n));
  const norm = p => { const r = []; for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') r.pop(); else r.push(s); } return '/' + r.join('/'); };
  const tiene = p => fs.has(p) || lib.has(p), lee = p => fs.has(p) ? fs.get(p) : lib.get(p);
  const esDir = p => p === '/' || [...fs.keys()].some(k => k.startsWith(p + '/')) || (o.dirs ? o.dirs.has(p) : [...lib.keys()].some(k => k.startsWith(p + '/')));
  const stat = (b, f) => { const d = DV(); for (let i = 0; i < 64; i += 4) d.setUint32(b + i, 0, true); d.setUint8(b + 16, f.dir ? 3 : 4); d.setBigUint64(b + 24, 1n, true); d.setBigUint64(b + 32, BigInt(f.dir ? 0 : f.data.length), true); };
  let linea = '';
  const imprime = t => { linea += t; let i; while ((i = linea.indexOf('\n')) >= 0) { (o.print || (() => { }))(linea.slice(0, i)); linea = linea.slice(i + 1); } };
  const iov = (p, n, f) => { const d = DV(); let t = 0; for (let i = 0; i < n; i++) { const b = d.getUint32(p + i * 8, true), l = d.getUint32(p + i * 8 + 4, true); const k = f(b, l); t += k; if (k < l) break; } return t; };
  const NO = () => 52;
  const wasi = {
    args_get: () => 0, args_sizes_get: (a, b) => { DV().setUint32(a, 0, true); DV().setUint32(b, 0, true); return 0; },
    environ_get: () => 0, environ_sizes_get: (a, b) => { DV().setUint32(a, 0, true); DV().setUint32(b, 0, true); return 0; },
    clock_time_get: (id, pr, out) => { const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 1e6; DV().setBigUint64(out, BigInt(Math.round(t)), true); return 0; },
    clock_res_get: (id, out) => { DV().setBigUint64(out, 1000n, true); return 0; },
    random_get: (p, n) => { const u = U8(); for (let i = 0; i < n; i++) u[p + i] = (Math.random() * 256) | 0; return 0; },
    proc_exit: c => { throw new Error('Pd terminó (' + c + ')'); }, sched_yield: () => 0, poll_oneoff: NO,
    fd_prestat_get: (fd, b) => { if (fd !== 3) return 8; DV().setUint8(b, 0); DV().setUint32(b + 4, 1, true); return 0; },
    fd_prestat_dir_name: (fd, p, n) => { U8()[p] = 47; return 0; },
    fd_fdstat_get: (fd, b) => { const f = fds.get(fd), d = DV(); if (fd > 3 && !f) return 8; d.setUint8(b, fd < 3 ? 2 : fd === 3 || (f && f.dir) ? 3 : 4); d.setUint16(b + 2, 0, true); d.setBigUint64(b + 8, 0xffffffffffffffffn, true); d.setBigUint64(b + 16, 0xffffffffffffffffn, true); return 0; },
    fd_fdstat_set_flags: () => 0,
    fd_filestat_get: (fd, b) => { const f = fd === 3 ? { dir: 1 } : fds.get(fd); if (!f) return 8; stat(b, f); return 0; },
    path_filestat_get: (fd, fl, p, n, b) => { const r = norm(S(p, n)); if (tiene(r)) stat(b, { data: lee(r) }); else if (esDir(r)) stat(b, { dir: 1 }); else return 44; return 0; },
    path_open: (dfd, dfl, p, n, of, rb, ri, ffl, out) => {
      const base = dfd === 3 ? '/' : (fds.get(dfd) || {}).path || '/';
      const r = norm(base + '/' + S(p, n));
      let f;
      if (tiene(r) && !(of & 8)) f = { path: r, data: lee(r), pos: 0 };
      else if (esDir(r) && !(of & 1)) f = { path: r, dir: 1 };
      else if (of & 1) { fs.set(r, new Uint8Array(0)); f = { path: r, data: fs.get(r), pos: 0 }; }
      else return 44;
      if ((of & 2) && !f.dir) return 54;
      const fd = sigFd++; fds.set(fd, f); DV().setUint32(out, fd, true); return 0;
    },
    fd_close: fd => { const f = fds.get(fd); fds.delete(fd); if (f && f.cambiado && o.onGuardado) o.onGuardado(f.path, fs.get(f.path)); return 0; },
    fd_read: (fd, p, n, out) => {
      const f = fds.get(fd); if (!f || f.dir) { DV().setUint32(out, 0, true); return fd === 0 ? 0 : 8; }
      const t = iov(p, n, (b, l) => { const k = Math.max(0, Math.min(l, f.data.length - f.pos)); U8().set(f.data.subarray(f.pos, f.pos + k), b); f.pos += k; return k; });
      DV().setUint32(out, t, true); return 0;
    },
    fd_write: (fd, p, n, out) => {
      const f = fds.get(fd);
      const t = iov(p, n, (b, l) => {
        const c = U8().slice(b, b + l);
        if (fd === 1 || fd === 2) imprime(dec.decode(c));
        else if (f && !f.dir) { const nd = new Uint8Array(Math.max(f.data.length, f.pos + l)); nd.set(f.data); nd.set(c, f.pos); f.data = nd; f.pos += l; fs.set(f.path, nd); f.cambiado = true; }
        return l;
      });
      DV().setUint32(out, t, true); return 0;
    },
    fd_seek: (fd, off, wh, out) => { const f = fds.get(fd); if (!f || f.dir) return 8; const b = wh === 0 ? 0 : wh === 1 ? f.pos : f.data.length; f.pos = Math.max(0, b + Number(off)); DV().setBigUint64(out, BigInt(f.pos), true); return 0; },
    fd_tell: (fd, out) => { const f = fds.get(fd); if (!f) return 8; DV().setBigUint64(out, BigInt(f.pos || 0), true); return 0; },
    fd_readdir: NO, path_create_directory: NO, path_remove_directory: NO, path_rename: NO, path_unlink_file: NO,
    sock_accept: NO, sock_shutdown: NO,
    /* la interfaz de Pd: lo que ha llegado de ella (si no hay nada, EAGAIN) */
    sock_recv: (fd, ri, rn, rf, outLen, outFl) => {
      if (fd !== GUI_FD || !gui) return 8;
      const t = iov(ri, rn, (b, l) => {
        let k = 0;
        while (k < l && gui.ent.length) {
          const c = gui.ent[0], m = Math.min(l - k, c.length - gui.off);
          U8().set(c.subarray(gui.off, gui.off + m), b + k); k += m; gui.off += m;
          if (gui.off >= c.length) { gui.ent.shift(); gui.off = 0; }
        }
        return k;
      });
      if (!t) return 6;
      DV().setUint32(outLen, t, true); DV().setUint16(outFl, 0, true); return 0;
    },
    /* lo que Pd le manda a la interfaz */
    sock_send: (fd, si, sn, sf, outLen) => {
      if (fd !== GUI_FD || !gui) return 8;
      const t = iov(si, sn, (b, l) => { if (l) gui.sal(U8().slice(b, b + l)); return l; });
      DV().setUint32(outLen, t, true); return 0;
    }
  };
  const recibidos = new Map();
  const ins = new WebAssembly.Instance(modulo, { wasi_snapshot_preview1: wasi, dw: {
    print: (p, n) => imprime(S(p, n)),
    msg: (r, n, v) => { const k = S(r, n); recibidos.set(k, v); if (o.onFloat) o.onFloat(k, v); },
    nota: (c, p, v) => { if (o.onNota) o.onNota(c, p, v); },
    lista: (r, n, x, y, z) => { if (o.onLista) o.onLista(S(r, n), x, y, z); }
  } });
  ex = ins.exports; mem = ex.memory;
  if (ex._initialize) ex._initialize();
  const txt = ex.dw_txt();
  const pon = (...t) => { const u = U8(); let k = txt; for (const s of t) { const b = enc.encode(s); u.set(b, k); k += b.length; u[k++] = 0; } };
  const nin = o.nin == null ? 2 : o.nin, nout = o.nout == null ? 2 : o.nout;
  ex.dw_init(nin, nout, o.sr || 48000);
  const pin = ex.dw_inbuf() >> 2, pout = ex.dw_outbuf() >> 2;
  let F = new Float32Array(mem.buffer);
  const pd = {
    fs, recibidos, nin, nout,
    ruta(r) { pon(r); ex.dw_path(); },
    abrir(ruta) { const r = norm(ruta), i = r.lastIndexOf('/'); pon(r.slice(i + 1), r.slice(0, i) || '/'); return ex.dw_open(); },
    cerrar(h) { if (h) ex.dw_close(h); },
    dolar0(h) { return ex.dw_dollar0(h); },
    float(r, v) { pon(r); return ex.dw_float(v); },
    bang(r) { pon(r); return ex.dw_bang(); },
    lista(r, x, y, z) { pon(r); return ex.dw_lista(x, y, z); },
    /* LA INTERFAZ DE PD (ver arriba; sin ella en el wasm, -1). `re`: una
       interfaz que ya saludó a otro Pd (hay que repetirle su «pd init»). */
    guiAbrir(re) { return ex.dw_gui_abrir ? ex.dw_gui_abrir(re ? 1 : 0) : -1; },
    /* lo que ha llegado de la interfaz, a Pd, y lo que Pd tiene para ella */
    guiPaso() {
      if (!ex.dw_gui_paso || !gui) return;
      for (let n = 0; gui.ent.length && n < 64; n++) ex.dw_gui_paso(1);
      ex.dw_gui_paso(0);
    },
    guiSoltar() { if (ex.dw_gui_soltar) ex.dw_gui_soltar(); },
    guiCerrar() { if (ex.dw_gui_cerrar) ex.dw_gui_cerrar(); },
    guiListo() { return ex.dw_gui_listo ? ex.dw_gui_listo() : 0; },
    /* el parche abierto (lo que da `abrir`): su ventana, si se ha tocado, guardarlo */
    ver(h, on) { if (ex.dw_vis && h) ex.dw_vis(h, on ? 1 : 0); },
    sucio(h) { return ex.dw_sucio && h ? ex.dw_sucio(h) : 0; },
    guardar(h) { if (ex.dw_guardar && h) ex.dw_guardar(h); },
    /* un tick sin audio (PdMIDI) */
    tick() { ex.dw_tick(); },
    ligar(r) { pon(r); return ex.dw_bind(); },
    nota(ch, p, v) { return ex.dw_noteon(ch, p, v); },
    cc(ch, c, v) { return ex.dw_cc(ch, c, v); },
    /* entradas y salidas: arrays de Float32Array, longitud múltiplo de 64 */
    /* `antes(o0)`: lo que tiene que llegar antes del tick que empieza en o0 (las notas). */
    procesar(ent, sal, n, antes) {
      for (let o0 = 0; o0 < n; o0 += 64) {
        if (antes) antes(o0);
        if (F.buffer !== mem.buffer) F = new Float32Array(mem.buffer);
        for (let c = 0; c < nin; c++) { const x = ent[c]; for (let i = 0; i < 64; i++) F[pin + i * nin + c] = x ? x[o0 + i] : 0; }
        ex.dw_tick();
        if (F.buffer !== mem.buffer) F = new Float32Array(mem.buffer);
        for (let c = 0; c < nout; c++) { const y = sal[c]; if (y) for (let i = 0; i < 64; i++) y[o0 + i] = F[pout + i * nout + c]; }
      }
    }
  };
  return pd;
}
const ROT_MAX = 8;
function rotCoefs(f, q, sr, o) {
  o = o || [0, 0];
  const w0 = 2 * Math.PI * Math.min(f, 0.45 * sr) / sr, al = Math.sin(w0) / (2 * Math.max(0.05, q));
  o[0] = (1 - al) / (1 + al); o[1] = -2 * Math.cos(w0) / (1 + al);
  return o;
}
function eqlTaps(sr) { return sr > 64000 ? 16383 : 8191; }
function eqlLat(sr) { return (eqlTaps(sr) - 1) / 2; }
