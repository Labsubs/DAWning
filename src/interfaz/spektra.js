/* ============================ SPEKTRA ============================
   El analizador de espectro que se pone en una cadena. Desde el 25-dic-2026 es
   el de DUSKing (Labsubs: «me gusta mucho más cómo se ve y cómo rinde […]
   Podría actualizarse el de DAWning usando el de DUSKing, incluyendo los modos
   cascada, notas y sonograma»): la cuenta y el dibujo son los de EL ANALIZADOR.
   Aquí está de dónde salen las muestras, los mandos y cuándo se pinta.

   · CÓMO SE MIRA SON SUS PARÁMETROS, no un ajuste de la ventana como en
     DUSKing: cada Spektra tiene lo suyo, se guarda con el proyecto y se deshace.
     Uno nuevo nace con lo que haya puesto en DUSKing (`nacer`).
   · LO QUE LLEVA ACUMULADO —el promedio, los picos, la cascada— es del
     dispositivo y no del panel: el panel se rehace con cualquier cambio de la
     cadena y no tiene que vaciarse. No se guarda.
   · Un proyecto de antes trae otros parámetros: `spektraAntiguo`, en la apertura
     de proyectos. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { SPEKTRA: { get: () => SPEKTRA, enumerable: true, configurable: true } });
const A = ANALIZADOR, EST = new WeakMap();              // dispositivo → lo que lleva acumulado
const de = (l, v) => l[clamp(Math.round(+v || 0), 0, l.length - 1)];
/* Los parámetros, como los entiende el analizador. */
function mirar(AJ, p) {
  AJ.vista = de(A.VISTAS, p.vista)[0]; AJ.rango = Math.max(12, +p.rango || 72); AJ.cuesta = de(A.CUESTAS, p.cuesta);
  AJ.prom = de(A.PROM, p.prom)[0]; AJ.ret = de(A.RETEN, p.ret)[0]; AJ.ventana = de(A.TAMANOS, p.tramo); AJ.ventanaT = de(A.TAMANOS, p.tramoT);
  return AJ;
}

/* Lo que hay puesto en DUSKing, en los parámetros de aquí; null si no se ha
   tocado nunca. Las dos ventanas son la misma página y comparten lo guardado. */
function comoDusking() {
  let g = null; try { g = JSON.parse(localStorage.getItem('dusking.medidores') || 'null'); } catch (e) { globalThis.calla?.(e); }
  if (!g || typeof g !== 'object') return null;
  const r = {}, pon = (k, l, v) => { const i = l.findIndex(x => (Array.isArray(x) ? x[0] : x) === v); if (i >= 0) r[k] = i; };
  pon('vista', A.VISTAS, g.vista); pon('prom', A.PROM, g.prom); pon('ret', A.RETEN, g.ret); pon('cuesta', A.CUESTAS, g.cuesta);
  pon('tramo', A.TAMANOS, g.ventana); pon('tramoT', A.TAMANOS, g.ventanaT);
  if (A.RANGOS.includes(g.rango)) { r.rango = g.rango; r.techo = 0; }
  return Object.keys(r).length ? r : null;
}

