/* ============================ RECETAS ============================
   Una RECETA es un canal (o unos dispositivos, o la mezcla entera) escrito
   como texto que una persona lee, pega en un foro o le pide a un LLM, y que
   DAWning vuelve a montar. Pedido por Lord Labsubs (12-dic-2026).

   EL TEXTO. En el idioma de la interfaz:
     Receta DAWning · Bajo
     Pista MIDI «Bajo»
     Instrumento: Obi — Corte: 1200 Hz · Resonancia: 0,35
     Cadena:
     1. EQ4 — Graves: 3 dB
     2. Cadena — Macro 1: 40
        Rama 1 «Grave» — Volumen: −3 dB · Paneo: 20
           1. Mycrush — Mezcla: 0,3
     Canal — Volumen: −4,5 dB · Paneo: −20 · Envío A: 25 %
     dwn1:H4sI…
   Sólo lo que no está en su valor de fábrica. Cada «Pista…», «Retorno…» o
   «Máster» abre un BLOQUE; sin ninguno, son dispositivos sueltos. Las
   palabras clave se entienden en los tres idiomas, y los mandos y las
   opciones también (los nombres se buscan en castellano, en `EN` y en
   `CATALA`).

   LA LÍNEA `dwn1:`. El estado exacto —lo de dentro de un plugin, los pads,
   los repartos, lo oculto—, en JSON comprimido con gzip y en base64, con la
   huella del texto de arriba. Si el texto no se ha tocado, se monta eso; si
   se ha tocado, manda el texto.

   CÓMO SE MONTA. Los mandos pasan por `mcpValor`, el mismo que usa el
   agente: lo que entiende el MCP lo entiende la receta. Un bloque de pista
   sustituye el instrumento, la cadena y la mezcla de la pista (`pcanPoner`,
   como un preset de canal); unos dispositivos sueltos se AÑADEN al canal.
   Todo es un paso de deshacer.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { recComprimir, recDescomprimir, recEscribir, recLeer, recVerDialogo, recAplicarTexto, recItemsDev, recItemsCanal });
Object.defineProperties(globalThis, { recItemsMezcla: { get: () => recItemsMezcla, enumerable: true, configurable: true } });
const REC_PRE = 'dwn1:';
/* Una palabra en los tres idiomas, sin tildes ni mayúsculas. */
const recTres = es => [es, (typeof EN !== 'undefined' && EN[es]) || es, (typeof CATALA !== 'undefined' && CATALA[es]) || es].map(mcpPlano);
const recEs = (w, es) => recTres(es).includes(mcpPlano(w));
/* La primera línea, «Receta DAWning · …», en cualquiera de los tres idiomas. */
const recEsCab = l => { const q = mcpPlano(l); return recTres('Receta DAWning').some(w => q === w || q.startsWith(w + ' ')); };
const recMeta = d => d ? (DEVICES[d.type] || INSTS[d.type] || MIDIFX[d.type] || null) : null;
/* El número como se lee: coma en castellano y catalán, el signo menos de
   verdad y sin ceros de más. */
