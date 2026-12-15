/* ============================================================================
   MATRIZ DE LOS MOTORES COMPILADOS · el lado de la interfaz (ver el banner
   del mismo nombre en el worklet). Los orígenes son los mismos para los
   cuatro; los destinos, de cada uno.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mwParams, mwSecciones, mwNotasGuia, bshInit, bshVced, bshParamsDe, bshDesempaquetar, bshEmpaquetar, bshLeerSyx, bshSyxVoz, bshSyxBanco, bshParams, bshLayout, bshCajas, bshDibujar, bshEnvOp, bshEnvTono, bshClic, bshNotasGuia });
Object.defineProperties(globalThis, { BSH_IDX: { get: () => BSH_IDX, enumerable: true, configurable: true }, BSH_MOTOR_CTL: { get: () => BSH_MOTOR_CTL, enumerable: true, configurable: true } });
const MW_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Velocidad', 'Nota', 'Aleatorio', 'Rueda de modulación', 'Presión', 'Expresión',
  'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const MW_SRC_ORD = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/* Los parámetros de los tres LFOs y las ocho ranuras. `def`: {k: valor}
   para la ranura de fábrica de cada instrumento. */
function mwParams(DST, def, secL) {
  secL = secL || 'LFO';
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS, sec: secL },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: secL },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1, sec: secL },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN, sec: secL });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: MW_SRC.length - 1, d: 0, step: 1, sw: MW_SRC, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: DST.length - 1, d: 0, step: 1, sw: DST, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0, sec: 'MODULACIÓN' },
    mtxMultParam(k, [0, 1, 2], 'MODULACIÓN'));
  if (def) l.forEach(d => { if (def[d.k] !== undefined) d.d = def[d.k]; });
  return l;
}
/* `tL`: el título de la sección de los LFOs, si el instrumento ya tiene
   una que se llama LFO (Bishop: la del DX7). */
function mwSecciones(GRUPOS, tL) {
  return [{ t: tL || 'LFO', lfos: [1, 2, 3], sinHueco: 1 }, { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, orden: MW_SRC_ORD, grupos: GRUPOS } }];
}
/* Las notas de la guía de los LFOs y las ranuras, en los tres idiomas: son
   las mismas para los cuatro, y ocho copias de cada una se escriben solas. */
