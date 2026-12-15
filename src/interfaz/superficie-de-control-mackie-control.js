/* ============================================================================
   SUPERFICIE DE CONTROL · Mackie Control Universal
   La otra mitad de lo pedido por Lord Labsubs el 18-sep-2026 —el mapeo
   personalizado ya estaba—, hecha el 10-oct-2026. Una superficie MCU no manda
   CC sueltos: habla un protocolo fijo y ESPERA RESPUESTA —faders con motor,
   luces, pantallas y medidores—. Lo que eligió:
     · COMPLETA: ocho tiras —fader con motor, V-pot, REC, SOLO, MUTE, SELECT—,
       fader de máster, transporte, rueda, bancos de ocho y la realimentación
       entera: luces, faders, PANTALLA con el nombre y el valor, medidores.
     · Los V-pots en TRES MODOS, desde las teclas de la propia superficie:
       PAN, ENVÍOS y DISPOSITIVO —los mandos del dispositivo elegido, ocho a
       ocho, con su nombre en la pantalla—.
     · Entrada y salida, en el menú MIDI ▸ Superficies de Control ▸ Mackie Control, la cuarta
       entrada del orden que fijó el 18-sep-2026.
     · Los aparatos que tiene para probarlo: una MCU Pro de Mackie y una iCON
       (Platform M+ u otra) en modo Mackie. Una sola unidad, sin extensores.
   EL PROTOCOLO (el de Logic Control, que es el que siguen todas; números en
   hexadecimal; ver MCU_NOTA):
     · Botones: notas 00-67 —pulsar 7F, soltar 00— por el canal 1; sus luces,
       la misma nota de vuelta con 7F (encendida), 01 (parpadeo) o 00.
     · Faders: rueda de tono por el canal de la tira —1 a 8, el máster el 9—,
       14 bits; mandar el valor mueve el motor. Tocarlos: notas 68-70.
     · V-pots: CC 10-17, relativos (el bit 6 dice el sentido; los de abajo,
       cuántos pasos). Su anillo: CC 30-37 con modo<<4 | posición 1-11, y 40
       para el LED del centro. La rueda: CC 3C, igual que un V-pot.
     · Pantalla: SysEx F0 00 00 66 14 12 <posición> <texto> F7, dos líneas de
       56 caracteres —7 por tira—, la segunda desde 38.
     · Medidores: presión de canal D0, (tira<<4) | nivel 0-C, E enciende la
       marca de saturación y F la apaga; la superficie los deja caer sola. En la
       MCU Pro se pintan en la pantalla, y sólo si se encienden por tira con
       F0 00 00 66 14 20 <tira> 07 F7: como hace Ardour, sólo mientras suena
       —parado, la pantalla es para los nombres—.
     · El reloj de siete segmentos: CC 40-49, de derecha a izquierda; el de
       dos letras, CC 4A-4B. Letras de @ a _ como su código − 40; de espacio a
       ?, tal cual; +40 enciende el punto.
     · Al conectar se pregunta quién es (F0 00 00 66 14 00 F7). La MCU Pro
       contesta 01 con su número de serie; si no contesta, se sigue igual: en
       modo Mackie la superficie funciona sin saludo.
   LO QUE HACE CADA COSA (la guía lo cuenta entero):
     · El banco: ocho canales seguidos —pistas, o retornos con AUX; GLOBAL
       VIEW vuelve a las pistas—. BANK ◀ ▶ mueve ocho, CHANNEL ◀ ▶ uno. Las
       tiras que están en la superficie llevan una raya cian en la cabecera y
       en el mezclador.
     · El fader, el volumen; el V-pot, lo del modo; FLIP los cambia. El fader
       del máster, el volumen del máster. Pulsar el V-pot devuelve lo suyo a
       su valor de fábrica, como el doble clic.
     · PAN (o F1), SEND (F2) —otra vez, el envío siguiente— y PLUG-IN (F3):
       la lista de dispositivos del canal elegido; pulsar un V-pot entra en
       ese dispositivo, CHANNEL ◀ ▶ pasa de ocho en ocho sus mandos y PLUG-IN
       vuelve a la lista. INSTRUMENT entra en el instrumento y EQ en el primer
       ecualizador (EQ4, Labstrip o EQDyn) del canal elegido.
     · NAME/VALUE: la fila de abajo enseña el volumen en vez del V-pot.
       SMPTE/BEATS: el reloj en compases o en minutos.
     · Transporte: PLAY, STOP, RECORD, CYCLE (bucle), CLICK (metrónomo),
       DROP y REPLACE (los pinchazos de entrada y de salida), ◀◀ ▶▶ un compás,
       la rueda un pulso (con SCRUB, una semicorchea). ▲ ▼ eligen pista y
       ◀ ▶ mueven el cabezal un pulso; con ZOOM, acercan y alejan el arreglo.
       SAVE guarda, UNDO deshace —con SHIFT, rehace—, SOLO quita todos los
       solos, y LATCH, WRITE o TOUCH arman la grabación de automatización
       —READ la desarman: en DAWning sólo hay latch—. SHIFT con un V-pot o la
       rueda, paso fino.
   CÓMO SE CUENTA: todo lo que mueve la superficie pasa por `mapPonerParam`
   —la puerta del mapeo MIDI—, así que se ve, se graba en un carril con la
   automatización armada y se deshace con un ⌘Z por gesto. Lo que se le manda
   se calcula en cada fotograma (`mcuEstado`) y sólo sale lo que ha cambiado
   (`MCU.cache`); los faders tocados no se mueven y, al soltarlos, vuelven a
   donde dice el proyecto. Con la automatización sonando, faders, anillos y
   pantalla siguen al carril, como los controles de la pantalla.
   Y SU LÍMITE: se ha medido con una superficie SIMULADA (`probar_mcu`): se
   le manda lo que mandaría una MCU y se mira lo que vuelve. Cómo pinta cada
   pantalla, la velocidad de los motores y lo que hace cada fabricante con
   los encoders sólo lo confirma Lord Labsubs con la superficie delante.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mcuDetectar, mcuEsSuya, mcuMandar, mcuSysex, mcuSoltar, mcuBuscar, mcuUsar, mcuElegir, mcuCanales, mcuEnBanco, mcuDispositivos, mcuMandos, mcuPot, mcuCerrarGesto, mcuEntrada, mcuCorto, mcuTextoValor, mcuLineas, mcuReloj, mcuPintar });
Object.defineProperties(globalThis, { MCU_NO: { get: () => MCU_NO, enumerable: true, configurable: true }, MCU_AJ: { get: () => MCU_AJ, set: v => { MCU_AJ = v; }, enumerable: true, configurable: true }, MCU: { get: () => MCU, enumerable: true, configurable: true }, mcuConectada: { get: () => mcuConectada, enumerable: true, configurable: true }, MCU_BUSCANDO: { get: () => MCU_BUSCANDO, set: v => { MCU_BUSCANDO = v; }, enumerable: true, configurable: true }, mcuValor: { get: () => mcuValor, set: v => { mcuValor = v; }, enumerable: true, configurable: true }, mcuN01: { get: () => mcuN01, enumerable: true, configurable: true }, mcuPoner: { get: () => mcuPoner, set: v => { mcuPoner = v; }, enumerable: true, configurable: true }, mcuBoton: { get: () => mcuBoton, set: v => { mcuBoton = v; }, enumerable: true, configurable: true } });
const MCU_SX = [0xF0, 0x00, 0x00, 0x66, 0x14];
const MCU_NOTA = {
  rec: 0x00, solo: 0x08, mute: 0x10, sel: 0x18, vsel: 0x20,
  aTrack: 0x28, aSend: 0x29, aPan: 0x2A, aPlug: 0x2B, aEq: 0x2C, aInst: 0x2D,
  bancoI: 0x2E, bancoD: 0x2F, canalI: 0x30, canalD: 0x31, flip: 0x32, global: 0x33,
  nombreValor: 0x34, smpte: 0x35, f1: 0x36,
  vMidi: 0x3E, vEntradas: 0x3F, vAudio: 0x40, vInst: 0x41, vAux: 0x42, vBuses: 0x43, vSalidas: 0x44, vUser: 0x45,
  shift: 0x46, option: 0x47, control: 0x48, alt: 0x49,
  read: 0x4A, write: 0x4B, trim: 0x4C, touch: 0x4D, latch: 0x4E, group: 0x4F,
  save: 0x50, undo: 0x51, cancel: 0x52, enter: 0x53,
  marker: 0x54, nudge: 0x55, cycle: 0x56, drop: 0x57, replace: 0x58, click: 0x59, soloG: 0x5A,
  rew: 0x5B, ff: 0x5C, stop: 0x5D, play: 0x5E, record: 0x5F,
  arriba: 0x60, abajo: 0x61, izq: 0x62, der: 0x63, zoom: 0x64, scrub: 0x65,
  toque: 0x68,                                   // 68-6F las tiras, 70 el máster
  ledSmpte: 0x71, ledBeats: 0x72, ledSolo: 0x73
};
const MCU_N = 8;                                 // tiras
const MCU_LCD = 56;                              // caracteres por línea
const MCU_AVISO_MS = 1600;
const MCU_EQS = ['eq4', 'strip', 'eqdyn'];
/* Los puertos se reconocen por el nombre; los de un extensor no, que esto es
   una sola unidad. */
