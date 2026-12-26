/* ============================================================================
   EL ON-SCREEN DISPLAY DE SOFTUBE, CON LAS PISTAS DE DAWNING (4-dic-2026)
   Lord Labsubs, con el plugin Console 1: «no veo que se muestren los nombres y
   colores de las pistas de DAWning en el OSD. Tampoco veo que funcione lo de
   reordenar las pistas». Decirle a cada plugin su canal (EL CANAL DE CADA
   PLUGIN) no basta: el On-Screen Display no lo toma del plugin en un DAW que
   no conoce —«This DAW or plug-in format does not support advanced DAW
   features, such as automatic track name or number», dice—. Lo toma del DAW
   mismo, por su DIRECT DAW CONTROL: el guion que Softube instala para Live
   (Remote Scripts/Softube_Direct_DAW_Control) y los de Cubase y Bitwig hablan
   con el OSD por su puerto virtual «Softube OSD DAW». Leído ese guion y
   probado con una sonda (`_mac/util/ddc.swift`, colas 277–279): el OSD acepta
   a DAWning como un DAW más. El protocolo, versión 1.3:
     · Todo es JSON dentro de SysEx, F0 7D "stc1" {…} F7, en ASCII (lo que no
       lo es, como \uXXXX). Menos los MEDIDORES: CC de 14 bits, el izquierdo
       por el canal 1 y el derecho por el 2, el MSB en el CC 2i y el LSB en el
       2i+1, siendo i el sitio de la pista en `activeTracks`; en magnitud
       lineal, de 0 a 1.
     · EL SALUDO: {handshake: {dawName, protocolVersion}}. El OSD contesta
       {handshake: {ack: true}} y entonces van TODAS las pistas, de diez en
       diez ({trackBatch: […]}). Luego, sólo lo que cambia, una propiedad por
       mensaje como el guion de Live: {trackId, <propiedad>: valor}. Una pista
       que se va: {trackId, isActive: false}.
     · CADA PISTA: trackId —el id del canal; el máster, «mst»: los mismos que
       le dice DAWning al plugin—, name, color (r | g<<8 | b<<16), track —su
       número: pistas, retornos y el máster, desde 1; es lo que ordena las
       tiras—, selected, volume en dB (−∞ es «-Infinity») con maxVolumeValue
       (+6, el tope del fader de DAWning), pan (0…1), mute, solo, y seis
       envíos send1…6 en dB (como mucho 0) con send1On…6On.
     · LO QUE MANDA EL OSD: {cmd: RESET} (se le vuelve a saludar), ENABLE,
       DISABLE, {activeTracks: [ids]} (el orden de los medidores) y, para una
       pista, selected, volume (con touchState TOUCHED/RELEASED), pan, mute,
       solo, sendN y plugin (que se cargue ese plugin de Softube en ella).
   CUÁNDO: mientras haya un Console 1 en el proyecto (`c1fPausada`), que es
   cuando manda Softube; sin él, DAWning le dice RESET y vuelve a llevar la
   Fader él mismo. Con esto la Fader lleva TODAS las pistas de DAWning, tengan
   Console 1 o no. Lo que llega del OSD entra por la puerta de una superficie
   de control (`mapPonerParam`, `mapPonerBoton`): se ve, se deshace, arrastra
   su grupo de mezcla y se graba con la automatización armada. Lo que se le
   manda es lo que ha cambiado desde lo último que se le dijo (`DDC.cache`),
   y lo que pide se le devuelve hecho (ver `ddcPista`).
   Se apaga en MIDI ▸ Superficies de Control ▸ Softube On-Screen Display.
   CON DUSKING ABIERTO le habla una de las dos ventanas, la que tiene el foco:
   ver DE QUIÉN ES EL OSD, abajo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ddcApunta, c1fPorOsd, ddcEsSuyo, ddcUsar, ddcCanales, ddcMedidores, ddcBuscar, ddcPintar, ddcEstadoTexto });
Object.defineProperties(globalThis, { DDC_AJ: { get: () => DDC_AJ, set: v => { DDC_AJ = v; }, enumerable: true, configurable: true }, DDC: { get: () => DDC, enumerable: true, configurable: true }, ddcActivo: { get: () => ddcActivo, enumerable: true, configurable: true }, ddcId: { get: () => ddcId, enumerable: true, configurable: true } });
const DDC_PUERTO = /softube osd daw/i;
const DDC_DAW = 'DAWning', DDC_VERSION = [1, 3];
const DDC_ENVIOS = 6, DDC_LOTE = 10, DDC_MEDIDORES = 64;
const DDC_PINTAR_MS = 50;              // lo que ha cambiado, a lo sumo veinte veces por segundo
const DDC_MED_MS = 70;                 // los medidores, unas catorce (como la Fader)
const DDC_TORMENTA_MS = 1500;          // tras el último RESET de una tormenta, el nuestro
const DDC_SALUDO_MS = 3000;            // sin respuesta, se le vuelve a saludar
const DDC_BUSCAR_MS = 2000;            // sin puerto, se vuelve a mirar
let DDC_AJ = { on: true };
try { DDC_AJ = Object.assign(DDC_AJ, JSON.parse(localStorage.getItem('dawning.ddc') || '{}')); } catch (e) { globalThis.calla?.(e) }
function ddcGuardar() { try { localStorage.setItem('dawning.ddc', JSON.stringify(DDC_AJ)); } catch (e) { globalThis.calla?.(e) } }
const DDC = {
  acc: null, entrada: null, salida: null, oir: null, buscando: false, buscarT: -1e9, sinPermiso: false,
  activo: false, saludoT: -1e9, negado: false, avisado: false,
  cache: new Map(),                    // trackId → lo que el OSD sabe de esa pista
  activos: [],                         // `activeTracks`: el sitio de cada medidor
  med: new Map(), medT: -1e9, pintT: -1e9,
  reg: [],                             // el registro (ver `c1fApunta`); en la consola, `DDC.reg`
  fuera: () => turnoFuera(),           // lo lleva la otra ventana (ver DE QUIÉN ES EL OSD)
  nombre: (c, n) => ddcNombre(c, n)    // cómo se llama allí un canal
};
function ddcApunta(o) { o.ms = Math.round(performance.now()); DDC.reg.push(o); if (DDC.reg.length > 2000) DDC.reg.splice(0, 500); }
/* EL DISEÑO HÍBRIDO (8-dic-2026). Lord Labsubs eligió «Híbrido, como en
   Live»: los faders de la Console 1 Fader son siempre los del mezclador, y
   donde haya un Console 1 sus mandos son los del plugin. Así que al OSD se le
   habla con o sin Console 1 en el proyecto (antes, sólo con uno), y mientras
   está enganchado el soporte propio de la Fader se aparta (`c1fPausada`). */
