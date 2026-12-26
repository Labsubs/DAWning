/* ============================================================================
   Apertura defensiva de proyectos
   `loadEnvelope` sustituía P y DESPUÉS reconstruía el grafo. Si el proyecto
   traía cualquier cosa que esta versión no supiera montar, el error saltaba con
   P ya reemplazado: medido, un tipo de efecto desconocido daba
   «TypeError: Cannot read properties of undefined (reading 'build')», el
   trabajo que había en pantalla desaparecía del modelo, el grafo quedaba a
   medias —de 4 nodos a 3, sin instrumento— y hasta exportar dejaba de
   funcionar. Y como openProject() no envolvía la llamada, el error se iba como
   rechazo no capturado: ni un mensaje.
   Ahora la apertura es una transacción. Primero se revisa y se normaliza el
   proyecto entrante; sólo si eso sale bien se sustituye P; y si aun así el
   grafo falla, se repone el proyecto anterior y se reconstruye.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { completarParams, cadenasSeguras, migrarProyecto, cargarAudios, leerPaquete, loadEnvelope, guardarAudios, saveAsFolder, openProjectFolder, abrirCarpetaProyecto, savePack, openPack, abrirPaquete, serialize, saveProject, openProject, abrirDawning, avisarMigracion });
Object.defineProperties(globalThis, { DAWNING_FORMATO: { get: () => DAWNING_FORMATO, enumerable: true, configurable: true }, CAD_NOMBRES: { get: () => CAD_NOMBRES, enumerable: true, configurable: true }, dl: { get: () => dl, set: v => { dl = v; }, enumerable: true, configurable: true } });
const DAWNING_FORMATO = 3;

/* Valor por defecto de un parámetro, con la misma regla que newDevice */
function defParam(x) {
  return (x.d && typeof x.d === 'object') ? JSON.parse(JSON.stringify(x.d)) : x.d;
}
/* Completa los parámetros que falten en un dispositivo guardado.
   Sin esto, un proyecto anterior a que añadiéramos un mando entra con el hueco
   —el tercer LFO de Raids es el ejemplo reciente— y el panel lo lee como
   undefined. */
function completarParams(dev, reg, avisos) {
  const def = reg[dev.type];
  if (!def) { dev._desconocido = 1; avisos.push('dispositivo desconocido: ' + dev.type); return; }
  if (!dev.params) dev.params = {};
  let n = 0;
  (def.p || []).forEach(x => {
    if (dev.params[x.k] === undefined) { dev.params[x.k] = defParam(x); n++; }
  });
  if (n) avisos.push(def.n + ': ' + n + ' parámetro(s) nuevos puestos a su valor por defecto');
}

/* Revisa y normaliza un proyecto entrante. No toca nada de la sesión actual:
   devuelve el proyecto ya saneado, o lanza si no hay nada aprovechable. */
/* Surgeon estrenó dos interruptores —ratio fijo y envolvente de filtro propia—
   que vienen puestos, porque es lo que se espera de un FM. Pero un proyecto
   guardado antes de que existieran sonaba con ratios libres y con el filtro
   siguiendo al VCA: si `completarParams` les mete el valor por omisión, ese
   proyecto abre sonando distinto. Se detecta por ausencia de la clave, que es
   exactamente lo que distingue «guardado antes» de «puesto a cero a mano». */
/* Raids perdió KICK (28) y SNARE (29), y HAT bajó del 30 al 28. Un proyecto
   guardado antes de eso trae números que ahora apuntan a otro sitio, y el
   número del modelo es lo único que se guarda: sin esto, un Raids con HAT
   abriría sonando a TOY. Los dos que se han ido caen en HAT, que es la
   percusión que queda. */
/* MODULOR · un ACORDE guardado con el Modelo por encima de 7. El mando llegaba
   a 28 hasta que se recortó a los ocho acordes; el motor y el rótulo leen
   `m % 8`, pero el mando se pintaba al fondo y decía otro acorde. Se escribe
   lo que suena: el sonido no cambia y el mando dice la verdad. */
function modulorAcordeEnSuSitio(inst) {
  if (!inst || inst.type !== 'modulor' || !inst.params) return;
  for (let i = 1; i <= 4; i++) {
    const k = 'o' + i + 'm', m = Math.round(+inst.params[k] || 0);
    if (Math.round(+inst.params['o' + i + 't'] || 0) === 3 && m > 7) inst.params[k] = m % 8;
  }
}
function raidsSinPercusion(inst, avisos) {
  if (!inst || inst.type !== 'raids' || !inst.params) return;
  let n = 0;
  ['mA', 'mB'].forEach(k => {
    const v = Math.round(+inst.params[k]);
    if (v === 30) { inst.params[k] = 28; n++; }              // HAT, renumerado
    else if (v === 28 || v === 29) { inst.params[k] = 28; n++; }   // KICK y SNARE
  });
  if (n) avisos.push('Raids: ' + n + ' oscilador(es) con un modelo de percusión retirado, puestos en HAT');
}

/* MiniSQ tenía el Paso en `rate`, seis posiciones de 1/4 a 1/32, y desde el
   25-sep-2026 lo tiene en `paso`, diez de 4 compases a 1/32: la misma
   división está cuatro posiciones más allá. Cambiar de clave es lo que hace
   que un proyecto de antes se reconozca —trae `rate` y no `paso`— y que no
   pueda leerse mal: un 3 en `rate` era 1/16 y en `paso` sería 1/2.
   Se pasa el valor y los puntos de su carril de automatización, sumando
   cuatro, y se reescribe la clave del carril —`d:<id>:rate`— allí donde
   aparezca: el carril a la vista, los mapeos MIDI y las rutas de los
   moduladores la guardan como texto. */
function msqPasoAntiguo(j, proj, avisos) {
  const ids = [];
  const mira = t => (t && Array.isArray(t.midiChain) ? t.midiChain : []).forEach(d => {
    if (!d || d.type !== 'minisq' || !d.params || d.params.rate === undefined) return;
    if (d.params.paso === undefined) d.params.paso = clamp(Math.round(+d.params.rate) || 0, 0, 5) + 4;
    delete d.params.rate;
    ids.push(d.id);
    const viejo = AUTO_PRE + d.id + ':rate', nuevo = AUTO_PRE + d.id + ':paso';
    if (t.auto && Array.isArray(t.auto[viejo])) {
      t.auto[nuevo] = t.auto[viejo].map(q => Object.assign({}, q, { v: clamp(Math.round(+q.v) || 0, 0, 5) + 4 }));
      delete t.auto[viejo];
    }
  });
  (proj.tracks || []).forEach(mira);
  if (!ids.length) return;
  const nuevas = new Map(ids.map(id => [AUTO_PRE + id + ':rate', AUTO_PRE + id + ':paso']));
  const cambia = x => nuevas.get(x) || x;
  const anda = o => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string') o[k] = cambia(v);
      else if (v && typeof v === 'object') anda(v);
    }
  };
  anda(j);
  avisos.push('SQStep: el Paso de ' + ids.length + ' instancia(s) pasado a la escala de 4 compases a 1/32');
}

/* La ANCHURA de Util iba en `width`, de 0 a 2 con el original en 1, y desde el
   1-oct-2026 va en `anch`, de −1 a +1 con el original en 0: el mismo sonido,
   un número menos. Como en MiniSQ, la clave nueva es lo que delata al
   proyecto de antes. Se pasa el valor y los puntos de su carril restando uno,
   y la clave del carril —`d:<id>:width`— se reescribe allí donde aparezca: el
   carril a la vista, los mapeos MIDI y las rutas de los moduladores. Esos
   dos últimos van en recorrido de mando, que no cambia, así que basta con el
   nombre. No se avisa: suena igual. */
