/* ============================================================================
   RACKS · AGRUPAR Y DESAGRUPAR (fase 5, 16-nov-2026)
   ⌘G mete en una Cadena lo elegido en la vista Dispositivos —un panel, o
   varios seguidos de la misma lista elegidos con ⇧+clic—, en su primera rama
   y en el mismo orden, en el sitio donde estaban. Sobre el instrumento de una
   pista lo mete en una Cadena de instrumentos. ⇧⌘G sobre una Cadena de UNA
   rama la deshace: lo de dentro vuelve a su sitio, en orden (una de varias
   ramas no se puede aplanar: sus ramas suenan a la vez, no una detrás de
   otra). Los dispositivos no cambian de id, así que sus carriles siguen; lo
   que se pierde al desagrupar es la mezcla de la rama y las macros, y se avisa.
   Sin nada elegido en la vista, ⌘G sigue siendo el de los clips.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rackRangoPintar, rackRangoExtender, rackAgruparDatos, rackDesagruparDatos, rackAtajoG, renderChain });
Object.defineProperties(globalThis, { DEV_RANGO: { get: () => DEV_RANGO, set: v => { DEV_RANGO = v; }, enumerable: true, configurable: true } });
let DEV_RANGO = null;            // ids elegidos con ⇧+clic: seguidos y de la misma lista
function rackRangoPintar() {
  const tira = $('#chBody'); if (!tira) return;
  tira.querySelectorAll('[data-dev]').forEach(p =>
    p.classList.toggle('enrango', !!DEV_RANGO && DEV_RANGO.includes(p.dataset.dev)));
}
/* ⇧+clic sobre otro panel de la MISMA lista: del elegido a ése. */
function rackRangoExtender(p) {
  const tira = $('#chBody'); if (!tira || !DEV_ELEGIDO || !p) return false;
  const a = tira.querySelector('[data-dev="' + DEV_ELEGIDO + '"]');
  if (!a || a === p || ['fx', 'rfx'].indexOf(p.dataset.lista) < 0) return false;
  const misma = x => x.dataset.lista === p.dataset.lista && (x.dataset.rack || '') === (p.dataset.rack || '')
    && (x.dataset.rama || '') === (p.dataset.rama || '') && x.parentElement === p.parentElement;
  if (!misma(a)) return false;
  const lo = Math.min(+a.dataset.i, +p.dataset.i), hi = Math.max(+a.dataset.i, +p.dataset.i);
  DEV_RANGO = [...p.parentElement.children].filter(x => x.dataset && x.dataset.dev && misma(x) && +x.dataset.i >= lo && +x.dataset.i <= hi)
    .sort((x, y) => +x.dataset.i - +y.dataset.i).map(x => x.dataset.dev);
  rackRangoPintar();
  return true;
}
/* El núcleo de agrupar y desagrupar, sin vista ni deshacer: lo usan ⌘G y
   ⇧⌘G y las órdenes `agrupar` y `desagrupar` del MCP (fase 6). Comprueba
   todo ANTES de tocar nada y llama a `antes()` justo antes de cambiar el
   modelo (⌘G apila ahí su paso de deshacer; el MCP ya tiene su foto).
   Devuelve `{ rk, n, inst }` o `{ err }`. */
function rackAgruparDatos(base, ids, antes) {
  const d0 = ids && ids.length ? devPorId(base, ids[0]) : null; if (!d0) return { err: 'no_existe' };
  const w = devDonde(base, d0); if (!w) return { err: 'no_existe' };
  if (!w.lista) {
    /* El instrumento de la pista: a una Cadena de instrumentos. */
    if (ids.length > 1 || w.canal !== base || base.inst !== d0 || esRack(d0.type)) return { err: 'inst' };
    (antes || (() => { }))();
    const rk = newDevice('rackinst'); rk.ramas[0].inst = d0; base.inst = rk;
    return { rk, n: 1, inst: d0 };
  }
  if (w.lista === w.canal.midiChain) return { err: 'midi' };
  const lista = w.lista;
  const idx = ids.map(id => lista.findIndex(x => x.id === id)).sort((a, b) => a - b);
  if (idx.some(i => i < 0)) return { err: 'lista' };
  const i0 = idx[0], i1 = idx[idx.length - 1];
  if (new Set(idx).size !== idx.length || i1 - i0 + 1 !== idx.length) return { err: 'seguidos' };
  const rk = newDevice('rack');
  rk.ramas[0].chain = lista.slice(i0, i1 + 1);
  if (!rackCabe(base, lista, rk)) return { err: 'tope' };
  (antes || (() => { }))();
  lista.splice(i0, i1 - i0 + 1, rk);
  return { rk, n: i1 - i0 + 1 };
}
function rackDesagruparDatos(base, rk, antes) {
  if (!rk || !esRack(rk.type)) return { err: 'no_existe' };
  const rs = devRamas(rk);
  if (rs.length !== 1) return { err: 'ramas' };
  const rm = rs[0], w = devDonde(base, rk); if (!w) return { err: 'no_existe' };
  const pierde = (+rm.vol || 0) !== 0 || (+rm.pan || 0) !== 0 || !!rm.mute || rackAsig(rk).length > 0;
  (antes || (() => { }))();
  if (!w.lista) {
    /* Una Cadena de instrumentos: su instrumento a la pista y sus efectos
       delante de la cadena de la pista. */
    w.canal.inst = rm.inst || null;
    (w.canal.chain || (w.canal.chain = [])).unshift(...(rm.chain || []));
  } else w.lista.splice(w.i, 1, ...(rm.chain || []));
  if (P.tracks.includes(base)) autoPodar(base);       // los carriles de las macros, con ella
  return { pierde, prim: (rm.chain || [])[0] || rm.inst || null };
}
function rackAgrupar() {
  const c = curChannel(); if (!c || c.kind === 'vca' || !DEV_ELEGIDO) return false;
  const base = c.t || c;
  const ids = DEV_RANGO && DEV_RANGO.length ? DEV_RANGO : [DEV_ELEGIDO];
  const r = rackAgruparDatos(base, ids, () => H.push());
  if (r.err === 'no_existe' || r.err === 'lista' || r.err === 'seguidos') return false;   // ⇧+clic ya los elige seguidos
  if (r.err) {
    toast(r.err === 'inst' ? T('Este instrumento no se puede agrupar')
      : r.err === 'midi' ? T('Los dispositivos MIDI no se agrupan en una Cadena')
        : T('Ahí no cabe otra Cadena: pasaría de {n} niveles').replace('{n}', RACK_PROF_MAX));
    return true;
  }
  DEV_RANGO = null; DEV_ELEGIDO = r.rk.id;
  E.rehacerCadenas(); renderAll();
  toast(r.inst ? T('{x} en una Cadena de instrumentos').replace('{x}', INSTS[r.inst.type] ? INSTS[r.inst.type].n : r.inst.type)
    : T('{n} dispositivo(s) en una Cadena').replace('{n}', r.n));
  return true;
}
function rackDesagrupar(rk) {
  const c = curChannel(); if (!c || !rk || !esRack(rk.type)) return false;
  const r = rackDesagruparDatos(c.t || c, rk, () => H.push());
  if (r.err === 'ramas') { toast(T('Sólo se desagrupa una Cadena de una rama: sus ramas suenan a la vez, no una detrás de otra'), 5000); return true; }
  if (r.err) return false;
  DEV_RANGO = null; DEV_ELEGIDO = r.prim ? r.prim.id : null;
  E.rehacerCadenas(); renderAll();
  toast(r.pierde ? T('Cadena desagrupada: la mezcla de la rama y las macros se pierden') : T('Cadena desagrupada'));
  return true;
}
/* ⌘G y ⇧⌘G: con algo elegido en la vista Dispositivos, son de ella. */
function rackAtajoG(e) {
  if (!DEV_ELEGIDO) return false;
  const c = curChannel(); if (!c) return false;
  if (!e.shiftKey) return rackAgrupar();
  const d = devPorId(c.t || c, DEV_ELEGIDO);
  if (d && esRack(d.type)) return rackDesagrupar(d);
  toast(T('Elige una Cadena para desagruparla'));
  return true;
}

