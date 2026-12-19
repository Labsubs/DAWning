/* ============================================================================
   AAF · IMPORTAR UNA SESIÓN (19-dic-2026)
   Una sesión AAF de Pro Tools, Media Composer, Premiere, Resolve o Logic
   entra como proyecto: pistas de audio con sus clips, sus fundidos, los
   fundidos cruzados, la ganancia de clip, el volumen y el paneo de cada pista
   —fijos o con su automatización— y los marcadores. El audio puede venir
   dentro del archivo o aparte. Lord Labsubs: «que arrastrando sobre la
   ventana de arreglo ya pueda importar el proyecto AAF».
   El archivo lo lee aaf-formato.js; aquí se entiende (`aafInterpretar`), se
   escribe como DAWproject (`aafADawproject`) y entra por `dawprojectLeer`.
   ========================================================================== */
(() => { // ── nombres propios (19-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí (y lo que usan las pruebas, en `AAF`) ──
Object.assign(globalThis, { importarAAF });
/* ---- LEER UNA SESIÓN AAF ----
   De los objetos a lo que DAWning entiende: pistas de audio con sus clips,
   sus fundidos, su ganancia, su volumen y su paneo (fijos o automatizados), y
   los marcadores. Se lee lo que dice la especificación y lo que escriben de
   verdad Pro Tools, Media Composer, Premiere y Resolve; LibAAF
   (github.com/agfline/LibAAF) ha servido de mapa de esas rarezas.

   El camino de un clip: un SourceClip de la composición apunta a una ranura
   de un MasterMob, que apunta a la de un SourceMob de ARCHIVO —el que tiene un
   descriptor de audio—, que tiene el audio dentro (EssenceData, con su mismo
   MobID) o fuera (un Locator con la ruta). Cada salto suma su StartTime,
   contado en las unidades de su propia ranura. */

const AAF_ID = {
  sonido: ['01030202-0200-0000-060e-2b3404010101', '78e1ebe1-6cef-11d2-807d-006008143e6f'],
  timecode: ['01030201-0100-0000-060e-2b3404010101', '7f275e81-77e5-11d2-807f-006008143e6f'],
  ganancia: ['9d2ea894-0968-11d3-8a38-0050040ef7d2', '9d2ea895-0968-11d3-8a38-0050040ef7d2'],
  paneo: '9d2ea893-0968-11d3-8a38-0050040ef7d2',
  fundido: ['0c3bea41-fc05-11d2-8a29-0050040ef7d2', '0c3bea42-fc05-11d2-8a29-0050040ef7d2', '2311bd90-b5da-4285-aa3a-8552848779b3'],
  combinar: '6b46dd7a-132d-4856-ab21-8b751d8462ec',
  pNivel: ['e4962320-2267-11d3-8a4c-0050040ef7d2', 'e4962321-2267-11d3-8a4c-0050040ef7d2'],
  pPaneo: 'e4962322-2267-11d3-8a4c-0050040ef7d2'
};
const aafMobCero = s => !s || /^0+$/.test(s);
const aafRat = r => r && r.den ? r.num / r.den : 0;
/* El valor de un parámetro: un racional, un entero o un número suelto. */
const aafValor = v => v == null ? null : typeof v === 'number' ? v : v.num != null ? aafRat(v) : v.v != null ? aafValor(v.v) : null;

function aafInterpretar(leido) {
  const cont = leido.cabecera.p.Content;
  if (!cont) throw new Error('el AAF no lleva contenido');
  const mobs = new Map(), datos = new Map();
  for (const m of (cont.p.Mobs || [])) if (m.p.MobID) mobs.set(m.p.MobID, m);
  for (const e of (cont.p.EssenceData || [])) if (e.p.MobID) datos.set(e.p.MobID, e.p.Data);
  // el diccionario: lo que dicen las referencias débiles a definiciones
  const dic = new Map();
  const d = leido.cabecera.p.Dictionary;
  if (d) for (const k in d.p) (Array.isArray(d.p[k]) ? d.p[k] : []).forEach(x => { if (x && x.p && x.p.Identification) dic.set(x.p.Identification, x); });
  const defId = r => r && r.ref ? r.ref : null;     // la referencia ya es el AUID de la definición
  const dataDef = c => defId(c && c.p.DataDefinition);
  const esSonido = c => AAF_ID.sonido.includes(dataDef(c)) || /sound/i.test(((dic.get(dataDef(c)) || {}).p || {}).Name || '');
  const opId = og => defId(og.p.Operation);
  const opNombre = og => (((dic.get(opId(og)) || {}).p || {}).Name || '');

  const inf = new Map(), efectos = new Set();
  const apunta = (k, v) => inf.set(k, (inf.get(k) || 0) + (v == null ? 1 : v));

  /* ---- la composición de arriba ----
     La que se dice de nivel superior; si ninguna lo dice, la que ninguna
     otra usa; y si no, la primera. */
  const comps = [...mobs.values()].filter(m => m.c === 'CompositionMob');
  if (!comps.length) throw new Error('el AAF no lleva ninguna composición');
  const usadas = new Set();
  const marca = o => { if (Array.isArray(o)) o.forEach(marca); else if (o && o.p) { if (o.c === 'SourceClip' && o.p.SourceID) usadas.add(o.p.SourceID); for (const k in o.p) marca(o.p[k]); } };
  comps.forEach(c => marca(c.p.Slots));
  const top = comps.find(c => c.p.UsageCode === 'Usage_TopLevel') || comps.find(c => !usadas.has(c.p.MobID)) || comps[0];

  /* ---- del clip al archivo ----
     Devuelve { fuente, off } con la fuente de audio (un SourceMob de archivo
     y su ranura) y el segundo del archivo donde empieza el clip. */
  const esArchivo = m => m && m.c === 'SourceMob' && m.p.EssenceDescription && /PCMDescriptor|WAVEDescriptor|AIFCDescriptor|SoundDescriptor|MultipleDescriptor/.test(m.p.EssenceDescription.c);
  const ranura = (m, id) => (m.p.Slots || []).find(s => s.p.SlotID === id) || null;
  function resolver(mobId, slotId, seg, prof = 0) {
    const m = mobs.get(mobId);
    if (!m || prof > 12) return null;
    const r = ranura(m, slotId) || ((m.p.Slots || []).length === 1 ? m.p.Slots[0] : null);
    const tasa = r ? aafRat(r.p.EditRate) || 1 : 1;
    const s = seg - (r ? (+r.p.Origin || 0) / tasa : 0);
    if (esArchivo(m)) return { mob: m, slot: r, off: s };
    if (!r) return null;
    let g = r.p.Segment;
    while (g && g.c === 'Sequence') g = (g.p.Components || []).find(c => c.c === 'SourceClip' || c.c === 'EssenceGroup') || null;
    if (g && g.c === 'EssenceGroup') g = (g.p.Choices || [])[0] || null;
    if (!g || g.c !== 'SourceClip' || aafMobCero(g.p.SourceID)) return null;
    return resolver(g.p.SourceID, g.p.SourceMobSlotID, s + (+g.p.StartTime || 0) / tasa, prof + 1);
  }

  /* ---- las fuentes: un archivo por cada SourceMob de archivo ---- */
  const fuentes = new Map();               // MobID → {id, nombre, sr, ch, bits, frames, tipo, bytes | url}
  function fuenteDe(m) {
    if (fuentes.has(m.p.MobID)) return fuentes.get(m.p.MobID);
    const de = m.p.EssenceDescription, q = de.p;
    const sr = aafRat(q.AudioSamplingRate) || aafRat(q.SampleRate) || 48000;
    const f = { id: 'aaf' + fuentes.size, mob: m.p.MobID, nombre: '', sr, ch: +q.Channels || 1, bits: +q.QuantizationBits || 16,
      frames: +q.Length || 0, tasaLargo: aafRat(q.SampleRate) || sr, tipo: de.c, bytes: datos.get(m.p.MobID) || null, url: null };
    const loc = (q.Locator || []).find(l => l.p && l.p.URLString);
    if (loc) f.url = loc.p.URLString;
    // el nombre: el del MasterMob que la usa, que es el que ve el usuario
    for (const mm of mobs.values()) if (mm.c === 'MasterMob') {
      const s0 = (mm.p.Slots || []).map(s => s.p.Segment).find(g => g && g.c === 'SourceClip' && g.p.SourceID === m.p.MobID);
      if (s0) { f.nombre = mm.p.Name || ''; break; }
    }
    f.nombre = f.nombre || m.p.Name || (f.url ? decodeURIComponent(f.url.split('/').pop()) : 'audio');
    fuentes.set(m.p.MobID, f);
    return f;
  }

  /* ---- un parámetro: fijo o con puntos ----
     Los puntos van en fracción del largo de la operación; Pro Tools los
     escribe a veces pasados de 1, y se recortan. */
  function parametro(og, ids) {
    const p = (og.p.Parameters || []).find(x => ids.includes(x.p.Definition));
    if (!p) return null;
    if (p.c === 'ConstantValue') { const v = aafValor(p.p.Value); return v == null ? null : { fijo: v }; }
    if (p.c === 'VaryingValue') {
      const pts = (p.p.PointList || []).map(cp => ({ t: Math.min(1, Math.max(0, aafRat(cp.p.Time))), v: aafValor(cp.p.Value) })).filter(x => x.v != null);
      if (!pts.length) return null;
      if (pts.every(x => Math.abs(x.v - pts[0].v) < 1e-9)) return { fijo: pts[0].v };
      return { pts };
    }
    return null;
  }
  const dB = g => 20 * Math.log10(Math.max(1e-6, g));

  /* ---- las pistas ---- */
  const pistas = [], marcas = [];
  function pista(slot) {
    const tasa = aafRat(slot.p.EditRate) || 1;
    const t = { nombre: slot.p.SlotName || ('Audio ' + (pistas.length + 1)), clips: [], vol: 0, volPts: null, pan: 0, panPts: null, canales: 1 };
    const aSeg = eu => eu / tasa;
    /* Recorre un segmento que empieza en `t0` (segundos). `ctx` lleva la
       ganancia de clip que ponga un OperationGroup de dentro. Devuelve el
       largo en segundos. */
    function segmento(g, t0, ctx, deArriba) {
      if (!g) return 0;
      const largo = aSeg(+g.p.Length || 0);
      switch (g.c) {
        case 'Sequence': {
          const cs = g.p.Components || [];
          let pos = t0, previo = null, pendiente = 0;
          cs.forEach((c, i) => {
            if (c.c === 'Transition') {
              /* Un fundido: lo de delante y lo de detrás se pisan su largo.
                 Contra un hueco es un fundido de entrada o de salida; entre
                 dos clips, uno cruzado. */
              const l = aSeg(+c.p.Length || 0);
              pos -= l;
              if (previo && previo.clip) previo.clip.fout = Math.max(previo.clip.fout || 0, l);
              pendiente = l;
              if (!AAF_ID.fundido.includes(opId(c.p.OperationGroup || { p: {} }))) apunta('Transiciones que no son un fundido de audio');
              else if (previo && previo.clip && cs[i + 1] && cs[i + 1].c !== 'Filler') apunta('Fundidos cruzados');
              return;
            }
            const antes = t.clips.length;
            const l = segmento(c, pos, ctx, false);
            const nuevo = t.clips.length > antes ? t.clips[t.clips.length - 1] : null;
            if (pendiente && nuevo) nuevo.fin = Math.max(nuevo.fin || 0, pendiente);
            pendiente = 0;
            previo = { clip: nuevo };
            pos += l;
          });
          return largo || pos - t0;
        }
        case 'Filler': return largo;
        case 'SourceClip': {
          const id = g.p.SourceID;
          if (aafMobCero(id)) return largo;
          const m = mobs.get(id);
          if (m && m.c === 'CompositionMob') {
            /* Una composición dentro de otra (Media Composer): su ranura,
               desde StartTime, durante el largo del clip. */
            const r = ranura(m, g.p.SourceMobSlotID);
            if (r && esSonido(r.p.Segment || r)) {
              const sub = [];
              const guarda = t.clips; t.clips = sub;
              const rt = aafRat(r.p.EditRate) || tasa, ini = (+g.p.StartTime || 0) / tasa;
              segmento(r.p.Segment, t0 - ini, ctx, false);
              t.clips = guarda;
              sub.forEach(c => {
                const a = Math.max(c.t0, t0), z = Math.min(c.t0 + c.dur, t0 + largo);
                if (z - a < 1e-6) return;
                c.off += a - c.t0; c.dur = z - a; c.t0 = a; t.clips.push(c);
              });
              void rt;
            }
            return largo;
          }
          const r = resolver(id, g.p.SourceMobSlotID, (+g.p.StartTime || 0) / tasa);
          if (!r) { apunta('Clips sin el archivo de su audio'); return largo; }
          const f = fuenteDe(r.mob);
          const clip = { t0, dur: largo, off: Math.max(0, r.off), fuentes: [f], gain: 0, fin: 0, fout: 0, nombre: f.nombre };
          if (+g.p.FadeInLength > 0) clip.fin = aSeg(+g.p.FadeInLength);
          if (+g.p.FadeOutLength > 0) clip.fout = aSeg(+g.p.FadeOutLength);
          if (ctx.gain != null) clip.gain = ctx.gain;
          t.clips.push(clip);
          return largo;
        }
        case 'OperationGroup': {
          const op = opId(g), ins = g.p.InputSegments || [];
          if (op === AAF_ID.combinar) {
            /* Varios canales mono que suenan como un clip (estéreo, 5.1…). */
            const antes = t.clips.length;
            ins.forEach(x => segmento(x, t0, ctx, false));
            const nuevos = t.clips.splice(antes);
            if (nuevos.length) {
              const c = nuevos[0];
              c.fuentes = nuevos.map(x => x.fuentes[0]);
              c.dur = largo || c.dur;
              c.nombre = c.fuentes[0].nombre.replace(/\.(L|Left|1)$/i, '');
              t.clips.push(c);
              t.canales = Math.max(t.canales, nuevos.length);
            }
            return largo;
          }
          const gan = AAF_ID.ganancia.includes(op), pan = op === AAF_ID.paneo;
          if (gan || pan) {
            const v = parametro(g, gan ? AAF_ID.pNivel : [AAF_ID.pPaneo]);
            if (deArriba) {
              // de la pista: su volumen o su paneo, fijos o con su automatización
              if (v && gan) { if (v.fijo != null) t.vol += dB(v.fijo); else t.volPts = v.pts.map(x => ({ s: t0 + x.t * largo, v: x.v })); }
              if (v && pan) { if (v.fijo != null) t.pan = v.fijo * 2 - 1; else t.panPts = v.pts.map(x => ({ s: t0 + x.t * largo, v: x.v })); }
            } else if (v && gan) {
              // de los clips de dentro: su ganancia; una curva se queda en su valor del medio
              let g0 = v.fijo;
              if (g0 == null) { const vs = v.pts.map(x => x.v).sort((a, z) => a - z); g0 = vs[vs.length >> 1]; apunta('Curvas de ganancia de clip: se quedan en un valor fijo'); }
              ctx = Object.assign({}, ctx, { gain: (ctx.gain || 0) + dB(g0) });
            } else if (pan) apunta('Paneo de clip');
          } else if (!AAF_ID.fundido.includes(op)) {
            const n = opNombre(g);
            if (n && !/warp/i.test(n)) efectos.add(n);
          }
          let l = 0;
          if (ins.length) l = segmento(ins[0], t0, ctx, deArriba);
          return largo || l;
        }
        case 'Selector': return segmento(g.p.Selected, t0, ctx, deArriba) || largo;
        case 'EssenceGroup': return segmento((g.p.Choices || [])[0], t0, ctx, deArriba) || largo;
        case 'NestedScope': { const ss = g.p.Slots || []; return segmento(ss[ss.length - 1], t0, ctx, deArriba) || largo; }
        default: return largo;
      }
    }
    segmento(slot.p.Segment, 0, {}, true);
    return t;
  }
  for (const s of (top.p.Slots || [])) {
    const g = s.p.Segment;
    if (s.c === 'EventMobSlot' || (g && /Marker/.test(JSON.stringify((g.p.Components || []).map(c => c.c))))) {
      const tasa = aafRat(s.p.EditRate) || 1;
      const ev = g && g.c === 'Sequence' ? g.p.Components || [] : g ? [g] : [];
      ev.forEach(e => { if (/Marker|Event/.test(e.c) && e.p.Position != null) marcas.push({ s: e.p.Position / tasa, n: e.p.CommentMarkerUser || e.p.CommentMarkerUSer || e.p.Comment || '' }); });
      continue;
    }
    if (s.c !== 'TimelineMobSlot' || !g) continue;
    if (!esSonido(g)) { if (!AAF_ID.timecode.includes(dataDef(g))) apunta('Pistas que no son de audio'); continue; }
    pistas.push(pista(s));
  }
  if (efectos.size) inf.set('Efectos que no viajan', [...efectos].join(', '));
  return { nombre: top.p.Name || '', pistas, marcas, fuentes: [...fuentes.values()], informe: inf,
    programa: ((leido.cabecera.p.IdentificationList || []).slice(-1)[0] || { p: {} }).p };
}

/* ---- DE AAF A DAWPROJECT ----
   La sesión leída se escribe como un project.xml de DAWproject y entra por
   `dawprojectLeer`, que ya sabe de tiempos en segundos, fundidos, fundidos
   cruzados (clips que se pisan), ganancia de clip, volumen y paneo con su
   automatización y marcadores. Así hay un solo camino de entrada de
   proyectos ajenos, con su informe y su deshacer.

   AAF no tiene tempo: todo va en segundos, a 120 negras por minuto, y los
   clips van sin warp, a su velocidad. */

function aafX(nombre, at, hijos) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = x => typeof x === 'number' ? (Number.isInteger(x) ? String(x) : String(+x.toFixed(9))) : String(x);
  let s = '<' + nombre;
  for (const k in (at || {})) if (at[k] != null) s += ' ' + k + '="' + esc(n(at[k])) + '"';
  const h = (hijos || []).filter(Boolean);
  return h.length ? s + '>' + h.join('') + '</' + nombre + '>' : s + '/>';
}

/* Un WAV de enteros (o de coma flotante de 32) con las muestras tal cual. */
function aafWavCab(sr, ch, bits, bytes, flotante) {
  const b = new Uint8Array(44), v = new DataView(b.buffer), ba = ch * bits / 8;
  const t = (o, s) => { for (let i = 0; i < 4; i++) b[o + i] = s.charCodeAt(i); };
  t(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); t(8, 'WAVE'); t(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, flotante ? 3 : 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ba, true); v.setUint16(32, ba, true); v.setUint16(34, bits, true);
  t(36, 'data'); v.setUint32(40, bytes, true);
  return b;
}
/* Las muestras de un WAV o un AIFF sin comprimir: { sr, ch, bits, datos
   (intercalados, little-endian), flotante }. Null si no es PCM. */
function aafPcmDe(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), tag = o => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  if (u8.length < 12) return null;
  if (tag(0) === 'RIFF' && tag(8) === 'WAVE') {
    let fmt = null;
    for (let o = 12; o + 8 <= u8.length;) {
      const id = tag(o), n = v.getUint32(o + 4, true);
      if (id === 'fmt ') { const f = v.getUint16(o + 8, true); fmt = { f: f === 0xFFFE ? v.getUint16(o + 32, true) : f, ch: v.getUint16(o + 10, true), sr: v.getUint32(o + 12, true), bits: v.getUint16(o + 22, true) }; }
      if (id === 'data' && fmt && (fmt.f === 1 || fmt.f === 3)) return { sr: fmt.sr, ch: fmt.ch, bits: fmt.bits, flotante: fmt.f === 3, datos: u8.subarray(o + 8, Math.min(u8.length, o + 8 + n)) };
      o += 8 + n + (n & 1);
    }
    return null;
  }
  if (tag(0) === 'FORM' && (tag(8) === 'AIFF' || tag(8) === 'AIFC')) {
    let c = null;
    for (let o = 12; o + 8 <= u8.length;) {
      const id = tag(o), n = v.getUint32(o + 4, false);
      if (id === 'COMM') {
        const e = v.getUint16(o + 16, false) & 0x7fff, m = v.getUint32(o + 18, false);
        c = { ch: v.getUint16(o + 8, false), bits: v.getUint16(o + 14, false), sr: Math.round(m * Math.pow(2, e - 16383 - 31)), comp: tag(8) === 'AIFC' ? tag(o + 26) : 'NONE' };
      }
      if (id === 'SSND' && c && (c.comp === 'NONE' || c.comp === 'sowt')) {
        const off = v.getUint32(o + 8, false), d = u8.subarray(o + 16 + off, Math.min(u8.length, o + 8 + n));
        if (c.comp === 'sowt') return { sr: c.sr, ch: c.ch, bits: c.bits, datos: d };
        const bb = c.bits / 8, out = new Uint8Array(d.length - d.length % bb);
        for (let i = 0; i < out.length; i += bb) for (let k = 0; k < bb; k++) out[i + k] = d[i + bb - 1 - k];   // a little-endian
        return { sr: c.sr, ch: c.ch, bits: c.bits, datos: out };
      }
      o += 8 + n + (n & 1);
    }
  }
  return null;
}

