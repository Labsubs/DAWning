/* ============================================================================
   LOOPAI · el Worker (ver el banner LOOPAI del hilo principal)
   Stable Audio 3 Small entero —texto, duración, muestreador y decodificador—
   y el análisis de lo que sale, fuera del hilo principal: un paso de la DiT
   son 340 ms en la GPU de un Mac y 30 s en la CPU, y aunque ONNX Runtime
   espere a la GPU sin bloquear, crear las sesiones, tokenizar y mover 1 MB
   por paso sí bloquean. Es un Worker de MÓDULO que se construye con este
   texto (`laiWorker`), con la `fft` del bloque compartido inyectada delante:
   el análisis la necesita y un Worker no ve el ámbito de la página.
   Transcrito de la página de medida (`loopai/medida.html`), que es donde se
   midió contra el modelo de verdad; lo que cambia es que aquí los errores y
   las fases viajan como CÓDIGOS y los traduce la página, y que hay un mensaje
   `analizar` que no necesita el modelo —lo usa también el motor nativo—.
   ========================================================================== */
let ort = null, tok = null, AJ = null, cancelar = false, motorVivo = null;
const S = {};                    // sesiones: te, nc, dit, dec
const post = (m, tr) => self.postMessage(m, tr || []);
const ESPERA = {
  te:  { in: { input_ids: 'int64', attention_mask: 'int64' }, out: ['last_hidden_state'] },
  nc:  { in: { seconds: 'float32' }, out: ['embedding'] },
  dit: { in: { x: 'float32', t: 'float32', cross_attn_cond: 'float32', global_embed: 'float32', local_add_cond: 'float32', padding_mask: 'bool' }, out: ['out'] },
  dec: { in: { latents: 'float32' }, out: ['audio'] }
};
const GRAFOS = [
  ['te', 'onnx/text_encoder_q4.onnx', 'onnx/text_encoder_q4_chunks.json'],
  ['nc', 'onnx/number_conditioner.onnx', 'onnx/number_conditioner_chunks.json'],
  ['dit', 'onnx/dit_q4.onnx', 'onnx/dit_q4_chunks.json'],
  ['dec', 'onnx/decoder_q4.onnx', 'onnx/decoder_q4_chunks.json']
];
const PEQUENOS = ['config.json', 'tokenizer/tokenizer.json', 'tokenizer/tokenizer_config.json'];
const CANCELADO = 'loopai-cancelado';
/* Un fallo que la página sabe decir: código y lo que haga falta para el texto. */
class LaiFallo extends Error { constructor(codigo, x, y) { super(codigo); this.codigo = codigo; this.x = x || ''; this.y = y || ''; } }

async function cache() { try { return self.caches ? await caches.open(AJ.CACHE) : null; } catch (e) { return null; } }
/* LO QUE SE DESCARGA (banner de la interfaz, delante de LOOPAI): la huella de
   cada archivo viaja en AJ. Éste es otro ámbito, así que la cuenta va aquí. */
async function huella(ab) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', ab));
  let s = ''; for (const x of h) s += x.toString(16).padStart(2, '0');
  return s;
}
async function codigoConHuella(url, sha, nombre, codigo) {
  let ab;
  try { const r = await fetch(url); if (!r.ok) throw 0; ab = await r.arrayBuffer(); } catch (e) { throw new LaiFallo(codigo); }
  if (!sha || await huella(ab) !== sha) throw new LaiFallo('huella', nombre);
  return ab;
}
const urlDe = (ab, tipo) => URL.createObjectURL(new Blob([ab], { type: tipo || 'text/javascript' }));

/* Un archivo del modelo: de la caché si está y mide lo que debe, si no de la
   red, con progreso. Un trozo de pesos tiene un tamaño escrito en su manifiesto
   y se exige: una descarga cortada no se guarda y no se le da a ONNX Runtime,
   que con un trozo corto falla con un mensaje que no dice cuál. */
