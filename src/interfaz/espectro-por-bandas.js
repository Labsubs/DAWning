/* ============================ ESPECTRO · EN DOCEAVOS DE OCTAVA ============================
   La segunda manera de mirar el espectro de Stripe, EQFour, EQLin, EQDyn y
   EQRes (24-dic-2026, Labsubs): la curva de DUSKing. La de siempre, DETALLE
   (`drawSpectrum`), enseña el bin más alto de cada punto y sirve para cazar una
   resonancia; ésta suma la potencia de cada doceavo de octava (`MEDIDA.reparte`,
   la misma cuenta que DUSKing) y sirve para juzgar el equilibrio: un tono a
   −12 dB se lee −12 en cualquier frecuencia y un ruido rosa sale recto.

   CÓMO SE MIRA ES DE LA VENTANA, no del dispositivo ni del proyecto, igual que
   en DUSKing: Stripe va en todos los canales, y una vista por dispositivo sería
   cambiarla cien veces. Se guarda en `dawning.espectro` y no toca los
   parámetros: ni deshacer, ni presets, ni proyectos se enteran.

   LOS DOS CANALES, CADA UNO CON SU ANALIZADOR: uno solo los suma antes de medir
   y lo que va en oposición desaparece. De ellos se leen las MUESTRAS y no el
   espectro: una sola FFT compleja (L + iR) da la potencia de los dos, cuando con
   el motor nativo cada lectura del espectro es otra FFT en la página.
   Se crean la primera vez que alguien los mira, como los de `stripAnalyser`. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { ESPBANDAS: { get: () => ESPBANDAS, enumerable: true, configurable: true } });
const RITMOS = [['Rápida', 0.12], ['Normal', 0.4], ['Lenta', 2.5]], CUESTAS = [0, 1.5, 3];
const AJ = { vista: 0, ritmo: 1, cuesta: 0 };
try {
  const g = JSON.parse(localStorage.getItem('dawning.espectro') || '{}');
  if (g.vista === 1) AJ.vista = 1;
  if (RITMOS[g.ritmo]) AJ.ritmo = g.ritmo;
  if (CUESTAS.includes(g.cuesta)) AJ.cuesta = g.cuesta;
} catch (e) { globalThis.calla?.(e); }
function ajustar(k, v) {
  AJ[k] = v;
  try { localStorage.setItem('dawning.espectro', JSON.stringify(AJ)); } catch (e) { globalThis.calla?.(e); }
}

/* ---- la medida ---- */
let T0 = null;                                          // los búferes de trabajo, de todos
function trabajo(N) {
  if (T0 && T0.N === N) return T0;
  const F = n => new Float64Array(n);
  /* Un seno a fondo de escala en los dos canales se lee 0 dB (`MEDIDA.SENO`). */
  T0 = { N, l: new Float32Array(N), r: new Float32Array(N), re: F(N), im: F(N), pot: F(N / 2), sum: F(N / 2 + 1), ban: F(MEDIDA.FRECS.length),
    v: Float64Array.from({ length: N }, (_, i) => 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N)) };
  return T0;
}
/* El par de analizadores de una toma del dispositivo: `_bandasPost` o `_bandasPre`. */
function par(b, pre) {
  const clave = pre ? '_bandasPre' : '_bandasPost', fuente = pre ? b._in : b.node;
  if (b[clave]) return b[clave];
  if (!fuente || !ctx) return null;
  try {
    /* Siempre dos canales: una entrada mono se reparte a los dos lados y no
       deja el derecho en silencio, que se leería 3 dB de menos. */
    const g = ctx.createGain(); g.channelCount = 2; g.channelCountMode = 'explicit';
    const sp = ctx.createChannelSplitter(2), an = [ctx.createAnalyser(), ctx.createAnalyser()];
    an.forEach((a, i) => { a.fftSize = ctx.sampleRate > 50000 ? 32768 : 16384; a.smoothingTimeConstant = 0; sp.connect(a, i); });
    g.connect(sp); fuente.connect(g);
    return (b[clave] = an);
  } catch (e) { globalThis.calla?.(e); return null; }
}
const NIVELES = new WeakMap();                          // dispositivo → { t, niv }
/* La potencia de cada banda con su balística, a lo sumo treinta veces por
   segundo aunque el visor se pinte a sesenta. */
