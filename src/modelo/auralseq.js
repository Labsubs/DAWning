/* ============================================================================
   AURALSEQ · un secuenciador de melodías que sale de dos proporciones
   El hermano melódico de AuralBeats, pedido y bautizado por Lord Labsubs el
   1-oct-2026. Cada voz tiene dos partes:
     · CUÁNDO suena: lo mismo que una voz de AuralBeats —la palabra mecánica de
       su densidad, su letra, su lectura, su fase y su desplazamiento—, con las
       mismas cuentas (`abGolpe`), que no se copian.
     · QUÉ NOTA toca: una segunda proporción, β, leída por el NÚMERO DE NOTA
       —la j-ésima que toca la voz desde el origen—, en uno de dos modos:
         ROTACIÓN · grado = ⌊R · frac(j·β)⌋, la rotación del círculo. Con β
           irracional las notas caen repartidas por el rango sin repetirse
           nunca, y entre vecinas sólo hay dos o tres saltos distintos —el
           teorema de las tres distancias—, que es lo que la hace sonar
           ordenada; con β = p/q es un arpegio de q notas que da vueltas.
         PASEO · la palabra mecánica de β dibuja el contorno: la B da un paso
           de un grado y la A, otro hacia el lado contrario. En los bordes del
           rango rebota y los papeles se cambian —es el paseo sin bordes,
           doblado sobre el rango—, así que va y viene de punta a punta en vez
           de quedarse pegado al borde hacia el que tira su proporción.
   Lord Labsubs eligió tres voces, los dos modos en cada una y un LIGADO que
   alarga cada nota hasta la siguiente de su voz; la cuarta la pidió el
   2-oct-2026.
   Las notas son GRADOS de la escala del proyecto —la tónica y el modo de la
   barra—, no semitonos ajustados después: una voz no se sale de la escala, y
   cambiar de escala cambia lo que tocan sin tocar el dispositivo. Con la
   cromática, un grado es un semitono. El grado 0 es la tónica de la octava de
   la voz, y es la primera nota que toca.
   El número de nota no se cuenta recorriendo los pasos: sale cerrado. Las B
   de las M primeras letras son ⌊M·α + ρ⌋ —la suma de la palabra, que se
   telescopia, menos ⌊ρ⌋, que es 0 porque la fase no llega a 1—; así el
   compás 300 cuesta lo mismo que el primero, y lo que suena no depende de
   dónde se empiece a reproducir.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { aqVoz, aqNumero, aqGrado, aqNota, aqSiguiente, aqClave, aqNotas, aqPeriodoAltura, aqPeriodo, aqCiclo, aqSortearVoz, aqParams, aqNotasGuia });
Object.defineProperties(globalThis, { AQ_VOCES: { get: () => AQ_VOCES, enumerable: true, configurable: true }, AQ_ST: { get: () => AQ_ST, enumerable: true, configurable: true } });
const AQ_VOCES = 4;
const AQ_ST = 0.25;                      // el paso es una semicorchea, fijo
const AQ_MODOS = ['ROTACIÓN', 'PASEO'];
/* Las cuatro de fábrica: una MELODÍA que rota con φ por una octava; un
   CONTRACANTO que pasea con 1/e, leyendo cada dos pasos y desplazado dos; un
   BAJO ligado que toca casi todas las negras —la A de φ⁴— con un arpegio de
   ocho notas, 3/8, sobre cinco grados; y un ADORNO agudo que toca poco —la B
   de π, dos o tres notas por compás— y pasea con φ⁴ por siete grados: con una
   proporción tan baja casi todo son aes, así que baja de punta a punta y
   rebota. `l` es el índice en `AB_LECT`. */