function recNum(v) {
  const a = Math.abs(v);
  let s = a >= 1000 ? a.toFixed(0) : a >= 100 ? a.toFixed(1) : a >= 1 ? a.toFixed(2) : a.toFixed(3);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (IDIOMA !== 'en') s = s.replace('.', ',');
  return (v < 0 && s !== '0' ? '−' : '') + s;
}
/* Los mandos de un dispositivo que una receta escribe y lee. */
function recCarriles(d) {
  const m = recMeta(d); if (!m) return [];
  return (m.p || []).filter(p => mcpAjustable(p) && !p.hidden && (!p.siDev || p.siDev(d)))
    .map(p => ({ l: autoLaneDeParam(d, p, ''), p, dev: d }));
}
function recValorNum(x) {
  const v = (x.dev.params || {})[x.p.k];
  if (v === undefined || v === null) return null;
  if (x.p.opts) { const i = x.p.opts.indexOf(v); return i < 0 ? null : i; }
  if (typeof v === 'boolean') return v ? 1 : 0;
  return typeof v === 'number' && isFinite(v) ? v : null;
}
const recNomMando = (x, todos) => {
  const n = T(x.l.n);
  const dup = todos.filter(y => y.l.n === x.l.n).length > 1;
  return dup && x.l.sec ? T(x.l.sec) + ' ' + n : n;
};
function recLeerMando(x) {
  const v = recValorNum(x); if (v === null) return null;
  return (x.p.sw || x.p.opts) ? x.l.fmt(v) : recNum(v) + (x.l.u || '');
}
/* Una línea por dispositivo, y las ramas de una Cadena debajo. */
function recLineasDev(d, sangria, num, out) {
  const xs = recCarriles(d);
  const ps = xs.filter(x => {
    const v = recValorNum(x); if (v === null) return false;
    return Math.abs(v - (+x.l.def || 0)) > 1e-9;
  }).map(x => recNomMando(x, xs) + ': ' + recLeerMando(x));
  const esPl = d.type === 'plugin' || d.type === 'plugininst';
  let s = sangria + (num ? num + '. ' : '') + nomDev(d) + (esPl ? ' (plugin)' : '') + (d.on === false ? ' [' + T('apagado') + ']' : '');
  if (ps.length) s += ' — ' + ps.join(' · ');
  out.push(s);
  devRamas(d).forEach((rm, k) => {
    const m = [];
    if (+rm.vol) m.push(T('Volumen') + ': ' + recNum(+rm.vol) + ' dB');
    if (+rm.pan) m.push(T('Paneo') + ': ' + recNum(Math.round(+rm.pan)));
    if (rm.mute) m.push(T('Silencio') + ': ' + T('sí'));
    if (rm.solo) m.push(T('Solo') + ': ' + T('sí'));
    out.push(sangria + '   ' + T('Rama') + ' ' + (k + 1) + (rm.name ? ' «' + rm.name + '»' : '') + (m.length ? ' — ' + m.join(' · ') : ''));
    let n = 0;
    (rm.midiChain || []).forEach(x => recLineasDev(x, sangria + '      ', ++n, out));
    if (rm.inst) recLineasDev(rm.inst, sangria + '      ', ++n, out);
    (rm.chain || []).forEach(x => recLineasDev(x, sangria + '      ', ++n, out));
  });
}
const recCual = c => c === P.master ? 'mst' : (P.returns || []).includes(c) ? 'ret' : 'trk';
/* El bloque de un canal: su cabecera, lo que lleva y su mezcla. */
function recLineasCanal(c, out) {
  const k = recCual(c);
  out.push(k === 'mst' ? T('Máster') : k === 'ret' ? T('Retorno') + ' «' + c.name + '»'
    : (c.type === 'midi' ? T('Pista MIDI') : T('Pista de audio')) + ' «' + c.name + '»');
  if ((c.midiChain || []).length) {
    out.push(T('Dispositivos MIDI') + ':');
    c.midiChain.forEach((d, i) => recLineasDev(d, '', i + 1, out));
  }
  if (c.inst) {
    const l = []; recLineasDev(c.inst, '', 0, l);
    out.push(T('Instrumento') + ': ' + l[0]); l.slice(1).forEach(x => out.push(x));
  }
  if ((c.chain || []).length) {
    out.push(T('Efectos') + ':');
    c.chain.forEach((d, i) => recLineasDev(d, '', i + 1, out));
  }
  const m = [T('Volumen') + ': ' + recNum(Math.round((+c.vol || 0) * 10) / 10) + ' dB'];
  if (k !== 'mst' && +c.pan) m.push(T('Paneo') + ': ' + recNum(Math.round(+c.pan * 100)));
  (c.sends || []).forEach((v, i) => { if (+v > 0 && P.returns[i]) m.push(T('Envío ') + String.fromCharCode(65 + i) + ': ' + Math.round(+v * 100) + ' %'); });
  out.push(T('Canal') + ' — ' + m.join(' · '));
}
/* La huella del texto: lo que se compara para saber si alguien lo ha tocado. */
function recHuella(lineas) {
  const s = lineas.map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
async function recComprimir(obj) {
  const b = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'));
  const u8 = new Uint8Array(await new Response(b).arrayBuffer());
  let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
async function recDescomprimir(b64) {
  const bin = atob(b64.replace(/\s+/g, '')), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const st = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(st).text());
}
/* Lo que viaja exacto: el de un canal es el mismo que guarda un preset de
   canal, más sus envíos; sin cadena lateral, que es de este proyecto. */
const recaLimpio = x => { const c = JSON.parse(JSON.stringify(x, (k, v) => k.startsWith('_') ? undefined : v)); devsRecorrer({ chain: [c] }, d => { if (d.sc != null) d.sc = null; delete d.scNom; }); return c; };
function recDatosCanal(c) {
  const k = recCual(c);
  if (k === 'trk' && (c.type === 'audio' || c.type === 'midi')) {
    const p = pcanDe(c, false); p.sends = (c.sends || []).slice();
    return { k, n: c.name, tipo: c.type, p };
  }
  return { k, n: k === 'mst' ? '' : c.name, tipo: c.type || '', p: { chain: (c.chain || []).map(recaLimpio), vol: c.vol, pan: c.pan, sends: (c.sends || []).slice() } };
}
/* Una receta entera: `cosa` = { canales: [c…] } o { devs: [d…] } */
async function recEscribir(cosa, titulo) {
  const cuerpo = [];
  if (cosa.devs) cosa.devs.forEach((d, i) => recLineasDev(d, '', cosa.devs.length > 1 ? i + 1 : 0, cuerpo));
  else cosa.canales.forEach((c, i) => { if (i) cuerpo.push(''); recLineasCanal(c, cuerpo); });
  const cab = T('Receta DAWning') + (titulo ? ' · ' + titulo : '');
  const datos = { v: 1, h: recHuella(cuerpo) };
  if (cosa.devs) datos.d = cosa.devs.map(recaLimpio); else datos.b = cosa.canales.map(recDatosCanal);
  let linea = '';
  try { linea = REC_PRE + await recComprimir(datos); } catch (e) { console.warn('[recetas] sin la línea exacta', e); }
  return [cab, ''].concat(cuerpo, linea ? ['', linea] : []).join('\n');
}

/* ---------------------------------------------------------------- leer */
/* Un tipo de dispositivo por su nombre en cualquiera de los tres idiomas.
   `pref`: la tabla que se mira primero (la sección donde está la línea). */
function recTipo(nombre, pref) {
  const q = mcpPlano(String(nombre).replace(/\s*\((plugin)\)\s*$/i, ''));
  const tablas = [['fx', DEVICES], ['inst', INSTS], ['midi', MIDIFX]];
  if (pref) tablas.sort((a, b) => (b[0] === pref) - (a[0] === pref));
  for (const [, tab] of tablas) {
    if (tab[q] && !tab[q].oculto) return q;
    const k = Object.keys(tab).find(x => recTres(tab[x].n).includes(q));
    if (k) return k;
  }
  return null;
}
/* «Mando: valor» sobre un dispositivo recién hecho. */
function recPonerMando(d, xs, nombre, valor, avisos) {
  const q = mcpPlano(nombre);
  const nombres = x => {
    const ns = recTres(x.l.n), ss = x.l.sec ? recTres(x.l.sec) : [];
    return ns.concat(ss.flatMap(s => ns.map(n => s + ' ' + n)), [mcpPlano(x.p.k)]);
  };
  let m = xs.filter(x => nombres(x).includes(q));
  if (m.length > 1) m = m.filter(x => !x.l.sec || recTres(x.l.sec).some(s => q.startsWith(s + ' ')));
  if (!m.length) m = xs.filter(x => nombres(x).some(n => n.includes(q)));
  if (m.length !== 1) { avisos.push(T('{d}: no conozco el mando «{x}»').replace('{d}', nomDev(d)).replace('{x}', nombre)); return; }
  const x = m[0], lista = x.p.sw || x.p.opts;
  let s = String(valor).trim().replace(/−/g, '-');
  try {
    if (lista) {
      const qv = mcpPlano(s);
      const i = lista.findIndex((o, k) => recTres(String(o)).includes(qv) || mcpPlano(x.l.fmt(k)) === qv || recTres(String(x.l.fmt(k))).includes(qv));
      s = i >= 0 ? i : s;
    } else {
      s = s.replace(/(\d),(\d)/, '$1.$2');
      const km = s.match(/^(-?[\d.]+)\s*k\s*hz$/i); if (km) s = (+km[1] * 1000) + ' Hz';
    }
    const r = mcpValor(x, s);
    d.params[x.p.k] = x.p.opts ? x.p.opts[clamp(Math.round(r.v), 0, x.p.opts.length - 1)] : r.v;
  } catch (e) {
    avisos.push(nomDev(d) + ': ' + (e && e.message || e));
  }
}
const recParams = t => t ? t.split(/\s+·\s+/).map(z => { const i = z.search(/:\s/); return i < 0 ? null : [z.slice(0, i).trim(), z.slice(i + 1).trim()]; }).filter(Boolean) : [];
/* La línea de un dispositivo: «2. Nombre [apagado] — Mando: valor · …» */
function recLineaDev(txt, pref, avisos) {
  const t = txt.replace(/^\d+\.\s*/, '');
  const j = t.search(/\s[—–-]\s/);
  let nom = (j < 0 ? t : t.slice(0, j)).trim(), resto = j < 0 ? '' : t.slice(j + 3).trim();
  let apagado = false;
  nom = nom.replace(/\s*\[([^\]]+)\]\s*$/, (a, w) => { if (recEs(w, 'apagado')) apagado = true; return ''; });
  if (/\((plugin)\)\s*$/i.test(nom)) { avisos.push(T('{x}: los plugins sólo viajan con la línea dwn1').replace('{x}', nom.replace(/\s*\(plugin\)\s*$/i, ''))); return null; }
  const tipo = recTipo(nom, pref);
  if (!tipo) { avisos.push(T('No conozco ningún dispositivo «{x}»').replace('{x}', nom)); return null; }
  const d = newDevice(tipo);
  if (apagado) d.on = false;
  const xs = recCarriles(d);
  recParams(resto).forEach(([k, v]) => recPonerMando(d, xs, k, v, avisos));
  return d;
}
/* La mezcla de un canal o de una rama: «Volumen: −3 dB · Paneo: 20 · Envío A: 25 %». */
function recMezcla(txt, o, avisos) {
  recParams(txt).forEach(([k, v]) => {
    const n = parseFloat(String(v).replace(/−/g, '-').replace(',', '.'));
    const sw = recEs(v, 'sí') || /^(si|yes|1|true)$/i.test(mcpPlano(v));
    if (recEs(k, 'Volumen')) { if (isFinite(n)) o.vol = n; }
    else if (recEs(k, 'Paneo')) { if (isFinite(n)) o.pan = n; }
    else if (recEs(k, 'Silencio')) o.mute = sw;
    else if (recEs(k, 'Solo')) o.solo = sw;
    else {
      const m = mcpPlano(k).match(/^(.*\S)\s+([a-z])$/);
      if (m && recTres('Envío ').map(s => s.trim()).includes(m[1]) && isFinite(n)) {
        (o.sends = o.sends || [])[m[2].charCodeAt(0) - 97] = clamp(n / 100, 0, 1);
      } else avisos.push(T('No conozco «{x}» en la mezcla').replace('{x}', k));
    }
  });
}
/* El texto a bloques. Cada bloque: { k, n, tipo, midi, inst, chain, mezcla } */
function recTexto(texto, avisos) {
  const lineas = String(texto).replace(/\r/g, '').split('\n');
  const bloques = [];
  let b = null, sec = null;
  const nuevo = (k, n, tipo) => { b = { k, n, tipo, midi: [], inst: null, chain: [], mezcla: null, sueltos: !k }; bloques.push(b); sec = null; return b; };
  /* La pila de lo que lleva sangría: una Cadena y sus ramas. */
  let pila = [];
  const meter = (d, ind) => {
    while (pila.length && pila[pila.length - 1].ind >= ind) pila.pop();
    const arriba = pila[pila.length - 1];
    if (arriba) {
      let rm = arriba.rama;
      if (!rm) { const rk = arriba.dev; rm = devRamas(rk)[devRamas(rk).length - 1]; if (!rm) { rm = rackRamaNueva([]); rk.ramas = [rm]; } }
      if (MIDIFX[d.type]) (rm.midiChain = rm.midiChain || []).push(d);
      else if (INSTS[d.type] && INSTS[arriba.dev.type]) rm.inst = d;
      else if (DEVICES[d.type]) (rm.chain = rm.chain || []).push(d);
      else avisos.push(T('{x} no cabe en una rama de esa Cadena').replace('{x}', nomDev(d)));
    } else {
      if (!b) nuevo(null, '', '');
      if (MIDIFX[d.type]) b.midi.push(d);
      else if (INSTS[d.type] && !DEVICES[d.type]) { if (b.inst && b.sueltos) avisos.push(T('Dos instrumentos: me quedo con el último')); b.inst = d; }
      else b.chain.push(d);
    }
    if (esRack(d.type)) { d.ramas = []; pila.push({ ind, dev: d, rama: null }); }
  };
  for (const crudo of lineas) {
    if (!crudo.trim()) continue;
    const ind = crudo.match(/^\s*/)[0].replace(/\t/g, '    ').length, l = crudo.trim();
    if (l.startsWith(REC_PRE)) continue;
    if (recEsCab(l)) continue;
    /* Las cabeceras de bloque */
    const q = mcpPlano(l), nomCom = (l.match(/«([^»]*)»/) || l.match(/"([^"]*)"/) || [])[1];
    if (recTres('Máster').includes(q) || q === 'master') { nuevo('mst', '', ''); pila = []; continue; }
    if (nomCom != null && recTres('Retorno').some(w => q.startsWith(w + ' '))) { nuevo('ret', nomCom, ''); pila = []; continue; }
    if (nomCom != null && (recTres('Pista MIDI').some(w => q.startsWith(w + ' ')) || recTres('Pista de audio').some(w => q.startsWith(w + ' ')))) {
      nuevo('trk', nomCom, recTres('Pista MIDI').some(w => q.startsWith(w + ' ')) ? 'midi' : 'audio'); pila = []; continue;
    }
    /* Las secciones */
    const sc = l.match(/^([^:—–]+?)\s*:\s*(.*)$/);
    if (sc && !/^\d+\./.test(l)) {
      const w = sc[1];
      if (recEs(w, 'Dispositivos MIDI') || recEs(w, 'MIDI')) { if (!b) nuevo(null, '', ''); b.sueltos = false; sec = 'midi'; pila = []; if (sc[2]) { const d = recLineaDev(sc[2], 'midi', avisos); if (d) meter(d, ind); } continue; }
      if (recEs(w, 'Instrumento')) { if (!b) nuevo(null, '', ''); b.sueltos = false; sec = 'inst'; pila = []; if (sc[2]) { const d = recLineaDev(sc[2], 'inst', avisos); if (d) { if (!b) nuevo(null, '', ''); b.inst = d; if (esRack(d.type)) { d.ramas = []; pila.push({ ind, dev: d, rama: null }); } } } continue; }
      if ((recEs(w, 'Efectos') || recEs(w, 'Cadena')) && !sc[2]) { if (!b) nuevo(null, '', ''); b.sueltos = false; sec = 'fx'; pila = []; continue; }
    }
    const cm = l.match(/^(\S+)\s+[—–-]\s+(.*)$/);
    if (cm && recEs(cm[1], 'Canal')) { if (!b) nuevo(null, '', ''); b.sueltos = false; b.mezcla = {}; recMezcla(cm[2], b.mezcla, avisos); pila = []; continue; }
    /* Una rama de la Cadena que está encima */
    const rm = l.match(/^(\S+)\s+(\d+)(?:\s*«([^»]*)»)?(?:\s+[—–-]\s+(.*))?$/);
    if (rm && recEs(rm[1], 'Rama')) {
      while (pila.length && pila[pila.length - 1].ind >= ind) pila.pop();
      const arriba = pila[pila.length - 1];
      if (!arriba) { avisos.push(T('Una rama sin su Cadena: «{x}»').replace('{x}', l)); continue; }
      const r = rackRamaNueva([]);
      if (rm[3]) r.name = rm[3];
      if (rm[4]) recMezcla(rm[4], r, avisos);
      if (r.pan) r.pan = clamp(r.pan, -100, 100);
      arriba.dev.ramas.push(r);
      pila.push({ ind, dev: arriba.dev, rama: r });
      continue;
    }
    const d = recLineaDev(l, sec, avisos);
    if (d) meter(d, ind);
  }
  /* Una Cadena que no ha recibido ramas nace con la suya, como al insertarla. */
  bloques.forEach(x => [x.inst].concat(x.chain, x.midi).forEach(function vacia(d) {
    if (!d) return;
    if (esRack(d.type) && !devRamas(d).length) { const f = recMeta(d); d.ramas = []; if (f && f.alNacer) f.alNacer(d); }
    devRamas(d).forEach(r => [r.inst].concat(r.chain || [], r.midiChain || []).forEach(vacia));
  }));
  return bloques;
}
/* Lee una receta: la línea exacta si el texto no se ha tocado, si no el texto. */
async function recLeer(texto) {
  const avisos = [];
  const lineas = String(texto || '').replace(/\r/g, '').split('\n');
  const exacta = lineas.filter(l => l.trim().startsWith(REC_PRE)).map(l => l.trim().slice(REC_PRE.length)).join('');
  const cuerpo = lineas.filter(l => {
    const t = l.trim(); if (!t || t.startsWith(REC_PRE)) return false;
    return !recEsCab(t);
  });
  if (exacta) {
    try {
      const j = await recDescomprimir(exacta);
      if (j && j.v === 1 && j.h === recHuella(cuerpo)) { cadenasSeguras(j); return { exacta: j, avisos }; }   // nombres y tipos, como un proyecto
      avisos.push(T('Has cambiado el texto: monto lo que dice el texto, no la línea dwn1'));
    } catch (e) { avisos.push(T('La línea dwn1 está rota: monto lo que dice el texto')); }
  }
  const bloques = recTexto(lineas.join('\n'), avisos);
  cadenasSeguras(bloques);
  return { bloques, avisos };
}

