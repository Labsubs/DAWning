/* ============================================================================
   RACKS · LAS CADENAS EN EL MCP (fase 6, 16-nov-2026)
   Un agente ve y toca lo de dentro de una Cadena como lo de fuera: las
   órdenes que buscan un dispositivo (`parametros`, `poner_parametros`,
   `encender`, `quitar`, `mover`, `presets`, `cargar_preset`, `modular`…) lo
   encuentran a cualquier profundidad, porque `mcpDevs` baja por las ramas; y
   `estado` y `pista` enseñan las Cadenas con lo que llevan dentro. Lo propio:
     · `insertar … cadena:<id> rama:<n>` mete un efecto en una rama, y
       `poner_instrumento … cadena rama` el instrumento de una rama de una
       Cadena de instrumentos;
     · `cadena`: el árbol de una Cadena —ramas con su mezcla y sus zonas,
       macros con su valor y lo que mueve cada una, con su rango—;
     · `cadena_rama`: añadir, quitar o ajustar una rama;
     · `asignar_macro`: una macro sobre un mando de dentro, con DESDE y HASTA,
       quitarla o ponerle nombre;
     · `agrupar` y `desagrupar`: lo mismo que ⌘G y ⇧⌘G
       (`rackAgruparDatos`, `rackDesagruparDatos`).
   Lo de dentro lleva entrada lateral como lo de fuera (fase 7).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcpDevs, mcpDevTxt, mcpDevJson, mcpCadena, mcpRama, mcpCadenaVer, mcpPodarAsig, mcpScPerdidas, mcpTipo, mcpCarriles, mcpCarril, mcpValor, mcpPonerMando, mcpPos, mcpLargo, mcpAltura, mcpNotas, mcpClip, mcpColor });
Object.defineProperties(globalThis, { mcpRamaTxt: { get: () => mcpRamaTxt, enumerable: true, configurable: true }, mcpPct: { get: () => mcpPct, enumerable: true, configurable: true }, MCP_AGRUPAR_ERR: { get: () => MCP_AGRUPAR_ERR, enumerable: true, configurable: true }, mcpLectura: { get: () => mcpLectura, enumerable: true, configurable: true }, mcpVerPos: { get: () => mcpVerPos, enumerable: true, configurable: true }, mcpVerNota: { get: () => mcpVerNota, enumerable: true, configurable: true } });
const mcpRamaTxt = (rk, k) => {
  const rm = devRamas(rk)[k];
  return 'rama ' + (k + 1) + (rm && rm.name ? ' «' + rm.name + '»' : rm && rm.inst && INSTS[rm.inst.type] ? ' «' + nomDev(rm.inst) + '»' : '');
};
/* Los dispositivos de un canal, en orden de señal y A CUALQUIER PROFUNDIDAD.
   Cada uno con la lista en la que vive (`lista`: midi, inst o audio; `arr`, el
   array, null para un instrumento; `cont`, el canal o la rama que lo lleva) y,
   si está dentro de una Cadena, esa Cadena (`cadena`), su rama (`rama`, desde
   1) y el camino en texto («Cadena (d12) › rama 2 «Seca»»). */
