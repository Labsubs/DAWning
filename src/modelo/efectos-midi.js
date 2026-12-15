/* ============================================================================
   EFECTOS MIDI
   Transforman el flujo de notas antes de llegar al instrumento. Son
   deterministas a propósito: dependen solo de la posición absoluta y de una
   semilla, nunca de un estado acumulado. Así el bucle, el salto de cursor y
   la exportación offline dan exactamente el mismo resultado.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { tmRandom, tmHash, tmSequence, tmSnapshot, apagarVoz, sincronizarFader, verFader, rangoVer, tempoInvalidar, tempoDesdeCero, tempoPuntos, tempoTabla, tempoB2S, tempoS2B, tempoEn, tempoTablaFija, tempoTramoBpm, tempoEnTabla, tempoEmpalmar, tempoVigente, tempoQueManda, tempoRampa, tempoMenuRampa, sigEn, barraEn, snapToKey });
Object.defineProperties(globalThis, { tempoFirma: { get: () => tempoFirma, enumerable: true, configurable: true }, tempoVariable: { get: () => tempoVariable, enumerable: true, configurable: true }, NVOZ: { get: () => NVOZ, set: v => { NVOZ = v; }, enumerable: true, configurable: true } });
function tmRandom(seed) {
  let s = (seed | 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
/* Mezclador entero para los sorteos por paso.
   Sembrar el LCG con una función lineal de k y tomar su primera salida devolvía
   una progresión aritmética mod 1 —una secuencia de Weyl con incremento fijo de
   0,7327—: ni la densidad ni la velocidad eran aleatorias, precesaban. */
function tmHash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* Registro de desplazamiento de la Turing Machine, simulado desde la semilla */
const TM_CACHE = new Map();
function tmPasos(n) { return Math.ceil(512 / n) * n; }   // múltiplo de n: el
                                                          // rebobinado del módulo
                                                          // cae en frontera de bucle
function tmSequence(seed, len, prob) {
  const n = Math.max(2, Math.min(16, Math.round(len)));
  /* La clave llevaba prob.toFixed(3) mientras la secuencia se calculaba con el
     valor completo: dos posiciones del mando que redondean igual devolvían la
     secuencia de la primera que se hubiera calculado en la sesión, así que el
     mismo proyecto podía sonar distinto según en qué orden se tocó el mando.
     Era el único estado acumulado en los dispositivos MIDI, que por contrato son
     funciones puras de la posición. La clave usa ahora el valor exacto. */
  const key = seed + '|' + n + '|' + prob;
  if (TM_CACHE.has(key)) return TM_CACHE.get(key);
  const rnd = tmRandom(seed);
  const reg = [];
  for (let i = 0; i < n; i++) reg.push(rnd() < 0.5 ? 1 : 0);
  const largo = tmPasos(n);
  const out = new Float32Array(largo);
  for (let k = 0; k < largo; k++) {
    let v = 0;
    for (let i = 0; i < 8; i++) v = (v << 1) | reg[i % n];
    out[k] = v / 255;
    const bit = reg[n - 1];
    reg.pop();
    reg.unshift(rnd() < prob ? 1 - bit : bit);   // el mando decide si muta
  }
  if (TM_CACHE.size > 40) TM_CACHE.clear();
  TM_CACHE.set(key, out);
  return out;
}
/* Instantánea del registro tal como está en el paso k0.
   El efecto no guarda estado entre bloques —todo es función pura de la posición
   absoluta, para que el bucle, el salto de cursor y el render offline coincidan—,
   así que «las últimas notas» no existen como objeto: hay que reconstruirlas
   simulando la máquina hasta ese paso. Se capturan siempre 16 valores (el máximo
   de «Pasos») para que cambiar la longitud con el bloqueo puesto recorte o alargue
   el bucle sin recapturar nada. */
