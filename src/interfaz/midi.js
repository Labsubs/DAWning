/* ============================================================================
   MIDI · LA MARCA DE CADA GOLPE (DAWning para Mac, fase 6h, 4-dic-2026;
   `claude/midi-nativo.md`)
   Una tecla sonaba «ya»: `tOn = currentTime + 5 ms` en el momento en que la
   página veía la nota. Si el hilo principal estaba ocupado (pintar, un
   arrastre, abrir un panel), la nota esperaba en la cola y sonaba tarde
   todo lo que hubiera durado la espera. Medido en la app con una sonda de
   CoreMIDI (cola 287): con la interfaz quieta ±1,3 ms de baile; bloqueándola
   de 10 a 40 ms, hasta 28 ms, y 53 de 134 notas tarde.
   Pero cada mensaje trae la hora a la que se tocó: la marca de CoreMIDI, que
   Chromium pasa tal cual a `timeStamp` (40 µs, medido) en el reloj de
   `performance.now()`. Con el motor nativo, el reloj firme de
   `ContextoNativo` (ver EL RELOJ allí) la convierte en hora del contexto, y la
   nota suena a una distancia FIJA de cuando se tocó: `MIDI_MARGEN_ENTRADA`
   después del golpe. Lo que la página tarde en verla, mientras quepa en ese
   margen, ya no se oye: la latencia es siempre la misma.
   · El margen: lo que la página tarda en ver la nota con la interfaz quieta
     (p99 2,3 ms, medido), más lo que tarda la orden en llegar al motor y el
     bloque en que entra. 4 ms: de la tecla al altavoz, unos 5,2 ms a 64
     muestras y 96 kHz (antes 5,5 de media, bailando).
   · Si llega más tarde que eso, suena en cuanto se puede
     (`MIDI_MARGEN_MINIMO` por delante de ahora, para que la orden llegue
     antes que su instante), como antes.
   · Lo que se GRABA va donde se tocó (el golpe), no donde suena.
   · `MIDI_GOLPE` vale la hora del golpe del mensaje que se está atendiendo:
     la pone el oído de cada entrada (`initMIDI`, el Push) alrededor de su
     llamada, y `midiAPista` la lee. Lo que llega con su propio `cuando` (el
     Repeat del Push, el MCP) no la usa.
   Con Chrome no cambia nada: `midiGolpe` da null y la nota suena «ya», como
   siempre. Una marca imposible (cero, del futuro, o de hace más de un
   segundo) tampoco se usa.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { midiGolpe, midiNatRutas, midiNatMirar, midiNatLlega, midiNatToca, initMIDI });
Object.defineProperties(globalThis, { MIDI_GOLPE: { get: () => MIDI_GOLPE, set: v => { MIDI_GOLPE = v; }, enumerable: true, configurable: true }, MIDI_NAT_INSTS: { get: () => MIDI_NAT_INSTS, enumerable: true, configurable: true }, MIDI_NAT: { get: () => MIDI_NAT, enumerable: true, configurable: true }, midiAPista: { get: () => midiAPista, set: v => { midiAPista = v; }, enumerable: true, configurable: true } });
const MIDI_MARGEN_ENTRADA = 0.004, MIDI_MARGEN_MINIMO = 0.0015;
let MIDI_GOLPE = null;
function midiGolpe(ev) {
  if (!ev || typeof ctx === 'undefined' || !ctx || !ctx.__nativo || !ctx._ctxDe) return null;
  const ts = +ev.timeStamp, ahora = performance.now();
  if (!(ts > 0) || ahora - ts > 1000 || ts - ahora > 5) return null;
  return ctx._ctxDe(Math.min(ts, ahora));
}
/* Cuándo suena lo de un golpe (en segundos del contexto, desde `ahora`): a
   su distancia fija si aún se llega, o en cuanto se pueda. */
