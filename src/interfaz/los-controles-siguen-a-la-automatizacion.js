/* ============================================================================
   LOS CONTROLES SIGUEN A LA AUTOMATIZACIÓN
   Lo pidió Lord Labsubs el 3-oct-2026: la automatización sonaba bien pero no se
   veía —el fader de una pista con el volumen automatizado no se movía, ni el
   mando de un filtro—, y la marca ámbar sólo salía en los mandos de los
   dispositivos y al construir el panel: un carril grabado sonando no la
   encendía hasta el siguiente repintado. Eligió él las tres reglas:
   · SONANDO, cada control enseña lo que dice su carril en el cabezal. Es lo
     mismo que suena: el motor aplica el carril, no el control.
   · SI SE AGARRA, manda la mano mientras se sostiene —no se pelea con quien
     arrastra— y al soltar vuelve al carril. Lo que se mueve con la mano queda
     como su valor guardado. Para escribir encima está GRABAR AUTOMATIZACIÓN, y
     mientras graba un carril el control enseña lo que se escribe.
   · PARADO, el control enseña su valor guardado: es lo que suena con el
     transporte quieto —un sintetizador tocado en directo— y lo que se edita,
     y es a donde `quieto()` devuelve cada parámetro al parar.
   Un solo recorrido hace las dos cosas —mover y marcar— sobre `AUTO_VER`, que
   llenan los propios controles al pintarse (`autoVerRegistrar`, y por
   `mapRegistrar` todo lo que ya se podía mapear). La marca es la de la casa:
   un punto ámbar en el mando, el borde en un conmutador o un desplegable, el
   pulgar en un fader. Corre en cada fotograma sonando y cuatro veces por
   segundo parado, y se cuelga del rAF de la principal y del de la ventana del
   mezclador, con un cerrojo por fotograma, como los medidores.
   Lo que NO sigue: un conmutador que cambia qué mandos enseña el panel —el
   ALGORITMO de Revival— cambia su rótulo pero el panel no se rehace sonando;
   las curvas dibujadas —la del EQ— se pintan con el valor guardado; lo que
   suma un modulador encima del carril no se dibuja en el mando; y los botones
   de ESTADO del looper de Chompler llevan la marca pero enseñan la petición,
   no el carril.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { autoVerRegistrar, autoVerEscalon, autoVerOyentes, autoVerUnaVez, autoVerPasar, rotuloOpcion, makeKnob });
Object.defineProperties(globalThis, { autoTienePuntos: { get: () => autoTienePuntos, enumerable: true, configurable: true }, AUTO_MANO: { get: () => AUTO_MANO, set: v => { AUTO_MANO = v; }, enumerable: true, configurable: true }, autoVerAgarrado: { get: () => autoVerAgarrado, enumerable: true, configurable: true } });
/* `asa`: otro elemento que también lo mueve —la cifra del envío, que se
   arrastra— y que cuenta como agarrarlo. */
function autoVerRegistrar(elem, dest, ver, asa) {
  if (!elem || !dest || !ver || String(dest).slice(0, 6) !== 'param|') return elem;
  if (elem.dataset.auto !== dest) { elem._autoDest = null; elem._autoEsc = undefined; }
  elem.dataset.auto = dest;
  elem._autoVer = ver;
  if (asa) elem._autoAsa = asa;
  AUTO_VER.add(elem);
  const d = mapDestDe(dest), canal = d && mapCanal(d.canal);
  elem.classList.toggle('automatizado', !!(canal && autoTienePuntos(canal, d.lane)));
  return elem;
}
const autoTienePuntos = (canal, k) => { const p = canal && canal.auto && canal.auto[k]; return !!(p && p.length); };
/* Escalonado o no, que es lo que dice si entre dos puntos hay rampa: lo sabe
   el carril, y uno de pad —que no está en la ficha— su AUTO_PADS. */
