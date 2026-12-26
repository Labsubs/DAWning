/* ============================================================================
   Panel horizontal genérico
   Construye un panel por secciones a partir de HLAYOUT, igual de ancho y de
   alto que los de Raids o Drammar. Sustituye a la rejilla vertical que
   obligaba a hacer scroll en los instrumentos sencillos.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { selCadLat, hPanel, mdlUltima, mdlDestinos, mdlTag, modulorPanel });
Object.defineProperties(globalThis, { MDL_MACROS: { get: () => MDL_MACROS, enumerable: true, configurable: true } });
/* El tope de ancho de los desplegables de cadena lateral: lo que mide el
   rótulo «CADENA LATERAL» de una sección (`.hpan .stitle`) en el idioma de
   ahora —SIDECHAIN en inglés, CADENA LATERAL en catalán—. Se mide una vez por
   idioma, con las fuentes ya cargadas. Lo usan todos los que eligen la pista
   que entra por la segunda entrada: Compress, el Labstrip, los plugins con
   entrada lateral y las secciones `fuente` de `hPanel` (el SEGUIDOR de Filter,
   la CLAVE de EQRes, la PORTADORA de Marps, la referencia de Align). */
const SC_ANCHO = { k: '', w: 0 };
function anchoCadLat() {
  const txt = T('CADENA LATERAL');
  if (SC_ANCHO.k === txt && SC_ANCHO.w) return SC_ANCHO.w;
  const caja = el('div', 'hpan');
  caja.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none';
  const ti = el('span', 'stitle', txt);
  ti.style.cssText = 'display:inline-block;padding:0;border:0';
  caja.appendChild(ti); document.body.appendChild(caja);
  const w = Math.ceil(ti.getBoundingClientRect().width);
  caja.remove();
  if (w && (!document.fonts || document.fonts.status === 'loaded')) { SC_ANCHO.k = txt; SC_ANCHO.w = w; }
  return w || 93;
}
/* CADENA LATERAL · GANANCIA Y FILTROS: copia invisible de lo que en la
   sección va encima de la primera fila de mandos, para que la columna de la
   cadena lateral reserve EXACTAMENTE ese alto sin medir nada (si cambia el
   CSS, el hueco cambia con él). Sin ancho: sólo presta el alto. */
