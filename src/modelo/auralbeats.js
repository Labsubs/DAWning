/* ============================================================================
   AURALBEATS · un secuenciador de ritmos que sale de una proporción
   Cuatro voces, y cada una lee una PALABRA MECÁNICA: la sucesión de letras
       letra(m) = ⌊(m+1)·α + ρ⌋ − ⌊m·α + ρ⌋
   que vale 1 —la letra B— una fracción α de las veces y 0 —la A— el resto,
   repartidas lo más parejo que se puede. Con α = 2 − φ sale la palabra de
   Fibonacci. La propiedad que importa es de libro: con α irracional la
   palabra NO SE REPITE NUNCA, y con α = p/q se repite cada q letras. Por eso
   la misma rueda da un bucle de toda la vida o un ritmo que no vuelve.
   Cada voz toca cuando su letra es la elegida, y la lee cada N pasos: con
   lecturas distintas las voces van a velocidades distintas y salen
   polimetrías sobre la misma lógica. La fase ρ y el desplazamiento mueven la
   lectura sin cambiar la proporción.
   Es la propuesta Áureo que Lord Labsubs trajo de otro chat, llevada a
   DAWning el 30-sep-2026 con dos añadidos que pidió: que cada voz elija un
   sonido del kit que haya en la pista y que siga el groove del proyecto.
   Los pasos se cuentan desde el ORIGEN del arreglo, como en BeatCells: así lo
   que se oye no depende de por dónde se empiece a reproducir.
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { abGolpe, abVoz, abPeriodo, abCiclo, abSortearVoz, abPistaDe, abNotaAuto, abNota, abParams, abNotasGuia });
Object.defineProperties(globalThis, { AB_VOCES: { get: () => AB_VOCES, enumerable: true, configurable: true }, AB_ST: { get: () => AB_ST, enumerable: true, configurable: true }, AB_PHI: { get: () => AB_PHI, enumerable: true, configurable: true }, AB_PROP: { get: () => AB_PROP, enumerable: true, configurable: true }, AB_LECT: { get: () => AB_LECT, enumerable: true, configurable: true }, AB_FAB: { get: () => AB_FAB, enumerable: true, configurable: true }, AB_ROLES: { get: () => AB_ROLES, enumerable: true, configurable: true }, abPropDe: { get: () => abPropDe, enumerable: true, configurable: true }, abCuantiza: { get: () => abCuantiza, enumerable: true, configurable: true } });
const AB_VOCES = 4;
const AB_ST = 0.25;                      // el paso es una semicorchea, fijo
const AB_PHI = (1 + Math.sqrt(5)) / 2;
/* Las proporciones con nombre, las del prototipo. Las irracionales no se
   repiten nunca; las racionales llevan `q`, su periodo en letras. */
const AB_PROP = [
  { n: 'φ', v: 2 - AB_PHI },
  { n: 'φ⁴', v: 1 / Math.pow(AB_PHI, 4) },
  { n: '√2', v: Math.SQRT2 - 1 },
  { n: '1/e', v: 1 / Math.E },
  { n: 'π', v: Math.PI - 3 },
  { n: '3/8', v: 3 / 8, q: 8 },
  { n: '1/4', v: 1 / 4, q: 4 }
];
/* Cada cuántos pasos lee una voz su siguiente letra. */
const AB_LECT = [1, 2, 3, 4, 5, 6, 8];
/* Las cuatro voces de fábrica, las del prototipo: un bombo que lee cada negra
   y calla en la letra rara, un charles en semicorcheas, unas palmas cada tres
   pasos —la polimetría— y una percusión desplazada un paso. `l` es el índice
   en `AB_LECT`, no la lectura. */
