/* ============================================================================
   Red de seguridad contra la pérdida de trabajo
   No había ninguna. Medido: proyecto a 91 bpm con instrumento y un clip,
   recargar la pestaña lo devolvía a 138 bpm, «MIDI 1», sin instrumento y sin
   clips, y sin que el navegador preguntara nada. Ni beforeunload, ni
   IndexedDB, ni marca de modificado: el único localStorage del archivo
   guardaba el tema.
   Tres piezas: saber que hay cambios sin guardar, avisar antes de perderlos y
   tener de dónde recuperarlos si aun así se pierden.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { marcarModificado, proyectoNombrar, pintarModificado, idbLeer, idbClaves, idbVaciar, idbBorrar, autoguardarAudios, comprobarRecuperacion, recuperarSesion, bootError });
Object.defineProperties(globalThis, { MOD: { get: () => MOD, set: v => { MOD = v; }, enumerable: true, configurable: true }, marcarGuardado: { get: () => marcarGuardado, set: v => { marcarGuardado = v; }, enumerable: true, configurable: true }, idbGuardar: { get: () => idbGuardar, set: v => { idbGuardar = v; }, enumerable: true, configurable: true }, autoTimer: { get: () => autoTimer, set: v => { autoTimer = v; }, enumerable: true, configurable: true }, autoguardarPronto: { get: () => autoguardarPronto, set: v => { autoguardarPronto = v; }, enumerable: true, configurable: true }, AUTO_AVISO: { get: () => AUTO_AVISO, enumerable: true, configurable: true }, autoguardar: { get: () => autoguardar, set: v => { autoguardar = v; }, enumerable: true, configurable: true } });

/* ---------- 1. ¿hay cambios sin guardar? ---------- */
let MOD = false;                 // el proyecto ha cambiado desde el último guardado
function marcarModificado() {
  if (!MOD) { MOD = true; pintarModificado(); }
  autoguardarPronto();
  mcpCambio();       // el `si_version` de las órdenes del agente
}
function marcarGuardado() {
  MOD = false; pintarModificado();
  mcpCambio();       // un proyecto que se abre o se guarda es otra versión
  if (!DUSK && !TALLER) DK.decir({ t: 'guardado' });      // DUSKing mira si algún tema suyo ha cambiado
  // la instantánea deja de estar «sin guardar»: al arrancar ya no se ofrecerá
  idbGuardar('sesion', 'estado', { sucio: false, ts: Date.now() }).catch(e => { globalThis.calla?.(e) });
}
/* El nombre del proyecto es el del archivo (o carpeta, o paquete) con el que se
   abre o se guarda, mientras no tenga otro: `P.name` sólo lo escribía el
   diálogo de «Guardar paquete…», así que un proyecto guardado de otra manera
   quedaba en «Sin título» DENTRO del archivo y la ventana lo seguía diciendo al
   abrirlo (6-dic-2026). Un nombre que alguien puso se respeta. */
function proyectoNombrar(archivo) {
  if (!archivo || !P || (P.name && P.name !== 'Sin título')) return;
  const n = String(archivo).replace(/\.(dawning|dawnpack|zip|json)$/i, '').replace(/\s+Project$/i, '').trim();
  if (!n) return;
  P.name = n; pintarModificado();
}
function pintarModificado() {
  const n = document.querySelector('#menubar .mname');
  if (n) n.classList.toggle('mod', MOD);
  if (DUSK) { document.title = (MOD ? '• ' : '') + DK.nombre() + ' · DUSKing'; return; }
  document.title = (MOD ? '• ' : '') + (P && P.name ? P.name + ' · ' : '') + 'DAWning';
}

/* ---------- 2. avisar antes de cerrar ---------- */
addEventListener('beforeunload', e => {
  if (!MOD) return;
  e.preventDefault();
  e.returnValue = '';            // Chrome exige esto para enseñar su diálogo
  return '';
});

/* ---------- 3. instantánea en IndexedDB ----------
   El proyecto se guarda entero y a menudo, porque es pequeño. Los audios se
   guardan UNA vez cada uno, porque un búfer no cambia: lo caro sería
   reescribirlos en cada instantánea. Todo va envuelto en try/catch — el
   autoguardado no puede tumbar la aplicación por quedarse sin cuota. */
const IDB_NOMBRE = 'dawning', IDB_VER = 1;
const IDB = {}, IDB_FALLO = {};
/* DUSKing guarda su sesión —el disco, su estado y sus audios— en una base suya:
   con las dos ventanas abiertas, la copia de una pisaría la de la otra. Lo
   demás —la carpeta, los presets, los permisos— es de los dos. */
const idbBase = (store, clave) => (DUSK || TALLER) && (store === 'audios' || clave === 'proyecto' || clave === 'estado') ? IDB_NOMBRE + (DUSK ? '-dusking' : '-taller') : IDB_NOMBRE;
function idbAbrir(base) {
  if (IDB[base]) return Promise.resolve(IDB[base]);
  if (IDB_FALLO[base] || typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(res => {
    let q;
    try { q = indexedDB.open(base, IDB_VER); }
    catch (e) { IDB_FALLO[base] = true; return res(null); }
    q.onupgradeneeded = () => {
      const db = q.result;
      if (!db.objectStoreNames.contains('sesion')) db.createObjectStore('sesion');
      if (!db.objectStoreNames.contains('audios')) db.createObjectStore('audios');
    };
    q.onsuccess = () => { IDB[base] = q.result; res(q.result); };
    q.onerror = () => { IDB_FALLO[base] = true; res(null); };
    q.onblocked = () => res(null);
  });
}
function idbGuardar(store, clave, valor) {
  return idbAbrir(idbBase(store, clave)).then(db => db && new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(valor, clave);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  }));
}
function idbLeer(store, clave) {
  return idbAbrir(idbBase(store, clave)).then(db => db && new Promise(res => {
    const tx = db.transaction(store, 'readonly');
    const q = tx.objectStore(store).get(clave);
    q.onsuccess = () => res(q.result);
    q.onerror = () => res(null);
  }));
}
function idbClaves(store) {
  return idbAbrir(idbBase(store)).then(db => db && new Promise(res => {
    const tx = db.transaction(store, 'readonly');
    const q = tx.objectStore(store).getAllKeys();
    q.onsuccess = () => res(q.result || []);
    q.onerror = () => res([]);
  }));
}
function idbVaciar(store) {
  return idbAbrir(idbBase(store)).then(db => db && new Promise(res => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    tx.oncomplete = () => res(true); tx.onerror = () => res(false);
  }));
}
function idbBorrar(store, claves) {
  if (!claves || !claves.length) return Promise.resolve(0);
  return idbAbrir(idbBase(store)).then(db => db && new Promise(res => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    claves.forEach(k => { try { os.delete(k); } catch (e) { globalThis.calla?.(e) } });
    tx.oncomplete = () => res(claves.length); tx.onerror = () => res(0);
    tx.onabort = () => res(0);
  }));
}

const AUTOSAVE_MS = 12000;
let autoTimer = null, autoEnCurso = false;
function autoguardarPronto() {
  if (autoTimer) return;
  autoTimer = setTimeout(() => { autoTimer = null; autoguardar(); }, AUTOSAVE_MS);
}
/* EL AUTOGUARDADO QUE FALLA, A LA VISTA (13-nov-2026, de una auditoría de fuera).
   Sigue sin poder tumbar la aplicación, pero ya no se calla: sin base de datos
   —`idbGuardar` devuelve null, no lanza—, sin cuota o sin permiso, o con audios
   que no cupieron, sale un aviso. Uno por clase de fallo, y se rearma en cuanto
   una pasada sale entera: si vuelve a fallar una hora después, vuelve a avisar.
   Lo que no cupo se apunta en el `estado` (`falta`) para que el diálogo de
   recuperación no prometa los audios que no tiene. `AUTO_AVISO` lo leen las
   pruebas. */
const AUTO_AVISO = { ok: 0, fallo: null, falta: 0, avisado: '' };
function autoResultado(err, falta) {
  if (!err && !falta) { AUTO_AVISO.ok = Date.now(); AUTO_AVISO.fallo = null; AUTO_AVISO.falta = 0; AUTO_AVISO.avisado = ''; return; }
  AUTO_AVISO.fallo = err ? String(err.name || err.message || err) : null;
  AUTO_AVISO.falta = falta || 0;
  const clase = err ? 'proyecto' : 'audios';
  if (AUTO_AVISO.avisado === clase) return;
  AUTO_AVISO.avisado = clase;
  toast(err
    ? T('La copia automática no se ha podido hacer: el navegador no deja espacio o permiso. Guarda el proyecto (Archivo ▸ Guardar) para no perder los cambios.')
    : T('La copia automática no ha podido guardar {n} audio(s): no caben en el navegador. Guarda el proyecto (Archivo ▸ Guardar) para no perderlos.').replace('{n}', falta), 10000);
}
async function autoguardar() {
  if (autoEnCurso || !MOD || !P) return;
  autoEnCurso = true;
  try {
    const ts = Date.now();
    const ok = await idbGuardar('sesion', 'proyecto', {
      ts, nombre: P.name || 'Sin título',
      json: JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v),
      bit: bitSobre()                                     // BITÁCORA
    });
    if (!ok) throw new Error('sin base de datos');
    await idbGuardar('sesion', 'estado', { sucio: true, ts });
    const falta = await autoguardarAudios();
    if (falta) await idbGuardar('sesion', 'estado', { sucio: true, ts, falta });
    autoResultado(null, falta);
  } catch (e) { autoResultado(e, 0); }
  autoEnCurso = false;
}
/* Cada búfer se escribe una sola vez. Los que vienen de un archivo conservan
   sus bytes originales; los que ha creado la aplicación —una grabación, un
   clip invertido— se codifican a WAV, que es justo el material que no existe
   en ningún otro sitio y que más duele perder. */
async function autoguardarAudios() {
  const ya = new Set((await idbClaves('audios')) || []);
  const usados = usedBuffers();
  /* Devuelve cuántos audios en uso NO están en la copia: los que no cupieron
     y los que quedaron detrás del `break`. Uno que no está en BUFFERS no
     cuenta, que no hay nada que copiar. */
  let falta = 0, corte = false;
  for (const id of usados) {
    if (ya.has(id)) continue;
    if (corte) { if (BUFFERS.has(id)) falta++; continue; }
    /* Uno del disco va como ARCHIVO, sin pasar por memoria: lo copia
       IndexedDB (CLIPS DEL DISCO). */
    const bd = BUFFERS.get(id);
    if (bd && bd.disco) {
      /* Una toma de Grabaciones (EL GRABADOR NATIVO) se apunta por su nombre: ya está en el disco. */
      const fg = bd.disco.f, reg = fg && fg.grab ? { name: BUFNAMES.get(id) || 'muestra', grab: fg.grab, size: fg.size, t: fg.lastModified } : { name: BUFNAMES.get(id) || 'muestra', blob: bd.disco.f };
      try { if (!await idbGuardar('audios', id, reg)) throw 0; } catch (e) { falta++; corte = true; }
      continue;
    }
    let bytes = await bytesOriginales(id);
    if (!bytes) {
      const buf = BUFFERS.get(id); if (!buf) continue;
      const ch = [];
      for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
      bytes = new Uint8Array(await (encodeWAV(ch, buf.sampleRate, 24, false)).arrayBuffer());
    }
    try { if (!await idbGuardar('audios', id, { name: BUFNAMES.get(id) || 'muestra', bytes })) throw 0; }
    catch (e) { falta++; corte = true; }   // se acabó la cuota: no insistir, pero contar lo que queda
  }
  /* …y los que ya no usa nadie se van. Esto faltaba: el almacén solo crecía.
     Cargabas cincuenta muestras a lo largo de una tarde, borrabas cuarenta, y
     los bytes de las cuarenta seguían ocupando cuota hasta que alguien
     pulsaba «Descartar» en el diálogo de recuperación —que es justo lo que no
     se pulsa cuando el trabajo va bien—. Se recolecta después de escribir,
     nunca antes: si el guardado se quedó a medias por falta de cuota, el
     conjunto vivo sigue siendo el bueno y lo que sobra es sobra de verdad. */
  const vivos = new Set(usados);
  const huerfanos = [...ya].filter(id => !vivos.has(id));
  if (huerfanos.length) { try { await idbBorrar('audios', huerfanos); } catch (e) { globalThis.calla?.(e) } }
  return falta;
}

Object.assign(EN, {
  'La copia automática no se ha podido hacer: el navegador no deja espacio o permiso. Guarda el proyecto (Archivo ▸ Guardar) para no perder los cambios.':
    'The automatic backup could not be made: the browser has no space or permission for it. Save the project (File ▸ Save) so as not to lose your changes.',
  'La copia automática no ha podido guardar {n} audio(s): no caben en el navegador. Guarda el proyecto (Archivo ▸ Guardar) para no perderlos.':
    'The automatic backup could not store {n} audio file(s): they do not fit in the browser. Save the project (File ▸ Save) so as not to lose them.',
  'Faltan {n} audio(s): no cupieron en la copia. Al recuperar saldrán como audio que falta y podrás volver a vincularlos.':
    '{n} audio file(s) are missing: they did not fit in the backup. After recovering they will show up as missing audio and you can relink them.',
});
Object.assign(CATALA, {
  'La copia automática no se ha podido hacer: el navegador no deja espacio o permiso. Guarda el proyecto (Archivo ▸ Guardar) para no perder los cambios.':
    "La còpia automàtica no s'ha pogut fer: el navegador no hi deixa espai o permís. Desa el projecte (Fitxer ▸ Desar) per no perdre els canvis.",
  'La copia automática no ha podido guardar {n} audio(s): no caben en el navegador. Guarda el proyecto (Archivo ▸ Guardar) para no perderlos.':
    "La còpia automàtica no ha pogut desar {n} àudio(s): no hi caben, al navegador. Desa el projecte (Fitxer ▸ Desar) per no perdre'ls.",
  'Faltan {n} audio(s): no cupieron en la copia. Al recuperar saldrán como audio que falta y podrás volver a vincularlos.':
    "Falten {n} àudio(s): no hi cabien, a la còpia. En recuperar sortiran com a àudio que falta i els podràs tornar a vincular.",
});

Object.assign(EN, {
  'Lo descargado ({x}) no es lo que espera DAWning: su huella SHA-256 no coincide. No se ha usado ni guardado.':
    'What was downloaded ({x}) is not what DAWning expects: its SHA-256 fingerprint does not match. It has not been used or stored.',
});
Object.assign(CATALA, {
  'Lo descargado ({x}) no es lo que espera DAWning: su huella SHA-256 no coincide. No se ha usado ni guardado.':
    "El que s'ha baixat ({x}) no és el que espera DAWning: la seva empremta SHA-256 no coincideix. No s'ha fet servir ni s'ha desat.",
});


