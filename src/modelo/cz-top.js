/* ============================================================================
   CZ-TOP · el tono, el panel y los .syx
   Un tono del CZ son 144 bytes: los 128 del sonido (los de un .syx del
   CZ-101, CZ-1000, CZ-3000, CZ-5000 y CZ-1) y los 16 del nombre del CZ-1.
   Cada valor del panel del CZ es un parámetro del dispositivo, con su escala
   de siempre (los ritmos y niveles de 0 a 99, los sostenidos y finales de 1 a
   8…), así que todo se automatiza y se guarda en el proyecto como cualquier
   mando. Del panel a los bytes y vuelta es el modelo de Melodee
   (github.com/keremimo/melodee, `cz_panel.h` y `cz_edit.h`, GPL-3.0-only,
   de Kerem Kilic): la tabla del vibrato, las teclas, el desafinado fino.
   EL TONO TAL CUAL: ir de bytes a valores del panel y volver no siempre da los
   mismos bytes (el panel tiene 100 pasos y el chip 128), así que el tono que
   se carga se guarda entero (`crudo`) y al armar el que suena (`cztTono`) sólo
   se reescriben los bytes de lo que se ha tocado: un tono cargado suena
   exactamente como se programó hasta que se gira su mando.
   Lo que no es del tono —las voces, el mono, la inflexión, la rueda, el
   volumen— va por mensajes propios (CZ-TOP · EL MOTOR).
   Los índices de opciones se guardan en los proyectos: lo nuevo, AL FINAL.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { cztInit, cztParamsDe, cztTono, cztLeerSyx, cztSyxTono, cztParams, cztLayout, cztDibujar, cztDibEnv, cztNotasGuia });
Object.defineProperties(globalThis, { CZT_MTX_K: { get: () => CZT_MTX_K, enumerable: true, configurable: true } });
const CZT_LINEAS = ['LÍNEA 1', 'LÍNEA 2', '1 + 2′', '1 + 1′'];
const CZT_ONDAS = ['SIERRA', 'CUADRADA', 'PULSO', 'NULA', 'DOBLE SENO', 'SIERRA-PULSO', 'RESONANCIA', 'PULSO 2'];
const CZT_ONDAS2 = ['NO'].concat(CZT_ONDAS);
const CZT_VENTANAS = ['NINGUNA', 'SIERRA', 'TRIÁNGULO', 'TRAPECIO', 'MEDIA SIERRA', '2 SIERRAS', '2 SIERRAS 6', '2 SIERRAS 7'];
const CZT_MODS = ['NO', 'ANILLO', 'RUIDO'];
const CZT_VIBS = ['TRIÁNGULO', 'SIERRA ↑', 'SIERRA ↓', 'CUADRADA'];
const CZT_ENVS = ['DCO', 'DCW', 'DCA'];
const CZT_EK = ['o', 'w', 'a'];               // las claves de las tres envolventes: tono, forma, volumen
const CZT_NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/* La escala del panel ↔ el byte del chip, por envolvente (0 DCO, 1 DCW, 2 DCA). */
const cztRate = (e, a) => e === 0 ? Math.floor(a * 127 / 99) : e === 1 ? 8 + Math.floor(a * 119 / 99) : Math.floor(a * 119 / 99);
const cztLevel = (e, a) => e === 0 ? a + (a > 63 ? 4 : 0) : e === 1 ? Math.floor(a * 127 / 99) : a ? a + 28 : 0;
function cztUnrate(e, b) { b &= 127; if (e === 1) b = b > 8 ? b - 8 : 0; if (!b) return 0; const v = Math.floor(b * 99 / (e === 0 ? 127 : 119)) + 1; return v > 99 ? 99 : v; }
function cztUnlevel(e, b) { b &= 127; const a = e === 0 ? (b > 63 ? b - 4 : b) : e === 1 ? (b === 127 ? 99 : b ? Math.floor(b * 99 / 127) + 1 : 0) : b > 28 ? b - 28 : 0; return a > 99 ? 99 : a; }
/* El vibrato: el valor del panel (0…99) → la palabra del chip, para el retardo (0), la velocidad (1) y la profundidad (2). */
function cztVdata(n, kind) {
  const g = n < 32 ? 0 : Math.floor((n - 16) / 16), step = 1 << g;
  if (kind === 1) return [0x20, 0x460, 0x8e0, 0x11e0, 0x23e0, 0x47e0][g] + 32 * step * (n - (g ? 16 + 16 * g : 0));
  const v = g ? (n - 16 - 16 * g) * step + ((17 << g) - 1) : n;
  return kind === 2 ? (n === 99 ? 0x300 : v + step) : v;
}
const cztEoff = e => e === 2 ? 6 : e === 1 ? 23 : 40;
const CZT_KA = [0, 8, 17, 26, 36, 47, 58, 69, 82, 95], CZT_KW = [0, 31, 44, 57, 70, 83, 96, 111, 146, 255];
/* Los bytes → los valores del panel (cz_ed_decode). */
function cztDecode(d) {
  const p = {}, ls = d[0] & 3, oc = (d[0] >> 2) & 3, fine = d[2] >> 2, mb = (d[15] >> 3) & 7;
  p.line = ls === 2 ? 3 : ls === 3 ? 2 : ls; p.oct = oc === 2 ? 0 : oc === 1 ? 2 : 1;
  p.sign = d[1] & 1; p.fine = Math.min(60, fine - (fine >> 4)); p.doct = Math.min(3, Math.floor(d[3] / 12)); p.note = d[3] % 12;
  p.vwave = d[4] === 4 ? 1 : d[4] === 32 ? 2 : d[4] === 2 ? 3 : 0;
  p.vdelay = Math.min(99, d[5]); p.vrate = Math.min(99, d[8]); p.vdep = Math.min(99, d[11]);
  p.rmod = mb & 4 ? 1 : mb === 3 ? 2 : 0;
  for (let l = 0; l < 2; l++) {
    const o = l ? 71 : 14, L = 'L' + (l + 1);
    p[L + 'w1'] = d[o] >> 5; p[L + 'w2'] = (d[o] & 2) ? 1 + ((d[o] >> 2) & 7) : 0;
    p[L + 'win'] = ((d[o] & 1) << 2) | (d[o + 1] >> 6);
    p[L + 'ka'] = Math.min(9, d[o + 2] & 15); p[L + 'kw'] = Math.min(9, d[o + 4] & 15); p[L + 'lev'] = Math.max(1, 15 - (d[o + 2] >> 4));
    for (let e = 0; e < 3; e++) {
      const off = o + cztEoff(e), E = CZT_EK[e] + (l + 1), end = d[off] & 7;
      let sus = 8;
      p[E + 'end'] = end;
      p[L + ['vp', 'vw', 'va'][e]] = 15 - (d[off] >> 4);
      for (let j = 0; j < 8; j++) {
        p[E + 'r' + (j + 1)] = cztUnrate(e, d[off + 1 + 2 * j]); p[E + 'l' + (j + 1)] = cztUnlevel(e, d[off + 2 + 2 * j]);
        if ((d[off + 2 + 2 * j] & 128) && sus === 8 && j < end) sus = j;
      }
      p[E + 'l' + (end + 1)] = 0; p[E + 'sus'] = sus;
    }
  }
  return p;
}
/* Los valores del panel → los bytes (lcz_sx_encode). */
function cztEncode(p) {
  const d = new Uint8Array(144), I = (k, a, b) => Math.max(a, Math.min(b, Math.round(+p[k]) || 0));
  const line = I('line', 0, 3), oc = I('oct', 0, 2), f = I('fine', 0, 60);
  d[0] = (line === 2 ? 3 : line === 3 ? 2 : line) | (oc === 0 ? 2 : oc === 2 ? 1 : 0) << 2;
  d[1] = I('sign', 0, 1); d[2] = (f + (f ? Math.floor((f - 1) / 15) : 0)) << 2; d[3] = I('doct', 0, 3) * 12 + I('note', 0, 11);
  d[4] = [8, 4, 32, 2][I('vwave', 0, 3)];
  ['vdelay', 'vrate', 'vdep'].forEach((k, j) => { const val = I(k, 0, 99), v = cztVdata(val, j); d[5 + j * 3] = val; d[6 + j * 3] = v & 255; d[7 + j * 3] = (v >> 8) & 255; });
  for (let l = 0; l < 2; l++) {
    const o = l ? 71 : 14, L = 'L' + (l + 1);
    const w1 = I(L + 'w1', 0, 7), w2 = I(L + 'w2', 0, 8), win = I(L + 'win', 0, 7), mod = l ? 0 : I('rmod', 0, 2);
    d[o] = w1 << 5 | (w2 ? (w2 - 1) << 2 | 2 : 0) | win >> 2;
    d[o + 1] = (win & 3) << 6 | (mod === 1 ? 4 : mod === 2 ? 3 : 0) << 3;
    const ka = I(L + 'ka', 0, 9), kw = I(L + 'kw', 0, 9);
    d[o + 2] = ka | (15 - I(L + 'lev', 1, 15)) << 4; d[o + 3] = CZT_KA[ka];
    d[o + 4] = kw; d[o + 5] = CZT_KW[kw];
    for (let e = 0; e < 3; e++) {
      const off = o + cztEoff(e), E = CZT_EK[e] + (l + 1), end = I(E + 'end', 0, 7), sus = I(E + 'sus', 0, 8);
      d[off] = end | (15 - I(L + ['vp', 'vw', 'va'][e], 0, 15)) << 4;
      let prev = 0;
      for (let j = 0; j < 8; j++) {
        const val = j === end ? 0 : I(E + 'l' + (j + 1), 0, 99);
        d[off + 1 + 2 * j] = cztRate(e, I(E + 'r' + (j + 1), 0, 99)) | (val < prev ? 128 : 0);
        d[off + 2 + 2 * j] = cztLevel(e, val) | (sus === j && sus < end ? 128 : 0); prev = val;
      }
    }
  }
  return d;
}
/* ¿Es un tono que el chip entiende? (cz_patch_valid) */
function cztValido(b) {
  if ((b[0] & 0xf0) || (b[0] >> 2) > 2 || b[1] > 1 || (b[2] & 3) || b[3] > 47) return false;
  for (const o of [0, 57]) if ((b[16 + o] & 15) > 9 || (b[16 + o] >> 4) > 14 || b[18 + o] > 9) return false;
  return ![54, 37, 20, 111, 94, 77].some(e => b[e] & 8);
}
/* El tono de partida: una sierra sola, sin vibrato (cz_patch_init). */
function cztInit() {
  const b = new Uint8Array(144);
  b[4] = 8; b[20] = b[37] = 0xf1; b[54] = 0xf0;
  b[21] = 0x77; b[22] = 0xff; b[23] = 0xf7; b[38] = 0x7f; b[39] = 0xff; b[40] = 0xff; b[55] = 0x7f;
  b.copyWithin(71, 14, 71);
  for (let i = 0; i < 16; i++) b[128 + i] = 'INIT            '.charCodeAt(i);
  return b;
}
const cztB64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
function cztDeB64(t) {
  try { const s = atob(String(t || '').replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.length === 144 ? b : null; } catch (e) { return null; }
}
const cztNombreDe = b => String.fromCharCode(...b.subarray(128, 144)).replace(/[^\x20-\x7e]/g, ' ').trim();
/* Los parámetros de un tono: los valores del panel, el nombre y el tono entero. */
function cztParamsDe(b) {
  const p = cztDecode(b);
  p.nom = cztNombreDe(b) || 'CZ'; p.crudo = cztB64(b);
  return p;
}
/* El tono que suena: el cargado (`crudo`), con los bytes de lo que se ha
   tocado reescritos (cz_ed_put): lo que no cambia de valor sigue igual, y un
   byte al que sólo le cambia la marca (la dirección de un ritmo, el sostenido)
   conserva su valor. */
function cztTono(p) {
  const raw = cztDeB64(p.crudo) || cztInit(), base = cztEncode(cztDecode(raw)), next = cztEncode(p), out = raw.slice();
  for (let i = 0; i < 128; i++) {
    const x = base[i] ^ next[i];
    if (x === 128) out[i] = (raw[i] & 127) | (next[i] & 128);
    else if (x) out[i] = next[i];
    if (x && i === 15 && next[i] & 32) out[i] |= raw[i] & 4;   // callar la línea 1 con ANILLO: no está en el panel, viaja con el tono
  }
  const n = String(p.nom == null ? '' : p.nom).toUpperCase().replace(/[^\x20-\x7e]/g, ' ').slice(0, 16);
  for (let i = 0; i < 16; i++) out[128 + i] = i < n.length ? n.charCodeAt(i) : 32;
  return out;
}
/* LOS .SYX: tonos del CZ-1 (144 bytes) y de los CZ de antes (128), sueltos o
   seguidos, con el mensaje de volcado o el de enviar (Casio, p. 83-98). Un
   tono de 128 bytes recibe lo que añade el CZ-1: el nivel de la línea a 15,
   sin sensibilidad a la velocidad, la tabla de la tecla del DCW y el nombre
   del archivo. */
function cztLeerSyx(u8, archivo) {
  const out = [], base = String(archivo || 'CZ').replace(/\.[^.]+$/, '').toUpperCase();
  let i = 0;
  while (i < u8.length) {
    if (u8[i] !== 0xf0) { i++; continue; }
    let j = i + 1; const fr = [];
    while (j < u8.length && u8[j] !== 0xf7) { if (u8[j] < 0xf8) fr.push(u8[j]); j++; }
    i = j + 1;
    if (fr.length < 5 || fr[0] !== 0x44 || fr[1] !== 0 || fr[2] !== 0 || (fr[3] & 0xf0) !== 0x70) continue;
    const nib = fr.slice(fr[4] === 0x30 ? 5 : 6);
    if ((nib.length !== 256 && nib.length !== 288) || nib.some(x => x > 15)) continue;
    const raw = new Uint8Array(144).fill(32);
    for (let k = 0; k < nib.length / 2; k++) raw[k] = nib[2 * k] | nib[2 * k + 1] << 4;
    if (nib.length === 256) {
      for (const o of [0, 57]) { raw[16 + o] &= 15; raw[19 + o] = CZT_KW[Math.min(9, raw[18 + o])]; for (const x of [20, 37, 54]) raw[x + o] |= 240; }
      const n = (base + (out.length ? ' ' + (out.length + 1) : '')).slice(0, 16);
      for (let k = 0; k < n.length; k++) raw[128 + k] = n.charCodeAt(k) & 0x7f;
    }
    if (cztValido(raw)) out.push({ nombre: cztNombreDe(raw), v: raw });
  }
  return out;
}
/* Un tono como .syx del CZ-1: el mensaje de enviar al CZ-1 con su nombre. */
function cztSyxTono(b) {
  const o = [0xf0, 0x44, 0, 0, 0x70, 0x21, 0x60];
  for (let i = 0; i < 144; i++) o.push(b[i] & 15, b[i] >> 4);
  o.push(0xf7);
  return new Uint8Array(o);
}
/* LA CATEGORÍA de un tono por su nombre, para los bancos que se añaden a los
   presets propios. Sin pista en el nombre se queda sin categoría. */
const CZT_CATS = [
  ['Experimentales', /JET ROAR|MOTORCY|TYPHOON|EXPLOSION|CAVERN|SCRATCH|COMPUTER|LASER|MIRACLE|EFFECT|EFX|NOISE|ALIEN|UFO/i],
  ['Percusión', /DRUM|CONGA|TABLA|CLAP|TAMBOUR|COWBELL|PERC|TOM\b|SNARE|KICK|HI-?HAT|CYMBAL/i],
  ['Bajos', /BASS(?!OON)/i],
  ['Órganos', /ORGAN|ORG\b|ACCORD|CHURCH/i],
  ['Teclas', /PIANO|PNO|E\.?P\b|HONKY|CLAV|HARPSI|RHOD/i],
  ['Campanas', /BELL|CARILLON|CELESTA|VIB|LYRA|XYLO|MARIMBA|MALLET|MUSIC ?BOX|METALLIC|GLOCK/i],
  ['Metales', /BRASS|BRS|HORN|TRUMP|TPT|TROMB|SAX/i],
  ['Cuerdas', /STRING|STRG|SYMPHON|ORCH|VIOL|CELLO|ENS\b|ENS\.|ENSEMBLE/i],
  ['Plucks', /GUIT|GTR|HARP\b|KOTO|SITAR|SHAMISEN|QANUN|PLUNK|PLUCK|PIZZ/i],
  ['Leads', /LEAD|SOLO|FLUTE|WHISTLE|RECORDER|HARMONICA|SHAKUHACHI|REED|OBOE|CLARI/i],
  ['Pads', /PAD|VOICE|VOX|CHOIR|CHORUS|FANTASY|SOFT/i],
  ['Texturas', /SWEEP|SPACE|WIND|WASH/i]
];
const cztCategoria = n => { for (const [c, re] of CZT_CATS) if (re.test(n)) return c; return ''; };

/* Los parámetros. Los de línea y envolvente llevan su línea en el nombre
   largo (el de la automatización) y el corto en el panel. */
/* LA MATRIZ: tres LFOs y ocho ranuras, como en Raids y en FourMS (los mismos
   nombres de parámetro y el mismo panel). Los destinos y los orígenes, con
   el índice que guarda el proyecto: los nuevos, AL FINAL (ver LA MATRIZ en
   el worklet). */
const CZT_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Env. DCW', 'Velocidad', 'Nota', 'Aleatorio', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const CZT_DST = ['—', 'Tono', 'Brillo', 'Brillo línea 1', 'Brillo línea 2', 'Volumen', 'Volumen línea 1', 'Volumen línea 2',
  'Desafinado', 'Vibrato', 'Ritmo de las envolventes', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const CZT_DST_GRUPOS = [
  ['', [0]],
  ['Tono', [1, 8, 9]],
  ['Forma', [2, 3, 4]],
  ['Volumen', [5, 6, 7]],
  ['Envolvente', [10]],
  ['LFOs', [11, 12, 13]]
];
function cztModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1 },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: CZT_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: CZT_SRC },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: CZT_DST.length - 1, d: 0, step: 1, sw: CZT_DST },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0 },
    mtxMultParam(k, [0, 1, 2]));
  return l;
}
/* Las teclas de la matriz, para que la ficha se las mande al worklet aparte
   del tono. */
