/* ============================================================================
   LOUDIX · la medida, del lado del hilo principal
   El worklet (`lufs-proc`) manda cada 100 ms la energía K-ponderada del tramo
   y su pico real; aquí se hace todo lo demás, según la BS.1770-4 y la EBU
   Tech 3341/3342:
     · MOMENTÁNEA — ventana de 400 ms: los cuatro últimos tramos.
     · CORTO PLAZO — ventana de 3 s: los treinta últimos.
     · INTEGRADA — bloques de 400 ms cada 100 ms, con la puerta ABSOLUTA en
       −70 LUFS y la RELATIVA 10 LU por debajo de la media de lo que pasó la
       primera. La media es de ENERGÍA, no de decibelios.
     · LRA — los valores de corto plazo, cada 100 ms, con la absoluta en −70 y
       la relativa 20 LU por debajo; es la distancia entre el percentil 10 y el
       95.
   Las puertas se resuelven con HISTOGRAMAS de 0,01 LU —cuenta y energía por
   casilla— y no guardando los bloques: el coste es fijo por larga que sea la
   canción y el error de redondeo no pasa de 0,005 LU.

   LA MEDIDA ES DEL DISPOSITIVO, NO DEL NODO: vive en `LUFS_MED`, por `dev.id`,
   y sobrevive a `E.rebuild()`. En el contexto en vivo se reinicia al arrancar
   la reproducción desde parado —el ancla del transporte, `transporte(a)`, que
   llega con `on`— y con el botón RESET; con el transporte parado la integrada,
   el LRA y el pico real se quedan quietos, y la momentánea y la de corto plazo
   siguen midiendo lo que entre. En un contexto OFFLINE cada asa lleva su
   medidor propio e integra siempre: la exportación no pisa lo que se ve.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { lufsMedidor, rndFuera, rndCanal, rndLista, rndObjetivo, rndTirar, rndDisparar, rndAnimar, rndPanel });
Object.defineProperties(globalThis, { LUFS_OBJ: { get: () => LUFS_OBJ, enumerable: true, configurable: true }, LUFS_MIN: { get: () => LUFS_MIN, enumerable: true, configurable: true }, LUFS_HIST: { get: () => LUFS_HIST, enumerable: true, configurable: true }, lufsL: { get: () => lufsL, enumerable: true, configurable: true }, lufsDesde: { get: () => lufsDesde, enumerable: true, configurable: true }, LufsMedidor: { get: () => LufsMedidor, enumerable: true, configurable: true }, rndNoVale: { get: () => rndNoVale, enumerable: true, configurable: true } });
const LUFS_OBJ = [['STREAMING', -14], ['APPLE', -16], ['EBU R128', -23], ['ATSC A/85', -24], ['CLUB', -8]];
const LUFS_MIN = -70, LUFS_PASO = 0.01, LUFS_NB = 8000;   // casillas de −70 a +10 LUFS
const LUFS_HIST = 600;                                       // 60 s de historia a 10 por segundo
const lufsL = e => e > 0 ? -0.691 + 10 * Math.log10(e) : -Infinity;
const lufsCasilla = l => Math.max(0, Math.min(LUFS_NB - 1, Math.floor((l - LUFS_MIN) / LUFS_PASO)));
const lufsCentro = j => LUFS_MIN + (j + 0.5) * LUFS_PASO;
/* La primera casilla cuyo centro queda por ENCIMA de una puerta. */
const lufsDesde = g => Math.max(0, Math.floor((g - LUFS_MIN) / LUFS_PASO - 0.5) + 1);
class LufsMedidor {
  constructor(on) {
    this.on = !!on;
    this.hist = new Float32Array(LUFS_HIST * 2); this.hPos = 0; this.hN = 0;
    this.sub = new Float64Array(30);
    this.cI = new Float64Array(LUFS_NB); this.eI = new Float64Array(LUFS_NB);
    this.cS = new Float64Array(LUFS_NB); this.eS = new Float64Array(LUFS_NB);
    this.reset();
  }
  reset() {
    this.sub.fill(0); this.pos = 0;
    this.cI.fill(0); this.eI.fill(0); this.nA = 0; this.eA = 0;
    this.cS.fill(0); this.eS.fill(0); this.nSa = 0; this.eSa = 0;
    this.nInt = 0; this.tp = 0;
    this.m = -Infinity; this.s = -Infinity; this.i = -Infinity; this.lra = null;
    this.version = (this.version || 0) + 1;
  }
  /* Un tramo de 100 ms: su energía K-ponderada y su pico real. `integra` dice
     si cuenta para la integrada, el LRA y el pico. */
  bloque(e, tp, integra) {
    const sub = this.sub;
    sub[this.pos] = e; this.pos = (this.pos + 1) % 30;
    let e4 = 0, e30 = 0;
    for (let k = 1; k <= 30; k++) { const v = sub[(this.pos - k + 30) % 30]; e30 += v; if (k <= 4) e4 += v; }
    e4 /= 4; e30 /= 30;
    this.m = lufsL(e4); this.s = lufsL(e30);
    const h = this.hPos * 2;
    this.hist[h] = this.m; this.hist[h + 1] = this.s;
    this.hPos = (this.hPos + 1) % LUFS_HIST; if (this.hN < LUFS_HIST) this.hN++;
    if (!integra) return;
    this.nInt++;
    if (tp > this.tp) this.tp = tp;
    if (this.nInt >= 4 && this.m > LUFS_MIN) {
      const j = lufsCasilla(this.m); this.cI[j]++; this.eI[j] += e4; this.nA++; this.eA += e4;
    }
    if (this.nInt >= 30 && this.s > LUFS_MIN) {
      const j = lufsCasilla(this.s); this.cS[j]++; this.eS[j] += e30; this.nSa++; this.eSa += e30;
    }
    this.calcular();
  }
  calcular() {
    // integrada: la puerta relativa sale de la media de lo que pasó la absoluta
    if (this.nA) {
      let c = 0, e = 0;
      for (let j = lufsDesde(lufsL(this.eA / this.nA) - 10); j < LUFS_NB; j++) { c += this.cI[j]; e += this.eI[j]; }
      this.i = c ? lufsL(e / c) : -Infinity;
    } else this.i = -Infinity;
    // LRA: percentiles 10 y 95 de los valores de corto plazo que pasan las dos puertas
    if (this.nSa) {
      const j0 = lufsDesde(lufsL(this.eSa / this.nSa) - 20);
      let N = 0;
      for (let j = j0; j < LUFS_NB; j++) N += this.cS[j];
      if (N) {
        const k10 = Math.round((N - 1) * 0.10), k95 = Math.round((N - 1) * 0.95);
        let acum = 0, p10 = null, p95 = null;
        for (let j = j0; j < LUFS_NB && p95 === null; j++) {
          acum += this.cS[j];
          if (p10 === null && acum > k10) p10 = lufsCentro(j);
          if (acum > k95) p95 = lufsCentro(j);
        }
        this.lra = Math.max(0, p95 - p10);
      } else this.lra = null;
    } else this.lra = null;
  }
  /* El ancla del transporte: arrancar desde parado reinicia la medida. */
  transporte(on) {
    if (on && !this.on) this.reset();
    this.on = !!on;
  }
  get segundos() { return this.nInt / 10; }
}
const LUFS_MED = new Map();
function lufsMedidor(dev) {
  let m = LUFS_MED.get(dev.id);
  if (!m) LUFS_MED.set(dev.id, m = new LufsMedidor(typeof E !== 'undefined' && E && E.playing));
  return m;
}

