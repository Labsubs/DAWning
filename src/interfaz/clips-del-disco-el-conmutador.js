/* ============================ CLIPS DEL DISCO · el conmutador ============================ */
/* ============================================================================
   CLIPS DEL DISCO · el conmutador (la parte 3, 13-oct-2026)
   Lo que eligió Lord Labsubs: el del proyecto en el menú Audio y, por clip,
   «Mantener en memoria», como el botón RAM de cada clip en Ableton Live.
   · Audio ▸ Lectura de los clips de audio: AUTOMÁTICA (la regla de siempre:
     un minuto, o el tope de 1 GB), EN MEMORIA (todo se carga: lo que estaba en
     el disco pasa a memoria) y DEL DISCO (todo lo que se pueda leer a trozos,
     aunque sea corto). Va en el proyecto (`P.clipsLec`: 0, 1, 2) y se deshace.
   · «Mantener en memoria», en el botón derecho de un clip de audio del
     Arreglo o del Lanzador (`c.ram`): su audio pasa a memoria y no vuelve al
     disco mientras algún clip lo pida.
   · Audio ▸ Carpeta de trabajo…: elegirla o cambiarla (ver la zona de trabajo).
   · El editor de audio dice en su línea de datos de dónde se lee el audio y
     cuántas lecturas de su pista han llegado tarde (`clipDiscoPie`).
   ========================================================================== */
const CLIP_LEC_NOMBRE = ['Automática', 'En memoria', 'Del disco'];
function ponerClipsLec(i) {
  i = [0, 1, 2].includes(+i) ? +i : 0;
  if (clipDiscoModo() === i) return;
  H.push();
  P.clipsLec = i;
  let aviso;
  if (i === 1) {
    /* Todo a memoria: lo que se leía del disco se carga. */
    const ids = []; let bytes = 0;
    BUFFERS.forEach((b, id) => { if (b && b.disco) { ids.push(id); bytes += clipDiscoCoste(b.disco.len, b.disco.sr, b.disco.nc); } });
    ids.forEach(id => clipDiscoAMemoria(id, true));
    aviso = ids.length ? T('Clips de audio en memoria: se cargan {n} audio(s), {x}').replace('{n}', ids.length).replace('{x}', fmtSize(bytes))
      : T('Clips de audio en memoria');
  } else {
    clipDiscoRevisar();
    aviso = T(i === 2 ? 'Clips de audio del disco: todo lo que se pueda leer a trozos' : 'Clips de audio: lo largo, del disco');
  }
  renderAll();
  toast(aviso, 5000);
}
/* «Mantener en memoria» en unos clips (`on`) o quitarlo. */
function clipsMantenerEnMemoria(cs, on) {
  cs = cs.filter(c => c && c.bufId);
  if (!cs.length) return;
  H.push();
  cs.forEach(c => { if (on) c.ram = true; else delete c.ram; });
  if (on) [...new Set(cs.map(c => c.bufId))].forEach(id => { const b = BUFFERS.get(id); if (b && b.disco) clipDiscoAMemoria(id); });
  else clipDiscoProgramar(0);
  renderAll();
}
/* La entrada del menú de un clip: con varios, la del clip pulsado manda. */
const clipItemRam = (c, cs) => c && c.bufId
  ? [(c.ram ? '● ' : '   ') + T('Mantener en memoria'), () => clipsMantenerEnMemoria(cs, !c.ram)] : null;
/* El final de la línea de datos del editor de audio: de dónde se lee. */
function clipDiscoPie(c, buf, t) {
  if (!buf) return '';
  if (!buf.disco) return ' · ' + T(c && c.ram ? 'en memoria (se mantiene)' : 'en memoria');
  const d = buf.disco;
  let s = ' · ' + T(d.copia ? 'del disco (copia de trabajo)' : d.zona ? 'del disco (zona de trabajo)' : 'del disco');
  let tarde = 0;
  try { const h = t && E.nodes.get(t.id); tarde = (h && h.warp && h.warp._tarde) || 0; } catch (e) { tarde = 0; }
  if (tarde) s += ' · ' + T('{n} lecturas tarde en la pista').replace('{n}', tarde);
  return s;
}