function leer(dev, pre) {
  const b = asaVista(dev), an = b && par(b, pre); if (!an) return null;
  const n = MEDIDA.FRECS.length, ahora = performance.now();
  let q = NIVELES.get(dev); if (!q) NIVELES.set(dev, q = { t: 0, niv: new Float64Array(n) });
  if (ahora - q.t < 30) return q.niv;
  const dt = q.t ? Math.min(0.3, (ahora - q.t) / 1000) : 0; q.t = ahora;
  const N = an[0].fftSize, w = trabajo(N), esc = MEDIDA.SENO / N / N / 4;
  an[0].getFloatTimeDomainData(w.l); an[1].getFloatTimeDomainData(w.r);
  for (let i = 0; i < N; i++) { w.re[i] = w.l[i] * w.v[i]; w.im[i] = w.r[i] * w.v[i]; }
  fft(w.re, w.im, false);
  let hay = 0;
  for (let k = 1; k < N / 2; k++) { const j = N - k; hay += (w.pot[k] = (w.re[k] * w.re[k] + w.im[k] * w.im[k] + w.re[j] * w.re[j] + w.im[j] * w.im[j]) * esc); }
  MEDIDA.reparte(w.pot, ctx.sampleRate / N, MEDIDA.FRECS, MEDIDA.POR_OCTAVA, w.ban, w.sum);
  /* En silencio cae deprisa sea cual sea la velocidad: con la LENTA tardaría
     casi un minuto en vaciarse al parar. */
  const tau = RITMOS[AJ.ritmo][1], cae = 1 - Math.exp(-dt / (hay > 1e-9 ? tau : 0.1)), sube = 1 - Math.exp(-dt / (tau / (AJ.ritmo > 1 ? 1 : 6)));
  for (let i = 0; i < n; i++) { const v = w.ban[i]; q.niv[i] += (v - q.niv[i]) * (v > q.niv[i] ? sube : cae); }
  return q.niv;
}

/* ---- el dibujo ---- */
/* Una curva de `n` puntos rellena hasta `suelo`.
   `e`, los píxeles del lienzo por píxel de pantalla. El degradado empieza en lo
   más alto de la curva: desde el borde del visor, una señal floja no se rellena. */