function scHueco(x) {
  const c = x.cloneNode(true);
  c.removeAttribute('id');
  c.querySelectorAll('[id]').forEach(y => y.removeAttribute('id'));
  c.querySelectorAll('button,select,input,a,[tabindex]').forEach(y => { y.tabIndex = -1; });
  c.querySelectorAll('*').forEach(y => { y.style.whiteSpace = 'nowrap'; });
  c.setAttribute('aria-hidden', 'true'); c.inert = true;
  c.style.visibility = 'hidden';
  c.style.cssText += ';width:0;min-width:0;max-width:0;overflow:hidden;flex-wrap:nowrap;white-space:nowrap;'
    + 'margin-left:0;margin-right:0;padding-left:0;padding-right:0;border-left:0;border-right:0';
  return c;
}
function selCadLat(sel) {
  sel.classList.add('sclat');
  sel.style.maxWidth = anchoCadLat() + 'px';
  return sel;
}
function hPanel(dev, defs, apply, layout) {
  const byKey = {}; defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'hpan');
  /* Todos los rótulos de texto del panel, para refrescarlos JUNTOS con
     cualquier mando. Antes cada sección refrescaba sólo el suyo, y eso vale
     mientras el rótulo dependa nada más que de sus propios mandos. La barra de
     espectro de HarmOSC vive en ARMÓNICOS y la mueven además el barrido y el
     balance pares/impares, que están en otra sección: con el refresco por
     sección se quedaba enseñando un espectro que ya no era. */
  const rotulos = [];
  /* Una sección con conmutadores encima empuja sus mandos una fila hacia abajo,
     y la de al lado sin conmutadores los deja arriba: los mandos del panel no
     caen sobre la misma línea. Lo pidió Lord Labsubs mirando Flangelico, donde
     MEZCLA y NIVEL quedaban por encima de RECORRIDO y FRECUENCIA.
     La solución es reservar el hueco con la MISMA barra, vacía y sin pintar: si
     algún día cambia el alto de un `.sw`, el hueco cambia con él porque es un
     `.sw` de verdad. Una constante en píxeles se habría quedado atrás.
     Sólo se reserva si en ESTE panel hay alguna sección con barra arriba, y
     nunca en las que piden `swDer` —ésas cuelgan su barra de la primera fila
     precisamente para alinearse con las que no tienen ninguna—. */
  /* `selBarra` (11-nov-2026): el desplegable de la sección es PEQUEÑO —del alto
     de un conmutador— y va EN la barra de arriba, al lado de los conmutadores si
     los hay. Así no gasta un renglón propio ni obliga a las demás secciones a
     reservarlo. Lo pidió Lord Labsubs para Filtr, Compress y Jupiter. */
  const hayBarraArriba = layout.some(x => (x.sw && x.sw.length && !x.swDer && !x.swAbajo && !x.swFilas) || x.selBarra);
  /* `swMini`: los conmutadores de la sección van en botón FINO, 14 px en vez
     de 22. Lo pidió MyCrush, que con tres mandos en columna y el conmutador
     encima pedía 241. El hueco de las secciones sin conmutador se hace con el
     mismo botón, así que es fino sólo si TODAS las barras de arriba lo son: si
     no, alguna sección quedaría desalineada. */
  const SW_FINO = 'sw mini fino';
  const barrasArriba = layout.filter(x => x.sw && x.sw.length && !x.swDer && !x.swAbajo && !x.swFilas);
  const huecoFino = barrasArriba.length > 0 && barrasArriba.every(x => x.swMini);
  /* `swRejilla: n` (11-nov-2026): los conmutadores de la barra en una rejilla de
     n columnas —AutoPan, en dos filas—. El hueco de las secciones sin barra
     reserva entonces tantas filas como la barra más alta. */
  const filasBarra = barrasArriba.reduce((m, x) => Math.max(m, x.swRejilla ? Math.ceil(x.sw.length / x.swRejilla) : 1), 1);
  /* Y lo mismo un renglón más abajo con los DESPLEGABLES. Una sección con
     desplegable empuja sus mandos 28 px, y la de al lado sin él los deja
     arriba: en Marps, SALIDA arrancaba sus mandos donde MODULACIÓN y PORTADORA
     tenían los suyos. Se reserva el hueco con un `<select>` de verdad,
     escondido y con el mismo estilo, por la razón de siempre: una constante en
     píxeles se queda atrás el día que cambie el alto del control.
     `selector` —el «ELEGIR MOTOR…» de Modulor— no entra en la cuenta: allí
     casi todas las secciones lo llevan y las que no son las que a propósito
     empiezan más arriba. */
  const hayDesplegable = layout.some(x => (x.elige || x.fuente) && !x.selBarra);
  /* Una sección que es SÓLO filas de modulación no tiene mandos que alinear, así
     que no reserva ninguno de los dos huecos. La exención ya existía para la
     barra de conmutadores y no para el desplegable: Raids se libraba de aquél
     por no tener ningún `elige` en su panel, no por la regla. Aquí es lo que
     deja meter las ocho rutas de LeFou en UN bloque de cuatro filas —234 px
     justos, exactamente lo que mide MODULACIÓN en Raids— en vez de partirlas
     en dos secciones. */
  /* `bloque`: una pieza propia que es un bloque de modulación sin mandos —la
     rejilla de Stepper—, y por la misma razón no reserva los huecos. */
  /* `sinHueco`: una sección de sólo LFOs (la de los motores compilados) que
     tampoco reserva la barra: con tres filas de LFO y el hueco se pasaba de
     los 234 y el panel entero entraba en acordeón (Bishop, 12-dic-2026). */
  const esSoloModulacion = x => !!(x.matriz || x.rutas || x.pasos || x.bloque || x.sinHueco) && !x.rows && !x.cols;
  const ESTILO_SEL = 'width:150px;margin-bottom:3px';

  layout.forEach(secDef => {
    const s = el('div', 'sect');
    const soloModulacion = esSoloModulacion(secDef);
    s.appendChild(el('div', 'stitle', secDef.t));
    /* Lectura en texto de la sección: para mandos cuyo número no dice nada
       («0.35» no cuenta qué algoritmo está sonando). Se refresca con cada
       cambio de cualquier mando de la sección. */
    let updTag = () => {};
    if (secDef.tag) {
      const tg = el('div', 'chordtag');
      /* Se deja envolver: si no, un nombre largo («ANILLO ANALÓG. → ANILLO
         DIGITAL 40%») ensancha la sección entera y descoloca el panel. */
      tg.style.cssText = 'font:7.5px/1.35 var(--mono);letter-spacing:.1em;color:var(--kc,var(--cyan));'
        + 'text-align:center;max-width:172px;white-space:normal;margin:0 auto 2px';
      /* `tagAbajo`: al pie de la sección —la columna es flex, así que basta el
         `order`—, para que los mandos sigan a la altura de los de al lado. */
      if (secDef.tagAbajo) tg.style.cssText += ';order:99;margin:3px auto 0';
      updTag = () => tg.textContent = secDef.tag(dev);
      updTag(); rotulos.push(updTag);
      s.appendChild(tg);
    }

    /* Conmutadores de la sección. Van encima de los mandos salvo que la sección
       pida `swDer`, y entonces se guardan para colgarlos de la primera fila: es
       la única forma de que un mando quede a la misma altura que los de la
       sección de al lado teniendo un conmutador al lado. Puesto arriba, el
       conmutador empujaba el mando una línea entera hacia abajo. */
    let barDer = null, barSw = null, barAbajo = null, barAparte = null;
    /* La fila de columnas y el desplegable que va dentro de ella: los dos se
       construyen antes de saber donde van, asi que se guardan y se cuelgan
       cuando llega su sitio. Igual que `swDer` con la barra. */
    let filaCols = null, eligeEnCol = null;
    /* `swFilas`: UNA barra por fila, con el conmutador del mismo índice en
       `sw`, colgada al lado de esa fila. Es para las secciones en que cada
       fila es una cosa con su modo —el Twist de FourMS con su REALIMENTACIÓN,
       PULSAR o CRUSH—: una sola barra con los tres conmutadores juntos no
       deja ver cuál manda sobre qué mando. Lo pidió Lord Labsubs al juntar
       TWIST, WARP y CRUZADA en una sección. Cada conmutador va solo en su
       barra, así que no necesita ancho fijo: no tiene nada a su derecha. */
    let barFilas = null;
    if (secDef.swFilas && secDef.sw && secDef.sw.length) {
      barFilas = secDef.sw.map(k => {
        const bar = el('div', 'swbar'), d = byKey[k];
        if (d) bar.appendChild(swBoton(d, dev, apply, { luego: () => rotulos.forEach(f => f()) }));
        return bar;
      });
      barSw = barFilas[barFilas.length - 1];
    } else if (secDef.sw && secDef.sw.length) {
      const bar = el('div', 'swbar');
      barSw = bar;
      /* Lo propio de aquí es refrescar TODOS los rótulos de texto del panel
         después de cambiar: en cuanto un rótulo depende de un mando de otra
         sección, el refresco por sección enseña algo que ya no es. */
      /* Con más de un conmutador en la barra, todos menos el último llevan
         ANCHO FIJO: si el de la izquierda encoge al cambiar de posición, el de
         la derecha da un salto. El último no lo necesita —no tiene nada a su
         derecha— y así no ensancha la sección de balde. */
      /* `swAparte`: esos conmutadores van en una columna propia, a la
         derecha de las columnas de mandos (TAMBOR IGUAL y SIN ALTAVOZ de
         Borg); los demás, en la barra de siempre. */
      const swAp = secDef.swAparte || [], swBar = secDef.sw.filter(k => !swAp.includes(k));
      swBar.forEach((k, iSw) => {
        const d = byKey[k]; if (!d) return;
        bar.appendChild(swBoton(d, dev, apply, { ancho: iSw < swBar.length - 1, cls: secDef.swMini ? SW_FINO : undefined,
          luego: () => rotulos.forEach(f => f()) }));
      });
      if (swAp.length) {
        barAparte = el('div', 'swbar col');
        swAp.forEach(k => { const d = byKey[k]; if (d) barAparte.appendChild(swBoton(d, dev, apply, { cls: secDef.swMini ? SW_FINO : undefined, luego: () => rotulos.forEach(f => f()) })); });
      }
      /* Tres sitios para la misma barra: arriba —lo de siempre—, colgada de la
         primera fila (`swDer`) o DEBAJO de los mandos (`swAbajo`). La tercera
         la pidió Lord Labsubs para el selector de kit de BasicBeat, que a la
         derecha del Volumen ensanchaba la sección. */
      /* `swCol`: los conmutadores uno debajo de otro y del mismo ancho. Junto
         a `swDer` y una sección de `cols`, la columna ocupa el alto de todos
         los mandos en vez de estirar la primera fila (HarmOSC, 6-oct-2026). */
      if (secDef.swCol) bar.classList.add('col');
      if (secDef.swRejilla) { bar.classList.add('rejilla'); bar.style.gridTemplateColumns = 'repeat(' + secDef.swRejilla + ', auto)'; }
      /* `swAlto`: con menos filas que la barra más alta del panel, las que
         faltan se rellenan con un botón escondido en la primera columna, y los
         mandos caen a la altura de los de al lado (MEZCLADOR de Obi, un
         conmutador junto a barras de dos filas). */
      const filasEsta = secDef.swRejilla ? Math.ceil(secDef.sw.length / secDef.swRejilla) : 1;
      if (secDef.swAlto && !secDef.swDer && !secDef.swAbajo && filasEsta < filasBarra) {
        if (!secDef.swRejilla) { bar.classList.add('rejilla'); bar.style.gridTemplateColumns = 'repeat(' + secDef.sw.length + ', auto)'; }
        for (let kF = filasEsta; kF < filasBarra; kF++) {
          const h0 = el('button', huecoFino ? SW_FINO : 'sw', '·');
          h0.style.cssText = 'visibility:hidden;grid-column:1';
          h0.setAttribute('aria-hidden', 'true'); h0.tabIndex = -1;
          bar.appendChild(h0);
        }
      }
      if (secDef.swDer) barDer = bar;
      else if (secDef.swAbajo) { bar.classList.add('abajo'); barAbajo = bar; }
      else s.appendChild(bar);
    } else if (secDef.swDer && secDef.botones && secDef.botones.length) {
      /* Sin conmutadores pero con BOTONES y `swDer`: la barra de los botones
         se cuelga donde se colgaría la de los conmutadores, al lado de la
         primera fila. Debajo de los mandos sumaba 22 px, y el dado de los
         FORMANTES de Mixtronium ponía la sección en 246, por encima de los
         234 de la regla. Al lado suma ancho, que sobra. */
      barSw = el('div', 'swbar'); barDer = barSw;
    } else if (secDef.propioArriba && secDef.propio) {
      /* `propioArriba`: la pieza propia va donde iría la barra, encima de los
         mandos, y hace de hueco (los botones .FXP de Obi, 12-dic-2026). */
      const nodo = secDef.propio(dev, apply, huecoFino ? SW_FINO : 'sw');
      if (nodo) s.appendChild(nodo);
    } else if (hayBarraArriba && !soloModulacion) {
      /* Una sección que SÓLO lleva filas de modulación —la matriz de Raids o
         las rutas de LeFou— no reserva el hueco: no tiene mandos que alinear
         con los de al lado, así que la barra vacía no compraba nada y costaba
         28 px de alto — los que ponían a HarmOSC por encima de los 234 de la
         regla de Raids. */
      /* SIN CONMUTADORES se reserva el hueco, para que los mandos de esta
         sección caigan a la altura de los de la que sí los tiene. Va aquí y no
         antes por dos razones: `barSw` se declara tres líneas arriba —y `let`
         tiene zona muerta temporal, así que tocarlo antes lanza— y porque una
         barra va DETRÁS del rótulo de la sección y delante de los mandos, que
         es donde está ésta.
         Y si la sección trae BOTONES —«− QUITAR»—, el hueco ES su barra en vez
         de quedarse invisible. Si no, `botones` crea una segunda barra y la
         cuelga DEBAJO de los mandos: los mandos arrancan 22 px más arriba que
         los de al lado y el botón, 22 px más abajo. Lo enseñó la sección de
         efectos de Modulor el día que perdió su único conmutador y se quedó
         sólo con el botón de quitar —medido, los hijos salían
         `stitle · chordtag · row · swbar · note2` en vez de
         `stitle · chordtag · swbar · row · note2`—. Es la regla de siempre: un
         hueco que reserva sitio para algo se hace CON esa cosa. */
      const bar = el('div', 'swbar');
      /* Y lo mismo un desplegable que va en la barra (`dest.enBarra`): el
         TRANSITORIO de LXRDrums no tiene conmutadores y su lista va donde iría
         uno, para que sus mandos caigan a la altura de los de al lado. */
      if ((secDef.botones && secDef.botones.length) || (secDef.dest && secDef.dest.enBarra) || secDef.selBarra) {
        barSw = bar;
        /* El desplegable solo es más bajo que un conmutador: un `.sw` de verdad,
           escondido, le da a la barra el alto de las demás. */
        if (!(secDef.botones && secDef.botones.length)) {
          const h0 = el('button', huecoFino ? SW_FINO : 'sw', '·');
          h0.style.cssText = 'visibility:hidden;width:0;min-width:0;padding-left:0;padding-right:0;margin:0;border-left:0;border-right:0';
          h0.setAttribute('aria-hidden', 'true'); h0.tabIndex = -1;
          bar.appendChild(h0);
        }
      } else {
        bar.style.visibility = 'hidden';
        bar.setAttribute('aria-hidden', 'true');
        if (filasBarra > 1) { bar.classList.add('rejilla'); bar.style.gridTemplateColumns = 'auto'; }
        for (let kF = 0; kF < filasBarra; kF++) bar.appendChild(el('button', huecoFino ? SW_FINO : 'sw', '·'));
      }
      s.appendChild(bar);
    }

    /* `huecoArriba`: una sección con la barra DEBAJO (`swAbajo`) o al lado (`swDer`) reserva
       igualmente arriba el hueco de las barras de las demás, para que sus
       mandos caigan a su altura (FILTRO y ENV. FILTRO de Obi). */
    if ((secDef.swAbajo || secDef.swDer) && secDef.huecoArriba && hayBarraArriba) {
      const bar = el('div', 'swbar');
      bar.style.visibility = 'hidden';
      bar.setAttribute('aria-hidden', 'true');
      if (filasBarra > 1) { bar.classList.add('rejilla'); bar.style.gridTemplateColumns = 'auto'; }
      for (let kF = 0; kF < filasBarra; kF++) bar.appendChild(el('button', huecoFino ? SW_FINO : 'sw', '·'));
      s.appendChild(bar);
    }

    /* La barra del desplegable pequeño (`selBarra`): la de los conmutadores si
       va arriba; si no —una sección con `swAbajo` o sin conmutadores—, una
       propia, con un `.sw` escondido y sin ancho que le da el alto de las
       demás barras. */
    let barSel = null;
    if (secDef.selBarra) {
      if (barSw && barSw.parentNode === s) barSel = barSw;
      else {
        barSel = el('div', 'swbar');
        const h0 = el('button', huecoFino ? SW_FINO : 'sw', '·');
        h0.style.cssText = 'visibility:hidden;width:0;min-width:0;padding-left:0;padding-right:0;margin:0;border-left:0;border-right:0';
        h0.setAttribute('aria-hidden', 'true'); h0.tabIndex = -1;
        barSel.appendChild(h0); s.appendChild(barSel);
      }
      barSel.classList.add('consel');
    }

    /* Selector de fuente: qué otra pista alimenta la segunda entrada del
       dispositivo. En Marps es la portadora externa; el motor lo engancha en
       la misma pasada que las cadenas laterales, porque es el mismo problema:
       una fuente que puede estar declarada más abajo en la lista. */
    if (secDef.fuente) {
      /* `selPeq`: el desplegable pequeño también fuera de una barra (la
         cadena lateral de un plugin, 13-dic-2026: Lord Labsubs lo quería
         más pequeño, «para que respire mejor»). */
      const sel = el('select', barSel || secDef.selPeq ? 'num selmini' : 'num');
      if (!barSel && !secDef.selPeq) sel.style.cssText = ESTILO_SEL;
      selCadLat(sel);
      const propia = curChannel();
      /* `vacia`: el rótulo de «ninguna pista». Para un disparo es INTERNA;
         para la referencia de Align, NINGUNA. */
      const o0 = el('option', '', secDef.vacia || 'INTERNA'); o0.value = '';
      sel.appendChild(o0);
      P.tracks.concat(P.returns).forEach(t2 => {
        if (propia && t2 === propia.t) return;      // no se puede alimentar a sí mismo
        const o = el('option', '', t2.name); o.value = t2.id; sel.appendChild(o);
      });
      sel.value = dev.sc || '';
      if (sel.value !== (dev.sc || '')) sel.value = '';
      /* La nota y el aviso de INTERNA son de cada sección: la de Marps decía
         «la forma, el seguimiento y la frecuencia de abajo» también en Filtr,
         que no tiene ninguna de las tres. */
      sel.title = T(secDef.fuente) + (secDef.nota ? ' · ' + T(secDef.nota) : '');
      sel.onchange = () => {
        H.push(); dev.sc = sel.value || null; E.rehacerDev(dev); renderChain();
        toast(dev.sc ? T(secDef.fuente) + ': «' + ((P.tracks.concat(P.returns).find(x => x.id === dev.sc) || {}).name || '?') + '»'
          : T(secDef.interna || 'INTERNA'));
      };
      (barSel || s).appendChild(sel);
    }


    /* Bloque de LFOs. Por `lfoFila()`, la misma que usa Raids: aquí estaba
       copiada palabra por palabra —lo decía el comentario que había— y por eso
       tenía el mismo fallo de alto, que se arregló una vez y siguió vivo aquí.
       Así los tres caben en UNA sección. Con una sección por LFO —que es como
       estaba— el panel se pasaba de la altura de Raids, que es el techo del
       proyecto. */
    if (secDef.lfos) {
      secDef.lfos.forEach(i => {
        /* `lfoSolo`: con un único LFO, el botón dice «LFO · SENO» y no «LFO 1 ·
           SENO» —el número no distingue nada—. Lo estrenó Brigadier. */
        const f = lfoFila(dev, i, apply, byKey, { luego: () => rotulos.forEach(g => g()), solo: !!secDef.lfoSolo });
        if (f) s.appendChild(f);
      });
    }

    /* Matriz de modulación, también calcada de Raids: dos desplegables y un
       mando pequeño por ranura. Con veintiún destinos, un mando que hay que
       arrastrar a ciegas no vale —no se ve la lista, hay que ir de uno en uno
       y no se puede saltar—; el desplegable los enseña todos y agrupados. Los
       nombres y los grupos salen del descriptor del dispositivo. */
    if (secDef.matriz) {
      const M = secDef.matriz;
      /* `desde` deja partir la matriz en dos secciones sin duplicar nada: la
         primera lleva 1–4 y la segunda 5–8. Ocho filas en una sola sección se
         pasan del techo de alto, y como todas las secciones del panel se
         igualan a la más alta, eso subiría el panel entero. */
      /* `cols` reparte las ranuras a lo ANCHO. Con ocho en una columna la
         sección pide 432 px y el techo son 234; en dos columnas de cuatro,
         234 justos. Es lo que deja tener UN bloque llamado MODULACIÓN en vez
         de dos numerados que no se diferencian en nada. */
      const ncM = Math.max(1, M.cols || 1);
      let contM = s, colM = null;
      if (ncM > 1) { contM = el('div', 'row'); s.appendChild(contM); }
      const porCol = Math.ceil((M.n - (M.desde || 1) + 1) / ncM);
      for (let i = (M.desde || 1); i <= M.n; i++) {
        if (ncM > 1 && (i - (M.desde || 1)) % porCol === 0) {
          colM = el('div', 'mtxcol'); contM.appendChild(colM);
        }
        const ks = 'm' + i + 's', kd = 'm' + i + 'd', ka = 'm' + i + 'a';
        const ds = byKey[ks], dd = byKey[kd], da = byKey[ka];
        if (!ds || !dd || !da) continue;
        const r = el('div', 'modrow');
        const s1 = el('select', 's1'), s2 = el('select', 's2');
        (M.orden || ds.sw.map((_, k) => k)).forEach(k => {
          const o = el('option', '', ds.sw[k]); o.value = k;
          if (Math.round(dev.params[ks]) === k) o.selected = true;
          s1.appendChild(o);
        });
        const act = Math.round(dev.params[kd]);
        (M.grupos || [['', dd.sw.map((_, k) => k)]]).forEach(([rot, idxs]) => {
          const host = rot ? el('optgroup') : s2;
          if (rot) host.label = T(rot);
          idxs.forEach(k => {
            const o = el('option', '', dd.sw[k]); o.value = k;
            if (act === k) o.selected = true;
            host.appendChild(o);
          });
          if (rot) s2.appendChild(host);
        });
        /* El multiplicador, si la ficha lo trae (`mtxMultParam`). */
        const dm = byKey['m' + i + 'x'];
        const mu = dm ? mtxMultSel(dev, i, dm, apply, () => H.push()) : null;
        s1.onpointerdown = () => H.push(); s2.onpointerdown = () => H.push();
        s1.onchange = () => { dev.params[ks] = +s1.value; apply(ks, +s1.value); if (mu) mu.ver(); };
        s2.onchange = () => { dev.params[kd] = +s2.value; apply(kd, +s2.value); };
        restaurable(s1, () => ds.d,
          v => { H.push(); dev.params[ks] = v; s1.value = v; apply(ks, v); if (mu) mu.ver(); });
        restaurable(s2, () => dd.d,
          v => { H.push(); dev.params[kd] = v; s2.value = v; apply(kd, v); });
        r.append(s1, s2, ...(mu ? [mu.sel] : []), makeKnob(
          Object.assign({}, da, { size: 30, n: '', aria: T('Cantidad de la ranura ') + i }),
          +dev.params[ka],
          v => { dev.params[ka] = v; apply(ka, v); }, () => H.push()));
        (colM || s).appendChild(r);
      }
    }

    /* Selector de una seccion VACIA: es como se llena. Un desplegable con lo
       que se puede poner ahi y, al elegir, la seccion se convierte en eso. Es
       la pieza que hace que un modular se parezca a un modular: el panel
       arranca en blanco y se va construyendo. */
    /* Un desplegable atado a un parámetro de la sección. Es para los enumerados
       que tienen demasiadas posiciones para un botón —la regla de la casa
       manda desplegable por encima de diez, y siete girando a ciegas tampoco
       se puede usar— o para los que además son continuos, como el algoritmo de
       Marps. */
    if (secDef.elige) {
      const de = byKey[secDef.elige.k];
      /* La lista puede venir como funcion: DEVICES se construye antes que las
         tablas de nombres y pedirla en el literal reventaba el arranque. */
      const opts = typeof secDef.elige.opts === 'function'
        ? secDef.elige.opts(dev) : secDef.elige.opts;
      const selEl = de && selParam(de, dev, apply, opts, {
        cls: barSel ? 'num selmini' : 'num',
        /* EL MISMO ESTILO QUE `fuente`, y no uno parecido: con `font-size:10px`
           este medía 22 px y aquél 25, así que los mandos de las dos secciones
           caían en líneas distintas por tres píxeles. */
        /* `ancho`: el de siempre son 150 px y los nombres de los moduladores de
           PeakMod —«Wave-shape LFO · aleatorio»— no caben. Sólo cambia el
           ancho: el alto, que es lo que alinea, es el mismo. */
        estilo: barSel ? '' : secDef.elige.ancho ? ESTILO_SEL.replace('150px', secDef.elige.ancho + 'px') : ESTILO_SEL,
        titulo: T(de.n || ''),
        luego: () => rotulos.forEach(f => f())
      });
      if (selEl) { if (secDef.elige.enCol) eligeEnCol = selEl; else (barSel || s).appendChild(selEl); }
    }

    /* El hueco, en las secciones que no llevan ninguno de los dos. */
    /* Un `elige` con `enCol` no ocupa renglon, asi que la seccion que lo lleva
       tampoco pide el hueco de las demas: el hueco existe para alinear renglones
       y aqui no hay ninguno que alinear. */
    if (hayDesplegable && !secDef.elige && !secDef.fuente && !secDef.selector && !soloModulacion) {
      const hueco = el('select', 'num');
      /* Sin ancho: lo que se reserva es el ALTO. Con los 150 px del control de
         verdad, SALIDA —dos mandos apilados, 73 px— pasaba a medir 150 y el
         panel entero crecía de 462 a 526. */
      hueco.style.cssText = ESTILO_SEL + ';visibility:hidden;width:0;min-width:0;padding-left:0;padding-right:0';
      hueco.setAttribute('aria-hidden', 'true');
      hueco.tabIndex = -1;
      hueco.appendChild(el('option', '', '·'));
      s.appendChild(hueco);
    }

    if (secDef.selector) {
      const sel = el('select', 'num');
      sel.style.cssText = 'width:146px;margin-bottom:3px;font-size:10px';
      const o0 = el('option', '', secDef.selector.rot || '—'); o0.value = '';
      sel.appendChild(o0);
      secDef.selector.opts.forEach(([v, nom]) => {
        const o = el('option', '', nom); o.value = v; sel.appendChild(o);
      });
      sel.onchange = () => { if (sel.value === '') return; H.push(); secDef.selector.fn(+sel.value); };
      s.appendChild(sel);
    }

    /* Destino de una modulacion: el desplegable con la lista que devuelve el
       propio dispositivo —y que cambia sola cuando se enciende una ranura— y
       el mando de cantidad al lado. Es la misma pieza que la matriz de Raids,
       pero sin selector de origen: aqui el origen es la seccion. */
    if (secDef.dest) {
      const dd = byKey[secDef.dest.k], da = secDef.dest.amt ? byKey[secDef.dest.amt] : null;
      if (dd) {
        /* En la barra cuando la seccion ya tiene conmutadores: un oscilador
           lleva tipo, ruta y destino, y tres filas para tres controles suben el
           panel entero —todas las secciones se igualan a la mas alta—. */
        const enBarra = !!(secDef.dest.enBarra && barSw);
        const r = enBarra ? barSw : el('div', 'modrow');
        const sel = selParam(dd, dev, apply, secDef.dest.lista(dev), {
          cls: enBarra ? 'num' : 's2',
          estilo: enBarra ? 'width:124px;font-size:9.5px;padding:3px 14px 3px 5px' : 'width:118px',
          titulo: T('Destino'),
          luego: () => rotulos.forEach(f => f())
        });
        r.appendChild(sel);
        if (da) r.appendChild(makeKnob(Object.assign({}, da, { size: 30, n: '', aria: da.n }),
          +dev.params[secDef.dest.amt],
          v => { dev.params[secDef.dest.amt] = v; apply(secDef.dest.amt, v); }, () => H.push()));
        if (!enBarra) s.appendChild(r);
      }
    }

    /* La rejilla de pasos de un secuenciador de modulacion. Cada casilla es un
       mando con Push: se arrastra para el valor y se pulsa para encender o
       apagar. Va en filas de `cols`, que es lo que hace la rejilla 4x4.
       El contenedor lleva el dispositivo colgado para que `mmCabezal()` pueda
       encontrarlo sin listas aparte, igual que los visores de LeFou. */
    if (secDef.pasos) {
      const PA = secDef.pasos, nc = Math.max(1, PA.cols || 4);
      const rej = el('div', 'mmpasos');
      rej._dev = dev;
      let fila = null;
      for (let i = 1; i <= PA.n; i++) {
        const kv = byKey['p' + i], ko = byKey['on' + i];
        if (!kv || !ko) continue;
        if ((i - 1) % nc === 0) { fila = el('div', 'modrow'); rej.appendChild(fila); }
        const kb = makeKnob(Object.assign({}, kv, {
          size: 30, n: '', aria: T('Paso ') + i,
          push: {
            activo: () => +dev.params['on' + i] > 0.5,
            pulsar: () => {
              H.push();
              const v2 = +dev.params['on' + i] > 0.5 ? 0 : 1;
              dev.params['on' + i] = v2; apply('on' + i, v2);
            }
          }
        }), +dev.params['p' + i],
          v2 => { dev.params['p' + i] = v2; apply('p' + i, v2); }, () => H.push());
        kb.dataset.paso = i;
        kb.title = T('Paso ') + i + ' · ' + T('arrastra el valor, pulsa para encender o apagar');
        fila.appendChild(kb);
      }
      s.appendChild(rej);
    }

    /* Rutas de un Lefo: destino y cantidad, N veces. Es la misma fila que la
       matriz de Raids —desplegable y mando pequeno— sin selector de origen,
       porque el origen es el propio dispositivo. Dos diferencias de fondo: el
       destino se guarda como clave de TEXTO, y la lista se saca del CANAL y no
       del dispositivo, que es lo que le deja llegar a cualquier mando de la
       pista y del mezclador.
       `desde` parte las ocho en dos secciones, igual que en la matriz. Y
       `cols` las reparte ademas a lo ANCHO, que aqui no es un capricho: cuatro
       filas de 45 px piden 296 y el techo son 234, asi que en una sola columna
       no caben. Dos por fila caben con margen.
       Va DETRAS de `dest` y no antes del selector de seccion vacia, que es
       donde estaba: delante se colaba por encima del hueco reservado para el
       desplegable y los mandos de la seccion arrancaban 34 px mas arriba que
       los de las demas. */
    if (secDef.rutas) {
      const RU = secDef.rutas, nc = Math.max(1, RU.cols || 1), de = RU.desde || 1;
      const ch = typeof curChannel === 'function' ? curChannel() : null;
      const lista = lefoListaDestinos(ch && ch.t, dev);
      let fila = null;
      for (let i = de; i <= RU.n; i++) {
        const kd = 'r' + i + 'd', ka = 'r' + i + 'a';
        const da = byKey[ka];
        if (!byKey[kd] || !da) continue;
        if ((i - de) % nc === 0) { fila = el('div', 'modrow'); s.appendChild(fila); }
        /* DATAMOD: de qué canal lee la ruta, delante del destino, como la
           fuente de la matriz de Raids. */
        if (byKey['r' + i + 'f']) fila.appendChild(selParam(byKey['r' + i + 'f'], dev, apply,
          DM_RUTA_FUENTES.map((n, j) => [j, T(n)]), { cls: 's1', titulo: T('Fuente ' + i) }));
        fila.appendChild(selRuta(dev, kd, apply, lista, T('Destino ') + i, nc > 1 ? 88 : 118));
        /* El multiplicador, detrás del destino como en las matrices: cambia el
           ancho de la fila y no su alto. */
        if (byKey['r' + i + 'x']) fila.appendChild(rutaMultSel(dev, i, byKey['r' + i + 'x'], apply));
        fila.appendChild(makeKnob(
          Object.assign({}, da, { size: 30, n: '', aria: T('Cantidad de la ruta ') + i }),
          +dev.params[ka],
          v => { dev.params[ka] = v; apply(ka, v); }, () => H.push()));
      }
    }

    /* Columnas de mandos: cada una apila sus controles y quedan alineadas.
       Una entrada puede ser la clave a secas o `[clave, 'Nombre']`: el mismo
       parametro se llama distinto segun la seccion, que es lo que permite que
       el oscilador de una ranura ensene RELACION e INDICE cuando es FM y
       MODELO y TIMBRE cuando es un Braids, sin duplicar parametros. */
    const unMando = k => {
      const cl = Array.isArray(k) ? k[0] : k, nom = Array.isArray(k) ? k[1] : null;
      /* Un TERCER elemento pisa lo que haga falta de la ficha —el formato,
         sobre todo—. Lo pidió PeakMod, donde el mismo mando es un tiempo en
         una envolvente y una frecuencia en un LFO: el rótulo ya se podía
         cambiar y las unidades no. */
      const ext = Array.isArray(k) && k[2] ? k[2] : null;
      let d = byKey[cl]; if (!d) return null;
      if (ext) d = Object.assign({}, d, ext);
      /* `hueco`: el mando está, pero escondido. Es para guardar el sitio de un
         mando que ese motor no tiene —el Color de WAVE— sin que se muevan los
         de la fila de abajo: el hueco se reserva con la misma pieza. */
      if (d.hueco) {
        const k2 = makeKnob(Object.assign({}, d, { size: secDef.mando || 36, mapDest: '' }), +dev.params[cl], () => {}, () => {});
        k2.style.visibility = 'hidden'; k2.setAttribute('aria-hidden', 'true');
        k2.querySelectorAll('[tabindex]').forEach(x => { x.tabIndex = -1; });
        return k2;
      }
      /* El tamano del mando lo puede fijar la seccion. Sale de FORMA de LeFou:
         tres mandos APILADOS a 36 px piden 206 de alto con su desplegable, y el
         techo de la seccion deja 198. A 32 piden 193 y caben. Es el mismo caso
         que los 30 px de las filas de modulacion: cuando el sitio manda, manda
         el sitio. */
      return makeKnob(Object.assign({}, d, { size: secDef.mando || 36 }, nom ? { n: nom } : {},
        d.snap ? { snap: (v, a) => d.snap(v, dev, a) } : {}),
        +dev.params[cl],
        v => { dev.params[cl] = v; apply(cl, v); rotulos.forEach(f => f()); },
        () => H.push());
    };
    if (secDef.cols) {
      const r = el('div', 'row');
      secDef.cols.forEach((columna, iCol) => {
        const c2 = el('div', 'kcol');
        /* `elige.enCol` mete el desplegable DENTRO de la primera columna, encima
           de sus mandos, en vez de gastar un renglon propio de la seccion. Son
           31 px con su hueco, y es lo que hace caber tres mandos apilados. */
        if (!iCol && eligeEnCol) { c2.appendChild(eligeEnCol); eligeEnCol = null; }
        columna.forEach(k => { const m = unMando(k); if (m) c2.appendChild(m); });
        r.appendChild(c2);
      });
      filaCols = r;
      if (barAparte) { r.appendChild(barAparte); barAparte = null; }
      /* La barra de `swDer` también se cuelga aquí. Sólo lo hacían las filas,
         así que una sección de COLUMNAS con `swDer` acababa poniendo el
         conmutador debajo de los mandos —el peor sitio para elegir, por
         ejemplo, el algoritmo de Revival—. */
      if (barDer) { r.appendChild(barDer); barDer = null; }
      s.appendChild(r);
    }

    // filas de mandos
    (secDef.rows || []).forEach((fila, iFila) => {
      const r = el('div', 'row');
      fila.forEach(k => { const m = unMando(k); if (m) r.appendChild(m); });
      if (barFilas && barFilas[iFila]) r.appendChild(barFilas[iFila]);
      if (barDer) { r.appendChild(barDer); barDer = null; }
      s.appendChild(r);
    });
    // por si una sección pide `swDer` y no tiene ninguna fila de mandos
    if (barDer) { s.appendChild(barDer); barDer = null; }
    // y la barra que va debajo, que es lo último que se cuelga de la sección
    if (barAbajo && !(secDef.visor && secDef.visor.barra)) { s.appendChild(barAbajo); barAbajo = null; }


    /* Botones de ranura: anadir la siguiente o quitar esta. Se cuelgan de la
       barra de conmutadores que ya tiene la seccion en vez de abrir una fila
       propia: una fila mas son 28 px de alto, y como todas las secciones se
       igualan a la mas alta, esos 28 px se los come el panel ENTERO. Medido:
       con fila propia, Modulor se pasaba del alto de Raids. */
    if (secDef.botones) {
      const bar = barSw || el('div', 'swbar');
      secDef.botones.forEach(b2 => {
        const b = el('button', 'sw', b2.ico ? '' : b2.t);
        /* Un boton con dibujo: el dado de Random. El icono va DELANTE del
           rotulo y no en su lugar, porque un dado solo no dice que hace. */
        if (b2.ico) {
          b.classList.add('conico');
          b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + b2.ico + '</svg>'
            + '<span>' + T(b2.t) + '</span>';
        }
        if (b2.h) b.title = T(b2.h);
        b.onclick = () => { H.push(); b2.fn(); };
        bar.appendChild(b);
      });
      if (!barSw) s.appendChild(bar);
    }

    /* Visor: un ciclo de la onda con el glitch YA puesto, dibujado con la
       misma funcion que aplica el motor. Un mando llamado Glitch sin dibujo es
       un mando que no se puede apuntar.
       Va al PIE de la seccion y no bajo el titulo: arriba empujaba el primer
       mando 44 px y los mandos de las cinco secciones dejaban de caer en la
       misma linea, que es la regla de la casa. Es la misma leccion que el
       visor del ecualizador del Labstrip, que por eso se mide aparte. */
    /* Una pieza PROPIA del dispositivo dentro de una sección de `hPanel`: la
       miniatura de la placa del ANS58, que no es un mando ni un visor que se
       dibuje solo con una función. `propioLado` la pone delante de las
       columnas, como un visor con `lado`. */
    if (secDef.propio && !secDef.propioArriba) {
      const nodo = secDef.propio(dev, apply);
      if (nodo) {
        if (secDef.propioLado && filaCols) filaCols.insertBefore(nodo, filaCols.firstChild);
        else s.appendChild(nodo);
      }
    }
    if (secDef.visor) {
      /* `lado`: el lienzo se cuelga de la MISMA fila que las columnas de mandos,
         asi que el alto de la seccion es el del mas alto de los dos y no su
         suma. Es lo que deja que sea grande sin pasarse del techo. */
      const V = secDef.visor === true ? {} : secDef.visor;
      const anc = V.w || (V.lado ? 236 : 146), alt = V.h || (V.lado ? 157 : 34);
      const cv = el('canvas', 'lefovis');
      cv.width = anc * 2; cv.height = alt * 2;
      cv.style.cssText = 'width:' + anc + 'px;height:' + alt + 'px;display:block;'
        + 'margin:' + (V.lado ? '0' : '2px 0 0') + ';'
        + 'border:1px solid var(--bisel);border-radius:2px';
      cv._dev = dev;
      /* `dib`: el dibujante, cuando no es el del tipo. EQDyn tiene dos lienzos
         —la curva y el medidor— y con la tabla sólo por tipo los dos
         pintarían el medidor. El clic se busca con la misma clave: la curva
         no se pulsa y el medidor sí. */
      if (V.dib) cv._dib = V.dib;
      /* Un visor que además se toca. Lo declara `VISOR_CLIC` por tipo; aquí
         sólo se engancha el gesto y se pone el valor que diga, con el mismo
         orden de siempre —deshacer, `hook`, aplicar—.
         Las coordenadas se pasan en unidades de LIENZO: el lienzo va a doble
         resolución y las cuentas del dibujo están en las suyas, así que
         convertir aquí es lo que evita que el clic y el dibujo hablen de
         píxeles distintos. */
      const alClic = VISOR_CLIC[V.dib || dev.type];
      if (alClic) {
        const donde = ev => {
          const r = cv.getBoundingClientRect();
          return [(ev.clientX - r.left) * (cv.width / r.width),
            (ev.clientY - r.top) * (cv.height / r.height)];
        };
        cv.style.cursor = 'pointer';
        cv.title = T('Pulsa una banda para editarla');
        cv.onclick = ev => {
          const [x, y] = donde(ev);
          const q = alClic(x, y, cv, dev);
          if (!q) return;
          const def = byKey[q.k]; if (!def) return;
          if (Math.round(dev.params[q.k]) === q.v) return;   // ya estaba: ni deshacer ni repintar
          H.push();
          ponerParam(dev, def, q.v, apply);
        };
        /* El resaltado de lo que hay debajo del puntero lo dibuja el visor en
           su fotograma; aquí sólo se apunta cuál es. */
        cv.onpointermove = ev => {
          const [x, y] = donde(ev);
          const q = alClic(x, y, cv, dev);
          cv._hover = q ? q.v : -1;
        };
        cv.onpointerleave = () => { cv._hover = -1; };
      }
      /* `col` (12-dic-2026, Chorail): el lienzo se apila DENTRO de esa columna
         de mandos, debajo de ellos: aprovecha el hueco de una columna corta en
         vez de añadir ancho a la sección. */
      const colV = V.col != null && filaCols ? filaCols.querySelectorAll(':scope > .kcol')[V.col] : null;
      if (colV) { cv.style.margin = '4px 0 0'; colV.appendChild(cv); }
      else if (V.lado && filaCols) filaCols.appendChild(cv);
      else if (V.barra && barAbajo) {
        /* `barra`: la barra de abajo, a la derecha del visor y en su fila. */
        const f = el('div');
        f.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:6px;margin-top:2px';
        cv.style.margin = '0'; barAbajo.classList.remove('abajo');
        f.appendChild(cv); f.appendChild(barAbajo); barAbajo = null;
        s.appendChild(f);
      } else if (V.espectro) {
        /* `espectro`: detrás lleva el de `drawSpectrum`, y con él el botón de su vista. */
        const f = el('div'); f.style.width = 'max-content'; f.appendChild(cv);
        s.appendChild(ESPBANDAS.poner(f, cv, dev));
      } else s.appendChild(cv);
    }
    if (barAbajo) { s.appendChild(barAbajo); barAbajo = null; }

    if (secDef.nota) s.appendChild(el('div', 'note2', secDef.nota));

    /* CADENA LATERAL · GANANCIA Y FILTROS (13-dic-2026): la sección que elige
       la fuente lleva a la derecha la columna de sus tres mandos —ganancia,
       paso alto, paso bajo—, en todos los dispositivos con `sc` a la vez. Lo
       de la sección pasa entero a la izquierda, en el mismo orden, y encima
       de la columna van copias invisibles de lo que en la izquierda precede a
       la primera fila de mandos (o al desplegable, si no hay mandos): así el
       primer mando de la columna cae donde caen los de al lado. */
    const scKs = secDef.fuente ? scColumna(dev).filter(k => byKey[k]) : [];
    if (scKs.length === 3) {
      const kids = [...s.children].slice(1);          // todo menos el título
      const izq = el('div', 'scizq');
      kids.forEach(k => izq.appendChild(k));
      const der = el('div', 'scder');
      const sube = x => { while (x && x.parentNode !== izq) x = x.parentNode; return x; };
      const kb = [...izq.querySelectorAll('.kb')].find(k => !k.closest('.modrow'));
      const sl = sube(izq.querySelector('select.sclat'));
      /* `scArriba`: la columna arranca a la altura del desplegable y no a la
         de los mandos —EQRes y Marps, que llevan conmutadores Y desplegable
         encima de sus mandos: con los dos de hueco, tres mandos más no caben
         en el techo—. */
      let tope = secDef.scArriba ? sl : kb ? sube(kb) : null;
      if (!secDef.scArriba && !kb) tope = sl ? sl.nextSibling : null;
      /* `scDebajo`: la columna va DEBAJO del desplegable, sin hueco encima
         (los plugins: la sección no tiene más mandos con que alinearse). */
      if (!secDef.scDebajo) for (const k of kids) {
        if (k === tope) break;
        if (k.style.order === '99') continue;           // un rótulo que va al pie
        der.appendChild(scHueco(k));
      }
      const kc = el('div', 'kcol');
      scKs.forEach(k => kc.appendChild(makeKnob(Object.assign({}, byKey[k], { size: 30 }), +dev.params[k],
        v => { dev.params[k] = v; apply(k, v); rotulos.forEach(f => f()); }, () => H.push())));
      der.appendChild(kc);
      const fila = el('div', secDef.scDebajo ? 'scfila debajo' : 'scfila');
      fila.append(izq, der);
      s.appendChild(fila);
    }
    wrap.appendChild(s);
  });
  return wrap;
}


