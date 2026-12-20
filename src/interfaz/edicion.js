/* ============================ EDICIÓN ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { leerTema, aplicarTema, colorGuardado, ponerColorEn, aplicarColor, menuColores, mandoGuardado, ponerMandoEn, aplicarMando, menuMandos });
Object.defineProperties(globalThis, { TEMAS: { get: () => TEMAS, enumerable: true, configurable: true }, TEMA: { get: () => TEMA, enumerable: true, configurable: true }, TEMA_TOKENS: { get: () => TEMA_TOKENS, enumerable: true, configurable: true }, TEMA_ACTUAL: { get: () => TEMA_ACTUAL, set: v => { TEMA_ACTUAL = v; }, enumerable: true, configurable: true }, COLORES: { get: () => COLORES, enumerable: true, configurable: true }, COLOR_ACTUAL: { get: () => COLOR_ACTUAL, set: v => { COLOR_ACTUAL = v; }, enumerable: true, configurable: true }, MANDOS: { get: () => MANDOS, enumerable: true, configurable: true }, MANDO_ACTUAL: { get: () => MANDO_ACTUAL, set: v => { MANDO_ACTUAL = v; }, enumerable: true, configurable: true } });
/* ============================================================================
   Apariencia
   Un único sitio decide el color: los tokens del CSS. Lo que se dibuja en
   canvas —piano roll, formas de onda, medidores, curvas de EQ, osciloscopio—
   no puede leer variables CSS por sí solo, así que TEMA las copia a un objeto
   plano cada vez que se cambia de tema y el dibujo consulta ese objeto.
   Así no hay dos paletas que mantener en sincronía.
   ========================================================================== */
/* EL ORDEN DE ESTA LISTA ES EL QUE SE VE. Lo eligió Lord Labsubs el
   18-sep-2026: los tres de la serie primero, del más claro al más oscuro, y
   detrás los dos que no pertenecen a ella. El menú ya NO lo invierte —lo hacía
   con `.reverse()`, así que la declaración y la pantalla decían cosas opuestas
   y había que llevar los dos órdenes en la cabeza— y `⌥⌘A` rota en éste, que
   es el único que hay.

   Y OJO CON LA CLAVE, que aquí NINGUNA se parece ya a su nombre: la izquierda
   es la clave y la derecha el nombre, y son cosas distintas. La clave es lo que
   se guarda —en `localStorage` y en el atributo `data-tema`—, la llevan las
   reglas de CSS y no cambia nunca; el nombre se renombra sin coste. Es la misma
   regla que el 15-sep-2026 dejó renombrar nueve dispositivos de golpe sin tocar
   un solo proyecto, y el 18-sep se aplicó cuatro veces: `workbench` se ve como
   **Amiga**, `claro` como **Crema** —su papel había dejado de ser un gris
   neutro el 14-sep para pasar a ser la crema de un frontal AKAI, #DED6C6—,
   `medio` como **Grafito** y `oscuro` como **Noche**.

   Y `oscuro` tiene un motivo de más para no tocarla: es el tema POR DEFECTO.
   Es el que `aplicarTema` marca QUITANDO el atributo `data-tema`, el que
   devuelve `temaGuardado()` cuando no hay nada guardado y el valor inicial de
   `TEMA_ACTUAL`. Cambiarla no sería renombrar un tema, sería dejar la
   aplicación sin tema de arranque. */
