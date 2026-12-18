/* ============================ LOOPAI ============================
   Un loop de audio a partir de una frase, generado en el propio navegador con
   Stable Audio y colocado en la pista con el tempo y la tónica del proyecto.
   Pedido por Lord Labsubs el 9-oct-2026: «integrar alguna herramienta IA que
   me permita promptear loops y que DAWning las aplique». Eligió que corra en
   el navegador —con el hueco para un motor nativo cuando DAWning viva dentro
   de Electron—, que sea un dispositivo que se inserta en una pista y que al
   pedir tenga en cuenta las BPM y la escala globales; y que viva en una
   familia nueva, GENERADORES, porque no procesa la señal ni mueve mandos:
   crea material.

   EL MODELO. Stable Audio 3 Small Music de Stability AI (459 M de parámetros,
   entrenado con música con licencia; Stability AI Community License, y el
   codificador T5Gemma con los Gemma Terms of Use), en la exportación ONNX q4
   de lsb: 683 MB que se bajan de Hugging Face la primera vez y se quedan en la
   Cache Storage `dawning-modelos`, la misma de Separar stems. Lo ejecuta ONNX
   Runtime Web en un Worker (`laiwk`, el quinto `<script>` del archivo): WebGPU
   si hay tarjeta, WebAssembly si no. Medido en un Mac con WebGPU: 9,7 s de
   audio en 3,5 s, 340 ms por paso, cero tareas largas en el hilo principal.
   Todo lo de alrededor del modelo —el tokenizador, el condicionamiento, el
   muestreador y el análisis— está aquí, transcrito de la página de medida
   (`loopai/medida.html`), que es donde se comprobó contra los grafos de verdad.

   LA PETICIÓN se hace con el tempo del mapa donde va a caer el clip y la
   tonalidad del proyecto (`P.key`), escritos en el prompt en inglés —«124
   BPM, D minor»—: el modelo sólo entiende inglés. Se piden los compases más
   UNO de margen, que es lo que deja recortar desde el primer pulso.

   LO QUE SE HACE CON LO QUE SALE, medido el 9-oct-2026 con el modelo de verdad:
   · el TEMPO lo sigue a un 1 % o menos cuando hay golpes que lo marquen —una
     batería pedida a 124 salió a 125,08—, y eso no basta para encajar en la
     rejilla (son 70 ms de deriva en cuatro compases). Así que se MIDE por
     rejillas y el clip sale con flux del tempo medido al del proyecto. Con
     pads o ecos no hay pulso que medir y se da por bueno el pedido;
   · el bucle empieza en el PRIMER PULSO medido —288 ms tarde en aquella
     batería— y dura los compases pedidos;
   · la ESCALA no la sigue: unos acordes pedidos en Re menor salieron en Fa#
     menor y un pad en Sol menor, con la tonalidad estimada sin lugar a dudas.
     La escala no se puede imponer después, pero la TÓNICA sí: el clip se
     transporta lo que lleva su tónica a la del proyecto —a la relativa si una
     es mayor y la otra menor—, si con eso cae más dentro de la escala
     (TRANSPORTAR, que se puede quitar). En Cromática no hay nada que corregir;
   · el NIVEL sale caliente —tres de cuatro picos por encima de 0 dBFS—: la
     ganancia del clip lo deja a −1 dBFS de pico.

   ESCUCHAR Y VOLCAR (10-oct-2026). Lo generado no se coloca solo: suena con
   la canción, por la pista y al tempo y el tono del proyecto, y se vuelca
   con VOLCAR —en el arreglo, en el primer compás libre desde el cabezal; en
   el Lanzador, en un hueco, sin dejar de sonar—. Ver «ESCUCHAR Y VOLCAR»,
   más abajo.

   LO QUE SE GUARDA. Sólo el audio que se vuelca, como cualquier audio
   grabado, con el prompt, la semilla y los tempos en `c.loopai`. El modelo no
   es del proyecto: es del navegador.

   EL HUECO PARA ELECTRON. Si DAWning corre dentro de una aplicación que expone
   `window.dawningNativo.generarLoop`, el motor «Nativo» le pasa la petición
   entera y Automático lo prefiere:
     generarLoop({ prompt, segundos, semilla, pasos, progreso(f), cancelado() })
       → Promise<{ canales: [L, R], sr }>
   El análisis y la colocación son los mismos: el Worker los hace sin modelo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { laiTL, huellaDe, huellaMal, traerConHuella, laiWorker, laiReiniciar, laiModeloGuardado, laiMotorGuardado, laiMotor, laiMacConocido, laiMacConectar, laiMacHola, laiMacGenerar, laiMacLinea, laiMacInstalador, laiMacPintar, laiMacDialogo, laiEstilos, laiEstiloNombre, laiTextoMaterial, laiMacOrden, laiMaterialMandar, laiMaterialClips, laiMaterialPista, laiLanzClips, laiMaterialLanzador, laiLanzOpciones, laiMaterialArchivos, laiEstEsc, laiEstPintar, laiEstilosDialogo, laiPanelEstilo, laiPista, laiPeticion, laiEstado, laiGenerar, laiCancelar, laiVolcadoVivo, laiSitioLibre, laiVolcar, laiRetono, laiResumen, laiEscuchar, laiPararPrevia, laiPanelPeticion, laiPanelResultado, laiPanelMotor });
Object.defineProperties(globalThis, { HUELLAS: { get: () => HUELLAS, enumerable: true, configurable: true }, ORT_MJS: { get: () => ORT_MJS, enumerable: true, configurable: true }, ORT_WASM: { get: () => ORT_WASM, enumerable: true, configurable: true }, urlDeBytes: { get: () => urlDeBytes, enumerable: true, configurable: true }, LAI: { get: () => LAI, enumerable: true, configurable: true }, LAI_CANCELADO: { get: () => LAI_CANCELADO, enumerable: true, configurable: true }, LAI_ESCALA_EN: { get: () => LAI_ESCALA_EN, enumerable: true, configurable: true }, LAI_NOMBRE_MOTOR: { get: () => LAI_NOMBRE_MOTOR, enumerable: true, configurable: true }, laiNativo: { get: () => laiNativo, enumerable: true, configurable: true }, laiPedir: { get: () => laiPedir, set: v => { laiPedir = v; }, enumerable: true, configurable: true }, LAI_MAC: { get: () => LAI_MAC, enumerable: true, configurable: true }, LAI_MODELO_NOMBRE: { get: () => LAI_MODELO_NOMBRE, enumerable: true, configurable: true }, laiMacVivo: { get: () => laiMacVivo, enumerable: true, configurable: true }, LAI_MAC_VISTO: { get: () => LAI_MAC_VISTO, enumerable: true, configurable: true }, laiGB: { get: () => laiGB, enumerable: true, configurable: true }, LAI_MAC_PESOS: { get: () => LAI_MAC_PESOS, enumerable: true, configurable: true }, LAI_MAC_V_SOLTAR: { get: () => LAI_MAC_V_SOLTAR, enumerable: true, configurable: true }, laiMacPuedeSoltar: { get: () => laiMacPuedeSoltar, enumerable: true, configurable: true }, LAI_EST: { get: () => LAI_EST, enumerable: true, configurable: true }, laiMacConEstilos: { get: () => laiMacConEstilos, enumerable: true, configurable: true }, LAI_SILENCIO: { get: () => LAI_SILENCIO, enumerable: true, configurable: true }, LAI_MAX_ARCHIVO: { get: () => LAI_MAX_ARCHIVO, enumerable: true, configurable: true }, laiRms: { get: () => laiRms, enumerable: true, configurable: true }, LAI_CAND: { get: () => LAI_CAND, enumerable: true, configurable: true }, laiEsCandidato: { get: () => laiEsCandidato, enumerable: true, configurable: true }, LAI_PREVIA: { get: () => LAI_PREVIA, enumerable: true, configurable: true }, laiSuena: { get: () => laiSuena, enumerable: true, configurable: true }, LAI_DEF: { get: () => LAI_DEF, enumerable: true, configurable: true } });
/* ============================================================================
   LO QUE SE DESCARGA, FIJADO Y COMPROBADO (15-nov-2026, de una auditoría de fuera)
   DAWning baja de fuera dos cosas: modelos de Hugging Face y el código de ONNX
   Runtime y de tokenizers de cdn.jsdelivr.net. Antes los modelos se pedían a
   `resolve/main`, así que si el autor subía otra cosa DAWning se la quedaba sin
   enterarse —en el mejor caso, un modelo que no abre; en el peor, otro—, y el
   código del CDN, fijado a su versión, se ejecutaba sin mirar qué llegaba.
   Ahora cada archivo se baja de un COMMIT fijo y se compara con su SHA-256
   ANTES de usarlo o guardarlo; si no casa, no se usa, no se guarda y se dice
   (`huellaMal`). El código del CDN se carga desde un Blob hecho con los bytes
   comprobados, y ONNX Runtime recibe su .mjs y su .wasm ya comprobados
   (`wasmPaths.mjs` y `wasmPaths.wasm`, los dos Blob): si no, los pedía él a la red.
   La CLAVE de la caché `dawning-modelos` sigue siendo la URL de `main` de
   antes: lo ya bajado se usa sin volver a bajarlo. Lo de la caché no se vuelve
   a comprobar (no es contra lo que protege esto, y costaría segundos cada vez);
   lo cargado desde el disco, tampoco: es lo que el usuario elige.
   De dónde salen: las de Hugging Face, de su API (`/api/models/<repo>?blobs=true`,
   el sha256 de LFS de cada archivo, que es el del contenido) o, en los JSON
   pequeños, calculadas del archivo en ese commit; las del CDN, de los tarballs
   de npm, comprobadas iguales byte a byte a lo que sirve jsdelivr. Medido el
   15-nov-2026: `main` era ese commit en los tres repositorios, y el sha256 de
   DrumSep, el que se apuntó al bajarlo el 17-oct-2026. Para cambiar de
   versión: otro commit y otras huellas, juntos.
   ========================================================================== */
const HUELLAS = {
  ort: {
    'ort.min.js': '924e4fcdfdf69acccff3d024d6e1ad3f41ca858d27fc4dd59fc4927dd933e7db',
    'ort.min.mjs': '6b5a8b428dbf72320d0328a92b95f5c94ac55b56534d9d0e368fa370dd7125f8',
    'ort-wasm-simd-threaded.jsep.mjs': '1cbcba8f2c769c1eecbab66a1b1e55ef11704515bf4306373e3db3c37cf6dcd8',
    'ort-wasm-simd-threaded.jsep.wasm': 'b45970d0632383a057c27ca5b660b216f8e00c17cf8db9f6207b5e4abc839368'
  },
  tok: '258e46332101335ce8d95aed7745b19ac3b46d37f3e159a89cf894c2ea9b1d3a',
  lai: {
    rev: 'd523962dc41a9c632a4928ff9e02538bb11f1806',
    archivos: {
      'config.json': '32360d056dcd9b0d1636b5f99bed6fe5e8dd0636f4354f9e800e38bf2368e4b9',
      'tokenizer/tokenizer.json': '923de64f4705efd22f6880dc5e6a9b2993de2706a03d0d48773e0173e32a074f',
      'tokenizer/tokenizer_config.json': 'af45141062453724afa6a4e8a9352bd714e3405056693552ff0273769e7b6cf1',
      'onnx/text_encoder_q4.onnx': '8677dd1e78cb0d587323c71228c3cb5cc5665ae859a5a016b3d4d35d9b4c2c00',
      'onnx/text_encoder_q4_chunks.json': 'cae21a64e7605b45888caa8c50ed549e6c914c0e79c5ae7c30a3c2e1e18c853b',
      'onnx/text_encoder_q4_chunk_0.data': 'e0ba3442706d7c667737588bdde18f5ea93c586a7f2b9b5e93cb7aab66fb7a84',
      'onnx/text_encoder_q4_chunk_1.data': 'f625dbba3a64be52803dc1e0271a19b72c3faee9098d7f1c538f1d79ce44b048',
      'onnx/text_encoder_q4_chunk_2.data': 'c201c674073d2d50e0be25813634be7fd80f9d0665de383568e4297c99b482b1',
      'onnx/number_conditioner.onnx': '959b835bca06d6224ff67d13a374adcbb322b85f644ddb1b671618483d4399fc',
      'onnx/number_conditioner_chunks.json': 'd889dcecc6f0c5dcf1f1875ca4d8116f41d0a825d0f02e1013236adc84112716',
      'onnx/dit_q4.onnx': '28bd338559828e59a24a6a53b0c572be812b6b37c01d128805ad52e1182045e5',
      'onnx/dit_q4_chunks.json': 'f980dfc1cdbc150efa2f8b7e2df4f55d692aacfefbf51cf5e7761b16454cffcd',
      'onnx/dit_q4_chunk_0.data': '820a926d7fe530b57858e1f28514e4f73f4b8adace4ea86150af1474ba17e2c4',
      'onnx/dit_q4_chunk_1.data': 'aef2ba5b21b2b075aa4deddd220bdaf3ec62c5d5ec1e0442e289daab8cfc02d8',
      'onnx/dit_q4_chunk_2.data': '7b18d3acd769c1b071768a4da71f9ade71d75ad1ec49cb043ac899867525b06f',
      'onnx/dit_q4_chunk_3.data': '4357e4c777f9f90d7e35e805471b7964e7f220716cab92a0c55d1c300f65c622',
      'onnx/decoder_q4.onnx': 'c096325b7909ec84ada0b403f66e05c10745799f8ae5daee1f2739d6ff9fccaf',
      'onnx/decoder_q4_chunks.json': '2a2849af84f608b24a549a71b0b3e9af524b0c40c454e92e8b394007131a4072',
      'onnx/decoder_q4_chunk_0.data': 'd30ef4db0559ac0cb01d1c92816c6a8fceeb5736194636b3dd8aff2a2c7d2e92'
    }
  },
  dmx: { rev: '92e33df61cfc9eb820272aaa62d2ef6dcf4d950d', sha: 'e5e425c17683f163a472462eb5f5a4ffcd11c31858d57fbd0833b012d8b88077' },
  dbs: { rev: 'f510fb1dbdd968e3218f64e8d7ac1af0fafdb6e2', sha: '313dcb93e0ed60f52280cd20f2145f32110ffa6f450ce157a69846e16642dd5f' }
};
/* Los dos archivos de ONNX Runtime que pide el propio ONNX Runtime: el de JSEP
   (WebGPU y WebAssembly), que es el que cargan `ort.min.js` y `ort.min.mjs`. */
const ORT_MJS = 'ort-wasm-simd-threaded.jsep.mjs', ORT_WASM = 'ort-wasm-simd-threaded.jsep.wasm';
async function huellaDe(ab) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', ab));
  let s = ''; for (const x of h) s += x.toString(16).padStart(2, '0');
  return s;
}
const HUELLA_MAL = 'Lo descargado ({x}) no es lo que espera DAWning: su huella SHA-256 no coincide. No se ha usado ni guardado.';
function huellaMal(nombre) { const e = new Error(T(HUELLA_MAL).replace('{x}', nombre)); e.huella = nombre; return e; }
/* Un archivo de fuera con su huella. Sin red, `null`: quien llama dice lo suyo. */
async function traerConHuella(url, sha, nombre) {
  let ab;
  try { const r = await fetch(url); if (!r.ok) return null; ab = await r.arrayBuffer(); } catch (e) { return null; }
  if (!sha || await huellaDe(ab) !== sha) throw huellaMal(nombre);
  return ab;
}
const urlDeBytes = (ab, tipo) => URL.createObjectURL(new Blob([ab], { type: tipo || 'text/javascript' }));

