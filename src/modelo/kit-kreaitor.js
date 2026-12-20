/* ========================== KIT KREAITOR ==========================
   (Se llamó AIOneShot hasta el 10-oct-2026: la clave sigue siendo
   `aioneshot` y los identificadores, aio*.)
   El sexto GENERADOR, pedido por Lord Labsubs el 10-oct-2026: un golpe —o un
   kit entero— por texto, con Stable Audio 3, al pad elegido del instrumento de
   la pista Y al navegador, como audio suelto. Va en una pista con Drammar,
   Chompler o Trashpler.

   ANTES, UNA MEDIDA (`claude/aioneshot-2026-10-10.md`): 57 golpes con Medium en
   Loop Kreaitor para Mac. Medium sirve para golpes sueltos —un golpe, con el timbre
   que toca— y SIGUE LA NOTA que se le pide («bass stab, C note» sale en Do;
   «chord stab, C minor», Do, Mi♭, Sol y Si♭), pero a veces sale casi mudo, o
   con un segundo golpe, o empieza tarde. De ahí el PULIDO (`aioPulir`), que es
   fijo: repetir con otra semilla si sale mudo, recortar desde el ataque, cortar
   antes de un segundo golpe fuerte separado por un hueco, un fundido al final
   y el pico a −1 dBFS.

   LO QUE ELIGIÓ ÉL:
   · el MOTOR como Loop Kreaitor: AUTOMÁTICO prefiere Medium fuera del navegador —el
     motor nativo o Loop Kreaitor para Mac— y, sin él, Small en el navegador; SMALL y
     MEDIUM lo fijan. Comparte con Loop Kreaitor el Worker, el cliente del Mac y el
     cerrojo: UNA generación a la vez en toda la sesión (`LAI.enMarcha`);
   · VARIAS TOMAS para elegir: GENERAR saca cuatro, se escuchan en el panel y
     PONER deja la elegida en el pad y en el navegador;
   · un KIT es TODOS LOS PADS CON UN ESTILO: la descripción es el estilo común
     y cada pad pone su nombre —los dieciséis del banco a la vista en Drammar,
     las quince ranuras de Chompler en CUBBI—; una toma por pad, y se ponen
     todos de una vez, en un paso de deshacer;
   · la NOTA, la del proyecto: con TONO en DEL PROYECTO, la petición lleva la
     tónica y el modo («D minor»); con TAL CUAL, nada. En un kit sólo la llevan
     los que tienen altura: toms, timbales, congas y bongos.
   =================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { aioDestino, aioPonerEn, aioPeticion, aioPromptKit, aioMotorTexto, aioPulir, aioUnGolpe, aioGenerar, aioOir, aioPoner, aioKit, aioPanelPeticion, aioDibujarToma, aioPanelTomas, aioPanelKit });
Object.defineProperties(globalThis, { AIO_TOMAS: { get: () => AIO_TOMAS, enumerable: true, configurable: true }, AIO_INTENTOS: { get: () => AIO_INTENTOS, enumerable: true, configurable: true }, AIO_INSTS: { get: () => AIO_INSTS, enumerable: true, configurable: true }, AIO: { get: () => AIO, enumerable: true, configurable: true }, aioCancelado: { get: () => aioCancelado, enumerable: true, configurable: true }, UTIL_RMB_Q: { get: () => UTIL_RMB_Q, enumerable: true, configurable: true } });
const AIO_TOMAS = 4, AIO_INTENTOS = 3, AIO_MUDO = -30;
const AIO_INSTS = ['drammar', 'chompler', 'sampler'];
const AIO = { n: 0, res: new Map(), kit: new Map(), trabajo: new Map(), prefijo: new Map() };
const AIO_DEF = k => DEVICES.aioneshot.p.find(x => x.k === k);
const aioCifra = x => (+x).toFixed(1).replace('.', IDIOMA === 'en' ? '.' : ',');
/* Lo que el modelo entiende de cada pad de Drammar: el nombre General MIDI en
   inglés. Va a la petición, no a la pantalla. */
const AIO_GM_EN = {
  35: 'acoustic kick drum', 36: 'kick drum', 37: 'side stick rim click', 38: 'acoustic snare drum', 39: 'hand clap',
  40: 'electric snare drum', 41: 'low floor tom', 42: 'closed hi-hat', 43: 'high floor tom', 44: 'pedal hi-hat',
  45: 'low tom', 46: 'open hi-hat', 47: 'low-mid tom', 48: 'high-mid tom', 49: 'crash cymbal', 50: 'high tom',
  51: 'ride cymbal', 52: 'china cymbal', 53: 'ride bell', 54: 'tambourine', 55: 'splash cymbal', 56: 'cowbell',
  57: 'crash cymbal', 58: 'vibraslap', 59: 'ride cymbal', 60: 'high bongo', 61: 'low bongo', 62: 'muted high conga',
  63: 'open high conga', 64: 'low conga', 65: 'high timbale', 66: 'low timbale', 67: 'high agogo bell', 68: 'low agogo bell',
  69: 'cabasa', 70: 'maracas', 71: 'short whistle', 72: 'long whistle', 73: 'short guiro', 74: 'long guiro',
  75: 'claves', 76: 'high wood block', 77: 'low wood block', 78: 'muted cuica', 79: 'open cuica',
  80: 'muted triangle', 81: 'open triangle'
};
/* Cuánto se pide de cada clase de golpe en un kit (la que da `GM_DRUMS`): lo
   medido —un bombo cabe en uno, un crash pide tres— y la que no esté, uno. */
