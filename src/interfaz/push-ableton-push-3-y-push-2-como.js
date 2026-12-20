/* ============================================================================
   PUSH · Ableton Push 3 y Push 2 como superficie de control
   Pedido por Lord Labsubs el 18-oct-2026: cambiar de pista, el mezclador, el
   Lanzador, tocar instrumentos y los mandos de los dispositivos desde su Push 3
   (y, con el mismo código, un Push 2). Diseño, decisiones y lo medido con su
   aparato, en `claude/push.md`. Lo que eligió:
     · MPE: desde el 31-oct-2026 cada pad del Push 3 es una nota MPE por su
       canal, con su inflexión, su presión y su deslizamiento (CC 74), y llega
       así al instrumento (ver EXPRESIÓN POR NOTA). Al que no la entiende,
       `midiAPista` le pliega la presión —la mayor de las notas pulsadas, como
       presión de canal— y no le pasa ni la inflexión ni el deslizamiento: era
       el MPE PLEGADO que eligió Lord Labsubs el 18-oct-2026. Desde el
       6-dic-2026, el MPE DE VERDAD: la inflexión de pad en pad, en el Rango
       MPE del instrumento, y los ajustes de la expresión del Push 3 en Setup
       (ver «PUSH · el MPE de verdad del Push 3», más abajo).
     · La TIRA TÁCTIL es la rueda de tono del instrumento; la RUEDA del Push 3
       mueve el cabezal; el BANCO del Push sigue a la pista seleccionada; el
       botón USER suelta el Push —para Live— y lo vuelve a tomar.
     · La PANTALLA va por WebUSB, siempre con los colores de Noche, con Setup
       para el brillo (ver «PUSH · la pantalla», más abajo).
     · El SECUENCIADOR POR PASOS, REPEAT y CLIP, en «PUSH · el secuenciador por
       pasos, Repeat y el modo Clip»; ADD, HOT SWAP y BROWSE, y el máster y los
       retornos en el banco, en «PUSH · el navegador»; el MPE de verdad, en
       «PUSH · el MPE de verdad del Push 3».
   EL PROTOCOLO (el del manual del Push 2, que el Push 3 conserva; comprobado
   con su Push 3 el 18-oct-2026 con una página de prueba):
     · Puertos: «… User Port» (lo nuestro), «… Live Port» (el de Live) y, en
       el Push 3, «… External Port» (su MIDI de cinco pines, que sigue siendo un
       puerto más). En Windows el de usuario se llama «MIDIIN2/MIDIOUT2 (…)».
     · SysEx F0 00 21 1D 01 01 <orden> … F7. 0A 01 pone el modo usuario —sin
       él el Push habla por el puerto de Live— y 0A 00 lo devuelve a Live. 03
       escribe una entrada de la paleta (índice, y rojo, verde, azul y blanco
       en 7 + 1 bits) y 05 la vuelve a aplicar.
     · Pads: notas 36-99, de abajo a la izquierda a arriba a la derecha. En el
       Push 3 llegan en MPE —cada nota por su canal, 2-16, con su presión de
       canal, su inflexión y su CC 74—; el Push 2, por el canal 1. Su luz: la
       misma nota por el canal 1 con el índice de paleta como velocidad; por
       los canales 7-11 late y por los 12-16 parpadea (de 1/24 a 1/2), al
       tempo del reloj MIDI que se le mande.
     · Botones: CC por el canal 1, 127 al pulsar y 0 al soltar; su luz, el
       mismo CC con el índice (los de color) o el brillo (los blancos).
     · Encoders: CC 71-78, 79 el del máster, 14 el de tempo y 15 el de swing,
       relativos (1-63 a la derecha, 65-127 a la izquierda); tocarlos, las
       notas 0-10. Rueda (Push 3): CC 70, relativa. Tira: inflexión del canal
       1 y su toque, la nota 12.
   LO QUE HACE CADA COSA, en el artículo «Push» de la guía. Dos ejes, como
   en Live: los PADS (Session = Lanzador, Note = tocar, en escala o en batería
   según el instrumento) y los ENCODERS (Mix = volumen, paneo y envíos por
   pestañas; Device = ocho mandos por página). Las dos filas de botones de la
   pantalla: la de abajo elige pista siempre; la de arriba es la del modo.
   CÓMO SE CUENTA: es el tercer usuario de lo que ya hacían la Superficie de
   Control y el Launchpad. Los mandos van por `mcuPoner` → `mapPonerParam`
   (se ven, se graban con la automatización armada, se deshacen por gesto, y
   tocar un encoder abre el gesto y soltarlo lo cierra); los valores, por
   `mcuValor`; los dispositivos y sus mandos, por `mcuDispositivos` y
   `mcuMandos`; el Lanzador, por `lzLanzar` y compañía; las notas, por
   `midiAPista`, la misma puerta que un teclado: a la pista armada o, si no
   hay, a la seleccionada, y se graban igual. Lo que se le manda se calcula
   en cada fotograma (`pushEstado`) y sólo sale lo que cambia (`PUSH.cache`).
   Y SU LÍMITE: se ha medido con un Push SIMULADO (`probar_push`). Qué botones
   son de color y cuáles blancos, el orden de los botones de escena, la
   velocidad de los encoders y la presión de cada pad sólo los confirma Lord
   Labsubs con el aparato delante.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pushGuardar, pushActivo, pushDetectar, pushEsSuyo, pushMandar, pushSysex, pushPaleta, pushApagar, pushSoltar, pushBuscar, pushUsar, pushSeguirSeleccion, pushBanco, pushEnBanco, pushElegir, pushPistaTocar, pushCanalDev, pushDevActual, pushTabs, pushEnc, pushAvisar, pushCerrarGesto, pushPasoDeshacer, pushEntrada, pushGirar, pushPonerTempo, pushPadsDe, pushModoTocar, pushNotaBateria, pushPad, pushPresion, pushSoltarNotas, pushPadLanzador, pushBoton, pushPadsModo, pushColorDe, pushGolpes, pushReloj, pushPintar, pushPantallaLista, pushNoche, pushPantallaBuscar, pushPantallaPedir, pushPantallaCerrar, pushPantallaModelo, pushPantallaLienzo, pushRecortar, pushPantallaDibujar, pushPantallaNegro, pushPantallaSaturar, pushPantallaCodificar, pushPantallaMandar, pushPantallaPintar, pushSetupGirar, pushMpeEntiende, pushMpeInflOn, pushMpeAlDia, pushMpeSoltar, pushInflSemis, pushInflMandar, pushInflexion, pushMpeNota, pushMpeFin, pushMpeGirar, pushMpeModelo });
Object.defineProperties(globalThis, { PUSH_N: { get: () => PUSH_N, enumerable: true, configurable: true }, PUSH_CC: { get: () => PUSH_CC, enumerable: true, configurable: true }, PUSH_COL: { get: () => PUSH_COL, enumerable: true, configurable: true }, PUSH_LATE: { get: () => PUSH_LATE, enumerable: true, configurable: true }, PUSH_PARPADEA: { get: () => PUSH_PARPADEA, enumerable: true, configurable: true }, PUSH_AJ: { get: () => PUSH_AJ, set: v => { PUSH_AJ = v; }, enumerable: true, configurable: true }, PUSH: { get: () => PUSH, enumerable: true, configurable: true }, pushConectado: { get: () => pushConectado, set: v => { pushConectado = v; }, enumerable: true, configurable: true }, pushXY: { get: () => pushXY, enumerable: true, configurable: true }, PUSH_ANILLO: { get: () => PUSH_ANILLO, enumerable: true, configurable: true }, PUSH_USB: { get: () => PUSH_USB, enumerable: true, configurable: true }, PUSH_PW: { get: () => PUSH_PW, enumerable: true, configurable: true }, PUSH_CAB: { get: () => PUSH_CAB, enumerable: true, configurable: true }, PUSH_TROZO: { get: () => PUSH_TROZO, enumerable: true, configurable: true }, PUSH_REFRESCO: { get: () => PUSH_REFRESCO, enumerable: true, configurable: true }, PUSH_MIN_MS: { get: () => PUSH_MIN_MS, enumerable: true, configurable: true }, PANT: { get: () => PANT, enumerable: true, configurable: true }, pushUsbFiltros: { get: () => pushUsbFiltros, enumerable: true, configurable: true }, pushUsbEsPush: { get: () => pushUsbEsPush, enumerable: true, configurable: true }, pushColFam: { get: () => pushColFam, enumerable: true, configurable: true }, pushCifra: { get: () => pushCifra, enumerable: true, configurable: true }, pushR3: { get: () => pushR3, enumerable: true, configurable: true }, pushColorPant: { get: () => pushColorPant, enumerable: true, configurable: true }, pushLuces: { get: () => pushLuces, enumerable: true, configurable: true }, PUSH_PAD_INFL: { get: () => PUSH_PAD_INFL, enumerable: true, configurable: true }, PUSH_ANCHOS: { get: () => PUSH_ANCHOS, enumerable: true, configurable: true }, PUSH_ALTOS: { get: () => PUSH_ALTOS, enumerable: true, configurable: true }, PUSH_EXPR: { get: () => PUSH_EXPR, enumerable: true, configurable: true }, PUSH_MPE: { get: () => PUSH_MPE, enumerable: true, configurable: true } });
const PUSH_SX = [0xF0, 0x00, 0x21, 0x1D, 0x01, 0x01];
const PUSH_N = 8;
/* Los encoders: índice 0-7 los de la pantalla, 8 el del máster, 9 el de swing
   y 10 el de tempo. Sus toques son las notas con ese mismo número. */
const PUSH_ENC = { 71: 0, 72: 1, 73: 2, 74: 3, 75: 4, 76: 5, 77: 6, 78: 7, 79: 8, 15: 9, 14: 10 };
const PUSH_CC = {
  tap: 3, metro: 9, abajo0: 20, master: 28, add: 32, swap: 33, addDev: 52, browse: 111, stopClip: 29, setup: 30, layout: 31,
  escena0: 36, izq: 44, der: 45, arriba: 46, abaj: 47, select: 48, shift: 49, note: 50, session: 51,
  octMenos: 54, octMas: 55, repeat: 56, accent: 57, scales: 58, user: 59, mute: 60, solo: 61,
  pagIzq: 62, pagDer: 63, rueda: 70, save: 82, lock: 83, play: 85, record: 86, duplicate: 88,
  automate: 89, capture: 65, arriba0: 102, device: 110, mix: 112, clip: 113, quantize: 116, double: 117, delete: 118, undo: 119,
  sesPant: 34, centro: 91, ruedaIzq: 93, ruedaPulsar: 94, ruedaDer: 95   // la sesión en la pantalla (PUSH · el Lanzador en la pantalla)
};
/* LA PALETA. Se escribe al conectar: los diez colores de pista de DAWning
   (los de Noche, que es como se guardan) a tope y apagados, y los de estado.
   Literales a propósito: son colores de unos LED, no de la interfaz, y no
   cambian con el tema (como `LP_PAL` del Launchpad). */
const PUSH_TENUE = 0.22;
/* Un LED no pinta como una pantalla: el mismo RGB sale lavado, y más si se
   enciende el LED blanco del pad. Así que cada canal, respecto al mayor, va
   con una curva (`PUSH_GAMMA`), que deja el tono y quita el blanco, y el LED
   blanco sólo se enciende en los grises. Lo devuelve como [r, g, b, w]. */
const PUSH_GAMMA = 2.2;
function pushIntenso(rgb) {
  const m = Math.max(...rgb), n = Math.min(...rgb);
  if (m <= 0) return [0, 0, 0, 0];
  if (m - n <= m * 0.12) return [...rgb, (rgb[0] + rgb[1] + rgb[2]) / 3];
  return [...rgb.map(v => m * (v / m) ** PUSH_GAMMA), 0];
}
const PUSH_COL = {
  verde: 21, verdeT: 22, rojo: 23, rojoT: 24, ambar: 25, ambarT: 26, blanco: 27, blancoT: 28,
  gris: 29, drum: 30, drumT: 31, cian: 32, cianT: 33, grisC: 34, vel0: 40
};
const PUSH_RGB = {
  21: [0, 255, 40], 22: [0, 46, 8], 23: [255, 0, 0], 24: [56, 0, 0], 25: [232, 106, 51], 26: [52, 24, 11],
  27: [255, 255, 255], 28: [44, 44, 44], 29: [16, 16, 16], 30: [56, 191, 128], 31: [12, 42, 28],
  32: [71, 180, 201], 33: [16, 40, 44], 34: [86, 86, 86]
};
/* Las 16 velocidades del secuenciador de batería: el verde de la caja, de tenue a lleno. */
for (let k = 0; k < 16; k++) PUSH_RGB[40 + k] = [56, 191, 128].map(v => Math.round(v * (0.1 + 0.9 * k / 15)));
/* Los botones blancos: el valor es el brillo. */
const PUSH_BL = { off: 0, tenue: 16, on: 127 };
/* Animación de un pad por el canal de la nota (manual del Push 2): 10 late a
   1/4 y 14 parpadea a 1/8. */
const PUSH_LATE = 0x99, PUSH_PARPADEA = 0x9D;

/* Los ajustes son de la máquina, como los de la Superficie de Control. */
let PUSH_AJ = { on: true, luces: 1, pantalla: 1 };
try { PUSH_AJ = Object.assign(PUSH_AJ, JSON.parse(localStorage.getItem('dawning.push') || '{}')); } catch (e) { globalThis.calla?.(e) }
function pushGuardar() { try { localStorage.setItem('dawning.push', JSON.stringify(PUSH_AJ)); } catch (e) { globalThis.calla?.(e) } }

const PUSH = {
  entrada: null, salida: null, live: null, modelo: 0, nombre: '', sysex: false, oir: null, oirLive: null,
  suelto: false, cache: null,
  pads: 'tocar', enc: 'mix', paso: null, tab: 0,   // al conectarlo, Note y Mix
  dev: { id: null, pag: 0, lista0: 0, lock: null },
  c0: 0, s0: 0, selVisto: -1, sesSel: null, sesV: null,
  mant: {}, uso: {}, mayus: false,
  oct: 0, enTono: true, acento: false, l64: false, banco: 0,
  toque: new Array(11).fill(false), acum: new Array(11).fill(0),
  vivas: new Map(), pres: new Map(), presMax: 0, pulsados: new Map(),
  reloj: 0, relojT: 0, taps: [], gestoT: 0, aviso: null
};
/* Funciones y no constantes: `padGolpe` las llama y vive mucho más arriba. */
function pushConectado() { return !!(PUSH.salida && PUSH.entrada); }
function pushActivo() { return pushConectado() && !PUSH.suelto; }

