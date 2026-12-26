/* ============================================================================
   DAWning para Mac · la carcasa (fase 2 del motor nativo, 30-nov-2026)

   Lo que hacía DAWning.app con Chrome en modo app, ahora en una aplicación
   propia de Electron (ver claude/electron-motor.md, fase 2):

   · EL MISMO dawning.html, SERVIDO DESDE EL MISMO SITIO. Se busca al lado del
     .app (así abre siempre el último, recién commiteado) y si no, la copia de
     dentro. Se sirve en http://localhost:8080, como siempre: el MCP, Ableton
     para Mac y Loop Kreaitor para Mac sólo aceptan ese origen. El servidor es
     el `servidor.py` de DAWning.app, con las entradas de Core Audio con todos
     sus canales (`/__entradas`); si ya hay uno suyo sirviendo esta carpeta
     —el que dejó DAWning.app— se usa ése. Sin Python, un servidor de Node
     dentro de la carcasa sirve el HTML, sin esas entradas.
   · LO GUARDADO ES OTRO. Electron no ve lo que Chrome guarda para
     localhost:8080 (preferencias, Abrir recientes, la carpeta de presets, la
     instantánea, los modelos): la carcasa empieza limpia, decidido por Lord
     Labsubs el 30-nov-2026. Vive en ~/Library/Application Support/DAWning/
     Electron.
   · DOBLE CLIC EN UN .dawning O UN .dawnpack lo abre (`open-file`). El
     archivo se le da a la página por un protocolo propio (`dawning-archivo:`)
     y no por mensaje: un paquete puede pesar gigas y así Chromium lo lee a
     trozos, como un archivo soltado.
   · PERMISOS: micrófono, MIDI con SysEx, carpetas (File System Access), HID,
     USB y serie, sólo para la página de DAWning. Lo de fuera se abre en el
     navegador del sistema.
   · CERRAR CON CAMBIOS SIN GUARDAR pregunta, como el diálogo de Chrome.
   · LOS ATAJOS SON DE LA PÁGINA. DAWning usa ⌘C, ⌘V, ⌘Z, ⌘S, ⌘A… para sus
     clips: el menú no los registra. En un campo de texto, lo que la página
     no atiende lo hace la carcasa (ver preload.js).

   · EDITAR UN DISPOSITIVO DE PURE DATA abre su parche en la interfaz de Pd de
     escritorio, enganchada al Pd que suena dentro (pdgui.js).
   · LAS TOMAS (fase 6g, el grabador nativo) las escribe el motor en
     ~/Música/DAWning/Grabaciones; aquí se sirven a la página por
     `dawning-archivo://g/<nombre>`, a trozos (Range), y se borran cuando ella
     lo pide (las que ya están guardadas en un proyecto).

   Registro: ~/Library/Logs/DAWning/mac.log.
   ========================================================================== */
'use strict';
const { app, BrowserWindow, Menu, MessageChannelMain, dialog, ipcMain, net, protocol, session, shell, systemPreferences, utilityProcess } = require('electron');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { Readable } = require('stream');
/* (18-dic-2026) Lo que cambia de un sistema a otro: rutas, Python, quién escucha en el puerto. */
const PLATAFORMA = require('./plataforma');
const PAQUETE = (() => { try { return fs.readFileSync(path.join(__dirname, 'paquete'), 'utf8').trim(); } catch (e) { return ''; } })()
  || (process.env.APPIMAGE ? 'appimage' : 'carpeta');

const PUERTO = +(process.env.DAWNING_PUERTO || 8080);
/* La versión la dice el propio servidor.py (14-dic-2026): con el número
   escrito aquí a mano (3, y servidor.py iba por el 4) cada arranque relevaba
   al servidor sin necesidad. */
const SERVIDOR_PY = () => [path.join(__dirname, 'servidor.py'), path.join(CARPETA, '_parches', 'app', 'servidor.py')].find(f => fs.existsSync(f)) || '';
let VERSION_SERVIDOR = '4';      // se lee de servidor.py al empezar servir()
/* ¿El pid que dice /__dawning es de verdad el que escucha en el puerto, de
   este usuario, y un servidor de DAWning? Cualquiera puede contestar
   «dawning» (14-dic-2026), y esta página tiene los puentes al Mac.
   'py' servidor.py · 'app' otra DAWning (Mac), que no se mata · null otro. */
function deQuien(pid) { return PLATAFORMA.deQuien(pid, PUERTO); }
const ORIGEN = 'http://localhost:' + PUERTO;

/* QUIÉN HABLA CON LA CARCASA (14-dic-2026, auditoría completa). La API del
   preload (motor, pd-gui, grabaciones, carpeta…) sólo la atiende main.js si
   la llamada viene de la página de DAWning: su origen (el del servidor), o
   el dawning.html de verdad abierto como file:. Una ventana que abre la
   página (about:blank, el Lanzador suelto) hereda su origen y vale. Lo
   demás —otra página a la que se llegara, un marco de fuera— se ignora (on)
   o falla (handle). Se envuelve ipcMain antes de dar de alta nada. */
const esFicheroPagina = u => { try { const a = new URL(u); return a.protocol === 'file:' && !!HTML && a.pathname === pathToFileURL(HTML).pathname; } catch (e) { return false; } };
function deLaPagina(e) {
  const f = e && e.senderFrame;
  if (!f) return false;
  if (f.origin === ORIGEN) return true;
  return f.origin === 'file://' && (esFicheroPagina(f.url) || f.url === 'about:blank');
}
{
  const handle = ipcMain.handle.bind(ipcMain), on = ipcMain.on.bind(ipcMain);
  const nada = (c, e) => log('orden de fuera de la página, sin atender:', c, e && e.senderFrame ? e.senderFrame.url : '?');
  ipcMain.handle = (c, fn) => handle(c, (e, ...a) => { if (!deLaPagina(e)) { nada(c, e); throw new Error('origen'); } return fn(e, ...a); });
  ipcMain.on = (c, fn) => on(c, (e, ...a) => { if (deLaPagina(e)) return fn(e, ...a); nada(c, e); });
}
const ES_MAC = process.platform === 'darwin';

/* ---------------------------------------------------------------- dónde ---- */
app.setName('DAWning');
app.setPath('userData', path.join(app.getPath('appData'), 'DAWning', 'Electron'));
/* El .app, si se corre desde uno. No por `app.isPackaged`: el ejecutable se
   sigue llamando Electron (los ayudantes se buscan por ese nombre) y Electron
   cree entonces que no está empaquetado. */
const BUNDLE = ES_MAC && /\.app\/Contents\/MacOS\/[^/]+$/.test(process.execPath) ? path.resolve(process.execPath, '..', '..', '..') : null;
/* LA APP PARA REPARTIR (6-dic-2026, _mac/repartir.sh): lleva dentro todo
   (dawning.html, la carcasa, el motor y servidor.py) y una marca, `autonoma`.
   Entonces no se mira nada fuera del .app: copiada a /Aplicaciones de otro
   Mac, su «carpeta» es la suya (Contents/Resources/app). */
const AUTONOMA = fs.existsSync(path.join(__dirname, 'autonoma'));
const CARPETA = process.env.DAWNING_CARPETA || (AUTONOMA ? __dirname : BUNDLE ? path.dirname(BUNDLE) : path.resolve(__dirname, '..', '..'));
const HTML = [path.join(CARPETA, 'dawning.html'), path.join(__dirname, 'dawning.html')].find(f => fs.existsSync(f)) || null;
const REGISTRO = PLATAFORMA.registro();
/* LA CARPETA DE DAWNING (6-dic-2026): la elige la página la primera vez
   (Archivo ▸ Carpeta de DAWning…) y aquí se apunta su ruta (carpeta.json);
   de fábrica, ~/Música/DAWning. */
const CARPETA_DEF = path.join(PLATAFORMA.musica(), 'DAWning');
const CARPETA_CONF = path.join(app.getPath('userData'), 'carpeta.json');
function carpetaLeer() {
  try { const j = JSON.parse(fs.readFileSync(CARPETA_CONF, 'utf8')); if (j && typeof j.raiz === 'string' && path.isAbsolute(j.raiz)) return j.raiz; } catch (e) { globalThis.calla?.(e) }
  return CARPETA_DEF;
}
let RAIZ = carpetaLeer();
/* Lo último a lo que la página pidió permiso de carpeta (File System Access). */
let CARPETA_PEDIDA = null;
/* (6g) Donde el motor escribe las tomas (motor/grabador.js, que usa la misma).
   No cambia mientras dure la carcasa: lo grabado en esta sesión se sigue
   sirviendo de aquí aunque la carpeta de DAWning cambie. */
const GRABACIONES = process.env.DAWNING_GRABACIONES || path.join(RAIZ, 'Grabaciones');

