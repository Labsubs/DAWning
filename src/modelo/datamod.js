/* ============================ DATAMOD ============================
   Un modulador que mueve mandos con DATOS DEL MUNDO REAL: la onda de un
   sismógrafo, la órbita de un satélite, los terremotos de una región, el
   oleaje de una costa, el viento solar, el tiempo y el aire de una ciudad,
   la marea de un puerto, las ediciones de Wikipedia o los planetas. Lo
   pidió Lord Labsubs el 12-dic-2026, con su matriz de destinos como la de
   Raids. Eligió seis fuentes de una lista de quince, añadió después tiempo,
   mareas, Wikipedia y planetas, y quitó las criptomonedas, que no le
   interesaban (el diseño, con lo que se probó de cada servicio, en `claude/datamod.md`).

   VA POR EL MOTOR DE LOS MODULADORES, como LeFou: sin worklet, `modCrudo`
   despacha a `dmValor` y el resto —la base, el escritor, la restitución y el
   plan de exportación— es el de siempre. Lo que pone de su parte:
     · CUATRO CANALES (A–D). Cada uno elige una variable de la fuente. La vía
       deja en `v.canales` los nueve valores que puede leer una ruta —A, B, C,
       D, sus variaciones ΔA…ΔD y EVENTO— y cada ruta elige el suyo con
       `r<i>f`, el desplegable de fuente de la matriz de Raids. Es la única
       pieza nueva del motor común: una ruta de otro modulador no lleva
       `r<i>f` y lee el valor de siempre.
     · LOS DATOS VIVEN EN UNA SERIE (`S`): una rejilla regular por variable
       (`v`, `t0`, `dt`), una lista de sucesos (`ev`, los terremotos) o unos
       elementos orbitales (`el`, los satélites, que se calculan aquí).
     · LA INSTANTÁNEA. Lo último que llegó se guarda en el proyecto (`dms`,
       oculto, cuantizado a 16 bits). Así un proyecto suena igual sin red y lo
       que se exporta sale de ahí, no de la red: la exportación es
       reproducible. La red sólo la toca el hilo principal (DATAMOD · la red).

   DOS MODOS. AL TEMPO, la posición en la serie sale del PULSO, como ModMax:
   el tramo elegido dura Largo compases, se repite igual en cada pasada y se
   exporta igual. EN DIRECTO, del reloj de pared menos un retraso fijo —lo que
   tardan los datos en llegar—, a velocidad real; al exportar en directo suena
   la cola de la instantánea (`DM_DIRECTO_COLA`), porque lo que llegará
   mañana no se puede rendir hoy.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dmParams, dmMuestra, dmUltimo, dmElementos, dmOrbita, dmPlaneta, dmTiempo, dmNorm, dmCruces, dmValor, dmCodificar, dmDescodificar, dmDerivar, dmSerie });
Object.defineProperties(globalThis, { DM_RUTAS: { get: () => DM_RUTAS, enumerable: true, configurable: true }, DM_CANALES: { get: () => DM_CANALES, enumerable: true, configurable: true }, DM_RUTA_FUENTES: { get: () => DM_RUTA_FUENTES, enumerable: true, configurable: true }, DM_SNAP_MAX: { get: () => DM_SNAP_MAX, enumerable: true, configurable: true }, DM_OBS: { get: () => DM_OBS, enumerable: true, configurable: true }, DM_FUENTES: { get: () => DM_FUENTES, enumerable: true, configurable: true }, dmFuente: { get: () => dmFuente, enumerable: true, configurable: true }, dmLugar: { get: () => dmLugar, enumerable: true, configurable: true }, dmObs: { get: () => dmObs, enumerable: true, configurable: true }, dmVarDe: { get: () => dmVarDe, enumerable: true, configurable: true }, dmClave: { get: () => dmClave, enumerable: true, configurable: true }, DM: { get: () => DM, enumerable: true, configurable: true } });
const DM_RUTAS = 8;
const DM_CANALES = ['A', 'B', 'C', 'D'];
const DM_RUTA_FUENTES = ['A', 'B', 'C', 'D', 'ΔA', 'ΔB', 'ΔC', 'ΔD', 'EVENTO'];
const DM_MODOS = ['AL TEMPO', 'EN DIRECTO'];
const DM_BUCLE = ['BUCLE', 'VAIVÉN'];
const DM_ESCALAS = ['AUTO', 'FIJA'];
const DM_SNAP_MAX = 32768;      // muestras por variable en la instantánea
const DM_DIRECTO_COLA = 120;    // s de la instantánea que suenan al exportar EN DIRECTO
/* Desde dónde se mira el cielo o se mide la distancia a un terremoto. Una
   lista y no la geolocalización del navegador: no se manda nada del usuario. */
const DM_OBS = [['Madrid', 40.42, -3.70], ['Barcelona', 41.39, 2.17], ['Bilbao', 43.26, -2.93],
  ['Sevilla', 37.39, -5.98], ['Valencia', 39.47, -0.38], ['Las Palmas', 28.12, -15.43],
  ['Lisboa', 38.72, -9.14], ['París', 48.86, 2.35], ['Londres', 51.51, -0.13], ['Berlín', 52.52, 13.40],
  ['Nueva York', 40.71, -74.01], ['Ciudad de México', 19.43, -99.13], ['Buenos Aires', -34.60, -58.38],
  ['Tokio', 35.68, 139.69], ['Sídney', -33.87, 151.21]];

/* LAS FUENTES. El ÍNDICE es lo que guarda el proyecto: lo nuevo, al FINAL.
   Cada variable: `k` clave, `n` nombre, `u` unidad, `lo`/`hi` su rango con
   sentido físico (lo que usa la escala FIJA; sin él, el de la serie entera),
   `log` si abarca órdenes de magnitud, `sim` si el cero es el centro, `uni`
   si su reposo es abajo (una envolvente) y la ruta la lee de 0 a 1.
   `obs`: la fuente usa la ciudad. `cada`: segundos entre peticiones EN
   DIRECTO. `lugares`: lo que se elige en el segundo desplegable. */