const midiGolpeDt = (golpe, ahora) => Math.max(MIDI_MARGEN_MINIMO, golpe + MIDI_MARGEN_ENTRADA - ahora);
/* ============================================================================
   MIDI · LAS NOTAS EN EL MOTOR (DAWning para Mac, fase 6y, 8-dic-2026;
   `claude/midi-nativo.md`, la C)
   Con la marca de cada golpe (arriba) una tecla suena a su distancia fija
   sólo si la página la ve a tiempo: con el hilo principal ocupado más que el
   margen, tarde. Con el motor nativo, ahora el motor lee CoreMIDI él mismo y
   toca las notas sin pasar por aquí (`_mac/motor/midi-nativo.js`): cada
   golpe, un bloque y la salida después de tocarlo, pase lo que pase en la
   página. La página sigue recibiendo cada mensaje por Web MIDI y hace todo
   lo demás —grabar, el MIDI Scout, la expresión, los mapeos, la cadena
   MIDI—: sólo deja de tocar ella las notas (y el pedal) que el motor ha
   dicho que toca (`midiNativo`), por entrada y por nodo.
   · Qué va al motor (las RUTAS, `midiNatRutas`): las entradas de Web MIDI
     que no son de una superficie (Launchpad, Push, Console 1…) ni MPE, a la
     pista que tocaría `midiAPista` —la armada o, si no, la seleccionada—,
     cuando su instrumento es uno de DAWning que entiende las notas del
     motor (`MIDI_NAT_INSTS`) y no lleva cadena MIDI ni es una Cadena. Lo
     que tiene un mapeo (MIDI · APRENDER) se queda aquí, y aprendiendo no va
     nada.
   · Cuándo: cada 300 ms y en cada Note-On se miran las rutas; si cambian,
     al motor. La respuesta dice cuáles toca ya; hasta que llega, las toca
     la página. Una nota se suelta por donde sonó.
   · Con Chrome, o con un addon de antes, nada cambia.
   ========================================================================== */
const MIDI_NAT_INSTS = new Set(['raids', 'surgeon', 'chompler', 'sampler', 'harmosc', 'texcel', 'mixtronium', 'tb303', 'ans58', 'fourms', 'elemental', 'modulor', 'bishop', 'obi', 'borg', 'padsoniq', 'choirucca', 'retrochips', 'cztop', 'oktowallet', 'morty']);
const MIDI_NAT = { ctx: null, clave: null, ok: new Set(), reloj: null };
function midiNatPuede() {
  return typeof ctx !== 'undefined' && !!ctx && !!ctx.__nativo && !!ctx.motorInfo && !!ctx.motorInfo.midiNativo && !ctx.motorInfo.offline
    && !!MIDI_ACC && typeof E !== 'undefined' && !!E && !!P;
}
function midiNatRutas() {
  const l = [];
  if (!midiNatPuede() || MAP_APRENDE) return l;
  const arm = P.tracks.find(x => x.arm && x.type === 'midi');
  const sel = P.tracks[V.selTrack];
  const t = arm || (sel && sel.type === 'midi' ? sel : null);
  if (!t || !t.inst || !MIDI_NAT_INSTS.has(t.inst.type)) return l;
  const h = E.nodes.get(t.id), n = h && h.inst && h.inst.node;
  if (!n || h.inst._midiOut || !(n instanceof NodoNativo) || !(n._id > 0) || n.context !== ctx) return l;
  if (vivoCadena(t).length || (h.inst.noteOnRama && rackMidiRamas(t, null, true))) return l;
  /* Lo que tiene un mapeo lo consume mapEntrada: no es una nota para la pista. */
  const excl = [];
  ((P && P.midiMap) || []).forEach(m => {
    if (m.tipo === 'nota') excl.push('n' + m.ch + ':' + m.num);
    else if (m.tipo === 'cc' && (m.num === 64 || m.num === 120 || m.num === 123)) excl.push('c' + m.ch + ':' + m.num);
  });
  MIDI_ACC.inputs.forEach(i => {
    if (i.state === 'disconnected') return;
    if (lpEsSuyo(i) || mcuEsSuya(i) || pushEsSuyo(i) || c1fEsSuya(i) || lcxEsSuya(i) || ddcEsSuyo(i)) return;
    if (mpeEntrada(i.id)) return;
    l.push({ fid: i.id, id: i.id, nombre: i.name || '', ch: -1, nodo: n._id, excl });
  });
  return l;
}
function midiNatMirar() {
  if (!midiNatPuede()) { if (MIDI_NAT.ctx) { MIDI_NAT.ctx = null; MIDI_NAT.clave = null; MIDI_NAT.ok = new Set(); } return; }
  if (MIDI_NAT.ctx !== ctx) { MIDI_NAT.ctx = ctx; MIDI_NAT.clave = null; MIDI_NAT.ok = new Set(); }
  let l; try { l = midiNatRutas(); } catch (e) { l = []; }
  const k = JSON.stringify(l);
  if (k === MIDI_NAT.clave) return;
  /* Sin rutas y sin haber mandado nunca ninguna: CoreMIDI, sin abrir. */
  if (MIDI_NAT.clave == null && !l.length) { MIDI_NAT.clave = k; return; }
  MIDI_NAT.clave = k;
  ctx._enviar({ o: 'midiRutas', l });
}
/* La respuesta del motor: lo que ya toca él. */
function midiNatLlega(c, m) {
  if (c !== ctx) return;
  MIDI_NAT.ok = new Set(m && m.ok ? (m.l || []).map(([fid, nodo]) => fid + '>' + nodo) : []);
  if (m && !m.ok && m.e) console.info('motor nativo · MIDI de entrada:', m.e);
}
/* ¿Toca el motor lo de esta entrada en este instrumento? `midiNatToca`
   mira antes si las rutas siguen (en cada Note-On). */
