/* ============================================================================
   SEPARAR STEMS
   Un clip de audio en cuatro pistas —batería, bajo, otros y voz— con HTDemucs,
   el Demucs v4 de Meta (Rouard, Massa y Défossez; código y pesos MIT). Pedido
   por Lord Labsubs el 9-oct-2026.

   QUÉ SE DESCARGA Y QUÉ ESTÁ AQUÍ. El modelo son 172 MB: no cabe en el HTML.
   Es la exportación a ONNX de timcsy (demucs-web, MIT), que se baja de Hugging
   Face la primera vez y se queda en la Cache Storage del navegador; también se
   puede cargar desde el disco. Lo ejecuta ONNX Runtime Web (Microsoft, MIT),
   que se carga de cdn.jsdelivr.net la primera vez que hace falta, con WebGPU
   o, sin GPU, en WebAssembly. Lo que SÍ vive aquí es todo lo de alrededor del
   modelo, que es lo que lo hace funcionar: el espectro de entrada, el iSTFT de
   la rama de frecuencia, la suma con la de tiempo y el reparto en segmentos.
   Está transcrito de `processor.js` de demucs-web —el que se escribió para
   ESTE archivo .onnx—, con la FFT de la casa: el modelo no normaliza nada por
   fuera, lleva la normalización dentro del grafo.

   EL MODELO TRABAJA A 44,1 kHz Y EN ESTÉREO. Lo que no lo es se convierte con
   el conversor del propio navegador —`decodeAudioData` sobre un WAV en coma
   flotante, que remuestrea con su sinc—: medido, ida y vuelta 48 → 44,1 → 48
   deja el error a −80 dB y no retrasa ni una muestra. Un archivo mono entra
   por los dos canales.

   SEGMENTOS. HTDemucs ve 343.980 muestras (7,8 s) de cada vez. Se recorre con
   un 25 % de solape y un fundido LINEAL complementario en cada solape: las dos
   rampas suman exactamente 1, así que un modelo lineal devuelve la mezcla sin
   tocar —es lo que mide la prueba con un modelo de mentira—.
   Los BORDES de cada segmento no valen: la rama de frecuencia sólo devuelve los
   fotogramas 2 a 337 y el iSTFT rellena los otros cuatro con ceros, así que
   las primeras y las últimas ~1.500 muestras de cada segmento salen atenuadas
   —es como está hecho HTDemucs, no un fallo de aquí—. Medido con el modelo de
   mentira, un fundido que empezaba en el borde dejaba la suma a −45 dB. Por
   eso la rampa empieza y acaba `GUARDA` muestras dentro del solape, con peso
   cero en el borde, y la señal entera lleva `GUARDA` de silencio delante y
   detrás: el principio y el final del archivo caen también lejos de un borde.
   Así, con el modelo de mentira, cada stem sale a −100 dB de su fracción.

   QUÉ SE SEPARA. Sólo el tramo del archivo que el clip lee —con su flux, sus
   marcadores y su bucle— más un segundo a cada lado; si el archivo entero no es
   mucho más largo, el archivo entero. Los stems salen como clips copiados del
   original —mismo sitio, flux, bucle, fundidos, ganancia— que leen su propio
   audio, con el offset y los marcadores corridos lo que se haya recortado
   delante. Por eso suenan exactamente donde sonaba el original.

   EL HUECO PARA ELECTRON. Si DAWning corre dentro de una aplicación que expone
   `window.dawningNativo.separarStems`, el motor «Nativo» le pasa el trabajo
   entero, sin modelo ni remuestreo de este lado:
     separarStems({ canales: [L, R], sr, stems: ['drums', …],
                    progreso(f), cancelado() })
       → Promise<{ drums: [L, R], bass: [L, R], … }>   (a `sr`, mismo largo)
   `stems` son las claves de STEMS; lo que no se pida puede no venir. Es el
   sitio por donde un Demucs nativo —demucs-rs con Metal, por ejemplo— entra
   sin tocar nada más.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dmxEspectro, dmxIspecCanal, dmxRemuestrear, dmxCargarOrt, dmxCache, dmxGuardadoEn, dmxModelo, dmxBajar, dmxMotor, dmxSeparar, dmxTramo, stemsAlArreglo, separarStemsDialogo, separarDialogo });
Object.defineProperties(globalThis, { STEMS: { get: () => STEMS, enumerable: true, configurable: true }, DMX: { get: () => DMX, enumerable: true, configurable: true }, DMX_SES: { get: () => DMX_SES, set: v => { DMX_SES = v; }, enumerable: true, configurable: true }, DMX_EN_MARCHA: { get: () => DMX_EN_MARCHA, set: v => { DMX_EN_MARCHA = v; }, enumerable: true, configurable: true }, DMX_CANCELAR: { get: () => DMX_CANCELAR, set: v => { DMX_CANCELAR = v; }, enumerable: true, configurable: true }, DMX_DISCO: { get: () => DMX_DISCO, set: v => { DMX_DISCO = v; }, enumerable: true, configurable: true }, DMX_CANCELADO: { get: () => DMX_CANCELADO, enumerable: true, configurable: true }, dmxModeloGuardado: { get: () => dmxModeloGuardado, enumerable: true, configurable: true }, dmxEsOnnx: { get: () => dmxEsOnnx, enumerable: true, configurable: true }, separarStems: { get: () => separarStems, set: v => { separarStems = v; }, enumerable: true, configurable: true }, DMX_NOMBRE: { get: () => DMX_NOMBRE, enumerable: true, configurable: true } });
const STEMS = [
  { k: 'drums', n: 'Batería', col: 5 }, { k: 'bass', n: 'Bajo', col: 7 },
  { k: 'other', n: 'Otros', col: 2 }, { k: 'vocals', n: 'Voz', col: 3 }];
const DMX = {
  SR: 44100, N: 343980, FFT: 4096, HOP: 1024, BINS: 2048, FR: 336, SOLAPE: 0.25,
  ORT: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/',
  /* MODELO es la CLAVE de la caché (la URL de siempre); BAJAR, el commit de HUELLAS. */
  MODELO: 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx',
  BAJAR: 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/' + HUELLAS.dmx.rev + '/htdemucs_embedded.onnx',
  GUARDA: 4096,     // muestras de cada borde de segmento que no se usan
  MB: 172, CACHE: 'dawning-modelos',
  MARGEN: 1,        // segundos de más a cada lado del tramo que lee el clip
  ENTERO: 20        // si el archivo sólo tiene esto de más, se separa entero
};
let DMX_ORT = null, DMX_SES = null, DMX_EN_MARCHA = false, DMX_CANCELAR = false, DMX_DISCO = null, DMX_VENT = null;
const DMX_CANCELADO = 'dmx-cancelado';
const dmxNativo = () => !!(window.dawningNativo && typeof window.dawningNativo.separarStems === 'function');

