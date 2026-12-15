/* ============================================================================
   FLUX · PERCUSIVO — los golpes de un audio y los trozos de un clip
   ----------------------------------------------------------------------------
   El Percusivo parte el clip en TROZOS, de un golpe al siguiente, y suena
   cada uno entero y a su velocidad donde el mapa de flux pone su golpe: es lo
   que ya hace el groove sobre el audio (ver GROOVE), pero cortando por los
   golpes del propio audio. Los golpes son los de Detectar en el editor de
   audio (`detectarTransitorios`), por audio y por sensibilidad, guardados
   aquí: dependen del audio, no del clip, y no van al proyecto.
   Un audio del DISCO no tiene sus muestras en la mano: se pide entero un rato
   (`audioEntero`), se le buscan los golpes y se vuelve a planificar lo que
   suene de él. Mientras tanto suena entero, como un solo trozo.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pcAfinar, pcCalcular, pcGolpes, pcPreparar, pcTrozos, warpTramos, detectarTransitorios });
Object.defineProperties(globalThis, { PC_PRE: { get: () => PC_PRE, enumerable: true, configurable: true }, PC_GOLPES: { get: () => PC_GOLPES, enumerable: true, configurable: true }, pcSens: { get: () => pcSens, set: v => { pcSens = v; }, enumerable: true, configurable: true } });
const PC_PRE = 32;                             // muestras de la fuente delante del ataque
const PC_SENS = [2.4, 1.6, 1.15];              // POCOS, NORMAL, MUCHOS (el umbral de Detectar)
const PC_GOLPES = new Map();                   // 'id|sens|largo' → segundos de la fuente
const PC_PIDIENDO = new Set();
function pcSens(c) { const i = c && c.wp && c.wp.pcSens != null ? c.wp.pcSens | 0 : 1; return PC_SENS[clamp(i, 0, 2)]; }
/* Detectar da cada golpe en el bloque de 256 muestras donde la envolvente
   salta, y el ataque puede caer en cualquier sitio de ese bloque o justo
   antes: hasta 5 ms. Para trocear eso es mucho —un trozo que empieza tarde
   deja el ataque al final del trozo de antes, y al bajar el tempo suena dos
   veces—, así que cada golpe se AFINA a la muestra: el pico del golpe en los
   20 ms siguientes, el primer punto de la envolvente (un máximo deslizante de
   32 muestras) que llega a su mitad, y de ahí hacia atrás mientras pase de
   una quinta parte, hasta 6 ms.
   Y sólo se queda con los que son GOLPES: Detectar también salta donde el
   nivel crece despacio —dos graves que baten—, y trocear o fijar ahí
   estropea un tono. En los 5 ms de detrás de un golpe hay cuatro veces la
   energía de los 5 de delante; en dos graves que baten, no. Mirar además si
   el ataque es de banda ancha se probó y no separaba nada que esto no
   separe, y dejaba fuera la entrada de una nota de bajo. */
