/* ==========================================================================
   ARPEG · lo que el arpegiador necesita saber de las notas que recibe
   Un RACIMO es un acorde tal como se toca: las notas que empiezan a menos de
   `ARP_RACIMO` pulsos de la primera. Un acorde escrito a mano en un clip empieza
   todo en el mismo instante; uno tocado en vivo, escalonado unos milisegundos, y
   para Hold y para el principio del recorrido son el mismo acorde. 0,1 pulsos son
   43 ms a 138 BPM: cabe una mano, no cabe una semicorchea (0,25).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { arpMirada, arpMiradaSola, rcParams, rcVoz, rcPatron, rcGlobal, rcIndice, rcSeccionesVuelta, rcCiclo, rcNotaAuto, rcNotas, rcPeriodico, rcSortearPatron, rcSortearDesp, rcPlanVolcado });
Object.defineProperties(globalThis, { ARP_RACIMO: { get: () => ARP_RACIMO, enumerable: true, configurable: true }, RC_VOCES: { get: () => RC_VOCES, enumerable: true, configurable: true }, RC_PASOS: { get: () => RC_PASOS, enumerable: true, configurable: true }, RC_FAB_PAT: { get: () => RC_FAB_PAT, enumerable: true, configurable: true }, RC_ROLES: { get: () => RC_ROLES, enumerable: true, configurable: true }, rcMod: { get: () => rcMod, enumerable: true, configurable: true }, rcFuente: { get: () => rcFuente, enumerable: true, configurable: true } });
const ARP_RACIMO = 0.1;

/* Cuánto hay que mirar hacia atrás para que el arpegiador vea lo que YA suena en
   `a`. `gatherMidi` recoge las notas por su PRINCIPIO, así que una nota que
   empezó antes de la ventana no está: con 16 pulsos de margen fijos, un acorde
   de más de 16 pulsos dejaba de arpegiar a los 16. Lo que puede estar sonando en
   `a` empezó, como mucho, en el principio del clip que cruza `a` (lo que se
   mantiene de un clip del Lanzador, en lo que mide su contenido). Con Hold el
   acorde puede estar mucho más lejos: 512 pulsos como mínimo. Sin un ARPeg en la
   cadena, los 16 de siempre.
   Y con un NOTECHO, además, lo que dura su cola (`ncoCola`): una nota que empezó
   antes de eso ya no tiene ningún eco por delante. Se SUMA, no se toma el mayor:
   un ARPeg detrás de un Notecho arpegia también los ecos de notas viejas. */
function arpMirada(t, fx, a) {
  return arpMiradaSola(t, fx, a) + ncoCola(fx);
}
function arpMiradaSola(t, fx, a) {
  const arps = fx.filter(d => d.type === 'arpeg');
  if (!arps.length) return 16;
  let atras = 0;
  (t.clips || []).forEach(c => {
    if (c.start <= a + 1e-9 && c.start + c.len > a) atras = Math.max(atras, a - c.start);
  });
  (t.slots || []).forEach(c => { if (c) atras = Math.max(atras, c.len || 0, bucCont(c)); });
  const base = Math.max(16, atras + ARP_RACIMO + 1);
  return arps.some(d => d.params.hold > 0.5) ? Math.max(512, base) : base;
}

/* ============================================================================
   REICHIER · un secuenciador de phasing de patrones
   El de Steve Reich en «Clapping Music»: dos intérpretes tocan el MISMO patrón
   de doce pulsos; uno lo repite tal cual y el otro se adelanta un pulso cada
   doce repeticiones, hasta volver a coincidir. Es phasing DISCRETO: la fase
   salta un paso a cada sección, y por eso se puede volcar a clip sin
   aproximar nada (el continuo, por diferencia de tempo, no cabe en una rejilla).
   Ocho voces. La 1 es la MAESTRA: su patrón es el que se escribe y no se
   desplaza nunca. Las demás lo HEREDAN (ENLAZADA, de fábrica) o tienen el
   suyo (PROPIA); cada una se desplaza `av` pasos por sección, o se queda
   quieta si está FIJA —un charles de pulso, mientras las otras derivan—.
   Lo pidió Lord Labsubs el 2-nov-2026, orientado a beats, con el dado y el
   volcado a MIDI, y que siguiera al groove.
   LA CUENTA ES CERRADA, como la de AuralBeats: para el paso k, contado desde
   el origen del arreglo (o desde `ini`), la sección es ⌊kk / (L·R)⌋ y la
   voz lee el índice (kk − o − av·sección) mod L de su patrón. No hay estado
   que arrastrar, así que lo que suena no depende de por dónde se empiece a
   reproducir, y el compás 300 cuesta lo mismo que el primero.
   `rcNotas` es la ÚNICA cuenta: la usan el planificador y el volcado a clip.
   ========================================================================== */