function autoVerEscalon(canal, k) {
  const l = autoLaneDe(canal, k);
  if (l) return !!l.escalon;
  const pr = autoPartes(k), pad = pr && autoPadPartes(pr.p);
  if (!pad) return false;
  const d = autoBuscaDev(canal, pr), def = d && AUTO_PADS[d.dev.type];
  const pp = def && (def.params() || []).find(x => x.k === pad.k);
  return !!(pp && (pp.step || pp.sw));
}
/* La mano: lo que se está pulsando ahora. Un oyente por DOCUMENTO y no uno por
   control —`renderChain` crea decenas en cada repintado—, en captura, porque
   el arrastre de un mando captura el puntero en `documentElement`. */
let AUTO_MANO = null;
function autoVerOyentes(doc) {
  doc.addEventListener('pointerdown', e => { AUTO_MANO = e.target; }, true);
  const soltar = () => { AUTO_MANO = null; };
  doc.addEventListener('pointerup', soltar, true);
  doc.addEventListener('pointercancel', soltar, true);
}
const autoVerAgarrado = el => !!(AUTO_MANO && (el.contains(AUTO_MANO) || (el._autoAsa && el._autoAsa.contains(AUTO_MANO))));
let AUTO_VER_T = 0, AUTO_VER_SONABA = false;
function autoVerUnaVez() {
  const t = performance.now();
  const sonando = !!(typeof E !== 'undefined' && E && E.playing);
  if (t - AUTO_VER_T < 6) return;                          // ya lo ha hecho el otro bucle en este fotograma
  if (!sonando && !AUTO_VER_SONABA && t - AUTO_VER_T < 250 && !rackVerHay()) return;
  AUTO_VER_T = t;
  autoVerPasar(sonando);
  AUTO_VER_SONABA = sonando;
}
/* RACKS · LAS MACROS SE VEN: lo que la macro ha puesto en cada destino, el
   valor que suena (`r.ult` de su vía, ya con la base y el rango), por canal y
   carril. Lo llena `aplicarMods`, sonando o parado. */
