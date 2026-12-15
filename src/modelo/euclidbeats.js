/* ============================================================================
   EUCLIDBEATS · ocho partes euclídeas para una caja de ritmos
   Un dispositivo MIDI que reparte k golpes en n pasos lo más parejo que se
   puede —el ritmo euclídeo de Toussaint: E(3,8) es el tresillo cubano, E(5,8)
   el cinquillo— en ocho PARTES, cada una con el pad de la caja de ritmos que
   se elija. Lo pidió Lord Labsubs el 22-nov-2026 «como BeatCells (ahora
   GridBeats)», con control de desplazamiento, una interfaz muy visual —ocho
   anillos concéntricos, uno por parte— y que siga al groove y vuelque a clip.
   Si convence, sustituye al euclídeo que lleva dentro cada caja de ritmos.

   Cada parte: Pasos (1–32), Pulsos (0–32), Desplazar (rota el patrón a la
   derecha, como el segundo generador del euclídeo de los pads), Acentos —k'
   de sus golpes con acento, repartidos también en euclídeo ENTRE los golpes,
   así que un acento cae siempre sobre un golpe— y su propio Paso, las diez
   divisiones de SQStep: dos partes con resoluciones distintas son una
   polimetría sin más cuenta.

   LA CUENTA ES CERRADA, como la de ReichStep: el paso k de una parte se
   cuenta desde el ORIGEN del arreglo y toca la casilla k mod Pasos de su
   patrón. Sin estado: lo que suena no depende de por dónde se empiece, y lo
   volcado es lo mismo que lo que se oye. `ebNotas` es la ÚNICA cuenta: la usan
   el planificador, el panel (el cabezal de cada anillo) y el volcado.
   El patrón sale de `euclid()` —el de los pads de Drammar, Bresenham con el
   primer golpe en el paso 1—, así que una parte y el euclídeo de un pad con
   los mismos números tocan lo mismo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { ebParams, ebParte, ebPatron, ebPaso, ebNota, ebNotas, ebCiclo, ebPlanVolcado, ebSortear, ebPatronDePad, ebDesdePads, ebNotasGuia });
Object.defineProperties(globalThis, { EB_PARTES: { get: () => EB_PARTES, enumerable: true, configurable: true }, EB_FAB: { get: () => EB_FAB, enumerable: true, configurable: true }, EB_VOLCADOS: { get: () => EB_VOLCADOS, enumerable: true, configurable: true }, EB_TOPE_COMP: { get: () => EB_TOPE_COMP, enumerable: true, configurable: true }, EB_SEL: { get: () => EB_SEL, enumerable: true, configurable: true }, ebMod: { get: () => ebMod, enumerable: true, configurable: true } });
const EB_PARTES = 8;
const EB_PASOS_MAX = 32;
const EB_PASO_DEF = 7;                   // 1/16, en la lista de SQStep (MSQ_RATE)
/* Lo de fábrica de cada parte: [pasos, pulsos, desplazar, velocidad, callada].
   Suenan tres —bombo a negras, caja en el 2 y el 4, charles a contratiempo—,
   que insertarlo y no tocar nada dé algo; las otras cinco nacen calladas con
   ritmos euclídeos de manual (tresillo, E(5,12), E(5,16), E(3,7), E(4,9))
   para que al encenderlas ya hagan algo distinto. */
const EB_FAB = [
  [16, 4, 0, 110, 0], [16, 2, 4, 100, 0], [16, 4, 2, 88, 0], [8, 3, 0, 96, 1],
  [12, 5, 0, 90, 1], [16, 5, 0, 86, 1], [7, 3, 0, 82, 1], [9, 4, 0, 80, 1]
];
const EB_VOLCADOS = ['CICLO', '1 comp.', '2 comp.', '4 comp.', '8 comp.', '16 comp.'];
const EB_VOLCADOS_COMP = [0, 1, 2, 4, 8, 16];
/* Lo más largo que se vuelca con CICLO: pasado eso el clip no se puede editar
   y se corta, diciéndolo. */
const EB_TOPE_COMP = 64;
/* La parte que enseña el panel, por dispositivo: es de la sesión, como el pad
   elegido de Drammar, y no un parámetro (no se guarda ni se deshace). */
const EB_SEL = {};

const ebMod = (n, L) => ((n % L) + L) % L;

