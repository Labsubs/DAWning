/* ============================================================================
   MORTY · el sonido, el panel y los .syx
   Un sonido son los 134 bytes de un volcado de Matrix-6, 6R o 1000: ocho del
   nombre y 126 mandos (manual de la Matrix-1000, «Single Patch Data Format»).
   Cada uno es un parámetro del dispositivo con la escala de la máquina, así
   que un .syx cargado suena exactamente como se programó y todo se
   automatiza. `MTY_P` va en el orden de los bytes: la fila es el byte.
   Lo que no es del sonido —las voces, el estéreo, la deriva, los LFO al
   tempo, el vibrato de la rueda, el volumen— va aparte (`o` en los mensajes
   del motor) y no viaja en los .syx.
   Los índices de opciones se guardan en los proyectos: lo nuevo, AL FINAL.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
/* Lo que usan las demás partes, en un solo nombre: el instrumento (INSTS), la guía, el visor y los de fábrica. */
const MORTY = { params: mtyParams, layout: mtyLayout, leerSyx: mtyLeerSyx, syx: mtySyx, paramsDe: mtyParamsDe, bytes: mtyBytes, dibujar: mtyDibujar, categoria: mtyCategoria, notasGuia: mtyNotasGuia, IDX: {}, fab: null };
Object.assign(globalThis, { MORTY });
/* Los rótulos de los conmutadores, de ocho letras como mucho: el panel es
   largo y cada columna mide lo que su rótulo más ancho. El nombre entero sale
   al pasar por encima, y qué hace cada posición, en su nota. */
const MTY_ONDAS1 = ['NINGUNA', 'PULSO', 'SIERRA', 'PUL+SIE'];
const MTY_ONDAS2 = ['NINGUNA', 'PULSO', 'SIERRA', 'PUL+SIE', 'RUIDO', 'PUL+RUI', 'SIE+RUI', 'TODAS'];
const MTY_PALANCAS = ['NO RUEDA', 'INFLEX.', 'VIBRATO', 'INF+VIB'];
const MTY_TECLADO = ['FIJO', 'PORTA', 'TECLADO', 'TEC+POR'];
const MTY_FORMAS = ['TRIÁNG.', 'SIERRA ↑', 'SIERRA ↓', 'CUADRADA', 'ALEAT.', 'RUIDO', 'MUESTREA'];
const MTY_TRIG_LFO = ['LIBRE', 'LEGATO', 'NOTA', 'EXTERNO'];
const MTY_TRIG_ENV = ['LEGATO', 'LEGATO 0', 'NOTA', 'NOTA 0', 'EXT.', 'EXT. 0', 'EXT. N.', 'EXT. N.0'];
const MTY_MODO_ENV = ['ADSR', 'DADR', 'ENTERA', 'DADR E.'];
const MTY_ENV_LFO = ['TECLA', 'LFO+TEC', 'LFO 1', 'LFO+TEC2'];
const MTY_TRIG_RAMPA = ['R1 LEG.', 'R1 NOTA', 'R1 EXT.', 'R1 EXT.N'];
const MTY_SRC = ['—', 'Envolvente 1', 'Envolvente 2', 'Envolvente 3', 'LFO 1', 'LFO 2', 'Vibrato', 'Rampa 1', 'Rampa 2', 'Teclado', 'Portamento',
  'Seguimiento', 'Tecla pulsada', 'Velocidad', 'Velocidad al soltar', 'Presión', 'Expresión (CC 11)', 'Pedal (CC 64)', 'Inflexión', 'Rueda de mod.', 'Deslizamiento (MPE)'];
const MTY_DST = ['—', 'Tono DCO 1', 'Ancho DCO 1', 'Forma DCO 1', 'Tono DCO 2', 'Ancho DCO 2', 'Forma DCO 2', 'Mezcla', 'FM del filtro', 'Corte', 'Resonancia', 'VCA 1', 'VCA 2'];
for (let e = 1; e <= 3; e++) ['Retardo', 'Ataque', 'Caída', 'Relajación', 'Nivel'].forEach(s => MTY_DST.push(s + ' env. ' + e));
MTY_DST.push('Velocidad LFO 1', 'Nivel LFO 1', 'Velocidad LFO 2', 'Nivel LFO 2', 'Tiempo del portamento');
const MTY_DST_GRUPOS = [['', [0]], ['DCO 1', [1, 2, 3]], ['DCO 2', [4, 5, 6]], ['Filtro', [9, 10, 8]], ['Amplitud', [7, 11, 12]],
  ['Envolvente 1', [13, 14, 15, 16, 17]], ['Envolvente 2', [18, 19, 20, 21, 22]], ['Envolvente 3', [23, 24, 25, 26, 27]], ['LFOs', [28, 29, 30, 31]], ['Portamento', [32]]];
const MTY_DIVS = HO_DIVN;
const mtyMas = v => { v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };
const mtySt = v => '+' + Math.round(v) + ' st';
/* Los 126 mandos, en el orden de los bytes 8 a 133:
   [clave, nombre, rótulo corto, mínimo, máximo, de partida, sección, más]. */