function rackVerMacros() {
  const vias = typeof E !== 'undefined' && E && E._modVias;
  if (!vias) return null;
  let m = null;
  for (const v of vias) {
    if (v.mac == null) continue;
    for (const r of v.rutas) {
      if (!(r.ult === r.ult)) continue;
      const ck = (v.canal && v.canal.id) || 'master';
      if (!m) m = new Map();
      let c = m.get(ck); if (!c) m.set(ck, c = new Map());
      /* Dos macros en el mismo mando: la que lo escribió la última, que es
         la que suena (cada vía sólo escribe cuando cambia). */
      const y = c.get(r.lane);
      if (!y || (r.tic || 0) >= y.tic) c.set(r.lane, { x: r.ult, tic: r.tic || 0 });
    }
  }
  return m;
}
const rackVerHay = () => { const vias = typeof E !== 'undefined' && E && E._modVias; return !!(vias && vias.some(v => v.mac != null)); };
function autoVerPasar(sonando) {
  const b = sonando ? E.position() : 0;
  const macVer = rackVerMacros();
  const canales = new Map();
  const canalDe = ref => { if (!canales.has(ref)) canales.set(ref, mapCanal(ref)); return canales.get(ref); };
  /* (19-dic-2026, proyecto grande) Los carriles que tienen puntos en algún
     clip del canal, una vez por canal y pasada: sin eso, `acFuente` recorría
     los clips de la pista por cada control de la pista, en cada fotograma. */
  const enClips = new Map();
  const clipsCon = (canal, k) => { if (!enClips.has(canal)) enClips.set(canal, acClaves(canal)); const s = enClips.get(canal); return !!(s && s.has(k)); };
  /* En la mano va el PARÁMETRO, no sólo el control agarrado: el volumen está
     en la cabecera y en la tira, y el que no se agarra pintaría el carril en
     los dos. */
  let mano = null;
  if (AUTO_MANO) for (const el of AUTO_VER) if (autoVerAgarrado(el)) (mano || (mano = new Set())).add(el.dataset.auto);
  for (const el of AUTO_VER) {
    if (!el.isConnected) { AUTO_VER.delete(el); continue; }
    const d = el._autoDest || (el._autoDest = mapDestDe(el.dataset.auto));
    const canal = d && canalDe(d.canal);
    if (!canal) continue;
    const pts = canal.auto && canal.auto[d.lane];
    const hay = !!(pts && pts.length);
    if (el.classList.contains('automatizado') !== hay) el.classList.toggle('automatizado', hay);
    // agarrado, enseña lo que hace la mano
    if (mano && mano.has(el.dataset.auto)) continue;
    /* Lo mueve una macro (RACKS · LAS MACROS SE VEN): enseña lo que suena, que
       es lo que la macro ha hecho con su base —también con carril, que es esa
       base—. Al soltarlo la macro, vuelve a lo suyo. */
    const mv = macVer && macVer.get((canal && canal.id) || 'master');
    let xm = mv && mv.get(d.lane);
    if (xm) { xm = xm.x; el._macSigue = true; try { el._autoVer(xm); } catch (e) { globalThis.calla?.(e) } continue; }
    if (el._macSigue) { el._macSigue = false; el._autoSigue = true; }
    /* Grabando ese carril, el control vuelve a su valor guardado: es lo que
       la grabación escribe —lo lee de ahí, `autoEstatico`— y lo que mueve la
       mano. El carril de debajo se está reescribiendo. */
    let v;
    /* Mientras manda un clip, lo del clip (AUTOMATIZACIÓN DENTRO DE LOS CLIPS). */
    const fc = sonando && canal.clips && clipsCon(canal, d.lane) && !arecEscribe(canal, d.lane) ? acFuente(E, canal, d.lane, b, E.lzU()) : null;
    if (fc) {
      if (el._autoEsc === undefined) el._autoEsc = autoVerEscalon(canal, d.lane);
      v = autoValorLane(fc.pts, fc.x, el._autoEsc);
      el._autoSigue = true;
    } else if (sonando && hay && !arecEscribe(canal, d.lane)) {
      if (el._autoEsc === undefined) el._autoEsc = autoVerEscalon(canal, d.lane);
      v = autoValorLane(pts, b, el._autoEsc);
      el._autoSigue = true;
    } else if (el._autoSigue) {
      v = autoEstatico(canal, d.lane);                      // vuelve a lo guardado
      el._autoSigue = false;
    } else continue;
    /* Sin recordar lo último que se enseñó: un control que cambia por otro
       camino —la rueda, el teclado, un mando MIDI mapeado— dejaría ese
       recuerdo mintiendo, y en un tramo plano del carril no volvería nunca.
       Cada `_autoVer` mira lo que el control enseña de verdad y no toca nada
       si ya es eso: así no se reescribe el DOM sesenta veces por segundo. */
    try { el._autoVer(v); } catch (e) { globalThis.calla?.(e) }
  }
}

/* Rótulo de la posición `i` de un desplegable de `opts`. Las `opts` son DATO
   —el tipo del nodo nativo, lo que guarda el proyecto— y salían pintadas en
   mayúsculas tal cual: LOWPASS o SAWTOOTH también en castellano. Una ficha que
   declara `rotulos` —la lista paralela de lo que se lee— se pinta con ellos,
   por `T()`; la que no, como siempre. Lo usan el botón del panel y la lectura
   del carril de automatización, que tienen que decir lo mismo. */
