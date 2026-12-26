/* ============================================================================
   EQRES · el visor
   Lo que se ve: el espectro de lo que entra, tenue y de abajo arriba; la
   REDUCCIÓN colgando del borde de arriba, en el color de la familia —la del
   segundo canal, a rayas, cuando no va enlazado—, de 0 a 24 dB; DESDE y HASTA
   como dos bordes con lo de fuera en sombra; y la CURVA DE SENSIBILIDAD con
   sus seis nodos, en el centro, de −12 a +12 dB.
   Lo que se toca, en la misma geometría que lo que se pinta (`erGeo`):
   · un NODO se arrastra —a los lados la frecuencia, arriba y abajo la
     ganancia—; pulsado sin mover, se pone o se quita en SOLO; con ⌥, su
     ganancia vuelve a 0;
   · un BORDE se arrastra: DESDE o HASTA.
   Un paso de deshacer por gesto, y cada cambio por `arecTocaDest`: se graba
   como la automatización. El rectángulo se toma al empezar el gesto.
   Lo que pinta lo manda el worklet al asa (`h.vis`): el espectro y las dos
   reducciones en `ER_VIS` puntos de 20 Hz a 20 kHz; sin asa —el render
   fuera de línea, la pista sin montar—, sólo la curva y los bordes.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { erGeo, erVisor, erDibujar });
Object.defineProperties(globalThis, { VISORES: { get: () => VISORES, enumerable: true, configurable: true } });
const ER_VIS_W = 440, ER_VIS_H = 178, ER_VIS_DB = 24, ER_SENS_DB = 12;
function erGeo(W, H) {
  return {
    x: f => eqfX(Math.max(20, Math.min(20000, f)), W),
    f: x => eqfF(Math.max(0, Math.min(W, x)), W),
    yS: g => H / 2 - g / ER_SENS_DB * (H / 2 - 18),
    gS: y => (H / 2 - y) / (H / 2 - 18) * ER_SENS_DB,
    yR: r => Math.min(1, r / ER_VIS_DB) * (H - 8),
    yE: db => H - (Math.max(-90, Math.min(0, db)) + 90) / 90 * H
  };
}
/* El nodo bajo el puntero (1 a 6, o 0) y el borde (1 DESDE, 2 HASTA, o 0). */
function erToque(dev, W, H, x, y) {
  const p = dev.params, G = erGeo(W, H);
  let k = 0, mejor = 28;
  for (let i = 1; i <= ER_NODOS; i++) {
    const px = G.x(+p['s' + i + 'f'] || ER_NODOS_F[i - 1]), py = G.yS(+p['s' + i + 'g'] || 0), d = Math.hypot(px - x, py - y);
    if (d < mejor) { mejor = d; k = i; }
  }
  if (k) return { nodo: k, borde: 0 };
  const x0 = G.x(+p.fmin || 200), x1 = G.x(+p.fmax || 16000);
  if (Math.abs(x - x0) < 16) return { nodo: 0, borde: 1 };
  if (Math.abs(x - x1) < 16) return { nodo: 0, borde: 2 };
  return { nodo: 0, borde: 0 };
}
function erVisor(dev, apply) {
  const caja = el('div', 'ercaja');
  const cv = el('canvas', 'lefovis ercv');
  cv.width = ER_VIS_W * 2; cv.height = ER_VIS_H * 2;
  cv.style.cssText = 'width:' + ER_VIS_W + 'px;height:' + ER_VIS_H + 'px;display:block;'
    + 'border:1px solid var(--bisel);border-radius:2px;touch-action:none';
  cv._dev = dev; cv._dib = 'eqres'; cv._hover = null;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', T('Espectro de EQRes'));
  const defs = {};
  DEVICES.eqres.p.forEach(d => { defs[d.k] = d; });
  const dest = k => (typeof mapDestDeMando === 'function' ? mapDestDeMando(k) : '');
  const enLienzo = (ev, r) => [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height];
  const poner = (k, v) => {
    const d = defs[k]; v = Math.max(d.min, Math.min(d.max, v));
    if (Math.abs((+dev.params[k] || 0) - v) < 1e-9) return;
    const ds = dest(k);
    arecTocaDest(ds, () => ponerParam(dev, d, v, apply));
    if (typeof mapRefrescar === 'function') mapRefrescar(ds, v);
  };
  cv.onpointerdown = e => {
    if (e.button !== 0) return;
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const [x0, y0] = enLienzo(e, r), W = cv.width, Hh = cv.height, t = erToque(dev, W, Hh, x0, y0);
    if (!t.nodo && !t.borde) return;
    e.preventDefault();
    H.push();
    const G = erGeo(W, Hh);
    if (t.nodo && e.altKey) { poner('s' + t.nodo + 'g', 0); return; }
    arrastre(e, {
      umbral: 4,
      onMove: ev => {
        const [x, y] = enLienzo(ev, r);
        if (t.nodo) {
          poner('s' + t.nodo + 'f', Math.round(G.f(x)));
          poner('s' + t.nodo + 'g', Math.round(G.gS(y) * 10) / 10);
        } else {
          const f = Math.round(G.f(x));
          if (t.borde === 1) poner('fmin', Math.min(f, +dev.params.fmax || 16000));
          else poner('fmax', Math.max(f, +dev.params.fmin || 200));
        }
      },
      onEnd: (ev, movido) => {
        /* Pulsar un nodo sin moverlo lo pone en SOLO, o lo quita. */
        if (!movido && t.nodo) poner('solo', Math.round(+dev.params.solo || 0) === t.nodo ? 0 : t.nodo);
      }
    });
  };
  cv.onpointermove = ev => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const [x, y] = enLienzo(ev, r), t = erToque(dev, cv.width, cv.height, x, y);
    const k = t.nodo ? 'n' + t.nodo : t.borde ? 'b' + t.borde : '';
    if (k === cv._hover) return;
    cv._hover = k;
    cv.style.cursor = t.nodo ? 'move' : t.borde ? 'ew-resize' : 'default';
    cv.title = t.nodo ? T('Nodo ') + t.nodo + ' · ' + T('arrastra para moverlo; pulsa para ponerlo en solo; ⌥ + clic lo devuelve a 0 dB')
      : t.borde === 1 ? T('Desde') + ' · ' + T('arrastra para moverlo')
      : t.borde === 2 ? T('Hasta') + ' · ' + T('arrastra para moverlo') : '';
  };
  cv.onpointerleave = () => { cv._hover = null; cv.style.cursor = 'default'; };
  caja.appendChild(cv);
  return ESPBANDAS.poner(caja, cv, dev);
}
function erDibujar(g, cv, dev) {
  const W = cv.width, H = cv.height, p = dev.params, G = erGeo(W, H);
  const h = typeof manejadorDe === 'function' ? manejadorDe(dev) : null, v = h && h.vis;
  g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
  eqfRejilla(g, W, H, 0, H);
  const col = colorFam(dev.type) || TEMA.famFx || '#D9432F', N = ER_VIS;
  const X = i => i * W / (N - 1);
  /* El espectro de lo que entra: en doceavos de octava, de sus muestras; en
     detalle, el que manda el worklet, que es con el que decide. */
  if (ESPBANDAS.vista) ESPBANDAS.dibuja(g, dev, W, H, true);
  else if (v && !v[2]) {
    g.beginPath(); g.moveTo(0, H);
    let hay = false;
    for (let i = 0; i < N; i++) { const d = v[4 + i]; if (d === d) { g.lineTo(X(i), G.yE(d)); hay = true; } else g.lineTo(X(i), H); }
    g.lineTo(W, H); g.closePath();
    if (hay) { g.globalAlpha = 0.5; g.fillStyle = TEMA.n3 || '#333'; g.fill(); g.globalAlpha = 1; }
  }
  /* Lo de fuera de DESDE y HASTA, en sombra, y los dos bordes. */
  const x0 = G.x(+p.fmin || 200), x1 = G.x(+p.fmax || 16000);
  g.globalAlpha = 0.55; g.fillStyle = TEMA.n0 || '#0C0E10';
  g.fillRect(0, 0, x0, H); g.fillRect(x1, 0, W - x1, H); g.globalAlpha = 1;
  const hv = cv._hover;
  [[x0, 'b1'], [x1, 'b2']].forEach(([x, k]) => { g.fillStyle = hv === k ? (TEMA.ink || '#EEE') : (TEMA.inkDim || TEMA.n6 || '#888'); g.fillRect(Math.round(x) - 1, 0, 2, H); });
  /* El SOLO: lo de fuera de su nodo, en sombra también. */
  const sb = erPrep(p, new Float64Array(20)), so = Math.round(+p.solo || 0), sl = [0, 0];
  if (so && erSoloLim(sb, so, sl)) {
    const a = G.x(Math.max(20, sl[0])), b = G.x(Math.min(20000, sl[1]));
    g.globalAlpha = 0.45; g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, a, H); g.fillRect(b, 0, W - b, H); g.globalAlpha = 1;
  }
  /* La reducción, colgando de arriba. */
  if (v && !v[2]) {
    const tira = (o, raya) => {
      g.beginPath(); g.moveTo(0, 0);
      for (let i = 0; i < N; i++) g.lineTo(X(i), G.yR(v[o + i]));
      g.lineTo(W, 0);
      if (!raya) { g.closePath(); g.globalAlpha = 0.35; g.fillStyle = col; g.fill(); g.globalAlpha = 1; }
      g.setLineDash(raya ? [8, 6] : []); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
    };
    tira(4 + N, false);
    let distinto = false;
    for (let i = 0; i < N; i++) if (Math.abs(v[4 + N + i] - v[4 + 2 * N + i]) > 0.05) { distinto = true; break; }
    if (distinto) tira(4 + 2 * N, true);
  }
  /* La curva de sensibilidad y sus nodos. */
  const tinta = TEMA.inkMed || TEMA.n7 || '#BBB';
  g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  g.strokeStyle = tinta; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= W; x += 4) { const y = G.yS(erSens(sb, G.f(x))); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
  g.font = '600 18px ' + (TEMA.mono || 'monospace'); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= ER_NODOS; i++) {
    const x = G.x(+p['s' + i + 'f'] || ER_NODOS_F[i - 1]), y = G.yS(+p['s' + i + 'g'] || 0), on = so === i || hv === 'n' + i;
    g.beginPath(); g.arc(x, y, 12, 0, 6.2832);
    g.fillStyle = so === i ? (TEMA.amber || '#E86A33') : (TEMA.n0 || '#0C0E10'); g.fill();
    g.strokeStyle = on ? (TEMA.ink || '#EEE') : tinta; g.lineWidth = on ? 3 : 2; g.stroke();
    g.fillStyle = so === i ? (TEMA.sobreAmber || TEMA.n0 || '#000') : tinta; g.fillText(String(i), x, y + 1);
  }
  /* Arriba a la derecha, lo que más reduce ahora; o que duerme. */
  g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = TEMA.inkDim || TEMA.n6 || '#888';
  const txt = !v ? '' : v[2] ? T('sin señal') : v[3] > 0.05 ? '−' + (+v[3]).toFixed(1).replace('.', ',') + ' dB' : '';
  if (txt) g.fillText(txt, W - 10, 8);
  if (so) { g.textAlign = 'left'; g.fillStyle = TEMA.amber || '#E86A33'; g.fillText(T('SOLO') + ' ' + so, 10, 8); }
}

