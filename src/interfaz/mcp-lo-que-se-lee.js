/* ---------------------------------------------------------------------------
   Lo que se lee: textos compactos, que gastan pocos tokens
   --------------------------------------------------------------------------- */
const mcpDb = v => (v <= MTR_BOT ? '−∞' : (v > 0 ? '+' : '') + (+v).toFixed(1)) + ' dB';
function mcpCadenaTxt(c) {
  const r = [];
  if ((c.midiChain || []).length) r.push('midi: ' + c.midiChain.map(mcpNomDev).join(', '));
  if (c.inst) r.push('instrumento: ' + mcpDevTxt(c.inst));          // una Cadena, con lo de dentro
  if ((c.chain || []).length) r.push('efectos: ' + c.chain.map(mcpDevTxt).join(', '));
  return r.join(' · ');
}
const MCP_TIPOS = { audio: 'audio', midi: 'MIDI', group: 'grupo', return: 'retorno' };
/* VCA y grupos de mezcla en el MCP: nombrarlos y contarlos en texto. */
function mcpVca(ref) {
  const L = P.vcas || [];
  if (!L.length) mcpFallo('no_existe', 'El proyecto no tiene VCA.', 'Crea uno con la orden vca, accion:crear.');
  if (ref == null || ref === '') { if (L.length === 1) return L[0]; mcpFallo('ambiguo', 'Hay ' + L.length + ' VCA: di cuál.', L.map(v => v.name + ' (' + v.id + ')').join(', ')); }
  const q = mcpPlano(ref);
  const v = L.find(x => x.id === ref) || L.find(x => mcpPlano(x.name) === q) || (/^\d+$/.test(String(ref)) ? L[+ref - 1] : null);
  if (v) return v;
  const p = L.filter(x => mcpPlano(x.name).includes(q));
  if (p.length === 1) return p[0];
  mcpFallo(p.length ? 'ambiguo' : 'no_existe', (p.length ? 'Hay varios VCA que encajan con «' : 'No hay ningún VCA «') + ref + '».', 'Los VCA: ' + L.map(x => x.name).join(', '));
}
function mcpLineaVca(v) {
  const ms = vcaMiembros(v);
  return 'VCA «' + v.name + '» (' + v.id + ') · vol ' + mcpDb(v.vol || 0) + (v.mute ? ' · MUDO' : '') + (v.solo ? ' · SOLO' : '')
    + (v.auto && v.auto.vol && v.auto.vol.length ? ' · automatizado' : '')
    + ' · ' + (ms.length ? 'sigue a ' + ms.map(t => t.name).join(', ') : 'sin canales');
}
function mcpEnlace(ref) {
  const L = P.enlaces || [];
  if (!L.length) mcpFallo('no_existe', 'El proyecto no tiene grupos de mezcla.', 'Crea uno con la orden grupo_mezcla, accion:crear.');
  if (ref == null || ref === '') { if (L.length === 1) return L[0]; mcpFallo('ambiguo', 'Hay ' + L.length + ' grupos de mezcla: di cuál.', L.map(mcpLineaEnlace).join('; ')); }
  const q = mcpPlano(ref);
  const g = L.find(x => x.id === ref) || L.find(x => mcpPlano(x.name) === q) || L.find(x => enlaceLetra(x) === q) || L.find(x => mcpPlano(x.name).includes(q));
  if (g) return g;
  mcpFallo('no_existe', 'No hay ningún grupo de mezcla «' + ref + '».', 'Los grupos: ' + L.map(x => x.name).join(', '));
}
function mcpLineaEnlace(g) {
  return 'Grupo de mezcla ' + enlaceLetra(g) + ' «' + g.name + '» (' + g.id + ')' + (g.on ? '' : ' · SUSPENDIDO')
    + ' · enlaza ' + (ENLACE_QUE.filter(k => g.que[k]).join(', ') || 'nada')
    + ' · ' + enlacePistas(g).map(t => t.name).join(', ');
}
function mcpLineaPista(t, i) {
  if (esVca(t)) return mcpLineaVca(t);
  const dest = t.out != null ? 'salida ' + (t.out * 2 + 1) + '/' + (t.out * 2 + 2)
    : t.dest ? '→ ' + ((P.tracks.find(x => x.id === t.dest) || {}).name || '?') : '→ máster';
  return (i != null ? (i + 1) + ' · ' : '') + mcpNomCanal(t) + ' · ' + (t.daux ? 'Drum Aux' : MCP_TIPOS[t.type] || t.type)
    + (mcpCadenaTxt(t) ? ' · ' + mcpCadenaTxt(t) : '')
    + (t.clips && t.type !== 'return' ? ' · ' + t.clips.length + ' clip(s)' : '')
    + ' · vol ' + mcpDb(t.vol) + ' · pan ' + (+t.pan || 0).toFixed(2)
    + (t.mute ? ' · MUDA' : '') + (t.solo ? ' · SOLO' : '') + (t.arm ? ' · ARMADA' : '')
    + (t.type !== 'return' ? ' · ' + dest : '');
}
function mcpEstado() {
  const b = E.playing ? E.position() : (E.startBeat || 0);
  const tp = P.tempo || [], cs = P.compases || [];
  const g = P.groove || {};
  const lin = [];
  lin.push('Proyecto «' + P.name + '» · versión ' + MCP_VER);
  lin.push('Tempo ' + (+tempoVigente(b)).toFixed(2) + ' BPM' + (E && E.lzTempoVivo && E.lzTempoVivo() != null ? ' (de una escena del Lanzador)' : '') + (tp.length > 1 ? ' (mapa: ' + tp.map(q => fmtPos(q.b) + '=' + q.bpm + (q.curva ? ' rampa' : '')).join(', ') + ')' : '')
    + ' · compás ' + cs.map(q => q.n + '/' + q.d + (q.b ? ' en ' + fmtPos(q.b) : '')).join(', ')
    + ' · escala ' + NOTE_NAMES[P.key.root] + ' ' + P.key.scale
    + ' · groove ' + ((GROOVES[g.m] || {}).n || 'Recto') + (g.m && g.m !== 'off' ? ' ' + g.amt + '% en 1/' + g.fig : ''));
  lin.push('Bucle ' + (P.loop.on ? 'puesto' : 'quitado') + ' ' + fmtPos(P.loop.a) + '–' + fmtPos(P.loop.b)
    + ' · transporte ' + (E.playing ? 'sonando' : 'parado') + (V.rec ? ' y GRABANDO' : '') + ' en ' + mcpVerPos(b)
    + ' · vista ' + ({ arr: 'Arreglo', ses: 'Lanzador', mix: 'Mezclador' }[V.view] || V.view)
    + ' · ' + ctx.sampleRate + ' Hz');
  if ((P.marcas || []).length) lin.push('Marcadores: ' + P.marcas.slice().sort((x, y) => x.b - y.b).map(m => fmtPos(m.b) + ' «' + (m.n || '') + '»').join(', '));
  lin.push('', 'Pistas:');
  if (!P.tracks.length) lin.push('  (ninguna)');
  P.tracks.forEach((t, i) => lin.push('  ' + mcpLineaPista(t, i)));
  lin.push('Retornos:');
  P.returns.forEach((r, i) => lin.push('  ' + String.fromCharCode(65 + i) + ' · ' + mcpLineaPista(r)));
  if ((P.vcas || []).length) { lin.push('VCA:'); P.vcas.forEach(v => lin.push('  ' + mcpLineaVca(v))); }
  if ((P.enlaces || []).length) { lin.push('Grupos de mezcla:'); P.enlaces.forEach(g => lin.push('  ' + mcpLineaEnlace(g))); }
  lin.push('Máster: vol ' + mcpDb(P.master.vol || 0) + (mcpCadenaTxt(P.master) ? ' · ' + mcpCadenaTxt(P.master) : ''));
  { const nl = P.tracks.reduce((n, t) => n + (t.slots || []).filter(Boolean).length, 0);
    if (nl) lin.push('Lanzador: ' + nl + ' clip(s) en ' + ((P.lanz && P.lanz.escenas.length) || 0) + ' escenas (orden lanzador).'); }
  const cc = curChannel(), sc = selClip();
  lin.push('', 'Seleccionado: ' + (cc ? (cc.kind === 'mst' ? 'el máster' : mcpNomCanal(cc.t)) : 'nada')
    + (sc ? ' · clip «' + sc.c.name + '» (' + sc.c.id + ')' : ''));
  return {
    txt: lin.join('\n'),
    version: MCP_VER, nombre: P.name, tempo: tp, compases: cs, escala: P.key, groove: g, bucle: P.loop,
    sonando: E.playing, posicion: b, vista: V.view,
    pistas: P.tracks.map(t => ({ id: t.id, nombre: t.name, tipo: t.type, instrumento: t.inst ? mcpDevJson(t.inst) : null,
      midi: (t.midiChain || []).map(d => ({ id: d.id, tipo: d.type })), efectos: (t.chain || []).map(d => mcpDevJson(d, true)),
      clips: t.clips.length, vol: t.vol, pan: t.pan, mute: !!t.mute, solo: !!t.solo, destino: t.dest || null })),
    retornos: P.returns.map(r => ({ id: r.id, nombre: r.name, efectos: r.chain.map(d => mcpDevJson(d)) })),
    master: { vol: P.master.vol || 0, efectos: P.master.chain.map(d => ({ id: d.id, tipo: d.type })) },
    vcas: (P.vcas || []).map(v => ({ id: v.id, nombre: v.name, vol: v.vol, mute: !!v.mute, solo: !!v.solo, canales: vcaMiembros(v).map(t => t.id) })),
    grupos_mezcla: (P.enlaces || []).map(g => ({ id: g.id, letra: enlaceLetra(g), nombre: g.name, activo: g.on, enlaza: ENLACE_QUE.filter(k => g.que[k]), pistas: g.miembros.slice() })),
    seleccion: { canal: cc ? (cc.kind === 'mst' ? 'mst' : cc.t.id) : null, clip: sc ? sc.c.id : null }
  };
}
function mcpClipTxt(c, t) {
  return '  ' + c.id + ' «' + c.name + '» · ' + fmtPos(c.start) + ' (' + (+c.start.toFixed(4)) + ') · ' + (+c.len.toFixed(4)) + ' pulsos'
    + (c.loop ? ' · bucle ' + (+(c.loopA || 0).toFixed(3)) + '+' + (+c.loopLen.toFixed(3)) : '')
    + (bucIni(c) > 1e-9 ? ' · suena desde ' + (+bucIni(c).toFixed(3)) : '')
    + (c.notes ? ' · ' + c.notes.length + ' notas' : '') + (c.bufId ? ' · audio «' + (BUFNAMES.get(c.bufId) || c.bufId) + '»' + (c.warp ? ' · flux' : '') : '')
    + (c.mute ? ' · MUDO' : '');
}

