/* ========================== DRUMXCHANGER ==========================
   (Se llamó DrumXchanger hasta el 16-oct-2026: la clave sigue siendo `drumx`,
   el banner, éste, y los identificadores, dx*.)
   El octavo GENERADOR, pedido por Lord Labsubs el 15-oct-2026: «un
   dispositivo similar al Drum Replacer», con pads como los de Drammar donde
   dejar las muestras. Va en la pista de audio de una batería, encuentra sus
   golpes y los vuelve a tocar —en su sitio y con su fuerza— con las muestras
   de sus pads.

   EN VIVO (18-oct-2026). Hasta ese día la salida era un clip MIDI y un
   Drammar en otra pista (REEMPLAZAR). Lord Labsubs: «lo que me gustaría
   realmente es que, una vez hemos aplicado separar y asignado cada sonido a
   cada pad, cuando reproduzco el proyecto ya suenen los sonidos tal cual y si
   reemplazo alguno de los sonidos por otra muestra, que ya se oiga con el
   nuevo sonido». Se le propusieron dos caminos —enlazar el Drammar de la otra
   pista o que suene el propio DrumValuta— y eligió el segundo «aunque conlleve
   riesgos». Ahora DrumValuta SUENA: lleva dentro un Drammar (el mismo motor,
   `INSTS.drammar.build`, así que capas, velocidad y exportación son las de
   siempre) y el motor, al planificar cada tramo, le pide que toque los golpes
   de los clips de su pista que caen en él (`segmento`, ver EL MOTOR, abajo).
   Cambiar una muestra se oye en el golpe siguiente. El original pasa por
   delante y Original lo calla DENTRO del dispositivo, sin tocar el clip.
   Pasar a un clip MIDI sigue estando (PASAR A MIDI) y, como sonarían los dos,
   deja DrumValuta en APAGADO.

   LOS PADS, desde el mismo día. «Ya que el sistema de separación solo detecta
   4 sonidos, no tiene mucho sentido que aparezcan 8 pads.» Ahora el pad ES lo
   que escucha: en BATERÍA, cinco —BOMBO, CAJA, CHARLES, PLATOS y TOMS—, que
   escuchan las partes de DrumSep; en UN TAMBOR, uno, que escucha la mezcla
   (una pista de un solo micro, que no hace falta separar). El charles y los
   platos salen de la misma parte de DrumSep, la de los platos, repartidos por
   su CAÍDA (lo pidió él: «me gusta que distingas entre charles y platos»): un
   golpe que cae 18 dB antes de `cp` milisegundos es del charles; uno que dura
   más, de los platos. No es perfecto —un charles abierto largo cae en
   PLATOS—, y por eso el corte es un mando.

   LO QUE SE GUARDA. Las partes de DrumSep pesan cuatro veces el clip y siguen
   viviendo sólo en memoria; lo que se guarda en el proyecto (`gol`, oculto,
   fuera de los presets) son los CANDIDATOS de cada parte de cada clip
   analizado —dónde, en pulsos del contenido; su cuadro, para la Separación; su
   pico y, en los platos, su caída—, antes del Umbral, la Separación, la
   Dinámica y la Cuantización. Así, al volver a abrir, suena sin separar otra
   vez, y esos mandos siguen funcionando; los dos filtros, no: cambiarlos
   pide las partes, y sin ellas se usa lo último que se analizó. Cada entrada
   va por la FIRMA DEL CONTENIDO del clip (`dxFirmaC`), que no mira dónde está
   ni cuánto dura: las copias de un loop por el arreglo suenan todas con una
   sola pasada.

   LA FUENTE es la de Ripper y AutoMid (`ripFuente`) y se lee igual
   (`ripRender`, el render crudo del contenido, sin la cadena).

   LOS GOLPES (`dxCandidatos`, `dxElegir`). Sobre la señal a mono, filtrada
   con los dos filtros del panel en ida y vuelta —cuarto orden y fase cero: un
   filtro con fase movería los golpes—, el pico de cada cuadro de 32 muestras
   y, encima, su máximo en los últimos 12 ms (`env`). Un golpe es un salto: el
   máximo de ahora el doble (6 dB) que el de los 12 ms anteriores. Su pico es
   lo más alto de los 20 ms siguientes —o hasta el salto siguiente—, y pasa el
   umbral si llega a `u<i>` dB del pico del golpe más fuerte; de dos más
   juntos que la Separación se queda el más fuerte. El instante es la primera
   muestra que pasa del 10 % de ese pico —o del 150 % de lo que sonaba antes—,
   releído en la onda sin filtrar si hay un filtro puesto.

   LA FUERZA sale de la amplitud del pico contra la del más fuerte, r: un pad
   de Drammar con su Sensibilidad a 1 suena a 0,15 + 0,85·v/127 de su nivel,
   así que v = 127·(r − 0,15)/0,85 —con la Dinámica, r elevado a su fracción—.
   =================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dxTodos, dxMuestras, dxLeer, dxGolpes, dxAlDia, dxAnDe, dxNotasAn, dxLlenarPads, dxConstruir, dxPonerMuestra, dxPonerEnPad, dxDelOriginal, dxSonido, dxSonar, dxCapa, dxSegmentos, dxPreguntarSeparar, dxSeparar, dxMigrar, dxReemplazar, dxPanelPads, dxPanelPad, dxVisor, dxDibujar, dxPanelSalida, dxPanelDestino, dxNotasGuia, dxParams });
Object.defineProperties(globalThis, { DX_TAMBOR: { get: () => DX_TAMBOR, enumerable: true, configurable: true }, DX_FUENTE: { get: () => DX_FUENTE, enumerable: true, configurable: true }, DX_PARTES: { get: () => DX_PARTES, enumerable: true, configurable: true }, DX_GOLPE_MAX: { get: () => DX_GOLPE_MAX, enumerable: true, configurable: true }, DX: { get: () => DX, enumerable: true, configurable: true }, dxModo: { get: () => dxModo, enumerable: true, configurable: true }, dxPadsModo: { get: () => dxPadsModo, enumerable: true, configurable: true }, dxSel: { get: () => dxSel, enumerable: true, configurable: true }, dxMx: { get: () => dxMx, enumerable: true, configurable: true }, dxFuente: { get: () => dxFuente, enumerable: true, configurable: true }, dxP: { get: () => dxP, enumerable: true, configurable: true }, dxPropia: { get: () => dxPropia, enumerable: true, configurable: true }, dxBasesModo: { get: () => dxBasesModo, enumerable: true, configurable: true }, DX_ATK: { get: () => DX_ATK, enumerable: true, configurable: true } });
const DX_N = 6;                                          // pads: los cinco de BATERÍA y el de UN TAMBOR
const DX_TAMBOR = 6;                                     // el pad de UN TAMBOR
const DX_NOTAS = [36, 38, 42, 49, 45, 36];               // de fábrica, por pad
/* Lo que escucha cada pad (por índice, desde 1) y de qué parte sale. */
const DX_FUENTE = [null, 'kick', 'snare', 'charles', 'platos', 'toms', 'mezcla'];
const DX_NOMBRE = [null, 'BOMBO', 'CAJA', 'CHARLES', 'PLATOS', 'TOMS', 'TAMBOR'];
const DX_BASE = { kick: 'kick', snare: 'snare', charles: 'cymbals', platos: 'cymbals', cymbals: 'cymbals', toms: 'toms', mezcla: 'mezcla' };
const DX_PARTES = ['kick', 'snare', 'cymbals', 'toms'];  // las de DrumSep, en el orden de BATERIAS
const DX_H = 32;                                         // muestras por cuadro de la envolvente
const DX_VENT = 0.012;                                   // s: el tramo del máximo y el salto
const DX_SUBIDA = 2;                                     // ×2 = 6 dB: lo que tiene que saltar un golpe
const DX_PICO = 0.02;                                    // s: dónde se busca el pico detrás del salto
const DX_SUELO = 1e-4;                                   // −80 dB del más fuerte: lo que no cuenta como «antes»
const DX_MIN_REL = 0.001;                                // −60 dB: por debajo, ningún Umbral lo deja pasar
const DX_CAIDA_DB = 18;                                  // dB que cae un golpe de los platos para medirle la caída
const DX_HP_OFF = 21, DX_LP_OFF = 19000;                 // Hz: los filtros apagados
const DX_LARGO = 0.25;                                   // pulsos de cada nota
const DX_GOLPE_MAX = 2;                                  // s: lo más largo de «Del original»
const DX = { cache: new Map(), res: new Map(), est: new Map(), sel: new Map(), enMarcha: false, kit: null, separa: null, cancelar: new Set() };
const DX_SEG_S = { wasm: 20, webgpu: 5, nativo: 5 };     // s por segmento de DrumSep, medido en un M4

const dxModo = dev => Math.round(+dev.params.modo || 0) === 1 ? 1 : 0;
/* Los pads del modo: los cinco de BATERÍA o el de UN TAMBOR. */
const dxPadsModo = dev => dxModo(dev) === 1 ? [DX_TAMBOR] : [1, 2, 3, 4, 5];
const dxSel = dev => { const l = dxPadsModo(dev), i = Math.round(DX.sel.get(dev.id) || 0); return l.includes(i) ? i : l[0]; };
const dxMx = dev => (dev.params.mx && typeof dev.params.mx === 'object') ? dev.params.mx : (dev.params.mx = {});
const dxNota = (dev, i) => clamp(Math.round(+dev.params['n' + i] || DX_NOTAS[i - 1]), 35, 81);
const dxActivo = (dev, i) => dxPadsModo(dev).includes(i) && Math.round(+dev.params['a' + i] || 0) >= 1;
const dxFuente = (dev, i) => DX_FUENTE[i];
const dxEsParte = q => !!q && q !== 'mezcla';
const dxNomParte = q => DX_NOMBRE[DX_FUENTE.indexOf(q)] || '';
/* Lo que manda en la detección de un pad: sus dos mandos y los de todos. */
const dxP = (dev, i) => ({ hp: dev.params.hp, lp: dev.params.lp, din: dev.params.din, cp: dev.params.cp, umb: dev.params['u' + i], sep: dev.params['s' + i] });
const dxPropia = (dev, i) => { const m = dxMx(dev)[i]; return m && m.src && m.src.k === 'buf' ? m : null; };
/* Los pads que suenan, una vez cada nota: dos con la misma nota no pueden
   sonar distintos en el Drammar, y se queda el primero. */
function dxPads(dev) {
  const pads = [], rep = [], vistas = new Map();
  dxPadsModo(dev).forEach(i => {
    if (!dxActivo(dev, i)) return;
    const n = dxNota(dev, i);
    if (vistas.has(n)) { rep.push([vistas.get(n), i]); return; }
    vistas.set(n, i); pads.push({ i, n });
  });
  return { pads, rep };
}
/* Lo que se enseña en un pad: el nombre de su muestra, o el del kit. */
const dxNomPad = (dev, i) => { const m = dxPropia(dev, i); return m ? (BUFNAMES.get(m.src.id) || m.nom || 'muestra') : T(drNombreGM(dxNota(dev, i))); };
/* Cada DrumValuta del proyecto, con su cadena, como `vampTodos`. */
function dxTodos() {
  const r = [];
  const ver = t => devsDe(t, 'audio').forEach(d => { if (d.type === 'drumx') r.push({ d, t }); });
  ((typeof P !== 'undefined' && P && P.tracks) || []).forEach(ver);
  ((typeof P !== 'undefined' && P && P.returns) || []).forEach(ver);
  if (typeof P !== 'undefined' && P) ver(P.master);
  return r;
}
/* Los audios de sus pads, capas incluidas: cuentan como del proyecto. */
function dxMuestras(d) {
  const ids = [], mx = d && d.params && d.params.mx;
  if (mx && typeof mx === 'object') Object.keys(mx).forEach(i => {
    const m = mx[i]; if (!m) return;
    if (m.src && m.src.k === 'buf' && m.src.id) ids.push(m.src.id);
    (m.capas || []).forEach(l => { const s = l && l.src; if (s && s.k === 'buf' && s.id) ids.push(s.id); });
  });
  return ids;
}
const dxBuscar = id => { const x = dxTodos().find(o => o.d.id === id); return x ? x.d : null; };

