/* ============================================================================
   DAWning · modelo de proyecto y motor
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { nodoSalida, panLeyFactor, segFuente, clipFuenteMarcas, pulsosFuente, tramosPorTempo, warpInterp, warpAnclas, correrContenido });
Object.defineProperties(globalThis, { uid: { get: () => uid, enumerable: true, configurable: true }, clamp: { get: () => clamp, enumerable: true, configurable: true }, dbToGain: { get: () => dbToGain, enumerable: true, configurable: true }, PAN_LEYES: { get: () => PAN_LEYES, enumerable: true, configurable: true }, PAN_LEY_NOMBRE: { get: () => PAN_LEY_NOMBRE, enumerable: true, configurable: true }, gainToDb: { get: () => gainToDb, enumerable: true, configurable: true }, NOTE_NAMES: { get: () => NOTE_NAMES, enumerable: true, configurable: true }, SCALES: { get: () => SCALES, enumerable: true, configurable: true }, warpMarcas: { get: () => warpMarcas, enumerable: true, configurable: true }, marcasFirma: { get: () => marcasFirma, enumerable: true, configurable: true }, warpSeg: { get: () => warpSeg, enumerable: true, configurable: true }, warpSrcEn: { get: () => warpSrcEn, enumerable: true, configurable: true } });

const uid = (() => { let n = 0; return p => `${p}${(++n).toString(36)}${Date.now().toString(36).slice(-4)}`; })();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dbToGain = d => Math.pow(10, d / 20);
/* LA SALIDA de los efectos que no la tenían (11-oct-2026): Revolution, Dalai,
   Chorus, Filtr y aTuna. Un GainNode al final; el mando se desliza 5 ms para
   que moverlo no haga escalones —de golpe al montar, como la Cantidad de
   Filtr—. A 0 dB es la identidad: insertar y no tocar no cambia el sonido. */
function nodoSalida(ctx) {
  const g = ctx.createGain();
  let listo = false;
  Promise.resolve().then(() => { listo = true; });
  return { g, poner(dB) {
    const v = dbToGain(+dB || 0);
    if (listo) g.gain.setTargetAtTime(v, ctx.currentTime, 0.005); else g.gain.value = v;
  } };
}

/* ============================================================================
   REGLA DE PANORAMA (pan law)
   El StereoPannerNode del navegador reparte a potencia constante: en el centro
   cada lado recibe 0,707 y en un extremo el lado que suena recibe 1. O sea que
   una fuente panoramizada del todo suena 3 dB MÁS fuerte en su canal que en el
   centro, y al panoramizar sube el nivel sin que nadie lo haya pedido.
   La regla es una compensación encima de eso, expresada como lo que se atenúa
   en los extremos:
     ·  0 dB — lo que hacía DAWning hasta ahora: potencia constante.
     · −3 dB — el pico del canal se queda donde estaba a lo largo de todo el
               recorrido: es la de «amplitud igual», la más habitual al mezclar.
     · −6 dB — extremos claramente por debajo del centro, la de las mesas de
               directo, para que abrir un canal a un lado no lo dispare.
   Se guarda EN EL PROYECTO, no en los ajustes de la máquina: cambia la mezcla,
   así que tiene que viajar con el archivo y con lo que se exporte. Un proyecto
   guardado antes de que existiera abre con 0 y suena exactamente igual. */
const PAN_LEYES = [0, 3, 6];
const PAN_LEY_NOMBRE = ['0 dB · potencia constante', '−3 dB', '−6 dB'];
const panLeyDb = () => PAN_LEYES[Math.round((P && P.panLaw) || 0)] || 0;
/* Ganancia de compensación para una posición de paneo.
   La forma NO es una recta en dB sobre |pan|: sigue la curva del propio
   panner, elevada al exponente que hace falta para llegar a −k dB en el tope.
   La diferencia se midió y es la que separa una regla de verdad de una que
   sólo acierta en los extremos: con la recta quedaba un bulto de 0,8 dB a
   mitad de recorrido en material mono y de 1,65 dB en estéreo; con esta forma
   el nivel se queda plano en TODO el recorrido —0,01 dB— y de paso cada regla
   cae donde tiene sentido: −3 dB deja plana una fuente mono y −6 dB una
   estéreo correlacionada, que es lo que sale de un instrumento en una pista. */