const MCU_PUERTO = /mackie|\bmcu\b|mcu ?pro|logic control|platform|icon|x-?touch|qcon|\bp1-m\b/i;
const MCU_NO = /\bxt\b|extender|\bext\b/i;

/* Los ajustes son de la máquina, como los del Launchpad: los puertos son de
   este ordenador y no del proyecto. Vacío = automático. */
let MCU_AJ = { on: true, entrada: '', salida: '' };
try { MCU_AJ = Object.assign(MCU_AJ, JSON.parse(localStorage.getItem('dawning.mcu') || '{}')); } catch (e) { globalThis.calla?.(e) }
function mcuGuardar() { try { localStorage.setItem('dawning.mcu', JSON.stringify(MCU_AJ)); } catch (e) { globalThis.calla?.(e) } }

const MCU = {
  entrada: null, salida: null, sysex: false, oir: null, respuesta: null,
  modo: 'pan', envio: 0, vista: 'pistas', b0: 0, flip: false, nombres: false, tiempo: 'compases',
  dev: { id: null, pag: 0, por: null },           // `por`: 'inst' | 'eq' | null (de qué tecla se entró)
  toque: new Array(MCU_N + 1).fill(false), mayus: false, scrub: false, zoom: false,
  aviso: null, rueda: 0, ruedaT: 0,
  cache: null, medOn: null, ultMed: 0
};
const mcuCacheNueva = () => ({
  leds: new Map(), fad: new Array(MCU_N + 1).fill(-1), anillo: new Array(MCU_N).fill(-1),
  lcd: [new Array(MCU_LCD).fill(''), new Array(MCU_LCD).fill('')], seg: new Array(10).fill(-1), asig: [-1, -1],
  med: new Array(MCU_N).fill(-1), sat: new Array(MCU_N).fill(false), medOn: null
});

