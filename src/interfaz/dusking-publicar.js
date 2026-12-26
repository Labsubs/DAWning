/* ============================ DUSKING · PUBLICAR ============================
   El disco acabado, en archivos: los temas sueltos, el disco en un solo archivo
   con su CUE, y el informe (DUSKING · EL INFORME). Lo que se elige aquí es sólo
   en qué salen: cómo suena ya está decidido.

   UNA PASADA. El disco se procesa de principio a fin por sus efectos y los del
   máster, sin la Escucha, y de esa pasada salen los temas y el disco entero: el
   corte entre dos temas es el mismo en los dos sitios y, puestos uno detrás de
   otro, no hay ni una muestra de más. Un disco muy largo no cabe en la memoria:
   va por partes, cada una con unos segundos de antes para que los compresores y
   las reverbs lleguen como estaban, y se empalman en una décima. Se corta, si se
   puede, donde empieza un tema.

   Los temas también pueden salir CADA UNO POR SU CUENTA —para sacarlos como
   sencillos—: sin su pausa ni su cruce, con sus propios fundidos. Entonces cada
   uno es su pasada.

   LA FRECUENCIA. Se procesa a la del motor, que es como se ha oído, y se
   convierte al final con el conversor de la exportación. Un audio que venga a
   otra se convierte antes con ese mismo conversor, y no con el del motor en
   vivo. Y si no hay ningún efecto y todos los audios van a la misma, se trabaja
   a la suya: a sus bits y sin dither, lo que sale es lo que entró.

   SE ESCRIBE en `Publicado/`, dentro de la carpeta del disco, o donde se elija;
   cada formato en su carpeta. Los archivos se escriben según salen, y su
   cabecera —que dice cuánto duran— al final, encima del hueco que se le deja. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const PARTE = 900 * 48000, ANTES = 12, DESPUES = 0.25, EMPALME = 0.1, COLA = 12, TROZO = 1 << 17;
const PICO = -1;                                       // hasta dónde puede llegar el pico real al ajustar el nivel
const CARPETA = 'Publicado', GUSTO = 'dusking.publicar';
const FABRICA = { temas: { si: true, fmt: 'wav', bits: 24, kbps: 320, sr: 0, como: 'seguidos', nivel: 'igual', nombre: 'n' }, disco: { si: false, fmt: 'wav', bits: 16, sr: 44100 }, informe: { si: true }, dither: 1 };
/* Lo que se pide para cada cosa, de un clic. */
const PARA = {
  plataformas: ['Plataformas', 'Los temas en WAV a 24 bits y a la frecuencia del disco: lo que piden las distribuidoras digitales', { temas: { si: true, fmt: 'wav', bits: 24, sr: 0, como: 'seguidos', nivel: 'igual' }, disco: { si: false }, dither: 1 }],
  cd: ['CD', 'El disco en un solo WAV a 16 bits y 44,1 kHz, con su CUE: lo que piden una fábrica o un programa de grabar', { temas: { si: false }, disco: { si: true, fmt: 'wav', bits: 16, sr: 44100 }, dither: 2 }],
  escuchar: ['Escuchar', 'Los temas en MP3 a 320 kbps, con su portada y sus datos', { temas: { si: true, fmt: 'mp3', kbps: 320, sr: 0, como: 'seguidos' }, disco: { si: false }, dither: 1 }]
};
const NOM = { wav: 'WAV', aiff: 'AIFF', flac: 'FLAC', mp3: 'MP3' };
const EXT = q => q.fmt === 'aiff' && q.bits === 32 ? '.aifc' : { wav: '.wav', aiff: '.aiff', flac: '.flac', mp3: '.mp3' }[q.fmt];
let OP = null, VA = null, ULTIMO = null;               // lo elegido, lo que se está publicando y lo último que salió

const clon = p => JSON.parse(JSON.stringify(p, (k, v) => k[0] === '_' ? undefined : v));
const srDe = b => b.disco ? b.disco.sr : b.sampleRate;
const falta = t => !BUFFERS.has((clip(t) || {}).bufId);
/* A qué frecuencia se procesa: la del motor o, sin nada que procesar, la de los audios. */
function frecuencia(p) {
  const fs = [...new Set(p.tracks.map(t => BUFFERS.get(clip(t).bufId)).filter(Boolean).map(srDe))];
  return fs.length === 1 && !p.tracks.some(t => MEDIDA.conCadena(p, t)) ? fs[0] : ctx.sampleRate;
}
/* La que sale: la elegida o, sin elegir, la del disco. El MP3 no pasa de 48. */
function salida(q, sr) {
  let s = q.sr || sr;
  if (q.fmt === 'mp3') while (s > 48000) s /= 2;
  return s === sr || remDisenar(sr, s) ? s : sr;
}

/* ---- la pasada ---- */
/* Los segundos donde se parte un disco que no cabe de una vez. */
function cortes(p, sr, parte) {
  const max = parte / sr, z = DISCO.fin(p), l = [0];
  while (z - l[l.length - 1] > max) {
    const a = l[l.length - 1], cand = p.tracks.map((t, i) => ({ x: clip(t).start, h: DISCO.pausa(p, i) })).filter(q => q.x > a + max * 0.4 && q.x <= a + max);
    const con = cand.filter(q => q.h > 0.2), q = (con.length ? con : cand).pop();
    l.push(q ? q.x : a + max);
  }
  return l.concat(z);
}
/* Los audios que no van a `sr`, convertidos antes de entrar. Devuelve cómo
   soltarlos. */
