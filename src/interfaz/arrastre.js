/* ============================================================================
   arrastre() · una sola primitiva para todos los arrastres
   Había diez copias del mismo patrón —mousemove/mouseup enganchados a window,
   sin captura de puntero— y por tanto diez copias del mismo fallo: al soltar el
   botón fuera de la ventana del navegador el mouseup no llegaba nunca, los
   listeners no se quitaban y el control seguía pegado al ratón. Ninguna
   contemplaba pointercancel, así que un gesto interrumpido dejaba lo mismo.

   Aquí se usa Pointer Events con setPointerCapture sobre documentElement —un
   elemento que nunca se destruye, a diferencia de los clips y las notas, que se
   recrean a mitad de arrastre— y se cierra con pointerup y con pointercancel.

     arrastre(e, {
       onMove(ev, movido)  cada movimiento, ya superado el umbral
       onEnd(ev, movido)   siempre, pase lo que pase
       umbral              px que hay que recorrer antes del primer onMove (0 = ninguno)
     })

   Devuelve { cancelar() } por si el llamador necesita cortarlo por su cuenta.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { guardarAudio, cargarAudio, filasDeTomas, autoMetaConOn, autoPartes, autoDispositivos, autoBuscaDev, autoFamiliaGrupo, autoPadPartes, autoLaneDeParam });
Object.defineProperties(globalThis, { arrastre: { get: () => arrastre, set: v => { arrastre = v; }, enumerable: true, configurable: true }, P: { get: () => P, set: v => { P = v; }, enumerable: true, configurable: true }, ctx: { get: () => ctx, set: v => { ctx = v; }, enumerable: true, configurable: true }, E: { get: () => E, set: v => { E = v; }, enumerable: true, configurable: true }, AUD: { get: () => AUD, set: v => { AUD = v; }, enumerable: true, configurable: true }, SINK_FALLO: { get: () => SINK_FALLO, set: v => { SINK_FALLO = v; }, enumerable: true, configurable: true }, V: { get: () => V, enumerable: true, configurable: true }, CLIPBOARD: { get: () => CLIPBOARD, set: v => { CLIPBOARD = v; }, enumerable: true, configurable: true }, NOTEBOARD: { get: () => NOTEBOARD, set: v => { NOTEBOARD = v; }, enumerable: true, configurable: true }, AUTO_H: { get: () => AUTO_H, enumerable: true, configurable: true }, TH_BASE: { get: () => TH_BASE, enumerable: true, configurable: true }, TOMA_H: { get: () => TOMA_H, enumerable: true, configurable: true }, TH: { get: () => TH, enumerable: true, configurable: true }, AUTO_PRE: { get: () => AUTO_PRE, enumerable: true, configurable: true }, AUTO_ON: { get: () => AUTO_ON, enumerable: true, configurable: true }, autoClave: { get: () => autoClave, enumerable: true, configurable: true }, AUTO_PADS: { get: () => AUTO_PADS, enumerable: true, configurable: true }, nomDev: { get: () => nomDev, set: v => { nomDev = v; }, enumerable: true, configurable: true }, autoAutomatizable: { get: () => autoAutomatizable, enumerable: true, configurable: true } });
function arrastre(e, opts) {
  opts = opts || {};
  const id = e && e.pointerId != null ? e.pointerId : null;
  const raiz = document.documentElement;
  const x0 = e ? e.clientX : 0, y0 = e ? e.clientY : 0;
  const umbral = opts.umbral == null ? 0 : opts.umbral;
  let movido = umbral <= 0, cerrado = false;

  if (id != null && raiz.setPointerCapture) { try { raiz.setPointerCapture(id); } catch (err) { globalThis.calla?.(err) } }

  const mv = ev => {
    if (id != null && ev.pointerId != null && ev.pointerId !== id) return;
    if (!movido) {
      if (Math.abs(ev.clientX - x0) < umbral && Math.abs(ev.clientY - y0) < umbral) return;
      movido = true;
    }
    // Ctrl/⌘ mientras se arrastra = sin rejilla. Alt ya estaba cogido por duplicar.
    SNAP_OFF = !!(ev.ctrlKey || ev.metaKey);
    opts.onMove && opts.onMove(ev, movido);
  };
  const fin = ev => {
    if (cerrado) return;
    if (id != null && ev && ev.pointerId != null && ev.pointerId !== id) return;
    cerrado = true;
    removeEventListener('pointermove', mv, true);
    removeEventListener('pointerup', fin, true);
    removeEventListener('pointercancel', fin, true);
    if (id != null && raiz.releasePointerCapture) { try { raiz.releasePointerCapture(id); } catch (err) { globalThis.calla?.(err) } }
    opts.onEnd && opts.onEnd(ev, movido);
    SNAP_OFF = false;             // la bandera no sobrevive al gesto
  };
  addEventListener('pointermove', mv, true);
  addEventListener('pointerup', fin, true);
  addEventListener('pointercancel', fin, true);
  return { cancelar: fin };
}

let P = newProject();
let ctx = null, E = null;
/* Ajustes de audio. Se recuerdan entre sesiones: antes no, y era un fallo con
   consecuencias que no parecían suyas. Al elegir la interfaz de salida se
   llama a setSinkId y ahí es donde aparecen las salidas independientes —una
   Clarett de 16 pasa de un par a ocho—, pero al recargar la página AUD volvía
   a sus valores de fábrica, el contexto caía en la salida predeterminada del
   sistema y las ocho parejas desaparecían. Con un Zoom o un monitor HDMI
   robando el predeterminado, el síntoma era «de pronto ya no detecta mis
   salidas». Se guardaba el tema y no la interfaz. */
