/* ============================================================================
   LOS MENÚS DE LA BARRA, COMO EL NAVEGADOR (4-dic-2026)
   Lord Labsubs: meter «en pastillas (y sub pastillas) las opciones de los
   menús de la barra superior», y que se parezcan a «como funciona el
   navegador la sección de efectos, sintetizadores, etc.». Se vio en maquetas
   antes de escribir una línea, y se aprobó así:
   · Cada menú se reparte en SECCIONES, una tarjeta por sección con su cabecera
     en pastilla —la flecha, el nombre y, a la derecha, cuántas opciones lleva o,
     si es una sección de elegir una cosa, lo elegido: «Tema · Noche»—. Lo que
     antes era un submenú es una subpastilla dentro de la tarjeta.
   · Es un ACORDEÓN, como el navegador: abrir una sección cierra las demás, y
     dentro de una sección abrir una subpastilla cierra sus hermanas. Lo
     abierto se recuerda mientras DAWning siga abierto y no se guarda: es cómo
     está el menú, no un ajuste (lo mismo que decidió el acordeón MIDI).
   · Lo que se elige entre varias cosas lleva un punto ÁMBAR; lo que se
     enciende y se apaga, uno CIAN.
   · Los colores son los grises del tema —`--n5` la cabecera, `--n4` la
     subpastilla cerrada—. En la Guía, las secciones de una familia de
     dispositivos van en gris cerradas y adoptan su color al desplegarlas,
     el mismo que en el navegador; los temas generales, siempre en gris.
   · La Guía conserva arriba «Abrir la guía…» y abajo la línea de «Estado»; el
     menú MIDI, arriba, «Todas las notas fuera» (abajo hasta el 12-dic-2026).
   Qué NO cambia: lo que hace cada opción sigue escrito en un solo sitio,
   `MENUS`. Aquí sólo se REPARTE. Cada menú tiene su plano (`MENU_PLANO`) con
   sus secciones y, en cada una, las opciones que lleva, por su rótulo en
   castellano —que se compara ya traducido, así que vale en los tres
   idiomas—. Una opción que no esté en el plano no se pierde: cae en la
   sección de la que tenga delante en `MENUS`, que es donde la puso quien la
   escribió. Y los menús del botón derecho (`menu`, `menuBajoBoton`) siguen
   como estaban: esto es sólo la barra de arriba.
   Vive en su propia caja, `#menunav`, y no en `#ctx`: la regla `#ctx div`
   pinta cada div de dentro como una fila de menú y desharía las tarjetas, y
   las clases del navegador (`.bgroup`, `.bsec`, `.bitem`) no van con id, así
   que la caja nueva las hereda tal cual: si un día cambia el navegador, cambia
   esto con él.
   Si algo de aquí fallara al construir, `menuBajo` abre el menú de siempre y
   lo apunta en la consola: un menú que no se abre deja a la persona sin
   Archivo. `MENU_NAV = false` vuelve a los de siempre sin tocar nada más.
   ============================================================================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { navGuia, navCerrar, navAbrir, navTecla, cablearMenus, prAjustarClip, prZoomH, prZoomV, zoomFit, grooveUI, cablearGroove, grooveAlAudio, syncTop });
Object.defineProperties(globalThis, { MENU_NAV: { get: () => MENU_NAV, enumerable: true, configurable: true }, MENU_NAV_TODO: { get: () => MENU_NAV_TODO, set: v => { MENU_NAV_TODO = v; }, enumerable: true, configurable: true }, MENU_PLANO: { get: () => MENU_PLANO, enumerable: true, configurable: true }, navEnfocables: { get: () => navEnfocables, enumerable: true, configurable: true }, MENUS: { get: () => MENUS, enumerable: true, configurable: true }, MENU_POR_HOVER: { get: () => MENU_POR_HOVER, set: v => { MENU_POR_HOVER = v; }, enumerable: true, configurable: true } });
const MENU_NAV = true;
/* Por menú, lo abierto: `''` es la sección abierta y cada sección (o
   subpastilla, por su ruta `sección/sub`) guarda cuál de las suyas lo está. */
const MENU_NAV_ABIERTO = {};
/* `MENUS.midi` sólo pinta las filas de la sección abierta: es su acordeón de
   siempre. Aquí hacen falta todas —la cabecera de una sección cerrada dice lo
   elegido dentro—, así que mientras se construye esto lo pide entero. */
let MENU_NAV_TODO = false;
Object.assign(EN, {
  'Proyecto': 'Project', 'Importar': 'Import', 'Tempo y compás': 'Tempo and meter',
  'Ventanas': 'Windows', 'Automatización': 'Automation', 'Panel': 'Panel',
  'Ajustes': 'Settings', 'Diagnóstico': 'Diagnostics', 'Grabación': 'Recording',
  'Lectura de los clips': 'Clip reading', 'Tema': 'Theme', 'Mandos': 'Knobs',
  'Maestro': 'Master', 'Esclavo': 'Slave', 'Apagada': 'Off', 'En uso': 'In use',
  'Sin conectar': 'Not connected', 'Bloqueo de fase': 'Phase locking',
  ' mapeo': ' mapping', ' mapeos': ' mappings', ' de ': ' of ',
  /* la nota de Exportar: era un submenú y no la veía nadie; ahora sale en la
     sección y se nota que no estaba traducida */
  'El rango, el formato y los stems': 'The range, the format and the stems', 'se eligen en el propio diálogo.': 'are chosen in the dialog itself.',
});
Object.assign(CATALA, {
  'Proyecto': 'Projecte', 'Importar': 'Importar', 'Exportar': 'Exportar', 'Tempo y compás': 'Tempo i compàs',
  'Ventanas': 'Finestres', 'Automatización': 'Automatització', 'Zoom': 'Zoom', 'Panel': 'Panell',
  'Ajustes': 'Ajustaments', 'Diagnóstico': 'Diagnòstic', 'Grabación': 'Gravació', 'Fluxing': 'Fluxing',
  'Lectura de los clips': 'Lectura dels clips', 'Tema': 'Tema', 'Mandos': 'Controls', 'Faders': 'Faders',
  'Idioma': 'Idioma', 'Ableton Link': 'Ableton Link',
  'Maestro': 'Mestre', 'Esclavo': 'Esclau', 'Apagada': 'Apagada', 'En uso': 'En ús',
  'Sin conectar': 'Sense connectar', 'Bloqueo de fase': 'Bloqueig de fase',
  ' mapeo': ' mapatge', ' mapeos': ' mapatges', ' de ': ' de ',
  /* dos rótulos de Ver que no tenían su pareja en catalán, y que ahora se
     notan: la sección Panel les quita el «Panell:» de delante */
  'Panel: editor MIDI': 'Panell: editor MIDI',
  'El rango, el formato y los stems': 'El rang, el format i els stems', 'se eligen en el propio diálogo.': 'es trien al mateix diàleg.',
});

/* EL PLANO DE CADA MENÚ. `n` es el nombre de la sección; `k`, los rótulos de
   las opciones que lleva, en el orden en que salen (un `*` al final es «empieza
   por»: «Guardar en «tu carpeta»» lleva el nombre del usuario). Y además:
   `r` sección de elegir una (punto ámbar; la cabecera dice lo elegido);
   `est` el estado de las opciones que en `MENUS` no lo llevan escrito;
   `val` lo que dice la cabecera, si no es la cuenta ni lo elegido;
   `quita` quita el nombre de la sección de delante de cada rótulo —en Abrir,
     «Abrir carpeta de proyecto…» ya dice «Abrir» en la cabecera—;
   `nombres` un rótulo más corto dentro de su sección;
   `titulo` el título que la sección tenía en el menú de siempre, que ya no
     se pinta porque es la cabecera;
   `plano` opciones con sangría de tres espacios que NO son un conmutador;
   `aplanar` un submenú de `MENUS` cuyas opciones pasan a ser la sección. */