const DM_FUENTES = [
  { id: 'sismo', n: 'SISMÓGRAFO', cada: 30,
    /* [nombre, servidor FDSN, red, estación, localización, canal]. Todas
       comprobadas el 12-dic-2026: devuelven Steim 2 en registros de 512. */
    lugares: [
      ['PAB · San Pablo de los Montes (Toledo)', 'https://service.earthscope.org', 'IU', 'PAB', '00', 'BHZ'],
      ['MTE · Manteigas (Portugal)', 'https://geofon.gfz.de', 'GE', 'MTE', '', 'BHZ'],
      ['BFO · Selva Negra (Alemania)', 'https://service.earthscope.org', 'II', 'BFO', '00', 'BHZ'],
      ['STU · Stuttgart (Alemania)', 'https://geofon.gfz.de', 'GE', 'STU', '', 'BHZ'],
      ['HGN · Heimansgroeve (Países Bajos)', 'https://www.orfeus-eu.org', 'NL', 'HGN', '02', 'BHZ'],
      ['SFJD · Kangerlussuaq (Groenlandia)', 'https://service.earthscope.org', 'IU', 'SFJD', '00', 'BHZ'],
      ['ANMO · Albuquerque (EE. UU.)', 'https://service.earthscope.org', 'IU', 'ANMO', '00', 'BHZ'],
      ['COLA · College (Alaska)', 'https://service.earthscope.org', 'IU', 'COLA', '00', 'BHZ'],
      ['MAJO · Matsushiro (Japón)', 'https://service.earthscope.org', 'IU', 'MAJO', '00', 'BHZ'],
      ['SNZO · Wellington (Nueva Zelanda)', 'https://service.earthscope.org', 'IU', 'SNZO', '00', 'BHZ']],
    vars: [
      { k: 'onda', n: 'Onda', u: '', sim: 1 },
      { k: 'env', n: 'Envolvente', u: '', log: 1 },
      { k: 'fondo', n: 'Ruido de fondo', u: '', log: 1 },
      { k: 'sacud', n: 'Sacudida', u: '×', lo: 1, hi: 6 }] },
  { id: 'sat', n: 'SATÉLITES', cada: 7200, obs: 1, calc: 1,
    /* [nombre, número NORAD]. CelesTrak pide no bajar lo mismo más de una vez
       cada dos horas: es lo que vale `cada`. */
    lugares: [['ISS', 25544], ['Tiangong', 48274], ['Hubble', 20580], ['NOAA 19', 33591],
      ['Terra', 25994], ['Landsat 9', 49260], ['Sentinel-2A', 40697], ['Metop-B', 38771]],
    vars: [
      { k: 'el', n: 'Elevación', u: '°', lo: -90, hi: 90, sim: 1 },
      { k: 'dop', n: 'Velocidad radial', u: ' km/s', lo: -8, hi: 8, sim: 1 },
      { k: 'lat', n: 'Latitud', u: '°', lo: -90, hi: 90, sim: 1 },
      { k: 'sombra', n: 'En sombra', u: '', lo: 0, hi: 1, uni: 1 },
      { k: 'az', n: 'Acimut', u: '°', lo: 0, hi: 360 },
      { k: 'lon', n: 'Longitud', u: '°', lo: -180, hi: 180, sim: 1 },
      { k: 'dist', n: 'Distancia', u: ' km', log: 1 },
      { k: 'alt', n: 'Altitud', u: ' km' }] },
  { id: 'tierra', n: 'TERREMOTOS', cada: 60, obs: 1,
    /* [nombre, magnitud mínima, [lat mín, lat máx, lon mín, lon máx] o nada]. */
    lugares: [['Todo el mundo', 4.5, null], ['Península Ibérica', 1.5, [35, 44.5, -10, 5]],
      ['Canarias', 1, [27, 30, -19, -13]], ['Italia', 2, [36, 47.5, 6, 19]],
      ['Grecia y Turquía', 2.5, [34, 42.5, 19, 45]], ['Islandia', 1.5, [63, 67.5, -25, -13]],
      ['Japón', 3, [24, 46, 122, 147]], ['Chile y Perú', 3.5, [-56, -3, -82, -66]],
      ['California', 2, [32, 42, -125, -114]], ['Indonesia', 4, [-11, 6, 94, 141]]],
    vars: [
      { k: 'mag', n: 'Magnitud', u: '', lo: 1, hi: 8, uni: 1 },
      { k: 'ritmo', n: 'Sismos por hora', u: '/h' },
      { k: 'prof', n: 'Profundidad', u: ' km', lo: 0, hi: 300 },
      { k: 'dist', n: 'Distancia', u: ' km', lo: 0, hi: 20000 }] },
  { id: 'mar', n: 'OLEAJE', cada: 1800,
    /* [nombre, latitud, longitud], un poco mar adentro: en la orilla el
       modelo no tiene celda de agua y devuelve vacío. */
    lugares: [['Mundaka', 43.45, -2.72], ['Zarautz', 43.32, -2.18], ['Costa da Morte', 43.20, -9.40],
      ['Nazaré', 39.60, -9.15], ['Tarifa', 35.95, -5.65], ['El Quemao (Lanzarote)', 29.10, -13.75],
      ['Hossegor', 43.67, -1.50], ['Mar del Norte', 56.0, 3.0], ['Pipeline (Oʻahu)', 21.70, -158.10],
      ['Jaws (Maui)', 21.00, -156.30], ['Mavericks', 37.48, -122.55], ['Teahupoʻo', -17.90, -149.27],
      ['Cabo de Hornos', -56.10, -67.30], ['Bondi', -33.90, 151.30]],
    vars: [
      { k: 'wave_height', n: 'Altura de ola', u: ' m', lo: 0, hi: 8 },
      { k: 'wave_period', n: 'Periodo', u: ' s', lo: 0, hi: 20 },
      { k: 'sea_level_height_msl', n: 'Marea', u: ' m', lo: -3, hi: 3, sim: 1 },
      { k: 'wind_wave_height', n: 'Mar de viento', u: ' m', lo: 0, hi: 5 },
      { k: 'swell_wave_height', n: 'Mar de fondo', u: ' m', lo: 0, hi: 8 },
      { k: 'swell_wave_period', n: 'Periodo del fondo', u: ' s', lo: 0, hi: 25 },
      { k: 'wave_direction', n: 'Dirección', u: '°', lo: 0, hi: 360 },
      { k: 'sea_surface_temperature', n: 'Temperatura del agua', u: ' °C', lo: 0, hi: 30 },
      { k: 'ocean_current_velocity', n: 'Corriente', u: ' km/h', lo: 0, hi: 5 }] },
  { id: 'sol', n: 'CLIMA ESPACIAL', cada: 300,
    lugares: [['L1 · entre el Sol y la Tierra']],
    vars: [
      { k: 'vel', n: 'Viento solar', u: ' km/s', lo: 250, hi: 900 },
      { k: 'bz', n: 'Campo Bz', u: ' nT', lo: -20, hi: 20, sim: 1 },
      { k: 'dens', n: 'Densidad', u: ' /cm³', lo: 0.1, hi: 50, log: 1 },
      { k: 'rx', n: 'Rayos X', u: ' W/m²', lo: 1e-8, hi: 1e-3, log: 1 },
      { k: 'bt', n: 'Campo total', u: ' nT', lo: 0, hi: 30 },
      { k: 'temp', n: 'Temperatura', u: ' K', lo: 1e4, hi: 1e6, log: 1 },
      { k: 'kp', n: 'Índice Kp', u: '', lo: 0, hi: 9 }] },
  { id: 'tiempo', n: 'TIEMPO Y AIRE', cada: 900,
    /* Las mismas ciudades que la Ciudad de las demás fuentes. Una semana atrás
       y dos días adelante (la previsión), cada cuarto de hora; lo que el
       servicio sólo da por horas se interpola. */
    lugares: DM_OBS,
    vars: [
      { k: 'temperature_2m', n: 'Temperatura', u: ' °C', lo: -10, hi: 40 },
      { k: 'wind_speed_10m', n: 'Viento', u: ' km/h', lo: 0, hi: 80 },
      { k: 'wind_gusts_10m', n: 'Rachas', u: ' km/h', lo: 0, hi: 120 },
      { k: 'precipitation', n: 'Lluvia', u: ' mm', lo: 0, hi: 5, uni: 1 },
      { k: 'relative_humidity_2m', n: 'Humedad', u: ' %', lo: 0, hi: 100 },
      { k: 'pressure_msl', n: 'Presión', u: ' hPa', lo: 970, hi: 1045 },
      { k: 'cloud_cover', n: 'Nubes', u: ' %', lo: 0, hi: 100 },
      { k: 'shortwave_radiation', n: 'Sol', u: ' W/m²', lo: 0, hi: 1000 },
      { k: 'wind_direction_10m', n: 'Dirección del viento', u: '°', lo: 0, hi: 360 },
      { k: 'uv_index', n: 'Índice UV', u: '', lo: 0, hi: 11 },
      { k: 'european_aqi', n: 'Calidad del aire', u: '', lo: 0, hi: 100 },
      { k: 'pm2_5', n: 'Partículas PM2,5', u: ' µg/m³', lo: 0, hi: 75 },
      { k: 'pm10', n: 'Partículas PM10', u: ' µg/m³', lo: 0, hi: 150 },
      { k: 'nitrogen_dioxide', n: 'Dióxido de nitrógeno', u: ' µg/m³', lo: 0, hi: 200 },
      { k: 'ozone', n: 'Ozono', u: ' µg/m³', lo: 0, hi: 240 }] },
  { id: 'marea', n: 'MAREAS', cada: 360,
    /* [nombre, estación de NOAA]. Los mareógrafos de EE. UU. son los únicos
       que se leen sin clave y sin intermediario: tres días, cada seis
       minutos. Eastport y Anchorage tienen de las mareas más grandes del
       mundo. */
    lugares: [['San Francisco', 9414290], ['Eastport (Maine)', 8410140], ['Anchorage (Alaska)', 9455920],
      ['Nueva York', 8518750], ['Boston', 8443970], ['Seattle', 9447130], ['Juneau (Alaska)', 9452210],
      ['La Jolla (California)', 9410230], ['Key West (Florida)', 8724580], ['Honolulu', 1612340]],
    vars: [
      { k: 'nivel', n: 'Nivel del mar', u: ' m' },
      { k: 'astro', n: 'Marea prevista', u: ' m' },
      { k: 'resto', n: 'Sobreelevación', u: ' m', lo: -0.5, hi: 0.5, sim: 1 },
      { k: 'subida', n: 'Velocidad de la marea', u: ' m/h', sim: 1 },
      { k: 'viento', n: 'Viento', u: ' m/s', lo: 0, hi: 25 },
      { k: 'rachas', n: 'Rachas', u: ' m/s', lo: 0, hi: 35 }] },
  { id: 'wiki', n: 'WIKIPEDIA', cada: 60,
    /* [nombre, dominio o nada para todas]. AL TEMPO, las últimas mil
       ediciones del proyecto (de minutos a horas, según lo activo que sea);
       EN DIRECTO, cada edición al momento por el flujo público de Wikimedia. */
    lugares: [['Todas las wikis', null], ['Wikipedia en español', 'es.wikipedia.org'],
      ['Wikipedia en inglés', 'en.wikipedia.org'], ['Viquipèdia', 'ca.wikipedia.org'],
      ['Wikipedia en alemán', 'de.wikipedia.org'], ['Wikipedia en francés', 'fr.wikipedia.org'],
      ['Wikidata', 'www.wikidata.org'], ['Wikimedia Commons', 'commons.wikimedia.org']],
    vars: [
      { k: 'ritmo', n: 'Ediciones por minuto', u: '/min' },
      { k: 'tam', n: 'Tamaño de la edición', u: '', lo: 0, hi: 1, uni: 1 },
      { k: 'bytes', n: 'Bytes por minuto', u: ' B/min', log: 1 },
      { k: 'nuevas', n: 'Páginas nuevas por minuto', u: '/min' },
      { k: 'bots', n: 'Parte de bots', u: '', lo: 0, hi: 1 },
      { k: 'saldo', n: 'Crece o mengua', u: ' B/min', sim: 1 }] },
  { id: 'planetas', n: 'PLANETAS', cada: 30 * 86400, obs: 1, calc: 1,
    /* [nombre, cuerpo]. Se calculan aquí (ver DATAMOD · los planetas): no
       piden nada a la red. AL TEMPO, dos meses atrás y dos adelante. */
    lugares: [['Sol', 'sol'], ['Luna', 'luna'], ['Mercurio', 'mer'], ['Venus', 'ven'], ['Marte', 'mar'],
      ['Júpiter', 'jup'], ['Saturno', 'sat'], ['Urano', 'ura'], ['Neptuno', 'nep']],
    vars: [
      { k: 'el', n: 'Elevación', u: '°', lo: -90, hi: 90, sim: 1 },
      { k: 'fase', n: 'Fase', u: '', lo: 0, hi: 1 },
      { k: 'mov', n: 'Movimiento aparente', u: '°/día', sim: 1 },
      { k: 'dist', n: 'Distancia', u: ' M km', log: 1 },
      { k: 'az', n: 'Acimut', u: '°', lo: 0, hi: 360 },
      { k: 'elong', n: 'Separación del Sol', u: '°', lo: 0, hi: 180 },
      { k: 'lon', n: 'Longitud eclíptica', u: '°', lo: 0, hi: 360 },
      { k: 'dop', n: 'Velocidad radial', u: ' km/s', sim: 1 }] }
];
const dmFuente = p => DM_FUENTES[clamp(Math.round(+p.fuente || 0), 0, DM_FUENTES.length - 1)];
const dmLugar = p => { const F = dmFuente(p); return F.lugares[clamp(Math.round(+p.lugar || 0), 0, F.lugares.length - 1)]; };
const dmObs = p => DM_OBS[clamp(Math.round(+p.obs || 0), 0, DM_OBS.length - 1)];
const dmVarDe = (p, c) => { const F = dmFuente(p); return F.vars[clamp(Math.round(+p['c' + 'abcd'[c]] || 0), 0, F.vars.length - 1)]; };
/* Lo que identifica una serie: fuente, lugar y modo. Dos DataMod con la misma
   clave comparten la petición y la serie. */
