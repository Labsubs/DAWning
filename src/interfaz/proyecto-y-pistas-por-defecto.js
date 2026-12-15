/* ============================================================================
   PROYECTO Y PISTAS POR DEFECTO · PRESETS DE CANAL
   Pedido por Lord Labsubs el 8-dic-2026: «guardar proyecto como proyecto por
   defecto, para que cada vez que abra DAWning se abra ese proyecto y también
   Guardar como canal por defecto […] opciones separadas para pistas de audio y
   pistas MIDI», «si elijo guardar un canal por defecto, cada vez que cree una
   canal o pista de ese tipo, se cargará con el ajuste. El ajuste se guardará en
   la carpeta DAWning en Música», y «también estaría bien poder guardar presets
   de canal […] Seguramente necesitaré que hagas una buena colección». Lo de
   Live: Save as Default Set y Save as Default Audio/MIDI Track.
   · EL PROYECTO POR DEFECTO es una plantilla (`plantillaDeProyecto`): sin
     clips, huecos, automatización, marcadores ni audio. Se abre al arrancar
     —delante del aviso de Sesión sin guardar, que sigue saliendo—, con
     Proyecto nuevo… y con Plantillas ▸ Proyecto por defecto.
   · LA PISTA POR DEFECTO, una de audio y una MIDI: todo lo de la pista menos
     `PDEF_FUERA` —lo que es de ESTE proyecto o de su material: nombre, color,
     clips, automatización, salida, grupo, VCA, Drum Aux, armado, mute y solo—.
     La cadena lateral de sus dispositivos se suelta: la pista que la disparaba
     es de otro proyecto. La toma cada pista de audio o MIDI que nace vacía
     (`pdefPistaPoner`): Nueva pista y sus atajos, soltar un audio en el hueco
     de abajo, Importar MIDI, y `crear_pista` e `importar_audio` del MCP. Lo
     que nace con material de otra pista (aplanar, stems, Drum Aux, duplicar)
     no.
   · Viven en la subcarpeta «Por defecto» de la CARPETA DE DAWNING, con una
     copia en IndexedDB (`'sesion'`, `defecto:*`) para arrancar cuando Chrome
     aún no ha devuelto el permiso de la carpeta, y para Safari y Firefox, que
     no la tienen. La copia sabe si se escribió en la carpeta (`enCarpeta`):
     así, con la carpeta legible, un archivo que falta es que se borró a mano
     —y se olvida— o que se guardó cuando no había carpeta —y se escribe en
     ella—.
   · LOS PRESETS DE CANAL ponen en una pista la cadena —en una MIDI, también el
     instrumento y los efectos MIDI—, el volumen y el paneo (`PCAN_LLEVA`), y
     dejan los clips, los envíos y la entrada. Los de fábrica son DATOS
     (`PCAN_FAB`): cada dispositivo con su preset de fábrica (`plDev`), así que
     lo que cambie en un preset entra solo; si un preset cambiara de nombre, el
     dispositivo sale con sus valores iniciales y la consola lo dice
     (`probar_por_defecto` lo vigila). Los propios, `.dawntrack` en la
     subcarpeta «Canales»; sin carpeta de DAWning no hay propios.
   · En el NAVEGADOR, dentro de Presets, dos filas delante de las de cada
     dispositivo: Canal de audio y Canal MIDI (`pcanNavFilas`), con el
     payload `{k:'canal', tipo, f|u}`. Soltado sobre una pista de su tipo se
     pone; debajo de la última, una pista nueva (`pcanSoltar`). Los propios se
     leen al arrancar y al guardar uno (`PCAN.mios`): el navegador pinta sin
     esperar al disco.
   · El diálogo se queda abierto para probar varios con el transporte en
     marcha: cada clic es un paso de deshacer, y la pista se busca por su id en
     cada clic, porque deshacer cambia los objetos.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pdefRaiz, pdefEscribir, pdefLeer, pdefFabrica, pdefArrancar, pdefProyectoDialogo, pcanDe, pcanPoner, pdefPistaPoner, pdefGuardarPista, pcanFab, pcanRefrescar, pcanBuscar, pcanSoltar, pcanNavFilas, pcanAplicar, pcanDialogo, pcanGuardarDialogo, pcanItems });
Object.defineProperties(globalThis, { PDEF: { get: () => PDEF, enumerable: true, configurable: true }, PDEF_FUERA: { get: () => PDEF_FUERA, enumerable: true, configurable: true }, pdefProyecto: { get: () => pdefProyecto, enumerable: true, configurable: true }, PCAN_FAB: { get: () => PCAN_FAB, enumerable: true, configurable: true } });
const PDEF_SUB = 'Por defecto', PCAN_SUB = 'Canales', PCAN_EXT = '.dawntrack';
const PDEF_ARCH = { proj: 'Proyecto' + PLANTILLA_EXT, audio: 'Pista de audio' + PCAN_EXT, midi: 'Pista MIDI' + PCAN_EXT };
const PDEF_IDB = { proj: 'defecto:proyecto', audio: 'defecto:audio', midi: 'defecto:midi' };
const PDEF = { proj: null, audio: null, midi: null };
const PDEF_FUERA = ['id', 'type', 'name', 'color', 'clips', 'slots', 'auto', 'autoView', 'arm', 'mute', 'solo', 'cue',
  'out', 'dest', 'vcas', 'daux', 'cong', 'sinTransp', 'retardo'];
const PCAN_LLEVA = ['chain', 'midiChain', 'inst', 'vol', 'pan'];
const pdefValido = (k, j) => !!j && typeof j === 'object' &&
  (k === 'proj' ? !!(j.project && Array.isArray(j.project.tracks)) : j.tipo === k && !!j.pista && typeof j.pista === 'object');

/* La carpeta de DAWning con permiso, también antes de que `dwcArrancar` la
   haya abierto (al arrancar se lee antes). Null si no se puede leer. */