const LAI = {
  AJ: {
    /* BASE es la CLAVE de la caché (la URL de siempre); BAJAR, de dónde se baja: el commit de HUELLAS. */
    BASE: 'https://huggingface.co/lsb/stable-audio-3-small-music-onnx/resolve/main/',
    BAJAR: 'https://huggingface.co/lsb/stable-audio-3-small-music-onnx/resolve/' + HUELLAS.lai.rev + '/',
    HUELLA: HUELLAS.lai.archivos, HUELLA_ORT: HUELLAS.ort, HUELLA_TOK: HUELLAS.tok, ORT_MJS, ORT_WASM,
    ORT: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/',
    TOK: 'https://cdn.jsdelivr.net/npm/@huggingface/tokenizers@0.2.0/dist/tokenizers.min.mjs',
    CACHE: 'dawning-modelos',
    /* Para las pruebas: un modelo de mentira con el mismo protocolo. */
    simulado: false, simTempo: 0, simTransp: 0, simPads: 0, simPaso: 30
  },
  MB: 683, PASOS: 8,
  w: null, esperas: new Map(), n: 0,
  motor: null,          // con qué motor está cargado el modelo en el Worker
  enMarcha: null,       // { devId, id } de la generación en curso: una a la vez
  cancelar: false,
  est: new Map(),       // devId → { txt, frac, err }
  res: new Map(),       // devId → el último resultado
  modelo: null          // 'cache' | 'falta' | 'sin-cache', la última vez que se miró
};
const LAI_CANCELADO = 'loopai-cancelado';
const LAI_COMPASES = [1, 2, 4, 8];
/* El nombre en inglés de cada escala de `SCALES`, que es lo que entiende el
   modelo. Cromática no tiene: es no pedir ninguna. */
const LAI_ESCALA_EN = {
  'Mayor': 'major', 'Menor natural': 'minor', 'Menor armónica': 'harmonic minor', 'Dórico': 'dorian',
  'Frigio': 'phrygian', 'Frigio dominante': 'phrygian dominant', 'Lidio': 'lydian', 'Mixolidio': 'mixolydian',
  'Locrio': 'locrian', 'Pentatónica menor': 'minor pentatonic', 'Blues': 'blues'
};
/* Puntos de partida: el rótulo se traduce, la frase no, que va al modelo. */
const LAI_EJEMPLOS = [
  ['Batería techno', 'Deep techno drum loop, punchy kick, crisp closed hi-hats, rolling percussion'],
  ['Bajo acid', 'Acid bassline, squelchy 303 synth bass, resonant filter sweeps'],
  ['Pad ambient', 'Warm ambient synth pad, slow evolving chords, lush reverb'],
  ['Arpegio', 'Bright analog synth arpeggio, sixteenth notes, plucky'],
  ['Stabs de dub techno', 'Dub techno chord stabs, deep echo, filtered, hypnotic'],
  ['Percusión flamenca', 'Flamenco percussion loop, palmas handclaps, cajon, rhythmic']
];
const LAI_MOTORES = [['auto', 'Automático'], ['mac', 'Mac (Loop Kreaitor para Mac)'], ['nativo', 'Nativo (aplicación)'], ['webgpu', 'WebGPU'], ['wasm', 'CPU (WebAssembly)']];
const LAI_NOMBRE_MOTOR = { mac: 'Mac', nativo: 'motor nativo', webgpu: 'WebGPU', wasm: 'CPU', simulado: 'simulado' };
const laiNativo = () => !!(window.dawningNativo && typeof window.dawningNativo.generarLoop === 'function');

/* ---- el Worker ---- */
function laiWorker() {
  if (LAI.w) return LAI.w;
  /* La `fft` del bloque compartido va delante del texto del Worker: el croma
     la usa, y una copia escrita dentro se separaría de ésta. */
  const src = fft.toString() + '\n' + document.getElementById('laiwk').textContent;
  const w = obreroDeTexto(src, { type: 'module' });
  w.onmessage = laiMensaje;
  w.onerror = e => {
    const err = new Error(T('El motor de Loop Kreaitor se ha caído: ') + ((e && e.message) || ''));
    LAI.esperas.forEach(x => x.ko(err)); LAI.esperas.clear();
    LAI.w = null; LAI.motor = null;
  };
  w.postMessage({ t: 'ajustes', aj: LAI.AJ });
  LAI.w = w;
  return w;
}
/* Tira el Worker —y con él las sesiones y la memoria de la GPU—. Lo usan
   «Olvidar el modelo» y las pruebas, que cambian `LAI.AJ`. */
function laiReiniciar() {
  if (LAI.w) LAI.w.terminate();
  LAI.w = null; LAI.motor = null;
  LAI.esperas.forEach(x => x.ko(Object.assign(new Error(LAI_CANCELADO), { cancelado: true }))); LAI.esperas.clear();
}
function laiPedir(m, tr) {
  const w = laiWorker();
  return new Promise((ok, ko) => { LAI.esperas.set(m.id || m.t, { ok, ko }); w.postMessage(m, tr || []); });
}
function laiResolver(clave, v, err) {
  const e = LAI.esperas.get(clave); if (!e) return;
  LAI.esperas.delete(clave); err ? e.ko(err) : e.ok(v);
}
function laiMensaje(ev) {
  const m = ev.data, g = LAI.enMarcha;
  if (m.t === 'prog') {
    if (g) laiEstado(g.devId, T('Bajando el modelo… {n} de {m} MB').replace('{n}', Math.round(m.n / 1e6)).replace('{m}', Math.round(m.total / 1e6)), m.n / m.total);
    return;
  }
  if (m.t === 'fase') {
    if (g) laiEstado(g.devId, m.f === 'preparando' ? T('Preparando el modelo en {x}…').replace('{x}', m.motor === 'webgpu' ? 'WebGPU' : T('la CPU')) : T('Bajando el modelo…'), null);
    return;
  }
  if (m.t === 'paso') { if (g) laiEstado(g.devId, T('Generando… paso {i} de {n}').replace('{i}', m.i).replace('{n}', m.n), m.i / m.n); return; }
  if (m.t === 'listo') { laiResolver('cargar', m); return; }
  if (m.t === 'hecho') { laiResolver(m.id, m); return; }
  if (m.t === 'analisis') { laiResolver(m.id, m.a); return; }
  if (m.t === 'olvidado') { laiResolver('olvidar', m); return; }
  if (m.t === 'error') {
    const e = new Error(laiTextoFallo(m)); e.cancelado = m.cancelado;
    laiResolver(m.id || m.de, null, e);
  }
}
/* El Worker manda CÓDIGOS: un texto suyo no pasaría por el diccionario. */
function laiTextoFallo(m) {
  if (m.cancelado) return T('Cancelado');
  const tx = {
    red: 'No se pudo bajar {x} de Hugging Face: ¿hay conexión?',
    http: 'Hugging Face respondió {y} a {x}',
    corto: 'La descarga de {x} llegó cortada',
    'sin-ort': 'No se pudo cargar ONNX Runtime de cdn.jsdelivr.net: la primera vez hace falta conexión',
    'sin-tok': 'No se pudo cargar el tokenizador de cdn.jsdelivr.net: la primera vez hace falta conexión',
    ort: 'ONNX Runtime no pudo abrir {x}: {y}',
    firma: 'El modelo de Hugging Face ha cambiado: {x} no tiene la forma esperada ({y})',
    huella: HUELLA_MAL,
    'no-cargado': 'El modelo no está cargado'
  }[m.codigo];
  return tx ? T(tx).replace('{x}', m.x).replace('{y}', m.y) : (m.msg || T('Error'));
}

/* ---- el modelo y el motor ---- */
/* Si está en la caché, mirado desde aquí y sin Worker: un panel recién abierto
   no tiene por qué levantar ONNX Runtime. Basta con los cuatro manifiestos y el
   tokenizador; un trozo que falte lo vuelve a bajar `traer` sin más. */
async function laiModeloGuardado() {
  let c = null;
  try { c = window.caches ? await caches.open(LAI.AJ.CACHE) : null; } catch (e) { c = null; }
  if (!c) return (LAI.modelo = 'sin-cache');
  const rel = ['tokenizer/tokenizer.json', 'onnx/text_encoder_q4_chunks.json', 'onnx/number_conditioner_chunks.json', 'onnx/dit_q4_chunks.json', 'onnx/decoder_q4_chunks.json'];
  try {
    for (const r of rel) if (!(await c.match(LAI.AJ.BASE + r))) return (LAI.modelo = 'falta');
    return (LAI.modelo = 'cache');
  } catch (e) { return (LAI.modelo = 'sin-cache'); }
}
function laiMotorGuardado() {
  let m = 'auto';
  try { m = localStorage.getItem('dawning.loopaiMotor') || 'auto'; } catch (e) { globalThis.calla?.(e) }
  return LAI_MOTORES.some(x => x[0] === m) ? m : 'auto';
}
/* El motor de verdad. Medium sólo corre fuera del navegador: en la aplicación
   nativa o en Loop Kreaitor para Mac. Con Small, Automático prefiere también el Mac
   —fp16, sin la compresión del navegador, y más rápido— y si no, WebGPU. */