const dmClave = p => Math.round(+p.fuente || 0) + '|' + Math.round(+p.lugar || 0) + '|' + Math.round(+p.modo || 0);

/* «+37 %», «−100 %»: Inicio, Tramo y Umbral. */
const dmPct = v => Math.round(v * 100) + ' %';

function dmParams() {
  const p = [
    { k: 'fuente', n: 'Fuente', min: 0, max: DM_FUENTES.length - 1, d: 1, step: 1, noauto: 1, sec: 'FUENTE',
      /* Otra fuente: el primer lugar y las cuatro primeras variables. Lo que
         valía para la anterior no significa nada en ésta. */
      hook(dev) {
        const F = dmFuente(dev.params);
        dev.params.lugar = 0;
        for (let c = 0; c < 4; c++) dev.params['c' + 'abcd'[c]] = Math.min(c, F.vars.length - 1);
        if (typeof renderChain === 'function') renderChain();
      } },
    { k: 'lugar', n: 'Lugar', min: 0, max: 31, d: 0, step: 1, noauto: 1, sec: 'FUENTE' },
    { k: 'obs', n: 'Ciudad', min: 0, max: DM_OBS.length - 1, d: 0, step: 1, noauto: 1, sec: 'FUENTE' },
    { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: DM_MODOS, noauto: 1, sec: 'FUENTE',
      hook() { if (typeof renderChain === 'function') renderChain(); } }
  ];
  for (let c = 0; c < 4; c++) {
    const L = DM_CANALES[c], l = 'abcd'[c];
    p.push({ k: 'c' + l, n: 'Canal ' + L, min: 0, max: 15, d: c, step: 1, noauto: 1, sec: 'CANALES', hidden: c > 0 });
    p.push({ k: 's' + l, n: 'Suavizado ' + L, min: 0, max: 1, d: 0, format: dmPct, sec: 'CANALES', hidden: c > 0 });
    p.push({ k: 'e' + l, n: 'Escala ' + L, min: 0, max: 1, d: 0, step: 1, sw: DM_ESCALAS, noauto: 1, sec: 'CANALES', hidden: c > 0 });
  }
  p.push(
    { k: 'largo', n: 'Largo', min: 1, max: 256, d: 16, step: 1, u: ' comp.', log: 1, sec: 'TIEMPO' },
    { k: 'ini', n: 'Inicio', min: 0, max: 1, d: 0, format: dmPct, sec: 'TIEMPO' },
    { k: 'tramo', n: 'Tramo', min: 0.01, max: 1, d: 1, format: dmPct, sec: 'TIEMPO' },
    { k: 'bucle', n: 'Vuelta', min: 0, max: 1, d: 0, step: 1, sw: DM_BUCLE, noauto: 1, sec: 'TIEMPO' },
    { k: 'umbral', n: 'Umbral', min: 0, max: 1, d: 0.5, format: dmPct, sec: 'TIEMPO' },
    { k: 'caida', n: 'Caída', min: 0.02, max: 8, d: 0.5, u: ' s', log: 1, sec: 'TIEMPO' },
    /* La instantánea: texto, oculto, fuera de la automatización y de los
       presets (`PRESET_INSTANCIA`). */
    { k: 'dms', n: 'Datos', d: '', hidden: 1, noauto: 1 });
  for (let i = 1; i <= DM_RUTAS; i++) {
    /* La ruta de LeFou con un desplegable delante: de qué canal lee. De
       fábrica, cada ruta lee uno distinto —A, B, C, D, ΔA… y la última,
       EVENTO—, así que poner ocho destinos ya da ocho movimientos. */
    p.push({ k: 'r' + i + 'f', n: 'Fuente ' + i, min: 0, max: DM_RUTA_FUENTES.length - 1, d: i === DM_RUTAS ? DM_RUTA_FUENTES.length - 1 : i - 1, step: 1, noauto: 1, hidden: i > 1, sec: 'MODULACIÓN' });
    p.push({ k: 'r' + i + 'd', n: 'Destino ' + i, d: '', noauto: 1, hidden: i > 1, sec: 'MODULACIÓN' });
    p.push({ k: 'r' + i + 'a', n: 'Cantidad ' + i, min: -1, max: 1, d: 0, hidden: i > 1, sec: 'MODULACIÓN' });
  }
  return p;
}

