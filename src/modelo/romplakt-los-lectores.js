/* ============================ ROMPLAKT · los lectores ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpInflar, rmpNormal, rmpNota });
Object.defineProperties(globalThis, { RmpError: { get: () => RmpError, enumerable: true, configurable: true }, RMP_CIFRADO: { get: () => RMP_CIFRADO, enumerable: true, configurable: true }, RMP_CIFRADO_O: { get: () => RMP_CIFRADO_O, enumerable: true, configurable: true }, rmpAscii: { get: () => rmpAscii, enumerable: true, configurable: true }, rmpUtf8: { get: () => rmpUtf8, enumerable: true, configurable: true }, rmpDir: { get: () => rmpDir, enumerable: true, configurable: true }, rmpBase: { get: () => rmpBase, enumerable: true, configurable: true }, rmpUnir: { get: () => rmpUnir, enumerable: true, configurable: true }, rmpDb: { get: () => rmpDb, enumerable: true, configurable: true }, rmpCrudo: { get: () => rmpCrudo, enumerable: true, configurable: true } });
/* ============================================================================
   ROMPLAKT · LOS LECTORES — de cada formato al mapa de zonas
   Todos devuelven lo mismo, un INSTRUMENTO CRUDO:
     { nom, fmt, z: [zonas], gn: [nombres de grupo], vt, rrk, ks, pb, avisos,
       emb: Map(clave → muestra), ext: Map(clave → ruta) }
   donde cada zona lleva, en vez del identificador de la muestra (`b`), o la
   RUTA de un archivo de fuera (`ruta`, relativa a la carpeta del instrumento)
   o la CLAVE de una muestra que venía dentro (`emb`: la SoundFont, los
   monolitos). Lo que la zona sea —teclas, velocidades, raíz, bucle,
   envolvente— ya va en el formato del mapa, el que lee el worklet (ver el
   banner ROMPLAKT del worklet y `rmpPrep`).

   NADA DE ESTO DESCIFRA. Una librería de Kontakt Player o de Native Access va
   cifrada y Romplakt la reconoce y la rechaza con un aviso (`RMP_CIFRADO`); no
   se intenta leer lo que no está a la vista.

   El formato de Kontakt no está publicado. Lo que se lee aquí se escribió
   desde una descripción del formato hecha estudiando ConvertWithMoss, de
   Jürgen Moßgraber (LGPL-3): se leyó su código para aprender la estructura de
   los archivos y no se copió nada. El de NCW, también desde una descripción.
   Los dos están en los créditos de la guía.

   El inflado (zlib) es propio, `rmpInflar`, y no el DecompressionStream del
   navegador: el de un .nki lleva detrás datos que no son del flujo, y el del
   navegador rechaza el flujo entero si sobra algo al final. El propio dice
   además dónde acaba, que es lo que hace falta en un monolito.
   ========================================================================== */
class RmpError extends Error { constructor(msg, cod) { super(msg); this.cod = cod || 'formato'; } }
const RMP_CIFRADO = 'Esta librería está protegida (Kontakt Player / Native Access): Romplakt no lee contenido cifrado.';
const RMP_CIFRADO_O = 'Este instrumento de Kontakt no se puede leer: está cifrado o dañado.';

/* ---- inflado: RFC 1950/1951, a la manera de `puff` ---- */
const RMP_LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const RMP_LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const RMP_DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const RMP_DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const RMP_CLORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function rmpHuff(lon, n) {
  const count = new Uint16Array(16), offs = new Uint16Array(16), sym = new Uint16Array(n);
  for (let i = 0; i < n; i++) count[lon[i]]++;
  count[0] = 0;
  for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
  for (let i = 0; i < n; i++) if (lon[i]) sym[offs[lon[i]]++] = i;
  return { count, sym };
}
/* Infla desde `o`. Con `zlib`, salta la cabecera y el Adler del final.
   Devuelve los datos y DÓNDE acaba el flujo. */
