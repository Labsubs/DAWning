/* ============================================================================
   ELEMENTAL Y MODALIC · los rótulos que van delante de DEVICES
   Lo que necesitan las dos fichas al construirse: los nombres de los modelos
   de resonador, los acordes de las CUERDAS y las lecturas. Los acordes son la
   tabla `chords` de `elements/dsp/voice.cc`: la nota, una octava abajo y tres
   más; GEOMETRÍA elige uno de once.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { elmGeo, cvPonerModelo, rsxSnapNota, rsxSnapInt, rsxAjustar, rsxAjustarTodos, mxAprendido });
Object.defineProperties(globalThis, { ELM_MODELOS: { get: () => ELM_MODELOS, enumerable: true, configurable: true }, MDLC_MODELOS: { get: () => MDLC_MODELOS, enumerable: true, configurable: true }, ELM_ACORDES: { get: () => ELM_ACORDES, enumerable: true, configurable: true }, elmPc: { get: () => elmPc, enumerable: true, configurable: true }, elmNota: { get: () => elmNota, enumerable: true, configurable: true }, elmUnidad: { get: () => elmUnidad, enumerable: true, configurable: true }, cvPc: { get: () => cvPc, enumerable: true, configurable: true }, cvMs: { get: () => cvMs, enumerable: true, configurable: true }, CV_FAB: { get: () => CV_FAB, enumerable: true, configurable: true }, brgRangoDe: { get: () => brgRangoDe, enumerable: true, configurable: true }, brgCifra: { get: () => brgCifra, enumerable: true, configurable: true }, RSX_MODOS: { get: () => RSX_MODOS, enumerable: true, configurable: true }, MX_HIST: { get: () => MX_HIST, enumerable: true, configurable: true } });
const ELM_MODELOS = ['MODAL', 'CUERDA', 'CUERDAS', 'OMINOUS'];
const MDLC_MODELOS = ['MODAL', 'CUERDA', 'CUERDAS'];
const ELM_ACORDES = ['Octava', 'm7', 'Menor', 'm add9', 'm add11', 'Quintas', 'add11', 'add9', 'Mayor', 'maj7', 'sus4'];
const elmPc = v => Math.round(v) + ' %';
/* El acorde de las CUERDAS: `chord = geometría · 10`, redondeado. */
const elmAcorde = v => T(ELM_ACORDES[Math.max(0, Math.min(10, Math.round((+v || 0) / 10)))]);
const elmNota = v => { const r = Math.round(v); return NOTE_NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };
/* La Unidad es un número de serie: se lee tal cual, en cualquier idioma. */
const elmUnidad = v => String(Math.round(v));
/* La GEOMETRÍA cambia de sentido con el modelo: forma del objeto en MODAL,
   dispersión de la cuerda en CUERDA, el acorde en CUERDAS. */
function elmGeo(mdl) {
  return mdl === 2 ? ['geo', 'Acorde', { format: elmAcorde }] : mdl === 1 ? ['geo', 'Dispersión'] : ['geo', 'Geometría'];
}
const cvPc = v => Math.round(+v * 100) + ' %';
const cvMs = v => Math.round(+v * 1000) + ' ms';
const CV_FAB = [
  { t: 0.65, amo: 0.4, dif: 0.7, mix: 0.26 },
  { t: 0.375, amo: 0.4, dif: 0.625, mix: 0.225 }
];
function cvPonerModelo(dev, v) {
  const m = Math.round(+v) ? 1 : 0, A = CV_FAB[1 - m], B = CV_FAB[m];
  const h = typeof manejadorDe === 'function' ? manejadorDe(dev) : null;
  for (const k in A) if (Math.abs(+dev.params[k] - A[k]) < 1e-6) {
    dev.params[k] = B[k];
    if (h && h.set) h.set(k, B[k]);
  }
  if (typeof renderChain === 'function') renderChain();
}
/* El rango, 0 CORTO, 1 LARGO, 2 PARTIDO, con los umbrales de `brgRango` del
   worklet —que vive en otro <script>—: lo comprueba `probar_brigadier`. */