const CZT_MTX_K = /^(l[123](s|r|sy|dv)|m[1-8][sdax]|bpm|lfoReset)$/;
function cztParams() {
  const l = [], pinta = { hook() { if (typeof renderChain === 'function') renderChain(); } };
  const ENT = (k, n, corto, min, max, d, x) => Object.assign({ k, n, corto, min, max, d, step: 1 }, x || {});
  l.push({ k: 'ln', n: 'Línea que se edita', corto: 'Línea', min: 0, max: 1, d: 0, step: 1, sw: ['1', '2'], noauto: 1, sinApagado: 1, sec: 'LÍNEA', hook: pinta.hook },
    { k: 'env', n: 'Envolvente que se edita', corto: 'Envolvente', min: 0, max: 2, d: 2, step: 1, sw: CZT_ENVS, noauto: 1, sinApagado: 1, sec: 'ENVOLVENTE', hook: pinta.hook });
  l.push(ENT('line', 'Líneas', 'Líneas', 0, 3, 2, { sec: 'TONO', format: v => CZT_LINEAS[Math.round(v)] || '' }),
    ENT('oct', 'Octava', 'Octava', 0, 2, 1, { sec: 'TONO', format: v => { const x = Math.round(v) - 1; return (x > 0 ? '+' : '') + x; } }),
    ENT('rmod', 'Modulación', 'Modulación', 0, 2, 0, { sec: 'TONO', format: v => CZT_MODS[Math.round(v)] || '' }));
  for (let n = 1; n <= 2; n++) {
    const L = 'L' + n, N = 'Línea ' + n + ' · ';
    l.push(ENT(L + 'w1', N + 'Onda', 'Onda', 0, 7, 0, { sec: 'LÍNEA', format: v => CZT_ONDAS[Math.round(v)] || '' }),
      ENT(L + 'w2', N + 'Segunda onda', '2.ª onda', 0, 8, 0, { sec: 'LÍNEA', format: v => CZT_ONDAS2[Math.round(v)] || '' }),
      ENT(L + 'win', N + 'Ventana', 'Ventana', 0, 7, 0, { sec: 'LÍNEA', format: v => CZT_VENTANAS[Math.round(v)] || '' }),
      ENT(L + 'lev', N + 'Nivel', 'Nivel', 1, 15, 15, { sec: 'LÍNEA' }),
      ENT(L + 'kw', N + 'Tecla del DCW', 'Tecla', 0, 9, 0, { sec: 'ENVOLVENTE' }),
      ENT(L + 'ka', N + 'Tecla del DCA', 'Tecla', 0, 9, 0, { sec: 'ENVOLVENTE' }),
      ENT(L + 'vp', N + 'Velocidad del DCO', 'Sens. vel.', 0, 15, 0, { sec: 'ENVOLVENTE' }),
      ENT(L + 'vw', N + 'Velocidad del DCW', 'Sens. vel.', 0, 15, 0, { sec: 'ENVOLVENTE' }),
      ENT(L + 'va', N + 'Velocidad del DCA', 'Sens. vel.', 0, 15, 0, { sec: 'ENVOLVENTE' }));
    for (let e = 0; e < 3; e++) {
      const E = CZT_EK[e] + n, NE = N + CZT_ENVS[e] + ' · ';
      for (let j = 1; j <= 8; j++) l.push(ENT(E + 'r' + j, NE + 'Ritmo ' + j, 'R' + j, 0, 99, e === 2 && j === 2 ? 50 : 99, { sec: 'ENVOLVENTE' }));
      for (let j = 1; j <= 8; j++) l.push(ENT(E + 'l' + j, NE + 'Nivel ' + j, 'L' + j, 0, 99, e === 2 && j === 1 ? 99 : 0, { sec: 'ENVOLVENTE' }));
      l.push(ENT(E + 'sus', NE + 'Sostenido', 'Sostenido', 0, 8, e === 2 ? 0 : 8, { sec: 'ENVOLVENTE', format: v => Math.round(v) >= 8 ? '—' : String(Math.round(v) + 1) }),
        ENT(E + 'end', NE + 'Final', 'Final', 0, 7, e === 2 ? 1 : 0, { sec: 'ENVOLVENTE', format: v => String(Math.round(v) + 1) }));
    }
  }
  l.push({ k: 'sign', n: 'Signo del desafinado', corto: 'Signo', min: 0, max: 1, d: 0, step: 1, sw: ['+', '−'], sinApagado: 1, sec: 'DESAFINADO' },
    ENT('doct', 'Desafinado · Octavas', 'Octavas', 0, 3, 0, { sec: 'DESAFINADO' }),
    ENT('note', 'Desafinado · Semitonos', 'Semitonos', 0, 11, 0, { sec: 'DESAFINADO' }),
    ENT('fine', 'Desafinado · Fino', 'Fino', 0, 60, 0, { sec: 'DESAFINADO' }));
  l.push(ENT('vwave', 'Onda del vibrato', 'Onda', 0, 3, 0, { sec: 'VIBRATO', format: v => CZT_VIBS[Math.round(v)] || '' }),
    ENT('vdelay', 'Retardo del vibrato', 'Retardo', 0, 99, 0, { sec: 'VIBRATO' }),
    ENT('vrate', 'Velocidad del vibrato', 'Velocidad', 0, 99, 50, { sec: 'VIBRATO' }),
    ENT('vdep', 'Profundidad del vibrato', 'Profundidad', 0, 99, 0, { sec: 'VIBRATO' }));
  l.push({ k: 'brillo', n: 'Brillo', min: -100, max: 100, d: 0, step: 1, u: ' %', bipolar: 1, sec: 'TOCAR' },
    { k: 'kRueda', n: 'Rueda al vibrato', corto: 'Rueda', min: 0, max: 100, d: 50, step: 1, u: ' %', sec: 'TOCAR' },
    { k: 'kPres', n: 'Presión al brillo', corto: 'Presión', min: 0, max: 100, d: 30, step: 1, u: ' %', sec: 'TOCAR' },
    { k: 'pb', n: 'Rango de inflexión', corto: 'Inflexión', min: 0, max: 24, d: 2, step: 1, u: ' st', sec: 'TOCAR' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'TOCAR' },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, step: 1, u: ' ct', bipolar: 1, sec: 'TOCAR' },
    { k: 'voc', n: 'Voces', min: 1, max: 16, d: 8, step: 1, sec: 'TOCAR' },
    ENT('por', 'Portamento', 'Portamento', 0, 99, 0, { sec: 'TOCAR' }),
    { k: 'mono', n: 'Mono', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sinApagado: 1, sec: 'TOCAR' },
    { k: 'vol', n: 'Volumen', min: -24, max: 24, d: 0, u: ' dB', sec: 'TOCAR' },
    ...cztModParams(),
    { k: 'nom', n: 'Nombre del tono', d: 'INIT', hidden: 1, noauto: 1 },
    { k: 'crudo', n: 'El tono', d: cztB64(cztInit()), hidden: 1, noauto: 1 },
    { k: 'anl', n: 'La línea 1 suena con ANILLO', d: 1, hidden: 1, noauto: 1 });   // marca de versión: lo lee `cztAnilloAntiguo` al abrir
  /* Lo de partida es el tono de partida, tal cual. */
  const D0 = cztDecode(cztInit());
  l.forEach(x => { if (D0[x.k] !== undefined) x.d = D0[x.k]; });
  return l;
}
/* Lo que se oye de una línea: con LÍNEA 1 la segunda no suena, con LÍNEA 2 la
   primera, y con 1 + 1′ la segunda repite los valores de la primera. */
