/* ============================ AUTOMID ============================
   El quinto GENERADOR, pedido por Lord Labsubs el 10-oct-2026: de un clip de
   audio a un clip MIDI. Va en la pista de audio, como Ripper, y lee el mismo
   clip de la misma manera (`ripFuente`, `ripLeer`: su contenido tal como
   suena, sin la cadena de la pista). Dos modos:

   TONAL — Basic Pitch, de Spotify (Apache-2.0): el modelo `nmp.onnx` va
   DENTRO del archivo en base64 (225 KB) y lo corre ONNX Runtime Web, el mismo
   de Separar stems (`dmxCargarOrt`; la primera vez hace falta conexión para
   bajar ONNX Runtime, el modelo no). Lo de alrededor del modelo está
   transcrito del paquete de Python —ventanas, costura, tiempos, ataques
   inferidos y el truco de Melodia— y da sus mismas notas: lo comprueba
   `probar_automid` contra el original. Sin las inflexiones de tono.

   BATERÍA — bombo, caja y charles por plantillas de reparto en bandas (ver
   `AMD_PLANT`), sin modelo.

   VOZ — (9-dic-2026) una sola voz: SwiftF0 (MIT, dentro en base64, 135 KB)
   sigue su tono y `amdVozNotas` saca las notas —sin partir el vibrato ni
   dejar notas sueltas en un glissando— y la curva de cada una, que va al
   clip como su inflexión (expresión por nota). Ver VOZ, más abajo.

   EL DESTINO, como en Ripper: una pista MIDI nueva —con un instrumento de la
   casa: el Piano eléctrico DX de Surgeon en TONAL, BasicBeat en BATERÍA, el
   Lead sincronizado de Surgeon en VOZ— o una de las que hay, una por modo
   (`dstT`, `dstB`, `dstV`). EL SITIO también: lo
   último de este AutoMid se sustituye si sigue allí y salió del mismo clip.
   ================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { amdTiempo, amdNotas, amdModelo, amdVozModelo, amdVozNotas, amdCurvaMover, amdBiquad, amdBateriaAnalisis, amdAfinar, amdGolpes });
Object.defineProperties(globalThis, { AMD: { get: () => AMD, enumerable: true, configurable: true }, AMDV: { get: () => AMDV, enumerable: true, configurable: true }, amdP: { get: () => amdP, enumerable: true, configurable: true }, amdVozUmbral: { get: () => amdVozUmbral, enumerable: true, configurable: true }, amdVozTol: { get: () => amdVozTol, enumerable: true, configurable: true }, amdVozAtaque: { get: () => amdVozAtaque, enumerable: true, configurable: true }, AMD_INSTR: { get: () => AMD_INSTR, enumerable: true, configurable: true }, AMD_V: { get: () => AMD_V, enumerable: true, configurable: true } });
/* ---- Basic Pitch, alrededor del modelo ----
   Transcrito de `basic_pitch/inference.py` y `note_creation.py` de Spotify
   (Apache-2.0): las ventanas con su solape, la costura de lo que devuelve el
   modelo, el tiempo de cada fotograma y el paso de las activaciones a notas
   (`output_to_notes_polyphonic`, con los ataques inferidos y el truco de
   Melodia). Lo mismo que hace el original, número a número: lo comprueba
   `probar_automid` contra el paquete de Python. */
const AMD = {
  SR: 22050, HOP: 256, N: 43844,            // AUDIO_N_SAMPLES = 22050·2 − 256
  FPS: 86, NFR: 172,                         // ANNOTATIONS_FPS, ANNOT_N_FRAMES
  SOLAPE: 30, NOTAS: 88, MIDI0: 21, TOL: 11,
  ENTRADA: 'serving_default_input_2:0',
  NOTA: 'StatefulPartitionedCall:1', ATAQUE: 'StatefulPartitionedCall:2',
  LOTE: 4                                    // ventanas por llamada al modelo
};
AMD.SALTO = AMD.N - AMD.SOLAPE * AMD.HOP;   // 36164
/* Las ventanas: 3840 ceros delante (medio solape) y trozos de N muestras cada
   SALTO, el último rellenado con ceros. */
function amdVentanas(x) {
  const pre = AMD.SOLAPE * AMD.HOP / 2, largo = x.length + pre, n = Math.ceil(largo / AMD.SALTO);
  return { n, ventana(i, dst) {
    dst.fill(0);
    const a = i * AMD.SALTO;
    for (let j = 0; j < AMD.N; j++) { const k = a + j - pre; if (k >= 0 && k < x.length) dst[j] = x[k]; }
  } };
}
/* Lo que devuelve el modelo, ventana a ventana, cosido: fuera medio solape a
   cada lado y recortado al largo del audio en fotogramas (como la versión
   publicada, 0.4.0: `floor(largo · 86 / 22050)`). */
function amdCoser(lotes, largo) {
  const o = AMD.SOLAPE / 2;
  const nF = Math.floor(largo * (AMD.FPS / AMD.SR)), F = AMD.NOTAS;
  const nota = new Float32Array(nF * F), ataque = new Float32Array(nF * F);
  let f = 0;
  for (const l of lotes) {
    for (let w = 0; w < l.n && f < nF; w++) {
      for (let t = o; t < AMD.NFR - o && f < nF; t++, f++) {
        const s = (w * AMD.NFR + t) * F;
        nota.set(l.nota.subarray(s, s + F), f * F);
        ataque.set(l.ataque.subarray(s, s + F), f * F);
      }
    }
  }
  return { nF, nota, ataque };
}
/* El instante de cada fotograma (`model_frames_to_time`), con la corrección
   del original por ventana —incluido su MAGIC_ALIGNMENT_OFFSET—. */