/* ============================ RANDOMER ============================
   Un dado para los mandos de OTRO dispositivo de la cadena del canal: se
   elige cuál, se dice cuánto y se tira. Pedido por Lord Labsubs el
   6-oct-2026, que eligió las tres cosas que deciden cómo es:
     · vive con los MODULADORES —`fam: 'mod'`, en la cadena de audio— porque
       la cadena de audio es la única que hay en todas partes: pistas de audio
       y MIDI, retornos y máster;
     · la CANTIDAD es cuánto se aleja cada mando de donde está, no cuántos
       mandos cambian;
     · el volumen de salida, la ganancia y la mezcla seca/húmeda no se tocan.
   No es un modulador de rutas: no corre, no tiene reloj ni vías, y sólo hace
   algo cuando se pulsa el dado. Por eso la ficha lleva `sinVia` y
   `compilarMods` lo salta.

   LA CUENTA. Cada mando se normaliza con SU carril de automatización
   (`autoLaneDeParam`: lineal o logarítmico, con su escalón), se sortea un
   punto del recorrido y el mando va hacia él la proporción que diga la
   cantidad: n' = n + (u − n)·c. Con c = 1 es un valor cualquiera del
   recorrido, uniforme; con c pequeño, una variación alrededor de lo que había
   —y un conmutador, que necesita medio paso para cambiar de opción, casi
   nunca salta—. Se reparte en RECORRIDO DE MANDO, como las rutas: en el corte
   de un filtro el azar va en octavas.
   Aquí SÍ vale `Math.random`, como en el dado de ModMax: es una tirada que se
   guarda en el proyecto, no algo que tenga que repetirse.

   LO QUE NO SE TOCA. Ningún volumen, salida, ganancia, entrada, techo,
   makeup, mezcla ni NIVEL, sea del dispositivo, de un oscilador, de una
   banda o de un pad: una tirada cambia el sonido, pero no puede disparar el
   nivel ni dejar mudo nada —dos osciladores de Raids sorteados a −55 dB son
   un instrumento callado—. Se decide por el NOMBRE del mando, que es lo que
   tienen en común «Volumen», «Nivel» o «Mezcla» en treinta dispositivos con
   claves distintas, y así un dispositivo nuevo queda cubierto sin tocar
   nada. Además, por clave, el choke de cada pad —es la estructura del kit,
   no su sonido— y tres que no son sonido: `sel`, la ranura que enseña el
   panel de Chompler; `bpm`, el tempo que el motor le pasa a Modulor; y `vc`,
   los compases que vuelcan AuralBeats y AuralSEQ. `probar_randomer` repasa
   una lista de claves conocidas, por si un nombre cambia. */
