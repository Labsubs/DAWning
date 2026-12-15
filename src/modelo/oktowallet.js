/* ============================================================================
   OKTOWALLET · los mandos, el panel y el dibujo de la onda
   El motor está en el worklet (OKTOWALLET · EL MOTOR). Cada mando del motor
   es un parámetro con la misma clave que allí; `engine` sólo dice qué
   motor enseña el panel (el sonido lo decide la mezcla A/B). Además, `mpr`
   (el rango MPE) y `vol`, el volumen de salida, que es lo que nivela los
   presets de fábrica.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { okwParams, okwLayout, okwDibujar, okwNotasGuia });
Object.defineProperties(globalThis, { OKW_DST_GRUPOS: { get: () => OKW_DST_GRUPOS, enumerable: true, configurable: true } });
/* Cortos, para que quepan bajo el mando: Daubechies, Symlet y Coiflet. */
const OKW_ONDICULA_N = ['Haar', 'Db 2', 'Db 4', 'Db 8', 'Sym 8', 'Coif 3', 'Db 20'];
const OKW_FUENTE_N = ['SIERRA', 'CUADRADA', 'PULSO', 'TRIÁNGULO', 'SENO', 'RUIDO'];
const OKW_PATRON_N = ['RAMPA', 'ESPEJO', 'ALTERNA', 'WALSH', 'IMPULSO', 'AL AZAR'];
const OKW_LFO_N = ['SENO', 'TRIÁNGULO', 'SIERRA', 'CUADRADA', 'S&H'];
const OKW_DESTINO_N = ['CORTE', 'PENDIENTE', 'RESONANCIA', 'SEGUIM.', 'ENV. → CORTE', 'VEL. → CORTE', 'POSICIÓN', 'ANCHURA', 'PROFUNDIDAD', 'FASE'];
const OKW_RETARDO_N = ['1/32', '1/16 T', '1/16', '1/8 T', '1/16 D', '1/8', '1/4 T', '1/8 D', '1/4', '1/2 T', '1/4 D', '1/2', '1/2 D', '1/1'];
const OKW_LFO_DIV_N = ['4/1', '2/1', '1/1', '1/2 D', '1/2', '1/4 D', '1/2 T', '1/4', '1/8 D', '1/4 T', '1/8', '1/16 D', '1/8 T', '1/16', '1/16 T', '1/32'];
/* La matriz: los índices de orígenes y destinos se guardan en los proyectos
   (lo nuevo, AL FINAL); el motor los lee igual (`E.matriz` del núcleo). */
