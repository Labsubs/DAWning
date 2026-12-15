/* ============================================================================
   Gestor de entradas de audio
   Un MediaStream por interfaz física, abierto al máximo de canales que el
   navegador conceda, y un ChannelSplitter para repartir cada canal a la pista
   que lo pida. Es la matriz de entrada de un DAW, con las piezas que hay.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { unlockDevices, refreshDevices, motivoGUM, negociarCanales, latenciaGrabacion });
Object.defineProperties(globalThis, { INPUTS: { get: () => INPUTS, enumerable: true, configurable: true }, DEVLIST: { get: () => DEVLIST, set: v => { DEVLIST = v; }, enumerable: true, configurable: true }, TOPE_NAV: { get: () => TOPE_NAV, enumerable: true, configurable: true }, COMO_SERVIR: { get: () => COMO_SERVIR, enumerable: true, configurable: true } });
const INPUTS = new Map();      // deviceId → {stream, src, split, chCount, label}
let DEVLIST = { in: [], labelled: false, anonimos: false };

async function unlockDevices() {
  if (!ENV.canDevices) throw new Error('Este navegador no expone mediaDevices');
  const st = await navigator.mediaDevices.getUserMedia({ audio: true });
  st.getTracks().forEach(t => t.stop());
  return refreshDevices();
}
async function refreshDevices() {
  if (!ENV.canDevices) return DEVLIST;
  const dv = await navigator.mediaDevices.enumerateDevices();
  const todas = dv.filter(d => d.kind === 'audioinput');
  DEVLIST.in = todas.filter(d => d.deviceId);
  DEVLIST.labelled = DEVLIST.in.some(d => d.label);
  /* Enumeración anonimizada: Chrome devuelve UNA entrada por tipo con
     deviceId, label y groupId vacíos cuando el origen no tiene permiso
     PERSISTENTE de micrófono. Es lo que pasa siempre en file://, donde el
     origen es opaco: getUserMedia llega a conceder el permiso de una vez —así
     que parece que todo va bien— pero la enumeración sigue anónima y el único
     dispositivo alcanzable es el predeterminado, que Chrome abre en estéreo.
     Por eso las salidas sí salen completas (maxChannelCount no necesita ni
     permiso ni identificador) y las entradas se quedan en dos canales. */
  DEVLIST.anonimos = todas.length > 0 && !DEVLIST.in.length;
  return DEVLIST;
}
/* Cuántas interfaces han rechazado ya un tercer canal, y cuántas lo han dado.
   Con dos o más rechazos y ninguna que lo conceda, el tope es del navegador y
   no de ningún hardware: se puede decir sin acusar al usuario de elegir mal. */
const TOPE_NAV = { sin3: 0, con3: 0 };
const COMO_SERVIR = 'En la carpeta donde tengas el archivo:\n'
  + '    python3 -m http.server 8080\n'
  + 'y abre http://localhost:8080/dawning.html';

/* Traduce el error de getUserMedia a algo que se pueda leer. Antes cada
   intento moría en un `catch` vacío y salía siempre el mismo mensaje sobre la
   configuración de canales, dijera lo que dijese el navegador. */
function motivoGUM(e) {
  const n = e && e.name;
  if (n === 'NotAllowedError') return ENV.file
    ? 'Chrome no concede el micrófono en file://. Sirve la página desde localhost.'
    : 'Permiso de micrófono denegado. Revisa el candado de la barra de direcciones.';
  if (n === 'NotFoundError') return 'No hay ninguna entrada de audio conectada.';
  if (n === 'NotReadableError') return 'La interfaz está ocupada por otra aplicación.';
  if (n === 'OverconstrainedError') return 'La interfaz no aceptó la configuración pedida.';
  if (n === 'SecurityError') return 'Contexto no seguro: hace falta https o localhost.';
  return (n ? n + ': ' : '') + ((e && e.message) || 'no se pudo abrir la interfaz');
}

/* Pide una entrada. `modo` decide cómo se expresa la cifra de canales:
     'exact'  → obliga, y rechaza si no puede
     'empuje' → min = n (obliga a que haya al menos n) con ideal alto, para que
                el navegador conceda todo lo que tenga en una sola llamada
     0        → sondeo, sin restricción de canales */