/* ---------------------------------------------------------------- montar */
const recReId = d => { d.id = uid('d'); rackReId(d); return d; };
/* El canal del proyecto para un bloque con nombre. */
function recCanalDe(k, n) {
  if (k === 'mst') return P.master;
  const q = mcpPlano(n);
  const l = k === 'ret' ? P.returns : P.tracks;
  return l.find(t => mcpPlano(t.name) === q) || null;
}
/* Pone un bloque en un canal. `sustituye`: el bloque de un canal entero. */
function recPonerBloque(c, b, avisos) {
  const esPista = P.tracks.includes(c);
  if (b.exacto) {
    const p = JSON.parse(JSON.stringify(b.exacto.p || {}));
    if (esPista && (c.type === 'audio' || c.type === 'midi')) {
      if (c.type !== 'midi' && (p.inst || (p.midiChain || []).length)) avisos.push(T('«{x}» es de audio: el instrumento y lo MIDI se quedan fuera').replace('{x}', c.name));
      pcanPoner(c, p, false);
    } else {
      c.chain = (p.chain || []).map(recReId);
      if (typeof p.vol === 'number') c.vol = p.vol;
      if (typeof p.pan === 'number' && c !== P.master) c.pan = p.pan;
    }
    if (Array.isArray(p.sends) && Array.isArray(c.sends)) p.sends.forEach((v, i) => { if (i < c.sends.length && typeof v === 'number') c.sends[i] = v; });
    return;
  }
  if (b.sueltos) {
    /* Dispositivos sueltos: se añaden. */
    b.midi.forEach(d => { if (c.type === 'midi' && esPista) (c.midiChain = c.midiChain || []).push(d); else avisos.push(T('{x} es un dispositivo MIDI: va en una pista MIDI').replace('{x}', nomDev(d))); });
    if (b.inst) { if (c.type === 'midi' && esPista) c.inst = b.inst; else avisos.push(T('{x} es un instrumento: va en una pista MIDI').replace('{x}', nomDev(b.inst))); }
    b.chain.forEach(d => (c.chain = c.chain || []).push(d));
  } else {
    if (esPista && c.type === 'midi') { c.midiChain = b.midi; c.inst = b.inst; }
    else if (b.inst || b.midi.length) avisos.push(T('«{x}» es de audio: el instrumento y lo MIDI se quedan fuera').replace('{x}', c.name || T('Máster')));
    c.chain = b.chain;
  }
  if (b.mezcla) {
    const m = b.mezcla;
    if (typeof m.vol === 'number') c.vol = clamp(m.vol, MTR_BOT, MTR_TOP);
    if (typeof m.pan === 'number' && c !== P.master) c.pan = clamp(m.pan / 100, -1, 1);
    if (m.mute != null && c !== P.master) c.mute = !!m.mute;
    if (Array.isArray(m.sends) && Array.isArray(c.sends)) m.sends.forEach((v, i) => { if (v != null && i < c.sends.length) c.sends[i] = v; });
  }
}
/* Monta una receta leída. `destino`: el canal elegido (o null: cada bloque
   al canal de su nombre). Devuelve los avisos y los canales tocados. Sin
   deshacer ni reconstrucción: eso lo pone quien llama. */