const MENU_PLANO = {
  archivo: () => [
    { n: 'Proyecto', k: ['Proyecto nuevo…', 'Ajustes del proyecto…', 'Revincular audios que faltan…', 'Plantillas', 'Carpeta de DAWning…', 'Guardar como proyecto por defecto…', 'Volver al proyecto por defecto de fábrica'] },
    { n: 'Abrir', quita: 1, k: ['Abrir carpeta de proyecto…', 'Abrir paquete .dawnpack…', 'Abrir archivo .dawning…', 'Abrir carpeta de audio…', 'Abrir recientes'] },
    { n: 'Guardar', quita: 1, k: ['Guardar en «*', 'Guardar en carpeta…', 'Guardar en otra carpeta…', 'Guardar paquete .dawnpack…', 'Guardar solo el proyecto…'] },
    { n: 'Importar', quita: 1, k: ['Importar audio…', 'Importar MIDI…', 'Importar DAWproject…', 'Importar AAF…', 'Importar de Ableton Live…'] },
    { n: 'Exportar', quita: 1, aplanar: 'Exportar' },
    { n: 'Conectar', k: [laiTL('Ableton para Mac…'), 'Control desde un agente…'] },   // «para Linux» fuera del Mac (laiTL)
    { n: 'Versión', k: ['Acerca de DAWning…', 'Buscar versión nueva…', 'Avisar de versiones nuevas al abrir'] },   // VIGÍA y ACERCA DE DAWNING
  ],
  editar: () => [
    { n: 'Deshacer', k: ['Deshacer', 'Rehacer', 'Historial de deshacer…', 'Bitácora…', 'Puesta al día…'] },
    { n: 'Edición', k: ['Seleccionar todo', 'Duplicar', 'Consolidar la selección…', 'Partir en el cabezal', 'Quitar tramo', 'Repetir tramo', 'Quitar silencios…', 'Automatización al mover clips'] },
    { n: 'Herramienta', quita: 1, r: 1,
      k: ['Herramienta: puntero', 'Herramienta: selección', 'Herramienta: cuchilla', 'Herramienta: goma', 'Herramienta: silenciar'],
      est: k => V.tool === { 'Herramienta: puntero': 'sel', 'Herramienta: selección': 'range', 'Herramienta: cuchilla': 'cut', 'Herramienta: goma': 'del', 'Herramienta: silenciar': 'mute' }[k] },
  ],
  tiempo: () => [
    { n: 'Marcadores', k: ['Añadir marcador aquí', 'Marcador anterior', 'Marcador siguiente',
      'Clic en la banda de marcadores crea uno.', 'Doble clic o botón derecho renombra · Alt+clic borra.'] },
    { n: 'Tempo y compás', k: ['Cambio de tempo aquí', 'Rampa de tempo hasta el siguiente punto', 'Quitar la rampa de tempo',
      'Cambio de compás aquí', 'Tempo constante en todo el proyecto', 'Quitar el punto de tempo de aquí', 'Aplanar el mapa de tempo'] },
    { n: 'Ableton Link', k: ['Sincronizar con Ableton Link', 'Arrancar y parar con la sesión'],
      val: () => T(LINK.quiere ? 'Encendido' : 'Apagado') },
  ],
  ver: () => [
    { n: 'Vista', r: 1, k: ['Arreglo', 'Lanzador', 'Mezclador'],
      est: k => V.view === { 'Arreglo': 'arr', 'Lanzador': 'ses', 'Mezclador': 'mix' }[k] },
    { n: 'Automatización', k: ['Mostrar automatización', 'Ocultar automatización', 'Mostrar la del canal seleccionado', 'Ocultar la del canal seleccionado'] },
    { n: 'Zoom', k: ['Ajustar al contenido', 'Acercar horizontal', 'Alejar horizontal', 'Pistas más altas', 'Pistas más bajas'] },
    { n: 'Panel', r: 1, quita: 1, k: ['Panel: editor MIDI', 'Panel: editor de audio', 'Panel: cadena de dispositivos'],
      est: k => V.pane === { 'Panel: editor MIDI': 'pr', 'Panel: editor de audio': 'ae', 'Panel: cadena de dispositivos': 'ch' }[k] },
  ],
  ventana: () => [
    { n: 'Ventana', k: ['DAWning', 'DUSKing', 'Mezclador en ventana propia…', 'Mezclador en ventana flotante…', 'Lanzador en ventana propia…', 'Lanzador en ventana flotante…'] },
  ],
  audio: () => [
    { n: 'Ajustes', k: ['Ajustes de audio…', 'Salidas y escucha…', 'Detectar interfaces…', 'Medir latencia…'] },
    { n: 'Diagnóstico', k: ['Diagnóstico de la cadena…', 'Diagnóstico de entradas…', 'Diagnóstico de salidas…'] },
    { n: 'Grabación', k: ['Metrónomo', 'Grabar', 'Grabar automatización', 'Capturar MIDI', 'Armar todas las pistas', 'Desarmar todas'],
      est: k => {
        if (k === 'Metrónomo') { const b = $('#bMet'); return !!(b && b.classList.contains('on')); }
        if (k === 'Grabar') return !!V.rec;
        if (k === 'Grabar automatización') return !!AREC.armado;
      } },
    { n: 'Regla de panorama', r: 1, k: PAN_LEY_NOMBRE },
    { n: 'Fluxing', k: ['Bloqueo de fase en el fluxing'], val: () => T(P.plock ? 'Bloqueo de fase' : 'Apagado') },
    { n: 'Lectura de los clips', titulo: 'Lectura de los clips de audio', r: 1,
      k: CLIP_LEC_NOMBRE.concat(['Carpeta de trabajo…']), plano: ['Carpeta de trabajo…'] },
  ],
  apariencia: () => [
    { n: 'Tema', titulo: 'Tema de la interfaz', r: 1, k: Object.values(TEMAS).concat(['Siguiente tema']) },
    { n: 'Estilo', k: ['Color global', 'Estilo de mandos', 'Estilo de faders', 'Estilo de ondas', 'Tiras del mezclador'],
      nombres: { 'Estilo de mandos': 'Mandos', 'Estilo de faders': 'Faders', 'Estilo de ondas': 'Ondas', 'Tiras del mezclador': 'Tiras' } },
    { n: 'Idioma', r: 1, k: Object.values(IDIOMAS) },
  ],
};

const navEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const navTexto = h => String(h == null ? '' : h).replace(/<[^>]*>/g, '').trim();
/* La marca que `MENUS` escribe delante del rótulo: «● » puesta, «   » sin
   poner, «· » a medias (una ventana que se quedó fuera). */
function navMarca(h) {
  const m = /^(● |· |   )/.exec(h);
  return m ? [m[1] === '● ' ? '●' : m[1] === '· ' ? '·' : 'o', h.slice(m[1].length)] : ['', h];
}
/* ¿Es esta la opción de la clave? Se compara ya traducido —el rótulo llega
   traducido— y también en crudo, para los nombres propios (Català, English). */
function navCasa(lab, k) {
  if (k.endsWith('*')) { const p = k.slice(0, -1); return lab.startsWith(T(p)) || lab.startsWith(p); }
  return lab === T(k) || lab === k;
}
/* «Abrir carpeta de proyecto…» dentro de Abrir → «Carpeta de proyecto…». Sólo
   si el rótulo empieza de verdad por el nombre de la sección en el idioma
   activo; si no, se queda entero, que es mejor que cortarlo mal. */
function navQuita(h, n) {
  const p = T(n);
  if (h.length > p.length && h.slice(0, p.length).toLowerCase() === p.toLowerCase() && /^[\s:]/.test(h.slice(p.length))) {
    const r = h.slice(p.length).replace(/^[\s:]+/, '');
    if (r) return r.charAt(0).toUpperCase() + r.slice(1);
  }
  return h;
}
/* Una opción de `MENUS` hecha fila. `o`: `radio`, `est`, `plano`, `quita`,
   `nombres` (ver MENU_PLANO). */
function navFila(it, o, key) {
  const [marca, h0] = navMarca(it[4] ? it[0] : T(it[0]));
  const lab = navTexto(h0);
  let html = h0;
  if (key && o.nombres && o.nombres[key]) html = T(o.nombres[key]);
  else if (o.quita) html = navQuita(html, o.quita);
  if (it[3]) return Object.assign(navSub(html, typeof it[3] === 'function' ? it[3]() : it[3], it[5] && it[5].id), { rot: lab });
  let dot = null;
  if (!(o.plano || []).some(k => navCasa(lab, k))) {
    const t = o.radio ? 'r' : 't';
    if (marca) dot = t + (marca === '●' ? '1' : marca === '·' ? 'm' : '0');
    else if (o.est && key) { const e = o.est(key); if (e !== undefined) dot = t + (e ? '1' : '0'); }
  }
  return { t: 'it', html, kbd: it[2] || '', fn: it[1] || null, dot, rot: lab };
}
/* Un submenú de `MENUS` hecho subpastilla. Lo que dice a la derecha: lo que va
   detrás de «:» en el rótulo («Entrada: Automático»), la cifra entre
   paréntesis («Mapeos de este proyecto (3)»), lo elegido si es de elegir una,
   o cuántas opciones lleva. */
function navSub(html, hijos, id) {
  const txt = navTexto(html);
  const arr = (hijos || []).filter(Array.isArray);
  const marcas = arr.map(h => navMarca(h[4] ? h[0] : T(h[0]))[0]);
  const radio = arr.length >= 2 && marcas.every(x => x === '●' || x === 'o') && marcas.filter(x => x === '●').length <= 1;
  const filas = navFilas(hijos || [], { radio });
  let n = html, val = null, cuenta = null, m;
  if ((m = /^(.*?): (.+)$/.exec(txt))) { n = navEsc(m[1]); val = navEsc(m[2]); }
  else if ((m = /^(.*) \((\d+)\)$/.exec(txt))) { n = navEsc(m[1]); cuenta = +m[2]; }
  else if (radio) {
    const f = filas.find(x => x.dot === 'r1');
    if (f) {
      val = navEsc(navTexto(f.html));
      // «Esclavo de Elektron Analog Rytm» → «Esclavo de» · Elektron Analog Rytm
      if (txt.endsWith(' ' + navTexto(f.html))) n = navEsc(txt.slice(0, -navTexto(f.html).length - 1));
    }
  }
  return { t: 'sub', id: id || navTexto(n), n, val, cuenta, filas, radio };
}
/* Una lista de `MENUS` hecha filas. Las líneas sueltas son notas; dos
   seguidas, si la segunda empieza en minúscula, son UNA frase partida en dos
   para que cupiera en el menú estrecho («El rango, el formato y los stems» /
   «se eligen en el propio diálogo.»), y aquí se juntan. */
function navFilas(ents, o = {}) {
  const filas = []; let info = null;
  for (const e0 of ents) {
    const e = e0 && typeof e0 === 'object' && !Array.isArray(e0) && 'it' in e0 ? e0 : { it: e0, key: null };
    const it = e.it;
    if (it === '-') { info = null; if (filas.length && filas[filas.length - 1].t !== 'sep') filas.push({ t: 'sep' }); continue; }
    if (typeof it === 'string') {
      const h = T(it).replace(/^\s+/, '');
      const tx = navTexto(h);
      if (!tx) continue;
      if (info && /^[a-záéíóúñàèòç]/.test(tx)) { info.html += ' ' + h; continue; }
      info = { t: 'info', html: h, tit: tx === tx.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(tx) };
      filas.push(info); continue;
    }
    if (!Array.isArray(it)) continue;
    info = null;
    filas.push(navFila(it, o, e.key));
  }
  while (filas.length && filas[0].t === 'sep') filas.shift();
  while (filas.length && filas[filas.length - 1].t === 'sep') filas.pop();
  return filas;
}
/* Cuántas opciones: las filas, y dentro de las subpastillas las suyas; pero
   una subpastilla de elegir una («Entrada: Automático», Color global) es UN
   ajuste y cuenta uno, o Superficies de Control sumaría cada puerto dos veces. */
const navContar = filas => filas.reduce((a, f) => a + (f.t === 'it' ? 1 : f.t === 'sub' ? (f.cuenta != null ? f.cuenta : f.radio ? 1 : navContar(f.filas)) : 0), 0);