let logF = null;
/* Los catch vacíos (14-dic-2026, auditoría): cada error distinto se apunta
   UNA vez en mac.log, con el mensaje y dónde; lo demás sigue igual. */
const CALLADOS = new Set();
globalThis.calla = e => {
  try {
    const donde = (String(e && e.stack || '').split('\n').find(l => /^\s*at /.test(l)) || '').trim().slice(0, 200);
    const k = String(e && e.message !== undefined ? e.message : e).slice(0, 200) + (donde ? ' @ ' + donde : '');
    if (CALLADOS.has(k) || CALLADOS.size >= 200) return;
    CALLADOS.add(k); log('error callado: ' + k);
  } catch (_) { }
};
function log(...a) {
  const linea = new Date().toISOString() + ' ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n';
  try {
    if (!logF) { fs.mkdirSync(REGISTRO, { recursive: true }); logF = path.join(REGISTRO, 'mac.log'); }
    fs.appendFileSync(logF, linea);
  } catch (e) { globalThis.calla?.(e) }
  if (!BUNDLE || process.env.DAWNING_LOG) process.stdout.write(linea);
}

/* ------------------------------------------------- los textos de la carcasa -- */
const IDIOMA = (() => {
  const l = ((app.getPreferredSystemLanguages && app.getPreferredSystemLanguages()[0]) || app.getLocale() || 'es').toLowerCase();
  return l.startsWith('ca') ? 'ca' : l.startsWith('es') ? 'es' : 'en';
})();
const TX = {
  sinSandbox: { es: 'DAWning va sin el aislamiento de Chromium', en: 'DAWning is running without Chromium’s sandbox', ca: 'DAWning va sense l’aïllament de Chromium' },
  sinSandboxD: { es: 'Este sistema no deja a las aplicaciones crear espacios de usuario (Ubuntu 24.04 lo cierra con AppArmor) y esta copia no lleva chrome-sandbox con setuid. Funciona igual, pero una página con un fallo tendría menos barreras. Para tenerlo: instala el paquete .deb de DAWning, que sí lo lleva.', en: 'This system does not let apps create user namespaces (Ubuntu 24.04 blocks them with AppArmor) and this copy has no setuid chrome-sandbox. Everything works, but a faulty page would face fewer barriers. To get it: install DAWning’s .deb package, which has it.', ca: 'Aquest sistema no deixa que les aplicacions creïn espais d’usuari (Ubuntu 24.04 ho tanca amb AppArmor) i aquesta còpia no porta chrome-sandbox amb setuid. Funciona igual, però una pàgina amb una errada tindria menys barreres. Per tenir-lo: instal·la el paquet .deb de DAWning, que sí que el porta.' },
  sinGuardar: { es: 'Hay cambios sin guardar', en: 'There are unsaved changes', ca: 'Hi ha canvis sense desar' },
  sinGuardarD: { es: 'Si cierras ahora, se pierden.', en: 'If you close now, they will be lost.', ca: 'Si tanques ara, es perden.' },
  cerrar: { es: 'Cerrar sin guardar', en: 'Close without saving', ca: 'Tancar sense desar' },
  cancelar: { es: 'Cancelar', en: 'Cancel', ca: 'Cancel·lar' },
  sinHtml: { es: 'No encuentro dawning.html', en: 'dawning.html not found', ca: 'No trobo dawning.html' },
  sinHtmlD: {
    es: 'Pon «DAWning (Mac).app» en la misma carpeta que dawning.html.',
    en: 'Put «DAWning (Mac).app» in the same folder as dawning.html.',
    ca: 'Posa «DAWning (Mac).app» a la mateixa carpeta que dawning.html.'
  },
  puerto: { es: 'El puerto {p} lo usa otro programa', en: 'Port {p} is used by another program', ca: 'El port {p} el fa servir un altre programa' },
  puertoD: {
    es: 'DAWning se abre como archivo: no podrás grabar ni elegir la interfaz, y los modelos de IA se bajarán en cada sesión. Cierra ese programa y vuelve a abrir DAWning.',
    en: 'DAWning opens as a file: you won\'t be able to record or choose the interface, and the AI models will download every session. Close that program and open DAWning again.',
    ca: 'DAWning s\'obre com a fitxer: no podràs gravar ni triar la interfície, i els models d\'IA es baixaran a cada sessió. Tanca aquest programa i torna a obrir DAWning.'
  },
  elegir: { es: 'Elige el aparato', en: 'Choose the device', ca: 'Tria l\'aparell' },
  vale: { es: 'Vale', en: 'OK', ca: 'D\'acord' },
  archivo: { es: 'Archivo', en: 'File', ca: 'Fitxer' },
  nuevo: { es: 'Proyecto nuevo…', en: 'New project…', ca: 'Projecte nou…' },
  abrir: { es: 'Abrir…', en: 'Open…', ca: 'Obrir…' },
  guardar: { es: 'Guardar', en: 'Save', ca: 'Desar' },
  guardarPaquete: { es: 'Guardar paquete .dawnpack…', en: 'Save .dawnpack package…', ca: 'Desar paquet .dawnpack…' },
  ver: { es: 'Ver', en: 'View', ca: 'Visualització' },
  ventana: { es: 'Ventana', en: 'Window', ca: 'Finestra' },
  ayuda: { es: 'Ayuda', en: 'Help', ca: 'Ajuda' },
  registro: { es: 'Abrir el registro', en: 'Open the log', ca: 'Obrir el registre' },
  carpeta: { es: 'Mostrar la carpeta de DAWning', en: 'Show the DAWning folder', ca: 'Mostrar la carpeta de DAWning' },
  recargar: { es: 'Recargar', en: 'Reload', ca: 'Recarregar' },
  herramientas: { es: 'Herramientas de desarrollo', en: 'Developer tools', ca: 'Eines de desenvolupament' },
  acerca: { es: 'Acerca de DAWning', en: 'About DAWning', ca: 'Quant a DAWning' }
};
const tx = (k, v) => (TX[k][IDIOMA] || TX[k].es).replace(/\{(\w+)\}/g, (m, n) => v && n in v ? v[n] : m);

