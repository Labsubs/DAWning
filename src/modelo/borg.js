/* ============================================================================
   BORG · los registros, el panel y los .pgm
   Los mandos del órgano (BORG · EL MOTOR del worklet), cada uno con lo que se
   lee en el panel: los tiradores, de 0 a 8; los conmutadores, su número; lo
   continuo, de 0 a 1, o en su unidad (Hz, s, rpm, cm). Tres clases:
     · los de tiempo real van a una función de control del motor (0…127);
     · los de construcción ('g') son claves de configuración del motor: al
       cambiar, el órgano se rehace (unos 80 ms; las teclas apretadas vuelven a empezar);
     · los del teclado (manual y puntos de división) los mira la ficha antes
       de mandar la nota.
   Los .pgm son los registros de setBfree: `n { name="…", drawbars="88 8000
   000", perc=on, … }`; se leen y se escriben las claves que el panel tiene.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { borgParams, borgLayout, borgLeerPgm, borgEscribirPgm, borgCtl, borgNotasGuia });
Object.defineProperties(globalThis, { BORG_PIES: { get: () => BORG_PIES, enumerable: true, configurable: true }, BORG_P: { get: () => BORG_P, enumerable: true, configurable: true }, BORG_IDX: { get: () => BORG_IDX, enumerable: true, configurable: true }, BORG_DEF: { get: () => BORG_DEF, enumerable: true, configurable: true }, BORG_TRIM: { get: () => BORG_TRIM, enumerable: true, configurable: true } });
const BORG_PIES = ["16'", "5⅓'", "8'", "4'", "2⅔'", "2'", "1⅗'", "1⅓'", "1'"];
const BORG_VIB = ['V1', 'V2', 'V3', 'C1', 'C2', 'C3'];
const BORG_VIB_MOTOR = [0, 2, 4, 1, 3, 5];          // el orden del mando del motor: V1 C1 V2 C2 V3 C3
/* [clave, clase, índice en el motor, mín, máx, valor de partida, paso].
   Clases: 'd' tirador (control), 'b' conmutador (control: 127 o 0), 'k' continuo
   (control: 0…127), 'v' vibrato, 'r' velocidad del altavoz (los dos mandos dan
   uno), 'g' de construcción, 't' del teclado. */
const BORG_P = [];
['u', 'l'].forEach((m, j) => BORG_PIES.forEach((_, i) => BORG_P.push([m + (i + 1), 'd', j * 9 + i, 0, 8, m === 'u' ? [8, 8, 8, 0, 0, 0, 0, 0, 0][i] : [0, 0, 8, 0, 8, 0, 0, 0, 0][i], 1])));
BORG_P.push(['p1', 'd', 18, 0, 8, 8, 1], ['p3', 'd', 20, 0, 8, 4, 1],
  ['perc', 'b', 27, 0, 1, 0, 1], ['pv', 'b', 28, 0, 1, 0, 1], ['pd', 'b', 29, 0, 1, 1, 1], ['ph', 'b', 30, 0, 1, 1, 1],
  ['vib', 'v', 31, 0, 5, 5, 1], ['vu', 'b', 32, 0, 1, 0, 1], ['vl', 'b', 33, 0, 1, 0, 1],
  ['od', 'b', 34, 0, 1, 0, 1], ['odc', 'k', 35, 0, 1, 0.5, 0], ['odi', 'k', 36, 0, 1, 0.35, 0], ['odo', 'k', 37, 0, 1, 0.5, 0],
  ['rev', 'k', 38, 0, 1, 0.1, 0], ['les', 'r', 39, 0, 2, 1, 1], ['tam', 'r', 39, 0, 3, 0, 1], ['exp', 'k', 40, 0, 1, 1, 0],
  ['afi', 'g', 0, 430, 450, 440, 0.1], ['clk', 'g', 1, 0, 1, 0.5, 0], ['clr', 'g', 2, 0, 1, 0.25, 0], ['xt', 'g', 5, 0, 0.1, 0.01, 0.001],
  ['pfa', 'g', 8, 0.1, 10, 1, 0.01], ['psl', 'g', 9, 0.1, 10, 4, 0.01],
  ['hsl', 'g', 12, 10, 100, 40.32, 0.01], ['hfa', 'g', 13, 200, 600, 423.36, 0.01], ['hac', 'g', 14, 0.01, 5, 0.161, 0.001], ['hde', 'g', 15, 0.01, 5, 0.321, 0.001],
  ['dsl', 'g', 16, 10, 100, 36, 0.01], ['dfa', 'g', 17, 200, 600, 357.3, 0.01], ['dac', 'g', 18, 0.01, 10, 4.127, 0.001], ['dde', 'g', 19, 0.01, 10, 1.371, 0.001],
  ['hlv', 'g', 20, 0, 1, 0.7, 0], ['hlk', 'g', 21, 0, 1, 0.15, 0], ['mic', 'g', 22, 9, 100, 42, 1], ['byp', 'g', 25, 0, 1, 0, 1], ['vhz', 'g', 26, 4, 10, 7.25, 0.01],
  ['man', 't', -1, 0, 2, 0, 1], ['dvi', 't', -1, 0, 96, 0, 1], ['dvp', 't', -1, 0, 60, 0, 1]);