/* ---------------------------------------------------------- la serie
   Lo que vale una variable en el instante `t` (segundos UNIX), en sus
   unidades. `c` lleva lo que no está en la serie: la ciudad, la caída de las
   envolventes en segundos DE DATOS (`tau`). */
const DM_ORB = { MU: 398600.4418, RE: 6378.137, J2: 1.08262668e-3 };
function dmMuestra(S, k, t, c) {
  if (S.el) {
    /* Los planetas se calculan como los satélites: `S.el.pl` es el cuerpo. */
    const o = S.el.pl ? dmPlaneta(S.el.pl, t, c.obs) : dmOrbita(S.el, t, c.obs);
    return o[k];
  }
  if (S.ev) return dmSuceso(S, k, t, c);
  const a = S.v && S.v[k]; if (!a || !a.length) return 0;
  const f = (t - S.t0) / S.dt;
  if (f <= 0) return a[0];
  if (f >= a.length - 1) return a[a.length - 1];
  const i = Math.floor(f), u = f - i;
  /* Coseno y no recta: una serie horaria interpolada en recta hace esquinas
     cada hora, y una esquina en un barrido de filtro se oye. */
  const w = (1 - Math.cos(u * Math.PI)) / 2;
  return a[i] + (a[i + 1] - a[i]) * w;
}
/* El último suceso con t ≤ x (búsqueda binaria); −1 si no hay. */
function dmUltimo(ev, x) {
  let a = 0, b = ev.length - 1, r = -1;
  while (a <= b) { const m = (a + b) >> 1; if (ev[m][0] <= x) { r = m; a = m + 1; } else b = m - 1; }
  return r;
}
/* Los terremotos: `mag` es una ENVOLVENTE —cada uno salta a su magnitud y
   cae con la Caída—; `prof` y `dist` se quedan en lo del último; `ritmo` es
   una rejilla que se calcula al cargar. */
function dmSuceso(S, k, t, c) {
  /* Lo que se calcula al cargar en una rejilla (`ritmo`; en WIKIPEDIA casi
     todo), interpolado como cualquier serie. */
  if (S.v && S.v[k]) {
    const a = S.v[k], f = (t - S.t0) / S.dt;
    if (f <= 0) return a[0];
    if (f >= a.length - 1) return a[a.length - 1];
    const i = Math.floor(f);
    return a[i] + (a[i + 1] - a[i]) * (f - i);
  }
  const ev = S.ev, j = dmUltimo(ev, t);
  /* WIKIPEDIA: el tamaño de cada edición salta y cae como la magnitud. */
  const wiki = k === 'tam';
  if (j < 0) return k === 'mag' ? 0 : (k === 'prof' ? 0 : 0);
  if (k === 'prof') return ev[j][2];
  if (k === 'dist') return c.obs ? dmDistKm(c.obs[1], c.obs[2], ev[j][3], ev[j][4]) : 0;
  /* mag: el máximo de las envolventes vivas. Más de ocho caídas atrás ya no
     suma nada que se oiga. */
  const tau = Math.max(1e-3, c.tau || 1);
  let m = 0;
  for (let i = j; i >= 0; i--) {
    const d = t - ev[i][0];
    if (d > tau * 8) break;
    const x = (wiki ? dmTamWiki(ev[i][1]) : ev[i][1]) * Math.exp(-d / tau);
    if (x > m) m = x;
  }
  return m;
}
/* Una edición de Wikipedia, de 0 a 1: el logaritmo de los bytes que cambia;
   cien mil, a tope. */
