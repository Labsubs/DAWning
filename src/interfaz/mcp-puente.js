/* ============================================================================
   PUENTE MCP · DAWning manejado desde un agente
   ----------------------------------------------------------------------------
   Un agente de IA —Claude u otro cliente MCP— habla con un servidor local
   (`mcp/servidor.mjs`, en la carpeta de DAWning) y ese servidor habla con esta
   página por un WebSocket en 127.0.0.1. Medido el 9-oct-2026 en Chrome 153:
   una página `file://` abre `ws://localhost` sin que Chrome pida permiso, y
   una orden va y vuelve en 0,2 ms. Ver `claude/mcp.md`.

   Lo que manda aquí es la TABLA `MCP_ORDENES`, como `ATAJOS`: cada orden es una
   ficha con su nombre, su descripción, sus argumentos y su función. Al
   conectarse, la página manda la tabla al servidor y el servidor la publica
   tal cual: una orden nueva se escribe aquí y aparece en el agente sin tocar
   el servidor.

   Las reglas, todas en `mcpAtender`:
   · Ninguna orden abre un camino nuevo al modelo. Los mandos se ponen por
     `ponerValorDev`, la puerta del mapeo MIDI y de Randomer, y se nombran con
     la clave de su carril (`d:<id>:<mando>`, `vol`, `pan`, `sendN`).
   · Cada orden que cambia algo es UN paso de deshacer, y `lote` también: se
     hace la foto antes, se ejecuta, y sólo si sale bien se apila. Si falla a
     medias, el proyecto vuelve a la foto y no queda ni rastro.
   · Lo que borra pide confirmación al usuario en un diálogo, siempre.
   · Nada de esto ejecuta código que llegue de fuera: sólo las funciones de la
     tabla, con argumentos que se comprueban antes.
   · El puente viene APAGADO. Hasta que alguien lo enciende en Archivo ▸
     Control desde un agente…, esta página no abre ningún socket.
   ============================================================================ */
const MCP_PUENTE_VER = 3;   // versión del puente: el servidor la enseña en estado_conexion
let MCP_VER = 0;   // sube en cada cambio del proyecto (marcarModificado): el `si_version` de las órdenes
const MCP_DEF = { activo: false, puerto: 9911 };
const MCP = {
  /* (15-dic-2026) `siempre` ya no se lee de aquí: lo guarda el servidor. El de
     antes se tira al guardar los ajustes la próxima vez. */
  aj: (() => { try { const o = Object.assign({}, MCP_DEF, JSON.parse(localStorage.getItem('dawning.mcp') || '{}')); delete o.siempre; return o; } catch (e) { return Object.assign({}, MCP_DEF); } })(),
  ws: null, conectado: false, srv: null, permiso: null,   // permiso: null (sin preguntar), 'si', 'no'
  cola: [], ocupado: false, registro: [], tm: null, espera: 1000,
  sinPreguntar: false,          // «No volver a preguntar en esta sesión»: se olvida al desconectar
  sinPreguntarDisco: false,     // lo mismo para escribir en el disco, aparte de borrar
  /* Fase 3: lo que la página le pide al servidor (`t:'fs'`) y las tramas
     binarias que esperan su dueño, en el orden en que llegan. */
  fsN: 0, fsPend: new Map(), binCola: [], ordenActual: null,
  avisos: 0, avisoTm: null, cambioTm: null, sec: 'con'
};
function mcpGuardarAjustes() { try { localStorage.setItem('dawning.mcp', JSON.stringify(MCP.aj)); } catch (e) { globalThis.calla?.(e) } }

class McpError extends Error {
  constructor(codigo, msg, pista) { super(msg); this.codigo = codigo; this.pista = pista || ''; }
}
const mcpFallo = (codigo, msg, pista) => { throw new McpError(codigo, msg, pista); };
/* Comparar nombres como los escribe una persona: sin tildes, sin mayúsculas. */
const mcpEsc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mcpPlano = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function mcpParecidos(q, lista) {
  /* Los tres que más se parecen, para la pista del error: primero los que
     contienen lo pedido, luego por distancia de edición. */
  const p = mcpPlano(q);
  const dist = (a, b) => {
    const m = a.length, n = b.length; if (!m || !n) return m + n;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  };
  return lista.map(x => ({ x, d: mcpPlano(x).includes(p) ? 0 : dist(p, mcpPlano(x)) }))
    .sort((a, b) => a.d - b.d).slice(0, 3).map(o => o.x);
}

/* ---------------------------------------------------------------------------
   Cómo se nombran las cosas: pistas, dispositivos, mandos, clips, posiciones
   --------------------------------------------------------------------------- */