const TEMAS = { claro: 'Crema', medio: 'Grafito', oscuro: 'Noche', atari: 'Atari', workbench: 'Amiga' };
const TEMA = {};
const TEMA_TOKENS = [
  'n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9',
  /* La tinta va aparte de la rampa desde el 17-sep-2026, así que el canvas
     tiene que poder leerla: los rótulos que se pintan a mano —la regla de
     tiempo, los números de compás, las escalas de los medidores, los avisos
     de «sin puntos» o «EQ EN BYPASS»— son letras y les toca el mismo color
     que a las del DOM. Con `TEMA.n6` se quedaban en el gris viejo. */
  'ink', 'ink-med', 'ink-dim', 'ink-faint',
  'bisel', 'maxc', 'glow-maxc', 'sobre-acento', 'sobre-rojo',
  'amber', 'amber-hi', 'amber-lo', 'amber-tx', 'aviso',
  'cyan', 'cyan-hi', 'cyan-lo', 'cyan-tx',
  'acid', 'lcd', 'red', 'red-hi', 'red-lo', 'verde', 'morado',
  'glow-amber', 'glow-cyan', 'glow-red',
  'tinte-amber', 'tinte-cyan', 'tinte-verde',
  /* Los colores de familia también: lo que se dibuja en canvas —la traza del
     osciloscopio, la nube del goniómetro, sus retículas— no puede leer `--kc`,
     que es CSS. Tiene que llegar por aquí, como todo lo demás del canvas. */
  'fam-fx', 'fam-inst', 'fam-drum', 'fam-midi', 'fam-mod', 'fam-ana', 'fam-ana-pant', 'fam-gen', 'fam-rack', 'fam-plug',
  'tinte-fam-fx', 'tinte-fam-inst', 'tinte-fam-drum', 'tinte-fam-midi', 'tinte-fam-mod', 'tinte-fam-ana', 'tinte-fam-gen', 'tinte-fam-rack', 'tinte-fam-plug',
  'sombra-1', 'sombra-2', 'sombra-3', 'pantalla', 'sobre-clip',
  /* Y la familia monoespaciada: las cifras que se pintan en canvas —regla de
     tiempo, escalas de medidor, etiquetas del diagrama— son la misma voz que
     las del DOM y tienen que salir de la misma pila. Iba escrita a mano en
     diecinueve sitios y se desalineaba de `--mono` sin que nada avisara. */
  'mono'
];
function leerTema() {
  const cs = getComputedStyle(document.documentElement);
  TEMA_TOKENS.forEach(k => {
    /* El nombre en JS va sin guiones: --glow-maxc → TEMA.glowMaxc.
       El patrón sólo contemplaba letras, así que --sombra-1 se quedaba como
       TEMA['sombra-1'] y todas las lecturas de TEMA.sombra1 salían undefined:
       en canvas eso no lanza, simplemente conserva el color anterior. */
    const js = k.replace(/-([a-z0-9])/g, (m, c) => c.toUpperCase());
    TEMA[js] = cs.getPropertyValue('--' + k).trim() || '#888';
  });
}
/* Mezcla un color con transparencia sobre otro opaco. Los canvas no heredan
   fondo, así que un rgba() encima de nada se ve mal al exportar la imagen. */
function aplicarTema(nombre, silencioso) {
  const t = TEMAS[nombre] ? nombre : 'oscuro';
  if (t === 'oscuro') document.documentElement.removeAttribute('data-tema');
  else document.documentElement.setAttribute('data-tema', t);
  TEMA_ACTUAL = t;
  // el mezclador y el Lanzador pueden estar en otra ventana, y allí el atributo también manda
  ventanasHijas().forEach(w => {
    try {
      const de = w.document.documentElement;
      if (t === 'oscuro') de.removeAttribute('data-tema'); else de.setAttribute('data-tema', t);
      ponerColorEn(de);
    } catch (e) { globalThis.calla?.(e) }
  });
  try { localStorage.setItem('dawning.tema', t); } catch (e) { globalThis.calla?.(e) }
  leerTema();
  applyMeterColors();
  if (typeof renderAll === 'function') { renderAll(); repintarYa(); }
  if (typeof drawKeys === 'function') drawKeys();
  if (typeof PANEL_DRAW !== 'undefined') PANEL_DRAW.forEach(f => { try { f(); } catch (e) { globalThis.calla?.(e) } });
  if (!silencioso) toast(T('Apariencia: ') + T(TEMAS[t]));
}
let TEMA_ACTUAL = 'oscuro';
/* COLOR GLOBAL (ver el bloque del CSS). `m` es la muestra del menú en cada
   tema —la misma cifra que el `--amber` de su regla—. El menú los enseña en
   orden ALFABÉTICO del idioma puesto (`menuColores`, desde el 22-nov-2026,
   que entró el Acero); el orden de aquí no se ve. */
