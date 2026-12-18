/* ============================ ABLETON LINK ============================
   El tempo, la fase y el arranque compartidos con Ableton Live y con cualquier
   aplicación con Link de la red (21-oct-2026). Lord Labsubs pasó el repositorio
   de Ableton Link y preguntó si cabía en DAWning; «Puedes comenzar con la
   primera fase»: tempo, fase y Arrancar/Parar con la sesión.
   UNA PÁGINA NO PUEDE HABLAR LINK: se encuentra con los demás por UDP
   multicast, y un navegador no abre sockets UDP. Lo habla el programa de
   Ableton para Mac (1.3, con aalink), y aquí se le habla por su WebSocket.
   LAS CUENTAS. El programa manda cada 100 ms el pulso de Link `b` en el
   instante `h` de SU reloj, en microsegundos; con `lr` se mide la diferencia
   entre ese reloj y `performance.now()` —la ida y vuelta más corta de las
   últimas cuarenta, porque una vuelta larga es una medida mala—, y con eso
   se sabe qué pulso de Link es en cualquier instante de esta página.
   Lo que se compara es lo que SUENA: el instante del contexto `c` sale por el
   altavoz en `midiMarca(ctx, c)`, que ya cuenta la latencia de salida y la de
   la compensación de latencia —como pide Ableton: «add the output latency»—.
   UNIDADES: Link cuenta negras y DAWning pulsos del compás (un 6/8 son seis
   corcheas), así que todo lo que cruza pasa por f = 4/d, como el DAWproject.
   El quantum de Link es el compás de donde está el cabezal: n·f negras.
   EL TEMPO es de todos: si cambia la sesión, DAWning lo sigue por el camino
   del reloj MIDI esclavo (`midiClockPonerTempo`, que reancla sin saltos); si
   cambia DAWning —el campo, un punto del mapa de tempo al cruzarlo—, se le
   manda a la sesión. Al entrar en una sesión con gente, manda la sesión.
   LA FASE. Al arrancar, DAWning espera al punto en que la fase de la sesión
   —el pulso de Link dentro del compás— es la del cabezal dentro del suyo, como
   Live con Link. Sonando, cada 50 ms se mide el desfase entre lo que suena y la
   sesión; si pasa de 4 ms tres veces seguidas y las tres lecturas coinciden a
   menos de 2 ms, el motor reancla corrido ese desfase (`E.reanclar(salto)`).
   Que coincidan es lo que evita corregir a mitad de un atasco del audio —el
   contexto parado y el reloj del sistema siguiendo—: mientras dura, el desfase
   crece lectura a lectura, y saltar entonces deja la música corrida lo que el
   atasco dure después. Con el mismo tempo, la única deriva es la del
   reloj de la tarjeta contra el del sistema: una corrección cada muchos
   minutos, o al cambiar el tempo, o cuando entra en la sesión alguien con otra
   fase. Reanclar replanifica, como un cambio de tempo sonando.
   El bucle no se le cuenta a Link: la fase sigue al tiempo que pasa, no a la
   posición, y `linkReanclado()` descuenta las vueltas que da el motor.
   El ajuste es de la máquina, como el reloj MIDI, y vive en localStorage. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { linkMandar, linkUsar, linkSS, linkEncender, linkArrancar, linkMensaje, linkTic, linkAdoptar, linkMandarTempo, linkTempoTic, linkT0, linkArrancado, linkParado, linkReanclado, linkMenu });
Object.defineProperties(globalThis, { LINK: { get: () => LINK, enumerable: true, configurable: true }, linkF: { get: () => linkF, enumerable: true, configurable: true }, linkCabezal: { get: () => linkCabezal, enumerable: true, configurable: true }, linkListo: { get: () => linkListo, enumerable: true, configurable: true }, linkHost: { get: () => linkHost, enumerable: true, configurable: true }, linkPulsoEn: { get: () => linkPulsoEn, enumerable: true, configurable: true }, linkPulsoSuena: { get: () => linkPulsoSuena, enumerable: true, configurable: true }, linkEnvolver: { get: () => linkEnvolver, enumerable: true, configurable: true } });
const LINK = {
  quiere: false, ss: true,       // lo que eligió el usuario (localStorage)
  on: false, est: null,          // dentro de la sesión, y la última foto del programa
  off: null, mu: [],             // reloj de Link − performance.now(), en ms, y sus medidas
  tempoVisto: null, envios: [], tdRef: null, envT: 0,
  jugVisto: null, jugMio: null, jugT: 0, remoto: false,
  k: null, f: 1, q: 4, desde: 0, mal: 0, ultimas: [], ultSalto: 0, err: null, saltos: 0,
  pingT: 0, reconT: 0, peersAviso: null, timer: null
};
try { const g = JSON.parse(localStorage.getItem('dawning.link') || '{}'); LINK.quiere = !!g.on; LINK.ss = g.ss !== false; } catch (e) { globalThis.calla?.(e) }
function linkGuardar() { try { localStorage.setItem('dawning.link', JSON.stringify({ on: LINK.quiere, ss: LINK.ss })); } catch (e) { globalThis.calla?.(e) } }
const LINK_UMBRAL = 0.004;       // s: el desfase que se corrige
const linkF = b => 4 / (barraEn(b).d || 4);
const linkQ = b => barraEn(b).n * linkF(b);
const linkCabezal = () => E && E.playing ? E.position() : ((E && E.startBeat) || 0);
function linkMandar(m) { if (ablVivo()) { try { ABL.ws.send(JSON.stringify(m)); } catch (e) { globalThis.calla?.(e) } } }
/* ¿Se puede contar con Link? Dentro, con una foto y con el reloj medido. */
const linkListo = () => !!(LINK.on && LINK.est && LINK.est.on && LINK.off != null && ablVivo());
const linkHost = pms => (pms + LINK.off) * 1000;
const linkPulsoEn = h => LINK.est.b + (h - LINK.est.h) * LINK.est.bpm / 6e7;
/* El pulso de Link en el instante en que SUENA el instante `c` del contexto. */
const linkPulsoSuena = c => linkPulsoEn(linkHost(midiMarca(ctx, c)));
const linkEnvolver = (x, q) => ((x % q) + q * 1.5) % q - q / 2;

