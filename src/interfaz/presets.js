/* ============================ PRESETS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { presetClase, presetFicha, resumenDev, presetFamilia, presetDestinoGuardar, presetDeDev, presetMigrar, presetDestinoCargar, presetParamsPara, presetAplicar, presetNuevoDev, presetsFab, presetOrdenar, presetPorCat, presetArrancar, presetElegirCarpeta, presetReabrir, presetLeer, presetEscribir, presetExiste, presetGuardarDialogo, presetItemsLista, presetItemsFab, presetItemsUsuario, presetItemsPanel, presetRotulo, preLista, preSelector, presetDePayload });
Object.defineProperties(globalThis, { PRESET_FORMATO: { get: () => PRESET_FORMATO, enumerable: true, configurable: true }, PRESET_INSTANCIA: { get: () => PRESET_INSTANCIA, enumerable: true, configurable: true }, PRESET_PAD_INSTANCIA: { get: () => PRESET_PAD_INSTANCIA, enumerable: true, configurable: true }, PRESET_CATS: { get: () => PRESET_CATS, enumerable: true, configurable: true }, PRESET_CAT_EN: { get: () => PRESET_CAT_EN, enumerable: true, configurable: true }, PRESET_CATS_PROPIAS: { get: () => PRESET_CATS_PROPIAS, enumerable: true, configurable: true }, presetCatNombre: { get: () => presetCatNombre, enumerable: true, configurable: true }, presetNombre: { get: () => presetNombre, enumerable: true, configurable: true }, presetEsc: { get: () => presetEsc, enumerable: true, configurable: true }, presetConRutas: { get: () => presetConRutas, enumerable: true, configurable: true }, presetCopia: { get: () => presetCopia, enumerable: true, configurable: true }, PRESET_ACORDEON_MIN: { get: () => PRESET_ACORDEON_MIN, enumerable: true, configurable: true }, PRESET_ABIERTA: { get: () => PRESET_ABIERTA, enumerable: true, configurable: true }, presetEnAcordeon: { get: () => presetEnAcordeon, enumerable: true, configurable: true }, presetCatRotulo: { get: () => presetCatRotulo, enumerable: true, configurable: true }, PRE: { get: () => PRE, enumerable: true, configurable: true }, presetHayCarpetas: { get: () => presetHayCarpetas, enumerable: true, configurable: true }, presetArchivo: { get: () => presetArchivo, enumerable: true, configurable: true }, presetsUsuario: { get: () => presetsUsuario, enumerable: true, configurable: true } });
/* ============================================================================
   PRESETS · guardar y cargar los ajustes de un dispositivo
   Un preset es lo que hay en `dev.params` de un dispositivo, con nombre y
   categoría. Valen para los cinco tipos de la cadena —instrumentos, cajas de
   ritmos, efectos, dispositivos MIDI y moduladores— por la misma puerta,
   porque los cinco guardan su estado igual. Los ajustes de una CADENA no se
   guardan como preset: lo decidió Lord Labsubs, no tiene sentido.

   Hay dos bancos:
     · el de FÁBRICA, que viaja dentro de este archivo (`PRESETS_FAB`, en su
       banner, justo detrás). Cada preset lleva sólo lo que cambia respecto a la
       ficha, así que se lee encima de un dispositivo recién hecho.
     · los del USUARIO, archivos `.dawnpreset` (JSON) en una CARPETA SUYA,
       elegida una vez con `showDirectoryPicker`. El permiso se recuerda en
       IndexedDB (almacén `sesion`, clave `carpetaPresets`): un handle de
       carpeta es clonable y se puede guardar ahí. Al volver a abrir DAWning el
       navegador suele pedir permiso otra vez, y eso exige un gesto: por eso el
       menú y el navegador ofrecen «Volver a abrir» en vez de abrirla solos.
       Un `.dawnpreset` lleva TODOS los parámetros, no sólo los cambiados: un
       archivo tiene que significar lo mismo aunque cambie un valor de fábrica.

   Lo que NO viaja en un preset, porque apunta a otra cosa del proyecto:
     · la pista MIDI que escuchan aTuna y Gospelia (`mtr`), el mapa de
       Romplakt (`rmp`), la ranura que enseña Chompler (`sel`);
     · en los pads, el patrón euclídeo (`euc`) y la muestra (`src`): un kit es
       un sonido, no un patrón, y una muestra es del proyecto;
     · la cadena lateral (`dev.sc`), que ni siquiera está en `params`.
   Al cargar, todo eso se queda como estaba en el dispositivo.
   Los DESTINOS de un modulador (`r1d`…`r8d`) y el objetivo de Randomer
   (`dest`) apuntan al id de otro dispositivo, que no existe en otra pista.
   Se guardan como TIPO y MANDO —`@filter:freq`— y al cargar se buscan en el
   canal: el primer dispositivo de ese tipo. Si no hay ninguno, la ruta queda
   vacía. Un preset sin destinos —los de fábrica— no los toca: el modulador
   conserva los que tenga.

   Un preset VIEJO pasa por `migrarProyecto`, igual que un proyecto: se mete en
   un proyecto de una pista y se saca de ahí. Así las claves renombradas
   (`width` → `anch` de Util, `rate` → `paso` de MiniSQ…) se traducen solas y
   no hay una segunda lista de migraciones que mantener.

   El dispositivo recuerda qué preset se le cargó (`dev.pre = {n, en}`) para
   enseñarlo en su cabecera. Tocarle un mando no lo borra, como en cualquier
   DAW: es «de dónde salió», no «lo que es».
   ========================================================================== */
const PRESET_EXT = '.dawnpreset';
const PRESET_FORMATO = 1;
const PRESET_INSTANCIA = { vamp: ['irb', 'irb2'], atuna: ['mtr'], gospelia: ['mtr'], romplakt: ['rmp', 'lec'], granulizer: ['sel'], chompler: ['sel'], ripper: ['dst'], markov: ['mid'], harmoclip: ['dstA', 'dstB'], automid: ['dstT', 'dstB', 'dstV'], drumx: ['dst', 'mx', 'gol'], datamod: ['dms'] };
const PRESET_PAD_INSTANCIA = ['euc', 'src'];   // `euc`: el euclídeo que tenían los pads hasta el 22-nov-2026
const PRESET_RUTAS = 8;
/* Las categorías, en el orden en que se enseñan, y su nombre en inglés. Van por
   aquí y no por el diccionario de la interfaz porque «Voces» ya es una clave
   —las voces de un sintetizador, «Voices»— y aquí son las de un cantante. */
