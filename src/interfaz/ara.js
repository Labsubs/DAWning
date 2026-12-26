/* ============================ ARA (DAWning para Mac) ============================
   ARA 2, fase A2 (8-dic-2026, `claude/ara2.md`; Lord Labsubs pidió «Soporte
   para ARA2» y eligió «Primero la A2, un documento por pista»). Un plugin ARA
   —Melodyne, RX Spectral Editor…— puesto de efecto en una pista de audio
   recibe los clips del ARREGLO de esa pista, los lee él mismo del disco y
   suena en su sitio. El ayudante (`_mac/ayudante`, `src/ara.rs`) lleva el
   documento de ARA; aquí se le cuenta el modelo y se le sigue.
   · EL SONDEO: un efecto de plugin VST3 o AU de una pista de audio nace con
     `ara: {}` (`araInicio`). Si el plugin no tiene ARA, el ayudante calla y
     es un efecto como siempre; si lo tiene, `listo` trae `ara`, el
     dispositivo queda marcado (`params.ara`) y recibe el modelo. El
     interruptor ARA de su panel (`params.arn`: 1, sin ARA) lo vuelve a cargar
     sin el documento (`araRecargar`).
   · EL MODELO (`araModelo`): el contexto —el mapa de tempo en negras (en un
     compás de n/d un pulso es una 1/d), con las rampas a trozos de un pulso,
     y los compases—, la pista (nombre y color), las fuentes (`bufId` → la ruta
     del audio) y los clips: uno por clip, con una región por pase de bucle y
     por tramo de warp (`warpTramos`), estirada si en la canción dura otra
     cosa que en la fuente. Todas las regiones de un clip comparten lo editado
     en él. No van los clips del Lanzador ni los callados.
   · LAS RUTAS (`araRuta`): el plugin lee el audio de un archivo. Un clip del
     disco, el suyo (`rutaDe`) o el de Grabaciones; lo demás —lo que está en
     memoria, o un archivo sin ruta, como el de dentro de un .dawnpack— se
     escribe UNA vez en la zona de trabajo de la sesión (Temporales). Un clip
     sin ruta todavía no va; cuando la tiene, el modelo cambia y entra.
   · AL DÍA (`araMirar`, cada 300 ms): la firma del modelo de cada inserto; si
     cambia —mover, recortar, partir, borrar, el tempo, deshacer—, la orden
     `ara` con el modelo entero. Y los clips seleccionados, a su ventana
     (`ara_sel`).
   · EL ARCHIVO DE ARA (lo editado en el plugin) va en `params.arc`, al lado
     de su estado (`est`): se guarda con el proyecto, lo editado en su
     ventana es un paso de deshacer y deshacer lo vuelve a poner (`araPoner`).
     Un ayudante nuevo lo recibe con el primer modelo completo; uno al que el
     nodo se engancha (al reconstruir) ya lo tiene. Al exportar y congelar, el
     ayudante del render nace con el modelo entero y el archivo, y antes se
     preparan las rutas (`araPreparar`).
   · LO QUE PIDE EL PLUGIN (`ara_pide`): tocar, parar, ir, el ciclo y el bucle.
   · LA POSICIÓN: `h.transporte` manda también el segundo de la canción y el
     bucle (`s`, `la`, `lb`), y el motor hace con ellos la posición de cada
     bloque (grafo.js, `PluginNodo`).
   Lo que el plugin no oye: la ganancia, los fundidos, la transposición, el
   groove y el Flux del clip, porque suena la fuente él mismo (RX sí, porque
   procesa la entrada del inserto). Una pista con Melodyne calla lo que el
   Lanzador toque en ella.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { araModelo, araRutaAsa, araPreparar, araInicio, araListo, araEnganchado, araPoner, araLlega, araRecargar, araPanel });
Object.defineProperties(globalThis, { ARA_RUTAS: { get: () => ARA_RUTAS, enumerable: true, configurable: true } });
const ARA_RUTAS = new Map();      // bufId → { ruta } · { e: por qué no } · { espera: promesa }
let ARA_GRAB = null;              // la carpeta de Grabaciones (de la carcasa)
const ARA_MIRAR_MS = 300;

/* ¿Va con ARA este efecto? Un plugin VST3 o AU en una pista de audio, sin el
   interruptor apagado. La pista, o null. */