/* Reparte una lista de `MENUS` por su plano. */
function navSecciones(items, plano) {
  const secs = plano.map(s => Object.assign({ ents: [] }, s));
  const titulos = new Set();
  secs.forEach(s => [s.n, s.titulo].forEach(x => { if (x) { titulos.add(x); titulos.add(T(x)); } }));
  let ant = null;
  for (const it of items) {
    if (it === '-' || it == null) continue;
    const lab = typeof it === 'string' ? navTexto(T(it)) : Array.isArray(it) ? navTexto(navMarca(it[4] ? it[0] : T(it[0]))[1]) : null;
    if (lab == null || (typeof it === 'string' && titulos.has(lab))) continue;
    let s = null, i = 0, key = null, hecho = false;
    for (const x of secs) {
      if (x.aplanar && Array.isArray(it) && it[3] && navCasa(lab, x.aplanar)) {
        const hs = typeof it[3] === 'function' ? it[3]() : it[3];
        hs.forEach((h, j) => x.ents.push({ it: h, key: null, i: j }));
        ant = { s: x, i: hs.length }; hecho = true; break;
      }
      const j = (x.k || []).findIndex(kk => navCasa(lab, kk));
      if (j >= 0) { s = x; i = j; key = x.k[j]; break; }
    }
    if (hecho) continue;
    if (s) ant = { s, i };
    else if (ant) { s = ant.s; i = ant.i = ant.i + 1e-3; }      // la de delante en `MENUS`
    else { s = secs[0]; i = -1; }
    s.ents.push({ it, key, i });
  }
  return secs.map(s => {
    const ents = s.ents.map((e, o) => Object.assign(e, { o })).sort((a, b) => a.i - b.i || a.o - b.o);
    const filas = navFilas(ents, { radio: !!s.r, est: s.est, plano: s.plano, quita: s.quita ? s.n : null, nombres: s.nombres });
    if (!filas.length) return null;
    let val = null;
    try { val = s.val ? s.val() : null; } catch (e) { val = null; }
    if (val == null && s.r) { const f = filas.find(x => x.dot === 'r1'); if (f) val = navEsc(navTexto(f.html)); }
    return { id: s.n, n: T(s.n), val, filas };
  }).filter(Boolean);
}

/* EL MENÚ MIDI ya venía en secciones (su acordeón del 25-oct-2026): se leen
   sus cabeceras —el sexto elemento de la opción— en vez de un plano. Salidas
   y Entradas pasan a ser subpastillas de «Aparatos MIDI», que era su título. */
function navMidi(items) {
  const secs = [], arriba = [];
  const TITULOS = { 'Aparatos MIDI': 'aparatos', 'TouchDAWn': 'touchdawn' };
  let sec = null, cont = null;
  const nueva = (id, n) => { sec = { id, n, raw: [], subs: [] }; secs.push(sec); cont = sec; };
  for (const it of items) {
    if (it === '-' || it == null) continue;
    if (typeof it === 'string') {
      if (TITULOS[it]) { nueva(TITULOS[it], T(it)); continue; }
      if (!cont) nueva('aparatos', T('Aparatos MIDI'));
      cont.raw.push(it); continue;
    }
    if (!Array.isArray(it)) continue;
    if (it[0] === 'Todas las notas fuera') { arriba.push({ n: T(it[0]), fn: it[1] }); continue; }
    const ac = it[5] && it[1] ? it[5] : null;
    if (ac && (ac.nivel || (sec && sec.id === 'aparatos' && (ac.id === 'salidas' || ac.id === 'entradas')))) {
      if (!sec) nueva('aparatos', T('Aparatos MIDI'));
      cont = { id: ac.id, n: T(it[0]), raw: [] }; sec.subs.push(cont); continue;
    }
    if (ac) { nueva(ac.id, T(it[0])); continue; }
    if (!cont) nueva('aparatos', T('Aparatos MIDI'));
    cont.raw.push(it);
  }
  const ok = f => { try { return f(); } catch (e) { return null; } };
  const enUso = (on, con, nombre, gen) => !on ? T(gen === 'f' ? 'Apagada' : 'Apagado') : con ? (nombre ? navEsc(nombre) : T('En uso')) : T('Sin conectar');
  const VAL = {
    salidas: f => { const its = f.filter(x => x.t === 'it'); return its.length ? its.filter(x => x.dot === 't1').length + T(' de ') + its.length : null; },
    reloj: () => T({ off: 'Apagado', master: 'Maestro', slave: 'Esclavo' }[MIDI_CLK.modo] || 'Apagado'),
    cuant: () => T((REC_CUANT.find(x => x[0] === (AUD.recCuant || 'no')) || REC_CUANT[0])[1]),
    mapeo: () => { const n = (P.midiMap || []).length; return n ? n + T(n === 1 ? ' mapeo' : ' mapeos') : T('Ninguno'); },
    mcu: () => enUso(MCU_AJ.on, mcuConectada(), null, 'f'),
    c1f: () => C1F_AJ.on && c1fConectada() && c1fPausada() ? T('En pausa') : enUso(C1F_AJ.on, c1fConectada(), null, 'f'),
    lcx: () => enUso(LCX_AJ.on, lcxConectada(), lcxConectada() && LCX_MODELOS[LCX.m].nom),
    touchdawn: () => enUso(TD_AJ.on, TD.estado === 'conectado'),
    push: () => enUso(PUSH_AJ.on, pushConectado(), PUSH.nombre),
    launchpad: () => enUso(LP_AJ.on, !!LP.m, LP.m && LP.m.nom),
  };
  const o = id => ({ radio: id === 'reloj' || id === 'cuant', plano: ['TouchDAWn…', 'Abrir TouchDAWn en el navegador'] });
  return {
    secs: secs.map(s => {
      const filas = navFilas(s.raw, o(s.id)).concat(s.subs.map(u => {
        const f = navFilas(u.raw, o(u.id));
        return { t: 'sub', id: u.id, n: u.n, val: VAL[u.id] ? ok(() => VAL[u.id](f)) : null, filas: f };
      }));
      return { id: s.id, n: s.n, val: VAL[s.id] ? ok(() => VAL[s.id](filas)) : null, filas };
    }).filter(s => s.filas.length),
    arriba,
  };
}

/* LA GUÍA, con el color de cada familia —como el navegador— al abrir su
   sección (cerrada, en gris: ver `.bgroup.fam` en el estilo), y los efectos en
   sus siete grupos (`NAV_FX_CATS`, los del navegador: el mismo `cat` de la
   ficha). Las secciones que no son una familia van siempre en gris. Los títulos, con `gTrad` y
   como nombre propio, igual que el menú de siempre (ver MENUS.guia). */
function navGuia() {
  const FAM = { ana: '--fam-ana', fx: '--fam-fx', inst: '--fam-inst', drum: '--fam-drum', mfx: '--fam-midi', mod: '--fam-mod', gen: '--fam-gen', racks: '--fam-rack', plugins: '--fam-plug' };
  const tipo = a => a.id.replace(/^(fx|inst|mfx)-/, '');
  const esDev = a => /^(fx|inst|mfx)-/.test(a.id) && !/-que-son$/.test(a.id) && !!(DEVICES[tipo(a)] || INSTS[tipo(a)] || MIDIFX[tipo(a)]);
  const fila = a => ({ t: 'it', html: a.t, ico: esDev(a) ? iconoDev(tipo(a)) : '', fn: () => guiaAbrir(a.id), kbd: '', guia: a.id });
  const secs = GUIA.map(sec0 => {
    const sec = gTrad(sec0, 'sec:' + sec0.id);
    const arts = ordenarDispositivos(sec0.arts.map(a => gTrad(a)));
    let filas;
    if (sec0.id === 'fx') {
      const cat = a => (DEVICES[tipo(a)] || {}).cat;
      const conocidas = NAV_FX_CATS.map(c => c[0]);
      filas = arts.filter(a => !esDev(a)).map(fila);
      NAV_FX_CATS.concat([['otros', 'Otros']]).forEach(([c, nom]) => {
        const ks = arts.filter(a => esDev(a) && (c === 'otros' ? !conocidas.includes(cat(a)) : cat(a) === c));
        if (ks.length) filas.push({ t: 'sub', id: c, n: T(nom), val: null, filas: ks.map(fila) });
      });
    } else filas = arts.map(fila);
    return { id: sec0.id, n: sec.t, fam: FAM[sec0.id] || null, val: null, filas };
  });
  const H = guiaHuecos();
  return {
    arriba: [{ n: T('Abrir la guía…'), fn: () => guiaAbrir(GUIA_ACTUAL || 'primeros-pasos'), kbd: 'F1' }],
    secs,
    abajo: [{ estado: 1, n: H.total ? T('Estado: faltan ') + H.total + T(' por documentar') : T('Estado: cobertura completa'), fn: () => guiaAbrir('estado-guia') }],
  };
}

function navConstruir(k, items) {
  if (k === 'guia') return navGuia();
  if (k === 'midi') return navMidi(items);
  /* un menú sin plano (uno nuevo que nadie ha repartido): todo en una sección
     con el nombre del botón, que es mejor que no abrir nada */
  const pl = DUSK ? DK.PLANO : MENU_PLANO, plano = pl[k] ? pl[k]() : [{ n: ($(`#menubar [data-m="${k}"]`) || {}).textContent || k }];
  return { secs: navSecciones(items, plano) };
}