const dmTamWiki = b => clamp(Math.log10(1 + Math.abs(b)) / 5, 0, 1);
function dmDistKm(la1, lo1, la2, lo2) {
  const r = Math.PI / 180, dla = (la2 - la1) * r, dlo = (lo2 - lo1) * r;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(dlo / 2) ** 2;
  return 2 * DM_ORB.RE * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ---------------------------------------------------------- la órbita
   KEPLER CON EL ACHATAMIENTO (J2), no SGP4. Para mover un mando, el error
   de unos kilómetros al cabo de un día no se oye, y así no hace falta
   traer una biblioteca: los elementos medios de CelesTrak, la deriva del
   nodo y del perigeo por J2, y la ecuación de Kepler. Comparado con la
   posición publicada de la ISS (probar_datamod), unas décimas de grado.
   `el`: {ep (s UNIX), n (rad/s), e, i, raan, argp, M0 (rad)}. */
function dmElementos(gp) {
  const r = Math.PI / 180;
  return { ep: Date.parse(gp.EPOCH + (/Z$/.test(gp.EPOCH) ? '' : 'Z')) / 1000,
    n: gp.MEAN_MOTION * 2 * Math.PI / 86400, e: +gp.ECCENTRICITY, i: gp.INCLINATION * r,
    raan: gp.RA_OF_ASC_NODE * r, argp: gp.ARG_OF_PERICENTER * r, M0: gp.MEAN_ANOMALY * r };
}
function dmPosicion(el, t) {
  const { MU, RE, J2 } = DM_ORB;
  const dt = t - el.ep, n = el.n, e = el.e;
  const a = Math.cbrt(MU / (n * n)), p = a * (1 - e * e);
  const k = 1.5 * J2 * (RE / p) * (RE / p) * n, ci = Math.cos(el.i), si = Math.sin(el.i);
  const raan = el.raan - k * ci * dt, argp = el.argp + 0.5 * k * (5 * ci * ci - 1) * dt;
  let M = (el.M0 + n * dt) % (2 * Math.PI), E = M;
  for (let q = 0; q < 8; q++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cO = Math.cos(raan), sO = Math.sin(raan), cw = Math.cos(argp), sw = Math.sin(argp);
  const X = xp * (cO * cw - sO * sw * ci) - yp * (cO * sw + sO * cw * ci);
  const Y = xp * (sO * cw + cO * sw * ci) - yp * (sO * sw - cO * cw * ci);
  const Z = xp * (sw * si) + yp * (cw * si);
  /* Al suelo: el tiempo sidéreo de Greenwich. */
  const jd = t / 86400 + 2440587.5;
  const th = ((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) * Math.PI / 180;
  const xe = X * Math.cos(th) + Y * Math.sin(th), ye = -X * Math.sin(th) + Y * Math.cos(th);
  return { X, Y, Z, xe, ye, ze: Z, jd, a };
}
function dmMira(q, obs) {
  const r = Math.PI / 180, la = obs[1] * r, lo = obs[2] * r, RE = DM_ORB.RE;
  const dx = q.xe - RE * Math.cos(la) * Math.cos(lo), dy = q.ye - RE * Math.cos(la) * Math.sin(lo), dz = q.ze - RE * Math.sin(la);
  const S = Math.sin(la) * Math.cos(lo) * dx + Math.sin(la) * Math.sin(lo) * dy - Math.cos(la) * dz;
  const Ea = -Math.sin(lo) * dx + Math.cos(lo) * dy;
  const Zn = Math.cos(la) * Math.cos(lo) * dx + Math.cos(la) * Math.sin(lo) * dy + Math.sin(la) * dz;
  const d = Math.hypot(dx, dy, dz);
  return { d, el: Math.asin(Zn / d) / r, az: ((Math.atan2(Ea, -S) / r) + 360) % 360 };
}
function dmOrbita(el, t, obs) {
  const q = dmPosicion(el, t), o = obs || DM_OBS[0], m = dmMira(q, o);
  const r = Math.hypot(q.X, q.Y, q.Z);
  /* La velocidad radial: la distancia medio segundo antes y medio después. */
  const dop = dmMira(dmPosicion(el, t + 0.5), o).d - dmMira(dmPosicion(el, t - 0.5), o).d;
  /* En sombra: detrás de la Tierra mirando desde el Sol, con la sombra como
     un cilindro (la penumbra dura unos segundos). El Sol, con la fórmula
     corta del almanaque: sobra para saber de qué lado está. */
  const nd = q.jd - 2451545, rad = Math.PI / 180;
  const g = (357.528 + 0.9856003 * nd) * rad, L = (280.460 + 0.9856474 * nd) * rad;
  const lam = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, eps = (23.439 - 4e-7 * nd) * rad;
  const sx = Math.cos(lam), sy = Math.cos(eps) * Math.sin(lam), sz = Math.sin(eps) * Math.sin(lam);
  const pr = q.X * sx + q.Y * sy + q.Z * sz;
  const perp = Math.hypot(q.X - pr * sx, q.Y - pr * sy, q.Z - pr * sz);
  return { el: m.el, az: m.az, dist: m.d, dop, sombra: pr < 0 && perp < DM_ORB.RE ? 1 : 0,
    lat: Math.atan2(q.ze, Math.hypot(q.xe, q.ye)) / rad, lon: Math.atan2(q.ye, q.xe) / rad, alt: r - DM_ORB.RE };
}

/* ---------------------------------------------------------- los planetas (DATAMOD · los planetas)
   Calculados aquí, sin red. Los planetas, con los elementos orbitales medios
   y sus ritmos por siglo de «Keplerian Elements for Approximate Positions of
   the Major Planets» (E. M. Standish, JPL; válidos de 1800 a 2050, error de
   minutos de arco). La Luna, con la fórmula corta del Astronomical Almanac
   (unas décimas de grado). Sobra para oír por dónde va cada uno. Cada fila:
   [a, e, I, L, ϖ, Ω] y sus ritmos por siglo; la Tierra es el baricentro
   Tierra-Luna. */
const DM_PLAN = {
  mer: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  ven: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  tie: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mar: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jup: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  sat: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  ura: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
    [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  nep: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.01262724]]
};
const DM_UA = 149597870.7;   // km
/* La posición heliocéntrica en la eclíptica de J2000, en UA. */
function dmHelio(id, T) {
  const [e0, r] = DM_PLAN[id], g = Math.PI / 180;
  const a = e0[0] + r[0] * T, e = e0[1] + r[1] * T, I = (e0[2] + r[2] * T) * g;
  const L = e0[3] + r[3] * T, w = e0[4] + r[4] * T, O = (e0[5] + r[5] * T) * g;
  const M = ((L - w) % 360) * g, om = w * g - O;
  let E = M + e * Math.sin(M);
  for (let q = 0; q < 6; q++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
    (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
    so * sI * xp + co * sI * yp];
}
/* La Luna, geocéntrica, en la eclíptica de la fecha, en UA. */
function dmLuna(T) {
  const g = Math.PI / 180, s = x => Math.sin(x * g), c = x => Math.cos(x * g);
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T)
    + 0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T)
    - 0.11 * s(186.5 + 966404.03 * T);
  const bet = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T)
    - 0.17 * s(217.6 - 407332.21 * T);
  const par = 0.9508 + 0.0518 * c(135.0 + 477198.87 * T) + 0.0095 * c(259.3 - 413335.36 * T)
    + 0.0078 * c(235.7 + 890534.22 * T) + 0.0028 * c(269.9 + 954397.74 * T);
  const d = 6378.14 / Math.sin(par * g) / DM_UA;
  return [d * c(bet) * c(lam), d * c(bet) * s(lam), d * s(bet)];
}
/* Del cuerpo `id` en el instante `t` (s UNIX): su vector geocéntrico en la
   eclíptica de la fecha y el del Sol, ambos en UA. La precesión desde J2000
   se aplica como un giro en longitud: basta a esta precisión. */