function panel(dev, apply) {
  const byKey = {}; DEVICES.rta.p.forEach(d => { byKey[d.k] = d; });
  let q = EST.get(dev); if (!q) EST.set(dev, q = { AJ: {}, S: null, t: 0, viva: false, sonaba: false });
  const wrap = el('div', 'osc spk'), sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); wrap.appendChild(s); return s; };
  const btn = (k, cls) => swBoton(byKey[k], dev, apply, { cls: cls || 'sw', ancho: 1 });
  const lista = (k, nombres, tit) => selParam(byKey[k], dev, apply, nombres.map((n, i) => [i, n]), { cls: 'mdl', titulo: T(tit), luego: () => alDia() });

  const s1 = sect('ANALIZADOR'), pant = el('div', 'pantalla'), cv = el('canvas', 'scr'), lect = el('div', 'lect'), z = { v: cv, g: cv.getContext('2d') };
  cv.setAttribute('role', 'img');
  pant.append(cv, lect);
  /* Las ocho vistas, a un clic. */
  const fila = el('div', 'spkv'), dv = byKey.vista, dest = mapDestDeMando('vista'), B = A.VISTAS.map(([, n, tit], i) => {
    const b = el('button', 'sw', n); b.type = 'button'; b.title = T(tit);
    b.onclick = () => { H.push(); arecTocaDest(dest, () => ponerParam(dev, dv, i, apply)); alDia(); };
    fila.append(b); return b;
  });
  fila.setAttribute('role', 'group'); fila.setAttribute('aria-label', T('Vista del espectro'));
  autoVerRegistrar(fila, dest, () => alDia());
  s1.append(pant, fila);

  const s2 = sect('ESCALA'), f2 = el('div', 'col'); f2.append(c1Knob(byKey.techo, dev, apply), c1Knob(byKey.rango, dev, apply)); s2.append(f2, btn('cuesta', 'sw peq'));
  const s3 = sect('MEDIDA'), prom = lista('prom', A.PROM.map(x => T(x[1])), 'Cuánto tiempo se promedia. El total, desde que se le dio a reproducir o a Reiniciar'),
    ret = lista('ret', A.RETEN.map(x => T(x[1])), 'Cuánto se queda marcado lo más alto de cada banda'), mil = n => T('{x} muestras').replace('{x}', n.toLocaleString(IDIOMA === 'en' ? 'en' : 'es', { useGrouping: 'always' }));
  const tr = lista('tramo', A.TAMANOS.map(mil), 'Tramo que se analiza'), trT = lista('tramoT', A.TAMANOS.map(mil), 'Tramo que se analiza'), trN = el('select', 'mdl');
  trN.add(new Option(mil(32768))); trN.disabled = true; trN.title = T('Tramo que se analiza');
  s3.append(prom, ret, tr, trT, trN);
  const s4 = sect('SEÑAL'), rei = el('button', 'sw', 'REINICIAR'); rei.type = 'button'; rei.title = T('Vaciar el promedio, los picos, la cascada y el sonograma');
  rei.onclick = () => { q.S = null; q.t = 0; };
  s4.append(btn('canal'), btn('freeze'), rei);

  let antes = '';
  function alDia() {
    const i = clamp(Math.round(+dev.params.vista || 0), 0, B.length - 1), v = A.VISTAS[i][0]; if (antes === v) return; antes = v;
    B.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    const pasa = v === 'cas' || v === 'son'; prom.disabled = ret.disabled = pasa;
    tr.hidden = pasa || v === 'not'; trT.hidden = !pasa; trN.hidden = v !== 'not';
    cv.setAttribute('aria-label', T('Espectro') + ' · ' + T(A.VISTAS[i][1])); q.t = 0;
  }
  alDia();

  cv.onpointermove = e => { q.raton = [e.offsetX, e.offsetY]; q.nuevo = true; }; cv.onpointerleave = () => { q.raton = null; q.nuevo = true; };
  cv.oncontextmenu = e => {
    e.preventDefault(); e.stopPropagation(); const d = comoDusking();
    menu(e, [['Reiniciar', rei.onclick], ...(d ? [['Ponerlo como en DUSKing', () => { H.push(); Object.assign(dev.params, d); renderChain(); }]] : [])]);
  };

  let dicho = '';
  PANEL_DRAW.push(() => {
    /* Treinta veces por segundo con señal; sin ella, ocho, para enterarse de que
       vuelve. Con el ratón encima, al momento. */
    const ahora = performance.now();
    if (!q.nuevo && ahora - q.t < (q.viva ? 30 : 120)) return;
    alDia();
    const g = DK.lienzos.lienzo(z); if (!g) return;
    const dt = q.t ? clamp((ahora - q.t) / 1000, 0, 0.3) : 0.033, p = dev.params, AJ = mirar(q.AJ, p), b = asaVista(dev), sr = b && b.anL ? b.anL.context.sampleRate : 48000, toca = !!(E && E.playing);
    q.t = ahora; q.nuevo = false;
    const nueva = !A.vale(q.S, AJ, sr); if (nueva) q.S = A.nueva(AJ, sr);
    const S = q.S;
    /* Al darle a reproducir, el promedio total y los picos empiezan de cero. */
    if (toca && !q.sonaba) { S.seg = 0; A.olvida(S); } q.sonaba = toca;
    let suena = toca;
    /* Congelado no se mide, salvo la primera vez de una vista: una foto de ahora. */
    if (b && b.anL && (nueva || Math.round(p.freeze) < 1)) {
      const N = S.N, c = Math.round(p.canal);
      if (b.anL.fftSize !== N) b.anL.fftSize = b.anR.fftSize = N;
      if (!q.L || q.L.length !== N) { q.L = new Float32Array(N); q.R = new Float32Array(N); }
      if (c !== 2) b.anL.getFloatTimeDomainData(q.L); if (c !== 1) b.anR.getFloatTimeDomainData(q.R);
      const L = c === 2 ? q.R : q.L, R = c === 1 ? q.L : q.R; let e = 0;
      for (let i = Math.max(0, N - 4800); i < N; i++) e += L[i] * L[i] + R[i] * R[i];
      suena = toca || e > 5e-4;
      A.cuenta(S, L, R, ahora, nueva && Math.round(p.freeze) ? 1000 : dt, suena);
      q.viva = e > 1e-9 || S.mayor > 1e-9;
    }
    const w = z.w, h = z.h, lee = A.dibuja(g, S, { w, h, viva: q.viva || suena, total: AJ.prom === 't' && S.seg > 0, techo: +p.techo || 0, color: pantFam('rta'), linea: pantFam('rta'), cenido: true });
    if (q.raton && lee) A.lectura(g, q.raton, lee, w, h);
    const m = q.viva || AJ.prom === 't' && S.seg > 0 ? A.cima(S) : null, tx = m ? T(A.VISTAS.find(x => x[0] === S.vista)[1]) + ' · ' + T('pico') + ' ' + m.f + ' · ' + m.v : T('sin señal');
    if (tx !== dicho) lect.textContent = dicho = tx;
  });
  return wrap;
}