/* `buscar(nombre)` da los bytes de un audio de fuera por el nombre de su
   archivo (lo soltado con la sesión), o null. */
async function aafADawproject(sesion, buscar) {
  const inf = new Map(sesion.informe);
  const apunta = (k, v) => inf.set(k, (inf.get(k) || 0) + (v == null ? 1 : v));
  const archivos = new Map(), nombres = new Set();
  const libre = base => {
    let n = base, k = 2;
    while (nombres.has(n.toLowerCase())) n = base.replace(/(\.[^.]+)$/, '_' + (k++) + '$1');
    nombres.add(n.toLowerCase());
    return n;
  };
  const limpio = s => String(s || 'audio').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'audio';
  /* Los bytes de una fuente: los de dentro del AAF o los del archivo de
     fuera. En PCM crudo se les pone la cabecera de WAV. */
  const bytesCache = new Map();
  async function pcmDe(f) {
    if (bytesCache.has(f)) return bytesCache.get(f);
    let r = null;
    if (f.bytes && f.bytes.length) {
      if (f.tipo === 'PCMDescriptor' || f.tipo === 'SoundDescriptor') r = { sr: Math.round(f.sr), ch: f.ch, bits: f.bits, datos: f.bytes };
      else r = aafPcmDe(f.bytes) || { crudo: f.bytes, ext: f.tipo === 'AIFCDescriptor' ? 'aif' : 'wav' };
    } else if (f.url) {
      const nom = decodeURIComponent(f.url.split(/[\/\\]/).pop());
      const b = buscar ? await buscar(nom) : null;
      if (b) r = aafPcmDe(b) || { crudo: b, ext: (nom.match(/\.([a-z0-9]+)$/i) || [, 'wav'])[1].toLowerCase() };
      else r = { falta: nom };
    }
    bytesCache.set(f, r);
    return r;
  }
  /* Un audio por cada combinación de fuentes (un canal, o varios que suenan
     juntos): { path, sr, ch, dur, externo }. */
  const audios = new Map();
  async function audioDe(fs0) {
    const fs = fs0.filter((f, i) => fs0.indexOf(f) === i);       // un audio mono por los dos canales es mono
    const clave = fs.map(f => f.id).join('+');
    if (audios.has(clave)) return audios.get(clave);
    let info = null;
    const ps = [];
    for (const f of fs.slice(0, 2)) ps.push(await pcmDe(f));
    if (fs.length > 2) apunta('Clips de más de dos canales: entran los dos primeros');
    const base = limpio(fs.length > 1 ? fs[0].nombre.replace(/[ ._-]*(L|Left|1|A1)$/i, '') : fs[0].nombre).replace(/\.(wav|aiff?|mxf)$/i, '');
    if (ps.length === 1 || ps.some(p => !p || p.falta || p.crudo)) {
      const p = ps[0];
      if (ps.length > 1 && !(p && p.falta)) apunta('Clips estéreo con un canal que no se pudo juntar: entra el primero');
      if (!p) info = null;
      else if (p.falta) info = { path: p.falta, externo: true, sr: fs[0].sr, ch: fs[0].ch, dur: fs[0].frames / (fs[0].tasaLargo || fs[0].sr) };
      else if (p.crudo) { info = { path: 'audio/' + libre(base + '.' + p.ext), sr: fs[0].sr, ch: fs[0].ch, dur: fs[0].frames / (fs[0].tasaLargo || fs[0].sr) }; archivos.set(info.path, p.crudo); }
      else {
        info = { path: 'audio/' + libre(base + '.wav'), sr: p.sr, ch: p.ch, dur: p.datos.length / (p.ch * p.bits / 8) / p.sr };
        archivos.set(info.path, aafJuntar([aafWavCab(p.sr, p.ch, p.bits, p.datos.length, p.flotante), p.datos]));
      }
    } else {
      /* Los canales, intercalados en un WAV: el más corto manda, y si no
         casan la frecuencia o los bits, entra el primero. */
      const [a, b] = ps;
      if (a.sr !== b.sr || a.bits !== b.bits || a.ch !== 1 || b.ch !== 1 || !!a.flotante !== !!b.flotante) {
        apunta('Clips estéreo con canales distintos: entra el primero');
        info = { path: 'audio/' + libre(base + '.wav'), sr: a.sr, ch: a.ch, dur: a.datos.length / (a.ch * a.bits / 8) / a.sr };
        archivos.set(info.path, aafJuntar([aafWavCab(a.sr, a.ch, a.bits, a.datos.length, a.flotante), a.datos]));
      } else {
        const bb = a.bits / 8, n = Math.min(a.datos.length, b.datos.length) / bb | 0, out = new Uint8Array(n * bb * 2);
        const A = a.datos, B = b.datos;
        for (let i = 0, o = 0, q = 0; i < n; i++, q += bb) {
          for (let k = 0; k < bb; k++) out[o++] = A[q + k];
          for (let k = 0; k < bb; k++) out[o++] = B[q + k];
        }
        info = { path: 'audio/' + libre(base + '.wav'), sr: a.sr, ch: 2, dur: n / a.sr };
        archivos.set(info.path, aafJuntar([aafWavCab(a.sr, 2, a.bits, out.length, a.flotante), out]));
      }
    }
    audios.set(clave, info);
    return info;
  }

  let nId = 0;
  const id = () => 'id' + (++nId);
  const idM = id(), idMc = id();
  const estructura = [aafX('Track', { id: idM, name: T('Máster') }, [aafX('Channel', { id: idMc, role: 'master', audioChannels: 2 }, [
    aafX('Mute', { id: id(), value: false }), aafX('Pan', { id: id(), unit: 'normalized', min: 0, max: 1, value: 0.5 }), aafX('Volume', { id: id(), unit: 'linear', min: 0, max: 2, value: 1 })])])];
  const lanes = [];
  let nClips = 0;
  for (const t of sesion.pistas) {
    const idT = id(), idC = id(), idV = id(), idP = id();
    estructura.push(aafX('Track', { id: idT, contentType: 'audio', name: t.nombre }, [aafX('Channel', { id: idC, role: 'regular', audioChannels: 2, destination: idMc }, [
      aafX('Mute', { id: id(), value: false }),
      aafX('Pan', { id: idP, unit: 'normalized', min: 0, max: 1, value: Math.max(0, Math.min(1, (t.pan + 1) / 2)) }),
      aafX('Volume', { id: idV, unit: 'linear', min: 0, max: 2, value: Math.pow(10, t.vol / 20) })])]));
    const clips = [];
    for (const c of t.clips) {
      if (!(c.dur > 1e-6)) continue;
      const a = await audioDe(c.fuentes);
      if (!a) { apunta('Clips sin el archivo de su audio'); continue; }
      nClips++;
      const fin = Math.min(c.fin || 0, c.dur), fout = Math.min(c.fout || 0, c.dur);
      const audio = aafX('Audio', { timeUnit: 'seconds', duration: a.dur || c.off + c.dur, channels: a.ch, sampleRate: Math.round(a.sr) }, [aafX('File', { path: a.path, external: a.externo ? true : null })]);
      const gan = Math.abs(c.gain || 0) > 1e-6 ? aafX('Points', { id: id(), unit: 'linear' }, [aafX('Target', { expression: 'gain' }), aafX('RealPoint', { time: 0, value: Math.pow(10, c.gain / 20), interpolation: 'hold' })]) : null;
      clips.push(aafX('Clip', { time: c.t0, duration: c.dur, name: c.nombre, contentTimeUnit: 'seconds', playStart: c.off, playStop: c.off + c.dur,
        fadeTimeUnit: fin > 0 || fout > 0 ? 'seconds' : null, fadeInTime: fin > 0 ? fin : null, fadeOutTime: fout > 0 ? fout : null },
      [gan ? aafX('Lanes', { id: id() }, [audio, gan]) : audio]));
    }
    const auto = [];
    if (t.volPts) auto.push(aafX('Points', { id: id(), unit: 'linear' }, [aafX('Target', { parameter: idV })].concat(t.volPts.map(p => aafX('RealPoint', { time: p.s, value: p.v, interpolation: 'linear' })))));
    if (t.panPts) auto.push(aafX('Points', { id: id(), unit: 'normalized' }, [aafX('Target', { parameter: idP })].concat(t.panPts.map(p => aafX('RealPoint', { time: p.s, value: Math.max(0, Math.min(1, p.v)), interpolation: 'linear' })))));
    lanes.push(aafX('Lanes', { id: id(), track: idT }, [clips.length ? aafX('Clips', { id: id() }, clips) : null].concat(auto)));
  }
  const marcas = sesion.marcas.slice().sort((a, z) => a.s - z.s);
  const prog = sesion.programa || {};
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + aafX('Project', { version: '1.0' }, [
    aafX('Application', { name: prog.ProductName || 'AAF', version: prog.ProductVersionString || '' }),
    aafX('Transport', null, [aafX('Tempo', { id: id(), name: 'Tempo', unit: 'bpm', min: 20, max: 999, value: 120 }), aafX('TimeSignature', { id: id(), numerator: 4, denominator: 4 })]),
    aafX('Structure', null, estructura),
    aafX('Arrangement', { id: id() }, [aafX('Lanes', { id: id(), timeUnit: 'seconds' }, lanes),
      marcas.length ? aafX('Markers', { id: id(), timeUnit: 'seconds' }, marcas.map(m => aafX('Marker', { time: m.s, name: m.n }))) : null])]);
  if (marcas.length) apunta('Marcadores', marcas.length);
  return { xml, archivos, informe: [...inf], clips: nClips };
}

