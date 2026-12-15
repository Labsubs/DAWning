/* ============================================================================
   RACKS · LA CADENA MIDI DE CADA RAMA (fase 8, 16-nov-2026)
   En una Cadena de instrumentos cada rama puede llevar su propia cadena MIDI
   (`rm.midiChain`) delante de su instrumento: un arpegiador en el bajo y
   acordes en el pad. El orden es el de una pista partida en varias: la cadena
   MIDI de la pista → la transposición → la ZONA de la rama → la
   cadena MIDI de la rama → su instrumento. La zona mira la nota que ENTRA en
   la rama: lo que un arpegiador o un Chordie saquen de ella suena aunque se
   salga de la zona.
   Con alguna rama con cadena MIDI, el reparto lo hace el motor
   (`rackMidiReparto`) y toca cada instrumento con `noteOnRama`; sin ninguna,
   todo sigue como antes (el `noteOn` de la Cadena reparte por zonas). Lo
   mismo al tocar en vivo (EL TECLADO POR LA CADENA MIDI). Los dispositivos MIDI
   no tienen nodo: el motor los lee del modelo en cada pulso, como los de la
   pista, y sus carriles van por id.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rackMidiRamas, rackMidiMirada, rackMidiReparto, rackInstConstruir, rackReId, rackPresetCadena, rackFabConstruir, rackPresetPoner });
Object.defineProperties(globalThis, { RACK_SC_PERDIDAS: { get: () => RACK_SC_PERDIDAS, set: v => { RACK_SC_PERDIDAS = v; }, enumerable: true, configurable: true }, RACK_FAB: { get: () => RACK_FAB, enumerable: true, configurable: true } });
/* Las cadenas MIDI activas de las ramas de la Cadena de instrumentos de una
   pista, o null si ninguna rama lleva. `conAuto(d)`: si un apagado tiene su
   encendido automatizado (el del motor que planifica); `vivo`: sin generadores ni monitores, como
   `vivoCadena`. */
function rackMidiRamas(t, conAuto, vivo) {
  const rk = rackInstDe(t); if (!rk) return null;
  const fxR = devRamas(rk).map(rm => (rm.midiChain || []).filter(d => MIDIFX[d.type]
    && (d.on !== false || (conAuto && conAuto(d)))
    && (!vivo || (d.on !== false && !MIDIFX[d.type].gen && d.type !== 'monitor'))));
  return fxR.some(l => l.length) ? { rk, fxR } : null;
}
/* Cuánto mirar hacia atrás por las ramas (los arpegiadores, como en la pista). */
function rackMidiMirada(t, rr, a) {
  let m = 0;
  rr.fxR.forEach(l => { if (l.length) m = Math.max(m, arpMirada(t, l, a)); });
  return m;
}
/* Las notas de cada rama en [pbA, pbB). `notas`: las de la pista ya pasadas
   por su cadena y transpuestas, con su margen hacia atrás; `sel(n)`: el
   `auto(d)`: el dispositivo como suena en el pulso. */
function rackMidiReparto(rr, notas, pbA, pbB, auto, P2) {
  return devRamas(rr.rk).map((rm, i) => {
    let ns = notas.filter(n => rackInstToca(rm, n.p, n.v));
    (rr.fxR[i] || []).forEach(d => {
      const dd = auto(d);
      if (!dd || dd.on === false) return;       // puenteado en este pulso: pasan tal cual
      ns = MIDIFX[d.type].fn(dd, ns, pbA, pbB, P2) || [];
    });
    return ns.filter(n => n.abs >= pbA - 1e-9 && n.abs < pbB - 1e-9);   // ver «(6h) La ventana» en `notaGolpes`
  });
}

function rackInstConstruir(ctx, host, dev) {
  const out = ctx.createGain(), hijos = [], vias = [], insts = [];
  const vivo = !esFueraDeLinea(ctx);
  const conRetardo = !!(host && host.pdcNodo) && rackLat(dev, ctx.sampleRate, latTopeDev) > 0;
  devRamas(dev).forEach(rm => {
    const ent = ctx.createGain();
    let ins = null;
    if (rm.inst && INSTS[rm.inst.type] && !INSTS[rm.inst.type].esRack) {
      try { ins = instMontar(ctx, host, rm.inst); } catch (e) { ins = null; }
      if (ins) { ins.out.connect(ent); hijos.push(ins); }
    }
    insts.push({ id: rm.id, ins });
    let last = ent;
    (rm.chain || []).forEach(d => { if (DEVICES[d.type]) last = host.insertDevice(d, last, hijos); });
    if (conRetardo) { const id = rm.id, nd = host.pdcNodo(p => (p.rama && p.rama.get(id)) || 0); last.connect(nd); last = nd; }
    const g = ctx.createGain(), pan = ctx.createStereoPanner();
    last.connect(g); g.connect(pan); pan.connect(out);
    vias.push({ id: rm.id, g, pan });
  });
  const notas = new Map();
  let nk = 0;
  const b = {
    out, node: out, hijos, _vias: vias,
    noteOn(t, p, v) {
      const d = b._dev || dev, ks = [];
      devRamas(d).forEach(rm => {
        const x = insts.find(q => q.id === rm.id);
        if (!x || !x.ins || !rackInstToca(rm, p, v)) return;
        const k = x.ins.noteOn(t, p, v);
        if (k != null) ks.push([x.ins, k]);
      });
      if (!ks.length) return null;
      const key = 'rk' + (++nk);
      notas.set(key, ks);
      return key;
    },
    /* La rama `i` sola, sin zona: el motor ya la ha mirado antes
       de su cadena MIDI (RACKS · LA CADENA MIDI DE CADA RAMA). */
    noteOnRama(i, t, p, v) {
      const rm = devRamas(b._dev || dev)[i];
      const x = rm && insts.find(q => q.id === rm.id);
      if (!x || !x.ins) return null;
      const k = x.ins.noteOn(t, p, v);
      if (k == null) return null;
      const key = 'rk' + (++nk);
      notas.set(key, [[x.ins, k]]);
      return key;
    },
    noteOff(t, key) {
      const ks = notas.get(key); if (!ks || ks.fin) return;
      /* No se borra aún: la expresión de la nota (mpeMandar) llega después de
         programar su final, con tiempos de antes de él. */
      ks.fin = true;
      setTimeout(() => notas.delete(key), Math.max(0, t - ctx.currentTime) * 1000 + 1000);
      ks.forEach(([ins, k]) => { try { ins.noteOff(t, k); } catch (e) { globalThis.calla?.(e) } });
    },
    expr(tt, key, k, v) {
      const ks = notas.get(key); if (!ks) return;
      ks.forEach(([ins, kk]) => { if (ins.expr) { try { ins.expr(tt, kk, k, v); } catch (e) { globalThis.calla?.(e) } } });
    },
    panic() { notas.clear(); insts.forEach(x => { if (x.ins && x.ins.panic) try { x.ins.panic(); } catch (e) { globalThis.calla?.(e) } }); },
    preview(nota) { const t = ctx.currentTime + 0.01, k = b.noteOn(t, nota, 110); if (k != null) b.noteOff(t + 0.4, k); },
    /* Las macros son suyas; lo demás —el tempo, la rueda de
       modulación, el bend, el reinicio de los LFO— es de sus instrumentos. */
    set(k, v, t) {
      const m = /^m(\d+)$/.exec(k);          // también m10…m12 (RACKS · DOCE MACROS)
      if (m) { if (vivo) RK_VIVO.set(dev.id + ':' + (+m[1] - 1), clamp((+v || 0) / 100, 0, 1)); return; }
      insts.forEach(x => { if (x.ins && x.ins.set) { try { x.ins.set(k, v, t); } catch (e) { globalThis.calla?.(e) } } });
    },
    setBuffers(bufs) {
      insts.forEach(x => {
        if (!x.ins) return;
        const dv = x.ins._dev;
        if (dv && dv.sampleBufId && bufs && bufs.has(dv.sampleBufId)) x.ins.buf = clipDiscoInst(bufs.get(dv.sampleBufId), dv.sampleBufId);
        if (x.ins.setBuffers) x.ins.setBuffers(bufs);
      });
    },
    mezcla(deGolpe) {
      const dv = b._dev || dev;
      if (b._macDev && b._macDev !== dv && (rackAsig(dv).length || rackAsig(b._macDev).length) && host && host.modOlvidar) host.modOlvidar();
      b._macDev = dv;
      const gs = rackGanancias(dv), t = ctx.currentTime;
      const pon = (p, v) => {
        if (deGolpe || (host && host.offline) || !p.setTargetAtTime) { try { p.cancelScheduledValues(0); } catch (e) { globalThis.calla?.(e) } p.value = v; }
        else p.setTargetAtTime(v, t, 0.006);
      };
      vias.forEach(v => { const x = gs.find(q => q.id === v.id); if (x) { pon(v.g.gain, x.g); pon(v.pan.pan, x.pan); } });
    },
    retune() { hijos.forEach(h => { if (h.retune) h.retune(); }); },
    transporte(a) {
      const base = a.t - (b._pdcOff || 0);
      hijos.forEach(h => { if (h.transporte) { try { h.transporte(Object.assign({}, a, { t: base + (h._pdcOff || 0) })); } catch (e) { globalThis.calla?.(e) } } });
    },
    segmento(o) { hijos.forEach(h => { if (h.segmento) h.segmento(o); }); },
    soltarFuturo(t) { hijos.forEach(h => { if (h.soltarFuturo) h.soltarFuturo(t); }); }
  };
  b.mezcla(true);
  return b;
}

/* ============================================================================
   RACKS · LOS PRESETS DE UNA CADENA (fase 5, 16-nov-2026)
   El preset de una Cadena —de efectos o de instrumentos— es la Cadena ENTERA:
   sus macros (los parámetros, como cualquier preset), y en `cadena` sus ramas
   con todo lo de dentro, las asignaciones de las macros y sus nombres. Va por
   la misma puerta que los demás (banner PRESETS): guardar, los de fábrica, los
   tuyos, soltar del navegador.
   LOS DESTINOS son RELATIVOS a la Cadena: al ponerla, todo lo de dentro recibe
   ids nuevos (`rackReId`) y las asignaciones de las macros y las rutas de los
   moduladores de dentro que apuntan dentro se van con ellos. Lo que apunta
   FUERA de la Cadena —un modulador de dentro que mueve algo de la pista— se
   guarda por tipo y mando (`@filter:freq`), como en el preset de un
   modulador suelto. La cadena lateral de lo de dentro no viaja.
   Un archivo viejo pasa por `migrarProyecto` con todo lo de dentro.
   El BANCO DE FÁBRICA de Cadenas (`RACK_FAB`) se escribe aquí a mano —no sale
   de `_fuentes/presets`, que sólo sabe de parámetros—: cada preset lleva su
   receta (`ramas` con sus dispositivos como [tipo, lo que cambia], y las
   asignaciones como [rama, dispositivo o 'i', mando]), y se monta al ponerlo.
   ========================================================================== */
/* Ids nuevos para lo de dentro: una copia (⌥ al arrastrar) o un preset no
   pueden compartir ids con el original. Las asignaciones de las macros y las
   rutas de los moduladores de dentro que apuntan dentro se van con ellos. */
function rackReId(d, mapa) {
  const arriba = !mapa; mapa = mapa || new Map();
  const re = x => { const n = uid('d'); mapa.set(x.id, n); x.id = n; rackReId(x, mapa); };
  devRamas(d).forEach(rm => {
    rm.id = uid('r');
    (rm.chain || []).forEach(re);
    (rm.midiChain || []).forEach(re);
    if (rm.inst) re(rm.inst);
  });
  if (arriba) {
    const lane = v => { const p = autoPartes(v); return p && mapa.has(p.devId) ? autoClave({ id: mapa.get(p.devId) }, p.p) : v; };
    const fija = x => {
      rackAsig(x).forEach(a => { a.d = lane(a.d); });
      const pr = x.params || {};
      Object.keys(pr).forEach(k => { if (/^r\d+d$/.test(k) && typeof pr[k] === 'string') pr[k] = lane(pr[k]); });
      if (x.type === 'randomer' && typeof pr.dest === 'string' && mapa.has(pr.dest)) pr.dest = mapa.get(pr.dest);
    };
    devRamas(d).forEach(rm => devsRecorrer(rm, fija));
    fija(d);
  }
}
/* De la Cadena al preset: `{ ramas, asig, macNom }`, sin lo que es de la
   instancia. `canal` es el de la Cadena, para nombrar por tipo lo de fuera. */
function rackPresetCadena(dev, canal) {
  const c = JSON.parse(JSON.stringify({ ramas: dev.ramas || [], asig: dev.asig || [], macNom: dev.macNom || [], rep: rackRep(dev) || undefined },
    (k, v) => k.startsWith('_') ? undefined : v));
  const dentro = new Set(rackIds(dev));
  const fuera = v => {
    const p = autoPartes(v);
    return p && !dentro.has(p.devId) ? presetDestinoGuardar(v, canal) : v;
  };
  /* RACKS · LAS FUENTES EN EL PRESET (fase 12, 16-nov-2026): la pista que
     dispara la cadena lateral de lo de dentro viaja por su NOMBRE —su id es
     de este proyecto— y al ponerla se busca por él (`rackPresetFuentes`). */
  const fuentes = (typeof P !== 'undefined' && P) ? (P.tracks || []).concat(P.returns || []) : [];
  c.ramas.forEach(rm => devsRecorrer(rm, d => {
    const fte = d.sc != null ? fuentes.find(x => x.id === d.sc) : null;
    if (fte && fte.name) d.scNom = fte.name; else delete d.scNom;
    delete d.sc; delete d.pre;
    const pr = d.params || {};
    (PRESET_INSTANCIA[d.type] || []).forEach(k => { delete pr[k]; });
    if (pr.pads && typeof pr.pads === 'object')
      Object.values(pr.pads).forEach(pd => { if (pd && typeof pd === 'object') PRESET_PAD_INSTANCIA.forEach(k => { delete pd[k]; }); });
    Object.keys(pr).forEach(k => { if (/^r\d+d$/.test(k) && typeof pr[k] === 'string') pr[k] = fuera(pr[k]); });
    if (d.type === 'randomer' && pr.dest && !dentro.has(pr.dest)) {
      const x = devPorId(canal && canal.t ? canal.t : canal, pr.dest);
      pr.dest = x ? '@' + x.type : '';
    }
  }));
  return c;
}
/* Lo de dentro de un preset de archivo, por la migración de un proyecto. */
function rackPresetMigrar(tipo, ramas, formato) {
  const inst = !!INSTS[tipo];
  const d = { id: 'preset', type: tipo, on: true, params: {}, ramas: presetCopia(ramas || []) };
  const t = newTrack(inst ? 'midi' : 'audio', 'preset', 0);
  if (inst) t.inst = d; else t.chain = [d];
  const j = { dawning: formato || DAWNING_FORMATO, project: { tracks: [t], returns: [], master: { vol: 0, chain: [] } } };
  try { migrarProyecto(j); } catch (e) { globalThis.calla?.(e) }
  const fin = inst ? t.inst : t.chain[0];
  return fin && fin.type === tipo ? devRamas(fin) : devRamas(d);
}
/* La receta de un preset de fábrica, montada: dispositivos nuevos con lo que
   cambia encima, y las asignaciones apuntando a ellos. */
function rackFabConstruir(spec) {
  /* [tipo, lo que cambia, preset de fábrica]: con el tercero, el dispositivo
     parte de ese preset de PRESETS_FAB (por su nombre en castellano) y lo que
     cambia va encima; sin cambios, se queda con el nombre del preset en la
     cabecera (PRESETS · DUB TECHNO, AMBIENT Y DRONE). */
  const mk = ([tipo, pr, pre, cad]) => {
    const d = newDevice(tipo);
    /* CADENAS DE INSTRUMENTOS · 12-DIC (2026): una Cadena de efectos dentro de
       la rama —para los repartos—, con un preset de RACK_FAB.rack por su
       nombre o con su receta como cuarto elemento. */
    if (tipo === 'rack') {
      const fr = pre && typeof RACK_FAB !== 'undefined' && (RACK_FAB.rack || []).find(r => r[0] === pre);
      if (fr) Object.assign(d.params, presetCopia(fr[3] || {}));
      Object.assign(d.params, presetCopia(pr || {}));
      const rc = cad || (fr && fr[6]);
      if (rc) {
        const c = rackFabConstruir(rc);
        d.ramas = c.ramas; d.asig = c.asig; d.macNom = c.macNom.slice(0, RACK_MACROS);
        if (REP_TIPOS.includes(c.rep)) d.rep = c.rep;
      }
      if (fr && !cad && !Object.keys(pr || {}).length) d.pre = { n: fr[0], en: fr[1] };
      return d;
    }
    const f = pre && typeof PRESETS_FAB !== 'undefined' && (PRESETS_FAB[tipo] || []).find(r => r[0] === pre);
    if (f) Object.assign(d.params, presetCopia(f[3] || {}));
    Object.assign(d.params, presetCopia(pr || {}));
    if (f && !Object.keys(pr || {}).length) d.pre = { n: f[0], en: f[1] };
    return d;
  };
  const ramas = (spec.ramas || []).map(r => {
    const rm = rackRamaNueva((r.chain || []).map(mk));
    ['name', 'vol', 'pan', 'mute', 'solo', 'n0', 'n1', 'v0', 'v1'].forEach(k => { if (r[k] != null) rm[k] = r[k]; });
    if (r.inst) rm.inst = mk(r.inst);
    if (r.midi) rm.midiChain = r.midi.map(mk);    // los dispositivos MIDI de la rama (Cadena de instrumentos)
    return rm;
  });
  const asig = (spec.asig || []).map(a => {
    /* [rama, dispositivo, mando], o [rama, dispositivo, [rama, dispositivo], mando]
       para un mando de la Cadena de efectos que va dentro de esa rama
       (CADENAS DE INSTRUMENTOS · 12-DIC): una macro no mueve otra macro. */
    const [ri, di, sub, k0] = a.d, rm = ramas[ri];
    let d = rm && (di === 'i' ? rm.inst : rm.chain[di]), k = sub;
    if (Array.isArray(sub)) { const r2 = d && (d.ramas || [])[sub[0]]; d = r2 && r2.chain[sub[1]]; k = k0; }
    return d ? { m: a.m, d: autoClave(d, k), desde: a.desde == null ? 0 : a.desde, hasta: a.hasta == null ? 100 : a.hasta } : null;
  }).filter(Boolean);
  ramas.forEach(rm => { if (rm.name) rm.name = T(rm.name); });
  return { ramas, asig, macNom: (spec.macNom || []).map(x => T(x)), rep: spec.rep };
}
/* Poner la Cadena de un preset en `dev`: ramas, asignaciones y nombres de las
   macros, todo con ids nuevos. Sin `cadena` no toca nada (los valores
   iniciales de una Cadena son sus macros a 0, no vaciarla). */
function rackPresetPoner(dev, canal, cad, fab, formato) {
  if (!cad || !Array.isArray(cad.ramas) || !cad.ramas.length) return false;
  const c = fab ? rackFabConstruir(cad) : presetCopia(cad);
  if (!fab) c.ramas = rackPresetMigrar(dev.type, c.ramas, formato);
  const tmp = { type: dev.type, ramas: c.ramas, asig: Array.isArray(c.asig) ? c.asig : [] };
  rackReId(tmp);
  /* Lo que apunta fuera, por tipo: el primero de ese tipo en el canal. */
  tmp.ramas.forEach(rm => devsRecorrer(rm, d => {
    const pr = d.params || {};
    Object.keys(pr).forEach(k => { if (/^r\d+d$/.test(k) && typeof pr[k] === 'string' && pr[k][0] === '@') pr[k] = presetDestinoCargar(pr[k], canal, d); });
    if (d.type === 'randomer' && typeof pr.dest === 'string' && pr.dest[0] === '@') pr.dest = presetDestinoCargar(pr.dest, canal, d) || '';
  }));
  rackPresetFuentes(tmp, canal);
  dev.ramas = tmp.ramas; dev.asig = tmp.asig;
  dev.macNom = Array.isArray(c.macNom) ? c.macNom.slice(0, RACK_MACROS) : [];
  dev.ramaSel = 0; dev.macSel = 0;
  if (DEVICES[dev.type]) { if (REP_TIPOS.includes(c.rep)) dev.rep = c.rep; else delete dev.rep; }   // RACKS · LOS REPARTOS
  return true;
}
/* Las fuentes de la cadena lateral de lo de dentro de una Cadena recién
   puesta: cada `scNom` se busca entre las pistas y los retornos del proyecto
   —el nombre exacto, y si no, sin mayúsculas ni acentos—, nunca el propio
   canal (una pista no se dispara a sí misma). Lo que no aparece se queda con
   disparo interno y se apunta en `RACK_SC_PERDIDAS`, que avisa quien la pone. */
let RACK_SC_PERDIDAS = [];
function rackPresetFuentes(rk, canal) {
  RACK_SC_PERDIDAS = [];
  const yo = canal && canal.t ? canal.t : canal;
  const todos = (P.tracks || []).concat(P.returns || []).filter(x => x !== yo);
  const plano = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  devRamas(rk).forEach(rm => devsRecorrer(rm, d => {
    if (d.scNom == null) return;
    const nom = d.scNom; delete d.scNom;
    if (!DEVICES[d.type] || !DEVICES[d.type].sc) return;
    const f = todos.find(x => x.name === nom) || todos.find(x => plano(x.name) === plano(nom));
    if (f) d.sc = f.id;
    else { d.sc = null; RACK_SC_PERDIDAS.push({ dev: d, nombre: nom }); }
  }));
  if (RACK_SC_PERDIDAS.length) {
    const ns = [...new Set(RACK_SC_PERDIDAS.map(x => x.nombre))];
    toast(T('Cadena lateral sin su pista: {x}. Esos dispositivos se quedan con disparo interno.').replace('{x}', ns.map(x => '«' + x + '»').join(', ')), 5000);
  }
}
/* EL BANCO DE FÁBRICA. Como `PRESETS_FAB`: [nombre, en inglés, categoría,
   parámetros (las macros), descripción, en inglés] y, detrás, la receta. */