Object.assign(EN, {
  'Lectura de los clips de audio': 'Audio clip reading',
  'Automática': 'Automatic', 'En memoria': 'In memory', 'Del disco': 'From disk',
  'Carpeta de trabajo…': 'Working folder…',
  'Clips de audio en memoria: se cargan {n} audio(s), {x}': 'Audio clips in memory: loading {n} audio file(s), {x}',
  'Clips de audio en memoria': 'Audio clips in memory',
  'Clips de audio del disco: todo lo que se pueda leer a trozos': 'Audio clips from disk: everything that can be read in chunks',
  'Clips de audio: lo largo, del disco': 'Audio clips: long audio, from disk',
  'Mantener en memoria': 'Keep in memory',
  'en memoria (se mantiene)': 'in memory (kept)',
  'del disco': 'from disk', 'del disco (copia de trabajo)': 'from disk (working copy)', 'del disco (zona de trabajo)': 'from disk (working area)',
  '{n} lecturas tarde en la pista': '{n} late reads on the track'
});

/* Cuántos compases dura el audio de un clip es un dato que el usuario SABE y
   el detector no puede saber: de ahí el tempo sale de una división exacta, sin
   autocorrelación y sin margen de error. Es además el dato que le falta al
   detector para no equivocarse de octava, que es en lo que falla un detector de
   tempo el 90 % de las veces.
   La duración que cuenta es la del material que el clip usa —de su desfase al
   final del archivo—, no la del clip en el arreglo: el clip se puede haber
   recortado y el archivo sigue durando lo que dura. */
function bpmDeCompases(c, comp) {
  const buf = c && BUFFERS.get(c.bufId);
  if (!buf || !comp) return null;
  const pulsos = comp * (P.sigN || 4);
  const dur = Math.max(0.01, buf.duration - (c.offset || 0));
  return { bpm: clamp(pulsos * 60 / dur, 20, 400), pulsos, dur };
}

/* ---------- detección de tempo (flujo espectral y rejillas, ver `nucleoBPM`) ---------- */
/* Detección de tempo. Lo que sigue es la historia de la versión que hubo
   hasta el 12-oct-2026; lo que hace hoy está contado en `nucleoBPM`.
   Tres cosas cambiaron respecto a la versión anterior:
     · Barría 561 tempos de 60 a 200 de 0,25 en 0,25 sobre el archivo ENTERO y
       de forma síncrona: un tema de cinco minutos congelaba la pestaña. Ahora
       analiza una ventana acotada —el tempo no cambia por mirar más—, busca
       primero de 1 en 1 y luego afina alrededor del ganador, y suelta el hilo
       cada pocas evaluaciones para que la interfaz siga viva.
     · Normalizaba a la fuerza al rango 85–180 duplicando o dividiendo: un tema
       a 70 se anunciaba como 140 sin más. Ahora se compara la puntuación de la
       mitad, del doble y del propio candidato, y se elige la mejor; sólo si
       empatan se prefiere la que caiga en el rango habitual.
     · No decía nada de lo segura que estaba. Ahora devuelve una confianza —lo
       que destaca el ganador sobre el promedio— y quien la use puede avisar. */
/* Detección de tempo. Se intenta en el hilo de al lado; si no hay Worker, aquí
   mismo por trozos, como venía haciéndose. Al Worker se le manda una COPIA del
   canal —transferida, no clonada—, porque el Float32Array del AudioBuffer no se
   puede ceder: sigue siendo del motor de audio. */