const BORG_IDX = {}; BORG_P.forEach((r, i) => { BORG_IDX[r[0]] = i; });
const BORG_DEF = {}; BORG_P.forEach(r => { BORG_DEF[r[0]] = r[5]; });
const borgPct = v => Math.round(v * 100) + ' %';
const borgNota = v => +v <= 0 ? '—' : noteName(Math.round(+v));
const borgRpm = v => (+v).toFixed(1) + ' rpm';
const borgS = v => (+v < 1 ? Math.round(+v * 1000) + ' ms' : (+v).toFixed(2) + ' s');
/* [nombre, corto, sección, rótulo o conmutador]. */
const BORG_UI = {
  p1: ["Pedales · 16'", "16'", 'PEDALES', v => String(Math.round(v))], p3: ["Pedales · 8'", "8'", 'PEDALES', v => String(Math.round(v))],
  perc: ['Percusión', null, 'PERCUSIÓN', ['PERCUSIÓN', 'PERCUSIÓN']], pv: ['Percusión suave', null, 'PERCUSIÓN', ['NORMAL', 'SUAVE']],
  pd: ['Percusión rápida', null, 'PERCUSIÓN', ['LENTA', 'RÁPIDA']], ph: ['Armónico de la percusión', null, 'PERCUSIÓN', ['2.º', '3.º']],
  vib: ['Vibrato y coro', null, 'VIBRATO', BORG_VIB], vu: ['Vibrato en el superior', null, 'VIBRATO', ['SUPERIOR', 'SUPERIOR']],
  vl: ['Vibrato en el inferior', null, 'VIBRATO', ['INFERIOR', 'INFERIOR']],
  od: ['Saturación', null, 'PREVIO', ['SATURACIÓN', 'SATURACIÓN']], odi: ['Saturación · Entrada', 'Entrada', 'PREVIO', borgPct],
  odc: ['Saturación · Carácter', 'Carácter', 'PREVIO', borgPct], odo: ['Saturación · Salida', 'Salida', 'PREVIO', borgPct],
  rev: ['Reverb', null, 'SALIDA', borgPct], exp: ['Expresión', null, 'SALIDA', borgPct],
  les: ['Altavoz · Velocidad', null, 'ALTAVOZ', ['PARADO', 'LENTO', 'RÁPIDO']], tam: ['Altavoz · Tambor', null, 'ALTAVOZ', ['TAMBOR IGUAL', 'TAMBOR PARADO', 'TAMBOR LENTO', 'TAMBOR RÁPIDO']],
  byp: ['Sin altavoz', null, 'ALTAVOZ', ['SIN ALTAVOZ', 'SIN ALTAVOZ']], hlv: ['Altavoz · Nivel de la bocina', 'Bocina', 'ALTAVOZ', borgPct],
  hlk: ['Altavoz · Fuga de la bocina', 'Fuga', 'ALTAVOZ', borgPct], mic: ['Altavoz · Distancia de los micrófonos', 'Micros', 'ALTAVOZ', v => Math.round(v) + ' cm'],
  hsl: ['Bocina · Lenta', 'Lenta', 'ROTORES', borgRpm], hfa: ['Bocina · Rápida', 'Rápida', 'ROTORES', borgRpm],
  hac: ['Bocina · Aceleración', 'Acel.', 'ROTORES', borgS], hde: ['Bocina · Frenada', 'Frenada', 'ROTORES', borgS],
  dsl: ['Tambor · Lento', 'Lento', 'ROTORES', borgRpm], dfa: ['Tambor · Rápido', 'Rápido', 'ROTORES', borgRpm],
  dac: ['Tambor · Aceleración', 'Acel.', 'ROTORES', borgS], dde: ['Tambor · Frenada', 'Frenada', 'ROTORES', borgS],
  afi: ['Afinación', null, 'SALIDA', v => (+v).toFixed(1) + ' Hz'], clk: ['Chasquido al pulsar', 'Pulsar', 'RUEDAS', borgPct],
  clr: ['Chasquido al soltar', 'Soltar', 'RUEDAS', borgPct], xt: ['Diafonía', null, 'RUEDAS', v => (+v * 100).toFixed(1) + ' %'],
  pfa: ['Percusión · Caída rápida', 'Rápida', 'PERCUSIÓN', borgS], psl: ['Percusión · Caída lenta', 'Lenta', 'PERCUSIÓN', borgS],
  vhz: ['Vibrato · Velocidad', 'Velocidad', 'VIBRATO', v => (+v).toFixed(2) + ' Hz'],
  man: ['Manual', null, 'TECLADO', ['SUPERIOR', 'INFERIOR', 'PEDALES']], dvi: ['División del inferior', 'Inferior', 'TECLADO', borgNota],
  dvp: ['División de los pedales', 'Pedales', 'TECLADO', borgNota]
};
BORG_PIES.forEach((p, i) => {
  BORG_UI['u' + (i + 1)] = ['Superior · ' + p, p, 'SUPERIOR', v => String(Math.round(v))];
  BORG_UI['l' + (i + 1)] = ['Inferior · ' + p, p, 'INFERIOR', v => String(Math.round(v))];
});
/* Los destinos de la matriz de Borg. Los índices se guardan en los
   proyectos: lo nuevo, AL FINAL. Todos son de todo el órgano y mueven el
   mando desde donde lo deja el panel (el motor del worklet, BORG_MDI). */