function utilAnchuraAntigua(j, proj) {
  const ids = [];
  const menos1 = x => +x - 1;
  const mira = t => devsDe(t, 'audio').forEach(d => {
    if (!d || d.type !== 'util' || !d.params || d.params.width === undefined) return;
    d.params.anch = menos1(d.params.width);
    delete d.params.width;
    ids.push(d.id);
    const viejo = AUTO_PRE + d.id + ':width', nuevo = AUTO_PRE + d.id + ':anch';
    if (t.auto && Array.isArray(t.auto[viejo])) {
      t.auto[nuevo] = t.auto[viejo].map(q => Object.assign({}, q, { v: menos1(q.v) }));
      delete t.auto[viejo];
    }
  });
  (proj.tracks || []).forEach(mira);
  (proj.returns || []).forEach(mira);
  mira(proj.master);
  if (!ids.length) return;
  const nuevas = new Map(ids.map(id => [AUTO_PRE + id + ':width', AUTO_PRE + id + ':anch']));
  const anda = o => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string') o[k] = nuevas.get(v) || v;
      else if (v && typeof v === 'object') anda(v);
    }
  };
  anda(j);
}

function surgeonAntiguo(inst) {
  if (!inst || inst.type !== 'surgeon' || !inst.params) return;
  const q = inst.params;
  if (q.ratFijo == null) q.ratFijo = 0;
  if (q.fEnvProp == null) q.fEnvProp = 0;
}

/* EL ANILLO DE CZ-TOP callaba la línea 1 hasta el 21-dic-2026; en el chip
   sigue sonando, y su producto sale 6 dB más abajo. Los tonos de fábrica con
   ANILLO se volvieron a nivelar —alguno, 31 dB—, así que un proyecto de antes
   que los lleve abriría con el volumen de entonces, muy alto o muy bajo: se
   le suma lo que cambió en fábrica, también a su carril de volumen. Lo delata
   la ausencia de `anl`. Aquí, el volumen que tenían, en décimas de dB. */
const CZT_ANILLO_ANTES = 'BRASS 1:-121;ACO.GUITAR:63;JAZZ GUITAR:-18;SLAP BASS:16;SYNTH.BASS:-17;HARP:35;SAXOPHONE:85;RECORDER:80;KOTO:-23;PIANO 1:-48;FUNKY CLAVI.1:-64;FUNKY CLAVI.2:34;VOICE 2:-64;MUSIC BOX:-47;XYLOPHONE:48;MARIMBA:42;AFRO-PERCUSSION:52;BELLS:-39;METALLIC SOUND:-15;SYNTH.STRINGS:-93;SYNTH.LEAD 2:-96;SYNTH.LEAD 3:0;SWEEP SOUND 1:-3;CONGA:135;STEEL DRUM:8;Light Harp:108;Funky Horn:-114;Metallic Sound · 230S:-8;Female Chorus:-129;Space Voice 2:-92;Trumpet:-4;Blues Harmonica:45;Koto · 230S:69;Shamisen:61;Elec. Piano · 230S:240;Synth Clavi.:45;Bells · 230S:-25;Carillon:3;Synth Vib. 1:200;Bell-Lyra:23;Xylophone · 230S:40;Marimba · 230S:201;Aco. Guitar 1:-43;Aco. Guitar 2:-8;Semiaco. Guitar:-90;Elec. Guitar 1:32;Elec. Bass 2 · 230S:-54;Slap Bass · 230S:108;Metallic Bass:-10;Cowbell:9;Steel Drum · 230S:6;Cavernous Sound:59;Laser Gun:14;Churchs:-5';
function cztAnilloAntiguo(t, avisos) {
  devsDe(t).forEach(d => {
    if (!d || d.type !== 'cztop' || !d.params || d.params.anl !== undefined) return;
    const q = d.params;
    q.anl = 1;
    if (Math.round(+q.rmod) !== 1) return;
    avisos.push('CZ-Top: con ANILLO ahora suena también la línea 1, como en el chip, y este sonido cambia. Los tonos de fábrica ya llevan su volumen nuevo');
    const fila = ((typeof PRESETS_FAB !== 'undefined' && PRESETS_FAB.cztop) || []).find(f => f[3].crudo === q.crudo);
    const antes = fila && CZT_ANILLO_ANTES.split(';').map(x => x.split(':')).find(x => x[0] === fila[0]);
    if (!antes) return;
    const sube = v => clamp(Math.round((+v + (fila[3].vol || 0) - antes[1] / 10) * 10) / 10, -24, 24);
    q.vol = sube(q.vol || 0);
    const c = AUTO_PRE + d.id + ':vol';
    if (t.auto && Array.isArray(t.auto[c])) t.auto[c].forEach(p => { p.v = sube(p.v); });
  });
}

/* AuralSEQ tuvo tres voces hasta el 2-oct-2026. Uno guardado entonces no
   trae la cuarta, y `completarParams` se la pondría de fábrica, SONANDO: el
   proyecto abriría con un adorno que no tenía. Se detecta por la ausencia de
   su clave y se abre callada; la M de su fila la enciende. */
function aqSinCuartaVoz(d) {
  if (!d || d.type !== 'auralseq' || !d.params || d.params.a4 !== undefined) return;
  d.params.m4 = 1;
}

/* SPEKTRA lleva desde el 25-dic-2026 el analizador de DUSKing, con otros
   parámetros. Uno de antes se conoce por no traer `vista`, y abre con las bandas
   que tenía: octavas, tercios, sextos —que son los segmentos— o la curva.
     · La escala no se puede pasar: aquélla promediaba cada banda y ésta la suma,
       que lee mucho más alto. Se pone la de fábrica, salvo en la curva, que ya
       sumaba.
     · Por lo mismo sobran tres decibelios de inclinación: con la suma, el ruido
       rosa sale recto sin ella. */
const SPK_VIEJOS = ['res', 'tilt', 'caida', 'pico'];
function spektraAntiguo(d) {
  if (!d || d.type !== 'rta' || !d.params || d.params.vista !== undefined) return;
  const p = d.params, n = k => Math.round(+p[k] || 0), res = p.res === undefined ? 1 : clamp(n('res'), 0, 3);
  p.vista = [1, 2, 5, 0][res];
  p.cuesta = res === 3 ? [0, 2, 2][n('tilt')] || 0 : n('tilt') === 2 ? 1 : 0;
  if (p.pico !== undefined) p.ret = [0, 1, 2, 4][n('pico')] || 0;
  if (res !== 3) { delete p.techo; delete p.rango; }
  SPK_VIEJOS.forEach(k => { delete p[k]; });
  [['prom', 2], ['tramo', 0], ['tramoT', 1], ['techo', 0], ['rango', 72], ['ret', 2]].forEach(([k, v]) => { if (p[k] === undefined) p[k] = v; });
}