/* Y EL AJUSTE MANDA (8-dic-2026, Lord Labsubs: «¿No debería de mandar el
   ajuste en superficies de control sobre si queremos usar Console 1 Fader
   como superficie de control o no?»). Con «Usar la Console 1 Fader», el OSD
   recibe el mezclador —con «Incluir retornos y máster» como en el soporte
   propio—; sin él, sólo los canales que llevan un Console 1, que es lo que
   el OSD haría por su cuenta con los plugins, más su nombre, su color y su
   número. Sin Console 1 y con la Fader apagada, no se le habla.
   Una pista MIDI sin audio no va (23-dic-2026): no hay nada que mezclar. */
const ddcQuiere = () => turnoQuiere() && !turnoFuera();
function ddcVa(c) {
  if (c1pPrimero(c)) return true;
  if (!C1F_AJ.on || pistaSinAudio(c)) return false;
  return !!C1F_AJ.todos || !(c === P.master || (P.returns || []).includes(c));
}
/* DE QUIÉN ES EL OSD (25-dic-2026). Labsubs, con Console 1 puesto en DUSKing:
   «Manda DAWning. ¿Habría alguna manera de que cuando tenga el foco en
   DUSKing, si hay instancias de Console 1 insertadas, se reflejaran en el OSD
   y cuando tengo el foco en DAWning, se cambie a lo que tiene DAWning
   cargado?». DUSKing no le hablaba, y al OSD sólo le puede hablar un DAW a la
   vez, así que las dos ventanas se turnan:
     · Es de la que tuvo el foco la última, si tiene algo que enseñarle
       (`turnoQuiere`): DUSKing, con un Console 1 en el disco; DAWning, como
       siempre. Con el foco en otro programa, en el OSD o en la ventana de un
       plugin, no cambia. El mezclador y el Lanzador en ventana propia cuentan
       como DAWning.
     · Cada una le dice a la otra cuándo tuvo el foco y si lo quiere (recado
       `osd`), y las dos llegan a lo mismo sin preguntarse.
     · EL RELEVO: la que lo pierde le dice RESET y deja de oírlo; la otra le
       saluda medio segundo después, como al cambiar la forma.
     · Los Console 1 siguen conectados al OSD por su cuenta, estén en la
       ventana que estén. Para que no caigan en las pistas de la otra, los de la
       que no lo tiene pasan a unos números lejos de los suyos (`plCanalInfo`),
       y los ids de DUSKing llevan «dk» delante (el máster era «mst» en las dos).
     · Mientras lo tiene DUSKing, DAWning tampoco toca la Console 1 Fader
       (`c1fPausada`). */