/* Los rótulos que no tenían inglés. `nuevo` no pisa una clave que otro
   dispositivo ya tenga. Los de los seis nodos, uno a uno: el nombre de un
   parámetro llega entero a `T()`. */
(function () {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });
  const en = {
    'Umbral': 'Threshold', 'Nitidez': 'Sharpness', 'Modo': 'Mode', 'SUAVE': 'SOFT', 'FIRME': 'FIRM', 'DURO': 'HARD',
    'Referencia': 'Reference', 'LOCAL': 'LOCAL', 'CURVA': 'CURVE', 'Desde': 'From', 'Hasta': 'To',
    'Profundidad': 'Depth', 'Ataque': 'Attack', 'Liberación': 'Release', 'Estéreo': 'Stereo', 'L/R': 'L/R', 'M/S': 'M/S',
    'Enlace': 'Link', 'Equilibrio': 'Balance', 'Profundidad de la clave': 'Key depth', 'Rango de la clave': 'Key range',
    'Clave': 'Key', 'Rango': 'Range', 'Motor': 'Engine', 'ESPECTRAL': 'SPECTRAL', 'CERO LATENCIA': 'ZERO LATENCY',
    'Resolución': 'Resolution', 'RÁPIDA': 'FAST', 'MEDIA': 'MEDIUM', 'FINA': 'FINE', 'Mezcla': 'Mix', 'Salida': 'Output',
    'Escuchar': 'Listen', 'NORMAL': 'NORMAL', 'LO QUITADO': 'REMOVED', 'Solo': 'Solo', 'SOLO': 'SOLO',
    'DETECCIÓN': 'DETECTION', 'REDUCCIÓN': 'REDUCTION', 'ESPECTRO': 'SPECTRUM', 'ESTÉREO': 'STEREO', 'CLAVE': 'KEY',
    'NINGUNA': 'NONE', 'Sin clave': 'No key', 'Espectro de EQRes': 'EQRes spectrum', 'sin señal': 'no signal',
    'Nodo ': 'Node ', 'arrastra para moverlo': 'drag to move it',
    'arrastra para moverlo; pulsa para ponerlo en solo; ⌥ + clic lo devuelve a 0 dB': 'drag to move it; click to solo it; ⌥-click sets it back to 0 dB',
    'EQRes': 'EQRes'
  };
  for (let i = 1; i <= ER_NODOS; i++) { en['Nodo ' + i] = 'Node ' + i; en['Nodo ' + i + ' · frecuencia'] = 'Node ' + i + ' · frequency'; }
  nuevo(EN, en);
})();

/* GLITCHELER · su inglés. Va aquí, detrás de `EN` y delante de los visores,
   en un `Object.assign` como el del puente MCP: lo que ya tenía clave
   —TIEMPO, Repeticiones, Cuantizar, Congelar, CONGELADO, Probabilidad,
   Semilla, Bucle, Modo, Varispeed, Sentido, Tono, Cantidad, Mezcla,
   Anchura, Estéreo, APAGADO, PASO BAJO, PASO ALTO, Tirar— no se repite. */
Object.assign(EN, {
  'Glitcheler': 'Glitcheler', 'MACRO': 'MACRO', 'MICRO': 'MICRO', 'CORROMPER': 'CORRUPT',
  'Ventana': 'Window', 'GRABA': 'RECORDS', 'Déjà vu': 'Déjà vu', 'Torcer': 'Bend', 'Romper': 'Break',
  'Trozo': 'Slice', 'Silencio': 'Silence', 'Golpes': 'Hits', 'Corromper': 'Corrupt',
  'COMPARTIDO': 'SHARED', 'ÚNICO': 'UNIQUE',
  'DECIMAR': 'DECIMATE', 'CORTES': 'DROPOUTS', 'DESTRUIR': 'DESTROY', 'FILTRO DJ': 'DJ FILTER', 'VINILO': 'VINYL',
  'POCOS': 'FEW', 'MUCHOS': 'MANY', 'SATURA': 'SATURATE', 'RECORTA': 'CLIP', 'CRUJE': 'CRACKLE', 'GASTADO': 'WORN',
  'SIN SEÑAL': 'NO SIGNAL', 'TROZO': 'SLICE', 'GLITCH': 'GLITCH', 'EN DIRECTO': 'LIVE',
  'Otra semilla: otro patrón de azar, igual de fijo. Los mandos no se tocan.': 'Another seed: another random pattern, just as fixed. The controls are left alone.'
});
/* DATAMOD · su inglés y su catalán. Sólo lo que falta: lo que ya tenía clave
   —TIEMPO, MODULACIÓN, Umbral, Caída, Modo, Inicio, Largo, Tramo, BUCLE,
   VAIVÉN, Fuente…— se queda como está, para no cambiar otros paneles. */