const mcpNomCanal = c => c === P.master ? T('Máster') : '«' + c.name + '» (' + c.id + ')';
function mcpCanal(ref, soloPistas) {
  /* Sin decir cuál, la que el usuario tiene seleccionada: así «ponle un
     compresor a esta pista» funciona sin preguntar. */
  if (ref == null || ref === '') {
    const cc = curChannel();
    if (cc && (!soloPistas || cc.kind === 'trk')) return cc.t;
    mcpFallo('no_existe', 'No hay ninguna pista seleccionada: di cuál.');
  }
  const q = mcpPlano(ref);
  if (!soloPistas && (q === 'mst' || q === 'master' || q === 'maestro')) return P.master;
  if (typeof ref === 'number' || /^\d+$/.test(String(ref).trim())) {
    const t = P.tracks[+ref - 1];
    if (t) return t;
    mcpFallo('no_existe', 'No hay pista ' + ref + ': el proyecto tiene ' + P.tracks.length + '.');
  }
  const todas = P.tracks.concat(soloPistas ? [] : P.returns, soloPistas ? [] : (P.vcas || []));
  const porId = todas.find(t => t.id === ref); if (porId) return porId;
  const exactas = todas.filter(t => mcpPlano(t.name) === q);
  if (exactas.length === 1) return exactas[0];
  const parciales = exactas.length ? exactas : todas.filter(t => mcpPlano(t.name).includes(q));
  if (parciales.length === 1) return parciales[0];
  if (parciales.length > 1) mcpFallo('ambiguo', 'Hay varias pistas que encajan con «' + ref + '».', 'Di cuál por su id: ' + parciales.map(mcpNomCanal).join(', '));
  mcpFallo('no_existe', 'No hay ninguna pista «' + ref + '».', 'Las más parecidas: ' + mcpParecidos(ref, todas.map(t => t.name)).join(', '));
}
const mcpFicha = tipo => DEVICES[tipo] || INSTS[tipo] || MIDIFX[tipo] || null;
const mcpNomDev = d => { const f = mcpFicha(d.type); return (f ? f.n : d.type) + ' (' + d.id + ')'; };
function mcpDev(c, ref) {
  const ds = mcpDevs(c);
  if (ref == null || ref === '') {
    if (ds.length === 1) return ds[0];
    mcpFallo('ambiguo', mcpNomCanal(c) + ' tiene ' + ds.length + ' dispositivos: di cuál.', ds.map(x => mcpNomDev(x.d)).join(', ') || '(ninguno)');
  }
  const porId = ds.find(x => x.d.id === ref); if (porId) return porId;
  const q = mcpPlano(ref);
  const m = ds.filter(x => x.d.type === ref || mcpPlano((mcpFicha(x.d.type) || {}).n) === q
    || ((x.d.type === 'plugin' || x.d.type === 'plugininst') && mcpPlano((x.d.params || {}).pn) === q));   // un plugin, por su nombre
  if (m.length === 1) return m[0];
  if (m.length > 1) mcpFallo('ambiguo', 'Hay ' + m.length + ' «' + ref + '» en ' + mcpNomCanal(c) + '.', 'Di cuál por su id: ' + m.map(x => x.d.id + (x.camino ? ' (en ' + x.camino + ')' : '')).join(', '));
  mcpFallo('no_existe', 'No hay ningún «' + ref + '» en ' + mcpNomCanal(c) + '.', 'Lo que hay: ' + (ds.map(x => mcpNomDev(x.d)).join(', ') || '(nada)'));
}
/* ---- LOS PLUGINS EN EL MCP (DAWning para Mac, fase 5c) ----
   `plugins` lista los del Mac (los de la última búsqueda, `PL.lista`);
   `insertar` y `poner_instrumento` ponen uno por su nombre (`plugin`), y
   `plugin` ve y toca uno puesto: sus parámetros se los pide a su ayudante
   (`plPedirIds`), y una ranura se llena como con APRENDER. */
function mcpPluginsLista() {
  if (!plHay()) mcpFallo('no_permitido', 'Los plugins VST3, AU y CLAP son de DAWning para Mac: aquí no hay.');
  return PL.lista || [];
}
/* Un plugin de la lista por su nombre, «Fabricante Nombre» o su id: el
   mismo plugin en varios formatos, el VST3, luego el AU, luego el CLAP. */