const PRESET_CATS = {
  inst: ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'],
  drum: ['Techno', 'House', 'Electro', 'Hip hop', 'Industrial', 'Clásicas', 'Experimentales', 'Acústicas', 'Lo-fi'],
  fx: ['Voces', 'Guitarras', 'Bajos', 'Sintes', 'Baterías', 'Teclas', 'Bus', 'Máster', 'Espacio', 'Ecos', 'Modulación', 'Distorsión', 'Lo-fi', 'Ritmo', 'Creativos', 'Utilidad'],
  mfx: ['Acordes', 'Arpegios', 'Techno', 'House', 'Disco', 'Electro', 'Acid', 'Trance', 'Ambient', 'Hip hop', 'Funk', 'Breaks', 'Dub', 'Minimal', 'Experimentales', 'Utilidad'],
  mod: ['Lentos', 'Rítmicos', 'Aleatorios', 'Envolventes', 'Secuencias', 'Experimentales']
};
const PRESET_CAT_EN = {
  'Bajos': 'Basses', 'Leads': 'Leads', 'Pads': 'Pads', 'Teclas': 'Keys', 'Órganos': 'Organs', 'Metales': 'Brass',
  'Cuerdas': 'Strings', 'Plucks': 'Plucks', 'Stabs': 'Stabs', 'Campanas': 'Bells', 'Percusión': 'Percussion', 'Texturas': 'Textures',
  'Drones': 'Drones', 'Experimentales': 'Experimental', 'Techno': 'Techno', 'House': 'House', 'Electro': 'Electro',
  'Hip hop': 'Hip hop', 'Industrial': 'Industrial', 'Clásicas': 'Classic', 'Acústicas': 'Acoustic', 'Lo-fi': 'Lo-fi',
  'Voces': 'Vocals', 'Guitarras': 'Guitars', 'Sintes': 'Synths', 'Baterías': 'Drums', 'Bus': 'Bus', 'Máster': 'Master',
  'Espacio': 'Space', 'Ecos': 'Echoes', 'Modulación': 'Modulation', 'Distorsión': 'Distortion', 'Ritmo': 'Rhythm',
  'Creativos': 'Creative', 'Utilidad': 'Utility', 'Acordes': 'Chords', 'Arpegios': 'Arpeggios', 'Disco': 'Disco',
  'Acid': 'Acid', 'Trance': 'Trance', 'Ambient': 'Ambient', 'Funk': 'Funk', 'Breaks': 'Breaks', 'Dub': 'Dub',
  'Minimal': 'Minimal', 'Lentos': 'Slow', 'Rítmicos': 'Rhythmic', 'Aleatorios': 'Random', 'Envolventes': 'Envelopes',
  'Secuencias': 'Sequences', 'Kits de fábrica': 'Factory kits'
};
/* Un dispositivo cuyos presets son los kits de su aparato los agrupa como los
   reparte el aparato —por paquete, no por estilo— y en ese orden. Guardar uno
   propio sigue ofreciendo las de su familia. */
const PRESET_CATS_PROPIAS = { lxrdrums: ['Kits de fábrica', 'Sound Pack 1', 'Sound Pack 2'] };
const presetCatNombre = c => (IDIOMA === 'en' && PRESET_CAT_EN[c]) || (IDIOMA === 'ca' && PRESET_CAT_CA[c]) || c || '';
/* Un nombre de preset es del usuario o de fábrica: no pasa por el diccionario.
   Los de fábrica traen el suyo en inglés. */
const presetNombre = p => (p && (IDIOMA === 'en' && p.en ? p.en : IDIOMA === 'ca' && !p.tuyo && PRESETS_CA_N[p.n] ? PRESETS_CA_N[p.n] : p.n)) || '';
const presetEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* De qué tabla es un tipo, y a qué familia de categorías va. */
function presetClase(tipo) {
  if (DEVICES[tipo]) return 'fx';
  if (INSTS[tipo]) return 'inst';
  if (MIDIFX[tipo]) return 'mfx';
  return null;
}
function presetFicha(tipo) { return DEVICES[tipo] || INSTS[tipo] || MIDIFX[tipo] || null; }
/* QUÉ ES UN DISPOSITIVO, en pocas palabras: lo declara su ficha —`resumen` y
   `resumenEn`—, como el nombre. Es la nota que da el navegador al pasar el
   puntero, y no repite la clase, que ya la dice la sección donde está. Va en
   una tabla paralela por idioma y no por el diccionario, como la guía. */
function resumenDev(tipo) {
  const f = presetFicha(tipo);
  return f ? ((IDIOMA === 'en' && f.resumenEn) || (IDIOMA === 'ca' && f.resumen && T(f.resumen)) || f.resumen || '') : '';
}
function presetFamilia(tipo) {
  const f = familiaDev(tipo);
  /* Una Cadena de instrumentos va con los instrumentos; la de efectos, con los efectos. */
  if (f === 'rack' || f === 'plug') return INSTS[tipo] ? 'inst' : 'fx';
  return f === 'drum' ? 'drum' : f === 'mod' ? 'mod' : f === 'mfx' ? 'mfx' : f === 'inst' ? 'inst' : 'fx';
}
const presetConRutas = tipo => tipo === 'lefo' || tipo === 'peakmod' || tipo === 'modmax' || tipo === 'stepper' || tipo === 'knobione' || tipo === 'datamod';
const presetCopia = o => JSON.parse(JSON.stringify(o));

/* ---------- del dispositivo al preset ---------- */
/* Los destinos se escriben por TIPO y MANDO. `canal` es el canal donde vive el
   dispositivo (con su `chain`), para saber de qué tipo es cada id. */