const brgRangoDe = p => { const r = +p.lng; return r > 1.5 ? 2 : r > 0.5 ? 1 : 0; };
/* Realimentación, Mezcla, Cantidad y Resonancia van de 0 a 10 con una
   decimal, como las cifras del panel del aparato. */
const brgCifra = v => {
  const t = (+v).toFixed(1);
  return typeof IDIOMA !== 'undefined' && IDIOMA === 'en' ? t : t.replace('.', ',');
};

const RSX_MODOS = ['CUERDA', 'TUBO'];

/* ---------------------------------------------------------------------------
   RESONIX A LA ESCALA DEL PROYECTO
   Con el conmutador en ESCALA, Resonix deja de afinarse a pelo: la NOTA se va
   a la tónica del proyecto —conservando la octava, porque atarlo a la
   tonalidad no puede cambiarlo de registro— y cada intervalo cae en el grado
   de escala más cercano.

   MUEVE LOS MANDOS DE VERDAD, no corrige por detrás. Lo eligió Lord Labsubs y
   es lo que manda convenciones: un mando de tono que dice +4 mientras suena +3
   es peor que no tener mando. Lo que se guarda en el proyecto es lo que suena,
   y deshacer devuelve lo que había. La contrapartida, dicha en la guía: apagar
   el conmutador NO recupera los intervalos cromáticos — para eso está Deshacer.

   EL AJUSTE ES EL MISMO QUE EL DE TURING, `snapToKey`, y no una segunda
   implementación: dos formas de redondear a una escala en el mismo archivo se
   separan a la tercera edición.
   ------------------------------------------------------------------------- */
function rsxTonica() { return (((P.key.root | 0) % 12) + 12) % 12; }

/* La nota raíz que le toca a este Resonix: la tónica del proyecto, en la
   octava que el usuario tenga puesta. */
function rsxNota(v) {
  const t = rsxTonica();
  let r = t + Math.round((Math.round(v) - t) / 12) * 12;
  /* Recortar con `Math.min/max` habría dejado una nota que NO es la tónica en
     los topes —96 no es tónica en Re—, y una nota raíz que no es la tónica es
     justo lo que este conmutador existe para que no pase. Se recorta saltando
     octavas. */
  while (r > 96) r -= 12;
  while (r < 24) r += 12;
  return r;
}
/* Y un intervalo, al grado más cercano. `snapToKey` trabaja en alturas MIDI,
   así que se le da la nota que va a sonar y se le resta la raíz después. */
function rsxIntervalo(v, dev, ant) {
  const n = rsxNota(+dev.params.nota);
  const g = x => snapToKey(n + Math.round(x), P.key.scale, P.key.root) - n;
  const s = g(v);
  /* SI EL REDONDEO DEVUELVE DONDE ESTÁBAMOS y el gesto pedía moverse, se salta
     al siguiente grado EN ESA DIRECCIÓN. Sin esto, un mando con paso de un
     semitono se queda clavado: desde la tercera menor de Re menor, subir un
     paso lleva a 4, que está a la misma distancia de 3 que de 5, y el
     redondeo devuelve 3 — así que la flecha no hacía nada por mucho que se
     pulsara. Se probó antes de escribirlo, y estaba roto. */
  if (ant == null || s !== Math.round(ant) || Math.round(v) === Math.round(ant)) return s;
  const dir = Math.round(v) > Math.round(ant) ? 1 : -1;
  for (let k = 1; k <= 12; k++) {
    const c = g(Math.round(ant) + dir * k);
    if (c !== s) return c;
  }
  return s;
}
/* El `snap` de la ficha: sólo cuantiza si el conmutador está en ESCALA. Con él
   en LIBRE el mando se comporta como siempre, entero a entero. */
