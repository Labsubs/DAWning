/* ============================================================================
   PADSONIQ · el sonido, el panel y las tablas
   El algoritmo PADsynth de ZynAddSubFX (Nasca Octavian Paul, 2002-2005,
   github.com/zynaddsubfx/zynaddsubfx, src/Params/PADnoteParameters.cpp;
   GPL-2.0 o posterior), portado a JavaScript: cada armónico se ensancha con
   un PERFIL (la forma de su campana), un ANCHO DE BANDA que crece con la
   frecuencia y una POSICIÓN que puede alejarlo de la serie armónica; todo
   eso se escribe como un espectro largo con fases al azar y una sola IFFT da
   una tabla que se repite sin que se note. Se hacen varias tablas por
   octava (la CALIDAD) y cada nota lee la más cercana. Lo de ZynAddSubFX que
   aquí no está: su OscilGen (los armónicos salen de una forma, el brillo, los
   pares y su número) y su resonancia.
   Las tablas se calculan aquí, en la página, con la frecuencia del contexto
   (un cambio de los mandos de generación las rehace, a los 200 ms del último),
   y viajan al worklet (PADSONIQ · EL MOTOR); se guardan en una caché por
   mandos, así que dos Padsoniq iguales comparten las suyas.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { padsIfftReal, padsClave, padsCalcular, padsTablasLuego, padsDibArm, padsDibPerfil, padsDefecto, padsNotasGuia });
Object.defineProperties(globalThis, { PADS_BWS: { get: () => PADS_BWS, enumerable: true, configurable: true }, INSTS: { get: () => INSTS, enumerable: true, configurable: true } });
const PADS_FORMAS = ['SENO', 'SIERRA', 'CUADRADA', 'TRIÁNGULO', 'PULSO', 'ÓRGANO'];
/* [clave, nombre, corto, sección, mín, máx, valor de partida, paso, unidad o rótulos, genera] */
const PADS_P = [
  ['fo', 'Forma', null, 'ARMÓNICOS', 0, 5, 1, 1, PADS_FORMAS, 1], ['arm', 'Armónicos', null, 'ARMÓNICOS', 1, 64, 32, 1, '', 1],
  ['bri', 'Brillo', null, 'ARMÓNICOS', -1, 1, 0, 0, 'b', 1], ['par', 'Pares', null, 'ARMÓNICOS', 0, 1, 1, 0, '%', 1],
  ['pw', 'Ancho del pulso', 'Pulso', 'ARMÓNICOS', 0.02, 0.5, 0.25, 0, '%', 1],
  ['pt', 'Perfil · Forma', null, 'PERFIL', 0, 2, 0, 1, ['GAUSS', 'CUADRADO', 'DOBLE EXP.'], 1],
  ['pb', 'Perfil · Ancho de la base', 'Base', 'PERFIL', 0, 127, 80, 1, '', 1], ['pa', 'Perfil · Anchura', 'Anchura', 'PERFIL', 0, 127, 127, 1, '', 1],
  ['pm', 'Perfil · Multiplicador', 'Mult.', 'PERFIL', 0, 127, 0, 1, '', 1],
  ['mp', 'Perfil · Modulación', 'Modul.', 'PERFIL', 0, 127, 0, 1, '', 1], ['mf', 'Perfil · Frecuencia de la modulación', 'Frec.', 'PERFIL', 0, 127, 30, 1, '', 1],
  ['at', 'Perfil · Envolvente', null, 'PERFIL', 0, 3, 0, 1, ['SIN ENVOLVENTE', 'GAUSS', 'SENO', 'PLANA'], 1],
  ['am', 'Perfil · Cómo se aplica', null, 'PERFIL', 0, 3, 0, 1, ['SUMA', 'MULTIPLICA', 'DIVIDE 1', 'DIVIDE 2'], 1],
  ['a1', 'Perfil · Ancho de la envolvente', 'Env. ancho', 'PERFIL', 0, 127, 80, 1, '', 1], ['a2', 'Perfil · Mezcla de la envolvente', 'Env. mezcla', 'PERFIL', 0, 127, 64, 1, '', 1],
  ['oh', 'Perfil · Mitad', null, 'PERFIL', 0, 2, 0, 1, ['ENTERO', 'MITAD ALTA', 'MITAD BAJA'], 1], ['asc', 'Perfil · Autoescala', null, 'PERFIL', 0, 1, 1, 1, ['AUTOESCALA', 'AUTOESCALA'], 1],
  ['md', 'Modo', null, 'ANCHO DE BANDA', 0, 2, 0, 1, ['ANCHO DE BANDA', 'DISCRETO', 'CONTINUO'], 1],
  ['bw', 'Ancho de banda', 'Ancho', 'ANCHO DE BANDA', 0, 1000, 500, 1, 'ct', 1],
  ['bws', 'Escala del ancho', null, 'ANCHO DE BANDA', 0, 7, 0, 1, ['NORMAL', 'IGUAL', '× 1/4', '× 1/2', '× 3/4', '× 1,5', '× 2', '× −1/2'], 1],
  ['ht', 'Posición · Tipo', null, 'POSICIÓN', 0, 7, 0, 1, ['ARMÓNICA', 'ESTIRA ARRIBA', 'ENCOGE ARRIBA', 'POTENCIA', 'MULTIPLICA', 'ONDULA', 'CAMBIA', 'DESPLAZA'], 1],
  ['h1', 'Posición · Cantidad', 'Cantidad', 'POSICIÓN', 0, 255, 0, 1, '', 1], ['h2', 'Posición · Umbral', 'Umbral', 'POSICIÓN', 0, 255, 0, 1, '', 1],
  ['h3', 'Posición · Hacia la serie', 'A la serie', 'POSICIÓN', 0, 255, 0, 1, '', 1],
  ['tam', 'Tamaño de las tablas', 'Tamaño', 'CALIDAD', 0, 6, 3, 1, ['16 k', '32 k', '64 k', '128 k', '256 k', '512 k', '1 M'], 1],
  ['soc', 'Tablas por octava', 'Por octava', 'CALIDAD', 0, 6, 2, 1, ['½', '1', '2', '3', '4', '6', '12'], 1],
  ['oc', 'Octavas', null, 'CALIDAD', 0, 7, 3, 1, '+1', 1], ['bn', 'Nota de la primera tabla', 'Base', 'CALIDAD', 0, 7, 4, 1, ['C2', 'G2', 'C3', 'G3', 'C4', 'G4', 'C5', 'G5'], 1],
  ['sem', 'Semilla', null, 'CALIDAD', 0, 999, 1, 1, '', 1],
  ['est', 'Estéreo', null, 'VOZ', 0, 1, 1, 1, ['ESTÉREO', 'ESTÉREO'], 0],
  ['trn', 'Transposición', 'Transp.', 'VOZ', -24, 24, 0, 1, 'st', 0], ['afi', 'Afinación', null, 'VOZ', -100, 100, 0, 0, 'ct', 0],
  ['por', 'Portamento', 'Portam.', 'VOZ', 0, 2, 0, 0, 's', 0], ['pbr', 'Rango de inflexión', 'Infl.', 'VOZ', 0, 24, 2, 1, 'st', 0],
  ['aa', 'Amplitud · Ataque', 'Ataque', 'AMPLITUD', 0.001, 10, 0.3, 0, 's', 0], ['ad', 'Amplitud · Caída', 'Caída', 'AMPLITUD', 0.001, 10, 1, 0, 's', 0],
  ['as', 'Amplitud · Sostenido', 'Sosten.', 'AMPLITUD', 0, 1, 1, 0, '%', 0], ['ar', 'Amplitud · Relajación', 'Relaj.', 'AMPLITUD', 0.005, 15, 1.5, 0, 's', 0],
  ['av', 'Amplitud · Velocidad', 'Velocidad', 'AMPLITUD', 0, 1, 0.5, 0, '%', 0],
  ['ft', 'Filtro · Tipo', null, 'FILTRO', 0, 3, 0, 1, ['SIN FILTRO', 'PASO BAJO', 'PASO BANDA', 'PASO ALTO'], 0],
  ['fc', 'Corte', null, 'FILTRO', 20, 20000, 6000, 0, 'Hz', 0], ['fq', 'Resonancia', null, 'FILTRO', 0, 1, 0.1, 0, '%', 0],
  ['fk', 'Seguimiento del teclado', 'Teclado', 'FILTRO', 0, 1, 0.5, 0, '%', 0], ['fe', 'Envolvente al corte', 'Env.', 'FILTRO', -1, 1, 0, 0, 'oct', 0],
  ['fv', 'Velocidad al corte', 'Vel.', 'FILTRO', 0, 1, 0, 0, '%', 0],
  ['fa', 'Filtro · Ataque', 'Ataque', 'ENV. FILTRO', 0.001, 10, 0.5, 0, 's', 0], ['fd', 'Filtro · Caída', 'Caída', 'ENV. FILTRO', 0.001, 10, 2, 0, 's', 0],
  ['fs', 'Filtro · Sostenido', 'Sosten.', 'ENV. FILTRO', 0, 1, 0.5, 0, '%', 0], ['fr', 'Filtro · Relajación', 'Relaj.', 'ENV. FILTRO', 0.005, 15, 1.5, 0, 's', 0]
];
const PADS_IDX = {}; PADS_P.forEach((r, i) => { PADS_IDX[r[0]] = i; });
const PADS_GEN = PADS_P.filter(r => r[9]).map(r => r[0]);
/* Los destinos de la matriz (por voz). Los índices se guardan en los
   proyectos: lo nuevo, AL FINAL. */
const PADS_MDST = ['—', 'Tono', 'Volumen', 'Panorama', 'Corte', 'Resonancia', 'Envolvente al corte', 'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
const PADS_MDST_GRUPOS = [['', [0]], ['Voz', [1, 2, 3]], ['Filtro', [4, 5, 6]], ['LFOs', [7, 8, 9]]];
/* La ranura de fábrica: la rueda de modulación abre el filtro. */
const PADS_MDEF = { m1s: 6, m1d: 4, m1a: 0.5 };
let PADS_DEF = null;
function padsFormato(r) {
  const u = r[8];
  if (u === '%') return v => Math.round(v * 100) + ' %';
  if (u === 'b') return v => (v > 0 ? '+' : '') + Math.round(v * 100);
  if (u === 's') return v => (+v < 1 ? Math.round(+v * 1000) + ' ms' : (+v).toFixed(2) + ' s');
  if (u === 'Hz') return v => (+v >= 1000 ? (+v / 1000).toFixed(1) + ' kHz' : Math.round(+v) + ' Hz');
  if (u === 'ct') return v => (r[0] === 'bw' ? Math.round(padsAnchoCt(+v)) : Math.round(+v)) + ' ct';
  if (u === 'st') return v => Math.round(+v) + ' st';
  if (u === 'oct') return v => (v > 0 ? '+' : '') + (+v * 6).toFixed(1) + ' oct';
  if (u === '+1') return v => String(Math.round(+v) + 1);
  return v => String(Math.round(+v));
}
function padsParams() {
  const l = PADS_P.map(r => {
    const [k, n, corto, sec, mn, mx, d, st, u, gen] = r;
    const o = { k, n, min: mn, max: mx, d, sec };
    if (st) o.step = st;
    if (corto) o.corto = corto;
    if (Array.isArray(u)) { o.sw = u; o.step = 1; if (k !== 'asc' && k !== 'est') o.sinApagado = 1; }
    else o.format = padsFormato(r);
    if (k === 'fc' || k === 'aa' || k === 'ad' || k === 'ar' || k === 'fa' || k === 'fd' || k === 'fr') o.log = 1;
    if (k === 'bri' || k === 'fe' || k === 'afi' || k === 'trn') o.bipolar = 1;
    if (gen) o.rehace = 1;
    return o;
  });
  l.push({ k: 'gan', n: 'Nivel', min: -24, max: 24, d: 0, step: 0.1, u: ' dB', bipolar: 1, sec: 'SALIDA' },
    { k: 'bpm', n: 'BPM', min: 20, max: 300, d: 120, hidden: 1 });
  l.push(...mwParams(PADS_MDST, PADS_MDEF));
  return l;
}
let PADS_CORTOS = null;
function padsLayout(dev) {
  if (!PADS_CORTOS) { PADS_CORTOS = {}; padsParams().forEach(d => { if (d.corto) PADS_CORTOS[d.k] = d.corto; }); }
  const c = s => s.map(col => col.map(k => PADS_CORTOS[k] ? [k, PADS_CORTOS[k]] : k));
  return padsSecciones().map(x => x.cols ? Object.assign(x, { cols: c(x.cols) }) : x);
}
function padsSecciones() {
  return [
    { t: 'ARMÓNICOS', sw: ['fo'], swMini: 1, swRejilla: 3, cols: [['arm', 'bri'], ['par', 'pw']], visor: { w: 120, h: 40, dib: 'padsa' } },
    { t: 'PERFIL', sw: ['pt', 'at', 'am', 'oh', 'asc'], swMini: 1, swRejilla: 3, cols: [['pb', 'pa'], ['pm', 'mp'], ['mf', 'a1'], ['a2']], visor: { w: 150, h: 26, dib: 'padsp' } },
    { t: 'ANCHO DE BANDA', sw: ['md', 'bws'], swMini: 1, swAlto: 1, cols: [['bw']] },
    { t: 'POSICIÓN', sw: ['ht'], swMini: 1, swAlto: 1, swRejilla: 2, cols: [['h1', 'h2'], ['h3']] },
    { t: 'CALIDAD', sw: ['tam', 'soc', 'bn'], swMini: 1, swAlto: 1, cols: [['oc', 'sem']] },
    { t: 'VOZ', sw: ['est'], swMini: 1, swAlto: 1, cols: [['trn', 'afi'], ['por', 'pbr']] },
    { t: 'AMPLITUD', cols: [['aa', 'ad'], ['as', 'ar'], ['av']] },
    { t: 'FILTRO', sw: ['ft'], swMini: 1, swAlto: 1, swRejilla: 2, cols: [['fc', 'fq'], ['fk', 'fe'], ['fv']] },
    { t: 'ENV. FILTRO', cols: [['fa', 'fd'], ['fs', 'fr']] },
    { t: 'SALIDA', cols: [['gan']] },
    ...mwSecciones(PADS_MDST_GRUPOS)
  ];
}
/* ---- PADsynth: lo de PADnoteParameters.cpp, cuenta por cuenta ---- */
function padsAnchoCt(bw) { return Math.pow(10, Math.pow(bw / 1000, 1.1) * 4) * 0.25; }
/* getprofile: el perfil de un armónico, `size` puntos; devuelve el ancho
   percibido (para la autoescala) o 0,5. */
function padsPerfil(p, size) {
  const smp = new Float32Array(size), ss = 16, f32 = Math.fround;
  const basepar = Math.pow(2, (1 - p.pb / 127) * 12);
  const freqmult = Math.floor(Math.pow(2, p.pm / 127 * 5) + 0.000001);
  const modfreq = Math.floor(Math.pow(2, p.mf / 127 * 5) + 0.000001);
  const modpar1 = Math.pow(p.mp / 127, 4) * 5 / Math.sqrt(modfreq);
  const amppar1 = Math.pow(2, Math.pow(p.a1 / 127, 2) * 10) - 0.999;
  const amppar2 = (1 - p.a2 / 127) * 0.998 + 0.001;
  const width = Math.pow(150 / (p.pa + 22), 2);
  for (let i = 0; i < size * ss; i++) {
    let makezero = false, x = i / (size * ss), origx = x;
    x = (x - 0.5) * width + 0.5;
    if (x < 0) { x = 0; makezero = true; } else if (x > 1) { x = 1; makezero = true; }
    if (p.oh === 1) x = x * 0.5 + 0.5; else if (p.oh === 2) x = x * 0.5;
    const xb = x;
    x *= freqmult;
    x += Math.sin(xb * 3.1415926 * modfreq) * modpar1;
    x = ((x + 1000) % 1) * 2 - 1;
    let f;
    if (p.pt === 1) f = Math.exp(-(x * x) * basepar) < 0.4 ? 0 : 1;
    else if (p.pt === 2) f = Math.exp(-Math.abs(x) * Math.sqrt(basepar));
    else f = Math.exp(-(x * x) * basepar);
    if (makezero) f = 0;
    let amp = 1; origx = origx * 2 - 1;
    if (p.at === 1) amp = Math.exp(-(origx * origx) * 10 * amppar1);
    else if (p.at === 2) amp = 0.5 * (1 + Math.cos(3.1415926 * origx * Math.sqrt(amppar1 * 4 + 1)));
    else if (p.at === 3) amp = 1 / (Math.pow(origx * (amppar1 * 2 + 0.8), 14) + 1);
    let fin = f;
    if (p.at !== 0) {
      if (p.am === 0) fin = amp * (1 - amppar2) + fin * amppar2;
      else if (p.am === 1) fin *= amp * (1 - amppar2) + amppar2;
      else if (p.am === 2) fin = fin / (amp + Math.pow(amppar2, 4) * 20 + 0.0001);
      else fin = amp / (fin + Math.pow(amppar2, 4) * 20 + 0.0001);
    }
    smp[(i / ss) | 0] += fin / ss;
  }
  let max = 0;
  for (let i = 0; i < size; i++) { if (smp[i] < 0) smp[i] = 0; if (smp[i] > max) max = smp[i]; }
  if (max < 0.00001) max = 1;
  for (let i = 0; i < size; i++) smp[i] /= max;
  if (!p.asc) return { smp, bwadj: 0.5 };
  let sum = 0, i;
  for (i = 0; i < size / 2 - 2; i++) { sum += smp[i] * smp[i] + smp[size - i - 1] * smp[size - i - 1]; if (sum >= 4) break; }
  return { smp, bwadj: 1 - 2 * i / size };
}
/* getNhr: dónde cae el armónico n (1, 2, 3…). */
function padsNhr(p, n) {
  let r = 1;
  const par1 = Math.pow(10, -(1 - p.h1 / 255) * 3), par2 = p.h2 / 255, n0 = n - 1;
  let tmp, th;
  switch (p.ht) {
    case 1: th = ((par2 * par2 * 100) | 0) + 1; r = n < th ? n : 1 + n0 + (n0 - th + 1) * par1 * 8; break;
    case 2: th = ((par2 * par2 * 100) | 0) + 1; r = n < th ? n : 1 + n0 - (n0 - th + 1) * par1 * 0.9; break;
    case 3: tmp = par1 * 100 + 1; r = Math.pow(n0 / tmp, 1 - par2 * 0.8) * tmp + 1; break;
    case 4: r = n0 * (1 - par1) + Math.pow(n0 * 0.1, par2 * 3 + 1) * par1 * 10 + 1; break;
    case 5: r = n0 + Math.sin(n0 * par2 * par2 * Math.PI * 0.999) * Math.sqrt(par1) * 2 + 1; break;
    case 6: tmp = Math.pow(par2 * 2, 2) + 0.1; r = n0 * Math.pow(1 + par1 * Math.pow(n0 * 0.8, tmp), tmp) + 1; break;
    case 7: r = (n + p.h1 / 255) / (p.h1 / 255 + 1); break;
    default: r = n;
  }
  const par3 = p.h3 / 255, ir = Math.floor(r + 0.5);
  return ir + (1 - par3) * (r - ir);
}
/* Los armónicos de la forma (lo que en ZynAddSubFX da su OscilGen): 1…128,
   normalizados a 1 el mayor. */
function padsArmonicos(p) {
  const h = new Float32Array(128), N = Math.max(1, Math.min(64, Math.round(p.arm)));
  for (let n = 1; n <= N; n++) {
    let a;
    switch (p.fo) {
      case 0: a = n === 1 ? 1 : 0; break;
      case 2: a = n % 2 ? 1 / n : 0; break;
      case 3: a = n % 2 ? 1 / (n * n) : 0; break;
      case 4: a = Math.abs(Math.sin(n * Math.PI * p.pw)) / n; break;
      case 5: a = [1, 2, 3, 4, 6, 8].includes(n) ? 1 / Math.sqrt(n) : 0; break;
      default: a = 1 / n;
    }
    if (n % 2 === 0) a *= p.par;
    a *= Math.pow(n, p.bri * 1.5);
    h[n - 1] = a;
  }
  let m = 0; for (const v of h) m = Math.max(m, v);
  if (m > 0) for (let i = 0; i < 128; i++) h[i] /= m;
  return h;
}
const PADS_BWS = [1, 0, 0.25, 0.5, 0.75, 1.5, 2, -0.5];
/* generatespectrum_bandwidthMode y _otherModes. */
function padsEspectro(p, spec, size, basefreq, perf, sr, H) {
  spec.fill(0);
  const prof = perf.smp, psize = prof.length, power = PADS_BWS[p.bws] ?? 1, bwc = padsAnchoCt(p.bw);
  for (let nh = 1; nh < 128; nh++) {
    const rf = padsNhr(p, nh) * basefreq;
    if (rf > sr * 0.49999 || rf < 20) break;
    const amp = H[nh - 1];
    if (p.md === 0) {
      if (amp < 1e-4) continue;
      const bw = ((Math.pow(2, bwc / 1200) - 1) * basefreq / perf.bwadj) * Math.pow(rf / basefreq, power);
      const ibw = ((bw / (sr * 0.5) * size) | 0) + 1;
      if (ibw > psize) {
        const rap = Math.sqrt(psize / ibw), cf = ((rf / (sr * 0.5) * size) | 0) - (ibw >> 1);
        for (let i = 0; i < ibw; i++) { const src = (i * rap * rap) | 0, sp = i + cf; if (sp < 0) continue; if (sp >= size) break; spec[sp] += amp * prof[src] * rap; }
      } else {
        const rap = Math.sqrt(ibw / psize), ib = rf / (sr * 0.5) * size;
        for (let i = 0; i < psize; i++) {
          const fs = (i / psize - 0.5) * ibw + ib, sp = Math.floor(fs), fr = fs - sp;
          if (sp <= 0) continue; if (sp >= size - 1) break;
          spec[sp] += amp * prof[i] * rap * (1 - fr); spec[sp + 1] += amp * prof[i] * rap * fr;
        }
      }
    } else {
      const cf = (rf / (sr * 0.5) * size) | 0;
      if (cf < size) spec[cf] = amp + 1e-9;
    }
  }
  if (p.md === 2) {
    let old = 0;
    for (let k = 1; k < size; k++) if (spec[k] > 1e-10 || k === size - 1) {
      const d = k - old, v1 = spec[old], v2 = spec[k];
      for (let i = 0; i < d; i++) { const x = i / d; spec[old + i] = v1 * (1 - x) + v2 * x; }
      old = k;
    }
  }
}
/* Los giros de una FFT de n: cos y sin de 2πk/n, k < n/2 (se guardan). */
function padsGiros(n) {
  const G = padsGiros.c || (padsGiros.c = {});
  if (!G[n]) { const C = new Float64Array(n >> 1), S = new Float64Array(n >> 1); for (let k = 0; k < n >> 1; k++) { C[k] = Math.cos(2 * Math.PI * k / n); S[k] = Math.sin(2 * Math.PI * k / n); } G[n] = { C, S }; }
  return G[n];
}
/* Una FFT compleja inversa de base 2, en sitio (re, im: Float64Array de m);
   C y S son los giros de 2m (se leen de dos en dos). */
function padsFft(re, im, C, S) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, paso = 2 * n / len;
    for (let k = 0, w = 0; k < h; k++, w += paso) {
      const cr = C[w], ci = S[w];
      for (let a = k; a < n; a += len) {
        const b = a + h, vr = re[b] * cr - im[b] * ci, vi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - vr; im[b] = im[a] - vi; re[a] += vr; im[a] += vi;
      }
    }
  }
}
/* La IFFT de un espectro real de n puntos (Xr, Xi: 0…n/2) con una compleja
   de n/2: lo par en la parte real, lo impar en la imaginaria. La escala no
   importa (cada tabla se normaliza). */