/* ---- leer el clip ---- */
function dxFirma(f) {
  return JSON.stringify([Object.assign({}, f.c, { mute: false }), f.slot != null, P.tempo, P.groove, P.compases]);
}
/* LA FIRMA DEL CONTENIDO: lo que decide dónde caen los golpes en el contenido
   del clip, y nada más. No lleva ni dónde está, ni cuánto dura, ni su bucle,
   ni sus fundidos, ni su ganancia: dos copias del mismo loop por el arreglo
   tienen la misma, y las dos suenan con una sola pasada. Un clip con flux
   lleva su contenido en pulsos, así que el tempo del proyecto no lo mueve;
   uno sin flux lleva segundos, y entonces sí cuenta el tempo —y, con un mapa
   de tempo, dónde empieza—. */
function dxFirmaC(c, t, slot) {
  const o = { b: c.bufId, o: +c.offset || 0, w: !!c.warp, tr: +c.transpose || 0, m: c.marks || null };
  if (c.warp) { o.a = c.algo || 'gr'; o.bpm = c.clipBpm || 0; o.wp = c.wp || null; }
  else { o.t = P.tempo; if ((P.tempo || []).length > 1) o.s = slot != null ? 0 : c.start; }
  return JSON.stringify(o);
}
async function dxLeer(dev, f) {
  const firma = dxFirma(f);
  let k = DX.cache.get(dev.id);
  if (k && k.firma === firma) return k.pend ? await k.pend : k;
  k = { firma, pend: null, filt: new Map(), partes: null, mono: {} };
  DX.cache.set(dev.id, k);
  const vale = () => DX.cache.get(dev.id) === k;
  k.pend = (async () => {
    DX.est.set(dev.id, T('Leyendo el clip…'));
    const r = await ripRender(f);
    Object.assign(k, r, { x: amdMono(r.buf), sr: r.buf.sampleRate });
    k.pend = null;
    return k;
  })();
  try { return await k.pend; }
  catch (e) { if (vale()) DX.cache.delete(dev.id); throw e; }
  finally { if (vale()) DX.est.delete(dev.id); }
}
/* Lo leído del clip `f`, si está y es de ese clip. */
function dxListo(dev, f) {
  const k = DX.cache.get(dev.id);
  return f && k && !k.pend && k.x && k.firma === dxFirma(f) ? k : null;
}
/* Un filtro de AutoMid hacia delante y hacia atrás: el doble de pendiente y
   ningún retraso. */
function dxIdaVuelta(x, tipo, f, sr) {
  const y = amdBiquad(x, tipo, f, sr).reverse();
  return amdBiquad(y, tipo, f, sr).reverse();
}
/* La señal de una fuente: la mezcla a mono o, si el clip está separado, la
   parte a mono (el charles y los platos, la de los platos). Sin separar, nada. */
function dxSenal(k, q) {
  const b = DX_BASE[q] || 'mezcla';
  if (b === 'mezcla') return k.x;
  const p = k.partes && k.partes[b]; if (!p) return null;
  const mono = k.mono || (k.mono = {});
  if (!mono[b]) { const [L, R] = p, x = new Float32Array(L.length); for (let i = 0; i < x.length; i++) x[i] = (L[i] + R[i]) / 2; mono[b] = x; }
  return mono[b];
}
/* Los dos filtros como se guardan: redondeados, y 0 el que está apagado. */
const dxFiltros = (hp, lp) => [+hp > DX_HP_OFF ? Math.round(+hp) : 0, +lp < DX_LP_OFF ? Math.round(+lp) : 0];
/* Lo que escucha con los filtros puestos y su envolvente, del caché si no han
   cambiado: arrastrar un mando que no es un filtro no vuelve a filtrar. */
function dxEscucha(k, hp, lp, q) {
  const b = DX_BASE[q] || 'mezcla', x0 = dxSenal(k, b); if (!x0) return null;
  const [fA, fB] = dxFiltros(hp, lp);
  const clave = b + '|' + fA + '|' + fB;
  let e = k.filt.get(clave);
  if (e) return e;
  let y = x0;
  if (fA) y = dxIdaVuelta(y, 'hp', fA, k.sr);
  if (fB) y = dxIdaVuelta(y, 'lp', fB, k.sr);
  const H = DX_H, F = Math.ceil(y.length / H), pk = new Float32Array(F), env = new Float32Array(F);
  let M = 0;
  for (let j = 0; j < F; j++) {
    let m = 0;
    for (let i = j * H, f2 = Math.min(y.length, i + H); i < f2; i++) { const a = y[i] < 0 ? -y[i] : y[i]; if (a > m) m = a; }
    pk[j] = m; if (m > M) M = m;
  }
  const W = Math.max(1, Math.round(DX_VENT * k.sr / H));
  for (let j = 0; j < F; j++) { let m = 0; for (let q2 = Math.max(0, j - W + 1); q2 <= j; q2++) if (pk[q2] > m) m = pk[q2]; env[j] = m; }
  e = { y, x: x0, pk, env, W, M, b, cands: null };
  if (k.filt.size > 15) k.filt.clear();
  k.filt.set(clave, e);
  return e;
}
/* LOS CANDIDATOS de una fuente: todos los saltos, con su pico, su cuadro y
   su principio, antes del Umbral y de la Separación —eso lo pone `dxElegir`,
   que es barato—. En los platos, además, la caída de cada uno (`d`, en ms):
   lo que tarda en bajar DX_CAIDA_DB desde su pico; si llega el golpe
   siguiente antes, se saca de la pendiente que llevaba. */
function dxCandidatos(k, hp, lp, q) {
  const e = dxEscucha(k, hp, lp, q); if (!e) return null;
  if (e.cands) return e.cands;
  const { y, x, pk, env, W, M } = e, sr = k.sr, H = DX_H, F = pk.length;
  const out = { c: [], Ptop: 0, e, F, fps: sr / H };
  e.cands = out;
  if (!(M > 1e-6)) return out;
  const suelo = M * DX_SUELO, P0 = Math.max(1, Math.round(DX_PICO * sr / H));
  const antes = j => Math.max(j >= W ? env[j - W] : 0, suelo);
  /* los saltos: el primer cuadro de cada tramo que sube */
  const js = [];
  let subia = false;
  for (let j = 0; j < F; j++) { const sube = env[j] >= DX_SUBIDA * antes(j); if (sube && !subia) js.push(j); subia = sube; }
  /* el pico de cada uno, hasta el salto siguiente: si no, el primero de dos
     golpes juntos se quedaría con el pico del segundo */
  const cand = js.map((j, q2) => {
    const fin = Math.min(F, j + P0, q2 + 1 < js.length ? js[q2 + 1] : F);
    let Pk = 0, jp = j;
    for (let q3 = j; q3 < fin; q3++) if (pk[q3] > Pk) { Pk = pk[q3]; jp = q3; }
    return { j, jp, P: Pk, base: j >= W ? env[j - W] : 0 };
  });
  if (!cand.length) return out;
  out.Ptop = Math.max(...cand.map(c => c.P));
  const filtrada = y !== x, abs = v => v < 0 ? -v : v, conCaida = e.b === 'cymbals';
  const caidaK = Math.pow(10, -DX_CAIDA_DB / 20), msF = 1000 * H / sr;
  cand.forEach((c, q2) => {
    const thr = Math.max(0.1 * c.P, 1.5 * c.base);
    const i1 = Math.min(y.length, (c.jp + 1) * H);
    let i = Math.max(0, (c.j - 1) * H);
    while (i < i1 && abs(y[i]) < thr) i++;
    /* Con un filtro, el principio se lee en la onda tal como suena: el de
       fase cero adelanta lo que filtra —un paso bajo en 150 Hz, milisegundo
       y medio—. Se busca cerca, de 1 ms antes a 4 ms después, con la misma
       regla; si no aparece, se queda el de la filtrada. */
    if (filtrada) {
      const a0 = Math.max(0, i - Math.round(0.001 * sr)), a1 = Math.min(x.length, i + Math.round(0.004 * sr));
      let px = 0, bx = 0;
      for (let q3 = a0, f2 = Math.min(x.length, i + Math.round(DX_PICO * sr)); q3 < f2; q3++) if (abs(x[q3]) > px) px = abs(x[q3]);
      for (let q3 = Math.max(0, a0 - Math.round(DX_VENT * sr)); q3 < a0; q3++) if (abs(x[q3]) > bx) bx = abs(x[q3]);
      const tx = Math.max(0.1 * px, 1.5 * bx);
      let q3 = a0; while (q3 < a1 && abs(x[q3]) < tx) q3++;
      if (q3 < a1) i = q3;
    }
    c.i = i;
    if (conCaida) {
      /* `env` es el máximo de los últimos W cuadros: cuando baja del umbral,
         la onda bajó W − 1 cuadros antes */
      const lim = c.P * caidaK, fin = q2 + 1 < cand.length ? cand[q2 + 1].j : F;
      let f = c.jp + 1;
      while (f < fin && env[f] >= lim) f++;
      if (f < fin) c.d = Math.max(0, f - W + 1 - c.jp) * msF;
      else {
        const ult = Math.max(c.jp + 1, fin - 1), cayo = 20 * Math.log10(c.P / Math.max(env[ult], 1e-12));
        c.d = Math.min(10000, Math.max(1, ult - W + 1 - c.jp) * msF * DX_CAIDA_DB / Math.max(cayo, 0.5));
      }
    }
  });
  out.c = cand;
  return out;
}
/* EL UMBRAL, LA SEPARACIÓN Y LA FUERZA, sobre una lista de candidatos —los
   de la señal o los guardados—: [{j, P, d?, …}]. `q` dice qué parte: el
   charles y los platos se quedan con los suyos por la caída. `fps` son los
   cuadros por segundo de la envolvente, para la Separación. Devuelve los que
   quedan, en orden, con su `v` y su `r`, y el umbral, en la escala de `P`. */
function dxElegir(lista, p, q, fps) {
  const cp = clamp(+p.cp || 150, 20, 2000);
  const sub = q === 'charles' ? lista.filter(c => c.d != null && c.d < cp) : q === 'platos' ? lista.filter(c => !(c.d != null && c.d < cp)) : lista;
  let top = 0; sub.forEach(c => { if (c.P > top) top = c.P; });
  if (!(top > 0)) return { quedan: [], umbral: 0 };
  const umbral = top * Math.pow(10, clamp(+p.umb, -60, 0) / 20);
  const sep = clamp(+p.sep, 5, 500) / 1000 * fps;
  const din = clamp(+p.din, 0, 100) / 100;
  const quedan = [];
  sub.filter(c => c.P >= umbral).sort((a, b) => b.P - a.P).forEach(c => { if (!quedan.some(o => Math.abs(o.j - c.j) < sep)) quedan.push(c); });
  quedan.sort((a, b) => a.j - b.j);
  return {
    quedan: quedan.map(c => { const r = c.P / top; return { c, r, v: clamp(Math.round(127 * (Math.pow(r, din) - 0.15) / 0.85), 1, 127) }; }),
    umbral
  };
}
/* Los golpes de la fuente `q` —la mezcla si no se dice— con los mandos de
   `p`: [{s (segundos), i (muestra), j, v, r}] y el umbral, en amplitud. Una
   parte sin separar no da ninguno y lo dice (`falta`). */
