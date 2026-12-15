/* ============================ PRESETS · COMPARAR A/B ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { abSinInstancia, abParamsPara, abVolcar, abCambiar, abCopiar, abQuedar, abItems, abBoton });
Object.defineProperties(globalThis, { abCabe: { get: () => abCabe, enumerable: true, configurable: true } });
/* ============================================================================
   PRESETS · COMPARAR A/B
   Pedido por Lord Labsubs el 8-dic-2026 (de la comparativa con los grandes
   DAW). Cada dispositivo puede tener DOS juegos de ajustes, A y B, y pasar de
   uno a otro con un clic para oír cuál es mejor.

   EL MODELO: `dev.params` es siempre lo que suena. Mientras se compara,
   `dev.ab = { v, o, pre }`: `v` es la letra que suena ('A' o 'B'), `o` los
   parámetros de LA OTRA y `pre` el preset de la otra (lo que enseña la
   cabecera). Sin comparar, `dev.ab` no existe. Va en el proyecto y en las
   fotos de deshacer, como todo `dev`: cada paso del A/B se deshace.

   EMPEZAR: lo que suena se guarda como A y se sigue en B, una copia: no
   cambia nada de lo que se oye, y lo que se toque a partir de ahí es la B.
   PASAR: se cambian los parámetros de sitio y se vuelcan al asa viva, como
   hace deshacer (`E.refrescarParams`), sin reconstruir: el paso es
   inmediato y sin chasquido. Un dispositivo MIDI no tiene asa: el
   planificador lee sus parámetros en cada tramo.

   LO DE LA INSTANCIA no se compara, como en los presets (`PRESET_INSTANCIA`,
   y en los pads `euc` y `src`): la pista que escucha aTuna, la muestra de un
   pad, el mapa de Romplakt… se quedan como están al pasar de A a B.

   UN PLUGIN guarda su estado entero en `params.est` (base64), que el
   ayudante sólo manda cuando se toca su ventana. Antes de guardar lo que
   suena se le pide el de ahora (`abEstadoFresco`, como
   `plEstadosFrescos` al exportar), y al pasar `h.set('est', …)` se lo pone.

   UNA CADENA no compara: sus ajustes son los de los dispositivos de dentro, y
   cada uno tiene su A/B.
   ========================================================================== */
