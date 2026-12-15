/* ============================================================================
   ANS58 · la placa, del lado de la interfaz
   720 filas —1/72 de octava desde Do0— por 256 columnas de tiempo, cada celda
   de 0 a 15. Se guarda en el proyecto como una CADENA, en el parámetro oculto
   `placa`: 184.320 celdas en crudo serían 180 KB por dispositivo, y una placa
   de verdad son líneas y manchas sobre masilla negra —casi todo ceros—, así
   que se codifica por tramos iguales: un byte `valor·16 + largo` para los
   tramos de 1 a 15 y, si el tramo es más largo, `valor·16` seguido del largo
   en base 128. Todo en base64 detrás de `ans1:`, por si algún día hace falta
   otro formato.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ansCodificar, ansDescodificar, ansPlacaDefecto, ansAzar, ansParams });
Object.defineProperties(globalThis, { ANS_FILAS_UI: { get: () => ANS_FILAS_UI, enumerable: true, configurable: true }, ANS_COLS_UI: { get: () => ANS_COLS_UI, enumerable: true, configurable: true }, ansFilaDeNota: { get: () => ansFilaDeNota, enumerable: true, configurable: true }, ANS_SRC: { get: () => ANS_SRC, enumerable: true, configurable: true }, ANS_DST: { get: () => ANS_DST, enumerable: true, configurable: true }, ANS_DST_GRUPOS: { get: () => ANS_DST_GRUPOS, enumerable: true, configurable: true }, ANS_PLACAS: { get: () => ANS_PLACAS, enumerable: true, configurable: true }, ANS_COMP_N: { get: () => ANS_COMP_N, enumerable: true, configurable: true }, MX_DEF_MIX: { get: () => MX_DEF_MIX, enumerable: true, configurable: true } });
const ANS_FILAS_UI = 720, ANS_COLS_UI = 256;
/* Filas ↔ alturas: la fila r es Do0 · 2^(r/72). En semitonos MIDI, 12 + r/6:
   Do4 —el 60— es la fila 288, y así suena la placa pulsando Do4. */
const ansFilaDeNota = n => (n - 12) * 6;
function ansCodificar(u8) {
  const o = [];
  for (let i = 0; i < u8.length;) {
    const v = u8[i] & 15;
    let j = i + 1;
    while (j < u8.length && (u8[j] & 15) === v) j++;
    const c = j - i;
    if (c < 16) o.push((v << 4) | c);
    else { o.push(v << 4); let x = c; while (x >= 128) { o.push((x & 127) | 128); x = Math.floor(x / 128); } o.push(x); }
    i = j;
  }
  let bin = '';
  for (let k = 0; k < o.length; k += 8192) bin += String.fromCharCode.apply(null, o.slice(k, k + 8192));
  return 'ans1:' + btoa(bin);
}
/* Decodificar cuesta: la última placa decodificada se guarda por su cadena.
   Una placa mal formada no rompe nada: sale vacía. */
const ANS_CACHE = new Map();
function ansDescodificar(txt) {
  if (ANS_CACHE.has(txt)) return ANS_CACHE.get(txt);
  const u8 = new Uint8Array(ANS_FILAS_UI * ANS_COLS_UI);
  try {
    if (typeof txt === 'string' && txt.startsWith('ans1:')) {
      const b = atob(txt.slice(5));
      let i = 0, p = 0;
      while (i < b.length && p < u8.length) {
        const t = b.charCodeAt(i++), v = t >> 4;
        let c = t & 15;
        if (!c) { let x = 0, m = 1, q; do { q = b.charCodeAt(i++); x += (q & 127) * m; m *= 128; } while (q & 128 && i < b.length); c = x; }
        if (v) u8.fill(v, p, Math.min(u8.length, p + c));
        p += c;
      }
    }
  } catch (e) { u8.fill(0); }
  if (ANS_CACHE.size > 6) ANS_CACHE.delete(ANS_CACHE.keys().next().value);
  ANS_CACHE.set(txt, u8);
  return u8;
}
/* La placa de fábrica: un instrumento que no suena al ponerlo no enseña nada.
   Un acorde abierto sobre Do4 —Do, Sol, Do, Mi— que se apaga poco a poco, y un
   glissando que sube de Do3 a Do6 atravesándolo, a media luz: el gesto de
   Solaris en dos trazos. */
function ansPlacaDefecto() {
  const u8 = new Uint8Array(ANS_FILAS_UI * ANS_COLS_UI);
  const pon = (c, r, v) => { if (c >= 0 && c < ANS_COLS_UI && r >= 0 && r < ANS_FILAS_UI) { const i = c * ANS_FILAS_UI + r; u8[i] = Math.max(u8[i], v); } };
  [60, 67, 72, 76].forEach(n => { for (let c = 0; c < 220; c++) pon(c, ansFilaDeNota(n), Math.max(1, Math.round(15 * (1 - c / 240)))); });
  const r0 = ansFilaDeNota(48), r1 = ansFilaDeNota(84);
  for (let c = 40; c <= 230; c++) { const r = Math.round(r0 + (r1 - r0) * (c - 40) / 190); pon(c, r, 8); pon(c, r + 1, 8); }
  return ansCodificar(u8);
}
/* La matriz del ANS58. Casan con los `ANS_D_*` del worklet, que vive en otro
   <script>: son datos del proyecto, los nuevos al final. */
