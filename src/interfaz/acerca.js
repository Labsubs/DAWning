/* ============================================================================
   ACERCA DE DAWNING (17-dic-2026)
   Lo pidió Lord Labsubs: una ventana que diga qué DAWning es el que está
   abierto, para saber de un vistazo si es el último y para copiarlo en un
   aviso de fallo. Archivo ▸ Versión ▸ Acerca de DAWning… (con lo de Vigía); en
   DAWning (Mac) también en el menú de la aplicación (DAWning ▸ Acerca de
   DAWning, _mac/app/main.js, que manda 'acerca' por `alMenu`).
   · La versión es `DAWNING_VERSION` (vigia.js, `VIGIA.version`).
   · El commit y la fecha vienen del SELLO (`globalThis.DAWNING_SELLO`, la
     parte datos/generado/sello.js): lo escribe `montar.sh` en cada montaje,
     con el commit de la carpeta y si había cambios sin commitear. No va en
     git; en un commit vale vacío, y el reparto (al-commit.sh) sella su copia
     con `montaje.py sellar`. Vacío = un dawning.html sin sellar.
   · El programa (DAWning (Mac), DAWning (Chrome) o dawning.html suelto) y el
     motor que suena de verdad: el nativo, el de varios hilos o el del
     navegador (el contexto `ctx`, que puede no haber arrancado aún).
   · Lo que sabe Vigía, sin preguntar a GitHub: lo último que respondió.
   ============================================================================ */