let AUD = { sr: 48000, buffer: 512, bits: 24, inputId: '', outputId: '', recComp: 0, recCuant: 'no', bloque: 128, motor: 'chrome', motorAparato: '', motorEntrada: '', motorBuffer: 128, motorHilos: 0, motorAdelanto: 20, plEjec: 'marca' };
const AUD_CLAVE = 'dawning.audio';
let SINK_FALLO = null;      // por qué no se pudo usar la salida elegida
function guardarAudio() {
  try { localStorage.setItem(AUD_CLAVE, JSON.stringify(AUD)); } catch (e) { globalThis.calla?.(e) }
}
function cargarAudio() {
  try {
    const v = JSON.parse(localStorage.getItem(AUD_CLAVE) || 'null');
    if (!v || typeof v !== 'object') return;
    // se copian sólo las claves conocidas, y sólo si el tipo cuadra
    Object.keys(AUD).forEach(k => {
      if (v[k] !== undefined && typeof v[k] === typeof AUD[k]) AUD[k] = v[k];
    });
  } catch (e) { globalThis.calla?.(e) }
}
const V = {
  ppb: 26, selTrack: 0, selClipId: null, view: 'arr', pane: 'pr',
  prPpb: 64, noteH: 11, prScroll: 60, dragging: null, snap: 0.5, fantasmas: false,
  rec: false, recStart: 0, recTrack: null, vz: 1, autoFade: true,
  bFilter: '', bOpen: { e: true },   // acordeón: una sola abierta (renderBrowser)
  tool: 'sel', sel: new Set(), nsel: new Set(),  // clips y notas seleccionados
  selKind: 'trk', selRet: 0, prTool: 'sel',
  /* Pistas seleccionadas, por id. `selTrack` sigue siendo LA pista con el foco
     —la que manda en el panel de detalle, en la cadena y en dónde caen las
     cosas—, y siempre está dentro de este conjunto. El conjunto es lo que
     permite mover, borrar o colorear varias de una vez. Por id y no por índice
     porque reordenar cambia los índices y no las pistas. */
  pistasSel: new Set(),
  /* Rango de tiempo: {a, b, pistas:[índices]}. Es otra cosa que la selección
     de clips —marca un tramo del compás sobre unas pistas— y es lo que
     permite borrar dos compases, insertar silencio o recortar a lo marcado
     sin tener que partir los clips a mano antes. */
  rango: null,
  /* Carril de tomas abierto: el identificador del grupo de tomas que se está
     comparando, o null. Sólo uno a la vez —comping es mirar UNA cosa. */
  tomas: null,
  tomasO: null,          // su origen: separa un montaje de sus copias (CARRIL DE TOMAS)
  tomaEscucha: null      // la toma que se escucha en todo el montaje: { g, i, o, L }
};
let CLIPBOARD = null, NOTEBOARD = null;
/* altura de pista en pantalla = altura del modelo × zoom vertical */
const AUTO_H = 48;                       // alto del carril de automatización
const TH_BASE = t => Math.max(20, Math.round(t.h * V.vz));
const TOMA_H = 22;                       // alto de cada fila del carril de tomas
/* ¿cuántas filas de tomas hay que dibujar bajo esta pista? */
function filasDeTomas(t) {
  if (!V.tomas) return 0;
  let n = 0;
  (t.clips || []).forEach(c => {
    if ((c.grupoTomas || c.id) === V.tomas && c.tomas && c.tomas.length > n) n = c.tomas.length;
  });
  return n;
}
const TH = t => TH_BASE(t) + (t.autoView ? AUTO_H : 0) + filasDeTomas(t) * TOMA_H;

