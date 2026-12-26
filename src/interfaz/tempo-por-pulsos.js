/* ============================================================================
   TEMPO POR PULSOS
   El tempo de un audio, oyendo sus pulsos con Beat This! (Foscarin, Schlüter y
   Widmer, JKU Linz, ISMIR 2024; código y pesos MIT). Pedido por Lord Labsubs el
   22-dic-2026: «mejorar la detección de BPMs antes de activar Fluxing».

   POR QUÉ. `nucleoBPM` acierta la rejilla y falla la octava. Medido con 499
   canciones anotadas de GTZAN (disco, hip hop, pop, reggae y metal), a un 4 %:
   él acierta el 75 % y da la mitad o el doble en el 17 %; Beat This! (`small0`),
   el 86 % y el 9 %. El modelo grande, de 80 MB, no acertaba más que éste.

   QUIÉN HACE QUÉ. El modelo dice dónde cae cada pulso, en cuadros de 20 ms: de
   ahí sale el tempo a un 0,5 %. La centésima la pone `nucleoBPM`, que con un
   tempo `previo` no busca: sólo afina su rejilla alrededor. Y si el modelo no
   está, no encuentra pulsos o los que encuentra no son regulares, `nucleoBPM`
   lo hace todo, como siempre: es la reserva.

   LOS LOOPS CORTOS SE REPITEN. Con un compás solo el modelo tiene cuatro pulsos
   y acierta la mitad; con ese compás repetido hasta diez segundos, el 91 %
   (54 trozos de GTZAN). Entre `CORTO` y `REPETIDO` se repite sólo si a secas no
   ha salido nada: repetir uno mal recortado mete un pulso cojo en cada vuelta.

   QUÉ SE DESCARGA. El modelo (10 MB, Hugging Face) y ONNX Runtime (22 MB, el
   mismo de Separar stems), una vez, a la caché `dawning-modelos`, comprobados
   (LO QUE SE DESCARGA). Nadie espera por ello: la primera detección lo pone a
   bajar y contesta con la reserva. Sin Cache Storage —abierto con doble clic—
   no se baja nada: habría que volver a hacerlo cada vez.

   EN SU WORKER, porque con un hilo son segundos de cálculo seguido. Se cierra
   solo al rato de no usarlo: la sesión ocupa más de cien megas.
   ========================================================================== */