const RC_VOCES = 8;
const RC_PASOS = 16;                     // el máximo de L: lo que se dibuja siempre
const RC_PASO_DEF = 5;                   // 1/8: Clapping Music son doce corcheas
/* El patrón de la partitura —tres palmas, silencio, dos, silencio, una,
   silencio, dos, silencio— como el de fábrica de la voz 1 (y el de las propias
   hasta que se toquen). Los estados son 0 callado, 1 golpe y 2 acento. */
const RC_FAB_PAT = [1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0];
/* Cuánto se adelanta cada voz por sección. La 2 hace lo de la partitura (+1);
   las demás están calladas de fábrica y traen otros pasos para que, al
   encenderlas, ya hagan algo distinto entre sí. */
const RC_AVANCE = [0, 1, 2, 3, 4, -1, -2, -3];
/* Qué pad busca cada voz en AUTO, por su NOMBRE, con los papeles de AuralBeats
   para los cuatro primeros (`AB_ROLES`: el mismo reparto de regexp) y cuatro
   más. `gm` desempata y es la nota que se toca sin kit. */
const RC_ROLES = [
  AB_ROLES.kick,
  { si: /caja|snare|\bsd\b/i, no: /rim|aro|stick/i, gm: 38 },
  AB_ROLES.hat,
  AB_ROLES.clap,
  AB_ROLES.perc,
  { si: /rim|aro|stick|\brs\b/i, no: null, gm: 37 },
  { si: /charles|hi-?hat|\bhh\b|\boh\b/i, no: /cerrad|closed|\bch\b/i, gm: 46 },
  { si: /cencerro|cowbell|\bcb\b|ride|crash|platillo|cymbal|\bcy\b/i, no: null, gm: 56 }
];
const RC_VOLCADOS = ['CICLO', 'PIEZA', 'SECCIONES'];
/* Lo que se vuelca como mucho: pasados 8192 pasos el clip no es editable. */
const RC_TOPE_PASOS = 8192;

const rcMod = (n, L) => ((n % L) + L) % L;

/* Los parámetros. Los pasos de los patrones van `hidden` y `noauto`: son
   ciento veintiocho números que se escriben con el dado, con el ratón en las
   casillas o por el MCP, y automatizarlos uno a uno no tiene sentido. Del
   ninguno sale en la guía (`hidden`); de las voces, sólo la 1 enseña sus tres
   mandos de muestra —silencio, desplazar y velocidad—, como MiniSQ con sus
   dieciséis pasos. */
