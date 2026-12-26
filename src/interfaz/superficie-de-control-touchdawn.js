/* ============================================================================
   SUPERFICIE DE CONTROL · TouchDAWn
   La superficie de control táctil de DAWning para el iPad y el iPhone, pedida
   por Lord Labsubs el 15-nov-2026: «similar a Conductr, 7III Top o Touchable
   Pro», alojada en Netlify, con el aspecto de DAWning, por wifi, USB o
   Bluetooth MIDI, en el menú de las superficies de control y con un acceso
   desde DAWning al sitio y a las instrucciones para dejarla en la pantalla de
   inicio. La aplicación vive aparte, en la carpeta `touchdawn/` del proyecto
   (una página, su service worker y una función de Netlify); esto es el lado de
   DAWning.

   POR WIFI va por un canal de datos de WebRTC, directo entre el Mac y el iPad
   por la red de casa. Una página no puede ser un servidor y Safari no deja que
   una página HTTPS hable con un WebSocket sin cifrar de la red local, así que
   lo que pasa por internet es SÓLO el saludo: DAWning deja su OFERTA en
   `<sitio>/api/senal` con un código de seis letras de un solo uso (`TD_AJ.sala`;
   ver TOUCHDAWN · EMPAREJAR, más abajo), o en la «casa» de los aparatos ya
   emparejados, que firman su respuesta. El iPad la
   lee y deja su RESPUESTA, y DAWning la recoge. Desde ahí, nada sale de casa.
   Esperando, DAWning pregunta cada dos segundos durante cinco minutos y luego
   cada quince, hasta una hora; después se para (`pausa`) y vuelve a esperar al
   abrir el diálogo. Así una ventana olvidada no gasta las peticiones del sitio.
   POR MIDI no hay nada que hacer aquí: TouchDAWn habla Mackie Control y lo
   atiende la Superficie de Control de siempre (ver «SUPERFICIE DE CONTROL ·
   Mackie Control Universal»). Lo único nuevo es que una nota por un canal que
   no sea el 1 —una MCU nunca las manda— es el teclado de TouchDAWn y va a la
   pista (ver `mcuEntrada`). Safari no tiene Web MIDI: por MIDI hace falta un
   navegador de iOS que lo tenga, y la guía y las instrucciones lo dicen.

   EL PROTOCOLO, en JSON por el canal:
     DAWning → TouchDAWn
       hola   {idioma}                      al abrirse
       tema   {vars}                        los tokens del tema puesto, al abrirse y al cambiar
       apar   {mando, fader, tiras}         Apariencia ▸ Estilo de mandos, Estilo de faders y
                                            Tiras del mezclador, con la clave de cada uno
       mezcla {canales, transp, tocar, marcas}   pistas, retornos, VCA y máster, en n01
       niv    {d: [[id, n01, l01, r01]], pos, bpm}   medidores (el mayor, izquierda y
                                            derecha) y reloj, quince veces por segundo
       lanz   {escenas, pistas}             el Lanzador con lo que suena y lo que espera
       dev    {ref, canal, lista, sel, mandos}  los dispositivos del canal elegido
       dusk, dke, onda, dkn, dkh   el disco de DUSKing (ver DUSKING · EN TOUCHDAWN)
     TouchDAWn → DAWning
       p {canal, k, v}   un carril (vol, pan, d:<id>:<mando>) en n01 → `mapPonerParam`
       fin               se suelta el dedo: cierra el gesto del deshacer
       b {canal, que}    mute, solo, arm → `mapPonerBoton`
       a {que}           play, stop, rec, loop, metro → `mapPonerAccion`
       sel {canal} · dev {id} · lz {pista, s} · lzp {pista} · esc {i} · lzt · lzv
       n {d: [st, d1, d2]}   una nota del teclado → `midiAPista('touchdawn', …)`
       ver {v}           la vista que se mira: los medidores de DUSKing sólo se
                         mandan con la suya delante
       dk {q, …}         lo que se toca en la vista de DUSKing
   Todo entra por las MISMAS puertas que el mapeo MIDI y la Superficie de
   Control: se ve en la pantalla, se graba con la automatización armada y se
   deshace con ⌘Z, un gesto cada vez.

   LA CONEXIÓN ES UNA, y la lleva DAWning. Si sólo está abierto DUSKing, la
   lleva él: esta misma parte corre en su ventana y manda nada más que el disco.
   Quién la lleva en cada momento lo decide DUSKING · EN TOUCHDAWN.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { tdGuardar, tdArrancar, tdUsar, tdCanales, tdDispositivo, tdItemsMenu, tdQr, tdOlvidar, tdDialogo });
Object.defineProperties(globalThis, { TD_AJ: { get: () => TD_AJ, set: v => { TD_AJ = v; }, enumerable: true, configurable: true }, TD: { get: () => TD, enumerable: true, configurable: true }, tdEnlace: { get: () => tdEnlace, enumerable: true, configurable: true } });
const TD_URL_FAB = 'https://touchdawn.netlify.app';
const TD_ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';     // sin I, O, 0 ni 1
const TD_SALA = /^[A-Z2-9]{6}$/;
const TD_ESPERA_RAPIDA = 5 * 60 * 1000, TD_ESPERA_MAX = 60 * 60 * 1000, TD_REFRESCO = 10 * 60 * 1000;
const TD_MARCAS = [6, 0, -6, -12, -24, -48];
/* Los tokens del tema que se le pasan: los que usa su hoja de estilo. */
const TD_TOKENS = ['--n0', '--n1', '--n2', '--n3', '--n4', '--n5', '--n6', '--n7', '--n8', '--n9', '--bisel', '--ink', '--ink-med', '--ink-dim', '--ink-faint',
  '--panel', '--panel-hi', '--panel-lo', '--line', '--line-soft', '--amber', '--amber-hi', '--amber-lo', '--amber-tx', '--aviso', '--cyan', '--cyan-hi', '--cyan-lo',
  '--red', '--red-hi', '--red-lo', '--verde', '--acid', '--fam-fx', '--fam-inst', '--fam-midi', '--sobre-acento', '--glow-amber', '--glow-red', '--sombra-2',
  /* los de los estilos de mandos y faders y los de las tiras del color de la pista */
  '--knob-trk', '--knob-cuerpo', '--knob-moleteado', '--knob-falda', '--knob-falda-filete', '--knob-raya',
  '--fdc-canal', '--fdc-filete', '--fdc-apagado', '--tira-lavado', '--sobre-pista',
  /* el RELIEVE de mandos y faders (20-dic-2026): Atari y Amiga los apagan */
  '--rl-op', '--rl-sombra', '--rl-luz', '--rl-luz-2'];
let TD_AJ = { on: false, sala: '', url: TD_URL_FAB, casa: '', aparatos: [] };
/* Lo guardado, que es de los dos programas: se vuelve a leer al tomar la conexión.
   El código no se guarda (TOUCHDAWN · EMPAREJAR): se queda el de esta ventana. */
function tdLeer() {
  const sala = TD_AJ.sala;
  try { Object.assign(TD_AJ, JSON.parse(localStorage.getItem('dawning.touchdawn') || '{}')); } catch (e) { globalThis.calla?.(e) }
  TD_AJ.sala = sala;
  if (!Array.isArray(TD_AJ.aparatos)) TD_AJ.aparatos = [];
  TD_AJ.aparatos = TD_AJ.aparatos.filter(a => a && typeof a.id === 'string' && typeof a.llave === 'string');
  if (!TD_SALA.test(TD_AJ.casa || '')) TD_AJ.casa = '';
}
tdLeer();
/* `estado`: apagado · prepara · espera (oferta puesta) · conecta (respuesta
   recibida) · pausa (dejó de preguntar) · conectado · error */
/* `n` numera las ofertas, y la de DUSKing empieza lejos: el iPad no contesta dos
   veces seguidas la del mismo número, y al pasar la conexión de uno a otro
   coincidirían. `con` cuenta las conexiones y `ve` es la vista de TouchDAWn. */
const TD = { pc: null, dc: null, n: DUSK ? 500000 : 0, con: 0, ve: '',
  mandar: o => tdMandar(o), siCambia: (k, o) => tdMandarSiCambia(k, o), conectado: () => tdConectado(), leer: () => tdLeer(), cerrar: () => tdCerrar(), ofrecer: () => tdOfrecer(), borrar: () => tdBorrarSalas(TD_AJ.sala), estado: 'apagado', error: '', sondeo: 0, desde: 0, puesta: 0, firmas: {}, dev: null, tic: 0, vivas: new Set(), sec: 'conectar', nuevo: null, ap: null, conId: null };

