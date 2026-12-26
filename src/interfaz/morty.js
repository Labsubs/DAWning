/* ============================================================================
   MORTY · los sonidos de fábrica y sus textos
   Los cien que trae Matrix-6000 (Conte Audio Lab, GPL-3.0), hechos por su
   autor para su propio programa: no son los de Oberheim. La categoría y el
   volumen, de `_fuentes/morty-wasm/nivelar.cjs`; la descripción se escribe
   sola con lo que lleva cada uno, en los tres idiomas. Los parámetros se
   deshacen al pedirlos.
   ========================================================================== */
(() => { // ── nombres propios: lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const CATS = ['Bajos', 'Leads', 'Pads', 'Teclas', 'Órganos', 'Metales', 'Cuerdas', 'Plucks', 'Stabs', 'Campanas', 'Percusión', 'Texturas', 'Drones', 'Experimentales'];
/* Qué lleva un sonido: los osciladores, lo que los une, el filtro y el volumen. */
function describe(v) {
  const g = k => v[MORTY.IDX[k]], a = g('d1o') & 3, b = g('d2o'), r = [[], [], []];
  const di = (es, en, ca) => { r[0].push(es); r[1].push(en); r[2].push(ca); };
  const O = [['', '', ''], ['pulso', 'pulse', 'pols'], ['sierra', 'saw', 'serra'], ['pulso y sierra', 'pulse and saw', 'pols i serra']];
  if (b & 4) { if (a) di(O[a][0] + ' y ruido', O[a][1] + ' and noise', O[a][2] + ' i soroll'); else di('ruido', 'noise', 'soroll'); }
  else if (a === (b & 3) && a < 3) di(a === 1 ? 'dos pulsos' : 'dos sierras', a === 1 ? 'two pulses' : 'two saws', a === 1 ? 'dos polsos' : 'dues serres');
  else if (!(b & 3)) di('un oscilador de ' + O[a][0], 'one ' + O[a][1] + ' oscillator', 'un oscil·lador de ' + O[a][2]);
  else di(O[a][0] + ' con ' + O[b & 3][0], O[a][1] + ' with ' + O[b & 3][1], O[a][2] + ' amb ' + O[b & 3][2]);
  const st = g('d2f') - g('d1f');
  if ((b & 3) && !(b & 4)) {
    if (g('syn')) di('sincronía', 'sync', 'sincronia');
    else if (st) di('a ' + Math.abs(st) + ' semitonos', Math.abs(st) + ' semitones apart', 'a ' + Math.abs(st) + ' semitons');
    else if (Math.abs(g('d2d')) > 3) di('desafinado', 'detuned', 'desafinat');
  }
  if (g('km') === 2) di('unísono', 'unison', 'uníson');
  if (g('fm') > 20) di('FM en el filtro', 'filter FM', 'FM al filtre');
  if (g('fr') > 60) di('el filtro oscila solo', 'self-oscillating filter', 'el filtre oscil·la sol');
  else if (g('fr') > 40) di('filtro resonante', 'resonant filter', 'filtre ressonant');
  if (g('fe') > 28) di('barrido de envolvente', 'envelope sweep', 'escombrada d’envolupant');
  if (g('e2a') > 24) di('entrada lenta', 'slow attack', 'entrada lenta');
  else if (g('e2s') < 8) { if (g('e2d') > 34) di('caída larga', 'long decay', 'caiguda llarga'); else di('caída corta', 'short decay', 'caiguda curta'); }
  if (g('e2r') > 36 && g('e2s') >= 8) di('cola larga', 'long tail', 'cua llarga');
  return r.map(l => { const s = l.join(', '); return s[0].toUpperCase() + s.slice(1); });
}
function registrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.morty) return;
  const D = MORTY.fab, s = atob(D.b.replace(/-/g, '+').replace(/_/g, '/')), nombres = D.n.split(','), l = [];
  const ficha = Object.fromEntries(MORTY.params().map(x => [x.k, x.d]));
  D.i.split(';').forEach((x, i) => {
    const [c, vol] = x.split(',').map(Number), n = nombres[i], v = Array.from({ length: 126 }, (_, k) => { const b = s.charCodeAt(i * 126 + k); return b > 127 ? b - 256 : b; });
    const d = describe(v), fila = [n, n, CATS[c], null, d[0], d[1]];
    Object.defineProperty(fila, 3, { configurable: true, enumerable: true, get() {
      const p = MORTY.paramsDe(v, n);
      p.vol = vol / 10;
      for (const k in p) if (p[k] === ficha[k]) delete p[k];
      Object.defineProperty(fila, 3, { value: p, writable: true, enumerable: true, configurable: true });
      return p;
    } });
    l.push([c, i, fila]);
    if (!PRESETS_CA_N[n]) PRESETS_CA_N[n] = n;
    if (!PRESETS_CA_D[d[0]]) PRESETS_CA_D[d[0]] = d[2];
  });
  l.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  PRESETS_FAB.morty = l.map(x => x[2]);
}
try { registrar(); } catch (e) { console.warn('Morty: los sonidos de fábrica', e); }
})(); // ── fin de los nombres propios