function cztSuena(dev, n) {
  const ls = Math.round(+dev.params.line) || 0;
  return n === 1 ? ls !== 1 : ls === 1 || ls === 2;
}
let CZT_CORTOS = null;
const cztLn = dev => (Math.round(+dev.params.ln) || 0) ? 2 : 1;
const cztEnv = dev => Math.max(0, Math.min(2, Math.round(+dev.params.env)));
function cztLayout(dev) {
  if (!CZT_CORTOS) { CZT_CORTOS = {}; cztParams().forEach(d => { if (d.corto) CZT_CORTOS[d.k] = d.corto; }); }
  const n = cztLn(dev), e = cztEnv(dev), L = 'L' + n, E = CZT_EK[e] + n;
  const c = s => s.map(col => col.map(k => CZT_CORTOS[k] ? [k, CZT_CORTOS[k]] : k));
  const ext = e === 0 ? [[L + 'vp']] : e === 1 ? [[L + 'vw', L + 'kw']] : [[L + 'va', L + 'ka']];
  const env = []; for (let j = 1; j <= 8; j++) env.push([E + 'r' + j, E + 'l' + j]);
  return [
    { t: 'TONO', propio: cztVoz, visor: { lado: 1, w: 150, h: 112 }, cols: c([['line', 'oct'], ['rmod']]) },
    { t: 'LÍNEA ' + n + (cztSuena(dev, n) ? '' : ' · no suena'), sw: ['ln'], swDer: 1, cols: c([[L + 'w1', L + 'w2'], [L + 'win', L + 'lev']]) },
    { t: 'ENVOLVENTE', sw: ['env'], swDer: 1, swCol: 1, tag: () => CZT_ENVS[e] + ' ' + n, cols: c(env.concat([[E + 'sus', E + 'end']], ext)), visor: { w: 300, h: 24, dib: 'cztopenv' } },
    { t: 'DESAFINADO', sw: ['sign'], swDer: 1, cols: c([['doct', 'note', 'fine']]) },
    { t: 'VIBRATO', cols: c([['vrate', 'vdep', 'vdelay'], ['vwave']]) },
    { t: 'TOCAR', sw: ['mono'], swDer: 1, cols: c([['brillo', 'kRueda', 'kPres'], ['pb', 'mpr', 'fino'], ['voc', 'por', 'vol']]) },
    { t: 'LFO', lfos: [1, 2, 3] },
    { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: CZT_DST_GRUPOS } }
  ];
}

