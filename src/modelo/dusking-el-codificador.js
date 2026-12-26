/* ============================ DUSKING · EL CODIFICADOR ============================
   Convierte lo que sale del máster en los bytes de un archivo —WAV, AIFF, FLAC o
   MP3—, por trozos y en un Worker: un disco de una hora no cabe entero en la
   memoria, y la página sigue respondiendo. Un Worker por archivo.

   LOS ENTEROS. Una muestra se escala por 2^(bits−1), lo mismo por lo que divide
   el navegador al leer un archivo: un tema sin efectos, publicado a sus bits y
   sin dither, sale igual muestra a muestra. El dither es plano (TPDF) o moldeado:
   el error de cada muestra se resta a las siguientes por el filtro de Lipshitz
   de cinco coeficientes, que se lo lleva por encima de 10 kHz. El filtro es para
   44,1 y 48 kHz: a más frecuencia, y a 24 bits, donde no hay nada que tapar, el
   plano. En los silencios de verdad —ceros seguidos— no se echa nada.

   EL MP3 lleva delante la trama «Info» de LAME, que dice cuántas muestras puso
   de más el codificador al principio y al final. Con ella, los reproductores
   que la leen encadenan dos temas pegados sin hueco. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { CODIFICADOR: { get: () => CODIFICADOR, enumerable: true, configurable: true } });

/* ---- el Worker ----
   `empieza` { fmt, bits, sr, kbps, dither }, `datos` { L, R } las veces que haga
   falta —a cada una, sus bytes— y `acaba`: los últimos, y la cabecera de los
   formatos que la escriben al final. */
