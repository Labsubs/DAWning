/* ============================================================================
   SUPERFICIE DE CONTROL · Console 1 Fader
   La Console 1 Fader ORIGINAL de Softube —diez faders con motor, SOLO, MUTE y
   SELECT por tira, PAGE ◀ ▶ y un mando PAN—, pedida por Lord Labsubs el
   30-oct-2026: volumen, mute, solo, panorama, la selección de pista y los
   bancos de diez. La original no tiene modo MCU (eso es de la Mk III): habla
   su propio protocolo con el Softube On-Screen Display, que no se publica. Se
   descifró de lo que manda, con la sonda de `_pruebas/sonda_console1_fader.html`
   (el detalle, en el doc `claude/console1-fader.md` del proyecto):
     · Todo es SysEx de fabricante 7D:
         F0 7D <tipo> 00 00 00 <n> 00 <n datos> <c0 c1 c2 c3 h> F7
       con un CRC-32 (el de zlib) desde F0 hasta el último dato, cuyos cuatro
       bytes van con sus siete bits bajos y un quinto septeto `h` con los bits
       altos, el del primero arriba (`c1fTrama`, `c1fCrc`).
     · Tipo 00, [id, 7F/00]: los botones y los toques. Tira i (0…9): SOLO
       7E − 6i, MUTE 7C − 6i, SELECT 7A − 6i, el toque del fader 14 − 2i;
       PAGE ▶ 40 y PAGE ◀ 42.
     · Tipo 18, [2i, bajos, 40·tocado | altos]: el fader i, de 0 a 1023. Con
       índice 14, el mando PAN: [14, sentido 00/7F, pasos].
     · Tipo 53, un latido por segundo; 24 y 59, sin explicar. Se ignoran.
   LO QUE SE LE MANDA: los MOTORES van por CC 100 + 2i del canal 1, 0…127
   (medido con la sonda: los mismos SysEx que manda no mueven nada). Cada
   fotograma, `c1fPintar` lleva cada fader al volumen de su pista, y sólo lo
   que ha cambiado. Mientras se toca —el toque, o un movimiento hace menos de
   `C1F_MANO_MS`— no se le manda nada; y lo que la superficie cuenta mientras
   el motor la mueve, sin tocarla, no es un gesto (`C1F_ECO_MS`). Las LUCES no
   se han encontrado: ni CC ni notas las encienden, así que no se tocan.
   Y el OSD tiene que estar CERRADO: abierto, le dice a la superficie qué banco
   enseña y los faders llegan numerados de otra manera.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { c1fPos, c1fDb, c1fApunta, c1fTrama, c1fLeer, c1fDetectar, c1fEsSuya, c1fBuscar, c1fUsar, c1fElegir, c1fCanales, c1fVcas, c1fBanco, c1fEnBanco, c1fSoltarTodos, c1fEntrada, c1fPintar, c1fMedSeg, c1fMedTrama, c1fMedidores, c1fLucesTrama, c1fPan, c1fPagina });
Object.defineProperties(globalThis, { C1F_N: { get: () => C1F_N, enumerable: true, configurable: true }, C1F_MOTOR_CC: { get: () => C1F_MOTOR_CC, enumerable: true, configurable: true }, C1F_MANO_MS: { get: () => C1F_MANO_MS, enumerable: true, configurable: true }, C1F_ECO_MS: { get: () => C1F_ECO_MS, enumerable: true, configurable: true }, C1F_ZONA: { get: () => C1F_ZONA, enumerable: true, configurable: true }, C1F_RUIDO: { get: () => C1F_RUIDO, enumerable: true, configurable: true }, C1F_PASO: { get: () => C1F_PASO, enumerable: true, configurable: true }, C1F_AJ: { get: () => C1F_AJ, set: v => { C1F_AJ = v; }, enumerable: true, configurable: true }, C1F: { get: () => C1F, enumerable: true, configurable: true }, c1fConectada: { get: () => c1fConectada, enumerable: true, configurable: true }, c1fRotulo: { get: () => c1fRotulo, enumerable: true, configurable: true }, c1fTodos: { get: () => c1fTodos, set: v => { c1fTodos = v; }, enumerable: true, configurable: true }, C1F_LUZ: { get: () => C1F_LUZ, enumerable: true, configurable: true }, c1fTira: { get: () => c1fTira, enumerable: true, configurable: true } });
const C1F_N = 10;
const C1F_PUERTO = /console ?1 fader/i;
const C1F_MOTOR_CC = 100;                       // el fader i, por CC 100 + 2i del canal 1
const C1F_MANO_MS = 400;                         // tras moverlo a mano, el motor espera esto
const C1F_ECO_MS = 600;                          // tras mover el motor, lo que cuente es eco
/* LO QUE NO ES LA MANO (medido con el registro, 30-oct-2026): hay tiras que
   mandan sin parar, sin tocarlas, valores que bailan unas milésimas alrededor
   de donde las dejó el motor, y con el bit «tocado» (0x40) puesto. Así que
   ese bit no se mira: fuera de un gesto, lo que caiga a menos de `C1F_ZONA`
   de donde se mandó el motor no cuenta; dentro, un paso de menos de
   `C1F_RUIDO` tampoco, y no alarga el gesto. */
