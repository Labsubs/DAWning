/* ============================ GROOVE ============================
   El swing global del proyecto. Retrasa la SEGUNDA nota de cada pareja de
   pasos —lo que hacen todas las cajas de ritmos desde la Linn LM-1— y se
   aplica AL SONAR, no al clip: no mueve ni una nota del archivo, así que
   ponerlo y quitarlo es reversible, el piano roll sigue enseñando la música
   recta y exportar suena exactamente como suena al reproducir.

   LA CONVENCIÓN es la de Roger Linn, que es la que heredaron casi todas las
   demás: el ajuste es el PORCENTAJE del tiempo de la pareja que se lleva la
   primera nota. 50 % es recto —las dos iguales—, 66,67 % es el tresillo
   perfecto —la primera con el doble de tiempo que la segunda— y 75 %, el
   máximo, deja la segunda a mitad de camino del paso siguiente.

   Es el ÚNICO swing de DAWning. Hubo otros dos, en la convención de «% del
   paso que se retrasa el paso impar» —el tresillo en 33 y no en 66—: el de
   BeatCells, que se fue el 23-sep-2026, y el de la cuantización del piano
   roll, el 24-sep-2026. La conversión, por si vuelve a hacer falta:
   retraso = (pct − 50) / 50 × paso.

   LAS MÁQUINAS no se distinguen por el algoritmo —es el mismo en todas— sino
   por lo que te dejan pedir, y eso sí cambia lo que se oye. Por eso el
   selector no es un adorno: elegir máquina cambia la lista de valores.

   Lo que está documentado y de dónde sale:
   · MPC60 — del manual del aparato: «The range of values is from 50% to 75%»,
     con 50 % recto y 66 % como swing perfecto, aplicado a la segunda nota de
     cada pareja de 1/16 o de 1/8. Resolución de 1 %.
   · TR-909 — Roland nunca publicó los valores de sus siete posiciones de
     SHUFFLE, pero sí se conoce el reparto en pulsos de reloj: retrasa cada
     1/16 par 2/96, 4/96, 6/96, 8/96, 10/96 y 12/96 de pulso. Como un 1/16 son
     24/96, eso da 54,17 · 58,33 · 62,5 · 66,67 · 70,83 y 75 %, con la primera
     posición recta. El tresillo exacto le cae en la quinta.
   · LinnDrum — seis posiciones fijas: 50, 54, 58, 62, 66 y 71 %. Son las de
     la LM-1.

   La lista tuvo siete máquinas y se podó a las que suenan distinto: el
   MPC3000 daba exactamente lo mismo que el MPC60, y el SP-1200 y el DMX lo
   mismo que el LinnDrum —misma familia, mismo algoritmo—, así que elegirlos
   no cambiaba nada. Un proyecto que traiga sus nombres se recoloca solo, en
   `migrarProyecto`, sobre la que suena igual: nadie pierde su swing.

   La figura es 1/16 salvo que se pida 1/8. No sigue a la rejilla del proyecto
   a propósito: la rejilla se cambia para dibujar, y no debería cambiar cómo
   suena el tema sin que nadie lo pida. */
const GROOVES = {
  off:     { n: 'Recto', pasos: [50] },
  mpc60:   { n: 'MPC60', cont: 1, min: 50, max: 75 },
  tr909:   { n: 'TR-909', pasos: [50, 54.17, 58.33, 62.5, 66.67, 70.83, 75] },
  linn:    { n: 'LinnDrum', pasos: [50, 54, 58, 62, 66, 71] }
};
const GROOVE_ORDEN = ['off', 'mpc60', 'tr909', 'linn'];
/* Las que se podaron, y adónde va cada una. Daban el mismo resultado que su
   equivalente, así que esto no cambia cómo suena ningún proyecto. */
const GROOVE_RETIRADOS = { mpc3000: 'mpc60', sp1200: 'linn', dmx: 'linn' };

/* El valor que se está pidiendo de verdad, en la convención de Linn.
   Se guarda SIEMPRE el porcentaje, también con una máquina de posiciones
   fijas, y se ajusta a la más cercana al leerlo. Así, pasar del MPC60 al 63 %
   a LinnDrum suena a 62 y volver al MPC60 devuelve el 63: cambiar de máquina
   para comparar no te destruye el ajuste. */
function grooveValor(G) {
  const g = GROOVES[(G && G.m) || 'off'] || GROOVES.off;
  const v = +(G && G.amt);
  if (!isFinite(v)) return 50;
  if (g.cont) return clamp(v, g.min, g.max);
  return g.pasos.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
}
function groovePaso(G) { return (G && +G.fig === 8) ? 0.5 : 0.25; }   // pulsos por paso
/* Retraso del paso impar, en pulsos. 0 si no hay groove. */
function grooveDesv(P2) {
  const G = P2 && P2.groove;
  if (!G || !G.m || G.m === 'off') return 0;
  return (grooveValor(G) - 50) / 50 * groovePaso(G);
}
/* Cuánto puede llegar a moverse una nota. Lo necesita quien recoja notas por
   ventanas: una nota recta que cae justo ANTES de la ventana puede entrar en
   ella al retrasarse, y si no se amplía la búsqueda se pierde. */