function midiNatEs(fid, h) {
  const n = h && h.inst && h.inst.node;
  return !!(MIDI_NAT.ok.size && n && MIDI_NAT.ctx === ctx && MIDI_NAT.ok.has(fid + '>' + n._id));
}
function midiNatToca(fid, h) {
  if (!MIDI_NAT.ctx && !midiNatPuede()) return false;
  midiNatMirar();
  return midiNatEs(fid, h);
}
MIDI_NAT.reloj = setInterval(() => { try { midiNatMirar(); } catch (e) { globalThis.calla?.(e) } }, 300);
/* ---------- la entrada de notas de un teclado ----------
   Vivía dentro del oído de `initMIDI` y se sacó aquí el 18-oct-2026 para que
   los pads del Push (ver PUSH) toquen por el MISMO camino que un teclado: a
   la pista armada o, si no hay, a la seleccionada, con el MIDI Monitor, la
   expresión y la grabación. `fid` dice de dónde viene —el id del puerto, o
   'push'—, que es parte de la clave de la voz viva. */
function midiAPista(fid, data, cuando) {
  const [st, d1, d2] = data, cmd = st & 0xf0, ch = st & 0x0f;
  const targets = P.tracks.filter(x => x.arm && x.type === 'midi');
  const t = targets[0] || (P.tracks[V.selTrack] && P.tracks[V.selTrack].type === 'midi' ? P.tracks[V.selTrack] : null);
  if (!t) return;
  if (!targets[0] && typeof natDirectas === 'function') natDirectas(t.id);   // (15-dic) la seleccionada, al paso mientras se toca (natDirectas)
  /* El mensaje de configuración MPE (RPN 6) no es de nadie más. */
  if (cmd === 0xB0 && (d1 === 101 || d1 === 100 || d1 === 6) && mpeRpn(fid, ch, d1, d2)) return;
  const mpe = mpeEntrada(fid) && ch !== 0;
  const h = E.nodes.get(t.id);
  /* La tecla viva de esta entrada, este canal y esta altura (ver abajo). */
  const vk = fid + '|' + ch + '|' + d1;
  if ((cmd === 0x90 || cmd === 0x80) && V.prTool === 'step') pasosMidi(d1, d2, cmd === 0x90 && d2 > 0);   // ENTRADA POR PASOS
  if (LZREC.size || LZSOB.ses.size || LZSOB.on) {
    const esOff = cmd === 0x80 || (cmd === 0x90 && d2 === 0);
    const L0 = esOff && h && h._live ? h._live.get(vk) : null;
    lzRecNota(t, data, cuando, L0 ? mpeDeVivo(L0.x) : undefined);   // grabando en un hueco del Lanzador
  }
  /* El MIDI Monitor ve el mensaje ENTERO, antes de que el resto lo
     interprete: presión, control y rueda de tono no los toca nadie más y
     hasta ahora se descartaban sin dejar rastro. */
  monEntrada(t, data, 'ext');
  if (!h || !h.inst) return;
  /* La voz viva se apuntaba solo por ALTURA. Dos Note-On de la misma nota
     antes de su Note-Off —o la misma tecla llegando por dos canales, o por
     dos teclados a la vez— pisaban la entrada anterior y su voz se quedaba
     sonando hasta pulsar Parar. La clave lleva ahora entrada, canal y
     altura, y un segundo Note-On sobre una voz que sigue viva la cierra
     antes de abrir la nueva. */
  if (cmd === 0x90 && d2 > 0) {
    h._live = h._live || new Map();
    const ant = h._live.get(vk);
    if (ant) vivoCerrarTecla(t, h, ant, 0, 0.004);
    /* `cuando`, la hora del contexto a la que tiene que sonar (Repeat); sin él,
       a su distancia fija del golpe (MIDI · LA MARCA DE CADA GOLPE) o, sin
       golpe, ya. */
    const golpe = cuando == null ? MIDI_GOLPE : null, ahora = ctx.currentTime;
    const dt = cuando != null ? Math.max(0, cuando - ahora) : golpe != null ? midiGolpeDt(golpe, ahora) : 0;
    /* Lo que se graba va donde se tocó. */
    const dRec = golpe != null ? golpe - ahora : dt;
    /* Con un ARPeg, un Chordie o un Pitch en la cadena, la tecla no va al
       instrumento: entra en la cadena (ver EL TECLADO POR LA CADENA MIDI) y
       suena lo que sale. Lo que se graba sigue siendo la tecla. */
    const viva = vivoCadena(t).length || (h.inst && h.inst.noteOnRama && rackMidiRamas(t, null, true)) ? vivoPulsar(t, h, d1, d2, dt) : null;
    const tOn = ahora + (golpe != null ? dt : Math.max(0.005, dt));
    /* (6y) Si la toca el motor (MIDI · LAS NOTAS EN EL MOTOR), aquí sólo se apunta. */
    const k = viva != null || midiNatToca(fid, h) ? null : h.inst.noteOn(tOn, d1, d2);
    // se apunta también la VUELTA del bucle: sin ella no se puede saber si
    // una nota que acaba «antes» de donde empezó ha cruzado el final
    /* `v`: la velocidad del golpe, que es la que se graba. `c0` y `bps`: dónde
       empieza la curva MPE que se grabe, en el reloj del contexto y en pulsos
       por segundo. */
    const L = { k, viva, v: d2, t: E.playing ? E.position() + dRec * tempoVigente(E.position()) / 60 : 0, pass: E ? E.pass : 0,
      c0: tOn, bps: tempoVigente(E.playing ? E.position() : 0) / 60 };
    h._live.set(vk, L);
    captOn(t, vk, d1, d2, L);          // CAPTURAR MIDI: lo tocado se apunta siempre
    /* MPE: el canal ya dijo su inflexión, su presión y su deslizamiento ANTES
       de la nota —así empieza un aparato MPE—, y eso es su arranque. */
    if (mpe) {
      const c = MPE_CANAL.get(fid + '|' + ch);
      if (c) MPE_K.forEach(kk => {
        if (c[kk] == null) return;
        if (k != null && h.inst.expr) h.inst.expr(tOn, k, kk, c[kk]);
        if (V.rec || LZREC.size || LZSOB.ses.size) mpeApuntar(L, kk, c[kk]);
      });
    }
  } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
    const L = h._live && h._live.get(vk);
    if (L && !L.suelta) {
      const golpe = cuando == null ? MIDI_GOLPE : null, ahora = ctx.currentTime;
      const dt = cuando != null ? Math.max(0, cuando - ahora) : golpe != null ? midiGolpeDt(golpe, ahora) : 0;
      const dRec = golpe != null ? golpe - ahora : dt;
      /* Con el pedal pisado la tecla se suelta pero la voz sigue: se cierra al
         levantar el pie (`sosVivo`). Lo que se graba es la tecla, como en un
         piano: el pedal va en su carril. */
      if (h._sosAbajo && !h.inst._midiOut) L.suelta = true;
      else { vivoCerrarTecla(t, h, L, dt, golpe != null ? MIDI_MARGEN_MINIMO : undefined); h._live.delete(vk); }
      /* Con la velocidad del golpe: se grababa la del Note-Off, que casi nunca trae (y salía 100). */
      if (V.rec && REC && E.playing) grabarNota(d1, L.v || d2, L, dRec ? E.position() + dRec * tempoVigente(E.position()) / 60 : null);
      captOff(t, vk, E.playing ? E.position() + dRec * tempoVigente(E.position()) / 60 : null, ahora + dt);   // CAPTURAR MIDI
      if (mpe && !h.inst.expr) mpePlegar(fid, h);
    }
  } else if (mpe && (cmd === 0xE0 || cmd === 0xD0 || (cmd === 0xB0 && d1 === 74))) {
    /* EXPRESIÓN POR NOTA: lo de un canal de nota va a las teclas vivas de ese
       canal. Un instrumento que no la entiende sólo se queda con la presión,
       plegada: la mayor de las teclas pulsadas, como presión de canal. La
       inflexión y el deslizamiento no le llegan, para que un dedo que se
       mueve no desafine ni le cambie el timbre a todas las voces. */
    const kk = cmd === 0xE0 ? 'b' : cmd === 0xD0 ? 'p' : 's';
    const v = cmd === 0xE0 ? (((d2 << 7) | d1) - 8192) / 8192 : (cmd === 0xD0 ? d1 : d2) / 127;
    const ck = fid + '|' + ch;
    const c = MPE_CANAL.get(ck) || {}; c[kk] = v; MPE_CANAL.set(ck, c);
    if (!h._live) return;
    const pre = ck + '|';
    const tt = MIDI_GOLPE != null ? ctx.currentTime + midiGolpeDt(MIDI_GOLPE, ctx.currentTime) : ctx.currentTime + 0.005;
    h._live.forEach((L, key) => {
      if (!key.startsWith(pre)) return;
      if (L.k != null && h.inst.expr) h.inst.expr(tt, L.k, kk, v);
      if (V.rec || LZREC.size || LZSOB.ses.size) mpeApuntar(L, kk, v);
    });
    if (!h.inst.expr && kk === 'p') mpePlegar(fid, h);
  } else if (cmd === 0xB0 && d1 === 64) {
    sosVivo(t, h, d2, midiNatEs(fid, h));            // el pedal de sostenido ((6y) al instrumento, del motor si toca él)
  } else if (h.inst.expresion && (cmd === 0xD0 || cmd === 0xE0 || (cmd === 0xB0 && (d1 === 1 || d1 === 11)))) {
    /* La expresión en vivo, para los instrumentos que la entienden —hoy,
       el Mixtronium, que se tocaba con la presión del dedo—: la presión de
       canal es la presión, la rueda es la rueda, el CC1 el vibrato y el
       CC11 la expresión. Los demás no tienen `expresion` y no ven nada. */
    if (cmd === 0xD0) h.inst.expresion('at', d1 / 127);
    else if (cmd === 0xE0) h.inst.expresion('bend', (((d2 << 7) | d1) - 8192) / 8192);
    else h.inst.expresion(d1 === 1 ? 'mod' : 'expr', d2 / 127);
  } else if (cmd === 0xB0 && (d1 === 120 || d1 === 123)) {
    /* All Sound Off / All Notes Off: el controlador dice explícitamente que
       suelta todo. Sin esto, un pánico del teclado dejaba sonando aquí lo
       que allí ya había callado. */
    if (h._live) {
      h._live.forEach((L, kk) => {
        if (kk.startsWith(fid + '|' + ch + '|')) {
          vivoCerrarTecla(t, h, L, 0);
          h._live.delete(kk);
        }
      });
    }
  }
}
/* EL PEDAL DE SOSTENIDO de un teclado (ver PEDAL DE SOSTENIDO en el motor):
   pisado, las teclas que se sueltan siguen sonando; al levantarlo, se cierran.
   A un aparato externo le llega el CC tal cual. Y como origen de modulación,
   a los instrumentos que lo usan. Grabando, va al carril del clip. */