async function convertirFuentes(p, sr, a, b, cancelado) {
  const mios = [];
  const suelta = () => mios.forEach(id => BUFFERS.delete(id));
  try {
    for (const t of p.tracks) {
      const c = clip(t), buf = BUFFERS.get(c.bufId); if (!buf || srDe(buf) === sr || c.start >= b || c.start + c.len <= a || !remDisenar(srDe(buf), sr)) continue;
      const f = srDe(buf), dur = buf.disco ? buf.disco.len / f : buf.duration, s0 = Math.max(0, Math.floor(c.offset) - 1), s1 = Math.min(dur, c.offset + c.len + 0.5);
      const [L, R] = await MEDIDA.tramas(buf, Math.round(s0 * f), Math.min(Math.round(dur * f), Math.round(s1 * f)));
      const x = new AudioBuffer({ length: L.length, sampleRate: f, numberOfChannels: R ? 2 : 1 }); x.copyToChannel(L, 0); if (R) x.copyToChannel(R, 1);
      const y = await remBuffer(x, sr, null, cancelado), id = uid('pub');
      BUFFERS.set(id, y); mios.push(id); c.bufId = id; c.offset -= s0;
    }
  } catch (e) { suelta(); throw e; }
  return suelta;
}
/* Procesa el disco `p` y reparte lo que sale. Cada consumidor quiere las
   muestras [a, b) a su frecuencia `sr`: `dar(L, R)`, con dos trozos que son
   suyos, y `fin(n)`. `prog(f)`, de 0 a 1. Devuelve lo que dura de verdad. */
async function pasada(p, sr, cons, prog, cancelado, parte) {
  const cs = cortes(p, sr, parte || PARTE), total = DISCO.fin(p), srs = [...new Set(cons.map(c => c.sr))], cola = new Map(); let dura = total;
  for (let k = 0; k < cs.length - 1; k++) {
    const ult = k === cs.length - 2, A = k ? Math.max(0, Math.floor(cs[k] - ANTES)) : 0, B = ult ? total + COLA : cs[k + 1] + EMPALME + DESPUES;
    const base = cs[k] / total, peso = (cs[k + 1] - cs[k]) / total, va = f => prog(base + peso * f);
    const q = Object.assign({}, p, { tracks: p.tracks.map(t => Object.assign({}, t, { clips: [Object.assign({}, clip(t))] })) });
    const suelta = await convertirFuentes(q, sr, A, B, cancelado); let r;
    try { r = await renderRango(sr, A, B, 0, null, f => va(f * 0.6), cancelado, { proyecto: q }); } finally { suelta(); }
    if (cancelado()) throw new Error('cancelado');
    const salen = new Map();
    if (ult) {
      const ch = [r.getChannelData(0), r.getChannelData(1)], n = DK.finDeCola(ch, Math.min(r.length, Math.round((total - A) * sr)), sr);
      dura = A + n / sr;
      const x = new AudioBuffer({ length: Math.max(1, n), sampleRate: sr, numberOfChannels: 2 }); ch.forEach((c, i) => x.copyToChannel(c.subarray(0, n), i)); r = x;
    }
    for (let i = 0; i < srs.length; i++) {
      const s = srs[i], b = s === sr ? r : await remBuffer(r, s, f => va(0.6 + 0.15 * (i + f) / srs.length), cancelado);
      const a0 = Math.round(cs[k] * s), a1 = Math.round((ult ? dura : cs[k + 1]) * s), o = a0 - A * s, ch = [0, 1].map(c => b.getChannelData(c).subarray(o, o + a1 - a0)), e = Math.round(EMPALME * s);
      const v = cola.get(s); if (v) ch.forEach((c, i) => { for (let j = 0; j < e && j < c.length; j++) { const g = (j + 0.5) / e; c[j] = v[i][j] * (1 - g) + c[j] * g; } });
      if (!ult) cola.set(s, [0, 1].map(c => b.getChannelData(c).slice(o + a1 - a0, o + a1 - a0 + e)));
      salen.set(s, { a: a0, b: a1, ch });
    }
    r = null; va(0.75);
    /* Varios a la vez: cada uno trabaja en su Worker. */
    const tocan = cons.map(c => { const x = salen.get(c.sr), z = c.b == null ? (ult ? x.b : Infinity) : c.b; return { c, x, a: Math.max(c.a, x.a), b: Math.min(z, x.b), fin: ult || z <= x.b, z }; }).filter(q => !q.c.hecho && (q.b > q.a || q.fin));
    const muestras = tocan.reduce((s, q) => s + Math.max(0, q.b - q.a), 0) || 1; let dadas = 0, i = 0;
    const uno = async () => {
      while (i < tocan.length) {
        const { c, x, a, b, fin } = tocan[i++];
        for (let j = a; j < b; j += TROZO) {
          if (cancelado()) throw new Error('cancelado');
          const z = Math.min(b, j + TROZO); await c.dar(...x.ch.map(h => h.slice(j - x.a, z - x.a)));
          dadas += z - j; va(0.75 + 0.25 * dadas / muestras);
        }
        if (fin) { c.hecho = true; await c.fin(); }
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)) }, uno));
  }
  return dura;
}