const TURNO_FOCO_MS = 200, TURNO_RELEVO_MS = 500, TURNO_MIRA_MS = 250;
const TURNO = { foco: 0, desde: 0, tengo: false, quiere: false, otra: null, fuera: false, espera: -1e9, pide: false };
/* En DUSKing, además, con el OSD abierto: sin él la Fader sigue siendo de DAWning. */
const turnoQuiere = () => !TALLER && !!DDC_AJ.on && (DUSK ? c1pEnProyecto() && turnoPuerto() : !!C1F_AJ.on || c1pEnProyecto());
const ddcVisto = a => !!a && [...a.inputs.values()].some(p => p.state !== 'disconnected' && DDC_PUERTO.test(p.name));
function turnoPuerto() {
  if (DDC.acc) return ddcVisto(DDC.acc);
  if (TURNO.pide || DDC.sinPermiso || !navigator.requestMIDIAccess) return false;
  TURNO.pide = true;
  navigator.requestMIDIAccess({ sysex: true }).then(a => { ddcAcceso(a); turnoMirar(); }, () => { DDC.sinPermiso = true; });
  return false;
}
function turnoFuera() {
  const o = TURNO.otra;
  return !!(o && o.quiere && (!TURNO.quiere || o.foco > TURNO.foco || (o.foco === TURNO.foco && DUSK)));
}
const turnoFoco = () => document.hasFocus() || [MIX_WIN, LZ_WIN].some(w => { try { return !!w && !w.closed && w.document.hasFocus(); } catch (e) { return false; } });
const turnoDice = pide => DK.decir({ t: 'osd', foco: TURNO.foco, quiere: TURNO.quiere, pide: !!pide });
function turnoOye(m) {
  TURNO.otra = { foco: +m.foco || 0, quiere: !!m.quiere };
  if (m.pide) turnoDice();
  turnoAplica();
}
function turnoMirar() {
  const ahora = performance.now(), foco = turnoFoco();
  let dice = false;
  if (!foco) { TURNO.desde = 0; TURNO.tengo = false; }
  else if (!TURNO.desde) TURNO.desde = ahora;
  if (foco && !TURNO.tengo && ahora - TURNO.desde >= TURNO_FOCO_MS) { TURNO.tengo = true; TURNO.foco = Date.now(); dice = true; }
  const q = turnoQuiere();
  if (q !== TURNO.quiere) { TURNO.quiere = q; dice = true; if (!q && DDC.entrada) ddcSoltar(); }
  if (dice) turnoDice();
  turnoAplica();
}
function turnoAplica() {
  const f = turnoFuera(); if (f === TURNO.fuera) return;
  TURNO.fuera = f; C1P_PAUSA.t = -1e9;
  ddcApunta({ k: f ? 'turno de la otra ventana' : 'turno de esta ventana' });
  if (f) { if (DDC.entrada) ddcSoltar(true); } else { TURNO.espera = performance.now() + TURNO_RELEVO_MS; DDC.buscarT = -1e9; }
  try { plCanalesMirar(); } catch (e) { globalThis.calla?.(e); }
  despertarPintado(true);
}
setTimeout(() => {
  if (TALLER || !plHay()) return;                        // sin plugins no hay Console 1 que enseñar en DUSKing
  DK.recados.osd = turnoOye;
  turnoMirar(); turnoDice(true);
  setInterval(() => { try { turnoMirar(); } catch (e) { globalThis.calla?.(e); } }, TURNO_MIRA_MS);
  addEventListener('focus', () => setTimeout(turnoMirar, TURNO_FOCO_MS + 10));
  addEventListener('pagehide', () => { TURNO.quiere = false; TURNO.foco = 0; turnoDice(); });
  /* El ajuste es el mismo en las dos ventanas. */
  addEventListener('storage', e => {
    try {
      if (e.key === 'dawning.ddc') Object.assign(DDC_AJ, JSON.parse(e.newValue || '{}'));
      else if (DUSK && e.key === 'dawning.c1f') Object.assign(C1F_AJ, JSON.parse(e.newValue || '{}'));
    } catch (x) { globalThis.calla?.(x); }
  });
}, 0);
const ddcActivo = () => !!(DDC.salida && DDC.activo);
function c1fPorOsd() { return !!(DDC.entrada && !DDC.negado); }
function ddcEsSuyo(i) { return !!(DDC.entrada && i && (i === DDC.entrada || i.id === DDC.entrada.id || i.name === DDC.entrada.name)); }
function ddcUsar(on) { DDC_AJ.on = !!on; ddcGuardar(); if (on) ddcBuscar(); else ddcSoltar(); }