/* ---------- los puertos ---------- */
function mcuDetectar(acc) {
  if (!acc) return null;
  const outs = [...acc.outputs.values()], ins = [...acc.inputs.values()];
  const vale = p => MCU_PUERTO.test(p.name) && !MCU_NO.test(p.name);
  const o = MCU_AJ.salida ? outs.find(p => p.name === MCU_AJ.salida) : outs.find(vale);
  const i = MCU_AJ.entrada ? ins.find(p => p.name === MCU_AJ.entrada)
    : (o && (ins.find(p => p.name === o.name) || ins.find(p => lpBase(p.name) === lpBase(o.name)))) || ins.find(vale);
  if (!o || !i) return null;
  return { entrada: i, salida: o };
}
function mcuEsSuya(i) {
  return !!(MCU.entrada && i && (i === MCU.entrada || i.id === MCU.entrada.id || i.name === MCU.entrada.name));
}
function mcuMandar(b) {
  if (!MCU.salida) return;
  try { MCU.salida.send(b); } catch (e) { globalThis.calla?.(e) }
}
function mcuSysex(cuerpo) { if (MCU.sysex) mcuMandar(MCU_SX.concat(cuerpo, [0xF7])); }
const mcuConectada = () => !!(MCU.salida && MCU.entrada);

function mcuConectar(d, sysex) {
  mcuSoltar(true);
  MCU.entrada = d.entrada; MCU.salida = d.salida; MCU.sysex = !!sysex; MCU.respuesta = null;
  MCU.cache = mcuCacheNueva(); MCU.toque.fill(false); MCU.mayus = false;
  MCU.oir = ev => mcuEntrada(ev.data);
  try { d.entrada.addEventListener('midimessage', MCU.oir); } catch (e) { globalThis.calla?.(e) }
  mcuSysex([0x00]);                               // ¿quién eres?
  mcuAvisar(T('DAWning') + ' · ' + T('Superficie de Control'));
  renderAll();
}
/* Soltarla: todo a cero —pantalla en blanco, faders abajo, luces y medidores
   apagados—, que una superficie se queda enseñando lo último que se le dijo. */
function mcuSoltar(callado) {
  if (!MCU.salida && !MCU.entrada) return;
  if (MCU.salida) {
    for (let n = 0; n < 0x68; n++) mcuMandar([0x90, n, 0]);
    for (let n = 0x71; n <= 0x73; n++) mcuMandar([0x90, n, 0]);
    for (let i = 0; i <= MCU_N; i++) mcuMandar([0xE0 | i, 0, 0]);
    for (let i = 0; i < MCU_N; i++) { mcuMandar([0xB0, 0x30 + i, 0]); mcuMandar([0xD0, (i << 4) | 0x0F]); mcuMandar([0xD0, i << 4]); mcuSysex([0x20, i, 0]); }
    for (let c = 0x40; c <= 0x4B; c++) mcuMandar([0xB0, c, 0x20]);
    mcuSysex([0x12, 0].concat(new Array(MCU_LCD * 2).fill(0x20)));
  }
  if (MCU.entrada && MCU.oir) { try { MCU.entrada.removeEventListener('midimessage', MCU.oir); } catch (e) { globalThis.calla?.(e) } }
  MCU.entrada = null; MCU.salida = null; MCU.oir = null; MCU.cache = null;
  if (typeof renderAll === 'function') renderAll();
  if (!callado) toast(T('Superficie de Control desconectada'));
}
let MCU_BUSCANDO = false;
async function mcuBuscar() {
  if (MCU_BUSCANDO) return;
  if (!MCU_AJ.on || typeof MIDI_ACC === 'undefined' || !MIDI_ACC) { if (mcuConectada()) mcuSoltar(); return; }
  const d = mcuDetectar(MIDI_ACC);
  if (!d) { if (mcuConectada()) mcuSoltar(); return; }
  if (mcuConectada() && MCU.salida.name === d.salida.name && MCU.entrada.name === d.entrada.name) return;
  /* La pantalla y los medidores van por SysEx, que el navegador pregunta una
     vez. Sin él funciona todo lo demás, y se dice. */
  let acc = MIDI_ACC, sysex = false;
  MCU_BUSCANDO = true;
  try { acc = await navigator.requestMIDIAccess({ sysex: true }); sysex = true; } catch (e) { acc = MIDI_ACC; }
  MCU_BUSCANDO = false;
  const d2 = (sysex && mcuDetectar(acc)) || d;
  mcuConectar(d2, sysex);
  toast(T('Superficie de Control conectada: {x}').replace('{x}', d2.salida.name)
    + (sysex ? '' : ' · ' + T('sin SysEx: no habrá pantalla ni medidores')), sysex ? 3500 : 7000);
}
function mcuUsar(on) {
  MCU_AJ.on = !!on; mcuGuardar();
  if (on) mcuBuscar(); else mcuSoltar();
}
function mcuElegir(campo, v) {
  MCU_AJ[campo] = v; mcuGuardar();
  mcuSoltar(true); mcuBuscar();
}
addEventListener('beforeunload', () => mcuSoltar(true));

/* ---------- qué hay en la superficie ---------- */
/* Los VCA van con los retornos, en la vista AUX: los ocho faders de la
   MCU no dan para tenerlos mezclados con las pistas. */