function recMontar(leida, destino) {
  const avisos = leida.avisos.slice(), tocados = [];
  let bloques;
  if (leida.exacta) {
    const j = leida.exacta;
    bloques = j.d ? [{ sueltos: true, midi: [], inst: null, chain: [], exactos: j.d }]
      : (j.b || []).map(x => ({ k: x.k, n: x.n, tipo: x.tipo, exacto: x }));
    bloques.forEach(b => {
      if (!b.exactos) return;
      b.exactos.forEach(d0 => { const d = recReId(JSON.parse(JSON.stringify(d0))); if (MIDIFX[d.type]) b.midi.push(d); else if (INSTS[d.type] && !DEVICES[d.type]) b.inst = d; else b.chain.push(d); });
    });
  } else bloques = leida.bloques;
  if (!bloques.length) { avisos.push(T('No he encontrado nada que montar')); return { avisos, tocados }; }
  const conNombre = bloques.filter(b => b.k);
  bloques.forEach(b => {
    let c;
    if (!b.k) c = destino;
    else if (destino && conNombre.length === 1) c = destino;
    else c = recCanalDe(b.k, b.n);
    if (!c) { avisos.push(b.k ? T('No hay ninguna pista «{x}»: me la salto').replace('{x}', b.n) : T('Elige una pista para los dispositivos sueltos')); return; }
    recPonerBloque(c, b, avisos);
    if (!tocados.includes(c)) tocados.push(c);
  });
  return { avisos, tocados };
}
function recDespues(tocados) {
  tocados.forEach(c => { if (P.tracks.includes(c)) autoPodar(c); });
  E.rebuild(); renderAll();
  tocados.forEach(c => { if (c.inst && typeof spsAlInsertar === 'function') spsAlInsertar(c.inst); });
}

