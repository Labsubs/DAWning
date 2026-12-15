/* ============================================================================
   EXTINSERT · capturar una IR
   La respuesta al impulso de lo que haya entre la SALIDA y la ENTRADA de un
   ExtInsert —una etapa de potencia, un bafle y un micro—, para el BAFLE de
   Vamp. Es MEDIR con un barrido de verdad: el mismo mensaje del worklet
   (`{t:'med', x, n}`) saca lo que se le da por el envío y graba lo que vuelve
   desde la misma muestra, contando los cortes.
   · EL BARRIDO es exponencial (Farina, `extEss`): de `EXT_IR_F1` (10 Hz) al
     47 % de la frecuencia de muestreo, con 100 ms de entrada en coseno y 5 ms
     de salida, al NIVEL elegido. Su FILTRO INVERSO es el mismo barrido del
     revés con una caída de 6 dB por octava; el barrido por el inverso es
     plano a una décima de dB de 25 Hz para arriba. Con un barrido
     exponencial, la distorsión armónica del camino —la etapa, el altavoz—
     cae ANTES del impulso, y la ventana la deja fuera: es lo que hace REW.
   · LAS REPETICIONES van seguidas, cada una con un silencio detrás del largo
     de la IR, la ida y vuelta y un cuarto de segundo, para que lo de una no
     caiga en la ventana de la siguiente. Se promedia lo que vuelve —cada
     repetición baja el ruido 3 dB la doble— y se deconvoluciona una vez
     (`extIrDe`), sólo el trozo que hace falta.
   · LO QUE SALE (`extIrPulir`): la ida y vuelta medida se descuenta, se
     recorta el silencio de delante —como en Vamp: −60 dB del pico, menos
     0,2 ms—, se aplica medio Hann al último 10 % y se normaliza el pico.
     Con la ENTRADA en estéreo, dos canales: dos micros, una IR estéreo. Queda
     como un audio del proyecto, «IR · fecha y hora», y un aviso ofrece
     ponerla en el Vamp de la misma cadena y guardarla en la carpeta de IR.
   · LO QUE NO SE ESCRIBE: una captura con un corte del audio (el navegador
     se salta bloques con la máquina cargada), una vuelta que llega saturada,
     o una en la que no se distingue la IR del ruido —el pico, menos de 30 dB
     por encima de la cola—. Con el transporte sonando no se captura: se para.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { extEss, extIrPlan, extIrDe, extIrPulir, extIrNombre, extIrPuede, extCapturar, extCapturarYa, extIrCancelar, extCapturado, extIrGuardar });
Object.defineProperties(globalThis, { EXT_IR_F1: { get: () => EXT_IR_F1, enumerable: true, configurable: true }, EXT_IR_FADE: { get: () => EXT_IR_FADE, enumerable: true, configurable: true }, EXT_IR_FIN: { get: () => EXT_IR_FIN, enumerable: true, configurable: true }, EXT_IR_PRE: { get: () => EXT_IR_PRE, enumerable: true, configurable: true }, EXT_IR_SNR: { get: () => EXT_IR_SNR, enumerable: true, configurable: true }, EXT_IR_AJ: { get: () => EXT_IR_AJ, enumerable: true, configurable: true } });
const EXT_IR_F1 = 10, EXT_IR_FADE = 0.1, EXT_IR_FIN = 0.005, EXT_IR_PRE = 0.0005, EXT_IR_SNR = 30;
const EXT_IR_OPC = { seg: [2, 5, 10], niv: [-30, -24, -18, -12, -6], rep: [1, 2, 3, 4], lar: [100, 200, 500, 1000, 2000] };
/* Lo último elegido, mientras dure la sesión. Empieza bajo: el barrido suena
   por el altavoz. */