function mcuCanales() { return MCU.vista === 'retornos' ? (P.returns || []).concat(P.vcas || []) : (P.tracks || []); }
function mcuBanco() {
  const cs = mcuCanales();
  MCU.b0 = clamp(MCU.b0, 0, Math.max(0, cs.length - MCU_N));
  return cs.slice(MCU.b0, MCU.b0 + MCU_N);
}
/* ¿está esta pista en la superficie? Lo usan la cabecera y la tira. */
function mcuEnBanco(t) {
  if (c1fEnBanco(t)) return true;               // y la Console 1 Fader (ver «· Console 1 Fader»)
  if (lcxEnBanco(t)) return true;               // y el Launch Control (ver «· Novation Launch Control»)
  if (!mcuConectada() || !t) return false;
  return mcuBanco().includes(t);
}
/* El canal elegido en DAWning, para PLUG-IN, INSTRUMENT y EQ. */
const mcuElegido = () => { const ch = curChannel(); return ch ? ch.t : null; };
/* Los dispositivos del canal elegido, en el orden de la cadena. */
function mcuDispositivos(c) { return c ? autoDispositivos(c) : []; }
function mcuDevActual() {
  if (MCU.modo !== 'dev' || !MCU.dev.id) return null;
  return mcuDispositivos(mcuElegido()).find(x => x.dev.id === MCU.dev.id) || null;
}
/* Los mandos de un dispositivo que se pueden mover desde fuera: los mismos que
   se pueden automatizar, sin los escondidos. */
function mcuMandos(bd) {
  if (!bd) return [];
  return (bd.meta.p || []).filter(p => autoAutomatizable(p) && !p.hidden && (!p.siDev || p.siDev(bd.dev))).map(p => autoLaneDeParam(bd.dev, p, bd.grupo));
}
/* El valor que se ENSEÑA: el del carril sonando, si lo tiene, o el guardado.
   La misma regla que los controles de la pantalla (`autoVerPasar`). */
function mcuValor(c, k) {
  if (E && E.playing && c.clips && !arecEscribe(c, k)) { const f = acFuente(E, c, k, E.position(), E.lzU()); if (f) return autoValorLane(f.pts, f.x, autoVerEscalon(c, k)); }
  const pts = c.auto && c.auto[k];
  if (E && E.playing && pts && pts.length && !arecEscribe(c, k)) return autoValorLane(pts, E.position(), autoVerEscalon(c, k));
  return autoEstatico(c, k);
}
/* Lo que mueve el V-pot de la tira i: {c, l} —canal y carril— o null. */
function mcuPot(i) {
  if (MCU.modo === 'dev') {
    const bd = mcuDevActual(); if (!bd) return null;
    const l = mcuMandos(bd)[MCU.dev.pag * MCU_N + i];
    return l ? { c: mcuElegido(), l } : null;
  }
  const c = mcuBanco()[i]; if (!c) return null;
  if (MCU.modo === 'env') {
    if (!c.sends || !(P.returns || [])[MCU.envio]) return null;
    return { c, l: autoLaneDe(c, 'send' + MCU.envio) };
  }
  const l = autoLaneDe(c, 'pan');                 // un VCA no tiene paneo
  return l ? { c, l } : null;
}
function mcuFader(i) {
  if (i === MCU_N) return { c: P.master, l: autoLaneDe(P.master, 'vol') };
  if (MCU.flip) return mcuPot(i);
  const c = mcuBanco()[i];
  return c ? { c, l: autoLaneDe(c, 'vol') } : null;
}
/* lo que el V-pot mueve cuando los faders están cambiados (FLIP): el volumen */
function mcuPotEfectivo(i) {
  if (!MCU.flip) return mcuPot(i);
  const c = mcuBanco()[i];
  return c ? { c, l: autoLaneDe(c, 'vol') } : null;
}
const mcuN01 = (o) => o && o.l ? clamp(1 - o.l.aY(mcuValor(o.c, o.l.k)), 0, 1) : 0;
/* Soltar un fader o pulsar un V-pot cierra el gesto del deshacer en el acto:
   el siguiente movimiento es otro ⌘Z, aunque llegue antes del medio segundo
   con que `mapGesto` junta los mensajes de un mando. */
function mcuCerrarGesto() { MAP_GESTO = ''; clearTimeout(MAP_GESTO_T); }
function mcuPoner(o, n01) {
  if (!o || !o.c || !o.l) return false;
  return mapPonerParam({ k: 'param', canal: mapRef(o.c), lane: o.l.k }, clamp(n01, 0, 1));
}

/* ---------- avisos en la pantalla ---------- */
function mcuAvisar(txt) { MCU.aviso = { txt: String(txt), hasta: performance.now() + MCU_AVISO_MS }; }
function mcuNombreModo() {
  if (MCU.modo === 'env') { const r = (P.returns || [])[MCU.envio]; return T('Envío ') + String.fromCharCode(65 + MCU.envio) + (r ? ' · ' + r.name : ''); }
  if (MCU.modo === 'dev') {
    const bd = mcuDevActual();
    if (!bd) return T('Dispositivos de') + ' ' + (mcuElegido() ? mcuElegido().name : '');
    const n = mcuMandos(bd).length, a = MCU.dev.pag * MCU_N;
    return bd.meta.n + ' · ' + T('mandos') + ' ' + (a + 1) + '-' + Math.min(n, a + MCU_N) + ' / ' + n;
  }
  return T('Paneo');
}
function mcuModo(m, sub) {
  if (m === 'env') {
    const n = (P.returns || []).length;
    if (!n) { mcuAvisar(T('Sin retornos: no hay envíos')); return; }
    if (MCU.modo === 'env') MCU.envio = (MCU.envio + 1) % n;
    MCU.envio = clamp(MCU.envio, 0, n - 1);
  }
  if (m === 'dev') {
    const c = mcuElegido(), ds = mcuDispositivos(c);
    MCU.dev.pag = 0;
    if (sub === 'inst') {
      const bd = ds.find(x => c && x.dev === c.inst);
      if (!bd) { mcuAvisar(T('Esta pista no tiene instrumento')); return; }
      MCU.dev.id = bd.dev.id; MCU.dev.por = 'inst';
    } else if (sub === 'eq') {
      const bd = ds.find(x => MCU_EQS.includes(x.dev.type) && devsDe(c, 'audio').includes(x.dev));
      if (!bd) { mcuAvisar(T('Esta pista no tiene ecualizador')); return; }
      MCU.dev.id = bd.dev.id; MCU.dev.por = 'eq';
    } else { MCU.dev.id = null; MCU.dev.por = null; }
  }
  MCU.modo = m;
  mcuAvisar(mcuNombreModo());
}