async function pdefRaiz() {
  if (DWC.estado === 'abierta' && DWC.dir) return DWC.dir;
  if (!dwcHay()) return null;
  try {
    const h = DWC.dir || await idbLeer('sesion', 'carpetaDawning');
    if (!h) return null;
    const per = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted';
    return per === 'granted' ? h : null;
  } catch (e) { return null; }
}
async function pdefEscribir(dir, archivo, texto) {
  const fh = await dir.getFileHandle(archivo, { create: true });
  const w = await fh.createWritable(); await w.write(texto); await w.close();
}
/* Lo guardado, a PDEF: de la carpeta si se puede leer, si no de la copia. */
async function pdefLeer() {
  const raiz = await pdefRaiz();
  let dir = null;
  if (raiz) { try { dir = await raiz.getDirectoryHandle(PDEF_SUB); } catch (e) { dir = null; } }
  for (const k of ['proj', 'audio', 'midi']) {
    let j = null, copia = null;
    try { copia = await idbLeer('sesion', PDEF_IDB[k]); } catch (e) { globalThis.calla?.(e) }
    if (dir) { try { j = JSON.parse(await (await (await dir.getFileHandle(PDEF_ARCH[k])).getFile()).text()); } catch (e) { j = null; } }
    if (j && pdefValido(k, j)) {
      if (!copia || !copia.enCarpeta || !copia.j || copia.j.guardada !== j.guardada) idbGuardar('sesion', PDEF_IDB[k], { j, enCarpeta: true }).catch(e => { globalThis.calla?.(e) });
    } else if (copia && pdefValido(k, copia.j)) {
      if (raiz && copia.enCarpeta) { j = null; idbBorrar('sesion', [PDEF_IDB[k]]).catch(e => { globalThis.calla?.(e) }); }      // se quitó a mano
      else {
        j = copia.j;
        if (raiz) {                                                    // se guardó sin carpeta: ahora va a ella
          try {
            const d = await raiz.getDirectoryHandle(PDEF_SUB, { create: true });
            await pdefEscribir(d, PDEF_ARCH[k], JSON.stringify(j, null, 1));
            idbGuardar('sesion', PDEF_IDB[k], { j, enCarpeta: true }).catch(e => { globalThis.calla?.(e) });
          } catch (e) { globalThis.calla?.(e) }
        }
      }
    } else j = null;
    PDEF[k] = j;
  }
}
/* Guardar uno. Viene de un clic: la carpeta se pide aquí, que el navegador
   sólo enseña su diálogo dentro de un gesto. Devuelve 'carpeta', 'navegador'
   (sin carpeta, sólo la copia) o null. */
async function pdefGuardar(k, j) {
  if (dwcHay()) {
    if (DWC.estado === 'pedir') await dwcReabrir();
    else if (DWC.estado === 'nada') await dwcElegir();
  }
  let enCarpeta = false;
  if (DWC.estado === 'abierta' && DWC.dir) {
    try {
      const d = await DWC.dir.getDirectoryHandle(PDEF_SUB, { create: true });
      await pdefEscribir(d, PDEF_ARCH[k], JSON.stringify(j, null, 1));
      enCarpeta = true;
    } catch (e) { toast(T('No se pudo guardar en la carpeta de DAWning: ') + (e.message || e), 6000); }
  }
  let enCopia = false;
  try { enCopia = !!(await idbGuardar('sesion', PDEF_IDB[k], { j, enCarpeta })); } catch (e) { globalThis.calla?.(e) }
  if (!enCarpeta && !enCopia) return null;
  PDEF[k] = j;
  return enCarpeta ? 'carpeta' : 'navegador';
}
/* Volver al de fábrica: fuera el archivo y la copia. */
async function pdefFabrica(k) {
  PDEF[k] = null;
  await idbBorrar('sesion', [PDEF_IDB[k]]).catch(e => { globalThis.calla?.(e) });
  const raiz = await pdefRaiz();
  if (raiz) { try { await (await raiz.getDirectoryHandle(PDEF_SUB)).removeEntry(PDEF_ARCH[k]); } catch (e) { globalThis.calla?.(e) } }
  toast(T({ proj: 'Vuelve el proyecto por defecto de fábrica', audio: 'Vuelve la pista de audio de fábrica', midi: 'Vuelve la pista MIDI de fábrica' }[k]));
}