const AB_FAB = [
  { rol: 'kick', a: 1 / Math.pow(AB_PHI, 4), t: 0, l: 3, f: 0, o: 0, v: 112 },
  { rol: 'hat', a: 2 - AB_PHI, t: 1, l: 0, f: 0, o: 0, v: 84 },
  { rol: 'clap', a: 2 - AB_PHI, t: 1, l: 2, f: 0.5, o: 0, v: 100 },
  { rol: 'perc', a: Math.SQRT2 - 1, t: 1, l: 1, f: 0.2, o: 1, v: 90 }
];
/* Qué pad busca cada voz en AUTO, por su NOMBRE: los cuatro kits llaman a
   sus pads de otra manera y por nota no se acierta —el charles es el 42 en
   General MIDI y el 40 en FMDrums—. `gm` desempata entre dos que casan —los
   dos bombos de GM— y es la nota que se toca sin kit. */
const AB_ROLES = {
  kick: { si: /bombo|kick|\bbd\b/i, no: null, gm: 36 },
  /* CH, CP y los toms HT/MT/LT son los nombres de pista de la Machinedrum, que
     es como se llaman de fábrica los pads de SPSDrums. */
  hat: { si: /charles|hi-?hat|\bhh\b|\bch\b/i, no: /abiert|\bab\.|open|medio|pedal/i, gm: 42 },
  clap: { si: /palmas|clap|\bcp\b/i, no: null, gm: 39 },
  perc: { si: /tom|conga|bongo|timbal|\b[hml]t\b/i, no: null, gm: 45 }
};
/* La letra m de la palabra. El 1e-9 no es un adorno: con α = 0,7, 90·α sale
   62,99999999999999 donde vale 63, y la palabra —que tiene que repetirse cada
   diez letras— deja de hacerlo por un error de redondeo. */
const abLetra = (al, rho, m) => Math.floor((m + 1) * al + rho + 1e-9) - Math.floor(m * al + rho + 1e-9);
/* ¿Suena la voz z en el paso n, contado desde el origen del arreglo? */
function abGolpe(z, n) {
  const k = n - z.o;
  if (k < 0 || k % z.div) return false;
  return abLetra(z.a, z.f, k / z.div) === z.t;
}
/* La voz i (1…4) tal como la leen el motor, el panel y los volcados. */
function abVoz(ps, i) {
  const f = AB_FAB[i - 1], num = (x, d) => Number.isFinite(+x) ? +x : d;
  return {
    a: clamp(num(ps['a' + i], f.a), 0.01, 0.99),
    t: num(ps['t' + i], f.t) > 0.5 ? 1 : 0,
    div: AB_LECT[clamp(Math.round(num(ps['l' + i], f.l)), 0, AB_LECT.length - 1)],
    f: clamp(num(ps['f' + i], f.f), 0, 0.999),
    o: clamp(Math.round(num(ps['o' + i], f.o)), 0, 15),
    v: clamp(Math.round(num(ps['v' + i], f.v)), 1, 127),
    m: num(ps['m' + i], 0) > 0.5
  };
}
/* El nombre de la proporción, o null si es un valor suelto. */
const abPropDe = a => AB_PROP.find(x => Math.abs(x.v - a) < 1e-9) || null;
/* El mando de densidad va de milésima en milésima —como el deslizador del
   prototipo—, así que un valor suelto es k/1000 y tiene periodo. Las
   proporciones con nombre se dejan como están: redondear φ a 0,382 la
   convertiría en un bucle de 500 pasos. */
const abCuantiza = v => abPropDe(v) ? v : Math.round(v * 1000) / 1000;
/* Cada cuántos PASOS se repite una voz, o 0 si no se repite nunca. */
function abPeriodo(z) {
  const pr = abPropDe(z.a);
  if (pr) return pr.q ? pr.q * z.div : 0;
  const k = Math.round(z.a * 1000);
  if (Math.abs(z.a * 1000 - k) > 1e-6) return 0;
  return 1000 / bcMcd(k, 1000) * z.div;
}
/* El ciclo del conjunto: cuándo vuelven a coincidir todas las voces que
   suenan. 0 si alguna no se repite nunca; null si están todas calladas. */