/* PRESETS · MPE, CADENAS Y EFECTOS (22-nov-2026): las tandas nuevas, al final de cada lista. */
const RACK_FAB = {
  rack: [
    ['Compresión en paralelo', 'Parallel compression', 'Bus', { m1: 50 },
      'La señal seca y una copia muy comprimida, sumadas: pegada sin perder los picos. MEZCLA sube la comprimida.',
      'The dry signal and a heavily compressed copy, summed: punch without losing the peaks. MIX raises the compressed one.',
      { ramas: [{ name: 'Seca' }, { name: 'Aplastada', chain: [['comp', { th: -38, ratio: 12, atk: 0.002, rel: 0.12, mk: 12 }], ['util', {}]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: -100, hasta: 0 }], macNom: ['Mezcla'] }],
    ['Reverb en paralelo', 'Parallel reverb', 'Espacio', { m1: 40, m2: 50 },
      'Una sala entera en su propia rama, sin seco, al lado de la señal limpia. ESPACIO sube la sala y TAMAÑO la agranda.',
      'A whole room in its own branch, fully wet, next to the clean signal. SPACE raises the room and SIZE makes it bigger.',
      { ramas: [{ name: 'Seca' }, { name: 'Sala', chain: [['reverb', { mix: 1, size: 3, decay: 3.5 }], ['util', {}]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: -100, hasta: 0 }, { m: 1, d: [1, 0, 'size'], desde: -30, hasta: 30 }], macNom: ['Espacio', 'Tamaño'] }],
    ['Graves y agudos', 'Lows and highs', 'Distorsión', { m1: 50, m2: 50 },
      'Parte la señal en 250 Hz: los graves limpios y los agudos saturados. BRILLO satura los agudos; GRAVES sube o baja los de abajo.',
      'Splits the signal at 250 Hz: clean lows and saturated highs. BRIGHTNESS drives the highs; LOWS raises or lowers the bottom.',
      { ramas: [{ name: 'Graves', chain: [['filter', { type: 'lowpass', freq: 250 }], ['util', {}]] },
                { name: 'Agudos', chain: [['filter', { type: 'highpass', freq: 250 }], ['sat', { drive: 0.4 }]] }],
        asig: [{ m: 0, d: [1, 1, 'drive'], desde: -40, hasta: 60 }, { m: 1, d: [0, 1, 'gain'], desde: -50, hasta: 50 }], macNom: ['Brillo', 'Graves'] }],
    ['Eco a dos lados', 'Two-sided echo', 'Ecos', { m1: 50, m2: 50 },
      'La seca en el centro, un eco a corcheas a la izquierda y otro a negras a la derecha. ECOS los sube; REPETICIONES alarga las dos colas.',
      'The dry signal in the centre, an eighth-note echo on the left and a quarter-note one on the right. ECHOES raises them; REPEATS lengthens both tails.',
      { ramas: [{ name: 'Seca' }, { name: 'Izquierda', pan: -100, chain: [['delay', { div: '1/8', fb: 0.35, mix: 1, amp: 0 }], ['util', {}]] },
                { name: 'Derecha', pan: 100, chain: [['delay', { div: '1/4', fb: 0.35, mix: 1, amp: 0 }], ['util', {}]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: -100, hasta: 0 }, { m: 0, d: [2, 1, 'gain'], desde: -100, hasta: 0 },
               { m: 1, d: [1, 0, 'fb'], desde: -30, hasta: 40 }, { m: 1, d: [2, 0, 'fb'], desde: -30, hasta: 40 }], macNom: ['Ecos', 'Repeticiones'] }],
    ['Coro ancho', 'Wide chorus', 'Espacio', { m1: 50 },
      'El centro limpio y dos coros distintos abiertos a los lados. ANCHO hace más hondos los dos.',
      'A clean centre and two different choruses spread to the sides. WIDTH deepens both.',
      { ramas: [{ name: 'Centro' }, { name: 'Izquierda', pan: -100, vol: -6, chain: [['chorus', { rate: 0.5, depth: 0.006, mix: 1 }]] },
                { name: 'Derecha', pan: 100, vol: -6, chain: [['chorus', { rate: 0.7, depth: 0.007, mix: 1 }]] }],
        asig: [{ m: 0, d: [1, 0, 'depth'], desde: -50, hasta: 50 }, { m: 0, d: [2, 0, 'depth'], desde: -50, hasta: 50 }], macNom: ['Ancho'] }],
    /* ---- 17-nov-2026: cadenas de efectos por instrumento, dub techno, ambient y drone ---- */
    ['Batería: bus con paralela', 'Drums: bus with parallel', 'Baterías', { m1: 50, m2: 30, m3: 50 },
      'El bus de batería en serie —EQ abierta, compresor de bus y grano de cinta— y al lado una copia aplastada a lo Nueva York. PEGADA aprieta el compresor, PARALELA sube la aplastada y GRANO satura.',
      'The drum bus in series —open EQ, bus compressor and tape grain— and beside it a New York–style crushed copy. PUNCH pushes the compressor, PARALLEL raises the crushed one and GRAIN saturates.',
      { ramas: [{ name: 'Bus', chain: [['eq4', {}, 'Batería abierta'], ['comp', {}, 'Bus de batería'], ['sat', {}, 'Batería con grano']] },
                { name: 'Paralela', chain: [['comp', {}, 'Batería paralela NY'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [0, 1, 'th'], desde: 20, hasta: -20 }, { m: 1, d: [1, 1, 'gain'], desde: 0, hasta: 50 },
               { m: 2, d: [0, 2, 'drive'], desde: -25, hasta: 35 }], macNom: ['Pegada', 'Paralela', 'Grano'] }],
    ['Batería: breaks de sampler', 'Drums: sampler breaks', 'Lo-fi', { m1: 50, m2: 50 },
      'Un breakbeat por un sampler de doce bits oscuro, a cinta y pegado con el compresor de bus: el sonido de la jungla de los 90. POLVO baja la frecuencia de muestreo y CINTA empuja la cinta.',
      'A breakbeat through a dark twelve-bit sampler, onto tape and glued with the bus compressor: the sound of 90s jungle. DUST lowers the sample rate and TAPE drives the tape.',
      { ramas: [{ name: 'Sampler', chain: [['mycrush', {}, 'S950 oscuro'], ['tapelab', {}, 'Batería a cinta'], ['comp', {}, 'Bus de batería']] }],
        asig: [{ m: 0, d: [0, 0, 'srate'], desde: 30, hasta: -30 }, { m: 1, d: [0, 1, 'drive'], desde: -30, hasta: 30 }], macNom: ['Polvo', 'Cinta'] }],
    ['Batería: sala de dub', 'Drums: dub room', 'Espacio', { m1: 30, m2: 25 },
      'La batería seca y, a los lados, una sala de batería sin graves y un eco de cinta a corcheas, como en una mesa de dub. SALA y ECO suben cada envío.',
      'The dry drums and, beside them, a drum room with no lows and an eighth-note tape echo, as on a dub desk. ROOM and ECHO raise each send.',
      { ramas: [{ name: 'Seca' },
                { name: 'Sala', chain: [['riiiverb', { mix: 1 }, 'Sala de batería'], ['eq4', { hp: 250 }], ['util', { gain: -24 }]] },
                { name: 'Eco', chain: [['dublay', { mix: 100 }, 'Corcheas de cinta'], ['eq4', { hp: 300, lp: 6000 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [2, 2, 'gain'], desde: 0, hasta: 50 }], macNom: ['Sala', 'Eco'] }],
    ['Sinte: ancho y caliente', 'Synth: wide and warm', 'Sintes', { m1: 50, m2: 50 },
      'Un pad o un acorde sin barro, por el coro de un Juno y abierto a los lados, con un punto de cinta: el colchón que no pelea con la voz. ANCHO abre el estéreo y CORO lo hace más hondo.',
      'A pad or chord without mud, through a Juno chorus and spread to the sides, with a touch of tape: the bed that does not fight the vocal. WIDTH opens the stereo and CHORUS deepens it.',
      { ramas: [{ name: 'Sinte', chain: [['eq4', {}, 'Pad sin barro'], ['tapelab', {}, 'Cinta a 7,5 ips'], ['chorus', {}, 'Juno I+II'], ['util', {}, 'Pad más ancho']] }],
        asig: [{ m: 0, d: [0, 3, 'anch'], desde: -40, hasta: 40 }, { m: 1, d: [0, 2, 'mix'], desde: -30, hasta: 30 }], macNom: ['Ancho', 'Coro'] }],
    ['Lead: que corta', 'Lead: cutting', 'Sintes', { m1: 30, m2: 25 },
      'El lead por su tira de canal y, detrás, un eco a corchea con puntillo y una placa en su propia rama: al frente sin quedarse seco. ECO y PLACA suben cada uno.',
      'The lead through its channel strip and, behind it, a dotted-eighth echo and a plate in its own branch: up front without sounding dry. ECHO and PLATE raise each one.',
      { ramas: [{ name: 'Lead', chain: [['strip', {}, 'Lead que corta']] },
                { name: 'Eco', chain: [['delay', { mix: 1 }, 'Corchea con puntillo'], ['eq4', { hp: 400, lp: 7000 }], ['util', { gain: -24 }]] },
                { name: 'Placa', chain: [['riiiverb', { mix: 1 }, 'Placa EMT vocal'], ['eq4', { hp: 300 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [2, 2, 'gain'], desde: 0, hasta: 50 }], macNom: ['Eco', 'Placa'] }],
    ['Guitarra: crunch británico', 'Guitar: British crunch', 'Guitarras', { m1: 50, m2: 30 },
      'Un ampli británico empujado, la EQ que le quita el barro y un slapback corto: la guitarra rítmica de rock. GANANCIA empuja el ampli y ECO sube el slapback.',
      'A pushed British amp, the EQ that takes out the mud and a short slapback: the rock rhythm guitar. GAIN drives the amp and ECHO raises the slapback.',
      { ramas: [{ name: 'Ampli', chain: [['vamp', {}, 'Británico empujado'], ['eq4', {}, 'Eléctrica sin barro']] },
                { name: 'Eco', chain: [['vamp', {}, 'Británico empujado'], ['delay', { mix: 1 }, 'Slapback rockabilly'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [0, 0, 'gan'], desde: -30, hasta: 30 }, { m: 0, d: [1, 0, 'gan'], desde: -30, hasta: 30 },
               { m: 1, d: [1, 2, 'gain'], desde: 0, hasta: 50 }], macNom: ['Ganancia', 'Eco'] }],
    ['Guitarra: ambient', 'Guitar: ambient', 'Guitarras', { m1: 40, m2: 50 },
      'Un ampli limpio con el coro de los 80, y detrás un eco de blancas y una nube de Clouds en ramas aparte: la guitarra que se vuelve paisaje. ECO y NUBE suben cada una.',
      'A clean amp with the 80s chorus, and behind it a half-note echo and a Clouds cloud in separate branches: the guitar that turns into landscape. ECHO and CLOUD raise each one.',
      { ramas: [{ name: 'Ampli', chain: [['vamp', {}, 'Limpio americano'], ['chorus', {}, 'Coro de guitarra 80s']] },
                { name: 'Eco', chain: [['vamp', {}, 'Limpio americano'], ['delay', { mix: 1 }, 'Blancas ambient'], ['util', { gain: -24 }]] },
                { name: 'Nube', chain: [['vamp', {}, 'Limpio americano'], ['cloudverb', { mix: 1 }, 'Guitarra ambiental'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [2, 2, 'gain'], desde: 0, hasta: 50 }], macNom: ['Eco', 'Nube'] }],
    ['Voz: lista para mezclar', 'Vocal: ready to mix', 'Voces', { m1: 30, m2: 20 },
      'La voz por su tira de canal y el desesador, con una placa vocal y un eco a corchea con puntillo en sus ramas, sin graves: la cadena de una voz pop. PLACA y ECO suben cada uno.',
      'The vocal through its channel strip and the de-esser, with a vocal plate and a dotted-eighth echo in their own branches, low-cut: a pop vocal chain. PLATE and ECHO raise each one.',
      { ramas: [{ name: 'Voz', chain: [['strip', {}, 'Voz pop brillante'], ['eqdyn', {}, 'Desesador']] },
                { name: 'Placa', chain: [['eqdyn', {}, 'Desesador'], ['riiiverb', { mix: 1 }, 'Placa vocal suave'], ['eq4', { hp: 300 }], ['util', { gain: -24 }]] },
                { name: 'Eco', chain: [['eqdyn', {}, 'Desesador'], ['delay', { mix: 1 }, 'Corchea con puntillo'], ['eq4', { hp: 400, lp: 6000 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 3, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [2, 3, 'gain'], desde: 0, hasta: 50 }], macNom: ['Placa', 'Eco'] }],
    ['Bajo: distorsión en paralelo', 'Bass: parallel distortion', 'Bajos', { m1: 40, m2: 50 },
      'Parte el bajo en 150 Hz: los graves limpios y comprimidos, y los medios por una distorsión de hierro. MORDIDA sube la distorsión; GRAVES, los de abajo. El sub nunca se ensucia.',
      'Splits the bass at 150 Hz: the lows clean and compressed, the mids through an iron distortion. BITE raises the distortion; LOWS, the bottom. The sub never gets dirty.',
      { ramas: [{ name: 'Graves', chain: [['filter', { type: 'lowpass', freq: 150 }], ['comp', {}, 'Bajo óptico'], ['util', {}, 'Graves en mono']] },
                { name: 'Mordida', chain: [['filter', { type: 'highpass', freq: 150 }], ['jupiter', {}, 'Bajo de hierro'], ['util', { gain: -12 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: -25, hasta: 10 }, { m: 1, d: [0, 2, 'gain'], desde: -15, hasta: 5 }], macNom: ['Mordida', 'Graves'] }],
    ['Eco de dub techno', 'Dub techno echo', 'Ecos', { m1: 35, m2: 50, m3: 20 },
      'La señal seca y, al lado, el eco de cinta de los stabs con su cola de reverb, sin graves y con un paso bajo que se puede cerrar: la mitad del sonido del dub techno. ECO sube la rama, REPETICIONES alarga la cola y OSCURO cierra el filtro.',
      'The dry signal and, beside it, the tape echo for stabs with its reverb tail, low-cut and with a low-pass you can close: half the sound of dub techno. ECHO raises the branch, REPEATS lengthens the tail and DARK closes the filter.',
      { ramas: [{ name: 'Seca' },
                { name: 'Eco', chain: [['eq4', { hp: 300 }], ['dublay', { mix: 100 }, 'Stab de dub techno'], ['riiiverb', { mix: 0.35 }, 'Cola dub'], ['filter', { type: 'lowpass', freq: 6000, mod: 1, drv: 25 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 4, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [1, 1, 'fb'], desde: -25, hasta: 25 },
               { m: 2, d: [1, 3, 'freq'], desde: 0, hasta: -35 }], macNom: ['Eco', 'Repeticiones', 'Oscuro'] }],
    ['Lavado ambient', 'Ambient wash', 'Espacio', { m1: 40, m2: 30, m3: 0 },
      'Lo seco en el centro, una nube larga de Beads y un eco de blancas oscuro en ramas aparte: cualquier sonido se vuelve un fondo de ambient. NUBE y ECO suben cada una; CONGELAR deja la nube sonando sola.',
      'The dry signal in the centre, a long Beads cloud and a dark half-note echo in separate branches: any sound turns into an ambient background. CLOUD and ECHO raise each one; FREEZE leaves the cloud ringing on its own.',
      { ramas: [{ name: 'Seca' },
                { name: 'Nube', chain: [['cloudverb', { mix: 1 }, 'Retorno Beads largo'], ['util', { gain: -24 }]] },
                { name: 'Eco', chain: [['delay', { mix: 1 }, 'Blancas ambient'], ['filter', { type: 'lowpass', freq: 3000 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: 0, hasta: 50 }, { m: 1, d: [2, 2, 'gain'], desde: 0, hasta: 50 },
               { m: 2, d: [1, 0, 'frz'], desde: 0, hasta: 100 }], macNom: ['Nube', 'Eco', 'Congelar'] }],
    ['Resonadores para drone', 'Drone resonators', 'Creativos', { m1: 40, m2: 30 },
      'Lo que entra hace sonar un banco de resonadores en quintas y unas cuerdas simpáticas, que se pierden en una nube: un ruido, una voz o una batería se convierten en drone. RESONADORES y CUERDAS suben cada rama. Afina la nota de los resonadores a la del tema.',
      'Whatever comes in excites a bank of resonators in fifths and some sympathetic strings, lost in a cloud: noise, a voice or drums turn into a drone. RESONATORS and STRINGS raise each branch. Tune the resonators to the key of the track.',
      { ramas: [{ name: 'Seca' },
                { name: 'Resonadores', chain: [['resonix', { mix: 1 }, 'Drone de quintas'], ['cloudverb', { mix: 0.5 }, 'Nube ancha'], ['util', { gain: -24 }]] },
                { name: 'Cuerdas', chain: [['modalic', { mix: 100 }, 'Cuerdas simpáticas'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 35 }, { m: 1, d: [2, 1, 'gain'], desde: 0, hasta: 35 }], macNom: ['Resonadores', 'Cuerdas'] }],
    /* ---- 17-nov-2026, segunda tanda: cadenas creativas ---- */
    ['Shimmer de octava y quinta', 'Octave and fifth shimmer', 'Espacio', { m1: 35, m2: 20, m3: 50 },
      'Lo seco y, a los lados, la señal subida una octava y una quinta, cada una a una nube larga de Beads sin graves: el brillo celestial del shimmer. OCTAVA y QUINTA suben cada rama; COLA alarga la de la octava.',
      'The dry signal and, beside it, the signal shifted up an octave and a fifth, each into a long low-cut Beads cloud: the heavenly glow of shimmer. OCTAVE and FIFTH raise each branch; TAIL lengthens the octave one.',
      { ramas: [{ name: 'Seca' },
                { name: 'Octava', chain: [['varipitch', { st: 12, mez: 100 }], ['cloudverb', { mix: 1 }, 'Retorno Beads largo'], ['eq4', { hp: 400 }], ['util', { gain: -24 }]] },
                { name: 'Quinta', chain: [['varipitch', { st: 7, mez: 100 }], ['cloudverb', { mix: 1 }, 'Nube ancha'], ['eq4', { hp: 500 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 3, 'gain'], desde: 0, hasta: 45 }, { m: 1, d: [2, 3, 'gain'], desde: 0, hasta: 40 },
               { m: 2, d: [1, 1, 't'], desde: -20, hasta: 15 }], macNom: ['Octava', 'Quinta', 'Cola'] }],
    ['Cielo y tierra', 'Sky and earth', 'Espacio', { m1: 40, m2: 50 },
      'Parte la señal en 250 Hz: la tierra, los graves, se queda seca y en su sitio; el cielo, lo de arriba, va por el coro de un Juno a una nube ancha. CIELO sube la nube y HORIZONTE mueve el corte de las dos.',
      'Splits the signal at 250 Hz: the earth, the lows, stays dry and in place; the sky, everything above, goes through a Juno chorus into a wide cloud. SKY raises the cloud and HORIZON moves the split of both.',
      { ramas: [{ name: 'Tierra', chain: [['filter', { type: 'lowpass', freq: 250 }]] },
                { name: 'Cielo', chain: [['filter', { type: 'highpass', freq: 250 }], ['chorus', {}, 'Juno I+II'], ['cloudverb', { mix: 0.45 }, 'Nube ancha']] }],
        asig: [{ m: 0, d: [1, 2, 'mix'], desde: -30, hasta: 35 }, { m: 1, d: [0, 0, 'freq'], desde: -15, hasta: 15 }, { m: 1, d: [1, 0, 'freq'], desde: -15, hasta: 15 }], macNom: ['Cielo', 'Horizonte'] }],
    ['Radio desde otra habitación', 'Radio from another room', 'Lo-fi', { m1: 40, m2: 40 },
      'La banda estrecha de una radio de onda media, grabada en una casete gastada y oída a través de una cabina pequeña: una canción que suena en la casa de al lado. DISTANCIA la aleja y DESGASTE tuerce la cinta.',
      'The narrow band of a medium-wave radio, recorded onto a worn cassette and heard through a small booth: a song playing next door. DISTANCE moves it away and WEAR warps the tape.',
      { ramas: [{ name: 'Radio', chain: [['bandito', {}, 'Radio AM'], ['tapelab', {}, 'Casete gastado'], ['riiiverb', { mix: 0.25 }, 'Cabina']] }],
        asig: [{ m: 0, d: [0, 2, 'mix'], desde: -15, hasta: 40 }, { m: 1, d: [0, 1, 'wdep'], desde: -20, hasta: 40 }], macNom: ['Distancia', 'Desgaste'] }],
    ['Cinta de VHS', 'VHS tape', 'Lo-fi', { m1: 40, m2: 40 },
      'Una pista de vídeo doméstico, el coro de un Juno y un sampler de los 80 de poca memoria: el color de una cinta grabada de la tele. ONDULACIÓN mueve el wow de la cinta y POLVO baja el muestreo.',
      'A home-video audio track, a Juno chorus and a low-memory 80s sampler: the colour of a tape recorded off the TV. WOBBLE moves the tape wow and DUST lowers the sample rate.',
      { ramas: [{ name: 'VHS', chain: [['tapelab', {}, 'Pista de VHS'], ['chorus', {}, 'Juno modo I'], ['mycrush', {}, 'Polvo de sampler']] }],
        asig: [{ m: 0, d: [0, 0, 'wdep'], desde: -20, hasta: 40 }, { m: 1, d: [0, 2, 'srate'], desde: 20, hasta: -55 }], macNom: ['Ondulación', 'Polvo'] }],
    ['Reverso y fantasmas', 'Reverse and ghosts', 'Creativos', { m1: 35, m2: 25 },
      'Lo seco y, al lado, trozos a negras dados la vuelta que se pierden en una nube, y un repetidor que tartamudea de vez en cuando: aparecen sombras de lo que acaba de sonar. FANTASMAS sube los reversos y TARTAMUDEO el repetidor.',
      'The dry signal and, beside it, quarter-note slices played backwards that vanish into a cloud, and a repeater that stutters now and then: shadows of what just played. GHOSTS raises the reverses and STUTTER the repeater.',
      { ramas: [{ name: 'Seca' },
                { name: 'Fantasmas', chain: [['glitch', { mix: 1 }, 'Reverso a negras'], ['cloudverb', { mix: 1 }, 'Nube ancha'], ['util', { gain: -24 }]] },
                { name: 'Tartamudeo', chain: [['bflux', { mix: 1 }, 'Tartamudeo que cae'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 45 }, { m: 1, d: [2, 1, 'gain'], desde: 0, hasta: 45 }], macNom: ['Fantasmas', 'Tartamudeo'] }],
    ['Teléfono a Neptuno', 'Phone call to Neptune', 'Creativos', { m1: 40, m2: 40 },
      'Una línea de teléfono que entra en un delay BBD con el lazo al borde y acaba en una nube a punto de congelarse: un mensaje que llega desde muy lejos. NEPTUNO sube la realimentación y HIELO la nube.',
      'A telephone line feeding a bucket-brigade delay with its loop on the edge, ending in a cloud about to freeze: a message from very far away. NEPTUNE raises the feedback and ICE the cloud.',
      { ramas: [{ name: 'Línea', chain: [['bandito', {}, 'Teléfono'], ['brigadier', {}, 'Cañón de Neptuno'], ['cloudverb', {}, 'A punto de congelar']] }],
        asig: [{ m: 0, d: [0, 1, 'fb'], desde: -15, hasta: 10 }, { m: 1, d: [0, 2, 'mix'], desde: -25, hasta: 25 }], macNom: ['Neptuno', 'Hielo'] }],
    ['Resonadores de madera y metal', 'Wood and metal resonators', 'Creativos', { m1: 35, m2: 25 },
      'Lo que entra golpea una marimba fantasma y una placa metálica afinadas, en ramas aparte: una batería o un ruido sacan notas. MADERA y METAL suben cada una. Afina sus notas a la del tema.',
      'Whatever comes in strikes a ghost marimba and a tuned metal plate, in separate branches: drums or noise start to play notes. WOOD and METAL raise each one. Tune their notes to the key of the track.',
      { ramas: [{ name: 'Seca' },
                { name: 'Madera', chain: [['modalic', { mix: 100 }, 'Marimba fantasma'], ['util', { gain: -24 }]] },
                { name: 'Metal', chain: [['resonix', { mix: 1 }, 'Placa metálica'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: 0, hasta: 40 }, { m: 1, d: [2, 1, 'gain'], desde: 0, hasta: 40 }], macNom: ['Madera', 'Metal'] }],
    ['Destrozo en paralelo', 'Parallel wreckage', 'Distorsión', { m1: 30, m2: 30, m3: 20 },
      'Lo seco intacto y, al lado, una pared de ruido de cuatro bandas reducida a ocho bits, con un paso bajo para domarla: suciedad que se dosifica sin perder el original. DESTROZO sube la rama, BITS quita más y OSCURO cierra el filtro.',
      'The dry signal intact and, beside it, a four-band wall of noise crushed to eight bits, with a low-pass to tame it: dirt you can dose without losing the original. WRECK raises the branch, BITS strips more and DARK closes the filter.',
      { ramas: [{ name: 'Seca' },
                { name: 'Destrozo', chain: [['jupiter', {}, 'Pared de ruido'], ['mycrush', {}, 'Ocho bits'], ['filter', { type: 'lowpass', freq: 6000 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 3, 'gain'], desde: 0, hasta: 40 }, { m: 1, d: [1, 1, 'bits'], desde: 10, hasta: -25 },
               { m: 2, d: [1, 2, 'freq'], desde: 0, hasta: -30 }], macNom: ['Destrozo', 'Bits', 'Oscuro'] }],
    ['Jet de los 70', '70s jet', 'Modulación', { m1: 30, m2: 50 },
      'Un phaser profundo y un flanger en peine estéreo, uno al lado del otro: MEZCLA pasa del uno al otro y RAPIDEZ los acelera a los dos. A medio camino, el despegue de un avión en un disco de los 70.',
      'A deep phaser and a stereo comb flanger side by side: MIX crossfades from one to the other and SPEED speeds both up. Halfway, the take-off of a jet on a 70s record.',
      { ramas: [{ name: 'Phaser', chain: [['desphas', {}, 'Barrido profundo'], ['util', { gain: 4 }]] },
                { name: 'Flanger', chain: [['flangelico', {}, 'Peine estéreo'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [0, 1, 'gain'], desde: 0, hasta: -40 }, { m: 0, d: [1, 1, 'gain'], desde: 0, hasta: 50 },
               { m: 1, d: [0, 0, 'rate'], desde: -20, hasta: 20 }, { m: 1, d: [1, 0, 'rate'], desde: -20, hasta: 20 }], macNom: ['Mezcla', 'Rapidez'] }],
    ['Ordenador de a bordo', 'Onboard computer', 'Voces', { m1: 50, m2: 30, m3: 25 },
      'La voz desplazada en frecuencia, por un anillo que sigue su altura y con un eco en tresillo de un lado a otro: el ordenador de a bordo de una nave de los 70. DESPLAZAMIENTO la aleja de lo humano, ANILLO la vuelve metal y ECO sube las repeticiones.',
      'The voice frequency-shifted, through a ring modulator that follows its pitch and a triplet ping-pong echo: the onboard computer of a 70s spaceship. SHIFT moves it away from human, RING turns it to metal and ECHO raises the repeats.',
      { ramas: [{ name: 'Voz', chain: [['fluxova', {}, 'Voz de ciencia ficción'], ['marps', { mix: 0.5 }, 'Anillo que sigue'], ['delay', { mix: 0.2 }, 'Tresillo ping-pong']] }],
        asig: [{ m: 0, d: [0, 0, 'hz'], desde: -10, hasta: 10 }, { m: 1, d: [0, 1, 'mix'], desde: -30, hasta: 40 },
               { m: 2, d: [0, 2, 'mix'], desde: -15, hasta: 30 }], macNom: ['Desplazamiento', 'Anillo', 'Eco'] }],
    ['Coro de monjes en la catedral', 'Monks in the cathedral', 'Voces', { m1: 35, m2: 30 },
      'Una sola voz y, al lado, el armonizador que la vuelve un coro de monjes y una catedral sin graves: canto llano con una voz. MONJES sube el coro y CATEDRAL el espacio.',
      'A single voice and, beside it, the harmonizer that turns it into a choir of monks and a low-cut cathedral: plainchant from one voice. MONKS raises the choir and CATHEDRAL the space.',
      { ramas: [{ name: 'Voz' },
                { name: 'Monjes', chain: [['gospelia', { mez: 100 }, 'Coro de monjes'], ['util', { gain: -24 }]] },
                { name: 'Catedral', chain: [['reverb', { mix: 1 }, 'Catedral'], ['eq4', { hp: 200 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 1, 'gain'], desde: 0, hasta: 30 }, { m: 1, d: [2, 2, 'gain'], desde: 0, hasta: 30 }], macNom: ['Monjes', 'Catedral'] }],
    ['Muro shoegaze', 'Shoegaze wall', 'Guitarras', { m1: 50, m2: 40, m3: 35 },
      'Un ampli a toda ganancia por el flanger de una Electric Mistress y, al lado, el mismo muro hundido en una nube que ondula: guitarras de My Bloody Valentine. GANANCIA empuja los dos amplis, ONDAS sube el flanger y NUBE la rama de la nube.',
      'An amp at full gain through an Electric Mistress flanger and, beside it, the same wall sunk into an undulating cloud: My Bloody Valentine guitars. GAIN pushes both amps, WAVES raises the flanger and CLOUD the cloud branch.',
      { ramas: [{ name: 'Muro', chain: [['vamp', {}, 'Muro de ganancia'], ['flangelico', {}, 'Mistress de guitarra']] },
                { name: 'Nube', chain: [['vamp', {}, 'Muro de ganancia'], ['cloudverb', { mix: 1 }, 'Cola que ondula'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [0, 0, 'gan'], desde: -25, hasta: 25 }, { m: 0, d: [1, 0, 'gan'], desde: -25, hasta: 25 },
               { m: 1, d: [0, 1, 'mix'], desde: -40, hasta: 20 }, { m: 2, d: [1, 2, 'gain'], desde: 0, hasta: 45 }], macNom: ['Ganancia', 'Ondas', 'Nube'] }],
    ['Batería: almacén de techno', 'Drums: techno warehouse', 'Baterías', { m1: 30, m2: 40 },
      'El bus de batería con un punto de cinta y, al lado, una sala de batería aplastada sin piedad: el bombo y los platos rebotando en las paredes de una nave. SALA sube la sala aplastada y GRANO satura el bus.',
      'The drum bus with a touch of tape and, beside it, a ruthlessly crushed drum room: kick and hats bouncing off the walls of a warehouse. ROOM raises the crushed room and GRAIN saturates the bus.',
      { ramas: [{ name: 'Bus', chain: [['strip', {}, 'Bus de batería'], ['sat', {}, 'Cinta en el bus']] },
                { name: 'Sala', chain: [['riiiverb', { mix: 1 }, 'Sala de batería'], ['comp', {}, 'Sala aplastada'], ['eq4', { hp: 150 }], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 3, 'gain'], desde: 0, hasta: 45 }, { m: 1, d: [0, 1, 'drive'], desde: -25, hasta: 35 }], macNom: ['Sala', 'Grano'] }],
    ['Puerta trance con eco', 'Trance gate with echo', 'Ritmo', { m1: 50, m2: 30 },
      'Una puerta a corcheas que trocea un pad o un acorde y un eco ping-pong a corcheas que rellena los huecos: el pad cortado del trance. PUERTA alarga o acorta cada corte y ECO sube las repeticiones.',
      'An eighth-note gate that chops a pad or chord and an eighth-note ping-pong echo that fills the gaps: the chopped trance pad. GATE lengthens or shortens each chop and ECHO raises the repeats.',
      { ramas: [{ name: 'Puerta', chain: [['bflux', {}, 'Puerta a corcheas'], ['delay', { mix: 0.25 }, 'Ping-pong a corcheas']] }],
        asig: [{ m: 0, d: [0, 0, 'gate'], desde: -30, hasta: 30 }, { m: 1, d: [0, 1, 'mix'], desde: -20, hasta: 30 }], macNom: ['Puerta', 'Eco'] }],
    ['Bajo con muelle de dub', 'Bass with a dub spring', 'Bajos', { m1: 30 },
      'Los graves del bajo, en mono y limpios; por encima de 200 Hz, el muelle de surf de un eco de cinta: el bajo de dub que se estira en el tanque de muelles sin enturbiar el sub. MUELLE sube la rama del muelle.',
      'The bass lows, mono and clean; above 200 Hz, the surf spring of a tape echo: the dub bass that stretches in the spring tank without muddying the sub. SPRING raises the spring branch.',
      { ramas: [{ name: 'Graves', chain: [['filter', { type: 'lowpass', freq: 200 }], ['util', {}, 'Graves en mono']] },
                { name: 'Muelle', chain: [['filter', { type: 'highpass', freq: 200 }], ['dublay', { mix: 100 }, 'Muelle de surf'], ['util', { gain: -24 }]] }],
        asig: [{ m: 0, d: [1, 2, 'gain'], desde: 0, hasta: 45 }], macNom: ['Muelle'] }],
    ['Máster de club', 'Club master', 'Máster', { m1: 40 },
      'Un ecualizador que se adapta a la mezcla, una multibanda de máster y un maximizador de club: la cadena para que una pista aguante en un sistema grande. PEGADA empuja el maximizador.',
      'An EQ that adapts to the mix, a master multiband and a club maximizer: the chain to make a track hold up on a big system. PUNCH pushes the maximizer.',
      { ramas: [{ name: 'Máster', chain: [['eqres', {}, 'Máster transparente'], ['eqdyn', {}, 'Multibanda de máster'], ['maxim', {}, 'Club fuerte']] }],
        asig: [{ m: 0, d: [0, 2, 'thr'], desde: 8, hasta: -12 }], macNom: ['Pegada'] }],
    /* ---- 22-nov-2026: tercera tanda ---- */
    ["Voz: limpieza y brillo", "Vocal: clean and shine", "Voces", {"m1": 50, "m2": 50},
      "Resonancias fuera, óptico suave, aire arriba y desesador: la cadena de voz de todos los días. AIRE y COMP la ajustan.",
      "Resonances out, gentle optical, air on top and de-esser: an everyday vocal chain. AIR and COMP fine-tune it.",
      { ramas: [{"name": "Voz", "chain": [["eqres", {}, "Voz sin aspereza"], ["comp", {}, "Voz óptica suave"], ["eq4", {}, "Voz con aire"], ["eqdyn", {}, "Desesador suave"]]}],
        asig: [{"m": 0, "d": [0, 2, "hiG"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "oRed"], "desde": -15, "hasta": 15}], macNom: ["Aire", "Comp"] }],
    ["Voz: paralelo y placa", "Vocal: parallel and plate", "Voces", {"m1": 40, "m2": 40},
      "La voz con FET, una copia aplastada al lado y una placa de los 70 en su propia rama. PARALELO y PLACA las suben.",
      "The vocal with FET, a squashed copy alongside and a 70s plate in its own branch. PARALLEL and PLATE raise them.",
      { ramas: [{"name": "Seca", "chain": [["comp", {}, "Voz FET clásica"]], "vol": -1.6},
                {"name": "Aplastada", "chain": [["comp", {}, "Voz FET agresiva"], ["util", {}]], "vol": -9.6},
                {"name": "Placa", "chain": [["riiiverb", {}, "Placa de los 70"], ["util", {}]], "vol": -13.6}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [2, 1, "gain"], "desde": -16, "hasta": 24}], macNom: ["Paralelo", "Placa"] }],
    ["Voz: coro de terceras", "Vocal: thirds choir", "Voces", {"m1": 50},
      "La voz al centro y, en otra rama, terceras a los lados con su placa: armonías al instante. CORO las sube.",
      "The voice in the centre and, in another branch, thirds on the sides with their plate: instant harmonies. CHOIR raises them.",
      { ramas: [{"name": "Seca"},
                {"name": "Coro", "chain": [["gospelia", {"mez": 100}, "Terceras a los lados"], ["riiiverb", {"mix": 0.3}, "Placa vocal suave"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -20, "hasta": 20}], macNom: ["Coro"] }],
    ["Voz: radio y eco", "Vocal: radio and echo", "Creativos", {"m1": 40, "m2": 40},
      "La voz por una bocina, un pedal y un eco de cinta: el efecto de radio para un puente. SUCIEDAD aprieta el pedal.",
      "The voice through a horn, a pedal and a tape echo: the radio effect for a bridge. DIRT pushes the pedal.",
      { ramas: [{"name": "Radio", "chain": [["bandito", {}, "Voz en bocina"], ["sat", {}, "Recorte de pedal"], ["dublay", {}, "Voz con eco de cinta"]]}],
        asig: [{"m": 0, "d": [0, 2, "mix"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 1, "drive"], "desde": -12, "hasta": 18}], macNom: ["Eco", "Suciedad"] }],
    ["Batería: bus con sala", "Drums: bus with room", "Baterías", {"m1": 40, "m2": 40},
      "Compresión de bus y cinta, y en paralelo una sala viva: la batería se junta y respira. SALA y CINTA la ajustan.",
      "Bus compression and tape, and a live room in parallel: the drums come together and breathe. ROOM and TAPE adjust it.",
      { ramas: [{"name": "Bus", "chain": [["comp", {}, "Bus de batería"], ["tapelab", {}, "Batería a cinta"]]},
                {"name": "Sala", "chain": [["riiiverb", {"mix": 1}, "Batería en sala"], ["util", {}]], "vol": -10}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 1, "drive"], "desde": -12, "hasta": 18}], macNom: ["Sala", "Cinta"] }],
    ["Batería: Nueva York", "Drums: New York", "Baterías", {"m1": 50},
      "La compresión de Nueva York con un EQ que limpia la copia aplastada: más golpe sin perder los picos.",
      "New York compression with an EQ that cleans up the squashed copy: more punch without losing the peaks.",
      { ramas: [{"name": "Seca", "vol": -2.1},
                {"name": "Aplastada", "chain": [["comp", {}, "Batería paralela NY"], ["eq4", {}, "Bombo sin barro"], ["util", {}]], "vol": -8.1}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -20, "hasta": 20}], macNom: ["Paralelo"] }],
    ["Batería: graves y platos", "Drums: lows and cymbals", "Baterías", {"m1": 50, "m2": 50},
      "Parte en 200 Hz: el bombo recortado abajo y los platos abiertos con un coro suave arriba.",
      "Splits at 200 Hz: the clipped kick below and the cymbals opened with a gentle chorus above.",
      { ramas: [{"name": "Graves", "chain": [["filter", {"type": "lowpass", "freq": 200}], ["sat", {}, "Bombo recortado"]]},
                {"name": "Platos", "chain": [["filter", {"type": "highpass", "freq": 200}], ["eq4", {"hiG": 2, "hiF": 10000}], ["chorus", {"mix": 0.2}, "Coro lento y ancho"]]}],
        asig: [{"m": 0, "d": [0, 1, "drive"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 1, "hiG"], "desde": -15, "hasta": 15}], macNom: ["Graves", "Platos"] }],
    ["Batería: lo-fi en paralelo", "Drums: parallel lo-fi", "Lo-fi", {"m1": 50, "m2": 50},
      "La batería limpia y, al lado, una copia por un S950 y polvo de sampler: grano sin perder pegada.",
      "Clean drums and, alongside, a copy through an S950 and sampler dust: grain without losing punch.",
      { ramas: [{"name": "Seca"},
                {"name": "Lo-fi", "chain": [["mycrush", {}, "S950 oscuro"], ["chompwand", {}, "Polvo de sampler"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -20, "hasta": 20}, {"m": 1, "d": [1, 0, "bits"], "desde": -15, "hasta": 15}], macNom: ["Lo-fi", "Bits"] }],
    ["Batería: tartamudeo", "Drums: stutter", "Ritmo", {"m1": 100, "m2": 50},
      "Redobles, cortes que vuelven y un filtro que se cierra: la batería se rompe al compás. FILTRO a cero la tapa.",
      "Rolls, returning cuts and a closing filter: the drums break up in time. FILTER at zero muffles them.",
      { ramas: [{"name": "Batería", "chain": [["bflux", {}, "Redoble a fusas"], ["glitch", {}, "Déjà vu de compás"], ["filter", {"freq": 20000}, "Batería oscura"]]}],
        asig: [{"m": 0, "d": [0, 2, "freq"], "desde": -60, "hasta": 0}, {"m": 1, "d": [0, 1, "prob"], "desde": -20, "hasta": 20}], macNom: ["Filtro", "Glitch"] }],
    ["Bajo: sub y medios", "Bass: sub and mids", "Bajos", {"m1": 50, "m2": 40},
      "El sub limpio y en mono, y por encima de 120 Hz la distorsión: el bajo se oye en el móvil sin perder el grave.",
      "A clean mono sub and, above 120 Hz, the distortion: the bass reads on a phone without losing the low end.",
      { ramas: [{"name": "Sub", "chain": [["filter", {"type": "lowpass", "freq": 120}], ["util", {}, "Graves mono a 100"]], "vol": -1.6},
                {"name": "Medios", "chain": [["filter", {"type": "highpass", "freq": 120}], ["jupiter", {}, "Bajo de hierro"], ["util", {"anch": -0.3}]], "vol": -1.6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -20, "hasta": 20}, {"m": 1, "d": [1, 1, "mix"], "desde": -16, "hasta": 24}], macNom: ["Medios", "Drive"] }],
    ["Bajo: cinta y válvula", "Bass: tape and valve", "Bajos", {"m1": 40, "m2": 40},
      "Válvula, cinta y óptico en serie: el bajo redondo y quieto de un disco de soul.",
      "Valve, tape and optical in series: the round, steady bass of a soul record.",
      { ramas: [{"name": "Bajo", "chain": [["retramp", {}, "Bajo de válvula"], ["tapelab", {}, "Bajo de cinta"], ["comp", {}, "Bajo óptico"]]}],
        asig: [{"m": 0, "d": [0, 1, "drive"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "gan"], "desde": -12, "hasta": 18}], macNom: ["Cinta", "Válvula"] }],
    ["Bajo: wah y fase", "Bass: wah and phase", "Bajos", {"m1": 50, "m2": 50},
      "Un filtro de sobre y una fase suave: el bajo de funk que habla con cada nota.",
      "An envelope filter and a gentle phaser: funk bass that talks on every note.",
      { ramas: [{"name": "Bajo", "chain": [["filter", {}, "Bajo con sobre"], ["desphas", {}, "Fase de bajo"]]}],
        asig: [{"m": 0, "d": [0, 0, "env"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "mix"], "desde": -20, "hasta": 20}], macNom: ["Sobre", "Fase"] }],
    ["Guitarra: crunch con eco", "Guitar: crunch with echo", "Guitarras", {"m1": 50, "m2": 40},
      "Ampli británico de blues, eco de cinta con puntillo y una sala corta: guitarra de directo.",
      "A British blues amp, dotted tape echo and a short room: a live guitar sound.",
      { ramas: [{"name": "Guitarra", "chain": [["vamp", {}, "Crunch de blues"], ["dublay", {}, "Corchea con puntillo"], ["riiiverb", {}, "Ambiente de guitarra"]], "vol": 5.2}],
        asig: [{"m": 0, "d": [0, 0, "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "mix"], "desde": -16, "hasta": 24}], macNom: ["Ganancia", "Eco"] }],
    ["Guitarra: nube oscura", "Guitar: dark cloud", "Guitarras", {"m1": 50, "m2": 50},
      "La guitarra limpia y, en otra rama, ping-pong oscuro en una nube: paisajes con una sola guitarra.",
      "The clean guitar and, in another branch, dark ping-pong into a cloud: soundscapes from a single guitar.",
      { ramas: [{"name": "Seca", "chain": [["comp", {}, "Óptico de guitarra"]]},
                {"name": "Nube", "chain": [["delay", {"mix": 1}, "Ping-pong oscuro"], ["cloudverb", {"mix": 1}, "Guitarra ambiental"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -20, "hasta": 20}, {"m": 1, "d": [1, 1, "t"], "desde": -10, "hasta": 10}], macNom: ["Nube", "Tiempo"] }],
    ["Guitarra: jazz limpio", "Guitar: clean jazz", "Guitarras", {"m1": 30},
      "Ampli americano limpio, compresión pareja y una sala templada: el sonido de la guitarra de jazz.",
      "A clean American amp, even compression and a warm room: the jazz guitar sound.",
      { ramas: [{"name": "Guitarra", "chain": [["vamp", {}, "Limpio de jazz"], ["comp", {}, "Acústica pareja"], ["reverb", {}, "Piano en sala"]]}],
        asig: [{"m": 0, "d": [0, 2, "mix"], "desde": -12, "hasta": 28}], macNom: ["Sala"] }],
    ["Sinte: pad ancho", "Synth: wide pad", "Sintes", {"m1": 40, "m2": 50},
      "EQ que limpia, coro lento y más anchura, con una catedral al lado: el pad ocupa todo el estéreo.",
      "A cleaning EQ, slow chorus and more width, with a cathedral alongside: the pad fills the whole stereo field.",
      { ramas: [{"name": "Pad", "chain": [["eq4", {}, "Pad sin barro"], ["chorus", {}, "Coro lento y ancho"], ["util", {}, "Pad más ancho"]]},
                {"name": "Cola", "chain": [["riiiverb", {"mix": 1}, "Pad en catedral"], ["util", {}]], "vol": -12}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 1, "mix"], "desde": -20, "hasta": 20}], macNom: ["Cola", "Coro"] }],
    ["Sinte: lead al frente", "Synth: lead up front", "Sintes", {"m1": 30, "m2": 40},
      "Sin pitidos, con calor, una tira que corta y un eco de negra: el lead se pone delante.",
      "No whistles, some warmth, a strip that cuts and a quarter echo: the lead steps forward.",
      { ramas: [{"name": "Lead", "chain": [["eqres", {}, "Lead sin pitido"], ["sat", {}, "Calor suave"], ["strip", {}, "Lead que corta"], ["delay", {}, "Eco a negras"]], "vol": 3.5}],
        asig: [{"m": 0, "d": [0, 3, "mix"], "desde": -12, "hasta": 28}, {"m": 1, "d": [0, 1, "drive"], "desde": -12, "hasta": 18}], macNom: ["Eco", "Calor"] }],
    ["Sinte: arpegio con vida", "Synth: living arpeggio", "Ritmo", {"m1": 50, "m2": 30},
      "Un banco de filtros que sube, paneo a semicorcheas y ping-pong: un arpegio quieto cobra movimiento.",
      "A rising filter bank, 16th-note panning and ping-pong: a static arpeggio comes alive.",
      { ramas: [{"name": "Arpegio", "chain": [["bandito", {}, "Escalera que sube"], ["apan", {}, "Vaivén de semicorcheas"], ["delay", {}, "Ping-pong a corcheas"]]}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 2, "mix"], "desde": -12, "hasta": 28}], macNom: ["Bandas", "Eco"] }],
    ["Sinte: synthwave", "Synth: synthwave", "Sintes", {"m1": 50, "m2": 30},
      "Coro de Juno, eco con puntillo y reverb con puerta: el sonido de los 80 en tres pasos.",
      "Juno chorus, dotted echo and gated reverb: the 80s sound in three steps.",
      { ramas: [{"name": "Sinte", "chain": [["chorus", {}, "Juno modo II"], ["delay", {}, "Corchea con puntillo"], ["reverb", {}, "Gated de los 80"]], "vol": 12}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 2, "mix"], "desde": -12, "hasta": 28}], macNom: ["Coro", "Sala"] }],
    ["Teclas: Rhodes de estudio", "Keys: studio Rhodes", "Teclas", {"m1": 50, "m2": 40},
      "Válvula, trémolo estéreo y coro: el Rhodes de un disco de los 70. TRÉMOLO y CORO lo ajustan.",
      "Valve, stereo tremolo and chorus: the Rhodes from a 70s record. TREMOLO and CHORUS adjust it.",
      { ramas: [{"name": "Rhodes", "chain": [["strip", {}, "Rhodes con válvula"], ["apan", {}, "Trémolo estéreo"], ["chorus", {}, "Rhodes con coro"]]}],
        asig: [{"m": 0, "d": [0, 1, "depth"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 2, "mix"], "desde": -16, "hasta": 24}], macNom: ["Trémolo", "Coro"] }],
    ["Teclas: piano íntimo", "Keys: intimate piano", "Teclas", {"m1": 30, "m2": 40},
      "Golpes domados, óptico, algo de cinta y una sala: el piano de cerca, como en un disco neoclásico.",
      "Tamed hits, optical, a bit of tape and a room: the close-up piano of a neoclassical record.",
      { ramas: [{"name": "Piano", "chain": [["eqdyn", {}, "Piano sin golpe"], ["comp", {}, "Piano óptico"], ["tapelab", {}, "Cinta de bus suave"], ["reverb", {}, "Piano en sala"]]}],
        asig: [{"m": 0, "d": [0, 3, "mix"], "desde": -12, "hasta": 28}, {"m": 1, "d": [0, 2, "drive"], "desde": -12, "hasta": 18}], macNom: ["Sala", "Cinta"] }],
    ["Teclas: órgano rotativo", "Keys: rotary organ", "Teclas", {"m1": 40, "m2": 40},
      "Válvula, rotativo y cuerpo: el órgano de rock. VELOCIDAD acelera el rotativo como el pedal del Leslie.",
      "Valve, rotary and body: the rock organ. SPEED speeds the rotary up like a Leslie pedal.",
      { ramas: [{"name": "Órgano", "chain": [["retramp", {"gan": 8}, "Válvula al rojo"], ["desphas", {}, "Rotativo"], ["eq4", {}, "Órgano con cuerpo"]], "vol": 9.9}],
        asig: [{"m": 0, "d": [0, 1, "rate"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 0, "gan"], "desde": -12, "hasta": 18}], macNom: ["Rapidez", "Válvula"] }],
    ["Bus: pegamento analógico", "Bus: analogue glue", "Bus", {"m1": 50, "m2": 40},
      "Compresor 2:1, cinta suave y un EQ que abre: el grupo suena a mesa analógica.",
      "A 2:1 compressor, gentle tape and an opening EQ: the group sounds like an analogue desk.",
      { ramas: [{"name": "Bus", "chain": [["comp", {}, "Bus de mezcla 2:1"], ["tapelab", {}, "Cinta de bus suave"], ["eq4", {}, "Bus más ancho"]]}],
        asig: [{"m": 0, "d": [0, 0, "th"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "drive"], "desde": -12, "hasta": 18}], macNom: ["Comp", "Cinta"] }],
    ["Bus: limpieza dinámica", "Bus: dynamic cleanup", "Bus", {"m1": 50},
      "El barro baja sólo cuando se acumula y las resonancias se suavizan: un grupo limpio sin adelgazar.",
      "The mud dips only when it builds up and the resonances smooth out: a clean group without thinning.",
      { ramas: [{"name": "Bus", "chain": [["eqdyn", {}, "Barro dinámico"], ["eqres", {}, "Bus suave"], ["roteq", {}, "Bus: girar graves"]]}],
        asig: [{"m": 0, "d": [0, 0, "g2"], "desde": -15, "hasta": 15}], macNom: ["Barro"] }],
    ["Máster: streaming", "Master: streaming", "Máster", {"m1": 30, "m2": 50},
      "Graves al centro, agudos domados, bobina y maximizador a −14: el máster para plataformas en una cadena.",
      "Lows centred, highs tamed, a reel and a maximiser at −14: a streaming master in one chain.",
      { ramas: [{"name": "Máster", "chain": [["eqlibrum", {}, "Graves al centro"], ["eqdyn", {}, "Agudos domados"], ["tapelab", {}, "Bobina a 30 ips"], ["maxim", {}, "Streaming −14"]], "vol": -0.6}],
        asig: [{"m": 0, "d": [0, 2, "drive"], "desde": -9, "hasta": 21}, {"m": 1, "d": [0, 3, "thr"], "desde": -15, "hasta": 15}], macNom: ["Cinta", "Fuerza"] }],
    ["Máster: club", "Master: club", "Máster", {"m1": 40, "m2": 50},
      "Graves en mono, multibanda, brillo dorado y un maximizador fuerte: listo para el club.",
      "Mono lows, multiband, golden sheen and a loud maximiser: ready for the club.",
      { ramas: [{"name": "Máster", "chain": [["util", {}, "Graves mono a 100"], ["eqdyn", {}, "Multibanda de máster"], ["jupiter", {}, "Brillo dorado"], ["maxim", {}, "Club fuerte"]], "vol": -6.2}],
        asig: [{"m": 0, "d": [0, 2, "mix"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 3, "thr"], "desde": -15, "hasta": 15}], macNom: ["Brillo", "Fuerza"] }],
    ["Máster: vinilo y calor", "Master: vinyl warmth", "Máster", {"m1": 40},
      "Cinta caliente, una sonrisa de EQ y un limitador que apenas toca: un máster con calor de disco.",
      "Warm tape, an EQ smile and a limiter that barely touches: a master with record warmth.",
      { ramas: [{"name": "Máster", "chain": [["tapelab", {}, "Cinta caliente"], ["eq4", {}, "Sonrisa suave"], ["limiter", {}, "Máster suave"]]}],
        asig: [{"m": 0, "d": [0, 0, "drive"], "desde": -12, "hasta": 18}], macNom: ["Cinta"] }],
    ["Espacio: sala y nube", "Space: room and cloud", "Espacio", {"m1": 40, "m2": 50},
      "Un retorno con dos espacios: una sala real y una nube de Beads detrás. NUBE sube la nube.",
      "A return with two spaces: a real room and a Beads cloud behind it. CLOUD raises the cloud.",
      { ramas: [{"name": "Sala", "chain": [["riiiverb", {"mix": 1}, "Sala grande"]]},
                {"name": "Nube", "chain": [["cloudverb", {"mix": 1}, "Cola oscura de Beads"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 0, "decay"], "desde": -15, "hasta": 15}], macNom: ["Nube", "Sala"] }],
    ["Espacio: shimmer", "Space: shimmer", "Espacio", {"m1": 40},
      "Una sala oscura y, al lado, una espiral que sube dentro de una placa infinita: la cola brilla hacia arriba.",
      "A dark hall and, alongside, a rising spiral inside an endless plate: the tail shimmers upwards.",
      { ramas: [{"name": "Hall", "chain": [["riiiverb", {"mix": 1}, "Hall oscuro"]]},
                {"name": "Octava", "chain": [["fluxova", {"mix": 1}, "Espiral que sube"], ["riiiverb", {"mix": 1}, "Placa infinita"], ["util", {}]], "vol": -10}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -16, "hasta": 24}], macNom: ["Brillo"] }],
    ["Espacio: muelle y placa", "Space: spring and plate", "Espacio", {"m1": 50},
      "Un muelle de amplificador y una placa de estudio a la vez: el espacio de un disco de reggae.",
      "An amp spring and a studio plate at once: the space of a reggae record.",
      { ramas: [{"name": "Muelle", "chain": [["dublay", {"mix": 100}, "Muelle oscuro"]]},
                {"name": "Placa", "chain": [["riiiverb", {"mix": 1}, "Placa de los 70"], ["util", {}]], "vol": -4}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -20, "hasta": 20}], macNom: ["Placa"] }],
    ["Ecos: dub de tres cabezales", "Echoes: three-head dub", "Ecos", {"m1": 40, "m2": 30},
      "Tres cabezales de cinta, un paso alto y una cola: el retorno de dub. INTENSIDAD lleva al borde de la autooscilación.",
      "Three tape heads, a high-pass and a tail: the dub return. INTENSITY takes it to the edge of self-oscillation.",
      { ramas: [{"name": "Eco", "chain": [["dublay", {"mix": 100}, "Galope de 3 cabezales"], ["filter", {"type": "highpass", "freq": 200}], ["riiiverb", {"mix": 0.3}, "Cola dub"]]}],
        asig: [{"m": 0, "d": [0, 0, "fb"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 1, "freq"], "desde": -12, "hasta": 28}], macNom: ["Intensidad", "Filtro"] }],
    ["Ecos: cubos y cinta", "Echoes: buckets and tape", "Ecos", {"m1": 40},
      "BBD en tresillo a la izquierda y cinta a corcheas a la derecha: dos ecos que se cruzan.",
      "BBD triplets on the left and tape 8ths on the right: two echoes that cross over.",
      { ramas: [{"name": "Cubos", "chain": [["brigadier", {"mix": 10}, "Tresillo de cubos"]], "pan": -60, "vol": -0.6},
                {"name": "Cinta", "chain": [["dublay", {"mix": 100}, "Corcheas de cinta"]], "pan": 60, "vol": -0.6}],
        asig: [{"m": 0, "d": [0, 0, "fb"], "desde": -12, "hasta": 18}, {"m": 0, "d": [1, 0, "fb"], "desde": -12, "hasta": 18}], macNom: ["Repeticiones"] }],
    ["Ecos: espiral", "Echoes: spiral", "Creativos", {"m1": 40, "m2": 50},
      "Ecos que suben de frecuencia y rebotan de lado a lado: una escalera de Shepard detrás de cualquier cosa.",
      "Echoes that rise in frequency and bounce side to side: a Shepard staircase behind anything.",
      { ramas: [{"name": "Seca"},
                {"name": "Espiral", "chain": [["fluxova", {"mix": 1}, "Escalera infinita"], ["delay", {"mix": 1}, "Ping-pong oscuro"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [1, 0, "hz"], "desde": -10, "hasta": 10}], macNom: ["Espiral", "Subida"] }],
    ["Modulación: coro, fase y flanger", "Modulation: chorus, phase and flanger", "Modulación", {"m1": 50, "m2": 50},
      "Tres modulaciones en paralelo, una a cada lado y la fase al centro: movimiento por todo el estéreo.",
      "Three modulations in parallel, one on each side and the phaser in the middle: movement across the stereo.",
      { ramas: [{"name": "Coro", "chain": [["chorus", {"mix": 1}, "Juno modo I"]], "pan": -70, "vol": -10.3},
                {"name": "Fase", "chain": [["desphas", {}, "Phaser de pad lento"]], "vol": -10.3},
                {"name": "Flanger", "chain": [["flangelico", {}, "Flanger lento de pad"]], "pan": 70, "vol": -10.3}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -20, "hasta": 20}, {"m": 1, "d": [2, 0, "mix"], "desde": -20, "hasta": 20}], macNom: ["Coro", "Flanger"] }],
    ["Modulación: vaivén", "Modulation: swing", "Modulación", {"m1": 50, "m2": 50},
      "Un wah a corcheas y un paneo en rampa: el sonido se mueve en dos ejes al compás.",
      "An 8th-note wah and ramped panning: the sound moves on two axes in time.",
      { ramas: [{"name": "Vaivén", "chain": [["ristle", {}, "Wah a corcheas"], ["apan", {}, "Dientes que cruzan"]]}],
        asig: [{"m": 0, "d": [0, 0, "depth"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 1, "depth"], "desde": -20, "hasta": 20}], macNom: ["Wah", "Paneo"] }],
    ["Distorsión: tres colores", "Distortion: three colours", "Distorsión", {"m1": 40, "m2": 40},
      "Válvula, pliegue asimétrico y bits sucios en paralelo: tres distorsiones que se mezclan con dos mandos.",
      "Valve, asymmetric folding and dirty bits in parallel: three distortions blended with two knobs.",
      { ramas: [{"name": "Válvula", "chain": [["retramp", {}, "Válvula al rojo"]], "vol": -0.5},
                {"name": "Pliegue", "chain": [["ws01", {}, "Sesgo que muerde"], ["util", {}]], "vol": -4.5},
                {"name": "Bits", "chain": [["mycrush", {}, "Diez bits sucios"], ["util", {}]], "vol": -6.5}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [2, 1, "gain"], "desde": -16, "hasta": 24}], macNom: ["Pliegue", "Bits"] }],
    ["Distorsión: fuzz y muelle", "Distortion: fuzz and spring", "Distorsión", {"m1": 50, "m2": 30},
      "Un muro de ganancia y un muelle oscuro detrás: la guitarra de shoegaze.",
      "A wall of gain and a dark spring behind it: the shoegaze guitar.",
      { ramas: [{"name": "Fuzz", "chain": [["vamp", {}, "Muro de ganancia"], ["dublay", {}, "Muelle oscuro"]]}],
        asig: [{"m": 0, "d": [0, 0, "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "mix"], "desde": -12, "hasta": 28}], macNom: ["Ganancia", "Muelle"] }],
    ["Lo-fi: casete y vinilo", "Lo-fi: cassette and vinyl", "Lo-fi", {"m1": 40, "m2": 70},
      "Una maqueta de casete con crujidos y un paso bajo: lo-fi hip hop en una cadena.",
      "A cassette demo with crackle and a low-pass: lo-fi hip hop in one chain.",
      { ramas: [{"name": "Lo-fi", "chain": [["tapelab", {}, "Casete de 4 pistas"], ["glitch", {}, "Crujidos"], ["filter", {"type": "lowpass", "freq": 6000}]]}],
        asig: [{"m": 0, "d": [0, 0, "wdep"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 2, "freq"], "desde": -28, "hasta": 12}], macNom: ["Desgaste", "Corte"] }],
    ["Lo-fi: radio vieja", "Lo-fi: old radio", "Lo-fi", {"m1": 30},
      "Paso banda, bits de juguete a medias y una radio de válvulas: cualquier cosa suena a transistor.",
      "Band-pass, half toy bits and a valve radio: anything sounds like a transistor set.",
      { ramas: [{"name": "Radio", "chain": [["filter", {}, "Paso alto de radio"], ["mycrush", {"mix": 0.5}, "Voz de juguete"], ["vamp", {}, "Radio de válvulas"]]}],
        asig: [{"m": 0, "d": [0, 1, "mix"], "desde": -12, "hasta": 28}], macNom: ["Bits"] }],
    ["Creativo: resonador afinado", "Creative: tuned resonator", "Creativos", {"m1": 40, "m2": 50},
      "La señal seca y una copia por seis resonadores en La menor dentro de una nube: la batería toca un acorde.",
      "The dry signal and a copy through six A-minor resonators inside a cloud: the drums play a chord.",
      { ramas: [{"name": "Seca"},
                {"name": "Resonador", "chain": [["resonix", {"mix": 1}, "Acorde menor"], ["cloudverb", {"mix": 0.4}, "Nube ancha"], ["util", {}]], "vol": -6}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": -16, "hasta": 24}, {"m": 1, "d": [1, 0, "dec"], "desde": -15, "hasta": 15}], macNom: ["Acorde", "Caída"] }],
    ["Creativo: congelar y filtrar", "Creative: freeze and filter", "Creativos", {"m1": 0, "m2": 50},
      "Una rama congelada que entra con CONGELADO y se pasea con FILTRO: un colchón hecho de lo que suena.",
      "A frozen branch that comes in with FROZEN and wanders with FILTER: a bed made from what is playing.",
      { ramas: [{"name": "Seca"},
                {"name": "Congelada", "chain": [["cloudverb", {}, "Nube congelada"], ["filter", {"type": "bandpass", "freq": 1200, "q": 2}], ["util", {"gain": -24}]]}],
        asig: [{"m": 0, "d": [1, 2, "gain"], "desde": 0, "hasta": 60}, {"m": 1, "d": [1, 1, "freq"], "desde": -20, "hasta": 20}], macNom: ["Congelado", "Filtro"] }],
    ["Creativo: robot y anillo", "Creative: robot and ring", "Creativos", {"m1": 50, "m2": 40},
      "Anillo, desplazamiento de frecuencia y un doblaje de cubos: la voz de una máquina.",
      "Ring modulation, frequency shift and bucket doubling: the voice of a machine.",
      { ramas: [{"name": "Robot", "chain": [["marps", {}, "Anillo a 440"], ["fluxova", {"mix": 0.5}, "Hacia abajo"], ["brigadier", {}, "Doblaje de cubos"]]}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 1, "mix"], "desde": -16, "hasta": 24}], macNom: ["Anillo", "Desplazar"] }],
    ["Ritmo: puerta y eco", "Rhythm: gate and echo", "Ritmo", {"m1": 70, "m2": 30},
      "Una puerta a semicorcheas y un ping-pong oscuro: cualquier pad se convierte en un trance gate.",
      "A 16th-note gate and a dark ping-pong: any pad becomes a trance gate.",
      { ramas: [{"name": "Ritmo", "chain": [["ristle", {}, "Trémolo de cuadrada"], ["delay", {}, "Ping-pong oscuro"]], "vol": 6}],
        asig: [{"m": 0, "d": [0, 0, "depth"], "desde": -28, "hasta": 12}, {"m": 1, "d": [0, 1, "mix"], "desde": -12, "hasta": 28}], macNom: ["Puerta", "Eco"] }],
    ["Utilidad: graves en su sitio", "Utility: lows in place", "Utilidad", {},
      "Fuera el rumble, graves en mono y la fase del bajo alineada con el bombo: tres arreglos en uno.",
      "Rumble out, mono lows and bass phase aligned with the kick: three fixes in one.",
      { ramas: [{"name": "Utilidad", "chain": [["util", {}, "Fuera el rumble"], ["util", {}, "Graves mono a 100"], ["roteq", {}, "Bajo con el bombo"]]}],
        asig: [], macNom: [] }],
    /* ---- 8-dic-2026: con reparto (RACKS · LOS REPARTOS). Las ramas, sin
       nombre: se llaman por lo que reciben (tramo, Mid/Side, golpe/cuerpo). ---- */
    ["Multibanda de cuatro bandas", "Four-band multiband", "Máster", {"m1": 50, "m2": 50, "m3": 50, "x1": 120, "x2": 1000, "x3": 6000},
      "Cuatro bandas que suman plano, cada una con su compresor suave: aprieta la mezcla sin que una zona tire de las demás. COMPRESIÓN baja los cuatro umbrales; GRAVES y AIRE suben o bajan los extremos.",
      "Four bands that sum flat, each with its own gentle compressor: tightens the mix without one range pulling the others. COMPRESSION lowers all four thresholds; LOWS and AIR raise or lower the extremes.",
      { rep: "bandas",
        ramas: [{"chain": [["comp", {"th": -20, "ratio": 2.5, "atk": 0.03, "rel": 0.25, "knee": 6, "mk": 1.5}], ["util", {}]]},
                {"chain": [["comp", {"th": -20, "ratio": 2.5, "atk": 0.02, "rel": 0.18, "knee": 6, "mk": 1.5}]]},
                {"chain": [["comp", {"th": -20, "ratio": 2.5, "atk": 0.01, "rel": 0.12, "knee": 6, "mk": 1.5}]]},
                {"chain": [["comp", {"th": -20, "ratio": 2.5, "atk": 0.005, "rel": 0.08, "knee": 6, "mk": 1.5}], ["util", {}]]}],
        asig: [{"m": 0, "d": [0, 0, "th"], "desde": -10, "hasta": 10}, {"m": 0, "d": [1, 0, "th"], "desde": -10, "hasta": 10}, {"m": 0, "d": [2, 0, "th"], "desde": -10, "hasta": 10}, {"m": 0, "d": [3, 0, "th"], "desde": -10, "hasta": 10}, {"m": 1, "d": [0, 1, "gain"], "desde": -8.3, "hasta": 8.3}, {"m": 2, "d": [3, 1, "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Compresión", "Graves", "Aire"] }],
    ["Saturación en tres bandas", "Three-band saturation", "Distorsión", {"m1": 50, "m2": 50, "m3": 50, "x1": 200, "x2": 3000},
      "Graves por una cinta suave, medios por TapeLab y agudos con un recorte blando, cada zona a su medida y sumadas sin cambiar el balance. GRAVES, MEDIOS y AGUDOS empujan cada una.",
      "Lows through gentle tape, mids through TapeLab and highs with a soft clip, each range to taste and summed without changing the balance. LOWS, MIDS and HIGHS push each one.",
      { rep: "bandas",
        ramas: [{"chain": [["sat", {"kind": "tape", "drive": 0.25, "out": -11}]]},
                {"chain": [["tapelab", {}, "Cinta caliente"]]},
                {"chain": [["sat", {"kind": "soft", "drive": 0.2, "out": -11.5}]]}],
        asig: [{"m": 0, "d": [0, 0, "drive"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 0, "drive"], "desde": -15, "hasta": 15}, {"m": 2, "d": [2, 0, "drive"], "desde": -15, "hasta": 15}], macNom: ["Graves", "Medios", "Agudos"] }],
    ["Bajo: sub limpio y medios rotos", "Bass: clean sub, broken mids", "Bajos", {"m1": 50, "m2": 50, "x1": 120},
      "Parte en 120 Hz: el sub, limpio y en mono, y por encima una distorsión de tabla que se oye en cualquier altavoz. MORDIDA la aprieta y MEDIOS la sube.",
      "Splits at 120 Hz: the sub, clean and in mono, and above it a wavetable distortion you hear on any speaker. BITE pushes it and MIDS raises it.",
      { rep: "bandas",
        ramas: [{"chain": [["util", {}, "Bajo en mono"]]},
                {"chain": [["ws01", {}, "Bajo con dientes"], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 0, "drive"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 1, "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Mordida", "Medios"] }],
    ["Batería: compresión por bandas", "Drums: band compression", "Baterías", {"m1": 50, "m2": 50, "x1": 150, "x2": 4000},
      "El bombo, el cuerpo y los platos, cada uno con su compresor: el bombo pega, la caja se sujeta y los platos suenan parejos. BOMBO y PLATOS los suben o bajan.",
      "Kick, body and cymbals, each with its own compressor: the kick punches, the snare holds and the cymbals even out. KICK and CYMBALS raise or lower them.",
      { rep: "bandas",
        ramas: [{"chain": [["comp", {}, "Bombo con pegada"], ["util", {}]]},
                {"chain": [["comp", {}, "Bus de batería"]]},
                {"chain": [["comp", {}, "Hats pegados"], ["util", {}]]}],
        asig: [{"m": 0, "d": [0, 1, "gain"], "desde": -8.3, "hasta": 8.3}, {"m": 1, "d": [2, 1, "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Bombo", "Platos"] }],
    ["Graves en mono, agudos abiertos", "Mono lows, open highs", "Utilidad", {"m1": 50, "x1": 150, "x2": 3000},
      "Por debajo de 150 Hz, todo al centro; por encima de 3 kHz, más ancho; en medio, nada cambia. ANCHURA abre o cierra los agudos.",
      "Below 150 Hz, everything to the centre; above 3 kHz, wider; in between, nothing changes. WIDTH opens or closes the highs.",
      { rep: "bandas",
        ramas: [{"chain": [["util", {}, "Bajo en mono"]]},
                {},
                {"chain": [["util", {"anch": 0.3}]]}],
        asig: [{"m": 0, "d": [2, 0, "anch"], "desde": -50, "hasta": 50}], macNom: ["Anchura"] }],
    ["Reverb sin barro", "Reverb without mud", "Espacio", {"m1": 50, "m2": 50, "x1": 300},
      "La reverb sólo por encima de 300 Hz: espacio para todo lo demás sin que el bombo y el bajo se emborronen. ESPACIO sube la sala y COLA la alarga.",
      "Reverb only above 300 Hz: space for everything else without smearing the kick and bass. SPACE raises the room and TAIL lengthens it.",
      { rep: "bandas",
        ramas: [{},
                {"chain": [["riiiverb", {"mix": 0.3}, "Hall de concierto"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "decay"], "desde": -15, "hasta": 15}], macNom: ["Espacio", "Cola"] }],
    ["Eco sólo arriba", "Echo up top only", "Ecos", {"m1": 50, "m2": 50, "x1": 600},
      "Los ecos sólo por encima de 600 Hz: el bajo y el bombo quedan secos y lo de arriba rebota de lado a lado. ECO los sube y REPETICIONES alarga la cola.",
      "Echoes only above 600 Hz: the bass and kick stay dry and the top bounces from side to side. ECHO raises them and REPEATS lengthens the tail.",
      { rep: "bandas",
        ramas: [{},
                {"chain": [["delay", {}, "Ping-pong oscuro"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "fb"], "desde": -20, "hasta": 20}], macNom: ["Eco", "Repeticiones"] }],
    ["Lo-fi por arriba", "Lo-fi up top", "Lo-fi", {"m1": 50, "m2": 50, "x1": 400},
      "Los graves enteros y, por encima de 400 Hz, doce bits sin filtro: grano de sampler sin perder el peso del bombo. BITS quita resolución y LO-FI sube la parte sucia.",
      "The lows untouched and, above 400 Hz, twelve bits with no filter: sampler grain without losing the weight of the kick. BITS removes resolution and LO-FI raises the dirty part.",
      { rep: "bandas",
        ramas: [{},
                {"chain": [["mycrush", {}, "Doce bits a 26 kHz"], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 0, "bits"], "desde": -27, "hasta": 27}, {"m": 1, "d": [1, 1, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Bits", "Lo-fi"] }],
    ["Coro sin mover el bajo", "Chorus that leaves the bass alone", "Modulación", {"m1": 50, "x1": 250},
      "Un coro lento y ancho sólo por encima de 250 Hz: el pad o la guitarra se abren y el grave sigue firme en el centro. CORO lo sube.",
      "A slow, wide chorus only above 250 Hz: the pad or guitar opens up and the low end stays firm in the centre. CHORUS raises it.",
      { rep: "bandas",
        ramas: [{},
                {"chain": [["chorus", {}, "Coro lento y ancho"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -30, "hasta": 30}], macNom: ["Coro"] }],
    ["M/S: centro firme y ancho", "M/S: firm centre, wide", "Bus", {"m1": 50, "m2": 50},
      "El Mid con un pegamento 2:1 y el Side sin graves y con aire: la mezcla se ensancha sin que el centro se mueva. ANCHURA sube el Side y AIRE le da brillo.",
      "The Mid with a 2:1 glue and the Side with no lows and some air: the mix widens without the centre moving. WIDTH raises the Side and AIR brightens it.",
      { rep: "ms",
        ramas: [{"chain": [["comp", {}, "Bus de mezcla 2:1"]]},
                {"chain": [["eq4", {"hp": 150, "hiG": 2.5, "hiF": 8000}], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 1, "gain"], "desde": -12.5, "hasta": 12.5}, {"m": 1, "d": [1, 0, "hiG"], "desde": -15, "hasta": 15}], macNom: ["Anchura", "Aire"] }],
    ["M/S: reverb en el Side", "M/S: reverb on the Side", "Espacio", {"m1": 50, "m2": 50},
      "La reverb sólo en el Side: el centro —voz, bombo, bajo— se queda seco y delante, y el espacio se abre alrededor. ESPACIO sube la sala y TAMAÑO la agranda.",
      "Reverb only on the Side: the centre —vocal, kick, bass— stays dry and up front, and the space opens around it. SPACE raises the room and SIZE makes it bigger.",
      { rep: "ms",
        ramas: [{},
                {"chain": [["riiiverb", {"mix": 0.4}, "Hall oscuro"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "size"], "desde": -28, "hasta": 28}], macNom: ["Espacio", "Tamaño"] }],
    ["M/S: Side con cinta", "M/S: taped Side", "Distorsión", {"m1": 50, "m2": 50},
      "El Side por una cinta caliente y el Mid limpio: el estéreo gana grano y cuerpo sin ensuciar la voz ni el bajo. CINTA la empuja y ANCHURA sube el Side.",
      "The Side through warm tape and the Mid clean: the stereo gains grain and body without dirtying the vocal or the bass. TAPE drives it and WIDTH raises the Side.",
      { rep: "ms",
        ramas: [{},
                {"chain": [["tapelab", {}, "Cinta caliente"], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 0, "drive"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 1, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Cinta", "Anchura"] }],
    ["M/S: pad que se mueve", "M/S: moving pad", "Sintes", {"m1": 50, "m2": 50},
      "Un phaser lento sólo en el Side: el pad cambia de color por los bordes mientras el centro se queda quieto. MOVIMIENTO lo hace más hondo y ANCHURA sube el Side.",
      "A slow phaser only on the Side: the pad changes colour at the edges while the centre stays still. MOVEMENT deepens it and WIDTH raises the Side.",
      { rep: "ms",
        ramas: [{},
                {"chain": [["desphas", {}, "Phaser de pad lento"], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 0, "amt"], "desde": -30, "hasta": 30}, {"m": 1, "d": [1, 1, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Movimiento", "Anchura"] }],
    ["M/S: eco de dub en el Side", "M/S: dub echo on the Side", "Ecos", {"m1": 50, "m2": 50},
      "El eco de cinta de dos cabezales con muelle sólo en el Side: los acordes se van por los costados y el centro no se emborrona. ECO lo sube y REPETICIONES alarga la cola.",
      "The two-head tape echo with spring only on the Side: the chords drift off to the edges and the centre doesn't smear. ECHO raises it and REPEATS lengthens the tail.",
      { rep: "ms",
        ramas: [{},
                {"chain": [["dublay", {"mix": 40}, "Cabezales 2+3 dub"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "fb"], "desde": -20, "hasta": 20}], macNom: ["Eco", "Repeticiones"] }],
    ["Moldeador de golpes", "Hit shaper", "Baterías", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 60},
      "Separa el golpe de lo que suena después y deja subir o bajar cada parte: más ataque y menos sala, o al revés. GOLPE y COLA, de −6 a +6 dB.",
      "Separates the hit from what rings after it and lets you raise or lower each part: more attack and less room, or the other way round. HIT and TAIL, from −6 to +6 dB.",
      { rep: "trans",
        ramas: [{"chain": [["util", {}]]},
                {"chain": [["util", {}]]}],
        asig: [{"m": 0, "d": [0, 0, "gain"], "desde": -12.5, "hasta": 12.5}, {"m": 1, "d": [1, 0, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Golpe", "Cola"] }],
    ["Batería: sala en los golpes", "Drums: room on the hits", "Baterías", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 40},
      "Sólo los golpes van a una sala corta: el kit gana espacio en cada ataque y las notas largas no se emborronan. SALA la sube y COLA sube o baja lo que sigue al golpe.",
      "Only the hits go to a short room: the kit gains space on every attack and long notes don't smear. ROOM raises it and TAIL raises or lowers what follows the hit.",
      { rep: "trans",
        ramas: [{"chain": [["riiiverb", {"mix": 0.35}, "Sala de batería"]]},
                {"chain": [["util", {}]]}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Sala", "Cola"] }],
    ["Eco en los golpes", "Echo on the hits", "Ecos", {"m1": 50, "m2": 50, "tsen": 55, "tdur": 30},
      "Ecos a semicorcheas sólo de los ataques: un patrón se espesa con rebotes claros y lo sostenido queda limpio. ECO los sube y REPETICIONES alarga la cola.",
      "Sixteenth-note echoes of the attacks only: a pattern thickens with clean bounces and the sustain stays clear. ECHO raises them and REPEATS lengthens the tail.",
      { rep: "trans",
        ramas: [{"chain": [["delay", {"mix": 0.35}, "Rebote a semicorcheas"]]},
                {}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, 0, "fb"], "desde": -20, "hasta": 20}], macNom: ["Eco", "Repeticiones"] }],
    ["Calor en el cuerpo", "Warmth in the body", "Bus", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 80},
      "El golpe pasa limpio y lo que sigue va por una cinta caliente: calor y grosor sin redondear los ataques. CALOR empuja la cinta y CUERPO lo sube o lo baja.",
      "The hit passes clean and what follows goes through warm tape: warmth and thickness without rounding off the attacks. WARMTH drives the tape and BODY raises or lowers it.",
      { rep: "trans",
        ramas: [{},
                {"chain": [["tapelab", {}, "Cinta caliente"], ["util", {}]]}],
        asig: [{"m": 0, "d": [1, 0, "drive"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 1, "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Calor", "Cuerpo"] }],
    ["Guitarra: púa clara y nube", "Guitar: clear pick and cloud", "Guitarras", {"m1": 50, "m2": 50, "tsen": 45, "tdur": 60},
      "La púa pasa seca y lo que suena después se va a una nube larga: los arpegios se oyen nítidos sobre su propio colchón. NUBE la sube y PÚA sube o baja los ataques.",
      "The pick passes dry and what rings after it goes into a long cloud: arpeggios stay crisp over their own bed. CLOUD raises it and PICK raises or lowers the attacks.",
      { rep: "trans",
        ramas: [{"chain": [["util", {}]]},
                {"chain": [["cloudverb", {"mix": 0.45}, "Guitarra ambiental"]]}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, 0, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Nube", "Púa"] }],
    ["Bajo: mordida en el ataque", "Bass: bite on the attack", "Bajos", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 50},
      "Sólo el ataque de cada nota pasa por una distorsión de tabla; el resto del bajo sigue redondo. MORDIDA la aprieta y ATAQUE sube o baja el golpe.",
      "Only the attack of each note goes through a wavetable distortion; the rest of the bass stays round. BITE pushes it and ATTACK raises or lowers the hit.",
      { rep: "trans",
        ramas: [{"chain": [["ws01", {}, "Bajo con dientes"], ["util", {}]]},
                {}],
        asig: [{"m": 0, "d": [0, 0, "drive"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, 1, "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Mordida", "Ataque"] }],
    ["Lo-fi en los golpes", "Lo-fi on the hits", "Lo-fi", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 40},
      "Los ataques por doce bits sin filtro y las colas limpias: el grano de sampler va en cada golpe sin ensuciar las notas largas. BITS quita resolución y GOLPE sube o baja los ataques.",
      "The attacks through twelve bits with no filter and the tails clean: sampler grain on every hit without dirtying long notes. BITS removes resolution and HIT raises or lowers the attacks.",
      { rep: "trans",
        ramas: [{"chain": [["mycrush", {}, "Doce bits a 26 kHz"], ["util", {}]]},
                {}],
        asig: [{"m": 0, "d": [0, 0, "bits"], "desde": -27, "hasta": 27}, {"m": 1, "d": [0, 1, "gain"], "desde": -12.5, "hasta": 12.5}], macNom: ["Bits", "Golpe"] }]
  ],
  rackinst: [
    ['Bajo y pad', 'Bass and pad', 'Teclas', {},
      'El teclado partido en la nota 60: Bassic por debajo y HarmOSC por encima.',
      'The keyboard split at note 60: Bassic below and HarmOSC above.',
      { ramas: [{ name: 'Bajo', inst: ['synth', {}], n1: 59 }, { name: 'Pad', inst: ['harmosc', {}], n0: 60 }] }],
    ['Capas', 'Layers', 'Pads', { m1: 50 },
      'Bassic y HarmOSC a la vez en todo el teclado. CORTE abre o cierra el filtro de Bassic.',
      'Bassic and HarmOSC together across the whole keyboard. CUTOFF opens or closes Bassic’s filter.',
      { ramas: [{ inst: ['synth', {}] }, { inst: ['harmosc', {}], vol: -4 }],
        asig: [{ m: 0, d: [0, 'i', 'cut'], desde: -30, hasta: 30 }], macNom: ['Corte'] }],
    ['Suave y fuerte', 'Soft and hard', 'Teclas', {},
      'HarmOSC con las notas suaves y Bassic a partir de velocidad 90.',
      'HarmOSC on soft notes and Bassic from velocity 90 up.',
      { ramas: [{ name: 'Suave', inst: ['harmosc', {}], v1: 89 }, { name: 'Fuerte', inst: ['synth', {}], v0: 90 }] }],
    /* ---- 17-nov-2026: dub techno, ambient y drone ---- */
    ['Dub techno: acorde con eco', 'Dub techno: chord with echo', 'Stabs', { m1: 40, m2: 45, m3: 30 },
      'El acorde de cinta de Modulor por el eco de cinta de los stabs y una cola de reverb: una tecla y ya es dub techno. CORTE abre el filtro del acorde, ECO sube las repeticiones y COLA la reverb.',
      'Modulor’s tape chord through the stab tape echo and a reverb tail: one key and it is already dub techno. CUTOFF opens the chord’s filter, ECHO raises the repeats and TAIL the reverb.',
      { ramas: [{ name: 'Acorde', inst: ['modulor', {}, 'Acorde de cinta dub'], vol: 4,
                  chain: [['dublay', {}, 'Stab de dub techno'], ['riiiverb', { mix: 0.15 }, 'Cola dub']] }],
        asig: [{ m: 0, d: [0, 'i', 'fcut'], desde: -15, hasta: 20 }, { m: 1, d: [0, 0, 'mix'], desde: -20, hasta: 30 },
               { m: 2, d: [0, 1, 'mix'], desde: -15, hasta: 30 }], macNom: ['Corte', 'Eco', 'Cola'] }],
    ['Dub techno: sub y acorde', 'Dub techno: sub and chord', 'Teclas', { m1: 40, m2: 40 },
      'El teclado partido en el Si de la segunda octava: el sub de Raids por debajo y el acorde de Modulor que se abre, con su eco, por encima. Bajo y acordes con una mano. CORTE abre el acorde y ECO sube sus repeticiones.',
      'The keyboard split at B2: Raids’ sub below and Modulor’s opening chord, with its echo, above. Bass and chords with one hand. CUTOFF opens the chord and ECHO raises its repeats.',
      { ramas: [{ name: 'Sub', inst: ['raids', {}, 'Sub dub'], n1: 47 },
                { name: 'Acorde', inst: ['modulor', {}, 'Acorde dub que se abre'], n0: 48,
                  chain: [['dublay', {}, 'Stab de dub techno']] }],
        asig: [{ m: 0, d: [1, 'i', 'fcut'], desde: -15, hasta: 25 }, { m: 1, d: [1, 0, 'mix'], desde: -20, hasta: 30 }], macNom: ['Corte', 'Eco'] }],
    ['Ambient: pad en capas', 'Ambient: layered pad', 'Pads', { m1: 50, m2: 40 },
      'Los senos en quintas de FourMS y las cuerdas frotadas de Elemental a la vez, en una nube larga: un pad que se mueve solo. CUERDAS sube las de Elemental y NUBE la reverb.',
      'FourMS’s sines in fifths and Elemental’s bowed strings together, in a long cloud: a pad that moves on its own. STRINGS raises Elemental’s and CLOUD the reverb.',
      { ramas: [{ name: 'Senos', inst: ['fourms', {}, 'Pad de quintas ambient'], chain: [['cloudverb', { mix: 0.3 }, 'Nube ancha']] },
                { name: 'Cuerdas', inst: ['elemental', {}, 'Cuerda frotada en la niebla'], vol: -4 }],
        asig: [{ m: 0, d: [1, 'i', 'vol'], desde: -15, hasta: 15 }, { m: 1, d: [0, 0, 'mix'], desde: -20, hasta: 30 }], macNom: ['Cuerdas', 'Nube'] }],
    ['Ambient: campanas en la niebla', 'Ambient: bells in the fog', 'Campanas', { m1: 40, m2: 40 },
      'Una campana de Elemental y otra de FM fría una octava arriba, con un eco de blancas que se oscurece: campanas lejanas para tocar de una en una. HIELO sube la de FM y ECO las repeticiones.',
      'An Elemental bell and a cold FM one an octave up, with a darkening half-note echo: distant bells to play one at a time. ICE raises the FM one and ECHO the repeats.',
      { ramas: [{ name: 'Campana', inst: ['elemental', {}, 'Campana en la niebla'], chain: [['delay', { mix: 0.25 }, 'Blancas ambient']] },
                { name: 'Hielo', inst: ['surgeon', {}, 'Campanas de hielo'], midi: [['pitch', {}, 'Octava arriba']], vol: -8 }],
        asig: [{ m: 0, d: [1, 'i', 'vol'], desde: -15, hasta: 15 }, { m: 1, d: [0, 0, 'mix'], desde: -20, hasta: 30 }], macNom: ['Hielo', 'Eco'] }],
    ['Drone en capas', 'Layered drone', 'Drones', { m1: 50, m2: 40, m3: 40 },
      'Tres drones a la vez: las quintas que baten de Modulor, el arco infinito de Elemental y los impares de HarmOSC, cada uno moviéndose a su ritmo. Mantén una nota grave. BRILLO abre el filtro de Modulor, ARCO y ÓRGANO suben las otras dos.',
      'Three drones at once: Modulor’s beating fifths, Elemental’s endless bow and HarmOSC’s odd harmonics, each moving at its own pace. Hold a low note. BRIGHTNESS opens Modulor’s filter, BOW and ORGAN raise the other two.',
      { ramas: [{ name: 'Quintas', inst: ['modulor', {}, 'Drone de quintas que baten'] },
                { name: 'Arco', inst: ['elemental', {}, 'Drone de arco infinito'], vol: -3 },
                { name: 'Órgano', inst: ['harmosc', {}, 'Drone de armónicos impares'], vol: -6 }],
        asig: [{ m: 0, d: [0, 'i', 'fcut'], desde: -20, hasta: 20 }, { m: 1, d: [1, 'i', 'vol'], desde: -15, hasta: 15 },
               { m: 2, d: [2, 'i', 'vol'], desde: -15, hasta: 15 }], macNom: ['Brillo', 'Arco', 'Órgano'] }],
    /* ---- 17-nov-2026, segunda tanda: cadenas creativas ---- */
    ['Berlín a dos capas', 'Two-layer Berlin', 'Plucks', { m1: 40, m2: 30 },
      'Dos arpegiadores a la vez sobre las mismas teclas: un pluck de Raids que sube en escalera de Berlín y uno de FM una octava arriba que va y vuelve, con un eco con puntillo. Mantén un acorde. CAPA sube el de arriba y ECO las repeticiones.',
      'Two arpeggiators at once over the same keys: a Raids pluck climbing a Berlin staircase and an FM one an octave up going back and forth, with a dotted echo. Hold a chord. LAYER raises the upper one and ECHO the repeats.',
      { ramas: [{ name: 'Escalera', inst: ['raids', {}, 'Pluck de filtro'], midi: [['arpeg', {}, 'Escalera de Berlín']],
                  chain: [['delay', { mix: 0.2 }, 'Corchea con puntillo']] },
                { name: 'Arriba', inst: ['surgeon', {}, 'Pluck FM'], midi: [['pitch', {}, 'Octava arriba'], ['arpeg', {}, 'Ida y vuelta trance']], vol: -8 }],
        asig: [{ m: 0, d: [1, 'i', 'vol'], desde: -15, hasta: 15 }, { m: 1, d: [0, 0, 'mix'], desde: -15, hasta: 30 }], macNom: ['Capa', 'Eco'] }],
    ['Orquesta de juguete', 'Toy orchestra', 'Campanas', { m1: 40, m2: 30 },
      'Una kalimba, una caja de música y un glockenspiel una octava arriba, tocando a la vez en una nube pequeña: la habitación de un niño. CAJA DE MÚSICA y GLOCKENSPIEL suben cada uno.',
      'A kalimba, a music box and a glockenspiel an octave up, playing together in a small cloud: a child’s bedroom. MUSIC BOX and GLOCKENSPIEL raise each one.',
      { ramas: [{ name: 'Kalimba', inst: ['elemental', {}, 'Kalimba'], chain: [['cloudverb', { mix: 0.25 }, 'Pluck en nube']] },
                { name: 'Caja de música', inst: ['harmosc', {}, 'Caja de música'], vol: -4 },
                { name: 'Glockenspiel', inst: ['surgeon', {}, 'Glockenspiel'], midi: [['pitch', {}, 'Octava arriba']], vol: -10 }],
        asig: [{ m: 0, d: [1, 'i', 'vol'], desde: -15, hasta: 15 }, { m: 1, d: [2, 'i', 'vol'], desde: -15, hasta: 15 }], macNom: ['Caja de música', 'Glockenspiel'] }],
    ['Coro de máquinas', 'Machine choir', 'Pads', { m1: 40, m2: 40 },
      'Tres coros sintéticos a la vez —el aah aditivo de Texcel, las vocales de Raids y el coro lejano de HarmOSC—: un coro que nunca existió. ROBOT sube el de Raids y LEJOS el de HarmOSC.',
      'Three synthetic choirs at once —Texcel’s additive aah, Raids’ vowels and HarmOSC’s distant choir—: a choir that never existed. ROBOT raises Raids’ and FAR HarmOSC’s.',
      { ramas: [{ name: 'Aah', inst: ['texcel', {}, 'Coro aah'] },
                { name: 'Robot', inst: ['raids', {}, 'Coro de vocales'], vol: -4 },
                { name: 'Lejos', inst: ['harmosc', {}, 'Coro lejano'], vol: -6 }],
        asig: [{ m: 0, d: [1, 'i', 'vol'], desde: -15, hasta: 15 }, { m: 1, d: [2, 'i', 'vol'], desde: -15, hasta: 15 }], macNom: ['Robot', 'Lejos'] }],
    ['Bajo de tres pisos', 'Three-storey bass', 'Bajos', { m1: 50, m2: 40, m3: 30 },
      'Un sub limpio abajo, un Reese sin graves en medio y un bajo plegado de FourMS una octava arriba: cada piso en su banda, cada uno con su macro. SUB, REESE y BRILLO suben cada piso.',
      'A clean sub at the bottom, a Reese without lows in the middle and a folded FourMS bass an octave up: each storey in its own band, each with its macro. SUB, REESE and BRIGHTNESS raise each storey.',
      { ramas: [{ name: 'Sub', inst: ['synth', {}, 'Sub limpio'], vol: -8 },
                { name: 'Reese', inst: ['modulor', {}, 'Reese clásico'], chain: [['filter', { type: 'highpass', freq: 150 }]], vol: -12 },
                { name: 'Brillo', inst: ['fourms', {}, 'Bajo plegado'], midi: [['pitch', {}, 'Octava arriba']], vol: -18 }],
        asig: [{ m: 0, d: [0, 'i', 'vol'], desde: -15, hasta: 10 }, { m: 1, d: [1, 'i', 'vol'], desde: -15, hasta: 10 },
               { m: 2, d: [2, 'i', 'vol'], desde: -15, hasta: 15 }], macNom: ['Sub', 'Reese', 'Brillo'] }],
    ['Campanas generativas', 'Generative bells', 'Texturas', { m1: 40 },
      'Una campana de vidrio tocada por la TuringStep, que inventa una melodía lenta con las notas que mantienes, en una nube larga: deja una tecla pulsada y escucha. NUBE sube la reverb.',
      'A glass bell played by the TuringStep, which invents a slow melody from the notes you hold, in a long cloud: hold a key and listen. CLOUD raises the reverb.',
      { ramas: [{ name: 'Campana', inst: ['elemental', {}, 'Campana de vidrio'], midi: [['turing', {}, 'Campanas lentas']], vol: 5,
                  chain: [['cloudverb', { mix: 0.35 }, 'Retorno Beads largo']] }],
        asig: [{ m: 0, d: [0, 0, 'mix'], desde: -20, hasta: 30 }], macNom: ['Nube'] }],
    ['Acordes lo-fi', 'Lo-fi chords', 'Teclas', { m1: 40, m2: 40 },
      'Un piano eléctrico DX que convierte cada tecla en un acorde de menor novena, tocado algo humano, a una casete gastada y por un sampler de poca memoria: el hip hop lo-fi de una tecla. CINTA tuerce la cinta y POLVO baja el muestreo.',
      'A DX electric piano that turns each key into a minor-ninth chord, played a little human, onto a worn cassette and through a low-memory sampler: one-key lo-fi hip hop. TAPE warps the tape and DUST lowers the sample rate.',
      { ramas: [{ name: 'Piano', inst: ['surgeon', {}, 'Piano eléctrico DX'], midi: [['chord', {}, 'Menor nueve lo-fi'], ['velour', {}, 'Humanizar']],
                  chain: [['tapelab', {}, 'Casete gastado'], ['mycrush', {}, 'Polvo de sampler']] }],
        asig: [{ m: 0, d: [0, 0, 'wdep'], desde: -20, hasta: 40 }, { m: 1, d: [0, 1, 'srate'], desde: 20, hasta: -25 }], macNom: ['Cinta', 'Polvo'] }],
    /* ---- 22-nov-2026: con MPE ---- */
    ["Pad de cristal y aire MPE", "Glass and Air Pad MPE", "Pads", {"m1": 50, "m2": 50},
      "El pad FM de cristal y el arco con soplo de Elemental, los dos MPE: el dedo abre los dos a la vez. AIRE sube el soplo.",
      "Surgeon’s glass FM pad and Elemental’s breathy bow, both MPE: your finger opens both at once. AIR raises the breath.",
      { ramas: [{"name": "Cristal", "inst": ["surgeon", {}, "Pad de cristal MPE"], "vol": -0.8},
                {"name": "Aire", "inst": ["elemental", {}, "Pad de arco y aire MPE"], "vol": -5.8}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}], macNom: ["Aire", "Brillo"] }],
    ["Coro de senos y aah MPE", "Sine and Aah Choir MPE", "Pads", {"m1": 50, "m2": 40},
      "Los senos de FourMS en una nube y el coro aditivo de Texcel: deslizar retuerce los senos y abre el coro. VOCES sube el coro.",
      "FourMS’s sines in a cloud and Texcel’s additive choir: sliding twists the sines and opens the choir. VOICES raises the choir.",
      { ramas: [{"name": "Senos", "inst": ["fourms", {}, "Coro de senos MPE"], "chain": [["cloudverb", {}, "Nube ancha"]], "vol": 0.7},
                {"name": "Voces", "inst": ["texcel", {}, "Coro aah MPE"], "vol": -3.3}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "mix"], "desde": -16, "hasta": 24}], macNom: ["Voces", "Nube"] }],
    ["Pad de PWM y cuerdas MPE", "PWM and Strings Pad MPE", "Pads", {"m1": 50, "m2": 50},
      "Dos Raids MPE en capa: el PWM y la máquina de cuerdas. El deslizamiento abre los dos filtros y CORTE los mueve juntos.",
      "Two MPE Raids layered: the PWM pad and the string machine. Sliding opens both filters and CUTOFF moves them together.",
      { ramas: [{"name": "PWM", "inst": ["raids", {}, "Pad de PWM MPE"]},
                {"name": "Cuerdas", "inst": ["raids", {}, "Máquina de cuerdas MPE"], "vol": -3, "pan": 0}],
        asig: [{"m": 0, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}, {"m": 0, "d": [1, "i", "fCut"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Corte", "Cuerdas"] }],
    ["Amanecer en capas MPE", "Layered Dawn MPE", "Pads", {"m1": 50, "m2": 40},
      "El amanecer espectral de Texcel, el barrido de HarmOSC y una sala oscura detrás: un pad que crece con el dedo.",
      "Texcel’s spectral dawn, HarmOSC’s slow sweep and a dark hall behind: a pad that grows under your finger.",
      { ramas: [{"name": "Amanecer", "inst": ["texcel", {}, "Amanecer espectral MPE"], "chain": [["riiiverb", {"mix": 0.25}, "Hall oscuro"]], "vol": 1},
                {"name": "Morph", "inst": ["harmosc", {}, "Barrido lento MPE"], "vol": -4}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "decay"], "desde": -12, "hasta": 18}], macNom: ["Morph", "Sala"] }],
    ["Pad de dos mundos MPE", "Two Worlds Pad MPE", "Pads", {"m1": 50},
      "Raids a la izquierda y Surgeon a la derecha, los dos MPE: el estéreo sale de dos motores distintos. MEZCLA pasa de uno a otro.",
      "Raids on the left and Surgeon on the right, both MPE: the stereo comes from two different engines. MIX moves from one to the other.",
      { ramas: [{"name": "Analógico", "inst": ["raids", {}, "Tabla que respira MPE"], "pan": -40, "vol": -4.2},
                {"name": "FM", "inst": ["surgeon", {}, "Pad ambiental FM MPE"], "pan": 40, "vol": -7.2}],
        asig: [{"m": 0, "d": [0, "i", "vol"], "desde": -12, "hasta": 12}, {"m": 0, "d": [1, "i", "vol"], "desde": 12, "hasta": -12}], macNom: ["Mezcla"] }],
    ["Pad de órgano en nube MPE", "Cloud Organ Pad MPE", "Pads", {"m1": 40, "m2": 50},
      "El órgano lejano de HarmOSC dentro de una nube de Beads: el dedo abre el morph y la nube lo alarga.",
      "HarmOSC’s distant organ inside a Beads cloud: your finger opens the morph and the cloud stretches it.",
      { ramas: [{"name": "Órgano", "inst": ["harmosc", {}, "Órgano lejano MPE"], "chain": [["cloudverb", {}, "Retorno Beads largo"]], "vol": 1.7}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 0, "t"], "desde": -10, "hasta": 10}], macNom: ["Nube", "Tiempo"] }],
    ["Neón en capas MPE", "Layered Neon MPE", "Pads", {"m1": 50, "m2": 30},
      "Dos Modulor MPE en capa con un eco de cinta mezclado abajo: el synthwave que se abre con el dedo.",
      "Two MPE Modulors layered with a tape echo mixed underneath: synthwave that opens under your finger.",
      { ramas: [{"name": "Neón", "inst": ["modulor", {}, "Neón 2019 MPE"], "chain": [["dublay", {"mix": 25}, "Corcheas de cinta"]]},
                {"name": "Tabla", "inst": ["modulor", {}, "Pad de tabla MPE"], "vol": -4}],
        asig: [{"m": 0, "d": [0, "i", "fcut"], "desde": -15, "hasta": 15}, {"m": 0, "d": [1, "i", "fcut"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "fb"], "desde": -12, "hasta": 28}], macNom: ["Corte", "Eco"] }],
    ["Orquesta de cuerda MPE", "String Orchestra MPE", "Cuerdas", {"m1": 50, "m2": 50},
      "El teclado partido: los chelos de Elemental abajo y la sección de Texcel arriba se cruzan en el Sol. El dedo da arco a los dos.",
      "A split keyboard: Elemental’s cellos below and Texcel’s section above overlap around G. Your finger bows both.",
      { ramas: [{"name": "Violines", "inst": ["texcel", {}, "Sección de cuerda MPE"], "n0": 55, "vol": -0.8},
                {"name": "Chelos", "inst": ["elemental", {}, "Chelo de arco MPE"], "n1": 59, "vol": -2.8}],
        asig: [{"m": 0, "d": [1, "i", "arT"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Arco", "Violines"] }],
    ["Cuerdas en la niebla MPE", "Strings in the Fog MPE", "Cuerdas", {"m1": 40, "m2": 50},
      "La cuerda física de Elemental y la máquina de cuerdas de Raids juntas: cada dedo frota su propia nota.",
      "Elemental’s physical string and Raids’ string machine together: each finger bows its own note.",
      { ramas: [{"name": "Arco", "inst": ["elemental", {}, "Arco en la niebla MPE"]},
                {"name": "Máquina", "inst": ["raids", {}, "Cuerdas frotadas MPE"], "vol": -5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "spc"], "desde": -20, "hasta": 20}], macNom: ["Máquina", "Espacio"] }],
    ["Cuerdas en capas MPE", "Layered Strings MPE", "Cuerdas", {"m1": 50, "m2": 50},
      "Los dieciséis senos de FourMS y el conjunto de cuerdas de Modulor: cuerdas sintéticas que responden al dedo.",
      "FourMS’s sixteen sines and Modulor’s string ensemble: synth strings that follow your finger.",
      { ramas: [{"name": "FourMS", "inst": ["fourms", {}, "Dieciséis cuerdas MPE"], "vol": -1.4},
                {"name": "Conjunto", "inst": ["modulor", {}, "Conjunto de cuerda MPE"], "vol": -5.4}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, "i", "fcut"], "desde": -15, "hasta": 15}], macNom: ["Conjunto", "Corte"] }],
    ["Drone de arco y fibra MPE", "Bow and Fibre Drone MPE", "Drones", {"m1": 40, "m2": 50},
      "Un arco que no acaba y el zumbido fotoeléctrico del ANS: mantener la nota y mover el dedo cambia el color del dron.",
      "An endless bow and the ANS’s photoelectric hum: hold the note and move your finger to change the drone’s colour.",
      { ramas: [{"name": "Arco", "inst": ["elemental", {}, "Arco infinito MPE"]},
                {"name": "Fibra", "inst": ["ans58", {}, "Zumbido de fibra MPE"], "vol": -6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "spc"], "desde": -20, "hasta": 20}], macNom: ["Fibra", "Espacio"] }],
    ["Drone de quintas vivo MPE", "Living Fifths Drone MPE", "Drones", {"m1": 40, "m2": 40},
      "La espiral de quintas de FourMS y los impares de HarmOSC en una nube: una sola tecla y el dedo lo hace girar.",
      "FourMS’s spiral of fifths and HarmOSC’s odd partials in a cloud: one key and your finger spins it.",
      { ramas: [{"name": "Quintas", "inst": ["fourms", {}, "Espiral de quintas MPE"], "chain": [["cloudverb", {"mix": 0.3}, "Retorno Beads largo"]], "vol": 1.8},
                {"name": "Impares", "inst": ["harmosc", {}, "Drone de impares MPE"], "vol": -3.2}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "t"], "desde": -8, "hasta": 12}], macNom: ["Impares", "Nube"] }],
    ["Drone grave de órgano MPE", "Deep Organ Drone Layer MPE", "Drones", {"m1": 40, "m2": 50},
      "El órgano FM grave y, por encima del Do central, un tubo soplado de Elemental: catedral con expresión.",
      "The deep FM organ and, above middle C, an Elemental blown pipe: a cathedral with expression.",
      { ramas: [{"name": "Órgano", "inst": ["surgeon", {}, "Órgano grave MPE"]},
                {"name": "Tubo", "inst": ["elemental", {}, "Tubo de órgano MPE"], "vol": -6, "n0": 48}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}], macNom: ["Tubo", "Corte"] }],
    ["Drone de soplo y vocal MPE", "Breath and Vowel Drone MPE", "Drones", {"m1": 50, "m2": 30},
      "Un dron de soplo, otro de vocales y una estela de cubos: el dedo abre la vocal mientras el aire respira.",
      "A breath drone, a vowel drone and a bucket-brigade trail: your finger opens the vowel while the air breathes.",
      { ramas: [{"name": "Elemental", "inst": ["elemental", {}, "Dron que respira MPE"], "chain": [["brigadier", {"mix": 3}, "Estela larga y oscura"]], "vol": -0.5},
                {"name": "Vocales", "inst": ["raids", {}, "Drone de vocales MPE"], "vol": -4.5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "fb"], "desde": -9, "hasta": 21}], macNom: ["Vocales", "Eco"] }],
    ["Drone ominoso MPE", "Ominous Drone Layer MPE", "Drones", {"m1": 40, "m2": 60},
      "El ominoso de Elemental con un dron FM inarmónico debajo: para cine, con el dedo moviendo la tensión.",
      "Elemental’s ominous patch with an inharmonic FM drone underneath: for film, with your finger moving the tension.",
      { ramas: [{"name": "Ominoso", "inst": ["elemental", {}, "Ominoso MPE"], "vol": -0.5},
                {"name": "Inarmónico", "inst": ["surgeon", {}, "Drone inarmónico MPE"], "vol": -6.5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "spc"], "desde": -24, "hasta": 16}], macNom: ["Metal", "Espacio"] }],
    ["Sub de dub y zumbido MPE", "Dub Sub and Hum MPE", "Drones", {"m1": 40, "m2": 50},
      "El sub de dub de Modulor y un zumbido de Raids por encima: el grave que tiembla con la presión.",
      "Modulor’s dub sub and a Raids hum on top: low end that trembles with pressure.",
      { ramas: [{"name": "Sub", "inst": ["modulor", {}, "Drone sub de dub MPE"]},
                {"name": "Zumbido", "inst": ["raids", {}, "Drone de zumbido MPE"], "vol": -8, "n0": 36}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fcut"], "desde": -15, "hasta": 15}], macNom: ["Zumbido", "Corte"] }],
    ["Marea de fotocélulas MPE", "Photocell Tide MPE", "Texturas", {"m1": 50, "m2": 40},
      "Ruido de marea del ANS abajo y gotas arriba del Do central: una textura que se toca como un paisaje.",
      "The ANS’s noise tide below and drops above middle C: a texture you play like a landscape.",
      { ramas: [{"name": "Marea", "inst": ["ans58", {}, "Marea de ruido MPE"]},
                {"name": "Gotas", "inst": ["ans58", {}, "Gotas MPE"], "vol": -4, "n0": 60}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "bri"], "desde": -12, "hasta": 18}], macNom: ["Gotas", "Brillo"] }],
    ["Lluvia y gong MPE", "Rain and Gong MPE", "Texturas", {"m1": 40, "m2": 40},
      "Dos texturas de Texcel en capa y una nube: armónicos que caen sobre un gong que deriva.",
      "Two Texcel textures layered with a cloud: harmonics falling onto a drifting gong.",
      { ramas: [{"name": "Lluvia", "inst": ["texcel", {}, "Lluvia armónica MPE"], "chain": [["cloudverb", {"mix": 0.3}, "Nube ancha"]], "vol": 1.2},
                {"name": "Gong", "inst": ["texcel", {}, "Gong en deriva MPE"], "vol": -3.8}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "t"], "desde": -8, "hasta": 12}], macNom: ["Gong", "Nube"] }],
    ["Partículas en la nube MPE", "Particles in the Cloud MPE", "Texturas", {"m1": 50, "m2": 50},
      "La lluvia de partículas de Elemental en una nube a punto de congelarse: el dedo cambia la geometría de cada gota.",
      "Elemental’s particle rain in a cloud on the verge of freezing: your finger changes each drop’s geometry.",
      { ramas: [{"name": "Partículas", "inst": ["elemental", {}, "Lluvia de grano MPE"], "chain": [["cloudverb", {}, "A punto de congelar"]], "vol": 3.1}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, "i", "spc"], "desde": -20, "hasta": 20}], macNom: ["Nube", "Espacio"] }],
    ["Viento y granos MPE", "Wind and Grains MPE", "Texturas", {"m1": 50, "m2": 40},
      "Viento afinado, una nube de granos y una flauta lejana arriba: textura de paisaje con tres capas que se abren con el dedo.",
      "Tuned wind, a grain cloud and a distant flute up top: a landscape texture with three layers that open under your finger.",
      { ramas: [{"name": "Viento", "inst": ["raids", {}, "Viento afinado MPE"], "vol": -1.3},
                {"name": "Granos", "inst": ["raids", {}, "Nube granular MPE"], "vol": -5.3},
                {"name": "Flauta", "inst": ["elemental", {}, "Flauta lejana MPE"], "vol": -9.3, "n0": 60}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -12, "hasta": 18}], macNom: ["Granos", "Flauta"] }],
    ["Pliegue de Messiaen MPE", "Messiaen Fold MPE", "Texturas", {"m1": 40, "m2": 30},
      "Los modos de Messiaen de FourMS y su pliegue Chebyshev en capa: el dedo retuerce las dos capas a la vez.",
      "FourMS’s Messiaen modes and its Chebyshev fold layered: your finger twists both layers at once.",
      { ramas: [{"name": "Messiaen", "inst": ["fourms", {}, "Coro de Messiaen MPE"]},
                {"name": "Chebyshev", "inst": ["fourms", {}, "Pliegue Chebyshev MPE"], "vol": -6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "wa"], "desde": -9, "hasta": 21}], macNom: ["Pliegue", "Warp"] }],
    ["Enjambres en capas MPE", "Layered Swarms MPE", "Texturas", {"m1": 40, "m2": 50},
      "El enjambre de racimos primos de Modulor y el de Raids en la niebla: cientos de osciladores que el dedo abre.",
      "Modulor’s prime-cluster swarm and Raids’ foggy swarm: hundreds of oscillators that your finger opens up.",
      { ramas: [{"name": "Enjambre", "inst": ["modulor", {}, "Enjambre primo MPE"]},
                {"name": "Niebla", "inst": ["raids", {}, "Enjambre en niebla MPE"], "vol": -5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fcut"], "desde": -15, "hasta": 15}], macNom: ["Niebla", "Corte"] }],
    ["Lead de flauta y sierra MPE", "Flute and Saw Lead MPE", "Leads", {"m1": 30, "m2": 50},
      "Una flauta física con un lead cuadrado por debajo: el dedo sopla más y abre el filtro, la inflexión hace el portamento.",
      "A physical flute with a square lead underneath: your finger blows harder and opens the filter, bend does the portamento.",
      { ramas: [{"name": "Flauta", "inst": ["elemental", {}, "Flauta soplada MPE"]},
                {"name": "Sierra", "inst": ["raids", {}, "Lead cuadrado MPE"], "vol": -8}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -9, "hasta": 21}, {"m": 1, "d": [0, "i", "soN"], "desde": -15, "hasta": 15}], macNom: ["Sierra", "Soplo"] }],
    ["Lead de clarinetes MPE", "Clarinet Lead MPE", "Leads", {"m1": 50},
      "Dos clarinetes aditivos al unísono: cada uno abre sus armónicos de una manera con el dedo.",
      "Two additive clarinets in unison: each opens its harmonics its own way under your finger.",
      { ramas: [{"name": "HarmOSC", "inst": ["harmosc", {}, "Clarinete impar MPE"], "vol": -2.1},
                {"name": "Texcel", "inst": ["texcel", {}, "Chalumeau MPE"], "vol": -5.1}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Chalumeau"] }],
    ["Hoover expresivo MPE", "Expressive Hoover MPE", "Leads", {"m1": 40, "m2": 30},
      "El hoover y la sincronía de Raids con un ping-pong oscuro: rave de los 90 con portamento de dedo.",
      "Raids’ hoover and sync sweep with a dark ping-pong: 90s rave with finger portamento.",
      { ramas: [{"name": "Hoover", "inst": ["raids", {}, "Hoover MPE"], "chain": [["delay", {"mix": 0.25}, "Ping-pong oscuro"]], "vol": 4.1},
                {"name": "Sincronía", "inst": ["raids", {}, "Sincronía barrida MPE"], "vol": -1.9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "fb"], "desde": -9, "hasta": 21}], macNom: ["Sincronía", "Eco"] }],
    ["Lead FM con cinta MPE", "Taped FM Lead MPE", "Leads", {"m1": 40, "m2": 30},
      "El lead FM áspero de Surgeon por una cinta y un eco de cinta: el dedo sube el índice y la cinta lo redondea.",
      "Surgeon’s rough FM lead through tape and a tape echo: your finger raises the index and the tape rounds it off.",
      { ramas: [{"name": "Lead", "inst": ["surgeon", {}, "Lead FM áspero MPE"], "chain": [["tapelab", {}, "Cinta a 7,5 ips"], ["dublay", {}, "Corcheas de cinta"]], "vol": 4.4}],
        asig: [{"m": 0, "d": [0, 0, "drive"], "desde": -16, "hasta": 24}, {"m": 1, "d": [0, 1, "mix"], "desde": -12, "hasta": 28}], macNom: ["Cinta", "Eco"] }],
    ["Bajo de goma y sub MPE", "Rubber and Sub Bass MPE", "Bajos", {"m1": 50, "m2": 50},
      "El bajo de goma FM con un sub de seno de Modulor: el dedo hace hablar a la goma y el sub sostiene.",
      "The FM rubber bass with a Modulor sine sub: your finger makes the rubber talk while the sub holds.",
      { ramas: [{"name": "Caucho", "inst": ["surgeon", {}, "Bajo de goma FM MPE"], "vol": -2},
                {"name": "Sub", "inst": ["modulor", {}, "Bajo dub de seno MPE"], "vol": -6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}], macNom: ["Sub", "Corte"] }],
    ["Reese en capas MPE", "Layered Reese MPE", "Bajos", {"m1": 40, "m2": 50},
      "Tres Reese MPE a la vez: analógico, FM y el clásico de Modulor. El dedo abre los tres y la inflexión los dobla juntos.",
      "Three MPE Reeses at once: analogue, FM and Modulor’s classic. Your finger opens all three and bend bends them together.",
      { ramas: [{"name": "Raids", "inst": ["raids", {}, "Reese de los 90 MPE"], "vol": -3},
                {"name": "FM", "inst": ["surgeon", {}, "Reese FM MPE"], "vol": -7},
                {"name": "Clásico", "inst": ["modulor", {}, "Reese clásico MPE"], "vol": -9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "fcut"], "desde": -15, "hasta": 15}], macNom: ["FM", "Corte"] }],
    ["Ácido de dos motores MPE", "Two-Engine Acid MPE", "Bajos", {"m1": 40, "m2": 40},
      "Una 303 de Raids y un ácido FM juntos: el dedo hace el barrido del filtro en cada nota, sin tocar el mando.",
      "A Raids 303 and an FM acid together: your finger does the filter sweep on every note, without touching a knob.",
      { ramas: [{"name": "303", "inst": ["raids", {}, "Ácido 303 MPE"], "vol": -0.9},
                {"name": "FM", "inst": ["surgeon", {}, "Bajo ácido FM MPE"], "vol": -5.9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fRes"], "desde": -12, "hasta": 18}], macNom: ["FM", "Resonancia"] }],
    ["Bajos retorcidos MPE", "Twisted Basses MPE", "Bajos", {"m1": 40, "m2": 30},
      "Los dos bajos de FourMS en capa: deslizar el dedo retuerce la onda hasta que gruñe.",
      "FourMS’s two basses layered: sliding your finger twists the wave until it growls.",
      { ramas: [{"name": "Retorcido", "inst": ["fourms", {}, "Bajo retorcido MPE"], "vol": 1},
                {"name": "Plegado", "inst": ["fourms", {}, "Bajo plegado MPE"], "vol": -4}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "wa"], "desde": -9, "hasta": 21}], macNom: ["Pliegue", "Warp"] }],
    ["Campanas de cristal MPE", "Glass Bells MPE", "Campanas", {"m1": 40, "m2": 30},
      "Una campana física de vidrio y otra FM de hielo con ecos que se oscurecen: el dedo cambia el metal de cada golpe.",
      "A physical glass bell and an icy FM one with darkening echoes: your finger changes the metal of each strike.",
      { ramas: [{"name": "Vidrio", "inst": ["elemental", {}, "Campana de vidrio MPE"], "chain": [["brigadier", {"mix": 3}, "Ecos que se oscurecen"]], "vol": 1.6},
                {"name": "Hielo", "inst": ["surgeon", {}, "Campanas de hielo MPE"], "vol": -4.4}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "fb"], "desde": -9, "hasta": 21}], macNom: ["Hielo", "Eco"] }],
    ["Campanas de iglesia MPE", "Church Bells MPE", "Campanas", {"m1": 50, "m2": 40},
      "La campana aditiva de Texcel y las tubulares FM en una nave: cada campana se abre al deslizar.",
      "Texcel’s additive bell and the FM tubular bells in a nave: each bell opens as you slide.",
      { ramas: [{"name": "Iglesia", "inst": ["texcel", {}, "Campana de iglesia MPE"], "chain": [["riiiverb", {"mix": 0.25}, "Nave larga"]], "vol": 0.9},
                {"name": "Tubulares", "inst": ["surgeon", {}, "Campanas tubulares MPE"], "vol": -3.1}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "decay"], "desde": -12, "hasta": 18}], macNom: ["Tubulares", "Nave"] }],
    ["Vibráfonos MPE", "Vibraphones MPE", "Campanas", {"m1": 50},
      "Un vibráfono FM y otro aditivo al unísono: el dedo abre el brillo de las láminas.",
      "An FM and an additive vibraphone in unison: your finger opens up the bars’ brightness.",
      { ramas: [{"name": "FM", "inst": ["surgeon", {}, "Vibráfono MPE"], "chain": [["apan", {}, "Trémolo estéreo"]], "vol": -0.8},
                {"name": "Aditivo", "inst": ["texcel", {}, "Vibráfono MPE"], "vol": -3.8}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Aditivo"] }],
    ["Glockenspiel y caja MPE", "Glock and Music Box MPE", "Campanas", {"m1": 50},
      "El glockenspiel FM y la caja de música de HarmOSC: para melodías de nana que se iluminan con el dedo.",
      "The FM glockenspiel and HarmOSC’s music box: lullaby melodies that light up under your finger.",
      { ramas: [{"name": "Glock", "inst": ["surgeon", {}, "Glockenspiel MPE"], "vol": -2.2},
                {"name": "Caja", "inst": ["harmosc", {}, "Caja de música MPE"], "vol": -6.2}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Caja"] }],
    ["Piano eléctrico doble MPE", "Double E-Piano MPE", "Teclas", {"m1": 40, "m2": 30},
      "El DX de toda la vida con un eléctrico de senos debajo: el dedo da más campana a cada nota.",
      "The classic DX with a sine electric piano underneath: your finger adds more bell to each note.",
      { ramas: [{"name": "DX", "inst": ["surgeon", {}, "Piano eléctrico DX MPE"], "chain": [["chorus", {"mix": 1}, "Rhodes con coro"]], "vol": -5.1},
                {"name": "Senos", "inst": ["fourms", {}, "Eléctrico de senos MPE"], "vol": -9.1}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "depth"], "desde": -12, "hasta": 28}], macNom: ["Senos", "Coro"] }],
    ["Wurli y clavinet MPE", "Wurli and Clavinet MPE", "Teclas", {"m1": 50},
      "El teclado partido en el Do central: Wurli abajo y clavinet arriba, los dos FM y MPE. Funk con una mano en cada uno.",
      "The keyboard split at middle C: Wurli below and clavinet above, both FM and MPE. Funk with one hand on each.",
      { ramas: [{"name": "Wurli", "inst": ["surgeon", {}, "Wurli FM MPE"], "n1": 59, "vol": 0.5},
                {"name": "Clavinet", "inst": ["surgeon", {}, "Clavinet FM MPE"], "n0": 60, "vol": -1.5}],
        asig: [{"m": 0, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}, {"m": 0, "d": [1, "i", "fCut"], "desde": -15, "hasta": 15}], macNom: ["Corte"] }],
    ["Piano preparado vivo MPE", "Living Prepared Piano MPE", "Teclas", {"m1": 30, "m2": 50},
      "El piano preparado de Elemental en una sala grande: el dedo cambia la geometría de los tornillos de cada cuerda.",
      "Elemental’s prepared piano in a big room: your finger changes the geometry of each string’s screws.",
      { ramas: [{"name": "Piano", "inst": ["elemental", {}, "Piano preparado MPE"], "chain": [["riiiverb", {}, "Sala grande"]], "vol": -1.7}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -12, "hasta": 28}, {"m": 1, "d": [0, "i", "bri"], "desde": -15, "hasta": 15}], macNom: ["Sala", "Brillo"] }],
    ["Órgano de dos teclados MPE", "Two-Manual Organ MPE", "Órganos", {"m1": 50},
      "Abajo el flautado y arriba el lleno con mixtura, como dos teclados de un órgano de tubos que se abren con el dedo.",
      "The flue stop below and the full mixture above, like two manuals of a pipe organ that open under your finger.",
      { ramas: [{"name": "Flautado", "inst": ["texcel", {}, "Flautado de 8 pies MPE"], "n1": 59, "vol": 1.3},
                {"name": "Lleno", "inst": ["texcel", {}, "Lleno con mixtura MPE"], "n0": 60, "vol": -1.7}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Lleno"] }],
    ["Órgano de jazz MPE", "Jazz Organ MPE", "Órganos", {"m1": 50, "m2": 40},
      "El registro de jazz de HarmOSC por un rotativo y el órgano de FourMS debajo: el dedo empuja los registros.",
      "HarmOSC’s jazz registration through a rotary and FourMS’s organ underneath: your finger pushes the drawbars.",
      { ramas: [{"name": "Registro", "inst": ["harmosc", {}, "Registro de jazz MPE"], "chain": [["desphas", {}, "Rotativo"]]},
                {"name": "Registros", "inst": ["fourms", {}, "Órgano registros MPE"], "vol": -6}],
        asig: [{"m": 0, "d": [0, 0, "rate"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}], macNom: ["Rotativo", "Registros"] }],
    ["Metales de los 80 MPE", "80s Brass MPE", "Metales", {"m1": 40, "m2": 50},
      "CS-80, OB y metales FM: la sección de metales de una banda sonora de los 80, con el dedo abriendo el filtro como en el CS-80.",
      "CS-80, OB and FM brass: the brass section of an 80s soundtrack, with your finger opening the filter like on the CS-80.",
      { ramas: [{"name": "CS-80", "inst": ["raids", {}, "Metales CS-80 MPE"], "vol": -3.1},
                {"name": "OB", "inst": ["raids", {}, "Metales OB MPE"], "vol": -6.1},
                {"name": "FM", "inst": ["surgeon", {}, "Metales sintéticos MPE"], "vol": -9.1}],
        asig: [{"m": 0, "d": [2, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, "i", "fCut"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, "i", "fCut"], "desde": -15, "hasta": 15}], macNom: ["FM", "Corte"] }],
    ["Metales con muelle MPE", "Spring Brass MPE", "Metales", {"m1": 30},
      "Metales FM por un muelle de surf: espaguetis western con el dedo abriendo el soplo.",
      "FM brass through a surf spring: spaghetti western with your finger opening the blow.",
      { ramas: [{"name": "Metales", "inst": ["surgeon", {}, "Metales FM MPE"], "chain": [["dublay", {}, "Muelle de surf"]], "vol": 0.9}],
        asig: [{"m": 0, "d": [0, 0, "rev"], "desde": -12, "hasta": 28}], macNom: ["Muelle"] }],
    ["Pluck de dos costas MPE", "Two-Coast Pluck MPE", "Plucks", {"m1": 40, "m2": 30},
      "El pluck de costa oeste de HarmOSC y el de filtro de Raids, con un ping-pong: el dedo abre cada nota.",
      "HarmOSC’s west-coast pluck and Raids’ filter pluck, with a ping-pong: your finger opens each note.",
      { ramas: [{"name": "Oeste", "inst": ["harmosc", {}, "Pluck costa oeste MPE"], "chain": [["delay", {"mix": 0.25}, "Ping-pong a corcheas"]], "vol": 4.6},
                {"name": "Filtro", "inst": ["raids", {}, "Pluck de filtro MPE"], "vol": 0.6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "fb"], "desde": -9, "hasta": 21}], macNom: ["Filtro", "Eco"] }],
    ["Kalimba en sala MPE", "Kalimba Room MPE", "Plucks", {"m1": 40, "m2": 30},
      "La kalimba plegada y el pluck de quintas de FourMS: el dedo retuerce cada lengüeta.",
      "FourMS’s folded kalimba and fifths pluck: your finger twists every tine.",
      { ramas: [{"name": "Kalimba", "inst": ["fourms", {}, "Kalimba plegada MPE"], "chain": [["riiiverb", {}, "Cabina"]], "vol": -1.1},
                {"name": "Quintas", "inst": ["fourms", {}, "Pluck de quintas MPE"], "vol": -7.1}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "mix"], "desde": -12, "hasta": 28}], macNom: ["Quintas", "Sala"] }],
    ["Stab de dub vivo MPE", "Living Dub Stab MPE", "Stabs", {"m1": 40, "m2": 30},
      "El acorde de cinta dub de Modulor en MPE: cada acorde se abre con el dedo y se pierde en el eco de cinta y el muelle.",
      "Modulor’s dub tape chord in MPE: each chord opens under your finger and dissolves into tape echo and spring.",
      { ramas: [{"name": "Acorde", "inst": ["modulor", {}, "Acorde de cinta MPE"], "chain": [["dublay", {}, "Stab con muelle"], ["riiiverb", {"mix": 0.15}, "Cola dub"]], "vol": 3.6}],
        asig: [{"m": 0, "d": [0, 0, "fb"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 1, "mix"], "desde": -12, "hasta": 28}], macNom: ["Eco", "Cola"] }],
    ["Stab de Detroit MPE", "Detroit Stab MPE", "Stabs", {"m1": 40, "m2": 30},
      "El acorde de Detroit y un stab rave menor: cada dedo abre su acorde como un filtro de 909.",
      "The Detroit chord and a minor rave stab: each finger opens its chord like a filter on a 909 jam.",
      { ramas: [{"name": "Detroit", "inst": ["modulor", {}, "Acorde de Detroit MPE"], "chain": [["brigadier", {"mix": 3}, "Tiro de dub techno"]]},
                {"name": "Rave", "inst": ["modulor", {}, "Stab rave menor MPE"], "vol": -6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}, {"m": 1, "d": [0, 0, "fb"], "desde": -9, "hasta": 21}], macNom: ["Rave", "Eco"] }],
    ["Escáner y robot MPE", "Scanner and Robot MPE", "Experimentales", {"m1": 40},
      "El escáner aleatorio de HarmOSC y la voz de robot de Raids: ruidos que se tocan nota a nota con el dedo.",
      "HarmOSC’s random scanner and Raids’ robot voice: noises you play note by note with your finger.",
      { ramas: [{"name": "Escáner", "inst": ["harmosc", {}, "Escáner aleatorio MPE"], "vol": 0.7},
                {"name": "Robot", "inst": ["raids", {}, "Voz de robot MPE"], "vol": -4.3}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}], macNom: ["Robot"] }],
    ["Cascada que gotea MPE", "Dripping Cascade MPE", "Experimentales", {"m1": 50},
      "La cascada FM y el agua que gotea de FourMS, con trozos al revés: experimental y tocable.",
      "FourMS’s FM cascade and dripping water, with reversed slices: experimental yet playable.",
      { ramas: [{"name": "Cascada", "inst": ["fourms", {}, "Cascada FM MPE"], "chain": [["glitch", {"mix": 0.5}, "Ecos al revés"]], "vol": -5.2},
                {"name": "Agua", "inst": ["fourms", {}, "Agua que gotea MPE"], "vol": -9.2, "n0": 60}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Agua"] }],
    ["Metal roto y chatarra MPE", "Broken Metal and Scrap MPE", "Experimentales", {"m1": 40},
      "Metal roto de Raids y chatarra FM: percusión industrial afinada que el dedo dobla y retuerce.",
      "Raids’ broken metal and FM scrap: tuned industrial percussion that your finger bends and twists.",
      { ramas: [{"name": "Roto", "inst": ["raids", {}, "Metal roto MPE"], "vol": -4.9},
                {"name": "Chatarra", "inst": ["surgeon", {}, "Chatarra MPE"], "vol": -9.9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -12, "hasta": 18}], macNom: ["Chatarra"] }],
    /* ---- 12-dic-2026: con los instrumentos y efectos nuevos (CADENAS DE INSTRUMENTOS · 12-DIC).
       Una rama puede llevar una Cadena de efectos con reparto; sus macros mueven
       los mandos de dentro con [rama, dispositivo, [rama, dispositivo], mando]. ---- */
    ["Bajo FM: sub firme y dientes", "FM bass: solid sub and teeth", "Bajos", {"m1": 50, "m2": 50},
      "Un bajo FM partido en 120 Hz: el sub, limpio y en mono, y por encima una distorsión de tabla que se oye en cualquier altavoz. MORDIDA aprieta la distorsión y MEDIOS la sube.",
      "An FM bass split at 120 Hz: the sub, clean and in mono, and above it a wavetable distortion you hear on any speaker. BITE pushes the distortion and MIDS raises it.",
      { ramas: [{"inst": ["bishop", {}, "> FM.BASS"], "chain": [["rack", {}, "Bajo: sub limpio y medios rotos"]], "vol": 1}],
        asig: [{"m": 0, "d": [0, 0, [1, 0], "drive"], "desde": -20, "hasta": 20}, {"m": 1, "d": [0, 0, [1, 1], "gain"], "desde": -8.3, "hasta": 8.3}], macNom: ["Mordida", "Medios"] }],
    ["Bajo de dos máquinas", "Two-machine bass", "Bajos", {"m1": 50, "m2": 50, "m3": 50},
      "Un bajo analógico de los ochenta con uno FM encima que le pone la punta, y un moldeador en la capa FM. FM la sube, CORTE abre el analógico y CUERPO alarga cada nota.",
      "An eighties analogue bass with an FM one on top adding the edge, and a shaper on the FM layer. FM raises it, CUTOFF opens the analogue one and BODY lengthens every note.",
      { ramas: [{"name": "Analógico", "inst": ["obi", {}, "OBX Bass 1"], "vol": 0.3},
                {"name": "FM", "inst": ["bishop", {}, "SYNBASS 54"], "chain": [["transit", {}, "Bajo con ataque"]], "vol": -6.2}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -10, "hasta": 10}, {"m": 1, "d": [0, "i", "cut"], "desde": -20, "hasta": 20}, {"m": 2, "d": [1, 0, "sos"], "desde": -15, "hasta": 15}], macNom: ["FM", "Corte", "Cuerpo"] }],
    ["Bajo de ondículas y fase", "Wavelet and phase bass", "Bajos", {"m1": 50, "m2": 50},
      "Un Reese de ondículas y un bajo de distorsión de fase a la vez, con un moldeador que adelanta el golpe. FASE sube el segundo y CUERPO alarga cada nota.",
      "A wavelet Reese and a phase-distortion bass together, with a shaper bringing the hit forward. PHASE raises the second and BODY lengthens every note.",
      { ramas: [{"name": "Ondículas", "inst": ["oktowallet", {}, "A · Reese grave"], "chain": [["transit", {}, "Bajo con ataque"]], "vol": -2.7},
                {"name": "Fase", "inst": ["cztop", {}, "SYNTH.BASS"], "vol": -6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -8, "hasta": 8}, {"m": 1, "d": [0, 0, "sos"], "desde": -15, "hasta": 15}], macNom: ["Fase", "Cuerpo"] }],
    ["Bajo de doo-wop con sub", "Doo-wop bass with sub", "Bajos", {"m1": 50, "m2": 50},
      "El bajo cantado del coro de formantes con un seno grave debajo que lo sostiene: el bajo de un grupo vocal de los cincuenta, con suelo de club. SUB sube el seno y VOCAL cambia la vocal del cantante.",
      "The formant choir’s sung bass with a deep sine underneath holding it up: a fifties vocal group’s bass, with a club floor. SUB raises the sine and VOWEL changes the singer’s vowel.",
      { ramas: [{"name": "Voz", "inst": ["choirucca", {}, "Bajo de doo-wop"], "chain": [["comp", {}, "Bajo óptico"]], "vol": -4.2},
                {"name": "Sub", "inst": ["surgeon", {}, "Sub de seno"], "vol": -3}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "vw"], "desde": -40, "hasta": 40}], macNom: ["Sub", "Vocal"] }],
    ["Lead de 8 bits con eco", "8-bit lead with echo", "Leads", {"m1": 50, "m2": 50},
      "Un lead de pulso estrecho de 8 bits y uno de PWM de un chip de sonido clásico al unísono, con un ping-pong. CHIP sube el segundo y ECO las repeticiones.",
      "A narrow-pulse 8-bit lead and a PWM one from a classic sound chip in unison, with a ping-pong. CHIP raises the second and ECHO the repeats.",
      { ramas: [{"name": "8 bits", "inst": ["retrochips", {}, "NES · 25% lead"], "chain": [["delay", {}, "Ping-pong a corcheas"]], "vol": 2.5},
                {"name": "Chip", "inst": ["retrochips", {}, "C64 8580 · PWM lead"], "vol": -5.1}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "mix"], "desde": -15, "hasta": 15}], macNom: ["Chip", "Eco"] }],
    ["Lead de fase y FM", "Phase and FM lead", "Leads", {"m1": 50, "m2": 50},
      "Un lead de distorsión de fase y otro FM a la vez, por un eco de cinta. FM sube el segundo y ECO las repeticiones.",
      "A phase-distortion lead and an FM one together, through a tape echo. FM raises the second and ECHO the repeats.",
      { ramas: [{"name": "Fase", "inst": ["cztop", {}, "SYNTH.LEAD 1"], "chain": [["dublay", {}, "Corcheas de cinta"]], "vol": 2.1},
                {"name": "FM", "inst": ["bishop", {}, "DIGILOG 2"], "vol": -4.9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["FM", "Eco"] }],
    ["Soprano en la catedral", "Soprano in the cathedral", "Leads", {"m1": 50, "m2": 50},
      "Una soprano lírica sin eses que piquen, en un hall de concierto, sobre un lecho espectral de «ooh». LECHO lo sube y SALA la reverb.",
      "A lyric soprano without stinging esses, in a concert hall, over a spectral “ooh” bed. BED raises it and ROOM the reverb.",
      { ramas: [{"name": "Soprano", "inst": ["choirucca", {}, "Soprano lírica"], "chain": [["deess", {}, "Voz aguda"], ["riiiverb", {}, "Hall de concierto"]], "vol": -2.4},
                {"name": "Lecho", "inst": ["padsoniq", {}, "Coro de oohs"], "vol": 1.1}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 1, "mix"], "desde": -25, "hasta": 25}], macNom: ["Lecho", "Sala"] }],
    ["Pad de cristal y ondículas", "Crystal and wavelet pad", "Pads", {"m1": 50, "m2": 50, "m3": 50},
      "Un pad espectral de cristal y un coro de ondículas que se pierde en una nube. ONDÍCULAS sube el coro, NUBE la reverb y BRILLO abre el espectro del pad.",
      "A crystal spectral pad and a wavelet choir fading into a cloud. WAVELETS raises the choir, CLOUD the reverb and BRIGHTNESS opens the pad’s spectrum.",
      { ramas: [{"name": "Cristal", "inst": ["padsoniq", {}, "Pad de cristal"], "vol": 3.1},
                {"name": "Ondículas", "inst": ["oktowallet", {}, "AB · Coro de cristal"], "chain": [["cloudverb", {}, "Nube ancha"]], "vol": -2.2}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 2, "d": [0, "i", "bri"], "desde": -25, "hasta": 25}], macNom: ["Ondículas", "Nube", "Brillo"] }],
    ["Coro infinito", "Endless choir", "Pads", {"m1": 50, "m2": 50, "m3": 50},
      "Un coro de formantes cantando «aah» sobre un coro espectral de catedral, con una placa que no se acaba. ESPECTRO sube el de catedral, COLA la placa y VOCAL cambia la vocal.",
      "A formant choir singing “aah” over a spectral cathedral choir, with a plate that never ends. SPECTRUM raises the cathedral one, TAIL the plate and VOWEL changes the vowel.",
      { ramas: [{"name": "Voces", "inst": ["choirucca", {}, "Coro aah"], "chain": [["riiiverb", {}, "Placa infinita"]], "vol": 0.7},
                {"name": "Espectro", "inst": ["padsoniq", {}, "Coro de catedral"], "vol": -0.8}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 2, "d": [0, "i", "vw"], "desde": -40, "hasta": 40}], macNom: ["Espectro", "Cola", "Vocal"] }],
    ["Pad ancho: centro firme, lados en nube", "Wide pad: solid centre, cloudy sides", "Pads", {"m1": 50, "m2": 50, "m3": 50},
      "Un pad analógico por un reparto M/S: el centro, apretado con compresión de tres bandas; los lados, con coro y una nube. LADOS los sube, PEGADA aprieta el centro y CORTE abre el filtro.",
      "An analogue pad through an M/S split: the centre, tightened with three-band compression; the sides, with chorus and a cloud. SIDES raises them, PUNCH squeezes the centre and CUTOFF opens the filter.",
      { ramas: [{"inst": ["obi", {}, "5 AM Pad"], "chain": [["rack", {"m1": 50, "m2": 50}, null, {"rep": "ms", "ramas": [{"chain": [["otter", {}, "Un pellizco"]]}, {"chain": [["chorus", {}, "Juno modo II"], ["cloudverb", {}, "Nube ancha"], ["util", {}]]}], "asig": [{"m": 0, "d": [1, 2, "gain"], "desde": -12.5, "hasta": 12.5}, {"m": 1, "d": [0, 0, "prof"], "desde": -40, "hasta": 40}], "macNom": ["Lados", "Pegada"]}]]}],
        asig: [{"m": 0, "d": [0, 0, [1, 2], "gain"], "desde": -12.5, "hasta": 12.5}, {"m": 1, "d": [0, 0, [0, 0], "prof"], "desde": -30, "hasta": 30}, {"m": 2, "d": [0, "i", "cut"], "desde": -20, "hasta": 20}], macNom: ["Lados", "Pegada", "Corte"] }],
    ["Consola de 32 bits: cuerdas y coro", "32-bit console: strings and choir", "Pads", {"m1": 50, "m2": 50},
      "Las cuerdas y el coro de una consola de 32 bits a la vez, por una compresión de tres bandas que las pega: la banda sonora de un juego de rol. COROS lo sube y PEGADA aprieta la mezcla.",
      "The strings and choir of a 32-bit console together, through three-band compression that glues them: a role-playing game soundtrack. CHOIR raises it and PUNCH squeezes the mix.",
      { ramas: [{"name": "Cuerdas", "inst": ["retrochips", {}, "PlayStation · Strings"], "chain": [["otter", {}, "Pad brillante"]], "vol": -3.1},
                {"name": "Coros", "inst": ["retrochips", {}, "PlayStation · Choir"], "vol": -4.6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "prof"], "desde": -40, "hasta": 40}], macNom: ["Coros", "Pegada"] }],
    ["Piano eléctrico de dos épocas", "Two-era electric piano", "Teclas", {"m1": 50, "m2": 50, "m3": 50},
      "Un piano eléctrico FM con coro y un moldeador que le suaviza el golpe, y uno de distorsión de fase por debajo. FASE sube el segundo, CORO el coro y GOLPE devuelve o quita el ataque.",
      "An FM electric piano with chorus and a shaper softening its hit, and a phase-distortion one underneath. PHASE raises the second, CHORUS the chorus and HIT brings back or removes the attack.",
      { ramas: [{"name": "FM", "inst": ["bishop", {}, "FmRhodes18"], "chain": [["transit", {}, "Piano más suave"], ["chorus", {}, "Rhodes con coro"]], "vol": 1},
                {"name": "Fase", "inst": ["cztop", {}, "ELEC.PIANO"], "vol": -2.5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -10, "hasta": 10}, {"m": 1, "d": [0, 1, "mix"], "desde": -25, "hasta": 25}, {"m": 2, "d": [0, 0, "atq"], "desde": -10, "hasta": 10}], macNom: ["Fase", "Coro", "Golpe"] }],
    ["Clavinet con wah", "Wah clavinet", "Teclas", {"m1": 50, "m2": 50},
      "Un clavinet de distorsión de fase por un autowah y otro FM al lado: funk de los setenta con una mano. WAH abre el filtro y FM sube el segundo.",
      "A phase-distortion clavinet through an autowah and an FM one beside it: seventies funk with one hand. WAH opens the filter and FM raises the second.",
      { ramas: [{"name": "Fase", "inst": ["cztop", {}, "FUNKY CLAVI.1"], "chain": [["filter", {}, "Autowah funk"]], "vol": -4.8},
                {"name": "FM", "inst": ["bishop", {}, "POWERCLAV"], "vol": -4.1}],
        asig: [{"m": 0, "d": [0, 0, "env"], "desde": -10, "hasta": 10}, {"m": 1, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}], macNom: ["Wah", "FM"] }],
    ["Chip: bajo y arpegio", "Chip: bass and arpeggio", "Teclas", {"m1": 50},
      "El teclado partido en la nota 60: el triángulo de una consola de 8 bits por debajo y sus acordes arpegiados, con eco, por encima. ECO sube las repeticiones.",
      "The keyboard split at note 60: an 8-bit console’s triangle below and its arpeggiated chords, with echo, above. ECHO raises the repeats.",
      { ramas: [{"name": "Bajo", "inst": ["retrochips", {}, "NES · Triangle"], "n1": 59, "vol": 1.5},
                {"name": "Arpegio", "inst": ["retrochips", {}, "NES · Arp chords"], "n0": 60, "chain": [["delay", {}, "Eco a negras"]], "vol": 4.1}],
        asig: [{"m": 0, "d": [1, 0, "mix"], "desde": -15, "hasta": 15}], macNom: ["Eco"] }],
    ["Recreativa de 16 bits", "16-bit arcade", "Teclas", {"m1": 50, "m2": 50},
      "El teclado partido en el Fa sostenido de la segunda octava: un bajo slap FM de 16 bits por debajo y sus metales, en una cabina, por encima. METALES los sube y CABINA la sala.",
      "The keyboard split at F♯2: a 16-bit FM slap bass below and its brass, in a booth, above. BRASS raises them and BOOTH the room.",
      { ramas: [{"name": "Bajo", "inst": ["retrochips", {}, "Genesis · Slap"], "n1": 54, "vol": 1.1},
                {"name": "Metales", "inst": ["retrochips", {}, "Genesis · Brass"], "n0": 55, "chain": [["riiiverb", {}, "Cabina"]], "vol": -1.9}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Metales", "Cabina"] }],
    ["Arpegio de 8 bits abierto", "Open 8-bit arpeggio", "Teclas", {"m1": 50},
      "Los acordes arpegiados del chip de sonido de un ordenador de los ochenta, con los graves en mono y los agudos abiertos. ANCHURA abre o cierra los agudos.",
      "An eighties home computer sound chip’s arpeggiated chords, with mono lows and open highs. WIDTH opens or closes the highs.",
      { ramas: [{"inst": ["retrochips", {}, "Commodore 64 · Arp chords"], "chain": [["rack", {}, "Graves en mono, agudos abiertos"], ["delay", {}, "Ping-pong a corcheas"]], "vol": 4.7}],
        asig: [{"m": 0, "d": [0, 0, [2, 0], "anch"], "desde": -50, "hasta": 50}], macNom: ["Anchura"] }],
    ["Órgano y coro de iglesia", "Church organ and choir", "Órganos", {"m1": 50, "m2": 50, "m3": 50},
      "El órgano de ruedas en registro de himno y un coro de catedral detrás, en su nave. COROS sube las voces, NAVE alarga la sala y ALTAVOZ cambia la velocidad del altavoz giratorio.",
      "The tonewheel organ in a hymn registration with a cathedral choir behind it, in its nave. CHOIR raises the voices, NAVE lengthens the hall and SPEAKER changes the rotary speaker’s speed.",
      { ramas: [{"name": "Órgano", "inst": ["borg", {}, "Himno"], "vol": 1.3},
                {"name": "Coros", "inst": ["choirucca", {}, "Coro de catedral"], "chain": [["riiiverb", {}, "Pad en catedral"]], "vol": -1.5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -9, "hasta": 9}, {"m": 1, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 2, "d": [0, "i", "les"], "desde": -50, "hasta": 50}], macNom: ["Coros", "Nave", "Altavoz"] }],
    ["Gospel de domingo", "Sunday gospel", "Órganos", {"m1": 50, "m2": 50},
      "Órgano de gospel apretado por una compresión de tres bandas y un coro que contesta. COROS lo sube y PEGADA aprieta el órgano.",
      "Gospel organ squeezed by three-band compression and a choir that answers. CHOIR raises it and PUNCH squeezes the organ.",
      { ramas: [{"name": "Órgano", "inst": ["borg", {}, "Gospel"], "chain": [["otter", {}, "Un pellizco"]], "vol": -1.3},
                {"name": "Coros", "inst": ["choirucca", {}, "Coro de gospel"], "vol": -1.2}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -9, "hasta": 9}, {"m": 1, "d": [0, 0, "prof"], "desde": -25, "hasta": 25}], macNom: ["Coros", "Pegada"] }],
    ["Órgano: centro seco, lados en sala", "Organ: dry centre, roomy sides", "Órganos", {"m1": 50, "m2": 50},
      "El órgano de jazz por un reparto M/S: el centro queda seco y delante, y sólo los lados se van a la reverb. LADOS sube la sala de los lados y ALTAVOZ cambia la velocidad del altavoz giratorio.",
      "The jazz organ through an M/S split: the centre stays dry and up front, and only the sides go into the reverb. SIDES raises the sides’ room and SPEAKER changes the rotary speaker’s speed.",
      { ramas: [{"inst": ["borg", {}, "Jimmy Smith"], "chain": [["rack", {}, "M/S: reverb en el Side"]], "vol": 1.8}],
        asig: [{"m": 0, "d": [0, 0, [1, 0], "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, "i", "les"], "desde": -50, "hasta": 50}], macNom: ["Lados", "Altavoz"] }],
    ["Órgano de ruedas y ondículas", "Tonewheels and wavelets organ", "Órganos", {"m1": 50, "m2": 50},
      "El órgano de ruedas clásico con un órgano de ondículas por debajo que le da cuerpo y brillo. ONDÍCULAS lo sube y ALTAVOZ cambia la velocidad del giratorio.",
      "The classic tonewheel organ with a wavelet organ underneath that adds body and shine. WAVELETS raises it and SPEAKER changes the rotary’s speed.",
      { ramas: [{"name": "Ruedas", "inst": ["borg", {}, "Standard B"], "vol": -2.1},
                {"name": "Ondículas", "inst": ["oktowallet", {}, "B · Órgano de jazz"], "vol": -4.3}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "les"], "desde": -50, "hasta": 50}], macNom: ["Ondículas", "Altavoz"] }],
    ["Órgano de feria y calíope", "Fairground organ and calliope", "Órganos", {"m1": 50, "m2": 50},
      "La calíope del órgano de ruedas y un órgano de feria FM al unísono: un tiovivo de pueblo. FM sube el de feria y ALTAVOZ cambia la velocidad del giratorio.",
      "The tonewheel organ’s calliope and an FM fairground organ in unison: a village merry-go-round. FM raises the fairground one and SPEAKER changes the rotary’s speed.",
      { ramas: [{"name": "Calíope", "inst": ["borg", {}, "Calíope"], "vol": -4},
                {"name": "FM", "inst": ["surgeon", {}, "Órgano de feria"], "vol": -2.6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, "i", "les"], "desde": -50, "hasta": 50}], macNom: ["FM", "Altavoz"] }],
    ["Sección de metales de tres motores", "Three-engine brass section", "Metales", {"m1": 50, "m2": 50, "m3": 50},
      "Metales analógicos, FM y de distorsión de fase tocando la misma sección, cada uno con su color. FM y FASE suben cada capa y CORTE abre los analógicos.",
      "Analogue, FM and phase-distortion brass playing the same section, each with its own colour. FM and PHASE raise each layer and CUTOFF opens the analogue ones.",
      { ramas: [{"name": "Analógico", "inst": ["obi", {}, "Silky Polybrass"], "chain": [["riiiverb", {}, "Sala grande"]], "vol": 0.3},
                {"name": "FM", "inst": ["bishop", {}, "OB8 BRASS"], "vol": -2},
                {"name": "Fase", "inst": ["cztop", {}, "BRASS 1"], "vol": -4.7}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 2, "d": [0, "i", "cut"], "desde": -20, "hasta": 20}], macNom: ["FM", "Fase", "Corte"] }],
    ["Cuerdas de cámara en capas", "Layered chamber strings", "Cuerdas", {"m1": 50, "m2": 50, "m3": 50},
      "Cuerdas espectrales, analógicas y de distorsión de fase tocando juntas en una sala de concierto. ARCO sube las analógicas, FASE las de fase y SALA la reverb.",
      "Spectral, analogue and phase-distortion strings playing together in a concert hall. BOW raises the analogue ones, PHASE the phase ones and ROOM the reverb.",
      { ramas: [{"name": "Espectro", "inst": ["padsoniq", {}, "Cuerdas de cámara"], "chain": [["riiiverb", {}, "Hall de concierto"]], "vol": 3.6},
                {"name": "Analógicas", "inst": ["obi", {}, "String Section Small"], "vol": -2.3},
                {"name": "Fase", "inst": ["cztop", {}, "STRINGS 1"], "vol": -5.1}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 2, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Arco", "Fase", "Sala"] }],
    ["Pluck: golpe con eco, cuerpo en nube", "Pluck: echoing hit, cloudy body", "Plucks", {"m1": 50, "m2": 50},
      "Un laúd FM por un reparto de transitorio y cuerpo: el golpe de la púa rebota en un ping-pong y el cuerpo se queda en una nube. ECO sube los rebotes y NUBE la reverb del cuerpo.",
      "An FM lute through a transient and body split: the pick’s hit bounces in a ping-pong and the body stays in a cloud. ECHO raises the bounces and CLOUD the body’s reverb.",
      { ramas: [{"inst": ["bishop", {}, "LUTE"], "chain": [["rack", {"m1": 50, "m2": 50, "tsen": 50, "tdur": 40}, null, {"rep": "trans", "ramas": [{"chain": [["delay", {}, "Ping-pong a corcheas"]]}, {"chain": [["cloudverb", {}, "Pluck en nube"]]}], "asig": [{"m": 0, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [1, 0, "mix"], "desde": -25, "hasta": 25}], "macNom": ["Eco", "Nube"]}]], "vol": 3.4}],
        asig: [{"m": 0, "d": [0, 0, [0, 0], "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, 0, [1, 0], "mix"], "desde": -25, "hasta": 25}], macNom: ["Eco", "Nube"] }],
    ["Stab de dub con OTT", "OTT dub stab", "Stabs", {"m1": 50, "m2": 50},
      "Un stab FM por el eco de cinta de los stabs y una compresión de tres bandas que levanta las colas: cada repetición suena tan fuerte como el golpe. ECO sube las repeticiones y COLAS la compresión.",
      "An FM stab through the stab tape echo and three-band compression that lifts the tails: every repeat sounds as loud as the hit. ECHO raises the repeats and TAILS the compression.",
      { ramas: [{"inst": ["bishop", {}, "TECH PULSE"], "chain": [["dublay", {}, "Stab de dub techno"], ["otter", {}, "Colas infinitas"]], "vol": -0.9}],
        asig: [{"m": 0, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}, {"m": 1, "d": [0, 1, "prof"], "desde": -25, "hasta": 25}], macNom: ["Eco", "Colas"] }],
    ["Stab de órgano y coro house", "House organ and choir stab", "Stabs", {"m1": 50, "m2": 50},
      "El stab de órgano house FM con un golpe de coro encima, pegados con una compresión de tres bandas. COROS lo sube y PEGADA aprieta la mezcla.",
      "The FM house organ stab with a choir hit on top, glued with three-band compression. CHOIR raises it and PUNCH squeezes the mix.",
      { ramas: [{"name": "Órgano", "inst": ["surgeon", {}, "Stab de órgano house"], "chain": [["otter", {}, "Piano pegado"]], "vol": -0.5},
                {"name": "Coros", "inst": ["choirucca", {}, "Stab de coro"], "vol": -6.7}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -9, "hasta": 9}, {"m": 1, "d": [0, 0, "prof"], "desde": -12, "hasta": 12}], macNom: ["Coros", "Pegada"] }],
    ["Campanas de cristal FM", "FM crystal bells", "Campanas", {"m1": 50, "m2": 50},
      "Una campana de cristal FM y otra espectral, con un eco de blancas. ESPECTRO sube la segunda y ECO las repeticiones.",
      "An FM glass bell and a spectral one, with a half-note echo. SPECTRUM raises the second and ECHO the repeats.",
      { ramas: [{"name": "FM", "inst": ["bishop", {}, "glassbell"], "chain": [["delay", {}, "Blancas ambient"]], "vol": -1.1},
                {"name": "Espectro", "inst": ["padsoniq", {}, "Campanas de cristal"], "vol": -1.5}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Espectro", "Eco"] }],
    ["Gamelán en la niebla", "Gamelan in the mist", "Campanas", {"m1": 50, "m2": 50, "m3": 50},
      "Tres gamelanes a la vez —dos FM y uno espectral— en una nube: metales de templo que se mezclan solos. ESPECTRO y BRONCE suben cada capa y NUBE la reverb.",
      "Three gamelans at once —two FM and one spectral— in a cloud: temple metals blending on their own. SPECTRUM and BRONZE raise each layer and CLOUD the reverb.",
      { ramas: [{"name": "FM", "inst": ["bishop", {}, "GAMELAN"], "chain": [["cloudverb", {}, "Pluck en nube"]], "vol": -0.6},
                {"name": "Espectro", "inst": ["padsoniq", {}, "Gamelán"], "vol": -2},
                {"name": "Bronce", "inst": ["surgeon", {}, "Gamelán"], "vol": -13.5}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 2, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Espectro", "Bronce", "Nube"] }],
    ["Kalimba, balafón y FM", "Kalimba, balafon and FM", "Campanas", {"m1": 50, "m2": 50, "m3": 50},
      "Una kalimba, un balafón y otra kalimba FM en una sala de madera, con un moldeador que alarga la cola de la FM. BALAFÓN y FM suben cada una y SALA la reverb.",
      "A kalimba, a balafon and an FM kalimba in a wooden room, with a shaper lengthening the FM one’s tail. BALAFON and FM raise each one and ROOM the reverb.",
      { ramas: [{"name": "Kalimba", "inst": ["surgeon", {}, "Kalimba"], "chain": [["riiiverb", {}, "Sala de madera"]], "vol": -6.9},
                {"name": "Balafón", "inst": ["surgeon", {}, "Balafón"], "vol": -3.4},
                {"name": "FM", "inst": ["bishop", {}, "KalimbaEno"], "chain": [["transit", {}, "Pluck con cola"]], "vol": -5.5}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 2, "d": [0, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Balafón", "FM", "Sala"] }],
    ["Susurros en la niebla", "Whispers in the mist", "Texturas", {"m1": 50, "m2": 50, "m3": 50},
      "Un viento de voces sin eses que silben y una neblina espectral, en una nube. NEBLINA la sube, ESES doma más o menos los silbidos y NUBE la reverb.",
      "A wind of voices without hissing esses and a spectral haze, in a cloud. HAZE raises it, ESSES tames the hiss more or less and CLOUD the reverb.",
      { ramas: [{"name": "Voces", "inst": ["choirucca", {}, "Viento de voces"], "chain": [["deess", {}, "Susurro"], ["cloudverb", {}, "Nube ancha"]], "vol": 1.4},
                {"name": "Neblina", "inst": ["padsoniq", {}, "Neblina"], "vol": -3.3}],
        asig: [{"m": 0, "d": [1, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 1, "d": [0, 0, "thr"], "desde": -20, "hasta": 20}, {"m": 2, "d": [0, 1, "mix"], "desde": -25, "hasta": 25}], macNom: ["Neblina", "Eses", "Nube"] }],
    ["Drone de monjes y ondículas", "Monks and wavelets drone", "Drones", {"m1": 50, "m2": 50, "m3": 50},
      "Un zumbido de monjes, un pad de ondículas que se funde y un drone espectral de catedral, en una nube. Mantén una nota grave. ONDÍCULAS y ESPECTRO suben cada capa y NUBE la reverb.",
      "A monks’ hum, a melting wavelet pad and a spectral cathedral drone, in a cloud. Hold a low note. WAVELETS and SPECTRUM raise each layer and CLOUD the reverb.",
      { ramas: [{"name": "Monjes", "inst": ["choirucca", {}, "Zumbido de monjes"], "vol": 4.1},
                {"name": "Ondículas", "inst": ["oktowallet", {}, "A · Pad que se funde"], "vol": -2},
                {"name": "Espectro", "inst": ["padsoniq", {}, "Drone de catedral"], "chain": [["cloudverb", {}, "Nube ancha"]], "vol": -2.4}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "gan"], "desde": -15, "hasta": 15}, {"m": 2, "d": [2, 0, "mix"], "desde": -25, "hasta": 25}], macNom: ["Ondículas", "Espectro", "Nube"] }],
    ["Coro de robots", "Robot choir", "Experimentales", {"m1": 50, "m2": 50, "m3": 50},
      "Una voz de robot de formantes por un phaser, una voz de distorsión de fase y la voz sintetizada de una consola portátil: un coro de máquinas. FASE y CHIP suben cada capa y PHASER lo hace girar más.",
      "A formant robot voice through a phaser, a phase-distortion voice and a handheld console’s synthesised speech: a choir of machines. PHASE and CHIP raise each layer and PHASER makes it swirl more.",
      { ramas: [{"name": "Robot", "inst": ["choirucca", {}, "Voz de robot"], "chain": [["desphas", {}, "Phaser de voz"]], "vol": -2.8},
                {"name": "Fase", "inst": ["cztop", {}, "VOICE 1"], "vol": -2.8},
                {"name": "Chip", "inst": ["retrochips", {}, "Game Boy · Speech"], "vol": -9.6}],
        asig: [{"m": 0, "d": [1, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 1, "d": [2, "i", "vol"], "desde": -15, "hasta": 15}, {"m": 2, "d": [0, 0, "amt"], "desde": -30, "hasta": 30}], macNom: ["Fase", "Chip", "Phaser"] }]
  ]
};

})(); // ── fin de los nombres propios
