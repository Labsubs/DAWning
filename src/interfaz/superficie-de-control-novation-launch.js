/* ============================================================================
   SUPERFICIE DE CONTROL · Novation Launch Control
   Pedido por Lord Labsubs el 6-dic-2026: «¿Podrías incluir soporte como
   superficie de control de dispositivos como Launch Control, Launch Control
   XL o Launch Control XL 3 de Novation?». Eligió los tres, para la MEZCLA (los
   parámetros de los dispositivos, otra fase). Un solo módulo con su tabla de
   modelos (`LCX_MODELOS`); el detalle, en el doc `claude/launch-control.md`.
     · LAUNCH CONTROL XL 3 (cabecera SysEx 00 20 29 02 15): en MODO DAW, por su
       puerto DAW (en Windows, el segundo: MIDIIN2/MIDIOUT2). Entrar y salir,
       F0 … 02 7F/00 F7. Faders CC 5-12 y mandos CC 13-36 del canal 16; en
       relativo (B6 45/48/49 7F, una fila cada uno) los mandos llegan por CC
       77-100 con 64 ± pasos. Botones por el canal 1: fila de arriba CC 37-44,
       de abajo 45-52, Track ◀ ▶ 103/102, Page ▲ ▼ 106/107, Solo/Arm 65,
       Mute/Select 66, Play 116, Record 118; Shift, CC 63 del canal 7. Luces
       RGB, F0 … 01 53 <cc> R G B F7. Pantalla: 04 <destino> <config> y
       06 <destino> <campo> <texto>; 35 la fija, 05-0C los faders, 0D-24 los
       mandos. Los números de los controles van en la guía de Novation en una
       imagen: se tomaron de un programa abierto probado con el aparato
       (lcxl3_fx.py, de DiegoDimuro) y del PR de drumsynth (CC 37 medido).
     · LAUNCH CONTROL XL, mk1 y mk2 (cabecera 00 20 29 02 11) y LAUNCH CONTROL
       (00 20 29 02 0A): se les pone la PLANTILLA DE FÁBRICA 1 (la 8, F0 … 77 08
       F7), la misma que usa Live, y todo llega por el canal 9. XL: mandos CC
       13-20, 29-36, 49-56; faders CC 77-84; Track Focus notas 41-44 y 57-60;
       Track Control notas 73-76 y 89-92; Device, Mute, Solo, Record Arm notas
       105-108; ▲ ▼ ◀ ▶ CC 104-107. Launch Control: mandos CC 21-28 (arriba) y
       41-48 (abajo); pads notas 9-12 y 25-28; ▲ ▼ ◀ ▶ CC 114-117. Luces de dos
       colores con F0 … 78 <plantilla> <índice> <valor> F7, valor = 16·verde +
       rojo + 12 (0…3 cada uno).
   Sus faders y mandos no tienen motor ni anillo: en absoluto se RECOGEN (no
   mueven nada hasta pasar por donde está el valor, `lcxAbs`), y el XL 3 manda
   sus mandos en relativo, que no lo necesitan.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lcxDetectar, lcxEsSuya, lcxBuscar, lcxUsar, lcxElegir, lcxTodos, lcxBanco, lcxEnBanco, lcxTramo, lcxEntrada, lcxPintar });
Object.defineProperties(globalThis, { LCX_MODELOS: { get: () => LCX_MODELOS, enumerable: true, configurable: true }, LCX_ORDEN: { get: () => LCX_ORDEN, enumerable: true, configurable: true }, LCX_AJ: { get: () => LCX_AJ, set: v => { LCX_AJ = v; }, enumerable: true, configurable: true }, LCX: { get: () => LCX, enumerable: true, configurable: true }, lcxConectada: { get: () => lcxConectada, enumerable: true, configurable: true } });
const LCX_N = 8;
const LCX_SX = [0x00, 0x20, 0x29, 0x02];
const LCX_MODELOS = {
  xl3: { nom: 'Launch Control XL 3', id: 0x15, puerto: /lcxl ?3|launch ?control ?xl ?3/i, daw: true },
  xl: { nom: 'Launch Control XL', id: 0x11, puerto: /launch ?control ?xl(?! ?3)|lcxl(?! ?3)/i },
  lc: { nom: 'Launch Control', id: 0x0A, puerto: /launch ?control(?! ?(xl|3))/i }
};
const LCX_ORDEN = ['xl3', 'xl', 'lc'];
const LCX_PLANTILLA = 8;                          // la de fábrica 1 del XL y del Launch Control: canal 9
const LCX_PASO = 1 / 127;                         // un paso de un mando relativo del XL 3
const LCX_RECOGE = 2 / 127;                       // a esta distancia del valor, el control lo recoge
let LCX_AJ = { on: true, entrada: '', modelo: 'auto', todos: false };
try { LCX_AJ = Object.assign(LCX_AJ, JSON.parse(localStorage.getItem('dawning.launchcontrol') || '{}')); } catch (e) { globalThis.calla?.(e) }
function lcxGuardar() { try { localStorage.setItem('dawning.launchcontrol', JSON.stringify(LCX_AJ)); } catch (e) { globalThis.calla?.(e) } }
const LCX = {
  m: null, entrada: null, salida: null, oir: null, acc: null, sysex: false, b0: 0,
  filaA: 'solo',          // XL 3: la fila de arriba, solo o arm (botón Solo/Arm)
  fila: 'mute',           // la de abajo (XL 3: mute o select; XL: mute, solo o arm; Launch Control, sus pads: también select)
  mayus: false,           // el Shift del XL 3
  toma: {},               // los controles absolutos: lo último que mandaron y si ya han recogido el valor
  luces: {}, lucesT: -1e9, pant: {}, pantT: -1e9
};
const lcxConectada = () => !!(LCX.entrada && LCX.m);

/* ---------- los puertos ---------- */
function lcxModeloDe(nombre) {
  if (LCX_AJ.modelo !== 'auto' && LCX_MODELOS[LCX_AJ.modelo]) return LCX_AJ.modelo;
  return LCX_ORDEN.find(k => LCX_MODELOS[k].puerto.test(nombre)) || null;
}
/* El XL 3 tiene varios puertos con el mismo nombre de aparato: vale el DAW
   (en Windows, el segundo, MIDIIN2). Los otros no hablan en modo DAW. */