function araPista(dev, Q) {
  if (!dev || dev.type !== 'plugin') return null;
  const p = dev.params || {};
  if (+p.arn > 0.5 || (p.f !== 'VST3' && p.f !== 'AU')) return null;
  const Pp = Q || (typeof P !== 'undefined' ? P : null);
  const t = Pp && (Pp.tracks || []).find(x => devPorId(x, dev.id));
  return t && t.type === 'audio' ? t : null;
}
const araRgb = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')); return m ? parseInt(m[1], 16) : 0x808080; };
const araR9 = x => Math.round(x * 1e9) / 1e9;

/* La negra de un pulso: en un compás de n/d, un pulso es una 1/d. */
function araNegras(cs) {
  const l = [];
  let q = 0;
  for (let i = 0; i < cs.length; i++) {
    if (i) q += (cs[i].b - cs[i - 1].b) * 4 / (cs[i - 1].d || 4);
    l.push({ b: cs[i].b, q, f: 4 / (cs[i].d || 4) });
  }
  return b => { let r = l[0]; for (const x of l) if (x.b <= b + 1e-9) r = x; return r.q + (b - r.b) * r.f; };
}
function araCompases(Q) {
  const cs = (Q.compases && Q.compases.length) ? Q.compases.slice().sort((a, b) => a.b - b.b) : [{ b: 0, n: Q.sigN || 4, d: Q.sigD || 4 }];
  if (cs[0].b > 0) cs.unshift({ b: 0, n: cs[0].n, d: cs[0].d });
  return cs;
}
/* Los pulsos donde cambia el tempo (y, en una rampa, cada pulso): entre dos,
   el tempo es fijo, que es como lo cuenta ARA. */
function araCortesTempo(g, hasta) {
  const s = new Set();
  for (const x of g) {
    if (isFinite(x.b0)) s.add(x.b0);
    if (x.bpm0 !== x.bpm1 && isFinite(x.b1)) for (let b = Math.ceil(x.b0); b < x.b1 && b <= hasta && s.size < 4000; b++) s.add(b);
  }
  return [...s].sort((a, b) => a - b);
}
/* El contexto: el mapa de tempo (segundo, negra) hasta un poco después del
   último clip, y los compases (negra, num, den). */
function araContexto(Q, tab, hasta) {
  const cs = araCompases(Q), neg = araNegras(cs), g = tab || tempoTabla();
  const fin = Math.max(hasta, cs[cs.length - 1].b) + 8;
  const bs = new Set([0, fin]);
  araCortesTempo(g, fin).forEach(b => { if (b <= fin) bs.add(b); });
  cs.forEach(c => bs.add(c.b));
  const mapa = [];
  for (const b of [...bs].filter(b => b >= 0).sort((a, z) => a - z)) {
    const s = araR9(tempoB2S(b, g)), q = araR9(neg(b)), u = mapa[mapa.length - 1];
    if (!u || (s > u[0] && q > u[1])) mapa.push([s, q]);
  }
  return { mapa, compases: cs.map(c => [araR9(neg(c.b)), c.n, c.d]) };
}
/* Las regiones de un clip: una por pase de bucle y por tramo de warp; con
   warp, partidas además donde cambia el tempo (para que cada una se estire
   igual de principio a fin). Segundos: `desde`/`dur` en la fuente, `en`/
   `durRep` en la canción. */
