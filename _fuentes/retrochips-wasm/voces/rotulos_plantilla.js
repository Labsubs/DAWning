/* ============================================================================
   RETROCHIPS · las consolas, el panel y los textos
   Nueve consolas y ordenadores de 1977 a 1996, cada uno con su chip de
   sonido: dieciséis sonidos por consola (cuatro bajos, cuatro teclas, cuatro
   solistas y cuatro propios) y dos kits. El motor es el banner RETROCHIPS ·
   EL MOTOR del worklet; aquí van lo que el panel enseña de cada consola y de
   cada sonido (sacado del propio motor al compilarlo:
   `_fuentes/retrochips-wasm/voces/datos.mjs`), los parámetros y la
   disposición del panel.
   Los parámetros: `con` la consola, `snd` el sonido (0–15) o un kit (16, 17),
   `k1`–`k4` los cuatro mandos del sonido —cada sonido dice cuáles son; en un
   kit desplazan las once partes a la vez, 50 es como vienen—, `fx1`–`fx4` el
   efecto y la salida de la consola, y los de tocar.
   Al cambiar de consola o de sonido, sus mandos vuelven a los de fábrica (el
   `hook`): un valor del sonido anterior no significa nada en el siguiente.
   ========================================================================== */
const RTC_DATOS = /*DATOS*/;
const RTC_TR = /*TR*/;
const RTC_CORTOS = ['Atari 2600', 'Commodore 64', 'NES', 'PC Engine', 'Genesis', 'Game Boy', 'SNES', 'PlayStation', 'N64'];
const RTC_FILAS = ['Bajos', 'Teclas', 'Solistas', 'Propios'];
const rtcEs = (grupo, s) => (RTC_TR[grupo][s] || [s])[0];
const rtcCon = p => Math.max(0, Math.min(8, Math.round(+p.con) || 0));
const rtcSnd = p => Math.max(0, Math.min(17, Math.round(+p.snd) || 0));
/* La posición de un mando que es un conmutador, como la cuenta el motor. */
const rtcPos = (v, z) => Math.max(0, Math.min(z - 1, Math.floor(((Math.round(+v) || 0) * (z - 1) + 50) / 100)));
/* Los cuatro mandos del sonido: [nombre, valor de fábrica, posiciones, rótulos de las posiciones]. */
function rtcMandos(c, s) {
  if (s >= 16) return ['Tune', 'Decay', 'Tone', 'Level'].map(n => ({ n, d: 50, z: 0 }));
  return RTC_DATOS[c].snd[s].k;
}
function rtcFabrica(dev) {
  const p = dev.params, c = rtcCon(p), s = rtcSnd(p);
  rtcMandos(c, s).forEach((m, i) => { p['k' + (i + 1)] = m.d; });
}
function rtcParams() {
  const repintar = () => { if (typeof renderChain === 'function') renderChain(); };
  const C0 = RTC_DATOS[2], S0 = C0.snd[0];
  const l = [
    { k: 'con', n: 'Consola', min: 0, max: 8, d: 2, step: 1, noauto: 1, sec: 'CONSOLA', format: v => RTC_CORTOS[Math.round(v)] || '',
      hook(dev) { const c = rtcCon(dev.params); RTC_DATOS[c].fx.forEach((f, i) => { dev.params['fx' + (i + 1)] = f.d; }); rtcFabrica(dev); repintar(); } },
    { k: 'snd', n: 'Sonido', min: 0, max: 17, d: 0, step: 1, noauto: 1, sec: 'SONIDO',
      hook(dev) { rtcFabrica(dev); repintar(); } }
  ];
  for (let i = 1; i <= 4; i++) l.push({ k: 'k' + i, n: 'Mando ' + i, min: 0, max: 100, d: S0.k[i - 1].d, step: 1, sec: 'SONIDO' });
  for (let i = 1; i <= 4; i++) l.push({ k: 'fx' + i, n: 'Efecto ' + i, min: 0, max: 100, d: C0.fx[i - 1].d, step: 1, sec: 'EFECTO' });
  l.push({ k: 'env', n: 'Envío', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'TOCAR' },
    { k: 'pan', n: 'Panorama', min: 0, max: 100, d: 50, step: 1, bipolar: 1, sec: 'TOCAR', format: v => { const x = Math.round(v) - 50; return x ? (x < 0 ? 'I ' : 'D ') + Math.abs(x) * 2 : 'C'; } },
    { k: 'gli', n: 'Glide', min: 0, max: 100, d: 0, step: 1, sec: 'TOCAR' },
    { k: 'sens', n: 'Sens. vel.', min: 0, max: 100, d: 70, step: 1, u: ' %', sec: 'TOCAR' },
    { k: 'pb', n: 'Rango de inflexión', min: 0, max: 24, d: 2, step: 1, u: ' st', sec: 'TOCAR' },
    { k: 'fino', n: 'Fino', min: -50, max: 50, d: 0, step: 1, u: ' ct', bipolar: 1, sec: 'CONSOLA' },
    { k: 'vol', n: 'Volumen', min: -24, max: 24, d: 0, u: ' dB', sec: 'CONSOLA' });
  return l.concat(rtcModParams());
}
/* LA MATRIZ: tres LFO y ocho ranuras, como en los demás instrumentos. Los
   orígenes de nota son los de la ÚLTIMA nota tocada: las voces viven dentro
   del motor del chip. Los índices se guardan en los proyectos: lo nuevo, AL
   FINAL. Los destinos son los del worklet (`RTC_D_*`). */