const BORG_MDST = ['—', 'Expresión', 'Volumen', 'Saturación · Entrada', 'Saturación · Carácter', 'Saturación · Salida', 'Reverb', 'Altavoz rápido',
  ...BORG_PIES.map(p => 'Superior · ' + p), 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const BORG_MDST_GRUPOS = [['', [0]], ['Superior', [8, 9, 10, 11, 12, 13, 14, 15, 16]], ['Previo', [3, 4, 5]], ['Altavoz', [7]],
  ['LFOs', [17, 18, 19]], ['Salida', [1, 2, 6]]];
/* La ranura de fábrica: la rueda de modulación pone el altavoz rápido. */
const BORG_MDEF = { m1s: 6, m1d: 7, m1a: 1 };
function borgParams() {
  const l = BORG_P.map(([k, cl, , mn, mx, d, st]) => {
    const [n, corto, sec, r] = BORG_UI[k];
    const o = { k, n, min: mn, max: mx, d, sec };
    if (st) o.step = st;
    if (corto) o.corto = corto;
    if (Array.isArray(r)) { o.sw = r; o.step = 1; if (k === 'man' || k === 'les' || k === 'tam' || k === 'pv' || k === 'pd' || k === 'ph' || k === 'vib') o.sinApagado = 1; }
    else o.format = r;
    if (cl === 'g') o.rehace = 1;
    return o;
  });
  l.push({ k: 'gan', n: 'Nivel', min: -24, max: 24, d: 0, step: 0.1, u: ' dB', bipolar: 1, sec: 'SALIDA' },
    { k: 'bpm', n: 'BPM', min: 20, max: 300, d: 120, hidden: 1 });
  l.push(...mwParams(BORG_MDST, BORG_MDEF));
  return l;
}
let BORG_CORTOS = null;
function borgLayout(dev) {
  if (!BORG_CORTOS) { BORG_CORTOS = {}; borgParams().forEach(d => { if (d.corto) BORG_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => BORG_CORTOS[k] ? [k, BORG_CORTOS[k]] : k));
  return borgSecciones().map(x => x.cols ? Object.assign(x, { cols: c(x.cols) }) : x);
}
function borgSecciones() {
  const tir = (m, t) => ({ t, sinHueco: 1, propio: (dev, apply) => borgTiradores(dev, apply, BORG_PIES.map((_, i) => m + (i + 1)), BORG_PIES) });
  return [
    { t: 'REGISTRO', propio: borgRegistro, swMini: 1, sw: ['man'], cols: [['dvi', 'dvp']] },
    tir('u', 'SUPERIOR'), tir('l', 'INFERIOR'),
    { t: 'PEDALES', sinHueco: 1, propio: (dev, apply) => borgTiradores(dev, apply, ['p1', 'p3'], ["16'", "8'"]) },
    { t: 'PERCUSIÓN', sw: ['perc', 'pv', 'pd', 'ph'], swDer: 1, swCol: 1, swMini: 1, huecoArriba: 1, cols: [['pfa', 'psl']] },
    { t: 'VIBRATO', sw: ['vib', 'vu', 'vl'], swDer: 1, swCol: 1, swMini: 1, huecoArriba: 1, cols: [['vhz']] },
    { t: 'PREVIO', sw: ['od'], swMini: 1, swAlto: 1, cols: [['odi', 'odc', 'odo']] },
    { t: 'ALTAVOZ', sw: ['les', 'tam', 'byp'], swAparte: ['tam', 'byp'], swMini: 1, swAlto: 1, cols: [['hlv', 'hlk', 'mic']] },
    { t: 'ROTORES', cols: [['hsl', 'hfa'], ['hac', 'hde'], ['dsl', 'dfa'], ['dac', 'dde']] },
    { t: 'RUEDAS', cols: [['clk', 'clr'], ['xt']] },
    { t: 'SALIDA', cols: [['rev', 'exp'], ['afi', 'gan']] },
    ...mwSecciones(BORG_MDST_GRUPOS)
  ];
}
/* LOS TIRADORES: sin mandos redondos, sólo las barras, como en el órgano.
   Cada una cuelga de su ranura y sale tanto como vale, de 0 (dentro) a 8
   (fuera del todo), con sus marcas; se arrastra hacia abajo para sacarla y
   hacia arriba para meterla, o con la rueda del ratón, de uno en uno. Los
   colores de siempre: marrones los dos graves (16' y 5⅓'), negros los que
   no son octavas (2⅔', 1⅗', 1⅓') y blancos los demás. Los pedales, dos. */
function borgTiradores(dev, apply, claves, pies) {
  const n = claves.length, AN = 26, HU = 4, AL = 196, CAB = 16, PIE = 6;
  const W = n * AN + (n + 1) * HU, cv = el('canvas', 'lefovis borgtir');
  cv.width = W * 2; cv.height = AL * 2;
  cv.style.cssText = 'width:' + W + 'px;height:' + AL + 'px;display:block;margin:2px 0 0;touch-action:none;cursor:ns-resize';
  cv.title = T('Arrastra un tirador hacia abajo para sacarlo y hacia arriba para meterlo; con la rueda, de uno en uno');
  const paso = (AL - CAB - PIE - 18) / 8;
  const color = p => p === "16'" || p === "5⅓'" ? ['#7a4a2a', '#f1e6da'] : p === "2⅔'" || p === "1⅗'" || p === "1⅓'" ? ['#1d1d1d', '#e8e2d4'] : ['#ece6d8', '#2a2a2a'];
  const val = k => Math.max(0, Math.min(8, Math.round(+dev.params[k] || 0)));
  const poner = (k, v) => { v = Math.max(0, Math.min(8, Math.round(v))); if (v === val(k)) return; dev.params[k] = v; apply(k, v); pinta(true); };
  let ant = '';
  const pinta = forzar => {
    if (!cv.isConnected && !forzar) return;
    const clave = claves.map(val).join('') + (TEMA.n0 || '');
    if (clave === ant && !forzar) return;
    ant = clave;
    const g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, AL);
    g.font = '9px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const x = HU + i * (AN + HU), v = val(claves[i]), [fondo, tinta] = color(pies[i]);
      g.fillStyle = TEMA['ink-dim'] || '#999'; g.fillText(pies[i], x + AN / 2, CAB / 2);
      g.fillStyle = TEMA.n2 || '#333'; g.fillRect(x + AN / 2 - 2, CAB, 4, AL - CAB - PIE);
      const h = 14 + v * paso;
      g.fillStyle = fondo; g.fillRect(x, CAB, AN, h);
      g.strokeStyle = pantFam('borg'); g.lineWidth = 1; g.strokeRect(x + 0.5, CAB + 0.5, AN - 1, h - 1);
      g.fillStyle = tinta;
      for (let k = 1; k <= v; k++) { const y = CAB + 10 + k * paso - paso / 2; g.fillRect(x + 4, y + paso / 2, AN - 8, 1); g.fillText(String(k), x + AN / 2, y); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 3, CAB + h - 8, AN - 6, 5);
    }
  };
  const cual = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left; const i = Math.floor((x - HU / 2) / (AN + HU)); return i >= 0 && i < n ? i : -1; };
  let arr = null;
  cv.addEventListener('pointerdown', e => {
    const i = cual(e); if (i < 0) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    H.push(); arr = { i, y: e.clientY, v: val(claves[i]) };
  });
  cv.addEventListener('pointermove', e => { if (arr) poner(claves[arr.i], arr.v + (e.clientY - arr.y) / paso); });
  const fin = () => { arr = null; };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', e => {
    const i = cual(e); if (i < 0) return;
    e.preventDefault(); H.push(); poner(claves[i], val(claves[i]) + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  if (typeof PANEL_DRAW !== 'undefined') PANEL_DRAW.push(pinta);
  requestAnimationFrame(() => pinta(true));
  return cv;
}