function dmGeo(id, t) {
  const T = (t / 86400 + 2440587.5 - 2451545) / 36525;
  const ti = dmHelio('tie', T), sol = [-ti[0], -ti[1], -ti[2]];
  const pre = v => { const p = 1.396971 * T * Math.PI / 180, c = Math.cos(p), s = Math.sin(p); return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]]; };
  let g;
  if (id === 'sol') g = sol.slice();
  else if (id === 'luna') return { g: dmLuna(T), sol: pre(sol), T };
  else { const h = dmHelio(id, T); g = [h[0] - ti[0], h[1] - ti[1], h[2] - ti[2]]; }
  return { g: pre(g), sol: pre(sol), T };
}
const dmNormaV = v => Math.hypot(v[0], v[1], v[2]);
const dmLonEc = v => ((Math.atan2(v[1], v[0]) * 180 / Math.PI) + 360) % 360;
/* Lo que se oye de un cuerpo: elevación y acimut desde la ciudad, fase,
   elongación, movimiento aparente (°/día; negativo = retrógrado), longitud
   eclíptica, distancia (millones de km) y velocidad radial (km/s). */
function dmPlaneta(id, t, obs) {
  const r = Math.PI / 180, o = obs || DM_OBS[0];
  const A = dmGeo(id, t), g = A.g, s = A.sol, dg = dmNormaV(g);
  /* A ecuatoriales con la oblicuidad de la fecha, y al horizonte. */
  const eps = (23.439291 - 0.0130042 * A.T) * r;
  const xq = g[0], yq = g[1] * Math.cos(eps) - g[2] * Math.sin(eps), zq = g[1] * Math.sin(eps) + g[2] * Math.cos(eps);
  const ra = Math.atan2(yq, xq), de = Math.asin(zq / dg);
  const jd = t / 86400 + 2440587.5;
  const th = ((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) * r;
  const H = th + o[2] * r - ra, la = o[1] * r;
  let el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H));
  const az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(de) * Math.cos(la)) / r + 180) % 360;
  /* La paralaje: sólo la de la Luna se nota (hasta un grado). */
  el -= Math.asin(Math.min(1, 6378.14 / (dg * DM_UA))) * Math.cos(el);
  /* Fase: la fracción iluminada, con el ángulo Sol-cuerpo-Tierra. */
  const hs = [s[0] - g[0], s[1] - g[1], s[2] - g[2]], ds = dmNormaV(hs);
  const cosF = id === 'sol' ? 1 : -(hs[0] * g[0] + hs[1] * g[1] + hs[2] * g[2]) / (ds * dg);
  const cosE = (g[0] * s[0] + g[1] * s[1] + g[2] * s[2]) / (dg * dmNormaV(s));
  const h = 1800, a1 = dmGeo(id, t - h).g, a2 = dmGeo(id, t + h).g;
  let dl = dmLonEc(a2) - dmLonEc(a1); if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  return { el: el / r, az, fase: id === 'sol' ? 1 : (1 + cosF) / 2,
    elong: id === 'sol' ? 0 : Math.acos(clamp(cosE, -1, 1)) / r,
    mov: dl * 86400 / (2 * h), lon: dmLonEc(g), dist: dg * DM_UA / 1e6,
    dop: (dmNormaV(a2) - dmNormaV(a1)) * DM_UA / (2 * h) };
}

/* ---------------------------------------------------------- el tiempo
   Qué instante de los datos toca ahora. Devuelve `t`, la ventana que suena
   [`ta`, `tb`] —la que usa la escala AUTO y el visor— y `rate`, segundos de
   datos por segundo de reproducción, que es lo que convierte la Caída (un
   tiempo que se oye) en tiempo de los datos.
   `ahora`: segundos UNIX EN DIRECTO; `null` al exportar, y entonces `tr` es
   el tiempo corrido del render. */
function dmTiempo(S, p, beat, bpm, compas, ahora, tr) {
  if (Math.round(+p.modo || 0) === 1) {
    const vent = S.el ? 5400 : Math.min(600, Math.max(60, (S.t1 - S.t0) / 4));
    let t;
    if (ahora != null) t = ahora - (S.lag || 0);
    else t = Math.max(S.t0, S.t1 - DM_DIRECTO_COLA) + (tr || 0);
    if (!S.el) t = Math.min(t, S.t1);
    return { t, ta: t - vent, tb: t, rate: 1 };
  }
  const span = Math.max(1e-6, S.t1 - S.t0);
  const ini = clamp(+p.ini || 0, 0, 1), tramo = clamp(+(p.tramo != null ? p.tramo : 1), 0.01, 1);
  /* El Tramo cabe siempre entero: si Inicio + Tramo se pasan del final, el
     tramo se corre hacia atrás en vez de encogerse. */
  const ta = S.t0 + span * Math.min(ini, 1 - tramo), tb = Math.min(S.t1, ta + span * tramo);
  const w = Math.max(1e-6, tb - ta);
  const L = Math.max(1, Math.round(+p.largo || 16)) * Math.max(1, compas || 4);
  const ph = Math.max(0, beat) / L;
  const fr = Math.round(+p.bucle || 0) === 1 ? 1 - Math.abs((ph % 2) - 1) : ph - Math.floor(ph);
  return { t: ta + w * fr, ta, tb, rate: w / (L * 60 / Math.max(1, bpm || 120)) };
}

/* El rango con el que se normaliza un canal, en las unidades ya pasadas por
   el logaritmo si la variable lo lleva. AUTO: los percentiles 2 y 98 de la
   VENTANA QUE SUENA, para que siempre haya movimiento aunque el mar esté en
   calma. FIJA: el rango con sentido físico de la variable, o el de la serie
   entera si no tiene. Se memoriza por ventana: se pide doscientas veces por
   segundo y la ventana casi nunca cambia. */