/* EL DIBUJO DE LA FORMA: un ciclo de la línea que se edita, con la forma
   abierta hasta el nivel más alto de su DCW (lo más brillante que llega a
   sonar) y, tenue, cerrada (la onda de partida, un coseno). */
function cztCiclo(w0, w1, win, dcw, n) {
  const P = { w0, w1, win, dcw, pv: 1024 - dcw, k0: 1024 / (1024 - dcw), k1: 1024 / (1024 + dcw) }, y = new Float32Array(n);
  const onda = CztOndaMain;
  for (let i = 0; i < n; i++) { const t = i / n * 2, tg = t >= 1 ? 1 : 0; y[i] = onda(P, t - tg, tg); }
  return y;
}
/* La misma función de fase que el motor (CZ-TOP · EL MOTOR, `onda`), para dibujar. */
function CztOndaMain(P, ph, tg) {
  const pos = ph * 2048, half = pos >= 1024 ? pos - 1024 : pos, pv = P.pv, k0 = P.k0, k1 = P.k1;
  let phase = 0, win = 0;
  switch (tg ? P.w1 : P.w0) {
    case 0: phase = pos < pv ? pos * k0 : 1024 + (pos - pv) * k1; break;
    case 1: phase = (half < pv ? half * k0 : 1024) + (pos >= 1024 ? 1024 : 0); break;
    case 2: phase = pos < pv * 2 ? pos * k0 : 2048; break;
    case 3: return 0;
    case 4: phase = pos < pv ? pos * k0 * 2 : (pos - pv) * k1 * 2; break;
    case 5: phase = pos < 1024 ? pos : pos < pv + 1024 ? 1024 + half * k0 : 2048; break;
    case 6: phase = pos * (1 + P.dcw / 64); break;
    default: phase = half < pv ? half * k0 : 2048; break;
  }
  if (phase >= 2048) phase -= Math.floor(phase / 2048) * 2048;
  switch (P.win) {
    case 0: break;
    case 1: win = pos; break;
    case 2: win = pos < 1024 ? 2048 - half * 2 : half * 2; break;
    case 3: if (pos >= 1024) win = half * 2; break;
    case 4: win = pos < 1024 ? pos * 2 : 2048; break;
    default: win = (1024 - half) * 2; break;
  }
  return (1 - Math.cos(Math.PI * phase / 1024)) * (1 - win / 2048) - 1;
}
function cztDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, n = cztLn(dev), L = 'L' + n;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const raw = cztTono(p), o = n === 2 && (raw[0] & 3) !== 2 ? 71 : 14, word = raw[o] << 8 | raw[o + 1];
  const w0 = (word >> 13) & 7, w1 = word & 512 ? (word >> 10) & 7 : w0, win = (word >> 6) & 7;
  let top = 0; const end = Math.round(+p['w' + n + 'end']) || 0;
  for (let j = 1; j <= 8; j++) if (j <= end) top = Math.max(top, +p['w' + n + 'l' + j] || 0);
  const dcw = Math.min(1023, cztLevel(1, Math.round(top)) * 8);
  const pad = 8, M = Math.max(2, W - 2 * pad), X = i => pad + i, Y = v => H / 2 - v * (H / 2 - pad - 10);
  g.fillStyle = TEMA.n2; g.fillRect(pad, Math.round(H / 2), M, 1);
  const traza = (y, color, ancho) => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); for (let i = 0; i < y.length; i++) { const yy = Y(y[i]); if (i) g.lineTo(X(i), yy); else g.moveTo(X(i), yy); } g.stroke(); };
  traza(cztCiclo(w0, w1, win, 0, M), TEMA.n3, 1);
  traza(cztCiclo(w0, w1, win, dcw, M), pantFam('cztop'), 2);
  g.lineWidth = 1;
  g.fillStyle = TEMA.n4 || TEMA.n3; g.font = '9px ' + (getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace');
  g.textAlign = 'left'; g.fillText(T(CZT_ONDAS[w0]) + (w1 !== w0 || (word & 512) ? ' + ' + T(CZT_ONDAS[w1]) : ''), pad, 10);
  g.textAlign = 'right'; g.fillText(String(p.nom || ''), W - pad, H - 3);
}
/* LA ENVOLVENTE que se edita: ocho tramos con sus ritmos y niveles, el
   sostenido marcado y lo que pasa del final, fuera. */