/* ---------- los puertos ---------- */
const pushEsPush = n => /ableton push ?[23]\b/i.test(n);
const pushEsUser = n => /user/i.test(n) || /^midi(in|out)2 \(/i.test(n);
const pushEsExt = n => /external/i.test(n);
const pushModeloDe = n => /push ?3/i.test(n) ? 3 : /push ?2/i.test(n) ? 2 : 0;
function pushDetectar(acc) {
  if (!acc) return null;
  const outs = [...acc.outputs.values()], ins = [...acc.inputs.values()];
  const user = p => pushEsPush(p.name) && pushEsUser(p.name);
  const o = outs.find(user), i = ins.find(user);
  if (!o || !i) return null;
  const m = pushModeloDe(o.name);
  const live = ins.find(p => pushEsPush(p.name) && !pushEsUser(p.name) && !pushEsExt(p.name) && pushModeloDe(p.name) === m) || null;
  return { entrada: i, salida: o, live, modelo: m };
}
/* Lo que llega del Push no es una nota para la pista armada ni un mando para
   el mapeo: ni por su puerto de usuario ni por el de Live —ése es de Live, y
   aquí sólo se le escucha el botón USER para volver a tomarlo—. El External,
   sí: es un puerto MIDI más. */
function pushEsSuyo(i) {
  if (!i || !pushConectado()) return false;
  const es = p => p && (i === p || i.id === p.id || i.name === p.name);
  return es(PUSH.entrada) || es(PUSH.live);
}
function pushMandar(b) { if (!PUSH.salida) return; try { PUSH.salida.send(b); } catch (e) { globalThis.calla?.(e) } }
function pushSysex(cuerpo) { if (PUSH.sysex) pushMandar(PUSH_SX.concat(cuerpo, [0xF7])); }
function pushPaleta() {
  /* Con el brillo de LUCES de Setup. */
  const q = pushLuces();
  const pon = (i, rgb) => {
    const [r, g, b, w] = pushIntenso(rgb).map(v => clamp(Math.round(v * q), 0, 255));
    pushSysex([0x03, i, r & 127, r >> 7, g & 127, g >> 7, b & 127, b >> 7, w & 127, w >> 7]);
  };
  TRACK_COLORS.forEach((hex, k) => {
    const c = [1, 3, 5].map(j => parseInt(hex.substr(j, 2), 16));
    pon(1 + k, c); pon(11 + k, c.map(v => v * PUSH_TENUE));
  });
  Object.keys(PUSH_RGB).forEach(i => pon(+i, PUSH_RGB[i]));
  pushSysex([0x05]);
}
/* Tomarlo: modo usuario, la paleta y todo por pintar. */
function pushTomar() {
  PUSH.suelto = false;
  pushSysex([0x0A, 0x01]);
  pushPaleta();
  pushMpeTomar();                                  // los ajustes de su MPE (Push 3)
  PUSH.cache = { pads: new Map(), cc: new Map() };
  PUSH.mant = {}; PUSH.uso = {}; PUSH.mayus = false; PUSH.toque.fill(false); PUSH.acum.fill(0);
  if (typeof invalidar === 'function') invalidar('lanz');
  if (typeof renderAll === 'function') renderAll();
  pushPantallaBuscar();
}
/* Apagar lo que luce y devolvérselo a Live. Un Push se queda enseñando lo
   último que se le dijo. */
function pushApagar() {
  if (!PUSH.salida) return;
  pushSoltarNotas();
  for (let n = 36; n <= 99; n++) pushMandar([0x90, n, 0]);
  Object.values(PUSH_CC).forEach(c => pushMandar([0xB0, c, 0]));
  for (let i = 0; i < PUSH_N; i++) { pushMandar([0xB0, PUSH_CC.abajo0 + i, 0]); pushMandar([0xB0, PUSH_CC.arriba0 + i, 0]); pushMandar([0xB0, PUSH_CC.escena0 + i, 0]); }
  pushMpeSoltar();                                 // su MPE, como viene de fábrica
  pushSysex([0x0A, 0x00]);
}
function pushConectar(d, sysex) {
  pushDesconectar(true);
  PUSH.entrada = d.entrada; PUSH.salida = d.salida; PUSH.live = d.live; PUSH.modelo = d.modelo;
  PUSH.nombre = 'Push ' + (d.modelo || ''); PUSH.sysex = !!sysex;
  PUSH.oir = ev => { MIDI_GOLPE = midiGolpe(ev); try { pushEntrada(ev.data); } finally { MIDI_GOLPE = null; } };   // MIDI · LA MARCA DE CADA GOLPE
  PUSH.oirLive = ev => { const x = ev.data; if (PUSH.suelto && (x[0] & 0xF0) === 0xB0 && x[1] === PUSH_CC.user && x[2] > 0) pushTomar(); };
  try { d.entrada.addEventListener('midimessage', PUSH.oir); } catch (e) { globalThis.calla?.(e) }
  if (d.live) { try { d.live.addEventListener('midimessage', PUSH.oirLive); } catch (e) { globalThis.calla?.(e) } }
  pushTomar();
}
function pushDesconectar(callado) {
  if (!PUSH.salida && !PUSH.entrada) return;
  pushPantallaCerrar(true);
  if (!PUSH.suelto) pushApagar();
  if (PUSH.entrada && PUSH.oir) { try { PUSH.entrada.removeEventListener('midimessage', PUSH.oir); } catch (e) { globalThis.calla?.(e) } }
  if (PUSH.live && PUSH.oirLive) { try { PUSH.live.removeEventListener('midimessage', PUSH.oirLive); } catch (e) { globalThis.calla?.(e) } }
  PUSH.entrada = null; PUSH.salida = null; PUSH.live = null; PUSH.oir = null; PUSH.oirLive = null; PUSH.cache = null; PUSH.suelto = false;
  if (typeof renderAll === 'function') renderAll();
  if (!callado) toast(T('Push desconectado'));
}
/* USER: soltarlo para Live y volver a tomarlo. Suelto, sólo se le escucha el
   botón USER, que entonces llega por el puerto de Live. */
function pushSoltar() {
  if (!pushConectado()) return;
  if (PUSH.suelto) { pushTomar(); toast(T('Push: lo vuelve a usar DAWning')); return; }
  pushPantallaCerrar(true);
  pushApagar();
  PUSH.suelto = true; PUSH.cache = null;
  invalidar('lanz'); renderAll();
  toast(T('Push suelto: lo puede usar Live. Pulsa USER para volver a tomarlo.'), 5000);
}
let PUSH_BUSCANDO = false;
async function pushBuscar() {
  if (PUSH_BUSCANDO) return;
  if (!PUSH_AJ.on || typeof MIDI_ACC === 'undefined' || !MIDI_ACC) { if (pushConectado()) pushDesconectar(); return; }
  const d = pushDetectar(MIDI_ACC);
  if (!d) { if (pushConectado()) pushDesconectar(); return; }
  if (pushConectado() && PUSH.salida.name === d.salida.name && PUSH.entrada.name === d.entrada.name) return;
  /* El modo usuario y la paleta van por SysEx: sin él, el Push se queda en el
     modo de Live y no se le puede usar. */
  let acc = MIDI_ACC, sysex = false;
  PUSH_BUSCANDO = true;
  try { acc = await navigator.requestMIDIAccess({ sysex: true }); sysex = true; } catch (e) { acc = MIDI_ACC; }
  PUSH_BUSCANDO = false;
  if (!sysex) { toast(T('El Push necesita el permiso de SysEx de MIDI para usarse'), 7000); return; }
  const d2 = pushDetectar(acc) || d;
  pushConectar(d2, sysex);
  toast(T('Push conectado: {x}').replace('{x}', PUSH.nombre), 3500);
}
function pushUsar(on) {
  PUSH_AJ.on = !!on; pushGuardar();
  if (on) pushBuscar(); else pushDesconectar();
}
addEventListener('beforeunload', () => pushDesconectar(true));

/* ---------- qué hay en el Push ---------- */
/* El banco: ocho pistas seguidas desde `c0`, que sigue a la pista
   seleccionada —si se sale del banco, el banco se corre lo justo—. */
function pushSeguirSeleccion() {
  /* Los canales del Push: pistas, retornos y máster (ver «PUSH · el navegador»). */
  const n = pushCanales().length;
  PUSH.c0 = clamp(PUSH.c0, 0, Math.max(0, n - PUSH_N));
  const s = pushIdxSel(), firma = V.selKind + ':' + s;
  if (firma === PUSH.selVisto) return;
  PUSH.selVisto = firma;
  pushBatAlElegir();
  const antes = PUSH.c0;
  if (s < PUSH.c0) PUSH.c0 = s;
  else if (s >= PUSH.c0 + PUSH_N) PUSH.c0 = s - PUSH_N + 1;
  PUSH.c0 = clamp(PUSH.c0, 0, Math.max(0, n - PUSH_N));
  if (PUSH.dev.lock == null) { PUSH.dev.id = null; PUSH.dev.pag = 0; PUSH.dev.lista0 = 0; }
  if (antes !== PUSH.c0) { invalidar('lanz'); renderAll(); }
}
function pushBanco() { return pushCanales().slice(PUSH.c0, PUSH.c0 + PUSH_N); }
/* ¿está esta pista en el Push? Lo usan la cabecera y la tira. */
function pushEnBanco(t) { return !!(pushActivo() && t && pushBanco().includes(t)); }
function pushElegir(k) {
  const cs = pushCanales();
  selectCanal(cs[clamp(k, 0, cs.length - 1)]);
  pushSeguirSeleccion();
}
/* La pista que tocan los pads: la que recibe las notas de un teclado. */
function pushPistaTocar() {
  return P.tracks.find(x => x.arm && x.type === 'midi')
    || (P.tracks[V.selTrack] && P.tracks[V.selTrack].type === 'midi' ? P.tracks[V.selTrack] : null);
}
/* El canal de los mandos de dispositivo: el elegido, o el fijado con LOCK. */
function pushCanalDev() {
  if (PUSH.dev.lock) { const c = mapCanal(PUSH.dev.lock); if (c) return c; PUSH.dev.lock = null; }
  const ch = curChannel(); return ch ? ch.t : null;
}
function pushDevActual() {
  const ds = mcuDispositivos(pushCanalDev());
  if (!ds.length) return null;
  return ds.find(x => x.dev.id === PUSH.dev.id) || ds[0];
}
/* Las pestañas de Mezcla: volumen, paneo y un envío por retorno (seis como
   mucho: los botones de arriba son ocho). */
function pushTabs() {
  const t = [{ k: 'vol', n: 'VOLUMEN' }, { k: 'pan', n: 'PANEO' }];
  (P.returns || []).slice(0, 6).forEach((r, j) => t.push({ k: 'send' + j, n: 'ENVÍO ' + String.fromCharCode(65 + j) }));
  return t;
}
/* Lo que mueve el encoder i: {c, l} o null. */
function pushEnc(i) {
  if (i === 8) return { c: P.master, l: autoLaneDe(P.master, 'vol') };
  if (PUSH.enc === 'dev') {
    const bd = pushDevActual(); if (!bd) return null;
    const l = mcuMandos(bd)[PUSH.dev.pag * PUSH_N + i];
    return l ? { c: pushCanalDev(), l } : null;
  }
  const c = pushBanco()[i]; if (!c) return null;
  const tab = pushTabs()[PUSH.tab] || pushTabs()[0];
  if (tab.k.startsWith('send') && !c.sends) return null;
  /* Un VCA sólo tiene volumen: su paneo, vacío. */
  const l = autoLaneDe(c, tab.k);
  return l ? { c, l } : null;
}
function pushAvisar(txt) { PUSH.aviso = { txt: String(txt), hasta: performance.now() + 1600 }; }
function pushCerrarGesto() { MAP_GESTO = ''; clearTimeout(MAP_GESTO_T); }
/* Un paso de deshacer para lo que no pasa por `mapPonerParam` —el tempo, el
   groove, la escala—: uno por gesto, o uno cada medio segundo sin tocar. */
function pushPasoDeshacer(i) {
  const ahora = performance.now();
  const seguido = i != null && PUSH.toque[i] ? PUSH.gestoT > 0 : ahora - PUSH.gestoT < 600;
  PUSH.gestoT = ahora;
  if (!seguido) H.push();
}

/* ---------- lo que llega ---------- */
const pushRel = v => v < 64 ? v : v - 128;
function pushEntrada(d) {
  if (!d || !d.length || !pushConectado() || PUSH.suelto) return;
  const st = d[0], cmd = st & 0xF0, ch = st & 0x0F;
  if (st >= 0xF0) return;
  if (cmd === 0x90 || cmd === 0x80) {
    const nota = d[1], vel = cmd === 0x90 ? d[2] : 0;
    if (nota >= 36 && nota <= 99) { pushPad(nota, vel, ch); return; }
    if (ch === 0 && nota <= 10) {
      /* Tocar empieza un gesto y soltar lo acaba: un paso de deshacer por toque. */
      PUSH.toque[nota] = vel > 0; PUSH.acum[nota] = 0;
      pushCerrarGesto(); PUSH.gestoT = 0;
      if (vel > 0 && PUSH.mant.delete && nota <= 8) pushValorFabrica(nota);   // Delete + encoder: el valor de fábrica
    }
    return;
  }
  if (cmd === 0xD0) { pushPresion(ch, d[1]); return; }
  if (cmd === 0xA0) {                              // la polifónica del Push 2, y la del 3 en POLIFÓNICA
    const c = PUSH_MPE.poli.get(d[1]);
    pushPresion(c != null ? c : 'a' + d[1], d[2]);
    return;
  }
  if (cmd === 0xE0) {
    /* La tira, por el canal 1: la rueda de tono. La inflexión de un pad del
       Push 3, por su canal: de pad en pad (PUSH · el MPE de verdad del Push 3). */
    if (ch === 0) midiAPista('push', [0xE0, d[1], d[2]]);
    else if (PUSH.modelo === 3) pushInflexion(ch, d[1], d[2]);
    return;
  }
  if (cmd === 0xB0) {
    if (ch !== 0) {                                // el CC 74 de cada nota en MPE: su deslizamiento
      if (d[1] === 74 && PUSH.modelo === 3) midiAPista('push', [0xB0 | ch, 74, d[2]]);
      return;
    }
    const cc = d[1], v = d[2];
    if (cc in PUSH_ENC) { pushGirar(PUSH_ENC[cc], pushRel(v)); return; }
    if (cc === PUSH_CC.rueda) { pushRueda(pushRel(v)); return; }
    if (cc === 64) { midiAPista('push', [0xB0, 64, v]); return; }   // el pedal 1: sostenido
    pushBoton(cc, v > 0);
  }
}

/* --- encoders --- */
function pushGirar(i, n) {
  if (!n) return;
  /* Con Delete mantenido, el encoder sólo vuelve a su valor de fábrica al tocarlo: girar no mueve nada. */
  if (PUSH.mant.delete && i <= 8 && !PUSH.paso && !(i < PUSH_N && (PUSH.enc === 'clip' || pushPasosHay()))) { PUSH.uso.delete = true; return; }
  if (i === 10) {
    pushPasoDeshacer(10); pushPonerTempo(tempoVigente(E.playing ? E.position() : (E.startBeat || 0)) + n * (PUSH.mayus ? 0.1 : 1));
    const b = $('#bpm'); if (b) pushAvisar(pushCifra(+b.value, 2) + ' BPM');
    return;
  }
  if (PUSH.fijaMant && i < PUSH_N) { pushFijaGirar(n); return; }
  if (i === 9) { pushSwing(n); return; }
  /* En Setup, los dos primeros son el brillo; en el Push 3, del 3 al 7 su MPE; el del máster, el volumen. */
  if (PUSH.paso === 'setup' && i < PUSH_N) { if (i < 2 || i === 7) pushSetupGirar(i, n); else pushMpeGirar(i, n); return; }
  if (PUSH.paso === 'sesion' && i < PUSH_N) { pushSesGirar(i, n); return; }
  if (PUSH.paso === 'escala' && i < 2) { pushEscalaGirar(i, n); return; }
  if (PUSH.paso === 'nav' && i < PUSH_N) { pushNavGirar(i, n); return; }
  if (i < PUSH_N && PUSH.devMant && PUSH.enc === 'dev' && !PUSH.paso) { pushDevMover(i, n); return; }
  if (i < PUSH_N && pushPasosHay()) { pushPasoGirar(i, n); return; }
  if (i < PUSH_N && PUSH.enc === 'clip' && !PUSH.paso) { pushClipGirar(i, n); return; }
  const o = pushEnc(i);
  if (!o || !o.l) return;
  const l = o.l, lista = l.escalon && (l.max - l.min) <= 32;
  if (lista) {
    /* Una lista no se recorre a la velocidad de un encoder sin muescas: un
       paso cada seis movimientos. */
    PUSH.acum[i] += n;
    const pasos = Math.trunc(PUSH.acum[i] / 6); if (!pasos) return;
    PUSH.acum[i] -= pasos * 6;
    mcuPoner(o, mcuN01(o) + pasos / Math.max(1, l.max - l.min));
    return;
  }
  if (l.escalon) {
    /* PUSH · UN MANDO CON ESCALÓN (21-nov-2026). Un mando que guarda enteros
       con un recorrido largo —las macros de una Cadena, de 0 a 100— no puede
       recibir medio escalón por muesca: el modelo lo redondea y hacia abajo
       se queda donde estaba (49,5 → 50), y con Shift no se mueve nunca. Se
       acumulan las muescas a la misma velocidad de siempre y se avanza en
       escalones enteros, desde el valor que se ENSEÑA. */
    const rango = Math.max(1, l.max - l.min);
    PUSH.acum[i] += n * rango * (PUSH.mayus ? 1 / 2000 : 1 / 200);
    const pasos = Math.trunc(PUSH.acum[i]); if (!pasos) return;
    PUSH.acum[i] -= pasos;
    const v = clamp(Math.round(mcuValor(o.c, l.k)) + pasos, l.min, l.max);
    mcuPoner(o, 1 - l.aY(v));
    return;
  }
  mcuPoner(o, mcuN01(o) + n * (PUSH.mayus ? 1 / 2000 : 1 / 200));
}
function pushPonerTempo(v) {
  const b = $('#bpm'); if (!b) return;
  b.value = clamp(v, 20, 300).toFixed(2);
  if (b.onchange) b.onchange();
}
function pushSwing(n) {
  if (!P.groove || P.groove.m === 'off' || !GROOVES[P.groove.m]) { pushAvisar(T('Sin groove: elige uno en la barra')); return; }
  pushPasoDeshacer(9);
  P.groove.amt = clamp((+P.groove.amt || 50) + n * (PUSH.mayus ? 0.25 : 1), 50, 75);
  grooveUI(); renderAll(); grooveAlAudio();
  pushAvisar('Swing ' + pushCifra(P.groove.amt, P.groove.amt % 1 ? 2 : 0) + ' %');
}
/* La escala es la del proyecto: se cambia por los desplegables de la barra,
   que son su única puerta (`ponerTonalidad`, en `wire`). */
function pushEscalaGirar(i, n) {
  PUSH.acum[i] += n;
  const pasos = Math.trunc(PUSH.acum[i] / 6); if (!pasos) return;
  PUSH.acum[i] -= pasos * 6;
  pushPasoDeshacer(i);
  if (i === 0) {
    const s = $('#keyRoot'); if (!s) return;
    s.value = String(((+P.key.root + pasos) % 12 + 12) % 12); s.dispatchEvent(new Event('change'));
  } else {
    const ks = Object.keys(SCALES), k = clamp(ks.indexOf(P.key.scale) + pasos, 0, ks.length - 1);
    const s = $('#keyScale'); if (!s) return;
    s.value = ks[k]; s.dispatchEvent(new Event('change'));
  }
  pushAvisar(NOTE_NAMES[P.key.root] + ' · ' + T(P.key.scale));
}
/* La rueda del Push 3: un compás por paso, o un pulso con SHIFT. Parado, en
   el acto; sonando, se juntan los pasos y se salta al pararla (cada salto
   replanifica), como la rueda de la Superficie de Control. */
function pushRueda(n) {
  if (!n || !E) return;
  if (PUSH.paso === 'nav') { pushNavMover(PUSH.mayus ? 'pi' : 'ii', n); return; }
  if (PUSH.paso === 'sesion') { pushSesMover(n); return; }
  /* En Clip, el zoom de la franja; con Shift, se desplaza (PUSH · Clip: el zoom…). */
  if (!PUSH.paso && PUSH.enc === 'clip' && pushClipObjetivo(false)) { if (PUSH.mayus) pushClipDesplazar(Math.sign(n)); else pushClipZoom(Math.sign(n)); return; }
  const pos = E.playing ? (PUSH.ruedaDesde != null ? PUSH.ruedaDesde : E.position()) : (E.startBeat || 0);
  const paso = PUSH.mayus ? 1 : (barraEn(Math.max(0, pos)).n || 4);
  const nuevo = Math.max(0, pos + n * paso);
  if (!E.playing) { E.startBeat = nuevo; setPlayhead(); return; }
  PUSH.ruedaDesde = nuevo; PUSH.ruedaT = performance.now();
}
function pushRuedaPendiente() {
  if (PUSH.ruedaDesde == null || performance.now() - PUSH.ruedaT < 90) return;
  E.startBeat = PUSH.ruedaDesde; PUSH.ruedaDesde = null;
  if (E.playing) play(); else setPlayhead();
}

/* --- los pads --- */
/* Qué es cada pad ahora, en coordenadas de la rejilla: x de 0 a 7 de
   izquierda a derecha, y de 0 a 7 de ABAJO arriba (la nota 36 es 0,0). */
const pushXY = nota => ({ x: (nota - 36) % 8, y: Math.floor((nota - 36) / 8) });
/* La batería de la pista: los pads del instrumento, o null si no es una. */
function pushPadsDe(t) { return t && t.inst ? padsDeInst(t.inst) : null; }
function pushModoTocar(t) {
  if (!t) return null;
  const pads = pushPadsDe(t);
  return pads && pads.length ? 'bat' : 'esc';
}
/* La nota de un pad en la disposición en CUARTAS: cada pad a la derecha un
   grado (o un semitono, en cromático) y cada fila una cuarta —tres grados—
   más arriba; abajo a la izquierda, la tónica. */
function pushNotaEscala(x, y) {
  const esc = SCALES[P.key.scale] || SCALES['Cromática'];
  const base = 36 + (+P.key.root || 0) + 12 * PUSH.oct;
  let n;
  if (PUSH.enTono) { const g = y * 3 + x; n = base + 12 * Math.floor(g / esc.length) + esc[g % esc.length]; }
  else n = base + y * 5 + x;
  return n >= 0 && n <= 127 ? n : null;
}
function pushNotaBateria(t, x, y) {
  const pads = pushPadsDe(t); if (!pads) return null;
  const k = PUSH.l64 ? y * 8 + x : (x < 4 && y < 4 ? PUSH.banco * 16 + y * 4 + x : -1);
  return k >= 0 && pads[k] ? pads[k].nota : null;
}
function pushNotaDe(t, nota) {
  const { x, y } = pushXY(nota);
  const m = pushModoTocar(t);
  return m === 'bat' ? pushNotaBateria(t, x, y) : m === 'esc' ? pushNotaEscala(x, y) : null;
}
/* EL COLOR, DESDE EL PUSH: Shift + botón de pista, el de la pista; Shift +
   pad de una caja de ritmos, el de ese pad. Los diez colores de la casa salen
   repartidos por el BORDE de la rejilla, en el sentido del reloj desde arriba
   a la izquierda, con el de ahora entero y los demás tenues; tocar uno lo
   pone, y tocar otra cosa lo deja como estaba. En un pad, tocar el color que
   ya tiene se lo quita (vuelve al de siempre). */
const PUSH_ANILLO = (() => {
  const a = [];
  for (let x = 0; x < 8; x++) a.push([x, 7]);
  for (let y = 6; y >= 1; y--) a.push([7, y]);
  for (let x = 7; x >= 0; x--) a.push([x, 0]);
  for (let y = 1; y <= 6; y++) a.push([0, y]);
  return a;
})();
function pushColorPads() {
  const m = new Map();
  TRACK_COLORS.forEach((hex, k) => { const [x, y] = PUSH_ANILLO[Math.floor(k * PUSH_ANILLO.length / TRACK_COLORS.length)]; m.set(36 + y * 8 + x, hex); });
  return m;
}
[[EN, { 'de la pista': 'track’s' }], [CATALA, { 'de la pista': 'de la pista' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
[[EN, { 'Sin solo': 'Solo off', 'Sin mute': 'Mute off', 'MUTE': 'MUTE' }], [CATALA, { 'Sin solo': 'Sense solo', 'Sin mute': 'Sense mute', 'MUTE': 'MUTE' }]]
  .forEach(([D, o]) => { for (const k in o) if (!(k in D)) D[k] = o[k]; });
function pushColorActual(o) { return !o ? null : o.k === 'pista' ? o.t.color : padColorDe(o.t.inst, o.nota); }
function pushColorAbrir(o) {
  pushSoltarNotas();
  PUSH.colorDe = o;
  const nom = o.k === 'pista' ? o.t.name : ((pushPadsDe(o.t) || []).find(p => p.nota === o.nota) || {}).nom || noteName(o.nota);
  pushAvisar(T('COLOR') + ' · ' + nom);
}
function pushColorPad(nota, vel) {
  if (!vel) return;
  const o = PUSH.colorDe, hex = pushColorPads().get(nota);
  PUSH.colorDe = null;
  if (!o || !hex) return;
  H.push();
  if (o.k === 'pista') o.t.color = hex;
  else padColorPoner(o.t.inst, o.nota, padColorDe(o.t.inst, o.nota) === hex ? null : hex);
  const i = TRACK_COLORS.indexOf(pushColorActual(o));
  pushAvisar(T('COLOR') + ' · ' + (i >= 0 ? T(TRACK_COLOR_NOMBRES[i]) : T('de la pista')));
  invalidar('lanz'); renderAll();
}
function pushColorEstado() {
  const out = [], m = pushColorPads(), ya = pushColorActual(PUSH.colorDe);
  for (let nota = 36; nota <= 99; nota++) {
    const hex = m.get(nota);
    out.push([nota, { c: hex ? pushColorDe(hex, hex !== ya) : 0 }]);
  }
  return out;
}
function pushPad(nota, vel, ch) {
  const { x, y } = pushXY(nota);
  if (vel && PUSH.layMant) PUSH.layMant.usado = true;
  /* Al soltar, la inflexión de ese canal se olvida, toque lo que toque. */
  if (!vel && PUSH.modelo === 3) pushMpeFin(ch);
  if (PUSH.colorDe) { pushColorPad(nota, vel); return; }
  /* Shift + un pad de la caja: su color. */
  /* Mute o Solo mantenidos + un pad de la caja: callarlo o dejarlo solo. */
  if (vel && (PUSH.mant.mute || PUSH.mant.solo) && PUSH.pads === 'tocar' && !PUSH.paso) {
    const tb = pushPistaTocar(), nb = pushModoTocar(tb) === 'bat' ? pushNotaBateria(tb, x, y) : null;
    if (nb != null) {
      const que = PUSH.mant.solo ? 'solo' : 'mute';
      PUSH.uso[que] = true;
      H.push();
      const on = padConmutar(tb.inst, que, nb);
      const nom = ((pushPadsDe(tb) || []).find(p => p.nota === nb) || {}).nom || noteName(nb);
      pushAvisar(nom + ' · ' + T(que === 'solo' ? (on ? 'SOLO' : 'Sin solo') : (on ? 'MUTE' : 'Sin mute')));
      renderAll();
      return;
    }
  }
  if (vel && PUSH.mayus && PUSH.pads === 'tocar' && !PUSH.paso) {
    const tb = pushPistaTocar(), nb = pushModoTocar(tb) === 'bat' ? pushNotaBateria(tb, x, y) : null;
    if (nb != null) { pushColorAbrir({ k: 'pad', t: tb, nota: nb }); return; }
  }
  if (PUSH.pads === 'lanz' && pushVistaGeneral()) { if (vel) pushOvPad(x, 7 - y); return; }
  if (PUSH.pads === 'lanz') { if (vel) pushPadLanzador(x, 7 - y, vel); else lzSoltarHueco(PUSH.c0 + x, PUSH.s0 + 7 - y); return; }
  if (pushMelPad(nota, vel, ch)) return;
  if (pushPasosPad(nota, vel)) return;
  /* POLIFÓNICA y MONOFÓNICA: un canal propio (ver «PUSH · el MPE de verdad del Push 3»). */
  ch = pushMpeCanal(nota, vel, ch);
  const clave = ch + '|' + nota;
  if (vel) {
    const t = pushPistaTocar(); if (!t) return;
    const n = pushNotaDe(t, nota); if (n == null) return;
    const v = PUSH.acento ? 127 : vel;
    if (PUSH.rep) {
      if (pushModoTocar(t) === 'bat') { PUSH.padSel = n; pushElegirPad(t, n); }
      PUSH.pulsados.set(nota, n); pushMpeNota(ch, nota); pushRepEmpezar(clave, nota, n, v, ch);
      return;
    }
    const ant = PUSH.vivas.get(clave);
    /* Por SU canal: en el Push 3 cada pad es una nota MPE, con su inflexión,
       su presión y su deslizamiento por ese canal (ver EXPRESIÓN POR NOTA). */
    if (ant != null) midiAPista('push', [0x80 | ch, ant, 0]);
    PUSH.vivas.set(clave, n); PUSH.pulsados.set(nota, n);
    pushMpeNota(ch, nota);                         // su inflexión de arranque, antes de la nota
    midiAPista('push', [0x90 | ch, n, v]);
    if (pushModoTocar(t) === 'bat') { PUSH.padSel = n; pushElegirPad(t, n); }
  } else {
    pushMpeFin(ch);
    if (PUSH.repVivas.has(clave)) { PUSH.repVivas.delete(clave); PUSH.pulsados.delete(nota); return; }
    const n = PUSH.vivas.get(clave); if (n == null) return;
    PUSH.vivas.delete(clave); PUSH.pulsados.delete(nota);
    midiAPista('push', [0x80 | ch, n, 0]);
    PUSH.pres.delete(ch); PUSH.pres.delete('a' + nota); pushPresionMandar();
  }
}
/* El pad de una caja se elige también en su panel, si lo tiene a la vista. */
function pushElegirPad(t, n) {
  const w = document.querySelector('[data-dr="' + (t.inst && t.inst.id) + '"]');
  if (w && w._drVer && V.drPad !== n) w._drVer(n);
}
/* El MPE plegado: la presión de cada nota por su canal, y al instrumento la
   mayor de las que suenan. El Push 2 manda la presión de canal por el 1. */
function pushPresion(ch, v) {
  /* MONOFÓNICA en el Push 3: la presión de canal, a cada nota por su canal propio. */
  if (PUSH.modelo === 3 && ch === 0 && PUSH_AJ.expr === 'mono' && PUSH_MPE.poli.size) { PUSH_MPE.poli.forEach(c => pushPresion(c, v)); return; }
  if (PUSH.repVivas.size) pushRepPresion(ch, v);
  /* El Push 3 manda la presión de cada pad por su canal: va como presión de
     esa nota, y `midiAPista` la pliega si el instrumento no la entiende. */
  if (PUSH.modelo === 3 && typeof ch === 'number' && ch > 0) { midiAPista('push', [0xD0 | ch, v]); return; }
  if (!PUSH.vivas.size) return;
  PUSH.pres.set(ch, v); pushPresionMandar();
}
function pushPresionMandar() {
  let m = 0; PUSH.pres.forEach(v => { m = Math.max(m, v); });
  if (!PUSH.vivas.size) { m = 0; PUSH.pres.clear(); }
  if (m === PUSH.presMax) return;
  PUSH.presMax = m;
  midiAPista('push', [0xD0, m]);
}
function pushSoltarNotas() {
  PUSH.vivas.forEach((n, clave) => midiAPista('push', [0x80 | ((parseInt(String(clave), 10) || 0) & 15), n, 0]));
  PUSH.vivas.clear(); PUSH.pulsados.clear(); PUSH.pres.clear();
  PUSH.repVivas.clear(); PUSH.pasosMant.clear(); PUSH.pagMant = null;
  PUSH.velVivas.forEach(p => midiAPista('push', [0x80, p, 0])); PUSH.velVivas.clear();
  if (PUSH.presMax) { PUSH.presMax = 0; midiAPista('push', [0xD0, 0]); }
}
function pushPadLanzador(x, fila, vel) {
  const ti = PUSH.c0 + x, s = PUSH.s0 + fila, t = P.tracks[ti];
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  if (!t || !lzTipo(t)) return;
  if (PUSH.mant.stop) { PUSH.uso.stop = true; lzPararPista(ti); return; }
  if (s >= nE) return;
  const c = t.slots && t.slots[s];
  if (PUSH.mant.select) { PUSH.uso.select = true; lzSeleccionar(ti, s); if (c) showDetail(lzTipo(t) === 'audio' ? 'ae' : 'pr'); renderAll(); return; }
  if (PUSH.mant.delete) { PUSH.uso.delete = true; if (c) { lzSeleccionar(ti, s); lzBorrarSel(); } return; }
  if (PUSH.mant.duplicate) { PUSH.uso.duplicate = true; if (c) { lzSeleccionar(ti, s); lzDuplicarSel(); } return; }
  if (c) lzLanzar(ti, s, { pulsa: 1, vel: vel ? vel / 127 : 1 });
  else if (lzGrabandoEn(t, s) || lzGrabable(t)) lzGrabarHueco(ti, s, pushFijaOpc());
  else lzPararPista(ti);
}

/* --- los botones --- */
const PUSH_MODIF = { [PUSH_CC.mute]: 'mute', [PUSH_CC.solo]: 'solo', [PUSH_CC.record]: 'rec', [PUSH_CC.stopClip]: 'stop',
  [PUSH_CC.select]: 'select', [PUSH_CC.delete]: 'delete', [PUSH_CC.duplicate]: 'duplicate' };
function pushBoton(cc, on) {
  const C = PUSH_CC;
  if (cc === C.shift) { PUSH.mayus = on; return; }
  if (cc === C.layout) { if (PUSH.pads === 'lanz') pushLayoutSesion(on); else pushLayoutBoton(on); return; }
  if (cc === PUSH_CC_FIJA) { pushFijaBoton(on); return; }           // Fixed length (PUSH · Session Overview…)
  if (cc === pushCcNuevo()) { if (on) pushNuevo(); return; }        // New
  const mod = PUSH_MODIF[cc];
  if (mod) {
    if (on) { PUSH.mant[mod] = true; PUSH.uso[mod] = false; return; }
    PUSH.mant[mod] = false;
    if (mod === 'duplicate') { PUSH.dupPaso = null; PUSH.dupPag = null; }
    if (!PUSH.uso[mod]) pushBotonSuelto(mod);
    return;
  }
  if (cc === C.repeat) { pushRepBoton(on); return; }
  /* La fila de arriba sabe también cuándo se SUELTA: en Device, mantener el
     botón de un dispositivo y girar un encoder lo mueve en su cadena. */
  if (cc >= C.arriba0 && cc < C.arriba0 + PUSH_N) {
    const i = cc - C.arriba0;
    if (!on) { if (PUSH.devMant && PUSH.devMant.i === i) PUSH.devMant = null; return; }
    if (PUSH.enc === 'dev' && !PUSH.paso && !PUSH.mant.mute && !PUSH.mant.delete) {
      const bd = mcuDispositivos(pushCanalDev())[PUSH.dev.lista0 + i];
      PUSH.devMant = bd ? { i, dev: bd.dev, movido: false } : null;
    }
    pushFilaArriba(i); return;
  }
  if (!on) return;
  if (cc >= C.abajo0 && cc < C.abajo0 + PUSH_N) { pushFilaAbajo(cc - C.abajo0); return; }
  if (cc >= C.arriba0 && cc < C.arriba0 + PUSH_N) { pushFilaArriba(cc - C.arriba0); return; }
  if (cc >= C.escena0 && cc < C.escena0 + PUSH_N) {
    /* El de arriba es el 43 y el de abajo el 36. */
    const k = C.escena0 + PUSH_N - 1 - cc;
    /* Las figuras van al revés que las escenas: la de abajo (36) es 1/4. */
    if (pushFigElegida() != null) { pushPonerFig(cc - C.escena0); return; }
    if (pushVistaGeneral()) { pushOvEscena(k); return; }             // en la vista general, los grupos de 64
    const s = PUSH.s0 + k;
    if (P.lanz && s < P.lanz.escenas.length) { lzLanzarEscena(s); pushAvisar(T('Escena') + ' ' + (P.lanz.escenas[s].name || s + 1)); }
    return;
  }
  /* La sesión en la pantalla: Session de encima de la rueda o Shift + Session. */
  if (cc === C.sesPant || (cc === C.session && PUSH.mayus)) { pushSesAbrir(); return; }
  if (PUSH.paso === 'sesion') {
    if (cc === C.centro || cc === C.ruedaPulsar) { pushSesLanzarEscena(); return; }
    if (cc === C.arriba || cc === C.abaj) { pushSesMover((cc === C.abaj ? 1 : -1) * (PUSH.mayus ? PUSH_N : 1)); return; }
    if (cc === C.ruedaIzq || cc === C.ruedaDer) { pushElegir(pushIdxSel() + (cc === C.ruedaDer ? 1 : -1)); return; }
  }
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  switch (cc) {
    case C.play:
      if (PUSH.mayus) { E.startBeat = 0; if (E.playing) play(); else setPlayhead(); return; }
      if (E && E.playing) stop(); else play();
      return;
    case C.metro: { const b = $('#bMet'); if (b) b.click(); return; }
    case C.automate: arecConmutar(); return;
    case C.tap: pushTap(); return;
    case C.capture: { const n = capturarMIDI(); pushAvisar(n ? T('MIDI capturado') + ' · ' + n + ' ' + T('notas') : T('Nada que capturar')); return; }
    case C.undo: {
      const re = PUSH.mayus, hay = (re ? H.r : H.u).length > 0;
      if (re) H.redo(); else H.undo();
      pushAvisar(T(hay ? (re ? 'Rehecho' : 'Deshecho') : (re ? 'Nada que rehacer' : 'Nada que deshacer')));
      return;
    }
    case C.save: { const a = ATAJOS.find(x => x.key === 's' && x.meta === true); if (a) a.hacer({ shiftKey: false }); return; }
    case C.quantize: { const b = $('#prQuant'); if (b) b.click(); return; }
    case C.double: { const b = $('#prDup'); if (b) b.click(); return; }
    case C.session: pushPadsModo('lanz'); return;
    case C.note: pushPadsModo('tocar'); return;
    case C.mix:
      if (PUSH.enc === 'mix' && !PUSH.paso) PUSH.tab = (PUSH.tab + 1) % pushTabs().length;
      PUSH.enc = 'mix'; PUSH.paso = null; pushAvisar(T(pushTabs()[PUSH.tab].n)); return;
    case C.device: PUSH.enc = 'dev'; PUSH.paso = null; { const bd = pushDevActual(); pushDevVer(bd ? bd.dev.id : null); pushAvisar(bd ? bd.meta.n : T('Sin dispositivos')); } return;
    case C.master: pushMaster(); return;
    case C.add: case C.addDev: pushNavAbrir(PUSH.mayus && cc === C.add ? 'pista' : 'add'); return;
    case C.swap: case C.browse: pushNavAbrir('swap'); return;
    case C.clip: {
      PUSH.enc = PUSH.enc === 'clip' ? 'mix' : 'clip'; PUSH.paso = null;
      const o = pushClipObjetivo(false);
      pushAvisar(PUSH.enc !== 'clip' ? T(pushTabs()[PUSH.tab].n) : o ? T('Clip') + ' · ' + (o.c.name || '') : T('Sin clip'));
      return;
    }
    case C.setup: PUSH.paso = PUSH.paso === 'setup' ? null : 'setup'; return;
    case C.scales: PUSH.paso = PUSH.paso === 'escala' ? null : 'escala'; if (PUSH.paso) pushAvisar(NOTE_NAMES[P.key.root] + ' · ' + T(P.key.scale)); return;
    case C.accent: PUSH.acento = !PUSH.acento; pushAvisar(T(PUSH.acento ? 'Acento' : 'Sin acento')); return;
    case C.octMenos: case C.octMas: {
      const s = cc === C.octMas ? 1 : -1, t = pushPistaTocar();
      if (PUSH.pads === 'lanz') { PUSH.s0 = clamp(PUSH.s0 + s * PUSH_N, 0, Math.max(0, nE - PUSH_N)); invalidar('lanz'); return; }
      pushSoltarNotas();
      if (pushModoTocar(t) === 'bat' && !PUSH.l64) {
        const n = (pushPadsDe(t) || []).length;
        PUSH.banco = clamp(PUSH.banco + s, 0, Math.max(0, Math.ceil(n / 16) - 1));
        pushAvisar(T('Banco') + ' ' + (PUSH.banco + 1));
      } else if (pushMel(t)) {
        /* En el secuenciador melódico, una octava; con Shift, un grado. */
        if (PUSH.mayus) PUSH.melDesp = clamp(PUSH.melDesp + s, -24, 24); else PUSH.oct = clamp(PUSH.oct + s, -3, 5);
        pushAvisar(pushMelRango());
      } else { PUSH.oct = clamp(PUSH.oct + s, -3, 5); pushAvisar(T('Octava') + ' ' + (PUSH.oct > 0 ? '+' : '') + PUSH.oct); }
      return;
    }
    case C.pagIzq: case C.pagDer: {
      const s = cc === C.pagDer ? 1 : -1;
      if (PUSH.enc === 'dev') {
        if (PUSH.mayus) {
          const n = mcuDispositivos(pushCanalDev()).length;
          PUSH.dev.lista0 = clamp(PUSH.dev.lista0 + s * PUSH_N, 0, Math.max(0, n - 1) - (Math.max(0, n - 1) % PUSH_N));
          return;
        }
        const bd = pushDevActual(); if (!bd) return;
        const n = mcuMandos(bd).length;
        PUSH.dev.pag = clamp(PUSH.dev.pag + s, 0, Math.max(0, Math.ceil(n / PUSH_N) - 1));
        pushAvisar(bd.meta.n + ' · ' + T('página') + ' ' + (PUSH.dev.pag + 1));
      } else if (pushMel(pushPistaTocar())) {
        PUSH.mpag = clamp(PUSH.mpag + s, 0, 63); PUSH.pasosMant.clear();
        pushAvisar(T('página') + ' ' + (PUSH.mpag + 1));
      } else if (pushSec(pushPistaTocar())) {
        PUSH.pag0 = clamp(PUSH.pag0 + s, 0, 14); PUSH.pasosMant.clear();
        pushAvisar(T('página') + ' ' + (PUSH.pag0 + 1));
      } else if (PUSH.enc === 'clip' && pushClipObjetivo(false)) {
        if (PUSH.mayus) pushClipZoom(s); else pushClipDesplazar(s);   // en Clip: la ventana de la franja
      } else {
        const n = pushTabs().length;
        PUSH.tab = clamp(PUSH.tab + s, 0, n - 1);
      }
      return;
    }
    case C.izq: case C.der: {
      const s = (cc === C.der ? 1 : -1) * (PUSH.mayus ? PUSH_N : 1);
      pushElegir(pushIdxSel() + s);
      return;
    }
    case C.arriba: case C.abaj: {
      const s = (cc === C.abaj ? 1 : -1) * (PUSH.mayus ? PUSH_N : 1);
      PUSH.s0 = clamp(PUSH.s0 + s, 0, Math.max(0, nE - PUSH_N));
      invalidar('lanz');
      return;
    }
    case C.lock: {
      if (PUSH.dev.lock) { PUSH.dev.lock = null; pushAvisar(T('Dispositivo sin fijar')); return; }
      const c = pushCanalDev(), bd = pushDevActual();
      if (c && bd) { PUSH.dev.lock = mapRef(c); PUSH.dev.id = bd.dev.id; pushAvisar(T('Dispositivo fijado') + ': ' + bd.meta.n); }
      return;
    }
    case C.user: pushSoltar(); return;
  }
}
/* Un modificador pulsado y soltado sin usarlo con otro botón. */
function pushBotonSuelto(mod) {
  const ch = curChannel(), t = ch && ch.kind === 'trk' ? ch.t : null;
  if (mod === 'rec' && !PUSH.mayus && pushEnSesion()) { pushSesGrabar(); return; }   // Record en el Lanzador: a un hueco
  if (mod === 'rec') { toggleRec(PUSH.pads === 'lanz' || PUSH.paso === 'sesion'); setTimeout(() => pushAvisar(T(V.rec ? 'Grabando' : 'Sin grabar')), 60); return; }
  if (mod === 'stop') { if (PUSH.mayus) lzPararTodo(); else if (t) lzPararPista(P.tracks.indexOf(t)); return; }
  if ((mod === 'mute' || mod === 'solo') && ch && ch.t !== P.master) mapPonerBoton({ canal: mapRef(ch.t), que: mod }, 1);
}
function pushFilaAbajo(i) {
  if (PUSH.paso === 'setup') return;
  /* Shift + botón de pista: su color (ver EL COLOR, DESDE EL PUSH). Otra vez, lo cierra. */
  if (PUSH.mayus && !PUSH.paso) {
    const tc = pushCanales()[PUSH.c0 + i];
    if (tc && tc !== P.master && tc.color) {
      if (PUSH.colorDe && PUSH.colorDe.k === 'pista' && PUSH.colorDe.t === tc) PUSH.colorDe = null;
      else pushColorAbrir({ k: 'pista', t: tc });
      return;
    }
  }
  if (PUSH.paso === 'escala') {
    if (i === 0) { PUSH.enTono = !PUSH.enTono; pushSoltarNotas(); pushAvisar(T(PUSH.enTono ? 'EN TONO' : 'CROMÁTICO')); }
    return;
  }
  const ti = PUSH.c0 + i, t = pushCanales()[ti]; if (!t) return;
  const pista = ti < P.tracks.length;
  if (PUSH.mant.mute || PUSH.mant.solo) {
    const que = PUSH.mant.mute ? 'mute' : 'solo';
    PUSH.uso[que] = true;
    if (t !== P.master) mapPonerBoton({ canal: mapRef(t), que }, 1);
    return;
  }
  if (PUSH.mant.rec) { PUSH.uso.rec = true; if (pista) mapPonerBoton({ canal: mapRef(t), que: 'arm' }, 1); return; }
  if (PUSH.mant.stop) { PUSH.uso.stop = true; if (pista) lzPararPista(ti); return; }
  pushElegir(ti);
}
function pushFilaArriba(i) {
  /* En la Sesión de la pantalla la fila de arriba no hace nada (11-nov-2026, Lord
     Labsubs: lanzaba el clip de cada pista en la escena elegida y no tenía mucho
     sentido); su franja de la pantalla es para los clips. */
  if (PUSH.paso === 'sesion') return;
  if (PUSH.paso === 'nav') { if (i === PUSH_N - 1) pushNavCargar(); else if (i === PUSH_N - 2 && PUSH.nav && PUSH.nav.modo === 'add') pushNavOirBoton(); return; }
  if (PUSH.paso) return;
  if (PUSH.enc === 'clip') { pushClipArriba(i); return; }
  if (PUSH.enc === 'dev') {
    const bd = mcuDispositivos(pushCanalDev())[PUSH.dev.lista0 + i]; if (!bd) return;
    if (PUSH.mant.mute) { PUSH.uso.mute = true; pushDevBypass(bd); return; }   // Mute + dispositivo: puentearlo
    if (PUSH.mant.delete) { PUSH.uso.delete = true; pushDevBorrar(bd); return; }   // Delete + dispositivo: quitarlo
    pushDevElegir(bd);
    return;
  }
  if (i < pushTabs().length) { PUSH.tab = i; pushAvisar(T(pushTabs()[i].n)); }
}
function pushPadsModo(m) {
  if (PUSH.pads !== m) pushSoltarNotas();
  PUSH.pads = m;
  PUSH.ovFija = false; PUSH.ovMant = null; PUSH.colorDe = null;
  if (m === 'tocar') { PUSH.banco = 0; PUSH.l64 = false; PUSH.pasos = false; PUSH.vel16 = false; PUSH.layFija = false; PUSH.melo = null; PUSH.pasosMant.clear(); }
  pushBatAlElegir();
}
/* Una pista con caja de ritmos se abre en el secuenciador por pasos: al
   elegirla con los pads en Note, y al pasar a Note con ella. Si ya está en
   él (o en el de 16 velocidades), se queda como está. Sólo al elegir: lo
   que se cambie con Layout se respeta mientras la pista siga elegida. */
function pushBatAlElegir() {
  if (PUSH.pads !== 'tocar') return;
  const t = pushPistaTocar(), bat = !!t && pushModoTocar(t) === 'bat';
  if (bat === !!PUSH.pasos) return;
  pushSoltarNotas();
  /* Una pista que no es de batería no se queda con el secuenciador de la
     de antes: la inflexión AUTO (`pushMpeInflOn`) lo mira. */
  PUSH.pasos = bat; PUSH.l64 = false; PUSH.vel16 = false; PUSH.pasosMant.clear();
}
/* TAP TEMPO: la media de los últimos golpes; pasados dos segundos, se empieza
   de nuevo. Un paso de deshacer por tanda. */
function pushTap() {
  const ahora = performance.now(), q = PUSH.taps;
  if (q.length && ahora - q[q.length - 1] > 2000) q.length = 0;
  q.push(ahora); if (q.length > 5) q.shift();
  if (q.length < 2) { H.push(); return; }
  const media = (q[q.length - 1] - q[0]) / (q.length - 1);
  pushPonerTempo(60000 / media);
}

/* ---------- lo que se le manda ---------- */
/* El índice de paleta de un color de pista (o del más parecido). */
function pushColorDe(hex, tenue) {
  let k = TRACK_COLORS.indexOf(hex);
  if (k < 0 && /^#[0-9a-f]{6}$/i.test(hex || '')) {
    const c = [1, 3, 5].map(j => parseInt(hex.substr(j, 2), 16));
    let mejor = 1e9;
    TRACK_COLORS.forEach((h2, j) => {
      const d = [1, 3, 5].reduce((s, q, z) => s + (parseInt(h2.substr(q, 2), 16) - c[z]) ** 2, 0);
      if (d < mejor) { mejor = d; k = j; }
    });
  }
  if (k < 0) k = 0;
  return (tenue ? 11 : 1) + k;
}
/* Los pads: [nota, {c, a, ac}] — color fijo y, si late o parpadea, la
   animación y su color. */
function pushPadsEstado() {
  if (PUSH.colorDe) return pushColorEstado();
  const out = [], vivo = !!(E && E.playing);
  if (pushVistaGeneral()) return pushOvEstado();
  if (PUSH.pads === 'lanz') {
    const nE = P.lanz ? P.lanz.escenas.length : 0;
    PUSH.s0 = clamp(PUSH.s0, 0, Math.max(0, nE - PUSH_N));
    for (let fila = 0; fila < 8; fila++) for (let x = 0; x < 8; x++) {
      const nota = 36 + (7 - fila) * 8 + x;
      const t = P.tracks[PUSH.c0 + x], s = PUSH.s0 + fila;
      const c = t && s < nE && lzTipo(t) && t.slots ? t.slots[s] : null;
      let luz = { c: 0 };
      if (c) {
        const st = vivo ? E.lzEstadoHueco(t, s) : null;
        const col = pushColorDe(c.color || t.color, false);
        luz = st && st.e === 'suena' ? { c: PUSH_COL.verdeT, a: PUSH_LATE, ac: PUSH_COL.verde }
          : st && st.e === 'cola' ? { c: col, a: PUSH_PARPADEA, ac: PUSH_COL.verde } : { c: col };
      }
      else if (t && s < nE && lzGrabandoEn(t, s)) luz = { c: PUSH_COL.rojoT, a: PUSH_LATE, ac: PUSH_COL.rojo };
      out.push([nota, luz]);
    }
    return out;
  }
  const t = pushPistaTocar(), m = pushModoTocar(t);
  if (pushMel(t)) return pushMelEstado(t);
  if (pushSec(t)) return pushPasosEstado(t);
  const suenan = pushGolpes(t);
  const pul = new Set(PUSH.pulsados.values());
  for (let nota = 36; nota <= 99; nota++) {
    let luz = { c: 0 };
    const n = m ? pushNotaDe(t, nota) : null;
    if (n != null) {
      if (pul.has(n)) luz = { c: PUSH_COL.verde };
      else if (m === 'bat') {
        const elegido = t.inst.type === 'drammar' && V.drPad === n;
        const pc = padColorDe(t.inst, n);
        luz = { c: suenan.has(n) ? PUSH_COL.drum : t.inst.padSolo && t.inst.padSolo[n] ? PUSH_COL.cian : padCallado(t.inst, n) ? PUSH_COL.gris
          : elegido ? pushColorDe(t.color, false) : pc ? pushColorDe(pc, false) : PUSH_COL.drumT };
      } else {
        const pc = ((n - (+P.key.root || 0)) % 12 + 12) % 12;
        const esc = SCALES[P.key.scale] || [];
        luz = { c: pc === 0 ? pushColorDe(t.color, false) : esc.includes(pc) ? PUSH_COL.blancoT : 0 };
      }
    }
    out.push([nota, luz]);
  }
  return out;
}
/* Los golpes que suenan ahora en la caja de la pista (`padGolpe` los apunta
   también para el Push, en `golpesP`, para no quitárselos al panel). */
function pushGolpes(t) {
  const s = new Set();
  const h = t && E && E.nodes.get(t.id), inst = h && h.inst;
  const q = inst && inst.golpesP;
  if (!q || !q.length) return s;
  const ahora = performance.now();
  let k = 0;
  for (const g of q) {
    if (g.cuando > ahora) { q[k++] = g; continue; }
    if (ahora - g.cuando > 160) continue;
    s.add(g.nota); q[k++] = g;
  }
  q.length = k;
  return s;
}
/* Los botones: [cc, valor]. Los de color —las dos filas de la pantalla, las
   escenas y los de transporte— llevan un índice de paleta; los blancos, su
   brillo. */
function pushBotonesEstado() {
  const C = PUSH_CC, B = PUSH_BL, out = [], vivo = !!(E && E.playing);
  const nE = P.lanz ? P.lanz.escenas.length : 0;
  const ch = curChannel(), sel = ch ? ch.t : null;
  const banco = pushBanco();
  // la fila de abajo: las pistas del banco
  for (let i = 0; i < PUSH_N; i++) {
    const t = banco[i]; let v = 0;
    if (PUSH.paso === 'setup') v = 0;
    else if (PUSH.paso === 'escala') v = i === 0 ? (PUSH.enTono ? PUSH_COL.blanco : PUSH_COL.blancoT) : 0;
    else if (t) {
      const pista = P.tracks.includes(t);
      if (PUSH.mant.mute) v = t === P.master ? 0 : t.mute ? PUSH_COL.ambar : PUSH_COL.ambarT;
      else if (PUSH.mant.solo) v = t === P.master ? 0 : t.solo ? PUSH_COL.cian : PUSH_COL.cianT;
      else if (PUSH.mant.rec) v = !pista ? 0 : t.arm ? PUSH_COL.rojo : PUSH_COL.rojoT;
      else if (PUSH.mant.stop) v = pista && vivo && E.lzSuena(t) ? PUSH_COL.rojo : 0;
      else v = pushColCanal(t, t !== sel);
    }
    out.push([C.abajo0 + i, v]);
  }
  // la fila de arriba: pestañas o dispositivos
  for (let i = 0; i < PUSH_N; i++) {
    let v = 0;
    if (PUSH.paso === 'nav') v = i === PUSH_N - 1 ? PUSH_COL.ambar : i === PUSH_N - 2 && PUSH.nav && PUSH.nav.modo === 'add' ? (PUSH.nav.oir ? PUSH_COL.verde : PUSH_COL.verdeT) : 0;
    else if (PUSH.paso === 'sesion') v = 0;
    else if (PUSH.paso) v = 0;
    else if (PUSH.enc === 'clip') v = pushClipLuzArriba(i);
    else if (PUSH.enc === 'dev') {
      const ds = mcuDispositivos(pushCanalDev()), bd = ds[PUSH.dev.lista0 + i], act = pushDevActual();
      if (bd) v = bd.dev.on === false ? PUSH_COL.rojoT : (act && bd.dev === act.dev) ? PUSH_COL.ambar : PUSH_COL.blancoT;
    } else if (i < pushTabs().length) v = i === PUSH.tab ? PUSH_COL.blanco : PUSH_COL.blancoT;
    out.push([C.arriba0 + i, v]);
  }
  // escenas
  const fe = pushFigElegida();
  for (let k = 0; k < PUSH_N; k++) {
    const s = PUSH.s0 + k;
    const hay = s < nE && P.tracks.some(t => lzTipo(t) && t.slots && t.slots[s]);
    /* El de arriba es el 43. Con el secuenciador o Repeat, las figuras. */
    out.push([C.escena0 + PUSH_N - 1 - k, fe != null ? (PUSH_N - 1 - k === fe ? PUSH_COL.ambar : pushFigTres(PUSH_N - 1 - k) ? PUSH_COL.cianT : PUSH_COL.blancoT)
      : pushVistaGeneral() ? pushOvLuzEscena(k) : PUSH.pads === 'lanz' && hay ? PUSH_COL.blancoT : 0]);
  }
  /* Los blancos, con el brillo de LUCES de Setup. */
  const q = pushLuces(), bl = (cc, on, puede) => out.push([cc, on ? Math.max(1, Math.round(B.on * q)) : puede === false ? B.off : Math.max(1, Math.round(B.tenue * q))]);
  out.push([C.play, vivo ? PUSH_COL.verde : PUSH_COL.verdeT]);
  out.push([C.record, V.rec || LZREC.size || LZSOB.on ? PUSH_COL.rojo : PUSH_COL.rojoT]);
  out.push([C.automate, AREC.armado ? PUSH_COL.rojo : PUSH_COL.rojoT]);
  out.push([C.mute, sel && sel.mute ? PUSH_COL.ambar : PUSH_COL.ambarT]);
  out.push([C.solo, sel && sel.solo ? PUSH_COL.cian : PUSH_COL.cianT]);
  out.push([C.stopClip, vivo && P.tracks.some(t => E.lzSuena(t)) ? PUSH_COL.rojo : PUSH_COL.rojoT]);
  const metro = $('#bMet');
  bl(C.metro, !!(metro && metro.classList.contains('on')));
  bl(C.session, PUSH.pads === 'lanz'); bl(C.note, PUSH.pads === 'tocar');
  bl(C.mix, PUSH.enc === 'mix' && !PUSH.paso); bl(C.device, PUSH.enc === 'dev' && !PUSH.paso);
  bl(C.scales, PUSH.paso === 'escala'); bl(C.setup, PUSH.paso === 'setup');
  bl(C.repeat, PUSH.rep, PUSH.pads === 'tocar'); bl(C.clip, PUSH.enc === 'clip'); bl(C.accent, PUSH.acento, PUSH.pads === 'tocar');
  bl(C.layout, PUSH.pads === 'lanz' ? pushVistaGeneral() : pushSec(pushPistaTocar()) || !!pushMel(pushPistaTocar()));
  bl(C.octMenos, false, PUSH.pads === 'tocar' || PUSH.s0 > 0); bl(C.octMas, false, PUSH.pads === 'tocar' || PUSH.s0 < nE - PUSH_N);
  bl(PUSH_CC_FIJA, !!PUSH_AJ.fija); bl(pushCcNuevo(), false);
  bl(C.pagIzq, false); bl(C.pagDer, false);
  bl(C.izq, false, pushIdxSel() > 0); bl(C.der, false, pushIdxSel() < pushCanales().length - 1);
  bl(C.master, V.selKind === 'mst');
  { const nv = PUSH.paso === 'nav' && PUSH.nav ? PUSH.nav.modo : null; bl(C.add, nv === 'add' || nv === 'pista'); bl(C.addDev, nv === 'add'); bl(C.swap, nv === 'swap'); bl(C.browse, nv === 'swap'); }
  if (PUSH.paso === 'sesion') { bl(C.arriba, false, (PUSH.sesSel || 0) > 0); bl(C.abaj, false, (PUSH.sesSel || 0) < nE - 1); }
  else { bl(C.arriba, false, PUSH.s0 > 0); bl(C.abaj, false, PUSH.s0 < Math.max(0, nE - PUSH_N)); }
  bl(C.sesPant, PUSH.paso === 'sesion');
  bl(C.capture, false, captHay());   // CAPTURAR MIDI
  bl(C.shift, PUSH.mayus); bl(C.select, !!PUSH.mant.select); bl(C.delete, !!PUSH.mant.delete); bl(C.duplicate, !!PUSH.mant.duplicate);
  bl(C.undo, false); bl(C.save, false); bl(C.quantize, false); bl(C.double, false); bl(C.tap, false);
  bl(C.lock, !!PUSH.dev.lock, PUSH.enc === 'dev'); bl(C.user, true);
  return out;
}
/* El reloj MIDI al Push, para que lata y parpadee al tempo: 24 por negra
   —por pulso de DAWning, que es lo que cuenta `tempoEn`—, repartidos por
   fotogramas. */
function pushReloj() {
  const ahora = performance.now();
  if (!PUSH.relojT) { PUSH.relojT = ahora; return; }
  const dt = Math.min(0.25, (ahora - PUSH.relojT) / 1000); PUSH.relojT = ahora;
  const bpm = tempoVigente(E && E.playing ? E.position() : (E && E.startBeat) || 0) || 120;
  PUSH.reloj += dt * bpm / 60 * 24;
  let n = Math.min(12, Math.floor(PUSH.reloj));
  PUSH.reloj -= Math.floor(PUSH.reloj);
  while (n-- > 0) pushMandar([0xF8]);
}
/* En cada fotograma: lo que ha cambiado, y sólo eso. */
function pushPintar() {
  if (!pushActivo() || !PUSH.cache) return;
  pushSeguirSeleccion();
  pushDevSeguir();
  pushRuedaPendiente();
  pushReloj();
  pushMpeAlDia();
  const C = PUSH.cache;
  pushPadsEstado().forEach(([nota, l]) => {
    const k = l.c + (l.a ? '/' + l.a + ':' + l.ac : '');
    if (C.pads.get(nota) === k) return;
    C.pads.set(nota, k);
    pushMandar([0x90, nota, l.c]);
    if (l.a) pushMandar([l.a, nota, l.ac]);
  });
  pushBotonesEstado().forEach(([cc, v]) => {
    if (C.cc.get(cc) === v) return;
    C.cc.set(cc, v); pushMandar([0xB0, cc, v]);
  });
  pushPantallaPintar();
}

/* ---------- PUSH · la pantalla ----------
   La segunda entrega (18-oct-2026; Lord Labsubs: «la pantalla, con los colores
   de noche»). 960×160 por WebUSB, aparte del MIDI: la interfaz 0 del aparato
   (clase del fabricante) y su salida en bloque, el endpoint 1. Comprobado con
   su Push 3 desde `file://` con una página de prueba, a 29 fotogramas por
   segundo (ver §20 de `claude/push.md`):
     · Cada fotograma: la cabecera FF CC AA 88 y doce ceros, y luego 160 líneas
       de 2048 bytes —960 píxeles de 16 bits y 128 bytes de relleno—, 327.680
       en total, en trozos de 16 KB.
     · Cada píxel, BGR565 en little endian: el azul en los bits altos, el rojo
       en los bajos. Y el fotograma entero, relleno incluido, con XOR byte a
       byte por E7 F3 E7 FF.
     · Lo que no se refresca se apaga a los dos segundos: se repinta cada uno
       aunque nada cambie.
   CÓMO SE PINTA: `pushPantallaModelo` dice QUÉ hay —textos, valores, colores,
   en datos sueltos— y su firma decide si hay que repintar; `pushPantallaDibujar`
   lo pinta en un lienzo fuera del documento y `pushPantallaCodificar` lo pasa
   al formato del Push. Como mucho 30 por segundo y nunca dos a la vez.
   SIEMPRE CON LOS COLORES DE NOCHE, sea cual sea el tema: la pantalla del Push
   es negra y un tema claro se vería mal en ella. Se leen de la regla `:root` de
   la hoja —la de Noche, la única sin `data-tema`—, así que si Noche cambia, la
   pantalla cambia con él.
   EL PERMISO: el navegador pide elegir el aparato una vez (con un gesto: el
   botón del aviso que sale al conectar el Push, o MIDI ▸ Superficies de Control ▸ Push ▸ Conectar la
   pantalla…). Con el permiso dado, `getDevices` lo devuelve y se abre solo.
   Si Live tiene el Push, la interfaz no se puede reclamar: se dice y se sigue
   sin pantalla. Al soltar el Push (USER) se pinta de negro y se suelta. */
const PUSH_USB = { vendor: 0x2982, 3: 0x1969, 2: 0x1967 };
const PUSH_PW = 960, PUSH_PH = 160, PUSH_LINEA = 2048, PUSH_FRANJA = 22;
const PUSH_CAB = new Uint8Array([0xFF, 0xCC, 0xAA, 0x88, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const PUSH_TROZO = 16384;
const PUSH_REFRESCO = 1000;      // ms: aunque nada cambie
const PUSH_MIN_MS = 33;          // 30 fotogramas por segundo como mucho
const PANT = {
  dev: null, intf: 0, ep: 1, abriendo: false, enviando: false, ultimo: 0, firma: '',
  fb: null, f16: null, lienzo: null, g: null, cuadros: 0, noche: null, avisado: false, error: ''
};
const pushUsbFiltros = () => [{ vendorId: PUSH_USB.vendor, productId: PUSH_USB[3] }, { vendorId: PUSH_USB.vendor, productId: PUSH_USB[2] }];
const pushUsbEsPush = d => !!d && d.vendorId === PUSH_USB.vendor && (d.productId === PUSH_USB[3] || d.productId === PUSH_USB[2]);
function pushPantallaLista() { return !!PANT.dev; }

/* Los colores de Noche, de su regla de la hoja; un `var(--x)` se resuelve con
   la misma regla. */
function pushNoche() {
  /* El acento sigue al Color global (en su versión de Noche): se rehace al cambiarlo. */
  if (PANT.noche && PANT.noche.color === COLOR_ACTUAL) return PANT.noche;
  const v = {};
  try {
    for (const hoja of document.styleSheets) {
      let reglas; try { reglas = hoja.cssRules; } catch (e) { continue; }
      for (const r of reglas) {
        if (r.selectorText !== ':root' || !r.style.getPropertyValue('--n0')) continue;
        for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; if (p.startsWith('--')) v[p] = r.style.getPropertyValue(p).trim(); }
        break;
      }
      if (v['--n0']) break;
    }
  } catch (e) { globalThis.calla?.(e) }
  const de = (k, d) => {
    let x = v[k], n = 0;
    while (x && /var\(--[\w-]+\)/.test(x) && n++ < 5) x = x.replace(/var\((--[\w-]+)\)/g, (m, q) => v[q] || '');
    return x || d;
  };
  PANT.noche = {
    fondo: de('--n0', '#0C0E10'), surco: de('--n1', '#141719'), panel: de('--n2', '#1B1E22'), alto: de('--n3', '#24282E'),
    borde: de('--n4', '#2E343B'), tinta: de('--ink', '#EDF1F6'), tintaDim: de('--ink-dim', '#B4BDC7'),
    tintaTenue: de('--ink-faint', '#99A2AC'), cian: de('--cyan', '#47B4C9'),
    color: COLOR_ACTUAL, ambar: (COLOR_ACTUAL !== 'naranja' && COLORES[COLOR_ACTUAL] && COLORES[COLOR_ACTUAL].m.oscuro) || de('--amber', '#E86A33'),
    verde: de('--verde', '#2FBF6B'), rojo: de('--red', '#D9432F'), aviso: de('--aviso', '#E86A33'),
    mono: de('--mono', 'monospace'), sans: de('--sans', 'sans-serif'),
    pista: de('--knob-trk', '#434A53'), cuerpo: de('--knob-cuerpo', '#0B0B0C'), moleteado: de('--knob-moleteado', '#4A4C50'),
    falda: de('--knob-falda', '#55585C'), filete: de('--knob-falda-filete', '#6E7276'), raya: de('--knob-raya', '#F4F2EE'),
    fam: { fx: de('--fam-fx'), inst: de('--fam-inst'), drum: de('--fam-drum'), mfx: de('--fam-midi'),
      mod: de('--fam-mod'), ana: de('--fam-ana'), gen: de('--fam-gen'), rack: de('--fam-rack'), plug: de('--fam-plug') }
  };
  return PANT.noche;
}
const pushColFam = tipo => { const N = pushNoche(); return (N.fam[familiaDev(tipo)]) || N.ambar; };
const pushCifra = (x, d) => (+x).toFixed(d).replace('.', IDIOMA === 'en' ? '.' : ',');
const pushR3 = x => Math.round(clamp(+x || 0, 0, 1) * 1000) / 1000;

/* ---------- abrir, pedir y soltar ---------- */
async function pushPantallaBuscar() {
  if (!navigator.usb || !pushActivo() || PANT.dev || PANT.abriendo) return;
  let ds = [];
  try { ds = (await navigator.usb.getDevices()).filter(pushUsbEsPush); } catch (e) { globalThis.calla?.(e) }
  const d = ds.find(x => x.productId === PUSH_USB[PUSH.modelo]) || ds[0];
  if (d) { await pushPantallaAbrir(d); return; }
  /* Sin permiso todavía: un aviso con el botón, que es el gesto que pide el
     navegador. Una vez por sesión; después está en el menú MIDI. */
  if (!PANT.avisado && typeof mcpAviso === 'function') {
    PANT.avisado = true;
    mcpAviso(T('El Push está conectado. Para usar su pantalla, el navegador pide permiso una vez.'),
      [[T('Conectar la pantalla'), pushPantallaPedir]], 'Push');
  }
}
/* Con el gesto de un clic: `requestDevice` va antes de cualquier espera. */
function pushPantallaPedir() {
  if (!navigator.usb) { toast(T('Este navegador no puede usar la pantalla del Push: hace falta Chrome o Edge'), 6000); return Promise.resolve(false); }
  let p;
  try { p = navigator.usb.requestDevice({ filters: pushUsbFiltros() }); } catch (e) { return Promise.resolve(false); }
  return p.then(d => pushPantallaAbrir(d)).catch(e => {
    if (!e || e.name !== 'NotFoundError') toast(T('La pantalla del Push no se ha podido abrir') + ': ' + (e && e.message || e), 6000);
    return false;
  });
}
async function pushPantallaAbrir(d) {
  if (!d || PANT.dev || PANT.abriendo) return false;
  if (!pushActivo()) return false;
  PANT.abriendo = true;
  try {
    if (!d.opened) await d.open();
    if (d.configuration === null) await d.selectConfiguration(1);
    /* La de la pantalla es la interfaz del fabricante con salida en bloque de
       número más bajo: la 0 (la 6 es otra cosa). */
    const ivs = d.configuration.interfaces.filter(i => i.alternate && i.alternate.interfaceClass === 0xFF
      && i.alternate.endpoints.some(e => e.direction === 'out' && e.type === 'bulk'));
    ivs.sort((a, b) => a.interfaceNumber - b.interfaceNumber);
    const iv = ivs[0];
    if (!iv) throw new Error(T('no tiene la interfaz de la pantalla'));
    await d.claimInterface(iv.interfaceNumber);
    PANT.dev = d; PANT.intf = iv.interfaceNumber;
    PANT.ep = iv.alternate.endpoints.find(e => e.direction === 'out' && e.type === 'bulk').endpointNumber;
    PANT.firma = ''; PANT.ultimo = 0; PANT.error = '';
    toast(T('Pantalla del Push conectada'), 2500);
    if (typeof renderAll === 'function') renderAll();
    return true;
  } catch (e) {
    PANT.error = String(e && e.message || e);
    try { if (d.opened) await d.close(); } catch (e2) { globalThis.calla?.(e2) }
    toast(T('La pantalla del Push no se ha podido abrir: la puede tener Live u otro programa'), 6000);
    return false;
  } finally { PANT.abriendo = false; }
}
/* Soltarla: de negro, para que no se quede con lo último, y libre para Live. */
async function pushPantallaCerrar(negro) {
  const d = PANT.dev; if (!d) return;
  PANT.dev = null; PANT.firma = '';
  for (let k = 0; PANT.enviando && k < 50; k++) await new Promise(z => setTimeout(z, 10));
  if (negro) { pushPantallaNegro(); await pushPantallaMandar(d, PANT.ep); }
  try { await d.releaseInterface(PANT.intf); } catch (e) { globalThis.calla?.(e) }
  try { await d.close(); } catch (e) { globalThis.calla?.(e) }
}
if (typeof navigator !== 'undefined' && navigator.usb && navigator.usb.addEventListener) {
  navigator.usb.addEventListener('connect', ev => { if (pushUsbEsPush(ev.device) && pushActivo()) pushPantallaBuscar(); });
  navigator.usb.addEventListener('disconnect', ev => { if (ev.device === PANT.dev) { PANT.dev = null; PANT.firma = ''; } });
}

/* ---------- qué hay en la pantalla ----------
   Tres franjas: arriba, los rótulos de la fila de botones de arriba; abajo, los
   de la fila de abajo —las pistas del banco—; en medio, una línea con lo que
   mandan los encoders y una columna por encoder: nombre, valor y recorrido. */
function pushPantallaModelo() {
  const N = pushNoche();
  const m = { arriba: [], abajo: [], izq: '', der: '', derToque: false, cols: [], aviso: null };
  if (PUSH.aviso && performance.now() < PUSH.aviso.hasta) m.aviso = PUSH.aviso.txt;
  const col = (n, v, f, c, i, extra) => Object.assign({ n, v, f: pushR3(f), col: c, toque: !!PUSH.toque[i] }, extra || {});
  if (PUSH.paso === 'setup') {
    m.izq = T('AJUSTES');
    m.cols[0] = col(T('LUCES'), Math.round(PUSH_AJ.luces * 100) + ' %', (PUSH_AJ.luces - 0.1) / 0.9, N.ambar, 0);
    m.cols[1] = col(T('PANTALLA'), Math.round(PUSH_AJ.pantalla * 100) + ' %', (PUSH_AJ.pantalla - 0.2) / 0.8, N.ambar, 1);
    pushMpeModelo(m, N, col);
    const s = pushColorPant();
    m.cols[7] = col(T('COLOR'), Math.round(s * 100) + ' %', (s - 1) / 1.5, N.ambar, 7);
    return m;
  }
  if (PUSH.paso === 'escala') {
    const ks = Object.keys(SCALES), k = Math.max(0, ks.indexOf(P.key.scale));
    m.izq = T('ESCALA');
    m.cols[0] = col(T('Tónica'), NOTE_NAMES[+P.key.root || 0], (+P.key.root || 0) / 11, N.ambar, 0);
    m.cols[1] = col(T('Escala'), T(P.key.scale), k / Math.max(1, ks.length - 1), N.ambar, 1);
    m.abajo[0] = { t: T(PUSH.enTono ? 'EN TONO' : 'CROMÁTICO'), col: N.tinta, sel: true, marcas: '' };
    return m;
  }
  const banco = pushBanco(), ch = curChannel(), sel = ch ? ch.t : null;
  for (let i = 0; i < PUSH_N; i++) {
    const t = banco[i];
    m.abajo[i] = t ? { t: pushNomCanal(t), col: t.color || N.tinta, sel: t === sel, marcas: (t.mute ? 'M' : '') + (t.solo ? 'S' : '') + (t.arm ? '●' : '') } : null;
  }
  if (pushSesModelo(m, N) || pushNavModelo(m, N) || pushPasoModelo(m, N, col) || pushClipModelo(m, N, col)) return m;
  if (PUSH.enc === 'dev') {
    const c = pushCanalDev(), ds = mcuDispositivos(c), bd = pushDevActual();
    for (let i = 0; i < PUSH_N; i++) {
      const x = ds[PUSH.dev.lista0 + i];
      m.arriba[i] = x ? { t: x.meta.n, sel: !!(bd && x.dev === bd.dev), apagado: x.dev.on === false, col: pushColFam(x.dev.type) } : null;
    }
    m.izq = (c ? c.name : '') + (bd ? ' · ' + bd.meta.n : '');
    if (!bd) { m.der = T('Sin dispositivos'); return m; }
    const ls = mcuMandos(bd), np = Math.max(1, Math.ceil(ls.length / PUSH_N));
    m.der = T('página') + ' ' + (PUSH.dev.pag + 1) + '/' + np + (PUSH.dev.lock ? ' · ' + T('FIJADO') : '');
    for (let i = 0; i < PUSH_N; i++) {
      const l = ls[PUSH.dev.pag * PUSH_N + i]; if (!l) continue;
      const o = { c, l }, bip = l.min < 0 && l.max > 0 ? pushR3(1 - l.aY(0)) : null;
      m.cols[i] = col(T(l.n), mcuTextoValor(o), mcuN01(o), pushColFam(bd.dev.type), i, { bip });
    }
    return m;
  }
  const tabs = pushTabs(), tab = tabs[PUSH.tab] || tabs[0];
  tabs.slice(0, PUSH_N).forEach((x, i) => { m.arriba[i] = { t: T(x.n), sel: x === tab }; });
  /* Sin rótulo del modo (20-dic-2026, Lord Labsubs): la pestaña ya sale
     resaltada arriba, así que la línea de lectura sobra y su sitio se lo
     llevan el fader, los medidores y los mandos. El MÁSTER pasa al hueco de
     la derecha de la fila de arriba; con ocho pestañas no hay hueco y se queda
     en su línea. */
  m.der = T('MÁSTER') + ' ' + mcuTextoValor(pushEnc(8)); m.derToque = !!PUSH.toque[8];
  m.derArriba = tabs.length < PUSH_N;
  for (let i = 0; i < PUSH_N; i++) {
    const o = pushEnc(i); if (!o || !o.l) continue;
    const extra = { bip: tab.k === 'pan' ? 0.5 : null };
    if (tab.k === 'vol') {            // el volumen es un fader, con su marca de 0 dB
      extra.fader = 1; extra.cero = o.l.min < 0 && o.l.max > 0 ? pushR3(1 - o.l.aY(0)) : null;
    }
    /* Los medidores, también con el transporte parado (12-dic-2026): tocando
       los pads o con la entrada a la escucha suena sin Play, y los del
       mezclador de DAWning se mueven. Antes sólo salían sonando. */
    if (tab.k === 'vol') {
      const dbL = o.c._dbL != null ? o.c._dbL : -99, dbR = o.c._dbR != null ? o.c._dbR : -99;
      const cc = d => d > MTR_RED ? 2 : d > MTR_GREEN ? 1 : 0;
      extra.medL = Math.round(meterNorm(dbL) * 80); extra.medR = Math.round(meterNorm(dbR) * 80);
      extra.medLC = cc(dbL); extra.medRC = cc(dbR);
      extra.med = Math.max(extra.medL, extra.medR);
    }
    m.cols[i] = col('', mcuTextoValor(o), mcuN01(o), o.c.color || N.tinta, i, extra);
  }
  return m;
}

/* ---------- pintarla ---------- */
/* El volumen de Mix, como fader: una ranura vertical con la tapa donde está el valor y la marca
   de 0 dB, y al lado los medidores L y R, anchos. Va debajo de la cifra; las ranuras de los
   medidores salen siempre, para que nada salte al arrancar el transporte. */
function pushFaderDibujar(g, N, x, c, y1, top = 74) {
  const bot = y1 - 12, h = bot - top, col = c.col || N.ambar, est = FADER_ACTUAL;
  const xf = x + 24, f = clamp(+c.f || 0, 0, 1), yc = bot - f * h, yr = Math.round(yc);
  const rr = (a, b, w, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(a, b, w, hh, r); else g.rect(a, b, w, hh); };
  /* RELIEVE (20-dic-2026, como en DAWning): la tapa echa sombra hacia abajo y
     tiene volumen —claro arriba, oscuro abajo—; la luz viene de arriba. */
  const cap = (w, hh, r, rell, borde, bw) => {
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
    rr(xf - w / 2, yr - hh / 2, w, hh, r); g.fillStyle = rell; g.fill(); g.restore();
    const vg = g.createLinearGradient(0, yr - hh / 2, 0, yr + hh / 2);
    vg.addColorStop(0, 'rgba(255,255,255,.24)'); vg.addColorStop(.45, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)');
    rr(xf - w / 2, yr - hh / 2, w, hh, r); g.fillStyle = vg; g.fill();
    if (borde) { rr(xf - w / 2 + bw / 2, yr - hh / 2 + bw / 2, w - bw, hh - bw, Math.max(0, r - bw / 2)); g.strokeStyle = borde; g.lineWidth = bw; g.stroke(); }
  };
  if (c.cero != null) { const y0db = Math.round(bot - c.cero * h); g.fillStyle = N.tintaTenue; g.fillRect(xf - 14, y0db, 5, 1); g.fillRect(xf + 9, y0db, 5, 1); }
  if (est === 'relleno') {
    rr(xf - 3, top, 6, h, 3); g.fillStyle = N.surco; g.fill();
    g.save(); rr(xf - 3, top, 6, h, 3); g.clip(); g.fillStyle = N.ambar; g.fillRect(xf - 3, yr, 6, bot - yr); g.restore();
    g.fillStyle = N.tinta; g.fillRect(xf - 12, yr - 3, 24, 5);
  } else if (est === 'puntos') {
    for (let y = bot - 2; y >= top; y -= 6) { g.fillStyle = y >= yc ? N.ambar : N.borde; g.fillRect(xf - 1, Math.round(y) - 1, 3, 3); }
    cap(20, 13, 6.5, N.panel, N.ambar, 1.5);
  } else if (est === 'consola') {
    rr(xf - 2, top, 4, h, 1); g.fillStyle = N.cuerpo; g.fill();
    cap(24, 13, 3, N.cuerpo, N.moleteado, 1.5);
    g.fillStyle = N.raya; g.fillRect(xf - 8, yr - 1, 16, 2);
  } else if (est === 'estudio') {
    rr(xf - 4, top, 8, h, 1); g.fillStyle = N.cuerpo; g.fill(); g.strokeStyle = N.borde; g.lineWidth = 1; g.strokeRect(xf - 3.5, top + .5, 7, h - 1);
    cap(24, 13, 3, N.falda, N.filete, 1.5);
    g.fillStyle = N.moleteado; g.fillRect(xf - 8, yr - 4, 2, 8); g.fillRect(xf + 6, yr - 4, 2, 8);
    g.fillStyle = N.raya; g.fillRect(xf - 5, yr - 1, 10, 2);
  } else {
    rr(xf - 2, top, 4, h, 2); g.fillStyle = N.surco; g.fill(); g.strokeStyle = N.borde; g.lineWidth = 1; g.strokeRect(xf - 1.5, top + .5, 3, h - 1);
    cap(24, 12, 2, N.alto, col, 1.5);
    g.fillStyle = N.tinta; g.fillRect(xf - 8, yr - 1, 16, 2);
  }
  const bw = 22, mx0 = x + cw0() - 6 - 2 * bw - 4;
  [[c.medL, c.medLC], [c.medR, c.medRC]].forEach(([v, k], j) => {
    const mx = mx0 + j * (bw + 4);
    g.fillStyle = N.surco; g.fillRect(mx, top, bw, h);
    if (c.med != null) {
      const hv = Math.round(v * h / 80);
      g.fillStyle = k === 2 ? N.rojo : k === 1 ? N.aviso : N.verde;
      g.fillRect(mx, bot - hv, bw, hv);
    }
  });
  g.font = '600 9px ' + N.mono; g.textAlign = 'center'; g.fillStyle = N.tintaTenue;
  g.fillText('L', mx0 + bw / 2, bot + 7); g.fillText('R', mx0 + bw + 4 + bw / 2, bot + 7);
}
const cw0 = () => PUSH_PW / PUSH_N;
/* El mando de cada columna, en el ESTILO que esté puesto en Apariencia ▸ Estilo de mandos
   (`MANDO_ACTUAL`). Las medidas son las del `viewBox` de 100 de `mandoPiezas`, a escala `k`:
   el anillo de fábrica sigue siendo de 22 de radio y 4 de grueso, y los cinco ocupan la misma caja. */
function pushMandoDibujar(g, N, cx, cy, c, k = 0.48) {
  const est = MANDO_ACTUAL, f = c.f, col = c.col || N.ambar, rad = d => (d - 90) * Math.PI / 180;
  const A0 = KNOB_A0, A1 = KNOB_A0 + KNOB_SWEEP, ang = A0 + f * KNOB_SWEEP;
  const aBip = c.bip != null ? A0 + c.bip * KNOB_SWEEP : null;
  const arco = (d0, d1, r, w, color) => {
    g.lineWidth = w * k; g.lineCap = 'butt'; g.strokeStyle = color;
    g.beginPath(); g.arc(cx, cy, r * k, rad(d0), rad(d1)); g.stroke();
  };
  const lleno = (r, w) => {            // la pista entera y, encima, lo que se llena
    arco(A0, A1, r, w, N.pista);
    if (aBip != null) arco(Math.min(aBip, ang), Math.max(aBip, ang) + 0.4, r, w, col);
    else arco(A0, ang + 0.4, r, w, col);
  };
  const disco = (r, rell, filete) => {
    g.beginPath(); g.arc(cx, cy, r * k, 0, 6.2832);
    if (rell) { g.fillStyle = rell; g.fill(); }
    if (filete) { g.lineWidth = 1; g.strokeStyle = filete; g.stroke(); }
  };
  /* RELIEVE (20-dic-2026, como en DAWning): lo que se levanta del panel echa
     sombra hacia abajo (`sombra`, antes de pintarlo) y tiene volumen con la luz
     de arriba (`volumen`, encima). No gira con el mando. */
  const sombra = (r, alfa) => {
    g.save(); g.shadowColor = 'rgba(0,0,0,' + alfa + ')'; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
    g.beginPath(); g.arc(cx, cy, r * k - .5, 0, 6.2832); g.fillStyle = '#000'; g.fill(); g.restore();
  };
  const volumen = (r, luz) => {
    const vg = g.createLinearGradient(0, cy - r * k, 0, cy + r * k);
    vg.addColorStop(0, 'rgba(255,255,255,' + luz + ')'); vg.addColorStop(.45, 'rgba(255,255,255,0)');
    vg.addColorStop(.6, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.32)');
    g.beginPath(); g.arc(cx, cy, r * k, 0, 6.2832); g.fillStyle = vg; g.fill();
  };
  const raya = (r1, r2, w, color) => {
    const a = rad(ang), co = Math.cos(a), si = Math.sin(a);
    g.lineWidth = w * k; g.lineCap = 'round'; g.strokeStyle = color;
    g.beginPath(); g.moveTo(cx + r1 * k * co, cy + r1 * k * si); g.lineTo(cx + r2 * k * co, cy + r2 * k * si); g.stroke();
    g.lineCap = 'butt';
  };
  if (est === 'tapa') {
    lleno(46, 7);
    sombra(33, .6); disco(33, N.alto, N.borde); volumen(33, .2);
    raya(9.2, 30.4, 6, N.tinta);
  } else if (est === 'corona') {
    const n = 14, R = 41;
    for (let i = 0; i <= n; i++) {
      const d = A0 + i * KNOB_SWEEP / n, t = i / n;
      const enc = aBip != null ? (t >= Math.min(c.bip, f) - 1e-6 && t <= Math.max(c.bip, f) + 1e-6) : t <= f + 1e-6;
      g.fillStyle = enc ? col : N.pista;
      g.beginPath(); g.arc(cx + R * k * Math.cos(rad(d)), cy + R * k * Math.sin(rad(d)), 3.2, 0, 6.2832); g.fill();
    }
    disco(25, null, N.borde); volumen(25, .2);
    g.fillStyle = N.tinta; g.beginPath(); g.arc(cx + 17 * k * Math.cos(rad(ang)), cy + 17 * k * Math.sin(rad(ang)), 2.4, 0, 6.2832); g.fill();
  } else if (est === 'consola') {
    const fijos = [A0, A1].concat(aBip != null ? [0] : []);
    g.fillStyle = N.tintaDim;
    fijos.forEach(d => { g.beginPath(); g.arc(cx + 47.5 * k * Math.cos(rad(d)), cy + 47.5 * k * Math.sin(rad(d)), 1.4, 0, 6.2832); g.fill(); });
    sombra(42, .6); disco(42, N.cuerpo, null); volumen(42, .2);
    const perim = 2 * Math.PI * 37.75 * k;      // el moleteado: veinte muescas
    g.save(); g.setLineDash([0.19 * perim / 20, 0.81 * perim / 20]); g.lineWidth = 5.5 * k; g.strokeStyle = N.moleteado;
    g.beginPath(); g.arc(cx, cy, 37.75 * k, 0, 6.2832); g.stroke(); g.restore();
    sombra(24, .5); disco(23.5, col, null); volumen(23.5, .3);
    raya(5, 41, 5, N.raya);
  } else if (est === 'estudio') {
    sombra(48.75, .6); disco(48.75, N.falda, N.filete); volumen(48.75, .2);
    sombra(29.5, .5); disco(29, col, null); volumen(29, .3);
    g.globalAlpha = 0.28; disco(18, null, N.raya); g.globalAlpha = 1;
    raya(31, 45.25, 5.5, N.raya);
  } else {
    arco(A0, A1, 22 / k, 4 / k, N.borde);            // Anillo: lo de siempre
    if (aBip != null) arco(Math.min(aBip, ang), Math.max(aBip, ang) + 0.4, 22 / k, 4 / k, col);
    else arco(A0, ang + 0.4, 22 / k, 4 / k, col);
  }
}
function pushPantallaLienzo() {
  if (PANT.g) return PANT.g;
  const cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(PUSH_PW, PUSH_PH)
    : Object.assign(document.createElement('canvas'), { width: PUSH_PW, height: PUSH_PH });
  PANT.lienzo = cv; PANT.g = cv.getContext('2d', { willReadFrequently: true });
  return PANT.g;
}
function pushRecortar(g, s, w) {
  s = String(s == null ? '' : s);
  if (g.measureText(s).width <= w) return s;
  while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1);
  return s + '…';
}
function pushPantallaDibujar(g, m) {
  const N = pushNoche(), W = PUSH_PW, H = PUSH_PH, F = PUSH_FRANJA, cw = W / PUSH_N;
  g.fillStyle = N.fondo; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle'; g.textAlign = 'center';
  // arriba: la fila de botones de arriba
  m.arriba.forEach((c, i) => {
    if (!c) return;
    const x = i * cw;
    if (c.sel) { g.fillStyle = c.col || N.tinta; g.fillRect(x + 2, 1, cw - 4, F - 3); }
    g.fillStyle = c.sel ? N.fondo : c.apagado ? N.tintaTenue : (c.col || N.tintaDim);
    g.font = '600 13px ' + N.sans;
    g.fillText(pushRecortar(g, c.t, cw - 12), x + cw / 2, F / 2);
  });
  /* En la Sesión no hay fila de arriba: la línea de lectura sube a su franja y
     los clips ganan el sitio (11-nov-2026). */
  const ses = !!m.ses, yL = ses ? 9 : F + 9;
  g.fillStyle = N.borde; if (!ses) g.fillRect(0, F, W, 1); g.fillRect(0, H - F - 1, W, 1);
  /* Sin nada que leer en la línea (el Mix, 20-dic-2026), la línea no se
     dibuja y las columnas suben a ocupar su sitio. */
  const justo = !ses && !m.izq && (!m.der || m.derArriba);
  if (m.derArriba && m.der && !m.arriba[PUSH_N - 1]) {
    g.font = '600 13px ' + N.sans; g.textAlign = 'center'; g.fillStyle = m.derToque ? N.tinta : N.tintaTenue;
    g.fillText(pushRecortar(g, m.der, cw - 12), (PUSH_N - 1) * cw + cw / 2, F / 2);
  }
  // la línea de lo que mandan los encoders
  if (!justo) {
    g.font = '11px ' + N.mono; g.textAlign = 'left'; g.fillStyle = N.tintaTenue;
    g.fillText(pushRecortar(g, m.izq, W / 2 - 16), 8, yL);
    g.textAlign = 'right'; g.fillStyle = m.derToque ? N.tinta : N.tintaTenue;
    if (!m.derArriba) g.fillText(pushRecortar(g, m.der, W / 2 - 16), W - 8, yL);
  }
  // una columna por encoder
  const y0 = justo ? F + 2 : F + 18, y1 = H - F - 2;
  for (let i = 0; i < PUSH_N; i++) {
    const c = m.cols[i], x = i * cw;
    if (i && !ses) { g.fillStyle = N.surco; g.fillRect(x, y0, 1, y1 - y0); }
    if (!c) continue;
    if (c.toque) { g.fillStyle = N.panel; g.fillRect(x + 2, y0, cw - 4, y1 - y0); }
    g.textAlign = 'center';
    if (c.n) { g.font = '12px ' + N.sans; g.fillStyle = N.tintaDim; g.fillText(pushRecortar(g, c.n, cw - 12), x + cw / 2, y0 + 9); }
    g.font = (c.toque ? '600 ' : '') + '15px ' + N.mono; g.fillStyle = N.tinta;
    const yV = y0 + (c.n ? 28 : justo ? 14 : 18);
    g.fillText(pushRecortar(g, c.v, cw - 12), x + cw / 2, yV);
    if (m.onda || m.rollo) continue;      // con la onda o las notas del clip, sólo el nombre y el valor
    // el recorrido: tres cuartos de vuelta, en el estilo de mandos de la interfaz
    if (c.fader) { pushFaderDibujar(g, N, x, c, y1, justo ? yV + 16 : 74); continue; }
    if (justo) pushMandoDibujar(g, N, x + cw / 2, y1 - 33, c, 0.56);
    else pushMandoDibujar(g, N, x + cw / 2, y1 - 30, c);
  }
  if (m.onda || m.rollo) pushOndaDibujar(g, m, N, PUSH_ONDA_X, y0 + 42, W - PUSH_ONDA_X, y1 - 2);
  if (m.listas) pushListasDibujar(g, m, N, cw, y0, y1);
  if (m.ses) pushSesDibujar(g, m, N, cw, 19, y1);
  // abajo: las pistas del banco, cada una en su color
  m.abajo.forEach((c, i) => {
    if (!c) return;
    const x = i * cw, y = H - F;
    g.fillStyle = c.col || N.tinta;
    if (c.sel) g.fillRect(x + 2, y + 2, cw - 4, F - 3); else g.fillRect(x + 2, y + 1, cw - 4, 3);
    g.font = '600 13px ' + N.sans; g.textAlign = 'center';
    g.fillStyle = c.sel ? N.fondo : N.tinta;
    const ancho = cw - 12 - (c.marcas ? c.marcas.length * 11 : 0);
    g.fillText(pushRecortar(g, c.t, ancho), x + cw / 2 - (c.marcas ? c.marcas.length * 5 : 0), y + F / 2 + 1);
    if (c.marcas) {
      g.font = '700 11px ' + N.mono; g.textAlign = 'right';
      [...c.marcas].forEach((q, k, a) => {
        g.fillStyle = c.sel ? N.fondo : q === 'M' ? N.ambar : q === 'S' ? N.cian : N.rojo;
        g.fillText(q, x + cw - 6 - (a.length - 1 - k) * 11, y + F / 2 + 1);
      });
    }
  });
  // el aviso, encima de todo
  if (m.aviso) {
    g.font = '600 20px ' + N.sans;
    const txt = pushRecortar(g, m.aviso, W - 120), w = Math.min(W - 80, g.measureText(txt).width + 48), h = 44;
    const x = (W - w) / 2, y = (H - h) / 2 + 8;
    g.fillStyle = N.alto; g.fillRect(x, y, w, h);
    g.strokeStyle = N.ambar; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = N.tinta; g.textAlign = 'center'; g.fillText(txt, W / 2, y + h / 2 + 1);
  }
}
/* Al formato del Push: BGR565, el XOR ya puesto (los píxeles pares caen en los
   bytes E7 F3 y los impares en E7 FF) y el brillo de PANTALLA, en una tabla.
   En little endian, como el Mac. */
function pushPantallaBuf() {
  if (PANT.fb) return;
  PANT.fb = new Uint8Array(PUSH_LINEA * PUSH_PH);
  PANT.f16 = new Uint16Array(PANT.fb.buffer);
  pushPantallaNegro();
}
function pushPantallaNegro() {
  pushPantallaBuf();
  const f = PANT.f16;
  for (let i = 0; i < f.length; i++) f[i] = i & 1 ? 0xFFE7 : 0xF3E7;
}
let PUSH_LUT = null;
/* COLOR de Setup: la pantalla del Push enseña los colores más lavados que la
   de un ordenador, así que cada píxel se aleja de su gris (la luminancia) en
   ese factor antes de ir a RGB565. Los grises no cambian. */
const pushColorPant = () => Math.round(clamp(+PUSH_AJ.color || 1.6, 1, 2.5) * 20) / 20;
function pushPantallaSaturar(d, s) {
  if (s === 1) return;
  for (let p = 0; p < d.length; p += 4) {
    const r = d[p], g = d[p + 1], b = d[p + 2], l = (r * 77 + g * 150 + b * 29) >> 8;
    d[p] = l + (r - l) * s; d[p + 1] = l + (g - l) * s; d[p + 2] = l + (b - l) * s;   // Uint8Clamped: se recorta solo
  }
}
function pushPantallaCodificar(img, brillo) {
  pushPantallaBuf();
  pushPantallaSaturar(img.data, pushColorPant());
  const b = clamp(+brillo || 1, 0.05, 1);
  if (!PUSH_LUT || PUSH_LUT.b !== b) {
    const c5 = new Uint16Array(256), c6 = new Uint16Array(256);
    for (let v = 0; v < 256; v++) { const w = Math.round(v * b); c5[v] = w >> 3; c6[v] = w >> 2; }
    PUSH_LUT = { b, c5, c6 };
  }
  const d = img.data, f = PANT.f16, L = PUSH_LINEA >> 1, { c5, c6 } = PUSH_LUT;
  for (let y = 0, p = 0; y < PUSH_PH; y++) {
    const o = y * L;
    for (let x = 0; x < PUSH_PW; x++, p += 4) {
      const v = (c5[d[p + 2]] << 11) | (c6[d[p + 1]] << 5) | c5[d[p]];
      f[o + x] = v ^ (x & 1 ? 0xFFE7 : 0xF3E7);
    }
  }
}
async function pushPantallaMandar(d, ep) {
  if (!d || !PANT.fb) return false;
  PANT.enviando = true;
  try {
    await d.transferOut(ep, PUSH_CAB);
    for (let i = 0; i < PANT.fb.length; i += PUSH_TROZO) await d.transferOut(ep, PANT.fb.subarray(i, i + PUSH_TROZO));
    PANT.cuadros++;
    return true;
  } catch (e) {
    if (PANT.dev === d) { PANT.dev = null; PANT.firma = ''; toast(T('Se ha perdido la pantalla del Push'), 4000); }
    return false;
  } finally { PANT.enviando = false; }
}
/* Desde el fotograma de DAWning (y, con la página escondida, desde un reloj:
   el navegador para los fotogramas y la pantalla se apagaría). */
function pushPantallaPintar() {
  if (!PANT.dev || PANT.enviando || !pushActivo()) return;
  const ahora = performance.now();
  if (ahora - PANT.ultimo < PUSH_MIN_MS) return;
  const m = pushPantallaModelo();
  const firma = JSON.stringify(m) + '|' + PUSH_AJ.pantalla + '|' + pushColorPant() + '|' + MANDO_ACTUAL + '|' + FADER_ACTUAL + '|' + COLOR_ACTUAL;
  if (firma === PANT.firma && ahora - PANT.ultimo < PUSH_REFRESCO) return;
  PANT.firma = firma; PANT.ultimo = ahora;
  const g = pushPantallaLienzo();
  pushPantallaDibujar(g, m);
  pushPantallaCodificar(g.getImageData(0, 0, PUSH_PW, PUSH_PH), PUSH_AJ.pantalla);
  pushPantallaMandar(PANT.dev, PANT.ep);
}
setInterval(() => { if (document.hidden) pushPantallaPintar(); }, 400);

/* ---------- Setup: el brillo de las luces y de la pantalla ----------
   Los dos, de la máquina. Las luces, reescribiendo la paleta con el color
   escalado (y el brillo de los botones blancos); la pantalla, en la tabla del
   codificador. Las dos cosas sobre lo que ya se le manda: no dependen de
   órdenes del aparato que no se han comprobado. */
const pushLuces = () => Math.round(clamp(+PUSH_AJ.luces || 1, 0.1, 1) * 20) / 20;
function pushSetupGirar(i, n) {
  if (i === 0) {
    const antes = pushLuces();
    PUSH_AJ.luces = clamp((+PUSH_AJ.luces || 1) + n * 0.01, 0.1, 1);
    if (pushLuces() !== antes) pushPaleta();
  } else if (i === 7) PUSH_AJ.color = clamp((+PUSH_AJ.color || 1.6) + n * 0.01, 1, 2.5);
  else PUSH_AJ.pantalla = clamp((+PUSH_AJ.pantalla || 1) + n * 0.01, 0.2, 1);
  pushGuardar();
}

/* ---------- PUSH · el MPE de verdad del Push 3 (6-dic-2026) ----------
   Lord Labsubs: «Quiero que hagas el soporte de verdad de MPE en Push». La
   expresión por nota llegaba ya a los instrumentos desde el 31-oct-2026
   (EXPRESIÓN POR NOTA, `claude/mpe.md`), pero la inflexión de cada pad pasaba
   tal cual, como si el instrumento la leyera con ±48 semitonos: en EN TONO,
   deslizar el dedo al pad de al lado no llegaba a su nota, y con otro Rango MPE
   no llegaba a ninguna. Y los ajustes de la expresión del Push 3 eran los que
   le hubiera dejado Live. Ahora, como en Live (manual del Push 3, Setup ▸
   Expression; las órdenes, las de DrivenByMoss y los documentos de danielknng,
   como en `claude/push.md` §20):
     · LA INFLEXIÓN VA DE PAD EN PAD, como en un mástil: el Push 3 la manda con
       un pad de ancho por cada 8192/48 de inflexión (un semitono con ±48), y
       DAWning la convierte en la altura del pad al que llega el dedo —de grado
       en grado de la escala en EN TONO, de semitono en semitono en CROMÁTICO—,
       con lo de en medio en línea recta, y se la manda al instrumento con SU
       Rango MPE (`mpeRango`). Lo que pasa del rango se queda en su tope. Es la
       altura del pad que se tocó y la escala de ese momento.
     · EL FORMATO: DrivenByMoss lee el byte bajo de la inflexión de un pad con
       signo (el alto redondeado y el bajo de −64 a 63), no como la inflexión
       de siempre. No se ha visto en el aparato, así que se leen los dos y se
       queda el que da un deslizamiento seguido: con el otro, cada vez que el
       byte bajo cruza la mitad la cuenta salta 128. Cuatro votos de ventaja
       deciden, se recuerda en el equipo (`PUSH_AJ.inflFmt`) y se sigue votando.
       Mientras no se sabe, el de DrivenByMoss.
     · Un dedo que roza la fila de arriba o la de abajo hace saltar la
       inflexión: no se mueve más de un pad por mensaje (DrivenByMoss).
     · LA NOTA EMPIEZA CON LA SUYA: lo que el canal dijo antes de la nota es su
       arranque, también la inflexión de la nota anterior de ese canal. Ahora el
       Push manda la de la nota al empezar (cero si no dijo nada).
     · SETUP, en el Push 3, con los ajustes de la expresión de Live en los
       encoders 3 a 7 (`pushMpeGirar`, `pushMpeModelo`): EXPRESIÓN (MPE,
       POLIFÓNICA —sólo la presión de cada nota— o MONOFÓNICA —una presión para
       todas—), INFLEXIÓN (AUTO, SÍ, NO), AFINADO EN (DEDO o PAD), ZONA AFINADA
       (0–20 mm) y DESLIZAMIENTO (10–16 mm). De la máquina, en `PUSH_AJ`.
     · INFLEXIÓN AUTO, como en Live: tocando notas, la hay si el destino la
       entiende (un instrumento con `expr` sin dispositivos MIDI delante, o una
       salida MIDI en MPE); si no —un monofónico, una caja de ritmos—, deslizar
       el dedo al pad de al lado toca esa nota (glissando, lo hace el Push). En
       Session y en los secuenciadores sí la hay, y no se usa: un glissando
       lanzaría clips o pondría pasos al deslizar.
     · POLIFÓNICA y MONOFÓNICA: el Push manda las notas por el canal 1. DAWning
       le da a cada una un canal suyo (del 2 al 16) y la presión polifónica de
       un pad va a su nota; la de canal, a todas. Así llegan como presión por
       nota a los mismos instrumentos, y plegadas a los demás.
   Sólo el Push 3: el Push 2 no tiene MPE y sigue como estaba. Las notas de
   REPEAT van por su entrada ('pushR'), sin expresión por nota, como antes. */
const PUSH_PAD_INFL = 8192 / 48;          // la inflexión de un pad de ancho
/* ZONA AFINADA y DESLIZAMIENTO: lo que se ve y el byte que se le manda. */
const PUSH_ANCHOS = [[0, 0x00], [1, 0x04], [2, 0x08], [2.5, 0x0C], [3, 0x10], [4, 0x14], [5, 0x18], [6, 0x1C], [7, 0x20], [10, 0x30], [13, 0x40], [20, 0x60]];
const PUSH_ALTOS = [[10, 0x3B], [11, 0x34], [12, 0x2D], [13, 0x27], [14, 0x20], [15, 0x19], [16, 0x13]];
const PUSH_EXPR = ['mpe', 'poli', 'mono'], PUSH_EXPR_T = ['MPE', 'POLIFÓNICA', 'MONOFÓNICA'];
const PUSH_INFL = ['auto', 'si', 'no'];
(() => {
  const def = { expr: 'mpe', infl: 'auto', afin: 'dedo', ancho: 9, alto: 3, inflFmt: null };
  for (const k in def) if (PUSH_AJ[k] === undefined) PUSH_AJ[k] = def[k];
})();
/* `can`: por canal (1–15), el pad que suena por él, su inflexión y lo último
   que mandó; `poli`: el canal propio de cada pad en POLIFÓNICA y MONOFÓNICA;
   `libre`: cuándo se soltó cada canal; `hecho`: lo último que se le mandó. */
const PUSH_MPE = { can: new Map(), poli: new Map(), libre: new Array(16).fill(0), hecho: null,
  votos: PUSH_AJ.inflFmt === 'sgn' ? 4 : PUSH_AJ.inflFmt === 'std' ? -4 : 0 };
function pushMpeCan(ch) {
  let c = PUSH_MPE.can.get(ch);
  if (!c) { c = { pad: null, v: null, par: null }; PUSH_MPE.can.set(ch, c); }
  return c;
}
/* Si el destino de las notas entiende la inflexión por nota. */
function pushMpeEntiende(t) {
  const h = t && typeof E !== 'undefined' && E && E.nodes ? E.nodes.get(t.id) : null;
  if (!h || !h.inst || !h.inst.expr) return false;
  if (vivoCadena(t).length || (h.inst.noteOnRama && rackMidiRamas(t, null, true))) return false;
  return true;
}
/* Si el Push tiene que mandar la inflexión de cada pad. */
function pushMpeInflOn() {
  if (PUSH_AJ.infl === 'si') return true;
  if (PUSH_AJ.infl === 'no') return false;
  if (PUSH.pads !== 'tocar' || PUSH.pasos || PUSH.melo) return true;
  const t = pushPistaTocar(); if (!t) return true;
  return pushModoTocar(t) === 'esc' && pushMpeEntiende(t);
}
/* Lo que el Push 3 tiene que tener puesto, y mandarle lo que cambie (cada fotograma). */
function pushMpeQuiere() {
  const e = PUSH_EXPR.indexOf(PUSH_AJ.expr);
  return {
    modo: e === 1 ? 1 : e === 2 ? 0 : 2,
    pb: e <= 0 && pushMpeInflOn() ? 2 : 0,
    loc: PUSH_AJ.afin === 'pad' ? 0 : 1,
    ancho: (PUSH_ANCHOS[clamp(+PUSH_AJ.ancho | 0, 0, PUSH_ANCHOS.length - 1)] || PUSH_ANCHOS[9])[1],
    alto: (PUSH_ALTOS[clamp(+PUSH_AJ.alto | 0, 0, PUSH_ALTOS.length - 1)] || PUSH_ALTOS[3])[1]
  };
}
function pushMpeAlDia() {
  if (PUSH.modelo !== 3 || !PUSH.sysex || !pushActivo()) return;
  const q = pushMpeQuiere(), h = PUSH_MPE.hecho || (PUSH_MPE.hecho = {});
  if (h.modo !== q.modo) { pushSysex([0x1E, q.modo]); h.modo = q.modo; }
  if (h.pb !== q.pb) { pushSysex([0x26, 0x07, 0x08, q.pb, 0x00]); h.pb = q.pb; }
  if (h.loc !== q.loc) { pushSysex([0x26, 0x07, 0x0E, q.loc, 0x00]); h.loc = q.loc; }
  if (h.ancho !== q.ancho) { pushSysex([0x26, 0x07, 0x14, q.ancho, 0x00]); h.ancho = q.ancho; }
  if (h.alto !== q.alto) { pushSysex([0x26, 0x07, 0x24, q.alto, 0x00]); h.alto = q.alto; }
}
/* Al tomarlo, todo de nuevo; al soltarlo para Live, como viene de fábrica
   (MPE con inflexión): Live pone lo suyo al tomarlo. */
function pushMpeTomar() {
  PUSH_MPE.hecho = null; PUSH_MPE.can.clear(); PUSH_MPE.poli.clear();
  pushMpeAlDia();
}
function pushMpeSoltar() {
  if (PUSH.modelo !== 3) return;
  pushSysex([0x1E, 0x02]); pushSysex([0x26, 0x07, 0x08, 0x02, 0x00]);
  PUSH_MPE.hecho = null;
}
/* POLIFÓNICA y MONOFÓNICA: un canal propio para cada pad que llega por el 1.
   El que lleva más tiempo libre; con los quince ocupados, el 1 (sin expresión). */
function pushMpeCanal(nota, vel, ch) {
  if (PUSH.modelo !== 3 || ch !== 0 || PUSH_AJ.expr === 'mpe' || !PUSH_EXPR.includes(PUSH_AJ.expr)) return ch;
  const m = PUSH_MPE;
  if (vel) {
    if (m.poli.has(nota)) return m.poli.get(nota);
    const usados = new Set(m.poli.values());
    let c = 0, cu = Infinity;
    for (let k = 1; k < 16; k++) if (!usados.has(k) && m.libre[k] < cu) { cu = m.libre[k]; c = k; }
    if (!c) return ch;
    m.poli.set(nota, c);
    return c;
  }
  const c = m.poli.get(nota);
  if (c == null) return ch;
  m.poli.delete(nota); m.libre[c] = performance.now();
  return c;
}
/* La altura, en semitonos desde la del pad tocado, a `u` pads de él por su
   fila: en EN TONO de grado en grado (`pushNotaEscala`), en CROMÁTICO y en
   batería de semitono en semitono; entre dos pads, en línea recta. */
function pushInflSemis(pad, u) {
  if (pad.modo !== 'esc' || !pad.en) return u;
  const L = pad.esc.length, alt = k => 12 * Math.floor(k / L) + pad.esc[((k % L) + L) % L];
  const j = Math.floor(u), f = u - j, a0 = alt(pad.g), a = alt(pad.g + j) - a0, b = alt(pad.g + j + 1) - a0;
  return a + f * (b - a);
}
/* Mandar la inflexión de un canal al instrumento, en SU rango. `inicio`: al
   empezar la nota, también sin inflexión (cero), para que no arranque con la
   de la nota de antes. */
function pushInflMandar(ch, c, inicio) {
  const on = PUSH_AJ.expr === 'mpe' && pushMpeInflOn();
  if (!on && !inicio) return;
  let b = 0;
  if (on && c.pad && c.v != null) {
    const R = mpeRango(pushPistaTocar());
    b = R > 0 ? clamp(pushInflSemis(c.pad, c.v / PUSH_PAD_INFL) / R, -1, 1) : 0;
  }
  const w = clamp(8192 + Math.round(b * 8192), 0, 16383);
  midiAPista('push', [0xE0 | ch, w & 127, w >> 7]);
}
/* Los dos formatos posibles, y los votos (ver arriba). */
function pushInflFormato(c, std, sgn) {
  const p = c.par; c.par = [std, sgn];
  if (!p) return;
  const ds = Math.abs(std - p[0]), dg = Math.abs(sgn - p[1]);
  let d = 0;
  if (ds >= 96 && dg <= 32) d = 1; else if (dg >= 96 && ds <= 32) d = -1; else return;
  PUSH_MPE.votos = clamp(PUSH_MPE.votos + d, -8, 8);
  const f = PUSH_MPE.votos >= 4 ? 'sgn' : PUSH_MPE.votos <= -4 ? 'std' : null;
  if (f && f !== PUSH_AJ.inflFmt) { PUSH_AJ.inflFmt = f; pushGuardar(); }
}
/* La inflexión de un pad, por su canal. Antes de su nota se guarda (la nota la
   manda al empezar); con la nota sonando, a su altura. */
function pushInflexion(ch, lsb, msb) {
  const c = pushMpeCan(ch);
  const std = ((msb << 7) | lsb) - 8192, sgn = (msb - 64) * 128 + (lsb >= 64 ? lsb - 128 : lsb);
  pushInflFormato(c, std, sgn);
  let v = (PUSH_AJ.inflFmt || 'sgn') === 'std' ? std : sgn;
  if (c.pad && c.v != null) v = c.v + clamp(v - c.v, -PUSH_PAD_INFL, PUSH_PAD_INFL);
  c.v = v;
  if (c.pad) pushInflMandar(ch, c, false);
}
/* Una nota de un pad empieza por su canal: qué pad es, en qué disposición, y su inflexión de arranque. */
function pushMpeNota(ch, nota) {
  if (PUSH.modelo !== 3 || !ch) return;
  const t = pushPistaTocar(), { x, y } = pushXY(nota), c = pushMpeCan(ch);
  const esc = SCALES[P.key.scale] || SCALES['Cromática'];
  c.pad = { modo: pushModoTocar(t), en: !!PUSH.enTono, esc: esc.slice(), g: y * 3 + x };
  if (c.v == null) c.v = 0;
  pushInflMandar(ch, c, true);
}
function pushMpeFin(ch) {
  const c = PUSH_MPE.can.get(ch);
  if (c) { c.pad = null; c.v = null; c.par = null; }
}
/* SETUP, encoders 3 a 7 (en el Push 3). Las listas, un paso cada seis muescas. */
function pushMpeGirar(i, n) {
  if (PUSH.modelo !== 3 || i < 2 || i > 6) return;
  const p = pushMuescas(i, n, 6); if (!p) return;
  const paso = (lista, v) => lista[clamp(Math.max(0, lista.indexOf(v)) + p, 0, lista.length - 1)];
  if (i === 2) {
    const e = paso(PUSH_EXPR, PUSH_AJ.expr);
    if (e !== PUSH_AJ.expr) { pushSoltarNotas(); PUSH_MPE.poli.clear(); PUSH_MPE.can.clear(); PUSH_AJ.expr = e; }
  } else if (i === 3) PUSH_AJ.infl = paso(PUSH_INFL, PUSH_AJ.infl);
  else if (i === 4) PUSH_AJ.afin = paso(['dedo', 'pad'], PUSH_AJ.afin);
  else if (i === 5) PUSH_AJ.ancho = clamp((+PUSH_AJ.ancho | 0) + p, 0, PUSH_ANCHOS.length - 1);
  else PUSH_AJ.alto = clamp((+PUSH_AJ.alto | 0) + p, 0, PUSH_ALTOS.length - 1);
  pushGuardar();
  pushMpeAlDia();
}
/* Las cinco columnas de Setup. Sin MPE, las de la inflexión y el deslizamiento, tenues. */
function pushMpeModelo(m, N, col) {
  if (PUSH.modelo !== 3) return;
  const e = Math.max(0, PUSH_EXPR.indexOf(PUSH_AJ.expr)), ii = Math.max(0, PUSH_INFL.indexOf(PUSH_AJ.infl));
  const a = clamp(+PUSH_AJ.ancho | 0, 0, PUSH_ANCHOS.length - 1), h = clamp(+PUSH_AJ.alto | 0, 0, PUSH_ALTOS.length - 1);
  const cs = e === 0 ? N.ambar : N.tintaTenue, mm = x => pushCifra(x, x % 1 ? 1 : 0) + ' mm';
  m.cols[2] = col(T('EXPRESIÓN'), T(PUSH_EXPR_T[e]), e / 2, N.ambar, 2);
  m.cols[3] = col(T('INFLEXIÓN'), ii ? T(ii === 1 ? 'SÍ' : 'NO') : T('AUTO') + (e === 0 ? ' · ' + T(pushMpeInflOn() ? 'SÍ' : 'NO') : ''), ii / 2, cs, 3);
  m.cols[4] = col(T('AFINADO EN'), T(PUSH_AJ.afin === 'pad' ? 'PAD' : 'DEDO'), PUSH_AJ.afin === 'pad' ? 1 : 0, cs, 4);
  m.cols[5] = col(T('ZONA AFINADA'), mm(PUSH_ANCHOS[a][0]), a / (PUSH_ANCHOS.length - 1), cs, 5);
  m.cols[6] = col(T('DESLIZAMIENTO'), mm(PUSH_ALTOS[h][0]), h / (PUSH_ALTOS.length - 1), cs, 6);
}

})(); // ── fin de los nombres propios