function mwNotasGuia(lg) {
  const o = {}, en = lg === 'en', ca = lg === 'ca';
  for (let i = 1; i <= 3; i++) Object.assign(o, en ? {
    ['l' + i + 's']: `LFO ${i}’s shape: sine, triangle, saw, square or random (sample and hold).`,
    ['l' + i + 'sy']: `LFO ${i}’s sync: free in hertz or tied to a division of the bar.`,
    ['l' + i + 'r']: `LFO ${i}’s rate in hertz, when running free.`,
    ['l' + i + 'dv']: `LFO ${i}’s division of the bar, when synced.`
  } : ca ? {
    ['l' + i + 's']: `Forma del LFO ${i}: sinus, triangle, dent de serra, quadrada o aleatori (mostra i manté).`,
    ['l' + i + 'sy']: `Sincronia del LFO ${i}: lliure en hertzs o lligat a una divisió del compàs.`,
    ['l' + i + 'r']: `Velocitat del LFO ${i} en hertzs, quan va lliure.`,
    ['l' + i + 'dv']: `Divisió del compàs del LFO ${i} quan va sincronitzat.`
  } : {
    ['l' + i + 's']: `Forma del LFO ${i}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`,
    ['l' + i + 'sy']: `Sincronía del LFO ${i}: libre en hercios o atado a una división del compás.`,
    ['l' + i + 'r']: `Velocidad del LFO ${i} en hercios, cuando va libre.`,
    ['l' + i + 'dv']: `División del compás del LFO ${i} cuando va sincronizado.`
  });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, en ? {
    ['m' + k + 's']: `Source of matrix slot ${k}.`, ['m' + k + 'd']: `Destination of slot ${k}.`,
    ['m' + k + 'a']: `Amount of slot ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`
  } : ca ? {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriu.`, ['m' + k + 'd']: `Destinació de la ranura ${k}.`,
    ['m' + k + 'a']: `Quantitat de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d'origen.`
  } : {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriz.`, ['m' + k + 'd']: `Destino de la ranura ${k}.`,
    ['m' + k + 'a']: `Cantidad de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`
  });
  return o;
}
/* Los destinos de la matriz de Bishop. Los índices se guardan en los
   proyectos: lo nuevo, AL FINAL. El tono va a ±2 octavas, el nivel de cada
   operador a ±36 dB sobre el de su envolvente, la realimentación y las
   profundidades a todo su recorrido, el corte y la resonancia también. */
const BSH_MDST = ['—', 'Tono', 'Volumen', 'Nivel OP1', 'Nivel OP2', 'Nivel OP3', 'Nivel OP4', 'Nivel OP5', 'Nivel OP6',
  'Realimentación', 'Profundidad de tono', 'Profundidad de amplitud', 'Corte', 'Resonancia',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const BSH_MDST_GRUPOS = [['', [0]], ['Tono', [1]], ['Operadores', [3, 4, 5, 6, 7, 8]], ['Algoritmo', [9]],
  ['LFO', [10, 11]], ['Filtro', [12, 13]], ['LFOs', [14, 15, 16]], ['Salida', [2]]];
/* ============================================================================
   BISHOP · la voz, el panel y los .syx
   Una voz son los 156 bytes del DX7 (VCED): seis operadores de 21 bytes, del
   6 al 1, y detrás la envolvente de tono, el algoritmo, el LFO, la
   transposición y el nombre. Cada byte es un parámetro del dispositivo
   (`o<n><clave>` para el operador n, y las claves globales), así que todo se
   automatiza y se guarda en el proyecto como cualquier mando. El hilo
   principal arma el patch entero (`bshVced`) y lo manda de una vez.
   Lo que no es del DX7 —el motor, las voces, el pedal de rueda, el filtro de
   salida, el volumen— va por mensajes propios (BISHOP · EL MOTOR).
   Los índices de opciones se guardan en los proyectos: lo nuevo, AL FINAL.
   ========================================================================== */
const BSH_OPK = ['r1', 'r2', 'r3', 'r4', 'l1', 'l2', 'l3', 'l4', 'bp', 'ld', 'rd', 'lc', 'rc', 'rs', 'am', 'kv', 'ol', 'm', 'c', 'f', 'dt'];
const BSH_GLK = ['pr1', 'pr2', 'pr3', 'pr4', 'pl1', 'pl2', 'pl3', 'pl4', 'alg', 'fb', 'oks', 'lfs', 'lfd', 'lpmd', 'lamd', 'lks', 'lfw', 'lpms', 'trp'];
/* clave → [byte del VCED, tope, lo que se resta al guardar] */
const BSH_IDX = (() => {
  const m = {};
  const topeOp = [99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 3, 3, 7, 3, 7, 99, 1, 31, 99, 14];
  for (let n = 1; n <= 6; n++) BSH_OPK.forEach((k, i) => { m['o' + n + k] = [(6 - n) * 21 + i, topeOp[i], k === 'dt' ? -7 : 0]; });
  const topeG = [99, 99, 99, 99, 99, 99, 99, 99, 31, 7, 1, 99, 99, 99, 99, 1, 5, 7, 48];
  BSH_GLK.forEach((k, i) => { m[k] = [126 + i, topeG[i], k === 'alg' ? 1 : 0]; });
  return m;
})();
const BSH_ONDAS = ['TRIÁNGULO', 'SIERRA ↓', 'SIERRA ↑', 'CUADRADA', 'SENO', 'S&H'];
const BSH_CURVAS = ['−LIN', '−EXP', '+EXP', '+LIN'];
const BSH_MOTORES = ['MARK I', 'MODERNO', 'OPL'];
const BSH_MOTOR_CTL = [0, 2, 1];
const BSH_NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const bshNota = m => BSH_NOTAS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 2);
/* La voz de partida: un seno, el operador 1 solo. */
function bshInit() {
  const r = new Uint8Array(156);
  for (let i = 0; i < 6; i++) r.set([99, 99, 99, 99, 99, 99, 99, 0, 39, 0, 0, 0, 0, 0, 0, 0, i === 5 ? 99 : 0, 0, 1, 0, 7], i * 21);
  r.set([99, 99, 99, 99, 50, 50, 50, 50, 0, 0, 1, 35, 0, 0, 0, 1, 0, 3, 24], 126);
  for (let i = 0; i < 10; i++) r[145 + i] = 'INIT VOICE'.charCodeAt(i);
  r[155] = 0x3f;
  return r;
}
const bshNombreDe = (v, o) => String.fromCharCode(...v.subarray((o || 0) + 145, (o || 0) + 155)).replace(/[^\x20-\x7e]/g, ' ').trim();
/* Los parámetros del dispositivo → el VCED. */
function bshVced(p, r) {
  r = r || new Uint8Array(156);
  for (const k in BSH_IDX) {
    const [i, tope, menos] = BSH_IDX[k];
    const v = Math.round((+p[k] || 0) - menos);
    r[i] = v < 0 ? 0 : v > tope ? tope : v;
  }
  const nom = String(p.nom == null ? '' : p.nom).padEnd(10, ' ');
  for (let i = 0; i < 10; i++) { const c = nom.charCodeAt(i); r[145 + i] = c >= 32 && c < 127 ? c : 32; }
  let on = 0; for (let n = 1; n <= 6; n++) if (+p['o' + n + 'on'] !== 0) on |= 1 << (6 - n);
  r[155] = on;
  return r;
}
/* El VCED → los parámetros (los del DX7 y el nombre; el resto no se toca). */
function bshParamsDe(v) {
  const p = {};
  for (const k in BSH_IDX) { const [i, tope, menos] = BSH_IDX[k]; p[k] = Math.min(tope, v[i]) + menos; }
  for (let n = 1; n <= 6; n++) p['o' + n + 'on'] = (v[155] >> (6 - n)) & 1;
  p.nom = bshNombreDe(v);
  return p;
}
/* La memoria del DX7 (VMEM, 128 bytes por voz, la de los bancos de 32) ↔
   VCED. Los valores fuera de rango se recortan, como al cargar en el
   aparato. */
function bshDesempaquetar(b, o) {
  o = o || 0;
  const r = new Uint8Array(156), cl = (v, m) => v > m ? m : v;
  for (let op = 0; op < 6; op++) {
    const s = o + op * 17, d = op * 21;
    for (let i = 0; i < 11; i++) r[d + i] = cl(b[s + i] & 0x7f, 99);
    const lr = b[s + 11] & 0xf; r[d + 11] = lr & 3; r[d + 12] = (lr >> 2) & 3;
    const dr = b[s + 12] & 0x7f; r[d + 13] = dr & 7; r[d + 20] = cl(dr >> 3, 14);
    const ka = b[s + 13] & 0x1f; r[d + 14] = ka & 3; r[d + 15] = cl((ka >> 2) & 7, 7);
    r[d + 16] = cl(b[s + 14] & 0x7f, 99);
    const fm = b[s + 15] & 0x3f; r[d + 17] = fm & 1; r[d + 18] = (fm >> 1) & 0x1f;
    r[d + 19] = cl(b[s + 16] & 0x7f, 99);
  }
  for (let i = 0; i < 8; i++) r[126 + i] = cl(b[o + 102 + i] & 0x7f, 99);
  r[134] = b[o + 110] & 0x1f;
  const of = b[o + 111] & 0xf; r[135] = of & 7; r[136] = of >> 3;
  for (let i = 0; i < 4; i++) r[137 + i] = cl(b[o + 112 + i] & 0x7f, 99);
  const lw = b[o + 116] & 0x7f; r[141] = lw & 1; r[142] = cl((lw >> 1) & 7, 5); r[143] = lw >> 4;
  r[144] = cl(b[o + 117] & 0x7f, 48);
  for (let i = 0; i < 10; i++) r[145 + i] = b[o + 118 + i] & 0x7f;
  r[155] = 0x3f;
  return r;
}
function bshEmpaquetar(r, b, o) {
  b = b || new Uint8Array(128); o = o || 0;
  for (let op = 0; op < 6; op++) {
    const s = o + op * 17, d = op * 21;
    for (let i = 0; i < 11; i++) b[s + i] = r[d + i];
    b[s + 11] = (r[d + 12] << 2) | r[d + 11];
    b[s + 12] = (r[d + 20] << 3) | r[d + 13];
    b[s + 13] = (r[d + 15] << 2) | r[d + 14];
    b[s + 14] = r[d + 16];
    b[s + 15] = (r[d + 18] << 1) | r[d + 17];
    b[s + 16] = r[d + 19];
  }
  for (let i = 0; i < 8; i++) b[o + 102 + i] = r[126 + i];
  b[o + 110] = r[134]; b[o + 111] = (r[136] << 3) | r[135];
  for (let i = 0; i < 4; i++) b[o + 112 + i] = r[137 + i];
  b[o + 116] = (r[143] << 4) | (r[142] << 1) | r[141];
  b[o + 117] = r[144];
  for (let i = 0; i < 10; i++) b[o + 118 + i] = r[145 + i];
  return b;
}
const bshSuma = (b, i, n) => { let s = 0; for (let k = 0; k < n; k++) s += b[i + k]; return (128 - (s & 0x7f)) & 0x7f; };
/* Lo que haya en un .syx: voces sueltas (F0 43 0n 00 01 1B, 155 bytes) y
   bancos de 32 (F0 43 0n 09 20 00, 4096). Un banco sin cabecera (4096
   bytes a pelo) también vale. Devuelve [{ v (VCED), nombre }]. */
function bshLeerSyx(u8) {
  const voces = [];
  for (let i = 0; i < u8.length; i++) {
    if (u8[i] !== 0xf0 || u8[i + 1] !== 0x43) continue;
    const f = u8[i + 3];
    if (f === 0 && i + 6 + 155 <= u8.length) {
      const v = new Uint8Array(156); v.set(u8.subarray(i + 6, i + 6 + 155)); v[155] = 0x3f;
      for (let k = 0; k < 155; k++) v[k] &= 0x7f;
      voces.push({ v, nombre: bshNombreDe(v) }); i += 6 + 155;
    } else if (f === 9 && i + 6 + 4096 <= u8.length) {
      for (let k = 0; k < 32; k++) { const v = bshDesempaquetar(u8, i + 6 + k * 128); voces.push({ v, nombre: bshNombreDe(v) }); }
      i += 6 + 4096;
    }
  }
  if (!voces.length && (u8.length === 4096 || u8.length === 4104)) {
    const o = u8.length === 4104 ? 6 : 0;
    for (let k = 0; k < 32; k++) { const v = bshDesempaquetar(u8, o + k * 128); voces.push({ v, nombre: bshNombreDe(v) }); }
  }
  return voces;
}
/* Una voz suelta, como la manda el aparato: 163 bytes. */
function bshSyxVoz(v) {
  const b = new Uint8Array(163);
  b.set([0xf0, 0x43, 0x00, 0x00, 0x01, 0x1b]);
  b.set(v.subarray(0, 155), 6);
  b[161] = bshSuma(b, 6, 155); b[162] = 0xf7;
  return b;
}
/* Un banco de 32 (4104 bytes); si hay menos voces, el resto, la de partida. */
function bshSyxBanco(lista) {
  const b = new Uint8Array(4104), ini = bshInit();
  b.set([0xf0, 0x43, 0x00, 0x09, 0x20, 0x00]);
  for (let k = 0; k < 32; k++) bshEmpaquetar(lista[k] || ini, b, 6 + k * 128);
  b[4102] = bshSuma(b, 6, 4096); b[4103] = 0xf7;
  return b;
}
/* LA CATEGORÍA de una voz por su nombre, para los bancos que se añaden a
   los presets propios. Sin pista en el nombre se queda sin categoría. */
const BSH_CATS = [
  ['Drones', /DRONE|TAMBOURA/i],
  ['Leads', /FLUTE|FLT|PAN ?PIPE|BAG ?PIPE|QUENA|PICCOLO|WHISTL|RECORDER/i],
  ['Experimentales', /EFX|EFF\.|SND EFX|NOISE|LASER|HELICOP|MOTORCY|ALARM|CRICKET|BIRD|SPACE WAR|THUNDER|TRAFFIC|RANDOM|S&H|S-H |SCRATCH|INDUSTR|TYPEWRIT|WEIRD|STRANGE|INSECT|BUBBLE/i],
  ['Percusión', /DRUM|DRM|SNARE|KICK|\bBD\b|\bSD\b|CONGA|TIMBAL|CLAP|COWBELL|HI-?HAT|CYMBAL|SHAKER|CLAVES?\b|AGOGO|CASTEN|TAIKO|MARACA|BLOCKS?\b|SIMMONS|PERC|KIT\b/i],
  ['Bajos', /BASS(?!OON)|\bBAS\b|BAS$/i],
  ['Órganos', /ORG|HAMMOND|B-?3\b|LESLIE|PIPE|HARMONIUM|ACCORD|CALIOPE|MUSETTE|FARF|COMBO|HYMN/i],
  ['Teclas', /PIANO|PIAN|PNO|E\.?-?P|RHOD|CLAV(?!E)|HARPSI|CEMBALO|WURLI|HONKY|KEY|CP70|GRAND|TINE|\bPF\b/i],
  ['Campanas', /BELL|CHIME|GLOCK|VIBE|VIBRA|MARIMBA|RIMBA|XYLO|CELEST|MALLET|GAMELAN|MUSIC ?BOX|GONG|GLASS|CRYST|KALIMBA|KARIMBA/i],
  ['Metales', /BRASS|BRS|TRUMP|TPT|TROMB|TBONE|HORN|HRN|TUBA|SAX|FANFARE/i],
  ['Cuerdas', /STRING|STRG|STRNG|\bSTG|VIOL|CELLO|CELLI|QUARTET|FI ?DLE|ORCH|BOWED|ENSEMB/i],
  ['Plucks', /GUIT|GTR|HARP|HRP|KOTO|SITAR|BANJO|\bLUTE|PLUK|PLUC|PLK|PICK|ZITHER|DULC|SHAMI|PIZZ|STRAT|MANDOL|STRUM/i],
  ['Leads', /LEAD|SOLO|\bLD\b|OBOE|CLARI|BASSOON|HARMONICA/i],
  ['Pads', /PAD|CHOIR|VOICE|VOX|VOCAL|ANGEL|CHORALE|HEAVEN|AAH|OOH/i],
  ['Texturas', /WASH|SWEEP|SWIRL|SPACE|GALAXY|ETHER|AMBI|ATMOS|WATER/i]
];
const bshCategoria = n => { for (const [c, re] of BSH_CATS) if (re.test(n)) return c; return ''; };

/* Los parámetros. Los del operador llevan el número delante en el nombre
   largo (el de la automatización) y el corto en el panel. */
function bshParams() {
  const l = [];
  const pa = { hook() { if (typeof renderChain === 'function') renderChain(); } };
  l.push({ k: 'op', n: 'Operador', min: 0, max: 5, d: 0, step: 1, sw: ['1', '2', '3', '4', '5', '6'], noauto: 1, sinApagado: 1, sec: 'ALGORITMO', hook: pa.hook });
  l.push({ k: 'alg', n: 'Algoritmo', min: 1, max: 32, d: 1, step: 1, sec: 'ALGORITMO' },
    { k: 'fb', n: 'Realimentación', min: 0, max: 7, d: 0, step: 1, sec: 'ALGORITMO' },
    { k: 'oks', n: 'Sinc. de osciladores', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRES', 'SINC.'], sec: 'ALGORITMO' });
  const ENT = (k, n, corto, max, d, x) => Object.assign({ k, n, corto, min: 0, max, d, step: 1 }, x || {});
  for (let o = 1; o <= 6; o++) {
    const P = 'o' + o, N = 'OP' + o + ' · ', sec = 'OP';
    l.push({ k: P + 'on', n: N + 'Encendido', corto: 'Encendido', min: 0, max: 1, d: 1, step: 1, sw: ['APAGADO', 'ENCENDIDO'], sinApagado: 1, sec });
    for (let i = 1; i <= 4; i++) l.push(ENT(P + 'r' + i, N + 'Ritmo ' + i, 'R' + i, 99, 99, { sec: 'ENVOLVENTE' }));
    for (let i = 1; i <= 4; i++) l.push(ENT(P + 'l' + i, N + 'Nivel ' + i, 'L' + i, 99, i === 4 ? 0 : 99, { sec: 'ENVOLVENTE' }));
    l.push(ENT(P + 'bp', N + 'Punto de corte', 'Punto', 99, 39, { sec: 'ESCALADO', format: v => bshNota(Math.round(v) + 21) }),
      ENT(P + 'ld', N + 'Profundidad izquierda', 'Prof. izq.', 99, 0, { sec: 'ESCALADO' }),
      ENT(P + 'rd', N + 'Profundidad derecha', 'Prof. der.', 99, 0, { sec: 'ESCALADO' }),
      ENT(P + 'lc', N + 'Curva izquierda', 'Curva izq.', 3, 0, { sec: 'ESCALADO', format: v => BSH_CURVAS[Math.round(v)] || '' }),
      ENT(P + 'rc', N + 'Curva derecha', 'Curva der.', 3, 0, { sec: 'ESCALADO', format: v => BSH_CURVAS[Math.round(v)] || '' }),
      ENT(P + 'rs', N + 'Ritmo por tecla', 'Ritmo/tecla', 7, 0, { sec: 'ESCALADO' }),
      ENT(P + 'am', N + 'Sensibilidad a la modulación', 'Sens. mod.', 3, 0, { sec }),
      ENT(P + 'kv', N + 'Sensibilidad a la velocidad', 'Sens. vel.', 7, 0, { sec }),
      ENT(P + 'ol', N + 'Nivel de salida', 'Nivel', 99, o === 1 ? 99 : 0, { sec }),
      { k: P + 'm', n: N + 'Modo de frecuencia', corto: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['RELACIÓN', 'FIJA'], sinApagado: 1, sec },
      ENT(P + 'c', N + 'Frecuencia gruesa', 'Gruesa', 31, 1, { sec }),
      ENT(P + 'f', N + 'Frecuencia fina', 'Fina', 99, 0, { sec }),
      { k: P + 'dt', n: N + 'Desafinación', corto: 'Desafin.', min: -7, max: 7, d: 0, step: 1, bipolar: 1, sec });
  }
  for (let i = 1; i <= 4; i++) l.push(ENT('pr' + i, 'Tono · Ritmo ' + i, 'R' + i, 99, 99, { sec: 'ENV. DE TONO' }));
  for (let i = 1; i <= 4; i++) l.push(ENT('pl' + i, 'Tono · Nivel ' + i, 'L' + i, 99, 50, { sec: 'ENV. DE TONO', format: v => { const x = Math.round(v) - 50; return (x > 0 ? '+' : '') + x; } }));
  l.push({ k: 'lfw', n: 'Onda del LFO', corto: 'Onda', min: 0, max: 5, d: 0, step: 1, format: v => BSH_ONDAS[Math.round(v)] || '', sec: 'LFO' },
    ENT('lfs', 'Velocidad del LFO', 'Velocidad', 99, 35, { sec: 'LFO' }),
    ENT('lfd', 'Retardo del LFO', 'Retardo', 99, 0, { sec: 'LFO' }),
    ENT('lpmd', 'Profundidad de tono', 'Prof. tono', 99, 0, { sec: 'LFO' }),
    ENT('lamd', 'Profundidad de amplitud', 'Prof. amp.', 99, 0, { sec: 'LFO' }),
    ENT('lpms', 'Sensibilidad de tono', 'Sens. tono', 7, 3, { sec: 'LFO' }),
    { k: 'lks', n: 'Sinc. del LFO', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'TECLA'], sec: 'LFO' });
  l.push({ k: 'trp', n: 'Transposición', min: 0, max: 48, d: 24, step: 1, sec: 'TONO', format: v => { const x = Math.round(v) - 24; return (x > 0 ? '+' : '') + x + ' st'; } },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, step: 1, u: ' ct', bipolar: 1, sec: 'TONO' },
    { k: 'pb', n: 'Rango de inflexión', corto: 'Inflexión', min: 0, max: 48, d: 2, step: 1, u: ' st', sec: 'TONO' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'TONO' },
    { k: 'voc', n: 'Voces', min: 1, max: 16, d: 16, step: 1, sec: 'TONO' },
    ENT('por', 'Portamento', 'Portamento', 99, 0, { sec: 'TONO' }),
    { k: 'mono', n: 'Mono', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sinApagado: 1, sec: 'TONO' },
    { k: 'gli', n: 'Glissando', min: 0, max: 1, d: 0, step: 1, sw: ['CONTINUO', 'GLISSANDO'], sinApagado: 1, sec: 'TONO' });
  /* La matriz: de fábrica, la rueda lleva el vibrato (la profundidad de tono
     del LFO), como la rueda de un DX7. */
  l.push(...mwParams(BSH_MDST, { m1s: 6, m1d: 10, m1a: 1 }, 'LFO 1 · 2 · 3'));
  l.push({ k: 'mot', n: 'Motor', min: 0, max: 2, d: 0, step: 1, sw: BSH_MOTORES, sinApagado: 1, sec: 'SALIDA' },
    { k: 'cut', n: 'Corte', min: 0, max: 100, d: 100, u: ' %', sec: 'SALIDA' },
    { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 0, u: ' %', sec: 'SALIDA' },
    { k: 'vol', n: 'Volumen', min: -24, max: 24, d: 0, u: ' dB', sec: 'SALIDA' },
    { k: 'nom', n: 'Nombre de la voz', d: 'INIT VOICE', hidden: 1, noauto: 1 });
  return l;
}
/* La frecuencia del operador, en texto: la relación o los hercios. */
function bshFrecTxt(dev, n) {
  const p = dev.params, P = 'o' + n, c = Math.round(+p[P + 'c'] || 0), f = Math.round(+p[P + 'f'] || 0), dt = Math.round(+p[P + 'dt'] || 0);
  const de = dt ? ' · ' + (dt > 0 ? '+' : '') + dt : '';
  if (Math.round(+p[P + 'm']) === 1) {
    const hz = Math.pow(10, (c & 3) + f / 100);
    return (hz >= 1000 ? (hz / 1000).toFixed(2) + ' kHz' : hz.toFixed(hz < 10 ? 3 : hz < 100 ? 2 : 1) + ' Hz') + de;
  }
  return '×' + ((c || 0.5) * (1 + f / 100)).toFixed(2) + de;
}
/* El rótulo corto de cada mando en el panel (el largo, con el número del
   operador, es el de la automatización). */
let BSH_CORTOS = null;
const bshOp = dev => Math.max(0, Math.min(5, Math.round(+dev.params.op) || 0)) + 1;
function bshLayout(dev) {
  if (!BSH_CORTOS) { BSH_CORTOS = {}; bshParams().forEach(d => { if (d.corto) BSH_CORTOS[d.k] = d.corto; }); }
  const n = bshOp(dev), o = 'o' + n;
  const c = s => s.map(col => col.map(k => BSH_CORTOS[k] ? [k, BSH_CORTOS[k]] : k));
  return bshSecciones(n, o).map(x => x.cols ? Object.assign(x, { cols: c(x.cols) }) : x);
}
function bshSecciones(n, o) {
  return [
    { t: 'ALGORITMO', sw: ['op'], propio: bshVoz, visor: { lado: 1, w: 150, h: 128 }, cols: [['alg', 'fb']] },
    { t: 'OP ' + n, sw: [o + 'on', o + 'm'], tag: d => bshFrecTxt(d, n), cols: [[o + 'ol', o + 'kv'], [o + 'c', o + 'f'], [o + 'dt', o + 'am']] },
    { t: 'ENVOLVENTE', cols: [[o + 'r1', o + 'l1'], [o + 'r2', o + 'l2'], [o + 'r3', o + 'l3'], [o + 'r4', o + 'l4']], visor: { w: 196, h: 40, dib: 'bishopeg' } },
    { t: 'ESCALADO', cols: [[o + 'bp', o + 'rs'], [o + 'ld', o + 'lc'], [o + 'rd', o + 'rc']] },
    { t: 'ENV. DE TONO', cols: [['pr1', 'pl1'], ['pr2', 'pl2'], ['pr3', 'pl3'], ['pr4', 'pl4']], visor: { w: 196, h: 40, dib: 'bishoptono' } },
    { t: 'LFO', sw: ['lks', 'oks'], cols: [['lfw', 'lfs'], ['lfd', 'lpms'], ['lpmd', 'lamd']] },
    { t: 'TONO', sw: ['mono', 'gli'], cols: [['trp', 'fino'], ['pb', 'mpr'], ['voc', 'por']] },
    ...mwSecciones(BSH_MDST_GRUPOS, 'LFO 1 · 2 · 3'),
    { t: 'SALIDA', sw: ['mot'], cols: [['cut', 'res'], ['vol']] }
  ];
}

/* EL ALGORITMO, dibujado. La tabla es la del motor (FmCore de msfa): por
   algoritmo, del operador 6 al 1, de qué bus lee, a cuál escribe, si suma y
   la realimentación. De ahí sale quién modula a quién (`bshGrafo`) y, con
   eso, el dibujo: los portadores abajo, cada modulador encima del primero al
   que modula. */
const BSH_ALG_T = [
  [0xc1, 0x11, 0x11, 0x14, 0x01, 0x14], [0x01, 0x11, 0x11, 0x14, 0xc1, 0x14], [0xc1, 0x11, 0x14, 0x01, 0x11, 0x14], [0xc1, 0x11, 0x94, 0x01, 0x11, 0x14],
  [0xc1, 0x14, 0x01, 0x14, 0x01, 0x14], [0xc1, 0x94, 0x01, 0x14, 0x01, 0x14], [0xc1, 0x11, 0x05, 0x14, 0x01, 0x14], [0x01, 0x11, 0xc5, 0x14, 0x01, 0x14],
  [0x01, 0x11, 0x05, 0x14, 0xc1, 0x14], [0x01, 0x05, 0x14, 0xc1, 0x11, 0x14], [0xc1, 0x05, 0x14, 0x01, 0x11, 0x14], [0x01, 0x05, 0x05, 0x14, 0xc1, 0x14],
  [0xc1, 0x05, 0x05, 0x14, 0x01, 0x14], [0xc1, 0x05, 0x11, 0x14, 0x01, 0x14], [0x01, 0x05, 0x11, 0x14, 0xc1, 0x14], [0xc1, 0x11, 0x02, 0x25, 0x05, 0x14],
  [0x01, 0x11, 0x02, 0x25, 0xc5, 0x14], [0x01, 0x11, 0x11, 0xc5, 0x05, 0x14], [0xc1, 0x14, 0x14, 0x01, 0x11, 0x14], [0x01, 0x05, 0x14, 0xc1, 0x14, 0x14],
  [0x01, 0x14, 0x14, 0xc1, 0x14, 0x14], [0xc1, 0x14, 0x14, 0x14, 0x01, 0x14], [0xc1, 0x14, 0x14, 0x01, 0x14, 0x04], [0xc1, 0x14, 0x14, 0x14, 0x04, 0x04],
  [0xc1, 0x14, 0x14, 0x04, 0x04, 0x04], [0xc1, 0x05, 0x14, 0x01, 0x14, 0x04], [0x01, 0x05, 0x14, 0xc1, 0x14, 0x04], [0x04, 0xc1, 0x11, 0x14, 0x01, 0x14],
  [0xc1, 0x14, 0x01, 0x14, 0x04, 0x04], [0x04, 0xc1, 0x11, 0x14, 0x04, 0x04], [0xc1, 0x14, 0x04, 0x04, 0x04, 0x04], [0xc4, 0x04, 0x04, 0x04, 0x04, 0x04]];
const BSH_GRAFOS = [];
function bshGrafo(a) {
  a = Math.max(0, Math.min(31, a | 0));
  if (BSH_GRAFOS[a]) return BSH_GRAFOS[a];
  const T = BSH_ALG_T[a], bus = [null, [], []];
  const mods = {}, port = [], fbDe = { de: 0, a: 0 };
  for (let i = 0; i < 6; i++) {
    const op = 6 - i, f = T[i], ent = (f >> 4) & 3, sal = f & 3;
    mods[op] = ent ? bus[ent].slice() : [];
    if (f & 0x40) fbDe.a = op;
    if (f & 0x80) fbDe.de = op;
    if (!sal) port.push(op);
    else if (f & 4) bus[sal].push(op); else bus[sal] = [op];
  }
  /* Las posiciones: columna y fila de cada operador. */
  const pos = {}; let col = 0;
  const poner = (op, fila, c) => {
    if (pos[op]) return;
    pos[op] = { c, f: fila };
    let k = c;
    mods[op].slice().sort((x, y) => x - y).forEach((m, j) => { if (pos[m]) return; if (j) k = Math.max(k + 1, col); poner(m, fila + 1, k); col = Math.max(col, k + 1); });
  };
  port.slice().sort((x, y) => x - y).forEach(op => { poner(op, 0, col); col = Math.max(col, pos[op].c + 1); });
  let filas = 0; for (const k in pos) filas = Math.max(filas, pos[k].f + 1);
  return (BSH_GRAFOS[a] = { mods, port, fb: fbDe, pos, cols: col, filas });
}
/* Las cajas en unidades del lienzo, para dibujar y para el clic. */
function bshCajas(cv, dev) {
  const G = bshGrafo(Math.round(+dev.params.alg || 1) - 1), W = cv.width, H = cv.height;
  const pie = 20, cw = Math.min(56, (W - 16) / Math.max(1, G.cols)), fh = Math.min(50, (H - pie - 12) / Math.max(1, G.filas));
  const lado = Math.min(cw * 0.72, fh * 0.66), x0 = (W - cw * G.cols) / 2;
  const cajas = {};
  for (const op in G.pos) {
    const q = G.pos[op];
    const cx = x0 + (q.c + 0.5) * cw, cy = H - pie - 6 - (q.f + 0.5) * fh;
    cajas[op] = { x: cx - lado / 2, y: cy - lado / 2, w: lado, h: lado, cx, cy };
  }
  return { G, cajas, pie };
}
function bshDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const { G, cajas, pie } = bshCajas(cv, dev), col = pantFam(dev.type), tenue = TEMA.inkFaint || TEMA.n4;
  const sel = bshOp(dev), hov = cv._hover == null || cv._hover < 0 ? -1 : cv._hover + 1;
  g.lineWidth = 2; g.strokeStyle = TEMA.n4;
  // las líneas de modulación y la salida
  for (const op in G.mods) G.mods[op].forEach(m => {
    const a = cajas[m], b = cajas[op]; if (!a || !b) return;
    g.beginPath(); g.moveTo(a.cx, a.y + a.h);
    if (Math.abs(a.cx - b.cx) < 1) g.lineTo(b.cx, b.y);
    else { const ym = b.y - (b.y - a.y - a.h) / 2; g.lineTo(a.cx, ym); g.lineTo(b.cx, ym); g.lineTo(b.cx, b.y); }
    g.stroke();
  });
  const yS = H - pie + 4;
  if (G.port.length) {
    const xs = G.port.map(op => cajas[op].cx);
    g.beginPath(); g.moveTo(Math.min(...xs), yS); g.lineTo(Math.max(...xs), yS); g.stroke();
    G.port.forEach(op => { const c = cajas[op]; g.beginPath(); g.moveTo(c.cx, c.y + c.h); g.lineTo(c.cx, yS); g.stroke(); });
  }
  // la realimentación
  const fb = Math.round(+p.fb) || 0;
  if (G.fb.de && cajas[G.fb.de] && cajas[G.fb.a]) {
    const a = cajas[G.fb.de], b = cajas[G.fb.a], xr = Math.max(a.x + a.w, b.x + b.w) + 7;
    g.strokeStyle = fb ? col : TEMA.n4;
    g.beginPath(); g.moveTo(a.x + a.w, a.cy + a.h * 0.25); g.lineTo(xr, a.cy + a.h * 0.25); g.lineTo(xr, b.y - 6); g.lineTo(b.cx, b.y - 6); g.lineTo(b.cx, b.y); g.stroke();
  }
  // las cajas
  g.font = 'bold ' + Math.round(Math.min(22, H * 0.11)) + 'px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let op = 1; op <= 6; op++) {
    const c = cajas[op]; if (!c) continue;
    const on = +p['o' + op + 'on'] !== 0, ol = Math.max(0, Math.min(99, +p['o' + op + 'ol'] || 0)) / 99;
    g.fillStyle = TEMA.n1 || TEMA.n0; g.fillRect(c.x, c.y, c.w, c.h);
    if (on && ol > 0) { g.globalAlpha = 0.35; g.fillStyle = col; g.fillRect(c.x, c.y + c.h * (1 - ol), c.w, c.h * ol); g.globalAlpha = 1; }
    g.lineWidth = op === sel ? 3 : 2;
    g.strokeStyle = op === sel ? col : op === hov ? TEMA.ink : TEMA.n4;
    g.strokeRect(c.x, c.y, c.w, c.h);
    g.fillStyle = on ? (op === sel ? col : TEMA.ink) : tenue;
    g.fillText(String(op), c.cx, c.cy + 1);
  }
  g.lineWidth = 1;
  g.font = Math.round(Math.min(17, H * 0.085)) + 'px ' + TEMA.mono; g.fillStyle = tenue; g.textAlign = 'left';
  g.fillText(T('ALG.') + ' ' + (Math.round(+p.alg) || 1), 8, H - 8);
  g.textAlign = 'right'; g.fillText(String(p.nom || ''), W - 8, H - 8);
}
/* La envolvente de un operador (o la de tono): cuatro tramos con sus
   ritmos y niveles, el tercero sostenido. Los tiempos son aproximados —un
   ritmo de 99 es casi instantáneo y uno de 0 dura más de medio minuto—, con
   la escala comprimida para que se vea entera. */
function bshEnv(g, cv, R, L, tono) {
  const W = cv.width, H = cv.height, pad = 6;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const t = r => 0.08 + Math.pow((99 - Math.max(0, Math.min(99, r))) / 99, 2.2) * 1.0;
  const segs = [t(R[0]), t(R[1]), t(R[2]), 0.55, t(R[3])], tot = segs.reduce((a, b) => a + b, 0);
  const X = s => pad + s / tot * (W - 2 * pad), Y = l => H - pad - Math.max(0, Math.min(99, l)) / 99 * (H - 2 * pad);
  if (tono) { g.fillStyle = TEMA.n2; g.fillRect(pad, Math.round(Y(50)), W - 2 * pad, 1); }
  const pts = [[0, L[3]], [segs[0], L[0]], [segs[0] + segs[1], L[1]], [segs[0] + segs[1] + segs[2], L[2]], [tot - segs[4], L[2]], [tot, L[3]]];
  g.strokeStyle = pantFam('bishop'); g.lineWidth = 2.4; g.beginPath();
  pts.forEach(([s, l], i) => { if (i) g.lineTo(X(s), Y(l)); else g.moveTo(X(s), Y(l)); });
  g.stroke(); g.lineWidth = 1;
  g.fillStyle = TEMA.n3; g.fillRect(Math.round(X(tot - segs[4])), pad, 1, H - 2 * pad);
}
function bshEnvOp(g, cv, dev) {
  const p = dev.params, o = 'o' + bshOp(dev);
  bshEnv(g, cv, [1, 2, 3, 4].map(i => +p[o + 'r' + i]), [1, 2, 3, 4].map(i => +p[o + 'l' + i]), false);
}
function bshEnvTono(g, cv, dev) {
  const p = dev.params;
  bshEnv(g, cv, [1, 2, 3, 4].map(i => +p['pr' + i]), [1, 2, 3, 4].map(i => +p['pl' + i]), true);
}
function bshClic(x, y, cv, dev) {
  const { cajas } = bshCajas(cv, dev);
  for (const op in cajas) { const c = cajas[op]; if (x >= c.x - 4 && x <= c.x + c.w + 4 && y >= c.y - 4 && y <= c.y + c.h + 4) return { k: 'op', v: +op - 1 }; }
  return null;
}

/* LA VOZ: el nombre y los .syx, debajo del dibujo del algoritmo. */
function bshVoz(dev, apply) {
  const bar = el('div', 'swbar');
  const nom = el('input', 'bshnom');
  nom.maxLength = 10; nom.value = String(dev.params.nom || ''); nom.spellcheck = false;
  nom.title = T('Nombre de la voz: diez letras, las que guarda un .syx');
  nom.style.cssText = 'width:84px;font:9px var(--mono);letter-spacing:.06em;background:var(--n0);color:var(--ink);border:1px solid var(--bisel);border-radius:2px;padding:2px 4px';
  nom.onchange = () => { H.push(); const v = nom.value.replace(/[^\x20-\x7e]/g, '').slice(0, 10); dev.params.nom = v; apply('nom', v); };
  nom.onkeydown = ev => ev.stopPropagation();
  const bC = el('button', 'sw', 'CARGAR .SYX');
  bC.title = T('Una voz suelta o un banco de 32: de un banco se elige la voz');
  bC.onclick = () => bshCargar(dev, apply, bC);
  const bG = el('button', 'sw', 'GUARDAR .SYX');
  bG.title = T('Guarda esta voz como .syx de una voz');
  bG.onclick = () => { const v = bshVced(dev.params); dl(new Blob([bshSyxVoz(v)], { type: 'application/octet-stream' }), (presetArchivo(bshNombreDe(v)) || 'bishop') + '.syx'); };
  bar.append(nom, bC, bG);
  return bar;
}
function bshPonerVoz(dev, apply, v) {
  H.push();
  const p = bshParamsDe(v);
  for (const k in p) { dev.params[k] = p[k]; apply(k, p[k]); }
  if (typeof renderChain === 'function') renderChain();
}
function bshCargar(dev, apply, btn) {
  const i = el('input'); i.type = 'file'; i.accept = '.syx,.SYX,application/octet-stream';
  i.onchange = async () => {
    const f = i.files && i.files[0]; if (!f) return;
    let voces = [];
    try { voces = bshLeerSyx(new Uint8Array(await f.arrayBuffer())); } catch (e) { voces = []; }
    if (!voces.length) { toast(T('Ese archivo no tiene voces de seis operadores')); return; }
    if (voces.length === 1) { bshPonerVoz(dev, apply, voces[0].v); return; }
    const items = voces.map((o, k) => [(k + 1) + ' · ' + (o.nombre || '—'), () => bshPonerVoz(dev, apply, o.v), null, null, true]);
    items.unshift([T('Añadir el banco a mis presets'), () => bshBancoAPresets(voces, f.name)], null);
    menuBajoBoton(btn, items);
  };
  i.click();
}
/* Un banco entero a los presets propios, con su categoría por el nombre y
   en su carpeta (la de Bishop): sin carpeta elegida, se pide. */
async function bshBancoAPresets(voces, archivo) {
  if (PRE.estado !== 'abierta' && !(await presetReabrir())) return;
  if (PRE.estado !== 'abierta') return;
  const vistos = new Set(); let n = 0;
  for (const o of voces) {
    let nombre = o.nombre || 'Voz'; let k = 2;
    while (vistos.has(nombre)) nombre = (o.nombre || 'Voz') + ' (' + (k++) + ')';
    vistos.add(nombre);
    try {
      await presetEscribir({ dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: 'bishop', nombre, cat: bshCategoria(o.nombre), params: bshParamsDe(o.v) });
      n++;
    } catch (e) { globalThis.calla?.(e) }
  }
  await presetLeer();
  toast(T('{n} voces de {x} en tus presets').replace('{n}', n).replace('{x}', String(archivo || '').replace(/\.syx$/i, '')));
}
/* Las notas de la guía para cada mando de Bishop, en los tres idiomas: las
   del operador se repiten para los seis. */
function bshNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const N = {
    on: ['Enciende o apaga el operador sin tocar su nivel.', 'Switches the operator on or off without touching its level.', "Encén o apaga l'operador sense tocar-ne el nivell."],
    r: ['Ritmo del tramo § de la envolvente: 99, casi instantáneo; 0, más de medio minuto.', 'Rate of envelope segment §: 99 is almost instant; 0 takes over half a minute.', "Ritme del tram § de l'envolupant: 99, gairebé instantani; 0, més de mig minut."],
    l: ['Nivel al que llega el tramo § de la envolvente. El 3 se sostiene mientras dura la nota; el 4 es donde empieza y acaba.', 'Level that envelope segment § reaches. Level 3 is held while the note lasts; level 4 is where it starts and ends.', "Nivell on arriba el tram § de l'envolupant. El 3 se sosté mentre dura la nota; el 4 és on comença i acaba."],
    bp: ['La tecla a partir de la cual el escalado sube o baja el nivel del operador.', 'The key from which scaling raises or lowers the operator level.', "La tecla a partir de la qual l'escalat puja o baixa el nivell de l'operador."],
    ld: ['Cuánto cambia el nivel por debajo del punto de corte.', 'How much the level changes below the break point.', 'Quant canvia el nivell per sota del punt de tall.'],
    rd: ['Cuánto cambia el nivel por encima del punto de corte.', 'How much the level changes above the break point.', 'Quant canvia el nivell per sobre del punt de tall.'],
    lc: ['La curva por debajo del punto: lineal o exponencial, bajando (−) o subiendo (+).', 'The curve below the point: linear or exponential, falling (−) or rising (+).', 'La corba per sota del punt: lineal o exponencial, baixant (−) o pujant (+).'],
    rc: ['La curva por encima del punto: lineal o exponencial, bajando (−) o subiendo (+).', 'The curve above the point: linear or exponential, falling (−) or rising (+).', 'La corba per sobre del punt: lineal o exponencial, baixant (−) o pujant (+).'],
    rs: ['Cuánto se aceleran las envolventes hacia el agudo.', 'How much the envelopes speed up towards the treble.', "Quant s'acceleren les envolupants cap a l'agut."],
    am: ['Cuánto le llega la modulación de amplitud del LFO.', 'How much of the LFO amplitude modulation reaches it.', "Quanta modulació d'amplitud del LFO li arriba."],
    kv: ['Cuánto cambia el nivel con la velocidad de la nota.', 'How much the level follows note velocity.', 'Quant canvia el nivell amb la velocitat de la nota.'],
    ol: ['Nivel del operador: el volumen si es portador, el índice de modulación si es modulador.', 'Operator level: volume for a carrier, modulation index for a modulator.', "Nivell de l'operador: el volum si és portador, l'índex de modulació si és modulador."],
    m: ['RELACIÓN sigue a la nota; FIJA suena siempre a la misma frecuencia.', 'RATIO follows the note; FIXED always sounds at the same frequency.', 'RELACIÓ segueix la nota; FIXA sona sempre a la mateixa freqüència.'],
    c: ['La relación con la nota (0 es ×0,5) o, en FIJA, la década: 1, 10, 100 o 1000 Hz.', 'The ratio to the note (0 is ×0.5) or, in FIXED, the decade: 1, 10, 100 or 1000 Hz.', 'La relació amb la nota (0 és ×0,5) o, en FIXA, la dècada: 1, 10, 100 o 1000 Hz.'],
    f: ['Suma a la relación hasta casi el doble, o multiplica la frecuencia fija hasta casi por diez.', 'Adds up to almost double the ratio, or multiplies the fixed frequency by almost ten.', 'Suma a la relació fins a gairebé el doble, o multiplica la freqüència fixa gairebé per deu.'],
    dt: ['Desafinación fina, de −7 a +7: dos operadores un poco separados baten.', 'Fine detune, −7 to +7: two slightly apart operators beat.', 'Desafinació fina, de −7 a +7: dos operadors una mica separats baten.']
  };
  const G = {
    op: ['Qué operador se edita. También se elige pulsándolo en el dibujo.', 'Which operator is being edited. You can also click it in the drawing.', "Quin operador s'edita. També es tria prement-lo al dibuix."],
    alg: ['Cómo se conectan los seis operadores: el dibujo lo enseña. Los de abajo suenan; los de arriba los modulan.', 'How the six operators connect, as the drawing shows. The bottom ones sound; the upper ones modulate them.', 'Com es connecten els sis operadors: el dibuix ho ensenya. Els de baix sonen; els de dalt els modulen.'],
    fb: ['Cuánto se modula a sí mismo el operador con la realimentación: de seno a sierra y a ruido.', 'How much the feedback operator modulates itself: from sine to saw to noise.', "Quant es modula a si mateix l'operador amb la realimentació: de sinus a serra i a soroll."],
    oks: ['SINC.: los osciladores empiezan en fase con cada nota; LIBRES: siguen girando.', 'SYNC: oscillators restart in phase on every note; FREE: they keep running.', 'SINC.: els oscil·ladors comencen en fase amb cada nota; LLIURES: continuen girant.'],
    pr: ['Ritmo del tramo § de la envolvente de tono.', 'Rate of pitch envelope segment §.', "Ritme del tram § de l'envolupant de to."],
    pl: ['Tono al final del tramo §: 50 es la nota; arriba sube y abajo baja, hasta cuatro octavas.', 'Pitch at the end of segment §: 50 is the note; above goes up and below goes down, up to four octaves.', 'To al final del tram §: 50 és la nota; amunt puja i avall baixa, fins a quatre octaves.'],
    lfw: ['Forma del LFO: triángulo, sierras, cuadrada, seno o muestreo aleatorio.', 'LFO shape: triangle, saws, square, sine or sample and hold.', "Forma del LFO: triangle, serres, quadrada, sinus o mostreig aleatori."],
    lfs: ['Velocidad del LFO, de una vuelta cada muchos segundos a casi 50 Hz.', 'LFO speed, from one cycle every many seconds to almost 50 Hz.', 'Velocitat del LFO, des d’una volta cada molts segons fins a gairebé 50 Hz.'],
    lfd: ['Cuánto tarda el LFO en entrar después de la nota.', 'How long the LFO takes to come in after the note.', 'Quant triga el LFO a entrar després de la nota.'],
    lpmd: ['Vibrato fijo: cuánto mueve el LFO el tono sin tocar nada.', 'Fixed vibrato: how much the LFO moves pitch without touching anything.', 'Vibrato fix: quant mou el LFO el to sense tocar res.'],
    lamd: ['Trémolo fijo: cuánto mueve el LFO el nivel de los operadores sensibles.', 'Fixed tremolo: how much the LFO moves the level of the sensitive operators.', 'Trèmolo fix: quant mou el LFO el nivell dels operadors sensibles.'],
    lpms: ['Escala de todo lo que mueve el tono desde el LFO, también la rueda.', 'Scales all pitch movement from the LFO, the wheel included.', 'Escala tot el que mou el to des del LFO, també la roda.'],
    lks: ['TECLA: el LFO vuelve a empezar con cada nota.', 'KEY: the LFO restarts on every note.', 'TECLA: el LFO torna a començar amb cada nota.'],
    trp: ['Transposición de la voz, dos octavas arriba o abajo.', 'Voice transpose, two octaves up or down.', 'Transposició de la veu, dues octaves amunt o avall.'],
    fino: ['Afinación fina, en centésimas.', 'Fine tuning, in cents.', 'Afinació fina, en cèntims.'],
    pb: ['Cuánto mueve el tono la rueda de inflexión, en semitonos.', 'Pitch bend wheel range, in semitones.', "Quant mou el to la roda d'inflexió, en semitons."],
    mpr: ['Cuánto mueve el tono la inflexión de cada nota (MPE), en semitonos.', 'Per-note pitch bend (MPE) range, in semitones.', "Quant mou el to la inflexió de cada nota (MPE), en semitons."],
    voc: ['Cuántas notas suenan a la vez, de 1 a 16.', 'How many notes sound at once, 1 to 16.', 'Quantes notes sonen alhora, d’1 a 16.'],
    por: ['Tiempo del portamento: 0 lo apaga.', 'Portamento time: 0 switches it off.', 'Temps del portament: 0 l’apaga.'],
    mono: ['MONO: una nota a la vez, que pasa a la siguiente sin volver a empezar las envolventes.', 'MONO: one note at a time, moving to the next without restarting the envelopes.', 'MONO: una nota alhora, que passa a la següent sense tornar a començar les envolupants.'],
    gli: ['GLISSANDO: el portamento salta por semitonos en vez de deslizarse.', 'GLISSANDO: portamento steps in semitones instead of sliding.', 'GLISSANDO: el portament salta per semitons en lloc de lliscar.'],
    mot: ['Cómo calcula los operadores: MARK I, con la resolución corta y el carácter algo granulado; MODERNO, limpio; OPL, con las ondas recortadas de los chips de dos operadores.', 'How operators are computed: MARK I, short resolution with a slightly grainy character; MODERN, clean; OPL, with the clipped waves of two-operator chips.', "Com calcula els operadors: MARK I, amb la resolució curta i el caràcter una mica granulat; MODERN, net; OPL, amb les ones retallades dels xips de dos operadors."],
    cut: ['Filtro paso bajo resonante a la salida. Al 100 % no hace nada.', 'Resonant low-pass filter on the output. At 100 % it does nothing.', 'Filtre passabaix ressonant a la sortida. Al 100 % no fa res.'],
    res: ['Resonancia del filtro de salida.', 'Output filter resonance.', 'Ressonància del filtre de sortida.'],
    vol: ['Volumen de salida. Las voces de fábrica lo traen puesto para sonar a la misma altura.', 'Output volume. The factory voices set it so they all play at the same loudness.', 'Volum de sortida. Les veus de fàbrica el porten posat per sonar a la mateixa alçada.']
  };
  const o = {};
  for (const k in G) {
    if (k === 'pr' || k === 'pl') { for (let j = 1; j <= 4; j++) o[k + j] = G[k][i].replace('§', j); }
    else o[k] = G[k][i];
  }
  for (let n = 1; n <= 6; n++) for (const k in N) {
    if (k === 'r' || k === 'l') { for (let j = 1; j <= 4; j++) o['o' + n + k + j] = N[k][i].replace('§', j); }
    else o['o' + n + k] = N[k][i];
  }
  return Object.assign(o, mwNotasGuia(lg));
}

})(); // ── fin de los nombres propios
