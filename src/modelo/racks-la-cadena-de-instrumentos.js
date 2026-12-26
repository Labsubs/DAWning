/* ============================================================================
   RACKS · LA CADENA DE INSTRUMENTOS (fase 4, 16-nov-2026)
   Una Cadena en el sitio del INSTRUMENTO de una pista MIDI (`INSTS.rackinst`,
   «Cadena de instrumentos»). Cada rama lleva su instrumento y detrás sus
   efectos de audio —que pueden llevar Cadenas de efectos—, y suenan a la vez
   las que tocan cada nota:
     · por ZONA: `n0`…`n1` de tecla y `v0`…`v1` de velocidad en la rama (de
       fábrica, todo el teclado y todas las velocidades: capas);
     · (hubo un SELECTOR, `sel`, que elegía una rama sola; se quitó el
       16-nov-2026: RACKS · SIN SELECTOR).
   Las ocho macros, la mezcla de ramas (dB, paneo, M, S) y la alineación de la
   latencia son las de la Cadena de efectos. La cadena MIDI sigue siendo la de
   la pista: las ramas no llevan dispositivos MIDI propios todavía.
   Una Cadena de instrumentos no entra en una rama de una Cadena de efectos
   (se eligió así al arrancar la fase: cada una en su sitio).

   EL ASA es un instrumento más para el motor —`noteOn`, `noteOff`, `panic`,
   `set`, `expr`, `setBuffers`, `preview`, `out`— que reparte a los de sus
   ramas; una nota de la Cadena es la lista de las notas que abrió dentro.
   Sus instrumentos y los efectos de sus ramas van en `hijos`, así que todo lo
   que busca asas los encuentra (`asasCanal`).
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { asasCanal, firmaDev, firmaForma, firmaResto, firmaRet, firmaPartes, firmaPistas, cadenaCaliente, cadCreciente, plRelleno, cadRampa, instLatDe, rackInstDe, rackZona, rackInstToca, instMontar, rackSinSelector });
Object.defineProperties(globalThis, { CADENA_CALIENTE: { get: () => CADENA_CALIENTE, enumerable: true, configurable: true }, ENV_PRE_FUNDE: { get: () => ENV_PRE_FUNDE, enumerable: true, configurable: true }, PDC_HOLGURA_S: { get: () => PDC_HOLGURA_S, enumerable: true, configurable: true } });
/* Las asas de un canal del motor, con la Cadena de instrumentos y lo suyo
   delante de la cadena: lo que BUSCA un asa por dispositivo pasa por aquí. */
function asasCanal(h) {
  if (!h) return [];
  return h.inst && Array.isArray(h.inst.hijos) ? [h.inst].concat(h.devs || []) : (h.devs || []);
}
/* ==========================================================================
   CADENAS EN CALIENTE · LAS FIRMAS (3-dic-2026)
   Lo que dice si un asa montada sirve todavía (`firmaDev`) y si lo que ha
   cambiado desde el último rebuild() es sólo una cadena de audio
   (`firmaResto`). Ver Engine.rehacerCadenas.
   ========================================================================== */
/* Un dispositivo y lo que lleva dentro: sus ramas, si es una Cadena, con su
   instrumento y sus cadenas. Sin el encendido, que es cruzar dos ganancias y
   no montar nada (`cadenasEncendido`). Con la misma firma, el asa montada es
   la suya: una Cadena a la que se le cambia algo dentro se monta entera. */
function firmaDev(d) {
  if (!d) return '-';
  const rs = devRamas(d), cad = l => (l || []).map(firmaDev).join(',');
  return d.type + ':' + d.id + (rs.length ? '[' + rs.map(r => r.id + '|' + firmaDev(r.inst) + '|' + cad(r.chain) + '|' + cad(r.midiChain)).join(';') + ']' + (d.rep ? '~' + d.rep : '') : '');
}
/* (CADENAS EN CALIENTE · DENTRO DE UNA CADENA) La de una Cadena sin lo que
   llevan sus ramas: si sólo cambia eso, el asa montada sigue y cada rama se
   rehace como una cadena más. Lo demás (sus ramas, su instrumento, sus
   cadenas MIDI, el reparto) sí monta otra Cadena. */
function firmaForma(d) {
  const rs = devRamas(d), cad = l => (l || []).map(firmaDev).join(',');
  return d.type + ':' + d.id + '[' + rs.map(r => r.id + '|' + firmaDev(r.inst) + '|' + cad(r.midiChain)).join(';') + ']' + (d.rep ? '~' + d.rep : '');
}
/* Todo lo que monta el grafo MENOS las cadenas de audio de los canales: las
   pistas y su orden, su instrumento, adónde salen, la escucha previa, los VCA,
   si está congelada… Si no ha cambiado desde el último rebuild(), basta con
   rehacer las cadenas. Las cadenas MIDI no cuentan: no están en el grafo. */