function mcpDevs(c) {
  const l = [];
  const va = (cc, cadena, rama, camino) => {
    const mete = (d, lista, i, arr) => {
      if (!d) return;
      l.push({ d, lista, i, arr, cont: cc, cadena, rama, camino });
      devRamas(d).forEach((rm, k) => va(rm, d, k + 1, (camino ? camino + ' › ' : '') + mcpNomDev(d) + ' › ' + mcpRamaTxt(d, k)));
    };
    (cc.midiChain || []).forEach((d, i) => mete(d, 'midi', i, cc.midiChain));
    if (cc.inst) mete(cc.inst, 'inst', 0, null);
    (cc.chain || []).forEach((d, i) => mete(d, 'audio', i, cc.chain));
  };
  va(c, null, 0, '');
  return l;
}
/* Un dispositivo en texto, con lo que lleve dentro si es una Cadena. */
function mcpDevTxt(d) {
  let s = mcpNomDev(d) + (d.on === false ? ' [apagado]' : '');
  const rs = devRamas(d);
  if (rs.length) s += ' [' + rs.map((rm, k) => {
    const ds = (rm.midiChain || []).map(x => 'midi ' + mcpDevTxt(x)).concat(rm.inst ? [mcpDevTxt(rm.inst)] : [], (rm.chain || []).map(mcpDevTxt));
    return mcpRamaTxt(d, k) + ': ' + (ds.join(', ') || 'vacía');
  }).join('; ') + ']';
  return s;
}
function mcpDevJson(d, conOn) {
  const o = { id: d.id, tipo: d.type };
  if (conOn) o.on = d.on !== false;
  if (esRack(d.type)) o.ramas = devRamas(d).map(rm => ({ id: rm.id, nombre: rm.name || '',
    midi: (rm.midiChain || []).length ? rm.midiChain.map(x => mcpDevJson(x, true)) : undefined,
    instrumento: rm.inst ? mcpDevJson(rm.inst) : undefined, efectos: (rm.chain || []).map(x => mcpDevJson(x, true)) }));
  return o;
}
/* La Cadena de un canal, por id o nombre; sin nombrarla, la única que haya. */
function mcpCadena(c, ref) {
  if (ref == null || ref === '') {
    const rs = mcpDevs(c).filter(x => esRack(x.d.type));
    if (rs.length === 1) return rs[0];
    if (!rs.length) mcpFallo('no_existe', mcpNomCanal(c) + ' no lleva ninguna Cadena.', 'Se pone con insertar dispositivo:rack, o agrupando con la orden agrupar.');
    mcpFallo('ambiguo', mcpNomCanal(c) + ' lleva ' + rs.length + ' Cadenas: di cuál.', rs.map(x => mcpNomDev(x.d) + (x.camino ? ' en ' + x.camino : '')).join(', '));
  }
  const x = mcpDev(c, ref);
  if (!esRack(x.d.type)) mcpFallo('no_permitido', mcpNomDev(x.d) + ' no es una Cadena.');
  return x;
}
/* Una rama, contando desde 1; sin número, la elegida en el panel. */
function mcpRama(rk, n) {
  const rs = devRamas(rk);
  if (n == null) return rs[rackRamaSel(rk)];
  const i = Math.round(+n) - 1;
  if (!(i >= 0 && i < rs.length)) mcpFallo('fuera_de_rango', mcpNomDev(rk) + ' tiene ' + rs.length + ' rama(s): la ' + n + ' no existe.');
  return rs[i];
}
const mcpPct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 10) / 10) + ' %';
/* El árbol de una Cadena, en texto y en datos. */
function mcpCadenaVer(c, x) {
  const rk = x.d, rs = devRamas(rk), inst = !!INSTS[rk.type], p = rk.params || {}, as = rackAsig(rk);
  const lin = [mcpNomDev(rk) + (rk.on === false ? ' [apagada]' : '') + (rk.plegada ? ' [plegada]' : '') + ' en ' + mcpNomCanal(c) + (x.camino ? ' › ' + x.camino : '')
    + ' · ' + rs.length + ' rama(s) · elegida la ' + (rackRamaSel(rk) + 1)];
  lin.push('Macros:');
  const macros = [];
  for (let m = 0; m < RACK_MACROS; m++) {
    const v = +p['m' + (m + 1)] || 0, mias = as.filter(a => a.m === m);
    const asig = mias.map(a => ({ destino: a.d, nombre: rackDestNombre(rk, a.d) || '?', desde: +a.desde || 0, hasta: a.hasta == null ? 100 : +a.hasta }));
    macros.push({ macro: m + 1, nombre: rackMacNombre(rk, m), valor: v, asignaciones: asig });
    lin.push('  ' + (m + 1) + ' «' + rackMacNombre(rk, m) + '» ' + Math.round(v * 10) / 10 + ' %'
      + (asig.length ? ' → ' + asig.map(y => y.nombre + ' [' + y.destino + '] de ' + mcpPct(y.desde) + ' a ' + mcpPct(y.hasta)).join('; ') : ' · sin asignar'));
  }
  lin.push('Ramas:');
  const ramas = rs.map((rm, k) => {
    const z = rackZona(rm);
    lin.push('  ' + mcpRamaTxt(rk, k) + ' (' + rm.id + ') · vol ' + mcpDb(+rm.vol || 0) + ' · pan ' + Math.round(+rm.pan || 0)
      + (rm.mute ? ' · MUDA' : '') + (rm.solo ? ' · SOLO' : '')
      + (inst ? ' · notas ' + z.n0 + '–' + z.n1 + ' · velocidad ' + z.v0 + '–' + z.v1 + ((rm.midiChain || []).length ? ' · midi: ' + rm.midiChain.map(mcpDevTxt).join(', ') : '') + ' · instrumento ' + (rm.inst ? mcpDevTxt(rm.inst) : '(ninguno)') : '')
      + ' · efectos: ' + ((rm.chain || []).map(mcpDevTxt).join(', ') || '(ninguno)'));
    return { rama: k + 1, id: rm.id, nombre: rm.name || '', vol: +rm.vol || 0, pan: +rm.pan || 0, mute: !!rm.mute, solo: !!rm.solo,
      zona: inst ? { notas: [z.n0, z.n1], velocidad: [z.v0, z.v1] } : undefined,
      midi: inst ? (rm.midiChain || []).map(d => mcpDevJson(d, true)) : undefined,
      instrumento: rm.inst ? mcpDevJson(rm.inst) : undefined, efectos: (rm.chain || []).map(d => mcpDevJson(d, true)) };
  });
  return { txt: lin.join('\n'), cadena: rk.id, tipo: rk.type, plegada: !!rk.plegada, ramas, macros };
}
/* Lo de las asignaciones de las Cadenas que apuntan a lo que ya no está dentro. */
function mcpPodarAsig(c) {
  mcpDevs(c).forEach(x => {
    const rk = x.d;
    if (esRack(rk.type) && Array.isArray(rk.asig))
      rk.asig = rk.asig.filter(a => { const pr = autoPartes(a.d); return !!pr && rackTieneDentro(rk, pr.devId); });
  });
}
/* Lo que un preset de Cadena no ha encontrado de su cadena lateral, en texto. */
function mcpScPerdidas() {
  if (!RACK_SC_PERDIDAS.length) return undefined;
  return 'La cadena lateral de ' + RACK_SC_PERDIDAS.map(x => mcpNomDev(x.dev) + ' se disparaba desde «' + x.nombre + '»').join('; ')
    + ', y aquí no hay ninguna pista con ese nombre: se queda con disparo interno (orden cadena_lateral para elegir otra).';
}
const MCP_AGRUPAR_ERR = {
  inst: 'Ese instrumento no se puede agrupar: sólo el instrumento de la pista, y no una Cadena de instrumentos.',
  midi: 'Los dispositivos MIDI no se agrupan en una Cadena.',
  lista: 'Lo que se agrupa tiene que estar en la misma lista (la cadena del canal o la misma rama).',
  seguidos: 'Lo que se agrupa tiene que ir seguido, sin nada en medio.',
  tope: 'Ahí no cabe otra Cadena: pasaría de ' + RACK_PROF_MAX + ' niveles.',
  ramas: 'Sólo se desagrupa una Cadena de una rama: las de varias suenan a la vez, no una detrás de otra.'
};

