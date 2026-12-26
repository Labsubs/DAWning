/* ============================================================================
   FOURMS · el lado de la interfaz
   El motor está en el worklet (banner FOURMS) y las escalas, antes de
   `WORKLET_SRC`. Aquí: los nombres de las escalas, la matriz, el visor del
   ensamble —con el desplegable de escala— y las curvas del original, que el
   visor necesita igual que el motor.
   ========================================================================== */
(() => { // ── nombres propios (21-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { fmsModParams, fmsEnsamble, fmsVisor, fmsDibujar, mxModParams, mxDivisoresParams, mxAzarMixtura, mxAzarFormantes, mxGolpeParams });
Object.defineProperties(globalThis, { FMS_ESC_N: { get: () => FMS_ESC_N, enumerable: true, configurable: true }, FMS_SRC: { get: () => FMS_SRC, enumerable: true, configurable: true }, FMS_DST: { get: () => FMS_DST, enumerable: true, configurable: true }, FMS_DST_GRUPOS: { get: () => FMS_DST_GRUPOS, enumerable: true, configurable: true }, MX_SRC: { get: () => MX_SRC, enumerable: true, configurable: true }, MX_DST_GRUPOS: { get: () => MX_DST_GRUPOS, enumerable: true, configurable: true }, MX_ROMANO: { get: () => MX_ROMANO, enumerable: true, configurable: true } });
const FMS_ESC_N = ['Octavas', 'Quinta y octava', 'Tríada mayor', 'Tríada menor', 'Menor con cuarta',
  'Pentatónica sin quinta', 'Frigia incompleta', 'Círculo de quintas', 'Menor sin octava', 'Cromática',
  'Armónicos 2-3', 'Armónicos 4-7', 'Armónicos 8-15', 'Armónicos impares', 'Pitagórica Do-Fa-Sol',
  'Pitagórica pentatónica', 'Justa de cuatro', 'Justa de seis', '5-TET', '7-TET',
  'Espiral de quintas justas', 'Tonos enteros', 'Octatónica (Messiaen 2)', 'Messiaen 3', 'Messiaen 4',
  'Bohlen-Pierce', 'Bohlen-Pierce mayor', 'Bohlen-Pierce menor', 'Alfa de Carlos', 'Beta de Carlos'];
const FMS_BANCOS = ['DOCE SEMITONOS', 'OCTAVA', 'LIBRES'];
const FMS_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Env. filtro', 'Velocidad', 'Nota', 'Aleatorio', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const FMS_DST = ['—', 'Tono', 'Raíz', 'Dispersión', 'Desafinación', 'Balance', 'Twist', 'Warp', 'Cruzada',
  'Corte', 'Resonancia', 'Volumen', 'Panorama', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3',
  /* Los cuatro tramos de las dos envolventes, con el nombre de su mando: lo
     que se lee con el desplegable cerrado tiene que decir de cuál es. */
  'Ataque', 'Caída', 'Sostenido', 'Liberación', 'Ataque filtro', 'Caída filtro', 'Sostenido filtro', 'Liberación filtro'];
const FMS_DST_GRUPOS = [
  ['', [0]],
  ['Ensamble', [2, 3, 4, 5]],
  ['Forma', [6, 7, 8]],
  ['Tono', [1]],
  ['Filtro', [9, 10]],
  ['Env. filtro', [20, 21, 22, 23]],
  ['Envolvente', [16, 17, 18, 19]],
  ['LFOs', [13, 14, 15]],
  ['Salida', [11, 12]]
];
function fmsModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1 },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: FMS_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: FMS_SRC },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: FMS_DST.length - 1, d: 0, step: 1, sw: FMS_DST },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0 },
    mtxMultParam(k, [0, 1, 2]));
  return l;
}
/* El ensamble de una nota, sin modulación: la altura de las dos notas de cada
   par, su fundido, su nivel y a qué lado va. Es la cuenta del worklet
   —`ensamble()`— sin el sonido, para el visor. */