const dmLogv = (vr, x) => vr.log ? Math.log10(Math.max(x, vr.lo > 0 ? vr.lo * 1e-3 : 1e-12)) : x;
function dmRango(S, vr, auto, ta, tb, c) {
  const cl = vr.k + '|' + auto + '|' + (auto ? Math.round(ta) + '|' + Math.round(tb) : '') + '|' + (c.obs ? c.obs[0] : '') + '|' + (S.ev ? Math.round(c.tau * 1000) : '');
  const R = S._rangos || (S._rangos = new Map());
  let r = R.get(cl);
  if (r) return r;
  if (!auto && vr.lo != null && vr.hi != null) r = [dmLogv(vr, vr.lo), dmLogv(vr, vr.hi)];
  else {
    const a0 = auto ? ta : S.t0, b0 = auto ? tb : S.t1, N = 512, xs = new Float64Array(N);
    for (let i = 0; i < N; i++) xs[i] = dmLogv(vr, dmMuestra(S, vr.k, a0 + (b0 - a0) * i / (N - 1), c));
    xs.sort();
    r = auto ? [xs[Math.floor(N * 0.02)], xs[Math.ceil(N * 0.98) - 1]] : [xs[0], xs[N - 1]];
    /* Una envolvente pasa casi todo el tiempo en su reposo: con percentiles,
       el techo también caería en el reposo. Va de cero al máximo. */
    if (vr.uni && !vr.log) { r[0] = Math.min(xs[0], 0); r[1] = xs[N - 1]; }
  }
  if (vr.sim) { const m = Math.max(Math.abs(r[0]), Math.abs(r[1])) || 1; r = [-m, m]; }
  if (!(r[1] - r[0] > 1e-12)) r = [r[0] - 0.5, r[0] + 0.5];
  if (R.size > 64) R.clear();
  R.set(cl, r);
  return r;
}
/* De 0 a 1 en su rango. */
function dmNorm(S, vr, auto, w, c, t) {
  const r = dmRango(S, vr, auto, w.ta, w.tb, c);
  return clamp((dmLogv(vr, dmMuestra(S, vr.k, t, c)) - r[0]) / (r[1] - r[0]), 0, 1);
}

/* Los cruces del canal A hacia arriba por el Umbral, en toda la serie: es el
   EVENTO de las fuentes que no traen sucesos propios. Se busca en 4096
   puntos y se memoriza por variable, escala y umbral. */
function dmCruces(S, vr, auto, w, c, umbral) {
  const r = dmRango(S, vr, auto, w.ta, w.tb, c);
  const cl = vr.k + '|' + r[0].toFixed(6) + '|' + r[1].toFixed(6) + '|' + umbral.toFixed(3) + '|' + (c.obs ? c.obs[0] : '');
  const C = S._cruces || (S._cruces = new Map());
  let lst = C.get(cl);
  if (lst) return lst;
  lst = [];
  const t0 = S.el ? S.t0 - 86400 : S.t0, t1 = S.t1, N = 4096;
  let ant = null;
  for (let i = 0; i < N; i++) {
    const t = t0 + (t1 - t0) * i / (N - 1);
    const y = clamp((dmLogv(vr, dmMuestra(S, vr.k, t, c)) - r[0]) / (r[1] - r[0]), 0, 1);
    if (ant != null && ant < umbral && y >= umbral) lst.push([t, 1]);
    ant = y;
  }
  if (C.size > 16) C.clear();
  C.set(cl, lst);
  return lst;
}
/* La envolvente de un EVENTO: salta a la altura del suceso y cae con la
   Caída. Los terremotos usan los suyos, con la magnitud como altura y el
   Umbral como magnitud mínima (de 1 a 8); los demás, los cruces. */
function dmEvento(S, p, w, c, cA, autoA) {
  const umbral = clamp(+(p.umbral != null ? p.umbral : 0.5), 0, 1);
  let ev, alt;
  if (S.ev) {
    ev = S.ev;
    /* Terremotos: la magnitud, de 1 a 8. WIKIPEDIA: el tamaño de la edición. */
    const wiki = DM_FUENTES[S.f] && DM_FUENTES[S.f].id === 'wiki';
    alt = e => { const a = wiki ? dmTamWiki(e[1]) : clamp((e[1] - 1) / 7, 0, 1); return a >= umbral ? 0.25 + 0.75 * a : 0; };
  }
  else { ev = dmCruces(S, cA, autoA, w, c, umbral); alt = () => 1; }
  const j = dmUltimo(ev, w.t);
  if (j < 0) return 0;
  const tau = Math.max(1e-3, c.tau);
  let m = 0;
  for (let i = j; i >= 0; i--) {
    const d = w.t - ev[i][0];
    if (d > tau * 8) break;
    const x = alt(ev[i]) * Math.exp(-d / tau);
    if (x > m) m = x;
  }
  return m;
}

/* EL VALOR. Deja en la vía los nueve que leen las rutas (`v.canales`) y lo
   que pinta el visor (`v.dmVent`, `v.dmVals`), y devuelve el canal A. Sin
   serie todavía —recién insertado y sin red—, todo a cero: no se mueve nada. */
function dmValor(v, p, beat, bpm, compas, dt, ahora, tr) {
  const S = dmSerie(v.dev);
  const can = v.canales || (v.canales = new Float64Array(9));
  if (!S) { can.fill(0); v.dmVent = null; return 0; }
  const w = dmTiempo(S, p, beat, bpm, compas, ahora, tr);
  const c = { obs: dmFuente(p).obs ? dmObs(p) : null, tau: Math.max(0.02, +p.caida || 0.5) * w.rate };
  const su = v.dmSu || (v.dmSu = new Float64Array(4).fill(NaN));
  const vals = v.dmVals || (v.dmVals = new Float64Array(4));
  /* Δ: lo que ha cambiado el canal en 1/64 de la ventana, con medio rango de
     cambio a tope. Del valor sin suavizar: suavizado, la variación llega
     tarde y blanda. */
  const tau = (w.tb - w.ta) / 64;
  const w2 = { t: w.t - tau, ta: w.ta, tb: w.tb };
  let vrA = null, autoA = true;
  for (let i = 0; i < 4; i++) {
    const l = 'abcd'[i], vr = dmVarDe(p, i), auto = Math.round(+p['e' + l] || 0) === 0;
    if (!i) { vrA = vr; autoA = auto; }
    const y = dmNorm(S, vr, auto, w, c, w.t);
    vals[i] = dmMuestra(S, vr.k, w.t, c);
    let o = vr.uni ? y : y * 2 - 1;
    const d = (y - dmNorm(S, vr, auto, w, c, w2.t)) * 4;
    can[4 + i] = clamp(d, -1, 1);
    /* El suavizado de cada canal: un polo, hasta unos dos segundos. Con
       dt = 0 no se mueve (lo que dice convenciones de los filtros de un
       polo). */
    const s = clamp(+p['s' + l] || 0, 0, 1);
    if (s > 0 && su[i] === su[i]) {
      const a = dt > 0 ? 1 - Math.exp(-dt / (0.002 + s * s * 2)) : 0;
      su[i] += (o - su[i]) * a; o = su[i];
    } else su[i] = o;
    can[i] = o;
  }
  can[8] = dmEvento(S, p, w, c, vrA, autoA);
  v.dmVent = w;
  return can[0];
}

/* ---------------------------------------------------------- la instantánea
   Un texto JSON: la cabecera y, por variable, su mínimo, su máximo y las
   muestras en 16 bits (base64). Cuantizar a 16 bits pierde menos de lo que
   mide cualquiera de estos aparatos. Lo derivado —la envolvente del
   sismógrafo, los sismos por hora— no se guarda: se recalcula al leer. */