/* LO QUE NOMBRA, SIN MARCADO, AL ABRIR (13-nov-2026).
   El escape de `escHtml` protege los sitios que se conocen; esto protege los
   que no: menús, títulos y listas que pintan nombres en veinte sitios con
   HTML, algunos a propósito (llevan negritas). Un proyecto, un preset o una
   copia de recuperación pasan por aquí antes de pintarse, y en lo que NOMBRA
   —`CAD_NOMBRES`— los ángulos se cambian por ‹ y ›: se leen igual y ya no
   abren etiquetas. No se quitan, para que el nombre siga siendo el suyo.
   Un `type` es una clave de tabla y nunca lleva nada de eso: si lo lleva, o
   si es el nombre de algo de `Object.prototype` —«constructor» es VERDAD en
   `DEVICES[tipo]` y el motor intentaría construirlo—, sale como desconocido.
   Un `color` de texto que no es hexadecimal (`COLOR_HEX`) pasa a ser el
   primero de la casa. Un número no se toca (hay parámetros que se llaman
   `color`, y un número no abre etiquetas).
   El resto de cadenas (rutas, datos codificados) no se toca. */
const CAD_NOMBRES = new Set(['name', 'nombre', 'nom', 'n', 'titulo', 'title', 'label', 'pn', 'pdn']);   // pn/pdn: el nombre de un plugin y de un parche de Pd (14-dic-2026)
function cadenasSeguras(o, prof = 0) {
  if (!o || typeof o !== 'object' || prof > 64) return;
  if (Array.isArray(o)) { for (const x of o) cadenasSeguras(x, prof + 1); return; }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      if (k === 'type') {
        if (/[<>"'&`]/.test(v) || v in Object.prototype) o[k] = '_' + v.replace(/[^\w.\/+ -]/g, '_');
      } else if (CAD_NOMBRES.has(k) && /[<>]/.test(v)) o[k] = sinAngulos(v);
      else if (k === 'color' && !COLOR_HEX.test(v)) o[k] = TRACK_COLORS[0];   // ver COLOR_HEX, junto a colPista
    } else if (v && typeof v === 'object') cadenasSeguras(v, prof + 1);
  }
}