/* ---- el espectro y su inverso: los de demucs-web, con la FFT de la casa ----
   Hann periódica, normalizada por √N a la ida y a la vuelta (`normalized` de
   torch), relleno por reflejo de 3·HOP/2 y luego de FFT/2 —el `center`—, y del
   resultado los fotogramas 2 a 337. El bin de Nyquist no entra en el modelo. */
const dmxVentana = () => DMX_VENT || (DMX_VENT = Float64Array.from({ length: DMX.FFT }, (_, i) => 0.5 * (1 - Math.cos(2 * Math.PI * i / DMX.FFT))));
function dmxReflejo(x, a, b) {
  const n = x.length, o = new Float32Array(a + n + b);
  for (let i = 0; i < a; i++) o[i] = x[Math.min(a - i, n - 1)];
  o.set(x, a);
  for (let i = 0; i < b; i++) o[a + n + i] = x[Math.max(0, n - 2 - i)];
  return o;
}
function dmxStftCanal(x, dst, oRe, oIm, N = DMX.N) {
  const { FFT, HOP, BINS } = DMX, FR = Math.ceil(N / HOP);
  const pad = (HOP >> 1) * 3, padR = pad + Math.ceil(N / HOP) * HOP - N;
  const a = dmxReflejo(dmxReflejo(x, pad, padR), FFT / 2, FFT / 2);
  const w = dmxVentana(), esc = 1 / Math.sqrt(FFT);
  const re = new Float64Array(FFT), im = new Float64Array(FFT);
  for (let f = 0; f < FR; f++) {
    const s = (f + 2) * HOP;
    for (let i = 0; i < FFT; i++) { re[i] = a[s + i] * w[i]; im[i] = 0; }
    fft(re, im, false);
    for (let b = 0; b < BINS; b++) { dst[oRe + b * FR + f] = re[b] * esc; dst[oIm + b * FR + f] = im[b] * esc; }
  }
}
/* [1, 4, BINS, FR]: L real, L imaginaria, R real, R imaginaria. `N` es el
   largo del segmento: el de HTDemucs si no se dice (Separar baterías pasa el
   suyo), y FR, los fotogramas que le tocan. */