(() => { // ── nombres propios: lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { detectBPM });
Object.defineProperties(globalThis, { TPU: { get: () => TPU, enumerable: true, configurable: true } });
const TPU = {
  SR: 22050, SEG: 30,
  /* MODELO es la CLAVE de la caché; BAJAR, el commit de HUELLAS. */
  MODELO: 'https://huggingface.co/jenila-ai/beat-this-small0-onnx/resolve/main/beat_this_small0.onnx',
  BAJAR: 'https://huggingface.co/jenila-ai/beat-this-small0-onnx/resolve/' + HUELLAS.btt.rev + '/beat_this_small0.onnx',
  MB: 10,
  CORTO: 5, REPETIDO: 10,   // segundos: ver «los loops cortos se repiten»
  REGULAR: 0.5,             // con menos pulsos en su sitio que esto, no vale
  TOPE: 45000,              // ms que se espera al Worker antes de darlo por perdido
  DORMIR: 60000,            // ms sin usarlo antes de cerrarlo
  /* las piezas, para las pruebas y para quien quiera pulsos sin el resto */
  listo: tpuListo, bajar: tpuBajar, soltar: tpuSoltar, pulsos: tpuPulsos, tramo: bpmTramo
};
const TPU_ORT = ['ort.min.js', ORT_MJS, ORT_WASM];
let TPU_W = null, TPU_BAJA = null, TPU_MAL = false, TPU_COLA = Promise.resolve(), TPU_RELOJ = 0;

/* ---- lo que corre en el Worker: funciones sueltas, que viajan con `toString` ---- */
/* El espectrograma que espera el modelo, el de su `preprocessing.py`: Hann de
   1024 cada 441 muestras a 22.050 Hz, magnitud partida por √1024, 128 bandas
   mel de Slaney de 30 a 11.000 Hz sin normalizar y log(1 + 1000·x). Con seis
   cuadros de cero a cada lado, como lo trocea él. */
function tpuMel(x) {
  const N = 1024, HOP = 441, M = 128, ORILLA = 6, B = N / 2 + 1;
  const aMel = f => f < 1000 ? f * 3 / 200 : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27);
  const aHz = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27);
  const m0 = aMel(30), m1 = aMel(11000), p = Array.from({ length: M + 2 }, (_, i) => aHz(m0 + (m1 - m0) * i / (M + 1)));
  const bandas = [];
  for (let m = 0; m < M; m++) {
    const w = [];
    for (let k = 0; k < B; k++) {
      const f = k * 11025 / (B - 1), v = Math.min((f - p[m]) / (p[m + 1] - p[m]), (p[m + 2] - f) / (p[m + 2] - p[m + 1]));
      if (v > 0) w.push([k, v]);
    }
    bandas.push(w);
  }
  const n = 1 + Math.floor(x.length / HOP), sal = new Float32Array((n + 2 * ORILLA) * M);
  const re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(B), L = x.length;
  const lee = i => { if (i < 0) i = -i; if (i >= L) i = 2 * L - 2 - i; return x[i] || 0; };   // relleno por reflejo
  for (let f = 0; f < n; f++) {
    const a = f * HOP - N / 2;
    for (let i = 0; i < N; i++) { re[i] = lee(a + i) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    fft(re, im, false);
    for (let k = 0; k < B; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / 32;
    for (let m = 0; m < M; m++) { let s = 0; for (const [k, v] of bandas[m]) s += mag[k] * v; sal[(f + ORILLA) * M + m] = Math.log1p(1000 * s); }
  }
  return { mel: sal, cuadros: n + 2 * ORILLA, orilla: ORILLA };
}
/* De los logits de pulso al tempo. Un pulso es un máximo por encima de cero en
   ±3 cuadros, afinado con una parábola. El tempo es la media de los intervalos
   que se parecen a la mediana: así un pulso perdido o uno de más no lo mueven.
   `reg` es qué parte de los intervalos se le parece. */
function tpuTempo(b, orilla) {
  const n = b.length - 2 * orilla, v = i => i >= 0 && i < n ? b[i + orilla] : -Infinity, t = [];
  let ult = -9;
  for (let i = 0; i < n; i++) {
    if (!(v(i) > 0)) continue;
    let max = true;
    for (let j = -3; j <= 3; j++) if (v(i + j) > v(i)) { max = false; break; }
    if (!max || i - ult <= 1) continue;
    ult = i;
    const den = v(i - 1) - 2 * v(i) + v(i + 1);
    t.push((i + (Number.isFinite(den) && den < 0 ? 0.5 * (v(i - 1) - v(i + 1)) / den : 0)) / 50);
  }
  if (t.length < 6) return null;
  const d = t.slice(1).map((x, i) => x - t[i]), med = d.slice().sort((x, y) => x - y)[d.length >> 1];
  const g = d.filter(x => Math.abs(x / med - 1) < 0.08);
  if (!g.length) return null;
  return { bpm: 60 * g.length / g.reduce((a, x) => a + x, 0), reg: g.length / d.length, n: t.length };
}
const TPU_WORKER = `
let ses = null;
onmessage = async e => {
  const m = e.data;
  try {
    if (m.t === 'abre') {
      const u = (b, tipo) => URL.createObjectURL(new Blob([b], { type: tipo }));
      importScripts(u(m.js, 'text/javascript'));
      ort.env.wasm.wasmPaths = { mjs: u(m.mjs, 'text/javascript'), wasm: u(m.wasm, 'application/wasm') };
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
      ses = await ort.InferenceSession.create(new Uint8Array(m.modelo), { executionProviders: ['wasm'] });
      postMessage({ id: m.id, ok: true });
    } else {
      const s = tpuMel(new Float32Array(m.x));
      const r = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', s.mel, [1, s.cuadros, 128]) });
      postMessage({ id: m.id, ok: true, r: tpuTempo(r.beat.data, s.orilla) });
    }
  } catch (err) { postMessage({ id: m.id, ok: false, err: String((err && err.message) || err) }); }
};`;

/* ---- traerlo ---- */
async function tpuListo() {
  if (TPU_MAL) return false;
  if (TPU_W) return true;
  const c = await dmxCache(); if (!c) return false;
  try {
    for (const k of [TPU.MODELO, ...TPU_ORT.map(f => DMX.ORT + f)]) if (!await c.match(k)) return false;
    return true;
  } catch (e) { return false; }
}
/* A la caché, una vez por sesión: si falla —sin red—, se vuelve a intentar al
   abrir DAWning otra vez, no en cada audio que se suelte. */
function tpuBajar() {
  return TPU_BAJA || (TPU_BAJA = (async () => {
    const c = await dmxCache();
    if (!c || navigator.onLine === false) return false;
    try {
      for (const f of TPU_ORT) {
        if (await c.match(DMX.ORT + f)) continue;
        const ab = await traerConHuella(DMX.ORT + f, HUELLAS.ort[f], f);
        if (!ab) return false;
        await c.put(DMX.ORT + f, new Response(ab));
      }
      await dmxBajar(TPU.MODELO, TPU.MB, { estado() { }, barra() { }, cancelado: () => false }, null, TPU.BAJAR, HUELLAS.btt.sha);
    } catch (e) {
      if (e && e.huella) toast(e.message, 7000); else globalThis.calla?.(e);
      return false;
    }
    const listo = await tpuListo();
    if (listo) toast(T('Detección de tempo por pulsos lista: pulsa Detectar para repasar un clip'), 6000);
    return listo;
  })());
}

/* ---- el Worker ---- */
function tpuSoltar() {
  clearTimeout(TPU_RELOJ);
  if (TPU_W) { TPU_W.w.terminate(); TPU_W.pend.forEach(p => p.ko(new Error('cerrado'))); TPU_W = null; }
}
function tpuPide(msg, trans) {
  const W = TPU_W, id = ++W.n;
  return new Promise((ok, ko) => {
    const reloj = setTimeout(() => { W.pend.delete(id); ko(new Error('el Worker de tempo no contesta')); }, TPU.TOPE);
    W.pend.set(id, { ok: x => { clearTimeout(reloj); ok(x); }, ko: x => { clearTimeout(reloj); ko(x); } });
    W.w.postMessage(Object.assign({ id }, msg), trans);
  });
}
async function tpuAbrir() {
  if (TPU_W) return;
  const c = await dmxCache(), lee = async k => (await c.match(k)).arrayBuffer();
  const [js, mjs, wasm] = await Promise.all(TPU_ORT.map(f => lee(DMX.ORT + f))), modelo = await lee(TPU.MODELO);
  const w = obreroDeTexto([fft, tpuMel, tpuTempo].map(f => f.toString()).join('\n') + TPU_WORKER);
  const W = TPU_W = { w, n: 0, pend: new Map() };
  w.onmessage = e => { const p = W.pend.get(e.data.id); if (!p) return; W.pend.delete(e.data.id); e.data.ok ? p.ok(e.data) : p.ko(new Error(e.data.err)); };
  w.onerror = e => { W.pend.forEach(p => p.ko(new Error(e.message || 'error'))); W.pend.clear(); };
  await tpuPide({ t: 'abre', js, mjs, wasm, modelo }, [js, mjs, wasm, modelo]);
}
/* El tempo de `x` —mono, a `sr`, como mucho TPU.SEG segundos— por sus pulsos:
   { bpm, reg, n }, o `null` si no lo hay y le toca a la reserva. De uno en uno:
   diez audios soltados a la vez hacen cola. */
function tpuPulsos(x, sr) {
  const r = TPU_COLA.then(async () => {
    if (!await tpuListo()) { tpuBajar(); return null; }
    clearTimeout(TPU_RELOJ);
    try {
      const y = sr === TPU.SR ? x : (await dmxRemuestrear([x], sr, TPU.SR))[0];
      if (y.length < TPU.SR / 2) return null;
      const repite = z => {
        const r = new Float32Array(Math.ceil(TPU.REPETIDO * TPU.SR / z.length) * z.length);
        for (let i = 0; i < r.length; i += z.length) r.set(z, i);
        return r;
      };
      const mira = async z => { const s = (await tpuPide({ t: 'pulsos', x: z.buffer }, [z.buffer])).r; return s && s.reg >= TPU.REGULAR ? s : null; };
      await tpuAbrir();
      const seg = y.length / TPU.SR;
      return (seg >= TPU.CORTO ? await mira(new Float32Array(y)) : null) || (seg < TPU.REPETIDO ? await mira(repite(y)) : null);
    } catch (e) {
      /* Lo que no abre o no contesta hoy no va a hacerlo en el audio siguiente. */
      globalThis.calla?.(e); tpuSoltar(); TPU_MAL = true;
      return null;
    } finally { clearTimeout(TPU_RELOJ); TPU_RELOJ = setTimeout(tpuSoltar, TPU.DORMIR); }
  });
  TPU_COLA = r.catch(e => { globalThis.calla?.(e) });
  return r;
}
/* Los segundos que se escuchan, en mono. Hasta 45 s de audio, los primeros 30.
   De uno más largo, los 30 con más ataques de cuatro sitios repartidos: una
   intro sin batería no dice el tempo. El principio se queda si no hay otro
   claramente mejor (un 25 %), porque es por donde empieza el clip. Lo que mide
   los ataques es barato: cuánto SUBE el nivel, en bloques de 10 ms, de la señal
   derivada, que quita peso a los graves sostenidos. */
async function bpmTramo(buf) {
  const d = buf.disco, sr = d ? d.sr : buf.sampleRate, n = d ? d.len : buf.length, largo = Math.min(n, Math.round(sr * TPU.SEG));
  const lee = async a => {
    const ch = d ? await clipDiscoLeer(d, a, a + largo)
      : Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, c) => buf.getChannelData(c).subarray(a, a + largo));
    const L = ch[0], R = ch[1], x = new Float32Array(L);
    if (!R) return x;
    let em = 0, el = 0;
    for (let i = 0; i < x.length; i++) { x[i] = (L[i] + R[i]) / 2; em += x[i] * x[i]; el += L[i] * L[i] + R[i] * R[i]; }
    /* Los canales en contrafase se anulan al sumarlos: entonces, el izquierdo. */
    return em < 0.02 * el ? new Float32Array(L) : x;
  };
  const ataques = x => {
    const B = Math.round(sr / 100); let s = 0, ant = null;
    for (let a = 1; a + B <= x.length; a += B) {
      let e = 0; for (let i = a; i < a + B; i++) { const v = x[i] - x[i - 1]; e += v * v; }
      e = Math.sqrt(e / B); if (ant !== null && e > ant) s += e - ant; ant = e;
    }
    return s;
  };
  let x = await lee(0);
  if (n <= sr * 45) return { x, sr };
  let mejor = ataques(x) * 1.25;
  for (const q of [1 / 3, 2 / 3, 1]) {
    const y = await lee(Math.round((n - largo) * q)), v = ataques(y);
    if (v > mejor) { mejor = v; x = y; }
  }
  return { x, sr };
}
/* Detección de tempo. Primero, por los pulsos que oye Beat This! (TEMPO POR
   PULSOS); con lo que diga, `nucleoBPM` sólo afina. Sin él, `nucleoBPM` busca.
   `nucleoBPM` se intenta en el hilo de al lado; si no hay Worker, aquí mismo
   por trozos. Al Worker se le manda una COPIA —transferida, no clonada—. */