function amdTiempo(i) {
  const off = (AMD.HOP / AMD.SR) * (AMD.NFR - AMD.N / AMD.HOP) + 0.0018;
  return i * AMD.HOP / AMD.SR - off * Math.floor(i / AMD.NFR);
}
/* De activaciones a notas. `op`: ataque y nota (umbrales 0–1), minimo en
   fotogramas, grave y agudo en notas MIDI (incluidas). Devuelve
   [inicio, fin, nota, amplitud] en fotogramas, en el orden del original. */
function amdNotas(m, op) {
  const nF = m.nF, F = AMD.NOTAS, thO = op.ataque, thF = op.nota, minL = op.minimo, TOL = AMD.TOL;
  const frames = Float64Array.from(m.nota), ons = Float64Array.from(m.ataque);
  /* el rango: fuera de él, nada */
  const lo = Math.max(0, Math.round(op.grave) - AMD.MIDI0), hi = Math.min(F, Math.round(op.agudo) - AMD.MIDI0 + 1);
  for (let t = 0; t < nF; t++) for (let f = 0; f < F; f++) if (f < lo || f >= hi) { frames[t * F + f] = 0; ons[t * F + f] = 0; }
  /* los ataques que se deducen de los saltos de nivel (`get_infered_onsets`) */
  const dif = new Float64Array(nF * F);
  let maxO = -Infinity, maxD = -Infinity;
  for (let i = 0; i < ons.length; i++) if (ons[i] > maxO) maxO = ons[i];
  for (let t = 0; t < nF; t++) for (let f = 0; f < F; f++) {
    const x = frames[t * F + f];
    const d1 = x - (t >= 1 ? frames[(t - 1) * F + f] : 0), d2 = x - (t >= 2 ? frames[(t - 2) * F + f] : 0);
    let d = Math.min(d1, d2); if (d < 0 || t < 2) d = 0;
    dif[t * F + f] = d; if (d > maxD) maxD = d;
  }
  if (maxD > 0) for (let i = 0; i < dif.length; i++) { const d = maxO * dif[i] / maxD; if (d > ons[i]) ons[i] = d; }
  /* los picos de los ataques en el tiempo, de atrás adelante */
  const picos = [];
  for (let t = 1; t < nF - 1; t++) for (let f = 0; f < F; f++) {
    const v = ons[t * F + f];
    if (v > ons[(t - 1) * F + f] && v > ons[(t + 1) * F + f] && v >= thO) picos.push(t * F + f);
  }
  const rest = Float64Array.from(frames), notas = [];
  const media = (a, b, f) => { let s = 0; for (let t = a; t < b; t++) s += frames[t * F + f]; return b > a ? s / (b - a) : 0; };
  for (let q = picos.length - 1; q >= 0; q--) {
    const t0 = Math.floor(picos[q] / F), f = picos[q] % F;
    if (t0 >= nF - 1) continue;
    let i = t0 + 1, k = 0;
    while (i < nF - 1 && k < TOL) { if (rest[i * F + f] < thF) k++; else k = 0; i++; }
    i -= k;
    if (i - t0 <= minL) continue;
    for (let t = t0; t < i; t++) { rest[t * F + f] = 0; if (f < F - 1) rest[t * F + f + 1] = 0; if (f > 0) rest[t * F + f - 1] = 0; }
    notas.push([t0, i, f + AMD.MIDI0, media(t0, i, f)]);
  }
  /* el truco de Melodia: lo que queda por encima del umbral, del más fuerte al
     más flojo. Los valores sólo bajan a cero, así que una lista ordenada da el
     mismo orden que buscar el máximo cada vez (y, empatados, el primero). */
  const cand = [];
  for (let i = 0; i < rest.length; i++) if (rest[i] > thF) cand.push(i);
  cand.sort((a, b) => rest[b] - rest[a] || a - b);
  for (const idx of cand) {
    if (!(rest[idx] > thF)) continue;
    const tm = Math.floor(idx / F), f = idx % F;
    rest[idx] = 0;
    let i = tm + 1, k = 0;
    while (i < nF - 1 && k < TOL) {
      if (rest[i * F + f] < thF) k++; else k = 0;
      rest[i * F + f] = 0; if (f < F - 1) rest[i * F + f + 1] = 0; if (f > 0) rest[i * F + f - 1] = 0;
      i++;
    }
    const iFin = i - 1 - k;
    i = tm - 1; k = 0;
    while (i > 0 && k < TOL) {
      if (rest[i * F + f] < thF) k++; else k = 0;
      rest[i * F + f] = 0; if (f < F - 1) rest[i * F + f + 1] = 0; if (f > 0) rest[i * F + f - 1] = 0;
      i--;
    }
    const iIni = i + 1 + k;
    if (iFin - iIni <= minL) continue;
    notas.push([iIni, iFin, f + AMD.MIDI0, media(iIni, iFin, f)]);
  }
  return notas;
}
/* Correr el modelo sobre audio mono a 22 050 Hz. `ses` es una sesión de ONNX
   Runtime; `op.progreso(fr)` y `op.cancelado()`. */