/* La guía, en texto: el HTML de un artículo sin etiquetas. */
function mcpTexto(html) {
  return String(html || '')
    .replace(/<h3>/g, '\n## ').replace(/<\/h3>/g, '\n')
    .replace(/<li>/g, '\n- ').replace(/<(p|div)[^>]*>/g, '\n').replace(/<br\s*\/?>/g, '\n')
    .replace(/<kbd>(.*?)<\/kbd>/g, '[$1]').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
function mcpArticulos(lg) {
  const l = [], tabla = lg === true || lg === 'en' ? GUIA_EN : lg === 'ca' ? GUIA_CA : null;
  GUIA.forEach(s => (s.arts || []).forEach(a => {
    const x = tabla && tabla[a.id] ? Object.assign({}, a, tabla[a.id]) : a;
    l.push({ id: a.id, sec: s.t, t: x.t, busca: x.busca || '', h: x.h });
  }));
  return l;
}
const mcpH = a => typeof a.h === 'function' ? a.h() : a.h;
function mcpResumenArt(id) {
  const a = mcpArticulos(false).find(x => x.id === id); if (!a) return '';
  const p = mcpTexto((String(mcpH(a)).match(/<p>([\s\S]*?)<\/p>/) || [])[1] || '');
  const f = p.split(/(?<=\.)\s/)[0];
  return f.length > 200 ? f.slice(0, 197) + '…' : f;
}

/* ---------------------------------------------------------------------------
   FASE 2 (10-oct-2026): los ayudantes de las órdenes nuevas
   --------------------------------------------------------------------------- */
/* Las funciones de la casa que ya apilan su propio deshacer —rangoBorrar,
   lzInsertarEscena, autoBorrar, presetAplicar…— se llaman desde una orden, que
   ya ha hecho su foto: sin esto serían dos pasos de deshacer para un gesto, y
   el segundo ⌘Z no haría nada visible. Se usa la función de verdad, no una
   copia sin `H.push`: la regla es que ninguna orden abra camino nuevo. */
function mcpSinPila(fn) {
  const p = H.push; H.push = () => { };
  try { return fn(); } finally { H.push = p; }
}
/* Lo que una función de la casa le dice al usuario por `toast` —«escribe
   primero qué loop quieres», «el tempo está poco claro»— es también lo que
   el agente necesita saber: se recoge mientras corre, sin dejar de enseñarlo. */
async function mcpRecogeAvisos(fn) {
  const orig = toast, l = [];
  toast = function (m) { l.push(String(m)); return orig.apply(this, arguments); };
  try { const r = await fn(); return { r, avisos: l }; } finally { toast = orig; }
}
/* El asa viva de un dispositivo de un canal, para escribirle un parámetro sin
   reconstruir el grafo. `false` si no la hay (y entonces se reconstruye). */
function mcpVivo(c, dev, k, v) {
  if (c.inst === dev) { const h = E.nodes.get(c.id); if (h && h.inst && h.inst.set) { try { h.inst.set(k, v); } catch (e) { globalThis.calla?.(e) } return true; } return false; }
  const lista = c === P.master ? E.masterDevs : asasCanal(E.nodes.get(c.id));   // también lo de dentro de una Cadena de instrumentos
  const b = asaDe(lista, dev);
  if (b && b.set) { try { b.set(k, v); } catch (e) { globalThis.calla?.(e) } return true; }
  return false;
}
/* Los clips y las pistas que hay ahora, para saber después qué ha salido de
   un generador o de una toma sin que cada uno tenga que contarlo. */
function mcpFotoClips() {
  const clips = new Set();
  P.tracks.forEach(t => { t.clips.forEach(c => clips.add(c.id)); (t.slots || []).forEach(c => { if (c) clips.add(c.id); }); });
  return { clips, pistas: new Set(P.tracks.map(t => t.id)) };
}
function mcpNuevos(f) {
  const clips = [], pistas = [];
  P.tracks.forEach(t => {
    if (!f.pistas.has(t.id)) pistas.push(t);
    t.clips.forEach(c => { if (!f.clips.has(c.id)) clips.push({ t, c }); });
    (t.slots || []).forEach((c, s) => { if (c && !f.clips.has(c.id)) clips.push({ t, c, slot: s }); });
  });
  return { clips, pistas };
}
const mcpClipDonde = x => mcpNomCanal(x.t) + (x.slot != null ? ' · Lanzador, escena ' + ((P.lanz && P.lanz.escenas[x.slot] || {}).name || x.slot + 1) : ' · ' + fmtPos(x.c.start));
/* Un mando que existe en el panel pero no se automatiza —los de los
   generadores: Sensibilidad de Ripper, Acordes de HarmoClip…—. Es un mando
   (tiene recorrido o lista) y no un texto: los textos —la descripción de
   Loop Kreaitor, el destino de una ruta— tienen su orden. */
const mcpAjustable = p => autoAutomatizable(p)
  || (!!p && !!p.k && p.noauto && !p.hidden && typeof p.d !== 'string' && !(p.d && typeof p.d === 'object') && (typeof p.max === 'number' || !!p.sw || !!p.opts));

/* ---- el Lanzador ---- */
function mcpLanz() {
  if (!P.lanz) P.lanz = lzNuevo();
  P.tracks.forEach(lzAsegurar);
  return P.lanz;
}
function mcpEscena(n, crear) {
  const L = mcpLanz();
  if (n == null) mcpFallo('fuera_de_rango', 'Falta la escena: un número desde 1.');
  const i = Math.round(+n) - 1;
  if (!(i >= 0) || (i >= L.escenas.length && !crear)) mcpFallo('no_existe', 'No hay escena ' + n + ': el Lanzador tiene ' + L.escenas.length + '.', 'Se crean con la orden escenas.');
  return i;
}
const mcpNomEscena = i => 'escena ' + (i + 1) + ((P.lanz.escenas[i] || {}).name && P.lanz.escenas[i].name !== String(i + 1) ? ' «' + P.lanz.escenas[i].name + '»' : '');

/* ---- audio ---- */
/* Los archivos los lee el servidor —la página no puede abrir uno que no se
   haya elegido en un diálogo— y llegan detrás de la orden, en tramas
   binarias. Aquí se decodifican, ANTES de la foto: tarda, y mientras tanto el
   usuario puede seguir trabajando. */
async function mcpDecodificar(bins, ruta) {
  const b = (bins || []).find(x => x.arg === 'ruta') || (bins || [])[0];
  if (!b || !b.datos) mcpFallo('no_permitido', 'El archivo «' + ruta + '» no ha llegado a DAWning.', 'Lo lee el servidor: hace falta mcp/servidor.mjs 1.1 o posterior. En un lote no se puede leer un archivo: la orden va suelta.');
  const nombre = b.nombre || String(ruta).split(/[\\/]/).pop();
  /* El mismo archivo —la misma ruta real, el mismo tamaño y la misma fecha—
     traído otra vez es el mismo audio: no se decodifica ni se registra dos
     veces, como `bufDeArchivo` con lo que se suelta. */
  const clave = (b.ruta || ruta) + '|' + b.n + '|' + (b.mt || 0), ya = MCP_ARCH.get(clave);
  if (ya && BUFFERS.has(ya)) return { id: ya, buf: BUFFERS.get(ya), nombre: BUFNAMES.get(ya) || nombre, clave };
  let buf;
  try { buf = await decodificarAudio(b.datos, nombre); }
  catch (e) { mcpFallo('fuera_de_rango', '«' + nombre + '» no se puede leer como audio: ' + (e.message || e) + '.', 'Valen WAV, AIFF, FLAC, MP3, OGG y M4A.'); }
  return { buf, nombre, bytes: new Uint8Array(b.datos), clave };
}
const MCP_ARCH = new Map();   // ruta|tamaño|fecha → id del audio ya traído
/* Un audio que ya está en el navegador de DAWning, por su id o su nombre. */
function mcpAudio(ref) {
  const ids = [...BUFNAMES.keys()].filter(i => BUFFERS.has(i) && !rmpEsSuya(i) && !laiEsCandidato(i) && !congEsSuyo(i));
  if (BUFFERS.has(ref)) return ref;
  const q = mcpPlano(ref), sin = n => mcpPlano(String(n).replace(/\.[^.\/]+$/, ''));
  let m = ids.filter(i => mcpPlano(BUFNAMES.get(i)) === q || sin(BUFNAMES.get(i)) === q);
  if (!m.length) m = ids.filter(i => mcpPlano(BUFNAMES.get(i)).includes(q));
  if (m.length === 1) return m[0];
  if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' audios que encajan con «' + ref + '».', 'Di cuál por su id: ' + m.slice(0, 8).map(i => i + ' «' + BUFNAMES.get(i) + '»').join(', '));
  mcpFallo('no_existe', 'No hay ningún audio «' + ref + '» en el navegador de DAWning.', 'La lista, con la orden audios; uno del disco, con ruta.');
}
const mcpSeg = s => (s < 60 ? (+s).toFixed(2) + ' s' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'));
/* Un clip de audio nuevo, como lo deja soltar un archivo (`dropPayload`): sin
   flux, a lo que dura; con flux, al tempo del audio y siguiendo al proyecto. */
function mcpClipAudio(id, nombre, bpm, flux, start) {
  const buf = BUFFERS.get(id);
  const len = flux ? buf.duration * bpm / 60 : E.s2b(buf.duration);
  return {
    id: uid('c'), name: nombre, bufId: id, start, offset: 0,
    len, loop: false, loopLen: len, fin: 0, fout: 0,
    gain: 0, warp: !!flux, algo: 'gr', clipBpm: bpm,
    transpose: 0, wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 }
  };
}
/* Un audio en un hueco del Lanzador, como `lzPonerAudio`: con flux y el bucle
   en el número entero de compases más cercano a lo que dura. */