/* SOBREGRABAR Y TOMAS · su inglés y su catalán */
Object.assign(EN, {
  '● Grabar en el clip': '● Record into the clip',
  'Con esto encendido, una pista armada graba en el clip del Lanzador que está sonando': 'With this on, an armed track records into the Launcher clip that is playing',
  'Qué hace lo que se graba en un clip MIDI: sumarse a sus notas o hacer una toma por vuelta. El audio hace siempre una toma por vuelta': 'What is recorded into a MIDI clip does: add to its notes or make a take per loop. Audio always makes a take per loop',
  'Sobregrabar': 'Overdub',
  'Una toma por vuelta': 'A take per loop',
  'Sobregrabado': 'Overdubbed',
  'Tomas nuevas': 'New takes',
  'suena la última': 'the last one plays',
  'No se ha grabado ninguna vuelta entera: no hay toma': 'No whole loop was recorded: there is no take',
  'Tomas del clip…': 'Clip takes…',
  'Tomas del clip': 'Clip takes',
  'Pulsa una toma para que suene; con el clip sonando, cambia al momento y así se comparan. Lo que edites en el editor se queda en la toma que suena.': 'Press a take to make it play; with the clip playing it switches at once, which is how you compare them. What you edit in the editor stays in the take that plays.',
  'Quedarse sólo con la que suena': 'Keep only the one that plays',
  'Tomas': 'Takes',
  'Toma': 'Take',
  'tomas': 'takes',
});
Object.assign(CATALA, {
  '● Grabar en el clip': '● Gravar al clip',
  'Con esto encendido, una pista armada graba en el clip del Lanzador que está sonando': 'Amb això encès, una pista armada grava al clip del Llançador que sona',
  'Qué hace lo que se graba en un clip MIDI: sumarse a sus notas o hacer una toma por vuelta. El audio hace siempre una toma por vuelta': 'Què fa el que es grava en un clip MIDI: sumar-se a les seves notes o fer una presa per volta. L\'àudio fa sempre una presa per volta',
  'Sobregrabar': 'Sobregravar',
  'Una toma por vuelta': 'Una presa per volta',
  'Sobregrabado': 'Sobregravat',
  'Tomas nuevas': 'Preses noves',
  'suena la última': 'sona l\'última',
  'No se ha grabado ninguna vuelta entera: no hay toma': 'No s\'ha gravat cap volta sencera: no hi ha presa',
  'Tomas del clip…': 'Preses del clip…',
  'Tomas del clip': 'Preses del clip',
  'Pulsa una toma para que suene; con el clip sonando, cambia al momento y así se comparan. Lo que edites en el editor se queda en la toma que suena.': 'Prem una presa perquè soni; amb el clip sonant, canvia de seguida i així es comparen. El que editis a l\'editor es queda a la presa que sona.',
  'Quedarse sólo con la que suena': 'Quedar-se només amb la que sona',
  'Tomas': 'Preses',
  'Toma': 'Presa',
  'tomas': 'preses',
});
/* LAS ACCIONES DE SEGUIMIENTO · su inglés y su catalán */
Object.assign(EN, {
  'Otra vez': 'Play again',
  'Siguiente': 'Next',
  'Anterior': 'Previous',
  'Primero': 'First',
  'Último': 'Last',
  'Cualquiera': 'Any',
  'Otro': 'Other',
  'Saltar a…': 'Jump to…',
  'Volver al anterior': 'Back to previous',
  'Primero del grupo siguiente': 'First of next group',
  'Cualquiera del grupo siguiente': 'Any of next group',
  'Primero del grupo anterior': 'First of previous group',
  'Cualquiera del grupo anterior': 'Any of previous group',
  'Primero de otro grupo': 'First of another group',
  'Cualquiera de otro grupo': 'Any of another group',
  'Seguir sonando': 'Keep playing',
  'Acción de seguimiento': 'Follow action',
  'Acción de seguimiento…': 'Follow action…',
  'AL SOLTAR (PUERTA Y REPETIR)': 'ON RELEASE (GATE AND REPEAT)',
  'Al soltar': 'On release',
  'Encadenar los elegidos': 'Chain the selected',
  'Encadenados: {n} clips': 'Chained: {n} clips',
  'vuelta': 'loop',
  'vueltas': 'loops',
  'Encendida': 'On',
  'Acción A': 'Action A',
  'Acción B': 'Action B',
  'Cuándo': 'When',
  'Ámbito': 'Scope',
  'Al acabar el clip': 'When the clip ends',
  'A un tiempo fijo': 'At a fixed time',
  'El grupo': 'The group',
  'Toda la pista': 'The whole track',
  'Dar la vuelta': 'Wrap around',
  'Parar en el borde': 'Stop at the edge',
  'Número de la escena, desde arriba': 'Scene number, from the top',
  'Número del hueco, desde arriba': 'Slot number, from the top',
  'Probabilidad: cuántas veces de cada cien sale esta acción frente a la otra': 'Probability: how many times out of a hundred this action happens against the other',
  'Cuántas vueltas del clip antes de saltar': 'How many loops of the clip before it fires',
  'Compases.pulsos.semicorcheas desde que empieza a sonar: «1.0.0» es un compás, «0.2.0» dos pulsos': 'Bars.beats.sixteenths from when it starts playing: «1.0.0» is one bar, «0.2.0» two beats',
  'No se entiende «{x}»: escribe compases.pulsos.semicorcheas, como 1.0.0': 'Cannot read «{x}»: type bars.beats.sixteenths, like 1.0.0',
  'Al lanzar la escena empieza a contar; al llegar el tiempo, sale A o B según su probabilidad y se lanza la escena que diga. Manda sobre las acciones de los clips.': 'Launching the scene starts the count; when the time comes, A or B happens by its probability and the scene it names is launched. It overrides the clips’ actions.',
  'Un grupo son los clips seguidos de una pista, sin huecos vacíos en medio. Al llegar el momento sale A o B según su probabilidad, y el clip de destino entra en ese punto, o en el de su cuantización si tiene una propia.': 'A group is the run of clips on a track with no empty slot in between. When the moment comes, A or B happens by its probability, and the target clip comes in at that point, or at its own quantization if it has one.',
  'Quitar': 'Remove',
  'Aceptar': 'OK',
  'Seguimiento': 'Follow',
  'Enciende y apaga todas las acciones de seguimiento del proyecto. Apagadas, nada salta solo: sirve para editar lo que suena sin que cambie': 'Turns all the project’s follow actions on and off. Off, nothing jumps on its own: useful for editing what is playing without it changing',
  'Acciones de seguimiento: apagadas': 'Follow actions: off',
  'Acciones de seguimiento: encendidas': 'Follow actions: on',
});
Object.assign(CATALA, {
  'Otra vez': 'Una altra vegada',
  'Siguiente': 'Següent',
  'Anterior': 'Anterior',
  'Primero': 'Primer',
  'Último': 'Últim',
  'Cualquiera': 'Qualsevol',
  'Otro': 'Un altre',
  'Saltar a…': 'Saltar a…',
  'Volver al anterior': 'Tornar a l\'anterior',
  'Primero del grupo siguiente': 'Primer del grup següent',
  'Cualquiera del grupo siguiente': 'Qualsevol del grup següent',
  'Primero del grupo anterior': 'Primer del grup anterior',
  'Cualquiera del grupo anterior': 'Qualsevol del grup anterior',
  'Primero de otro grupo': 'Primer d\'un altre grup',
  'Cualquiera de otro grupo': 'Qualsevol d\'un altre grup',
  'Seguir sonando': 'Continuar sonant',
  'Acción de seguimiento': 'Acció de seguiment',
  'Acción de seguimiento…': 'Acció de seguiment…',
  'AL SOLTAR (PUERTA Y REPETIR)': 'EN DEIXAR ANAR (PORTA I REPETIR)',
  'Al soltar': 'En deixar anar',
  'Encadenar los elegidos': 'Encadenar els triats',
  'Encadenados: {n} clips': 'Encadenats: {n} clips',
  'vuelta': 'volta',
  'vueltas': 'voltes',
  'Encendida': 'Encesa',
  'Acción A': 'Acció A',
  'Acción B': 'Acció B',
  'Cuándo': 'Quan',
  'Ámbito': 'Àmbit',
  'Al acabar el clip': 'En acabar el clip',
  'A un tiempo fijo': 'A un temps fix',
  'El grupo': 'El grup',
  'Toda la pista': 'Tota la pista',
  'Dar la vuelta': 'Donar la volta',
  'Parar en el borde': 'Aturar a la vora',
  'Número de la escena, desde arriba': 'Número de l\'escena, des de dalt',
  'Número del hueco, desde arriba': 'Número de l\'espai, des de dalt',
  'Probabilidad: cuántas veces de cada cien sale esta acción frente a la otra': 'Probabilitat: quantes vegades de cada cent surt aquesta acció davant de l\'altra',
  'Cuántas vueltas del clip antes de saltar': 'Quantes voltes del clip abans de saltar',
  'Compases.pulsos.semicorcheas desde que empieza a sonar: «1.0.0» es un compás, «0.2.0» dos pulsos': 'Compassos.polsos.setzenes des que comença a sonar: «1.0.0» és un compàs, «0.2.0» dos polsos',
  'No se entiende «{x}»: escribe compases.pulsos.semicorcheas, como 1.0.0': 'No s\'entén «{x}»: escriu compassos.polsos.setzenes, com 1.0.0',
  'Al lanzar la escena empieza a contar; al llegar el tiempo, sale A o B según su probabilidad y se lanza la escena que diga. Manda sobre las acciones de los clips.': 'En llançar l\'escena comença a comptar; en arribar el temps, surt A o B segons la seva probabilitat i es llança l\'escena que digui. Mana sobre les accions dels clips.',
  'Un grupo son los clips seguidos de una pista, sin huecos vacíos en medio. Al llegar el momento sale A o B según su probabilidad, y el clip de destino entra en ese punto, o en el de su cuantización si tiene una propia.': 'Un grup són els clips seguits d\'una pista, sense espais buits enmig. En arribar el moment surt A o B segons la seva probabilitat, i el clip de destinació entra en aquest punt, o en el de la seva quantització si en té una de pròpia.',
  'Quitar': 'Treure',
  'Aceptar': 'Acceptar',
  'Seguimiento': 'Seguiment',
  'Enciende y apaga todas las acciones de seguimiento del proyecto. Apagadas, nada salta solo: sirve para editar lo que suena sin que cambie': 'Encén i apaga totes les accions de seguiment del projecte. Apagades, res salta tot sol: serveix per editar el que sona sense que canviï',
  'Acciones de seguimiento: apagadas': 'Accions de seguiment: apagades',
  'Acciones de seguimiento: encendidas': 'Accions de seguiment: enceses',
});
/* LOS MODOS DE LANZAMIENTO · su inglés y su catalán */
Object.assign(EN, {
  'Lanzamiento': 'Launch',
  'Alternar': 'Toggle',
  'La del Lanzador': 'The Launcher\'s',
  'CUANTIZACIÓN': 'QUANTIZATION',
  'VELOCIDAD DEL LANZAMIENTO': 'LAUNCH VELOCITY',
});
Object.assign(CATALA, {
  'Lanzamiento': 'Llançament',
  'Alternar': 'Alternar',
  'La del Lanzador': 'La del Llançador',
  'CUANTIZACIÓN': 'QUANTITZACIÓ',
  'VELOCIDAD DEL LANZAMIENTO': 'VELOCITAT DEL LLANÇAMENT',
});
/* LOS CAMPOS DEL BUCLE · su inglés y su catalán */
Object.assign(EN, {
  'Inicio del bucle en compás.pulso.semicorchea, contando desde el principio del clip. «3» es el compás 3; ↑↓ un pulso y con ⇧ un compás.': 'Loop start in bar.beat.sixteenth, counting from the start of the clip. «3» is bar 3; ↑↓ one beat, with ⇧ one bar.',
  'Final del bucle en compás.pulso.semicorchea, contando desde el principio del clip. «5» es el compás 5; ↑↓ un pulso y con ⇧ un compás.': 'Loop end in bar.beat.sixteenth, counting from the start of the clip. «5» is bar 5; ↑↓ one beat, with ⇧ one bar.',
  'No se entiende «{x}»: escribe compás.pulso.semicorchea, como 3.1.1': 'Cannot read «{x}»: type bar.beat.sixteenth, like 3.1.1',
});
Object.assign(CATALA, {
  'Inicio del bucle en compás.pulso.semicorchea, contando desde el principio del clip. «3» es el compás 3; ↑↓ un pulso y con ⇧ un compás.': "Inici del bucle en compàs.pols.setzena, comptant des del principi del clip. «3» és el compàs 3; ↑↓ un pols i amb ⇧ un compàs.",
  'Final del bucle en compás.pulso.semicorchea, contando desde el principio del clip. «5» es el compás 5; ↑↓ un pulso y con ⇧ un compás.': "Final del bucle en compàs.pols.setzena, comptant des del principi del clip. «5» és el compàs 5; ↑↓ un pols i amb ⇧ un compàs.",
  'No se entiende «{x}»: escribe compás.pulso.semicorchea, como 3.1.1': "No s'entén «{x}»: escriu compàs.pols.setzena, com 3.1.1",
  'Inicio': 'Inici', 'Fin': 'Final',
});
/* PLANTILLAS DE PROYECTO · su inglés y su catalán */
Object.assign(EN, {
  'Plantillas': 'Templates',
  'MIS PLANTILLAS': 'MY TEMPLATES',
  'Todavía no hay ninguna': 'None yet',
  'Volver a abrir la carpeta de presets…': 'Reopen the presets folder…',
  'Guardar como plantilla…': 'Save as template…',
  'Guardar como plantilla': 'Save as template',
  'Abrir plantilla desde archivo…': 'Open template from file…',
  'Se descartará el proyecto actual. ¿Seguir?': 'The current project will be discarded. Continue?',
  'No se pudo abrir la plantilla: ': 'Could not open the template: ',
  'Plantilla: {x}': 'Template: {x}',
  'Ponle un nombre a la plantilla': 'Give the template a name',
  'Plantilla descargada: {x}': 'Template downloaded: {x}',
  'Plantilla guardada: {x}': 'Template saved: {x}',
  'No se pudo guardar la plantilla: ': 'Could not save the template: ',
  'no es una plantilla de DAWning': 'it is not a DAWning template',
  'No se pudo leer la plantilla: ': 'Could not read the template: ',
  'Esa plantilla ya existe': 'That template already exists',
  'Sustituirla': 'Replace it',
  'Ya tienes una plantilla «{x}». ¿La sustituyes?': 'You already have a template «{x}». Replace it?',
  'Este navegador no deja elegir carpetas: la plantilla se descargará como archivo.': 'This browser does not let you choose folders: the template will be downloaded as a file.',
  'Se guarda en «Plantillas», dentro de la carpeta de presets «{x}».': 'It is saved in «Plantillas», inside the presets folder «{x}».',
  'Las plantillas van en la carpeta de presets: al guardar, elige la carpeta donde guardarás presets y plantillas. DAWning la recordará.': 'Templates go in the presets folder: when saving, choose the folder where you will keep presets and templates. DAWning will remember it.',
  'Guarda las pistas, la mezcla, los dispositivos con sus ajustes, los retornos, el máster, el tempo, el compás, la escala, el groove y las escenas. No guarda los clips, la automatización, los marcadores ni el audio.': 'It keeps the tracks, the mix, the devices with their settings, the returns, the master, the tempo, the meter, the scale, the groove and the scenes. It does not keep the clips, the automation, the markers or the audio.',
});
Object.assign(CATALA, {
  'Plantillas': 'Plantilles',
  'MIS PLANTILLAS': 'LES MEVES PLANTILLES',
  'Todavía no hay ninguna': 'Encara no n\'hi ha cap',
  'Volver a abrir la carpeta de presets…': 'Tornar a obrir la carpeta de presets…',
  'Guardar como plantilla…': 'Desar com a plantilla…',
  'Guardar como plantilla': 'Desar com a plantilla',
  'Abrir plantilla desde archivo…': 'Obrir plantilla des d\'un fitxer…',
  'Se descartará el proyecto actual. ¿Seguir?': 'Es descartarà el projecte actual. Vols continuar?',
  'No se pudo abrir la plantilla: ': 'No s\'ha pogut obrir la plantilla: ',
  'Plantilla: {x}': 'Plantilla: {x}',
  'Ponle un nombre a la plantilla': 'Posa-li un nom a la plantilla',
  'Plantilla descargada: {x}': 'Plantilla baixada: {x}',
  'Plantilla guardada: {x}': 'Plantilla desada: {x}',
  'No se pudo guardar la plantilla: ': 'No s\'ha pogut desar la plantilla: ',
  'no es una plantilla de DAWning': 'no és una plantilla de DAWning',
  'No se pudo leer la plantilla: ': 'No s\'ha pogut llegir la plantilla: ',
  'Esa plantilla ya existe': 'Aquesta plantilla ja existeix',
  'Sustituirla': 'Substituir-la',
  'Ya tienes una plantilla «{x}». ¿La sustituyes?': 'Ja tens una plantilla «{x}». La substitueixes?',
  'Este navegador no deja elegir carpetas: la plantilla se descargará como archivo.': 'Aquest navegador no deixa triar carpetes: la plantilla es baixarà com a fitxer.',
  'Se guarda en «Plantillas», dentro de la carpeta de presets «{x}».': 'Es desa a «Plantillas», dins de la carpeta de presets «{x}».',
  'Las plantillas van en la carpeta de presets: al guardar, elige la carpeta donde guardarás presets y plantillas. DAWning la recordará.': 'Les plantilles van a la carpeta de presets: en desar, tria la carpeta on desaràs presets i plantilles. DAWning la recordarà.',
  'Guarda las pistas, la mezcla, los dispositivos con sus ajustes, los retornos, el máster, el tempo, el compás, la escala, el groove y las escenas. No guarda los clips, la automatización, los marcadores ni el audio.': 'Desa les pistes, la mescla, els dispositius amb els seus ajustos, els retorns, el màster, el tempo, el compàs, l\'escala, el groove i les escenes. No desa els clips, l\'automatització, els marcadors ni l\'àudio.',
});

/* OTTER, DEESS Y TRANSIT · los rótulos en inglés y en catalán (12-dic-2026).
   Sólo los que no tenía nadie: los que ya existían (Umbral, Mezcla, BANDA…)
   se quedan como estaban. */
Object.assign(EN, {
  'Abajo': 'Down',
  'Umbral alto': 'High threshold',
  'Umbral bajo': 'Low threshold',
  'GRAVES': 'LOWS',
  'MEDIOS': 'MIDS',
  'AGUDOS': 'HIGHS',
  'Las tres bandas de OTTer con sus umbrales': 'OTTer\'s three bands and their thresholds',
  'ANCHO': 'WIDE',
  'Holgura': 'Laxity',
  'Nivel de la división': 'Split level',
  'Pico': 'Peak',
  'Nivel del pico': 'Peak level',
  'Q del pico': 'Peak Q',
  'LA CLAVE': 'THE KEY',
  'Tiempo de ataque': 'Attack time',
  'Tiempo de sostenido': 'Sustain time',
  'Umbral de sostenido': 'Sustain threshold',
  'LA BANDA': 'THE BAND',
  'Anticipación': 'Lookahead',
  'Compresión hacia arriba y hacia abajo en tres bandas': 'Upward and downward compression in three bands',
  'Desesador de banda ancha o partida': 'Wideband or split de-esser',
  'Modelador de transitorios por banda': 'Band transient shaper'
});
Object.assign(CATALA, {
  'Abajo': 'Avall',
  'Umbral alto': 'Llindar alt',
  'Umbral bajo': 'Llindar baix',
  'GRAVES': 'GREUS',
  'MEDIOS': 'MITJOS',
  'AGUDOS': 'AGUTS',
  'Las tres bandas de OTTer con sus umbrales': 'Les tres bandes d\'OTTer amb els seus llindars',
  'ANCHO': 'AMPLE',
  'Holgura': 'Folgança',
  'Nivel de la división': 'Nivell de la divisió',
  'Pico': 'Pic',
  'Nivel del pico': 'Nivell del pic',
  'Q del pico': 'Q del pic',
  'LA CLAVE': 'LA CLAU',
  'Tiempo de ataque': 'Temps d\'atac',
  'Tiempo de sostenido': 'Temps de sosteniment',
  'Umbral de sostenido': 'Llindar de sosteniment',
  'Anticipación': 'Anticipació',
  'Compresión hacia arriba y hacia abajo en tres bandas': 'Compressió cap amunt i cap avall en tres bandes',
  'Desesador de banda ancha o partida': 'De-esser de banda ampla o partida',
  'Modelador de transitorios por banda': 'Modelador de transitoris per banda'
});
/* ---------- recuperación al arrancar ---------- */
async function comprobarRecuperacion() {
  let est, snap;
  try {
    est = await idbLeer('sesion', 'estado');
    if (!est || !est.sucio) return;
    snap = await idbLeer('sesion', 'proyecto');
  } catch (e) { return; }
  if (!snap || !snap.json) return;
  const cuando = new Date(snap.ts || Date.now());
  const hace = Math.round((Date.now() - (snap.ts || 0)) / 60000);
  modal('Sesión sin guardar', `<div class="iomsg" style="margin:0">
    ${T('La vez anterior {x} se cerró con cambios <b>sin guardar</b> en').replace('{x}', DUSK ? 'DUSKing' : 'DAWning')}
    «<b>${(snap.nombre || 'Sin título').replace(/[<>&]/g, '')}</b>».<br><br>
    Copia automática del <b>${cuando.toLocaleString()}</b>${hace < 60 * 24 ? ' (hace ' + (hace < 1 ? 'menos de un minuto' : hace + ' min') + ')' : ''}.
    ${est.falta ? '<b>' + escHtml(T('Faltan {n} audio(s): no cupieron en la copia. Al recuperar saldrán como audio que falta y podrás volver a vincularlos.').replace('{n}', est.falta)) + '</b>'
    : 'Incluye los audios que hubiera en el proyecto.'}</div>`, [
    ['Recuperar', async () => { closeModal(); await (DK.recupera = recuperarSesion(snap)); }, true],
    ['Descartar', async () => {
      closeModal();
      await idbGuardar('sesion', 'estado', { sucio: false, ts: Date.now() }).catch(e => { globalThis.calla?.(e) });
      await idbVaciar('audios').catch(e => { globalThis.calla?.(e) });
      toast('Copia descartada');
      if (!DUSK) natGrabSobrantes(true).catch(e => { globalThis.calla?.(e) });     // las tomas que apuntaba la copia ya no son de nadie
    }]
  ]);
}
async function recuperarSesion(snap) {
  try {
    const j = { dawning: DAWNING_FORMATO, project: JSON.parse(snap.json), bitacora: snap.bit };
    // los audios salen de IndexedDB, no del disco
    const ids = (await idbClaves('audios')) || [];
    const idx = [];
    for (const id of ids) idx.push({ id, file: id, name: (await idbLeer('audios', id) || {}).name || 'muestra' });
    j.assets = idx;
    const missing = await loadEnvelope(j, async id => {
      const r = await idbLeer('audios', id);
      return r ? (r.bytes || (r.blob ? new Uint8Array(await r.blob.arrayBuffer()) : r.grab ? await natGrabBytes(r, id) : null)) : null;
    }, async id => {
      /* Lo que se leía del disco se guardó como archivo (`autoguardarAudios`);
         una toma de Grabaciones, por su nombre (EL GRABADOR NATIVO). */
      const r = await idbLeer('audios', id);
      if (r && r.grab) return await natGrabFuente(r);
      return r && r.blob ? { f: r.blob, firma: 'idb|' + id + '|' + r.blob.size } : null;
    });
    H.reset();
    marcarModificado();          // sigue sin guardarse en disco, y hay que decirlo
    toast(missing.length
      ? `Sesión recuperada · faltan ${missing.length} audio(s)`
      : 'Sesión recuperada · guárdala para no volver a depender de la copia', 6000);
    avisarMigracion();
  } catch (e) {
    toast(T('No se pudo recuperar la copia: ') + (e.message || e), 8000);
  }
}