/* ---------- el proyecto ---------- */
const pdefProyecto = () => PDEF.proj ? JSON.parse(JSON.stringify(PDEF.proj.project)) : newProject();
/* Al arrancar: sin preguntar, sin aviso y sin deshacer. */
async function pdefArrancar() {
  try { await pdefLeer(); } catch (e) { console.warn('[por defecto] no se pudo leer', e); }
  pcanRefrescar();             // los presets de canal propios, para el navegador
  if (!PDEF.proj) return;
  await plantillaAbrir(pdefProyecto(), null, { sinPreguntar: true, callado: true, aviso: '', fallo: 'No se pudo abrir el proyecto por defecto: ' });
}
function pdefProyectoNuevo() {
  return plantillaAbrir(pdefProyecto(), null, { aviso: 'Proyecto nuevo', fallo: 'No se pudo abrir el proyecto por defecto: ' });
}
function pdefDonde(sub) {
  const pro = sub === PDEF_SUB;
  if (!dwcHay()) return T(pro ? 'Este navegador no deja elegir carpetas: se guarda dentro del navegador, en este ordenador.'
    : 'Los presets de canal necesitan la carpeta de DAWning, y este navegador no deja elegir carpetas.');
  if (DWC.estado === 'abierta') return T(pro ? 'Se guarda en «Por defecto», dentro de la carpeta de DAWning.' : 'Se guarda en «Canales», dentro de la carpeta de DAWning.');
  if (DWC.estado === 'pedir') return T('Al guardar, DAWning te pedirá permiso para volver a abrir su carpeta.');
  return T('Al guardar, elige dónde crear la carpeta de DAWning.');
}
function pdefProyectoDialogo() {
  modal('Guardar como proyecto por defecto', `
    <div class="note-box">${T('DAWning se abrirá con este proyecto, y Proyecto nuevo… también lo dará.')}</div>
    <div class="note-box">${T('Guarda las pistas, la mezcla, los dispositivos con sus ajustes, los retornos, el máster, el tempo, el compás, la escala, el groove y las escenas. No guarda los clips, la automatización, los marcadores ni el audio.')}</div>
    <div class="note-box">${pdefDonde(PDEF_SUB)}</div>
  `, [['Guardar', async () => {
    const r = await pdefGuardar('proj', plantillaDeProyecto('Proyecto por defecto'));
    if (!r) { toast(T('No se pudo guardar el proyecto por defecto'), 6000); return; }
    closeModal();
    toast(T(r === 'carpeta' ? 'Proyecto por defecto guardado' : 'Proyecto por defecto guardado sólo en este navegador'), 5000);
  }, true]]);
}

/* ---------- la pista ---------- */
/* Lo que se guarda de una pista: todo menos lo de este proyecto (`todo`, la
   pista por defecto) o sólo lo de un preset. */
function pcanDe(t, todo) {
  const c = JSON.parse(JSON.stringify(t, (k, v) => k.startsWith('_') ? undefined : v));
  let p = {};
  if (todo) { p = c; PDEF_FUERA.forEach(k => { delete p[k]; }); }
  else PCAN_LLEVA.forEach(k => { if (c[k] !== undefined) p[k] = c[k]; });
  if (t.type !== 'midi') { delete p.inst; delete p.midiChain; }
  devsRecorrer(p, d => { if (d.sc != null) d.sc = null; delete d.scNom; });
  return p;
}
/* Ponerlo en una pista, con ids nuevos para sus dispositivos. */
function pcanPoner(t, p, todo) {
  const c = JSON.parse(JSON.stringify(p || {}));
  if (todo) { PDEF_FUERA.forEach(k => { delete c[k]; }); Object.assign(t, c); }
  else {
    t.chain = Array.isArray(c.chain) ? c.chain : [];
    if (t.type === 'midi') { t.inst = c.inst || null; t.midiChain = Array.isArray(c.midiChain) ? c.midiChain : []; }
    if (typeof c.vol === 'number') t.vol = c.vol;
    if (typeof c.pan === 'number') t.pan = c.pan;
  }
  if (t.type !== 'midi') { t.inst = null; t.midiChain = []; }
  if (!Array.isArray(t.chain)) t.chain = [];
  if (Array.isArray(t.sends) && typeof P !== 'undefined' && P && Array.isArray(P.returns)) {
    t.sends = t.sends.slice(0, P.returns.length);
    while (t.sends.length < P.returns.length) t.sends.push(0);
  }
  pistaReId(t);
  return t;
}
/* Una pista de audio o MIDI que nace vacía nace como la por defecto. */
function pdefPistaPoner(t) {
  if (!t || t.daux || (t.type !== 'audio' && t.type !== 'midi') || !PDEF[t.type]) return t;
  try { pcanPoner(t, PDEF[t.type].pista, true); } catch (e) { console.warn('[por defecto] la pista por defecto no se pudo poner', e); }
  return t;
}
async function pdefGuardarPista(t) {
  const k = t.type;
  const j = { dawntrack: 1, dawning: DAWNING_FORMATO, tipo: k, defecto: true, guardada: new Date().toISOString(), pista: pcanDe(t, true) };
  const r = await pdefGuardar(k, j);
  if (!r) { toast(T('No se pudo guardar la pista por defecto'), 6000); return; }
  toast(T(k === 'midi'
    ? (r === 'carpeta' ? 'Pista MIDI por defecto guardada' : 'Pista MIDI por defecto guardada sólo en este navegador')
    : (r === 'carpeta' ? 'Pista de audio por defecto guardada' : 'Pista de audio por defecto guardada sólo en este navegador')), 5000);
}