/* «Origen n» y «Destino n» son el CABLEADO de una matriz de modulación
   (Raids, Surgeon, HarmOSC, Texcel, Mixtronium, ANS58, Trashpler, FourMS): una
   tirada que lo sortea no varía el sonido, lo recablea —y con un origen que no
   es un LFO, el multiplicador de la ranura se esconde—. La cantidad y el
   multiplicador sí entran. Por NOMBRE, con el número detrás: «Destino osc 1»
   de Modulor y el «Destino» de un LPG no son matriz. */
const RND_FUERA_NOMBRE = /^(Volumen|Salida|Nivel|Mezcla|Ganancia|Makeup|Techo|Entrada|Origen \d|Destino \d)\b/;
const RND_FUERA_CLAVE = new Set(['choke', 'sel', 'bpm', 'vc']);
function rndFuera(p) {
  const k = String(p.k || ''), i = k.indexOf('/');
  if (k === '_on') return true;               // el bypass no se echa a los dados
  return RND_FUERA_NOMBRE.test(p.n || '') || RND_FUERA_CLAVE.has(i > 0 ? k.slice(i + 1) : k);
}
/* Lo que no sale en la lista: ningún Randomer —él mismo incluido— y los
   analizadores, que no suenan. */
const rndNoVale = d => !d || d.type === 'randomer' || esAnalizador(d.type);
/* El canal donde está puesto: el dado sólo alcanza a SU cadena. */
function rndCanal(dev) {
  return (P.tracks || []).concat(P.returns || [], [P.master]).find(c => c && devEsta(c, dev)) || null;
}
/* El desplegable: los dispositivos del canal, con el mismo nombre que les
   pone el selector de automatización —«Raids», «2 · Filtr», «M1 · ARPeg»—.
   Se guarda el ID, no la posición: la lista cambia en cuanto se añade o se
   quita un dispositivo, y una posición guardada pasaría a apuntar a otro. */
function rndLista(c, dev) {
  const out = [['', T('— elige un dispositivo —'), '']], vistos = new Set();
  if (c) autoDispositivos(c).forEach(x => {
    if (vistos.has(x.dev.id) || rndNoVale(x.dev)) return;
    vistos.add(x.dev.id); out.push([x.dev.id, x.grupo, '']);
  });
  return out;
}
/* El elegido, con sus grupos —uno, salvo que algún día un dispositivo salga
   en varios—, o null si ya no está en la cadena. */
function rndObjetivo(dev, c) {
  c = c || rndCanal(dev);
  const id = dev.params.dest;
  if (!c || !id) return null;
  const g = autoDispositivos(c).filter(x => x.dev.id === id && !rndNoVale(x.dev));
  return g.length ? { c, dev: g[0].dev, grupos: g } : null;
}
/* La tirada. Devuelve cuántos mandos ha movido. No apila el deshacer: lo
   apila quien la llama, para que una tirada sea UN paso. */