async function laiMotor(m, modelo) {
  if (modelo === 'medium') {
    if (laiNativo()) return 'nativo';
    if (await laiMacConectar(1200)) return 'mac';
    throw new Error(laiTL('Medium corre en Loop Kreaitor para Mac, que no está funcionando en este ordenador: instálalo con «Loop Kreaitor para Mac…»'));
  }
  if (m === 'nativo' && !laiNativo()) throw new Error(T('No hay motor nativo: DAWning no corre dentro de una aplicación que lo ofrezca'));
  if (m === 'mac') { if (await laiMacConectar(1200)) return 'mac'; throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador')); }
  if (m !== 'auto') return m;
  if (laiNativo()) return 'nativo';
  if (laiMacConocido() && await laiMacConectar(600)) return 'mac';
  try { if (navigator.gpu && await navigator.gpu.requestAdapter()) return 'webgpu'; } catch (e) { globalThis.calla?.(e) }
  return 'wasm';
}
async function laiOlvidar() {
  if (LAI.enMarcha) { toast(T('Loop Kreaitor está generando: espera a que acabe')); return; }
  let n = 0;
  try { n = (await laiPedir({ t: 'olvidar' })).n; } catch (e) { globalThis.calla?.(e) }
  laiReiniciar();
  await laiModeloGuardado();
  toast(n ? T('Modelo de Loop Kreaitor borrado de este navegador') : T('No había modelo de Loop Kreaitor guardado'));
}

/* ---- LOOPAI PARA MAC (10-oct-2026) ----
   Lord Labsubs: «me interesa implementar la versión Medium … un pequeño
   programa en el mac … que, cuando se cargue Loop Kreaitor, ofrezca las dos opciones
   —small y medium— y descargue los componentes necesarios según cada uso …
   ¿Sería posible que el propio DAWning cree esa aplicación en el ordenador de
   la persona?». Eligió MLX —el runtime oficial de Stability AI para Apple
   Silicon—, que el instalador lo fabrique DAWning, probarlo él en su Mac y
   hacerlo por fases: ésta es la primera; la segunda, los LoRA.
   EL PROGRAMA (`servidor.py`, dentro del instalador del bloque `laimac`) corre
   Small o Medium en fp16 —sin la cuantización a 4 bits del navegador— con el
   decodificador SAME en fp32, deja el modelo cargado entre generaciones y
   escucha por WebSocket en 127.0.0.1:9912, sólo a orígenes de este ordenador.
   Medido por Stability en un M1 de 8 GB: Medium, 10 s de audio en ~5 s.
   AQUÍ, el cliente: `laiMacConectar` (y lo que el programa dice tener:
   modelos bajados, memoria, versión, en `LAI_MAC.est`), `laiMacGenerar` —la
   misma forma que `window.dawningNativo.generarLoop`, más `modelo` y `fase`;
   si al modelo le faltan pesos, el programa los baja antes, con progreso—,
   `laiMacBajar`, y el diálogo `laiMacDialogo`, que descarga el instalador ya
   rellenado (`laiMacInstalador`). Una página no puede instalar programas: el
   instalador se abre en Terminal con la línea que da el diálogo, y después
   DAWning lo encuentra solo. El análisis, la escucha y el volcado son los de
   siempre: lo que vuelve es audio, como del motor nativo. */
const LAI_MAC = {
  PUERTO: 9912, VERSION: '1.3', COMMIT: 'ed82872dbf6038dc1bf65b80329fcb19fd1de579',
  ws: null, est: null, conectando: null, esperas: new Map(), n: 0, audio: null, mirado: 0, sec: 'instalar'
};
/* FUERA DEL MAC (18-dic-2026, port a Linux, fase 5): el mismo programa, con
   el mismo protocolo y el mismo puerto, pero con Stable Audio 3 en la CPU
   (LiteRT, el runtime de Stability para CPU; `_parches/loopai_cpu/`). En
   Linux el instalador es el bloque `laicpu` (un .sh que deja el programa
   arrancando con systemd --user). Windows tendrá el suyo con el mismo
   programa. Los textos se escriben como en el Mac y `laiTL` cambia «para Mac»,
   «en el Mac»… por el sistema de este ordenador, en los tres idiomas. Para
   probarlo desde el Mac: localStorage['dawning.loopaiSO'] = 'linux'. */
const LAI_SO = (() => {
  let f = '';
  try { f = localStorage.getItem('dawning.loopaiSO') || ''; } catch (e) { globalThis.calla?.(e) }
  if (f === 'mac' || f === 'linux' || f === 'windows') return f;
  const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /Win/i.test(p) ? 'windows' : /Mac|iPhone|iPad|iPod/i.test(p) ? 'mac' : 'linux';
})();
const LAI_FUERA = LAI_SO !== 'mac';
const LAI_SO_NOMBRE = { mac: 'Mac', linux: 'Linux', windows: 'Windows' }[LAI_SO];
const LAI_CPU = {
  COMMIT: '4007b6f2987bcb760626c2b4ae3e3541753984e9',          // Stability-AI/stable-audio-3, optimized/tflite
  BLOQUE: { linux: 'laicpu', windows: 'laicpuwin' }, ARCHIVO: { linux: 'instalar-loopai.sh', windows: 'instalar-loopai.ps1' },
  BYTES: { medium: 2325619288, small: 1197260984 }
};
const LAI_TL = {
  es: [[/\b(para) Mac\b/g, '$1 ' + LAI_SO_NOMBRE], [/ (en el|al) Mac\b/g, ' $1 ordenador'], [/ este Mac\b/g, ' este ordenador']],
  en: [[/\b(for) Mac\b/g, '$1 ' + LAI_SO_NOMBRE], [/ (on|to|in) the Mac\b/g, ' $1 this computer'], [/ this Mac\b/g, ' this computer']],
  ca: [[/\b(per a) Mac\b/g, '$1 ' + LAI_SO_NOMBRE], [/ (al|en el) Mac\b/g, ' a l’ordinador'], [/ aquest Mac\b/g, ' aquest ordinador']]
};
function laiTL(s) {
  const t = T(s);
  if (!LAI_FUERA) return t;
  if (t === 'Mac') return LAI_SO_NOMBRE;
  return (LAI_TL[IDIOMA] || LAI_TL.es).reduce((a, [re, b]) => a.replace(re, b), t);
}
const LAI_MODELO_NOMBRE = { small: 'Small', medium: 'Medium' };
const laiModelo = dev => (+dev.params.mod ? 'medium' : 'small');
const laiMacVivo = () => !!(LAI_MAC.ws && LAI_MAC.ws.readyState === 1 && LAI_MAC.est);
/* ¿Ha estado alguna vez en este ordenador? Sin eso DAWning no lo busca por
   su cuenta: cada intento fallido de un WebSocket deja un error en la consola
   de Chrome, y en un ordenador sin el programa sería uno cada pocos segundos.
   Se le busca entonces sólo cuando se pide: el diálogo, MEDIUM, el motor Mac. */
const LAI_MAC_VISTO = 'dawning.loopaiMac';
function laiMacConocido() { try { return localStorage.getItem(LAI_MAC_VISTO) === '1'; } catch (e) { return false; } }
const laiGB = b => (b / 1e9).toFixed(1).replace('.', IDIOMA === 'en' ? '.' : ',') + ' GB';
/* Conecta si no lo está —una vez a la vez, con un plazo— y dice si hay
   programa. Sin programa no es un error: es lo normal en un ordenador que no
   lo tiene, y no se insiste más que cuando alguien lo pide. */
function laiMacConectar(espera) {
  if (laiMacVivo()) return Promise.resolve(true);
  if (LAI_MAC.conectando) return LAI_MAC.conectando;
  LAI_MAC.mirado = Date.now();
  LAI_MAC.conectando = new Promise(ok => {
    let hecho = false, tm = null, ws = null;
    const fin = v => { if (hecho) return; hecho = true; LAI_MAC.conectando = null; clearTimeout(tm); ok(v); };
    try { ws = new WebSocket('ws://127.0.0.1:' + LAI_MAC.PUERTO); } catch (e) { LAI_MAC.est = null; fin(false); return; }
    ws.binaryType = 'arraybuffer';
    tm = setTimeout(() => { if (!LAI_MAC.est) { try { ws.close(); } catch (e) { globalThis.calla?.(e) } } fin(!!LAI_MAC.est); }, espera || 800);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hola' }));
    ws.onmessage = ev => { laiMacMensaje(ev); if (LAI_MAC.est) fin(true); };
    ws.onerror = () => fin(false);
    ws.onclose = () => {
      if (LAI_MAC.ws === ws) { LAI_MAC.ws = null; LAI_MAC.est = null; LAI_MAC.audio = null; }
      const err = new Error(laiTL('Se ha perdido la conexión con Loop Kreaitor para Mac'));
      LAI_MAC.esperas.forEach(e => e.ko(err)); LAI_MAC.esperas.clear();
      fin(false);
    };
    LAI_MAC.ws = ws;
  });
  return LAI_MAC.conectando;
}
function laiMacHola() { if (laiMacVivo()) LAI_MAC.ws.send(JSON.stringify({ t: 'hola' })); }
function laiMacMensaje(ev) {
  if (ev.data instanceof ArrayBuffer) {
    const a = LAI_MAC.audio; LAI_MAC.audio = null;
    const e = a && LAI_MAC.esperas.get(a.id);
    if (!e) return;
    LAI_MAC.esperas.delete(a.id);
    const f = new Float32Array(ev.data), n = a.n;
    e.ok({ canales: [f.slice(0, n), f.slice(n, 2 * n)], sr: a.sr, ms: a.ms });
    return;
  }
  let m; try { m = JSON.parse(ev.data); } catch (er) { return; }
  if (m.t === 'hola') { LAI_MAC.est = m; try { localStorage.setItem(LAI_MAC_VISTO, '1'); } catch (er) { globalThis.calla?.(er) } return; }
  const e = LAI_MAC.esperas.get(m.id); if (!e) return;
  if (m.t === 'fase' || m.t === 'paso') { if (e.aviso) e.aviso(m); return; }
  if (m.t === 'audio') { LAI_MAC.audio = m; return; }
  if (m.t === 'bajado' || m.t === 'guardado' || m.t === 'hecho' || m.t === 'underfit' || m.t === 'soltado') { LAI_MAC.esperas.delete(m.id); e.ok(m); return; }
  if (m.t === 'error') {
    LAI_MAC.esperas.delete(m.id);
    const er = new Error(m.codigo === 'cancelado' ? LAI_CANCELADO : laiMacTextoFallo(m));
    if (m.codigo === 'cancelado') er.cancelado = true;
    e.ko(er);
  }
}
function laiMacTextoFallo(m) {
  const tx = {
    ocupado: 'Loop Kreaitor para Mac está generando un loop: espera a que acabe',
    modelo: 'Loop Kreaitor para Mac no conoce ese modelo: actualízalo',
    mlx: 'Loop Kreaitor para Mac no pudo cargar MLX: vuelve a instalarlo',
    litert: 'Loop Kreaitor para Mac no pudo cargar LiteRT: vuelve a instalarlo',
    red: 'Loop Kreaitor para Mac no pudo bajar el modelo de Hugging Face: ¿hay conexión?',
    estilo: 'El estilo ya no está en el Mac, o no es de Medium',
    underfit: LAI_FUERA ? 'Entrenar estilos sólo se puede en un Mac con chip Apple (MLX); aquí se usan los ya entrenados' : /no está instalado/.test(m.msg || '') ? 'Underfit no está instalado: pasa el instalador con «Estilos» marcado' : 'Underfit no ha arrancado: mira underfit.log en la carpeta de Loop Kreaitor para Mac',
    material: 'Loop Kreaitor para Mac no pudo guardar el material'
  }[m.codigo];
  return tx ? laiTL(tx) : laiTL('Loop Kreaitor para Mac: ') + (m.msg || m.codigo || T('Error'));
}
/* Una petición con su id; `cancelado()` se mira cada 150 ms y lo que pide se
   lo dice al programa, que para al final del paso. */
function laiMacPedir(m, aviso, cancelado) {
  const id = 'm' + (++LAI_MAC.n);
  return new Promise((ok, ko) => {
    let vigia = null;
    const fin = f => v => { clearInterval(vigia); f(v); };
    LAI_MAC.esperas.set(id, { ok: fin(ok), ko: fin(ko), aviso });
    if (cancelado) vigia = setInterval(() => { if (cancelado() && laiMacVivo()) { LAI_MAC.ws.send(JSON.stringify({ t: 'cancelar', id })); clearInterval(vigia); } }, 150);
    LAI_MAC.ws.send(JSON.stringify(Object.assign({ id }, m)));
  });
}
async function laiMacGenerar(q) {
  if (!(await laiMacConectar(1500))) throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador'));
  try {
    return await laiMacPedir(Object.assign({ t: 'generar', prompt: q.prompt, segundos: q.segundos, semilla: q.semilla, pasos: q.pasos, modelo: q.modelo || 'small' },
      q.estilo ? { estilo: q.estilo, fuerza: q.fuerza } : {}),
      m => { if (m.t === 'paso') { if (q.progreso) q.progreso(m.i / m.n, m); } else if (q.fase) q.fase(m); }, q.cancelado);
  } finally { laiMacHola(); }
}
async function laiMacBajar(modelo, aviso) {
  if (!(await laiMacConectar(1500))) throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador'));
  try { return await laiMacPedir({ t: 'bajar', modelo }, aviso); } finally { laiMacHola(); }
}
/* Lo que se dice del programa en el panel, en una línea. */
function laiMacLinea(modelo) {
  const e = LAI_MAC.est;
  if (!e) return laiTL('Loop Kreaitor para Mac: no está en este ordenador');
  const m = e.modelos && e.modelos[modelo];
  const viejo = e.version !== LAI_MAC.VERSION ? ' · ' + T('hay una versión nueva') : '';
  if (!m) return laiTL('Loop Kreaitor para Mac: funcionando') + viejo;
  return laiTL('Loop Kreaitor para Mac: funcionando') + ' · ' + LAI_MODELO_NOMBRE[modelo] + ' '
    + (m.bajado ? T('bajado') : T('se baja la primera vez ({g})').replace('{g}', laiGB(m.bytes))) + viejo;
}

/* EL INSTALADOR: el texto del bloque `laimac` —un comentario de JavaScript
   para que el portero de sintaxis lo dé por bueno, con el programa entero
   dentro— con el puerto, los modelos, el commit de Stability y la versión
   puestos. Se descarga como .command y se abre en Terminal con `bash`: un
   archivo bajado de una página no lleva permiso de ejecución, así que el
   doble clic no serviría. */
function laiMacInstalador(modelos) {
  const nodo = document.getElementById(LAI_FUERA ? LAI_CPU.BLOQUE[LAI_SO] || '' : 'laimac');
  if (!nodo) return null;
  const crudo = nodo.textContent;
  const txt = crudo.slice(crudo.indexOf('/*') + 2, crudo.lastIndexOf('*/')).replace(/^\n/, '');
  return txt.split('__PUERTO__').join(String(LAI_MAC.PUERTO)).split('__MODELOS__').join(modelos.join(' '))
    .split('__COMMIT__').join(LAI_FUERA ? LAI_CPU.COMMIT : LAI_MAC.COMMIT).split('__VERSION__').join(LAI_MAC.VERSION);
}
/* Fuera del Mac: ¿hay instalador para este sistema? (Linux, un .sh; Windows,
   un .ps1, port a Windows, fase 6.) */
const laiHayInstalador = () => !LAI_FUERA || !!LAI_CPU.BLOQUE[LAI_SO];
function laiMacDescargar(modelos) {
  const txt = laiMacInstalador(modelos);
  if (!txt) { toast(T('Todavía no hay instalador para este sistema')); return; }
  // El .ps1 con BOM: Windows PowerShell 5.1 (el que trae Windows) lee como
  // ANSI un UTF-8 sin él, y las tildes saldrían rotas.
  if (LAI_SO === 'windows') { dl(new Blob(['\uFEFF' + txt], { type: 'text/plain' }), LAI_CPU.ARCHIVO.windows); return; }
  dl(new Blob([txt], { type: 'application/x-sh' }), LAI_FUERA ? LAI_CPU.ARCHIVO[LAI_SO] : 'instalar-loopai.command');
}
const LAI_MAC_ORDEN = LAI_SO === 'windows' ? 'powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\\Downloads\\instalar-loopai.ps1"' : LAI_FUERA ? 'bash "$(xdg-user-dir DOWNLOAD 2>/dev/null || echo ~/Downloads)/instalar-loopai.sh"' : 'bash ~/Downloads/instalar-loopai.command';
const LAI_MAC_QUITAR = LAI_SO === 'windows' ? 'powershell -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\\DAWning\\LoopAI\\desinstalar.ps1"' : LAI_FUERA ? 'bash "${XDG_DATA_HOME:-$HOME/.local/share}/DAWning/LoopAI/desinstalar.sh"' : 'bash "$HOME/Library/Application Support/DAWning/LoopAI/desinstalar.command"';
const laiTerminal = () => LAI_SO === 'windows' ? T('Abre PowerShell (en el menú Inicio, escribe «PowerShell»), pega esta línea y pulsa Intro:') : LAI_FUERA ? T('Abre un terminal, pega esta línea y pulsa Intro:') : T('Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:');

/* EL DIÁLOGO: en acordeón, como el del puente MCP (y con sus piezas):
   Instalar, Estado y Quitar. Mientras está abierto mira cada dos segundos si
   el programa ha aparecido. */
function laiMacCuerpo() {
  const e = LAI_MAC.est, s = LAI_MAC.sec;
  const sec = (k, titulo, html) => `<div class="mcpsec${s === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${s === k}">${laiTL(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  const chk = (k, n, g) => `<label class="mcpfila"><input type="checkbox" data-laimod="${k}"${(LAI_MAC.elegidos || ['medium']).includes(k) ? ' checked' : ''}> ${n} <span class="mcpnota">${g}</span></label>`;
  const estado = e
    ? `<p class="mcpest">✓ ${T('Funcionando')} · ${T('versión')} ${e.version}${e.simulado ? ' · simulado' : ''}</p>
       <p class="mcpnota" translate="no">${(e.chip || '').replace(/</g, '&lt;')} · ${e.ram} GB · ${laiGB(e.disco || 0)} ${T('libres')}</p>
       <ul class="mcplista">${Object.keys(e.modelos || {}).map(k => `<li>${LAI_MODELO_NOMBRE[k] || k}: ${e.modelos[k].bajado ? T('bajado') : T('sin bajar') + ' (' + laiGB(e.modelos[k].bytes) + ') <button class="pill" data-laibajar="' + k + '">' + T('Bajar') + '</button>'}${e.cargado === k ? ' · ' + T('cargado') : ''}</li>`).join('')}</ul>
       ${laiMacMemoriaHtml(e)}
       ${e.version !== LAI_MAC.VERSION ? `<p class="mcpnota">${T('Hay una versión nueva del programa: vuelve a pasar el instalador; lo bajado se conserva.')}</p>` : ''}`
    : `<p class="mcpest">${T('No está funcionando en este ordenador. Si acabas de instalarlo, espera unos segundos.')}</p>${location.protocol === 'file:' ? `<p class="mcpnota">${LAI_FUERA ? T('DAWning está abierto como archivo: el programa sólo atiende a DAWning servido desde este ordenador (el lanzador de DAWning o la aplicación).') : laiTL('DAWning está abierto como archivo: el programa sólo atiende a DAWning servido desde este ordenador (DAWning.app o DAWning (Mac)).')}</p>` : ''}`;
  if (LAI_FUERA) return laiCpuInstalarHtml(sec, chk) + sec('estado', 'Estado', estado) + sec('quitar', 'Dónde está y cómo quitarlo', laiMacQuitarHtml(e));
  return sec('instalar', 'Instalar en este Mac', `
      <p>${laiTL('Loop Kreaitor para Mac es un programa pequeño que corre Stable Audio 3 en la tarjeta gráfica del Mac con MLX, el motor oficial de Stability AI: Small sin la compresión del navegador, y Medium, el modelo grande, que en el navegador no cabe.')} ${T('Lo usan Loop Kreaitor y Kit Kreaitor.')}</p>
      <p class="mcpnota">${laiTL('Hace falta un Mac con chip Apple (M1 o posterior) y macOS 13.5 o posterior. Todo se queda en el ordenador: la primera vez se bajan el código de Stability de GitHub y los modelos de Hugging Face.')}</p>
      <p>${T('Modelos que se bajan al instalar (el otro se puede bajar después):')}</p>
      ${chk('medium', 'Medium', laiGB(5179055990))}${chk('small', 'Small', laiGB(1704727702))}
      <ol class="mcplista">
        <li>${T('Descarga el instalador:')} <button class="pill on" data-laidesc>${T('Descargar el instalador')}</button></li>
        <li>${T('Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:')}<br><code translate="no">${LAI_MAC_ORDEN}</code> <button class="pill" data-laicopiar>${T('Copiar')}</button>
          <br><span class="mcpnota">${T('Si el navegador lo guardó en otra carpeta, escribe «bash » y arrastra el archivo a la ventana de Terminal.')}</span></li>
        <li>${laiTL('Tarda unos minutos, casi todo en bajar el modelo. Cuando termine, DAWning lo encuentra solo y arranca con el Mac.')}</li>
      </ol>`)
    + sec('estado', 'Estado', estado)
    + sec('quitar', 'Dónde está y cómo quitarlo', laiMacQuitarHtml(e));
}
/* Instalar fuera del Mac: lo mismo que en el Mac, con lo que pide Linux. */
function laiCpuInstalarHtml(sec, chk) {
  if (!laiHayInstalador()) return sec('instalar', 'Instalar en este Mac', `<p>${T('Todavía no hay instalador para este sistema')}.</p>`);
  return sec('instalar', 'Instalar en este Mac', `
      <p>${laiTL('Loop Kreaitor para Mac es un programa pequeño que corre Stable Audio 3 en la CPU con LiteRT, el motor oficial de Stability AI para ordenadores sin chip Apple: Small sin la compresión del navegador, y Medium, el modelo grande, que en el navegador no cabe.')} ${T('Lo usan Loop Kreaitor y Kit Kreaitor.')}</p>
      <p class="mcpnota">${LAI_SO === 'windows' ? T('Hace falta Windows 10 o 11 en un procesador x64, y 8 GB de memoria o más para Medium. No pide permisos de administrador. Todo se queda en el ordenador: la primera vez se bajan el código de Stability de GitHub y los modelos de Hugging Face.') : T('Hace falta Linux en un procesador x86-64 o ARM64, curl y 8 GB de memoria o más para Medium. Todo se queda en el ordenador: la primera vez se bajan el código de Stability de GitHub y los modelos de Hugging Face.')}</p>
      <p>${T('Modelos que se bajan al instalar (el otro se puede bajar después):')}</p>
      ${chk('medium', 'Medium', laiGB(LAI_CPU.BYTES.medium))}${chk('small', 'Small', laiGB(LAI_CPU.BYTES.small))}
      <ol class="mcplista">
        <li>${T('Descarga el instalador:')} <button class="pill on" data-laidesc>${T('Descargar el instalador')}</button></li>
        <li>${laiTerminal()}<br><code translate="no">${LAI_MAC_ORDEN.replace(/</g, '&lt;')}</code> <button class="pill" data-laicopiar>${T('Copiar')}</button>
          <br><span class="mcpnota">${LAI_SO === 'windows' ? T('Si el navegador lo guardó en otra carpeta, cambia la ruta por la del archivo (en el Explorador: clic derecho en el archivo ▸ Copiar como ruta de acceso).') : T('Si el navegador lo guardó en otra carpeta, escribe «bash » y arrastra el archivo al terminal.')}</span></li>
        <li>${T('Tarda unos minutos, casi todo en bajar el modelo. Cuando termine, DAWning lo encuentra solo y arranca con la sesión.')}</li>
      </ol>`);
}
/* DÓNDE ESTÁ Y CÓMO QUITARLO (10-oct-2026, pedido por Lord Labsubs: «¿dónde
   se encuentra…?», «¿podrías incluir alguna indicación para desinstalarlo
   dentro de DAWning?»). Las dos carpetas son las que escribe el instalador:
   el programa en Application Support y los pesos en la caché de Hugging Face,
   donde `ensure_local` de Stability los baja y de donde los enlaza. Con el
   programa ya parado, «Olvidar» quita la marca de que se ha visto: sin ella
   Automático deja de buscarlo y la consola no se llena de intentos fallidos. */
const LAI_MAC_CARPETA = LAI_SO === 'windows' ? '%LOCALAPPDATA%\\DAWning\\LoopAI' : LAI_FUERA ? '~/.local/share/DAWning/LoopAI' : '~/Library/Application Support/DAWning/LoopAI';
const LAI_MAC_PESOS = LAI_SO === 'windows' ? '%USERPROFILE%\\.cache\\huggingface\\hub\\models--stabilityai--stable-audio-3-optimized' : '~/.cache/huggingface/hub/models--stabilityai--stable-audio-3-optimized';
function laiMacOlvidar() {
  try { localStorage.removeItem(LAI_MAC_VISTO); } catch (e) { globalThis.calla?.(e) }
  const ws = LAI_MAC.ws;
  LAI_MAC.ws = null; LAI_MAC.est = null; LAI_MAC.audio = null;
  if (ws) { try { ws.close(); } catch (e) { globalThis.calla?.(e) } }
}
function laiMacQuitarHtml(e) {
  const cod = t => `<code translate="no">${t.replace(/</g, '&lt;')}</code>`;
  const ahora = e
    ? `<p class="mcpest">${T('Ahora mismo sigue funcionando.')}</p>`
    : `<p class="mcpest">${T('Ahora mismo no está funcionando en este ordenador.')}</p>`
      + (laiMacConocido() ? `<p>${T('Si ya lo has quitado, que DAWning deje de buscarlo:')} <button class="pill" data-laiolvidar>${laiTL('Olvidar Loop Kreaitor para Mac')}</button></p>` : '');
  return `<p><b>${T('Dónde está')}</b></p>
      <ul class="mcplista">
        <li>${T('El programa:')}<br>${cod(LAI_MAC_CARPETA)}</li>
        <li>${LAI_FUERA ? T('Los modelos, en la caché de Hugging Face (Medium 2,3 GB; Small 1,2 GB):') : T('Los modelos, en la caché de Hugging Face (Medium 5,2 GB; Small 1,7 GB):')}<br>${cod(LAI_MAC_PESOS)}</li>
      </ul>
      <p class="mcpnota">${LAI_SO === 'windows' ? T('Para abrir una de las carpetas, pega su ruta en la barra de direcciones del Explorador. No hay una aplicación con icono: es un programa sin ventana que arranca solo al iniciar sesión. También se puede quitar desde Configuración ▸ Aplicaciones.') : LAI_FUERA ? T('Las dos carpetas están ocultas (empiezan por punto): en el gestor de archivos, Ctrl+H las enseña. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.') : T('Las dos carpetas están ocultas: en el Finder, ⌘⇧G y pega la ruta. No hay una aplicación con icono: es un programa sin ventana que arranca solo con la sesión.')}</p>
      <p><b>${T('Cómo quitarlo')}</b></p>
      <ol class="mcplista">
        <li>${laiTerminal()}<br>${cod(LAI_MAC_QUITAR)} <button class="pill" data-laicopiar2>${T('Copiar')}</button></li>
        <li>${T('Pregunta si borra también los modelos: con «s» se libera el espacio; con «n» se quedan, y si vuelves a instalarlo no se bajan otra vez.')}</li>
        <li>${T('Si hay material o estilos entrenados, pregunta también por ellos: si no los borras, se guardan en Documentos.')}</li>
        <li>${T('Para el programa, quita su arranque con la sesión y borra su carpeta. DAWning sigue funcionando igual, con Small en el navegador.')}</li>
      </ol>
      ${ahora}`;
}
function laiMacPintar() {
  const caja = document.querySelector('#modal [data-laimacdlg]');
  if (!caja) return false;
  caja.innerHTML = laiMacCuerpo();
  traducirDialogo && traducirDialogo(caja);
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.sec; LAI_MAC.sec = LAI_MAC.sec === k ? null : k; laiMacPintar(); });
  const q = s => caja.querySelector(s);
  const elegidos = () => [...caja.querySelectorAll('[data-laimod]')].filter(x => x.checked).map(x => x.dataset.laimod);
  caja.querySelectorAll('[data-laimod]').forEach(x => x.onchange = () => { LAI_MAC.elegidos = elegidos(); });
  if (q('[data-laidesc]')) q('[data-laidesc]').onclick = () => {
    const ms = elegidos();
    if (!ms.length) { toast(T('Elige al menos un modelo')); return; }
    laiMacDescargar(ms);
  };
  const copiar = (t, b) => { try { navigator.clipboard.writeText(t); toast(T('Copiado')); } catch (er) { globalThis.calla?.(er) } };
  if (q('[data-laicopiar]')) q('[data-laicopiar]').onclick = () => copiar(LAI_MAC_ORDEN);
  if (q('[data-laicopiar2]')) q('[data-laicopiar2]').onclick = () => copiar(LAI_MAC_QUITAR);
  if (q('[data-laiolvidar]')) q('[data-laiolvidar]').onclick = () => { laiMacOlvidar(); toast(laiTL('DAWning ha olvidado Loop Kreaitor para Mac')); laiMacPintar(); };
  if (q('[data-laisoltar]')) q('[data-laisoltar]').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const r = await laiMacSoltar();
      toast(r && r.modelo ? T('{m} soltado de la memoria').replace('{m}', LAI_MODELO_NOMBRE[r.modelo] || r.modelo) : T('No había ningún modelo en la memoria'));
    } catch (er) { toast(er.message); }
    setTimeout(laiMacPintar, 300);
  };
  caja.querySelectorAll('[data-laibajar]').forEach(b => b.onclick = async () => {
    const k = b.dataset.laibajar;
    b.disabled = true;
    try {
      await laiMacBajar(k, m => { if (m.total) b.textContent = Math.round(100 * m.n / m.total) + ' %'; });
      toast(laiTL('{m} bajado en Loop Kreaitor para Mac').replace('{m}', LAI_MODELO_NOMBRE[k]));
    } catch (er) { toast(er.message); }
    setTimeout(laiMacPintar, 300);
  });
  return true;
}
/* SOLTAR DE LA MEMORIA (10-oct-2026, programa 1.2; Lord Labsubs: «¿hay
   alguna manera de detener el modelo para que no ocupe en memoria?»). El
   programa ya soltaba el modelo solo a los quince minutos sin usarse; con
   esto se le pide ya. Generando no se puede (`ocupado`). Un programa de antes
   no conoce la orden y no contestaría: por eso el botón sólo sale desde el
   protocolo 3, y antes se dice que hay que volver a pasar el instalador. */
const LAI_MAC_V_SOLTAR = 3;
const laiMacPuedeSoltar = () => !!(LAI_MAC.est && LAI_MAC.est.v >= LAI_MAC_V_SOLTAR);
async function laiMacSoltar() {
  if (!(await laiMacConectar(1500))) throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador'));
  try { return await laiMacPedir({ t: 'soltar' }); } finally { laiMacHola(); }
}
function laiMacMemoriaHtml(e) {
  if (!e.cargado) return `<p class="mcpnota">${T('Ningún modelo en la memoria: el próximo loop lo carga, que tarda unos segundos.')}</p>`;
  if (!laiMacPuedeSoltar()) return `<p class="mcpnota">${T('El modelo se suelta solo tras 15 minutos sin usarse. Para poder soltarlo antes, vuelve a pasar el instalador: lo bajado se conserva.')}</p>`;
  const ocupa = e.memoria ? ' · ' + T('ocupa {g}').replace('{g}', laiGB(e.memoria)) : '';
  return `<p>${T('En la memoria:')} ${LAI_MODELO_NOMBRE[e.cargado] || e.cargado}${ocupa} <button class="pill" data-laisoltar${e.ocupado ? ' disabled' : ''}>${T('Soltar de la memoria')}</button></p>
       <p class="mcpnota">${T('Se suelta solo tras 15 minutos sin usarse. El próximo loop lo vuelve a cargar, que tarda unos segundos.')}</p>`;
}
function laiMacDialogo(sec) {
  if (sec) LAI_MAC.sec = sec;
  modal(laiTL('Loop Kreaitor para Mac'), '<div data-laimacdlg></div>', []);
  laiMacPintar();
  let firma = '';
  const mira = async () => {
    if (!document.querySelector('#modal [data-laimacdlg]') || !$('#veil').classList.contains('on')) return;
    await laiMacConectar(800);
    const f = JSON.stringify(LAI_MAC.est);
    if (f !== firma) { firma = f; if (LAI_MAC.est && LAI_MAC.sec === 'instalar' && f !== 'null') LAI_MAC.sec = 'estado'; laiMacPintar(); }
    setTimeout(mira, 2000);
  };
  mira();
}

/* ---- ESTILOS DE LOOPAI · LoRA (10-oct-2026, fase 2 de Loop Kreaitor para Mac) ----
   Lord Labsubs: «también me interesa lo de implementar un LoRA. Que el propio
   DAWning prepare todo para crear el Dadabots, aplicación separada o todo lo
   que sea necesario». Eligió: entrenar en UNDERFIT —el panel de Dadabots, que
   el instalador deja junto a Loop Kreaitor para Mac y el programa arranca en
   127.0.0.1:8787—, estilos de MEDIUM, el material sacado de DAWning de tres
   maneras —clips elegidos, una pista entera troceada, una carpeta de audios—
   y UN estilo a la vez, con su fuerza.
   EL MATERIAL viaja por el mismo WebSocket: cada audio en WAV (o el archivo
   tal cual, si viene de una carpeta) con su descripción, que el programa
   guarda en material/<conjunto>/ con un .txt al lado —el convenio de Stable
   Audio 3 que Underfit lee como «prompt»—. La descripción se escribe COMO LA
   PIDE Loop Kreaitor («…, 124 BPM, D minor», `laiTextoMaterial`, la misma forma que
   `laiPeticion`), para que al generar se le hable al estilo en su idioma.
   LOS ESTILOS son los .safetensors que Underfit va guardando (cada 1000 pasos)
   y los que se dejen en la carpeta estilos/; el programa los lista en «hola»
   y DAWning sólo devuelve su id. Al generar con uno, el programa recarga la
   DiT con el LoRA sumado (como `sa3 --lora`), y el condicionador con su
   cambio. Sólo Medium y sólo en el Mac: el navegador corre Small en ONNX. */
const LAI_EST = {
  sec: 'material', dev: null, conjunto: '', desc: '', conT: 1, conE: 1, pista: '', tramo: 'todo', lanz: 'todo',
  trabajando: null, ultimo: '', firma: ''
};
const LAI_MAC_V_ESTILOS = 2;              // el protocolo desde el que hay estilos (programa 1.1)
const laiMacConEstilos = () => !!(LAI_MAC.est && LAI_MAC.est.v >= LAI_MAC_V_ESTILOS);
const LAI_FRAGMENTO_S = 30;               // los trozos de una pista entera, hacia 30 s en compases enteros
const LAI_SILENCIO = Math.pow(10, -50 / 20);
const LAI_AUDIO_EXT = /\.(wav|aiff?|flac|mp3|ogg|opus|m4a)$/i;
const LAI_MAX_ARCHIVO = 60 * 1024 * 1024;

/* Los estilos que conoce el programa, de Medium (o sin modelo dicho). */
function laiEstilos() {
  const e = LAI_MAC.est;
  return ((e && e.estilos) || []).filter(x => x.modelo === 'medium' || x.modelo == null);
}
function laiEstiloNombre(x) {
  return x.nombre + (x.paso != null ? ' · ' + T('paso') + ' ' + x.paso : '');
}
function laiEstiloDe(id) { return laiEstilos().find(x => x.id === id) || null; }
/* Lo que se le pide al Mac para un Loop Kreaitor: su estilo, si tiene, con Medium. */
function laiEstiloPedido(dev, modelo) {
  const id = String(dev.params.est || '');
  if (!id || modelo !== 'medium') return null;
  const x = laiEstiloDe(id);
  return { estilo: id, fuerza: clamp(+dev.params.fza, 0, 1.5), nombre: x ? laiEstiloNombre(x) : id.split('/').pop().replace(/\.safetensors$/, '') };
}

/* La descripción de un audio del material: la común, y el tempo y la escala
   del proyecto con las mismas palabras que pone Loop Kreaitor en su petición. */
function laiTextoMaterial(desc, bpm, conT, conE) {
  const raiz = (((P.key && P.key.root) | 0) % 12 + 12) % 12, esc = (P.key && P.key.scale) || 'Cromática';
  const en = esc in LAI_ESCALA_EN ? LAI_ESCALA_EN[esc] : null;
  const partes = [String(desc || '').trim().replace(/[\s,.]+$/, '')].filter(Boolean);
  if (conT && bpm) partes.push(+(+bpm).toFixed(2) + ' BPM');
  if (conE && en) partes.push(NOTE_NAMES[raiz] + ' ' + en);
  return partes.join(', ');
}
const laiNombreArchivo = s => String(s || 'audio').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'audio';
const laiRms = ch => { let s = 0, n = 0; for (const c of ch) for (let i = 0; i < c.length; i += 4) { s += c[i] * c[i]; n++; } return n ? Math.sqrt(s / n) : 0; };

/* ---- mandar al Mac ---- */
function laiMacMaterial(conjunto, archivo, texto, datos) {
  const id = 'm' + (++LAI_MAC.n);
  return new Promise((ok, ko) => {
    LAI_MAC.esperas.set(id, { ok, ko });
    LAI_MAC.ws.send(JSON.stringify({ t: 'material', id, conjunto, archivo, texto }));
    LAI_MAC.ws.send(datos);
  });
}
async function laiMacOrden(m) {
  if (!(await laiMacConectar(1500))) throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador'));
  try { return await laiMacPedir(m); } finally { laiMacHola(); }
}
/* Una lista de {nombre, texto, datos} al conjunto, una detrás de otra. */
async function laiMaterialMandar(conjunto, lista, aviso) {
  if (!(await laiMacConectar(1500))) throw new Error(laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador'));
  if (!laiMacConEstilos()) throw new Error(laiTL('Este Loop Kreaitor para Mac no sabe de estilos: vuelve a pasar el instalador'));
  let hechos = 0;
  for (const x of lista) {
    if (aviso) aviso(hechos, lista.length);
    await laiMacMaterial(conjunto, x.nombre, x.texto, x.datos);
    hechos++;
  }
  if (aviso) aviso(hechos, lista.length);
  laiMacHola();
  return hechos;
}

/* ---- sacar el material del proyecto ----
   UN CLIP: su contenido como en Consolidar —la pista desnuda, sin cadena ni
   fader y fuera de su grupo, y además sólo con ese clip—, al tempo del
   proyecto: el tempo que se escribe es el del sitio donde empieza. */
async function laiRenderClip(c, t) {
  const antes = P.tracks.map(x => ({ x, mute: x.mute, solo: x.solo, chain: x.chain, vol: x.vol, pan: x.pan, sends: x.sends, dest: x.dest, clips: x.clips }));
  const guardaM = P.master.chain;
  try {
    P.tracks.forEach(x => {
      if (x === t) Object.assign(x, { mute: false, solo: false, chain: [], vol: 0, pan: 0, sends: (x.sends || []).map(() => 0), dest: null, clips: [c] });
      else { x.mute = true; x.solo = false; }
    });
    P.master.chain = [];
    return await renderRango(44100, c.start, c.start + c.len, 0, null);
  } finally {
    P.master.chain = guardaM;
    antes.forEach(o => Object.assign(o.x, { mute: o.mute, solo: o.solo, chain: o.chain, vol: o.vol, pan: o.pan, sends: o.sends, dest: o.dest, clips: o.clips }));
  }
}
async function laiMaterialClips(g, o) {
  const lista = [];
  for (let i = 0; i < g.length; i++) {
    const { c, t } = g[i];
    if (o.aviso) o.aviso(T('Renderizando {i} de {n}…').replace('{i}', i + 1).replace('{n}', g.length));
    const buf = await laiRenderClip(c, t);
    const ch = [buf.getChannelData(0), buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0)];
    if (laiRms(ch) < LAI_SILENCIO) continue;
    /* Sin descripción común, la del Loop Kreaitor que lo generó o el nombre del clip. */
    const base = o.desc || (c.loopai && c.loopai.prompt && String(c.loopai.prompt).split(',')[0]) || c.name || t.name;
    lista.push({ nombre: laiNombreArchivo(c.name || t.name) + '.wav', texto: laiTextoMaterial(base, tempoEn(c.start), o.conT, o.conE),
      datos: await encodeWAV(ch, 44100, 16).arrayBuffer() });
  }
  return lista;
}
/* UNA PISTA (o el máster, `t` = null) entera: como suena en la mezcla, de
   principio a fin del proyecto —o el bucle—, en trozos de compases enteros
   hacia LAI_FRAGMENTO_S segundos. Los trozos en silencio no van. */
async function laiMaterialPista(t, o) {
  const { a, b } = rangoExport(o.tramo === 'bucle' ? 'loop' : 'todo');
  if (b <= a) return [];
  if (o.aviso) o.aviso(T('Renderizando {x}…').replace('{x}', t ? t.name : T('la mezcla')));
  const buf = await renderRango(44100, a, b, 0, t);
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const lista = [];
  const n = P.sigN || 4;
  let x = a, k = 0;
  while (x < b - 1e-6) {
    const bpm = tempoEn(x);
    const compases = Math.max(1, Math.round(LAI_FRAGMENTO_S / (n * 60 / bpm)));
    const y = Math.min(b, x + compases * n);
    const i0 = Math.round(E.durEntre(a, x) * 44100), i1 = Math.min(L.length, Math.round(E.durEntre(a, y) * 44100));
    if (i1 - i0 > 44100) {
      const ch = [L.slice(i0, i1), R.slice(i0, i1)];
      if (laiRms(ch) >= LAI_SILENCIO) {
        k++;
        lista.push({ nombre: laiNombreArchivo(t ? t.name : P.name || T('mezcla')) + ' ' + String(k).padStart(3, '0') + '.wav',
          texto: laiTextoMaterial(o.desc || (t ? t.name : ''), bpm, o.conT, o.conE), datos: await encodeWAV(ch, 44100, 16).arrayBuffer() });
      }
    }
    x = y;
  }
  return lista;
}
/* EL LANZADOR (10-oct-2026, Lord Labsubs: «tomar como referencia para
   entrenar los distintos clips que se encuentren en la ventana Lanzador…
   El nombre de la pista serviría para indicar qué tipo de material… toda una
   fila de clips o todos los clips»). `que`: 'todo', 'sel' —los elegidos en
   el Lanzador— o el número de una escena, que es una fila. */
function laiLanzClips(que) {
  const out = [];
  P.tracks.forEach((t, ti) => {
    if (!lzTipo(t)) return;
    (t.slots || []).forEach((c, s) => {
      if (c && (que === 'sel' ? V.sel.has(c.id) : que === 'todo' || String(s) === String(que))) out.push({ c, t, ti, s });
    });
  });
  return out;
}
/* La descripción: lo que es —el nombre de la pista—, y detrás el estilo —la
   común o, sin ella, la de Loop Kreaitor si el clip salió de él—. Una pista con el
   nombre de fábrica no dice qué es: entonces, el nombre del clip. */
const LAI_PISTA_DE_FABRICA = /^(pista|audio|midi|track|grupo|group|drum aux|instrumento|instrument)\s*\d*$/i;
function laiLanzDescripcion(c, t, desc) {
  const gen = c.loopai && c.loopai.prompt ? String(c.loopai.prompt).split(',')[0] : '';
  const nt = String(t.name || '').trim();
  const partes = [];
  [LAI_PISTA_DE_FABRICA.test(nt) || !nt ? c.name : nt, desc || gen].forEach(x => {
    x = String(x || '').trim().replace(/[\s,.]+$/, '');
    if (x && !partes.some(p => p.toLowerCase() === x.toLowerCase())) partes.push(x);
  });
  return partes.join(', ');
}
/* Cada clip, UNA VUELTA: hasta el final de su primer bucle (`lzPrimera`), que
   es lo que tarda en repetirse; más sería meter copias del mismo audio. Se
   renderiza como los clips elegidos, puesto en el pulso 0 del proyecto. */
async function laiMaterialLanzador(g, o) {
  const lista = [], nombres = new Set();
  for (let i = 0; i < g.length; i++) {
    const { c, t, s } = g[i];
    if (o.aviso) o.aviso(T('Renderizando {i} de {n}…').replace('{i}', i + 1).replace('{n}', g.length));
    const vuelta = lzPrimera(c);
    if (!(vuelta > 0)) continue;
    const buf = await laiRenderClip(Object.assign({}, c, { start: 0, len: vuelta }), t);
    const ch = [buf.getChannelData(0), buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0)];
    if (ch[0].length < 22050 || laiRms(ch) < LAI_SILENCIO) continue;
    const esc = P.lanz && P.lanz.escenas && P.lanz.escenas[s];
    const tallo = laiNombreArchivo(t.name + ' · ' + (esc ? esc.name : s + 1) + (c.name ? ' · ' + c.name : ''));
    let nombre = tallo, k = 1;
    while (nombres.has(nombre.toLowerCase())) nombre = tallo + ' ' + (++k);
    nombres.add(nombre.toLowerCase());
    lista.push({ nombre: nombre + '.wav', texto: laiTextoMaterial(laiLanzDescripcion(c, t, o.desc), tempoEn(0), o.conT, o.conE),
      datos: await encodeWAV(ch, 44100, 16).arrayBuffer() });
  }
  return lista;
}
/* El desplegable del Lanzador: todo, cada escena con clips y los elegidos. */
function laiLanzOpciones() {
  const todos = laiLanzClips('todo');
  if (!todos.length) return { n: 0, html: `<option value="todo">${T('El Lanzador está vacío')}</option>` };
  const ops = [['todo', T('Todo el Lanzador ({n})').replace('{n}', todos.length)]];
  ((P.lanz && P.lanz.escenas) || []).forEach((e, s) => {
    const n = todos.filter(x => x.s === s).length;
    if (n) ops.push([String(s), T('Escena {e} ({n})').replace('{e}', e.name).replace('{n}', n)]);
  });
  const nSel = todos.filter(x => V.sel.has(x.c.id)).length;
  if (nSel) ops.push(['sel', T('Los elegidos en el Lanzador ({n})').replace('{n}', nSel)]);
  if (!ops.some(x => x[0] === String(LAI_EST.lanz))) LAI_EST.lanz = 'todo';
  return { n: todos.length, html: ops.map(([v, tx]) => `<option value="${v}"${v === String(LAI_EST.lanz) ? ' selected' : ''} translate="no">${laiEstEsc(tx)}</option>`).join('') };
}
/* UNA CARPETA: los audios tal cual (hasta 60 MB cada uno). Si al lado hay un
   .txt con el mismo nombre, esa es su descripción —el convenio de Stable
   Audio 3—; si no, la común, o el nombre del archivo. Aquí no hay tempo ni
   escala que poner: no son del proyecto. */
async function laiMaterialArchivos(archivos, o) {
  const txt = new Map();
  for (const f of archivos) if (/\.txt$/i.test(f.name)) txt.set(f.name.replace(/\.txt$/i, '').toLowerCase(), f);
  const lista = [], grandes = [];
  for (const f of archivos) {
    if (!LAI_AUDIO_EXT.test(f.name) || f.name.startsWith('._')) continue;
    if (f.size > LAI_MAX_ARCHIVO) { grandes.push(f.name); continue; }
    const tallo = f.name.replace(/\.[^.]+$/, '');
    const suyo = txt.get(tallo.toLowerCase());
    const texto = suyo ? (await suyo.text()).trim() : (o.desc || tallo.replace(/[_\-.]+/g, ' ').trim());
    lista.push({ nombre: laiNombreArchivo(f.name), texto, datos: await f.arrayBuffer() });
  }
  lista.grandes = grandes;
  return lista;
}
async function laiCarpetaArchivos() {
  if (window.showDirectoryPicker) {
    const dir = await window.showDirectoryPicker({ id: 'dawning-loopai-material', mode: 'read' });
    const out = [];
    const recorrer = async (d, nivel) => {
      for await (const h of d.values()) {
        if (h.kind === 'file') out.push(await h.getFile());
        else if (nivel < 2) await recorrer(h, nivel + 1);
      }
    };
    await recorrer(dir, 0);
    return out;
  }
  /* Sin el selector de carpetas, el de archivos con carpeta entera. */
  return new Promise(ok => {
    const i = el('input'); i.type = 'file'; i.multiple = true; i.webkitdirectory = true;
    i.onchange = () => ok([...i.files]);
    i.click();
  });
}

/* ---- el diálogo: Material, Entrenar en Underfit y Estilos, en acordeón ---- */
function laiEstEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function laiMinutos(s) { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? m + ' min ' + String(r).padStart(2, '0') + ' s' : r + ' s'; }
function laiEstListas() {
  const e = LAI_MAC.est, conj = (e && e.material) || [];
  const total = conj.reduce((s, c) => s + (c.segundos || 0), 0);
  const material = !conj.length ? `<p class="mcpnota">${T('Todavía no hay material.')}</p>`
    : `<ul class="mcplista laiconj">${conj.map(c => `<li><b translate="no">${laiEstEsc(c.nombre)}</b> · ${c.archivos} ${T('audios')} · ${laiMinutos(c.segundos || 0)}
        <button class="pill" data-laifinder="${laiEstEsc(c.nombre)}">${(LAI_FUERA ? T('Ver la carpeta') : T('Ver en el Finder'))}</button>
        <button class="pill" data-laiborrar="${laiEstEsc(c.nombre)}">${T('Borrar')}</button></li>`).join('')}</ul>`
      + (total < 600 ? `<p class="mcpnota">${T('Dadabots aconseja 10 minutos como mínimo, y 30 o más mejor.')}</p>` : '');
  const est = laiEstilos(), otros = ((e && e.estilos) || []).length - est.length;
  const estilos = !est.length ? `<p class="mcpnota">${T('Todavía no hay estilos de Medium. Aparecen solos en cuanto Underfit guarda el primero.')}</p>`
    : `<ul class="mcplista">${est.map(x => `<li><b translate="no">${laiEstEsc(x.nombre)}</b>${x.paso != null ? ' · ' + T('paso') + ' ' + x.paso : ''} · ${new Date(x.fecha * 1000).toLocaleDateString(IDIOMA === 'en' ? 'en-GB' : 'es-ES')}${x.origen === 'carpeta' ? ' · ' + T('de la carpeta') : ''}
        ${LAI_EST.dev ? `<button class="pill${LAI_EST.dev.params.est === x.id ? ' on' : ''}" data-laiusar="${laiEstEsc(x.id)}">${T('Usar en este Loop Kreaitor')}</button>` : ''}</li>`).join('')}</ul>`
      + (otros ? `<p class="mcpnota">${T('Hay {n} de otro modelo, que no se pueden usar con Medium.').replace('{n}', otros)}</p>` : '');
  const uf = e && e.underfit;
  const ufEst = !uf || !uf.instalado ? '' : uf.vivo ? '✓ ' + T('Underfit está abierto') : T('Underfit está cerrado: se abre con el botón');
  return { material, estilos, ufEst };
}
function laiEstCuerpo() {
  const e = LAI_MAC.est, s = LAI_EST.sec;
  const sec = (k, titulo, html) => `<div class="mcpsec${s === k ? ' on' : ''}" data-sec="${k}"><button class="mcpcab" aria-expanded="${s === k}">${T(titulo)}</button><div class="mcpcue">${html}</div></div>`;
  if (!e) return `<p class="mcpest">${laiTL('Loop Kreaitor para Mac no está funcionando en este ordenador.')}</p>
    <p class="mcpnota">${laiTL('Los estilos se entrenan y se usan con Loop Kreaitor para Mac: instálalo primero desde «Loop Kreaitor para Mac…».')}</p>
    <p><button class="pill on" data-laiamac>${laiTL('Loop Kreaitor para Mac…')}</button></p>`;
  if (!laiMacConEstilos()) return `<p class="mcpest">${laiTL('Este Loop Kreaitor para Mac no sabe de estilos: vuelve a pasar el instalador con «Estilos» marcado.')}</p>
    <p><button class="pill on" data-laidescest>${T('Descargar el instalador')}</button> <code translate="no">${LAI_MAC_ORDEN}</code> <button class="pill" data-laicopiar>${T('Copiar')}</button></p>
    <p class="mcpnota">${T('Lo bajado se conserva: sólo se añade lo nuevo.')}</p>`;
  const L = laiEstListas();
  const conj = (e.material || []).map(c => c.nombre);
  const pistas = P.tracks.filter(t => t.type !== 'return');
  const nSel = selectedClips().length;
  const opL = laiLanzOpciones();
  const opP = `<option value="">${T('Máster (la mezcla)')}</option>` + pistas.map(t => `<option value="${t.id}"${String(t.id) === String(LAI_EST.pista) ? ' selected' : ''} translate="no">${laiEstEsc(t.name)}</option>`).join('');
  const material = `
      <p>${T('Un estilo aprende de audios de UN estilo: un artista, un género, un sonido. Se reúnen en un conjunto, que es la carpeta que se le da a Underfit.')}</p>
      <div data-laimat>${L.material}</div>
      <div class="frow"><label for="laiConj">${T('Conjunto')}</label><input class="num laitxt" id="laiConj" list="laiConjs" maxlength="60" translate="no" value="${laiEstEsc(LAI_EST.conjunto)}" placeholder="${T('p. ej. Mi dub techno')}">
        <datalist id="laiConjs">${conj.map(c => `<option value="${laiEstEsc(c)}">`).join('')}</datalist></div>
      <div class="frow"><label for="laiDesc">${T('Descripción')}</label><input class="num laitxt" id="laiDesc" maxlength="200" translate="no" value="${laiEstEsc(LAI_EST.desc)}" placeholder="${T('en inglés: «dub techno chord stabs, deep echo»')}"></div>
      <div class="mcpfila"><label class="mcpfila"><input type="checkbox" data-laiconT${LAI_EST.conT ? ' checked' : ''}> ${T('Añadir el tempo')}</label>
        <label class="mcpfila"><input type="checkbox" data-laiconE${LAI_EST.conE ? ' checked' : ''}> ${T('Añadir la tonalidad')}</label></div>
      <p class="mcpnota">${T('Cada audio lleva esa descripción, con el tempo y la tonalidad del proyecto escritos como los pide Loop Kreaitor: así, al generar, se le habla al estilo en su idioma.')}</p>
      <div class="mcpfila laifuentes">
        <button class="pill" data-laiclips${nSel ? '' : ' disabled'}>${T('Clips elegidos')} (${nSel})</button>
        <span class="mcpfila"><select class="num" data-laipista aria-label="${T('Pista')}">${opP}</select>
          <select class="num" data-laitramo aria-label="${T('Tramo')}"><option value="todo">${T('Todo el proyecto')}</option><option value="bucle"${LAI_EST.tramo === 'bucle' ? ' selected' : ''}${P.loop && P.loop.b > P.loop.a ? '' : ' disabled'}>${T('El bucle')}</option></select>
          <button class="pill" data-laipistab>${T('Añadir la pista')}</button></span>
        <span class="mcpfila"><select class="num" data-lailanz aria-label="${T('Lanzador')}"${opL.n ? '' : ' disabled'}>${opL.html}</select>
          <button class="pill" data-lailanzb${opL.n ? '' : ' disabled'}>${T('Añadir del Lanzador')}</button></span>
        <button class="pill" data-laicarpeta>${T('Carpeta de audios…')}</button>
      </div>
      <p class="mcpnota">${T('Del Lanzador va una vuelta de cada clip, y su descripción empieza por el nombre de su pista: que diga qué lleva, «slap bass», «dub chords».')}</p>
      <p class="mcpest" data-laitrab role="status">${laiEstEsc(LAI_EST.ultimo)}</p>`;
  const uf = e.underfit || {};
  const entrenar = LAI_FUERA ? `
      <p>${laiTL('Entrenar estilos necesita un Mac con chip Apple: Underfit, el panel de Dadabots, entrena con el entrenador MLX de Stability, que sólo hay para el Mac.')}</p>
      <p class="mcpnota">${laiTL('Un estilo entrenado en un Mac vale igual aquí: copia su .safetensors a la carpeta de estilos de este ordenador. Al usarlo se baja una vez Medium sin comprimir (unos 7 GB), que es el que admite estilos.')}</p>`
    : !uf.instalado ? `
      <p>${laiTL('Underfit es el panel de Dadabots para entrenar estilos de Stable Audio 3, con el entrenador MLX de Stability. Se instala junto a Loop Kreaitor para Mac con su instalador, marcando «Estilos».')}</p>
      <p class="mcpnota">${T('Ocupa unos 6 GB más: el modelo base de Medium (2,9 GB), el codificador de audio (1,7 GB) y Underfit con su Python. Dadabots recomienda 16 GB de memoria o más.')}</p>
      <ol class="mcplista"><li>${T('Descarga el instalador:')} <button class="pill on" data-laidescest>${T('Descargar el instalador')}</button></li>
        <li>${T('Abre Terminal (Aplicaciones ▸ Utilidades), pega esta línea y pulsa Intro:')}<br><code translate="no">${LAI_MAC_ORDEN}</code> <button class="pill" data-laicopiar>${T('Copiar')}</button></li></ol>`
    : `
      <p><button class="pill on" data-laiuf>${T('Abrir Underfit')}</button> <span class="mcpnota" data-laiufest>${L.ufEst}</span></p>
      ${e.entreno && !e.entreno.bajado ? `<p class="mcpnota">${T('Falta lo que se baja para entrenar Medium ({g}); Underfit lo pide la primera vez, o bájalo ya:').replace('{g}', laiGB(e.entreno.bytes))} <button class="pill" data-laibajarent>${T('Bajar')}</button></p>` : ''}
      <ol class="mcplista">
        <li>${T('En Underfit, «+ Dataset»: pega la carpeta del conjunto, elige el modelo sa3-medium y pulsa Encode.')}
          <br><select class="num" data-laiconjruta aria-label="${T('Conjunto')}">${conj.map(c => `<option translate="no">${laiEstEsc(c)}</option>`).join('')}</select>
          <code translate="no" data-lairuta></code> <button class="pill" data-laicopiarruta>${T('Copiar')}</button></li>
        <li>${T('«+ Finetune»: Model sa3-medium, Engine MLX, LoRA type DoRA-rows, rank 16, Steps 10000 y tu dataset; en Configure prompts, Tags: son tus descripciones. Launch.')}</li>
        <li>${T('Escucha las demos mientras entrena. Cada 1000 pasos guarda un estilo, que aparece solo en Estilos: el bueno suele estar donde la pérdida empieza a bajar, antes de que se aprenda el material de memoria.')}</li>
      </ol>
      <p class="mcpnota">${T('El entrenamiento sigue aunque cierres DAWning o Underfit.')}</p>`;
  const estilos = `
      <div data-laiests>${L.estilos}</div>
      <p class="mcpnota">${T('Se eligen en la sección ESTILO del Loop Kreaitor, con su fuerza: por debajo del 100 % se mezcla con el Medium de siempre. Sólo con MEDIUM.')}</p>
      <p class="mcpnota">${T('Un .safetensors de Stable Audio 3 Medium que dejes en la carpeta de estilos también aparece.')} <button class="pill" data-laifinder="__estilos">${T('Ver la carpeta')}</button></p>`;
  if (LAI_FUERA) return sec('estilos', 'Estilos', estilos) + sec('entrenar', 'Entrenar en Underfit', entrenar);
  return sec('material', 'Material para entrenar', material) + sec('entrenar', 'Entrenar en Underfit', entrenar) + sec('estilos', 'Estilos', estilos);
}
function laiEstPintar() {
  const caja = document.querySelector('#modal [data-laiestdlg]');
  if (!caja) return false;
  caja.innerHTML = laiEstCuerpo();
  traducirDialogo && traducirDialogo(caja);
  LAI_EST.firma = JSON.stringify(laiEstListas());
  const q = s => caja.querySelector(s);
  caja.querySelectorAll('.mcpcab').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.sec; LAI_EST.sec = LAI_EST.sec === k ? null : k; laiEstPintar(); });
  const copiar = t => { try { navigator.clipboard.writeText(t); toast(T('Copiado')); } catch (er) { globalThis.calla?.(er) } };
  if (q('[data-laiamac]')) q('[data-laiamac]').onclick = () => laiMacDialogo(LAI_MAC.est ? 'estado' : 'instalar');
  caja.querySelectorAll('[data-laidescest]').forEach(b => b.onclick = () => laiMacDescargar(['medium', 'estilos']));
  caja.querySelectorAll('[data-laicopiar]').forEach(b => b.onclick = () => copiar(LAI_MAC_ORDEN));
  const conj = q('#laiConj'), desc = q('#laiDesc');
  if (conj) conj.oninput = () => { LAI_EST.conjunto = conj.value; };
  if (desc) desc.oninput = () => { LAI_EST.desc = desc.value; };
  if (q('[data-laiconT]')) q('[data-laiconT]').onchange = ev => { LAI_EST.conT = ev.target.checked ? 1 : 0; };
  if (q('[data-laiconE]')) q('[data-laiconE]').onchange = ev => { LAI_EST.conE = ev.target.checked ? 1 : 0; };
  if (q('[data-laipista]')) q('[data-laipista]').onchange = ev => { LAI_EST.pista = ev.target.value; };
  if (q('[data-laitramo]')) q('[data-laitramo]').onchange = ev => { LAI_EST.tramo = ev.target.value; };
  if (q('[data-lailanz]')) q('[data-lailanz]').onchange = ev => { LAI_EST.lanz = ev.target.value; };
  const lanzar = async (como, sacar) => {
    if (LAI_EST.trabajando) return;
    const conjunto = (LAI_EST.conjunto || '').trim();
    if (!conjunto) { if (conj) conj.focus(); toast(T('Ponle un nombre al conjunto')); return; }
    const o = { desc: (LAI_EST.desc || '').trim(), conT: LAI_EST.conT, conE: LAI_EST.conE, tramo: LAI_EST.tramo,
      aviso: x => laiEstAviso(x) };
    LAI_EST.trabajando = como;
    laiEstBotones();
    try {
      const lista = await sacar(o);
      if (!lista.length) { laiEstAviso(T('No hay nada que mandar: está en silencio o no hay audios')); return; }
      const n = await laiMaterialMandar(conjunto, lista, (i, t) => laiEstAviso(laiTL('Mandando al Mac… {i} de {n}').replace('{i}', i).replace('{n}', t)));
      laiEstAviso(T('{n} audios añadidos a «{c}»').replace('{n}', n).replace('{c}', conjunto)
        + (lista.grandes && lista.grandes.length ? ' · ' + T('{n} pasan de 60 MB y no van').replace('{n}', lista.grandes.length) : ''));
    } catch (er) {
      if (er && er.name === 'AbortError') laiEstAviso('');
      else laiEstAviso(T('No se pudo: ') + (er.message || er));
    } finally {
      LAI_EST.trabajando = null;
      laiEstBotones();
    }
  };
  if (q('[data-laiclips]')) q('[data-laiclips]').onclick = () => lanzar('clips', o => laiMaterialClips(selectedClips(), o));
  if (q('[data-laipistab]')) q('[data-laipistab]').onclick = () => {
    const t = LAI_EST.pista === '' ? null : P.tracks.find(x => String(x.id) === String(LAI_EST.pista));
    lanzar('pista', o => laiMaterialPista(t, o));
  };
  /* La carpeta se pide AQUÍ, en el clic: el navegador sólo enseña su diálogo
     dentro de un gesto. */
  if (q('[data-lailanzb]')) q('[data-lailanzb]').onclick = () => lanzar('lanzador', o => laiMaterialLanzador(laiLanzClips(LAI_EST.lanz), o));
  if (q('[data-laicarpeta]')) q('[data-laicarpeta]').onclick = () => lanzar('carpeta', async o => laiMaterialArchivos(await laiCarpetaArchivos(), o));
  if (q('[data-laiuf]')) q('[data-laiuf]').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    const w = window.open('about:blank', '_blank');       // en el gesto, o el navegador lo bloquea
    try { if (w) w.opener = null; } catch (e) { globalThis.calla?.(e) }   // la página de fuera no llega a DAWning (auditoría, 14-dic-2026)
    try {
      const r = await laiMacOrden({ t: 'underfit' });
      if (w) w.location.href = r.url; else window.open(r.url, '_blank', 'noopener');
    } catch (er) { if (w) w.close(); toast(er.message || String(er), 6000); }
    b.disabled = false;
  };
  if (q('[data-laibajarent]')) q('[data-laibajarent]').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try { await laiMacBajar('entreno', m => { if (m.total) b.textContent = Math.round(100 * m.n / m.total) + ' %'; }); toast(T('Listo para entrenar Medium')); }
    catch (er) { toast(er.message); }
    setTimeout(laiEstPintar, 300);
  };
  const ruta = () => {
    const s = q('[data-laiconjruta]'), c = s && (LAI_MAC.est.material || []).find(x => x.nombre === s.value);
    return c ? c.ruta : '';
  };
  if (q('[data-laiconjruta]')) {
    const s = q('[data-laiconjruta]');
    if (LAI_EST.conjunto && [...s.options].some(o => o.value === LAI_EST.conjunto)) s.value = LAI_EST.conjunto;
    const pon = () => { q('[data-lairuta]').textContent = ruta(); };
    s.onchange = pon; pon();
    q('[data-laicopiarruta]').onclick = () => { if (ruta()) copiar(ruta()); };
  }
  laiEstEnlazarListas(caja);
  laiEstBotones();
  return true;
}
/* Los botones de las listas, que se repintan solas sin tocar lo que se está escribiendo. */
function laiEstEnlazarListas(caja) {
  caja.querySelectorAll('[data-laifinder]').forEach(b => b.onclick = () => laiMacOrden({ t: 'finder', que: b.dataset.laifinder === '__estilos' ? 'estilos' : b.dataset.laifinder }).catch(er => toast(er.message)));
  caja.querySelectorAll('[data-laiborrar]').forEach(b => b.onclick = () => {
    const c = b.dataset.laiborrar;
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = T('¿Borrar? Pulsa otra vez'); b.classList.add('on'); return; }
    laiMacOrden({ t: 'material_borrar', conjunto: c }).then(() => { toast(T('Material «{c}» borrado').replace('{c}', c)); setTimeout(laiEstRefrescar, 200); }).catch(er => toast(er.message));
  });
  caja.querySelectorAll('[data-laiusar]').forEach(b => b.onclick = () => {
    const dev = LAI_EST.dev; if (!dev) return;
    H.push(); dev.params.est = dev.params.est === b.dataset.laiusar ? '' : b.dataset.laiusar;
    if (laiModelo(dev) !== 'medium') { dev.params.mod = 1; }
    renderChain(); laiEstRefrescar(true);
  });
}
function laiEstAviso(x) {
  LAI_EST.ultimo = x || '';
  const p = document.querySelector('#modal [data-laitrab]');
  if (p) p.textContent = LAI_EST.ultimo;
}
function laiEstBotones() {
  const caja = document.querySelector('#modal [data-laiestdlg]');
  if (!caja) return;
  const ocup = !!LAI_EST.trabajando;
  ['[data-laiclips]', '[data-laipistab]', '[data-lailanzb]', '[data-laicarpeta]'].forEach(s => { const b = caja.querySelector(s); if (b) b.disabled = ocup || (s === '[data-laiclips]' && !selectedClips().length) || (s === '[data-lailanzb]' && !laiLanzClips('todo').length); });
}
function laiEstRefrescar(forzar) {
  const caja = document.querySelector('#modal [data-laiestdlg]');
  if (!caja) return;
  const L = laiEstListas(), f = JSON.stringify(L);
  if (!forzar && f === LAI_EST.firma) return;
  LAI_EST.firma = f;
  const pon = (s, h) => { const d = caja.querySelector(s); if (d) { d.innerHTML = h; traducirDialogo && traducirDialogo(d); } };
  pon('[data-laimat]', L.material); pon('[data-laiests]', L.estilos);
  const u = caja.querySelector('[data-laiufest]'); if (u) u.textContent = L.ufEst;
  const s = caja.querySelector('[data-laiconjruta]'), dl2 = caja.querySelector('#laiConjs');
  const nombres = ((LAI_MAC.est && LAI_MAC.est.material) || []).map(c => c.nombre);
  if (dl2) dl2.innerHTML = nombres.map(c => `<option value="${laiEstEsc(c)}">`).join('');
  if (s && nombres.join('\n') !== [...s.options].map(o => o.value).join('\n')) {
    const v = s.value; s.innerHTML = nombres.map(c => `<option translate="no">${laiEstEsc(c)}</option>`).join('');
    if (nombres.includes(v)) s.value = v; else if (nombres.includes(LAI_EST.conjunto)) s.value = LAI_EST.conjunto;
    s.onchange && s.onchange();
  }
  laiEstEnlazarListas(caja);
}
function laiEstilosDialogo(dev, sec) {
  LAI_EST.dev = dev || null;
  if (sec) LAI_EST.sec = sec;
  modal(T('Estilos de Loop Kreaitor'), '<div data-laiestdlg class="laiestdlg"></div>', []);
  let v = null;
  const mira = async () => {
    if (!document.querySelector('#modal [data-laiestdlg]') || !$('#veil').classList.contains('on')) return;
    await laiMacConectar(800);
    if (laiMacVivo()) laiMacHola();
    const nv = LAI_MAC.est ? (laiMacConEstilos() ? 2 : 1) : 0;
    if (nv !== v) { v = nv; laiEstPintar(); } else laiEstRefrescar();
    setTimeout(mira, 2000);
  };
  laiEstPintar();
  mira();
}

/* ---- la sección ESTILO del panel ---- */
function laiPanelEstilo(dev, apply) {
  const caja = el('div', 'laiestilo');
  const sel = document.createElement('select');
  sel.className = 'laisel';
  sel.setAttribute('aria-label', T('Estilo'));
  sel.onchange = () => { if (sel.value === (dev.params.est || '')) return; H.push(); dev.params.est = sel.value; apply('est', sel.value); ant = ''; };
  const fs = el('div', 'modrow'); fs.appendChild(sel);
  const kn = c1Knob(LAI_DEF('fza'), dev, apply, { size: 36 });
  const nota = el('div', 'laimod');
  const f2 = el('div', 'laifila laiestfila'); f2.append(kn, nota);
  const bt = el('button', 'sw'); bt.type = 'button'; bt.textContent = T('Estilos…');
  bt.title = T('Reunir material, entrenar en Underfit y ver los estilos');
  bt.onclick = () => laiEstilosDialogo(dev);
  const f3 = el('div', 'laifila'); f3.appendChild(bt);
  caja.append(fs, f2, f3);
  let ant = '';
  const pinta = () => {
    if (!caja.isConnected) return;
    const medium = laiModelo(dev) === 'medium', est = laiEstilos(), id = String(dev.params.est || '');
    const conocido = !id || est.some(x => x.id === id);
    const tx = !medium ? T('Los estilos son de MEDIUM')
      : !LAI_MAC.est ? laiTL('Con Loop Kreaitor para Mac')
        : !laiMacConEstilos() ? laiTL('Actualiza Loop Kreaitor para Mac')
          : id && !conocido ? laiTL('Ese estilo ya no está en el Mac')
            : !est.length ? T('Todavía no hay estilos: Estilos…') : '';
    const clave = [medium, id, tx, est.map(x => x.id + ':' + x.paso).join('|'), IDIOMA].join('#');
    if (clave === ant) return;
    ant = clave;
    sel.textContent = '';
    sel.appendChild(new Option(T('Ninguno'), ''));
    let grupo = null, g = null;
    est.forEach(x => {
      if (x.nombre !== grupo) { grupo = x.nombre; g = document.createElement('optgroup'); g.label = x.nombre; sel.appendChild(g); }
      const o = new Option(x.paso != null ? laiEstiloNombre(x) : x.nombre, x.id); o.setAttribute('translate', 'no'); g.appendChild(o);
    });
    if (id && !conocido) sel.appendChild(new Option(id.split('/').pop().replace(/\.safetensors$/, '') + ' ?', id));
    sel.value = id;
    sel.disabled = !medium;
    kn.classList.toggle('apagado', !medium || !id);
    nota.textContent = tx;
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

/* ---- dónde vive y qué pide ---- */
/* La pista donde está puesto, si puede llevar clips de audio: una pista de
   audio, un grupo o una Drum Aux. En una pista MIDI, un retorno o el máster no
   hay dónde dejar el loop. */
function laiPista(dev) {
  const c = rndCanal(dev);
  return c && (P.tracks || []).includes(c) && clipsDeAudio(c) ? c : null;
}
/* La petición, con lo que diga el proyecto en el sitio donde va a caer el
   clip: el compás del cabezal en el Lanzador, el cabezal en el arreglo. */
function laiPeticion(dev, at) {
  if (at == null) at = volcarDesde();
  const bpm = Math.round(tempoEn(at) * 100) / 100;
  const n = barraEn(at).n || P.sigN || 4;
  const comp = LAI_COMPASES[clamp(Math.round(+dev.params.comp), 0, LAI_COMPASES.length - 1)];
  const raiz = (((P.key && P.key.root) | 0) % 12 + 12) % 12, esc = (P.key && P.key.scale) || 'Cromática';
  const en = LAI_ESCALA_EN[esc] || null;
  const desc = String(dev.params.desc || '').trim().replace(/[\s,.]+$/, '');
  const partes = [desc];
  if (+dev.params.conT) partes.push(+bpm.toFixed(2) + ' BPM');
  if (+dev.params.conE && en) partes.push(NOTE_NAMES[raiz] + ' ' + en);
  return {
    at, bpm, n, comp, raiz, esc, grados: SCALES[esc] || SCALES['Cromática'], cromatica: !en,
    segundos: (comp + 1) * n * 60 / bpm,           // un compás de margen
    desc, prompt: desc ? partes.join(', ') : ''
  };
}
function laiNombre(dev) {
  const d = String(dev.params.desc || '').trim().split(/[,.]/)[0].trim();
  return 'Loop Kreaitor' + (d ? ' · ' + (d.length > 32 ? d.slice(0, 31) + '…' : d) : '');
}

/* ---- el estado de cada Loop Kreaitor, para el panel ---- */
function laiEstado(devId, txt, frac, err) { LAI.est.set(devId, { txt: txt || '', frac, err: !!err }); }

/* ---- GENERAR ----
   `hueco`, si se pide desde el menú de un hueco vacío del Lanzador. Si no, el
   destino es el de los volcados (`volcarClip`): con el Lanzador delante, un
   hueco libre de la pista desde el compás del cabezal; si no, el arreglo en el
   cabezal. Se decide AL PEDIR: lo que tarde en generarse no mueve el sitio. */
async function laiGenerar(dev, hueco) {
  const t = laiPista(dev);
  if (!t) { toast(T('Loop Kreaitor genera clips de audio: ponlo en una pista de audio')); return null; }
  if (LAI.enMarcha) { toast(T('Loop Kreaitor ya está generando: espera a que acabe')); return null; }
  const enLz = !!hueco || (lzDelante() && !!P.lanz);
  if (enLz && lzTipo(t) !== 'audio') { toast(T('Loop Kreaitor genera clips de audio: ponlo en una pista de audio')); return null; }
  const p = laiPeticion(dev, hueco ? lzInicioCompas(barraEn(Math.max(0, E.playing ? E.position() : (E.startBeat || 0))).bar) : null);
  if (!p.prompt) { toast(T('Escribe primero qué loop quieres')); return null; }
  const sem = crypto.getRandomValues(new Uint32Array(1))[0];
  const id = 'l' + (++LAI.n), t0 = performance.now();
  LAI.enMarcha = { devId: dev.id, id }; LAI.cancelar = false;
  laiEstado(dev.id, T('Preparando…'), 0);
  try {
    const modelo = laiModelo(dev), nomMod = LAI_MODELO_NOMBRE[modelo];
    const motor = LAI.AJ.simulado && modelo === 'small' ? 'simulado' : await laiMotor(laiMotorGuardado(), modelo);
    let r;
    if (motor === 'nativo' || motor === 'mac') {
      /* El motor nativo y Loop Kreaitor para Mac hablan igual: la petición con su
         modelo, y vuelve audio. El Mac cuenta además si está bajando o
         cargando el modelo. */
      const gen = motor === 'mac' ? laiMacGenerar : q => window.dawningNativo.generarLoop(q);
      /* El estilo, sólo al Mac y sólo con Medium (`laiEstiloPedido`). */
      const est = motor === 'mac' ? laiEstiloPedido(dev, modelo) : null;
      const txGen = motor === 'mac' ? laiTL('Generando {m} en el Mac…').replace('{m}', nomMod) : T('Generando con el motor nativo…');
      laiEstado(dev.id, txGen, null);
      const x = await gen({
        prompt: p.prompt, segundos: p.segundos, semilla: sem, pasos: LAI.PASOS, modelo,
        estilo: est ? est.estilo : null, fuerza: est ? est.fuerza : null,
        progreso: (f, m) => laiEstado(dev.id, m ? laiTL('Generando {m} en el Mac… paso {i} de {n}').replace('{m}', nomMod).replace('{i}', m.i).replace('{n}', m.n) : txGen, f),
        fase: m => laiEstado(dev.id, m.f === 'bajando'
          ? laiTL('Bajando {m} al Mac… {n} de {t}').replace('{m}', nomMod).replace('{n}', laiGB(m.n || 0)).replace('{t}', laiGB(m.total || 0))
          : laiTL('Cargando {m} en el Mac…').replace('{m}', nomMod), m.f === 'bajando' && m.total ? m.n / m.total : null),
        cancelado: () => LAI.cancelar
      });
      if (LAI.cancelar) throw Object.assign(new Error(LAI_CANCELADO), { cancelado: true });
      const ch = (x && x.canales) || [];
      if (!ch[0] || !ch[0].length) throw new Error(T('El motor nativo no ha devuelto audio'));
      r = { L: Float32Array.from(ch[0]), R: Float32Array.from(ch[1] || ch[0]), sr: x.sr || 44100, motor, modelo,
        estilo: est ? est.nombre : null, fuerza: est ? est.fuerza : null };
    } else {
      if (LAI.motor !== motor) { laiEstado(dev.id, T('Cargando el modelo…'), null); await laiPedir({ t: 'cargar', motor }); LAI.motor = motor; }
      r = await laiPedir({ t: 'generar', id, prompt: p.prompt, segundos: p.segundos, pasos: LAI.PASOS, semilla: sem,
        meta: { bpm: p.bpm, raiz: p.raiz, grados: p.grados } });
      r.motor = motor; r.modelo = 'small';
      laiModeloGuardado();
    }
    /* Cancelar después del último paso —mientras decodifica o mide— también
       cancela: lo que se pidió parar no se coloca. */
    const cancelado = () => { if (LAI.cancelar) throw Object.assign(new Error(LAI_CANCELADO), { cancelado: true }); };
    cancelado();
    laiEstado(dev.id, T('Midiendo el tempo y la tónica…'), 1);
    const cL = r.L.slice(), cR = r.R.slice();
    const a = await laiPedir({ t: 'analizar', id: id + 'a', L: cL, R: cR, sr: r.sr, bpm: p.bpm, raiz: p.raiz, grados: p.grados }, [cL.buffer, cR.buffer]);
    cancelado();
    /* La pista o el propio Loop Kreaitor pueden haberse ido mientras tanto. */
    const t2 = laiPista(dev);
    if (!t2) throw new Error(T('Loop Kreaitor ya no está en una pista de audio: el loop no se coloca'));
    const c = laiCandidato(dev, p, r, a, sem);
    const s = (performance.now() - t0) / 1000;
    LAI.res.set(dev.id, { c, p, a, sem, motor: r.motor, s, talCual: !!+dev.params.tono, buf: BUFFERS.get(c.bufId),
      hueco: hueco || null, volcado: null, v: (LAI.res.get(dev.id) || { v: 0 }).v + 1 });
    laiPurgar();
    laiEstado(dev.id, T('Listo en {s} s · {m}').replace('{s}', s.toFixed(1)).replace('{m}', laiTL(LAI_NOMBRE_MOTOR[r.motor] || r.motor)), null);
    /* Suena solo al acabar, con la canción; si ya sonaba el anterior, lo
       sustituye en el siguiente punto de la rejilla. */
    laiEscuchar(dev, true);
    return c;
  } catch (e) {
    if (e.cancelado || e.message === LAI_CANCELADO) laiEstado(dev.id, T('Cancelado'), null);
    else { laiEstado(dev.id, e.message || String(e), null, true); toast(T('Loop Kreaitor: ') + (e.message || e), 7000); }
    return null;
  } finally { LAI.enMarcha = null; LAI.cancelar = false; }
}
/* Cancelar en mitad de un paso de la GPU no se puede: el paso acaba y el
   Worker mira la marca antes del siguiente. Mientras baja, corta la descarga. */
function laiCancelar() {
  if (!LAI.enMarcha) return;
  LAI.cancelar = true;
  if (LAI.w) LAI.w.postMessage({ t: 'cancelar' });
  laiEstado(LAI.enMarcha.devId, T('Cancelando al final del paso…'), null);
}

/* ---- ESCUCHAR Y VOLCAR (10-oct-2026) ----
   Lord Labsubs: «cuando acabe de generar no lo vuelque… prefiero escuchar el
   resultado y, si me gusta, volcarlo. Si encuentra ya un clip ocupando esa
   posición, en el siguiente compás libre. ¿Funciona también en la vista
   Lanzador?». Eligió escucharlo CON LA CANCIÓN, que suene solo al acabar de
   generar, que en el Lanzador lo volcado siga sonando sin corte y una toma.
   Lo generado es un CANDIDATO: un clip que no está en el proyecto (`r.c`),
   con su audio registrado —los lectores de warp lo necesitan para sonar—
   pero fuera del navegador de muestras y de «Cargar muestra…» (`LAI_CAND`),
   fuera de las muestras sin usar y fuera de lo que se guarda. Suena por el
   motor del Lanzador (`E.lzPrevia`). VOLCAR lo mete en el proyecto con un
   paso de deshacer.
   Lo que se decide con el análisis (ver el banner):
   · el tempo del clip es el MEDIDO si el audio tiene un pulso que lo diga
     (`distingue`), y el pedido si no; el flux lo lleva al del proyecto;
   · el bucle empieza en el primer pulso medido —sin pulso, en el principio—
     y dura los compases pedidos a ese tempo; si no cabe, se apoya en el final;
   · TRANSPORTAR, la tónica, sólo con altura clara y escala en el proyecto;
   · la ganancia del clip deja el pico a −1 dBFS si sale más alto. */
const LAI_CAND = new Set();
const laiEsCandidato = id => LAI_CAND.has(id);
const LAI_PREVIA = { devId: null, tid: null };
const laiSuena = devId => LAI_PREVIA.devId === devId && !!E && E.playing;
function laiCandidato(dev, p, r, a, sem) {
  const sr = r.sr, n = r.L.length;
  const bpmClip = a.distingue ? a.bpmLoop : p.bpm;
  const lb = Math.max(1, Math.round(p.comp * p.n * 60 / bpmClip * sr));
  let i0 = a.distingue ? Math.round(a.fase * sr) : 0;
  if (i0 + lb > n) i0 = Math.max(0, n - lb);
  const largo = Math.min(lb, n - i0);
  const L = r.L.subarray(i0, i0 + largo), R = r.R.subarray(i0, i0 + largo);
  let pico = 0;
  for (let i = 0; i < largo; i++) { const x = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (x > pico) pico = x; }
  const dbPico = pico > 0 ? 20 * Math.log10(pico) : -Infinity;
  const gain = dbPico > -1 ? Math.round((-1 - dbPico) * 10) / 10 : 0;
  const transp = !+dev.params.tono && !p.cromatica && !a.sinAltura ? a.transp : 0;
  const b = ctx.createBuffer(2, largo, sr);
  b.copyToChannel(L, 0); b.copyToChannel(R, 1);
  const nombre = laiNombre(dev), len = p.comp * p.n;
  const bufId = addBuffer(b, nombre);
  LAI_CAND.add(bufId);
  return {
    id: uid('c'), name: nombre, bufId, start: 0, offset: 0,
    len, loop: true, loopA: 0, loopLen: len, fin: 0, fout: 0,
    gain, warp: true, algo: 'gr', clipBpm: bpmClip, transpose: transp,
    wp: { grain: 2048, cycle: 1024, xcorr: false, s950sr: 26040, s950cut: 12000, s950res: 0.9, plock: 0, ptrans: 0, formant: 0 },
    loopai: { prompt: p.prompt, semilla: sem, pedido: p.bpm, medido: a.distingue ? a.bpmLoop : null, transp, motor: r.motor, modelo: r.modelo || 'small', estilo: r.estilo || null, fuerza: r.estilo ? r.fuerza : null }
  };
}
/* Los audios de candidatos que ya no son de nadie —sustituidos por «Otra», o
   de un Loop Kreaitor que se fue— se sueltan, salvo los que todavía suenan o están
   en el proyecto. */
function laiPurgar() {
  const vivos = new Set();
  LAI.res.forEach(r => { if (r.c) vivos.add(r.c.bufId); });
  if (E) E.lz.forEach(st => st.reps.forEach(x => { if (x.cl && x.cl.bufId) vivos.add(x.cl.bufId); }));
  const usados = new Set(usedBuffers());
  [...LAI_CAND].forEach(id => {
    if (vivos.has(id)) return;
    LAI_CAND.delete(id);
    if (usados.has(id)) return;
    BUFFERS.delete(id); PEAKS.delete(id); BUFNAMES.delete(id); ORIG.delete(id);
    if (E && E.unregisterBuffer) E.unregisterBuffer(id);
  });
}
/* ¿Sigue en el proyecto lo volcado? Deshacer —o borrarlo a mano— lo vuelve a
   dejar como candidato, que se puede escuchar y volcar otra vez. */
function laiVolcadoVivo(r) {
  if (!r || !r.volcado) return false;
  const id = r.c.id;
  if ((P.tracks || []).some(t => t.clips.some(c => c.id === id) || (t.slots || []).some(c => c && c.id === id))) return true;
  r.volcado = null; LAI_CAND.add(r.c.bufId); r.v++;
  return false;
}
/* El primer compás, desde el que contiene a `desde`, en el que el clip cabe
   entero sin pisar ningún clip de la pista. */
function laiSitioLibre(t, desde, len) {
  const choca = a => t.clips.some(c => c.start < a + len - 1e-6 && c.start + c.len > a + 1e-6);
  let k = barraEn(Math.max(0, desde)).bar;
  for (let i = 0; i < 100000; i++, k++) { const a = lzInicioCompas(k); if (!choca(a)) return a; }
  return lzInicioCompas(k);
}
/* VOLCAR: con el Lanzador delante —o si se generó desde el menú de un hueco—,
   al hueco: el del menú si sigue libre, si no el elegido o el primero libre,
   y si se estaba escuchando sigue sonando sin corte. Con el arreglo, en el
   compás del cabezal o, si está ocupado, en el primero libre detrás; la
   escucha acaba en el siguiente punto de la rejilla y la pista vuelve a su
   arreglo, que ya lo lleva. Un paso de deshacer. */
function laiVolcar(dev) {
  const r = LAI.res.get(dev.id);
  if (!r || !r.c || laiVolcadoVivo(r)) return null;
  const t = laiPista(dev);
  if (!t) { toast(T('Loop Kreaitor genera clips de audio: ponlo en una pista de audio')); return null; }
  const enLz = (lzDelante() && !!P.lanz) || !!r.hueco;
  if (enLz && lzTipo(t) !== 'audio') { toast(T('Loop Kreaitor genera clips de audio: ponlo en una pista de audio')); return null; }
  const c = r.c, ti = P.tracks.indexOf(t), sonaba = laiSuena(dev.id);
  H.push();
  c.id = uid('c');
  let aviso;
  if (enLz) {
    const sl = lzAsegurar(t), h = r.hueco;
    const s = h && h.ti === ti && h.s < sl.length && !sl[h.s] ? h.s : lzHuecoLibre(ti);
    c.start = 0; c.loopA = 0;
    sl[s] = c;
    if (!(sonaba && E.lzPreviaVolcada(t, c, s)) && LAI_PREVIA.devId === dev.id) laiPararPrevia();
    if (LAI_PREVIA.devId === dev.id) { LAI_PREVIA.devId = null; LAI_PREVIA.tid = null; }
    lzSeleccionar(ti, s);
    r.volcado = { s };
    aviso = T('Volcado en el Lanzador, escena {e}').replace('{e}', P.lanz.escenas[s].name);
    renderAll();
  } else {
    const pos = E.playing ? E.position() : (E.startBeat || 0);
    const desde = lzInicioCompas(barraEn(Math.max(0, pos)).bar);
    const at = laiSitioLibre(t, desde, c.len);
    c.start = at;
    t.clips.push(c);
    if (LAI_PREVIA.devId === dev.id) laiPararPrevia();
    setSelection([c.id], c.id);
    clipsTocados([c.id], [t]);
    r.volcado = { at };
    aviso = T('Volcado en el compás {n}').replace('{n}', barraEn(at).bar + 1) + (at > desde + 1e-6 ? ' · ' + T('el del cabezal estaba ocupado') : '');
  }
  LAI_CAND.delete(c.bufId);
  r.v++;
  toast(aviso);
  return c;
}

/* TRANSPORTAR o TAL CUAL sobre el último loop: el volcado, si sigue en su
   sitio, o el candidato —y si suena, se vuelve a lanzar en el siguiente punto
   de la rejilla con el tono nuevo—. El botón ya ha apilado su deshacer. */
function laiRetono(dev) {
  const r = LAI.res.get(dev.id); if (!r) return;
  r.talCual = !!+dev.params.tono;
  const tr = !r.talCual && !r.p.cromatica && !r.a.sinAltura ? r.a.transp : 0;
  if (laiVolcadoVivo(r)) {
    const id = r.c.id;
    const t = P.tracks.find(x => x.clips.some(c => c.id === id) || (x.slots || []).some(c => c && c.id === id));
    const c = t.clips.find(x => x.id === id) || t.slots.find(x => x && x.id === id);
    c.transpose = tr; c.loopai.transp = tr;
    clipsTocados([c.id], [t]);
  } else {
    r.c.transpose = tr; r.c.loopai.transp = tr;
    const t = laiPista(dev);
    if (laiSuena(dev.id) && t) E.lzPrevia(t, r.c);
  }
  r.v++;
}
/* Lo que se dice del último resultado: el tempo, la tónica, de dónde salió y
   dónde está. */
function laiResumen(r) {
  const a = r.a, p = r.p, c = r.c;
  const tempo = !a.distingue ? T('Sin pulso claro: va al tempo pedido, {b} BPM').replace('{b}', +p.bpm.toFixed(2))
    : a.sigue ? T('Medido a {b} BPM: sigue al tempo pedido').replace('{b}', a.bpmLoop.toFixed(2))
      : T('Medido a {b} BPM: el flux lo lleva a {p}').replace('{b}', a.bpmLoop.toFixed(2)).replace('{p}', +p.bpm.toFixed(2));
  const ton = NOTE_NAMES[a.ton.raiz] + ' ' + T(a.ton.menor ? 'Menor natural' : 'Mayor').toLowerCase();
  const tono = a.sinAltura ? T('Sin altura clara: no se transporta')
    : p.cromatica ? T('Suena en {t}; el proyecto no tiene escala').replace('{t}', ton)
      : c.transpose ? T('Suena en {t}: transportado {s} st').replace('{t}', ton).replace('{s}', (c.transpose > 0 ? '+' : '−') + Math.abs(c.transpose))
        : a.transp && r.talCual ? T('Suena en {t}: sin transportar').replace('{t}', ton)
          : T('Suena en {t}: en la escala').replace('{t}', ton);
  const donde = !r.volcado ? T('Sin volcar: Escuchar lo toca con la canción; Volcar lo deja en la pista')
    : r.volcado.s != null && P.lanz && P.lanz.escenas[r.volcado.s] ? T('Volcado en el Lanzador, escena {e}').replace('{e}', P.lanz.escenas[r.volcado.s].name)
      : T('Volcado en el compás {n}').replace('{n}', barraEn(r.volcado.at || 0).bar + 1);
  return [tempo, tono, T('Semilla') + ' ' + r.sem + ' · ' + LAI_MODELO_NOMBRE[(r.c.loopai && r.c.loopai.modelo) || 'small'] + ' · ' + laiTL(LAI_NOMBRE_MOTOR[r.motor] || r.motor)
    + (r.c.loopai && r.c.loopai.estilo ? ' · ' + T('estilo') + ' ' + r.c.loopai.estilo + ' ' + Math.round(100 * r.c.loopai.fuerza) + ' %' : '')
    + ' · ' + r.s.toFixed(1) + ' s', donde];
}
/* ESCUCHAR: el candidato suena con la canción, por la pista del Loop Kreaitor, en el
   siguiente punto de la rejilla del Lanzador; si el transporte está parado,
   lo arranca. Otra vez, para —también en el siguiente punto—. `auto` es la
   escucha que arranca sola al acabar de generar: si ya sonaba, sustituye. */
function laiEscuchar(dev, auto) {
  if (!auto && laiSuena(dev.id)) { laiPararPrevia(); return; }
  const r = LAI.res.get(dev.id), t = laiPista(dev);
  if (!r || !r.c || !t || !E || laiVolcadoVivo(r) || lzTipo(t) !== 'audio') return;
  if (LAI_PREVIA.devId && LAI_PREVIA.devId !== dev.id && E.playing) laiPararPrevia();
  navParar();
  if (ctx.state === 'suspended') ctx.resume();
  if (!E.playing) play();
  E.lzPrevia(t, r.c);
  LAI_PREVIA.devId = dev.id; LAI_PREVIA.tid = t.id;
  invalidar('lanz');
}
function laiPararPrevia() {
  const t = LAI_PREVIA.tid != null ? (P.tracks || []).find(x => x.id === LAI_PREVIA.tid) : null;
  if (t && E) E.lzPreviaFin(t);
  LAI_PREVIA.devId = null; LAI_PREVIA.tid = null;
  invalidar('lanz');
}

/* ---- el panel: PETICIÓN, RESULTADO y MOTOR, cada uno en el `propio` de su
   sección. Lo que cambia mientras se genera —el estado, la barra, el botón—
   lo pone al día UNA función de `PANEL_DRAW` que sólo escribe si cambia. ---- */
const LAI_DEF = k => DEVICES.loopai.p.find(x => x.k === k);
function laiPanelPeticion(dev, apply) {
  const caja = el('div', 'laicaja');
  caja.dataset.lai = dev.id;
  const tx = document.createElement('textarea');
  tx.className = 'laidesc'; tx.rows = 3; tx.spellcheck = false;
  tx.placeholder = T('Describe el loop, en inglés: «Deep techno drum loop, punchy kick»');
  tx.value = dev.params.desc || '';
  tx.setAttribute('aria-label', T('Descripción'));
  tx.onchange = () => { if (tx.value === (dev.params.desc || '')) return; H.push(); dev.params.desc = tx.value; apply('desc', tx.value); };
  tx.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); tx.onchange(); laiGenerar(dev); } };
  caja.appendChild(tx);
  const f1 = el('div', 'laifila');
  const ej = document.createElement('select');
  ej.className = 'laiej';
  ej.appendChild(new Option(T('Ejemplos…'), ''));
  LAI_EJEMPLOS.forEach(([n, f], i) => ej.appendChild(new Option(T(n), String(i))));
  ej.onchange = () => {
    const x = LAI_EJEMPLOS[+ej.value]; ej.value = '';
    if (!x) return;
    H.push(); tx.value = dev.params.desc = x[1]; apply('desc', x[1]);
  };
  /* En una `.modrow`, que es donde los desplegables de destino ya tienen su
     estilo en todos los temas. */
  { const fe = el('div', 'modrow'); fe.appendChild(ej); f1.appendChild(fe); }
  ['comp', 'conT', 'conE'].forEach(k => f1.appendChild(swBoton(LAI_DEF(k), dev, apply, { ancho: 1 })));
  caja.appendChild(f1);
  const pide = el('div', 'laipide');
  caja.appendChild(pide);
  const f2 = el('div', 'laifila');
  const gen = el('button', 'laigen');
  gen.type = 'button';
  /* Los dos rótulos dentro, superpuestos (`.anchofijo`): el botón no cambia de
     ancho al pasar de Generar a Cancelar y no empuja la barra. */
  [T('Generar'), T('Cancelar')].forEach(x => { const sp = el('span'); sp.textContent = x; gen.appendChild(sp); });
  gen.classList.add('anchofijo');
  gen.onclick = () => {
    if (LAI.enMarcha && LAI.enMarcha.devId === dev.id) { laiCancelar(); return; }
    if (tx.value !== (dev.params.desc || '')) tx.onchange();
    laiGenerar(dev);
  };
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(gen, 'boton|' + ref + '|loopai|' + dev.id, null);
  const col = el('div', 'laicol');
  const barra = el('div', 'laibarra'); const bi = el('i'); barra.appendChild(bi);
  const est = el('div', 'laiest');
  est.setAttribute('role', 'status');
  col.append(barra, est);
  f2.append(gen, col);
  caja.appendChild(f2);
  let ant = '';
  const pinta = () => {
    if (!caja.isConnected) return;
    const t = laiPista(dev), p = laiPeticion(dev);
    const ocupado = LAI.enMarcha, mio = ocupado && ocupado.devId === dev.id;
    const st = LAI.est.get(dev.id) || {};
    const txPide = !t ? T('Loop Kreaitor genera clips de audio: ponlo en una pista de audio')
      : T('Pide {c} × {n} pulsos a {b} BPM · {e} → {s} s').replace('{c}', p.comp).replace('{n}', p.n).replace('{b}', +p.bpm.toFixed(2))
        .replace('{e}', p.cromatica ? T('sin escala') : NOTE_NAMES[p.raiz] + ' ' + T(p.esc).toLowerCase()).replace('{s}', p.segundos.toFixed(1));
    const clave = [txPide, !!t, !!ocupado, mio, st.txt, st.err, st.frac == null ? -1 : Math.round(st.frac * 200)].join('|');
    if (clave === ant) return;
    ant = clave;
    if (pide.textContent !== txPide) pide.textContent = txPide;
    gen.disabled = !t || (ocupado && !mio);
    gen.classList.toggle('on', !!mio);
    gen.children[0].classList.toggle('oculto', !!mio);
    gen.children[1].classList.toggle('oculto', !mio);
    if (est.textContent !== (st.txt || '')) { est.textContent = st.txt || ''; est.title = st.txt || ''; }
    est.classList.toggle('mal', !!st.err);
    bi.style.transform = 'scaleX(' + (st.frac == null ? (mio ? 1 : 0) : clamp(st.frac, 0, 1)) + ')';
    barra.classList.toggle('indef', !!mio && st.frac == null);
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
function laiPanelResultado(dev, apply) {
  const caja = el('div', 'laires');
  const cv = el('canvas', 'lefovis laionda');
  cv.width = 440; cv.height = 76;
  const lineas = el('div', 'lailin');
  const f = el('div', 'laifila');
  const oir = el('button', 'sw'); oir.type = 'button';
  [T('Escuchar'), T('Parar')].forEach(x => { const sp = el('span'); sp.textContent = x; oir.appendChild(sp); });
  oir.classList.add('anchofijo');
  oir.onclick = () => laiEscuchar(dev);
  oir.title = T('Lo toca con la canción, por esta pista, desde el siguiente compás');
  const volc = el('button', 'sw'); volc.type = 'button'; volc.textContent = T('Volcar');
  volc.title = T('Deja el loop en la pista: en el arreglo, en el primer compás libre desde el cabezal; en el Lanzador, en un hueco');
  volc.onclick = () => laiVolcar(dev);
  const otra = el('button', 'sw'); otra.type = 'button'; otra.textContent = T('Otra');
  otra.title = T('Genera otro con la misma petición y otra semilla');
  otra.onclick = () => laiGenerar(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) { mapRegistrar(oir, 'boton|' + ref + '|loopaiOir|' + dev.id, null); mapRegistrar(volc, 'boton|' + ref + '|loopaiVolcar|' + dev.id, null); }
  /* TRANSPORTAR / TAL CUAL va aquí y no en la petición: decide qué se hace con
     lo que sale, y cambiarlo cambia también el último loop (`laiRetono`). */
  f.append(oir, volc, otra, swBoton(LAI_DEF('tono'), dev, apply, { ancho: 1, luego: () => laiRetono(dev) }));
  caja.append(cv, lineas, f);
  let ver = -1, sonaba = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const r = LAI.res.get(dev.id), suena = laiSuena(dev.id), volcado = laiVolcadoVivo(r);
    oir.disabled = !r || volcado || !laiPista(dev); volc.disabled = !r || volcado || !laiPista(dev);
    otra.disabled = !r || !!LAI.enMarcha || !laiPista(dev);
    if (suena !== sonaba) { sonaba = suena; oir.classList.toggle('on', suena); oir.children[0].classList.toggle('oculto', suena); oir.children[1].classList.toggle('oculto', !suena); }
    const v = r ? r.v : 0;
    if (v === ver) return;
    ver = v;
    lineas.textContent = '';
    (r ? laiResumen(r) : [T('Todavía no ha generado nada')]).forEach(x => { const d = el('div'); d.textContent = x; lineas.appendChild(d); });
    laiDibujarOnda(cv, r && r.buf, dev);
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* La onda del último loop, volcado o no: picos por columna, en el color de la familia. */
function laiDibujarOnda(cv, buf, dev) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height;
  g.clearRect(0, 0, W, H2);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2);
  g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, H2 / 2 + 0.5); g.lineTo(W, H2 / 2 + 0.5); g.stroke();
  if (!buf) return;
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const por = L.length / W;
  g.fillStyle = colorFam(dev.type) || TEMA.famGen;
  for (let x = 0; x < W; x++) {
    let m = 0;
    for (let i = Math.floor(x * por), f = Math.min(L.length, Math.floor((x + 1) * por)); i < f; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > m) m = v; }
    const h = Math.max(1, Math.min(1, m) * (H2 / 2 - 2));
    g.fillRect(x, H2 / 2 - h, 1, 2 * h);
  }
}
/* MOTOR: el MODELO —SMALL o MEDIUM— y, para Small, el motor; debajo, cómo
   está el modelo del navegador y cómo está Loop Kreaitor para Mac, que se mira solo
   cada pocos segundos mientras el panel está a la vista —si ya ha estado
   alguna vez en este ordenador: `laiMacConocido`—. «Loop Kreaitor para Mac…»
   abre el diálogo que lo instala. */
function laiPanelMotor(dev, apply) {
  const caja = el('div', 'laimotor');
  const sel = document.createElement('select');
  sel.className = 'laisel';
  LAI_MOTORES.forEach(([k, n]) => { if (k !== 'nativo' || laiNativo()) sel.appendChild(new Option(k === 'mac' ? laiTL(n).replace(/^Mac\b/, LAI_SO_NOMBRE) : T(n), k)); });
  sel.value = laiMotorGuardado();
  if (sel.selectedIndex < 0) sel.value = 'auto';
  sel.setAttribute('aria-label', T('Motor'));
  sel.onchange = () => { try { localStorage.setItem('dawning.loopaiMotor', sel.value); } catch (e) { globalThis.calla?.(e) } };
  const fs = el('div', 'modrow');
  fs.append(swBoton(LAI_DEF('mod'), dev, apply, { ancho: 1 }), sel);
  const mod = el('div', 'laimod'), mac = el('div', 'laimod laimacl');
  const olv = el('button', 'sw'); olv.type = 'button'; olv.textContent = T('Olvidar el modelo');
  olv.title = T('Borra de este navegador los 683 MB del modelo; se vuelven a bajar la próxima vez');
  olv.onclick = async () => { await laiOlvidar(); ant = ''; };
  const ins = el('button', 'sw'); ins.type = 'button'; ins.textContent = laiTL('Loop Kreaitor para Mac…');
  ins.title = laiTL('Instalar Loop Kreaitor para Mac, ver cómo está o quitarlo');
  ins.onclick = () => laiMacDialogo(LAI_MAC.est ? 'estado' : 'instalar');
  const bs = el('div', 'laifila'); bs.append(olv, ins);
  caja.append(fs, mod, mac, bs);
  let ant = '', antMac = '';
  const txt = () => T({
    cache: 'Modelo guardado en este navegador',
    falta: 'El modelo, 683 MB, se baja de Hugging Face la primera vez y se queda guardado',
    'sin-cache': 'Este navegador no puede guardar el modelo: se baja en cada sesión'
  }[LAI.modelo] || 'Mirando si el modelo está guardado…');
  const pinta = () => {
    if (!caja.isConnected) return;
    const medium = laiModelo(dev) === 'medium';
    const t = medium ? laiTL('Medium corre en Loop Kreaitor para Mac') : T('Navegador: ') + txt();
    if (t !== ant) { ant = t; mod.textContent = t; }
    const tm = laiMacLinea(laiModelo(dev));
    if (tm !== antMac) { antMac = tm; mac.textContent = tm; mac.classList.toggle('on', !!LAI_MAC.est); }
    sel.disabled = medium;
    olv.disabled = LAI.modelo !== 'cache' || !!LAI.enMarcha;
    if (laiMacConocido() && !laiMacVivo() && !LAI_MAC.conectando && Date.now() - LAI_MAC.mirado > 5000) laiMacConectar(800);
  };
  laiModeloGuardado();
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}

})(); // ── fin de los nombres propios
