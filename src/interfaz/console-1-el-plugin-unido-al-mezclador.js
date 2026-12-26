/* ============================================================================
   CONSOLE 1, EL PLUGIN, UNIDO AL MEZCLADOR (4-dic-2026)
   Pedido por Lord Labsubs: con el plugin Console 1 de Softube puesto, su
   Console 1 Fader movía el volumen DEL PLUGIN y no el fader de DAWning. Con
   el plugin, la Fader no habla con DAWning: habla con el On-Screen Display de
   Softube, que cambia los parámetros del plugin. Lo que eligió:
     · El VOLUMEN, el PANEO, el MUTE y el SOLO del Console 1 de un canal
       —pista, retorno o máster; el primero encendido de su cadena, no dentro
       de una Cadena— quedan unidos a los del canal, en los dos sentidos. Lo
       que se mueve en la Fader llega como `vg` (el ayudante VIGILA esos
       parámetros aunque su ventana esté cerrada) y entra por la puerta de una
       superficie de control (`mapPonerParam`, `mapPonerBoton`): se ve, se
       deshace, arrastra su grupo de mezcla y se graba con la automatización
       armada. Lo que se mueve en DAWning —el ratón, un carril, un grupo, un
       agente— va al plugin (`{t:'p'}`) y su motor lo sigue.
     · El nivel lo pone el plugin (la opción A): la ganancia y el paneo propios
       de DAWning en ese canal se quedan neutros (0 dB, al centro) y su fader
       enseña en dB el volumen del Console 1. Lo que va detrás del Console 1 en
       la cadena, y los envíos PRE, lo notan; lo de antes, no. El mute y el
       solo los hacen los dos: DAWning calla como siempre y el plugin enciende
       su luz (y el solo de Softube calla a los demás Console 1).
     · LA PRIMERA VEZ que un Console 1 manda en su canal (un proyecto de
       antes, o recién puesto), el fader se queda con lo que sonaba —su
       volumen más el de DAWning, también en su carril— y con su paneo y su
       mute si DAWning no tenía: suena igual. `c1u` lo apunta.
     · Por encima del tope del fader de DAWning (+6 dB; el del plugin llega a
       +18), mientras se mueve suena lo que dice la Fader y, al soltarla,
       vuelve al tope. Abajo del todo, −∞ en el plugin es el −60 de DAWning,
       y al revés.
     · Lo que el plugin enseña para cada posición de su Volume (`textos`, 257
       posiciones) da su curva a dB, medida por él mismo y no copiada a mano.
       Se guarda en este navegador (`dawning.c1p`) para exportar y congelar.
     · Con el ayudante de antes —sin `textos`— no se une nada: todo sigue
       como estaba.
   Y LA CONSOLE 1 FADER (`c1fPausada`): mientras haya un Console 1 en el
   proyecto, el soporte propio de DAWning se aparta —ni motores, ni luces, ni
   medidores, ni oye lo que llega—. Los dos le hablarían a la vez; manda el
   plugin. Detalle y medidas, en `claude/console1-plugin.md`.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { c1pSabido, c1pGuardar, c1pEs, c1pDevDe, c1pCurva, c1pDb, c1pPos, c1pAplicar, c1pDestino, c1pEncendido, c1pPreparar, c1pSoltar, c1pLlega, c1pNota, c1pEnProyecto, c1fPausada, c1fEntregar });
Object.defineProperties(globalThis, { c1pClave: { get: () => c1pClave, set: v => { c1pClave = v; }, enumerable: true, configurable: true }, c1pPrimero: { get: () => c1pPrimero, enumerable: true, configurable: true }, C1P_PAUSA: { get: () => C1P_PAUSA, set: v => { C1P_PAUSA = v; }, enumerable: true, configurable: true } });
var C1P_PARS = { vol: 'Volume', mute: 'Mute', solo: 'Solo', pan: 'Pan' };
/* El que Console 1 mueve solo al cambiar su Volume (medido el 4-dic-2026):
   con lo vigilado no es «tocado», o cada movimiento de la Fader serían dos
   pasos de deshacer (el `vg` y el estado). */