/* ---------- los presets de canal ---------- */
const PCAN_FAB = [
  { tipo: "audio", cat: ["Voz", "Vocals", "Veu"], items: [
    {"id": "voz-pop", "n": ["Voz pop", "Pop vocal", "Veu pop"], "c": [["strip", "Voz pop brillante"], ["eqdyn", "Desesador"], ["comp", "Voz óptica suave"]]},
    {"id": "voz-rap", "n": ["Voz de rap", "Rap vocal", "Veu de rap"], "c": [["strip", "Voz rap al frente"], ["comp", "Voz rap al frente"], ["sat", "Voz con calor"]]},
    {"id": "voz-intima", "n": ["Voz íntima", "Intimate vocal", "Veu íntima"], "c": [["strip", "Voz íntima"], ["comp", "Voz óptica suave"], ["eqdyn", "Desesador suave"]]},
    {"id": "voz-rock", "n": ["Voz de rock", "Rock vocal", "Veu de rock"], "c": [["retramp", "Voz por válvula"], ["comp", "Voz FET agresiva"], ["eq4", "Voz presente"], ["eqdyn", "Desesador"]]},
    {"id": "voz-trap", "n": ["Voz afinada de trap", "Tuned trap vocal", "Veu afinada de trap"], "c": [["atuna", "Trap ceñido"], ["strip", "Voz rap al frente"], ["comp", "Voz FET agresiva"]]},
    {"id": "voz-eco", "n": ["Voz con eco de cinta", "Vocal with tape echo", "Veu amb eco de cinta"], "c": [["strip", "Voz cálida de válvula"], ["comp", "Nivelador de voz"], ["dublay", "Voz con eco de cinta"]]},
    {"id": "coros", "n": ["Coros", "Backing vocals", "Cors"], "c": [["strip", "Coros de fondo"], ["eqdyn", "Desesador suave"], ["chorus", "Doblaje de voz"]]},
    {"id": "locucion", "n": ["Locución", "Voice-over", "Locució"], "c": [["strip", "Voz de podcast"], ["comp", "Nivelador de voz"], ["eqdyn", "Respiraciones"]]},
    {"id": "telefono", "n": ["Voz de teléfono", "Telephone vocal", "Veu de telèfon"], "c": [["eq4", "Teléfono"], ["sat", "Voz rota"], ["dublay", "Slapback de cinta"]]}
  ] },
  { tipo: "audio", cat: ["Batería", "Drums", "Bateria"], items: [
    {"id": "bombo", "n": ["Bombo", "Kick", "Bombo"], "c": [["eq4", "Bombo sin barro"], ["comp", "Bombo con pegada"], ["sat", "Bombo recortado"]]},
    {"id": "caja", "n": ["Caja", "Snare", "Caixa"], "c": [["eq4", "Caja gorda"], ["comp", "Caja que restalla"], ["eqres", "Caja sin anillo"]]},
    {"id": "charles", "n": ["Charles", "Hi-hat", "Charles"], "c": [["eq4", "Hats sin dureza"], ["comp", "Hats pegados"]]},
    {"id": "toms", "n": ["Toms", "Toms", "Toms"], "c": [["strip", "Tom con cuerpo"]]},
    {"id": "aereos", "n": ["Aéreos", "Overheads", "Aeris"], "c": [["eqlibrum", "Batería abierta"], ["util", "Graves mono a 100"]]},
    {"id": "sala", "n": ["Sala aplastada", "Crushed room", "Sala aixafada"], "c": [["comp", "Sala aplastada"], ["sat", "Batería con grano"]]},
    {"id": "loop-bat", "n": ["Loop de batería", "Drum loop", "Loop de bateria"], "c": [["eq4", "Batería abierta"], ["comp", "Bus de batería"], ["tapelab", "Cinta de bus suave"]]},
    {"id": "breaks", "n": ["Breaks lo-fi", "Lo-fi breaks", "Breaks lo-fi"], "c": [["mycrush", "Breaks de jungla"], ["comp", "Batería paralela NY"], ["tapelab", "Batería a cinta"]]}
  ] },
  { tipo: "audio", cat: ["Bajo", "Bass", "Baix"], items: [
    {"id": "bajo-di", "n": ["Bajo por DI", "DI bass", "Baix per DI"], "c": [["strip", "Bajo DI"], ["comp", "Bajo óptico"]]},
    {"id": "bajo-ampli", "n": ["Bajo de ampli", "Amp bass", "Baix d'ampli"], "c": [["vamp", "Bajo valvular"], ["comp", "Bajo FET firme"], ["eq4", "Bajo definido"]]},
    {"id": "bajo-sinte", "n": ["Bajo sintetizado", "Synth bass", "Baix sintetitzat"], "c": [["strip", "Bajo sinte con mordida"], ["sat", "Bajo saturado"], ["util", "Bajo en mono"]]}
  ] },
  { tipo: "audio", cat: ["Guitarras", "Guitars", "Guitarres"], items: [
    {"id": "gtr-limpia", "n": ["Eléctrica limpia", "Clean electric", "Elèctrica neta"], "c": [["vamp", "Limpio americano"], ["comp", "Guitarra con chasquido"], ["chorus", "Guitarra en coro"]]},
    {"id": "gtr-crunch", "n": ["Eléctrica con crunch", "Crunch electric", "Elèctrica amb crunch"], "c": [["vamp", "Crunch de blues"], ["eq4", "Guitarra que corta"], ["strip", "Eléctrica en su sitio"]]},
    {"id": "gtr-dist", "n": ["Eléctrica distorsionada", "Distorted electric", "Elèctrica distorsionada"], "c": [["vamp", "Muro de ganancia"], ["eqdyn", "Eléctrica sin fritura"], ["eq4", "Eléctrica sin barro"]]},
    {"id": "gtr-solo", "n": ["Guitarra solista", "Lead guitar", "Guitarra solista"], "c": [["vamp", "Solo británico"], ["delay", "Guitarra a corcheas"]]},
    {"id": "acustica", "n": ["Acústica", "Acoustic", "Acústica"], "c": [["strip", "Acústica clara"], ["comp", "Acústica pareja"], ["eqres", "Acústica sin boom ni dureza"]]},
    {"id": "gtr-ambient", "n": ["Guitarra ambient", "Ambient guitar", "Guitarra ambient"], "c": [["vamp", "Limpio de jazz"], ["cloudverb", "Guitarra ambiental"]]}
  ] },
  { tipo: "audio", cat: ["Teclas", "Keys", "Tecles"], items: [
    {"id": "piano", "n": ["Piano", "Piano", "Piano"], "c": [["strip", "Piano de pop"], ["comp", "Piano óptico"]]},
    {"id": "rhodes", "n": ["Rhodes", "Rhodes", "Rhodes"], "c": [["strip", "Rhodes con válvula"], ["chorus", "Rhodes con coro"]]}
  ] },
  { tipo: "audio", cat: ["Color", "Colour", "Color"], items: [
    {"id": "lofi", "n": ["Loop lo-fi", "Lo-fi loop", "Loop lo-fi"], "c": [["mycrush", "Polvo de sampler"], ["tapelab", "Casete gastado"], ["filter", "Paso bajo cálido"]]},
    {"id": "vhs", "n": ["Cinta de VHS", "VHS tape", "Cinta de VHS"], "c": [["rack", "Cinta de VHS"]]},
    {"id": "radio", "n": ["Radio desde otra habitación", "Radio from another room", "Ràdio des d'una altra habitació"], "c": [["rack", "Radio desde otra habitación"]]}
  ] },
  { tipo: "midi", cat: ["Bajos", "Basses", "Baixos"], items: [
    {"id": "b-house", "n": ["Bajo house", "House bass", "Baix house"], "i": ["synth", "Bajo Juno house"], "c": [["comp", "Bajo a raya"], ["util", "Bajo en mono"]]},
    {"id": "b-sub", "n": ["Sub", "Sub", "Sub"], "i": ["synth", "Sub limpio"], "c": [["util", "Bajo en mono"]]},
    {"id": "b-acido", "n": ["Bajo ácido", "Acid bass", "Baix àcid"], "i": ["tb303", "Ácido de Chicago"], "c": [["sat", "Bajo saturado"], ["comp", "Bajo FET firme"]]},
    {"id": "b-reese", "n": ["Reese", "Reese", "Reese"], "i": ["raids", "Reese de los 90"], "c": [["chorus", "Bajo con coro"], ["util", "Graves en mono"]]},
    {"id": "b-goma", "n": ["Bajo FM de goma", "Rubber FM bass", "Baix FM de goma"], "i": ["surgeon", "Bajo de goma FM"], "c": [["comp", "Bajo a raya"]]},
    {"id": "b-808", "n": ["808", "808", "808"], "i": ["modulor", "Bajo 808"], "c": [["jupiter", "808 sucio"], ["util", "Bajo en mono"]]},
    {"id": "b-dub", "n": ["Sub de dub", "Dub sub", "Sub de dub"], "i": ["raids", "Sub dub"], "c": [["util", "Bajo en mono"]]}
  ] },
  { tipo: "midi", cat: ["Leads", "Leads", "Leads"], items: [
    {"id": "l-super", "n": ["Supersierra", "Supersaw", "Superserra"], "i": ["raids", "Supersierra trance"], "c": [["eq4", "Lead con presencia"], ["delay", "Corchea con puntillo"]]},
    {"id": "l-fm", "n": ["Lead FM", "FM lead", "Lead FM"], "i": ["surgeon", "Lead FM áspero"], "c": [["strip", "Lead que corta"], ["dublay", "Corchea con puntillo"]]},
    {"id": "l-hoover", "n": ["Hoover", "Hoover", "Hoover"], "i": ["raids", "Hoover"], "c": [["sat", "Sinte plegado"], ["eq4", "Lead con presencia"]]},
    {"id": "l-chip", "n": ["Chip de 8 bits", "8-bit chip", "Xip de 8 bits"], "i": ["raids", "Chip de 8 bits"], "c": [["mycrush", "Chiptune"]]}
  ] },
  { tipo: "midi", cat: ["Pads", "Pads", "Pads"], items: [
    {"id": "p-calido", "n": ["Pad cálido", "Warm pad", "Pad càlid"], "i": ["synth", "Pad cálido"], "c": [["chorus", "Juno I+II"], ["eq4", "Pad sin barro"]]},
    {"id": "p-ambient", "n": ["Pad ambient", "Ambient pad", "Pad ambient"], "i": ["raids", "Pad de tabla ambient"], "c": [["cloudverb", "Pad de módulo"], ["util", "Pad más ancho"]]},
    {"id": "p-cuerdas", "n": ["Cuerdas", "Strings", "Cordes"], "i": ["texcel", "Sección de cuerda"], "c": [["eq4", "Pad sin barro"], ["riiiverb", "Hall de concierto", {"mix": 0.22}]]},
    {"id": "p-coro", "n": ["Coro", "Choir", "Cor"], "i": ["texcel", "Coro aah"], "c": [["riiiverb", "Pad en catedral"]]}
  ] },
  { tipo: "midi", cat: ["Teclas", "Keys", "Tecles"], items: [
    {"id": "k-epiano", "n": ["Piano eléctrico", "Electric piano", "Piano elèctric"], "i": ["surgeon", "Piano eléctrico DX"], "c": [["strip", "Rhodes con válvula"], ["chorus", "Rhodes con coro"]]},
    {"id": "k-house", "n": ["Piano house", "House piano", "Piano house"], "i": ["surgeon", "Piano house noventero"], "c": [["comp", "Piano FET"], ["eq4", "Piano claro"]]},
    {"id": "k-organo", "n": ["Órgano", "Organ", "Orgue"], "i": ["harmosc", "Órgano a tope"], "c": [["desphas", "Rotativo"]]},
    {"id": "k-clav", "n": ["Clavinet", "Clavinet", "Clavinet"], "i": ["surgeon", "Clavinet FM"], "c": [["filter", "Autowah funk"]]}
  ] },
  { tipo: "midi", cat: ["Plucks y campanas", "Plucks and bells", "Plucks i campanes"], items: [
    {"id": "pl-pluck", "n": ["Pluck", "Pluck", "Pluck"], "i": ["synth", "Pluck resonante"], "c": [["dublay", "Corcheas de cinta"]]},
    {"id": "pl-campanas", "n": ["Campanas de hielo", "Ice bells", "Campanes de gel"], "i": ["surgeon", "Campanas de hielo"], "c": [["cloudverb", "Pluck en nube"]]},
    {"id": "pl-marimba", "n": ["Marimba", "Marimba", "Marimba"], "i": ["elemental", "Marimba de madera"], "c": [["riiiverb", "Sala de madera", {"mix": 0.2}]]},
    {"id": "pl-arp", "n": ["Arpegio de Berlín", "Berlin arpeggio", "Arpegi de Berlín"], "m": [["arpeg", "Escalera de Berlín"]], "i": ["raids", "Pluck de filtro"], "c": [["delay", "Corchea con puntillo"]]}
  ] },
  { tipo: "midi", cat: ["Dub techno y ambient", "Dub techno and ambient", "Dub techno i ambient"], items: [
    {"id": "d-stab", "n": ["Stab de dub techno", "Dub techno stab", "Stab de dub techno"], "i": ["raids", "Stab dub de Chain Reaction"], "c": [["filter", "Paso bajo cálido"], ["dublay", "Stab de dub techno", {"mix": 40}]]},
    {"id": "d-acorde", "n": ["Acorde de dub", "Dub chord", "Acord de dub"], "m": [["chord", "Acorde de dub menor"]], "i": ["modulor", "Dub que respira"], "c": [["brigadier", "Dub del manual"]]},
    {"id": "d-lofi", "n": ["Acordes lo-fi", "Lo-fi chords", "Acords lo-fi"], "m": [["chord", "Menor nueve lo-fi"]], "i": ["surgeon", "Piano eléctrico DX"], "c": [["tapelab", "Casete gastado"], ["mycrush", "Polvo de sampler"]]},
    {"id": "d-drone", "n": ["Drone", "Drone", "Drone"], "i": ["harmosc", "Drone de Verbos"], "c": [["cloudverb", "Nube ancha", {"mix": 0.45}]]}
  ] },
  { tipo: "midi", cat: ["Baterías", "Drums", "Bateries"], items: [
    {"id": "bt-909", "n": ["909 de house", "House 909", "909 de house"], "i": ["drums", "909 de house"], "c": [["comp", "Bus de batería"]]},
    {"id": "bt-808", "n": ["Electro 808", "Electro 808", "Electro 808"], "i": ["drums", "Electro 808"], "c": [["strip", "Bus de batería"]]},
    {"id": "bt-techno", "n": ["Techno de almacén", "Warehouse techno", "Techno de magatzem"], "i": ["fmdrums", "Almacén de Berlín"], "c": [["comp", "Bus de batería"], ["sat", "Batería con grano"]]},
    {"id": "bt-boombap", "n": ["Boom bap", "Boom bap", "Boom bap"], "i": ["peakdrums", "Boom bap de sótano"], "c": [["tapelab", "Batería a cinta"], ["comp", "Batería paralela NY"]]},
    {"id": "bt-dub", "n": ["Dub techno", "Dub techno", "Dub techno"], "i": ["lxrdrums", "Dubees"], "c": [["comp", "Bus de batería"]]}
  ] }
];
/* Un preset de fábrica, montado: cada vez dispositivos nuevos. El tercer
   elemento de un dispositivo cambia algún mando de su preset: una reverb o un
   eco pensados para un retorno van todo mojados, y dentro de un canal no. */
