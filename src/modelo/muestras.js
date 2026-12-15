/* ============================ MUESTRAS ============================
   Las muestras se descodifican AQUÍ a su frecuencia original —el navegador
   las llevaría a la del contexto y los bucles, que vienen en tramas del
   original, caerían corridos—. Devuelven { chans, sr, raiz, bucle: {a, b} }:
   el bucle del bloque `smpl` (WAV) o `INST`/`MARK` (AIFF), con el final
   EXCLUSIVO. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpLeerWav, rmpPcm, rmpLeerAiff, rmpLeerNcw, rmpNcwBloques, rmpDescodificar });
Object.defineProperties(globalThis, { RMP_ESC32767: { get: () => RMP_ESC32767, enumerable: true, configurable: true }, RMP_ESC127: { get: () => RMP_ESC127, enumerable: true, configurable: true } });
function rmpLeerWav(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 12 || rmpAscii(u8, 0, 4) !== 'RIFF' || rmpAscii(u8, 8, 4) !== 'WAVE') return null;
  let o = 12, fmt = -1, data = -1, dLen = 0, raiz = NaN, bucle = null;
  while (o + 8 <= u8.length) {
    const id = rmpAscii(u8, o, 4), len = dv.getUint32(o + 4, true);
    if (id === 'fmt ') fmt = o + 8;
    else if (id === 'data') { data = o + 8; dLen = Math.min(len, u8.length - data); }
    else if (id === 'smpl' && len >= 36) {
      const un = dv.getUint32(o + 8 + 12, true);
      if (un > 0 && un < 128) raiz = un;
      const nl = dv.getUint32(o + 8 + 28, true);
      if (nl > 0 && len >= 36 + 24) {
        const a = dv.getUint32(o + 8 + 36 + 8, true), b = dv.getUint32(o + 8 + 36 + 12, true);
        if (b > a) bucle = { a, b: b + 1, pp: dv.getUint32(o + 8 + 36 + 4, true) === 1 };
      }
    }
    o += 8 + len + (len & 1);
    if (len > u8.length) break;
  }
  if (fmt < 0 || data < 0) return null;
  let tag = dv.getUint16(fmt, true);
  const nc = dv.getUint16(fmt + 2, true), sr = dv.getUint32(fmt + 4, true), bits = dv.getUint16(fmt + 14, true);
  if (tag === 0xFFFE) tag = dv.getUint16(fmt + 24, true);
  if ((tag !== 1 && tag !== 3) || !nc || !sr) return null;
  const by = bits >> 3, frames = Math.floor(dLen / (by * nc));
  const chans = [];
  for (let c = 0; c < nc; c++) chans.push(new Float32Array(frames));
  rmpPcm(dv, u8, data, 0, frames, nc, by, tag === 3 ? 1 : by === 1 ? 2 : 0, true, chans, 0);
  return { chans, sr, raiz, bucle };
}
/* PCM a coma flotante: LA MISMA cuenta para la carga entera y para el lector
   del disco (ver ROMPLAKT · leer del disco), que la recibe por `toString()`.
   Así lo leído a trozos es, muestra a muestra, lo de siempre.
   `k`: 0 entero con signo, 1 coma flotante, 2 entero sin signo (el WAV de
   8 bits); `le`, orden de los bytes (el AIFF va al revés salvo en 'sowt').
   Y 3 y 4, los mismos enteros con la escala del NAVEGADOR: un clip WAV en
   memoria lo descodifica Chrome, que divide lo positivo por 32767 y lo
   negativo por 32768 (127 y 128 en 8 bits; en 24 y 32 la diferencia no llega
   a la coma flotante). Y no divide: MULTIPLICA por el inverso en coma
   flotante de 32 bits (`RMP_ESC32767`), que no es lo mismo en el último bit.
   Medido: dividiendo, un WAV de 16 bits leído del disco salía con hasta
   1,5·10⁻⁵ de diferencia con el de memoria, y con la división de 32767,
   2,98·10⁻⁸ (CLIPS DEL DISCO). El lector se lleva las dos constantes.
   Escribe las tramas [i0, i1) desde `d0` de `chans`. */