function dxGolpes(k, p, q) {
  q = q || 'mezcla';
  const cs = dxCandidatos(k, p.hp, p.lp, q);
  if (!cs) return { golpes: [], umbral: 0, e: null, falta: true };
  const r = dxElegir(cs.c, p, q, cs.fps);
  return { golpes: r.quedan.map(g => ({ s: g.c.i / k.sr, i: g.c.i, j: g.c.j, v: g.v, r: g.r })), umbral: r.umbral, e: cs.e };
}

/* ---- LO QUE SE GUARDA: los candidatos de cada clip analizado ----
   `gol` = { firma del contenido → { cont, fps, F, f: { parte → { hp, lp,
   c: [[pulso, cuadro, pico, caída?], …] } } } }. El pulso es del contenido
   del clip, sin Desplazar ni Cuantizar; el pico, contra el más fuerte de su
   parte; la caída, sólo en los platos. */
const dxGol = dev => (dev.params.gol && typeof dev.params.gol === 'object') ? dev.params.gol : {};
/* Los clips de audio de la pista: los del arreglo y los del Lanzador. */
function dxClipsDe(t) {
  const o = [];
  ((t && t.clips) || []).forEach(c => { if (c && c.bufId) o.push({ c, slot: null }); });
  ((t && t.slots) || []).forEach((c, s) => { if (c && c.bufId) o.push({ c, slot: s }); });
  return o;
}
/* Los candidatos de `bases`, leídos de `k`, en la forma en que se guardan. */
function dxAnalisis(k, hp, lp, bases) {
  const s0 = tempoB2S(k.a), [fA, fB] = dxFiltros(hp, lp);
  const an = { cont: k.cont, fps: k.sr / DX_H, F: 0, f: {} };
  bases.forEach(b => {
    const cs = dxCandidatos(k, hp, lp, b); if (!cs) return;
    an.F = cs.F;
    const top = cs.Ptop || 1;
    an.f[b] = { hp: fA, lp: fB, c: cs.c.filter(c => c.P / top >= DX_MIN_REL).map(c => {
      const o = [+Math.max(0, tempoS2B(s0 + c.i / k.sr) - k.a).toFixed(6), c.j, +(c.P / top).toFixed(5)];
      if (c.d != null) o.push(Math.round(c.d));
      return o;
    }) };
  });
  return an;
}
/* Lo que pide el modo: en BATERÍA, las cuatro partes (las que haya); en UN
   TAMBOR, la mezcla. */
const dxBasesModo = dev => dxModo(dev) === 1 ? ['mezcla'] : DX_PARTES.slice();
/* PONER AL DÍA lo guardado del clip fuente con lo que hay en memoria: las
   partes que se acaban de separar, la mezcla recién leída, o unos filtros que
   han cambiado. No apila deshacer: es lo que sale de lo que ya hay, y si un
   deshacer se lo lleva, la siguiente pasada lo vuelve a poner mientras lo
   leído siga en memoria. Las entradas de clips que ya no están en la pista se
   van. Devuelve si ha cambiado algo. */
function dxAlDia(dev) {
  if (!dev) return false;
  const f = ripFuente(dev), k = dxListo(dev, f); if (!k) return false;
  const [fA, fB] = dxFiltros(dev.params.hp, dev.params.lp);
  const bases = dxBasesModo(dev).filter(b => !!dxSenal(k, b));
  if (!bases.length) return false;
  const gol = dxGol(dev), fC = dxFirmaC(f.c, f.t, f.slot), an0 = gol[fC];
  const vale0 = an0 && an0.f && an0.cont >= k.cont - 1e-6;
  const falta = bases.filter(b => !(vale0 && an0.f[b] && an0.f[b].hp === fA && an0.f[b].lp === fB));
  if (!falta.length) return false;
  const an = dxAnalisis(k, dev.params.hp, dev.params.lp, falta);
  const nuevo = { cont: k.cont, fps: an.fps, F: an.F, f: Object.assign({}, vale0 ? an0.f : {}, an.f) };
  const usadas = new Set(dxClipsDe(f.t).map(x => dxFirmaC(x.c, f.t, x.slot)));
  const g2 = {};
  Object.keys(gol).forEach(q => { if (q !== fC && usadas.has(q)) g2[q] = gol[q]; });
  g2[fC] = nuevo;
  dev.params.gol = g2;
  if (typeof marcarModificado === 'function') marcarModificado();
  return true;
}
const dxAlDiaPronto = dev => { if (!dev) return; const id = dev.id; setTimeout(() => { const d = dxBuscar(id); if (d && dxAlDia(d) && typeof renderChain === 'function') renderChain(); }, 0); };
/* Lo guardado para un clip, si cubre su contenido. */
function dxAnDe(dev, t, c, slot) {
  const an = dxGol(dev)[dxFirmaC(c, t, slot)];
  return an && an.f && an.cont >= bucCont(c) - 1e-6 ? an : null;
}
/* Si ese clip suena con los pads del modo: lo guardado tiene alguna de las
   partes que escuchan. */
function dxSuena(dev, an) {
  if (!an) return false;
  return dxPads(dev).pads.some(x => !!an.f[DX_BASE[dxFuente(dev, x.i)]]);
}
/* Los candidatos guardados, como objetos (una vez por entrada). */
const DX_OBJ = new WeakMap();
function dxObjs(an, b) {
  let m = DX_OBJ.get(an); if (!m) DX_OBJ.set(an, m = {});
  if (!m[b]) m[b] = ((an.f[b] && an.f[b].c) || []).map(o => ({ b: o[0], j: o[1], P: o[2], d: o.length > 3 ? o[3] : null }));
  return m[b];
}
/* Lo que manda en las notas, en una cadena: si no cambia, no se rehacen. */
function dxClaveNotas(dev) {
  const p = dev.params, o = [dxModo(dev), p.cp, p.din, p.q];
  for (let i = 1; i <= DX_N; i++) o.push(p['a' + i], p['n' + i], p['u' + i], p['s' + i]);
  return JSON.stringify(o);
}
/* LAS NOTAS de un clip analizado: cada pad que suena, en cada golpe de lo que
   escucha, con su Umbral y su Separación, la Dinámica y la rejilla; en pulsos
   del contenido. Dos en el mismo sitio y la misma nota, la más fuerte. */
function dxNotasAn(dev, an) {
  const qq = AMD_Q[clamp(Math.round(+dev.params.q || 0), 0, 3)];
  const notas = [];
  dxPads(dev).pads.forEach(x => {
    const q = dxFuente(dev, x.i), b = DX_BASE[q]; if (!an.f[b]) return;
    dxElegir(dxObjs(an, b), dxP(dev, x.i), q, an.fps).quedan.forEach(g => {
      let s = g.c.b; if (qq) s = Math.round(s / qq) * qq;
      if (s >= an.cont - 1e-9) return;
      notas.push({ p: x.n, s, v: g.v });
    });
  });
  notas.sort((a, b) => a.p - b.p || a.s - b.s || b.v - a.v);
  const o = [];
  notas.forEach(n => { const u = o[o.length - 1]; if (u && u.p === n.p && Math.abs(u.s - n.s) < 1e-6) return; o.push(n); });
  return o.sort((a, b) => a.s - b.s || a.p - b.p);
}
const DX_NOTAS_MEMO = new WeakMap();
function dxNotasMemo(dev, an, clave) {
  const m = DX_NOTAS_MEMO.get(an);
  if (m && m.clave === clave) return m.notas;
  const notas = dxNotasAn(dev, an);
  DX_NOTAS_MEMO.set(an, { clave, notas });
  return notas;
}
/* La primera nota en o después de `s` (búsqueda binaria). */
function dxBusca(notas, s) {
  let a = 0, b = notas.length;
  while (a < b) { const m = (a + b) >> 1; if (notas[m].s < s) a = m + 1; else b = m; }
  return a;
}

/* ---- EL MOTOR ----
   DrumValuta lleva dentro un Drammar con un pad por cada pad que suena —la
   muestra o la del kit, sus capas, su nivel y su tono—, y el motor, al
   planificar cada tramo, le pasa sus clips (`segmento`, que declara el asa:
   ver `scheduleSegment`). Los golpes se piden tramo a tramo, como las notas
   de una pista MIDI, y no el clip entero de golpe como el audio: así una
   muestra nueva suena en el golpe siguiente. Lo que se recorre es lo mismo
   que lee el audio —`lzAudioLista`, con el bucle del arreglo y las vueltas del
   Lanzador— y los pases de cada clip, con `bucPases`. */
/* Los pads del Drammar de dentro, sacados de los del dispositivo. Un pad que
   nace aquí lleva el ataque más corto de Drammar (0,5 ms): el de fábrica, 1 ms
   de rampa exponencial desde −80 dB, se come el primer milisegundo de un golpe
   —medido el 18-oct-2026: el ataque de la muestra llegaba 0,84 ms tarde—, y lo
   que se cambia aquí es un golpe por otro, con su transitorio. Uno que ya
   estaba en un Drammar de destino conserva el suyo. */
const DX_ATK = 0.0005;
function dxLlenarPads(dev, pads) {
  dxPads(dev).pads.forEach(({ i, n }) => {
    if (!pads[n]) { pads[n] = drammarPad(n); pads[n].atk = DX_ATK; }
    const pd = pads[n], d0 = drammarPad(n), m = dxPropia(dev, i);
    const tono = clamp(Math.round(+dev.params['t' + i] || 0), -24, 24);
    if (m) {
      pd.src = JSON.parse(JSON.stringify(m.src)); pd.nom = m.nom || BUFNAMES.get(m.src.id) || pd.nom;
      pd.capas = m.capas && m.capas.length > 1 ? JSON.parse(JSON.stringify(m.capas)) : null;
      pd.rr = Math.round(+m.rr || 0); pd.pitch = tono;
    } else { pd.src = d0.src; pd.nom = d0.nom; pd.capas = null; pd.rr = 0; pd.pitch = clamp(d0.pitch + tono, -24, 24); }
    pd.lvl = clamp(+dev.params['l' + i] || 0, -30, 12);
  });
  return pads;
}
/* Si lo de los pads ha cambiado desde el último tramo, el Drammar de dentro
   recibe los nuevos: una muestra cambiada suena en el golpe siguiente. */