function dmxEspectro(L, R, N = DMX.N) {
  const BF = DMX.BINS * Math.ceil(N / DMX.HOP), s = new Float32Array(4 * BF);
  dmxStftCanal(L, s, 0, BF, N); dmxStftCanal(R, s, 2 * BF, 3 * BF, N);
  return s;
}
/* Un canal de un stem de la rama de frecuencia, de vuelta al tiempo. `d` es la
   salida entera; `oRe`/`oIm` dónde empiezan su parte real e imaginaria. Los
   dos fotogramas de cada lado que el modelo no devuelve van a cero pero suman
   su ventana, como en torch. */
function dmxIspecCanal(d, oRe, oIm, N = DMX.N) {
  const { FFT, HOP, BINS } = DMX, FR = Math.ceil(N / HOP);
  const nf = FR + 4, largo = (nf - 1) * HOP + FFT;
  const out = new Float64Array(largo), ws = new Float64Array(largo);
  const w = dmxVentana(), esc = Math.sqrt(FFT);
  const re = new Float64Array(FFT), im = new Float64Array(FFT);
  for (let k = 0; k < nf; k++) {
    const f = k - 2, s = k * HOP;
    if (f >= 0 && f < FR) {
      re.fill(0); im.fill(0);
      for (let b = 0; b < BINS; b++) { re[b] = d[oRe + b * FR + f]; im[b] = d[oIm + b * FR + f]; }
      for (let b = 1; b < BINS; b++) { re[FFT - b] = re[b]; im[FFT - b] = -im[b]; }
      fft(re, im, true);
      for (let i = 0; i < FFT; i++) out[s + i] += re[i] * w[i] * esc;
    }
    for (let i = 0; i < FFT; i++) ws[s + i] += w[i] * w[i];
  }
  const o0 = FFT / 2 + (HOP >> 1) * 3, r = new Float32Array(N);
  for (let i = 0; i < N; i++) { const q = ws[o0 + i]; r[i] = q > 1e-8 ? out[o0 + i] / q : out[o0 + i]; }
  return r;
}

/* ---- remuestrear con el conversor del navegador ---- */
function dmxWav(ch, sr) {
  const n = ch[0].length, nc = ch.length, ab = new ArrayBuffer(44 + n * nc * 4), v = new DataView(ab);
  const W = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  W(0, 'RIFF'); v.setUint32(4, 36 + n * nc * 4, true); W(8, 'WAVE'); W(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, nc, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * nc * 4, true); v.setUint16(32, nc * 4, true); v.setUint16(34, 32, true);
  W(36, 'data'); v.setUint32(40, n * nc * 4, true);
  const f = new Float32Array(ab, 44);
  for (let c = 0; c < nc; c++) { const x = ch[c]; for (let i = 0, j = c; i < n; i++, j += nc) f[j] = x[i]; }
  return ab;
}
async function dmxRemuestrear(ch, de, a, largo) {
  if (de === a) return ch;
  const b = await new OfflineAudioContext(ch.length, 1, a).decodeAudioData(dmxWav(ch, de));
  return ch.map((_, c) => {
    const x = b.getChannelData(c);
    if (largo == null || x.length === largo) return x;
    const o = new Float32Array(largo); o.set(x.subarray(0, largo)); return o;
  });
}

