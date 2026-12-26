/* ============================ LOS DATOS DENTRO DEL ARCHIVO ============================
   El título, el artista, el ISRC, la portada…, escritos en cada formato donde
   cada uno los espera (DUSKing · PUBLICAR, 24-dic-2026):

     MP3     ID3v2.3, delante de todo
     FLAC    VORBIS_COMMENT y PICTURE, detrás de STREAMINFO
     WAV     LIST INFO, bext con axml —donde la EBU pone el ISRC (Tech 3352)— e
             id3; todo ANTES del audio: hay plataformas que sólo admiten
             muestras de `data` en adelante
     AIFF    NAME, AUTH e ID3, antes de SSND

   `D`, los datos: { titulo, artista, disco, artistaDisco, pista, pistas, anio,
   genero, autor, isrc, upc, sello, copyright, comentario, cue, portada: { mime,
   w, h, bytes } }. Lo que falte no se escribe.

   Y la hoja CUE de un disco en un solo archivo, y las comprobaciones de los dos
   códigos que llevan dígitos: el ISRC y el UPC o EAN. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { DATOSAUDIO: { get: () => DATOSAUDIO, enumerable: true, configurable: true } });

const u8 = s => new TextEncoder().encode(s);
const pega = l => { const n = l.reduce((a, x) => a + x.length, 0), r = new Uint8Array(n); let o = 0; l.forEach(x => { r.set(x, o); o += x.length; }); return r; };
const be32 = n => Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
const le32 = n => Uint8Array.of(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24);
const txt = x => String(x == null ? '' : x).trim();

/* ---- los códigos ---- */
/* CC XXX AA NNNNN, sin guiones: el país, el registrante, el año y el número. */
const isrc = x => txt(x).toUpperCase().replace(/^ISRC[\s:]*/, '').replace(/[\s\-–.]/g, '');
const isrcBien = x => /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(isrc(x));
const isrcLeer = x => { const s = isrc(x); return isrcBien(s) ? [s.slice(0, 2), s.slice(2, 5), s.slice(5, 7), s.slice(7)].join('-') : txt(x).toUpperCase(); };
/* El siguiente al que se le da, o '' si se acaban los del año. */
const isrcSigue = x => { const s = isrc(x), n = +s.slice(7) + 1; return isrcBien(s) && n < 1e5 ? isrcLeer(s.slice(0, 7) + String(n).padStart(5, '0')) : ''; };
const upc = x => txt(x).replace(/[\s\-–.]/g, '');
/* Doce cifras (UPC) o trece (EAN), y la última tiene que cuadrar. */
const upcBien = x => {
  const s = upc(x); if (!/^\d{12,13}$/.test(s)) return false;
  const c = [...s.padStart(13, '0')].map(Number), n = c.slice(0, 12).reduce((a, v, i) => a + v * (i % 2 ? 3 : 1), 0);
  return (10 - n % 10) % 10 === c[12];
};

/* ---- ID3v2.3 ---- */
const latina = s => { for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 255) return false; return true; };
const enLatin = s => Uint8Array.from(s, c => c.charCodeAt(0));
const en16 = s => { const r = new Uint8Array(2 + s.length * 2); r[0] = 255; r[1] = 254; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); r[2 + 2 * i] = c & 255; r[3 + 2 * i] = c >> 8; } return r; };
function id3(D) {
  const l = [], marco = (id, b) => l.push(pega([enLatin(id), be32(b.length), Uint8Array.of(0, 0), b]));
  const t = (id, x) => { const s = txt(x); if (s) marco(id, latina(s) ? pega([Uint8Array.of(0), enLatin(s)]) : pega([Uint8Array.of(1), en16(s)])); };
  /* Un texto con su rótulo delante: el comentario y lo que no tiene marco propio. */
  const con = (id, idioma, rot, x) => { const s = txt(x); if (s) marco(id, latina(s) ? pega([Uint8Array.of(0), enLatin(idioma + rot), Uint8Array.of(0), enLatin(s)]) : pega([Uint8Array.of(1), enLatin(idioma), en16(rot), Uint8Array.of(0, 0), en16(s)])); };
  t('TIT2', D.titulo); t('TPE1', D.artista); t('TALB', D.disco); t('TPE2', D.artistaDisco);
  if (D.pista) t('TRCK', D.pista + (D.pistas ? '/' + D.pistas : ''));
  t('TYER', D.anio); t('TCON', D.genero); t('TCOM', D.autor); t('TSRC', isrcBien(D.isrc) ? isrc(D.isrc) : '');
  /* TCOP empieza por el año y un espacio. */
  const c = txt(D.copyright); t('TCOP', c && !/^\d{4} /.test(c) && D.anio ? D.anio + ' ' + c : c);
  t('TPUB', D.sello); con('TXXX', '', 'BARCODE', upc(D.upc)); con('COMM', 'XXX', '', D.comentario);
  if (D.portada) marco('APIC', pega([Uint8Array.of(0), enLatin(D.portada.mime), Uint8Array.of(0, 3, 0), D.portada.bytes]));
  if (!l.length) return new Uint8Array(0);
  const b = pega(l), n = b.length;
  return pega([enLatin('ID3'), Uint8Array.of(3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127), b]);
}