/* ------------------------------------------------------------ el servidor --- */
function pedir(ruta, ms = 1000) {
  return new Promise(res => {
    const r = http.get({ host: '127.0.0.1', port: PUERTO, path: ruta, timeout: ms, headers: { Host: 'localhost:' + PUERTO } }, rs => {
      const t = []; rs.on('data', d => t.push(d)); rs.on('end', () => res({ codigo: rs.statusCode, cuerpo: Buffer.concat(t) }));
    });
    r.on('timeout', () => { r.destroy(); res(null); });
    r.on('error', () => res(null));
  });
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

/* El Python 3 con `http.server` de verdad, como el lanzador de DAWning.app: el
   /usr/bin/python3 de macOS sólo si están las herramientas de línea de órdenes
   (si no, es un señuelo que abre el instalador). */
function buscarPython() {
  const prueba = ['-c', 'import http.server; http.server.ThreadingHTTPServer'];
  const ok = p => { try { execFileSync(p, prueba, { stdio: 'ignore', timeout: 5000 }); return true; } catch (e) { return false; } };
  if (process.env.DAWNING_PYTHON) return process.env.DAWNING_PYTHON !== 'ninguno' && ok(process.env.DAWNING_PYTHON) ? process.env.DAWNING_PYTHON : null;
  for (const p of PLATAFORMA.pythons())
    if ((!path.isAbsolute(p) || fs.existsSync(p)) && ok(p)) return p;
  if (ES_MAC) {
    try { execFileSync('/usr/bin/xcode-select', ['-p'], { stdio: 'ignore' }); if (ok('/usr/bin/python3')) return '/usr/bin/python3'; } catch (e) { globalThis.calla?.(e) }
  } else if (ok('python3')) return 'python3';
  return null;
}

/* Sin Python: lo mismo que servidor.py sin `/__entradas` —los archivos sueltos
   de la carpeta, nada de subcarpetas ni de los que empiezan por punto, sólo
   para un Host de este ordenador—. Vive lo que vive la carcasa. */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8' };
/* La CSP de dawning.html, como la pone servidor.py (14-dic-2026): la huella de
   cada <script> en línea, calculada del mismo contenido que se manda. */
function scriptsEnLinea(html) {
  const low = html.toLowerCase(), l = [];
  let pos = 0;
  for (;;) {
    const a = low.indexOf('<script', pos), c = low.indexOf('<!--', pos);
    if (a < 0) return l;
    if (c >= 0 && c < a) { const e = low.indexOf('-->', c + 4); pos = e < 0 ? html.length : e + 3; continue; }
    if (!'> \t\n\r/'.includes(low[a + 7] || 'x')) { pos = a + 7; continue; }
    const b = html.indexOf('>', a), attrs = low.slice(a + 7, b), e = low.indexOf('</script', b + 1);
    if (e < 0) return l;
    const t = /\btype\s*=\s*["']?([^"'\s>]+)/.exec(attrs);
    if ((!t || ['text/javascript', 'application/javascript', 'module'].includes(t[1])) && !/\bsrc\s*=/.test(attrs)) l.push(html.slice(b + 1, e));
    pos = e + 8;
  }
}
function cspDe(datos) {
  const html = datos.toString('utf8').replace(/\r\n?/g, '\n');
  const hs = scriptsEnLinea(html).map(t => "'sha256-" + require('crypto').createHash('sha256').update(t, 'utf8').digest('base64') + "'");
  return "script-src " + hs.join(' ') + " 'unsafe-eval' 'wasm-unsafe-eval' blob:; object-src 'none'; base-uri 'none'";
}
function servidorNode(raiz) {
  const hosts = new Set(['localhost:' + PUERTO, '127.0.0.1:' + PUERTO, '[::1]:' + PUERTO]);
  const manejar = (q, r) => {
    const fin = (c, t) => { r.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' }); r.end(q.method === 'HEAD' ? '' : t); };
    if (!hosts.has(String(q.headers.host || '').toLowerCase())) return fin(403, 'Host no permitido\n');
    let ruta; try { ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch (e) { return fin(400, 'Ruta mala\n'); }
    if (ruta === '/__dawning') return fin(200, 'dawning\n' + VERSION_SERVIDOR + '\n' + process.pid + '\n' + raiz + '\n');
    if (ruta === '/') { r.writeHead(302, { Location: '/dawning.html', 'Content-Length': 0 }); return r.end(); }
    const partes = ruta.split('/').filter(Boolean);
    if (partes.length !== 1 || partes[0].startsWith('.') || partes[0].includes('\\')) return fin(404, 'No encontrado\n');
    const f = path.join(raiz, partes[0]);
    if (partes[0] === path.basename(HTML) && !process.env.DAWNING_SIN_CSP) {
      return fs.readFile(f, (e, b) => {
        if (e) return fin(404, 'No encontrado\n');
        r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-cache', 'Content-Security-Policy': cspDe(b) });
        r.end(q.method === 'HEAD' ? '' : b);
      });
    }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) return fin(404, 'No encontrado\n');
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
      if (q.method === 'HEAD') return r.end();
      fs.createReadStream(f).pipe(r);
    });
  };
  return new Promise(res => {
    const s = http.createServer(manejar);
    s.on('error', e => { log('servidor de Node:', e.message); res(false); });
    s.listen(PUERTO, '127.0.0.1', () => {
      const s6 = http.createServer(manejar); s6.on('error', () => { }); s6.listen(PUERTO, '::1');
      log('servidor de Node en', ORIGEN, raiz); res(true);
    });
  });
}

/* 0 servido · 2 el puerto lo tiene otro · 4 no arrancó. Las mismas reglas
   que el lanzador de DAWning.app: uno suyo de esta carpeta y versión se usa;
   uno suyo de otra se releva; otro programa que sirva este mismo dawning.html
   (un `python3 -m http.server` a mano) también vale. */
async function servir() {
  try { VERSION_SERVIDOR = (/^VERSION = '(\d+)'/m.exec(fs.readFileSync(SERVIDOR_PY(), 'utf8')) || [, '4'])[1]; } catch (e) { globalThis.calla?.(e) }
  const raiz = fs.realpathSync(path.dirname(HTML));
  const q = await pedir('/__dawning');
  if (q && q.codigo === 200 && q.cuerpo.toString().split('\n')[0] === 'dawning') {
    const [, ver, pid, carpeta] = q.cuerpo.toString().split('\n');
    const suyo = deQuien(pid);
    if (!suyo) { log('el puerto lo tiene un proceso que dice ser DAWning y no lo es (pid', pid + ')'); return 2; }
    if (carpeta === raiz && ver === VERSION_SERVIDOR) { log('se usa el servidor que ya había, pid', pid); return 0; }
    if (suyo === 'app') { log('el puerto lo tiene otra DAWning (Mac), de', carpeta); return 2; }
    log('se releva el servidor de', carpeta, 'versión', ver, 'pid', pid);
    try { process.kill(+pid); } catch (e) { globalThis.calla?.(e) }
    for (let i = 0; i < 20 && await pedir('/', 300); i++) await esperar(100);
  } else if (q) {
    /* Otro programa en el puerto: aunque hoy sirva este mismo dawning.html,
       mañana puede servir otra cosa con el origen que tiene los puentes al
       Mac. Se abre como archivo (14-dic-2026). */
    log('el puerto lo tiene otro programa');
    return 2;
  }
  const py = buscarPython();
  /* Dentro del .app viejo iba al lado; desde la carpeta (arranque.js), en
     _parches/app, el mismo que usa DAWning.app. */
  const srv = SERVIDOR_PY();
  if (py && fs.existsSync(srv)) {
    fs.mkdirSync(REGISTRO, { recursive: true });
    const sal = fs.openSync(path.join(REGISTRO, 'servidor.log'), 'a');
    /* Aparte y sin esperarlo: sigue vivo al cerrar DAWning, como el de
       DAWning.app (servidor.py se pone en su propia sesión). */
    const h = spawn(py, [srv, raiz, String(PUERTO)], { detached: true, stdio: ['ignore', sal, sal] });
    h.unref();
    /* La autónoma sirve desde dentro del .app: si sigue vivo al salir, no deja
       expulsar el .dmg ni tirar la app a la papelera. Se va con ella. */
    if (AUTONOMA) app.on('will-quit', () => { try { process.kill(h.pid); } catch (e) { globalThis.calla?.(e) } });
    for (let i = 0; i < 30; i++) {
      await esperar(100);
      const r = await pedir('/__dawning', 500);
      if (r && r.cuerpo.toString().startsWith('dawning')) { log('servidor.py arrancado con', py, 'pid', h.pid); return 0; }
    }
    log('servidor.py no ha arrancado (ver servidor.log)');
  } else log(py ? 'falta servidor.py' : 'sin Python 3: se sirve con Node, sin las entradas de Core Audio');
  return (await servidorNode(raiz)) ? 0 : 4;
}

/* --------------------------------------- abrir proyectos con doble clic ------ */
/* Las rutas que llegan antes de que la página esté lista esperan aquí. Cada una
   se da a la página como una dirección `dawning-archivo://f/<n>/<nombre>`, que
   sirve ese archivo y nada más. */
const pendientes = [];
const pendientesD = [];                    // los .dusking, para la ventana de DUSKing
const ARCHIVOS = new Map();
let nArch = 0, paginaLista = false, duskLista = false;
/* Aquí arriba, y no con las ventanas: fuera del Mac el archivo llega en los
   argumentos, y `abrirRuta` corre antes de que se lea lo de abajo. */
let ventana = null, dusking = null;
let PAGINA = null;                         // la dirección de dawning.html, ya servida
protocol.registerSchemesAsPrivileged([{ scheme: 'dawning-archivo', privileges: { supportFetchAPI: true, stream: true, corsEnabled: true } }]);
function esDisco(p) { return /\.dusking$/i.test(p || ''); }
function esProyecto(p) { return /\.(dawning|dawnpack)$/i.test(p || '') || esDisco(p); }
function abrirRuta(p) {
  if (!esProyecto(p)) return;
  log('abrir', p);
  try { app.addRecentDocument(p); } catch (e) { globalThis.calla?.(e) }
  if (esDisco(p)) { pendientesD.push(p); if (PAGINA) abrirDusking(); return entregarDisco(); }
  pendientes.push(p);
  if (PAGINA && !ventana) crearVentana(PAGINA);      // sólo estaba abierta la de DUSKing
  entregar();
}
function entregar() {
  if (!paginaLista || !ventana || ventana.isDestroyed()) return;
  while (pendientes.length) {
    const p = pendientes.shift();
    const n = ++nArch; ARCHIVOS.set(String(n), p);
    ventana.webContents.send('abrir-archivo', { nombre: path.basename(p), ruta: p, url: 'dawning-archivo://f/' + n + '/' + encodeURIComponent(path.basename(p)) });
  }
  if (ventana.isMinimized()) ventana.restore();
  ventana.focus();
}
/* Un disco (.dusking), a la ventana de DUSKing. Lleva además `mezclas`: de dónde
   leer los audios de al lado, los de su carpeta Mezclas y sólo ésos, por si la
   página no tiene permiso para esa carpeta. */
function entregarDisco() {
  if (!duskLista || !dusking || dusking.isDestroyed()) return;
  while (pendientesD.length) {
    const p = pendientesD.shift();
    const n = ++nArch; ARCHIVOS.set(String(n), p);
    dusking.webContents.send('abrir-archivo', { nombre: path.basename(p), ruta: p, url: 'dawning-archivo://f/' + n + '/' + encodeURIComponent(path.basename(p)),
      mezclas: 'dawning-archivo://m/' + n + '/' });
  }
  delante(dusking);
}
app.on('open-file', (e, p) => { e.preventDefault(); abrirRuta(p); });
process.argv.slice(1).forEach(a => { if (esProyecto(a) && fs.existsSync(a)) abrirRuta(path.resolve(a)); });

const UNICA = app.requestSingleInstanceLock();
if (!UNICA) app.quit();
app.on('second-instance', (e, argv) => {
  const l = argv.slice(1).filter(a => esProyecto(a) && fs.existsSync(a));
  l.forEach(a => abrirRuta(path.resolve(a)));
  if (l.length && l.every(esDisco)) return;                       // ya ha salido la de DUSKing
  if (ventana) delante(ventana); else if (PAGINA) crearVentana(PAGINA);
});

/* ------------------------------------------------------------ permisos ------ */
const esNuestro = u => { try { return new URL(u).origin === ORIGEN; } catch (e) { return false; } };
const PERMITIDOS = new Set(['media', 'midi', 'midiSysex', 'fileSystem', 'clipboard-read', 'clipboard-sanitized-write', 'notifications',
  'fullscreen', 'pointerLock', 'keyboardLock', 'window-management', 'speaker-selection', 'hid', 'serial', 'usb', 'idle-detection']);

async function micro() {
  if (!ES_MAC) return true;
  const st = systemPreferences.getMediaAccessStatus('microphone');
  if (st === 'granted') return true;
  if (st === 'not-determined') return systemPreferences.askForMediaAccess('microphone');
  return false;
}
async function elegirAparato(lista, nombre, id) {
  if (!lista.length) return '';
  if (lista.length === 1) return lista[0][id];
  const r = await dialog.showMessageBox(ventana, { type: 'question', message: tx('elegir'),
    buttons: lista.map(nombre).slice(0, 12).concat(tx('cancelar')), cancelId: Math.min(lista.length, 12) });
  return r.response < Math.min(lista.length, 12) ? lista[r.response][id] : '';
}
function permisos(ses) {
  ses.setPermissionRequestHandler(async (wc, permiso, cb, d) => {
    const url = (d && (d.requestingUrl || d.securityOrigin)) || (wc && wc.getURL()) || '';
    if (!esNuestro(url) || !PERMITIDOS.has(permiso)) { log('permiso denegado', permiso, url); return cb(false); }
    if (permiso === 'fileSystem' && d && typeof d.filePath === 'string' && d.filePath)
      CARPETA_PEDIDA = d.isDirectory === false ? path.dirname(d.filePath) : d.filePath;
    if (permiso === 'media' && d && d.mediaTypes && d.mediaTypes.includes('audio')) return cb(await micro());
    cb(true);
  });
  ses.setPermissionCheckHandler((wc, permiso, origen) => esNuestro(origen) && PERMITIDOS.has(permiso));
  ses.setDevicePermissionHandler(d => esNuestro(d.origin));
  ses.on('select-hid-device', (e, d, cb) => { e.preventDefault(); elegirAparato(d.deviceList, x => x.name || x.productId, 'deviceId').then(cb); });
  ses.on('select-usb-device', (e, d, cb) => { e.preventDefault(); elegirAparato(d.deviceList, x => x.productName || x.productId, 'deviceId').then(cb); });
  ses.on('select-serial-port', (e, l, wc, cb) => { e.preventDefault(); elegirAparato(l, x => x.displayName || x.portName, 'portId').then(cb); });
  ses.on('will-download', (e, item) => log('descarga', item.getFilename()));
}

/* ------------------------------------------------------------- ventanas ----- */
/* Dos programas y una sola página (23-dic-2026): DAWning (`ventana`) y DUSKing
   (`dusking`), que es el mismo dawning.html abierto con `?dusking`. Cada uno
   recuerda dónde estaba su ventana. */
const ESTADO = path.join(app.getPath('userData'), 'ventana.json');
const ESTADO_D = path.join(app.getPath('userData'), 'ventana-dusking.json');
function leerEstado(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }
function guardarEstado(w, f) {
  if (!w || w.isDestroyed()) return;
  try { fs.writeFileSync(f, JSON.stringify(Object.assign(w.getNormalBounds(), { max: w.isMaximized(), pantalla: w.isFullScreen() }))); } catch (e) { globalThis.calla?.(e) }
}
function delante(w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); }