const C1F_ZONA = 16 / 1023;
const C1F_RUIDO = 5 / 1023;
/* LA ESCALA IMPRESA de la superficie, [dB, posición 0…1]: no es la del fader de
   DAWning (de −60 a +6, con el 0 al 85 %). Medida por Lord Labsubs con la sonda
   el 30-oct-2026: −∞ abajo (CC 0), +10 arriba (CC 127); el 0, primero en el
   CC 70 («demasiado por debajo»); probado en la superficie, en el CC 88.
   Por debajo de 0, la curva de los medidores de DAWning (`meterNorm`) encogida
   para que el 0 caiga en su raya; por encima, en recta hasta +10. Si una raya no
   cuadra, se mide con la sonda y se corrige aquí. */
const C1F_ESCALA = [[-60, 0], [-50, 0.0329], [-40, 0.107], [-30, 0.2133], [-20, 0.3478],
  [-15, 0.4249], [-10, 0.5082], [-5, 0.5976], [0, 88 / 127], [10, 1]];
/* dB → posición, y al revés, en recta entre dos puntos de la tabla. */
function c1fPos(db) {
  const E = C1F_ESCALA;
  if (!(db > E[0][0])) return 0;
  for (let k = 1; k < E.length; k++) if (db <= E[k][0]) return E[k - 1][1] + (E[k][1] - E[k - 1][1]) * (db - E[k - 1][0]) / (E[k][0] - E[k - 1][0]);
  return 1;
}
function c1fDb(x) {
  const E = C1F_ESCALA;
  if (!(x > 0)) return -Infinity;
  for (let k = 1; k < E.length; k++) if (x <= E[k][1]) return E[k - 1][0] + (E[k][0] - E[k - 1][0]) * (x - E[k - 1][1]) / (E[k][1] - E[k - 1][1]);
  return E[E.length - 1][0];
}
const C1F_PASO = 1 / 100;                        // un paso del mando PAN, en recorrido del paneo
let C1F_AJ = { on: true, entrada: '', todos: false, vcas: false };
try { C1F_AJ = Object.assign(C1F_AJ, JSON.parse(localStorage.getItem('dawning.c1f') || '{}')); } catch (e) { globalThis.calla?.(e) }
function c1fGuardar() { try { localStorage.setItem('dawning.c1f', JSON.stringify(C1F_AJ)); } catch (e) { globalThis.calla?.(e) } }
const C1F = {
  entrada: null, salida: null, oir: null, b0: 0,
  toque: new Array(C1F_N).fill(false),
  mot: new Array(C1F_N).fill(-1),             // lo último que se le mandó al motor (0…127)
  motT: new Array(C1F_N).fill(-1e9),          // cuándo
  manoT: new Array(C1F_N).fill(-1e9),         // cuándo se movió a mano por última vez
  dest: new Array(C1F_N).fill(-1),            // adónde se mandó el motor (0…1), sin borrarlo
  ultV: new Array(C1F_N).fill(-1),            // lo último que se tomó de la mano (0…1)
  reg: [],                                    // el registro de diagnóstico (ver `c1fApunta`)
  nIn: 0, latido: 0, acc: null, modo: '',
  envio: -1,                                  // los faders: -1 el volumen; 0, 1, 2 el envío a ese retorno (Send 1-3)
  llamadaT: -1e9, lucesT: -1e9, lucesK: '',   // la llamada de cada segundo y la última trama de luces
  medT: -1e9, medK: ''                        // la última trama de medidores (ver `c1fMedidores`)                // cuánto ha llegado, el último latido y el acceso con SysEx
};
/* EL REGISTRO: lo que llega y lo que se manda, con lo que se decidió, para
   averiguar con el aparato delante por qué una tira no hace lo que debe.
   Sin entrada en el menú: se guarda desde la consola con `c1fGuardarReg()`.
   Los últimos 5000 sucesos; cuesta un objeto por mensaje. */