function araRegiones(cl, Q, tab) {
  const g = tab || tempoTabla(), conWarp = !!(cl.warp || warpMarcas(cl));
  const speed = cl.warp ? Q.bpm / (cl.clipBpm || Q.bpm) : 1, LC = bucCont(cl), out = [];
  const cortes = conWarp ? araCortesTempo(g, cl.start + cl.len) : [];
  for (const pz of bucPases(cl)) {
    const rs = cl.start + pz.b0;
    for (const tr of warpTramos(cl, pz.c0, pz.c0 + (pz.b1 - pz.b0), LC, speed)) {
      const bA = rs + tr.b0 - pz.c0, bB = rs + tr.b1 - pz.c0;
      if (!(bB > bA + 1e-9)) continue;
      const pts = [bA].concat(cortes.filter(b => b > bA + 1e-9 && b < bB - 1e-9), [bB]);
      for (let k = 0; k + 1 < pts.length; k++) {
        const u0 = (pts[k] - bA) / (bB - bA), u1 = (pts[k + 1] - bA) / (bB - bA);
        const s0 = tr.s0 + (tr.s1 - tr.s0) * u0, s1 = tr.s0 + (tr.s1 - tr.s0) * u1;
        const en = tempoB2S(pts[k], g), durRep = tempoB2S(pts[k + 1], g) - en;
        const desde = Math.max(0, Math.min(s0, s1)), dur = Math.abs(s1 - s0);
        if (!(dur > 1e-6 && durRep > 1e-6)) continue;
        /* sin warp, la fuente suena a su velocidad: lo mismo en los dos lados */
        const igual = !conWarp || Math.abs(durRep - dur) < 1e-6;
        out.push({ desde: araR9(desde), dur: araR9(dur), en: araR9(en), durRep: araR9(igual ? dur : durRep) });
      }
    }
  }
  return out;
}
/* El modelo de un inserto: `{ m, faltan, t }` (lo que va al ayudante, los
   audios aún sin ruta y la pista), o null si no va con ARA. */
function araModelo(dev, host) {
  const Q = (host && host.P) || (typeof P !== 'undefined' ? P : null), t = araPista(dev, Q);
  if (!t) return null;
  const tab = host && host.tab, fuentes = new Map(), clips = [], faltan = new Set();
  let hasta = 0;
  for (const c of t.clips || []) {
    if (!c || !c.bufId || c.mute) continue;
    const r = ARA_RUTAS.get(c.bufId);
    if (!r || !r.ruta) { faltan.add(c.bufId); continue; }
    const regiones = araRegiones(c, Q, tab);
    if (!regiones.length) continue;
    if (!fuentes.has(c.bufId)) fuentes.set(c.bufId, { id: String(c.bufId), ruta: r.ruta, n: BUFNAMES.get(c.bufId) || c.name || String(c.bufId) });
    hasta = Math.max(hasta, c.start + c.len);
    clips.push({ id: String(c.id), f: String(c.bufId), n: c.name || '', color: araRgb(c.color || t.color), regiones });
  }
  return { m: { contexto: araContexto(Q, tab, hasta), pista: { n: t.name || '', color: araRgb(t.color) }, fuentes: [...fuentes.values()], clips }, faltan: [...faltan], t };
}

/* La ruta en el disco del audio de `id` (ver LAS RUTAS). */
/* La ruta en el disco de un asa de dentro de la carpeta de DAWning. `rutaDe`
   (webUtils.getPathForFile) no la sabe de un archivo del File System Access
   —sólo de lo soltado o elegido—: se compone con la de la carpeta (`DWC.ruta`,
   la que encontró la carcasa por su ficha) y el camino del asa dentro de ella.
   Fuera de la carpeta (la zona en el almacén del navegador), ninguna. */
async function araRutaAsa(fh) {
  try {
    if (!fh || typeof DWC === 'undefined' || DWC.estado !== 'abierta' || !DWC.dir || !DWC.ruta || !DWC.dir.resolve) return '';
    const l = await DWC.dir.resolve(fh);
    return l && l.length ? DWC.ruta + '/' + l.join('/') : '';
  } catch (e) { return ''; }
}
/* La zona donde se escribe un audio para ARA: la de la sesión si está en la
   carpeta de DAWning (la única que tiene ruta en el disco); si no —la zona se
   eligió antes de abrirse la carpeta, en el almacén del navegador, o es una
   carpeta de trabajo de fuera—, la misma zona de la sesión dentro de
   Temporales. Mientras la carpeta no esté abierta y con su ruta, ninguna. */
async function araZona() {
  if (typeof DWC === 'undefined' || DWC.estado !== 'abierta' || !DWC.dir || !DWC.ruta) return null;
  const s = await clipZonaSes(false);
  if (s && await araRutaAsa(s)) return s;
  const t = await dwcZona();
  if (!t) return null;
  try { const z = await t.getDirectoryHandle('zona', { create: true }); clipZonaCerrojo(); return await z.getDirectoryHandle(CLIP_SES, { create: true }); }
  catch (e) { return null; }
}
/* Lo que todavía no está —el audio descodificándose, la carpeta sin ruta al
   arrancar— se vuelve a probar al cabo de este rato (`otra`), y no cuenta
   como «sin archivo». */