function tmSnapshot(seed, len, prob, k0) {
  const n = Math.max(2, Math.min(16, Math.round(len)));
  const rnd = tmRandom(seed | 0);
  const reg = [];
  for (let i = 0; i < n; i++) reg.push(rnd() < 0.5 ? 1 : 0);
  const paso = () => {
    let v = 0;
    for (let i = 0; i < 8; i++) v = (v << 1) | reg[i % n];
    const bit = reg[n - 1];
    reg.pop(); reg.unshift(rnd() < prob ? 1 - bit : bit);
    return v / 255;
  };
  const largo = tmPasos(n);
  const inicio = ((k0 % largo) + largo) % largo;   // misma fase que está sonando
  for (let k = 0; k < inicio; k++) paso();
  const out = [];
  for (let i = 0; i < 16; i++) out.push(paso());
  return out;
}
/* Ajusta una nota MIDI al grado más cercano de una escala con tónica dada */
/* Apaga una voz de nodo con un fundido corto en vez de un stop() seco.
   panic() se llama en cada Parar, y cortar una cola de release a media onda
   chasquea siempre. 5 ms es inaudible y suficiente. */
function apagarVoz(ctx, gan, nodos, fin) {
  const t = ctx.currentTime, F = 0.005;
  try {
    congelarEn(gan, t, fin);
    gan.linearRampToValueAtTime(0, t + F);
  } catch (e) { try { gan.value = 0; } catch (e2) { globalThis.calla?.(e2) } }
  nodos.forEach(nd => { try { nd.stop(t + F + 0.01); } catch (e) { globalThis.calla?.(e) } });
}
/* Los dos faders de un canal —el de la cabecera de pista y el de la tira del
   mezclador— son el mismo valor en dos sitios. Cada oninput llamaba a
   renderMixer() o renderHeads() enteros, que vacían y reconstruyen todas las
   tiras con sus manejadores de arrastre: miles de nodos por evento de puntero.
   Aquí sólo se mueve el gemelo, que es lo único que puede haber cambiado. */
function sincronizarFader(t) { verFader(t, t.vol); }
/* Enseñar un volumen en los dos faders sin escribirlo: lo que hace la
   automatización sonando. */
function verFader(t, db) {
  const th = t._faderTh, st = t._faderStrip;
  const v = meterNorm(db), tx = (+db || 0).toFixed(1);
  const pon = (e, s2) => { if (e && e.textContent !== s2) e.textContent = s2; };
  if (th && th.el && th.el.isConnected) { rangoVer(th.el, v); pon(th.tx, tx); }
  if (st && st.el && st.el.isConnected) { rangoVer(st.el, v); pon(st.tx, tx + ' dB'); }
  /* La marca de sus VCA va con lo que enseña su fader. */
  t._verDb = +db || 0;
  if (t._vcaMarca) vcaMarca(t);
}
/* Poner un deslizador, y no tocarlo si ya enseña eso —con su paso, que
   redondea—: el seguimiento de la automatización lo llama en cada fotograma. */
function rangoVer(e, v) {
  if (Math.abs(+e.value - v) > (+e.step || 0) * 0.6 + 1e-9) e.value = v;
}
/* ============================================================================
   MAPA DE TEMPO Y COMPASES
   Lineal a trozos en el tiempo-pulso, igual que los marcadores de warp lo son en
   el tiempo-fuente. Cada tramo lleva su segundo de inicio ya acumulado, así que
   pulso→segundo y segundo→pulso son O(log n) y son inversas EXACTAS: eso es lo
   que permite que el planificador siga troceando por segmentos sin que el cabezal
   derive. Con un solo punto la tabla tiene un tramo y todo se comporta igual que
   cuando P.bpm era un escalar.
   ========================================================================== */