const EXT_IR_AJ = { seg: 5, niv: -24, rep: 2, lar: 500 };
/* El barrido exponencial y su filtro inverso. */
function extEss(sr, seg, nivDb) {
  const T = Math.round(seg * sr), f2 = Math.min(22000, 0.47 * sr), L = seg / Math.log(f2 / EXT_IR_F1), K = 2 * Math.PI * EXT_IR_F1 * L;
  const nI = Math.round(EXT_IR_FADE * sr), nO = Math.round(EXT_IR_FIN * sr), A = Math.pow(10, nivDb / 20);
  const x = new Float32Array(T), inv = new Float64Array(T);
  for (let i = 0; i < T; i++) {
    let w = 1;
    if (i < nI) w = 0.5 - 0.5 * Math.cos(Math.PI * i / nI);
    if (i > T - 1 - nO) w = 0.5 - 0.5 * Math.cos(Math.PI * (T - 1 - i) / nO);
    x[i] = A * w * Math.sin(K * (Math.exp(i / sr / L) - 1));
  }
  for (let i = 0; i < T; i++) inv[i] = x[T - 1 - i] * Math.exp(-i / sr / L);
  return { x, inv, T, L, sr };
}
/* Lo que sale por el envío y cuánto se graba. `latN`: la ida y vuelta medida,
   en muestras enteras. */
function extIrPlan(sr, o, latN) {
  const e = extEss(sr, o.seg, o.niv);
  const irN = Math.round(o.lar / 1000 * sr), pre = Math.round(EXT_IR_PRE * sr);
  const hueco = latN + irN + pre + Math.round(0.25 * sr);
  const P = e.T + hueco, rep = Math.max(1, Math.round(o.rep) || 1), n = P * rep;
  const sal = new Float32Array(n);
  for (let k = 0; k < rep; k++) sal.set(e.x, k * P);
  return { e, irN, pre, P, n, rep, sal, latN, sr };
}
/* La IR de un canal: el promedio de las repeticiones, por el filtro inverso.
   Sólo hace falta la salida desde la llegada (menos `pre`) y lo que dura la
   IR: con una convolución circular del largo del trozo que la alimenta, lo
   que se dobla cae antes y no se lee. Devuelve también el pico de la vuelta. */
function extIrDe(plan, r) {
  const { e, irN, pre, P, rep, latN } = plan, T = e.T;
  const s0 = Math.max(0, latN - pre), Z = T + irN + pre;
  let N = 1; while (N < Z) N <<= 1;
  const zr = new Float64Array(N), zi = new Float64Array(N), vr = new Float64Array(N), vi = new Float64Array(N);
  let pico = 0;
  for (let k = 0; k < rep; k++) {
    const o = k * P + s0;
    for (let j = 0; j < Z && o + j < r.length; j++) zr[j] += r[o + j];
  }
  for (let i = 0; i < r.length; i++) { const a = r[i] < 0 ? -r[i] : r[i]; if (a > pico) pico = a; }
  for (let j = 0; j < Z; j++) zr[j] /= rep;
  vr.set(e.inv);
  fft(zr, zi, false); fft(vr, vi, false);
  for (let k = 0; k < N; k++) { const a = zr[k], b = zi[k]; zr[k] = a * vr[k] - b * vi[k]; zi[k] = a * vi[k] + b * vr[k]; }
  fft(zr, zi, true);
  return { y: zr.slice(T - 1 - (latN - pre - s0), T - 1 - (latN - pre - s0) + irN + pre), pico };
}
/* De lo deconvolucionado a la IR: el recorte de delante, la ventana, el pico
   y cuánto destaca de su cola. Los canales, juntos: dos micros conservan su
   nivel y su tiempo entre sí. */