function rotuloOpcion(d, i) {
  return T(d.rotulos && d.rotulos[i] != null ? d.rotulos[i] : String(d.opts[i]).toUpperCase());
}
function makeKnob(def, value, onInput, onStart) {
  const size = def.size || 38, R = 42;
  const lg = !!def.log && def.min > 0;
  const bip = def.bipolar != null ? def.bipolar : (def.min < 0 && def.max > 0);
  const toN = v => lg ? Math.log(clamp(v, def.min, def.max) / def.min) / Math.log(def.max / def.min)
    : (clamp(v, def.min, def.max) - def.min) / (def.max - def.min);
  const toV = n => lg ? def.min * Math.pow(def.max / def.min, n) : def.min + n * (def.max - def.min);
  const fmt = def.format || (v => {
    /* Un parámetro enumerado enseña su NOMBRE, no su número: «1/8» dice algo y
       «5.00» no. Antes esto sólo pasaba en los paneles a medida, que dibujan
       el conmutador aparte; el mismo parámetro puesto en un panel genérico
       salía como una cifra sin significado, y con veintiún destinos de
       modulación eso es ilegible. */
    if (def.sw) return T(def.sw[Math.min(def.sw.length - 1, Math.max(0, Math.round(v)))]) || '?';
    /* DÓNDE está el «apagado» lo dice de qué lado del recorrido cae `off`: un paso alto
       (off 21 en 20–800) está apagado en el borde bajo; un paso bajo (off 21000 en
       1000–22000), en el ALTO. Con sólo `v <= off` el paso bajo ponía OFF en todo lo que
       estuviera por debajo de 21 kHz y enseñaba la frecuencia únicamente en 21–22 kHz. */
    if (def.off != null) {
      const alto = def.max != null && def.off > (def.min + def.max) / 2;
      if (alto ? v >= def.off : ((def.min < def.off && v <= def.off) || (def.min > def.off && v >= def.off))) return 'OFF';
    }
    /* Un parametro que avanza de uno en uno no tiene medio paso que enseñar:
       «11.0» ocupa mas y dice menos que «11». El formateador de abajo parte de
       la magnitud y no miraba el escalon. */
    if (def.step >= 1) return (bip && v > 0 ? '+' : '') + Math.round(v) + (def.u || '').trim();
    const a = Math.abs(v);
    const s = a >= 10000 ? (v / 1000).toFixed(1) + 'k' : a >= 1000 ? (v / 1000).toFixed(2) + 'k'
      : a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
    return (bip && v > 0 ? '+' : '') + s + (def.u || '').trim();
  });

  /* Deslizador vertical: el mismo componente con otro dibujo. Ver el comentario
     de `.kb.desl` en el CSS: se hace así, y no con un control nuevo, para que
     herede el doble clic, el teclado, la rueda y la accesibilidad del mando. */
  const desl = !!def.desliz;
  const alto = def.alto || 88;
  const w = el('div', 'kb' + (desl ? ' desl' : ''));
  /* La clave del parámetro, para quien necesite saber qué mando es desde el
     DOM: «Asignar a macro» en el botón derecho (RACKS · LAS MACROS). */
  if (def.k) w.dataset.clave = def.k;
  const piezas = desl ? null : mandoPiezas(size, bip, R), nCor = coronaTramos(size);
  /* Mapeable. `def.mapDest` lo pone quien dibuja un mando que no es de un
     dispositivo —el paneo del mezclador—; los demás lo deducen de dónde están,
     igual que la marca de automatización. Una cadena vacía dice «éste no». */
  const destK = def.mapDest !== undefined ? def.mapDest : mapDestDeMando(def.k);
  // enseñar un valor —el de un mapeo, el de un carril—; si ya es ése, nada
  mapRegistrar(w, destK, v => { if (v !== val) w.setValue(v); });
  w.innerHTML = desl
    ? `<div class="dial" style="--alto:${alto}px">
        <div class="pista"><i class="relleno"></i></div>
        <div class="pom"></div>
      </div>
      <div class="kv"></div>
      <div class="kl">${T(def.corto || def.n || '')}</div>`
    : `<div class="dial" style="--sz:${size}px">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        ${piezas.antes}
        <path class="trk" d="${knobArc(KNOB_A0, KNOB_A0 + KNOB_SWEEP, R)}"></path>
        <path class="arc" d=""></path>
        ${piezas.despues}
      </svg>
      <div class="cap"><i></i></div>
    </div>
    <div class="kv"></div>
    <div class="kl">${T(def.n || '')}</div>`;
  const dial = w.querySelector('.dial'), arc = w.querySelector('.arc');
  const cap = w.querySelector('.cap i'), kv = w.querySelector('.kv');
  const relleno = w.querySelector('.relleno'), pom = w.querySelector('.pom');
  const luz = w.querySelector('.m-luz');
  /* El color de un control lo decide su PANEL, no el control. `--kc` lo pone
     la clase de familia del `.dpanel` y todo lo de dentro lo hereda, así que
     un mando no se pinta a sí mismo. Antes cada panel a medida repartía
     colores por sección —el oscilador A ámbar, el B cian, el filtro morado—;
     esa lectura se cambió a propósito por la de familia, que es la que dice
     de qué clase de dispositivo estás mirando. El cuarto argumento de
     `c1Knob` se quitó de las llamadas por eso. */
  /* Un mando sin nombre —la cantidad de una ranura de la matriz, que ya se
     lee por la fila en la que está— dejaba el tooltip empezando por « · ». */
  dial.title = [T(def.n), T('arrastra o rueda')].filter(Boolean).join(' · ');

  /* --- el mando, para el teclado ---
     Era un `div` sin foco posible: sin ratón no había forma de tocar un solo
     parámetro de DAWning, y es el componente que más se repite. Con `role` de
     deslizador y `tabindex` entra en el recorrido del tabulador y un lector de
     pantalla lo anuncia con su nombre y su valor en unidades legibles
     —«Corte, 4.00k Hz»—, no con el 0..1 interno. */
  const rotulo = T(def.aria || def.n || 'parámetro');
  dial.tabIndex = 0;
  dial.setAttribute('role', 'slider');
  dial.setAttribute('aria-label', rotulo);
  dial.setAttribute('aria-valuemin', def.min);
  dial.setAttribute('aria-valuemax', def.max);

  let val = value;
  const draw = () => {
    const n = clamp(toN(val), 0, 1);
    if (desl) {
      /* El relleno sale del cero, no del suelo: en un parámetro bipolar la
         barra tiene que crecer hacia arriba o hacia abajo desde el centro,
         igual que el arco del mando. */
      const cero = bip ? clamp(toN(0), 0, 1) : 0;
      const a = Math.min(n, cero), b = Math.max(n, cero);
      relleno.style.bottom = (a * 100) + '%';
      relleno.style.height = ((b - a) * 100) + '%';
      pom.style.bottom = (n * (alto - 11)) + 'px';
    } else {
      const ang = KNOB_A0 + n * KNOB_SWEEP;
      const zero = bip ? KNOB_A0 + clamp(toN(0), 0, 1) * KNOB_SWEEP : KNOB_A0;
      arc.setAttribute('d', knobArc(zero, ang, R));
      /* El ángulo va en el DIAL y no en la tapa vieja: de ahí lo leen ella y
         todo lo que gira en los otros estilos (`.m-gira`). */
      dial.style.setProperty('--r', ang + 'deg');
      /* La luz de la Corona: el mismo arco, con un `pathLength` que cuenta
         cuántos tramos de la pista recorre —`knobArc` nunca dibuja menos de
         0,4°, y aquí se cuenta igual—. La milésima de más es para que el punto
         donde acaba se encienda cuando el valor cae justo encima. */
      const sp = Math.max(0.4, Math.abs(ang - zero));
      luz.setAttribute('d', knobArc(zero, ang, R));
      luz.setAttribute('pathLength', (nCor * sp / KNOB_SWEEP + 1e-3).toFixed(4));
    }
    kv.textContent = fmt(val);
    dial.setAttribute('aria-valuenow', val);
    dial.setAttribute('aria-valuetext', fmt(val));
  };
  const commit = v => {
    const ant = val;
    val = def.step ? Math.round(v / def.step) * def.step : v;
    val = clamp(val, def.min, def.max);
    /* `snap`: un cuantizador PROPIO del parámetro, hermano de `step` y de
       `format`. `step` sólo sabe de rejillas regulares y los grados de una
       escala no lo son. Va DESPUÉS del paso y del recorte, y lo que devuelve
       se vuelve a recortar: un cuantizador puede sacar el valor del recorrido
       —el grado más cercano a 36 semitonos puede estar en 37— y el recorrido
       lo decide la ficha, no él.
       Y va AQUÍ, en `commit`, porque por aquí pasa TODO: el arrastre, la rueda,
       el teclado y el doble clic de restablecer. Así el número que se dibuja y
       el que se manda al motor son el mismo. Hacerlo en el `hook` habría
       dejado el mando diciendo +4 mientras sonaba +3.
       Y recibe DE DÓNDE VENÍA, que no es un lujo: con paso de un semitono y
       una rejilla irregular, el sitio al que lleva una flecha cae a menudo más
       cerca del grado de partida que del siguiente, así que el mando se
       quedaba clavado por mucho que se pulsara. Sabiendo de dónde viene, el
       cuantizador puede saltar al siguiente grado EN ESA DIRECCIÓN. */
    if (def.snap) val = clamp(def.snap(val, ant), def.min, def.max);
    /* Por aquí pasa todo —arrastre, rueda, teclado, restablecer—, así que
       aquí es donde la grabación de automatización se entera. */
    draw(); arecTocaDest(destK, () => onInput(val));
  };
  draw();

  /* PUSH: un mando que ademas se PULSA, como el encoder de una caja de ritmos.
     Lo estreno ModMax, donde cada paso se arrastra para darle valor y se pulsa
     para encenderlo o apagarlo. Se distingue por el UMBRAL: si el puntero no se
     movio, fue una pulsacion; si se movio, fue un giro. Sin umbral no se puede
     hacer, porque cualquier pulsacion real mueve el raton uno o dos pixeles. */
  const pintarPush = () => { if (def.push) w.classList.toggle('apagado', !def.push.activo()); };
  pintarPush();

  dial.onpointerdown = e => {
    /* MANDOS · EL BOTÓN DERECHO (16-nov-2026): sólo el botón principal lo
       arrastra. Con el derecho (o ⌃+clic en el Mac) no se captura el puntero,
       así que el menú contextual llega a la vista —«Asignar a macro», mover,
       intercambiar…— y no se apila un deshacer vacío. Fuera del Mac, Ctrl es
       ⌘ y no el botón derecho: no se salta (18-dic-2026). */
    if (e.button !== 0 || (ES_MAC && e.ctrlKey)) return;
    e.preventDefault(); dial.classList.add('act');
    onStart && onStart();
    const y0 = e.clientY, n0 = clamp(toN(val), 0, 1);
    // capturaba en el propio dial y solo escuchaba pointerup: si el gesto se
    // cancelaba, el mando se quedaba en estado .act. Ahora va por arrastre().
    arrastre(e, {
      onMove: ev => {
        const fine = ev.shiftKey ? 0.22 : 1;
        /* El mando recorre 190 px pase lo que pase; el deslizador, vez y media
           su propia altura. Con los 190 fijos había que arrastrar el triple de
           lo que mide el fader para llegar al tope, y eso se lee como que está
           roto. Vez y media —y no 1:1— porque a 1:1 un fader de 86 px da un
           1,2 % por píxel y se vuelve imposible de afinar. */
        const rec = desl ? Math.max(60, alto * 1.5) : 190;
        commit(toV(clamp(n0 + (y0 - ev.clientY) / rec * fine, 0, 1)));
      },
      onEnd: (ev, movido) => {
        dial.classList.remove('act');
        if (def.push && !movido) { def.push.pulsar(); pintarPush(); }
      },
      umbral: def.push ? 4 : 0
    });
  };
  /* Cada pointerdown del mando ya apila su deshacer —los dos clics del gesto,
     dos entradas—, así que aquí no se apila una tercera: se sueltan las
     sobrantes y queda la del primer clic. Antes restablecer un mando costaba
     tres ⌘Z para volver a donde estabas. */
  /* Un mando con PUSH no lo lleva: su detector de doble toque frena el
     manejador de arrastre con `stopImmediatePropagation()`, y en un mando que
     se pulsa dos toques seguidos son dos acciones, no un doble clic. Escrito
     en convenciones. */
  if (!def.push) restaurable(dial, () => def.d == null ? undefined : def.d, v => commit(v), 1,
    { captura: w, dentro: '.dial' });

  /* --- teclado ---
     Flechas y ⇞⇟ mueven en el espacio NORMALIZADO, igual que la rueda, para que
     un parámetro logarítmico —un corte de filtro— avance por porcentaje de
     recorrido y no por hercios: si no, la primera flecha en un corte de 20 Hz a
     20 kHz se lo llevaría a 200 Hz. Los parámetros con `step` —un modelo de
     oscilador, una octava— se mueven de uno en uno, que es lo que significan.
     El historial se agrupa: una ráfaga de flechas es UN deshacer, no treinta,
     y la ráfaga se cierra medio segundo después de la última tecla. */
  let teclaViva = false, tTecla = 0;
  const gestoTecla = () => {
    if (!teclaViva) { teclaViva = true; onStart && onStart(); }
    clearTimeout(tTecla);
    tTecla = setTimeout(() => { teclaViva = false; }, 500);
  };
  dial.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    let dn = 0, abs = null;
    const fino = e.shiftKey ? 0.25 : 1;
    if (k === 'ArrowUp' || k === 'ArrowRight') dn = 0.01 * fino;
    else if (k === 'ArrowDown' || k === 'ArrowLeft') dn = -0.01 * fino;
    else if (k === 'PageUp') dn = 0.1 * fino;
    else if (k === 'PageDown') dn = -0.1 * fino;
    else if (k === 'Home') abs = def.min;
    else if (k === 'End') abs = def.max;
    else if (k === 'Backspace' || k === 'Delete') { if (def.d == null) return; abs = def.d; }
    else return;
    e.preventDefault(); e.stopPropagation();
    gestoTecla();
    if (abs !== null) { commit(abs); return; }
    // con paso declarado, una pulsación es un paso: ni más ni menos
    if (def.step) { commit(val + Math.sign(dn) * def.step * (Math.abs(dn) > 0.05 ? 10 : 1)); return; }
    commit(toV(clamp(toN(val) + dn, 0, 1)));
  });
  dial.addEventListener('blur', () => { clearTimeout(tTecla); teclaViva = false; });
  /* Rueda del mando.
     Antes sólo se miraba el SIGNO de deltaY y cada evento movía el parámetro
     un 2 % del recorrido. Un desplazamiento de dos dedos en un trackpad genera
     decenas de eventos más la cola de inercia, así que un roce barría el mando
     de tope a tope. Ahora manda la magnitud, normalizada por `deltaMode` —hay
     navegadores que informan en líneas o en páginas, no en píxeles— y con un
     tope por evento para que un golpe de inercia no pegue un salto. */
  dial.addEventListener('wheel', e => {
    e.preventDefault();
    const porUnidad = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;   // líneas · páginas · píxeles
    const px = e.deltaY * porUnidad;
    /* 800 px de rueda recorren el mando entero, y ningún evento suelto puede
       mover más de un 5 %: así un clic de rueda de ratón —unos 100 px en
       Chrome— da un 5 % y un roce de trackpad de 90 px, un 11 %, en vez de
       barrer el mando de tope a tope. ⇧ afina a la cuarta parte. */
    const paso = clamp(-px / 800, -0.05, 0.05) * (e.shiftKey ? 0.25 : 1);
    if (!paso) return;
    commit(toV(clamp(toN(val) + paso, 0, 1)));
  }, { passive: false });

  w.setValue = v => { val = v; draw(); };
  return w;
}

})(); // ── fin de los nombres propios
