/* ============================================================================
   JUPITER · el visor
   Debajo de los tres mandos de CRUCES: lo que deja pasar cada banda —la
   magnitud de sus cruces, que son LR4: |paso bajo| = 1/(1 + r⁴) y |paso alto|
   = r⁴/(1 + r⁴), y los allpass no la tocan—, una barra con el pico de cada una
   y las tres rayas de los cruces, que se ARRASTRAN. Es un `lefovis`, así que
   lo repinta `VISORES.jupiter` en cada fotograma, y sólo si cambia algo de lo
   que enseña (`_firma`).
   CÓMO SE TOCA: pulsar cerca de una raya —a 10 px— y arrastrar en horizontal.
   Un paso de deshacer por gesto, y cada movimiento por `arecTocaDest`, así que
   con la grabación de automatización armada se graba como el mando, que se
   mueve a la vez (`mapRefrescar`). La raya no puede pasar a la de al lado:
   entre dos cruces queda el 5 % de `jupCortes`.
   EL DIBUJO Y EL GESTO MIRAN LA MISMA GEOMETRÍA: `jupX`/`jupF` y los cruces
   de `jupCortes` con la frecuencia del contexto. Un mando no entra en el
   tabulador con un lienzo, así que los tres mandos se quedan.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { jupVisor, jupDibujar, jupNotas });
Object.defineProperties(globalThis, { jupX: { get: () => jupX, enumerable: true, configurable: true }, jupCortesDe: { get: () => jupCortesDe, enumerable: true, configurable: true } });
const JUP_VIS_W = 236, JUP_VIS_H = 58, JUP_F0 = 20, JUP_F1 = 20000;
const jupX = (f, W) => W * Math.log(f / JUP_F0) / Math.log(JUP_F1 / JUP_F0);
const jupF = (x, W) => JUP_F0 * Math.pow(JUP_F1 / JUP_F0, x / W);
const jupSr = () => (typeof E !== 'undefined' && E && E.ctx && E.ctx.sampleRate) || 48000;
const jupCortesDe = p => jupCortes(p.c1, p.c2, p.c3, jupSr(), [0, 0, 0]);
function jupBandaMag(i, f, c) {
  const lp = k => 1 / (1 + Math.pow(f / c[k], 4));
  if (i === 0) return lp(0);
  if (i === 1) return (1 - lp(0)) * lp(1);
  if (i === 2) return (1 - lp(0)) * (1 - lp(1)) * lp(2);
  return (1 - lp(0)) * (1 - lp(1)) * (1 - lp(2));
}
function jupVisor(dev, apply) {
  const caja = el('div', 'jupcaja');
  const cv = el('canvas', 'lefovis jupcv');
  cv.width = JUP_VIS_W * 2; cv.height = JUP_VIS_H * 2;
  cv.style.cssText = 'width:' + JUP_VIS_W + 'px;height:' + JUP_VIS_H + 'px;display:block;margin-top:2px;'
    + 'border:1px solid var(--bisel);border-radius:2px;touch-action:none';
  cv._dev = dev; cv._hover = -1; cv._arr = -1; cv._firma = '';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Las cuatro bandas de Jupiter y sus tres cruces'));
  const defs = {};
  DEVICES.jupiter.p.forEach(d => { defs[d.k] = d; });
  const dests = [1, 2, 3].map(k => typeof mapDestDeMando === 'function' ? mapDestDeMando('c' + k) : '');
  /* En unidades de LIENZO, como las cuentas del dibujo. Se mide contra el
     lienzo de AHORA: si la cadena se repinta a mitad de gesto, uno guardado
     estaría fuera del documento y su rectángulo sería todo ceros. */
  const xCv = ev => {
    const r = cv.getBoundingClientRect();
    return r.width ? (ev.clientX - r.left) * cv.width / r.width : -1;
  };
  const cual = ev => {
    const x = xCv(ev); if (x < 0) return -1;
    const c = jupCortesDe(dev.params);
    let k = -1, mejor = 20;
    for (let j = 0; j < 3; j++) { const d = Math.abs(jupX(c[j], cv.width) - x); if (d < mejor) { mejor = d; k = j; } }
    return k;
  };
  const poner = (k, ev) => {
    const x = xCv(ev); if (x < 0) return;
    const c = jupCortesDe(dev.params), d = defs['c' + (k + 1)];
    const lo = Math.max(d.min, k > 0 ? c[k - 1] * 1.05 : d.min);
    const hi = Math.min(d.max, k < 2 ? c[k + 1] / 1.05 : d.max);
    const f = Math.round(clamp(jupF(clamp(x, 0, cv.width), cv.width), lo, Math.max(lo, hi)));
    if (Math.round(+dev.params[d.k]) === f) return;
    arecTocaDest(dests[k], () => ponerParam(dev, d, f, apply));
    if (typeof mapRefrescar === 'function') mapRefrescar(dests[k], f);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const k = cual(e); if (k < 0) return;
    e.preventDefault();
    H.push();
    cv._arr = k;
    arrastre(e, { onMove: ev => poner(k, ev), onEnd: () => { cv._arr = -1; } });
  };
  cv.onpointermove = ev => {
    if (cv._arr >= 0) return;
    const k = cual(ev);
    if (k === cv._hover) return;
    cv._hover = k;
    cv.style.cursor = k >= 0 ? 'ew-resize' : 'default';
    cv.title = k >= 0 ? T('Cruce ' + (k + 1)) + ' · ' + T('arrastra para moverlo') : '';
  };
  cv.onpointerleave = () => { if (cv._arr < 0) { cv._hover = -1; cv.style.cursor = 'default'; } };
  caja.appendChild(cv);
  return caja;
}
/* El dibujo. Fondo de pantalla y las décadas; debajo, cada banda rellena con
   el tinte de la familia y su borde en su color; con alguna en SOLO, las que
   no lo están en gris. Detrás, el pico de cada una, una barra en el centro de
   su tramo; y encima, las tres rayas: en ámbar la que se arrastra, más clara
   la que está bajo el puntero. */
function jupDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, h = manejadorDe(dev);
  const c = jupCortesDe(p);
  const niv = h && h.niv ? h.niv : null;
  const sol = [1, 2, 3, 4].map(i => +p['s' + i] >= 0.5), hay = sol.some(x => x);
  const firma = [W, H, c.map(x => x.toFixed(1)).join(), sol.join(), niv ? Array.from(niv, v => Math.round(v)).join() : '',
    cv._hover, cv._arr, TEMA.n0, colorFam('jupiter'), TEMA.amber].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  const fam = colorFam('jupiter') || '#D9432F', tinte = tinteFam('jupiter') || 'rgba(217,67,47,.14)';
  g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = TEMA.n2 || '#222'; g.lineWidth = 2;
  for (const f of [100, 1000, 10000]) {
    const x = Math.round(jupX(f, W)) + 0.5;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
  }
  const arriba = 6, alto = H - 12, DB = 24;
  const yDe = m => arriba + Math.min(DB, -20 * Math.log10(Math.max(m, 1e-6))) / DB * alto;
  for (let i = 0; i < 4; i++) {
    const on = !hay || sol[i];
    g.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const y = yDe(jupBandaMag(i, jupF(x, W), c));
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    if (on) {
      g.save();
      g.lineTo(W, arriba + alto); g.lineTo(0, arriba + alto); g.closePath();
      g.fillStyle = tinte; g.fill();
      g.restore();
    }
    g.strokeStyle = on ? fam : (TEMA.n4 || '#444'); g.lineWidth = 2.4; g.stroke();
  }
  /* El pico de cada banda, de −48 a 0 dB, en el centro de su tramo. */
  const bordes = [0, jupX(c[0], W), jupX(c[1], W), jupX(c[2], W), W];
  for (let i = 0; i < 4; i++) {
    const v = niv ? niv[i] : -120, q = Math.max(0, Math.min(1, (v + 48) / 48));
    if (q <= 0) continue;
    const xc = (bordes[i] + bordes[i + 1]) / 2;
    g.fillStyle = (!hay || sol[i]) ? (TEMA.n7 || '#999') : (TEMA.n4 || '#444');
    g.fillRect(Math.round(xc - 3), arriba + alto * (1 - q), 6, alto * q);
  }
  /* Y el número de cada banda, arriba a la izquierda de su tramo. */
  g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
  g.font = '16px ' + TEMA.mono;
  for (let i = 0; i < 4; i++) g.fillText(String(i + 1), bordes[i] + 5, 18);
  for (let k = 0; k < 3; k++) {
    const x = Math.round(bordes[k + 1]) + 0.5;
    g.strokeStyle = cv._arr === k ? (TEMA.amber || '#E8A33D') : cv._hover === k ? (TEMA.n8 || '#CCC') : (TEMA.n6 || '#888');
    g.lineWidth = cv._arr === k || cv._hover === k ? 3 : 2;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    g.fillStyle = g.strokeStyle;
    g.fillRect(x - 4, 0, 8, 7);
  }
}
/* Las notas de la guía: las de las cuatro bandas, en bucle, como las de las
   ranuras de Modulor. */
