/* ============================================================================
   TUNING · el visor
   Lo que manda el worklet cada 1024 muestras —la frecuencia o NaN, cuántas
   detecciones la hacen y el nivel— llega a `tunLlega`, que lo guarda en el
   asa: la frecuencia SUAVIZADA en escala logarítmica para la aguja y el
   estrobo (un polo por lectura; un salto de más de medio semitono es otra
   nota y entra de golpe), y la de cada lectura, sin suavizar, en una historia
   de cinco segundos para la CURVA, donde se tiene que ver el vibrato.
   `tunLectura` pasa una frecuencia a la nota que toca —la más cercana de las
   doce, o de la escala del proyecto con NOTAS en ESCALA— y a los cents que
   se aparta, con la REFERENCIA del La4. Con histéresis: la nota elegida se
   mantiene hasta que la lectura se aleja 0,6 semitonos, para que un sonido
   entre dos notas no cambie de nombre en cada lectura.
   El dibujo, `tunDibujar`: arriba la referencia y los hercios; en grande la
   nota y, debajo, los cents, que se encienden en el color de la familia a
   ±3 cents o menos. Y abajo, según VISTA:
     · AGUJA — un arco de −50 a +50 cents con la zona de ±3 marcada;
     · ESTROBO — dos bandas de rayas que corren a la derecha si la nota está
       alta y a la izquierda si está baja, a 12 px de lienzo por segundo y
       por cent; afinada, quietas. Es la que se repinta en cada fotograma;
     · CURVA — la altura de los últimos cinco segundos sobre las líneas de
       las notas, centrada en la que se afina; en ESCALA, las de la escala
       más marcadas.
   Medio segundo sin lectura y dice SIN SEÑAL.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { tunLlega, tunLectura, tunDibujar, alnRecorrido, alnLectura, alnBoton, alnAprender, alnLlega, alnFin, alnDibujar });
Object.defineProperties(globalThis, { ALN_CONF: { get: () => ALN_CONF, enumerable: true, configurable: true }, alnMs: { get: () => alnMs, enumerable: true, configurable: true } });
function tunLlega(h, v) {
  const f = v[0], lf = f > 0 ? Math.log2(f) : NaN;
  h.niv = v[2];
  h.hist[h.ih] = lf; h.ih = (h.ih + 1) % TUN_HIST;
  if (lf === lf) {
    if (h.lf !== h.lf || Math.abs(lf - h.lf) * 1200 > 50) h.lf = lf;
    else h.lf += (lf - h.lf) * 0.35;
    h.tUlt = performance.now();
  }
}
/* `antes`: la nota que se enseñaba, para la histéresis; NaN si no hay. */
function tunLectura(p, lf, antes) {
  const ref = +p.ref || 440, m = 69 + 12 * (lf - Math.log2(ref));
  const mask = +p.notas > 0.5 ? atnMascara({ esc: 0 }) : 0xFFF;
  const vale = k => (mask >> (((k % 12) + 12) % 12)) & 1;
  let n = NaN;
  if (antes === antes && vale(antes) && Math.abs(m - antes) < 0.6) n = antes;
  else {
    let dm = 99;
    for (let k = Math.floor(m) - 6; k <= Math.ceil(m) + 6; k++) {
      if (!vale(k)) continue;
      const d = Math.abs(m - k); if (d < dm) { dm = d; n = k; }
    }
    if (n !== n) n = Math.round(m);
  }
  return { m, n, c: (m - n) * 100, hz: Math.pow(2, lf) };
}
function tunDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, h = manejadorDe(dev);
  const vista = Math.round(+p.vista || 0), ahora = performance.now();
  const hay = !!(h && h.lf === h.lf && ahora - (h.tUlt || 0) < 500);
  const L = hay ? tunLectura(p, h.lf, cv._nota) : null;
  cv._nota = L ? L.n : NaN;
  const dt = Math.min(0.1, Math.max(0, (ahora - (cv._t || ahora)) / 1000)); cv._t = ahora;
  if (vista === 1 && L) cv._fase = ((cv._fase || 0) + Math.max(-50, Math.min(50, L.c)) * 12 * dt) % 4800;
  /* El centro de la CURVA va hacia la nota que se afina, sin saltar. */
  if (cv._centro === undefined) cv._centro = L ? L.n : 69;
  else if (L) { cv._centro += (L.n - cv._centro) * 0.2; if (Math.abs(L.n - cv._centro) < 0.01) cv._centro = L.n; }
  const col = pantFam(dev.type) || colorFam(dev.type) || '#D9432F';
  const firma = [W, H, vista, hay, vista === 2 ? Math.round(cv._centro * 100) : '', L ? L.n : '', L ? Math.round(L.c * 4) : '', L ? Math.round(L.hz * 10) : '',
    vista === 2 && h ? h.ih : '', vista === 1 ? Math.round(cv._fase || 0) : '', +p.ref, +p.notas, TEMA.n0, col, TEMA.amber].join('|');
  if (firma === cv._firma) return;
  cv._firma = firma;
  const tenue = TEMA.inkFaint || TEMA.n6 || '#888', afinada = !!(L && Math.abs(L.c) <= 3);
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';
  /* Arriba: la referencia y los hercios. */
  g.font = '17px ' + TEMA.mono; g.fillStyle = tenue;
  g.textAlign = 'left'; g.fillText('A4 = ' + Math.round(+p.ref || 440) + ' Hz', 12, 20);
  g.textAlign = 'right';
  if (L) g.fillText(L.hz.toFixed(L.hz < 100 ? 2 : 1) + ' Hz', W - 12, 20);
  else if (h) g.fillText(T('SIN SEÑAL'), W - 12, 20);
  /* La nota y los cents. */
  g.textAlign = 'center';
  g.fillStyle = L ? (afinada ? col : (TEMA.ink || TEMA.n9 || '#EEE')) : tenue;
  g.font = 'bold 54px ' + TEMA.mono;
  g.fillText(L ? atnNombre(L.n) : '—', W / 2, 62);
  g.font = '20px ' + TEMA.mono; g.fillStyle = afinada ? col : tenue;
  if (L) g.fillText((L.c >= 0 ? '+' : '−') + Math.abs(L.c).toFixed(Math.abs(L.c) < 10 ? 1 : 0) + ' ¢', W / 2, 104);
  const y0 = 128, alto = H - y0 - 8;
  if (vista === 0) {
    /* AGUJA: el pivote abajo, el arco de ±50 cents en ±50°. */
    const px = W / 2, py = H - 6, R = Math.min(alto + 4, W / 2 - 20), ang = c => (Math.max(-50, Math.min(50, c)) / 50) * (50 * Math.PI / 180);
    const punto = (c, r) => [px + r * Math.sin(ang(c)), py - r * Math.cos(ang(c))];
    g.lineWidth = 6; g.strokeStyle = tinteFam(dev.type) || 'rgba(217,67,47,.25)';
    g.beginPath(); g.arc(px, py, R - 6, -Math.PI / 2 + ang(-3), -Math.PI / 2 + ang(3)); g.stroke();
    g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
    g.beginPath(); g.arc(px, py, R, -Math.PI / 2 + ang(-50), -Math.PI / 2 + ang(50)); g.stroke();
    for (let c = -50; c <= 50; c += 10) {
      const largo = c % 50 === 0 || c === 0 ? 14 : 8, [x1, y1] = punto(c, R), [x2, y2] = punto(c, R - largo);
      g.strokeStyle = c === 0 ? (TEMA.n7 || '#999') : (TEMA.n4 || '#444');
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    g.font = '14px ' + TEMA.mono; g.fillStyle = tenue;
    [-50, 50].forEach(c => { const [x, y] = punto(c, R + 14); g.fillText(c > 0 ? '+50' : '−50', x, y); });
    if (L) {
      const [x, y] = punto(L.c, R - 4);
      g.strokeStyle = afinada ? col : (TEMA.amber || col); g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(px, py, 6, 0, 6.2832); g.fill();
    }
  } else if (vista === 1) {
    /* ESTROBO: dos bandas, la de abajo con las rayas a la mitad. */
    const x0 = 12, ancho = W - 24, hb = (alto - 12) / 2;
    [[48, 0], [24, 1]].forEach(([per, j]) => {
      const yb = y0 + j * (hb + 12);
      g.fillStyle = TEMA.n2 || '#222'; g.fillRect(x0, yb, ancho, hb);
      g.save(); g.beginPath(); g.rect(x0, yb, ancho, hb); g.clip();
      g.fillStyle = L ? (afinada ? col : (TEMA.n7 || '#999')) : (TEMA.n4 || '#444');
      const f = (((cv._fase || 0) * (j ? 2 : 1)) % per + per) % per;
      for (let x = x0 - per + f; x < x0 + ancho; x += per) g.fillRect(Math.round(x), yb, per / 2, hb);
      g.restore();
    });
    g.fillStyle = TEMA.amber || col; g.fillRect(W / 2 - 1, y0 - 4, 2, alto + 4);
  } else {
    /* CURVA: la historia, sobre las notas de ±1,5 semitonos alrededor de la
       que se afina. El centro va hacia ella, sin saltar. */
    const centro = cv._centro;
    const ySt = st => y0 + alto / 2 - (st - centro) / 1.5 * (alto / 2);
    const mask = +p.notas > 0.5 ? atnMascara({ esc: 0 }) : 0xFFF;
    g.font = '13px ' + TEMA.mono; g.textAlign = 'left';
    for (let k = Math.floor(centro - 1.5); k <= Math.ceil(centro + 1.5); k++) {
      const y = ySt(k); if (y < y0 - 1 || y > y0 + alto + 1) continue;
      const en = (mask >> (((k % 12) + 12) % 12)) & 1;
      if (L && k === L.n) { g.fillStyle = tinteFam(dev.type) || 'rgba(217,67,47,.2)'; g.fillRect(44, ySt(k + 0.05), W - 56, ySt(k - 0.05) - ySt(k + 0.05)); }
      g.fillStyle = en ? (TEMA.n4 || '#444') : (TEMA.n2 || '#222'); g.fillRect(44, Math.round(y), W - 56, 2);
      g.fillStyle = en ? tenue : (TEMA.n4 || '#444'); g.fillText(atnNombre(k), 8, y);
    }
    if (h) {
      const lr = Math.log2(+p.ref || 440);
      g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath();
      let dentro = false;
      for (let i = 0; i < TUN_HIST; i++) {
        const v = h.hist[(h.ih + i) % TUN_HIST], x = 44 + i / (TUN_HIST - 1) * (W - 56);
        if (v !== v) { dentro = false; continue; }
        const y = Math.max(y0, Math.min(y0 + alto, ySt(69 + 12 * (v - lr))));
        if (dentro) g.lineTo(x, y); else g.moveTo(x, y);
        dentro = true;
      }
      g.stroke();
    }
  }
}
/* ============================================================================
   ALIGN · aprender y el visor
   EL RETARDO en tres unidades (`alnLectura`): milisegundos, muestras a la
   frecuencia del contexto y centímetros —el sonido recorre 34,3 cm en un
   milisegundo—, del RETARDO más el FINO.
   APRENDER (`alnBoton`, `alnAprender`): con una REFERENCIA elegida, enciende
   el GCC-PHAT del worklet; si el transporte está parado lo arranca —y lo para
   al acabar—. Con cada resultado (`alnLlega`): cuando dos seguidos coinciden
   —el desfase a menos de 0,05 muestras y la misma polaridad— con confianza
   de 10 o más, `alnAplicar` escribe la media de los dos en el RETARDO, FINO a cero y POLARIDAD en UN
   paso de deshacer; si el desfase no cabe en el RANGO puesto, cambia al más
   pequeño en que cabe —un desfase positivo cabe en SÓLO RETRASAR— y lo dice.
   A los 10 s para y usa el último si es fiable; si no, no toca nada y lo
   dice. Pulsarlo mientras aprende lo para.
   EL VISOR: la correlación en el eje del retardo que alinea, centrada en 0 y
   tan ancha como haga falta para ver el pico —±5 ms como poco—, en el color
   de la familia, con el pico marcado; una raya en ámbar donde está puesto el
   RETARDO; y al pie, qué hace o lo último que encontró.
   ========================================================================== */