function tdGuardar() { try { localStorage.setItem('dawning.touchdawn', JSON.stringify({ on: TD_AJ.on, url: TD_AJ.url, casa: TD_AJ.casa, aparatos: TD_AJ.aparatos })); } catch (e) { globalThis.calla?.(e) } }
function tdNuevaSala() {
  const r = crypto.getRandomValues(new Uint8Array(6));
  let s = ''; r.forEach(x => { s += TD_ALFABETO[x & 31]; });
  return s;
}
const tdSitio = () => String(TD_AJ.url || TD_URL_FAB).trim().replace(/\/+$/, '');
const tdEnlace = () => tdSitio() + '/?sala=' + TD_AJ.sala;
async function tdSenal(metodo, q, cuerpo) {
  const r = await fetch(tdSitio() + '/api/senal' + (q ? '?' + q : ''), {
    method: metodo, cache: 'no-store',
    headers: cuerpo ? { 'Content-Type': 'text/plain' } : undefined,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const tdConectado = () => !!(TD.dc && TD.dc.readyState === 'open');

function tdArrancar() { if (TD_AJ.on) { if (!TD_SALA.test(TD_AJ.sala)) TD_AJ.sala = tdNuevaSala(); tdOfrecer(); } }
function tdUsar(on) {
  TD_AJ.on = !!on;
  if (on && !TD_SALA.test(TD_AJ.sala)) TD_AJ.sala = tdNuevaSala();
  tdGuardar();
  if (on) { tdOfrecer(); tdDialogo(); }
  else tdApagar();
}
function tdApagar() {
  const sala = TD_AJ.sala, hab = tdConectado();
  tdCerrar();
  TD.estado = 'apagado';
  tdBorrarSalas(sala);
  if (hab) toast(T('TouchDAWn desconectado'));
  tdRepintar();
}
function tdCerrar() {
  clearTimeout(TD.sondeo); TD.sondeo = 0;
  tdSoltarNotas();
  const dc = TD.dc, pc = TD.pc;
  TD.dc = TD.pc = null;
  if (dc) { dc.onclose = dc.onmessage = null; try { dc.close(); } catch (e) { globalThis.calla?.(e) } }
  if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { globalThis.calla?.(e) } }
}
function tdNuevoCodigo() {
  const vieja = TD_AJ.sala;
  TD_AJ.sala = tdNuevaSala(); tdGuardar();
  if (TD_SALA.test(vieja)) tdSenal('DELETE', 'sala=' + vieja).catch(e => { globalThis.calla?.(e) });
  if (TD_AJ.on) tdOfrecer(); else tdRepintar();
}

/* La oferta: un canal de datos y la descripción entera, con sus candidatos
   (sin goteo: el iPad la lee de una vez). `seguir` conserva la hora a la que
   se empezó a esperar: refrescar una oferta antes de que caduque no alarga
   la espera. */
async function tdOfrecer(seguir) {
  tdCerrar();
  if (!TD_AJ.on) return;
  if (typeof RTCPeerConnection === 'undefined') { TD.estado = 'error'; TD.error = T('Este navegador no tiene WebRTC'); tdRepintar(); return; }
  if (!seguir) TD.desde = Date.now();
  TD.estado = 'prepara'; TD.error = ''; tdRepintar();
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  const dc = pc.createDataChannel('touchdawn', { ordered: true });
  TD.pc = pc;
  const n = ++TD.n;
  dc.onopen = () => { if (TD.pc === pc) tdAbierto(dc); };
  dc.onmessage = e => tdLlega(e.data);
  dc.onclose = () => { if (TD.dc === dc) tdPerdido(); };
  pc.onconnectionstatechange = () => { if (TD.pc === pc && pc.connectionState === 'failed') tdPerdido(); };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(res, 2500);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
    if (TD.pc !== pc) return;
    await tdSenal('POST', '', { sala: TD_AJ.sala, tipo: 'oferta', sdp: pc.localDescription.sdp, n });
    /* La misma oferta en la casa, para los aparatos emparejados. */
    if (tdHayAparatos()) await tdSenal('POST', '', { sala: TD_AJ.casa, tipo: 'oferta', sdp: pc.localDescription.sdp, n });
  } catch (e) {
    if (TD.pc !== pc) return;
    TD.estado = 'error';
    TD.error = T('No se llega a {x}').replace('{x}', tdSitio());
    tdRepintar();
    TD.sondeo = setTimeout(() => tdOfrecer(true), 15000);
    return;
  }
  if (TD.pc !== pc) return;
  TD.estado = 'espera'; TD.puesta = Date.now();
  tdRepintar();
  tdEsperar(pc, n);
}
async function tdEsperar(pc, n) {
  if (TD.pc !== pc || TD.dc) return;
  const t = Date.now() - TD.desde;
  if (t > TD_ESPERA_MAX) { TD.estado = 'pausa'; tdRepintar(); return; }
  if (Date.now() - TD.puesta > TD_REFRESCO) { tdOfrecer(true); return; }
  let r = null, rc = null;
  try { r = await tdSenal('GET', 'sala=' + TD_AJ.sala + '&tipo=respuesta'); } catch (e) { globalThis.calla?.(e) }
  if (tdHayAparatos()) { try { rc = await tdSenal('GET', 'sala=' + TD_AJ.casa + '&tipo=respuesta'); } catch (e) { globalThis.calla?.(e) } }
  if (TD.pc !== pc || TD.dc) return;
  /* Primero los emparejados, con su firma; después, quien llegue con el
     código, si se le deja entrar (ver TOUCHDAWN · EMPAREJAR). */
  let entra = null;
  const oc = rc && rc.n === n ? tdRespuesta(rc) : null;
  if (oc) {
    const ap = await tdComprobar(oc, pc.localDescription.sdp);
    if (TD.pc !== pc || TD.dc) return;
    if (ap) entra = { sdp: oc.sdp, ap };
  }
  const o = !entra && r && r.n === n ? tdRespuesta(r) : null;
  if (o) {
    const si = await tdPreguntar(o.nombre);
    if (TD.pc !== pc || TD.dc) return;
    if (!si) { tdNuevoCodigo(); return; }     // el código que se usó ya no vale
    entra = { sdp: o.sdp, nuevo: { nombre: tdNombre(o.nombre) } };
  }
  if (entra) {
    TD.ap = entra.ap || null; TD.nuevo = entra.nuevo || null;
    try { await pc.setRemoteDescription({ type: 'answer', sdp: entra.sdp }); }
    catch (e) { tdOfrecer(true); return; }
    TD.estado = 'conecta'; tdRepintar();
    /* Si el canal no se abre en veinte segundos, otra oferta. */
    TD.sondeo = setTimeout(() => { if (TD.pc === pc && !tdConectado()) tdOfrecer(true); }, 20000);
    return;
  }
  TD.sondeo = setTimeout(() => tdEsperar(pc, n), t < TD_ESPERA_RAPIDA ? 2000 : 15000);
}
/* Volver a esperar: lo hacen el diálogo al abrirse y el menú. */
function tdDespertar() {
  if (!TD_AJ.on || tdConectado()) return;
  if (TD.estado === 'pausa' || TD.estado === 'error' || TD.estado === 'apagado') tdOfrecer();
  else TD.desde = Date.now();
}
function tdAbierto(dc) {
  clearTimeout(TD.sondeo);
  TD.dc = dc; TD.estado = 'conectado'; TD.firmas = {}; TD.dev = null; TD.con++; TD.ve = '';
  tdBorrarSalas(TD_AJ.sala);
  if (TD.nuevo) TD.conId = tdEmparejar(TD.nuevo).id;
  else if (TD.ap) { TD.ap.t = Date.now(); TD.conId = TD.ap.id; tdGuardar(); }
  TD.nuevo = TD.ap = null;
  tdMandar({ t: 'hola', idioma: IDIOMA, v: 1 });
  tdPintar(true);
  toast(T('TouchDAWn conectado'));
  tdRepintar();
}
function tdPerdido() {
  const habia = tdConectado() || TD.estado === 'conectado';
  tdCerrar();
  if (habia) toast(T('TouchDAWn desconectado'));
  if (TD_AJ.on) tdOfrecer(); else { TD.estado = 'apagado'; tdRepintar(); }
}
function tdMandar(o) {
  if (!tdConectado()) return;
  try { TD.dc.send(JSON.stringify(o)); } catch (e) { globalThis.calla?.(e) }
}

/* ---------- lo que se manda ---------- */
/* Los canales del mezclador: sin las pistas MIDI sin audio (`pistasConAudio`),
   que siguen en el Lanzador. */
function tdCanales() { return pistasConAudio().concat(P.returns || [], P.vcas || [], [P.master]); }
function tdTipo(c) {
  if (c === P.master) return 'mst';
  if ((P.returns || []).includes(c)) return 'ret';
  if ((P.vcas || []).includes(c)) return 'vca';
  return 'trk';
}
const tdN01 = (c, l) => l ? Math.round(clamp(1 - l.aY(mcuValor(c, l.k)), 0, 1) * 10000) / 10000 : null;
function tdTexto(c, l) {
  if (!l) return '';
  const v = mcuValor(c, l.k);
  if (l.k === 'vol') return v <= MTR_BOT + 1e-6 ? '−∞' : l.fmt(v) + ' dB';
  const s = String(l.fmt(v));
  return l.u && !s.endsWith(l.u.trim()) ? s + l.u : s;
}
/* A qué pista va el teclado: la armada o, si no hay, la elegida (`midiAPista`). */
function tdTocaEn() {
  const t = P.tracks.find(x => x.arm && x.type === 'midi') || (P.tracks[V.selTrack] && P.tracks[V.selTrack].type === 'midi' ? P.tracks[V.selTrack] : null);
  return t ? t.name : '';
}
function tdMezcla() {
  const ch = curChannel(), elegido = ch ? ch.t : null;
  const lm = autoLaneDe(P.master, 'vol');
  return {
    t: 'mezcla',
    marcas: lm ? TD_MARCAS.map(db => ({ db: db > 0 ? '+' + db : String(db), y: Math.round((1 - lm.aY(db)) * 1000) / 1000 })) : [],
    canales: tdCanales().map(c => {
      const tipo = tdTipo(c), lv = autoLaneDe(c, 'vol'), lp = autoLaneDe(c, 'pan');
      return {
        id: mapRef(c), tipo, n: tipo === 'mst' ? T('Máster') : c.name || '',
        col: tipo === 'mst' ? null : colPista(c.color),
        vol: tdN01(c, lv), volTxt: tdTexto(c, lv),
        pan: lp && tipo !== 'vca' ? tdN01(c, lp) : null, panTxt: lp && tipo !== 'vca' ? tdTexto(c, lp) : '',
        m: tipo === 'mst' ? null : !!c.mute, s: tipo === 'mst' ? null : !!c.solo,
        a: tipo === 'trk' && tipoClips(c) ? !!c.arm : null,
        sel: c === elegido
      };
    }),
    transp: { play: !!(E && E.playing), rec: !!V.rec, loop: !!(P.loop && P.loop.on), met: !!P._met },
    tocar: tdTocaEn()
  };
}
function tdLanzador() {
  const es = (P.lanz && P.lanz.escenas) || [];
  const vivo = !!(E && E.playing);
  return {
    t: 'lanz',
    escenas: es.map((e, i) => (e && e.name) || String(i + 1)),
    pistas: P.tracks.map(t => ({
      id: t.id, n: t.name || '', col: colPista(t.color),
      slots: es.map((_, s) => {
        const c = t.slots && t.slots[s]; if (!c) return null;
        const st = vivo ? E.lzEstadoHueco(t, s) : null;
        return { n: c.name || '', col: colClip(t, c), e: st ? st.e : null, f: st && st.f ? Math.round(st.f * 100) / 100 : 0 };
      })
    }))
  };
}
function tdDispositivo() {
  const ch = curChannel(), c = ch ? ch.t : null;
  if (!c) return { t: 'dev', ref: null, canal: '', lista: [], sel: null, mandos: [] };
  const ds = mcuDispositivos(c);
  let bd = ds.find(x => x.dev.id === TD.dev) || ds[0] || null;
  return {
    t: 'dev', ref: mapRef(c), canal: c === P.master ? T('Máster') : c.name || '',
    lista: ds.map(x => ({ id: x.dev.id, n: (x.meta && x.meta.n) || x.dev.type, on: x.dev.on !== false, fam: familiaDev(x.dev.type) })),
    sel: bd ? bd.dev.id : null,
    mandos: bd ? mcuMandos(bd).map(l => ({
      k: l.k, n: T(l.n), sec: l.sec ? T(l.sec) : '', v: tdN01(c, l), txt: tdTexto(c, l),
      bip: l.min < 0 && l.max > 0, esc: !!l.escalon
    })) : []
  };
}
/* Apariencia ▸ Estilo de mandos, Estilo de faders y Tiras del mezclador: la
   CLAVE de cada uno (la que se guarda en el equipo), y la app pone el mismo
   atributo que DAWning en su <html> (`data-mando`, `data-fader`,
   `data-tiras`). Los colores que necesitan van con el tema (`TD_TOKENS`). */
function tdApariencia() {
  return { t: 'apar', mando: typeof MANDO_ACTUAL === 'string' ? MANDO_ACTUAL : 'anillo',
    fader: typeof FADER_ACTUAL === 'string' ? FADER_ACTUAL : 'liso',
    tiras: typeof TIRAS_ACTUAL === 'string' ? TIRAS_ACTUAL : 'neutras' };
}
function tdTema() {
  const cs = getComputedStyle(document.documentElement), vars = {};
  TD_TOKENS.forEach(k => { const v = cs.getPropertyValue(k).trim(); if (v) vars[k] = v; });
  return { t: 'tema', vars };
}
/* Lo que ha cambiado, y sólo eso. Corre en su propio reloj y no en el
   fotograma de la ventana: con el Mac tapado, el iPad sigue al día. */
function tdMandarSiCambia(k, o) {
  const s = JSON.stringify(o);
  if (TD.firmas[k] === s) return;
  TD.firmas[k] = s;
  try { TD.dc.send(s); } catch (e) { globalThis.calla?.(e) }
}
function tdPintar(todo) {
  if (!tdConectado() || typeof P === 'undefined' || !P) return;
  TD.tic++;
  try {
    if (todo || TD.tic % 30 === 0) tdMandarSiCambia('tema', tdTema());
    if (todo || TD.tic % 30 === 15) tdMandarSiCambia('hola', { t: 'hola', idioma: IDIOMA, v: 1 });
    /* En DUSKing no hay mezclador que mandar: el disco va en su propio reloj, y
       esto sólo dice que sigue ahí. */
    if (DUSK) { if (TD.tic % 8 === 0) tdMandar({ t: 'niv', d: [], pos: '', bpm: '' }); return; }
    /* Los medidores y el reloj, siempre. */
    const pos = $('#pos'), bpm = $('#bpm');
    tdMandar({
      t: 'niv',
      /* El mayor de los dos va segundo, como siempre (la app de antes pinta ése);
         detrás, izquierda y derecha, que la de ahora pinta en dos barras. */
      d: tdCanales().map(c => [mapRef(c)].concat([c._dbAhora, c._dbL, c._dbR].map(db =>
        Math.round(clamp(meterNorm(db == null ? -120 : db), 0, 1) * 1000) / 1000))),
      pos: pos ? pos.textContent : '', bpm: bpm ? bpm.value : ''
    });
    if (todo || TD.tic % 2 === 0) {
      tdMandarSiCambia('mezcla', tdMezcla());
      tdMandarSiCambia('lanz', tdLanzador());
      tdMandarSiCambia('dev', tdDispositivo());
      tdMandarSiCambia('apar', tdApariencia());
    }
  } catch (e) { globalThis.calla?.(e) }
}
setInterval(() => tdPintar(false), 66);

/* ---------- lo que llega ---------- */
const TD_BOTONES = new Set(['mute', 'solo', 'arm']);
const TD_ACCIONES = new Set(['play', 'stop', 'rec', 'loop', 'metro', 'inicio']);
function tdLlega(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { return; }
  if (!o || typeof o !== 'object' || typeof P === 'undefined') return;
  if (o.t === 'ver') { TD.ve = String(o.v || ''); return; }
  if (o.t === 'dk') { try { DK.td.orden(o); } catch (e) { globalThis.calla?.(e) } return; }
  if (DUSK) return;
  try {
    switch (o.t) {
      case 'p': {
        if (!mapCanal(o.canal) || typeof o.k !== 'string' || !isFinite(+o.v)) return;
        mapPonerParam({ k: 'param', canal: o.canal, lane: o.k }, clamp(+o.v, 0, 1));
        break;
      }
      case 'fin': mcuCerrarGesto(); break;
      case 'b': if (TD_BOTONES.has(o.que) && mapCanal(o.canal)) mapPonerBoton({ k: 'boton', canal: o.canal, que: o.que }, 1); break;
      case 'a': if (TD_ACCIONES.has(o.que)) mapPonerAccion({ k: 'accion', que: o.que }, 1); break;
      case 'sel': { const c = mapCanal(o.canal); if (c) { selectCanal(c); TD.dev = null; } break; }
      case 'dev': TD.dev = String(o.id || ''); break;
      case 'lz': lzLanzar(o.pista | 0, o.s | 0); break;
      case 'lzp': lzPararPista(o.pista | 0); break;
      case 'esc': lzLanzarEscena(o.i | 0); break;
      case 'lzt': lzPararTodo(); break;
      case 'lzv': lzVolverAlArreglo(); break;
      case 'n': {
        const d = Array.isArray(o.d) ? o.d.map(x => x | 0) : null;
        if (!d || d.length !== 3) return;
        const cmd = d[0] & 0xF0;
        if (cmd !== 0x80 && cmd !== 0x90 && cmd !== 0xB0 && cmd !== 0xD0 && cmd !== 0xE0) return;
        const m = [d[0] & 0xFF, d[1] & 127, d[2] & 127];
        if (cmd === 0x90 && m[2] > 0) TD.vivas.add(m[0] & 15 | m[1] << 4);
        if (cmd === 0x80 || (cmd === 0x90 && m[2] === 0)) TD.vivas.delete(m[0] & 15 | m[1] << 4);
        midiAPista('touchdawn', m);
        break;
      }
    }
  } catch (e) { globalThis.calla?.(e) }
  tdPintar(false);
}
/* Si la conexión se va con un dedo en una tecla, la nota no se queda sonando. */
function tdSoltarNotas() {
  if (!TD.vivas.size) return;
  TD.vivas.forEach(k => { try { midiAPista('touchdawn', [0x80 | (k & 15), k >> 4, 0]); } catch (e) { globalThis.calla?.(e) } });
  TD.vivas.clear();
}

/* ---------- el menú: MIDI ▸ Superficies de Control ▸ TouchDAWn ---------- */
function tdLineaEstado() {
  const e = TD.estado;
  if (!TD_AJ.on) return T('apagado');
  if (e === 'conectado') return '● ' + T('conectado');
  if (e === 'espera' || e === 'prepara') return T('esperando al iPad') + ' · ' + TD_AJ.sala;
  if (e === 'conecta') return T('conectando…');
  if (e === 'pausa') return T('en pausa') + ' · ' + TD_AJ.sala;
  if (e === 'error') return TD.error || T('sin conexión');
  return '';
}
function tdItemsMenu() {
  return [
    'TouchDAWn',
    '   ' + tdLineaEstado(),
    [(TD_AJ.on ? '● ' : '   ') + T('Usar TouchDAWn'), () => tdUsar(!TD_AJ.on)],
    ['   ' + T('TouchDAWn…'), () => tdDialogo()],
    ['   ' + T('Abrir TouchDAWn en el navegador'), () => window.open(TD_AJ.on ? tdEnlace() : tdSitio() + '/', '_blank', 'noopener')]
  ];
}

/* ---------- el código QR del enlace ----------
   Para no teclear nada: la cámara del iPad lee el QR del diálogo y abre
   TouchDAWn con el código puesto. Un codificador mínimo —modo byte, corrección
   L, versiones 1 a 6, que caben 134 caracteres—, escrito desde la norma ISO/IEC
   18004 con la disposición de Project Nayuki (MIT) como referencia. Devuelve
   la matriz (true = módulo oscuro) o null si el texto no cabe. */
const TD_QR_L = [null, [19, 7, 1], [34, 10, 1], [55, 15, 1], [80, 20, 1], [108, 26, 1], [136, 18, 2]];   // datos, corrección por bloque, bloques
const TD_QR_ALIN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
function tdQr(texto) {
  const bytes = Array.from(new TextEncoder().encode(texto));
  let v = 1;
  while (v <= 6 && 4 + 8 + bytes.length * 8 > TD_QR_L[v][0] * 8) v++;
  if (v > 6) return null;
  const [nDatos, nEc, nBloques] = TD_QR_L[v], tam = v * 4 + 17;
  // los bits: modo byte, cuenta, datos, fin y relleno
  const bits = [];
  const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  poner(4, 4); poner(bytes.length, 8); bytes.forEach(b => poner(b, 8));
  poner(0, Math.min(4, nDatos * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const datos = [];
  for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; datos.length < nDatos; p ^= 0xEC ^ 0x11) datos.push(p);
  // Reed-Solomon en GF(256), x^8 + x^4 + x^3 + x^2 + 1
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const div = []; for (let i = 0; i < nEc - 1; i++) div.push(0); div.push(1);
  for (let i = 0, raiz = 1; i < nEc; i++, raiz = mul(raiz, 2))
    for (let j = 0; j < div.length; j++) { div[j] = mul(div[j], raiz); if (j + 1 < div.length) div[j] ^= div[j + 1]; }
  const resto = d => { const r = div.map(() => 0); d.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; };
  const porBloque = nDatos / nBloques, bl = [], ec = [];
  for (let k = 0; k < nBloques; k++) { const d = datos.slice(k * porBloque, (k + 1) * porBloque); bl.push(d); ec.push(resto(d)); }
  const cw = [];
  for (let i = 0; i < porBloque; i++) bl.forEach(d => cw.push(d[i]));
  for (let i = 0; i < nEc; i++) ec.forEach(e => cw.push(e[i]));
  // la matriz y lo que es de función
  const M = Array.from({ length: tam }, () => Array(tam).fill(false));
  const F = Array.from({ length: tam }, () => Array(tam).fill(false));
  const fija = (x, y, on) => { M[y][x] = on; F[y][x] = true; };
  for (let i = 0; i < tam; i++) { fija(6, i, i % 2 === 0); fija(i, 6, i % 2 === 0); }
  [[3, 3], [tam - 4, 3], [3, tam - 4]].forEach(([cx, cy]) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < tam && y >= 0 && y < tam) fija(x, y, d !== 2 && d !== 4);
    }
  });
  const al = TD_QR_ALIN[v], na = al.length;
  for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fija(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  const formato = mascara => {
    const d = (1 << 3) | mascara;                    // corrección L = 01
    let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) fija(8, i, bit(i));
    fija(8, 7, bit(6)); fija(8, 8, bit(7)); fija(7, 8, bit(8));
    for (let i = 9; i < 15; i++) fija(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) fija(tam - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) fija(8, tam - 15 + i, bit(i));
    fija(8, tam - 8, true);
  };
  formato(0);
  // los datos, en zigzag de dos columnas
  let i = 0;
  for (let der = tam - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let vert = 0; vert < tam; vert++) for (let j = 0; j < 2; j++) {
      const x = der - j, arriba = ((der + 1) & 2) === 0, y = arriba ? tam - 1 - vert : vert;
      if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  // la máscara que menos castiga (reglas 1, 2 y 4 de la norma)
  const pide = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const aplicar = m => { for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) if (!F[y][x] && pide[m](x, y)) M[y][x] = !M[y][x]; };
  const castigo = () => {
    let p = 0, osc = 0;
    for (let y = 0; y < tam; y++) for (const fila of [true, false]) {
      let run = 0, ant = null;
      for (let x = 0; x < tam; x++) { const c = fila ? M[y][x] : M[x][y]; if (c === ant) run++; else { if (run >= 5) p += run - 2; run = 1; ant = c; } }
      if (run >= 5) p += run - 2;
    }
    for (let y = 0; y < tam - 1; y++) for (let x = 0; x < tam - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    M.forEach(f => f.forEach(c => { if (c) osc++; }));
    return p + Math.floor(Math.abs(osc * 20 - tam * tam * 10) / (tam * tam)) * 10;
  };
  let mejor = 0, menor = Infinity;
  for (let m = 0; m < 8; m++) { aplicar(m); formato(m); const c = castigo(); if (c < menor) { menor = c; mejor = m; } aplicar(m); }
  aplicar(mejor); formato(mejor);
  return M;
}
/* El QR en SVG, con su margen blanco de cuatro módulos (lo pide la norma). */
function tdQrSvg(texto, px) {
  const M = tdQr(texto); if (!M) return '';
  const n = M.length + 8; let d = '';
  M.forEach((f, y) => f.forEach((c, x) => { if (c) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
  return `<svg class="tdqr" viewBox="0 0 ${n} ${n}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/* ---------- TOUCHDAWN · EMPAREJAR (22-nov-2026) ----------
   Pedido por Lord Labsubs: «El código para acceder a TouchDAWn siempre es el
   mismo… ¿Podría crearse un código dinámico que se genere en cada nueva
   sesión?», y las tres cosas que se le propusieron:
     · EL CÓDIGO ES DE UN SOLO USO. No se guarda: uno nuevo cada vez que se
       abre DAWning, y otro en cuanto un aparato se empareja con él (o se le
       niega la entrada). Quien lo vea en la pantalla no puede usarlo después.
     · LOS APARATOS SE EMPAREJAN. Al entrar con el código, DAWning le pasa por
       el canal ya cifrado (DTLS) una LLAVE de 256 bits y el nombre de su
       «casa», otra sala de seis letras que no se enseña. Desde entonces el
       iPad contesta la oferta que DAWning deja también en esa sala, y firma su
       respuesta: HMAC-SHA256 con su llave sobre «touchdawn1», la oferta y la
       respuesta. DAWning sólo acepta una firma buena de un aparato que tenga en
       `TD_AJ.aparatos`. La sala de la casa no es un secreto: sin la llave, lo
       que se conteste ahí se ignora. Y la firma cubre las huellas DTLS de las
       dos descripciones, así que nadie puede meterse en medio.
     · DAWNING PREGUNTA antes de dejar entrar a un aparato con el código
       (`tdPreguntar`), con el nombre que dice ser.
   La función de Netlify NO cambia: guarda `sdp` y `n` y nada más, así que lo
   que añade el iPad (su nombre, o su id y su firma) va DENTRO del campo `sdp`,
   como JSON (`{v: 2, sdp, …}`; `tdRespuesta`). Una respuesta de la TouchDAWn
   de antes (el SDP a pelo) se entiende como un aparato que pide entrar.
   Ver `claude/touchdawn.md`. */
const tdHayAparatos = () => TD_AJ.aparatos.length > 0 && TD_SALA.test(TD_AJ.casa);
function tdB64u(bytes) { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function tdDeB64u(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
const tdAzar = n => tdB64u(crypto.getRandomValues(new Uint8Array(n)));
async function tdFirma(llave, oferta, respuesta) {
  const k = await crypto.subtle.importKey('raw', tdDeB64u(llave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const f = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('touchdawn1\n' + oferta + '\n' + respuesta));
  return Array.from(new Uint8Array(f), x => x.toString(16).padStart(2, '0')).join('');
}
/* Lo que contesta el iPad: el SDP y lo que lleva al lado. */
function tdRespuesta(r) {
  if (!r || typeof r.sdp !== 'string') return null;
  if (r.sdp.charAt(0) !== '{') return { sdp: r.sdp };            // la TouchDAWn de antes
  try { const o = JSON.parse(r.sdp); return o && typeof o.sdp === 'string' ? o : null; } catch (e) { return null; }
}
/* Una respuesta en la casa: de qué aparato es, si la firma está bien. */
async function tdComprobar(o, oferta) {
  const ap = TD_AJ.aparatos.find(a => a.id === o.id);
  if (!ap || typeof o.firma !== 'string') return null;
  try { return (await tdFirma(ap.llave, oferta, o.sdp)) === o.firma ? ap : null; } catch (e) { return null; }
}
const tdNombre = s => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, '').slice(0, 40).trim() || T('un aparato sin nombre');
function tdPreguntar(nombre) {
  return ripPreguntar('TouchDAWn',
    `<p>${T('Un aparato quiere conectarse a DAWning con el código de TouchDAWn:')} <b translate="no">${tdLimpio(tdNombre(nombre))}</b></p>
     <p class="mcpnota">${T('Déjalo entrar sólo si es tuyo. Quedará emparejado: la próxima vez se conectará solo, sin código.')}</p>`,
    T('Dejar entrar'));
}
/* Ya dentro, el aparato nuevo recibe su llave y el código se gasta. */
function tdEmparejar(nuevo) {
  if (!TD_SALA.test(TD_AJ.casa)) TD_AJ.casa = tdNuevaSala();
  const ap = { id: tdAzar(9), nombre: nuevo.nombre, llave: tdAzar(32), desde: Date.now(), t: Date.now() };
  TD_AJ.aparatos.push(ap);
  TD_AJ.sala = tdNuevaSala();
  tdGuardar();
  tdMandar({ t: 'pareja', casa: TD_AJ.casa, id: ap.id, llave: ap.llave });
  toast(T('TouchDAWn emparejado: {x}').replace('{x}', ap.nombre));
  return ap;
}
/* Olvidar un aparato (o todos, con null). Olvidarlos todos cambia también la
   casa. Si el olvidado es el que está conectado, se le echa. */
function tdOlvidar(id) {
  const antes = TD_AJ.aparatos.length;
  TD_AJ.aparatos = id == null ? [] : TD_AJ.aparatos.filter(a => a.id !== id);
  if (!TD_AJ.aparatos.length && TD_SALA.test(TD_AJ.casa)) { tdSenal('DELETE', 'sala=' + TD_AJ.casa).catch(e => { globalThis.calla?.(e) }); TD_AJ.casa = ''; }
  tdGuardar();
  if (TD_AJ.aparatos.length !== antes) toast(T('Olvidado: tendrá que emparejarse otra vez con el código.'));
  if (TD.conId && !TD_AJ.aparatos.some(a => a.id === TD.conId) && tdConectado()) { TD.conId = null; tdPerdido(); return; }
  tdRepintar();
}
function tdBorrarSalas(sala) {
  return Promise.all([sala, TD_AJ.casa].filter(x => TD_SALA.test(x)).map(x => tdSenal('DELETE', 'sala=' + x).catch(e => { globalThis.calla?.(e) })));
}
function tdFecha(t) { try { return new Date(t).toLocaleString(IDIOMA === 'ca' ? 'ca-ES' : IDIOMA === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } }
function tdListaAparatos() {
  const aps = TD_AJ.aparatos;
  if (!aps.length) return `<p class="mcpnota">${T('Ningún aparato emparejado todavía.')}</p>`;
  return `<p>${T('Aparatos emparejados')}</p><ul class="mcplista tdaps">${aps.map(a => `<li><b translate="no">${tdLimpio(a.nombre)}</b> · ${T('última vez')} ${tdLimpio(tdFecha(a.t))}${TD.conId === a.id && tdConectado() ? ' · ● ' + T('conectado') : ''}
      <button class="pill" data-tdolvidar="${tdLimpio(a.id)}">${T('Olvidar')}</button></li>`).join('')}</ul>
    ${aps.length > 1 ? `<div class="mcpfila"><button class="pill" data-tdolvidartodos>${T('Olvidar todos')}</button></div>` : ''}`;
}
(() => {
  const pon = (D, o) => { if (D) Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; }); };
  const L = [
    ['Un aparato quiere conectarse a DAWning con el código de TouchDAWn:', 'A device wants to connect to DAWning with the TouchDAWn code:', 'Un aparell vol connectar-se a DAWning amb el codi de TouchDAWn:'],
    ['Déjalo entrar sólo si es tuyo. Quedará emparejado: la próxima vez se conectará solo, sin código.', 'Only let it in if it is yours. It will stay paired: next time it will connect by itself, without a code.', "Deixa'l entrar només si és teu. Quedarà aparellat: la propera vegada es connectarà sol, sense codi."],
    ['Dejar entrar', 'Let in', 'Deixar entrar'],
    ['un aparato sin nombre', 'an unnamed device', 'un aparell sense nom'],
    ['TouchDAWn emparejado: {x}', 'TouchDAWn paired: {x}', 'TouchDAWn aparellat: {x}'],
    ['Aparatos emparejados', 'Paired devices', 'Aparells aparellats'],
    ['última vez', 'last time', 'última vegada'],
    ['Olvidar', 'Forget', 'Oblidar'],
    ['Olvidar todos', 'Forget all', 'Oblidar-los tots'],
    ['Ningún aparato emparejado todavía.', 'No paired devices yet.', 'Encara no hi ha cap aparell aparellat.'],
    ['Olvidado: tendrá que emparejarse otra vez con el código.', 'Forgotten: it will have to pair again with the code.', "Oblidat: s'haurà d'aparellar un altre cop amb el codi."],
    ['DAWning te preguntará si lo dejas entrar. Después el aparato queda emparejado y se conecta solo, sin código.', 'DAWning will ask whether to let it in. After that the device stays paired and connects by itself, without a code.', "DAWning et preguntarà si el deixes entrar. Després l'aparell queda aparellat i es connecta sol, sense codi."],
    ['El código sirve una sola vez y cambia cada vez que abres DAWning.', 'The code works only once and changes every time you open DAWning.', 'El codi serveix una sola vegada i canvia cada cop que obres DAWning.']
  ];
  pon(typeof EN !== 'undefined' ? EN : null, Object.fromEntries(L.map(x => [x[0], x[1]])));
  pon(typeof CATALA !== 'undefined' ? CATALA : null, Object.fromEntries(L.map(x => [x[0], x[2]])));
})();

/* ---------- el diálogo ---------- */
function tdLimpio(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function tdCuerpo() {
  const s = TD.sec, on = TD_AJ.on;
  const sec = (k, titulo, html) => `<div class="mcpsec${s === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${s === k}">${T(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  const est = {
    conectado: '✓ ' + T('Conectado: lo que se toca en el iPad mueve DAWning.'),
    espera: T('Esperando a que TouchDAWn se conecte con este código.'),
    prepara: T('Preparando la conexión…'),
    conecta: T('El iPad ha contestado: conectando…'),
    pausa: T('Ha pasado una hora sin que nadie se conecte: DAWning ha dejado de esperar.'),
    error: TD.error || T('Sin conexión con el sitio de TouchDAWn.'),
    apagado: T('TouchDAWn está apagado.')
  }[on ? TD.estado : 'apagado'] || '';
  /* El código y, al lado, el QR del enlace: la cámara del iPad lo abre con el código puesto. */
  const codigo = on ? `<div class="mcpfila tdfila"><div class="tdcod" translate="no">${tdLimpio(TD_AJ.sala)}</div>
      ${tdQrSvg(tdEnlace(), 132)}<span class="mcpnota">${T('O apunta al QR con la cámara del iPad o del iPhone: abre TouchDAWn con el código puesto.')}</span></div>` : '';
  const url = `<code translate="no">${tdLimpio(tdSitio())}</code>`;
  return sec('conectar', 'Conectar', `
      <p>${T('TouchDAWn es la superficie de control táctil de DAWning para el iPad y el iPhone: el mezclador, el Lanzador, los dispositivos de la pista elegida, un teclado y el disco de DUSKing. Va por la wifi de casa, directo entre los dos.')}</p>
      <div class="mcpfila"><button class="pill${on ? ' on' : ''}" data-tdusar>${on ? T('Dejar de usar TouchDAWn') : T('Usar TouchDAWn')}</button>
        ${on && TD.estado === 'pausa' ? `<button class="pill" data-tdotra>${T('Volver a esperar')}</button>` : ''}</div>
      ${codigo}
      <p class="mcpest">${tdLimpio(est)}</p>
      ${tdListaAparatos()}
      ${on ? `<ol class="mcplista">
        <li>${T('En el iPad o el iPhone, abre TouchDAWn (si aún no la tienes, mira «Instalar en el iPad o el iPhone»).')}</li>
        <li>${T('En Conexión ▸ Por wifi, escribe este código y pulsa Conectar.')}</li>
        <li>${T('DAWning te preguntará si lo dejas entrar. Después el aparato queda emparejado y se conecta solo, sin código.')}</li>
        <li>${T('El código sirve una sola vez y cambia cada vez que abres DAWning.')}</li>
      </ol>
      <div class="mcpfila"><button class="pill" data-tdabrir>${T('Abrir TouchDAWn con este código')}</button>
        <button class="pill" data-tdcopiar>${T('Copiar el enlace')}</button>
        <button class="pill" data-tdnuevo>${T('Código nuevo')}</button></div>
      <p class="mcpnota">${T('El Mac y el iPad tienen que estar en la misma red, sin red de invitados ni VPN. Por internet sólo pasa el saludo, con el código; lo que se toca va directo.')}</p>` : ''}`)
    + sec('instalar', 'Instalar en el iPad o el iPhone', `
      <p>${T('TouchDAWn es una aplicación web: no se instala desde el App Store. Se abre una vez en Safari y se deja en la pantalla de inicio, con su icono; desde ahí se abre a pantalla completa.')}</p>
      <p>${T('Su dirección:')} ${url}</p>
      <ol class="mcplista">
        <li>${T('En el iPad o el iPhone, abre esa dirección en Safari.')}</li>
        <li>${T('Pulsa el botón Compartir (el cuadrado con la flecha hacia arriba; si no está a la vista, en el menú ··· de Safari).')}</li>
        <li>${T('Elige «Añadir a la pantalla de inicio», deja el nombre TouchDAWn y pulsa Añadir.')}</li>
        <li>${T('Ábrela desde su icono: a partir de ahí se abre siempre a pantalla completa, también sin internet.')}</li>
      </ol>
      <div class="mcpfila"><button class="pill on" data-tdsitio>${T('Abrir el sitio de TouchDAWn')}</button>
        <button class="pill" data-tdinstr>${T('Ver las instrucciones')}</button></div>`)
    + sec('midi', 'Por MIDI: USB, Bluetooth o red', `
      <p>${T('Por MIDI, TouchDAWn hace de superficie Mackie Control: ocho tiras y el máster, con sus nombres, motores, luces y el transporte. El Lanzador y los dispositivos necesitan la wifi.')}</p>
      <p>${T('Safari no tiene Web MIDI, ni en el iPad ni en el iPhone: por MIDI hay que abrir TouchDAWn en un navegador de iOS que lo tenga.')}</p>
      <ol class="mcplista">
        <li>${T('Conecta el iPad con el Mac por MIDI: lo más sencillo es una sesión de Red MIDI (Configuración de Audio MIDI ▸ Ventana ▸ Mostrar ventana de Red MIDI), y también vale Bluetooth.')}</li>
        <li>${T('En TouchDAWn, en Conexión ▸ Por MIDI, elige ese puerto como salida y como entrada.')}</li>
        <li>${T('Aquí, en MIDI ▸ Superficies de Control ▸ Mackie Control, elige el mismo puerto como Entrada y Salida de la Mackie.')}</li>
      </ol>`)
    + sec('sitio', 'Dónde está publicada', `
      <p>${T('La dirección del sitio de Netlify donde está publicada TouchDAWn. Es también por donde pasa el saludo.')}</p>
      <div class="mcpfila"><input class="tdurl" data-tdurl value="${tdLimpio(tdSitio())}" spellcheck="false" translate="no">
        <button class="pill" data-tdguardar>${T('Guardar')}</button></div>
      <p class="mcpnota">${T('Para publicarla: la carpeta touchdawn del proyecto, con su LEEME.')}</p>`);
}
function tdPintarDlg() {
  const caja = document.querySelector('#modal [data-tddlg]');
  if (!caja) return false;
  const foco = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-tdurl]');
  const val = foco ? document.activeElement.value : null;
  caja.innerHTML = tdCuerpo();
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.sec; TD.sec = TD.sec === k ? null : k; tdPintarDlg(); });
  const q = s => caja.querySelector(s);
  const on = (s, fn) => { const b = q(s); if (b) b.onclick = fn; };
  on('[data-tdusar]', () => tdUsar(!TD_AJ.on));
  on('[data-tdotra]', () => tdOfrecer());
  on('[data-tdabrir]', () => window.open(tdEnlace(), '_blank', 'noopener'));
  on('[data-tdcopiar]', () => { try { navigator.clipboard.writeText(tdEnlace()); toast(T('Copiado')); } catch (e) { globalThis.calla?.(e) } });
  on('[data-tdnuevo]', () => tdNuevoCodigo());
  caja.querySelectorAll('[data-tdolvidar]').forEach(b => b.onclick = () => tdOlvidar(b.dataset.tdolvidar));
  on('[data-tdolvidartodos]', () => tdOlvidar(null));
  on('[data-tdsitio]', () => window.open(tdSitio() + '/', '_blank', 'noopener'));
  on('[data-tdinstr]', () => window.open(tdSitio() + '/instrucciones.html#' + IDIOMA, '_blank', 'noopener'));
  on('[data-tdguardar]', () => {
    let u = String(q('[data-tdurl]').value || '').trim();
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { u = new URL(u).origin; } catch (e) { toast(T('Dirección no válida')); return; }
    TD_AJ.url = u; tdGuardar(); toast(T('Guardado'));
    if (TD_AJ.on) tdOfrecer(); else tdPintarDlg();
  });
  if (foco && q('[data-tdurl]')) { const i = q('[data-tdurl]'); i.value = val; i.focus(); }
  return true;
}
function tdDialogo() {
  tdDespertar();
  modal('TouchDAWn', '<div data-tddlg></div>', []);
  tdPintarDlg();
}
function tdRepintar() {
  if (document.querySelector('#modal [data-tddlg]') && $('#veil').classList.contains('on')) tdPintarDlg();
}
/* Al cerrar DAWning, la oferta se borra: un iPad que la leyera después
   esperaría a una página que ya no está. */
addEventListener('beforeunload', () => {
  if (TD_AJ.on && (!DUSK || TD.pc)) [TD_AJ.sala, TD_AJ.casa].filter(x => TD_SALA.test(x)).forEach(x => { try { fetch(tdSitio() + '/api/senal?sala=' + x, { method: 'DELETE', keepalive: true }).catch(e => { globalThis.calla?.(e) }); } catch (e) { globalThis.calla?.(e) } });
  tdCerrar();
});

/* Sus rótulos en inglés y en catalán. Lo que el diccionario ya tenga no se pisa. */
(() => {
  const en = {
    'O apunta al QR con la cámara del iPad o del iPhone: abre TouchDAWn con el código puesto.': 'Or point the iPad or iPhone camera at the QR: it opens TouchDAWn with the code in.',
    'TouchDAWn conectado': 'TouchDAWn connected', 'TouchDAWn desconectado': 'TouchDAWn disconnected',
    'Este navegador no tiene WebRTC': 'This browser has no WebRTC', 'No se llega a {x}': 'Can\'t reach {x}',
    'apagado': 'off', 'conectado': 'connected', 'esperando al iPad': 'waiting for the iPad', 'conectando…': 'connecting…', 'en pausa': 'paused', 'sin conexión': 'no connection',
    'Usar TouchDAWn': 'Use TouchDAWn', 'TouchDAWn…': 'TouchDAWn…', 'Abrir TouchDAWn en el navegador': 'Open TouchDAWn in the browser',
    'Conectado: lo que se toca en el iPad mueve DAWning.': 'Connected: what you touch on the iPad moves DAWning.',
    'Esperando a que TouchDAWn se conecte con este código.': 'Waiting for TouchDAWn to connect with this code.',
    'Preparando la conexión…': 'Preparing the connection…', 'El iPad ha contestado: conectando…': 'The iPad has answered: connecting…',
    'Ha pasado una hora sin que nadie se conecte: DAWning ha dejado de esperar.': 'An hour has gone by with nobody connecting: DAWning has stopped waiting.',
    'Sin conexión con el sitio de TouchDAWn.': 'No connection to the TouchDAWn site.', 'TouchDAWn está apagado.': 'TouchDAWn is off.',
    'Conectar': 'Connect', 'Dejar de usar TouchDAWn': 'Stop using TouchDAWn', 'Volver a esperar': 'Wait again',
    'TouchDAWn es la superficie de control táctil de DAWning para el iPad y el iPhone: el mezclador, el Lanzador, los dispositivos de la pista elegida, un teclado y el disco de DUSKing. Va por la wifi de casa, directo entre los dos.':
      'TouchDAWn is DAWning\'s touch control surface for iPad and iPhone: the mixer, the Launcher, the devices on the selected track, a keyboard and the DUSKing album. It goes over your home Wi-Fi, straight between the two.',
    'En el iPad o el iPhone, abre TouchDAWn (si aún no la tienes, mira «Instalar en el iPad o el iPhone»).': 'On the iPad or iPhone, open TouchDAWn (if you don\'t have it yet, see «Install on the iPad or iPhone»).',
    'En Conexión ▸ Por wifi, escribe este código y pulsa Conectar.': 'Under Connection ▸ Over Wi-Fi, type this code and tap Connect.',
    'El código se queda guardado en los dos: la próxima vez se conectan solos.': 'The code is remembered on both: next time they connect by themselves.',
    'Abrir TouchDAWn con este código': 'Open TouchDAWn with this code', 'Copiar el enlace': 'Copy the link', 'Código nuevo': 'New code',
    'El Mac y el iPad tienen que estar en la misma red, sin red de invitados ni VPN. Por internet sólo pasa el saludo, con el código; lo que se toca va directo.':
      'The Mac and the iPad must be on the same network, with no guest network or VPN. Only the handshake, with the code, goes over the internet; what you touch goes direct.',
    'Instalar en el iPad o el iPhone': 'Install on the iPad or iPhone',
    'TouchDAWn es una aplicación web: no se instala desde el App Store. Se abre una vez en Safari y se deja en la pantalla de inicio, con su icono; desde ahí se abre a pantalla completa.':
      'TouchDAWn is a web app: it isn\'t installed from the App Store. You open it once in Safari and keep it on the Home Screen with its icon; from there it opens full screen.',
    'Su dirección:': 'Its address:', 'En el iPad o el iPhone, abre esa dirección en Safari.': 'On the iPad or iPhone, open that address in Safari.',
    'Pulsa el botón Compartir (el cuadrado con la flecha hacia arriba; si no está a la vista, en el menú ··· de Safari).': 'Tap the Share button (the square with the up arrow; if you can\'t see it, it\'s in Safari\'s ··· menu).',
    'Elige «Añadir a la pantalla de inicio», deja el nombre TouchDAWn y pulsa Añadir.': 'Choose «Add to Home Screen», keep the name TouchDAWn and tap Add.',
    'Ábrela desde su icono: a partir de ahí se abre siempre a pantalla completa, también sin internet.': 'Open it from its icon: from then on it always opens full screen, even offline.',
    'Abrir el sitio de TouchDAWn': 'Open the TouchDAWn site', 'Ver las instrucciones': 'See the instructions',
    'Por MIDI: USB, Bluetooth o red': 'Over MIDI: USB, Bluetooth or network',
    'Por MIDI, TouchDAWn hace de superficie Mackie Control: ocho tiras y el máster, con sus nombres, motores, luces y el transporte. El Lanzador y los dispositivos necesitan la wifi.':
      'Over MIDI, TouchDAWn acts as a Mackie Control surface: eight strips and the master, with their names, motors, lights and the transport. The Launcher and the devices need Wi-Fi.',
    'Safari no tiene Web MIDI, ni en el iPad ni en el iPhone: por MIDI hay que abrir TouchDAWn en un navegador de iOS que lo tenga.': 'Safari has no Web MIDI, on iPad or iPhone: over MIDI you have to open TouchDAWn in an iOS browser that has it.',
    'Conecta el iPad con el Mac por MIDI: lo más sencillo es una sesión de Red MIDI (Configuración de Audio MIDI ▸ Ventana ▸ Mostrar ventana de Red MIDI), y también vale Bluetooth.':
      'Connect the iPad to the Mac over MIDI: the simplest is a MIDI Network session (Audio MIDI Setup ▸ Window ▸ Show MIDI Network Setup); Bluetooth works too.',
    'En TouchDAWn, en Conexión ▸ Por MIDI, elige ese puerto como salida y como entrada.': 'In TouchDAWn, under Connection ▸ Over MIDI, choose that port as output and input.',
    'Aquí, en MIDI ▸ Superficies de Control ▸ Mackie Control, elige el mismo puerto como Entrada y Salida de la Mackie.': 'Here, under MIDI ▸ Control Surfaces ▸ Mackie Control, choose the same port as the Mackie\'s Input and Output.',
    'Dónde está publicada': 'Where it is published',
    'La dirección del sitio de Netlify donde está publicada TouchDAWn. Es también por donde pasa el saludo.': 'The address of the Netlify site where TouchDAWn is published. The handshake goes through it too.',
    'Para publicarla: la carpeta touchdawn del proyecto, con su LEEME.': 'To publish it: the project\'s touchdawn folder, with its LEEME.',
    'Dirección no válida': 'Invalid address'
  };
  const ca = {
    'O apunta al QR con la cámara del iPad o del iPhone: abre TouchDAWn con el código puesto.': 'O apunta al QR amb la càmera de l\'iPad o l\'iPhone: obre TouchDAWn amb el codi posat.',
    'TouchDAWn conectado': 'TouchDAWn connectat', 'TouchDAWn desconectado': 'TouchDAWn desconnectat',
    'Este navegador no tiene WebRTC': 'Aquest navegador no té WebRTC', 'No se llega a {x}': 'No s\'arriba a {x}',
    'apagado': 'apagat', 'conectado': 'connectat', 'esperando al iPad': 'esperant l\'iPad', 'conectando…': 'connectant…', 'en pausa': 'en pausa', 'sin conexión': 'sense connexió',
    'Usar TouchDAWn': 'Fer servir TouchDAWn', 'TouchDAWn…': 'TouchDAWn…', 'Abrir TouchDAWn en el navegador': 'Obrir TouchDAWn al navegador',
    'Conectado: lo que se toca en el iPad mueve DAWning.': 'Connectat: el que es toca a l\'iPad mou DAWning.',
    'Esperando a que TouchDAWn se conecte con este código.': 'Esperant que TouchDAWn es connecti amb aquest codi.',
    'Preparando la conexión…': 'Preparant la connexió…', 'El iPad ha contestado: conectando…': 'L\'iPad ha contestat: connectant…',
    'Ha pasado una hora sin que nadie se conecte: DAWning ha dejado de esperar.': 'Ha passat una hora sense que ningú es connecti: DAWning ha deixat d\'esperar.',
    'Sin conexión con el sitio de TouchDAWn.': 'Sense connexió amb el lloc de TouchDAWn.', 'TouchDAWn está apagado.': 'TouchDAWn està apagat.',
    'Conectar': 'Connectar', 'Dejar de usar TouchDAWn': 'Deixar de fer servir TouchDAWn', 'Volver a esperar': 'Tornar a esperar',
    'TouchDAWn es la superficie de control táctil de DAWning para el iPad y el iPhone: el mezclador, el Lanzador, los dispositivos de la pista elegida, un teclado y el disco de DUSKing. Va por la wifi de casa, directo entre los dos.':
      'TouchDAWn és la superfície de control tàctil de DAWning per a l\'iPad i l\'iPhone: el mesclador, el Llançador, els dispositius de la pista triada, un teclat i el disc de DUSKing. Va per la wifi de casa, directe entre tots dos.',
    'En el iPad o el iPhone, abre TouchDAWn (si aún no la tienes, mira «Instalar en el iPad o el iPhone»).': 'A l\'iPad o l\'iPhone, obre TouchDAWn (si encara no la tens, mira «Instal·lar a l\'iPad o l\'iPhone»).',
    'En Conexión ▸ Por wifi, escribe este código y pulsa Conectar.': 'A Connexió ▸ Per wifi, escriu aquest codi i prem Connectar.',
    'El código se queda guardado en los dos: la próxima vez se conectan solos.': 'El codi queda desat als dos: la propera vegada es connecten sols.',
    'Abrir TouchDAWn con este código': 'Obrir TouchDAWn amb aquest codi', 'Copiar el enlace': 'Copiar l\'enllaç', 'Código nuevo': 'Codi nou',
    'El Mac y el iPad tienen que estar en la misma red, sin red de invitados ni VPN. Por internet sólo pasa el saludo, con el código; lo que se toca va directo.':
      'El Mac i l\'iPad han d\'estar a la mateixa xarxa, sense xarxa de convidats ni VPN. Per internet només passa la salutació, amb el codi; el que es toca va directe.',
    'Instalar en el iPad o el iPhone': 'Instal·lar a l\'iPad o l\'iPhone',
    'TouchDAWn es una aplicación web: no se instala desde el App Store. Se abre una vez en Safari y se deja en la pantalla de inicio, con su icono; desde ahí se abre a pantalla completa.':
      'TouchDAWn és una aplicació web: no s\'instal·la des de l\'App Store. S\'obre un cop a Safari i es deixa a la pantalla d\'inici, amb la seva icona; des d\'allà s\'obre a pantalla completa.',
    'Su dirección:': 'La seva adreça:', 'En el iPad o el iPhone, abre esa dirección en Safari.': 'A l\'iPad o l\'iPhone, obre aquesta adreça a Safari.',
    'Pulsa el botón Compartir (el cuadrado con la flecha hacia arriba; si no está a la vista, en el menú ··· de Safari).': 'Prem el botó Compartir (el quadrat amb la fletxa cap amunt; si no és a la vista, al menú ··· de Safari).',
    'Elige «Añadir a la pantalla de inicio», deja el nombre TouchDAWn y pulsa Añadir.': 'Tria «Afegir a la pantalla d\'inici», deixa el nom TouchDAWn i prem Afegir.',
    'Ábrela desde su icono: a partir de ahí se abre siempre a pantalla completa, también sin internet.': 'Obre-la des de la seva icona: a partir d\'aquí s\'obre sempre a pantalla completa, també sense internet.',
    'Abrir el sitio de TouchDAWn': 'Obrir el lloc de TouchDAWn', 'Ver las instrucciones': 'Veure les instruccions',
    'Por MIDI: USB, Bluetooth o red': 'Per MIDI: USB, Bluetooth o xarxa',
    'Por MIDI, TouchDAWn hace de superficie Mackie Control: ocho tiras y el máster, con sus nombres, motores, luces y el transporte. El Lanzador y los dispositivos necesitan la wifi.':
      'Per MIDI, TouchDAWn fa de superfície Mackie Control: vuit tires i el màster, amb els seus noms, motors, llums i el transport. El Llançador i els dispositius necessiten la wifi.',
    'Safari no tiene Web MIDI, ni en el iPad ni en el iPhone: por MIDI hay que abrir TouchDAWn en un navegador de iOS que lo tenga.': 'Safari no té Web MIDI, ni a l\'iPad ni a l\'iPhone: per MIDI cal obrir TouchDAWn en un navegador d\'iOS que en tingui.',
    'Conecta el iPad con el Mac por MIDI: lo más sencillo es una sesión de Red MIDI (Configuración de Audio MIDI ▸ Ventana ▸ Mostrar ventana de Red MIDI), y también vale Bluetooth.':
      'Connecta l\'iPad amb el Mac per MIDI: el més senzill és una sessió de Xarxa MIDI (Configuració d\'Àudio MIDI ▸ Finestra ▸ Mostrar la finestra de Xarxa MIDI), i també serveix Bluetooth.',
    'En TouchDAWn, en Conexión ▸ Por MIDI, elige ese puerto como salida y como entrada.': 'A TouchDAWn, a Connexió ▸ Per MIDI, tria aquest port com a sortida i com a entrada.',
    'Aquí, en MIDI ▸ Superficies de Control ▸ Mackie Control, elige el mismo puerto como Entrada y Salida de la Mackie.': 'Aquí, a MIDI ▸ Superfícies de Control ▸ Mackie Control, tria el mateix port com a Entrada i Sortida de la Mackie.',
    'Dónde está publicada': 'On està publicada',
    'La dirección del sitio de Netlify donde está publicada TouchDAWn. Es también por donde pasa el saludo.': 'L\'adreça del lloc de Netlify on està publicada TouchDAWn. També hi passa la salutació.',
    'Para publicarla: la carpeta touchdawn del proyecto, con su LEEME.': 'Per publicar-la: la carpeta touchdawn del projecte, amb el seu LEEME.',
    'Dirección no válida': 'Adreça no vàlida'
  };
  Object.keys(en).forEach(k => { if (!(k in EN)) EN[k] = en[k]; });
  Object.keys(ca).forEach(k => { if (!(k in CATALA)) CATALA[k] = ca[k]; });
})();

})(); // ── fin de los nombres propios