function dmB64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function dmDeB64(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function dmCodificar(S) {
  const o = { f: S.f, l: S.l, m: S.m, t0: S.t0, t1: S.t1, dt: S.dt, lag: S.lag || 0 };
  if (S.el) o.el = S.el;
  /* Los sucesos, los últimos 6000 como mucho (WIKIPEDIA en directo junta
     decenas por segundo). */
  if (S.ev) {
    const ev = S.ev.length > 6000 ? S.ev.slice(S.ev.length - 6000) : S.ev;
    o.ev = ev.map(e => e.map(x => +(+x).toFixed(3)));
    if (ev !== S.ev && ev.length) o.t0 = Math.max(S.t0, ev[0][0]);
  }
  if (S.base) {
    o.v = {};
    let n0 = 0;
    S.base.forEach(k => {
      let a = S.v[k]; if (!a) return;
      if (a.length > DM_SNAP_MAX) { n0 = a.length - DM_SNAP_MAX; a = a.subarray(n0); }
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < a.length; i++) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; }
      if (!(hi > lo)) hi = lo + 1;
      const q = new Int16Array(a.length);
      for (let i = 0; i < a.length; i++) q[i] = Math.round((a[i] - lo) / (hi - lo) * 65535 - 32768);
      o.v[k] = [lo, hi, dmB64(new Uint8Array(q.buffer))];
    });
    if (n0) o.t0 = S.t0 + n0 * S.dt;
  }
  return JSON.stringify(o);
}
function dmDescodificar(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { return null; }
  if (!o || o.f == null) return null;
  const S = { f: o.f, l: o.l, m: o.m, t0: o.t0, t1: o.t1, dt: o.dt, lag: o.lag || 0 };
  if (o.el) S.el = o.el;
  if (o.ev) S.ev = o.ev;
  if (o.v) {
    S.v = {}; S.base = Object.keys(o.v);
    S.base.forEach(k => {
      const [lo, hi, b] = o.v[k], u = dmDeB64(b), q = new Int16Array(u.buffer, 0, u.length >> 1);
      const a = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) a[i] = lo + (q[i] + 32768) / 65535 * (hi - lo);
      S.v[k] = a;
    });
  }
  dmDerivar(S);
  return S;
}
/* Lo que se calcula de lo guardado, según la fuente. */
function dmDerivar(S) {
  const F = DM_FUENTES[S.f]; if (!F) return S;
  if (F.id === 'sismo' && S.v && S.v.raw) {
    /* La onda sin la continua (un polo a 0,05 Hz); la envolvente, su RMS en
       un segundo; el fondo, en treinta; la sacudida, el cociente: lo que los
       sismólogos llaman STA/LTA, y lo que dice «algo acaba de llegar». */
    const x = S.v.raw, n = x.length, sr = 1 / S.dt;
    const onda = new Float32Array(n), env = new Float32Array(n), fondo = new Float32Array(n), sac = new Float32Array(n);
    const a = Math.exp(-2 * Math.PI * 0.05 / sr);
    let m = x[0] || 0;
    for (let i = 0; i < n; i++) { m = a * m + (1 - a) * x[i]; onda[i] = x[i] - m; }
    const media = (seg, out) => {
      const W = Math.max(1, Math.round(seg * sr)); let s = 0;
      for (let i = 0; i < n; i++) { s += onda[i] * onda[i]; if (i >= W) s -= onda[i - W] * onda[i - W]; out[i] = Math.sqrt(Math.max(0, s) / Math.min(i + 1, W)); }
    };
    media(1, env); media(30, fondo);
    for (let i = 0; i < n; i++) sac[i] = env[i] / Math.max(1e-9, fondo[i]);
    Object.assign(S.v, { onda, env, fondo, sacud: sac });
  }
  if (F.id === 'tierra' && S.ev) {
    /* Sismos por hora, en una rejilla de un minuto. */
    S.dt = 60;
    const n = Math.max(2, Math.ceil((S.t1 - S.t0) / 60) + 1), r = new Float32Array(n);
    let j0 = 0;
    for (let i = 0, j = 0; i < n; i++) {
      const t = S.t0 + i * 60;
      while (j < S.ev.length && S.ev[j][0] <= t) j++;
      while (j0 < j && S.ev[j0][0] < t - 3600) j0++;
      r[i] = j - j0;
    }
    S.v = Object.assign(S.v || {}, { ritmo: r });
  }
  if (F.id === 'marea' && S.v && S.v.nivel) {
    /* Lo que el viento y la presión añaden a la marea astronómica, y lo
       deprisa que sube o baja (en m/h, sobre media hora). */
    const nv = S.v.nivel, as = S.v.astro, n = nv.length, re = new Float32Array(n), su = new Float32Array(n);
    const k = Math.max(1, Math.round(900 / S.dt));
    for (let i = 0; i < n; i++) {
      re[i] = as ? nv[i] - as[i] : 0;
      const a = Math.max(0, i - k), b = Math.min(n - 1, i + k);
      su[i] = b > a ? (nv[b] - nv[a]) / ((b - a) * S.dt) * 3600 : 0;
    }
    S.v.resto = re; S.v.subida = su;
  }
  if (F.id === 'wiki' && S.ev) {
    /* Las ediciones, contadas en una rejilla de cinco segundos con una
       ventana de un minuto: ediciones, bytes cambiados, lo que crece o
       mengua, páginas nuevas y la parte que hacen los bots. Cada suceso es
       [t, bytes (con signo), nueva, bot]. */
    const paso = 5, ev = S.ev;
    const n = Math.max(2, Math.ceil((S.t1 - S.t0) / paso) + 1);
    const r = new Float32Array(n), by = new Float32Array(n), sa = new Float32Array(n), nu = new Float32Array(n), bo = new Float32Array(n);
    let j0 = 0, j = 0, cE = 0, cB = 0, cS = 0, cN = 0, cBo = 0;
    for (let i = 0; i < n; i++) {
      const t = S.t0 + i * paso;
      while (j < ev.length && ev[j][0] <= t) { const e = ev[j]; cE++; cB += Math.abs(e[1]); cS += e[1]; cN += e[2] ? 1 : 0; cBo += e[3] ? 1 : 0; j++; }
      while (j0 < j && ev[j0][0] < t - 60) { const e = ev[j0]; cE--; cB -= Math.abs(e[1]); cS -= e[1]; cN -= e[2] ? 1 : 0; cBo -= e[3] ? 1 : 0; j0++; }
      r[i] = cE; by[i] = cB; sa[i] = cS; nu[i] = cN; bo[i] = cE > 0 ? cBo / cE : 0;
    }
    S.dt = paso;
    S.v = { ritmo: r, bytes: by, saldo: sa, nuevas: nu, bots: bo };
  }

  return S;
}

/* La serie de un DataMod: la de la caché de la red si es de su clave; si no,
   la de su instantánea (descodificada una vez por texto). */
const DM = { cache: new Map(), estado: new Map(), lag: new Map(), porDev: new Map(), ws: new Map(), reloj: null, pend: new Map() };
function dmSerie(dev) {
  const p = dev.params, cl = dmClave(p);
  const S = DM.cache.get(cl);
  if (S) return S;
  const txt = p.dms;
  if (!txt) return null;
  let e = DM.porDev.get(dev.id);
  if (!e || e.txt !== txt) { e = { txt, S: dmDescodificar(txt) }; DM.porDev.set(dev.id, e); }
  const s = e.S;
  if (!s || s.f + '|' + s.l + '|' + (s.m || 0) !== cl) return null;
  return s;
}

})(); // ── fin de los nombres propios