const ARA_OTRA_MS = 1000;
const araOtra = r => !!(r && r.e && r.otra);
function araRuta(id) {
  const ya = ARA_RUTAS.get(id);
  if (ya && !(araOtra(ya) && Date.now() >= ya.otra)) return ya.espera || Promise.resolve(ya);
  const x = { espera: null };
  ARA_RUTAS.set(id, x);
  x.espera = (async () => {
    const N = typeof window !== 'undefined' ? window.dawningNativo : null, b = BUFFERS.get(id);
    if (!N || !N.rutaDe) return { e: 'sin audio' };
    if (!b) return { e: 'sin audio', otra: Date.now() + ARA_OTRA_MS };
    const d = b.disco, f = d && d.f;
    if (f && f.grab && !f.base) {
      if (ARA_GRAB == null) { try { ARA_GRAB = ((await N.carpeta.info()) || {}).grabaciones || ''; } catch (e) { ARA_GRAB = ''; } }
      if (ARA_GRAB) return { ruta: ARA_GRAB + '/' + f.grab };
    }
    if (f && !f.__remoto) { let r = ''; try { r = N.rutaDe(f) || ''; } catch (e) { globalThis.calla?.(e) } if (r) return { ruta: r }; }
    /* a la zona de trabajo, una vez */
    const z = await araZona();
    if (!z) return { e: 'sin zona', otra: Date.now() + ARA_OTRA_MS };
    const nombre = 'ara-' + String(id).replace(/[^\w.-]/g, '_') + '.wav';
    let file = null, asa = null;
    if (f) {
      const fh = await z.getFileHandle(nombre, { create: true }), w = await fh.createWritable();
      try { if (f.stream) await f.stream().pipeTo(w); else { await w.write(await f.arrayBuffer()); await w.close(); } }
      catch (e) { try { await w.abort(); } catch (e2) { globalThis.calla?.(e2) } throw e; }
      file = await fh.getFile(); asa = fh;
    } else {
      const r = await clipDiscoEscribir(z, nombre, b);
      if (!r) return { e: 'demasiado largo' };
      file = r.f; asa = r.h;
    }
    let r = ''; try { r = N.rutaDe(file) || ''; } catch (e) { globalThis.calla?.(e) }
    if (!r) r = await araRutaAsa(asa);
    return r ? { ruta: r } : { e: 'sin ruta' };
  })().catch(e => ({ e: String(e && e.message || e) }));
  return x.espera.then(r => { ARA_RUTAS.set(id, r); return r; });
}
/* Antes de exportar o congelar: las rutas de los audios de las pistas con ARA. */
async function araPreparar() {
  /* EL TALLER de DUSKing no tiene motor que suene: exporta con el nativo igual. */
  if (typeof ctx === 'undefined' || !ctx || !(ctx.__nativo || (TALLER && exportarConMotor())) || typeof P === 'undefined' || !P) return;
  const ids = new Set();
  for (const t of P.tracks || []) {
    if (t.type !== 'audio') continue;
    let si = false;
    devsRecorrer(t, d => { if (d.type === 'plugin' && +(d.params || {}).ara > 0.5 && araPista(d, P)) { si = true; return true; } });
    if (si) (t.clips || []).forEach(c => { if (c && c.bufId && !c.mute) ids.add(c.bufId); });
  }
  await Promise.all([...ids].map(araRuta));
}

/* Lo que lleva el inicio del ayudante (`plConstruir`): nada si no va con
   ARA; `{}` (el sondeo) en directo; el modelo entero y el archivo al exportar. */
function araInicio(cx, host, dev, h) {
  if (!dev || !araPista(dev, host && host.P)) return undefined;
  const p = dev.params || {};
  Object.assign(h, { _ara: true, _araHost: host, _araCtx: cx, _araDev: dev, _araListo: false, _arcUlt: p.arc || '' });
  if (!esFueraDeLinea(cx)) {
    h._arcPend = !!p.arc;
    /* si ya se sabe que tiene ARA, las rutas se van preparando mientras carga */
    if (+p.ara > 0.5) { const x = araModelo(dev, host); if (x) x.faltan.forEach(id => araRuta(id)); }
    return {};
  }
  h._arcPend = false;
  const x = araModelo(dev, host);
  return Object.assign({}, x ? x.m : {}, p.arc ? { archivo: p.arc } : {});
}
/* El modelo al ayudante, si ha cambiado (o `forzar`). El archivo va con el
   primero que está completo. */