/* ---------- cada pista, como la ve el OSD ---------- */
const ddcId = c => (DUSK ? 'dk' : '') + (c === P.master ? 'mst' : String(c.id));
function ddcNombre(c, n) {
  if (c === P.master) return T('Máster');
  if (c.escucha) return T('Escucha');
  const s = String(c.name || '').trim();
  if (s) return s;
  const r = (P.returns || []).indexOf(c);
  return r >= 0 ? T('Retorno') + ' ' + String.fromCharCode(65 + r) : T('Pista') + ' ' + n;
}
function ddcColor(c) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c.color || ''));
  const x = m ? parseInt(m[1], 16) : 0x808080;
  return ((x >> 16) & 255) | (((x >> 8) & 255) << 8) | ((x & 255) << 16);
}
const ddcDb = db => db > MTR_BOT + 1e-6 ? Math.round(db * 100) / 100 : '-Infinity';
const ddcEnvioDb = s => s > 0.001 ? Math.round((-60 + 60 * s) * 100) / 100 : '-Infinity';
const ddcNum = x => x === '-Infinity' ? -Infinity : x === 'Infinity' ? Infinity : +x;
function ddcPropiedades(c, n, elegido) {
  const o = {
    name: ddcNombre(c, n), color: ddcColor(c), track: n, selected: elegido === c,
    maxVolumeValue: MTR_TOP, volume: ddcDb(+mcuValor(c, 'vol')),
    pan: Math.round(clamp(((+mcuValor(c, 'pan') || 0) + 1) / 2, 0, 1) * 1000) / 1000
  };
  if (c !== P.master && !c.escucha) {  // el máster no tiene mute, solo ni envíos (como en Live); la Escucha de DUSKing, tampoco
    o.mute = !!c.mute; o.solo = !!c.solo; o.maxSendValue = 0;
    const nr = DUSK ? 0 : (P.returns || []).length;
    for (let j = 0; j < DDC_ENVIOS; j++) {
      const hay = j < nr && !!autoLaneDe(c, 'send' + j);
      o['send' + (j + 1) + 'On'] = hay;
      o['send' + (j + 1)] = hay ? ddcEnvioDb(+mcuValor(c, 'send' + j) || 0) : '-Infinity';
    }
  }
  return o;
}
/* LOS CANALES, en el orden del mezclador: las pistas, los retornos, los VCA
   y el máster; su número es su sitio. LOS VCA (6-dic-2026, Lord Labsubs: «no
   veo que se haya integrado soporte para las pistas VCA»): van como un canal
   más, con su volumen, su mute y su solo —sin paneo ni envíos, que no
   tienen—, y con «Los VCA en el primer banco» de la Console 1 Fader, delante
   de todo, como cuando la lleva DAWning. Es también el número que se le dice
   a cada plugin (`plCanalInfo`). */
function ddcCanales() {
  if (typeof P === 'undefined' || !P) return [];
  if (DUSK) return (P.tracks || []).concat(P.master || [], P.returns || []);      // los temas, el máster y la Escucha
  const vs = P.vcas || [], pri = !!(C1F_AJ.vcas && vs.length);
  return (pri ? vs : []).concat(P.tracks || [], P.returns || [], pri ? [] : vs, P.master ? [P.master] : []).filter(Boolean);
}
function ddcLista() {
  const el = (curChannel() || {}).t;
  /* el número es su sitio en el mezclador aunque no vayan todos (`ddcVa`) */
  return ddcCanales().map((c, i) => ({ c, id: ddcId(c), p: ddcPropiedades(c, i + 1, el) })).filter(x => ddcVa(x.c));
}