async function amdModelo(ort, ses, x, op) {
  const v = amdVentanas(x), lotes = [];
  for (let i = 0; i < v.n; i += AMD.LOTE) {
    if (op && op.cancelado && op.cancelado()) throw new Error('cancelado');
    const n = Math.min(AMD.LOTE, v.n - i), buf = new Float32Array(n * AMD.N);
    for (let j = 0; j < n; j++) v.ventana(i + j, buf.subarray(j * AMD.N, (j + 1) * AMD.N));
    const r = await ses.run({ [AMD.ENTRADA]: new ort.Tensor('float32', buf, [n, AMD.N, 1]) }, [AMD.NOTA, AMD.ATAQUE]);
    lotes.push({ n, nota: r[AMD.NOTA].data, ataque: r[AMD.ATAQUE].data });
    if (op && op.progreso) op.progreso(Math.min(1, (i + n) / v.n));
  }
  return amdCoser(lotes, x.length);
}

/* ---- VOZ: SwiftF0 y de la curva de tono a notas ----
   El tono lo da SwiftF0 (Lars Nieradzik, MIT; ver AUTOMID · EL MODELO DE
   SWIFTF0): audio mono a 16 kHz, un tono y una confianza cada 256 muestras
   (16 ms, el fotograma i centrado en i·16 ms), con voz si la confianza llega
   a 0,5. Como el paquete de Python: ventanas de 1875 fotogramas (30 s) con
   11 de contexto detrás y 10 delante, y sin voz donde el pico del fotograma
   no llega a 1e-3 (en silencio digital el modelo inventa). El nivel de cada
   fotograma, en dB, con el suyo y el anterior.
   De ahí a notas (`amdVozNotas`), lo de la casa, medido con voces fabricadas
   de tono conocido (vibrato de 50 y 110 cents, glissandos, desafinada, ruido,
   reverb, la-la-la en la misma nota y un portamento lento), cada una con siete
   desfases contra los fotogramas:
   1. los huecos sin voz de 1–2 fotogramas sin bajón de nivel se rellenan;
   2. cada tramo con voz (3 fotogramas como poco) se parte en ALTURAS con un
      Viterbi sobre la media de 11 fotogramas (176 ms, se come el vibrato):
      un estado por semitono, cambiar cuesta ESTABILIDAD;
   3. y en ATAQUES: un bajón de nivel que vuelve a subir (una consonante
      sonora entre dos sílabas en la misma nota);
   4. los trozos de paso —su altura entre las de sus vecinos: de menos de
      150 ms sin quedarse quietos, o un glissando de hasta 400 ms que en medio
      sigue moviéndose— se reparten
      entre los dos; lo que no llega a MÁS CORTA, con el vecino de altura más
      parecida; dos seguidos en la misma altura sin ataque entre ellos, uno;
   5. el corte entre dos alturas, donde la curva (mediana de 3) cruza la
      mitad entre las dos tal como se cantan, a ±8 fotogramas de donde estaba.
   La altura de una nota es la mediana de su curva sin los bordes; su curva,
   lo que se aparta de esa altura, simplificada a 3 cents. */
const AMDV = { SR: 16000, HOP: 256, WIN: 1875, IZQ: 11, DCH: 10, FMIN: 46.875, FMAX: 2093.75, SILENCIO: 1e-3 };
AMDV.FP = AMDV.HOP / AMDV.SR;
async function amdVozModelo(ort, ses, x, op) {
  const { HOP, WIN, IZQ, DCH } = AMDV, n = Math.max(1, Math.floor(x.length / HOP));
  const p = new Float64Array(n), c = new Float64Array(n), db = new Float64Array(n);
  const fmin = new ort.Tensor('float32', new Float32Array([AMDV.FMIN]), []), fmax = new ort.Tensor('float32', new Float32Array([AMDV.FMAX]), []);
  for (let a = 0; a < n; a += WIN) {
    if (op && op.cancelado && op.cancelado()) throw new Error('cancelado');
    const b = Math.min(a + WIN, n), l = Math.max(0, a - IZQ);
    const w = b < n ? x.subarray(l * HOP, Math.min(x.length, (b + DCH) * HOP)) : x.subarray(l * HOP);
    const r = await ses.run({ audio: new ort.Tensor('float32', Float32Array.from(w), [1, w.length]), fmin, fmax });
    const rp = r.pitch.data, rc = r.confidence.data;
    for (let i = a; i < b; i++) { p[i] = Number(rp[i - l]); c[i] = rc[i - l]; }
    if (op && op.progreso) op.progreso(b / n);
  }
  let ant = 0;
  for (let i = 0; i < n; i++) {
    let pico = 0, pw = 0;
    for (let j = i * HOP; j < (i + 1) * HOP; j++) { const v = j < x.length ? x[j] : 0; pw += v * v; if (Math.abs(v) > pico) pico = Math.abs(v); }
    if (pico < AMDV.SILENCIO) c[i] = 0;
    db[i] = 20 * Math.log10(Math.max(Math.sqrt((ant + pw) / 512), 1e-7));
    ant = pw;
  }
  return { n, p, c, db };
}
/* la mediana, como numpy (con un número par, la media de las dos del medio) */
function amdMediana(a, i0, i1) {
  const v = Array.prototype.slice.call(a, i0, i1).sort((x, y) => x - y), n = v.length;
  return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
}
/* Ramer–Douglas–Peucker: los índices que quedan */
function amdRdp(t, y, eps) {
  const n = t.length;
  if (n < 3) return [...Array(n).keys()];
  const keep = [0, n - 1], pila = [[0, n - 1]];
  while (pila.length) {
    const [a, b] = pila.pop();
    if (b - a < 2) continue;
    let k = -1, peor = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(y[i] - (y[a] + (y[b] - y[a]) * (t[i] - t[a]) / (t[b] - t[a])));
      if (d > peor) { peor = d; k = i; }
    }
    if (peor > eps) { keep.push(k); pila.push([a, k], [k, b]); }
  }
  return keep.sort((x, y) => x - y);
}
/* Las notas: [{q, t0, t1, L, curva: [t, desvío, …]}] en segundos (t0 de la
   nota) y semitonos; v, la fuerza, contra la más fuerte. `op`: umbral
   (confianza, 0–1), tol (lo que cuesta cambiar de altura), ataque (dB),
   minimo (s), grave y agudo (MIDI). */