/* Encender y apagar, desde el menú Tiempo. */
async function linkUsar(on) {
  if (on) {
    if (!(await ablListo())) return;
    if (!ABL.est.link) {
      toast(T('Hay una versión nueva del programa: vuelve a pasar el instalador.'), 6000);
      ablDialogo('instalar');
      return;
    }
    if (MIDI_CLK.modo === 'slave') { midiClockPoner('off'); toast(T('Reloj MIDI esclavo apagado: el tempo lo lleva Ableton Link')); }
    LINK.quiere = true; linkGuardar(); linkEncender();
  } else {
    LINK.quiere = false; linkGuardar(); linkApagar();
    toast(T('Ableton Link apagado'));
  }
}
function linkSS(on) {
  LINK.ss = on; linkGuardar();
  LINK.jugVisto = null;
  if (LINK.on) linkMandar({ t: 'link_ss', on });
}
function linkEncender() {
  const b = linkCabezal();
  Object.assign(LINK, { on: true, est: null, off: null, mu: [], tempoVisto: null, envios: [], tdRef: null,
    jugVisto: null, jugMio: null, k: null, mal: 0, err: null, peersAviso: null, pingT: 0 });
  linkMandar({ t: 'link_on', on: true, bpm: tempoVigente(b) * linkF(b), q: linkQ(b), ss: LINK.ss });
  for (let i = 0; i < 8; i++) setTimeout(() => linkMandar({ t: 'lr', a: performance.now() }), i * 15);
  if (!LINK.timer) LINK.timer = setInterval(linkTic, 50);
}
function linkApagar() {
  if (LINK.on) linkMandar({ t: 'link_on', on: false });
  clearInterval(LINK.timer); LINK.timer = null;
  Object.assign(LINK, { on: false, est: null, k: null, err: null });
}
/* Al arrancar DAWning: si la última vez quedó encendido y el programa ya se ha
   visto en este ordenador, se vuelve a entrar sin preguntar. Sin el programa no
   se le busca (cada WebSocket fallido es un error en la consola). */
function linkArrancar() {
  if (!LINK.quiere || !ablConocido()) return;
  ablConectar(1500).then(ok => { if (ok && ABL.est && ABL.est.link && LINK.quiere && !LINK.on) linkEncender(); });
}

/* Lo que llega del programa (lo reparte `ablMensaje`). */
function linkMensaje(m) {
  if (m.t === 'lr') {
    if (m.h == null || m.a == null) return;
    const ahora = performance.now(), rtt = ahora - m.a;
    LINK.mu.push({ rtt, off: m.h / 1000 - (m.a + ahora) / 2 });
    if (LINK.mu.length > 40) LINK.mu.shift();
    LINK.off = LINK.mu.reduce((x, y) => y.rtt < x.rtt ? y : x).off;
    return;
  }
  if (!LINK.on) return;
  if (!m.on) { LINK.est = null; return; }
  LINK.est = m; m.rx = performance.now();
  if (LINK.peersAviso !== m.peers) {
    if (LINK.peersAviso != null || m.peers) toast(T('Ableton Link') + ' · ' + m.peers + ' ' + T(m.peers === 1 ? 'participante' : 'participantes'));
    LINK.peersAviso = m.peers;
  }
}