/* ============================================================================
   Automatización · definición de carriles
   Cada carril declara su rango y cómo se lee, para que el mismo código sirva
   para volumen (dB con la curva del fader), paneo (bipolar) y envíos (0–1).
   ========================================================================== */
/* ---- parámetros de dispositivo como destino de automatización ----
   La clave de un carril de dispositivo es `d:<id del dispositivo>:<parámetro>`.
   Va por el **id** y no por la posición en la cadena porque el id viaja en el
   proyecto y sobrevive a mover un efecto de sitio; con el índice, arrastrar el
   Delay por delante del Filtro habría cambiado de golpe qué automatiza cada
   carril. Y la definición del carril se DERIVA de la misma tabla de la que
   salen los paneles: un mando nuevo aparece en la automatización sin que nadie
   lo copie a una segunda lista. */
const AUTO_PRE = 'd:';
/* EL BYPASS COMO UN MANDO MÁS. El encendido de un dispositivo de la cadena no
   está en `dev.params` sino en `dev.on`, así que no salía en ninguna ficha ni,
   por tanto, en la automatización. En vez de una segunda lista de carriles se
   le da una ficha de mando —un conmutador de dos posiciones, escalonado— que
   se AÑADE a la del dispositivo al listar sus carriles (`autoMetaConOn`), y el
   resto lo hace la maquinaria de siempre: selector de carriles, dibujo,
   grabación, mapeo y MCP. Lo único que sabe que `_on` es especial es lo que
   LEE o ESCRIBE el valor: `autoDestinoDev` (suena), `devMidiAuto` (MIDI),
   `autoEstatico` y `ponerValorDev` (el modelo). Va `hidden` para que las
   superficies de control (Mackie, Push) no lo pongan entre los mandos, y los
   que reparten valores al azar o los toman de destino lo saltan. El
   instrumento no lleva: no tiene bypass. */
const AUTO_ON = { k: '_on', n: 'Encendido', sw: ['Apagado', 'Encendido'], min: 0, max: 1, step: 1, d: 1, hidden: true };
const AUTO_META_ON = new WeakMap();
function autoMetaConOn(m) {
  let x = AUTO_META_ON.get(m);
  if (!x || x.src !== m.p) {
    x = { src: m.p, meta: Object.assign({}, m, { p: (m.p || []).concat([AUTO_ON]) }) };
    AUTO_META_ON.set(m, x);
  }
  return x.meta;
}
const autoClave = (dev, k) => AUTO_PRE + dev.id + ':' + k;
function autoPartes(k) {
  if (typeof k !== 'string' || k.slice(0, 2) !== AUTO_PRE) return null;
  const i = k.indexOf(':', 2);
  if (i < 0) return null;
  return { devId: k.slice(2, i), p: k.slice(i + 1) };
}
/* ---- instrumentos con los mandos dentro de la rejilla de pads ----
   Drammar y FMDrums no declaran sus mandos en `INSTS[...].p`: viven dentro del
   objeto `pads`, uno por pad, así que la automatización no los veía y el
   selector sólo ofrecía «Volumen». Aquí se declara de dónde sacar la lista y
   qué pads hay, y cada pad pasa a ser su propio GRUPO en el selector, que es
   lo que hace manejable tener noventa y seis carriles posibles.
   La clave de un carril de pad lleva el número de nota delante: «36/tim». */