/* ---------- arranque ---------- */
function bootError(e) {
  console.error(e);
  if (!window.AudioWorklet) return;      // lo dice NAVEGADOR NO COMPATIBLE, con su causa
  modal('El motor de audio no arrancó', `
    <div class="note-box" style="border-left-color:var(--red)">
      <b>${(e && e.name) || 'Error'}:</b> ${(e && e.message || e).toString().replace(/</g, '&lt;').replace(/\n/g, '<br>')}
    </div>
    <div class="note-box">Causa más habitual: la página está abierta con <b>file://</b> y el navegador se niega a cargar el módulo del motor de audio por política de origen.<br><br>
    Sírvela desde localhost. En la carpeta del archivo:<br>
    <span style="font-family:var(--mono);font-size:10.5px;color:var(--amber)">python3 -m http.server 8080</span><br>
    y abre <span style="font-family:var(--mono);font-size:10.5px;color:var(--amber)">http://localhost:8080/dawning.html</span><br><br>
    Si el problema persiste, la consola del navegador (⌥⌘I) tiene el detalle completo.</div>
  `, [['Reintentar', async () => { closeModal(); try { await initAudio(); toast('Motor arrancado'); } catch (e2) { bootError(e2); } }, true]]);
}

(async function boot() {
  /* El idioma, lo PRIMERO de todo: captura el marcado original antes de que
     nada lo haya tocado y lo deja pintado en el idioma que toque. Si se hiciera
     después del primer render, la captura se llevaría por delante nombres de
     pista y de clip, que son del usuario y no se traducen. */
  aplicarIdioma(idiomaGuardado(), true);
  // Después el tema: decide los colores que el canvas va a consultar. El color
  // global va antes, porque aplicarTema es quien lee los tokens.
  COLOR_ACTUAL = colorGuardado(); MANDO_ACTUAL = mandoGuardado(); FADER_ACTUAL = faderGuardado(); TIRAS_ACTUAL = tirasGuardadas(); ONDA_ACTUAL = ondaGuardada(); ponerColorEn(document.documentElement);
  aplicarTema(temaGuardado(), true);
  cargarAudio();          // la interfaz elegida, antes de crear el contexto
  if (TALLER) { DK.taller(); return; }          // DUSKING · EL TALLER: ni ventana, ni aparato, ni sesión
  if (DUSK) DK.montar();
  wire();
  try {
    await initAudio();
  } catch (e) { bootError(e); return; }
  repintarYa();   // el arranque necesita el DOM ya construido, sin esperar al primer fotograma
  syncTop();
  if (DUSK) {                          // LA VENTANA de DUSKing: ni MIDI, ni superficies, ni agentes; TouchDAWn, sólo si DAWning no está
    tick(); applyMeterColors(); H.badge();
    addEventListener('pointerdown', () => { if (ctx.state === 'suspended') ctx.resume(); }, { once: true });
    DK.arrancar();
    DK.td.tomar();
    return;
  }
  showDetail('pr');
  initMIDI();
  mcpArrancar();
  tdArrancar();
  tick();
  const start = () => { if (ctx.state === 'suspended') ctx.resume(); removeEventListener('pointerdown', start); };
  addEventListener('pointerdown', start);
  applyMeterColors();
  setTool('sel');
  setPrTool('sel');
  H.badge();
  pintarModificado();
  await pdefArrancar();
  nfeLeer().then(() => renderBrowser()).catch(e => console.warn('[favoritos] no se pudieron leer', e));   // FAVORITOS Y ETIQUETAS        // el proyecto por defecto, si se guardó uno (PROYECTO Y PISTAS POR DEFECTO)
  const recupera = comprobarRecuperacion();     // ¿quedó una sesión sin guardar la vez anterior?
  presetArrancar();            // la carpeta de presets de la vez anterior, si hay permiso
  dwcArrancar();               // la carpeta de DAWning; la primera vez, propone crearla
  recientesArrancar();         // la lista de Archivo ▸ Abrir recientes
  linkArrancar();              // Ableton Link, si quedó encendido
  recupera.then(DK.recibir);   // lo que DUSKing haya pedido abrir mientras DAWning no estaba
  toast('DAWning listo · arrastra un instrumento a la pista MIDI para empezar', 4200);
  comprobarOrigen();     // sólo si falta el permiso que revela las interfaces
  nativoArrancar();      // DAWning para Mac: los proyectos abiertos con doble clic
})();

/* ==== DAWNING PARA MAC · ABRIR CON DOBLE CLIC ====
   La carcasa de Electron (fase 2 del motor nativo, `_mac/`, 30-nov-2026) da
   `window.dawningNativo.alAbrirArchivo`: cada .dawning o .dawnpack abierto
   desde el Finder llega como { nombre, url }, y `url` lo sirve entero. Se
   abre como un archivo elegido sin asa: sin sitio donde volver a guardar
   (⌘S pregunta dónde la primera vez) y sin entrar en Abrir recientes, que
   recuerda asas. Con cambios sin guardar se pregunta antes. En Chrome no
   existe y esto no hace nada. */