/* Cada 50 ms mientras está encendido. */
function linkTic() {
  if (!LINK.on) return;
  const ahora = performance.now();
  if (!ablVivo()) {
    /* Se ha ido el programa —se ha reiniciado, o el Mac ha dormido—: se le
       vuelve a buscar cada tres segundos, y al volver se entra otra vez. */
    LINK.est = null;
    if (ahora - LINK.reconT > 3000) {
      LINK.reconT = ahora;
      ablConectar(800).then(ok => { if (ok && LINK.on && ABL.est && ABL.est.link) linkEncender(); });
    }
    return;
  }
  if (ahora - LINK.pingT > 250) { LINK.pingT = ahora; linkMandar({ t: 'lr', a: ahora }); }
  const e = LINK.est;
  if (!e || !e.on || LINK.off == null || !E) return;
  const b = linkCabezal(), f = linkF(b), q = linkQ(b);
  if (Math.abs(q - e.q) > 1e-6) { linkMandar({ t: 'link_q', q }); e.q = q; }
  linkTempoTic(b, f, e, ahora);
  linkJugarTic(e);
  if (E.playing) linkFaseTic(e);
}

/* ---- EL TEMPO ---- */
function linkAdoptar(bpmQ, b, f) {
  midiClockPonerTempo(bpmQ / f);
  LINK.tdRef = tempoVigente(linkCabezal()) * f;
}
/* Lo mandado vuelve en las fotos siguientes, y puede volver TARDE: con dos
   cambios seguidos, la foto con el primero llega después de mandar el segundo.
   Por eso se recuerda todo lo mandado en los dos últimos segundos, y una foto
   con uno de esos tempos es un eco, no un cambio de la sesión. */
function linkMandarTempo(td, ahora) {
  linkMandar({ t: 'link_tempo', bpm: td });
  LINK.envios.push({ bpm: td, t: ahora }); LINK.tdRef = td; LINK.envT = ahora;
}
function linkTempoTic(b, f, e, ahora) {
  const td = tempoVigente(b) * f;
  LINK.envios = LINK.envios.filter(x => ahora - x.t < 2000);
  if (LINK.tempoVisto == null) {
    LINK.tempoVisto = e.bpm;
    if (Math.abs(td - e.bpm) > 0.005) {
      if (e.peers > 0) linkAdoptar(e.bpm, b, f);      // al entrar, manda la sesión
      else linkMandarTempo(td, ahora);
    }
    if (LINK.tdRef == null) LINK.tdRef = tempoVigente(linkCabezal()) * f;
    return;
  }
  if (Math.abs(e.bpm - LINK.tempoVisto) > 1e-4) {
    LINK.tempoVisto = e.bpm;
    const eco = LINK.envios.some(x => Math.abs(e.bpm - x.bpm) < 0.005);
    if (!eco && Math.abs(td - e.bpm) > 0.005) { LINK.envios = []; linkAdoptar(e.bpm, b, f); }
    return;
  }
  /* DAWning ha cambiado de tempo por su cuenta: el campo, el mapa de tempo. */
  if (LINK.tdRef != null && Math.abs(td - LINK.tdRef) > 0.005 && ahora - LINK.envT > 40) linkMandarTempo(td, ahora);
}

/* ---- ARRANCAR Y PARAR CON LA SESIÓN ---- */
function linkJugarTic(e) {
  if (!LINK.ss) return;
  if (LINK.jugVisto == null) { LINK.jugVisto = e.playing; return; }
  if (e.playing === LINK.jugVisto) return;
  LINK.jugVisto = e.playing;
  /* Lo que acaba de mandar DAWning vuelve como eco: no se contesta. */
  if (LINK.jugMio === e.playing && performance.now() - LINK.jugT < 2000) { LINK.jugMio = null; return; }
  LINK.jugMio = null;
  LINK.remoto = true;
  try {
    if (e.playing && !E.playing) play();
    else if (!e.playing && E.playing) stop();
  } finally { LINK.remoto = false; }
}
/* El instante del contexto en que arrancar desde `from` para caer en fase con
   la sesión: el primero, a partir de ahora más 80 ms, en que el pulso de Link
   dentro del compás es el del cabezal dentro del suyo. Solo en la sesión no se
   espera: se arranca ya y se le pide a Link que su compás caiga ahí. */