/* ---- ABRIR UNA SESIÓN ----
   Archivo ▸ Importar AAF…, o el .aaf soltado en el arreglo. Se abre como
   proyecto, en lugar del que hay, por el camino del DAWproject (`loadEnvelope`
   revisa antes de tocar nada y deja deshacer). Los audios de fuera —una
   sesión exportada con los audios aparte— se buscan por su nombre entre lo
   que llega con el .aaf: lo elegido o soltado con él, o la carpeta soltada
   que lo lleva dentro. Los que no aparecen quedan como audios que faltan y se
   recuperan con Revincular audios que faltan… */
const AAF_AUDIO = /\.(wav|wave|bwf|aif|aiff|aifc)$/i;
const aafLeer = AAF.leer, aafJuntar = AAF.juntar;

async function aafAbrir(ab, nombre, extras) {
  const ses = aafInterpretar(aafLeer(new Uint8Array(ab)));
  if (!ses.pistas.length) throw new Error('el AAF no lleva pistas de audio');
  const porNombre = new Map();
  (extras || []).forEach(f => { if (f && f.name && AAF_AUDIO.test(f.name) && !porNombre.has(f.name.toLowerCase())) porNombre.set(f.name.toLowerCase(), f); });
  const buscar = async n => {
    const f = porNombre.get(String(n).toLowerCase());
    if (!f) return null;
    const x = f.getFile ? await f.getFile() : f;
    return new Uint8Array(await x.arrayBuffer());
  };
  const r = await aafADawproject(ses, buscar);
  const d = dawprojectLeer(r.xml, r.archivos, String(nombre || ses.nombre || 'AAF').replace(/\.aaf$/i, ''));
  const faltan = await loadEnvelope({ dawning: DAWNING_FORMATO, project: d.proj, assets: d.assets }, async ruta => r.archivos.get(ruta) || null);
  PROJDIR = null; PROJH = null; PROJPACK = null;
  const prog = ses.programa || {};
  return { faltan, informe: r.informe.concat(d.informe || []), programa: [prog.ProductName, prog.ProductVersionString].filter(Boolean).join(' ') };
}