function sosVivo(t, h, v, nat) {
  if (h.inst._midiOut) { try { h.inst.set('sus', v / 127); } catch (e) { globalThis.calla?.(e) } }
  else {
    if (!nat) instSostenido(h.inst, ctx, v / 127, null);
    h._sosAbajo = v >= 64;
    if (!h._sosAbajo && h._live) h._live.forEach((L, k) => { if (L.suelta) { vivoCerrarTecla(t, h, L, 0); h._live.delete(k); } });
  }
  if (V.rec && REC && E.playing) grabarSostenido(t, v);
}
/* El MPE PLEGADO, para un instrumento sin expresión por nota: la presión mayor
   de las teclas pulsadas desde esa entrada, como presión de canal, y cero al
   soltarlas todas. Es lo que hacía el Push 3 con los pads antes de que hubiera
   expresión por nota; ahora vale para cualquier entrada MPE. */
function mpePlegar(fid, h) {
  if (!h.inst.expresion) return;
  let m = 0;
  if (h._live) h._live.forEach((L, key) => {
    if (!key.startsWith(fid + '|')) return;
    const ch = key.split('|')[1], c = MPE_CANAL.get(fid + '|' + ch);
    if (c && c.p != null) m = Math.max(m, c.p);
  });
  if (h._mpePleg === m) return;
  h._mpePleg = m;
  h.inst.expresion('at', m);
}