function presetDestinoGuardar(v, canal) {
  if (typeof v !== 'string' || v.indexOf(AUTO_PRE) !== 0) return v;
  const r = v.slice(AUTO_PRE.length), i = r.indexOf(':');
  const id = i < 0 ? r : r.slice(0, i), clave = i < 0 ? '' : r.slice(i + 1);
  const d = devPorId(canal && canal.t ? canal.t : canal, id);
  return d ? '@' + d.type + (clave ? ':' + clave : '') : '';
}
function presetDeDev(dev, canal, nombre, cat) {
  const params = presetCopia(dev.params || {});
  (PRESET_INSTANCIA[dev.type] || []).forEach(k => { delete params[k]; });
  if (params.pads && typeof params.pads === 'object')
    Object.values(params.pads).forEach(pd => { if (pd && typeof pd === 'object') PRESET_PAD_INSTANCIA.forEach(k => { delete pd[k]; }); });
  if (presetConRutas(dev.type))
    for (let i = 1, nr = modRutasN(dev.type); i <= nr; i++) if (params['r' + i + 'd'] != null) params['r' + i + 'd'] = presetDestinoGuardar(params['r' + i + 'd'], canal);
  if (dev.type === 'randomer' && params.dest) {
    const d = devPorId(canal && canal.t ? canal.t : canal, params.dest);
    params.dest = d ? '@' + d.type : '';
  }
  const o = { dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: dev.type, nombre: nombre || '', cat: cat || '', params };
  if (esRack(dev.type)) o.cadena = rackPresetCadena(dev, canal);     // la Cadena entera (RACKS · LOS PRESETS)
  return o;
}

/* ---------- del preset al dispositivo ---------- */
/* Un preset que viene de un archivo pasa por la misma migración que un
   proyecto. Devuelve los parámetros ya migrados y completados. */
function presetMigrar(tipo, params, formato) {
  const cl = presetClase(tipo);
  if (!cl) return null;
  const d = { id: 'preset', type: tipo, on: true, params: presetCopia(params || {}) };
  const t = newTrack(cl === 'fx' ? 'audio' : 'midi', 'preset', 0);
  if (cl === 'fx') t.chain = [d]; else if (cl === 'mfx') t.midiChain = [d]; else t.inst = d;
  const j = { dawning: formato || DAWNING_FORMATO, project: { tracks: [t], returns: [], master: { vol: 0, chain: [] } } };
  try { migrarProyecto(j); } catch (e) { globalThis.calla?.(e) }
  /* La migración puede llevarse el dispositivo —EQ3, que ya no existe— o
     cambiarle el objeto de parámetros: se busca donde esté. */
  const fin = cl === 'fx' ? t.chain[0] : cl === 'mfx' ? t.midiChain[0] : t.inst;
  return fin && fin.type === tipo ? fin.params : null;
}
function presetDestinoCargar(v, canal, yo) {
  if (typeof v !== 'string' || v[0] !== '@') return v;
  const r = v.slice(1), i = r.indexOf(':');
  const tipo = i < 0 ? r : r.slice(0, i), clave = i < 0 ? '' : r.slice(i + 1);
  const cc = canal && canal.t ? canal.t : canal;
  const todos = cc ? devsDe(cc, 'audio').concat(cc.inst ? [cc.inst] : [], devsDe(cc, 'midi')) : [];
  const d = todos.find(x => x !== yo && x.type === tipo);
  if (!d) return '';
  return clave ? AUTO_PRE + d.id + ':' + clave : d.id;
}
/* Los parámetros que va a tener `dev` con el preset `pre` puesto. `pre.params`
   puede ser completo (archivo) o sólo lo que cambia (fábrica): se lee siempre
   encima de un dispositivo recién hecho. `null` = los valores iniciales. */
function presetParamsPara(dev, canal, pre) {
  const fab = newDevice(dev.type).params;
  /* Los de fábrica son de esta versión y traen sólo lo que cambia: NO pasan
     por la migración, que lee la AUSENCIA de una clave como «guardado antes
     de que existiera» —Surgeon pondría a 0 su ratio fijo, AuralSEQ callaría
     su cuarta voz—. Los de un archivo llevan todos sus parámetros, y lo que
     les falte sí es porque son de antes. */
  const vienen = pre ? (pre.fab ? presetCopia(pre.params) : presetMigrar(dev.type, pre.params, pre.dawning)) : {};
  if (!vienen) return null;
  const p = Object.assign(fab, vienen);
  const viejo = dev.params || {};
  (PRESET_INSTANCIA[dev.type] || []).forEach(k => { if (viejo[k] !== undefined) p[k] = presetCopia(viejo[k]); });
  if (p.pads && typeof p.pads === 'object') {
    const vp = viejo.pads || {}, fp = newDevice(dev.type).params.pads || {};
    Object.keys(p.pads).forEach(n => {
      const pd = p.pads[n]; if (!pd || typeof pd !== 'object') return;
      PRESET_PAD_INSTANCIA.forEach(k => {
        const v = vp[n] && vp[n][k] !== undefined ? vp[n][k] : fp[n] && fp[n][k] !== undefined ? fp[n][k] : undefined;
        if (v !== undefined) pd[k] = presetCopia(v); else delete pd[k];
      });
    });
  }
  if (presetConRutas(dev.type)) {
    const trae = pre && pre.params && Object.keys(pre.params).some(k => /^r\d+d$/.test(k));
    for (let i = 1, nr = modRutasN(dev.type); i <= nr; i++) {
      const kd = 'r' + i + 'd', ka = 'r' + i + 'a', kx = 'r' + i + 'x';
      if (!trae) { if (viejo[kd] !== undefined) p[kd] = viejo[kd]; if (viejo[ka] !== undefined) p[ka] = viejo[ka]; if (viejo[kx] !== undefined) p[kx] = viejo[kx]; }
      else p[kd] = presetDestinoCargar(p[kd], canal, dev);
    }
  }
  if (dev.type === 'randomer') {
    if (pre && pre.params && pre.params.dest !== undefined) p.dest = presetDestinoCargar(p.dest, canal, dev) || '';
    else if (viejo.dest !== undefined) p.dest = viejo.dest;
  }
  return p;
}
/* Pone el preset en el dispositivo, en un paso de deshacer. `pre` = null
   devuelve el dispositivo a sus valores iniciales y le quita el nombre. */