var C1P_ECO = 'Internal Change Counter';
var C1P_PUNTOS = 257;
var C1P_ECO_MS = 400;                 // lo que vuelve antes de esto, y casi igual, es el eco de lo mandado
var C1P_TOPE_MS = 400;                // tras el último movimiento por encima del tope, vuelve a él
var C1P_SABIDO = null;                // por plugin (formato|id|ruta): { ids: {vol, mute, solo, pan}, curva: [dB × 257] }
function c1pSabido() {
  if (C1P_SABIDO) return C1P_SABIDO;
  C1P_SABIDO = {};
  try { const x = JSON.parse(localStorage.getItem('dawning.c1p') || 'null'); if (x && x.v === 1 && x.l && typeof x.l === 'object') C1P_SABIDO = x.l; } catch (e) { globalThis.calla?.(e) }
  return C1P_SABIDO;
}
function c1pGuardar() { try { localStorage.setItem('dawning.c1p', JSON.stringify({ v: 1, l: c1pSabido() })); } catch (e) { globalThis.calla?.(e) } }
var c1pClave = dev => { const p = (dev && dev.params) || {}; return [p.f || '', p.u || '', p.r || ''].join('|'); };
/* ¿Es un Console 1 de Softube? (VST3 o AU; el AU, «Softube: Console 1»). */
function c1pEs(dev) {
  if (!dev || dev.type !== 'plugin') return false;
  const p = dev.params || {};
  return /^console ?1\b/i.test(String(p.pn || '').trim()) && (!p.pv || /softube|sftb/i.test(String(p.pv)));
}
/* El Console 1 que manda en un canal: el primero encendido de su cadena, ya
   preparado. En un render (`fuera`), con su curva sabida —su ayudante es
   otro, del mismo programa—. */
const c1pPrimero = canal => canal && Array.isArray(canal.chain) ? canal.chain.find(d => c1pEs(d) && d.on !== false) || null : null;
function c1pDevDe(canal, fuera) {
  const d = c1pPrimero(canal); if (!d) return null;
  const v = PL_VIVO.get(d.id);
  if (v && (v.estado === 'error' || v.estado === 'caido')) return null;
  return (fuera ? !!c1pSabido()[c1pClave(d)] && (!v || v.c1 !== false) : !!(v && v.c1)) ? d : null;
}
/* Su asa en un motor —el que suena o el de un render—, con su puerto. */
function c1pAsa(eng, canal) {
  if (!eng || !eng.P) return null;
  const d = c1pDevDe(canal, !!eng.offline); if (!d) return null;
  const lista = canal === eng.P.master ? eng.masterDevs : asasCanal(eng.nodes && eng.nodes.get(canal.id));
  const a = asaDe(lista, d.id);
  return a && a.node && a.node.port ? a : null;
}
const c1pEstado = a => a._c1 || (a._c1 = { m: {}, n: {}, t: {}, desde: null, tope: 0 });
/* La curva: de lo que enseña el plugin a dB («-Inf», «-2.1», «18.0»). */
function c1pNumero(s) {
  const x = String(s == null ? '' : s).replace(/−/g, '-').replace(',', '.').trim();
  if (/^-?\s*(inf|∞)/i.test(x)) return -Infinity;
  const m = /[-+]?\d+(?:\.\d+)?/.exec(x);
  return m ? +m[0] : NaN;
}
function c1pCurva(l) {
  if (!Array.isArray(l) || l.length !== C1P_PUNTOS) return null;
  const c = l.map(c1pNumero);
  if (c.some(x => Number.isNaN(x))) return null;
  for (let i = 1; i < c.length; i++) if (c[i] < c[i - 1] - 0.051) return null;      // tiene que subir (con el redondeo del texto)
  if (!(c[c.length - 1] > 0) || !(c[0] < -40)) return null;
  return c.map(x => x === -Infinity ? null : x);                                      // (JSON no guarda −∞)
}
const c1pC = (c, i) => c[i] == null ? -Infinity : c[i];
/* Posición del Volume → dB, y al revés (en recta entre dos puntos medidos). */
function c1pDb(k, n) {
  const c = k.curva, x = clamp(+n || 0, 0, 1) * (C1P_PUNTOS - 1), i = Math.min(C1P_PUNTOS - 2, Math.floor(x)), f = x - i;
  const a = c1pC(c, i), b = c1pC(c, i + 1);
  if (a === -Infinity) return f <= 0 ? -Infinity : b - 40 * (1 - f);              // entre −∞ y el primer punto: muy abajo
  return a + (b - a) * f;
}
function c1pPos(k, db) {
  const c = k.curva, N = C1P_PUNTOS - 1;
  if (!(db > MTR_BOT + 1e-9)) return 0;                                             // el fondo de DAWning es el −∞ del plugin
  if (db >= c1pC(c, N)) return 1;
  let i = 0;
  while (i < N && !(c1pC(c, i + 1) >= db)) i++;
  const a = c1pC(c, i), b = c1pC(c, i + 1);
  if (a === -Infinity) return (i + 1) / N;
  return (i + (b > a ? (db - a) / (b - a) : 0)) / N;
}
/* Lo del canal, en lo que entiende el plugin (0…1). */
function c1pNorm(k, que, valor) {
  if (que === 'vol') return c1pPos(k, +valor);
  if (que === 'pan') return clamp(((+valor || 0) + 1) / 2, 0, 1);
  return valor ? 1 : 0;
}
/* Al plugin, si no lo tiene ya. `s.desde`: lo que llega de él mismo, que no
   se le devuelve (sólo se apunta). */