function pcAfinar(b, ts) {
  const sr = b.sampleRate, n = b.length, nc = Math.min(2, b.numberOfChannels);
  const ch = []; for (let c = 0; c < nc; c++) ch.push(b.getChannelData(c));
  const ab = i => { let m = 0; for (let c = 0; c < nc; c++) { const v = Math.abs(ch[c][i]); if (v > m) m = v; } return m; };
  const env = (i, W) => { let m = 0; for (let j = Math.max(0, i - W); j <= i; j++) { const v = ab(j); if (v > m) m = v; } return m; };
  const out = [];
  for (const t of ts) {
    const c0 = Math.round(t * sr);
    /* afinarlo a la muestra */
    const a = Math.max(0, c0 - 256), z = Math.min(n - 1, c0 + Math.round(0.02 * sr));
    let P = 0; for (let i = a; i <= z; i++) { const v = ab(i); if (v > P) P = v; }
    if (P < 1e-6) { out.push(t); continue; }
    let i = a; while (i < z && env(i, 32) < 0.5 * P) i++;
    const tope = Math.max(0, i - Math.round(0.006 * sr));
    while (i > tope && ab(i - 1) > 0.2 * P) i--;
    while (i > tope && env(i - 1, 8) > 0.06 * P) i--;
    /* ¿un golpe? La energía de los 5 ms de después y la de los 5 de antes */
    const W5 = Math.round(0.005 * sr);
    let ea = 0, eb = 0;
    for (let k = i; k < Math.min(n, i + W5); k++) for (let c = 0; c < nc; c++) ea += ch[c][k] * ch[c][k];
    for (let k = Math.max(0, i - W5); k < i; k++) for (let c = 0; c < nc; c++) eb += ch[c][k] * ch[c][k];
    if (ea < 4 * eb) continue;
    out.push(i / sr);
  }
  for (let k = 1; k < out.length; k++) if (out[k] <= out[k - 1]) out[k] = out[k - 1] + 1 / sr;
  return out;
}
function pcCalcular(b, sens) { return Float64Array.from(pcAfinar(b, detectarTransitorios(b, sens))); }
function pcGolpes(c) {
  const b = BUFFERS.get(c.bufId); if (!b) return null;
  const sens = pcSens(c), clave = c.bufId + '|' + sens + '|' + b.length;
  const g = PC_GOLPES.get(clave);
  if (g) return g;
  if (b.disco && !b._ch) {
    if (!PC_PIDIENDO.has(clave)) {
      PC_PIDIENDO.add(clave);
      audioEntero(b).then(bb => {
        PC_GOLPES.set(clave, pcCalcular(bb || b, sens));
        PC_PIDIENDO.delete(clave);
        { const sc = selClip(); if (sc && sc.c && sc.c.bufId === c.bufId && sc.c.algo === 'pc') renderAE(); }
        const ts = (P.tracks || []).filter(t => (t.clips || []).concat(lzClips(t)).some(x => x.bufId === c.bufId && (x.algo === 'pc' || x.algo === 'pv2')));
        if (ts.length && E && E.playing) E.repicarClips(null, ts);
      }).catch(() => PC_PIDIENDO.delete(clave));
    }
    return null;
  }
  const r = pcCalcular(b, sens);
  if (PC_GOLPES.size > 64) PC_GOLPES.clear();
  PC_GOLPES.set(clave, r);
  return r;
}
/* Lo que necesita un render: los golpes de todos los clips en Percusivo y en
   Phase Vocoder Duo, también de los del disco, ANTES de planificar. */
async function pcPreparar(Pr) {
  for (const t of (Pr && Pr.tracks) || []) for (const c of (t.clips || []).concat(lzClips(t))) {
    if (!c || (c.algo !== 'pc' && c.algo !== 'pv2') || !c.warp || !c.bufId) continue;
    const b = BUFFERS.get(c.bufId); if (!b) continue;
    const clave = c.bufId + '|' + pcSens(c) + '|' + b.length;
    if (PC_GOLPES.has(clave)) continue;
    try { const bb = b.disco && !b._ch ? await audioEntero(b) : b; PC_GOLPES.set(clave, pcCalcular(bb || b, pcSens(c))); } catch (e) { globalThis.calla?.(e) }
  }
}
/* Los TROZOS de una lista de tramos de flux (pulsos del contenido `b0`–`b1`
   y segundos de la fuente `s0`–`s1`, lineales dentro de cada uno). Un trozo
   empieza en cada golpe y donde la fuente da un salto (un tramo del groove,
   otra vuelta); dentro de un tramo el golpe cae donde lo pone su recta. Cada
   trozo dice dónde empieza y acaba en el contenido, en qué segundo de la
   fuente empieza, cuánto MIDE en la fuente (hasta donde lo deja el mapa: el
   golpe siguiente o el final de su tramo), si empieza en un golpe y si sigue
   al de antes sin salto en la fuente. */