(() => { // ── nombres propios (17-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { ACERCA: { get: () => ACERCA, enumerable: true, configurable: true } });

Object.assign(EN, {
  'Acerca de DAWning': 'About DAWning', 'Acerca de DAWning…': 'About DAWning…',
  'Versión': 'Version', 'Commit': 'Commit', 'Montado': 'Built', 'Programa': 'Program', 'Motor': 'Engine',
  'con cambios sin commitear': 'with uncommitted changes',
  'sin sello: este dawning.html no lo ha montado montar.sh': 'no stamp: this dawning.html was not built by montar.sh',
  'DAWning (Mac)': 'DAWning (Mac)', 'DAWning (Chrome)': 'DAWning (Chrome)', 'dawning.html en el navegador': 'dawning.html in the browser',
  'DAWning (Chrome) en Linux': 'DAWning (Chrome) on Linux', 'DAWning (Chrome) en Windows': 'DAWning (Chrome) on Windows',
  'nativo': 'native', 'varios hilos': 'several threads', 'el del navegador (Web Audio)': 'the browser’s (Web Audio)',
  'todavía no ha arrancado': 'not started yet', 'hilos': 'threads', 'muestras': 'samples',
  'Última versión': 'Latest version', 'el aviso al abrir está apagado': 'the notice on opening is off', 'todavía no se ha preguntado a GitHub': 'GitHub has not been asked yet',
  'Hay una versión nueva:': 'There is a new version:', 'Estás al día': 'You are up to date',
  'según GitHub el': 'according to GitHub on',
  'Copiar': 'Copy', 'Copiado': 'Copied', 'Ver la versión nueva': 'See the new version',
});
Object.assign(CATALA, {
  'Acerca de DAWning': 'Quant a DAWning', 'Acerca de DAWning…': 'Quant a DAWning…',
  'Versión': 'Versió', 'Commit': 'Commit', 'Montado': 'Muntat', 'Programa': 'Programa', 'Motor': 'Motor',
  'con cambios sin commitear': 'amb canvis sense fer commit',
  'sin sello: este dawning.html no lo ha montado montar.sh': 'sense segell: aquest dawning.html no l’ha muntat montar.sh',
  'DAWning (Mac)': 'DAWning (Mac)', 'DAWning (Chrome)': 'DAWning (Chrome)', 'dawning.html en el navegador': 'dawning.html al navegador',
  'DAWning (Chrome) en Linux': 'DAWning (Chrome) a Linux', 'DAWning (Chrome) en Windows': 'DAWning (Chrome) a Windows',
  'nativo': 'natiu', 'varios hilos': 'diversos fils', 'el del navegador (Web Audio)': 'el del navegador (Web Audio)',
  'todavía no ha arrancado': 'encara no ha arrencat', 'hilos': 'fils', 'muestras': 'mostres',
  'Última versión': 'Última versió', 'el aviso al abrir está apagado': 'l’avís en obrir està apagat', 'todavía no se ha preguntado a GitHub': 'encara no s’ha preguntat a GitHub',
  'Hay una versión nueva:': 'Hi ha una versió nova:', 'Estás al día': 'Estàs al dia',
  'según GitHub el': 'segons GitHub el',
  'Copiar': 'Copiar', 'Copiado': 'Copiat', 'Ver la versión nueva': 'Veure la versió nova',
});

/* El sello del montaje, o null si no lo hay (o viene vacío). */
function sello() {
  const s = globalThis.DAWNING_SELLO;
  return s && s.commit ? s : null;
}

const fecha = f => {
  const d = new Date(f);
  if (isNaN(d)) return String(f || '');
  try { return d.toLocaleString(IDIOMA_LOC(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
};

/* El motor que suena: [nombre, detalle]. */
function motor() {
  let c = null;
  try { c = typeof ctx !== 'undefined' ? ctx : null; } catch (e) { c = null; }
  if (!c) return [T('todavía no ha arrancado'), ''];
  const mi = c.motorInfo || {}, sr = (mi.sr || c.sampleRate) ? (mi.sr || c.sampleRate) + ' Hz' : '';
  if (c.__nativo && !c.motorWeb)
    return [T('nativo'), [mi.aparato, sr, mi.B ? mi.B + ' ' + T('muestras') : ''].filter(Boolean).join(' · ')];
  if (c.motorWeb)
    return [T('varios hilos'), [mi.hilos ? mi.hilos + ' ' + T('hilos') : '', sr].filter(Boolean).join(' · ')];
  const lat = c.baseLatency ? Math.round(c.baseLatency * 1000 * 10) / 10 + ' ms' : '';
  return [T('el del navegador (Web Audio)'), [sr, lat].filter(Boolean).join(' · ')];
}

const PROGRAMA = { mac: 'DAWning (Mac)', chrome: 'DAWning (Chrome)', html: 'dawning.html en el navegador',
  'linux-appimage': 'DAWning (Linux) · AppImage', 'linux-deb': 'DAWning (Linux) · .deb', 'linux-carpeta': 'DAWning (Linux)',
  'chrome-linux': 'DAWning (Chrome) en Linux', windows: 'DAWning (Windows)', 'chrome-windows': 'DAWning (Chrome) en Windows' };

/* Lo que sabe Vigía: [texto, hay versión nueva, lo guardado]. */
function vigia() {
  const e = VIGIA.estado();
  if (!e.encendida && !e.u) return [T('el aviso al abrir está apagado'), false, null];
  if (!e.u) return [T('todavía no se ha preguntado a GitHub'), false, null];
  const cuando = T('según GitHub el') + ' ' + fecha(e.u.t);
  if (e.nueva) return [T('Hay una versión nueva:') + ' ' + e.u.nombre + ' (' + cuando + ')', true, e.u];
  return [T('Estás al día') + ' (' + cuando + ')' + (e.encendida ? '' : ' · ' + T('el aviso al abrir está apagado')), false, e.u];
}

/* Las filas, una vez: el diálogo las pinta y «Copiar» las da en texto. */
function filas() {
  const s = sello(), m = motor(), v = vigia();
  const commit = s ? s.commit + (s.sucio ? ' · ' + T('con cambios sin commitear') : '')
    : T('sin sello: este dawning.html no lo ha montado montar.sh');
  return { v, lista: [
    ['Versión', VIGIA.version],
    ['Commit', commit],
    ...(s && s.fecha ? [['Montado', fecha(s.fecha)]] : []),
    ['Programa', T(PROGRAMA[VIGIA.donde()])],
    ['Motor', m[0] + (m[1] ? ' · ' + m[1] : '')],
    ['Última versión', v[0]],
  ] };
}

function acercaTexto() {
  return 'DAWning\n' + filas().lista.map(([k, x]) => T(k) + ': ' + x).join('\n');
}

function acercaAbrir() {
  const { v, lista } = filas();
  const tabla = lista.map(([k, x]) => `<tr><td style="padding:3px 14px 3px 0;color:var(--ink-dim);white-space:nowrap;vertical-align:top">${escHtml(k)}</td>`
    + `<td translate="no" style="padding:3px 0;user-select:text">${escHtml(x)}</td></tr>`).join('');
  modal(T('Acerca de DAWning'), `<div class="iomsg" style="margin:0;min-width:360px">
    <p style="margin:0 0 10px"><b translate="no" style="font-size:18px">DAWning</b> <span translate="no" style="color:var(--ink-dim)">${escHtml(VIGIA.version)}</span></p>
    <table style="border-collapse:collapse;font-size:12px;line-height:1.4">${tabla}</table></div>`, [
    ...(v[1] ? [['Ver la versión nueva', () => { closeModal(); VIGIA.avisar(v[2]); }]] : []),
    ['Buscar versión nueva…', () => { closeModal(); VIGIA.buscar(true); }],
    ['Copiar', () => {
      try { navigator.clipboard.writeText(acercaTexto()).then(() => toast(T('Copiado')), () => { }); } catch (e) { globalThis.calla?.(e) }
    }],
    ['Entendido', closeModal, true],
  ]);
}

const ACERCA = { abrir: acercaAbrir, texto: acercaTexto, sello };
})(); // ── fin de los nombres propios