function rcParams() {
  const p = [
    { k: 'len', n: 'Pasos', min: 2, max: RC_PASOS, d: 12, step: 1, sec: 'PHASING',
      h: 'Cuántos pasos dura el patrón. Los que quedan fuera siguen ahí, atenuados, y vuelven al alargarlo.' },
    { k: 'rep', n: 'Repeticiones', min: 1, max: 16, d: 12, step: 1, sec: 'PHASING',
      h: 'Cuántas veces se repite el patrón antes de que las voces se desplacen: lo que dura una sección.' },
    { k: 'paso', n: 'Paso', min: 0, max: MSQ_RATE.length - 1, d: RC_PASO_DEF, step: 1, sw: MSQ_RATE_N, sec: 'PHASING',
      h: 'Cuánto dura cada paso, de 4 compases a 1/32.' },
    { k: 'ini', n: 'Inicio', min: 0, max: 64, d: 0, step: 1, sec: 'PHASING',
      h: 'En qué compás empieza a sonar, contado desde el principio del arreglo. Las secciones se cuentan desde ahí, así que arranca siempre al unísono.' },
    { k: 'gate', n: 'Gate', min: 0.05, max: 1, d: 0.5, sec: 'AJUSTES' },
    { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'AJUSTES' },
    /* Lo que se vuelca: un ciclo (el que vuelve a empezar, para un bucle), la
       pieza (acaba al unísono, como la partitura) o un número de secciones. */
    { k: 'vm', n: 'Volcar', min: 0, max: 2, d: 0, step: 1, sw: RC_VOLCADOS, hidden: 1 },
    { k: 'vs', n: 'Secciones al volcar', min: 1, max: 32, d: 4, step: 1, hidden: 1 }];
  for (let i = 1; i <= RC_VOCES; i++) {
    const sec = 'VOZ ' + i, oculto = i > 1;
    p.push(
      { k: 'n' + i, n: 'Sonido ' + i, d: -1, hidden: 1 },
      { k: 'm' + i, n: 'Silenciar ' + i, min: 0, max: 1, d: i <= 2 ? 0 : 1, step: 1, sw: ['NO', 'SÍ'], sec, hidden: oculto },
      { k: 'e' + i, n: 'Patrón ' + i, min: 0, max: 1, d: 1, step: 1, sw: ['PROPIO', 'DE LA 1'], sec, hidden: 1 },
      { k: 'x' + i, n: 'Fijar ' + i, min: 0, max: 1, d: i === 1 ? 1 : 0, step: 1, sw: ['NO', 'SÍ'], sec, hidden: 1 },
      { k: 'o' + i, n: 'Desplazar ' + i, min: 0, max: 15, d: 0, step: 1, sec, hidden: oculto },
      { k: 'av' + i, n: 'Avance ' + i, min: -4, max: 4, d: RC_AVANCE[i - 1], step: 1, sec, hidden: 1 },
      { k: 'v' + i, n: 'Vel. ' + i, min: 1, max: 127, d: 100, step: 1, sec, hidden: oculto });
  }
  for (let i = 1; i <= RC_VOCES; i++) for (let k = 1; k <= RC_PASOS; k++)
    p.push({ k: 's' + i + '_' + k, n: 'Voz ' + i + ' · paso ' + k, min: 0, max: 2, d: RC_FAB_PAT[k - 1], step: 1,
      sw: ['OFF', 'ON', 'ACENTO'], sec: 'PASOS ' + i, hidden: 1, noauto: 1 });
  return p;
}

/* La voz i tal como la leen el motor, el panel y los volcados. La 1 es siempre
   maestra y fija. */
function rcVoz(ps, i) {
  const num = (x, d) => Number.isFinite(+x) ? +x : d;
  return {
    m: num(ps['m' + i], i <= 2 ? 0 : 1) > 0.5,
    e: i > 1 && num(ps['e' + i], 1) > 0.5,
    x: i === 1 || num(ps['x' + i], 0) > 0.5,
    o: clamp(Math.round(num(ps['o' + i], 0)), 0, 15),
    av: clamp(Math.round(num(ps['av' + i], RC_AVANCE[i - 1])), -4, 4),
    v: clamp(Math.round(num(ps['v' + i], 100)), 1, 127)
  };
}
/* De quién es el patrón que lee la voz i: el suyo, o el de la 1 si está
   enlazada. */
const rcFuente = (ps, i) => (i === 1 || !rcVoz(ps, i).e) ? i : 1;
function rcPatron(ps, i) {
  const src = rcFuente(ps, i), pat = [];
  for (let k = 1; k <= RC_PASOS; k++) {
    const v = Math.round(+ps['s' + src + '_' + k]);
    pat.push(v >= 2 ? 2 : v >= 1 ? 1 : 0);
  }
  return pat;
}
/* Lo común a las ocho voces, en el proyecto `Q`: longitud, repeticiones, lo
   que dura el paso y desde qué paso se cuenta (`ini` está en compases; el
   compás es el de `msqCompas`, el de MiniSQ). */