/* ---------------------------------------------------------------- la interfaz */
function recVerDialogo(texto, titulo) {
  const m = modal(T('Receta') + (titulo ? ' · ' + mcpEsc(titulo) : ''), `
    <div class="note-box">${T('Es texto: cópialo, pégalo donde quieras o cámbialo a mano. Con «Pegar receta…» DAWning lo vuelve a montar. La última línea, dwn1, lleva los ajustes exactos.')}</div>
    <textarea id="recTxt" spellcheck="false" style="width:100%;min-height:260px;box-sizing:border-box;font:11px/1.5 var(--mono);background:var(--panel-hi);color:var(--n9);border:1px solid var(--line);border-radius:4px;padding:8px;resize:vertical;white-space:pre;overflow:auto"></textarea>
  `, [['Copiar', async () => {
    const ta = $('#recTxt');
    try { await navigator.clipboard.writeText(ta.value); }
    catch (e) { ta.select(); try { document.execCommand('copy'); } catch (e2) { globalThis.calla?.(e2) } }
    toast(T('Receta copiada'));
  }, true]]);
  const ta = m.querySelector('#recTxt'); ta.value = texto;
  return m;
}
async function recCopiar(cosa, titulo) {
  const txt = await recEscribir(cosa, titulo);
  recVerDialogo(txt, titulo);
  return txt;
}
/* Pegar: en un canal (dispositivos sueltos y una pista sola van ahí) o, sin
   canal, cada bloque a la pista de su nombre. */