/* ---- escribir ---- */
/* Un sitio donde dejar archivos: una carpeta o, sin permiso para ninguna, las descargas. */
function sitioDe(dir) {
  const subs = new Map(), sub = async n => { if (!n) return dir; if (!subs.has(n)) subs.set(n, dir.getDirectoryHandle(n, { create: true })); return subs.get(n); };
  const escritos = [], abiertos = new Set();
  return {
    dir, escritos,
    /* `hueco`, lo que ocupará la cabecera. */
    async abrir(carpeta, nombre, hueco, mime) {
      let w = null, l = [], n = 0; const partes = [];
      if (dir) { w = await (await (await sub(carpeta)).getFileHandle(nombre, { create: true })).createWritable(); abiertos.add(w); if (hueco) await w.write(new Uint8Array(hueco)); }
      const vacia = async () => { if (!l.length) return; const b = new Blob(l); l = []; n = 0; if (w) await w.write(b); else partes.push(b); };
      return {
        async pon(x) { l.push(x); n += x.length; if (n > 1 << 20) await vacia(); },
        async cierra(cab) {
          await vacia();
          if (w) { if (cab && cab.length) await w.write({ type: 'write', position: 0, data: cab }); await w.close(); abiertos.delete(w); }
          else dl(new Blob(cab ? [cab, ...partes] : partes, { type: mime }), nombre);
          escritos.push({ carpeta, nombre });
        }
      };
    },
    async dejar(carpeta, nombre, datos, mime) { const f = await this.abrir(carpeta, nombre, 0, mime); await f.pon(typeof datos === 'string' ? new TextEncoder().encode(datos) : datos); await f.cierra(); },
    async abandonar() { for (const w of abiertos) try { await w.abort(); } catch (e) { globalThis.calla?.(e); } abiertos.clear(); },
    /* Los archivos de audio que ya estaban en las carpetas donde se ha escrito y
       no son de esta vez: un tema que cambió de nombre, o que ya no está. */
    async sobran() {
      const l = []; if (!dir) return l;
      for (const c of new Set(escritos.map(e => e.carpeta).filter(Boolean))) {
        const s = await sub(c), mios = new Set(escritos.filter(e => e.carpeta === c).map(e => e.nombre));
        for await (const [n, h] of s.entries()) if (h.kind === 'file' && /\.(wav|aiff|aifc|flac|mp3|cue)$/i.test(n) && !mios.has(n) && n[0] !== '.') l.push({ carpeta: c, nombre: n, quitar: () => s.removeEntry(n) });
      }
      return l;
    }
  };
}
const MIME = { wav: 'audio/wav', aiff: 'audio/aiff', flac: 'audio/flac', mp3: 'audio/mpeg' };
const pega = (a, b) => { const r = new Uint8Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
const cabecera = (q, sr, n, D, fin, med) => q.fmt === 'wav' ? DATOSAUDIO.wav(n, 2, sr, q.bits, D, med) : q.fmt === 'aiff' ? DATOSAUDIO.aiff(n, 2, sr, q.bits, D)
  : q.fmt === 'flac' ? DATOSAUDIO.flac(fin || new Uint8Array(42), D) : pega(DATOSAUDIO.id3(D), fin || new Uint8Array(Math.floor(144000 * q.kbps / sr)));
/* Un archivo de audio que se va llenando. `ficha`, donde apunta cómo ha ido;
   `med()`, si se mide al mismo tiempo, espera a la medida. */
function consumidorArchivo(sitio, carpeta, nombre, q, sr, dither, g, a, b, D, ficha, med) {
  let f = null, C = null;
  const abre = async () => { f = await sitio.abrir(carpeta, nombre, sitio.dir ? cabecera(q, sr, 0, D).length : 0, MIME[q.fmt]); C = CODIFICADOR({ fmt: q.fmt, bits: q.fmt === 'mp3' ? 16 : q.bits, sr, kbps: q.kbps, dither: q.bits === 32 && q.fmt !== 'mp3' ? 0 : dither }, x => f.pon(x)); };
  return {
    sr, a, b,
    async dar(L, R) { if (!C) await abre(); if (g !== 1) for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; } await C.dar(L, R); },
    async fin() { if (!C) await abre(); const r = await C.fin(); C = null; Object.assign(ficha, { nombre, carpeta, sr, muestras: r.n, recortes: r.recortes }); await f.cierra(cabecera(q, sr, r.n, D, r.cab, med ? await med() : null)); },
    cerrar() { if (C) C.cerrar(); }
  };
}
/* `largo`, lo que se espera que dure, si `b` no lo dice. */
function consumidorMedida(sr, g, a, b, ficha, largo) {
  let m = null, listo; const hecha = new Promise(r => { listo = r; });
  return {
    sr, a, b, hecha,
    async dar(L, R) { if (!m) m = MEDIDA.medidor(sr, b == null ? largo : b - a); if (g !== 1) for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; } await m.dar(L, R); },
    async fin() { ficha.med = m ? await m.fin() : null; m = null; listo(ficha.med); },
    cerrar() { if (m) m.cerrar(); listo(null); }
  };
}

/* ---- los nombres ---- */
const bits = b => b === 32 ? T('32 bits flotante') : b + ' bits';
const describe = (q, sr) => NOM[q.fmt] + ' ' + (q.fmt === 'mp3' ? q.kbps + ' kbps' : bits(q.bits) + ' ' + DK.khz(sr));
function nombres(q, p) {
  const n2 = i => String(i + 1).padStart(Math.max(2, String(p.tracks.length).length), '0'), ya = new Set();
  return p.tracks.map((t, i) => {
    const art = t.dusk.art || p.dusking.artista, base = safeName(q.nombre === 't' ? t.name : q.nombre === 'na' && art ? n2(i) + ' ' + art + ' - ' + t.name : n2(i) + ' ' + t.name) || n2(i);
    let s = base, k = 2; while (ya.has(s.toLowerCase())) s = base + ' (' + k++ + ')'; ya.add(s.toLowerCase());
    return s + EXT(q);
  });
}