function traza(g, n, X, Y, suelo, e, relleno, trazo) {
  let alto = suelo;
  g.save(); g.lineJoin = 'round';
  g.beginPath(); for (let i = 0; i < n; i++) { const y = Math.min(suelo + 9 * e, Y(i)); if (y < alto) alto = y; i ? g.lineTo(X(i), y) : g.moveTo(X(i), y); }
  g.globalAlpha = trazo; g.strokeStyle = TEMA.amberTx || TEMA.amber; g.lineWidth = 1.4 * e; g.stroke();
  g.lineTo(X(n - 1), suelo + 9 * e); g.lineTo(X(0), suelo + 9 * e); g.closePath();
  const gr = g.createLinearGradient(0, Math.max(0, Math.min(alto, suelo - 1)), 0, suelo); gr.addColorStop(0, TEMA.amber); gr.addColorStop(1, 'transparent');
  g.globalAlpha = relleno; g.fillStyle = gr; g.fill();
  g.restore();
}
const ESPBANDAS = {
  get vista() { return AJ.vista; },
  AJ, ajustar, leer,
  /* El fondo de un visor, en la escala de siempre: de −90 a 0 dBFS. `pre`, la
     entrada; si no se dice, lo que diga el ESPECTRO del dispositivo. */
  dibuja(g, dev, w, h, pre) {
    const modo = Math.round(+dev.params.spec || 0);
    if (pre === undefined) { if (!modo) return false; pre = modo === 2; }
    const niv = leer(dev, pre); if (!niv) return false;
    let mayor = 0; for (const v of niv) if (v > mayor) mayor = v;
    if (mayor < 1e-10) return false;                    // en silencio, nada
    const F = MEDIDA.FRECS, e = w / ((g.canvas && g.canvas.clientWidth) || w);
    traza(g, F.length, i => eqX(F[i], w), i => -(10 * Math.log10(niv[i] + 1e-15) + AJ.cuesta * Math.log2(F[i] / 1000)) / 90 * h, h, e, 0.5, 0.75);
    return true;
  },
  menu(e) {
    e.preventDefault(); e.stopPropagation();
    const m = (k, v, n) => [(AJ[k] === v ? '● ' : '   ') + n, () => ajustar(k, v)], coma = x => IDIOMA === 'en' ? String(x) : String(x).replace('.', ',');
    menu(e, [T('Vista del espectro'), m('vista', 0, T('Detalle')), m('vista', 1, T('Doceavos de octava')),
      /* La velocidad y la cuesta son de la vista nueva: en la otra no hacen nada. */
      ...(AJ.vista ? ['-', T('Velocidad del medidor'), ...RITMOS.map(([n], i) => m('ritmo', i, T(n))),
        '-', T('Cuesta'), ...CUESTAS.map(x => m('cuesta', x, x ? T('{x} dB por octava').replace('{x}', coma(x)) : T('Ninguna')))] : [])]);
  },
  /* El botón de la vista, en la esquina de abajo a la izquierda del visor, y el
     menú con el botón derecho. `caja` es el padre del lienzo. El rótulo y el
     estar a la vista se ponen al día con el panel: lo que se elige en un
     dispositivo vale para todos, y sin espectro no hay nada que elegir. */
  poner(caja, cv, dev) {
    const b = el('button', 'espvista'); b.type = 'button';
    caja.classList.add('conespvista');
    b.title = T('Cómo se ve el espectro, en todos los efectos: DETALLE, para cazar una resonancia; 1/12 OCT, para juzgar el equilibrio. Botón derecho: velocidad y cuesta');
    b.onpointerdown = e => e.stopPropagation();
    b.onclick = () => { ajustar('vista', AJ.vista ? 0 : 1); alDia(); };
    b.oncontextmenu = cv.oncontextmenu = ESPBANDAS.menu;
    let antes = '';
    const siempre = !DEVICES[dev.type].p.some(d => d.k === 'spec');
    const alDia = () => {
      const si = siempre || Math.round(+dev.params.spec || 0) > 0, f = (si ? 1 : 0) + '|' + AJ.vista;
      if (f === antes) return; antes = f;
      b.hidden = !si; b.textContent = AJ.vista ? T('1/12 OCT') : T('DETALLE'); b.classList.toggle('on', !!AJ.vista);
    };
    alDia(); PANEL_DRAW.push(alDia); caja.append(b);
    return caja;
  }
};

/* Lo que ya tenía clave se queda como está. */
Object.entries({
  'Vista del espectro': ['Spectrum view', 'Vista de l\'espectre'], 'Detalle': ['Detail', 'Detall'], 'DETALLE': ['DETAIL', 'DETALL'],
  'Doceavos de octava': ['Twelfths of an octave', 'Dotzens d\'octava'], '1/12 OCT': ['1/12 OCT', '1/12 OCT'],
  'Velocidad del medidor': ['Meter speed', 'Velocitat del mesurador'], 'Rápida': ['Fast', 'Ràpida'], 'Normal': ['Normal', 'Normal'], 'Lenta': ['Slow', 'Lenta'],
  'Cuesta': ['Slope', 'Pendent'], 'Ninguna': ['None', 'Cap'], '{x} dB por octava': ['{x} dB per octave', '{x} dB per octava'],
  'Cómo se ve el espectro, en todos los efectos: DETALLE, para cazar una resonancia; 1/12 OCT, para juzgar el equilibrio. Botón derecho: velocidad y cuesta':
    ['How the spectrum is shown, in every effect: DETAIL, to hunt a resonance; 1/12 OCT, to judge the balance. Right-click: speed and slope',
      'Com es veu l\'espectre, a tots els efectes: DETALL, per caçar una ressonància; 1/12 OCT, per jutjar l\'equilibri. Botó dret: velocitat i pendent']
}).forEach(([k, [en, ca]]) => { if (!(k in EN)) EN[k] = en; if (!(k in CATALA)) CATALA[k] = ca; });
})(); // ── fin de los nombres propios