function ebParams() {
  const p = [
    { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5, sec: 'AJUSTES' },
    { k: 'acc', n: 'Acento', min: 0, max: 60, d: 25, step: 1, sec: 'AJUSTES',
      format: v => '+' + Math.round(v) },
    { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'AJUSTES' },
    { k: 'vc', n: 'Volcar', min: 0, max: EB_VOLCADOS.length - 1, d: 0, step: 1, sw: EB_VOLCADOS, hidden: 1 }];
  for (let i = 1; i <= EB_PARTES; i++) {
    const f = EB_FAB[i - 1], sec = 'PARTE ' + i;
    p.push(
      { k: 'n' + i, n: 'Sonido ' + i, d: -1, hidden: 1 },
      { k: 'm' + i, n: 'Silenciar ' + i, min: 0, max: 1, d: f[4], step: 1, sw: ['NO', 'SÍ'], sec },
      { k: 'l' + i, n: 'Pasos ' + i, min: 1, max: EB_PASOS_MAX, d: f[0], step: 1, sec },
      { k: 'p' + i, n: 'Pulsos ' + i, min: 0, max: EB_PASOS_MAX, d: f[1], step: 1, sec },
      { k: 'o' + i, n: 'Desplazar ' + i, min: 0, max: EB_PASOS_MAX - 1, d: f[2], step: 1, sec },
      { k: 'a' + i, n: 'Acentos ' + i, min: 0, max: EB_PASOS_MAX, d: 0, step: 1, sec },
      { k: 'r' + i, n: 'Resolución ' + i, min: 0, max: MSQ_RATE.length - 1, d: EB_PASO_DEF, step: 1, sw: MSQ_RATE_N, sec },
      { k: 'v' + i, n: 'Vel. ' + i, min: 1, max: 127, d: f[3], step: 1, sec });
  }
  return p;
}

/* La parte i tal como la leen el motor, el panel y el volcado. */
function ebParte(ps, i) {
  const f = EB_FAB[i - 1];
  const num = (x, d) => Number.isFinite(+x) ? +x : d;
  const L = clamp(Math.round(num(ps['l' + i], f[0])), 1, EB_PASOS_MAX);
  const k = clamp(Math.round(num(ps['p' + i], f[1])), 0, L);
  return {
    i, L, k,
    m: num(ps['m' + i], f[4]) > 0.5,
    o: ebMod(Math.round(num(ps['o' + i], f[2])), L),
    a: clamp(Math.round(num(ps['a' + i], 0)), 0, k),
    r: clamp(Math.round(num(ps['r' + i], EB_PASO_DEF)), 0, MSQ_RATE.length - 1),
    v: clamp(Math.round(num(ps['v' + i], f[3])), 1, 127)
  };
}
/* El patrón de una parte, ya desplazado: 0 silencio, 1 golpe, 2 acento. Los
   acentos son un segundo euclídeo de `a` en `k`, leído sobre el ORDEN de los
   golpes: el j-ésimo golpe lleva acento si lo dice E(a, k) en j. */
function ebPatron(z) {
  const base = euclid(z.k, z.L), ac = z.k ? euclid(z.a, z.k) : null;
  const out = new Uint8Array(z.L);
  let j = 0;
  for (let s = 0; s < z.L; s++) {
    if (!base[s]) continue;
    out[ebMod(s + z.o, z.L)] = ac && ac[j] ? 2 : 1;
    j++;
  }
  return out;
}
/* Lo que dura el paso de una parte en el proyecto Q, y si es binario: el
   groove sólo se aplica a las divisiones que caen en la rejilla de parejas
   que desiguala —en tresillo van rectas, como el euclídeo de los pads—. */
function ebPaso(z, Q) {
  const st = msqPaso(z.r, Q);
  return { st, binaria: Math.abs(Math.log2(st) - Math.round(Math.log2(st))) < 1e-9 };
}
/* La nota de la parte i: la elegida o, con -1, la de AUTO por papel —los de
   ReichStep, que buscan bombo, caja, charles, palmas, tom, rim, charles
   abierto y cencerro o plato por su nombre en el kit—. */
function ebNota(ps, i, pads) {
  const n = Math.round(+ps['n' + i]);
  return Number.isFinite(n) && n >= 0 ? clamp(n, 0, 127) : rcNotaAuto(i, pads);
}
/* LAS NOTAS de [a, b) en el proyecto `Pp`. El planificador la llama con el
   proyecto vivo y el volcado con el recto (`proyectoRecto`). Con el groove, el
   recorrido empieza antes de la ventana lo que pueda retrasar, en pasos
   enteros de cada parte. */