function padsIfftReal(Xr, Xi, n) {
  const m = n >> 1, re = new Float64Array(m), im = new Float64Array(m), { C, S } = padsGiros(n);
  for (let k = 0; k < m; k++) {
    const ar = Xr[k], ai = Xi[k], br = Xr[m - k], bi = -Xi[m - k];
    const er = ar + br, ei = ai + bi, dr = ar - br, di = ai - bi;
    const c = C[k], s = S[k];
    const or = dr * c - di * s, oi = dr * s + di * c;
    re[k] = er - oi; im[k] = ei + or;
  }
  padsFft(re, im, C, S);
  const x = new Float64Array(n);
  for (let k = 0; k < m; k++) { x[2 * k] = re[k]; x[2 * k + 1] = im[k]; }
  return x;
}
/* El azar de las fases, con semilla: el mismo patch da las mismas tablas. */
function padsAzar(sem) { let s = (sem * 2654435761 + 12345) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const PADS_CACHE = new Map();
/* sampleGenerator: las tablas de un patch a la frecuencia `sr`.
   {n: tamaño, f: [frecuencia base de cada una], t: [Float32Array(n + 5)]} */
function padsClave(p0, sr) {
  const p = {}; PADS_GEN.forEach(k => { p[k] = +p0[k]; });
  ['fo', 'pt', 'at', 'am', 'oh', 'asc', 'md', 'bws', 'ht', 'tam', 'soc', 'oc', 'bn', 'sem'].forEach(k => { p[k] = Math.round(p[k]); });
  return { p, clave: sr + '|' + PADS_GEN.map(k => p[k]).join(',') };
}
function padsCalcular(p, sr) {
  const n = 1 << (p.tam + 14), half = n >> 1, perf = padsPerfil(p, 512), H = padsArmonicos(p);
  let bf = 65.406 * Math.pow(2, p.bn >> 1); if (p.bn % 2 === 1) bf *= 1.5;
  let smax = p.oc + 1, so = p.soc === 5 ? 6 : p.soc === 6 ? 12 : p.soc;
  if (so !== 0) smax *= so; else smax = (smax >> 1) + 1;
  smax = Math.max(1, Math.min(64, smax));
  const adj = []; for (let k = 0; k < smax; k++) adj.push((p.oc + 1) * k / smax);
  const spec = new Float32Array(half), Xr = new Float64Array(half + 1), Xi = new Float64Array(half + 1), rnd = padsAzar(p.sem), o = { n, f: [], t: [] };
  for (let k = 0; k < smax; k++) {
    const f = bf * Math.pow(2, adj[k] - adj[smax - 1] * 0.5);
    padsEspectro(p, spec, half, f, perf, sr, H);
    Xr.fill(0); Xi.fill(0);
    for (let i = 1; i < half; i++) { const a = spec[i], ph = rnd() * 2 * Math.PI; Xr[i] = a * Math.cos(ph); Xi[i] = a * Math.sin(ph); }
    const x = padsIfftReal(Xr, Xi, n);
    let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i];
    const g = e > 0 ? 0.25 / Math.sqrt(e / n) : 0, t = new Float32Array(n + 5);
    for (let i = 0; i < n; i++) t[i] = x[i] * g;
    for (let i = 0; i < 5; i++) t[n + i] = t[i];
    o.f.push(f); o.t.push(t);
  }
  return o;
}
function padsGuardar(clave, o) {
  PADS_CACHE.set(clave, o);
  while (PADS_CACHE.size > 6) PADS_CACHE.delete(PADS_CACHE.keys().next().value);
}
/* Las tablas, ya: de la caché o calculadas aquí (la exportación y las pruebas). */
function padsTablas(p0, sr) {
  const { p, clave } = padsClave(p0, sr);
  if (PADS_CACHE.has(clave)) { const c = PADS_CACHE.get(clave); PADS_CACHE.delete(clave); PADS_CACHE.set(clave, c); return c; }
  const o = padsCalcular(p, sr); padsGuardar(clave, o); return o;
}
/* Las tablas, sin parar la página: en un Worker (las mismas funciones), y
   `cb` cuando estén. Sin Worker, aquí mismo. */