const lcxEsDaw = n => /daw|midi(in|out)2\s*\(/i.test(n);
function lcxDetectar(acc) {
  if (!acc) return null;
  const vivo = p => p.state !== 'disconnected';
  const ins = [...acc.inputs.values()].filter(vivo);
  if (LCX_AJ.entrada) { const p = ins.find(x => x.name === LCX_AJ.entrada); return p ? { p, m: lcxModeloDe(p.name) || 'xl' } : null; }
  for (const k of LCX_ORDEN) {
    if (LCX_AJ.modelo !== 'auto' && LCX_AJ.modelo !== k) continue;
    const us = ins.filter(p => LCX_MODELOS[k].puerto.test(p.name) && !(k !== 'xl3' && LCX_MODELOS.xl3.puerto.test(p.name)));
    if (!us.length) continue;
    const p = LCX_MODELOS[k].daw ? (us.find(x => lcxEsDaw(x.name)) || (us.length === 1 ? us[0] : us[1])) : us[0];
    return { p, m: k };
  }
  return null;
}
function lcxEsSuya(i) {
  return !!(LCX.entrada && i && (i === LCX.entrada || i.id === LCX.entrada.id || i.name === LCX.entrada.name));
}
function lcxMandar(m) { if (!LCX.salida) return; try { LCX.salida.send(m); } catch (e) { globalThis.calla?.(e) } }
function lcxSysex(datos) { if (LCX.sysex && LCX.m) lcxMandar([0xF0, ...LCX_SX, LCX_MODELOS[LCX.m].id, ...datos, 0xF7]); }
function lcxSoltar(callado) {
  if (!LCX.entrada) return;
  /* Dejarla como estaba: el XL 3 sale del modo DAW; los otros, luces fuera. */
  if (LCX.m === 'xl3') { lcxPantallaFuera(); lcxMandar([0x9F, 0x0C, 0x00]); }
  else lcxMandar([0xB0 | LCX_PLANTILLA, 0, 0]);
  try { LCX.entrada.removeEventListener('midimessage', LCX.oir); } catch (e) { globalThis.calla?.(e) }
  const nom = LCX_MODELOS[LCX.m] ? LCX_MODELOS[LCX.m].nom : 'Launch Control';
  LCX.entrada = null; LCX.salida = null; LCX.oir = null; LCX.m = null;
  if (typeof renderAll === 'function') renderAll();
  if (!callado) toast(T('{x} desconectado').replace('{x}', nom));
}
let LCX_BUSCANDO = false;
async function lcxBuscar() {
  if (LCX_BUSCANDO) return;
  if (!LCX_AJ.on || typeof MIDI_ACC === 'undefined' || !MIDI_ACC) { if (lcxConectada()) lcxSoltar(); return; }
  const d = lcxDetectar(MIDI_ACC);
  if (!d) { if (lcxConectada()) lcxSoltar(); return; }
  if (lcxConectada() && LCX.entrada.name === d.p.name && LCX.m === d.m && LCX.entrada.state === 'connected' && LCX.entrada.connection === 'open') return;
  /* Las luces, la plantilla y la pantalla son SysEx; sin él, sólo los controles. */
  let acc = null;
  LCX_BUSCANDO = true;
  try { acc = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { acc = null; }
  if (acc && acc !== LCX.acc) { LCX.acc = acc; try { acc.addEventListener('statechange', () => lcxBuscar()); } catch (e) { globalThis.calla?.(e) } }
  LCX_BUSCANDO = false;
  const a = acc || MIDI_ACC;
  const e2 = lcxDetectar(a) || d;
  lcxSoltar(true);
  const i = e2.p;
  LCX.m = e2.m; LCX.sysex = !!acc; LCX.entrada = i; LCX.oir = ev => lcxEntrada(ev.data);
  const outs = [...a.outputs.values()].filter(p => p.state !== 'disconnected');
  LCX.salida = outs.find(p => p.name === i.name) || outs.find(p => lpBase(p.name) === lpBase(i.name))
    || (LCX_MODELOS[LCX.m].daw ? outs.find(p => LCX_MODELOS[LCX.m].puerto.test(p.name) && lcxEsDaw(p.name)) : outs.find(p => LCX_MODELOS[LCX.m].puerto.test(p.name))) || null;
  try { i.addEventListener('midimessage', LCX.oir); } catch (e) { globalThis.calla?.(e) }
  try { await i.open(); } catch (e) { globalThis.calla?.(e) }
  try { if (LCX.salida) await LCX.salida.open(); } catch (e) { globalThis.calla?.(e) }
  lcxSaludar();
  toast(T('{x} conectado: {p}').replace('{x}', LCX_MODELOS[LCX.m].nom).replace('{p}', i.name) + (LCX.sysex ? '' : ' · ' + T('sin SysEx: sin luces')), 6000);
  renderAll();
}
/* Al conectar: el XL 3, a su modo DAW con los mandos en relativo y sin la
   recogida de faders del aparato (la hace DAWning); los otros, a la plantilla
   de fábrica 1, con las luces apagadas. */
function lcxSaludar() {
  LCX.toma = {}; LCX.luces = {}; LCX.pant = {};
  if (LCX.m === 'xl3') {
    lcxMandar([0x9F, 0x0C, 0x7F]);
    lcxMandar([0x9F, 0x0B, 0x7F]);                        // los ajustes por CC del canal 7
    lcxMandar([0xB6, 0x45, 0x7F]); lcxMandar([0xB6, 0x48, 0x7F]); lcxMandar([0xB6, 0x49, 0x7F]);
    lcxMandar([0xB6, 0x46, 0x00]);
    /* Las pantallas de cada control: nombre y valor en texto (disposición 1),
       que salen solas al moverlo o tocarlo. */
    for (let t = 0x05; t <= 0x24; t++) lcxSysex([0x04, t, 0x60 | 0x01]);
  } else {
    lcxSysex([0x77, LCX_PLANTILLA]);
    lcxMandar([0xB0 | LCX_PLANTILLA, 0, 0]);
  }
}
function lcxUsar(on) { LCX_AJ.on = !!on; lcxGuardar(); if (on) lcxBuscar(); else lcxSoltar(); }
function lcxElegir(k, v) { LCX_AJ[k] = v; lcxGuardar(); lcxSoltar(true); lcxBuscar(); }
function lcxTodos(on) { LCX_AJ.todos = !!on; lcxGuardar(); LCX.b0 = 0; LCX.toma = {}; renderAll(); }
try { addEventListener('beforeunload', () => lcxSoltar(true)); } catch (e) { globalThis.calla?.(e) }

/* ---------- qué hay en ella ---------- */
function lcxCanales() {
  const base = P.tracks || [];
  return LCX_AJ.todos ? base.concat(P.returns || [], P.vcas || [], [P.master]) : base;
}
const lcxRotulo = () => T(LCX_AJ.todos ? 'Canales' : 'Pistas');
function lcxBanco() {
  const cs = lcxCanales();
  LCX.b0 = clamp(LCX.b0, 0, Math.max(0, cs.length - 1));
  return cs.slice(LCX.b0, LCX.b0 + LCX_N);
}
function lcxEnBanco(t) { return !!(lcxConectada() && t && lcxBanco().includes(t)); }
function lcxTramo() { const n = lcxCanales().length; return lcxRotulo() + ' ' + (LCX.b0 + 1) + '-' + Math.min(n, LCX.b0 + LCX_N); }
/* El carril que mueve cada control: fila 0 el envío A, 1 el B, 2 el paneo;
   la fila «f», el volumen. */
const LCX_FILAS = ['send0', 'send1', 'pan'];
function lcxObjetivo(fila, i) {
  const c = lcxBanco()[i]; if (!c) return null;
  const k = fila === 'f' ? 'vol' : LCX_FILAS[fila];
  if (k.startsWith('send') && !(P.returns || [])[+k.slice(4)]) return null;
  const l = autoLaneDe(c, k);
  return l ? { c, l } : null;
}
/* Girar a la derecha / subir es ir hacia el máximo del VALOR: el carril del
   paneo dibuja la izquierda arriba (ver `c1fPan`), y `mcuN01` va por el carril. */
const lcxDir = l => l.aY(l.max) <= l.aY(l.min) ? 1 : -1;
const lcxV01 = o => lcxDir(o.l) > 0 ? mcuN01(o) : 1 - mcuN01(o);
const lcxPoner = (o, v01) => mcuPoner(o, lcxDir(o.l) > 0 ? v01 : 1 - v01);
const LCX_NOMBRE = { vol: 'Vol', pan: 'Pan', send0: 'Send A', send1: 'Send B' };

/* ---------- lo que llega ---------- */
function lcxEntrada(d) {
  if (!d || d.length < 3 || d[0] === 0xF0) return;     // SysEx: el eco del modo DAW, el aviso de plantilla
  const st = d[0], cmd = st & 0xF0, ch = st & 0x0F, n = d[1], v = d[2];
  if (LCX.m === 'xl3') {
    if (cmd === 0xB0 && ch === 15) {
      if (n >= 5 && n <= 12) { lcxAbs('f' + (n - 5), lcxObjetivo('f', n - 5), v / 127, 5 + (n - 5)); return; }
      if (n >= 13 && n <= 36) { const k = n - 13, f = k >> 3, i = k & 7; lcxAbs('k' + k, lcxObjetivo(f, i), v / 127, n); return; }
      if (n >= 77 && n <= 100) { const k = n - 77, f = k >> 3, i = k & 7; lcxRel(lcxObjetivo(f, i), v - 64, 13 + k); return; }
      return;
    }
    if (cmd === 0xB0 && ch === 6) { if (n === 63) LCX.mayus = v > 0; return; }
    if (cmd === 0xB0 && ch === 0 && v > 0) {
      if (n >= 37 && n <= 44) { lcxAccion(LCX.filaA, n - 37); return; }
      if (n >= 45 && n <= 52) { lcxAccion(LCX.fila === 'sel' ? 'sel' : 'mute', n - 45); return; }
      if (n === 103 || n === 102) { lcxPagina(n === 102 ? 1 : -1, LCX.mayus ? 1 : LCX_N); return; }
      if (n === 106 || n === 107) { lcxElegirPaso(n === 107 ? 1 : -1); return; }
      if (n === 65) { LCX.filaA = LCX.filaA === 'solo' ? 'arm' : 'solo'; lcxAviso(LCX.filaA === 'solo' ? 'Arriba: Solo' : 'Arriba: Arm'); return; }
      if (n === 66) { LCX.fila = LCX.fila === 'sel' ? 'mute' : 'sel'; lcxAviso(LCX.fila === 'sel' ? 'Abajo: Select' : 'Abajo: Mute'); return; }
      if (n === 116) { if (E && E.playing) stop(); else play(); return; }
      if (n === 118) { toggleRec(); return; }
    }
    return;
  }
  if (ch !== LCX_PLANTILLA) return;                     // otra plantilla: no es nuestra
  const on = cmd === 0x90 && v > 0;
  if (LCX.m === 'xl') {
    if (cmd === 0xB0) {
      const fila = n >= 13 && n <= 20 ? 0 : n >= 29 && n <= 36 ? 1 : n >= 49 && n <= 56 ? 2 : -1;
      if (fila >= 0) { const i = n - [13, 29, 49][fila]; lcxAbs('k' + (fila * 8 + i), lcxObjetivo(fila, i), v / 127); return; }
      if (n >= 77 && n <= 84) { lcxAbs('f' + (n - 77), lcxObjetivo('f', n - 77), v / 127); return; }
      if (v > 0 && n >= 104 && n <= 107) { if (n < 106) lcxElegirPaso(n === 105 ? 1 : -1); else lcxPagina(n === 107 ? 1 : -1, LCX_N); }
      return;
    }
    if (!on) return;
    if ((n >= 41 && n <= 44) || (n >= 57 && n <= 60)) { lcxAccion('sel', n <= 44 ? n - 41 : n - 53); return; }
    if ((n >= 73 && n <= 76) || (n >= 89 && n <= 92)) { lcxAccion(LCX.fila, n <= 76 ? n - 73 : n - 85); return; }
    if (n >= 106 && n <= 108) { LCX.fila = ['mute', 'solo', 'arm'][n - 106]; lcxAviso({ mute: 'Abajo: Mute', solo: 'Abajo: Solo', arm: 'Abajo: Arm' }[LCX.fila]); }
    return;
  }
  /* Launch Control: arriba el paneo, abajo el volumen, los pads según el modo. */
  if (cmd === 0xB0) {
    if (n >= 21 && n <= 28) { lcxAbs('k' + (16 + n - 21), lcxObjetivo(2, n - 21), v / 127); return; }
    if (n >= 41 && n <= 48) { lcxAbs('f' + (n - 41), lcxObjetivo('f', n - 41), v / 127); return; }
    if (v > 0 && (n === 114 || n === 115)) {
      const ms = ['mute', 'solo', 'arm', 'sel'];
      LCX.fila = ms[(ms.indexOf(LCX.fila) + (n === 115 ? 1 : 3)) % 4];
      lcxAviso({ mute: 'Pads: Mute', solo: 'Pads: Solo', arm: 'Pads: Arm', sel: 'Pads: Select' }[LCX.fila]);
      return;
    }
    if (v > 0 && (n === 116 || n === 117)) lcxPagina(n === 117 ? 1 : -1, LCX_N);
    return;
  }
  if (on && ((n >= 9 && n <= 12) || (n >= 25 && n <= 28))) lcxAccion(LCX.fila, n <= 12 ? n - 9 : n - 21);
}
/* UN CONTROL ABSOLUTO SIN MOTOR: no mueve nada hasta RECOGER el valor —pasar
   por él o llegar a `LCX_RECOGE`—, para que un fader que está en otro sitio no
   haga saltar el volumen. Cambiar de banco o mover el valor desde otro lado
   lo vuelve a soltar. */
function lcxAbs(key, o, v01, pant) {
  if (!o) return;
  const s = LCX.toma[key] || (LCX.toma[key] = { ult: null, ok: false, puesto: null, c: null, k: null });
  if (s.c !== o.c || s.k !== o.l.k) { s.c = o.c; s.k = o.l.k; s.ok = false; s.ult = null; }
  const cur = lcxV01(o);
  if (s.ok && s.puesto != null && Math.abs(cur - s.puesto) > 3 / 127) s.ok = false;   // lo movió otro
  if (!s.ok && (Math.abs(v01 - cur) <= LCX_RECOGE || (s.ult != null && (s.ult - cur) * (v01 - cur) <= 0))) s.ok = true;
  s.ult = v01;
  if (!s.ok) { lcxTexto(pant, o, (v01 < cur ? '>> ' : '<< ') + mcuTextoValor(o)); return; }
  lcxPoner(o, v01); s.puesto = lcxV01(o);
  lcxTexto(pant, o);
}
function lcxRel(o, d, pant) {
  if (!o || !d) return;
  const l = o.l, lista = l.escalon && (l.max - l.min) <= 32;
  const paso = lista ? 1 / Math.max(1, l.max - l.min) : LCX_PASO * (LCX.mayus ? 0.25 : 1);
  lcxPoner(o, clamp(lcxV01(o) + d * paso, 0, 1));
  lcxTexto(pant, o);
}
function lcxAccion(que, i) {
  const c = lcxBanco()[i]; if (!c) return;
  if (que === 'sel') { selectCanal(c); return; }
  if (que === 'arm') { if ((P.tracks || []).includes(c)) mapPonerBoton({ canal: mapRef(c), que: 'arm' }, 1); renderAll(); return; }
  if (c === P.master) return;                           // el máster no tiene solo ni mute
  mapPonerBoton({ canal: mapRef(c), que }, 1);
}
function lcxPagina(sig, paso) {
  const n = lcxCanales().length;
  const b = clamp(LCX.b0 + sig * paso, 0, Math.max(0, paso === 1 ? n - 1 : Math.floor((n - 1) / LCX_N) * LCX_N));
  if (b === LCX.b0) return;
  LCX.b0 = b; LCX.toma = {};
  lcxAviso(lcxTramo());
  renderAll();
}
/* ▲ ▼ (Page en el XL 3): el canal anterior o el siguiente, y el banco lo sigue. */
function lcxElegirPaso(sig) {
  const cs = lcxCanales(); if (!cs.length) return;
  const ch = curChannel(), j = ch ? cs.indexOf(ch.t) : -1;
  const k = clamp(j < 0 ? (sig > 0 ? LCX.b0 : LCX.b0 + LCX_N - 1) : j + sig, 0, cs.length - 1);
  selectCanal(cs[k]);
  if (k < LCX.b0 || k >= LCX.b0 + LCX_N) { LCX.b0 = Math.floor(k / LCX_N) * LCX_N; LCX.toma = {}; renderAll(); }
}
function lcxAviso(txt) {
  const nom = LCX_MODELOS[LCX.m] ? LCX_MODELOS[LCX.m].nom : 'Launch Control';
  toast(nom + ' · ' + T(txt), 1500);
}

/* ---------- la pantalla del XL 3 ---------- */
const lcxAscii = (s, n) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '').slice(0, n || 16);
function lcxCampo(dest, campo, txt) { lcxSysex([0x06, dest, campo, ...[...lcxAscii(txt)].map(x => x.charCodeAt(0))]); }
/* La pantalla de un control: canal y carril arriba, el valor abajo; sale sola al moverlo. */
function lcxTexto(dest, o, valor) {
  if (LCX.m !== 'xl3' || dest == null || !o) return;
  lcxCampo(dest, 0, o.c.name + ' ' + (LCX_NOMBRE[o.l.k] || ''));
  lcxCampo(dest, 1, valor != null ? valor : mcuTextoValor(o));
  lcxSysex([0x04, dest, 0x7F]);
}
/* La fija: DAWning, el canal elegido y el banco. */
function lcxPantalla() {
  const ch = curChannel();
  const t = ['DAWning', ch ? ch.name : '', lcxTramo()];
  const k = t.join('\n');
  if (LCX.pant.fija === k) return;
  LCX.pant.fija = k;
  lcxSysex([0x04, 0x35, 0x60 | 0x02]);
  t.forEach((x, j) => lcxCampo(0x35, j, x));
  lcxSysex([0x04, 0x35, 0x7F]);
}
function lcxPantallaFuera() {
  lcxSysex([0x04, 0x35, 0x60 | 0x02]);
  [0, 1, 2].forEach(j => lcxCampo(0x35, j, ''));
  lcxSysex([0x04, 0x35, 0x7F]);
}

/* ---------- las luces, desde `tick()` ---------- */
/* XL y Launch Control: dos colores, valor = 16·verde + rojo + 12. */
const LCX_C = { off: 0x0C, rojoT: 0x0D, rojo: 0x0F, verdeT: 0x1C, verde: 0x3C, ambarT: 0x1D, ambar: 0x3F, amarillo: 0x3E };
const LCX_COLOR2 = { mute: ['ambarT', 'ambar'], solo: ['verdeT', 'verde'], arm: ['rojoT', 'rojo'], sel: ['verdeT', 'ambar'] };
/* XL 3: RGB de 0 a 127. */
const LCX_RGB = { mute: [127, 45, 0], solo: [127, 110, 0], arm: [127, 0, 0], send0: [127, 50, 0], send1: [70, 0, 127], pan: [0, 127, 40] };
const lcxTenue = (c, f) => c.map(x => Math.round(x * (f == null ? 0.12 : f)));
function lcxActivo(que, c) {
  if (que === 'sel') { const ch = curChannel(); return !!(ch && ch.t === c); }
  if (que === 'arm') return !!c.arm;
  if (que === 'solo') return (P.vcas || []).includes(c) ? !!c.solo : soloEfectivo(c);
  return (P.vcas || []).includes(c) ? !!c.mute : muteEfectivo(c);
}
const lcxPuede = (que, c) => !!c && (que === 'sel' || (que === 'arm' ? (P.tracks || []).includes(c) : c !== P.master));
function lcxQuiere() {
  const q = {}, b = lcxBanco(), n = lcxCanales().length;
  const izq = LCX.b0 > 0, der = LCX.b0 + LCX_N < n;
  if (LCX.m === 'xl3') {
    for (let f = 0; f < 3; f++) for (let i = 0; i < LCX_N; i++) q[13 + f * 8 + i] = lcxObjetivo(f, i) ? lcxTenue(LCX_RGB[LCX_FILAS[f]], 0.25) : [0, 0, 0];
    const ch = curChannel();
    for (let i = 0; i < LCX_N; i++) {
      const c = b[i], a = LCX.filaA, z = LCX.fila === 'sel' ? 'sel' : 'mute';
      q[37 + i] = !lcxPuede(a, c) ? [0, 0, 0] : lcxActivo(a, c) ? LCX_RGB[a] : lcxTenue(LCX_RGB[a]);
      if (!lcxPuede(z, c)) q[45 + i] = [0, 0, 0];
      else if (z === 'sel') q[45 + i] = ch && ch.t === c ? [127, 127, 127] : lcxTenue(hexRgb(c.color).map(x => x >> 1), 0.2);
      else q[45 + i] = lcxActivo(z, c) ? LCX_RGB.mute : lcxTenue(LCX_RGB.mute);
    }
    q[65] = LCX_RGB[LCX.filaA];
    q[66] = LCX.fila === 'sel' ? [90, 90, 90] : LCX_RGB.mute;
    q[103] = izq ? [40, 40, 40] : [0, 0, 0]; q[102] = der ? [40, 40, 40] : [0, 0, 0];
    q[106] = [40, 40, 40]; q[107] = [40, 40, 40];
    q[116] = E && E.playing ? [0, 127, 0] : [0, 18, 0];
    q[118] = V.rec ? [127, 0, 0] : [18, 0, 0];
    return q;
  }
  const c2 = (que, c) => !lcxPuede(que, c) ? LCX_C.off : LCX_C[LCX_COLOR2[que][lcxActivo(que, c) ? 1 : 0]];
  if (LCX.m === 'xl') {
    for (let f = 0; f < 3; f++) for (let i = 0; i < LCX_N; i++) q[f * 8 + i] = lcxObjetivo(f, i) ? LCX_C[f === 2 ? 'verdeT' : 'ambarT'] : LCX_C.off;
    for (let i = 0; i < LCX_N; i++) { q[0x18 + i] = c2('sel', b[i]); q[0x20 + i] = c2(LCX.fila, b[i]); }
    q[0x28] = LCX_C.off;
    q[0x29] = LCX.fila === 'mute' ? LCX_C.amarillo : LCX_C.off;
    q[0x2A] = LCX.fila === 'solo' ? LCX_C.amarillo : LCX_C.off;
    q[0x2B] = LCX.fila === 'arm' ? LCX_C.amarillo : LCX_C.off;
    q[0x2C] = q[0x2D] = LCX_C.ambarT;
    q[0x2E] = izq ? LCX_C.ambarT : LCX_C.off; q[0x2F] = der ? LCX_C.ambarT : LCX_C.off;
    return q;
  }
  for (let i = 0; i < LCX_N; i++) q[i] = c2(LCX.fila, b[i]);
  q[8] = q[9] = LCX_C.ambarT;
  q[10] = izq ? LCX_C.ambarT : LCX_C.off; q[11] = der ? LCX_C.ambarT : LCX_C.off;
  return q;
}
function lcxPintar() {
  if (!lcxConectada() || !LCX.salida || !LCX.sysex) return;
  const ahora = performance.now();
  if (ahora - LCX.lucesT < 40) return;
  LCX.lucesT = ahora;
  const q = lcxQuiere(), pares = [];
  for (const k in q) {
    const v = q[k], s = String(v);
    if (LCX.luces[k] === s) continue;
    LCX.luces[k] = s;
    if (LCX.m === 'xl3') lcxSysex([0x01, 0x53, +k, ...v]);
    else pares.push(LCX_PLANTILLA, +k, v);
  }
  if (pares.length) lcxSysex([0x78, ...pares]);
  if (LCX.m === 'xl3') lcxPantalla();
}

/* Lo que se ve y se lee en el menú, en los tres idiomas. */
[
  ['{x} conectado: {p}', '{x} connected: {p}', '{x} connectat: {p}'],
  ['{x} desconectado', '{x} disconnected', '{x} desconnectat'],
  ['sin SysEx: sin luces', 'no SysEx: no lights', 'sense SysEx: sense llums'],
  ['(ningún Launch Control conectado)', '(no Launch Control connected)', '(cap Launch Control connectat)'],
  ['Usar el Launch Control', 'Use the Launch Control', 'Fer servir el Launch Control'],
  ['Arriba: Solo', 'Top: Solo', 'A dalt: Solo'], ['Arriba: Arm', 'Top: Arm', 'A dalt: Arm'],
  ['Abajo: Mute', 'Bottom: Mute', 'A baix: Mute'], ['Abajo: Select', 'Bottom: Select', 'A baix: Select'],
  ['Abajo: Solo', 'Bottom: Solo', 'A baix: Solo'], ['Abajo: Arm', 'Bottom: Arm', 'A baix: Arm'],
  ['Pads: Mute', 'Pads: Mute', 'Pads: Mute'], ['Pads: Solo', 'Pads: Solo', 'Pads: Solo'],
  ['Pads: Arm', 'Pads: Arm', 'Pads: Arm'], ['Pads: Select', 'Pads: Select', 'Pads: Select']
].forEach(([es, en, ca]) => { if (!EN[es]) EN[es] = en; if (!CATALA[es]) CATALA[es] = ca; });

})(); // ── fin de los nombres propios