function amdVozNotas(V, op) {
  const { n, p, c, db } = V, FP = AMDV.FP, umbral = op.umbral, tol = op.tol, ataque = op.ataque, minimo = op.minimo;
  const v = new Uint8Array(n), m = new Float64Array(n).fill(NaN);
  for (let i = 0; i < n; i++) if (c[i] >= umbral && p[i] > 0) { v[i] = 1; m[i] = 69 + 12 * Math.log2(Math.max(p[i], 1e-9) / 440); }
  /* 1 · huecos de 1–2 fotogramas sin bajón de nivel */
  for (let i = 0; i < n;) {
    if (v[i]) { i++; continue; }
    let j = i; while (j < n && !v[j]) j++;
    if (i > 0 && j < n && j - i <= 2 && Math.abs(m[i - 1] - m[j]) < 1.5) {
      let mn = Infinity; for (let k = i; k < j; k++) mn = Math.min(mn, db[k]);
      if (mn > Math.max(db[i - 1], db[j]) - ataque)
        for (let k = i; k < j; k++) { m[k] = m[i - 1] + (m[j] - m[i - 1]) * (k - i + 1) / (j - i + 1); v[k] = 1; }
    }
    i = j;
  }
  /* 2 · los tramos con voz */
  const tramos = [];
  for (let i = 0; i < n;) {
    if (!v[i]) { i++; continue; }
    let j = i; while (j < n && v[j]) j++;
    if (j - i >= 3) tramos.push([i, j]);
    i = j;
  }
  const out = [];
  const alt = (s, e) => { const r = Math.max(0, Math.min(3, Math.floor((e - s) / 4))); return e - s - 2 * r >= 1 ? amdMediana(m, s + r, e - r) : amdMediana(m, s, e); };
  for (const [a, b] of tramos) {
    const L = b - a;
    /* la media de 11 fotogramas */
    const cs = new Float64Array(L + 1); for (let q = 0; q < L; q++) cs[q + 1] = cs[q] + m[a + q];
    const sm = new Float64Array(L);
    for (let q = 0; q < L; q++) { const i0 = Math.max(0, q - 5), i1 = Math.min(L, q + 6); sm[q] = (cs[i1] - cs[i0]) / (i1 - i0); }
    /* las alturas: Viterbi */
    let mn = Infinity, mx = -Infinity; for (let q = 0; q < L; q++) { mn = Math.min(mn, sm[q]); mx = Math.max(mx, sm[q]); }
    const lo = Math.floor(mn) - 1, hi = Math.ceil(mx) + 1, NS = hi - lo + 1;
    let coste = new Float64Array(NS); for (let s = 0; s < NS; s++) coste[s] = (sm[0] - (lo + s)) ** 2;
    const atras = new Int32Array(L * NS);
    for (let q = 1; q < L; q++) {
      let mejor = 0; for (let s = 1; s < NS; s++) if (coste[s] < coste[mejor]) mejor = s;
      const salto = coste[mejor] + tol, nuevo = new Float64Array(NS);
      for (let s = 0; s < NS; s++) {
        atras[q * NS + s] = coste[s] <= salto ? s : mejor;
        nuevo[s] = Math.min(coste[s], salto) + (sm[q] - (lo + s)) ** 2;
      }
      coste = nuevo;
    }
    const st = new Int32Array(L);
    let fin = 0; for (let s = 1; s < NS; s++) if (coste[s] < coste[fin]) fin = s;
    st[L - 1] = fin;
    for (let q = L - 1; q > 0; q--) st[q - 1] = atras[q * NS + st[q]];
    const cortes = [0];
    for (let q = 1; q < L; q++) if (st[q] !== st[q - 1]) cortes.push(q);
    /* 3 · los ataques */
    const ataques = new Set();
    for (let q = 2; q < L - 2; q++) {
      const d = db[a + q];
      if (!(d <= db[a + q - 1] && d <= db[a + q + 1])) continue;
      let antes = -Infinity, despues = -Infinity;
      for (let r = Math.max(0, q - 8); r < q; r++) antes = Math.max(antes, db[a + r]);
      for (let r = q + 1; r < Math.min(L, q + 9); r++) despues = Math.max(despues, db[a + r]);
      if (antes - d >= ataque && despues - d >= ataque && cortes.every(x => Math.abs(q - x) > 4)) { cortes.push(q); ataques.add(a + q); }
    }
    cortes.sort((x, y) => x - y); cortes.push(L);
    let segs = [];
    for (let r = 0; r < cortes.length - 1; r++) if (cortes[r + 1] > cortes[r]) segs.push([a + cortes[r], a + cortes[r + 1]]);
    const juntarIguales = () => {
      for (let r = 1; r < segs.length;) {
        if (Math.round(alt(...segs[r - 1])) === Math.round(alt(...segs[r])) && !ataques.has(segs[r][0])) { segs[r - 1] = [segs[r - 1][0], segs[r][1]]; segs.splice(r, 1); }
        else r++;
      }
    };
    juntarIguales();
    const med3 = Float64Array.from(m);
    for (let q = a + 1; q < b - 1; q++) med3[q] = amdMediana(m, q - 1, q + 2);
    /* 4 · los trozos de paso */
    for (let r = 1; r < segs.length - 1;) {
      const [s_, e_] = segs[r], h = alt(s_, e_), hl = alt(...segs[r - 1]), hr = alt(...segs[r + 1]);
      /* un glissando: de una punta a otra, un semitono como poco, y en medio
         la curva (la media de 11) sigue moviéndose */
      const mi = Math.floor((s_ + e_) / 2) - a;
      const glis = e_ - s_ >= 4 && Math.abs(amdMediana(m, e_ - 3, e_) - amdMediana(m, s_, s_ + 3)) >= 1.0 && Math.abs(sm[Math.min(L - 1, mi + 2)] - sm[Math.max(0, mi - 2)]) >= 0.4;
      let quieto = 0; for (let q = s_; q < e_; q++) if (Math.abs(med3[q] - Math.round(h)) <= 0.75) quieto++;
      if ((((e_ - s_) * FP < 0.15 && quieto < 5) || (glis && (e_ - s_) * FP <= 0.4)) && Math.min(hl, hr) < h && h < Math.max(hl, hr) && Math.round(hl) !== Math.round(hr)) {
        const mid = Math.floor((s_ + e_) / 2); segs[r - 1] = [segs[r - 1][0], mid]; segs[r + 1] = [mid, segs[r + 1][1]]; segs.splice(r, 1);
      } else r++;
    }
    juntarIguales();
    /* los que no llegan a MÁS CORTA */
    for (let cambio = true; cambio && segs.length > 1;) {
      cambio = false;
      for (let r = 0; r < segs.length; r++) {
        const [s_, e_] = segs[r];
        if ((e_ - s_) * FP >= minimo) continue;
        const h = alt(s_, e_);
        const izq = r > 0 ? Math.abs(alt(...segs[r - 1]) - h) : 1e9, der = r < segs.length - 1 ? Math.abs(alt(...segs[r + 1]) - h) : 1e9;
        if (izq <= der) segs[r - 1] = [segs[r - 1][0], e_]; else segs[r + 1] = [s_, segs[r + 1][1]];
        segs.splice(r, 1); cambio = true; break;
      }
    }
    juntarIguales();
    /* 5 · el corte entre dos alturas */
    for (let r = 1; r < segs.length; r++) {
      const a1 = alt(...segs[r - 1]), a2 = alt(...segs[r]), h1 = Math.round(a1), h2 = Math.round(a2);
      if (h1 === h2) continue;
      const c0 = segs[r][0], mid = (a1 + a2) / 2; let mejor = null;
      for (let q = Math.max(segs[r - 1][0] + 1, c0 - 8); q <= Math.min(segs[r][1] - 1, c0 + 8); q++)
        if ((med3[q - 1] - mid) * (h2 - h1) < 0 && 0 <= (med3[q] - mid) * (h2 - h1))
          if (mejor === null || Math.abs(q - c0) < Math.abs(mejor - c0)) mejor = q;
      if (mejor !== null) { segs[r - 1] = [segs[r - 1][0], mejor]; segs[r] = [mejor, segs[r][1]]; }
    }
    for (const [s, e] of segs) {
      if ((e - s) * FP < minimo) continue;
      const q = Math.round(alt(s, e));
      if (q < op.grave || q > op.agudo) continue;
      let L2 = -Infinity; for (let i = s; i < Math.min(e, s + 10); i++) L2 = Math.max(L2, db[i]);
      const tt = [], dev = [];
      for (let i = s; i < e; i++) { tt.push((i - s) * FP); dev.push(m[i] - q); }
      const curva = [];
      for (const i of amdRdp(tt, dev, 0.03)) curva.push(tt[i], dev[i]);
      out.push({ q, t0: s * FP, t1: e * FP, L: L2, curva });
    }
  }
  if (out.length) {
    const Lmax = Math.max(...out.map(o => o.L));
    out.forEach(o => { o.v = Math.max(1, Math.min(127, Math.round(127 * Math.pow(10, (o.L - Lmax) / 40)))); });
  }
  return out;
}
/* Los mandos de VOZ, de 0 a 100: la confianza que pide (Voz, 50 → 0,5), lo que
   cuesta cambiar de altura (Estabilidad, 50 → 14) y el bajón de un ataque
   (Ataques, 50 → 8 dB). Medido con las voces fabricadas: de 10 a 20 en
   Estabilidad y de 6 a 14 dB en Ataques, todas las notas bien. */