const COLORES = {
  naranja:  { n: 'Naranja',  m: { oscuro: '#E86A33', medio: '#E86A33', claro: '#C1620F' } },
  amarillo: { n: 'Amarillo', m: { oscuro: '#DDAC00', medio: '#DDAC00', claro: '#977500' } },
  verde:    { n: 'Verde',    m: { oscuro: '#32B75E', medio: '#32B75E', claro: '#158B42' } },
  azul:     { n: 'Azul',     m: { oscuro: '#4599FE', medio: '#4599FE', claro: '#3277CB' } },
  lila:     { n: 'Lila',     m: { oscuro: '#A977EB', medio: '#A977EB', claro: '#9167C8' } },
  rosa:     { n: 'Rosa',     m: { oscuro: '#ED82B7', medio: '#ED82B7', claro: '#AF5884' } },
  rojo:     { n: 'Rojo',     m: { oscuro: '#F44266', medio: '#F44266', claro: '#D23F5B' } },
  acero:    { n: 'Acero',    m: { oscuro: '#C9CED6', medio: '#D3D8DF', claro: '#4A5260' } }
};
let COLOR_ACTUAL = 'naranja';
function colorGuardado() {
  try { const v = localStorage.getItem('dawning.color'); if (v && COLORES[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'naranja';
}
/* El atributo, en una raíz: la principal, la del mezclador suelto o la de la
   guía en otra ventana. El naranja lo QUITA, como el tema Noche. */
function ponerColorEn(de) {
  if (!de) return;
  if (COLOR_ACTUAL === 'naranja') de.removeAttribute('data-color');
  else de.setAttribute('data-color', COLOR_ACTUAL);
  /* El estilo de mandos viaja con él: los cuatro sitios que llevan el color a
     una raíz —la principal, el mezclador suelto al abrirse, al repintarse y al
     cambiar de tema— son exactamente los que tienen que llevar el estilo. */
  ponerMandoEn(de);
  ponerFaderEn(de);   // y el de los faders, por lo mismo
  ponerTirasEn(de);   // y las tiras del color de la pista
}
function colorSeAplica() { return TEMA_ACTUAL !== 'atari' && TEMA_ACTUAL !== 'workbench'; }
function aplicarColor(c, silencioso) {
  COLOR_ACTUAL = COLORES[c] ? c : 'naranja';
  try { localStorage.setItem('dawning.color', COLOR_ACTUAL); } catch (e) { globalThis.calla?.(e) }
  ponerColorEn(document.documentElement);
  // aplicarTema relee los tokens para el canvas, repinta y sincroniza el mezclador
  aplicarTema(TEMA_ACTUAL, true);
  if (!silencioso) toast(T('Color global') + ': ' + T(COLORES[COLOR_ACTUAL].n)
    + (colorSeAplica() ? '' : ' · ' + T('no se aplica en Atari ni en Amiga')));
}
function menuColores() {
  const t = TEMA_ACTUAL === 'medio' || TEMA_ACTUAL === 'claro' ? TEMA_ACTUAL : 'oscuro';
  const items = Object.keys(COLORES).sort((a, b) => T(COLORES[a].n).localeCompare(T(COLORES[b].n), IDIOMA)).map(k => [
    (COLOR_ACTUAL === k ? '● ' : '   ') + '<i class="cgm" style="background:' + COLORES[k].m[t] + '"></i>' + T(COLORES[k].n),
    () => aplicarColor(k), '', undefined, true]);
  if (!colorSeAplica()) items.push('-', 'No se aplica en Atari ni en Amiga');
  return items;
}
/* ESTILO DE MANDOS (ver el bloque del CSS). El orden es el del menú, con el de
   fábrica delante. La clave es lo que se guarda en el equipo: el nombre se
   puede cambiar, la clave no. `m` es la muestra del menú, dibujada con las
   mismas medidas que el mando de verdad y el valor a dos tercios. */
const MANDOS = {
  anillo:  { n: 'Anillo' },
  tapa:    { n: 'Tapa' },
  corona:  { n: 'Corona' },
  consola: { n: 'Consola' },
  estudio: { n: 'Estudio' }
};
let MANDO_ACTUAL = 'anillo';
function mandoGuardado() {
  try { const v = localStorage.getItem('dawning.mando'); if (v && MANDOS[v]) return v; } catch (e) { globalThis.calla?.(e) }
  return 'anillo';
}
/* RELIEVE (20-dic-2026). Los degradados y filtros SVG con los que los mandos
   tienen volumen y sombra (ver RELIEVE en el CSS de los mandos). Un `url(#…)`
   sólo encuentra lo que está en SU documento, así que van una vez en cada raíz
   —la principal y el mezclador suelto—, y por eso se ponen desde aquí. Van
   colgados de <html> y no de <body>: quien rehace el cuerpo no se los lleva.
   `userSpaceOnUse` en los filtros: con la caja del objeto, el arco del paneo
   en el centro mide cero y desaparecía. */
const RELIEVE_DEFS = '<svg id="relieve-defs" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs>'
  + '<filter id="rl-sombra" filterUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="135"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".55"/></filter>'
  + '<filter id="rl-difumina" filterUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="135"><feGaussianBlur stdDeviation="1.8"/></filter>'
  + ['rl-ranura', 'rl-ranura-luz'].map(id => {
    const luz = id === 'rl-ranura-luz';
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="135">`
      + '<feComponentTransfer in="SourceAlpha" result="inv"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>'
      + `<feGaussianBlur in="inv" stdDeviation="${luz ? 1.4 : 1.3}" result="b"/><feOffset in="b" dy="${luz ? 1.8 : 2.6}" result="o"/>`
      + `<feFlood flood-color="#000" flood-opacity="${luz ? .4 : .9}"/><feComposite in2="o" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="s"/>`
      + (luz ? '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge>'
        : '<feOffset in="b" dy="-1.6" result="o2"/><feFlood flood-color="#fff" flood-opacity=".10"/><feComposite in2="o2" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="l"/>'
          + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/><feMergeNode in="l"/></feMerge>')
      + '</filter>';
  }).join('')
  + '<linearGradient id="rl-volumen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>'
  + '<linearGradient id="rl-volumen-tapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>'
  + '<linearGradient id="rl-filo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>'
  + '</defs></svg>';
function relieveDefs(de) {
  const d = de.ownerDocument;
  if (!d || d.getElementById('relieve-defs')) return;
  de.insertAdjacentHTML('beforeend', RELIEVE_DEFS);
}
/* El de fábrica QUITA el atributo, como el naranja y como Noche. */
function ponerMandoEn(de) {
  if (!de) return;
  relieveDefs(de);
  if (MANDO_ACTUAL === 'anillo') de.removeAttribute('data-mando');
  else de.setAttribute('data-mando', MANDO_ACTUAL);
}
function aplicarMando(m, silencioso) {
  MANDO_ACTUAL = MANDOS[m] ? m : 'anillo';
  try { localStorage.setItem('dawning.mando', MANDO_ACTUAL); } catch (e) { globalThis.calla?.(e) }
  ponerMandoEn(document.documentElement);
  // es sólo CSS: no hay nada que repintar, salvo llevar el atributo al mezclador suelto
  ventanasHijas().forEach(w => { try { ponerMandoEn(w.document.documentElement); } catch (e) { globalThis.calla?.(e) } });
  if (!silencioso) toast(T('Estilo de mandos') + ': ' + T(MANDOS[MANDO_ACTUAL].n));
}
/* La muestra del menú: los colores salen de los tokens, y el de la casa hace
   de color de familia, que en un menú no hay. */
function mandoMuestra(k) {
  const pol = (a, r) => { const t = (a - 90) * Math.PI / 180; return [(50 + r * Math.cos(t)).toFixed(1), (50 + r * Math.sin(t)).toFixed(1)]; };
  const v = KNOB_A0 + 0.66 * KNOB_SWEEP, [px, py] = pol(v, 1);
  const raya = (r1, r2, col, w) => { const [a, b] = pol(v, r1), [c, d] = pol(v, r2);
    return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" style="stroke:${col};stroke-width:${w};stroke-linecap:round"/>`; };
  const ac = 'var(--amber)', trk = 'var(--knob-trk,var(--n5))';
  let s = '';
  if (k === 'anillo') s = `<path d="${knobArc(KNOB_A0, KNOB_A0 + KNOB_SWEEP, 42)}" style="fill:none;stroke:${trk};stroke-width:14;stroke-linecap:round"/>`
    + `<path d="${knobArc(KNOB_A0, v, 42)}" style="fill:none;stroke:${ac};stroke-width:14;stroke-linecap:round"/>`;
  if (k === 'tapa') s = `<path d="${knobArc(KNOB_A0, KNOB_A0 + KNOB_SWEEP, 46)}" style="fill:none;stroke:${trk};stroke-width:8"/>`
    + `<path d="${knobArc(KNOB_A0, v, 46)}" style="fill:none;stroke:${ac};stroke-width:8"/>`
    + `<circle cx="50" cy="50" r="31" style="fill:var(--panel-hi);stroke:var(--n5);stroke-width:4"/>` + raya(9, 29, 'var(--n9)', 8);
  if (k === 'corona') for (let i = 0; i <= 8; i++) { const a = KNOB_A0 + KNOB_SWEEP * i / 8, [x, y] = pol(a, 42);
    s += `<circle cx="${x}" cy="${y}" r="8" style="fill:${a <= v + .5 ? ac : trk}"/>`; }
  if (k === 'consola') s = `<circle cx="50" cy="50" r="44" style="fill:var(--knob-cuerpo)"/>`
    + `<circle cx="50" cy="50" r="24" style="fill:${ac}"/>` + raya(4, 42, 'var(--knob-raya)', 8);
  if (k === 'estudio') s = `<circle cx="50" cy="50" r="48" style="fill:var(--knob-falda);stroke:var(--knob-falda-filete);stroke-width:4"/>`
    + raya(32, 44, 'var(--knob-raya)', 8) + `<circle cx="50" cy="50" r="29" style="fill:${ac}"/>`;
  return `<i class="mnm"><svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg></i>`;
}
function menuMandos() {
  return Object.keys(MANDOS).map(k => [
    (MANDO_ACTUAL === k ? '● ' : '   ') + mandoMuestra(k) + T(MANDOS[k].n),
    () => aplicarMando(k), '', undefined, true]);
}
})(); // ── fin de los nombres propios