const AIO_SEG = { kick: 1, snare: 1, snare2: 1, clap: 1, rim: 1, tom: 1.5, hhc: 1, hho: 2, crash: 3, ride: 3, bell: 2,
  tamb: 1, cowbell: 1, conga: 1, shaker: 1, whistle: 1.5, guiro: 1.5, block: 1, triangle: 2 };
/* Los que tienen altura: en un kit, sólo éstos llevan la nota del proyecto. */
const AIO_ALTO = new Set(['tom', 'conga']);
/* El kit de CUBBI: quince ranuras sin nombre de fábrica, así que se les da uno. */
const AIO_CUBBI = [
  ['kick drum', 'Bombo', 1, 0], ['snare drum', 'Caja', 1, 0], ['closed hi-hat', 'Charles cerrado', 1, 0],
  ['open hi-hat', 'Charles abierto', 2, 0], ['hand clap', 'Palmas', 1, 0], ['side stick rim click', 'Baqueta en aro', 1, 0],
  ['low tom', 'Tom grave', 1.5, 1], ['mid tom', 'Tom medio', 1.5, 1], ['high tom', 'Tom agudo', 1.5, 1],
  ['crash cymbal', 'Crash', 3, 0], ['ride cymbal', 'Ride', 3, 0], ['shaker', 'Maracas', 1, 0],
  ['conga', 'Conga', 1, 1], ['cowbell', 'Cencerro', 1, 0], ['tambourine', 'Pandereta', 1, 0]
];
/* Puntos de partida: el rótulo se traduce, la frase no, que va al modelo. Los
   dos últimos son estilos para un kit. */
const AIO_EJEMPLOS = [
  ['Bombo techno', 'Punchy techno kick drum'],
  ['Bombo 808', '808 kick drum with long boom'],
  ['Caja seca', 'Crisp dry snare drum hit'],
  ['Palmas', 'Hand clap'],
  ['Charles cerrado', 'Closed hi-hat'],
  ['Crash', 'Crash cymbal hit'],
  ['Stab de bajo', 'Deep synth bass stab'],
  ['Stab de acorde', 'Synth chord stab'],
  ['Kit lo-fi', 'Dusty lo-fi vinyl drums'],
  ['Kit 909', 'Classic 909 drum machine']
];
const AIO_SIN_PISTA = 'Kit Kreaitor pone golpes en Drammar, Chompler o Trashpler: ponlo en una pista con uno de ellos';

/* ---- adónde va ----
   El instrumento de la pista del Kit Kreaitor y, en él, el sitio: el pad elegido
   en Drammar (el del panel, `V.drPad`), la ranura a la vista de Chompler en
   CUBBI, la muestra de Chompler en JAMMI o la de Trashpler. Con un kit, los
   pads del banco a la vista de Drammar o las quince ranuras de CUBBI. */
function aioDestino(dev) {
  const t = rndCanal(dev);
  if (!t || !(P.tracks || []).includes(t) || !t.inst || !AIO_INSTS.includes(t.inst.type)) return { t: null };
  const inst = t.inst, tipo = inst.type;
  if (tipo === 'drammar') {
    const nota = clamp(Math.round(V.drPad || 36), 35, 81);
    const pd = inst.params.pads && inst.params.pads[nota];
    const gm = GM_DRUMS.find(x => x[0] === nota);
    const nom = pd && pd.src && pd.src.k === 'buf' && pd.nom ? pd.nom : T(gm ? gm[1] : 'Pad ' + nota);
    const banco = clamp(V.drBank || 0, 0, DR_BANKS.length - 1), base = DR_BANKS[banco][0];
    const kit = [];
    for (let n = base; n < base + 16 && n <= 81; n++) {
      const g = GM_DRUMS.find(x => x[0] === n);
      kit.push({ nota: n, nombre: g ? g[1] : 'Pad ' + n, en: AIO_GM_EN[n] || 'percussion hit', seg: (g && AIO_SEG[g[2]]) || 1, alto: !!(g && AIO_ALTO.has(g[2])) });
    }
    return { t, inst, tipo, nota, txt: 'Drammar · ' + nom, kit,
      kitTxt: T('Drammar · banco {b}: {n} pads').replace('{b}', DR_BANKS[banco][1].charAt(0)).replace('{n}', kit.length) };
  }
  if (tipo === 'chompler') {
    if (Math.round(+inst.params.modo || 0) === 1) {
      const ranura = clamp(Math.round(+inst.params.sel || 8), 1, CHMP_NRAN);
      const kit = AIO_CUBBI.map((x, i) => ({ ranura: i + 1, nombre: x[1], en: x[0], seg: x[2], alto: !!x[3] }));
      return { t, inst, tipo, ranura, txt: 'Chompler · ' + T('Ranura') + ' ' + ranura, kit,
        kitTxt: T('Chompler · CUBBI: {n} ranuras').replace('{n}', kit.length) };
    }
    return { t, inst, tipo, txt: 'Chompler · JAMMI', kit: null };
  }
  return { t, inst, tipo, txt: 'Trashpler', kit: null };
}
/* Pone la muestra `id` en el sitio `s` —el del destino o el de un pad del
   kit— del instrumento de `d`. Quien llama apila el deshacer y reconstruye. */