function dxPadsVivos(b, dev) {
  const p = dev.params, o = [dxModo(dev), p.mx];
  for (let i = 1; i <= DX_N; i++) o.push(p['a' + i], p['n' + i], p['l' + i], p['t' + i]);
  const s = JSON.stringify(o);
  if (s === b._firmaPads) return;
  b._firmaPads = s;
  b.dr.set('pads', dxLlenarPads(dev, {}));
}
function dxPlanificar(b, x) {
  const dev = b._dev;
  if (!dev || dev.on === false || Math.round(+dev.params.vivo) === 0) return;
  const gol = dxGol(dev); if (!Object.keys(gol).length) return;
  const E2 = x.E, t = x.t, L = E2.P.loop;
  if (!clipsDeAudio(t)) return;
  dxPadsVivos(b, dev);
  const clave = dxClaveNotas(dev), desp = clamp(+dev.params.desp || 0, -20, 20) / 1000 + (b._pdcOff || 0);
  const largo = E2.b2s(DX_LARGO);
  E2.lzAudioLista(t, x.st, x.pbA, x.pbB, x.uA, x.D, x.o).forEach(it => {
    const cl = it.cl;
    if (!cl || cl.mute || !cl.bufId) return;
    const cA = cl.start, cB = cl.start + cl.len;
    if (cB <= x.pbA || cA >= x.pbB) return;
    let beg = Math.max(cA, x.pbA);
    let stopBeat = it.lz ? cB : (L.on && L.b > L.a) ? Math.min(cB, L.b) : cB;
    if (it.lo != null) { beg = Math.max(beg, it.lo); stopBeat = Math.min(stopBeat, it.hi); }
    const wB = Math.min(stopBeat, x.pbB);
    if (wB <= beg) return;
    const an = dxAnDe(dev, t, cl, it.lz ? 0 : null); if (!an) return;
    const notas = dxNotasMemo(dev, an, clave); if (!notas.length) return;
    bucPases(cl, stopBeat - cA).forEach(pz => {
      const rs = cA + pz.b0, re = Math.min(cA + pz.b1, stopBeat);
      const A = Math.max(rs, beg), B = Math.min(re, wB);
      if (B <= A) return;
      const c0 = A - rs + pz.c0, c1 = B - rs + pz.c0;
      for (let q = dxBusca(notas, c0 - 1e-9); q < notas.length && notas[q].s < c1 - 1e-9; q++) {
        const n = notas[q], bb = rs + (n.s - pz.c0);
        const on = E2.ctxTimeOf(x.lbA + (bb - x.pbA)) + desp;
        const key = b.dr.noteOn(on, n.p, n.v);
        if (key != null) b.dr.noteOff(on + largo, key);
      }
    });
  });
}
/* El asa: el original pasa por `seco` —Original lo calla aquí dentro, sin
   tocar el clip— y lo de los pads sale del Drammar por `mu` (Muestras). */
function dxConstruir(ctx, host, dev) {
  const inp = ctx.createGain(), out = ctx.createGain(), seco = ctx.createGain(), mu = ctx.createGain();
  inp.connect(seco); seco.connect(out);
  const dr = INSTS.drammar.build(ctx);
  dr.set('vol', 0);
  if (dr.setBuffers) dr.setBuffers((host && host.bufs) || BUFFERS);
  dr.out.connect(mu); mu.connect(out);
  const pS = dev && dev.params || {};
  seco.gain.value = Math.round(+pS.orig || 0) === 1 ? 0 : 1;
  mu.gain.value = dbToGain(clamp(+(pS.vol != null ? pS.vol : 0), -36, 6));
  /* Al construir ya están puestos; después se deslizan 5 ms, como una
     Salida (`nodoSalida`). */
  const rampa = (g, v) => { if (Math.abs(g.value - v) < 1e-9) return; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(v, ctx.currentTime, 0.005); };
  const b = {
    in: inp, out, dr, _dev: dev,
    set(k, v) {
      if (k === 'orig') rampa(seco.gain, Math.round(+v || 0) === 1 ? 0 : 1);
      else if (k === 'vol') rampa(mu.gain, dbToGain(clamp(+v, -36, 6)));
      else if (k === 'vivo' && !Math.round(+v)) { if (dr.cortarDesde) dr.cortarDesde(ctx.currentTime); }
    },
    segmento(x2) { dxPlanificar(b, x2); },
    transporte(a) { if (a && a.on === false) dr.panic(); },
    /* Lo planificado que aún no ha empezado, fuera: el motor va a volver a
       planificar desde aquí (reanclar, clips tocados sonando). Lo que ya
       suena sigue. */
    soltarFuturo(t) { if (dr.cortarDesde) dr.cortarDesde(t); },
    pararVivo() { dr.panic(); }
  };
  return b;
}

/* ---- las muestras de los pads ---- */
/* Una muestra propia al pad `i`, por la puerta de Drammar (con capas, a la
   última), y el pad, encendido. Sin paso de deshacer: lo pone quien llama. */
function dxPonerMuestra(dev, i, id, nom) {
  if (!BUFFERS.has(id) || !(i >= 1 && i <= DX_N)) return false;
  const mx = dxMx(dev), m = mx[i] || (mx[i] = { src: null, nom: '', capas: null, rr: 0 });
  drPonerMuestra(m, id, nom || BUFNAMES.get(id) || 'muestra');
  delete m.pitch;            // en Drammar vuelve a 0 la afinación del kit; aquí el tono es el mando
  dev.params['a' + i] = 1;
  return true;
}
/* La misma, con su paso de deshacer y el panel repintado. Se busca el
   dispositivo por id: entre soltar y tener la muestra hay una espera, y un
   deshacer en medio cambia el proyecto entero. */
function dxPonerEnPad(devId, i, id, nom) {
  const dev = dxBuscar(devId);
  if (!dev || !BUFFERS.has(id)) return false;
  nom = nom || BUFNAMES.get(id) || 'muestra';
  H.push();
  dxPonerMuestra(dev, i, id, nom);
  DX.sel.set(dev.id, i);
  renderChain();
  toast(nom + ' → ' + T(DX_NOMBRE[i]));
  return true;
}
/* Lo que se suelta en un pad: un audio del escritorio, uno del navegador o un
   clip del Lanzador, como en Drammar. */
async function dxSoltar(devId, i, e) {
  const fich = e.dataTransfer && e.dataTransfer.files;
  if (fich && fich.length) { const r = await importarArchivo(fich[0], true); if (r) dxPonerEnPad(devId, i, r.id, r.nombre); return; }
  const raw = e.dataTransfer && e.dataTransfer.getData('text/plain');
  if (!raw) return;
  let d2 = null; try { d2 = JSON.parse(raw); } catch (err) { return; }
  if (d2.k === 'buf') dxPonerEnPad(devId, i, d2.id, BUFNAMES.get(d2.id));
  else if (d2.k === 'file') { const r = await bufDeArchivo(d2.n, true); if (r) dxPonerEnPad(devId, i, r.id, d2.n.split('/').pop()); }
  else if (d2.k === 'lzclip' && LZ_ARRASTRE) {
    const o = LZ_ARRASTRE; LZ_ARRASTRE = null;
    const t = P.tracks[o.ti], c = t && t.slots && t.slots[o.s];
    if (!c || !clipsDeAudio(t) || !c.bufId) { toast(T('A un pad sólo van clips de audio')); return; }
    let r = null;
    try { r = await drMuestraDeClip(c, t, true); } catch (err) { toast(T('No se pudo preparar el clip: ') + (err && err.message || err), 6000); return; }
    if (r) dxPonerEnPad(devId, i, r.id, r.nom);
  }
}
/* «Del original»: el golpe más fuerte de lo que escucha el pad —la mezcla o
   su parte—, tal cual suena —sin los filtros, que son para escuchar—, desde
   su principio hasta el siguiente golpe o DX_GOLPE_MAX, con 10 ms de fundido
   al final. Empieza en el cruce por cero de antes, si lo hay en el
   milisegundo anterior, para no chasquear. */
async function dxDelOriginal(devId, i) {
  let dev = dxBuscar(devId); if (!dev) return false;
  const f = ripFuente(dev);
  if (!ripPista(dev) || !f) { toast(T('No hay ningún clip de audio en esta pista')); return false; }
  let k;
  try { k = await dxLeer(dev, f); } catch (e) { console.error(e); toast(T('No se ha podido leer el clip')); return false; }
  dev = dxBuscar(devId); if (!dev) return false;
  const qF = dxFuente(dev, i), b = DX_BASE[qF], parte = dxEsParte(qF) ? (k.partes && k.partes[b]) : null;
  if (dxEsParte(qF) && !parte) { toast(T('Para escuchar {p}, pulsa antes SEPARAR').replace('{p}', T(dxNomParte(qF)))); return false; }
  const { golpes } = dxGolpes(k, dxP(dev, i), qF);
  if (!golpes.length) { toast(T('No ha salido ningún golpe: baja el Umbral')); return false; }
  let j = 0; golpes.forEach((g, q) => { if (g.r > golpes[j].r) j = q; });
  const sr = k.sr, x = dxSenal(k, qF);
  let i0 = golpes[j].i;
  for (let q = i0, fin = Math.max(1, i0 - Math.round(0.001 * sr)); q > fin; q--) if ((x[q - 1] <= 0) !== (x[q] <= 0)) { i0 = q; break; }
  const i1 = Math.min(k.buf.length, j + 1 < golpes.length ? golpes[j + 1].i : k.buf.length, golpes[j].i + Math.round(DX_GOLPE_MAX * sr));
  const n = i1 - i0;
  if (n < 64) { toast(T('No ha salido ningún golpe: baja el Umbral')); return false; }
  const nc = parte ? 2 : k.buf.numberOfChannels, out = new AudioBuffer({ numberOfChannels: nc, length: n, sampleRate: sr });
  const fo = Math.min(n >> 1, Math.round(0.01 * sr));
  for (let c = 0; c < nc; c++) {
    const d = out.getChannelData(c); d.set((parte ? parte[c] : k.buf.getChannelData(c)).subarray(i0, i1));
    for (let q = 0; q < fo; q++) d[n - 1 - q] *= q / fo;
  }
  const nom = 'DrumValuta · ' + (f.c.name || BUFNAMES.get(f.c.bufId) || f.t.name) + (parte ? ' · ' + T(dxNomParte(qF)) : '') + ' · ' + (j + 1);
  return dxPonerEnPad(devId, i, addBuffer(out, nom), nom);
}
/* La muestra que suena en el pad, para escucharlo: la primera capa o la
   suya, o la del kit con su afinación. */
function dxSonido(dev, i) {
  const m = dxPropia(dev, i), n = dxNota(dev, i), d0 = drammarPad(n);
  const tono = clamp(+dev.params['t' + i] || 0, -24, 24), db = clamp(+dev.params['l' + i] || 0, -30, 12);
  if (m) {
    const src = m.capas && m.capas.length ? m.capas[0].src : m.src;
    const b = src && src.k === 'buf' ? BUFFERS.get(src.id) : null;
    return b && b.getChannelData && !b.disco ? { buf: b, st: tono, db } : null;
  }
  const kit = DX.kit || (DX.kit = drammarKit(ctx));
  return kit[d0.src.id] ? { buf: kit[d0.src.id], st: clamp(d0.pitch + tono, -24, 24), db } : null;
}
/* Escucharlo por la escucha previa, como el navegador: una sola voz. */
function dxSonar(dev, i) {
  const s = dxSonido(dev, i); if (!s) return;
  navParar();
  if (ctx.state === 'suspended') ctx.resume();
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = s.buf; src.playbackRate.value = Math.pow(2, s.st / 12); g.gain.value = dbToGain(s.db);
  src.connect(g); g.connect((E && E.cueActivo && E.cueBus) ? E.cueBus : E.masterIn);
  try { src.start(); } catch (e) { return; }
  NAV.fuente = src; NAV.clave = 'drumx:' + dev.id + ':' + i;
  src.onended = () => { if (NAV.fuente === src) navParar(); try { g.disconnect(); } catch (e) { globalThis.calla?.(e) } };
}
/* Capas: la muestra del pad una vez más, repartidas por velocidad; quitar,
   la última. */