function panLeyFactor(pan, k) {
  if (!k) return 1;
  // ganancia del canal que suena, relativa al centro, tal como la define la
  // especificación del StereoPannerNode
  const g = Math.SQRT2 * Math.cos((1 - Math.min(1, Math.abs(pan || 0))) * Math.PI / 4);
  return Math.pow(g, -k / 3.0103);
}
const gainToDb = g => g <= 0.00001 ? -Infinity : 20 * Math.log10(g);
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALES = {
  'Mayor': [0, 2, 4, 5, 7, 9, 11], 'Menor natural': [0, 2, 3, 5, 7, 8, 10],
  'Menor armónica': [0, 2, 3, 5, 7, 8, 11], 'Dórico': [0, 2, 3, 5, 7, 9, 10],
  'Frigio': [0, 1, 3, 5, 7, 8, 10], 'Frigio dominante': [0, 1, 4, 5, 7, 8, 10],
  'Lidio': [0, 2, 4, 6, 7, 9, 11], 'Mixolidio': [0, 2, 4, 5, 7, 9, 10],
  'Locrio': [0, 1, 3, 5, 6, 8, 10], 'Pentatónica menor': [0, 3, 5, 7, 10],
  'Blues': [0, 3, 5, 6, 7, 10], 'Cromática': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
};
/* ============================================================================
   Marcadores de warp
   Un marcador ata un instante de la fuente (en segundos) a un pulso del clip.
   Sin marcadores el mapeo es el de siempre: lineal, con una sola velocidad
   global sacada de clipBpm. Con marcadores pasa a ser lineal a trozos, que es
   lo que permite cuadrar material tocado a mano —donde el tempo respira— en vez
   de estirar todo el clip por igual.

   Se guardan ordenados por pulso y en coordenadas de UNA repetición, así que un
   clip en bucle repite el mismo mapeo en cada vuelta.
   ========================================================================== */
const warpMarcas = c => (c.marks && c.marks.length) ? c.marks : null;

/* DEL CONTENIDO A LA FUENTE: los segundos de fuente que hay entre los pulsos
   `a` y `b` del CONTENIDO de un clip de audio, sin marcadores.
   · Con WARP el clip sigue al pulso: un pulso son 60/clipBpm segundos de
     fuente, diga lo que diga el mapa de tempo.
   · SIN WARP el clip suena a su velocidad, así que un pulso son los segundos
     que dura ESE pulso en el mapa de tempo, contados desde donde empieza el
     clip —`inicio`, si el clip se está moviendo y aún no ha llegado—.
   Se calculaba en todas partes con el tempo del cabezal (`E.b2s`) por la
   velocidad del clip. Con un solo tempo es lo mismo; con dos, arrancado en la
   zona del segundo, un clip sin warp leía de otro sitio y a otra velocidad. */
function segFuente(c, a, b, inicio) {
  if (c.warp) return (b - a) * 60 / (c.clipBpm || P.bpm || 120);
  const s0 = inicio != null ? inicio : (c.start || 0);
  return tempoB2S(s0 + b) - tempoB2S(s0 + a);
}
/* LA FUENTE DE UN CLIP CON MARCADORES, para DIBUJARLO (18-nov-2026). Lo vio
   Lord Labsubs: movía un marcador de flux, el clip SONABA distinto y su onda
   en el arreglo seguía igual. El arreglo y la pantalla del Push contaban la
   fuente con `segFuente`, que es «sin marcadores» por definición; el motor y
   el editor de audio la cuentan con las anclas de los marcadores. Esto da lo
   mismo que el motor: `b` → segundos de fuente, con las anclas y la velocidad
   del clip. Sin marcadores devuelve null y se dibuja como siempre. */
function clipFuenteMarcas(c) {
  if (!warpMarcas(c)) return null;
  const speed = c.warp ? (P.bpm || 120) / (c.clipBpm || P.bpm || 120) : 1, pts = warpAnclas(c, bucCont(c), speed);
  return b => warpInterp(pts, b, speed);
}
/* Para la firma de lo que se repinta: dónde está cada marcador, no cuántos hay. */
const marcasFirma = c => (c.marks || []).map(m => m.b + ':' + m.s).join(',');
/* Lo contrario: cuántos pulsos del contenido ocupan `seg` segundos de fuente
   a partir del pulso `a` del contenido. Negativo, hacia atrás. */
function pulsosFuente(c, seg, a, inicio) {
  if (c.warp) return seg * (c.clipBpm || P.bpm || 120) / 60;
  const s0 = (inicio != null ? inicio : (c.start || 0)) + (a || 0);
  return tempoS2B(tempoB2S(s0) + seg) - s0;
}
/* Con marcadores el clip va warpeado, y fuera de ellos sigue con la velocidad
   del clip sobre el tempo del PROYECTO —el del punto 0—, no el del cabezal:
   `speed` es P.bpm / clipBpm y el producto da los 60/clipBpm de siempre. */