/* ---- ONNX Runtime y el modelo ---- */
function dmxCargarOrt() {
  if (window.ort && window.ort.InferenceSession) return Promise.resolve(window.ort);
  /* El código, el .mjs y el .wasm, comprobados y desde un Blob (LO QUE SE DESCARGA). */
  const sinRed = () => new Error(T('No se pudo cargar ONNX Runtime de cdn.jsdelivr.net: la primera vez hace falta conexión'));
  return DMX_ORT || (DMX_ORT = (async () => {
    let js, mjs, wasm;
    try {
      [js, mjs, wasm] = await Promise.all(['ort.min.js', ORT_MJS, ORT_WASM].map(f => traerConHuella(DMX.ORT + f, HUELLAS.ort[f], f)));
    } catch (e) { DMX_ORT = null; throw e; }
    if (!js || !mjs || !wasm) { DMX_ORT = null; throw sinRed(); }
    await new Promise((ok, ko) => {
      const s = document.createElement('script'), u = urlDeBytes(js);
      s.src = u;
      s.onload = () => { URL.revokeObjectURL(u); ok(); };
      s.onerror = () => { URL.revokeObjectURL(u); DMX_ORT = null; s.remove(); ko(sinRed()); };
      document.head.appendChild(s);
    });
    /* Los dos por Blob, y no el .wasm por `wasmBinary`: con el .mjs en un Blob y
       `wasmBinary`, la sesión no llega a crearse nunca (medido, 15-nov-2026). */
    window.ort.env.wasm.wasmPaths = { mjs: urlDeBytes(mjs), wasm: urlDeBytes(wasm, 'application/wasm') };
    return window.ort;
  })());
}
async function dmxCache() {
  try { return window.caches ? await caches.open(DMX.CACHE) : null; } catch (e) { return null; }
}
const dmxModeloGuardado = () => dmxGuardadoEn(DMX.MODELO, DMX_DISCO);
async function dmxGuardadoEn(url, disco) {
  if (disco) return 'disco';
  const c = await dmxCache(); if (!c) return 'sin-cache';
  try { return (await c.match(url)) ? 'cache' : 'falta'; } catch (e) { return 'sin-cache'; }
}
/* Un ONNX es un ModelProto de protobuf y empieza por su `ir_version`, campo 1
   varint: el byte 0x08. Una página de error de la red no empieza así, y no se
   guarda en la caché. */
const dmxEsOnnx = ab => ab && ab.byteLength > 16 && new Uint8Array(ab)[0] === 0x08;
async function dmxModelo(op) {
  if (DMX_DISCO) return DMX_DISCO;
  return dmxBajar(DMX.MODELO, DMX.MB, op, null, DMX.BAJAR, HUELLAS.dmx.sha);
}
/* Un modelo de la caché `dawning-modelos`, o de Hugging Face la primera vez,
   con su progreso. `preparar(ab)` —Separar baterías lo parchea— corre antes de
   guardarlo, así que lo que queda en la caché ya está listo. */
/* `url` es la clave de la caché; `bajar`, de dónde se baja, y `sha`, su huella
   (LO QUE SE DESCARGA): se mira sobre lo que llega, antes de `preparar`. */