/* Lo de cualquier ventana de la página (la principal y las que abre, como el
   Lanzador suelto): lo de fuera, al navegador del sistema; cerrar con cambios,
   preguntando. */
function vigilar(wc) {
  wc.setWindowOpenHandler(({ url }) => {
    if (!url || url === 'about:blank' || esNuestro(url))
      return { action: 'allow', overrideBrowserWindowOptions: { backgroundColor: '#14161a', webPreferences: { backgroundThrottling: false } } };
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('did-create-window', w => vigilar(w.webContents));
  wc.on('will-navigate', (e, url) => {
    if (esNuestro(url) || esFicheroPagina(url)) return;   // sólo el dawning.html de verdad (ver deLaPagina)
    e.preventDefault();
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
  });
  wc.on('will-prevent-unload', e => {
    const w = BrowserWindow.fromWebContents(wc);
    const r = dialog.showMessageBoxSync(w, { type: 'warning', message: tx('sinGuardar'), detail: tx('sinGuardarD'),
      buttons: [tx('cancelar'), tx('cerrar')], defaultId: 0, cancelId: 0 });
    if (r === 1) e.preventDefault();       // preventDefault aquí = no hacer caso al beforeunload: se cierra
  });
  wc.on('render-process-gone', (e, d) => log('la página se ha caído', d));
  wc.on('console-message', (e, ...a) => {
    const nivel = e.level !== undefined ? e.level : a[0];
    if (nivel === 'error' || nivel === 3) log('consola:', e.message !== undefined ? e.message : a[1], (e.sourceId || a[3] || '') + ':' + (e.lineNumber || a[2] || ''));
  });
}

const PREFERENCIAS = () => ({
  preload: path.join(__dirname, 'preload.js'),
  contextIsolation: true, nodeIntegration: false, sandbox: true,
  /* Qué paquete es (Linux, fase 6): la marca `paquete` que deja
     _mac/linux/empaquetar.sh (appimage o deb), o «carpeta». La página lo
     lee (dawningNativo.paquete) para bajar lo suyo al avisar de una
     versión nueva. */
  additionalArguments: ['--dawning-paquete=' + PAQUETE],
  /* Que la página no se frene con la ventana detrás de otra: el
     planificador de DAWning va con temporizadores. */
  backgroundThrottling: false,
  spellcheck: false
});
function nuevaVentana(url, estado, titulo, icono) {
  const st = leerEstado(estado);
  const w = new BrowserWindow(Object.assign({
    width: (st && st.width) || 1600, height: (st && st.height) || 1000,
    x: st && st.x, y: st && st.y, minWidth: 900, minHeight: 560,
    title: titulo, backgroundColor: '#14161a', show: false,
    webPreferences: PREFERENCIAS()
  }, icono && !ES_MAC && fs.existsSync(icono) ? { icon: icono } : {}));
  if (st && st.max) w.maximize();
  if (st && st.pantalla) w.setFullScreen(true);
  vigilar(w.webContents);
  w.once('ready-to-show', () => w.show());
  ['resize', 'move'].forEach(ev => w.on(ev, () => { clearTimeout(w._g); w._g = setTimeout(() => guardarEstado(w, estado), 500); }));
  w.on('close', () => guardarEstado(w, estado));
  w.loadURL(url);
  return w;
}
function crearVentana(url) {
  ventana = nuevaVentana(url, ESTADO, 'DAWning');
  ventana.on('closed', () => { ventana = null; paginaLista = false; });
  ventana.webContents.on('did-navigate', () => { paginaLista = false; });
}
/* Ventana ▸ DUSKing (el de la página y el de la barra de macOS), y un .dusking
   abierto con doble clic. Una sola: si ya está, sale delante. */
function abrirDusking() {
  if (dusking && !dusking.isDestroyed()) return delante(dusking);
  if (!PAGINA) return;
  dusking = nuevaVentana(PAGINA + '?dusking', ESTADO_D, 'DUSKing', path.join(__dirname, 'dusking.png'));
  dusking.on('closed', () => { dusking = null; duskLista = false; });
  dusking.webContents.on('did-navigate', () => { duskLista = false; });
}
function abrirDawning() {
  if (ventana && !ventana.isDestroyed()) return delante(ventana);
  if (PAGINA) crearVentana(PAGINA);
}
ipcMain.on('programa-abrir', (e, cual) => { if (cual === 'dusking') abrirDusking(); else if (cual === 'dawning') abrirDawning(); });

/* EL TALLER (24-dic-2026): la misma página, en una ventana que no se enseña, para
   mezclar un proyecto de DAWning sin abrirlo (`dawningNativo.taller`). Es de
   quien la pide: se cierra con él, o cuando acaba. Un proceso aparte, y su
   motor de exportar también se va con ella. */
const TALLERES = new Map();                // ficha → su ventana
function cerrarTaller(f) { const w = TALLERES.get(f); TALLERES.delete(f); if (w && !w.isDestroyed()) w.destroy(); }
ipcMain.on('taller-abrir', (e, f) => {
  if (!PAGINA || !/^[\w-]{6,40}$/.test(f) || TALLERES.size > 3) return;
  const w = new BrowserWindow({ width: 900, height: 600, show: false, skipTaskbar: true, title: 'DUSKing', webPreferences: PREFERENCIAS() });
  TALLERES.set(f, w);
  vigilar(w.webContents);
  w.on('closed', () => { if (TALLERES.get(f) === w) TALLERES.delete(f); });
  e.sender.once('destroyed', () => cerrarTaller(f));
  e.sender.once('did-navigate', () => cerrarTaller(f));
  w.loadURL(PAGINA + '?taller=' + f);
});
ipcMain.on('taller-cerrar', (e, f) => cerrarTaller(f));

ipcMain.on('pagina-lista', e => {
  if (dusking && e.sender === dusking.webContents) { duskLista = true; entregarDisco(); return; }
  if (!ventana || e.sender !== ventana.webContents) return;
  if (!paginaLista) log('página lista:', e.sender.getURL());
  paginaLista = true; entregar();
});
/* Lo que la página no atiende en un campo de texto: copiar, pegar… (ver
   preload.js). Sólo esta lista. */
const EDITAR = new Set(['copy', 'cut', 'paste', 'selectAll', 'undo', 'redo']);
ipcMain.on('editar', (e, que) => { if (EDITAR.has(que)) e.sender[que](); });

/* ------------------------------------------------- el motor nativo (fase 3) - */
/* La página lo pide (`dawningNativo.abrirMotor`) al elegir el motor nativo.
   Va en su propio proceso (si cae, la página sigue) y habla con ella por un
   MessagePort directo, sin pasar por aquí. Uno por VENTANA (23-dic-2026: DAWning
   y DUSKing abiertos a la vez tienen cada uno el suyo; en Core Audio el buffer
   es de cada proceso y el aparato lo comparten): el de antes de esa ventana se
   cierra (deja el aparato como estaba) antes de abrir otro, y con la ventana. Salvo los que se piden
   APARTE ({ aparte: true }, 3-dic-2026): los de exportar, sin aparato, no
   cierran al que suena (antes lo cerraban y, al acabar, DAWning no sonaba);
   se cierran solos al acabar, o al salir. */
const MOTORES = new Map();                 // id del webContents → su motor
const APARTE = new Set();
const DIR_MOTOR = [path.join(__dirname, 'motor'), path.join(__dirname, '..', 'motor')].find(d => fs.existsSync(path.join(d, 'motor.js'))) || path.join(__dirname, 'motor');
function cerrarMotor(id) {
  const m = MOTORES.get(id); MOTORES.delete(id);
  if (!m) return Promise.resolve();
  return new Promise(r => {
    const t = setTimeout(() => { try { m.kill(); } catch (e) { globalThis.calla?.(e) } r(); }, 2500);
    m.once('exit', () => { clearTimeout(t); r(); });
    try { m.postMessage({ cerrar: 1 }); } catch (e) { clearTimeout(t); r(); }
  });
}
ipcMain.on('motor-abrir', async (e, o) => {
  const wc = e.sender, id = wc.id, aparte = !!(o && o.aparte);
  if (!aparte) await cerrarMotor(id);
  if (wc.isDestroyed()) return;
  const addon = process.env.DAWNING_ADDON || path.join(DIR_MOTOR, 'motor1.node');
  const m = utilityProcess.fork(path.join(DIR_MOTOR, 'motor.js'), [], {
    serviceName: 'DAWning · motor', stdio: 'pipe', env: Object.assign({}, process.env, { DAWNING_ADDON: addon, DAWNING_GRABACIONES: GRABACIONES })
  });
  if (aparte) APARTE.add(m);
  else {
    MOTORES.set(id, m);
    if (!wc._cierraMotor) { wc._cierraMotor = true; wc.once('destroyed', () => { cerrarMotor(id); }); }
  }
  m.on('message', x => { if (x && x.log) log(x.log); });
  if (m.stdout) m.stdout.on('data', d => log('motor:', String(d).trim()));
  if (m.stderr) m.stderr.on('data', d => log('motor (error):', String(d).trim()));
  m.on('exit', c => { log('motor' + (aparte ? ' aparte' : '') + ': ha salido (' + c + ')');
    if (MOTORES.get(id) === m) {
      MOTORES.delete(id);
      /* (26-dic-2026) Se ha muerto solo: la página no se enteraba y seguía
         muda. `c` 0 es que lo ha cerrado ella. */
      if (c !== 0 && !wc.isDestroyed()) try { wc.send('motor-caido', { c }); } catch (x) { globalThis.calla?.(x) }
    }
    APARTE.delete(m); });
  const { port1, port2 } = new MessageChannelMain();
  m.postMessage({ puerto: 1 }, [port2]);
  wc.postMessage('motor-puerto', { aparte }, [port1]);
  log('motor' + (aparte ? ' aparte' : '') + ': arrancado para', wc.getURL());
});
/* (20-dic-2026) AL SALIR, EL MOTOR SE CIERRA COMO AL CAMBIAR DE APARATO, y
   así deja en mac.log lo de cada hilo (lo ocupado, los bloques de plugin
   perdidos) y «motor: cerrado · N bloques, N tarde». Antes se mataba en
   before-quit y no quedaba nada. Se hace en will-quit, con las ventanas ya
   cerradas (si el aviso de «sin guardar» cancela la salida, el motor sigue),
   y con un plazo: cerrarMotor lo mata a los 2,5 s. Los de exportar, como
   antes, se matan al empezar a salir. */
let motorSaliendo = false;
app.on('before-quit', () => { for (const m of APARTE) try { m.kill(); } catch (e) { globalThis.calla?.(e) } });
app.on('will-quit', e => {
  if (motorSaliendo || !MOTORES.size) return;
  motorSaliendo = true; e.preventDefault();
  Promise.all([...MOTORES.keys()].map(cerrarMotor)).then(() => app.quit(), () => app.quit());
});

/* ---------------------------------- el medidor de la barra (6-dic-2026) ---- */
/* Lo que la página no puede ver desde dentro: la CPU y la memoria de DAWning
   entero —este proceso y todos sus descendientes: la página, la GPU, el
   motor y los ayudantes de plugins, que cuelgan del motor— y lo que leen los
   discos. Una llamada de `ps` y otra de `ioreg` (unos 30 y 15 ms, medido en
   el Mac), sólo cuando la página lo pide (cada segundo, con el medidor a la
   vista). La CPU sale del tiempo de CPU acumulado de cada proceso entre dos
   lecturas, no del %CPU de ps, que en macOS es una media que decae y va
   decenas de segundos por detrás. La memoria es la residente (RSS): cuenta
   dos veces lo compartido entre procesos de Electron, así que queda algo por
   encima de lo que dice el Monitor de Actividad. El disco, de las
   estadísticas de IOBlockStorageDriver del disco donde está el proyecto
   (ver `discoDe`): los bytes leídos y el tiempo leyendo; fs_usage, que separaría lo de DAWning, pide ser
   root. */
let SIS = null;
/* (6-dic-2026, Lord Labsubs: «que solo cuente el disco donde está ubicado el
   proyecto») El disco FÍSICO de una ruta: `df` da el volumen (disk3s5) y
   `diskutil info` su almacén físico si es APFS (disk0s2; puede haber varios,
   un Fusion), y de ahí el disco entero (disk0), que es el nombre BSD del
   IOMedia que cuelga de cada IOBlockStorageDriver. Se recuerda por ruta un
   minuto (diskutil tarda unos 20 ms). Sin ruta —proyecto sin guardar—, la
   carpeta de DAWning, que es donde caen las grabaciones y los temporales. */
const DISCO_DE = new Map();     // ruta → { t, bsd: Set, nombre }
async function discoDe(ruta) {
  let r = ruta && fs.existsSync(ruta) ? ruta : (RAIZ && fs.existsSync(RAIZ) ? RAIZ : os.homedir());
  const c = DISCO_DE.get(r);
  if (c && Date.now() - c.t < 60000) return c;
  const df = await shSis('/bin/df', ['-P', r]);
  const dev = (/\/dev\/(disk\d+(?:s\d+)*)/.exec(df) || [])[1];
  const x = { t: Date.now(), bsd: new Set(), nombre: '', ruta: r };
  if (dev) {
    const info = await shSis('/usr/sbin/diskutil', ['info', dev]);
    const fis = /APFS Physical Stores?:\s*(.+)/.exec(info);
    for (const d of (fis ? fis[1] : dev).split(/[,\s]+/)) { const w = (/^(disk\d+)/.exec(d) || [])[1]; if (w) x.bsd.add(w); }
    x.nombre = ((/Volume Name:\s*(.+)/.exec(info) || [])[1] || '').trim();
    /* El volumen de datos del disco de arranque se llama «Data»: se enseña
       con el nombre del de arranque, que es como lo ve el Finder. */
    if (!/ \/Volumes\//.test(df)) x.nombre = ((/Volume Name:\s*(.+)/.exec(await shSis('/usr/sbin/diskutil', ['info', '/'])) || [])[1] || x.nombre).trim();
  }
  DISCO_DE.set(r, x);
  return x;
}
const shSis = (cmd, args) => new Promise(r => require('child_process').execFile(cmd, args, { timeout: 3000, maxBuffer: 8 << 20 }, (e, o) => r(e ? '' : String(o))));
/* El TIME de ps: [[dd-]hh:]mm:ss.cc, en segundos. */
function segundosPs(x) {
  let d = 0; const i = x.indexOf('-');
  if (i > 0) { d = +x.slice(0, i); x = x.slice(i + 1); }
  return x.split(':').reduce((a, v) => a * 60 + (+v || 0), 0) + d * 86400;
}
/* (8-dic-2026) La carga de cada núcleo, para el panel del medidor: los
   ticks ACUMULADOS de cada uno (os.cpus(), que es host_processor_info: 26 µs,
   medido) y, una vez, su tipo, del árbol de dispositivos: cada `cpuN` lleva
   `cluster-type` E o P, `logical-cpu-id` y `logical-cluster-id` (medido en
   el M4 Pro: 0–3 E, 4–7 y 8–11 P en dos clústeres). Si no sale, de sysctl
   hw.perflevel1 (los de eficiencia, primero); en un Intel, sin tipo. */
let NUC_TIPO = null;
async function nucleosTipo() {
  if (NUC_TIPO) return NUC_TIPO;
  const cs = os.cpus(), n = cs.length, tipo = new Array(n).fill(''), grupo = new Array(n).fill(0);
  let vistos = 0;
  for (const b of (await shSis('/usr/sbin/ioreg', ['-r', '-c', 'IOPlatformDevice', '-k', 'cluster-type', '-d', '1', '-w', '0'])).split('+-o ').slice(1)) {
    const t = /"cluster-type" = <"([A-Z])">/.exec(b), id = /"logical-cpu-id" = (\d+)/.exec(b), g = /"logical-cluster-id" = (\d+)/.exec(b);
    if (t && id && +id[1] < n && !tipo[+id[1]]) { tipo[+id[1]] = t[1]; grupo[+id[1]] = g ? +g[1] : 0; vistos++; }
  }
  if (vistos !== n) {
    const e = +(await shSis('/usr/sbin/sysctl', ['-n', 'hw.perflevel1.logicalcpu'])).trim() || 0;
    const ef = e > 0 && e < n && /Efficiency/i.test(await shSis('/usr/sbin/sysctl', ['-n', 'hw.perflevel1.name']));
    for (let i = 0; i < n; i++) { tipo[i] = ef ? (i < e ? 'E' : 'P') : ''; grupo[i] = ef && i < e ? 0 : 1; }
  }
  return (NUC_TIPO = { modelo: ((cs[0] || {}).model || '').trim(), tipo: tipo.join(''), grupo });
}
/* (13-dic-2026) LOS PANELES DE EXPORTAR, A MEDIA ALTURA. El panel de Guardar
   de macOS sale como hoja pegada al borde de arriba de la ventana; en una
   pantalla grande queda lejos de todo. Mientras la página lo pide (Exportar,
   alrededor de su panel), la hoja cuelga más abajo, para que quede más o
   menos centrada (unos 460 px de alto: el panel desplegado). */
ipcMain.handle('hojas-centro', (e, on) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w || typeof w.setSheetOffset !== 'function') return false;
  try { w.setSheetOffset(on ? Math.max(0, Math.round((w.getContentBounds().height - 460) / 2)) : 0); } catch (x) { return false; }
  return true;
});
ipcMain.handle('sistema', async (e, ruta) => {
  const [ps, io, dsc, nuc] = await Promise.all([shSis('/bin/ps', ['-A', '-o', 'pid=,ppid=,rss=,time=,comm=']), shSis('/usr/sbin/ioreg', ['-c', 'IOBlockStorageDriver', '-r', '-w', '0', '-d', '2', '-l']), discoDe(typeof ruta === 'string' ? ruta : ''), nucleosTipo()]);
  const t = Date.now(), hijos = new Map(), fila = new Map();
  for (const l of ps.split('\n')) {
    const c = l.trim().split(/\s+/); if (c.length < 4) continue;
    const pid = +c[0], ppid = +c[1];
    /* el ps y el ioreg de esta misma lectura no son DAWning */
    if (ppid === process.pid && /\/(ps|ioreg)$/.test(c.slice(4).join(' '))) continue;
    fila.set(pid, { rss: +c[2] * 1024, cpu: segundosPs(c[3]), pl: /dawning-plugin/.test(c.slice(4).join(' ')) });
    if (!hijos.has(ppid)) hijos.set(ppid, []);
    hijos.get(ppid).push(pid);
  }
  let ram = 0, cpu = 0, cpuPl = 0, procesos = 0;      // (20-dic-2026) cpuPl: la de los ayudantes de plugins, aparte (el medidor la dice)
  const pila = [process.pid], vistos = new Set();
  while (pila.length) {
    const p = pila.pop(); if (vistos.has(p)) continue; vistos.add(p);
    const f = fila.get(p); if (f) { ram += f.rss; cpu += f.cpu; procesos++; if (f.pl) cpuPl += f.cpu; }
    for (const h of hijos.get(p) || []) pila.push(h);
  }
  /* Cada disco físico: sus estadísticas (la línea "Statistics" del driver)
     y su nombre BSD (el del IOMedia que cuelga de él, más abajo). Cuentan
     sólo los del proyecto (`dsc.bsd`); si ninguno casa, todos. Lo leído se
     suma; lo ocupado es el del más ocupado (un Fusion tiene dos). */
  const discos = {}; let pend = null;
  for (const l of io.split('\n')) {
    if (l.includes('"Statistics"')) {
      const b = /"Bytes \(Read\)"=(\d+)/.exec(l), t = /"Total Time \(Read\)"=(\d+)/.exec(l);
      pend = { b: b ? +b[1] : 0, t: t ? +t[1] : 0 }; continue;
    }
    const n = /"BSD Name" = "(disk\d+)"/.exec(l);
    if (n && pend) { discos[n[1]] = pend; pend = null; }
  }
  const todos = ![...dsc.bsd].some(d => discos[d]);
  const mios = Object.keys(discos).filter(d => todos || dsc.bsd.has(d));
  const r = { procesos, ram, ramTotal: os.totalmem(), nucleos: os.cpus().length, discoNombre: dsc.nombre, discoTodos: todos };
  const cs = os.cpus().map(c => c.times);
  r.nucleosCpu = { ...nuc, ocupado: cs.map(q => q.user + q.nice + q.sys + q.irq), total: cs.map(q => q.user + q.nice + q.sys + q.irq + q.idle) };
  if (SIS && t - SIS.t > 200) {
    const dt = (t - SIS.t) / 1000;
    r.cpu = Math.max(0, (cpu - SIS.cpu) / dt * 100);                 // % de UN núcleo: 2 núcleos llenos son 200
    r.cpuPlugins = Math.max(0, (cpuPl - (SIS.cpuPl || 0)) / dt * 100); // lo mismo, sólo los plugins
    if (io) { r.disco = 0; r.discoOcupado = 0;                         // bytes/s y % del tiempo leyendo (con varias lecturas a la vez puede pasar de 100)
      for (const d of mios) { const a = SIS.discos[d], b = discos[d]; if (!a) continue;
        r.disco += Math.max(0, (b.b - a.b) / dt); r.discoOcupado = Math.max(r.discoOcupado, (b.t - a.t) / 1e9 / dt * 100); } }
  }
  SIS = { t, cpu, cpuPl, discos };
  return r;
});

/* ---------------------------------- las tomas del grabador nativo (6g) ---- */
/* Sólo un nombre de archivo .wav de la carpeta: ni rutas ni ocultos. */
function grabRuta(nombre) {
  const n = String(nombre || '');
  if (!/^[^/\\\0]+\.wav$/i.test(n) || n.startsWith('.')) return null;
  return path.join(GRABACIONES, n);
}
/* Una toma a la página, entera o el trozo que pida (Range): los clips del
   disco leen por trozos. Desde el origen de la página (y sus Workers). */
function grabServir(q, nombre) {
  const cors = { 'Access-Control-Allow-Origin': ORIGEN, 'Access-Control-Allow-Headers': 'Range', 'Access-Control-Allow-Methods': 'GET, HEAD',
    'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges' };
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const p = grabRuta(nombre);
  let st = null;
  try { st = p && fs.statSync(p); } catch (e) { st = null; }
  if (!st || !st.isFile()) return new Response('No encontrado', { status: 404, headers: cors });
  const tam = st.size;
  let a = 0, b = tam - 1;
  const r = /^bytes=(\d*)-(\d*)$/.exec((q.headers.get('range') || '').trim());
  if (r && (r[1] !== '' || r[2] !== '')) {
    if (r[1] === '') a = Math.max(0, tam - +r[2]);
    else { a = +r[1]; if (r[2] !== '') b = Math.min(tam - 1, +r[2]); }
    if (a > b || a >= tam) return new Response(null, { status: 416, headers: Object.assign({ 'Content-Range': 'bytes */' + tam }, cors) });
  }
  const parcial = !!r, h = Object.assign({ 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Length': String(b - a + 1), 'Cache-Control': 'no-store' }, cors);
  if (parcial) h['Content-Range'] = 'bytes ' + a + '-' + b + '/' + tam;
  const estado = parcial ? 206 : 200;
  if (q.method === 'HEAD' || tam === 0) return new Response(null, { status: estado, headers: h });
  /* Lo pequeño (las páginas del lector, la cabecera), de una vez; lo grande, en flujo. */
  if (b - a + 1 <= 16 << 20) {
    const u = Buffer.alloc(b - a + 1);
    const fd = fs.openSync(p, 'r');
    try { let o = 0; while (o < u.length) { const k = fs.readSync(fd, u, o, u.length - o, a + o); if (!k) break; o += k; } } finally { fs.closeSync(fd); }
    return new Response(u, { status: estado, headers: h });
  }
  return new Response(Readable.toWeb(fs.createReadStream(p, { start: a, end: b })), { status: estado, headers: h });
}
const grabInfo = n => { const p = grabRuta(n); try { const st = p && fs.statSync(p); return st && st.isFile() ? { nombre: path.basename(p), size: st.size, t: Math.round(st.mtimeMs) } : null; } catch (e) { return null; } };
ipcMain.handle('grab-info', (e, n) => grabInfo(n));
ipcMain.handle('grab-lista', () => { try { return fs.readdirSync(GRABACIONES).map(grabInfo).filter(Boolean); } catch (e) { return []; } });
/* Borrar las que ya están guardadas en un proyecto; las que no son de nadie,
   si las pide quien las ve en el aviso, a la papelera. */
ipcMain.on('grab-borrar', async (e, l, papelera) => {
  for (const n of [].concat(l || [])) {
    const p = grabRuta(n); if (!p) continue;
    try {
      if (papelera) await shell.trashItem(p); else fs.unlinkSync(p);
      log('grabaciones: ' + (papelera ? 'a la papelera' : 'borrada') + ' «' + path.basename(p) + '»');
    } catch (x) { if (x.code !== 'ENOENT') log('grabaciones: no se pudo borrar «' + path.basename(p) + '»: ' + (x.message || x)); }
  }
});
ipcMain.on('grab-abrir', () => { try { fs.mkdirSync(GRABACIONES, { recursive: true }); } catch (x) { globalThis.calla?.(x) } shell.openPath(GRABACIONES); });

/* ------------------------------------ la carpeta de DAWning (6-dic-2026) -- */
/* La página ha creado (o vuelto a abrir) su carpeta y ha dejado dentro
   `.dawning-carpeta` con una ficha. Se busca: en lo último que pidió permiso,
   en lo apuntado y en los sitios de costumbre. Encontrada, se apunta. */
ipcMain.handle('carpeta-fijar', (e, ficha, nombre) => {
  const f = String(ficha || ''), n = path.basename(String(nombre || 'DAWning')) || 'DAWning';
  if (!/^[a-z0-9]{8,64}$/.test(f)) return { raiz: null, grabaciones: GRABACIONES };
  const cand = [];
  if (CARPETA_PEDIDA) cand.push(CARPETA_PEDIDA, path.join(CARPETA_PEDIDA, n));
  cand.push(RAIZ, CARPETA_DEF);
  for (const s of ['Music', 'Documents', 'Desktop', '']) cand.push(path.join(os.homedir(), s, n));
  const es = c => { try { return fs.readFileSync(path.join(c, '.dawning-carpeta'), 'utf8').trim() === f; } catch (x) { return false; } };
  const r = cand.find(es);
  if (!r) { log('carpeta de DAWning: no la encuentro (' + n + ')'); return { raiz: null, grabaciones: GRABACIONES }; }
  if (r !== RAIZ) {
    RAIZ = r;
    try { fs.writeFileSync(CARPETA_CONF, JSON.stringify({ raiz: r })); } catch (x) { log('carpeta de DAWning: no se pudo apuntar: ' + (x.message || x)); }
    log('carpeta de DAWning: ' + r);
  }
  return { raiz: r, grabaciones: GRABACIONES, proxima: process.env.DAWNING_GRABACIONES || path.join(r, 'Grabaciones') };
});
ipcMain.handle('carpeta-info', () => ({ raiz: RAIZ, grabaciones: GRABACIONES }));
ipcMain.on('carpeta-abrir', () => { try { fs.mkdirSync(RAIZ, { recursive: true }); } catch (x) { globalThis.calla?.(x) } shell.openPath(RAIZ); });

/* ------------------------------------------ la interfaz de Pd (2-dic-2026) - */
/* EDITAR en un PdFX, PdSynth o PdDrums: su parche en la interfaz de Pd de
   escritorio, enganchada al Pd que suena (ver pdgui.js). La página la pide
   (`dawningNativo.pdGui.abrir(id, título)`) y los bytes van y vienen: de
   pd-gui a la página ('pdgui', { id, t: 'datos', b }) y de la página a pd-gui
   ('pdgui-datos'). Si el dispositivo se rehace (otro Pd), la página pide el
   saludo para el nuevo ('pdgui-reenganchar'). Una por dispositivo; al
   recargar la página o salir de DAWning se cierran todas. */
const pdgui = require('./pdgui');
const PDGUI = new Map();
function cerrarPdGui(wc, motivo, ya) { for (const s of [...PDGUI.values()]) if (!wc || s.wc === wc) s.acabar(motivo, ya); }
ipcMain.handle('pdgui-abrir', async (e, id, titulo) => {
  id = String(id);
  const wc = e.sender, ya = PDGUI.get(id);
  if (ya) { ya.alFrente(); return { ok: 1, ya: 1 }; }
  const exe = pdgui.buscarPd();
  if (!exe) return { error: 'sin-pd' };
  const s = new pdgui.Sesion(id, { pd: exe, titulo });
  s.wc = wc;
  PDGUI.set(id, s);
  if (!wc._pdgui) {
    wc._pdgui = 1;
    wc.on('did-navigate', () => cerrarPdGui(wc, 'recarga'));
    wc.on('render-process-gone', () => cerrarPdGui(wc, 'la página se ha caído'));
    wc.once('destroyed', () => cerrarPdGui(wc, 'ventana cerrada'));
  }
  s.on('log', l => log(l));
  s.on('aPd', b => { if (!wc.isDestroyed()) wc.send('pdgui', { id, t: 'datos', b }); });
  s.on('saludo', b => { if (!wc.isDestroyed()) wc.send('pdgui', { id, t: 'saludo', b }); });
  s.on('cerrada', m => { if (PDGUI.get(id) === s) PDGUI.delete(id); if (!wc.isDestroyed()) wc.send('pdgui', { id, t: 'cerrada', m }); });
  try { await s.abrir(); }
  catch (err) { s.acabar('error'); return { error: String(err && err.message || err) }; }
  log('pd-gui', id, '·', exe);
  return { ok: 1, pd: exe };
});
ipcMain.on('pdgui-datos', (e, id, b) => { const s = PDGUI.get(String(id)); if (s && b) s.dePd(Buffer.from(b)); });
ipcMain.handle('pdgui-reenganchar', (e, id) => { const s = PDGUI.get(String(id)); return s ? s.reenganchar() : null; });
ipcMain.on('pdgui-cerrar', (e, id) => { const s = PDGUI.get(String(id)); if (s) s.acabar('DAWning'); });
app.on('before-quit', () => cerrarPdGui(null, 'salir', true));

/* ---------------------------------------------------------------- menú ------ */
function menu() {
  const t = [];
  const orden = que => (m, w) => { if (w && !w.isDestroyed()) w.webContents.send('menu', que); };
  /* EL MENÚ DE LA APLICACIÓN (17-dic-2026): el de macOS de siempre, con
     «Acerca de DAWning» arriba. No es el panel de Electron (role 'about'):
     abre la ventana de la página (acerca.js), que sabe el commit, el motor
     que suena y lo que dice Vigía. Sin ventana delante, la primera. */
  if (ES_MAC) t.push({
    label: app.name, submenu: [
      { label: tx('acerca'), click: (m, w) => { w = w || BrowserWindow.getAllWindows().find(x => ![...TALLERES.values()].includes(x)); if (w) { w.show(); orden('acerca')(m, w); } } },
      { type: 'separator' }, { role: 'services' },
      { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' },
      { type: 'separator' }, { role: 'quit' }
    ]
  });
  /* ARCHIVO (12-dic-2026): lo de siempre en un Mac, con sus teclas a la
     vista. Las teclas NO se registran (registerAccelerator: false): siguen
     llegando a la página, a su tabla ATAJOS, que es la que sabe si hay un
     diálogo abierto o un campo con el foco; registradas aquí se harían dos
     veces o se saltarían esas guardas. El clic manda la orden a la página
     (preload.js, alMenu). */
  t.push({
    label: tx('archivo'), submenu: [
      { label: tx('nuevo'), accelerator: 'CmdOrCtrl+N', registerAccelerator: false, click: orden('nuevo') },
      { label: tx('abrir'), accelerator: 'CmdOrCtrl+O', registerAccelerator: false, click: orden('abrir') },
      { type: 'separator' },
      { label: tx('guardar'), accelerator: 'CmdOrCtrl+S', registerAccelerator: false, click: orden('guardar') },
      { label: tx('guardarPaquete'), accelerator: 'Shift+CmdOrCtrl+S', registerAccelerator: false, click: orden('paquete') }
    ]
  });
  t.push({
    label: tx('ver'), submenu: [
      { label: tx('recargar'), accelerator: 'CmdOrCtrl+Shift+R', click: (m, w) => w && w.webContents.reload() },
      { label: tx('herramientas'), accelerator: 'Alt+CmdOrCtrl+I', click: (m, w) => w && w.webContents.toggleDevTools() },
      { type: 'separator' }, { role: 'togglefullscreen' }
    ]
  });
  t.push({ label: tx('ventana'), submenu: [{ label: 'DAWning', click: abrirDawning }, { label: 'DUSKing', click: abrirDusking }, { type: 'separator' },
    { role: 'minimize' }, { role: 'zoom' }, { role: 'close' }, { type: 'separator' }, { role: 'front' }] });
  t.push({
    label: tx('ayuda'), role: 'help', submenu: [
      { label: tx('registro'), click: () => logF && shell.openPath(logF) },
      { label: tx('carpeta'), click: () => { if (AUTONOMA) { try { fs.mkdirSync(RAIZ, { recursive: true }); } catch (x) { globalThis.calla?.(x) } } shell.openPath(AUTONOMA ? RAIZ : CARPETA); } }
    ]
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

/* --------------------------------------------------------------- arranque --- */
/* Que el contexto de audio pueda arrancar sin esperar un clic, como en la
   aplicación que es. */
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(async () => {
  if (!UNICA) return;
  log('DAWning para ' + ({ darwin: 'Mac', linux: 'Linux', win32: 'Windows' }[process.platform] || process.platform) + (AUTONOMA ? ' (autónoma)' : ''), app.getVersion(), '· Electron', process.versions.electron, '· Chromium', process.versions.chrome, '· carpeta', CARPETA);
  menu();
  permisos(session.defaultSession);
  protocol.handle('dawning-archivo', q => {
    const g = /^dawning-archivo:\/\/g\/([^/?#]+)/.exec(q.url);
    if (g) { let n = null; try { n = decodeURIComponent(g[1]); } catch (e) { globalThis.calla?.(e) } return grabServir(q, n); }
    const m = /^dawning-archivo:\/\/([fm])\/(\d+)\/([^/?#]*)/.exec(q.url);
    let p = m && ARCHIVOS.get(m[2]);
    if (p && m[1] === 'm') {                 // un audio de la carpeta Mezclas de un disco, o su portada
      let n = ''; try { n = path.basename(decodeURIComponent(m[3])); } catch (e) { globalThis.calla?.(e) }
      p = n && esDisco(p) ? path.join(path.dirname(p), /^Portada\.(jpg|png)$/.test(n) ? '' : 'Mezclas', n) : null;
      if (p && !fs.existsSync(p)) p = null;
    }
    if (!p) return new Response('No encontrado', { status: 404 });
    return net.fetch(pathToFileURL(p).toString()).then(r => new Response(r.body, {
      status: r.status, headers: { 'Content-Type': 'application/octet-stream', 'Access-Control-Allow-Origin': ORIGEN }
    }));
  });
  if (!HTML) {
    dialog.showMessageBoxSync({ type: 'error', message: tx('sinHtml'), detail: tx('sinHtmlD'), buttons: [tx('vale')] });
    return app.quit();
  }
  const estado = await servir();
  let url = ORIGEN + '/' + encodeURIComponent(path.basename(HTML));
  if (estado !== 0) {
    log('no se puede servir (' + estado + '): se abre como archivo');
    dialog.showMessageBoxSync({ type: 'warning', message: tx('puerto', { p: PUERTO }), detail: tx('puertoD'), buttons: [tx('vale')] });
    url = pathToFileURL(HTML).toString();
  }
  PAGINA = url;
  if (pendientesD.length) abrirDusking();                    // un .dusking con doble clic abre sólo DUSKing
  if (pendientes.length || !dusking) crearVentana(url);
  avisoSinSandbox();
});
/* SIN SANDBOX EN LINUX (19-dic-2026, auditoría de los ports, punto 1). El
   lanzador (_mac/linux/hacer.sh) sólo arranca con --no-sandbox si el sistema
   no deja ni el chrome-sandbox con setuid ni los espacios de usuario, y lo
   dice con DAWNING_SIN_SANDBOX=1. Se avisa una vez, con cómo arreglarlo. */
function avisoSinSandbox() {
  if (process.platform !== 'linux' || process.env.DAWNING_SIN_SANDBOX !== '1') return;
  if (process.env.CI) { log('sin el sandbox de Chromium (CI)'); return; }
  log('sin el sandbox de Chromium: el sistema no deja crear espacios de usuario y no hay chrome-sandbox con setuid');
  const marca = path.join(REGISTRO, '.aviso-sin-sandbox');
  if (fs.existsSync(marca)) return;
  try { fs.mkdirSync(REGISTRO, { recursive: true }); fs.writeFileSync(marca, new Date().toISOString() + '\n'); } catch (e) { globalThis.calla?.(e) }
  dialog.showMessageBox({ type: 'warning', message: tx('sinSandbox'), detail: tx('sinSandboxD'), buttons: [tx('vale')] }).catch(() => {});
}
/* ------------------------------------------ el .dmg al día (8-dic-2026) --- */
/* El gancho post-commit (_mac/reparto/al-commit.sh) rehace el .dmg, pero si
   el commit lo hace una sesión de Claude con caja de arena no puede: deja
   `.reparto-pendiente` en la carpeta. Aquí, en la app de desarrollo, se mira
   al minuto de abrir y luego cada diez, y si está se monta en segundo plano,
   con la menor prioridad (nice 20): tarda un minuto de CPU y no toca el
   motor. Registro: ~/Library/Logs/DAWning/reparto.log. */
function reparto() {
  if (AUTONOMA || process.env.DAWNING_SIN_REPARTO) return;
  const marca = path.join(CARPETA, '.reparto-pendiente'), script = path.join(CARPETA, '_mac', 'reparto', 'al-commit.sh');
  if (!fs.existsSync(marca) || !fs.existsSync(script)) return;
  try {
    fs.mkdirSync(REGISTRO, { recursive: true });
    const sal = fs.openSync(path.join(REGISTRO, 'reparto.log'), 'a');
    spawn('/usr/bin/nice', ['-n', '20', '/bin/bash', script, 'montar'], { detached: true, stdio: ['ignore', sal, sal] }).unref();
    log('reparto: hay un .dmg pendiente; se monta en segundo plano');
  } catch (e) { log('reparto: no se pudo lanzar: ' + (e.message || e)); }
}
app.whenReady().then(() => { setTimeout(reparto, 60000); setInterval(reparto, 600000); });

app.on('activate', (e, hay) => { if (!hay && !ventana && !dusking && PAGINA) crearVentana(PAGINA); });
app.on('window-all-closed', () => app.quit());