let TEMPO_TAB = null;
const tempoFirma = t => t ? t.map(x => x.b + ':' + x.bpm + ':' + (x.curva | 0)).join('|') : '';
function tempoInvalidar() { TEMPO_TAB = null; }
/* Un punto antes del pulso 0 —Live guarda el primero de toda envolvente en el
   −63.072.000, y así llegaba por la importación— no es un tempo de la canción:
   es el que vale AL EMPEZAR. Se queda su valor en el pulso 0 (con la rampa
   cortada ahí si cruza el 0) y se quita. Sin esto `tempoTabla` pone el segundo 0
   en ese punto y el pulso 0 cae a 7786 horas a 135 BPM. Devuelve una lista
   nueva, ordenada; la usan el mapa y `migrarProyecto`. */
function tempoDesdeCero(pts) {
  const t = pts.slice().sort((a, b) => a.b - b.b);
  if (!t.length || t[0].b >= -1e-9) return t;
  let k = 0; while (k + 1 < t.length && t[k + 1].b < -1e-9) k++;
  const a = t[k], z = t[k + 1], rampa = !!(a.curva && z);
  const v = rampa ? a.bpm + (z.bpm - a.bpm) * (0 - a.b) / (z.b - a.b) : a.bpm;
  t.splice(0, k + 1);
  if (!t.length || t[0].b > 1e-9) t.unshift({ b: 0, bpm: +v.toFixed(6), curva: rampa ? 1 : 0 });
  return t;
}
function tempoPuntos() {
  const t = tempoDesdeCero((P.tempo && P.tempo.length) ? P.tempo : [{ b: 0, bpm: P.bpm || 120, curva: 0 }]);
  if (t[0].b > 1e-9) t.unshift({ b: 0, bpm: t[0].bpm, curva: 0 });
  return t;
}
function tempoTabla() {
  const f = tempoFirma(P.tempo);
  if (TEMPO_TAB && TEMPO_TAB._f === f) return TEMPO_TAB;
  const pts = tempoPuntos(), seg = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], z = pts[i + 1];
    const bpm0 = clamp(a.bpm, 5, 999);
    const bpm1 = (a.curva && z) ? clamp(z.bpm, 5, 999) : bpm0;
    let dur = Infinity;
    if (z) {
      const db = z.b - a.b;
      /* Rampa lineal en BPM: el tiempo es la integral de 60/bpm(b)·db, que es
         logarítmica. Con la media aritmética de los dos tempos —el atajo
         evidente— s2b(b2s(b)) deja de devolver b y el cabezal deriva. */
      dur = (bpm0 === bpm1) ? db * 60 / bpm0
        : 60 * db / (bpm1 - bpm0) * Math.log(bpm1 / bpm0);
    }
    seg.push({ b0: a.b, b1: z ? z.b : Infinity, s0: s, s1: z ? s + dur : Infinity, bpm0, bpm1 });
    if (z) s += dur;
  }
  seg._f = f; TEMPO_TAB = seg;
  return seg;
}
/* `tab`, opcional: la tabla con la que calcular, en vez de la viva. La usa el
   MOTOR, que se queda con la tabla con la que se ancló y no con lo que diga
   `P.tempo` ahora mismo — ver `reanclar()`. */