function aioPonerEn(d, s, id, nombre) {
  const inst = d.inst;
  if (d.tipo === 'drammar') {
    const pads = inst.params.pads || (inst.params.pads = {});
    const pd = pads[s.nota] || (pads[s.nota] = drammarPad(s.nota));
    /* como `ponerMuestra` del panel: la afinación del kit no va con una
       muestra propia, y con capas la muestra va a la última */
    pd.src = { k: 'buf', id }; pd.nom = nombre; pd.pitch = 0;
    if (pd.capas && pd.capas.length) pd.capas[pd.capas.length - 1].src = { k: 'buf', id };
  } else if (d.tipo === 'chompler' && s.ranura) {
    const pads = inst.params.pads = Object.assign({}, inst.params.pads || {});
    pads[CHMP_NOTA[s.ranura]] = { nom: nombre, src: { k: 'buf', id } };
  } else inst.sampleBufId = id;
}
function aioNombre(desc, pad) {
  let d = String(desc || '').split(/[,.]/)[0].trim();
  if (d.length > 28) d = d.slice(0, 27) + '…';
  return 'Kit Kreaitor · ' + [pad, d].filter(Boolean).join(' · ');
}

/* ---- la petición ----
   La descripción, «one shot» si no lo dice ya y, con TONO en DEL PROYECTO y
   una escala puesta, la tónica y el modo: medido, Medium los sigue en un golpe
   con altura y a un bombo o un charles no les cambia nada. */
function aioPeticion(dev) {
  const desc = String(dev.params.desc || '').trim().replace(/[\s,.]+$/, '');
  const raiz = (((P.key && P.key.root) | 0) % 12 + 12) % 12, esc = (P.key && P.key.scale) || 'Cromática';
  const en = LAI_ESCALA_EN[esc] || null;
  const clave = !Math.round(+dev.params.tono || 0) && en ? NOTE_NAMES[raiz] + ' ' + en : '';
  const seg = clamp(+dev.params.seg || 1.5, 0.5, 6);
  const os = /one[ -]?shot/i.test(desc) ? '' : 'one shot';
  return { desc, clave, seg, prompt: desc ? [desc, os, clave].filter(Boolean).join(', ') : '' };
}
function aioPromptKit(p, k) {
  return [p.desc.replace(/,?\s*one[ -]?shot/ig, ''), k.en, 'one shot', k.alto ? p.clave : ''].filter(Boolean).join(', ');
}

/* ---- el motor ----
   AUTOMÁTICO: Medium fuera del navegador —el motor nativo, o Loop Kreaitor para Mac
   si ya ha estado en este ordenador— y si no, Small con el motor que tenga
   elegido Loop Kreaitor (WebGPU o la CPU). SMALL y MEDIUM, como en Loop Kreaitor. */
async function aioMotor(dev) {
  const m = clamp(Math.round(+dev.params.mod || 0), 0, 2);
  if (m === 2) return { motor: await laiMotor('auto', 'medium'), modelo: 'medium' };
  /* el modelo de mentira de las pruebas de Loop Kreaitor, para el camino del navegador */
  if (LAI.AJ.simulado && m !== 2 && !laiNativo()) return { motor: 'simulado', modelo: 'small' };
  if (m === 1) return { motor: await laiMotor(laiMotorGuardado(), 'small'), modelo: 'small' };
  if (laiNativo()) return { motor: 'nativo', modelo: 'medium' };
  if (laiMacConocido() && await laiMacConectar(1200)) return { motor: 'mac', modelo: 'medium' };
  let mm = laiMotorGuardado(); if (mm === 'mac' || mm === 'nativo') mm = 'auto';
  return { motor: await laiMotor(mm, 'small'), modelo: 'small' };
}
function aioMotorTexto(dev) {
  const m = clamp(Math.round(+dev.params.mod || 0), 0, 2);
  if (m === 2 || (m === 0 && (laiNativo() || laiMacVivo()))) return laiNativo() ? T('Medium, motor nativo') : laiTL('Medium en el Mac');
  return laiMacVivo() && m === 1 && laiMotorGuardado() !== 'webgpu' && laiMotorGuardado() !== 'wasm' ? laiTL('Small en el Mac') : T('Small en el navegador');
}
const aioCancelado = () => { if (LAI.cancelar) throw Object.assign(new Error(LAI_CANCELADO), { cancelado: true }); };
/* Un golpe en crudo, del motor que toque. */
async function aioCrudo(dev, mi, prompt, segundos, sem) {
  const nomMod = LAI_MODELO_NOMBRE[mi.modelo];
  if (mi.motor === 'mac' || mi.motor === 'nativo') {
    const gen = mi.motor === 'mac' ? laiMacGenerar : q => window.dawningNativo.generarLoop(q);
    const txGen = mi.motor === 'mac' ? laiTL('Generando {m} en el Mac…').replace('{m}', nomMod) : T('Generando con el motor nativo…');
    laiEstado(dev.id, txGen, null);
    const x = await gen({
      prompt, segundos, semilla: sem, pasos: LAI.PASOS, modelo: mi.modelo,
      progreso: (f, m) => laiEstado(dev.id, m ? laiTL('Generando {m} en el Mac… paso {i} de {n}').replace('{m}', nomMod).replace('{i}', m.i).replace('{n}', m.n) : txGen, f),
      fase: m => laiEstado(dev.id, m.f === 'bajando'
        ? laiTL('Bajando {m} al Mac… {n} de {t}').replace('{m}', nomMod).replace('{n}', laiGB(m.n || 0)).replace('{t}', laiGB(m.total || 0))
        : laiTL('Cargando {m} en el Mac…').replace('{m}', nomMod), m.f === 'bajando' && m.total ? m.n / m.total : null),
      cancelado: () => LAI.cancelar
    });
    aioCancelado();
    const ch = (x && x.canales) || [];
    if (!ch[0] || !ch[0].length) throw new Error(T('El motor nativo no ha devuelto audio'));
    return { L: Float32Array.from(ch[0]), R: Float32Array.from(ch[1] || ch[0]), sr: x.sr || 44100 };
  }
  if (LAI.motor !== mi.motor) { laiEstado(dev.id, T('Cargando el modelo…'), null); await laiPedir({ t: 'cargar', motor: mi.motor }); LAI.motor = mi.motor; }
  const id = 'o' + (++AIO.n);
  const r = await laiPedir({ t: 'generar', id, prompt, segundos, pasos: LAI.PASOS, semilla: sem, meta: { bpm: 120, raiz: 0, grados: SCALES['Cromática'] } });
  laiModeloGuardado();
  return { L: r.L, R: r.R, sr: r.sr || 44100 };
}