function recPegarDialogo(destino) {
  const m = modal(T('Pegar receta'), `
    <div class="note-box">${T(destino ? 'Pega aquí la receta. Una pista entera sustituye lo que lleva este canal; unos dispositivos sueltos se añaden al final.' : 'Pega aquí la receta. Cada pista de la receta va a la pista del proyecto que se llama igual.')}</div>
    <textarea id="recTxt" spellcheck="false" style="width:100%;min-height:240px;box-sizing:border-box;font:11px/1.5 var(--mono);background:var(--panel-hi);color:var(--n9);border:1px solid var(--line);border-radius:4px;padding:8px;resize:vertical;white-space:pre;overflow:auto"></textarea>
    <div id="recAvisos" class="note-box" style="display:none"></div>
  `, [['Aplicar', async () => {
    const r = await recAplicarTexto($('#recTxt').value, destino);
    if (!r.tocados.length || r.avisos.length) {
      const a = $('#recAvisos');
      if (a) { a.style.display = ''; a.textContent = r.avisos.join(' · ') || T('No he encontrado nada que montar'); }
      if (r.tocados.length) toast(T('Receta aplicada, con avisos'), 4000);
      return;
    }
    closeModal(); toast(T('Receta aplicada'));
  }, true]]);
  const ta = m.querySelector('#recTxt');
  try { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(t => { if (t && /dwn1:|dawning/i.test(t) && !ta.value) ta.value = t; }).catch(e => { globalThis.calla?.(e) }); } catch (e) { globalThis.calla?.(e) }
  return m;
}
async function recAplicarTexto(texto, destino) {
  const leida = await recLeer(texto);
  H.push(T('Receta'));
  const r = recMontar(leida, destino);
  if (!r.tocados.length) { H.soltar(1); return r; }
  recDespues(r.tocados);
  return r;
}
/* Los menús */
function recItemsDev(dv, c) {
  if (!dv || !c) return [];
  return [['Copiar como receta…', () => recCopiar({ devs: [dv] }, nomDev(dv))], ['Pegar receta…', () => recPegarDialogo(c)]];
}
function recItemsCanal(c) {
  if (!c) return [];
  return [['Copiar como receta…', () => recCopiar({ canales: [c] }, c === P.master ? T('Máster') : c.name)], ['Pegar receta…', () => recPegarDialogo(c)]];
}
const recItemsMezcla = () => [
  ['Copiar la mezcla como receta…', () => recCopiar({ canales: P.tracks.concat(P.returns, [P.master]) }, P.name || T('Mezcla'))],
  ['Pegar receta…', () => recPegarDialogo(null)]
];

