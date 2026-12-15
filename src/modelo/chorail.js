/* ============================================================================
   CHORAIL · la ficha, el panel y el dibujo de las vocales
   ----------------------------------------------------------------------------
   Vocales cantadas por formantes, de una voz a un coro (el motor, en el banner
   CHORAIL · EL MOTOR del worklet). Los mandos son números sueltos que el
   motor lee en cada bloque: no hay nada que armar aquí. El dibujo es el
   triángulo de las vocales del tipo de voz elegido —F2 de derecha a
   izquierda, F1 de arriba abajo, como se dibuja en fonética— con el camino de
   U O A E I, la VOCAL (punto lleno) y la VOCAL 2 (hueco, con su flecha si
   HABLA la recorre); pulsar el camino pone la VOCAL ahí.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { crParams, crLayout, crPuntos, crDibujar, crClic, crNotasGuia });
const CR_LETRAS = ['U', 'O', 'A', 'E', 'I'];
const CR_TIPOS_N = ['BAJOS', 'TENORES', 'CONTRALTOS', 'SOPRANOS', 'NIÑOS'];
/* Los mismos formantes que el motor (F1 y F2 de U O A E I por base) y la
   base y la escala de cada tipo: lo que se dibuja es lo que suena. */
const CR_VF_UI = [
  [[378, 997], [497, 910], [768, 1333], [580, 1799], [342, 2322]],
  [[459, 1105], [555, 1035], [936, 1551], [731, 2058], [437, 2761]],
  [[494, 1345], [597, 1137], [1002, 1688], [749, 2267], [452, 3081]]];
const CR_TIPOS_UI = [[0, 0.93], [0, 1], [1, 0.95], [1, 1], [2, 1]];
function crVocalTxt(v) {
  const x = Math.max(0, Math.min(100, +v || 0)) * 0.04, i = Math.min(3, Math.floor(x)), f = x - i;
  return f < 0.15 ? CR_LETRAS[i] : f > 0.85 ? CR_LETRAS[i + 1] : CR_LETRAS[i] + '–' + CR_LETRAS[i + 1];
}
const crPc = v => Math.round(+v || 0) + ' %';
const crSeg = v => { const x = +v || 0; return x <= 0 ? T('NO') : (x < 1 ? Math.round(x * 1000) + ' ms' : x.toFixed(2).replace('.', IDIOMA === 'en' ? '.' : ',') + ' s'); };
/* LA MATRIZ: los orígenes y destinos del worklet (CR_D_*), en el mismo
   orden. Son datos del proyecto: los nuevos van al final y ninguno se
   reordena. */
const CR_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Velocidad', 'Nota', 'Aleatorio', 'Env amp',
  'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const CR_DST = ['—', 'Tono', 'Vocal', 'Desplazamiento', 'Resonancia', 'Boca cerrada', 'Glotis',
  'Aliento', 'Humano', 'Desafinación', 'Profundidad del vibrato', 'Velocidad del vibrato', 'Volumen',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
/* En el orden de las secciones del panel: quien busca un destino lo busca
   donde está su mando. */
const CR_DST_GRUPOS = [
  ['', [0]],
  ['Voz', [2]],
  ['Formantes', [3, 4, 5]],
  ['Garganta', [6, 7, 8]],
  ['Coro', [9]],
  ['Vibrato', [10, 11]],
  ['Tono', [1]],
  ['LFOs', [13, 14, 15]],
  ['Salida', [12]]
];
/* Los tres LFOs y las ocho ranuras, con los nombres de los de Raids: un LFO
   tiene que leerse igual en todos los instrumentos. */
function crModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS, sec: 'LFO' },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1, sec: 'LFO' },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN, sec: 'LFO' });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: CR_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: CR_SRC, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: CR_DST.length - 1, d: 0, step: 1, sw: CR_DST, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0, sec: 'MODULACIÓN' },
    mtxMultParam(k, [0, 1, 2], 'MODULACIÓN'));
  return l;
}
function crParams() {
  const re = { hook() { if (typeof renderChain === 'function') renderChain(); } };
  return [
    { k: 'tip', n: 'Tipo de voz', min: 0, max: 4, d: 1, step: 1, sw: CR_TIPOS_N, sinApagado: 1, sec: 'VOZ', hook: re.hook },
    { k: 'vw', n: 'Vocal', min: 0, max: 100, d: 50, step: 1, format: crVocalTxt, sec: 'VOZ' },
    { k: 'vw2', n: 'Vocal 2', min: 0, max: 100, d: 50, step: 1, format: crVocalTxt, sec: 'VOZ' },
    { k: 'hab', n: 'Habla', min: 0, max: 4, d: 0, format: crSeg, sec: 'VOZ' },
    { k: 'rnd', n: 'Azar', min: 0, max: 100, d: 0, format: crPc, sec: 'VOZ' },
    { k: 'shf', n: 'Desplazamiento', corto: 'Desplaz.', min: -12, max: 12, d: 0, u: ' st', bipolar: 1, sec: 'FORMANTES' },
    { k: 'seg', n: 'Seguimiento', min: 0, max: 100, d: 24, format: crPc, sec: 'FORMANTES' },
    { k: 'q', n: 'Resonancia', min: 0, max: 100, d: 50, format: crPc, sec: 'FORMANTES' },
    { k: 'boc', n: 'Boca cerrada', corto: 'Boca', min: 0, max: 100, d: 0, format: crPc, sec: 'FORMANTES' },
    { k: 'buz', n: 'Glotis', min: 0, max: 100, d: 50, format: crPc, sec: 'GARGANTA' },
    { k: 'ali', n: 'Aliento', min: 0, max: 100, d: 8, format: crPc, sec: 'GARGANTA' },
    { k: 'hum', n: 'Humano', min: 0, max: 100, d: 20, format: crPc, sec: 'GARGANTA' },
    { k: 'can', n: 'Cantores', min: 1, max: 8, d: 3, step: 1, sec: 'CORO' },
    { k: 'dsf', n: 'Desafinación', corto: 'Desafin.', min: 0, max: 50, d: 12, u: ' ct', sec: 'CORO' },
    { k: 'dsv', n: 'Dispersión de la vocal', corto: 'Dispersión', min: 0, max: 100, d: 15, format: crPc, sec: 'CORO' },
    { k: 'ret', n: 'Retardo de entrada', corto: 'Llegada', min: 0, max: 100, d: 15, u: ' ms', sec: 'CORO' },
    { k: 'anc', n: 'Anchura', min: 0, max: 100, d: 60, format: crPc, sec: 'CORO' },
    { k: 'vbr', n: 'Velocidad del vibrato', corto: 'Frecuencia', min: 0, max: 9, d: 5.2, u: ' Hz', sec: 'VIBRATO' },
    { k: 'vbp', n: 'Profundidad del vibrato', corto: 'Profundidad', min: 0, max: 100, d: 25, u: ' ct', sec: 'VIBRATO' },
    { k: 'vbd', n: 'Retardo del vibrato', corto: 'Retardo', min: 0, max: 2, d: 0.35, u: ' s', sec: 'VIBRATO' },
    { k: 'atk', n: 'Ataque', min: 0.001, max: 4, d: 0.12, u: ' s', log: 1, sec: 'AMPLITUD' },
    { k: 'dec', n: 'Caída', min: 0.01, max: 4, d: 0.6, u: ' s', log: 1, sec: 'AMPLITUD' },
    { k: 'sus', n: 'Sostenido', min: 0, max: 100, d: 85, format: crPc, sec: 'AMPLITUD' },
    { k: 'rel', n: 'Release', min: 0.01, max: 8, d: 0.5, u: ' s', log: 1, sec: 'AMPLITUD' },
    { k: 'vel', n: 'Sensibilidad a la velocidad', corto: 'Sens. vel.', min: 0, max: 100, d: 50, format: crPc, sec: 'AMPLITUD' },
    { k: 'mono', n: 'Mono', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sinApagado: 1, sec: 'TONO' },
    { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'TONO' },
    { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', bipolar: 1, sec: 'TONO' },
    { k: 'voc', n: 'Voces', min: 1, max: 16, d: 8, step: 1, sec: 'TONO' },
    { k: 'por', n: 'Portamento', min: 0, max: 2, d: 0, u: ' s', sec: 'TONO' },
    { k: 'pb', n: 'Rango de inflexión', corto: 'Inflexión', min: 0, max: 24, d: 2, step: 1, u: ' st', sec: 'TONO' },
    { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'TONO' },
    { k: 'vol', n: 'Volumen', min: -36, max: 24, d: 0, u: ' dB', sec: 'SALIDA' },
    ...crModParams()];
}
let CR_CORTOS = null;
function crLayout() {
  if (!CR_CORTOS) { CR_CORTOS = {}; crParams().forEach(d => { if (d.corto) CR_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => CR_CORTOS[k] ? [k, CR_CORTOS[k]] : k));
  return [
    /* Columnas de tres filas (12-dic-2026, pedido por Lord Labsubs): el
       panel, más estrecho. LFO y MODULACIÓN, como en todos. */
    /* El dibujo, debajo de Azar, en el hueco de su columna (`visor.col`). */
    { t: 'VOZ', sw: ['tip'], swDer: 1, visor: { col: 1, w: 124, h: 116 }, cols: c([['vw', 'vw2', 'hab'], ['rnd']]) },
    { t: 'FORMANTES', cols: c([['shf', 'seg', 'q'], ['boc']]) },
    { t: 'GARGANTA', cols: c([['buz', 'ali', 'hum']]) },
    { t: 'CORO', cols: c([['can', 'dsf', 'dsv'], ['ret', 'anc']]) },
    { t: 'VIBRATO', cols: c([['vbr', 'vbp', 'vbd']]) },
    { t: 'AMPLITUD', cols: c([['atk', 'dec', 'sus'], ['rel', 'vel']]) },
    { t: 'TONO', sw: ['mono'], swDer: 1, cols: c([['oct', 'fino', 'voc'], ['por', 'pb', 'mpr']]) },
    /* VOZ y TONO cuelgan su conmutador de la primera fila (`swDer`): con la
       barra arriba, las demás secciones reservan su hueco y LFO pedía 253 px. */
    { t: 'LFO', lfos: [1, 2, 3] },
    { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: CR_DST_GRUPOS } },
    { t: 'SALIDA', cols: [['vol']] }
  ];
}
/* EL DIBUJO. Las cuentas, en unidades del lienzo (va a doble resolución). */
function crPuntos(cv, dev) {
  const W = cv.width, H = cv.height, m = Math.round(W * 0.1), p = dev.params;
  const T0 = CR_TIPOS_UI[Math.max(0, Math.min(4, Math.round(+p.tip) || 0))], V = CR_VF_UI[T0[0]];
  const lx = f => Math.log(f), x0 = lx(3400), x1 = lx(750), y0 = lx(260), y1 = lx(1150);
  const pt = ([f1, f2]) => ({ x: m + (lx(f2 * T0[1]) - x0) / (x1 - x0) * (W - 2 * m), y: m + (lx(f1 * T0[1]) - y0) / (y1 - y0) * (H - 2 * m - 14) });
  const P = V.map(pt);
  const en = v => { const x = Math.max(0, Math.min(100, +v || 0)) * 0.04, i = Math.min(3, Math.floor(x)), f = x - i; return { x: P[i].x + (P[i + 1].x - P[i].x) * f, y: P[i].y + (P[i + 1].y - P[i].y) * f }; };
  return { P, en, W, H };
}
function crDibujar(g, cv, dev) {
  const p = dev.params, { P, en, W, H } = crPuntos(cv, dev), col = pantFam(dev.type), tenue = TEMA.inkFaint || TEMA.n4;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  g.lineWidth = 2; g.strokeStyle = TEMA.n4; g.beginPath();
  P.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
  g.font = 'bold ' + Math.round(Math.min(20, H * 0.09)) + 'px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
  P.forEach((q, i) => {
    g.fillStyle = TEMA.n1 || TEMA.n0; g.beginPath(); g.arc(q.x, q.y, 11, 0, 6.2832); g.fill();
    g.strokeStyle = cv._hover === Math.round(i * 25) ? TEMA.ink : TEMA.n4; g.stroke();
    g.fillStyle = tenue; g.fillText(CR_LETRAS[i], q.x, q.y + 1);
  });
  const a = en(p.vw), b = en(p.vw2), hab = +p.hab > 0;
  if (hab) {
    g.strokeStyle = col; g.globalAlpha = 0.6; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.lineWidth = 2.4; g.beginPath(); g.arc(b.x, b.y, 8, 0, 6.2832); g.stroke();
  }
  /* la boca cerrada: el punto se apaga hacia el murmullo */
  const boc = Math.max(0, Math.min(1, (+p.boc || 0) / 100));
  g.fillStyle = col; g.globalAlpha = 1 - boc * 0.7; g.beginPath(); g.arc(a.x, a.y, 9, 0, 6.2832); g.fill(); g.globalAlpha = 1;
  g.font = Math.round(Math.min(16, H * 0.075)) + 'px ' + TEMA.mono; g.fillStyle = tenue; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(T(CR_TIPOS_N[Math.max(0, Math.min(4, Math.round(+p.tip) || 0))]), 8, H - 8);
  g.textAlign = 'right'; g.fillText(boc > 0.5 ? 'M' : crVocalTxt(p.vw) + (hab ? ' → ' + crVocalTxt(p.vw2) : ''), W - 8, H - 8);
}
/* Pulsar el camino: la VOCAL en el punto más cercano del camino. */
function crClic(x, y, cv, dev) {
  const { P } = crPuntos(cv, dev);
  let mejor = null, d2 = Infinity;
  for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (L || 1)));
    const qx = a.x + dx * t, qy = a.y + dy * t, d = (x - qx) * (x - qx) + (y - qy) * (y - qy);
    if (d < d2) { d2 = d; mejor = (i + t) * 25; }
  }
  if (d2 > 30 * 30) return null;
  /* cerca de una letra, la letra justa */
  const r = Math.round(mejor / 25) * 25;
  return { k: 'vw', v: Math.abs(r - mejor) < 4 ? r : Math.round(mejor) };
}
/* Las notas de la guía para cada mando, en los tres idiomas. */
function crNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const G = {
    tip: ['El tipo de voz: de dónde salen los formantes (hombre, mujer o niño) y a qué altura. BAJOS y TENORES son voces de hombre, CONTRALTOS y SOPRANOS de mujer.', 'The voice type: where the formants come from (man, woman or child) and how high they sit. BASSES and TENORS are male voices, ALTOS and SOPRANOS female.', "El tipus de veu: d'on surten els formants (home, dona o nen) i a quina alçada. BAIXOS i TENORS són veus d'home, CONTRALTS i SOPRANOS de dona."],
    vw: ['La vocal que se canta, por el camino U O A E I: entre dos, una mezcla de las dos. También se elige pulsando el dibujo.', 'The vowel being sung, along the path U O A E I: in between two, a blend of both. You can also click the drawing.', 'La vocal que es canta, pel camí U O A E I: entre dues, una barreja de les dues. També es tria prement el dibuix.'],
    vw2: ['La vocal a la que va la nota con HABLA.', 'The vowel the note moves to with SPEECH.', 'La vocal cap a la qual va la nota amb PARLA.'],
    hab: ['Lo que tarda cada nota en ir de la VOCAL a la VOCAL 2: la boca se abre deprisa y luego se asienta. En NO, se queda en la VOCAL.', 'How long each note takes to go from VOWEL to VOWEL 2: the mouth opens fast and then settles. At NO it stays on VOWEL.', 'El que triga cada nota a anar de la VOCAL a la VOCAL 2: la boca s’obre de pressa i després s’assenta. En NO, es queda a la VOCAL.'],
    rnd: ['Cada nota tira hacia una vocal suya, al azar: al 100 %, cada una canta lo que quiere.', 'Each note leans towards a random vowel of its own: at 100 % each one sings whatever it likes.', 'Cada nota tira cap a una vocal seva, a l’atzar: al 100 %, cadascuna canta el que vol.'],
    shf: ['Sube o baja todos los formantes, en semitonos, sin tocar la nota: abajo, una garganta más grande; arriba, más pequeña.', 'Raises or lowers all formants, in semitones, without touching the pitch: down is a bigger throat, up a smaller one.', 'Puja o baixa tots els formants, en semitons, sense tocar la nota: avall, una gola més gran; amunt, més petita.'],
    seg: ['Cuánto siguen los formantes a la tecla: a 0 son fijos; arriba, las notas agudas suenan de una garganta más pequeña.', 'How much the formants follow the key: at 0 they are fixed; higher, high notes sound like a smaller throat.', 'Quant segueixen els formants la tecla: a 0 són fixos; amunt, les notes agudes sonen d’una gola més petita.'],
    q: ['Lo estrechos que son los formantes: arriba, vocales más claras que silban; abajo, más apagadas.', 'How narrow the formants are: higher gives clearer, ringing vowels; lower, duller ones.', 'Com d’estrets són els formants: amunt, vocals més clares que xiulen; avall, més apagades.'],
    boc: ['Cierra la boca: la vocal pasa al murmullo nasal, como al tararear con la boca cerrada.', 'Closes the mouth: the vowel turns into a nasal murmur, like humming with the mouth shut.', 'Tanca la boca: la vocal passa al murmuri nasal, com quan es taral·leja amb la boca tancada.'],
    buz: ['Cómo se cierra la glotis: abajo, una voz suave y oscura; arriba, apretada y brillante. La velocidad y la presión lo suben.', 'How the glottis closes: low is a soft, dark voice; high a pressed, bright one. Velocity and pressure raise it.', 'Com es tanca la glotis: avall, una veu suau i fosca; amunt, estreta i brillant. La velocitat i la pressió el pugen.'],
    ali: ['El aire que se escapa: un poco da una voz con aliento; arriba, la voz se apaga y queda un susurro.', 'Air escaping: a little gives a breathy voice; at the top the voice fades and only a whisper is left.', 'L’aire que s’escapa: una mica dona una veu amb alè; amunt, la veu s’apaga i queda un xiuxiueig.'],
    hum: ['Lo que no está quieto en una voz de verdad: una deriva lenta del tono y del nivel de cada cantor.', 'What is never still in a real voice: a slow drift in each singer’s pitch and level.', 'El que no està quiet en una veu de veritat: una deriva lenta del to i del nivell de cada cantaire.'],
    can: ['Cuántos cantan cada nota, de un solista a ocho.', 'How many sing each note, from a soloist to eight.', 'Quants canten cada nota, d’un solista a vuit.'],
    dsf: ['Cuánto se separan en afinación los cantores de una nota, en centésimas.', 'How far apart in tuning the singers of one note are, in cents.', 'Quant se separen en afinació els cantaires d’una nota, en cèntims.'],
    dsv: ['Cuánto se aparta la vocal de cada cantor de la de los demás.', 'How far each singer’s vowel strays from the others’.', 'Quant s’aparta la vocal de cada cantaire de la dels altres.'],
    ret: ['Lo tarde que puede entrar cada cantor, como un coro que no ataca a la vez.', 'How late each singer may come in, like a choir that does not attack together.', 'Com de tard pot entrar cada cantaire, com un cor que no ataca alhora.'],
    anc: ['Cómo se reparten los cantores en el estéreo: 0 es todos en el centro.', 'How the singers spread across the stereo field: 0 puts them all in the centre.', 'Com es reparteixen els cantaires a l’estèreo: 0 és tots al centre.'],
    vbr: ['La velocidad del vibrato. Cada cantor lleva el suyo, un poco distinto.', 'Vibrato speed. Each singer has their own, slightly different.', 'La velocitat del vibrato. Cada cantaire porta el seu, una mica diferent.'],
    vbp: ['Cuánto mueve el vibrato el tono, en centésimas. La rueda de modulación le suma hasta 60.', 'How much the vibrato moves pitch, in cents. The mod wheel adds up to 60 more.', 'Quant mou el vibrato el to, en cèntims. La roda de modulació hi suma fins a 60.'],
    vbd: ['Lo que tarda el vibrato en llegar después de la nota; entra poco a poco.', 'How long the vibrato waits after the note; it fades in.', 'El que triga el vibrato a arribar després de la nota; entra a poc a poc.'],
    atk: ['Lo que tarda la nota en llegar arriba.', 'How long the note takes to reach full level.', 'El que triga la nota a arribar a dalt.'],
    dec: ['Lo que tarda en bajar al sostenido.', 'How long it takes to fall to the sustain level.', 'El que triga a baixar al sosteniment.'],
    sus: ['El nivel mientras se mantiene la tecla.', 'The level while the key is held.', 'El nivell mentre es manté la tecla.'],
    rel: ['Lo que tarda en apagarse al soltar.', 'How long it takes to die away after release.', 'El que triga a apagar-se en deixar anar.'],
    vel: ['Cuánto cambia el nivel y el brillo con la velocidad de la nota.', 'How much level and brightness follow note velocity.', 'Quant canvien el nivell i la brillantor amb la velocitat de la nota.'],
    mono: ['MONO: una voz que pasa de nota en nota sin volver a empezar, con el portamento si lo hay.', 'MONO: one voice moving from note to note without restarting, with portamento if set.', 'MONO: una veu que passa de nota en nota sense tornar a començar, amb el portament si n’hi ha.'],
    oct: ['Transposición por octavas.', 'Octave transpose.', 'Transposició per octaves.'],
    fino: ['Afinación fina, en centésimas.', 'Fine tuning, in cents.', 'Afinació fina, en cèntims.'],
    voc: ['Cuántas notas suenan a la vez, de 1 a 16; cada una con todos sus cantores.', 'How many notes sound at once, 1 to 16; each one with all its singers.', 'Quantes notes sonen alhora, d’1 a 16; cadascuna amb tots els seus cantaires.'],
    por: ['Tiempo del portamento, el paso deslizado de una nota a la siguiente: 0 lo apaga.', 'Portamento time, the slide from one note to the next: 0 switches it off.', 'Temps del portament, el pas lliscat d’una nota a la següent: 0 l’apaga.'],
    pb: ['Cuánto mueve el tono la rueda de inflexión, en semitonos.', 'Pitch bend wheel range, in semitones.', 'Quant mou el to la roda d’inflexió, en semitons.'],
    mpr: ['Cuánto mueve el tono la inflexión de cada nota (MPE), en semitonos.', 'Per-note pitch bend (MPE) range, in semitones.', 'Quant mou el to la inflexió de cada nota (MPE), en semitons.'],
    vol: ['Volumen de salida. Los presets de fábrica lo traen puesto para sonar a la misma altura.', 'Output volume. The factory presets set it so they all play at the same loudness.', 'Volum de sortida. Els presets de fàbrica el porten posat per sonar a la mateixa alçada.']
  };
  const o = {};
  for (const k in G) o[k] = G[k][i];
  const L = [
    [n => `Forma del LFO ${n}: seno, triángulo, diente, cuadrada o aleatorio (muestrea y mantiene).`, n => `LFO ${n}’s shape: sine, triangle, saw, square or random (sample and hold).`, n => `Forma del LFO ${n}: sinus, triangle, dent de serra, quadrada o aleatori (mostreja i manté).`],
    [n => `Sincronía del LFO ${n}: libre en hercios o atado a una división del compás.`, n => `LFO ${n}’s sync: free in hertz or tied to a division of the bar.`, n => `Sincronia del LFO ${n}: lliure en hertzs o lligat a una divisió del compàs.`],
    [n => `Velocidad del LFO ${n} en hercios, cuando va libre.`, n => `LFO ${n}’s rate in hertz, when running free.`, n => `Velocitat del LFO ${n} en hertzs, quan va lliure.`],
    [n => `División del compás del LFO ${n} cuando va sincronizado.`, n => `LFO ${n}’s division of the bar, when synced.`, n => `Divisió del compàs del LFO ${n} quan va sincronitzat.`]];
  const M = [
    [n => `Origen de la ranura ${n}: un LFO, la velocidad, la nota, un aleatorio por nota, la envolvente, la expresión por nota (MPE) o el pedal.`, n => `Source of slot ${n}: an LFO, velocity, the note, a random value per note, the envelope, per-note expression (MPE) or the sustain pedal.`, n => `Origen de la ranura ${n}: un LFO, la velocitat, la nota, un aleatori per nota, l’envolupant, l’expressió per nota (MPE) o el pedal.`],
    [n => `Destino de la ranura ${n}: el tono, la vocal, los formantes, la garganta, la desafinación del coro, el vibrato, el volumen o la frecuencia de un LFO.`, n => `Destination of slot ${n}: pitch, the vowel, the formants, the throat, choir detune, vibrato, volume or an LFO’s rate.`, n => `Destinació de la ranura ${n}: el to, la vocal, els formants, la gola, la desafinació del cor, el vibrato, el volum o la freqüència d’un LFO.`],
    [n => `Cantidad de la ranura ${n}, bipolar: en negativo, del revés.`, n => `Amount of slot ${n}, bipolar: negative turns it upside down.`, n => `Quantitat de la ranura ${n}, bipolar: en negatiu, del revés.`],
    [n => `Multiplicador de la ranura ${n}: a qué velocidad lee su LFO, de ÷8 a ×8. Sólo cuenta con un LFO de origen.`, n => `Multiplier of slot ${n}: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.`, n => `Multiplicador de la ranura ${n}: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d’origen.`]];
  for (let n = 1; n <= 3; n++) ['s', 'sy', 'r', 'dv'].forEach((x, j) => { o['l' + n + x] = L[j][i](n); });
  for (let n = 1; n <= MTX_RANURAS; n++) ['s', 'd', 'a', 'x'].forEach((x, j) => { o['m' + n + x] = M[j][i](n); });
  return o;
}

})(); // ── fin de los nombres propios