function mcpClipHueco(id, nombre, bpm) {
  const buf = BUFFERS.get(id), n = lzCompas0();
  const compases = Math.max(1, Math.round(buf.duration * bpm / 60 / n)), len = compases * n;
  const c = mcpClipAudio(id, nombre, bpm, true, 0);
  return Object.assign(c, { len, loop: true, loopA: 0, loopLen: len });
}

/* ---- los oídos: medir un render ----
   Lo que devuelve `analizar`. La sonoridad es la de la BS.1770 —filtro K de
   `lufsCoefs`, tramos de 100 ms en `LufsMedidor`, el mismo que LoudIX—; el
   pico real, con un sobremuestreo ×4 de sinc enventanado (Kaiser β = 6, 12
   coeficientes por fase, como el de LoudIX); el balance por octavas, de una
   FFT de 8192 promediada con ventana de Hann sobre la suma de los dos canales. */
function mcpI0(x) { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; } return s; }
function mcpPicoReal(chs) {
  const L = 4, N = 12 * L + 1, c0 = 6 * L, b0 = mcpI0(6), h = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const x = (n - c0) / L, s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x), r = 2 * n / (N - 1) - 1;
    h[n] = s * mcpI0(6 * Math.sqrt(Math.max(0, 1 - r * r))) / b0;
  }
  const fases = [];
  for (let p = 1; p < L; p++) { const f = new Float64Array(12); for (let k = 0; k < 12; k++) f[k] = h[p + L * k]; fases.push(f); }
  let pico = 0;
  chs.forEach(x => {
    for (let i = 0; i < x.length; i++) {
      const a = x[i] < 0 ? -x[i] : x[i]; if (a > pico) pico = a;
      if (i < 11) continue;
      for (let q = 0; q < fases.length; q++) {
        const f = fases[q]; let v = 0;
        for (let k = 0; k < 12; k++) v += f[k] * x[i - k];
        if (v < 0) v = -v; if (v > pico) pico = v;
      }
    }
  });
  return pico;
}
const MCP_OCTAVAS = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
function mcpMedir(buf) {
  const sr = buf.sampleRate, n = buf.length;
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const db = v => v > 1e-12 ? 10 * Math.log10(v) : -Infinity;
  /* sonoridad: filtro K por canal y energía por tramo de 100 ms */
  const k = lufsCoefs(sr), med = new LufsMedidor(true), paso = Math.round(sr / 10);
  const kc = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];   // estados de los dos biquads, por canal
  const biq = (x, o, b) => {
    let y = b[0] * x + b[1] * kc[o] + b[2] * kc[o + 1] - b[3] * kc[o + 2] - b[4] * kc[o + 3];
    kc[o + 1] = kc[o]; kc[o] = x; kc[o + 3] = kc[o + 2]; kc[o + 2] = y; return y;
  };
  const e1 = k.slice(0, 5), e2 = k.slice(5, 10);
  let acc = 0, cuenta = 0, stMax = -Infinity, mudos = 0, tramos = 0, accRms = 0;
  let sL = 0, sR = 0, sLR = 0, sM = 0, sS = 0, pk = 0;
  for (let i = 0; i < n; i++) {
    const l = L[i], r = R[i];
    const kl = biq(biq(l, 0, e1), 4, e2), kr = biq(biq(r, 8, e1), 12, e2);
    acc += kl * kl + kr * kr; accRms += (l * l + r * r) / 2; cuenta++;
    sL += l * l; sR += r * r; sLR += l * r;
    const m = (l + r) / 2, s = (l - r) / 2; sM += m * m; sS += s * s;
    const a = Math.max(l < 0 ? -l : l, r < 0 ? -r : r); if (a > pk) pk = a;
    if (cuenta === paso || i === n - 1) {
      med.bloque(acc / cuenta, 0, true);
      if (med.nInt >= 30 && med.s > stMax) stMax = med.s;
      if (db(accRms / cuenta) < -60) mudos++;
      tramos++; acc = 0; accRms = 0; cuenta = 0;
    }
  }
  /* octavas: hasta 300 ventanas repartidas por todo el tramo */
  const N = 8192, win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const banda = new Float64Array(MCP_OCTAVAS.length); let total = 0;
  if (n >= N) {
    const nv = Math.min(300, Math.floor((n - N) / (N / 2)) + 1), salto = nv > 1 ? (n - N) / (nv - 1) : 0;
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let v = 0; v < nv; v++) {
      const o = Math.round(v * salto);
      for (let i = 0; i < N; i++) { re[i] = (L[o + i] + R[o + i]) / 2 * win[i]; im[i] = 0; }
      fft(re, im, false);
      for (let j = 1; j < N / 2; j++) {
        const p = re[j] * re[j] + im[j] * im[j], f = j * sr / N;
        total += p;
        for (let b = 0; b < MCP_OCTAVAS.length; b++) { const fc = MCP_OCTAVAS[b]; if (f >= fc / Math.SQRT2 && f < fc * Math.SQRT2) { banda[b] += p; break; } }
      }
    }
  }
  const msM = sM / Math.max(1, n);
  const corr = sL > 0 && sR > 0 ? sLR / Math.sqrt(sL * sR) : 1;
  const rms = db(sL / n * 0.5 + sR / n * 0.5), pico = 20 * Math.log10(Math.max(pk, 1e-12));
  return {
    lufs: med.i, corto_max: stMax, lra: med.lra, pico_real: 20 * Math.log10(Math.max(mcpPicoReal([L, R]), 1e-12)),
    pico, rms, cresta: pico - rms, correlacion: corr, anchura: db(sS) - db(sM),
    silencio: tramos ? 100 * mudos / tramos : 0, segundos: n / sr,
    octavas: MCP_OCTAVAS.map((fc, b) => ({ fc, db: total > 0 ? db(banda[b] / total * msM) : -Infinity }))
  };
}
const mcpN = (v, d = 1) => (v === -Infinity || v == null || !isFinite(v)) ? '−∞' : (v > 0 ? '+' : '') + v.toFixed(d);

