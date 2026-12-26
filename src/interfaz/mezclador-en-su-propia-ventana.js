/* ============================================================================
   MEZCLADOR EN SU PROPIA VENTANA
   El mezclador se muda a una ventana aparte para dejarlo en otro monitor. NO
   es una segunda instancia de DAWning: es el MISMO nodo del DOM movido a otro
   documento. Hay un solo hilo de JS, un solo `AudioContext` y un solo proyecto,
   así que no hay nada que sincronizar entre ventanas — medido antes de
   escribirlo: al mudar el mezclador a otro documento con el DAW sonando, el
   contexto seguía en `running` y los manejadores de las tiras seguían vivos,
   porque el closure es el mismo aunque el nodo cambie de casa.

   Se usa **Document Picture-in-Picture**, que es la API hecha exactamente para
   esto: ventana siempre encima, mismo realm y el navegador devuelve el
   contenido solo al cerrarla. Pide gesto del usuario —el clic del menú lo es—
   y contexto seguro. Si no está, se dice por qué en vez de no hacer nada.

   Lo que NO se puede prometer: abrirla sola al arrancar. Una ventana sólo se
   abre desde un gesto, así que al recargar el navegador la bloquearía. Se
   recuerda que estaba fuera para marcarlo en el menú, y se abre de un clic.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mezcladorFuera, mixSeQuedoFuera, mixVolverACasa, ventanasHijas, docsTodos, ventanaEsFlotante, ventanaSincronizarRaiz, ventanaTextos, ventanaHijaMontar, abrirMezcladorFlotante, abrirMezcladorEnVentana });
Object.defineProperties(globalThis, { MIX_WIN: { get: () => MIX_WIN, set: v => { MIX_WIN = v; }, enumerable: true, configurable: true } });
/* `var` y una función declarada, a propósito: `aplicarTema()` e `irA()` los
   consultan y pueden ejecutarse durante el arranque, antes de que este bloque
   se haya evaluado. Con `let`/`const` eso es la zona muerta temporal, y ahí
   `typeof` no devuelve 'undefined': lanza. */
var MIX_WIN = null;
function mezcladorFuera() { return !!MIX_WIN; }
const MIX_RECUERDO = 'dawning.mixAparte';

function mixRecordar(v) { try { localStorage.setItem(MIX_RECUERDO, v ? '1' : '0'); } catch (e) { globalThis.calla?.(e) } }
function mixSeQuedoFuera() { try { return localStorage.getItem(MIX_RECUERDO) === '1'; } catch (e) { return false; } }

/* Devuelve el mezclador a la ventana principal. Se llama al cerrar la ventana
   —el navegador dispara `pagehide`— y también desde el menú. */
function mixVolverACasa(cerrar) {
  const w = MIX_WIN;
  if (!w) return;
  MIX_WIN = null;
  cerrarMenus();
  const n = mixNodos();
  if (n.mix && n.casa) { n.mix.classList.remove('aparte'); n.casa.appendChild(n.mix); }
  mixRecordar(false);
  irA(V.view === 'mix' ? 'mix' : V.view);
  renderAll();
  if (cerrar) { try { w.close(); } catch (e) { globalThis.calla?.(e) } }
  toast('El mezclador vuelve a la ventana principal');
}

/* ---- lo que comparten las dos ventanas sueltas ----
   El mezclador y, desde el 19-oct-2026, el Lanzador (ver EL LANZADOR EN SU
   PROPIA VENTANA) se mudan igual: el mismo estilo clonado, el mismo tema, la
   misma barrita y los mismos oyentes que en la principal se ponen una vez.
   Funciones declaradas: las consultan `aplicarTema()`, `aplicarIdioma()` y los
   menús, que pueden correr antes de que este bloque se haya evaluado. */