/* ---- EL PULIDO ----
   Lo que la medida vio que hace falta, siempre igual:
   · MUDO: el pico por debajo de −30 dBFS es que no ha salido nada (un bombo
     de cada cuatro, a 1,5 s): `mudo`, y quien llama repite con otra semilla;
   · el ATAQUE del golpe MÁS FUERTE: desde la primera ventana de 1 ms a
     menos de 30 dB del pico detrás del último hueco —24 dB por debajo— que
     lo precede, con 2 ms delante que entran en fundido. Un rimshot salió con
     un roce flojo y el golpe medio segundo después: se queda el golpe;
   · un SEGUNDO GOLPE —unas palmas que repiten, un rimshot que son tres—:
     una subida de 12 dB, a menos de 12 dB del máximo, tras un hueco que bajó
     24 dB, y a 40 ms o más del ataque; se corta 10 ms antes;
   · el FINAL: la última ventana de 5 ms a menos de 50 dB del máximo, más
     20 ms, con un fundido de 10 a 30 ms (con 60 dB, el rumor de fondo del
     modelo alargaba un bombo de 0,2 s a 1,2 s);
   · el NIVEL: el pico a −1 dBFS. */
function aioPulir(L, R, sr) {
  const n = L.length, W1 = Math.max(1, Math.round(sr / 1000)), W5 = 5 * W1;
  const db = v => 20 * Math.log10(v + 1e-12);
  const n1 = Math.ceil(n / W1), e1 = new Float32Array(n1);
  let pico = 0;
  for (let i = 0; i < n; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > pico) pico = v; const k = (i / W1) | 0; if (v > e1[k]) e1[k] = v; }
  const pdb = db(pico);
  if (!(pdb > AIO_MUDO)) return { mudo: true, pico: pdb };
  const n5 = Math.ceil(n / W5), e5 = new Float32Array(n5);
  let pr = -Infinity, kMax = 0;
  for (let k = 0; k < n5; k++) {
    let a = 0, c = 0;
    for (let i = k * W5, f = Math.min(n, (k + 1) * W5); i < f; i++) { const m = (L[i] + R[i]) / 2; a += m * m; c++; }
    e5[k] = db(Math.sqrt(a / Math.max(1, c))); if (e5[k] > pr) { pr = e5[k]; kMax = k; }
  }
  let kHueco = -1;
  for (let k = kMax - 1; k >= 0; k--) if (e5[k] < pr - 24) { kHueco = k; break; }
  const umbral = pico * Math.pow(10, -30 / 20);
  let k0 = kHueco < 0 ? 0 : Math.floor((kHueco + 1) * W5 / W1);
  while (k0 < n1 && e1[k0] < umbral) k0++;
  const i0 = Math.max(0, k0 * W1 - 2 * W1);
  /* el hueco se mira desde la primera ventana entera tras el ataque: lo de
     antes es el silencio que precede al golpe, no un hueco */
  const kOn = Math.floor(k0 * W1 / W5) + 1;
  let corte = n;
  for (let k = Math.max(kOn + 8, kMax + 1); k < n5; k++) {
    let mn = Infinity; for (let j = Math.max(kOn, k - 8); j < k; j++) if (e5[j] < mn) mn = e5[j];
    if (e5[k] > pr - 12 && e5[k] - mn > 12 && mn < pr - 24) { corte = Math.max(i0 + W5, (k - 2) * W5); break; }
  }
  let kF = Math.floor(i0 / W5);
  for (let k = kF; k < n5 && k * W5 < corte; k++) if (e5[k] > pr - 50) kF = k;
  const i1 = Math.min(corte, n, (kF + 5) * W5);
  const largo = Math.max(Math.min(n - i0, 10 * W5), i1 - i0);
  const oL = L.slice(i0, i0 + largo), oR = R.slice(i0, i0 + largo);
  const fi = i0 > 0 ? Math.min(2 * W1, largo) : 0;
  for (let i = 0; i < fi; i++) { const g = i / fi; oL[i] *= g; oR[i] *= g; }
  const fo = Math.max(1, corte < n ? Math.round(0.01 * sr) : Math.min(Math.round(0.03 * sr), Math.round(largo / 4)));
  for (let i = 0; i < fo; i++) { const g = 0.5 - 0.5 * Math.cos(Math.PI * i / fo); oL[largo - 1 - i] *= g; oR[largo - 1 - i] *= g; }
  let m = 0; for (let i = 0; i < largo; i++) { const v = Math.max(Math.abs(oL[i]), Math.abs(oR[i])); if (v > m) m = v; }
  const g = m > 0 ? Math.pow(10, -1 / 20) / m : 1;
  for (let i = 0; i < largo; i++) { oL[i] *= g; oR[i] *= g; }
  return { L: oL, R: oR, sr, info: { pico: pdb, ataque: i0 / sr, corte: corte < n ? corte / sr : null, largo: largo / sr, gan: db(g) } };
}
/* Un golpe pulido: hasta AIO_INTENTOS semillas si sale mudo. */
async function aioUnGolpe(dev, mi, prompt, seg, prefijo) {
  for (let k = 0; k < AIO_INTENTOS; k++) {
    aioCancelado();
    AIO.prefijo.set(dev.id, prefijo + (k ? ' · ' + T('otra semilla') : ''));
    const sem = crypto.getRandomValues(new Uint32Array(1))[0];
    const x = await aioCrudo(dev, mi, prompt, seg, sem);
    aioCancelado();
    const p = aioPulir(x.L, x.R, x.sr);
    if (p.mudo) continue;
    const buf = ctx.createBuffer(2, p.L.length, p.sr);
    buf.copyToChannel(p.L, 0); buf.copyToChannel(p.R, 1);
    return { buf, sem, info: p.info, prompt, intentos: k + 1 };
  }
  return { mudo: true, prompt };
}
function aioFallo(dev, e, que) {
  if (e.cancelado || e.message === LAI_CANCELADO) laiEstado(dev.id, T('Cancelado'), null);
  else { laiEstado(dev.id, e.message || String(e), null, true); toast(que + ': ' + (e.message || e), 7000); }
}