function dxCapa(dev, mas) {
  const i = dxSel(dev), m = dxPropia(dev, i);
  if (!m) { toast(T('Pon antes una muestra en el pad')); return; }
  if (!mas && (!m.capas || m.capas.length < 2)) { toast(T('Este pad tiene una sola muestra')); return; }
  H.push();
  if (mas) {
    if (!m.capas || !m.capas.length) m.capas = [{ src: JSON.parse(JSON.stringify(m.src)), umbral: 0 }];
    m.capas.push({ src: JSON.parse(JSON.stringify(m.src)), umbral: 0 });
  } else { m.capas.pop(); if (m.capas.length < 2) m.capas = null; }
  if (m.capas) m.capas.forEach((c, q) => { c.umbral = Math.round(q * 127 / m.capas.length); });
  renderChain();
}

/* ---- LAS PARTES: el clip separado con DrumSep ----
   La misma tubería que Separar baterías —`dbsSesion`, `dmxSeparar`, el
   remuestreo, el motor que tenga elegido su diálogo— sobre lo que DrumValuta
   escucha, el clip renderizado (`k.buf`), y no sobre el archivo: con su flux,
   su transporte y su ganancia, y del largo exacto de lo que se analiza, así
   que una muestra de una parte cae en la misma muestra que en la mezcla. Las
   cuatro, en estéreo, se quedan en `k` mientras su firma no cambie —en memoria
   y sólo en esta página—; a mono, al pedirlas (`dxSenal`). Lo que se guarda
   en el proyecto son sus candidatos (`dxAlDia`). */
const dxMotorElegido = () => { try { return localStorage.getItem('dawning.bateriasMotor') || 'auto'; } catch (e) { return 'auto'; } };
/* Cuántos segmentos de 40 s le tocan a `seg` segundos: la cuenta de
   `dmxSeparar`, con su guarda y su solape. */
function dxSegmentos(seg) {
  const n = Math.ceil(seg * DMX.SR) + 2 * DMX.GUARDA, N = DBS.N, S = Math.round(N * (1 - DMX.SOLAPE));
  return n <= N ? 1 : Math.ceil((n - N) / S) + 1;
}
/* Lo que tarda un segmento con cada motor: lo medido la última vez en esta
   máquina o, antes de medirlo, lo del M4 (17-oct-2026). */
function dxSegS(motor) {
  try { const v = +localStorage.getItem('dawning.bateriasSeg.' + motor); if (v > 0) return v; } catch (e) { globalThis.calla?.(e) }
  return DX_SEG_S[motor] || DX_SEG_S.wasm;
}
/* Antes de separar se dice cuánto va a tardar, y que la primera vez se baja
   el modelo: es lo que Lord Labsubs pide de cualquier cálculo largo. */
async function dxPreguntarSeparar(k, porReemplazar) {
  let motor = 'wasm';
  try { motor = await dbsMotor(dxMotorElegido()); } catch (e) { globalThis.calla?.(e) }
  const nS = dxSegmentos(k.buf.length / k.sr), s = Math.max(1, Math.round(nS * dxSegS(motor)));
  const q = motor === 'nativo' ? 'cache' : await dbsModeloGuardado();
  const html = '<p>' + T(porReemplazar ? 'Para pasar a MIDI, antes DrumValuta separa el clip con DrumSep, como Separar baterías.'
    : 'DrumValuta separa el clip con DrumSep, como Separar baterías.') + '</p>'
    + '<p>' + T('{n} segmento(s) con {m}: unos {s} s.').replace('{n}', nS).replace('{m}', T(DMX_NOMBRE[motor] || motor)).replace('{s}', s)
    + (motor === 'wasm' ? ' ' + T('La interfaz se queda parada mientras calcula.') : '') + '</p>'
    + (q === 'cache' || q === 'disco' ? '' : '<p>' + T('La primera vez baja el modelo de Hugging Face ({mb} MB); también se puede cargar desde el disco en Separar baterías…').replace('{mb}', DBS.MB) + '</p>')
    + '<p>' + T('Los golpes se guardan con el proyecto; las partes, sólo mientras la página siga abierta.') + '</p>';
  return ripPreguntar(T('Separar la batería'), html, T('Separar'));
}
/* El cálculo. Deja las partes en `k` y devuelve el motor con que salieron. */
async function dxSepararK(devId, k) {
  const sr = k.sr, b = k.buf, n = b.length;
  const L = b.getChannelData(0).slice(), R = (b.numberOfChannels > 1 ? b.getChannelData(1) : b.getChannelData(0)).slice();
  const motor = await dbsMotor(dxMotorElegido());
  const lista = BATERIAS.map(x => x.k);
  const op = { motor, stems: lista, estado: t => DX.est.set(devId, t), barra: () => { }, cancelado: () => DX.cancelar.has(devId) };
  let res, t1;
  if (motor === 'nativo') {
    op.estado(T('Separando con el motor nativo…')); t1 = performance.now();
    res = await window.dawningNativo.separarBaterias({ canales: [L, R], sr, stems: lista, progreso: () => { }, cancelado: op.cancelado });
  } else {
    const ses = await dbsSesion(motor, op);
    op.estado(T('Separando…'));
    const ent = await dmxRemuestrear([L, R], sr, DMX.SR);
    t1 = performance.now();
    const sal = await dmxSeparar(ent[0], ent[1], ses, lista, op, DBS_M);
    res = {};
    for (const q of lista) if (sal[q]) res[q] = await dmxRemuestrear(sal[q], DMX.SR, sr, n);
  }
  if (op.cancelado()) throw new Error(DMX_CANCELADO);
  const partes = {};
  for (const q of lista) {
    const x = res && res[q]; if (!x) continue;
    partes[q] = [0, 1].map(ch => { const y = x[ch] || x[0], o = new Float32Array(n); o.set(y.subarray(0, n)); return o; });
  }
  if (!Object.keys(partes).length) throw new Error(T(DBS_M.err));
  try { localStorage.setItem('dawning.bateriasSeg.' + motor, String(Math.max(0.5, (performance.now() - t1) / 1000 / dxSegmentos(n / sr)))); } catch (e) { globalThis.calla?.(e) }
  k.partes = partes; k.mono = {}; k.motorSep = motor;
  return motor;
}
/* Con sus cerrojos: el de Separar stems y Separar baterías también, que
   comparten ONNX Runtime y la memoria de los modelos. */
async function dxSepararEn(devId, k) {
  DX.separa = devId; DX.cancelar.delete(devId); DMX_EN_MARCHA = true; DMX_CANCELAR = false;
  const t0 = performance.now();
  try {
    const motor = await dxSepararK(devId, k);
    if (DX.cache.get(devId) !== k) { toast(T('El clip ha cambiado mientras se separaba: vuelve a pulsar SEPARAR'), 6000); return null; }
    dxAlDia(dxBuscar(devId));
    toast(T('Batería separada en {s} s · {m}').replace('{s}', ((performance.now() - t0) / 1000).toFixed(1)).replace('{m}', T(DMX_NOMBRE[motor] || motor)), 6000);
    return k;
  } catch (e) {
    if (e && e.message === DMX_CANCELADO) toast(T('Cancelado'));
    else { console.error(e); toast(T('No se pudo separar: ') + ((e && e.message) || e), 7000); }
    return null;
  } finally {
    DX.separa = null; DX.cancelar.delete(devId); DMX_EN_MARCHA = false; DMX_CANCELAR = false; DX.est.delete(devId);
    if (typeof renderChain === 'function') renderChain();
  }
}
/* SEPARAR, el botón en BATERÍA (y la acción `separar` del MCP, con
   `preguntar`: lo que pide un agente se pregunta siempre, como
   separar_baterias). Mientras separa, el mismo botón cancela. El botón
   pregunta antes sólo si hay que bajar el modelo o si va a tardar más de un
   minuto. En UN TAMBOR no hay nada que separar: ANALIZAR lee la mezcla. */
async function dxSeparar(devId, preguntar) {
  if (DX.separa === devId) { DX.cancelar.add(devId); DX.est.set(devId, T('Cancelando…')); return null; }
  const dev = dxBuscar(devId); if (!dev) return null;
  if (dxModo(dev) === 1) return dxAnalizarTambor(devId);
  if (DX.enMarcha || DMX_EN_MARCHA) { toast(T('Hay otra separación en marcha: espera a que acabe')); return null; }
  if (!ripPista(dev)) { toast(T('DrumValuta lee clips de audio: ponlo en una pista de audio')); return null; }
  const f = ripFuente(dev);
  if (!f) { toast(T('No hay ningún clip de audio en esta pista')); return null; }
  DX.enMarcha = true;
  try {
    let k;
    try { k = await dxLeer(dev, f); } catch (e) { console.error(e); toast(T('No se ha podido leer el clip')); return null; }
    if (k.partes) { if (dxAlDia(dxBuscar(devId))) renderChain(); toast(T('El clip ya está separado')); return k; }
    let motor;
    try { motor = await dbsMotor(dxMotorElegido()); } catch (e) { toast(e.message || String(e), 6000); return null; }
    const q = motor === 'nativo' ? 'cache' : await dbsModeloGuardado();
    const largo = dxSegmentos(k.buf.length / k.sr) * dxSegS(motor) > 60;
    if (preguntar || (q !== 'cache' && q !== 'disco') || largo) { if (!(await dxPreguntarSeparar(k, false))) return null; }
    if (DX.cache.get(devId) !== k || !dxBuscar(devId)) return null;
    return await dxSepararEn(devId, k);
  } finally { DX.enMarcha = false; }
}
/* ANALIZAR, en UN TAMBOR: leer la mezcla —un clip de un minuto o menos se lee
   solo al abrir el panel; uno más largo, aquí— y guardar sus golpes. */
async function dxAnalizarTambor(devId) {
  const dev = dxBuscar(devId); if (!dev) return null;
  if (!ripPista(dev)) { toast(T('DrumValuta lee clips de audio: ponlo en una pista de audio')); return null; }
  const f = ripFuente(dev);
  if (!f) { toast(T('No hay ningún clip de audio en esta pista')); return null; }
  let k;
  try { k = await dxLeer(dev, f); } catch (e) { console.error(e); toast(T('No se ha podido leer el clip')); return null; }
  const d = dxBuscar(devId); if (!d) return null;
  dxAlDia(d);
  const an = dxAnDe(d, f.t, f.c, f.slot);
  const n = an ? dxNotasAn(d, an).length : 0;
  toast(T('{n} golpes en «{c}»').replace('{n}', n).replace('{c}', f.c.name || BUFNAMES.get(f.c.bufId) || ''));
  if (typeof renderChain === 'function') renderChain();
  return k;
}
/* LOS PROYECTOS DE ANTES. Hasta el 17-oct-2026 el Umbral y la Separación eran
   de todos los pads (`umb`, `sep`); hasta el 18-oct-2026 había ocho pads, cada
   uno con su Escucha (`e<i>`: APAGADO, TODOS, BOMBO, CAJA, PLATOS, TOMS) y la
   salida era un clip MIDI. Un DrumValuta de antes —sin `modo`— lleva cada pad
   que escuchaba al de su parte: BOMBO al bombo, CAJA a la caja, PLATOS al
   charles si su nota es de charles y a los platos si no, TOMS a los toms y
   TODOS al de UN TAMBOR, con su nota, su nivel, su tono, su Umbral, su
   Separación y su muestra. Si escuchaba alguna parte, queda en BATERÍA; si
   sólo la mezcla, en UN TAMBOR. Si el proyecto tiene un clip que escribió
   REEMPLAZAR, queda APAGADO para no sonar dos veces. Lo de antes que no cabe
   —dos pads en la misma parte— se dice. */