/* EL REGISTRO: cargar y guardar .pgm. */
function borgRegistro(dev, apply) {
  /* Los dos botones, uno debajo del otro y del mismo ancho. */
  const bar = el('div', 'swbar col');
  const bC = el('button', 'sw', 'CARGAR .PGM');
  bC.title = T('Un archivo de registros .pgm de setBfree: se elige el registro');
  bC.onclick = () => borgCargar(dev, apply, bC);
  const bG = el('button', 'sw', 'GUARDAR .PGM');
  bG.title = T('Guarda el registro que suena como .pgm');
  bG.onclick = () => dl(new Blob([borgEscribirPgm([{ n: dev.presetNombre || 'Borg', p: dev.params }])], { type: 'text/plain' }), (presetArchivo(dev.presetNombre || 'Borg') || 'borg') + '.pgm');
  bar.append(bC, bG);
  return bar;
}
function borgPonerRegistro(dev, apply, p) {
  H.push();
  for (const k in p) { dev.params[k] = p[k]; apply(k, p[k]); }
  if (typeof renderChain === 'function') renderChain();
}
function borgCargar(dev, apply, btn) {
  const i = el('input'); i.type = 'file'; i.accept = '.pgm,.PGM,.txt,text/plain';
  i.onchange = async () => {
    const f = i.files && i.files[0]; if (!f) return;
    let l = [];
    try { l = borgLeerPgm(await f.text()); } catch (e) { l = []; }
    if (!l.length) { toast(T('Ese archivo no tiene registros de setBfree')); return; }
    if (l.length === 1) { borgPonerRegistro(dev, apply, l[0].p); return; }
    const items = l.map(o => [o.num + ' · ' + (o.n || '—'), () => borgPonerRegistro(dev, apply, o.p), null, null, true]);
    items.unshift([T('Añadir los registros a mis presets'), () => borgAPresets(l, f.name)], null);
    menuBajoBoton(btn, items);
  };
  i.click();
}
async function borgAPresets(l, archivo) {
  if (PRE.estado !== 'abierta' && !(await presetReabrir())) return;
  if (PRE.estado !== 'abierta') return;
  const vistos = new Set(); let n = 0;
  for (const o of l) {
    let nombre = o.n || 'Registro'; let k = 2;
    while (vistos.has(nombre)) nombre = (o.n || 'Registro') + ' (' + (k++) + ')';
    vistos.add(nombre);
    try { await presetEscribir({ dawnpreset: PRESET_FORMATO, dawning: DAWNING_FORMATO, tipo: 'borg', nombre, cat: 'Órganos', params: o.p }); n++; } catch (e) { globalThis.calla?.(e) }
  }
  await presetLeer();
  toast(T('{n} registros de {x} en tus presets').replace('{n}', n).replace('{x}', String(archivo || '').replace(/\.pgm$/i, '')));
}
/* Un .pgm: los registros `n { clave=valor, … }`, con comentarios `#`. Sólo
   cambia lo que el registro dice; lo demás, como en el órgano de partida (un
   registro de sólo percusión, en setBfree, se suma al que suena: aquí sale
   sobre el registro de partida). */