/* ----------------------------------------------------------------------------
   MODULOR · el panel
   Se arma mirando que ranuras estan puestas y se le pasa a `hPanel`, que es
   quien sabe dibujar mandos, conmutadores, destinos y selectores. El panel de
   Modulor no reimplementa ni un control.

   EL PANEL ARRANCA EN BLANCO: el tono a la izquierda, el VCA a la derecha y,
   en medio, una seccion VACIA de cada clase con su desplegable. Elegir en ese
   desplegable es lo que pone la pieza, y en cuanto hay una aparece la
   siguiente vacia detras. Es la diferencia entre un sintetizador con todo
   puesto de fabrica y uno que se construye, que es lo que se pidio.

   CADA TIPO DE OSCILADOR ENSENA SUS PROPIOS MANDOS. No son cuatro macros con
   nombre generico: un Braids ensena MODELO, TIMBRE y COLOR; la FM de Surgeon,
   RELACION, INDICE y REALIMENTACION; el aditivo de HarmOSC, SERIE, BARRIDO,
   FOCO y PARES/IMPARES; y el acorde del Model:Cycles, ACORDE, DESAFINA y
   BRILLO. Por dentro son los mismos parametros —un proyecto guardado no
   cambia de forma al cambiar de tipo— y lo que cambia es el rotulo, que es lo
   unico que hay que cambiar.

   Las ranuras se llenan POR ORDEN y se vacian por el final: permitir huecos
   obligaria a renumerar o a ensenar ranuras vacias en medio.
   -------------------------------------------------------------------------- */