/* ---- publicar ---- */
/* `op`, lo elegido; `dir`, dónde (null: a las descargas); `va(f, texto)`, por
   dónde va. Devuelve lo que ha salido, para el informe. Mientras tanto se puede
   seguir tocando el disco: aquí vale el de cuando se empezó, `p`. */
async function publicar(op, dir, va, cancelado) {
  /* Los plugins, como están ahora: lo último que se les tocó puede no haber llegado. */
  va(0, T('Publicando')); try { await plEstadosFrescos(1500); } catch (e) { globalThis.calla?.(e); }
  if (cancelado()) throw new Error('cancelado');
  const p = clon(P); DISCO.asienta(p); p.tracks.forEach(t => { t.mute = t.solo = false; });      // el mute y el solo de una superficie son para escuchar
  const N = p.tracks.length, sr = frecuencia(p), sitio = sitioDe(dir), F = p.tracks.map(() => ({})), Q = op.temas, X = op.disco, solos = Q.si && Q.como === 'solos';
  const sT = Q.si ? salida(Q, sr) : 0, sX = X.si ? salida(X, sr) : 0, sM = Q.si ? sT : sX || sr, portada = DK.portada(), dentro = await DK.portadaDentro(), ns = nombres(Q, p), nom0 = DK.nombre();
  const cT = T('Temas') + ' ' + describe(Q, sT), cX = T('Disco') + ' ' + describe(X, sX), vivos = [];
  const R = { sr, proyecto: p, nombre: nom0, objetivo: DK.objetivo(), portada, temas: F, disco: null, ganancia: p.tracks.map(() => 0), op, cuando: new Date(), dir, sitio };
  /* Cuántas pasadas y lo que pesa cada una en la barra. */
  const suelta = X.si || !solos, cruza = !solos && p.tracks.some((t, i) => i < N - 1 && clip(t).start + clip(t).len > clip(p.tracks[i + 1]).start + 1e-6), repasa = Q.si && Q.nivel !== 'igual' && cruza, durs = p.tracks.map(t => clip(t).len), suma = durs.reduce((a, b) => a + b, 0), fin = DISCO.fin(p), todo = (suelta ? fin : 0) + (repasa ? fin : 0) + (solos ? suma : 0) || 1; let hecho = 0;
  /* Un WAV y un AIFF dicen lo que ocupan en 32 bits. */
  const ocupa = (q, s, seg) => q.fmt === 'wav' || q.fmt === 'aiff' ? seg * s * 2 * q.bits / 8 : 0;
  if (Math.max(X.si ? ocupa(X, sX, fin + COLA) : 0, ...durs.map(d => Q.si ? ocupa(Q, sT, d + COLA) : 0)) > 4.29e9) throw new Error(T('un WAV o un AIFF no puede pasar de 4 GB. En FLAC, o a menos bits, cabe'));
  try {
    const pasa = (q, cons, dur, texto) => { vivos.push(...cons); const h0 = hecho; hecho += dur; return pasada(q, sr, cons, f => va((h0 + dur * f) / todo, texto), cancelado, op.parte); };
    if (Q.si && Q.nivel !== 'igual') {
      const o = R.objetivo; let ms;
      /* Con cruces, lo que lleva cada archivo no es el tema suelto (en el cruce
         suenan dos): se mide lo que va a salir. Sin ellos vale su medida. */
      if (repasa) { ms = p.tracks.map(() => ({})); await pasa(p, p.tracks.map((t, i) => consumidorMedida(sr, 1, Math.round(clip(t).start * sr), i < N - 1 ? Math.round(clip(p.tracks[i + 1]).start * sr) : null, ms[i], Math.round((clip(t).len + COLA) * sr))), fin, T('Midiendo el disco…')); ms = ms.map(m => m.med); }
      else {
        for (let i = 0; i < N; i++) { va(0, T('Midiendo «{x}»…').replace('{x}', p.tracks[i].name)); await MEDIDA.tema(p, p.tracks[i], null, () => !cancelado()); if (cancelado()) throw new Error('cancelado'); }
        ms = p.tracks.map(t => MEDIDA.de(p, t).r);
      }
      const d = MEDIDA.junta(ms.filter(Boolean)), da = m => m && m.i != null && isFinite(m.i) ? Math.min(o - m.i, m.tp == null || !isFinite(m.tp) ? 99 : PICO - m.tp) : 0;
      R.ganancia = ms.map(m => Q.nivel === 'tema' ? da(m) : da(d));
    }
    const g = R.ganancia.map(dbToGain);
    if (suelta) {
      const cons = [], alT = t => Math.round(t * sM);
      p.tracks.forEach((t, i) => {
        const c = clip(t), m = consumidorMedida(sM, Q.si && !solos ? g[i] : 1, alT(c.start), alT(Math.min(c.start + c.len, i < N - 1 ? clip(p.tracks[i + 1]).start : Infinity)), solos ? {} : F[i]);
        if (!solos) cons.push(m);
        if (Q.si && !solos) cons.push(consumidorArchivo(sitio, cT, ns[i], Q, sT, op.dither, g[i], Math.round(c.start * sT), i < N - 1 ? Math.round(clip(p.tracks[i + 1]).start * sT) : null, DK.datosPara(i, dentro, p), F[i], () => m.hecha));
      });
      if (X.si) {
        const nom = safeName(nom0), D = DK.datosPara(null, dentro, p), h = R.disco = { cue: nom + '.cue' };
        const S = { titulo: D.titulo, artista: D.artista, upc: D.upc, genero: D.genero, anio: D.anio, archivo: nom + EXT(X), tipo: X.fmt === 'aiff' ? 'AIFF' : 'WAVE',
          temas: p.tracks.map((t, i) => { const c = clip(t), a = i ? clip(p.tracks[i - 1]) : null, z = a ? a.start + a.len : 0; return { titulo: t.name, artista: t.dusk.art || D.artista, autor: t.dusk.aut, isrc: t.dusk.isrc, ini: c.start, pausa: z < c.start - 1e-6 ? z : null }; }) };
        h.hoja = DATOSAUDIO.cue(S); if (X.fmt === 'flac') D.cue = h.hoja.replace('\ufeff', '');
        const md = consumidorMedida(sX, 1, 0, null, h, Math.round(fin * sX)); cons.push(md, consumidorArchivo(sitio, cX, S.archivo, X, sX, op.dither, 1, 0, null, D, h, () => md.hecha));
      }
      R.dura = await pasa(p, cons, fin, T(X.si || Q.si ? 'Publicando el disco…' : 'Midiendo el disco…'));
      if (X.si) await sitio.dejar(cX, R.disco.cue, R.disco.hoja, 'application/x-cue');
    } else R.dura = fin;
    if (solos) for (let i = 0; i < N; i++) {
      const q = DISCO.solo(p, clon(p.tracks[i])), t = q.tracks[0]; t.dusk.pausa = 0; DISCO.colocar(q);
      const m = consumidorMedida(sT, g[i], 0, Math.round(clip(t).len * sT), F[i]);
      await pasa(q, [m, consumidorArchivo(sitio, cT, ns[i], Q, sT, op.dither, g[i], 0, null, DK.datosPara(i, dentro, p), F[i], () => m.hecha)], durs[i], T('Publicando «{x}»…').replace('{x}', t.name));
    }
    if (cancelado()) throw new Error('cancelado');
    if (portada && (Q.si || X.si)) await sitio.dejar('', p.dusking.portada.arch, new Uint8Array(await portada.arrayBuffer()), portada.type);
    R.carpetas = [Q.si && cT, X.si && cX].filter(Boolean);
    R.avisos = DK.avisosPublicar(op, R).concat(DK.avisosDe(p).map(x => ({ n: 2, x })));
    R.informe = DK.informe(R);
    if (op.informe.si) await sitio.dejar('', R.archivoInforme = T('Informe') + ' ' + safeName(nom0) + '.html', R.informe, 'text/html');
    R.sobran = await sitio.sobran();
    return R;
  } catch (e) { vivos.forEach(c => c.cerrar()); await sitio.abandonar(); throw e; }
}