function rmpInflar(src, o, zlib) {
  let pos = o | 0, bb = 0, bc = 0;
  if (zlib) {
    const cmf = src[pos], flg = src[pos + 1];
    if ((cmf & 15) !== 8 || ((cmf << 8) | flg) % 31) throw new RmpError('No es un flujo zlib');
    pos += 2; if (flg & 32) pos += 4;
  }
  const bits = n => {
    while (bc < n) { if (pos >= src.length) throw new RmpError('Flujo comprimido cortado'); bb |= src[pos++] << bc; bc += 8; }
    const v = bb & ((1 << n) - 1); bb >>>= n; bc -= n; return v;
  };
  let out = new Uint8Array(Math.max(4096, (src.length - o) * 4)), ol = 0;
  const sitio = n => {
    if (ol + n <= out.length) return;
    let m = out.length * 2; while (m < ol + n) m *= 2;
    const t = new Uint8Array(m); t.set(out.subarray(0, ol)); out = t;
  };
  const deco = h => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const c = h.count[len];
      if (code - c < first) return h.sym[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    throw new RmpError('Flujo comprimido corrupto');
  };
  let fijoL = null, fijoD = null;
  const bloque = (hl, hd) => {
    for (;;) {
      let s = deco(hl);
      if (s < 256) { sitio(1); out[ol++] = s; continue; }
      if (s === 256) return;
      s -= 257;
      if (s >= 29) throw new RmpError('Flujo comprimido corrupto');
      const len = RMP_LBASE[s] + bits(RMP_LEXT[s]);
      const ds = deco(hd);
      if (ds >= 30) throw new RmpError('Flujo comprimido corrupto');
      const dist = RMP_DBASE[ds] + bits(RMP_DEXT[ds]);
      if (dist > ol) throw new RmpError('Flujo comprimido corrupto');
      sitio(len);
      for (let i = 0; i < len; i++) { out[ol] = out[ol - dist]; ol++; }
    }
  };
  let ultimo = 0;
  do {
    ultimo = bits(1);
    const tipo = bits(2);
    if (tipo === 0) {
      bb = 0; bc = 0;
      if (pos + 4 > src.length) throw new RmpError('Flujo comprimido cortado');
      const len = src[pos] | (src[pos + 1] << 8); pos += 4;
      if (pos + len > src.length) throw new RmpError('Flujo comprimido cortado');
      sitio(len); out.set(src.subarray(pos, pos + len), ol); ol += len; pos += len;
    } else if (tipo === 1) {
      if (!fijoL) {
        const l = new Uint8Array(288);
        for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
        fijoL = rmpHuff(l, 288); fijoD = rmpHuff(new Uint8Array(30).fill(5), 30);
      }
      bloque(fijoL, fijoD);
    } else if (tipo === 2) {
      const nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4;
      const lon = new Uint8Array(320);
      for (let i = 0; i < ncode; i++) lon[RMP_CLORD[i]] = bits(3);
      for (let i = ncode; i < 19; i++) lon[RMP_CLORD[i]] = 0;
      const hc = rmpHuff(lon, 19);
      const ll = new Uint8Array(nlen + ndist);
      for (let i = 0; i < nlen + ndist;) {
        const s = deco(hc);
        if (s < 16) { ll[i++] = s; continue; }
        let rep = 0, val = 0;
        if (s === 16) { if (!i) throw new RmpError('Flujo comprimido corrupto'); val = ll[i - 1]; rep = 3 + bits(2); }
        else if (s === 17) rep = 3 + bits(3);
        else rep = 11 + bits(7);
        if (i + rep > nlen + ndist) throw new RmpError('Flujo comprimido corrupto');
        while (rep--) ll[i++] = val;
      }
      bloque(rmpHuff(ll.subarray(0, nlen), nlen), rmpHuff(ll.subarray(nlen), ndist));
    } else throw new RmpError('Flujo comprimido corrupto');
  } while (!ultimo);
  if (zlib) pos += 4;
  return { d: out.subarray(0, ol), fin: pos };
}

/* ---- texto, rutas y notas ---- */
const rmpAscii = (u8, o, n) => { let s = ''; for (let i = 0; i < n && o + i < u8.length; i++) s += String.fromCharCode(u8[o + i]); return s; };
const rmpUtf8 = u8 => new TextDecoder('utf-8').decode(u8).replace(/^﻿/, '');
/* Las rutas viajan con barras normales, sin «./» ni «a/../». */
function rmpNormal(r) {
  const out = [];
  for (const s of String(r || '').replace(/\\/g, '/').split('/')) {
    if (!s || s === '.') continue;
    if (s === '..') { if (out.length && out[out.length - 1] !== '..') out.pop(); else out.push('..'); continue; }
    out.push(s);
  }
  return out.join('/');
}
const rmpDir = r => { const s = rmpNormal(r); const i = s.lastIndexOf('/'); return i < 0 ? '' : s.slice(0, i); };
const rmpBase = r => { const s = String(r || '').replace(/\\/g, '/'); return s.slice(s.lastIndexOf('/') + 1); };
const rmpUnir = (a, b) => rmpNormal((a ? a + '/' : '') + b);
const RMP_NOTAS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/* Un número o un nombre de nota: «c4» es 60, como en SFZ. */
function rmpNota(s) {
  if (s == null) return NaN;
  const t = String(s).trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Math.round(+t);
  const m = /^([a-gA-G])([#b♯♭]?)(-?\d+)$/.exec(t);
  if (!m) return NaN;
  const alt = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  return (+m[3] + 1) * 12 + RMP_NOTAS[m[1].toLowerCase()] + alt;
}
const rmpDb = x => x > 0 ? 20 * Math.log10(x) : -144;
const rmpCrudo = (nom, fmt) => ({ nom: nom || 'Instrumento', fmt, z: [], gn: [], vt: 1, rrk: 0, ks: null, pb: 0, avisos: [], emb: new Map() });

})(); // ── fin de los nombres propios