/* ---------- lo que llega ---------- */
const mcuRel = v => (v & 0x40 ? -(v & 0x3F) : (v & 0x3F));
function mcuEntrada(d) {
  if (!d || !d.length || !mcuConectada()) return;
  const st = d[0], cmd = st & 0xF0;
  if (st === 0xF0) { if (d[5] !== undefined) MCU.respuesta = d[5]; return; }
  if (cmd === 0xE0) {                             // un fader
    const i = st & 0x0F; if (i > MCU_N) return;
    const v = ((d[2] << 7) | d[1]) / 16383;
    const o = mcuFader(i);
    if (o) mcuPoner(o, v);
    if (MCU.cache) MCU.cache.fad[i] = Math.round(v * 16383);
    return;
  }
  if (cmd === 0xB0) {
    const c = d[1], n = mcuRel(d[2]);
    if (c >= 0x10 && c < 0x10 + MCU_N) { mcuGirar(c - 0x10, n); return; }
    if (c === 0x3C) { mcuRueda(n); return; }
    return;
  }
  /* Una MCU sólo manda notas por el canal 1. Por otro, es el teclado de
     TouchDAWn por MIDI (ver «SUPERFICIE DE CONTROL · TouchDAWn»): a la pista. */
  if ((cmd === 0x90 || cmd === 0x80) && (st & 0x0F) !== 0) { midiAPista('mcu', [st, d[1], d[2]]); return; }
  if (cmd === 0x90 || cmd === 0x80) {
    const nota = d[1], on = cmd === 0x90 && d[2] > 0;
    if (nota >= MCU_NOTA.toque && nota <= MCU_NOTA.toque + MCU_N) {
      const i = nota - MCU_NOTA.toque;
      MCU.toque[i] = on;
      if (!on && MCU.cache) MCU.cache.fad[i] = -1;   // al soltarlo, a donde diga el proyecto
      if (!on) mcuCerrarGesto();
      return;
    }
    if (nota === MCU_NOTA.shift) { MCU.mayus = on; return; }
    if (on) mcuBoton(nota);
  }
}
function mcuGirar(i, n) {
  if (!n) return;
  const o = mcuPotEfectivo(i);
  if (MCU.modo === 'dev' && !MCU.dev.id && !MCU.flip) {
    // en la lista de dispositivos, girar no hace nada: se entra pulsando
    return;
  }
  if (!o || !o.l) return;
  const l = o.l, lista = l.escalon && (l.max - l.min) <= 32;
  const paso = lista ? 1 / Math.max(1, l.max - l.min) : (MCU.mayus ? 1 / 1000 : 1 / 100);
  mcuPoner(o, mcuN01(o) + n * paso);
}
function mcuRueda(n) {
  if (!n || !E) return;
  const paso = MCU.scrub ? 0.25 : 1;
  const des = n * paso * (MCU.mayus ? 0.25 : 1);
  if (MCU.zoom) { if (typeof zoomH === 'function') zoomH(n > 0 ? 1.15 : 1 / 1.15); return; }
  mcuMoverCabezal(des);
}
/* Mover el cabezal: parado, en el acto; sonando, se juntan los pasos de la
   rueda y se salta una vez cuando deja de girar (cada salto replanifica). */