/* ---- lo que conviene mirar ---- */
/* Antes de publicar, de los datos; con `R`, además, de lo que ha salido. Cada
   uno, { n: 1 (para saberlo) | 2 (para arreglarlo), x }. */
DK.avisosPublicar = (op, R) => {
  const l = [], p = R ? R.proyecto : P, D = p.dusking, ts = p.tracks, por = R ? R.portada : DK.portada(), di = (n, x, v) => l.push({ n, x: Object.keys(v || {}).reduce((s, k) => s.replace('{' + k + '}', v[k]), T(x)) });
  const lista = ns => ns.length > 3 ? ns.slice(0, 3).join(', ') + '… (' + ns.length + ')' : ns.join(', '), nom = i => '«' + ts[i].name + '»', cuales = f => ts.map((t, i) => f(t, i) ? nom(i) : null).filter(Boolean);
  const sr = R ? R.sr : frecuencia(p), cd = op.disco.si && op.disco.bits === 16 && salida(op.disco, sr) === 44100;
  if (!D.titulo) di(1, 'El disco no tiene título'); if (!D.artista && ts.some(t => !t.dusk.art)) di(1, 'El disco no tiene artista');
  const mal = cuales(t => t.dusk.isrc && !DATOSAUDIO.isrcBien(t.dusk.isrc)), sin = cuales(t => !t.dusk.isrc), v = ts.map(t => DATOSAUDIO.isrc(t.dusk.isrc)), dos = cuales((t, i) => v[i] && v.indexOf(v[i]) !== v.lastIndexOf(v[i]));
  if (mal.length) di(2, 'El ISRC no está bien escrito en {x}: no se escribe', { x: lista(mal) });
  if (dos.length) di(2, 'El mismo ISRC en {x}', { x: lista(dos) });
  if (sin.length) di(1, sin.length === ts.length ? 'Ningún tema tiene ISRC' : 'Sin ISRC: {x}', { x: lista(sin) });
  if (D.upc && !DATOSAUDIO.upcBien(D.upc)) di(2, 'El código de barras no cuadra: no se escribe en el CUE'); else if (!D.upc && op.disco.si) di(1, 'El disco no tiene código de barras');
  if (!D.portada) { if (op.temas.si) di(1, 'El disco no tiene portada'); } else if (!por) di(2, 'No se encuentra la imagen de la portada');
  else if (D.portada.w !== D.portada.h) di(1, 'La portada no es cuadrada'); else if (D.portada.w < 1400) di(1, 'La portada es pequeña: las plataformas piden 3000 × 3000, y 1400 × 1400 como poco');
  const con = cuales(t => /\.(mp3|m4a|mp4|ogg|oga|opus)$/i.test(t.dusk.arch || ''));
  if (con.length && (op.disco.si || op.temas.fmt !== 'mp3')) di(1, 'Vienen de un archivo comprimido, y lo que se perdió no vuelve: {x}', { x: lista(con) });
  const cam = cuales(t => DK.estadoDe(t) === 'cambio'); if (cam.length) di(2, 'El proyecto ha cambiado desde su última mezcla: {x}', { x: lista(cam) });
  if (cd) {
    const cortos = cuales((t, i) => (i < ts.length - 1 ? clip(ts[i + 1]).start : DISCO.fin(p)) - clip(t).start < 4), min = DISCO.fin(p) / 60;
    if (cortos.length) di(2, 'En un CD un tema no puede durar menos de cuatro segundos: {x}', { x: lista(cortos) });
    if (ts.length > 99) di(2, 'En un CD no caben más de 99 temas'); if (min > 79.95) di(2, 'No cabe en un CD: dura {x} y caben 80 minutos', { x: DK.reloj(DISCO.fin(p)) });
  }
  if (R) {
    const m = R.temas.map(f => f.med), al = (f, a) => R.temas.map((t, i) => f(t, m[i]) ? nom(i) + (a ? ' (' + a(m[i]) + ')' : '') : null).filter(Boolean), tp = x => DK.num(x.tp, 1) + ' dBTP';
    const pasa = al((t, x) => x && x.tp > 0, tp), cerca = al((t, x) => x && x.tp > PICO + 0.05 && x.tp <= 0, tp), rec = R.temas.concat(R.disco || []).reduce((s, f) => s + (f.recortes || 0), 0);
    if (rec) di(2, 'Hay {n} muestras que pasaban de 0 dBFS y se han recortado: baja el nivel o pon un limitador', { n: rec.toLocaleString(IDIOMA_LOC()) });
    if (pasa.length) di(2, 'El pico real pasa de 0 dBTP: {x}. Distorsiona al reproducirlo', { x: lista(pasa) });
    if (cerca.length) di(1, 'El pico real pasa de −1 dBTP: {x}. Al convertirlo a MP3 o AAC puede distorsionar', { x: lista(cerca) });
    const mudo = al((t, x) => !x || x.i == null || !isFinite(x.i)); if (mudo.length) di(2, 'No suena nada en {x}', { x: lista(mudo) });
  }
  return l.sort((a, b) => b.n - a.n);
};