function araMandar(h, forzar) {
  if (!h || !h._ara || !h._araListo || !h.node || esFueraDeLinea(h._araCtx)) return;
  const dev = h._dev || h._araDev, v = PL_VIVO.get(dev.id) || {};
  if (!v.ara) return;
  const x = araModelo(dev, h._araHost);
  if (!x) return;
  x.faltan.forEach(id => araRuta(id));
  const espera = x.faltan.some(id => { const r = ARA_RUTAS.get(id); return !r || r.espera || araOtra(r); });
  const sinRuta = x.faltan.filter(id => { const r = ARA_RUTAS.get(id); return r && r.e && !araOtra(r); }).length;
  if (sinRuta !== (v.araSinRuta || 0)) { v.araSinRuta = sinRuta; plRepintar(); }
  const firma = JSON.stringify(x.m), arc = h._arcPend && !espera;
  if (forzar || arc || firma !== h._araFirma) {
    h._araFirma = firma;
    const o = Object.assign({ o: 'ara' }, x.m);
    if (arc) { o.archivo = h._arcUlt || ''; h._arcPend = false; }
    h.node.port.postMessage(o);
  }
  /* los clips seleccionados de la pista, a su ventana */
  if (typeof V !== 'undefined' && V && V.sel) {
    const ids = (x.t.clips || []).filter(c => c && V.sel.has(c.id)).map(c => String(c.id)), k = ids.join('\n');
    if (forzar || k !== h._araSel) { h._araSel = k; h.node.port.postMessage({ o: 'ara_sel', clips: ids }); }
  }
}
function araMirar() {
  if (typeof E === 'undefined' || !E || !E.nodes || typeof ctx === 'undefined' || !ctx || !ctx.__nativo) return;
  const uno = a => { if (a && a._ara) araMandar(a, false); };
  E.nodes.forEach(h => asasRecorrer(asasCanal(h), uno));
}
var ARA_RELOJ = ARA_RELOJ || (plHay() ? setInterval(() => { try { araMirar(); } catch (e) { console.error(e); } }, ARA_MIRAR_MS) : 0);

/* El ayudante está listo (`plLlega`): ¿tiene ARA? Entonces, el modelo. */
function araListo(h, dev, m, cx) {
  if (!h || !h._ara) return;
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  Object.assign(v, { ara: m.ara || null, araLic: !!m.ara_lic, araAn: {}, araAviso: '', araN: null });
  if (!m.ara) return;
  if (!(+dev.params.ara > 0.5)) dev.params.ara = 1;      // se sabe que lo tiene: sin paso de deshacer
  if (esFueraDeLinea(cx)) return;
  h._araListo = true;
  araMandar(h, true);
}
/* El nodo nuevo se ha enganchado a un ayudante que ya estaba (al
   reconstruir): ya tiene su documento con lo editado, el archivo no se pone. */