function linkT0(from) {
  LINK.k = null;
  if (!linkListo()) return undefined;
  const e = LINK.est, f = linkF(from), q = linkQ(from);
  const ph = ((barraEn(from).pulso * f) % q + q) % q;
  const c0 = ctx.currentTime + 0.08;
  const L0 = linkPulsoSuena(c0);
  LINK.f = f; LINK.q = q; LINK.k = ph - f * from;
  if (!e.peers) {
    LINK.pedir = { h: linkHost(midiMarca(ctx, c0)), b: L0 + linkEnvolver(ph - L0, q) };
    return c0;
  }
  LINK.pedir = null;
  const d = ((ph - L0) % q + q) % q;
  return c0 + d * 60 / e.bpm;
}
/* Detrás de `E.play`: avisar a la sesión de que DAWning arranca, y desde
   cuándo contar la fase (antes de que llegue una foto nueva, si se le ha
   pedido a Link que mueva su compás, la vieja miente). */
function linkArrancado() {
  if (LINK.k == null) return;
  LINK.desde = performance.now() + (LINK.pedir ? 250 : 0);
  LINK.mal = 0; LINK.err = null; LINK.ultimas = [];
  const avisar = LINK.ss && !LINK.remoto;
  if (avisar || LINK.pedir) {
    const m = LINK.pedir ? { t: 'link_jugar', h: LINK.pedir.h, b: LINK.pedir.b }
      : { t: 'link_jugar', h: linkHost(midiMarca(ctx, E.t0)), b: linkPulsoSuena(E.t0) };
    if (avisar) m.on = true;
    linkMandar(m);
  }
  if (avisar) { LINK.jugMio = true; LINK.jugT = performance.now(); }
  LINK.pedir = null;
}
function linkParado() {
  LINK.k = null; LINK.err = null;
  if (!LINK.on || !LINK.ss || LINK.remoto) return;
  linkMandar({ t: 'link_jugar', on: false });
  LINK.jugMio = false; LINK.jugT = performance.now();
}

/* ---- LA FASE, sonando ---- */
function linkFaseTic(e) {
  if (LINK.k == null || performance.now() < LINK.desde || e.rx < LINK.desde) return;
  const lb = E.linearBeat();
  if (lb < 0) return;                        // todavía esperando a su compás
  const c = ctx.currentTime;
  const u = E.startBeat + lb;
  const err = linkEnvolver(linkPulsoSuena(c) - LINK.f * u - LINK.k, LINK.q);
  LINK.err = err * 60 / e.bpm;
  const us = LINK.ultimas;
  us.push(err); if (us.length > 3) us.shift();
  if (Math.abs(LINK.err) <= LINK_UMBRAL) { LINK.mal = 0; return; }
  LINK.mal++;
  if (us.length < 3 || performance.now() - LINK.ultSalto < 300) return;
  const ord = us.slice().sort((x, y) => x - y);
  if ((ord[2] - ord[0]) * 60 / e.bpm > 0.002 || ord.some(x => Math.abs(x * 60 / e.bpm) <= LINK_UMBRAL)) return;
  LINK.mal = 0; LINK.ultimas = []; LINK.ultSalto = performance.now(); LINK.saltos++;
  E.reanclar(ord[1] / LINK.f);
}
/* Lo llama `reanclar()`: lo que el motor se ha movido sin que haya pasado
   tiempo —una vuelta del bucle— no es desfase. */
function linkReanclado(w) { if (LINK.k != null) LINK.k -= LINK.f * w; }

/* El bloque del menú Tiempo. */
function linkMenu() {
  const it = ['-', 'Ableton Link'];
  it.push([(LINK.quiere ? '● ' : '   ') + T('Sincronizar con Ableton Link'), () => linkUsar(!LINK.quiere)]);
  it.push([(LINK.ss ? '● ' : '   ') + T('Arrancar y parar con la sesión'), () => linkSS(!LINK.ss)]);
  if (LINK.quiere) {
    const e = LINK.est;
    it.push('   ' + (!ablVivo() ? laiTL('esperando a Ableton para Mac…') : !e || !e.on ? T('entrando en la sesión…')
      : e.peers + ' ' + T(e.peers === 1 ? 'participante' : 'participantes') + ' · ' + e.bpm.toFixed(2) + ' BPM'));
  }
  return it;
}

})(); // ── fin de los nombres propios