function rndTirar(dev, azar) {
  const ob = rndObjetivo(dev); if (!ob) return 0;
  const al = azar || Math.random;
  const c = ob.c, obj = ob.dev, cant = clamp(+dev.params.cant || 0, 0, 100) / 100;
  let n = 0, rehacer = false;
  ob.grupos.forEach(({ meta, grupo }) => (meta.p || []).forEach(p => {
    if (!autoAutomatizable(p)) return;
    if (rndFuera(p)) return;
    const pad = autoPadPartes(p.k);
    const l = autoLaneDeParam(obj, p, grupo);
    if (!(l.max > l.min)) return;
    let cur;
    if (pad) { const pd = (obj.params.pads || {})[pad.nota]; if (!pd) return; cur = pd[pad.k]; }
    else cur = obj.params[p.k];
    if (p.opts) cur = Math.max(0, p.opts.indexOf(cur));
    cur = +cur; if (!isFinite(cur)) cur = l.def;
    const n0 = 1 - l.aY(cur);
    let v = l.deY(1 - (n0 + (al() - n0) * cant));
    /* Las opciones que tiene AHORA —el tipo de Filtr según su modelo—, que
       pueden haber cambiado con el modelo sorteado un renglón antes. */
    if (p.nDe) v = Math.min(v, Math.max(1, p.nDe(obj)) - 1);
    const r = ponerValorDev(c, autoPartes(l.k), v, { hook: true });
    if (!r) return;
    if (r === 'rehacer') rehacer = true;
    n++;
  }));
  if (rehacer) E.rebuild();
  return n;
}
/* LA TIRADA ENTERA, con su paso de deshacer y su aviso. La llaman el botón
   del panel y el mapeo MIDI (`mapPonerBoton`, `boton|<canal>|dado|<id>`), así
   que pulsar el dado y pulsar el pad que lo tiene asignado son lo mismo.
   Devuelve cuántos mandos movió. */
function rndDisparar(dev) {
  const ob = rndObjetivo(dev);
  if (!ob) { toast(T('Elige primero el dispositivo al que tirar el dado')); return 0; }
  const nom = (ob.grupos[0] || {}).grupo || '';
  H.push();
  const n = rndTirar(dev);
  if (!n) { H.soltar(1); toast(T('«{x}» no tiene mandos que el dado pueda mover').replace('{x}', nom)); return 0; }
  toast((n === 1 ? T('Randomer · 1 mando de «{x}» al {p} %') : T('Randomer · {n} mandos de «{x}» al {p} %').replace('{n}', n))
    .replace('{x}', nom).replace('{p}', Math.round(+dev.params.cant || 0)));
  return n;
}
/* El giro, en el dado que está pintado AHORA: tirar repinta la cadena —los
   mandos del elegido han cambiado— y el botón que se pulsó ya no existe. */
function rndAnimar(dev) {
  const b = document.querySelector('.rnddado[data-rnd="' + dev.id + '"]');
  if (!b) return;
  b.classList.remove('tira'); void b.offsetWidth; b.classList.add('tira');
}
/* La cara de CINCO: aquí el dado se dibuja a 40 px y caben. La de tres es la
   del botoncito de ModMax (`MM_DADO`), que se dibuja a 14. */
const RND_DADO = '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3.6"/>'
  + [[7.6, 7.6], [16.4, 7.6], [12, 12], [7.6, 16.4], [16.4, 16.4]]
    .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1.8" fill="currentColor" stroke="none"/>').join('');
/* El panel: el desplegable arriba y, debajo, el mando de la cantidad y el
   dado. Va todo en el `propio` de su única sección porque el dado no es ni
   un mando ni un conmutador: es EL control del aparato y se dibuja grande. */
function rndPanel(dev, apply) {
  const c = rndCanal(dev);
  const caja = el('div', 'rndcaja');
  const b = el('button', 'rnddado');
  const listo = () => { b.disabled = !rndObjetivo(dev, c); };
  /* En una `.modrow`, que es donde el desplegable de destino de LeFou ya
     tiene su estilo en los tres temas. */
  const fsel = el('div', 'modrow');
  fsel.appendChild(selRuta(dev, 'dest', (k, v) => { apply(k, v); listo(); }, rndLista(c, dev), T('Dispositivo'), 160));
  caja.appendChild(fsel);
  const fila = el('div', 'rndfila');
  const d = DEVICES.randomer.p.find(x => x.k === 'cant');
  fila.appendChild(makeKnob(Object.assign({}, d, { size: 36 }), +dev.params.cant,
    v => { dev.params.cant = v; apply('cant', v); }, () => H.push()));
  b.type = 'button';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + RND_DADO + '</svg><span>' + T('Tirar') + '</span>';
  b.title = T('Mueve al azar los mandos del dispositivo elegido');
  b.dataset.rnd = dev.id;
  b.onclick = () => {
    if (!rndDisparar(dev)) return;
    renderChain(); rndAnimar(dev);
  };
  /* Mapeable como un botón más: Aprender lo marca y un pad lo dispara. */
  const ref = c && mapRef(c);
  if (ref) mapRegistrar(b, 'boton|' + ref + '|dado|' + dev.id, null);
  listo();
  fila.appendChild(b);
  caja.appendChild(fila);
  return caja;
}

})(); // ── fin de los nombres propios