function fmsEnsamble(p, nota) {
  const sc = FMS_ESCALAS[Math.max(0, Math.min(FMS_ESCALAS.length - 1, Math.round(+p.esc) || 0))];
  const n = Math.max(1, Math.min(16, Math.round(+p.nosc) || 1));
  const cn = Math.max(0, Math.min(1, +p.cont / 100)), cfFac = (1 - cn * cn) * 0.5;
  const est = Math.round(+p.est) || 0;
  const pot = x => x < 0 ? 0 : x > 1 ? 1 : x;
  let root = Math.max(0, +p.raiz), spread = pot(+p.disp / 100) * (10 / 16) * 12;
  let d = pot(+p.desaf / 100); let detune = d * d * d * d * 10 / 16, dAcc = 0;
  const b = pot((+p.bal / 100 + 1) / 2) * 2 - 1, balance = Math.pow(2, b * b * b * 4);
  const pitch = nota + (+p.oct || 0) * 12 + (+p.fino || 0) / 100;
  const r = [], pp = [0, 0, 0];
  let amp = 1, quedan = n, mx = 0;
  for (let i = 0; i < 16; i++) {
    fmsEscala(sc, root, pp);
    let x = cfFac < 0.5 ? (pp[2] - cfFac) / (1 - 2 * cfFac) : (pp[2] < 0.5 ? 0 : 1);
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    const a = quedan > 1 ? amp : quedan > 0 ? amp * quedan : 0;
    if (a > 0) {
      r.push({ p1: pp[0] + pitch + dAcc, p2: pp[1] + pitch + dAcc, cf: x, a,
        izq: est === 3 ? 2 : est === 0 ? !(i & 1) : est === 1 ? i < n / 2 : i === 0 });
      mx = Math.max(mx, a);
    }
    root += spread; detune *= -1.2; dAcc += detune; amp *= balance; quedan--;
  }
  r.forEach(o => o.a /= mx || 1);
  return r;
}
/* El visor: el desplegable de escala encima y, debajo, los osciladores de un
   Do4 como rayas en el eje de alturas —de Do1 a Do9—, hacia arriba los del
   lado izquierdo y hacia abajo los del derecho, altas según su nivel. Las dos
   notas de un par se dibujan las dos, cada una con su parte del fundido. */
function fmsVisor(dev, apply) {
  const caja = el('div', 'fmscaja');
  caja.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-right:6px';
  const d = INSTS.fourms.p.find(x => x.k === 'esc');
  const lista = FMS_ESC_N.map((nom, i) => [i, nom, FMS_BANCOS[Math.floor(i / 10)]]);
  const sel = selParam(d, dev, apply, lista, { cls: 'num fmsesc', estilo: 'width:236px;margin-bottom:0', titulo: T('Escala') });
  const cv = el('canvas', 'lefovis fmsvis');
  const W = 236, ALTO = 118;
  cv.width = W * 2; cv.height = ALTO * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + ALTO + 'px;display:block;border:1px solid var(--bisel);border-radius:2px';
  cv._dev = dev;
  caja.append(sel, cv);
  return caja;
}
function fmsDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, mid = H / 2;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const col = pantFam(dev.type) || colorFam(dev.type) || '#E86A33';
  const x = pn => (pn - 24) / 96 * W;
  // las octavas
  g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 1;
  g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888'; g.font = '15px ' + TEMA.mono;
  for (let o = 1; o <= 8; o++) {
    const xx = x(12 + o * 12);
    g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H); g.stroke();
    if (o % 2) g.fillText('C' + o, xx + 3, H - 5);
  }
  g.strokeStyle = TEMA.n4 || '#444'; g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke();
  const alto = mid - 6;
  g.strokeStyle = col; g.lineWidth = 3;
  for (const o of fmsEnsamble(dev.params, 60)) {
    for (const [pn, w] of [[o.p1, 1 - o.cf], [o.p2, o.cf]]) {
      if (w <= 0.01) continue;
      const xx = x(pn); if (xx < 0 || xx > W) continue;
      g.globalAlpha = 0.25 + 0.75 * w;
      const h = alto * o.a;
      /* En MONO (`izq` 2) cada oscilador está en los dos lados: la raya cruza. */
      g.beginPath(); g.moveTo(xx, o.izq === 2 ? mid + h : mid); g.lineTo(xx, o.izq ? mid - h : mid + h); g.stroke();
    }
  }
  g.globalAlpha = 1;
}
const MX_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Presión', 'Velocidad', 'Nota', 'Schlagwerk I', 'Schlagwerk II', 'Pedal (CC 64)'];
const MX_DST = ['—', 'Tono', 'Principal', 'Sub. A', 'Sub. B', 'Sub. C', 'Sub. D', 'Ruido',
  'Formante 1', 'Formante 2', 'Formante 3', 'Formante 4', 'Formantes', 'Directo',
  'Vibrato', 'Volumen', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3', 'Mixtura'];
/* En el orden de las secciones del panel, como en HarmOSC y Texcel: quien
   busca un destino lo busca donde está su mando. */
const MX_DST_GRUPOS = [
  ['', [0]],
  ['Manual', [1, 14]],
  ['Mixturas', [19, 2, 3, 4, 5, 6, 7]],
  ['Formantes', [12, 8, 9, 10, 11, 13]],
  ['LFOs', [16, 17, 18]],
  ['Salida', [15]]
];
/* Los tres LFOs y las ocho ranuras, en bucle y con los nombres de HarmOSC:
   un LFO tiene que leerse igual en todos los instrumentos. */
function mxModParams() {
  const l = [], F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: F[i - 1][0], step: 1, sw: HO_FORMAS },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: F[i - 1][1], u: ' Hz', log: 1 },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: F[i - 1][2], step: 1, sw: HO_DIVN });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: MX_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: MX_SRC },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: MX_DST.length - 1, d: 0, step: 1, sw: MX_DST },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0 },
    mtxMultParam(k, [0, 1, 2]));
  return l;
}
const MX_ROMANO = ['I', 'II', 'III'];
function mxDivisoresParams() {
  const l = [];
  for (let m = 1; m <= 3; m++) for (let i = 1; i <= 4; i++) l.push({
    k: 'd' + m + i, n: 'Divisor ' + MX_ROMANO[m - 1] + ' · ' + 'ABCD'[i - 1],
    min: 1, max: 24, d: MX_DEF_MIX[m - 1][i - 1], step: 1,
    /* «f/3» y no «÷3»: a siete píxeles el signo de dividir se lee como un más. */
    format: v => 'f/' + Math.round(v)
  });
  return l;
}
/* Los dados del Mixtronium. Cada uno sortea lo que hay a la vista en su
   sección, y lo manda al motor al momento.
   MIXTURAS: los cuatro divisores de la mixtura PUESTA —las otras dos no se
   tocan— y los niveles de los cuatro subarmónicos. Los divisores salen
   distintos, de f/2 a f/16 y en orden, A el más cerca del principal: por
   debajo de f/16 ya no se oye una nota sino un zumbido, y f/1 es el principal
   otra vez. El principal y el ruido se quedan como estaban: son la nota y el
   aire, no la mezcla.
   FORMANTES: las cuatro frecuencias —repartidas en escala logarítmica y en
   orden, como los de una vocal—, sus resonancias y sus niveles, éstos hasta el
   100 %: por encima satura, y eso se elige, no se sortea. */
