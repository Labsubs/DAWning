(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcpKit, mcpKitArchivos, mcpKitGuardar, mcpSecInstalar, mcpCuerpo, mcpPintar, mcpDialogo, mcpGuiaOrdenes });
const MCPK = { kit: null, ocupado: false };
function mcpKit() {
  if (MCPK.kit) return MCPK.kit;
  const bin = atob(MCP_KIT_B64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  MCPK.kit = JSON.parse(new TextDecoder().decode(rmpInflar(u, 0, false).d));
  return MCPK.kit;
}
async function mcpKitArchivos() {
  const k = mcpKit(), enc = new TextEncoder(), out = [];
  const bytes = r => enc.encode(k.t[r]);
  Object.keys(k.t).forEach(r => { if (r !== 'mcpb-manifest.json') out.push({ name: r, data: bytes(r) }); });
  Object.entries(k.r).forEach(([r, de]) => out.push({ name: r, data: bytes(de) }));
  for (const [r, partes] of Object.entries(k.z)) {
    const z = zipWrite(partes.map(([n, de]) => ({ name: n, data: bytes(de) })));
    out.push({ name: r, data: new Uint8Array(await z.arrayBuffer()) });
  }
  return out;
}
async function mcpKitGuardar(zip) {
  const arch = await mcpKitArchivos(), k = mcpKit();
  const bajar = () => {
    dl(zipWrite(arch.map(a => ({ name: 'mcp/' + a.name, data: a.data }))), 'mcp.zip');
    return { modo: 'zip', donde: 'mcp.zip', v: k.v };
  };
  if (zip || !window.showDirectoryPicker) return bajar();
  let dir;
  try { dir = await window.showDirectoryPicker({ id: 'dawning-mcp', mode: 'readwrite', startIn: 'documents' }); }
  catch (e) {
    if (e && e.name === 'AbortError') return null;
    toast(T('El navegador no deja usar esa carpeta: se baja un ZIP'), 6000);
    return bajar();
  }
  try {
    /* Si elige la propia carpeta «mcp», se escribe en ella y no en mcp/mcp. */
    const base = dir.name === 'mcp' ? dir : await dir.getDirectoryHandle('mcp', { create: true });
    for (const a of arch) {
      const p = a.name.split('/');
      let d = base;
      for (const x of p.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
      const w = await (await d.getFileHandle(p[p.length - 1], { create: true })).createWritable();
      await w.write(a.data); await w.close();
    }
  } catch (e) {
    toast(T('No se pudo escribir en esa carpeta: se baja un ZIP'), 6000);
    return bajar();
  }
  return { modo: 'carpeta', donde: dir.name === 'mcp' ? 'mcp' : dir.name + '/mcp', v: k.v };
}
async function mcpKitPulsar(zip) {
  if (MCPK.ocupado) return;
  MCPK.ocupado = true;
  try {
    const r = await mcpKitGuardar(zip);
    if (r) {
      MCP.aj.kit = r; mcpGuardarAjustes(); MCP.sec = 'instalar';
      toast(T(r.modo === 'zip' ? 'Se ha bajado mcp.zip' : 'Carpeta mcp guardada'), 4000);
    }
  } catch (e) { toast(T('No se pudo guardar') + ': ' + (e && e.message || e), 6000); }
  MCPK.ocupado = false; mcpPintar();
}
function mcpSecInstalar(sec) {
  const kit = mcpKit(), g = MCP.aj.kit, hayDir = !!window.showDirectoryPicker;
  const viejo = MCP.conectado && MCP.srv && MCP.srv.ver && MCP.srv.ver !== kit.v;
  return sec('instalar', 'Instalar el servidor', `
      <p>${T('DAWning lleva dentro todo lo necesario para que un agente lo maneje: el servidor, las instrucciones (skill), la extensión de la app de Claude y el plugin de Claude Code. Guárdalo en tu ordenador y apúntalo en tu programa.')}</p>
      <div class="mcpfila"><button class="pill on" data-mcp-kit>${T(hayDir ? 'Guardar la carpeta mcp…' : 'Bajar la carpeta mcp (ZIP)')}</button>
        ${hayDir ? `<button class="pill" data-mcp-kitzip>${T('Bajar como ZIP')}</button>` : ''}</div>
      ${hayDir ? `<p class="mcpnota">${T('Elige la carpeta donde guardas DAWning (o una nueva): dentro se crea mcp. El agente podrá leer y escribir en ella y en Música, y en nada más.')}</p>` : ''}
      ${g ? `<p class="mcpnota">${g.modo === 'zip' ? T('Se ha bajado mcp.zip: descomprímelo donde quieras.') : T('Guardada en') + ' <b translate="no">' + mcpEsc(g.donde) + '</b>'} · <span translate="no">v${mcpEsc(g.v)}</span></p>` : ''}
      ${viejo ? `<p class="mcpnota"><b>${T('El servidor conectado es el')} <span translate="no">${mcpEsc(MCP.srv.ver)}</span> · ${T('esta versión de DAWning trae el')} <span translate="no">${mcpEsc(kit.v)}</span>.</b> ${T('Vuelve a guardar la carpeta mcp y reinicia el programa del agente.')}</p>` : ''}
      <ol class="mcplista">
        <li>${T('Hace falta Node 18 o posterior (nodejs.org).')}</li>
        <li>${T('App de Claude: en Terminal escribe «node », arrastra mcp/alta.mjs a la ventana, pulsa Intro y cierra la app de Claude del todo antes de abrirla. O haz doble clic en mcp/dawning.mcpb.')}</li>
        <li>${T('Claude Code: claude plugin marketplace add con la carpeta mcp/plugin; luego claude plugin install dawning@dawning.')}</li>
        <li>${T('Otros programas: un servidor MCP local con node y la ruta de mcp/servidor.mjs, y mcp/skill/SKILL.md como instrucciones fijas.')}</li>
        <li>${T('Enciende el puente en Conexión.')}</li></ol>`);
}
Object.assign(EN, {
  'Instalar el servidor': 'Install the server',
  'DAWning lleva dentro todo lo necesario para que un agente lo maneje: el servidor, las instrucciones (skill), la extensión de la app de Claude y el plugin de Claude Code. Guárdalo en tu ordenador y apúntalo en tu programa.':
    'DAWning carries everything an agent needs to drive it: the server, the instructions (skill), the Claude app extension and the Claude Code plugin. Save it on your computer and register it in your program.',
  'Guardar la carpeta mcp…': 'Save the mcp folder…', 'Bajar la carpeta mcp (ZIP)': 'Download the mcp folder (ZIP)', 'Bajar como ZIP': 'Download as ZIP',
  'Elige la carpeta donde guardas DAWning (o una nueva): dentro se crea mcp. El agente podrá leer y escribir en ella y en Música, y en nada más.':
    'Choose the folder where you keep DAWning (or a new one): mcp is created inside. The agent will be able to read and write there and in Music, and nowhere else.',
  'Se ha bajado mcp.zip: descomprímelo donde quieras.': 'mcp.zip has been downloaded: unzip it wherever you like.',
  'Guardada en': 'Saved in',
  'El servidor conectado es el': 'The connected server is', 'esta versión de DAWning trae el': 'this version of DAWning ships',
  'Vuelve a guardar la carpeta mcp y reinicia el programa del agente.': 'Save the mcp folder again and restart the agent’s program.',
  'Hace falta Node 18 o posterior (nodejs.org).': 'You need Node 18 or later (nodejs.org).',
  'App de Claude: en Terminal escribe «node », arrastra mcp/alta.mjs a la ventana, pulsa Intro y cierra la app de Claude del todo antes de abrirla. O haz doble clic en mcp/dawning.mcpb.':
    'Claude app: in Terminal type “node ”, drag mcp/alta.mjs into the window, press Return and quit the Claude app completely before reopening it. Or double-click mcp/dawning.mcpb.',
  'Claude Code: claude plugin marketplace add con la carpeta mcp/plugin; luego claude plugin install dawning@dawning.':
    'Claude Code: claude plugin marketplace add with the mcp/plugin folder; then claude plugin install dawning@dawning.',
  'Otros programas: un servidor MCP local con node y la ruta de mcp/servidor.mjs, y mcp/skill/SKILL.md como instrucciones fijas.':
    'Other programs: a local MCP server with node and the path to mcp/servidor.mjs, and mcp/skill/SKILL.md as standing instructions.',
  'Enciende el puente en Conexión.': 'Switch the bridge on in Connection.',
  '¿No conecta? Falta instalar el servidor.': 'Not connecting? The server has to be installed.', 'Cómo instalarlo': 'How to install it',
  'El navegador no deja usar esa carpeta: se baja un ZIP': 'The browser will not let that folder be used: a ZIP is downloaded',
  'No se pudo escribir en esa carpeta: se baja un ZIP': 'Could not write to that folder: a ZIP is downloaded',
  'Se ha bajado mcp.zip': 'mcp.zip downloaded', 'Carpeta mcp guardada': 'mcp folder saved'
});
Object.assign(CATALA, {
  "Instalar el servidor": "Instal·lar el servidor",
  "DAWning lleva dentro todo lo necesario para que un agente lo maneje: el servidor, las instrucciones (skill), la extensión de la app de Claude y el plugin de Claude Code. Guárdalo en tu ordenador y apúntalo en tu programa.":
    "El DAWning porta a dins tot el que cal perquè un agent el maneji: el servidor, les instruccions (skill), l'extensió de l'app de Claude i el plugin de Claude Code. Desa'l a l'ordinador i registra'l al teu programa.",
  "Guardar la carpeta mcp…": "Desar la carpeta mcp…", "Bajar la carpeta mcp (ZIP)": "Baixar la carpeta mcp (ZIP)", "Bajar como ZIP": "Baixar com a ZIP",
  "Elige la carpeta donde guardas DAWning (o una nueva): dentro se crea mcp. El agente podrá leer y escribir en ella y en Música, y en nada más.":
    "Tria la carpeta on deses el DAWning (o una de nova): a dins es crea mcp. L'agent podrà llegir-hi i escriure-hi, i també a Música, i enlloc més.",
  "Se ha bajado mcp.zip: descomprímelo donde quieras.": "S'ha baixat mcp.zip: descomprimeix-lo allà on vulguis.",
  "Guardada en": "Desada a",
  "El servidor conectado es el": "El servidor connectat és el", "esta versión de DAWning trae el": "aquesta versió del DAWning porta el",
  "Vuelve a guardar la carpeta mcp y reinicia el programa del agente.": "Torna a desar la carpeta mcp i reinicia el programa de l'agent.",
  "Hace falta Node 18 o posterior (nodejs.org).": "Cal Node 18 o posterior (nodejs.org).",
  "App de Claude: en Terminal escribe «node », arrastra mcp/alta.mjs a la ventana, pulsa Intro y cierra la app de Claude del todo antes de abrirla. O haz doble clic en mcp/dawning.mcpb.":
    "App de Claude: al Terminal escriu «node », arrossega mcp/alta.mjs a la finestra, prem Retorn i tanca l'app de Claude del tot abans d'obrir-la. O fes doble clic a mcp/dawning.mcpb.",
  "Claude Code: claude plugin marketplace add con la carpeta mcp/plugin; luego claude plugin install dawning@dawning.":
    "Claude Code: claude plugin marketplace add amb la carpeta mcp/plugin; després claude plugin install dawning@dawning.",
  "Otros programas: un servidor MCP local con node y la ruta de mcp/servidor.mjs, y mcp/skill/SKILL.md como instrucciones fijas.":
    "Altres programes: un servidor MCP local amb node i la ruta de mcp/servidor.mjs, i mcp/skill/SKILL.md com a instruccions fixes.",
  "Enciende el puente en Conexión.": "Encén el pont a Connexió.",
  "¿No conecta? Falta instalar el servidor.": "No connecta? Cal instal·lar el servidor.", "Cómo instalarlo": "Com instal·lar-lo",
  "El navegador no deja usar esa carpeta: se baja un ZIP": "El navegador no deixa fer servir aquesta carpeta: es baixa un ZIP",
  "No se pudo escribir en esa carpeta: se baja un ZIP": "No s'ha pogut escriure en aquesta carpeta: es baixa un ZIP",
  "Se ha bajado mcp.zip": "S'ha baixat mcp.zip", "Carpeta mcp guardada": "Carpeta mcp desada"
});

/* ---------------------------------------------------------------------------
   Archivo ▸ Control desde un agente…: conexión, registro y cómo empezar, en
   acordeón —al abrir una sección se cierran las demás—
   --------------------------------------------------------------------------- */
function mcpEstadoTxt() {
  if (!MCP.aj.activo) return T('Apagado: DAWning no escucha a ningún agente.');
  if (!MCP.conectado) return T('Buscando el servidor en el puerto') + ' ' + MCP.aj.puerto + '…';
  const quien = MCP.srv && MCP.srv.cliente ? '<b translate="no">' + mcpEsc(MCP.srv.cliente) + '</b>' : T('un cliente MCP');
  return T('Conectado con') + ' ' + quien + (MCP.permiso === 'si' ? '' : MCP.permiso === 'no' ? ' · ' + T('sin permiso') : ' · ' + T('esperando tu permiso'));
}
function mcpCuerpo() {
  const sec = (k, titulo, html) => `<div class="mcpsec${MCP.sec === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${MCP.sec === k}">${T(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const reg = MCP.registro.length ? MCP.registro.slice(0, 100).map((x, i) =>
    `<div class="mcpreg${x.error ? ' mal' : ''}"${x.ir ? ` data-i="${i}" role="button" tabindex="0" title="${T('Ir a lo que tocó')}"` : ''}><span translate="no">${x.h.toTimeString().slice(0, 8)}</span><kbd translate="no">${x.o}</kbd>`
    + (x.det ? `<i translate="no">${esc(x.det)}</i>` : '')
    + (x.error ? `<b>${T('no se hizo')}</b> <i translate="no">(${esc(x.error)})</i>` : '') + '</div>').join('')
    : `<p class="mcpnota">${T('Todavía no ha hecho nada.')}</p>`;
  return mcpSecInstalar(sec) + sec('con', 'Conexión', `
      <p class="mcpest" aria-live="polite">${mcpEstadoTxt()}</p>
      <div class="mcpfila"><button class="pill${MCP.aj.activo ? ' on' : ''}" data-mcp-act>${T(MCP.aj.activo ? 'Encendido' : 'Apagado')}</button>
        <label>${T('Puerto')} <input class="num" data-mcp-puerto value="${MCP.aj.puerto}" size="6"></label></div>
      ${MCP.conectado && MCP.srv && MCP.srv.siempre ? `<p class="mcpnota">${T('Este ordenador permite siempre la conexión.')} <button class="pill" data-mcp-revocar>${T('Volver a preguntar')}</button></p>` : ''}
      ${MCP.sinPreguntar ? `<p class="mcpnota">${T('Mientras dure esta conexión, no se pregunta antes de borrar.')} <button class="pill" data-mcp-preguntar>${T('Volver a preguntar')}</button></p>` : ''}
      ${MCP.sinPreguntarDisco ? `<p class="mcpnota">${T('Mientras dure esta conexión, no se pregunta antes de escribir en el disco.')} <button class="pill" data-mcp-preguntar-disco>${T('Volver a preguntar')}</button></p>` : ''}
      ${MCP.aj.activo && !MCP.conectado ? `<p class="mcpnota">${T('¿No conecta? Falta instalar el servidor.')} <button class="pill" data-mcp-ir-inst>${T('Cómo instalarlo')}</button></p>` : ''}
      ${MCP.conectado ? `<p><button class="pill" data-mcp-cortar>${T('Cortar la conexión')}</button></p>` : ''}`)
    + sec('reg', 'Lo que ha hecho el agente', `<div class="mcpregs">${reg}</div>`)
    + sec('ayuda', 'Cómo empezar', `<ol class="mcplista">
        <li>${T('Hace falta un programa con MCP que arranque servidores locales —la app de Claude, Claude Code, ChatGPT de escritorio, Gemini CLI, Cursor…— y el servidor de DAWning, en la carpeta mcp junto a dawning.html.')}</li>
        <li>${T('En la app de Claude, la extensión mcp/dawning.mcpb, con doble clic. En los demás, un servidor MCP local: node y la ruta de mcp/servidor.mjs.')}</li>
        <li>${T('Dale al agente las instrucciones de mcp/skill/SKILL.md: como skill en Claude; en los demás, como instrucciones fijas.')}</li>
        <li>${T('Enciende el puente aquí arriba y pídele al agente lo que quieras.')}</li></ol>
        <p><button class="pill" data-mcp-guia>${T('Abrir el artículo de la guía')}</button></p>`);
}
function mcpPintar() {
  const caja = document.querySelector('#modal [data-mcpdlg]');
  if (!caja) return;
  caja.innerHTML = mcpCuerpo();
  traducirDialogo && traducirDialogo(caja);
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.sec; MCP.sec = MCP.sec === k ? null : k; mcpPintar(); });
  caja.querySelectorAll('.mcpreg[data-i]').forEach(dv => {
    const ir = () => mcpIrA((MCP.registro[+dv.dataset.i] || {}).ir);
    dv.onclick = ir; dv.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } };
  });
  const q = s => caja.querySelector(s);
  q('[data-mcp-act]') && (q('[data-mcp-act]').onclick = () => mcpActivar(!MCP.aj.activo));
  q('[data-mcp-puerto]') && (q('[data-mcp-puerto]').onchange = e => {
    const v = Math.round(+e.target.value);
    if (!(v >= 1024 && v <= 65535)) { toast('El puerto va de 1024 a 65535'); e.target.value = MCP.aj.puerto; return; }
    MCP.aj.puerto = v; mcpGuardarAjustes();
    if (MCP.ws) try { MCP.ws.close(); } catch (er) { globalThis.calla?.(er) } else if (MCP.aj.activo) mcpConectar();
  });
  q('[data-mcp-revocar]') && (q('[data-mcp-revocar]').onclick = () => { if (MCP.srv) MCP.srv.siempre = false; mcpEnviar({ t: 'siempre', on: false }); mcpPintar(); });
  q('[data-mcp-preguntar]') && (q('[data-mcp-preguntar]').onclick = () => { MCP.sinPreguntar = false; mcpPintar(); });
  q('[data-mcp-preguntar-disco]') && (q('[data-mcp-preguntar-disco]').onclick = () => { MCP.sinPreguntarDisco = false; mcpPintar(); });
  q('[data-mcp-cortar]') && (q('[data-mcp-cortar]').onclick = () => mcpActivar(false));
  q('[data-mcp-kit]') && (q('[data-mcp-kit]').onclick = () => mcpKitPulsar(false));
  q('[data-mcp-kitzip]') && (q('[data-mcp-kitzip]').onclick = () => mcpKitPulsar(true));
  q('[data-mcp-ir-inst]') && (q('[data-mcp-ir-inst]').onclick = () => { MCP.sec = 'instalar'; mcpPintar(); });
  q('[data-mcp-guia]') && (q('[data-mcp-guia]').onclick = () => { closeModal(); guiaAbrir('mcp'); });
}
function mcpDialogo() {
  /* Quien aún no tiene el servidor ve primero cómo conseguirlo. */
  if (!MCP.conectado && !MCP.aj.kit) MCP.sec = 'instalar';
  modal(T('Control desde un agente'), '<div data-mcpdlg></div>', []);
  mcpPintar();
}

/* La guía lista las órdenes de la tabla, por grupos: así no hay dos listas. */
function mcpGuiaOrdenes(en) {
  const ca = en === 'ca';
  return MCP_GRUPOS.map(([g, es, ing]) => {
    const fs = MCP_ORDENES.filter(f => f.g === g);
    return `<h3>${ca ? (MCP_GRUPOS_CA[g] || es) : en ? ing : es}</h3><table class="gtab prosa"><tbody>` + fs.map(f =>
      `<tr><td>${f.o}</td><td>${mcpEsc(ca ? (MCP_ORDENES_CA[f.o] || f.d) : en ? f.en : f.d)}</td></tr>`).join('') + '</tbody></table>';
  }).join('');
}

/* Los textos del puente que se leen, en inglés. Las órdenes, sus argumentos y
   lo que se le contesta al agente van en castellano a propósito: son el
   protocolo, y un agente traduce para quien le hable en inglés. */
Object.assign(EN, {
  'Control desde un agente': 'Control from an agent',
  'Control desde un agente…': 'Control from an agent…',
  'Conexión': 'Connection', 'Lo que ha hecho el agente': 'What the agent has done', 'Cómo empezar': 'Getting started',
  'Apagado: DAWning no escucha a ningún agente.': 'Off: DAWning is not listening to any agent.',
  'Buscando el servidor en el puerto': 'Looking for the server on port',
  'Conectado con': 'Connected to', 'un cliente MCP': 'an MCP client', 'El agente': 'The agent',
  'esperando tu permiso': 'waiting for your permission', 'sin permiso': 'not allowed',
  'Cortar la conexión': 'Cut the connection', 'Volver a preguntar': 'Ask again',
  'Este ordenador permite siempre la conexión.': 'This computer always allows the connection.',
  'Mientras dure esta conexión, no se pregunta antes de borrar.': 'While this connection lasts, nothing is asked before deleting.',
  'Todavía no ha hecho nada.': 'It has done nothing yet.', 'no se hizo': 'not done',
  'Hace falta un programa con MCP que arranque servidores locales —la app de Claude, Claude Code, ChatGPT de escritorio, Gemini CLI, Cursor…— y el servidor de DAWning, en la carpeta mcp junto a dawning.html.':
    'You need a program with MCP that starts local servers —the Claude app, Claude Code, ChatGPT desktop, Gemini CLI, Cursor…— and DAWning’s server, in the mcp folder next to dawning.html.',
  'En la app de Claude, la extensión mcp/dawning.mcpb, con doble clic. En los demás, un servidor MCP local: node y la ruta de mcp/servidor.mjs.':
    'In the Claude app, the extension mcp/dawning.mcpb, with a double click. In the others, a local MCP server: node and the path to mcp/servidor.mjs.',
  'Dale al agente las instrucciones de mcp/skill/SKILL.md: como skill en Claude; en los demás, como instrucciones fijas.':
    'Give the agent the instructions in mcp/skill/SKILL.md: as a skill in Claude; in the others, as standing instructions.',
  'Enciende el puente aquí arriba y pídele al agente lo que quieras.': 'Switch the bridge on up here and ask the agent for whatever you want.',
  'Abrir el artículo de la guía': 'Open the guide article',
  'El agente está conectado': 'The agent is connected', 'El agente se ha desconectado': 'The agent has disconnected',
  'El agente hizo {n} cambio(s) · ⌘Z para deshacer': 'The agent made {n} change(s) · ⌘Z to undo',
  'El agente quiere borrar': 'The agent wants to delete',
  'quiere hacer esto en el proyecto:': 'wants to do this to the project:',
  'Se puede deshacer con ⌘Z.': 'It can be undone with ⌘Z.',
  'No volver a preguntar mientras dure esta conexión': 'Do not ask again while this connection lasts',
  'Sí, hazlo': 'Yes, do it',
  'quiere controlar DAWning: podrá leer y cambiar el proyecto abierto.': 'wants to control DAWning: it will be able to read and change the open project.',
  'Todo lo que haga se puede deshacer con ⌘Z, y antes de borrar algo te preguntará. Puedes cortar la conexión cuando quieras desde Archivo ▸ Control desde un agente…':
    'Everything it does can be undone with ⌘Z, and it will ask you before deleting anything. You can cut the connection whenever you like from File ▸ Control from an agent…',
  'No permitir': 'Do not allow', 'Permitir siempre en este ordenador': 'Always allow on this computer', 'Permitir esta vez': 'Allow this time',
  'Borrar la pista': 'Delete the track', 'Borrar {n} clip(s)': 'Delete {n} clip(s)', '{n} clip(s)': '{n} clip(s)',
  'Quitar': 'Remove', 'de': 'from', 'Sustituir el instrumento': 'Replace the instrument',
  'El puerto va de 1024 a 65535': 'The port goes from 1024 to 65535',
  'Borrar toda la automatización de': 'Delete all the automation of',
  '{n} carril(es)': '{n} lane(s)',
  'Borrar el carril': 'Delete the lane',
  '{n} punto(s)': '{n} point(s)',
  'Vaciar el hueco': 'Empty the slot',
  'El agente quiere grabar': 'The agent wants to record',
  'Al acabar, el agente desarma lo que armó.': 'When it ends, the agent disarms what it armed.',
  'Grabar en el arreglo lo que se lance en el Lanzador': 'Record into the arrangement whatever is launched in the Launcher',
  'Grabar en': 'Record on',
  'desde': 'from',
  'hasta': 'to',
  'teclado MIDI': 'MIDI keyboard',
  'su pad (Drum Aux)': 'its pad (Drum Aux)',
  'entrada predeterminada': 'default input',
  'Ir a lo que tocó': 'Go to what it touched',
  'Lo que tocó esa orden ya no está en el proyecto': 'What that order touched is no longer in the project',
  'Borrar el tramo': 'Delete the stretch',
  'Borrar el tramo y cerrar el hueco': 'Delete the stretch and close the gap',
  'Recortar a lo que hay': 'Crop to the stretch',
  'todas las pistas': 'all tracks',
  'Escribir': 'Write',
  'sustituye el que hay': 'replaces the existing one',
  'El agente quiere escribir en el disco': 'The agent wants to write to disk',
  'El agente ha preparado un archivo': 'The agent has prepared a file',
  'No se ha podido guardar': 'Could not save',
  'archivos guardados en': 'files saved in',
  'archivo(s)': 'file(s)',
  'El agente ha exportado': 'The agent has exported',
  'Guardar en una carpeta…': 'Save to a folder…',
  'Guardar…': 'Save…',
  'Guardar el proyecto en carpeta': 'Save the project as a folder',
  'Guardar el proyecto en un paquete, con el audio dentro': 'Save the project as a package, with the audio inside',
  'Guardar el proyecto sin audio (sólo referencias)': 'Save the project without audio (references only)',
  'audio(s)': 'audio file(s)',
  'El agente quiere guardar el proyecto': 'The agent wants to save the project',
  'el navegador pide tu permiso para escribir': 'the browser asks for your permission to write',
  'una pista nueva por stem; el original se silencia': 'a new track per stem; the original is muted',
  'La primera vez baja el modelo HTDemucs': 'The first time it downloads the HTDemucs model',
  'El agente quiere separar stems': 'The agent wants to separate stems',
  'Puede tardar varios minutos. Se deshace con ⌘Z.': 'It may take several minutes. Undo with ⌘Z.',
  'Renderizando la mezcla': 'Rendering the mix',
  'Exportando DAWproject': 'Exporting DAWproject',
  'Separando stems': 'Separating stems',
  'una pista nueva por parte; el original se silencia': 'a new track per part; the original is muted',
  'La primera vez baja el modelo DrumSep': 'The first time it downloads the DrumSep model',
  'El agente quiere separar la batería': 'The agent wants to separate the drums',
  'Separando la batería': 'Separating the drums',
  'Sólo dentro de las carpetas permitidas del servidor. Esto no se deshace con ⌘Z.': 'Only inside the server\'s allowed folders. This is not undone with ⌘Z.',
  'Mientras dure esta conexión, no se pregunta antes de escribir en el disco.': 'While this connection lasts, it does not ask before writing to disk.'
});

})(); // ── fin de los nombres propios