function presetAplicar(dev, canal, pre, sinAviso) {
  const p = presetParamsPara(dev, canal, pre);
  if (!p) { toast(T('Este preset no se puede leer')); return false; }
  H.push();
  Object.keys(dev.params).forEach(k => { delete dev.params[k]; });
  Object.assign(dev.params, p);
  /* Una Cadena: también lo de dentro, y fuera los carriles de lo que se va. */
  if (esRack(dev.type) && pre && pre.cadena && rackPresetPoner(dev, canal, pre.cadena, !!pre.fab, pre.dawning)) {
    const tt = canal && canal.t; if (tt && P.tracks.includes(tt)) autoPodar(tt);
  }
  if (pre && pre.n) dev.pre = pre.en ? { n: pre.n, en: pre.en } : { n: pre.n };
  else delete dev.pre;
  /* Un dispositivo MIDI no tiene nodo: el planificador lee sus parámetros en
     cada tramo. Los demás, SIN RECONSTRUIR (13-dic-2026, `presetVolcar`). */
  if (presetClase(dev.type) !== 'mfx') presetVolcar(dev);
  renderAll();
  if (!sinAviso) toast(pre ? presetFicha(dev.type).n + ' · ' + presetNombre(pre) : T('{x}: valores iniciales').replace('{x}', presetFicha(dev.type).n));
  return true;
}
/* PRESETS SIN RECONSTRUIR (13-dic-2026). Antes cada preset llamaba a
   `E.rebuild()`: el grafo ENTERO otra vez, todas las pistas, sonando. Probando
   presets seguidos con el proyecto en marcha la CPU no daba abasto, y lo que
   tarda en nacer (Borg, las tablas de Oktowallet) se pagaba en cada clic, en
   todas las pistas. Ahora, como el A/B y deshacer (`abVolcar`,
   `E.refrescarParams`): los mandos nuevos se vuelcan al asa viva por su `set`
   y el dispositivo sigue sonando con su estado. Una Cadena cuyas ramas cambia
   el preset se rehace en caliente (`E.rehacerCadenas`, que reconstruye sólo
   si hace falta, y en Chrome como siempre) y luego recibe sus macros. Un
   plugin, o algo sin asa viva (congelado, recién creado), se monta de nuevo. */
function presetVolcar(dev) {
  if (!E) return;
  if (dwpEsPlugin(dev)) { E.rehacerDev(dev); return; }      // UN CAMBIO, SU PISTA: sólo el plugin
  if (esRack(dev.type) && E.rehacerCadenas) E.rehacerCadenas();
  const h = manejadorDe(dev);
  if (!h || !h.set) { if (!esRack(dev.type)) E.rebuild(); return; }
  Object.keys(dev.params || {}).forEach(k => { try { h.set(k, dev.params[k]); } catch (e) { globalThis.calla?.(e) } });
}
/* Un dispositivo nuevo con el preset puesto: lo que se suelta desde el
   navegador. */
function presetNuevoDev(tipo, pre, canal) {
  const d = newDevice(tipo);
  const p = presetParamsPara(d, canal, pre);
  if (!p) return null;
  d.params = p;
  if (esRack(tipo) && pre && pre.cadena) rackPresetPoner(d, canal, pre.cadena, !!pre.fab, pre.dawning);
  if (pre && pre.n) d.pre = pre.en ? { n: pre.n, en: pre.en } : { n: pre.n };
  return d;
}

/* ---------- el banco de fábrica ---------- */
/* `PRESETS_FAB[tipo]` es una lista de [n, en, cat, params, d, den]. */
function presetsFab(tipo) {
  /* Y detrás, los de las Cadenas, con su receta (banner RACKS · LOS PRESETS). */
  const l = ((typeof PRESETS_FAB !== 'undefined' && PRESETS_FAB[tipo]) || []).concat((typeof RACK_FAB !== 'undefined' && RACK_FAB[tipo]) || []);
  return l.map(([n, en, cat, params, d, den, cadena], i) => ({ fab: 1, i, tipo, n, en, cat, params, d, den, cadena }));
}
/* Ordena por la lista de categorías de su familia, y dentro, como venían. */
function presetOrdenar(tipo, lista) {
  const cats = PRESET_CATS_PROPIAS[tipo] || PRESET_CATS[presetFamilia(tipo)] || [];
  const pos = c => { const i = cats.indexOf(c); return i < 0 ? 999 : i; };
  return lista.map((p, k) => [p, k]).sort((a, b) => pos(a[0].cat) - pos(b[0].cat)
    || (pos(a[0].cat) === 999 ? String(a[0].cat || '').localeCompare(String(b[0].cat || ''), 'es') : 0) || a[1] - b[1]).map(x => x[0]);
}
/* ---------- PRESETS EN ACORDEÓN (12-dic-2026) ----------
   Pedido por Lord Labsubs al llegar los bancos grandes (Bishop, Obi,
   Retrochips…): «los presets deberían estar organizados por tipo de sonido
   (bajos, cuerdas)», en acordeón, en todo dispositivo. Se agrupa por la `cat`
   que ya lleva cada preset, así que un banco nuevo encaja solo: sus categorías
   van en el orden de su familia (`presetOrdenar`) y las que no están en ella,
   detrás por orden alfabético. Sólo con al menos `PRESET_ACORDEON_MIN` presets
   y dos categorías: una lista corta se queda entera a la vista, con sus
   categorías como títulos, que es menos clics. Una categoría abierta cada vez.
   Lo abierto se recuerda mientras DAWning siga abierto y no se guarda (como
   el acordeón MIDI): en el menú, por tipo y lista (`PRESET_ABIERTA`, de
   entrada la categoría del preset puesto); en el navegador, por tipo
   (`V.bOpenPreCat`). Buscando en el navegador sale la lista entera. */