function pedirEntrada(devId, n, modo) {
  const audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  if (devId) audio.deviceId = { exact: devId };
  if (modo === 'exact') audio.channelCount = { exact: n };
  else if (modo === 'empuje') audio.channelCount = { min: n, ideal: 64 };
  return navigator.mediaDevices.getUserMedia({ audio });
}
function canalesDe(st) {
  const t = st && st.getAudioTracks()[0];
  return { track: t || null, n: (t && t.getSettings().channelCount) || 0 };
}

/* Negocia con la interfaz cuántos canales entrega, dejando por el camino un
   registro de todo lo que ha contestado — el diagnóstico lo enseña tal cual.
   Estrategia, por orden de coste:
     1. Apertura de sondeo: lo que da por defecto, y sus capacidades.
     2. Un solo «empujón» con min = concedidos+1 e ideal = 64. Si la interfaz
        no tiene más canales, esto RECHAZA y hemos terminado en dos llamadas.
        Si los tiene, el navegador concede de una vez todo lo que puede.
     3. Sólo si el empujón no sube nada y algo hace pensar que hay más —el tope
        declarado, o que el navegador no declara nada— se recorre una escalera
        de `exact`, acotada: como el soporte de canales de un driver es un
        máximo, no una lista de agujeros, se busca por bisección y son cuatro
        intentos en vez de diez.
     4. Un último intento con applyConstraints sobre la pista ya abierta, que
        es la ruta que atienden algunas versiones de Chrome cuando recortan la
        restricción inicial.
   El primer intento que hice usaba `channelCount.max` de getCapabilities como
   techo. Es un error: esa cifra sale de los parámetros con los que la capa de
   captura del navegador ha abierto el dispositivo, no del hardware, y Chrome
   informa de 2 en interfaces que tienen dieciocho. Ahora nunca es un techo. */
const IN_BISEC = [32, 24, 18, 16, 12, 10, 8, 6, 4, 3];
async function negociarCanales(devId, diario) {
  const nota = (q, r) => { if (diario) diario.push(q + ' → ' + r); };
  let st;
  try { st = await pedirEntrada(devId, 0, 0); }
  catch (e) { nota('apertura de sondeo', e.name || 'error'); throw e; }
  let { track, n: got } = canalesDe(st);
  if (!track) { st.getTracks().forEach(t => t.stop()); throw new Error('La interfaz no entregó ninguna pista de audio'); }
  nota('apertura de sondeo', got + ' canales');

  let tope = 0;
  try {
    const cap = track.getCapabilities && track.getCapabilities();
    tope = (cap && cap.channelCount && cap.channelCount.max) || 0;
    nota('getCapabilities().channelCount.max', tope || 'no lo dice');
  } catch (e) { nota('getCapabilities()', 'no soportado'); }

  const quedarse = (st2, t2, n2, como) => {
    st.getTracks().forEach(t => t.stop());
    st = st2; track = t2; got = n2; nota(como, n2 + ' canales · ACEPTADO');
  };

  // 2) el empujón
  try {
    const st2 = await pedirEntrada(devId, got + 1, 'empuje');
    const c = canalesDe(st2);
    if (c.track && c.n > got) quedarse(st2, c.track, c.n, 'empuje min≥' + (got + 1) + ' ideal 64');
    else { nota('empuje min≥' + (got + 1), c.n + ' canales, sin mejora'); st2.getTracks().forEach(t => t.stop()); }
  } catch (e) {
    /* Que el empujón rechace NO es prueba de que no haya más canales: si el
       navegador ya miente en getCapabilities puede mentir también aquí. Se
       sigue a la bisección, que son cuatro intentos y sale de dudas. */
    nota('empuje min≥' + (got + 1), (e.name || 'rechazado'));
  }

  /* 3) La pregunta decisiva primero: ¿acepta TRES canales? Un driver que
        entrega dieciocho acepta tres, así que un rechazo aquí cierra el asunto
        con una sola llamada y una interfaz estéreo de verdad no paga la
        búsqueda entera. Si los acepta, hay más de dos y toca averiguar cuántos. */
  if (got <= 2) {
    let hayMas = null;
    try {
      const st2 = await pedirEntrada(devId, 3, 'exact');
      const c = canalesDe(st2);
      if (c.track && c.n >= 3) { hayMas = { st: st2, c }; nota('exact 3', 'concedido — hay más de dos'); }
      else st2.getTracks().forEach(t => t.stop());
    } catch (e) { nota('exact 3', (e.name || 'rechazado') + ' — no hay un tercer canal'); }
    if (!hayMas) {
      TOPE_NAV.sin3++;
      return { stream: st, track, got, tope: Math.max(tope, got), sin3: true, diario };
    }

    const cand = IN_BISEC.filter(x => x > 3);
    let lo = 0, hi = cand.length - 1, mejor = hayMas;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, n = cand[mid];
      let ok = null;
      try { const st2 = await pedirEntrada(devId, n, 'exact'); const c = canalesDe(st2);
            if (c.track && c.n >= n) ok = { st: st2, c }; else st2.getTracks().forEach(t => t.stop()); }
      catch (e) { nota('exact ' + n, e.name || 'rechazado'); }
      if (ok) { nota('exact ' + n, 'concedido'); if (mejor) mejor.st.getTracks().forEach(t => t.stop());
                mejor = ok; hi = mid - 1; }        // cabe: prueba más arriba
      else lo = mid + 1;                            // no cabe: baja
    }
    TOPE_NAV.con3++;
    if (mejor && mejor.c.n > got) quedarse(mejor.st, mejor.c.track, mejor.c.n, 'exact ' + mejor.c.n);
    else if (mejor) mejor.st.getTracks().forEach(t => t.stop());
  }

  // 4) applyConstraints, una sola vez y sólo si sabemos de más canales
  const objetivo = Math.max(tope, 0);
  if (objetivo > got && track.applyConstraints) {
    try {
      await track.applyConstraints({ channelCount: { exact: objetivo } });
      const n2 = track.getSettings().channelCount || 0;
      if (n2 > got) { got = n2; nota('applyConstraints ' + objetivo, n2 + ' canales · ACEPTADO'); }
      else nota('applyConstraints ' + objetivo, 'sin efecto');
    } catch (e) { nota('applyConstraints ' + objetivo, e.name || 'rechazado'); }
  }

  return { stream: st, track, got, tope: Math.max(tope, got), diario };
}