function pcTrozos(tramos, golpes) {
  const out = []; let cur = null;
  const cerrar = (b, sFin) => { if (cur && b > cur.b0 + 1e-9) { cur.b1 = b; cur.tl = sFin - cur.s0; out.push(cur); } cur = null; };
  for (let j = 0; j < tramos.length; j++) {
    const tr = tramos[j], ds = tr.s1 - tr.s0, db = tr.b1 - tr.b0;
    const pegado = cur && j > 0 && Math.abs(tramos[j - 1].s1 - tr.s0) < 1e-7 && Math.abs(tramos[j - 1].b1 - tr.b0) < 1e-9;
    if (!pegado) { if (cur) cerrar(tramos[j - 1].b1, tramos[j - 1].s1); cur = { b0: tr.b0, s0: tr.s0, golpe: false, sigue: false }; }
    if (golpes && ds > 1e-9 && db > 1e-9) {
      let lo = 0, hi = golpes.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (golpes[m] <= tr.s0 + 1e-6) lo = m + 1; else hi = m; }
      for (let k = lo; k < golpes.length && golpes[k] < tr.s1 - 1e-6; k++) {
        const g = golpes[k], b = tr.b0 + (g - tr.s0) * db / ds;
        if (b <= cur.b0 + 1e-9) continue;
        cerrar(b, g);
        cur = { b0: b, s0: g, golpe: true, sigue: true };
      }
    }
  }
  if (cur && tramos.length) cerrar(tramos[tramos.length - 1].b1, tramos[tramos.length - 1].s1);
  return out;
}

/* Tramo [b0,b1) de la repetición → segundos de fuente en sus extremos.
   Devuelve la lista de tramos con sus extremos ya resueltos, partiendo por cada
   marcador que caiga dentro. */
function warpTramos(c, b0, b1, rep, speed) {
  const m = warpMarcas(c);
  const off = c.offset || 0;
  if (!m) {
    /* Sin marcadores, un solo tramo. Con warp, a la velocidad del clip; sin
       warp, a la suya, por el mapa de tempo desde el principio del clip. */
    const fu = b => c.warp ? warpSeg(b, speed) : segFuente(c, 0, b);
    return [{ b0, b1, s0: off + fu(b0), s1: off + fu(b1) }];
  }
  const pts = warpAnclas(c, rep, speed);

  const sEn = b => warpInterp(pts, b, speed);
  const tramos = [];
  let b = b0;
  for (let k = 0; k < pts.length && b < b1 - 1e-9; k++) {
    if (pts[k].b <= b + 1e-9) continue;
    const fin = Math.min(pts[k].b, b1);
    if (fin > b + 1e-9) { tramos.push({ b0: b, b1: fin, s0: sEn(b), s1: sEn(fin) }); b = fin; }
  }
  if (b < b1 - 1e-9) tramos.push({ b0: b, b1, s0: sEn(b), s1: sEn(b1) });
  return tramos;
}

/* Detección de transitorios sobre el buffer decodificado.
   Detector de contenido de alta frecuencia: la diferencia primera acentúa los
   ataques y aplana los graves sostenidos, que es justo lo que hace falta para
   encontrar golpes. Después, máximos locales del flujo positivo separados un
   mínimo, para no soltar tres marcadores dentro del mismo golpe. */
function detectarTransitorios(buf, sensibilidad) {
  const H = 256, n = buf.length;
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const nB = Math.floor(n / H);
  if (nB < 4) return [];
  const env = new Float32Array(nB);
  let prev = 0;
  for (let k = 0; k < nB; k++) {
    let e = 0;
    for (let i = k * H; i < (k + 1) * H && i < n; i++) {
      const x = (L[i] + R[i]) * 0.5;
      const d = x - prev; prev = x;
      e += d * d;
    }
    env[k] = Math.sqrt(e / H);
  }
  const W = 16;                       // ventana de la media móvil, ~85 ms
  const cand = [];
  for (let k = 1; k < nB - 1; k++) {
    let med = 0, cnt = 0;
    for (let j = Math.max(0, k - W); j < Math.min(nB, k + W + 1); j++) { med += env[j]; cnt++; }
    med /= cnt || 1;
    const flujo = env[k] - env[k - 1];
    if (flujo > 0 && env[k] > med * sensibilidad && env[k] > 2e-4) cand.push({ k, f: flujo });
  }
  // máximos locales del flujo, separados al menos 45 ms
  cand.sort((a, b) => b.f - a.f);
  const sep = Math.round(0.045 * buf.sampleRate / H);
  const tomados = [];
  for (const x of cand) {
    if (tomados.some(y => Math.abs(y - x.k) < sep)) continue;
    tomados.push(x.k);
  }
  return tomados.sort((a, b) => a - b).map(k => k * H / buf.sampleRate);
}

})(); // ── fin de los nombres propios