const amdP = (p, k, d) => (p[k] == null || p[k] === '' || !isFinite(+p[k]) ? d : +p[k]);
const amdVozUmbral = p => clamp(0.8 - 0.6 * clamp(amdP(p, 'vzs', 50), 0, 100) / 100, 0.05, 0.95);
const amdVozTol = p => 1.4 * Math.pow(10, clamp(amdP(p, 'vze', 50), 0, 100) / 50);
const amdVozAtaque = p => 2 + 12 * clamp(amdP(p, 'vza', 50), 0, 100) / 100;
/* La curva de una nota cuyo principio se ha movido `d` pulsos (CUANTIZAR):
   sigue donde suena, recortada a la nota nueva, de 0 a `l`. */
function amdCurvaMover(cv, d, l) {
  const t = [], y = [];
  for (let i = 0; i < cv.length; i += 2) { t.push(cv[i] + d); y.push(cv[i + 1]); }
  if (!t.length) return [];
  const val = x => {
    if (x <= t[0]) return y[0];
    if (x >= t[t.length - 1]) return y[y.length - 1];
    let i = 1; while (t[i] < x) i++;
    return y[i - 1] + (y[i] - y[i - 1]) * (x - t[i - 1]) / (t[i] - t[i - 1]);
  };
  const o = [0, val(0)];
  for (let i = 0; i < t.length; i++) if (t[i] > 1e-9 && t[i] < l - 1e-9) o.push(t[i], y[i]);
  o.push(l, val(l));
  return o;
}