(() => {
  const S = {
    'DataMod': ['DataMod', 'DataMod'],
    'Modula con datos del mundo real': [null, 'Modula amb dades del món real'],
    'SISMÓGRAFO': ['SEISMOGRAPH', 'SISMÒGRAF'], 'SATÉLITES': ['SATELLITES', 'SATÈL·LITS'],
    'TERREMOTOS': ['EARTHQUAKES', 'TERRATRÈMOLS'], 'OLEAJE': ['SWELL', 'ONATGE'],
    'CLIMA ESPACIAL': ['SPACE WEATHER', 'CLIMA ESPACIAL'],
    'AL TEMPO': ['IN TEMPO', 'AL TEMPO'], 'EN DIRECTO': ['LIVE', 'EN DIRECTE'],
    'AUTO': ['AUTO', 'AUTO'], 'FIJA': ['FIXED', 'FIXA'], 'EVENTO': ['EVENT', 'ESDEVENIMENT'],
    'FUENTE': ['SOURCE', 'FONT'], 'CANALES': ['CHANNELS', 'CANALS'], 'TIEMPO': ['TIME', 'TEMPS'], 'MODULACIÓN': ['MODULATION', 'MODULACIÓ'],
    'Fuente': ['Source', 'Font'], 'Lugar': ['Place', 'Lloc'], 'Ciudad': ['City', 'Ciutat'], 'Modo': ['Mode', 'Mode'],
    'Largo': ['Length', 'Llarg'], 'Inicio': ['Start', 'Inici'], 'Tramo': ['Span', 'Tram'], 'Vuelta': ['Repeat', 'Volta'],
    'Umbral': ['Threshold', 'Llindar'], 'Caída': ['Decay', 'Caiguda'], 'Datos': ['Data', 'Dades'],
    'Suavizado ': ['Smoothing ', 'Suavitzat '],
    'Onda': ['Wave', 'Ona'], 'Envolvente': ['Envelope', 'Envolupant'], 'Ruido de fondo': ['Background noise', 'Soroll de fons'],
    'Sacudida': ['Shaking', 'Sacsejada'], 'Elevación': ['Elevation', 'Elevació'], 'Velocidad radial': ['Radial speed', 'Velocitat radial'],
    'Latitud': ['Latitude', 'Latitud'], 'En sombra': ['In shadow', "A l'ombra"], 'Acimut': ['Azimuth', 'Azimut'],
    'Longitud': ['Longitude', 'Longitud'], 'Distancia': ['Distance', 'Distància'], 'Altitud': ['Altitude', 'Altitud'],
    'Magnitud': ['Magnitude', 'Magnitud'], 'Sismos por hora': ['Quakes per hour', 'Sismes per hora'], 'Profundidad': ['Depth', 'Profunditat'],
    'Altura de ola': ['Wave height', "Alçada d'ona"], 'Periodo': ['Period', 'Període'], 'Marea': ['Tide', 'Marea'],
    'Mar de viento': ['Wind sea', 'Mar de vent'], 'Mar de fondo': ['Ground swell', 'Mar de fons'], 'Periodo del fondo': ['Swell period', 'Període del fons'],
    'Dirección': ['Direction', 'Direcció'], 'Temperatura del agua': ['Water temperature', "Temperatura de l'aigua"], 'Corriente': ['Current', 'Corrent'],
    'Viento solar': ['Solar wind', 'Vent solar'], 'Campo Bz': ['Bz field', 'Camp Bz'], 'Densidad': ['Density', 'Densitat'],
    'Rayos X': ['X-rays', 'Raigs X'], 'Campo total': ['Total field', 'Camp total'], 'Temperatura': ['Temperature', 'Temperatura'],
    'Índice Kp': ['Kp index', 'Índex Kp'],     'Todo el mundo': ['Whole world', 'Tot el món'], 'Península Ibérica': ['Iberian Peninsula', 'Península Ibèrica'],
    'Canarias': ['Canary Islands', 'Canàries'], 'Italia': ['Italy', 'Itàlia'], 'Grecia y Turquía': ['Greece and Turkey', 'Grècia i Turquia'],
    'Islandia': ['Iceland', 'Islàndia'], 'Japón': ['Japan', 'Japó'], 'Chile y Perú': ['Chile and Peru', 'Xile i Perú'],
    'California': ['California', 'Califòrnia'], 'Indonesia': ['Indonesia', 'Indonèsia'],
    'PAB · San Pablo de los Montes (Toledo)': ['PAB · San Pablo de los Montes (Toledo)', 'PAB · San Pablo de los Montes (Toledo)'],
    'MTE · Manteigas (Portugal)': ['MTE · Manteigas (Portugal)', 'MTE · Manteigas (Portugal)'],
    'BFO · Selva Negra (Alemania)': ['BFO · Black Forest (Germany)', 'BFO · Selva Negra (Alemanya)'],
    'STU · Stuttgart (Alemania)': ['STU · Stuttgart (Germany)', 'STU · Stuttgart (Alemanya)'],
    'HGN · Heimansgroeve (Países Bajos)': ['HGN · Heimansgroeve (Netherlands)', 'HGN · Heimansgroeve (Països Baixos)'],
    'SFJD · Kangerlussuaq (Groenlandia)': ['SFJD · Kangerlussuaq (Greenland)', 'SFJD · Kangerlussuaq (Groenlàndia)'],
    'ANMO · Albuquerque (EE. UU.)': ['ANMO · Albuquerque (USA)', 'ANMO · Albuquerque (EUA)'],
    'COLA · College (Alaska)': ['COLA · College (Alaska)', 'COLA · College (Alaska)'],
    'MAJO · Matsushiro (Japón)': ['MAJO · Matsushiro (Japan)', 'MAJO · Matsushiro (Japó)'],
    'SNZO · Wellington (Nueva Zelanda)': ['SNZO · Wellington (New Zealand)', 'SNZO · Wellington (Nova Zelanda)'],
    'Mar del Norte': ['North Sea', 'Mar del Nord'], 'Cabo de Hornos': ['Cape Horn', "Cap d'Horn"],
    'L1 · entre el Sol y la Tierra': ['L1 · between the Sun and the Earth', 'L1 · entre el Sol i la Terra'],
    'Sevilla': ['Seville', 'Sevilla'], 'Lisboa': ['Lisbon', 'Lisboa'], 'París': ['Paris', 'París'], 'Londres': ['London', 'Londres'],
    'Berlín': ['Berlin', 'Berlín'], 'Nueva York': ['New York', 'Nova York'], 'Ciudad de México': ['Mexico City', 'Ciutat de Mèxic'],
    'Tokio': ['Tokyo', 'Tòquio'], 'Sídney': ['Sydney', 'Sydney'],
    'Actualizar': ['Refresh', 'Actualitzar'], 'Vuelve a pedir los datos ahora.': ['Asks for the data again now.', 'Torna a demanar les dades ara.'],
    'De dónde vienen los datos': ['Where the data comes from', "D'on vénen les dades"],
    'Ciudad desde la que se mira el cielo o se miden las distancias': ['City the sky is seen from and distances are measured from', 'Ciutat des de la qual es mira el cel o es mesuren les distàncies'],
    'Pidiendo datos…': ['Requesting data…', 'Demanant dades…'],
    'Sin conexión: suena lo guardado': ['Offline: playing what was kept', 'Sense connexió: sona el desat'],
    'Sin conexión y sin datos guardados': ['Offline and no data kept', 'Sense connexió i sense dades desades'],
    'Sin datos todavía': ['No data yet', 'Encara sense dades'],
    'Recibido hace %s': ['Received %s ago', 'Rebut fa %s'],
    'Datos guardados en el proyecto': ['Data kept in the project', 'Dades desades al projecte'],
    'TIEMPO Y AIRE': ['WEATHER AND AIR', 'TEMPS I AIRE'], 'MAREAS': ['TIDES', 'MAREES'], 'WIKIPEDIA': ['WIKIPEDIA', 'VIQUIPÈDIA'], 'PLANETAS': ['PLANETS', 'PLANETES'],
    'Viento': ['Wind', 'Vent'], 'Rachas': ['Gusts', 'Ràfegues'], 'Lluvia': ['Rain', 'Pluja'], 'Humedad': ['Humidity', 'Humitat'],
    'Presión': ['Pressure', 'Pressió'], 'Nubes': ['Clouds', 'Núvols'], 'Sol': ['Sun', 'Sol'], 'Dirección del viento': ['Wind direction', 'Direcció del vent'],
    'Índice UV': ['UV index', 'Índex UV'], 'Calidad del aire': ['Air quality', "Qualitat de l'aire"], 'Partículas PM2,5': ['PM2.5 particles', 'Partícules PM2,5'],
    'Partículas PM10': ['PM10 particles', 'Partícules PM10'], 'Dióxido de nitrógeno': ['Nitrogen dioxide', 'Diòxid de nitrogen'], 'Ozono': ['Ozone', 'Ozó'],
    'Nivel del mar': ['Sea level', 'Nivell del mar'], 'Marea prevista': ['Predicted tide', 'Marea prevista'], 'Sobreelevación': ['Surge', 'Sobreelevació'],
    'Velocidad de la marea': ['Tide speed', 'Velocitat de la marea'],
    'Eastport (Maine)': ['Eastport (Maine)', 'Eastport (Maine)'], 'Anchorage (Alaska)': ['Anchorage (Alaska)', 'Anchorage (Alaska)'],
    'Boston': ['Boston', 'Boston'], 'Seattle': ['Seattle', 'Seattle'], 'Juneau (Alaska)': ['Juneau (Alaska)', 'Juneau (Alaska)'],
    'La Jolla (California)': ['La Jolla (California)', 'La Jolla (Califòrnia)'], 'Key West (Florida)': ['Key West (Florida)', 'Key West (Florida)'],
    'Honolulu': ['Honolulu', 'Honolulu'], 'San Francisco': ['San Francisco', 'San Francisco'],
    'Todas las wikis': ['All wikis', 'Tots els wikis'], 'Wikipedia en español': ['Spanish Wikipedia', 'Viquipèdia en castellà'],
    'Wikipedia en inglés': ['English Wikipedia', 'Viquipèdia en anglès'], 'Viquipèdia': ['Catalan Wikipedia', 'Viquipèdia'],
    'Wikipedia en alemán': ['German Wikipedia', 'Viquipèdia en alemany'], 'Wikipedia en francés': ['French Wikipedia', 'Viquipèdia en francès'],
    'Wikidata': ['Wikidata', 'Wikidata'], 'Wikimedia Commons': ['Wikimedia Commons', 'Wikimedia Commons'],
    'Ediciones por minuto': ['Edits per minute', 'Edicions per minut'], 'Tamaño de la edición': ['Edit size', "Mida de l'edició"],
    'Bytes por minuto': ['Bytes per minute', 'Bytes per minut'], 'Páginas nuevas por minuto': ['New pages per minute', 'Pàgines noves per minut'],
    'Parte de bots': ['Share of bots', 'Part de bots'], 'Crece o mengua': ['Grows or shrinks', 'Creix o minva'],
    'Luna': ['Moon', 'Lluna'], 'Mercurio': ['Mercury', 'Mercuri'], 'Venus': ['Venus', 'Venus'], 'Marte': ['Mars', 'Mart'],
    'Júpiter': ['Jupiter', 'Júpiter'], 'Saturno': ['Saturn', 'Saturn'], 'Urano': ['Uranus', 'Urà'], 'Neptuno': ['Neptune', 'Neptú'],
    'Fase': ['Phase', 'Fase'], 'Movimiento aparente': ['Apparent motion', 'Moviment aparent'], 'Separación del Sol': ['Angle from the Sun', 'Separació del Sol'],
    'Longitud eclíptica': ['Ecliptic longitude', 'Longitud eclíptica'],
    'Lo que se escucha de la fuente': ['What is listened to in the source', 'El que se sent de la font']
  };
  for (let i = 1; i <= 8; i++) S['Fuente ' + i] = ['Source ' + i, 'Font ' + i];
  for (const L of ['A', 'B', 'C', 'D']) {
    S['Canal ' + L] = ['Channel ' + L, 'Canal ' + L];
    S['Suavizado ' + L] = ['Smoothing ' + L, 'Suavitzat ' + L];
    S['Escala ' + L] = ['Scale ' + L, 'Escala ' + L];
  }
  /* Los nombres propios que no cambian —ciudades, satélites— y los canales
     de variación llevan entrada idéntica: así consta que están vistos. */
  DM_OBS.forEach(o => { if (!S[o[0]]) S[o[0]] = [o[0], o[0]]; });
  DM_FUENTES[1].lugares.forEach(l => { if (!S[l[0]]) S[l[0]] = [l[0], l[0]]; });
  ['ΔA', 'ΔB', 'ΔC', 'ΔD'].forEach(k => { S[k] = [k, k]; });
  Object.keys(S).forEach(k => {
    if (S[k][0] != null && !(k in EN)) EN[k] = S[k][0];
    if (S[k][1] != null && !(k in CATALA)) CATALA[k] = S[k][1];
  });
})();