function rcGlobal(ps, Q) {
  const L = clamp(Math.round(+ps.len || 12), 2, RC_PASOS);
  const R = clamp(Math.round(+ps.rep || 12), 1, 16);
  const st = msqPaso(ps.paso == null ? RC_PASO_DEF : ps.paso, Q);
  const ini = Math.max(0, Math.round((Math.max(0, +ps.ini || 0) * msqCompas(Q)) / st));
  return { L, R, st, ini };
}
/* A qué casilla del patrón toca la voz z en el paso k. LA cuenta. */
function rcIndice(z, g, k) {
  const kk = k - g.ini;
  const s = kk < 0 ? 0 : Math.floor(kk / (g.L * g.R));
  return rcMod(kk - z.o - (z.x ? 0 : z.av) * s, g.L);
}
/* Cuántas secciones tarda la voz z en volver a coincidir con el patrón sin
   mover: L / mcd(L, avance). Una voz fija, o con un avance múltiplo de L, no
   se mueve nunca: 1. */
function rcSeccionesVuelta(z, L) {
  const av = rcMod(z.x ? 0 : z.av, L);
  return av === 0 ? 1 : L / bcMcd(L, av);
}
/* El ciclo del conjunto: cuántas secciones tardan en volver a coincidir todas
   las voces que suenan, y a cuántos pasos equivale. Con ninguna voz en marcha,
   null; con ninguna que se mueva, el patrón mismo (L pasos). */
function rcCiclo(ps, Q) {
  const g = rcGlobal(ps, Q);
  let secs = null;
  for (let i = 1; i <= RC_VOCES; i++) {
    const z = rcVoz(ps, i);
    if (z.m) continue;
    const s = rcSeccionesVuelta(z, g.L);
    secs = secs == null ? s : bcMcm(secs, s);
  }
  if (secs == null) return null;
  return { g, secs, pasos: secs === 1 ? g.L : g.L * g.R * secs };
}
/* La nota de la voz i: la elegida o, con -1, la de AUTO por papel. */
function rcNotaAuto(i, pads) {
  const R = RC_ROLES[i - 1];
  if (!pads || !pads.length) return R.gm;
  const cand = pads.filter(p => R.si.test(p.nom) && !(R.no && R.no.test(p.nom)));
  const pd = cand.find(p => p.nota === R.gm) || cand[0]
    || pads.find(p => p.nota === R.gm) || pads[Math.min(i - 1, pads.length - 1)];
  return pd.nota;
}
function rcNota(ps, i, pads) {
  const n = Math.round(+ps['n' + i]);
  return Number.isFinite(n) && n >= 0 ? clamp(n, 0, 127) : rcNotaAuto(i, pads);
}
/* LAS NOTAS de [a, b) en el proyecto `Pp`. El planificador la llama con el
   proyecto vivo y el volcado con el recto (`proyectoRecto`): así el clip ya se
   toca con el groove y no lo lleva dentro.
   El recorrido es el de BeatCells: los pasos desde el origen, con el margen del
   groove por la izquierda en pasos enteros —sin groove no hace falta mirar
   atrás—. Antes de `ini` no suena nada. */
function rcNotas(d, a, b, Pp) {
  const ps = d.params, out = [];
  const g = rcGlobal(ps, Pp);
  const t = abPistaDe(d, Pp);
  const pads = padsDeInst(t && t.inst ? t.inst : null);
  const vs = [];
  for (let i = 1; i <= RC_VOCES; i++) {
    const z = rcVoz(ps, i);
    if (z.m) continue;
    z.pat = rcPatron(ps, i);
    z.nota = rcNota(ps, i, pads);
    vs.push(z);
  }
  if (!vs.length) return out;
  const gate = clamp(+ps.gate || 0.5, 0.05, 1);
  const grv = ps.grv > 0.5;
  const mg = grv ? Math.ceil(grooveMax(Pp) / g.st) : 0;
  const first = Math.max(g.ini, Math.floor(a / g.st) - mg), last = Math.floor((b - 1e-9) / g.st);
  for (let k = first; k <= last; k++) {
    const tg = grv ? grooveAplicar(Pp, k * g.st) : k * g.st;
    if (tg < a - 1e-9 || tg >= b - 1e-9) continue;   /* la misma tolerancia a los dos lados: si no, una nota en el borde cuenta en dos ventanas */
    for (const z of vs) {
      const e = z.pat[rcIndice(z, g, k)];
      if (e) out.push({ abs: tg, p: z.nota, v: e > 1 ? Math.min(127, z.v + 25) : z.v, l: g.st * gate });
    }
  }
  return out;
}
/* ¿Se repite el patrón consigo mismo girado? Un patrón periódico —X.X.X.X.—
   da pocas figuras al desfasarse contra sí mismo: es lo que el dado evita. */