const DX_NOTAS_ANTES = [36, 38, 42, 46, 39, 45, 48, 49];
function dxMigrar(d, proj, avisos) {
  if (!d || d.type !== 'drumx' || !d.params) return;
  const p = d.params;
  if (p.umb !== undefined && p.u1 === undefined) for (let i = 1; i <= 8; i++) p['u' + i] = +p.umb;
  if (p.sep !== undefined && p.s1 === undefined) for (let i = 1; i <= 8; i++) p['s' + i] = +p.sep;
  delete p.umb; delete p.sep;
  if (p.modo !== undefined || p.e1 === undefined) return;
  const nuevo = {}, mx0 = (p.mx && typeof p.mx === 'object') ? p.mx : {};
  let perdidos = 0;
  for (let i = 1; i <= 8; i++) {
    const e = Math.round(+p['e' + i] || 0); if (e < 1) continue;
    const n = p['n' + i] != null ? Math.round(+p['n' + i]) : DX_NOTAS_ANTES[i - 1];
    const a = e === 1 ? DX_TAMBOR : e === 2 ? 1 : e === 3 ? 2 : e === 4 ? ([42, 44, 46].includes(n) ? 3 : 4) : e === 5 ? 5 : 0;
    if (!a || nuevo[a]) { perdidos++; continue; }
    nuevo[a] = { n, l: p['l' + i], t: p['t' + i], u: p['u' + i], s: p['s' + i], m: mx0[i] || null };
  }
  for (let i = 1; i <= 8; i++) ['e', 'n', 'l', 't', 'u', 's', 'a'].forEach(x => { delete p[x + i]; });
  const mx = {};
  Object.keys(nuevo).forEach(a => {
    const x = nuevo[a];
    p['a' + a] = 1; p['n' + a] = x.n;
    if (x.l != null) p['l' + a] = x.l; if (x.t != null) p['t' + a] = x.t;
    if (x.u != null) p['u' + a] = x.u; if (x.s != null) p['s' + a] = x.s;
    if (x.m) mx[a] = x.m;
  });
  for (let i = 1; i <= DX_N; i++) if (!nuevo[i]) p['a' + i] = 0;
  p.mx = mx;
  const partes = [1, 2, 3, 4, 5].some(i => nuevo[i]);
  p.modo = !partes && nuevo[DX_TAMBOR] ? 1 : 0;
  const conMidi = ((proj && proj.tracks) || []).some(t => (t.clips || []).concat(t.slots || []).some(c => c && c.drumx));
  p.vivo = conMidi ? 0 : 1;
  if (avisos) avisos.push('DrumValuta: los pads de antes van a ' + (p.modo ? 'UN TAMBOR' : 'BATERÍA')
    + (perdidos ? ' (' + perdidos + ' no caben: dos pads en la misma parte)' : '')
    + (conMidi ? '; queda APAGADO porque el proyecto ya tiene su clip MIDI' : '; suena en vivo cuando se pulse SEPARAR'));
}

/* ---- PASAR A MIDI ----
   Lo que fue REEMPLAZAR: un clip MIDI con los golpes y un Drammar con las
   muestras de los pads, en otra pista. Como DrumValuta sigue sonando en vivo,
   lo deja en APAGADO en el mismo paso de deshacer: si no, sonarían los dos. */
function dxUltimo(dev) {
  const r = DX.res.get(dev.id); if (!r) return null;
  const t = (P.tracks || []).find(x => x.id === r.tid); if (!t) return null;
  const i = t.clips.findIndex(c => c.id === r.cid);
  if (i >= 0) return { r, t, c: t.clips[i], slot: null };
  const s = (t.slots || []).findIndex(c => c && c.id === r.cid);
  return s >= 0 ? { r, t, c: t.slots[s], slot: s } : null;
}
/* El Drammar de destino: el pad de la nota de cada pad que suena se lleva su
   muestra —o la del kit para esa nota, con la afinación del kit—, sus capas,
   su nivel y su tono. Lo demás, como estaba. */
function dxLlenarDrammar(dev, inst) {
  dxLlenarPads(dev, inst.params.pads || (inst.params.pads = {}));
}
/* Las notas del clip MIDI: las de lo guardado, con Desplazar —en segundos,
   donde empieza el clip de origen— y cada una hasta la siguiente de su misma
   nota, como mucho DX_LARGO. */
function dxNotasMidi(dev, an, f) {
  const a = f.slot != null ? 0 : f.c.start, desp = clamp(+dev.params.desp || 0, -20, 20) / 1000;
  const o = dxNotasAn(dev, an).map(n => ({ p: n.p, s: desp ? Math.max(0, tempoS2B(tempoB2S(a + n.s) + desp) - a) : n.s, v: n.v }))
    .filter(n => n.s < an.cont - 1e-9).sort((x, y) => x.p - y.p || x.s - y.s);
  return o.map((n, j) => {
    const sig = o[j + 1] && o[j + 1].p === n.p ? o[j + 1].s : Infinity;
    return { p: n.p, s: +n.s.toFixed(6), l: +Math.min(DX_LARGO, sig - n.s, an.cont - n.s).toFixed(6), v: n.v };
  }).filter(n => n.l > 1e-6).sort((x, y) => x.s - y.s || x.p - y.p);
}
async function dxReemplazar(dev) {
  if (DX.enMarcha) return null;
  if (!ripPista(dev)) { toast(T('DrumValuta lee clips de audio: ponlo en una pista de audio')); return null; }
  const f = ripFuente(dev);
  if (!f) { toast(T('No hay ningún clip de audio en esta pista')); return null; }
  if (!dxPads(dev).pads.length) { toast(T('Ningún pad suena: pon una muestra en alguno')); return null; }
  const dst = String(dev.params.dst || '');
  let tD = dst ? (P.tracks || []).find(x => x.id === dst) : null;
  if (dst && (!tD || tD.type !== 'midi')) { toast(T('La pista de destino ya no está: elige otra')); return null; }
  DX.enMarcha = true;
  try {
    /* Lo guardado del clip, o lo que hay que hacer para tenerlo: en UN TAMBOR,
       leer la mezcla; en BATERÍA, separar si no está separado (pregunta). */
    let an = dxAnDe(dev, f.t, f.c, f.slot);
    if (!dxSuena(dev, an)) {
      let k;
      try { k = await dxLeer(dev, f); }
      catch (e) { console.error(e); toast(T('No se ha podido leer el clip')); return null; }
      if (dxModo(dev) === 0 && !k.partes) {
        if (DMX_EN_MARCHA) { toast(T('Hay otra separación en marcha: espera a que acabe')); return null; }
        if (!(await dxPreguntarSeparar(k, true))) return null;
        if (DX.cache.get(dev.id) !== k || !(await dxSepararEn(dev.id, k))) return null;
      }
      dev = dxBuscar(dev.id); if (!dev) return null;
      dxAlDia(dev);
      an = dxAnDe(dev, f.t, f.c, f.slot);
      tD = dst ? (P.tracks || []).find(x => x.id === dst) : null;
      if (dst && (!tD || tD.type !== 'midi')) { toast(T('La pista de destino ya no está: elige otra')); return null; }
    }
    const notas = an ? dxNotasMidi(dev, an, f) : [];
    if (!notas.length) { toast(T('No ha salido ningún golpe: baja el Umbral')); return null; }
    if (!(P.tracks || []).includes(f.t) || (tD && !(P.tracks || []).includes(tD))) return null;
    if (tD && tD.inst && tD.inst.type !== 'drammar') {
      const nom = (INSTS[tD.inst.type] && INSTS[tD.inst.type].n) || tD.inst.type;
      const ok = await ripPreguntar(T('DrumValuta necesita un Drammar'),
        '<p>' + T('La pista {p} tiene {i}. Para tocar las muestras, DrumValuta pone en su lugar un Drammar.')
          .replace('{p}', '<b translate="no">' + escHtml(tD.name) + '</b>').replace('{i}', '<b translate="no">' + escHtml(nom) + '</b>') + '</p>'
        + '<p>' + T('Se puede deshacer con ⌘Z.') + '</p>', T('Cambiarlo'));
      if (!ok) return null;
      if (!(P.tracks || []).includes(tD) || !(P.tracks || []).includes(f.t)) return null;
    }
    const ult = dxUltimo(dev);
    const mismo = ult && tD && ult.t === tD && ult.r.src === f.c.id ? ult : null;
    H.push();
    const nombre = 'DrumValuta · ' + (f.c.name || BUFNAMES.get(f.c.bufId) || f.t.name);
    if (!tD) {
      const i = P.tracks.indexOf(f.t);
      tD = newTrack('midi', nombre, i + 1);
      tD.sends = (P.returns || []).map(() => 0);
      tD.dest = f.t.dest; tD.out = f.t.out;
      P.tracks.splice(i + 1, 0, tD);
      if (P.lanz) lzAsegurar(tD);
      dev.params.dst = tD.id;
    }
    if (!tD.inst || tD.inst.type !== 'drammar') { tD.inst = newDevice('drammar'); tD.inst.params.vol = 0; autoPodar(tD); }
    dxLlenarDrammar(dev, tD.inst);
    const c = {
      id: uid('c'), name: nombre, start: 0, len: f.c.len,
      loop: !!f.c.loop, loopA: f.c.loop ? (f.c.loopA || 0) : 0, loopLen: f.c.loop ? f.c.loopLen : f.c.len,
      notes: notas, drumx: { src: f.c.id }
    };
    let x;
    if (mismo) x = mhColocar(tD, c, 0, null, mismo);
    else if (f.slot != null && P.lanz) x = mhColocar(tD, c, 0, f.slot, null);
    else {
      const libre = !tD.clips.some(q => q.start < f.c.start + c.len - 1e-6 && q.start + q.len > f.c.start + 1e-6);
      x = mhColocar(tD, c, libre ? f.c.start : laiSitioLibre(tD, f.c.start, c.len), null, null);
    }
    const apagado = Math.round(+dev.params.vivo) !== 0;
    dev.params.vivo = 0;
    const nG = new Set(notas.map(q => q.s)).size;
    DX.res.set(dev.id, { cid: c.id, tid: tD.id, src: f.c.id, stid: f.t.id, n: nG });
    E.rebuild();
    if (x.slot == null) clipsTocados([c.id], [tD]);
    renderAll();
    toast(T('{n} golpes en {p}').replace('{n}', nG).replace('{p}', tD.name) + ' · ' + mhDonde(x)
      + (apagado ? ' · ' + T('DrumValuta queda APAGADO: ahora suena la pista MIDI') : ''), 6000);
    return c;
  } finally {
    DX.enMarcha = false;
  }
}

/* ---- el panel ----
   PADS: el modo y los pads del modo —cinco en BATERÍA, uno en UN TAMBOR—;
   pulsar uno lo elige y lo escucha, y se le suelta una muestra encima. PAD: el
   elegido —si suena, nivel, tono, umbral, separación, nota, muestra y capas;
   en el charles y los platos, el corte de la caída—. DETECCIÓN: los filtros y
   el visor. TOQUE: la fuerza, el desplazamiento y la rejilla. SALIDA: si suena,
   el original, el nivel de las muestras y SEPARAR. A MIDI: el destino y PASAR
   A MIDI. El pad elegido es del panel, no del proyecto (`DX.sel`). */