function araEnganchado(h, dev, cx) {
  if (!h || !h._ara || esFueraDeLinea(cx) || !(PL_VIVO.get(dev.id) || {}).ara) return;
  h._araListo = true; h._arcPend = false;
  araMandar(h, true);
}
/* Deshacer: el estado y el archivo de ARA, juntos (los dos cambian a la vez). */
function araPoner(h, node) {
  if (h._araPoner) return;
  h._araPoner = true;
  Promise.resolve().then(() => {
    h._araPoner = false;
    node.port.postMessage(Object.assign({ o: 'poner', b64: h._estUlt || '' }, h._arcUlt ? { ara: h._arcUlt } : {}));
  });
}
/* Lo que cuenta su documento. */
function araLlega(h, dev, m, cx, v) {
  const fuera = esFueraDeLinea(cx);
  switch (m.t) {
    case 'ara': if (!fuera) { v.araN = { clips: m.clips | 0, suenan: m.suenan | 0 }; plRepintar(); } return;
    case 'ara_aviso':
      console.warn('ARA · ' + ((dev.params || {}).pn || 'Plugin') + ': ' + m.e);
      if (!fuera) { v.araAviso = String(m.e || ''); plRepintar(); }
      return;
    case 'ara_analisis': {
      if (fuera) return;
      const an = v.araAn || (v.araAn = {});
      if (m.e === 'acaba') delete an[m.f]; else an[m.f] = Math.round(+m.v || 0);
      plRepintar();
      return;
    }
    case 'ara_lic': v.araLic = !!m.v; plRepintar(); return;
    case 'ara_pide': if (!fuera) araPide(m); return;
    default: return;
  }
}
/* El plugin pide mover el transporte (desde su ventana). */
function araPide(m) {
  if (typeof E === 'undefined' || !E) return;
  const pulso = s => Math.max(0, tempoS2B(Math.max(0, +s || 0)));
  switch (m.que) {
    case 'tocar': if (!E.playing) play(); break;
    case 'parar': if (E.playing) stop(); break;
    case 'ir': E.startBeat = pulso(m.s); if (E.playing) play(); else setPlayhead(); break;
    case 'ciclo': {
      const a = pulso(m.s), z = pulso((+m.s || 0) + (+m.dur || 0));
      if (z > a + 1e-6) { H.push(); P.loop.a = a; P.loop.b = z; renderAll(); }
      break;
    }
    case 'bucle': if (!!m.v !== !!P.loop.on) { P.loop.on = !!m.v; $('#bLoop').classList.toggle('on', P.loop.on); renderRuler(); } break;
  }
}
/* Volver a cargarlo, con ARA o sin él: el ayudante se cierra (lo que diga ya
   no cuenta: `_araSale`) y, cuando se ha ido, se reconstruye; el nodo nuevo
   lanza otro. Se espera al `fin`: uno que aún no se ha ido se volvería a
   enganchar. */
function araRecargar(dev, h) {
  if (typeof E === 'undefined' || !E || typeof ctx === 'undefined' || !ctx || !ctx.__nativo) return;
  h = h || manejadorDe(dev);
  let hecho = false;
  const sigue = () => { if (hecho) return; hecho = true; PL_VIVO.delete(dev.id); E.rebuild(); renderAll(); };
  if (!h || !h.node) { sigue(); return; }
  h._araSale = sigue;
  h.node.port.postMessage({ o: 'salir' });
  setTimeout(sigue, 4000);
}

/* Su parte del panel del plugin: el interruptor, la licencia y cómo va. */
function araPanel(dev, v, nat) {
  const p = dev.params || {};
  if (dev.type !== 'plugin' || !(v.ara || +p.ara > 0.5)) return null;
  const caja = el('div', ''), bar = el('div', 'swbar'), no = +p.arn > 0.5;
  const b = el('button', 'sw' + (no ? '' : ' on'), no ? 'ARA · NO' : 'ARA · SÍ');
  b.title = T('Con ARA, el plugin lee los clips de la pista y suena en su sitio; sin ARA, es un efecto normal');
  b.disabled = !nat;
  b.onclick = () => {
    H.push(T('ARA del plugin'));
    dev.params.arn = no ? 0 : 1;
    araRecargar(dev);
    if (typeof marcarModificado === 'function') marcarModificado();
  };
  bar.appendChild(b);
  if (!no && v.ara && !v.araLic) {
    const r = el('button', 'sw', 'LICENCIA…');
    r.title = T('Abre el registro del plugin, para darle su licencia');
    r.onclick = () => { const h = manejadorDe(dev); if (h && h.node) h.node.port.postMessage({ o: 'ara_licencia' }); };
    bar.appendChild(r);
  }
  caja.appendChild(bar);
  if (no || !v.ara) return caja;
  const l = [];
  if (v.araN) l.push(T('ARA: {n} clips de la pista').replace('{n}', v.araN.clips));
  const an = Object.values(v.araAn || {});
  if (an.length) l.push(T('analizando') + ' ' + Math.min(...an) + ' %');
  if (!v.araLic) l.push(T('sin licencia'));
  if (v.araSinRuta) l.push(T('{n} audios sin archivo en el disco: hace falta la carpeta de DAWning').replace('{n}', v.araSinRuta));
  if (l.length) { const x = elx('div', 'note2', ''); x.textContent = l.join(' · '); caja.appendChild(x); }
  if (v.araAviso) { const x = elx('div', 'note2', ''); x.textContent = T('ARA avisa') + ': ' + v.araAviso; caja.appendChild(x); }
  return caja;
}

})(); // ── fin de los nombres propios