const RMP_ESC32767 = Math.fround(1 / 32767), RMP_ESC127 = Math.fround(1 / 127);
function rmpPcm(dv, u8, base, i0, i1, nc, by, k, le, chans, d0) {
  for (let i = i0; i < i1; i++) for (let c = 0; c < nc; c++) {
    const p = base + (i * nc + c) * by;
    let v;
    if (k === 1) v = by === 8 ? dv.getFloat64(p, le) : dv.getFloat32(p, le);
    else if (by === 1) v = k === 2 ? (u8[p] - 128) / 128 : k === 4 ? (u8[p] < 128 ? (u8[p] - 128) / 128 : (u8[p] - 128) * RMP_ESC127) : dv.getInt8(p) / 128;
    else if (by === 2) { v = dv.getInt16(p, le); v = k === 3 && v > 0 ? v * RMP_ESC32767 : v / 32768; }
    else if (by === 3) v = (le ? (u8[p] | (u8[p + 1] << 8) | (dv.getInt8(p + 2) << 16))
      : ((dv.getInt8(p) << 16) | (u8[p + 1] << 8) | u8[p + 2])) / 8388608;
    else v = dv.getInt32(p, le) / 2147483648;
    chans[c][d0 + i - i0] = v;
  }
}
function rmpLeerAiff(u8) {
  const ab = u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength ? u8.buffer : u8.slice().buffer;
  const r = decodificarAIFF(ab);
  if (!r) return null;
  r.bulk(0, r.frames);
  /* El bucle de sostenido del bloque INST, con sus marcas del bloque MARK. */
  const dv = new DataView(ab), b8 = new Uint8Array(ab);
  let o = 12, marcas = new Map(), inst = -1, raiz = NaN, bucle = null;
  while (o + 8 <= b8.length) {
    const id = rmpAscii(b8, o, 4), len = dv.getUint32(o + 4, false);
    if (id === 'MARK') {
      const n = dv.getUint16(o + 8, false); let q = o + 10;
      for (let i = 0; i < n && q + 7 <= o + 8 + len; i++) {
        marcas.set(dv.getUint16(q, false), dv.getUint32(q + 2, false));
        const sl = b8[q + 6]; q += 6 + 1 + sl + ((sl + 1) & 1);
      }
    } else if (id === 'INST') inst = o + 8;
    o += 8 + len + (len & 1);
    if (len > b8.length) break;
  }
  if (inst >= 0) {
    raiz = b8[inst];
    const modo = dv.getInt16(inst + 8, false), ma = dv.getInt16(inst + 10, false), mb = dv.getInt16(inst + 12, false);
    if (modo && marcas.has(ma) && marcas.has(mb) && marcas.get(mb) > marcas.get(ma))
      bucle = { a: marcas.get(ma), b: marcas.get(mb), pp: modo === 2 };
  }
  return { chans: r.chans, sr: r.sr, raiz: raiz > 0 && raiz < 128 ? raiz : NaN, bucle };
}
/* NCW, el comprimido sin pérdida de Native Instruments. Bloques de 512
   tramas, una sub-cabecera por canal: en DELTA (bits > 0) cada valor es la
   diferencia con el anterior a partir de `base`; TRUNCADO (bits < 0), las
   muestras en |bits|; 0, sin comprimir. Los bits van empaquetados de menor a
   mayor. Medio/lado si el bloque lo marca; coma flotante si lo dice la
   bandera. */
function rmpLeerNcw(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 120 || dv.getUint32(0, true) !== 0xD69EA801) return null;
  const ver = dv.getUint32(4, true);
  if (ver !== 0x130 && ver !== 0x131) throw new RmpError('NCW de una versión desconocida');
  const nc = dv.getUint16(8, true), bps = dv.getUint16(10, true), sr = dv.getUint32(12, true), frames = dv.getUint32(16, true);
  const tOff = dv.getUint32(20, true), dOff = dv.getUint32(24, true);
  if (!nc || !sr) throw new RmpError('NCW sin canales');
  const nT = Math.floor((dOff - tOff) / 4);
  const offs = []; for (let i = 0; i < nT; i++) offs.push(dv.getUint32(tOff + i * 4, true));
  const chans = []; for (let c = 0; c < nc; c++) chans.push(new Float32Array(frames));
  rmpNcwBloques(u8, dv, b => dOff + offs[b], 0, offs.length - 1, nc, bps, chans, 0, frames);
  return { chans, sr, raiz: NaN, bucle: null };
}
/* Los bloques [b0, b1) de un NCW: `pos(b)` dice dónde empieza el bloque b en
   `u8`. Escribe desde la trama `d0` de `chans`, sin pasar de `tope` tramas.
   La comparten la carga entera y el lector del disco, que lee sólo los bloques
   de una página: la tabla de bloques es lo que deja saltar a cualquier sitio. */
