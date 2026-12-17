/* ============================================================================
   VIGÍA: AVISO DE VERSIONES NUEVAS (16-dic-2026)
   (17-dic-2026: para quien la usa ya no se llama Vigía sino Versión —Archivo ▸
   Versión, con Acerca de DAWning dentro—; por dentro sigue siendo VIGIA.)
   Lo pidió Lord Labsubs: que quien tenga DAWning instalado se entere cuando se
   publica una versión nueva en GitHub, para descargarla. Se acordó así:
   · Al abrir DAWning se pregunta a la API pública de GitHub por la última
     release de Labsubs/DAWning (`releases/latest`: sin cuenta y sin servidor
     propio; responde con `Access-Control-Allow-Origin: *`, así que vale desde
     localhost, desde la app de Mac y desde un dawning.html abierto con doble
     clic). `releases/latest` NO devuelve borradores ni prereleases: el aviso
     sale sólo cuando él PUBLICA una release, y él decide cuándo.
   · Si es más nueva que `DAWNING_VERSION`, un diálogo con las notas de la
     release y un botón que descarga lo que toca: el .dmg en DAWning (Mac), el
     .zip de DAWning (Chrome) en DAWning.app (servida desde localhost) y
     dawning.html en un navegador suelto. Sin actualización automática: eso
     pide firmar la app con Apple.
   · «No avisar de esta versión» la apunta y no vuelve a salir hasta la
     siguiente; «Más tarde», hasta la próxima vez que se abra DAWning. Y en
     Archivo ▸ Versión se apaga del todo o se pregunta a mano.
   · Sin red, con GitHub caído o con el límite de la API agotado (60 por hora
     y dirección), al abrir no dice nada: lo apunta en la consola y ya. La
     respuesta se guarda 20 horas, para no preguntar en cada apertura.
   · En las pruebas (`navigator.webdriver`) no pregunta solo: una suite no
     puede depender de la red.
   OJO AL PUBLICAR: `DAWNING_VERSION` tiene que ser la del tag de la release
   (`v0.9` → '0.9'). Se sube aquí ANTES de montar el dawning.html de la
   release; si no, la versión nueva se avisaría a sí misma.
   ============================================================================ */