/* ---- LAS TOMAS ----
   GENERAR saca AIO_TOMAS, una detrás de otra, y cada una se ve en cuanto sale.
   Pulsar una la escucha —por la escucha previa, como el navegador— y la elige;
   PONER deja la elegida en el sitio y en el navegador, en un paso de deshacer.
   Otra GENERAR sustituye las cuatro. */
async function aioGenerar(dev) {
  const d = aioDestino(dev);
  if (!d.t) { toast(T(AIO_SIN_PISTA)); return null; }
  if (LAI.enMarcha) { toast(T('Hay otra generación en marcha: espera a que acabe')); return null; }
  const p = aioPeticion(dev);
  if (!p.prompt) { toast(T('Escribe primero qué golpe quieres')); return null; }
  const id = 'o' + (++AIO.n), t0 = performance.now();
  LAI.enMarcha = { devId: dev.id, id }; LAI.cancelar = false;
  AIO.trabajo.set(dev.id, 'tomas');
  const ant = AIO.res.get(dev.id);
  const r = { tomas: new Array(AIO_TOMAS).fill(null), el: -1, p, v: (ant ? ant.v : 0) + 1, motor: null, modelo: null, mudas: 0 };
  AIO.res.set(dev.id, r);
  laiEstado(dev.id, T('Preparando…'), 0);
  try {
    const mi = await aioMotor(dev);
    r.motor = mi.motor; r.modelo = mi.modelo;
    for (let i = 0; i < AIO_TOMAS; i++) {
      const x = await aioUnGolpe(dev, mi, p.prompt, p.seg, T('Toma {i} de {n}').replace('{i}', i + 1).replace('{n}', AIO_TOMAS));
      if (x.mudo) { r.mudas++; continue; }
      r.tomas[i] = x; if (r.el < 0) r.el = i; r.v++;
    }
    AIO.prefijo.delete(dev.id);
    const buenas = r.tomas.filter(Boolean).length, s = (performance.now() - t0) / 1000;
    if (!buenas) laiEstado(dev.id, T('Todas han salido mudas: prueba otra descripción'), null, true);
    else laiEstado(dev.id, T('{n} tomas en {s} s · {m}').replace('{n}', buenas).replace('{s}', aioCifra(s))
      .replace('{m}', LAI_MODELO_NOMBRE[mi.modelo] + ' · ' + laiTL(LAI_NOMBRE_MOTOR[mi.motor] || mi.motor)), null);
    return r;
  } catch (e) {
    aioFallo(dev, e, 'Kit Kreaitor');
    return null;
  } finally { AIO.prefijo.delete(dev.id); LAI.enMarcha = null; LAI.cancelar = false; r.v++; }
}
function aioOir(dev, i) {
  const r = AIO.res.get(dev.id), tm = r && r.tomas[i];
  if (!tm) return;
  r.el = i; r.v++;
  navSonar('aio:' + dev.id + ':' + i, tm.buf, null);
}
function aioPoner(dev) {
  const r = AIO.res.get(dev.id), tm = r && r.el >= 0 ? r.tomas[r.el] : null;
  if (!tm) return null;
  const d = aioDestino(dev);
  if (!d.t) { toast(T(AIO_SIN_PISTA)); return null; }
  H.push();
  /* Una toma ya puesta no se registra dos veces: va la misma muestra. */
  if (!tm.id || !BUFFERS.has(tm.id)) { tm.nombre = aioNombre(r.p.desc, null); tm.id = addBuffer(tm.buf, tm.nombre); }
  aioPonerEn(d, d, tm.id, tm.nombre);
  r.puesta = r.el; r.v++;
  E.rehacer({ inst: [d.t.id] }); renderAll();    // UN CAMBIO, SU PISTA: sólo su instrumento
  toast(tm.nombre + ' → ' + d.txt);
  return tm.id;
}