function rmpNcwBloques(u8, dv, pos, b0, b1, nc, bps, chans, d0, tope) {
  const esc = bps === 16 ? 1 / 32768 : bps === 24 ? 1 / 8388608 : 1 / 2147483648;
  const tmp = []; for (let c = 0; c < nc; c++) tmp.push(new Int32Array(512));
  const f32 = new Float32Array(1), i32 = new Int32Array(f32.buffer);
  let hecho = 0;
  for (let b = b0; b < b1 && hecho < tope; b++) {
    let p = pos(b), ms = false, flot = false;
    for (let c = 0; c < nc; c++) {
      if (dv.getUint32(p, true) !== 0x3E9A0C16) throw new RmpError('NCW corrupto');
      const base = dv.getInt32(p + 4, true), bits = dv.getInt16(p + 8, true), fl = dv.getUint16(p + 10, true);
      if (fl & 1) ms = true; if (fl & 2) flot = true;
      p += 16;
      const out = tmp[c];
      if (bits === 0) {
        const by = bps >> 3;
        for (let i = 0; i < 512; i++) {
          const q = p + i * by;
          out[i] = by === 2 ? dv.getInt16(q, true) : by === 3 ? (u8[q] | (u8[q + 1] << 8) | (dv.getInt8(q + 2) << 16)) : dv.getInt32(q, true);
        }
        p += 512 * by;
      } else {
        const w = Math.abs(bits);
        let acc = 0, na = 0, q = p;
        const leer = () => {
          /* LSB primero, hasta 32 bits por valor: se junta en un doble para no
             perder el bit de arriba. */
          let v = 0, puestos = 0;
          while (puestos < w) {
            if (na === 0) { acc = u8[q++]; na = 8; }
            const toma = Math.min(na, w - puestos);
            v += (acc & ((1 << toma) - 1)) * Math.pow(2, puestos);
            acc >>>= toma; na -= toma; puestos += toma;
          }
          if (w < 32 && v >= Math.pow(2, w - 1)) v -= Math.pow(2, w);
          else if (w === 32) v = v | 0;
          return v;
        };
        if (bits > 0) {
          let s = base;
          for (let i = 0; i < 512; i++) { out[i] = s; s = (s + leer()) | 0; }
        } else for (let i = 0; i < 512; i++) out[i] = leer();
        p += 512 * w / 8;
      }
    }
    const n = Math.min(512, tope - hecho);
    if (ms && nc === 2) {
      const M = tmp[0], S = tmp[1];
      for (let i = 0; i < 512; i++) { const m = M[i], s = S[i]; M[i] = m + s; S[i] = m - s; }
    }
    for (let c = 0; c < nc; c++) {
      const src = tmp[c], dst = chans[c];
      if (flot) for (let i = 0; i < n; i++) { i32[0] = src[i]; dst[d0 + hecho + i] = f32[0]; }
      else for (let i = 0; i < n; i++) dst[d0 + hecho + i] = src[i] * esc;
    }
    hecho += n;
  }
  return hecho;
}
/* La frecuencia de un FLAC, de su STREAMINFO: el navegador lo descodifica a
   la del contexto, y las posiciones de las zonas están en las del original. */
function rmpSrFlac(u8) {
  if (u8.length < 22 || rmpAscii(u8, 0, 4) !== 'fLaC') return 0;
  return (u8[18] << 12) | (u8[19] << 4) | (u8[20] >> 4);
}
/* Cualquier muestra: las de la casa por su firma; lo demás, al navegador. */
async function rmpDescodificar(u8, nombre) {
  const f = rmpAscii(u8, 0, 4);
  let r = null;
  if (f === 'RIFF') r = rmpLeerWav(u8);
  else if (f === 'FORM') r = rmpLeerAiff(u8);
  else if (u8.length > 4 && u8[0] === 0x01 && u8[1] === 0xA8 && u8[2] === 0x9E && u8[3] === 0xD6) r = rmpLeerNcw(u8);
  if (r) return r;
  const b = await decodificarAudio(u8.slice().buffer, nombre);
  const chans = []; for (let c = 0; c < b.numberOfChannels; c++) chans.push(b.getChannelData(c));
  const sr0 = rmpSrFlac(u8);
  return { chans, sr: b.sampleRate, sr0: sr0 || b.sampleRate, raiz: NaN, bucle: null };
}

})(); // ── fin de los nombres propios