function dxPanelPads(dev) {
  const caja = el('div', 'dxcaja');
  const modo = dxModo(dev);
  const rej = el('div', 'dxpads' + (modo === 1 ? ' tam' : ''));
  const sel = dxSel(dev), id = dev.id;
  dxPadsModo(dev).forEach(i => {
    const n = dxNota(dev, i), m = dxPropia(dev, i);
    const b = el('button', 'dxpad' + (i === sel ? ' sel' : '') + (dxActivo(dev, i) ? '' : ' apag') + (m ? ' user' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', i === sel ? 'true' : 'false');
    const pl = elx('span', 'pl', dxNomPad(dev, i));
    if (m) pl.setAttribute('translate', 'no');
    b.append(elx('span', 'pn', T(DX_NOMBRE[i]) + ' · ' + n), pl);
    b.title = T(DX_NOMBRE[i]) + ' · ' + T(drNombreGM(n)) + ' · ' + T('nota MIDI') + ' ' + n;
    b.onclick = () => { DX.sel.set(id, i); const d = dxBuscar(id); if (d) dxSonar(d, i); renderChain(); };
    b.ondragover = e => { e.preventDefault(); e.stopPropagation(); b.classList.add('drop'); };
    b.ondragleave = () => b.classList.remove('drop');
    b.ondrop = e => { e.preventDefault(); e.stopPropagation(); b.classList.remove('drop'); dxSoltar(id, i, e); };
    rej.appendChild(b);
  });
  const { pads, rep } = dxPads(dev);
  const lin = el('div', 'riplin');
  lin.textContent = rep.length ? T('{a} y {b} con la misma nota: suena {a}').replace(/\{a\}/g, T(DX_NOMBRE[rep[0][0]])).replace('{b}', T(DX_NOMBRE[rep[0][1]]))
    : !pads.length ? T('Ningún pad suena: pon una muestra en alguno')
      : T('Suenan') + ': ' + pads.map(x => T(DX_NOMBRE[x.i])).join(', ');
  caja.append(rej, lin);
  return caja;
}
function dxPanelPad(dev, apply) {
  const caja = el('div', 'dxed'), i = dxSel(dev), id = dev.id, m = dxPropia(dev, i);
  const d = DEVICES.drumx.p.find(x => x.k === 'n' + i);
  const sel = selParam(d, dev, apply, GM_DRUMS.map(([n, nom]) => [n, n + ' · ' + T(nom)]),
    { estilo: 'width:200px', titulo: T('La nota del pad en el Drammar'), luego: () => renderChain() });
  sel.setAttribute('aria-label', T('Nota') + ' · ' + T(DX_NOMBRE[i]));
  const fs = el('div', 'modrow'); fs.appendChild(sel);
  const mu = el('div', 'riplin');
  if (m) { mu.textContent = BUFNAMES.get(m.src.id) || m.nom || 'muestra'; mu.setAttribute('translate', 'no'); }
  else mu.textContent = T('kit interno') + ' · ' + T(drNombreGM(dxNota(dev, i)));
  const f1 = el('div', 'laifila');
  const car = el('button', 'sw', 'Cargar…'); car.type = 'button';
  car.title = T('Elige la muestra del pad');
  car.onclick = e => menuMuestra(e, bid => { const dv = dxBuscar(id); if (!dv) return; H.push(); dxPonerMuestra(dv, i, bid, BUFNAMES.get(bid)); renderChain(); }, m ? m.src.id : null);
  const del = el('button', 'sw', 'Del original'); del.type = 'button';
  del.title = T('Pone en el pad el golpe más fuerte de lo que escucha');
  del.onclick = () => dxDelOriginal(id, i);
  const qui = el('button', 'sw', 'Quitar'); qui.type = 'button';
  qui.title = T('Vuelve a la muestra del kit');
  qui.disabled = !m;
  qui.onclick = () => { const dv = dxBuscar(id); if (!dv) return; H.push(); delete dxMx(dv)[i]; renderChain(); };
  f1.append(car, del, qui);
  const f2 = el('div', 'laifila');
  const mas = el('button', 'sw mini', '+ Capa'), menos = el('button', 'sw mini', '− Capa');
  mas.type = 'button'; menos.type = 'button';
  mas.title = T('Añade la muestra actual del pad como una capa más'); menos.title = T('Quita la última capa');
  mas.onclick = () => { const dv = dxBuscar(id); if (dv) dxCapa(dv, true); };
  menos.onclick = () => { const dv = dxBuscar(id); if (dv) dxCapa(dv, false); };
  f2.append(mas, menos);
  const capas = m && m.capas && m.capas.length > 1;
  if (capas) {
    const rr = el('button', 'sw mini' + (Math.round(+m.rr || 0) ? ' on' : ''), Math.round(+m.rr || 0) ? 'POR TURNOS' : 'POR VELOCIDAD');
    rr.type = 'button'; rr.title = T('Cómo se elige la capa en cada golpe');
    rr.onclick = () => { const dv = dxBuscar(id), x = dv && dxPropia(dv, i); if (!x) return; H.push(); x.rr = Math.round(+x.rr || 0) ? 0 : 1; renderChain(); };
    f2.appendChild(rr);
  }
  const ct = el('div', 'riplin');
  ct.textContent = capas ? m.capas.length + ' ' + T('capas') + ' · ' + T(Math.round(+m.rr || 0) ? 'por turnos' : 'por velocidad') : T('una sola muestra');
  caja.append(fs, mu, f1, f2, ct);
  /* MUESTRA recibe lo mismo que el pad elegido */
  caja.ondragover = e => { e.preventDefault(); e.stopPropagation(); caja.classList.add('drop'); };
  caja.ondragleave = e => { if (!caja.contains(e.relatedTarget)) caja.classList.remove('drop'); };
  caja.ondrop = e => { e.preventDefault(); e.stopPropagation(); caja.classList.remove('drop'); dxSoltar(id, i, e); };
  return caja;
}
/* EL VISOR: lo que escucha el pad elegido —la mezcla o su parte, con los
   filtros—, el umbral y sus golpes; sin lo leído en memoria (al volver a
   abrir el proyecto), sólo los golpes guardados. De paso pone al día lo
   guardado (`dxAlDia`) cuando hay algo nuevo en memoria. */
function dxVisor(dev) {
  const caja = el('div', 'ripcaja');
  const cv = el('canvas', 'lefovis ripvis');
  cv.width = 480; cv.height = 152;
  const linea = el('div', 'riplin');
  caja.append(cv, linea);
  let ultFirma = '', desde = 0, ultMira = 0, dibujado = '', txtAnt = null, fallo = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    const ahora = performance.now();
    if (ahora - ultMira < 150) return;
    ultMira = ahora;
    const f = ripFuente(dev);
    const fi = f ? dxFirma(f) : '';
    if (fi !== ultFirma) { ultFirma = fi; desde = ahora; fallo = null; }
    const k = DX.cache.get(dev.id), listo = k && !k.pend && k.firma === fi && k.x;
    const corto = f && amdSegundos(f) <= AMD_SOLO_S;
    if (f && corto && !listo && !(k && k.pend && k.firma === fi) && !fallo && ahora - desde > 600 && !RIP.rindiendo && !DX.enMarcha)
      dxLeer(dev, f).catch(() => { fallo = T('No se ha podido leer el clip'); });
    if (listo) dxAlDia(dev);
    /* el visor enseña lo que escucha el pad elegido: la mezcla o su parte */
    const iS = dxSel(dev), qS = dxFuente(dev, iS), bS = DX_BASE[qS];
    const r = listo ? dxGolpes(k, dxP(dev, iS), qS) : null;
    const an = f ? dxAnDe(dev, f.t, f.c, f.slot) : null;
    const rA = (!listo || r.falta) && an && an.f[bS] ? dxElegir(dxObjs(an, bS), dxP(dev, iS), qS, an.fps) : null;
    const est = DX.est.get(dev.id);
    const nomC = '«' + ((f && (f.c.name || BUFNAMES.get(f.c.bufId))) || '') + '» · ';
    const nP = T(dxNomParte(qS));
    const t = !ripPista(dev) ? T('DrumValuta lee clips de audio: ponlo en una pista de audio')
      : !f ? T('No hay ningún clip de audio en esta pista')
        : fallo || est || (rA ? nomC + nP + ' · ' + rA.quedan.length + ' ' + T('golpes') + ' · ' + T('guardados')
          : listo ? (r.falta ? nomC + T('{p}: pulsa SEPARAR').replace('{p}', nP) : nomC + nP + ' · ' + r.golpes.length + ' ' + T('golpes'))
            : corto ? T('Leyendo el clip…') : T(dxModo(dev) === 1 ? 'Más de un minuto: pulsa ANALIZAR para escucharlo' : 'Más de un minuto: pulsa SEPARAR para escucharlo'));
    if (t !== txtAnt) { txtAnt = t; linea.textContent = t; }
    const clave = (rA ? 'g:' + rA.quedan.map(g => g.c.j + '/' + g.v).join(',')
      : listo && !r.falta ? k.firma + ':' + [dev.params.hp, dev.params.lp, iS, dev.params['u' + iS], dev.params.cp, k.partes ? 1 : 0].join(',') + ':' + r.golpes.map(g => g.i + '/' + g.v).join(',') : '-') + (TEMA.n0 || '');
    if (clave !== dibujado) { dibujado = clave; if (rA) dxDibujarAn(cv, an, rA, dev); else dxDibujar(cv, listo && !r.falta ? k : null, r, dev); }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* La onda que escucha —con los filtros—, a la escala de su golpe más fuerte;
   el umbral, en dos rayas; y una raya por golpe, más tenue cuanto más flojo. */
function dxDibujar(cv, k, r, dev) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height, mid = H2 / 2;
  g.clearRect(0, 0, W, H2);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2);
  g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, mid + 0.5); g.lineTo(W, mid + 0.5); g.stroke();
  if (!k || !r || !(r.e && r.e.M > 0)) return;
  const { pk, M } = r.e, por = pk.length / W, alto = mid - 2;
  g.fillStyle = colorFam(dev.type) || TEMA.famGen; g.globalAlpha = 0.75;
  for (let x = 0; x < W; x++) {
    let m = 0;
    for (let j = Math.floor(x * por), fN = Math.min(pk.length, Math.max(Math.floor(x * por) + 1, Math.floor((x + 1) * por))); j < fN; j++) if (pk[j] > m) m = pk[j];
    const h = Math.max(1, m / M * alto);
    g.fillRect(x, mid - h, 1, 2 * h);
  }
  g.globalAlpha = 0.6; g.fillStyle = TEMA.ink || '#EEE';
  const hu = Math.round(r.umbral / M * alto);
  for (let x = 0; x < W; x += 6) { g.fillRect(x, Math.round(mid - hu), 3, 1); g.fillRect(x, Math.round(mid + hu), 3, 1); }
  const N = k.x.length;
  r.golpes.forEach(gp => {
    g.globalAlpha = 0.35 + 0.65 * gp.v / 127;
    g.fillRect(Math.min(W - 2, Math.round(gp.i / N * W)), 0, 2, H2);
  });
  g.globalAlpha = 1;
}
/* Sin la onda: los golpes guardados, a su altura (la fuerza) y en su sitio. */
function dxDibujarAn(cv, an, rA, dev) {
  const g = cv.getContext('2d'), W = cv.width, H2 = cv.height, mid = H2 / 2;
  g.clearRect(0, 0, W, H2);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H2);
  g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, mid + 0.5); g.lineTo(W, mid + 0.5); g.stroke();
  const F = Math.max(1, an.F || 1);
  g.fillStyle = colorFam(dev.type) || TEMA.famGen;
  rA.quedan.forEach(gp => {
    const h = Math.max(2, gp.r * (mid - 2));
    g.globalAlpha = 0.35 + 0.65 * gp.v / 127;
    g.fillRect(Math.min(W - 2, Math.round(gp.c.j / F * W)), Math.round(mid - h), 2, Math.round(2 * h));
  });
  g.globalAlpha = 1;
}
/* SALIDA: SEPARAR (o ANALIZAR) y lo que hay: en cuántos clips de la pista
   suena y si las partes están en memoria. */