async function detectBPM(buf, alProgreso) {
  const { x, sr } = await bpmTramo(buf);
  const nucleo = async previo => {
    const copia = new Float32Array(x).buffer;
    const t = enTrabajador({ t: 'bpm', d: copia, sr, previo }, [copia], alProgreso);
    if (t) { try { return (await t).r; } catch (e) { globalThis.calla?.(e); /* si el Worker falla, se hace aquí */ } }
    return nucleoBPM(x, sr, alProgreso, () => new Promise(z => setTimeout(z)), previo);
  };
  return bpmElige(await tpuPulsos(x, sr), nucleo);
}
/* Quién contesta: `p`, lo que dicen los pulsos ({ bpm, reg } o null), o el
   núcleo, que con un tempo previo sólo afina.
   La confianza de los pulsos es lo regulares que son: medido con 249 canciones,
   con el 95 % en su sitio aciertan el 94 %, y con menos de la mitad, nunca. Por
   debajo del 80 % se pregunta también al núcleo, y gana el que esté más seguro.
   Si en la rejilla de ese tempo no hay ni un ataque (el núcleo da 0), puede ser
   un pad que respira: se da el tempo, pero con poca confianza. */
async function bpmElige(p, nucleo) {
  if (!p) return nucleo(0);
  const cp = clamp((p.reg - 0.5) * 2, 0, 1);
  if (p.reg < 0.8) { const s = await nucleo(0); if (s.conf > cp) return s; }
  const r = await nucleo(p.bpm);
  return { bpm: r.bpm, conf: +(r.conf < 0.02 ? Math.min(cp, 0.2) : cp).toFixed(2), alterna: r.alterna };
}

Object.assign(EN, {
  'Detección de tempo por pulsos lista: pulsa Detectar para repasar un clip': 'Beat-based tempo detection ready: press Detect to check a clip again'
});
Object.assign(CATALA, {
  'Detección de tempo por pulsos lista: pulsa Detectar para repasar un clip': 'Detecció de tempo per polsos a punt: prem Detectar per repassar un clip'
});
})(); // ── fin de los nombres propios