function rcPeriodico(pat) {
  const L = pat.length;
  for (let d = 1; d < L; d++) {
    if (L % d) continue;
    if (pat.every((x, j) => x === pat[(j + d) % L])) return true;
  }
  return false;
}
/* El dado del patrón que lee la voz i (su fuente). Entre la mitad y las tres
   cuartas partes de los pasos con golpe —Clapping Music lleva 8 de 12—, nunca
   todo lleno, un solo golpe ni un patrón periódico, y alrededor de uno de cada
   cinco golpes con acento. Se vuelve a tirar hasta que sale uno bueno; las
   tiradas son del usuario, no de la reproducción, así que `Math.random()` no
   rompe que lo exportado sea lo que se oye. */
function rcSortearPatron(ps, i) {
  const L = clamp(Math.round(+ps.len || 12), 2, RC_PASOS);
  const src = rcFuente(ps, i), r = n => Math.floor(Math.random() * n);
  let pat = null;
  for (let intento = 0; intento < 300; intento++) {
    const n = clamp(Math.round(L * (0.5 + Math.random() * 0.25)), 2, Math.max(2, L - 1));
    const idx = Array.from({ length: L }, (_, j) => j);
    for (let j = L - 1; j > 0; j--) { const q = r(j + 1); [idx[j], idx[q]] = [idx[q], idx[j]]; }
    pat = new Array(L).fill(0);
    idx.slice(0, n).forEach(j => { pat[j] = 1; });
    if (!rcPeriodico(pat)) break;
  }
  pat = pat.map(x => x && Math.random() < 0.2 ? 2 : x);
  for (let k = 1; k <= RC_PASOS; k++) ps['s' + src + '_' + k] = k <= L ? pat[k - 1] : 0;
}
/* El dado de los desplazamientos: desplazar y avance de las voces que no están
   fijas, sin dejar un avance que no se mueve. */
function rcSortearDesp(ps) {
  const L = clamp(Math.round(+ps.len || 12), 2, RC_PASOS);
  const r = n => Math.floor(Math.random() * n), AV = [-3, -2, -1, 1, 2, 3];
  for (let i = 2; i <= RC_VOCES; i++) {
    if (rcVoz(ps, i).x) continue;
    let av = AV[r(AV.length)];
    for (let j = 0; j < 12 && rcMod(av, L) === 0; j++) av = AV[r(AV.length)];
    ps['o' + i] = r(L);
    ps['av' + i] = av;
  }
}
/* Lo que se vuelca. Devuelve los pasos, si el clip va en bucle y si se ha
   cortado al tope; o null con todas las voces calladas.
   · CICLO: lo que tarda el conjunto en volver a empezar, redondeado a
     compases para que el bucle caiga en la barra —como BeatCells—.
   · PIEZA: el ciclo y una sección más, la que vuelve al unísono: son las 13
     secciones (156 compases) de la partitura. No va en bucle.
   · SECCIONES: las que se pidan. Tampoco va en bucle. */
function rcPlanVolcado(ps, Q) {
  const c = rcCiclo(ps, Q);
  if (!c) return null;
  const g = c.g, vm = clamp(Math.round(+ps.vm || 0), 0, 2), sec = g.L * g.R;
  let pasos, loop = true;
  if (vm === 1) { pasos = c.secs === 1 ? sec : sec * (c.secs + 1); loop = c.secs === 1; }
  else if (vm === 2) { pasos = sec * clamp(Math.round(+ps.vs || 4), 1, 32); loop = false; }
  else pasos = bcMcm(Math.max(1, Math.round(msqCompas(Q) / g.st)), c.pasos);
  const cortado = pasos > RC_TOPE_PASOS;
  if (cortado) pasos = RC_TOPE_PASOS;
  return { g, pasos, loop, cortado, len: pasos * g.st };
}

})(); // ── fin de los nombres propios