function pcanFab(x) {
  return {
    midiChain: (x.m || []).map(d => plDev(d[0], d[1])),
    inst: x.i ? plDev(x.i[0], x.i[1]) : null,
    chain: (x.c || []).map(d => { const dv = plDev(d[0], d[1]); if (d[2] && dv.params) Object.assign(dv.params, d[2]); return dv; })
  };
}
async function pcanDir(crear) {
  if (DWC.estado !== 'abierta' || !DWC.dir) return null;
  try { return await DWC.dir.getDirectoryHandle(PCAN_SUB, { create: !!crear }); } catch (e) { return null; }
}
/* Los propios de un tipo, del disco. Con `pdefRaiz`, que vale también antes
   de que `dwcArrancar` haya abierto la carpeta. */
async function pcanLeer(tipo) {
  const l = [], raiz = await pdefRaiz();
  let dir = null;
  if (raiz) { try { dir = await raiz.getDirectoryHandle(PCAN_SUB); } catch (e) { dir = null; } }
  if (!dir) return l;
  try {
    for await (const [nom, h] of dir.entries()) {
      if (h.kind !== 'file' || !nom.toLowerCase().endsWith(PCAN_EXT)) continue;
      try {
        const j = JSON.parse(await (await h.getFile()).text());
        if (!j || !j.pista || j.tipo !== tipo) continue;
        l.push({ n: String(j.nombre || nom.slice(0, -PCAN_EXT.length)), j, archivo: nom });
      } catch (e) { globalThis.calla?.(e) }
    }
  } catch (e) { globalThis.calla?.(e) }
  l.sort((a, b) => a.n.localeCompare(b.n, IDIOMA === 'en' ? 'en' : 'es'));
  return l;
}
/* Los propios, para el navegador (que pinta sin esperar al disco). */
const PCAN = { mios: { audio: [], midi: [] } };
async function pcanRefrescar() {
  try { PCAN.mios = { audio: await pcanLeer('audio'), midi: await pcanLeer('midi') }; } catch (e) { globalThis.calla?.(e) }
  if (typeof renderBrowser === 'function') try { renderBrowser(); } catch (e) { globalThis.calla?.(e) }
}
/* Lo que lleva un arrastre del navegador: `f` uno de fábrica, `u` el
   archivo de uno propio. */