const MDL_MACROS = [
  ['Modelo', 'Timbre', 'Color'],              // RAIDS
  ['Relación', 'Índice', 'Realim.'],          // FM, el operador de Surgeon
  ['Serie', 'Barrido', 'Foco'],               // ADITIVO, los ocho de HarmOSC
  ['Acorde', 'Desafina', 'Brillo'],           // ACORDE, la maquina del Cycles
  ['Escala', 'Dispersión', 'Warp'],           // FOURMS, el ensamble de FourMS
  ['Programa', 'X', 'Y'],                     // ROISE, el Noise Plethora de Befaco
  /* WAVE no tiene tercer mando: el aparato sólo elige tabla y forma. Su
     columna guarda el hueco —la fila de abajo no se mueve— y el Color no se
     ofrece como destino. */
  ['Tabla', 'Posición', null]                 // WAVE, el de tabla de CHOMPI
];
function mdlUltima(dev, pre) {
  let n = 0;
  for (let i = 1; i <= 4; i++) if (dev.params[pre + i + 'on'] > 0.5) n = i;
  return n;
}
/* La lista de destinos que ve un desplegable. Cuatro cosas hace, y las cuatro
   salieron de probarlo:
   · ensena solo lo que EXISTE —poner una pieza alarga la lista sola—;
   · pone el rotulo del MOTOR que tiene puesta cada ranura, porque lo que en un
     Braids es TIMBRE en la FM es INDICE, y la lista decia siempre lo de Raids
     aunque el oscilador fuera otro: la lista mintiendo;
   · de cada envolvente ensena SUS etapas, las mismas que su seccion: una AD no
     tiene sostenido y solo un lowpass gate tiene brillo;
   · y no se ofrece a si misma, que solo seria un lazo.
   `fuente` dice quien pregunta —{o:n}, {e:n} o {l:n}—. La velocidad y la
   cantidad de un LFO solo se le ofrecen a OTRO LFO: un LFO es global y una
   envolvente es por voz, asi que con cuatro notas pulsadas habria cuatro
   velocidades para un solo LFO. Lo de por que va asi esta en el worklet. */