const AQ_FAB = [
  { a: 2 - AB_PHI, t: 1, l: 0, f: 0, o: 0, h: 0, b: 2 - AB_PHI, r: 8, c: 5, v: 96, g: 0 },
  { a: Math.SQRT2 - 1, t: 1, l: 1, f: 0.5, o: 2, h: 1, b: 1 / Math.E, r: 6, c: 4, v: 80, g: 0 },
  { a: 1 / Math.pow(AB_PHI, 4), t: 0, l: 3, f: 0, o: 0, h: 0, b: 3 / 8, r: 5, c: 2, v: 110, g: 1 },
  { a: Math.PI - 3, t: 1, l: 0, f: 0.3, o: 0, h: 1, b: 1 / Math.pow(AB_PHI, 4), r: 7, c: 6, v: 70, g: 0 }
];
/* La voz i (1…4) tal como la leen el motor, el panel y los volcados. Las
   claves del ritmo son las de AuralBeats, así que `abGolpe` y el dado del
   ritmo valen tal cual. */
function aqVoz(ps, i) {
  const f = AQ_FAB[i - 1], num = (x, d) => Number.isFinite(+x) ? +x : d;
  return {
    a: clamp(num(ps['a' + i], f.a), 0.01, 0.99),
    t: num(ps['t' + i], f.t) > 0.5 ? 1 : 0,
    div: AB_LECT[clamp(Math.round(num(ps['l' + i], f.l)), 0, AB_LECT.length - 1)],
    f: clamp(num(ps['f' + i], f.f), 0, 0.999),
    o: clamp(Math.round(num(ps['o' + i], f.o)), 0, 15),
    h: num(ps['h' + i], f.h) > 0.5 ? 1 : 0,
    b: clamp(num(ps['b' + i], f.b), 0.01, 0.99),
    r: clamp(Math.round(num(ps['r' + i], f.r)), 1, 24),
    c: clamp(Math.round(num(ps['c' + i], f.c)), 1, 7),
    v: clamp(Math.round(num(ps['v' + i], f.v)), 1, 127),
    g: num(ps['g' + i], f.g) > 0.5,
    m: num(ps['m' + i], 0) > 0.5
  };
}
/* Cuántas notas ha tocado la voz antes del paso k, que es el número de la que
   toca en k. Con el mismo 1e-9 que `abLetra`, o el recuento y la palabra no
   casarían. Sólo vale en los pasos que se leen. */
function aqNumero(z, k) {
  const M = (k - z.o) / z.div;
  const bs = Math.floor(M * z.a + z.f + 1e-9);
  return z.t ? bs : M - bs;
}
/* El grado de la nota número j, de 0 a R − 1. */
function aqGrado(z, j) {
  if (z.r <= 1) return 0;
  if (!z.h) {
    const x = j * z.b;
    return Math.max(0, Math.min(z.r - 1, Math.floor(z.r * (x - Math.floor(x + 1e-9)) + 1e-9)));
  }
  /* El paseo: las B de las j primeras letras suben y las A bajan, así que la
     posición es 2·B − j; y se dobla en un triángulo de ida y vuelta por el
     rango, que es rebotar en los bordes. */
  const pos = 2 * Math.floor(j * z.b + 1e-9) - j, per = 2 * (z.r - 1);
  const q = ((pos % per) + per) % per;
  return q < z.r ? q : per - q;
}
/* De grado a nota MIDI, en la escala del proyecto. */
function aqNota(z, grado, key) {
  const sc = (key && SCALES[key.scale]) || SCALES['Cromática'];
  const n = sc.length, o = Math.floor(grado / n);
  const tonica = ((((key && key.root) | 0) % 12) + 12) % 12;
  return clamp(12 * (z.c + 1) + tonica + 12 * o + sc[grado - o * n], 0, 127);
}
/* El paso de la nota siguiente de la voz después del paso k —que suena—, o
   −1 si no hay ninguna en 1024 lecturas. Con la densidad entre 0,01 y 0,99
   el hueco más largo son cien letras. */