function ventanasHijas() {
  const l = [];
  if (MIX_WIN) l.push(MIX_WIN);
  if (LZ_WIN) l.push(LZ_WIN);
  { const w = DUSK && globalThis.DK && DK.ventanaMedidores && DK.ventanaMedidores(); if (w) l.push(w); }   // LOS MEDIDORES de DUSKing
  /* las del visor de Pd (ver Pd · EL VISOR) */
  if (typeof PDV !== 'undefined' && PDV) PDV.forEach(v => { if (v.w && !v.w.closed) l.push(v.w); });
  return l;
}
function docsTodos() {
  const l = [document];
  ventanasHijas().forEach(w => { try { if (w.document) l.push(w.document); } catch (e) { globalThis.calla?.(e) } });
  return l;
}
function ventanaEsFlotante(w) {
  return !!(w && window.documentPictureInPicture && documentPictureInPicture.window === w);
}
/* Lo que NO viaja en las etiquetas <style>: el `style` en línea del elemento
   raíz —donde vive `--mtr-grad`— y sus atributos: tema, color, mandos,
   faders, idioma. Se rehace en cada repintado y no sólo al abrir. */
function ventanaSincronizarRaiz(w) {
  try {
    const de = w.document.documentElement;
    de.style.cssText = document.documentElement.style.cssText;
    const tema = document.documentElement.getAttribute('data-tema');
    if (tema) de.setAttribute('data-tema', tema); else de.removeAttribute('data-tema');
    ponerColorEn(de);
    ponerMandoEn(de);
    ponerFaderEn(de);
    de.lang = IDIOMA;
  } catch (e) { globalThis.calla?.(e) }
}
/* Los textos de la barrita, con el idioma de ahora (los llama también
   `aplicarIdioma`). `o` es lo que se le pasó a `ventanaHijaMontar`. */
function ventanaTextos(w) {
  if (w && w._pdv) { pdvTextos(w._pdv); return; }
  const o = w && w._vh; if (!o) return;
  const d = w.document;
  d.title = T(o.titulo);
  const bar = d.getElementById(o.barra); if (!bar) return;
  const tt = bar.querySelector('.tt'); if (tt) tt.textContent = T(o.rotulo);
  const fs = bar.querySelector('[data-fs]');
  if (fs) fs.textContent = T(d.fullscreenElement ? 'SALIR DE PANTALLA COMPLETA' : 'PANTALLA COMPLETA');
  const h = bar.querySelector('[data-home]'); if (h) h.textContent = T('DEVOLVER');
}
/* Prepara el documento de una ventana suelta y devuelve su documento:
   `o` = {titulo, rotulo, barra (el id de la barrita), modo ('ventana' o
   'flotante'), devolver}. */
function ventanaHijaMontar(w, o) {
  const d = w.document;
  w._vh = o;
  /* El estilo se CLONA: el archivo es uno solo y sus reglas viven en etiquetas
     <style>. Y detrás va el `style` en línea de <html>, que es donde vive
     `--mtr-grad`: sin él las columnas del medidor caen al color del fondo y la
     barra no se ve aunque la cifra de pico se mueva. Pasó, y se tardó en verlo
     precisamente porque todo lo demás funcionaba. */
  [...document.querySelectorAll('style')].forEach(s => d.head.appendChild(s.cloneNode(true)));
  ventanaSincronizarRaiz(w);
  d.body.style.cssText = 'margin:0;height:100vh;overflow:hidden;display:flex;flex-direction:column;'
    + 'background:var(--fondo,var(--n0));color:var(--ink)';

  // barrita: título, pantalla completa y devolver
  const bar = d.createElement('div');
  bar.id = o.barra;
  bar.innerHTML = '<span class="tt"></span>'
    + (o.modo === 'ventana' ? '<button data-fs></button>' : '')
    + '<button data-home></button>';
  d.body.appendChild(bar);
  const fs = bar.querySelector('[data-fs]');
  if (fs) fs.onclick = async () => {
    try {
      if (d.fullscreenElement) await d.exitFullscreen();
      else await d.documentElement.requestFullscreen();
    } catch (e) { toast(T('El navegador no deja poner esta ventana a pantalla completa: ') + ((e && e.message) || e), 7000); }
  };
  d.addEventListener('fullscreenchange', () => ventanaTextos(w));
  bar.querySelector('[data-home]').onclick = o.devolver;
  ventanaTextos(w);

  /* El teclado y el cierre de menús también tienen que existir en la hija: sin
     esto, con el foco en el mezclador no funciona ni la barra espaciadora. */
  d.addEventListener('keydown', manejarTecla);
  d.addEventListener('keydown', teclaMenu, true);
  d.addEventListener('mousedown', cerrarMenusSiFuera);
  vigilarEstados(d);
  autoVerOyentes(d);
  restaurable.soltar(d);
  pistaElegidaOyente(d);
  enlaceOyente(d);
  devElegidoOyente(d);
  return d;
}