function mdlDestinos(dev, fuente) {
  const P = dev.params, f = fuente || {};
  const kAct = f.o ? 'o' + f.o + 'dst' : f.e ? 'e' + f.e + 'dst' : f.l ? 'l' + f.l + 'dst' : f.x ? 'mp' + f.x + 'd' : null;
  const act = kAct ? Math.round(P[kAct]) : 0;
  const out = [];
  MDL_DEST.forEach((d, i) => {
    if (d.osc) {
      if (!(P['o' + d.osc + 'on'] > 0.5) || f.o === d.osc) return;
      const M = MDL_MACROS[Math.round(P['o' + d.osc + 't'])] || MDL_MACROS[0];
      const nb = d.mac === 'tim' ? M[1] : d.mac === 'col' ? M[2] : d.nb;
      if (nb == null) return;                 // el Color de WAVE, que no existe
      out.push([i, 'Osc ' + d.osc + ' · ' + T(nb), 'OSC ' + d.osc]);
    } else if (d.env) {
      if (!(P['e' + d.env + 'on'] > 0.5) || f.e === d.env) return;
      const te = Math.round(P['e' + d.env + 't']);
      const suyo = te === 2 ? ['dec', 'sus', 'bri']
        : te === 1 ? ['atk', 'dec'] : ['atk', 'dec', 'sus', 'rel'];
      if (suyo.indexOf(d.par) < 0) return;
      // en un lowpass gate el sostenido es la memoria del vactrol, y asi se llama en su seccion
      const nb = d.par === 'sus' && te === 2 ? 'Memoria' : d.nb;
      out.push([i, 'Env ' + d.env + ' · ' + T(nb), 'ENV ' + d.env]);
    } else if (d.lfo) {
      if (!f.l || f.l === d.lfo || !(P['l' + d.lfo + 'on'] > 0.5)) return;
      out.push([i, 'LFO ' + d.lfo + ' · ' + T(d.nb), 'LFO ' + d.lfo]);
    } else if (d.ef) {
      /* Los tres mandos del efecto, con el nombre que les pone SU algoritmo.
         El efecto no es fuente de modulacion —no genera nada, transforma—, asi
         que aqui no hay que excluir a nadie de su propia lista. */
      if (!(P.xon > 0.5)) return;
      const M = MDL_EFMACROS[Math.round(P.xt)] || MDL_EFMACROS[0];
      const nb = d.mac === 'a' ? M[0] : d.mac === 'b' ? M[1] : d.nb;
      out.push([i, T('Efecto') + ' · ' + T(nb), T('EFECTO')]);
    } else {
      /* El filtro es una pieza más: puenteado no está, y sus tres destinos
         —corte, resonancia y empuje— no se ofrecen. Se ofrecían siempre, y una
         envolvente apuntada al corte no hacía nada sin que nada lo dijera. */
      if (d.g === 'FILTRO' && !(P.fon > 0.5)) return;
      out.push([i, d.n === '—' ? '—' : T(d.n), d.g ? T(d.g) : '']);
    }
  });
  /* Si la pieza a la que apuntaba el destino ya no esta, se ensena igual y
     marcada en vez de saltar a la primera opcion: el parametro guardado no ha
     cambiado y el desplegable no debe decir lo contrario. */
  if (act && !out.some(([i]) => i === act))
    out.splice(1, 0, [act, (MDL_DEST[act] ? MDL_DEST[act].n : '?') + ' ⚠', T('YA NO ESTÁ')]);
  return out;
}
/* Una linea debajo del titulo con lo que el mando de MODELO ha elegido: el
   nombre del modelo de Braids, la relacion de la FM, el acorde. Es un dato que
   una cifra no dice, y es corta a proposito —una linea de mas en una seccion
   sube el alto de TODAS, porque se igualan a la mas alta—. */