function firmaResto(p) {
  return ((p && p.tracks) || []).map(t => firmaCanal(t)).join('§') + '¶' + firmaRV(p);
}
/* (PISTAS EN CALIENTE) La de un canal; con `sinInst`, sin su instrumento: si
   una pista sólo cambia en eso, cambia de instrumento sin rehacer las demás. */
function firmaCanal(t, sinInst) {
  return [t.id, t.type, sinInst ? '*' : t.inst ? firmaDev(t.inst) : '-', t.out == null ? '-' : t.out, t.dest == null ? '-' : t.dest,
    t.cue ? 1 : 0, (t.vcas || []).join(','), congActiva(t) ? 1 : 0, t.daux ? 1 : 0, (t.midiOut && t.midiOut.port) || '-', t.pre ? 1 : 0].join('|');
}
/* Los retornos y los VCA, que no se rehacen en caliente. */
function firmaRV(p) {
  return ((p && p.returns) || []).map(t => firmaCanal(t)).join('§') + '¶' + ((p && p.vcas) || []).map(v => v.id).join(',');
}
/* (UN CAMBIO, SU PISTA, 19-dic-2026) Los retornos solos: que llegue o se vaya
   un VCA ya no lo rehace todo (ver Engine.pistasPlan). */
function firmaRet(p) {
  return ((p && p.returns) || []).map(t => firmaCanal(t)).join('§');
}
/* Las partes de la firma de una pista, para saber QUÉ ha cambiado: el
   instrumento (sin él, el aparato MIDI al que toca), adónde sale, la escucha
   previa y lo demás (el tipo, si está congelada, si es una Drum Aux). Los VCA
   se miran contra lo montado (`h.vcaIds`), no aquí. */
function firmaPartes(t) {
  return {
    inst: t.inst ? firmaDev(t.inst) : '-|' + ((t.midiOut && t.midiOut.port) || '-'),
    ruta: (t.out == null ? '-' : t.out) + '|' + (t.dest == null ? '-' : t.dest),
    cue: t.cue ? 1 : 0,
    resto: [t.type, congActiva(t) ? 1 : 0, t.daux ? 1 : 0].join('|')
  };
}
/* Lo montado pista a pista: id → [firma, firma sin el instrumento, Drum Aux, partes]. */
function firmaPistas(p) {
  const m = new Map();
  ((p && p.tracks) || []).forEach(t => m.set(t.id, [firmaCanal(t), firmaCanal(t, true), !!t.daux, firmaPartes(t)]));
  return { pistas: m, rv: firmaRV(p), ret: firmaRet(p), vcas: ((p && p.vcas) || []).map(v => v.id) };
}
/* En el motor nativo, sí. En Chrome, de momento no: cambia cómo suena
   insertar un efecto y eso lo decide Lord Labsubs (para probarlo,
   `CADENA_CALIENTE.chrome = true`). */
const CADENA_CALIENTE = { nativo: true, chrome: false, rack: true };   // `rack`: DENTRO DE UNA CADENA
/* PRE/POST SIN CORTE: lo que dura el cruce de las dos tomas de un envío (s). */
const ENV_PRE_FUNDE = 0.02;
function cadenaCaliente(ctx) { return !!ctx && (ctx.__nativo ? CADENA_CALIENTE.nativo : CADENA_CALIENTE.chrome); }
/* LA HOLGURA DE LOS RETARDOS DE COMPENSACIÓN. Se dimensionan con el tope del
   proyecto —la suma de todas las latencias— y un efecto con latencia lo sube:
   sin holgura, poner uno sonando reconstruía siempre, y un plugin que dice su
   latencia al cargar (medio segundo después) reconstruía otra vez. Con las
   cadenas en caliente, los retardos llevan 200 ms de más (unos 75 kB por
   canal de cada retardo, a 48 kHz) y lo que quepa ahí se desliza sin
   reconstruir, si el deslizamiento no se nota: lo que sube el tope de
   cuando se montó (`topeBase`) tiene que caber en lo que se desliza suave
   (`pdcSuave`, 2,5 ms); si no, se reconstruye, como antes. Lo que ya está
   dentro del tope se desliza como siempre. */
const PDC_HOLGURA_S = 0.2;
/* Los índices de una subsecuencia creciente más larga de `a` (lo que no
   cambia de sitio en una cadena). Cuadrática: las cadenas son cortas. */