function cztDibEnv(g, cv, dev) {
  const W = cv.width, H = cv.height, pad = 6, p = dev.params, n = cztLn(dev), e = cztEnv(dev), E = CZT_EK[e] + n;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const end = Math.round(+p[E + 'end']) || 0, sus = Math.round(+p[E + 'sus']);
  const t = r => 0.06 + Math.pow((99 - Math.max(0, Math.min(99, r))) / 99, 2.2);
  const pts = [[0, 0]]; let x = 0;
  for (let j = 0; j <= end; j++) {
    x += t(+p[E + 'r' + (j + 1)] || 0);
    pts.push([x, j === end ? 0 : +p[E + 'l' + (j + 1)] || 0]);
    if (j === sus && sus < end) { x += 0.5; pts.push([x, pts[pts.length - 1][1]]); }
  }
  const tot = x || 1, Xp = s => pad + s / tot * (W - 2 * pad), Yp = l => H - pad - Math.max(0, Math.min(99, l)) / 99 * (H - 2 * pad);
  g.strokeStyle = pantFam('cztop'); g.lineWidth = 2; g.beginPath();
  pts.forEach(([s, l], i) => { if (i) g.lineTo(Xp(s), Yp(l)); else g.moveTo(Xp(s), Yp(l)); });
  g.stroke(); g.lineWidth = 1;
  if (sus < end) { let s = 0; for (let j = 0; j <= sus; j++) s += t(+p[E + 'r' + (j + 1)] || 0); g.fillStyle = TEMA.n3; g.fillRect(Math.round(Xp(s)), pad, 1, H - 2 * pad); g.fillRect(Math.round(Xp(s + 0.5)), pad, 1, H - 2 * pad); }
}