const AUTO_PADS = {
  spsdrums: {
    params: () => SPS_PARAMS,
    pads: dev => SPS_NOTAS.map((n, i) => {
      const pd = (dev.params.pads || {})[n];
      return { nota: n, nom: (pd && pd.nom) || SPS_KIT[i].nom };
    })
  },
  peakdrums: {
    params: () => PKD_PARAMS,
    pads: dev => {
      const o = [];
      for (let i = 0; i < PKD_N; i++) {
        const n = PKD_NOTA0 + i, pd = (dev.params.pads || {})[n];
        o.push({ nota: n, nom: (pd && pd.nom) || pkdPad(i).nom });
      }
      return o;
    }
  },
  fmdrums: {
    params: () => FMD_PARAMS,
    pads: dev => {
      const o = [];
      for (let i = 0; i < FMD_N; i++) {
        const n = FMD_NOTA0 + i, pd = (dev.params.pads || {})[n];
        o.push({ nota: n, nom: (pd && pd.nom) || ('Pad ' + (i + 1)) });
      }
      return o;
    }
  },
  drammar: {
    /* Con pad, los suyos: los de muestra o, si es sintetizado, los de pad que
       siguen valiendo y los de su modelo (ver DRAMMAR · LOS PADS SINTETIZADOS).
       Sin pad, todos: lo piden quienes buscan la definición de una clave. */
    params: (dev, nota) => drParamsPad(dev && nota != null ? ((dev.params.pads || {})[nota] || null) : undefined),
    /* Los pads de Drammar nacen a demanda, así que aquí sólo salen los que ya
       existen en el proyecto —los que ha dibujado el panel o ha tocado una
       nota—. Un pad que nadie ha mirado todavía no tiene nada que automatizar. */
    pads: dev => Object.keys(dev.params.pads || {})
      .map(n => ({ nota: +n, nom: (dev.params.pads[n].nom) || ('Pad ' + n) }))
      .sort((a, b) => a.nota - b.nota)
  }
};
/* La lista de parámetros de un pad es la del panel con la nota por delante en
   la clave y el nombre del pad como SECCIÓN, que es lo que agrupa la lista del
   segundo desplegable. Se recuerda porque `autoDispositivos()` se llama en
   cada repintado de la cabecera y fabricar noventa y seis objetos por pista y
   por cuadro es justo lo que el comentario de más abajo pide no hacer; la
   clave del recuerdo incluye el nombre porque el pad se puede renombrar. */
const AUTO_PAD_CACHE = new Map();
function autoPadParams(tipo, nota, nom, dev) {
  /* En Drammar la lista cambia con la caja del pad: va en la clave. */
  const pd = dev && dev.params && dev.params.pads ? dev.params.pads[nota] : null;
  const caja = pd && pd.src && pd.src.k === 'syn' ? pd.src.caja : '';
  const clave = tipo + ':' + nota + ':' + nom + ':' + caja;
  let l = AUTO_PAD_CACHE.get(clave);
  if (!l) {
    l = (AUTO_PADS[tipo].params(dev, nota) || []).map(x => Object.assign({}, x, { k: nota + '/' + x.k, sec: nom }));
    AUTO_PAD_CACHE.set(clave, l);
    if (AUTO_PAD_CACHE.size > 400) AUTO_PAD_CACHE.clear();   // renombrar mucho no debe crecer sin fin
  }
  return l;
}
/* Qué dispositivos de un canal se pueden automatizar, EN ORDEN DE SEÑAL: los
   dispositivos MIDI, el instrumento —con un grupo por pad si los tiene— y la cadena
   de audio.
   Los dispositivos MIDI estuvieron fuera a propósito con este argumento: «son
   funciones puras de la posición que se resuelven al planificar, no tienen
   nodo que mover mientras suena». Lo primero es cierto y lo segundo también,
   pero la conclusión no: precisamente porque son funciones de la posición,
   automatizarlos es pasarles una copia con los parámetros que les tocan en ese
   pulso. No hace falta mover nada en el hilo de audio. */
/* El nombre de un dispositivo para la automatización y las listas: el de su
   ficha; el de un plugin, el del plugin (no «Plugin»). */