function mdlTag(dev, i) {
  const t = Math.round(dev.params['o' + i + 't']), m = Math.round(dev.params['o' + i + 'm']);
  if (t === 0) return RAIDS_MODELS[m] || '?';
  if (t === 1) return '×' + (SG_RATIOS[Math.min(SG_RATIOS.length - 1, m)] || 1);
  if (t === 2) return T('serie') + ' ' + m;
  if (t === 4) return T(FMS_ESC_N[Math.max(0, Math.min(FMS_ESC_N.length - 1, m))]) || '?';
  if (t === 5) return RZ_NOMBRES[Math.max(0, Math.min(29, m))];
  if (t === 6) {
    const c = m >= 7 ? waveCabecera(dev.params.wtp) : null;
    return c ? T('Propia') + ' · ' + (c.nombre || c.n + ' ' + T('formas')) : T('Tabla') + ' ' + (Math.min(6, Math.max(0, m)) + 1);
  }
  return MDL_ACORDES_N[m % 8] || '?';
}
/* El motor va en el TITULO de la seccion y no en un conmutador, y la forma de
   la envolvente igual. La razon la encontro Lord Labsubs probandolo: el
   conmutador cambiaba el parametro pero NO redibujaba el panel, asi que los
   mandos se quedaban con los rotulos del motor anterior —RELACION e INDICE
   sobre un Braids— y habia que mirar muy fino para darse cuenta. Se podia
   arreglar repintando, pero quitarlo es mejor y fue idea suya: en un modular
   un modulo no se convierte en otro, se quita y se pone el que toca. El gesto
   queda en «- QUITAR» y el desplegable de la seccion vacia, que es donde ya
   estaba. */