function abCiclo(ps) {
  let c = null;
  for (let i = 1; i <= AB_VOCES; i++) {
    const z = abVoz(ps, i);
    if (z.m) continue;
    const p = abPeriodo(z);
    if (!p) return 0;
    c = c == null ? p : bcMcm(c, p);
  }
  return c;
}
/* El dado de la voz i. Sortea su RITMO —proporción, letra, lectura, fase y
   desplazamiento— y deja el sonido, la velocidad y el silencio, que no son
   del patrón sino de la mezcla. Lo pidió Lord Labsubs el 1-oct-2026 y eligió
   uno por voz, junto a la M, como el de cada línea de BeatCells, y sólo las
   proporciones con nombre: un valor suelto del mando es un bucle de hasta mil
   letras, y lo propio de AuralBeats son las que no se repiten.
   Se vuelve a tirar si sale una voz que casi no suena —de media, menos de un
   golpe cada dieciséis pasos: una B rara leída cada seis u ocho—. Un dado que
   a veces deja la fila en blanco parece roto. Con la A no pasa nunca: su
   parte más pequeña, 1 − (√2 − 1), leída cada ocho, ya da 0,073. */
function abSortearVoz(ps, i) {
  const r = n => Math.floor(Math.random() * n);
  let pr, t, l;
  do {
    pr = AB_PROP[r(AB_PROP.length)]; t = r(2); l = r(AB_LECT.length);
  } while ((t ? pr.v : 1 - pr.v) / AB_LECT[l] < 1 / 16);
  ps['a' + i] = pr.v; ps['t' + i] = t; ps['l' + i] = l;
  ps['f' + i] = r(1000) / 1000;
  ps['o' + i] = r(16);
}
/* La pista donde está el dispositivo. El motor no le pasa la pista a la
   `fn` de un dispositivo MIDI, y AuralBeats la necesita para saber qué kit
   tiene detrás: se busca por el id, que `devMidiAuto` conserva en la copia. */
function abPistaDe(d, P2) {
  const ts = (P2 && P2.tracks) || [];
  return ts.find(t => devsDe(t, 'midi').some(x => x.id === d.id)) || null;   // también en una rama
}
/* El pad que busca la voz i en AUTO dentro de `pads` —lo que devuelve
   `padsDeInst`—: el primero cuyo nombre case con su papel, prefiriendo la
   nota de General MIDI; si ninguno casa, el pad de esa nota y, si tampoco
   está, el de la posición de la voz. Sin kit, la nota de General MIDI. */
function abNotaAuto(i, pads) {
  const R = AB_ROLES[AB_FAB[i - 1].rol];
  if (!pads || !pads.length) return R.gm;
  const cand = pads.filter(p => R.si.test(p.nom) && !(R.no && R.no.test(p.nom)));
  const pd = cand.find(p => p.nota === R.gm) || cand[0]
    || pads.find(p => p.nota === R.gm) || pads[Math.min(i - 1, pads.length - 1)];
  return pd.nota;
}
/* La nota que toca la voz i: la elegida en el desplegable o, con -1, la de AUTO. */
function abNota(ps, i, pads) {
  const n = Math.round(+ps['n' + i]);
  return Number.isFinite(n) && n >= 0 ? clamp(n, 0, 127) : abNotaAuto(i, pads);
}
/* Los parámetros de las cuatro voces. Los nombres llevan el número de la voz
   porque es lo que sale en el selector de automatización, donde no hay
   sección que los sitúe. */