function grooveMax(P2) { return Math.max(0, grooveDesv(P2)); }

/* La única función que mueve nada. Todo lo que quiera «seguir al groove»
   —los clips y los dispositivos que generan— pasa por aquí, y por eso todo
   cae sobre la misma rejilla desplazada en vez de sobre siete parecidas.

   No mueve notas sueltas: deforma el TIEMPO. Cada pareja de pasos ocupa `2p`;
   el primero se estira hasta `p + d` y el segundo se encoge en lo que sobra,
   en recta, y cada nota cae donde la lleve esa deformación. Es la de la MPC,
   la de BouncingGrooves y la de BeatFlux (`bfGroove`, en el worklet): la
   misma cuenta.
   Una nota clavada en un paso cae donde caía con la regla de antes —el paso
   impar, `d` más tarde; el par, quieto—. Lo que cambia es lo de en medio: una
   nota humanizada se mueve casi lo que su paso, y una que cae entre dos
   —una fusa, un golpe de un ratchet— se mueve en proporción, así que nada
   cambia de orden. Hasta el 10-oct-2026 se movía la nota cuyo paso MÁS
   CERCANO era impar, entera; con un ratchet volcado a clip y swing alto, el
   segundo golpe caía detrás del tercero. Lo cambió Lord Labsubs. */
/* El proyecto con el groove quitado, para quien escribe notas en un clip.
   Un clip se toca SIEMPRE con el groove —`gatherMidi` lo aplica al sonar—, así
   que lo que se vuelca a clip tiene que ir recto: volcado ya desplazado, el
   paso impar se desplazaba DOS veces —la nota ya retrasada se volvía a
   deformar—. En tresillo, la semicorchea que suena en 0,333 del pulso sonaba
   en 0,417.
   Lo usan los tres generadores que vuelcan a clip: BeatCells, MiniSQ y
   Turing Maschina. */
function proyectoRecto(P2) {
  return Object.assign({}, P2, { groove: Object.assign({}, P2 && P2.groove, { m: 'off' }) });
}
function grooveAplicar(P2, pulso) {
  const d = grooveDesv(P2);
  if (!d) return pulso;
  const p = groovePaso(P2.groove);
  const k = Math.floor(pulso / (2 * p)), y = pulso - 2 * k * p;
  return 2 * k * p + (y < p ? y * (p + d) / p : p + d + (y - p) * (p - d) / p);
}

/* ============================================================================
   RACKS · EL RECORRIDO DE LOS DISPOSITIVOS ANIDADOS
   Hasta el 15-nov-2026 un canal tenía sus dispositivos en tres sitios planos
   —`midiChain`, `inst` y `chain`— y medio archivo los buscaba así: un
   `(c.chain || []).find(x => x.id === id)`, un `.includes(dev)`, un
   `forEach` por pistas, retornos y máster. Con los Racks un dispositivo puede
   vivir DENTRO de otro: un Rack lleva `ramas`, y cada rama es un canal en
   pequeño, con sus mismas tres casillas (`midiChain`, `inst`, `chain`), que
   a su vez pueden llevar otro Rack. Una búsqueda plana no lo encontraría y no
   lo diría: el mando no se automatiza, el preset no ve el destino, la cadena
   lateral queda colgando.
   Por eso todo lo que BUSCA un dispositivo o los RECORRE TODOS pasa por aquí.
   Lo que sólo mira el nivel de arriba —construir la cadena de un canal, la
   tira del mezclador— sigue mirando `chain`: un Rack es un dispositivo más en
   ella y se ocupa él de lo suyo.
   Las ASAS (lo que monta el motor) siguen la misma forma: el asa de un Rack
   lleva las de dentro en `hijos`, y `asasRecorrer` baja por ahí.
   Fase 0 (15-nov-2026): sin ningún Rack todavía, todo esto devuelve
   exactamente lo de antes, en el mismo orden.
   ========================================================================== */
/* Las ramas de un dispositivo: las de un Rack, o ninguna. */
function devRamas(d) { return (d && Array.isArray(d.ramas)) ? d.ramas : []; }
/* Recorre los dispositivos de un canal —o de una rama— en ORDEN DE SEÑAL:
   la cadena MIDI, el instrumento y la cadena de audio, y dentro de cada Rack
   sus ramas en orden, antes de seguir con lo que va detrás de él.
   `f(d, lista, i, nivel, canal)`: `lista` es el array donde vive (null para
   el instrumento), `canal` el canal o la rama que lo contiene. Si `f`
   devuelve `true`, el recorrido para. */
function devsRecorrer(c, f, nivel) {
  if (!c) return false;
  nivel = nivel | 0;
  const lista = l => {
    if (!Array.isArray(l)) return false;
    for (let i = 0; i < l.length; i++) {
      const d = l[i]; if (!d) continue;
      if (f(d, l, i, nivel, c) === true) return true;
      const rs = devRamas(d);
      for (let k = 0; k < rs.length; k++) if (devsRecorrer(rs[k], f, nivel + 1)) return true;
    }
    return false;
  };
  if (lista(c.midiChain)) return true;
  if (c.inst) {
    if (f(c.inst, null, 0, nivel, c) === true) return true;
    const rs = devRamas(c.inst);
    for (let k = 0; k < rs.length; k++) if (devsRecorrer(rs[k], f, nivel + 1)) return true;
  }
  return lista(c.chain);
}
/* Todos, en una lista. `cuales`: 'audio' sólo los de las cadenas de audio,
   'midi' sólo los de las cadenas MIDI; sin nada, todos. */