/* ---- WAV y AIFF ---- */
const trozo = (id, b, n) => pega([enLatin(id), n(b.length), b, new Uint8Array(b.length & 1)]);
const xml = s => txt(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const axml = c => '<?xml version="1.0" encoding="UTF-8"?>\n<ebucore:ebuCoreMain xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:ebucore="urn:ebu:metadata-schema:ebuCore_2012">\n'
  + '<ebucore:coreMetadata>\n<ebucore:identifier typeLabel="GUID" typeDefinition="Globally Unique Identifier" formatLabel="ISRC" formatDefinition="International Standard Recording Code" formatLink="http://www.ebu.ch/metadata/cs/ebu_IdentifierTypeCodeCS.xml#3.7">\n'
  + '<dc:identifier>ISRC:' + xml(c) + '</dc:identifier>\n</ebucore:identifier>\n</ebucore:coreMetadata>\n</ebucore:ebuCoreMain>\n';
/* `bext`, versión 2: quién lo hizo, cuándo y, si se sabe, a qué sonoridad va.
   `med`, { i, lra, tp, st }; sin medir, el número que dice «no se sabe». */
function bext(D, med) {
  const b = new Uint8Array(602), v = new DataView(b.buffer), h = D.hecho || new Date();
  const p = (o, n, s) => { s = txt(s); for (let i = 0; i < Math.min(n, s.length); i++) { const c = s.charCodeAt(i); b[o + i] = c < 256 ? c : 63; } };
  const dos = n => String(n).padStart(2, '0');
  p(0, 256, [D.titulo, D.artista].filter(Boolean).join(' - ')); p(256, 32, 'DUSKing');
  p(320, 10, h.getFullYear() + '-' + dos(h.getMonth() + 1) + '-' + dos(h.getDate())); p(330, 8, [h.getHours(), h.getMinutes(), h.getSeconds()].map(dos).join(':'));
  v.setUint16(346, 2, true);
  [med && med.i, med && med.lra, med && med.tp, null, med && med.st].forEach((x, i) => v.setInt16(412 + 2 * i, x == null || !isFinite(x) ? 0x7FFF : Math.round(x * 100), true));
  return b;
}
/* La cabecera entera de un WAV, con sus datos y hasta donde empieza el audio.
   Con los mismos datos ocupa lo mismo haya o no `med`: se puede volver a
   escribir encima al acabar. */
function wav(n, nc, sr, bits, D, med) {
  const c = cabeceraWAV(n, nc, bits / 8, sr, bits), q = [c.slice(0, 36)];
  if (D) {
    const i = [], t = (id, x) => { const s = txt(x); if (s) i.push(trozo(id, pega([u8(s), Uint8Array.of(0)]), le32)); };
    t('INAM', D.titulo); t('IART', D.artista); t('IPRD', D.disco); t('ICRD', D.anio); t('IGNR', D.genero); t('ITRK', D.pista); t('ICOP', D.copyright); t('ICMT', D.comentario); t('ISFT', 'DUSKing');
    q.push(trozo('LIST', pega([enLatin('INFO'), ...i]), le32), trozo('bext', bext(D, med), le32));
    if (isrcBien(D.isrc)) q.push(trozo('axml', u8(axml(isrc(D.isrc))), le32));
    const x = id3(D); if (x.length) q.push(trozo('id3 ', x, le32));
  }
  q.push(c.slice(36));
  const r = pega(q); r.set(le32(r.length - 8 + n * nc * bits / 8), 4);
  return r;
}
function aiff(n, nc, sr, bits, D) {
  const c = cabeceraAIFF(n, nc, bits / 8, sr, bits), q = [c.slice(0, c.length - 16)];
  if (D) {
    const t = (id, x) => { const s = txt(x); if (s && latina(s)) q.push(trozo(id, enLatin(s), be32)); };
    t('NAME', D.titulo); t('AUTH', D.artista); t('(c) ', D.copyright);
    const x = id3(D); if (x.length) q.push(trozo('ID3 ', x, be32));
  }
  q.push(c.slice(c.length - 16));
  const r = pega(q); r.set(be32(r.length - 8 + n * nc * bits / 8), 4);
  return r;
}

/* ---- FLAC ---- */
/* `info`, «fLaC» y STREAMINFO como lo da el codificador. */
function flac(info, D) {
  if (!D) return info;
  const l = [], t = (k, x) => { const s = txt(x); if (s) l.push(u8(k + '=' + s)); };
  t('TITLE', D.titulo); t('ARTIST', D.artista); t('ALBUM', D.disco); t('ALBUMARTIST', D.artistaDisco); t('TRACKNUMBER', D.pista); t('TRACKTOTAL', D.pistas); t('DATE', D.anio); t('GENRE', D.genero);
  t('COMPOSER', D.autor); t('ISRC', isrcBien(D.isrc) ? isrc(D.isrc) : ''); t('LABEL', D.sello); t('COPYRIGHT', D.copyright); t('BARCODE', upc(D.upc)); t('COMMENT', D.comentario); t('CUESHEET', D.cue);
  const quien = u8('DUSKing'), bl = [[4, pega([le32(quien.length), quien, le32(l.length), ...l.flatMap(x => [le32(x.length), x])])]], p = D.portada;
  if (p) { const m = u8(p.mime); bl.push([6, pega([be32(3), be32(m.length), m, be32(0), be32(p.w), be32(p.h), be32(24), be32(0), be32(p.bytes.length), p.bytes])]); }
  const c = info.slice(); c[4] &= 127;
  return pega([c, ...bl.flatMap(([k, b], i) => { const h = be32(b.length); h[0] = k | (i === bl.length - 1 ? 128 : 0); return [h, b]; })]);
}

/* ---- la hoja CUE ---- */
/* `S`: { titulo, artista, upc, genero, anio, archivo, tipo, temas: [{ titulo,
   artista, autor, isrc, ini, pausa }] }, en segundos; `pausa`, dónde empieza el
   silencio de antes, si lo hay. Se cuenta en cuadros de CD, setenta y cinco por
   segundo: el principio, el cuadro donde cae, que no se coma el ataque. */
const cuadros = f => [Math.floor(f / 4500), Math.floor(f / 75) % 60, f % 75].map(x => String(x).padStart(2, '0')).join(':');
const enCuadro = s => Math.floor(s * 75 + 1e-4);
function cue(S) {
  const c = s => '"' + txt(s).replace(/"/g, "'").replace(/[\r\n]+/g, ' ') + '"', l = [];
  if (txt(S.genero)) l.push('REM GENRE ' + c(S.genero));
  if (txt(S.anio)) l.push('REM DATE ' + txt(S.anio));
  l.push('REM COMMENT "DUSKing"');
  if (upcBien(S.upc)) l.push('CATALOG ' + upc(S.upc).padStart(13, '0'));
  if (txt(S.artista)) l.push('PERFORMER ' + c(S.artista));
  if (txt(S.titulo)) l.push('TITLE ' + c(S.titulo));
  l.push('FILE ' + c(S.archivo) + ' ' + S.tipo);
  S.temas.forEach((t, i) => {
    l.push('  TRACK ' + String(i + 1).padStart(2, '0') + ' AUDIO', '    TITLE ' + c(t.titulo));
    if (txt(t.artista || S.artista)) l.push('    PERFORMER ' + c(t.artista || S.artista));
    if (txt(t.autor)) l.push('    SONGWRITER ' + c(t.autor));
    if (isrcBien(t.isrc)) l.push('    ISRC ' + isrc(t.isrc));
    const a = enCuadro(t.ini), z = t.pausa == null ? a : Math.ceil(t.pausa * 75 - 1e-4);
    if (z < a) l.push('    INDEX 00 ' + cuadros(z));
    l.push('    INDEX 01 ' + cuadros(a));
  });
  const s = l.join('\r\n') + '\r\n';
  /* Con acentos, la marca de UTF-8 delante: sin ella hay programas de Windows
     que no encuentran un archivo que los lleve en el nombre. */
  return /^[\x00-\x7f]*$/.test(s) ? s : '\ufeff' + s;
}
const DATOSAUDIO = { isrc, isrcBien, isrcLeer, isrcSigue, upc, upcBien, id3, wav, aiff, flac, cue, cuadros, enCuadro };
})(); // ── fin de los nombres propios