function nomDev(d, m) {
  if (d && (d.type === 'plugin' || d.type === 'plugininst') && d.params && d.params.pn) return sinAngulos(d.params.pn);
  const f = m || (d && ((typeof DEVICES !== 'undefined' && DEVICES[d.type]) || (typeof INSTS !== 'undefined' && INSTS[d.type]) || (typeof MIDIFX !== 'undefined' && MIDIFX[d.type])));
  return (f && f.n) || (d && d.type) || '';
}
function autoDispositivos(canal) {
  const out = [];
  if (!canal) return out;
  (canal.midiChain || []).forEach((d, i) => {
    const m = MIDIFX[d.type]; if (!m) return;
    out.push({ dev: d, meta: autoMetaConOn(m), grupo: 'M' + (i + 1) + ' · ' + nomDev(d, m) });
    autoDispRamas(d, 'M' + (i + 1), out);
  });
  if (canal.inst && INSTS[canal.inst.type]) {
    const m = INSTS[canal.inst.type];
    /* Un instrumento es UN grupo, con todos sus mandos dentro. Los pads no
       abren nueve grupos distintos —se probó y no era lo que se espera al
       elegir «FMDrums» en la caja de la izquierda—: son secciones dentro de la
       lista de la derecha, que es donde el desplegable ya las sabe agrupar. */
    const pads = AUTO_PADS[canal.inst.type];
    let ps = m.p || [];
    if (pads) pads.pads(canal.inst).forEach(x => {
      ps = ps.concat(autoPadParams(canal.inst.type, x.nota, x.nom, canal.inst));
    });
    /* El grupo se llama como el instrumento, a secas. La caja de la izquierda
       es estrecha y con «Instrumento · FMDrums» delante lo que se recortaba era
       justo el nombre, que es lo único que hace falta leer; los efectos ya se
       distinguen porque llevan su número («1 · Delay», «M1 · ARPeg»). */
    out.push({ dev: canal.inst, meta: ps === m.p ? m : { n: m.n, p: ps }, grupo: nomDev(canal.inst, m) });
    autoDispRamas(canal.inst, nomDev(canal.inst, m), out);
  }
  /* PATCHCALLER: en una pista MIDI sin instrumento, su hueco —el banco y el
     programa del aparato externo— se automatiza como un instrumento más. */
  else if (!canal.inst && canal.type === 'midi' && canal.midiPrg && canal.midiPrg.type === 'patchc' && huecoInstrumento.ficha)
    out.push({ dev: canal.midiPrg, meta: huecoInstrumento.ficha, grupo: 'MIDIBay' });
  (canal.chain || []).forEach((d, i) => {
    const m = DEVICES[d.type]; if (!m) return;
    out.push({ dev: d, meta: autoMetaConOn(m), grupo: (i + 1) + ' · ' + nomDev(d, m) });
    autoDispRamas(d, '' + (i + 1), out);
  });
  return out;
}
/* Lo de dentro de un Rack, detrás de él: cada rama es un canal en pequeño, así
   que sale de la misma función, con el sitio delante —«2/1 › 1 · Filtr», el
   Rack 2, su rama 1—. Sin ramas no añade nada. */
function autoDispRamas(d, pre, out) {
  devRamas(d).forEach((rm, j) => autoDispositivos(rm).forEach(x =>
    out.push(Object.assign({}, x, { grupo: pre + '/' + (j + 1) + ' › ' + x.grupo }))));
}
/* Con los pads, un mismo dispositivo sale en VARIOS grupos —uno por pad—, así
   que buscarlo por id ya no basta: hay que quedarse con el grupo que de verdad
   declara ese parámetro. Con un dispositivo normal hay uno solo y esto es el
   mismo `find` de antes. */
function autoBuscaDev(canal, pr) {
  const ds = autoDispositivos(canal).filter(x => x.dev.id === pr.devId);
  if (ds.length <= 1) return ds[0] || null;
  return ds.find(x => (x.meta.p || []).some(y => y.k === pr.p)) || null;
}
/* De qué familia es el dispositivo de un grupo, para teñir el selector con el
   mismo color que su panel. El Mezclador no es un dispositivo: no tiene. */