const mdlTitulo = (pre, i, lista, dev) =>
  pre + ' ' + i + ' · ' + lista[Math.round(dev.params[(pre === 'OSC' ? 'o' : 'e') + i + 't'])];

/* Las tres piezas MPE: la letra de sus parámetros, el título y el nombre. */
const MDL_MPE = [['b', 'INFLEXIÓN', 'Inflexión'], ['s', 'DESLIZAMIENTO', 'Deslizamiento'], ['p', 'PRESIÓN', 'Presión'], ['u', 'PEDAL', 'Pedal']];
function modulorPanel(dev, apply) {
  const P0 = dev.params;
  /* AL EFECTO solo se ofrece si hay efecto puesto, que es lo que se pidio. El
     conmutador generico recorre `sw` entero, asi que en vez de tocarlo —lo
     comparten otros treinta dispositivos— se le pasa a `hPanel` una COPIA de
     la ficha con la ruta recortada a tres posiciones. La cuarta sigue estando
     en la ficha de verdad: los proyectos la guardan. */
  const hayEf = P0.xon > 0.5;
  /* Dos recortes sobre la MISMA copia, y ninguno toca la ficha de verdad:
       · la ruta del oscilador pierde AL EFECTO si no hay efecto puesto;
       · el tipo de filtro se queda con las respuestas que tenga el modelo.
     En los dos casos la posición sigue existiendo en la ficha porque los
     proyectos guardan su número, y el motor la hace caer donde toca. */
  const nTipos = FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1,
    Math.round(P0.fmod) || 0))];
  const defs = INSTS.modulor.p.map(d => {
    if (!hayEf && /^o[1-4]rut$/.test(d.k)) return Object.assign({}, d, { sw: d.sw.slice(0, 3) });
    if (d.k === 'ft' && nTipos < d.sw.length) return Object.assign({}, d, { sw: d.sw.slice(0, nTipos) });
    /* El Modelo llega a 29 por las treinta escalas de FOURMS y los treinta
       programas de ROISE; los demás motores se quedan en 28, que son los
       veintinueve modelos de Braids. */
    if (/^o[1-4]m$/.test(d.k) && Math.round(P0['o' + d.k[1] + 't']) === 3)
      return Object.assign({}, d, { max: MDL_ACORDES_N.length - 1 });
    /* ACORDE tiene ocho acordes: con el tope de 28 el mando daba casi cuatro
       vueltas a la misma lista (mdlTag y el motor leen m % 8), y veintiuna de
       sus veintinueve posiciones repetían un acorde ya visto. */
    if (/^o[1-4]m$/.test(d.k) && Math.round(P0['o' + d.k[1] + 't']) < 4) return Object.assign({}, d, { max: 28 });
    /* WAVE: las siete tablas de fábrica y, si hay una cargada, la propia. */
    if (/^o[1-4]m$/.test(d.k) && Math.round(P0['o' + d.k[1] + 't']) === 6)
      return Object.assign({}, d, { max: waveCabecera(P0.wtp) ? 7 : 6,
        // la cifra del mando cuenta como el rótulo de debajo del título: de 1 a 7, y la propia
        format: v => Math.round(v) >= 7 ? T('Propia') : String(Math.round(v) + 1) });
    return d;
  });
  const recargar = () => renderChain();
  const poner = (k, v) => { P0[k] = v; apply(k, v); };
  const quitar = { t: '− QUITAR', h: T('Quitar esta pieza') };
  /* El Rango MPE va en TONO: es cuánto mueve la inflexión de la nota a su
     voz, y eso es afinación, no una pieza. */
  const lay = [{ t: 'TONO', cols: [['oct', 'fin'], ['gl', ['mpr', 'Rango MPE']]] }];

  // ---- osciladores ----
  const nOsc = mdlUltima(dev, 'o');
  for (let i = 1; i <= nOsc; i++) {
    const t = Math.round(P0['o' + i + 't']), M = MDL_MACROS[t] || MDL_MACROS[0];
    /* DOS FILAS, y la de abajo es LA MISMA en los cuatro motores: Octava,
       Semitonos, Fino y Nivel. Arriba van los tres macros —que cambian de
       nombre con el motor— y la Cantidad de modulación.
       Antes la rejilla repartía estos mismos mandos por columnas sin que las
       filas significaran nada: el Nivel caía debajo del Color y los Semitonos
       encima del Fino, así que al cambiar de motor los mandos comunes se movían
       de sitio. Lo pidió así Lord Labsubs y es lo correcto: lo que es igual en
       los cuatro tiene que estar SIEMPRE donde mismo, que es lo único que
       permite aprender un panel una vez. */
    const cols = [[['o' + i + 'm', M[0]], ['o' + i + 'oct', 'Octava']],
      [['o' + i + 'tim', M[1]], ['o' + i + 'sem', 'Semitonos']],
      [['o' + i + 'col', M[2]], ['o' + i + 'fin', 'Fino']],
      [['o' + i + 'amt', 'Cantidad'], ['o' + i + 'lvl', 'Nivel']]];
    /* El aditivo trae un macro más —el balance pares/impares del Verbos— y va
       en su propia columna, en la fila de los macros, que es donde le toca. La
       fila de abajo no se toca: es la misma que en los otros tres. */
    if (t === 2) cols.push([['o' + i + 'pi', 'Pares/Impares']]);
    /* FOURMS trae dos, Twist y Cruzada, y la fila de arriba es entera del
       ensamble: Escala, Dispersión, Warp, Twist y Cruzada. La Cantidad baja a
       la de abajo, entre el Fino y el Nivel, que sigue cerrando la fila. Lo
       pidió así Lord Labsubs el 25-sep-2026: los cinco mandos que hacen el
       sonido juntos, y lo que es de la ranura —afinación, modulación y nivel—
       debajo. */
    if (t === 4) cols.splice(3, 1, [['o' + i + 'tw', 'Twist'], ['o' + i + 'amt', 'Cantidad']],
      [['o' + i + 'xm', 'Cruzada'], ['o' + i + 'lvl', 'Nivel']]);
    /* WAVE no tiene Color, y su sitio no se cierra: el mando va escondido para
       que el Fino siga debajo de la tercera columna. */
    if (t === 6) cols[2][0] = ['o' + i + 'col', '', { hueco: 1 }];
    /* TABLA… carga la tabla propia del dispositivo. Va en la barra, con el
       − QUITAR de la última ranura. */
    const bots = [];
    if (t === 6) bots.push({ t: 'TABLA…', h: 'Cargar una tabla de ondas propia: un .wav de formas de 2048 muestras, como las de Serum',
      fn: () => waveCargar(dev, apply, i) });
    if (i === nOsc) bots.push(Object.assign({}, quitar, { fn: () => { poner('o' + i + 'on', 0); recargar(); } }));
    lay.push({
      t: mdlTitulo('OSC', i, MDL_TIPOS, dev), sw: ['o' + i + 'rut'],
      tag: d => mdlTag(d, i),
      /* El destino va EN la barra: un oscilador ya lleva tipo y ruta, y una
         fila mas para el destino sube el panel entero. */
      dest: { k: 'o' + i + 'dst', amt: null, lista: d => mdlDestinos(d, { o: i }), enBarra: true },
      cols,
      botones: bots.length ? bots : null
    });
  }
  if (nOsc < 4) lay.push({
    t: 'OSC ' + (nOsc + 1),
    selector: { rot: T('Elegir motor…'), opts: MDL_TIPOS.map((n, k) => [k, n]),
      fn: v => { poner('o' + (nOsc + 1) + 't', v); poner('o' + (nOsc + 1) + 'on', 1); recargar(); } },
    nota: T('Vacío. Elige un motor y aparece aquí.')
  });

  /* ---- filtro ----
     Cinco modelos y no cinco filtros: los mandos son los mismos —corte,
     resonancia, seguimiento— y por eso el modelo va en un CONMUTADOR y no en el
     título como el motor de un oscilador. Cambiar de escalera a SEM es algo que
     se hace oyendo, y quitar y volver a poner la sección para compararlas
     habría sido el gesto equivocado.
     Lo que cambia con el modelo es qué se ENSEÑA:
       · las respuestas, recortadas a las que ese modelo tiene. El conmutador
         genérico recorre `sw` entero, así que —igual que con la ruta de un
         oscilador— se le pasa una COPIA de la ficha recortada con `slice`, y la
         de verdad se queda entera porque los proyectos guardan su valor.
       · POLOS, sólo donde significa algo: el LIMPIO encadena una o dos
         secciones y la escalera sale por su etapa 2 o por su 4. El 303 tiene
         cuatro y el MS-20 y el SEM dos, por construcción.
       · EMPUJE, sólo donde hay algo contra lo que empujar. El LIMPIO no satura
         en ninguna parte y un mando muerto es peor que no tenerlo. */
  const fmod = Math.max(0, Math.min(FIL_MODELOS.length - 1, Math.round(P0.fmod) || 0));
  const fHayPol = !!MDL_FMOD_POL[fmod], fLimpio = fmod === 0;
  const secFil = P0.fon > 0.5 ? {
    t: 'FILTRO',
    sw: fHayPol ? ['fmod', 'ft', 'fpol'] : ['fmod', 'ft'],
    cols: fLimpio ? [['fcut', 'fres'], ['fkey']]
      : [['fcut', 'fres'], ['fkey', 'fdrv']],
    botones: [Object.assign({}, quitar, { fn: () => { poner('fon', 0); recargar(); } })]
  } : {
    t: 'FILTRO',
    selector: { rot: T('Elegir filtro…'), opts: MDL_FIL_NOMBRES.map((n, k) => [k, n]),
      fn: v => { poner('fmod', v); poner('ft', 0); poner('fon', 1); recargar(); } },
    nota: T('Sin filtro: los osciladores van directos al VCA.')
  };

  /* ---- efecto ----
     Va DELANTE del filtro, siempre, y la seccion se dibuja ahi: a su izquierda.
     El algoritmo va en el titulo y no en un conmutador, como el motor de un
     oscilador y por la misma razon: cambiarlo tiene que ser quitar y poner. */
  let secEf;
  if (hayEf) {
    const xt = Math.round(P0.xt), M = MDL_EFMACROS[xt] || MDL_EFMACROS[0];
    const primero = xt === 2 ? 'xfr' : 'xa';       // en el anillo, el primer mando es la frecuencia
    secEf = {
      t: 'EFECTO · ' + MDL_EFS[xt],
      // sólo el rectificador tiene conmutador, y es su MODO de onda
      sw: xt === 1 ? ['xmd'] : null,
      dest: null,
      /* El moldeador enseña CUATRO mandos porque tiene uno mas —la tabla— y
         el nombre de la que esté puesta va en el rótulo de debajo del título,
         igual que el modelo de un oscilador. */
      tag: xt === 3 ? d => WS_NOM[Math.round(d.params.xtb)] || '?' : null,
      cols: xt === 3
        ? [[['xtb', 'Tabla'], ['xa', 'Empuje']], [['xb', 'Sesgo'], ['xmix', 'Mezcla']]]
        : [[[primero, M[0]], ['xb', M[1]]], [['xmix', 'Mezcla']]],
      nota: T('Sólo pasa lo que va AL EFECTO. Sale por el filtro.'),
      botones: [Object.assign({}, quitar, { fn: () => {
        poner('xon', 0);
        /* Al quitarlo, las ranuras que iban AL EFECTO vuelven al filtro: si no,
           se quedarian apuntando a una posicion que el panel ya no ensena. */
        for (let k = 1; k <= 4; k++) if (Math.round(P0['o' + k + 'rut']) === 3) poner('o' + k + 'rut', 0);
        recargar();
      } })]
    };
  } else secEf = {
    t: 'EFECTO',
    selector: { rot: T('Elegir efecto…'), opts: MDL_EFS.map((n, k) => [k, n]),
      fn: v => {
        poner('xt', v);
        /* Cada algoritmo entra con los suyos, para que ponerlo se oiga. */
        const d0 = MDL_EFDEF[v] || {};
        Object.keys(d0).forEach(k => poner(k, d0[k]));
        poner('xmix', 100);
        poner('xon', 1); recargar();
      } },
    nota: T('Sin efecto. Al poner uno, los osciladores pueden ir AL EFECTO.')
  };
  /* El efecto va delante del filtro, y la sección se dibuja donde está. */
  lay.push(secEf, secFil);

  // ---- envolventes ----
  const nEnv = mdlUltima(dev, 'e');
  /* Cada forma de envolvente ensena LO SUYO y nada mas. Las tres compartian
     los cuatro mandos —una AD con un Release que no hacia nada, un LPG con un
     Ataque que no usa— y eso no es economia de parametros, es un panel que
     miente. Lo devolvio Lord Labsubs. Por dentro siguen siendo los mismos
     parametros, como en los osciladores; lo que cambia es que se ensena. */
  for (let i = 1; i <= nEnv; i++) {
    const te = Math.round(P0['e' + i + 't']);
    const sec = {
      t: mdlTitulo('ENV', i, MDL_ENVS, dev),
      botones: i === nEnv ? [Object.assign({}, quitar, {
        fn: () => { poner('e' + i + 'on', 0); recargar(); } })] : null
    };
    if (te === 2) {
      /* El LPG no tiene destino: es una PUERTA en el camino de la señal, no un
         modulador. Lo que elige es a qué le cierra —volumen, brillo o las dos
         cosas—, que es lo que dice MODO. */
      sec.sw = ['e' + i + 'lm', 'e' + i + 'md', 'e' + i + 'lg', 'e' + i + 'lp'];
      sec.cols = [[['e' + i + 'dec', 'Caída'], ['e' + i + 'sus', 'Memoria']],
                  [['e' + i + 'bri', 'Brillo']]];
      sec.nota = T('Puerta: cierra el volumen y el brillo a la vez.');
    } else {
      sec.sw = ['e' + i + 'lp'];
      sec.dest = { k: 'e' + i + 'dst', amt: 'e' + i + 'amt', lista: d => mdlDestinos(d, { e: i }) };
      sec.cols = te === 1
        ? [[['e' + i + 'atk', 'Ataque'], ['e' + i + 'dec', 'Caída']]]
        : [[['e' + i + 'atk', 'Ataque'], ['e' + i + 'dec', 'Caída']],
           [['e' + i + 'sus', 'Sostenido'], ['e' + i + 'rel', 'Release']]];
    }
    lay.push(sec);
  }
  if (nEnv < 4) lay.push({
    t: 'ENV ' + (nEnv + 1),
    selector: { rot: T('Elegir envolvente…'), opts: MDL_ENVS.map((n, k) => [k, n]),
      fn: v => { poner('e' + (nEnv + 1) + 't', v); poner('e' + (nEnv + 1) + 'on', 1); recargar(); } },
    nota: T('Sin envolvente: manda la tecla, la nota suena mientras esté pulsada.')
  });

  // ---- LFOs ----
  const nLfo = mdlUltima(dev, 'l');
  for (let i = 1; i <= nLfo; i++) lay.push({
    t: 'LFO ' + i, sw: ['l' + i + 'w', 'l' + i + 'sy', 'l' + i + 'dv'],
    dest: { k: 'l' + i + 'dst', amt: 'l' + i + 'amt', lista: d => mdlDestinos(d, { l: i }) },
    /* «Frecuencia», como en Desphas y Flangelico: 'Velocidad' es la de una
       nota y en inglés salía «Velocity». */
    cols: [[['l' + i + 'r', 'Frecuencia']]],
    botones: i === nLfo ? [Object.assign({}, quitar, {
      fn: () => { poner('l' + i + 'on', 0); recargar(); } })] : null
  });
  if (nLfo < 4) lay.push({
    t: 'LFO ' + (nLfo + 1),
    selector: { rot: T('Elegir forma…'), opts: MDL_FORMAS.map((n, k) => [k, n]),
      fn: v => { poner('l' + (nLfo + 1) + 'w', v); poner('l' + (nLfo + 1) + 'on', 1); recargar(); } },
    nota: T('Sin LFO. Llega hasta 300 Hz: cruzando los 20 deja de ser un LFO y es modulación de frecuencia.')
  });

  /* ---- MPE · la expresión de cada nota (ver EXPRESIÓN POR NOTA) ----
     Tres piezas como las demás: se ponen desde «Elegir expresión…» y cada una
     lleva su destino —en la barra, como el de un oscilador— y su cantidad.
     Son por voz, como una envolvente: cada nota con su dedo. */
  MDL_MPE.forEach(([l, tit]) => {
    if (!(P0['mp' + l + 'on'] > 0.5)) return;
    lay.push({
      t: tit,
      dest: { k: 'mp' + l + 'd', amt: null, lista: d => mdlDestinos(d, { x: l }), enBarra: true },
      cols: [[['mp' + l + 'a', 'Cantidad']]],
      botones: [Object.assign({}, quitar, { fn: () => { poner('mp' + l + 'on', 0); recargar(); } })]
    });
  });
  const mpeFaltan = MDL_MPE.map((z, i) => [i, z]).filter(([, z]) => !(P0['mp' + z[0] + 'on'] > 0.5));
  if (mpeFaltan.length) lay.push({
    t: 'MPE',
    selector: { rot: T('Elegir expresión…'), opts: mpeFaltan.map(([i, z]) => [i, z[2]]),
      fn: v => { const z = MDL_MPE[+v]; if (!z) return; poner('mp' + z[0] + 'on', 1); recargar(); } },
    nota: T('La expresión de cada nota (MPE) y el pedal de sostenido, como fuentes.')
  });

  lay.push({ t: 'VCA', cols: [['vol', 'vvel']] });
  return hPanel(dev, defs, apply, lay);
}

})(); // ── fin de los nombres propios