const abEs = dev => !!(dev && dev.ab && dev.ab.o);
const abCabe = dev => !!(dev && presetFicha(dev.type) && !esRack(dev.type));
const abNombre = dev => dwpEsPlugin(dev) && dev.params && dev.params.pn ? dev.params.pn : (presetFicha(dev.type) || { n: dev.type }).n;
/* Lo que se guarda de un juego: todo menos lo de la instancia. */
function abSinInstancia(dev, params) {
  const p = presetCopia(params || {});
  (PRESET_INSTANCIA[dev.type] || []).forEach(k => { delete p[k]; });
  if (p.pads && typeof p.pads === 'object')
    Object.values(p.pads).forEach(pd => { if (pd && typeof pd === 'object') PRESET_PAD_INSTANCIA.forEach(k => { delete pd[k]; }); });
  return p;
}
/* Lo que va a sonar con el juego `otro`: él, con lo de la instancia de ahora. */
function abParamsPara(dev, otro) {
  const p = presetCopia(otro || {}), viejo = dev.params || {};
  (PRESET_INSTANCIA[dev.type] || []).forEach(k => { if (viejo[k] !== undefined) p[k] = presetCopia(viejo[k]); else delete p[k]; });
  if (p.pads && typeof p.pads === 'object') {
    const vp = viejo.pads || {};
    Object.keys(p.pads).forEach(n => {
      const pd = p.pads[n]; if (!pd || typeof pd !== 'object') return;
      PRESET_PAD_INSTANCIA.forEach(k => { if (vp[n] && vp[n][k] !== undefined) pd[k] = presetCopia(vp[n][k]); else delete pd[k]; });
    });
  }
  return p;
}
/* El estado de AHORA de un plugin, antes de guardarlo como una de las dos. */
function abEstadoFresco(dev, ms) {
  if (!dwpEsPlugin(dev) || typeof manejadorDe !== 'function') return Promise.resolve(false);
  const h = manejadorDe(dev);
  if (!h || !h.node || !h.node.port) return Promise.resolve(false);
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  if (v.estado === 'error' || v.estado === 'caido') return Promise.resolve(false);
  return new Promise(res => {
    const to = setTimeout(() => { if (v.estadoEspera === fin) v.estadoEspera = null; res(false); }, ms || 1500);
    const fin = () => { clearTimeout(to); res(true); };
    v.estadoEspera = fin;
    try { h.node.port.postMessage({ o: 'estado' }); } catch (e) { clearTimeout(to); v.estadoEspera = null; res(false); }
  });
}
/* Lo que hay en `dev.params`, al sonido, sin reconstruir (como deshacer). */
function abVolcar(dev) {
  if (presetClase(dev.type) !== 'mfx') {
    const h = typeof manejadorDe === 'function' ? manejadorDe(dev) : null;
    if (h) {
      if (h.set) Object.keys(dev.params || {}).forEach(k => { try { h.set(k, dev.params[k]); } catch (e) { globalThis.calla?.(e) } });
    } else if (E && E.rebuild) E.rebuild();      // sin asa viva (congelada, recién creado): se monta de nuevo
  }
  renderAll();
}
/* Clic en el botón: empezar a comparar, o pasar a la otra. */
async function abCambiar(dev) {
  if (!abCabe(dev)) return;
  await abEstadoFresco(dev);
  const ahora = abSinInstancia(dev, dev.params), preAhora = dev.pre ? presetCopia(dev.pre) : undefined;
  if (!abEs(dev)) {
    H.push(T('{x}: comparar A/B').replace('{x}', abNombre(dev)));
    dev.ab = { v: 'B', o: ahora };
    if (preAhora) dev.ab.pre = preAhora;
    renderAll();
    toast(T('{x}: A guardada; lo que toques ahora es la B').replace('{x}', abNombre(dev)), 3500);
    return;
  }
  const otro = dev.ab, va = otro.v === 'B' ? 'A' : 'B';
  H.push(T('{x}: pasar a {y}').replace('{x}', abNombre(dev)).replace('{y}', va));
  const p = abParamsPara(dev, otro.o);
  Object.keys(dev.params).forEach(k => { delete dev.params[k]; });
  Object.assign(dev.params, p);
  if (otro.pre) dev.pre = otro.pre; else delete dev.pre;
  dev.ab = { v: va, o: ahora };
  if (preAhora) dev.ab.pre = preAhora;
  abVolcar(dev);
}
/* Lo que suena, también en la otra: las dos iguales para seguir desde ahí. */
async function abCopiar(dev) {
  if (!abEs(dev)) return;
  await abEstadoFresco(dev);
  const yo = dev.ab.v, otra = yo === 'B' ? 'A' : 'B';
  H.push(T('{x}: copiar {y} en {z}').replace('{x}', abNombre(dev)).replace('{y}', yo).replace('{z}', otra));
  dev.ab.o = abSinInstancia(dev, dev.params);
  if (dev.pre) dev.ab.pre = presetCopia(dev.pre); else delete dev.ab.pre;
  renderAll();
  toast(T('{x}: copiar {y} en {z}').replace('{x}', abNombre(dev)).replace('{y}', yo).replace('{z}', otra));
}
/* Dejar de comparar, quedándose con la letra `l`: la otra se pierde (con ⌘Z vuelve). */
async function abQuedar(dev, l) {
  if (!abEs(dev)) return;
  if (dev.ab.v !== l) await abCambiar(dev);
  if (!abEs(dev)) return;
  H.push(T('{x}: quedarse con {y}').replace('{x}', abNombre(dev)).replace('{y}', l));
  delete dev.ab;
  renderAll();
}
/* Las entradas de menú: en el botón derecho del panel y en el del botón. */
function abItems(dev) {
  if (!abCabe(dev)) return [];
  if (!abEs(dev)) return [['Comparar A/B', () => abCambiar(dev)]];
  const yo = dev.ab.v, otra = yo === 'B' ? 'A' : 'B';
  return [
    [T('Pasar a {x}').replace('{x}', otra), () => abCambiar(dev), null, null, 1],
    [T('Copiar {y} en {z}').replace('{y}', yo).replace('{z}', otra), () => abCopiar(dev), null, null, 1],
    [T('Quedarse con {x}').replace('{x}', 'A'), () => abQuedar(dev, 'A'), null, null, 1],
    [T('Quedarse con {x}').replace('{x}', 'B'), () => abQuedar(dev, 'B'), null, null, 1]
  ];
}
/* El botón de la cabecera: «A/B» apagado; comparando, la letra que suena. */
function abBoton(dev) {
  const ya = abEs(dev);
  const b = document.createElement('button');
  b.className = 'dbtn abcmp' + (ya ? ' on' : '');
  b.textContent = ya ? dev.ab.v : 'A/B';
  b.setAttribute('translate', 'no');
  b.setAttribute('aria-pressed', ya ? 'true' : 'false');
  b.title = ya
    ? T('Suena la {x}. Clic: pasar a la {y}. Botón derecho: copiar una en la otra o quedarse con una').replace('{x}', dev.ab.v).replace('{y}', dev.ab.v === 'B' ? 'A' : 'B')
    : T('Comparar A/B: guarda estos ajustes como A y sigue en B, una copia');
  b.setAttribute('aria-label', ya ? T('Comparar A/B') + ' · ' + dev.ab.v : T('Comparar A/B'));
  b.onpointerdown = e => e.stopPropagation();       // no empieza el arrastre de la cabecera
  b.onclick = e => { e.stopPropagation(); abCambiar(dev); };
  b.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); menu(e, abItems(dev)); };
  return b;
}

})(); // ── fin de los nombres propios