/* ---- BATERÍA: bombo, caja y charles ----
   Seis bandas con filtros de cuarto orden y, en cada una, su nivel cada H
   muestras. Un GOLPE es un salto de nivel en las bandas que suenan (la suma de
   sus saltos en dB, pesada por lo cerca que está cada banda de su máximo). De
   cada golpe sale cuánto subió cada banda, y eso se reparte entre tres
   PLANTILLAS —cómo reparte un bombo, una caja y un charles su energía por
   bandas—, por mínimos cuadrados no negativos: un golpe puede ser varias cosas
   a la vez, bombo y charles juntos. Las plantillas de fábrica (`AMD_PLANT`,
   la mediana de golpes sueltos de BasicBeat en sus tres kits y de PeakDrums)
   se ajustan al clip con unas vueltas de NMF atadas a ellas: así se acercan a
   SU bombo sin dejar de ser un bombo. Medido con patrones de esas cajas
   (`_pruebas/medir_automid_bateria.mjs`, ±25 ms): F 0,99 en bombo, 0,85 en
   caja —se le cuela algo de un charles sobre un bombo y pierde las flojas— y
   0,94 en charles, que pierde alguno de los que caen con la caja. */
const AMD_BANDAS = [[30, 90], [90, 200], [200, 800], [800, 3000], [3000, 8000], [8000, 16000]];
const AMD_PLANT = [   // filas: bandas; columnas: bombo, caja, charles
  [2.16818e-01, 1.40604e-03, 7.91903e-07],
  [5.14921e-01, 4.55943e-02, 1.38226e-05],
  [7.36209e-02, 2.10125e-01, 8.38318e-04],
  [8.40773e-06, 1.70659e-01, 3.47408e-02],
  [2.16796e-06, 1.58704e-01, 4.00298e-01],
  [1.49281e-06, 3.31938e-02, 5.11063e-01]
];
/* Por instrumento: la banda donde se afina el instante y la nota de fábrica. */
/* `clave`: las bandas que son SUYAS; `sig` y `parte`, lo que tiene que aportar
   un instrumento a un golpe para contar —cuánto empeora el ajuste sin él, y
   qué parte de la subida de sus bandas explica—. Sólo la caja los necesita:
   sin ellos, el ruido de un charles o el cuerpo de un bombo la encienden. */