function abParams() {
  const o = [];
  for (let i = 1; i <= AB_VOCES; i++) {
    const f = AB_FAB[i - 1], sec = 'VOZ ' + i;
    o.push(
      { k: 'n' + i, n: 'Sonido ' + i, d: -1, hidden: 1 },
      { k: 'a' + i, n: 'Densidad ' + i, min: 0.01, max: 0.99, d: f.a, sec, snap: abCuantiza,
        format: v => { const pr = abPropDe(v); return pr ? pr.n : (+v).toFixed(3); }, formatGuia: 1 },
      { k: 't' + i, n: 'Letra ' + i, min: 0, max: 1, d: f.t, step: 1, sw: ['A', 'B'], sec },
      { k: 'l' + i, n: 'Lectura ' + i, min: 0, max: AB_LECT.length - 1, d: f.l, step: 1,
        sw: AB_LECT.map(x => '÷' + x), sec },
      { k: 'f' + i, n: 'Fase ' + i, min: 0, max: 0.999, d: f.f, sec },
      { k: 'o' + i, n: 'Desplazar ' + i, min: 0, max: 15, d: f.o, step: 1, sec },
      { k: 'v' + i, n: 'Vel. ' + i, min: 1, max: 127, d: f.v, step: 1, sec },
      { k: 'm' + i, n: 'Silenciar ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'SÍ'], sec });
  }
  return o;
}
/* Las notas de la guía, que son cuatro veces las mismas: se generan, como las
   del Mixtronium. */
function abNotasGuia(en) {
  const o = en ? {
    gate: 'Each note’s length, as a fraction of the step. On percussion it makes no difference; with a tuned instrument it does.',
    grv: 'STRAIGHT plays on the grid. TO GROOVE takes the project’s global swing —the Groove control in the top bar—: everything that follows the groove lands on the same displaced grid.'
  } : {
    gate: 'Duración de cada nota, como fracción del paso. En percusión da igual; con un instrumento afinado, no.',
    grv: 'RECTO toca en la rejilla. AL GROOVE toma el swing global del proyecto —el control Groove de la barra superior—: todo lo que siga al groove cae sobre la misma rejilla desplazada.'
  };
  for (let i = 1; i <= AB_VOCES; i++) Object.assign(o, en ? {
    ['a' + i]: `Share of B letters in voice ${i}’s word. The named ratios —φ, φ⁴, √2, 1/e and π never repeat; 3/8 and 1/4 do— are chosen from the drop-down; the knob moves in thousandths.`,
    ['t' + i]: `The letter voice ${i} plays on. On B it plays as often as the density says; on A, the rest of the time.`,
    ['l' + i]: `Every how many steps voice ${i} reads a letter: ÷1 every sixteenth, ÷4 every quarter note.`,
    ['f' + i]: `Where voice ${i} starts reading its word. The same ratio with another phase gives another reading of the same pattern.`,
    ['o' + i]: `Steps voice ${i}’s reading is delayed, from 0 to 15.`,
    ['v' + i]: `Velocity of voice ${i}’s hits.`,
    ['m' + i]: `Silences voice ${i} without touching its settings. It is the M button on its row.`
  } : {
    ['a' + i]: `Cuántas letras B lleva la palabra de la voz ${i}. Las proporciones con nombre —φ, φ⁴, √2, 1/e y π no se repiten; 3/8 y 1/4, sí— se eligen en el desplegable; el mando va de milésima en milésima.`,
    ['t' + i]: `En qué letra suena la voz ${i}. En la B suena tanto como diga la densidad; en la A, el resto de las veces.`,
    ['l' + i]: `Cada cuántos pasos lee la voz ${i} una letra: ÷1 en cada semicorchea, ÷4 en cada negra.`,
    ['f' + i]: `Dónde empieza a leer su palabra la voz ${i}. La misma proporción con otra fase da otra lectura del mismo patrón.`,
    ['o' + i]: `Pasos que se retrasa la lectura de la voz ${i}, de 0 a 15.`,
    ['v' + i]: `Velocidad de los golpes de la voz ${i}.`,
    ['m' + i]: `Calla la voz ${i} sin tocar sus ajustes. Es el botón M de su fila.`
  });
  return o;
}

})(); // ── fin de los nombres propios