const ALN_CONF = 10;
const alnMs = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(+v || 0).toFixed(Math.abs(v) < 10 ? 3 : 2) + 'ms';
function alnRecorrido(r) { const k = Math.max(0, Math.min(3, Math.round(+r) || 0)); return k ? [-ALN_RANGOS[k], ALN_RANGOS[k]] : [0, 100]; }
function alnSr() { return (typeof E !== 'undefined' && E && E.ctx && E.ctx.sampleRate) || 48000; }
function alnLectura(dev) {
  const ms = (+dev.params.ret || 0) + (+dev.params.fino || 0), sr = alnSr();
  return (ms > 0 ? '+' : ms < 0 ? '−' : '') + Math.abs(ms).toFixed(3) + ' ms · ' + (ms * sr / 1000).toFixed(1) + ' ' + T('muestras') + ' · ' + (ms * 34.3).toFixed(1) + ' cm';
}
function alnBoton(dev) {
  const bar = el('div', 'swbar');
  const b = el('button', 'sw', 'APRENDER');
  b.title = T('Busca el desfase y la polaridad con la referencia, con la canción sonando');
  const h0 = manejadorDe(dev);
  if (h0 && h0.apr) b.classList.add('on');
  b.onclick = () => { alnAprender(dev); b.classList.toggle('on', !!((manejadorDe(dev) || {}).apr)); };
  bar.appendChild(b);
  return bar;
}
function alnAprender(dev) {
  const h = manejadorDe(dev);
  if (!h) { toast(T('Align tiene que estar en una pista que suene')); return; }
  if (h.apr) { alnFin(h, false); return; }
  if (!dev.sc) { toast(T('Elige antes la pista de referencia')); return; }
  h.gcc = null;
  h.apr = { prev: null, arranco: false, timer: setTimeout(() => alnFin(h, true), 10000) };
  h.node.port.postMessage({ t: 'apr', on: 1 });
  if (!E.playing) { play(); h.apr.arranco = true; }
}
function alnLlega(h, v) {
  const r = { lag: v[0], pico: v[1], conf: v[2], K: v[3], M: v[4], sr: v[5], curva: Float32Array.from(v.subarray(6)) };
  h.gcc = r;
  const a = h.apr; if (!a) return;
  const p = a.prev;
  if (r.conf >= ALN_CONF && p && p.conf >= ALN_CONF && Math.abs(r.lag - p.lag) < 0.05 && Math.sign(r.pico) === Math.sign(p.pico)) {
    alnFin(h, false, Object.assign({}, r, { lag: (r.lag + p.lag) / 2 })); return;
  }
  a.prev = r;
}
function alnFin(h, porTiempo, res) {
  const a = h.apr; if (!a) return;
  clearTimeout(a.timer); h.apr = null;
  try { h.node.port.postMessage({ t: 'apr', on: 0 }); } catch (e) { globalThis.calla?.(e) }
  if (a.arranco && E.playing) stop();
  if (!res && porTiempo && h.gcc && h.gcc.conf >= ALN_CONF) res = h.gcc;
  const dev = h._dev;
  if (res && dev) alnAplicar(dev, res);
  else if (porTiempo) toast(h.gcc ? T('No se parecen lo bastante: Align no toca nada') : T('No ha oído nada: APRENDER escucha mientras suena la canción'));
  if (typeof renderChain === 'function') renderChain();
}
/* El resultado, en los mandos: un paso de deshacer. */
function alnAplicar(dev, r) {
  const ms = r.lag / r.sr * 1000, def = k => DEVICES.align.p.find(x => x.k === k);
  let rg = Math.round(+dev.params.rango) || 0;
  const cabe = k => { const [lo, hi] = alnRecorrido(k); return ms >= lo - 1e-9 && ms <= hi + 1e-9; };
  if (!cabe(rg)) {
    const k = ms >= 0 ? 0 : [1, 2, 3].find(cabe);
    if (k === undefined) { toast(T('El desfase pasa de 100 ms: no cabe en Align')); return; }
    rg = k;
  }
  H.push();
  const ap = (k, v) => { const h = manejadorDe(dev); if (h) h.set(k, v); };
  const cambiaRango = rg !== (Math.round(+dev.params.rango) || 0);
  if (cambiaRango) ponerParam(dev, def('rango'), rg, ap);
  ponerParam(dev, def('ret'), +ms.toFixed(4), ap);
  ponerParam(dev, def('fino'), 0, ap);
  ponerParam(dev, def('pol'), r.pico < 0 ? 1 : 0, ap);
  toast('Align: ' + alnMs(+ms.toFixed(4)) + (r.pico < 0 ? ' · ' + T('polaridad invertida') : '')
    + (cambiaRango ? ' · ' + T('RANGO') + ' ' + T(DEVICES.align.p.find(x => x.k === 'rango').sw[rg]) : ''));
}
function alnDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, h = manejadorDe(dev), r = h && h.gcc;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  const col = pantFam(dev.type) || colorFam(dev.type) || '#D9432F', tenue = TEMA.inkFaint || TEMA.n6 || '#888';
  const pie = 26, alto = H - pie, yc = alto / 2;
  const puesto = (+dev.params.ret || 0) + (+dev.params.fino || 0);
  const msPico = r ? r.lag / r.sr * 1000 : 0;
  const span = Math.max(5, Math.abs(msPico) * 1.3, Math.abs(puesto) * 1.3);
  const X = ms => W / 2 + ms / span * (W / 2 - 8);
  g.fillStyle = TEMA.n2 || '#222'; g.fillRect(0, Math.round(yc), W, 2); g.fillRect(Math.round(W / 2), 0, 2, alto);
  if (r) {
    const M = r.M, n = r.curva.length;
    let mx = 1e-9; for (let j = 0; j < n; j++) mx = Math.max(mx, Math.abs(r.curva[j]));
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
    let empezado = false;
    for (let j = 0; j < n; j++) {
      const ms = (-M + (j + 0.5) * 2 * M / n) / r.sr * 1000, x = X(ms);
      if (x < 0 || x > W) continue;
      const y = yc - r.curva[j] / mx * (alto / 2 - 4);
      if (empezado) g.lineTo(x, y); else { g.moveTo(x, y); empezado = true; }
    }
    g.stroke();
    g.fillStyle = col; g.fillRect(Math.round(X(msPico)) - 1, 0, 3, alto);
  }
  g.fillStyle = TEMA.amber || col; g.fillRect(Math.round(X(puesto)) - 1, alto - 10, 3, 10);
  g.fillStyle = TEMA.n3 || '#333'; g.fillRect(0, alto, W, 1);
  g.font = '15px ' + TEMA.mono; g.textBaseline = 'middle'; g.textAlign = 'left';
  let txt, color = tenue;
  if (!dev.sc) txt = T('SIN REFERENCIA');
  else if (h && h.apr) { txt = T('APRENDIENDO') + '…' + (r ? ' ' + alnMs(+msPico.toFixed(3)) + ' · ' + r.conf.toFixed(0) : ''); color = col; }
  else if (r) txt = alnMs(+msPico.toFixed(3)) + (r.pico < 0 ? ' · ' + T('INVERTIDA') : '') + ' · ' + T('confianza') + ' ' + r.conf.toFixed(0);
  else txt = T('PULSA APRENDER CON LA CANCIÓN SONANDO');
  g.fillStyle = color; g.fillText(txt, 8, alto + pie / 2);
  g.textAlign = 'right'; g.fillStyle = tenue; g.fillText('±' + span.toFixed(span < 10 ? 1 : 0) + ' ms', W - 8, alto + pie / 2);
}
Object.assign(EN, {
  'ALINEAR': 'ALIGN', 'Align': 'Align', 'Polaridad': 'Polarity', 'INVERTIDA': 'INVERTED', 'Entre canales': 'Between channels',
  'SÓLO RETRASAR': 'DELAY ONLY', 'NINGUNA': 'NONE', 'Sin referencia': 'No reference', 'SIN REFERENCIA': 'NO REFERENCE',
  'confianza': 'confidence', 'polaridad invertida': 'polarity inverted',
  'PULSA APRENDER CON LA CANCIÓN SONANDO': 'PRESS LEARN WITH THE SONG PLAYING',
  'Busca el desfase y la polaridad con la referencia, con la canción sonando': 'Finds the offset and the polarity against the reference, with the song playing',
  'Align tiene que estar en una pista que suene': 'Align has to be on a track that plays',
  'Experimental': 'Experimental',
  'Alcance': 'Reach',
  'Caos': 'Chaos',
  'Índice 1': 'Index 1',
  'Índice 2': 'Index 2',
  'Base': 'Base',
  'Granos': 'Grains',
  'Aire': 'Air',
  'Pure Data dentro: un parche de Pd como efecto MIDI': 'Pure Data inside: a Pd patch as a MIDI effect',
  'Transformadores': 'Transformers',
  'Transporte': 'Transpose',
  'Rotación': 'Rotation',
  'Pure Data dentro: un parche de Pd como sintetizador': 'Pure Data inside: a Pd patch as a synth',
  'Pure Data dentro: un parche de Pd como caja de ritmos': 'Pure Data inside: a Pd patch as a drum machine',
  'Los parches de fábrica': 'The factory patches',
  'Polifónicos': 'Polyphonic',
  'Solistas': 'Leads',
  'Kits': 'Kits',
  'Dos octavas': 'Two octaves',
  'Pliegue': 'Fold',
  'Bombo tono': 'Kick pitch',
  'Bombo caída': 'Kick decay',
  'Bombo golpe': 'Kick punch',
  'Caja tono': 'Snare pitch',
  'Caja caída': 'Snare decay',
  'Charles caída': 'Hi-hat decay',
  'Charles brillo': 'Hi-hat brightness',
  'Tom tono': 'Tom pitch',
  'Pure Data dentro: un parche de Pd como efecto': 'Pure Data inside: a Pd patch as an effect',
  'PARCHE': 'PATCH',
  'ELIGE UN PARCHE': 'CHOOSE A PATCH',
  'Los parches de fábrica: efectos de ELSE, cyclone y Pd': 'The factory patches: effects from ELSE, cyclone and Pd',
  'Abre un parche .pd de tu ordenador; si usa abstracciones tuyas, elígelas a la vez': 'Opens a .pd patch from your computer; if it uses abstractions of yours, choose them at the same time',
  'Parche propio': 'Your own patch',
  'Pd no ha podido abrir el parche': 'Pd could not open the patch',
  'No se han podido crear': 'Could not be created',
  'Este parche no declara macros': 'This patch declares no macros',
  'Elige un parche de fábrica o carga uno tuyo': 'Choose a factory patch or load one of yours',
  'Demasiado grande: PdFX abre parches de texto de hasta 2 MB': 'Too big: PdFX opens text patches of up to 2 MB',
  'Elige al menos un archivo .pd': 'Choose at least one .pd file',
  'Reverberación': 'Reverb',
  'Retardos': 'Delays',
  'Tono y tiempo': 'Pitch and time',
  'Filtros': 'Filters',
  'Parche': 'Patch',
  'Archivos del parche': 'Patch files',
  'Nombre del parche': 'Patch name',
  'Predelay': 'Predelay',
  'Tempranas': 'Early',
  'Vida': 'Liveness',
  'Busca las etapas, la frecuencia y la Q que más bajan el pico, con la canción sonando': 'Finds the stages, frequency and Q that lower the peak the most, with the song playing',
  'RotEQ tiene que estar en una pista que suene': 'RotEQ has to be on a track that plays',
  'RotEQ no encuentra cómo bajar el pico: no toca nada': 'RotEQ finds no way to lower the peak: it changes nothing',
  'etapas': 'stages', 'etapa': 'stage',
  '«{x}» no ha sonado mientras escuchaba: APRENDER oye lo que entra en RotEQ, con la canción sonando': '«{x}» made no sound while it listened: LEARN hears what goes into RotEQ, with the song playing',
  'Elige antes la pista de referencia': 'Choose the reference track first',
  'No se parecen lo bastante: Align no toca nada': 'They do not resemble each other enough: Align changes nothing',
  'No ha oído nada: APRENDER escucha mientras suena la canción': 'It heard nothing: LEARN listens while the song plays',
  'El desfase pasa de 100 ms: no cabe en Align': 'The offset is over 100 ms: it does not fit in Align'
});

})(); // ── fin de los nombres propios