/* ---- pintar ---- */
function navCab(h, k, ruta, id) {
  h.tabIndex = -1; h.dataset.nf = '1';
  h.setAttribute('role', 'menuitem'); h.setAttribute('aria-haspopup', 'true');
  h.onclick = e => { e.stopPropagation(); navConmutar(k, ruta, id, h); };
}
function navCuenta(s) {
  if (s.val != null && s.val !== '') return elx('span', 'count val', s.val);
  return elx('span', 'count', String(s.cuenta != null ? s.cuenta : navContar(s.filas)));
}
function navItem(f) {
  const d = elx('div', 'bitem' + (f.fn ? '' : ' dis'));
  if (f.dot) {
    const r = f.dot[0] === 'r', on = f.dot[1] === '1';
    d.appendChild(elx('span', 'rad' + (r ? '' : ' tg') + (on ? ' on' : '') + (f.dot[1] === 'm' ? ' medio' : '')));
    d.setAttribute('role', r ? 'menuitemradio' : 'menuitemcheckbox');
    d.setAttribute('aria-checked', on ? 'true' : 'false');
  } else d.setAttribute('role', 'menuitem');
  if (f.ico) { const s = elx('span', null, f.ico); if (s.firstChild) d.appendChild(s.firstChild); }
  d.appendChild(elx('span', 'nl', f.html));
  if (f.kbd) d.appendChild(elx('span', 'kbd', f.kbd));
  if (f.guia) d.dataset.guia = f.guia;
  /* el rótulo entero de `MENUS`, para quien busque una opción por su nombre
     de siempre (las pruebas, por ejemplo): en Abrir se ve «Carpeta de
     proyecto…» y aquí dice «Abrir carpeta de proyecto…» */
  if (f.rot) d.dataset.rot = f.rot;
  if (f.fn) { d.tabIndex = -1; d.dataset.nf = '1'; d.onclick = e => { e.stopPropagation(); cerrarMenus(); f.fn(); }; }
  else d.setAttribute('aria-disabled', 'true');
  return d;
}
function navRellenar(caja, k, ruta, filas, st, nivel) {
  for (const f of filas) {
    if (f.t === 'sep') caja.appendChild(elx('div', 'nsep'));
    else if (f.t === 'info') { const d = elx('div', 'bitem info' + (f.tit ? ' tit' : ''), f.html); d.setAttribute('role', 'presentation'); caja.appendChild(d); }
    else if (f.t === 'it') caja.appendChild(navItem(f));
    else if (f.t === 'sub') {
      const ab = st[ruta] === f.id, cls = nivel === 0 ? '' : nivel === 1 ? ' sub' : ' sub2';
      const h = elx('div', 'bsec' + cls + (ab ? ' open' : ''), '<span class="tw">▶</span>');
      h.append(elx('span', 'bsn', f.n), navCuenta(f));
      h.dataset.np = f.id;
      if (f.rot) h.dataset.rot = f.rot;
      h.setAttribute('aria-expanded', ab ? 'true' : 'false');
      navCab(h, k, ruta, f.id);
      const c = elx('div', 'bseci' + cls + (ab ? ' open' : ''));
      navRellenar(c, k, ruta + '/' + f.id, f.filas, st, nivel + 1);
      caja.append(h, c);
    }
  }
}
/* Un botón del menú: una pastilla como la cabecera de una sección cerrada,
   sin flecha porque no despliega nada (`.nacc`); la línea de «Estado» de la
   Guía, texto. */
function navBoton(b) {
  const d = b.estado ? elx('button', 'estado', b.n)
    : elx('button', 'nacc', '<span class="tw"></span><span class="nt">' + b.n + '</span>' + (b.kbd ? '<span class="nk">' + b.kbd + '</span>' : ''));
  d.type = 'button'; d.tabIndex = -1; d.dataset.nf = '1';
  d.setAttribute('role', 'menuitem');
  if (b.title) d.title = b.title;
  d.onclick = e => { e.stopPropagation(); cerrarMenus(); b.fn(); };
  return d;
}
function navPintar(p, k, ir) {
  p.innerHTML = '';
  p.setAttribute('role', 'menu');
  p.dataset.m = k;
  const st = MENU_NAV_ABIERTO[k];
  (ir.arriba || []).forEach(b => p.appendChild(navBoton(b)));
  ir.secs.forEach(s => {
    const ab = st[''] === s.id;
    const g = elx('div', 'bgroup' + (ab ? ' open' : '') + (s.fam ? ' fam' : ' neutro'));
    if (s.fam) g.style.setProperty('--gc-fam', 'var(' + s.fam + ')');   // lo toma al abrirse
    g.dataset.np = s.id;
    const h = elx('div', 'bhead', '<span class="tw">▶</span>');
    h.append(elx('span', 'silk', s.n), navCuenta(s));
    h.dataset.np = s.id;
    h.setAttribute('aria-expanded', ab ? 'true' : 'false');
    navCab(h, k, '', s.id);
    const caja = elx('div', 'items');
    navRellenar(caja, k, s.id, s.filas, st, 0);
    g.append(h, caja);
    p.appendChild(g);
  });
  (ir.abajo || []).forEach(b => p.appendChild(navBoton(b)));
}
/* Abrir o cerrar una sección o una subpastilla, en su sitio: sin repintar, así
   que no se mueve lo desplazado ni se pierde el foco. */