function c1fApunta(o) {
  o.ms = Math.round(performance.now());
  C1F.reg.push(o);
  if (C1F.reg.length > 5000) C1F.reg.splice(0, 1000);
}
function c1fGuardarReg() {
  const datos = { fecha: new Date().toISOString(), entrada: C1F.entrada && C1F.entrada.name, salida: C1F.salida && C1F.salida.name,
    b0: C1F.b0, pistas: (P.tracks || []).length, escala: C1F_ESCALA,
    puerto: C1F.entrada && { estado: C1F.entrada.state, conexion: C1F.entrada.connection },
    llegados: C1F.nIn, modo: C1F.modo, ultimoLatidoMs: Math.round(C1F.latido), ahoraMs: Math.round(performance.now()), reg: C1F.reg };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(datos)], { type: 'application/json' }));
  a.download = 'console1_registro_' + datos.fecha.slice(0, 19).replace(/[:T]/g, '-') + '.json';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- la trama ---------- */
const C1F_CRC_T = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; t[i] = c >>> 0; } return t; })();
function c1fCrc(b, n) { let c = 0xFFFFFFFF; for (let i = 0; i < n; i++) c = (c >>> 8) ^ C1F_CRC_T[(c ^ b[i]) & 0xFF]; return (c ^ 0xFFFFFFFF) >>> 0; }
function c1fTrama(tipo, datos) {
  const m = [0xF0, 0x7D, tipo & 0x7F, 0, 0, 0, datos.length & 0x7F, (datos.length >> 7) & 0x7F].concat(datos.map(x => x & 0x7F));
  const c = c1fCrc(m, m.length), by = [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255, c & 255];
  return m.concat(by.map(x => x & 0x7F), [by.reduce((h, x, i) => h | ((x >> 7) << (3 - i)), 0), 0xF7]);
}
/* Lo que llega, abierto: {tipo, datos} o null si no es suyo o el CRC no cuadra. */
function c1fLeer(d) {
  if (!d || d.length < 14 || d[0] !== 0xF0 || d[1] !== 0x7D || d[d.length - 1] !== 0xF7) return null;
  const n = d[6] | (d[7] << 7);              // la longitud, en dos septetos (las luces pasan de 127)
  if (d.length !== 14 + n) return null;
  const c = c1fCrc(d, 8 + n), h = d[12 + n];
  for (let i = 0; i < 4; i++) {
    const b = (c >>> (24 - 8 * i)) & 255;
    if (d[8 + n + i] !== (b & 0x7F) || ((h >> (3 - i)) & 1) !== (b >> 7)) return null;
  }
  return { tipo: d[2], datos: Array.from(d.slice(8, 8 + n)) };
}

