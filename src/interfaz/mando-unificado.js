/* ============================================================================
   Mando unificado
   Un solo componente para todo DAWning: Labstrip, efectos y paneo.
   Arrastre vertical, Shift afina, rueda ajusta, doble clic vuelve al valor
   por defecto. Los parámetros bipolares pintan el arco desde el centro.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { coronaTramos, mandoPiezas, knobArc, rstRetitular, deFabrica, restaurable });
Object.defineProperties(globalThis, { KNOB_SWEEP: { get: () => KNOB_SWEEP, enumerable: true, configurable: true }, KNOB_A0: { get: () => KNOB_A0, enumerable: true, configurable: true }, RST_ARRASTRE_PREV: { get: () => RST_ARRASTRE_PREV, set: v => { RST_ARRASTRE_PREV = v; }, enumerable: true, configurable: true }, FABRICA: { get: () => FABRICA, set: v => { FABRICA = v; }, enumerable: true, configurable: true }, DEV_EN_PANEL: { get: () => DEV_EN_PANEL, set: v => { DEV_EN_PANEL = v; }, enumerable: true, configurable: true } });
const KNOB_SWEEP = 270, KNOB_A0 = -135;
/* ESTILO DE MANDOS (ver el bloque del CSS). Las piezas de los cuatro estilos
   que no son el anillo, en el mismo `viewBox` de 100 que el anillo y centradas
   en 50,50. Van todas en todos los mandos y el CSS enseña las del estilo
   puesto: así cambiar de estilo no repinta nada. Lo que GIRA va en `.m-gira`,
   que lee el ángulo de `--r`; lo que no gira —el cuerpo, la escala fija— va
   fuera. `n` es cuántos tramos tiene la Corona: 14 (quince puntos) desde 34 px
   y 12 por debajo, donde quince se tocarían.
   RELIEVE (20-dic-2026, «más profundidad»): cuatro piezas más que no giran,
   porque la luz viene siempre de arriba. `.m-volumen` va sobre el cuerpo y
   debajo de lo que gira; `.m-sombra-tapa` es la sombra de la tapa de color de
   Consola y Estudio, un círculo aparte porque un filtro puesto en algo que
   gira giraría con él; `.m-volumen-tapa` y `.m-filo` van encima de todo. Los
   degradados y filtros que usan los pone `relieveDefs` (Edición). */