const MTY_P = (() => {
  const l = [], S = (k, n, c, a, b, d, sec, x) => l.push([k, n, c, a, b, d, sec, x || {}]);
  const sw = (k, n, op, d, sec) => S(k, n, n, 0, op.length - 1, d, sec, { sw: op, sinApagado: 1 });
  const A = (k, n, c, sec) => S(k, n, c, -63, 63, 0, sec, { bipolar: 1, format: mtyMas });
  sw('km', 'Reparto de las voces', ['REASIGNA', 'ROTA', 'UNÍSONO', 'ROBA'], 0, 'VOZ');
  S('d1f', 'DCO 1 · Tono', 'Tono', 0, 63, 0, 'DCO 1', { format: mtySt });
  S('d1s', 'DCO 1 · Forma', 'Forma', 0, 63, 0, 'DCO 1');
  S('d1w', 'DCO 1 · Ancho del pulso', 'Ancho', 0, 63, 31, 'DCO 1');
  sw('d1l', 'DCO 1 · Ruedas', MTY_PALANCAS, 3, 'DCO 1');
  sw('d1o', 'DCO 1 · Ondas', MTY_ONDAS1, 2, 'DCO 1');
  S('d2f', 'DCO 2 · Tono', 'Tono', 0, 63, 0, 'DCO 2', { format: mtySt });
  S('d2s', 'DCO 2 · Forma', 'Forma', 0, 63, 0, 'DCO 2');
  S('d2w', 'DCO 2 · Ancho del pulso', 'Ancho', 0, 63, 31, 'DCO 2');
  sw('d2l', 'DCO 2 · Ruedas', MTY_PALANCAS, 3, 'DCO 2');
  sw('d2o', 'DCO 2 · Ondas', MTY_ONDAS2, 2, 'DCO 2');
  S('d2d', 'DCO 2 · Desafinado', 'Desafin.', -31, 31, 4, 'DCO 2', { bipolar: 1, format: mtyMas });
  S('mix', 'Mezcla de los DCO', 'Mezcla', 0, 63, 31, 'MEZCLA', { format: v => { const m = Math.round(v / 63 * 100); return m === 49 || m === 51 ? '1 = 2' : m < 50 ? '2 +' + (100 - 2 * m) : '1 +' + (2 * m - 100); } });
  sw('d1g', 'DCO 1 · Portamento', ['NO PORTA', 'PORTA', 'NO POR.2', 'PORTA 2'], 0, 'DCO 1');
  sw('d1c', 'DCO 1 · Clic', ['NO CLIC', 'CLIC'], 0, 'DCO 1');
  sw('d2k', 'DCO 2 · Teclado', MTY_TECLADO, 2, 'DCO 2');
  sw('d2c', 'DCO 2 · Clic', ['NO CLIC', 'CLIC'], 0, 'DCO 2');
  sw('syn', 'Sincronía', ['NO SINC', 'SINC 1', 'SINC 2', 'SINC 3'], 0, 'DCO 1');
  S('fc', 'Corte', 'Corte', 0, 127, 80, 'FILTRO');
  S('fr', 'Resonancia', 'Resonancia', 0, 63, 0, 'FILTRO');
  sw('fl', 'Filtro · Ruedas', MTY_PALANCAS, 0, 'FILTRO');
  sw('fk', 'Filtro · Teclado', MTY_TECLADO, 2, 'FILTRO');
  S('fm', 'FM del filtro por el DCO 1', 'FM', 0, 63, 0, 'FILTRO');
  S('va', 'Nivel del VCA 1', 'VCA 1', 0, 63, 63, 'MEZCLA');
  S('pr', 'Portamento', 'Portamento', 0, 63, 0, 'VOZ');
  sw('pm', 'Portamento · Modo', ['VEL.FIJA', 'TPO.FIJO', 'EXPON.', 'EXPON. 2'], 0, 'VOZ');
  sw('pl', 'Portamento · Legato', ['SIEMPRE', 'LIGADAS'], 0, 'VOZ');
  for (let i = 1; i <= 2; i++) {
    const N = 'LFO ' + i + ' · ', K = 'l' + i;
    S(K + 'v', N + 'Velocidad', 'Velocidad', 0, 63, i === 1 ? 40 : 20, 'LFO');
    sw(K + 't', N + 'Disparo', MTY_TRIG_LFO, 0, 'LFO');
    sw(K + 'g', N + 'Suavizado', ['ESCALÓN', 'SUAVE'], 0, 'LFO');
    sw(K + 'o', N + 'Forma', MTY_FORMAS, 0, 'LFO');
    S(K + 'p', N + 'Punto de arranque', 'Arranque', 0, 31, 0, 'LFO');
    S(K + 'm', N + 'Lo que muestrea', 'Muestrea', 0, 20, 9, 'LFO', { nombres: MTY_SRC });
    S(K + 'a', N + 'Nivel', 'Nivel', 0, 63, i === 1 ? 0 : 63, 'LFO');
  }
  const E = [[0, 0, 20, 30, 20, 0], [0, 0, 20, 63, 10, 63], [0, 0, 20, 0, 10, 63]];
  for (let i = 1; i <= 3; i++) {
    const N = 'Env. ' + i + ' · ', K = 'e' + i, D = E[i - 1];
    sw(K + 't', N + 'Disparo', MTY_TRIG_ENV, 3, 'ENVOLVENTE');
    [['h', 'Retardo'], ['a', 'Ataque'], ['d', 'Caída'], ['s', 'Sostenido'], ['r', 'Relajación'], ['n', 'Nivel']].forEach(([q, n], j) =>
      S(K + q, N + n, n, 0, 63, j === 5 ? 63 : D[j], 'ENVOLVENTE'));
    sw(K + 'l', N + 'Quién la dispara', MTY_ENV_LFO, 0, 'ENVOLVENTE');
    sw(K + 'm', N + 'Modo', MTY_MODO_ENV, 0, 'ENVOLVENTE');
  }
  S('ts', 'Seguimiento · Origen', 'Origen', 0, 20, 9, 'RAMPAS', { nombres: MTY_SRC });
  for (let j = 1; j <= 5; j++) S('t' + j, 'Seguimiento · Punto ' + j, 'Punto ' + j, 0, 63, [0, 15, 31, 47, 63][j - 1], 'RAMPAS');
  S('r1v', 'Rampa 1 · Velocidad', 'Rampa 1', 0, 63, 30, 'RAMPAS'); sw('r1t', 'Rampa 1 · Disparo', MTY_TRIG_RAMPA, 0, 'RAMPAS');
  S('r2v', 'Rampa 2 · Velocidad', 'Rampa 2', 0, 63, 30, 'RAMPAS'); sw('r2t', 'Rampa 2 · Disparo', MTY_TRIG_RAMPA.map(s => s.replace('1', '2')), 0, 'RAMPAS');
  A('d1fl', 'DCO 1 · Tono por el LFO 1', 'LFO 1→tono', 'DCO 1'); A('d1wl', 'DCO 1 · Ancho por el LFO 2', 'LFO 2→anch.', 'DCO 1');
  A('d2fl', 'DCO 2 · Tono por el LFO 1', 'LFO 1→tono', 'DCO 2'); A('d2wl', 'DCO 2 · Ancho por el LFO 2', 'LFO 2→anch.', 'DCO 2');
  A('fe', 'Corte por la envolvente 1', 'Env. 1', 'FILTRO'); A('fp', 'Corte por la presión', 'Presión', 'FILTRO');
  A('vv1', 'VCA 1 por la velocidad', 'Vel.→VCA 1', 'MEZCLA'); S('ve', 'VCA 2 por la envolvente 2', 'Env. 2', -63, 63, 63, 'MEZCLA', { bipolar: 1, format: mtyMas });
  for (let i = 1; i <= 3; i++) A('e' + i + 'v', 'Env. ' + i + ' · Nivel por la velocidad', 'Por vel.', 'ENVOLVENTE');
  A('l1r', 'LFO 1 · Nivel por la rampa 1', 'Rampa 1', 'LFO'); A('l2r', 'LFO 2 · Nivel por la rampa 2', 'Rampa 2', 'LFO');
  A('pv', 'Portamento por la velocidad', 'Vel.→porta.', 'VOZ');
  A('me', 'FM por la envolvente 3', 'Env. 3→FM', 'FILTRO'); A('mp', 'FM por la presión', 'Pres.→FM', 'FILTRO');
  A('l1p', 'LFO 1 · Velocidad por la presión', 'Pres.→vel.', 'LFO'); A('l2k', 'LFO 2 · Velocidad por el teclado', 'Tecla→vel.', 'LFO');
  for (let i = 1; i <= 10; i++) {
    S('m' + i + 's', 'Origen ' + i, null, 0, 20, 0, 'MODULACIÓN', { sw: MTY_SRC });
    A('m' + i + 'a', 'Cantidad ' + i, null, 'MODULACIÓN');
    S('m' + i + 'd', 'Destino ' + i, null, 0, 32, 0, 'MODULACIÓN', { sw: MTY_DST });
  }
  return l;
})();
const MTY_IDX = MORTY.IDX; MTY_P.forEach((x, i) => { MTY_IDX[x[0]] = i; });
/* Las filas de la envolvente y del LFO van en la máquina por este orden:
   disparo, retardo, ataque, caída, sostenido, relajación, nivel, LFO, modo. */