function migrarProyecto(j) {
  // los mapeos MIDI son del 18-sep-2026: un proyecto anterior abre sin ninguno
  if (!Array.isArray(j.midiMap)) j.midiMap = [];
  const avisos = [];
  const proj = j.project || j;          // compatibilidad con .dawning antiguo
  rackSinSelector(proj);                // RACKS · SIN SELECTOR: lo que quedara de él
  if (!proj || typeof proj !== 'object') throw new Error('El archivo no contiene un proyecto');
  if (!Array.isArray(proj.tracks)) throw new Error('El proyecto no tiene pistas');
  cadenasSeguras(proj);
  pistasIdsUnicos(proj, proj.midiMap || j.midiMap);   // DUPLICAR UNA PISTA: las copias de antes, con ids propios
  /* Una marca de pista congelada rota (ver CONGELAR) se quita: la pista suena viva. */
  proj.tracks.forEach(t => { if (t && t.cong && !(typeof t.cong === 'object' && t.cong.bufId && t.cong.len > 0 && isFinite(t.cong.a))) delete t.cong; });

  const ver = +j.dawning || 1;
  if (ver > DAWNING_FORMATO) avisos.push('el archivo dice ser del formato ' + ver
    + ' y esta versión entiende el ' + DAWNING_FORMATO + ': puede que algo no se abra bien');

  // --- estructura mínima, para que nada lea undefined más adelante ---
  const base = newProject();
  ['bpm', 'sigN', 'sigD', 'name'].forEach(k => { if (proj[k] == null) proj[k] = base[k]; });
  if (!proj.loop || typeof proj.loop !== 'object') proj.loop = { a: 0, b: 8, on: false };
  if (!proj.key || typeof proj.key !== 'object') proj.key = base.key;
  /* El groove es posterior: un proyecto sin él abre RECTO, que es como sonaba
     cuando se guardó. Y se sanea el contenido, no sólo su existencia: un `m`
     que no esté en la tabla dejaría el selector en blanco y `grooveValor`
     leyendo de `GROOVES.off`, con lo que el número de la barra no diría lo
     que suena. */
  if (!proj.groove || typeof proj.groove !== 'object') proj.groove = { m: 'off', amt: 62, fig: 16 };
  /* La pista de transposición es posterior y opcional: un proyecto sin ella abre sin
     ella. Si la trae, sus escalones se sanean —números, dentro de ±12, en
     orden y con el primero en 0—, que un escalón roto transpondría a ciegas. */
  if (proj.transp != null) {
    const X = proj.transp;
    if (typeof X !== 'object' || !Array.isArray(X.pasos)) delete proj.transp;
    else {
      X.pasos = X.pasos.filter(q => q && isFinite(+q.b) && isFinite(+q.v))
        .map(q => ({ b: Math.max(0, +q.b), v: clamp(Math.round(+q.v), -TP_MAX, TP_MAX) }));
      transpOrdenar(X);
      if (!X.id) X.id = uid('t');
      if (typeof X.name !== 'string' || !X.name) X.name = TP_NOMBRE;
      if (!X.color) X.color = TRACK_COLORS[4 % TRACK_COLORS.length];
    }
  }
  if (GROOVE_RETIRADOS[proj.groove.m]) proj.groove.m = GROOVE_RETIRADOS[proj.groove.m];
  if (!GROOVES[proj.groove.m]) proj.groove.m = 'off';
  proj.groove.amt = clamp(+proj.groove.amt || 50, 50, 75);
  proj.groove.fig = (+proj.groove.fig === 8) ? 8 : 16;
  if (!Array.isArray(proj.marcas)) proj.marcas = [];
  if (!Array.isArray(proj.tempo) || !proj.tempo.length) proj.tempo = [{ b: 0, bpm: proj.bpm, curva: 0 }];
  // un proyecto importado de Live antes de que se quitara el punto de −63.072.000
  if (proj.tempo.some(x => +x.b < -1e-9)) { proj.tempo = tempoDesdeCero(proj.tempo); proj.bpm = proj.tempo[0].bpm; }
  if (!Array.isArray(proj.compases) || !proj.compases.length)
    proj.compases = [{ b: 0, n: proj.sigN, d: proj.sigD }];
  if (!Array.isArray(proj.returns)) proj.returns = [];
  if (!proj.master || typeof proj.master !== 'object') proj.master = { vol: 0, chain: [] };
  vcaMigrar(proj);
  enlaceMigrar(proj);
  if (!Array.isArray(proj.master.chain)) proj.master.chain = [];
  if (!proj.outs || typeof proj.outs !== 'object') proj.outs = { master: 0, cue: 1, cueVol: 0 };
  if (proj.outs.clickVol == null) proj.outs.clickVol = -6;
  /* El metrónomo iba solo a la escucha previa cuando la había. Desde el
     2-oct-2026 sale por el máster salvo que se elija otra cosa —lo pidió Lord
     Labsubs—, y un proyecto de antes no trae la elección: abre por el máster,
     que es lo que se pidió que hiciera siempre de fábrica. */
  proj.outs.clickCue = proj.outs.clickCue === true;
  if (!proj.calidad) proj.calidad = '24';
  /* Regla de panorama: un proyecto guardado antes de que existiera no la trae,
     y tiene que abrirse con la 0 —potencia constante, lo que hacía DAWning— o
     sonaría distinto de como se guardó. */
  proj.panLaw = clamp(Math.round(+proj.panLaw || 0), 0, PAN_LEYES.length - 1);
  // sin el campo, quitado: es lo que hacían todos sus clips, que llevaban plock 0
  proj.plock = proj.plock ? 1 : 0;
  /* CLIPS DEL DISCO · el conmutador: 0 AUTOMÁTICA, 1 EN MEMORIA, 2 DEL DISCO. */
  proj.clipsLec = [0, 1, 2].includes(+proj.clipsLec) ? +proj.clipsLec : 0;

  /* EQ3 se retiró cuando llegó EQ4, que hace lo suyo y más. No se convierte
     solo —tres bandas fijas no se corresponden con cuatro móviles, y traducir
     mal es peor que no traducir— así que se quita y se dice DÓNDE estaba, que
     es lo único que hace falta para volver a montarlo. Se hace aquí, antes de
     `completarParams`, para que no acabe de dispositivo desconocido: esa rama
     es para un proyecto de una versión más nueva, y EQ3 no vuelve. */
  /* Difusión de Revival: hasta hoy llegaba a 1,00 y ahí se acoplaba. El
     worklet ya no pasa de 0,80, así que un proyecto guardado con el mando más
     arriba suena bien igual — pero el mando diría 1,00 mientras suena a 0,80, y
     un control que miente es peor que un control con menos recorrido. */
  {
    let bajados = 0;
    const cap = d => {
      if (d && d.type === 'riiiverb' && d.params && +d.params.diff > 0.8) { d.params.diff = 0.8; bajados++; }
    };
    devCanales(proj).forEach(c => devsDe(c).forEach(cap));
    if (bajados) avisos.push('Revival: la Difusión llegaba a 1,00 y se acoplaba; ahora el tope es 0,80'
      + (bajados > 1 ? ' (' + bajados + ' instancias bajadas)' : ''));
  }

  {
    const sitios = [];
    const quita = (arr, donde) => {
      if (!Array.isArray(arr)) return;
      for (let i = arr.length - 1; i >= 0; i--)
        if (arr[i] && arr[i].type === 'eq3') {
          arr.splice(i, 1);
          if (sitios.indexOf(donde) < 0) sitios.push(donde);
        }
    };
    proj.tracks.forEach((t, i) => {
      const donde = t && t.name ? t.name : 'pista ' + (i + 1);
      devListas(t).forEach(x => quita(x.lista, donde));
    });
    (proj.returns || []).forEach((t, i) => devListas(t).forEach(x => quita(x.lista, t && t.name ? t.name : 'retorno ' + (i + 1))));
    devListas(proj.master).forEach(x => quita(x.lista, 'el máster'));
    if (sitios.length) avisos.push('EQ3 ya no existe: se ha quitado de ' + sitios.join(', ')
      + '. Lo sustituye EQFour, pero hay que ponerlo a mano');
  }

  msqPasoAntiguo(j, proj, avisos);
  utilAnchuraAntigua(j, proj);

  const canal = t => {
    if (!Array.isArray(t.chain)) t.chain = [];
    if (!Array.isArray(t.midiChain)) t.midiChain = [];
    if (!Array.isArray(t.clips)) t.clips = [];
    /* Los ajustes por algoritmo de warp viven en `c.wp` y se crean con el clip,
       así que un clip que venga sin ellos —de una versión anterior a que
       existieran, o de un .dawning editado a mano— tumbaba el editor de audio
       en cuanto se seleccionaba: `aeExtras` lee `c.wp.grain` sin preguntar.
       Es la misma idea que `completarParams` para los dispositivos, aplicada a
       los clips. */
    t.clips.forEach(c2 => {
      if (c2 && c2.bufId && !c2.wp) c2.wp = {
        grain: 2048, cycle: 1024, xcorr: false,
        s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0
      };
    });
    if (!Array.isArray(t.sends)) t.sends = [];
    // FUERA EL GROOVE DE LA PISTA (23-nov-2026): el audio ya no sigue al groove
    delete t.groove;
    if (t.h == null) t.h = 68;
    if (t.vol == null) t.vol = 0;
    if (t.pan == null) t.pan = 0;
    /* Los euclídeos de los pads, a EuclidBeats (ver EUCLIDBEATS): antes de
       completar los dispositivos MIDI, que ya los cuenta. */
    ebDesdePads(t, avisos);
    devsDe(t, 'audio').forEach(d => { dxMigrar(d, proj, avisos); spektraAntiguo(d); completarParams(d, DEVICES, avisos); });
    devsDe(t, 'midi').forEach(d => { aqSinCuartaVoz(d); completarParams(d, MIDIFX, avisos); });
    cztAnilloAntiguo(t, avisos);
    if (t.inst) { surgeonAntiguo(t.inst); raidsSinPercusion(t.inst, avisos); modulorAcordeEnSuSitio(t.inst); completarParams(t.inst, INSTS, avisos); }
  };
  proj.tracks.forEach(canal);
  /* El Lanzador es del 9-oct-2026: un proyecto anterior abre con sus ocho
     escenas vacías. Y se sanea lo que traiga: cada pista, un hueco por
     escena, con un clip o null. */
  if (!proj.lanz || typeof proj.lanz !== 'object' || !Array.isArray(proj.lanz.escenas) || !proj.lanz.escenas.length) proj.lanz = lzNuevo();
  proj.lanz.escenas = proj.lanz.escenas.filter(e => e && typeof e === 'object').map((e, i) => {
    const x = { id: e.id || uid('e'), name: typeof e.name === 'string' ? e.name : String(i + 1) };
    const bpm = lzTempoEscena(e);
    if (bpm != null) x.bpm = bpm;
    const sg = lzSgSanear(e.sg, true);       // ACCIONES DE SEGUIMIENTO
    if (sg) x.sg = sg;
    return x;
  });
  if (!proj.lanz.escenas.length) proj.lanz = lzNuevo();
  if (!LZ_CUANT.some(([k]) => k === proj.lanz.cuant)) proj.lanz.cuant = '1c';
  if (proj.lanz.sgOff !== true) delete proj.lanz.sgOff;
  proj.tracks.forEach(t => {
    const sl = Array.isArray(t.slots) ? t.slots : [];
    t.slots = proj.lanz.escenas.map((_, i) => (sl[i] && typeof sl[i] === 'object' && sl[i].id) ? sl[i] : null);
    t.slots.forEach(c2 => {
      if (c2 && c2.bufId && !c2.wp) c2.wp = { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 };
    });
  });
  proj.returns.forEach(canal);

  /* Enrutado a grupos: un proyecto anterior no tiene `dest`, y un `dest` que
     apunte a una pista que ya no está —o a un tipo que no es grupo— tiene que
     caer al máster en vez de dejar la pista muda. Los ciclos los deshace el
     motor, pero se avisa aquí, que es donde el usuario puede entenderlo. */
  const grupos = new Set(proj.tracks.filter(t => t.type === 'group').map(t => t.id));
  proj.tracks.forEach(t => {
    if (t.dest === undefined) t.dest = null;
    if (t.dest != null && !grupos.has(t.dest)) {
      t.dest = null;
      avisos.push('una pista salía a un grupo que ya no existe: vuelve al máster');
    }
  });

  /* Cadenas laterales: una fuente que ya no está deja el compresor con una
     referencia muerta. Se pasa a disparo interno y se dice. */
  const canales = new Set(proj.tracks.concat(proj.returns).map(t => t.id));
  const limpiarSc = d => {
    if (d.sc && !canales.has(d.sc)) {
      d.sc = null;
      avisos.push('un compresor se disparaba desde una pista que ya no existe: pasa a disparo interno');
    }
  };
  devCanales(proj).forEach(c => devsDe(c, 'audio').forEach(d => limpiarSc(d)));
  devsDe(proj.master, 'audio').forEach(d => { spektraAntiguo(d); completarParams(d, DEVICES, avisos); });

  if (!proj.clipsGrupo) { gruposEnRejilla(proj, j.assets); proj.clipsGrupo = 1; }

  // los avisos repetidos se agrupan: veinte pistas con el mismo efecto viejo
  // no tienen por qué dar veinte líneas
  const vistos = new Map();
  avisos.forEach(a => vistos.set(a, (vistos.get(a) || 0) + 1));
  return { proj, avisos: [...vistos].map(([a, n]) => a + (n > 1 ? ' (×' + n + ')' : '')) };
}