async function detectBPM(buf, alProgreso) {
  /* Del disco: mira los primeros 30 s (`nucleoBPM`), así que sólo se leen ésos. */
  if (buf && buf.disco) {
    const ch = await clipDiscoLeer(buf.disco, 0, Math.round(buf.disco.sr * 30)), sr0 = buf.disco.sr;
    buf = { sampleRate: sr0, getChannelData: c => ch[c] };
  }
  const d = buf.getChannelData(0), sr = buf.sampleRate;
  const copia = new Float32Array(d).buffer;
  const t = enTrabajador({ t: 'bpm', d: copia, sr }, [copia], alProgreso);
  if (t) { try { return (await t).r; } catch (e) { /* si el Worker falla, se hace aquí */ } }
  return nucleoBPM(d, sr, alProgreso, () => new Promise(r => setTimeout(r)));
}

/* Núcleo de la detección de tempo, sin dependencias del documento: recibe un
   Float32Array y una frecuencia de muestreo, y nada más. Está así a propósito,
   porque el Worker se construye con `toString()` de estas mismas funciones: hay
   UNA implementación, no una copia en la página y otra en el hilo de al lado
   que se desincronizan a la tercera corrección. `ceder` es el hueco para soltar
   el hilo; en el Worker no hace falta y se pasa nulo. */