function c1pMandar(a, dev, que, valor) {
  const k = c1pSabido()[c1pClave(dev)], id = k && k.ids ? k.ids[que] : null;
  if (id == null) return;
  const s = c1pEstado(a);
  if (s.desde === que) { s.m[que] = valor; return; }
  if (s.m[que] === valor) return;
  s.m[que] = valor;
  const n = c1pNorm(k, que, valor);
  if (s.n[que] != null && Math.abs(s.n[que] - n) < 1e-6) return;
  s.n[que] = n; s.t[que] = performance.now();
  try { a.node.port.postMessage({ t: 'p', id: id >>> 0, v: n }); } catch (e) { globalThis.calla?.(e) }
}
/* applyMix: con un Console 1 unido, la ganancia y el paneo propios del canal,
   neutros, y lo del canal al plugin (lo automatizado, sonando, lo lleva el
   carril: `c1pDestino`). Devuelve si está unido. */
function c1pAplicar(eng, canal, gain, pan, ley, set) {
  const a = c1pAsa(eng, canal); if (!a) return false;
  const t0 = eng.ctx.currentTime;
  const neutro = (p, v) => { if (!p) return; try { p.cancelScheduledValues(t0); } catch (e) { globalThis.calla?.(e) } set(p, v); };
  neutro(gain, 1); neutro(pan, 0); neutro(ley, eng.panLey(0));
  const dev = a._dev || c1pDevDe(canal, !!eng.offline);
  if (!eng.autoActivo(canal, 'vol')) c1pMandar(a, dev, 'vol', +canal.vol || 0);
  if (!eng.autoActivo(canal, 'pan')) c1pMandar(a, dev, 'pan', +canal.pan || 0);
  if (canal !== eng.P.master) { c1pMandar(a, dev, 'mute', !!canal.mute); c1pMandar(a, dev, 'solo', !!canal.solo); }
  return true;
}
/* El carril de volumen o de paneo de un canal unido: al plugin, al ritmo del
   reloj (`aplicarAutoDirecta`), en las unidades del carril. */
function c1pDestino(eng, canal, lane) {
  const a = c1pAsa(eng, canal); if (!a) return null;
  const dev = a._dev || c1pDevDe(canal, !!eng.offline);
  const quieto = () => c1pMandar(a, dev, lane, lane === 'vol' ? +canal.vol || 0 : +canal.pan || 0);
  return { set: v => c1pMandar(a, dev, lane, v), quieto, escalon: false };
}
/* Encender o apagar un Console 1 cambia quién pone el nivel. */
function c1pEncendido(eng, dev) {
  if (!c1pEs(dev) || !eng) return;
  if (eng.autoOlvidarVias) eng.autoOlvidarVias();
  eng.applyMix();
  plRepintar();
}
/* Los textos de un parámetro (la orden `textos`; null si no contesta: el
   ayudante de antes). */