/* LO GRABADO EN UN GRUPO ANTES DEL 22-DIC-2026 lleva dentro la latencia de las
   pistas del grupo (ver `clipsTarde`, motor.js). Ahora la pone el lector, así
   que a esos clips se les quita de la cabeza, corriendo la entrada: suenan
   donde sonaban y se ven en su sitio. Se reconocen por el nombre de la
   muestra, el de la pista y la hora; lo traído de otra pista no la lleva. En
   bucle no se tocan: correr la entrada dejaría un hueco en cada vuelta. */
function gruposEnRejilla(proj, assets) {
  const conHora = /^(.*) (\d{4}-\d\d-\d\d \d\d\.\d\d\.\d\d.*|\d{1,2}:\d\d:\d\d.*)$/;
  const tomas = new Set((assets || []).filter(a => a && conHora.test(a.name || '')).map(a => a.id));
  const grupos = proj.tracks.filter(t => t.type === 'group' && Array.isArray(t.clips) && t.clips.some(c => c && tomas.has(c.bufId)));
  if (!grupos.length) return;
  const sr = ctx ? ctx.sampleRate : 48000;
  let pdc; try { pdc = calcularPDC(proj, sr); } catch (e) { globalThis.calla?.(e); return; }
  grupos.forEach(t => {
    const c0 = pdc.canal.get(t.id), seg = c0 ? c0.in / sr : 0;
    if (!seg) return;
    t.clips.forEach(c => {
      if (!c || c.loop || !tomas.has(c.bufId)) return;
      c.offset = (+c.offset || 0) + seg;
      (c.tomas || []).forEach(k => { if (tomas.has(k.bufId)) k.offset = (+k.offset || 0) + seg; });
    });
  });
}

/* Los audios de un proyecto, al `P` que ya está puesto. `fetchAsset` da sus
   bytes; `blobAsset`, si quien abre sabe, el archivo sin leerlo. Devuelve los
   nombres de los que faltan. Aparte de `loadEnvelope` porque EL TALLER de
   DUSKing abre un proyecto sin montar un motor que suene. */
async function cargarAudios(j, fetchAsset, blobAsset) {
  const missing = [];
  /* CLIPS DEL DISCO: con `blobAsset` —quien abre sabe dar el ARCHIVO de cada
     audio sin leerlo—, lo que va a leerse del disco se decide antes de
     descodificar nada, y se monta leyendo sólo su cabecera. */
  const aDisco = blobAsset ? await clipDiscoPlan(j.assets || [], blobAsset) : null;
  for (const a of (j.assets || [])) {
    if (BUFFERS.has(a.id)) continue;
    const dd = aDisco && aDisco.get(a.id);
    if (dd) {
      const arch = String(a.file || '').split('/').pop();
      clipDiscoMontar(a.id, a.name, dd.f, dd.cab, dd.firma, dd.h, CLIP_EXT_DISCO.test(arch) ? arch : null);
      if (dd.copia) await clipCopiaMontada(a.id, dd, arch);
      continue;
    }
    let bytes = null;
    try { bytes = await fetchAsset(a.file); } catch (e) { globalThis.calla?.(e) }
    if (!bytes) { missing.push(a.name); BUFNAMES.set(a.id, a.name); continue; }
    try {
      const copy = bytes.slice(0);
      const buf = await decodificarAudio(copy.buffer, a.name);
      BUFFERS.set(a.id, buf); E.registerBuffer(a.id, buf); buildPeaks(a.id, buf);
      BUFNAMES.set(a.id, a.name); ORIG.set(a.id, { bytes, name: a.name });
    } catch (e) { missing.push(a.name); }
  }
  /* Sin índice de audios —formato viejo, o los .dawning que esta misma versión
     escribía con `assets: []`— se marcan los que falten recorriendo el
     proyecto. La comprobación era `!j.assets`, que un array vacío no cumple. */
  if (!j.assets || !j.assets.length) {
    P.tracks.forEach(t => {
      t.clips.concat(lzClips(t)).forEach(c => { if (c.bufId && !BUFFERS.has(c.bufId)) missing.push(c.name || 'audio'); });
      if (t.cong && t.cong.bufId && !BUFFERS.has(t.cong.bufId)) missing.push((t.name || 'audio') + ' ❄');
      if (!t.inst) return;
      if (t.inst.sampleBufId && !BUFFERS.has(t.inst.sampleBufId))
        missing.push(BUFNAMES.get(t.inst.sampleBufId) || 'muestra de ' + t.name);
      const pads = t.inst.params && t.inst.params.pads;
      if (pads) Object.keys(pads).forEach(n => {
        const sc = pads[n].src;
        if (sc && sc.k === 'buf' && sc.id && !BUFFERS.has(sc.id))
          missing.push(BUFNAMES.get(sc.id) || 'pad ' + n);
      });
      const rm = t.inst.type === 'romplakt' && t.inst.params && t.inst.params.rmp;
      if (rm && rm.z) {
        /* Las que se leían del disco no faltan: se leen de su librería
           (ver ROMPLAKT · leer del disco). */
        const sin = new Set(rm.z.filter(z => z.b && !BUFFERS.has(z.b) && !(rm.dd && rm.dd.m && rm.dd.m[z.b])).map(z => z.b));
        if (sin.size) missing.push('Romplakt · ' + (rm.n || t.name) + ' · ' + sin.size + ' ' + T('muestras'));
      }
    });
  }
  return missing;
}
async function loadEnvelope(j, fetchAsset, blobAsset) {
  /* Fase 1: revisar el archivo SIN tocar la sesión. Si esto lanza, no se ha
     cambiado nada y el proyecto que hubiera en pantalla sigue exactamente
     igual. */
  const { proj, avisos } = migrarProyecto(j);
  if (DUSK) DISCO.migrar(proj);

  /* Fase 2: sustituir, con la sesión anterior guardada para poder volver. */
  const anterior = { P };
  if (typeof calentarFin === 'function') calentarFin('para');   // EL PLAY DE CALENTAR del proyecto de antes, si iba
  H.push();
  P = proj; E.P = P; tempoInvalidar();
  E.lz.clear(); E.lzTempos = []; V.lzSel = null;
  /* LOS AJUSTES DE AUDIO SON DE LA MÁQUINA (Lord Labsubs, 4-oct-2026).
     Un proyecto viejo trae `j.audio` y se copiaba en `AUD` sin reiniciar el
     motor: el diálogo enseñaba la frecuencia, el búfer y los bits del
     proyecto y el motor seguía con los de antes, y la entrada y la salida de
     este ordenador quedaban pisadas por las del que lo guardó. Se ignora. */
  try {
    E.rebuild();
  } catch (e) {
    /* Fase 3: el grafo no se ha podido montar. Antes esto dejaba el proyecto a
       medio cargar y el motor destrozado; ahora se repone lo que había. */
    P = anterior.P; E.P = P; tempoInvalidar();
    try { E.rebuild(); } catch (e2) { globalThis.calla?.(e2) }
    H.u.pop(); H.badge();
    syncTop(); renderAll();
    throw new Error('No se pudo montar el proyecto (' + (e.message || e)
      + '). Se ha dejado como estaba.');
  }
  P._avisos = avisos;                     // los recoge quien haya abierto
  const missing = await cargarAudios(j, fetchAsset, blobAsset);
  V.selTrack = clamp(V.selTrack, -1, P.tracks.length - 1);
  V.selClipId = null;
  V.pistasSel.clear();          // proyecto nuevo, selección nueva
  V.tomas = null; V.tomasO = null; V.tomaEscucha = null;   // y el carril de tomas del proyecto anterior se cierra
  /* Un carril que apunta a un dispositivo que ya no está no puede mover nada.
     Se retira aquí, con el proyecto ya montado, en vez de dejar un carril
     fantasma que el selector no sabe ni nombrar. */
  {
    let podados = 0;
    [...P.tracks, ...(P.returns || []), P.master].forEach(c => { if (c) podados += autoPodar(c); });
    if (podados) avisos.push(podados + ' carril(es) de automatización apuntaban a dispositivos que ya no están: se han retirado');
  }
  syncTop(); renderAll();
  /* Lo que se descodificó y es largo, a su copia de trabajo o a la zona. */
  if (typeof clipDiscoProgramar === 'function') clipDiscoProgramar();
  // recién abierto = igual que en disco. El H.push() de arriba lo había marcado.
  if (typeof marcarGuardado === 'function') marcarGuardado();
  /* Romplakt: las muestras que se leían del disco, de su librería. No se
     espera: si falta el permiso o la carpeta, lo pide su panel. */
  if (typeof rmpReabrirDisco === 'function') rmpReabrirDisco(true);
  await bitAlAbrir(j);                                    // BITÁCORA: la suya, o una que empieza aquí
  setTimeout(() => { try { diaAlAbrir(); } catch (e) { globalThis.calla?.(e) } }, 1200);   // DIARIO DE SESIÓN: la tarjeta
  /* EL PLAY DE CALENTAR (reloj-del-planificador.js): para que el primer play
     de verdad no corte, uno callado en cuanto el motor esté tranquilo. */
  if (typeof calentarArranque === 'function') calentarArranque();
  return missing;
}