/* ---- el diálogo ---- */
const gusto = () => { let g = null; try { g = JSON.parse(localStorage.getItem(GUSTO) || 'null'); } catch (e) { g = null; } const o = {}; Object.keys(FABRICA).forEach(k => { const f = FABRICA[k], v = g && g[k]; o[k] = typeof f === 'object' ? Object.assign({}, f, v || {}) : v == null ? f : v; }); return o; };
const apunta = () => { try { localStorage.setItem(GUSTO, JSON.stringify(OP)); } catch (e) { globalThis.calla?.(e); } };
const pinta = b => { const x = VA ? Math.floor(VA.f * 100) + ' %' : ''; b.textContent = VA ? T('Publicando') + ' ' + x : T('Publicar…'); b.classList.toggle('va', !!VA); if (VA) b.style.setProperty('--x', Math.floor(VA.f * 100) + '%'); b.disabled = !P.tracks.length && !VA; };

function dialogo() {
  if (VA) return enMarcha();
  if (!P.tracks.length) { toast(T('El disco está vacío: no hay nada que publicar')); return; }
  const mudos = P.tracks.filter(falta); OP = gusto();
  const sr = frecuencia(P), opc = (l, v) => l.map(([k, n]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${T(n)}</option>`).join('');
  const SR = [[0, T('La del disco') + ' (' + DK.khz(sr) + ')'], ...[44100, 48000, 88200, 96000, 176400, 192000].map(x => [x, DK.khz(x)])], BITS = [[16, '16 bits'], [24, '24 bits'], [32, '32 bits flotante']], o = DK.objetivo();
  const lin = (k, rot, l, v, tit) => `<label data-f="${k}"${tit ? ` title="${T(tit)}"` : ''}><span>${T(rot)}</span><select class="num" data-k="${k}">${opc(l, v)}</select></label>`;
  const m = modal(T('Publicar el disco'), `<div class="dkpub">
    <div class="dkpara"><span class="silk">${T('Para')}</span>${Object.keys(PARA).map(k => `<button type="button" class="pill" data-p="${k}" title="${T(PARA[k][1])}">${T(PARA[k][0])}</button>`).join('')}</div>
    <section data-s="temas"><label class="si"><input type="checkbox" data-c="temas"><b>${T('Temas sueltos')}</b><small>${T('Un archivo por tema, con sus datos dentro')}</small></label><div>
      ${lin('temas.fmt', 'Formato', [['wav', 'WAV'], ['aiff', 'AIFF'], ['flac', 'FLAC'], ['mp3', 'MP3']], OP.temas.fmt)}${lin('temas.bits', 'Resolución', BITS, OP.temas.bits)}${lin('temas.kbps', 'Calidad', EXP_KBPS.map(x => [x, x + ' kbps']), OP.temas.kbps)}${lin('temas.sr', 'Frecuencia', SR, OP.temas.sr)}
      ${lin('temas.como', 'Cortados', [['seguidos', 'Como en el disco'], ['solos', 'Cada uno por su cuenta']], OP.temas.como, 'Como en el disco: cada archivo lleva detrás su pausa y, puestos uno tras otro, suena el disco. Cada uno por su cuenta: sin pausas ni cruces, con sus propios fundidos')}
      ${lin('temas.nivel', 'Nivel', [['igual', 'Tal como está'], ['disco', T('El disco a {x} LUFS').replace('{x}', DK.num(o, o % 1 ? 1 : 0))], ['tema', T('Cada tema a {x} LUFS').replace('{x}', DK.num(o, o % 1 ? 1 : 0))]], OP.temas.nivel, 'Sube o baja lo que haga falta para llegar al objetivo del disco, sin que el pico real pase de −1 dBTP. No comprime ni limita')}
      ${lin('temas.nombre', 'Nombre', [['n', 'Número y título'], ['na', 'Número, artista y título'], ['t', 'Sólo el título']], OP.temas.nombre)}</div></section>
    <section data-s="disco"><label class="si"><input type="checkbox" data-c="disco"><b>${T('El disco en un archivo')}</b><small>${T('Con su CUE, que dice dónde empieza cada tema')}</small></label><div>
      ${lin('disco.fmt', 'Formato', [['wav', 'WAV'], ['flac', 'FLAC'], ['aiff', 'AIFF']], OP.disco.fmt)}${lin('disco.bits', 'Resolución', BITS, OP.disco.bits)}${lin('disco.sr', 'Frecuencia', SR, OP.disco.sr)}</div></section>
    <section data-s="informe"><label class="si"><input type="checkbox" data-c="informe"><b>${T('Informe')}</b><small>${T('Tiempos, códigos, sonoridad y pico real de cada tema, medidos en lo publicado')}</small></label></section>
    <div class="dkfin">${lin('dither', 'Dither', [[1, 'Plano'], [2, 'Moldeado'], [0, 'Sin dither']], OP.dither, 'El ruido, muy bajo, que evita la distorsión al reducir los bits. Moldeado: a 16 bits, lo lleva a donde menos se oye')}
      <div class="sitio"><span></span><button type="button" class="pill">${T('Otra carpeta…')}</button></div></div>
    <ul class="dkavisos"></ul></div>`, [['Datos del disco…', () => { DK.datosDialogo(); }], ['Cancelar', () => closeModal()], ['Publicar', () => lanza(), true, 'dkLanza']]);
  let otra = null;
  const leer = k => k.split('.').reduce((a, x) => a[x], OP), pon = (k, v) => { const c = k.split('.'), u = c.pop(); c.reduce((a, x) => a[x], OP)[u] = v; };
  const casa = k => { const q = PARA[k][2]; return Object.keys(q).every(a => typeof q[a] === 'object' ? (!q[a].si && !OP[a].si) || Object.keys(q[a]).every(b => OP[a][b] === q[a][b]) : OP[a] === q[a]); };
  const alDia = () => {
    m.querySelectorAll('select[data-k]').forEach(s => { const k = s.dataset.k; if (s.value !== String(leer(k))) s.value = String(leer(k)); });
    m.querySelectorAll('[data-c]').forEach(c => { c.checked = OP[c.dataset.c].si; c.closest('section').classList.toggle('no', !c.checked); });
    ['temas', 'disco'].forEach(a => {
      const mp3 = OP[a].fmt === 'mp3', ve = (k, si) => { const f = m.querySelector(`[data-f="${a}.${k}"]`); if (f) f.hidden = !si; };
      ve('bits', !mp3); ve('kbps', mp3); m.querySelectorAll(`[data-k="${a}.bits"] option`).forEach(x => { x.disabled = OP[a].fmt === 'flac' && x.value === '32'; });
      m.querySelectorAll(`[data-k="${a}.sr"] option`).forEach(x => { x.disabled = mp3 && +x.value > 48000 || +x.value > 0 && !(+x.value === sr || remDisenar(sr, +x.value)); });
    });
    m.querySelectorAll('[data-p]').forEach(b => { const si = casa(b.dataset.p); b.classList.toggle('on', si); b.setAttribute('aria-pressed', si ? 'true' : 'false'); });
    const s = m.querySelector('.sitio span'); s.innerHTML = T('En') + ' <b translate="no"></b>'; s.lastChild.textContent = otra ? otra.name : DK.dir ? DK.dir.name + ' ▸ ' + CARPETA : window.showDirectoryPicker ? T('la carpeta que elijas') : T('las descargas');
    s.nextElementSibling.hidden = !window.showDirectoryPicker;
    const u = m.querySelector('.dkavisos'), l = mudos.length ? [{ n: 3, x: T('Falta el audio de {x}. Sin él no se puede publicar').replace('{x}', mudos.map(t => '«' + t.name + '»').join(', ')) }] : DK.avisosPublicar(OP);
    u.innerHTML = ''; l.forEach(a => { const li = elx('li', a.n > 1 ? 'mal' : ''); li.textContent = a.x; u.append(li); }); u.hidden = !l.length;
    m.querySelector('#dkLanza').disabled = !!mudos.length || !(OP.temas.si || OP.disco.si || OP.informe.si);
  };
  m.querySelectorAll('select[data-k]').forEach(s => { s.onchange = () => {
    const k = s.dataset.k, v = s.value; pon(k, /^-?\d+$/.test(v) ? +v : v);
    ['temas', 'disco'].forEach(a => { if (OP[a].fmt === 'flac' && OP[a].bits === 32) OP[a].bits = 24; if (OP[a].fmt === 'mp3') while (OP[a].sr > 48000) OP[a].sr /= 2; });
    apunta(); alDia();
  }; });
  m.querySelectorAll('[data-c]').forEach(c => { c.onchange = () => { OP[c.dataset.c].si = c.checked; apunta(); alDia(); }; });
  m.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const q = PARA[b.dataset.p][2]; Object.keys(q).forEach(a => { if (typeof q[a] === 'object') Object.assign(OP[a], q[a]); else OP[a] = q[a]; }); apunta(); alDia(); }; });
  m.querySelector('.sitio button').onclick = async () => { try { otra = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dusking-publicar' }); } catch (e) { return; } alDia(); };
  const lanza = async () => {
    let dir = otra;
    if (!dir && DK.dir) try { let q = await DK.dir.queryPermission({ mode: 'readwrite' }); if (q !== 'granted') q = await DK.dir.requestPermission({ mode: 'readwrite' }); if (q === 'granted') dir = await DK.dir.getDirectoryHandle(CARPETA, { create: true }); } catch (e) { globalThis.calla?.(e); }
    if (!dir && window.showDirectoryPicker) try { dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dusking-publicar' }); } catch (e) { return; }
    arranca(dir);
  };
  alDia();
}
async function arranca(dir) {
  const op = clon(OP), yo = VA = { f: 0, x: T('Preparando…'), nulo: false, q: expQueda() }; enMarcha();
  try {
    const R = await publicar(op, dir, (f, x) => { yo.f = f; yo.x = x; if (yo.pinta) yo.pinta(); DK.pintarPublicar(); }, () => yo.nulo);
    ULTIMO = R; VA = null; DK.pintarPublicar();
    /* Con otro diálogo delante, se espera a que se cierre. */
    while ($('#veil').classList.contains('on') && !$('#modal .dkva')) await new Promise(r => setTimeout(r, 250));
    if (ULTIMO === R && !VA) acabado(R);
  } catch (e) {
    VA = null; if ($('#modal .dkva')) closeModal();
    if (yo.nulo) toast(T('Publicación cancelada: no se ha dejado ningún archivo a medias'), 5000); else { console.error('DUSKing · publicar:', e); toast(T('No se ha podido publicar: ') + (e.message || e), 9000); }
  } finally { DK.pintarPublicar(); }
}
function enMarcha() {
  const yo = VA, m = modal(T('Publicar el disco'), `<div class="dkva"><div class="note-box" aria-live="polite"></div><div class="via"><i></i></div><small>${T('Se puede cerrar esta ventana: sigue publicando, y el botón de arriba dice por dónde va.')}</small></div>`,
    [['Dejar de publicar', () => { yo.nulo = true; m.querySelector('.note-box').textContent = T('Cancelando…'); yo.pinta = null; }]]);
  yo.pinta = () => { const n = m.querySelector('.dkva .note-box'); if (!n) return; const x = yo.x + ' ' + Math.floor(yo.f * 100) + ' %' + yo.q(yo.f); if (n.textContent !== x) n.textContent = x; m.querySelector('.dkva i').style.transform = 'scaleX(' + yo.f + ')'; };
  yo.pinta();
}
/* Lo que ha salido, con lo que hay que mirar y el informe a mano. */
function acabado(R) {
  const n = R.sitio.escritos.filter(e => e.carpeta && !/\.cue$/.test(e.nombre)).length, donde = R.dir ? R.dir.name : T('las descargas');
  const m = modal(T(n ? 'Disco publicado' : 'Informe del disco'), `<div class="dkpub hecho"><div class="note-box"></div><ul class="dkavisos"></ul><div class="dksobra" hidden><span></span><button type="button" class="pill">${T('Quitarlos')}</button></div></div>`,
    [['Ver el informe', () => DK.verInforme(R)], ['Hecho', () => closeModal(), true]]);
  const d = MEDIDA.junta(R.temas.map(f => f.med)), caja = m.querySelector('.note-box');
  caja.textContent = (n ? T(n === 1 ? '1 archivo de audio en «{x}»' : '{n} archivos de audio en «{x}»').replace('{n}', n).replace('{x}', donde) + (R.carpetas.length ? ': ' + R.carpetas.join(' · ') : '') + '. ' : '')
    + (d && d.i != null ? T('El disco va a {a} LUFS, con el pico real en {b} dBTP.').replace('{a}', DK.num(d.i, 1)).replace('{b}', DK.num(d.tp, 1)) : '');
  const u = m.querySelector('.dkavisos'); R.avisos.forEach(a => { const li = elx('li', a.n > 1 ? 'mal' : ''); li.textContent = a.x; u.append(li); }); u.hidden = !R.avisos.length;
  if (R.sobran.length) {
    const s = m.querySelector('.dksobra'), l = R.sobran.map(x => x.nombre); s.hidden = false;
    s.firstChild.textContent = T('En esas carpetas quedan de otra vez: {x}').replace('{x}', l.slice(0, 4).join(', ') + (l.length > 4 ? '… (' + l.length + ')' : ''));
    s.lastChild.onclick = async () => { for (const x of R.sobran) try { await x.quitar(); } catch (e) { globalThis.calla?.(e); } R.sobran = []; s.hidden = true; toast(T(l.length === 1 ? '1 archivo quitado' : '{n} archivos quitados').replace('{n}', l.length)); };
  }
}
/* Cerrar la ventana a medias dejaría los archivos sin acabar. */
addEventListener('beforeunload', e => { if (VA) { e.preventDefault(); e.returnValue = ''; } });
let BOT = null;
Object.assign(DK, {
  publicarDialogo: dialogo, publicar, frecuenciaPublicar: () => frecuencia(P),
  botonPublicar() { BOT = elx('button', 'pill on dkpubli'); BOT.type = 'button'; BOT.title = T('Los temas sueltos, el disco con su CUE y el informe (⇧⌘E)'); BOT.onclick = dialogo; pinta(BOT); return BOT; },
  pintarPublicar() { if (BOT) pinta(BOT); },
  publicando: () => !!VA, ultimaPublicacion: () => ULTIMO
});
})(); // ── fin de los nombres propios