function c1pTextos(h, dev, id, vs) {
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  return new Promise(res => {
    const fin = m => { clearTimeout(to); if (v.textosEspera === fin) v.textosEspera = null; res(m && (m.id >>> 0) === (id >>> 0) && Array.isArray(m.l) ? m.l : null); };
    const to = setTimeout(() => fin(null), 4000);
    v.textosEspera = fin;
    try { h.node.port.postMessage({ o: 'textos', id: id >>> 0, vs }); } catch (e) { fin(null); }
  });
}
/* PREPARAR un Console 1 recién cargado (o enganchado): sus parámetros y su
   curva —la primera vez—, que su ayudante es el nuevo (contesta a `textos`),
   VIGILAR, y a sonar unido. */
async function c1pPreparar(h, dev, cx) {
  if (!c1pEs(dev) || !h || !h.node || !h.node.port || esFueraDeLinea(cx)) return;
  const v = PL_VIVO.get(dev.id) || {}; PL_VIVO.set(dev.id, v);
  const S = c1pSabido(), clave = c1pClave(dev);
  h._c1 = null;
  let k = S[clave];
  if (!k || !k.ids || !k.curva) {
    let l = null;
    try { l = await plPedirIds(dev, 1024); } catch (e) { l = null; }
    if (!l) return;
    const busca = n => { const x = l.find(z => String(z.n || '').trim().toLowerCase() === n.toLowerCase()); return x ? x.id >>> 0 : null; };
    const ids = {}; for (const q in C1P_PARS) ids[q] = busca(C1P_PARS[q]);
    if (ids.vol == null) { v.c1 = false; v.c1motivo = 'sinvol'; plRepintar(); return; }
    const eco = busca(C1P_ECO);
    const t = await c1pTextos(h, dev, ids.vol, Array.from({ length: C1P_PUNTOS }, (_, i) => i / (C1P_PUNTOS - 1)));
    if (!t) { v.c1 = false; v.c1motivo = 'viejo'; plRepintar(); return; }
    const curva = c1pCurva(t);
    if (!curva) { v.c1 = false; v.c1motivo = 'curva'; console.warn('Console 1: su Volume no da una curva que se entienda', t.slice(0, 12)); plRepintar(); return; }
    k = S[clave] = { ids, eco, curva }; c1pGuardar();
  } else {
    const t = await c1pTextos(h, dev, k.ids.vol, [0.5]);
    if (!t) { v.c1 = false; v.c1motivo = 'viejo'; plRepintar(); return; }
  }
  if (manejadorDe(dev) !== h) return;                 // mientras, se ha rehecho: ya lo prepara el asa nueva
  /* LA PRIMERA VEZ que manda en su canal (un proyecto de antes, o recién
     puesto): lo que sonaba era su volumen MÁS el fader de DAWning, y desde
     ahora es uno solo. El fader se queda con la suma —y con su paneo y su
     mute si DAWning no tenía—, para que suene igual. Sin paso de deshacer:
     es abrir el proyecto. `c1u` lo apunta en el dispositivo. */
  const canal = devCanalDe(dev);
  if (!dev.params.c1u && canal && c1pPrimero(canal) === dev) {
    let l = null; try { l = await plPedirIds(dev, 1024); } catch (e) { l = null; }
    if (manejadorDe(dev) !== h) return;
    if (l) {
      const val = id => { const z = id == null ? null : l.find(y => (y.id >>> 0) === (id >>> 0)); return z && z.v != null ? clamp(+z.v, 0, 1) : null; };
      const vv = val(k.ids.vol), vp = val(k.ids.pan), vm = val(k.ids.mute);
      if (vv != null) {
        const d = c1pDb(k, vv);
        canal.vol = d === -Infinity ? MTR_BOT : clamp((+canal.vol || 0) + d, MTR_BOT, MTR_TOP);
        /* (y su carril de volumen, si lo tiene: ahora lo que dice va al plugin) */
        if (d !== -Infinity && Math.abs(d) > 0.05 && canal.auto && Array.isArray(canal.auto.vol)) canal.auto.vol.forEach(q => { if (q && isFinite(+q.v)) q.v = clamp(+q.v + d, MTR_BOT, MTR_TOP); });
      }
      if (vp != null && Math.abs(+canal.pan || 0) < 1e-3) canal.pan = clamp(vp * 2 - 1, -1, 1);
      if (vm != null && vm >= 0.5 && canal !== P.master) canal.mute = true;
      dev.params.c1u = 1;
      if (typeof marcarModificado === 'function') marcarModificado();
      if (typeof renderAll === 'function') setTimeout(renderAll, 0);
    }
  }
  h.node.port.postMessage({ o: 'vigilar', ids: Object.values(k.ids).filter(x => x != null), eco: k.eco != null ? [k.eco] : [] });
  const antes = !!v.c1;
  v.c1 = true; v.c1motivo = null;
  if (typeof E !== 'undefined' && E) { if (!antes && E.autoOlvidarVias) E.autoOlvidarVias(); E.applyMix(); }
  if (C1F.pausa) setTimeout(c1pEmpujar, 300);   // con la Fader en pausa, que el OSD ponga su motor (EL RELEVO)
  plRepintar();
}
/* Se ha caído o no carga: el nivel vuelve a DAWning. */
function c1pSoltar(dev) {
  const v = PL_VIVO.get(dev.id); if (!v || !v.c1) return;
  v.c1 = false;
  if (typeof E !== 'undefined' && E) { if (E.autoOlvidarVias) E.autoOlvidarVias(); E.applyMix(); }
}
/* LO QUE CUENTA EL PLUGIN (`vg`): lo movido en la Fader, en su On-Screen
   Display o en su ventana, al canal. Con `e`, lo que ha traído un estado
   puesto (deshacer): no es un gesto, y DAWning le vuelve a poner lo suyo. */