function navConmutar(k, ruta, id, h) {
  const st = MENU_NAV_ABIERTO[k] || (MENU_NAV_ABIERTO[k] = {});
  const abrir = st[ruta] !== id;
  st[ruta] = abrir ? id : null;
  if (ruta === '') {
    [...h.closest('#menunav').children].filter(g => g.classList.contains('bgroup')).forEach(g => {
      const on = abrir && g.dataset.np === id;
      g.classList.toggle('open', on);
      g.firstElementChild.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  } else {
    [...h.parentElement.children].filter(x => x.classList.contains('bsec')).forEach(x => {
      const on = abrir && x === h;
      x.classList.toggle('open', on);
      x.nextElementSibling.classList.toggle('open', on);
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }
  navAltura(h.closest('#menunav'));
  if (abrir) { try { h.scrollIntoView({ block: 'nearest' }); } catch (e) { globalThis.calla?.(e) } }
}
/* Con el menú más alto que la ventana, la sección abierta se encoge y desplaza
   lo suyo —como en el navegador— para que las cabeceras sigan a la vista. Pero
   en una ventana baja se encogía hasta una raya: aquí se le guarda un mínimo
   (lo suyo, hasta 240 px), y si ni así cabe, se desplaza el menú entero. */
function navAltura(p) {
  if (!p) return;
  [...p.children].forEach(g => {
    if (!g.classList.contains('bgroup')) return;
    g.style.minHeight = '';
    if (g.classList.contains('open')) g.style.minHeight = Math.min(g.scrollHeight, 240) + 'px';
  });
}
function navCerrar() {
  const p = document.getElementById('menunav');
  if (p) p.classList.remove('on');
}
function navAbrir(btn, items) {
  const k = btn.dataset.m;
  if (k === 'midi') { MENU_NAV_TODO = true; try { items = MENUS.midi(); } finally { MENU_NAV_TODO = false; } }
  const ir = navConstruir(k, items);
  if (!MENU_NAV_ABIERTO[k]) MENU_NAV_ABIERTO[k] = k === 'guia' ? {} : k === 'midi' ? { '': 'aparatos', aparatos: 'salidas' }
    : { '': ir.secs[0] ? ir.secs[0].id : null };
  cerrarSub();
  const c = document.getElementById('ctx');
  if (c) { c.classList.remove('on', 'barra', 'desplegado'); c.style.maxHeight = ''; }
  let p = document.getElementById('menunav');
  if (!p) { p = document.createElement('div'); p.id = 'menunav'; document.body.appendChild(p); }
  navPintar(p, k, ir);
  p.classList.add('on');
  navAltura(p);
  const r = btn.getBoundingClientRect(), top = Math.round(r.bottom + 2);
  p.style.top = top + 'px';
  p.style.maxHeight = Math.max(200, innerHeight - top - 8) + 'px';
  p.style.left = Math.max(4, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px';
  $$('#menubar .mbtn').forEach(b => b.classList.toggle('on', b === btn));
  MENU_ABIERTO = btn;
  menuFoco(p);
  const ab = p.querySelector(':scope > .bgroup.open');
  if (ab) { try { ab.scrollIntoView({ block: 'nearest' }); } catch (e) { globalThis.calla?.(e) } }
}
/* ---- con el teclado ----
   ↑ ↓ recorren lo que se ve —cabeceras y opciones— y dan la vuelta; Inicio y
   Fin, a los extremos. → abre la cabecera y entra; ← cierra la abierta, o sube
   a la cabecera de la que cuelga. Intro o espacio, pulsar. Escape y el
   tabulador cierran. Lo mismo que un árbol del sistema. */
const navEnfocables = p => [...p.querySelectorAll('[data-nf]')].filter(x => x.getClientRects().length);
function navTecla(e, p) {
  const doc = p.ownerDocument, its = navEnfocables(p), a = doc.activeElement, i = its.indexOf(a);
  const para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  const esCab = x => !!x && (x.classList.contains('bhead') || x.classList.contains('bsec'));
  const abierta = x => x.classList.contains('bhead') ? x.parentElement.classList.contains('open') : x.classList.contains('open');
  const padre = x => {
    if (!x || !p.contains(x)) return null;
    const c = x.parentElement && x.parentElement.closest('.bseci, .bgroup');
    if (!c || !p.contains(c)) return null;
    if (c.classList.contains('bgroup')) return x.classList.contains('bhead') ? null : c.firstElementChild;
    return c.previousElementSibling;
  };
  switch (e.key) {
    case 'ArrowDown': case 'ArrowUp': {
      para(); if (!its.length) return;
      const j = i < 0 ? (e.key === 'ArrowDown' ? 0 : its.length - 1) : (i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length;
      its[j].focus(); return;
    }
    case 'Home': case 'End': para(); if (its.length) its[e.key === 'Home' ? 0 : its.length - 1].focus(); return;
    case 'ArrowRight': {
      para(); if (!esCab(a)) return;
      if (!abierta(a)) a.click();
      const n = navEnfocables(p), j = n.indexOf(a);
      if (j >= 0 && n[j + 1] && padre(n[j + 1]) === a) n[j + 1].focus();
      return;
    }
    case 'ArrowLeft': {
      para();
      if (esCab(a) && abierta(a)) { a.click(); return; }
      const h = padre(a); if (h) h.focus();
      return;
    }
    case 'Enter': case ' ': para(); if (i >= 0) its[i].click(); return;
    case 'Escape': case 'Tab': para(); cerrarMenus(); return;
  }
}
const MENUS = {
  archivo: () => [
    ['Proyecto nuevo…', () => proyectoNuevo(), '⌘N'],     // GUARDAR UN PROYECTO NUEVO Y PROYECTO NUEVO
    ['Plantillas', null, null, plantillasMenu],
    ['Carpeta de DAWning…', () => dwcDialogo(false)],
    ['Guardar como proyecto por defecto…', pdefProyectoDialogo],
    ...(PDEF.proj ? [['Volver al proyecto por defecto de fábrica', () => pdefFabrica('proj')]] : []),
    '-',
    ['Abrir carpeta de proyecto…', openProjectFolder],
    ['Abrir paquete .dawnpack…', openPack],
    ['Abrir archivo .dawning…', openProject, '⌘O'],
    ['Abrir recientes', null, null, recientesMenu],
    ['Importar audio…', () => $('#fileIn').click()],
    ['Importar MIDI…', () => $('#midIn').click()],
    ['Importar DAWproject…', importarDAWproject],
    ['Importar AAF…', () => importarAAF()],          // AAF · IMPORTAR UNA SESIÓN
    ['Importar de Ableton Live…', () => importarDeAbleton()],
    ['Abrir carpeta de audio…', openFolder],
    '-',
    /* Compuesto con el NOMBRE DE LA CARPETA del usuario, que no se traduce:
       se traduce la pieza de delante y se le pega el nombre. */
    /* Con un paquete por sitio (y sin carpeta), ⌘S es el paquete, y la
       carpeta pasa a ser la otra forma de guardar. */
    ...(PROJPACK && !PROJDIR ? [
      [T('Guardar en «') + PROJPACK.name + '»', () => savePack(null, true), '⌘S'],
      ['Guardar en carpeta…', () => saveAsFolder(null)]
    ] : PROJH && !PROJDIR ? [
      /* El .dawning suelto, igual que el paquete (GUARDAR UN PROYECTO NUEVO). */
      [T('Guardar en «') + PROJH.name + '»', () => saveProject(false), '⌘S'],
      ['Guardar en carpeta…', () => saveAsFolder(null)]
    ] : PROJDIR ? [
      [T('Guardar en «') + PROJDIR.name + '»', () => saveAsFolder(null), '⌘S'],
      ['Guardar en otra carpeta…', () => saveAsFolder(null, true)]
    ] : [
      /* Sin sitio: nombre y ubicación, lo mismo que ⌘S. */
      ['Guardar…', () => guardarNuevo(), '⌘S']
    ]),
    ['Guardar paquete .dawnpack…', () => savePack(null), '⇧⌘S'],
    ['Guardar solo el proyecto…', () => saveProject(true)],
    '-',
    /* Exportar era un menú propio de la barra: dos entradas ocupando un
       hueco entero arriba. Ahora cuelga de Archivo, que es donde vive en
       cualquier otro programa, y sigue teniendo su atajo. */
    ['Exportar', exportModal, null, [
      ['Exportar mezcla o pistas…', exportModal, '⌥E'],
      ['Enviar a DUSKing…', () => DK.enviar(), '⇧⌥E'],      // DUSKING · ENVIAR A DUSKING
      ['Exportar MIDI…', exportarMIDIDialogo],
      ['Exportar DAWproject…', exportarDAWprojectDialogo],
      ['Exportar AAF…', exportarAAFDialogo],            // AAF · EXPORTAR UNA SESIÓN
      ['Bouncing Remix…', exportarDiscoDialogo],            // BOUNCING REMIX
      ['Exportar a Ableton Live…', exportarAAbletonDialogo],
      '-',
      'El rango, el formato y los stems',
      'se eligen en el propio diálogo.'
    ]],
    '-',
    ['Revincular audios que faltan…', relink],
    ['Ajustes del proyecto…', filesModal],
    '-',
    [laiTL('Ableton para Mac…'), () => ablDialogo(ABL.est ? 'estado' : 'instalar'), null, null, 1],
    /* Con un agente conectado lleva un punto delante, como las opciones
       puestas de los submenús: se compone aquí y entra como nombre propio. */
    [(MCP.conectado ? '● ' : '') + T('Control desde un agente…'), mcpDialogo, null, null, 1],
    '-',
    ['Acerca de DAWning…', () => ACERCA.abrir()],       // ACERCA DE DAWNING
    ...VIGIA.menu()                                     // VIGÍA: versiones nuevas (sección «Versión»)
  ],
  editar: () => [
    ['Deshacer', () => H.undo(), '⌘Z'],
    ['Rehacer', () => H.redo(), '⇧⌘Z'],
    ['Historial de deshacer…', () => HIST.conmutar(), '⌥⌘Z'],
    ['Bitácora…', () => BITUI.conmutar()],                // BITÁCORA
    ['Puesta al día…', () => DIAUI.conmutar()],           // DIARIO DE SESIÓN (Puesta al día)
    '-',
    ['Seleccionar todo', editSelectAll, '⌘A'],
    ['Duplicar', editDuplicate, '⌘D'],
    ['Consolidar la selección…', () => consolidar()],
    ['Partir en el cabezal', editSplitAtPlayhead, '⌘E'],
    ['Quitar tramo', () => tiempoEliminar(), '⇧⌘⌫'],     // QUITAR TRAMO Y REPETIR TRAMO
    ['Repetir tramo', () => tiempoDuplicar(), '⇧⌘D'],
    ['Quitar silencios…', () => quitarSilenciosDialogo()],
    ['Automatización al mover clips', null, null, () => [['preguntar', 'Preguntar'], ['mover', 'Moverla con los clips'], ['dejar', 'Dejarla donde está']]
      .map(([k, nm]) => [(AUTO_MOVER === k ? '● ' : '   ') + T(nm), () => autoMoverPoner(k), null, null, 1])],
    '-',
    ['Herramienta: puntero', () => setTool('sel'), 'V'],
    ['Herramienta: selección', () => setTool('range'), 'S'],
    ['Herramienta: cuchilla', () => setTool('cut'), 'B'],
    ['Herramienta: goma', () => setTool('del'), 'E'],
    ['Herramienta: silenciar', () => setTool('mute'), 'M']
  ],
  tiempo: () => {
    const b = E && E.playing ? E.position() : (E.startBeat || 0);
    const ms = (P.marcas || []).slice().sort((x, y) => x.b - y.b);
    const irMarca = m => { E.startBeat = m.b; if (E.playing) play(); else setPlayhead(); autoScroll && autoScroll(); renderAll(); };
    const sig = ms.find(m => m.b > b + 1e-6), ant = [...ms].reverse().find(m => m.b < b - 1e-6);
    return [
      ['Añadir marcador aquí', () => {
        H.push(); if (!P.marcas) P.marcas = [];
        const m = { b: snap(b), n: T('Marca') + ' ' + (P.marcas.length + 1), col: P.marcas.length % TRACK_COLORS.length };
        P.marcas.push(m); P.marcas.sort((x, y) => x.b - y.b); renderRuler();
        renombrarMarcaEnRegla(m);
      }],   // sin atajo: M es la herramienta Silenciar (ATAJOS) y no hay tecla de marcador
      ['Marcador anterior', ant ? () => irMarca(ant) : null, '⌥←'],
      ['Marcador siguiente', sig ? () => irMarca(sig) : null, '⌥→'],
      '-',
      ['Cambio de tempo aquí', () => {
        H.push();
        if (!P.tempo || !P.tempo.length) P.tempo = [{ b: 0, bpm: P.bpm, curva: 0 }];
        const bb = snap(b);
        if (!P.tempo.some(q => Math.abs(q.b - bb) < 1e-6)) {
          P.tempo.push({ b: bb, bpm: Math.round(tempoEn(bb) * 100) / 100, curva: 0 });
          P.tempo.sort((x, y) => x.b - y.b);
        }
        tempoInvalidar(); syncTop(); renderAll();
        toast(T('Punto de tempo en ') + fmtPos(bb) + ' · ' + T('edítalo con el campo Tempo'));
      }],
      tempoMenuRampa(b),
      ['Cambio de compás aquí', () => {
        H.push();
        if (!P.compases || !P.compases.length) P.compases = [{ b: 0, n: P.sigN, d: P.sigD }];
        const sg = sigEn(b), r = barraEn(b);
        const bb = r.b0 + Math.round((b - r.b0) / sg.n) * sg.n;   // los compases cambian en frontera de compás
        if (!P.compases.some(q => Math.abs(q.b - bb) < 1e-6)) {
          P.compases.push({ b: bb, n: sg.n, d: sg.d });
          P.compases.sort((x, y) => x.b - y.b);
        }
        syncTop(); renderAll();
        toast(T('Cambio de compás en el compás ') + (barraEn(bb).bar + 1));
      }],
      '-',
      [T(tempoVariable() ? 'Quitar el punto de tempo de aquí' : 'Tempo constante en todo el proyecto'),
        tempoVariable() ? () => {
          const bb = snap(b);
          const i = (P.tempo || []).findIndex(q => q.b > 1e-9 && Math.abs(q.b - bb) < 0.5);
          if (i < 0) { toast('No hay ningún punto de tempo aquí'); return; }
          H.push(); P.tempo.splice(i, 1); tempoInvalidar(); syncTop(); renderAll();
        } : null],
      ['Aplanar el mapa de tempo', (P.tempo || []).length > 1 ? () => {
        H.push(); const v = tempoEn(0); P.tempo = [{ b: 0, bpm: v, curva: 0 }]; P.bpm = v;
        P.compases = [{ b: 0, n: P.sigN, d: P.sigD }];
        tempoInvalidar(); syncTop(); renderAll(); toast(T('Mapa de tempo aplanado a ') + v.toFixed(2) + ' BPM');
      } : null],
      ...linkMenu(),
      '-',
      'Clic en la banda de marcadores crea uno.',
      'Doble clic o botón derecho renombra · Alt+clic borra.'
    ];
  },
  /* DAWning, DUSKing y lo que se saca a otra ventana (Lord Labsubs, 23-dic-2026:
     lo del mezclador y el Lanzador estaba en Ver). */
  ventana: () => [
    ...DK.menuProgramas(),
    '-',
    /* Dos ventanas distintas porque sirven para cosas distintas: la flotante
       se queda encima de todo y no se puede maximizar ni poner a pantalla
       completa —eso lo decide el navegador, no nosotros—; la propia es una
       ventana del sistema, que es lo que hace falta para un segundo monitor.
       `●` mientras está fuera; `·` si la última vez se quedó fuera y todavía no
       se ha vuelto a abrir: una ventana no se puede abrir sola al arrancar, así
       que lo honesto es marcarlo y esperar el clic. */
    [(mezcladorFuera() ? '● ' : (mixSeQuedoFuera() ? '· ' : '')) + T('Mezclador en ventana propia…'),
      () => mezcladorFuera() ? mixVolverACasa(true) : abrirMezcladorEnVentana()],
    ['Mezclador en ventana flotante…',
      () => mezcladorFuera() ? mixVolverACasa(true) : abrirMezcladorFlotante()],
    [(lanzadorFuera() ? '● ' : (lzSeQuedoFuera() ? '· ' : '')) + T('Lanzador en ventana propia…'),
      () => lanzadorFuera() ? lzVolverACasa(true) : abrirLanzadorEnVentana()],
    ['Lanzador en ventana flotante…',
      () => lanzadorFuera() ? lzVolverACasa(true) : abrirLanzadorFlotante()]
  ],
  ver: () => [
    ['Arreglo', () => irA('arr'), 'Tab'],
    ['Lanzador', () => irA('ses'), 'Tab'],
    ['Mezclador', () => irA('mix'), 'Tab'],
    '-',
    /* Las dos frases enteras son la clave, no «Ocultar» + el resto: partir la
       cadena por donde cambia el verbo deja una mitad sin traducir en cuanto
       el idioma no pone el verbo delante. */
    [T(autoVisible() ? 'Ocultar automatización' : 'Mostrar automatización'), () => alternarAutomatizacion(null), 'A'],
    [T(curChannel() && curChannel().t.autoView ? 'Ocultar la del canal seleccionado' : 'Mostrar la del canal seleccionado'),
      () => { const c = curChannel(); if (c) alternarAutomatizacion(c.t); }, '⇧A'],
    '-',
    ['Ajustar al contenido', zoomFit, 'F'],
    ['Acercar horizontal', () => zoomH(1.35)],
    ['Alejar horizontal', () => zoomH(1 / 1.35)],
    ['Pistas más altas', () => zoomV(1.25)],
    ['Pistas más bajas', () => zoomV(1 / 1.25)],
    '-',
    ['Panel: editor MIDI', () => showDetail('pr')],
    ['Panel: editor de audio', () => showDetail('ae')],
    ['Panel: cadena de dispositivos', () => showDetail('ch')]
  ],
  audio: () => [
    ['Ajustes de audio…', audioSettings],
    ['Diagnóstico de la cadena…', audioDiag],
    ['Diagnóstico de entradas…', inputDiag],
    ['Diagnóstico de salidas…', salidaDiag],
    ['Medir latencia…', () => latDialogo()],
    '-',
    ['Salidas y escucha…', salidasModal],
    ['Instantáneas de mezcla', null, null, imzItems],      // MEZCLADOR · INSTANTÁNEAS DE MEZCLA
    ['Recetas', null, null, recItemsMezcla],               // RECETAS
    ['Detectar interfaces…', detectarInterfaces],
    '-',
    ['Armar todas las pistas', armarTodas],
    ['Desarmar todas', desarmarTodas],
    '-',
    ['Metrónomo', () => $('#bMet').click()],
    ['Grabar', () => toggleRec(), 'F9'],
    ['Grabar automatización', arecConmutar, '⇧F9'],
    ['Capturar MIDI', () => capturarMIDI(), '⌥C'],
    '-',
    'Regla de panorama',
    ...PAN_LEY_NOMBRE.map((n, i) =>
      [(Math.round(P.panLaw || 0) === i ? '● ' : '   ') + T(n), () => ponerPanLaw(i)]),
    '-',
    [(P.plock ? '● ' : '   ') + T('Bloqueo de fase en el fluxing'), ponerPlockProyecto],
    '-',
    /* CLIPS DEL DISCO · el conmutador */
    'Lectura de los clips de audio',
    ...CLIP_LEC_NOMBRE.map((n, i) => [(clipDiscoModo() === i ? '● ' : '   ') + T(n), () => ponerClipsLec(i)]),
    ['   ' + T('Carpeta de trabajo…'), clipZonaElegir]
  ],
  midi: () => {
    const items = [];
    if (!navigator.requestMIDIAccess) {
      items.push('Este navegador no tiene Web MIDI');
      items.push('-', ...tdItemsMenu());    // TouchDAWn va por wifi: no necesita Web MIDI
      return items;
    }
    if (!MIDI_ACC) {
      items.push(['Buscar aparatos MIDI…', () => initMIDI()]);
      items.push('-', ...tdItemsMenu());
      return items;
    }
    /* El orden de arriba a abajo lo fijó Lord Labsubs el 18-sep-2026:
       Aparatos MIDI, Reloj MIDI, Mapeo MIDI y Superficies de Control. Es de
       lo general a lo particular —qué hay conectado, cómo va el tiempo, qué
       mueve qué—. El pánico iba al fondo hasta el 12-dic-2026 (ver abajo).
       Desde el 25-oct-2026 cada sección es un ACORDEÓN (ver MIDI_ACORDEON):
       sólo la abierta pinta sus filas, así que el menú no crece con lo que
       hay detrás de una sección que no se está mirando. «Aparatos MIDI» es el
       título de Salidas y Entradas, que son dos secciones. */
    const outs = midiSalidas();
    const ins = [...MIDI_ACC.inputs.values()];
    const seccion = (id, rotulo, filas) => {
      const abierta = midiSeccionAbierta(id);
      items.push([rotulo, () => midiAcordeonPoner(id), null, null, 0, { id, abierta }]);
      if (abierta || MENU_NAV_TODO) filas().forEach(f => items.push(f));
    };
    /* Lo primero, desde el 12-dic-2026 (Lord Labsubs): «Todas las notas fuera»
       y después «Cuantizar las notas grabadas»; luego el resto en el orden de
       siempre. El pánico arriba porque, cuando hace falta, hace falta ya; en
       las pastillas es un botón como «Abrir la guía…» (ver navMidi).
       La cuantización venía de Audio ▸ Ajustes de audio… (12-dic-2026: «No
       tendría más sentido que estuviera en MIDI?»). Sigue en `AUD.recCuant`:
       es de este ordenador, no del proyecto. */
    items.push(['Todas las notas fuera', midiPanico], '-');
    seccion('cuant', 'Cuantizar las notas grabadas', () =>
      REC_CUANT.map(([v, n]) => [((AUD.recCuant || 'no') === v ? '● ' : '   ') + T(n), () => recCuantPoner(v)]));
    items.push('-');
    items.push('Aparatos MIDI');
    seccion('salidas', 'Salidas', () => {
      const f = [];
      if (!outs.length) f.push('   (ninguna conectada)');
      /* `it[4]`: el nombre del puerto es un nombre propio y no pasa por el
         diccionario. */
      outs.forEach(p => f.push([(MIDI_OUT_ON.has(p.id) ? '● ' : '   ') + p.name,
        () => midiPuertoActivar(p.id, !MIDI_OUT_ON.has(p.id)), null, null, 1]));
      return f;
    });
    seccion('entradas', 'Entradas', () => {
      const f = [];
      if (!ins.length) f.push('   (ninguna conectada)');
      /* Pulsar una entrada la trata como MPE (ver EXPRESIÓN POR NOTA). */
      if (ins.length) f.push('   ' + T('(pulsa una entrada para tratarla como MPE)'));
      ins.forEach(p => {
        const on = MPE_PUERTOS.has(p.name) || MPE_SESION.has(p.id);
        f.push([(on ? '● ' : '   ') + p.name + (on ? '  · MPE' : ''), () => mpePonerPuerto(p.name, !MPE_PUERTOS.has(p.name)), null, null, 1]);
      });
      return f;
    });
    items.push('-');
    seccion('reloj', 'Reloj MIDI', () => {
      const f = [];
      const modo = MIDI_CLK.modo;
      f.push([(modo === 'off' ? '● ' : '   ') + T('Apagado'), () => midiClockPoner('off')]);
      f.push([(modo === 'master' ? '● ' : '   ') + T('Maestro: mandar el reloj a los puertos activados'), () => midiClockPoner('master')]);
      if (ins.length) {
        const enIn = ins.find(x => modo === 'slave' && x.id === MIDI_CLK.in);
        f.push([(modo === 'slave' ? '● ' : '   ') + T('Esclavo de') + (enIn ? ' ' + enIn.name : '…'), null, null,
          () => ins.map(x => [(modo === 'slave' && x.id === MIDI_CLK.in ? '● ' : '   ') + x.name, () => midiClockPoner('slave', x.id), null, null, 1]), 1]);
        if (modo === 'slave' && CLK_ESC.bpm) f.push('   ' + T('reloj recibido: ') + CLK_ESC.bpm.toFixed(1) + ' BPM');
      } else f.push('   ' + T('Esclavo: hace falta una entrada MIDI'));
      return f;
    });
    /* ---- Mapeo MIDI ---- */
    seccion('mapeo', 'Mapeo MIDI', () => {
      const f = [];
      f.push([(MAP_APRENDE ? '● ' : '   ') + T('Aprender: pulsa un control y mueve el mando'),
        () => mapModo(!MAP_APRENDE)]);
      const mp = (P.midiMap || []);
      if (!mp.length) f.push('   ' + T('(ningún mapeo en este proyecto)'));
      else {
        /* La lista entera en un submenú: con veinte mapeos, veinte líneas en el
           menú MIDI dejarían el reloj y los dispositivos fuera de la pantalla. */
        f.push([T('Mapeos de este proyecto') + ' (' + mp.length + ')', null, null,
          () => mp.map(m => [mapNombreMsg(m) + '  →  ' + mapDestNombre(m.destino),
            () => { H.push(); P.midiMap = P.midiMap.filter(x => x !== m); mapPintar(); toast(T('Mapeo quitado')); },
            null, null, 1])]);
        f.push([T('Quitar todos los mapeos'), () => {
          H.push(); P.midiMap = []; MAP_ESPERA = null; mapPintar();
          toast(T('Mapeos MIDI vaciados'));
        }]);
      }
      return f;
    });
    /* ---- Superficies de Control ----
       La cuarta entrada del orden del 18-sep-2026, detrás del mapeo. Desde el
       20-nov-2026 junta los cinco aparatos que manejan DAWning —Lord Labsubs:
       «incluir tanto la sección Push como la sección Launchpad dentro de
       Superficies de Control»—, y por dentro es OTRO acordeón, un bloque por
       aparato: con los cinco abiertos a la vez volvería a pasar de la altura
       de una pantalla, que es por lo que el menú es un acordeón. El bloque
       abierto vive en el mismo `MIDI_ACORDEON` (ver `MIDI_SUBS`): `push`
       abre la sección y, dentro, el Push. */
    seccion('superficie', 'Superficies de Control', () => {
      const sub = (id, rotulo, filas) => {
        const abierta = MIDI_ACORDEON === id;
        items.push([rotulo, () => midiAcordeonPoner(id), null, null, 0, { id, abierta, nivel: 1 }]);
        if (abierta || MENU_NAV_TODO) filas().forEach(f => items.push(f));
      };
      /* EL ORDEN (23-dic-2026, dictado por Lord Labsubs): la Mackie la primera, los
         dos de Novation seguidos, los dos de Softube seguidos, el Push el penúltimo
         y TouchDAWn la última. El mismo que en `MIDI_SUBS`. */
      /* Mackie Control (ver SUPERFICIE DE CONTROL) */
      sub('mcu', 'Mackie Control', () => [
        mcuConectada()
          ? '   ● ' + MCU.salida.name + (MCU.sysex ? '' : ' · ' + T('sin SysEx'))
          : '   ' + T('(ninguna superficie conectada)'),
        [(MCU_AJ.on ? '● ' : '   ') + T('Usar la superficie de control'), () => mcuUsar(!MCU_AJ.on)],
        [T('Entrada') + ': ' + (MCU_AJ.entrada || T('Automático')), null, null,
          () => [['', T('Automático')]].concat(ins.map(p => [p.name, p.name]))
            .map(([k, n]) => [(MCU_AJ.entrada === k ? '● ' : '   ') + n, () => mcuElegir('entrada', k), null, null, 1]), 1],
        [T('Salida') + ': ' + (MCU_AJ.salida || T('Automático')), null, null,
          () => [['', T('Automático')]].concat(outs.map(p => [p.name, p.name]))
            .map(([k, n]) => [(MCU_AJ.salida === k ? '● ' : '   ') + n, () => mcuElegir('salida', k), null, null, 1]), 1]
      ]);
      sub('launchpad', 'Launchpad', () => [
        LP.m ? '   ● ' + LP.m.nom + (LP.sysex ? '' : ' · ' + T('sin SysEx')) : '   ' + T('(ningún Launchpad conectado)'),
        [(LP_AJ.on ? '● ' : '   ') + T('Usar el Launchpad en el Lanzador'), () => lpUsar(!LP_AJ.on)],
        [T('Modelo') + ': ' + (LP_AJ.modelo === 'auto' || !LP_MODELOS[LP_AJ.modelo] ? T('Automático') : LP_MODELOS[LP_AJ.modelo].nom), null, null,
          () => [['auto', T('Automático')]].concat(LP_ORDEN.map(k => [k, LP_MODELOS[k].nom]))
            .map(([k, n]) => [(LP_AJ.modelo === k ? '● ' : '   ') + n, () => lpElegir('modelo', k), null, null, 1]), 1],
        [T('Puerto') + ': ' + (LP_AJ.puerto || T('Automático')), null, null,
          () => [['', T('Automático')]].concat(midiSalidas().map(p => [p.name, p.name]))
            .map(([k, n]) => [(LP_AJ.puerto === k ? '● ' : '   ') + n, () => lpElegir('puerto', k), null, null, 1]), 1]
      ]);
      /* Novation Launch Control, XL y XL 3 (ver «SUPERFICIE DE CONTROL ·
         Novation Launch Control»). */
      sub('lcx', 'Launch Control', () => [
        lcxConectada()
          ? '   ● ' + LCX_MODELOS[LCX.m].nom + ' · ' + LCX.entrada.name + ' · ' + lcxTramo() + (LCX.sysex ? '' : ' · ' + T('sin SysEx: sin luces'))
          : '   ' + T('(ningún Launch Control conectado)'),
        [(LCX_AJ.on ? '● ' : '   ') + T('Usar el Launch Control'), () => lcxUsar(!LCX_AJ.on)],
        [(LCX_AJ.todos ? '● ' : '   ') + T('Incluir retornos y máster'), () => lcxTodos(!LCX_AJ.todos)],
        [T('Modelo') + ': ' + (LCX_MODELOS[LCX_AJ.modelo] ? LCX_MODELOS[LCX_AJ.modelo].nom : T('Automático')), null, null,
          () => [['auto', T('Automático')]].concat(LCX_ORDEN.map(k => [k, LCX_MODELOS[k].nom]))
            .map(([k, n]) => [(LCX_AJ.modelo === k ? '● ' : '   ') + n, () => lcxElegir('modelo', k), null, null, 1]), 1],
        [T('Entrada') + ': ' + (LCX_AJ.entrada || T('Automático')), null, null,
          () => [['', T('Automático')]].concat(ins.map(p => [p.name, p.name]))
            .map(([k, n]) => [(LCX_AJ.entrada === k ? '● ' : '   ') + n, () => lcxElegir('entrada', k), null, null, 1]), 1]
      ]);
      sub('c1f', 'Console 1 Fader', () => [
        /* La Console 1 Fader original de Softube, que habla otra cosa (ver
           «SUPERFICIE DE CONTROL · Console 1 Fader»). */
        c1fConectada() && c1fPausada()
          ? '   ● ' + C1F.entrada.name + ' · ' + T(c1fPorOsd() ? 'En pausa: la lleva el On-Screen Display de Softube' : 'En pausa: manda el plugin Console 1')
          : c1fConectada()
          ? '   ● ' + C1F.entrada.name + ' · ' + c1fRotulo() + ' ' + (C1F.b0 + 1) + '-' + Math.min(c1fCanales().length, C1F.b0 + C1F_N)
          : '   ' + T('(ninguna Console 1 Fader conectada)'),
        [(C1F_AJ.on ? '● ' : '   ') + T('Usar la Console 1 Fader'), () => c1fUsar(!C1F_AJ.on)],
        [(C1F_AJ.todos ? '● ' : '   ') + T('Incluir retornos y máster'), () => c1fTodos(!C1F_AJ.todos)],
        [(C1F_AJ.vcas ? '● ' : '   ') + T('Los VCA en el primer banco'), () => c1fVcas(!C1F_AJ.vcas)],
        [T('Entrada') + ': ' + (C1F_AJ.entrada || T('Automático')), null, null,
          () => [['', T('Automático')]].concat(ins.map(p => [p.name, p.name]))
            .map(([k, n]) => [(C1F_AJ.entrada === k ? '● ' : '   ') + n, () => c1fElegir(k), null, null, 1]), 1]
      ]);
      /* El On-Screen Display de Softube, con las pistas de DAWning (ver «EL
         ON-SCREEN DISPLAY DE SOFTUBE, CON LAS PISTAS DE DAWNING»). */
      sub('osd', 'Softube On-Screen Display', () => [
        ddcActivo() ? '   ● ' + DDC.salida.name + ' · ' + T('{n} canales de DAWning').replace('{n}', DDC.cache.size)
          : DDC.entrada ? '   ○ ' + DDC.entrada.name + ' · ' + T('esperando su respuesta')
          : !DDC_AJ.on ? '   ' + T('(apagado)')
          : '   ' + T('(el On-Screen Display no está abierto)'),
        [(DDC_AJ.on ? '● ' : '   ') + T('Darle las pistas de DAWning'), () => ddcUsar(!DDC_AJ.on)]
      ]);
      /* Push (ver PUSH) */
      sub('push', 'Push', () => {
        const f = [];
        f.push(pushConectado()
          ? '   ● ' + PUSH.nombre + (PUSH.suelto ? ' · ' + T('suelto') : pushPantallaLista() ? ' · ' + T('con pantalla') : '')
          : '   ' + T('(ningún Push conectado)'));
        f.push([(PUSH_AJ.on ? '● ' : '   ') + T('Usar el Push'), () => pushUsar(!PUSH_AJ.on)]);
        if (pushConectado() && !PUSH.suelto && !pushPantallaLista() && navigator.usb) f.push([T('Conectar la pantalla…'), pushPantallaPedir]);
        if (pushConectado()) f.push([PUSH.suelto ? T('Volver a tomar el Push') : T('Soltar el Push (para Live)'), pushSoltar]);
        return f;
      });
      /* TouchDAWn, la del iPad y el iPhone (ver «SUPERFICIE DE CONTROL ·
         TouchDAWn»). Su rótulo es el del bloque: `tdItemsMenu` lo trae
         delante para cuando no hay Web MIDI. */
      sub('touchdawn', 'TouchDAWn', () => tdItemsMenu().slice(1));
      return [];
    });
    return items;
  },
  apariencia: () => [
    'Tema de la interfaz',
    ...Object.keys(TEMAS).map(k =>
      [(TEMA_ACTUAL === k ? '● ' : '   ') + T(TEMAS[k]), () => aplicarTema(k)]),
    '-',
    ['Siguiente tema', () => {
      const ks = Object.keys(TEMAS);
      aplicarTema(ks[(ks.indexOf(TEMA_ACTUAL) + 1) % ks.length]);
    }, '⌥⌘A'],
    ['Color global', null, null, menuColores],
    ['Estilo de mandos', null, null, menuMandos],
    ['Estilo de faders', null, null, menuFaders],
    ['Estilo de ondas', null, null, menuOndas],
    ['Tiras del mezclador', null, null, menuTiras],
    '-',
    'Idioma',
    ...Object.keys(IDIOMAS).map(k =>
      [(IDIOMA === k ? '● ' : '   ') + IDIOMAS[k], () => aplicarIdioma(k)])
  ],
  /* El menú se construye recorriendo GUIA: cada sección es un submenú y cada
     artículo una entrada. Añadir un artículo lo hace aparecer aquí solo; no hay
     una segunda lista que mantener sincronizada a mano.

     Dos cosas que este menú NO hacía y el índice de la guía sí, las dos vistas
     por Lord Labsubs en capturas del menú abierto:

     1) Los dispositivos salían en el orden en que están escritos en el array.
        El 15-sep-2026 se puso el orden alfabético en `guiaNav`, que dibuja el
        índice lateral, y ésta es la OTRA lista que sale de GUIA. La misma
        `ordenarDispositivos` sirve para las dos, que es justamente la razón de
        que sea una función y no cuatro líneas dentro de `guiaNav`.

     2) Los títulos no pasaban por `gTrad`, así que en inglés los cogía el
        diccionario de la interfaz: «Filtro» salía «Filter» en el menú y
        «Filtro» dentro de la guía, y un artículo cuyo título no estuviera en
        el diccionario salía en castellano. Ahora se traducen con `gTrad` —la
        tabla de la guía— y entran MARCADOS con el quinto elemento, que los
        saca del diccionario: el menú dice exactamente lo que dice la guía.

     El rótulo de la sección se traduce igual, con `gTrad` y su clave `sec:`. */
  guia: () => {
    const items = GUIA.map(sec0 => {
      const sec = gTrad(sec0, 'sec:' + sec0.id);
      const arts = ordenarDispositivos(sec0.arts.map(a => gTrad(a)));
      /* Pulsar la SECCIÓN abre su primer artículo escrito, no el primero de la
         lista ordenada: es la entrada que se le dio a la sección —«La cadena y
         sus paneles» en efectos, Raids en instrumentos— y no tiene por qué
         cambiar porque entre un dispositivo que empiece por A. */
      return [sec.t, () => guiaAbrir(sec0.arts[0].id), null,
        arts.map(a => [a.t, () => guiaAbrir(a.id), null, null, 1]), 1];
    });
    const H = guiaHuecos();
    return [['Abrir la guía…', () => guiaAbrir(GUIA_ACTUAL || 'primeros-pasos'), 'F1'], '-']
      .concat(items)
      .concat(['-', [H.total ? T('Estado: faltan ') + H.total + T(' por documentar') : T('Estado: cobertura completa'),
        () => guiaAbrir('estado-guia')]]);
  },
};
let MENU_POR_HOVER = false;
function cablearMenus() {
  $$('#menubar .mbtn').forEach(b => {
    if (b.dataset.dk === (DUSK ? 'no' : 'si')) { b.remove(); return; }   // el del otro programa
    const abrir = hover => { menuBajo(b, (DUSK ? DK.MENUS : MENUS)[b.dataset.m]()); MENU_POR_HOVER = !!hover; };
    b.onmousedown = e => {
      e.preventDefault(); e.stopPropagation();
      // Sólo se cierra al volver a pulsar el botón que lo ABRIÓ con un clic. Si
      // el menú llegó ahí porque el ratón pasó por encima, el clic siguiente lo
      // cerraría nada más abrirse: parecería que el menú no responde.
      if (MENU_ABIERTO === b && !MENU_POR_HOVER) cerrarMenus();
      else abrir(false);
    };
    // con un menú ya abierto, pasar el ratón por encima cambia de menú
    b.onmouseenter = () => { if (MENU_ABIERTO && MENU_ABIERTO !== b) abrir(true); };
    /* Con el teclado: Intro y espacio llegan como un clic sin ratón
       (`detail` 0), y ↓ abre como en cualquier barra de menús. */
    b.onclick = e => { if (e.detail === 0) { if (MENU_ABIERTO === b) cerrarMenus(); else abrir(false); } };
    b.onkeydown = e => { if (e.key === 'ArrowDown' && MENU_ABIERTO !== b) { e.preventDefault(); abrir(false); } };
  });
}
/* AJUSTAR AL CLIP, en el piano roll: el gemelo de `zoomFit`. El contenido
   entero a lo ancho y el registro de las notas a lo alto, con una fila de aire
   arriba y abajo; sin notas, sólo a lo ancho. Las filas se cuentan con `prY`,
   así que con el plegado de escala puesto cuentan las que se ven. */
const PR_PPB_AJUSTE = 2, PR_FILA_AJUSTE = 3;
function prAjustarClip() {
  const sc = selClip(); if (!sc || sc.t.type !== 'midi') return;
  const c = sc.c, cont = $('#prScroll'); if (!cont || !cont.clientWidth) return;
  V.prPpb = clamp((cont.clientWidth - 16) / Math.max(0.25, bucCont(c)), PR_PPB_AJUSTE, 400);
  const notas = c.notes || [];
  let lo = 127, hi = 0;
  for (const n of notas) { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; }
  if (notas.length) {
    const filas = Math.round((prY(lo) - prY(hi)) / V.noteH) + 1 + 2;
    V.noteH = clamp(Math.floor(cont.clientHeight / filas), PR_FILA_AJUSTE, 32);
  }
  /* Sin `scrollLeft = 0`: con el contenido igual de ancho que la caja o
     menos, el navegador ya lo deja en 0 al repintar. */
  renderPR();
  if (notas.length) {
    const medio = (prY(hi) + prY(lo) + V.noteH) / 2;
    cont.scrollTop = clamp(medio - cont.clientHeight / 2, 0, Math.max(0, prAlto() - cont.clientHeight));
  } else centrarPR(c);
  rejillaPRInvalidar();
}
/* El zoom del piano roll, de los botones y de la rueda. El suelo es el de
   siempre —8 px por pulso, filas de 5— o lo que haya dejado el ajuste si es
   menos: alejar desde un ajuste a 3 no puede saltar a 8, que es acercar. */
function prZoomH(f) {
  V.prPpb = clamp(V.prPpb * f, Math.min(8, V.prPpb), 400);
  renderPR();
}
function prZoomV(d) {
  V.noteH = clamp(V.noteH + d, Math.min(5, V.noteH), 32);
  renderPR();
}
function zoomFit() {
  const w = $('#lanesWrap');
  let last = 8;
  P.tracks.forEach(t => t.clips.forEach(c => last = Math.max(last, c.start + c.len)));
  V.ppb = clamp((w.clientWidth - 20) / last, ppbMin(), 400);
  const wrap = $('#arrMain');
  const total = P.tracks.reduce((a, t) => a + t.h, 0) || 1;
  V.vz = clamp((wrap.clientHeight - 8) / total, 0.3, 4);
  renderHeads(); renderLanes(); w.scrollLeft = 0;
  toast(T('Ajustado a {n} compases').replace('{n}', Math.round(last / P.sigN)));
}

/* --- GROOVE, en la barra superior ---
   Tres controles: la máquina, cuánto, y la figura. La lista de «cuánto» la
   REHACE la máquina, porque es en lo único en que se distinguen: el MPC va de
   1 en 1 % y la familia Linn tiene seis posiciones y ninguna intermedia. Si
   el número fuese siempre el mismo desplegable, elegir máquina no cambiaría
   nada y el selector sería un adorno.

   Los nombres de las máquinas van con `elx`: son nombres propios de aparatos
   y no pasan por el diccionario, igual que los de los dispositivos. «Recto»
   sí se traduce, porque es una palabra. */
function grooveOpciones() {
  const sel = $('#grvA'); if (!sel) return;
  const G = P.groove, g = GROOVES[G.m] || GROOVES.off;
  sel.innerHTML = '';
  /* «62,50 %» se salía de los 58 px del selector y se veía cortado. Se quitan
     los ceros de cola —62,5— y la coma decimal la pone el idioma activo, que
     es lo que hace el resto de números de DAWning. */
  const pon = v => {
    let txt = (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
    if (IDIOMA !== 'en') txt = txt.replace('.', ',');
    const o = elx('option', '', txt + ' %');
    o.value = v; sel.appendChild(o);
  };
  if (g.cont) { for (let v = g.min; v <= g.max; v++) pon(v); }
  else g.pasos.forEach(pon);
  sel.disabled = (G.m === 'off');
  sel.value = grooveValor(G);
}
function grooveUI() {
  const m = $('#grvM'); if (!m) return;
  if (!m.options.length) {
    GROOVE_ORDEN.forEach(k => {
      const o = k === 'off' ? el('option', '', GROOVES[k].n) : elx('option', '', GROOVES[k].n);
      o.value = k; m.appendChild(o);
    });
  }
  // «Recto» es la única que se traduce: las demás son nombres de máquina
  const recto = m.querySelector('option[value="off"]');
  if (recto && recto.textContent !== T(GROOVES.off.n)) recto.textContent = T(GROOVES.off.n);
  m.value = P.groove.m;
  grooveOpciones();
  const f = $('#grvF');
  if (f) { f.textContent = '1/' + P.groove.fig; f.classList.toggle('on', P.groove.fig === 8); }
}
function cablearGroove() {
  const m = $('#grvM'), a = $('#grvA'), f = $('#grvF');
  if (!m) return;
  grooveUI();
  m.onchange = () => {
    H.push(); P.groove.m = GROOVES[m.value] ? m.value : 'off';
    /* No se toca `amt`: se guarda el porcentaje pedido y cada máquina ajusta
       al suyo más cercano al leerlo, así que ir y volver no lo destruye. */
    grooveUI(); renderAll(); grooveAlAudio();
  };
  a.onchange = () => { H.push(); P.groove.amt = clamp(+a.value || 50, 50, 75); renderAll(); grooveAlAudio(); };
  f.onclick = () => {
    H.push(); P.groove.fig = P.groove.fig === 8 ? 16 : 8; grooveUI(); renderAll(); grooveAlAudio();
  };
}
/* El groove también viaja en el ancla del transporte —lo lee BeatFlux con AL
   GROOVE—, así que cambiarlo sonando la vuelve a repartir. */
function grooveAlAudio() {
  if (typeof E !== 'undefined' && E && E.playing) E.pushTransporte();
}

function syncTop() {
  const b = E ? (E.playing ? E.position() : (E.startBeat || 0)) : 0;
  $('#bpm').value = tempoVigente(b).toFixed(2);
  const sg = sigEn(b);
  $('#sigN').value = sg.n; $('#sigD').value = sg.d;
  $('#keyRoot').value = P.key.root; $('#keyScale').value = P.key.scale;
  [...$('#keyScale').options].forEach(o => { const t = T(o.value); if (o.textContent !== t) o.textContent = t; });
  $('#bLoop').classList.toggle('on', P.loop.on);
  pinchazoBotones();
  /* El groove entero, no sólo su valor: abrir un proyecto puede cambiar la
     máquina, y con ella la lista de valores posibles. */
  grooveUI();
}
})(); // ── fin de los nombres propios