const OKW_SRC = ['LFO 1', 'LFO 2', 'Env. mod.', 'Velocidad', 'Nota', 'Aleatorio', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Rueda de mod.'];
const OKW_DST = ['—', 'Tono', 'Corte', 'Pendiente', 'Resonancia', 'Posición', 'Anchura de la ventana', 'Profundidad de la ventana', 'Fundido', 'Volumen'];
const OKW_DST_GRUPOS = [['', [0]], ['Tono', [1]], ['Filtro', [2, 3, 4]], ['Ventana', [5, 6, 7]], ['Ondícula', [8]], ['Amplitud', [9]]];
const okwPct = v => Math.round(v * 100) + ' %';
const okwSeg = v => v < 0.9995 ? (v * 1000).toFixed(v < 0.01 ? 1 : 0) + ' ms' : v.toFixed(2) + ' s';
const okwMas = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
function okwParams() {
  const re = { hook() { if (typeof renderChain === 'function') renderChain(); } };
  const S = (k, n, min, max, d, x) => Object.assign({ k, n, min, max, d }, x || {});
  const E = (k, n, sw, d, x) => Object.assign({ k, n, min: 0, max: sw.length - 1, d, step: 1, sw }, x || {});
  const l = [
    E('engine', 'Panel', ['A · SUSTRACTIVO', 'B · ADITIVO'], 0, { noauto: 1, sinApagado: 1, hook: re.hook, sec: 'ONDÍCULA' }),
    E('wavelet', 'Ondícula', OKW_ONDICULA_N, 2, { sec: 'ONDÍCULA' }),
    E('wav2', 'Ondícula 2', OKW_ONDICULA_N, 0, { sec: 'ONDÍCULA' }),
    S('wmorph', 'Fundido', 0, 1, 0, { format: okwPct, sec: 'ONDÍCULA' }),
    S('ab_mix', 'Mezcla A/B', 0, 1, 0, { format: v => v <= 0 ? 'A' : v >= 1 ? 'B' : 'A ' + Math.round((1 - v) * 100) + ' · B ' + Math.round(v * 100), sec: 'ONDÍCULA' }),
    E('a_wave', 'Onda', OKW_FUENTE_N, 0, { sec: 'FUENTE' }),
    S('a_width', 'Anchura del pulso', 0.02, 0.98, 0.5, { corto: 'Anchura', format: okwPct, sec: 'FUENTE' }),
    S('a_sparsity', 'Escasez', 0, 1, 0, { format: okwPct, sec: 'FUENTE' }),
    S('a_phase', 'Fase', 0, 1, 0, { format: v => Math.round(v * 360) + '°', sec: 'FUENTE' }),
    E('b_pattern', 'Patrón', OKW_PATRON_N, 0, { sec: 'ÁTOMOS' }),
    S('b_seed', 'Semilla', 0, 99, 1, { step: 1, sec: 'ÁTOMOS' }),
    S('b_tilt', 'Inclinación', -24, 12, -6, { format: v => okwMas(v, 1) + ' dB/b', sec: 'ÁTOMOS' })
  ];
  for (let b = 1; b <= 11; b++) l.push(S('b_bar' + b, 'Banda ' + b, 0, 1, 1, { corto: String(b), format: okwPct, sec: 'BANDAS' }));
  l.push(
    S('b_atk', 'Ataque de la escala', 0.001, 5, 0.005, { corto: 'Ataque', log: 1, format: okwSeg, sec: 'ESCALA' }),
    S('b_spread', 'Reparto del ataque', -1, 1, 0, { corto: 'Dispersión', bipolar: 1, format: v => okwMas(Math.round(v * 100), 0) + ' %', sec: 'ESCALA' }),
    S('b_body', 'Caída del cuerpo', 0.01, 20, 20, { corto: 'Cuerpo', log: 1, format: okwSeg, sec: 'ESCALA' }),
    S('b_bright', 'Caída del brillo', 0.01, 20, 20, { corto: 'Brillo', log: 1, format: okwSeg, sec: 'ESCALA' }),
    S('b_sus', 'Sostenido de la escala', 0, 1, 1, { corto: 'Sostenido', format: okwPct, sec: 'ESCALA' }),
    E('f_type', 'Tipo de filtro', ['PASO BAJO', 'PASO ALTO', 'PASO BANDA', 'NOTCH'], 0, { sinApagado: 1, sec: 'FILTRO' }),
    S('f_cutoff', 'Corte', 0, 12, 12, { format: v => T('banda') + ' ' + v.toFixed(1), sec: 'FILTRO' }),
    S('f_slope', 'Pendiente', 6, 96, 24, { format: v => v.toFixed(0) + ' dB/b', sec: 'FILTRO' }),
    S('f_res', 'Resonancia', 0, 24, 0, { format: v => v.toFixed(1) + ' dB', sec: 'FILTRO' }),
    S('f_keytrk', 'Seguimiento de tecla', 0, 1, 1, { corto: 'Seguim.', format: okwPct, sec: 'FILTRO' }),
    S('f_env', 'Envolvente → corte', -11, 11, 0, { corto: 'Env. →', bipolar: 1, format: v => okwMas(v, 1), sec: 'FILTRO' }),
    S('f_vel', 'Velocidad → corte', -6, 6, 0, { corto: 'Vel. →', bipolar: 1, format: v => okwMas(v, 1), sec: 'FILTRO' }),
    S('p_center', 'Posición', 0, 1, 0, { format: v => Math.round(v * 360) + '°', sec: 'VENTANA' }),
    S('p_width', 'Anchura de la ventana', 0.05, 1, 0.5, { corto: 'Anchura', format: okwPct, sec: 'VENTANA' }),
    S('p_depth', 'Profundidad de la ventana', 0, 1, 0, { corto: 'Profundidad', format: okwPct, sec: 'VENTANA' }),
    S('amp_a', 'Ataque', 0.001, 10, 0.003, { log: 1, format: okwSeg, sec: 'AMPLITUD' }),
    S('amp_d', 'Caída', 0.001, 10, 0.4, { log: 1, format: okwSeg, sec: 'AMPLITUD' }),
    S('amp_s', 'Sostenido', 0, 1, 0.8, { format: okwPct, sec: 'AMPLITUD' }),
    S('amp_r', 'Release', 0.001, 10, 0.3, { log: 1, format: okwSeg, sec: 'AMPLITUD' }),
    S('amp_vel', 'Velocidad', 0, 1, 0.5, { format: okwPct, sec: 'AMPLITUD' }),
    S('mod_a', 'Mod. · Ataque', 0.001, 10, 0.003, { corto: 'Ataque', log: 1, format: okwSeg, sec: 'ENV. MOD.' }),
    S('mod_d', 'Mod. · Caída', 0.001, 10, 0.5, { corto: 'Caída', log: 1, format: okwSeg, sec: 'ENV. MOD.' }),
    S('mod_s', 'Mod. · Sostenido', 0, 1, 0.3, { corto: 'Sostenido', format: okwPct, sec: 'ENV. MOD.' }),
    S('mod_r', 'Mod. · Release', 0.001, 10, 0.5, { corto: 'Release', log: 1, format: okwSeg, sec: 'ENV. MOD.' }),
    S('env_wav', 'Envolvente → fundido', -1, 1, 0, { corto: '→ Fundido', bipolar: 1, format: v => okwMas(Math.round(v * 100), 0) + ' %', sec: 'ENV. MOD.' }),
    E('lfo_shape', 'LFO 1 · Forma', OKW_LFO_N, 0, { sinApagado: 1, sec: 'LFO 1' }),
    E('lfo_sync', 'LFO 1 · Sinc', ['LIBRE', 'SINC'], 0, { sinApagado: 1, hook: re.hook, sec: 'LFO 1' }),
    S('lfo_rate', 'LFO 1 · Velocidad', 0.05, 20, 4, { corto: 'Velocidad', log: 1, format: v => v.toFixed(v < 1 ? 2 : 1) + ' Hz', sec: 'LFO 1' }),
    E('lfo_div', 'LFO 1 · División', OKW_LFO_DIV_N, 7, { corto: 'División', sec: 'LFO 1' }),
    S('lfo_pitch', 'LFO 1 → tono', 0, 100, 0, { corto: '→ Tono', format: v => Math.round(v) + ' ct', sec: 'LFO 1' }),
    S('lfo_cut', 'LFO 1 → corte', 0, 6, 0, { corto: '→ Corte', format: v => '±' + v.toFixed(1), sec: 'LFO 1' }),
    S('lfo_pos', 'LFO 1 → posición', 0, 0.5, 0, { corto: '→ Posición', format: v => '±' + Math.round(v * 360) + '°', sec: 'LFO 1' }),
    S('lfo_wav', 'LFO 1 → fundido', 0, 1, 0, { corto: '→ Fundido', format: okwPct, sec: 'LFO 1' }),
    E('lfo2_shape', 'LFO 2 · Forma', OKW_LFO_N, 0, { sinApagado: 1, sec: 'LFO 2' }),
    E('lfo2_sync', 'LFO 2 · Sinc', ['LIBRE', 'SINC'], 0, { sinApagado: 1, hook: re.hook, sec: 'LFO 2' }),
    S('lfo2_rate', 'LFO 2 · Velocidad', 0.05, 20, 1, { corto: 'Velocidad', log: 1, format: v => v.toFixed(v < 1 ? 2 : 1) + ' Hz', sec: 'LFO 2' }),
    E('lfo2_div', 'LFO 2 · División', OKW_LFO_DIV_N, 7, { corto: 'División', sec: 'LFO 2' }),
    S('lfo2_amt', 'LFO 2 · Cantidad', -1, 1, 0, { corto: 'Cantidad', bipolar: 1, format: v => okwMas(Math.round(v * 100), 0) + ' %', sec: 'LFO 2' }),
    E('lfo2_target', 'LFO 2 · Destino', OKW_DESTINO_N, 0, { corto: 'Destino', sec: 'LFO 2' }),
    S('sub_level', 'Sub · Nivel', 0, 1, 0, { corto: 'Nivel', format: okwPct, sec: 'SUB' }),
    E('sub_oct', 'Sub · Octava', ['−1 OCT.', '−2 OCT.'], 0, { sinApagado: 1, sec: 'SUB' }),
    E('sub_shape', 'Sub · Forma', ['SENO', 'TRIÁNGULO', 'CUADRADA'], 0, { sinApagado: 1, sec: 'SUB' }),
    S('v_oct', 'Octava', -3, 3, 0, { step: 1, sec: 'VOZ' }),
    S('v_fine', 'Fino', -100, 100, 0, { format: v => okwMas(v, 0) + ' ct', bipolar: 1, sec: 'VOZ' }),
    S('v_voices', 'Voces', 1, 16, 8, { step: 1, sec: 'VOZ' }),
    S('v_glide', 'Glide', 0, 2, 0, { format: v => v < 0.0005 ? 'OFF' : okwSeg(v), sec: 'VOZ' }),
    E('v_porta', 'Portamento', ['SIN GLIDE', 'POLI', 'LEGATO'], 1, { sinApagado: 1, sec: 'VOZ' }),
    S('v_unison', 'Unísono', 1, 4, 1, { step: 1, sec: 'VOZ' }),
    S('v_detune', 'Desafinación', 0, 50, 12, { corto: 'Desafin.', format: v => v.toFixed(1) + ' ct', sec: 'VOZ' }),
    S('v_width', 'Anchura estéreo', 0, 1, 0.7, { corto: 'Estéreo', format: okwPct, sec: 'VOZ' }),
    S('mpr', 'Rango MPE', 0, 96, 48, { step: 1, format: v => Math.round(v) + ' st', sec: 'VOZ' }),
    S('fx_drive', 'Saturación', 0, 1, 0, { format: okwPct, sec: 'EFECTOS' }),
    S('ch_mix', 'Chorus', 0, 1, 0, { format: okwPct, sec: 'EFECTOS' }),
    S('ch_rate', 'Chorus · Velocidad', 0.1, 3, 0.7, { corto: 'Velocidad', log: 1, format: v => v.toFixed(2) + ' Hz', sec: 'EFECTOS' }),
    S('ch_depth', 'Chorus · Profundidad', 0, 1, 0.6, { corto: 'Profundidad', format: okwPct, sec: 'EFECTOS' }),
    E('fx_dsync', 'Retardo · Sinc', ['LIBRE', 'SINC'], 0, { sinApagado: 1, hook: re.hook, sec: 'EFECTOS' }),
    S('fx_dtime', 'Retardo · Tiempo', 0.01, 1, 0.35, { corto: 'Retardo', log: 1, format: okwSeg, sec: 'EFECTOS' }),
    E('fx_ddiv', 'Retardo · División', OKW_RETARDO_N, 5, { corto: 'Retardo', sec: 'EFECTOS' }),
    S('fx_dfb', 'Retardo · Realimentación', 0, 0.9, 0.35, { corto: 'Realim.', format: okwPct, sec: 'EFECTOS' }),
    S('fx_dmix', 'Retardo · Mezcla', 0, 1, 0, { corto: 'Ret. mezcla', format: okwPct, sec: 'EFECTOS' }),
    S('fx_rsize', 'Reverb · Tamaño', 0, 1, 0.6, { corto: 'Tamaño', format: okwPct, sec: 'EFECTOS' }),
    S('fx_rmix', 'Reverb · Mezcla', 0, 1, 0, { corto: 'Rev. mezcla', format: okwPct, sec: 'EFECTOS' }),
    S('master', 'Nivel del motor', -36, 6, -3, { corto: 'Nivel', format: v => okwMas(v, 1) + ' dB', sec: 'SALIDA' }),
    S('vol', 'Volumen', -24, 24, 0, { format: v => okwMas(v, 1) + ' dB', sec: 'SALIDA' }));
  for (let k = 1; k <= 8; k++) l.push(
    { k: 'm' + k + 's', n: 'Origen ' + k, min: 0, max: OKW_SRC.length - 1, d: k - 1, step: 1, sw: OKW_SRC, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'd', n: 'Destino ' + k, min: 0, max: OKW_DST.length - 1, d: 0, step: 1, sw: OKW_DST, sec: 'MODULACIÓN' },
    { k: 'm' + k + 'a', n: 'Cantidad ' + k, min: -1, max: 1, d: 0, sec: 'MODULACIÓN' });
  return l;
}
/* El rótulo corto de cada mando en el panel; el largo es el de la automatización. */
let OKW_CORTOS = null;
function okwLayout(dev) {
  if (!OKW_CORTOS) { OKW_CORTOS = {}; okwParams().forEach(d => { if (d.corto) OKW_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => OKW_CORTOS[k] ? [k, OKW_CORTOS[k]] : k));
  return okwSecciones(dev).map(x => x.cols ? Object.assign(x, { cols: c(x.cols) }) : x);
}
function okwSecciones(dev) {
  const p = dev.params, B = Math.round(+p.engine) === 1;
  const r1 = +p.lfo_sync > 0.5 ? 'lfo_div' : 'lfo_rate', r2 = +p.lfo2_sync > 0.5 ? 'lfo2_div' : 'lfo2_rate';
  const dl = +p.fx_dsync > 0.5 ? 'fx_ddiv' : 'fx_dtime';
  const motor = B ? [
    { t: 'ÁTOMOS', cols: [['b_pattern', 'b_seed'], ['b_tilt']] },
    { t: 'BANDAS', cols: [['b_bar1', 'b_bar2'], ['b_bar3', 'b_bar4'], ['b_bar5', 'b_bar6'], ['b_bar7', 'b_bar8'], ['b_bar9', 'b_bar10'], ['b_bar11']] },
    { t: 'ESCALA', cols: [['b_atk', 'b_spread'], ['b_body', 'b_bright'], ['b_sus']] }
  ] : [
    { t: 'FUENTE', cols: [['a_wave', 'a_width'], ['a_sparsity', 'a_phase']] }
  ];
  return [
    { t: 'ONDÍCULA', sw: ['engine'], visor: { lado: 1, w: 168, h: 128, dib: 'oktowallet' }, cols: [['wavelet', 'wav2'], ['wmorph', 'ab_mix']] },
    ...motor,
    { t: 'FILTRO', sw: ['f_type'], cols: [['f_cutoff', 'f_slope'], ['f_res', 'f_keytrk'], ['f_env', 'f_vel']] },
    { t: 'VENTANA', cols: [['p_center', 'p_width'], ['p_depth']] },
    { t: 'AMPLITUD', cols: [['amp_a', 'amp_d'], ['amp_s', 'amp_r'], ['amp_vel']] },
    { t: 'ENV. MOD.', cols: [['mod_a', 'mod_d'], ['mod_s', 'mod_r'], ['env_wav']] },
    { t: 'LFO 1', sw: ['lfo_shape', 'lfo_sync'], cols: [[r1, 'lfo_pitch'], ['lfo_cut', 'lfo_pos'], ['lfo_wav']] },
    { t: 'LFO 2', sw: ['lfo2_shape', 'lfo2_sync'], cols: [[r2, 'lfo2_amt'], ['lfo2_target']] },
    { t: 'SUB', sw: ['sub_oct', 'sub_shape'], cols: [['sub_level']] },
    { t: 'VOZ', sw: ['v_porta'], cols: [['v_oct', 'v_fine'], ['v_voices', 'v_glide'], ['v_unison', 'v_detune'], ['v_width', 'mpr']] },
    { t: 'EFECTOS', sw: ['fx_dsync'], cols: [['fx_drive', 'ch_mix'], ['ch_rate', 'ch_depth'], [dl, 'fx_dfb'], ['fx_dmix', 'fx_rsize'], ['fx_rmix']] },
    { t: 'MODULACIÓN', matriz: { n: 8, cols: 2, grupos: OKW_DST_GRUPOS } },
    { t: 'SALIDA', cols: [['master', 'vol']] }
  ];
}
/* EL DIBUJO: un ciclo de la onda con el filtro de escala y la ventana tal
   como están (a la nota de referencia, sin envolventes), sobre la fuente
   sin filtrar, y debajo la ganancia de cada una de las once bandas. Las
   capas salen del mismo núcleo que suena, leído del texto del worklet una
   vez; se rehacen sólo cuando cambia un mando estructural. */
let OKW_PAG = null;
function okwNucleoPagina() {
  if (OKW_PAG) return OKW_PAG;
  const i = WORKLET_SRC.indexOf('const OKW_ONDICULAS'), j = WORKLET_SRC.indexOf('let OKW_C = null;');
  const f = new Function('mpeVozTramo', WORKLET_SRC.slice(i, j) + '\nreturn { C: okwNucleo(OKW_SPEC), K: OKW_P.map(x => x[0]), D: OKW_P.map(x => x[3]) };');
  return (OKW_PAG = f(() => false));
}
function okwVector(dev) {
  const N = okwNucleoPagina(), p = dev.params;
  return Float64Array.from(N.K, (k, i) => { const v = +p[k]; return v === v && p[k] != null ? v : N.D[i]; });
}
const OKW_CAPAS = new WeakMap();
function okwDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height;
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  let N, v;
  try { N = okwNucleoPagina(); v = okwVector(dev); } catch (e) { return; }
  const C = N.C, P = C.P;
  const firma = ['engine', 'wavelet', 'a_wave', 'a_width', 'a_sparsity', 'b_pattern', 'b_seed', 'a_phase'].map(k => v[P[k]]).join('|');
  let c = OKW_CAPAS.get(dev);
  if (!c || c.firma !== firma) { c = { firma, tb: C.buildTables(v, false), y: new Float64Array(C.N), gan: new Float64Array(C.NB) }; OKW_CAPAS.set(dev, c); }
  C.staticGains(v, c.gan);
  C.displayCycle(c.tb, c.gan, v[P.p_center], v[P.p_width], v[P.p_depth], c.y);
  const col = pantFam(dev.type), tenue = TEMA.inkFaint || TEMA.n4;
  const pie = 22, h = H - pie - 6, y0 = 3 + h / 2;
  // la fuente sin filtrar (motor A) o la suma de las capas (B), tenue
  const L = c.tb.layers, seca = c.tb.mode === 0 ? L[C.DRY] : null;
  let pk = 1e-9;
  for (let i = 0; i < C.N; i++) { pk = Math.max(pk, Math.abs(c.y[i])); if (seca) pk = Math.max(pk, Math.abs(seca[i])); }
  const traza = (a, est, lw) => {
    g.beginPath(); g.strokeStyle = est; g.lineWidth = lw;
    for (let x = 0; x < W; x++) { const i = Math.min(C.N - 1, Math.floor(x / W * C.N)); const y = y0 - a[i] / pk * h / 2 * 0.92; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  };
  g.strokeStyle = TEMA.n3 || tenue; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0); g.stroke();
  if (seca) traza(seca, tenue, 1);
  traza(c.y, col, 1.6);
  // las once bandas
  const bw = W / C.NB;
  let gm = 1e-9; for (let b = 0; b < C.NB; b++) gm = Math.max(gm, c.gan[b]);
  for (let b = 0; b < C.NB; b++) {
    const a = Math.min(1, c.gan[b] / gm), hb = Math.max(1, a * (pie - 4));
    g.fillStyle = a > 0.02 ? col : tenue; g.globalAlpha = 0.35 + 0.65 * a;
    g.fillRect(b * bw + 1.5, H - 2 - hb, bw - 3, hb);
  }
  g.globalAlpha = 1;
}
/* Las notas de la guía para cada mando, en los tres idiomas. */
function okwNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const N = {
    engine: ['Qué motor enseña el panel. Lo que suena lo decide Mezcla A/B.', 'Which engine the panel shows. What you hear is set by A/B Mix.', 'Quin motor ensenya el panell. El que sona ho decideix Mescla A/B.'],
    wavelet: ['La forma de los átomos: Haar es un escalón duro; Daubechies 20, una ondulación larga y suave que separa bien las octavas.', 'The shape of the atoms: Haar is a hard step; Daubechies 20 a long smooth wiggle that keeps the octaves apart.', "La forma dels àtoms: Haar és un esglaó dur; Daubechies 20, una ondulació llarga i suau que separa bé les octaves."],
    wav2: ['La segunda ondícula, hacia la que va el fundido.', 'The second wavelet, the one the morph moves towards.', 'La segona ondeta, cap a la qual va el fos.'],
    wmorph: ['Cuánto suena el mismo sonido hecho con la ondícula 2.', 'How much of the same sound built with wavelet 2 you hear.', 'Quant sona el mateix so fet amb l\'ondeta 2.'],
    ab_mix: ['A la izquierda, sólo el motor A; a la derecha, sólo el B; entre medias, los dos.', 'Left, engine A alone; right, engine B alone; in between, both.', "A l'esquerra, només el motor A; a la dreta, només el B; entremig, tots dos."],
    a_wave: ['La onda que se parte en bandas: sierra y ruido tienen detalle en todas.', 'The wave split into bands: saw and noise have detail in every band.', "L'ona que es parteix en bandes: serra i soroll tenen detall a totes."],
    a_width: ['El ancho del pulso, para la onda PULSO.', 'The pulse width, for the PULSE wave.', "L'amplada del pols, per a l'ona POLS."],
    a_sparsity: ['Deja sólo los átomos más grandes de la onda: a más, más vidriosa y simple.', 'Keeps only the largest atoms of the wave: the higher, the glassier and simpler.', "Deixa només els àtoms més grans de l'ona: com més, més vidriosa i simple."],
    a_phase: ['Corre la onda dentro del ciclo antes de partirla: sin filtro suena igual, con filtro cambia el timbre.', 'Slides the wave inside the cycle before splitting it: unfiltered it sounds the same, filtered the timbre changes.', "Desplaça l'ona dins del cicle abans de partir-la: sense filtre sona igual, amb filtre canvia el timbre."],
    b_pattern: ['Cómo se escriben los átomos de cada banda: RAMPA da un armónico por banda; AL AZAR, uno distinto por semilla.', 'How the atoms of each band are written: RAMP gives one harmonic per band; RANDOM, a different one per seed.', "Com s'escriuen els àtoms de cada banda: RAMPA dona un harmònic per banda; A L'ATZAR, un de diferent per llavor."],
    b_seed: ['El patrón AL AZAR que toca, de cien que se repiten siempre igual.', 'Which RANDOM pattern plays, out of a hundred repeatable ones.', "El patró A L'ATZAR que toca, de cent que es repeteixen sempre igual."],
    b_tilt: ['Cuánto sube o baja cada banda respecto a la de debajo: −6 dB/b, la mitad cada vez.', 'How much each band rises or falls against the one below: −6 dB/b halves it each time.', 'Quant puja o baixa cada banda respecte a la de sota: −6 dB/b, la meitat cada vegada.'],
    b_bar: ['El nivel de la banda §: la 1 es el fundamental y cada una es una octava más arriba.', 'The level of band §: band 1 is the fundamental and each one is an octave higher.', 'El nivell de la banda §: la 1 és el fonamental i cada una és una octava més amunt.'],
    b_atk: ['Lo que tarda cada banda en llegar a su nivel.', 'How long each band takes to reach its level.', 'El que triga cada banda a arribar al seu nivell.'],
    b_spread: ['Reparte el ataque: a la derecha el grave llega antes y el detalle después; a la izquierda, al revés.', 'Spreads the attack: right, the low bands arrive first and the detail later; left, the other way round.', "Reparteix l'atac: a la dreta el greu arriba abans i el detall després; a l'esquerra, al revés."],
    b_body: ['La caída de la banda 1 hacia el sostenido.', 'The decay of band 1 towards the sustain.', 'La caiguda de la banda 1 cap al sosteniment.'],
    b_bright: ['La caída de la banda 11; las de en medio, repartidas entre las dos.', 'The decay of band 11; the bands in between are spread between the two.', "La caiguda de la banda 11; les del mig, repartides entre les dues."],
    b_sus: ['El nivel en que se quedan las bandas mientras dura la nota.', 'The level the bands stay at while the note lasts.', 'El nivell on es queden les bandes mentre dura la nota.'],
    f_type: ['Qué bandas quita el filtro: las de arriba, las de abajo, las de fuera o las del corte.', 'Which bands the filter removes: above, below, outside or at the cutoff.', 'Quines bandes treu el filtre: les de dalt, les de baix, les de fora o les del tall.'],
    f_cutoff: ['La banda donde corta el filtro, de 0 a 12.', 'The band where the filter cuts, 0 to 12.', 'La banda on talla el filtre, de 0 a 12.'],
    f_slope: ['Cuánto baja cada banda pasado el corte.', 'How much each band falls past the cutoff.', 'Quant baixa cada banda passat el tall.'],
    f_res: ['Sube la banda del corte. No oscila nunca sola.', 'Lifts the band at the cutoff. It never self-oscillates.', 'Puja la banda del tall. No oscil·la mai sola.'],
    f_keytrk: ['Al 100 % las bandas siguen a la nota: el corte queda en el mismo armónico en todo el teclado.', 'At 100 % the bands follow the note: the cutoff stays on the same harmonic across the keyboard.', "Al 100 % les bandes segueixen la nota: el tall queda en el mateix harmònic a tot el teclat."],
    f_env: ['Cuántas bandas mueve el corte la envolvente de modulación.', 'How many bands the mod envelope moves the cutoff.', "Quantes bandes mou el tall l'envolupant de modulació."],
    f_vel: ['Cuántas bandas abre el corte una nota tocada fuerte.', 'How many bands a hard-played note opens the cutoff.', 'Quantes bandes obre el tall una nota tocada fort.'],
    p_center: ['Dónde está, dentro del ciclo, la ventana en la que actúa el filtro.', 'Where in the cycle the window the filter acts in sits.', 'On és, dins del cicle, la finestra on actua el filtre.'],
    p_width: ['Qué parte del ciclo ocupa la ventana.', 'How much of the cycle the window covers.', 'Quina part del cicle ocupa la finestra.'],
    p_depth: ['Cuánto se nota la ventana: a 0 el filtro actúa en todo el ciclo; a 100 %, sólo dentro.', 'How strong the window is: at 0 the filter acts on the whole cycle; at 100 %, only inside.', "Quant es nota la finestra: a 0 el filtre actua a tot el cicle; al 100 %, només a dins."],
    amp_a: ['El ataque del volumen.', 'The volume attack.', "L'atac del volum."], amp_d: ['La caída del volumen hacia el sostenido.', 'The volume decay towards the sustain.', 'La caiguda del volum cap al sosteniment.'],
    amp_s: ['El volumen mientras se mantiene la tecla.', 'The volume while the key is held.', 'El volum mentre es manté la tecla.'], amp_r: ['Lo que tarda en apagarse al soltar.', 'How long it takes to fade after release.', "El que triga a apagar-se en deixar anar."],
    amp_vel: ['Cuánto cambia el volumen con la velocidad.', 'How much the volume follows velocity.', 'Quant canvia el volum amb la velocitat.'],
    mod_a: ['El ataque de la envolvente de modulación, que mueve el corte y el fundido.', 'The attack of the mod envelope, which moves the cutoff and the morph.', "L'atac de l'envolupant de modulació, que mou el tall i el fos."],
    mod_d: ['La caída de la envolvente de modulación.', 'The decay of the mod envelope.', "La caiguda de l'envolupant de modulació."], mod_s: ['El sostenido de la envolvente de modulación.', 'The sustain of the mod envelope.', "El sosteniment de l'envolupant de modulació."],
    mod_r: ['El release de la envolvente de modulación.', 'The release of the mod envelope.', "El release de l'envolupant de modulació."],
    env_wav: ['Cuánto lleva la envolvente de modulación hacia la ondícula 2 (o la aleja).', 'How far the mod envelope takes the sound towards wavelet 2 (or away).', "Quant porta l'envolupant de modulació cap a l'ondeta 2 (o l'allunya)."],
    lfo_shape: ['La forma del LFO 1.', 'The shape of LFO 1.', 'La forma del LFO 1.'], lfo_sync: ['LIBRE va en hercios; SINC, en figuras del tempo.', 'FREE runs in hertz; SYNC in note values of the tempo.', 'LLIURE va en hertzs; SINC, en figures del tempo.'],
    lfo_rate: ['La velocidad del LFO 1.', 'The rate of LFO 1.', 'La velocitat del LFO 1.'], lfo_div: ['La figura del LFO 1 al tempo.', 'The note value of LFO 1 at the tempo.', 'La figura del LFO 1 al tempo.'],
    lfo_pitch: ['Vibrato: cuánto mueve el tono el LFO 1. La rueda de modulación añade el suyo.', 'Vibrato: how much LFO 1 moves the pitch. The mod wheel adds its own.', 'Vibrato: quant mou el to el LFO 1. La roda de modulació hi afegeix el seu.'],
    lfo_cut: ['Cuántas bandas mueve el corte el LFO 1.', 'How many bands LFO 1 moves the cutoff.', 'Quantes bandes mou el tall el LFO 1.'], lfo_pos: ['Cuánto mueve el LFO 1 la ventana por el ciclo.', 'How much LFO 1 moves the window along the cycle.', 'Quant mou el LFO 1 la finestra pel cicle.'],
    lfo_wav: ['Cuánto lleva el LFO 1 el sonido hacia la ondícula 2.', 'How far LFO 1 takes the sound towards wavelet 2.', "Quant porta el LFO 1 el so cap a l'ondeta 2."],
    lfo2_shape: ['La forma del LFO 2.', 'The shape of LFO 2.', 'La forma del LFO 2.'], lfo2_sync: ['LIBRE va en hercios; SINC, en figuras del tempo.', 'FREE runs in hertz; SYNC in note values of the tempo.', 'LLIURE va en hertzs; SINC, en figures del tempo.'],
    lfo2_rate: ['La velocidad del LFO 2.', 'The rate of LFO 2.', 'La velocitat del LFO 2.'], lfo2_div: ['La figura del LFO 2 al tempo.', 'The note value of LFO 2 at the tempo.', 'La figura del LFO 2 al tempo.'],
    lfo2_amt: ['Cuánto mueve el LFO 2 su destino, hacia arriba o hacia abajo.', 'How much LFO 2 moves its target, up or down.', 'Quant mou el LFO 2 la seva destinació, amunt o avall.'],
    lfo2_target: ['Qué mueve el LFO 2: un mando del filtro, de la ventana o la fase de la fuente.', 'What LFO 2 moves: a filter or window control, or the source phase.', 'Què mou el LFO 2: un comandament del filtre, de la finestra o la fase de la font.'],
    sub_level: ['El volumen del suboscilador, por debajo de la nota.', 'The level of the sub oscillator, below the note.', 'El volum del suboscil·lador, per sota de la nota.'], sub_oct: ['Una o dos octavas por debajo.', 'One or two octaves below.', 'Una o dues octaves per sota.'],
    sub_shape: ['La forma del suboscilador.', 'The shape of the sub oscillator.', 'La forma del suboscil·lador.'],
    v_oct: ['Transpone por octavas.', 'Transposes by octaves.', 'Transposa per octaves.'], v_fine: ['Afinación fina, en cents.', 'Fine tuning, in cents.', 'Afinació fina, en cents.'],
    v_voices: ['Cuántas notas suenan a la vez; con 1, mono.', 'How many notes sound at once; with 1, mono.', 'Quantes notes sonen alhora; amb 1, mono.'], v_glide: ['Lo que tarda en ir de una nota a la siguiente.', 'How long it takes to glide to the next note.', 'El que triga a anar d\'una nota a la següent.'],
    v_porta: ['POLI: cada voz se desliza desde su nota anterior; LEGATO: sólo al ligar.', 'POLY: every voice glides from its previous note; LEGATO: only when playing legato.', 'POLI: cada veu llisca des de la seva nota anterior; LEGATO: només en lligar.'],
    v_unison: ['Copias de cada voz, desafinadas y abiertas en estéreo.', 'Copies of each voice, detuned and spread in stereo.', 'Còpies de cada veu, desafinades i obertes en estèreo.'], v_detune: ['Cuánto se separan las copias del unísono.', 'How far apart the unison copies are.', "Quant se separen les còpies de l'uníson."],
    v_width: ['Cuánto se abren en estéreo las copias del unísono.', 'How wide the unison copies spread.', "Quant s'obren en estèreo les còpies de l'uníson."],
    mpr: ['Los semitonos que mueve la inflexión de cada nota con un controlador MPE.', 'The semitones per-note pitch bend moves with an MPE controller.', "Els semitons que mou la inflexió de cada nota amb un controlador MPE."],
    fx_drive: ['Saturación suave antes de los efectos.', 'Soft saturation before the effects.', 'Saturació suau abans dels efectes.'], ch_mix: ['Cuánto chorus triple: abre pads, cuerdas y órganos.', 'How much triple chorus: widens pads, strings and organs.', 'Quant chorus triple: obre pads, cordes i orgues.'],
    ch_rate: ['La velocidad del chorus.', 'The chorus rate.', 'La velocitat del chorus.'], ch_depth: ['La profundidad del chorus.', 'The chorus depth.', 'La profunditat del chorus.'],
    fx_dsync: ['LIBRE va en segundos; SINC, en figuras del tempo.', 'FREE runs in seconds; SYNC in note values of the tempo.', 'LLIURE va en segons; SINC, en figures del tempo.'], fx_dtime: ['El tiempo del retardo de ida y vuelta.', 'The time of the ping-pong delay.', "El temps del retard d'anada i tornada."],
    fx_ddiv: ['La figura del retardo al tempo.', 'The note value of the delay at the tempo.', 'La figura del retard al tempo.'], fx_dfb: ['Cuántas veces se repite el eco.', 'How many times the echo repeats.', "Quantes vegades es repeteix l'eco."],
    fx_dmix: ['Cuánto retardo se oye.', 'How much delay you hear.', 'Quant retard se sent.'], fx_rsize: ['El tamaño de la reverb.', 'The reverb size.', 'La mida de la reverb.'], fx_rmix: ['Cuánta reverb se oye.', 'How much reverb you hear.', 'Quanta reverb se sent.'],
    master: ['El nivel del sonido antes del limitador de salida.', 'The level of the sound before the output limiter.', 'El nivell del so abans del limitador de sortida.'],
    ms: ['De dónde sale la modulación de la ranura §: los LFO, la envolvente de modulación, la velocidad, la nota, un valor al azar por nota, la expresión MPE de cada nota o la rueda de modulación.', 'Where slot § takes its modulation from: the LFOs, the mod envelope, velocity, the note, a random value per note, each note\'s MPE expression or the mod wheel.', "D'on surt la modulació de la ranura §: els LFO, l'envolupant de modulació, la velocitat, la nota, un valor a l'atzar per nota, l'expressió MPE de cada nota o la roda de modulació."],
    md: ['Qué mueve la ranura §: el tono (hasta dos octavas), el corte (hasta doce bandas), la pendiente, la resonancia, la ventana, el fundido o el volumen de la voz.', 'What slot § moves: the pitch (up to two octaves), the cutoff (up to twelve bands), the slope, the resonance, the window, the morph or the voice volume.', 'Què mou la ranura §: el to (fins a dues octaves), el tall (fins a dotze bandes), el pendent, la ressonància, la finestra, el fos o el volum de la veu.'],
    ma: ['Cuánto mueve la ranura § su destino, hacia arriba o hacia abajo.', 'How much slot § moves its target, up or down.', 'Quant mou la ranura § la seva destinació, amunt o avall.'],
    vol: ['El volumen de salida. Los presets lo traen puesto para sonar todos igual de fuerte.', 'The output volume. The presets set it so they all sound equally loud.', 'El volum de sortida. Els presets el porten posat per sonar tots igual de fort.']
  };
  const o = {};
  for (const k in N) {
    if (k === 'ms' || k === 'md' || k === 'ma') { for (let b = 1; b <= 8; b++) o['m' + b + k[1]] = N[k][i].replace('§', b); continue; }
    if (k === 'b_bar') { for (let b = 1; b <= 11; b++) o['b_bar' + b] = N.b_bar[i].replace('§', b); continue; }
    o[k] = N[k][i];
  }
  return o;
}

})(); // ── fin de los nombres propios