/* Los audios de `collectAssets`, a su carpeta. La de un proyecto y la de un
   disco de DUSKing se escriben igual. */
async function guardarAudios(sdir, assets) {
  for (const a of assets) {
    const fh = await sdir.getFileHandle(a.name, { create: true });
    if (a.blob) {
      /* Del disco: el archivo, copiado sin pasar por memoria —salvo que la
         copia SEA el archivo: un proyecto abierto de esta carpeta—, y desde
         ahora se lee de la copia, que es la que va con el proyecto. */
      let mismo = false;
      try { mismo = !!(a.h && a.h.isSameEntry && await a.h.isSameEntry(fh)); } catch (e) { mismo = false; }
      if (!mismo) { const w = await fh.createWritable(); await natEscribir(w, a.blob); await w.close(); }
      clipDiscoRepuntar(a.id, await fh.getFile(), fh);
      continue;
    }
    const w = await fh.createWritable(); await w.write(a.bytes); await w.close();
    if (a.copia) await clipCopiaTrasGuardar(a.id, await fh.getFile(), fh);
  }
}

/* ---------- carpeta de proyecto ---------- */
/* Guardar en carpeta.
   Tres cosas que no hacía:
     · La calidad venía fijada a '24' desde ⌘S y desde el menú, así que quien
       hubiera guardado con «Archivos originales» veía cómo el primer ⌘S le
       transcodificaba a WAV todos sus MP3 y AIFF. Ahora la elección vive en el
       proyecto y se guarda con él.
     · Siempre abría el selector de carpeta, aunque ya hubiera una: no existía
       un «guardar» sin diálogo. Ahora ⌘S escribe donde ya estaba, y sólo
       pregunta la primera vez o si se pide otra carpeta a propósito.
     · Las muestras que dejaban de usarse se quedaban en Samples/ para siempre.
       Ahora se cuentan y se ofrece retirarlas — se pregunta, porque borrar
       archivos del disco de alguien no se hace en silencio. */
async function saveAsFolder(quality, pedirCarpeta) {
  if (!window.showDirectoryPicker) { toast('Tu navegador no permite escribir carpetas. Usa el paquete .dawnpack.', 6000); return; }
  quality = quality || P.calidad || '24';
  let pdir = null, preguntada = false;
  if (!pedirCarpeta && PROJDIR) {
    /* Un handle guardado puede haber perdido el permiso de escritura entre
       sesiones. Se pide antes de intentar escribir, para no fallar a mitad. */
    try {
      let per = 'granted';
      if (PROJDIR.queryPermission) per = await PROJDIR.queryPermission({ mode: 'readwrite' });
      if (per !== 'granted' && PROJDIR.requestPermission) per = await PROJDIR.requestPermission({ mode: 'readwrite' });
      if (per === 'granted') pdir = PROJDIR;
    } catch (e) { pdir = PROJDIR; }
  }
  if (!pdir) {
    let root;
    /* Empieza en la carpeta de DAWning ▸ Proyectos, si la hay; si no, donde
       se guardó la última vez (`id`) (GUARDAR UN PROYECTO NUEVO). */
    const ini = await dwcSub('Proyectos');
    try { root = await window.showDirectoryPicker(ini ? { mode: 'readwrite', startIn: ini } : { mode: 'readwrite', id: 'dawning-proyectos' }); } catch (e) { return; }
    preguntada = true;
    const nom = safeName(P.name || 'Proyecto') + ' Project';
    /* Elegir la propia «Nombre Project» no crea otra dentro. Y una que ya
       tiene proyecto no se pisa sin preguntar: `create: true` la abría y
       escribía encima sin decir nada. */
    if (root.name === nom) pdir = root;
    else {
      let ya = null;
      try { ya = await root.getDirectoryHandle(nom); await ya.getFileHandle('proyecto.dawning'); } catch (e) { ya = null; }
      if (ya) {
        const r = await elegirEntre('Guardar proyecto',
          `<p>${escHtml(T('Ya hay un proyecto «{x}» en esa carpeta').replace('{x}', nom))}</p><div class="note-box">${T('Si lo sustituyes, se escribe encima.')}</div>`,
          ['Cancelar', 'Sustituirlo'], 0);
        if (r !== 1) return;
      }
      try { pdir = ya || await root.getDirectoryHandle(nom, { create: true }); }
      catch (e) { toast(T('No se pudo crear la carpeta: ') + e.message, 7000); return; }
    }
  }
  toast('Recopilando audio…');
  try {
    const sdir = await pdir.getDirectoryHandle('Samples', { create: true });
    const assets = await collectAssets(quality, sdir);
    await guardarAudios(sdir, assets);
    const fh = await pdir.getFileHandle('proyecto.dawning', { create: true });
    const w = await fh.createWritable(); await w.write(envelope(assets)); await w.close();
    PROJDIR = pdir; PROJPACK = null;
    proyectoNombrar(pdir.name);
    P.calidad = quality;
    marcarGuardado();
    natGrabTrasGuardar(assets);
    recienteApuntar(pdir, 'carpeta');
    toast(T('Guardado en «{x}» · {n} audio(s), {t}').replace('{x}', pdir.name).replace('{n}', assets.length)
      .replace('{t}', fmtSize(assets.reduce((s, a) => s + assetTam(a), 0)))
      + (preguntada ? '' : ' · ' + T('⌘S vuelve aquí sin preguntar')), 6000);
    await limpiarHuerfanas(sdir, assets);
  } catch (e) { toast(T('Error al guardar: ') + e.message, 7000); }
}