/* Un tipo de dispositivo, por su clave o por su nombre. */
function mcpTipo(ref, tablas) {
  const q = mcpPlano(ref);
  for (const [nom, tab] of tablas) {
    if (tab[ref]) return { k: ref, tabla: nom };
    const k = Object.keys(tab).find(x => mcpPlano(tab[x].n) === q);
    if (k) return { k, tabla: nom };
  }
  const todos = [];
  tablas.forEach(([, tab]) => Object.keys(tab).forEach(k => todos.push(tab[k].n)));
  mcpFallo('no_existe', 'No hay ningún dispositivo «' + ref + '».', 'Los más parecidos: ' + mcpParecidos(ref, todos).join(', ') + '. La lista entera está en la orden catalogo.');
}

/* Los mandos de un canal como carriles: la misma descripción —rango, unidad,
   opciones, lectura— que usan la automatización y el mapeo. */
function mcpCarriles(c, soloDev) {
  const out = [];
  if (!soloDev) autoLanesMezclador(c).forEach(l => out.push({ l, p: null, dev: null }));
  autoDispositivos(c).forEach(({ dev, meta, grupo }) => {
    if (soloDev && dev !== soloDev) return;
    /* También los mandos que no se automatizan —los de los generadores—:
       se ponen igual, pero no tienen carril (`mcpAjustable`). */
    (meta.p || []).forEach(p => { if (mcpAjustable(p)) out.push({ l: autoLaneDeParam(dev, p, grupo), p, dev }); });
  });
  return out;
}
function mcpCarril(c, devRef, q) {
  const dev = devRef != null && devRef !== '' ? mcpDev(c, devRef).d : null;
  const ls = mcpCarriles(c, dev);
  const porClave = ls.find(x => x.l.k === q); if (porClave) return porClave;
  // `d:<id>:<mando>` de otro canal, o la clave corta del mando (`cut`, `36/tim`)
  const corta = ls.filter(x => x.p && (x.p.k === q)); if (corta.length === 1) return corta[0];
  const p = mcpPlano(q);
  const nom = x => mcpPlano(x.l.n), secNom = x => mcpPlano((x.l.sec ? x.l.sec + ' ' : '') + x.l.n);
  let m = ls.filter(x => nom(x) === p || secNom(x) === p || mcpPlano(x.l.sec + '/' + x.l.n) === p);
  if (!m.length) m = ls.filter(x => secNom(x).includes(p));
  if (m.length === 1) return m[0];
  const ver = x => x.l.k + ' «' + (x.l.sec ? x.l.sec + ' · ' : '') + x.l.n + '»';
  if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' mandos que encajan con «' + q + '».', m.slice(0, 8).map(ver).join(', '));
  mcpFallo('no_existe', 'No hay ningún mando «' + q + '» en ' + (dev ? mcpNomDev(dev) : mcpNomCanal(c)) + '.',
    'Los más parecidos: ' + mcpParecidos(q, ls.map(x => (x.l.sec ? x.l.sec + ' ' : '') + x.l.n)).join(', ') + '. La lista: orden parametros.');
}
/* Un valor en las unidades del panel. Una opción se puede dar por su rótulo. */
function mcpValor(x, v) {
  const l = x.l, p = x.p, lista = p && (p.sw || p.opts);
  const pedido = v;
  if (typeof v === 'boolean') v = v ? 1 : 0;
  if (typeof v === 'string') {
    const s = v.trim();
    if (lista) {
      const q = mcpPlano(s);
      let i = lista.findIndex((o, k) => mcpPlano(o) === q || mcpPlano(l.fmt(k)) === q || mcpPlano(T(o)) === q);
      if (i < 0 && /^-?\d+$/.test(s)) i = +s;
      if (i < 0) mcpFallo('fuera_de_rango', '«' + v + '» no es una opción de ' + l.n + '.', 'Opciones: ' + lista.map((o, k) => l.fmt(k)).join(' · '));
      v = i;
    } else {
      const n = parseFloat(s.replace(',', '.'));
      if (isNaN(n)) mcpFallo('fuera_de_rango', l.n + ' es un número y «' + v + '» no lo es.');
      /* Un «40%» en un mando que no se mide en % es el 40 % de su RECORRIDO,
         con la misma normalización que el mando —logarítmica si lo es—; en
         uno que va de 0 a 1, lo mismo que 0,4. */
      v = /%$/.test(s) && !/%/.test(l.u || '') ? (l.max <= 1 && l.min >= 0 ? n / 100 : l.deY(1 - clamp(n / 100, 0, 1))) : n;
      /* «5 ms» en un mando que cuenta en segundos, «2k» o «2 kHz» en uno de
         hercios: la unidad que viene escrita manda. Las guías de mezcla dan el
         ataque de un compresor en ms y el de Compress se guarda en segundos;
         sin esto, «5 ms» serían cinco segundos acotados a medio. */
      const um = s.replace(',', '.').match(/^-?[\d.]+(?:e-?\d+)?\s*([a-zµ]+)$/i);
      const fu = u => MCP_UNIDADES[mcpPlano(u).replace('µ', 'u')];
      /* Un mando de frecuencia que no declara su unidad —la de TonGen la
         escribe su `format`, «1 kHz»— se cuenta en hercios: lo dice lo que
         enseña. */
      const lu = l.u || (p && typeof p.format === 'function' && /hz/i.test(String(p.format(440))) ? ' Hz' : '');
      if (um && fu(um[1]) && fu(lu) && fu(um[1])[0] === fu(lu)[0]) v = n * fu(um[1])[1] / fu(lu)[1];
      else if (um && /^k$/i.test(um[1]) && fu(lu) && fu(lu)[0] === 'f') v = n * 1000;
    }
  }
  if (typeof v !== 'number' || !isFinite(v)) mcpFallo('fuera_de_rango', 'Falta un valor para ' + l.n + '.');
  let r = clamp(v, l.min, l.max);
  if (p && p.step) r = Math.round(r / p.step) * p.step;
  else if (lista || l.escalon) r = Math.round(r);
  return { v: r, acotado: Math.abs(r - (typeof pedido === 'number' ? pedido : v)) > 1e-9 };
}
const mcpLectura = (x, v) => x.l.fmt(v) + (x.l.u || '');
const MCP_UNIDADES = { us: ['t', 1e-6], ms: ['t', 1e-3], s: ['t', 1], seg: ['t', 1], hz: ['f', 1], khz: ['f', 1e3] };
/* Poner un mando: modelo y sonido, por la puerta de siempre. */
function mcpPonerMando(c, x, v, X) {
  if (!x.dev) { mapPonerValor(c, { lane: x.l.k }, v); return; }
  /* Uno que no se automatiza no tiene destino de automatización: se escribe
     como lo escribe su panel —con su `hook`— y se le pasa al asa viva. */
  if (x.p && x.p.noauto) {
    const pm = x.p;
    let mv = v;
    if (pm.opts) mv = pm.opts[clamp(Math.round(v), 0, pm.opts.length - 1)];
    else if (pm.step || pm.sw) mv = Math.round(v);
    ponerParam(x.dev, pm, mv, null);
    if (!mcpVivo(c, x.dev, pm.k, mv)) X.rehacer = true;
    return;
  }
  const r = ponerValorDev(c, autoPartes(x.l.k), v, { hook: true });
  if (r === false) mcpFallo('no_existe', 'No se pudo poner ' + x.l.n + '.');
  if (r === 'rehacer') X.rehacer = true;
}