function c1pLlega(h, dev, m) {
  const k = c1pSabido()[c1pClave(dev)];
  if (!k || !k.ids || !h) return;
  const que = Object.keys(k.ids).find(q => k.ids[q] != null && (k.ids[q] >>> 0) === (m.id >>> 0));
  if (!que) return;
  const s = c1pEstado(h), v = clamp(+m.v || 0, 0, 1), ahora = performance.now();
  const canal = devCanalDe(dev);
  /* Al registro del On-Screen Display (`DDC.reg`, que enseña el MCP): qué
     cuenta el plugin y de qué canal, para ver qué hace la Fader en la pista
     que lleva el Console 1. */
  try { ddcApunta({ k: 'vg', que, v: Math.round(v * 1000) / 1000, e: m.e ? 1 : 0, canal: canal ? ddcId(canal) : null, unido: !!(canal && c1pDevDe(canal, false) === dev && manejadorDe(dev) === h) }); } catch (e) { globalThis.calla?.(e) }
  if (m.e || !canal || c1pDevDe(canal, false) !== dev || manejadorDe(dev) !== h) {
    s.n[que] = v;
    if (m.e && canal) { delete s.m[que]; if (E.autoOlvidarVias) E.autoOlvidarVias(); clearTimeout(s.reponer); s.reponer = setTimeout(() => E.applyMix(), 0); }
    return;
  }
  if (s.t[que] && ahora - s.t[que] < C1P_ECO_MS && s.n[que] != null && Math.abs(v - s.n[que]) < 0.004) return;
  s.n[que] = v;
  s.desde = que;
  try {
    if (que === 'vol' || que === 'pan') {
      const l = autoLaneDe(canal, que); if (!l) return;
      const bruto = que === 'vol' ? c1pDb(k, v) : v * 2 - 1, val = clamp(bruto, l.min, l.max);
      mapPonerParam({ k: 'param', canal: mapRef(canal), lane: que }, 1 - l.aY(val));
      /* Por encima del tope del fader de DAWning: al soltar, vuelve a él. */
      clearTimeout(s.tope);
      if (que === 'vol' && bruto > l.max + 0.05) s.tope = setTimeout(() => { delete s.m.vol; s.n.vol = null; E.applyMix(); }, C1P_TOPE_MS);
    } else if (canal !== P.master) {
      if (!!canal[que] !== (v >= 0.5)) mapPonerBoton({ canal: mapRef(canal), que }, 1);
    }
  } finally { s.desde = null; }
}
/* Lo que dice su panel (debajo de su nombre); `crudo`, en castellano (el MCP). */
function c1pNota(dev, crudo) {
  const u = c1pNotaUnion(dev, crudo); if (!u || (dev.params || {}).f !== 'AU') return u;
  /* Un AU no le dice a Console 1 en qué número de pista está (un VST3, sí):
     Softube pide el VST3 siempre que se pueda. */
  return u + ' ' + (crudo ? x => x : T)('Es la versión AU: para que el On-Screen Display y las superficies Console 1 sepan en qué pista está, pon la VST3.');
}
function c1pNotaUnion(dev, crudo) {
  if (!c1pEs(dev)) return null;
  const tr = crudo ? (x => x) : T;
  const v = PL_VIVO.get(dev.id) || {};
  if (v.estado !== 'listo') return null;
  const canal = devCanalDe(dev);
  if (v.c1 && canal && c1pDevDe(canal, false) === dev) return tr('Unido al mezclador: el fader, el paneo, el mute y el solo del canal son los suyos.');
  if (v.c1motivo === 'viejo') return tr('Sin unir al mezclador: el ayudante de plugins es de antes. Cierra DAWning y vuelve a abrirlo.');
  if (v.c1motivo === 'sinvol' || v.c1motivo === 'curva') return tr('Sin unir al mezclador: este Console 1 no tiene el volumen que DAWning conoce.');
  if (v.c1 && dev.on === false) return tr('Apagado: el nivel del canal lo pone DAWning.');
  if (v.c1 && canal && !(canal.chain || []).includes(dev)) return tr('Sin unir al mezclador: dentro de una Cadena no se une.');
  if (v.c1) return tr('Sin unir al mezclador: lo está el primer Console 1 de la cadena.');
  return null;
}
/* LA CONSOLE 1 FADER, EN PAUSA: hay un Console 1 en el proyecto (cargado o
   cargando; no si no carga). Se mira a lo sumo dos veces por segundo: lo
   pregunta cada fotograma. */