function devsDe(c, cuales) {
  const r = [];
  devsRecorrer(c, (d, l, i, n, cc) => {
    if (cuales === 'audio' && (!l || l !== cc.chain)) return;
    if (cuales === 'midi' && (!l || l !== cc.midiChain)) return;
    r.push(d);
  });
  return r;
}
/* Las listas donde viven dispositivos, a cualquier profundidad, con su clase:
   `{ lista, k: 'fx' | 'mfx', canal, nivel }`. Lo que QUITA o SUSTITUYE
   necesita el array, no el dispositivo. */
function devListas(c) {
  const r = [];
  const va = (cc, nivel) => {
    if (!cc) return;
    if (Array.isArray(cc.midiChain)) r.push({ lista: cc.midiChain, k: 'mfx', canal: cc, nivel });
    if (Array.isArray(cc.chain)) r.push({ lista: cc.chain, k: 'fx', canal: cc, nivel });
  };
  va(c, 0);
  devsRecorrer(c, (d, l, i, nivel) => { devRamas(d).forEach(rm => va(rm, nivel + 1)); });
  return r;
}
/* Si un dispositivo está en un canal, a cualquier profundidad. */
function devEsta(c, dev) {
  if (!dev) return false;
  return devsRecorrer(c, d => d === dev);
}
/* El dispositivo de un canal con ese id, a cualquier profundidad. */
function devPorId(c, id) {
  if (id == null) return null;
  let r = null;
  devsRecorrer(c, d => { if (d.id === id) { r = d; return true; } });
  return r;
}
/* Dónde vive: `{ lista, i, canal, nivel }` (con `lista` null si es el
   instrumento), o null. */
function devDonde(c, dev) {
  let r = null;
  devsRecorrer(c, (d, l, i, nivel, cc) => { if (d === dev) { r = { lista: l, i, canal: cc, nivel }; return true; } });
  return r;
}
/* Los canales del proyecto donde puede haber dispositivos: pistas, retornos y
   máster. `proj` es `P` si no se dice otra cosa (la migración trae el suyo). */
function devCanales(proj) {
  const p = proj || (typeof P !== 'undefined' ? P : null);
  if (!p) return [];
  return (p.tracks || []).concat(p.returns || [], p.master ? [p.master] : []).filter(Boolean);
}
/* Todos los dispositivos del proyecto, con su canal de arriba. */
function devsProyecto(proj, cuales) {
  const r = [];
  devCanales(proj).forEach(c => devsDe(c, cuales).forEach(d => r.push({ d, c })));
  return r;
}
/* El canal de arriba —pista, retorno o máster— donde vive un dispositivo. */
function devCanalDe(dev, proj) {
  return devCanales(proj).find(c => devEsta(c, dev)) || null;
}
/* ---- las asas ---- */
/* Recorre una lista de asas y las de dentro de cada Rack (`hijos`). Si `f`
   devuelve `true`, para. */
function asasRecorrer(lista, f) {
  if (!Array.isArray(lista)) return false;
  for (const h of lista) {
    if (!h) continue;
    if (f(h) === true) return true;
    if (Array.isArray(h.hijos) && asasRecorrer(h.hijos, f)) return true;
  }
  return false;
}
/* El asa de un dispositivo —por el objeto o por su id— en una lista de asas. */
function asaDe(lista, dev) {
  let r = null;
  const id = dev && typeof dev === 'object' ? null : dev;
  asasRecorrer(lista, h => {
    if (h._dev && (id != null ? h._dev.id === id : h._dev === dev)) { r = h; return true; }
  });
  return r;
}
/* RACKS · LOS ANALIZADORES DENTRO DE UNA CADENA (18-nov-2026): el asa de un
   dispositivo del canal que se mira, a cualquier nivel —dentro de una Cadena,
   de una Cadena de dentro o de una rama de la Cadena de instrumentos—. La
   usan los que miran la señal desde el panel: el espectro de los
   ecualizadores, VScope, Spektra y OSCope. Antes buscaban sólo en el primer
   nivel (`curChannel().devs()`) y dentro de una Cadena no pintaban nada.
   El de una ventana de efecto puede ser de otro canal: `manejadorDe`. */
function asaVista(dev) {
  const ch = typeof curChannel === 'function' ? curChannel() : null;
  if (!ch || typeof E === 'undefined' || !E) return null;
  const h = (ch.kind === 'trk' || ch.kind === 'ret') && E.nodes ? E.nodes.get(ch.t.id) : null;
  return asaDe(h ? asasCanal(h) : (ch.devs() || []), dev) || (dev && dev.id ? manejadorDe(dev) : null);
}