function ebNotas(d, a, b, Pp) {
  const ps = d.params, out = [];
  const t = abPistaDe(d, Pp);
  const pads = padsDeInst(t && t.inst ? t.inst : null);
  const gate = clamp(+ps.gate || 0.5, 0.05, 1);
  const acc = clamp(Math.round(Number.isFinite(+ps.acc) ? +ps.acc : 25), 0, 60);
  const grv = ps.grv > 0.5;
  for (let i = 1; i <= EB_PARTES; i++) {
    const z = ebParte(ps, i);
    if (z.m || !z.k) continue;
    const pat = ebPatron(z), nota = ebNota(ps, i, pads);
    const { st, binaria } = ebPaso(z, Pp);
    const conG = grv && binaria;
    const mg = conG ? Math.ceil(grooveMax(Pp) / st) : 0;
    const first = Math.max(0, Math.floor(a / st) - mg), last = Math.floor((b - 1e-9) / st);
    for (let k = first; k <= last; k++) {
      const e = pat[ebMod(k, z.L)];
      if (!e) continue;
      const tg = conG ? grooveAplicar(Pp, k * st) : k * st;
      /* La misma tolerancia a los dos lados: con fronteras que no caen
         exactas (a += 0,3 no suma 0,9), una nota justo en el borde iría a
         las dos ventanas si sólo se perdonara el de la izquierda. */
      if (tg < a - 1e-9 || tg >= b - 1e-9) continue;
      out.push({ abs: tg, p: nota, v: e > 1 ? Math.min(127, z.v + acc) : z.v, l: st * gate });
    }
  }
  return out;
}
/* El ciclo del conjunto, en pulsos: lo que tardan todas las partes que suenan
   en volver a empezar juntas, redondeado a compases. Se cuenta en tics de 1/48
   de pulso, donde caben enteras las diez divisiones —el tresillo incluido—.
   null con todas calladas. */
function ebCiclo(ps, Q) {
  const TIC = 48, comp = Math.max(1, Math.round(msqCompas(Q) * TIC));
  let c = null;
  for (let i = 1; i <= EB_PARTES; i++) {
    const z = ebParte(ps, i);
    if (z.m || !z.k) continue;
    const ct = Math.max(1, Math.round(z.L * ebPaso(z, Q).st * TIC));
    c = c == null ? ct : bcMcm(c, ct);
    if (c > comp * EB_TOPE_COMP * 64) break;            // no hace falta seguir multiplicando
  }
  if (c == null) return null;
  const total = bcMcm(c, comp);
  return { pulsos: total / TIC, comp: total / comp };
}
/* Lo que se vuelca: el ciclo (en bucle, cortado a EB_TOPE_COMP compases si no
   cabe) o los compases que se pidan (también en bucle: un clip de batería
   que se repite es lo que se espera de un patrón). */
function ebPlanVolcado(ps, Q) {
  const vc = clamp(Math.round(+ps.vc || 0), 0, EB_VOLCADOS.length - 1);
  const comp = msqCompas(Q);
  if (vc > 0) return { len: EB_VOLCADOS_COMP[vc] * comp, cortado: false };
  const c = ebCiclo(ps, Q);
  if (!c) return null;
  if (c.comp > EB_TOPE_COMP) return { len: EB_TOPE_COMP * comp, cortado: true };
  return { len: c.pulsos, cortado: false };
}
/* El dado de una parte: pulsos entre una cuarta parte y algo más de la mitad
   de los pasos, el desplazamiento en cualquier sitio y, de vez en cuando,
   algún acento. Es una tirada del usuario, no de la reproducción: el
   `Math.random()` no rompe que lo exportado sea lo que se oye. */
function ebSortear(ps, i) {
  const L = ebParte(ps, i).L, r = n => Math.floor(Math.random() * n);
  const k = clamp(Math.round(L * (0.25 + Math.random() * 0.35)), 1, L);
  ps['p' + i] = k;
  ps['o' + i] = r(L);
  ps['a' + i] = Math.random() < 0.5 ? 0 : 1 + r(Math.max(1, Math.floor(k / 2)));
}
/* LOS EUCLÍDEOS DE LAS CAJAS DE RITMOS, A EUCLIDBEATS (22-nov-2026)
   Hasta ese día cada pad de Drammar, FMDrums, LXRDrums, PeakDrums, SPSDrums y
   CVoltura en BEAT llevaba su secuenciador euclídeo (`pd.euc`: dos
   generadores combinados con OR, XOR o AND y acento donde coincidían). Lord
   Labsubs pidió quitarlos cuando EuclidBeats los sustituyó, y un proyecto
   guardado no puede abrir callado: `migrarProyecto` llama aquí con cada pista
   MIDI. Los euclídeos ACTIVOS de su caja —y de las cajas de las ramas de una
   Cadena de instrumentos— pasan a uno o varios EuclidBeats (ocho partes cada
   uno) al final de la cadena MIDI de la pista o de la rama, y el `euc` de
   todos los pads se borra.
   Se reproduce el PATRÓN ENTERO del pad, no sus números: se calcula como lo
   hacía el motor y se busca la parte que lo da igual —pulsos, desplazamiento y
   acentos—. Casi siempre hay una (un generador solo es exactamente una parte).
   Si no la hay (dos generadores que no salen euclídeos, más de 32 pasos o
   acentos que no caen en euclídeo), se queda la parte más parecida y se avisa.
   EuclidBeats sigue al groove salvo en tresillo, como los de antes. */