var C1P_PAUSA = { t: -1e9, si: false, hay: false };
/* Hay un Console 1 en el proyecto (lo mismo que mira la pausa, con su caché). */
function c1pEnProyecto() { c1fPausada(); return !!C1P_PAUSA.hay; }
function c1fPausada() {
  const ahora = performance.now();
  if (ahora - C1P_PAUSA.t < 500) return C1P_PAUSA.si;
  C1P_PAUSA.t = ahora;
  let si = false;
  try { si = typeof P !== 'undefined' && !!P && devsProyecto(P, 'audio').some(({ d }) => c1pEs(d) && (PL_VIVO.get(d.id) || {}).estado !== 'error'); } catch (e) { si = false; }
  /* EL HÍBRIDO: con el On-Screen Display enganchado —desde que se le ve el
     puerto, no desde que contesta, para que la Fader no cambie de manos en
     cada saludo— la Fader la lleva Softube, haya o no un Console 1. */
  C1P_PAUSA.hay = si;
  if (!si) try { si = c1fPorOsd() || DDC.fuera(); } catch (e) { globalThis.calla?.(e) }
  return (C1P_PAUSA.si = si);
}
['Unido al mezclador: el fader, el paneo, el mute y el solo del canal son los suyos.',
  'Sin unir al mezclador: el ayudante de plugins es de antes. Cierra DAWning y vuelve a abrirlo.',
  'Sin unir al mezclador: este Console 1 no tiene el volumen que DAWning conoce.',
  'Sin unir al mezclador: dentro de una Cadena no se une.',
  'Sin unir al mezclador: lo está el primer Console 1 de la cadena.',
  'Apagado: el nivel del canal lo pone DAWning.',
  'En pausa: manda el plugin Console 1', 'En pausa',
  'Es la versión AU: para que el On-Screen Display y las superficies Console 1 sepan en qué pista está, pon la VST3.'].forEach((es, i) => {
  const en = ['Linked to the mixer: the channel’s fader, pan, mute and solo are its own.',
    'Not linked to the mixer: the plug-in helper is an old one. Quit DAWning and open it again.',
    'Not linked to the mixer: this Console 1 lacks the volume DAWning knows.',
    'Not linked to the mixer: inside a Chain it does not link.',
    'Not linked to the mixer: the first Console 1 in the chain is.',
    'Off: DAWning sets the channel’s level.',
    'Paused: the Console 1 plug-in is in charge', 'Paused',
    'This is the AU version: for the On-Screen Display and the Console 1 surfaces to know which track it is on, use the VST3 one.'][i];
  const ca = ['Unit al mesclador: el fader, la panoràmica, el mute i el solo del canal són els seus.',
    'Sense unir al mesclador: l’ajudant de plugins és d’abans. Tanca DAWning i torna’l a obrir.',
    'Sense unir al mesclador: aquest Console 1 no té el volum que DAWning coneix.',
    'Sense unir al mesclador: dins d’una Cadena no s’uneix.',
    'Sense unir al mesclador: ho està el primer Console 1 de la cadena.',
    'Apagat: el nivell del canal el posa DAWning.',
    'En pausa: mana el plugin Console 1', 'En pausa',
    'És la versió AU: perquè l’On-Screen Display i les superfícies Console 1 sàpiguen en quina pista és, posa-hi la VST3.'][i];
  if (!EN[es]) EN[es] = en;
  if (!CATALA[es]) CATALA[es] = ca;
});