async function importarAAF(dado, extras) {
  let file = dado instanceof Blob ? dado : null, otros = Array.isArray(extras) ? extras : [];
  if (!file) {
    let lista = [];
    try {
      if (window.showOpenFilePicker) {
        const hs = await window.showOpenFilePicker({ multiple: true, types: [{ description: T('Sesión AAF y sus audios'),
          accept: { 'application/octet-stream': ['.aaf'], 'audio/wav': ['.wav', '.bwf'], 'audio/aiff': ['.aif', '.aiff', '.aifc'] } }] });
        lista = await Promise.all(hs.map(h => h.getFile()));
      } else {
        const i = el('input'); i.type = 'file'; i.multiple = true; i.accept = '.aaf,.wav,.bwf,.aif,.aiff,.aifc';
        lista = await new Promise(r => { i.onchange = () => r([...i.files]); i.click(); });
      }
    } catch (e) { return; }
    file = lista.find(f => /\.aaf$/i.test(f.name)) || null;
    otros = lista;
    if (!file) { if (lista.length) toast('Elige el archivo .aaf (y, si van aparte, sus audios con él)', 6000); return; }
  }
  otros = otros.filter(f => f !== file);
  toast(T('Leyendo') + ' ' + file.name + '…');
  let r;
  try { r = await aafAbrir(await file.arrayBuffer(), file.name, otros); }
  catch (e) { toast(T('No se pudo abrir: ') + T((e && e.message) || String(e)), 8000); return; }
  const limpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lineas = r.informe.map(([k, v]) => `<li>${T(k)}: <span translate="no">${limpio(v)}</span></li>`);
  if (r.faltan.length) lineas.push(`<li>${T('Audios que faltan')}: <span translate="no">${limpio(r.faltan.join(', '))}</span><div class="hint">${T('Suéltalos en el arreglo con el .aaf, o búscalos con Archivo ▸ Revincular audios que faltan…')}</div></li>`);
  (P._avisos || []).forEach(a => lineas.push('<li>' + a + '</li>')); P._avisos = null;
  modal('Importado de AAF', `<div class="iomsg" style="margin:0">
    <b translate="no">${limpio(P.name)}</b> · ${P.tracks.length} ${T(P.tracks.length === 1 ? 'pista' : 'pistas')}${r.programa ? ` · ${T('escrito por')} <span translate="no">${limpio(r.programa)}</span>` : ''}
    ${lineas.length ? `<ul style="margin:9px 0 0 18px">${lineas.join('')}</ul>` : ''}</div>`, [['Entendido', closeModal, true]]);
}