/* Posiciones: un número son pulsos de proyecto; un texto con puntos es
   compás.pulso o compás.pulso.cuarto, contando desde 1, como el contador. */
function mcpPos(x, nombre) {
  if (typeof x === 'number') {
    if (!isFinite(x) || x < 0) mcpFallo('fuera_de_rango', (nombre || 'La posición') + ' no puede ser negativa.');
    return x;
  }
  const s = String(x == null ? '' : x).trim();
  if (/^\d+(\.\d+)?$/.test(s) && !s.includes('.')) return +s;
  const m = s.match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
  if (!m) mcpFallo('fuera_de_rango', (nombre || 'La posición') + ': «' + s + '» no se entiende.', 'Da un número de pulsos (64) o «compás.pulso» contando desde 1 («17.1», «17.3.2»).');
  const bar = Math.max(1, +m[1]), pul = Math.max(1, +m[2]), cu = Math.max(1, +(m[3] || 1));
  return lzInicioCompas(bar - 1) + (pul - 1) + (cu - 1) * 0.25;
}
const mcpVerPos = b => fmtPos(b) + ' (' + (+b.toFixed(4)) + ')';
/* Un largo: pulsos, o compases con una «c» detrás («4c»). */
function mcpLargo(x, desde, nombre) {
  if (typeof x === 'number') { if (!(x > 0)) mcpFallo('fuera_de_rango', (nombre || 'El largo') + ' tiene que ser mayor que cero.'); return x; }
  const s = String(x || '').trim(), m = s.match(/^(\d+(?:[.,]\d+)?)\s*c(ompas(es)?)?$/i);
  if (m) {
    const n = parseFloat(m[1].replace(',', '.')), k0 = barraEn(desde || 0).bar;
    const ent = Math.floor(n), fr = n - ent;
    let b = lzInicioCompas(k0 + ent) - lzInicioCompas(k0);
    if (fr) b += fr * barraEn(lzInicioCompas(k0 + ent)).n;
    return b;
  }
  const n = parseFloat(s.replace(',', '.'));
  if (!(n > 0)) mcpFallo('fuera_de_rango', (nombre || 'El largo') + ': «' + s + '» no se entiende.', 'Da pulsos (16) o compases con una c («4c»).');
  return n;
}
/* Alturas: número MIDI o nombre. El Do central es C4 = 60, como el piano roll. */
const MCP_DO = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
function mcpAltura(x) {
  if (typeof x === 'number') { if (x >= 0 && x <= 127) return Math.round(x); mcpFallo('fuera_de_rango', 'La altura ' + x + ' está fuera de 0–127.'); }
  const s = String(x || '').trim();
  let m = s.match(/^([A-Ga-g])([#♯b♭]?)(-?\d)$/), base;
  if (m) base = NOTE_NAMES.indexOf(m[1].toUpperCase());
  else if ((m = s.match(/^(do|re|mi|fa|sol|la|si)([#♯b♭]?)(-?\d)$/i))) base = MCP_DO[m[1].toLowerCase()];
  else if (/^\d+$/.test(s)) return mcpAltura(+s);
  else mcpFallo('fuera_de_rango', 'La altura «' + s + '» no se entiende.', 'Número MIDI (60) o nombre con octava: C4, F#3, Bb2, Do4. El Do central es C4 = 60.');
  const alt = /[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0;
  return mcpAltura((+m[3] + 1) * 12 + base + alt);
}
const mcpVerNota = p => noteName(p) + ' (' + p + ')';
/* Las notas que manda el agente, comprobadas y en las claves del modelo. */
function mcpNotas(lista) {
  if (!Array.isArray(lista)) mcpFallo('fuera_de_rango', 'Las notas van en una lista: [{nota, inicio, largo, vel}].');
  return lista.map((n, i) => {
    if (!n || typeof n !== 'object') mcpFallo('fuera_de_rango', 'La nota ' + (i + 1) + ' no es un objeto.');
    const p = mcpAltura(n.p != null ? n.p : n.nota != null ? n.nota : n.altura);
    const s = n.s != null ? n.s : n.inicio;
    if (typeof s !== 'number' || !(s >= 0)) mcpFallo('fuera_de_rango', 'La nota ' + (i + 1) + ': el inicio va en pulsos desde el principio del clip, y no puede faltar ni ser negativo.');
    const l = n.l != null ? n.l : n.largo != null ? n.largo : 1;
    if (typeof l !== 'number' || !(l > 0)) mcpFallo('fuera_de_rango', 'La nota ' + (i + 1) + ': el largo va en pulsos y tiene que ser mayor que cero.');
    const v = n.v != null ? n.v : n.vel != null ? n.vel : 100;
    return { p, s: +s, l: Math.max(PR_MIN_LEN, +l), v: clamp(Math.round(+v || 100), 1, 127) };
  });
}
function mcpClip(ref) {
  for (const t of P.tracks) {
    for (const c of t.clips) if (c.id === ref) return { t, c };
    const s = (t.slots || []).findIndex(c => c && c.id === ref);
    if (s >= 0) return { t, c: t.slots[s], slot: s };
  }
  const q = mcpPlano(ref), m = [];
  P.tracks.forEach(t => t.clips.forEach(c => { if (mcpPlano(c.name) === q) m.push({ t, c }); }));
  if (m.length === 1) return m[0];
  if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' clips llamados «' + ref + '».', 'Di cuál por su id: ' + m.slice(0, 8).map(x => x.c.id + ' en ' + mcpNomCanal(x.t) + ' a ' + fmtPos(x.c.start)).join(', '));
  mcpFallo('no_existe', 'No hay ningún clip «' + ref + '».', 'Los clips de cada pista salen en la orden pista.');
}
function mcpColor(x) {
  if (x == null) return undefined;
  if (typeof x === 'number' || /^\d+$/.test(String(x))) {
    const c = TRACK_COLORS[+x - 1];
    if (c) return c;
  }
  const h = String(x).toUpperCase();
  if (TRACK_COLORS.includes(h)) return h;
  mcpFallo('fuera_de_rango', 'El color se elige entre los diez de la casa: un número del 1 al 10, o uno de ' + TRACK_COLORS.join(' '));
}

})(); // ── fin de los nombres propios