function borgLeerPgm(tx) {
  const s = String(tx).replace(/#[^\n]*/g, ''), l = [];
  const re = /(\d+)\s*\{([^}]*)\}/g; let m;
  while ((m = re.exec(s))) {
    const p = {}, kv = {}, cuerpo = m[2];
    const r2 = /([a-z]+)\s*=\s*("([^"]*)"|[^,\s}]+)/gi; let a;
    while ((a = r2.exec(cuerpo))) kv[a[1].toLowerCase()] = a[3] != null ? a[3] : a[2];
    const bar = (v, pre, n) => { const d = String(v).replace(/[^0-8]/g, ''); if (d.length >= n) for (let i = 0; i < n; i++) p[pre[i]] = +d[i]; };
    if (kv.drawbars && kv.drawbars !== 'random') bar(kv.drawbars, ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9'], 9);
    if (kv.drawbarslower) bar(kv.drawbarslower, ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'], 9);
    if (kv.drawbarspedals) { const d = String(kv.drawbarspedals).replace(/[^0-8]/g, ''); if (d.length >= 3) { p.p1 = +d[0]; p.p3 = +d[2]; } }
    const si = v => /^(on|yes|1|true)$/i.test(String(v));
    if (kv.perc != null) p.perc = si(kv.perc) ? 1 : 0;
    if (kv.percvol != null) p.pv = /soft/i.test(kv.percvol) ? 1 : 0;
    if (kv.percspeed != null) p.pd = /fast/i.test(kv.percspeed) ? 1 : 0;
    if (kv.percharm != null) p.ph = /3/.test(kv.percharm) ? 1 : 0;
    if (kv.vibrato != null) { const k = BORG_VIB.indexOf(String(kv.vibrato).toUpperCase()); if (k >= 0) { p.vib = k; if (kv.vibratoupper == null) p.vu = 1; } }
    if (kv.vibratoupper != null) p.vu = si(kv.vibratoupper) ? 1 : 0;
    if (kv.vibratolower != null) p.vl = si(kv.vibratolower) ? 1 : 0;
    if (kv.overdrive != null) p.od = si(kv.overdrive) ? 1 : 0;
    if (kv.rotaryspeed != null) { const r = String(kv.rotaryspeed).toLowerCase(); p.les = /trem|fast/.test(r) ? 2 : /stop|off/.test(r) ? 0 : 1; p.tam = 0; }
    if (kv.reverbmix != null && isFinite(+kv.reverbmix)) p.rev = Math.max(0, Math.min(1, +kv.reverbmix));
    if (kv.keysplitlower != null && isFinite(+kv.keysplitlower)) p.dvi = Math.max(0, Math.min(96, +kv.keysplitlower | 0));
    if (kv.keysplitpedals != null && isFinite(+kv.keysplitpedals)) p.dvp = Math.max(0, Math.min(60, +kv.keysplitpedals | 0));
    if (!Object.keys(p).length) continue;
    l.push({ num: +m[1], n: kv.name || ('Registro ' + m[1]), p: Object.assign({}, BORG_DEF, p) });
  }
  return l;
}
function borgEscribirPgm(l) {
  const d = (p, pre) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => Math.round(+p[pre + i] || 0)).join('').replace(/^(..)(....)(...)$/, '$1 $2 $3');
  return '# Registros de Borg (DAWning), en el formato .pgm de setBfree\n' + l.map((o, k) => {
    const p = o.p, sw = v => +v > 0.5 ? 'on' : 'off';
    return (k + 1) + ' { name="' + String(o.n || 'Borg').replace(/"/g, "'") + '",\n    drawbars="' + d(p, 'u') + '", drawbarslower="' + d(p, 'l') + '", drawbarspedals="' +
      Math.round(+p.p1 || 0) + '0 ' + Math.round(+p.p3 || 0) + '000 000",\n    perc=' + sw(p.perc) + ', percvol=' + (+p.pv > 0.5 ? 'soft' : 'normal') + ', percspeed=' + (+p.pd > 0.5 ? 'fast' : 'slow') +
      ', percharm=' + (+p.ph > 0.5 ? '3rd' : '2nd') + ',\n    vibrato=' + BORG_VIB[Math.round(+p.vib || 0)].toLowerCase() + ', vibratoupper=' + sw(p.vu) + ', vibratolower=' + sw(p.vl) +
      ', overdrive=' + sw(p.od) + ', rotaryspeed=' + ['stop', 'chorale', 'tremolo'][Math.round(+p.les || 0)] + ', reverbmix=' + (+p.rev || 0).toFixed(2) +
      (+p.dvi > 0 ? ', keysplitlower=' + Math.round(+p.dvi) : '') + (+p.dvp > 0 ? ', keysplitpedals=' + Math.round(+p.dvp) : '') + ' }\n';
  }).join('');
}
/* Del panel al motor: un mando de tiempo real da [índice, 0…127]; uno de
   construcción, [índice, valor]. */
function borgCtl(k, v, p) {
  const r = BORG_P[BORG_IDX[k]]; if (!r) return null;
  const [, cl, i] = r; v = +v || 0;
  if (cl === 'd') return [i, 127 - Math.round(Math.max(0, Math.min(8, Math.round(v))) * 127 / 8)];
  if (cl === 'b') return [i, k === 'ph' ? (v > 0.5 ? 0 : 127) : (v > 0.5 ? 127 : 0)];
  if (cl === 'k') return [i, Math.round(Math.max(0, Math.min(1, v)) * 127)];
  if (cl === 'v') return [i, BORG_VIB_MOTOR[Math.max(0, Math.min(5, Math.round(v)))] * 23 + 1];
  if (cl === 'r') {
    const h = Math.max(0, Math.min(2, Math.round(+p.les || 0))), t = Math.round(+p.tam || 0), d = t > 0 ? t - 1 : h;
    /* las nueve posiciones del motor: bocina × tambor, de parado (0) a rápido (2) */
    return [i, (h * 3 + d) * 15];
  }
  return null;
}
const BORG_TRIM = 0.25;

/* Las notas de la guía para cada mando de Borg, en los tres idiomas: los
   tiradores de cada manual y las ranuras de la matriz se escriben solos. */
function borgNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const G = {
    man: ['Qué manual tocan las notas: el superior, el inferior o los pedales.', 'Which manual the notes play: upper, lower or pedals.', 'Quin manual toquen les notes: el superior, l\'inferior o els pedals.'],
    dvi: ['Con el manual superior, las notas por debajo de esta van al inferior: dos manuales en un teclado. Con —, no hay división.', 'With the upper manual, notes below this one go to the lower: two manuals on one keyboard. With —, no split.', 'Amb el manual superior, les notes per sota d\'aquesta van a l\'inferior: dos manuals en un teclat. Amb —, no hi ha divisió.'],
    dvp: ['Con el manual superior, las notas por debajo de esta van a los pedales. Con —, no hay división.', 'With the upper manual, notes below this one go to the pedals. With —, no split.', 'Amb el manual superior, les notes per sota d\'aquesta van als pedals. Amb —, no hi ha divisió.'],
    p1: ["Tirador de 16' de los pedales, de 0 a 8.", "Pedals 16' drawbar, 0 to 8.", "Tirador de 16' dels pedals, de 0 a 8."],
    p3: ["Tirador de 8' de los pedales, de 0 a 8.", "Pedals 8' drawbar, 0 to 8.", "Tirador de 8' dels pedals, de 0 a 8."],
    perc: ['La percusión: un armónico que suena al pulsar y se apaga solo, en el manual superior. Sólo vuelve a sonar cuando se sueltan todas las teclas.', 'Percussion: a harmonic that sounds on the keystroke and dies away, on the upper manual. It only sounds again once every key is released.', 'La percussió: un harmònic que sona en prémer i s\'apaga sol, al manual superior. Només torna a sonar quan es deixen anar totes les tecles.'],
    pv: ['La percusión más baja (SUAVE) o fuerte (NORMAL). Con NORMAL, el resto del registro baja un poco.', 'Percussion softer (SOFT) or loud (NORMAL). With NORMAL, the rest of the registration drops a little.', 'La percussió més baixa (SUAU) o forta (NORMAL). Amb NORMAL, la resta del registre baixa una mica.'],
    pd: ['La caída de la percusión: rápida o lenta.', 'Percussion decay: fast or slow.', 'La caiguda de la percussió: ràpida o lenta.'],
    ph: ['El armónico de la percusión: el segundo (una octava sobre la nota) o el tercero (una octava y una quinta).', 'Percussion harmonic: the second (an octave above the note) or the third (an octave and a fifth).', 'L\'harmònic de la percussió: el segon (una octava sobre la nota) o el tercer (una octava i una quinta).'],
    pfa: ['Lo que tarda en apagarse la percusión rápida.', 'How long fast percussion takes to die away.', 'El que triga a apagar-se la percussió ràpida.'],
    psl: ['Lo que tarda en apagarse la percusión lenta.', 'How long slow percussion takes to die away.', 'El que triga a apagar-se la percussió lenta.'],
    vib: ['El vibrato de exploración: V1 a V3 sólo mueven el tono, de menos a más; C1 a C3 lo mezclan con el sonido sin mover, un coro.', 'Scanner vibrato: V1 to V3 only move the pitch, from less to more; C1 to C3 mix it with the unmoved sound, a chorus.', 'El vibrato d\'exploració: V1 a V3 només mouen el to, de menys a més; C1 a C3 el barregen amb el so sense moure, un cor.'],
    vu: ['El vibrato en el manual superior.', 'Vibrato on the upper manual.', 'El vibrato al manual superior.'],
    vl: ['El vibrato en el manual inferior (y los pedales).', 'Vibrato on the lower manual (and pedals).', 'El vibrato al manual inferior (i els pedals).'],
    vhz: ['La velocidad del vibrato de exploración.', 'Scanner vibrato rate.', 'La velocitat del vibrato d\'exploració.'],
    od: ['La saturación del previo de válvulas.', 'Tube preamp overdrive.', 'La saturació del previ de vàlvules.'],
    odi: ['Cuánto entra en el previo: más, más saturación.', 'How hard the preamp is driven: more, more overdrive.', 'Quant entra al previ: més, més saturació.'],
    odc: ['El carácter de la saturación, de suave a áspero.', 'Overdrive character, from smooth to rough.', 'El caràcter de la saturació, de suau a aspre.'],
    odo: ['El nivel a la salida del previo.', 'Level out of the preamp.', 'El nivell a la sortida del previ.'],
    les: ['El altavoz giratorio: parado, lento (coral) o rápido (trémolo). La bocina y el tambor aceleran y frenan cada uno a su ritmo.', 'Rotary speaker: stopped, slow (chorale) or fast (tremolo). Horn and drum each speed up and slow down at their own pace.', 'L\'altaveu giratori: parat, lent (coral) o ràpid (tremolo). La botzina i el tambor acceleren i frenen cadascun al seu ritme.'],
    tam: ['El tambor, como la bocina o por su cuenta: parado, lento o rápido.', 'The drum, same as the horn or on its own: stopped, slow or fast.', 'El tambor, com la botzina o pel seu compte: parat, lent o ràpid.'],
    byp: ['Sin altavoz giratorio: el órgano sale directo, con el previo y la reverb.', 'No rotary speaker: the organ comes out direct, with preamp and reverb.', 'Sense altaveu giratori: l\'orgue surt directe, amb el previ i la reverb.'],
    hlv: ['Cuánto suena la bocina (los agudos) frente al tambor (los graves).', 'How loud the horn (treble) is against the drum (bass).', 'Quant sona la botzina (els aguts) davant del tambor (els greus).'],
    hlk: ['Lo que se escapa de la bocina sin girar.', 'How much of the horn leaks out without rotating.', 'El que s\'escapa de la botzina sense girar.'],
    mic: ['La distancia de los micrófonos al altavoz: cerca, más movimiento; lejos, más suave.', 'Microphone distance from the speaker: close, more movement; far, smoother.', 'La distància dels micròfons a l\'altaveu: a prop, més moviment; lluny, més suau.'],
    hsl: ['Las vueltas por minuto de la bocina en lento.', 'Horn revolutions per minute at slow.', 'Les voltes per minut de la botzina en lent.'],
    hfa: ['Las vueltas por minuto de la bocina en rápido.', 'Horn revolutions per minute at fast.', 'Les voltes per minut de la botzina en ràpid.'],
    hac: ['Lo que tarda la bocina en acelerar.', 'How long the horn takes to speed up.', 'El que triga la botzina a accelerar.'],
    hde: ['Lo que tarda la bocina en frenar.', 'How long the horn takes to slow down.', 'El que triga la botzina a frenar.'],
    dsl: ['Las vueltas por minuto del tambor en lento.', 'Drum revolutions per minute at slow.', 'Les voltes per minut del tambor en lent.'],
    dfa: ['Las vueltas por minuto del tambor en rápido.', 'Drum revolutions per minute at fast.', 'Les voltes per minut del tambor en ràpid.'],
    dac: ['Lo que tarda el tambor en acelerar: pesa más que la bocina, tarda más.', 'How long the drum takes to speed up: heavier than the horn, it takes longer.', 'El que triga el tambor a accelerar: pesa més que la botzina, triga més.'],
    dde: ['Lo que tarda el tambor en frenar.', 'How long the drum takes to slow down.', 'El que triga el tambor a frenar.'],
    clk: ['El chasquido de los contactos al pulsar una tecla.', 'Key contact click on press.', 'L\'espetec dels contactes en prémer una tecla.'],
    clr: ['El chasquido de los contactos al soltar.', 'Key contact click on release.', 'L\'espetec dels contactes en deixar anar.'],
    xt: ['La diafonía: un poco de las ruedas vecinas se cuela en cada nota, como en un órgano viejo.', 'Crosstalk: a little of the neighbouring wheels leaks into each note, as in an old organ.', 'La diafonia: una mica de les rodes veïnes s\'esmuny a cada nota, com en un orgue vell.'],
    rev: ['La reverb de muelles, de seca a húmeda.', 'Spring reverb, dry to wet.', 'La reverb de molles, de seca a humida.'],
    exp: ['El pedal de expresión, el volumen del órgano. La expresión (CC 11) lo multiplica.', 'The expression pedal, the organ volume. Expression (CC 11) multiplies it.', 'El pedal d\'expressió, el volum de l\'orgue. L\'expressió (CC 11) el multiplica.'],
    afi: ['La afinación del La, en hercios.', 'Tuning of A, in hertz.', 'L\'afinació del La, en hertzs.'],
    gan: ['Nivel de salida en decibelios. Los registros de fábrica lo traen puesto para sonar a −20 LUFS.', 'Output level in decibels. Factory registrations set it so they sound at −20 LUFS.', 'Nivell de sortida en decibels. Els registres de fàbrica el porten posat per sonar a −20 LUFS.']
  };
  const r = {};
  for (const k in G) r[k] = G[k][i];
  const T = [["Tirador de § del manual superior, de 0 (dentro) a 8 (fuera del todo).", "Upper manual § drawbar, from 0 (in) to 8 (fully out).", "Tirador de § del manual superior, de 0 (dins) a 8 (fora del tot)."],
    ["Tirador de § del manual inferior, de 0 a 8.", "Lower manual § drawbar, 0 to 8.", "Tirador de § del manual inferior, de 0 a 8."]];
  BORG_PIES.forEach((p, j) => { r['u' + (j + 1)] = T[0][i].replace('§', p); r['l' + (j + 1)] = T[1][i].replace('§', p); });
  return Object.assign(r, mwNotasGuia(lg));
}

})(); // ── fin de los nombres propios