/* Abre (o reutiliza) una interfaz con TODOS los canales que ofrezca.
   El lado de las salidas lo tiene fácil: destination.maxChannelCount dice
   cuántas hay sin pedir nada a nadie. En la entrada no existe equivalente y
   hay que negociarlo con getUserMedia, que es donde estaba el fallo.
   `channelCount: {ideal: N}` NUNCA rechaza: el navegador resuelve al formato
   por defecto del driver —casi siempre estéreo— y devuelve un stream válido.
   El bucle 32/16/8/4/2/1 parecía ir de más a menos, pero salía en la primera
   vuelta por la condición `got >= 2`. Medido sobre una interfaz de 18
   entradas: una sola llamada, ideal:32, dos canales.
   Ahora se pregunta primero qué puede dar el dispositivo
   —getCapabilities().channelCount.max, que es el análogo de maxChannelCount
   en la salida— y se le pide esa cifra con `exact`, bajando por los escalones
   si no la concede. */
/* Lo que hay que adelantar un clip grabado, en segundos, sin contar el ajuste
   manual. Es el camino de ida y vuelta: lo que el músico oye tarde más lo que
   su señal tarda en entrar. */
/* Con `dev`, la de esa entrada (la clave de INPUTS, o '' por la
   predeterminada); sin él, la mayor de las de las pistas armadas. A lo que
   declara cada entrada se le suma lo MEDIDO (ver MEDIR LA LATENCIA). */
function latenciaGrabacion(dev) {
  if (!E || !ctx) return 0;
  let ent = null;
  const usadas = new Set();
  if (dev !== undefined) usadas.add(dev || 'default');
  else P.tracks.forEach(t => { if (t.type === 'audio' && t.arm && t.input) usadas.add(t.input.dev || 'default'); });
  usadas.forEach(k => { const i = INPUTS.get(k); const v = (i ? i.latencia || 0 : 0) + latAjuste(k); if (ent == null || v > ent) ent = v; });
  ent = ent || 0;
  /* Lo que se oye va tarde la latencia de salida MÁS la del sistema (ver
     PDC): la de todos los dispositivos que hay entre el proyecto y el
     altavoz, no sólo los del máster. */
  return E.latenciaSalida() + E.latenciaSistema() + ent;
}

})(); // ── fin de los nombres propios