/* ---- EL KIT ----
   La descripción es el ESTILO y cada pad pone lo suyo: «Dusty lo-fi vinyl
   drums, closed hi-hat, one shot». Una toma por pad, con la duración de su
   clase (`AIO_SEG`); los que salen mudos tres veces se quedan como estaban. Al
   acabar, todos a la vez y en un paso de deshacer, si el instrumento sigue
   siendo el mismo. Cancelar a medias no pone nada. */
async function aioKit(dev) {
  const d = aioDestino(dev);
  if (!d.t) { toast(T(AIO_SIN_PISTA)); return null; }
  if (!d.kit) { toast(T('Un kit necesita Drammar, o Chompler en CUBBI')); return null; }
  if (LAI.enMarcha) { toast(T('Hay otra generación en marcha: espera a que acabe')); return null; }
  const p = aioPeticion(dev), t0 = performance.now();
  LAI.enMarcha = { devId: dev.id, id: 'k' + (++AIO.n) }; LAI.cancelar = false;
  AIO.trabajo.set(dev.id, 'kit');
  laiEstado(dev.id, T('Preparando…'), 0);
  try {
    const mi = await aioMotor(dev);
    const hechos = [], mudos = [];
    for (let i = 0; i < d.kit.length; i++) {
      const k = d.kit[i];
      const x = await aioUnGolpe(dev, mi, aioPromptKit(p, k), k.seg,
        T('Pad {i} de {n} · {p}').replace('{i}', i + 1).replace('{n}', d.kit.length).replace('{p}', T(k.nombre)));
      if (x.mudo) mudos.push(T(k.nombre)); else hechos.push({ k, x });
    }
    AIO.prefijo.delete(dev.id);
    const d2 = aioDestino(dev);
    if (!d2.t || d2.inst !== d.inst || !d2.kit) throw new Error(T('El instrumento ha cambiado: el kit no se pone'));
    if (hechos.length) {
      H.push();
      hechos.forEach(({ k, x }) => { x.nombre = aioNombre(p.desc, T(k.nombre)); x.id = addBuffer(x.buf, x.nombre); aioPonerEn(d, k, x.id, x.nombre); });
      E.rehacer({ inst: [d.t.id] }); renderAll();
    }
    const s = (performance.now() - t0) / 1000;
    AIO.kit.set(dev.id, { n: hechos.length, de: d.kit.length, mudos, s, donde: d.kitTxt });
    laiEstado(dev.id, T('Kit: {n} de {m} en {s} s').replace('{n}', hechos.length).replace('{m}', d.kit.length).replace('{s}', aioCifra(s)), null, !hechos.length);
    toast(T('Kit Kreaitor: {n} de {m} pads').replace('{n}', hechos.length).replace('{m}', d.kit.length) + (mudos.length ? ' · ' + T('mudos: ') + mudos.join(', ') : ''));
    return hechos.length;
  } catch (e) {
    aioFallo(dev, e, 'Kit Kreaitor');
    return null;
  } finally { AIO.prefijo.delete(dev.id); LAI.enMarcha = null; LAI.cancelar = false; }
}

/* ---- el panel ----
   PETICIÓN: la descripción —también el estilo de un kit—, los ejemplos, TONO
   y el MODELO, lo que se va a pedir y, al lado, la DURACIÓN.
   TOMAS: las cuatro, GENERAR con su barra, PONER y adónde va.
   KIT: qué pads llena y GENERAR KIT. */