const PRESET_ACORDEON_MIN = 13;
const PRESET_ABIERTA = {};
/* [[categoría, [presets]], …] en el orden en que se enseñan. */
function presetPorCat(tipo, lista) {
  const g = []; let ult = null;
  presetOrdenar(tipo, lista).forEach(p => { const c = p.cat || ''; if (!ult || ult[0] !== c) g.push(ult = [c, []]); ult[1].push(p); });
  return g;
}
const presetEnAcordeon = g => g.length > 1 && g.reduce((n, x) => n + x[1].length, 0) >= PRESET_ACORDEON_MIN;
const presetCatRotulo = c => c ? presetCatNombre(c) : T('Sin categoría');
/* Abre o cierra una categoría del submenú y lo vuelve a pintar en su sitio:
   el submenú sale de la función de su padre, así que basta con volver a
   pasar por él. Con el teclado, el foco vuelve a la cabecera. */
function presetAcordeonPoner(k, c) {
  PRESET_ABIERTA[k] = PRESET_ABIERTA[k] === c ? null : c;
  const doc = MENU_DOC || document, padre = doc.querySelector('#ctx div.sub.abierto');
  if (!padre || !padre.onmouseenter) return;
  const conTeclado = TECLA_T > PUNTERO_T;
  padre.onmouseenter();
  const sm = doc.getElementById('ctxsub');
  const h = sm && [...sm.querySelectorAll('div.ac')].find(d => d.dataset.ac === 'pc:' + c);
  if (!h) return;
  sm.scrollTop = Math.max(0, h.offsetTop - 4);
  if (conTeclado) h.focus({ preventScroll: true });
}

