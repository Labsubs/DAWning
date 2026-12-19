(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcpCatalogo, mcpApilar, mcpVolver, mcpDespues, mcpRetempo, mcpNombresSeguros, mcpAtender, mcpLote, mcpApuntar, mcpAvisar, mcpPedirPermiso, mcpConectar, mcpCambio, mcpActivar, mcpArrancar });
Object.defineProperties(globalThis, { mcpEsquema: { get: () => mcpEsquema, set: v => { mcpEsquema = v; }, enumerable: true, configurable: true }, mcpConfirmar: { get: () => mcpConfirmar, set: v => { mcpConfirmar = v; }, enumerable: true, configurable: true } });
/* ---------------------------------------------------------------------------
   El envoltorio: comprobar, preguntar, hacer, apilar, avisar
   --------------------------------------------------------------------------- */
const MCP_TIPOS_ARG = { ref: { type: ['string', 'number'] }, texto: { type: 'string' }, ruta: { type: 'string' }, carpeta: { type: 'string' }, destino: { type: 'string' }, num: { type: 'number' }, bool: { type: 'boolean' },
  pos: { type: ['number', 'string'] }, largo: { type: ['number', 'string'] }, lista: { type: 'array' }, obj: { type: 'object' }, valor: {} };
function mcpArgs(f) {
  const r = {};
  Object.entries(f.a || {}).forEach(([k, s]) => {
    const i = s.indexOf('|'), t0 = i < 0 ? s : s.slice(0, i), desc = i < 0 ? '' : s.slice(i + 1);
    const opc = t0.endsWith('?'), tipo = opc ? t0.slice(0, -1) : t0;
    r[k] = { opc, tipo, desc };
  });
  if (f.muta) r.si_version = { opc: true, tipo: 'num', desc: 'Si se da, la orden sólo se hace si el proyecto sigue en esta versión (la que devolvió la última orden): así no se pisa lo que el usuario haya cambiado mientras tanto.' };
  return r;
}
function mcpEsquema(f) {
  const props = {}, req = [];
  Object.entries(mcpArgs(f)).forEach(([k, x]) => {
    const js = x.tipo.startsWith('elige:') ? { type: 'string', enum: x.tipo.slice(6).split(',') } : Object.assign({}, MCP_TIPOS_ARG[x.tipo] || {});
    if (x.desc) js.description = x.desc;
    props[k] = js; if (!x.opc) req.push(k);
  });
  return { type: 'object', properties: props, required: req };
}
function mcpCatalogo() {
  /* `rutas`: los argumentos que son un archivo del ordenador. El servidor los
     lee —dentro de sus carpetas permitidas— y los manda detrás de la orden. */
  /* `carpetas`: lo que la página podrá leer mientras dure la orden (la
     librería de Romplakt); `destinos`: dónde podrá escribir (exportar,
     guardar). El servidor sólo deja eso, y sólo dentro de sus raíces. */
  const de = (f, t) => Object.entries(mcpArgs(f)).filter(([, x]) => x.tipo === t).map(([k]) => k);
  return MCP_ORDENES.map(f => ({ o: f.o, d: f.d, esquema: mcpEsquema(f), largo: !!f.largo,
    rutas: de(f, 'ruta'), carpetas: de(f, 'carpeta'), destinos: de(f, 'destino') }));
}
/* Los argumentos se comprueban ANTES de tocar nada: un nombre que no existe,
   uno que falta o un tipo cambiado se devuelven al agente con lo que vale. */