/* ---------- el puerto ---------- */
function c1fDetectar(acc) {
  if (!acc) return null;
  const ins = [...acc.inputs.values()];
  const vivo = p => p.state !== 'disconnected';
  return (C1F_AJ.entrada ? ins.find(p => vivo(p) && p.name === C1F_AJ.entrada) : ins.find(p => vivo(p) && C1F_PUERTO.test(p.name))) || null;
}
function c1fEsSuya(i) {
  return !!(C1F.entrada && i && (i === C1F.entrada || i.id === C1F.entrada.id || i.name === C1F.entrada.name));
}
const c1fConectada = () => !!C1F.entrada;
function c1fSoltar(callado) {
  if (!C1F.entrada) return;
  try { C1F.entrada.removeEventListener('midimessage', C1F.oir); } catch (e) { globalThis.calla?.(e) }
  C1F.entrada = null; C1F.salida = null; C1F.oir = null;
  if (typeof renderAll === 'function') renderAll();
  if (!callado) toast(T('Console 1 Fader desconectada'));
}
let C1F_BUSCANDO = false;
async function c1fBuscar() {
  if (C1F_BUSCANDO) return;
  if (!C1F_AJ.on || typeof MIDI_ACC === 'undefined' || !MIDI_ACC) { if (c1fConectada()) c1fSoltar(); return; }
  const d = c1fDetectar(MIDI_ACC);
  if (!d) { if (c1fConectada()) c1fSoltar(); return; }
  /* Si se desenchufó y volvió, el puerto de antes puede seguir en la lista pero
     cerrado, y no oiría nada: solo vale si sigue conectado y abierto. */
  if (c1fConectada() && C1F.entrada.name === d.name && C1F.entrada.state === 'connected' && C1F.entrada.connection === 'open') return;
  /* Todo lo que manda es SysEx: sin ese permiso no llega nada. */
  let acc = null;
  C1F_BUSCANDO = true;
  try { acc = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { acc = null; }
  if (acc && acc !== C1F.acc) { C1F.acc = acc; try { acc.addEventListener('statechange', () => c1fBuscar()); } catch (e) { globalThis.calla?.(e) } }
  C1F_BUSCANDO = false;
  if (!acc) { toast(T('Console 1 Fader: sin el permiso de SysEx no se la puede oír'), 7000); return; }
  const i = c1fDetectar(acc) || d;
  c1fSoltar(true);
  C1F.entrada = i; C1F.oir = ev => c1fEntrada(ev.data);
  /* La salida, la del mismo nombre: por ella van los motores. */
  C1F.salida = [...acc.outputs.values()].find(p => p.name === i.name)
    || [...acc.outputs.values()].find(p => C1F_PUERTO.test(p.name)) || null;
  try { i.addEventListener('midimessage', C1F.oir); } catch (e) { globalThis.calla?.(e) }
  try { await i.open(); } catch (e) { globalThis.calla?.(e) }
  try { if (C1F.salida) await C1F.salida.open(); } catch (e) { globalThis.calla?.(e) }
  c1fApunta({ k: 'puerto', nombre: i.name, estado: i.state, conexion: i.connection });
  c1fSoltarTodos();
  toast(T('Console 1 Fader conectada: {x}').replace('{x}', i.name), 6000);
  renderAll();
}
function c1fUsar(on) { C1F_AJ.on = !!on; c1fGuardar(); if (on) c1fBuscar(); else c1fSoltar(); }
function c1fElegir(v) { C1F_AJ.entrada = v; c1fGuardar(); c1fSoltar(true); c1fBuscar(); }

/* ---------- qué hay en ella ---------- */
/* Los canales que recorre: las pistas y, con «Incluir retornos y máster»
   (MIDI ▸ Superficies de Control ▸ Console 1 Fader), detrás los retornos y el máster, como el
   Push. Los bancos siguen siendo de diez en diez. */
/* LOS VCA (11-nov-2026): con «Incluir retornos y máster», detrás de los
   retornos; con «Los VCA en el primer banco», delante de todo, que es lo que
   hace útil un VCA con diez faders: una mezcla entera sin pasar páginas. */
function c1fCanales() {
  const vs = P.vcas || [], pri = !!(C1F_AJ.vcas && vs.length);
  const base = (pri ? vs : []).concat(P.tracks || []);
  return C1F_AJ.todos ? base.concat(P.returns || [], pri ? [] : vs, [P.master]) : base;
}
function c1fVcas(on) { C1F_AJ.vcas = !!on; C1F.b0 = 0; c1fGuardar(); c1fBanco(); c1fSoltarTodos(); renderAll(); }
const c1fRotulo = () => T(C1F_AJ.todos || (C1F_AJ.vcas && (P.vcas || []).length) ? 'Canales' : 'Pistas');
function c1fTodos(on) { C1F_AJ.todos = !!on; c1fGuardar(); c1fBanco(); c1fSoltarTodos(); renderAll(); }
function c1fBanco() {
  const cs = c1fCanales();
  C1F.b0 = clamp(C1F.b0, 0, Math.max(0, Math.floor((cs.length - 1) / C1F_N) * C1F_N));
  return cs.slice(C1F.b0, C1F.b0 + C1F_N);
}
function c1fEnBanco(t) { return !!(c1fConectada() && !c1fPausada() && t && c1fBanco().includes(t)); }
/* Que todos los motores vuelvan a ir a su sitio: al conectar, al cambiar de banco. */
function c1fSoltarTodos() { C1F.mot.fill(-1); C1F.ultV.fill(-1); C1F.lucesK = ''; C1F.medK = ''; }

/* ---------- lo que llega ---------- */
/* SIN EL ON-SCREEN DISPLAY, la Fader habla CC por el canal 1, no SysEx:
   fader i → CC 100 + 2i (0…127, el mismo número que su motor); el toque del
   fader i → CC 10 − i (127 / 0). Lo que no se conoce se apunta en el registro. */
function c1fCC(n, v) {
  C1F.modo = 'cc';
  if (n >= 1 && n <= C1F_N) { c1fToque(C1F_N - n, v > 0); return; }
  if (n >= C1F_MOTOR_CC && n < C1F_MOTOR_CC + 2 * C1F_N && !((n - C1F_MOTOR_CC) & 1)) {
    const i = (n - C1F_MOTOR_CC) >> 1;
    c1fFader(i, v / 127, C1F.toque[i]);
    return;
  }
  c1fApunta({ k: 'cc', n, v });
}
function c1fToque(i, on) {
  C1F.toque[i] = on;
  if (!on) { mcuCerrarGesto(); C1F.manoT[i] = performance.now(); C1F.mot[i] = -1; }
}
function c1fEntrada(d) {
  C1F.nIn++;
  if (c1fPausada()) return;                  // EN PAUSA: la Fader es del plugin Console 1
  if (d && d.length >= 3 && d[0] === 0xB0) { c1fCC(d[1], d[2]); return; }
  if (d && d.length >= 3 && (d[0] & 0xE0) === 0x80) { c1fApunta({ k: 'nota', st: d[0], n: d[1], v: d[2] }); return; }
  const m = c1fLeer(d);
  if (m) C1F.modo = 'sysex';
  if (m && m.tipo === 0x53) C1F.latido = performance.now();
  if (!m) { if (d && d[0] === 0xF0 && d[1] === 0x7D) c1fApunta({ k: 'crc', d: Array.from(d) }); return; }
  /* El latido y los acuses de los medidores (11) y los motores (13), que llegan a
     docenas por segundo, no se apuntan. */
  if (m.tipo !== 0x53 && m.tipo !== 0x11 && m.tipo !== 0x13) c1fApunta({ k: 'in', tipo: m.tipo, d: m.datos });
  if (m.tipo === 0x18 && m.datos.length === 3) {
    const [ix, lo, hi] = m.datos;
    if (ix === 0x14) { c1fPan(lo ? -hi : hi); return; }
    const i = ix >> 1;
    if (ix & 1 || i >= C1F_N) { c1fApunta({ k: 'otro', ix }); return; }
    c1fFader(i, (lo | ((hi & 7) << 7)) / 1023, !!(hi & 0x40));
    return;
  }
  if (m.tipo === 0x00 && m.datos.length === 2) {
    const [id, v] = m.datos, on = v > 0;
    if (id >= 2 && id <= 0x14 && !(id & 1)) { c1fToque((0x14 - id) >> 1, on); return; }
    if (!on) return;
    if (id === 0x40 || id === 0x42) { c1fPagina(id === 0x40 ? 1 : -1); return; }
    if (C1F_SEND.includes(id)) { c1fEnvio(C1F_SEND.indexOf(id)); return; }
    if (id >= 0x44 && id <= 0x7E) {
      const k = 0x7E - id, i = Math.floor(k / 6), que = k % 6;
      const c = c1fBanco()[i];
      if (!c || i >= C1F_N) return;
      const mst = c === P.master, ret = (P.returns || []).indexOf(c);
      if (que === 0 && !mst) mapPonerBoton({ canal: mapRef(c), que: 'solo' }, 1);   // el máster no tiene solo ni mute
      else if (que === 2 && !mst) mapPonerBoton({ canal: mapRef(c), que: 'mute' }, 1);
      else if (que === 4) selectCanal(c);
    }
  }
}
/* EL FADER: lo que cuenta la superficie es la mano, salvo el eco del motor y
   el temblor de una tira quieta (ver `C1F_ZONA`). El bit «tocado» no decide. */
function c1fFader(i, v, tocado) {
  const c = c1fBanco()[i];
  const ahora = performance.now();
  if (!c) { c1fApunta({ k: 'f', i, v, toc: tocado, r: 'sin pista' }); return; }
  const enGesto = C1F.toque[i] || ahora - C1F.manoT[i] < C1F_MANO_MS;
  if (!enGesto) {
    if (ahora - C1F.motT[i] < C1F_ECO_MS) { c1fApunta({ k: 'f', i, v, toc: tocado, r: 'eco' }); return; }
    if (C1F.dest[i] >= 0 && Math.abs(v - C1F.dest[i]) < C1F_ZONA) { c1fApunta({ k: 'f', i, v, toc: tocado, r: 'quieto' }); return; }
  } else if (C1F.ultV[i] >= 0 && Math.abs(v - C1F.ultV[i]) < C1F_RUIDO) { c1fApunta({ k: 'f', i, v, toc: tocado, r: 'ruido' }); return; }
  c1fApunta({ k: 'f', i, v, toc: tocado, toque: C1F.toque[i], r: 'ok' });
  C1F.manoT[i] = ahora; C1F.mot[i] = -1; C1F.ultV[i] = v;   // al soltarlo, el motor lo vuelve a poner
  /* La posición, a dB por la escala impresa; lo que pase del recorrido de
     DAWning se queda en sus topes. */
  if (c1fEnvioActual() >= 0) {
    const l = autoLaneDe(c, 'send' + C1F.envio);
    if (!l) { c1fApunta({ k: 'f', i, v, r: 'sin envío' }); return; }   // un retorno, el máster o un VCA
    mcuPoner({ c, l }, 1 - l.aY(c1fEnvioDe(c1fDb(v))));
    return;
  }
  const l = autoLaneDe(c, 'vol');
  mcuPoner({ c, l }, 1 - l.aY(clamp(c1fDb(v), l.min, l.max)));
}
/* LOS MOTORES, cada fotograma desde `tick()`: cada fader al volumen de su
   pista —o abajo, si no hay pista—, sólo si ha cambiado y no se está tocando. */
function c1fPintar() {
  if (!C1F.salida) return;
  /* EN PAUSA mientras haya un Console 1 en el proyecto (ver «CONSOLE 1, EL
     PLUGIN, UNIDO AL MEZCLADOR»): la Fader es de Softube. Al volver, todo a
     su sitio. */
  if (c1fPausada()) { if (!C1F.pausa) { C1F.pausa = true; c1fEntregar(); if (typeof renderAll === 'function') renderAll(); } return; }
  if (C1F.pausa) { C1F.pausa = false; c1fSoltarTodos(); C1F.llamadaT = -1e9; C1F.lucesT = -1e9; if (typeof renderAll === 'function') renderAll(); }
  const b = c1fBanco(), ahora = performance.now();
  for (let i = 0; i < C1F_N; i++) {
    if (C1F.toque[i] || ahora - C1F.manoT[i] < C1F_MANO_MS) continue;
    const c = b[i];
    const v = c ? Math.round(c1fPos(c1fMotorDb(c)) * 127) : 0;
    if (v === C1F.mot[i]) continue;
    try { C1F.salida.send([0xB0, C1F_MOTOR_CC + 2 * i, v]); } catch (e) { c1fApunta({ k: 'error', i, e: String(e) }); }
    c1fApunta({ k: 'motor', i, cc: C1F_MOTOR_CC + 2 * i, v, pista: c ? c.name : null });
    C1F.mot[i] = v; C1F.motT[i] = ahora; C1F.dest[i] = v / 127;
  }
  c1fLuces(ahora);
  c1fMedidores(ahora);
}

/* LOS MEDIDORES de ocho segmentos de cada tira (29-nov-2026), espiando al OSD
   con Ableton sonando: una trama tipo 10 con 20 datos, dos por tira —cuántos
   segmentos encender, 0…8, y la intensidad (29, como las luces)—, unas catorce
   veces por segundo; la Fader contesta a cada una con un tipo 11. La escala no
   es de la Fader: es la del medidor del mezclador de DAWning (`meterNorm`, de
   −60 a +6 dB), para que enseñe lo mismo que la pantalla. Parado, a cero. */
const C1F_MED_N = 8, C1F_MED_MIN_MS = 60;
function c1fMedSeg(db) {
  if (db == null || !(db > MTR_BOT)) return 0;
  return clamp(Math.max(1, Math.round(meterNorm(db) * C1F_MED_N)), 0, C1F_MED_N);
}
function c1fMedTrama() {
  const vivo = !!(E && E.playing), b = c1fBanco(), d = [];
  for (let i = 0; i < C1F_N; i++) { const c = b[i]; d.push(vivo && c ? c1fMedSeg(c._dbAhora) : 0, C1F_LUZ); }
  return d;
}
function c1fMedidores(ahora) {
  if (!C1F.salida || ahora - C1F.medT < C1F_MED_MIN_MS) return;
  const d = c1fMedTrama(), k = d.join(',');
  if (k === C1F.medK) return;
  try { C1F.salida.send(c1fTrama(0x10, d)); } catch (e) { c1fApunta({ k: 'error', e: String(e) }); }
  C1F.medK = k; C1F.medT = ahora;
}

/* LAS LUCES, espiando con MIDI Monitor lo que le manda el On-Screen Display con
   Ableton detrás (30-oct-2026). Todas van en una sola trama, tipo 01 con 170
   datos. Cada tira ocupa 13 bytes: R G B del SELECT, ocho 1E sin explicar, MUTE
   y SOLO (29 encendida, 0 apagada). Las diez tiras van en cuatro bloques (bytes
   0, 48, 96 y 144), de cuatro en cuatro: la tira i, en el bloque i % 4, puesto
   ⌊i/4⌋. El SELECT lleva el color de la pista, tenue, y blanco la elegida. Con
   algún solo, los MUTE de las demás parpadean (4 ↔ 29, un cuarto de segundo).
   90 y 91: hay solo / hay mute. 132, 141 y 142, fijos en el OSD.
   La llamada (tipo 52, [7F]) una vez por segundo es la que hace el OSD: con
   ella la Fader habla SysEx y no CC (DAWning entiende los dos). */
const C1F_LUZ = 29, C1F_LUZ_MEDIA = 4, C1F_BLANCO = [29, 14, 11], C1F_TENUE = 0.11;
const C1F_LUZ_N = 170, C1F_PARPADEO_MS = 250, C1F_LUZ_MIN_MS = 40, C1F_LLAMADA_MS = 1000;
const c1fTira = i => [0, 48, 96, 144][i % 4] + 13 * Math.floor(i / 4);
function c1fColor(hex, elegida) {
  if (elegida) return C1F_BLANCO;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return [1, 1, 1];
  const n = parseInt(m[1], 16);
  const c = [[n >> 16 & 255, 29], [n >> 8 & 255, 14], [n & 255, 11]].map(([x, top]) => Math.round(x / 255 * top * C1F_TENUE));
  if (!c.some(x => x)) c[[n >> 16 & 255, n >> 8 & 255, n & 255].reduce((a, x, k, v) => x > v[a] ? k : a, 0)] = 1;
  return c;
}
function c1fLucesTrama(ahora) {
  const d = new Array(C1F_LUZ_N).fill(0);
  d[132] = C1F_LUZ; d[141] = C1F_LUZ; d[142] = 8;
  const b = c1fBanco(), cs = P.tracks || [], rs = P.returns || [], ch = curChannel();
  /* Dos solos, como en el motor (`applyMix`): el de pista calla a las otras
     pistas y el de retorno a los otros retornos. El máster no tiene. */
  /* Con los VCA: el solo y el mute de un canal cuentan los de sus VCA; la
     tira de un VCA, sólo los suyos, y no se calla con un solo. */
  const vs = P.vcas || [];
  const soloTrk = cs.some(t => soloEfectivo(t)), soloRet = rs.some(r => soloEfectivo(r)), haySolo = soloTrk || soloRet || vs.some(v => v.solo);
  const luz = Math.floor(ahora / C1F_PARPADEO_MS) & 1 ? C1F_LUZ : C1F_LUZ_MEDIA;
  for (let i = 0; i < C1F_N; i++) {
    const c = b[i], o = c1fTira(i);
    for (let k = 3; k < 11; k++) d[o + k] = 0x1E;
    if (!c) continue;
    const rgb = c1fColor(c.color, !!(ch && ch.t === c));
    d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2];
    const esV = vs.includes(c), sol = esV ? !!c.solo : soloEfectivo(c);
    const callado = !sol && !esV && (rs.includes(c) ? soloRet : c !== P.master && soloTrk);
    d[o + 11] = (esV ? c.mute : muteEfectivo(c)) ? C1F_LUZ : callado ? luz : 0;
    d[o + 12] = sol ? C1F_LUZ : 0;
  }
  d[90] = haySolo ? C1F_LUZ : 0;
  d[91] = cs.some(t => t.mute) || rs.some(r => r.mute) || vs.some(v => v.mute) ? C1F_LUZ : 0;
  return d;
}
function c1fLuces(ahora) {
  if (!C1F.salida) return;
  const manda = m => { try { C1F.salida.send(m); } catch (e) { c1fApunta({ k: 'error', e: String(e) }); } };
  if (ahora - C1F.llamadaT >= C1F_LLAMADA_MS) { manda(c1fTrama(0x52, [0x7F])); C1F.llamadaT = ahora; }
  if (ahora - C1F.lucesT < C1F_LUZ_MIN_MS) return;
  const d = c1fLucesTrama(ahora), k = d.join(',');
  if (k === C1F.lucesK && ahora - C1F.lucesT < C1F_LLAMADA_MS) return;
  manda(c1fTrama(0x01, d)); C1F.lucesK = k; C1F.lucesT = ahora;
}
/* EL MANDO PAN: el panorama del canal elegido —pista, retorno o máster—. */
function c1fPan(pasos) {
  if (!pasos) return;
  const ch = curChannel(); if (!ch || !ch.t) return;
  const o = { c: ch.t, l: autoLaneDe(ch.t, 'pan') };
  if (!o.l) return;
  /* En el VALOR del paneo y no en el recorrido del carril, que lo dibuja con
     la izquierda arriba. El sentido, el que vio Lord Labsubs con la superficie
     (30-oct-2026): 00 es girar a la IZQUIERDA. */
  const l = o.l, v = clamp(mcuValor(o.c, l.k) - pasos * C1F_PASO * (l.max - l.min), l.min, l.max);
  mcuPoner(o, 1 - l.aY(v));
}
/* LOS BOTONES SEND (22-nov-2026, pedido por Lord Labsubs: «cuando se pulsan,
   los faders de volumen se convierten en envíos a los canales de retorno»).
   Tipo 00, como los demás botones; medidos con el registro: Send 1 = 0x36,
   Send 2 = 0x34, Send 3 = 0x32. Pulsar uno pone los diez faders en el envío
   de su canal al retorno A, B o C; pulsar otra vez el que manda los devuelve
   al volumen. Un envío de DAWning va de 0 a 1, que suena −60 + 60·s dB (0 dB
   arriba; ver `applyMix`): el fader lo enseña con la MISMA escala impresa, así
   que la raya del 0 es el envío a tope y por encima no sube más. Un canal sin
   envíos (un retorno, el máster, un VCA) tiene el fader abajo y no hace nada.
   Las luces de los Send no se han medido y no se tocan. */