function pcanBuscar(d) {
  if (d.f) {
    for (const c of PCAN_FAB) { const x = c.items.find(y => y.id === d.f); if (x && c.tipo === d.tipo) return { n: plN(x.n), p: pcanFab(x) }; }
    return null;
  }
  const x = (PCAN.mios[d.tipo] || []).find(y => y.archivo === d.u);
  return x ? { n: x.n, p: x.j.pista } : null;
}
/* Soltado del navegador: en una pista de su tipo se pone; debajo de la
   última pista, una nueva que se llama como el preset y nace como la por
   defecto con el preset encima. */
function pcanSoltar(d, trackIdx) {
  const x = pcanBuscar(d);
  if (!x) { toast(T('Este preset no se puede leer')); return; }
  if (trackIdx === DROP_NUEVA) {
    H.push();
    const t = pcanPoner(pdefPistaPoner(newTrack(d.tipo, x.n, P.tracks.length)), x.p, false);
    P.tracks.push(t); E.rehacerCadenas(); renderAll();
    if (t.inst) spsAlInsertar(t.inst);
    toast(T('Preset de canal: {x}').replace('{x}', x.n));
    return;
  }
  const t = typeof trackIdx === 'number' && trackIdx >= 0 ? P.tracks[trackIdx] : null;
  if (!t || (t.type !== 'audio' && t.type !== 'midi')) { toast(T('Los presets de canal van en pistas de audio o MIDI')); return; }
  if (t.type !== d.tipo) {
    toast(T(d.tipo === 'midi' ? 'Un preset de canal MIDI va en una pista MIDI, o debajo de la última pista para crear una'
      : 'Un preset de canal de audio va en una pista de audio, o debajo de la última pista para crear una'), 5000);
    return;
  }
  pcanAplicar(t.id, x.p, x.n);
}
/* NAVEGADOR ▸ Presets: dos filas más, delante de las de cada dispositivo.
   `item` y `match` son los de `renderBrowser`. Devuelve cuántos enseña. */