function mcpPlugin(ref, formato) {
  const l = mcpPluginsLista();
  if (!l.length) mcpFallo('no_existe', 'Todavía no se han buscado los plugins de este Mac.', 'Búscalos con la orden plugins, buscar_de_nuevo:true.');
  const q = mcpPlano(ref), c = l.filter(x => !formato || x.f === formato);
  const nom = x => mcpPlano(x.n), comp = x => mcpPlano((x.v || '') + ' ' + x.n);
  let m = c.filter(x => nom(x) === q || comp(x) === q || x.u === ref);
  if (!m.length) m = c.filter(x => nom(x).includes(q) || comp(x).includes(q));
  if (!m.length) mcpFallo('no_existe', 'No hay ningún plugin «' + ref + '»' + (formato ? ' en ' + formato : '') + '.', 'Los que hay, con la orden plugins.');
  const distintos = [...new Set(m.map(x => (x.v ? x.v + ' · ' : '') + x.n))];
  if (distintos.length > 1) mcpFallo('ambiguo', 'Hay ' + distintos.length + ' plugins que encajan con «' + ref + '».', 'Di cuál: ' + distintos.slice(0, 12).join(', '));
  const prio = { VST3: 0, AU: 1, CLAP: 2 };
  m.sort((a, b) => (prio[a.f] ?? 9) - (prio[b.f] ?? 9));
  return m[0];
}
const mcpLineaPlugin = x => x.f + ' · ' + (x.t || '?') + ' · ' + (x.v || '—') + ' · ' + x.n;
/* Lo que hay que saber al poner uno. */
function mcpPluginAviso() {
  const nat = typeof ctx !== 'undefined' && ctx && ctx.__nativo;
  return nat ? 'Se carga en su propio proceso (de un momento a unos segundos): mira con la orden plugin si está listo.'
    : 'Sólo suena con el motor nativo (Audio ▸ Ajustes de audio… ▸ Motor de audio ▸ Nativo): con Chrome, un efecto deja pasar el sonido y un instrumento calla.';
}
/* El plugin de un canal: por su id o su nombre; sin él, el único. */
function mcpPluginDev(a) {
  const c = mcpCanal(a.canal);
  const ds = mcpDevs(c).filter(x => x.d.type === 'plugin' || x.d.type === 'plugininst');
  if (!ds.length) mcpFallo('no_existe', mcpNomCanal(c) + ' no tiene ningún plugin.', 'Ponlo con insertar o poner_instrumento (plugin).');
  if (a.dispositivo == null || a.dispositivo === '') {
    if (ds.length === 1) return ds[0];
    mcpFallo('ambiguo', mcpNomCanal(c) + ' tiene ' + ds.length + ' plugins: di cuál.', ds.map(x => x.d.id + ' (' + nomDev(x.d) + ')').join(', '));
  }
  const x = mcpDev(c, a.dispositivo);
  if (x.d.type !== 'plugin' && x.d.type !== 'plugininst') mcpFallo('no_permitido', mcpNomDev(x.d) + ' no es un plugin.');
  return x;
}
/* Cómo está, en texto. */
function mcpPluginVer(d) {
  const p = d.params || {}, v = PL_VIVO.get(d.id) || {}, R = plRanuras(d), ins = d.type === 'plugininst';
  const nat = typeof ctx !== 'undefined' && ctx && ctx.__nativo;
  const est = !plHay() ? 'necesita DAWning para Mac' : !nat ? 'sin el motor nativo: ' + (ins ? 'calla' : 'deja pasar el sonido')
    : v.estado === 'listo' ? 'cargado' : v.estado === 'error' ? 'no se ha podido cargar: ' + (v.error || '?') : v.estado === 'caido' ? 'se ha cerrado (accion:recargar)' : 'cargando';
  const fuente = d.sc ? ((P.tracks.concat(P.returns).find(t => t.id === d.sc) || {}).name || d.sc) : null;
  const l = [nomDev(d) + ' (' + d.id + ') · ' + (ins ? 'instrumento' : 'efecto') + ' ' + (p.f || '?') + (p.pv ? ' de ' + p.pv : ''),
    'Estado: ' + est + ' · latencia ' + (+p.latm || 0) + ' muestras' + (d.on === false ? ' · apagado' : '') + ' · ventana ' + (v.ventana ? 'abierta' : 'cerrada')];
  if (!ins) l.push('Entrada lateral: ' + (+p.scp > 0 ? p.scp + ' canal(es); fuente ' + (fuente ? '«' + fuente + '»' : 'ninguna (orden cadena_lateral)') : v.estado === 'listo' ? 'no tiene' : 'se sabrá al cargar'));
  else {
    /* (fase 5d) por dónde le llega: por expresiones de nota (un VST3 que las
       tiene, un CLAP con notas de CLAP) o por canales MIDI */
    const ne = v.estado === 'listo' ? v.ne : null;
    const por = v.estado !== 'listo' ? '' : ne
      ? '; le llega por expresiones de nota: inflexión → ' + (ne.x || 'por MIDI, en su canal') + ', CC 74 → ' + (ne.y || 'por MIDI, en su canal') + ', presión → ' + (ne.p || 'presión polifónica')
      : '; le llega por canales MIDI (cada nota en el suyo, del 2 al 16)';
    l.push('MPE: ' + (+p.mpe > 0.5 ? 'sí, con un rango de ' + (p.mpr == null ? 48 : +p.mpr) + ' semitonos' + por
      : 'no' + (ne ? ' (tiene expresiones de nota: con MPE le llegaría por ellas)' : '')) + ' (mandos mpe y mpr, con poner_parametros)');
  }
  const rs = R.map((x, i) => x ? 'ra' + (i + 1) + ' · ' + (x.n || '#' + x.i) + ' (id ' + x.i + ') = ' + Math.round((+p['ra' + (i + 1)] || 0) * 1000) / 1000 : null).filter(Boolean);
  l.push(rs.length ? 'Ranuras:\n  ' + rs.join('\n  ') : 'Ranuras: ninguna (accion:ranura, o APRENDER en su panel).');
  const c1 = c1pNota(d, true); if (c1) l.push('Console 1 · ' + c1);
  if (c1pEs(d) && typeof ddcEstadoTexto === 'function') l.push('On-Screen Display de Softube · ' + ddcEstadoTexto());
  return l.join('\n');
}