function rsxSnapNota(v, dev, ant) {
  if (+dev.params.scl < 0.5) return v;
  const r = rsxNota(v);
  /* La misma historia que con los intervalos: con la escala puesta la NOTA
     sólo puede estar en la tónica, así que una flecha tiene que llevarla a la
     octava de al lado y no dejarla donde estaba. */
  if (ant == null || r !== Math.round(ant) || Math.round(v) === Math.round(ant)) return r;
  const n2 = r + (Math.round(v) > Math.round(ant) ? 12 : -12);
  return (n2 >= 24 && n2 <= 96) ? n2 : r;
}
function rsxSnapInt(v, dev, ant) { return (+dev.params.scl > 0.5) ? rsxIntervalo(v, dev, ant) : v; }

/* Ajusta un Resonix entero. Se llama al encender el conmutador y cada vez que
   cambia la tonalidad del proyecto. */
function rsxAjustar(dev) {
  if (!dev || dev.type !== 'resonix' || +dev.params.scl < 0.5) return false;
  let tocado = false;
  /* NO se usa `applyDev`: `applyDev` sólo sabe del canal que está abierto, y
     esto tiene que alcanzar a los Resonix de TODAS las pistas cuando cambia la
     tonalidad. El manejador se busca donde esté, con `manejadorDe`. */
  const h = (typeof manejadorDe === 'function') ? manejadorDe(dev) : null;
  const poner = (k, v) => {
    if (+dev.params[k] === v) return;
    dev.params[k] = v; tocado = true;
    if (h && h.set) h.set(k, v);
  };
  poner('nota', rsxNota(+dev.params.nota));
  for (let i = 1; i <= 6; i++) poner('i' + i, rsxIntervalo(+dev.params['i' + i], dev));
  return tocado;
}

/* Y todos los del proyecto, que es lo que hace falta al cambiar la tonalidad.
   Recorre pistas, retornos y máster, que es donde puede haber un efecto de
   audio; los dispositivos MIDI no entran porque Resonix no es uno. */
function rsxAjustarTodos() {
  if (typeof P === 'undefined' || !P) return;
  let algo = false;
  devsProyecto(P, 'audio').forEach(({ d }) => { if (rsxAjustar(d)) algo = true; });
  /* Repintar sólo si de verdad se ha movido algo: la tonalidad se cambia desde
     un desplegable de la barra superior y repintar la cadena entera en cada
     cambio, con o sin Resonix delante, es gasto por si acaso. */
  if (algo && typeof renderChain === 'function') renderChain();
}
/* ============================================================================
   MAXIM · lo del hilo principal
   El anillo del visor y lo que hace APRENDER al volver del worklet: escribir
   el Umbral en el proyecto y mover el mando pintado, sin repintar el panel
   (`mapRefrescar`, el mismo camino que un mando MIDI). Al terminar, el
   worklet apaga APRENDER y aquí se apaga el botón. El deshacer lo abrió el
   clic en APRENDER: deshacerlo devuelve el umbral de antes de aprender.
   ========================================================================== */
const MX_HIST = 200;                     // mensajes de historia: ~4 s a 48 kHz
function mxCanal(dev) {
  const todos = [P.master].concat(P.tracks || [], P.returns || []);
  return todos.find(c => c && devEsta(c, dev)) || null;
}
function mxAprendido(dev, thr, fin) {
  const c = mxCanal(dev), ref = c ? mapRef(c) : null;
  const pon = (k, v) => {
    dev.params[k] = v;
    if (ref) mapRefrescar('param|' + ref + '|' + autoClave(dev, k), v);
  };
  if (thr === thr) pon('thr', Math.max(-30, Math.min(0, thr)));
  if (fin) { pon('apr', 0); toast('Maxim ha llegado al objetivo'); }
}

})(); // ── fin de los nombres propios