/* EL TONO: el nombre y los .syx, debajo del dibujo de la forma. */
function cztVoz(dev, apply) {
  const bar = el('div', 'swbar');
  const nom = el('input', 'cztnom');
  nom.maxLength = 16; nom.value = String(dev.params.nom || ''); nom.spellcheck = false;
  nom.title = T('Nombre del tono: dieciséis letras, las que guarda un .syx del CZ-1');
  nom.style.cssText = 'width:110px;font:9px var(--mono);letter-spacing:.06em;background:var(--n0);color:var(--ink);border:1px solid var(--bisel);border-radius:2px;padding:2px 4px;text-transform:uppercase';
  nom.onchange = () => { H.push(); const v = nom.value.toUpperCase().replace(/[^\x20-\x7e]/g, '').slice(0, 16); dev.params.nom = v; apply('nom', v); };
  nom.onkeydown = ev => ev.stopPropagation();
  const bC = el('button', 'sw', 'CARGAR .SYX');
  bC.title = T('Un tono suelto o varios seguidos, del CZ-1 o de los CZ de antes: de varios se elige el tono');
  bC.onclick = () => cztCargar(dev, apply, bC);
  const bG = el('button', 'sw', 'GUARDAR .SYX');
  bG.title = T('Guarda este tono como .syx del CZ-1, con su nombre');
  bG.onclick = () => { const v = cztTono(dev.params); dl(new Blob([cztSyxTono(v)], { type: 'application/octet-stream' }), (presetArchivo(cztNombreDe(v)) || 'cztop') + '.syx'); };
  bar.append(nom, bC, bG);
  return bar;
}
function cztPonerTono(dev, apply, v) {
  H.push();
  const p = cztParamsDe(v);
  for (const k in p) { dev.params[k] = p[k]; apply(k, p[k]); }
  if (typeof renderChain === 'function') renderChain();
}
function cztCargar(dev, apply, btn) {
  const i = el('input'); i.type = 'file'; i.accept = '.syx,.SYX,application/octet-stream';
  i.onchange = async () => {
    const f = i.files && i.files[0]; if (!f) return;
    let tonos = [];
    try { tonos = cztLeerSyx(new Uint8Array(await f.arrayBuffer()), f.name); } catch (e) { tonos = []; }
    if (!tonos.length) { toast(T('Ese archivo no tiene tonos del CZ')); return; }
    if (tonos.length === 1) { cztPonerTono(dev, apply, tonos[0].v); return; }
    const items = tonos.map((o, k) => [(k + 1) + ' · ' + (o.nombre || '—'), () => cztPonerTono(dev, apply, o.v), null, null, true]);
    items.unshift([T('Añadir los tonos a mis presets'), () => cztBancoAPresets(tonos, f.name)], '-');
    menuBajoBoton(btn, items);
  };
  i.click();
}
/* Todos los tonos de un archivo a los presets propios, con su categoría por el
   nombre y en su carpeta (la de CZ-Top): sin carpeta elegida, se pide. */
async function cztBancoAPresets(tonos, archivo) {
  if (PRE.estado !== 'abierta' && !(await presetReabrir())) return;
  if (PRE.estado !== 'abierta') return;
  const vistos = new Set(); let n = 0;
  for (const o of tonos) {
    let nombre = o.nombre || 'CZ'; let k = 2;
    while (vistos.has(nombre)) nombre = (o.nombre || 'CZ') + ' (' + (k++) + ')';
    vistos.add(nombre);
    try {
      await presetEscribir({ dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: 'cztop', nombre, cat: cztCategoria(o.nombre), params: Object.assign(cztParamsDe(o.v), { anl: 1 }) });
      n++;
    } catch (e) { globalThis.calla?.(e) }
  }
  await presetLeer();
  toast(T('{n} tonos de {x} en tus presets').replace('{n}', n).replace('{x}', String(archivo || '').replace(/\.syx$/i, '')));
}
/* Las notas de la guía para cada mando de CZ-Top, en los tres idiomas: las de
   línea y envolvente se repiten para las dos líneas y las tres envolventes. */
function cztNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const G = {
    ln: ['Qué línea se edita. Las dos tienen su forma, su ventana y sus tres envolventes.', 'Which line is being edited. Each has its own wave, window and three envelopes.', "Quina línia s'edita. Les dues tenen la seva forma, la seva finestra i les seves tres envolupants."],
    env: ['Qué envolvente se edita: DCO mueve el tono, DCW abre la forma (el brillo) y DCA es el volumen.', 'Which envelope is being edited: DCO moves pitch, DCW opens the wave (brightness) and DCA is volume.', "Quina envolupant s'edita: DCO mou el to, DCW obre la forma (la brillantor) i DCA és el volum."],
    line: ['Qué suena: la línea 1, la 2, las dos (1 + 2′) o la 1 doblada (1 + 1′, la segunda repite la primera con su desafinado).', 'What sounds: line 1, line 2, both (1 + 2′) or line 1 doubled (1 + 1′, the second repeats the first with its detune).', "Què sona: la línia 1, la 2, les dues (1 + 2′) o la 1 doblada (1 + 1′, la segona repeteix la primera amb el seu desafinat)."],
    oct: ['Una octava abajo, ninguna o una arriba, para todo el tono.', 'One octave down, none or one up, for the whole tone.', 'Una octava avall, cap o una amunt, per a tot el to.'],
    rmod: ['Qué hace la línea 1 con la 2: nada, multiplicar la 2 por ella sin dejar de sonar (ANILLO, campanas y metales) o desordenar el tono de la 2 con RUIDO.', 'What line 1 does to line 2: nothing, multiply line 2 by it while still sounding (RING, bells and metals) or scramble line 2 pitch with NOISE.', 'Què fa la línia 1 amb la 2: res, multiplicar la 2 per ella sense deixar de sonar (ANELL, campanes i metalls) o desordenar el to de la 2 amb SOROLL.'],
    sign: ['Hacia dónde se desafina la segunda línea: arriba o abajo.', 'Which way the second line is detuned: up or down.', 'Cap a on es desafina la segona línia: amunt o avall.'],
    doct: ['Octavas de desafinado de la segunda línea.', 'Detune of the second line, in octaves.', 'Octaves de desafinat de la segona línia.'],
    note: ['Semitonos de desafinado de la segunda línea: 7 es una quinta.', 'Detune of the second line, in semitones: 7 is a fifth.', 'Semitons de desafinat de la segona línia: 7 és una quinta.'],
    fine: ['Desafinado fino de la segunda línea: un poco hace que baten las dos.', 'Fine detune of the second line: a little makes the two beat.', 'Desafinat fi de la segona línia: una mica fa que les dues batin.'],
    vwave: ['Forma del vibrato: triángulo, sierra hacia arriba o abajo, o cuadrada (un trino).', 'Vibrato shape: triangle, saw up or down, or square (a trill).', 'Forma del vibrato: triangle, serra amunt o avall, o quadrada (un trinat).'],
    vdelay: ['Cuánto tarda en entrar el vibrato después de la nota.', 'How long the vibrato takes to come in after the note.', 'Quant triga a entrar el vibrato després de la nota.'],
    vrate: ['Velocidad del vibrato.', 'Vibrato speed.', 'Velocitat del vibrato.'],
    vdep: ['Profundidad del vibrato: 0 lo apaga.', 'Vibrato depth: 0 switches it off.', "Profunditat del vibrato: 0 l'apaga."],
    brillo: ['Abre (+) o cierra (−) la forma de todas las notas sobre lo que manda su DCW, sin tocar el tono.', 'Opens (+) or closes (−) the wave of every note on top of what its DCW does, without touching the tone.', 'Obre (+) o tanca (−) la forma de totes les notes sobre el que mana el seu DCW, sense tocar el to.'],
    kRueda: ['Cuánto vibrato suma la rueda de modulación.', 'How much vibrato the mod wheel adds.', 'Quant vibrato suma la roda de modulació.'],
    kPres: ['Cuánto abre la forma la presión: la de canal y la de cada nota (MPE).', 'How much pressure opens the wave: channel pressure and per-note pressure (MPE).', 'Quant obre la forma la pressió: la de canal i la de cada nota (MPE).'],
    pb: ['Cuánto mueve el tono la rueda de inflexión, en semitonos.', 'Pitch bend wheel range, in semitones.', "Quant mou el to la roda d'inflexió, en semitons."],
    mpr: ['Cuánto mueve el tono la inflexión de cada nota (MPE), en semitonos.', 'Per-note pitch bend (MPE) range, in semitones.', "Quant mou el to la inflexió de cada nota (MPE), en semitons."],
    fino: ['Afinación fina, en centésimas.', 'Fine tuning, in cents.', 'Afinació fina, en cèntims.'],
    voc: ['Cuántas notas suenan a la vez, de 1 a 16.', 'How many notes sound at once, 1 to 16.', "Quantes notes sonen alhora, d'1 a 16."],
    por: ['Tiempo del portamento: 0 lo apaga.', 'Portamento time: 0 switches it off.', "Temps del portament: 0 l'apaga."],
    mono: ['MONO: una nota a la vez; con portamento, desliza de la una a la otra.', 'MONO: one note at a time; with portamento, it slides from one to the next.', "MONO: una nota alhora; amb portament, llisca de l'una a l'altra."],
    vol: ['Volumen de salida. Los tonos de fábrica lo traen puesto para sonar a la misma altura.', 'Output volume. The factory tones set it so they all play at the same loudness.', 'Volum de sortida. Els tons de fàbrica el porten posat per sonar a la mateixa alçada.']
  };
  const Ln = {
    w1: ['La forma de la línea: SIERRA, CUADRADA, PULSO, DOBLE SENO, SIERRA-PULSO y las tres RESONANCIAS (con una ventana) son las del CZ; NULA calla.', 'The line wave: SAW, SQUARE, PULSE, DOUBLE SINE, SAW-PULSE and the RESONANCE ones (with a window) are the CZ waves; NULL is silent.', 'La forma de la línia: SERRA, QUADRADA, POLS, DOBLE SINUS, SERRA-POLS i les RESSONÀNCIES (amb una finestra) són les del CZ; NUL·LA calla.'],
    w2: ['Una segunda forma que se alterna con la primera ciclo a ciclo: suena una octava abajo, con las dos mezcladas. NO la quita.', 'A second wave that alternates with the first cycle by cycle: it sounds an octave lower, with both mixed. NO removes it.', 'Una segona forma que s’alterna amb la primera cicle a cicle: sona una octava avall, amb les dues barrejades. NO la treu.'],
    win: ['La ventana de las formas resonantes: SIERRA, TRIÁNGULO o TRAPECIO dan las RESONANCIAS 1, 2 y 3 del CZ. Las demás son combinaciones que el panel del CZ no deja elegir.', 'The window of the resonant waves: SAW, TRIANGLE or TRAPEZOID give the CZ RESONANCE 1, 2 and 3. The rest are combinations the CZ panel does not offer.', 'La finestra de les formes ressonants: SERRA, TRIANGLE o TRAPEZI donen les RESSONÀNCIES 1, 2 i 3 del CZ. Les altres són combinacions que el panell del CZ no deixa triar.'],
    lev: ['Volumen de la línea, de 1 a 15.', 'Line volume, 1 to 15.', 'Volum de la línia, d’1 a 15.'],
    kw: ['Cuánto se cierra la forma hacia el agudo: 0 nada, 9 mucho.', 'How much the wave closes towards the treble: 0 none, 9 a lot.', "Quant es tanca la forma cap a l'agut: 0 gens, 9 molt."],
    ka: ['Cuánto se aceleran las envolventes de volumen hacia el agudo.', 'How much the volume envelopes speed up towards the treble.', "Quant s'acceleren les envolupants de volum cap a l'agut."],
    vp: ['Cuánto cambia la envolvente de tono con la velocidad de la nota.', 'How much the pitch envelope follows note velocity.', "Quant canvia l'envolupant de to amb la velocitat de la nota."],
    vw: ['Cuánto abre la forma la velocidad de la nota.', 'How much note velocity opens the wave.', 'Quant obre la forma la velocitat de la nota.'],
    va: ['Cuánto cambia el volumen con la velocidad de la nota.', 'How much the volume follows note velocity.', 'Quant canvia el volum amb la velocitat de la nota.']
  };
  const En = {
    r: ['Ritmo del tramo §: 99 es casi instantáneo y 0 tarda mucho. Es una velocidad, no un tiempo: un salto grande tarda más que uno corto.', 'Rate of segment §: 99 is almost instant and 0 takes long. It is a speed, not a time: a big jump takes longer than a short one.', 'Ritme del tram §: 99 és gairebé instantani i 0 triga molt. És una velocitat, no un temps: un salt gran triga més que un de curt.'],
    l: ['Nivel al que llega el tramo §. En DCO es el tono que sube, en DCW lo abierta que está la forma y en DCA el volumen.', 'Level segment § reaches. In DCO it is how far pitch rises, in DCW how open the wave is and in DCA the volume.', 'Nivell on arriba el tram §. En DCO és el to que puja, en DCW com d’oberta és la forma i en DCA el volum.'],
    sus: ['El tramo en el que se queda mientras la tecla sigue pulsada; — sin sostenido: la envolvente sigue sola hasta el final.', 'The segment it holds while the key stays down; — none: the envelope runs on its own to the end.', "El tram on es queda mentre la tecla continua premuda; — sense sosteniment: l'envolupant continua sola fins al final."],
    end: ['El último tramo: baja a cero con su ritmo, y ahí acaba la envolvente.', 'The last segment: it falls to zero at its rate, and the envelope ends there.', "L'últim tram: baixa a zero amb el seu ritme, i allà acaba l'envolupant."]
  };
  const o = {};
  for (const k in G) o[k] = G[k][i];
  for (let j = 1; j <= 3; j++) {
    o['l' + j + 's'] = [`Forma del LFO ${j}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`, `LFO ${j}’s shape: sine, triangle, saw, square or random (sample and hold).`, `Forma del LFO ${j}: sinus, triangle, dent, quadrada o aleatori (mostreja i manté).`][i];
    o['l' + j + 'sy'] = [`Sincronía del LFO ${j}: libre en hercios o atado a una división del compás.`, `LFO ${j}’s sync: free in hertz or tied to a division of the bar.`, `Sincronia del LFO ${j}: lliure en hertzs o lligat a una divisió del compàs.`][i];
    o['l' + j + 'r'] = [`Velocidad del LFO ${j} en hercios, cuando va libre.`, `LFO ${j}’s rate in hertz, when running free.`, `Velocitat del LFO ${j} en hertzs, quan va lliure.`][i];
    o['l' + j + 'dv'] = [`División del compás del LFO ${j} cuando va sincronizado.`, `LFO ${j}’s division of the bar, when synced.`, `Divisió del compàs del LFO ${j} quan va sincronitzat.`][i];
  }
  for (let k = 1; k <= MTX_RANURAS; k++) {
    o['m' + k + 's'] = [`Origen de la ranura ${k} de la matriz.`, `Source of matrix slot ${k}.`, `Origen de la ranura ${k} de la matriu.`][i];
    o['m' + k + 'd'] = [`Destino de la ranura ${k}.`, `Destination of slot ${k}.`, `Destinació de la ranura ${k}.`][i];
    o['m' + k + 'a'] = [`Cantidad de la ranura ${k}, bipolar.`, `Amount of slot ${k}, bipolar.`, `Quantitat de la ranura ${k}, bipolar.`][i];
    o['m' + k + 'x'] = [`Multiplicador de la ranura ${k}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`, `Multiplier of slot ${k}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`, `Multiplicador de la ranura ${k}: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d'origen.`][i];
  }
  for (let n = 1; n <= 2; n++) {
    for (const k in Ln) o['L' + n + k] = Ln[k][i];
    for (const e of CZT_EK) for (const k in En) {
      if (k === 'r' || k === 'l') { for (let j = 1; j <= 8; j++) o[e + n + k + j] = En[k][i].replace('§', j); }
      else o[e + n + k] = En[k][i];
    }
  }
  return o;
}

})(); // ── fin de los nombres propios