function mxMandar(dev, k, v) {
  dev.params[k] = v;
  const h = typeof ansManejador === 'function' ? ansManejador(dev) : null;
  if (h) h.set(k, v);
}
function mxAzarMixtura(dev) {
  const m = Math.max(0, Math.min(2, Math.round(+dev.params.mix || 0))) + 1;
  const bolsa = [];
  for (let d = 2; d <= 16; d++) bolsa.push(d);
  const div = [];
  for (let i = 0; i < 4; i++) div.push(bolsa.splice(Math.floor(Math.random() * bolsa.length), 1)[0]);
  div.sort((a, b) => a - b);
  for (let i = 1; i <= 4; i++) {
    mxMandar(dev, 'd' + m + i, div[i - 1]);
    mxMandar(dev, 'n' + i, Math.round(Math.random() * 100));
  }
  if (typeof renderChain === 'function') renderChain();
}
function mxAzarFormantes(dev) {
  const f = [];
  for (let j = 0; j < 4; j++) f.push(Math.round(80 * Math.pow(100, Math.random())));
  f.sort((a, b) => a - b);
  for (let j = 1; j <= 4; j++) {
    mxMandar(dev, 'ff' + j, f[j - 1]);
    mxMandar(dev, 'fq' + j, Math.round(Math.random() * 100));
    mxMandar(dev, 'fn' + j, Math.round(Math.random() * 100));
  }
  if (typeof renderChain === 'function') renderChain();
}
function mxGolpeParams(i) {
  const r = MX_ROMANO[i - 1], q = 's' + i;
  return [
    { k: q + 'm', n: 'Schlagwerk ' + r, min: 0, max: 2, d: 0, step: 1, sw: ['APAGADO', 'DISPARO', 'LIBRE'],
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: q + 'd', n: 'Destino ' + r, min: 0, max: 3, d: i === 1 ? 0 : 3, step: 1,
      sw: ['VOLUMEN', 'PRINCIPAL', 'SUBARMÓNICOS', 'FORMANTES'] },
    { k: q + 'a', n: 'Ataque ' + r, min: 0.001, max: 2, d: i === 1 ? 0.004 : 0.01, u: ' s', log: 1 },
    { k: q + 'r', n: 'Caída ' + r, min: 0.01, max: 4, d: i === 1 ? 0.35 : 0.25, u: ' s', log: 1 },
    { k: q + 'f', n: 'Frec. ' + r, min: 0.1, max: 20, d: i === 1 ? 4 : 2, u: ' Hz', log: 1 },
    { k: q + 'c', n: 'Cantidad ' + r, min: 0, max: 100, d: i === 1 ? 100 : 60, u: ' %' }
  ];
}
})(); // ── fin de los nombres propios