/* EL RELEVO DE LA CONSOLE 1 FADER (4-dic-2026). Lord Labsubs: con el soporte de
   la Fader encendido, al poner un Console 1 «los faders, mutes y solos dejan de
   funcionar». Medido en su Mac (las colas 267–269, escuchando a la Fader): DAWning
   calla en el acto y el On-Screen Display la lleva (mueve el motor y las luces
   del Console 1 al tocarlo desde DAWning). Lo que quedaba era lo que DAWning
   había dejado en ella: las luces y los motores de SUS pistas, que el OSD no
   toca hasta que algo cambia y que ya no lleva nadie, y el Console 1 en la tira
   1 aunque estuviera en otra pista (eso lo arregla EL CANAL DE CADA PLUGIN).
   Ahora, al ponerse en pausa, `c1fEntregar` deja abajo y apagadas las tiras sin
   un Console 1 unido, apaga sus medidores, y da un empujón inaudible al Volume
   de cada Console 1 unido (`c1pEmpujar`) para que el OSD ponga su motor. */
function c1pEmpujar() {
  if (typeof E === 'undefined' || !E || !E.P) return;
  devCanales(E.P).forEach(canal => {
    const a = c1pAsa(E, canal); if (!a) return;
    const k = c1pSabido()[c1pClave(a._dev)], id = k && k.ids ? k.ids.vol : null;
    const s = c1pEstado(a), n = s.n.vol;
    if (id == null || n == null) return;
    const casi = n > 0.5 ? n - 0.002 : n + 0.002;
    s.t.vol = performance.now();
    try { a.node.port.postMessage({ t: 'p', id: id >>> 0, v: casi }); } catch (e) { globalThis.calla?.(e) }
    setTimeout(() => { s.t.vol = performance.now(); try { a.node.port.postMessage({ t: 'p', id: id >>> 0, v: s.n.vol != null ? s.n.vol : n }); } catch (e) { globalThis.calla?.(e) } }, 250);
  });
}
function c1fEntregar() {
  if (!C1F.salida) return;
  /* Con el On-Screen Display ya al día (EL ON-SCREEN DISPLAY DE SOFTUBE),
     todas las tiras son pistas suyas: no se toca nada. */
  if (typeof ddcActivo === 'function' && (ddcActivo() || DDC.fuera())) { c1fApunta({ k: 'relevo', ddc: true }); return; }
  const b = c1fBanco(), d = c1fLucesTrama(performance.now());
  const manda = m => { try { C1F.salida.send(m); } catch (e) { c1fApunta({ k: 'error', e: String(e) }); } };
  for (let i = 0; i < C1F_N; i++) {
    const c = b[i];
    if (c && c1pDevDe(c, false)) continue;               // la lleva el OSD: como está
    const o = c1fTira(i);
    d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 11] = 0; d[o + 12] = 0;
    manda([0xB0, C1F_MOTOR_CC + 2 * i, 0]);
  }
  d[90] = 0; d[91] = 0;                                  // «hay solo» y «hay mute»: los dirá el OSD
  manda(c1fTrama(0x01, d));
  manda(c1fTrama(0x10, Array.from({ length: 2 * C1F_N }, (x, j) => j & 1 ? C1F_LUZ : 0)));
  c1fApunta({ k: 'relevo' });
  c1pEmpujar();
}

})(); // ── fin de los nombres propios