const warpSeg = (db, speed) => db * 60 / (P.bpm || 120) * speed;
/* Parte los tramos de un clip donde cambia el tempo. Un evento del worklet lee
   a UNA velocidad, y un clip con warp que cruza un cambio de tempo tiene que
   cambiar de velocidad ahí: sin partirlo sonaba entero a la del tempo de donde
   arrancó —medido: un clip a negras, de 120 a 60 en el pulso 8, seguía dando
   un golpe cada medio segundo después del cambio—. Una RAMPA cambia todo el
   rato y se parte en pulsos enteros: la velocidad va a escalones de un pulso.
   El arreglo y el contenido se pasan con `rs` y `c0` —pulso del arreglo =
   rs + pulso del contenido − c0—, y dentro de un tramo la fuente es lineal en
   el contenido, así que los cortes se interpolan. Un clip SIN warp no se parte:
   lee a su velocidad, la que lleve el mapa. */
/* `extra`: más pulsos del arreglo donde cortar —donde cambia el tempo una
   escena del Lanzador (`Engine.lzTempoCortes`)—. */
/* `paso`: cada cuánto se corta una rampa, en pulsos (1 de fábrica). Vinilo
   corta en treintaidosavos: su tono SIGUE a la velocidad, y a escalones de un
   pulso la rampa se oiría como una escalera. */
function tramosPorTempo(tramos, rs, c0, extra, paso) {
  const pz = paso > 0 ? paso : 1;
  const pts = tempoPuntos();
  const ex = (extra || []).filter(x => isFinite(x));
  if (pts.length < 2 && !ex.length) return tramos;
  const out = [];
  for (const tr of tramos) {
    const a = rs + tr.b0 - c0, z = rs + tr.b1 - c0;
    const cortes = ex.filter(x => x > a + 1e-9 && x < z - 1e-9);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[i + 1];
      if (p.b > a + 1e-9 && p.b < z - 1e-9) cortes.push(p.b);
      if (p.curva && q) {
        for (let kb = Math.ceil((Math.max(a, p.b) + 1e-9) / pz); kb * pz < Math.min(z, q.b) - 1e-9; kb++) {
          const b = kb * pz;
          if (b > p.b + 1e-9) cortes.push(b);
        }
      }
    }
    if (!cortes.length) { out.push(tr); continue; }
    cortes.sort((x, y) => x - y);
    const db = tr.b1 - tr.b0;
    let b0 = tr.b0, s0 = tr.s0;
    for (const x of cortes) {
      const cb = tr.b0 + (x - a);
      if (cb <= b0 + 1e-9 || cb >= tr.b1 - 1e-9) continue;
      const sx = tr.s0 + (tr.s1 - tr.s0) * (cb - tr.b0) / db;
      out.push({ b0, b1: cb, s0, s1: sx });
      b0 = cb; s0 = sx;
    }
    out.push({ b0, b1: tr.b1, s0, s1: tr.s1 });
  }
  return out;
}

/* Interpola la lista de anclajes: fuera de los extremos sigue con la velocidad
   global, dentro va lineal a trozos entre marcadores. */
function warpInterp(pts, b, speed) {
  if (b <= pts[0].b) return pts[0].s + warpSeg(b - pts[0].b, speed);
  const u = pts[pts.length - 1];
  if (b >= u.b) return u.s + warpSeg(b - u.b, speed);
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) { const k = (lo + hi) >> 1; if (pts[k].b <= b) lo = k; else hi = k; }
  const a = pts[lo], z = pts[hi], db = z.b - a.b;
  return db <= 1e-9 ? z.s : a.s + (z.s - a.s) * (b - a.b) / db;
}
/* Anclajes efectivos de un clip, con los extremos implícitos ya puestos.

   El ancla del PRINCIPIO no puede caer antes del principio de la muestra, y
   hasta el 15-sep-2026 caía: se extrapolaba hacia atrás desde el primer
   marcador con la velocidad global, y con el primer marcador en el pulso 0,4 de
   un clip a tempo eso son 174 ms ANTES del sample 0. El lector suelta silencio
   mientras el tiempo de fuente es negativo y entra de golpe al llegar al cero,
   a todo nivel y sin fundido: un clic en cada vuelta del bucle. Medido, 0,45 de
   salto sobre 0,45 de pico, y desaparecía poniendo un marcador en el pulso 0.

   La extrapolación se recorta al cero. Eso convierte la cabeza del clip —de 0
   a la primera marca— en un tramo ESTIRADO en vez de un tramo a velocidad
   normal precedido de silencio, que es lo que hacen los demás DAW y lo único
   que puede sonar: el audio de antes del principio del archivo no existe.
   Sólo cambia el caso que estaba roto; si la extrapolación cae dentro de la
   muestra, el ancla es la de siempre y el clip suena igual que antes. */