function mcuMoverCabezal(des) {
  const base = E.playing ? (MCU.rueda ? MCU.ruedaDesde : E.position()) : (E.startBeat || 0);
  const nuevo = Math.max(0, base + des);
  if (!E.playing) { E.startBeat = nuevo; setPlayhead(); return; }
  MCU.ruedaDesde = nuevo; MCU.rueda = 1; MCU.ruedaT = performance.now();
}
function mcuRuedaPendiente() {
  if (!MCU.rueda || performance.now() - MCU.ruedaT < 90) return;
  MCU.rueda = 0;
  E.startBeat = MCU.ruedaDesde;
  if (E.playing) play(); else setPlayhead();
}
function mcuSelect(i) {
  const c = mcuBanco()[i]; if (!c) return;
  selectCanal(c);
  if (MCU.modo === 'dev') { MCU.dev.id = null; MCU.dev.pag = 0; }
}
function mcuBoton(nota) {
  const N = MCU_NOTA, b = mcuBanco();
  if (nota < 0x20) {
    const i = nota & 7, c = b[i], que = nota >> 3;
    if (que === 3) { mcuSelect(i); return; }
    if (!c) return;
    if (que === 0) { if (MCU.vista === 'pistas') mapPonerBoton({ canal: mapRef(c), que: 'arm' }, 1); return; }
    mapPonerBoton({ canal: mapRef(c), que: que === 1 ? 'solo' : 'mute' }, 1);
    return;
  }
  if (nota < 0x28) {                              // pulsar un V-pot
    const i = nota - N.vsel;
    if (MCU.modo === 'dev' && !MCU.dev.id && !MCU.flip) {
      const bd = mcuDispositivos(mcuElegido())[i]; if (!bd) return;
      MCU.dev.id = bd.dev.id; MCU.dev.pag = 0; MCU.dev.por = null;
      mcuAvisar(mcuNombreModo());
      return;
    }
    const o = mcuPotEfectivo(i); if (!o || !o.l) return;
    mcuPoner(o, 1 - o.l.aY(o.l.def));
    mcuCerrarGesto();
    return;
  }
  if (nota >= N.f1 && nota < N.f1 + 8) {
    const f = nota - N.f1;
    if (f === 0) mcuModo('pan'); else if (f === 1) mcuModo('env'); else if (f === 2) mcuModo('dev');
    return;
  }
  switch (nota) {
    case N.aPan: mcuModo('pan'); return;
    case N.aSend: mcuModo('env'); return;
    case N.aPlug: mcuModo('dev'); return;
    case N.aInst: mcuModo('dev', 'inst'); return;
    case N.aEq: mcuModo('dev', 'eq'); return;
    case N.bancoI: case N.bancoD: case N.canalI: case N.canalD: {
      const sig = (nota === N.bancoD || nota === N.canalD) ? 1 : -1;
      const ocho = nota === N.bancoI || nota === N.bancoD;
      if (MCU.modo === 'dev' && MCU.dev.id && !ocho) {
        const n = mcuMandos(mcuDevActual()).length;
        MCU.dev.pag = clamp(MCU.dev.pag + sig, 0, Math.max(0, Math.ceil(n / MCU_N) - 1));
        mcuAvisar(mcuNombreModo());
        return;
      }
      const cs = mcuCanales();
      MCU.b0 = clamp(MCU.b0 + sig * (ocho ? MCU_N : 1), 0, Math.max(0, cs.length - MCU_N));
      mcuAvisar((MCU.vista === 'retornos' ? T('Retornos') : T('Pistas')) + ' ' + (MCU.b0 + 1) + '-' + Math.min(cs.length, MCU.b0 + MCU_N));
      renderAll();
      return;
    }
    case N.flip: MCU.flip = !MCU.flip; mcuAvisar(MCU.flip ? T('Faders y V-pots cambiados') : T('Faders: volumen')); return;
    case N.global: MCU.vista = 'pistas'; MCU.b0 = 0; mcuAvisar(T('Pistas')); renderAll(); return;
    case N.vAux:
      if (!(P.returns || []).length) { mcuAvisar(T('Sin retornos')); return; }
      MCU.vista = 'retornos'; MCU.b0 = 0; mcuAvisar(T('Retornos')); renderAll(); return;
    case N.nombreValor: MCU.nombres = !MCU.nombres; return;
    case N.smpte: MCU.tiempo = MCU.tiempo === 'compases' ? 'reloj' : 'compases'; return;
    case N.play: if (!(E && E.playing)) play(); return;
    case N.stop: stop(); return;
    case N.record: toggleRec(); return;
    case N.cycle: { const bt = $('#bLoop'); if (bt) bt.click(); return; }
    case N.click: { const bt = $('#bMet'); if (bt) bt.click(); return; }
    case N.drop: pinchazoConmutar('ent'); return;
    case N.replace: pinchazoConmutar('sal'); return;
    case N.rew: case N.ff: mcuMoverCabezal((nota === N.ff ? 1 : -1) * (barraEn(E.playing ? E.position() : (E.startBeat || 0)).n || 4)); return;
    case N.izq: case N.der:
      if (MCU.zoom) { if (typeof zoomH === 'function') zoomH(nota === N.der ? 1.25 : 0.8); return; }
      mcuMoverCabezal(nota === N.der ? 1 : -1); return;
    case N.arriba: case N.abajo: {
      if (MCU.zoom) { if (typeof zoomV === 'function') zoomV(nota === N.arriba ? 1.15 : 1 / 1.15); return; }
      const n = P.tracks.length; if (!n) return;
      const i = clamp((V.selKind === 'trk' ? V.selTrack : 0) + (nota === N.abajo ? 1 : -1), 0, n - 1);
      selectChannel('trk', i);
      if (MCU.modo === 'dev') { MCU.dev.id = null; MCU.dev.pag = 0; }
      return;
    }
    case N.zoom: MCU.zoom = !MCU.zoom; return;
    case N.scrub: MCU.scrub = !MCU.scrub; return;
    case N.save: guardarDondeEsta(); return;
    case N.undo: MCU.mayus ? H.redo() : H.undo(); return;
    case N.soloG: {
      const hay = P.tracks.concat(P.returns || []).filter(c => c.solo);
      if (!hay.length) return;
      H.push(); hay.forEach(c => { c.solo = false; }); E.applyMix(); renderAll();
      return;
    }
    case N.latch: case N.write: case N.touch: if (!AREC.armado) arecConmutar(); return;
    case N.read: if (AREC.armado) arecConmutar(); return;
  }
}

/* ---------- lo que se le manda ---------- */
/* El texto de la pantalla: sin acentos —la pantalla es ASCII— y a medida. */
function mcuAscii(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/·/g, '.').replace(/[−–—]/g, '-').replace(/[^\x20-\x7E]/g, '?');
}
/* Un nombre en seis letras: sin espacios y, si sigue sin caber, sin las
   vocales de detrás de las tres primeras letras, empezando por el final
   —«Volumen» → «Volumn», «Voz principal» → «Vozprn»—. */