/* Muestras que ya no usa el proyecto. Se listan primero y se borran después:
   recorrer el directorio mientras se borran de él da resultados inconsistentes
   en algunos navegadores. */
async function limpiarHuerfanas(sdir, assets) {
  if (!sdir.entries) return 0;
  const vivos = new Set(assets.map(a => a.name));
  const sobran = [];
  try {
    for await (const [nombre, h] of sdir.entries())
      if (h.kind === 'file' && !vivos.has(nombre)) sobran.push(nombre);
  } catch (e) { return 0; }
  if (!sobran.length) return 0;
  const lista = sobran.slice(0, 8).join('\n') + (sobran.length > 8 ? '\n…y ' + (sobran.length - 8) + ' más' : '');
  if (!confirm(`En Samples/ hay ${sobran.length} archivo(s) que este proyecto ya no usa:\n\n${lista}\n\n¿Retirarlos de la carpeta?`))
    { toast(sobran.length + ' muestra(s) sin usar siguen en Samples/', 5000); return 0; }
  let n = 0;
  for (const nombre of sobran) { try { await sdir.removeEntry(nombre); n++; } catch (e) { globalThis.calla?.(e) } }
  toast(n + ' muestra(s) sin usar retiradas de Samples/', 5000);
  return n;
}

async function openProjectFolder() {
  if (!window.showDirectoryPicker) { toast('Tu navegador no permite abrir carpetas'); return; }
  let pdir;
  try { pdir = await window.showDirectoryPicker(); } catch (e) { return; }
  return abrirCarpetaProyecto(pdir);
}
/* Lo que se hace con la carpeta, separado del diálogo que la pide: lo usa
   también Abrir recientes, que no tiene diálogo. Devuelve si se ha abierto. */