function coronaTramos(size) { return size >= 34 ? 14 : 12; }
function mandoPiezas(size, bip, R) {
  const fijo = [KNOB_A0, KNOB_A0 + KNOB_SWEEP].concat(bip ? [0] : []).map(a => {
    const r = (a - 90) * Math.PI / 180;
    return `<circle class="m m-fijo" cx="${(50 + 47.5 * Math.cos(r)).toFixed(2)}" cy="${(50 + 47.5 * Math.sin(r)).toFixed(2)}" r="2.8"></circle>`;
  }).join('');
  return { antes: fijo + '<circle class="m m-cuerpo" cx="50" cy="50" r="33"></circle>',
    despues: `<circle class="m m-volumen" cx="50" cy="50" r="33"></circle>
        <circle class="m m-sombra-tapa" cx="50" cy="51.5" r="24"></circle>
        <path class="m m-corona m-pista" d="${knobArc(KNOB_A0, KNOB_A0 + KNOB_SWEEP, R)}" pathLength="${coronaTramos(size)}"></path>
        <path class="m m-corona m-luz" d=""></path>
        <g class="m m-gira">
          <circle class="m m-moleteado" cx="50" cy="50" r="37.75" pathLength="20"></circle>
          <circle class="m m-col" cx="50" cy="50" r="23.5"></circle>
          <circle class="m m-aro" cx="50" cy="50" r="18"></circle>
          <line class="m m-raya-tapa" x1="50" y1="40.76" x2="50" y2="19.64"></line>
          <circle class="m m-punto" cx="50" cy="33" r="5"></circle>
          <line class="m m-raya-cons" x1="50" y1="45" x2="50" y2="9"></line>
          <line class="m m-raya-est" x1="50" y1="19" x2="50" y2="4.75"></line>
        </g>
        <circle class="m m-volumen-tapa" cx="50" cy="50" r="23.5"></circle>
        <circle class="m m-filo" cx="50" cy="50" r="32"></circle>` };
}
function knobArc(a0, a1, r) {
  const pol = (deg) => { const a = (deg - 90) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
  if (Math.abs(a1 - a0) < 0.4) a1 = a0 + 0.4;
  const [x0, y0] = pol(a0), [x1, y1] = pol(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/* ============================================================================
   Doble clic = valor de fábrica, en TODOS los controles
   Lo tenían el fader del mezclador y los mandos giratorios, y nada más: la
   regla se aprendía y luego fallaba justo donde hacía falta —un conmutador de
   cinco posiciones, un selector, una casilla—. `restaurable()` es el único
   sitio donde se implementa el gesto: lo engancha, lo anuncia en el tooltip y
   deja el historial en una sola entrada.

   `clics` dice cuántas entradas de deshacer apila CADA clic previo del propio
   control. Un conmutador apila una por clic (clics = 1), así que al llegar el
   doble clic ya hay dos de más: se sueltan todas menos la primera, que guarda
   el estado anterior al gesto entero. Con clics = 0 —un mando, un fader, un
   campo— nadie ha apilado nada y de la historia se encarga `poner`.
   ========================================================================== */
/* Se compone con el nombre del mando delante, así que la pieza se traduce
   aparte: concatenada no casa con ninguna clave del diccionario. */
const RST_TIT = 'doble clic para restablecer';
/* Los controles FIJOS —los del marcado: barra superior, piano roll, editor de
   audio— reciben el «doble clic para restablecer» al arrancar, en el idioma de
   ese momento. `capturarMarcado` los fotografía ANTES, así que el cambio de
   idioma no veía la coletilla: o la dejaba en el idioma viejo, o —si el título
   estaba en la foto— la borraba al repintarlo. Aquí se quita la del otro
   idioma y se pone la del actual, en cada `.rst`. Lo que se construye desde JS
   ya sale bien, porque se vuelve a construir. */
function rstRetitular(raiz) {
  const actual = T(RST_TIT), otros = [RST_TIT, EN[RST_TIT]].filter(x => x && x !== actual);
  raiz.querySelectorAll('.rst').forEach(n => {
    let t = n.getAttribute('title') || '';
    otros.forEach(o => { t = t.split(' · ' + o).join('').split(o).join(''); });
    t = t.trim();
    if (t.indexOf(actual) < 0) t = t ? t + ' · ' + actual : actual;
    n.setAttribute('title', t);
  });
}
/* Un arrastre no cuenta como la primera mitad de un doble clic: sin esto, mover
   un mando y volver a pulsarlo enseguida lo restablecía sin que nadie lo
   hubiera pedido. Un solo vigilante para todos los controles, no uno por
   control: renderChain() crea decenas de mandos en cada repintado y un oyente
   por mando sería una fuga de las que ya se han pagado en este archivo. */
let RST_X = 0, RST_Y = 0, RST_ARRASTRE = false, RST_ARRASTRE_PREV = false;
addEventListener('pointerdown', e => {
  RST_ARRASTRE_PREV = RST_ARRASTRE; RST_ARRASTRE = false;
  RST_X = e.clientX; RST_Y = e.clientY;
}, true);
addEventListener('pointermove', e => {
  if (e.buttons && (Math.abs(e.clientX - RST_X) > 8 || Math.abs(e.clientY - RST_Y) > 8)) RST_ARRASTRE = true;
}, true);
/* Valores de fábrica de lo que no pertenece a ningún dispositivo —tempo,
   compás, volúmenes de bus—. Se leen del propio `newProject()` en vez de
   copiarlos aquí: si mañana el proyecto nuevo nace a otro tempo, el doble clic
   lo sigue sin que nadie se acuerde de actualizar una segunda lista. Se calcula
   la primera vez que hace falta, no al arrancar. */
let FABRICA = null;
function deFabrica(ruta) {
  if (!FABRICA) { try { FABRICA = newProject(); } catch (e) { return undefined; } }
  return ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), FABRICA);
}
function restaurable(nodo, defecto, poner, clics, opc) {
  if (!nodo) return nodo;
  clics = clics || 0; opc = opc || {};
  nodo.classList.add('rst');
  const t0 = nodo.title || '';
  const rst = T(RST_TIT);
  if (t0.indexOf(rst) < 0 && t0.indexOf(RST_TIT) < 0) nodo.title = t0 ? t0 + ' · ' + rst : rst;

  let ultimo = 0;                       // instante del último disparo
  const disparar = () => {
    const d = typeof defecto === 'function' ? defecto() : defecto;
    if (d === undefined || d === null) return false;
    const t = performance.now();
    if (t - ultimo < 350) return false; // el dblclick nativo y el detector no se suman
    ultimo = t;
    if (clics > 0) H.soltar(2 * clics - 1);   // conserva la del primer clic
    poner(d);
    soltarTras(nodo);                   // restablecer también es modificar
    return true;
  };
  nodo.addEventListener('dblclick', e => {
    if (disparar()) { e.preventDefault(); e.stopPropagation(); }
  });

  /* Segundo camino, y no es un cinturón de más: un control que llama a
     preventDefault() en pointerdown —los mandos giratorios lo hacen para que
     arrastrar no seleccione texto— NUNCA recibe el dblclick, porque el
     navegador deja de sintetizar los eventos de ratón. El gesto estaba
     anunciado en el tooltip del mando desde el principio y con un ratón de
     verdad no hacía nada; sólo funcionaba disparando el evento a mano, que es
     justo lo que no hace un usuario. Aquí se reconoce el segundo toque por
     tiempo y distancia, en fase de captura sobre el envoltorio, para poder
     cortarlo antes de que arranque un arrastre. */
  if (opc.captura) {
    let tPrev = 0, xPrev = 0, yPrev = 0;
    opc.captura.addEventListener('pointerdown', e => {
      if (opc.dentro && !(e.target.closest && e.target.closest(opc.dentro))) return;
      const t = performance.now();
      const doble = t - tPrev < 420 && Math.abs(e.clientX - xPrev) < 8 && Math.abs(e.clientY - yPrev) < 8;
      tPrev = t; xPrev = e.clientX; yPrev = e.clientY;
      if (!doble) return;
      tPrev = 0;                       // un tercer toque no vuelve a disparar
      if (RST_ARRASTRE_PREV) return;   // lo anterior fue un arrastre, no un clic
      /* stopImmediatePropagation además de stopPropagation: cuando el detector
         va sobre el propio control —un campo numérico—, lo que hay que frenar
         es el manejador de arrastre del control, que vive en el mismo nodo y se
         registró después. */
      if (disparar()) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
    }, true);
  }
  return nodo;
}

/* ---- un control tocado con el ratón se suelta ----
   Pedido por Labsubs el 25-dic-2026: mover el tempo lo dejaba con el foco, y
   hasta hacer clic fuera el teclado era suyo —`manejarTecla` no atiende a nada
   que venga de un campo, un desplegable o un deslizador—. Ahora el control devuelve el foco en cuanto se ha MODIFICADO:
     · arrastrado (campo o fader), al soltar el botón —un mando giratorio no
       coge el foco con el ratón, pero si lo tenía de Tab, también lo suelta—;
     · elegido en un desplegable o marcada una casilla, en el acto;
     · escrito, con ↵;
     · restablecido con el doble clic.
   Lo que NO lo suelta: un clic que no cambia nada —en un campo es para
   escribir— y todo lo que se haga con
   el teclado habiendo llegado con Tab o F6, que si no se perdería el sitio a
   cada flecha. Los diálogos y la guía se quedan como estaban: su foco es suyo.
   Va delegado en el documento, uno por ventana, y no en cada control: así vale
   para los que se construyen después. */
const CTL = 'input:not([type=file]), select, [role=slider]', CTL_SUYO = '#modal, #guia';
const CTL_TEXTO = n => n.tagName === 'INPUT' && !/^(range|checkbox|radio|color|button)$/.test(n.type);
const ctlValor = n => n.type === 'checkbox' ? n.checked : n.value === undefined ? n.getAttribute('aria-valuenow') : n.value;
function soltarFoco(n) {
  if (!n.isConnected || n.ownerDocument.activeElement !== n) return;
  n.blur();
  /* Dentro de la ventana de un efecto, el foco es de la ventana: Esc la cierra. */
  const v = n.closest('.dkvent'); if (v) v.focus({ preventScroll: true });
}
/* En la vuelta siguiente: con el gesto ya entregado a todos —el `change` de un
   deslizador sale después del pointerup, y el foco, después del pointerdown—. */
function soltarTras(n) { setTimeout(() => soltarFoco(n), 0); }
restaurable.soltar = doc => {
  let tocado = null, antes;           // el control que tiene el ratón, y cómo estaba al pulsarlo
  const de = t => {
    if (!t || !t.closest) return null;
    const l = t.closest('label'), n = t.closest(CTL) || (l && l.control);
    return n && n.matches(CTL) && !n.closest(CTL_SUYO) ? n : null;
  };
  doc.addEventListener('pointerdown', e => { tocado = de(e.target); antes = tocado && ctlValor(tocado); }, true);
  /* Un campo no se mira aquí: el de una escena y los de DUSKing cambian de
     texto al abrirse para escribir, y no los ha modificado nadie. */
  const arriba = () => { if (tocado && !CTL_TEXTO(tocado) && ctlValor(tocado) !== antes) soltarTras(tocado); };
  doc.addEventListener('pointerup', arriba, true);
  doc.addEventListener('pointercancel', arriba, true);
  /* `deArrastre`: el que manda `makeDrag` al soltar un campo arrastrado. Lo
     escrito no pasa por aquí: su `change` llega con ↵, o al irse el foco. */
  doc.addEventListener('change', e => {
    if (e.target === tocado && (CTL_TEXTO(tocado) ? e.deArrastre : e.isTrusted)) soltarTras(tocado);
  }, true);
  doc.addEventListener('keydown', e => {
    if (e.key === 'Tab' || e.key === 'F6') { tocado = null; return; }
    const n = e.target;
    if (e.key !== 'Enter' || e.isComposing || !n.matches || !n.matches('input') || !CTL_TEXTO(n)) return;
    /* `readOnly`: un campo de DUSKing sin abrir, donde ↵ es empezar a escribir. */
    if (n.readOnly || n.id === 'bFilter' || n.closest(CTL_SUYO)) return;
    soltarTras(n);
  }, true);
};

/* ---- de qué dispositivo es un mando ----
   Un mando no sabe de qué dispositivo es: la definición del parámetro está
   compartida entre todas las instancias, así que no se le puede colgar nada.
   Lo que sí es cierto es que los paneles se construyen de uno en uno y de
   forma síncrona, así que basta con apuntar qué dispositivo se está dibujando
   y consultarlo desde la fábrica de mandos (`mapDestDeMando`). Se pone a null
   cuando se dibuja algo que no es un dispositivo, para que un mando del
   mezclador no herede el destino del último panel. */
let DEV_EN_PANEL = null;

})(); // ── fin de los nombres propios