/* ---------- MIDI externo ---------- */
async function initMIDI() {
  if (!navigator.requestMIDIAccess) return;
  try {
    const a = await navigator.requestMIDIAccess();
    MIDI_ACC = a;
    /* Que aparezca o se vaya un puerto se tiene que ver en la tira y en el
       menú, y que se vaya el que una pista usa tiene que callarla: se montan
       otra vez las pistas que tocan un aparato sin instrumento (UN CAMBIO, SU
       PISTA; antes, enchufar un controlador reconstruía el grafo entero). */
    a.onstatechange = () => { a.inputs.forEach(bind); if (typeof E !== 'undefined' && E) E.rehacer({ inst: P.tracks.filter(t => !t.inst && t.midiOut && t.midiOut.port).map(t => t.id) }); renderAll(); lpBuscar(); mcuBuscar(); pushBuscar(); c1fBuscar(); lcxBuscar(); ddcBuscar(); };
    const bind = i => i.onmidimessage = m => {
      const [st, d1, d2] = m.data, cmd = st & 0xf0;
      globalThis.despertarPintado?.(true);   // tocar un teclado es un gesto: fuera del reposo (ver EL REPOSO)
      /* El Launchpad tiene su propio oído (ver LAUNCHPAD): lo que se toca en
         él no es una nota para la pista armada ni un mando para el mapeo. */
      if (lpEsSuyo(i)) return;
      /* Y la Superficie de Control, el suyo (ver SUPERFICIE DE CONTROL). */
      if (mcuEsSuya(i)) return;
      /* Y el Push, el suyo (ver PUSH). */
      if (pushEsSuyo(i)) return;
      /* Y la Console 1 Fader, el suyo (ver «SUPERFICIE DE CONTROL · Console 1 Fader»). */
      if (c1fEsSuya(i)) return;
      /* Y el Launch Control, el suyo (ver «SUPERFICIE DE CONTROL · Novation Launch Control»). */
      if (lcxEsSuya(i)) return;
      /* Y el On-Screen Display de Softube, el suyo (ver «EL ON-SCREEN DISPLAY DE SOFTUBE»). */
      if (ddcEsSuyo(i)) return;
      /* Los mensajes de sistema en tiempo real —reloj, Start, Stop, Continue—
         y la posición de canción son del RELOJ y no de ninguna pista: a 24
         por pulso, dejarlos pasar llenaba el MIDI Monitor de ticks. */
      if (st >= 0xF8 || st === 0xF2) { midiClockEntrada(i, m.data, m.timeStamp || performance.now()); return; }
      /* Los mapeos personalizados van ANTES que las notas y CONSUMEN el
         mensaje: un mando asignado al volumen deja de ser una nota para la
         pista armada. Al revés —notas primero— un teclado mapeado disparaba
         el instrumento además de mover el parámetro. */
      if (mapEntrada(st, d1, d2)) return;
      /* La hora a la que se tocó (MIDI · LA MARCA DE CADA GOLPE). */
      MIDI_GOLPE = midiGolpe(m);
      try { midiAPista(i.id, m.data); } finally { MIDI_GOLPE = null; }
    };
    a.inputs.forEach(bind);
    if (a.inputs.size) toast(a.inputs.size + ' entrada(s) MIDI conectada(s)');
    renderAll();
    lpBuscar();
    mcuBuscar();
    pushBuscar();
    c1fBuscar();
    lcxBuscar();
    ddcBuscar();
  } catch (e) { globalThis.calla?.(e) }
}

})(); // ── fin de los nombres propios