const RTC_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Velocidad', 'Nota', 'Aleatorio', 'Rueda de modulación'];
const RTC_DST = ['—', 'Tono', 'Mando 1', 'Mando 2', 'Mando 3', 'Mando 4', 'Efecto 1', 'Efecto 2', 'Efecto 3', 'Efecto 4',
  'Panorama', 'Envío', 'Volumen', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const RTC_DST_GRUPOS = [['', [0]], ['Sonido', [2, 3, 4, 5]], ['Efecto', [6, 7, 8, 9]], ['Tono', [1]], ['Salida', [10, 11, 12]], ['LFOs', [13, 14, 15]]];
const RTC_MOD_F = [[0, 2, 4], [3, 0.4, 2], [1, 0.12, 1]];
function rtcModParams() {
  const l = [];
  for (let i = 1; i <= 3; i++) l.push(
    { k: 'l' + i + 's', n: 'Forma ' + i, min: 0, max: 4, d: RTC_MOD_F[i - 1][0], step: 1, sw: HO_FORMAS, sec: 'LFO' },
    { k: 'l' + i + 'sy', n: 'Sinc ' + i, min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
    { k: 'l' + i + 'r', n: 'Vel. ' + i, min: 0.02, max: 40, d: RTC_MOD_F[i - 1][1], u: ' Hz', log: 1, sec: 'LFO' },
    { k: 'l' + i + 'dv', n: 'División ' + i, min: 0, max: 9, d: RTC_MOD_F[i - 1][2], step: 1, sw: HO_DIVN, sec: 'LFO' });
  for (let k = 1; k <= MTX_RANURAS; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: RTC_SRC.length - 1, d: k <= 3 ? k - 1 : 0, step: 1, sw: RTC_SRC, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: RTC_DST.length - 1, d: 0, step: 1, sw: RTC_DST, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0, sec: 'MODULACIÓN' },
    mtxMultParam(k, [0, 1, 2], 'MODULACIÓN'));
  return l;
}
/* Lo que la matriz lleva en el estado del motor. */
let RTC_MOD_P = null;
function rtcEstadoMod(p) {
  const o = {};
  (RTC_MOD_P || (RTC_MOD_P = rtcModParams())).forEach(d => { const v = +p[d.k]; o[d.k] = isFinite(v) ? v : d.d; });
  return o;
}
/* Un mando del panel con el nombre y los rótulos que le da el sonido. */
function rtcMando(k, m, grupo) {
  if (!m || !m.n) return [k, null, { hueco: 1 }];
  const r = [k, rtcEs('mandos', m.n)];
  if (m.z && m.zl) r.push({ format: v => T(rtcEs(grupo, m.zl[rtcPos(v, m.z)])) });
  else if (k[0] === 'f' && m.n === 'Delay' && m.z === 0) r.push({ format: v => (16 * (1 + Math.floor((Math.round(+v) || 0) * 14 / 100))) + ' ms' });
  return r;
}
function rtcOpciones() {
  return RTC_CORTOS.map((n, i) => [i, n]);
}
function rtcSonidos(dev) {
  const C = RTC_DATOS[rtcCon(dev.params)], l = C.snd.map((S, i) => [i, S.n, RTC_FILAS[i >> 2]]);
  C.kits.forEach((K, i) => l.push([16 + i, 'Kit ' + K.n, 'Kits']));
  return l;
}
function rtcLayout(dev) {
  const p = dev.params, c = rtcCon(p), s = rtcSnd(p), C = RTC_DATOS[c], M = rtcMandos(c, s), kit = s >= 16;
  const mk = i => rtcMando('k' + (i + 1), M[i], 'posiciones'), fx = i => rtcMando('fx' + (i + 1), C.fx[i], 'posiciones');
  return [
    { t: 'CONSOLA', elige: { k: 'con', opts: rtcOpciones }, cols: [['vol', 'fino']] },
    { t: 'SONIDO', elige: { k: 'snd', opts: rtcSonidos }, cols: [[mk(0), mk(1)], [mk(2), mk(3)]] },
    { t: 'EFECTO', cols: [[fx(0), fx(1)], [fx(2), fx(3)]] },
    { t: 'TOCAR', cols: [['env', 'pan'], ['gli', 'sens'], ['pb']] },
    { t: 'LFO', lfos: [1, 2, 3], sinHueco: 1 },
    { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: RTC_DST_GRUPOS } }
  ];
}
/* El estado que oye el motor, de una vez: la consola, el sonido y todos los mandos. */
function rtcEstado(p) {
  const n = (k, d) => { const v = +p[k]; return isFinite(v) ? v : d; };
  return { con: rtcCon(p), snd: rtcSnd(p), k: [1, 2, 3, 4].map(i => n('k' + i, 50)), fx: [1, 2, 3, 4].map(i => n('fx' + i, 0)),
    env: n('env', 0), pan: n('pan', 50), gli: n('gli', 0), sens: n('sens', 70), pb: n('pb', 2), fino: n('fino', 0), m: rtcEstadoMod(p) };
}
/* Los rótulos en inglés y en catalán que no estaban ya (`nuevo` no pisa los de otro dispositivo); se llama donde ya existen EN y CATALA. */
function rtcTraducir() {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });
  const en = {}, ca = {};
  ['mandos', 'posiciones', 'origen'].forEach(g => Object.keys(RTC_TR[g]).forEach(k => { const [es, c] = RTC_TR[g][k]; en[es] = k; ca[es] = c; }));
  [['CONSOLA', 'CONSOLE', 'CONSOLA'], ['SONIDO', 'SOUND', 'SO'], ['EFECTO', 'EFFECT', 'EFECTE'], ['TOCAR', 'PLAY', 'TOCAR'],
    ['Consola', 'Console', 'Consola'], ['Sonido', 'Sound', 'So'], ['Envío', 'Send', 'Enviament'], ['Panorama', 'Pan', 'Panorama'],
    ['Glide', 'Glide', 'Glide'], ['Sens. vel.', 'Vel. sens.', 'Sens. vel.'], ['Rango de inflexión', 'Pitch bend range', "Rang d'inflexió"],
    ['Fino', 'Fine', 'Fi'], ['Volumen', 'Volume', 'Volum'], ['Once partes', 'Eleven parts', 'Onze parts'],
    ['Bajos', 'Basses', 'Baixos'], ['Teclas', 'Keys', 'Tecles'], ['Solistas', 'Leads', 'Solistes'], ['Propios', 'Its own', 'Propis'], ['Kits', 'Kits', 'Kits'],
    ['Kit de once partes', 'Eleven-part kit', "Kit d'onze parts"],
    ['Nueve chips de consola, de la 2600 a la N64', 'Nine console sound chips, 2600 to N64', 'Nou xips de consola, de la 2600 a la N64'],
    ['Retrochips', 'Retrochips', 'Retrochips'],
    ['Rueda de modulación', 'Mod wheel', 'Roda de modulació']
  ].forEach(([es, e, c]) => { en[es] = e; ca[es] = c; });
  for (let i = 1; i <= 4; i++) { en['Mando ' + i] = 'Knob ' + i; ca['Mando ' + i] = 'Comandament ' + i; en['Efecto ' + i] = 'Effect ' + i; ca['Efecto ' + i] = 'Efecte ' + i; }
  nuevo(EN, en); nuevo(CATALA, ca);
}
/* Una nota por mando para la guía, en los tres idiomas. */
function rtcNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const N = {
    con: ['La máquina: su chip, sus sonidos, sus kits y su efecto. Al cambiarla, los mandos vuelven a los de fábrica.', 'The machine: its chip, sounds, kits and effect. Changing it brings the knobs back to their factory values.', 'La màquina: el seu xip, els seus sons, els seus kits i el seu efecte. En canviar-la, els comandaments tornen als de fàbrica.'],
    snd: ['Uno de los dieciséis sonidos de la consola o uno de sus dos kits.', 'One of the console’s sixteen sounds or one of its two kits.', 'Un dels setze sons de la consola o un dels seus dos kits.'],
    k: ['El mando § del sonido: cada sonido dice cuál es, y su nombre está debajo. En un kit, los cuatro son Afinación, Caída, Tono y Nivel de las once partes.', 'Sound knob §: each sound says which it is, and its name is below it. On a kit, the four are the Tune, Decay, Tone and Level of all eleven parts.', 'El comandament § del so: cada so diu quin és, i el seu nom és a sota. En un kit, els quatre són Afinació, Caiguda, To i Nivell de les onze parts.'],
    fx: ['El mando § del efecto de la consola: el eco, la reverb, la máquina o el televisor, según cuál sea.', 'Console effect knob §: the echo, the reverb, the machine or the TV, depending on the console.', "El comandament § de l'efecte de la consola: l'eco, la reverb, la màquina o el televisor, segons quina sigui."],
    env: ['Cuánto va al eco o a la reverb de la consola.', 'How much goes to the console’s echo or reverb.', "Quant va a l'eco o a la reverb de la consola."],
    pan: ['Dónde suena, como la consola podía: en el centro en las mono, a un lado o al centro en la Genesis y la Game Boy.', 'Where it sounds, as the console could: centre on the mono ones, left, right or centre on the Genesis and the Game Boy.', 'On sona, com la consola podia: al centre a les mono, a un costat o al centre a la Genesis i la Game Boy.'],
    gli: ['El deslizamiento de una nota a la siguiente.', 'The slide from one note to the next.', "El lliscament d'una nota a la següent."],
    sens: ['Cuánto cambia el volumen con la fuerza de la nota.', 'How much the volume follows note velocity.', 'Quant canvia el volum amb la força de la nota.'],
    pb: ['Cuántos semitonos mueve la rueda de inflexión a tope.', 'How many semitones the pitch wheel bends at full travel.', "Quants semitons mou la roda d'inflexió a fons."],
    fino: ['Afinación fina, en cents.', 'Fine tuning, in cents.', 'Afinació fina, en cents.'],
    vol: ['El volumen de salida.', 'The output level.', 'El volum de sortida.']
  };
  const o = {};
  ['con', 'snd', 'env', 'pan', 'gli', 'sens', 'pb', 'fino', 'vol'].forEach(k => { o[k] = N[k][i]; });
  for (let n = 1; n <= 4; n++) { o['k' + n] = N.k[i].replace(/§/g, n); o['fx' + n] = N.fx[i].replace(/§/g, n); }
  if (i < 2) return Object.assign(o, fmsNotasGuia(i === 1));
  for (let n = 1; n <= 3; n++) Object.assign(o, {
    ['l' + n + 's']: `Forma del LFO ${n}: sinus, triangle, dent de serra, quadrada o aleatori (mostreja i manté).`,
    ['l' + n + 'sy']: `Sincronia del LFO ${n}: lliure en hertzs o lligat a una divisió del compàs.`,
    ['l' + n + 'r']: `Velocitat del LFO ${n} en hertzs, quan va lliure.`,
    ['l' + n + 'dv']: `Divisió del compàs del LFO ${n} quan va sincronitzat.` });
  for (let k = 1; k <= MTX_RANURAS; k++) Object.assign(o, {
    ['m' + k + 's']: `Origen de la ranura ${k} de la matriu.`, ['m' + k + 'd']: `Destinació de la ranura ${k}.`,
    ['m' + k + 'a']: `Quantitat de la ranura ${k}, bipolar.`,
    ['m' + k + 'x']: `Multiplicador de la ranura ${k}: a quina velocitat llegeix el seu LFO, de ÷8 a ×8. Només compta amb un LFO d'origen.` });
  return o;
}