const C1F_SEND = [0x36, 0x34, 0x32];
function c1fEnvioActual() {
  if (C1F.envio >= (P.returns || []).length) C1F.envio = -1;   // se quitó el retorno
  return C1F.envio;
}
const c1fEnvioDe = db => db > -60 ? clamp((Math.min(db, 0) + 60) / 60, 0, 1) : 0;
function c1fMotorDb(c) {
  if (c1fEnvioActual() < 0) return mcuValor(c, 'vol');
  const k = 'send' + C1F.envio;
  if (!autoLaneDe(c, k)) return -Infinity;
  const s = mcuValor(c, k);
  return s > 0.001 ? -60 + 60 * s : -Infinity;
}
function c1fEnvio(j) {
  const rs = P.returns || [], L = String.fromCharCode(65 + j);
  if (j >= rs.length) { toast('Console 1 Fader · ' + T('No hay retorno') + ' ' + L, 1500); return; }
  C1F.envio = C1F.envio === j ? -1 : j;
  c1fSoltarTodos();
  toast('Console 1 Fader · ' + (C1F.envio < 0 ? T('Volumen') : T('Envío ') + L + ' · ' + rs[j].name), 1500);
}
function c1fPagina(sig) {
  const n = c1fCanales().length;
  const b = clamp(C1F.b0 + sig * C1F_N, 0, Math.max(0, Math.floor((n - 1) / C1F_N) * C1F_N));
  if (b === C1F.b0) return;
  C1F.b0 = b; c1fSoltarTodos();
  toast('Console 1 Fader · ' + c1fRotulo() + ' ' + (b + 1) + '-' + Math.min(n, b + C1F_N), 1500);
  renderAll();
}
if (!EN['No hay retorno']) EN['No hay retorno'] = 'No return';
if (!CATALA['No hay retorno']) CATALA['No hay retorno'] = 'No hi ha retorn';

})(); // ── fin de los nombres propios