function mcuCorto(s, n) {
  n = n || 6;
  let t = mcuAscii(s).trim();
  if (t.length <= n) return t;
  t = t.replace(/\s+/g, '');
  if (t.length <= n) return t;
  const ch = t.split('');
  for (let k = ch.length - 1; k > 2 && ch.length > n; k--) if (/[aeiou]/.test(ch[k])) ch.splice(k, 1);
  return ch.join('').slice(0, n);
}
const mcuCelda = (s) => { const t = mcuCorto(s, 6); const p = Math.floor((6 - t.length) / 2); return (' '.repeat(p) + t).padEnd(7, ' '); };
function mcuTextoValor(o) {
  if (!o || !o.l) return '';
  const v = mcuValor(o.c, o.l.k);
  const s = o.l.fmt(v);
  return o.l.k === 'vol' ? (v <= MTR_BOT + 1e-6 ? '-inf' : s) : s;
}
function mcuLineas() {
  const b = mcuBanco();
  let arriba = '', abajo = '';
  const listaDev = MCU.modo === 'dev' && !MCU.dev.id;
  const ds = listaDev ? mcuDispositivos(mcuElegido()) : null;
  const bd = MCU.modo === 'dev' ? mcuDevActual() : null;
  const mandos = bd ? mcuMandos(bd) : null;
  for (let i = 0; i < MCU_N; i++) {
    let n1 = '', n2 = '';
    if (listaDev) {
      const x = ds[i];
      if (x) { n1 = x.meta.n; n2 = x.dev.on === false ? 'OFF' : 'ON'; }
    } else if (bd) {
      const l = mandos[MCU.dev.pag * MCU_N + i];
      if (l) { n1 = T(l.n); n2 = mcuTextoValor({ c: mcuElegido(), l }); }
    } else if (b[i]) {
      n1 = b[i].name;
      n2 = mcuTextoValor(mcuPot(i));
    }
    if (MCU.nombres && b[i]) n2 = mcuTextoValor({ c: b[i], l: autoLaneDe(b[i], 'vol') });
    if (MCU.flip && b[i] && !MCU.nombres) n2 = mcuTextoValor(mcuPotEfectivo(i));
    arriba += mcuCelda(n1); abajo += mcuCelda(n2);
  }
  if (MCU.aviso && performance.now() < MCU.aviso.hasta) arriba = mcuAscii(MCU.aviso.txt).slice(0, MCU_LCD).padEnd(MCU_LCD, ' ');
  else MCU.aviso = null;
  return [arriba, abajo];
}
/* El reloj de siete segmentos: diez cifras, de izquierda a derecha, y dónde
   va el punto. En compases, compás (3) · pulso (2) · semicorchea (2) ·
   tic (3, de 240); en minutos, horas (3) · minutos · segundos · milésimas. */
function mcuReloj() {
  const b = E ? (E.playing ? E.position() : (E.startBeat || 0)) : 0;
  let t, puntos;
  if (MCU.tiempo === 'reloj') {
    const s = Math.max(0, tempoB2S(b));
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, se = Math.floor(s) % 60, ms = Math.floor((s % 1) * 1000);
    t = String(h).padStart(3, ' ') + String(m).padStart(2, '0') + String(se).padStart(2, '0') + String(ms).padStart(3, '0');
  } else {
    const r = barraEn(Math.max(0, b)), pul = Math.floor(r.pulso + 1e-9), fr = (r.pulso - pul) * 4;
    const sc = Math.floor(fr + 1e-9), tic = Math.floor((fr - sc) * 240);
    t = String(r.bar + 1).padStart(3, ' ').slice(-3) + String(pul + 1).padStart(2, ' ') + String(sc + 1).padStart(2, '0') + String(tic).padStart(3, '0');
  }
  puntos = [2, 4, 6];
  return { t, puntos };
}
const mcuSiete = ch => {
  const c = ch.toUpperCase().charCodeAt(0);
  return c >= 0x40 && c <= 0x5F ? c - 0x40 : c >= 0x20 && c <= 0x3F ? c : 0x20;
};
function mcuAsignacion() {
  if (MCU.modo === 'env') return 'E' + String.fromCharCode(65 + MCU.envio);
  if (MCU.modo === 'dev') return MCU.dev.id ? 'P' + Math.min(9, MCU.dev.pag + 1) : 'DE';
  return 'PN';
}
/* El nivel de un medidor, con la escala de Ardour para la MCU: de −70 a +6 dB
   en trece segmentos, más fina arriba. */