async function traer(rel, tam, prog) {
  const url = AJ.BASE + rel, c = await cache();
  if (c) {
    try {
      const r = await c.match(url);
      if (r) {
        const ab = await r.arrayBuffer();
        if (ab.byteLength && (!tam || ab.byteLength === tam)) { prog(ab.byteLength, 'cache'); return ab; }
        await c.delete(url);
      }
    } catch (e) { }
  }
  /* Se baja del commit fijo (AJ.BAJAR) y se guarda con la clave de siempre (url). */
  let r;
  try { r = await fetch(AJ.BAJAR + rel); } catch (e) { throw new LaiFallo('red', rel); }
  if (!r.ok) throw new LaiFallo('http', rel, r.status);
  const lee = r.body.getReader(), trozos = [];
  let n = 0;
  for (;;) {
    if (cancelar) { try { lee.cancel(); } catch (e) { } throw new Error(CANCELADO); }
    const { done, value } = await lee.read();
    if (done) break;
    trozos.push(value); n += value.length; prog(value.length, 'red');
  }
  if (tam && n !== tam) throw new LaiFallo('corto', rel, n + ' / ' + tam);
  const u = new Uint8Array(n); let o = 0;
  for (const t of trozos) { u.set(t, o); o += t.length; }
  if (!AJ.HUELLA || !AJ.HUELLA[rel] || await huella(u) !== AJ.HUELLA[rel]) throw new LaiFallo('huella', rel);
  if (c) { try { await c.put(url, new Response(u, { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { } }
  return u.buffer;
}

async function cargarOrt() {
  if (ort) return ort;
  /* El código, el .mjs y el .wasm, comprobados y desde un Blob (LO QUE SE DESCARGA). */
  const H = AJ.HUELLA_ORT || {};
  const [js, mjs, wasm] = await Promise.all(['ort.min.mjs', AJ.ORT_MJS, AJ.ORT_WASM]
    .map(f => codigoConHuella(AJ.ORT + f, H[f], f, 'sin-ort')));
  const u = urlDe(js);
  try { ort = await import(u); } catch (e) { throw new LaiFallo('sin-ort'); } finally { URL.revokeObjectURL(u); }
  /* Los dos por Blob, y no el .wasm por `wasmBinary`: con el .mjs en un Blob y
     `wasmBinary`, la sesión no llega a crearse nunca (medido, 15-nov-2026). */
  ort.env.wasm.wasmPaths = { mjs: urlDe(mjs), wasm: urlDe(wasm, 'application/wasm') };
  /* Los hilos de WebAssembly piden SharedArrayBuffer, y eso pide que la página
     esté aislada (COOP/COEP). Sin aislamiento, un hilo: va igual, más despacio. */
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  return ort;
}

/* Los tamaños de los .onnx no vienen en ningún manifiesto; para la barra se
   usan los medidos el 9-oct-2026, y la descarga real manda. */
const TAM_ONNX = { 'onnx/text_encoder_q4.onnx': 2232988, 'onnx/number_conditioner.onnx': 798844, 'onnx/dit_q4.onnx': 5929366, 'onnx/decoder_q4.onnx': 1653261,
  'config.json': 1145, 'tokenizer/tokenizer.json': 34362428, 'tokenizer/tokenizer_config.json': 469 };
const TAM_TROZOS = 98304000 + 99418112 + 14811136 + 96468992 + 99614720 + 99614720 + 84451328 + 44894208;
const TOTAL = Object.values(TAM_ONNX).reduce((a, b) => a + b, 0) + TAM_TROZOS + 1500;

/* Qué hay en la caché, sin bajar nada. */
async function estadoCache() {
  const c = await cache();
  if (!c) return { cache: false, completo: false, total: TOTAL };
  let todos = true;
  const urls = new Set((await c.keys()).map(r => r.url));
  const hay = rel => { if (urls.has(AJ.BASE + rel)) return true; todos = false; return false; };
  for (const p of PEQUENOS) hay(p);
  for (const [, g, man] of GRAFOS) {
    hay(g);
    if (hay(man)) {
      try { const m = await (await c.match(AJ.BASE + man)).json(); for (const t of m.chunks) hay('onnx/' + t.name); } catch (e) { todos = false; }
    }
  }
  return { cache: true, completo: todos, total: TOTAL, cargado: motorVivo };
}

async function olvidar() {
  const c = await cache(); let n = 0;
  if (c) for (const r of await c.keys()) if (r.url.startsWith(AJ.BASE)) { await c.delete(r); n++; }
  for (const k of Object.keys(S)) { try { await S[k].release(); } catch (e) { } delete S[k]; }
  tok = null; motorVivo = null;
  return n;
}

function comprobarFirma(clave, ses) {
  const e = ESPERA[clave], fallos = [], meta = {};
  (ses.inputMetadata || []).forEach(m => { meta[m.name] = m; });
  for (const [nombre, tipo] of Object.entries(e.in)) {
    if (!ses.inputNames.includes(nombre)) fallos.push('-' + nombre);
    else if (meta[nombre] && meta[nombre].type && meta[nombre].type !== tipo) fallos.push(nombre + ':' + meta[nombre].type);
  }
  for (const n of e.out) if (!ses.outputNames.includes(n)) fallos.push('-' + n);
  return fallos;
}

/* El codificador de texto y el de la duración van SIEMPRE en la CPU. Medido el
   10-oct-2026: en WebGPU (ONNX Runtime 1.22.0, Apple metal-3) text_encoder_q4
   da otra cosa —correlación ~0 por token con la CPU— y el modelo deja de hacer
   caso del prompt: texturas ruidosas pidas lo que pidas. La DiT y el
   decodificador dan lo mismo en los dos y siguen en la GPU. El texto en la CPU
   es ~1 s por generación. */
const SOLO_CPU = new Set(['te', 'nc']);
function proveedores(clave, motor) { return motor === 'webgpu' && !SOLO_CPU.has(clave) ? ['webgpu', 'wasm'] : ['wasm']; }

async function cargar(p) {
  cancelar = false;
  let llevados = 0, deRed = 0;
  const prog = (n, de) => { llevados += n; if (de === 'red') deRed += n; post({ t: 'prog', n: llevados, total: TOTAL, deRed }); };
  await cargarOrt();
  let Tokenizer;
  { const u = urlDe(await codigoConHuella(AJ.TOK, AJ.HUELLA_TOK, 'tokenizers.min.mjs', 'sin-tok'));
    try { ({ Tokenizer } = await import(u)); } catch (e) { throw new LaiFallo('sin-tok'); } finally { URL.revokeObjectURL(u); } }
  const motor = p.motor === 'webgpu' ? 'webgpu' : 'wasm';
  if (motorVivo && motorVivo !== motor) { for (const k of Object.keys(S)) { try { await S[k].release(); } catch (e) { } delete S[k]; } }
  await traer('config.json', 0, prog);
  if (!tok) {
    const tj = JSON.parse(new TextDecoder().decode(await traer('tokenizer/tokenizer.json', 0, prog)));
    const tc = JSON.parse(new TextDecoder().decode(await traer('tokenizer/tokenizer_config.json', 0, prog)));
    tok = new Tokenizer(tj, tc);
  } else llevados += TAM_ONNX['tokenizer/tokenizer.json'] + TAM_ONNX['tokenizer/tokenizer_config.json'];
  /* Grafo a grafo: se baja, se crea la sesión y se sueltan los bytes antes del
     siguiente. Bajarlo todo primero dobla la memoria en el pico, y crear las
     sesiones a la vez es lo que tumba WebGPU en un Mac con memoria unificada. */
  for (const [clave, g, man] of GRAFOS) {
    if (S[clave]) continue;
    post({ t: 'fase', f: 'bajando' });
    const m = JSON.parse(new TextDecoder().decode(await traer(man, 0, prog)));
    const grafo = await traer(g, 0, prog);
    const ext = [];
    for (const c of m.chunks) ext.push({ path: c.name, data: new Uint8Array(await traer('onnx/' + c.name, c.size, prog)) });
    if (cancelar) throw new Error(CANCELADO);
    post({ t: 'fase', f: 'preparando', motor });
    const op = { executionProviders: proveedores(clave, motor) };
    if (ext.length) op.externalData = ext;
    let ses;
    try { ses = await ort.InferenceSession.create(new Uint8Array(grafo), op); }
    catch (e) {
      /* Lo guardado que no abre se olvida: la próxima vez se vuelve a bajar. */
      const c = await cache(); if (c) { for (const x of [g, ...m.chunks.map(c => 'onnx/' + c.name)]) try { await c.delete(AJ.BASE + x); } catch (y) { } }
      throw new LaiFallo('ort', g.replace('onnx/', ''), (e && e.message) || String(e));
    }
    const f = comprobarFirma(clave, ses);
    if (f.length) { try { await ses.release(); } catch (e) { } throw new LaiFallo('firma', g.replace('onnx/', ''), f.join(', ')); }
    S[clave] = ses;
  }
  motorVivo = motor;
  post({ t: 'listo', motor, deRed });
}

/* El ruido, sembrado: con la misma semilla sale el mismo loop. mulberry32 da
   los enteros y Box-Muller los pasa a normales, de dos en dos. */
function generador(semilla) {
  let a = semilla >>> 0, guarda = null;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296; };
  return () => {
    if (guarda !== null) { const g = guarda; guarda = null; return g; }
    const r = Math.sqrt(-2 * Math.log(u())), f = 2 * Math.PI * u();
    guarda = r * Math.sin(f); return r * Math.cos(f);
  };
}

/* El calendario de ruido: el `LogSNRShift` de la configuración (rate 0, anchor
   −6,2, end 2,0): logSNR en recta de −6,2 a 2,0 y t = sigmoide(−logSNR). El
   primero es el ruido entero y el último CERO —el último paso da el denoised
   tal cual—; con el último en sigmoide(−2) quedaba un 12 % de ruido encima. */
function calendario(pasos) {
  const s = new Float32Array(pasos + 1);
  for (let i = 0; i <= pasos; i++) { const u = 1 - i / pasos; s[i] = 1 / (1 + Math.exp(2 - 8.2 * u)); }
  s[0] = 1; s[pasos] = 0;
  return s;
}

async function generar(p) {
  cancelar = false;
  if (!S.dit) throw new LaiFallo('no-cargado');
  const SR = 44100, t0 = performance.now();
  // 1 · el texto, rellenado a la derecha con <pad> y con su máscara
  const L = 256, ids = tok.encode(p.prompt).ids.slice(0, L);
  const pad = tok.token_to_id('<pad>') ?? 0;
  const idsA = new BigInt64Array(L).fill(BigInt(pad)), mA = new BigInt64Array(L);
  ids.forEach((v, i) => { idsA[i] = BigInt(v); mA[i] = 1n; });
  const hid = (await S.te.run({ input_ids: new ort.Tensor('int64', idsA, [1, L]), attention_mask: new ort.Tensor('int64', mA, [1, L]) })).last_hidden_state.data;
  // 2 · la duración: el grafo recorta a 0–384 y divide él; se le dan los segundos tal cual
  const emb = (await S.nc.run({ seconds: new ort.Tensor('float32', Float32Array.of(p.segundos), [1]) })).embedding.data;
  const D = 768, cross = new Float32Array(257 * D);
  cross.set(hid.subarray(0, 256 * D)); cross.set(emb.subarray(0, D), 256 * D);
  const glob = Float32Array.from(emb.subarray(0, D));
  // 3 · el latente: (segundos + 6 s de relleno) alineado a 8192 muestras, un número par de cuadros
  const tl = Math.ceil((p.segundos + 6) * SR / 8192) * 2, C = 256, N = C * tl;
  const mask = new Uint8Array(tl).fill(1);
  const rnd = generador(p.semilla);
  let x = new Float32Array(N);
  for (let i = 0; i < N; i++) x[i] = rnd();
  const sch = calendario(p.pasos);
  const fijos = {
    cross_attn_cond: new ort.Tensor('float32', cross, [1, 257, D]),
    global_embed: new ort.Tensor('float32', glob, [1, D]),
    local_add_cond: new ort.Tensor('float32', new Float32Array(257 * tl), [1, 257, tl]),
    padding_mask: new ort.Tensor('bool', mask, [1, tl])
  };
  // 4 · el muestreador «pingpong» del objetivo rf: denoised = x − t·v; x' = (1 − t')·denoised + t'·ruido
  for (let i = 0; i < p.pasos; i++) {
    if (cancelar) throw new Error(CANCELADO);
    const tc = sch[i], tn = sch[i + 1];
    const v = (await S.dit.run({ x: new ort.Tensor('float32', x, [1, C, tl]), t: new ort.Tensor('float32', Float32Array.of(tc), [1]), ...fijos })).out.data;
    const nx = new Float32Array(N);
    if (tn > 0) for (let k = 0; k < N; k++) { const d = x[k] - tc * v[k]; nx[k] = (1 - tn) * d + tn * rnd(); }
    else for (let k = 0; k < N; k++) nx[k] = x[k] - tc * v[k];
    x = nx;
    post({ t: 'paso', id: p.id, i: i + 1, n: p.pasos });
  }
  // 5 · decodificar y quedarse con lo pedido
  if (cancelar) throw new Error(CANCELADO);
  const au = (await S.dec.run({ latents: new ort.Tensor('float32', x, [1, C, tl]) })).audio;
  const nTot = au.dims[2], n = Math.min(nTot, Math.round(p.segundos * SR));
  const Lc = au.data.slice(0, n), Rc = au.data.slice(nTot, nTot + n);
  post({ t: 'hecho', id: p.id, L: Lc, R: Rc, sr: SR, ms: performance.now() - t0, motor: motorVivo }, [Lc.buffer, Rc.buffer]);
}

/* ---- SIMULADO: el mismo protocolo sin modelo ----
   Para probar el dispositivo entero sin 682 MB. Un bombo en cada pulso, un
   charles a contratiempo y un bajo con notas de la escala, a un tempo un
   0,35 % más lento que el pedido y empezando 37 ms tarde: lo que el análisis
   tiene que encontrar. `simTempo` es un modelo que no hace caso del tempo y
   `simTransp`, uno que toca esos semitonos por encima de la tónica pedida;
   `simPads`, uno que no da ataques (1: un pad, nota tenida sin golpes; 2: un
   audio plano con un chasquido al principio, que es lo que da el modelo de
   mentira de las pruebas). */
function simular(p) {
  const SR = 44100, n = Math.round(p.segundos * SR), Lc = new Float32Array(n), Rc = new Float32Array(n);
  const bpm = p.meta.bpm * (AJ.simTempo || 0.9965), beat = 60 / bpm, off = 0.037, esc = p.meta.grados, raiz = p.meta.raiz + (AJ.simTransp || 0);
  const rnd = generador(p.semilla);
  if (AJ.simPads === 2) { for (let i = 0; i < n; i++) { const v = 0.3 + (i < 64 ? 0.4 : 0); Lc[i] = v; Rc[i] = v; } return { Lc, Rc }; }
  if (AJ.simPads) {
    const f = 440 * Math.pow(2, (48 + raiz - 69) / 12);
    for (let i = 0; i < n; i++) { const t = i / SR, s = 0.2 * (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 1.5 * t)); Lc[i] = s; Rc[i] = s; }
    return { Lc, Rc };
  }
  for (let k = 0; ; k++) {
    const t0 = off + k * beat; if (t0 >= p.segundos) break;
    const i0 = Math.round(t0 * SR);
    for (let j = 0; j < SR * 0.25 && i0 + j < n; j++) {        // bombo
      const tt = j / SR, env = Math.exp(-tt * 14);
      const s = 0.8 * env * Math.sin(2 * Math.PI * (50 * tt + 120 * (1 - Math.exp(-tt * 30)) / 30));
      Lc[i0 + j] += s; Rc[i0 + j] += s;
    }
    const ih = Math.round((t0 + beat / 2) * SR);
    for (let j = 0; j < SR * 0.04 && ih + j < n; j++) { const s = 0.18 * Math.exp(-j / SR * 120) * (rnd() * 0.5); Lc[ih + j] += s * 0.8; Rc[ih + j] += s; }
    const nota = 36 + raiz + esc[(k * 3) % esc.length] + 12, f = 440 * Math.pow(2, (nota - 69) / 12);
    for (let j = 0; j < beat * SR && i0 + j < n; j++) {     // bajo, con su octava y su doble octava
      const tt = j / SR, env = Math.min(1, tt * 200) * Math.exp(-tt * 3);
      const s = 0.22 * env * (Math.sin(2 * Math.PI * f * tt) + 0.5 * Math.sin(2 * Math.PI * f * 2 * tt) + 0.3 * Math.sin(2 * Math.PI * f * 4 * tt));
      Lc[i0 + j] += s; Rc[i0 + j] += s;
    }
  }
  return { Lc, Rc };
}

/* ============================================================================
   EL ANÁLISIS: lo que hace falta para colocar el loop en el proyecto.
   · EL TEMPO, por REJILLAS: toda rejilla de 60 a 200 BPM con tempo y fase
     fraccionarios, puntuada por su CONTRASTE —cuánto más fuertes son los
     ataques que caen en ella que la media del archivo—, afinada a 0,01 y
     llevada a la octava del tempo pedido. `detectBPM` no sirve aquí: va a
     saltos de un cuadro de 5 ms (1,2 BPM a 120) y con los loops del modelo dio
     confianzas de 0,03. La rejilla del pedido se compara con la del tempo
     PLEGADO —la mejor tal cual suele ser la de blancas, que sólo cae en los
     golpes fuertes y puntúa más de por sí—, con 25 ms de tolerancia; si las
     dos quedan a menos de 0,05, el audio no tiene un pulso que decida (pads,
     ecos de dub): `distingue` falso. Y tampoco con menos de cuatro golpes.
   · EL PRIMER PULSO: la fase de la mejor rejilla. Es donde empieza el bucle.
   · LA TÓNICA: el croma de 55 Hz a 4 kHz y la tonalidad que más se le
     parece (perfiles de Krumhansl). El transporte lleva esa tónica a la del
     proyecto —a la RELATIVA si una es mayor y la otra menor: un loop en Fa
     mayor ya está en Re menor—, de −6 a +5 semitonos, y sólo si con eso cae
     más energía dentro de la escala del proyecto (tres puntos o más) y no
     había ya un 80 % dentro. La escala en sí no se puede imponer después: el
     modelo la sigue o no. Medido el 9-oct-2026, no la sigue —un pad pedido en
     Re menor salió en Sol menor y unos acordes en Fa# menor—, pero la tónica
     se arregla transportando.
     La página de medida elegía el transporte que dejaba más energía dentro,
     sin más, y eso con material de pocas notas falla: un pad de Re y La, que
     ya está en Re menor, se iba −4 a Fa# menor porque las fugas de la ventana
     caían en Do#. Por eso manda la tonalidad estimada y la energía sólo da el
     visto bueno.
   ========================================================================== */
function envAtaques(d, sr) {
  const dsr = 200, hop = Math.max(1, Math.floor(sr / dsr)), n = Math.floor(d.length / hop), env = new Float32Array(n);
  let lo = 0, hi = 0, pL = 0, pH = 0;
  for (let i = 0; i < n; i++) {
    let sL = 0, sH = 0;
    for (let k = i * hop; k < (i + 1) * hop; k++) { lo += (d[k] - lo) * 0.02; hi = d[k] - lo; sL += Math.abs(lo); sH += Math.abs(hi); }
    env[i] = Math.max(0, sL - pL) * 1.4 + Math.max(0, sH - pH) * 0.6; pL = sL; pH = sH;
  }
  return { env, dsr: sr / hop };
}
function rejillas(d, sr, pedido) {
  const { env, dsr } = envAtaques(d, sr);
  let media = 0; for (let i = 0; i < env.length; i++) media += env[i]; media = media / env.length || 1e-12;
  const junta = (per, o) => { let s = 0, k = 0; for (let x = o; x < env.length - 1; x += per) { const i = Math.floor(x), f = x - i; s += env[i] * (1 - f) + env[i + 1] * f; k++; } return k ? s / k / media : 0; };
  const conFase = (bpm, paso) => { const per = dsr * 60 / bpm; let m = { bpm, fase: 0, c: -1 }; for (let o = 0; o < per; o += paso) { const c = junta(per, o); if (c > m.c) m = { bpm, fase: o / dsr, c }; } return m; };
  let mejor = { c: -1, bpm: pedido, fase: 0 };
  for (let bpm = 60; bpm <= 200; bpm += 0.25) { const m = conFase(bpm, 1); if (m.c > mejor.c) mejor = m; }
  const b1 = mejor.bpm;
  for (let bpm = b1 - 0.3; bpm <= b1 + 0.3; bpm += 0.01) { const m = conFase(bpm, 0.25); if (m.c > mejor.c) mejor = m; }
  mejor.bpm = Math.round(mejor.bpm * 100) / 100;
  const W = 5, mx = new Float32Array(env.length);
  for (let i = 0; i < env.length; i++) { let m = 0; for (let j = Math.max(0, i - W); j <= Math.min(env.length - 1, i + W); j++) if (env[j] > m) m = env[j]; mx[i] = m; }
  let mediaMx = 0; for (let i = 0; i < mx.length; i++) mediaMx += mx[i]; mediaMx = mediaMx / mx.length || 1e-12;
  const tolerante = bpm => { const per = dsr * 60 / bpm; let m = 0; for (let o = 0; o < per; o += 1) { let s = 0, k = 0; for (let x = o; x < mx.length; x += per) { s += mx[Math.round(x) < mx.length ? Math.round(x) : mx.length - 1]; k++; } if (k && s / k > m) m = s / k; } return m / mediaMx; };
  /* Los GOLPES: máximos de la envolvente por encima de la cuarta parte del
     más fuerte, a 50 ms o más unos de otros. Sin unos cuantos no hay pulso que
     medir, y el contraste de las rejillas sale de cualquier cosa —un audio
     plano con un chasquido al principio puntúa igual a cualquier tempo, y
     plegado a la octava del pedido «lo sigue» por casualidad—. */
  let tope = 0; for (let i = 0; i < env.length; i++) if (env[i] > tope) tope = env[i];
  let golpes = 0;
  for (let i = 0; i < env.length; i++) {
    if (env[i] <= 0.25 * tope) continue;
    let max = true;
    for (let j = Math.max(0, i - 10); j <= Math.min(env.length - 1, i + 10) && max; j++) if (env[j] > env[i] || (env[j] === env[i] && j < i)) max = false;
    if (max) golpes++;
  }
  return { mejor, pedido: tolerante(pedido), contraste: tolerante, golpes };
}
function croma(d, sr) {
  const N = 8192, hop = 4096, ch = new Float64Array(12), ven = new Float64Array(N);
  for (let i = 0; i < N; i++) ven[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const pc = new Int8Array(N / 2), k0 = Math.ceil(55 * N / sr), k1 = Math.floor(4000 * N / sr);
  for (let k = k0; k <= k1; k++) pc[k] = ((Math.round(12 * Math.log2(k * sr / N / 440)) + 69) % 12 + 12) % 12;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let a = 0; a + N <= d.length; a += hop) {
    for (let i = 0; i < N; i++) { re[i] = d[a + i] * ven[i]; im[i] = 0; }
    fft(re, im);
    for (let k = k0; k <= k1; k++) ch[pc[k]] += Math.sqrt(re[k] * re[k] + im[k] * im[k]);
  }
  return ch;
}
/* Perfiles de Krumhansl: la tonalidad que más se parece al croma, y cuánto
   (r). Con r < 0,6 no hay altura clara —una batería— y no se transporta. */
const KS_MAY = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MEN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function correl(a, b) { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb || 1); }
function tonalidad(ch) {
  let mejor = null;
  for (let r = 0; r < 12; r++) for (const [perfil, menor] of [[KS_MAY, 0], [KS_MEN, 1]]) {
    const c = correl(Array.from({ length: 12 }, (_, i) => ch[(i + r) % 12]), perfil);
    if (!mejor || c > mejor.c) mejor = { raiz: r, menor, c };
  }
  return mejor;
}
function analizar(m) {
  const { L, R, sr } = m, n = L.length, mono = new Float32Array(n);
  let pico = 0;
  for (let i = 0; i < n; i++) { mono[i] = 0.5 * (L[i] + R[i]); pico = Math.max(pico, Math.abs(L[i]), Math.abs(R[i])); }
  const rj = rejillas(mono, sr, m.bpm);
  let bpmLoop = rj.mejor.bpm;
  for (const f of [2, 0.5]) if (Math.abs(rj.mejor.bpm * f / m.bpm - 1) < Math.abs(bpmLoop / m.bpm - 1)) bpmLoop = rj.mejor.bpm * f;
  const desv = (bpmLoop / m.bpm - 1) * 100, sigue = Math.abs(desv) < 2;
  const cPleg = rj.contraste(bpmLoop), distingue = rj.golpes >= 4 && (sigue || cPleg - rj.pedido >= 0.05);
  const ch = croma(mono, sr), total = ch.reduce((a, b) => a + b, 0) || 1;
  const grados = m.grados, enEscala = k => grados.reduce((s, g) => s + ch[((m.raiz + k + g) % 12 + 12) % 12], 0) / total;
  const dentro = enEscala(0);
  const ton = tonalidad(ch), sinAltura = ton.c < 0.6;
  /* La tónica de la tonalidad estimada, pasada a la relativa si el modo no
     casa con la escala del proyecto (tercera menor sin mayor = menor). */
  const menorP = grados.includes(3) && !grados.includes(4);
  const tonEst = ton.menor && !menorP ? (ton.raiz + 3) % 12 : !ton.menor && menorP ? (ton.raiz + 9) % 12 : ton.raiz;
  let k = ((m.raiz - tonEst) % 12 + 12) % 12; if (k > 5) k -= 12;
  let dentroT = enEscala(-k);
  if (sinAltura || !k || dentro >= 0.8 || dentroT < dentro + 0.03) { k = 0; dentroT = dentro; }
  return { bpmLoop: Math.round(bpmLoop * 100) / 100, desv, sigue, distingue, fase: rj.mejor.fase, cPed: rj.pedido, cPleg,
    transp: k, dentro, dentroT, ton, sinAltura, pico };
}

self.onmessage = async ev => {
  const m = ev.data;
  try {
    if (m.t === 'ajustes') { AJ = m.aj; return; }
    if (m.t === 'cancelar') { cancelar = true; return; }
    if (m.t === 'estado') { post({ t: 'estado', ...(await estadoCache()) }); return; }
    if (m.t === 'olvidar') { post({ t: 'olvidado', n: await olvidar() }); return; }
    if (m.t === 'analizar') { post({ t: 'analisis', id: m.id, a: analizar(m) }); return; }
    if (m.t === 'cargar') {
      if (AJ.simulado) { motorVivo = 'simulado'; post({ t: 'listo', motor: 'simulado', deRed: 0 }); return; }
      await cargar(m); return;
    }
    if (m.t === 'generar') {
      if (AJ.simulado) {
        cancelar = false;
        const t0 = performance.now();
        for (let i = 0; i < m.pasos; i++) { if (cancelar) throw new Error(CANCELADO); await new Promise(r => setTimeout(r, AJ.simPaso || 30)); post({ t: 'paso', id: m.id, i: i + 1, n: m.pasos }); }
        const { Lc, Rc } = simular(m);
        post({ t: 'hecho', id: m.id, L: Lc, R: Rc, sr: 44100, ms: performance.now() - t0, motor: 'simulado' }, [Lc.buffer, Rc.buffer]);
        return;
      }
      await generar(m); return;
    }
  } catch (e) {
    post({ t: 'error', de: m.t, id: m.id, cancelado: (e && e.message) === CANCELADO, codigo: (e && e.codigo) || '', x: (e && e.x) || '', y: (e && e.y) || '', msg: (e && e.message) || String(e) });
  }
};