const EB_RES_DE_PAD = [[1, 4], [0.5, 5], [1 / 3, 6], [0.25, 7], [1 / 6, 8], [0.125, 9]];
/* El patrón de un pad, con la cuenta del motor de antes (`eucPattern`). */
function ebPatronDePad(e) {
  const len = clamp(Math.round(+e.len || 16), 1, 64);
  const g1 = euclid(e.p1, len), g2 = euclid(e.p2, len);
  const rot = ((Math.round(+e.rot || 0) % len) + len) % len, m = Math.round(+e.mode || 0);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    const a = g1[i], b = g2[(i - rot + len * 2) % len];
    const hit = m === 1 ? (a ^ b) : m === 2 ? (a & b) : (a | b);
    if (hit) out[i] = (a && b && m === 0) ? 2 : 1;
  }
  return out;
}
/* La parte que da ese patrón: {L, k, o, a, exacta}. */
function ebParteDePatron(pat) {
  const L0 = pat.length, L = Math.min(L0, EB_PASOS_MAX);
  const p = Array.from(pat).slice(0, L);
  const k = p.filter(x => x).length, nAc = p.filter(x => x === 2).length;
  let mejor = null;
  for (let o = 0; o < L; o++) {
    const golpes = ebPatron({ L, k, o, a: 0 });
    if (!p.every((x, s) => !!x === !!golpes[s])) continue;
    const conAc = ebPatron({ L, k, o, a: nAc });
    if (p.every((x, s) => x === conAc[s])) return { L, k, o, a: nAc, exacta: L0 === L };
    if (!mejor) mejor = { L, k, o, a: nAc, exacta: false };
  }
  return mejor || { L, k, o: 0, a: nAc, exacta: false };
}
function ebDesdePads(t, avisos) {
  if (!t || t.type !== 'midi' || !t.inst || typeof t.inst !== 'object') return;
  const casos = [[t.inst, t]];
  devRamas(t.inst).forEach(rm => { if (rm && rm.inst) casos.push([rm.inst, rm]); });
  for (const [inst, dueno] of casos) {
    const pads = inst.params && inst.params.pads;
    if (!pads || typeof pads !== 'object') continue;
    const corre = !(inst.type === 'cvoltura' && Math.round(+inst.params.modo || 0) !== 1);
    const partes = [];
    let aprox = 0;
    Object.keys(pads).sort((x, y) => x - y).forEach(nota => {
      const pd = pads[nota], e = pd && pd.euc;
      if (pd && typeof pd === 'object') delete pd.euc;
      if (!corre || !e || !e.on || (!e.p1 && !e.p2)) return;
      const pat = ebPatronDePad(e);
      if (!pat.some(x => x)) return;
      const z = ebParteDePatron(pat);
      if (!z.exacta) aprox++;
      const res = +e.res || 0.25;
      const vel = clamp(Math.round(+e.vel || 100), 1, 127), acc = clamp(Math.round(+e.acc || 127), 1, 127);
      partes.push(Object.assign(z, { n: +nota, r: (EB_RES_DE_PAD.find(x => Math.abs(x[0] - res) < 1e-6) || [0, EB_PASO_DEF])[1],
        v: vel, acc: Math.max(0, acc - vel) }));
    });
    if (!partes.length) continue;
    const lista = Array.isArray(dueno.midiChain) ? dueno.midiChain : (dueno.midiChain = []);
    for (let j = 0; j < partes.length; j += EB_PARTES) {
      const d = newDevice('euclidbeats'), ps = d.params;
      ps.grv = 1;
      const trozo = partes.slice(j, j + EB_PARTES);
      const conAc = trozo.filter(z => z.a > 0);
      if (conAc.length) {
        ps.acc = clamp(conAc[0].acc, 0, 60);
        if (conAc.some(z => z.acc !== conAc[0].acc || z.acc > 60)) aprox++;
      }
      for (let i = 1; i <= EB_PARTES; i++) {
        const z = trozo[i - 1];
        if (!z) { ps['m' + i] = 1; continue; }
        Object.assign(ps, { ['n' + i]: z.n, ['m' + i]: 0, ['l' + i]: z.L, ['p' + i]: z.k, ['o' + i]: z.o,
          ['a' + i]: z.a, ['r' + i]: z.r, ['v' + i]: z.v });
      }
      lista.push(d);
    }
    const donde = dueno === t ? '«' + (t.name || '') + '»' : '«' + (t.name || '') + '» (una rama)';
    avisos.push('los euclídeos de los pads de ' + donde + ' pasan a EuclidBeats, en su cadena MIDI'
      + (aprox ? ' (' + aprox + ' no exactos: dos generadores, más de 32 pasos o acentos que no caben)' : ''));
  }
}
/* Las notas de la guía de las cuarenta y ocho mandos de las ocho partes, más
   los tres de AJUSTES, en el idioma pedido ('es', 'en' o 'ca'). */