function pcanNavFilas(pitems, q, match, item) {
  let n = 0;
  [['audio', 'Canal de audio'], ['midi', 'Canal MIDI']].forEach(([tipo, nom]) => {
    const todos = [];
    (PCAN.mios[tipo] || []).forEach(x => todos.push({ n: x.n, meta: T('tuyo'), d: { k: 'canal', tipo, u: x.archivo } }));
    PCAN_FAB.filter(c => c.tipo === tipo).forEach(c => c.items.forEach(x => todos.push({ n: plN(x.n), meta: plN(c.cat), d: { k: 'canal', tipo, f: x.id } })));
    const vis = q ? todos.filter(x => match(T(nom)) || match(x.n) || match(x.meta)) : todos;
    if (!vis.length) return;
    n += vis.length;
    const k = 'canal:' + tipo, abierto = q ? true : !!V.bOpenPre[k];
    /* `.canal`: no es la fila de un dispositivo (las suyas llevan su resumen). */
    const cab = elx('div', 'bsubg canal' + (abierto ? ' open' : ''), `<span class="tw">▶</span><span>${escHtml(T(nom))}</span><span class="count">${vis.length}</span>`);
    cab.onclick = () => { V.bOpenPre[k] = !V.bOpenPre[k]; renderBrowser(); };
    cab.title = T('Presets de canal: la pista entera, con sus dispositivos y su nivel');
    pitems.push(cab);
    if (abierto) vis.forEach(x => pitems.push(item(escHtml(x.n), 'condev pre' + (x.d.u ? ' tuyo' : ''), escHtml(x.meta), x.d,
      tipo === 'midi' ? 'Suelta sobre una pista MIDI para ponerlo, o debajo de la última pista para crear una'
        : 'Suelta sobre una pista de audio para ponerlo, o debajo de la última pista para crear una')));
  });
  return n;
}
/* Poner un preset en la pista `id` (un paso de deshacer). */
function pcanAplicar(id, p, nombre) {
  const t = P.tracks.find(x => x.id === id);
  if (!t) { toast(T('La pista ya no existe')); return false; }
  H.push();
  pcanPoner(t, p, false);
  autoPodar(t);                               // los carriles de los dispositivos que se van
  E.rehacerCadenas(); renderAll();
  if (t.inst) spsAlInsertar(t.inst);          // SPSDrums pregunta por la ROM, una vez
  toast(T('Preset de canal: {x}').replace('{x}', nombre));
  return true;
}
function pcanDialogo(t) {
  const id = t.id, tipo = t.type === 'midi' ? 'midi' : 'audio';
  const cats = PCAN_FAB.filter(c => c.tipo === tipo);
  const pill = (txt, at) => `<button class="pill" ${at} translate="no" style="margin:0">${escHtml(txt)}</button>`;
  const fila = 'display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 9px;max-width:660px';
  const cab = 'font-size:10px;letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin-top:4px';
  const m = modal('Presets de canal', `
    <div class="note-box">${T('Cada preset cambia los dispositivos de la pista y deja sus clips. Puedes probar varios mientras suena: ⌘Z deshace cada uno.')}</div>
    ${cats.map((c, ci) => `<div style="${cab}" translate="no">${escHtml(plN(c.cat))}</div>
      <div style="${fila}">${c.items.map((x, i) => pill(plN(x.n), `data-f="${ci}:${i}"`)).join('')}</div>`).join('')}
    <div style="${cab}">${T('MIS PRESETS')}</div>
    <div style="${fila}" id="pcanMios">${T('Leyendo…')}</div>
  `, [['Guardar este canal como preset…', () => { const x = P.tracks.find(y => y.id === id); if (x) pcanGuardarDialogo(x); }, true]]);
  const marcar = b => { m.querySelectorAll('.mb2 .pill').forEach(x => x.classList.toggle('on', x === b)); };
  m.querySelectorAll('[data-f]').forEach(b => {
    b.onclick = () => {
      const [ci, i] = b.dataset.f.split(':').map(Number);
      const x = cats[ci] && cats[ci].items[i];
      if (x && pcanAplicar(id, pcanFab(x), plN(x.n))) marcar(b);
    };
  });
  const mios = async () => {
    const caja = m.querySelector('#pcanMios'); if (!caja) return;
    if (!await pdefRaiz()) {
      caja.innerHTML = `<span style="opacity:.75">${T('Tus presets de canal van en «Canales», dentro de la carpeta de DAWning.')}</span>`
        + (dwcHay() && DWC.estado === 'pedir' ? ' ' + pill(T('Volver a abrir la carpeta de DAWning…'), 'data-reabrir') : '');
      const rb = caja.querySelector('[data-reabrir]');
      if (rb) rb.onclick = async () => { if (await dwcReabrir()) mios(); };
      return;
    }
    const l = await pcanLeer(tipo);
    if (!m.querySelector('#pcanMios')) return;
    if (!l.length) { caja.innerHTML = `<span style="opacity:.75">${T('Todavía no hay ninguno')}</span>`; return; }
    caja.innerHTML = l.map((x, i) => pill(x.n, `data-p="${i}"`)).join('');
    caja.querySelectorAll('[data-p]').forEach(b => {
      b.onclick = () => { const x = l[+b.dataset.p]; if (x && pcanAplicar(id, x.j.pista, x.n)) marcar(b); };
    });
  };
  mios();
  return m;
}
function pcanGuardarDialogo(t) {
  const id = t.id, tipo = t.type === 'midi' ? 'midi' : 'audio';
  const m = modal('Guardar como preset de canal', `
    <div class="frow"><label for="pcanNom">Nombre</label><input class="num" id="pcanNom" style="width:300px;text-align:left" maxlength="60" translate="no"></div>
    <div class="note-box">${T(tipo === 'midi' ? 'Guarda el instrumento, los efectos MIDI, los efectos, el volumen y el paneo de la pista.' : 'Guarda los efectos, el volumen y el paneo de la pista.')}</div>
    <div class="note-box">${pdefDonde(PCAN_SUB)}</div>
  `, [['Guardar', async mm => {
    const nombre = (mm.querySelector('#pcanNom').value || '').trim();
    if (!nombre) { mm.querySelector('#pcanNom').focus(); toast(T('Ponle un nombre al preset')); return; }
    if (dwcHay()) {
      if (DWC.estado === 'pedir') await dwcReabrir();
      else if (DWC.estado === 'nada') await dwcElegir();
    }
    const dir = await pcanDir(true);
    if (!dir) { toast(T('Sin la carpeta de DAWning no se puede guardar el preset.'), 6000); return; }
    const x = P.tracks.find(y => y.id === id);
    if (!x) { toast(T('La pista ya no existe')); return; }
    const texto = JSON.stringify({ dawntrack: 1, dawning: DAWNING_FORMATO, tipo, nombre, guardada: new Date().toISOString(), pista: pcanDe(x, false) }, null, 1);
    const archivo = presetArchivo(nombre) + PCAN_EXT;
    const escribir = async () => {
      try { await pdefEscribir(dir, archivo, texto); closeModal(); toast(T('Preset de canal guardado: {x}').replace('{x}', nombre)); pcanRefrescar(); }
      catch (e) { toast(T('No se pudo guardar el preset: ') + (e.message || e), 6000); }
    };
    let existe = false;
    try { await dir.getFileHandle(archivo); existe = true; } catch (e) { globalThis.calla?.(e) }
    if (existe) {
      modal('Ese preset ya existe', `<p>${T('Ya tienes un preset de canal «{x}». ¿Lo sustituyes?').replace('{x}', presetEsc(nombre))}</p>`,
        [['Sustituirlo', () => escribir(), true], ['Cancelar', () => closeModal()]]);
      return;
    }
    escribir();
  }, true]]);
  const nom = m.querySelector('#pcanNom');
  nom.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('.foot .pill.on').click(); } };
  nom.focus();
  return m;
}
/* Lo que el menú de una pista de audio o MIDI trae de aquí. */
function pcanItems(t) {
  if (!t || (t.type !== 'audio' && t.type !== 'midi')) return [];
  const k = t.type, its = ['-', ['Presets de canal…', () => pcanDialogo(t)], ['Guardar como preset de canal…', () => pcanGuardarDialogo(t)]];
  if (!t.daux) its.push([k === 'midi' ? 'Guardar como pista MIDI por defecto' : 'Guardar como pista de audio por defecto', () => pdefGuardarPista(t)]);
  if (PDEF[k]) its.push([k === 'midi' ? 'Volver a la pista MIDI de fábrica' : 'Volver a la pista de audio de fábrica', () => pdefFabrica(k)]);
  return its;
}
})(); // ── fin de los nombres propios