function tempoSegB(b, tab) {
  const g = tab || tempoTabla();
  let lo = 0, hi = g.length - 1;
  while (hi - lo > 0) { const k = (lo + hi + 1) >> 1; if (g[k].b0 <= b) lo = k; else hi = k - 1; }
  return g[lo];
}
function tempoSegS(s, tab) {
  const g = tab || tempoTabla();
  let lo = 0, hi = g.length - 1;
  while (hi - lo > 0) { const k = (lo + hi + 1) >> 1; if (g[k].s0 <= s) lo = k; else hi = k - 1; }
  return g[lo];
}
/* Pulso absoluto → segundo absoluto desde el pulso 0 del proyecto */
function tempoB2S(b, tab) {
  const g = tempoSegB(b, tab), db = b - g.b0;
  if (g.bpm0 === g.bpm1) return g.s0 + db * 60 / g.bpm0;
  const k = (g.bpm1 - g.bpm0) / (g.b1 - g.b0);
  return g.s0 + 60 / k * Math.log((g.bpm0 + k * db) / g.bpm0);
}
function tempoS2B(s, tab) {
  const g = tempoSegS(s, tab), ds = s - g.s0;
  if (g.bpm0 === g.bpm1) return g.b0 + ds * g.bpm0 / 60;
  const k = (g.bpm1 - g.bpm0) / (g.b1 - g.b0);
  return g.b0 + g.bpm0 * (Math.exp(k * ds / 60) - 1) / k;
}
/* Tempo instantáneo: lo que necesitan el delay, los LFOs y la velocidad de warp */
function tempoEn(b) {
  const g = tempoSegB(b);
  if (g.bpm0 === g.bpm1) return g.bpm0;
  return g.bpm0 + (g.bpm1 - g.bpm0) * (b - g.b0) / (g.b1 - g.b0);
}
const tempoVariable = () => (P.tempo || []).length > 1;
/* ---- EL TEMPO DEL LANZADOR, EMPALMADO EN LA TABLA (8-nov-2026) ----
   Lord Labsubs: «Tempo por escena. Es un parámetro por fila del Lanzador que
   el transporte aplica al lanzarla. Si el proyecto tiene cambios de tempo,
   manda el lanzador». El motor no reescribe `P.tempo` para eso: se queda con
   una tabla EMPALMADA —la que traía hasta el punto de lanzamiento y, desde él,
   el tempo de la escena, fijo—, con la misma forma que la de `tempoTabla()`,
   así que `tempoB2S`/`tempoS2B` con `tab` la leen sin enterarse. Antes del
   corte las dos dicen lo mismo, segundo a segundo: cambiarla no mueve el
   cabezal, y si el corte cae más allá de lo planificado no hay nada que
   rehacer. Lo que pone el Lanzador es del motor, como lo que suena: el
   proyecto sólo guarda el tempo de cada escena (ver `Engine.lzTempos`). */
function tempoTablaFija(bpm) { return [{ b0: 0, b1: Infinity, s0: 0, s1: Infinity, bpm0: bpm, bpm1: bpm }]; }
function tempoTramoBpm(g, b) {
  return (g.bpm0 === g.bpm1 || !isFinite(g.b1)) ? g.bpm0 : g.bpm0 + (g.bpm1 - g.bpm0) * (b - g.b0) / (g.b1 - g.b0);
}
function tempoEnTabla(b, tab) { return tempoTramoBpm(tempoSegB(b, tab), b); }
/* La tabla `A` hasta el pulso `u` y la `B` desde él, con los segundos
   seguidos. Un tramo en rampa se corta con el tempo que tiene en el corte:
   la duración sale con la misma cuenta que en `tempoTabla()`. */
function tempoEmpalmar(A, B, u) {
  if (!(u > -Infinity)) return B;
  const out = [];
  const pon = (b0, b1, bpm0, bpm1) => {
    if (!(b1 > b0 + 1e-12)) return;
    const s0 = out.length ? out[out.length - 1].s1 : tempoB2S(b0, A);
    let dur = Infinity;
    if (isFinite(b1)) dur = (bpm0 === bpm1) ? (b1 - b0) * 60 / bpm0 : 60 * (b1 - b0) / (bpm1 - bpm0) * Math.log(bpm1 / bpm0);
    out.push({ b0, b1, s0, s1: s0 + dur, bpm0, bpm1 });
  };
  for (const g of A) {
    if (g.b0 >= u) break;
    const z = Math.min(g.b1, u);
    pon(g.b0, z, g.bpm0, g.bpm0 === g.bpm1 ? g.bpm0 : tempoTramoBpm(g, z));
  }
  const k = Math.max(0, B.indexOf(tempoSegB(u, B)));
  for (let i = k; i < B.length; i++) {
    const g = B[i], a = i === k ? Math.max(u, -1e12) : g.b0;
    pon(a, g.b1, tempoTramoBpm(g, a), g.bpm1);
  }
  return out;
}
/* El tempo que SUENA en un pulso: el de la escena si manda el Lanzador, si
   no el del mapa. Es lo que se enseña y lo que mide lo que va en vivo —el
   campo de tempo, Link, el reloj MIDI, el Push—; un render no lo usa. */