/* ---- SOLTAR UNA CARPETA ----
   Una sesión exportada con los audios aparte es un .aaf y una carpeta de
   audios al lado. Soltada la carpeta que lo lleva todo, se busca dentro el
   .aaf —el menos hondo— y los audios, hasta cuatro niveles. Hace falta el
   asa de lo soltado (`getAsFileSystemHandle`, Chrome y Edge); devuelve si
   había una sesión. */
async function aafCarpeta(soltados) {
  for (const x of soltados.filter(x => x.tipo === 'carpeta')) {
    const h = await x.h;
    if (!h || h.kind !== 'directory') continue;
    let aaf = null, hondo = 99, n = 0;
    const audios = [];
    const anda = async (d, prof) => {
      for await (const [nom, e] of d.entries()) {
        if (++n > 5000) return;
        if (e.kind === 'directory') { if (prof < 4) await anda(e, prof + 1); }
        else if (/\.aaf$/i.test(nom)) { if (prof < hondo) { aaf = e; hondo = prof; } }
        else if (AAF_AUDIO.test(nom)) audios.push(e);
      }
    };
    try { await anda(h, 0); } catch (e) { globalThis.calla?.(e) }
    if (!aaf) continue;
    importarAAF(await aaf.getFile(), audios);
    return true;
  }
  return false;
}

Object.assign(AAF, { interpretar: aafInterpretar, aDawproject: aafADawproject, abrir: aafAbrir, carpeta: aafCarpeta });
})(); // ── fin de los nombres propios