/* ---------- lo que se le manda ---------- */
function ddcJson(o) {
  if (!DDC.salida) return;
  const s = 'stc1' + JSON.stringify(o).replace(/[\u0080-￿]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
  const m = new Array(s.length + 3);
  m[0] = 0xF0; m[1] = 0x7D;
  for (let i = 0; i < s.length; i++) m[i + 2] = s.charCodeAt(i) & 0x7F;
  m[s.length + 2] = 0xF7;
  try { DDC.salida.send(m); } catch (e) { ddcApunta({ k: 'error', e: String(e) }); }
}
function ddcSaludar() {
  DDC.activo = false; DDC.saludoT = performance.now();
  ddcJson({ handshake: { dawName: DDC_DAW, protocolVersion: DDC_VERSION } });
  ddcApunta({ k: 'saludo' });
}
/* Todo, tras el saludo: lo que sepa el OSD de antes ya no cuenta. */
function ddcTodo() {
  DDC.cache.clear(); DDC.med.clear(); DDC.forma = ddcForma(); DDC.reSaludo = 0;
  const lote = ddcLista().map(({ id, p }) => {
    DDC.cache.set(id, Object.assign({}, p));
    return Object.assign({ trackId: id }, p, { meter: [0, 0], isActive: true });
  });
  for (let i = 0; i < lote.length; i += DDC_LOTE) ddcJson({ trackBatch: lote.slice(i, i + DDC_LOTE) });
  ddcApunta({ k: 'todo', n: lote.length });
}
/* Lo que ha cambiado desde lo último que se le dijo: pistas nuevas enteras,
   las que se van con isActive false, y de las demás una propiedad por mensaje. */
/* LA FORMA (6-dic-2026). Lord Labsubs: «si inserto una pista midi y le
   inserto console 1, el fader de esa pista no responde». Medido en su Mac con
   el registro: el fader de «MIDI 7» le llegaba a DAWning como el de la pista
   6, y el OSD tenía diez tiras en `activeTracks` para once canales. Al
   recargar —otro saludo y todo de nuevo— iba bien. El OSD no rehace bien su
   lista con lo que se le cuenta poco a poco, así que cuando cambia la forma
   —qué canales hay, en qué orden, y cuáles llevan un Console 1— se le vuelve
   a saludar (800 ms después del último cambio) y se le da todo otra vez. */
const DDC_FORMA_MS = 800;
const ddcC1Listo = c => { const d = c1pPrimero(c); return !!d && (PL_VIVO.get(d.id) || {}).estado === 'listo'; };
function ddcForma() {
  /* Un Console 1 cuenta cuando está CARGADO: el OSD lo da de alta al cargar,
     y cinco insertados a la vez tardan unos 3,5 s. Con el saludo nuevo antes
     de eso, el OSD se quedaba sin casar sus tiras (8-dic-2026: «he insertado
     5 pistas de audio más, les he insertado Console 1 y se ha vuelto a caer»). */
  return ddcCanales().filter(ddcVa).map(c => ddcId(c) + (ddcC1Listo(c) ? '*' : '')).join(',');
}
function ddcAlDia() {
  const f = ddcForma();
  if (DDC.forma != null && f !== DDC.forma) { DDC.reSaludo = performance.now() + DDC_FORMA_MS; ddcApunta({ k: 'forma' }); }
  DDC.forma = f;
  const vistos = new Set();
  for (const { id, p } of ddcLista()) {
    vistos.add(id);
    const v = DDC.cache.get(id);
    if (!v) { DDC.cache.set(id, Object.assign({}, p)); ddcJson(Object.assign({ trackId: id }, p, { meter: [0, 0], isActive: true })); continue; }
    for (const k in p) if (v[k] !== p[k]) { v[k] = p[k]; ddcJson({ trackId: id, [k]: p[k] }); }
  }
  for (const id of [...DDC.cache.keys()]) if (!vistos.has(id)) { DDC.cache.delete(id); ddcJson({ trackId: id, isActive: false }); }
}
/* LOS MEDIDORES: los de `activeTracks`, en su orden, sólo si han cambiado.
   Parado, a cero (como la Fader de DAWning). */
function ddcMedidores(ahora) {
  if (ahora - DDC.medT < DDC_MED_MS || !DDC.activos.length) return;
  DDC.medT = ahora;
  const vivo = !!(E && E.playing), por = new Map(ddcCanales().map(c => [ddcId(c), c]));
  const mag = db => vivo && db != null && db > -120 ? Math.min(1, Math.pow(10, db / 20)) : 0;
  const manda = (st, i, v) => { try { DDC.salida.send([st, 2 * i, (v >> 7) & 127]); DDC.salida.send([st, 2 * i + 1, v & 127]); } catch (e) { globalThis.calla?.(e) } };
  for (let i = 0; i < Math.min(DDC.activos.length, DDC_MEDIDORES); i++) {
    const c = por.get(DDC.activos[i]);
    const L = Math.round(mag(c && c._dbL) * 16383), R = Math.round(mag(c && c._dbR) * 16383);
    const k = DDC.activos[i] + '|' + L + '|' + R;
    if (DDC.med.get(i) === k) continue;
    DDC.med.set(i, k);
    manda(0xB0, i, L); manda(0xB1, i, R);
  }
}

/* ---------- lo que llega ---------- */
function ddcEntrada(d) {
  if (!d || d.length < 9 || d[0] !== 0xF0 || d[1] !== 0x7D || d[d.length - 1] !== 0xF7) return;
  let s = '';
  for (let i = 2; i < d.length - 1; i++) s += String.fromCharCode(d[i]);
  if (s.slice(0, 4) !== 'stc1') return;
  let m = null;
  try { m = JSON.parse(s.slice(4)); } catch (e) { ddcApunta({ k: 'malo', s: s.slice(0, 200) }); return; }
  if (!m || typeof m !== 'object') return;
  ddcApunta({ k: 'in', m });
  try { ddcMensaje(m); } catch (e) { ddcApunta({ k: 'error', e: String(e) }); }
}
function ddcMensaje(m) {
  const cmd = typeof m.cmd === 'string' ? m.cmd : '';
  /* RESET: otro saludo, como el guion de Live. Si llegan muchos seguidos (un
     ir y venir con el OSD), se espera al saludo de cada tres segundos. */
  if (cmd.includes('RESET')) {
    const ahora = performance.now();
    DDC.resets = (DDC.resets || []).filter(x => ahora - x < 5000).concat(ahora);
    /* Pasados cuatro, se espera a que pare (cada RESET más la alarga) y se
       acaba como al cambiar la forma: RESET nuestro y el saludo. Con un
       saludo suelto el OSD se quedaba con las tiras a medias. */
    if (DDC.resets.length <= 4) ddcSaludar(); else { DDC.activo = false; DDC.reSaludo = ahora + DDC_TORMENTA_MS; ddcApunta({ k: 'resets' }); }
    return;
  }
  if (cmd.includes('DISABLE')) { DDC.activo = false; return; }
  if (cmd.includes('ENABLE')) { DDC.activo = true; return; }
  if (m.handshake && typeof m.handshake === 'object' && 'ack' in m.handshake) {
    if (m.handshake.ack) {
      DDC.activo = true; DDC.negado = false;
      ddcTodo();
      if (!DDC.avisado) { DDC.avisado = true; toast(T(DUSK ? 'Softube On-Screen Display: con los temas de DUSKing' : 'Softube On-Screen Display: con las pistas de DAWning'), 4000); }
    } else {
      DDC.activo = false;
      if (!DDC.negado) { DDC.negado = true; toast(T('El On-Screen Display de Softube no ha aceptado a DAWning'), 6000); }
    }
    return;
  }
  if (Array.isArray(m.activeTracks)) { DDC.activos = m.activeTracks.map(String); DDC.med.clear(); }
  if (m.trackId != null) ddcPista(String(m.trackId), m);
}
/* Lo que el OSD le hace a una pista: por la puerta de una superficie. Y SE
   LE DEVUELVE lo que queda, siempre, como los guiones de Softube para Live y
   Cubase, cuyos oyentes ven el cambio y se lo mandan: el OSD no se apunta lo
   que pide, espera a que el DAW se lo diga. La primera versión (`05b61ea`)
   no se lo devolvía para no hacer eco, y su MUTE y su SOLO se quedaban como
   estaban: la pulsación siguiente pedía lo mismo otra vez y no pasaba nada
   (Lord Labsubs, 4-dic-2026: «hace cosas raras»). Si lo que pide ya estaba,
   también se le repite: así se pone al día si se había quedado atrás. */
function ddcPista(id, m) {
  const cs = ddcCanales(), i = cs.findIndex(x => ddcId(x) === id); if (i < 0) return;
  const c = cs[i], mst = c === P.master || !!c.escucha, ref = mapRef(c), hechas = [];
  /* Lo que casi no se mueve no se aplica (pero se le devuelve): al tocar un
     fader de la Fader —también al pulsar su MUTE o su SOLO, con el dedo al
     lado— el OSD manda su posición, unas milésimas de dB fuera de donde está
     (medido con `ddc oir`, cola 282), y cada toque era un paso de deshacer. */
  const carril = (k, x, casi) => {
    const l = autoLaneDe(c, k); if (!l) return;
    const v = clamp(x, l.min, l.max);
    if (Math.abs(v - clamp(+mcuValor(c, k) || 0, l.min, l.max)) < casi) return;
    mapPonerParam({ k: 'param', canal: ref, lane: k }, 1 - l.aY(v));
  };
  if (m.selected === true) { selectCanal(c); hechas.push('selected'); }
  if ('volume' in m) { carril('vol', ddcNum(m.volume), 0.01); hechas.push('volume'); }
  if ('pan' in m) { carril('pan', clamp(+m.pan || 0, 0, 1) * 2 - 1, 0.002); hechas.push('pan'); }
  if (!mst) {
    for (const que of ['mute', 'solo']) if (que in m) { if (!!c[que] !== !!m[que]) mapPonerBoton({ canal: ref, que }, 1); hechas.push(que); }
    for (let j = 1; j <= DDC_ENVIOS; j++) {
      if (!(('send' + j) in m)) continue;
      const db = ddcNum(m['send' + j]);
      carril('send' + (j - 1), db > -60 ? clamp((Math.min(db, 0) + 60) / 60, 0, 1) : 0, 0.01 / 60);
      hechas.push('send' + j);
    }
  }
  if (m.touchState === 'RELEASED') mcuCerrarGesto();
  /* Lo que queda, de vuelta (lo demás que haya cambiado —el grupo de mezcla,
     la pista que deja de estar elegida— lo manda `ddcAlDia`). */
  if (hechas.length && DDC.activo) {
    const p = ddcPropiedades(c, i + 1, (curChannel() || {}).t), v = DDC.cache.get(id);
    for (const k of hechas) { if (v) v[k] = p[k]; ddcJson({ trackId: id, [k]: p[k] }); }
  }
  if (typeof m.plugin === 'string' && m.plugin.trim()) ddcCargar(c, m.plugin);
}
/* «Añade este plugin»: el de Softube con ese nombre, al final de la cadena de
   la pista (el VST3 si lo hay). */
function ddcCargar(c, nombre) {
  const n = String(nombre).trim().toLowerCase();
  const l = (PL.lista || []).filter(x => x && x.t === 'efecto' && /softube/i.test(String(x.v || '')) && String(x.n || '').trim().toLowerCase() === n);
  const pl = l.find(x => x.f === 'VST3') || l.find(x => x.f === 'AU') || l[0];
  ddcApunta({ k: 'plugin', nombre, hay: !!pl });
  if (esVca(c)) { toast(T('Un VCA no lleva dispositivos'), 4000); return; }   // no tiene audio
  if (!pl || !Array.isArray(c.chain)) { toast(T('Console 1 pide «{x}», que no está entre los plugins de DAWning').replace('{x}', String(nombre)), 6000); return; }
  H.push(); c.chain.push(plNuevoDev(pl)); E.rehacerCadenas(); selectCanal(c); renderAll();
  toast(pl.n + ' → ' + ddcNombre(c, ddcCanales().indexOf(c) + 1), 3000);
}

/* ---------- el puerto ---------- */
/* Sólo se pide el permiso de SysEx si el puerto del OSD está a la vista (con
   el acceso sin SysEx no se pregunta nada), y una vez. */
function ddcAcceso(acc) { if (acc !== DDC.acc) { DDC.acc = acc; try { acc.addEventListener('statechange', () => ddcBuscar()); } catch (e) { globalThis.calla?.(e) } } }
async function ddcBuscar() {
  if (DDC.buscando || performance.now() < TURNO.espera) return;
  if (!ddcQuiere()) { if (DDC.entrada) ddcSoltar(); return; }
  DDC.buscarT = performance.now();
  let acc = DDC.acc || C1F.acc || null;
  if (!acc) {
    if (DDC.sinPermiso || !navigator.requestMIDIAccess || typeof MIDI_ACC === 'undefined' || !ddcVisto(MIDI_ACC)) return;
    DDC.buscando = true;
    try { acc = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { acc = null; }
    DDC.buscando = false;
    if (!acc) { DDC.sinPermiso = true; toast(T('Softube On-Screen Display: sin el permiso de SysEx no se le puede hablar'), 7000); return; }
  }
  ddcAcceso(acc);
  if (!ddcQuiere()) return;
  const vivo = p => p.state !== 'disconnected';
  const i = [...acc.inputs.values()].find(p => vivo(p) && DDC_PUERTO.test(p.name));
  const o = [...acc.outputs.values()].find(p => vivo(p) && DDC_PUERTO.test(p.name));
  if (!i || !o) { if (DDC.entrada) ddcSoltar(true); return; }
  if (DDC.entrada && DDC.entrada.id === i.id && DDC.salida && DDC.salida.id === o.id) return;
  ddcSoltar(true);
  DDC.entrada = i; DDC.salida = o; DDC.oir = ev => ddcEntrada(ev.data);
  try { i.addEventListener('midimessage', DDC.oir); } catch (e) { globalThis.calla?.(e) }
  try { await i.open(); } catch (e) { globalThis.calla?.(e) }
  try { await o.open(); } catch (e) { globalThis.calla?.(e) }
  ddcApunta({ k: 'puerto', nombre: i.name });
  C1P_PAUSA.t = -1e9;
  ddcSaludar();
}
/* Se acabó: el OSD olvida las pistas de DAWning (RESET, como el guion de Live al
   desconectarse) y, si la Console 1 Fader vuelve a ser de DAWning, sus motores
   vuelven a su sitio aunque el OSD los haya tocado al olvidar. */
function ddcSoltar(callado) {
  const habia = !!DDC.entrada;
  if (DDC.salida && DDC.activo) ddcJson({ cmd: 'RESET' });
  if (DDC.entrada && DDC.oir) { try { DDC.entrada.removeEventListener('midimessage', DDC.oir); } catch (e) { globalThis.calla?.(e) } }
  DDC.entrada = null; DDC.salida = null; DDC.oir = null; DDC.activo = false;
  DDC.cache.clear(); DDC.activos = []; DDC.med.clear(); DDC.negado = false;
  C1P_PAUSA.t = -1e9;
  if (!habia) return;
  ddcApunta({ k: 'suelto' });
  if (!callado) [600, 1500].forEach(ms => setTimeout(() => { try { if (!c1fPausada()) c1fSoltarTodos(); } catch (e) { globalThis.calla?.(e) } }, ms));
}
/* Cada fotograma desde `tick()`: buscarlo, saludarlo, y lo que ha cambiado. */
function ddcPintar() {
  const ahora = performance.now();
  if (ahora - DDC.pintT < DDC_PINTAR_MS) return;
  DDC.pintT = ahora;
  if (!ddcQuiere()) { if (DDC.entrada) ddcSoltar(); return; }
  if (!DDC.entrada) { if (ahora - DDC.buscarT > DDC_BUSCAR_MS) ddcBuscar(); return; }
  if (!DDC.activo && DDC.reSaludo) {           // LA TORMENTA DE RESET, al parar
    if (ahora > DDC.reSaludo) {
      DDC.reSaludo = 0; DDC.resets = []; ddcJson({ cmd: 'RESET' }); ddcApunta({ k: 'reset-tormenta' });
      DDC.cache.clear(); DDC.activos = []; DDC.med.clear();
      DDC.saludoT = ahora - DDC_SALUDO_MS + 400;
    }
    return;
  }
  if (!DDC.activo) { if (ahora - DDC.saludoT > DDC_SALUDO_MS) ddcSaludar(); return; }
  /* LA FORMA: como al recargar —RESET al irse la página, saludo al volver—,
     primero RESET (el OSD olvida las pistas de DAWning) y el saludo 400 ms
     después. Sólo el saludo, sin el RESET (`c84fe1f`), dejaba al OSD con las
     tiras de antes y las nuevas mezcladas: al abrir un proyecto, la mitad no
     respondía (Lord Labsubs, 6-dic-2026; `activeTracks` con 8 de 11 canales
     y en otro orden). */
  if (DDC.reSaludo && ahora > DDC.reSaludo) {
    DDC.reSaludo = 0; ddcJson({ cmd: 'RESET' }); ddcApunta({ k: 'reset-forma' });
    DDC.activo = false; DDC.cache.clear(); DDC.activos = []; DDC.med.clear();
    DDC.saludoT = ahora - DDC_SALUDO_MS + 400;
    return;
  }
  ddcAlDia();
  ddcMedidores(ahora);
}
try { addEventListener('beforeunload', () => { try { ddcSoltar(true); } catch (e) { globalThis.calla?.(e) } }); } catch (e) { globalThis.calla?.(e) }
/* Cómo va, en castellano llano: lo enseña el MCP en un Console 1 (`mcpPluginVer`),
   para saber desde fuera si el OSD tiene las pistas. */
function ddcEstadoTexto() {
  const ult = DDC.reg.slice(-12).map(x => x.k === 'in' ? 'llega ' + Object.keys(x.m || {}).join('+') + (x.m && x.m.trackId != null ? ' (' + x.m.trackId + ')' : '')
    : x.k === 'vg' ? 'el plugin de ' + x.canal + ' mueve ' + x.que + (x.unido ? '' : ' (sin unir)') + (x.e ? ' (estado)' : '')
    : x.k + (x.n != null ? ' ' + x.n : '')).join(', ');
  const est = TURNO.fuera ? 'lo tiene la otra ventana, la última que tuvo el foco' : ddcActivo() ? 'con las pistas de DAWning (' + DDC.cache.size + ' canales; medidores de ' + DDC.activos.length + ')'
    : DDC.entrada ? 'saludado por «' + DDC.entrada.name + '», esperando su respuesta' + (DDC.negado ? ' (la última vez dijo que no)' : '')
    : !DDC_AJ.on ? 'apagado (MIDI ▸ Superficies de Control ▸ Softube On-Screen Display)'
    : DDC.sinPermiso ? 'sin el permiso de SysEx'
    : 'no está abierto: no se ve el puerto «Softube OSD DAW»';
  /* El orden de las tiras que dice el OSD (`activeTracks`), con el número y el nombre de cada una. */
  const cs = ddcCanales(), tiras = DDC.activos.map(id => { const i = cs.findIndex(c => ddcId(c) === id); return i < 0 ? id + '?' : (i + 1) + ' ' + ddcNombre(cs[i], i + 1); }).join(' | ');
  return est + (tiras ? ' · tiras del OSD: ' + tiras : '') + (ult ? ' · lo último: ' + ult : '');
}
[['Softube On-Screen Display: con las pistas de DAWning', 'Softube On-Screen Display: with DAWning’s tracks', 'Softube On-Screen Display: amb les pistes de DAWning'],
  ['Softube On-Screen Display: con los temas de DUSKing', 'Softube On-Screen Display: with DUSKing’s songs', 'Softube On-Screen Display: amb els temes de DUSKing'],
  ['El On-Screen Display de Softube no ha aceptado a DAWning', 'Softube’s On-Screen Display has not accepted DAWning', 'L’On-Screen Display de Softube no ha acceptat DAWning'],
  ['Softube On-Screen Display: sin el permiso de SysEx no se le puede hablar', 'Softube On-Screen Display: without SysEx permission it can’t be spoken to', 'Softube On-Screen Display: sense el permís de SysEx no s’hi pot parlar'],
  ['Console 1 pide «{x}», que no está entre los plugins de DAWning', 'Console 1 asks for “{x}”, which is not among DAWning’s plug-ins', 'Console 1 demana «{x}», que no és entre els plugins de DAWning'],
  ['{n} canales de DAWning', '{n} DAWning channels', '{n} canals de DAWning'],
  ['esperando su respuesta', 'waiting for its answer', 'esperant la seva resposta'],
  ['(apagado)', '(off)', '(apagat)'],
  ['(el On-Screen Display no está abierto)', '(the On-Screen Display is not open)', '(l’On-Screen Display no és obert)'],
  ['Máster', 'Master', 'Màster'], ['Retorno', 'Return', 'Retorn'], ['Pista', 'Track', 'Pista'],
  ['Un VCA no lleva dispositivos', 'A VCA takes no devices', 'Un VCA no porta dispositius'],
  ['Darle las pistas de DAWning', 'Give it DAWning’s tracks', 'Donar-li les pistes de DAWning'],
  ['En pausa: la lleva el On-Screen Display de Softube', 'Paused: Softube’s On-Screen Display runs it', 'En pausa: la porta l’On-Screen Display de Softube']
].forEach(([es, en, ca]) => { if (!EN[es]) EN[es] = en; if (!CATALA[es]) CATALA[es] = ca; });

})(); // ── fin de los nombres propios