function tempoVigente(b) {
  const o = typeof E !== 'undefined' && E && E.lzTempoVivo ? E.lzTempoVivo() : null;
  return o != null ? o : tempoEn(b);
}
/* ---- LAS RAMPAS ----
   El motor sabía de ellas desde que entró el mapa —un punto con `curva: 1` va
   en línea recta de BPM hasta el siguiente— y ningún control las creaba. La
   rampa es del punto que MANDA en un pulso —el último que hay en él o antes— y
   llega hasta el siguiente, así que el último punto no puede tenerla. */
function tempoQueManda(b) {
  const t = (P.tempo || []).slice().sort((x, y) => x.b - y.b);
  let q = null;
  for (const x of t) if (x.b <= b + 1e-9) q = x;
  return { q, sig: q ? t.find(x => x.b > q.b + 1e-9) || null : null };
}
function tempoRampa(b) {
  const { q, sig } = tempoQueManda(b);
  if (!q || !sig) return false;
  H.push();
  q.curva = q.curva ? 0 : 1;
  /* Como el campo de tempo: reanclar ANTES de que nadie reconstruya la tabla,
     para que el cabezal no salte si suena. */
  E.reanclar();
  syncTop(); renderAll();
  toast(q.curva
    ? T('Rampa de tempo: de ') + (+q.bpm).toFixed(2) + T(' a ') + (+sig.bpm).toFixed(2) + ' BPM ' + T('hasta ') + fmtPos(sig.b)
    : T('Sin rampa: el tempo cambia de golpe en ') + fmtPos(sig.b));
  return true;
}
/* El elemento de menú, para el menú Tiempo —en el cabezal— y para el botón
   derecho de la regla —donde se pulsa—. Dice lo que va a hacer. */
function tempoMenuRampa(b) {
  const { q, sig } = tempoQueManda(b);
  return [q && q.curva ? 'Quitar la rampa de tempo' : 'Rampa de tempo hasta el siguiente punto',
    q && sig ? () => tempoRampa(b) : null];
}
/* Compás vigente en un pulso, y numeración de compases con métrica variable */
function sigEn(b) {
  const cs = P.compases;
  if (!cs || !cs.length) return { n: P.sigN || 4, d: P.sigD || 4, b: 0 };
  let r = cs[0];
  for (let i = 0; i < cs.length && cs[i].b <= b + 1e-9; i++) r = cs[i];
  return r;
}
function barraEn(b) {
  const cs = (P.compases && P.compases.length) ? P.compases : [{ b: 0, n: P.sigN || 4, d: P.sigD || 4 }];
  let bar = 0, prev = cs[0];
  for (let i = 1; i < cs.length && cs[i].b <= b + 1e-9; i++) {
    bar += Math.round((cs[i].b - prev.b) / prev.n); prev = cs[i];
  }
  const off = b - prev.b;
  return { bar: bar + Math.floor(off / prev.n), pulso: off % prev.n, n: prev.n, d: prev.d, b0: prev.b };
}

/* Contador de voces vivas. La clave de una voz era altura+instante, así que dos
   notas iguales en el mismo instante colisionaban y dejaban la primera colgada
   hasta pulsar Parar. Un sufijo de serie las separa. */
let NVOZ = 0;
function snapToKey(midi, scaleName, tonicPc) {
  const sc = SCALES[scaleName] || SCALES['Cromática'];
  const rel = ((midi - tonicPc) % 12 + 12) % 12;
  const oct = Math.floor((midi - tonicPc) / 12);
  let best = sc[0], d = 99;
  sc.forEach(x => { const dd = Math.abs(x - rel); if (dd < d) { d = dd; best = x; } });
  return tonicPc + oct * 12 + best;
}

})(); // ── fin de los nombres propios