function aioPanelPeticion(dev, apply) {
  const caja = el('div', 'laicaja');
  const tx = document.createElement('textarea');
  tx.className = 'laidesc'; tx.rows = 3; tx.spellcheck = false;
  tx.placeholder = T('Describe el golpe, en inglés: «Punchy techno kick drum»; en un kit, el estilo');
  tx.value = dev.params.desc || '';
  tx.setAttribute('aria-label', T('Descripción'));
  tx.onchange = () => { if (tx.value === (dev.params.desc || '')) return; H.push(); dev.params.desc = tx.value; apply('desc', tx.value); };
  tx.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); tx.onchange(); aioGenerar(dev); } };
  caja.appendChild(tx);
  const f1 = el('div', 'laifila');
  const ej = document.createElement('select');
  ej.className = 'laiej';
  ej.appendChild(new Option(T('Ejemplos…'), ''));
  AIO_EJEMPLOS.forEach(([n], i) => ej.appendChild(new Option(T(n), String(i))));
  ej.onchange = () => {
    const x = AIO_EJEMPLOS[+ej.value]; ej.value = '';
    if (!x) return;
    H.push(); tx.value = dev.params.desc = x[1]; apply('desc', x[1]);
  };
  { const fe = el('div', 'modrow'); fe.appendChild(ej); f1.appendChild(fe); }
  ['tono', 'mod'].forEach(k => f1.appendChild(swBoton(AIO_DEF(k), dev, apply, { ancho: 1 })));
  caja.appendChild(f1);
  const pide = el('div', 'laipide');
  caja.appendChild(pide);
  /* LOOP KREAITOR PARA MAC, aquí también (14-oct-2026, pedido por Lord
     Labsubs): Medium sólo corre en ese programa, y para instalarlo o bajar
     Small y Medium había que poner un Loop Kreaitor. El mismo botón y el mismo
     diálogo que Loop Kreaitor ▸ MOTOR, y la línea de cómo está, con el modelo
     que se pediría: Small con SMALL; Medium con MEDIUM o AUTOMÁTICO, que lo
     prefiere. */
  const fm = el('div', 'laifila aiomac');
  const ins = el('button', 'sw'); ins.type = 'button'; ins.textContent = laiTL('Loop Kreaitor para Mac…');
  ins.title = laiTL('Instalar Loop Kreaitor para Mac, ver cómo está o quitarlo');
  ins.onclick = () => laiMacDialogo(LAI_MAC.est ? 'estado' : 'instalar');
  const mac = el('div', 'laimod laimacl');
  fm.append(ins, mac);
  caja.appendChild(fm);
  let ant = '', antMac = '';
  const pinta = () => {
    if (!caja.isConnected) return;
    const p = aioPeticion(dev);
    const t = p.prompt ? T('Pide «{p}» · {s} s · {m}').replace('{p}', p.prompt).replace('{s}', aioCifra(p.seg)).replace('{m}', aioMotorTexto(dev))
      : T('Escribe qué golpe quieres: un bombo, una caja, un stab…');
    if (t !== ant) { ant = t; pide.textContent = t; pide.title = t; }
    const tm = laiMacLinea(Math.round(+dev.params.mod || 0) === 1 ? 'small' : 'medium');
    if (tm !== antMac) { antMac = tm; mac.textContent = tm; mac.title = tm; mac.classList.toggle('on', !!LAI_MAC.est); }
    /* como Loop Kreaitor: si ya ha estado en este ordenador, se le busca cada cinco segundos */
    if (laiMacConocido() && !laiMacVivo() && !LAI_MAC.conectando && Date.now() - LAI_MAC.mirado > 5000) laiMacConectar(800);
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function aioDibujarToma(cv, tm, dev) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height;
  g.clearRect(0, 0, W, H2);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2);
  if (!tm) { g.strokeStyle = TEMA.n3 || '#333'; g.beginPath(); g.moveTo(0, H2 / 2 + 0.5); g.lineTo(W, H2 / 2 + 0.5); g.stroke(); return; }
  const L = tm.buf.getChannelData(0), R = tm.buf.getChannelData(1), por = L.length / W;
  g.fillStyle = colorFam(dev.type) || TEMA.famGen;
  for (let x = 0; x < W; x++) {
    let m = 0;
    for (let i = Math.floor(x * por), f = Math.min(L.length, Math.floor((x + 1) * por)); i < f; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > m) m = v; }
    const h = Math.max(1, Math.min(1, m) * (H2 / 2 - 2));
    g.fillRect(x, H2 / 2 - h, 1, 2 * h);
  }
}
function aioPanelTomas(dev, apply) {
  const caja = el('div', 'aiocaja');
  const fila = el('div', 'aiotomas');
  const tiles = [];
  for (let i = 0; i < AIO_TOMAS; i++) {
    const b = el('button', 'aiotoma'); b.type = 'button';
    const cv = el('canvas'); cv.width = 104; cv.height = 76;
    const num = el('b'); num.textContent = String(i + 1);
    b.append(cv, num);
    b.setAttribute('aria-label', T('Toma {i}').replace('{i}', i + 1));
    b.title = T('Escucha esta toma y la elige');
    b.onclick = () => aioOir(dev, i);
    fila.appendChild(b); tiles.push({ b, cv, ver: null });
  }
  const f2 = el('div', 'laifila');
  const gen = el('button', 'laigen'); gen.type = 'button';
  [T('Generar'), T('Cancelar')].forEach(x => { const sp = el('span'); sp.textContent = x; gen.appendChild(sp); });
  gen.classList.add('anchofijo');
  gen.title = T('Saca cuatro tomas con la descripción, cada una con otra semilla');
  gen.onclick = () => {
    if (LAI.enMarcha && LAI.enMarcha.devId === dev.id) { laiCancelar(); return; }
    const tx = document.querySelector('.laidesc:focus');
    if (tx) tx.blur();
    aioGenerar(dev);
  };
  const col = el('div', 'laicol');
  const barra = el('div', 'laibarra'); const bi = el('i'); barra.appendChild(bi);
  const est = el('div', 'laiest'); est.setAttribute('role', 'status');
  col.append(barra, est);
  f2.append(gen, col);
  const f3 = el('div', 'laifila');
  const pon = el('button', 'sw'); pon.type = 'button'; pon.textContent = T('PONER');
  pon.title = T('Deja la toma elegida en el pad y en el navegador');
  pon.onclick = () => aioPoner(dev);
  const lin = el('div', 'riplin');
  f3.append(pon, lin);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) { mapRegistrar(gen, 'boton|' + ref + '|aioneshot|' + dev.id, null); mapRegistrar(pon, 'boton|' + ref + '|aioneshotPoner|' + dev.id, null); }
  caja.append(fila, f2, f3);
  let ant = '', ultMira = 0;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now();
    const r = AIO.res.get(dev.id);
    const ocupado = LAI.enMarcha, mio = ocupado && ocupado.devId === dev.id, mioT = mio && AIO.trabajo.get(dev.id) === 'tomas';
    tiles.forEach((x, i) => {
      const tm = r ? r.tomas[i] : null, v = (tm ? tm.sem : 0) + '|' + (TEMA.n0 || '');
      if (x.ver !== v) { x.ver = v; aioDibujarToma(x.cv, tm, dev); }
      x.b.disabled = !tm;
      x.b.classList.toggle('sel', !!r && r.el === i && !!tm);
    });
    if (ahora - ultMira < 120 && !mio) return;
    ultMira = ahora;
    const d = aioDestino(dev);
    const st = (mioT || (!mio && AIO.trabajo.get(dev.id) === 'tomas')) ? (LAI.est.get(dev.id) || {}) : {};
    const pre = mioT ? AIO.prefijo.get(dev.id) : null;
    const txEst = (pre ? pre + ' · ' : '') + (st.txt || '');
    const txLin = d.t ? '→ ' + d.txt : T(AIO_SIN_PISTA);
    const clave = [txEst, txLin, !!ocupado, mioT, st.err, st.frac == null ? -1 : Math.round(st.frac * 200), r ? r.el : -1, r ? r.puesta : -1].join('|');
    if (clave === ant) return;
    ant = clave;
    gen.disabled = !d.t || (ocupado && !mioT);
    gen.classList.toggle('on', !!mioT);
    gen.children[0].classList.toggle('oculto', !!mioT);
    gen.children[1].classList.toggle('oculto', !mioT);
    pon.disabled = !d.t || !r || r.el < 0 || !r.tomas[r.el];
    if (est.textContent !== txEst) { est.textContent = txEst; est.title = txEst; }
    est.classList.toggle('mal', !!st.err);
    if (lin.textContent !== txLin) { lin.textContent = txLin; lin.title = txLin; }
    bi.style.transform = 'scaleX(' + (st.frac == null ? (mioT ? 1 : 0) : clamp(st.frac, 0, 1)) + ')';
    barra.classList.toggle('indef', !!mioT && st.frac == null);
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function aioPanelKit(dev) {
  const caja = el('div', 'ripdst');
  const que = el('div', 'riplin');
  const gen = el('button', 'laigen'); gen.type = 'button';
  [T('Generar kit'), T('Cancelar')].forEach(x => { const sp = el('span'); sp.textContent = x; gen.appendChild(sp); });
  gen.classList.add('anchofijo');
  gen.title = T('Un golpe para cada pad, con la descripción como estilo; se ponen todos a la vez');
  gen.onclick = () => {
    if (LAI.enMarcha && LAI.enMarcha.devId === dev.id) { laiCancelar(); return; }
    const tx = document.querySelector('.laidesc:focus');
    if (tx) tx.blur();
    aioKit(dev);
  };
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(gen, 'boton|' + ref + '|aioneshotKit|' + dev.id, null);
  const col = el('div', 'laicol');
  const barra = el('div', 'laibarra'); const bi = el('i'); barra.appendChild(bi);
  const est = el('div', 'laiest'); est.setAttribute('role', 'status');
  col.append(barra, est);
  caja.append(que, gen, col);
  let ant = '', ultMira = 0;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now();
    const ocupado = LAI.enMarcha, mioK = ocupado && ocupado.devId === dev.id && AIO.trabajo.get(dev.id) === 'kit';
    if (ahora - ultMira < 120 && !mioK) return;
    ultMira = ahora;
    const d = aioDestino(dev), k = AIO.kit.get(dev.id);
    const txQue = !d.t ? T(AIO_SIN_PISTA) : d.kit ? d.kitTxt + ' ' + T('con el estilo de la descripción') : T('Un kit necesita Drammar, o Chompler en CUBBI');
    const st = mioK || (!ocupado && AIO.trabajo.get(dev.id) === 'kit') ? (LAI.est.get(dev.id) || {}) : {};
    const pre = mioK ? AIO.prefijo.get(dev.id) : null;
    const txEst = mioK ? (pre ? pre + ' · ' : '') + (st.txt || '') : st.txt ? st.txt + (k && k.mudos.length ? ' · ' + T('mudos: ') + k.mudos.join(', ') : '') : '';
    const clave = [txQue, txEst, !!ocupado, mioK, st.err, st.frac == null ? -1 : Math.round(st.frac * 200)].join('|');
    if (clave === ant) return;
    ant = clave;
    if (que.textContent !== txQue) { que.textContent = txQue; que.title = txQue; }
    gen.disabled = !d.t || !d.kit || (ocupado && !mioK);
    gen.classList.toggle('on', !!mioK);
    gen.children[0].classList.toggle('oculto', !!mioK);
    gen.children[1].classList.toggle('oculto', !mioK);
    if (est.textContent !== txEst) { est.textContent = txEst; est.title = txEst; }
    est.classList.toggle('mal', !!st.err);
    bi.style.transform = 'scaleX(' + (st.frac == null ? (mioK ? 1 : 0) : clamp(st.frac, 0, 1)) + ')';
    barra.classList.toggle('indef', !!mioK && st.frac == null);
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

/* UTIL · las secciones del RUMBLE. Un Butterworth de n polos son n/2
   secciones de segundo orden; los polos están a θ = (2k+1)·π/(2n) y cada par
   es una sección de Q = 1/(2·cos θ). 12 dB/oct: 0,707; 24: 0,541 y 1,307;
   48: 0,510, 0,601, 0,900 y 2,563. Con estos Q el corte cae a −3 dB en las
   tres pendientes; con 0,707 en todas, la de 24 caería a −6 y la de 48 a −12. */
const UTIL_RMB_Q = [2, 4, 8].map(n => Array.from({ length: n / 2 }, (_, k) => 1 / (2 * Math.cos((2 * k + 1) * Math.PI / (2 * n)))));
})(); // ── fin de los nombres propios