let PADS_W = null, PADS_WN = 0;
const PADS_WCB = new Map();
function padsTablasLuego(p0, sr, cb) {
  const { p, clave } = padsClave(p0, sr);
  if (PADS_CACHE.has(clave)) { cb(PADS_CACHE.get(clave)); return; }
  if (!PADS_W) {
    try {
      const src = [padsAnchoCt, padsPerfil, padsNhr, padsArmonicos, padsEspectro, padsGiros, padsFft, padsIfftReal, padsAzar, padsCalcular].map(f => f.toString()).join('\n')
        + '\nconst PADS_BWS = ' + JSON.stringify(PADS_BWS) + ';\nonmessage = e => { const o = padsCalcular(e.data.p, e.data.sr); postMessage({ id: e.data.id, o }, o.t.map(t => t.buffer)); };';
      PADS_W = obreroDeTexto(src);
      if (typeof PADS_W.postMessage !== 'function') throw new Error('sin Worker');
      PADS_W.onmessage = e => { const f = PADS_WCB.get(e.data.id); PADS_WCB.delete(e.data.id); if (f) f(e.data.o); };
    } catch (e) { PADS_W = false; }
  }
  if (!PADS_W) { cb(padsTablas(p0, sr)); return; }
  const id = ++PADS_WN;
  PADS_WCB.set(id, o => { padsGuardar(clave, o); cb(o); });
  PADS_W.postMessage({ id, p, sr });
}
/* LOS DIBUJOS: los armónicos de la forma y el perfil de un armónico. */
function padsDibArm(g, cv, dev) {
  const W = cv.width, H = cv.height, p = Object.assign({}, padsDefecto(), dev.params);
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const h = padsArmonicos(p), n = 32, w = W / n;
  g.fillStyle = pantFam('padsoniq');
  for (let i = 0; i < n; i++) { const v = h[i]; if (v > 0) { const y = Math.max(1, (H - 4) * Math.pow(v, 0.5)); g.fillRect(i * w + 1, H - 2 - y, Math.max(1, w - 2), y); } }
}
function padsDibPerfil(g, cv, dev) {
  const W = cv.width, H = cv.height, p = Object.assign({}, padsDefecto(), dev.params);
  ['pt', 'at', 'am', 'oh', 'asc'].forEach(k => { p[k] = Math.round(+p[k]); });
  g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
  const s = padsPerfil(p, 128).smp;
  g.strokeStyle = pantFam('padsoniq'); g.lineWidth = 1.5; g.beginPath();
  for (let i = 0; i < 128; i++) { const x = i / 127 * (W - 4) + 2, y = H - 3 - s[i] * (H - 6); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
}
function padsDefecto() { if (!PADS_DEF) { PADS_DEF = {}; padsParams().forEach(d => { PADS_DEF[d.k] = d.d; }); } return PADS_DEF; }

/* Las notas de la guía para cada mando de Padsoniq, en los tres idiomas; las
   de la matriz se escriben solas. */
function padsNotasGuia(lg) {
  const i = lg === 'en' ? 1 : lg === 'ca' ? 2 : 0;
  const G = {
    fo: ['La forma de la que salen los armónicos: seno (sólo el primero), sierra (todos), cuadrada y triángulo (los impares), pulso (según su ancho) u órgano (unos pocos, como tiradores).', 'The shape the harmonics come from: sine (the first only), saw (all of them), square and triangle (odd ones), pulse (depending on its width) or organ (a few, like drawbars).', 'La forma de la qual surten els harmònics: sinus (només el primer), serra (tots), quadrada i triangle (els senars), pols (segons la seva amplada) o orgue (uns quants, com tiradors).'],
    arm: ['Cuántos armónicos se usan, de 1 a 64: menos, más oscuro.', 'How many harmonics are used, 1 to 64: fewer, darker.', 'Quants harmònics es fan servir, d\'1 a 64: menys, més fosc.'],
    bri: ['Inclina los armónicos: hacia arriba, más brillo; hacia abajo, más oscuro.', 'Tilts the harmonics: up, brighter; down, darker.', 'Inclina els harmònics: cap amunt, més brillantor; cap avall, més fosc.'],
    par: ['Cuánto suenan los armónicos pares: a cero, sólo los impares, un sonido hueco.', 'How loud the even harmonics are: at zero, odd ones only, a hollow sound.', 'Quant sonen els harmònics parells: a zero, només els senars, un so buit.'],
    pw: ['El ancho del pulso, con la forma PULSO: a la mitad, una cuadrada.', 'Pulse width, with the PULSE shape: at half, a square.', 'L\'amplada del pols, amb la forma POLS: a la meitat, una quadrada.'],
    pt: ['La forma de la campana de cada armónico: GAUSS (suave), CUADRADO (de golpe) o DOBLE EXP. (con punta y faldas largas).', 'The shape of each harmonic\'s bell: GAUSS (smooth), SQUARE (abrupt) or DOUBLE EXP. (a peak with long skirts).', 'La forma de la campana de cada harmònic: GAUSS (suau), QUADRAT (de cop) o DOBLE EXP. (amb punta i faldilles llargues).'],
    pb: ['El ancho de la base de la campana: más, cada armónico ocupa más.', 'Width of the bell\'s base: more, each harmonic takes more room.', 'L\'amplada de la base de la campana: més, cada harmònic ocupa més.'],
    pa: ['La anchura del perfil: menos, la campana se estrecha dentro de su sitio.', 'Profile width: less, the bell narrows inside its slot.', 'L\'amplada del perfil: menys, la campana s\'estreny dins del seu lloc.'],
    pm: ['Repite la campana dentro de cada armónico: varias puntas en lugar de una.', 'Repeats the bell inside each harmonic: several peaks instead of one.', 'Repeteix la campana dins de cada harmònic: diverses puntes en lloc d\'una.'],
    mp: ['Cuánto ondula el perfil: lo deforma con un seno.', 'How much the profile ripples: bends it with a sine.', 'Quant ondula el perfil: el deforma amb un sinus.'],
    mf: ['La frecuencia de esa ondulación.', 'Rate of that ripple.', 'La freqüència d\'aquesta ondulació.'],
    at: ['Una envolvente encima del perfil: GAUSS, SENO o PLANA, o ninguna.', 'An envelope over the profile: GAUSS, SINE or FLAT, or none.', 'Una envolupant damunt del perfil: GAUSS, SINUS o PLANA, o cap.'],
    am: ['Cómo se aplica esa envolvente: sumada, multiplicada o dividiendo (dos maneras, que dejan huecos).', 'How that envelope is applied: added, multiplied or dividing (two ways, which leave gaps).', 'Com s\'aplica aquesta envolupant: sumada, multiplicada o dividint (dues maneres, que deixen forats).'],
    a1: ['El ancho de la envolvente del perfil.', 'Width of the profile envelope.', 'L\'amplada de l\'envolupant del perfil.'],
    a2: ['Cuánto pesa la envolvente frente al perfil.', 'How much the envelope weighs against the profile.', 'Quant pesa l\'envolupant davant del perfil.'],
    oh: ['Usa sólo media campana: la alta o la baja. Cada armónico se tuerce hacia un lado.', 'Uses only half the bell: the upper or lower one. Each harmonic leans to one side.', 'Fa servir només mitja campana: l\'alta o la baixa. Cada harmònic es torça cap a un costat.'],
    asc: ['Con AUTOESCALA, el ancho de banda tiene en cuenta lo ancha que es la campana: el ancho se oye igual con perfiles distintos.', 'With AUTOSCALE, bandwidth takes the bell\'s width into account: the width sounds the same with different profiles.', 'Amb AUTOESCALA, l\'amplada de banda té en compte com n\'és d\'ampla la campana: l\'amplada sona igual amb perfils diferents.'],
    md: ['ANCHO DE BANDA ensancha cada armónico con su campana; DISCRETO los deja en una sola línea (un sonido quieto, de órgano); CONTINUO une las líneas en una rampa (ruido con forma).', 'BANDWIDTH widens each harmonic with its bell; DISCRETE leaves each on a single line (a still, organ-like sound); CONTINUOUS joins the lines into a ramp (shaped noise).', 'AMPLADA DE BANDA eixampla cada harmònic amb la seva campana; DISCRET els deixa en una sola línia (un so quiet, d\'orgue); CONTINU uneix les línies en una rampa (soroll amb forma).'],
    bw: ['El ancho de banda del primer armónico, en cents: poco, un sonido casi quieto; mucho, un coro y luego un ruido.', 'Bandwidth of the first harmonic, in cents: little, an almost still sound; a lot, a chorus and then a noise.', 'L\'amplada de banda del primer harmònic, en cents: poca, un so gairebé quiet; molta, un cor i després un soroll.'],
    bws: ['Cómo crece el ancho con la frecuencia: NORMAL (igual en cents en cada armónico, lo natural de un coro), IGUAL (igual en hercios) o más o menos que lo normal; × −1/2 hace los agudos más estrechos.', 'How the width grows with frequency: NORMAL (same in cents on every harmonic, the natural way of a choir), EQUAL (same in hertz) or more or less than normal; × −1/2 makes the highs narrower.', 'Com creix l\'amplada amb la freqüència: NORMAL (igual en cents a cada harmònic, el natural d\'un cor), IGUAL (igual en hertzs) o més o menys que el normal; × −1/2 fa els aguts més estrets.'],
    ht: ['Dónde caen los armónicos: en la serie armónica o apartados de ella (estirados, encogidos, potencias, ondulados, desplazados…): campanas, metales, inarmónicos.', 'Where the harmonics fall: on the harmonic series or away from it (stretched, shrunk, powers, rippled, shifted…): bells, metals, inharmonic sounds.', 'On cauen els harmònics: a la sèrie harmònica o apartats d\'ella (estirats, encongits, potències, ondulats, desplaçats…): campanes, metalls, inharmònics.'],
    h1: ['Cuánto se apartan los armónicos de la serie.', 'How far the harmonics move from the series.', 'Quant s\'aparten els harmònics de la sèrie.'],
    h2: ['El segundo parámetro de la posición: desde qué armónico empieza o con qué curva.', 'Second position parameter: from which harmonic it starts or with what curve.', 'El segon paràmetre de la posició: des de quin harmònic comença o amb quina corba.'],
    h3: ['Devuelve cada armónico hacia su sitio en la serie: al máximo, sólo se mueven de armónico en armónico.', 'Pulls each harmonic back towards its place in the series: at maximum, they only move from harmonic to harmonic.', 'Torna cada harmònic cap al seu lloc a la sèrie: al màxim, només es mouen d\'harmònic en harmònic.'],
    tam: ['El tamaño de cada tabla: más, más detalle en los graves y más memoria. Con 128 k a 48 kHz cada tabla dura casi tres segundos antes de repetirse.', 'Size of each table: larger, more detail in the lows and more memory. At 128 k and 48 kHz each table lasts almost three seconds before repeating.', 'La mida de cada taula: més, més detall als greus i més memòria. Amb 128 k a 48 kHz cada taula dura gairebé tres segons abans de repetir-se.'],
    soc: ['Cuántas tablas por octava: más, el ancho de banda va más igual de una nota a otra.', 'How many tables per octave: more, the bandwidth stays more even from one note to the next.', 'Quantes taules per octava: més, l\'amplada de banda va més igual d\'una nota a l\'altra.'],
    oc: ['Cuántas octavas cubren las tablas, desde la base.', 'How many octaves the tables cover, from the base.', 'Quantes octaves cobreixen les taules, des de la base.'],
    bn: ['La nota alrededor de la que se reparten las tablas.', 'The note the tables are spread around.', 'La nota al voltant de la qual es reparteixen les taules.'],
    sem: ['La semilla de las fases al azar: otra semilla, otra tabla con el mismo espectro.', 'Seed for the random phases: another seed, another table with the same spectrum.', 'La llavor de les fases a l\'atzar: una altra llavor, una altra taula amb el mateix espectre.'],
    est: ['Con ESTÉREO, el canal derecho lee la tabla en otro sitio: la misma nota, ancha. Sin él, mono.', 'With STEREO, the right channel reads the table at another point: the same note, wide. Without it, mono.', 'Amb ESTÈREO, el canal dret llegeix la taula en un altre lloc: la mateixa nota, ampla. Sense, mono.'],
    trn: ['Transposición en semitonos.', 'Transpose in semitones.', 'Transposició en semitons.'],
    afi: ['Afinación fina en cents.', 'Fine tuning in cents.', 'Afinació fina en cents.'],
    por: ['El portamento: lo que tarda una nota en llegar desde la anterior.', 'Portamento: how long a note takes to glide from the previous one.', 'El portamento: el que triga una nota a arribar des de l\'anterior.'],
    pbr: ['El rango de la rueda de inflexión, en semitonos (también el de la inflexión por nota).', 'Pitch bend range, in semitones (also for per-note bend).', 'El rang de la roda d\'inflexió, en semitons (també el de la inflexió per nota).'],
    aa: ['El ataque de la amplitud.', 'Amplitude attack.', 'L\'atac de l\'amplitud.'],
    ad: ['La caída de la amplitud hasta el sostenido.', 'Amplitude decay to sustain.', 'La caiguda de l\'amplitud fins al sostingut.'],
    as: ['El nivel de sostenido de la amplitud.', 'Amplitude sustain level.', 'El nivell de sostingut de l\'amplitud.'],
    ar: ['La relajación de la amplitud, al soltar.', 'Amplitude release, on letting go.', 'La relaxació de l\'amplitud, en deixar anar.'],
    av: ['Cuánto cambia el volumen con la velocidad.', 'How much the volume changes with velocity.', 'Quant canvia el volum amb la velocitat.'],
    ft: ['El filtro de cada voz: paso bajo, paso banda, paso alto o ninguno.', 'Each voice\'s filter: low-pass, band-pass, high-pass or none.', 'El filtre de cada veu: pas baix, pas banda, pas alt o cap.'],
    fc: ['La frecuencia de corte.', 'Cutoff frequency.', 'La freqüència de tall.'],
    fq: ['La resonancia del filtro.', 'Filter resonance.', 'La ressonància del filtre.'],
    fk: ['Cuánto sigue el corte a la nota: al 100 %, una octava por octava.', 'How much the cutoff follows the note: at 100 %, an octave per octave.', 'Quant segueix el tall la nota: al 100 %, una octava per octava.'],
    fe: ['Cuánto mueve la envolvente del filtro el corte, hacia arriba o hacia abajo, hasta seis octavas.', 'How far the filter envelope moves the cutoff, up or down, up to six octaves.', 'Quant mou l\'envolupant del filtre el tall, cap amunt o cap avall, fins a sis octaves.'],
    fv: ['Cuánto abre la velocidad el filtro, hasta cuatro octavas.', 'How far velocity opens the filter, up to four octaves.', 'Quant obre la velocitat el filtre, fins a quatre octaves.'],
    fa: ['El ataque de la envolvente del filtro.', 'Filter envelope attack.', 'L\'atac de l\'envolupant del filtre.'],
    fd: ['La caída de la envolvente del filtro.', 'Filter envelope decay.', 'La caiguda de l\'envolupant del filtre.'],
    fs: ['El sostenido de la envolvente del filtro.', 'Filter envelope sustain.', 'El sostingut de l\'envolupant del filtre.'],
    fr: ['La relajación de la envolvente del filtro.', 'Filter envelope release.', 'La relaxació de l\'envolupant del filtre.'],
    gan: ['Nivel de salida en decibelios. Los sonidos de fábrica lo traen puesto para sonar a −20 LUFS.', 'Output level in decibels. Factory sounds set it so they sound at −20 LUFS.', 'Nivell de sortida en decibels. Els sons de fàbrica el porten posat per sonar a −20 LUFS.']
  };
  const r = {};
  for (const k in G) r[k] = G[k][i];
  return Object.assign(r, mwNotasGuia(lg));
}

const INSTS = {
  raids: {
    resumen: 'Dos macro-osciladores inspirados en MI Braids',
    resumenEn: 'Two macro-oscillators inspired by MI Braids',
    n: 'Raids', custom: 1,
    p: [
      { k: 'mA', n: 'Modelo', min: 0, max: 28, d: 2, step: 1, sec: 'OSCA' },
      { k: 'octA', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'OSCA' },
      { k: 'semA', n: 'Semitonos', min: -12, max: 12, d: 0, step: 1, sec: 'OSCA' },
      { k: 'finA', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'OSCA' },
      { k: 'timA', n: 'Timbre', min: 0, max: 1, d: 0.5, sec: 'OSCA' },
      { k: 'colA', n: 'Color', min: 0, max: 1, d: 0.5, sec: 'OSCA' },
      { k: 'lvlA', n: 'Nivel', min: -60, max: 6, d: 0, u: ' dB', off: -60, sec: 'OSCA' },
      { k: 'mB', n: 'Modelo', min: 0, max: 28, d: 9, step: 1, sec: 'OSCB' },
      { k: 'octB', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'OSCB' },
      { k: 'semB', n: 'Semitonos', min: -12, max: 12, d: 0, step: 1, sec: 'OSCB' },
      { k: 'finB', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'OSCB' },
      { k: 'timB', n: 'Timbre', min: 0, max: 1, d: 0.5, sec: 'OSCB' },
      { k: 'colB', n: 'Color', min: 0, max: 1, d: 0.5, sec: 'OSCB' },
      { k: 'lvlB', n: 'Nivel', min: -60, max: 6, d: -60, u: ' dB', off: -60, sec: 'OSCB' },
      /* Los mismos cinco modelos que Modulor, SIN mando de empuje: aquí cada
         uno satura con lo suyo y nada más. Lo pidió así Lord Labsubs. */
      { k: 'fMod', n: 'Modelo', min: 0, max: 4, d: 0, step: 1, sw: FIL_MODELOS, sec: 'FILT' },
      { k: 'fType', n: 'Tipo', min: 0, max: 3, d: 0, step: 1, sw: ['PASO BAJO', 'PASO ALTO', 'PASO BANDA', 'DIRECTO'], sec: 'FILT' },
      { k: 'fCut', n: 'Corte', min: 30, max: 18000, d: 4000, u: ' Hz', log: 1, sec: 'FILT' },
      { k: 'fRes', n: 'Resonancia', min: 0.35, max: 14, d: 1.2, sec: 'FILT' },
      { k: 'fEnv', n: 'Env →', min: -1, max: 1, d: 0.4, sec: 'FILT' },
      { k: 'fKey', n: 'Seguim.', min: -1, max: 1, d: 0, sec: 'FILT' },
      { k: 'fA', n: 'Ataque', min: 0.001, max: 4, d: 0.004, u: ' s', log: 1, sec: 'ENVF' },
      { k: 'fD', n: 'Caída', min: 0.005, max: 8, d: 0.4, u: ' s', log: 1, sec: 'ENVF' },
      { k: 'fS', n: 'Sostenido', min: 0, max: 1, d: 0.3, sec: 'ENVF' },
      { k: 'fR', n: 'Release', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1, sec: 'ENVF' },
      { k: 'aA', n: 'Ataque', min: 0.001, max: 4, d: 0.004, u: ' s', log: 1, sec: 'ENVA' },
      { k: 'aD', n: 'Caída', min: 0.005, max: 8, d: 0.5, u: ' s', log: 1, sec: 'ENVA' },
      { k: 'aS', n: 'Sostenido', min: 0, max: 1, d: 0.75, sec: 'ENVA' },
      { k: 'aR', n: 'Release', min: 0.005, max: 8, d: 0.05, u: ' s', log: 1, sec: 'ENVA' },
      { k: 'l1s', n: 'Forma 1', min: 0, max: 4, d: 0, step: 1, sw: RAIDS_LFO, sec: 'LFO' },
      { k: 'l1r', n: 'Vel. 1', min: 0.02, max: 40, d: 2, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l1sy', n: 'Sinc 1', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l1dv', n: 'División 1', min: 0, max: 9, d: 4, step: 1, sw: RAIDS_DIV, sec: 'LFO' },
      { k: 'l2s', n: 'Forma 2', min: 0, max: 4, d: 3, step: 1, sw: RAIDS_LFO, sec: 'LFO' },
      { k: 'l2r', n: 'Vel. 2', min: 0.02, max: 40, d: 0.4, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l2sy', n: 'Sinc 2', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l2dv', n: 'División 2', min: 0, max: 9, d: 2, step: 1, sw: RAIDS_DIV, sec: 'LFO' },
      /* Tercer LFO. Por defecto va muy lento y triangular: el papel que suele
         quedar libre con dos es el de la deriva larga, la que hace que un patrón
         repetido no suene exactamente igual dos veces seguidas. */
      { k: 'l3s', n: 'Forma 3', min: 0, max: 4, d: 1, step: 1, sw: RAIDS_LFO, sec: 'LFO' },
      { k: 'l3r', n: 'Vel. 3', min: 0.02, max: 40, d: 0.12, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l3sy', n: 'Sinc 3', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l3dv', n: 'División 3', min: 0, max: 9, d: 1, step: 1, sw: RAIDS_DIV, sec: 'LFO' },
      { k: 'fxOn', n: 'WFX', min: 0, max: 1, d: 0, step: 1, sw: ['OFF', 'ON'], sec: 'FX' },
      { k: 'fxPos', n: 'Posición', min: 0, max: 2, d: 2, step: 1, sw: ['PRE VCF', 'PRE VCA', 'POST VCA'], sec: 'FX' },
      { k: 'fxAlg', n: 'Algoritmo', min: 0, max: 1, d: 0, sec: 'FX' },
      { k: 'fxTim', n: 'Timbre', min: 0, max: 1, d: 0.5, sec: 'FX' },
      { k: 'fxLv1', n: 'Nivel A', min: 0, max: 1, d: 0.6, sec: 'FX' },
      { k: 'fxLv2', n: 'Nivel B', min: 0, max: 1, d: 0.6, sec: 'FX' },
      { k: 'fxMix', n: 'Mezcla', min: 0, max: 1, d: 0, sec: 'FX' },
      { k: 'm1s', n: 'Origen 1', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm1d', n: 'Destino 1', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm1a', n: 'Cantidad 1', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(1, [0, 1, 6], 'MOD'),
      { k: 'm2s', n: 'Origen 2', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm2d', n: 'Destino 2', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm2a', n: 'Cantidad 2', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(2, [0, 1, 6], 'MOD'),
      { k: 'm3s', n: 'Origen 3', min: 0, max: 10, d: 1, step: 1, sec: 'MOD' },
      { k: 'm3d', n: 'Destino 3', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm3a', n: 'Cantidad 3', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(3, [0, 1, 6], 'MOD'),
      { k: 'm4s', n: 'Origen 4', min: 0, max: 10, d: 4, step: 1, sec: 'MOD' },
      { k: 'm4d', n: 'Destino 4', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm4a', n: 'Cantidad 4', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(4, [0, 1, 6], 'MOD'),
      /* CUATRO RANURAS MÁS, en una segunda sección a la derecha. Nacen con
         cantidad 0 y sin destino, o sea INERTES: `compilarMatriz` descarta
         toda ranura así, y `completarParams` las rellena al abrir, de modo
         que un proyecto guardado antes de hoy suena exactamente igual. */
      { k: 'm5s', n: 'Origen 5', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm5d', n: 'Destino 5', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm5a', n: 'Cantidad 5', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(5, [0, 1, 6], 'MOD'),
      { k: 'm6s', n: 'Origen 6', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm6d', n: 'Destino 6', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm6a', n: 'Cantidad 6', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(6, [0, 1, 6], 'MOD'),
      { k: 'm7s', n: 'Origen 7', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm7d', n: 'Destino 7', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm7a', n: 'Cantidad 7', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(7, [0, 1, 6], 'MOD'),
      { k: 'm8s', n: 'Origen 8', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm8d', n: 'Destino 8', min: 0, max: RAIDS_DST.length - 1, d: 0, step: 1, sec: 'MOD' },
      { k: 'm8a', n: 'Cantidad 8', min: -1, max: 1, d: 0, sec: 'MOD' },
      mtxMultParam(8, [0, 1, 6], 'MOD'),
      { k: 'mono', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['POLIFÓNICO', 'MONO'], sec: 'SAL' },
      { k: 'glide', n: 'Glide', min: 0, max: 1, d: 0, u: ' s', sec: 'SAL' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'SAL' },
      { k: 'vol', n: 'Volumen', min: -40, max: 6, d: -12, u: ' dB', sec: 'SAL' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'raids-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) { st[k] = v; node.port.postMessage({ t: 'p', k, v: +v }); },
        noteOn(t, pitch, vel) {
          const id = 'r' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  drammar: {
    resumen: 'Batería por pads: muestras o sonidos de otras cajas',
    resumenEn: 'Drum pads: samples or sounds from other drum machines',
    n: 'Drammar', custom: 1, fam: 'drum',
    p: [
      { k: 'pads', n: 'Pads', d: {}, hidden: 1 },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -5, u: ' dB' }],
    build(ctx) {
      const out = ctx.createGain(); out.gain.value = dbToGain(-5);
      const st = { pads: {} };
      let KIT = null, BUFS = null;
      const REV = new Map();               // caché de copias invertidas
      const live = new Map();              // clave → voz
      const groups = new Map();            // grupo de silenciado → voces vivas
      const RUTAS = new Map();             // nota → salida propia del pad (Drum Aux)

      const kit = () => (KIT || (KIT = drammarKit(ctx)));
      const padFor = note => st.pads[note] || (st.pads[note] = drammarPad(note));
      /* Capa de la automatización. Aquí `st.pads` ES el objeto del proyecto
         —el panel y el instrumento comparten la misma tabla—, así que escribir
         la automatización dentro ensuciaría el archivo y dejaría el mando
         mintiendo al parar. Los valores automatizados viven aparte y se aplican
         encima al disparar la nota. */
      const OVER = new Map();
      const padVivo = note => {
        const base = padFor(note), ov = OVER.get(note);
        if (!ov) return base;
        /* La copia lleva de vuelta el pad de verdad: el turno de las capas
           (`_rr`) se apunta ahí, y escribirlo en una copia que se tira en cada
           golpe habría dejado el round-robin siempre en la misma capa. */
        const c = Object.assign({}, base, ov);
        c._base = base;
        return c;
      };
      /* --- capas por pad ---
        `pd.src` era UNA muestra. Ahora puede haber varias en `pd.capas`, y se
        elige por velocidad —cada capa con su umbral— o por turnos, que es el
        round-robin de toda la vida: dos golpes seguidos no suenan idénticos, que
        es de lo que se quejan todos los samplers de batería que no lo tienen.
        `pd.src` se conserva como la capa 0, así que un proyecto viejo abre y
        suena igual sin convertir nada. */
      /* Los pads sintetizados: motores de otras cajas y la cadena de cada pad
         (ver DRAMMAR · LOS PADS SINTETIZADOS). */
      const SY = drSynCrear(ctx, nota => RUTAS.get(nota) || out, padVivo);
      const capasDe = pd => (pd.capas && pd.capas.length ? pd.capas : [{ src: pd.src, umbral: 0 }]);
      const capaPara = (pd, vel) => {
        const cs = capasDe(pd);
        if (cs.length === 1) return cs[0];
        if (Math.round(pd.rr || 0) > 0.5) {          // por turnos
          const base = pd._base || pd;
          base._rr = ((base._rr || 0) + 1) % cs.length;
          return cs[base._rr];
        }
        let elegida = cs[0];                         // por velocidad
        for (const c of cs) if (vel >= (c.umbral || 0)) elegida = c;
        return elegida;
      };
      const source = (pd, capa) => {
        const src = (capa && capa.src) || pd.src;
        if (!src || src.k === 'syn') return null;      // un pad sintetizado no tiene muestra
        const b = src.k === 'kit' ? kit()[src.id] : (BUFS ? clipDiscoInst(BUFS.get(src.id), src.id) : null);
        if (!b) return null;
        if (!pd.rev) return b;
        const key = src.k + ':' + src.id;
        if (REV.has(key)) return REV.get(key);
        const r = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
        for (let c = 0; c < b.numberOfChannels; c++) {
          const a = b.getChannelData(c), o = r.getChannelData(c);
          for (let i = 0; i < a.length; i++) o[i] = a[a.length - 1 - i];
        }
        REV.set(key, r); return r;
      };

      /* El choke, para un golpe de muestra y para uno sintetizado: calla las
         voces de muestra del grupo y los pads sintetizados del grupo. */
      const chokear = (t, pd, note) => {
        if (!pd.choke) return;
        const g = groups.get(pd.choke);
        if (g) g.forEach(v => {
          try {
            congelarEn(v.g.gain, t, v.fin);
            v.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
            v.s.stop(t + 0.02);
          } catch (e) { globalThis.calla?.(e) }
        });
        groups.set(pd.choke, new Set());
        SY.callarGrupo(t, Math.round(pd.choke), note);
      };
      return {
        out, st,
        setBuffers(m) { BUFS = m; },
        set(k, v) {
          st[k] = v;
          if (k === 'vol') { out.gain.value = dbToGain(v); RUTAS.forEach(g => { g.gain.value = out.gain.value; }); }
          if (k === 'pads') { REV.clear(); SY.sincronizar(v); }
        },
        padFor,
        /* Un pad a su propia salida, para una Drum Aux: sus voces se conectan
           ahí y no a `out`, con el volumen del instrumento. */
        padSalida(note) {
          note = Math.round(+note);
          let g = RUTAS.get(note);
          if (!g) { g = ctx.createGain(); g.gain.value = out.gain.value; RUTAS.set(note, g); SY.reruta(note, g); }
          return g;
        },
        sampleFor(note) { const pd = padFor(note); return source(pd, capasDe(pd)[0]); },
        preview(note) { const t = ctx.currentTime + 0.01; const key = this.noteOn(t, note, 110); if (key) this.noteOff(t + 0.5, key); },
        setPad(note, k, v) {
          let ov = OVER.get(note);
          if (!ov) OVER.set(note, ov = {});
          ov[k] = +v;
          SY.setPad(note, k, +v);         // los mandos del modelo viven en su motor
        },
        _syn: SY,
        noteOn(t, note, vel) {
          /* Se apunta ANTES de mirar si hay muestra: la luz dice que la nota
             llegó al pad, y un pad vacío que se enciende dice justo eso. */
          padGolpe(this, ctx, note, t, vel);
          const pd = padVivo(note);
          if (pd.src && pd.src.k === 'syn') { chokear(t, pd, note); return SY.golpe(t, note, vel, pd); }
          const capa = capaPara(pd, vel);
          const buf = source(pd, capa);
          if (!buf) return null;
          // 0..1 con la velocidad, que es lo que alimenta a filtro y tono
          const vn = clamp(vel / 127, 0, 1);

          // silenciado por grupo: el charles cerrado corta al abierto
          chokear(t, pd, note);

          const s2 = ctx.createBufferSource();
          s2.buffer = buf;
          /* La velocidad ya no toca sólo la amplitud. `vpit` la lleva al tono
             —un golpe fuerte tensa el parche— y `vcut` al corte del filtro, que
             es lo que hace que un golpe flojo suene además apagado y no sólo
             bajo. Los dos vienen a cero, así que sin tocarlos suena como antes. */
          const semis = (pd.pitch || 0) + (pd.fine || 0) / 100 + (pd.vpit || 0) * (vn - 0.75) * 2;
          s2.playbackRate.value = Math.pow(2, semis / 12);
          const g = ctx.createGain(), pan = ctx.createStereoPanner();
          pan.pan.value = pd.pan;
          let node = s2;
          const vcut = pd.vcut || 0;
          const corte = clamp((pd.cut || 20000) * Math.pow(2, vcut * (vn - 1) * 5), 20, 20000);
          /* El filtro se monta también cuando hay ENVOLVENTE aunque el corte
             esté arriba del todo: con cantidad negativa el golpe entra cerrado
             y abre, y sin nodo no habría nada que mover. */
          const fenv = pd.fenv || 0;
          let filtro = null;
          if (pd.ftype > 0.5 || corte < 19000 || fenv) {
            const f = ctx.createBiquadFilter();
            f.type = pd.ftype < 0.5 ? 'lowpass' : pd.ftype < 1.5 ? 'highpass' : 'bandpass';
            f.frequency.value = corte; f.Q.value = pd.res;
            s2.connect(f); node = f; filtro = f;
          }
          node.connect(g).connect(pan).connect(RUTAS.get(note) || out);

          const amp = dbToGain(pd.lvl) * (1 - pd.vsens + pd.vsens * (0.15 + 0.85 * vel / 127));
          const a = Math.max(0.0005, pd.atk);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp), t + a);
          const natural = buf.duration / s2.playbackRate.value;
          let dur = natural;
          /* DOS SEGMENTOS, y el modo dice cuál es el segundo. Hasta el
             17-sep-2026 había tres —ataque, caída y release— y la caída corría
             en los DOS modos, así que un pad en GATE con caída puesta bajaba
             mientras la tecla seguía pulsada y volvía a bajar al soltarla: una
             ADSR sin sostenido y con dos bajadas seguidas, que no es lo que
             nadie espera de un pad de batería.
               ONE-SHOT → ATAQUE + CAÍDA. Suena entero y soltar no hace nada.
               GATE     → ATAQUE + RELEASE. Se mantiene arriba mientras la
                          tecla esté pulsada y baja al soltar.
             La caída sólo corre en ONE-SHOT, que es lo que hace que sean dos
             segmentos y no tres. */
          if (!pd.mode && pd.dec > 0.001) {
            g.gain.exponentialRampToValueAtTime(0.0001, t + a + pd.dec);
            dur = Math.min(dur, a + pd.dec);
          }
          /* LA ENVOLVENTE DEL FILTRO. No es una envolvente aparte: es la
             MISMA, con los mismos dos segmentos y el mismo modo. Lo único suyo
             es la cantidad, en octavas sobre el corte: ataca hasta
             `corte · 2^cantidad` y vuelve al corte por el segundo segmento —la
             caída en ONE-SHOT, el release en GATE—. Con la caída a cero se
             queda arriba, igual que hace la amplitud. */
          if (filtro && fenv) {
            const pico = clamp(corte * Math.pow(2, fenv), 20, 20000);
            filtro.frequency.setValueAtTime(corte, t);
            filtro.frequency.exponentialRampToValueAtTime(pico, t + a);
            if (!pd.mode && pd.dec > 0.001) filtro.frequency.exponentialRampToValueAtTime(corte, t + a + pd.dec);
          }
          const off = clamp(pd.start, 0, 0.95) * buf.duration;
          s2.start(t, off);
          s2.stop(t + dur + 0.05);

          // Sufijo de serie: dos notas de la misma altura en el mismo instante
          // —justo lo que produce cuantizar— compartían clave, la segunda pisaba
          // a la primera en el mapa y sus osciladores se quedaban sin stop().
          const key = note + '_' + t.toFixed(5) + '_' + (++NVOZ);
          /* dónde acaba cada envolvente (ver `congelarEn`): en ONE-SHOT con
             caída, al final de la caída; si no, al final del ataque */
          const conCaida = !pd.mode && pd.dec > 0.001;
          const v = { s: s2, g, pd, note, f: filtro, fbase: corte, t0: t,
            fin: { t: t + a + (conCaida ? pd.dec : 0), v: conCaida ? 0.0001 : Math.max(0.0001, amp) },
            finF: filtro && fenv ? { t: t + a + (conCaida ? pd.dec : 0), v: conCaida ? corte : clamp(corte * Math.pow(2, fenv), 20, 20000) } : null };
          live.set(key, v);
          if (pd.choke) { if (!groups.has(pd.choke)) groups.set(pd.choke, new Set()); groups.get(pd.choke).add(v); }
          s2.onended = () => { live.delete(key); const gg = groups.get(pd.choke); if (gg) gg.delete(v); };
          return key;
        },
        noteOff(t, key) {
          const v = live.get(key);
          if (!v) { SY.suelta(t, key, padVivo(parseInt(key, 10))); return; }   // un pad sintetizado
          if (!v.pd.mode) return;            // one-shot: suena entero
          live.delete(key);
          const r = Math.max(0.005, v.pd.rel);
          try {
            congelarEn(v.g.gain, t, v.fin);
            v.g.gain.exponentialRampToValueAtTime(0.0001, t + r);
            /* El filtro suelta A LA VEZ que la amplitud y vuelve a donde
               estaba: es la misma envolvente, no una segunda con vida propia.
               En ONE-SHOT no se llega aquí —`noteOff` sale antes—, así que
               también ahí las dos se comportan igual. */
            if (v.f && (v.pd.fenv || 0)) {
              congelarEn(v.f.frequency, t, v.finF);
              v.f.frequency.exponentialRampToValueAtTime(Math.max(20, v.fbase || 20), t + r);
            }
            v.s.stop(t + r + 0.03);
          } catch (e) { globalThis.calla?.(e) }
        },
        /* Lo planificado que todavía no ha empezado (18-oct-2026, para
           DrumValuta): cuando el motor vuelve a planificar desde ahora, lo que
           ya estaba en cola sonaría dos veces. Lo que ya suena, sigue. */
        cortarDesde(t) {
          live.forEach((v, key) => {
            if (!(v.t0 >= t - 1e-6)) return;
            try { v.s.stop(); } catch (e) { globalThis.calla?.(e) }
            live.delete(key);
            const gg = groups.get(v.pd.choke); if (gg) gg.delete(v);
          });
        },
        panic() { live.forEach(v => apagarVoz(ctx, v.g.gain, [v.s], v.fin)); live.clear(); groups.clear(); SY.panic(); if (this.golpes) this.golpes.length = 0; }
      };
    }
  },
  surgeon: {
    resumen: 'Síntesis FM de cuatro operadores',
    resumenEn: 'Four-operator FM synthesis',
    n: 'Surgeon', custom: 1,
    p: [
      { k: 'algo', n: 'Algoritmo', min: 0, max: 7, d: 0, step: 1, sec: 'ALG', sw: ['1', '2', '3', '4', '5', '6', '7', '8'] },
      { k: 'ratFijo', n: 'Ratio fijo', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'FIJO'], sec: 'OP' },
      { k: 'ratC', n: 'C', min: 0.25, max: 16, d: 1, log: 1, sec: 'OP' },
      { k: 'ratA', n: 'A', min: 0.25, max: 16, d: 1, log: 1, sec: 'OP' },
      { k: 'ratB1', n: 'B1', min: 0.25, max: 16, d: 2, log: 1, sec: 'OP' },
      { k: 'ratB2', n: 'B2', min: 0.25, max: 16, d: 3, log: 1, sec: 'OP' },
      { k: 'harm', n: 'Harm', min: -1, max: 1, d: 0, sec: 'TONO' },
      { k: 'dtun', n: 'Detune', min: 0, max: 1, d: 0, sec: 'TONO' },
      { k: 'fdbk', n: 'Feedback', min: 0, max: 1, d: 0, sec: 'TONO' },
      { k: 'mix', n: 'Mix X/Y', min: 0, max: 1, d: 0, sec: 'TONO' },
      { k: 'aAtk', n: 'Ataque', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1, sec: 'ENVA' },
      { k: 'aDec', n: 'Caída', min: 0.005, max: 8, d: 0.35, u: ' s', log: 1, sec: 'ENVA' },
      { k: 'aEnd', n: 'Final', min: 0, max: 1, d: 0.15, sec: 'ENVA' },
      { k: 'aLev', n: 'Nivel A', min: 0, max: 1, d: 0.6, sec: 'ENVA' },
      { k: 'bAtk', n: 'Ataque', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1, sec: 'ENVB' },
      { k: 'bDec', n: 'Caída', min: 0.005, max: 8, d: 0.6, u: ' s', log: 1, sec: 'ENVB' },
      { k: 'bEnd', n: 'Final', min: 0, max: 1, d: 0.05, sec: 'ENVB' },
      { k: 'bLev', n: 'Nivel B', min: 0, max: 1, d: 0.4, sec: 'ENVB' },
      { k: 'fType', n: 'Filtro', min: 0, max: 2, d: 0, step: 1, sw: ['PASO BAJO', 'PASO ALTO', 'PASO BANDA'], sec: 'FILT' },
      { k: 'fCut', n: 'Corte', min: 40, max: 20000, d: 14000, u: ' Hz', log: 1, sec: 'FILT' },
      { k: 'fRes', n: 'Resonancia', min: 0.35, max: 12, d: 0.7, sec: 'FILT' },
      { k: 'fEnv', n: 'Env → filtro', min: -1, max: 1, d: 0, sec: 'FILT' },
      { k: 'fEnvProp', n: 'Env propia', min: 0, max: 1, d: 1, step: 1, sw: ['= AMP', 'PROPIA'], sec: 'FILT' },
      /* Sin la «F», a petición de Lord Labsubs. Desambiguaba cuando los ocho
         mandos de las dos envolventes andaban sueltos por el panel; ahora cada
         cuatro viven bajo su título —FILTRO y AMPLITUD— y la letra sólo
         estorbaba: obligaba a abreviar «Sostenido» y a llamar «Suelta» a lo que
         en todo el archivo es Release. Que el nombre se repita dentro del
         dispositivo no es nuevo ni es un problema: Raids lleva desde siempre
         sus dos envolventes con los mismos cuatro, y la lista de automatización
         las separa por su sección (`sec`), no por el nombre. */
      { k: 'fA', n: 'Ataque', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1, sec: 'FILT' },
      { k: 'fD', n: 'Caída', min: 0.005, max: 8, d: 0.4, u: ' s', log: 1, sec: 'FILT' },
      { k: 'fS', n: 'Sostenido', min: 0, max: 1, d: 0.2, sec: 'FILT' },
      { k: 'fR', n: 'Release', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1, sec: 'FILT' },
      { k: 'ampA', n: 'Ataque', min: 0.001, max: 4, d: 0.003, u: ' s', log: 1, sec: 'AMP' },
      { k: 'ampD', n: 'Caída', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1, sec: 'AMP' },
      { k: 'ampS', n: 'Sostenido', min: 0, max: 1, d: 0.7, sec: 'AMP' },
      { k: 'ampR', n: 'Release', min: 0.005, max: 8, d: 0.35, u: ' s', log: 1, sec: 'AMP' },
      { k: 'glide', n: 'Glide', min: 0, max: 1, d: 0, u: ' s', sec: 'AMP' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'AMP' },
      { k: 'vol', n: 'Volumen', min: -40, max: 6, d: -12, u: ' dB', sec: 'AMP' },
      /* Tres LFOs y cuatro ranuras de matriz, con los mismos nombres y rangos
         que en Raids: quien ya sepa usar una sabe usar la otra. */
      { k: 'l1s', n: 'Forma 1', min: 0, max: 4, d: 0, step: 1, sec: 'LFO' },
      { k: 'l1r', n: 'Vel. 1', min: 0.02, max: 40, d: 2, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l1sy', n: 'Sinc 1', min: 0, max: 1, d: 0, step: 1, sec: 'LFO' },
      { k: 'l1dv', n: 'División 1', min: 0, max: 9, d: 4, step: 1, sec: 'LFO' },
      { k: 'l2s', n: 'Forma 2', min: 0, max: 4, d: 1, step: 1, sec: 'LFO' },
      { k: 'l2r', n: 'Vel. 2', min: 0.02, max: 40, d: 0.5, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l2sy', n: 'Sinc 2', min: 0, max: 1, d: 0, step: 1, sec: 'LFO' },
      { k: 'l2dv', n: 'División 2', min: 0, max: 9, d: 6, step: 1, sec: 'LFO' },
      { k: 'l3s', n: 'Forma 3', min: 0, max: 4, d: 0, step: 1, sec: 'LFO' },
      { k: 'l3r', n: 'Vel. 3', min: 0.02, max: 40, d: 0.1, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l3sy', n: 'Sinc 3', min: 0, max: 1, d: 0, step: 1, sec: 'LFO' },
      { k: 'l3dv', n: 'División 3', min: 0, max: 9, d: 0, step: 1, sec: 'LFO' },
      { k: 'm1s', n: 'Origen 1', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm1d', n: 'Destino 1', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm1a', n: 'Cantidad 1', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(1, [0, 1, 6], 'MOD'),
      { k: 'm2s', n: 'Origen 2', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm2d', n: 'Destino 2', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm2a', n: 'Cantidad 2', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(2, [0, 1, 6], 'MOD'),
      { k: 'm3s', n: 'Origen 3', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm3d', n: 'Destino 3', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm3a', n: 'Cantidad 3', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(3, [0, 1, 6], 'MOD'),
      { k: 'm4s', n: 'Origen 4', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm4d', n: 'Destino 4', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm4a', n: 'Cantidad 4', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(4, [0, 1, 6], 'MOD'),
      /* CUATRO RANURAS MÁS, en una segunda sección a la derecha. Nacen con
         cantidad 0 y sin destino, o sea INERTES: `compilarMatriz` descarta
         toda ranura así, y `completarParams` las rellena al abrir, de modo
         que un proyecto guardado antes de hoy suena exactamente igual. */
      { k: 'm5s', n: 'Origen 5', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm5d', n: 'Destino 5', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm5a', n: 'Cantidad 5', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(5, [0, 1, 6], 'MOD'),
      { k: 'm6s', n: 'Origen 6', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm6d', n: 'Destino 6', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm6a', n: 'Cantidad 6', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(6, [0, 1, 6], 'MOD'),
      { k: 'm7s', n: 'Origen 7', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm7d', n: 'Destino 7', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm7a', n: 'Cantidad 7', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(7, [0, 1, 6], 'MOD'),
      { k: 'm8s', n: 'Origen 8', min: 0, max: 10, d: 0, step: 1, sec: 'MOD' },
      { k: 'm8d', n: 'Destino 8', min: 0, max: 26, d: 0, step: 1, sec: 'MOD' },
      { k: 'm8a', n: 'Cantidad 8', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(8, [0, 1, 6], 'MOD')],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'surgeon-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) { st[k] = v; node.port.postMessage({ t: 'p', k, v: +v }); },
        noteOn(t, pitch, vel) {
          const id = 'v' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) {
          if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id });
        },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  synth: {
    resumen: 'Sustractivo clásico, para bajos y melodías',
    resumenEn: 'Classic subtractive, for basses and leads',
    n: 'Bassic', custom: 1, p: [
      /* `opts` son los tipos del OscillatorNode y lo que guarda el proyecto;
         `rotulos`, lo que enseña el botón: los nombres de la casa, que en
         inglés salen SAW, SQUARE, TRIANGLE y SINE. */
      { k: 'w1', n: 'Osc 1', opts: ['sawtooth', 'square', 'triangle', 'sine'], d: 'sawtooth',
        rotulos: ['DIENTE', 'CUADRADA', 'TRIÁNGULO', 'SENO'] },
      { k: 'w2', n: 'Osc 2', opts: ['sawtooth', 'square', 'triangle', 'sine', 'off'], d: 'sawtooth',
        rotulos: ['DIENTE', 'CUADRADA', 'TRIÁNGULO', 'SENO', 'OFF'] },
      { k: 'det', n: 'Detune', min: 0, max: 50, d: 9, u: 'ct' },
      { k: 'oct2', n: 'Octava osc 2', min: -2, max: 2, d: 0, step: 1 },
      { k: 'sub', n: 'Sub', min: 0, max: 1, d: 0.25 },
      { k: 'cut', n: 'Corte', min: 60, max: 18000, d: 3200, u: 'Hz', log: 1 },
      { k: 'res', n: 'Resonancia', min: 0.3, max: 18, d: 2 },
      { k: 'env', n: 'Env → filtro', min: 0, max: 8000, d: 2200, u: 'Hz' },
      { k: 'a', n: 'Ataque', min: 0.001, max: 3, d: 0.005, u: 's', log: 1 },
      { k: 'd', n: 'Decay', min: 0.005, max: 4, d: 0.25, u: 's', log: 1 },
      { k: 's', n: 'Sustain', min: 0, max: 1, d: 0.7 },
      { k: 'r', n: 'Release', min: 0.005, max: 6, d: 0.25, u: 's', log: 1 },
      { k: 'mono', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['POLIFÓNICO', 'MONO'] },
      { k: 'gl', n: 'Glide', min: 0, max: 1.5, d: 0, u: ' s' },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -10, u: 'dB' }],
    build(ctx) {
      const o = ctx.createGain(); o.gain.value = dbToGain(-10);
      const st = {}; INSTS.synth.p.forEach(x => st[x.k] = x.d);
      const live = new Map();
      let ultF = 0;                       // frecuencia de la nota anterior
      const soltar = (t, key, rel) => {
        const v = live.get(key); if (!v) return; live.delete(key);
        const g = v.vca.gain;
        congelarEn(g, t, v.fin);
        g.exponentialRampToValueAtTime(0.0001, t + rel);
        v.oscs.forEach(os => { try { os.stop(t + rel + 0.05); } catch (e) { globalThis.calla?.(e) } });
      };
      return {
        out: o, st,
        set(k, v) { st[k] = v; if (k === 'vol') o.gain.value = dbToGain(v); },
        noteOn(t, pitch, vel) {
          const f = 440 * Math.pow(2, (pitch - 69) / 12);
          // en mono se corta la nota anterior; el glide desliza desde su tono
          if (st.mono > 0.5) live.forEach((_, k) => soltar(t, k, 0.008));
          const desde = (st.gl > 0.001 && ultF > 0) ? ultF : f;
          ultF = f;
          const vca = ctx.createGain(), flt = ctx.createBiquadFilter();
          flt.type = 'lowpass'; flt.Q.value = st.res;
          const oscs = [];
          const mk = (type, detune, freq, g) => {
            const os = ctx.createOscillator(), gg = ctx.createGain();
            os.type = type; os.detune.value = detune;
            const rel = freq / f;                       // conserva la relación del oscilador
            os.frequency.setValueAtTime(desde * rel, t);
            if (Math.abs(desde - f) > 0.01)
              os.frequency.exponentialRampToValueAtTime(Math.max(1, freq), t + st.gl);
            gg.gain.value = g; os.connect(gg).connect(flt); os.start(t); oscs.push(os);
            return os;
          };
          mk(st.w1, -st.det / 2, f, 0.5);
          if (st.w2 !== 'off') mk(st.w2, st.det / 2, f * Math.pow(2, st.oct2), 0.5);
          if (st.sub > 0.001) mk('sine', 0, f / 2, st.sub * 0.7);
          flt.connect(vca).connect(o);
          const v = 0.28 + vel / 127 * 0.72;
          vca.gain.setValueAtTime(0.0001, t);
          vca.gain.exponentialRampToValueAtTime(v, t + st.a);
          vca.gain.exponentialRampToValueAtTime(Math.max(0.0001, v * st.s), t + st.a + st.d);
          const c0 = clamp(st.cut + st.env * (vel / 127), 40, 20000);
          flt.frequency.setValueAtTime(c0, t);
          flt.frequency.exponentialRampToValueAtTime(clamp(st.cut, 40, 20000), t + st.a + st.d);
          const key = pitch + '_' + t.toFixed(5) + '_' + (++NVOZ);   // ver NVOZ: evita voces colgadas
          /* dónde acaba la envolvente de volumen: lo que necesita `congelarEn`
             para sostener el Sustain hasta que se suelte la nota */
          live.set(key, { oscs, vca, flt, fin: { t: t + st.a + st.d, v: Math.max(0.0001, v * st.s) } });
          return key;
        },
        noteOff(t, key) { soltar(t, key, st.r); },
        panic() { live.forEach(v => apagarVoz(ctx, v.vca.gain, v.oscs, v.fin)); live.clear(); ultF = 0; }
      };
    }
  },
  drums: {
    resumen: 'Batería sintetizada: Basic, 808 y 909',
    resumenEn: 'Synthesised drums: Basic, 808 and 909',
    n: 'BasicBeat', custom: 1, fam: 'drum', p: [
      { k: 'kit', n: 'Kit', min: 0, max: 2, d: 0, step: 1, sw: BB_KITS,
        h: 'El juego de sonidos. Las doce ranuras no se mueven, así que un patrón cambia de kit sin volver a programarlo.',
        /* Repinta la cadena: los destinos de BeatCells salen de los nombres del
           kit, y sin esto se quedaban con los del kit anterior hasta que algo
           reconstruyera el panel por otro motivo. */
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'tune', n: 'Afinación', min: -12, max: 12, d: 0, u: 'st' },
      { k: 'decay', n: 'Caída', min: 0.2, max: 3, d: 1 },
      { k: 'snap', n: 'Chasquido', min: 0, max: 1, d: 0.5 },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: 'dB' }],
    build(ctx) {
      const o = ctx.createGain(); o.gain.value = dbToGain(-6);
      const st = {}; INSTS.drums.p.forEach(x => st[x.k] = x.d);
      /* Drum Aux: la ranura a su propia salida. `DST` es a dónde conecta el
         golpe que se está montando; lo pone `noteOn` antes de llamar al kit. */
      const RUTAS = new Map();
      let DST = o;
      let nb = null;
      const noise = () => {
        if (nb) return nb;
        nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return nb;
      };
      const tone = (t, f0, f1, dur, g, type) => {
        const os = ctx.createOscillator(), gg = ctx.createGain();
        os.type = type || 'sine';
        os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        os.connect(gg).connect(DST); os.start(t); os.stop(t + dur + 0.02);
      };
      const nz = (t, dur, g, hp, lp) => {
        const s = ctx.createBufferSource(); s.buffer = noise();
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (hp + lp) / 2; f.Q.value = 0.7;
        const gg = ctx.createGain();
        gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f).connect(gg).connect(DST); s.start(t); s.stop(t + dur + 0.02);
      };

      /* --- piezas para los kits modelados ---
         `tone` y `nz` valen para el kit original pero se quedan cortos aquí: el
         barrido de tono de un bombo dura milisegundos y la caída, casi un
         segundo, y con una sola duración para las dos cosas no hay 808 que
         valga. Éstas separan las dos envolventes y dejan elegir el filtro. */
      const env = (nodo, t, g, dur, atk) => {
        const gg = ctx.createGain();
        const g0 = Math.max(1e-4, g);
        if (atk) { gg.gain.setValueAtTime(1e-4, t); gg.gain.exponentialRampToValueAtTime(g0, t + atk); }
        else gg.gain.setValueAtTime(g0, t);
        gg.gain.exponentialRampToValueAtTime(1e-4, t + dur);
        nodo.connect(gg).connect(DST);
        return gg;
      };
      // golpe con tono: el barrido dura `tf` y la caída `dur`, que no es lo mismo
      const golpe = (t, f0, f1, tf, dur, g, tipo) => {
        const os = ctx.createOscillator(); os.type = tipo || 'sine';
        os.frequency.setValueAtTime(f0, t);
        os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + Math.max(0.001, tf));
        env(os, t, g, dur); os.start(t); os.stop(t + dur + 0.02);
      };
      const ruido = (t, dur, g, tipo, f, q, atk) => {
        const s = ctx.createBufferSource(); s.buffer = noise();
        const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q || 0.7;
        s.connect(fl); env(fl, t, g, dur, atk);
        s.start(t); s.stop(t + dur + 0.02);
      };
      // el racimo metálico: seis cuadradas por un pasa-altos y un pasa-bajos
      const metal = (t, dur, g, hp, lp, frecs, tn, mezRuido) => {
        const a = ctx.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = hp;
        const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp;
        a.connect(b); env(b, t, g, dur);
        frecs.forEach(f => {
          const os = ctx.createOscillator(); os.type = 'square'; os.frequency.value = f * (tn || 1);
          os.connect(a); os.start(t); os.stop(t + dur + 0.02);
        });
        if (mezRuido) ruido(t, dur, g * mezRuido, 'highpass', hp, 0.7);
      };
      /* Las palmas no son un golpe sino tres o cuatro seguidos a diez
         milisegundos, y una cola detrás. Ésa es toda la receta. */
      /* La ganancia que se le pasa a las palmas no está en la misma escala que la
         de las demás voces: un filtro de banda estrecho sobre ráfagas de
         dieciséis milisegundos se come casi todo, y con la ganancia normal las
         palmas salían a un décimo del nivel del bombo. Medido pico a pico. */
      const palmas = (t, g, dur, n, sep, f, q) => {
        for (let i = 0; i < n; i++) ruido(t + i * sep, 0.016, g * (i === n - 1 ? 1 : 0.75), 'bandpass', f, q);
        ruido(t + (n - 1) * sep, dur, g * 0.5, 'bandpass', f, q * 0.6);
      };

      /* --- TR-808 ---
         Bombo de puente en T: barrido cortísimo y caída larga. Caja de dos
         cuerpos afinados más ruido. Charles y platillo, el racimo de seis. */
      const K808 = [
        (t, g, tn, D, sn) => { golpe(t, 115 * tn, 50 * tn, 0.035, 0.95 * D, g); ruido(t, 0.004 + 0.008 * sn, g * 0.4, 'highpass', 1800); },
        (t, g, tn, D, sn) => { golpe(t, 1750 * tn, 1150 * tn, 0.004, 0.028 * D, g * 0.5, 'triangle'); ruido(t, 0.008 * D, g * 0.3, 'bandpass', 2400, 3); },
        (t, g, tn, D, sn) => {
          golpe(t, 238 * tn, 180 * tn, 0.02, 0.11 * D, g * 0.5 * (1 - sn * 0.5));
          golpe(t, 476 * tn, 330 * tn, 0.02, 0.08 * D, g * 0.32 * (1 - sn * 0.5));
          ruido(t, 0.17 * D, g * (0.3 + 0.45 * sn), 'highpass', 1200);
        },
        (t, g, tn, D) => { golpe(t, 175 * tn, 88 * tn, 0.06, 0.55 * D, g * 0.75); ruido(t, 0.02, g * 0.12, 'bandpass', 900, 1); },
        (t, g, tn, D) => palmas(t, g * 2.6, 0.22 * D, 3, 0.010, 1000, 2),
        (t, g, tn, D) => golpe(t, 430 * tn, 390 * tn, 0.02, 0.28 * D, g * 0.6),
        (t, g, tn, D) => metal(t, 0.055 * D, g * 0.5, 7000, 16000, BB_808_METAL, tn),
        (t, g, tn, D) => {                                   // el cencerro: dos cuadradas y nada más
          [540, 800].forEach((f, i) => {
            const os = ctx.createOscillator(); os.type = 'square'; os.frequency.value = f * tn;
            const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2640; bp.Q.value = 1.2;
            os.connect(bp); env(bp, t, g * (i ? 0.3 : 0.36), 0.35 * D);
            os.start(t); os.stop(t + 0.4 * D + 0.02);
          });
        },
        (t, g, tn, D) => metal(t, 0.13 * D, g * 0.45, 7000, 16000, BB_808_METAL, tn),
        (t, g, tn, D) => ruido(t, 0.045 * D, g * 0.5, 'highpass', 6500, 0.7, 0.002),
        (t, g, tn, D) => metal(t, 0.5 * D, g * 0.45, 7000, 16000, BB_808_METAL, tn),
        (t, g, tn, D) => metal(t, 1.7 * D, g * 0.4, 4000, 12000, BB_808_METAL, tn, 0.25)
      ];

      /* --- TR-909 ---
         Más barrido en el bombo y un clic marcado; la caja pesa hacia el ruido;
         los platos son el racimo desafinado con ruido encima. */
      const K909 = [
        (t, g, tn, D, sn) => { golpe(t, 230 * tn, 47 * tn, 0.05, 0.6 * D, g); ruido(t, 0.006 + 0.006 * sn, g * (0.35 + 0.35 * sn), 'highpass', 3000); },
        (t, g, tn, D) => { golpe(t, 2400 * tn, 1700 * tn, 0.003, 0.02 * D, g * 0.42, 'square'); ruido(t, 0.006 * D, g * 0.3, 'bandpass', 3200, 4); },
        (t, g, tn, D, sn) => {
          golpe(t, 240 * tn, 175 * tn, 0.015, 0.07 * D, g * 0.4 * (1 - sn * 0.5));
          golpe(t, 470 * tn, 330 * tn, 0.015, 0.05 * D, g * 0.26 * (1 - sn * 0.5));
          ruido(t, 0.15 * D, g * (0.4 + 0.4 * sn), 'highpass', 1800);
        },
        (t, g, tn, D) => { golpe(t, 200 * tn, 80 * tn, 0.09, 0.45 * D, g * 0.8); ruido(t, 0.03, g * 0.18, 'bandpass', 1400, 1); },
        (t, g, tn, D) => palmas(t, g * 2.4, 0.3 * D, 4, 0.008, 1250, 1.6),
        (t, g, tn, D) => { golpe(t, 300 * tn, 130 * tn, 0.08, 0.36 * D, g * 0.75); ruido(t, 0.025, g * 0.15, 'bandpass', 1800, 1); },
        (t, g, tn, D) => metal(t, 0.05 * D, g * 0.42, 8000, 17000, BB_909_METAL, tn, 0.5),
        (t, g, tn, D) => { metal(t, 1.2 * D, g * 0.3, 3000, 9000, BB_909_METAL, tn, 0.3); golpe(t, 1800 * tn, 1780 * tn, 0.01, 0.5 * D, g * 0.1, 'square'); },
        (t, g, tn, D) => metal(t, 0.12 * D, g * 0.4, 8000, 17000, BB_909_METAL, tn, 0.5),
        (t, g, tn, D) => metal(t, 1.5 * D, g * 0.34, 3500, 14000, BB_909_METAL, tn, 0.6),
        (t, g, tn, D) => metal(t, 0.42 * D, g * 0.4, 8000, 17000, BB_909_METAL, tn, 0.5),
        (t, g, tn, D) => metal(t, 2.4 * D, g * 0.32, 3200, 14000, BB_909_METAL, tn, 0.6)
      ];

      return {
        out: o, st, set(k, v) {
          st[k] = v;
          if (k === 'vol') { o.gain.value = dbToGain(v); RUTAS.forEach(g => { g.gain.value = o.gain.value; }); }
        },
        /* BasicBeat es MONO. En su pista el paneo lo abre al centro con la
           ley de igual potencia —−3 dB por lado—; en una Drum Aux se sumaría a
           la entrada de los clips, que es estéreo, y la suma lo abriría a
           0 dB: 3 dB más fuerte fuera que dentro. Se abre aquí, con el mismo
           paneo al centro. */
        padSalida(nota) {
          const k = ((Math.round(+nota) % 12) + 12) % 12;
          let g = RUTAS.get(k);
          if (!g) { g = ctx.createGain(); g.gain.value = o.gain.value; RUTAS.set(k, g); g._pan = g.connect(ctx.createStereoPanner()); }
          return g._pan;
        },
        noteOn(t, p, vel) {
          const g = (0.2 + vel / 127 * 0.8), k = ((p % 12) + 12) % 12, tn = Math.pow(2, st.tune / 12), D = st.decay;
          const kit = clamp(Math.round(st.kit || 0), 0, 2);
          DST = RUTAS.get(k) || o;
          if (kit) { (kit === 1 ? K808 : K909)[k](t, g, tn, D, st.snap, p); return null; }
          if (k === 0) { tone(t, 120 * tn, 42 * tn, 0.42 * D, g); nz(t, 0.012 * st.snap + .002, g * .5, 800, 4000); }
          else if (k === 1) { nz(t, 0.08 * D, g * .7, 200, 900); }
          else if (k === 2) { nz(t, 0.18 * D, g * .8, 900, 6000); tone(t, 220 * tn, 180 * tn, 0.1 * D, g * .35, 'triangle'); }
          else if (k === 3) { tone(t, 320 * tn, 180 * tn, 0.3 * D, g * .6, 'triangle'); }
          else if (k === 4) { nz(t, 0.22 * D, g * .7, 1200, 7000); }
          else if (k === 6) { nz(t, 0.04 * D, g * .55, 5000, 14000); }
          else if (k === 8) { nz(t, 0.09 * D, g * .5, 6000, 15000); }
          else if (k === 10) { nz(t, 0.55 * D, g * .5, 5000, 15000); }
          else if (k === 5) { tone(t, 400 * tn, 120 * tn, 0.5 * D, g * .5, 'square'); }
          else if (k === 7) { tone(t, 800 * tn, 400 * tn, 0.14 * D, g * .35, 'square'); }
          else { tone(t, 200 * tn * Math.pow(2, (p - 60) / 12), 100 * tn, 0.2 * D, g * .5, 'triangle'); }
          return null;
        },
        noteOff() { }, panic() { }
      };
    }
  },
  /* --------------------------------------------------------------------------
     Trashpler —antes Simply— · el sampler. Ver los banners TRASHPLER del
     worklet y de la interfaz. La clave sigue siendo `sampler`.
     El panel sale de `hPanel` con un `layout` que depende del MODO: la
     segunda sección es BUCLE, TROZOS o TEXTURA, y cada una enseña sólo lo que
     su modo usa. La muestra llega por `buf` —el motor la asigna tras los
     parámetros—, que la copia al worklet; los trozos se calculan aquí.
     Las claves de antes —root, a, r, cut, vol— siguen siendo las mismas: un
     proyecto viejo abre y suena igual, porque todo lo nuevo sale de fábrica
     sin hacer nada.
     ------------------------------------------------------------------------ */
  /* Chompler · el firmware TAPE del CHOMPI. Ver el banner CHOMPLER. */
  chompler: {
    resumen: 'Sampler del firmware TAPE del CHOMPI',
    resumenEn: 'Sampler from the CHOMPI\'s TAPE firmware',
    n: 'Chompler',
    /* JAMMI enseña los mandos de su voz; CUBBI, los de la ranura elegida en los
       pads. Los rótulos son los de siempre: la ranura se lee en los pads. */
    layout: dev => {
      const cubbi = Math.round(+dev.params.modo || 0) === 1;
      const s = Math.max(1, Math.min(CHMP_NRAN, Math.round(+dev.params.sel || 8)));
      const k = x => (cubbi ? 'c' + s : '') + x;
      return [
        { t: 'MUESTRA', sw: ['modo'], propio: chmpVisor, propioLado: 1,
          cols: [[[k('tono'), 'Tono'], [k('gan'), 'Ganancia']]] },
        { t: 'VOZ', sw: [k('bucle'), k('sost')],
          cols: [[[k('ini'), 'Inicio'], [k('fin'), 'Fin']], [[k('ata'), 'Ataque'], [k('cai'), 'Caída']], [[k('pan'), 'Paneo']]] },
        { t: 'VARITA', sw: ['part'], cols: [['var', 'vtie']] },
        { t: 'LO-FI', cols: [['lofi', 'warb']] },
        { t: 'FILTRO', cols: [['fil', 'res']] },
        { t: 'SALIDA', cols: [['comp', 'vol']] },
        { t: 'MPE', cols: [['mpr'], ['mps', 'mpp']] },
        { t: 'LOOPER', sw: ['lcomp', 'lpre'], propio: chmpLooper, propioLado: 1, cols: [['lvel', 'ldub']] }
      ];
    },
    p: chmpParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'chompler-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0, BUFS = null;
      /* Qué muestra tiene ya el worklet en cada sitio —0 es JAMMI, 1 a 15 las
         ranuras—: sólo se manda lo que cambia, copiado y transferido. */
      const hechas = new Map();
      const manda = (s, b) => {
        if (!b) { node.port.postMessage(s ? { t: 'ranura', s, L: null } : { t: 'muestra', L: null }); return; }
        const L = b.getChannelData(0).slice(), R = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : null;
        const m = s ? { t: 'ranura', s, L, R, sr: b.sampleRate } : { t: 'muestra', L, R, sr: b.sampleRate };
        node.port.postMessage(m, R ? [L.buffer, R.buffer] : [L.buffer]);
      };
      const entregar = () => {
        const dev = h._dev; if (!dev || !BUFS) return;
        for (let s = 0; s <= CHMP_NRAN; s++) {
          const id = s ? chmpBufRanura(dev, s) : (dev.sampleBufId || null);
          if (id && !BUFS.has(id)) continue;              // llegará al registrarse
          if (id && BUFS.get(id).disco) { clipDiscoAMemoria(id); continue; }   // del disco: a memoria, y llegará
          if ((hechas.has(s) ? hechas.get(s) : null) === id) continue;
          hechas.set(s, id); manda(s, id ? BUFS.get(id) : null);
        }
      };
      const h = {
        out: node, node, st,
        setBuffers(m) { BUFS = m; entregar(); },
        set(k, v) {
          st[k] = v;
          if (k === 'pads') { entregar(); return; }
          if (k === 'sel') return;
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'c' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); },
        /* El ancla del transporte: el looper va al compás. */
        transporte(a) { node.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on, cb: a.cb || 0, bpb: a.bpb || 4, cb2: a.cb2, bpb2: a.bpb2 }); }
      };
      /* Lo que hace el looper de verdad, para el panel. */
      node.port.onmessage = e => { if (e.data && e.data.t === 'lz') h.lz = e.data; };
      return h;
    }
  },
  /* Granulizer: cuatro voces granulares que ruedan por una mesa de choques.
     Suena con el transporte; todo lo suyo, en los banners GRANULIZER. */
  granulizer: {
    resumen: 'Cuatro voces granulares sobre una mesa de choques',
    resumenEn: 'Four granular voices on a table of collisions',
    n: 'Granulizer',
    layout: dev => grLayout(dev),
    aplicar: (dev, k, v, ap) => grAplicar(dev, k, v, ap),
    p: grParams(),
    build(ctx) { return grConstruir(ctx); }
  },
  /* Romplakt: el sampler multizona que lee librerías. Todo lo suyo está en
     los banners ROMPLAKT —el worklet, los lectores y el instrumento—. */
  romplakt: {
    resumen: 'Sampler de librerías: Kontakt, SFZ, SoundFont…',
    resumenEn: 'Library sampler: Kontakt, SFZ, SoundFont…',
    n: 'Romplakt',
    layout: dev => rmpLayout(dev),
    p: rmpParams(),
    build(ctx) { return rmpConstruir(ctx); }
  },
  /* ==========================================================================
     PLUGIN · un instrumento VST3, AU o CLAP (DAWning para Mac, fase 5b)
     El `plugin` de los efectos sin entrada y con notas: los mismos mandos
     ocultos, el mismo panel, el mismo estado y el mismo ayudante (ver
     DEVICES.plugin y PLUGINS). Lo que toca la pista llega al nodo del motor
     como MIDI con su trama (`plNotas`) y el motor se lo da al plugin en el
     bloque que le toca. `conDev`: su build recibe el motor y el dispositivo,
     como una Cadena. Su latencia entra en la PDC delante de la cadena
     (`instLatDe`, fase 5c). Con MPE · SÍ, las notas van por los canales 2–16
     con su expresión (`plNotas`), y el Rango MPE es el de su inflexión.
     ========================================================================== */
  plugininst: {
    resumen: 'Un instrumento VST3, AU o CLAP instalado (DAWning para Mac)',
    resumenEn: 'An installed VST3, AU or CLAP instrument (DAWning for Mac)',
    n: 'Plugin', conDev: 1, fam: 'plug',
    lat: DEVICES.plugin.lat,
    /* La ganancia y los filtros de la cadena lateral (`SC_FIL`) son del
       efecto: un instrumento no tiene segunda entrada, así que no los hereda. */
    p: DEVICES.plugin.p.filter(x => !SC_FIL.includes(x.k)).map(x => Object.assign({}, x)).concat([
      { k: 'mpe', n: 'MPE', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'SÍ'], noauto: 1,
        hook() { if (typeof renderChain === 'function') setTimeout(renderChain, 0); } },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', noauto: 1 },
      /* (fase 6l) por su pista, sólo la salida principal o también las de más que no se lleva una Drum Aux */
      { k: 'axs', n: 'Salidas', min: 0, max: 1, d: 1, step: 1, sw: ['PRINCIPAL', 'TODAS'], noauto: 1 }]),
    layout: dev => plLayout(dev),
    build(ctx, host, dev) { return plConstruir(ctx, host, dev, true); }
  },
  sampler: {
    resumen: 'Sampler de una muestra, en trozos o granular',
    resumenEn: 'Single-sample sampler, sliced or granular',
    n: 'Trashpler',
    layout: dev => {
      const p = dev.params, modo = Math.round(+p.modo || 0), lazo = Math.round(+p.lazo || 0);
      const mono = +p.mono > 0.5, epo = Math.round(+p.epo || 0);
      /* El Empuje sólo con un modelo que sature: en el LIMPIO no hace nada. */
      const empuje = Math.round(+p.fMod || 0) > 0;
      /* El BUCLE vive dentro de MUESTRA desde el 24-sep-2026 —lo pidió Lord
         Labsubs, para ganar sitio—: su conmutador es el tercero de la barra y
         sus mandos, una segunda columna, sólo en CLÁSICO y con bucle. TROZOS y
         TEXTURA siguen con su sección. Y la ÉPOCA va delante del FILTRO, que
         es el orden de la señal: muestra → época → filtro. */
      const segunda = modo === 1
        ? { t: 'TROZOS', sw: ['tModo', 'tRep'], swDer: 1, cols: [[Math.round(+p.tModo || 0) === 1 ? 'tDiv' : 'tSens']] }
        : modo === 2
          ? { t: 'TEXTURA', cols: [['gVel', 'gTam', 'gDen'], ['gDis', 'gDes', 'gEst']] }
          : null;
      const colsMuestra = [[['root', modo === 1 ? 'Primer trozo' : 'Nota raíz'], 'ini', 'fin']];
      if (modo === 0 && lazo > 0) colsMuestra.push(lazo === 1 ? ['lb', 'xf'] : ['lb']);
      return [
        { t: 'MUESTRA', sw: modo === 0 ? ['modo', 'rev', 'lazo'] : ['modo', 'rev'], swDer: 1, propio: smpVisor, propioLado: 1,
          cols: colsMuestra },
        segunda,
        { t: 'TONO', sw: ['mono'], swDer: 1, cols: [mono ? ['oct', 'fino', 'gl'] : ['oct', 'fino'], ['mpr']] },
        { t: 'ÉPOCA', sw: ['epo'], swDer: 1, cols: [epo ? ['bits', 'khz', 'sat'] : ['sat']] },
        { t: 'FILTRO', sw: ['fMod', 'ft'], swDer: 1, cols: [['cut', 'res', 'fKey'], empuje ? ['fEnv', 'fVel', 'fDrv'] : ['fEnv', 'fVel']] },
        { t: 'ENV. FILTRO', cols: [[['fa', 'Ataque'], ['fd', 'Caída']], [['fs', 'Sostenido'], ['fr', 'Liberación']]] },
        { t: 'ENVOLVENTE', cols: [['a', 'd', 'vVol'], ['s', 'r', 'vIni']] },
        { t: 'LFO', lfos: [1, 2, 3] },
        { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: SMP_DST_GRUPOS } },
        { t: 'SALIDA', cols: [['vol']] }
      ].filter(Boolean);
    },
    p: [
      { k: 'modo', n: 'Modo', min: 0, max: 2, d: 0, step: 1, sw: ['CLÁSICO', 'TROZOS', 'TEXTURA'],
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'rev', n: 'Reverso', min: 0, max: 1, d: 0, step: 1, sw: ['ADELANTE', 'REVERSO'] },
      { k: 'root', n: 'Nota raíz', min: 0, max: 127, d: 60, step: 1, format: v => noteName(Math.round(v)) },
      { k: 'ini', n: 'Inicio', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fin', n: 'Fin', min: 0, max: 100, d: 100, u: ' %' },
      { k: 'lazo', n: 'Bucle', min: 0, max: 2, d: 0, step: 1, sw: ['UNA VEZ', 'BUCLE', 'VAIVÉN'],
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'lb', n: 'Largo del bucle', min: 1, max: 100, d: 50, u: ' %' },
      { k: 'xf', n: 'Fundido', min: 0, max: 50, d: 10, u: ' %' },
      { k: 'tModo', n: 'Trocear', min: 0, max: 1, d: 0, step: 1, sw: ['GOLPES', 'REJILLA'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'tSens', n: 'Sensibilidad', min: 0, max: 100, d: 50, u: ' %' },
      { k: 'tDiv', n: 'Divisiones', min: 0, max: 3, d: 1, step: 1, format: v => String(SMP_DIVS_UI[Math.max(0, Math.min(3, Math.round(v)))]) },
      { k: 'tRep', n: 'Disparo', min: 0, max: 1, d: 0, step: 1, sw: ['UNA VEZ', 'PUERTA'], sinApagado: 1 },
      { k: 'gVel', n: 'Avance', min: -200, max: 200, d: 25, u: ' %' },
      { k: 'gTam', n: 'Grano', min: 10, max: 1000, d: 80, u: ' ms', log: 1 },
      { k: 'gDen', n: 'Densidad', min: 1, max: 200, d: 20, u: ' /s', log: 1 },
      { k: 'gDis', n: 'Dispersión', min: 0, max: 100, d: 10, u: ' %' },
      { k: 'gDes', n: 'Desafinar', min: 0, max: 1200, d: 0, u: ' ct' },
      { k: 'gEst', n: 'Estéreo', min: 0, max: 100, d: 50, u: ' %' },
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
      { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
      { k: 'gl', n: 'Glide', min: 0, max: 2, d: 0.05, u: ' s' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
      { k: 'mono', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      /* Los cinco modelos de la casa. Si la respuesta puesta no la tiene el
         modelo nuevo —el 303 sólo es paso bajo—, cae al paso bajo antes de
         repintar, como en Filtr. */
      { k: 'fMod', n: 'Modelo de filtro', min: 0, max: 4, d: 0, step: 1, sw: FIL_MODELOS,
        hook(dev, v) {
          const nT = Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(v) || 0))]);
          if (Math.round(+dev.params.ft || 0) >= nT) { dev.params.ft = 0; applyDev(dev, 'ft', 0, true); }
          if (typeof renderChain === 'function') renderChain();
        } },
      { k: 'ft', n: 'Respuesta', min: 0, max: 2, d: 0, step: 1, sw: ['BAJO', 'BANDA', 'ALTO'], sinApagado: 1,
        nDe: dev => Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(dev.params.fMod) || 0))]) },
      { k: 'cut', n: 'Corte', min: 20, max: 20000, d: 20000, u: 'Hz', log: 1 },
      { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fKey', n: 'Seguim. teclado', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fEnv', n: 'Env. filtro', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'fVel', n: 'Vel. filtro', min: 0, max: 100, d: 0, u: ' %' },
      /* Cuánto se empuja la señal contra la saturación del modelo. En el
         LIMPIO no hay ninguna y el panel no lo enseña. */
      { k: 'fDrv', n: 'Empuje', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fa', n: 'Ataque filtro', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1 },
      { k: 'fd', n: 'Caída filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 'fs', n: 'Sostenido filtro', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fr', n: 'Liberación filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 'a', n: 'Ataque', min: 0.001, max: 4, d: 0.002, u: 's', log: 1 },
      { k: 'd', n: 'Caída', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 's', n: 'Sostenido', min: 0, max: 100, d: 100, u: ' %' },
      { k: 'r', n: 'Liberación', min: 0.005, max: 8, d: 0.08, u: 's', log: 1 },
      { k: 'vVol', n: 'Vel. volumen', min: 0, max: 100, d: 80, u: ' %' },
      { k: 'vIni', n: 'Vel. inicio', min: 0, max: 100, d: 0, u: ' %' },
      /* Elegir una época pone sus bits y sus kHz en los dos mandos. */
      { k: 'epo', n: 'Época', min: 0, max: 3, d: 0, step: 1, sw: SMP_EPOCAS.map(x => x[0]),
        hook(dev, v) {
          const e = SMP_EPOCAS[Math.max(0, Math.min(SMP_EPOCAS.length - 1, Math.round(v) || 0))];
          if (Math.round(v) > 0) {
            dev.params.bits = e[1]; dev.params.khz = e[2];
            applyDev(dev, 'bits', e[1], true); applyDev(dev, 'khz', e[2], true);
          }
          if (typeof renderChain === 'function') renderChain();
        } },
      { k: 'bits', n: 'Bits', min: 2, max: 16, d: 12, step: 1 },
      { k: 'khz', n: 'Muestreo', min: 2, max: 48, d: 26.04, u: ' kHz', log: 1 },
      { k: 'sat', n: 'Saturación', min: 0, max: 100, d: 0, u: ' %' },
      ...smpModParams(),
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: 'dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'simply-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      INSTS.sampler.p.forEach(x => st[x.k] = x.d);
      let n = 0, bufAct = null;
      /* Los trozos se calculan aquí —los mismos que dibuja el visor— y viajan
         hechos. Sólo en TROZOS: con un audio largo, detectar golpes en cada
         movimiento del Inicio no sale gratis. */
      const trozos = () => {
        if (!bufAct || Math.round(+st.modo || 0) !== 1) return;
        const t = smpTrozos(bufAct, st);
        node.port.postMessage({ t: 'trozos', v: Float64Array.from(t.st), fin: t.fin });
      };
      const TROCEA = { modo: 1, ini: 1, fin: 1, tModo: 1, tSens: 1, tDiv: 1 };
      const h = {
        out: node, node, st, est: null,
        get buf() { return bufAct; },
        /* La muestra viaja COPIADA y transferida: el AudioBuffer se queda
           entero en el hilo principal, que lo dibuja. */
        set buf(b) {
          bufAct = b || null;
          if (!b) { node.port.postMessage({ t: 'muestra', L: null }); return; }
          const L = b.getChannelData(0).slice(), R = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : null;
          node.port.postMessage({ t: 'muestra', L, R, sr: b.sampleRate }, R ? [L.buffer, R.buffer] : [L.buffer]);
          trozos();
        },
        set(k, v) {
          st[k] = v;
          node.port.postMessage({ t: 'p', k, v: +v });
          if (TROCEA[k]) trozos();
        },
        noteOn(t, pitch, vel) {
          const id = 's' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
      node.port.onmessage = e => { const m = e.data; if (m && m.t === 'est') h.est = m; };
      return h;
    }
  },
  /* HarmOSC. Los valores de fábrica están también en HO_DEF, dentro del
     worklet: dos ámbitos, dos copias, igual que Raids. */
  harmosc: {
    resumen: 'Aditivo inspirado en el Harmonic Oscillator de Verbos',
    resumenEn: 'Additive, inspired by the Verbos Harmonic Oscillator',
    n: 'HarmOSC',
    p: [
      { k: 'h1', n: 'Fundam.', min: 0, max: 100, d: 100, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: 'FUND' },
      { k: 'h2', n: 'Arm. 2', min: 0, max: 100, d: 50, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '2' },
      { k: 'h3', n: 'Arm. 3', min: 0, max: 100, d: 33, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '3' },
      { k: 'h4', n: 'Arm. 4', min: 0, max: 100, d: 25, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '4' },
      { k: 'h5', n: 'Arm. 5', min: 0, max: 100, d: 20, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '5' },
      { k: 'h6', n: 'Arm. 6', min: 0, max: 100, d: 17, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '6' },
      { k: 'h7', n: 'Arm. 7', min: 0, max: 100, d: 14, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '7' },
      { k: 'h8', n: 'Arm. 8', min: 0, max: 100, d: 12, u: ' %', sec: 'ARM', desliz: 1, alto: 168, corto: '8' },
      { k: 'bar', n: 'Barrido', min: 1, max: 8, d: 1, sec: 'ESP' },
      { k: 'foco', n: 'Foco', min: 0, max: 100, d: 0, u: ' %', sec: 'ESP' },
      { k: 'pi', n: 'Pares/Impares', min: -100, max: 100, d: 0, u: ' %', sec: 'ESP' },
      /* La forma de cada parcial, del seno al pulso. De fábrica a cero, que es
         el seno: un proyecto guardado antes de existir suena igual. */
      { k: 'mor', n: 'Morph', min: 0, max: 100, d: 0, u: ' %', sec: 'ESP', format: v => hoMorphRotulo(v) },
      { k: 'lpgM', n: 'Modo', min: 0, max: 2, d: 0, step: 1, sw: ['AMBOS', 'VCA', 'FILTRO'], sec: 'LPG' },
      { k: 'disp', n: 'Disparo', min: 0, max: 1, d: 0, step: 1, sw: ['PUERTA', 'PULSO'], sec: 'LPG' },
      /* El circuito que hay detrás del vactrol: el de la casa o el del
         Buchla 292. De fábrica el de la casa, para que un proyecto guardado
         siga sonando igual. */
      { k: 'lpgMod', n: 'Modelo LPG', min: 0, max: 1, d: 0, step: 1, sw: ['VACTROL', '292'], sec: 'LPG' },
      { k: 'gol', n: 'Golpe', min: 0.0005, max: 0.05, d: 0.003, u: ' s', log: 1, sec: 'LPG' },
      { k: 'cai', n: 'Caída', min: 0.02, max: 4, d: 0.6, u: ' s', log: 1, sec: 'LPG' },
      { k: 'bri', n: 'Brillo', min: 200, max: 16000, d: 5000, u: ' Hz', log: 1, sec: 'LPG' },
      { k: 'mem', n: 'Memoria', min: 0, max: 100, d: 60, u: ' %', sec: 'LPG' },
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1, sec: 'TON' },
      { k: 'fin', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'TON' },
      { k: 'gl', n: 'Glide', min: 0, max: 1, d: 0, u: ' s', sec: 'TON' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st', sec: 'TON' },
      { k: 'l1s', n: 'Forma 1', min: 0, max: 4, d: 0, step: 1, sw: HO_FORMAS, sec: 'LFO' },
      { k: 'l1sy', n: 'Sinc 1', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l1r', n: 'Vel. 1', min: 0.02, max: 40, d: 2, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l1dv', n: 'División 1', min: 0, max: 9, d: 4, step: 1, sw: HO_DIVN, sec: 'LFO' },
      { k: 'l2s', n: 'Forma 2', min: 0, max: 4, d: 3, step: 1, sw: HO_FORMAS, sec: 'LFO' },
      { k: 'l2sy', n: 'Sinc 2', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l2r', n: 'Vel. 2', min: 0.02, max: 40, d: 0.4, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l2dv', n: 'División 2', min: 0, max: 9, d: 2, step: 1, sw: HO_DIVN, sec: 'LFO' },
      { k: 'l3s', n: 'Forma 3', min: 0, max: 4, d: 1, step: 1, sw: HO_FORMAS, sec: 'LFO' },
      { k: 'l3sy', n: 'Sinc 3', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l3r', n: 'Vel. 3', min: 0.02, max: 40, d: 0.12, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'l3dv', n: 'División 3', min: 0, max: 9, d: 1, step: 1, sw: HO_DIVN, sec: 'LFO' },
      { k: 'm1s', n: 'Origen 1', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm1d', n: 'Destino 1', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm1a', n: 'Cantidad 1', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(1, [0, 1, 6], 'MOD'),
      { k: 'm2s', n: 'Origen 2', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm2d', n: 'Destino 2', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm2a', n: 'Cantidad 2', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(2, [0, 1, 6], 'MOD'),
      { k: 'm3s', n: 'Origen 3', min: 0, max: 10, d: 1, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm3d', n: 'Destino 3', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm3a', n: 'Cantidad 3', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(3, [0, 1, 6], 'MOD'),
      { k: 'm4s', n: 'Origen 4', min: 0, max: 10, d: 4, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm4d', n: 'Destino 4', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm4a', n: 'Cantidad 4', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(4, [0, 1, 6], 'MOD'),
      /* CUATRO RANURAS MÁS, en una segunda sección a la derecha. Nacen con
         cantidad 0 y sin destino, o sea INERTES: `compilarMatriz` descarta
         toda ranura así, y `completarParams` las rellena al abrir, de modo
         que un proyecto guardado antes de hoy suena exactamente igual. */
      { k: 'm5s', n: 'Origen 5', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm5d', n: 'Destino 5', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm5a', n: 'Cantidad 5', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(5, [0, 1, 6], 'MOD'),
      { k: 'm6s', n: 'Origen 6', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm6d', n: 'Destino 6', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm6a', n: 'Cantidad 6', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(6, [0, 1, 6], 'MOD'),
      { k: 'm7s', n: 'Origen 7', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm7d', n: 'Destino 7', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm7a', n: 'Cantidad 7', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(7, [0, 1, 6], 'MOD'),
      { k: 'm8s', n: 'Origen 8', min: 0, max: 10, d: 0, step: 1, sw: HO_SRC, sec: 'MOD' },
      { k: 'm8d', n: 'Destino 8', min: 0, max: 21, d: 0, step: 1, sw: HO_DST, sec: 'MOD' },
      { k: 'm8a', n: 'Cantidad 8', min: -1, max: 1, d: 0, sec: 'MOD' }, mtxMultParam(8, [0, 1, 6], 'MOD'),
      { k: 'mono', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sec: 'SAL' },
      { k: 'vol', n: 'Volumen', min: -40, max: 6, d: -12, u: ' dB', sec: 'SAL' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'harmosc-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) { st[k] = v; node.port.postMessage({ t: 'p', k, v: +v }); },
        noteOn(t, pitch, vel) {
          const id = 'o' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     Texcel · resintetizador aditivo de 32 armónicos, a la manera del Technos
     Acxel. El panel es propio (`custom`): el Grapher —la rejilla que se pinta
     con el puntero— no sale de HLAYOUT. Las tres páginas del Grapher viajan
     en un solo parámetro oculto, `graf`, como los pads de FMDrums: son
     noventa y seis números que se cambian de un trazo.
     ------------------------------------------------------------------------ */
  texcel: {
    resumen: 'Aditivo que se dibuja, inspirado en el Technos Acxel',
    resumenEn: 'Drawn additive, inspired by the Technos Acxel',
    n: 'Texcel', custom: 1,
    p: [
      { k: 'graf', n: 'Grapher', d: txGrafDefecto(), hidden: 1 },
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
      { k: 'fin', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
      { k: 'est', n: 'Estirar', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'gl', n: 'Glide', min: 0, max: 1, d: 0, u: ' s' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
      /* Pares e impares, sobre lo dibujado. De −24 a +24, simétrico, a
         petición de Lord Labsubs: con −24..+12 el cero caía a dos tercios del
         recorrido y el mando, en reposo, parecía girado. Así es un bipolar de
         verdad: arriba no hace nada. */
      { k: 'par', n: 'Pares', min: -24, max: 24, d: 0, u: ' dB' },
      { k: 'imp', n: 'Impares', min: -24, max: 24, d: 0, u: ' dB' },
      /* Los tres barridos, bipolares: en el centro no hacen nada. */
      { k: 'bar', n: 'Barrido', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'sus', n: 'Sostenido', min: 0, max: 100, d: 40, u: ' %' },
      { k: 'rel', n: 'Liberación', min: 0.005, max: 8, d: 0.1, u: ' s', log: 1 },
      { k: 'batk', n: 'Barrido ataque', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'bcai', n: 'Barrido caída', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'vsens', n: 'Sens. vel.', min: 0, max: 1, d: 0.7 },
      { k: 'vbri', n: 'Vel. brillo', min: 0, max: 100, d: 40, u: ' %' },
      { k: 'anch', n: 'Anchura', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'l1s', n: 'Forma 1', min: 0, max: 4, d: 0, step: 1, sw: HO_FORMAS },
      { k: 'l1sy', n: 'Sinc 1', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
      { k: 'l1r', n: 'Vel. 1', min: 0.02, max: 40, d: 2, u: ' Hz', log: 1 },
      { k: 'l1dv', n: 'División 1', min: 0, max: 9, d: 4, step: 1, sw: HO_DIVN },
      { k: 'l2s', n: 'Forma 2', min: 0, max: 4, d: 3, step: 1, sw: HO_FORMAS },
      { k: 'l2sy', n: 'Sinc 2', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
      { k: 'l2r', n: 'Vel. 2', min: 0.02, max: 40, d: 0.4, u: ' Hz', log: 1 },
      { k: 'l2dv', n: 'División 2', min: 0, max: 9, d: 2, step: 1, sw: HO_DIVN },
      { k: 'l3s', n: 'Forma 3', min: 0, max: 4, d: 1, step: 1, sw: HO_FORMAS },
      { k: 'l3sy', n: 'Sinc 3', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'] },
      { k: 'l3r', n: 'Vel. 3', min: 0.02, max: 40, d: 0.12, u: ' Hz', log: 1 },
      { k: 'l3dv', n: 'División 3', min: 0, max: 9, d: 1, step: 1, sw: HO_DIVN },
      { k: 'm1s', n: 'Origen 1', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm1d', n: 'Destino 1', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm1a', n: 'Cantidad 1', min: -1, max: 1, d: 0 }, mtxMultParam(1, [0, 1, 2]),
      { k: 'm2s', n: 'Origen 2', min: 0, max: 9, d: 1, step: 1, sw: TX_SRC },
      { k: 'm2d', n: 'Destino 2', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm2a', n: 'Cantidad 2', min: -1, max: 1, d: 0 }, mtxMultParam(2, [0, 1, 2]),
      { k: 'm3s', n: 'Origen 3', min: 0, max: 9, d: 2, step: 1, sw: TX_SRC },
      { k: 'm3d', n: 'Destino 3', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm3a', n: 'Cantidad 3', min: -1, max: 1, d: 0 }, mtxMultParam(3, [0, 1, 2]),
      { k: 'm4s', n: 'Origen 4', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm4d', n: 'Destino 4', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm4a', n: 'Cantidad 4', min: -1, max: 1, d: 0 }, mtxMultParam(4, [0, 1, 2]),
      { k: 'm5s', n: 'Origen 5', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm5d', n: 'Destino 5', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm5a', n: 'Cantidad 5', min: -1, max: 1, d: 0 }, mtxMultParam(5, [0, 1, 2]),
      { k: 'm6s', n: 'Origen 6', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm6d', n: 'Destino 6', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm6a', n: 'Cantidad 6', min: -1, max: 1, d: 0 }, mtxMultParam(6, [0, 1, 2]),
      { k: 'm7s', n: 'Origen 7', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm7d', n: 'Destino 7', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm7a', n: 'Cantidad 7', min: -1, max: 1, d: 0 }, mtxMultParam(7, [0, 1, 2]),
      { k: 'm8s', n: 'Origen 8', min: 0, max: 9, d: 0, step: 1, sw: TX_SRC },
      { k: 'm8d', n: 'Destino 8', min: 0, max: 13, d: 0, step: 1, sw: TX_DST },
      { k: 'm8a', n: 'Cantidad 8', min: -1, max: 1, d: 0 }, mtxMultParam(8, [0, 1, 2]),
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -12, u: ' dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'texcel-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) {
          st[k] = v;
          if (k === 'graf') { node.port.postMessage({ t: 'graf', v: v || {} }); return; }
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'x' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     Mixtronium · subarmónicos a la manera del Mixtur-Trautonium de Oskar Sala.
     Ver el banner del worklet. El panel sale de `hPanel` con un `layout` que
     depende del dispositivo: los cuatro mandos de divisor son los de la
     MIXTURA puesta —doce parámetros, cuatro a la vista—, y el Schlagwerk no
     enseña la frecuencia más que en LIBRE, que es el único modo que la usa.
     Los dos conmutadores que deciden eso repintan la cadena desde su `hook`.
     Los tres LFOs y la matriz son los de HarmOSC, por `lfos` y `matriz` de
     `hPanel`. La cinta con la que nació se quitó el mismo día.
     ------------------------------------------------------------------------ */
  mixtronium: {
    resumen: 'Subarmónicos inspirados en el Mixtur-Trautonium',
    resumenEn: 'Subharmonics inspired by the Mixtur-Trautonium',
    n: 'Mixtronium',
    layout: dev => {
      const m = Math.max(0, Math.min(2, Math.round(+dev.params.mix || 0))) + 1;
      const golpe = i => {
        const q = 's' + i, mo = Math.round(+dev.params[q + 'm'] || 0);
        const t = 'SCHLAGWERK ' + (i === 1 ? 'I' : 'II');
        /* Apagado no enseña más que el conmutador: un mando que no hace nada
           en el modo puesto no se enseña. */
        if (!mo) return { t, sw: [q + 'm'], swDer: 1 };
        return { t, sw: [q + 'm', q + 'd'], swDer: 1,
          cols: [[[q + 'a', 'Ataque'], [q + 'r', 'Caída']],
            mo === 2 ? [[q + 'f', 'Frec.'], [q + 'c', 'Cantidad']] : [[q + 'c', 'Cantidad']]] };
      };
      return [
        /* El manual en una sección: afinación, presión, portamento y vibrato,
           con el conmutador del portamento colgado de la primera fila. */
        { t: 'MANUAL', sw: ['pmod'], swDer: 1,
          cols: [['oct', 'fin', 'psens'], ['port', 'rel'], ['vibP', 'vibF']] },
        /* Los niveles arriba y, debajo de cada uno, su divisor: la columna de
           un subarmónico es una columna. El ruido, debajo del principal. */
        { t: 'MIXTURAS', sw: ['mix'], swDer: 1,
          rows: [['nP', 'n1', 'n2', 'n3', 'n4'],
            ['ruido', ['d' + m + '1', 'Div. A'], ['d' + m + '2', 'Div. B'], ['d' + m + '3', 'Div. C'], ['d' + m + '4', 'Div. D']]],
          botones: [{ t: 'Random', ico: MM_DADO,
            h: 'Sortea los divisores de la mixtura puesta y los niveles de los subarmónicos. El principal y el ruido no se tocan.',
            fn: () => mxAzarMixtura(dev) }] },
        { t: 'FORMANTES', cols: [1, 2, 3, 4].map(j => ['ff' + j, 'fq' + j, 'fn' + j]), swDer: 1,
          botones: [{ t: 'Random', ico: MM_DADO,
            h: 'Sortea las frecuencias, en orden, las resonancias y los niveles de los cuatro formantes, éstos hasta el 100 %.',
            fn: () => mxAzarFormantes(dev) }] },
        golpe(1), golpe(2),
        { t: 'LFO', lfos: [1, 2, 3] },
        { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: MX_DST_GRUPOS } },
        { t: 'SALIDA', cols: [['dir', 'vol']] }
      ];
    },
    p: [
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
      { k: 'fin', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
      { k: 'psens', n: 'Sens. presión', min: 0, max: 100, d: 80, u: ' %' },
      { k: 'pmod', n: 'Portamento', min: 0, max: 1, d: 0, step: 1, sw: ['LEGATO', 'SIEMPRE'] },
      { k: 'port', n: 'Glide', min: 0, max: 2, d: 0.08, u: ' s' },
      { k: 'rel', n: 'Liberación', min: 0.005, max: 4, d: 0.15, u: ' s', log: 1 },
      { k: 'vibP', n: 'Vibrato', min: 0, max: 100, d: 0, u: ' ct' },
      { k: 'vibF', n: 'Vel. vibrato', min: 0.5, max: 12, d: 5.5, u: ' Hz', log: 1 },
      { k: 'mix', n: 'Mixtura', min: 0, max: 2, d: 0, step: 1, sw: ['I', 'II', 'III'],
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      ...mxDivisoresParams(),
      { k: 'nP', n: 'Principal', min: 0, max: 100, d: 80, u: ' %' },
      { k: 'n1', n: 'Sub. A', min: 0, max: 100, d: 60, u: ' %' },
      { k: 'n2', n: 'Sub. B', min: 0, max: 100, d: 45, u: ' %' },
      { k: 'n3', n: 'Sub. C', min: 0, max: 100, d: 35, u: ' %' },
      { k: 'n4', n: 'Sub. D', min: 0, max: 100, d: 25, u: ' %' },
      { k: 'ruido', n: 'Ruido', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'ff1', n: 'Frec. 1', min: 80, max: 8000, d: 700, u: ' Hz', log: 1 },
      { k: 'fq1', n: 'Reson. 1', min: 0, max: 100, d: 45, u: ' %' },
      { k: 'fn1', n: 'Nivel 1', min: 0, max: 400, d: 100, u: ' %' },
      { k: 'ff2', n: 'Frec. 2', min: 80, max: 8000, d: 1250, u: ' Hz', log: 1 },
      { k: 'fq2', n: 'Reson. 2', min: 0, max: 100, d: 45, u: ' %' },
      { k: 'fn2', n: 'Nivel 2', min: 0, max: 400, d: 70, u: ' %' },
      { k: 'ff3', n: 'Frec. 3', min: 80, max: 8000, d: 2500, u: ' Hz', log: 1 },
      { k: 'fq3', n: 'Reson. 3', min: 0, max: 100, d: 40, u: ' %' },
      { k: 'fn3', n: 'Nivel 3', min: 0, max: 400, d: 45, u: ' %' },
      { k: 'ff4', n: 'Frec. 4', min: 80, max: 8000, d: 4000, u: ' Hz', log: 1 },
      { k: 'fq4', n: 'Reson. 4', min: 0, max: 100, d: 35, u: ' %' },
      { k: 'fn4', n: 'Nivel 4', min: 0, max: 400, d: 25, u: ' %' },
      { k: 'dir', n: 'Directo', min: 0, max: 100, d: 35, u: ' %' },
      ...mxGolpeParams(1), ...mxGolpeParams(2),
      ...mxModParams(),
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -12, u: ' dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'mixtronium-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      /* Lo que no es un parámetro sino un CONTINUO: la rueda, la expresión
         (CC11), la modulación (CC1) y la presión en vivo. Los tres primeros los
         manda el planificador desde los carriles del clip con su instante, y
         ese instante se respeta; la presión llega de la entrada MIDI. */
      const CONTINUOS = { bend: 1, expr: 1, mod: 1, at: 1 };
      const h = {
        out: node, node, st, est: null,
        set(k, v, t) {
          if (CONTINUOS[k]) {
            node.port.postMessage({ t: 'cc', k, v: +v, f: t != null ? Math.round(t * ctx.sampleRate) : 0 });
            return;
          }
          st[k] = v; node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'm' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); },
        /* La expresión que llega del teclado en vivo. */
        expresion(k, v) { h.set(k, v); }
      };
      return h;
    }
  },
  /* --------------------------------------------------------------------------
     3O3 · la TB-303 de Open303, con su secuenciador
     El motor es el de Open303, de Robin Schmidt (ver el banner 3O3 del
     worklet). Los siete mandos de la 303 —Afinación, Corte, Resonancia, Env.
     mod, Caída, Acento y la forma de onda— con los recorridos y los valores de
     fábrica del plugin de Open303; el Deslizar y el Filtro son de Open303 y la
     303 no los tenía a la vista. El secuenciador son las claves de TBStep
     (`tbsParams`): encendido, el motor toca sus pasos en vez de las notas de
     los clips (ver `tbsVirtual`); apagado, se toca por MIDI como cualquier
     instrumento. Un acento, velocidad 100 o más; un deslizar, una nota que
     empieza con la anterior pulsada.
     ------------------------------------------------------------------------ */
  tb303: {
    resumen: 'La TB-303 de Open303, con su secuenciador',
    resumenEn: 'The Open303 TB-303, with its sequencer',
    n: '3O3',
    layout: dev => [
      { t: 'OSCILADOR', cols: [['wav', 'tun']] },
      { t: 'FILTRO', sw: ['flt'], swDer: 1, cols: [['cut', 'res'], ['env', 'dec']] },
      { t: 'ACENTO', cols: [['acc', 'sld']] },
      { t: 'SALIDA', cols: [['vol']] }
    ].concat(tbsSecciones(dev, true, '3O3')),
    p: [
      { k: 'wav', n: 'Forma', min: 0, max: 100, d: 0, u: ' %', sec: 'OSCILADOR',
        h: 'De la sierra (0 %) a la cuadrada (100 %) de la 303, fundidas. El aparato tenía un conmutador de dos posiciones.' },
      { k: 'tun', n: 'Afinación', min: 400, max: 480, d: 440, u: ' Hz', sec: 'OSCILADOR',
        h: 'La frecuencia del La4.' },
      { k: 'cut', n: 'Corte', min: 314, max: 2394, d: 500, u: ' Hz', log: 1, sec: 'FILTRO',
        h: 'El corte del filtro sin envolvente. El recorrido es el que midió Open303 en el mando de una 303.' },
      { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 50, u: ' %', sec: 'FILTRO' },
      { k: 'env', n: 'Env. mod', min: 0, max: 100, d: 25, u: ' %', sec: 'FILTRO',
        h: 'Cuánto abre el filtro la envolvente en cada nota.' },
      { k: 'dec', n: 'Caída', min: 200, max: 2000, d: 400, u: ' ms', log: 1, sec: 'FILTRO',
        h: 'Lo que tarda en cerrarse la envolvente del filtro en las notas sin acento; las acentuadas caen siempre en 200 ms, como en la 303.' },
      { k: 'flt', n: 'Filtro', min: 0, max: 2, d: 0, step: 1, sw: ['303', '18 dB', '24 dB'], sinApagado: 1, sec: 'FILTRO',
        h: '303, el filtro de la 303 que escribió Open303; 18 dB y 24 dB, la escalera de cuatro polos con la salida en la tercera o la cuarta etapa.' },
      { k: 'acc', n: 'Acento', min: 0, max: 100, d: 50, u: ' %', sec: 'ACENTO',
        h: 'Cuánto suben el volumen y el filtro las notas con acento: las de velocidad 100 o más.' },
      { k: 'sld', n: 'Deslizar', min: 5, max: 300, d: 60, u: ' ms', log: 1, sec: 'ACENTO',
        h: 'Lo que tarda el tono en llegar a la nota nueva cuando una nota empieza con la anterior pulsada. La constante de tiempo; 60 ms es lo de Open303.' },
      { k: 'vol', n: 'Volumen', min: -60, max: 0, d: -6, u: ' dB', sec: 'SALIDA' },
      { k: 'seq', n: 'Secuenciador', min: 0, max: 1, d: 1, step: 1, sw: ['APAGADO', 'ENCENDIDO'], sec: 'SECUENCIA', noauto: 1,
        h: 'Encendido, 3O3 toca sus dieciséis pasos con el transporte y no hace caso de las notas de los clips. Apagado, se toca por MIDI.',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      ...tbsParams()
    ],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'tb303-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      let n = 0;
      const h = {
        out: node, node,
        set(k, v, t) {
          if (k === 'bend') { node.port.postMessage({ t: 'cc', k, v: +v, f: t != null ? Math.round(t * ctx.sampleRate) : 0 }); return; }
          if (typeof v !== 'number' && typeof v !== 'string') return;
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 't' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
      return h;
    }
  },
  /* --------------------------------------------------------------------------
     ANS58 · la placa de Murzin. Ver el banner del worklet. El panel sale de
     `hPanel` con un `layout`: la miniatura de la placa va en PLACA por
     `propio` —se pulsa y abre el editor grande—, la duración enseña segundos
     o compases según la sincronía —su `hook` repinta—, y las veinte
     fotocélulas son deslizadores, como los armónicos de HarmOSC.
     ------------------------------------------------------------------------ */
  /* PdSynth y PdDrums: un parche de Pure Data como instrumento (ver PDBOX ·
     PURE DATA DENTRO). Las notas de la pista le llegan por [notein]; el
     parche hace su polifonía. Los mismos parámetros que PdFX, más el
     volumen. */
  /* PdSynth y PdDrums: un parche de Pure Data como instrumento (ver PDBOX ·
     PURE DATA DENTRO). Las notas de la pista le llegan por [notein]; el
     parche hace su polifonía. Los mismos parámetros que PdFX, más el
     volumen. */
  pdsynth: pdFichaInst('PdSynth', 'Pure Data dentro: un parche de Pd como sintetizador', 'Pure Data inside: a Pd patch as a synth'),
  pddrums: Object.assign(pdFichaInst('PdDrums', 'Pure Data dentro: un parche de Pd como caja de ritmos', 'Pure Data inside: a Pd patch as a drum machine', 'drums'), { fam: 'drum' }),
  ans58: {
    resumen: 'Fotoeléctrico, inspirado en el ANS de Murzin',
    resumenEn: 'Photoelectric, inspired by Murzin\'s ANS',
    n: 'ANS58',
    layout: dev => {
      const alTempo = +dev.params.sinc > 0.5;
      const bandas = []; for (let b = 1; b <= 20; b++) bandas.push('b' + b);
      return [
        { t: 'PLACA', sw: ['sinc', 'lect'], swDer: 1, propio: ansMiniatura, propioLado: 1,
          cols: [[alTempo ? 'comp' : 'dur', 'ini']] },
        { t: 'TONO', cols: [['oct', 'fin', 'bri'], ['mpr']] },
        { t: 'ENVOLVENTE', cols: [['atk', 'rel', 'vsens']] },
        { t: 'FOTOCÉLULAS', rows: [bandas.concat(['mC', 'mF'])],
          botones: [{ t: 'Random', ico: MM_DADO,
            h: 'Sortea las veinte fotocélulas. Los macros no se tocan.',
            fn: () => ansAzar(dev) }] },
        { t: 'LFO', lfos: [1, 2, 3] },
        { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: ANS_DST_GRUPOS } },
        { t: 'SALIDA', cols: [['vol']] }
      ];
    },
    p: [
      { k: 'placa', n: 'Placa', d: ansPlacaDefecto(), hidden: 1 },
      { k: 'sinc', n: 'Tempo de la placa', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'],
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'dur', n: 'Duración', min: 0.2, max: 60, d: 8, u: ' s', log: 1 },
      { k: 'comp', n: 'Compases', min: 0, max: ANS_COMP_N.length - 1, d: 4, step: 1, sw: ANS_COMP_N },
      { k: 'lect', n: 'Lectura', min: 0, max: 2, d: 0, step: 1, sw: ['UNA VEZ', 'BUCLE', 'VAIVÉN'] },
      { k: 'ini', n: 'Inicio', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
      { k: 'fin', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
      { k: 'bri', n: 'Brillo', min: -12, max: 12, d: 0, u: ' dB/oct' },
      { k: 'atk', n: 'Ataque', min: 0.001, max: 4, d: 0.02, u: ' s', log: 1 },
      { k: 'rel', n: 'Liberación', min: 0.01, max: 8, d: 0.6, u: ' s', log: 1 },
      { k: 'vsens', n: 'Sens. vel.', min: 0, max: 1, d: 0.7 },
      ...ansParams(),
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -12, u: ' dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'ans58-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      const h = {
        out: node, node, st, est: null,
        set(k, v) {
          st[k] = v;
          /* La placa viaja decodificada y entera: el worklet no sabe de base64. */
          if (k === 'placa') { node.port.postMessage({ t: 'placa', v: ansDescodificar(v) }); return; }
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'a' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
      node.port.onmessage = e => { const m = e.data; if (m && m.t === 'est') h.est = m; };
      return h;
    }
  },
  /* --------------------------------------------------------------------------
     FourMS · el Ensemble Oscillator de 4ms Company y Matthias Puech. Ver los
     banners FOURMS del worklet y de la interfaz. El panel sale de `hPanel`;
     el visor, con el desplegable de escala, entra por `propio`: un `elige`
     haría reservar su renglón a las otras diez secciones y FILTRO pasaría de
     los 234. Las tres formas —Twist, Warp y Cruzada— viven en UNA sección,
     FORMA, una por fila y cada una con su conmutador de modo al lado
     (`swFilas`); lo pidió Lord Labsubs el 24-sep-2026 —eran tres secciones
     de un mando—.
     ------------------------------------------------------------------------ */
  fourms: {
    resumen: 'Basado en el Ensemble Oscillator de 4ms',
    resumenEn: 'Based on the 4ms Ensemble Oscillator',
    n: 'FourMS',
    layout: dev => {
      const mono = +dev.params.mono > 0.5;
      /* El Empuje sólo con un modelo que sature: en el LIMPIO no hace nada. El
         conmutador de modelo ya redibuja el panel. */
      const empuje = Math.round(+dev.params.fMod || 0) > 0;
      return [
        { t: 'ENSAMBLE', sw: ['est'], swDer: 1, propio: fmsVisor, propioLado: 1,
          cols: [['raiz', 'disp'], ['desaf', 'bal'], ['nosc', 'cont']] },
        { t: 'FORMA', sw: ['tMod', 'wMod', 'xMod'], swFilas: 1, rows: [['tw'], ['wa'], ['xm']] },
        { t: 'TONO', sw: ['mono'], swDer: 1, cols: [mono ? ['oct', 'fino', 'gl'] : ['oct', 'fino'], ['mpr']] },
        { t: 'FILTRO', sw: ['fMod', 'ft'], swDer: 1, cols: [['cut', 'res', 'fKey'], empuje ? ['fEnv', 'fVel', 'fDrv'] : ['fEnv', 'fVel']] },
        { t: 'ENV. FILTRO', cols: [[['fa', 'Ataque'], ['fd', 'Caída']], [['fs', 'Sostenido'], ['fr', 'Liberación']]] },
        { t: 'ENVOLVENTE', cols: [['a', 'd', 'vVol'], ['s', 'r']] },
        { t: 'LFO', lfos: [1, 2, 3] },
        { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, grupos: FMS_DST_GRUPOS } },
        { t: 'SALIDA', cols: [['vol']] }
      ];
    },
    p: [
      { k: 'esc', n: 'Escala', min: 0, max: 29, d: 2, step: 1, format: v => T(FMS_ESC_N[Math.max(0, Math.min(29, Math.round(v)))]) },
      { k: 'raiz', n: 'Raíz', min: 0, max: 48, d: 0, u: ' st' },
      { k: 'disp', n: 'Dispersión', min: 0, max: 100, d: 20, u: ' %' },
      { k: 'desaf', n: 'Desafinación', min: 0, max: 100, d: 10, u: ' %' },
      { k: 'bal', n: 'Balance', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'nosc', n: 'Osciladores', min: 1, max: 16, d: 8, step: 1 },
      { k: 'cont', n: 'Continuo', min: 0, max: 100, d: 87, u: ' %' },
      { k: 'est', n: 'Estéreo', min: 0, max: 3, d: 0, step: 1, sw: ['ALTERNOS', 'GRAVES | AGUDOS', 'GRAVE | RESTO', 'MONO'], sinApagado: 1 },
      { k: 'tMod', n: 'Modo de twist', min: 0, max: 2, d: 0, step: 1, sw: ['REALIMENTACIÓN', 'PULSAR', 'CRUSH'], sinApagado: 1 },
      { k: 'tw', n: 'Twist', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'wMod', n: 'Modo de warp', min: 0, max: 2, d: 0, step: 1, sw: ['PLIEGUE', 'CHEBYSHEV', 'TRAMOS'], sinApagado: 1 },
      { k: 'wa', n: 'Warp', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'xMod', n: 'Modo de cruzada', min: 0, max: 2, d: 1, step: 1, sw: ['DEL GRAVE', 'EN CADENA', 'DEL AGUDO'], sinApagado: 1 },
      { k: 'xm', n: 'Cruzada', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'oct', n: 'Octava', min: -3, max: 3, d: 0, step: 1 },
      { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct' },
      { k: 'gl', n: 'Glide', min: 0, max: 2, d: 0.05, u: ' s' },
      { k: 'mpr', n: 'Rango MPE', min: 0, max: 96, d: 48, step: 1, u: ' st' },
      { k: 'mono', n: 'Voces', min: 0, max: 1, d: 0, step: 1, sw: ['POLI', 'MONO'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'fMod', n: 'Modelo de filtro', min: 0, max: 4, d: 0, step: 1, sw: FIL_MODELOS,
        hook(dev, v) {
          const nT = Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(v) || 0))]);
          if (Math.round(+dev.params.ft || 0) >= nT) { dev.params.ft = 0; applyDev(dev, 'ft', 0, true); }
          if (typeof renderChain === 'function') renderChain();
        } },
      { k: 'ft', n: 'Respuesta', min: 0, max: 2, d: 0, step: 1, sw: ['BAJO', 'BANDA', 'ALTO'], sinApagado: 1,
        nDe: dev => Math.min(3, FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(dev.params.fMod) || 0))]) },
      { k: 'cut', n: 'Corte', min: 20, max: 20000, d: 20000, u: 'Hz', log: 1 },
      { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fKey', n: 'Seguim. teclado', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fEnv', n: 'Env. filtro', min: -100, max: 100, d: 0, u: ' %' },
      { k: 'fVel', n: 'Vel. filtro', min: 0, max: 100, d: 0, u: ' %' },
      /* Cuánto se empuja la señal contra la saturación del modelo. En el
         LIMPIO no hay ninguna y el panel no lo enseña. */
      { k: 'fDrv', n: 'Empuje', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fa', n: 'Ataque filtro', min: 0.001, max: 4, d: 0.002, u: ' s', log: 1 },
      { k: 'fd', n: 'Caída filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 'fs', n: 'Sostenido filtro', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'fr', n: 'Liberación filtro', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 'a', n: 'Ataque', min: 0.001, max: 8, d: 0.005, u: ' s', log: 1 },
      { k: 'd', n: 'Caída', min: 0.005, max: 8, d: 0.3, u: ' s', log: 1 },
      { k: 's', n: 'Sostenido', min: 0, max: 100, d: 100, u: ' %' },
      { k: 'r', n: 'Liberación', min: 0.005, max: 12, d: 0.3, u: ' s', log: 1 },
      { k: 'vVol', n: 'Vel. volumen', min: 0, max: 100, d: 70, u: ' %' },
      ...fmsModParams(),
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -12, u: ' dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'fourms-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) { st[k] = v; node.port.postMessage({ t: 'p', k, v: +v }); },
        noteOn(t, pitch, vel) {
          const id = 'f' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): con esto, el motor le
           manda las curvas de cada nota y la entrada MPE, la de cada dedo. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     ELEMENTAL · Elements de Mutable Instruments, con su firmware compilado
     (banner ELEMENTAL · EL MOTOR del worklet): tres excitadores, tres
     resonadores y el modo OMINOUS, la reverb del módulo, de una a cuatro
     voces, tres LFOs y la matriz.
     ------------------------------------------------------------------------ */
  elemental: {
    resumen: 'Modelado físico de MI Elements',
    resumenEn: 'Physical modelling from MI Elements',
    n: 'Elemental',
    layout: elmLayout,
    p: elmParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'elemental-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) { st[k] = v; node.port.postMessage({ t: 'p', k, v: +v }); },
        noteOn(t, pitch, vel) {
          const id = 'e' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     CHORAIL · vocales cantadas por formantes, de un solista a un coro
     (banner CHORAIL · EL MOTOR del worklet; la ficha y el dibujo, en
     CHORAIL · la ficha, el panel y el dibujo de las vocales).
     ------------------------------------------------------------------------ */
  choirucca: {
    resumen: 'Voz y coro por formantes',
    resumenEn: 'Formant voice and choir',
    n: 'Chorail',
    layout: crLayout,
    p: crParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'choirucca-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'c', k, v: +v });
            return;
          }
          st[k] = v;
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'c' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'c', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     BISHOP · FM de seis operadores con el motor de Dexed compilado (banner
     BISHOP · EL MOTOR del worklet). Lee y escribe voces y bancos .syx del
     DX7; la voz son los parámetros (BISHOP · la voz, el panel y los .syx).
     ------------------------------------------------------------------------ */
  bishop: {
    resumen: 'FM de seis operadores, lee voces .syx',
    resumenEn: 'Six-operator FM, reads .syx voices',
    n: 'Bishop',
    layout: bshLayout,
    p: bshParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'bishop-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {}, vced = bshInit();
      let n = 0, pend = false;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      const ctl = (k, v) => node.port.postMessage({ t: 'ctl', k, v: Math.round(v) });
      /* Los cambios del patch se juntan y salen en un mensaje: cargar una voz
         son 156 `set` seguidos. Antes de una nota sale lo que haya. */
      const enviar = () => { if (!pend) return; pend = false; bshVced(st, vced); node.port.postMessage({ t: 'patch', v: vced.slice() }); };
      const pedir = () => { if (pend) return; pend = true; queueMicrotask(enviar); };
      /* La matriz y sus LFOs (MATRIZ DE LOS MOTORES COMPILADOS), el tempo y
         el reinicio de los LFOs van al worklet tal cual. */
      const MTX_K = /^(l[1-3](s|r|sy|dv)|m[1-8][sdax])$/;
      const CTL = {
        pb: v => { ctl(5, v); ctl(6, v); }, mpr: v => ctl(22, v),
        por: v => ctl(7, Math.round(+v * 127 / 99)), gli: v => ctl(8, +v > 0.5 ? 1 : 0),
        voc: v => ctl(19, v), mono: v => ctl(20, +v > 0.5 ? 1 : 0),
        mot: v => ctl(18, BSH_MOTOR_CTL[Math.max(0, Math.min(2, Math.round(+v) || 0))]),
        fino: v => ctl(17, (+v || 0) / 1200 * 16777216),
        cut: () => node.port.postMessage({ t: 'fx', c: Math.max(0, Math.min(1, (+st.cut || 0) / 100)), r: Math.max(0, Math.min(1, (+st.res || 0) / 100)) }),
        vol: v => node.port.postMessage({ t: 'vol', v: Math.pow(10, (+v || 0) / 20) })
      };
      CTL.res = CTL.cut;
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          if (k === 'bpm' || k === 'lfoReset' || MTX_K.test(k)) { node.port.postMessage({ t: 'm', k, v: +v }); return; }
          if (BSH_IDX[k] || k === 'nom' || /^o[1-6]on$/.test(k)) { pedir(); return; }
          if (CTL[k]) CTL[k](v);
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'b' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     OBI · polifónico analógico virtual con el motor de OB-Xf compilado (banner
     OBI · EL MOTOR del worklet). Lee .fxp y .fxb de OB-Xf y de OB-Xd y
     escribe .fxp; el patch son los parámetros (OBI · el patch, el panel y
     los .fxp).
     ------------------------------------------------------------------------ */
  obi: {
    resumen: 'Polifónico analógico de dos osciladores, lee .fxp',
    resumenEn: 'Two-oscillator analog polysynth, reads .fxp',
    n: 'Obi',
    layout: obiLayout,
    p: obiParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'obi-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* Los cambios del patch se juntan y salen en un mensaje: cargar un
         preset son 104 `set` seguidos. Antes de una nota sale lo que haya. */
      const pend = new Map(); let pedido = false;
      const enviar = () => {
        pedido = false; if (!pend.size) return;
        const d = []; pend.forEach((v, i) => d.push(i, v)); pend.clear();
        node.port.postMessage({ t: 'v', d });
      };
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          if (k === 'lfoReset' || /^(l[1-3](s|r|sy|dv)|m[1-8][sdax])$/.test(k)) { node.port.postMessage({ t: 'm', k, v: +v }); return; }
          const i = OBI_IDX[k];
          if (i !== undefined) { pend.set(i, obiNorm(i, v)); if (!pedido) { pedido = true; queueMicrotask(enviar); } return; }
          if (k === 'gan') node.port.postMessage({ t: 'gan', v: Math.pow(10, (+v || 0) / 20) });
          else if (k === 'bpm') node.port.postMessage({ t: 'bpm', v: +v });
          else if (k === 'mpr') node.port.postMessage({ t: 'mpr', v: +v });
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'o' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): la inflexión. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     MORTY · la Matrix-6 y la Matrix-1000, con el motor de Matrix-6000
     compilado (banner MORTY · EL MOTOR del worklet). Cada mando del sonido es
     un byte de su .syx (MORTY · el sonido, el panel y los .syx).
     ------------------------------------------------------------------------ */
  morty: {
    resumen: 'Matrix-6 y Matrix-1000: dos DCO y diez rutas, lee .syx',
    resumenEn: 'Matrix-6 and Matrix-1000: two DCOs, ten routings, reads .syx',
    n: 'Morty',
    layout: MORTY.layout,
    p: MORTY.params(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'morty-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* Los bytes del sonido se juntan y salen en un mensaje: cargar un preset
         son 126 `set` seguidos. Antes de una nota sale lo que haya. */
      const pend = new Map(); let pedido = false;
      const enviar = () => {
        pedido = false; if (!pend.size) return;
        const d = []; pend.forEach((v, i) => d.push(i, v)); pend.clear();
        node.port.postMessage({ t: 'v', d });
      };
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          const i = MORTY.IDX[k];
          if (i !== undefined) { pend.set(i, Math.round(+v) || 0); if (!pedido) { pedido = true; Promise.resolve().then(enviar); } return; }
          if (k !== 'nom' && k !== 'env' && k !== 'lfo') node.port.postMessage({ t: 'o', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'm' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): inflexión, presión y deslizamiento. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     RETROCHIPS · los chips de nueve consolas con el motor de CRT-4 compilado
     (banner RETROCHIPS · EL MOTOR del worklet): cada consola con sus dieciséis
     sonidos, sus dos kits y su efecto (RETROCHIPS · las consolas, el panel y
     los textos).
     ------------------------------------------------------------------------ */
  retrochips: {
    resumen: 'Nueve chips de consola, de la 2600 a la N64',
    resumenEn: 'Nine console sound chips, 2600 to N64',
    n: 'Retrochips',
    layout: rtcLayout,
    p: rtcParams(),
    build(ctx, host, dev) {
      const node = nuevoWorklet(ctx, 'retrochips-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      if (dev && dev.params) Object.assign(st, dev.params);
      let n = 0, pend = false;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* La consola, el sonido y los mandos salen juntos en un mensaje: cargar
         un preset son quince `set` seguidos, y el motor los quiere en orden
         (la consola, el sonido, sus mandos). Antes de una nota sale lo que haya.
         Lo que el `hook` cambia al elegir otra consola o sonido está en
         `dev.params` y no pasa por `set`: se lee de ahí al cambiar una u otro. */
      const enviar = () => { if (!pend) return; pend = false; node.port.postMessage({ t: 'est', v: rtcEstado(st) }); };
      const RTC_DE_HOOK = ['k1', 'k2', 'k3', 'k4', 'fx1', 'fx2', 'fx3', 'fx4'];
      const pedir = () => { if (pend) return; pend = true; Promise.resolve().then(enviar); };
      pedir();
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          if (k === 'bpm') { node.port.postMessage({ t: 'bpm', v: +v }); return; }
          if (k === 'vol') { st.vol = v; node.port.postMessage({ t: 'vol', v: Math.pow(10, (+v || 0) / 20) }); return; }
          st[k] = v;
          if ((k === 'con' || k === 'snd') && dev && dev.params) RTC_DE_HOOK.forEach(q => { if (q in dev.params) st[q] = dev.params[q]; });
          pedir();
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'r' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     CZ-TOP · la distorsión de fase de los Casio CZ (banner CZ-TOP · EL MOTOR
     del worklet). Lee y escribe tonos .syx del CZ-1 y de los CZ de antes; el
     tono son los valores de su panel (CZ-TOP · el tono, el panel y los .syx).
     ------------------------------------------------------------------------ */
  cztop: {
    resumen: 'Distorsión de fase de los Casio CZ, lee tonos .syx',
    resumenEn: 'Casio CZ phase distortion, reads .syx tones',
    n: 'CZ-Top',
    layout: cztLayout,
    p: cztParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'cztop-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0, pend = false;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* Los cambios del tono se juntan y salen en un mensaje: cargar un tono
         son 150 `set` seguidos. Antes de una nota sale lo que haya. */
      const enviar = () => { if (!pend) return; pend = false; node.port.postMessage({ t: 'patch', v: cztTono(st) }); };
      const pedir = () => { if (pend) return; pend = true; queueMicrotask(enviar); };
      const AJ = { voc: 1, mono: 1, pb: 1, mpr: 1, fino: 1 };
      const PROPIO = {
        por: v => node.port.postMessage({ t: 'set', k: 'por', v: +v || 0 }),
        brillo: v => node.port.postMessage({ t: 'set', k: 'brillo', v: +v || 0 }),
        kRueda: v => node.port.postMessage({ t: 'set', k: 'kRueda', v: (+v || 0) / 100 }),
        kPres: v => node.port.postMessage({ t: 'set', k: 'kPres', v: +v || 0 }),
        vol: v => node.port.postMessage({ t: 'vol', v: Math.pow(10, (+v || 0) / 20) })
      };
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          if (CZT_MTX_K.test(k)) { node.port.postMessage({ t: 'm', k, v: +v }); return; }
          if (AJ[k]) { node.port.postMessage({ t: 'set', k, v: +v }); return; }
          if (PROPIO[k]) { PROPIO[k](v); return; }
          if (k !== 'ln' && k !== 'env') pedir();
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'c' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     OKTOWALLET · síntesis por ondículas (banner OKTOWALLET · EL MOTOR del
     worklet). El ciclo se parte en once bandas de ondículas: el motor A
     filtra una onda por bandas, el B la compone banda a banda. Los mandos,
     el panel y el dibujo, en OKTOWALLET · los mandos, el panel y el dibujo.
     ------------------------------------------------------------------------ */
  oktowallet: {
    resumen: 'Síntesis por ondículas: once bandas, sustractiva y aditiva',
    resumenEn: 'Wavelet synthesis: eleven bands, subtractive and additive',
    n: 'Oktowallet',
    layout: okwLayout,
    p: okwParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'oktowallet-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = {};
      let n = 0;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'o' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     PADSONIQ · el sintetizador de PADsynth: las tablas se hacen en la página
     (PADSONIQ · el sonido, el panel y las tablas) y las voces las leen en el
     worklet (PADSONIQ · EL MOTOR).
     ------------------------------------------------------------------------ */
  padsoniq: {
    resumen: 'Pads y texturas de armónicos ensanchados',
    resumenEn: 'Pads and textures from widened harmonics',
    n: 'Padsoniq',
    layout: padsLayout,
    p: padsParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'padsoniq-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = Object.assign({}, padsDefecto());
      const fuera = esFueraDeLinea(ctx), sr = ctx.sampleRate;
      let n = 0, hecho = '', reloj = 0, pedido = false, primera = true;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* Las tablas: al exportar, ya (antes de que empiece el render); en vivo,
         en un Worker, la primera vez enseguida y luego a los 200 ms del
         último cambio. Sólo se mandan si son otras. */
      const mandar = o => { node.port.postMessage({ t: 'tab', o }); };
      const generar = () => {
        reloj = 0; pedido = false;
        const { clave } = padsClave(st, sr);
        if (clave === hecho) return;
        hecho = clave;
        if (fuera) { mandar(padsTablas(st, sr)); return; }
        padsTablasLuego(st, sr, o => { if (hecho === clave) mandar(o); });
      };
      const pedir = () => {
        if (fuera || primera) { if (!pedido) { pedido = true; Promise.resolve().then(generar); } primera = false; return; }
        clearTimeout(reloj); reloj = setTimeout(generar, 200);
      };
      pedir();
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'bend' || k === 'mod' || k === 'expr' || k === 'at') {
            if (t != null && isFinite(t)) node.port.postMessage({ t: 'cc', f: f(t), k, v: +v });
            else node.port.postMessage({ t: 'x', k, v: +v });
            return;
          }
          st[k] = v;
          if (k === 'bpm' || k === 'lfoReset' || /^(l[1-3](s|r|sy|dv)|m[1-8][sdax])$/.test(k)) { node.port.postMessage({ t: 'm', k, v: +v }); return; }
          if (k === 'gan') { node.port.postMessage({ t: 'gan', v: Math.pow(10, (+v || 0) / 20) * PADS_TRIM }); return; }
          const i = PADS_IDX[k]; if (i === undefined) return;
          if (PADS_P[i][9]) pedir(); else node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          /* Unas tablas pedidas y aún no hechas salen ya, antes que la nota. */
          if (pedido) generar();
          const id = 'p' + (++n);
          node.port.postMessage({ t: 'on', f: f(t), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA). */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', f: f(t), id, k, v: +v }); },
        expresion(k, v) { node.port.postMessage({ t: 'x', k, v: +v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     BORG · órgano de ruedas fónicas con el motor de setBfree compilado
     (banner BORG · EL MOTOR del worklet), con su previo, su reverb y su
     altavoz giratorio. Lee y escribe los .pgm de setBfree; el registro son
     los parámetros (BORG · los registros, el panel y los .pgm).
     ------------------------------------------------------------------------ */
  borg: {
    resumen: 'Órgano de ruedas fónicas con altavoz giratorio, lee .pgm',
    resumenEn: 'Tonewheel organ with rotary speaker, reads .pgm',
    n: 'Borg',
    layout: borgLayout,
    p: borgParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'borg-proc', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const st = Object.assign({}, BORG_DEF);
      let n = 0, expr = 1;
      const f = t => Math.round((t == null ? ctx.currentTime : t) * ctx.sampleRate);
      /* Los cambios se juntan y salen en un mensaje (un registro son cincuenta
         `set` seguidos); antes de una nota sale lo que haya. */
      const pc = new Map(), pg = new Map(); let pedido = false;
      const enviar = () => {
        pedido = false;
        if (pc.size) { const d = []; pc.forEach((v, i) => d.push(i, v)); pc.clear(); node.port.postMessage({ t: 'c', d }); }
        if (pg.size) { const d = []; pg.forEach((v, i) => d.push(i, v)); pg.clear(); node.port.postMessage({ t: 'g', d }); }
      };
      const pedir = () => { if (!pedido) { pedido = true; queueMicrotask(enviar); } };
      const ctl = k => { const r = borgCtl(k, st[k], st); if (r) { pc.set(r[0], r[1]); pedir(); } };
      /* La expresión (CC 11) multiplica la del panel, como un pedal de
         expresión; la rueda y la presión son orígenes de la matriz (de
         fábrica, la rueda pone el altavoz rápido). */
      const swell = () => { pc.set(40, Math.round(Math.max(0, Math.min(1, (+st.exp || 0) * expr)) * 127)); pedir(); };
      return {
        out: node, node, st,
        set(k, v, t) {
          if (k === 'mod' || k === 'at' || k === 'expr') {
            if (k === 'expr') { expr = Math.max(0, Math.min(1, +v)); swell(); }
            node.port.postMessage({ t: 'x', k, v: +v }); return;
          }
          if (k === 'bend') return;
          st[k] = v;
          if (k === 'bpm' || k === 'lfoReset' || /^(l[1-3](s|r|sy|dv)|m[1-8][sdax])$/.test(k)) { node.port.postMessage({ t: 'm', k, v: +v }); return; }
          if (k === 'gan') { node.port.postMessage({ t: 'gan', v: Math.pow(10, (+v || 0) / 20) * BORG_TRIM }); return; }
          if (k === 'exp') { swell(); return; }
          const r = BORG_P[BORG_IDX[k]]; if (!r) return;
          if (r[1] === 'g') {
            /* la diafonía son tres claves del motor */
            if (k === 'xt') [5, 6, 7].forEach(i => pg.set(i, +v)); else pg.set(r[2], +v);
            pedir(); return;
          }
          if (r[1] !== 't') ctl(k);
        },
        noteOn(t, pitch, vel) {
          enviar();
          const id = 'g' + (++n), p = pitch | 0;
          /* El manual: el del panel, o el de debajo de un punto de división. */
          let m = Math.max(0, Math.min(2, Math.round(+st.man || 0)));
          if (m === 0 && +st.dvp > 0 && p < +st.dvp) m = 2;
          else if (m === 0 && +st.dvi > 0 && p < +st.dvi) m = 1;
          node.port.postMessage({ t: 'on', f: f(t), p, v: vel, m, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: f(t), id }); },
        /* La expresión por nota (MPE): sólo como origen de la matriz. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'xn', id, k, v: +v }); },
        expresion(k, v) { this.set(k, v); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  /* --------------------------------------------------------------------------
     FMDrums · ocho partes FM monofonicas, cada una con su maquina y su
     secuenciador euclidico. El panel es propio (`custom`) porque una rejilla de
     pads no sale de HLAYOUT, y `euc` es lo que hace que el transporte le mire
     los pads: la marca la comparte con Drammar y sustituye a la comprobacion
     por nombre que habia antes.
     ------------------------------------------------------------------------ */

  /* --------------------------------------------------------------------------
     MODULOR · el modular de ranuras. Las doce ranuras existen SIEMPRE en la
     tabla de parametros —guardado, automatizacion y guia no admiten tablas que
     crezcan en tiempo de ejecucion— y el boton «+» enciende la siguiente. El
     panel es propio (`custom`) porque las secciones aparecen y desaparecen, y
     eso no sale de una tabla estatica como `HLAYOUT`.
     ------------------------------------------------------------------------ */
  modulor: {
    resumen: 'Modular de ranuras',
    resumenEn: 'Slot-based modular',
    n: 'Modulor', custom: 1,
    p: mdlParams(),
    build(ctx) {
      const node = nuevoWorklet(ctx, 'modulor-proc', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2]
      });
      // el worklet dice que ya tiene las tablas de fábrica de WAVE
      node.port.onmessage = e => { if (e.data && e.data.t === 'wvok') waveConfirmada(ctx); };
      const st = {};
      let n = 0;
      return {
        out: node, node, st,
        set(k, v) {
          /* La tabla propia de WAVE es una cadena y va descomprimida por su
             propio mensaje; las de fábrica se mandan en cuanto una ranura
             pone el motor. */
          if (k === 'wtp') { st[k] = v; waveEntregarPropia(node, v || ''); return; }
          if (/^o[1-4]t$/.test(k) && Math.round(+v) === 6) waveEntregarFab(ctx, node);
          st[k] = v; node.port.postMessage({ t: 'p', k, v: +v });
        },
        noteOn(t, pitch, vel) {
          const id = 'm' + (++n);
          node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel, id });
          return id;
        },
        noteOff(t, id) { if (id != null) node.port.postMessage({ t: 'off', f: Math.round(t * ctx.sampleRate), id }); },
        /* La expresión por nota (ver EXPRESIÓN POR NOTA): lo que la tiene, lo
           dice con esto. */
        expr(t, id, k, v) { if (id != null) node.port.postMessage({ t: 'x', f: Math.round(t * ctx.sampleRate), id, k, v }); },
        panic() { node.port.postMessage({ t: 'panic' }); }
      };
    }
  },
  fmdrums: {
    resumen: 'Batería FM inspirada en el Model:Cycles',
    resumenEn: 'FM drums inspired by the Model:Cycles',
    n: 'FMDrums', custom: 1, fam: 'drum',
    p: [
      { k: 'pads', n: 'Pads', d: fmdPadsDefecto(), hidden: 1 },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB' }],
    build(ctx) { return instPadsWorklet(ctx, 'fmdrums-proc', fmdIndice, fmdPad, FMD_N); }
  },
  /* --------------------------------------------------------------------------
     PeakDrums · la percusión modelada de BouncingGrooves: doce pads, cada uno
     con uno de trece modelos —ocho del firmware de Peaks y cinco de
     BasicBeat— y su secuenciador euclídeo. El nodo es el de FMDrums con otro
     procesador; lo que cambia es lo que suena.
     ------------------------------------------------------------------------ */
  /* CVoltura: tensiones de control para un Eurorack (ver CVOLTURA). */
  cvoltura: {
    resumen: 'Tensiones de control para Eurorack',
    resumenEn: 'Control voltages for Eurorack',
    n: 'CVoltura',
    p: cvParams(), layout: cvLayout,
    build(ctx) { return cvConstruir(ctx); }
  },
  peakdrums: {
    resumen: 'Percusión modelada de MI Peaks y BasicBeat',
    resumenEn: 'Modelled percussion from MI Peaks and BasicBeat',
    n: 'PeakDrums', custom: 1, fam: 'drum',
    p: [
      { k: 'pads', n: 'Pads', d: pkdPadsDefecto(), hidden: 1 },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB' }],
    build(ctx) { return instPadsWorklet(ctx, 'peakdrums-proc', pkdIndice, pkdPad, PKD_N); }
  },
  /* --------------------------------------------------------------------------
     SPSDrums · las máquinas de la Elektron Machinedrum en dieciséis pads, cada
     uno con la sección de pista del aparato. El nodo es el de FMDrums y
     PeakDrums con otro procesador; lo propio es lo que suena y la ROM (ver
     SPSDRUMS · LA ROM, en la interfaz). `modo` —EMULADO u ORIGINAL— va oculto y
     es lo ÚNICO de la ROM que guarda el proyecto: la imagen se queda en el
     ordenador de quien la tiene.
     ------------------------------------------------------------------------ */
  spsdrums: {
    resumen: 'Las máquinas de la Elektron Machinedrum',
    resumenEn: 'The machines of the Elektron Machinedrum',
    n: 'SPSDrums', custom: 1, fam: 'drum',
    p: [
      { k: 'pads', n: 'Pads', d: spsPadsDefecto(), hidden: 1 },
      /* No se automatiza: es lo que se oye o no según haya un emulador del
         aparato en el ordenador, y no un mando del sonido. */
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['EMULADO', 'ORIGINAL'], hidden: 1, noauto: 1 },
      { k: 'vol', n: 'Volumen', min: -36, max: 6, d: -6, u: ' dB' }],
    build(ctx) {
      const h = instPadsWorklet(ctx, 'spsdrums-proc', spsIndice, spsPad, SPS_N);
      // las muestras de la ROM, si las hay y este contexto no las tiene todavía
      spsRomEntregar(ctx, h);
      return h;
    }
  },
  /* --------------------------------------------------------------------------
     LXRDrums · el motor de sonido del LXR-02 de Erica Synths, compilado: seis
     voces y su efecto en siete pads, con los parámetros del aparato (ver
     LXRDRUMS · la interfaz). Versión modificada de su firmware; no es un
     producto de Erica Synths.
     ------------------------------------------------------------------------ */
  lxrdrums: {
    resumen: 'El motor de sonido del LXR-02 de Erica Synths',
    resumenEn: 'The sound engine of the Erica Synths LXR-02',
    n: 'LXRDrums', fam: 'drum',
    p: lxrParams(), layout: lxrLayout,
    build(ctx) { return lxrConstruir(ctx); }
  },

  /* ---- CADENA DE INSTRUMENTOS ----
     Varios instrumentos a la vez, por zonas de tecla y de velocidad (banner
     RACKS · LA CADENA DE INSTRUMENTOS). Las macros, como las de la Cadena de
     efectos. El selector `sel` se quitó el 16-nov-2026 (RACKS · SIN SELECTOR). */
  rackinst: {
    resumen: 'Varios instrumentos a la vez, por zonas',
    resumenEn: 'Several instruments at once, by zones',
    /* `custom`: su panel trae su propio relleno, como uno por secciones. */
    n: 'Cadena de instrumentos', fam: 'rack', esRack: 1, custom: 1,
    p: Array.from({ length: 12 }, (_, i) => ({ k: 'm' + (i + 1), n: 'Macro ' + (i + 1), min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'MACROS' })),   // RACKS · DOCE MACROS
    alNacer(d) { d.ramas = [rackRamaNueva()]; d.ramaSel = 0; d.asig = []; d.macSel = 0; },
    build(ctx, host, dev) { return rackInstConstruir(ctx, host, dev); }
  }
};

})(); // ── fin de los nombres propios