async function abrirCarpetaProyecto(pdir) {
  try {
    const fh = await pdir.getFileHandle('proyecto.dawning');
    const j = JSON.parse(await (await fh.getFile()).text());
    let sdir = null;
    try { sdir = await pdir.getDirectoryHandle('Samples'); } catch (e) { globalThis.calla?.(e) }
    const missing = await loadEnvelope(j, async path => {
      if (!sdir) return null;
      const h = await sdir.getFileHandle(path.replace(/^Samples\//, ''));
      return new Uint8Array(await (await h.getFile()).arrayBuffer());
    }, async path => {
      if (!sdir) return null;
      const h = await sdir.getFileHandle(path.replace(/^Samples\//, ''));
      return { f: await h.getFile(), h };
    });
    PROJDIR = pdir; PROJH = null; PROJPACK = null;
    proyectoNombrar(pdir.name);
    toast(missing.length ? `Proyecto abierto · faltan ${missing.length} audio(s)` : 'Proyecto abierto con todo su audio', 5000);
    avisarMigracion();
    recienteApuntar(pdir, 'carpeta');
    return true;
  } catch (e) {
    // el mensaje de la carga defensiva es más útil que el genérico de carpeta
    toast(/proyecto|formato|pistas|montar/i.test(e.message || '')
      ? 'No se pudo abrir: ' + e.message
      : 'No encuentro proyecto.dawning en esa carpeta. Elige la carpeta «… Project».', 8000);
    return false;
  }
}

/* ---------- paquete en un solo archivo ---------- */
/* `enSitio`: encima del paquete del proyecto (PROJPACK), sin diálogo. El
   permiso de escritura se pide ANTES de recopilar el audio, con el gesto de
   ⌘S todavía vivo —recopilar puede tardar más de lo que dura el gesto—, y un
   asa que llegó por Abrir sólo trae permiso de lectura. Negado, se cae al
   diálogo de siempre. Sobrescribir el paquete del que se están leyendo los
   audios del disco no los rompe: el navegador escribe en un archivo aparte y
   lo cambia por el viejo al cerrar, y `clipDiscoTrasPaquete` los apunta al
   nuevo. */
async function paquetePermiso(h) {
  try {
    let per = 'granted';
    if (h.queryPermission) per = await h.queryPermission({ mode: 'readwrite' });
    if (per !== 'granted' && h.requestPermission) per = await h.requestPermission({ mode: 'readwrite' });
    return per === 'granted' ? h : null;
  } catch (e) { return h; }
}
async function savePack(quality, enSitio) {
  quality = quality || P.calidad || '24';
  const sitio = enSitio && PROJPACK ? await paquetePermiso(PROJPACK) : null;
  toast('Recopilando audio…');
  try {
    const assets = await collectAssets(quality);
    P.calidad = quality;
    const files = [{ name: 'proyecto.dawning', data: new TextEncoder().encode(envelope(assets)) }];
    for (const a of assets) files.push(await zipEntradaAudio('Samples/' + a.name, a));
    const blob = zipWrite(files);
    const fname = safeName(P.name || 'proyecto') + '.dawnpack';
    if (sitio || window.showSaveFilePicker) {
      try {
        /* «Guardar paquete…» abre el diálogo donde está el del proyecto y con
           su nombre: el «guardar como» de un paquete. Si el navegador no
           acepta empezar ahí —el paquete se ha movido o borrado—, sin eso. */
        let h = sitio;
        if (!h) {
          const opc = { suggestedName: PROJPACK ? PROJPACK.name : fname,
            types: [{ description: 'Paquete DAWning', accept: { 'application/zip': ['.dawnpack'] } }] };
          try { h = await window.showSaveFilePicker(PROJPACK ? Object.assign({ startIn: PROJPACK }, opc) : opc); }
          catch (e) { if (e.name === 'AbortError' || !PROJPACK) throw e; h = await window.showSaveFilePicker(opc); }
        }
        const w = await h.createWritable(); await w.write(blob); await w.close();
        await clipDiscoTrasPaquete(h, files);
        PROJPACK = h;
        proyectoNombrar(h.name);
        marcarGuardado();
        natGrabTrasGuardar(assets);
        recienteApuntar(h, 'paquete');
        toast(sitio
          ? T('Guardado en «{x}» · {n} audio(s), {t}').replace('{x}', h.name).replace('{n}', assets.length).replace('{t}', fmtSize(blob.size))
          : T('Paquete guardado · {n} audio(s) · {t}').replace('{n}', assets.length).replace('{t}', fmtSize(blob.size))
            + (PROJDIR ? '' : ' · ' + T('⌘S vuelve aquí sin preguntar')), 6000);
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        /* Encima del suyo no se descarga otro: eso no es guardar el proyecto. */
        if (sitio) { toast(T('Error al guardar: ') + e.message, 7000); return; }
      }
    }
    dl(blob, fname);
    // el paquete lleva TODO el proyecto: por descarga cuenta como guardado
    // igual que por el selector de archivo. saveProject() ya lo hacía en su
    // ruta de respaldo; aquí faltaba, y el título se quedaba con el punto de
    // «sin guardar» después de haber guardado de verdad.
    marcarGuardado();
    natGrabTrasGuardar(assets);
    toast(T('Paquete descargado · {t}').replace('{t}', fmtSize(blob.size)), 5000);
  } catch (e) { toast(T('Error al empaquetar: ') + e.message, 7000); }
}

async function openPack() {
  let file = null, h = null;
  try {
    if (window.showOpenFilePicker) {
      [h] = await window.showOpenFilePicker({
        types: [{ description: 'Paquete DAWning', accept: { 'application/zip': ['.dawnpack', '.zip'] } }]
      });
      file = await h.getFile();
    } else {
      const i = el('input'); i.type = 'file'; i.accept = '.dawnpack,.zip';
      file = await new Promise(r => { i.onchange = () => r(i.files[0]); i.click(); });
    }
  } catch (e) { return; }
  if (!file) return;
  return abrirPaquete(file, h);
}
/* Un paquete por dentro: el sobre del proyecto (`j`) y cómo se leen sus audios,
   `bytes` y `blob` (ver `cargarAudios`).
   CLIPS DEL DISCO: el paquete no se lee entero. Del índice del final sale dónde
   está cada archivo, y se lee lo que haga falta: el proyecto, los audios que
   van a memoria, y de los que se leen del disco, nada —se leen DENTRO del
   paquete, que va sin comprimir—. Un ZIP sin índice legible se lee entero,
   como siempre. */
async function leerPaquete(file) {
  const ix = await zipIndice(file).catch(e => { if (/STORE/.test(e.message)) throw e; return null; });
  const entries = ix ? null : zipRead(await file.arrayBuffer());
  const bytes = async path => {
    if (entries) return entries.get(path) || null;
    const e = ix.get(path);
    return e ? new Uint8Array(await file.slice(e.o, e.o + e.n).arrayBuffer()) : null;
  };
  const head = await bytes('proyecto.dawning');
  if (!head) throw new Error('El paquete no contiene proyecto.dawning');
  const firma = clipDiscoFirma(file);
  return { j: JSON.parse(new TextDecoder().decode(head)), bytes, blob: ix ? async path => {
    const e = ix.get(path);
    return e ? { f: file.slice(e.o, e.o + e.n), firma: firma + '@' + e.o } : null;
  } : null };
}
/* Lo que se hace con el paquete. `h` es su asa, si el navegador la dio: sin
   ella —el <input> de los navegadores sin el API— no hay sitio que recordar. */
async function abrirPaquete(file, h) {
  try {
    const { j, bytes, blob } = await leerPaquete(file);
    const missing = await loadEnvelope(j, bytes, blob);
    /* Un paquete no tiene carpeta donde volver a escribir. Sin soltar la del
       proyecto anterior, ⌘S guardaba ESTE encima de AQUÉL —y ofrecía retirar
       de su Samples/ los audios que «ya no se usan»—. Lo mismo al abrir un
       .dawning y con Proyecto nuevo; Importar DAWproject ya lo hacía. */
    PROJDIR = null; PROJH = null;
    /* …pero sí tiene su asa: ⌘S guarda encima de él (PROJPACK). */
    PROJPACK = h || null;
    proyectoNombrar((h && h.name) || file.name);
    toast(missing.length ? `Paquete abierto · faltan ${missing.length} audio(s)` : 'Paquete abierto con todo su audio', 5000);
    avisarMigracion();
    if (h) recienteApuntar(h, 'paquete');
    return true;
  } catch (e) { toast(T('No se pudo abrir: ') + e.message, 8000); return false; }
}

/* ---------- .dawning suelto: solo referencias ---------- */
/* Escribía `envelope([])`, es decir `assets: []`, y ahí se juntaban dos cosas:
   el bucle que busca audios ausentes no daba ninguna vuelta, y el respaldo
   para el formato antiguo —`if (!j.assets)`— tampoco entraba, porque un array
   vacío es truthy. Resultado: el contador de ausentes valía siempre 0, se
   anunciaba «Proyecto abierto» con todos los clips mudos y el aviso de
   revincular era código muerto que no se disparaba nunca.
   Un .dawning no lleva los audios, pero sí tiene que decir CUÁLES espera.
   usedBuffers() ya recorre los tres sitios de donde salen: clips, muestra de
   instrumento y pads de Drammar. */
function serialize() {
  return envelope([...usedBuffers()].map(id => ({ id, name: BUFNAMES.get(id) || 'muestra' })));
}

async function saveProject(as) {
  const data = serialize();
  try {
    if (window.showSaveFilePicker && (as || !PROJH)) {
      PROJH = await window.showSaveFilePicker({
        suggestedName: (P.name || 'proyecto') + '.dawning',
        types: [{ description: 'Proyecto DAWning (sin audio)', accept: { 'application/json': ['.dawning'] } }]
      });
    }
    if (PROJH) {
      const w = await PROJH.createWritable(); await w.write(data); await w.close();
      marcarGuardado();
      proyectoNombrar(PROJH.name);
      recienteApuntar(PROJH, 'dawning');
      toast(T('Guardado ') + PROJH.name + ' (sin audio: usa carpeta o paquete para incluirlo)', 6000);
      return;
    }
  } catch (e) { if (e.name === 'AbortError') return; }
  dl(new Blob([data], { type: 'application/json' }), (P.name || 'proyecto') + '.dawning');
  marcarGuardado();
}
function dl(blob, name) {
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
async function openProject() {
  let text = null, h = null;
  try {
    if (window.showOpenFilePicker) {
      [h] = await window.showOpenFilePicker({ types: [{ description: 'Proyecto DAWning', accept: { 'application/json': ['.dawning', '.json'] } }] });
      text = await (await h.getFile()).text();
    } else {
      const i = el('input'); i.type = 'file'; i.accept = '.dawning,.json';
      text = await new Promise(r => { i.onchange = async () => r(await i.files[0].text()); i.click(); });
    }
  } catch (e) { return; }
  return abrirDawning(text, h);
}
/* Lo que se hace con el texto de un .dawning; `h`, su asa si la hay —desde
   Abrir recientes es la que se recordó—, y «Guardar solo el proyecto…»
   vuelve a escribir en ella, como al abrirlo con el diálogo. */
async function abrirDawning(text, h) {
  /* Sin este try, un proyecto que no se pudiera montar tiraba un rechazo no
     capturado y el usuario no veía absolutamente nada. */
  let missing;
  try { missing = await loadEnvelope(JSON.parse(text), async () => null); }
  catch (e) { toast(T('No se pudo abrir: ') + (e.message || e), 8000); return false; }
  /* El asa sólo cuando ya está abierto: si no se monta, se queda el de antes
     con su sitio. Sin asa —el <input> de los navegadores sin el API—, sin
     sitio; y la carpeta del anterior, fuera (ver `abrirPaquete`). */
  PROJH = h || null; PROJDIR = null; PROJPACK = null;
  proyectoNombrar(h && h.name);
  toast(missing.length
    ? `Abierto. Faltan ${missing.length} audio(s): abre la carpeta y pulsa «Revincular»`
    : 'Proyecto abierto');
  avisarMigracion();
  if (h) recienteApuntar(h, 'dawning');
  return true;
}

/* Los avisos de la migración se enseñan aparte del resultado de la apertura:
   son cosas que el usuario debe saber pero que no impiden trabajar. */
function avisarMigracion() {
  const a = P._avisos; P._avisos = null;
  if (!a || !a.length) return;
  setTimeout(() => modal('Al abrir el proyecto', `<div class="iomsg" style="margin:0">
    <b>Se ha abierto, pero hay cosas que conviene que sepas:</b>
    <ul style="margin:9px 0 0 18px">${a.map(x => '<li>' + escHtml(x) + '</li>').join('')}</ul>
    <br>Los dispositivos que esta versión no conoce <b>no se han perdido</b>: siguen
    guardados en el proyecto y volverán a funcionar donde existan.</div>`,
    [['Entendido', closeModal, true]]), 700);
}
})(); // ── fin de los nombres propios