function mcpComprobar(f, a, enLote) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) mcpFallo('fuera_de_rango', 'Los argumentos de ' + f.o + ' van en un objeto.');
  const defs = mcpArgs(f);
  Object.keys(a).forEach(k => { if (!defs[k]) mcpFallo('fuera_de_rango', f.o + ' no tiene ningún argumento «' + k + '».', 'Los que tiene: ' + (Object.keys(defs).join(', ') || '(ninguno)')); });
  Object.entries(defs).forEach(([k, x]) => {
    const v = a[k];
    if (v == null) { if (!x.opc) mcpFallo('fuera_de_rango', 'A ' + f.o + ' le falta «' + k + '»: ' + x.desc); return; }
    if (enLote && typeof v === 'string' && /^\$\d+\./.test(v)) return;   // una referencia: se resuelve al ejecutar
    const ok = x.tipo === 'num' ? typeof v === 'number' && isFinite(v) : x.tipo === 'bool' ? typeof v === 'boolean'
      : x.tipo === 'texto' || x.tipo === 'ruta' || x.tipo === 'carpeta' || x.tipo === 'destino' ? typeof v === 'string' : x.tipo === 'lista' ? Array.isArray(v) : x.tipo === 'obj' ? typeof v === 'object' && !Array.isArray(v)
      : x.tipo.startsWith('elige:') ? x.tipo.slice(6).split(',').includes(v) : true;
    if (!ok) mcpFallo('fuera_de_rango', 'En ' + f.o + ', «' + k + '» tiene que ser ' + (x.tipo.startsWith('elige:') ? 'uno de: ' + x.tipo.slice(6).split(',').join(', ') : { num: 'un número', bool: 'true o false', texto: 'un texto', lista: 'una lista', obj: 'un objeto' }[x.tipo] || x.tipo) + '.');
  });
  return a;
}
function mcpApilar(foto) {
  // lo mismo que H.push, con la foto de ANTES: así un fallo no deja una entrada vacía
  bitApuntar(foto, 'm');                                  // BITÁCORA: lo que sigue lo hace el agente
  H.etq.set(foto, { pre: true });
  H.u.push(foto); if (H.u.length > H.max) H.u.shift();
  H.r.length = 0; H.podarEtq(); H.badge(); marcarModificado();
}
function mcpVolver(foto) {
  if (!H.igual(H.foto(), foto)) { const u = H.u.slice(), r = H.r.slice(); H.apply(foto); H.u = u; H.r = r; H.badge(); }
}
function mcpDespues(topo, X) {
  /* CADENAS EN CALIENTE: si sólo cambia una cadena de audio, sin reconstruir
     (rehacerCadenas vuelve a rebuild() si cambia algo más). */
  const r = X.rehacer ? (E.rebuild(), 'todo') : H.topologia(P) !== topo ? E.rehacerCadenas() : null;
  if (r !== 'todo' && X.clips && E.playing) E.repicarClips(null, null);
  if (X.top) syncTop();
  renderAll();
  (X.luego || []).forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
}
function mcpRetempo() {
  E.reanclar();
  E.masterDevs && E.masterDevs.forEach(d => d.retune && d.retune());
  E.pushTempo();
  E.nodes.forEach(h => h.devs.forEach(d => d.retune && d.retune()));
}
/* Lo que NOMBRA en los argumentos de una orden (nombre, name…, en
   CAD_NOMBRES), sin ángulos y a cualquier profundidad (un `lote` lleva sus
   órdenes dentro). Sólo los nombres: una fórmula de Texcel puede llevar «<». */