function aqSiguiente(z, k) {
  for (let s = k + z.div, n = 0; n < 1024; s += z.div, n++) if (abGolpe(z, s)) return s;
  return -1;
}
/* La clave con que tocan las voces. Con Escala en ESCALA DEL PROYECTO, la de
   la barra; en CROMÁTICA, su tónica con la escala cromática: un grado es un
   semitono. Es el conmutador de MiniSQ y Turing Maschina, que Lord Labsubs
   echó en falta el 2-oct-2026; la tónica se queda, porque AuralSEQ no tiene
   raíz propia y sin ella no habría forma de tocar en cromático desde otra
   nota que el Do. Un AuralSEQ guardado antes del conmutador no trae `scl` y
   sigue a la escala, que es lo que hacía —`completarParams` le pone el 1—. */
function aqClave(ps, P2) {
  const k = (P2 && P2.key) || { root: 0, scale: 'Cromática' };
  return +ps.scl < 0.5 ? { root: k.root, scale: 'Cromática' } : k;
}
/* Las notas de AuralSEQ en [a, b). `Pp` dice dónde CAEN y `Pl` dónde cae la
   siguiente de una voz ligada, que es su largo. Al tocar son el mismo
   proyecto. Al volcar a clip, no: las notas se escriben rectas —el clip les
   pone el groove al sonar— pero el clip no estira los largos, así que una
   ligada se escribe con el largo que tenía sonando; si no, la que va delante
   de un paso retrasado se quedaba corta y dejaba un hueco.
   El recorrido es el de AuralBeats: los pasos desde el origen del arreglo,
   con el margen del groove por la izquierda. La nota se resuelve AQUÍ, en
   cada tramo, con la escala que trae el proyecto: cambiarla cambia lo que
   suena sin tocar el dispositivo. */
function aqNotas(d, a, b, Pp, Pl) {
  const out = [], ps = d.params, key = aqClave(ps, Pp);
  const vs = [];
  for (let i = 1; i <= AQ_VOCES; i++) { const z = aqVoz(ps, i); if (!z.m) vs.push(z); }
  if (!vs.length) return out;
  const gate = clamp(+ps.gate || 0.5, 0.05, 1);
  const grv = ps.grv > 0.5;
  const mgPasos = grv ? Math.ceil(grooveMax(Pp) / AQ_ST) : 0;
  const cae = (Q, k) => grv ? grooveAplicar(Q, k * AQ_ST) : k * AQ_ST;
  const first = Math.floor(a / AQ_ST) - mgPasos, last = Math.floor((b - 1e-9) / AQ_ST);
  for (let k = first; k <= last; k++) {
    const tg = cae(Pp, k);
    if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
    for (const z of vs) {
      if (!abGolpe(z, k)) continue;
      let l = AQ_ST * gate;
      if (z.g) { const s = aqSiguiente(z, k); if (s > k) l = cae(Pl, s) - cae(Pl, k); }
      out.push({ abs: tg, p: aqNota(z, aqGrado(z, aqNumero(z, k)), key), v: z.v, l });
    }
  }
  return out;
}
/* Cada cuántas NOTAS se repite la altura de una voz, o 0 si no se repite
   nunca. Una rotación por p/q se repite cada q notas; un paseo por p/q avanza
   2p − q grados por vuelta, y vuelve cuando eso es múltiplo de la ida y vuelta
   por el rango. */
function aqPeriodoAltura(z) {
  if (z.r <= 1) return 1;
  /* Un paseo por dos grados sólo puede ir y volver: alterna, sea cual sea la
     proporción —también una irracional—. La cuenta de abajo daría un múltiplo,
     o ∞, y el panel diría que no se repite una voz que sí lo hace. */
  if (z.h && z.r === 2) return 2;
  const pr = abPropDe(z.b);
  let q, p;
  if (pr) {
    if (!pr.q) return 0;
    q = pr.q; p = Math.round(pr.v * q);
  } else {
    const k = Math.round(z.b * 1000);
    if (Math.abs(z.b * 1000 - k) > 1e-6) return 0;
    const g = bcMcd(k, 1000); q = 1000 / g; p = k / g;
  }
  if (!z.h) return q;
  /* Con 2p = q el paseo no avanza en una vuelta y d es 0: el m.c.d. de 0 y
     la ida y vuelta es ella misma, y sale q. */
  const d = Math.abs(2 * p - q), per = 2 * (z.r - 1);
  return q * per / bcMcd(d, per);
}
/* Cada cuántos PASOS se repite la voz entera —ritmo y notas—, o 0 si nunca.
   En una vuelta del ritmo la voz toca `n` notas; la altura vuelve cuando el
   número de nota ha avanzado un múltiplo de su periodo. */