const AMD_INSTR = [
  { k: 'G', banda: 1, nota: 36, clave: [0, 1], sig: 0, parte: 0 },
  { k: 'M', banda: 3, nota: 38, clave: [2, 3], sig: 0.1, parte: 0.4 },
  { k: 'A', banda: 5, nota: 42, clave: [4, 5], sig: 0, parte: 0 }
];
const AMD_V = { W: 256, H: 128, THETA: 6, ITER: 30, BETA: 5, SEP: 0.03 };
function amdBiquad(x, tipo, f, sr) {
  const w = 2 * Math.PI * Math.min(f, 0.45 * sr) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2);
  let b0, b1, b2;
  if (tipo === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
  const a0 = 1 + al, a1 = -2 * cs / a0, a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function amdBanda(x, [lo, hi], sr) {
  let y = amdBiquad(amdBiquad(x, 'hp', lo, sr), 'hp', lo, sr);
  return amdBiquad(amdBiquad(y, 'lp', hi, sr), 'lp', hi, sr);
}
/* Mínimos cuadrados no negativos con tres columnas, exactos: se prueban los
   ocho subconjuntos y se queda el mejor que no tenga ningún coeficiente
   negativo. Devuelve los coeficientes y el residuo de cada subconjunto
   (`res[máscara]`, el mejor dentro de ella) para medir cuánto aporta cada
   columna. */
function amdNnls3(T, x) {
  const B = T.length, sol = [], resM = new Float64Array(8).fill(Infinity);
  const xx = x.reduce((a, v) => a + v * v, 0);
  for (let m = 0; m < 8; m++) {
    const c = [0, 1, 2].filter(i => m & (1 << i));
    let a = [0, 0, 0], ok = true;
    if (c.length) {
      const n = c.length, G = [], h = [];
      for (let i = 0; i < n; i++) { G.push([]); let s = 0; for (let b = 0; b < B; b++) s += T[b][c[i]] * x[b]; h.push(s);
        for (let j = 0; j < n; j++) { let g = 0; for (let b = 0; b < B; b++) g += T[b][c[i]] * T[b][c[j]]; G[i].push(g); } }
      const z = amdResolver(G, h);
      if (!z) ok = false; else c.forEach((ci, i) => { a[ci] = z[i]; if (z[i] < 0) ok = false; });
    }
    if (!ok) continue;
    let r = 0; for (let b = 0; b < B; b++) { const e = x[b] - T[b][0] * a[0] - T[b][1] * a[1] - T[b][2] * a[2]; r += e * e; }
    sol[m] = { a, r };
  }
  /* el mejor dentro de cada máscara */
  for (let m = 0; m < 8; m++) for (let q = 0; q < 8; q++) if ((q & m) === q && sol[q] && sol[q].r < resM[m]) resM[m] = sol[q].r;
  let mej = sol[0]; for (let m = 1; m < 8; m++) if (sol[m] && sol[m].r < mej.r) mej = sol[m];
  return { a: mej.a, r: mej.r, resM, xx };
}
function amdResolver(G, h) {   // Gauss con pivote, n ≤ 3
  const n = h.length, M = G.map((f, i) => f.concat([h[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (Math.abs(M[p][c]) < 1e-300) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j]; }
  }
  return M.map((f, i) => f[n] / f[i]);
}
/* El análisis, que no depende de los mandos: los golpes, lo que tiene cada uno
   de bombo, caja y charles, y la señal de las bandas donde se afinan. */
function amdBateriaAnalisis(x0, sr) {
  /* silencio delante: un golpe en la primera muestra también es un salto */
  const PRE = 16 * AMD_V.H, x = new Float32Array(x0.length + PRE); x.set(x0, PRE);
  const { W, H, THETA, ITER } = AMD_V, n = Math.max(0, Math.floor((x.length - W) / H) + 1), NB = AMD_BANDAS.length;
  const Y = [], E = [], L = [], Lmax = [];
  AMD_BANDAS.forEach((bd, b) => {
    const y = amdBanda(x, bd, sr), e = new Float64Array(n);
    let mx = 0;
    for (let t = 0; t < n; t++) { let s = 0; for (let i = t * H, f = i + W; i < f; i++) s += y[i] * y[i]; e[t] = s / W; if (e[t] > mx) mx = e[t]; }
    const piso = mx * 1e-7 + 1e-20, l = new Float64Array(n);
    let lm = -Infinity; for (let t = 0; t < n; t++) { l[t] = 10 * Math.log10(e[t] + piso); if (l[t] > lm) lm = l[t]; }
    Y.push(AMD_INSTR.some(q => q.banda === b) ? y : null); E.push(e); L.push(l); Lmax.push(lm);
  });
  /* la función de golpes: los saltos de 3 cuadros, pesados por lo cerca que
     está la banda de su máximo justo después */
  const O = new Float64Array(n);
  for (let t = 3; t < n; t++) {
    let o = 0;
    for (let b = 0; b < NB; b++) {
      const j = L[b][t] - L[b][t - 3]; if (j <= 0) continue;
      let lp = -Infinity; for (let d = 0; d <= 8 && t + d < n; d++) if (L[b][t + d] > lp) lp = L[b][t + d];
      o += j * clamp((lp - (Lmax[b] - 40)) / 40, 0, 1);
    }
    O[t] = o;
  }
  const ev = [], minSep = Math.round(AMD_V.SEP * sr / H);
  for (let t = 3; t < n; t++) {
    if (O[t] < THETA) continue;
    let pico = true;
    for (let d = -6; d <= 6 && pico; d++) { const u = t + d; if (d && u >= 3 && u < n && (O[u] > O[t] || (O[u] === O[t] && u < t))) pico = false; }
    if (!pico || (ev.length && t - ev[ev.length - 1] < minSep)) continue;
    ev.push(t);
  }
  /* cuánto sube cada banda en cada golpe */
  const X = ev.map(t => AMD_BANDAS.map((_, b) => {
    let pre = 0; if (t - 3 >= 1) { let s = 0, c = 0; for (let u = Math.max(0, t - 8); u < t - 3; u++) { s += E[b][u]; c++; } pre = s / c; }
    let post = 0; for (let d = 0; d <= 8 && t + d < n; d++) if (E[b][t + d] > post) post = E[b][t + d];
    return Math.max(0, post - pre);
  }));
  const s = AMD_BANDAS.map((_, b) => X.reduce((m, v) => Math.max(m, v[b]), 0) + 1e-30);
  const Xw = X.map(v => v.map((y, b) => y / s[b]));
  const norm = T => { for (let i = 0; i < 3; i++) { let c = 0; for (let b = 0; b < NB; b++) c += T[b][i]; for (let b = 0; b < NB; b++) T[b][i] /= c || 1; } return T; };
  const T0 = norm(AMD_PLANT.map((f, b) => f.map(v => v / s[b])));
  let T = T0.map(f => f.slice());
  /* unas vueltas de NMF con la plantilla atada a la de fábrica */
  if (ev.length) {
    let A = Xw.map(x => amdNnls3(T, x).a);
    for (let it = 0; it < ITER; it++) {
      for (let j = 0; j < A.length; j++) for (let i = 0; i < 3; i++) {
        let num = 0, den = 0;
        for (let b = 0; b < NB; b++) { let tx = 0; for (let q = 0; q < 3; q++) tx += T[b][q] * A[j][q]; num += T[b][i] * Xw[j][b]; den += T[b][i] * tx; }
        A[j][i] *= num / (den + 1e-12);
      }
      const T2 = T.map(f => f.slice());
      for (let b = 0; b < NB; b++) for (let i = 0; i < 3; i++) {
        let num = AMD_V.BETA * T0[b][i], den = AMD_V.BETA * T[b][i];
        for (let j = 0; j < A.length; j++) { let tx = 0; for (let q = 0; q < 3; q++) tx += T[b][q] * A[j][q]; num += Xw[j][b] * A[j][i]; den += tx * A[j][i]; }
        T2[b][i] = T[b][i] * num / (den + 1e-12);
      }
      T = norm(T2);
    }
  }
  const golpes = ev.map((t, j) => {
    const r = amdNnls3(T, Xw[j]);
    /* lo que aporta cada uno: cuánto empeora el ajuste sin él */
    const sig = [0, 1, 2].map(i => r.a[i] > 0 ? (r.resM[7 & ~(1 << i)] - r.r) / (r.xx + 1e-30) : 0);
    const parte = AMD_INSTR.map((q, i) => { let e = 0, x = 0; q.clave.forEach(b => { e += T[b][i] * r.a[i]; x += Xw[j][b]; }); return Math.min(1, e / (x + 1e-30)); });
    return { t, a: r.a, sig, parte };
  });
  const maxA = [0, 1, 2].map(i => golpes.reduce((m, g) => Math.max(m, g.a[i]), 0));
  return { sr, n, golpes, maxA, Y, PRE };
}
/* El instante del golpe, afinado en la banda del instrumento: donde más sube
   su nivel en un milisegundo, cerca del salto. */
function amdAfinar(y, sr, t0) {
  const { H, W } = AMD_V, a = Math.max(40, (t0 - 6) * H), b = Math.min(y.length - 32, t0 * H + W);
  const env = [];
  for (let i = a - 32; i < b; i += 8) { let s = 0; for (let j = i; j < i + 32; j++) s += y[j] * y[j]; env.push([i + 16, 10 * Math.log10(s / 32 + 1e-20)]); }
  let mejor = -Infinity, en = t0 * H;
  for (let k = 4; k < env.length; k++) { const d = env[k][1] - env[k - 4][1]; if (d > mejor) { mejor = d; en = env[k][0]; } }
  return en;
}
/* Los golpes con los mandos: la sensibilidad de cada uno (0–100) es hasta
   cuántos dB por debajo de su golpe más fuerte se oye (de 3 a 33; de fábrica,
   8 el bombo, 6 la caja —el ruido de un charles sobre un bombo se le parece— y
   25 el charles, que tiene golpes más flojos). Devuelve
   [{s (segundos), b (0 bombo, 1 caja, 2 charles), v}]. */
function amdGolpes(an, sens) {
  const sal = [];
  an.golpes.forEach(g => [0, 1, 2].forEach(i => {
    const mx = an.maxA[i]; if (!(mx > 0) || !(g.a[i] > 0)) return;
    const rango = 3 + 30 * clamp(+sens[i], 0, 100) / 100;
    if (g.a[i] < mx * Math.pow(10, -rango / 10) || g.sig[i] < AMD_INSTR[i].sig || g.parte[i] < AMD_INSTR[i].parte) return;
    g.fino = g.fino || [];
    if (g.fino[i] == null) g.fino[i] = amdAfinar(an.Y[AMD_INSTR[i].banda], an.sr, g.t);
    sal.push({ s: Math.max(0, g.fino[i] - an.PRE) / an.sr, b: i, v: Math.max(1, Math.min(127, Math.round(127 * Math.sqrt(g.a[i] / mx)))) });
  }));
  return sal.sort((a, b) => a.s - b.s || a.b - b.b);
}

/* ---- AUTOMID · el modelo de Basic Pitch ----
   `nmp.onnx` de spotify/basic-pitch (basic_pitch/saved_models/icassp_2022),
   Apache-2.0, Copyright 2022 Spotify AB; tal cual, en base64 (225 KB). Va
   dentro del archivo: no hay que descargarlo. */
})(); // ── fin de los nombres propios