function extIrPulir(ys, sr, irN) {
  let pico = 0;
  ys.forEach(y => { for (let i = 0; i < y.length; i++) { const a = Math.abs(y[i]); if (a > pico) pico = a; } });
  if (!(pico > 0)) return null;
  let i0 = Infinity;
  ys.forEach(y => { for (let i = 0; i < y.length && i < i0; i++) if (Math.abs(y[i]) > pico * 1e-3) { i0 = i; break; } });
  i0 = Math.max(0, i0 - Math.round(0.0002 * sr));
  const n = Math.max(1, Math.min(irN, ys[0].length - i0));
  // cuánto destaca: el pico contra el valor eficaz de su último 10 %, antes de la ventana
  const nc = Math.max(1, Math.round(0.1 * n));
  let cola = 0, k = 0;
  ys.forEach(y => { for (let i = i0 + n - nc; i < i0 + n; i++) { cola += y[i] * y[i]; k++; } });
  const snr = 20 * Math.log10(pico / Math.sqrt(cola / Math.max(1, k) + 1e-300));
  const nv = Math.max(Math.round(0.002 * sr), Math.round(0.1 * n)), g = 0.99 / pico;
  const chs = ys.map(y => {
    const z = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let w = 1;
      if (i >= n - nv) w = 0.5 + 0.5 * Math.cos(Math.PI * (i - (n - nv) + 1) / nv);
      z[i] = y[i0 + i] * g * w;
    }
    return z;
  });
  return { chs, snr, i0 };
}
/* «IR · 2026-10-13 07.52.10»: sin dos puntos, que en el Finder son barras. */
function extIrNombre() {
  const d = new Date(), p = v => String(v).padStart(2, '0');
  return 'IR · ' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + '.' + p(d.getMinutes()) + '.' + p(d.getSeconds());
}
/* El Vamp de la misma cadena: el primero detrás del ExtInsert, o el primero. */
function extVampDe(dev) {
  const x = extTodos().find(o => o.d === dev); if (!x) return null;
  const w = devDonde(x.t, dev), ch = (w && w.lista) || x.t.chain || [], i = ch.indexOf(dev);
  return ch.slice(i + 1).find(d => d.type === 'vamp') || ch.find(d => d.type === 'vamp') || null;
}
function extIrPuede(dev) {
  const h = manejadorDe(dev);
  if (!h) { toast(T('ExtInsert tiene que estar en una pista que suene')); return null; }
  if (h.med) return null;
  if (EXT_GRAB) { toast(T('Ya se está grabando otra vuelta')); return null; }
  if (!h.ruta || !h.ruta.sal || !h.ruta.ent) { toast(T('Elige antes la salida y la entrada de la interfaz')); return null; }
  if (!EXT_MEDIDA.has(dev.id)) { toast(T('Mide antes la latencia: pulsa MEDIR')); return null; }
  return h;
}
/* El botón: con una captura en marcha, la para; si no, el diálogo. */
function extCapturar(dev) {
  const h = manejadorDe(dev);
  if (h && h.med && h.med.ir) { extIrCancelar(h); return; }
  if (!extIrPuede(dev)) return;
  const sel = (id, lista, act, rot) => '<select id="' + id + '" class="num" style="width:150px;text-align:left">'
    + lista.map(v => '<option value="' + v + '"' + (v === act ? ' selected' : '') + '>' + rot(v) + '</option>').join('') + '</select>';
  const lar = v => v >= 1000 ? (v / 1000) + ' s' : v + ' ms';
  const m = modal('<span translate="no">' + presetEsc(T('Capturar IR')) + ' · ' + presetEsc(extDueno(dev)) + '</span>', `
    <p>${T('Saca un barrido por la SALIDA y graba lo que vuelve por la ENTRADA: la respuesta al impulso de lo que haya entre las dos. Queda como un audio del proyecto, para el BAFLE de Vamp.')}</p>
    <div class="frow"><label for="irSeg">${T('Barrido')}</label>${sel('irSeg', EXT_IR_OPC.seg, EXT_IR_AJ.seg, v => v + ' s')}</div>
    <div class="frow"><label for="irNiv">${T('Nivel')}</label>${sel('irNiv', EXT_IR_OPC.niv, EXT_IR_AJ.niv, v => '−' + Math.abs(v) + ' dBFS')}</div>
    <div class="frow"><label for="irRep">${T('Repeticiones')}</label>${sel('irRep', EXT_IR_OPC.rep, EXT_IR_AJ.rep, v => String(v))}</div>
    <div class="frow"><label for="irLar">${T('Largo de la IR')}</label>${sel('irLar', EXT_IR_OPC.lar, EXT_IR_AJ.lar, lar)}</div>
    <p class="note2" id="irDura"></p>
    <div class="gnota">${T('La cadena: la salida → una etapa de potencia limpia → el bafle → el micro → su previo → la entrada. Nunca una salida de línea directa a un altavoz, ni la salida de altavoz de un ampli a la interfaz sin una caja de carga. Empieza con el nivel bajo: el barrido suena por el altavoz.')}</div>`,
    [['Capturar', mm => {
      const o = {};
      [['seg', 'irSeg'], ['niv', 'irNiv'], ['rep', 'irRep'], ['lar', 'irLar']].forEach(([k, id]) => { o[k] = +mm.querySelector('#' + id).value; });
      Object.assign(EXT_IR_AJ, o);
      closeModal();
      extCapturarYa(dev, o);
    }, true], ['Cancelar', () => closeModal()]]);
  const dura = () => {
    const sr = E.ctx.sampleRate, o = {};
    [['seg', 'irSeg'], ['rep', 'irRep'], ['lar', 'irLar']].forEach(([k, id]) => { o[k] = +m.querySelector('#' + id).value; });
    const lat = EXT_MEDIDA.get(dev.id).lag / sr;
    m.querySelector('#irDura').textContent = T('Tarda') + ' ' + Math.ceil(o.rep * (o.seg + lat + o.lar / 1000 + 0.2505)) + ' s';
  };
  m.querySelectorAll('select').forEach(s => { s.onchange = dura; });
  dura();
}
function extCapturarYa(dev, o) {
  const h = extIrPuede(dev); if (!h) return;
  if (E.playing) stop();
  if (E.ctx.state === 'suspended') E.ctx.resume();
  const sr = E.ctx.sampleRate, lag = EXT_MEDIDA.get(dev.id).lag;
  const plan = extIrPlan(sr, o, Math.floor(lag));
  const st = +dev.params.entSt > 0.5;
  h.med = { ir: plan, o, st, t0: performance.now(), dur: plan.n / sr,
    timer: setTimeout(() => { if (!h.med) return; h.med = null; toast(T('No ha vuelto la medida: revisa la ruta')); renderChain(); }, (plan.n / sr + 8) * 1000) };
  h.node.port.postMessage({ t: 'med', x: plan.sal, n: plan.n, st: st ? 1 : 0 });
  renderChain();
}
function extIrCancelar(h) {
  const a = h.med; if (!a) return;
  clearTimeout(a.timer); h.med = null;
  try { h.node.port.postMessage({ t: 'med', x: null }); } catch (e) { globalThis.calla?.(e) }
  toast(T('Captura cancelada'));
  if (typeof renderChain === 'function') renderChain();
}
/* Lo que vuelve: a IR, si se puede. */
function extCapturado(h, a, r, r2, cortes) {
  const dev = h._dev, sr = E.ctx.sampleRate, plan = a.ir;
  const fin = msg => { toast(msg, 6000); if (typeof renderChain === 'function') renderChain(); return null; };
  if (cortes > 0) return fin(T('El audio se ha cortado mientras capturaba: vuelve a capturar'));
  const canales = [r].concat(a.st && r2 ? [r2] : []).map(x => extIrDe(plan, x));
  if (canales.some(c => c.pico >= 0.999)) return fin(T('La vuelta ha llegado saturada: baja el NIVEL o la ganancia del previo'));
  const p = extIrPulir(canales.map(c => c.y), sr, plan.irN);
  if (!p || p.snr < EXT_IR_SNR) return fin(T('No ha vuelto nada reconocible: revisa los cables y los niveles'));
  const buf = E.ctx.createBuffer(p.chs.length, p.chs[0].length, sr);
  p.chs.forEach((x, i) => buf.copyToChannel(x, i));
  const nombre = extIrNombre(), id = addBuffer(buf, nombre);
  if (typeof renderBrowser === 'function') renderBrowser();
  const ms = Math.round(1000 * buf.length / sr);
  const texto = T('IR capturada') + ': «' + nombre + '» · ' + ms + ' ms · ' + T(p.chs.length > 1 ? 'estéreo' : 'mono') + ' · '
    + T('ruido a −{n} dB').replace('{n}', Math.round(p.snr));
  const botones = [];
  const vd = dev && extVampDe(dev);
  if (vd) botones.push([T('Usar en Vamp'), () => {
    const ap = (k, v) => { const hh = manejadorDe(vd); if (hh) hh.set(k, v); };
    vampPonerPropia(vd, ap, id, '');
  }]);
  if (VAMP_CARP.dir && presetHayCarpetas()) botones.push([T('Guardar en la carpeta de IR'), () => extIrGuardar(id, nombre)]);
  if (botones.length) mcpAviso(texto, botones, T('IR capturada'));
  else toast(texto, 6000);
  if (typeof renderChain === 'function') renderChain();
  return id;
}
/* A la carpeta de IR, en WAV de 24 bits, con el gesto del botón del aviso. */
async function extIrGuardar(id, nombre) {
  const b = BUFFERS.get(id); if (!b || !VAMP_CARP.dir) return;
  let per = 'denied';
  try { per = await VAMP_CARP.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { globalThis.calla?.(e) }
  if (per !== 'granted') { toast(T('Sin permiso para escribir en la carpeta de IR')); return; }
  const chs = []; for (let c = 0; c < b.numberOfChannels; c++) chs.push(b.getChannelData(c));
  const arch = presetArchivo(nombre.replace(/ · /g, ' ')) + '.wav';
  const fh = await VAMP_CARP.dir.getFileHandle(arch, { create: true });
  const w = await fh.createWritable(); await w.write(encodeWAV(chs, b.sampleRate, 24)); await w.close();
  await vampCarpetaLeer();
  toast(T('Guardada en la carpeta de IR') + ': «' + arch + '»', 5000);
}
Object.assign(EN, {
  'CAPTURAR IR': 'CAPTURE IR', 'Capturar IR': 'Capture IR', 'Capturar': 'Capture', 'Largo de la IR': 'IR length', 'Tarda': 'Takes',
  'CAPTURANDO IR': 'CAPTURING IR', 'Captura cancelada': 'Capture cancelled',
  'IR capturada': 'IR captured', 'ruido a −{n} dB': 'noise at −{n} dB', 'Usar en Vamp': 'Use in Vamp',
  'Guardar en la carpeta de IR': 'Save to the IR folder', 'Guardada en la carpeta de IR': 'Saved to the IR folder',
  'Sin permiso para escribir en la carpeta de IR': 'No permission to write to the IR folder',
  'El audio se ha cortado mientras capturaba: vuelve a capturar': 'The audio dropped out while capturing: capture again',
  'La vuelta ha llegado saturada: baja el NIVEL o la ganancia del previo': 'The return came back clipped: lower the LEVEL or the preamp gain',
  'Saca un barrido por la SALIDA y graba lo que vuelve: la respuesta al impulso de lo que haya en medio, para el BAFLE de Vamp':
    'Plays a sweep through the OUTPUT and records what comes back: the impulse response of whatever is in between, for Vamp’s CABINET',
  'Saca un barrido por la SALIDA y graba lo que vuelve por la ENTRADA: la respuesta al impulso de lo que haya entre las dos. Queda como un audio del proyecto, para el BAFLE de Vamp.':
    'Plays a sweep through the OUTPUT and records what comes back through the INPUT: the impulse response of whatever is between them. It becomes an audio file of the project, for Vamp’s CABINET.',
  'La cadena: la salida → una etapa de potencia limpia → el bafle → el micro → su previo → la entrada. Nunca una salida de línea directa a un altavoz, ni la salida de altavoz de un ampli a la interfaz sin una caja de carga. Empieza con el nivel bajo: el barrido suena por el altavoz.':
    'The chain: the output → a clean power amp → the cabinet → the mic → its preamp → the input. Never a line output straight into a speaker, nor an amp’s speaker output into the interface without a load box. Start with a low level: the sweep plays through the speaker.'
});

/* Las notas de la guía y el inglés. */
Object.assign(EN, {
  'AFINADOR': 'TUNER', 'NORMAL': 'NORMAL', 'AGUJA': 'NEEDLE', 'ESTROBO': 'STROBE', 'CURVA': 'CURVE', 'SILENCIAR': 'MUTE',
  'Referencia': 'Reference'
});

})(); // ── fin de los nombres propios