const ANS_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Envolvente', 'Velocidad', 'Nota', 'Posición', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const ANS_DST = ['—', 'Tono', 'Velocidad de lectura', 'Inicio', 'Brillo', 'Ataque', 'Liberación',
  'Volumen', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3',
  'Fotocélulas C', 'Fotocélulas F#'];
const ANS_DST_GRUPOS = [
  ['', [0]],
  ['Placa', [2, 3]],
  ['Tono', [1, 4]],
  ['Envolvente', [5, 6]],
  ['Fotocélulas', [11, 12]],
  ['LFOs', [8, 9, 10]],
  ['Salida', [7]]
];
/* El dado de las fotocélulas: un valor al azar para cada una de las veinte.
   Los macros no se tocan: son el gesto de encima. */
function ansAzar(dev) {
  const h = ansManejador(dev);
  for (let b = 1; b <= 20; b++) {
    const v = Math.round(Math.random() * 100);
    dev.params['b' + b] = v;
    if (h) h.set('b' + b, v);
  }
  if (typeof renderChain === 'function') renderChain();
}
/* ============================================================================
   ANS58 · las placas de muestra
   Se GENERAN, no se guardan: ocho funciones que pintan una placa son unas
   decenas de líneas, y ocho placas codificadas serían decenas de KB en el
   archivo. Cada una es una idea de sonido para empezar a rascar encima; el
   aleatorio va con semilla, así que la misma placa sale siempre igual.
   ========================================================================== */
function ansPintor() {
  const u8 = new Uint8Array(ANS_FILAS_UI * ANS_COLS_UI);
  let sem = 20260924;
  return {
    u8,
    pon(c, r, v) { c = Math.round(c); r = Math.round(r); if (c >= 0 && c < ANS_COLS_UI && r >= 0 && r < ANS_FILAS_UI) { const i = c * ANS_FILAS_UI + r; const w = Math.max(0, Math.min(15, Math.round(v))); if (w > u8[i]) u8[i] = w; } },
    azar() { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; }
  };
}
const ANS_PLACAS = [
  /* Un racimo grave que respira, un brillo agudo que aparece a trozos y un
     glissando lento que lo cruza: la pantalla de Artémiev. */
  ['Solaris', () => {
    const P = ansPintor(), r0 = ansFilaDeNota(45);
    for (let c = 0; c < ANS_COLS_UI; c++) {
      const resp = 0.6 + 0.4 * Math.sin(c / ANS_COLS_UI * Math.PI * 3);
      for (let k = -2; k <= 2; k++) P.pon(c, r0 + k, (12 - Math.abs(k) * 2) * resp);
      P.pon(c, ansFilaDeNota(57) + 1, 7 * resp);
      if (P.azar() < 0.06) { const r = ansFilaDeNota(84) + Math.floor(P.azar() * 72); for (let d = 0; d < 6; d++) P.pon(c + d, r, 6 - d); }
    }
    const a = ansFilaDeNota(67), z = ansFilaDeNota(79);
    for (let c = 30; c < 250; c++) P.pon(c, a + (z - a) * (c - 30) / 220, 6);
    return P.u8;
  }],
  /* Cuatro golpes de campana: los parciales de una campana de iglesia —1;
     2; 2,76; 5,40; 8,93; 13,34— y los altos se apagan antes. */
  ['Campanas', () => {
    const P = ansPintor(), R = [1, 2, 2.76, 5.4, 8.93, 13.34];
    [[0, 60], [64, 67], [128, 55], [192, 60]].forEach(([c0, n]) => R.forEach((q, i) => {
      const r = ansFilaDeNota(n) + Math.round(72 * Math.log2(q)), largo = 60 / (1 + i * 0.6);
      for (let c = 0; c < largo; c++) P.pon(c0 + c, r, 15 * (1 - c / largo) / (1 + i * 0.25));
    }));
    return P.u8;
  }],
  /* Los dieciséis primeros armónicos de Do2, quietos: un órgano de tubos
     afinado en la serie natural, con el séptimo y el undécimo fuera del
     temperado —a 1/72 de octava caen donde caen de verdad—. */
  ['Serie armónica', () => {
    const P = ansPintor(), r0 = ansFilaDeNota(36);
    for (let h = 1; h <= 16; h++) { const r = r0 + Math.round(72 * Math.log2(h)); for (let c = 0; c < ANS_COLS_UI; c++) P.pon(c, r, 15 / Math.sqrt(h)); }
    return P.u8;
  }],
  /* Una tríada de Do con cada nota en tres filas pegadas —un sexto de
     semitono arriba y abajo—: los tres tonos baten entre sí y suena a coro. */
  ['Coro microtonal', () => {
    const P = ansPintor();
    [60, 64, 67, 72].forEach(n => { const r = ansFilaDeNota(n); for (let c = 0; c < ANS_COLS_UI; c++) for (let k = -1; k <= 1; k++) P.pon(c, r + k, k ? 10 : 12); });
    return P.u8;
  }],
  /* Glissandos paralelos a una octava, que suben y dan la vuelta, con la luz
     en campana alrededor de Do5: en BUCLE, una subida que no acaba nunca. */
  ['Shepard', () => {
    const P = ansPintor(), centro = ansFilaDeNota(72);
    for (let c = 0; c < ANS_COLS_UI; c++) for (let o = 0; o < 10; o++) {
      const r = (o * 72 + c * 72 / ANS_COLS_UI) % ANS_FILAS_UI;
      P.pon(c, r, 15 * Math.exp(-Math.pow((r - centro) / 170, 2)));
    }
    return P.u8;
  }],
  /* Dieciséis notas que suben en tres cuartos de tono —nueve filas—, cada una
     con su caída: una escala que no está en ningún teclado. */
  ['Escala de tres cuartos', () => {
    const P = ansPintor(), r0 = ansFilaDeNota(60);
    for (let k = 0; k < 16; k++) for (let c = 0; c < 15; c++) P.pon(k * 16 + c, r0 + k * 9, 15 * (1 - c / 16));
    return P.u8;
  }],
  /* Celdas sueltas y flojas en una franja que sube y baja: aire, no tonos. */
  ['Viento', () => {
    const P = ansPintor();
    for (let c = 0; c < ANS_COLS_UI; c++) {
      const cen = ansFilaDeNota(78) + 90 * Math.sin(c / ANS_COLS_UI * Math.PI * 2);
      for (let k = -40; k <= 40; k++) if (P.azar() < 0.3) P.pon(c, cen + k, 2 + P.azar() * 6 * (1 - Math.abs(k) / 40));
    }
    return P.u8;
  }],
  /* Barras verticales finas cada dieciséis columnas: un golpe de muchos tonos
     a la vez es un clic con color. Con la Duración al tempo, un ritmo. */
  ['Pulsos', () => {
    const P = ansPintor();
    for (let c = 0; c < ANS_COLS_UI; c += 16) for (let r = ansFilaDeNota(40); r < ansFilaDeNota(96); r += 2) P.pon(c, r, 12);
    return P.u8;
  }]
];
const ANS_COMP_N = ['1/4 comp.', '1/2 comp.', '1 comp.', '2 comp.', '4 comp.', '8 comp.', '16 comp.'];
/* Las veinte fotocélulas —media octava cada una, de Do0 a Do10— y la
   modulación, en bucle. El rótulo corto de cada deslizador es la nota con la
   que empieza su franja. */