function aqPeriodo(z) {
  const pr = abPeriodo(z);
  if (!pr) return 0;
  const qa = aqPeriodoAltura(z);
  if (!qa) return 0;
  const n = aqNumero(z, z.o + pr);
  return pr * qa / bcMcd(n, qa);
}
/* El ciclo del conjunto: 0 si alguna voz no se repite; null si todas callan. */
function aqCiclo(ps) {
  let c = null;
  for (let i = 1; i <= AQ_VOCES; i++) {
    const z = aqVoz(ps, i);
    if (z.m) continue;
    const p = aqPeriodo(z);
    if (!p) return 0;
    c = c == null ? p : bcMcm(c, p);
  }
  return c;
}
/* El dado de la voz i: el ritmo, con el dado de AuralBeats —las claves son las
   mismas—, y la altura: el modo y una proporción con nombre. Rango, octava,
   velocidad, ligado y silencio se quedan: son del registro y de la mezcla. */
function aqSortearVoz(ps, i) {
  abSortearVoz(ps, i);
  ps['h' + i] = Math.floor(Math.random() * 2);
  ps['b' + i] = AB_PROP[Math.floor(Math.random() * AB_PROP.length)].v;
}
/* Los parámetros de las cuatro voces. */
function aqParams() {
  const o = [];
  const prop = v => { const pr = abPropDe(v); return pr ? pr.n : (+v).toFixed(3); };
  for (let i = 1; i <= AQ_VOCES; i++) {
    const f = AQ_FAB[i - 1], sec = 'VOZ ' + i;
    o.push(
      { k: 'a' + i, n: 'Densidad ' + i, min: 0.01, max: 0.99, d: f.a, sec, snap: abCuantiza, format: prop, formatGuia: 1 },
      { k: 't' + i, n: 'Letra ' + i, min: 0, max: 1, d: f.t, step: 1, sw: ['A', 'B'], sec },
      { k: 'l' + i, n: 'Lectura ' + i, min: 0, max: AB_LECT.length - 1, d: f.l, step: 1,
        sw: AB_LECT.map(x => '÷' + x), sec },
      { k: 'f' + i, n: 'Fase ' + i, min: 0, max: 0.999, d: f.f, sec },
      { k: 'o' + i, n: 'Desplazar ' + i, min: 0, max: 15, d: f.o, step: 1, sec },
      { k: 'h' + i, n: 'Modo de altura ' + i, min: 0, max: 1, d: f.h, step: 1, sw: AQ_MODOS, sinApagado: 1, sec },
      { k: 'b' + i, n: 'Proporción de altura ' + i, min: 0.01, max: 0.99, d: f.b, sec, snap: abCuantiza, format: prop, formatGuia: 1 },
      { k: 'r' + i, n: 'Rango ' + i, min: 1, max: 24, d: f.r, step: 1, sec },
      /* El mando dice la tónica de esa octava, en la escala del proyecto. */
      { k: 'c' + i, n: 'Octava ' + i, min: 1, max: 7, d: f.c, step: 1, sec,
        format: v => noteName(12 * (Math.round(v) + 1) + (((P.key.root | 0) % 12) + 12) % 12) },
      { k: 'v' + i, n: 'Vel. ' + i, min: 1, max: 127, d: f.v, step: 1, sec },
      { k: 'g' + i, n: 'Ligado ' + i, min: 0, max: 1, d: f.g, step: 1, sw: ['NO', 'SÍ'], sec },
      { k: 'm' + i, n: 'Silenciar ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'SÍ'], sec });
  }
  return o;
}
/* Las notas de la guía, generadas: son cuatro veces las mismas. */
function aqNotasGuia(en) {
  const o = en ? {
    gate: 'Each note’s length, as a fraction of the step, in the voices without TIE.',
    grv: 'STRAIGHT plays on the grid. TO GROOVE takes the project’s global swing —the Groove control in the top bar—: everything that follows the groove lands on the same displaced grid.',
    scl: 'With PROJECT SCALE the voices play the degrees of the scale in the top bar. With CHROMATIC a degree is a semitone, counted from the top bar’s tonic.'
  } : {
    gate: 'Duración de cada nota, como fracción del paso, en las voces sin LIG.',
    grv: 'RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—: todo lo que siga al groove cae sobre la misma rejilla desplazada.',
    scl: 'Con ESCALA DEL PROYECTO las voces tocan los grados de la escala de la barra superior. Con CROMÁTICA un grado es un semitono, contado desde la tónica de la barra.'
  };
  for (let i = 1; i <= AQ_VOCES; i++) Object.assign(o, en ? {
    ['a' + i]: `Share of B letters in the word that says when voice ${i} plays. The named ratios are chosen in RHYTHM; the knob moves in thousandths.`,
    ['t' + i]: `The letter voice ${i} plays on.`,
    ['l' + i]: `Every how many steps voice ${i} reads a letter: ÷1 every sixteenth, ÷4 every quarter note.`,
    ['f' + i]: `Where voice ${i} starts reading its rhythm word.`,
    ['o' + i]: `Steps voice ${i}’s reading is delayed, from 0 to 15.`,
    ['h' + i]: `How voice ${i}’s notes come out: ROTATION spreads them evenly over the range; WALK moves a degree per letter of the pitch word —B one way, A the other— and bounces off the edges of the range.`,
    ['b' + i]: `The second ratio of voice ${i}, the one that picks the notes. With φ, φ⁴, √2, 1/e or π the melody never repeats; with 3/8 or 1/4 it loops.`,
    ['r' + i]: `How many scale degrees voice ${i} can travel, from 1 to 24.`,
    ['c' + i]: `The octave voice ${i} starts in. The control shows that octave’s tonic, in the project’s key.`,
    ['v' + i]: `Velocity of voice ${i}’s notes.`,
    ['g' + i]: `With TIE on, each note of voice ${i} lasts until the next one: a line with no gaps.`,
    ['m' + i]: `Silences voice ${i} without touching its settings. It is the M button on its row.`
  } : {
    ['a' + i]: `Cuántas letras B lleva la palabra que dice cuándo suena la voz ${i}. Las proporciones con nombre se eligen en RITMO; el mando va de milésima en milésima.`,
    ['t' + i]: `En qué letra suena la voz ${i}.`,
    ['l' + i]: `Cada cuántos pasos lee la voz ${i} una letra: ÷1 en cada semicorchea, ÷4 en cada negra.`,
    ['f' + i]: `Dónde empieza a leer la voz ${i} su palabra de ritmo.`,
    ['o' + i]: `Pasos que se retrasa la lectura de la voz ${i}, de 0 a 15.`,
    ['h' + i]: `Cómo salen las notas de la voz ${i}: ROTACIÓN las reparte parejas por el rango; PASEO da un grado por letra de la palabra de altura —la B hacia un lado, la A hacia el otro— y rebota en los bordes del rango.`,
    ['b' + i]: `La segunda proporción de la voz ${i}, la que elige las notas. Con φ, φ⁴, √2, 1/e o π la melodía no se repite nunca; con 3/8 o 1/4 da vueltas.`,
    ['r' + i]: `Cuántos grados de la escala puede recorrer la voz ${i}, de 1 a 24.`,
    ['c' + i]: `La octava en la que empieza la voz ${i}. El mando dice la tónica de esa octava, en la escala del proyecto.`,
    ['v' + i]: `Velocidad de las notas de la voz ${i}.`,
    ['g' + i]: `Con LIG. encendido, cada nota de la voz ${i} dura hasta la siguiente: una línea sin huecos.`,
    ['m' + i]: `Calla la voz ${i} sin tocar sus ajustes. Es el botón M de su fila.`
  });
  return o;
}

})(); // ── fin de los nombres propios