function nativoArrancar() {
  const N = window.dawningNativo;
  if (!N || typeof N.alAbrirArchivo !== 'function') return;
  let cola = Promise.resolve();
  N.alAbrirArchivo(x => { if (x && x.ruta && typeof MC !== 'undefined') MC.rutaAbierta = x.ruta;    /* el disco del medidor de carga */
  cola = cola.then(() => nativoAbrir(x)).catch(e => toast(T('No se pudo abrir: ') + (e.message || e), 8000)); });
}
async function nativoAbrir(x) {
  if (!x || !x.url || !x.nombre) return;
  if (MOD && !confirm(T('Hay cambios sin guardar. ¿Abrir «{x}» de todos modos?').replace('{x}', x.nombre))) return;
  const r = await fetch(x.url);
  if (!r.ok) throw new Error(T('no se puede leer') + ' ' + x.nombre);
  const f = new File([await r.blob()], x.nombre);
  if (/\.dawnpack$/i.test(x.nombre)) await abrirPaquete(f, null);
  else await abrirDawning(await f.text(), null);
}
(() => {
  EN['Hay cambios sin guardar. ¿Abrir «{x}» de todos modos?'] = 'There are unsaved changes. Open «{x}» anyway?';
  CATALA['Hay cambios sin guardar. ¿Abrir «{x}» de todos modos?'] = 'Hi ha canvis sense desar. Obrir «{x}» igualment?';
  EN['no se puede leer'] = 'cannot read'; CATALA['no se puede leer'] = 'no es pot llegir';
  /* (16-dic-2026) el motor en varios hilos de Chrome (motor-web-pagina.js) */
  EN['Chrome en varios hilos'] = 'Chrome on several threads'; CATALA['Chrome en varios hilos'] = 'Chrome en diversos fils';
  EN['En varios hilos, el audio se reparte entre los núcleos del ordenador; suena unos 20 ms más tarde'] = 'On several threads, the audio is spread across the computer\'s cores; it sounds about 20 ms later'; CATALA['En varios hilos, el audio se reparte entre los núcleos del ordenador; suena unos 20 ms más tarde'] = 'En diversos fils, l\'àudio es reparteix entre els nuclis de l\'ordinador; sona uns 20 ms més tard';
  EN['El motor en varios hilos no ha arrancado: '] = 'The multi-threaded engine did not start: '; CATALA['El motor en varios hilos no ha arrancado: '] = 'El motor en diversos fils no ha arrencat: ';
  EN['la página no está aislada (hacen falta las cabeceras COOP/COEP del servidor de DAWning)'] = 'the page is not isolated (it needs the COOP/COEP headers of the DAWning server)'; CATALA['la página no está aislada (hacen falta las cabeceras COOP/COEP del servidor de DAWning)'] = 'la pàgina no està aïllada (calen les capçaleres COOP/COEP del servidor del DAWning)';
  EN['falta una parte del motor: '] = 'a part of the engine is missing: '; CATALA['falta una parte del motor: '] = 'falta una part del motor: ';
  EN['el motor ha cambiado y no casa: '] = 'the engine has changed and does not fit: '; CATALA['el motor ha cambiado y no casa: '] = 'el motor ha canviat i no encaixa: ';
  EN['el hilo del motor se ha caído: '] = 'the engine thread crashed: '; CATALA['el hilo del motor se ha caído: '] = 'el fil del motor ha caigut: ';
  EN['un hilo de trabajo del motor se ha caído: '] = 'an engine worker thread crashed: '; CATALA['un hilo de trabajo del motor se ha caído: '] = 'un fil de treball del motor ha caigut: ';
  EN['el motor de Chrome no lee el MIDI por su cuenta'] = 'the Chrome engine does not read MIDI on its own'; CATALA['el motor de Chrome no lee el MIDI por su cuenta'] = 'el motor de Chrome no llegeix el MIDI pel seu compte';
  EN['el motor en varios hilos no abre más de cuatro entradas a la vez'] = 'the multi-threaded engine does not open more than four inputs at once'; CATALA['el motor en varios hilos no abre más de cuatro entradas a la vez'] = 'el motor en diversos fils no obre més de quatre entrades alhora';
  EN['El hilo del motor más ocupado'] = 'The busiest engine thread'; CATALA['El hilo del motor más ocupado'] = 'El fil del motor més ocupat';
  EN['los plugins del Mac sólo están en DAWning para Mac'] = 'Mac plugins are only in DAWning for Mac'; CATALA['los plugins del Mac sólo están en DAWning para Mac'] = 'els plugins del Mac només són al DAWning per a Mac';
  const en = {
    'El audio se ha parado otra vez: mira el aparato y vuelve a abrirlo en Audio ▸ Ajustes de audio… ▸ Aplicar': 'The audio has stopped again: check the device and reopen it in Audio ▸ Audio settings… ▸ Apply', 'la salida del sistema': 'the system output', 'Se ha desconectado {a}. El audio sigue por {b}.': '{a} was disconnected. Audio continues through {b}.', 'Otro programa ha cambiado {a}. El audio se ha vuelto a abrir por {b}.': 'Another program changed {a}. Audio was reopened through {b}.', 'La salida del sistema es ahora {b}.': 'The system output is now {b}.', '{b} ha vuelto: el audio sale otra vez por ahí.': '{b} is back: audio is playing through it again.', '{a} se había parado. El audio se ha vuelto a abrir por {b}.': '{a} had stopped. Audio was reopened through {b}.', 'El motor de audio se ha caído y se ha vuelto a abrir por {b}.': 'The audio engine crashed and was reopened through {b}.', 'el aparato': 'the device', 'La toma se ha cerrado ahí.': 'The take was closed there.',
    'Motor de audio': 'Audio engine', 'Chrome (Web Audio)': 'Chrome (Web Audio)', 'Nativo': 'Native', 'nativo': 'native',
    'El nativo es el de DAWning para Mac: abre el aparato directamente y el bloque de proceso es su buffer': 'The native one is DAWning for Mac\'s: it opens the device directly and the processing block is its buffer',
    'El motor nativo no ha arrancado: ': 'The native engine did not start: ', 'Suena el de Chrome.': 'Chrome\'s is playing.', 'Motor nativo: ': 'Native engine: ',
    'el motor nativo sólo existe en DAWning para Mac': 'the native engine only exists in DAWning for Mac', 'el motor no contesta': 'the engine does not answer', 'el motor no abre el aparato': 'the engine cannot open the device',
    'Aparato': 'Device', 'Salidas, entradas y reloj: todo el mismo aparato': 'Outputs, inputs and clock: all the same device', 'Buffer del aparato': 'Device buffer',
    'Es también el bloque de proceso · ida y vuelta ahora:': 'It is also the processing block · round trip now:', 'Buscando…': 'Searching…', 'Salida del sistema': 'System output',
    'El aparato del motor no tiene entradas': 'The engine\'s device has no inputs',
    'Con el motor nativo, esta entrada no se encuentra en Core Audio: elígela en el grupo «Con todos sus canales».': 'With the native engine, this input cannot be found in Core Audio: choose it in the «With all their channels» group.'
  };
  const ca = {
    'El audio se ha parado otra vez: mira el aparato y vuelve a abrirlo en Audio ▸ Ajustes de audio… ▸ Aplicar': 'L\'àudio s\'ha tornat a aturar: mira l\'aparell i torna\'l a obrir a Àudio ▸ Ajustos d\'àudio… ▸ Aplica', 'la salida del sistema': 'la sortida del sistema', 'Se ha desconectado {a}. El audio sigue por {b}.': 'S\'ha desconnectat {a}. L\'àudio continua per {b}.', 'Otro programa ha cambiado {a}. El audio se ha vuelto a abrir por {b}.': 'Un altre programa ha canviat {a}. L\'àudio s\'ha tornat a obrir per {b}.', 'La salida del sistema es ahora {b}.': 'La sortida del sistema és ara {b}.', '{b} ha vuelto: el audio sale otra vez por ahí.': '{b} ha tornat: l\'àudio torna a sortir per aquí.', '{a} se había parado. El audio se ha vuelto a abrir por {b}.': '{a} s\'havia aturat. L\'àudio s\'ha tornat a obrir per {b}.', 'El motor de audio se ha caído y se ha vuelto a abrir por {b}.': 'El motor d\'àudio ha caigut i s\'ha tornat a obrir per {b}.', 'el aparato': 'l\'aparell', 'La toma se ha cerrado ahí.': 'La presa s\'ha tancat allà.',
    'Motor de audio': 'Motor d\'àudio', 'Chrome (Web Audio)': 'Chrome (Web Audio)', 'Nativo': 'Natiu', 'nativo': 'natiu',
    'El nativo es el de DAWning para Mac: abre el aparato directamente y el bloque de proceso es su buffer': 'El natiu és el de DAWning per a Mac: obre l\'aparell directament i el bloc de procés és el seu buffer',
    'El motor nativo no ha arrancado: ': 'El motor natiu no ha arrencat: ', 'Suena el de Chrome.': 'Sona el de Chrome.', 'Motor nativo: ': 'Motor natiu: ',
    'el motor nativo sólo existe en DAWning para Mac': 'el motor natiu només existeix a DAWning per a Mac', 'el motor no contesta': 'el motor no contesta', 'el motor no abre el aparato': 'el motor no obre l\'aparell',
    'Aparato': 'Aparell', 'Salidas, entradas y reloj: todo el mismo aparato': 'Sortides, entrades i rellotge: tot el mateix aparell', 'Buffer del aparato': 'Buffer de l\'aparell',
    'Es también el bloque de proceso · ida y vuelta ahora:': 'És també el bloc de procés · anada i tornada ara:', 'Buscando…': 'Cercant…', 'Salida del sistema': 'Sortida del sistema',
    'El aparato del motor no tiene entradas': 'L\'aparell del motor no té entrades',
    'Con el motor nativo, esta entrada no se encuentra en Core Audio: elígela en el grupo «Con todos sus canales».': 'Amb el motor natiu, aquesta entrada no es troba a Core Audio: tria-la al grup «Amb tots els seus canals».'
  };
  Object.keys(en).forEach(k => { if (!(k in EN)) EN[k] = en[k]; });
  Object.keys(ca).forEach(k => { if (!(k in CATALA)) CATALA[k] = ca[k]; });
})();
/* Fase 4c: traducciones de Hilos de proceso */
(() => {
  const t = { 'Hilos de proceso': ['Processing threads', 'Fils de procés'], 'Las pistas se reparten entre los núcleos · ahora:': ['Tracks are spread over the cores · now:', 'Les pistes es reparteixen entre els nuclis · ara:'], 'Automático': ['Automatic', 'Automàtic'], 'núcleos de rendimiento': ['performance cores', 'nuclis de rendiment'] };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 6f: traducciones del Adelanto de las pistas */
(() => {
  const t = {
    'Adelanto de las pistas': ['Track look-ahead', 'Avançament de les pistes'],
    'Con varios hilos, lo que no tocas se calcula por delante y aguanta buffers más cortos. Las pistas armadas, las que escuchan su entrada y la seleccionada van al momento; en las demás, un mando se oye con este retraso. Con buffers de 256 o menos, el motor no baja de unas 2.000 muestras (43 ms a 48 kHz). De 100 ms en adelante es para mezclar proyectos muy cargados: aguanta mucho más, y los mandos, el Play y la parada responden con ese retraso':
      ['With several threads, what you are not playing is computed ahead and copes with shorter buffers. Armed tracks, tracks listening to their input and the selected one play right away; on the others, a control is heard with this delay. With buffers of 256 or less, the engine never goes below about 2,000 samples (43 ms at 48 kHz). From 100 ms up it is meant for mixing very heavy projects: it copes with much more, and controls, Play and stopping respond with that delay',
       'Amb diversos fils, el que no toques es calcula per endavant i aguanta buffers més curts. Les pistes armades, les que escolten la seva entrada i la seleccionada van al moment; a les altres, un control se sent amb aquest retard. Amb buffers de 256 o menys, el motor no baixa mai d\'unes 2.000 mostres (43 ms a 48 kHz). A partir de 100 ms és per barrejar projectes molt carregats: aguanta molt més, i els comandaments, el Play i l\'aturada responen amb aquest retard'],
    'Mezclar': ['Mixing', 'Barrejar']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 4d: traducciones de exportar con el motor */
(() => {
  const t = { 'El motor nativo no ha podido exportar; se exporta con Chrome.': ['The native engine could not export; exporting with Chrome.', 'El motor natiu no ha pogut exportar; s\'exporta amb Chrome.'] };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5a: plugins (guía y traducciones) */
(() => {
  const es = { id: 'fx-plugin', t: 'Plugin', reg: 'fx', clave: 'plugin',
    busca: 'plugin plugins vst vst3 au audio unit clap efecto externo tercero ventana estado latencia ayudante escanear buscar fabricante softube fabfilter ara melodyne pitchnet afinar afinacion tono corrector',
    h: `<p><b>Plugin</b> mete en la cadena un efecto <b>VST3</b>, <b>AU</b> o <b>CLAP</b> de los que tengas instalados. Es de <b>DAWning para Mac</b> y suena con el <b>motor nativo</b> (Audio ▸ Ajustes de audio… ▸ Motor de audio); con Chrome, o en la versión de navegador, deja pasar el sonido tal cual.</p>
   <h3>Buscarlos y ponerlos</h3>
   <p>En el navegador, la sección <b>Plugins</b>, debajo de <b>Generadores</b>: <b>Buscar plugins</b> lee los de <b>/Library/Audio/Plug-Ins</b> y los de tu carpeta de usuario, y los ordena por formato (<b>AU</b>, <b>VST3</b> y <b>CLAP</b>); dentro de cada uno, en <b>Efectos</b> e <b>Instrumentos</b>, y dentro, por fabricante, en acordeón. La primera vez tarda (cada plugin se abre un momento, aparte, por si alguno se cuelga); después sólo se vuelven a abrir los que han cambiado. Un plugin que está en varios formatos sale en cada uno: eliges cuál usar. Un efecto se arrastra a una pista como cualquier efecto; un <b>instrumento</b> (en Instrumentos, con el icono de los instrumentos) va a una pista MIDI: ver <b>Plugin (instrumento)</b>. En la automatización y en las listas, cada plugin sale con su nombre.</p>
   <h3>El panel</h3>
   <p><b>ABRIR</b> abre la ventana del propio plugin, con sus mandos; se cierra con su botón o con <b>CERRAR</b>. Debajo, cómo está —cargando, listo con su latencia, o por qué no ha cargado— y, si se ha cerrado solo, <b>VOLVER A CARGAR</b>. Apagar el dispositivo deja pasar el sonido sin tocarlo.</p>
   <h3>Lo que se guarda y la latencia</h3>
   <p>Los plugins corren fuera de DAWning, en procesos aparte. Por omisión, los de una misma marca comparten uno: ocupan mucha menos memoria, y si uno se cuelga o se cae sólo callan los de su marca (<b>VOLVER A CARGAR</b> los abre otra vez). <b>Ejecutar como</b>, en el menú contextual del plugin, lo cambia: <b>Con los de su marca</b> o <b>En un proceso propio</b>, aparte de todos, que gasta algo más pero no se lleva a nadie si falla. Un plugin nuevo entra con el modo de <b>Ajustes de audio ▸ Plugins nuevos</b>, y el menú contextual de un plugin en el navegador le fija uno a ése en concreto. Uno con ARA o de Overbridge va siempre en un proceso propio.</p>
   <p> Lo que tocas en su ventana se guarda con el proyecto (su <b>estado</b>), y al abrir el proyecto o al exportar vuelve tal cual. <b>Deshacer</b> (⌘Z) deshace lo que has tocado en su ventana, un gesto cada vez, también con su ventana delante. La <b>latencia</b> que declara el plugin entra en la compensación de la PDC, también si cambia mientras suena.</p>
   <h3>Dormir en silencio</h3>
   <p>Un plugin al que no le llega nada —ni sonido, ni notas, ni cambios en sus ranuras— y que lleva cuatro segundos sin sacar nada que se oiga (por debajo de −100 dBFS) <b>se duerme</b>: deja de calcular y no gasta CPU. En cuanto le llega algo vuelve a sonar en ese mismo instante. No se duerme con su ventana abierta, ni un instrumento con el transporte en marcha, ni un plugin con ARA o de Overbridge, ni al exportar. Mientras duerme no saca nada, tampoco el ruido de fondo muy bajo que añaden algunas emulaciones. Uno que suena por sí solo no se duerme, porque lo que saca se oye; si se queda callado más de cuatro segundos sin que le llegue nada, vuelve con lo siguiente que le llegue o al arrancar el transporte.</p>
   <h3>Ranuras: sus mandos en DAWning</h3>
   <p>El panel tiene dieciséis <b>ranuras</b>. Pulsa <b>APRENDER</b> (abre su ventana si no lo está) y mueve un mando en la ventana del plugin: ese parámetro pasa a la primera ranura libre, con su nombre, y aparece en <b>PARÁMETROS</b> como un mando más de DAWning. Desde ahí se automatiza, se mapea a un controlador, lo mueve una macro o un modulador, y MCP lo ve. Si lo mueves en la ventana del plugin, el mando de DAWning lo sigue. Cada ranura puesta sale en la fila de APRENDER con su <b>✕</b>, que la quita (con su carril). Quitar y aprender se deshacen con ⌘Z.</p>
   <h3>Cadena lateral</h3>
   <p>Si el plugin tiene entrada lateral —la de un compresor, una puerta o un supresor de eses—, su panel enseña <b>CADENA LATERAL</b>: ahí se elige la pista que lo dispara, como en Compress. Le llega lo que sale de esa pista, alineado por la PDC con lo que comprime; con <b>NINGUNA</b>, su entrada lateral queda apagada. Dentro del plugin, la cadena lateral externa se elige en su ventana, como en cualquier otro programa.</p>
   <h3>ARA: los clips de la pista dentro del plugin</h3>
   <p>Un editor de audio con <b>ARA</b> —un corrector de tono como <b>Melodyne</b> o <b>PitchNet</b>— no trabaja sólo con lo que le llega por la cadena: lee los <b>clips del arreglo de su pista</b>, los analiza y los hace sonar en su sitio con lo que hayas cambiado en su ventana. Se pone como cualquier plugin, en VST3 o AU, en una <b>pista de audio</b>. Al cargarlo, DAWning le pregunta si tiene ARA y, si lo tiene, el panel enseña <b>ARA · SÍ</b>; con <b>ARA · NO</b> es un efecto normal, que procesa lo que le llega.</p>
   <p>Debajo, cuántos clips de la pista tiene (<b>ARA: 3 clips de la pista</b>) y, mientras los analiza, cuánto lleva. Sigue al arreglo: si mueves, recortas o estiras un clip, cambias el tempo o tocas con el bucle, el plugin lo sabe; los clips silenciados y los del Lanzador no le llegan. Lo que cambias en su ventana se guarda con el proyecto, vuelve al abrirlo y suena igual al exportar. Si el plugin está sin licencia, <b>LICENCIA…</b> abre su registro.</p>
   <p>Cada audio tiene que estar en el disco: el que sólo está en memoria se escribe en la carpeta de DAWning, y sin ella el panel lo avisa. Hay editores que dan su ARA sólo a unos programas concretos y en DAWning enseñan un aviso en su ventana: se usan con <b>ARA · NO</b>.</p>
   <p>Para corregir la afinación sin gastar nada, <b>PitchNet</b>, de Session Loops, es gratis y de código abierto, para Mac, Windows y Linux, en <a href="https://sessionloops.com/pitchnet" target="_blank" rel="noopener">sessionloops.com/pitchnet</a>: encuentra las notas de una voz —y las de un acorde— y deja afinarlas, moverlas en el tiempo y cambiar su nivel en su ventana.</p>
   <h3>Su color y el agente</h3>
   <p>Los plugins van en <b style="color:var(--fam-plug)">azul eléctrico</b> —en el navegador, en la cadena y en su panel—, para no confundirlos con los efectos y los sintetizadores de DAWning. Por el <b>MCP</b>, <code>plugins</code> lista los del Mac; <code>insertar</code> y <code>poner_instrumento</code> ponen uno por su nombre (<code>plugin</code>), y la orden <code>plugin</code> dice cómo está, lista sus parámetros, pone uno en una ranura o abre su ventana.</p>
   <div class="gnota">Lo que no está en una ranura se toca en su ventana y viaja con su estado.</div>`,
    notas: {} };
  const en = { t: 'Plugin', busca: 'plugin plugins vst vst3 au audio unit clap effect third party window state latency scan vendor ara melodyne pitchnet pitch tuning correction',
    h: `<p><b>Plugin</b> puts a <b>VST3</b>, <b>AU</b> or <b>CLAP</b> effect you have installed in the chain. It belongs to <b>DAWning for Mac</b> and sounds with the <b>native engine</b> (Audio ▸ Audio settings… ▸ Audio engine); with Chrome, or in the browser version, it lets the sound through untouched.</p>
   <h3>Finding and inserting them</h3>
   <p>In the browser, the <b>Plugins</b> section, below <b>Generators</b>: <b>Scan for plugins</b> reads the ones in <b>/Library/Audio/Plug-Ins</b> and in your user folder and sorts them by format (<b>AU</b>, <b>VST3</b> and <b>CLAP</b>); inside each, into <b>Audio effects</b> and <b>Instruments</b>, and inside those, by vendor, as an accordion. The first time takes a while (each plugin is opened for a moment, apart, in case one hangs); after that only the ones that changed are opened again. A plugin in several formats shows in each one: you choose which to use. An effect is dragged onto a track like any effect; an <b>instrument</b> (under Instruments, with the instrument icon) goes to a MIDI track: see <b>Plugin (instrument)</b>. In automation and in the lists, each plugin shows with its own name.</p>
   <h3>The panel</h3>
   <p><b>OPEN</b> opens the plugin's own window, with its controls; close it with its button or with <b>CLOSE</b>. Below, how it is doing —loading, ready with its latency, or why it did not load— and, if it closed by itself, <b>RELOAD</b>. Switching the device off lets the sound through untouched.</p>
   <h3>What is saved, and latency</h3>
   <p>Plugins run outside DAWning, in separate processes. By default, those from the same maker share one: they take much less memory, and if one hangs or crashes only its maker's plugins go silent (<b>RELOAD</b> opens them again). <b>Run as</b>, in the plugin's context menu, changes it: <b>With its maker's plugins</b> or <b>In a dedicated process</b>, apart from all the others, which costs a little more but takes no one down if it fails. A new plugin comes in with the mode in <b>Audio settings ▸ New plugins</b>, and the context menu of a plugin in the browser sets one for that particular plugin. One with ARA or from Overbridge always runs in a dedicated process.</p>
   <p> What you change in its window is saved with the project (its <b>state</b>), and comes back as it was when the project opens or when you export. <b>Undo</b> (⌘Z) undoes what you changed in its window, one gesture at a time, also with its window in front. The <b>latency</b> the plugin reports goes into the PDC, also if it changes while playing.</p>
   <h3>Sleeping in silence</h3>
   <p>A plugin that receives nothing —no sound, no notes, no changes to its slots— and has put out nothing audible for four seconds (below −100 dBFS) <b>goes to sleep</b>: it stops processing and uses no CPU. As soon as something reaches it, it sounds again at that very moment. It does not sleep with its window open, nor does an instrument while the transport is running, nor a plugin with ARA or an Overbridge plugin, nor while exporting. While asleep it puts out nothing, not even the very low background noise some emulations add. One that sounds on its own does not fall asleep, because what it puts out is audible; if it stays silent for more than four seconds with nothing reaching it, it comes back with the next thing that reaches it or when the transport starts.</p>
   <h3>Slots: its controls in DAWning</h3>
   <p>The panel has sixteen <b>slots</b>. Press <b>LEARN</b> (it opens the window if it is not open) and move a control in the plugin's window: that parameter goes into the first free slot, with its name, and shows in <b>PARAMETERS</b> as one more DAWning control. From there it can be automated, mapped to a controller, moved by a macro or a modulator, and MCP sees it. If you move it in the plugin's window, the DAWning control follows it. Each slot in use shows on the LEARN row with its <b>✕</b>, which removes it (with its lane). Removing and learning are undone with ⌘Z.</p>
   <h3>Sidechain</h3>
   <p>If the plugin has a side input —a compressor's, a gate's or a de-esser's—, its panel shows <b>SIDECHAIN</b>: choose there the track that triggers it, as in Compress. It receives what comes out of that track, lined up by the PDC with what it compresses; with <b>NONE</b>, its side input stays off. Inside the plugin, the external sidechain is chosen in its window, as in any other program.</p>
   <h3>ARA: the track's clips inside the plugin</h3>
   <p>An audio editor with <b>ARA</b> —a pitch corrector such as <b>Melodyne</b> or <b>PitchNet</b>— does not only work on what comes in through the chain: it reads the <b>arrangement clips of its track</b>, analyses them and plays them in place with whatever you changed in its window. It goes in like any plugin, as VST3 or AU, on an <b>audio track</b>. When it loads, DAWning asks it whether it has ARA and, if it does, the panel shows <b>ARA · ON</b>; with <b>ARA · OFF</b> it is a normal effect that processes what reaches it.</p>
   <p>Below, how many clips of the track it has (<b>ARA: 3 clips of the track</b>) and, while it analyses them, how far it has got. It follows the arrangement: if you move, trim or stretch a clip, change the tempo or play with the loop, the plugin knows; muted clips and Launcher clips do not reach it. What you change in its window is saved with the project, comes back when you open it and sounds the same when you export. If the plugin has no licence, <b>LICENCE…</b> opens its registration.</p>
   <p>Each audio file has to be on disk: one that is only in memory is written to the DAWning folder, and without that folder the panel says so. Some editors only give their ARA to a few specific programs and show a warning in their window in DAWning: use them with <b>ARA · OFF</b>.</p>
   <p>To correct tuning without spending anything, <b>PitchNet</b>, by Session Loops, is free and open source, for Mac, Windows and Linux, at <a href="https://sessionloops.com/pitchnet" target="_blank" rel="noopener">sessionloops.com/pitchnet</a>: it finds the notes of a voice —and those of a chord— and lets you retune them, move them in time and change their level in its window.</p>
   <h3>Its colour and the agent</h3>
   <p>Plugins are <b style="color:var(--fam-plug)">electric blue</b> —in the browser, in the chain and in their panel—, so you do not mistake them for DAWning's own effects and synths. Through <b>MCP</b>, <code>plugins</code> lists the Mac's; <code>insertar</code> and <code>poner_instrumento</code> add one by its name (<code>plugin</code>), and the <code>plugin</code> order says how it is doing, lists its parameters, puts one in a slot or opens its window.</p>
   <div class="gnota">Whatever is not in a slot is changed in its window and travels with its state.</div>`,
    notas: {} };
  const ca = { t: 'Plugin', reg: 'fx', clave: 'plugin', busca: 'plugin plugins vst vst3 au audio unit clap efecte extern finestra estat latencia cercar fabricant ara melodyne pitchnet afinar afinacio to corrector',
    h: `<p><b>Plugin</b> posa a la cadena un efecte <b>VST3</b>, <b>AU</b> o <b>CLAP</b> dels que tinguis instal·lats. És de <b>DAWning per a Mac</b> i sona amb el <b>motor natiu</b> (Àudio ▸ Ajustaments d'àudio… ▸ Motor d'àudio); amb Chrome, o a la versió de navegador, deixa passar el so tal qual.</p>
   <h3>Cercar-los i posar-los</h3>
   <p>Al navegador, la secció <b>Plugins</b>, sota <b>Generadors</b>: <b>Cercar plugins</b> llegeix els de <b>/Library/Audio/Plug-Ins</b> i els de la teva carpeta d'usuari, i els ordena per format (<b>AU</b>, <b>VST3</b> i <b>CLAP</b>); dins de cada un, en <b>Efectes</b> i <b>Instruments</b>, i a dins, per fabricant, en acordió. La primera vegada triga (cada plugin s'obre un moment, a part, per si algun es penja); després només es tornen a obrir els que han canviat. Un plugin que és en diversos formats surt a cada un: tries quin fas servir. Un efecte s'arrossega a una pista com qualsevol efecte; un <b>instrument</b> (a Instruments, amb la icona dels instruments) va a una pista MIDI: vegeu <b>Plugin (instrument)</b>. A l'automatització i a les llistes, cada plugin surt amb el seu nom.</p>
   <h3>El panell</h3>
   <p><b>OBRIR</b> obre la finestra del mateix plugin, amb els seus comandaments; es tanca amb el seu botó o amb <b>TANCAR</b>. A sota, com està —carregant, a punt amb la seva latència, o per què no s'ha carregat— i, si s'ha tancat sol, <b>TORNAR A CARREGAR</b>. Apagar el dispositiu deixa passar el so sense tocar-lo.</p>
   <h3>El que es desa i la latència</h3>
   <p>Els plugins corren fora de DAWning, en processos a part. Per defecte, els d'una mateixa marca en comparteixen un: ocupen molta menys memòria, i si un es penja o cau només callen els de la seva marca (<b>TORNAR A CARREGAR</b> els obre una altra vegada). <b>Executar com</b>, al menú contextual del plugin, ho canvia: <b>Amb els de la seva marca</b> o <b>En un procés propi</b>, a part de tots, que gasta una mica més però no s'emporta ningú si falla. Un plugin nou entra amb el mode d'<b>Ajustaments d'àudio ▸ Plugins nous</b>, i el menú contextual d'un plugin al navegador n'hi fixa un a aquell en concret. Un amb ARA o d'Overbridge va sempre en un procés propi.</p>
   <p> El que toques a la seva finestra es desa amb el projecte (el seu <b>estat</b>), i en obrir el projecte o en exportar torna tal qual. <b>Desfer</b> (⌘Z) desfà el que has tocat a la seva finestra, un gest cada vegada, també amb la seva finestra al davant. La <b>latència</b> que declara el plugin entra a la compensació de la PDC, també si canvia mentre sona.</p>
   <h3>Dormir en silenci</h3>
   <p>Un plugin al qual no li arriba res —ni so, ni notes, ni canvis a les seves ranures— i que fa quatre segons que no treu res que se senti (per sota de −100 dBFS) <b>s'adorm</b>: deixa de calcular i no gasta CPU. Tan bon punt li arriba alguna cosa torna a sonar en aquell mateix instant. No s'adorm amb la seva finestra oberta, ni un instrument amb el transport en marxa, ni un plugin amb ARA o d'Overbridge, ni en exportar. Mentre dorm no treu res, tampoc el soroll de fons molt baix que afegeixen algunes emulacions. Un que sona per si sol no s'adorm, perquè el que treu se sent; si es queda callat més de quatre segons sense que li arribi res, torna amb el següent que li arribi o en engegar el transport.</p>
   <h3>Ranures: els seus comandaments a DAWning</h3>
   <p>El panell té setze <b>ranures</b>. Prem <b>APRENDRE</b> (obre la seva finestra si no ho està) i mou un comandament a la finestra del plugin: aquell paràmetre passa a la primera ranura lliure, amb el seu nom, i apareix a <b>PARÀMETRES</b> com un comandament més de DAWning. D'allà s'automatitza, es mapeja a un controlador, el mou una macro o un modulador, i MCP el veu. Si el mous a la finestra del plugin, el comandament de DAWning el segueix. Cada ranura posada surt a la fila d'APRENDRE amb la seva <b>✕</b>, que la treu (amb el seu carril). Treure i aprendre es desfan amb ⌘Z.</p>
   <h3>Cadena lateral</h3>
   <p>Si el plugin té entrada lateral —la d'un compressor, una porta o un supressor d'esses—, el seu panell mostra <b>CADENA LATERAL</b>: s'hi tria la pista que el dispara, com a Compress. Li arriba el que surt d'aquella pista, alineat per la PDC amb el que comprimeix; amb <b>CAP</b>, la seva entrada lateral queda apagada. Dins del plugin, la cadena lateral externa es tria a la seva finestra, com en qualsevol altre programa.</p>
   <h3>ARA: els clips de la pista dins del plugin</h3>
   <p>Un editor d'àudio amb <b>ARA</b> —un corrector de to com <b>Melodyne</b> o <b>PitchNet</b>— no treballa només amb el que li arriba per la cadena: llegeix els <b>clips de l'arranjament de la seva pista</b>, els analitza i els fa sonar al seu lloc amb el que hagis canviat a la seva finestra. Es posa com qualsevol plugin, en VST3 o AU, en una <b>pista d'àudio</b>. En carregar-lo, DAWning li pregunta si té ARA i, si en té, el panell mostra <b>ARA · SÍ</b>; amb <b>ARA · NO</b> és un efecte normal, que processa el que li arriba.</p>
   <p>A sota, quants clips de la pista té (<b>ARA: 3 clips de la pista</b>) i, mentre els analitza, quant porta. Segueix l'arranjament: si mous, retalles o estires un clip, canvies el tempo o toques amb el bucle, el plugin ho sap; els clips silenciats i els del Llançador no li arriben. El que canvies a la seva finestra es desa amb el projecte, torna en obrir-lo i sona igual en exportar. Si el plugin no té llicència, <b>LLICÈNCIA…</b> obre el seu registre.</p>
   <p>Cada àudio ha de ser al disc: el que només és a la memòria s'escriu a la carpeta de DAWning, i sense ella el panell ho avisa. Hi ha editors que només donen el seu ARA a uns programes concrets i a DAWning mostren un avís a la seva finestra: s'usen amb <b>ARA · NO</b>.</p>
   <p>Per corregir l'afinació sense gastar res, <b>PitchNet</b>, de Session Loops, és gratis i de codi obert, per a Mac, Windows i Linux, a <a href="https://sessionloops.com/pitchnet" target="_blank" rel="noopener">sessionloops.com/pitchnet</a>: troba les notes d'una veu —i les d'un acord— i deixa afinar-les, moure-les en el temps i canviar-ne el nivell a la seva finestra.</p>
   <h3>El seu color i l'agent</h3>
   <p>Els plugins van en <b style="color:var(--fam-plug)">blau elèctric</b> —al navegador, a la cadena i al seu panell—, per no confondre'ls amb els efectes i els sintetitzadors de DAWning. Pel <b>MCP</b>, <code>plugins</code> llista els del Mac; <code>insertar</code> i <code>poner_instrumento</code> en posen un pel seu nom (<code>plugin</code>), i l'ordre <code>plugin</code> diu com està, llista els seus paràmetres, en posa un en una ranura o obre la seva finestra.</p>
   <div class="gnota">El que no és en una ranura es toca a la seva finestra i viatja amb el seu estat.</div>`,
    notas: {} };
  const sec = GUIA.find(x => (x.arts || []).some(a => a.id === 'fx-extinsert'));
  if (sec && !sec.arts.some(a => a.id === 'fx-plugin')) sec.arts.splice(sec.arts.findIndex(a => a.id === 'fx-extinsert') + 1, 0, es);
  GUIA_EN['fx-plugin'] = en;
  GUIA_CA['fx-plugin'] = ca;
  const t = {
    'Plugin': ['Plugin', 'Plugin'],
    'Plugins': ['Plugins', 'Plugins'],
    'Un efecto VST3, AU o CLAP instalado (DAWning para Mac)': ['An installed VST3, AU or CLAP effect (DAWning for Mac)', 'Un efecte VST3, AU o CLAP instal·lat (DAWning per a Mac)'],
    'Buscar plugins (VST3, AU y CLAP)…': ['Scan for plugins (VST3, AU and CLAP)…', 'Cercar plugins (VST3, AU i CLAP)…'],
    'Volver a buscar plugins': ['Scan for plugins again', 'Tornar a cercar plugins'],
    'Buscando plugins…': ['Scanning plugins…', 'Cercant plugins…'],
    'Lee los plugins de /Library/Audio/Plug-Ins y de tu carpeta de plugins; los que no han cambiado no se vuelven a abrir': ['Reads the plugins in /Library/Audio/Plug-Ins and in your plugin folder; the ones that did not change are not opened again', 'Llegeix els plugins de /Library/Audio/Plug-Ins i de la teva carpeta de plugins; els que no han canviat no es tornen a obrir'],
    '{n} plugin(s) no se han podido leer': ['{n} plugin(s) could not be read', '{n} plugin(s) no s\'han pogut llegir'],
    '{n} plugins de efecto': ['{n} effect plugins', '{n} plugins d\'efecte'],
    '{n} no se han podido leer': ['{n} could not be read', '{n} no s\'han pogut llegir'],
    'No se han podido buscar los plugins': ['The plugins could not be scanned', 'No s\'han pogut cercar els plugins'],
    '{x} no abre su ventana': ['{x} does not open its window', '{x} no obre la seva finestra'],
    'No se ha podido cargar {x}': ['{x} could not be loaded', 'No s\'ha pogut carregar {x}'],
    '{x} se ha cerrado': ['{x} has closed', '{x} s\'ha tancat'],
    'El plugin no está cargado en el motor nativo': ['The plugin is not loaded in the native engine', 'El plugin no està carregat al motor natiu'],
    'ABRIR': ['OPEN', 'OBRIR'], 'CERRAR': ['CLOSE', 'TANCAR'], 'VOLVER A CARGAR': ['RELOAD', 'TORNAR A CARREGAR'],
    'Abre la ventana del plugin; ciérrala aquí o con su botón': ['Opens the plugin window; close it here or with its button', 'Obre la finestra del plugin; tanca-la aquí o amb el seu botó'],
    'Lo abre otra vez, con lo último que se guardó de él': ['Opens it again, with the last thing saved from it', 'L\'obre una altra vegada, amb l\'últim que se\'n va desar'],
    'Necesita DAWning para Mac: aquí deja pasar el sonido.': ['Needs DAWning for Mac: here it lets the sound through.', 'Necessita DAWning per a Mac: aquí deixa passar el so.'],
    'Necesita el motor nativo (Audio ▸ Ajustes de audio… ▸ Motor de audio): con Chrome deja pasar el sonido.': ['Needs the native engine (Audio ▸ Audio settings… ▸ Audio engine): with Chrome it lets the sound through.', 'Necessita el motor natiu (Àudio ▸ Ajustaments d\'àudio… ▸ Motor d\'àudio): amb Chrome deixa passar el so.'],
    'No se ha podido cargar': ['Could not be loaded', 'No s\'ha pogut carregar'],
    'Se ha cerrado. VOLVER A CARGAR lo abre otra vez con lo último que se guardó de él.': ['It has closed. RELOAD opens it again with the last thing saved from it.', 'S\'ha tancat. TORNAR A CARREGAR l\'obre una altra vegada amb l\'últim que se\'n va desar.'],
    'Cargando…': ['Loading…', 'Carregant…'],
    'Ejecutar como': ['Run as', 'Executar com'], 'Con los de su marca': ['With its maker\'s plugins', 'Amb els de la seva marca'],
    'En un proceso propio': ['In a dedicated process', 'En un procés propi'], 'en un proceso propio': ['in a dedicated process', 'en un procés propi'],
    'Como en Ajustes de audio': ['As in Audio settings', 'Com a Ajustaments d\'àudio'],
    'Con ARA va siempre en un proceso propio': ['With ARA it always runs in a dedicated process', 'Amb ARA va sempre en un procés propi'],
    'Overbridge va siempre en un proceso propio': ['Overbridge always runs in a dedicated process', 'Overbridge va sempre en un procés propi'],
    'Si vuelve a pasar, en su menú contextual, Ejecutar como ▸ En un proceso propio lo carga aparte.': ['If it happens again, Run as ▸ In a dedicated process, in its context menu, loads it apart.', 'Si torna a passar, al seu menú contextual, Executar com ▸ En un procés propi el carrega a part.'],
    'Plugins nuevos': ['New plugins', 'Plugins nous'],
    'Cómo se ejecuta un plugin al ponerlo. Cada uno se cambia después en su menú contextual ▸ Ejecutar como': ['How a plugin runs when you insert it. Each one can be changed later in its context menu ▸ Run as', 'Com s\'executa un plugin en posar-lo. Cadascun es canvia després al seu menú contextual ▸ Executar com'],
    'Los plugins sólo suenan con el motor nativo: aquí dejan pasar el sonido': ['Plugins only sound with the native engine: here they let the sound through', 'Els plugins només sonen amb el motor natiu: aquí deixen passar el so']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* ARA 2, fase A2: las traducciones de ARA (ver ARA) */
(() => {
  const t = {
    'ARA · SÍ': ['ARA · ON', 'ARA · SÍ'],
    'ARA · NO': ['ARA · OFF', 'ARA · NO'],
    'LICENCIA…': ['LICENCE…', 'LLICÈNCIA…'],
    'Con ARA, el plugin lee los clips de la pista y suena en su sitio; sin ARA, es un efecto normal': ['With ARA, the plugin reads the clips of the track and plays them in place; without ARA, it is a normal effect', 'Amb ARA, el plugin llegeix els clips de la pista i sona al seu lloc; sense ARA, és un efecte normal'],
    'ARA del plugin': ['Plugin ARA', 'ARA del plugin'],
    'Abre el registro del plugin, para darle su licencia': ['Opens the plugin registration, to give it its licence', 'Obre el registre del plugin, per donar-li la seva llicència'],
    'ARA: {n} clips de la pista': ['ARA: {n} clips of the track', 'ARA: {n} clips de la pista'],
    'analizando': ['analysing', 'analitzant'],
    'sin licencia': ['no licence', 'sense llicència'],
    '{n} audios sin archivo en el disco: hace falta la carpeta de DAWning': ['{n} audio files not on disk: the DAWning folder is needed', '{n} àudios sense fitxer al disc: cal la carpeta de DAWning'],
    'ARA avisa': ['ARA warning', 'ARA avisa'],
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* AutoMid · VOZ (9-dic-2026): las traducciones (ver AUTOMID) */
(() => {
  const t = {
    'Estabilidad': ['Stability', 'Estabilitat'],
    'Curvas': ['Curves', 'Corbes'],
    'SIN CURVAS': ['NO CURVES', 'SENSE CORBES'],
    'CON CURVAS': ['WITH CURVES', 'AMB CORBES'],
    'Destino de la voz': ['Voice destination', 'Destinació de la veu'],
    'Escuchando la voz…': ['Listening to the voice…', 'Escoltant la veu…']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5b: plugins de instrumento (guía y traducciones) */
(() => {
  const es = { id: 'inst-plugininst', t: 'Plugin (instrumento)', reg: 'inst', clave: 'plugininst',
    busca: 'plugin plugins vst vst3 au audio unit clap instrumento sintetizador externo tercero midi notas ventana estado softube model native instruments absynth fm8 reaktor arturia',
    h: `<p><b>Plugin</b> pone de instrumento de una pista MIDI un instrumento <b>VST3</b>, <b>AU</b> o <b>CLAP</b> de los que tengas instalados. Es de <b>DAWning para Mac</b> y suena con el <b>motor nativo</b> (Audio ▸ Ajustes de audio… ▸ Motor de audio); con Chrome, o en la versión de navegador, calla.</p>
   <h3>Ponerlo</h3>
   <p>En el navegador, la sección <b>Plugins</b>: los instrumentos salen en <b>Instrumentos</b>, dentro de su formato, por fabricante, con el icono de los instrumentos. Se arrastra a una pista MIDI (o doble clic, con la pista elegida) y ocupa el sitio del instrumento que tuviera.</p>
   <h3>Lo que le llega</h3>
   <p>Las notas de los clips, del Lanzador y del teclado, con su velocidad y en su instante exacto dentro de cada bloque. La rueda de tono llega como inflexión; la de modulación como CC 1, la expresión como CC 11, el pedal de sostenido como CC 64 y la presión como presión de canal (la de cada nota, de un controlador MPE o de un clip, plegada: la mayor de las que suenan; con <b>MPE</b>, la de cada nota, en su canal). Los continuos del clip de volumen, paneo y corte, como CC 7, 10 y 74. Un VST3 recibe cada control en el parámetro que él mismo dice para ese CC; si no dice ninguno, ese control no le llega. Parar suelta todo lo que suena.</p>
   <h3>El panel</h3>
   <p>El mismo que el del efecto: <b>ABRIR</b> abre su ventana, debajo se ve cómo está y, si se ha cerrado solo, <b>VOLVER A CARGAR</b>. Lo que tocas en su ventana se guarda con el proyecto, se deshace con ⌘Z (un gesto cada vez) y vuelve tal cual al exportar. Corre en su propio proceso: si se cae, sólo calla él.</p>
   <p>Sus <b>ranuras</b> son las del efecto: <b>APRENDER</b> y un mando en su ventana lo convierten en un mando de DAWning, que se automatiza y se mapea (ver <b>Plugin</b>, en los efectos).</p>
   <h3>MPE</h3>
   <p>Con <b>MPE · SÍ</b>, para un instrumento que lo entienda, cada nota va por su propio canal —del 2 al 16, la zona baja— con su inflexión, su presión y su deslizamiento (como CC 74): los de un controlador MPE como el Push 3 y los que se dibujan en el editor MIDI. Al cargarlo se le dice la zona, y el <b>Rango MPE</b> es cuánto mueve la inflexión de una nota (48 semitonos de fábrica, lo mismo que dibuja el editor). La rueda de tono, los CC del clip y el pedal van por el canal 1, el de la zona.</p>
   <p>A un VST3 con <b>expresiones de nota</b> el MPE le llega por ellas, nota a nota: adónde van la inflexión, el deslizamiento y la presión lo dice el propio plugin (de no decirlo, la inflexión a su afinación y el deslizamiento a su brillo), y la presión que no tiene adónde ir le llega como presión polifónica de esa nota. Un CLAP que quiere sus notas como eventos de CLAP las recibe, además, como expresiones de nota. Su panel dice, junto a la latencia, por dónde le llega: <b>MPE por expresiones de nota</b> o <b>por canales</b>.</p>
   <div class="gnota">La latencia que declara entra en la PDC, como la de un efecto: lo demás espera lo que él tarda. Va en <b style="color:var(--fam-plug)">azul eléctrico</b>, como todos los plugins.</div>`,
    notas: {} };
  const en = { t: 'Plugin (instrument)', busca: 'plugin plugins vst vst3 au audio unit clap instrument synthesizer third party midi notes window state softube model native instruments absynth fm8 reaktor arturia',
    h: `<p><b>Plugin</b> makes a <b>VST3</b>, <b>AU</b> or <b>CLAP</b> instrument you have installed the instrument of a MIDI track. It belongs to <b>DAWning for Mac</b> and sounds with the <b>native engine</b> (Audio ▸ Audio settings… ▸ Audio engine); with Chrome, or in the browser version, it is silent.</p>
   <h3>Inserting it</h3>
   <p>In the browser, the <b>Plugins</b> section: instruments show under <b>Instruments</b>, inside their format, by vendor, with the instrument icon. Drag one onto a MIDI track (or double-click it with the track selected) and it takes the place of the instrument the track had.</p>
   <h3>What it receives</h3>
   <p>The notes from clips, from the Launcher and from the keyboard, with their velocity and at their exact moment inside each block. The pitch wheel arrives as pitch bend; the modulation wheel as CC 1, expression as CC 11, the sustain pedal as CC 64 and pressure as channel pressure (each note's, from an MPE controller or a clip, folded: the highest of the ones sounding; with <b>MPE</b>, each note's, on its own channel). The clip's volume, pan and cutoff lanes, as CC 7, 10 and 74. A VST3 receives each control on the parameter it names for that CC; if it names none, that control does not reach it. Stopping releases everything that sounds.</p>
   <h3>The panel</h3>
   <p>The same as the effect's: <b>OPEN</b> opens its window, below you see how it is doing and, if it closed by itself, <b>RELOAD</b>. What you change in its window is saved with the project, undone with ⌘Z (one gesture at a time) and comes back as it was when you export. It runs in its own process: if it crashes, only it goes silent.</p>
   <p>Its <b>slots</b> are the effect's: <b>LEARN</b> and a control moved in its window make it a DAWning control, which can be automated and mapped (see <b>Plugin</b>, in the effects).</p>
   <h3>MPE</h3>
   <p>With <b>MPE · YES</b>, for an instrument that understands it, each note goes on its own channel —2 to 16, the lower zone— with its pitch bend, its pressure and its slide (as CC 74): an MPE controller's, like Push 3, and the ones drawn in the MIDI editor. When it loads it is told the zone, and the <b>MPE range</b> is how far a note's pitch bend moves (48 semitones by default, the same the editor draws). The pitch wheel, the clip's CCs and the pedal go on channel 1, the zone's.</p>
   <p>A VST3 with <b>note expressions</b> receives MPE through them, note by note: the plugin itself says where pitch bend, slide and pressure go (if it does not, pitch bend to its tuning and slide to its brightness), and pressure with nowhere to go reaches it as that note's polyphonic pressure. A CLAP that wants its notes as CLAP events also receives them as note expressions. Its panel says, next to the latency, how it gets it: <b>MPE by note expressions</b> or <b>by channels</b>.</p>
   <div class="gnota">The latency it reports goes into the PDC, like an effect's: everything else waits for it. It is <b style="color:var(--fam-plug)">electric blue</b>, like every plugin.</div>`,
    notas: {} };
  const ca = { t: 'Plugin (instrument)', reg: 'inst', clave: 'plugininst', busca: 'plugin plugins vst vst3 au audio unit clap instrument sintetitzador extern midi notes finestra estat softube model native instruments absynth fm8 reaktor arturia',
    h: `<p><b>Plugin</b> posa d'instrument d'una pista MIDI un instrument <b>VST3</b>, <b>AU</b> o <b>CLAP</b> dels que tinguis instal·lats. És de <b>DAWning per a Mac</b> i sona amb el <b>motor natiu</b> (Àudio ▸ Ajustaments d'àudio… ▸ Motor d'àudio); amb Chrome, o a la versió de navegador, calla.</p>
   <h3>Posar-lo</h3>
   <p>Al navegador, la secció <b>Plugins</b>: els instruments surten a <b>Instruments</b>, dins del seu format, per fabricant, amb la icona dels instruments. S'arrossega a una pista MIDI (o doble clic, amb la pista triada) i ocupa el lloc de l'instrument que tingués.</p>
   <h3>El que li arriba</h3>
   <p>Les notes dels clips, del Llançador i del teclat, amb la seva velocitat i al seu instant exacte dins de cada bloc. La roda de to arriba com a inflexió; la de modulació com a CC 1, l'expressió com a CC 11, el pedal de sosteniment com a CC 64 i la pressió com a pressió de canal (la de cada nota, d'un controlador MPE o d'un clip, plegada: la més gran de les que sonen; amb <b>MPE</b>, la de cada nota, al seu canal). Els continus del clip de volum, panorama i tall, com a CC 7, 10 i 74. Un VST3 rep cada control al paràmetre que ell mateix diu per a aquell CC; si no en diu cap, aquell control no li arriba. Aturar deixa anar tot el que sona.</p>
   <h3>El panell</h3>
   <p>El mateix que el de l'efecte: <b>OBRIR</b> obre la seva finestra, a sota es veu com està i, si s'ha tancat sol, <b>TORNAR A CARREGAR</b>. El que toques a la seva finestra es desa amb el projecte, es desfà amb ⌘Z (un gest cada vegada) i torna tal qual en exportar. Corre en el seu propi procés: si cau, només calla ell.</p>
   <p>Les seves <b>ranures</b> són les de l'efecte: <b>APRENDRE</b> i un comandament mogut a la seva finestra el converteixen en un comandament de DAWning, que s'automatitza i es mapeja (vegeu <b>Plugin</b>, als efectes).</p>
   <h3>MPE</h3>
   <p>Amb <b>MPE · SÍ</b>, per a un instrument que l'entengui, cada nota va pel seu propi canal —del 2 al 16, la zona baixa— amb la seva inflexió, la seva pressió i el seu lliscament (com a CC 74): els d'un controlador MPE com el Push 3 i els que es dibuixen a l'editor MIDI. En carregar-lo se li diu la zona, i el <b>Rang MPE</b> és quant mou la inflexió d'una nota (48 semitons de fàbrica, el mateix que dibuixa l'editor). La roda de to, els CC del clip i el pedal van pel canal 1, el de la zona.</p>
   <p>A un VST3 amb <b>expressions de nota</b> el MPE li arriba per elles, nota a nota: on van la inflexió, el lliscament i la pressió ho diu el mateix plugin (si no ho diu, la inflexió a la seva afinació i el lliscament a la seva brillantor), i la pressió que no té on anar li arriba com a pressió polifònica d'aquella nota. Un CLAP que vol les notes com a esdeveniments de CLAP les rep, a més, com a expressions de nota. El seu panell diu, al costat de la latència, per on li arriba: <b>MPE per expressions de nota</b> o <b>per canals</b>.</p>
   <div class="gnota">La latència que declara entra a la PDC, com la d'un efecte: la resta espera el que ell triga. Va en <b style="color:var(--fam-plug)">blau elèctric</b>, com tots els plugins.</div>`,
    notas: {} };
  const sec = GUIA.find(x => (x.arts || []).some(a => a.id === 'inst-romplakt'));
  if (sec && !sec.arts.some(a => a.id === 'inst-plugininst')) sec.arts.splice(sec.arts.findIndex(a => a.id === 'inst-romplakt') + 1, 0, es);
  GUIA_EN['inst-plugininst'] = en;
  GUIA_CA['inst-plugininst'] = ca;
  const t = {
    'Plugin (instrumento)': ['Plugin (instrument)', 'Plugin (instrument)'],
    'instrumento': ['instrument', 'instrument'],
    '{n} de instrumento': ['{n} instrument', '{n} d\'instrument'],
    'Un instrumento VST3, AU o CLAP instalado (DAWning para Mac)': ['An installed VST3, AU or CLAP instrument (DAWning for Mac)', 'Un instrument VST3, AU o CLAP instal·lat (DAWning per a Mac)'],
    'Necesita DAWning para Mac: aquí no suena.': ['Needs DAWning for Mac: here it is silent.', 'Necessita DAWning per a Mac: aquí no sona.'],
    'Necesita el motor nativo (Audio ▸ Ajustes de audio… ▸ Motor de audio): con Chrome no suena.': ['Needs the native engine (Audio ▸ Audio settings… ▸ Audio engine): with Chrome it is silent.', 'Necessita el motor natiu (Àudio ▸ Ajustaments d\'àudio… ▸ Motor d\'àudio): amb Chrome no sona.']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5b: las ranuras de los plugins (traducciones) */
(() => {
  const t = {
    'PARÁMETROS': ['PARAMETERS', 'PARÀMETRES'],
    'APRENDER': ['LEARN', 'APRENDRE'], 'APRENDIENDO…': ['LEARNING…', 'APRENENT…'],
    'Mueve un mando en la ventana del plugin': ['Move a control in the plugin window', 'Mou un comandament a la finestra del plugin'],
    'Mueve después un mando en la ventana del plugin: pasa a la primera ranura libre, como un mando de DAWning': ['Then move a control in the plugin window: it goes into the first free slot, as a DAWning control', 'Després mou un comandament a la finestra del plugin: passa a la primera ranura lliure, com un comandament de DAWning'],
    'Las dieciséis ranuras están llenas: quita una': ['All sixteen slots are in use: remove one', 'Les setze ranures són plenes: treu-ne una'],
    'Quitar la ranura {n}': ['Remove slot {n}', 'Treure la ranura {n}'],
    'Ranura {n}: {x}': ['Slot {n}: {x}', 'Ranura {n}: {x}'],
    '{x} ya está en la ranura {n}': ['{x} is already in slot {n}', '{x} ja és a la ranura {n}']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
  for (let i = 1; i <= 16; i++) { const k = 'Ranura ' + i; if (!(k in EN)) EN[k] = 'Slot ' + i; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = 'Ranura ' + i; }
  /* Las notas de los dieciséis mandos, en los dos artículos y en los tres idiomas. */
  const nota = {
    es: i => `Ranura ${i}: el parámetro del plugin que le has enseñado con APRENDER, de 0 a 100 % de su recorrido. Sólo sale con un parámetro puesto, y entonces lleva su nombre.`,
    en: i => `Slot ${i}: the plugin parameter you taught it with LEARN, from 0 to 100 % of its range. It only shows with a parameter in it, and then it carries its name.`,
    ca: i => `Ranura ${i}: el paràmetre del plugin que li has ensenyat amb APRENDRE, de 0 a 100 % del seu recorregut. Només surt amb un paràmetre posat, i aleshores porta el seu nom.`
  };
  const arts = GUIA.flatMap(x => x.arts || []);
  ['fx-plugin', 'inst-plugininst'].forEach(id => {
    const fuentes = { es: arts.find(a => a.id === id), en: GUIA_EN[id], ca: GUIA_CA[id] };
    for (const l in fuentes) { const a = fuentes[l]; if (!a) continue; a.notas = a.notas || {}; for (let i = 1; i <= 16; i++) if (!a.notas['ra' + i]) a.notas['ra' + i] = nota[l](i); }
  });
})();
/* CONSOLE 1, EL PLUGIN, UNIDO AL MEZCLADOR (4-dic-2026): en la guía, en el
   artículo Plugin y en el de la Console 1 Fader, en los tres idiomas. */
(() => {
  const arts = GUIA.flatMap(x => x.arts || []);
  const tres = (id, es, en, ca, busca) => {
    [[arts.find(a => a.id === id), es], [GUIA_EN[id], en], [GUIA_CA[id], ca]].forEach(([a, h]) => {
      if (!a || typeof a.h !== 'string' || a.h.includes(h.slice(0, 40))) return;
      a.h += h;
      if (busca && typeof a.busca === 'string') a.busca += ' ' + busca;
    });
  };
  tres('fx-plugin',
    `<h3>Console 1, unido al mezclador</h3>
   <p>El <b>Console 1</b> de Softube (VST3 o AU) se une al canal donde está —pista, retorno o máster—: su <b>volumen</b>, su <b>paneo</b>, su <b>mute</b> y su <b>solo</b> son los del canal, en los dos sentidos. Lo que mueves en la Console 1 Fader, en el On-Screen Display o en su ventana mueve el fader de DAWning —se ve, se deshace, arrastra su grupo de mezcla y se graba con la automatización armada—, y lo que mueves en DAWning —el ratón, un carril, un grupo o un agente— mueve el plugin y el motor de la Fader. Su panel dice si está unido.</p>
   <ul>
     <li>El nivel lo pone el plugin: la ganancia y el paneo propios del canal se quedan en 0 dB y al centro. Lo que va detrás del Console 1 en la cadena, y los envíos <b>PRE</b>, notan su volumen; lo de antes, no.</li>
     <li>El fader de DAWning llega a +6 dB y el del plugin a +18: por encima de +6 suena lo que dice la Fader mientras la mueves, y al soltarla vuelve a +6. Abajo del todo, el −∞ del plugin es el fondo del fader.</li>
     <li>Se une el primer Console 1 encendido de la cadena; dentro de una <b>Cadena</b>, no. Apagado, el nivel vuelve a DAWning.</li>
     <li>El solo de Softube calla a los demás Console 1, también al de un retorno: para que un retorno siga sonando, enciende su <b>Solo Safe</b> en la ventana del plugin.</li>
     <li>Lo que tocas en él desde fuera de su ventana —la Fader, el On-Screen Display— también se guarda con el proyecto.</li>
   </ul>
   <p>Mientras haya un Console 1 en el proyecto o el On-Screen Display de Softube esté abierto, el soporte de DAWning para la Console 1 Fader queda <b>en pausa</b>: la maneja Softube (ver <b>Console 1 Fader</b>).</p>`,
    `<h3>Console 1, linked to the mixer</h3>
   <p>Softube’s <b>Console 1</b> (VST3 or AU) links to the channel it sits on —track, return or master—: its <b>volume</b>, <b>pan</b>, <b>mute</b> and <b>solo</b> are the channel’s, both ways. What you move on the Console 1 Fader, in the On-Screen Display or in its window moves DAWning’s fader —you see it, it can be undone, it drags its mix group along and it is recorded with automation armed—, and what you move in DAWning —the mouse, a lane, a group or an agent— moves the plugin and the Fader’s motor. Its panel says whether it is linked.</p>
   <ul>
     <li>The plugin sets the level: the channel’s own gain and pan stay at 0 dB and centre. What comes after Console 1 in the chain, and <b>PRE</b> sends, hear its volume; what comes before does not.</li>
     <li>DAWning’s fader goes up to +6 dB and the plugin’s to +18: above +6 you hear what the Fader says while you move it, and when you let go it returns to +6. At the very bottom, the plugin’s −∞ is the bottom of the fader.</li>
     <li>The first Console 1 switched on in the chain is the one linked; inside a <b>Chain</b>, none is. Switched off, the level goes back to DAWning.</li>
     <li>Softube’s solo silences the other Console 1s, a return’s too: to keep a return sounding, switch on its <b>Solo Safe</b> in the plugin’s window.</li>
     <li>What you change on it from outside its window —the Fader, the On-Screen Display— is also saved with the project.</li>
   </ul>
   <p>While there is a Console 1 in the project or Softube’s On-Screen Display is open, DAWning’s support for the Console 1 Fader is <b>paused</b>: Softube runs it (see <b>Console 1 Fader</b>).</p>`,
    `<h3>Console 1, unit al mesclador</h3>
   <p>El <b>Console 1</b> de Softube (VST3 o AU) s’uneix al canal on és —pista, retorn o màster—: el seu <b>volum</b>, la seva <b>panoràmica</b>, el seu <b>mute</b> i el seu <b>solo</b> són els del canal, en els dos sentits. El que mous a la Console 1 Fader, a l’On-Screen Display o a la seva finestra mou el fader de DAWning —es veu, es desfà, arrossega el seu grup de mescla i es grava amb l’automatització armada—, i el que mous a DAWning —el ratolí, un carril, un grup o un agent— mou el plugin i el motor de la Fader. El seu panell diu si està unit.</p>
   <ul>
     <li>El nivell el posa el plugin: el guany i la panoràmica propis del canal es queden a 0 dB i al centre. El que va darrere del Console 1 a la cadena, i els enviaments <b>PRE</b>, noten el seu volum; el d’abans, no.</li>
     <li>El fader de DAWning arriba a +6 dB i el del plugin a +18: per sobre de +6 sona el que diu la Fader mentre la mous, i en deixar-la torna a +6. A baix de tot, el −∞ del plugin és el fons del fader.</li>
     <li>S’uneix el primer Console 1 encès de la cadena; dins d’una <b>Cadena</b>, no. Apagat, el nivell torna a DAWning.</li>
     <li>El solo de Softube fa callar els altres Console 1, també el d’un retorn: perquè un retorn continuï sonant, encén el seu <b>Solo Safe</b> a la finestra del plugin.</li>
     <li>El que hi toques des de fora de la seva finestra —la Fader, l’On-Screen Display— també es desa amb el projecte.</li>
   </ul>
   <p>Mentre hi hagi un Console 1 al projecte o l’On-Screen Display de Softube estigui obert, el suport de DAWning per a la Console 1 Fader queda <b>en pausa</b>: la porta Softube (vegeu <b>Console 1 Fader</b>).</p>`,
    'console 1 softube fader volumen paneo mute solo unido mezclador');
  tres('console1-fader',
    `<h3>Con el plugin Console 1</h3>
   <p>Si el <b>On-Screen Display</b> de Softube está abierto, o el proyecto lleva el plugin <b>Console 1</b>, la Fader la maneja Softube y no DAWning: DAWning se aparta —no mueve motores, luces ni medidores, y no hace caso a lo que llega de ella— y en <b>MIDI ▸ Superficies de Control ▸ Console 1 Fader</b> pone <b>En pausa: la lleva el On-Screen Display de Softube</b> o <b>En pausa: manda el plugin Console 1</b>. Con el On-Screen Display cerrado y sin ningún Console 1, DAWning la vuelve a tomar.</p>
   <p>Los faders de la Fader son siempre los del mezclador de DAWning, todas las pistas, los retornos y el máster, tengan o no un Console 1; donde hay uno, sus mandos —Shape, el ecualizador, el compresor…— son los de ese plugin. Elegir una pista desde Console 1 la elige en DAWning, también una sin el plugin; en ésa, los mandos de Shape, del ecualizador y del compresor no hacen nada, porque viven dentro del plugin.</p>
   <p>Todo eso, con <b>Usar la Console 1 Fader</b> encendido, y con los retornos y el máster sólo si está <b>Incluir retornos y máster</b>. Apagado, DAWning no le da a la Fader nada suyo: al On-Screen Display sólo le pasa los canales que llevan un Console 1 —con su nombre, su color y su número—, y la Fader no lleva más que ésos.</p>
   <p>Lo que mueves en ella llega igual a la mezcla de DAWning: el volumen, el paneo, el MUTE y el SOLO del Console 1 de cada canal están unidos a los del canal (ver <b>Plugin</b>). Con el On-Screen Display abierto, las tiras son las pistas de DAWning, en su orden y con su nombre y su color (ver <b>Plugin</b>).</p>`,
    `<h3>With the Console 1 plug-in</h3>
   <p>If Softube’s <b>On-Screen Display</b> is open, or the project has the <b>Console 1</b> plug-in, Softube runs the Fader, not DAWning: DAWning steps aside —it moves no motors, lights or meters, and ignores what comes from it— and <b>MIDI ▸ Control Surfaces ▸ Console 1 Fader</b> reads <b>Paused: Softube’s On-Screen Display runs it</b> or <b>Paused: the Console 1 plug-in is in charge</b>. With the On-Screen Display closed and no Console 1, DAWning takes it back.</p>
   <p>The Fader’s faders are always DAWning’s mixer —every track, the returns and the master, with or without a Console 1—; where there is one, its controls —Shape, the equaliser, the compressor…— are that plug-in’s. Selecting a track from Console 1 selects it in DAWning, one without the plug-in too; on that one, the Shape, equaliser and compressor controls do nothing, since they live inside the plug-in.</p>
   <p>All of that with <b>Use the Console 1 Fader</b> on, and with the returns and the master only if <b>Include returns and master</b> is on. With it off, DAWning gives the Fader nothing of its own: it passes the On-Screen Display only the channels that carry a Console 1 —with their name, colour and number—, and the Fader runs only those.</p>
   <p>What you move on it still reaches DAWning’s mix: the volume, pan, MUTE and SOLO of each channel’s Console 1 are linked to the channel’s (see <b>Plugin</b>). With the On-Screen Display open, the strips are DAWning’s tracks, in their order and with their names and colours (see <b>Plugin</b>).</p>`,
    `<h3>Amb el plugin Console 1</h3>
   <p>Si l’<b>On-Screen Display</b> de Softube és obert, o el projecte porta el plugin <b>Console 1</b>, la Fader la porta Softube i no DAWning: DAWning s’aparta —no mou motors, llums ni mesuradors, i no fa cas del que n’arriba— i a <b>MIDI ▸ Superfícies de Control ▸ Console 1 Fader</b> posa <b>En pausa: la porta l’On-Screen Display de Softube</b> o <b>En pausa: mana el plugin Console 1</b>. Amb l’On-Screen Display tancat i sense cap Console 1, DAWning la torna a agafar.</p>
   <p>Els faders de la Fader són sempre els del mesclador de DAWning, totes les pistes, els retorns i el màster, tinguin o no un Console 1; on n’hi ha un, els seus controls —Shape, l’equalitzador, el compressor…— són els d’aquest plugin. Escollir una pista des de Console 1 la tria a DAWning, també una sense el plugin; en aquesta, els controls de Shape, de l’equalitzador i del compressor no fan res, perquè viuen dins del plugin.</p>
   <p>Tot això, amb <b>Fer servir la Console 1 Fader</b> encès, i amb els retorns i el màster només si hi ha <b>Incloure retorns i màster</b>. Apagat, DAWning no dona a la Fader res seu: a l’On-Screen Display només li passa els canals que porten un Console 1 —amb el seu nom, el seu color i el seu número—, i la Fader no porta més que aquests.</p>
   <p>El que hi mous arriba igual a la mescla de DAWning: el volum, la panoràmica, el MUTE i el SOLO del Console 1 de cada canal estan units als del canal (vegeu <b>Plugin</b>). Amb l’On-Screen Display obert, les tires són les pistes de DAWning, en el seu ordre i amb el seu nom i el seu color (vegeu <b>Plugin</b>).</p>`,
    'plugin console 1 pausa on-screen display');
  /* EL ON-SCREEN DISPLAY DE SOFTUBE, CON LAS PISTAS DE DAWNING (4-dic-2026) */
  tres('fx-plugin', `
   <h3>Los nombres, los colores y el orden, en el On-Screen Display</h3>
   <p>Con el <b>On-Screen Display</b> de Softube abierto, haya o no un Console 1 en el proyecto, DAWning le da de Softube todas sus pistas, sus retornos, sus VCA y el máster —el nombre, el color, el número y el orden, cuál está elegida, el volumen, el paneo, el mute, el solo, seis envíos y los medidores—, por <b>Direct DAW Control</b>, el protocolo de Softube. Renombrar, recolorear, reordenar, añadir o quitar pistas se ve en el acto. La Console 1 Fader lleva todas las pistas de DAWning, tengan Console 1 o no, y elegir una en ella la elige en DAWning; lo que mueves desde ahí se deshace y se graba con la automatización armada.</p>
   <ul>
     <li>El On-Screen Display tiene que estar abierto; si lo abres después, DAWning lo encuentra solo.</li>
     <li>Si desde Console 1 pides un plugin de Softube para una pista, DAWning lo pone al final de su cadena.</li>
     <li>Se apaga en <b>MIDI ▸ Superficies de Control ▸ Softube On-Screen Display</b>.</li>
     <li>Un <b>VCA</b> lleva su volumen, su mute y su solo; no tiene paneo ni envíos. Con <b>Los VCA en el primer banco</b> (en el menú de la Console 1 Fader), los VCA van delante de las pistas.</li>
     <li><b>Usar la Console 1 Fader</b> decide si la Fader lleva el mezclador de DAWning. Encendido, lo lleva —por el On-Screen Display si está abierto, y si no, directamente—, con los retornos y el máster si está <b>Incluir retornos y máster</b>. Apagado, el On-Screen Display sólo recibe los canales que llevan un Console 1.</li>
     <li>Al duplicar una pista con un Console 1, la copia lleva su propio Console 1, con los mismos ajustes, y el On-Screen Display la ve con su nombre y su color.</li>
     <li><b>Con DAWning y DUSKing abiertos</b>, el On-Screen Display, la Console 1 Channel y la Console 1 Fader van con la última ventana en la que has trabajado (ver <b>DUSKing ▸ Los efectos</b>).</li>
   </ul>`, `
   <h3>Names, colours and order, in the On-Screen Display</h3>
   <p>With Softube’s <b>On-Screen Display</b> open, whether or not the project has a Console 1, DAWning gives it all its tracks, returns, VCAs and the master —name, colour, number and order, which one is selected, volume, pan, mute, solo, six sends and the meters—, through <b>Direct DAW Control</b>, Softube’s protocol. Renaming, recolouring, reordering, adding or removing tracks shows at once. The Console 1 Fader runs all of DAWning’s tracks, with or without a Console 1, and selecting one on it selects it in DAWning; what you move from there can be undone and is recorded with automation armed.</p>
   <ul>
     <li>The On-Screen Display has to be open; if you open it later, DAWning finds it by itself.</li>
     <li>If you ask Console 1 for a Softube plug-in on a track, DAWning adds it at the end of its chain.</li>
     <li>It is switched off in <b>MIDI ▸ Control Surfaces ▸ Softube On-Screen Display</b>.</li>
     <li>A <b>VCA</b> brings its volume, mute and solo; it has no pan or sends. With <b>VCAs in the first bank</b> (in the Console 1 Fader menu), the VCAs come before the tracks.</li>
     <li><b>Use the Console 1 Fader</b> decides whether the Fader runs DAWning’s mixer. On, it does —through the On-Screen Display if it is open, and directly if not—, with the returns and the master if <b>Include returns and master</b> is on. Off, the On-Screen Display only gets the channels that carry a Console 1.</li>
     <li>When you duplicate a track with a Console 1, the copy gets its own Console 1, with the same settings, and the On-Screen Display shows it with its name and colour.</li>
     <li><b>With DAWning and DUSKing open</b>, the On-Screen Display, the Console 1 Channel and the Console 1 Fader go with the last window you worked in (see <b>DUSKing ▸ Effects</b>).</li>
   </ul>`, `
   <h3>Els noms, els colors i l’ordre, a l’On-Screen Display</h3>
   <p>Amb l’<b>On-Screen Display</b> de Softube obert, hi hagi o no un Console 1 al projecte, DAWning li dona totes les seves pistes, els retorns, els VCA i el màster —el nom, el color, el número i l’ordre, quina és l’escollida, el volum, la panoràmica, el mute, el solo, sis enviaments i els mesuradors—, per <b>Direct DAW Control</b>, el protocol de Softube. Reanomenar, canviar el color, reordenar, afegir o treure pistes es veu a l’acte. La Console 1 Fader porta totes les pistes de DAWning, tinguin Console 1 o no, i escollir-ne una la tria a DAWning; el que hi mous es desfà i es grava amb l’automatització armada.</p>
   <ul>
     <li>L’On-Screen Display ha d’estar obert; si l’obres després, DAWning el troba sol.</li>
     <li>Si des de Console 1 demanes un plugin de Softube per a una pista, DAWning el posa al final de la seva cadena.</li>
     <li>S’apaga a <b>MIDI ▸ Superfícies de Control ▸ Softube On-Screen Display</b>.</li>
     <li>Un <b>VCA</b> porta el seu volum, el seu mute i el seu solo; no té panoràmica ni enviaments. Amb <b>Els VCA al primer banc</b> (al menú de la Console 1 Fader), els VCA van davant de les pistes.</li>
     <li><b>Fer servir la Console 1 Fader</b> decideix si la Fader porta el mesclador de DAWning. Encès, el porta —per l’On-Screen Display si és obert, i si no, directament—, amb els retorns i el màster si hi ha <b>Incloure retorns i màster</b>. Apagat, l’On-Screen Display només rep els canals que porten un Console 1.</li>
     <li>En duplicar una pista amb un Console 1, la còpia porta el seu propi Console 1, amb els mateixos ajustos, i l’On-Screen Display la veu amb el seu nom i el seu color.</li>
     <li><b>Amb DAWning i DUSKing oberts</b>, l’On-Screen Display, la Console 1 Channel i la Console 1 Fader van amb l’última finestra en què has treballat (vegeu <b>DUSKing ▸ Els efectes</b>).</li>
   </ul>`,
    'on-screen display osd softube direct daw control nombres colores orden pistas medidores');
})();
/* EL GRABADOR NATIVO (4-dic-2026): en la guía, en Grabación, en los tres idiomas. */
(() => {
  const arts = GUIA.flatMap(x => x.arts || []);
  [[arts.find(a => a.id === 'grabacion'), `
   <h3>En DAWning para Mac, al disco</h3>
   <p>Con el <b>motor nativo</b> (Audio ▸ Ajustes de audio… ▸ Motor de audio), lo que graba una pista de audio, una Drum Aux o un grupo va directo al disco mientras suena, sin pasar por la memoria: a <b>Música ▸ DAWning ▸ Grabaciones</b>, un WAV de 32 bits en coma flotante por toma, con el nombre de la pista y la hora. El archivo empieza justo donde empieza la toma, con la compensación ya hecha, y el clip lo lee de ahí. Si dura menos de un minuto, se carga en memoria como siempre (ver <b>Clips de audio</b>).</p>
   <ul>
     <li>Al <b>guardar</b> el proyecto, la toma va dentro —a <b>Samples/</b> o al paquete— y su archivo de Grabaciones se borra solo. Al cerrar DAWning con todo guardado, también se borran las tomas que no ha guardado ningún proyecto.</li>
     <li>Con cambios sin guardar, las tomas se quedan en Grabaciones: la copia automática las apunta por su nombre y <b>Recuperar</b> las vuelve a leer de ahí. Si queda alguna que no es de nadie —DAWning se cerró de golpe y se descartó la copia—, al abrir lo avisa, con un botón para abrir la carpeta y otro para llevarlas a la papelera. Son WAV normales: se pueden arrastrar a una pista.</li>
     <li>Grabar en un hueco del <b>Lanzador</b> o en un clip que suena sigue como antes, en memoria.</li>
   </ul>`], [GUIA_EN['grabacion'], `
   <h3>In DAWning for Mac, to disk</h3>
   <p>With the <b>native engine</b> (Audio ▸ Audio settings… ▸ Audio engine), what an audio track, a Drum Aux or a group records goes straight to disk as it plays, without going through memory: to <b>Music ▸ DAWning ▸ Grabaciones</b>, one 32-bit floating-point WAV per take, named after the track and the time. The file starts exactly where the take starts, with the compensation already applied, and the clip reads it from there. If it lasts less than a minute, it is loaded into memory as always (see <b>Audio clips</b>).</p>
   <ul>
     <li>When you <b>save</b> the project, the take goes inside it —to <b>Samples/</b> or into the package— and its file in Grabaciones is deleted by itself. When DAWning closes with everything saved, takes that no project has saved are deleted too.</li>
     <li>With unsaved changes, the takes stay in Grabaciones: the automatic backup notes them by name and <b>Recover</b> reads them from there again. If one is left that belongs to nothing —DAWning closed suddenly and the backup was discarded—, it tells you on opening, with a button to open the folder and another to move them to the Bin. They are ordinary WAV files: you can drag them onto a track.</li>
     <li>Recording into a <b>Launcher</b> slot or into a playing clip works as before, in memory.</li>
   </ul>`], [GUIA_CA['grabacion'], `
   <h3>A DAWning per a Mac, al disc</h3>
   <p>Amb el <b>motor natiu</b> (Àudio ▸ Ajustaments d’àudio… ▸ Motor d’àudio), el que grava una pista d’àudio, una Drum Aux o un grup va directe al disc mentre sona, sense passar per la memòria: a <b>Música ▸ DAWning ▸ Grabaciones</b>, un WAV de 32 bits en coma flotant per presa, amb el nom de la pista i l’hora. El fitxer comença just on comença la presa, amb la compensació ja feta, i el clip el llegeix d’allà. Si dura menys d’un minut, es carrega a la memòria com sempre (vegeu <b>Clips d’àudio</b>).</p>
   <ul>
     <li>En <b>desar</b> el projecte, la presa hi va a dins —a <b>Samples/</b> o al paquet— i el seu fitxer de Grabaciones s’esborra sol. En tancar DAWning amb tot desat, també s’esborren les preses que no ha desat cap projecte.</li>
     <li>Amb canvis sense desar, les preses es queden a Grabaciones: la còpia automàtica les apunta pel seu nom i <b>Recuperar</b> les torna a llegir d’allà. Si en queda alguna que no és de ningú —DAWning es va tancar de cop i es va descartar la còpia—, en obrir ho avisa, amb un botó per obrir la carpeta i un altre per portar-les a la paperera. Són WAV normals: es poden arrossegar a una pista.</li>
     <li>Gravar en un buit del <b>Llançador</b> o en un clip que sona continua com abans, a la memòria.</li>
   </ul>`]].forEach(([a, h]) => {
    if (!a || typeof a.h !== 'string' || a.h.includes(h.slice(0, 40))) return;
    a.h += h;
    if (typeof a.busca === 'string') a.busca += ' disco grabaciones carpeta wav motor nativo mac papelera';
  });
})();
/* LAS ENTRADAS DE OTROS APARATOS, LEÍDAS POR EL MOTOR (6k, 5-dic-2026): en la guía, en Entradas y salidas, en los tres idiomas. */
(() => {
  const arts = GUIA.flatMap(x => x.arts || []);
  [[arts.find(a => a.id === 'io'), `
   <h4 class="gsec">En DAWning para Mac, por el motor</h4>
   <p>Con el <b>motor nativo</b>, las entradas de un aparato que no es el del motor —una máquina Elektron por Overbridge, otra interfaz— no pasan por DAWning.app: las abre el propio motor y las alinea con las del aparato del motor por las marcas de tiempo de Core Audio. No hay colchón que crezca ni deriva que corregir: van muy pocos ms por detrás de lo que da el propio aparato —su buffer y un margen de 2 ms—, siempre lo mismo (antes eran de 50 a 170 ms más, y distintos en cada uno).</p>
   <ul>
     <li>Lo que el aparato tarda y <b>no declara</b> no lo puede saber nadie sin medirlo. Overbridge dice 0, y por USB cada máquina llega por detrás de su salida analógica: medidas aquí, la Analog Rytm 13,9 ms, la Digitone 7,6, la Analog Four unos 12 (entre 10,5 y 14 según la vez) y la Analog Heat 5,3 (lo procesado vuelve por sus canales 3 y 4; por el 1 y el 2, lo que le entra). Para la grabación va en <b>Audio ▸ Medir latencia… ▸ Medidas guardadas</b>, como «lo que el aparato no declara · por el motor»: para esas cuatro se pone solo; para las demás se mide o se escribe ahí.</li>
     <li>Al escuchar lo que entra, eso no se quita: es lo que tarda la máquina.</li>
     <li>A una máquina Elektron el motor le pide un buffer de <b>256</b> muestras. Con menos, el driver de Overbridge tropieza y su audio se va retrasando; con 256 aguanta minutos, pero cada vez que se abre arranca con un retraso algo distinto (hasta 3,5 ms) y de vez en cuando salta un buffer entero (5 ms) sin decirlo: la compensación puede quedar uno o dos ms arriba o abajo. Lo que tenga que caer clavado, mejor por su salida analógica.</li>
     <li>La lista de aparatos del menú <b>IN</b> sigue siendo la de DAWning.app.</li>
   </ul>`], [GUIA_EN['io'], `
   <h4 class="gsec">In DAWning for Mac, through the engine</h4>
   <p>With the <b>native engine</b>, the inputs of a device that is not the engine’s own —an Elektron machine over Overbridge, another interface— do not go through DAWning.app: the engine opens them itself and lines them up with the engine device’s inputs using Core Audio’s timestamps. There is no buffer that grows and no drift to correct: they run only a few ms behind what the device itself gives —its buffer and a 2 ms margin—, always the same (before it was 50 to 170 ms more, and different for each one).</p>
   <ul>
     <li>What the device takes and <b>does not declare</b> nobody can know without measuring it. Overbridge says 0, and over USB each machine arrives later than its analogue output: measured here, the Analog Rytm 13.9 ms, the Digitone 7.6, the Analog Four about 12 (between 10.5 and 14, depending on the time) and the Analog Heat 5.3 (the processed sound comes back on its channels 3 and 4; on 1 and 2, what goes into it). For recording it goes in <b>Audio ▸ Measure latency… ▸ Saved measurements</b>, as “what the device does not declare · through the engine”: for those four it is set by itself; for the others, measure it or type it there.</li>
     <li>When you listen to what comes in, that is not removed: it is what the machine takes.</li>
     <li>The engine asks an Elektron machine for a buffer of <b>256</b> samples. With less, the Overbridge driver stumbles and its audio drifts later and later; with 256 it holds for minutes, but each time it opens it starts with a slightly different delay (up to 3.5 ms) and now and then it jumps a whole buffer (5 ms) without saying so: the compensation can be a ms or two off. Whatever has to land exactly is better recorded from its analogue output.</li>
     <li>The list of devices in the <b>IN</b> menu is still DAWning.app’s.</li>
   </ul>`], [GUIA_CA['io'], `
   <h4 class="gsec">A DAWning per a Mac, pel motor</h4>
   <p>Amb el <b>motor natiu</b>, les entrades d’un aparell que no és el del motor —una màquina Elektron per Overbridge, una altra interfície— no passen per DAWning.app: les obre el mateix motor i les alinea amb les de l’aparell del motor per les marques de temps de Core Audio. No hi ha coixí que creixi ni deriva per corregir: van molt pocs ms per darrere del que dona el mateix aparell —el seu buffer i un marge de 2 ms—, sempre igual (abans eren de 50 a 170 ms més, i diferents en cadascun).</p>
   <ul>
     <li>El que l’aparell triga i <b>no declara</b> no ho pot saber ningú sense mesurar-ho. Overbridge diu 0, i per USB cada màquina arriba per darrere de la seva sortida analògica: mesurades aquí, l’Analog Rytm 13,9 ms, la Digitone 7,6, l’Analog Four uns 12 (entre 10,5 i 14 segons la vegada) i l’Analog Heat 5,3 (el so processat torna pels seus canals 3 i 4; per l’1 i el 2, el que li entra). Per a la gravació va a <b>Àudio ▸ Mesurar latència… ▸ Mesures desades</b>, com a «el que l’aparell no declara · pel motor»: per a aquestes quatre es posa sol; per a les altres es mesura o s’hi escriu.</li>
     <li>En escoltar el que entra, això no es treu: és el que triga la màquina.</li>
     <li>A una màquina Elektron el motor li demana un buffer de <b>256</b> mostres. Amb menys, el driver d’Overbridge ensopega i el seu àudio es va endarrerint; amb 256 aguanta minuts, però cada cop que s’obre arrenca amb un retard una mica diferent (fins a 3,5 ms) i de tant en tant salta un buffer sencer (5 ms) sense dir-ho: la compensació pot quedar un o dos ms amunt o avall. El que hagi de caure clavat, millor per la seva sortida analògica.</li>
     <li>La llista d’aparells del menú <b>IN</b> continua sent la de DAWning.app.</li>
   </ul>`]].forEach(([a, h]) => {
    if (!a || typeof a.h !== 'string' || a.h.includes(h.slice(0, 40))) return;
    a.h += h;
    if (typeof a.busca === 'string') a.busca += ' motor nativo overbridge latencia marcas de tiempo no declara';
  });
})();
/* GRABAR MIDI: LAS NOTAS A LA VISTA Y CUÁNDO SE CUANTIZAN (5-dic-2026): en la guía, en Grabación, en los tres idiomas. */
(() => {
  const arts = GUIA.flatMap(x => x.arts || []);
  [[arts.find(a => a.id === 'grabacion'), `
   <h3>Las notas, a la vista</h3>
   <p>Una pista <b>MIDI</b> armada también enseña su clip creciendo con el cabezal mientras grabas: las notas que ya has soltado y las que sigues pulsando, que se alargan hasta el cabezal. Con el bucle, las de la vuelta que suena. Al parar, queda el clip de verdad.</p>
   <h3>Cuantizar lo que se graba</h3>
   <p>En el menú <b>MIDI</b>, <b>Cuantizar las notas grabadas</b> decide dónde empieza cada nota al grabar MIDI: <b>como se tocan</b> (lo de fábrica), <b>con la rejilla del arreglo</b>, o a <b>1/4</b>, <b>1/8</b>, <b>1/16</b> o <b>1/32</b>. Se cuadra a los compases del arreglo, no al punto en que empezó la toma, y sólo el principio: lo que dura cada nota es lo que tocaste. Para cuantizar después, el botón <b>Cuantizar</b> del editor MIDI.</p>`], [GUIA_EN['grabacion'], `
   <h3>The notes, in view</h3>
   <p>An armed <b>MIDI</b> track also shows its clip growing with the playhead while you record: the notes you have already released and the ones you are still holding, which stretch up to the playhead. With the loop on, those of the pass that is playing. When you stop, the real clip is left.</p>
   <h3>Quantizing what is recorded</h3>
   <p>In the <b>MIDI</b> menu, <b>Quantize recorded notes</b> decides where each note starts when recording MIDI: <b>as played</b> (the default), <b>with the arrangement grid</b>, or to <b>1/4</b>, <b>1/8</b>, <b>1/16</b> or <b>1/32</b>. It snaps to the arrangement’s bars, not to the point where the take started, and only the start: each note lasts what you played. To quantize afterwards, the MIDI editor’s <b>Quantize</b> button.</p>`], [GUIA_CA['grabacion'], `
   <h3>Les notes, a la vista</h3>
   <p>Una pista <b>MIDI</b> armada també ensenya el seu clip creixent amb el capçal mentre graves: les notes que ja has deixat anar i les que encara prems, que s’allarguen fins al capçal. Amb el bucle, les de la volta que sona. En aturar, queda el clip de debò.</p>
   <h3>Quantitzar el que es grava</h3>
   <p>Al menú <b>MIDI</b>, <b>Quantitzar les notes gravades</b> decideix on comença cada nota en gravar MIDI: <b>com es toquen</b> (el de fàbrica), <b>amb la graella de l’arranjament</b>, o a <b>1/4</b>, <b>1/8</b>, <b>1/16</b> o <b>1/32</b>. Es quadra als compassos de l’arranjament, no al punt on va començar la presa, i només el principi: el que dura cada nota és el que vas tocar. Per quantitzar després, el botó <b>Quantitzar</b> de l’editor MIDI.</p>`]].forEach(([a, h]) => {
    if (!a || typeof a.h !== 'string' || a.h.includes(h.slice(0, 40))) return;
    a.h += h;
    if (typeof a.busca === 'string') a.busca += ' cuantizar cuantizacion rejilla grabar midi notas a la vista quantize';
  });
})();
/* LAS SALIDAS DE MÁS DE UN PLUGIN DE INSTRUMENTO (6l, 5-dic-2026): en la guía, en Plugin (instrumento) y en Drum Aux, en los tres idiomas. */
(() => {
  const arts = GUIA.flatMap(x => x.arts || []);
  const poner = (a, h, busca) => {
    if (!a || typeof a.h !== 'string' || a.h.includes(h.slice(0, 40))) return;
    a.h += h;
    if (typeof a.busca === 'string') a.busca += busca;
  };
  const PI = [[arts.find(a => a.id === 'inst-plugininst'), `
   <h3>Salidas de más</h3>
   <p>Un instrumento con varias salidas —cada voz de una caja de ritmos por la suya, las salidas de un sampler— se las da todas a DAWning, y su panel enseña <b>SALIDAS</b>, con cuántas tiene además de la principal. Cada una puede ir a su propio canal con una <b>Drum Aux</b>: en el botón ◆ de la Drum Aux, el plugin sale con sus salidas por el nombre que les da, como los pads de una caja de ritmos, y la que se lleva una Drum Aux deja de sonar por la pista del plugin.</p>
   <ul>
     <li><b>SALIDAS · TODAS</b> (de fábrica): las que no se lleva ninguna Drum Aux suenan también por la pista del plugin, sumadas a la principal.</li>
     <li><b>SALIDAS · PRINCIPAL</b>: por la pista del plugin, sólo la principal.</li>
     <li>La primera vez que se carga un instrumento con salidas de más, DAWning vuelve a montar el proyecto para darle sus salidas: el sonido se corta un instante.</li>
   </ul>`, ' salidas multisalida multiples buses voces sueltas drum aux'], [GUIA_EN['inst-plugininst'], `
   <h3>Extra outputs</h3>
   <p>An instrument with several outputs —each voice of a drum machine on its own, a sampler’s outputs— gives them all to DAWning, and its panel shows <b>OUTPUTS</b>, with how many it has besides the main one. Each one can go to its own channel with a <b>Drum Aux</b>: in the Drum Aux’s ◆ button, the plugin appears with its outputs under the names it gives them, like a drum machine’s pads, and the one a Drum Aux takes stops sounding on the plugin’s track.</p>
   <ul>
     <li><b>OUTPUTS · ALL</b> (the default): the ones no Drum Aux takes also sound on the plugin’s track, added to the main one.</li>
     <li><b>OUTPUTS · MAIN</b>: on the plugin’s track, only the main one.</li>
     <li>The first time an instrument with extra outputs loads, DAWning rebuilds the project to give it its outputs: the sound cuts out for a moment.</li>
   </ul>`, ' outputs multi-output multiple buses separate voices drum aux'], [GUIA_CA['inst-plugininst'], `
   <h3>Sortides de més</h3>
   <p>Un instrument amb diverses sortides —cada veu d’una caixa de ritmes per la seva, les sortides d’un sampler— les dona totes a DAWning, i el seu panell mostra <b>SORTIDES</b>, amb quantes en té a més de la principal. Cadascuna pot anar al seu propi canal amb una <b>Drum Aux</b>: al botó ◆ de la Drum Aux, el plugin surt amb les seves sortides pel nom que els dona, com els pads d’una caixa de ritmes, i la que s’emporta una Drum Aux deixa de sonar per la pista del plugin.</p>
   <ul>
     <li><b>SORTIDES · TOTES</b> (de fàbrica): les que no s’emporta cap Drum Aux sonen també per la pista del plugin, sumades a la principal.</li>
     <li><b>SORTIDES · PRINCIPAL</b>: per la pista del plugin, només la principal.</li>
     <li>La primera vegada que es carrega un instrument amb sortides de més, DAWning torna a muntar el projecte per donar-li les seves sortides: el so es talla un instant.</li>
   </ul>`, ' sortides multisortida multiples busos veus soltes drum aux']];
  const DA = [[arts.find(a => a.id === 'drum-aux'), `
   <h3>Las salidas de un plugin de instrumento</h3>
   <p>Una Drum Aux también saca las <b>salidas de más de un plugin de instrumento</b> (ver <b>Plugin (instrumento)</b>): cada salida es un pad, con el nombre que le da el plugin. Lleva la latencia del plugin, como su pista, así que suena y se graba en su sitio.</p>`, ' plugin vst3 au clap salidas multisalida'], [GUIA_EN['drum-aux'], `
   <h3>A plugin instrument’s outputs</h3>
   <p>A Drum Aux also takes the <b>extra outputs of a plugin instrument</b> (see <b>Plugin (instrument)</b>): each output is a pad, with the name the plugin gives it. It carries the plugin’s latency, like its track, so it sounds and records in place.</p>`, ' plugin vst3 au clap outputs multi-output'], [GUIA_CA['drum-aux'], `
   <h3>Les sortides d’un plugin d’instrument</h3>
   <p>Una Drum Aux també treu les <b>sortides de més d’un plugin d’instrument</b> (vegeu <b>Plugin (instrument)</b>): cada sortida és un pad, amb el nom que li dona el plugin. Porta la latència del plugin, com la seva pista, així que sona i es grava al seu lloc.</p>`, ' plugin vst3 au clap sortides multisortida']];
  PI.concat(DA).forEach(([a, h, b]) => poner(a, h, b));
})();
/* LAS NOTAS DE LAS MACROS DE PD Y DE SALIDAS (6-dic-2026): las ocho macros
   de PdFX, PdSynth, PdDrums y PdMIDI, el volumen de los dos instrumentos y
   SALIDAS (`axs`) de Plugin (instrumento), en los tres idiomas. Faltaban y
   `guiaHuecos()` daba 35. */
(() => {
  const N = {
    es: { m: i => `Macro ${i}: el mando que el parche recibe por [r dw.p${i}], de 0 a 1. Si el parche lo declara con un comentario «dw.p${i} Nombre mín máx unidad curva defecto», lleva ese nombre, ese rango y esa curva; si no lo usa, no sale.`,
          vol: 'Volumen de salida del parche, de −36 a +6 dB.',
          axs: 'SALIDAS: con TODAS (de fábrica), las salidas de más que no se lleva ninguna Drum Aux suenan también por la pista del plugin, sumadas a la principal; con PRINCIPAL, por la pista sólo suena la principal. Sólo sale si el instrumento tiene salidas de más.' },
    en: { m: i => `Macro ${i}: the control the patch receives through [r dw.p${i}], from 0 to 1. If the patch declares it with a comment «dw.p${i} Name min max unit curve default», it takes that name, that range and that curve; if the patch does not use it, it does not show.`,
          vol: 'The patch\'s output volume, from −36 to +6 dB.',
          axs: 'OUTPUTS: with ALL (the default), the extra outputs no Drum Aux takes also sound on the plugin\'s track, added to the main one; with MAIN, only the main one sounds on the track. It only shows if the instrument has extra outputs.' },
    ca: { m: i => `Macro ${i}: el comandament que el pedaç rep per [r dw.p${i}], de 0 a 1. Si el pedaç el declara amb un comentari «dw.p${i} Nom mín màx unitat corba defecte», porta aquest nom, aquest rang i aquesta corba; si no el fa servir, no surt.`,
          vol: 'Volum de sortida del pedaç, de −36 a +6 dB.',
          axs: 'SORTIDES: amb TOTES (de fàbrica), les sortides de més que no s\'emporta cap Drum Aux sonen també per la pista del plugin, sumades a la principal; amb PRINCIPAL, per la pista només sona la principal. Només surt si l\'instrument té sortides de més.' }
  };
  const arts = GUIA.flatMap(x => x.arts || []);
  const fuentes = id => ({ es: arts.find(a => a.id === id), en: GUIA_EN[id], ca: GUIA_CA[id] });
  const poner = (id, f) => { const F = fuentes(id); for (const l in F) { const a = F[l]; if (!a) continue; a.notas = a.notas || {}; const o = f(N[l]); for (const k in o) if (!a.notas[k]) a.notas[k] = o[k]; } };
  const macros = n => { const o = {}; for (let i = 1; i <= PD_MACROS; i++) o['m' + i] = n.m(i); return o; };
  poner('fx-pdbox', macros);
  poner('mfx-pdmidi', macros);
  ['inst-pdsynth', 'inst-pddrums'].forEach(id => poner(id, n => Object.assign(macros(n), { vol: n.vol })));
  poner('inst-plugininst', n => ({ axs: n.axs }));
})();
/* Fase 5c: la cadena lateral, el MPE y el MCP de los plugins (notas y traducciones) */
(() => {
  const nota = {
    es: { mpe: 'MPE: con SÍ, cada nota va por su propio canal (del 2 al 16) con su inflexión, su presión y su deslizamiento (CC 74), y al cargarlo se le dice la zona; a un VST3 con expresiones de nota le llega por ellas, nota a nota. Para un instrumento que entienda MPE; con NO, todo va por el canal 1 y la presión de las notas se pliega.',
          mpr: 'Rango MPE: cuántos semitonos mueve la inflexión de una nota de un extremo al centro. Se le dice al instrumento al cargarlo (48 de fábrica, el estándar de MPE) y es el mismo que usa el editor MIDI para dibujarla.' },
    en: { mpe: 'MPE: with YES, each note goes on its own channel (2 to 16) with its pitch bend, pressure and slide (CC 74), and the instrument is told the zone when it loads; a VST3 with note expressions receives it through them, note by note. For an instrument that understands MPE; with NO, everything goes on channel 1 and the notes\' pressure is folded.',
          mpr: 'MPE range: how many semitones a note\'s pitch bend moves from one end to the centre. The instrument is told when it loads (48 by default, the MPE standard) and it is the same the MIDI editor uses to draw it.' },
    ca: { mpe: 'MPE: amb SÍ, cada nota va pel seu propi canal (del 2 al 16) amb la seva inflexió, la seva pressió i el seu lliscament (CC 74), i en carregar-lo se li diu la zona; a un VST3 amb expressions de nota li arriba per elles, nota a nota. Per a un instrument que entengui MPE; amb NO, tot va pel canal 1 i la pressió de les notes es plega.',
          mpr: 'Rang MPE: quants semitons mou la inflexió d\'una nota d\'un extrem al centre. Se li diu a l\'instrument en carregar-lo (48 de fàbrica, l\'estàndard de MPE) i és el mateix que fa servir l\'editor MIDI per dibuixar-la.' }
  };
  const arts = GUIA.flatMap(x => x.arts || []);
  const fuentes = { es: arts.find(a => a.id === 'inst-plugininst'), en: GUIA_EN['inst-plugininst'], ca: GUIA_CA['inst-plugininst'] };
  for (const l in fuentes) { const a = fuentes[l]; if (!a) continue; a.notas = a.notas || {}; Object.assign(a.notas, nota[l]); }
  const t = {
    'Cadena lateral': ['Sidechain', 'Cadena lateral'],
    'Sin cadena lateral: su entrada lateral, apagada': ['No sidechain: its side input, off', 'Sense cadena lateral: la seva entrada lateral, apagada'],
    'Entrada lateral': ['Side input', 'Entrada lateral'],
    'CADENA LATERAL': ['SIDECHAIN', 'CADENA LATERAL']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5d: el MPE por expresiones de nota (traducciones) */
(() => {
  const t = {
    'por expresiones de nota': ['by note expressions', 'per expressions de nota'],
    'por canales (2–16)': ['by channels (2–16)', 'per canals (2–16)']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5a: plugins que no se han podido leer (traducciones) */
(() => {
  const t = {
    'No se han podido leer': ['Could not be read', 'No s\'han pogut llegir'],
    'Volver a probar éstos': ['Try these again', 'Tornar a provar aquests'],
    'Vuelve a abrir los que no contestaron o cayeron (los que son sólo para Intel, no)': ['Opens again the ones that did not answer or crashed (not the Intel-only ones)', 'Torna a obrir els que no van respondre o van caure (els que són només per a Intel, no)'],
    'no tiene plugins que DAWning entienda': ['has no plugins DAWning understands', 'no té plugins que DAWning entengui'],
    'es sólo para Intel (x86_64): un Mac con Apple Silicon no lo puede abrir': ['is Intel-only (x86_64): a Mac with Apple Silicon cannot open it', 'és només per a Intel (x86_64): un Mac amb Apple Silicon no el pot obrir'],
    'es sólo para Apple Silicon (arm64): un Mac con Intel no lo puede abrir': ['is Apple Silicon-only (arm64): an Intel Mac cannot open it', 'és només per a Apple Silicon (arm64): un Mac amb Intel no el pot obrir'],
    'no contesta en 30 s (¿espera a que lo actives o lo registres?)': ['does not answer in 30 s (is it waiting to be activated or registered?)', 'no respon en 30 s (espera que l\'activis o el registris?)'],
    '{x} ha caído': ['{x} has crashed', '{x} ha caigut']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Fase 5a: deshacer lo tocado en la ventana de un plugin (traducciones) */
(() => {
  const t = { '{x}: cambios en su ventana': ['{x}: changes in its window', '{x}: canvis a la seva finestra'] };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Pd · EDITAR (traducciones) */
(() => {
  const t = {
    'EDITAR': ['EDIT', 'EDITAR'],
    'Abre el parche en Pd de escritorio, enganchado al que suena: lo que cambias allí suena al momento y se guarda en el proyecto': ['Opens the patch in desktop Pd, hooked to the one that plays: what you change there sounds at once and is saved in the project', 'Obre el pedaç al Pd d\'escriptori, enganxat al que sona: el que hi canvies sona de seguida i es desa al projecte'],
    'Para editarlo, el dispositivo tiene que estar en una pista que suene': ['To edit it, the device has to be on a track that plays', 'Per editar-lo, el dispositiu ha d\'estar en una pista que soni'],
    'Para editar hace falta la interfaz de Pd: sudo apt install puredata-gui (o Pd vanilla de puredata.info)': ['Editing needs the Pd interface: sudo apt install puredata-gui (or Pd vanilla from puredata.info)', 'Per editar cal la interfície de Pd: sudo apt install puredata-gui (o Pd vanilla de puredata.info)'],
    'Para editar hace falta Pd vanilla (0.56 o posterior) en Aplicaciones: puredata.info': ['Editing needs Pd vanilla (0.56 or later) in Applications: puredata.info', 'Per editar cal Pd vanilla (0.56 o posterior) a Aplicacions: puredata.info'],
    'Para editar hace falta Pd vanilla (0.56 o posterior) instalado en este ordenador: puredata.info': ['Editing needs Pd vanilla (0.56 or later) installed on this computer: puredata.info', 'Per editar cal Pd vanilla (0.56 o posterior) instal·lat en aquest ordinador: puredata.info'],
    'No se ha podido abrir Pd': ['Could not open Pd', 'No s\'ha pogut obrir Pd'],
    '{x}: cambios en Pd': ['{x}: changes in Pd', '{x}: canvis a Pd']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* Pd · EL VISOR (traducciones) */
(() => {
  const t = {
    'VER': ['VIEW', 'VEURE'],
    'Abre el parche en una ventana, dibujado como en Pd: se tocan sus bangs, toggles y sliders mientras suena': ['Opens the patch in a window, drawn as in Pd: you play its bangs, toggles and sliders while it sounds', 'Obre el pedaç en una finestra, dibuixat com a Pd: s\'hi toquen els bangs, toggles i sliders mentre sona'],
    'Para verlo, el dispositivo tiene que estar en una pista que suene': ['To view it, the device has to be on a track that plays', 'Per veure\'l, el dispositiu ha d\'estar en una pista que soni'],
    'El visor y EDITAR no caben a la vez: se ha cerrado EDITAR': ['The viewer and EDIT cannot be open at once: EDIT has been closed', 'El visor i EDITAR no hi caben alhora: s\'ha tancat EDITAR'],
    'El visor y EDITAR no caben a la vez: se ha cerrado el visor': ['The viewer and EDIT cannot be open at once: the viewer has been closed', 'El visor i EDITAR no hi caben alhora: s\'ha tancat el visor'],
    'Esperando a Pd…': ['Waiting for Pd…', 'Esperant Pd…'],
    'Visor de Pd': ['Pd viewer', 'Visor de Pd'],
    'Alejar': ['Zoom out', 'Allunyar'],
    'Acercar': ['Zoom in', 'Apropar'],
    'Tamaño real': ['Actual size', 'Mida real'],
    'VER TODO': ['FIT ALL', 'VEURE-HO TOT'],
    'Que quepa entero en la ventana': ['Fit it all in the window', 'Que hi càpiga sencer a la finestra'],
    'CONSOLA': ['CONSOLE', 'CONSOLA'],
    'Lo que el parche escribe con [print] y los errores de Pd': ['What the patch writes with [print] and Pd\'s errors', 'El que el pedaç escriu amb [print] i els errors de Pd'],
    'Cerrar': ['Close', 'Tancar'],
    'Lo que el parche escriba con [print] sale aquí': ['Whatever the patch writes with [print] shows here', 'El que el pedaç escrigui amb [print] surt aquí'],
    'El navegador ha bloqueado la ventana. Permite las ventanas emergentes para este origen y vuelve a intentarlo.': ['The browser has blocked the window. Allow pop-ups for this origin and try again.', 'El navegador ha bloquejat la finestra. Permet les finestres emergents per a aquest origen i torna-ho a provar.']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* PUSH · EL MPE DE VERDAD DEL PUSH 3 (traducciones) */
(() => {
  const t = {
    'EXPRESIÓN': ['EXPRESSION', 'EXPRESSIÓ'],
    'INFLEXIÓN': ['PITCH BEND', 'INFLEXIÓ'],
    'AFINADO EN': ['IN TUNE AT', 'AFINAT A'],
    'ZONA AFINADA': ['TUNE WIDTH', 'ZONA AFINADA'],
    'DESLIZAMIENTO': ['SLIDE', 'LLISCAMENT'],
    'POLIFÓNICA': ['POLY AT', 'POLIFÒNICA'],
    'MONOFÓNICA': ['MONO AT', 'MONOFÒNICA'],
    'MPE': ['MPE', 'MPE'],
    'AUTO': ['AUTO', 'AUTO'],
    'SÍ': ['YES', 'SÍ'],
    'NO': ['NO', 'NO'],
    'DEDO': ['FINGER', 'DIT'],
    'PAD': ['PAD', 'PAD']
  };
  for (const k in t) { if (!(k in EN)) EN[k] = t[k][0]; if (typeof CATALA !== 'undefined' && !(k in CATALA)) CATALA[k] = t[k][1]; }
})();
/* LA GUÍA, «PLUGINS» (6-dic-2026): los dos artículos de plugin —el efecto y el
   instrumento— salían uno en «Otros», dentro de Efectos de audio, y el otro con
   los sintetizadores. Ahora tienen su sección, como en el navegador, detrás de
   Generadores, y se abre en el azul de su familia (`navGuia`: `plugins` ->
   `--fam-plug`). Los artículos conservan su id, así que nada que los busque por
   él cambia. Va al final, cuando ya están todos los que se añaden por código. */
(() => {
  const ids = ['fx-plugin', 'inst-plugininst'];
  if (GUIA.some(x => x.id === 'plugins')) return;
  const arts = [];
  GUIA.forEach(x => ids.forEach(id => { const i = (x.arts || []).findIndex(a => a.id === id); if (i >= 0) arts.push(x.arts.splice(i, 1)[0]); }));
  if (!arts.length) return;
  arts.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const i = GUIA.findIndex(x => x.id === 'gen');
  GUIA.splice(i >= 0 ? i + 1 : GUIA.length, 0, { id: 'plugins', t: 'Plugins', arts });
  GUIA_EN['sec:plugins'] = { t: 'Plugins' };
  GUIA_CA['sec:plugins'] = { t: 'Plugins' };
})();
/* LA GUÍA, CADENA LATERAL · GANANCIA Y FILTROS (14-dic-2026): los tres mandos
   de la columna (`SC_FIL`) los pone el envoltorio en todo dispositivo con
   `sc: 1`, así que sus notas también van aquí, una vez para todos, y no en
   cada artículo. Sólo donde el artículo no tenga ya la suya. */
(() => {
  const N = {
    es: {
      scGan: 'Ganancia de lo que entra por la cadena lateral, antes de que el dispositivo lo use. A 0 dB no hace nada.',
      scPA: 'Paso alto, de 12 dB por octava, de lo que entra por la cadena lateral: le quita los graves antes de que el dispositivo lo use. Abajo del todo está apagado.',
      scPB: 'Paso bajo, de 12 dB por octava, de lo que entra por la cadena lateral: le quita los agudos antes de que el dispositivo lo use. Arriba del todo está apagado.'
    },
    en: {
      scGan: 'Gain of what comes in through the sidechain, before the device uses it. At 0 dB it does nothing.',
      scPA: 'High pass, 12 dB per octave, on what comes in through the sidechain: it takes the low end off before the device uses it. All the way down it is off.',
      scPB: 'Low pass, 12 dB per octave, on what comes in through the sidechain: it takes the top end off before the device uses it. All the way up it is off.'
    },
    ca: {
      scGan: 'Guany del que entra per la cadena lateral, abans que el dispositiu ho faci servir. A 0 dB no fa res.',
      scPA: 'Passa alt, de 12 dB per octava, del que entra per la cadena lateral: li treu els greus abans que el dispositiu ho faci servir. Del tot avall està apagat.',
      scPB: 'Passa baix, de 12 dB per octava, del que entra per la cadena lateral: li treu els aguts abans que el dispositiu ho faci servir. Del tot amunt està apagat.'
    }
  };
  const arts = {};
  GUIA.forEach(s => s.arts.forEach(a => { arts[a.id] = a; }));
  Object.keys(DEVICES).forEach(k => {
    const D = DEVICES[k], id = 'fx-' + k;
    if (!D.sc || !arts[id]) return;
    const ks = (D.p || []).filter(x => SC_FIL.includes(x.k)).map(x => x.k);
    [[arts[id], N.es], [GUIA_EN[id], N.en], [GUIA_CA[id], N.ca]].forEach(([a, n]) => {
      if (!a) return;
      a.notas = a.notas || {};
      ks.forEach(c => { if (!a.notas[c]) a.notas[c] = n[c]; });
    });
  });
})();
})(); // ── fin de los nombres propios