async function nucleoBPM(d, sr, alProgreso, ceder) {
  /* REHECHO el 12-oct-2026. El de antes autocorrelaba una envolvente de dos
     bandas en desfases ENTEROS de un cuadro de 5 ms —1,2 BPM de salto a 120—
     y contaba los cuadros a 200 por segundo cuando a 44,1 kHz son 200,45 (un
     0,2 % de error de entrada). Con loops de verdad leía 138 o 96 para ~125, y
     sobre trece loops de prueba —house, drum and bass, hip hop con swing,
     techno con mucha cola, trap, ecos de dub, percusión, breaks— acertaba tres.
     Ahora:
     · LA ENVOLVENTE es flujo espectral: cuánto SUBE la magnitud, en escala
       logarítmica, sumado sobre todo el espectro (ventana de ~23 ms, salto de
       5 ms), menos su media local de medio segundo. Un ataque que sube en
       cualquier banda cuenta, y una cola de reverb que no sube, no.
     · EL TEMPO, por REJILLAS como las de Loop Kreaitor: para cada tempo, la
       rejilla de periodo y fase fraccionarios que más ataques recoge, medida
       por su CONTRASTE —lo que vale en sus puntos contra la media—. Se busca
       en la banda de 85 a 180 de 0,25 en 0,25, puntuando el pulso y, con
       menos peso, la blanca y la corchea: el pulso que mejor encaja con sus
       vecinos. Si el doble cabe en la banda y encaja igual —un clic a
       intervalos iguales; medido con la fase fina, porque con la de un
       cuadro la misma rejilla sale un 5 % arriba o abajo—, el doble.
     · EL AFINADO, de 0,01 en 0,01 a ±0,4, con la rejilla del pulso, la de la
       blanca y la redonda: la del compás es la que más distingue el tempo
       exacto en un loop de varios compases. Con los trece, el error queda por
       debajo del 0,2 % (el hip hop con swing y humanizado es el que más se
       aleja; los demás, por debajo del 0,1 %).
     · LA CONFIANZA, del contraste del pulso: un pad sin ataques da ~3, una
       batería de 10 para arriba.
     · LA OTRA OCTAVA (`alterna`), la mitad o el doble, si cae entre 70 y 180 y
       su rejilla recoge al menos el 60 % de lo que la elegida: un break a 87 y
       un drum and bass a 174 son la misma rejilla y no hay cuenta que los
       distinga. Antes sólo se daba la mitad, y sólo si se había doblado.
     Analiza los primeros 30 s: el tempo no cambia por mirar más, y el coste
     va con lo que se mira (~100 ms por cada 10 s). */
  const hop = Math.max(1, Math.round(sr / 200)), dsr = sr / hop;
  let N = 1; while (N < sr * 0.02) N <<= 1;
  const largo = Math.min(d.length, Math.round(sr * 30));
  const n = Math.max(0, Math.floor((largo - N) / hop) + 1);
  if (n < 64) return { bpm: 120, conf: 0, alterna: null };
  const crudo = new Float32Array(n), ven = new Float32Array(N);
  for (let i = 0; i < N; i++) ven[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const re = new Float64Array(N), im = new Float64Array(N), ant = new Float32Array(N / 2);
  for (let f = 0; f < n; f++) {
    const a = f * hop;
    for (let i = 0; i < N; i++) { re[i] = d[a + i] * ven[i]; im[i] = 0; }
    fft(re, im, false);
    let sub = 0;
    for (let k = 1; k < N / 2; k++) {
      const m = Math.log(1 + 100 * Math.sqrt(re[k] * re[k] + im[k] * im[k]));
      if (f && m > ant[k]) sub += m - ant[k];
      ant[k] = m;
    }
    crudo[f] = sub;
    if ((f & 511) === 511) { if (alProgreso) alProgreso(0.5 * f / n); if (ceder) await ceder(); }
  }
  const W = Math.round(dsr * 0.25), env = new Float32Array(n), cs = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + crudo[i];
  let media = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - W), b = Math.min(n, i + W + 1);
    env[i] = Math.max(0, crudo[i] - (cs[b] - cs[a]) / (b - a)); media += env[i];
  }
  media /= n;
  if (!(media > 1e-9)) return { bpm: 120, conf: 0, alterna: null };   // silencio
  // la rejilla de periodo `per` cuadros y fase `o`: lo que vale en sus puntos contra la media
  const junta = (per, o) => {
    let s = 0, k = 0;
    for (let x = o; x < n - 1; x += per) { const i = x | 0, f = x - i; s += env[i] * (1 - f) + env[i + 1] * f; k++; }
    return k ? s / k / media : 0;
  };
  // la mejor fase de un tempo, de `paso` en `paso` cuadros
  const rejilla = (bpm, paso) => {
    const per = dsr * 60 / bpm; let c = 0;
    for (let o = 0; o < per; o += paso) { const v = junta(per, o); if (v > c) c = v; }
    return c;
  };
  const memo = new Map();
  const c = bpm => { const k = Math.round(bpm * 4); let v = memo.get(k); if (v === undefined) { v = rejilla(k / 4, 1); memo.set(k, v); } return v; };
  let best = 120, bestZ = -1, k = 0;
  for (let bpm = 85; bpm <= 180; bpm += 0.25) {
    const z = c(bpm) + 0.5 * c(bpm / 2) + 0.25 * c(bpm * 2);
    if (z > bestZ) { bestZ = z; best = bpm; }
    if ((++k & 31) === 0) { if (alProgreso) alProgreso(0.5 + 0.4 * (bpm - 85) / 95); if (ceder) await ceder(); }
  }
  if (best * 2 <= 180 && rejilla(best * 2, 0.25) >= 0.92 * rejilla(best, 0.25)) best *= 2;
  let afin = best, afinS = -1;
  for (let j = -40; j <= 40; j++) {
    const bpm = best + j * 0.01, v = rejilla(bpm, 0.25) + rejilla(bpm / 2, 0.25) + rejilla(bpm / 4, 0.25);
    if (v > afinS) { afinS = v; afin = bpm; }
  }
  const cb = c(best);
  const conf = Math.max(0, Math.min(1, (cb - 3.5) / 8));
  let alterna = null;
  if (conf >= 0.25) for (const otra of [best / 2, best * 2])
    if (otra >= 70 && otra <= 180 && c(otra) >= 0.6 * cb && (!alterna || c(otra) > c(alterna))) alterna = otra;
  if (alProgreso) alProgreso(1);
  return {
    bpm: Math.round(afin * 100) / 100,
    conf: +conf.toFixed(2),
    alterna: alterna ? Math.round(afin * alterna / best * 100) / 100 : null
  };
}