/* LOS PANELES DE UN CANAL. Quien los hace: la vista Dispositivos, y las ventanas
   de efecto, que enseñan uno solo, fuera de la tira (`suelto`: el id de ése): ahí
   la cabecera no lo arrastra por la cadena, y el que está en una ventana deja en
   su sitio nada más que el hueco (un panel busca sus lienzos por el id del
   dispositivo, así que no puede estar dos veces en la página). Cuelga de
   `renderChain` para no ser otro nombre global. */
function chPaneles(ch, suelto) {
  const enVentana = dv => dv.id !== suelto && DK.vent.tiene(dv.id);
  const chain = ch.chain, t = ch.kind === 'trk' ? ch.t : null;
  /* TRES filas, siempre. No se calcula del alto disponible y no se vuelve a
     medir después: la disposición de un dispositivo no depende del tamaño de
     la ventana, igual que no depende de él la de Raids ni la del Labstrip.
     Antes sí dependía —`ajustarRejillas()` medía el panel ya construido y
     convergía al mayor número de filas que cupiera—, y el resultado era que
     estirar la vista Dispositivos recolocaba los mandos del Reverb y del Delay:
     medido, el Delay pasaba de 3 filas y 240 px de ancho a 5 filas y 196, y a
     7 filas si se estiraba más. Un mando que se mueve de sitio solo no se
     puede aprender dónde está.
     Tres es lo que cabía a la altura por omisión, que es la que hay que
     respetar: 3·62 + 2·6 = 198 px de rejilla más 88 de cromo son 286, y el
     cuerpo del panel mide 324 a esa altura. */
  const filas = FILAS_GENERICO;

  const panel = (dev, defs, isInst, kind, listaRama) => {
    const esMidi = kind === 'midi';
    const meta = (esMidi ? MIDIFX : isInst ? INSTS : DEVICES)[dev.type] || { n: dev.type };
    /* Uno de dentro de una Cadena (`kind` 'rama') vive en la lista de su rama. */
    const lista = kind === 'rama' || (esMidi && listaRama) ? listaRama : esMidi ? (t.midiChain || []) : chain;
    /* Un panel por SECCIONES no lleva relleno en el cuerpo: sus secciones
       traen el suyo. Lo decía sólo `custom`, y HarmOSC —el único instrumento
       que sale de `HLAYOUT` sin esa marca— se llevaba los 9 px de arriba y
       los 9 de abajo del panel genérico: 18 px más alto que Raids, y el panel
       de detalle crecía para caberlo y ya no volvía. Ahora lo decide también
       cómo se dibuja: todo instrumento de `HLAYOUT` es de secciones. */
    /* Y todo lo que tenga `layout` —el Mixtronium entre los instrumentos, y
       los efectos y los dispositivos MIDI que salen de `hPanel`— también.
       Hasta el 4-oct-2026 los efectos se quedaban fuera: LeFou, ModMax y
       PeakMod medían 18 px más que Raids con las tres secciones dentro de sus
       234 —lo vio Lord Labsubs, con los rótulos de sección 8 px por debajo de
       los del instrumento de al lado—, y MArps, Resonix y EQDyn también se
       pasaban. `layout` es exactamente la rama que dibuja con `hPanel`. */
    const ancho = !!meta.custom || !!meta.layout || (isInst && !!HLAYOUT[dev.type]);
    /* La familia sale de `familiaDev()`, el mismo sitio del que sale el color
       del icono: así el panel y su icono no se pueden contradecir. */
    const p = el('div', 'dpanel fam-' + familiaDev(dev.type)
      + (ancho ? ' wide' : ' narrow') + (isInst ? ' inst' : '') + (esMidi ? ' midi' : ''));
    const ap = (k, v) => { if (esMidi) return; applyDev(dev, k, v, isInst); };

    // --- cabecera común a todos los dispositivos ---
    /* Detrás del nombre, el del preset que se le cargó (banner PRESETS). */
    /* Con selector de presets, el nombre del preset va en él y no detrás del título.
       Si el panel está en su ventana (VENTANAS DE EFECTO), aquí queda sólo su sitio. */
    const fuera = enVentana(dev);
    const conPre = !fuera && !!presetFicha(dev.type);
    const head = el('div', 'dhead' + (conPre ? ' conpre' : ''), `${iconoDev(dev.type)}<span class="ttl">${(dev.type === 'plugin' || dev.type === 'plugininst') && dev.params && dev.params.pn ? escHtml(dev.params.pn) : meta.n}${conPre ? '' : presetRotulo(dev)}</span>`);
    if (dev.pre) head.querySelector('.ttl').title = meta.n + ' · ' + presetNombre(dev.pre);
    /* EL ENCENDIDO VA SIEMPRE EL ÚLTIMO, en el extremo derecho de la cabecera
       (Lord Labsubs, 12-dic-2026): se crea aquí y se cuelga al final, detrás
       de plegar la Cadena y de A/B, para que esté en el mismo sitio en todos
       los dispositivos. Ver convenciones, «El encendido, a la derecha». */
    let encendido = null;
    if (!isInst) {
      const i = lista.indexOf(dev);
      const btn = (l, t2, cls, fn, dis) => {
        const b = el('button', 'dbtn ' + (cls || ''), l);
        b.title = t2; b.disabled = !!dis; b.onclick = fn; return b;
      };
      /* ARRASTRAR LA CABECERA para reordenar. Se engancha aquí y no en el
         panel entero porque dentro hay mandos: un arrastre sobre un mando es
         girar el mando, y el gesto tiene que ser inequívoco. Los botones de la
         propia cabecera se saltan —mover, activar y eliminar siguen siendo un
         clic—. */
      if (!suelto) head.style.cursor = 'grab';
      head.onpointerdown = suelto ? null : ev => {
        if (ev.button !== 0 || ev.target.closest('button')) return;
        if (isInst) return;                 // un instrumento no tiene orden: hay uno
        if (esMidi && listaRama) return;    // el de una rama se mueve con el botón derecho
        let movido = false;
        arrastre(ev, {
          /* Con umbral: `arrastre()` sin él da el gesto por movido desde el
             primer píxel, y un clic limpio sobre la cabecera empezaba un
             arrastre de cero píxeles que dejaba la barra pintada. */
          umbral: 4,
          onMove(e2, mov) {
            if (!mov) return;
            if (!movido) {
              movido = true;
              CAB_ARRASTRE = { k: esMidi ? 'mfx' : 'fx', lista, i };
              p.classList.add('drag');
              document.body.style.cursor = 'grabbing';
            }
            /* Fuera de la Cadena, sobre otro canal (una tira del mezclador,
               una cabecera o un carril del arreglo): se marca el canal. */
            const dn = devDianaEn(e2.clientX, e2.clientY);
            devDianaMarca(dn, e2.clientY, dev);
            if (dn) chLimpiarIns(); else chPintarIns(chDonde(e2));
            document.body.style.cursor = e2.altKey ? 'copy' : 'grabbing';
          },
          /* `onEnd`, no `onUp`: es como se llama el manejador de fin en
             `arrastre()`, y una opción que no existe no da error — sencillamente
             no se llama, que es por lo que soltar no hacía nada. */
          onEnd(e2) {
            document.body.style.cursor = '';
            p.classList.remove('drag');
            devDianaMarca(null);
            if (!movido) { CAB_ARRASTRE = null; chLimpiarIns(); return; }
            const dn = devDianaEn(e2.clientX, e2.clientY);
            if (dn) {
              CAB_ARRASTRE = null; chLimpiarIns();
              devLlevar({ lista, i }, dn.idx, devDianaPos(dn, e2.clientY, dev), e2.altKey);
              return;
            }
            const d2 = chDonde(e2);
            CAB_ARRASTRE = null; chLimpiarIns();
            if (!d2 || d2.pos === null) return;
            /* Hacia una rama, o desde una: `rackLlevar`, que sabe de niveles
               (RACKS · ANIDAR). Copia con ⌥, como arriba. */
            if (d2.rama || kind === 'rama') { rackLlevar(t || { chain }, { lista, i }, d2.lista || chain, d2.pos, e2.altKey); return; }
            // ⌥ dentro de la misma cadena: una copia en el hueco
            if (e2.altKey) { devLlevar({ lista, i }, idxDeLista(lista), d2.pos, true); return; }
            /* `pos` es el hueco ANTES de quitar el dispositivo: si va hacia la
               derecha hay que descontar el hueco que él mismo deja. Sin esto,
               mover uno a la casilla de su derecha lo dejaba donde estaba. */
            let j = d2.pos > i ? d2.pos - 1 : d2.pos;
            if (j === i) return;
            H.push();
            if (esMidi) { const [x] = lista.splice(i, 1); lista.splice(j, 0, x); }
            else E.moveDevice(lista, i, j);
            renderAll();
          }
        });
      };
      /* Aquí estaban las flechas ◀ ▶, que movían de uno en uno. Fuera el
         16-sep-2026: Lord Labsubs probó el arrastre por la cabecera y hace lo
         mismo más directo, y la banda ya lleva ON/OFF y la papelera. Lo que
         hacían y el arrastre no —una ruta sin ratón— se muda al menú del botón
         derecho sobre el panel, que se abre también con la tecla de menú. */
      const chRef = mapRef(ch.t);
      /* EL BYPASS ES UN CONMUTADOR —una píldora con una bolita que se desliza—
         y no un botón que cambia de rótulo (Lord Labsubs, 6-nov-2026). Sigue
         siendo un <button>, para que lo alcance el teclado y no estorbe al
         arrastre de la cabecera, pero se anuncia como `switch` y su estado
         está en `aria-checked`: el dibujo lo pone la clase `.on`, el rótulo
         ON/OFF ya no existe.
         Y SE AUTOMATIZA, como un mando: su carril es `d:<id>:_on` (ver
         AUTO_ON). Con la grabación de automatización armada, pulsarlo escribe
         un escalón (`arecToca`); sonando un carril, el conmutador sigue lo que
         dice (`autoVerRegistrar`) sin tocar el proyecto. */
      const on = btn('', T('Activar o puentear'), 'pw fam-' + familiaDev(dev.type) + (dev.on ? ' on' : ''), () => {   // su familia, también dentro de una Cadena (RACKS · LO DE DENTRO, EN ACERO)
        H.push();
        const hacer = () => {
          const nx = !dev.on;
          dev.on = nx;
          if (!esMidi && !E.setDeviceOn(dev, nx)) E.rebuild();
          return nx;
        };
        const nx = ch && ch.t ? arecToca(ch.t, autoClave(dev, '_on'), hacer) : hacer();
        enseñaConm(!!dev.on); refreshDeviceLeds();
      });
      const enseñaConm = v => {
        if (on.classList.contains('on') !== !!v) on.classList.toggle('on', !!v);
        on.setAttribute('aria-checked', v ? 'true' : 'false');
      };
      on.setAttribute('role', 'switch');
      enseñaConm(!!dev.on);
      if (chRef) {
        mapRegistrar(on, 'boton|' + chRef + '|devOn|' + dev.id, null);
        autoVerRegistrar(on, 'param|' + chRef + '|' + autoClave(dev, '_on'), v => enseñaConm(v >= 0.5));
      }
      /* Aquí estaba la ✕ de eliminar. Fuera el 6-nov-2026: un dispositivo
         elegido se quita con ⌫/Supr (`devElegidoBorrar`) y, con ratón, con
         «Eliminar» en el menú del botón derecho sobre su panel. */
      encendido = on;
    }
    /* La cabecera de un instrumento no lleva nada más que su nombre.
       Aquí hubo un desplegable con la lista entera de instrumentos, para
       cambiar el de la pista sin salir del panel. Fuera a petición de Lord
       Labsubs, y con razón: cambiar de instrumento no es un ajuste del
       instrumento que estás mirando —se lleva por delante sus parámetros y
       sus carriles de automatización— y un desplegable dentro de su propia
       cabecera invita a tocarlo por error. El gesto sigue estando donde están
       los demás de su clase: botón derecho en la cadena, «Cambiar de
       instrumento», o arrastrar uno del navegador encima. Es el mismo camino
       que se hizo con «Añadir dispositivo…» un rato antes. */
    /* Una Cadena se pliega desde su cabecera (RACKS · PLEGAR UNA CADENA). */
    if (meta.esRack) {
      const pl = rackPlegada(dev);
      const bp = el('button', 'dbtn rkpleg', pl ? '▸' : '◂');
      bp.title = T(pl ? 'Desplegar la Cadena' : 'Plegar la Cadena');
      bp.setAttribute('aria-expanded', pl ? 'false' : 'true');
      bp.onclick = e => { e.stopPropagation(); rackPlegar(dev, !pl); };
      head.append(bp);
      if (pl) p.classList.add('rkplegada');
    }
    /* EL SELECTOR DE PRESETS, detrás del título (PRESETS · EL SELECTOR DE LA CABECERA). */
    if (conPre) head.querySelector('.ttl').after(preSelector(dev, ch));
    /* COMPARAR A/B: el botón, a la derecha del todo (PRESETS · COMPARAR A/B). */
    if (!fuera && abCabe(dev)) head.append(abBoton(dev, ch));
    if (encendido) head.append(encendido);   // el último: ver arriba
    p.appendChild(head);

    const body = el('div', 'dbody');
    p.appendChild(body);
    if (fuera) { p.classList.remove('wide'); p.classList.add('narrow', 'enventana'); body.append(DK.vent.hueco(dev)); return p; }
    DEV_EN_PANEL = dev;          // a partir de aquí los mandos son suyos

    // --- paneles propios ---
    if (isInst && dev.type === 'raids') { body.appendChild(raidsPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'modulor') { body.appendChild(modulorPanel(dev, ap)); return p; }
    if (isInst && HLAYOUT[dev.type]) { body.appendChild(hPanel(dev, defs, ap, HLAYOUT[dev.type])); return p; }
    /* `layout` puede ser una LISTA o una FUNCIÓN del dispositivo. Lo segundo
       hace falta cuando el panel cambia de forma según un mando —Revival
       enseña unos mandos u otros según el algoritmo puesto—, y se resuelve
       aquí, en el sitio por el que pasan todos, para que no haya que tocar
       `hPanel` ni repetirlo en cada dispositivo que lo necesite. El conmutador
       que decide la forma repinta la cadena desde su `hook`: un control que
       cambia lo que el panel DIBUJA repinta el panel o no existe. */
    /* Y una ficha puede además reescribir los RÓTULOS de sus mandos según el
       estado. Lo pidió EQDyn: el mismo mando es FRECUENCIA en un modo y CORTE
       en el otro, y son dos cosas distintas. Modulor ya lo hacía —sus macros
       cambian de nombre con el tipo de oscilador— pero desde su panel propio,
       que es suyo; un dispositivo genérico no tenía por dónde. Devuelve una
       lista NUEVA: tocar la de la ficha se lo llevaría por delante a todas las
       instancias del proyecto. */
    if (meta.defs) defs = meta.defs(dev, defs) || defs;
    if (meta.layout) {
      const lay = typeof meta.layout === 'function' ? meta.layout(dev) : meta.layout;
      /* `aplicar` en la ficha: lo que toca el panel pasa antes por ella, que
         decide qué más escribir. Lo usa Granulizer con las cuatro esferas a la
         vez: un mando de la A va también a la B, la C y la D. */
      const apF = meta.aplicar ? (k, v) => meta.aplicar(dev, k, v, ap) : ap;
      body.appendChild(hPanel(dev, defs, apF, lay)); return p;
    }
    if (isInst && dev.type === 'drammar') { body.appendChild(drammarPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'fmdrums') { body.appendChild(fmdPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'peakdrums') { body.appendChild(pkdPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'spsdrums') { body.appendChild(spsPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'texcel') { body.appendChild(texcelPanel(dev, ap)); return p; }
    if (isInst && dev.type === 'surgeon') { body.appendChild(surgeonPanel(dev, ap)); return p; }
    if (meta.esRack) { body.appendChild(rackPanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'strip') { body.appendChild(stripPanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'eq4') { body.appendChild(eq4Panel(dev, ap)); return p; }
    if (esMidi && dev.type === 'monitor') { body.appendChild(monitorPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'chord') { body.appendChild(chordPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'beatcells') { body.appendChild(beatCellsPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'auralbeats') { body.appendChild(auralBeatsPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'auralseq') { body.appendChild(auralSeqPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'minisq') { body.appendChild(minisqPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'reichier') { body.appendChild(reichierPanel(dev, ap)); return p; }
    if (esMidi && dev.type === 'euclidbeats') { body.appendChild(euclidBeatsPanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'oscope') { body.appendChild(oscopePanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'gonio') { body.appendChild(VECTOR.panel(dev, ap)); return p; }
    if (!isInst && dev.type === 'rta') { body.appendChild(SPEKTRA.panel(dev, ap)); return p; }
    if (!isInst && dev.type === 'lufs') { body.appendChild(lufsPanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'comp') { body.appendChild(compPanel(dev, ap)); return p; }
    if (!isInst && dev.type === 'limiter') { body.appendChild(limiterPanel(dev, ap)); return p; }

    // --- panel genérico: todo en una rejilla que fluye en columnas ---
    const grid = el('div', 'dgrid');
    grid.style.gridTemplateRows = `repeat(${filas}, ${FILA_H}px)`;
    grid.dataset.filas = filas;
    /* ¿Se ha colocado ya el botón propio del dispositivo? Con `extraEn` va
       DENTRO de una celda de la rejilla; sin él, debajo, como antes. */
    let extraPuesto = false;
    defs.filter(d => !d.hidden).forEach(d => {
      if (d.opts || d.sw) {
        /* EL RÓTULO SE CONSTRUYE, NO SE INTERPOLA. Estaba como
           `el('div','swcell', '<div class="lb">'+d.n+'</div>')`, y `el()` pasa
           por `T()` la cadena entera: la clave buscada era el fragmento de
           HTML completo y por eso ni una sola de estas etiquetas se traducía.
           Un texto traducible nunca se mete dentro de otra cadena antes de
           traducirlo. */
        const cell = el('div', 'swcell');
        const rot = el('div', 'lb', d.n);
        /* Sin la clase `sw`: aquí el botón vive dentro de un `.swcell`, que le
           pone su propia caja y el rótulo encima. */
        const b = swBoton(d, dev, ap, { cls: '' });
        /* El botón propio del dispositivo, si pide ir en ESTA celda. Lo pide
           Turing Maschina con su volcado a clip: colgaba debajo de la rejilla y
           ahí no cabe —la rejilla ya ocupa las tres filas que entran en el
           panel—, así que salía medio cortado por abajo. Lo devolvió Lord
           Labsubs. Al lado del conmutador de Groove cabe de sobra, y de paso
           los dos gestos que tienen que ver con el ritmo quedan juntos. */
        if (meta.extra && meta.extraEn === d.k && !extraPuesto) {
          const x = meta.extra(dev, ap);
          if (x) {
            /* EL RÓTULO VA CON SU CONMUTADOR, no encima de los dos. Lo pidió
               Lord Labsubs mirando Turing: «Groove» coronaba una celda que
               tenía dentro el conmutador de groove Y el volcado a clip, y el
               volcado no tiene nada que ver con el groove. El botón sigue al
               lado —ahí está bien— pero deja de caer bajo un rótulo ajeno. */
            const par = el('div', 'par');
            const izq = el('div', 'mitad');
            izq.append(rot, b);
            par.append(izq, x);
            cell.classList.add('conextra');
            cell.appendChild(par);
            grid.appendChild(cell);
            extraPuesto = true;
            return;
          }
        }
        cell.append(rot, b);
        grid.appendChild(cell);
        return;
      }
      grid.appendChild(makeKnob(
        Object.assign({}, d, { size: 34 }),
        +dev.params[d.k],
        v => { dev.params[d.k] = v; ap(d.k, v); },
        () => H.push()));
    });
    body.appendChild(grid);

    /* Extras propios de un dispositivo que por lo demás usa el panel genérico.
       Es la vía para añadirle un botón sin tener que escribirle un panel
       entero: la usa el volcado a clip de Turing Maschina. */
    if (meta.extra && !extraPuesto) { const x = meta.extra(dev, ap); if (x) body.appendChild(x); }

    return p;
  };

  /* Un dispositivo de otra versión no se puede construir, pero tampoco se
     tira: se enseña como marcador de posición para que se vea qué falta, y
     sus datos siguen en el proyecto y se vuelven a guardar intactos. */
  const panelDesconocido = dv => {
    const p = el('div', 'dev');
    p.innerHTML = `<div class="dhead"><span class="dname">${escHtml(dv.type)}</span>
      <span class="silk" style="margin-left:auto;color:var(--amber-tx)">DESCONOCIDO</span></div>
      <div class="dbody"><div class="iomsg" style="margin:0">
      Este proyecto usa un dispositivo que esta versión de DAWning no tiene.
      No suena, pero <b>no se ha perdido</b>: sus ajustes siguen guardados y volverán
      a funcionar si abres el proyecto en la versión que lo incluya.</div></div>`;
    return p;
  };
  panel.fuera = enVentana;               // el corchete de una Cadena va con su panel
  return { panel, panelDesconocido };
}
renderChain.paneles = chPaneles;

function renderChain() {
  curChannel.con(null, chPintar);        // el elegido, aunque lo pida algo de una ventana de efecto
  DK.vent.rehacer();
}
/* Con otra pestaña delante, sólo las ventanas de efecto: la vista Dispositivos
   no se ve, y al volver a ella se pinta entera. */
renderChain.sueltas = () => {
  soltarObservadores(); DEV_EN_PANEL = null; PANEL_DRAW = []; MON_PINTA.length = 0; monPodar();
  $('#chBody').innerHTML = '';
  DK.vent.rehacer();
};
/* La rueda a secas recorre en horizontal la tira, o el cuerpo de una ventana de efecto. */
function chRueda(tira) {
  tira.addEventListener('wheel', e => {
    if (e.defaultPrevented || e.shiftKey) return;      // ⇧+rueda ya lo hace el navegador
    if (tira.scrollWidth <= tira.clientWidth + 1) return;
    if (e.target.closest('.kb,select,input,textarea')) return;
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!d) return;
    const paso = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? tira.clientWidth : 1;
    tira.scrollLeft += d * paso;
    e.preventDefault();
  }, { passive: false });
}
renderChain.rueda = chRueda;
/* EL BOTÓN DERECHO SOBRE UN PANEL, sobre un corchete o sobre la tira. `raiz` es
   la tira, o el cuerpo de una ventana de efecto (`suelto`), y `c`, su canal. */
function chMenuItems(ev, c, raiz, suelto) {
  const t2 = c.kind === 'trk' ? c.t : null;
  /* El quinto elemento marca «esto es un nombre propio»: los nombres de
     dispositivo no pasan por el diccionario, ni los genéricos. */
  const orden = (reg) => Object.keys(reg)
    .sort((a, b) => reg[a].n.localeCompare(reg[b].n, 'es', { sensitivity: 'base' }));
  const meterDev = k => [DEVICES[k].n, () => {
    H.push(); const dv = newDevice(k); c.chain.push(dv); DEV_ELEGIDO = dv.id; E.rehacerCadenas(); renderAll();
  }, null, null, 1];
  /* Dos submenus y no uno: los moduladores van en la misma cadena que los
     efectos pero no son efectos, y una lista de veintitantos nombres
     mezclados obliga a leersela entera. */
  const devs = orden(DEVICES).filter(k => !esModulador(k) && !esAnalizador(k) && !esGenerador(k) && !esRack(k)).map(meterDev);
  /* La lista de una rama, desde un panel de dentro (`rfx`). */
  const base = t2 || c;
  const rkLista = (pn, midi) => {
    const rk = pn && pn.dataset.rack ? devPorId(base, pn.dataset.rack) : null;
    const rm = rk && devRamas(rk).find(r => r.id === pn.dataset.rama);
    return rm ? (midi ? rm.midiChain : rm.chain) : null;
  };
  const gens = orden(DEVICES).filter(esGenerador).map(meterDev);
  const mods = orden(DEVICES).filter(esModulador).map(meterDev);
  const anas = orden(DEVICES).filter(esAnalizador).map(meterDev);
  const items = [];
  /* Sobre una MACRO de una Cadena: renombrarla (RACKS · DOCE MACROS). */
  {
    const mk = ev.target.closest('.rkmk[data-m]');
    const pr = mk && mk.closest('.dpanel[data-dev]');
    const rkM = pr ? devPorId(base, pr.dataset.dev) : null;
    if (rkM && esRack(rkM.type)) {
      const m = +mk.dataset.m;
      items.push(['Renombrar la macro…', () => {
        const kl = raiz.querySelector('.dpanel[data-dev="' + rkM.id + '"] .rkmk[data-m="' + m + '"] .kl');
        rackRenombrarMacro(rkM, m, kl);
      }], '-');
    }
  }
  /* ASIGNAR A MACRO: sobre un mando de un dispositivo de dentro de una
     Cadena, sus ocho macros; la que ya lo mueve sale marcada y quitarla es
     el mismo gesto (banner RACKS · LAS MACROS). */
  {
    const kb = ev.target.closest('.rkcorchete .dpanel[data-dev] .kb[data-clave]');
    const pn = kb && kb.closest('.dpanel[data-dev]');
    /* Todas las Cadenas que lo contienen, de fuera a dentro: lo puede mover
       la macro de cualquiera de ellas (RACKS · ANIDAR). */
    const rks = [];
    for (let x = kb && kb.parentElement; x && x !== raiz; x = x.parentElement)
      if (x.classList.contains('rkcorchete') && x.dataset.rack) { const r0 = devPorId(base, x.dataset.rack); if (r0) rks.unshift(r0); }
    if (rks.length && pn) {
      const lane = autoClave({ id: pn.dataset.dev }, kb.dataset.clave);
      const sub2 = [];
      rks.forEach((rk, nv) => {
        const as = rackAsig(rk);
        if (rks.length > 1) { if (nv) sub2.push('-'); sub2.push([DEVICES.rack.n + ' · ' + T('nivel') + ' ' + (nv + 1), null, null, null, 1]); }
        for (let m = 0; m < RACK_MACROS; m++) {
          const ya = as.some(a => a.m === m && a.d === lane);
          const lleno = as.filter(a => a.m === m).length >= RACK_ASIG_MAX;
          sub2.push([(ya ? '✓ ' : '') + rackMacNombre(rk, m), ya ? () => rackDesasignar(rk, m, lane) : lleno ? null : () => rackAsignar(rk, m, lane), null, null, 1]);
        }
      });
      items.push(['Asignar a macro', null, null, sub2], '-');
    }
  }
  /* Si el clic cae sobre un PANEL, el menú empieza por moverlo. Es lo que
     hacían las flechas de su cabecera, y es la única forma de reordenar
     sin ratón desde que se quitaron. Los extremos salen deshabilitados,
     igual que lo estaban las flechas. */
  {
    const pan = ev.target.closest('.dpanel[data-lista]');
    const cual = pan && pan.dataset.lista;
    const li = cual === 'fx' ? c.chain : cual === 'mfx' ? (t2 && t2.midiChain) : cual === 'rfx' ? rkLista(pan) : cual === 'rmfx' ? rkLista(pan, true) : null;
    const esM = cual === 'mfx' || cual === 'rmfx';
    const i2 = pan ? +pan.dataset.i : -1;
    if (li && i2 >= 0 && i2 < li.length) {
      const mover = d2 => {
        H.push();
        const [x] = li.splice(i2, 1); li.splice(i2 + d2, 0, x);
        if (!esM) E.rehacerCadenas();
        renderAll();
      };
      /* Sin acción = deshabilitado: `llenarMenu` pinta en gris lo que no
         trae función, que es lo mismo que hacían las flechas en los
         extremos. */
      items.push(['Mover antes', i2 <= 0 ? null : () => mover(-1)]);
      items.push(['Mover después', i2 >= li.length - 1 ? null : () => mover(1)]);
      /* INTERCAMBIAR POR: el de debajo se va y en su MISMO sitio entra
         otro de su clase (ver `chIntercambiar`). La lista es la de su
         submenú de añadir —efectos, moduladores, analizadores o
         generadores; en la cadena MIDI, los dispositivos MIDI—, con el que
         ya está marcado y sin acción. El instrumento no lo lleva: para eso
         está «Cambiar de instrumento», que hace lo mismo. */
      {
        const viejo = li[i2], reg = esM ? MIDIFX : DEVICES;
        const cand = esM ? orden(MIDIFX)
          : orden(DEVICES).filter(k => chFamilia(k) === chFamilia(viejo.type));
        if (cand.length > 1) items.push(['Intercambiar por', null, null, cand.map(k => k === viejo.type
          ? ['✓ ' + reg[k].n, null, null, null, 1]
          : [reg[k].n, () => chIntercambiar(c, li, i2, k, !esM), null, null, 1])]);
      }
      /* ELIMINAR: la ruta con ratón desde que la cabecera no lleva ✕. Es
         el mismo gesto que ⌫ con el panel elegido. */
      items.push(['Eliminar', () => { devElegir(li[i2].id); devElegidoBorrar(); }]);
      /* AGRUPAR: lo elegido (con ⇧+clic, varios) en una Cadena; DESAGRUPAR, una de una rama. */
      if (!esM) {
        items.push(['Agrupar en Cadena', () => rackAgrupar()]);
        if (esRack(li[i2].type)) items.push(['Desagrupar', devRamas(li[i2]).length === 1 ? () => rackDesagrupar(li[i2]) : null]);
      }
      items.push('-');
    }
  }
  /* Y sus PRESETS: guardar, los de fábrica, los tuyos y volver a los
     valores iniciales (banner PRESETS). También sobre el instrumento,
     que no tiene «Mover». */
  {
    const pan = ev.target.closest('.dpanel[data-lista]');
    const cual = pan && pan.dataset.lista, i3 = pan ? +pan.dataset.i : -1;
    const dv0 = cual === 'fx' ? c.chain[i3] : cual === 'rfx' ? (rkLista(pan) || [])[i3] : cual === 'rmfx' ? (rkLista(pan, true) || [])[i3] : cual === 'mfx' ? (t2 && (t2.midiChain || [])[i3]) : cual === 'inst' ? (t2 && t2.inst) : null;
    const dv = dv0;                  // también una Cadena: su preset es la Cadena entera
    const pit = presetItemsPanel(dv, c);
    if (pit.length) items.push(...pit, '-');
    if (dv) items.push(...recItemsDev(dv, c), '-');       // RECETAS
    const pej = plEjecItems(dv);           // un plugin: EJECUTAR COMO
    if (pej.length) items.push(...pej, '-');
  }
  /* SU VENTANA (VENTANAS DE EFECTO): cualquiera de los que se ven, también el instrumento
     y los de dentro de una Cadena. */
  if (!suelto) {
    const pv = ev.target.closest('.dpanel[data-dev]'), dvV = pv && devPorId(base, pv.dataset.dev);
    if (dvV) items.push(DK.vent.abierta(dvV) ? ['Cerrar su ventana', () => DK.vent.quitar(dvV)] : ['Abrir su ventana', () => DK.vent.abrir(dvV)], '-');
  }
  /* CADENAS: sobre el panel de una Cadena, sobre su corchete o sobre uno de
     dentro, lo que se añade va a la rama elegida. */
  {
    const pk = ev.target.closest('.rkcorchete[data-rack], .dpanel[data-lista]')
      || (() => { const tp = ev.target.closest('.rkplegado[data-plegada]'); return tp ? tp.previousElementSibling : null; })();
    /* Sobre el panel de una Cadena —de arriba o de dentro—, ésa; sobre lo
       de dentro o un corchete, la que lo contiene. */
    let rk = null;
    const yo = pk && pk.classList.contains('dpanel') && pk.dataset.dev ? devPorId(base, pk.dataset.dev) : null;
    if (yo && esRack(yo.type)) rk = yo;
    else if (pk && pk.dataset.rack) rk = devPorId(base, pk.dataset.rack);
    const rm = rk && devRamas(rk)[rackRamaSel(rk)];
    if (rm) {
      const meterRama = k => [DEVICES[k].n, () => {
        H.push(); const dv = newDevice(k); rm.chain.push(dv); DEV_ELEGIDO = dv.id; E.rehacerCadenas(); renderAll();
      }, null, null, 1];
      const fxR = orden(DEVICES).filter(k => chFamilia(k) === 'fx').map(meterRama);
      const moR = orden(DEVICES).filter(esModulador).map(meterRama);
      const anR = orden(DEVICES).filter(esAnalizador).map(meterRama);
      /* Una Cadena de instrumentos: el instrumento de la rama. */
      if (INSTS[rk.type]) {
        const meterInstR = k => [INSTS[k].n, () => {
          H.push(); rm.inst = newDevice(k); DEV_ELEGIDO = rm.inst.id;
          if (t2) autoPodar(t2); rackPodarAsig(base); E.rebuild(); renderAll(); spsAlInsertar(rm.inst);
        }, null, null, 1];
        const ks = orden(INSTS).filter(k => !esRack(k) && familiaDev(k) !== 'plug');   // un plugin, desde el navegador
        const sintR = ks.filter(k => familiaDev(k) !== 'drum').map(meterInstR), drumR = ks.filter(k => familiaDev(k) === 'drum').map(meterInstR);
        items.push([rm.inst ? 'Cambiar el instrumento de la rama' : 'Instrumento de la rama', null, null, drumR.length ? sintR.concat(['-'], drumR) : sintR]);
        /* Y su cadena MIDI, delante del instrumento (RACKS · LA CADENA MIDI DE CADA RAMA). */
        const midiR = orden(MIDIFX).map(k => [MIDIFX[k].n, () => {
          H.push(); const dv = newDevice(k); (rm.midiChain || (rm.midiChain = [])).push(dv); DEV_ELEGIDO = dv.id; renderAll();
        }, null, null, 1]);
        items.push(['Añadir dispositivo MIDI a la rama', null, null, midiR]);
      }
      items.push(['Añadir efecto a la rama', null, null, fxR]);
      if (moR.length) items.push(['Añadir modulador a la rama', null, null, moR]);
      if (anR.length) items.push(['Añadir analizador a la rama', null, null, anR]);
      if (rackCabe(base, rm.chain || (rm.chain = []), { type: 'rack' })) items.push(['Añadir Cadena a la rama', meterRama('rack')[1]]);
      if (yo === rk && INSTS[rk.type]) items.push(['Desagrupar', devRamas(rk).length === 1 ? () => rackDesagrupar(rk) : null]);
      items.push(['Añadir rama', devRamas(rk).length >= RACK_RAMAS_MAX ? null : () => rackAñadirRama(rk)]);
      if (yo === rk) items.push([rackPlegada(rk) ? 'Desplegar la Cadena' : 'Plegar la Cadena', () => rackPlegar(rk, !rackPlegada(rk))]);
      items.push(['Quitar rama', devRamas(rk).length < 2 ? null : () => rackQuitarRama(rk, rm.id, t2)]);
      items.push('-');
    }
  }
  /* En una ventana de efecto, lo de su dispositivo y nada más: lo que sigue es del canal. */
  if (suelto) { while (items.length && items[items.length - 1] === '-') items.pop(); return items; }
  if (anas.length) items.push(['Añadir analizador', null, null, anas]);
  items.push(['Añadir efecto', null, null, devs]);
  if (mods.length) items.push(['Añadir modulador', null, null, mods]);
  if (gens.length && !DUSK) items.push(['Añadir generador', null, null, gens]);
  items.push(['Añadir Cadena', meterDev('rack')[1]]);
  if (t2 && t2.type === 'midi') {
    const meterInst = k => [INSTS[k].n, () => {
      H.push(); t2.inst = newDevice(k); DEV_ELEGIDO = t2.inst.id; autoPodar(t2); E.rehacerCadenas(); renderAll();
      spsAlInsertar(t2.inst);
    }, null, null, 1];
    /* Los sintetizadores arriba y los drums debajo de una raya: las dos
       familias del navegador, en el mismo submenú porque van al mismo
       sitio. */
    const sint = orden(INSTS).filter(k => familiaDev(k) !== 'drum' && !esRack(k) && familiaDev(k) !== 'plug').map(meterInst);   // un plugin, desde el navegador
    const drums = orden(INSTS).filter(k => familiaDev(k) === 'drum').map(meterInst);
    const insts = drums.length ? sint.concat(['-'], drums) : sint;
    /* La Cadena de instrumentos, aparte: el instrumento que hubiera pasa a
       su primera rama, así que ponerla no cambia el sonido. */
    if (!(t2.inst && esRack(t2.inst.type))) insts.push('-', [INSTS.rackinst.n, () => {
      H.push(); const viejo = t2.inst; t2.inst = newDevice('rackinst');
      if (viejo) t2.inst.ramas[0].inst = viejo;
      DEV_ELEGIDO = t2.inst.id; E.rebuild(); renderAll();
    }, null, null, 1]);
    items.push([t2.inst ? 'Cambiar de instrumento' : 'Añadir instrumento', null, null, insts]);
  }
  return items;
}
renderChain.menu = chMenuItems;

function chPintar() {
  // desconectar ANTES de vaciar: si no, los observadores sobreviven al innerHTML
  soltarObservadores();
  DEV_EN_PANEL = null;
  const box = $('#chBody'); box.innerHTML = ''; PANEL_DRAW = []; MON_PINTA.length = 0; monPodar();
  box.classList.remove('cngchain');
  const ch = curChannel();
  if (DUSK) DK.dom.disp.textContent = DK.rotuloDisp();
  if (!ch) { box.innerHTML = '<div class="iomsg">' + T(DUSK ? 'Elige un tema, el máster o la Escucha' : 'Selecciona un canal en el mezclador.') + '</div>'; return; }
  /* Un VCA no lleva cadena: es un fader. */
  if (ch.kind === 'vca') {
    box.innerHTML = '<div class="iomsg">' + T('Un VCA no lleva cadena: mueve el volumen de los canales que lo siguen.') + '</div>';
    $('#dHint').textContent = ch.name + ' · VCA';
    return;
  }
  const chain = ch.chain, t = ch.kind === 'trk' ? ch.t : null;
  $('#dHint').textContent = ch.name + (ch.kind === 'ret' ? ' · retorno' : ch.kind === 'mst' ? ' · máster' : '');
  /* Congelada: sus dispositivos no suenan; se ven apagados y no se tocan. */
  if (t && congActiva(t)) { box.classList.add('cngchain'); $('#dHint').textContent += ' · ' + T('congelada'); }
  { const cp = $('#chPista'); if (cp) cp.textContent = T('Arrastra aquí desde el navegador, o pulsa con el botón derecho'); }
  /* La tira de dispositivos se recorre en horizontal, y con un ratón normal
     eso obligaba a ⇧+rueda o a arrastrar la barra. Aquí la rueda a secas
     desplaza la cadena — pero sólo si nadie más la ha usado: los mandos
     llaman a preventDefault en su propio manejador, que corre antes por estar
     dentro, así que un giro sobre un potenciómetro sigue siendo suyo. */
  const tira = $('#chBody');
  if (tira && !tira._rueda) {
    tira._rueda = true;
    chRueda(tira);
  }

  /* Añadir se hace arrastrando del navegador o por menú contextual sobre la
     tira, a petición de Lord Labsubs: aquí había un desplegable «Añadir
     dispositivo…» de 190 px, permanentemente a la vista, para una acción que
     se hace una vez por pista. El botón derecho es donde se busca eso en
     cualquier DAW, y de paso el desplegable traducía «Filtro» a «Filter» en
     inglés, que es justo lo que no debe pasar con el nombre de un dispositivo. */
  if (tira && !tira._ctx) {
    tira._ctx = true;
    tira.addEventListener('contextmenu', ev => {
      if (ev.defaultPrevented) return;
      ev.preventDefault();
      const c = curChannel(); if (!c || c.kind === 'vca') return;
      const t2 = c.kind === 'trk' ? c.t : null;
      /* Congelada: no se le añade nada; lo que se puede hacer es descongelarla. */
      if (t2 && congActiva(t2)) { menu(ev, congItems([t2])); return; }
      menu(ev, chMenuItems(ev, c, tira, false));
    });
  }

  /* Y soltar dentro de la tira mete el dispositivo DONDE se suelta, no al
     final. Es lo que faltaba: hasta ahora se podía arrastrar del navegador a
     una pista o a una tira del mezclador —y siempre iba a la cola—, pero no a
     la vista Dispositivos, que es donde se ve el orden y donde el orden importa.
     Vale igual en la vista Arreglo y en la del Mezclador porque el panel de
     detalle es el mismo nodo en las dos, y sigue valiendo con el mezclador en
     su propia ventana: la vista Dispositivos se queda en la principal, que es donde
     está también el navegador del que sale el arrastre. */
  if (tira && !tira._soltar) {
    tira._soltar = true;
    dropTarget(tira, () => idxDeCanal(curChannel()),
      { donde: chDonde, pintar: chPintarIns, limpiar: chLimpiarIns });
  }

  const { panel, panelDesconocido } = chPaneles(ch, false);

  /* Cada panel sale de la tira sabiendo DE QUÉ LISTA es y QUÉ SITIO ocupa en
     ella. Lo usa `chDonde()` para decidir dónde entra lo que se suelta; se
     escribe aquí, al colocarlo, y no dentro de `panel()`, porque el panel de
     un dispositivo desconocido no pasa por ahí y también ocupa un sitio. */
  const marcar = (p2, lista, i, dv) => {
    p2.dataset.lista = lista; p2.dataset.i = i;
    /* El ELEGIDO (ver `devElegir`) se reconoce por el id de su dispositivo,
       que sobrevive al repintado; el índice, no. */
    if (dv && dv.id) { p2.dataset.dev = dv.id; if (dv.id === DEV_ELEGIDO) p2.classList.add('elegido'); }
    return p2;
  };
  let huecoInst = false;
  if (t && t.type === 'midi') {
    (t.midiChain || []).forEach((d, i) => box.appendChild(marcar(
      MIDIFX[d.type] ? panel(d, MIDIFX[d.type].p, false, 'midi') : panelDesconocido(d), 'mfx', i, d)));
    if (t.inst && INSTS[t.inst.type]) {
      box.appendChild(marcar(panel(t.inst, INSTS[t.inst.type].p, true), 'inst', 0, t.inst));
      /* Una Cadena de instrumentos enseña detrás, en su corchete, la rama elegida. */
      if (esRack(t.inst.type) && !panel.fuera(t.inst)) box.appendChild(rackCorchete(t.inst, panel, panelDesconocido, marcar));
    }
    else if (t.inst) box.appendChild(marcar(panelDesconocido(t.inst), 'inst', 0, t.inst));
    else { box.appendChild(marcar(huecoInstrumento(t), 'inst', 0)); huecoInst = true; }
  }
  chain.forEach((d, i) => {
    box.appendChild(marcar(DEVICES[d.type] ? panel(d, DEVICES[d.type].p, false) : panelDesconocido(d), 'fx', i, d));
    /* Una Cadena enseña detrás, en su corchete, la rama elegida. */
    if (esRack(d.type) && !panel.fuera(d)) box.appendChild(rackCorchete(d, panel, panelDesconocido, marcar));
  });
  if (!chain.length && !huecoInst && (!t || t.type !== 'midi')) box.appendChild(el('div', 'iomsg', 'Cadena vacía. Pulsa aquí con el botón derecho para añadir un dispositivo, o arrastra un efecto desde el navegador.'));
  rackMigas();
  rackRangoPintar();
  ajustarPaneles();
}

})(); // ── fin de los nombres propios