/* ---------- la carpeta del usuario ---------- */
const PRE = { dir: null, estado: 'nada', lista: [], malos: 0 };   // estado: nada · pedir · abierta
const presetHayCarpetas = () => typeof window.showDirectoryPicker === 'function';
const presetArchivo = s => String(s || '').replace(/[\/\\:*?"<>|\u0000-\u001f]+/g, '-').replace(/^\.+/, '').trim().slice(0, 80) || 'preset';
async function presetArrancar() {
  if (!presetHayCarpetas()) return;
  let h = null;
  try { h = await idbLeer('sesion', 'carpetaPresets'); } catch (e) { globalThis.calla?.(e) }
  if (!h) return;
  PRE.dir = h;
  let per = 'prompt';
  try { per = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; } catch (e) { globalThis.calla?.(e) }
  if (per === 'granted') await presetLeer(); else { PRE.estado = 'pedir'; renderBrowser(); }
}
async function presetElegirCarpeta() {
  if (!presetHayCarpetas()) { toast(T('Este navegador no deja elegir carpetas: el preset se descargará como archivo')); return false; }
  let h;
  try { h = await window.showDirectoryPicker({ id: 'dawning-presets', mode: 'readwrite' }); }
  catch (e) { return false; }
  PRE.dir = h;
  try { await idbGuardar('sesion', 'carpetaPresets', h); } catch (e) { globalThis.calla?.(e) }
  await presetLeer();
  toast(T('Carpeta de presets: {x}').replace('{x}', h.name));
  return true;
}
/* Pide el permiso de la carpeta recordada. Tiene que venir de un gesto. */
async function presetReabrir() {
  if (!PRE.dir) return presetElegirCarpeta();
  let per = 'denied';
  try { per = await PRE.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { globalThis.calla?.(e) }
  if (per !== 'granted') { toast(T('Sin permiso para la carpeta de presets')); return false; }
  await presetLeer();
  return true;
}
/* Lee la carpeta entera, con un nivel de subcarpetas por debajo de cada una:
   DAWning guarda en una por dispositivo, pero quien ordene las suyas a mano
   puede tener otra capa. Un archivo que no se entiende se cuenta y se salta. */
async function presetLeer() {
  if (!PRE.dir) return;
  const lista = []; let malos = 0;
  const anda = async (dir, ruta, prof) => {
    for await (const [nom, h] of dir.entries()) {
      if (h.kind === 'directory') { if (prof < 3) await anda(h, ruta + nom + '/', prof + 1); continue; }
      if (!nom.toLowerCase().endsWith(PRESET_EXT)) continue;
      try {
        const j = JSON.parse(await (await h.getFile()).text());
        if (!j || typeof j !== 'object' || typeof j.tipo !== 'string' || !j.params || typeof j.params !== 'object') { malos++; continue; }
        lista.push({ tipo: j.tipo, n: sinAngulos(j.nombre || nom.slice(0, -PRESET_EXT.length)), cat: sinAngulos(j.cat || ''), params: j.params, cadena: j.cadena,
          dawning: +j.dawning || 1, ruta: ruta + nom, h, carpeta: dir, archivo: nom });
      } catch (e) { malos++; }
    }
  };
  try { await anda(PRE.dir, '', 0); PRE.estado = 'abierta'; }
  catch (e) { PRE.estado = 'pedir'; }
  PRE.lista = lista; PRE.malos = malos;
  renderBrowser();
  /* Las plantillas propias viven en su subcarpeta (ver PLANTILLAS DE PROYECTO). */
  if (PRE.estado === 'abierta') await plantillasLeer(); else PLT.lista = [];
}
const presetsUsuario = tipo => PRE.lista.filter(p => p.tipo === tipo);

/* ---------- guardar ---------- */
async function presetEscribir(pre) {
  const texto = JSON.stringify(pre, null, 1);
  if (!PRE.dir || PRE.estado !== 'abierta') {
    dl(new Blob([texto], { type: 'application/json' }), presetArchivo(pre.nombre) + PRESET_EXT);
    return 'descargado';
  }
  const sub = await PRE.dir.getDirectoryHandle(presetArchivo(presetFicha(pre.tipo).n), { create: true });
  const fh = await sub.getFileHandle(presetArchivo(pre.nombre) + PRESET_EXT, { create: true });
  const w = await fh.createWritable(); await w.write(texto); await w.close();
  return 'guardado';
}
async function presetExiste(pre) {
  if (!PRE.dir || PRE.estado !== 'abierta') return false;
  try {
    const sub = await PRE.dir.getDirectoryHandle(presetArchivo(presetFicha(pre.tipo).n));
    await sub.getFileHandle(presetArchivo(pre.nombre) + PRESET_EXT);
    return true;
  } catch (e) { return false; }
}
function presetGuardarDialogo(dev, canal) {
  const ficha = presetFicha(dev.type); if (!ficha) return;
  const fam = presetFamilia(dev.type);
  const propias = presetsUsuario(dev.type).map(p => p.cat).filter(Boolean);
  const cats = [...new Set((PRESET_CATS[fam] || []).concat(propias))];
  /* Se propone el nombre del que está puesto: lo normal es guardar un preset
     retocado con su nombre, o con uno parecido. */
  const actual = presetNombre(dev.pre);
  const donde = !presetHayCarpetas() ? T('Este navegador no deja elegir carpetas: el preset se descargará como archivo.')
    : PRE.estado === 'abierta' ? T('Se guarda en la carpeta de presets «{x}», dentro de «{d}».').replace('{x}', presetEsc(PRE.dir.name)).replace('{d}', presetEsc(presetArchivo(ficha.n)))
    : PRE.dir ? T('Al guardar, DAWning te pedirá permiso para volver a abrir la carpeta de presets «{x}».').replace('{x}', presetEsc(PRE.dir.name))
    : T('Es tu primer preset: al guardar, elige la carpeta donde vas a guardarlos todos. DAWning la recordará.');
  const m = modal('<span translate="no">' + presetEsc(T('Guardar preset')) + ' · ' + presetEsc(ficha.n) + '</span>', `
    <div class="frow"><label for="preNom">Nombre</label><input class="num" id="preNom" style="width:300px;text-align:left" maxlength="60" translate="no"></div>
    <div class="frow"><label for="preCat">Categoría</label><input class="num" id="preCat" style="width:300px;text-align:left" maxlength="40" list="preCats" translate="no">
      <datalist id="preCats">${cats.map(c => `<option value="${presetEsc(c)}">`).join('')}</datalist></div>
    <div class="note-box">${donde}</div>
  `, [['Guardar', async mm => {
    const nombre = (mm.querySelector('#preNom').value || '').trim();
    const cat = (mm.querySelector('#preCat').value || '').trim();
    if (!nombre) { mm.querySelector('#preNom').focus(); toast(T('Ponle un nombre al preset')); return; }
    /* La carpeta se pide AQUÍ, en el clic: el navegador sólo enseña su
       diálogo dentro de un gesto. */
    if (presetHayCarpetas() && PRE.estado !== 'abierta') {
      const ok = PRE.dir ? await presetReabrir() : await presetElegirCarpeta();
      if (!ok) return;
    }
    const pre = presetDeDev(dev, canal, nombre, cat);
    const hacer = async () => {
      try {
        const r = await presetEscribir(pre);
        dev.pre = { n: nombre };
        closeModal(); renderAll();
        if (r === 'guardado') await presetLeer();
        toast(r === 'guardado' ? T('Preset guardado: {x}').replace('{x}', nombre) : T('Preset descargado: {x}').replace('{x}', nombre));
      } catch (e) { toast(T('No se pudo guardar el preset: ') + (e.message || e), 6000); }
    };
    if (await presetExiste(pre)) {
      modal('Ese preset ya existe', `<p>${T('Ya tienes un preset «{x}» de {d}. ¿Lo sustituyes?').replace('{x}', presetEsc(nombre)).replace('{d}', presetEsc(ficha.n))}</p>`,
        [['Sustituirlo', () => hacer(), true], ['Cancelar', () => closeModal()]]);
      return;
    }
    hacer();
  }, true]]);
  const nom = m.querySelector('#preNom'), cat = m.querySelector('#preCat');
  nom.value = actual; cat.value = '';
  nom.onkeydown = cat.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('.foot .pill.on').click(); } };
  nom.focus();
}

/* ---------- cargar un archivo suelto ---------- */
function presetLeerDeArchivo(cb) {
  const inp = el('input'); inp.type = 'file'; inp.accept = PRESET_EXT + ',.json,application/json';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || typeof j.tipo !== 'string' || !j.params) throw new Error(T('no es un preset de DAWning'));
      cb({ tipo: j.tipo, n: sinAngulos(j.nombre || f.name.replace(/\.[^.]+$/, '')), cat: sinAngulos(j.cat || ''), params: j.params, cadena: j.cadena, dawning: +j.dawning || 1 });
    } catch (e) { toast(T('No se pudo leer el preset: ') + (e.message || e), 6000); }
  };
  inp.click();
}
function presetCargarArchivo(dev, canal) {
  presetLeerDeArchivo(pre => {
    if (pre.tipo !== dev.type) {
      const f = presetFicha(pre.tipo);
      toast(T('Es un preset de {x}, no de {d}').replace('{x}', f ? f.n : pre.tipo).replace('{d}', presetFicha(dev.type).n), 6000);
      return;
    }
    presetAplicar(dev, canal, pre);
  });
}

/* ---------- los menús del panel ---------- */
/* Las cabeceras de categoría van como texto deshabilitado —`llenarMenu` las
   pinta así— y los presets como nombre propio, sin diccionario. El que está
   puesto lleva la marca. */