function dxPanelSalida(dev) {
  const caja = el('div', 'ripdst');
  const fb = el('div', 'laifila');
  const sp = el('button', 'laigen'); sp.type = 'button';
  const tam = dxModo(dev) === 1;
  sp.textContent = T(tam ? 'ANALIZAR' : 'SEPARAR');
  sp.title = T(tam ? 'Lee la mezcla del clip y guarda sus golpes' : 'Separa el clip en bombo, caja, platos y toms con DrumSep y guarda sus golpes');
  sp.onclick = () => dxSeparar(dev.id);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(sp, 'boton|' + ref + '|drumxSep|' + dev.id, null);
  fb.append(sp);
  const lin = el('div', 'riplin'), lin2 = el('div', 'riplin');
  caja.append(fb, lin, lin2);
  let ant = null, ant2 = null, antSp = null, mira = 0;
  const pinta = () => {
    if (!caja.isConnected) return;
    const separa = DX.separa === dev.id;
    sp.disabled = !separa && (DX.enMarcha || (!tam && DMX_EN_MARCHA) || !ripPista(dev));
    const tsp = T(separa ? 'CANCELAR' : tam ? 'ANALIZAR' : 'SEPARAR');
    if (tsp !== antSp) { antSp = tsp; sp.textContent = tsp; }
    const ahora = performance.now();
    if (ahora - mira < 200) return;
    mira = ahora;
    const t0 = ripPista(dev), cs = t0 ? dxClipsDe(t0) : [];
    const n = cs.filter(x => dxSuena(dev, dxAnDe(dev, t0, x.c, x.slot))).length;
    const t = !cs.length ? T('No hay ningún clip de audio en esta pista')
      : Math.round(+dev.params.vivo) === 0 ? T('APAGADO: no suena en vivo')
        : !dxPads(dev).pads.length ? T('Ningún pad suena: pon una muestra en alguno')
          : n ? T('Suena en {n} de {m} clips').replace('{n}', n).replace('{m}', cs.length)
            : T(tam ? 'Ningún clip analizado: pulsa ANALIZAR' : 'Ningún clip separado: pulsa SEPARAR');
    if (t !== ant) { ant = t; lin.textContent = t; }
    const f = ripFuente(dev), al = dxListo(dev, f), an = f ? dxAnDe(dev, f.t, f.c, f.slot) : null;
    const [fA, fB] = dxFiltros(dev.params.hp, dev.params.lp);
    const viejo = !!an && Object.keys(an.f).some(b => an.f[b].hp !== fA || an.f[b].lp !== fB);
    /* lo guardado de la mezcla (de UN TAMBOR) no son partes */
    const conPartes = !!an && Object.keys(an.f).some(b => b !== 'mezcla');
    const t2 = separa ? T('Separando la batería…')
      : tam ? (viejo && !al ? T('Filtros cambiados: pulsa ANALIZAR') : '')
        : al && al.partes ? T('Partes separadas') + ' · ' + T(DMX_NOMBRE[al.motorSep] || al.motorSep)
          : viejo ? T('Filtros cambiados: pulsa SEPARAR para aplicarlos')
            : conPartes ? T('Golpes guardados · partes sin cargar') : T('Sin separar');
    if (t2 !== ant2) { ant2 = t2; lin2.textContent = t2; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* A MIDI: el destino y PASAR A MIDI. */
function dxPanelDestino(dev, apply) {
  const caja = el('div', 'ripdst');
  const fs = el('div', 'modrow');
  const lista = ripDestinos(dev);
  const sel = selRuta(dev, 'dst', apply, lista, T('Adónde van el Drammar y el clip'), 196);
  [...sel.options].forEach(op => { const x = lista.find(l => l[0] && l[0] === op.value); if (x) { op.textContent = x[1]; op.setAttribute('translate', 'no'); } });
  sel.setAttribute('aria-label', T('Destino'));
  fs.appendChild(sel);
  const fb = el('div', 'laifila');
  const bt = el('button', 'sw'); bt.type = 'button'; bt.textContent = T('PASAR A MIDI');
  bt.title = T('Escribe en el destino un clip MIDI con los golpes y un Drammar con las muestras de los pads');
  bt.onclick = () => dxReemplazar(dev);
  const ref = rndCanal(dev) && mapRef(rndCanal(dev));
  if (ref) mapRegistrar(bt, 'boton|' + ref + '|drumx|' + dev.id, null);
  fb.append(bt);
  const lin = el('div', 'riplin');
  caja.append(fs, fb, lin);
  let ant = null;
  const pinta = () => {
    if (!caja.isConnected) return;
    bt.disabled = DX.enMarcha || !ripPista(dev);
    const u = dxUltimo(dev);
    const t = u ? T('Último: {n} golpes en {p}').replace('{n}', u.r.n).replace('{p}', u.t.name) : T('Todavía no ha pasado nada a MIDI');
    if (t !== ant) { ant = t; lin.textContent = t; }
  };
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return caja;
}
/* Las notas de la guía de los seis pads, que son la misma en cada uno. */
function dxNotasGuia(en) {
  const o = {};
  for (let i = 1; i <= DX_N; i++) {
    o['a' + i] = en ? 'ON, the pad plays on every hit of what it listens to; OFF, it does not.' : 'SUENA, el pad toca en cada golpe de lo que escucha; APAGADO, no.';
    o['u' + i] = en ? 'How many dB below the loudest hit of what the pad listens to it hears.' : 'Hasta cuántos dB por debajo del golpe más fuerte de lo que escucha el pad oye.';
    o['s' + i] = en ? 'The least between two of the pad’s hits: of two closer together, the louder.' : 'Lo mínimo entre dos golpes del pad: de dos más juntos, el más fuerte.';
    o['n' + i] = en ? 'The pad’s note on its Drammar: the General MIDI one.' : 'La nota del pad en su Drammar: la de General MIDI.';
    o['l' + i] = en ? 'The sample’s level.' : 'El nivel de la muestra.';
    o['t' + i] = en ? 'How many semitones the sample goes up or down.' : 'Cuántos semitonos sube o baja la muestra.';
  }
  return o;
}

/* La tabla de parámetros: los de cada pad salen de un bucle —seis pads
   escritos a mano son treinta y seis líneas donde una errata no se ve— y
   llevan el número en el nombre, que es lo que se lee en el MCP y en la guía.
   Se automatiza sólo el nivel de las Muestras: lo demás actúa sobre lo que
   se analiza. */
/* Una cifra con signo y un decimal: «0.000dB», que es lo que saca el formato
   genérico con el cero, no dice nada que no diga «0.0dB». */
const dxCifra = (v, u) => { const x = Math.round(+v * 10) / 10; return (x > 0 ? '+' : '') + (x === 0 ? '0.0' : x.toFixed(1).replace('-', '−')) + u; };
function dxParams() {
  const p = [];
  const repinta = () => { if (typeof renderChain === 'function') renderChain(); };
  for (let i = 1; i <= DX_N; i++) {
    p.push({ k: 'a' + i, n: 'Suena ' + i, min: 0, max: 1, d: i === DX_TAMBOR ? 1 : 0, step: 1, sw: ['APAGADO', 'SUENA'], noauto: 1, hook: repinta });
    p.push({ k: 'n' + i, n: 'Nota ' + i, min: 35, max: 81, d: DX_NOTAS[i - 1], step: 1, noauto: 1,
      format: v => Math.round(v) + ' · ' + T(drNombreGM(Math.round(v))) });
    p.push({ k: 'l' + i, n: 'Nivel ' + i, min: -30, max: 12, d: 0, u: ' dB', noauto: 1, format: v => dxCifra(v, 'dB') });
    p.push({ k: 't' + i, n: 'Tono ' + i, min: -24, max: 24, d: 0, step: 1, u: ' st', noauto: 1 });
    p.push({ k: 'u' + i, n: 'Umbral ' + i, min: -60, max: 0, d: -24, u: ' dB', noauto: 1 });
    p.push({ k: 's' + i, n: 'Separación ' + i, min: 5, max: 500, d: 40, u: ' ms', log: 1, noauto: 1 });
  }
  p.push(
    { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['BATERÍA', 'UN TAMBOR'], sinApagado: 1, noauto: 1,
      hook(dev) { repinta(); if (dev) dxAlDiaPronto(dev); } },
    { k: 'cp', n: 'Caída del charles', min: 20, max: 1000, d: 150, u: ' ms', log: 1, noauto: 1 },
    { k: 'hp', n: 'Paso alto', min: 20, max: 5000, d: 20, u: ' Hz', log: 1, off: DX_HP_OFF, noauto: 1, hook(dev) { if (dev) dxAlDiaPronto(dev); } },
    /* `off` sólo sabe de un apagado ABAJO del recorrido; el de un paso bajo
       está arriba, así que lo dice su formato */
    { k: 'lp', n: 'Paso bajo', min: 100, max: 20000, d: 20000, u: ' Hz', log: 1, noauto: 1, hook(dev) { if (dev) dxAlDiaPronto(dev); },
      format: v => v >= DX_LP_OFF ? 'OFF' : v >= 10000 ? (v / 1000).toFixed(1) + 'kHz' : v >= 1000 ? (v / 1000).toFixed(2) + 'kHz' : Math.round(v) + 'Hz' },
    { k: 'din', n: 'Dinámica', min: 0, max: 100, d: 100, u: ' %', noauto: 1 },
    { k: 'desp', n: 'Desplazar', min: -20, max: 20, d: 0, u: ' ms', noauto: 1, format: v => dxCifra(v, 'ms') },
    { k: 'q', n: 'Cuantizar', min: 0, max: 3, d: 0, step: 1, sw: ['LIBRE', '1/16', '1/8', '1/4'], sinApagado: 1, noauto: 1 },
    { k: 'vivo', n: 'En vivo', min: 0, max: 1, d: 1, step: 1, sw: ['APAGADO', 'EN VIVO'], noauto: 1 },
    { k: 'orig', n: 'Original', min: 0, max: 1, d: 0, step: 1, sw: ['SE OYE', 'SILENCIADO'], sinApagado: 1, noauto: 1 },
    { k: 'vol', n: 'Muestras', min: -36, max: 6, d: 0, u: ' dB', format: v => dxCifra(v, 'dB') },
    { k: 'dst', n: 'Destino', d: '', noauto: 1 },
    { k: 'mx', n: 'Muestras de los pads', d: {}, hidden: 1, noauto: 1 },
    { k: 'gol', n: 'Golpes', d: {}, hidden: 1, noauto: 1 });
  return p;
}

})(); // ── fin de los nombres propios