const VISORES = {
  /* DATAMOD · los cuatro canales (ver DATAMOD · el panel y el visor). */
  datamod: (g, cv, dev) => dmDibujar(g, cv, dev),
  /* PADSONIQ · los armónicos de la forma y el perfil (ver PADSONIQ · el sonido, el panel y las tablas). */
  padsa: (g, cv, dev) => padsDibArm(g, cv, dev),
  padsp: (g, cv, dev) => padsDibPerfil(g, cv, dev),
  /* OKTOWALLET · el ciclo con el filtro y la ventana, y las once bandas. */
  oktowallet: (g, cv, dev) => okwDibujar(g, cv, dev),
  /* CZ-TOP · la onda de la línea y su envolvente (ver CZ-TOP · el tono, el panel y los .syx). */
  cztop: (g, cv, dev) => cztDibujar(g, cv, dev),
  morty: (g, cv, dev) => MORTY.dibujar(g, cv, dev),
  cztopenv: (g, cv, dev) => cztDibEnv(g, cv, dev),
  /* CHORAIL · el camino de las vocales (ver CHORAIL · la ficha, el panel y el dibujo de las vocales). */
  choirucca: (g, cv, dev) => crDibujar(g, cv, dev),
  /* OBI · las envolventes del filtro y de amplitud (ver OBI · el patch, el panel y los .fxp). */
  obief: (g, cv, dev) => obiEnvFiltro(g, cv, dev),
  obiea: (g, cv, dev) => obiEnvAmp(g, cv, dev),
  /* BISHOP · el algoritmo y las envolventes (ver BISHOP · la voz, el panel y los .syx). */
  bishop: (g, cv, dev) => bshDibujar(g, cv, dev),
  bishopeg: (g, cv, dev) => bshEnvOp(g, cv, dev),
  bishoptono: (g, cv, dev) => bshEnvTono(g, cv, dev),
  /* STEPPER · la rejilla de pasos (ver el banner STEPPER · la rejilla). */
  stepper: (g, cv, dev) => stDibujar(g, cv, dev),
  /* JUPITER · las cuatro bandas y sus cruces (ver el banner JUPITER · el visor). */
  jupiter: (g, cv, dev) => jupDibujar(g, cv, dev),
  /* OTTER · las tres bandas con sus umbrales, que se arrastran (ver el banner
     OTTER · el visor). */
  otter: (g, cv, dev) => otrDibujar(g, cv, dev),
  /* DEESS · la reducción de los últimos cuatro segundos, colgando del techo,
     de 0 a 18 dB; al pie, la de ahora y el pico de la clave contra el umbral. */
  deess: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type), pie = Math.round(H * 0.3), alto = H - pie, TOPE = 18;
    g.fillStyle = TEMA.n2;
    for (let d = 6; d < TOPE; d += 6) g.fillRect(0, Math.round(d / TOPE * alto), W, 1);
    if (h && h.hist) {
      const n = h.hist.length, dx = W / n;
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const v = h.hist[(h.ih + i) % n];
        if (v > 0.02) g.fillRect(Math.floor(i * dx), 0, Math.ceil(dx), Math.max(1, Math.min(1, v / TOPE) * alto));
      }
    }
    g.fillStyle = TEMA.n3; g.fillRect(0, alto, W, 1);
    g.font = '17px ' + TEMA.mono; g.textBaseline = 'alphabetic'; g.textAlign = 'right';
    ['6', '12'].forEach((t, i) => {
      const y = Math.round((i + 1) * 6 / TOPE * alto);
      g.fillStyle = TEMA.n0; g.fillRect(W - 30, y - 19, 30, 18);
      g.fillStyle = TEMA.inkFaint || TEMA.n6; g.fillText(t, W - 5, y - 4);
    });
    const cifra = (x, rot, val, viva) => {
      g.textAlign = 'center';
      g.font = '15px ' + TEMA.mono; g.fillStyle = TEMA.inkFaint || TEMA.n6;
      g.fillText(T(rot), x, alto + pie * 0.38);
      g.font = '22px ' + TEMA.mono; g.fillStyle = viva ? col : (TEMA.inkMed || TEMA.n8);
      g.fillText(val, x, alto + pie * 0.86);
    };
    const num = v => v === v && v > -150 ? (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) : '—';
    const gr = h ? h.gr : 0, kp = h ? h.kp : -200;
    cifra(W / 4, 'REDUCCIÓN', gr > 0.05 ? num(-gr) : '0.0', false);
    cifra(W * 3 / 4, 'CLAVE', num(kp), kp > +dev.params.thr);
  },
  /* TRANSIT · cuánto sube y cuánto baja la banda, los últimos cuatro
     segundos, alrededor de la raya de 0 dB: hacia arriba lo que realza, hacia
     abajo lo que quita, hasta ±24 dB. Al pie, lo más alto y lo más bajo del
     último instante. */
  transit: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type), pie = Math.round(H * 0.3), alto = H - pie, yc = Math.round(alto / 2), TOPE = 24;
    g.fillStyle = TEMA.n2;
    for (const d of [-12, 12]) g.fillRect(0, Math.round(yc - d / TOPE * yc), W, 1);
    let sube = 0, baja = 0;
    if (h && h.hist) {
      const n = h.hist.length / 2, dx = W / n;
      for (let i = 0; i < n; i++) {
        const j = (h.ih + i) % n, a = h.hist[2 * j], b = h.hist[2 * j + 1];
        const x = Math.floor(i * dx), w = Math.ceil(dx);
        g.fillStyle = col;
        if (a > 0.05) { const l = Math.min(1, a / TOPE) * yc; g.fillRect(x, yc - l, w, l); }
        g.fillStyle = TEMA.n6 || col;
        if (b < -0.05) { const l = Math.min(1, -b / TOPE) * yc; g.fillRect(x, yc, w, l); }
      }
      const u = (h.ih + n - 1) % n;
      for (let k = 0; k < 16; k++) { const j = (u - k + n) % n; sube = Math.max(sube, h.hist[2 * j]); baja = Math.min(baja, h.hist[2 * j + 1]); }
    }
    g.fillStyle = TEMA.n4 || TEMA.n3; g.fillRect(0, yc, W, 1);
    g.fillStyle = TEMA.n3; g.fillRect(0, alto, W, 1);
    const cifra = (x, rot, val) => {
      g.textAlign = 'center';
      g.font = '15px ' + TEMA.mono; g.fillStyle = TEMA.inkFaint || TEMA.n6;
      g.fillText(T(rot), x, alto + pie * 0.38);
      g.font = '22px ' + TEMA.mono; g.fillStyle = TEMA.inkMed || TEMA.n8;
      g.fillText(val, x, alto + pie * 0.86);
    };
    g.textBaseline = 'alphabetic';
    cifra(W / 4, 'SUBE', sube > 0.05 ? '+' + sube.toFixed(1) : '0.0');
    cifra(W * 3 / 4, 'BAJA', baja < -0.05 ? '−' + (-baja).toFixed(1) : '0.0');
  },
  /* BRIGADIER · las dos luces, el tiempo y el reloj (banner BRIGADIER · el visor). */
  brigadier: (g, cv, dev) => brgDibujar(g, cv, dev),
  /* VAMP · el bafle tal como suena y la pila de tono (banner VAMP · el bafle y el visor). */
  vamp: (g, cv, dev) => vampDibujar(g, cv, dev),
  /* TUNING · la nota, los cents y la aguja, el estrobo o la curva (ver el
     banner TUNING · el visor). */
  tuning: (g, cv, dev) => tunDibujar(g, cv, dev),
  /* EQ Y FILTROS · la curva de Shavr, la fase de RotEQ, el patrón de Bandito
     y la curva de EQlibrum (ver el banner EQ Y FILTROS · los visores). */
  shavr: (g, cv, dev) => shvDibujar(g, cv, dev),
  roteq: (g, cv, dev) => rotDibujar(g, cv, dev),
  banditoRej: (g, cv, dev) => bndRejDibujar(g, cv, dev),
  eqlCurva: (g, cv, dev) => eqlDibujar(g, cv, dev),
  /* EQRES · el espectro, la reducción y la curva de sensibilidad (ver el
     banner EQRES · el visor). */
  eqres: (g, cv, dev) => erDibujar(g, cv, dev),
  /* ALIGN · la correlación con la referencia (ver el banner ALIGN · aprender
     y el visor). */
  align: (g, cv, dev) => alnDibujar(g, cv, dev),
  /* EXTINSERT · los niveles del envío y la vuelta, y qué hace (ver el banner
     EXTINSERT · la ruta, medir y grabar la vuelta). */
  extinsert: (g, cv, dev) => extDibujar(g, cv, dev),
  /* GLITCHELER · el búfer y quién lo lee. La raya fina es AHORA, a cuatro
     quintos del ancho: a su izquierda, la onda de lo grabado; la ranura en
     curso, sombreada en el color de la familia si glitchea, con una raya en
     cada trozo, y siguiendo a la derecha lo que le queda. La raya gruesa es
     el cabezal que suena: pegada a AHORA es la entrada en directo, y
     separada, lo que se lee del búfer. Congelado, el bucle va enmarcado.
     Al pie, qué está haciendo. */
  glitch: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type), tenue = TEMA.inkFaint || TEMA.n6;
    const pie = Math.round(H * 0.2), alto = H - pie, yc = alto / 2, amp = alto * 0.45;
    g.fillStyle = TEMA.n2; g.fillRect(0, Math.round(yc), W, 1);
    g.font = '17px ' + TEMA.mono; g.textBaseline = 'middle'; g.textAlign = 'left';
    if (!h || !h.hay) { g.fillStyle = tenue; g.fillText(T('SIN SEÑAL'), 10, alto + pie / 2); return; }
    const s = h.est, w = s[0], rd = s[1], wS = s[2], L = s[3], N = Math.max(1, s[4] | 0), k = s[5] | 0;
    const gl = s[6] > 0.5, cong = s[7] > 0.5, fz = s[8], Lf = s[9], sr = s[11] || 48000;
    const ahora = Math.round(W * 0.8);
    const span = Math.max(0.25 * sr, Math.min(60 * sr, L * 2.5)), px = ahora / span;
    const X = i => ahora - (w - i) * px;
    // la ranura en curso y sus trozos
    const x0 = X(wS), x1 = X(wS + L);
    if (gl) { g.globalAlpha = 0.16; g.fillStyle = col; g.fillRect(x0, 0, x1 - x0, alto); g.globalAlpha = 1; }
    g.fillStyle = gl ? col : TEMA.n3;
    g.fillRect(Math.round(x0), 0, 2, alto); g.fillRect(Math.round(x1) - 1, 0, 2, alto);
    if (gl) for (let j = 1; j < Math.min(N, 64); j++) g.fillRect(Math.round(X(wS + j * L / N)), alto * 0.82, 2, alto * 0.18);
    // la onda, del pico más nuevo hacia atrás
    g.fillStyle = TEMA.n5;
    const nb = Math.min(GL_PK, Math.ceil(span / 512) + 1);
    for (let j = 0; j < nb; j++) {
      const i = (h.ipk - 1 - j + 2 * GL_PK) % GL_PK, mn = h.pk[2 * i], mx = h.pk[2 * i + 1];
      const xr = X(w - j * 512), xl = X(w - (j + 1) * 512);
      if (xr < 0) break;
      g.fillRect(xl, yc - mx * amp, Math.max(1, xr - xl), Math.max(1, (mx - mn) * amp));
    }
    if (cong) { g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(X(fz - Lf), 2, Lf * px, alto - 4); }
    g.fillStyle = TEMA.n4; g.fillRect(ahora, 0, 1, alto);
    if (rd >= 0) { g.fillStyle = col; g.fillRect(Math.round(X(Math.min(rd, w))) - 2, 0, 4, alto); }
    // al pie
    g.fillStyle = TEMA.n3; g.fillRect(0, alto, W, 1);
    g.fillStyle = gl || cong ? col : tenue;
    const txt = cong ? T('CONGELADO') : gl ? (N > 1 ? T('TROZO') + ' ' + (k + 1) + '/' + N : T('GLITCH')) : T('EN DIRECTO');
    g.fillText(txt, 10, alto + pie / 2);
    g.textAlign = 'right'; g.fillStyle = tenue;
    g.fillText(GL_NOM[Math.max(0, Math.min(11, Math.round(+dev.params.div) || 0))] + ' · ' + Math.round(+dev.params.cuant) + ' %', W - 10, alto + pie / 2);
  },
  /* MAXIM · la reducción de los últimos cuatro segundos, colgando del borde
     de arriba hacia abajo, con rayas cada 3 dB hasta 12; y al pie, las tres
     cifras que se miran al maximizar: la reducción de ahora, el pico de
     salida —con un segundo de retención— y la sonoridad a corto plazo, que
     con APRENDER lleva al lado el objetivo. */
  maxim: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev);
    g.fillStyle = TEMA.n0; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type), pie = Math.round(H * 0.3), alto = H - pie, TOPE = 12;
    g.fillStyle = TEMA.n2;
    for (let d = 3; d < TOPE; d += 3) g.fillRect(0, Math.round(d / TOPE * alto), W, 1);
    if (h && h.hist) {
      const n = h.hist.length, dx = W / n;
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const v = h.hist[(h.ih + i) % n];
        if (v > 0.02) g.fillRect(Math.floor(i * dx), 0, Math.ceil(dx), Math.max(1, Math.min(1, v / TOPE) * alto));
      }
    }
    g.fillStyle = TEMA.n3; g.fillRect(0, alto, W, 1);
    g.font = '17px ' + TEMA.mono; g.textBaseline = 'alphabetic'; g.fillStyle = TEMA.inkFaint || TEMA.n6;
    g.textAlign = 'right';
    ['3', '6', '9'].forEach((t, i) => {
      const y = Math.round((i + 1) * 3 / TOPE * alto);
      g.fillStyle = TEMA.n0; g.fillRect(W - 26, y - 19, 26, 18);
      g.fillStyle = TEMA.inkFaint || TEMA.n6; g.fillText(t, W - 5, y - 4);
    });
    const cifra = (x, rot, val) => {
      g.textAlign = 'center';
      g.font = '15px ' + TEMA.mono; g.fillStyle = TEMA.inkFaint || TEMA.n6;
      g.fillText(T(rot), x, alto + pie * 0.38);
      g.font = '22px ' + TEMA.mono; g.fillStyle = TEMA.inkMed || TEMA.n8;
      g.fillText(val, x, alto + pie * 0.86);
    };
    const num = (v, d) => v === v && Math.abs(v) !== Infinity ? (v < 0 ? '−' : '') + Math.abs(v).toFixed(d) : '—';
    const gr = h ? h.gr : 0, pk = h && h.pico > 1e-9 ? 20 * Math.log10(h.pico) : NaN, st = h ? h.st : NaN;
    cifra(W / 6, 'REDUCCIÓN', gr > 0.05 ? num(-gr, 1) : '0.0');
    cifra(W / 2, 'PICO', num(pk, 1));
    const ap = +dev.params.apr > 0.5;
    cifra(W * 5 / 6, ap ? 'APRENDIENDO' : 'LUFS', num(st, 1) + (ap ? ' / ' + num(+dev.params.obj, 0) : ''));
  },
  /* GOSPELIA · arriba, la nota que se canta; debajo, la de cada voz, y una
     raya en las que callan. */
  gospelia: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev), v = h && h.vis;
    g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type) || colorFam(dev.type) || '#D9432F', tenue = TEMA.inkFaint || TEMA.n6 || '#888';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!v || v.d == null || v.d !== v.d) {
      g.fillStyle = tenue; g.font = '20px ' + TEMA.mono;
      g.fillText(T(v && v.sm ? 'SIN NOTAS' : 'SIN VOZ'), W / 2, H / 2);
      return;
    }
    g.fillStyle = tenue; g.font = '20px ' + TEMA.mono;
    g.fillText(atnNombre(v.d), W / 2, H * 0.18);
    const cw = W / 4;
    (v.v || []).forEach((n, i) => {
      const x = cw * (i + 0.5), hay = n != null && n === n;
      g.fillStyle = hay ? col : tenue; g.font = (hay ? 'bold 30px ' : '24px ') + TEMA.mono;
      g.fillText(hay ? atnNombre(n) : '—', x, H * 0.55);
      g.fillStyle = tenue; g.font = '15px ' + TEMA.mono;
      g.fillText(String(i + 1), x, H * 0.86);
    });
  },
  /* ATUNA · a qué nota va la voz, en grande; debajo, la que se canta y
     cuántos cents se aparta de ella, con la aguja sobre una regla de ±50. */
  atuna: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev), v = h && h.vis;
    g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
    const col = pantFam(dev.type) || colorFam(dev.type) || '#D9432F';
    const y0 = H - 24, x0 = 18, x1 = W - 18, xc = W / 2;
    g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
    [-50, -25, 0, 25, 50].forEach(c => {
      const x = xc + c / 50 * (x1 - xc), a = c ? 6 : 12;
      g.beginPath(); g.moveTo(x, y0 - a); g.lineTo(x, y0 + a); g.stroke();
    });
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const hay = v && v.d != null && v.d === v.d;
    if (!hay) {
      g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888'; g.font = '20px ' + TEMA.mono;
      g.fillText(T(v && v.sm ? 'SIN NOTAS' : 'SIN VOZ'), W / 2, H / 2 - 16);
      return;
    }
    const tr = Math.round(+dev.params.tr || 0);
    const objetivo = v.g != null && v.g === v.g ? v.g : NaN;
    const ref = objetivo === objetivo ? objetivo - tr - (v.tp || 0) : Math.round(v.d);
    if (objetivo === objetivo) { g.fillStyle = col; g.font = 'bold 46px ' + TEMA.mono; g.fillText(atnNombre(objetivo), W / 2, H / 2 - 22); }
    const dc = Math.max(-50, Math.min(50, (v.d - ref) * 100));
    g.fillStyle = TEMA.amber || col;
    g.beginPath(); g.arc(xc + dc / 50 * (x1 - xc), y0, 8, 0, 6.2832); g.fill();
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888'; g.font = '17px ' + TEMA.mono;
    g.fillText(atnNombre(v.d) + ' ' + (dc >= 0 ? '+' : '−') + Math.abs(Math.round(dc)) + '¢', W / 2, H / 2 + 18);
  },
  /* PeakMod · los últimos 2,4 s de lo que ha salido, de la historia que deja
     `pmxCorre` cada 5 ms. Con el cero abajo en los unipolares —envolventes,
     pelota y pulsos— y en el medio en los demás. */
  peakmod: (g, cv, dev) => {
    const W = cv.width, H = cv.height, s = PMX.est.get(dev.id), uni = !!pmxTipo(dev.params).uni;
    g.fillStyle = TEMA.n0 || '#0C0E10'; g.fillRect(0, 0, W, H);
    const y0 = uni ? H - 4 : H / 2, esc = uni ? H - 8 : H / 2 - 4;
    g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0); g.stroke();
    if (!s) return;
    g.strokeStyle = pantFam(dev.type) || colorFam(dev.type) || '#9B6BD6'; g.lineWidth = 2.4;
    g.beginPath();
    for (let k = 0; k < PMX_HIST; k++) {
      const v = s.hist[(s.hi + k) % PMX_HIST], x = k / (PMX_HIST - 1) * W, y = y0 - v * esc;
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  },
  /* FourMS · el ensamble de un Do4. */
  fourms: (g, cv, dev) => fmsDibujar(g, cv, dev),
  /* Trashpler · la onda, el tramo, los marcadores, los trozos y las voces. */
  sampler: (g, cv, dev) => smpDibujar(g, cv, dev),
  /* Romplakt · el mapa de zonas: teclas, velocidades y lo que suena. */
  romplakt: (g, cv, dev) => rmpDibujar(g, cv, dev),
  /* ANS58 · la miniatura de la placa, con la lectura de las voces que suenan
     y una línea discontinua en el Inicio. */
  ans58: (g, cv, dev) => {
    const W = cv.width, H = cv.height;
    g.drawImage(ansMiniLienzo(ansDescodificar(dev.params.placa), dev.params.placa, W, H), 0, 0);
    const xi = W * (+dev.params.ini / 100);
    g.strokeStyle = colorFam(dev.type) || '#E86A33'; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(xi, 0); g.lineTo(xi, H); g.stroke(); g.setLineDash([]);
    ansLecturas(g, dev, 0, 0, W, H, 2);
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
    g.font = '16px ' + TEMA.mono;
    g.fillText(T('PULSA PARA PINTAR'), 8, H - 8);
  },
  /* EQDYN · cuánto está moviendo cada banda, ahora mismo.
     Es la única forma de saber si una EQ dinámica está haciendo algo: la curva
     no se queda quieta y el oído no distingue «no pasa del umbral» de «el
     rango está en cero». La banda que se está editando va marcada. */
  eqdyn: (g, cv, dev) => {
    const W = cv.width, H = cv.height, h = manejadorDe(dev);
    const red = (h && h.red) || [0, 0, 0, 0];
    const multi = +dev.params.modo > 0.5;
    const sel = Math.max(0, Math.min(3, Math.round(+dev.params.banda || 0)));
    g.fillStyle = TEMA.n0 || '#0C0E10';
    g.fillRect(0, 0, W, H);
    const TOPE = 18;                                  // dB de fondo de escala
    const C = eqdCols(W, H), pad = C.pad, alto = C.alto;
    /* Las marcas cada 6 dB: sin ellas el medidor dice «algo» y no «cuánto». */
    g.strokeStyle = TEMA.n3 || '#333'; g.lineWidth = 2;
    for (let d = 0; d <= TOPE; d += 6) {
      const y = pad + alto * (d / TOPE);
      g.beginPath(); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = C[i].x, w = C[i].w;
      const on = +dev.params['on' + (i + 1)] > 0.5;
      const v = Math.max(0, Math.min(TOPE, red[i] || 0));
      g.fillStyle = TEMA.n2 || '#1B1E22';
      g.fillRect(x, pad, w, alto);
      if (on && v > 0.01) {
        /* Crece HACIA ABAJO desde el cero, que es lo que hace una reducción:
           un medidor de reducción que sube es un medidor de nivel mal puesto.
           En el color de SU banda (11-nov-2026), el de EQFour y Stripe. */
        g.fillStyle = (EQ_BANDS[i] && EQ_BANDS[i].c) || colorFam(dev.type) || '#D9432F';
        g.fillRect(x, pad, w, alto * (v / TOPE));
      }
      /* El número de la banda arriba de su columna, en su color —y en el fondo
         cuando la reducción ya lo cubre—: dice de quién es cada barra aunque no
         se mueva. Abajo lo pisaría el rótulo del medidor. */
      const tapado = on && alto * (v / TOPE) > 22;
      g.fillStyle = tapado ? (TEMA.n0 || '#000') : on ? ((EQ_BANDS[i] && EQ_BANDS[i].c) || TEMA.ink) : (TEMA.n5 || '#666');
      g.font = 'bold 16px ' + TEMA.mono; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(String(i + 1), x + w / 2, pad + 20);
      g.textAlign = 'left';
      if (i === sel) {
        g.strokeStyle = TEMA.ink || TEMA.n9 || '#EEE'; g.lineWidth = 3;
        g.strokeRect(x - 1.5, pad - 1.5, w + 3, alto + 3);
      } else if (cv._hover === i) {
        /* La banda bajo el puntero, apuntada en fino. Sin esto el clic existe
           y no se ve: un lienzo no tiene forma de decir que se puede pulsar
           más que reaccionando. */
        g.strokeStyle = TEMA.n7 || '#777'; g.lineWidth = 2;
        g.strokeRect(x - 1.5, pad - 1.5, w + 3, alto + 3);
      }
      if (!on) {
        g.strokeStyle = TEMA.n4 || '#444'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, pad + alto / 2); g.lineTo(x + w, pad + alto / 2); g.stroke();
      }
    }
    g.strokeStyle = TEMA.n5 || '#666'; g.lineWidth = 2;
    g.strokeRect(pad, pad, W - pad * 2, alto);
    /* Y el rótulo de qué se está mirando, porque el mismo dibujo vale para los
       dos modos y no significan lo mismo. */
    g.fillStyle = TEMA.inkFaint || TEMA.n6 || '#888';
    g.font = '18px ' + TEMA.mono;
    g.fillText(T(multi ? 'COMPRESIÓN' : 'MOVIMIENTO'), pad, H - 2);
  },
  /* EQDYN · LA CURVA. El medidor dice CUÁNTO se mueve cada banda; esto dice
     DÓNDE y CÓMO. Dos curvas y el recorrido entre ellas:
     · EN REPOSO, en trazo tenue: la que dan los mandos sin dinámica. En
       DINÁMICA es la raya del cero —por debajo del umbral no se monta filtro
       ninguno, y la curva no puede decir otra cosa que el sonido—; en
       MULTIBANDA, el NIVEL de cada trozo.
     · LA QUE SUENA, en el color de la familia: la misma con el movimiento de
       cada banda aplicado, el que el worklet ya manda para el medidor.
     · Y entre las dos, sombreado, lo que la dinámica quita o pone.
     Parado, o sin señal, coinciden: en silencio el detector no pasa de
     ningún umbral y cada banda vuelve a cero con su liberación.
     Cada banda lleva su punto sobre la curva, en SU color (los de EQFour y
     Stripe, desde el 11-nov-2026): la que se edita, más grande y con el borde
     en la tinta, como su recuadro del medidor; apagada, hueco. En DINÁMICA una raya
     hasta donde puede llegar, que es el RANGO: con la curva en reposo plana,
     es lo que dice dónde están las campanas. En MULTIBANDA, los cortes.
     SE PINTA SÓLO SI CAMBIA. `lefoVisores` llama en cada fotograma y esto son
     centenares de biquads evaluados en complejo: la firma lleva lo que cambia
     el dibujo —los mandos, el movimiento a la décima, el tamaño y la
     frecuencia de muestreo— y si es la misma el lienzo se queda como está.
     Los colores del tema NO van en ella, y no por descuido: cambiar de tema o
     de color rehace el panel (`aplicarTema` → `renderAll`) y el lienzo nace
     sin firma. Medido con una construcción rota que los quitaba: la prueba del
     tema seguía en verde, o sea que ahí no protegían nada. Si el tema dejara
     de rehacer los paneles, es esa prueba la que cae.
     La curva calculada queda en `cv._curva`, que es el dato detrás del dibujo
     y lo que mide `probar_eqdyn_curva`. */
  eqdynCurva: (g, cv, dev) => {
    const W = cv.width, H = cv.height, p = dev.params, h = manejadorDe(dev);
    const sr = (E && E.ctx && E.ctx.sampleRate) || 48000;
    const mov = eqdMovimiento(p, h && h.red);
    const tinta = TEMA.ink || TEMA.n9 || '#EEE';
    const colB = i => (EQ_BANDS[i] && EQ_BANDS[i].c) || pantFam(dev.type) || '#D9432F';
    const firma = [W, H, sr, mov.join(',')].concat(EQD_CURVA_CLAVES.map(k => p[k])).join('|');
    /* CON ESPECTRO (11-nov-2026), como EQLin: el espectro cambia en cada
       fotograma y las curvas no, así que las curvas van en una CAPA que sólo se
       rehace si cambia la firma, y cada fotograma pinta el fondo, el espectro y
       la capa encima. Sin espectro, se pinta sólo si cambia la firma. */
    const espec = Math.round(+p.spec || 0) > 0;
    if (!espec && cv._firma === firma) return;
    cv._firma = espec ? '' : firma;
    let capa = cv._capa;
    if (!capa || capa.width !== W || capa.height !== H) {
      capa = cv._capa = document.createElement('canvas'); capa.width = W; capa.height = H; cv._firmaCapa = '';
    }
    const gV = g;
    const fondo = () => {
      gV.fillStyle = TEMA.n0 || '#0C0E10'; gV.fillRect(0, 0, W, H);
      cv._espectro = espec ? drawSpectrum(gV, dev, W, H) : false;
      gV.drawImage(capa, 0, 0);
    };
    if (cv._firmaCapa === firma) { fondo(); return; }
    cv._firmaCapa = firma;
    g = capa.getContext('2d');
    const multi = +p.modo > 0.5;
    const sel = Math.max(0, Math.min(3, Math.round(+p.banda || 0)));
    const quieto = mov.every(m => !m), cero = [0, 0, 0, 0];
    /* Un punto por píxel de PANTALLA —el lienzo va a doble resolución— y el
       ancho sale del lienzo, que es la lección del visor de LeFou. */
    const nP = Math.max(2, Math.round(W / 2));
    const fx = new Float32Array(nP + 1), rep = new Float32Array(nP + 1), viva = new Float32Array(nP + 1);
    for (let j = 0; j <= nP; j++) {
      const f = eqF(j * W / nP, W);
      fx[j] = f;
      rep[j] = eqdynRespuesta(p, f, sr, cero);
      viva[j] = quieto ? rep[j] : eqdynRespuesta(p, f, sr, mov);
    }
    cv._curva = { f: fx, reposo: rep, viva, mov };
    const X = j => j * W / nP;

    g.clearRect(0, 0, W, H);
    /* La rejilla de EQ4: décadas en frecuencia y cada 6 dB en ganancia. */
    g.lineWidth = 2;
    [100, 1000, 10000].forEach(f => {
      const x = Math.round(eqX(f, W)) + 0.5;
      g.strokeStyle = TEMA.n2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    });
    [-12, -6, 6, 12].forEach(d => {
      const y = Math.round(eqY(d, H)) + 0.5;
      g.strokeStyle = TEMA.n1; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    });
    g.strokeStyle = TEMA.n3;
    g.beginPath(); g.moveTo(0, Math.round(H / 2) + 0.5); g.lineTo(W, Math.round(H / 2) + 0.5); g.stroke();
    g.fillStyle = TEMA.inkFaint || TEMA.n6; g.font = '16px ' + TEMA.mono; g.textBaseline = 'top';
    [[100, '100'], [1000, '1k'], [10000, '10k']].forEach(([f, t]) => g.fillText(t, eqX(f, W) + 4, 4));
    g.textBaseline = 'alphabetic';
    if (multi) {
      g.strokeStyle = TEMA.n4; g.setLineDash([4, 4]);
      eqdCortes(p, sr).forEach(fc => {
        const x = Math.round(eqX(Math.min(EQ_F1, fc), W)) + 0.5;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
      });
      g.setLineDash([]);
    }

    const traza = (arr, color, ancho, raya) => {
      g.beginPath();
      for (let j = 0; j <= nP; j++) { const y = eqY(arr[j], H); j ? g.lineTo(X(j), y) : g.moveTo(X(j), y); }
      g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya || []); g.stroke(); g.setLineDash([]);
    };
    /* CADA BANDA, con su color (11-nov-2026), como en EQFour y EQLin. En
       DINÁMICA, a rayas hasta dónde puede llegar —el RANGO— y, rellena desde el
       cero, lo que mueve ahora; en MULTIBANDA, su trozo con su nivel. */
    const y0 = eqY(0, H);
    for (let i = 0; i < 4; i++) {
      const n = i + 1, on = +p['on' + n] > 0.5, c = colB(i);
      if (!on) continue;
      const curva = m => { const a = new Float32Array(nP + 1); for (let j = 0; j <= nP; j++) a[j] = eqdynBanda(p, fx[j], sr, i, m); return a; };
      if (multi) {
        const a = curva(mov[i]);
        g.beginPath(); g.moveTo(X(0), H);
        for (let j = 0; j <= nP; j++) g.lineTo(X(j), Math.min(H, eqY(a[j], H)));
        g.lineTo(X(nP), H); g.closePath();
        g.globalAlpha = 0.16; g.fillStyle = c; g.fill(); g.globalAlpha = 0.85;
        traza(a, c, 2); g.globalAlpha = 1;
      } else {
        if (!+p['g' + n]) continue;
        g.globalAlpha = 0.6; traza(curva(+p['g' + n]), c, 2, [6, 5]); g.globalAlpha = 1;
        if (mov[i]) {
          const a = curva(mov[i]);
          g.beginPath(); g.moveTo(X(0), y0);
          for (let j = 0; j <= nP; j++) g.lineTo(X(j), eqY(a[j], H));
          g.lineTo(X(nP), y0); g.closePath();
          g.globalAlpha = 0.22; g.fillStyle = c; g.fill(); g.globalAlpha = 0.9;
          traza(a, c, 2); g.globalAlpha = 1;
        }
      }
    }
    /* El recorrido: de la curva en reposo a la que suena, cerrado por ida y
       vuelta. Suave —es fondo, no dato— y sólo si hay algo que recorrer. */
    if (!quieto) {
      g.beginPath();
      for (let j = 0; j <= nP; j++) { const y = eqY(rep[j], H); j ? g.lineTo(X(j), y) : g.moveTo(X(j), y); }
      for (let j = nP; j >= 0; j--) g.lineTo(X(j), eqY(viva[j], H));
      g.closePath();
      g.globalAlpha = 0.12; g.fillStyle = tinta; g.fill(); g.globalAlpha = 1;
    }
    if (!quieto) traza(rep, TEMA.n6, 2);
    /* La suma, en la tinta: es lo que suena. */
    traza(viva, tinta, 3);

    /* Los puntos de banda. En MULTIBANDA la banda no tiene centro: el punto
       va en el medio (geométrico) de su trozo. */
    const cortes = multi ? eqdCortes(p, sr) : null;
    for (let i = 0; i < 4; i++) {
      const n = i + 1;
      const fm = multi ? Math.sqrt((i ? cortes[i - 1] : EQ_F0) * (i < 3 ? cortes[i] : EQ_F1)) : +p['f' + n];
      const mueve = +p['on' + n] > 0.5 && (multi || +p['g' + n] !== 0);
      const x = eqX(Math.max(EQ_F0, Math.min(EQ_F1, fm)), W);
      if (!multi && mueve) {
        const tope = [0, 0, 0, 0]; tope[i] = +p['g' + n];
        g.strokeStyle = TEMA.n4; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, eqY(eqdynRespuesta(p, fm, sr, cero), H));
        g.lineTo(x, eqY(eqdynRespuesta(p, fm, sr, tope), H)); g.stroke();
      }
      const y = eqY(eqdynRespuesta(p, fm, sr, mov), H);
      const on = +p['on' + n] > 0.5, c = colB(i);
      g.beginPath(); g.arc(x, y, i === sel ? 8 : 6, 0, 6.2832);
      g.fillStyle = on ? c : TEMA.n0; g.fill();
      g.strokeStyle = i === sel ? tinta : on ? c : TEMA.n4; g.lineWidth = i === sel ? 3 : 2; g.stroke();
    }
    fondo();
  }
};

})(); // ── fin de los nombres propios