function presetItemsLista(dev, canal, lista, cual) {
  const items = [], g = presetPorCat(dev.type, lista);
  const fila = p => [(dev.pre && dev.pre.n === p.n ? '✓ ' : '') + presetEsc(presetNombre(p)), () => presetAplicar(dev, canal, p), null, null, 1];
  if (!presetEnAcordeon(g)) {
    g.forEach(([c, ps]) => { items.push(c ? presetCatNombre(c).toUpperCase() : T('SIN CATEGORÍA')); ps.forEach(p => items.push(fila(p))); });
    return items;
  }
  /* PRESETS EN ACORDEÓN: una cabecera por categoría, con cuántos lleva */
  const k = dev.type + '|' + (cual || 'fab');
  if (!(k in PRESET_ABIERTA)) { const pu = dev.pre && lista.find(p => p.n === dev.pre.n); PRESET_ABIERTA[k] = pu ? (pu.cat || '') : null; }
  g.forEach(([c, ps]) => {
    const ab = PRESET_ABIERTA[k] === c;
    items.push([presetEsc(presetCatRotulo(c)), () => presetAcordeonPoner(k, c), String(ps.length), null, 1, { id: 'pc:' + c, abierta: ab }]);
    if (ab) ps.forEach(p => items.push(fila(p)));
  });
  return items;
}
function presetItemsFab(dev, canal) { return presetItemsLista(dev, canal, presetsFab(dev.type), 'fab'); }
function presetItemsUsuario(dev, canal) {
  if (!presetHayCarpetas()) return [['Cargar preset desde archivo…', () => presetCargarArchivo(dev, canal)]];
  if (PRE.estado === 'pedir') return [[T('Volver a abrir «{x}»').replace('{x}', presetEsc(PRE.dir.name)), () => presetReabrir(), null, null, 1],
    '-', ['Cargar preset desde archivo…', () => presetCargarArchivo(dev, canal)]];
  if (PRE.estado !== 'abierta') return [['Elegir carpeta de presets…', () => presetElegirCarpeta()],
    '-', ['Cargar preset desde archivo…', () => presetCargarArchivo(dev, canal)]];
  const mios = presetsUsuario(dev.type);
  const items = mios.length ? presetItemsLista(dev, canal, mios, 'usr') : [T('Aún no hay presets tuyos de este dispositivo')];
  return items.concat(['-', ['Cargar preset desde archivo…', () => presetCargarArchivo(dev, canal)],
    ['Volver a leer la carpeta de presets', () => presetLeer()], ['Cambiar de carpeta de presets…', () => presetElegirCarpeta()]]);
}
/* Lo que el menú del botón derecho de la cadena añade sobre un panel. */
function presetItemsPanel(dev, canal) {
  if (!dev || !presetFicha(dev.type)) return [];
  const it = [['Guardar preset…', () => presetGuardarDialogo(dev, canal)]];
  if (presetsFab(dev.type).length) it.push(['Presets de fábrica', null, null, () => presetItemsFab(dev, canal)]);
  it.push(['Mis presets', null, null, () => presetItemsUsuario(dev, canal)]);
  it.push(['Volver a los valores iniciales', () => presetAplicar(dev, canal, null)]);
  if (abCabe(dev)) it.push('-', ...abItems(dev, canal));     // PRESETS · COMPARAR A/B
  return it;
}

/* ---------- la cabecera del panel ---------- */
function presetRotulo(dev) {
  const n = presetNombre(dev && dev.pre);
  return n ? `<span class="pren" translate="no"> · ${presetEsc(n)}</span>` : '';
}
/* ---------- PRESETS · EL SELECTOR DE LA CABECERA (12-dic-2026) ----------
   Pedido por Lord Labsubs: el botón derecho sobre el panel no se descubre.
   En la cabecera de todo dispositivo con presets, detrás del título:
   ◀ | nombre del preset ▾ | ▶ —o «Sin preset»—.
   - EL NOMBRE abre un desplegable con todo lo de presets del panel: los de
     fábrica en su acordeón por categorías, directamente, sin submenú, con la
     del preset puesto abierta; debajo Mis presets ▸, Guardar preset… y
     Volver a los valores iniciales. El botón derecho sigue igual.
   - LAS FLECHAS pasan al anterior y al siguiente en el orden en que se ven:
     los de fábrica por categorías y detrás los tuyos, dando la vuelta. Sin
     preset puesto, ▶ pone el primero y ◀ el último. Cada paso se deshace.
   - EL MENÚ se abre debajo si cabe y si no encima, con su propio scroll (la
     cadena suele estar abajo del todo), y se desplaza hasta el preset puesto.
   El acordeón del submenú (`presetAcordeonPoner`) se repinta volviendo a
   pasar por el padre del submenú; aquí no hay padre, así que el desplegable
   se vuelve a abrir entero, como el de las entradas (`inAcordeonPoner`). */
function preLista(dev) {
  const plano = l => presetPorCat(dev.type, l).flatMap(g => g[1]);
  return plano(presetsFab(dev.type)).concat(plano(presetsUsuario(dev.type)));
}
function prePaso(dev, canal, d) {
  const l = preLista(dev); if (!l.length) return;
  const i = dev.pre ? l.findIndex(p => p.n === dev.pre.n) : -1;
  const j = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length;
  presetAplicar(dev, canal, l[j], true);      // sin aviso: el nombre ya sale en el selector
}
function preItems(dev, canal, btn) {
  const k = dev.type + '|fab';
  const it = presetsFab(dev.type).length ? presetItemsFab(dev, canal).map(x => {
    if (!Array.isArray(x) || !x[5]) return x;
    const c = x[5].id.slice(3), y = x.slice();            // 'pc:<categoría>'
    y[1] = () => { PRESET_ABIERTA[k] = PRESET_ABIERTA[k] === c ? null : c; preAbrir(btn, dev, canal, c); };
    return y;
  }) : [];
  if (it.length) it.push('-');
  it.push(['Mis presets', null, null, () => presetItemsUsuario(dev, canal)]);
  it.push(['Guardar preset…', () => presetGuardarDialogo(dev, canal)]);
  it.push(['Volver a los valores iniciales', () => presetAplicar(dev, canal, null)]);
  return it;
}
/* `cat`: la cabecera del acordeón que se acaba de tocar, para devolverle el foco. */
function preAbrir(btn, dev, canal, cat) {
  const conTeclado = TECLA_T > PUNTERO_T;
  menuBajoBoton(btn, preItems(dev, canal, btn));
  const doc = docDe(btn), win = doc.defaultView || window, m = ctxDe(doc), r = btn.getBoundingClientRect();
  m.classList.add('desplegado');
  const abajo = win.innerHeight - r.bottom - 10, arriba = r.top - 10;
  const hAlto = m.scrollHeight;
  if (hAlto <= abajo || abajo >= arriba) {
    m.style.top = (r.bottom + 2) + 'px'; m.style.maxHeight = Math.max(160, abajo) + 'px';
  } else {
    const h = Math.min(hAlto, arriba);
    m.style.maxHeight = h + 'px'; m.style.top = (r.top - 2 - h) + 'px';
  }
  if (cat !== undefined) {
    const h = m.querySelector('[data-ac="pc:' + cat + '"]');
    if (h) { m.scrollTop = Math.max(0, h.offsetTop - 4); if (conTeclado) h.focus({ preventScroll: true }); }
    return;
  }
  const v = dev.pre && [...m.children].find(d => d.textContent.startsWith('✓ '));
  if (v) m.scrollTop = Math.max(0, v.offsetTop - m.clientHeight / 3);
}
function preSelector(dev, canal) {
  const g = document.createElement('div');
  g.className = 'dpre'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', T('Preset'));
  const boton = (cls, html, tit) => {
    const b = document.createElement('button');
    b.className = 'dbtn ' + cls; b.innerHTML = html; b.title = tit;
    b.onpointerdown = e => e.stopPropagation();       // no empieza el arrastre de la cabecera
    return b;
  };
  const ant = boton('dpre-f', '◀', T('Preset anterior')), sig = boton('dpre-f', '▶', T('Preset siguiente'));
  ant.setAttribute('aria-label', T('Preset anterior')); sig.setAttribute('aria-label', T('Preset siguiente'));
  const n = dev.pre ? presetNombre(dev.pre) : '';
  const nb = boton('dpre-n' + (n ? '' : ' vacio'),
    `<span class="dpre-t"${n ? ' translate="no"' : ''}>${n ? presetEsc(n) : escHtml(T('Sin preset'))}</span><span class="dpre-v" aria-hidden="true">▾</span>`,
    n || T('Elegir un preset'));
  nb.setAttribute('aria-haspopup', 'menu');
  ant.disabled = sig.disabled = !preLista(dev).length;
  ant.onclick = e => { e.stopPropagation(); prePaso(dev, canal, -1); };
  sig.onclick = e => { e.stopPropagation(); prePaso(dev, canal, 1); };
  nb.onclick = e => { e.stopPropagation(); preAbrir(nb, dev, canal); };
  g.append(ant, nb, sig);
  return g;
}