const SPEKTRA = { panel, comoDusking, nacer: d => { Object.assign(d.params, comoDusking()); } };

/* Lo que ya tenía clave se queda como está. */
Object.entries({
  'Cuesta': ['Slope', 'Pendent'], 'Promedio': ['Average', 'Mitjana'], 'Tramo': ['Length', 'Tram'], 'Tramo en cascada y sonograma': ['Length in waterfall and sonogram', 'Tram en cascada i sonograma'],
  'SIN CUESTA': ['NO SLOPE', 'SENSE PENDENT'], '+1,5 dB/OCT': ['+1.5 dB/OCT', '+1,5 dB/OCT'], 'ESCALA': ['SCALE', 'ESCALA'], 'MEDIDA': ['MEASURE', 'MESURA'], 'SEÑAL': ['SIGNAL', 'SENYAL'], 'REINICIAR': ['RESET', 'REINICIAR'],
  'Vaciar el promedio, los picos, la cascada y el sonograma': ['Clear the average, the peaks, the waterfall and the sonogram', 'Buida la mitjana, els pics, la cascada i el sonograma'],
  'Ponerlo como en DUSKing': ['Set it as in DUSKing', 'Posa\'l com a DUSKing'], 'Octavas': ['Octaves', 'Octaves'], 'Notas': ['Notes', 'Notes'], 'Curva': ['Curve', 'Corba']
}).forEach(([k, [en, ca]]) => { if (!(k in EN)) EN[k] = en; if (!(k in CATALA)) CATALA[k] = ca; });
})(); // ── fin de los nombres propios