function jupNotas(en) {
  const o = en ? {
    c1: 'Where band 1 ends and band 2 begins, from 30 Hz to 2 kHz. It also moves by dragging the first line on the display.',
    c2: 'Where band 2 ends and band 3 begins, from 100 Hz to 8 kHz.',
    c3: 'Where band 3 ends and band 4 begins, from 500 Hz to 18 kHz. Two crossovers always stay at least 5 % apart: if the controls say otherwise, the lower one rules.',
    mix: 'Mix between the input and the sum of the four bands. The dry part goes through the same phase as the crossovers, so a half mix does not notch.',
    out: 'Output level, after everything.'
  } : {
    c1: 'Dónde acaba la banda 1 y empieza la 2, de 30 Hz a 2 kHz. También se mueve arrastrando la primera raya del visor.',
    c2: 'Dónde acaba la banda 2 y empieza la 3, de 100 Hz a 8 kHz.',
    c3: 'Dónde acaba la banda 3 y empieza la 4, de 500 Hz a 18 kHz. Entre dos cruces queda siempre un 5 % como mínimo: si los mandos dicen otra cosa, manda el de abajo.',
    mix: 'Mezcla entre la entrada y la suma de las cuatro bandas. La parte seca pasa por la misma fase que los cruces, así que a media mezcla no hace muescas.',
    out: 'Nivel de salida, después de todo.'
  };
  for (let i = 1; i <= 4; i++) {
    if (en) {
      o['t' + i] = 'The distortion of band ' + i + ': the four curves of Saturn, the five preamps of RetrAmp —its VALVE with both voices—, the twelve tables of Uranus, or MyCrush rounding or truncating. Changing it while playing fades over 20 ms.';
      o['a' + i] = 'First control of the distortion of band ' + i + ', named as on its effect: Drive in Saturn, Gain in RetrAmp, Drive in Uranus and Bits in MyCrush. In the automation lane, as a percentage.';
      o['b' + i] = 'Second control of band ' + i + ': the Level between the two valves in RetrAmp’s VALVE, Bias in Uranus and Sample rate in MyCrush. Saturn and the other preamps do not have it.';
      o['n' + i] = 'Level of what comes out of the distortion of band ' + i + ', before its Mix. In Saturn and RetrAmp it is their Output.';
      o['m' + i] = 'Mix of band ' + i + ' between what goes into it, clean, and the distorted signal. At zero the band sounds clean.';
      o['s' + i] = 'Lets only the bands in SOLO sound, without the dry part of the Mix: for placing the crossovers by ear.';
    } else {
      o['t' + i] = 'La distorsión de la banda ' + i + ': las cuatro curvas de Saturn, los cinco previos de RetrAmp —su VÁLVULA con sus dos voces—, las doce tablas de Uranus o MyCrush con REDONDEO o TRUNCADO. Cambiarlo sonando se funde en 20 ms.';
      o['a' + i] = 'Primer mando de la distorsión de la banda ' + i + ', con el nombre que tiene en su efecto: Drive en Saturn, Ganancia en RetrAmp, Empuje en Uranus y Bits en MyCrush. En el carril de automatización, en tanto por ciento.';
      o['b' + i] = 'Segundo mando de la banda ' + i + ': el Nivel entre las dos válvulas en la VÁLVULA de RetrAmp, el Sesgo en Uranus y el Muestreo en MyCrush. Saturn y los otros previos no lo tienen.';
      o['n' + i] = 'Nivel de lo que sale de la distorsión de la banda ' + i + ', antes de su Mezcla. En Saturn y RetrAmp es su Salida.';
      o['m' + i] = 'Mezcla de la banda ' + i + ' entre lo que entra en ella, limpio, y lo distorsionado. A cero, la banda suena limpia.';
      o['s' + i] = 'Deja sonar sólo las bandas en SOLO, sin la parte seca de la Mezcla: para colocar los cruces de oído.';
    }
  }
  return o;
}
/* Su inglés. Los nombres de los veintitrés tipos se componen con los de sus
   piezas, que ya tienen clave casi todas: así «Uranus · SENO» se lee
   «Uranus · SINE» con la misma palabra que en Uranus. */
Object.assign(EN, {
  'Jupiter': 'Jupiter', 'Vamp': 'Vamp', 'CRUCES': 'CROSSOVERS', 'BANDA 1': 'BAND 1', 'BANDA 2': 'BAND 2', 'BANDA 3': 'BAND 3', 'BANDA 4': 'BAND 4',
  'Cruce 1': 'Crossover 1', 'Cruce 2': 'Crossover 2', 'Cruce 3': 'Crossover 3', 'SOLO': 'SOLO',
  'Saturn': 'Saturn', 'Uranus': 'Uranus', 'MyCrush': 'MyCrush',
  /* Los nombres de las familias en mayúsculas, como van en el título de cada
     banda —«BANDA 1 · RETRAMP»—: nombres propios, con entrada idéntica. */
  'SATURN': 'SATURN', 'RETRAMP': 'RETRAMP', 'URANUS': 'URANUS', 'MYCRUSH': 'MYCRUSH',
  'SOFT': 'SOFT', 'TAPE': 'TAPE', 'HARD': 'HARD', 'FOLD': 'FOLD',
  'VÁLVULA MODERNA': 'MODERN VALVE', 'VÁLVULA CLÁSICA': 'CLASSIC VALVE',
  'Las cuatro bandas de Jupiter y sus tres cruces': 'Jupiter’s four bands and its three crossovers',
  'arrastra para moverlo': 'drag to move it'
});
JUP_NOMBRES.forEach((nom, i) => {
  const [f, s] = JUP_TIPOS[i], sub = JUP_SUB[f][s];
  if (EN[nom] === undefined) EN[nom] = JUP_FAM[f] + ' · ' + (EN[sub] || sub);
});

})(); // ── fin de los nombres propios