function mtyParams() {
  const re = { hook() { if (typeof renderChain === 'function') renderChain(); } };
  const l = [{ k: 'env', n: 'Envolvente que se edita', corto: 'Envolvente', min: 0, max: 2, d: 1, step: 1, sw: ['ENV. 1', 'ENV. 2', 'ENV. 3'], noauto: 1, sinApagado: 1, sec: 'ENVOLVENTE', hook: re.hook },
    { k: 'lfo', n: 'LFO que se edita', corto: 'LFO', min: 0, max: 1, d: 0, step: 1, sw: ['LFO 1', 'LFO 2'], noauto: 1, sinApagado: 1, sec: 'LFO', hook: re.hook }];
  MTY_P.forEach(([k, n, corto, min, max, d, sec, x]) => {
    const p = Object.assign({ k, n, min, max, d, step: 1, sec }, x);
    if (corto) p.corto = corto;
    if (x.nombres) { p.format = v => T(MTY_SRC[Math.round(v)] || ''); delete p.nombres; }
    l.push(p);
  });
  for (let i = 1; i <= 2; i++) l.push(
    { k: 'l' + i + 'sy', n: 'LFO ' + i + ' · Al tempo', min: 0, max: 1, d: 0, step: 1, sw: ['SUELTO', 'TEMPO'], sinApagado: 1, sec: 'LFO', hook: re.hook },
    { k: 'l' + i + 'dv', n: 'LFO ' + i + ' · División', corto: 'División', min: 0, max: MTY_DIVS.length - 1, d: 4, step: 1, sec: 'LFO', format: v => MTY_DIVS[Math.round(v)] || '' });
  l.push({ k: 'vv', n: 'Vibrato · Velocidad', corto: 'Velocidad', min: 0, max: 63, d: 40, step: 1, sec: 'VIBRATO' },
    { k: 'vc', n: 'Vibrato · Siempre', corto: 'Siempre', min: 0, max: 63, d: 0, step: 1, sec: 'VIBRATO' },
    { k: 'vr', n: 'Vibrato · Por la rueda', corto: 'Rueda', min: 0, max: 63, d: 24, step: 1, sec: 'VIBRATO' },
    { k: 'vo', n: 'Vibrato · Forma', min: 0, max: 5, d: 0, step: 1, sw: MTY_FORMAS.slice(0, 6), sinApagado: 1, sec: 'VIBRATO' },
    { k: 'voc', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['6 VOCES', '12 VOCES'], sinApagado: 1, sec: 'VOZ' },
    { k: 'pri', n: 'Nota del unísono', min: 0, max: 1, d: 1, step: 1, sw: ['GRAVE', 'ÚLTIMA'], sinApagado: 1, sec: 'VOZ' },
    { k: 'pb', n: 'Rango de inflexión', corto: 'Inflexión', min: 0, max: 24, d: 2, step: 1, u: ' st', sec: 'VOZ' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'VOZ' },
    { k: 'afi', n: 'Afinación', min: -100, max: 100, d: 0, step: 1, u: ' ct', bipolar: 1, sec: 'VOZ' },
    { k: 'der', n: 'Deriva entre voces', corto: 'Deriva', min: 0, max: 50, d: 0, step: 1, u: ' ct', sec: 'VOZ' },
    { k: 'anc', n: 'Anchura estéreo', corto: 'Estéreo', min: 0, max: 1, d: 0, format: v => Math.round(v * 100) + ' %', sec: 'SALIDA' },
    { k: 'vol', n: 'Volumen', min: -24, max: 24, d: 0, u: ' dB', sec: 'SALIDA' },
    { k: 'nom', n: 'Nombre del sonido', d: 'INIT', hidden: 1, noauto: 1 });
  return l;
}
let MTY_CORTOS = null;
const mtyEnv = dev => 1 + Math.max(0, Math.min(2, Math.round(+dev.params.env)));
function mtyLayout(dev) {
  if (!MTY_CORTOS) { MTY_CORTOS = {}; mtyParams().forEach(d => { if (d.corto) MTY_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => MTY_CORTOS[k] ? [k, MTY_CORTOS[k]] : k));
  const e = 'e' + mtyEnv(dev), i = 1 + (Math.round(+dev.params.lfo) || 0), L = 'l' + i, tempo = Math.round(+dev.params[L + 'sy']);
  const sec = (t, cols, sw) => Object.assign({ t, cols: c(cols) }, sw ? { sw, swDer: 1, swCol: 1, swMini: 1 } : {});
  return [
    { t: 'SONIDO', propio: mtySonido, visor: { lado: 1, w: 116, h: 120, dib: 'morty' }, cols: c([]) },
    sec('DCO 1', [['d1f', 'd1s', 'd1w'], ['d1fl', 'd1wl']], ['d1o', 'syn', 'd1l', 'd1g', 'd1c']),
    sec('DCO 2', [['d2f', 'd2s', 'd2w'], ['d2d', 'd2fl', 'd2wl']], ['d2o', 'd2k', 'd2l', 'd2c']),
    sec('MEZCLA', [['mix', 'va'], ['ve', 'vv1']]),
    sec('FILTRO', [['fc', 'fr', 'fe'], ['fp', 'fm', 'me'], ['mp']], ['fk', 'fl']),
    sec('ENVOLVENTE', [[e + 'h', e + 'a', e + 'd'], [e + 's', e + 'r'], [e + 'n', e + 'v']], ['env', e + 't', e + 'l', e + 'm']),
    sec('LFO', [[tempo ? L + 'dv' : L + 'v', L + 'a', L + 'r'], [i === 1 ? 'l1p' : 'l2k', L + 'p', L + 'm']], ['lfo', L + 'o', L + 'sy', L + 't', L + 'g']),
    sec('RAMPAS', [['r1v', 'r2v', 'ts'], ['t1', 't2', 't3'], ['t4', 't5']], ['r1t', 'r2t']),
    sec('VIBRATO', [['vv', 'vc', 'vr']], ['vo']),
    sec('VOZ', [['pr', 'pv', 'der'], ['pb', 'mpr', 'afi']], ['km', 'voc', 'pri', 'pm', 'pl']),
    { t: 'MODULACIÓN', matriz: { n: 10, cols: 3, grupos: MTY_DST_GRUPOS } },
    sec('SALIDA', [['anc', 'vol']])
  ];
}

/* LOS .SYX. Un sonido es F0 10 06 01 número (134 bytes en mitades, la baja
   primero) suma F7; con 0D en vez de 01 va al búfer de edición. Un banco son
   muchos seguidos. El nombre, en ASCII o en los seis bits de la Matrix-6; el
   que pone la Matrix-1000 («BNK3: 27») no es un nombre: se usa el del archivo. */
const mtyValor = (i, b) => {
  const [, , , min, max] = MTY_P[i];
  let v = b;
  if (min < 0) v = b > 127 ? b - 256 : b > 63 ? b - 128 : b;
  return v < min || v > max ? (min < 0 ? Math.max(min, Math.min(max, v)) : max === 6 || max === 20 || max === 32 ? 0 : Math.min(max, v)) : v;
};
function mtyLeerSyx(u8, archivo) {
  const out = [], base = String(archivo || 'Matrix').replace(/\.[^.]+$/, '').replace(/^.*[\\/]/, '');
  let i = 0;
  while (i < u8.length) {
    if (u8[i] !== 0xf0) { i++; continue; }
    let j = i + 1; const fr = [];
    while (j < u8.length && u8[j] !== 0xf7 && u8[j] !== 0xf0) { if (u8[j] < 0xf8) fr.push(u8[j]); j++; }
    i = u8[j] === 0xf7 ? j + 1 : j;
    if (fr.length < 272 || fr[0] !== 0x10 || fr[1] !== 6 || (fr[2] !== 1 && fr[2] !== 0x0d)) continue;
    const nib = fr.slice(4, 272);
    if (nib.some(x => x > 15)) continue;
    const b = new Uint8Array(134);
    for (let k = 0; k < 134; k++) b[k] = nib[2 * k] | nib[2 * k + 1] << 4;
    let n = String.fromCharCode(...[...b.subarray(0, 8)].map(x => { x &= 127; return x < 32 ? x + 64 : x; })).replace(/[^\x21-\x7a]/g, ' ').replace(/@+$/, '').trim();
    if (!n || /^BNK\d/.test(n) || /^(.)\1{5,}$/.test(n)) n = base + (fr[2] === 1 && u8.length > 400 ? ' ' + String(fr[3]).padStart(2, '0') : '');
    out.push({ nombre: n, num: fr[3], v: Array.from({ length: 126 }, (_, k) => mtyValor(k, b[8 + k])) });
  }
  return out;
}
const mtyNom8 = n => String(n == null ? '' : n).toUpperCase().replace(/[^\x20-\x5f]/g, '').slice(0, 8);
/* Los 126 valores de un dispositivo, y al revés. */
function mtyBytes(p) {
  return MTY_P.map(([k, , , min, max, d]) => { const v = Math.round(+p[k]); return v === v ? Math.max(min, Math.min(max, v)) : d; });
}
function mtyParamsDe(v, nombre) {
  const p = {};
  MTY_P.forEach(([k], i) => { p[k] = v[i]; });
  p.nom = mtyNom8(nombre) || 'MATRIX';
  return p;
}
function mtySyx(p, num) {
  const b = [...mtyNom8(p.nom).padEnd(8, ' ')].map(c => c.charCodeAt(0)).concat(mtyBytes(p).map(x => x & 255));
  const o = [0xf0, 0x10, 0x06, 0x01, num || 0]; let s = 0;
  b.forEach(x => { o.push(x & 15, x >> 4); s += x; });
  o.push(s & 127, 0xf7);
  return new Uint8Array(o);
}
/* LA CATEGORÍA de un sonido: por su nombre si lo dice y, si no, por cómo está
   hecho (las envolventes, el filtro, los osciladores). */
const MTY_CATS = [
  ['Percusión', /DRUM|TOM\b|TOMS|SNAR|KICK|CYMB|CONGA|TIMP|PERC|HI ?HAT|CLAP|WOODBL/i], ['Bajos', /BASS(?!OON)|BASE\b|BAS\b/i],
  ['Órganos', /ORG(?!Y)|ORGAN|B-?3|LESLIE|CHURCH/i], ['Campanas', /BELL|BEL\b|VIBE|VIBR?A|MARIM|XYLO|GONG|CHIME|CELEST|GLOCK|STEEL/i],
  ['Teclas', /PIAN|PNO|CLAV|HARPS|RHOD|E\.?P\b|WURL|KEYS/i], ['Metales', /BRASS|BRS|HORN|TRUMP|TRPT|TROMB|TUBA|SAX/i],
  ['Cuerdas', /STR(?!A)|STRG|VIOL|CELL|VLN|ORCH|SYMPH|BOW/i], ['Plucks', /GUIT|GTR|HARP|KOTO|SITAR|BANJO|PLUCK|PIZZ|\bLUTE/i],
  ['Leads', /LEAD|SOLO|SYNC|FLUT|WHIST|OBOE|CLAR|BASSOON/i], ['Pads', /PAD|CHOIR|VOICE|VOX|VOC|AAH|OOH|SOFT/i],
  ['Texturas', /WIND|SWEEP|SPACE|SURF|SWE?E?PS?\b|OCEAN|RAIN|STORM|NOISE/i], ['Experimentales', /FX\b|LASER|UFO|ALIEN|HELI|SIREN|BOMB|EXPL/i]];
function mtyCategoria(v, nombre) {
  for (const [c, re] of MTY_CATS) if (nombre && re.test(nombre)) return c;
  const g = k => v[MTY_IDX[k]], at = g('e2a'), ca = g('e2d'), so = g('e2s'), re = g('e2r'), ruido = g('d2o') & 4, fm = g('fm') > 25 && (g('d1o') || 0) > 0;
  if (ruido && !(g('d1o') & 3) && g('fr') < 55) return 'Texturas';
  if (so < 16) {
    if (fm && ca > 36) return 'Campanas';
    if (g('d2f') > 26 && ca > 30) return 'Campanas';
    return ca > 30 ? 'Teclas' : 'Plucks';
  }
  /* Los sostenidos: por lo que tardan en entrar y en irse, y por lo que hace el filtro. */
  if (at > 24) return re > 36 ? 'Pads' : 'Cuerdas';
  if (g('km') === 2) return g('fr') > 40 || g('fc') < 30 ? 'Bajos' : 'Leads';
  if (g('fr') > 45 && g('fc') < 35 && at < 5) return 'Bajos';
  if (g('syn')) return 'Leads';
  if (re > 40) return g('fr') > 40 || Math.abs(g('fe')) > 40 ? 'Texturas' : 'Pads';
  const abre = g('fe') > 24 && g('fc') < 60, sierras = (g('d1o') | g('d2o')) & 2;
  if (abre && sierras && re < 34 && g('fr') < 30) return 'Metales';
  if (at > 9) return re > 24 ? 'Cuerdas' : 'Leads';
  if (re < 12 && !abre && g('fr') < 20) return 'Órganos';
  return re < 20 && so < 40 ? 'Stabs' : 'Leads';
}

/* EL SONIDO: el nombre y los .syx, debajo del dibujo. */
function mtySonido(dev, apply) {
  const bar = el('div', 'swbar col');
  bar.style.alignSelf = 'flex-start';
  const nom = el('input', 'cztnom');
  nom.maxLength = 8; nom.value = String(dev.params.nom || ''); nom.spellcheck = false;
  nom.title = T('Nombre del sonido: las ocho letras que guarda un .syx de Matrix');
  nom.style.cssText = 'width:116px;box-sizing:border-box;font:9px var(--mono);letter-spacing:.06em;background:var(--n0);color:var(--ink);border:1px solid var(--bisel);border-radius:2px;padding:2px 4px;text-transform:uppercase';
  nom.onchange = () => { H.push(); const v = mtyNom8(nom.value); dev.params.nom = v; apply('nom', v); };
  nom.onkeydown = ev => ev.stopPropagation();
  const bC = el('button', 'sw mini fino', 'CARGAR .SYX');
  bC.title = T('Sonidos o bancos de Matrix-6, 6R y 1000, uno o varios archivos: de varios sonidos se elige uno o se añaden todos a los presets');
  bC.onclick = () => mtyCargar(dev, apply, bC);
  const bG = el('button', 'sw mini fino', 'GUARDAR .SYX');
  bG.title = T('Guarda este sonido como .syx de Matrix-1000, con su nombre');
  bG.onclick = () => dl(new Blob([mtySyx(dev.params)], { type: 'application/octet-stream' }), (presetArchivo(String(dev.params.nom || '')) || 'morty') + '.syx');
  bar.append(nom, bC, bG);
  return bar;
}
function mtyPoner(dev, apply, s) {
  H.push();
  const p = mtyParamsDe(s.v, s.nombre);
  for (const k in p) { dev.params[k] = p[k]; apply(k, p[k]); }
  if (typeof renderChain === 'function') renderChain();
}
function mtyCargar(dev, apply, btn) {
  const i = el('input'); i.type = 'file'; i.multiple = true; i.accept = '.syx,.SYX,application/octet-stream';
  i.onchange = async () => {
    const fs = [...(i.files || [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); if (!fs.length) return;
    const l = [];
    for (const f of fs) { try { l.push(...mtyLeerSyx(new Uint8Array(await f.arrayBuffer()), f.name)); } catch (e) { globalThis.calla?.(e) } }
    if (!l.length) { toast(T('Ahí no hay sonidos de Matrix-6 ni de Matrix-1000')); return; }
    if (l.length === 1) { mtyPoner(dev, apply, l[0]); return; }
    const items = l.map((o, k) => [(k + 1) + ' · ' + o.nombre, () => mtyPoner(dev, apply, o), null, null, true]);
    items.unshift([T('Añadir los sonidos a mis presets'), () => mtyBancoAPresets(l, fs.length === 1 ? fs[0].name : T('{n} archivos').replace('{n}', fs.length))], '-');
    menuBajoBoton(btn, items);
  };
  i.click();
}
async function mtyBancoAPresets(l, archivo) {
  if (PRE.estado !== 'abierta' && !(await presetReabrir())) return;
  if (PRE.estado !== 'abierta') return;
  const vistos = new Set(); let n = 0;
  for (const o of l) {
    let nombre = o.nombre, k = 2;
    while (vistos.has(nombre)) nombre = o.nombre + ' (' + (k++) + ')';
    vistos.add(nombre);
    try {
      await presetEscribir({ dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: 'morty', nombre, cat: mtyCategoria(o.v, o.nombre), params: mtyParamsDe(o.v, o.nombre) });
      n++;
    } catch (e) { globalThis.calla?.(e) }
  }
  await presetLeer();
  toast(T('{n} sonidos de {x} en tus presets').replace('{n}', n).replace('{x}', String(archivo || '').replace(/\.syx$/i, '')));
}

/* EL DIBUJO: arriba, dos ciclos de los osciladores mezclados, sin filtrar;
   abajo, las tres envolventes, con la que se edita encima. */
function mtyDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, n = k => Math.round(+p[k]) || 0, col = pantFam('morty'), pad = 8, M = W - 2 * pad;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  /* La rampa va de 0 a su alto; el pliegue a la mitad hace del diente un triángulo. */
  const onda = (o, forma, ancho, f) => {
    const alto = 1 + forma / 63;
    let y = 0;
    if (o & 2) { const r = f * alto; y += (r < 1 ? r : 2 - r) * 2 - 1; }
    if (o & 1) { const w = Math.min(0.98, (ancho + 1) / 64); y += f < w ? 1 : -1; }
    return y;
  };
  const m = n('mix') / 63, r2 = Math.pow(2, (n('d2f') - n('d1f')) / 12), h1 = H * 0.5, y0 = h1 / 2 + 4;
  const ys = []; let pk = 0.01, az = 1;
  for (let i = 0; i < M; i++) {
    const t = i / M * 2, a = onda(n('d1o') & 3, n('d1s'), n('d1w'), t % 1), b0 = onda(n('d2o') & 3, n('d2s'), n('d2w'), (t * r2) % 1);
    az = (az * 16807) % 2147483647;
    const b = n('d2o') & 4 ? az / 1073741823 - 1 : b0, y = a * m + b * (1 - m);
    ys.push(y); pk = Math.max(pk, Math.abs(y));
  }
  g.fillStyle = TEMA.n2; g.fillRect(pad, Math.round(y0), M, 1);
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath();
  ys.forEach((y, i) => { const yy = y0 - y / pk * (h1 / 2 - 8); if (i) g.lineTo(pad + i, yy); else g.moveTo(pad, yy); });
  g.stroke();
  const base = H - 7, alto = H - h1 - 16, T4 = v => Math.pow(v / 63, 1.6), ed = mtyEnv(dev);
  const env = (i, est, lw) => {
    const e = 'e' + i, N = n(e + 'n') / 63 * alto, s = n(e + 's') / 63, pts = [[0, 0]];
    let x = T4(n(e + 'h')); pts.push([x, 0]);
    x += T4(n(e + 'a')); pts.push([x, 1]);
    const d = T4(n(e + 'd')); for (let k = 1; k <= 8; k++) pts.push([x + d * k / 8, s + (1 - s) * Math.pow(1 - k / 8, 2)]);
    x += d + 0.35; pts.push([x, s]);
    const r = T4(n(e + 'r')); for (let k = 1; k <= 8; k++) pts.push([x + r * k / 8, s * Math.pow(1 - k / 8, 2)]);
    const tot = 3.2;
    g.strokeStyle = est; g.lineWidth = lw; g.beginPath();
    pts.forEach(([t, l], k) => { const X = pad + Math.min(1, t / tot) * M, Y = base - l * N; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); });
    g.stroke();
  };
  for (let i = 1; i <= 3; i++) if (i !== ed) env(i, TEMA.n4 || TEMA.n3, 1);
  env(ed, col, 1.8);
  g.lineWidth = 1;
}
/* LOS TEXTOS de cada mando, en los tres idiomas: los de la guía y los del
   globo de ayuda. `i` es 0, 1 o 2: español, inglés y catalán. */
function mtyNotasGuia(id) {
  const i = id === 'en' ? 1 : id === 'ca' ? 2 : 0, o = {};
  const G = {
    d1f: ['Afinación del oscilador 1, de 0 a 63 semitonos por encima de la nota.', 'Oscillator 1 tuning, 0 to 63 semitones above the note.', 'Afinació de l’oscil·lador 1, de 0 a 63 semitons per sobre de la nota.'],
    d1s: ['Forma de la SIERRA: de sierra a triángulo. Sin la SIERRA encendida no hace nada.', 'Shape of the SAW: from saw to triangle. It does nothing with the SAW off.', 'Forma de la SERRA: de serra a triangle. Sense la SERRA encesa no fa res.'],
    d1w: ['Ancho del PULSO: 31 es cuadrada y hacia los extremos se estrecha.', 'Width of the PULSE: 31 is square, and it narrows towards the ends.', 'Amplada del POLS: 31 és quadrada i cap als extrems s’estreny.'],
    d1l: ['Qué ruedas mueven el tono del oscilador 1: la de inflexión, el vibrato, las dos o ninguna.', 'Which wheels move oscillator 1’s pitch: bend, vibrato, both or neither.', 'Quines rodes mouen el to de l’oscil·lador 1: la d’inflexió, el vibrato, totes dues o cap.'],
    d1o: ['Ondas del oscilador 1: pulso, sierra, las dos a la vez o ninguna.', 'Oscillator 1 waves: pulse, saw, both at once or none.', 'Ones de l’oscil·lador 1: pols, serra, totes dues alhora o cap.'],
    d1fl: ['Cuánto mueve el LFO 1 el tono del oscilador 1.', 'How much LFO 1 moves oscillator 1’s pitch.', 'Quant mou l’LFO 1 el to de l’oscil·lador 1.'],
    d1wl: ['Cuánto mueve el LFO 2 el ancho del pulso del oscilador 1.', 'How much LFO 2 moves oscillator 1’s pulse width.', 'Quant mou l’LFO 2 l’amplada del pols de l’oscil·lador 1.'],
    d1g: ['Si el oscilador 1 sigue el portamento. Las posiciones con un 2 hacen lo mismo que las otras; están para guardar el .syx como vino.', 'Whether oscillator 1 follows portamento. The positions marked 2 do the same as the others; they are there to save the .syx as it came.', 'Si l’oscil·lador 1 segueix el portament. Les posicions amb un 2 fan el mateix que les altres; hi són per desar el .syx tal com va venir.'],
    d1c: ['Un clic al empezar cada nota del oscilador 1.', 'A click at the start of each of oscillator 1’s notes.', 'Un clic en començar cada nota de l’oscil·lador 1.'],
    syn: ['Sincronía de los osciladores: el 2 reinicia el ciclo del 1. De SINC 1, suave, a SINC 3, dura: cada vez más metálica.', 'Oscillator sync: number 2 restarts number 1’s cycle. From SYNC 1, soft, to SYNC 3, hard: more and more metallic.', 'Sincronia dels oscil·ladors: el 2 reinicia el cicle de l’1. De SINC 1, suau, a SINC 3, dura: cada cop més metàl·lica.'],
    d2f: ['Afinación del oscilador 2, de 0 a 63 semitonos por encima de la nota.', 'Oscillator 2 tuning, 0 to 63 semitones above the note.', 'Afinació de l’oscil·lador 2, de 0 a 63 semitons per sobre de la nota.'],
    d2s: ['Forma de la SIERRA del oscilador 2: de sierra a triángulo.', 'Shape of oscillator 2’s SAW: from saw to triangle.', 'Forma de la SERRA de l’oscil·lador 2: de serra a triangle.'],
    d2w: ['Ancho del PULSO del oscilador 2: 31 es cuadrada.', 'Width of oscillator 2’s PULSE: 31 is square.', 'Amplada del POLS de l’oscil·lador 2: 31 és quadrada.'],
    d2l: ['Qué ruedas mueven el tono del oscilador 2.', 'Which wheels move oscillator 2’s pitch.', 'Quines rodes mouen el to de l’oscil·lador 2.'],
    d2o: ['Ondas del oscilador 2: pulso, sierra y ruido. Con RUIDO, las otras dos no suenan.', 'Oscillator 2 waves: pulse, saw and noise. With NOISE, the other two are silent.', 'Ones de l’oscil·lador 2: pols, serra i soroll. Amb SOROLL, les altres dues no sonen.'],
    d2d: ['Desafinado fino del oscilador 2 respecto al 1: 2 o 3 engordan y 10 ya baten.', 'Fine detune of oscillator 2 against 1: 2 or 3 thicken the sound and 10 already beats.', 'Desafinat fi de l’oscil·lador 2 respecte a l’1: 2 o 3 engreixen i 10 ja baten.'],
    d2fl: ['Cuánto mueve el LFO 1 el tono del oscilador 2.', 'How much LFO 1 moves oscillator 2’s pitch.', 'Quant mou l’LFO 1 el to de l’oscil·lador 2.'],
    d2wl: ['Cuánto mueve el LFO 2 el ancho del pulso del oscilador 2.', 'How much LFO 2 moves oscillator 2’s pulse width.', 'Quant mou l’LFO 2 l’amplada del pols de l’oscil·lador 2.'],
    d2k: ['Qué sigue el tono del oscilador 2: nada (FIJO, siempre la misma nota), el portamento, el teclado o los dos.', 'What oscillator 2’s pitch follows: nothing (FIXED, always the same note), portamento, the keyboard or both.', 'Què segueix el to de l’oscil·lador 2: res (FIX, sempre la mateixa nota), el portament, el teclat o tots dos.'],
    d2c: ['Un clic al empezar cada nota del oscilador 2.', 'A click at the start of each of oscillator 2’s notes.', 'Un clic en començar cada nota de l’oscil·lador 2.'],
    mix: ['Balance de los dos osciladores: a la izquierda el 2, a la derecha el 1.', 'Balance between the two oscillators: 2 to the left, 1 to the right.', 'Balanç dels dos oscil·ladors: a l’esquerra el 2, a la dreta l’1.'],
    va: ['Volumen del sonido: el primer amplificador, detrás del filtro, de respuesta exponencial.', 'Volume of the sound: the first amplifier, after the filter, with an exponential response.', 'Volum del so: el primer amplificador, darrere del filtre, de resposta exponencial.'],
    vv1: ['Cuánto sube o baja la velocidad el primer amplificador.', 'How much velocity raises or lowers the first amplifier.', 'Quant puja o baixa la velocitat el primer amplificador.'],
    ve: ['Cuánto abre la envolvente 2 el segundo amplificador: es el volumen de la nota. En 0 no suena, salvo que otra conexión lo abra.', 'How much envelope 2 opens the second amplifier: it is the note’s volume. At 0 there is no sound unless another connection opens it.', 'Quant obre l’envolupant 2 el segon amplificador: és el volum de la nota. A 0 no sona, tret que una altra connexió l’obri.'],
    fc: ['Frecuencia de corte del filtro, un paso bajo de 24 dB por octava.', 'Cutoff frequency of the filter, a 24 dB per octave low pass.', 'Freqüència de tall del filtre, un passabaix de 24 dB per octava.'],
    fr: ['Resonancia: en lo más alto, el filtro oscila solo y suena como un oscilador más.', 'Resonance: at the top, the filter self-oscillates and sounds like one more oscillator.', 'Ressonància: a dalt de tot, el filtre oscil·la sol i sona com un oscil·lador més.'],
    fe: ['Cuánto abre (+) o cierra (−) el filtro la envolvente 1.', 'How much envelope 1 opens (+) or closes (−) the filter.', 'Quant obre (+) o tanca (−) el filtre l’envolupant 1.'],
    fp: ['Cuánto abre la presión el filtro: la del canal y la de cada nota (MPE).', 'How much pressure opens the filter: channel pressure and per-note pressure (MPE).', 'Quant obre la pressió el filtre: la del canal i la de cada nota (MPE).'],
    fm: ['El oscilador 1 modula el corte del filtro a la velocidad del sonido: campanas, metal y aspereza.', 'Oscillator 1 modulates the filter cutoff at audio rate: bells, metal and grit.', 'L’oscil·lador 1 modula el tall del filtre a la velocitat del so: campanes, metall i aspror.'],
    me: ['Cuánta FM suma la envolvente 3.', 'How much FM envelope 3 adds.', 'Quanta FM suma l’envolupant 3.'],
    mp: ['Cuánta FM suma la presión.', 'How much FM pressure adds.', 'Quanta FM suma la pressió.'],
    fk: ['Qué sigue el corte: nada, el portamento, el teclado o los dos. Con TECLADO, las notas agudas abren el filtro y su autooscilación queda afinada.', 'What the cutoff follows: nothing, portamento, the keyboard or both. With KEYBOARD, higher notes open the filter and its self-oscillation stays in tune.', 'Què segueix el tall: res, el portament, el teclat o tots dos. Amb TECLAT, les notes agudes obren el filtre i la seva autooscil·lació queda afinada.'],
    fl: ['Qué ruedas mueven el corte: la inflexión, el vibrato, las dos o ninguna.', 'Which wheels move the cutoff: bend, vibrato, both or neither.', 'Quines rodes mouen el tall: la inflexió, el vibrato, totes dues o cap.'],
    env: ['Qué envolvente enseñan los mandos de la sección. La 1 abre el filtro, la 2 es el volumen y la 3 queda libre para la FM y la matriz.', 'Which envelope the section’s controls show. 1 opens the filter, 2 is the volume and 3 is free for FM and the matrix.', 'Quina envolupant mostren els comandaments de la secció. L’1 obre el filtre, la 2 és el volum i la 3 queda lliure per a l’FM i la matriu.'],
    lfo: ['Qué LFO enseñan los mandos de la sección.', 'Which LFO the section’s controls show.', 'Quin LFO mostren els comandaments de la secció.'],
    l1p: ['Cuánto acelera la presión el LFO 1.', 'How much pressure speeds up LFO 1.', 'Quant accelera la pressió l’LFO 1.'],
    l2k: ['Cuánto acelera el LFO 2 hacia el agudo.', 'How much LFO 2 speeds up towards the treble.', 'Quant accelera l’LFO 2 cap a l’agut.'],
    ts: ['Lo que entra en el seguimiento: una curva de cinco puntos que cambia la respuesta de una fuente antes de usarla en la matriz.', 'What goes into tracking: a five-point curve that reshapes a source before you use it in the matrix.', 'El que entra al seguiment: una corba de cinc punts que canvia la resposta d’una font abans de fer-la servir a la matriu.'],
    vv: ['Velocidad del vibrato, un LFO aparte que comparten todas las voces.', 'Vibrato speed: a separate LFO shared by all voices.', 'Velocitat del vibrato, un LFO a part que comparteixen totes les veus.'],
    vc: ['Vibrato que suena siempre, sin tocar la rueda.', 'Vibrato that is always on, without touching the wheel.', 'Vibrato que sona sempre, sense tocar la roda.'],
    vr: ['Cuánto vibrato añade la rueda de modulación.', 'How much vibrato the modulation wheel adds.', 'Quant vibrato afegeix la roda de modulació.'],
    vo: ['Forma del vibrato.', 'Vibrato shape.', 'Forma del vibrato.'],
    pr: ['Tiempo del portamento: 0 es sin deslizar. Los osciladores y el filtro lo siguen si su conmutador lo dice.', 'Portamento time: 0 means no glide. The oscillators and the filter follow it if their switch says so.', 'Temps del portament: 0 és sense lliscar. Els oscil·ladors i el filtre el segueixen si el seu commutador ho diu.'],
    pv: ['Cuánto cambia la velocidad el tiempo del portamento.', 'How much velocity changes the portamento time.', 'Quant canvia la velocitat el temps del portament.'],
    pm: ['Cómo desliza: a velocidad fija, tardando siempre lo mismo o en curva exponencial.', 'How it glides: at a fixed speed, always taking the same time, or on an exponential curve.', 'Com llisca: a velocitat fixa, trigant sempre el mateix o en corba exponencial.'],
    pl: ['Desliza siempre o sólo entre notas ligadas.', 'Glide always, or only between tied notes.', 'Llisca sempre o només entre notes lligades.'],
    km: ['Cómo se reparten las voces: REASIGNA da a cada nota la voz que ya la tocó, ROTA va por turnos, UNÍSONO suena con todas a la vez en una sola nota y ROBA corta la más vieja.', 'How voices are shared: REASSIGN gives each note the voice that last played it, ROTATE takes turns, UNISON plays all of them on a single note and ROB cuts the oldest.', 'Com es reparteixen les veus: REASSIGNA dona a cada nota la veu que ja la va tocar, ROTA va per torns, UNÍSON sona amb totes alhora en una sola nota i ROBA talla la més vella.'],
    voc: ['Cuántas voces hay: 6 o 12. En UNÍSONO, cuántas suenan juntas.', 'How many voices there are: 6 or 12. In UNISON, how many play together.', 'Quantes veus hi ha: 6 o 12. En UNÍSON, quantes sonen juntes.'],
    pri: ['Con varias teclas pulsadas en UNÍSONO, cuál suena: la más grave o la última.', 'With several keys held in UNISON, which one sounds: the lowest or the last.', 'Amb diverses tecles premudes en UNÍSON, quina sona: la més greu o l’última.'],
    pb: ['Cuánto mueve el tono la rueda de inflexión, en semitonos.', 'Pitch bend wheel range, in semitones.', 'Quant mou el to la roda d’inflexió, en semitons.'],
    mpr: ['Cuánto mueve el tono la inflexión de cada nota (MPE), en semitonos.', 'Per-note pitch bend (MPE) range, in semitones.', 'Quant mou el to la inflexió de cada nota (MPE), en semitons.'],
    afi: ['Afinación fina, en centésimas.', 'Fine tuning, in cents.', 'Afinació fina, en cèntims.'],
    der: ['Desafina cada voz un poco distinto, en centésimas: en 0 van clavadas.', 'Detunes each voice slightly differently, in cents: at 0 they are dead on.', 'Desafina cada veu una mica diferent, en cèntims: a 0 van clavades.'],
    anc: ['Reparte las voces entre los dos lados: 0 % es mono, 100 % las abre del todo.', 'Spreads the voices across the two sides: 0% is mono, 100% opens them fully.', 'Reparteix les veus entre els dos costats: 0 % és mono, 100 % les obre del tot.'],
    vol: ['Volumen de salida. Los sonidos de fábrica lo traen puesto para sonar a la misma altura.', 'Output volume. The factory sounds set it so they all play at the same loudness.', 'Volum de sortida. Els sons de fàbrica el porten posat per sonar a la mateixa alçada.']
  };
  for (const k in G) o[k] = G[k][i];
  const L = {
    v: ['Velocidad del LFO §, cuando va suelto.', 'LFO §’s speed, when free.', 'Velocitat de l’LFO §, quan va solt.'],
    sy: ['El LFO § suelto, con su velocidad, o atado al tempo del proyecto, con una división.', 'LFO § free, at its own speed, or tied to the project tempo, at a division.', 'L’LFO § solt, amb la seva velocitat, o lligat al tempo del projecte, amb una divisió.'],
    dv: ['Cuánto dura un ciclo del LFO § cuando va al tempo.', 'How long one cycle of LFO § lasts when it follows the tempo.', 'Quant dura un cicle de l’LFO § quan va al tempo.'],
    t: ['Cuándo vuelve a empezar el LFO §: nunca, con la primera tecla de un legato o con cada nota. EXTERNO lo deja libre.', 'When LFO § restarts: never, on the first key of a legato, or on each note. EXTERNAL leaves it free.', 'Quan torna a començar l’LFO §: mai, amb la primera tecla d’un legato o amb cada nota. EXTERN el deixa lliure.'],
    g: ['SUAVE redondea los saltos del LFO §.', 'SOFT rounds off LFO §’s jumps.', 'SUAU arrodoneix els salts de l’LFO §.'],
    o: ['Forma del LFO §. MUESTREA toma, en cada ciclo, el valor de otra fuente.', 'LFO §’s shape. SAMPLE takes the value of another source on every cycle.', 'Forma de l’LFO §. MOSTREJA pren, a cada cicle, el valor d’una altra font.'],
    p: ['En qué punto de su ciclo arranca el LFO § al dispararse.', 'The point in its cycle where LFO § starts when triggered.', 'En quin punt del seu cicle arrenca l’LFO § en disparar-se.'],
    m: ['Qué fuente toma el LFO § con la forma MUESTREA.', 'Which source LFO § takes with the SAMPLE shape.', 'Quina font pren l’LFO § amb la forma MOSTREJA.'],
    a: ['Nivel del LFO §: cuánto llega a lo que mueve.', 'LFO §’s level: how much of it reaches what it moves.', 'Nivell de l’LFO §: quant arriba al que mou.'],
    r: ['Cuánto sube la rampa § el nivel del LFO §: con el nivel en 0, el LFO entra poco a poco.', 'How much ramp § raises LFO §’s level: with the level at 0, the LFO fades in.', 'Quant puja la rampa § el nivell de l’LFO §: amb el nivell a 0, l’LFO entra a poc a poc.']
  };
  const V = {
    t: ['Qué dispara la envolvente §: LEGATO, sólo la primera tecla; NOTA, todas; con un 0, vuelve a empezar desde abajo; EXT., aquí, cada nota.', 'What triggers envelope §: LEGATO, only the first key; NOTE, all of them; with a 0, it restarts from the bottom; EXT., here, every note.', 'Què dispara l’envolupant §: LEGATO, només la primera tecla; NOTA, totes; amb un 0, torna a començar des de baix; EXT., aquí, cada nota.'],
    h: ['Cuánto espera la envolvente § antes de empezar.', 'How long envelope § waits before it starts.', 'Quant espera l’envolupant § abans de començar.'],
    a: ['Ataque de la envolvente §: lo que tarda en subir.', 'Envelope §’s attack: how long it takes to rise.', 'Atac de l’envolupant §: el que triga a pujar.'],
    d: ['Caída de la envolvente § hasta el sostenido.', 'Envelope §’s decay down to the sustain level.', 'Caiguda de l’envolupant § fins al sosteniment.'],
    s: ['Sostenido de la envolvente §: el nivel mientras la tecla sigue pulsada.', 'Envelope §’s sustain: the level while the key stays down.', 'Sosteniment de l’envolupant §: el nivell mentre la tecla continua premuda.'],
    r: ['Relajación de la envolvente §: lo que tarda en apagarse al soltar.', 'Envelope §’s release: how long it takes to die away when you let go.', 'Relaxació de l’envolupant §: el que triga a apagar-se en deixar anar.'],
    n: ['Nivel de la envolvente § entera.', 'Overall level of envelope §.', 'Nivell de tota l’envolupant §.'],
    v: ['Cuánto cambia la velocidad el nivel de la envolvente §.', 'How much velocity changes envelope §’s level.', 'Quant canvia la velocitat el nivell de l’envolupant §.'],
    l: ['Quién dispara la envolvente §: la tecla, el LFO 1 en cada ciclo, o el LFO 1 sólo con la tecla pulsada. La envolvente 2 siempre pide la tecla.', 'What fires envelope §: the key, LFO 1 on every cycle, or LFO 1 only while the key is down. Envelope 2 always needs the key.', 'Qui dispara l’envolupant §: la tecla, l’LFO 1 a cada cicle, o l’LFO 1 només amb la tecla premuda. L’envolupant 2 sempre demana la tecla.'],
    m: ['ADSR es la de siempre. DADR se salta el sostenido: al acabar la caída, se apaga. ENTERA hace todo el recorrido aunque se suelte la tecla.', 'ADSR is the usual one. DADR skips the sustain: when the decay ends, it fades out. FULL runs the whole course even if you release the key.', 'ADSR és la de sempre. DADR se salta el sosteniment: en acabar la caiguda, s’apaga. SENCERA fa tot el recorregut encara que es deixi anar la tecla.']
  };
  for (let n = 1; n <= 3; n++) {
    if (n < 3) for (const k in L) o['l' + n + k] = L[k][i].replace(/§/g, n);
    for (const k in V) o['e' + n + k] = V[k][i].replace(/§/g, n);
  }
  for (let n = 1; n <= 5; n++) o['t' + n] = [`Lo que sale del seguimiento cuando la fuente va por el ${(n - 1) * 25} % de su recorrido.`, `What tracking gives out when the source is at ${(n - 1) * 25}% of its range.`, `El que surt del seguiment quan la font va pel ${(n - 1) * 25} % del seu recorregut.`][i];
  for (let n = 1; n <= 2; n++) {
    o['r' + n + 'v'] = [`Lo que tarda en subir la rampa ${n}: sube una vez por nota y se queda arriba. Va a la matriz y al nivel del LFO ${n}.`, `How long ramp ${n} takes to rise: it goes up once per note and stays there. It feeds the matrix and LFO ${n}’s level.`, `El que triga a pujar la rampa ${n}: puja un cop per nota i es queda a dalt. Va a la matriu i al nivell de l’LFO ${n}.`][i];
    o['r' + n + 't'] = [`Qué dispara la rampa ${n}: la primera tecla de un legato, cada nota o desde fuera (aquí, cada nota).`, `What triggers ramp ${n}: the first key of a legato, each note, or externally (here, each note).`, `Què dispara la rampa ${n}: la primera tecla d’un legato, cada nota o des de fora (aquí, cada nota).`][i];
  }
  for (let k = 1; k <= 10; k++) {
    o['m' + k + 's'] = [`Origen de la ranura ${k} de la matriz.`, `Source of matrix slot ${k}.`, `Origen de la ranura ${k} de la matriu.`][i];
    o['m' + k + 'd'] = [`Destino de la ranura ${k}.`, `Destination of slot ${k}.`, `Destinació de la ranura ${k}.`][i];
    o['m' + k + 'a'] = [`Cantidad de la ranura ${k}, bipolar.`, `Amount of slot ${k}, bipolar.`, `Quantitat de la ranura ${k}, bipolar.`][i];
  }
  return o;
}
})(); // ── fin de los nombres propios