/* ---------------------------------------------------------------- el MCP */
MCP_ORDENES.push(
  { o: 'receta', g: 'lectura',
    d: 'Una receta: un canal, uno de sus dispositivos o la mezcla entera, como texto que se lee (sólo lo que no está de fábrica) y que aplicar_receta vuelve a montar. La última línea, dwn1, lleva los ajustes exactos. Sirve para enseñarle a alguien un sonido o para copiarlo a otra pista.',
    en: 'A recipe: a channel, one of its devices or the whole mix, as readable text (only what is not at its default) that aplicar_receta builds again. The last line, dwn1, carries the exact settings. Use it to show someone a sound or to copy it to another track.',
    a: { canal: 'ref?|Pista, retorno o «mst». Sin él, el seleccionado.', dispositivo: 'ref?|Sólo este dispositivo (id o nombre).', mezcla: 'bool?|Toda la mezcla: cada pista, los retornos y el máster.' },
    async fn(a) {
      if (a.mezcla) return { txt: await recEscribir({ canales: P.tracks.concat(P.returns, [P.master]) }, P.name || T('Mezcla')) };
      const c = mcpCanal(a.canal);
      if (a.dispositivo != null && a.dispositivo !== '') { const d = mcpDev(c, a.dispositivo).d; return { txt: await recEscribir({ devs: [d] }, nomDev(d)) }; }
      return { txt: await recEscribir({ canales: [c] }, c === P.master ? T('Máster') : c.name) };
    } },
  { o: 'aplicar_receta', g: 'dispositivos', muta: true,
    d: 'Monta una receta de texto (el formato de la orden receta; se puede escribir a mano, sin la línea dwn1). Con canal, una pista entera sustituye lo que lleva ese canal y unos dispositivos sueltos se añaden al final; sin canal, cada pista de la receta va a la del proyecto que se llama igual. Devuelve lo que no se ha entendido.',
    en: 'Builds a text recipe (the format of the receta order; it can be written by hand, without the dwn1 line). With canal, a whole track replaces what that channel holds and loose devices are added at the end; without canal, each track of the recipe goes to the project track with the same name. Returns what was not understood.',
    a: { texto: 'texto|La receta.', canal: 'ref?|Pista, retorno o «mst» donde va.' },
    prep: async a => recLeer(a.texto),
    fn(a, X) {
      const c = a.canal != null && a.canal !== '' ? mcpCanal(a.canal) : null;
      const r = recMontar(X.prep, c);
      if (!r.tocados.length) mcpFallo('no_existe', r.avisos.join(' · ') || 'La receta no lleva nada que montar.');
      r.tocados.forEach(t => { if (P.tracks.includes(t)) autoPodar(t); });
      X.rehacer = true;
      return { txt: 'Receta montada en ' + r.tocados.map(mcpNomCanal).join(', ') + '.' + (r.avisos.length ? '\nAvisos: ' + r.avisos.join(' · ') : ''), avisos: r.avisos };
    } }
);
/* RECETAS: sus textos (el módulo va antes que los diccionarios). */
(() => {
  const t = {
    'Receta DAWning': ['DAWning recipe', 'Recepta DAWning'],
    'Receta': ['Recipe', 'Recepta'],
    'Recetas': ['Recipes', 'Receptes'],
    'Copiar como receta…': ['Copy as recipe…', 'Copiar com a recepta…'],
    'Pegar receta…': ['Paste recipe…', 'Enganxar recepta…'],
    'Pegar receta': ['Paste recipe', 'Enganxar recepta'],
    'Copiar la mezcla como receta…': ['Copy the mix as a recipe…', 'Copiar la mescla com a recepta…'],
    'Receta copiada': ['Recipe copied', 'Recepta copiada'],
    'Receta aplicada': ['Recipe applied', 'Recepta aplicada'],
    'Receta aplicada, con avisos': ['Recipe applied, with warnings', 'Recepta aplicada, amb avisos'],
    'Es texto: cópialo, pégalo donde quieras o cámbialo a mano. Con «Pegar receta…» DAWning lo vuelve a montar. La última línea, dwn1, lleva los ajustes exactos.':
      ['It is text: copy it, paste it anywhere or change it by hand. With “Paste recipe…” DAWning builds it again. The last line, dwn1, carries the exact settings.',
        "És text: copia'l, enganxa'l on vulguis o canvia'l a mà. Amb «Enganxar recepta…» DAWning el torna a muntar. L'última línia, dwn1, porta els ajustaments exactes."],
    'Pega aquí la receta. Una pista entera sustituye lo que lleva este canal; unos dispositivos sueltos se añaden al final.':
      ['Paste the recipe here. A whole track replaces what this channel holds; loose devices are added at the end.',
        'Enganxa aquí la recepta. Una pista sencera substitueix el que porta aquest canal; uns dispositius solts s’afegeixen al final.'],
    'Pega aquí la receta. Cada pista de la receta va a la pista del proyecto que se llama igual.':
      ['Paste the recipe here. Each track in the recipe goes to the project track with the same name.',
        'Enganxa aquí la recepta. Cada pista de la recepta va a la pista del projecte que es diu igual.'],
    '{d}: no conozco el mando «{x}»': ['{d}: I do not know the control “{x}”', '{d}: no conec el control «{x}»'],
    '{x}: los plugins sólo viajan con la línea dwn1': ['{x}: plugins only travel with the dwn1 line', '{x}: els plugins només viatgen amb la línia dwn1'],
    'No conozco ningún dispositivo «{x}»': ['I do not know any device “{x}”', 'No conec cap dispositiu «{x}»'],
    'No conozco «{x}» en la mezcla': ['I do not know “{x}” in the mix', 'No conec «{x}» a la mescla'],
    '{x} no cabe en una rama de esa Cadena': ['{x} does not fit in a branch of that Chain', '{x} no cap en una branca d’aquesta Cadena'],
    'Dos instrumentos: me quedo con el último': ['Two instruments: I keep the last one', "Dos instruments: em quedo amb l'últim"],
    'Una rama sin su Cadena: «{x}»': ['A branch without its Chain: “{x}”', 'Una branca sense la seva Cadena: «{x}»'],
    'Has cambiado el texto: monto lo que dice el texto, no la línea dwn1': ['You changed the text: I build what the text says, not the dwn1 line', 'Has canviat el text: munto el que diu el text, no la línia dwn1'],
    'La línea dwn1 está rota: monto lo que dice el texto': ['The dwn1 line is broken: I build what the text says', 'La línia dwn1 està trencada: munto el que diu el text'],
    '«{x}» es de audio: el instrumento y lo MIDI se quedan fuera': ['“{x}” is an audio channel: the instrument and the MIDI devices are left out', "«{x}» és d'àudio: l'instrument i el MIDI es queden fora"],
    '{x} es un dispositivo MIDI: va en una pista MIDI': ['{x} is a MIDI device: it goes on a MIDI track', '{x} és un dispositiu MIDI: va en una pista MIDI'],
    '{x} es un instrumento: va en una pista MIDI': ['{x} is an instrument: it goes on a MIDI track', '{x} és un instrument: va en una pista MIDI'],
    'No he encontrado nada que montar': ['I found nothing to build', 'No he trobat res per muntar'],
    'No hay ninguna pista «{x}»: me la salto': ['There is no track “{x}”: I skip it', 'No hi ha cap pista «{x}»: me la salto'],
    'Elige una pista para los dispositivos sueltos': ['Choose a track for the loose devices', 'Tria una pista per als dispositius solts'],
    'sí': ['yes', 'sí'],
    'apagado': ['off', 'apagat']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
  Object.assign(MCP_ORDENES_CA, {
    receta: "Una recepta: un canal, un dels seus dispositius o la mescla sencera, com a text que es llegeix (només el que no és de fàbrica) i que aplicar_receta torna a muntar. L'última línia, dwn1, porta els ajustaments exactes. Serveix per ensenyar a algú un so o per copiar-lo a una altra pista.",
    aplicar_receta: "Munta una recepta de text (el format de l'ordre receta; es pot escriure a mà, sense la línia dwn1). Amb canal, una pista sencera substitueix el que porta aquest canal i uns dispositius solts s'afegeixen al final; sense canal, cada pista de la recepta va a la del projecte que es diu igual. Retorna el que no s'ha entès."
  });
})();
})(); // ── fin de los nombres propios