function warpAnclas(c, rep, speed) {
  const m = warpMarcas(c), off = c.offset || 0;
  let pts;
  if (!m) pts = [{ b: 0, s: off }, { b: rep, s: off + (c.warp ? warpSeg(rep, speed) : segFuente(c, 0, rep)) }];
  else {
    pts = [];
    if (m[0].b > 1e-6) pts.push({ b: 0, s: Math.max(0, m[0].s - warpSeg(m[0].b, speed)) });
    m.forEach(x => pts.push({ b: x.b, s: x.s }));
    const ult = m[m.length - 1];
    if (ult.b < rep - 1e-6) pts.push({ b: rep, s: ult.s + warpSeg(rep - ult.b, speed) });
  }
  return pts;
}

/* ---- el GROOVE sobre un clip de audio: FUERA EL GROOVE DE LA PISTA (23-nov-2026) ----
   Hubo un interruptor por pista para que el audio con flux siguiera al
   groove del proyecto, con tres maneras de hacerlo: desplazar el mapa de flux
   (se perdían golpes en lo comprimido), cortar por la rejilla en pasos y
   luego en cuartos de paso, como un MPC (15-sep al 22-nov-2026: un hueco o un
   solape cada 31 ms en todo lo que tiene cola), y cortar por los golpes del
   audio estirando la cola (22-nov-2026). Lord Labsubs probó la última y no le
   convenció: «Creo que puedes eliminar esa característica». El audio suena
   como está; el groove es del MIDI, de los secuenciadores y de BeatFlux.
   Un proyecto guardado con `t.groove` lo pierde al abrirse (`migrarProyecto`). */

/* Segundos de fuente que suenan en el pulso `b` de una repetición */
/* Segundos de fuente que suenan en el pulso `b` de una repetición.
   SIN groove a propósito: lo usa el editor de audio para dibujar, y el editor
   enseña el clip recto igual que el piano roll enseña las notas rectas. */
const warpSrcEn = (c, b, rep, speed) => warpInterp(warpAnclas(c, rep, speed), b, speed);

/* CORRER EL PRINCIPIO DEL CONTENIDO de un clip de audio `d` pulsos: positivo,
   el clip empieza más adentro de su audio —dividir, recortar por la izquierda—;
   negativo, más afuera —alargar por la izquierda, Fundir—. `inicio` es el
   pulso del arreglo desde el que se cuenta un clip sin warp, si no es `start`.
   Sin marcadores basta el offset. CON marcadores el offset no se lee: el mapa
   ata cada pulso del contenido a un segundo de la fuente, y si los marcadores
   no se corren el clip sigue leyendo desde donde leía —hasta el 4-oct-2026, la
   segunda mitad de un clip dividido sonaba desde el principio del archivo—.
   Se corren TODOS, también los que quedan fuera del clip, para que alargarlo
   después recupere el mapa que había; y se pone uno en el nuevo pulso 0, atado
   al segundo exacto que sonaba ahí, para que la cabeza no se extrapole. El
   offset se queda en ese segundo: borrar los marcadores deja el clip donde
   estaba. En un clip en BUCLE los marcadores son de una vuelta y no se tocan. */
function correrContenido(c, d, inicio) {
  acCorrer(c, d);                       // la automatización del clip va pegada al audio
  const m = warpMarcas(c);
  if (!m || bucEn(c)) { c.offset = Math.max(0, (c.offset || 0) + segFuente(c, 0, d, inicio)); return; }
  const speed = (P.bpm || 120) / (c.clipBpm || P.bpm || 120);
  const s0 = Math.max(0, warpInterp(warpAnclas(c, bucCont(c), speed), d, speed));
  const nuevas = m.map(x => ({ b: +(x.b - d).toFixed(9), s: x.s }));
  if (!nuevas.some(x => Math.abs(x.b) < 1e-6)) nuevas.push({ b: 0, s: +s0.toFixed(9) });
  nuevas.sort((x, y) => x.b - y.b);
  c.marks = nuevas;
  c.offset = +s0.toFixed(9);
}

})(); // ── fin de los nombres propios