function cadCreciente(a) {
  const n = a.length, lon = new Array(n).fill(1), ant = new Array(n).fill(-1);
  let mejor = -1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) if (a[j] < a[i] && lon[j] + 1 > lon[i]) { lon[i] = lon[j] + 1; ant[i] = j; }
    if (mejor < 0 || lon[i] > lon[mejor]) mejor = i;
  }
  const r = []; for (let i = mejor; i >= 0; i = ant[i]) r.unshift(i);
  return r;
}
/* Cruzar la vía húmeda y la seca de un asa, en rampa de 6 ms, desde `t`. Lo
   encolado desde `t` (una entrada en rampa que aún no ha empezado) se quita. */
/* (12-dic-2026) VOLVER A ENCENDER UN PLUGIN APAGADO. Apagado, el motor no lo
   llama (su ayudante no se despierta): por dentro se queda con lo último que
   oyó, y uno con latencia (Weiss Compressor Limiter, 141 ms) tiene su línea de
   retardo con eso. Si la vía húmeda entraba a la vez que se encendía, sonaban
   esos 141 ms de antes o de silencio: un parón (Lord Labsubs, al activarlo y
   al deshacer). Ahora la vía húmeda espera a que se haya llenado: su latencia
   y 30 ms; mientras, suena la seca, que lleva la misma latencia. */
function plRelleno(b, sr) {
  return b && b._dev && b._dev.type === 'plugin' && b.alEncender ? (b._lat || 0) / (sr || 48000) + 0.03 : 0;
}
function cadRampa(b, on, t) {
  [[b._wet.gain, on ? 1 : 0], [b._dry.gain, on ? 0 : 1]].forEach(([p, v]) => {
    try { if (p.cancelScheduledValues) p.cancelScheduledValues(t); if (p.setTargetAtTime) p.setTargetAtTime(v, t, 0.006); else p.value = v; }
    catch (e) { try { p.value = v; } catch (e2) { globalThis.calla?.(e2) } }
  });
}
/* El instrumento de una pista que declara latencia (un plugin de
   instrumento, fase 5c): entra en la PDC delante de la cadena, como una
   Cadena de instrumentos (ésas van por `rackInstDe`). */
function instLatDe(t) {
  const d = t && t.inst, def = d && INSTS[d.type];
  return def && def.lat && !def.esRack && !congActiva(t) ? d : null;
}
/* La Cadena de instrumentos de una pista, si la lleva y suena (una pista
   congelada no monta nada). */
function rackInstDe(t) {
  return t && t.inst && INSTS[t.inst.type] && INSTS[t.inst.type].esRack && !congActiva(t) ? t.inst : null;
}
function rackZona(rm) {
  const z = rm || {}, n = (v, d) => clamp(Math.round(v == null ? d : +v), 0, 127);
  return { n0: n(z.n0, 0), n1: n(z.n1, 127), v0: n(z.v0, 1), v1: n(z.v1, 127) };
}
/* ¿Toca esta rama la nota? Su zona. */
function rackInstToca(rm, p, v) {
  const z = rackZona(rm);
  return p >= z.n0 && p <= z.n1 && v >= z.v0 && v <= z.v1;
}
/* Montar un instrumento como lo monta una pista: sus mandos, su muestra, sus
   búferes y el tempo. */
function instMontar(ctx, host, dev) {
  const def = INSTS[dev.type]; if (!def) return null;
  const b = def.esRack || def.conDev ? def.build(ctx, host, dev) : def.build(ctx);
  b._dev = dev;
  Object.keys(dev.params || {}).forEach(k => { try { b.set(k, dev.params[k]); } catch (e) { globalThis.calla?.(e) } });
  if (dev.sampleBufId && host && host.bufs && host.bufs.has(dev.sampleBufId)) b.buf = clipDiscoInst(host.bufs.get(dev.sampleBufId), dev.sampleBufId);
  if (b.setBuffers && host && host.bufs) b.setBuffers(host.bufs);
  if (b.set && host && host.P) { try { b.set('bpm', host.P.bpm); } catch (e) { globalThis.calla?.(e) } }
  return b;
}
/* RACKS · SIN SELECTOR (16-nov-2026): la Cadena de instrumentos tuvo un
   SELECTOR (`sel`: TODAS, o sólo la rama 1…8). Se quitó a petición de Lord
   Labsubs: suenan siempre las ramas cuya zona coge la nota. Un proyecto que lo
   llevaba pierde su valor, su carril y lo que una macro le hacía. */
function rackSinSelector(proj) {
  const ts = (proj && proj.tracks) || [];
  ts.forEach(t => {
    const ri = t && t.inst;
    if (!ri || ri.type !== 'rackinst') return;
    const k = AUTO_PRE + ri.id + ':sel';
    if (ri.params) delete ri.params.sel;
    if (t.auto) delete t.auto[k];
    if (Array.isArray(ri.asig)) ri.asig = ri.asig.filter(a => a.d !== k);
  });
}
})(); // ── fin de los nombres propios