/* Prepara el documento de la ventana con el mezclador dentro. */
function mixMontarEn(w, modo) {
  const d = ventanaHijaMontar(w, { titulo: 'Mezclador · DAWning', rotulo: 'MEZCLADOR', barra: 'mixbar', modo,
    devolver: () => mixVolverACasa(true) });
  const n = mixNodos();
  d.body.appendChild(n.mix);
  n.mix.classList.add('aparte', 'active');
  /* La principal se queda en el arreglo: enseñar el mezclador en las dos a la
     vez es imposible —el nodo es uno— y dejarla en una vista vacía, peor. */
  if (V.view === 'mix') irA('arr');
  renderMixer();
  applyMeterColors();
  w.addEventListener('pagehide', () => mixVolverACasa(false));
  mixBucleMedidores(w);
  mixRecordar(true);
}

/* Ventana FLOTANTE (Document Picture-in-Picture): siempre encima, pequeña y
   sin marco. Es lo cómodo para tenerla sobre el arreglo, pero el navegador NO
   la deja ir a pantalla completa ni la puedes maximizar: para eso está la
   ventana propia de aquí abajo. */
async function abrirMezcladorFlotante() {
  if (MIX_WIN) { try { MIX_WIN.focus(); } catch (e) { globalThis.calla?.(e) } return; }
  if (!window.documentPictureInPicture) {
    toast('Este navegador no sabe abrir una ventana flotante de documento. Hace falta Chrome 116 o posterior — prueba «Mezclador en ventana propia».', 8000);
    return;
  }
  /* Sólo cabe una flotante: si la ocupa el Lanzador, vuelve a casa antes. */
  const quita = ventanaEsFlotante(LZ_WIN);
  if (quita) lzVolverACasa(true);
  let w;
  try {
    w = await documentPictureInPicture.requestWindow({ width: 1180, height: 460 });
  } catch (e) {
    toast(T('No se pudo abrir la ventana flotante: ') + ((e && e.message) || e)
      + ' · ' + T('prueba «Mezclador en ventana propia»'), 9000);
    return;
  }
  MIX_WIN = w;
  mixMontarEn(w, 'flotante');
  toast(quita ? 'Mezclador en ventana flotante · sólo cabe una: el Lanzador ha vuelto a la ventana principal'
    : 'Mezclador en ventana flotante · ciérrala para devolverlo', quita ? 6000 : undefined);
}

/* Ventana PROPIA (`window.open`): una ventana del sistema como cualquier otra.
   Se puede maximizar, arrastrar al segundo monitor y poner a pantalla completa
   con el botón de la barrita. Es lo que hay que usar para un segundo monitor.
   Funciona además en cualquier origen, también en `file://`. */
function abrirMezcladorEnVentana() {
  if (MIX_WIN) { try { MIX_WIN.focus(); } catch (e) { globalThis.calla?.(e) } return; }
  const w = window.open('', 'dawningMezclador',
    'popup=yes,width=' + Math.min(1600, Math.round(screen.availWidth * 0.9))
    + ',height=' + Math.min(900, Math.round(screen.availHeight * 0.8)) + ',left=60,top=60');
  if (!w) {
    toast('El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.', 9000);
    return;
  }
  /* En una ventana recién abierta el documento puede venir a medio hacer: se
     escribe un esqueleto para tener <head> y <body> seguros antes de tocarlos. */
  try {
    if (!w.document.body) { w.document.write('<!doctype html><html><head></head><body></body></html>'); w.document.close(); }
  } catch (e) { globalThis.calla?.(e) }
  MIX_WIN = w;
  mixMontarEn(w, 'ventana');
  toast('Mezclador en ventana propia · arrástrala al otro monitor y usa PANTALLA COMPLETA');
}

function cerrarMenusSiFuera(e) {
  if (e.target.closest('#ctx') || e.target.closest('#ctxsub')) return;
  cerrarMenus();
}
/* Si la principal se recarga o se cierra, las hijas se quedan con un DOM
   muerto —y con el mezclador o el Lanzador dentro—. Se cierran con ella. */
addEventListener('pagehide', () => { ventanasHijas().forEach(w => { try { w.close(); } catch (e) { globalThis.calla?.(e) } }); });

})(); // ── fin de los nombres propios