function ansParams() {
  const l = [];
  /* 140 px y no los 168 de HarmOSC: debajo va la barra del dado, y la sección
     tiene que seguir cabiendo en los 234 de Raids. */
  for (let b = 1; b <= 20; b++) l.push({ k: 'b' + b, n: 'Fotocélula ' + b, min: 0, max: 100, d: 100, u: ' %',
    desliz: 1, alto: 140, corto: (b % 2 ? 'C' : 'F#') + Math.floor((b - 1) / 2) });
  /* Los dos macros: desplazan a la vez todas las de Do o todas las de Fa#, la
     misma cantidad a cada una. Bipolares, así que el relleno sale del centro. */
  l.push({ k: 'mC', n: 'Macro C', min: -100, max: 100, d: 0, u: ' %', desliz: 1, alto: 140, corto: 'C ±' },
    { k: 'mF', n: 'Macro F#', min: -100, max: 100, d: 0, u: ' %', desliz: 1, alto: 140, corto: 'F# ±' });
  const F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1 },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: ANS_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: ANS_SRC },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: ANS_DST.length - 1, d: 0, step: 1, sw: ANS_DST },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0 },
    mtxMultParam(k, [0, 1, 2]));
  return l;
}

/* Los doce divisores del Mixtronium —tres mixturas de cuatro— y los dos
   Schlagwerk se generan con un bucle: doce rótulos escritos a mano son doce
   sitios donde una errata describe el mando de al lado. Los de fábrica salen
   de MX_DEF_MIX, que es la misma tabla que el worklet (`MX_DEF`) y que
   `probar_mixtronium` compara. */
const MX_DEF_MIX = [[2, 3, 4, 5], [3, 5, 7, 9], [4, 5, 6, 8]];
/* La matriz del Mixtronium. Casan con los `MX_D_*` del worklet, que vive en
   otro <script>: son datos del proyecto, así que los nuevos van al final y
   ninguno se reordena. Los orígenes van en su orden natural, como en Texcel. */
})(); // ── fin de los nombres propios