async function dmxBajar(url, mb, op, preparar, bajar, sha) {
  const c = await dmxCache();
  if (c) {
    try { const r = await c.match(url); if (r) { const ab = await r.arrayBuffer(); if (dmxEsOnnx(ab)) return ab; await c.delete(url); } } catch (e) { globalThis.calla?.(e) }
  }
  op.estado(T('Descargando el modelo…'));
  let r;
  try { r = await fetch(bajar || url); } catch (e) { throw new Error(T('No se pudo descargar el modelo de Hugging Face: cárgalo desde el disco')); }
  if (!r.ok) throw new Error(T('No se pudo descargar el modelo de Hugging Face: cárgalo desde el disco'));
  const total = +r.headers.get('Content-Length') || mb * 1e6;
  const trozos = [], lee = r.body.getReader();
  let n = 0;
  for (;;) {
    if (op.cancelado()) { try { lee.cancel(); } catch (e) { globalThis.calla?.(e) } throw new Error(DMX_CANCELADO); }
    const { done, value } = await lee.read();
    if (done) break;
    trozos.push(value); n += value.length;
    op.barra(Math.min(1, n / total));
    op.estado(T('Descargando el modelo… {n} de {m} MB').replace('{n}', Math.round(n / 1e6)).replace('{m}', Math.round(total / 1e6)));
  }
  const u = new Uint8Array(n); let o = 0;
  for (const t of trozos) { u.set(t, o); o += t.length; }
  if (!dmxEsOnnx(u.buffer)) throw new Error(T('No es un modelo ONNX'));
  if (!sha || await huellaDe(u.buffer) !== sha) throw huellaMal((bajar || url).split('/').pop());
  const ab = preparar ? preparar(u.buffer) : u.buffer;
  if (c) try { await c.put(url, new Response(ab.slice(0), { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { globalThis.calla?.(e) }
  return ab;
}
async function dmxModeloDesdeDisco(f) {
  const ab = await f.arrayBuffer();
  if (!dmxEsOnnx(ab)) throw new Error(T('No es un modelo ONNX'));
  if (DMX_SES) { try { DMX_SES.s.release(); } catch (e) { globalThis.calla?.(e) } DMX_SES = null; }
  const c = await dmxCache();
  if (c) { try { await c.put(DMX.MODELO, new Response(ab.slice(0))); DMX_DISCO = null; return 'cache'; } catch (e) { globalThis.calla?.(e) } }
  DMX_DISCO = ab; return 'disco';
}
/* Una sesión por motor, y sólo una viva: son 172 MB de pesos en la GPU. */
async function dmxSesion(motor, op) {
  if (DMX_SES && DMX_SES.motor === motor) return DMX_SES.s;
  if (DMX_SES) { try { DMX_SES.s.release(); } catch (e) { globalThis.calla?.(e) } DMX_SES = null; }
  dbsSoltar();   // la de Separar baterías: una sola viva entre las dos
  op.estado(T('Cargando ONNX Runtime…'));
  const ort = await dmxCargarOrt();
  /* Los hilos de WebAssembly piden SharedArrayBuffer, y eso pide que la página
     esté aislada (COOP/COEP); `python3 -m http.server` no lo hace. Sin
     aislamiento, un hilo: va igual, más despacio. */
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const ab = await dmxModelo(op);
  op.estado(T('Preparando el modelo…')); op.barra(0);
  let s;
  try {
    s = await ort.InferenceSession.create(ab, { executionProviders: motor === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm'], graphOptimizationLevel: 'basic' });
  } catch (e) {
    /* Si lo guardado no abre, se olvida: la próxima vez se vuelve a bajar. */
    if (!DMX_DISCO) { const c = await dmxCache(); if (c) try { await c.delete(DMX.MODELO); } catch (x) { globalThis.calla?.(x) } }
    throw new Error(T('El modelo no se pudo abrir: ') + (e.message || e));
  }
  DMX_SES = { motor, s };
  return s;
}
async function dmxMotor(m) {
  if (m === 'nativo' && !dmxNativo()) throw new Error(T('No hay motor nativo: DAWning no corre dentro de una aplicación que lo ofrezca'));
  if (m !== 'auto') return m;
  if (dmxNativo()) return 'nativo';
  try { if (navigator.gpu && await navigator.gpu.requestAdapter()) return 'webgpu'; } catch (e) { globalThis.calla?.(e) }
  return 'wasm';
}

/* ---- el bucle: segmentos de 7,8 s con un 25 % de solape ---- */
/* `M` dice qué modelo: el largo de su segmento, su lista de stems en el orden
   de sus salidas y qué decir si no devuelve lo que debe. Sin él, HTDemucs. */
const DMX_M = { N: DMX.N, lista: STEMS, err: 'El modelo no devuelve lo que devuelve HTDemucs' };
async function dmxSeparar(L0, R0, ses, stems, op, M = DMX_M) {
  const { BINS, GUARDA: G } = DMX, N = M.N, FR = Math.ceil(N / DMX.HOP), BF = BINS * FR, n0 = L0.length, n = n0 + 2 * G, ort = window.ort;
  const L = new Float32Array(n), R = new Float32Array(n);
  L.set(L0, G); R.set(R0, G);
  const S = Math.round(N * (1 - DMX.SOLAPE)), O = N - S, RAMPA = O - 2 * G;
  const nSeg = n <= N ? 1 : Math.ceil((n - N) / S) + 1;
  /* peso de la muestra `i` del segmento `g`: cero en la guarda, rampa en el
     resto del solape; la de salida y la de entrada del siguiente suman 1 */
  const pesoEn = (g, i) => Math.min(
    g > 0 ? clamp((i - G + 0.5) / RAMPA, 0, 1) : 1,
    g < nSeg - 1 ? clamp((N - G - i - 0.5) / RAMPA, 0, 1) : 1);
  const quiero = M.lista.map((s, t) => [s.k, t]).filter(([k]) => stems.includes(k));
  const sal = {}; quiero.forEach(([k]) => sal[k] = [new Float32Array(n), new Float32Array(n)]);
  const peso = new Float32Array(n);
  for (let g = 0; g < nSeg; g++) {
    if (op.cancelado()) throw new Error(DMX_CANCELADO);
    const a = g * S, m = Math.min(N, n - a);
    const sl = new Float32Array(N), sr = new Float32Array(N), mezcla = new Float32Array(2 * N);
    sl.set(L.subarray(a, a + m)); sr.set(R.subarray(a, a + m));
    mezcla.set(sl, 0); mezcla.set(sr, N);
    const espec = dmxEspectro(sl, sr, N);
    const ins = ses.inputNames;
    const res = await ses.run({
      [ins[0]]: new ort.Tensor('float32', mezcla, [1, 2, N]),
      [ins[1]]: new ort.Tensor('float32', espec, [1, 4, BINS, FR])
    });
    /* Las salidas se reconocen por su forma, no por su nombre: [1,4,2,N] es la
       rama de tiempo y [1,4,4,BINS,FR] la de frecuencia. */
    let tiempo = null, frec = null;
    for (const k of ses.outputNames) {
      const x = res[k], d = x.dims;
      if (d.length === 4 && d[2] === 2) tiempo = x.data;
      else if (d.length === 5 && d[2] === 4) frec = x.data;
    }
    if (!tiempo) throw new Error(T(M.err));
    const w = new Float32Array(m);
    for (let i = 0; i < m; i++) { w[i] = pesoEn(g, i); peso[a + i] += w[i]; }
    for (const [k, t] of quiero) {
      for (let ch = 0; ch < 2; ch++) {
        const y = frec ? dmxIspecCanal(frec, (t * 4 + ch * 2) * BF, (t * 4 + ch * 2 + 1) * BF, N) : null;
        const ot = (t * 2 + ch) * N, dst = sal[k][ch];
        for (let i = 0; i < m; i++) if (w[i]) dst[a + i] += (tiempo[ot + i] + (y ? y[i] : 0)) * w[i];
      }
    }
    Object.values(res).forEach(x => { try { x.dispose && x.dispose(); } catch (e) { globalThis.calla?.(e) } });
    op.barra((g + 1) / nSeg);
    op.estado(T('Separando… segmento {n} de {m}').replace('{n}', g + 1).replace('{m}', nSeg));
    await new Promise(z => setTimeout(z, 0));
  }
  const out = {};
  for (const [k] of quiero) out[k] = sal[k].map(x => {
    const o = new Float32Array(n0);
    for (let i = 0; i < n0; i++) { const q = peso[G + i]; o[i] = q > 0 ? x[G + i] / q : 0; }
    return o;
  });
  return out;
}

/* ---- qué tramo del archivo lee el clip, en segundos ---- */
function dmxTramo(c, buf) {
  const dur = buf.length / buf.sampleRate;
  const speed = (P.bpm || 120) / (c.clipBpm || P.bpm || 120), rep = bucCont(c);
  const pts = warpAnclas(c, rep, speed);
  const s = pts.map(p => p.s).concat([warpInterp(pts, 0, speed), warpInterp(pts, rep, speed)]);
  let s0 = Math.max(0, Math.min(...s) - DMX.MARGEN), s1 = Math.min(dur, Math.max(...s) + DMX.MARGEN);
  if (dur - (s1 - s0) <= DMX.ENTERO) { s0 = 0; s1 = dur; }
  return [s0, s1];
}

/* Separa el clip `c` y devuelve los stems a la frecuencia de su archivo, y
   desde qué segundo del archivo empiezan. */
async function separarStems(c, op) {
  const buf = BUFFERS.get(c.bufId);
  if (!buf) throw new Error(T('El clip no tiene audio cargado'));
  const sr = buf.sampleRate, [s0, s1] = dmxTramo(c, buf);
  const i0 = Math.floor(s0 * sr), i1 = Math.min(buf.length, Math.ceil(s1 * sr)), n = i1 - i0;
  let L, R;
  if (buf.disco) {
    /* Del disco: sólo el tramo que se separa. */
    const ch = await clipDiscoLeer(buf.disco, i0, i1);
    L = ch[0]; R = ch.length > 1 ? ch[1] : L.slice();
  } else {
    L = buf.getChannelData(0).slice(i0, i1);
    R = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice(i0, i1) : L.slice();
  }
  const motor = await dmxMotor(op.motor);
  let res;
  if (motor === 'nativo') {
    op.estado(T('Separando con el motor nativo…'));
    res = await window.dawningNativo.separarStems({ canales: [L, R], sr, stems: op.stems.slice(), progreso: f => op.barra(f), cancelado: () => op.cancelado() });
    if (op.cancelado()) throw new Error(DMX_CANCELADO);
  } else {
    const ses = await dmxSesion(motor, op);
    op.estado(T('Separando…')); op.barra(0);
    const ent = await dmxRemuestrear([L, R], sr, DMX.SR);
    const sal = await dmxSeparar(ent[0], ent[1], ses, op.stems, op);
    res = {};
    for (const k of op.stems) res[k] = await dmxRemuestrear(sal[k], DMX.SR, sr, n);
  }
  const out = {};
  for (const k of op.stems) {
    const x = res[k]; if (!x) continue;
    out[k] = [0, 1].map(ch => { const y = x[ch] || x[0], o = new Float32Array(n); o.set(y.subarray(0, n)); return o; });
  }
  return { stems: out, s0: i0 / sr, sr, motor };
}

/* Los stems al arreglo: una pista de audio por stem, debajo de la del clip,
   con una copia del clip que lee su audio. El original se silencia. */
function stemsAlArreglo(t, c, r, lista = STEMS) {
  H.push();
  const base = BUFNAMES.get(c.bufId) || c.name || t.name;
  const i = P.tracks.indexOf(t);
  const nuevos = [];
  lista.filter(s => r.stems[s.k]).forEach((s, j) => {
    const [l, rr] = r.stems[s.k];
    const b = ctx.createBuffer(2, l.length, r.sr);
    b.copyToChannel(l, 0); b.copyToChannel(rr, 1);
    const id = addBuffer(b, base + ' · ' + T(s.n));
    const p = newTrack('audio', t.name + ' · ' + T(s.n), s.col);
    p.dest = t.dest; p.out = t.out;
    const n = JSON.parse(JSON.stringify(c));
    delete n.tomas; delete n.toma; delete n.grupoTomas; delete n.grupo;
    n.id = uid('c'); n.bufId = id; n.mute = false;
    n.name = (c.name || t.name) + ' · ' + T(s.n);
    n.offset = Math.max(0, (c.offset || 0) - r.s0);
    if (n.marks) n.marks = n.marks.map(x => ({ b: x.b, s: +(x.s - r.s0).toFixed(9) }));
    /* Una batería —el stem de batería de Separar stems, o cualquier pieza de
       Separar baterías— queda en PERCUSIVO, el motor de fluxing de las
       baterías, si el clip no llevaba el flux puesto: al encenderlo, cada
       golpe entero y a su velocidad. Con el flux puesto se queda con el motor
       del clip, para que los stems sumen lo que sonaba. */
    if ((s.k === 'drums' || lista !== STEMS) && !c.warp) n.algo = 'pc';
    p.clips.push(n);
    P.tracks.splice(i + 1 + j, 0, p);
    nuevos.push(n.id);
  });
  c.mute = true;
  setSelection(nuevos, nuevos[0]);
  E.rebuild(); renderAll();
  return nuevos.length;
}

/* El diálogo de Separar stems, y el de Separar baterías con su ficha (`DBS_K`):
   qué lista, dónde se recuerda lo elegido, qué modelo y con qué se separa. */
const DMX_K = {
  titulo: 'Separar stems', lista: STEMS, llave: 'dawning.stems', llaveMotor: 'dawning.stemsMotor',
  etiqueta: 'Stems', hint: 'Cada uno sale en una pista nueva, debajo de ésta',
  hintMotor: 'WebGPU usa la tarjeta gráfica; sin ella, la CPU',
  modelo: () => 'HTDemucs, ' + DMX.MB + ' MB', nativo: () => dmxNativo(),
  guardado: () => dmxModeloGuardado(), desdeDisco: f => dmxModeloDesdeDisco(f), separar: (c, op) => separarStems(c, op),
  aviso: null, ninguno: 'Elige al menos un stem', seFue: 'El clip ya no está: los stems no se añaden',
  hecho: '{n} stems de «{x}» en {s} s · {m}'
};
function separarStemsDialogo(t, c) { separarDialogo(t, c, DMX_K); }
function separarDialogo(t, c, K) {
  if (DMX_EN_MARCHA) { toast('Ya hay una separación en marcha'); return; }
  let elegidos = null, motorG = 'auto';
  try { elegidos = JSON.parse(localStorage.getItem(K.llave) || 'null'); motorG = localStorage.getItem(K.llaveMotor) || 'auto'; } catch (e) { globalThis.calla?.(e) }
  if (!Array.isArray(elegidos) || !elegidos.length) elegidos = K.lista.map(s => s.k);
  const nat = K.nativo();
  const m = modal(K.titulo, `
    ${K.aviso ? `<div class="note-box">${K.aviso}</div>` : ''}
    <div class="frow"><label>${K.etiqueta}<div class="hint">${K.hint}</div></label>
      <div id="dmxStems">${K.lista.map(s => `<button class="pill${elegidos.includes(s.k) ? ' on' : ''}" data-k="${s.k}">${s.n}</button>`).join(' ')}</div></div>
    <div class="frow"><label>Motor<div class="hint">${K.hintMotor}</div></label>
      <select class="num" id="dmxMotor" style="width:260px">
        <option value="auto">${T('Automático')}</option>
        ${nat ? `<option value="nativo">${T('Nativo (aplicación)')}</option>` : ''}
        <option value="webgpu">WebGPU</option>
        <option value="wasm">${T('CPU (WebAssembly)')}</option>
      </select></div>
    <div class="frow"><label>Modelo<div class="hint">${K.modelo()}</div></label>
      <span id="dmxModelo" style="flex:1">…</span>
      <button class="pill" id="dmxDisco">Cargar desde el disco…</button></div>
    <div class="note-box" id="dmxEstado">El clip queda silenciado, no borrado, y todo se deshace en un paso.</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden;margin-top:-6px">
      <div id="dmxBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div>
    </div>
  `, [['Cancelar', () => { DMX_CANCELAR = true; estado(T('Cancelando…')); }, false, 'dmxCancelar'],
    ['Separar', () => lanzar(), true, 'dmxLanzar']]);
  const estado = x => { const e = $('#dmxEstado'); if (e) e.textContent = x; };
  const barra = f => { const e = $('#dmxBarra'); if (e) e.style.width = clamp(f, 0, 1) * 100 + '%'; };
  const sel = m.querySelector('#dmxMotor');
  sel.value = [...sel.options].some(o => o.value === motorG) ? motorG : 'auto';
  m.querySelectorAll('#dmxStems button').forEach(b => {
    b.setAttribute('aria-pressed', b.classList.contains('on'));
    b.onclick = () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); };
  });
  { const bx = m.querySelector('#dmxCancelar'); if (bx) bx.style.display = 'none'; }
  const pintarModelo = async () => {
    const e = m.querySelector('#dmxModelo'); if (!e) return;
    const q = await K.guardado();
    e.textContent = T({
      cache: 'Guardado en este navegador',
      disco: 'Cargado desde el disco para esta sesión',
      falta: 'Se descarga de Hugging Face la primera vez y se queda guardado',
      'sin-cache': 'Este navegador no lo puede guardar: se descarga en cada sesión'
    }[q]);
  };
  pintarModelo();
  m.querySelector('#dmxDisco').onclick = () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.onnx';
    f.onchange = async () => {
      if (!f.files[0]) return;
      try { await K.desdeDisco(f.files[0]); pintarModelo(); estado(T('Modelo cargado')); }
      catch (e) { estado(e.message); }
    };
    f.click();
  };
  async function lanzar() {
    if (DMX_EN_MARCHA) return;
    const stems = [...m.querySelectorAll('#dmxStems button.on')].map(b => b.dataset.k);
    if (!stems.length) { estado(T(K.ninguno)); return; }
    const motor = sel.value;
    try { localStorage.setItem(K.llave, JSON.stringify(stems)); localStorage.setItem(K.llaveMotor, motor); } catch (e) { globalThis.calla?.(e) }
    DMX_EN_MARCHA = true; DMX_CANCELAR = false;
    const bl = $('#dmxLanzar'), bc = $('#dmxCancelar');
    if (bl) bl.disabled = true; if (bc) bc.style.display = '';
    const t0 = performance.now();
    try {
      const r = await K.separar(c, { motor, stems, estado, barra, cancelado: () => DMX_CANCELAR });
      /* La pista o el clip pueden haberse ido mientras tanto. */
      const sigue = P.tracks.find(x => x.clips.includes(c));
      if (!sigue) { toast(K.seFue, 6000); return; }
      const n = stemsAlArreglo(sigue, c, r, K.lista);
      if ($('#dmxEstado')) closeModal();
      toast(T(K.hecho).replace('{n}', n).replace('{x}', c.name || sigue.name)
        .replace('{s}', ((performance.now() - t0) / 1000).toFixed(1)).replace('{m}', T(DMX_NOMBRE[r.motor] || r.motor)), 7000);
    } catch (e) {
      if (e.message === DMX_CANCELADO) { estado(T('Cancelado')); barra(0); }
      else { estado(e.message || String(e)); toast(T('No se pudo separar: ') + (e.message || e), 7000); }
    } finally {
      DMX_EN_MARCHA = false; DMX_CANCELAR = false;
      const bl2 = $('#dmxLanzar'), bc2 = $('#dmxCancelar');
      if (bl2) bl2.disabled = false; if (bc2) bc2.style.display = 'none';
    }
  }
}
const DMX_NOMBRE = { nativo: 'motor nativo', webgpu: 'WebGPU', wasm: 'CPU' };

})(); // ── fin de los nombres propios