function mcuNivel(db) {
  let d;
  if (!(db > -70)) d = 0;
  else if (db < -60) d = (db + 70) * 0.25;
  else if (db < -50) d = (db + 60) * 0.5 + 2.5;
  else if (db < -40) d = (db + 50) * 0.75 + 7.5;
  else if (db < -30) d = (db + 40) * 1.5 + 15;
  else if (db < -20) d = (db + 30) * 2 + 30;
  else if (db < 6) d = (db + 20) * 2.5 + 50;
  else d = 115;
  return { seg: Math.min(12, Math.round(d / 115 * 13)), sat: d > 100 };
}
/* Lo que deberían enseñar las luces ahora: [nota, encendida]. */
function mcuLuces() {
  const N = MCU_NOTA, b = mcuBanco(), out = [];
  const elegido = mcuElegido();
  for (let i = 0; i < MCU_N; i++) {
    const c = b[i];
    out.push([N.rec + i, !!(c && MCU.vista === 'pistas' && c.arm)]);
    out.push([N.solo + i, !!(c && c.solo)]);
    out.push([N.mute + i, !!(c && c.mute)]);
    out.push([N.sel + i, !!(c && c === elegido)]);
  }
  const dev = MCU.modo === 'dev';
  out.push([N.aPan, MCU.modo === 'pan'], [N.aSend, MCU.modo === 'env'], [N.aPlug, dev && !MCU.dev.por],
    [N.aInst, dev && MCU.dev.por === 'inst'], [N.aEq, dev && MCU.dev.por === 'eq'], [N.aTrack, false]);
  out.push([N.f1, MCU.modo === 'pan'], [N.f1 + 1, MCU.modo === 'env'], [N.f1 + 2, dev]);
  out.push([N.flip, MCU.flip], [N.global, MCU.vista === 'pistas'], [N.vAux, MCU.vista === 'retornos'],
    [N.nombreValor, MCU.nombres], [N.ledSmpte, MCU.tiempo === 'reloj'], [N.ledBeats, MCU.tiempo === 'compases'],
    [N.ledSolo, P.tracks.concat(P.returns || []).some(c => c.solo)]);
  const vivo = !!(E && E.playing);
  out.push([N.play, vivo], [N.stop, !vivo], [N.record, !!V.rec], [N.cycle, !!(P.loop && P.loop.on)],
    [N.click, !!P._met], [N.drop, !!(P.punch && P.punch.ent)], [N.replace, !!(P.punch && P.punch.sal)],
    [N.latch, !!AREC.armado], [N.read, !AREC.armado], [N.zoom, MCU.zoom], [N.scrub, MCU.scrub]);
  return out;
}
/* En cada fotograma: lo que ha cambiado, y sólo eso. */
function mcuPintar() {
  if (!mcuConectada() || !MCU.cache) return;
  mcuRuedaPendiente();
  const C = MCU.cache;
  // luces
  mcuLuces().forEach(([n, on]) => {
    const v = on ? 0x7F : 0;
    if (C.leds.get(n) !== v) { C.leds.set(n, v); mcuMandar([0x90, n, v]); }
  });
  // faders, salvo los que tiene la mano
  for (let i = 0; i <= MCU_N; i++) {
    if (MCU.toque[i]) continue;
    const o = mcuFader(i);
    const v = o ? Math.round(mcuN01(o) * 16383) : 0;
    if (C.fad[i] !== v) { C.fad[i] = v; mcuMandar([0xE0 | i, v & 0x7F, (v >> 7) & 0x7F]); }
  }
  // anillos
  for (let i = 0; i < MCU_N; i++) {
    const o = MCU.modo === 'dev' && !MCU.dev.id && !MCU.flip ? null : mcuPotEfectivo(i);
    let v = 0;
    if (o && o.l) {
      const n = mcuN01(o), l = o.l;
      const pos = 1 + Math.round(n * 10);
      const modo = l.k === 'pan' ? 0 : (l.escalon && (l.max - l.min) <= 32) ? 0 : (l.min < 0 && l.max > 0) ? 1 : 2;
      v = (modo << 4) | pos;
      if (l.k === 'pan' && Math.abs(mcuValor(o.c, 'pan')) < 1e-3) v |= 0x40;
    }
    if (C.anillo[i] !== v) { C.anillo[i] = v; mcuMandar([0xB0, 0x30 + i, v]); }
  }
  // pantalla: celda a celda
  if (MCU.sysex) {
    const [l1, l2] = mcuLineas();
    [l1, l2].forEach((txt, f) => {
      for (let i = 0; i < MCU_LCD; i += 7) {
        const trozo = txt.slice(i, i + 7);
        if (C.lcd[f][i] !== trozo) {
          C.lcd[f][i] = trozo;
          mcuSysex([0x12, f * 0x38 + i].concat([...trozo].map(ch => ch.charCodeAt(0) & 0x7F)));
        }
      }
    });
  }
  // relojes
  const r = mcuReloj();
  for (let k = 0; k < 10; k++) {
    const v = mcuSiete(r.t[k]) | (r.puntos.includes(k) ? 0x40 : 0);
    if (C.seg[k] !== v) { C.seg[k] = v; mcuMandar([0xB0, 0x49 - k, v]); }
  }
  const a = mcuAsignacion();
  [0, 1].forEach(k => {
    const v = mcuSiete(a[k] || ' ');
    if (C.asig[k] !== v) { C.asig[k] = v; mcuMandar([0xB0, k ? 0x4A : 0x4B, v]); }
  });
  // medidores: sólo sonando —en la MCU Pro van en la pantalla, encima de los nombres—
  const vivo = !!(E && E.playing);
  if (C.medOn !== vivo) {
    C.medOn = vivo;
    for (let i = 0; i < MCU_N; i++) mcuSysex([0x20, i, vivo ? 0x07 : 0x00]);
    if (!vivo) for (let i = 0; i < MCU_N; i++) { C.med[i] = -1; if (C.sat[i]) { C.sat[i] = false; mcuMandar([0xD0, (i << 4) | 0x0F]); } }
  }
  if (vivo) {
    const ahora = performance.now(), refresco = ahora - MCU.ultMed > 250;
    if (refresco) MCU.ultMed = ahora;
    const b = mcuBanco();
    for (let i = 0; i < MCU_N; i++) {
      const c = b[i];
      const m = mcuNivel(c && c._dbAhora != null ? c._dbAhora : -99);
      if (m.seg !== C.med[i] || (refresco && m.seg > 0)) { C.med[i] = m.seg; mcuMandar([0xD0, (i << 4) | m.seg]); }
      if (m.sat && !C.sat[i]) { C.sat[i] = true; mcuMandar([0xD0, (i << 4) | 0x0E]); }
    }
  }
}

})(); // ── fin de los nombres propios