function mcpNombresSeguros(o, prof = 0) {
  if (!o || typeof o !== 'object' || prof > 32) return;
  for (const k of Object.keys(o)) {
    const v = o[k];
    /* Un nombre que llega del agente no lleva marcado y no pasa de 200
       caracteres: los nombres van a menús, a la mezcla y de vuelta al agente. */
    if (typeof v === 'string') { if (CAD_NOMBRES.has(k) && (/[<>]/.test(v) || v.length > 200)) o[k] = sinAngulos(v).slice(0, 200); }
    else if (v && typeof v === 'object') mcpNombresSeguros(v, prof + 1);
  }
}
async function mcpAtender(m) {
  const f = MCP_ORDENES.find(x => x.o === m.o);
  if (!f) return { e: { codigo: 'no_existe', msg: 'DAWning no tiene ninguna orden «' + m.o + '».' } };
  try {
    const a = mcpComprobar(f, m.a || {});
    mcpNombresSeguros(a);   // ver sinAngulos
    if (f.muta && a.si_version != null && a.si_version !== MCP_VER)
      mcpFallo('version', 'El proyecto ha cambiado desde la versión ' + a.si_version + ' (ahora es la ' + MCP_VER + '): alguien lo ha tocado.', 'Vuelve a leer con estado o pista antes de seguir.');
    delete a.si_version;
    if (f.especial) {
      const r = await f.fn(a);
      if (f.o !== 'lote') mcpApuntar(f, a, r, null);
      return { r: Object.assign({ version: MCP_VER }, r) };
    }
    if (!f.muta) {
      const r = await f.fn(a, {});
      if (f.accion) mcpApuntar(f, a, r, null);
      return { r };
    }
    if (f.confirma) { const q = f.confirma(a); if (q && !(await mcpConfirmar([q]))) mcpFallo('confirmacion', 'El usuario no ha confirmado: ' + q + '.'); }
    /* `prep`: lo que tarda y no toca el proyecto —decodificar un audio,
       medirle el tempo— va ANTES de la foto. */
    const X = { rehacer: false, clips: false, top: false, luego: [] };
    if (f.prep) X.prep = await f.prep(a, m.bins || null);
    const foto = H.foto(), topo = H.topologia(P);
    let r;
    try { r = f.fn(a, X); } catch (e) { mcpVolver(foto); if (X.top) syncTop(); renderAll(); throw e; }
    /* `X.nada`: la orden sólo ha leído (ver): ningún paso de deshacer. */
    if (X.nada) { mcpVolver(foto); return { r: Object.assign({}, r, { version: MCP_VER }) }; }
    mcpApilar(foto); mcpDespues(topo, X);
    mcpApuntar(f, a, r, null); mcpAvisar();
    return { r: Object.assign({}, r, { version: MCP_VER }) };
  } catch (e) {
    if (!(e instanceof McpError)) console.error(e);
    const err = e instanceof McpError ? { codigo: e.codigo, msg: e.message, pista: e.pista } : { codigo: 'interno', msg: 'Fallo dentro de DAWning: ' + (e && e.message || e) };
    mcpApuntar(f, m.a || {}, null, err.codigo);
    return { e: err };
  }
}
/* Un lote: todo o nada, en un paso de deshacer y con una sola reconstrucción. */
async function mcpLote(ordenes) {
  if (!Array.isArray(ordenes) || !ordenes.length) mcpFallo('fuera_de_rango', 'El lote está vacío.');
  const fs = ordenes.map((x, i) => {
    const f = MCP_ORDENES.find(y => y.o === (x && x.o));
    if (!f) mcpFallo('no_existe', 'Orden ' + (i + 1) + ': DAWning no tiene ninguna orden «' + (x && x.o) + '».');
    if (f.especial) mcpFallo('no_permitido', 'Orden ' + (i + 1) + ': ' + f.o + ' no puede ir dentro de un lote.');
    try { mcpComprobar(f, x.a || {}, true); } catch (e) { if (e instanceof McpError) e.message = 'Orden ' + (i + 1) + ' (' + f.o + '): ' + e.message; throw e; }
    const conRuta = Object.entries(mcpArgs(f)).find(([k, y]) => ['ruta', 'carpeta', 'destino'].includes(y.tipo) && (x.a || {})[k] != null);
    if (conRuta) mcpFallo('no_permitido', 'Orden ' + (i + 1) + ': ' + f.o + ' con ' + conRuta[0] + ' no va dentro de un lote: el archivo lo lee o lo escribe el servidor con la orden suelta.');
    return f;
  });
  /* Lo que pide confirmación, junto y antes: si se dice que no, no se hace nada.
     Lo que depende de otra orden del lote todavía no existe, así que no se
     puede describir: eso se pregunta al llegar a ello, ya con su nombre, y si
     se dice que no el proyecto vuelve a la foto como con cualquier fallo. Casi
     siempre no hay nada que preguntar —poner el instrumento de una pista que
     acaba de nacer no sustituye nada—. */
  const tieneRef = v => typeof v === 'string' ? /^\$\d+\./.test(v) : Array.isArray(v) ? v.some(tieneRef) : v && typeof v === 'object' ? Object.values(v).some(tieneRef) : false;
  const preguntas = [];
  fs.forEach((f, i) => {
    if (!f.confirma || tieneRef(ordenes[i].a || {})) return;
    let q = null;
    try { q = f.confirma(ordenes[i].a || {}); }
    catch (e) { if (e instanceof McpError) { e.message = 'Orden ' + (i + 1) + ' (' + f.o + '): ' + e.message; } throw e; }
    if (q) preguntas.push(q);
  });
  if (preguntas.length && !(await mcpConfirmar(preguntas))) mcpFallo('confirmacion', 'El usuario no ha confirmado el lote: no se ha hecho nada.');
  const foto = H.foto(), topo = H.topologia(P), X = { rehacer: false, clips: false, top: false, luego: [] };
  const res = [];
  const resolver = v => {
    if (typeof v === 'string') {
      const m = v.match(/^\$(\d+)\.([\w]+)$/);
      if (m) {
        const k = +m[1] - 1;
        if (!(k >= 0 && k < res.length)) mcpFallo('fuera_de_rango', '«' + v + '» apunta a una orden que todavía no se ha hecho.');
        if (res[k] == null || res[k][m[2]] === undefined) mcpFallo('fuera_de_rango', '«' + v + '»: la orden ' + (k + 1) + ' no devolvió ningún «' + m[2] + '».');
        return res[k][m[2]];
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(resolver);
    if (v && typeof v === 'object') { const o = {}; Object.entries(v).forEach(([k, x]) => o[k] = resolver(x)); return o; }
    return v;
  };
  for (let i = 0; i < fs.length; i++) {
    try {
      const a = resolver(Object.assign({}, ordenes[i].a || {}));
      delete a.si_version;
      if (fs[i].confirma && tieneRef(ordenes[i].a || {})) {
        const q = fs[i].confirma(a);
        if (q && !(await mcpConfirmar([q]))) mcpFallo('confirmacion', 'El usuario no ha confirmado: ' + q + '.');
      }
      X.prep = fs[i].prep ? await fs[i].prep(a, null) : undefined;
      res.push(fs[i].fn(a, X) || {});
    } catch (e) {
      mcpVolver(foto); if (X.top) syncTop(); renderAll();
      if (e instanceof McpError) { e.message = 'Orden ' + (i + 1) + ' (' + fs[i].o + '): ' + e.message + ' No se ha hecho ninguna orden del lote.'; throw e; }
      throw new McpError('interno', 'Orden ' + (i + 1) + ' (' + fs[i].o + '): fallo dentro de DAWning: ' + (e && e.message || e) + '. No se ha hecho ninguna orden del lote.');
    }
  }
  const muta = fs.some(f => f.muta);
  if (muta) { mcpApilar(foto); mcpDespues(topo, X); mcpAvisar(); }
  mcpApuntar({ o: 'lote' }, { ordenes: fs.map(f => f.o) }, null, null);
  return { resultados: res.map((r, i) => Object.assign({ o: fs[i].o }, r)), txt: res.map((r, i) => (i + 1) + ' · ' + fs[i].o + ' · ' + (r && r.txt ? r.txt.split('\n')[0] : JSON.stringify(r))).join('\n') + '\nversión ' + MCP_VER };
}

/* ---------------------------------------------------------------------------
   Lo que ve el usuario: permiso, confirmaciones, registro, avisos
   --------------------------------------------------------------------------- */
/* El registro enseña la orden por su nombre y sus argumentos tal cual: es lo
   que hizo el agente, sin traducir y sin resumir. Un fallo enseña su código;
   el mensaje largo es para el agente, que es quien tiene que corregirse. */
function mcpApuntar(f, a, r, error) {
  let det = '';
  try { det = JSON.stringify(a || {}); } catch (e) { globalThis.calla?.(e) }
  if (det === '{}') det = '';
  if (det.length > 140) det = det.slice(0, 139) + '…';
  /* Adónde lleva la línea: el clip que hizo o tocó, o si no su pista. */
  const ref = v => typeof v === 'string' && !/^\$\d+\./.test(v) ? v : null;
  const ir = error || !a ? null : { clip: ref(r && (r.clip || (r.clips && r.clips[0]))) || ref(a.clip), pista: ref(r && r.pista) || ref(a.pista) || ref(a.canal) };
  MCP.registro.unshift({ h: new Date(), o: f.o, det, error, ir: ir && (ir.clip || ir.pista) ? ir : null });
  if (MCP.registro.length > 200) MCP.registro.length = 200;
  mcpPintar();
}
function mcpAvisar() {
  MCP.avisos++;
  clearTimeout(MCP.avisoTm);
  MCP.avisoTm = setTimeout(() => {
    toast(T('El agente hizo {n} cambio(s) · ⌘Z para deshacer').replace('{n}', MCP.avisos), 3200);
    MCP.avisos = 0;
  }, 700);
}
/* Un diálogo de DAWning que espera respuesta. Si el usuario lo cierra sin
   contestar, o pasan 60 s, es un no. */
function mcpPreguntar(titulo, html, botones) {
  return new Promise(ok => {
    /* Si el usuario tiene otro diálogo abierto, no se le pisa: la orden falla
       con `ocupado` y el agente se lo dice. El de esta conexión sí se sustituye. */
    if ($('#veil').classList.contains('on') && !$('#modal [data-mcp]') && !$('#modal [data-mcpdlg]')) { ok('ocupado'); return; }
    let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; clearInterval(vig); clearTimeout(tm); ok(v); };
    const m = modal(titulo, '<div data-mcp>' + html + '</div>', botones.map(([lb, v, on]) => [lb, () => { closeModal(); fin(v); }, on]));
    m.querySelector('[data-x]').onclick = () => { closeModal(); fin(null); };
    const tm = setTimeout(() => { if ($('#modal [data-mcp]')) closeModal(); fin(null); }, 60000);
    const vig = setInterval(() => { if (!$('#veil').classList.contains('on') || !$('#modal [data-mcp]')) fin(null); }, 300);
  });
}
async function mcpConfirmar(lineas, o) {
  /* `siempre`: grabar pregunta aunque se haya marcado «no volver a
     preguntar», que es para borrar. Escribir en el disco también pregunta
     siempre (14-dic-2026): no se deshace con ⌘Z. */
  o = o || {};
  const disco = o.clase === 'disco';
  if (!o.siempre && !disco && MCP.sinPreguntar) return true;
  const quien = (MCP.srv && MCP.srv.cliente) || T('El agente');
  const r = await mcpPreguntar(o.titulo || T('El agente quiere borrar'),
    '<p><b translate="no">' + mcpEsc(quien) + '</b> ' + T('quiere hacer esto en el proyecto:') + '</p><ul class="mcplista">'
    + lineas.map(l => '<li translate="no">' + mcpEsc(l) + '</li>').join('') + '</ul>'
    + '<p class="mcpnota">' + (o.nota || T(o.siempre ? 'Al acabar, el agente desarma lo que armó.' : disco ? 'Sólo dentro de las carpetas permitidas del servidor. Esto no se deshace con ⌘Z.' : 'Se puede deshacer con ⌘Z.')) + '</p>'
    + (o.siempre || disco ? '' : '<label class="mcpcasilla"><input type="checkbox" id="mcpSinPreguntar"> ' + T('No volver a preguntar mientras dure esta conexión') + '</label>'),
    [[T('No'), 'no'], [T('Sí, hazlo'), 'si', true]]);
  if (r === 'ocupado') mcpFallo('ocupado', 'Hay un diálogo abierto en DAWning: el usuario tiene que cerrarlo antes.');
  if (r === 'si' && MCP._sinPreguntarMarcado && !disco) MCP.sinPreguntar = true;
  MCP._sinPreguntarMarcado = false;
  return r === 'si';
}
document.addEventListener('change', e => { if (e.target && e.target.id === 'mcpSinPreguntar') MCP._sinPreguntarMarcado = e.target.checked; }, true);
async function mcpPedirPermiso() {
  const quien = (MCP.srv && MCP.srv.cliente) || T('un cliente MCP');
  const r = await mcpPreguntar(T('Control desde un agente'),
    '<p><b translate="no">' + mcpEsc(quien) + '</b> ' + T('quiere controlar DAWning: podrá leer y cambiar el proyecto abierto.') + '</p>'
    + '<p class="mcpnota">' + T('Todo lo que haga se puede deshacer con ⌘Z, y antes de borrar algo te preguntará. Puedes cortar la conexión cuando quieras desde Archivo ▸ Control desde un agente…') + '</p>',
    /* «Siempre» lo guarda el servidor (1.5.0 y después; ver «PERMITIR SIEMPRE» en
       mcp/servidor.mjs), no esta página: uno de antes no lo ofrece. */
    [[T('No permitir'), 'no']].concat(MCP.srv && 'siempre' in MCP.srv ? [[T('Permitir siempre en este ordenador'), 'siempre']] : [], [[T('Permitir esta vez'), 'si', true]]));
  if (r === 'siempre') { MCP.srv.siempre = true; mcpEnviar({ t: 'siempre', on: true }); MCP.permiso = 'si'; }
  else if (r === 'si') MCP.permiso = 'si';
  else if (r === 'ocupado') { MCP.permiso = null; setTimeout(() => { if (MCP.conectado && MCP.permiso == null) mcpPedirPermiso(); }, 2000); return; }
  else MCP.permiso = 'no';
  if (MCP.permiso === 'si') toast(T('El agente está conectado'));
  mcpPintar(); mcpProcesarCola();
}

/* ---------------------------------------------------------------------------
   La conexión
   --------------------------------------------------------------------------- */
function mcpConectar() {
  clearTimeout(MCP.tm);
  if (!MCP.aj.activo || MCP.ws) return;
  let ws;
  /* el código de emparejamiento (ver mcpPedirClave), si lo hay: con DAWning
     abierto como archivo, el servidor no deja entrar sin él */
  const k = MCP.aj.clave ? '/?k=' + encodeURIComponent(MCP.aj.clave) : '';
  try { ws = new WebSocket('ws://127.0.0.1:' + (+MCP.aj.puerto || 9911) + k); } catch (e) { mcpReintentar(); return; }
  MCP.ws = ws;
  ws.binaryType = 'arraybuffer';     // los archivos que lee el servidor llegan en tramas binarias
  ws.onopen = () => {
    MCP.espera = 1000;
    ws.send(JSON.stringify({ t: 'hola', app: 'DAWning', ver: MCP_PUENTE_VER, esquema: 1, ordenes: mcpCatalogo() }));
  };
  ws.onmessage = e => typeof e.data === 'string' ? mcpMensaje(e.data) : mcpBinario(e.data);
  ws.onclose = () => {
    /* El cierre de un socket viejo puede llegar DESPUÉS de que el nuevo ya
       haya saludado —apagar y encender seguido—: ése no toca nada. */
    if (MCP.ws !== ws) return;
    const era = MCP.conectado;
    MCP.ws = null;
    MCP.conectado = false; MCP.srv = null; MCP.permiso = null; MCP.sinPreguntar = false; MCP.sinPreguntarDisco = false;
    MCP.cola.length = 0; MCP.binCola.length = 0;
    MCP.fsPend.forEach(p => p.ko(new McpError('desconectado', 'El servidor de DAWning se ha desconectado.'))); MCP.fsPend.clear();
    if (era) toast(T('El agente se ha desconectado'));
    if (MCP.faltaClave) { mcpPintar(); mcpPedirClave(); return; }
    mcpPintar(); mcpReintentar();
  };
  ws.onerror = () => { };
}
/* EL CÓDIGO DE EMPAREJAMIENTO (14-dic-2026, auditoría completa). Con DAWning
   abierto como archivo, el navegador manda «Origin: null», que es también lo
   que manda un marco con sandbox de cualquier web; así que el servidor pide
   el código de este ordenador (mcp/servidor.mjs, «EL CÓDIGO DE
   EMPAREJAMIENTO») y, si falta o no es, contesta `falta_clave` y cierra. Se
   pide aquí una vez, se guarda en los ajustes del puente (`MCP.aj.clave`) y
   se vuelve a conectar. El agente lo sabe (`estado_conexion`) y está en
   ~/.dawning/clave-mcp.txt. Cancelar apaga el puente. */
async function mcpPedirClave() {
  if (MCP.pidiendoClave) return;
  MCP.pidiendoClave = true; MCP._claveEscrita = '';
  const r = await mcpPreguntar(T('Código de emparejamiento'),
    '<p>' + T('El servidor del agente pide el código de este ordenador antes de dejar entrar a DAWning. Pregúntaselo al agente («¿cuál es el código de DAWning?») o míralo en ~/.dawning/clave-mcp.txt.') + '</p>'
    + (MCP.aj.clave ? '<p class="mcpnota">' + T('El código guardado no es el del servidor.') + '</p>' : '')
    + '<p><input id="mcpClave" type="text" maxlength="16" autocomplete="off" spellcheck="false" translate="no" style="font:inherit;letter-spacing:2px;text-transform:uppercase;width:14em"></p>',
    [[T('Apagar el puente'), 'no'], [T('Conectar'), 'si', true]]);
  MCP.pidiendoClave = false;
  if (r === 'ocupado') { setTimeout(() => { if (MCP.faltaClave && MCP.aj.activo) mcpPedirClave(); }, 3000); return; }
  const k = String(MCP._claveEscrita || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  MCP.faltaClave = false;
  if (r === 'si' && k) { MCP.aj.clave = k; mcpGuardarAjustes(); MCP.espera = 1000; mcpConectar(); return; }
  mcpActivar(false);
  toast(T('Puente apagado: falta el código de emparejamiento'));
}
document.addEventListener('input', e => { if (e.target && e.target.id === 'mcpClave') MCP._claveEscrita = e.target.value; }, true);
[
  ['Código de emparejamiento', 'Pairing code', 'Codi d’emparellament'],
  ['El servidor del agente pide el código de este ordenador antes de dejar entrar a DAWning. Pregúntaselo al agente («¿cuál es el código de DAWning?») o míralo en ~/.dawning/clave-mcp.txt.',
    'The agent’s server asks for this computer’s code before letting DAWning in. Ask the agent (“what is the DAWning code?”) or look it up in ~/.dawning/clave-mcp.txt.',
    'El servidor de l’agent demana el codi d’aquest ordinador abans de deixar entrar DAWning. Pregunta-li a l’agent («quin és el codi de DAWning?») o mira’l a ~/.dawning/clave-mcp.txt.'],
  ['El código guardado no es el del servidor.', 'The saved code is not the server’s.', 'El codi desat no és el del servidor.'],
  ['Apagar el puente', 'Switch the bridge off', 'Apagar el pont'],
  ['Conectar', 'Connect', 'Connectar'],
  ['Puente apagado: falta el código de emparejamiento', 'Bridge off: the pairing code is missing', 'Pont apagat: falta el codi d’emparellament'],
  ['DAWning está abierto como archivo: el programa sólo atiende a DAWning servido desde este ordenador (DAWning.app o DAWning (Mac)).',
    'DAWning is open as a file: the program only answers DAWning served from this computer (DAWning.app or DAWning (Mac)).',
    'DAWning està obert com a fitxer: el programa només atén DAWning servit des d’aquest ordinador (DAWning.app o DAWning (Mac)).']
].forEach(([es, en, ca]) => { if (!EN[es]) EN[es] = en; if (!CATALA[es]) CATALA[es] = ca; });
function mcpReintentar() {
  clearTimeout(MCP.tm);
  if (!MCP.aj.activo) return;
  /* De 1 s a 10 s: el servidor lo arranca el cliente MCP cuando le hace falta,
     así que puede tardar en estar, pero tampoco hay que martillear el puerto. */
  MCP.tm = setTimeout(mcpConectar, MCP.espera);
  MCP.espera = Math.min(10000, MCP.espera * 1.6);
}
function mcpEnviar(o) { try { if (MCP.ws && MCP.ws.readyState === 1) MCP.ws.send(JSON.stringify(o)); } catch (e) { globalThis.calla?.(e) } }
function mcpMensaje(txt) {
  let m; try { m = JSON.parse(txt); } catch (e) { return; }
  if (m.t === 'falta_clave') { MCP.faltaClave = true; return; }   // el servidor cierra detrás: ver mcpPedirClave
  if (m.t === 'hola') {
    MCP.conectado = true; MCP.srv = m;
    if (m.siempre === true) { MCP.permiso = 'si'; toast(T('El agente está conectado')); }
    else { MCP.permiso = null; mcpPedirPermiso(); }
    mcpPintar(); return;
  }
  /* Lo que contesta el servidor a lo que le pidió la página (fase 3). Un
     archivo leído viene detrás, en una trama binaria. */
  if (m.t === 'fs') {
    const p = MCP.fsPend.get(m.q); if (!p) return;
    if (m.e) { MCP.fsPend.delete(m.q); p.ko(new McpError(m.e.codigo || 'interno', m.e.msg, m.e.pista)); return; }
    if (m.bin) { MCP.fsPend.delete(m.q); MCP.binCola.push({ fs: p, r: m.r }); return; }
    MCP.fsPend.delete(m.q); p.ok(m.r); return;
  }
  if (m.id != null && typeof m.o === 'string') {
    /* Una orden con archivos espera a sus tramas binarias, que vienen detrás
       en el mismo socket y en orden: hasta tenerlas no entra en la cola. */
    if (Array.isArray(m.bin) && m.bin.length) { m.bins = []; MCP.binCola.push({ orden: m }); return; }
    MCP.cola.push(m); mcpProcesarCola();
  }
}
/* Las tramas binarias, a quien las espera, en el orden en que se anunciaron:
   el servidor manda cada anuncio y sus tramas seguidos. */
function mcpBinario(ab) {
  const x = MCP.binCola[0]; if (!x) return;
  if (x.fs) { MCP.binCola.shift(); x.fs.ok(Object.assign({}, x.r, { datos: ab })); return; }
  const m = x.orden;
  m.bins.push(Object.assign({}, m.bin[m.bins.length], { datos: ab }));
  if (m.bins.length >= m.bin.length) { MCP.binCola.shift(); MCP.cola.push(m); mcpProcesarCola(); }
}
async function mcpProcesarCola() {
  if (MCP.ocupado || MCP.permiso == null) return;
  MCP.ocupado = true;
  try {
    while (MCP.cola.length && MCP.permiso != null) {
      const m = MCP.cola.shift();
      MCP.ordenActual = m.id;      // lo que la orden le pida al servidor va en su nombre
      const res = MCP.permiso === 'si' ? await mcpAtender(m).finally(() => { MCP.ordenActual = null; })
        : { e: { codigo: 'no_permitido', msg: 'El usuario no ha permitido que un agente controle DAWning.', pista: 'Puede cambiarlo en DAWning: Archivo ▸ Control desde un agente….' } };
      mcpEnviar(Object.assign({ id: m.id }, res));
    }
  } finally { MCP.ocupado = false; }
}
/* Cada cambio del proyecto, venga de donde venga, sube la versión y se lo dice
   al servidor (lo llama `marcarModificado`). */
function mcpCambio() {
  MCP_VER++;
  if (!MCP.conectado) return;
  clearTimeout(MCP.cambioTm);
  MCP.cambioTm = setTimeout(() => mcpEnviar({ t: 'cambio', version: MCP_VER }), 300);
}
function mcpActivar(on) {
  MCP.aj.activo = !!on; mcpGuardarAjustes();
  if (on) { MCP.espera = 1000; mcpConectar(); }
  else { clearTimeout(MCP.tm); if (MCP.ws) try { MCP.ws.close(); } catch (e) { globalThis.calla?.(e) } }
  mcpPintar();
}
function mcpArrancar() { if (MCP.aj.activo) mcpConectar(); }

})(); // ── fin de los nombres propios