function ebNotasGuia(id) {
  const T3 = (es, en, ca) => id === 'en' ? en : id === 'ca' ? ca : es;
  const o = {
    gate: T3('Duración de cada nota, como fracción del paso de su parte. En percusión da igual; con un instrumento afinado, no.',
      'Each note’s length, as a fraction of its part’s step. On percussion it makes no difference; with a tuned instrument it does.',
      'Durada de cada nota, com a fracció del pas de la seva part. En percussió tant és; amb un instrument afinat, no.'),
    acc: T3('Cuánto suben la velocidad los golpes con acento, de +0 a +60.',
      'How much the accented hits add to the velocity, from +0 to +60.',
      'Quant pugen la velocitat els cops amb accent, de +0 a +60.'),
    grv: T3('RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—; las partes en tresillo van siempre rectas.',
      'STRAIGHT plays on the grid. TO GROOVE takes the project’s global swing —the Groove control in the top bar—; parts in triplets always play straight.',
      'RECTE toca a la quadrícula. AL GROOVE pren el swing global del projecte —el control Groove de la barra superior—; les parts en tresets van sempre rectes.')
  };
  for (let i = 1; i <= EB_PARTES; i++) Object.assign(o, {
    ['m' + i]: T3(`Calla la parte ${i} sin tocar sus ajustes. Es el botón M de su fila.`,
      `Silences part ${i} without touching its settings. It is the M button on its row.`,
      `Silencia la part ${i} sense tocar-ne els ajustos. És el botó M de la seva fila.`),
    ['l' + i]: T3(`Cuántos pasos tiene el anillo de la parte ${i}, de 1 a 32.`,
      `How many steps part ${i}’s ring has, from 1 to 32.`,
      `Quants passos té l’anell de la part ${i}, d’1 a 32.`),
    ['p' + i]: T3(`Cuántos golpes reparte la parte ${i} entre sus pasos, lo más parejo posible. Nunca más que pasos.`,
      `How many hits part ${i} spreads over its steps, as evenly as possible. Never more than the steps.`,
      `Quants cops reparteix la part ${i} entre els seus passos, tan igualats com es pugui. Mai més que passos.`),
    ['o' + i]: T3(`Gira el patrón de la parte ${i} hacia la derecha tantos pasos como diga; da la vuelta al llegar a Pasos.`,
      `Rotates part ${i}’s pattern to the right by this many steps; it wraps around at Steps.`,
      `Gira el patró de la part ${i} cap a la dreta tants passos com digui; fa la volta en arribar a Passos.`),
    ['a' + i]: T3(`Cuántos de los golpes de la parte ${i} llevan acento, repartidos también en euclídeo entre los golpes.`,
      `How many of part ${i}’s hits are accented, also spread euclidean-style among the hits.`,
      `Quants dels cops de la part ${i} porten accent, repartits també en euclidià entre els cops.`),
    ['r' + i]: T3(`Cuánto dura cada paso de la parte ${i}, de 4 compases a 1/32; de fábrica, 1/16.`,
      `How long each step of part ${i} lasts, from 4 bars to 1/32; by default, 1/16.`,
      `Quant dura cada pas de la part ${i}, de 4 compassos a 1/32; de fàbrica, 1/16.`),
    ['v' + i]: T3(`Velocidad de los golpes de la parte ${i}; el acento le suma lo que diga Acento.`,
      `Velocity of part ${i}’s hits; accents add what Accent says.`,
      `Velocitat dels cops de la part ${i}; l’accent hi suma el que digui Accent.`)
  });
  return o;
}

})(); // ── fin de los nombres propios