(() => { // ── nombres propios (16-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
/* Un solo nombre hacia fuera (el tope de `probar_globales`): `VIGIA.version`,
   `.buscar(aMano)`, `.menu()` y `.comparar(a, b)`; para Acerca de DAWning
   (acerca.js), `.estado()`, `.avisar(u)` y `.donde()`. */
Object.defineProperties(globalThis, { VIGIA: { get: () => VIGIA, enumerable: true, configurable: true } });

const DAWNING_VERSION = '0.9.2';
const CFG = {
  api: 'https://api.github.com/repos/Labsubs/DAWning/releases/latest',
  claveOn: 'dawning.vigia', claveSalta: 'dawning.vigia.salta', claveUltima: 'dawning.vigia.ultima',
  vida: 20 * 3600e3,      // lo que vale una respuesta guardada
  espera: 12e3,           // tras abrir, para no pisar la carga ni los avisos del proyecto
  plazo: 8e3,             // lo que se espera a GitHub
  sesion: null,           // la versión de la que ya se avisó (o se dijo «Más tarde») en esta sesión
};

Object.assign(EN, {
  'Buscar versión nueva…': 'Look for a new version…',
  'Avisar de versiones nuevas al abrir': 'Tell me about new versions on opening',
  'Versión nueva de DAWning': 'New version of DAWning',
  'Hay una versión nueva de DAWning:': 'There is a new version of DAWning:', 'Tienes la': 'You have',
  'Descargar': 'Download', 'Ver en GitHub': 'See it on GitHub', 'No avisar de esta versión': 'Don’t tell me about this version',
  'Se instala como siempre: abre el .dmg y arrastra la aplicación a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.':
    'It installs as usual: open the .dmg and drag the app to Applications, over the one you have. Your projects, presets and settings stay as they are.',
  'Se instala como siempre: descomprime el .zip y arrastra DAWning.app a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.':
    'It installs as usual: unzip the .zip and drag DAWning.app to Applications, over the one you have. Your projects, presets and settings stay as they are.',
  'Sustituye tu dawning.html por el nuevo. Tus proyectos, presets y ajustes se quedan como están.':
    'Replace your dawning.html with the new one. Your projects, presets and settings stay as they are.',
  'DAWning está al día': 'DAWning is up to date', 'Tienes la última versión de DAWning:': 'You have the latest version of DAWning:',
  'GitHub no contesta': 'GitHub does not answer',
  'GitHub no ha contestado. Puede que no haya red, o que se haya preguntado demasiadas veces en la última hora: prueba más tarde.':
    'GitHub did not answer. There may be no network, or it has been asked too many times in the last hour: try again later.',
  'Buscando versión nueva…': 'Looking for a new version…',
});
Object.assign(CATALA, {
  'Buscar versión nueva…': 'Cercar una versió nova…',
  'Avisar de versiones nuevas al abrir': 'Avisar de versions noves en obrir',
  'Versión nueva de DAWning': 'Versió nova de DAWning',
  'Hay una versión nueva de DAWning:': 'Hi ha una versió nova de DAWning:', 'Tienes la': 'Tens la',
  'Descargar': 'Descarregar', 'Ver en GitHub': 'Veure-la a GitHub', 'No avisar de esta versión': 'No avisar d’aquesta versió',
  'Entendido': 'Entesos',
  'Se instala como siempre: abre el .dmg y arrastra la aplicación a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.':
    'S’instal·la com sempre: obre el .dmg i arrossega l’aplicació a Aplicacions, a sobre de la que tens. Els teus projectes, presets i ajustaments es queden com estan.',
  'Se instala como siempre: descomprime el .zip y arrastra DAWning.app a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.':
    'S’instal·la com sempre: descomprimeix el .zip i arrossega DAWning.app a Aplicacions, a sobre de la que tens. Els teus projectes, presets i ajustaments es queden com estan.',
  'Sustituye tu dawning.html por el nuevo. Tus proyectos, presets y ajustes se quedan como están.':
    'Substitueix el teu dawning.html pel nou. Els teus projectes, presets i ajustaments es queden com estan.',
  'DAWning está al día': 'DAWning està al dia', 'Tienes la última versión de DAWning:': 'Tens l’última versió de DAWning:',
  'GitHub no contesta': 'GitHub no contesta',
  'GitHub no ha contestado. Puede que no haya red, o que se haya preguntado demasiadas veces en la última hora: prueba más tarde.':
    'GitHub no ha contestat. Potser no hi ha xarxa, o s’hi ha preguntat massa vegades en l’última hora: torna-ho a provar més tard.',
  'Buscando versión nueva…': 'Cercant una versió nova…',
});

const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const poner = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { globalThis.calla?.(e) } };
const encendida = () => leer(CFG.claveOn) !== '0';

/* «v0.10» frente a «0.9»: número a número, y lo que falta cuenta como 0.
   >0 si a es más nueva. */
function vigiaComparar(a, b) {
  const n = s => (String(s || '').match(/\d+/g) || []).map(Number);
  const x = n(a), y = n(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

/* Qué DAWning es este, para descargar lo suyo. */
function dondeSoy() {
  if (typeof window !== 'undefined' && window.dawningNativo) return 'mac';
  if (/^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return 'chrome';
  return 'html';
}
const PIEZA = { mac: /\.dmg$/i, chrome: /chrome.*\.zip$/i, html: /^dawning\.html$/i };

/* Lo que interesa de la release, en pequeño (se guarda en localStorage). */
function resumir(r) {
  const piezas = {};
  (r.assets || []).forEach(a => {
    for (const k in PIEZA) if (!piezas[k] && PIEZA[k].test(a.name || '')) piezas[k] = a.browser_download_url;
  });
  return { t: Date.now(), tag: String(r.tag_name || ''), nombre: String(r.name || r.tag_name || ''),
    url: String(r.html_url || 'https://github.com/Labsubs/DAWning/releases'), notas: String(r.body || '').slice(0, 4000), piezas };
}

async function preguntar() {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), CFG.plazo);
  try {
    const r = await fetch(CFG.api, { signal: ac.signal, cache: 'no-store', credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const u = resumir(await r.json());
    if (!u.tag) throw new Error('release sin tag');
    poner(CFG.claveUltima, JSON.stringify(u));
    return u;
  } finally { clearTimeout(t); }
}
function guardada() {
  try {
    const u = JSON.parse(leer(CFG.claveUltima) || 'null');
    return u && u.tag && Date.now() - u.t < CFG.vida ? u : null;
  } catch (e) { return null; }
}

/* Las notas de la release, en texto: sin tablas ni marcas de Markdown, y
   cortadas para que el diálogo se vea entero. */
function notasCortas(md) {
  /* Un título que lleva justo debajo una tabla («Downloads») se va con ella. */
  const crudo = String(md || '').replace(/\r/g, '').split('\n'), sinTablas = [];
  crudo.forEach((x, i) => {
    if (/^\s*\|/.test(x)) return;
    if (/^#+\s/.test(x)) {
      let j = i + 1;
      while (j < crudo.length && !crudo[j].trim()) j++;
      if (j < crudo.length && /^\s*\|/.test(crudo[j])) return;
    }
    sinTablas.push(x);
  });
  const l = sinTablas
    .map(x => x.replace(/^#+\s*/, '').replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'))
    .join('\n').replace(/\n{3,}/g, '\n\n').trim().split('\n');
  let s = l.slice(0, 12).join('\n');
  if (s.length > 700) s = s.slice(0, 700).replace(/\s+\S*$/, '');
  return s + (s.length < l.join('\n').length ? ' …' : '');
}

const abrirFuera = url => { try { window.open(url, '_blank', 'noopener'); } catch (e) { globalThis.calla?.(e) } };

function avisar(u) {
  const donde = dondeSoy(), bajar = u.piezas[donde] || u.url;
  const como = { mac: 'Se instala como siempre: abre el .dmg y arrastra la aplicación a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.',
    chrome: 'Se instala como siempre: descomprime el .zip y arrastra DAWning.app a Aplicaciones, encima de la que tienes. Tus proyectos, presets y ajustes se quedan como están.',
    html: 'Sustituye tu dawning.html por el nuevo. Tus proyectos, presets y ajustes se quedan como están.' }[donde];
  const notas = notasCortas(u.notas);
  CFG.sesion = u.tag;
  modal(T('Versión nueva de DAWning'), `<div class="iomsg" style="margin:0">
    <p style="margin:0 0 8px"><b>Hay una versión nueva de DAWning:</b> <b translate="no">${escHtml(u.nombre)}</b>.
      <span>Tienes la</span> <span translate="no">${escHtml(DAWNING_VERSION)}</span>.</p>
    ${notas ? `<div translate="no" style="white-space:pre-wrap;max-width:520px;padding:8px 10px;margin:0 0 8px;background:var(--n3);border-radius:6px;font-size:12px;line-height:1.45">${escHtml(notas)}</div>` : ''}
    <p style="margin:0">${como}</p></div>`, [
    ['Descargar', () => { abrirFuera(bajar); closeModal(); }, true],
    ['Ver en GitHub', () => { abrirFuera(u.url); closeModal(); }],
    ['No avisar de esta versión', () => { poner(CFG.claveSalta, u.tag); closeModal(); }],
    ['Más tarde', closeModal],
  ]);
}

/* `aMano`: desde el menú. Entonces dice algo siempre —hay versión nueva,
   estás al día o GitHub no contesta— y no mira lo guardado ni lo saltado. */
async function vigiaBuscar(aMano) {
  if (!aMano && (!encendida() || CFG.sesion)) return;
  let u = aMano ? null : guardada();
  if (aMano) toast('Buscando versión nueva…', 1500);
  if (!u) {
    try { u = await preguntar(); }
    catch (e) {
      console.info('[Versión] sin respuesta de GitHub:', e && (e.name === 'AbortError' ? 'tiempo agotado' : e.message));
      if (aMano) modal(T('GitHub no contesta'), `<div class="iomsg" style="margin:0">GitHub no ha contestado. Puede que no haya red, o que se haya preguntado demasiadas veces en la última hora: prueba más tarde.</div>`, [['Entendido', closeModal, true]]);
      return;
    }
  }
  const nueva = vigiaComparar(u.tag, DAWNING_VERSION) > 0;
  if (!nueva) {
    if (aMano) modal(T('DAWning está al día'), `<div class="iomsg" style="margin:0"><span>Tienes la última versión de DAWning:</span> <b translate="no">${escHtml(DAWNING_VERSION)}</b>.</div>`, [['Entendido', closeModal, true]]);
    return;
  }
  if (!aMano && leer(CFG.claveSalta) === u.tag) return;
  /* Al abrir, no se tapa otro diálogo (recuperar la sesión, los avisos de un
     proyecto): se espera a que se cierre. */
  if (!aMano && $('#veil').classList.contains('on')) { setTimeout(() => vigiaBuscar(false), 5000); return; }
  avisar(u);
}

/* Las dos opciones de Archivo ▸ Versión (Acerca de DAWning va delante, en el menú). */
function vigiaMenu() {
  return [
    ['Buscar versión nueva…', () => vigiaBuscar(true)],
    [(encendida() ? '● ' : '   ') + T('Avisar de versiones nuevas al abrir'), () => poner(CFG.claveOn, encendida() ? '0' : null), null, null, 1],
  ];
}

/* Lo que sabe Vigía sin preguntar (para Acerca de DAWning): la última
   respuesta guardada, aunque tenga más de 20 horas. */
function vigiaEstado() {
  let u = null;
  try { u = JSON.parse(leer(CFG.claveUltima) || 'null'); } catch (e) { u = null; }
  if (!u || !u.tag) u = null;
  return { encendida: encendida(), u, nueva: !!u && vigiaComparar(u.tag, DAWNING_VERSION) > 0 };
}

const VIGIA = { version: DAWNING_VERSION, buscar: vigiaBuscar, menu: vigiaMenu, comparar: vigiaComparar, cfg: CFG,
  estado: vigiaEstado, avisar: avisar, donde: dondeSoy };

if (typeof window !== 'undefined' && !navigator.webdriver)
  window.addEventListener('load', () => setTimeout(() => vigiaBuscar(false), CFG.espera), { once: true });
})(); // ── fin de los nombres propios