function obrero() {
  let S = null;
  const H = [2.033, -2.165, 1.959, -1.590, 0.6149], CALLA = 1024;
  const empieza = o => {
    const E = Math.pow(2, o.bits - 1), molde = o.dither === 2 && o.bits === 16 && o.sr <= 48000;
    S = Object.assign({}, o, { E, molde, er: [new Float64Array(5), new Float64Array(5)], ceros: 0, n: 0, recortes: 0 });
    if (o.fmt === 'flac') { S.F = new FlacCodif(o.sr, 2, o.bits); S.hay = 0; }
    if (o.fmt === 'mp3') {
      const lamejs = lameFuente(); S.lame = new lamejs.Mp3Encoder(2, o.sr, o.kbps); S.a = new Int16Array(1152); S.b = new Int16Array(1152); S.hay = 0;
      S.bytes = 0; S.tramas = 0; S.sigue = 0; S.cab = null; S.crc = 0;
    }
  };
  /* La muestra `x` del canal `c`, en entero. */
  const entero = (x, c, callado) => {
    let v = x * S.E;
    if (callado) { S.er[c].fill(0); return 0; }
    const e = S.er[c];
    if (S.molde) v -= H[0] * e[0] + H[1] * e[1] + H[2] * e[2] + H[3] * e[3] + H[4] * e[4];
    let q = Math.round(S.dither ? v + Math.random() + Math.random() - 1 : v);
    if (S.molde) { e[4] = e[3]; e[3] = e[2]; e[2] = e[1]; e[1] = e[0]; e[0] = q - v; }
    /* De 1,0 justo no cabe el positivo: eso no es recortar. */
    if (q > S.E - 1) { if (x > 1) S.recortes++; q = S.E - 1; } else if (q < -S.E) { if (x < -1) S.recortes++; q = -S.E; }
    return q;
  };
  const CRC = (() => { const t = new Uint16Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >> 1) ^ 0xA001 : c >> 1; t[i] = c; } return t; })();
  const crc = (u, c, n) => { for (let i = 0; i < n; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >> 8); return c; };
  /* Lo que suelta LAME, contando sus tramas: la primera cabecera sirve de molde
     para la de Info. */
  const cuenta = b => {
    const u = new Uint8Array(b.buffer, b.byteOffset, b.length).slice();
    while (S.sigue < S.bytes + u.length - 3) {
      const i = S.sigue - S.bytes; if (i < 0) break;
      if (!S.cab) S.cab = u.slice(i, i + 4);
      S.tramas++; S.sigue += Math.floor(144000 * S.kbps / S.sr) + ((u[i + 2] >> 1) & 1);
    }
    S.bytes += u.length; S.crc = crc(u, S.crc, u.length); return u;
  };
  const datos = (L, R) => {
    const n = L.length, sale = []; S.n += n;
    if (S.fmt === 'wav' || S.fmt === 'aiff') {
      const by = S.bits / 8, le = S.fmt === 'wav', v = new DataView(new ArrayBuffer(n * 2 * by)); let o = 0;
      for (let i = 0; i < n; i++) {
        const callado = L[i] === 0 && R[i] === 0 ? ++S.ceros > CALLA : (S.ceros = 0, false);
        for (let c = 0; c < 2; c++) {
          const x = c ? R[i] : L[i];
          if (by === 4) { v.setFloat32(o, x, le); o += 4; continue; }
          const q = entero(x, c, callado);
          if (by === 2) { v.setInt16(o, q, le); o += 2; } else if (le) { v.setUint16(o, q & 0xFFFF, true); v.setInt8(o + 2, q >> 16); o += 3; } else { v.setInt8(o, q >> 16); v.setUint16(o + 1, q & 0xFFFF, false); o += 3; }
        }
      }
      return [new Uint8Array(v.buffer)];
    }
    for (let i = 0; i < n; i++) {
      const callado = L[i] === 0 && R[i] === 0 ? ++S.ceros > CALLA : (S.ceros = 0, false), a = entero(L[i], 0, callado), b = entero(R[i], 1, callado);
      if (S.F) { S.F.ent[0][S.hay] = a; S.F.ent[1][S.hay] = b; if (++S.hay === FLAC_BLOQUE) { sale.push(S.F.trama(S.hay)); S.hay = 0; } }
      else { S.a[S.hay] = a; S.b[S.hay] = b; if (++S.hay === 1152) { const x = S.lame.encodeBuffer(S.a, S.b); if (x.length) sale.push(cuenta(x)); S.hay = 0; } }
    }
    return sale;
  };
  const info = () => {
    const largo = Math.floor(144000 * S.kbps / S.sr), u = new Uint8Array(largo), v = new DataView(u.buffer), p = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); };
    u.set(S.cab); u[2] &= 0xFD;                      // sin relleno
    p(36, 'Info'); v.setUint32(40, 15); v.setUint32(44, S.tramas); v.setUint32(48, S.bytes + largo);
    for (let i = 0; i < 100; i++) u[52 + i] = Math.min(255, Math.floor(i * 2.56));
    v.setUint32(152, 57); p(156, 'LAME3.99r'); u[165] = 1; u[176] = Math.min(255, S.kbps);
    const antes = 576, detras = Math.max(0, Math.min(4095, S.tramas * 1152 - antes - S.n));
    u[177] = antes >> 4; u[178] = ((antes & 15) << 4) | (detras >> 8); u[179] = detras & 255;
    v.setUint32(184, S.bytes + largo); v.setUint16(188, S.crc); v.setUint16(190, crc(u, 0, 190));
    return u;
  };
  const acaba = () => {
    const sale = []; let cab = null;
    if (S.F) { if (S.hay) sale.push(S.F.trama(S.hay)); cab = S.F.cabecera(); }
    if (S.lame) {
      if (S.hay) { const x = S.lame.encodeBuffer(S.a.slice(0, S.hay), S.b.slice(0, S.hay)); if (x.length) sale.push(cuenta(x)); }
      const x = S.lame.flush(); if (x.length) sale.push(cuenta(x));
      cab = info();
    }
    return { sale, cab };
  };
  onmessage = e => {
    const d = e.data;
    if (d.t === 'empieza') { empieza(d.o); return; }
    const r = d.t === 'datos' ? { sale: datos(d.L, d.R) } : acaba();
    postMessage(Object.assign({ n: S.n, recortes: S.recortes }, r), r.sale.map(x => x.buffer));
  };
}
/* Un archivo: `escribe(trozo)` recibe sus bytes en orden. `dar(L, R)` se queda
   con los dos canales. */
function CODIFICADOR(o, escribe) {
  const w = obreroDeTexto((o.fmt === 'flac' ? flacTexto() : o.fmt === 'mp3' ? lameFuente.toString() : '') + '\n(' + obrero + ')();');
  let si, no;
  w.onmessage = e => si(e.data); w.onerror = e => { e.preventDefault?.(); no(new Error(e.message || 'Worker')); };
  const pide = async (m, t) => { const p = new Promise((a, b) => { si = a; no = b; }); w.postMessage(m, t || []); const r = await p; for (const x of r.sale) await escribe(x); return r; };
  w.postMessage({ t: 'empieza', o });
  return {
    dar: (L, R) => pide({ t: 'datos', L, R }, [L.buffer, R.buffer]),
    /* { n, recortes, cab } */
    async fin() { try { return await pide({ t: 'acaba' }); } finally { w.terminate(); } },
    cerrar() { w.terminate(); }
  };
}
})(); // ── fin de los nombres propios