/* ---------- el navegador ---------- */
/* Un preset en el navegador es una ficha que se arrastra como un dispositivo:
   el payload lleva el tipo, su clase y DE DÓNDE sale el preset —`f` el índice
   en el banco de fábrica, `u` la ruta en la carpeta del usuario—, no los
   parámetros: el `dataTransfer` es texto y una placa de ANS58 son kilobytes. */
function presetDePayload(d) {
  if (d.f != null) return presetsFab(d.t)[d.f] || null;
  if (d.u != null) return PRE.lista.find(p => p.tipo === d.t && p.ruta === d.u) || null;
  return null;
}

/* ---------- textos ---------- */
Object.assign(EN, {
  'Guardar preset…': 'Save preset…', 'Guardar preset': 'Save preset', 'Presets de fábrica': 'Factory presets', 'Mis presets': 'My presets',
  'Volver a los valores iniciales': 'Reset to defaults', '{x}: valores iniciales': '{x}: defaults',
  'Cargar preset desde archivo…': 'Load preset from file…', 'Elegir carpeta de presets…': 'Choose presets folder…',
  'Cambiar de carpeta de presets…': 'Change presets folder…', 'Volver a leer la carpeta de presets': 'Reread presets folder',
  'Volver a abrir «{x}»': 'Reopen «{x}»', 'Aún no hay presets tuyos de este dispositivo': 'No presets of yours for this device yet',
  'SIN CATEGORÍA': 'UNCATEGORISED', 'Sin categoría': 'Uncategorised', 'Este preset no se puede leer': 'This preset cannot be read',
  'Este navegador no deja elegir carpetas: el preset se descargará como archivo': 'This browser cannot choose folders: the preset will be downloaded as a file',
  'Este navegador no deja elegir carpetas: el preset se descargará como archivo.': 'This browser cannot choose folders: the preset will be downloaded as a file.',
  'Carpeta de presets: {x}': 'Presets folder: {x}', 'Sin permiso para la carpeta de presets': 'No permission for the presets folder',
  'Se guarda en la carpeta de presets «{x}», dentro de «{d}».': 'It is saved in the presets folder «{x}», inside «{d}».',
  'Al guardar, DAWning te pedirá permiso para volver a abrir la carpeta de presets «{x}».': 'When saving, DAWning will ask for permission to reopen the presets folder «{x}».',
  'Es tu primer preset: al guardar, elige la carpeta donde vas a guardarlos todos. DAWning la recordará.': 'This is your first preset: when saving, choose the folder where you will keep them all. DAWning will remember it.',
  'Categoría': 'Category', 'Ponle un nombre al preset': 'Give the preset a name',
  'Preset guardado: {x}': 'Preset saved: {x}', 'Preset descargado: {x}': 'Preset downloaded: {x}', 'No se pudo guardar el preset: ': 'Could not save the preset: ',
  'Ese preset ya existe': 'That preset already exists', 'Ya tienes un preset «{x}» de {d}. ¿Lo sustituyes?': 'You already have a preset «{x}» for {d}. Replace it?',
  'Sustituirlo': 'Replace it', 'no es un preset de DAWning': 'it is not a DAWning preset', 'No se pudo leer el preset: ': 'Could not read the preset: ',
  'Es un preset de {x}, no de {d}': 'It is a preset for {x}, not for {d}',
  'Presets': 'Presets', 'tuyo': 'yours', 'Elegir la carpeta de tus presets…': 'Choose the folder for your presets…',
  'Volver a abrir la carpeta de presets «{x}»': 'Reopen the presets folder «{x}»', 'Carpeta de presets · {x} · volver a leer': 'Presets folder · {x} · reread',
  '{n} archivo(s) de la carpeta no son presets que DAWning entienda': '{n} file(s) in the folder are not presets DAWning understands',
  'Suelta sobre una pista o en la cadena: entra el dispositivo con el preset puesto': 'Drop on a track or in the chain: the device goes in with the preset on',
  'Nombre': 'Name', 'Guardar': 'Save'
});

})(); // ── fin de los nombres propios