function autoFamiliaGrupo(canal, nombre) {
  if (!nombre || nombre === 'Mezclador') return '';
  const d = autoDispositivos(canal).find(x => x.grupo === nombre);
  return d ? familiaDev(d.dev.type) : '';
}
/* Nota y mando de una clave de pad, o null si no lo es */
function autoPadPartes(pk) {
  const i = typeof pk === 'string' ? pk.indexOf('/') : -1;
  return i > 0 ? { nota: +pk.slice(0, i), k: pk.slice(i + 1) } : null;
}
/* ¿este parámetro se puede dibujar en un carril? Los que guardan un objeto
   —la rejilla de pads de Drammar— no son un número y no tienen curva. */
/* `noauto` lo pusieron los destinos de Lefo, que guardan una CADENA: un carril
   de automatizacion no sabria interpolar entre dos textos. */
const autoAutomatizable = p => !!p && !!p.k && !p.noauto && !(p.d && typeof p.d === 'object');

/* RACKS · EL NOMBRE DE LAS MACROS (fase 10, 16-nov-2026): una macro de una
   Cadena con nombre puesto se llama así en todo lo que nombra un mando desde
   fuera de su panel —el Push, la Superficie de Control, TouchDAWn, el carril de
   automatización, el mapeo, el MCP—, porque todos lo leen de su carril. Sin
   nombre, «Macro N», como siempre. */
function rackNomParam(dev, p) {
  /* (la ranura de un plugin: el nombre de su parámetro) */
  if (dev && p && (dev.type === 'plugin' || dev.type === 'plugininst') && /^ra\d+$/.test(p.k)) { const x = plRanuras(dev)[+p.k.slice(2) - 1]; return x ? x.n || null : null; }
  /* (un CC asignable de MIDIBay: su número, «CC 74»; sin número, «CC 1») */
  if (dev && p && dev.type === 'patchc' && /^cc\dv$/.test(p.k)) { const nn = Math.round(+(dev.params || {})[p.k.slice(0, 3) + 'n'] || 0); return nn > 0 ? 'CC ' + (nn - 1) : null; }
  if (!dev || !p || !esRack(dev.type) || !/^m\d+$/.test(p.k) || +p.k.slice(1) > RACK_MACROS || !Array.isArray(dev.macNom)) return null;
  const x = String(dev.macNom[+p.k.slice(1) - 1] || '').trim();
  return x || null;
}
function autoLaneDeParam(dev, p, grupo) {
  const esOpts = !!p.opts;
  const lista = p.sw || p.opts || null;          // conmutadores y desplegables
  const min = esOpts ? 0 : (p.min != null ? p.min : 0);
  const max = esOpts ? Math.max(1, p.opts.length - 1) : (p.max != null ? p.max : 1);
  const lg = !!p.log && min > 0;
  const paso = esOpts ? 1 : (p.step || 0);
  const rango = (max - min) || 1;
  // la misma normalización que usa el mando, para que la curva del carril y el
  // recorrido del potenciómetro sean la misma
  const aN = v => lg ? Math.log(clamp(v, min, max) / min) / Math.log(max / min)
                     : (clamp(v, min, max) - min) / rango;
  const aV = n => {
    let v = lg ? min * Math.pow(max / min, clamp(n, 0, 1)) : min + clamp(n, 0, 1) * rango;
    if (paso) v = Math.round(v / paso) * paso;
    return clamp(v, min, max);
  };
  const porDef = esOpts ? Math.max(0, p.opts.indexOf(p.d)) : (p.d != null ? +p.d : min);
  const num = v => {
    const a = Math.abs(v);
    return a >= 10000 ? (v / 1000).toFixed(1) + 'k' : a >= 1000 ? (v / 1000).toFixed(2) + 'k'
      : a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
  };
  return {
    k: autoClave(dev, p.k), n: rackNomParam(dev, p) || p.n || p.k, grupo, sec: p.sec || '',
    min, max, def: porDef, u: lista ? '' : (p.u || ''),
    escalon: !!(paso || lista),                 // sin rampa: se mantiene y salta
    aY: v => 1 - aN(v), deY: y => aV(1 - y),
    /* Lo que se lee es lo que dice el panel: el rótulo de la opción, no su
       clave —`lowpass`, `sawtooth`—, y un conmutador, traducido. */
    fmt: v => {
      if (!lista) return num(v);
      const i = clamp(Math.round(v), 0, lista.length - 1);
      return p.opts ? rotuloOpcion(p, i) : T(lista[i] || '');
    }
  };
}

})(); // ── fin de los nombres propios
